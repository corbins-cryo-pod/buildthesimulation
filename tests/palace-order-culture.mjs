import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {byPosition,aggregate,omitted,ribbons,methods,loads,shuffled} from '../public/models/cortex/validation/culture/order/model.js';
const read=k=>JSON.parse(readFileSync('public/models/cortex/validation/culture/'+k+'/results.json','utf8'));
const D=read('order'),old=read('fabrication').samples;
const positions=[0,1,2,3,4];
const sum=a=>a.reduce((a,b)=>a+b,0);
test('Five rotations preserve every group and count each target once per position',()=>{
 assert.deepEqual(D.map(c=>c.seed),[386721,410317,527119]);
 for(const c of D){
  assert.equal(Object.keys(c.cases).length,14);
  for(const [key,v]of Object.entries(c.cases)){
   assert.equal(v.n,5000);assert.equal(v.slots.length,5);
   for(const s of v.slots){
    assert.equal(s.hits+s.early+s.otherMiss,1000);assert.ok(s.axonOnly<=s.otherMiss);
   }
   for(const f of ['hits','early','otherMiss','full'])assert.equal(sum(v.slots.map(m=>m[f])),v[f]);
   if(!key.startsWith('last')){
    assert.equal(v.hist.length,220);assert.equal(sum(v.hist),v.extra);
   }
  }
  for(const f of ['on','off']){
   const p=c.pairs[f];
   assert.equal(byPosition([c],f,0)-p.lost+p.gained,byPosition([c],f,4));
   assert.equal(p.earlyAmongLoss+p.incompleteAmongLoss,p.lost);
  }
 }
 assert.deepEqual(positions.map(i=>byPosition(D,'on',i)),[14883,14714,14541,14219,5144]);
 assert.deepEqual(positions.map(i=>byPosition(D,'off',i)),[14866,14714,14559,14404,14247]);
 assert.equal(byPosition(D,'on',4,'axonOnly'),5076);assert.equal(byPosition(D,'off',4,'axonOnly'),65);
});
test('Spacing changes coverage, unintended responses and the last group separately',()=>{
 for(const [i,k]of ['gap50','on0','gap150'].entries()){
  const z=aggregate(D,k);assert.equal(z.hits,[14561,12697,9647][i]);
  assert.equal(z.extra,[14896,13989,12165][i]);assert.equal(z.cumulative.at(-1),z.extra);
  assert.equal(z.extraFull,[6462,4358,2553][i]);
 }
 assert.deepEqual(['last350','on0','last500'].map(k=>aggregate(D,k).slots[4].hits),[2335,1021,8]);
});
test('Paired omissions retain the same sampled IDs at both loads and in the disconnected controls',()=>{
 for(const c of D){
  const ids=c.single.slice(0,5).map(r=>r.id);assert.equal(new Set(ids).size,5);
  for(const tests of [c.single,c.disabled]){
   assert.deepEqual(tests.map(r=>r.id),[...ids,...ids]);assert.deepEqual(tests.slice(5).map(r=>r.slot),[1,2,3,4,5]);
  }
 }
 for(const n of [1000,5000]){
  const z=omitted(D,n);assert.equal(z.total,15);
  assert.equal(z.original,n===1000?15:12);assert.equal(z.silent,n===1000?15:0);
  assert.equal(z.retained,n===1000?0:3);assert.equal(z.other,n===1000?5:12);
  assert.equal(omitted(D,n,false).silent,15);
 }
});
test('All 63 array replays preserve prior targets, exclusion zones and pad ownership',()=>{
 for(const [i,c]of D.entries()){
  assert.equal(c.seed,old[i].seed);assert.equal(c.ribbons.length,21);
  for(const [b,n]of loads){
   const a=c.ribbons.filter(r=>r.n===n&&r.budget===b);
   assert.equal(a.length,n===32?15:3);assert.equal(new Set(a.map(r=>r.method)).size,a.length);
   for(const v of a){
    assert.deepEqual(v.targetIDs,old[i].cases[b].group.slice(0,n));
    assert.deepEqual(v.pads,a[0].pads);assert.equal(new Set(v.pads.flat()).size,v.pads.flat().length);
    assert.ok(v.pads.flat().every(p=>p>=0&&p<256&&(p+1)%(256/b)===0));
    assert.equal(v.hits,sum(v.hitsByID));assert.equal(v.extra,v.extraIDs.length);
    assert.ok(v.extraIDs.every(id=>!v.targetIDs.includes(id)&&!old[i].omitted.includes(id)));
    assert.deepEqual([0,1,2,3].map(slot=>v.slot.filter(x=>x===slot).length),v.method==='all'?[n,0,0,0]:[n/4,n/4,n/4,n/4]);
   }
  }
  assert.equal(shuffled([c]).n,12);
 }
 assert.deepEqual(methods.map(k=>{const v=ribbons(D,128,32,k);return [v.hits,v.extra,v.extraFull,v.exact]}),[[70,41,36,0],[77,36,25,0],[92,10,2,0]]);
 assert.equal(shuffled(D).n,36);
});
