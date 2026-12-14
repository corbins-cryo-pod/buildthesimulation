import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readCulture,atTime,rows,method} from '../public/models/cortex/validation/culture/timing/model.js';
import {readCulture as original} from '../public/models/cortex/validation/culture/access/model.js';
const path='public/models/cortex/validation/culture/';
const load=(name,k)=>JSON.parse(readFileSync(path+name+'/'+k+'.json','utf8'));
const D=[...'ABC'].map(k=>readCulture(load('timing',k)));
const data=Object.fromEntries(rows(D).map(m=>[m.key,m]));
test('All schedules retain culture, source order, soma geometry and disjoint second set',()=>{
 for(const [i,c]of D.entries()){
  const base=original(load('access','ABC'[i]));
  assert.equal(c.seed,base.seed);
  assert.deepEqual([...c.order],[...base.ids]);assert.deepEqual([...c.coords],[...base.coords]);
  assert.equal(c.trials.length,41);assert.equal(Object.keys(c.byKey).length,41);
  for(const m of c.trials){
   assert.ok(method(m));assert.equal(m.offset,m.key.includes('check')?5000:0);
   assert.equal(m.n,m.targets.length);assert.equal(m.n,m.current.length);
   assert.equal(m.k,m.per.length);assert.ok((m.k-1)*m.gap<=700);
   assert.equal(m.on?m.tx>0:m.tx===0,true);
  }
 }
});
test('Recorded events reproduce all final scores and respect assigned onsets',()=>{
 for(const c of D)for(const m of c.trials){
  const {hit,early,extra,hidden}=m;
  assert.deepEqual(atTime(m,50),{hit:0,early:0,extra:0,hidden:0});
  assert.deepEqual(atTime(m,2200),{hit,early,extra,hidden});
  const per=Array(m.k).fill(0);let prompt=0;
  for(const [i,v]of m.targets.entries()){
   const start=(i%m.k)*m.gap,t=v&4095;
   assert.ok(t<=2200);assert.equal(t>0&&t<=start,v>=4096&&v<8192);
   if(v<4096){assert.ok(t>start);per[i%m.k]++;if(t-start<=350)prompt++}
  }
  assert.equal(m.prompt,prompt);assert.deepEqual(m.per,per);assert.equal(hit+m.earlyFull,m.full);
  const ids=new Set();let full=0,late=0;
  for(let i=0;i<m.others.length;i+=2){
   const j=m.others[i],u=m.others[i+1];assert.ok(j<10000&&(j<m.offset||j>=m.offset+m.n));
   assert.ok((u&4095)>=51&&(u&4095)<=2200);ids.add(j);if(u&8192)full++;if(u&16384)late++;
  }
  assert.equal(ids.size,m.extra);assert.equal(full,m.extraFull);assert.equal(late,m.pulseExtra);
 }
});
test('Paired network controls share exact exported amplitudes and steering respects per-group budgets',()=>{
 const sums=m=>{const v=Array(m.k).fill(0);m.current.forEach((a,i)=>{assert.ok(a<=8000);v[i%m.k]+=a});return v};
 for(const c of D)for(const m of c.trials){
  const suffix=m.key.slice(m.key.indexOf('_')),base=c.byKey[(m.offset?'checkfixed':'fixed')+suffix];
  const aggregate=sums(m);
  sums(base).forEach((x,i)=>assert.ok(aggregate[i]<=x+.5*m.n/m.k+1));
  if(!m.on)assert.deepEqual(m.current,c.byKey[m.key.replace(/^off_/,'fixed_').replace(/^off/,'')].current);
  if(/^(equal|scale|checkscale)/.test(m.key)){
   const p=c.byKey[m.key.replace(/^equal/,'guard').replace('scale','joint')];
   assert.ok(Math.abs(p.amps-m.amps)<1e-5);
   sums(p).forEach((x,i)=>assert.ok(Math.abs(x-aggregate[i])<=m.n/m.k+1));
  }
  if(m.gap===200)assert.deepEqual(m.current,c.byKey[m.key.replace(/200$/,'100')].current);
 }
});
test('Timing, uniform scaling, repeated targets and dense network scores stay distinguishable',()=>{
 for(const [key,hit,extra,full] of [
  ['fixed_1000_1_100',2874,1047,778],['fixed_1000_4_100',2969,597,412],
  ['joint_1000_4_100',2660,342,263],['guard_1000_4_100',2984,487,324],
  ['equal_1000_4_100',2923,499,345],['guardcheck_1000_4_100',2983,446,313],
  ['guard_1000_4_200',2946,386,349],['guard_5000_5_100',12697,13989,4358],
  ['offguard_5000_5_100',14557,735,734]]){
   const m=data[key];assert.deepEqual([m.hit,m.extra,m.extraFull],[hit,extra,full]);
 }
});
test('Omissions have one corresponding muted recording per target',()=>{
 for(const c of D){
  let cases=0;
  for(const m of c.trials.filter(m=>m.omit)){
   assert.equal(m.k,m.omit.length);
   for(const [j,p]of m.omit.entries()){
    cases++;assert.equal(j,p.group);assert.equal(p.n,m.n/m.k);assert.equal(p.hit,m.per[j]);
    assert.equal(p.first.length,p.n);assert.equal(p.complete.length,p.n);
    assert.equal(p.first.filter(Boolean).length,p.any);assert.equal(p.complete.filter(Boolean).length,p.full);
    let silent=0,both=0;
    for(let i=0;i<p.n;i++){
     if(p.complete[i])assert.ok(p.first[i]&&p.first[i]<=p.complete[i]);
     if(m.targets[i*m.k+j]<4096){
      if(!p.first[i])silent++;if(p.complete[i]&&p.first[i]>j*m.gap)both++;
     }
    }
    assert.equal(p.silent,silent);assert.equal(p.both,both);
   }
  }
  assert.equal(cases,9);
 }
});
test('Network and ideal access pages link to the replay',()=>{
 const root='public/simulations/crystal-palace/validation/culture/active/steering/network/';
 for(const file of ['index.html','access/index.html'])assert.ok(readFileSync(root+file,'utf8').includes('/timing/'));
 assert.ok(readFileSync(root+'timing/index.html','utf8').includes('/timing/load.js'));
});
