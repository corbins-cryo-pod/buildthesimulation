import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as T from '../public/vendor/three/three.module.js';
import {sourceDie64D as D} from '../public/simulations/foundry/cleanroom-64d-die-artwork.js';
import {artwork64D as A,channelMapping64D,source64D} from '../public/simulations/foundry/cleanroom-64d-artwork.js';
import {sourceDryDie64D,createNominal64DDieMesh} from '../public/simulations/foundry/cleanroom-64d-die-mesh.js';
import {dieToDisplayPlanUm,displayToDiePlanUm,nominal64DPlanPair} from '../public/simulations/foundry/cleanroom-64d-pcb-plan.js';
import {getStaticPaths,GET} from '../src/pages/simulations/foundry/runtime/[revision]/[name].js.js';
import {modules,revision} from '../src/lib/crystal-palace/foundry/probe-publication.mjs';
import {licensed64DArtwork,masmanidisNotice} from '../src/lib/crystal-palace/foundry/masmanidis-publication.mjs';

const UM=1e-6,root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root));
const hash=(b,alg='sha256')=>createHash(alg).update(b).digest('hex');
const near=(got,want,eps)=>assert.ok(Math.abs(got-want)<=eps,`${got} != ${want} ± ${eps}`);
const area=P=>Math.abs(P.reduce((s,p,i)=>{const q=P[(i+1)%P.length];return s+p[0]*q[1]-q[0]*p[1]},0))/2;
const areaTriangle=(p,q,r)=>q.clone().sub(p).cross(r.clone().sub(p)).length()/2/UM**2;
const actualArea=(g,first,count)=>{const P=g.attributes.position;let out=0;
 for(let i=first;i<first+count;i++){const p=new T.Vector3().fromBufferAttribute(P,i*3),q=new T.Vector3().fromBufferAttribute(P,i*3+1),r=new T.Vector3().fromBufferAttribute(P,i*3+2);out+=areaTriangle(p,q,r);}return out;};
const centroid=(mesh,i)=>{const p=mesh.geometry.attributes.position,c=new T.Vector3();for(let k=0;k<3;k++)c.add(new T.Vector3().fromBufferAttribute(p,i*3+k));return c.multiplyScalar(1/3);};
const fromDisplay=v=>displayToDiePlanUm([v.x/UM,v.z/UM]);
const dbKey=p=>p.map(x=>Math.round(x*1000)).join(',');
const sourceVertex=(p,i)=>dbKey(fromDisplay(new T.Vector3().fromBufferAttribute(p,i)));
const ray=(group,point,{side='top',nearClip=0,originHeightUm=500}={})=>{
 const [x,z]=dieToDisplayPlanUm(point),sign=side==='top'?1:-1,y=sign*originHeightUm*UM;
 group.updateWorldMatrix(true,true);
 const origin=group.localToWorld(new T.Vector3(x*UM,y,z*UM)),target=group.localToWorld(new T.Vector3(x*UM,0,z*UM));
 return new T.Raycaster(origin,target.sub(origin).normalize(),nearClip,1);
};
const unknown=p=>{for(const k of ['actualRegisteredPose','actualEndpointDeltaZUm','actualMetalHeightUm','conductiveEdge'])assert.equal(p[k],null,k);
 assert.equal(p.bondCreated,false);assert.equal(p.operationQualified,false);assert.equal(p.measuredElectricalContinuity,false);assert.equal(p.seatQualified,false);};

