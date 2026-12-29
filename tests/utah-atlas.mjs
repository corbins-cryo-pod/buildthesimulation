import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadSpecimen,modelGLB,labInputs,assembly,project,preset,unproject,surfaceBuffer,rasterAtlas,validate} from '../src/lib/crystal-palace/imaging/atlas/loader.mjs';
import {solid} from '../src/lib/crystal-palace/imaging/atlas/geometry.mjs';
import {utah,cap} from '../src/lib/crystal-palace/imaging/atlas/specimens/utah.mjs';
import {dimensions as d,measure,beam,response,frustumArea,tipProfile,recordingChannel} from '../src/lib/crystal-palace/imaging/atlas/specimens/utah-physics.mjs';
const id='BTSD-0001',s=loadSpecimen(id),items=assembly(s).items,site=i=>s.sites[i],part=(k,t=s)=>t.parts.find(p=>p.id===k);
const near=(a,b,t=1e-6)=>assert(Math.abs(a-b)<=t,a+' != '+b+' ± '+t);
test('100 physical contacts, nine 400 µm intervals and no routed leads',()=>{
 const lab=labInputs(s);assert.equal(s.sites.length,100);assert.equal(lab.terminals.length,100);assert.equal(s.circuit.maxChannels,0);
 for(const a of lab.sites){
  const i=a.index,t=lab.terminals[i],tip=items.find(b=>b.obj.id===a.instance);
  assert.equal(t.id,a.terminal);assert.equal(t.instance,a.instance);assert.equal(t.channel,null);
  assert.equal(recordingChannel(s,i),null);assert.equal(t.connected,false);
  assert.equal(tip.site.id,a.id);assert.equal(a.face,'top');assert.equal(a.mask.indexCount,tip.standard.top);
  const x=i%10,y=Math.floor(i/10);assert.deepEqual(a.center,[-1800+400*x,-1800+400*y,1500]);
  assert.deepEqual(tip.at,[a.center[0],a.center[1],0]);assert.equal(a.effectiveAreaUm2,null);
  assert(items.find(b=>b.obj.id===t.pad).obj.siteId===a.id);
 }
 near(site(9).center[0]-site(0).center[0],3600);
 const fake=utah();fake.terminals[0].channel=3;assert.equal(recordingChannel(fake,0),null);assert.throws(()=>validate(fake));
 console.log('Row 0',site(0).center,site(9).center, 'µm, blank channel entries',lab.terminals.filter(t=>t.channel===null).length);
});
test('Every mesh has outward volume, closed welded edges, finite normals and no degenerate faces',()=>{
 for(const p of s.parts)for(const level of ['standard','export','coarse']){
  const g=solid(p.shape,level),idx=g.idx,v=g.v,edges=new Map();let V6=0;
  const verts=new Map(),keys=[];
  for(let j=0;j<v.length;j+=3){
   const k=v.slice(j,j+3).join(',');if(!verts.has(k))verts.set(k,verts.size);keys.push(verts.get(k));
   near(Math.hypot(...g.normal.slice(j,j+3)),1,1e-5);
  }
  for(let j=0;j<idx.length;j+=3){
   const [a,b,c]=[idx[j]*3,idx[j+1]*3,idx[j+2]*3];
   const [x,y,z]=[v[b]-v[a],v[b+1]-v[a+1],v[b+2]-v[a+2]];
   const [X,Y,Z]=[v[c]-v[a],v[c+1]-v[a+1],v[c+2]-v[a+2]];
   const nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X;
   V6+=nx*v[a]+ny*v[a+1]+nz*v[a+2];assert(Math.hypot(nx,ny,nz)>0);
   for(let n=0;n<3;n++){
    const u=keys[idx[j+n]],w=keys[idx[j+(n+1)%3]],key=Math.min(u,w)*verts.size+Math.max(u,w);
    const rec=edges.get(key)??[0,0];rec[0]++;rec[1]+=Math.sign(w-u);edges.set(key,rec);
   }
  }
  assert(V6>0,p.id+' volume '+V6);
  assert([...edges.values()].every(([count,w])=>count===2&&w===0),p.id+' two-manifold '+level);
 }
});
test('Clearance and interfaces at every physical repeat. Contact and buried rim meet exactly',()=>{
 const span=g=>Math.max(...g.xyz.filter((_,j)=>j%3===0));
 const foot=span(part('sheath').shape);near(foot,138);near(d.pitch-2*foot,124);
 near((d.pitch-d.kerf)/2-foot,32);near((d.pitch-d.kerf-d.pad)/2,20);
 const rects=items.filter(m=>m.part.shape.type==='prism').map(m=>{
   const g=m.part.shape;return [m.at[0]-g.xy[2][0],m.at[1]-g.xy[2][1],m.at[2],m.at[0]+g.xy[2][0],m.at[1]+g.xy[2][1],m.at[2]+g.height];
 });
 for(let i=0;i<rects.length;i++)for(let j=0;j<i;j++){
  const a=rects[i],b=rects[j];
  assert([0,1,2].some(k=>Math.min(a[k+3],b[k+3])-Math.max(a[k],b[k])<=1e-8));
 }
 for(const a of s.sites){
  const byId=k=>items.find(m=>m.obj.siteId===a.id&&m.part.id===k);
  for(const id of s.detailGroup)assert.deepEqual(byId(id).at.slice(0,2),a.center.slice(0,2));
  for(const [lower,upper] of [['bond','barrier'],['barrier','ohmic'],['ohmic','island'],['island','core']])
   near(byId(lower).at[2]+byId(lower).part.shape.height,byId(upper).at[2]);
 }
 for(const [z] of d.profile.slice(1))assert(z>0);
 const boundary=g=>g.xyz.filter((_,j)=>j%3===2);
 near(Math.min(...boundary(part('contact').shape)),1450);
 near(Math.max(...boundary(part('sheath').shape)),1450);
 near(Math.max(...boundary(part('buried').shape)),1450);
 // Intersect a generatrix away from seams. Require a partition from axis to skin.
 const meridian=(p,z)=>{
   const g=p.shape,v=g.xyz,points=[];
   for(let k=0;k<g.indices.length;k+=3){
    for(let n=0;n<3;n++){
     const a=g.indices[k+n]*3,b=g.indices[k+(n+1)%3]*3;
     if(v[a+1]!==0||v[b+1]!==0||v[a]<0||v[b]<0)continue;
     if((v[a+2]<z)===(v[b+2]<z))continue;
     const r=v[a]+(v[b]-v[a])*(z-v[a+2])/(v[b+2]-v[a+2]);
     points.push(r);
    }
   }
   return [...new Set(points.map(v=>v.toFixed(6)))].map(Number).sort((a,b)=>a-b);
 };
 for(const z of [1,5.5,24,101,609,1369.7,1371,1424,1449.99,1450.01,1477,1495.6,1498.4]){
   let end=meridian(part('core'),z)[0];assert(end>0);
   for(const k of ['adhesion','buried','contact','sheath']){
    const cut=meridian(part(k),z);if(!cut.length)continue;
    near(end,cut[0],2e-6);assert(cut[1]>cut[0]);end=cut[1];
   }
 }
});
test('Mask moves independently. Integrated Pt area converges against analytic frusta',()=>{
 for(const e of [20,42,50,58,80,100]){
  const variant=validate(utah(e)),g=part('contact',variant).shape;
  const a=measure(g),trueA=frustumArea(tipProfile(d,e));
  assert.deepEqual(part('core',variant),part('core'));assert.deepEqual(variant.terminals,s.terminals);
  assert.deepEqual(variant.sites.map(t=>t.center),s.sites.map(t=>t.center));
  assert(Math.abs(a.wet/trueA-1)<.001);assert(Math.abs(measure(g.detail).wet/trueA-1)<.00025);
  for(const j of [0,9,44,99])near(variant.sites[j].wetAreaUm2,a.wet);
  if(e!==50)assert(Math.sign(a.wet-site(0).wetAreaUm2)===Math.sign(e-50));
 }
});
test('Beam limit, x/y symmetry, grid refinement, 1 kHz anchor, phasor conservation and remote zero',()=>{
 const c=beam(),u=beam(d,4096,1,d.EPa,45),r=45e-6;
 near(u.CxMperN,(d.beamEnd*1e-6)**3/(3*d.EPa*Math.PI*r**4/4),1e-9);
 near(c.CxMperN,c.CyMperN);near(c.kxNperM/beam(d,16384).kxNperM,1,.00005);near(beam(d,4096,2).kxNperM/c.kxNperM,16);
 const A=site(0).wetAreaUm2,z=response(A,A);near(z.magnitudeOhm,492000);
 near(response(A*2,A).accessOhm/z.accessOhm,1/Math.sqrt(2));
 const current=1e-9,real=current*(z.conductorOhm+z.accessOhm+z.interfaceReOhm),imag=current*z.interfaceImOhm;
 for(const zero of [0,.08,-.07])near(Math.hypot((zero+real)-zero,imag)/current,z.magnitudeOhm);
 console.log('µm² corner/interior',site(0).wetAreaUm2,site(44).wetAreaUm2,'beam',c,'1 kHz',z);
});
test('At 78 degrees a front sheath hides a rear sheath. Registration and inverse projection hold',()=>{
 const p={w:101,h:101,cx:-1800,cy:-1800,cz:650,span:120,axis:90,tilt:78,roll:-90,sem:true};
 const hit=t=>{const b=surfaceBuffer(t,p);return b.items[Math.floor(b.hit[5100]/3)]?.obj.siteId};
 assert.equal(hit(s),'r0-c0');
 const cut=utah();for(const part of cut.parts)part.instances=part.instances.filter(t=>t.siteId!=='r0-c0');
 assert.equal(hit(cut),'r1-c0');
 for(const aspect of [.55,1,1.75,2.3])for(const i of [0,9,44,99]){
   const p={...preset(s,'corner','sem',i,aspect),w:aspect*600,h:600};
   const q=project(site(i).center,p);assert(q[1]>400||aspect<.74);assert(q[1]<600);
   unproject(...q,p).forEach((x,j)=>near(x,site(i).center[j]));
 }
 const b={...preset(s,'edge','sem'),mode:'sem'},raw=rasterAtlas(s,110,100,b);
 assert.deepEqual(raw,rasterAtlas({...s,circuit:{},terminals:[]},110,100,b));
});
test('Binary files bind all exported contacts to their terminal, units, layer and face range',async()=>{
 for(const detail of [false,true]){
  const b=Buffer.from(await modelGLB(s,detail,44).arrayBuffer());
  assert.equal(b.readUInt32LE(8),b.length);const g=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
  assert.deepEqual(g.nodes[0].scale,[1e-6,1e-6,1e-6]);
  const sites=g.nodes.filter(n=>n.extras?.site);assert.equal(sites.length,detail?1:100);
  for(const n of sites){
   const a=s.sites.find(a=>a.id===n.extras.site);assert.equal(a.terminal,n.extras.terminal);
   assert.deepEqual(n.extras.sourceOffsetUm.slice(0,2),a.center.slice(0,2));
   const primitive=g.meshes[n.mesh].primitives[0];assert.equal(g.materials[primitive.material].name,'Platinum');
   assert.equal(g.accessors[primitive.indices].count,n.extras.mask.indexCount);
  }
  if(detail)assert.equal(sites[0].extras.site,'r4-c4');
 }
});
