import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {distanceToShank,ring,survey,decode,signals} from '../public/models/cortex/validation/culture/volume/geometry.js';
import {layout} from '../public/models/cortex/validation/culture/volume/player.js';
const read=path=>readFileSync(new URL('../public/'+path,import.meta.url),'utf8');
const data=name=>JSON.parse(read('models/cortex/validation/culture/volume/'+name+'.json'));
const d=data('culture'),points=decode(d.xyz,Float32Array),loss=decode(d.drop);
test('The same 10,000 three-dimensional somas are disjoint and inside the volume',()=>{
 assert.equal(points.length,30000);assert.equal(loss.length,10000);
 const grid=new Map(),levels=new Set();
 for(let i=0;i<10000;i++){
  const [x,y,z]=points.subarray(3*i,3*i+3);
  for(let v of [x,y,z])assert.ok(v>=8&&v<=492);
  const a=Math.floor(x/16),b=Math.floor(y/16),c=Math.floor(z/16);levels.add(c);
  for(let m=a-1;m<=a+1;m++)for(let n=b-1;n<=b+1;n++)for(let k=c-1;k<=c+1;k++)
   for(const [u,v,w] of grid.get([m,n,k].join('/'))||[])assert.ok(Math.hypot(x-u,y-v,z-w)>=16);
  const key=[a,b,c].join('/');if(!grid.has(key))grid.set(key,[]);grid.get(key).push([x,y,z]);
 }
 assert.ok(levels.size>=30);
});
test('Scar distance follows the sides, corners, taper and finite end',()=>{
 const f=(x,y,z)=>distanceToShank(x,y,z,70,20,450);
 assert.equal(f(0,0,50),0);assert.equal(f(35,10,80),0);
 assert.equal(f(38,14,50),5);assert.equal(f(0,0,450),0);
 assert.equal(f(0,10,475),25);assert.equal(f(0,13,454),5);
 assert.ok(f(25,0,425)>0);assert.equal(f(15,0,425),0);
 const g={width:70,thickness:20,depth:450};
 for(let z of [0,50,425,450,461])for(const [x,y] of ring(g,z,20))
   assert.ok(Math.abs(f(x,y,z)-20)<.001);
 assert.deepEqual(ring(g,471,20),[]);
});
test('Replay and geometry agree in all 13 cases, with separate exposure and availability sets',()=>{
 let count=0;
 for(const [key,model] of Object.entries(d.models)){
  assert.equal(model.sites.length,32);assert.equal(model.sites.filter(x=>x[3]).length,4);
  const byState={};
  for(const [name,r] of Object.entries(model.states)){
   count++;
   const g=layout(d,key,name),s=survey(points,loss,g);
   assert.deepEqual([s.overlap,s.unavailable,s.available,s.cuff,s.near],[r.soma_overlap,r.dropout,r.available,r.inside_shell,r.within_50_of_pad]);
   assert.equal(r.available+r.soma_overlap+r.dropout,10000);
   assert.ok(r.links<=1000000&&r.links<=r.available*100);
   assert.ok(r.changed_full_ids>=Math.abs(r.full-r.coarse_full));
   const a=signals(r);assert.equal(a.full.length,r.full);assert.equal(a.times.size,r.soma_or_tip);
   assert.equal(signals(r,50).times.size,0);
   for(const [i,t] of a.times){assert.ok(t>=51&&t<=1500);assert.ok([0,3].includes(s.flag[i]))}
   byState[name]=s;
  }
  if(key!=='plate'){
   assert.equal(model.states.clear.links,model.states.sheath.links);
   assert.equal(model.states.sparse.links,model.states.thick.links);
   for(let i=0;i<10000;i++){
    assert.equal(byState.sparse.flag[i]===2,byState.thick.flag[i]===2);
    assert.equal(byState.clear.flag[i]===1,byState.sparse.flag[i]===1);
   }
  }
 }
 assert.equal(count,13);
});
test('All ten compressed three-dimensional maps restore to 100³ display voxels',()=>{
 for(const [key,model] of Object.entries(d.models)){
  const box=new Set(Object.values(model.states).map(a=>a.shell_um));
  for(const h of box){
   const phi=inflateSync(Buffer.from(data(key+'-'+h).data,'base64'));
   assert.equal(phi.length,1000000);
   assert.equal(phi.includes(0),key!=='plate');
   assert.ok(phi.some(x=>x>150));
  }
 }
});
test('Custom geometry shifts the actual solid and fits contacts to the straight section',()=>{
 const edit={width:25,thickness:15,depth:200,dx:25,dy:-20,shell:55};
 const g=layout(d,'narrow','clear',edit);
 assert.deepEqual(g.bodies,[[275,230]]);
 assert.equal(g.sites.length,15);
 for(const [x,y,z,on] of g.sites){assert.equal(x,275);assert.equal(y,222.5);assert.ok(z>=5&&z<=145);assert.equal(on,0)}
});
test('Both previous network views lead to the 3D volume study',()=>{
 const path='simulations/crystal-palace/validation/culture/active/steering/network/';
 assert.ok(read(path+'index.html').includes('href="./volume/"'));
 assert.ok(read(path+'optimization/index.html').includes('href="../volume/"'));
 assert.ok(read(path+'volume/index.html').includes('volume/load.js'));
});