test('exact pinned upstream MIT GDS, original historical artwork and complete additive source record identity',()=>{
 const compressed=read('docs/equipment-development/08-02-source/masmanidis-reticle-2017.gds.gz');
 assert.equal(compressed.length,2203676);assert.equal(hash(compressed),D.source.archive.sha256);
 assert.equal(hash(Buffer.concat([Buffer.from('blob '+compressed.length+'\0'),compressed]),'sha1'),D.source.archive.gitBlob);
 const raw=gunzipSync(compressed);
 assert.equal(raw.length,5861376);assert.equal(hash(raw),D.source.sha256);
 assert.equal(hash(Buffer.concat([Buffer.from('blob '+raw.length+'\0'),raw]),'sha1'),D.source.gitBlob);
 assert.equal(hash(read('docs/equipment-development/08-02-source/MASMANIDIS-LICENSE.txt')),'992965c9726422b130d7a58e7894dcfaef5f7e2aafc5141fc5512c6c3c64ee41');
 const license=read('docs/equipment-development/08-02-source/MASMANIDIS-LICENSE.txt').toString('utf8');
 assert.ok(read('public/simulations/foundry/cleanroom-64d-die-artwork.js').toString('utf8').includes('/* Original source copyright and permission notice:\n'+license+'*/'),'Exact complete source MIT notice must accompany distributed sidecar');
 assert.equal(hash(read('public/simulations/foundry/cleanroom-64d-artwork.js')),D.source.historicalArtworkSha256);
 assert.equal(D.source.sha256,source64D.reticleSha256);assert.equal(D.source.commit,source64D.upstreamCommit);
 assert.deepEqual(D.outline.recordIds,[32517,32518,32519,32938,32939]);
 assert.deepEqual(source64D.outlineRecordIds,[32519,32939,32938]); // frozen historical model
 assert.equal(A.outlineUm.length,22);assert.equal(D.outline.polygonUm.length,23);
 near(area(A.outlineUm),D.outline.historicalAreaUm2,1e-7);near(area(D.outline.polygonUm),D.outline.areaUm2,1e-7);
 near(D.outline.areaUm2-D.outline.historicalAreaUm2,400,1e-7);
 assert.deepEqual(D.outline.boundsUm,[-336.817,-5855.687,376.818,1133.6]);
 const [left,right]=D.outline.rawComponents;assert.equal(left.recordId,32517);assert.equal(right.recordId,32518);assert.equal(left.areaUm2,200);assert.equal(right.areaUm2,200);
 const neuralIds=D.channels.flatMap(c=>c.metalFragmentRecordIds),markIds=D.unassignedMarks.map(r=>r.recordId),windows=D.channels.flatMap(c=>[c.siteOpeningRecordId,c.bondOpeningRecordId]);
 assert.equal(neuralIds.length,579);assert.equal(new Set(neuralIds).size,579);assert.deepEqual(markIds,Array.from({length:31},(_,i)=>32520+i));
 assert.equal(new Set([...neuralIds,...markIds]).size,610);assert.equal(new Set(windows).size,128);
 for(const c of D.channels){const i=c.channel-1,m=channelMapping64D(c.channel);assert.equal(c.siteOpeningRecordId,m.siteRecord);assert.equal(c.bondOpeningRecordId,m.bondRecord);
  near(c.metalAreaTwiceDbu2/2e6,area(A.metalPolysUm[i]),1e-6);near(c.bondOpeningAreaTwiceDbu2/2e6,area(A.bondOpeningPolysUm[i]),1e-7);}
 assert.ok(D.unassignedMarks.every(m=>m.channel===null));assert.equal(D.coverage.unassignedMarksHaveNoSignalAssignment,true);assert.match(D.sourceMarkText,/Ucla.*NeuroNex.*64D short.*twice/);
 near(D.unassignedMarks.reduce((s,r)=>s+r.areaUm2,0),7351.142145,1e-8);
 assert.deepEqual(D.publishedNominal.metalStackUm,{Au:.1,TiBottom:.01,TiTop:.01,total:.12});
 assert.equal(D.publishedNominal.siliconDeviceLayerUm,21);assert.equal(D.actualFabricatedDie,null);
 assert.equal(D.actualInsulationGeometry,null);assert.ok(Object.isFrozen(D.channels[0].metalFragmentRecordIds));
 unknown(sourceDryDie64D);
});

