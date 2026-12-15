import { test } from 'node:test';
import assert from 'node:assert/strict';
import { commands, outcomes, presets, settings, evaluate, hostDistance } from '../public/simulations/neuron-selectivity/methods/relay/model.js';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,`${a} ≠ ${b}`);
const sum=values=>values.reduce((a,b)=>a+b,0);
const exact=p=>evaluate(p).map(r=>r.hostExact);

test('Four requests, four relay states and eight host patterns conserve probability',()=>{
 for(const name in presets){
  const data=evaluate(settings(name));
  assert.deepEqual(data.map(r=>r.command),commands);
  for(const r of data){
   assert.equal(r.joint.length,32);
   assert.equal(new Set(r.joint.map(t=>t.relay+t.host)).size,32);
   assert.ok(r.joint.every(t=>t.probability>=0&&t.probability<=1));
   close(sum(r.joint.map(t=>t.probability)),1);
   close(sum(Object.values(r.host)),1);
   close(sum(Object.values(r.stages)),1);
   close(r.stages.bothCorrect+r.stages.hostOnlyCorrect,r.hostExact);
   close(r.stages.bothCorrect+r.stages.relayOnlyCorrect,r.relayExact);
  }
 }
});
test('Perfect selection alone does not guarantee selective transmission',()=>{
 assert.deepEqual(exact(settings('ideal')),[1,1,1,1]);
 assert.deepEqual(exact(settings('shared')),[1,0,0,1]);
 assert.deepEqual(exact(settings('off')),[1,0,0,0]);
 for(const id of ['ideal','shared','off'])for(const r of evaluate(settings(id))){
  close(r.relayExact,1); close(r.directExact,1);
 }
});
test('Optical spill and crossed outputs can be indistinguishable to all host readouts',()=>{
 for(const q of [0,.04,.2,.5,.99,1]){
  const left=evaluate({...settings('ideal'),spill:q}),right=evaluate({...settings('ideal'),cross:q});
  for(const [i,r] of left.entries()){
   close(hostDistance(r,right[i]),0);
   for(const h of outcomes)close(r.host[h],right[i].host[h]);
  }
  close(left[1].relayExact,1-q); close(right[1].relayExact,1);
  close(left[1].stages.bothWrong,q);close(right[1].stages.relayOnlyCorrect,q);
 }
});
test('A shared latent relay correlates host outcomes without host-to-host coupling',()=>{
 const r=evaluate({...settings('shared'),hit:.5})[1];
 close(r.host['000'],.5);close(r.host['110'],.5);close(r.delta,.25);
});
test('Monitor C and preserve the silence command under background activity',()=>{
 const data=evaluate({...settings('ideal'),cross:.2,side:.1});
 [1,.72,.72,.81].forEach((x,i)=>close(data[i].hostExact,x));
 close(data[3].c,.19);
 close(evaluate({...settings('ideal'),background:.1})[0].hostExact,.9**3);
});
test('No firing has zero joint excess but fails active requests',()=>{
 const p={...settings('ideal'),hit:0};
 assert.deepEqual(exact(p),[1,0,0,0]);
 for(const r of evaluate(p))close(r.delta,0);
});
test('Reject invalid settings and unknown presets',()=>{
 for(const v of [-1,1.1,undefined,NaN,Infinity,'0'])assert.throws(()=>evaluate({...settings('ideal'),hit:v}),RangeError);
 assert.throws(()=>settings('constructor'),RangeError);
});

import {comparisons,compare,csv} from '../public/simulations/neuron-selectivity/methods/relay/matched.js';
test('Matched mechanisms preserve single-cell marginals but can differ in the joint observation',()=>{
 for(const {left,right,distances} of comparisons){
  for(const i of [1,2]){
   close(left[i].a,right[i].a);close(left[i].b,right[i].b);
  }
  close(distances[1],distances[2]);
  close(distances[0],0);
 }
 const transfer=compare(1,.9,0);
 close(transfer.distances[1],0);
 close(transfer.left[3].hostExact,.81);
 close(transfer.right[3].hostExact,.918**2);
 const c=compare(1,1,.1);
 close(c.left[1].hostExact,c.right[1].hostExact);
 close(c.left[1].c,.118);close(c.right[1].c,.1);close(c.distances[1],.018);
 const hit=compare(.9,1,0);
 close(hit.left[1].delta,0);close(hit.right[1].delta,.02);
 assert.throws(()=>compare(.1,1,0),RangeError);
});
test('Matched-case CSV retains all eight host outcome probabilities',()=>{
 const [header,...lines]=csv().trimEnd().split('\r\n');
 assert.equal(lines.length,40);
 for(const line of lines){
  const cells=line.split(',');
  assert.equal(cells.length,header.split(',').length);
  close(sum(cells.slice(-8).map(Number)),1);
 }
});
