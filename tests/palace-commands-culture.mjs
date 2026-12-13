import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {unpack,numbers,when,evaluate} from '../public/models/cortex/validation/culture/optimization/events.js';
import {groups,design,decodeRun} from '../public/models/cortex/validation/culture/network-data.js';
const load=name=>JSON.parse(readFileSync(new URL('../public/models/cortex/validation/culture/'+name+'.json',import.meta.url)));
const old=[...load('network'),...load('network-coverage')];
const previous=groups.map(seed=>decodeRun(old.find(r=>r.seed===seed)));
const assignments=design(previous);
const D=load('optimization/study');
const runs=[1,2,3,4].flatMap(i=>load('optimization/round-'+i).map(unpack));
test('The four assigned rounds and every previous network event are preserved',()=>{
 assert.equal(runs.length,40);
 assert.equal(D.xy,load('replay/events').xy);
 for(const [j,r] of runs.entries())for(let i=0;i<10000;i++){
  assert.equal(!!r.want[i],assignments[4*i+Math.floor(j/10)]===j%10+1);
  if(j<10)for(let k=0;k<5;k++)assert.equal(r.probes[10*i+k],previous[j].times[10*i+k+5]);
 }
});
test('Cross-check trial totals, cell failure sets and both scoring rules',()=>{
 for(const a of [0,1])for(const r of [0,1]){
  const key=(a?'fit':'before')+(r?'_strict':'_full');
  const expected=D.summary[key];
  for(const [range,counts] of Object.entries(expected)){
   const [start,last]=range.split('-').map(Number);
   const {series,hit,extra}=evaluate(runs.slice(start-1,last),a,r);
   const x=series.at(-1),n=(last-start+1)/10;
   assert.equal(x.passes,counts.passes);assert.equal(x.hits,counts.hits);
   assert.equal(x.extras,counts.extras);assert.equal(series.filter(s=>s.ok===1000&&s.off===0).length,counts.exact_patterns);
   assert.equal(hit.filter(v=>v<n).length,counts.missed_cells);
   assert.equal(extra.filter(v=>v).length,counts.extra_cells);
   assert.equal(x.mask.filter(v=>v===3).length,counts.both);
   assert.equal(counts.passes,10000-counts.missed_cells-counts.extra_cells+counts.both);
  }
 }
 assert.equal(D.summary.before_full['1-10'].passes,8843);
 assert.equal(D.summary.before_strict['1-10'].passes,8244);
 for(const arm of ['before','fit'])assert.ok(D.summary[arm+'_strict']['1-40'].passes<=D.summary[arm+'_full']['1-40'].passes);
});
test('The sampled voltage trace and the charge-balanced corrective envelope match the demo',()=>{
 const r=runs[0],i=6379;
 assert.equal(r.want[i],0);assert.equal(when(r,i,0,false),481);assert.equal(when(r,i,1,true),0);
 for(const a of [0,1]){
  const v=numbers(D.trace[a],Int16Array);
  assert.equal(v.length,3*3001);
  for(const k of [0,2]){
   let first=0;
   for(let t=51;t<=1500;t++)if(v[3*t+k]>=0){first=t;break}
   assert.equal(first,r.probes[10*i+5*a+k]);
  }
 }
 assert.equal(D.extended.filter(x=>x.pattern===1).length,2);
 assert.equal(D.site,15743);
 const drive=numbers(D.drive,Int32Array);
 assert.equal(drive.length,1500);assert.equal(drive.findIndex(Boolean),221);
 assert.equal(drive.slice(1450).some(Boolean),false);assert.ok(Math.abs(drive.reduce((a,b)=>a+b))<750);
 assert.equal(D.groups.length,40);
 for(const pair of D.groups)for(const arm of pair){
  assert.ok(arm.peak_uA<=1.200001&&arm.bank_uA<=900.0001);
  assert.ok(arm.abs_nC>0&&arm.sites>0);
 }
});
test('The network page links to its interactive continuation',()=>{
 const path='../public/simulations/crystal-palace/validation/culture/active/steering/network/';
 const read=s=>readFileSync(new URL(path+s,import.meta.url),'utf8');
 assert.match(read('index.html'),/href="\.\/optimization\/"/);
 assert.match(read('optimization/index.html'),/optimization\/load.js/);
});
