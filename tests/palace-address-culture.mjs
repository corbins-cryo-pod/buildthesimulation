import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verify,classify,targets,trial} from '../public/models/cortex/validation/culture/address/model.js';
import {environment} from '../public/models/cortex/validation/culture/address/app.js';
const path='public/models/cortex/validation/culture/';
const load=p=>JSON.parse(readFileSync(path+p,'utf8'));
const D=load('address/study.json'),C=load('volume/culture.json'),S=D.summary;
test('Every binary request, including silence, occurs once in the frozen bank',()=>{
 assert.ok(verify(D));assert.equal(new Set(D.ids).size,8);
 const seen=new Set();
 for(let i=0;i<256;i++){
  const r=trial(D,i);
  assert.ok(Math.max(...r.v.map(Math.abs))<=.500001);
  assert.equal(r.links,C.models.narrow.states.sparse.links);
  assert.ok(!seen.has(r.ask.join(',')));seen.add(r.ask.join(','));
  const q=classify(r);
  assert.deepEqual(q.full,r.events.filter(e=>e[7]).map(e=>e[0]));
  assert.equal(classify(r,50).seen.size,0);
 }
 assert.equal(S.held.n,247);assert.equal(S.all.requests,1024);
 assert.equal(D.results[0].events.length,0);assert.equal(S.groups[1].exact,8);
});
test('The largest independent group passes every subset request in the original network',()=>{
 const pass=D.results.map((r,i)=>classify(trial(D,i)).exact);
 const valid=pass.map((x,i)=>i).filter(m=>pass.every((ok,n)=>ok||!!(n&~m)));
 const best=Math.max(...valid.map(m=>targets(D,m).length));
 assert.equal(best,S.size);assert.deepEqual(valid.filter(m=>targets(D,m).length===best),S.best);
});
test('All 64 influence counts are recoverable from the event log',()=>{
 const outs=D.results.map((r,i)=>new Set(classify(trial(D,i)).full));
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){
  const id=D.ids[j],v=outs.filter((out,k)=>!(k>>i&1)&&out.has(id)!==outs[k|1<<i].has(id)).length;
  assert.equal(v,S.toggle[i][j]);
 }
 assert.ok(S.dependence>=-1e-10&&S.entropy<=8);
});
test('Pair search respects peak, sum of magnitudes and squared-drive bounds',()=>{
 for(const key of Object.keys(D.revised)){
  const m=Number(key),a=trial(D,m),b=trial(D,m,true);
  assert.equal(a.ask.length,2);
  for(const f of [x=>Math.abs(x),x=>x*x]){
    const cost=v=>v.map(f).reduce((x,y)=>x+y);
    assert.ok(cost(b.v)<=cost(a.v)+1e-8);
  }
  assert.ok(Math.max(...b.v.map(Math.abs))<=.500001);
 }
 assert.deepEqual(classify(trial(D,24)).missed,[2125,4642]);
 assert.equal(classify(trial(D,24,true)).exact,true);
 assert.deepEqual(classify(trial(D,48,true)).extra,[6184]);
 assert.equal(S.groups[2].exact,22);assert.equal(S.after,27);
});
test('Only eligible neurons respond and all displayed traces begin at the correct soma',()=>{
 const {xyz,flags,paths}=environment(D,C);
 for(const e of [...D.results,...Object.values(D.revised)])for(const [id]of e.events){
   assert.ok([0,3].includes(flags[id-1]));assert.ok(paths.has(id));
 }
 for(const [id,T]of paths)for(let i=0;i<3;i++)assert.ok(Math.abs(T[30+i]/100-xyz[(id-1)*3+i])<.006);
});
test('Transfer and recalibration keep the original target IDs visible',()=>{
 for(const [name,rr]of Object.entries(D.tests)){
   assert.equal(rr.length,D.ids.length);
   assert.equal(rr.filter((r,i)=>classify({...r,ask:[D.ids[i]]}).exact).length,S.controls[name]);
 }
 for(const [key,rr]of Object.entries(D.fit)){
   assert.deepEqual(rr.filter(r=>D.ids.includes(r.cell)&&classify({...r,ask:[r.cell]}).exact).map(r=>r.cell).sort((a,b)=>a-b),S[key].matched);
 }
});
test('The same 32 bit patterns are replayed for both mesh and tissue checks',()=>{
 const masks=Array.from({length:256},(_,i)=>i).filter(i=>!(i&~S.best[0]));
 assert.equal(masks.length,32);
 for(const [name,samples]of Object.entries(D.subset)){
   assert.deepEqual(Object.keys(samples).map(Number),masks);
   assert.equal(masks.filter(i=>classify({...samples[i],ask:targets(D,i)}).exact).length,S.subset[name]);
 }
 assert.equal(S.subset.subcoarse,32);
 assert.equal(S.subset.subthick,12);
});
