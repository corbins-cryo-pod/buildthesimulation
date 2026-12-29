import test from 'node:test';
import assert from 'node:assert/strict';
import {loadSpecimen,labInputs,assembly,project,unproject,surfaceBuffer,preset,modelGLB,atlasDetector,scaleBar} from '../src/lib/crystal-palace/imaging/atlas/loader.mjs';
import {beam,response} from '../src/lib/crystal-palace/imaging/atlas/specimens/connexus-bench.mjs';
import {getPlateRecord} from '../src/lib/registry-plate/records.js';
import {loadPlateGeometry} from '../src/lib/registry-plate/geometry.js';
import {getDeviceModel,getContactGeometry} from '../src/lib/devices/catalog.js';
import {buildDeviceMesh} from '../src/lib/devices/geometry.js';
const id='BTSD-IMBCI-0010',s=loadSpecimen(id),sites=s.sites,lab=labInputs(s),items=assembly(s).items;
const near=(a,b,tol=1e-8)=>assert(Math.abs(a-b)<=tol,a+' vs '+b+' ± '+tol);
test('Independent square-grid enumeration in a nominal 7 mm disk, row totals and boundary',()=>{
 // Sort the integer lattice by squared radius and retain the 421 nearest.
 const list=[];
 for(let x=-15;x<=15;x++)for(let y=-15;y<=15;y++)list.push([x*300,y*300]);
 const radius=p=>Math.hypot(...p);
 list.sort((a,b)=>radius(a)-radius(b));
 const keys=new Set(sites.map(t=>t.center.slice(0,2).join()));
 assert.equal(keys.size,421);assert.equal(sites.length,421);
 for(const p of list.slice(0,421))assert(keys.has(p.join()));
 assert(radius(list[420])<radius(list[421]));
 const rows=Array.from({length:23},(_,i)=>sites.filter(t=>t.center[1]===(i-11)*300).length);
 assert.deepEqual(rows,[7,11,15,17,19,19,21,21,23,23,23,23,23,23,23,21,21,19,19,17,15,11,7]);
 near(sites[210].center[0],0);near(sites[210].center[1],0);
 let min=Infinity;
 for(const [i,t] of sites.entries()){
  near(t.center[2],1500);for(const u of sites.slice(i+1))min=Math.min(min,Math.hypot(t.center[0]-u.center[0],t.center[1]-u.center[1]));
 }
 near(min,300);near(min-s.dimensions.wireDiameter,260);
 const edge=radius(list[420]);assert(edge+24<3500);
 console.log({rows,min,edge,outerEnvelopeUm:2*(edge+20),gapToFaceEdge:3900-edge-24,pointsIn3500:list.filter(x=>radius(x)<=3500).length});
});
test('Welded topology, outward normals, positive volume and analytical envelope constraints',()=>{
 for(const part of s.parts){
  const {idx,v,normal}=items.find(i=>i.part===part).standard;
  const edges=new Map(),key=i=>v.slice(3*i,3*i+3).join();
  const names=Array.from({length:v.length/3},(_,i)=>key(i));
  let sum=0,minCos=1;
  for(let i=0;i<v.length;i+=3)near(Math.hypot(...normal.subarray(i,i+3)),1,2e-6);
  for(let j=0;j<idx.length;j+=3){
   const [a,b,c]=idx.subarray(j,j+3);
   for(const [l,r] of [[a,b],[b,c],[c,a]]){
    const k=[names[l],names[r]].sort().join('|');const u=edges.get(k)??[0,0];u[0]++;u[1]+=names[l]>names[r]?1:-1;edges.set(k,u);
   }
   const pt=i=>Array.from(v.subarray(3*i,3*i+3)),diff=i=>pt(i).map((x,k)=>x-v[3*a+k]);
   const [x,y,z]=diff(b),[X,Y,Z]=diff(c);
   const N=[y*Z-z*Y,z*X-x*Z,x*Y-y*X];const mag=Math.hypot(...N);assert(mag>0);
   sum+=N.reduce((t,n,k)=>t+n*v[3*a+k],0)/6;
   const dot=N.reduce((t,n,k)=>t+n*(normal[3*a+k]+normal[3*b+k]+normal[3*c+k]),0)/(3*mag);
   minCos=Math.min(minCos,dot);
  }
  console.log(part.id,idx.length/3,'triangles per copy',sum,'um³','min cosine',minCos);
  assert(sum>0&&minCos>0,part.id);
  for(const [key,u] of edges)assert(u[0]===2&&u[1]===0,part.id+' '+key+' '+u);
 }
 const d=s.dimensions;
 for(const part of s.parts){
  const {xyz}=part.shape;
  for(let j=0;j<xyz.length;j+=3){
   const [x,y,z]=xyz.slice(j,j+3),r=Math.hypot(x,y);
   const tol=.0001;
   if(part.id==='deck')assert(r<=3900+tol&&z<=0&&z>=-240);
   if(part.id==='band')assert(r>=3900-tol&&r<=4670+tol&&z>=-240);
   if(part.id==='case')assert(r<=5000+tol&&(z<=-240||r>=4670-tol));
   if(part.id==='core')assert(r<=18+tol&&z>=0&&z<=1400);
   if(part.id==='coat')assert(r>=18-tol&&r<=24+tol&&z>=0&&z<=1400);
   if(part.id==='end')assert(r<=18+tol&&z>=0&&z<=100);
   if(part.id==='flex')assert(r>=5000*Math.cos(Math.PI/192)-tol&&z>=-d.bodyDepth);
  }
 }
});
test('All attachments, face coordinates, axial intersection and plate registration',async()=>{
 const m=getDeviceModel(id),old=getContactGeometry(m),{contacts,bodies}=buildDeviceMesh(m),lookup=new Map(items.map(t=>[t.obj.id,t]));
 assert.equal(contacts.children.length,421);assert.equal(bodies.children.length,846);
 for(const [i,t] of sites.entries()){
  const core=lookup.get('core-'+i),coat=lookup.get('coat-'+i),end=lookup.get(t.instance);
  assert.deepEqual(core.at,t.rootUm);assert.deepEqual(coat.at,t.rootUm);
  for(const item of [core,coat,end]){
   assert.equal(item.obj.siteIndex,i);
   const zs=item.part.shape.xyz.filter((x,k)=>k%3===2).map(x=>x+item.at[2]);
   near(Math.min(...zs),item===end?1400:0);
   near(Math.max(...zs),item===end?1500:1400);
  }
  const mesh=contacts.children[i];assert.equal(mesh.name,t.id);assert.equal(mesh.userData.terminal,t.terminal);
  assert.equal(lab.sites[i].instance,mesh.userData.instance);
  t.center.forEach((x,k)=>near(x,old[i].positionMm[k]*1000));
  assert.equal(old[i].id,t.id);assert.equal(old[i].terminal,t.terminal);
  assert.equal(t.areaUm2,null);assert.equal(t.wetAreaUm2,null);
 }
 const column=atlasDetector(s);
 for(const i of [0,210,420]){
  const [x,y]=sites[i].center,h=[];column(x+.1,y+.1,-Infinity,Infinity,h);
  const spans=h.sort((a,b)=>a[0]-b[0]);assert.equal(spans.length,4);
  for(let j=1;j<spans.length;j++)near(spans[j-1][1],spans[j][0],.001);
  assert(column.top>1499.9);
 }
 const g=await loadPlateGeometry(getPlateRecord(id));
 assert.deepEqual(Object.fromEntries(g.parts.map(p=>[p.id,p.count])),{lead:1,housing:1,face:2,wires:842,contacts:421});g.dispose();
});
test('Tilted landmarks, detector, end and junction through zoom, projection and bars',()=>{
 let reproj=0,barError=0;
 for(const t of sites)for(const f of ['tip','root','edge'])for(const span of s.limits){
  const p={...preset(s,f,'sem',t.index,1.33),w:635,h:477,span};
  const q=f==='root'?t.rootUm:t.center,U=project(q,p),back=unproject(...U,p);
  reproj=Math.max(reproj,Math.hypot(...q.map((x,i)=>x-back[i])));
  const b=scaleBar(span,p.w);barError=Math.max(barError,Math.abs(Math.round(b.px)-b.um*p.w/p.span));
 }
 near(reproj,0,1e-7);assert(barError<=.5);console.log({reproj,barError});
 for(const f of ['tip','root']){
  const p={...preset(s,f,'sem',0,1),w:225,h:225};
  const h=surfaceBuffer(s,p),ids=new Set(Array.from(h.hit).filter(n=>n>=0).map(n=>items[Math.floor(n/3)].obj.id));
  assert(ids.has('coat-0'));assert(ids.has(f==='tip'?'end-0':'deck-0'));
 }
});
test('Case-referenced potential, uniform and gradient maps, movable source, loading and independent area moment',()=>{
 const base=response(s),flat=response(s,{gradient:[0,0,0]});
 assert.equal(lab.terminals.length,422);assert.equal(lab.circuit.references[0],'CASE');
 assert.equal(lab.circuit.returns.length,0);assert(lab.terminals.every(t=>t.channel===null));
 assert(flat.every(t=>t.openUV===7));near(base[210].openUV,7);near(base[0].openUV,-15.5);
 const shift=response(s,{translation:[3400,-451,78],source:[3400,-451,1578]});
 const offset=response(s,{reference:850,bias:857}),load=response(s,{ratio:1});
 let error=0;
 for(const [i,a] of base.entries()){
  assert.deepEqual(a.xyz,sites[i].center);assert.equal(a.terminal,sites[i].terminal);
  error=Math.max(error,Math.abs(shift[i].openUV-a.openUV),Math.abs(offset[i].openUV-a.openUV));
  near(load[i].loadedUV,a.openUV/2);
 }
 near(error,0,1e-9);near(base.reduce((v,t)=>v+t.openUV,0)/421,7);
 near(beam(s).relativeCompliance,1);near(beam(s,40,750).relativeCompliance,.125);near(beam(s,80,1500).relativeCompliance,1/16);
 // Midpoint integration of horizontal circular strips.
 const errors=[50,200,800,3200].map(N=>{
  let I=0;
  for(let i=0;i<N;i++){const y=-20+(i+.5)*40/N;I+=y*y*2*Math.sqrt(400-y*y)*40/N}
  return Math.abs(I/beam(s).secondMomentUm4-1)
 });
 assert(errors.every((e,i)=>i===0||e<errors[i-1]));assert(errors[3]<.00002);
 console.log({error,errors,beam:beam(s),bound:[beam(s,50,900),beam(s,30,1500)],center:base[210],edge:base[0]});
});
test('Each GLB uses metre conversion once and carries a contact mask and stable offsets',async()=>{
 for(const i of [0,210,420])for(const detail of [true,false]){
  const b=Buffer.from(await modelGLB(s,detail,i).arrayBuffer()),g=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
  near(g.nodes[0].scale[0],1e-6,1e-14);
  const contacts=g.nodes.filter(n=>n.extras?.site);
  assert.equal(contacts.length,detail?1:421);
  if(!detail)assert(g.nodes.some(n=>n.extras?.terminal==='CASE'));
  const t=contacts[detail?0:i];assert.equal(t.extras.site,sites[i].id);assert.equal(t.extras.mask,'top');
  near(t.matrix[12],detail?0:sites[i].center[0]);near(t.matrix[14],1400);
  assert.deepEqual(t.extras.sourceOffsetUm,[...sites[i].center.slice(0,2),1400]);
 }
});
test('Conventional detail follows every physical site and the registry retains pick IDs',async()=>{
 const {modelView}=await import('../src/lib/devices/model-view.js');
 const model=getDeviceModel(id),table=getContactGeometry(model);
 const geo=await loadPlateGeometry(getPlateRecord(id));
 const batch=geo.parts.find(p=>p.id==='contacts').group.children[0];
 assert.equal(batch.count,421);
 for(const t of sites){
  const camera=modelView(model,{min:[-5,-5,-2.3],max:[10,5,1.5]},table,'detail',1,t.index);
  near(camera.target[0]*1000,t.center[0]);near(camera.target[1]*1000,t.center[1]);
  assert.equal(camera.label,t.id+' · '+t.terminal);
  const value=batch.userData.physical[t.index];assert.equal(value.site,t.id);assert.equal(value.terminal,t.terminal);
 }
 geo.dispose();
});
