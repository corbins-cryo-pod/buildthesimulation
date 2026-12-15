import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {counts,timeAt} from '../public/models/cortex/validation/culture/reach/model.js';
const {layout,cultures:C}=JSON.parse(readFileSync('public/models/cortex/validation/culture/reach/study.json'));
const sum=a=>a.reduce((a,b)=>a+b,0);
const pass=([hits,extra,hidden,miss])=>!extra&&!miss;
test('Eight supports and nested commands preserve original denominators',()=>{
 assert.equal(layout.length,8);
 const pads=layout.flatMap(s=>s.pads);
 assert.equal(new Set(pads.map(p=>p.join(','))).size,256);
 for(const s of layout)assert.deepEqual(s.pads.map(v=>v[2]),Array.from({length:32},(_,i)=>85+10*i));
 assert.equal(C.length,3);
 for(const c of C){
  assert.equal(Buffer.from(c.xyz,'base64').length,60000);
  assert.equal(c.available+c.omitted.length,10000);
  assert.equal(c.omitted.length,c.overlap);
  assert.equal(new Set(c.single.map(v=>v[0])).size,c.single.length);
  for(const [id,n,f,b,branches] of c.single){
    assert.ok(!c.omitted.includes(id)&&[64,128,256].includes(n));
    if(f)assert.equal(branches,1);
  }
 }
 assert.deepEqual(C.map(c=>[64,128,256].map(n=>counts(c,n).length)),[[31,58,78],[28,63,87],[20,68,95]]);
 assert.deepEqual(C.map(c=>counts(c,256,true).length),[74,79,87]);
});
test('Sampled subsets, exhaustive masks and the 24-target extension',()=>{
 for(const [i,c]of C.entries()){
  assert.equal(new Set(c.group).size,8);
  assert.ok(c.group.every(id=>counts(c,256).includes(id)));
  assert.equal(Object.keys(c.masks).length,i?32:256);
  for(const [m,v]of Object.entries(c.masks)){
   assert.ok(pass(v));assert.equal(v[0],(+m).toString(2).replaceAll('0','').length);
  }
  assert.equal(Object.keys(c.grid8).length,32);
  for(const [tag,v]of Object.entries(c.grid8))assert.deepEqual(v,c.masks[tag.slice(1)]);
  assert.equal(Object.keys(c.stretch).length,30);
  assert.equal(Object.values(c.stretch).filter(pass).length,[3,23,15][i]);
  for(const [m,v]of Object.entries(c.stretch))assert.equal(v[0]+v[3],Number(m.slice(1)).toString(2).replaceAll('0','').length);
 }
});
test('The refits use the same targets and stay within both current constraints',()=>{
 for(const c of C)for(const [name,[a,b]]of Object.entries(c.wide)){
  assert.deepEqual(a.targets,b.targets);
  assert.ok(b.current<=a.current);
  for(const z of [a,b]){
    assert.equal(z.targets.length,z.hits.length+z.miss.length);
    assert.equal(new Set([...z.targets,...z.extra]).size,z.targets.length+z.extra.length);
    assert.ok([...z.hits,...z.miss].every(id=>z.targets.includes(id)));
    assert.ok(z.hidden.every(id=>z.extra.includes(id)));
    assert.ok([...z.hits,...z.extra].every(id=>z.at[id]>=51&&z.at[id]<=1500));
    assert.ok(z.weights.every(([j,w])=>j>=0&&j<256&&Math.abs(w)<=.500001));
    assert.ok(Math.abs(sum(z.weights.map(w=>Math.abs(w[1])))-z.current)<1e-5);
    if(name==='off')assert.equal(z.tx,0);
  }
 }
 for(const [mode,expected]of [['fine',[142,233,23,160,82,5]],['off',[142,233,23,160,82,5]],['coarse',[143,245,24,159,86,5]]]){
  const results=[0,1].flatMap(i=>['hits','extra','hidden'].map(k=>sum(C.map(c=>c.wide[mode][i][k].length))));
  assert.deepEqual(results,expected);
 }
});
test('Shown branch events are measured, and pair examples match the full study',()=>{
 for(const c of C){
  const b=c.branch;
  assert.ok(c.wide.fine[0].hidden.includes(b.id)&&!c.wide.fine[1].extra.includes(b.id));
  assert.equal(b.before[0],-1);assert.equal(b.before[17],0);
  assert.ok(b.before[3]>0&&b.before[4]>0);assert.deepEqual(b.after,[]);
  assert.equal(Buffer.from(b.xyz,'base64').length,738);
  for(const v of [b.before,...Object.values(c.pair.before),...Object.values(c.pair.after)]){
    assert.equal(v.length,130);
    for(const [j,k]of [[0,10],[2,86],[3,102],[4,122]])assert.equal(v[j],v[7+k]||-1);
  }
  const [original,tuned]=c.scores.pairs[c.pair.n-1];
  assert.ok(original[1]>0&&pass(tuned));assert.equal(tuned[0],2);
  assert.deepEqual(c.scores.pairs,c.scores.offpairs);
 }
 assert.deepEqual([0,1].map(i=>C.flatMap(c=>c.scores.pairs).filter(p=>pass(p[i])).length),[8,33]);
 assert.deepEqual([timeAt(0),timeAt(.78),timeAt(1)],[50,280,1500]);
});
