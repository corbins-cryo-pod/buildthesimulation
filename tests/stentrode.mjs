import test from 'node:test';
import assert from 'node:assert/strict';
import {loadSpecimen,assembly,preset,project,unproject,sitePoint,labInputs,modelGLB,surfaceBuffer,scaleBar} from '../src/lib/crystal-palace/imaging/atlas/loader.mjs';
import {recording,section3,diskMean} from '../src/lib/crystal-palace/imaging/atlas/specimens/stentrode-bench.mjs';
import {getDeviceModel,getContactGeometry} from '../src/lib/devices/catalog.js';
import {buildDeviceMesh} from '../src/lib/devices/geometry.js';
import {getPlateRecord} from '../src/lib/registry-plate/records.js';
import {loadPlateGeometry} from '../src/lib/registry-plate/geometry.js';
import {Vector3} from 'three';
const s=loadSpecimen('BTSD-0003'),lab=labInputs(s),a=assembly(s),model=getDeviceModel(s.id),sec=section3(s);
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),len=v=>Math.hypot(...v);
const close=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,a+' != '+b);
test('All 16 contact mask centers and terminals agree in the atlas, scene, registry, lab and full GLB',async()=>{
 const sites=getContactGeometry(model),{contacts}=buildDeviceMesh(model);
 const glb=Buffer.from(await modelGLB(s).arrayBuffer()),doc=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)));
 const mounts=a.items.filter(o=>o.part.id==='collar');
 assert.equal(mounts.length,16);
 assert.equal(contacts.children.length,16);
 const seen=new Set();
 for(const [i,t] of lab.sites.entries()){
  const item=a.items.find(x=>x.obj.id===t.instance);
  const q=item.at.map((v,j)=>v+item.rot[j*3+2]*item.part.shape.height);
  const [x,y,z]=t.center;
  close(len(sub(t.center,q)),0);
  close(len(sub(sites[i].positionMm,[z,x,y].map(v=>v*.001))),0);
  const disk=contacts.children[i],pt=disk.localToWorld(new Vector3(0,.025,0));
  close(len(sub(pt.toArray(),sites[i].positionMm)),0);
  assert.equal(t.face,'top');assert.equal(item.part.shape.radius,250);
  assert.equal(sites[i].id,t.id);assert.equal(disk.userData.instance,t.instance);
  close(dot(t.normal,sub(t.center,mounts[i].at)),70);
  close(dot(t.normal,[x/4070,0,z/4070]),1);
  const node=doc.nodes.find(o=>o.extras?.site===t.id);
  assert.equal(node.extras.terminal,t.terminal);
  assert.equal(t.terminal,lab.terminals[i].id);
  assert.equal(s.routes[i].terminal,t.terminal);
  close(len(sub(s.routes[i].pointsUm.at(-1),item.at)),0);
  close(len(sub(node.matrix.slice(12,15),item.at)),0);
  seen.add(t.terminal);
 }
 assert.equal(seen.size,16);assert.equal(lab.circuit.maxChannels,15);
 assert.equal(lab.circuit.references.length,1);assert.equal(lab.circuit.returns.length,0);
 assert.deepEqual(['P1','P2'].map(k=>lab.circuit.measurements[k].channels.length),[12,8]);
 const plate=await loadPlateGeometry(getPlateRecord(s.id));
 console.log('registry groups',plate.parts.map(p=>[p.id,p.count]));
 const contactsGroup=plate.parts.find(p=>p.id==='contacts');
 assert.equal(contactsGroup.count,16);
 const map=contactsGroup.group.children[0].userData.instanceMap;
 for(let i=0;i<16;i++){
  assert.equal(map[i].site,s.sites[i].id);assert.deepEqual(map[i].centerUm,s.sites[i].center);
 }
 plate.dispose();
});
test('Section and projected spacing. Independent strip integration and rectangular bound',()=>{
 const {width:b,thickness:h}=s.parameters;
 let moment=0;
 for(let i=0;i<4000;i++){const z=h*((i+.5)/4000-.5);moment+=(b-2*Math.max(0,Math.abs(z)-h/2+6))*z*z*h/4000}
 close(sec.Ium4,moment,.05);assert(sec.Ium4<sec.idealRectangleIum4);
 close(sec.chordUm,2*4070*Math.sin(Math.PI/8));
 close(sec.surfaceScaffoldUm,1000*Math.PI);
 close(s.sites[8].areaUm2,Math.PI*250**2);
 close(2*sec.faceRadiusUm,8140);close(sec.wallClearanceUm,43);
 console.log('section',sec,'independent I',moment);
});
test('One connected lattice, 16 supported disks, open distal lumen and intact paths through a small pose change',()=>{
 const adj=new Map(),join=(a,b)=>{if(!adj.has(a))adj.set(a,[]);adj.get(a).push(b)};
 assert.equal(s.edges.length,160);
 for(const e of s.edges){
  join(e.from,e.to);join(e.to,e.from);
  assert(a.items.some(t=>t.obj.id===e.id));
 }
 for(const site of s.sites)assert.equal(adj.get(site.node).length,4);
 const visited=new Set(['N0-0']);for(const v of visited)for(const next of adj.get(v))visited.add(next);
 assert.equal(visited.size,88);assert.equal(Math.min(...[...adj.values()].map(v=>v.length)),2);
 let bore=Infinity,checked=0;
 for(const item of a.items.filter(t=>t.part.registryPart==='scaffold')){
  const v=item.standard.v;
  for(let k=0;k<v.length;k+=3){
   let p=item.at.map((x,j)=>x+item.rot[3*j]*v[k]+item.rot[3*j+1]*v[k+1]+item.rot[3*j+2]*v[k+2]);
   if(p[1]<39000)continue;
   bore=Math.min(bore,2*Math.hypot(p[0],p[2]));checked++;
  }
 }
 assert(checked>100&&bore>7900);
 let max=0;
 for(let tilt=0;tilt<=360;tilt+=2){
  const view={...preset(s,'face','3d',8,1),tilt,w:320,h:320};
  for(const t of s.sites){
   const point=sitePoint(s,t.index),screen=project(point,view),back=unproject(...screen,view);
   max=Math.max(max,len(sub(back,point)));
   if(t.index===8)close(len(sub(screen,[160,160,0])),0);
  }
 }
 assert(max<1e-8);
 console.log('distal sampled bore µm',bore,'max inverse projection µm',max);
});
test('Mesh winding and finite unit normals on all solids',()=>{
 let cells=0,normalError=0,minVolume=Infinity;
 for(const {part,standard:g} of a.items){
  const {idx,v,normal}=g;
  let volume=0;
  for(let k=0;k<v.length;k+=3)normalError=Math.max(normalError,Math.abs(Math.hypot(normal[k],normal[k+1],normal[k+2])-1));
  for(let k=0;k<idx.length;k+=3){
   const a=3*idx[k],b=3*idx[k+1],c=3*idx[k+2];
   volume+=v[a]*(v[b+1]*v[c+2]-v[b+2]*v[c+1])+v[a+1]*(v[b+2]*v[c]-v[b]*v[c+2])+v[a+2]*(v[b]*v[c+1]-v[b+1]*v[c]);cells++;
  }
  assert(volume>0,part.id);minVolume=Math.min(minVolume,volume/6);
 }
 assert(normalError<1e-6);console.log({triangles:cells,normalError,minVolume});
});
test('Separated insulated paths, centerline nearest segments with all pairs checked',()=>{
 // Analytic point-to-segment tests plus interior stationary point on each segment pair.
 const clamp=x=>Math.max(0,Math.min(1,x));
 let closest=Infinity;
 const segs=s.routes.map(r=>r.pointsUm.slice(1).map((v,i)=>{
  const p=r.pointsUm[i],u=sub(v,p);return {p,v,u,A:dot(u,u)};
 }));
 for(let i=0;i<16;i++)for(let j=0;j<i;j++)for(const {p,v,u,A} of segs[i])for(const {p:q,v:w,u:b,A:C} of segs[j]){
  if(p[1]>w[1]+100||q[1]>v[1]+100)continue;
  const d=sub(p,q),B=dot(u,b),D=dot(u,d),E=dot(b,d),det=A*C-B*B;
  const evalGap=(t,k)=>{const r=dot(d,d)+A*t*t+C*k*k+2*t*D-2*k*E-2*t*k*B;closest=Math.min(closest,r)};
  evalGap(0,clamp(E/C));evalGap(1,clamp((B+E)/C));evalGap(clamp(-D/A),0);evalGap(clamp((B-D)/A),1);
  if(det>1e-9){const t=(B*E-C*D)/det,k=(A*E-B*D)/det;if(t>0&&t<1&&k>0&&k<1)evalGap(t,k)}
 }
 const gap=Math.sqrt(closest)-2*s.parameters.jacket;
 console.log('minimum jacket gap lower bound µm',gap);assert(gap>0);
});
test('Physical collection aperture, convergence and common-mode rejection',()=>{
 const t=s.sites[8],normalSource=[0,24,-5.32],a=.25,d=1.25;
 const analytic=120/(Math.hypot(a,d)+d);
 const errors=[6,12,24,48].map(n=>Math.abs(diskMean(t,a,normalSource,0,n)-analytic));
 assert(errors[1]<.0001&&errors[3]<errors[2]&&errors[2]<errors[1]&&errors[1]<errors[0]);
 const r=recording(s),off=recording(s,{offset:10000}),sh=recording(s,{short:true}),exclude=recording(s,{exclude:[8]});
 const fine=recording(s,{n:48});let err=0;
 for(let i=0;i<16;i++){
  const v=r.rows[i];
  close(off.rows[i].commonUv,v.commonUv,1e-9);close(off.rows[i].pairUv,v.pairUv,1e-9);
  close(v.commonUv-r.rows[i^1].commonUv,v.pairUv);
  assert.equal(sh.rows[i].pairUv,0);assert.equal(sh.rows[i].commonUv,0);
  err=Math.max(err,Math.abs(v.potentialUv-fine.rows[i].potentialUv));
 }
 assert(err<.0001);assert.equal(exclude.selected.pairUv,null);assert.equal(s.sites.length,16);
 assert.equal(exclude.rows[9].commonUv,r.rows[9].commonUv);
 const vals=Array.from({length:41},(_,i)=>recording(s,{angle:i/2-10}).selected.pairUv);
 console.log('analytic µV',analytic,'absolute errors',errors,'12 vs 48 worst µV',err,'angular min/max',Math.min(...vals),Math.max(...vals),'baseline',r.selected.pairUv);
});
test('Every field follows the right point, real occlusion and calibrated bars',()=>{
 for(const site of s.sites){
  const p={...preset(s,'face','sem',site.index,1),w:111,h:111};
  close(len(sub(project(site.center,p),[55.5,55.5,0])),0);
  const {hit,items}=surfaceBuffer(s,p);
  assert.equal(items[Math.floor(hit[55*111+55]/3)].obj.id,site.instance);
  for(const width of [360,600,1440]){
   const bar=scaleBar(p.span,width);close(bar.px*p.span/width,bar.um);
  }
 }
 const q={...preset(s,'face','sem',8,1),w:210,h:210};
 const {depth,hit}=surfaceBuffer(s,q);
 const depths=Array.from(depth).filter(Number.isFinite);
 const span=Math.max(...depths)-Math.min(...depths);
 console.log('visible depths in face field µm',span);
 assert(hit.includes(-1)&&span>5000);
});
