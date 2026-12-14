import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {aggregate,readCulture,scoreAt,phase,sumVector,potential} from '../public/models/cortex/validation/culture/access/model.js';
const src='public/models/cortex/validation/culture/access/';
const D=[...'ABC'].map(k=>readCulture(JSON.parse(readFileSync(src+k+'.json','utf8'))));
test('Intact cultures match original soma coordinates in trial order',()=>{
 const past=JSON.parse(readFileSync(src+'../reach/study.json','utf8'));
 D.forEach((c,i)=>{
   const b=Buffer.from(past.cultures[i].xyz,'base64');
   assert.equal(c.seed,past.cultures[i].seed);assert.equal(c.ids.length,10000);
   assert.equal(c.coords.length,30000);assert.equal(new Set(c.ids).size,10000);
   c.ids.forEach((id,k)=>{
    assert.ok(id>0&&id<=10000);
    for(let j=0;j<3;j++)assert.equal(c.coords[3*k+j],b.readUInt16LE(6*(id-1)+2*j));
   });
 });
});
test('All event replays recover final scores and preserve silent soma flags',()=>{
 assert.equal(phase(0),0);assert.equal(phase(1),1500);
 for(const c of D){
  assert.equal(Object.keys(c.movies).length,20);
  for(const [key,m]of Object.entries(c.movies)){
   assert.equal(m.events.length,10000);assert.ok(m.drive<=m.n);
   assert.deepEqual(scoreAt(m,50),{hit:0,extra:0,hidden:0});
   assert.deepEqual(scoreAt(m,1500),{hit:m.hit,extra:m.extra,hidden:m.hidden});
   assert.ok(m.events.every((v,i)=>(v&32767)<=1500&&(v<32768||i>=m.n)));
   assert.ok(m.hit<=m.body&&m.body<=m.any&&m.any<=m.n);assert.ok(m.extra<=10000-m.n);
   if(key.includes('off')||key.includes('Off'))assert.equal(m.tx,0);
  }
 }
});
test('Responses of 1,000 cells, half-on and all-on are distinct outcomes',()=>{
 const pick=(k,n)=>{const a=aggregate(D,k,n);return [a.n,a.hit,a.extra,a.hidden]};
 assert.deepEqual(pick('base',1000),[3000,2567,1754,398]);
 assert.deepEqual(pick('close',1000),[3000,2874,1047,269]);
 assert.deepEqual(pick('closeOff',1000),[3000,2873,343,4]);
 assert.deepEqual(pick('base',5000),[15000,12106,14846,5994]);
 assert.deepEqual(pick('close',5000),[15000,13222,14862,6298]);
 assert.deepEqual(pick('close',10000),[30000,23622,0,0]);
});
test('Separate individual, pattern, calibration and tissue denominators',()=>{
 assert.equal(sumVector(D.map(c=>c.methods.base))[6],73);
 assert.equal(sumVector(D.map(c=>c.methods.close))[6],86);
 assert.equal(sumVector(D.map(c=>c.masks))[6],53);
 assert.deepEqual(sumVector(D.map(c=>c.picks.base)),[29980,192]);
 assert.equal(D.reduce((v,c)=>v+c.overlap.base.tissue,0),29928);
 for(const c of D){
   for(const row of [...c.shift,...c.nearShift])for(const v of row.slice(1)){
    assert.equal(v[0],32);assert.ok(v[6]<=v[2]&&v[2]<=v[1]);
   }
   assert.equal(c.example.frozen[0][2],1);assert.equal(c.example.frozen[0][3],0);
   assert.ok(!c.example.frozen[2][2]||c.example.frozen[2][3]);
   const e=c.example;
   assert.ok(Math.abs(potential(0,5,e,0)-.05*e.level*3000/(4*Math.PI)*(1/3-1/15))<1e-10);
   assert.ok(Math.abs(potential(15,5,e,0)-potential(-15,5,e,0))<1e-10);
 }
});
test('Network and fabrication pages link the ideal access comparison',()=>{
 const parent='public/simulations/crystal-palace/validation/culture/active/steering/network/';
 for(const p of ['','fabrication/'])assert.ok(readFileSync(parent+p+'index.html','utf8').includes('/access/'));
 assert.ok(readFileSync(parent+'access/index.html','utf8').includes('access/load.js'));
});
