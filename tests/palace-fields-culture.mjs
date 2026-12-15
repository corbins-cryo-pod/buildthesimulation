import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {methods,remoteMask,focalStats,stepAt} from '../public/models/cortex/validation/culture/fields/model.js';
import {header,scoreTrials} from '../public/models/cortex/validation/culture/fields/trials.js';
const D=JSON.parse(readFileSync('public/models/cortex/validation/culture/fields/results.json'));
const R=JSON.parse(readFileSync('public/models/cortex/validation/culture/reach/study.json'));
const C=D.cultures;
test('The contact maps preserve their physical pitch and pad identities',()=>{
 for(const [k,rows]of Object.entries(D.layouts)){
  assert.equal(rows.length,256);assert.equal(new Set(rows.map(x=>x.join(','))).size,256);
  if(k==='virtual')assert.deepEqual(rows,R.layout.flatMap(s=>s.pads));
  if(k==='plane')assert.ok(rows.every(p=>p[2]===0));
  if(k==='lattice')assert.deepEqual([0,1,2].map(i=>new Set(rows.map(p=>p[i])).size),[8,8,4]);
 }
});
test('All cohorts use their own source population and nested candidate sets',()=>{
 assert.deepEqual(C.map(x=>x.seed),R.cultures.map(x=>x.seed));
 for(const [i,c]of C.entries()){
  for(const k of methods){
   const d=c.designs[k],clean=new Set(d.fine);
   assert.equal(clean.size,d.fine.length);
   assert.ok(d.fine.every(id=>id>=1&&id<=10000));
   assert.deepEqual(d.shared,d.fine.filter(id=>d.coarse.includes(id)).sort((a,b)=>a-b));
   assert.ok(d.intersect.every(id=>clean.has(id)));
   assert.ok(d.fine.length+d.added.length<=d.proposed);
   assert.ok(d.added.every(id=>!clean.has(id)));assert.ok(d.added.length<=d.alternatives);
   if(k==='shank')assert.deepEqual(d.fine,R.cultures[i].single.filter(v=>v[2]).map(v=>v[0]));
   if(k==='plane')assert.equal(d.intersect.length,0);
   assert.equal(d.excluded,k==='shank'?R.cultures[i].overlap:0);
  }
 }
 assert.deepEqual(C.map(c=>c.designs.plane.fine.length),[76,77,77]);
 assert.deepEqual(C.map(c=>c.designs.virtual.fine.length),[98,93,102]);
 assert.deepEqual(C.map(c=>c.designs.virtual.intersect.length),[64,56,67]);
 const v=C[0].designs.virtual;
 assert.equal(v.shared.filter(id=>v.refined.includes(id)).length,62);
 assert.equal(C[0].designs.fixed.fine.length,16);
});
test('The finite library retests and cell depths reproduce the study tables',()=>{
 for(const [k,counts,retests,deep]of [['plane',[77,82,82],77,4],['shank',[82,91,98],171,243],['virtual',[98,95,103],43,274],['lattice',[62,58,50],0,129]]){
   const runs=C.map(c=>c.designs[k]);
   assert.deepEqual(runs.map(d=>new Set([...d.fine,...d.added]).size),counts);
   assert.equal(runs.reduce((n,d)=>n+d.alternatives,0),retests);
   for(const d of runs)assert.deepEqual(d.anatomy.map(r=>r[0]),d.fine);
   assert.equal(runs.flatMap(d=>d.anatomy).filter(r=>r[1]>=100).length,deep);
 }
});
test('Focal efficacy and translation stress use matched commands and target IDs',()=>{
 assert.deepEqual([0,1,2,3,4].map(j=>focalStats(C,j).clean),[94,5,64,21,6]);
 for(const c of [...C,{focus:D.repeat}]){
  const a=c.focus;
  assert.equal(Object.keys(a.groups).length,32);
  for(const rows of Object.values(a.groups)){
   assert.equal(rows[0][2],rows[1][2]);
   for(const [sigma,offset,mv,ok,hit,extra,hidden]of rows){
    assert.ok(hidden<=extra);assert.equal(!!ok,!!hit&&!extra);
    assert.ok(Math.abs(mv)<=100);
   }
  }
  const [orig,shift]=a.examples;
  assert.ok(Math.abs(Math.hypot(...orig.center.map((x,i)=>x-shift.center[i]))-10)<.003);
  for(const row of a.examples){
   assert.equal(row.targetTimes.length,123);assert.equal(row.target,orig.target);
   assert.equal(row.extra.length,Object.keys(row.first).length);
   assert.ok(row.hidden.every(id=>row.extra.includes(id)));
  }
 }
 assert.deepEqual([0,.67,1].map(stepAt),[50,300,1500]);
});
test('Unselected first responders and the broad-field maps agree with their scores',()=>{
 assert.equal(D.remote.length,36);
 for(const row of D.remote.filter(x=>x.mask)){
   const a=remoteMask(row);
   assert.equal(a.filter(x=>x).length,row.any);
   assert.equal(a.filter(x=>x===2).length,row.full);
 }
 assert.deepEqual(D.near.map(x=>x.ids),[[],[7760],[7760],[],[9080],[9080]]);
 assert.equal(D.remote.filter(x=>x.mask).length,6);
});
test('The validation panel includes failures and the independently measured counts',()=>{
 const b=D.benchmark;
 assert.equal(b.gains.length,8);assert.equal(b.gains[0].valid,0);
 assert.equal(b.gains.find(g=>g.gain===2.5).valid,15);
 for(const group of [b.sweeps,b.alternative]){
   assert.equal(Object.keys(group).length,8);
   for(const r of Object.values(group))assert.equal(r.predictions.length,15);
   assert.deepEqual([51,54,58].map(s=>group[s].recorded),[3,2,12]);
   assert.ok([51,54,58].every(s=>group[s].predictions.every(p=>p[0]===0)));
 }
 assert.equal(D.human.length,3);
 for(const h of D.human){
   assert.equal(h.tests.length,10);assert.ok(h.tests[1].soma>0);
   assert.ok(h.tests.slice(2).every(v=>!v.soma));
 }
});
test('The experimental importer preserves axon-only extras, shams and coverage',()=>{
 const a='A,1,one,1,1|2|3,1,1,1|2',b='A,2,sham,-,1|2|3,-,-,-';
 const rows=scoreTrials([header,a,b].join('\n'));
 assert.equal(rows[0].hidden,1);assert.equal(rows[0].exact,false);assert.equal(rows[1].exact,true);
 for(const bad of [a,b.replace('1|2|3','1|2'),b.replace('sham','one'),b.slice(0,-1),b.replace(',-,-,-',',2,-,-'),b.replace('1|2|3','3|2|2')]){
  assert.throws(()=>scoreTrials([header,a,bad].join('\n')));
 }
});
