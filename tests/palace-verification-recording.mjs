import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createActiveCable,stepActiveCable} from '../src/lib/cortex/active-cable.js';
import {getActiveModel} from '../src/lib/cortex/model-library.js';
import {makeActiveMorphology} from '../src/lib/cortex/active-morphology.js';
import {runStudy} from '../src/lib/crystal-palace/fields/verification/run.js';

const close=(actual,expected,tolerance,label)=>assert.ok(
  Math.abs(actual-expected)<=tolerance, label+' '+actual+' vs '+expected);

// Independent midpoint sum in SI for the nominal 12 µm square pads.
// A tile's softening radius is half the radius of an equal-area disk.
// 1 nA through 1 Ω produces 0.001 µV, equivalently 0.001 mV per µA.
function padLead({centerUm:[x,y,z],diameterUm},offsetX,padX,padY) {
  const pitch=1.5e-6,softening=pitch/(2*Math.sqrt(Math.PI));
  let resistanceOhm=0;
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    const distance=Math.hypot((x+offsetX-padX)*1e-6+(i-3.5)*pitch,
      (y-padY)*1e-6+(j-3.5)*pitch,(z+55)*1e-6,diameterUm*0.5e-6,softening);
    resistanceOhm+=1/(4*Math.PI*0.3*distance);
  }
  return resistanceOhm*0.001/64;
}

// Reuse the active integrator only. Recover the projected current directly
// from axial flow, without the observer, fieldAt or membraneCurrentNa.
// For a sealed tree without injected current, parent → child axial current
// contributes +I to the child's outward balance and −I to the parent's.
function reference(conditioned,offsetX) {
  const cable=structuredClone(conditioned);
  const {nodes,voltageMv}=cable;
  const drive=nodes.map(n=>25*padLead(n,offsetX,0,0));
  const lead=nodes.map(n=>padLead(n,offsetX,-16,20)-padLead(n,offsetX,0,120));
  const zero=drive.map(()=>0),negative=drive.map(v=>-v);
  const neuralUv=[],somaMv=[voltageMv[0]];
  for(let k=0;k<2400;k++){
    // Each sample describes the step just completed. The two 500 µs phases
    // start at 200 and 700 µs, respectively, on the 5 µs integration clock.
    const extracellularMv=k<40?zero:k<140?negative:k<240?drive:zero;
    stepActiveCable(cable,0.005,{extracellularMv});
    if((k+1)%5)continue;
    let signal=0;
    for(let i=0;i<nodes.length;i++){
      const {parent:p,edgeUs}=nodes[i];
      if(p<0)continue;
      const axialNa=edgeUs*((voltageMv[p]+extracellularMv[p])-(voltageMv[i]+extracellularMv[i]));
      signal+=axialNa*(lead[i]-lead[p]);
    }
    neuralUv.push(signal);
    somaMv.push(voltageMv[0]);
  }
  return {neuralUv,somaMv};
}

test('nominal pad 2 minus pad 12 recording agrees with axial currents on the 25 µs clock',async()=>{
  const result=await runStudy({ampUa:25,sigmaSm:0.3,study:'pulse'},{read:p=>readFile('public'+p)});
  assert.equal(result.status,'complete');
  const row=result.rows[1];
  const modelId='allen-human-601927090/1';
  const {nodes}=makeActiveMorphology({neuron:{modelId,segmentLengthUm:10,
    rotationDeg:[90,0,0],somaUm:[0,0,0]}});
  const conditioned=createActiveCable(nodes,getActiveModel(modelId).fit);
  for(let k=0;k<20000;k++)stepActiveCable(conditioned,0.005);
  const sum=new Float64Array(480);
  for(const [i,x] of [0,150,-150].entries()){
    const expected=reference(conditioned,x);
    const cell=row.cells[i];
    assert.equal(cell.timeMs.length,481);
    assert.equal(cell.somaMv.length,481);
    assert.equal(cell.neuralUv.length,480);
    for(let j=0;j<=480;j++){
      close(cell.timeMs[j],j*0.025,5e-7,'time (ms) at frame '+j);
      close(cell.somaMv[j],expected.somaMv[j],1e-5,'soma (mV) at frame '+j);
      if(!j)continue; // No membrane current exists for the initial voltage frame.
      close(cell.neuralUv[j-1],expected.neuralUv[j-1],1e-8,'cell '+i+' (µV) at frame '+j);
      sum[j-1]+=expected.neuralUv[j-1];
    }
  }
  assert.equal(row.neuralUv.length,480);
  for(const [k,v] of sum.entries())close(row.neuralUv[k],v,3e-8,'summed µV at sample '+k);
});
