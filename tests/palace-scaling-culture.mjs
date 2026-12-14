import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chosen,lookup,weights,trial,source,subsetMask,peakCost,common} from '../public/models/cortex/validation/culture/scaling/model.js';
import {decode,survey,signals} from '../public/models/cortex/validation/culture/volume/geometry.js';
const load=s=>JSON.parse(readFileSync('public/models/cortex/validation/culture/'+s,'utf8'));
const D=load('scaling/study.json'),C=load('volume/culture.json'),xyz=decode(C.xyz,Float32Array),drop=decode(C.drop);
const all={...D.models,refit:D.refit};
test('Geometry, network counts, availability and detector records agree',()=>{
 const keep=new Uint8Array(10000).fill(1);
 assert.equal(xyz.length,30000);
 for(const [key,d]of Object.entries(all)){
  const layout=C.models[key==='refit'?'quad':key];
  const g={...layout,depth:450,loss:d.stage==='sparse',shell:key==='plate'?0:20};
  const q=survey(xyz,drop,g),ref=layout.states[d.stage];
  assert.equal(q.available,ref.available);
  assert.equal(d.links,ref.links);
  q.flag.forEach((v,i)=>{if(v===1||v===2)keep[i]=0});
  for(const [tx,events] of d.records){
   assert.ok(tx>=0);
   for(const [id,s,x,t,l,r,count,full]of events){
    assert.ok(id>=1&&id<=10000&&![1,2].includes(q.flag[id-1]));
    assert.ok([s,x,t,l,r].every(v=>v===-1||(v>=51&&v<=1500)));
    assert.equal(!!full,s>0&&x>0&&t>x);assert.equal(count>0,s>0);
   }
  }
 }
 assert.equal(D.common,keep.reduce((a,b)=>a+b));assert.equal(D.common,9154);
 assert.equal(Object.values(D.models).reduce((n,d)=>n+d.records.length,0),1009);
 assert.equal(Object.values(D.models).reduce((n,d)=>n+d.previous,0),96);
});
test('Eligibility reconstructed from events matches all groups and both drive constraints',()=>{
 for(const [name,d]of Object.entries(all)){
  assert.equal(Object.keys(d.configs).length,name==='refit'?1:7);
  assert.equal(lookup(d,'shared',32),lookup(d,'spaced',32));
  const used=new Set();
  for(const c of Object.values(d.configs)){
   const gap=32/c.n,scale=c.mode==='shared'?gap:1;
   assert.ok(c.dimension>=1&&c.dimension<=c.n);
   for(const {weights:w}of c.bank){
    assert.equal(w.length,32);
    if(['quad','refit'].includes(name))assert.equal(new Set(w.flatMap((v,i)=>v?[i>>3]:[])).size,1);
    for(let j=0;j<32;j+=gap){
     const row=w.slice(j,j+gap);
     if(c.mode==='shared')assert.equal(new Set(row).size,1);
     else row.forEach((v,i)=>{if(v)assert.equal(i,c.n===4?3:gap-1)});
    }
   }
   const bad=new Set(c.limited),pass=[],budget=[];
   for(const m of c.limited)assert.ok(Math.max(...weights(c,m).map(Math.abs))*scale>.50000001);
   for(const [mask,index]of Object.entries(c.scores)){
    const i=Number(mask),[tx,events]=d.records[index];
    const want=chosen(c,i).map(r=>r.cell);
    const full=signals({events}).full.map(j=>j+1);
    const extra=events.some(([j,s,x,t,l,r])=>Math.max(s,t,l,r)>0&&!want.includes(j));
    if(extra||want.some(j=>!full.includes(j)))bad.add(i);
    assert.ok(Math.max(...weights(c,i).map(Math.abs))*scale<=.50000001);
    used.add(index);assert.ok(tx>=0);
   }
   for(let m=0;m<1<<c.bank.length;m++){
    if([...bad].some(q=>(m&q)===q))continue;
    for(let q=m;;q=(q-1)&m){assert.ok(q in c.scores);if(!q)break}
    pass.push(m);
    if(peakCost(c,m)<=2.00000001)budget.push(m);
   }
   assert.deepEqual(pass,c.valid);
   assert.deepEqual(c.singles,c.bank.flatMap((r,j)=>pass.includes(1<<j)?[r.cell]:[]));
   for(const [arr,entry]of [[pass,c.best],[budget,c.capped]]){
    const size=Math.max(...arr.map(i=>chosen(c,i).length));
    assert.equal(entry.size,size);
    assert.deepEqual(new Set(entry.masks),new Set(arr.filter(i=>chosen(c,i).length===size)));
    assert.ok(Math.abs(peakCost(c,entry.masks[0])-entry.peak)<1e-7);
    for(const m of entry.masks){
     const set=source(d,c,m);
     set.records.forEach((_,q)=>assert.ok(trial(set,q).exact));
    }
   }
  }
  assert.equal(used.size,d.records.length);
 }
});
test('Six and seven target replays preserve identities, timing and response flags',()=>{
 const {mesh,refit,back,original,coarse,restore}=D.tests;
 assert.deepEqual(refit.bank,mesh.bank);assert.deepEqual(refit.bank,back.bank);
 assert.deepEqual(original.bank,restore.bank);assert.deepEqual(original.bank,coarse.bank);
 assert.deepEqual(refit.bank.map(r=>r.cell),[...original.bank.map(r=>r.cell),873]);
 assert.equal(refit.bank[0].weights.filter(Boolean).length,1);
 assert.equal(new Set(refit.bank.flatMap(r=>r.weights.flatMap((x,i)=>x?[i]:[]))).size,14);
 for(const [run,n]of [[mesh,118],[refit,128],[back,128],[original,64],[coarse,64],[restore,57]]){
  assert.equal(run.records.length,1<<run.bank.length);
  assert.equal(run.links,C.models.quad.states[run.stage].links);
  const ok=run.records.map((_,i)=>{
   const ev=trial(run,i);
   assert.deepEqual(ev.missed,[]);
   if(!ev.exact){
    assert.deepEqual(ev.extra,run===mesh?[7514]:[4191]);
    if(run===mesh)assert.ok(ev.ids.includes(873));
   }
   return ev.exact;
  });
  assert.equal(ok.filter(Boolean).length,n);
  assert.deepEqual(run.valid,ok.flatMap((_,m)=>ok.every((v,q)=>v||(m&q)!==q)?[m]:[]));
 }
 const originalBank=D.models.quad.configs.spaced32,refitBank=D.refit.configs.spaced32;
 assert.equal(refitBank.best.size,7);assert.equal(refitBank.capped.size,3);
 for(const [data,d,c]of [[original,D.models.quad,originalBank],[refit,D.refit,refitBank]]){
  const group=source(d,c,c.best.masks[0]);
  assert.deepEqual(group.records,data.records);
 }
});
test('Every original six-cell group retains five under restoration',()=>{
 const d=D.models.quad,a=d.configs.spaced32;
 assert.equal(Object.keys(D.groups.records).length,216);
 assert.deepEqual(Object.values(D.groups.exact).sort(),[32,32,32,32,57,57,57,57]);
 for(const m of a.best.masks){
  const restored=source(d,a,m,D.groups),ok=restored.records.map((_,i)=>trial(restored,i).exact);
  assert.equal(ok.filter(Boolean).length,D.groups.exact[m]);
  const sizes=ok.flatMap((_,i)=>ok.every((good,q)=>good||(q&i)!==q)?[chosen(restored,i).length]:[]);
  assert.equal(Math.max(...sizes),5);
  assert.equal(subsetMask(m,63),m);
 }
});
test('Narrow-shank calibration matches the eight-cell study for every identical input',()=>{
 const old=load('address/study.json'),d=D.models.narrow,c=d.configs.spaced32;
 assert.deepEqual(c.singles,old.ids);
 assert.deepEqual(common(c,d.configs.spaced16,false),[67,3748,4642,5618,9075]);
 for(const [i,id]of Object.entries(c.scores)){
  assert.deepEqual(d.records[id],[old.results[i].tx,old.results[i].events]);
 }
});
test('Only the polarity of 1765 changes in the matched two-cell comparison',async()=>{
 const {pairTest,total}=await import('../public/models/cortex/validation/culture/scaling/model.js');
 const first=pairTest(D,false),after=pairTest(D,true);
 assert.deepEqual(first.bank.map(r=>r.cell),[1765,873]);
 assert.deepEqual(after.bank.map(r=>r.cell),[1765,873]);
 assert.equal(first.links,after.links);
 assert.equal(first.stage,after.stage);
 assert.ok(first.bank[0].weights.every((x,i)=>x===-after.bank[0].weights[i]));
 assert.deepEqual(first.bank[1].weights,after.bank[1].weights);
 for(let i=0;i<4;i++){
  assert.equal(trial(first,i).exact,i!==3);
  assert.ok(trial(after,i).exact);
 }
 assert.deepEqual(trial(first,3).extra,[7514]);
 assert.deepEqual(trial(first,3).missed,[]);
 for(const run of [first,after])assert.ok(Math.abs(total(trial(run,3).w)-1.6)<1e-8);
});
test('Published driver-count comparison is reproducible from all 28 wiring configurations',()=>{
 const expected={
  plate:[[2,2,4,4,0,2,4],[2,2,3,2,0,2,2],13],
  narrow:[[2,3,5,5,0,2,4],[2,2,3,4,0,2,2],8],
  broad:[[2,2,3,4,1,3,3],[2,2,3,3,1,2,3],7],
  quad:[[0,2,4,6,0,3,4],[0,2,2,3,0,2,3],10]
 };
 for(const [name,[sizes,budget,isolated]]of Object.entries(expected)){
  const d=D.models[name];
  const cfgs=[...([4,8,16,32].map(n=>lookup(d,'spaced',n))),...([4,8,16].map(n=>lookup(d,'shared',n)))];
  assert.deepEqual(cfgs.map(c=>c.best.size),sizes);
  assert.deepEqual(cfgs.map(c=>c.capped.size),budget);
  assert.equal(d.configs.spaced32.singles.length,isolated);
 }
});
