import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadSpecimen,assembly,labInputs,atlasDetector,preset,project,unproject,surfaceBuffer,rasterAtlas} from '../src/lib/crystal-palace/imaging/atlas/loader.mjs';
import {ptnrgrid,gridId,route} from '../src/lib/crystal-palace/imaging/atlas/specimens/ptnrgrid.mjs';
import {recording,section,bend} from '../src/lib/crystal-palace/imaging/atlas/specimens/ptnr-bench.mjs';
import {getDeviceModel,getContactGeometry} from '../src/lib/devices/catalog.js';
import {buildDeviceMesh,disposeDeviceMesh} from '../src/lib/devices/geometry.js';
import {getPlateRecord} from '../src/lib/registry-plate/records.js';
import {loadPlateGeometry} from '../src/lib/registry-plate/geometry.js';
import {solid} from '../src/lib/crystal-palace/imaging/atlas/geometry.mjs';
const s=loadSpecimen(gridId),d=s.parameters,a=assembly(s),m=getDeviceModel(gridId);
const near=(x,y,eps=1e-6)=>assert(Math.abs(x-y)<=eps,x+' differs from '+y+' by more than '+eps);
const at=(id)=>s.parts.find(p=>p.id===id);
test('All recording boundaries in the device model, atlas, circuit and lab are the same top faces',()=>{
 const v=getContactGeometry(m),lab=labInputs(s);
 const beds=a.items.filter(t=>t.site);
 assert.equal(beds.length,1024);assert.equal(s.terminals.length,1024);
 assert.deepEqual(s.parts.filter(p=>p.exposed.length).map(p=>p.id),['pt']);
 assert.equal(at('drain').instances.length,1024);
 assert.equal(s.sites[31].center[0]-s.sites[0].center[0],31000);
 assert.equal(s.sites[992].center[1]-s.sites[0].center[1],31000);
 for(const [i,o] of beds.entries()){
   const b=s.sites[i],p=recording(s,i);assert.equal(v[i].id,b.id);assert.equal(o.obj.id,b.instance);
   const xyz=o.at.map((value,k)=>value+(k===2?o.part.shape.height:0));
   for(let j=0;j<3;j++){near(xyz[j],v[i].positionMm[j]*1e3);near(xyz[j],p.centerUm[j]);near(xyz[j],lab.sites[i].center[j])}
   assert.equal(o.site.face,'top');assert.equal(p.terminal,lab.terminals[i].id);assert.equal(p.terminal,v[i].terminal);
   assert.equal(b.wetAreaUm2,null);assert.equal(b.effectiveAreaUm2,null);assert.equal(lab.terminals[i].channel,null);
   near(p.areaUm2,Math.PI*225);assert.equal(s.terminals[i].hardwarePin,null);
 }
 assert.equal(new Set(s.terminals.map(q=>q.lead)).size,1024);
});
test('Closed solids have finite outward normals, positive signed volumes and correct contact faces',()=>{
 const done=new Set();let triangles=0,volume=0;
 for(const item of a.items){
   const g=item.standard;if(done.has(g))continue;done.add(g);
   const {v,idx,normal}=g;let V=0;
   for(let i=0;i<idx.length;i+=3){
     const k=3*idx[i],l=3*idx[i+1],n=3*idx[i+2];
     const x=v[l]-v[k],y=v[l+1]-v[k+1],z=v[l+2]-v[k+2],u=v[n]-v[k],q=v[n+1]-v[k+1],r=v[n+2]-v[k+2];
     const A=y*r-z*q,B=z*u-x*r,C=x*q-y*u;
     assert(A*normal[k]+B*normal[k+1]+C*normal[k+2]>0,item.part.id+' normal');
     if(item.part.id==='pt'&&i<g.top)assert(C>0&&Math.abs(v[k+2]-1.1)<1e-6);
     V+=(v[k]*A+v[k+1]*B+v[k+2]*C)/6;triangles++;
   }
   assert(V>0,item.part.id+' volume');volume+=V*item.part.instances.length;
 }
 console.log({distinctMeshes:done.size,distinctTriangles:triangles,instancedVolumeMM3:volume*1e-9});
});
test('Section from actual axial triangle intersections and passive hole',()=>{
 const read=atlasDetector(s);
 function slice(x,y){
  const h=[];read(x-500,y-500,-Infinity,Infinity,h);return h.map(([z,t])=>[z,t]).sort((a,b)=>a[0]-b[0])
 }
 const floor=slice(0,0),lip=slice(15.8,0),lead=slice(0,24),drain=slice(0,-325),blank=slice(25,24);
 console.log({floor,lip,lead,blank,drain});
 for(const c of [floor,lip,lead,blank])for(let i=1;i<c.length;i++)near(c[i][0],c[i-1][1],2e-6);
 near(lip.at(-1)[1]-floor.at(-1)[1],2);near(floor.at(-1)[1]-floor[0][0],5.12);
 near(lead.at(-1)[1]-lead[0][0],7.12);near(blank.at(-1)[1]-blank[0][0],6.6);assert.equal(drain.length,0);
 const widths=lead.map(([x,y])=>y-x);[3.5,.01,.25,.01,.25,3.1].forEach((q,i)=>near(widths[i],q));
 for(const z of [0,1,2.5]){
   const t=ptnrgrid({depth:z}),b=t.parts.find(p=>p.id==='pt'),g=solid(b.shape);
   near(g.v[2]+b.instances[0].at[2],-z);near(recording(t,0).areaUm2,225*Math.PI);
 }
});
test('Model lead continuity through every tile and fan, no inferred PCB connections',()=>{
 // Each extruded rectangular run has four cap nodes then four base and 16 wall nodes.
 const rect=(p,i)=>p.shape.xyz.slice(i*72,i*72+12);
 const rails=[...s.terminals].sort((a,b)=>a.exit-b.exit);
 let gap=Infinity;
 for(let i=0;i<rails.length;i++){
   const wire=rails[i],b=s.sites.find(a=>a.id===wire.site),y=b.center[1];
   assert.equal(wire.tail,10*(i-511.5));
   assert(wire.hardwarePin===null&&wire.hardwareContinuity===null);
   const stem=rect(at('bus'+b.c+'-Au3'),0);
   near(stem[1],18);near(stem[7],wire.lane-2);
   const neck=rect(at('neck-Au3'),0);
   near(neck[7],stem[1]);near(Math.hypot(neck[0],neck[1]),d.landingRadius);
   for(let c=b.c;c<32;c++){
     const run=rect(at('bus'+c+'-Au3'),1+c-b.c);
     near(run[0],b.c===c?-2:-500);near(run[3],500);
     near(run[1]+y,wire.exit-2);near(run[7]+y,wire.exit+2);
   }
   const fan=rect(at('fan-Au3'),i),lead=rect(at('tail-Au3'),i);
   near(fan[0],16000);near(fan[1],wire.exit-2);near(fan[3],lead[0]);near(fan[4],lead[1]);
   near(lead[3],wire.endUm[0]);near(lead[7],wire.endUm[1]+2);
   if(i)gap=Math.min(gap,wire.tail-rails[i-1].tail-4,wire.exit-rails[i-1].exit-4);
   near(route(b).lengthUm,wire.lengthUm);
 }
 near(gap,6);const clear=Math.min(325-d.perfusion/2-d.landingRadius,1000-325-250-352);assert(clear>58);
 console.log({transverseGapUm:gap,drainToMetalUm:clear,flexToBoardUnmapped:true});
 for(const [lower,upper] of [['tab-pad','silver'],['silver','pcb-pad'],['pcb-pad','extender'],['extender','LGA']]){
   const p=at(lower);near(p.instances[0].at[2]+p.shape.height,at(upper).instances[0].at[2]);
 }
});
test('Exact cylindrical map versus discrete chord sum, equal pitch in flat limit',()=>{
 const t=section(d,30);near(t.residual,5.12);near(t.layers[0].strain,-t.layers.at(-1).strain);
 near(section(d,Infinity).layers[1].pitch,1000);
 const layer=t.layers[1];near(layer.pitch,1000.052);
 const err=n=>{
  let sum=0,p=bend(0,layer.offset,30000);
  for(let i=1;i<=n;i++){
    const q=bend(i*1000/n,layer.offset,30000);sum+=Math.hypot(q[0]-p[0],q[1]-p[1]);p=q;
  }
  return Math.abs(sum-layer.pitch);
 };
 const e=[1,2,4,8,16,32].map(err);assert(e[0]/e[1]>3.99&&e.at(-1)<.00005);console.log({pitchUm:layer.pitch,chordErrorsUm:e});
});
test('Electrical model distinguishes the fixed boundary, bulk solution, trace, interface and readout',()=>{
 const a=recording(s,495),b=recording(s,495,{depthUm:0}),v=a.terms[2];
 near(a.pore,2e-6/(1.6*Math.PI*(15e-6)**2));near(a.spread,1/.000096);near(v.flush,b.terms[2].magnitude);
 near(v.X,5305.16476973);near(v.X,b.terms[2].X);near(recording(s,495,{capNF:60}).terms[2].X,v.X/2);
 near(a.areaUm2,b.areaUm2);near(b.pore,0);
 const l=recording(s,495,{sigma:2.4}),I=1e-9,Vref=.015;
 near((Vref+I*a.real-Vref)/I,a.real,.0001);near((I/a.areaUm2)*a.areaUm2,I,1e-18);
 assert.equal(a.interfaceAtMeanOhm,null);assert(a.real>s.circuit.impedanceOhm);
 const fit=recording(s,495,{sigma:2.4,capNF:1e9/(2*Math.PI*1000*l.interfaceAtMeanOhm)});
 near(fit.terms[2].magnitude,11000);
 console.log({observedOhm:s.circuit.impedanceOhm,nominalOhm:v.magnitude,nominalSeries:a.real,conditionalFitNF:fit.opt.capNF,phaseMeasured:s.circuit.phaseDeg});
});
test('Projected well depth, occlusion, finite tessellation, registered point and light resolution',()=>{
 let prev;
 for(const n of [24,48,96,160]){
   const err=1-Math.sin(2*Math.PI/n)/(2*Math.PI/n);
   if(prev)assert(err<prev);console.log({segments:n,relativeAreaError:err});prev=err;
 }
 for(const i of [0,495,516,1023])for(const angle of [0,62]){
   const v={...preset(s,'contact','sem',i),tilt:angle,w:400,h:320,span:50,sem:true,roll:13};
   const c=s.sites[i].center,q=project(c,v),p=unproject(...q,v);
   c.forEach((u,j)=>near(u,p[j]));
   if(i!==495)continue;
   const f=surfaceBuffer(s,v);let count=0;
   for(const code of f.hit)if(code>=0&&code%3===0&&f.items[Math.floor(code/3)].site?.index===495)count++;
   const area=count*(v.span/v.w)**2/Math.cos(angle*Math.PI/180);
   const shift=2*Math.tan(angle*Math.PI/180),lens=450*Math.acos(shift/30)-shift*Math.sqrt(900-shift**2)/2;
   near(area,lens,3);console.log({angle,area,lens});
 }
 // Rayleigh separation at maximum NA exceeds the entire texture band.
 assert(.61*.55/.95>d.grain*4);
 const v={...preset(s,'bed','light'),mode:'bright',span:2};
 const other={...s,materials:s.materials.map(q=>q.id==='Pt'?{...q,optical:{...q.optical,grainUm:.04}}:q)};
 assert.deepEqual(rasterAtlas(s,90,72,v),rasterAtlas(other,90,72,v));
 assert.notDeepEqual(rasterAtlas(s,90,72,{...v,mode:'sem'}),rasterAtlas(other,90,72,{...v,mode:'sem'}));
});
test('Registry plate groups, ordinary viewer instancing, and millimetres',async()=>{
 const group=buildDeviceMesh(m).group;let bed;
 group.traverse(o=>{if(o.userData.part==='pt')bed=o});
 assert.equal(bed.count,1024);near(bed.instanceMatrix.array[12],-15.5);
 assert.equal(bed.userData.instances[1023].site,'r31-c31');disposeDeviceMesh(group);
 const plate=await loadPlateGeometry(getPlateRecord(gridId));
 assert.equal(plate.parts.length,8);
 const contactPart=plate.parts.find(q=>q.id==='contacts');
 assert.equal(contactPart.count,1024);
 const pt=contactPart.group.children.find(o=>o.userData.part==='pt');
 for(let i=0;i<1024;i++){
   const expected=s.sites[i],ref=pt.userData.instances[i],mat=pt.instanceMatrix.array;
   assert.equal(ref.instance,expected.instance);assert.equal(ref.site,expected.id);assert.equal(ref.terminal,expected.terminal);
   const xyz=[mat[16*i+12],mat[16*i+13],mat[16*i+14]+mat[16*i+10]*at('pt').shape.height];
   xyz.forEach((x,j)=>near(1000*x,expected.center[j],.00001));
 }
 plate.dispose();
});
test('Cell transfer retains pixel registration and returns the whole object for large projections',async()=>{
 const {gridWindow}=await import('../src/lib/crystal-palace/imaging/atlas/specimens/ptnrgrid.mjs');
 for(const index of [0,495,1023]){
   const p={...preset(s,'bed','sem',index),mode:'sem',w:72,h:48,tilt:47,span:3.8};
   const tile=gridWindow(s,p,index);assert.equal(tile.sites[0].id,s.sites[index].id);
   assert.deepEqual(rasterAtlas(s,p.w,p.h,p),rasterAtlas(tile,p.w,p.h,p));
   assert.equal(gridWindow(s,{...p,span:3000},index),s);
 }
});
test('All stacked joints meet their pads and clear adjacent joints, marks stay within the carrier',()=>{
 const layers=['tab-pad','silver','pcb-pad','LGA'].map(at);
 for(const p of layers){
   const occupied=new Set();
   for(const o of p.instances){
     const [x,y]=o.at,r=p.shape.radius,key=x+','+y;
     assert(!occupied.has(key));occupied.add(key);
     assert(Math.abs(y)+r<16600&&x-r>116000&&x+r<266000);
     assert(2*r<d.landPitch);
   }
   assert.equal(occupied.size,1024);
 }
 for(let i=0;i<1024;i++){
   const [tab,epoxy,pad]=layers.map(a=>a.instances[i].at);
   assert.deepEqual(tab.slice(0,2),epoxy.slice(0,2));assert.deepEqual(epoxy.slice(0,2),pad.slice(0,2));
   near(tab[2]+layers[0].shape.height,epoxy[2]);near(epoxy[2]+layers[1].shape.height,pad[2]);
   assert(Math.abs(tab[0]-132600)+layers[0].shape.radius<16600);
 }
 // The inter-lane Y difference is affine along the fan. Its minimum is at one of the ends.
 const fan=at('fan-Au3').shape.xyz;
 for(let i=1;i<1024;i++)for(const offset of [1,4])assert(fan[i*72+offset]-fan[(i-1)*72+offset]>=10);
 for(const p of at('dot').instances){
   const [x,y]=p.at,r=at('dot').shape.radius;
   assert(x-r>=-17500&&y+r<=17400&&y-r>=-17600&&(x+r<-16000||y+r<-16100||y-r>15900));
 }
});
test('Camera culling preserves registry selection, restores all beds and leaves source transforms unchanged',async()=>{
 const {clipGrid,gridIndex,gridMatrix}=await import('../src/lib/devices/ptnr-adapter.js');
 const {OrthographicCamera}=await import('three');
 const cam=new OrthographicCamera(-.04,.04,.04,-.04,.001,.5);
 const g=buildDeviceMesh(m).group;let pt;g.traverse(o=>{if(o.userData.part==='pt')pt=o});
 const original=pt.instanceMatrix.array.slice();
 for(const i of [0,495,1023,31,516]){
   const [x,y]=s.sites[i].center.map(u=>u/1000);
   cam.position.set(x,y,.1);cam.lookAt(x,y,0);clipGrid(g,cam,.1);
   assert.equal(pt.count,1);assert.equal(gridIndex(pt,0),i);
   near(gridMatrix(pt,i).elements[12],x);near(pt.instanceMatrix.array[13],y);
 }
 clipGrid(g,cam,100);assert.equal(pt.count,1024);assert.deepEqual(pt.instanceMatrix.array,original);
 const range=pt.geometry.drawRange;assert(range.start>0&&range.count===94*3);
 const count=range.start;
 clipGrid(g,cam,.1);assert.equal(range.start,0);assert.equal(range.count,count);
 cam.position.z=-100;cam.lookAt(0,0,0);clipGrid(g,cam,100);assert.equal(range.count,count);
 disposeDeviceMesh(g);
});
