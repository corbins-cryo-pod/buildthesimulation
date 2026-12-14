import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {connect,qualify,defaults,lead,mechanics,totals,budgets,neck} from '../public/models/cortex/validation/culture/fabrication/model.js';
const folder='public/models/cortex/validation/culture/';
const json=path=>JSON.parse(read(folder+path+'.json','utf8'));
const D=connect(json('fabrication/results'),json('fabrication/routes'),json('reach/study'));
test('Four site budgets match the three-dimensional quadrature sources at both faces',()=>{
 assert.deepEqual(D.routes.map(d=>d.budget),budgets);
 assert.equal(new Set(D.layout.map(v=>JSON.stringify(v))).size,256);
 for(const d of D.routes){
  assert.equal(d.nets.length,d.n);assert.equal(d.n*8,d.budget);
  assert.equal(new Set(d.nets.map(v=>v.bondX)).size,d.n);
  assert.equal(d.pairs,d.n*(d.n-1)/2);
  for(let r=0;r<8;r++)for(const t of d.nets){
    const i=r%4,c=r<4?247.5:252.5,a=i%2?375:125;
    assert.deepEqual(D.layout[r*32+t.id*(256/d.budget)-1],i<2?[a,c,t.z]:[c,a,t.z]);
    assert.equal(t.opening[2][1]-t.opening[0][1],7);
    assert.equal(t.opening[2][0]-t.opening[0][0],5);
  }
 }
});
test('Fan-out, overlay and process limits are enforced separately',()=>{
 assert.deepEqual(D.routes.map(d=>qualify(d).ok),[true,true,true,false]);
 for(const d of D.routes){
  assert.ok(d.minWidth<d.nets[0].width);assert.ok(d.space>0);
  assert.equal(d.enclosure,.75);assert.ok(d.edge>=1.15);
  assert.ok(qualify(d,{...defaults,overlay:.7}).reasons.includes('Opening enclosure'));
  assert.equal(d.nets.reduce((v,t)=>v+t.width,0).toFixed(2),'7.52');
 }
 assert.equal(qualify(D.routes[3],{...defaults,line:.2,gap:.2}).ok,false);
 assert.equal(qualify(D.routes[3],{...defaults,line:.2,gap:.2,bias:.01}).ok,true);
 assert.ok(Math.abs(neck(256)-37.8)<1e-9);assert.equal(neck(256,defaults,2),neck(128));
});
test('The laminate includes metal and the driver drop is in millivolts',()=>{
 for(const d of D.routes){
  const m=mechanics(d);
  assert.ok(Math.abs(m.rigidity-1.270089)<1e-5);
  assert.ok(m.ratio>1.94&&m.ratio<1.96&&m.free>15&&m.pin<127);
  assert.ok(Math.abs(m.strain-.175)<1e-9);
  assert.throws(()=>mechanics(d,{...defaults,thick:1}),RangeError);
  assert.equal(lead(d).drop,lead(d).ohm/2000);
 }
 assert.deepEqual(D.routes.map(d=>Math.round(lead(d).ohm)),[176,265,412,686]);
});
test('Nested individual commands retain their target IDs under a separate gain test',()=>{
 assert.equal(D.samples.length,3);assert.equal(D.samples.reduce((a,s)=>a+s.overlap,0),364);
 assert.equal(D.samples.reduce((a,s)=>a+s.rerouted,0),12990);
 for(const s of D.samples){
  assert.equal(s.xyz.length,10000);assert.equal(s.omitted.length+s.available,10000);
  let seen=[],held=[];
  for(const k of budgets){
   const z=s.cases[k];
   assert.equal(z.ids.length,new Set(z.ids).size);
   assert.ok(z.ids.every(i=>i>0&&i<=10000&&!s.omitted.includes(i)));
   assert.ok([...seen,...z.stable,...z.deep,...z.group].every(i=>z.ids.includes(i)));
   assert.ok(held.every(i=>z.stable.includes(i)));
   seen=z.ids;held=z.stable;
  }
 }
 assert.deepEqual(budgets.map(k=>totals(D.samples,k).all),[39,85,192,256]);
 assert.deepEqual(budgets.map(k=>totals(D.samples,k).stable),[22,52,103,119]);
});
test('Random proper subsets and larger group outcomes have separate denominators',()=>{
 assert.equal(totals(D.samples,32).trials,0);
 for(const k of [64,128,256]){
  const t=totals(D.samples,k);assert.equal(t.trials,90);assert.equal(t.passed,90);
  for(const s of D.samples){
   const z=s.cases[k];
   assert.equal(new Set(z.random.map(v=>v[0])).size,30);
   assert.ok(z.random.every(([mask])=>mask>0&&mask<255));
   for(const v of z.together){
    assert.deepEqual(v.asked,z.group.slice(0,v.asked.length));
    assert.deepEqual([...v.hit,...v.miss].sort(),v.asked.slice().sort());
    assert.ok(v.hidden.every(id=>v.extra.includes(id)));
    assert.ok(v.extra.every(id=>!v.asked.includes(id)));
    assert.equal(v.exact,v.miss.length+v.extra.length===0);
   }
  }
 }
 assert.deepEqual(budgets.slice(1).map(k=>totals(D.samples,k).exact),[0,1,1]);
});
test('Both preceding lab pages link the fabrication viewer',()=>{
 const prefix='public/simulations/crystal-palace/validation/culture/active/steering/network/';
 for(const name of ['','architecture/'])assert.ok(read(prefix+name+'index.html','utf8').includes('/fabrication/'));
 assert.ok(read(prefix+'fabrication/index.html','utf8').includes('fabrication/load.js'));
});
test('Connector demand is separate from the number of attached leads',()=>{
 for(const s of D.samples)for(const k of budgets){
  const v=s.cases[k];
  assert.equal(v.used.length,new Set(v.used).size);
  assert.ok(v.used.every(i=>i>=0&&i<256&&(i+1)%(256/k)===0));
  for(const w of v.together||[]){
   assert.equal(w.drivers.length,8);
   assert.ok(w.drivers.every(n=>Number.isInteger(n)&&n>=0&&n<=k/8));
   const total=w.drivers.reduce((a,b)=>a+b,0);
   assert.ok(total>=w.asked.length&&total<=Math.min(k,3*w.asked.length));
  }
 }
 const z=D.samples.map(s=>s.cases[128]);
 assert.deepEqual(z.map(v=>v.used.length),[85,80,92]);
 assert.deepEqual(z.map(v=>Math.max(...v.together[0].drivers)),[3,2,2]);
 assert.deepEqual(z.map(v=>Math.max(...v.together[1].drivers)),[5,4,4]);
});
