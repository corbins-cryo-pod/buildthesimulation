import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Matrix4,Vector3,Group} from 'three';
import {loadCell,specimens} from '../src/lib/crystal-palace/fields/cells.js';
import {initial,fromSearch,placement,probes,defaultPose,intersectsDevice} from '../src/lib/crystal-palace/fields/geometry.js';
import {simulate,makeCable,fieldAt,frames} from '../src/lib/crystal-palace/fields/solve.js';
import {stepPassiveCable} from '../src/lib/cortex/passive-cable.js';
import {makeProbe} from '../src/lib/crystal-palace/fields/display.js';
import {createPalaceHologram} from '../src/lib/crystal-palace/palace-hologram.js';

const close=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<=tol, a+' vs '+b);
const cell=await loadCell(initial.cell);
const solve=(patch={},offset=0)=>{
  const s={...initial,...patch};
  return simulate(cell,placement(s),s,offset);
};

test('field units, radial sign, analytic potential and vector derivative agree',()=>{
  const source=[{p:[0,0,0],epsilon:0,weight:1}];
  const [v,x,y,z]=fieldAt([100,0,0],source,.3);
  close(v,1000/(4*Math.PI*.3*100));close(x,v/100);close(y,0);close(z,0);
  const {samples}=placement({...initial,spin:-87,tilt:27});
  const p=[5,-1,6],result=fieldAt(p,samples,.44);
  for(let i=0;i<3;i++){
    const d=h=>fieldAt(p.map((x,j)=>x+(j===i?h:0)),samples,.44)[0];
    close(result[i+1],(d(-.001)-d(.001))/.002);
  }
  assert.throws(()=>fieldAt(p,samples,0));
});

test('every pad shares the device transform, in µm, with only the 10 nm display lift',()=>{
  for(const probe of probes){
    const s={...initial,device:probe.id,...defaultPose(probe),spin:23,tilt:-47};
    const placed=placement(s),mesh=makeProbe(placed);
    try{
      mesh.root.updateMatrixWorld(true);
      const local=new Matrix4();
      for(let i=0;i<probe.sites.length;i++){
        mesh.pads.getMatrixAt(i,local);
        const actual=new Vector3().setFromMatrixPosition(local).applyMatrix4(mesh.pads.matrixWorld);
        close(actual.distanceTo(placed.at(i)),.01,.001);
      }
      close(placed.at(probe.anchor).distanceTo(new Vector3(s.x,s.y,s.z)),0);
      close(placed.site.samples.reduce((a,b)=>a+b.weight,0),1);
      const changed=placement({...s,site:1});
      assert.deepEqual(changed.matrix,placed.matrix);
    }finally{mesh.dispose();}
  }
  const p=placement(initial);
  close(p.at(0).distanceTo(p.at(1)),32);
  close(p.at(0).distanceTo(p.at(4)),40);
  assert.equal(p.probe.size,12);
  assert.equal(intersectsDevice(cell,p),false);
  assert.equal(intersectsDevice(cell,placement({...initial,x:0,y:0,z:0})),true);
});

test('cell positions, currents, areas and cable tree are finite for every published choice',async()=>{
  for(const info of specimens){
    const c=await loadCell(info.id,p=>readFile('public'+p));
    assert.ok(c.nodes[c.focus].areaUm2>0);
    const cable=makeCable(c.nodes);
    stepPassiveCable(cable,.01,{extracellularMv:new Float64Array(c.nodes.length).fill(6)});
    assert.ok(cable.voltageMv.every(n=>n===0));
    for(const mode of ['stim','record']){
      const r=simulate(c,placement(initial),{...initial,mode});
      assert.ok(r.trace.every(Number.isFinite)&&r.trace[r.peak]!==0,info.id);
      for(const f of [21,40,41,60,80,140,300]){
        const row=r.currents.subarray(f*c.nodes.length,(f+1)*c.nodes.length);
        close(row.reduce((a,b)=>a+b,0),0,1e-9);
      }
    }
  }
});

test('direct contact averaging equals reciprocal projection of the complete membrane current',()=>{
  const state={...initial,mode:'record',spin:34,tilt:-62};
  const {samples}=placement(state),run=solve(state);
  const sources=run.fieldSources(run.peak);
  const spatial=samples.reduce((sum,s)=>sum+s.weight*fieldAt(s.p,sources,state.sigma,s.epsilon)[0],0);
  close(run.trace[run.peak],spatial,1e-10);
  const moved=solve({...state,x:state.x-100});
  const other=solve(state,100);
  close(moved.trace[run.peak],other.trace[run.peak],1e-10);
});

test('balanced phases, silence and linear scaling in both directions',()=>{
  for(const mode of ['stim','record']){
    const base=solve({mode}),louder=solve({mode,drive:2,input:2}),zero=solve({mode,drive:0,input:0});
    const swapped=solve({mode,site:initial.ref,ref:initial.site});
    const conductive=solve({mode,sigma:.6});
    assert.equal(base.trace.length,frames);
    if(mode==='stim')close(base.applied.reduce((a,b)=>a+b,0),0);
    for(let i=0;i<frames;i++){
      assert.equal(zero.trace[i],0);
      close(louder.trace[i],base.trace[i]*2);
      close(conductive.trace[i],base.trace[i]/2);
      close(swapped.trace[i],-base.trace[i]);
    }
  }
});

test('field configuration round trips, and invalid values cannot index into unrelated assets',()=>{
  const state={...initial,cell:'nerve',mode:'record',spin:-14,frame:13,neighbor:50};
  assert.deepEqual(fromSearch(new URLSearchParams(state)),state);
  assert.deepEqual(fromSearch('?device=toString&cell=nope&site=-1&ref=NaN&sigma=0&target=1.5&x=Infinity'),initial);
  assert.equal(fromSearch('?anatomy=cochlea').cell,'cochlea');
});

test('projection uses a shared window and grip, with in-room recomputation and disposal',async()=>{
  const scene=new Group();
  const h=createPalaceHologram({scene,disposeModel:()=>assert.fail('wrong disposal path')});
  const entry={id:'neural-fields',label:'Fields',format:'fields',query:'?cell=retina'};
  assert.equal(await h.show(entry.id,()=>true,entry),true);
  const {fields,root,bounds}=h.selected;
  close(bounds.getSize(new Vector3()).x,1);
  const scale=root.scale.x;
  const before=fields.label;
  fields.update('x+');
  assert.equal(fields.state.x,initial.x+10);
  assert.notEqual(fields.label,before);
  fields.update('record');assert.match(fields.label,/µV/);
  fields.update('off');fields.update('field');
  close(root.scale.x,scale);
  h.hide();assert.equal(scene.children.length,0);
  h.dispose();
});
