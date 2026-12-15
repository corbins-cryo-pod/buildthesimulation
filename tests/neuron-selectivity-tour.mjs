import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {chapters,tools,reportFor} from '../public/simulations/neuron-selectivity/story.js';
import {volume,commands,tree,sheet,network,synapses,timing,summaries} from '../public/simulations/neuron-selectivity/data.js';
import {homeSimulationLinks} from '../src/data/simulations.js';
const root='public/models/cortex/validation/',dir='public/simulations/neuron-selectivity/';
const json=f=>JSON.parse(readFileSync(root+f+'.json'));
const read=p=>json('culture/'+p);
const loadGz=f=>JSON.parse(gunzipSync(readFileSync('public/models/cortex/propagation/'+f+'.json.gz')));
test('Chapter links, instruments, publication notes and directory entry',()=>{
 assert.equal(new Set(chapters.map(c=>c.id)).size,17);
 const refs=new Set(chapters.flatMap(c=>c.tools));
 assert.deepEqual(refs,new Set(Object.keys(tools)));
 assert.equal(new Set(Object.keys(tools).map(reportFor)).size,21);
 for(const k of refs){
  const [,url]=tools[k];
  if(url.includes('/validation/culture/'))assert.ok(existsSync('public'+url+'index.html'),url);
  const file='PALACE_'+reportFor(k)+'.md';
  assert.equal(readFileSync(dir+'notes/'+file,'utf8'),readFileSync('docs/cortex/'+file,'utf8'));
 }
 assert.equal(homeSimulationLinks.filter(t=>t.href==='/simulations/neuron-selectivity/').length,1);
});
test('Same 3D geometry, all switch states and sheath outcomes',()=>{
 const map=volume(read('volume/culture'));
 assert.equal(map.xyz.length,30000);
 assert.deepEqual(map.layouts.map(q=>q.available),[10000,9847,9712,9404]);
 const c=commands(read('address/study'));
 assert.equal(c.ids[0],6002);assert.ok(c.all[1].exact);
 assert.deepEqual(c.all[255].extra,[468]);
 assert.equal(c.all.filter(a=>a.exact).length,154);
 assert.deepEqual(c.boards.map(b=>b.filter(s=>s.ok).length),[32,12,20]);
 assert.equal(c.boards[0].reduce((q,x)=>q|x.code,0),214);
});
test('Anatomy, measured joint events and geometry search stay distinct',()=>{
 const a=tree(loadGz('arbor-571654895-20'),loadGz('replay-571654895-20-0.005'));
 assert.equal(a.filter(n=>n.ax).length,906);assert.equal(a.filter(n=>n.arrival[1]>0).length,0);
 assert.ok(a.some(n=>n.arrival[0]>0));
 const sample=json('optotagging').pulses.filter(p=>!p.selection);
 assert.equal(sample.length,39);assert.ok(sample.every(p=>p.post[0]==='1'));
 const d=json('design').rows;
 assert.equal(d.length,324);assert.equal(d.filter(r=>r.margin>0).length,1);
 assert.equal(d.filter(r=>r.margins).length,9);
});
test('Full 10,000-cell maps agree with active and connected studies',()=>{
 const a=sheet(read('active'));assert.equal(a.length,10000);
 assert.equal(a.filter(q=>q[2]===3).length,9412);
 assert.equal(a.filter(q=>q[2]>=2).length,9905);
 const n=network(read('optimization/study'),[1,2,3,4].map(i=>read('optimization/round-'+i)));
 assert.deepEqual(n.modes.map(m=>m[39].passes),[7328,9167,8163]);
 assert.equal(n.modes[1].filter(c=>c.ok===1000&&c.off===0).length,0);
});
test('Pooled timing and synaptic summaries retain correct denominators',()=>{
 const trials=timing(['A','B','C'].map(c=>read('timing/'+c)));
 assert.deepEqual(trials.map(t=>[t.hit,t.extra]),[[2874,1047],[2969,597],[2984,487]]);
 const s=synapses(read('sensitivity/results'));
 assert.deepEqual(s.map(t=>t.stat.hit),[5144,13902,14162,14247]);
 for(const row of s){assert.equal(row.stat.n,15000);assert.equal(row.rows.length,1000)}
 assert.deepEqual(summaries.slots,[s[0].stat.slots,s[3].stat.slots]);
});
test('Layout, ribbon and order illustrations match published tables',()=>{
 const note=k=>readFileSync(dir+'notes/PALACE_'+k+'.md','utf8');
 const tables=k=>note(k).split('\n').filter(l=>l.startsWith('|')).map(r=>r.split('|').slice(1,-1).map(c=>c.trim()));
 const f=tables('FIELDS').slice(2,6);
 assert.deepEqual(summaries.compare,[f.map(r=>+r[5]),f.map(r=>+r[2])]);
 for(const [n,width,count,pitch] of summaries.ribbon){
  const rows=tables('FABRICATION').filter(r=>+r[0]===n);
  assert.ok(rows.some(r=>+r[4]===width&&+r[1]===pitch));
  assert.ok(rows.some(r=>+r[4]===count));
 }
 const order=tables('ORDER').find(r=>r[0]==='128'&&r[1]==='32');
 assert.deepEqual(summaries.order,order.slice(2,5).map(r=>r.split('/').map(Number)));
});
