import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadCell} from '../src/lib/crystal-palace/fields/cells.js';
import {initial,placement} from '../src/lib/crystal-palace/fields/geometry.js';
import {fieldAt} from '../src/lib/crystal-palace/fields/solve.js';
import {createActiveResponse} from '../src/lib/crystal-palace/fields/active-response.js';

const cell=await loadCell('601927090',path=>readFile('public'+path));
const {samples}=placement({...initial,site:0,x:0,y:0,z:-55,ref:-1});
const field=Float64Array.from(cell.nodes,n=>fieldAt(n.centerUm,samples,.3,n.diameterUm/2)[0]);
const phases=[-1,1].map(sign=>({durationUs:500,field:field.map(x=>sign*x)}));
const progress=[];
const solver=createActiveResponse(cell,{onProgress:f=>progress.push(f)});
const run=(amplitude,extra={})=>solver.trial({phases,amplitude,durationMs:6,...extra});
const close=(x,y,tolerance=1e-5)=>assert.ok(Math.abs(x-y)<tolerance,x+' vs '+y);

test('one conditioning interval and identical responses for zero and common-mode drive',()=>{
  assert.equal(progress[0],0);
  assert.equal(progress.at(-1),1);
  assert.ok(progress.slice(1).every((v,i)=>v>progress[i]));
  const control=run(0);
  assert.equal(control.status,'quiet');
  assert.equal(control.fired,false);
  assert.equal(control.firstLocalMs,null);
  close(control.somaMv[0],solver.baselineMv);
  assert.deepEqual(control,run(10,{phases:[{durationUs:500,field:field.map(()=>1)}]}));
  assert.deepEqual(control,solver.trial({durationMs:6}));
});

test('full cortical tree distinguishes local crossings and delayed somatic overshoot with recovery',()=>{
  assert.equal(run(5).status,'quiet');
  const local=run(20);
  assert.equal(local.status,'local');
  assert.equal(local.fired,false);
  assert.ok(cell.nodes[local.firstLocalIndex].areaUm2>0);
  assert.notEqual(local.firstLocalIndex,cell.focus);
  assert.equal(local.somaCrossingMs,null);
  assert.equal(local.lateLocal,false);
  const delayed=run(25);
  assert.equal(delayed.status,'ap');
  assert.equal(delayed.fired,true);
  assert.equal(delayed.duringDrive,false);
  assert.ok(delayed.firstLocalMs<delayed.apCrossingMs);
  assert.equal(delayed.somaCrossingMs,delayed.apCrossingMs);
  close(delayed.apCrossingMs,2.5656,.001);
  close(delayed.somaPeakMv,14.76,.05);
  close(delayed.somaPeakMs,2.66);
  close(delayed.repolarizationMs,3.278,.001);
  assert.equal(delayed.timeMs.at(-1),6);
  assert.ok(delayed.somaMv.at(-1)<-40);
  const direct=run(30);
  assert.equal(direct.status,'ap');
  assert.equal(direct.duringDrive,true);
  assert.ok(direct.apCrossingMs<1.2);
});

test('incomplete local and somatic events and voltage-domain failures stay unresolved',()=>{
  const local=solver.trial({durationMs:.91,patterns:[{field,
    waveform:t=>t<.2?0:t<.7?-20:20}]});
  assert.equal(local.lateLocal,true);
  assert.equal(local.status,'unresolved');
  assert.equal(local.fired,null);
  assert.match(local.reason,/local/);
  const partial=run(25,{durationMs:2.8});
  assert.ok(partial.somaPeakMv>0);
  assert.equal(partial.repolarizationMs,null);
  assert.equal(partial.fired,null);
  assert.match(partial.reason,/recovery/);
  const failed=run(1000,{onsetMs:.215});
  assert.equal(failed.status,'unresolved');
  assert.equal(failed.fired,null);
  assert.match(failed.reason,/voltage domain/);
  close(failed.durationMs,.215);
  close(failed.timeMs.at(-1),failed.durationMs);
  close(failed.somaMv.at(-1),solver.trial({durationMs:.215}).somaMv.at(-1));
  assert.ok(failed.somaMv.every(Number.isFinite));
});

test('independent sweeps reset active state after failed or AP trials and sample stride only changes traces',()=>{
  const reference=run(25);
  run(1000);
  assert.deepEqual(run(25),reference);
  run(30,{onsetMs:0});
  const coarse=run(25,{sampleMs:.65});
  close(coarse.timeMs.at(-1),6);
  assert.equal(coarse.timeMs.length,coarse.somaMv.length);
  assert.ok(coarse.timeMs.length<reference.timeMs.length);
  assert.equal(coarse.apCrossingMs,reference.apCrossingMs);
  assert.equal(coarse.somaPeakMv,reference.somaPeakMv);
  assert.equal(coarse.repolarizationMs,reference.repolarizationMs);
  assert.deepEqual(run(25),reference);
});

test('off-grid phase edges preserve area and agree with per-step superposition',()=>{
  const config={durationMs:.2,onsetMs:0,sampleMs:solver.dtMs};
  const short=phases.map(p=>({...p,durationUs:7.5}));
  const reference=solver.trial({...config,phases:short});
  const sampled=solver.trial({...config,patterns:[
    {field,waveform:[-1,-.5]},
    {field,waveform:(t,k)=>k===1?.5:k===2?1:0}
  ]});
  assert.deepEqual(sampled,reference);
  assert.notDeepEqual(sampled.somaMv,solver.trial(config).somaMv);
});

test('unsupported models, bad timing, malformed fields and invalid samples fail before integration',()=>{
  assert.throws(()=>createActiveResponse({info:{tissue:'retina'}}),/cortical/);
  assert.throws(()=>createActiveResponse(cell,{dtMs:.02}),/timestep/);
  assert.throws(()=>run(1,{durationMs:.8}),/phase/);
  assert.throws(()=>run(1,{sampleMs:.007}),/timestep/);
  assert.throws(()=>run(1,{patterns:[]}),/Choose/);
  for(const invalid of [field.slice(1),field.map(()=>NaN)])
    assert.throws(()=>run(1,{phases:[{durationUs:5,field:invalid}]}),/field/);
  for(const waveform of [[NaN],()=>Infinity,new Float64Array(1000)])
    assert.throws(()=>solver.trial({durationMs:1,patterns:[{field,waveform}]}),/waveform/);
});