test('native metric complete-source silicon geometry includes both real shoulder triangles and nominal 21 µm layer only',()=>{
 const h=createNominal64DDieMesh(T);try{
  assert.deepEqual(h.group.scale.toArray(),[1,1,1]);const body=h.body,g=body.geometry,b=g.boundingBox;
  near(b.max.x/UM,1133.6,.001);near(b.min.x/UM,-5855.687,.001);
  near(b.min.z/UM,-376.818,.001);near(b.max.z/UM,336.817,.001);near(b.min.y/UM,-21,.00001);near(b.max.y/UM,0,.00001);
  assert.equal(body.userData.actualFabricatedThicknessUm,null);assert.deepEqual(body.userData.sourceRecordIds,D.outline.recordIds);
  const p=g.attributes.position,actualTop=new Set();for(let i=0;i<p.count;i++)if(Math.abs(p.getY(i))<1e-10)actualTop.add(sourceVertex(p,i));
  for(const q of D.outline.polygonUm)assert.ok(actualTop.has(dbKey(q)),'Missing exact source perimeter corner '+q);
  let topArea=0;for(let i=0;i<p.count;i+=3){const v=Array.from({length:3},(_,k)=>new T.Vector3().fromBufferAttribute(p,i+k));if(v.every(q=>Math.abs(q.y)<1e-10))topArea+=areaTriangle(...v);}
  near(topArea,D.outline.areaUm2,.3);
  // Former shoulder omissions: points strictly inside each source triangle,
  // outside the historical three-record perimeter.
  for(const q of [[-31,-2358],[71,-2358]]){
   const hit=ray(h.group,q).intersectObject(body,false);assert.ok(hit.length,'Actual shoulder geometry absent');near(hit[0].point.y,0,1e-10);
  }
 }finally{h.dispose();}
});

test('all actual source neural and unassigned mark vertices/triangles preserve polygon areas and mask-void area',()=>{
 const h=createNominal64DDieMesh(T);try{
  for(const role of ['routes','marks']){
   const mesh=h.mesh(role),data=mesh.userData,positions=mesh.geometry.attributes.position,normals=mesh.geometry.attributes.normal;
   assert.equal(data.sourcePlane,true);assert.equal(data.actualMetalHeightUm,null);assert.equal(data.nominalStackUm,.12);
   assert.equal(data.recordRanges.length,role==='routes'?64:31);
   for(const r of data.recordRanges){
    const expected=role==='routes'?area(A.metalPolysUm[r.channel-1]):D.unassignedMarks.find(x=>x.recordId===r.sourceRecordIds[0]).areaUm2;
    near(r.areaUm2,expected,1e-6);const actual=actualArea(mesh.geometry,r.first,r.count);
    near(actual,expected,Math.max(.004,expected*3e-6));
    const authored=role==='routes'?A.metalPolysUm[r.channel-1]:D.unassignedMarks.find(x=>x.recordId===r.sourceRecordIds[0]).polygonUm,keys=new Set(authored.map(dbKey));
    for(let i=r.first*3;i<(r.first+r.count)*3;i++){assert.equal(positions.getY(i),0);near(normals.getY(i),1,1e-6);assert.ok(keys.has(sourceVertex(positions,i)),'Invented/non-source triangle vertex');}
   }
  }
  const mask=h.mesh('mask'),expected=D.outline.areaUm2-A.bondOpeningPolysUm.reduce((s,p)=>s+area(p),0)-6400;
  near(mask.userData.areaUm2,expected,1e-6);near(actualArea(mask.geometry,0,mask.geometry.attributes.position.count/3),expected,.4);
  assert.equal(mask.userData.openingCount,128);assert.equal(mask.userData.actualInsulationGeometry,null);
  const windows=A.sitesUm.map(([x,z])=>[[x-5,z-5],[x+5,z-5],[x+5,z+5],[x-5,z+5]]).concat(A.bondOpeningPolysUm),expectedKeys=new Set(D.outline.polygonUm.concat(...windows).map(dbKey));
  const actualKeys=new Set(),mp=mask.geometry.attributes.position;for(let i=0;i<mp.count;i++){const k=sourceVertex(mp,i);assert.ok(expectedKeys.has(k),'Invented source mask triangle vertex');actualKeys.add(k);}
  for(const ring of windows)for(const p of ring)assert.ok(actualKeys.has(dbKey(p)),'Missing exact source opening corner');
 }finally{h.dispose();}
});

