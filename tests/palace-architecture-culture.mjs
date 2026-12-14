import {readFileSync}from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {layouts,connect,presets,positions,selected,supportRows,rowCSV,routing,challengeSummary,aggregate,largeSummary,time}from '../public/models/cortex/validation/culture/architecture/study.js';
const load=p=>JSON.parse(readFileSync('public/models/cortex/validation/culture/'+p+'.json'));
const D=connect(load('architecture/study'),load('reach/study')),C=D.cultures;
test('Support positions, pitches, orientation and lead accounting match the layout files',()=>{
 assert.equal(C.length,3);assert.deepEqual(C.map(c=>c.seed),[386721,410317,527119]);
 for(const k of layouts){
  const pads=supportRows(D,k).flatMap(r=>r.pads);
  assert.equal(pads.length,256);
  assert.equal(new Set(pads.map(r=>r.join(','))).size,256);
 }
 for(let j=0;j<4;j++)for(let i=0;i<32;i++){
  const [a,b,c]=[D.pads[j][i],D.pads[j+4][i],D.pads[j+8][i]];
  assert.equal(c[2],0);assert.equal(a[2],85+10*i);
  assert.deepEqual(b.map((v,k)=>v-a[k]),j<2?[0,10,0]:[10,0,0]);
  if(i>0)assert.equal(Math.hypot(...c.map((v,k)=>v-D.pads[j+8][i-1][k])),10);
 }
 assert.deepEqual(routing(presets.hybrid,1,1,1),{lanes:[32,32,32,32],capacity:9,peak:32,levels:4});
 assert.equal(routing(presets.twin,1,1,1).levels,8);
 assert.equal(rowCSV(D,presets.twin).trim().split('\n').length,257);
 assert.equal(rowCSV(D,[10]).trim().split('\n')[1],'S3,1,95,40,0,9,5,0');
});
test('The same four supports and cells underlie both new designs',()=>{
 for(const [i,c]of C.entries()){
  assert.equal(positions(c).length,10000);
  assert.equal(c.omitted.length,[128,128,136][i]);
  assert.equal(c.designs.hybrid.rerouted,[4442,4331,4254][i]);
  for(const k of layouts){
   const z=c.designs[k],lost=new Set(k==='plane'?[]:k==='shank'?c.eightOmitted:c.omitted);
   assert.equal(z.overlap,lost.size);
   assert.ok(z.best.every(id=>id>=1&&id<=10000&&!lost.has(id)));
   assert.ok(z.both.every(id=>z.fine.includes(id)));assert.ok(z.fine.every(id=>z.best.includes(id)));
   assert.equal(z.best.length,new Set(z.best).size);
   if(presets[k]){
    const acc=selected(c,presets[k]);assert.deepEqual(z.best,acc.best);
    assert.ok(z.both.every(id=>acc.both.includes(id)));
   }
  }
 }
 assert.deepEqual(aggregate(C,'shank').slice(4),[787,20140]);
 assert.deepEqual(aggregate(C,'hybrid').slice(4),[392,13027]);
 assert.deepEqual(aggregate(C,'plane').slice(0,2),[241,215]);
});
test('All 495 allocations include exactly 16 single-face options and training excludes the test culture',()=>{
 const options=[];
 for(let m=0;m<4096;m++){
  const rows=Array.from({length:12},(_,k)=>k).filter(j=>m>>j&1);
  if(rows.length!==8)continue;
  const dual=rows.filter(i=>i<4&&rows.includes(i+4)).length;
  options.push({rows,dual,both:C.map(c=>selected(c,rows).both.length)});
 }
 assert.equal(options.length,495);
 const light=options.filter(o=>!o.dual);assert.equal(light.length,16);
 const live=options.filter(o=>new Set(o.rows.filter(i=>i<8).map(i=>i%4)).size===4);
 assert.equal(live.length,321);
 for(const [q,choices]of [[options,D.choices],[light,D.limited],[live,D.engaged]])for(const [i,choice]of choices.entries()){
  const score=o=>{
   const a=o.both.filter((_,k)=>k!==i);
   return [-a[0]-a[1],-Math.min(...a),o.dual,...o.rows];
  };
  const ranked=q.slice().sort((a,b)=>{const x=score(a),y=score(b),j=x.findIndex((v,n)=>v!==y[n]);return j<0?0:x[j]-y[j]});
  assert.deepEqual(ranked[0].rows,choice.rows);assert.deepEqual(ranked[0].both,choice.both);
 }
});
test('Transfer figures separate the three physical constraints',()=>{
 assert.deepEqual([D.choices,D.engaged,D.limited].map(arr=>arr.reduce((n,o,j)=>n+o.both[j],0)),[238,230,217]);
 assert.deepEqual(aggregate(C,'hybrid').slice(0,4),[240,227,114,38]);
 assert.deepEqual(aggregate(C,'twin').slice(0,4),[241,229,219,72]);
});
test('Group classifications keep true responders separate from extra cells and preserve timing',()=>{
 assert.deepEqual([0,.68,1].map(time),[50,315,1500]);
 for(const c of C)for(const k of layouts.slice(1)){
  const z=c.designs[k];assert.equal(z.patterns.length,32);
  assert.equal(new Set(z.patterns.map(r=>r[0])).size,32);
  assert.deepEqual(z.patterns[0].slice(0,4),[0,1,1,1]);
  for(const p of z.patterns)for(let j=0;j<3;j++){
   const [miss,extra,hidden]=p[j+4];assert.ok(hidden<=extra);assert.equal(!!p[j+1],miss+extra===0);
  }
  for(const x of [...z.wide,...z.allOn]){
   assert.equal(x.hit.length+x.miss.length,x.asked.length);
   assert.equal(x.ok,!x.miss.length&&!x.extra.length);
   assert.ok(x.extra.every(id=>!x.asked.includes(id)&&x.at[id]>=51));
   assert.ok(x.hidden.every(id=>x.extra.includes(id)));
   assert.ok(x.hit.every(id=>x.asked.includes(id)&&x.at[id]<=1500));
   assert.ok(x.w.every(([j,a])=>j>=0&&j<256&&Math.abs(a)<=.5));
   assert.deepEqual(x.asked.slice(0,8),z.allOn[0].asked);
  }
  for(const [id,path]of Object.entries(z.paths)){
   assert.equal(positions(path).length,123);assert.equal(path.events.length,123);
   assert.deepEqual(positions(path)[10],positions(c)[id-1]);
   if(z.allOn[0].at[id])assert.equal(Math.min(...path.events.filter(v=>v)),z.allOn[0].at[id]);
  }
 }
 assert.deepEqual(largeSummary(C.slice(0,1),'twin',16),[1,16,14,2,1,0,0]);
 assert.equal(challengeSummary(C,'twin')[0],90);
});
test('Both previous views link to the architecture comparison',()=>{
 const path='public/simulations/crystal-palace/validation/culture/active/steering/network/';
 for(const name of ['index.html','fields/index.html'])assert.match(readFileSync(path+name,'utf8'),/href="[.]+\/architecture\/"/);
});
