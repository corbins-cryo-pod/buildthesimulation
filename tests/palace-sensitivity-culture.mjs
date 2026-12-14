import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chapters,rotation,get,threshold,probability,options} from '../public/models/cortex/validation/culture/sensitivity/model.js';
const read=k=>JSON.parse(readFileSync('public/models/cortex/validation/culture/'+k+'/results.json','utf8'));
const previous=read('order'),{rows,example}=read('sensitivity');
test('Original and disconnected runs match all five previous cyclic orders',()=>{
 assert.equal(rows.length,3);
 for(const [j,c]of rows.entries()){
  assert.equal(c.seed,previous[j].seed);assert.equal(Object.keys(c.cases).length,72);
  for(let i=0;i<5;i++)for(const [tag,old]of [['base','on'],['off','off']]){
   const a=c.cases[tag+(i||'')],b=previous[j].cases[old+i];
   assert.deepEqual(a.slots,b.slots.map(v=>v.hits));assert.equal(a.extra,b.extra);
   assert.equal(a.extraFull,b.extraFull);assert.equal(a.total,b.hits);
   for(const [current,key]of [['hit','hits'],['other','otherMiss'],['early','early'],['axon','axonOnly']])assert.equal(a[current],b.slots[4][key]);
  }
  for(const a of Object.values(c.cases)){
    assert.equal(a.hit+a.early+a.other,1000);assert.ok(a.axon<=a.other);
    assert.equal(a.slots[4],a.hit);assert.equal(a.slots.reduce((n,m)=>m+n,0),a.total);
    assert.ok(a.extra<=5000&&a.extraFull<=a.extra);
  }
 }
});
test('Within-ID gains, losses, terminal events and randomized transmission use separate denominators',()=>{
 const base=rotation(rows,'base');
 assert.equal(base.hit,5144);assert.equal(base.n,15000);assert.equal(rotation(rows,'off').hit,14247);
 for(const k of Object.keys(options)){
  const q=rotation(rows,k);assert.equal(q.n,15000);
  assert.equal(base.hit+q.rescued-q.lost,q.hit);
 }
 for(const p of [10,30,50,100])assert.equal(probability(rows,p).n,p===100?3000:9000);
 assert.deepEqual(['g90','base','g110','g50','n50'].map(k=>get(rows,k).hit),[1421,1021,742,2792,2685]);
 for(const c of rows){
  assert.equal(c.cases.off.transmissions,0);
  assert.equal(c.cases.exc.iBefore,0);assert.equal(c.cases.inh.eBefore,0);
  for(const k of ['base','off','exc','inh','g50','mixed']){
   const r=c.cases[k];assert.equal(r.arrivals.length,90);
   assert.equal(r.eBefore,r.arrivals.slice(0,40).reduce((n,a)=>n+a[0],0));
   assert.equal(r.iBefore,r.arrivals.slice(0,40).reduce((n,a)=>n+a[1],0));
  }
  for(const k of ['async','sync'])assert.equal(c.cases[k].prep,c.cases[k+'Sham'].prep);
 }
});
test('Peak thresholds and score-only blanks preserve the underlying response',()=>{
 for(const c of rows)for(const k of ['base','off']){
  const r=c.cases[k];assert.equal(r.thresholds[0][3],r.hit);
  for(const a of r.thresholds)assert.deepEqual(a,[...a].sort((x,y)=>y-x));
  for(let i=0;i<5;i++)assert.ok(r.thresholds[0][i]>=r.thresholds[1][i]);
 }
 assert.deepEqual([0,1,2,3,4].map(j=>threshold(rows,'base',j)),[2057,2056,1948,1021,67]);
 assert.equal(get(rows,'baseMaskScore').hit,843);assert.equal(get(rows,'baseOpenScore').hit,1021);
});
test('The 3D animation preserves cell identities and solver events',()=>{
 assert.equal(chapters.length,10);assert.equal(example.coords.length,123);assert.equal(example.ids.length,1000);
 assert.equal(new Set(example.ids).size,1000);assert.equal(example.positions.length,1000);
 const ix=example.ids.indexOf(2);assert.ok(ix>=0);
 for(const k of Object.keys(options)){
   const v=example.vm[k],points=example.pulses[k],r=rows[0].cases[k];
   assert.equal(points.length,1000);assert.equal(v.volt.length,161);
   assert.ok(v.volt.every(v=>v.length===123));assert.equal(v.soma.length,801);
   assert.deepEqual([points[ix][1],points[ix][2]],[v.events[0],v.events[2]]);
   assert.equal(points.filter(q=>q[3]===0).length,r.hit);assert.equal(points.filter(q=>q[3]===1).length,r.early);
 }
 assert.equal(example.vm.base.peak,-4.81);assert.equal(example.vm.off.peak,5.92);
 assert.deepEqual(example.vm.base.events,[-1,471,588]);
});