test('all 128 actual source opening rays on both distinct author connector faces under translated/rotated host',()=>{
 const h=createNominal64DDieMesh(T),host=new T.Group();host.position.set(.117,.521,-.334);host.rotation.set(.31,1.1,-.27);host.add(h.group);
 try{
  for(const face of ['top','bottom'])for(let ch=1;ch<=64;ch++){
   const m=channelMapping64D(ch,face);
   for(const [point,kind,id] of [[m.siteUm,'site',m.siteRecord],[m.bondUm,'bond',m.bondRecord]]){
    const hit=h.pickRay(ray(h.group,point),face);assert.ok(hit,face+' '+ch+' '+kind);
    assert.equal(hit.channel,ch);assert.equal(hit.face,face);assert.equal(hit.selectedOpening,kind);assert.equal(hit.sourceOpeningRecordId,id);
    assert.equal(hit.authorConnectorChannel,m.connectorPin);assert.equal(hit.intanAcquisitionZero,m.amplifierZero);assert.equal(hit.manufacturerPin,null);
    assert.deepEqual(hit.sourceRecordIds,D.channels[ch-1].metalFragmentRecordIds);
    near(hit.reticlePlanUm[0],point[0],.00001);near(hit.reticlePlanUm[1],point[1],.00001);unknown(hit);
    const old=nominal64DPlanPair(ch,face);assert.equal(old.channel,ch);assert.equal(old.operationQualified,false);assert.equal(old.actualEndpointDeltaZUm,null);
   }
  }
 }finally{h.dispose();}
 assert.equal(h.group.parent,null);
});

test('actual nominal mask closes hidden neural route/mark rays; explicit source-plane visibility reveals exact channel or unassigned mark',()=>{
 const h=createNominal64DDieMesh(T);try{
  const routes=h.mesh('routes'),marks=h.mesh('marks'),points=[];
  h.setMaskVisible(false);
  for(const r of routes.userData.recordRanges){
   let pt=null;
   for(let t=r.first;t<r.first+r.count;t++){const p=fromDisplay(centroid(routes,t)),hit=h.pickRay(ray(h.group,p));if(hit?.channel===r.channel&&hit.selectedOpening===null){pt=p;break;}}
   assert.ok(pt,'No source trace-interior ray channel '+r.channel);points.push(pt);
  }
  const markPoints=marks.userData.recordRanges.map(r=>{const point=fromDisplay(centroid(marks,r.first)),hit=h.pickRay(ray(h.group,point));
   assert.ok(hit,'No source mark ray '+r.sourceRecordIds[0]);assert.equal(hit.channel,null);assert.deepEqual(hit.sourceRecordIds,r.sourceRecordIds);unknown(hit);return point;});
  h.setMaskVisible(true);for(const p of points.concat(markPoints))assert.equal(h.pickRay(ray(h.group,p)),null,'Nominal mask failed to hide covered source artwork');
  h.setMaskVisible(false);for(const p of points)assert.ok(h.pickRay(ray(h.group,p)));
  h.setMetalVisible(false);assert.equal(h.pickRay(ray(h.group,A.sitesUm[0])),null);h.setMetalVisible(true);
  assert.equal(h.setMetalVisible(0),false);assert.equal(h.setMaskVisible(null),false);
 }finally{h.dispose();}
});

test('opposite-side/inside/near-clipped source rays cannot bypass actual silicon or mask; material/layer visibility honored',()=>{
 const h=createNominal64DDieMesh(T);try{
  const p=A.sitesUm[0];assert.ok(h.pickRay(ray(h.group,p)));
  assert.equal(h.pickRay(ray(h.group,p,{side:'bottom'})),null);
  const xz=dieToDisplayPlanUm(p);const inside=new T.Raycaster(new T.Vector3(xz[0]*UM,-10*UM,xz[1]*UM),new T.Vector3(0,1,0),0,1);
  assert.equal(h.pickRay(inside),null);
  assert.equal(h.pickRay(ray(h.group,p,{nearClip:.0006})),null);
  const excluded=ray(h.group,p);excluded.layers.set(7);assert.equal(h.pickRay(excluded),null);
  const metal=h.mesh('routes');metal.material.visible=false;assert.equal(h.pickRay(ray(h.group,p)),null);metal.material.visible=true;
  h.group.visible=false;assert.equal(h.pickRay(ray(h.group,p)),null);h.group.visible=true;assert.ok(h.pickRay(ray(h.group,p)));
 }finally{h.dispose();}
});

