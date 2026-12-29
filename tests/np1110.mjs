import test from 'node:test';
import assert from 'node:assert/strict';
import {loadSpecimen,labInputs,assembly,atlasDetector,project,unproject,modelGLB,preset,rasterAtlas,scaleBar} from '../src/lib/crystal-palace/imaging/atlas/loader.mjs';
import {solid} from '../src/lib/crystal-palace/imaging/atlas/geometry.mjs';
import {areas1110} from '../src/lib/crystal-palace/imaging/atlas/specimens/ultra.mjs';
import {beam1110,bench1110,route1110,terminals1110} from '../src/lib/crystal-palace/imaging/atlas/specimens/ultra-physics.mjs';
import {getPlateRecord} from '../src/lib/registry-plate/records.js';
import {loadPlateGeometry} from '../src/lib/registry-plate/geometry.js';
import * as THREE from 'three';
const s=loadSpecimen('BTSD-ACAD-0056'),d=s.dimensions,sites=s.sites,arr=assembly(s),lab=labInputs(s);
const near=(a,b,e=1e-6)=>assert(Math.abs(a-b)<=e,a+' expected '+b+' ± '+e);
const contact=s.parts.find(p=>p.id==='sites');
test('Patterns, projected area and support on the recording face',()=>{
 assert.equal(sites.length,6144);assert.equal(contact.shape.grooves,1);
 assert.equal(loadSpecimen('U-FIG1A').parts.find(p=>p.id==='sites').shape.grooves,2);
 assert.equal(loadSpecimen('BTSD-0004').parts.find(p=>p.id==='sites').shape.grooves,6);
 near(sites[7].center[0]-sites[0].center[0],42);near(42+d.size,47);
 near(sites.at(-1).center[1]-sites[0].center[1],4602);near(d.size**2,25);
 near(70/2-sites[7].center[0]-d.size/2,11.5);near(d.pitch-d.size,1);
 assert.equal(new Set(sites.map(t=>t.center.join(':'))).size,6144);
 for(const t of sites){
  const [x,y,z]=t.center;assert(s.parts.find(p=>p.id===t.part).exposed.includes(t.face));
  assert(Math.abs(x)+2.5<=35&&y-2.5>=175&&y+2.5<10000&&z>0);
  assert.equal(t.instance,contact.instances[t.index].id);
  assert.deepEqual(lab.sites[t.index],t);assert.equal(t.effectiveUm2,null);
 }
 const read=atlasDetector(s);read(-3,230);near(read.top,.095,1e-5);read(-3,231);near(read.top,.22);
 read(0,230);near(read.top,0);read(0,110);near(read.top,.205);read(35.1,230);assert.equal(read.top,-Infinity);
 const area=areas1110(solid(contact.shape));
 near(area.xy,25-(4-Math.PI)*d.radius**2,.01);
 console.log('top projected, wall-inclusive exposed',area,'smooth rounded top',25-(4-Math.PI)*d.radius**2);
});
test('Closed solids, unit normals, consistent winding, positive volume, section continuity',()=>{
 for(const p of s.parts){
  const g=solid(p.shape),M=new Map(),v=g.v;let volume=0;
  for(let i=0;i<v.length;i+=3)near(Math.hypot(...g.normal.slice(i,i+3)),1,1e-5);
  for(let i=0;i<g.idx.length;i+=3){
   const pts=Array.from(g.idx.slice(i,i+3),j=>new THREE.Vector3().fromArray(v,3*j));
   const [a,b,c]=pts;volume+=a.dot(new THREE.Vector3().crossVectors(b,c))/6;
   for(let k=0;k<3;k++){
    const l=pts[k].toArray().join(','),r=pts[(k+1)%3].toArray().join(','),key=l<r?l+'/'+r:r+'/'+l;
    const [count,sign]=M.get(key)??[0,0];M.set(key,[count+1,sign+(l<r?1:-1)]);
   }
  }
  assert(volume>0,p.id);
  for(const [key,[count,sum]] of M)assert(count===2&&sum===0,p.id+' seam '+key);
 }
 let h=-24;
 for(const p of s.parts.slice(0,3)){near(p.instances[0].at[2],h);h+=p.shape.height}
 near(h,0);near(2*Math.atan(35/175)*180/Math.PI,22.619865,1e-5);
});
test('Every part connected. No positive-volume bounding overlaps. 3D plate instances match every site.',async()=>{
 const boxes=arr.items.map(({standard:g,at,obj,site})=>{
   let b=new THREE.Box3();
   if(site)b.setFromCenterAndSize(new THREE.Vector3(0,0,.11),new THREE.Vector3(5,5,.22));
   else b.setFromArray(g.v);
   return {b:b.translate(new THREE.Vector3(...at)),id:obj.id};
 }).sort((a,b)=>a.b.min.y-b.b.min.y);
 const graph=new Map(boxes.map(a=>[a.id,[]]));const tol=.0001;
 for(let i=0;i<boxes.length;i++){
  const {b,id}=boxes[i];
  for(let j=i+1;j<boxes.length;j++){
   const {b:c,id:t}=boxes[j];if(c.min.y>b.max.y+tol)break;
   const xyz=['x','y','z'].map(k=>Math.min(b.max[k],c.max[k])-Math.max(b.min[k],c.min[k]));
   if(Math.min(...xyz)<-tol)continue;
   assert(Math.min(...xyz)<=tol,id+' overlaps '+t+' by '+xyz);
   if(xyz.filter(d=>d>tol).length===2){graph.get(id).push(t);graph.get(t).push(id)}
  }
 }
 const seen=new Set(['core-body']);for(const key of seen)for(const k of graph.get(key))seen.add(k);
 assert.equal(seen.size,boxes.length);
 const geo=await loadPlateGeometry(getPlateRecord(s.id));
 const meshes=geo.parts.find(p=>p.id==='contacts').group.children;
 let count=0,max=0;
 for(const m of meshes)for(let i=0;i<m.count;i++){
   const j=m.geometry.userData.firstSite+i,t=sites[j],mat=new THREE.Matrix4();m.getMatrixAt(i,mat);
   const P=new THREE.Vector3(0,0,t.center[2]).applyMatrix4(mat);
   max=Math.max(max,new THREE.Vector3(P.x*1000,P.z*1000,-P.y*1000-12).distanceTo(new THREE.Vector3(...t.center)));
   count++;
 }
 assert.equal(count,6144);assert(max<.001);console.log('registry max error µm',max);geo.dispose();
});
test('All 16 banks, both column permutation changes, exact channel count and ext reference invariance',()=>{
 const all=new Set();assert.equal(s.circuit.routing.length,16);
 for(const [bank,table] of lab.circuit.routing.entries()){
  assert.equal(table.length,384);assert.equal(new Set(table.map(t=>t[1])).size,384);
  const count=new Array(24).fill(0);
  for(const [terminal,ch] of table){
   const t=route1110(bank,ch);count[t.group]++;assert.equal(Math.floor(t.index/384),bank);
   assert.equal(terminal,sites[t.index].terminal);all.add(t.index);
  }
  assert(count.every(x=>x===16));
 }
 assert.equal(all.size,6144);assert.deepEqual([0,1,4,5,8,15].map(b=>route1110(b,0).column),[0,2,1,3,0,3]);
 assert.equal(route1110(0,1).index,63);assert.equal(route1110(0,383).index,324);
 assert.throws(()=>route1110(16,0));assert.throws(()=>route1110(0,384));
 assert.equal(bench1110(s,451,0).channel,null);assert.equal(bench1110(s,67,1).channel,null);
 assert(Number.isInteger(bench1110(s,451,1).channel));assert.equal(terminals1110(s).trim().split('\n').length,6154);
 const v=(sig,ref)=>27.2/(27.2+.7)*(sig-ref);near(v(25,0),v(145,120));
});
test('Loading and RMS are distinct. Rigid-input and zero-load limits, section integral and convergence',()=>{
 const p=bench1110(s,67,0);
 near(p.loading.ye.ratioPct,1.8,.05);near(p.loading.np1.ratioPct,.4,.05);
 near(p.noiseUV.ultra,7.4,.05);near(p.noiseUV.original,6,.05);
 near(bench1110(s,67,0,1e13).loading.imec.resistivePct,0,1e-9);
 near(p.noiseUV.measuredDelta,.26);assert(p.noiseUV.modelDelta>1);
 const b=beam1110(d);near(b[1].stiffnessNm/b[0].stiffnessNm,(70/24)**2);
 for(const [i,q] of b.entries()){
  const A=i?70:24,B=i?24:70;
  const moment=n=>Array.from({length:n},(_,j)=>B*A/n*((j+.5)*A/n-A/2)**2).reduce((a,b)=>a+b,0);
  const err=n=>Math.abs(moment(n)/q.Ium4-1);
  near(err(512)/err(1024),4,.0001);assert(err(1024)<1e-6);
  near(beam1110(d,0)[i].deflectionUm,0);
  near(beam1110({...d,length:175+9825/2})[i].stiffnessNm/q.stiffnessNm,8);
  console.log(q,'relative midpoint errors',err(512),err(1024));
 }
});
test('Registered corner/gap, edge columns, scale, distinct detector and aperture response',()=>{
 for(const i of [0,451,6136,6143]){
  const f={...preset(s,'corners','both',i),w:462,h:390};
  assert(Math.abs(f.cx)<=18&&f.cy>=185&&f.cy<=4781);
  const x=sites[i].center,q=project(x,f);unproject(...q,f).forEach((v,j)=>near(v,x[j]));
  near(scaleBar(f.span,462).px*f.span/462,scaleBar(f.span,462).um);
 }
 const initial=bench1110(s,451,1),v={...preset(s,'gap','light',451),span:30,roll:0,tilt:0};
 function contrast(na,focus=.2){
  const img=rasterAtlas(s,400,240,{...v,mode:'light',na,focus});
  function mean(u){
   let sum=0;for(let y=99;y<141;y++)for(let x=u-4;x<=u+4;x++)sum+=img[4*(400*y+x)+1];
   return sum/(42*9);
  }
  return mean(200)-(mean(160)+mean(240))/2;
 }
 const values=[contrast(.85),contrast(.06),contrast(.85,5.2)];
 console.log('gap minus TiN, green counts at NA .85, .06 and defocused .85',values);
 assert(values[0]>values[1]*2&&values[0]>values[2]*2&&values[0]>30);
 assert.deepEqual(initial,bench1110(s,451,1));
});
test('GLB node dimensions, offsets, exposed IDs, terminal association, one metric conversion',async()=>{
 for(const detail of [false,true]){
  const buf=Buffer.from(await modelGLB(s,detail,451).arrayBuffer()),g=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)));
  const nodes=g.nodes.filter(n=>n.extras?.site);assert.equal(nodes.length,detail?1:6144);
  assert.deepEqual(g.nodes[0].scale,[1e-6,1e-6,1e-6]);
  for(const n of nodes){
   const site=s.sites[+n.extras.site.slice(1)];
   assert.deepEqual(n.extras.sourceOffsetUm,[...site.center.slice(0,2),0]);
   assert.equal(n.extras.terminal,site.terminal);
   assert.deepEqual(n.matrix.slice(12,15),detail?[0,0,0]:n.extras.sourceOffsetUm);
  }
 }
});
