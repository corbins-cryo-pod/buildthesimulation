import test from 'node:test';
import assert from 'node:assert/strict';
import {loadSpecimen,assembly,sitePoint,labInputs,project,unproject,rasterAtlas,preset,modelGLB,atlasDetector} from '../src/lib/crystal-palace/imaging/atlas/loader.mjs';
import {n1,bench,divider,arc,stiffness,widthAt} from '../src/lib/crystal-palace/imaging/atlas/specimens/n1-physics.mjs';
import {getDeviceModel,exportGeometry} from '../src/lib/devices/catalog.js';
import {getCortexImplantModel,getCortexContacts} from '../src/lib/cortex/implants.js';
import {getPlateRecord} from '../src/lib/registry-plate/records.js';
import {loadPlateGeometry} from '../src/lib/registry-plate/geometry.js';
const spec=loadSpecimen(n1.id),lab=labInputs(spec),sites=spec.sites,asm=assembly(spec);
const near=(a,b,tol=1e-8)=>assert(Math.abs(a-b)<=tol,[a,b,tol].join(' '));
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
test('Address identity, top face, arc pitch, nominal stack and microscope coordinates',()=>{
 const {sites:mm}=exportGeometry(getDeviceModel(n1.id));
 const physical=new Map(asm.items.map(i=>[i.obj.id,i]));
 const cortex=getCortexContacts(getCortexImplantModel(n1.id));
 assert.equal(cortex.length,16);assert.equal(sites.length,1024);
 let worst=0,pitch=0;
 for(const a of sites){
  const i=a.index;
  assert.equal(mm[i].id,a.id);assert.deepEqual(mm[i].normal,a.normal);
  near(dist(a.center,mm[i].positionMm.map(x=>1000*x)),0);
  assert.deepEqual(sitePoint(spec,i),lab.sites[i].center);
  if(!a.thread){assert.deepEqual(cortex[i].sourceCenterUm,a.center);near(cortex[i].positionMm[2],-3.4+.2*i)}
  assert.equal(a.electricalFace,null);assert.equal(a.areaUm2,null);assert.equal(a.wetAreaUm2,null);assert.equal(a.effectiveAreaUm2,null);
  const v=physical.get(a.instance),tick=physical.get(a.marker);assert(!v.part.annotation);assert(tick.part.annotation);assert.equal(tick.obj.marks,a.id);
  // Top strip endpoints adjacent to each site meet at the physical center.
  const coords=v.standard.v,local=a.center.map((x,j)=>x-v.at[j]);
  let min=1e8;
  for(let j=0;j<coords.length;j+=3)if(coords[j]>0)min=Math.min(min,Math.hypot(coords[j]-a.widthUm*.21,coords[j+1]-local[1],coords[j+2]-local[2]));
  worst=Math.max(min,worst);
  near(dist(a.center,a.neutralUm),2.2);
  if(a.contact){
   const chord=dist(a.neutralUm,sites[i-1].neutralUm);
   const length=2*n1.R*Math.asin(chord/(2*n1.R));pitch=Math.max(pitch,Math.abs(length-200));
  }
  if(a.contact===15)near(2*n1.R*Math.asin(dist(a.neutralUm,sites[i-15].neutralUm)/(2*n1.R)),3000);
  for(const mode of ['sem','light','3d']){
   const p={...preset(spec,'tip',mode,i,1.5),w:900,h:600};
   const q=project(a.center,p);near(q[0],450);near(q[1],300);near(dist(unproject(...q,p),a.center),0);
  }
 }
 console.log({maxFaceErrorUm:worst,maxPitchErrorUm:pitch});assert(worst<.0002&&pitch<1e-8);
});
test('Closed solids, directed edge pairing, positive signed volume, unit normals',()=>{
 let count=0,triangles=0,maxNormalError=0;
 const seen=new Set();
 for(const {standard:g,obj} of asm.items){
  triangles+=g.idx.length/3;if(seen.has(g))continue;seen.add(g);
  let vol=0;const edges=new Map(),keys=[];
  for(let i=0;i<g.v.length;i+=3){
   keys.push(Array.from(g.v.slice(i,i+3)).map(x=>Math.round(x*1e5)).join(':'));
   maxNormalError=Math.max(maxNormalError,Math.abs(1-Math.hypot(...g.normal.slice(i,i+3))));
  }
  for(let i=0;i<g.idx.length;i+=3){
   const q=[g.idx[i],g.idx[i+1],g.idx[i+2]];
   const [[x,y,z],[a,b,c],[d,e,f]]=q.map(k=>g.v.slice(3*k,3*k+3));
   vol+=x*(b*f-c*e)+y*(c*d-a*f)+z*(a*e-b*d);
   for(let j=0;j<3;j++){const u=keys[q[j]],v=keys[q[(j+1)%3]],k=u+'|'+v;assert(!edges.has(k),obj.id+' duplicate edge '+k);edges.set(k,v+'|'+u)}
  }
  for(const [k,m] of edges)assert(edges.has(m),obj.id+' open '+k);
  assert(vol>0,obj.id+' signed volume '+vol/6);count++;
 }
 console.log({count,triangles,maxNormalError});assert(maxNormalError<1e-6);
});
test('Clear bores, attached stack, fan order and clearance at all mesh stations',()=>{
 const column=atlasDetector(spec);let min=1e9,join=0;
 for(let k=0;k<4;k++){
   const th=(45+90*k)*Math.PI/180;
   for(const off of [0,500,-500])assert.equal(column((n1.bore+off)*Math.cos(th),(n1.bore+off)*Math.sin(th)),0);
   assert(column((n1.bore+1300)*Math.cos(th),(n1.bore+1300)*Math.sin(th))>0);
 }
 const ribbons=asm.items.filter(q=>q.part.id.startsWith('thread-'));
 assert.equal(ribbons.length,64);
 for(let i=0;i<64;i++){
  const g=ribbons[i].standard.v;
  for(let k=0;k<=60;k++){
   if(i)min=Math.min(min,g[k*6]-ribbons[i-1].standard.v[k*6+3]);
   if(k)assert(g[k*6+1]>g[(k-1)*6+1]);
   if(!k){near(g[1],12500,.001);near(g[2],-532.2,.001);assert(Math.abs(g[0])<3520)}
  }
  const [y,z]=arc(-200,-2.2);
  join=Math.max(join,dist(g.slice(360,363),[(i-31.5)*220-36,21800+y,z]));
 }
 console.log({minGapUm:min,joinErrorUm:join});near(min,24);assert(join<.002);
 for(const a of [sites[8],sites[520],sites[1016]]){
  const hits=[];column(a.center[0],a.center[1],-10,10,hits);
  hits.sort((a,b)=>a[0]-b[0]);assert.equal(hits.length,3);near(hits[0][0],-4.4,.001);
  for(let i=0;i<3;i++){near(hits[i][1]-hits[i][0],[2,.4,2][i],.001);if(i)near(hits[i][0],hits[i-1][1],.001)}
 }
});
test('T32 opens exactly 16 paths and restores every original terminal. Electrical state does not affect the pixels.',()=>{
 const before=bench(lab,520),fault=bench(lab,520,32),restore=bench(lab,520);
 assert.equal(before.live,1024);assert.equal(fault.live,1008);assert.equal(fault.selected.transfer,null);
 assert.deepEqual(fault.rows.filter(r=>r.connected),before.rows.filter(r=>r.thread!==32));assert.deepEqual(restore,before);
 near(divider(Infinity).gain,1);near(divider(0).gain,0);near(divider(1).gain,.5);
 near(divider(10,.2,.75,.05,6,5).vout,divider(10).vout);
 near(divider().current*1+divider().vout,1);
 const copy=structuredClone(spec);copy.circuit.impedanceOhm=19;
 for(const mode of ['sem','bright'])assert.deepEqual(rasterAtlas(spec,192,108,{mode}),rasterAtlas(copy,192,108,{mode}));
});
test('Homogeneous EI analytic ratio and 2× curvature at fixed neutral length',()=>{
 for(const s of [0,1600,3000]){
  const w=widthAt(s),ei=stiffness(w,3,3,1);near(ei.ratio,(w/4.4)**2);near(ei.easy/(3e9*w*1e-6*(4.4e-6)**3/12),1);
 }
 for(const r of [4600,2300]){
  const chord=dist(arc(0,0,r),arc(3000,0,r));near(2*r*Math.asin(chord/(2*r)),3000);
  const errors=[75,150,300].map(n=>3000-2*r*n*Math.sin(1500/(r*n)));
  console.log({radius:r,chord,errors});near(errors[0]/errors[1],4,.0002);
 }
});
test('Registry plate retains all components and position marks',async()=>{
 const plate=await loadPlateGeometry(getPlateRecord(n1.id));
 const counts=Object.fromEntries(plate.parts.map(p=>[p.id,p.count]));console.log(counts);
 assert.equal(counts.contacts,1024);assert.equal(counts.threads,256);assert(counts.housing>=15);assert.equal(counts.tab,1);plate.dispose();
});
test('Shared GLB reader checks full and selected detail IDs, units, materials, masks and pivots',async()=>{
 for(const detail of [false,true]){
  const b=Buffer.from(await modelGLB(spec,detail,1023).arrayBuffer()),doc=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
  const root=doc.nodes[0];assert.deepEqual(root.scale,[1e-6,1e-6,1e-6]);
  const ids=doc.nodes.flatMap(o=>o.extras?.locations??[]);
  assert.deepEqual(ids.map(a=>a.id),sites.slice(detail?1008:0).map(a=>a.id));
  for(const a of ids){assert.equal(a.areaUm2,null);assert.equal(a.terminal,sites.find(q=>q.id===a.id).terminal)}
  if(detail)assert.deepEqual(root.extras.sourcePivotUm,sites[1023].center);
  assert.deepEqual(doc.materials.map(m=>m.name),spec.materials.map(m=>m.name));
 }
});