test('source die owns/disposes each exact private resource once, failure-safe and leaves borrowed scene unchanged',()=>{
 const h=createNominal64DDieMesh(T),host=new T.Group(),external=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());host.add(h.group,external);
 const resources=new Set();h.group.traverse(o=>{if(o.geometry)resources.add(o.geometry);if(o.material)resources.add(o.material);});
 let externalDispose=0;external.geometry.addEventListener('dispose',()=>externalDispose++);
 const counts=new Map([...resources].map(o=>[o,0]));for(const o of resources)o.addEventListener('dispose',()=>counts.set(o,counts.get(o)+1));
 h.mesh('marks').geometry.addEventListener('dispose',()=>{throw Error('injected cleanup failure')});
 assert.throws(()=>h.dispose(),/cleanup failed/);h.dispose();
 assert.ok([...counts.values()].every(n=>n===1));assert.equal(externalDispose,0);assert.deepEqual(host.children,[external]);
 assert.equal(h.group.children.length,0);assert.equal(h.mesh('routes'),null);assert.equal(h.setMaskVisible(true),false);assert.equal(h.pickRay(ray(h.group,A.sitesUm[0])),null);
});

test('injected source die construction failure retires all privately allocated resources, including partially initialized plane',()=>{
 const resources=[];
 class TrackedMaterial extends T.MeshStandardMaterial{constructor(...a){super(...a);resources.push(this);}}
 class TrackedExtrude extends T.ExtrudeGeometry{constructor(...a){super(...a);resources.push(this);}}
 class FailingPlane extends T.BufferGeometry{constructor(...a){super(...a);resources.push(this);}setAttribute(){throw Error('controlled source plane initialization failure');}}
 const counts=[];
 for(const C of [TrackedMaterial,TrackedExtrude,FailingPlane]){
  const dispose=C.prototype.dispose;
  C.prototype.dispose=function(){counts.push(this);return dispose.call(this);};
 }
 assert.throws(()=>createNominal64DDieMesh({...T,MeshStandardMaterial:TrackedMaterial,ExtrudeGeometry:TrackedExtrude,BufferGeometry:FailingPlane}),/controlled source plane initialization failure/);
 assert.equal(resources.length,5);assert.equal(counts.length,5);assert.equal(new Set(counts).size,5);
});

test('shared nominal die source modules survive published hashed closure, no standalone/path fallback or route activation',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'64d-source-die-runtime-'));t.after(()=>rm(dir,{recursive:true,force:true}));
 await writeFile(join(dir,'package.json'),'{"type":"module"}');const paths=getStaticPaths();
 for(const name of ['cleanroom-64d-artwork','cleanroom-64d-pcb-artwork','cleanroom-64d-pcb-plan','cleanroom-64d-die-artwork','cleanroom-64d-die-mesh']){
  const p=paths.find(x=>x.params.name===name);assert.ok(p);assert.equal(p.params.revision,revision);const r=GET(p);assert.equal(r.status,200);
  const source=await r.text();assert.equal(source,modules.get(name));const raw=read('public/simulations/foundry/'+name+'.js').toString('utf8');
  assert.equal(source,name==='cleanroom-64d-artwork'?licensed64DArtwork(raw,masmanidisNotice()):raw);
  if(name==='cleanroom-64d-die-artwork')assert.ok(source.includes(read('docs/equipment-development/08-02-source/MASMANIDIS-LICENSE.txt').toString('utf8')),'Published versioned source retains original full MIT notice');
  assert.doesNotMatch(source,/['"]\/simulations\/foundry\/|['"]\.\.\/\.\.\/equipment-prototypes/);await writeFile(join(dir,name+'.js'),source);
 }
 const u=pathToFileURL(dir).href+'/',a=await import(u+'cleanroom-64d-die-artwork.js'),mesh=await import(u+'cleanroom-64d-die-mesh.js');
 assert.deepEqual(a.sourceDie64D,D);const h=mesh.createNominal64DDieMesh(T);
 try{assert.equal(h.pickRay(ray(h.group,A.sitesUm[0])).channel,1);unknown(h.scope);}finally{h.dispose();}
 assert.equal(GET({params:{name:'cleanroom-64d-die-mesh',revision:'stale'}}).status,404);
});
