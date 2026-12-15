import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {unroll,windowFor} from '../public/models/cortex/validation/culture/excitability/plot.js';
const root='public/models/cortex/validation/',folder=root+'culture/excitability/';
const read=path=>JSON.parse(readFileSync(path));
const r=read(folder+'results.json');
const {sweeps}=r;
const expected={recording:[12,2,0,1,3,0,0,1],original:[0,0,1,1,0,0,0,1],adapt:[14,1,0,1,3,0,0,1],delay:[13,2,0,1,3,0,0,1],native:[12,3,0,0,3,0,0,0]};
test('Frozen split, calibration score and test performance',()=>{
 assert.equal(r.chosen,'delay');assert.ok(r.loss.delay<r.loss.adapt);
 assert.deepEqual(sweeps.filter(s=>s.split==='test').map(s=>s.sweep),[58,54,14,12]);
 assert.deepEqual(sweeps.filter(s=>s.split==='fit').map(s=>s.sweep),[51,41,68,15]);
 for(const [m,x] of Object.entries(expected))assert.deepEqual(sweeps.map(s=>s.scores[m].events.length),x);
 for(const [m,n] of Object.entries({delay:3,original:1,adapt:2,native:1})){
  assert.equal(sweeps.slice(0,4).reduce((v,s)=>v+s.scores[m].matches,0),n);
 }
});
test('Recompute event times and one-to-one hits from the displayed traces',()=>{
 for(const s of sweeps){
  const file=root+'sweep-'+s.sweep+'.json';
  assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),s.sha256);
  const original=read(file);
  assert.equal(s.specimen,571654895);
  for(const k of ['amp','bias','duration','sampleMs','start','offset'])assert.equal(original[k],s[k]);
  const v=unroll(s,original,read(folder+'wave-'+s.sweep+'.json'));
  for(const [k,a] of Object.entries(v)){
   let found=[];
   for(let i=1;i<a.length;i++){
    if(a[i-1]<-25&&a[i]>=-25){
     let t=(i-1+(-25-a[i-1])/(a[i]-a[i-1]))*s.sampleMs-s.start;
     if(t>=0&&t<s.duration+10&&(t-(found.at(-1)??-Infinity))>=2)found.push(t);
    }
   }
   const reported=s.scores[k];assert.equal(found.length,reported.events.length);
   const ref=new Set(s.scores.recording.events);let hits=0;
   for(const [i,t] of found.entries()){
    assert.ok(Math.abs(t-reported.events[i])<.001);
    for(let a of ref)if(Math.abs(t-a)<=5){ref.delete(a);hits++;break}
   }
   assert.equal(hits,reported.matches);
  }
  for(const mode of ['full','step','spike']){
   const [a,b]=windowFor(s,mode);assert.ok(a>=-s.start&&a<b&&b<=s.duration+s.tail);
  }
 }
});
test('Numerical sensitivity is visible and preserved',()=>{
 assert.equal(r.convergence.length,80);assert.equal(r.bias.length,54);
 assert.equal(r.candidates.length,40);
 assert.deepEqual([Math.min(...r.candidates.map(x=>x.counts[0])),Math.max(...r.candidates.map(x=>x.counts[0]))],[12,15]);
 for(const s of sweeps.slice(0,4)){
  const tests=r.convergence.filter(x=>x.sweep===s.sweep);
  assert.equal(tests.length,10);
  assert.ok(tests.every(x=>x.count===s.scores.delay.events.length));
 }
 assert.deepEqual(r.convergence.filter(x=>x.sweep===51).map(x=>x.count),[3,2,3,3,3,2,2,2,2,2]);
 assert.equal(r.controls.noAfter[0].events.length,64);
 assert.equal(r.controls.noTransient[1].events.length,3);
});
test('Linked from the connected network and synapse study',()=>{
 const site='public/simulations/crystal-palace/validation/culture/active/steering/network/';
 assert.ok(readFileSync(site+'index.html','utf8').includes('href="./excitability/"'));
 assert.ok(readFileSync(site+'sensitivity/index.html','utf8').includes('href="../excitability/"'));
 assert.ok(readFileSync(site+'excitability/index.html','utf8').includes(folder.slice(6)+'app.js'));
});
