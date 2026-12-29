import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {getStaticPaths,GET} from '../src/pages/simulations/foundry/runtime/[revision]/[name].js.js';
import {modules,probeRuntime,revision} from '../src/lib/crystal-palace/foundry/probe-publication.mjs';
import {licensed64DArtwork,masmanidisNotice} from '../src/lib/crystal-palace/foundry/masmanidis-publication.mjs';
import * as T from '../public/vendor/three/three.module.js';
import {artwork64D,channelMapping64D,source64D} from '../public/simulations/foundry/cleanroom-64d-artwork.js';
import {pcb64D} from '../public/equipment-prototypes/08-02/current/pcb64d-gerber-data.mjs';
import {sourceDry64D,dieToPcbPlanUm,pcbToDiePlanUm,dieToDisplayPlanUm,displayToDiePlanUm,pcbToDisplayPlanUm,displayToPcbPlanUm,nominal64DPlanPair,inspectNominal64DPlanPair} from '../public/simulations/foundry/cleanroom-64d-pcb-plan.js';
import {createNominal64DBoardMesh} from '../public/simulations/foundry/cleanroom-64d-pcb-mesh.js';
import {pcb64D as commonPcb64D} from '../public/simulations/foundry/cleanroom-64d-pcb-artwork.js';
const um=1e-6;
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b} (tolerance ${tol})`);
const eachNear=(a,b,tol)=>{assert.equal(a.length,b.length);a.forEach((x,i)=>near(x,b[i],tol));};
const channelFor=p=>p.side==='L'?p.row:65-p.row;
const read=(path)=>readFileSync(new URL('../'+path,import.meta.url));
const gitHash=b=>createHash('sha1').update(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b])).digest('hex');
const sha256=b=>createHash('sha256').update(b).digest('hex');
function worldRay(group,pointUm,layer='top'){
 const [x,z]=pcbToDisplayPlanUm(pointUm),side=layer==='top'?1:-1;
 group.updateWorldMatrix(true,false);
 const start=group.localToWorld(new T.Vector3(x*um,side*.005,z*um));
 const direction=new T.Vector3(0,-side,0).transformDirection(group.matrixWorld);
 return new T.Raycaster(start,direction,0,.02);
}
function against(handle,layer,role,pointUm){const mesh=handle.mesh(layer,role);assert.ok(mesh);return worldRay(handle.group,pointUm,layer).intersectObject(mesh,false);}

test('exact main reticle and production Three sources, immutable reviewed local Gerber dependency',()=>{
 assert.equal(gitHash(read('public/simulations/foundry/cleanroom-64d-artwork.js')),'56c1fee402681f17a8da43d0af1e07c05e6945c9');
 assert.equal(gitHash(read('public/vendor/three/three.module.js')),'08dd84044224ad57e10b3edbe7dcaf3a99c89341');
 assert.equal(gitHash(read('public/vendor/three/three.core.js')),'7116812350e046ca1bdbcd4cfc1db831446980ca');
 assert.strictEqual(pcb64D,commonPcb64D); // one common immutable source, not copied data
 assert.equal(sourceDry64D.sourceCommit,source64D.upstreamCommit);
 assert.equal(sourceDry64D.pcbSha256,pcb64D.source.pcbSha256);
 assert.ok(Object.isFrozen(sourceDry64D.coverage)&&Object.isFrozen(pcb64D.landings[0]));
 assert.equal(sourceDry64D.coverage.complete,false);
 assert.equal(sourceDry64D.coverage.sourceArtworkComplete,true);assert.match(sourceDry64D.scope,/not a complete manufactured PCB/);
 assert.ok(sourceDry64D.coverage.omits.includes('via plating'));
 assert.equal(sourceDry64D.nominalFr4ThicknessUm,460);
 for(const key of ['actualRegisteredPose','actualEndpointDeltaZUm','actualBoardThicknessUm','copperFinishHeightUm','adhesiveThicknessUm','solderMaskThicknessUm','conductiveEdge'])assert.equal(sourceDry64D[key],null);
 for(const key of ['operationQualified','boardOpeningVerified','measuredElectricalContinuity','bondCreated','seatQualified'])assert.equal(sourceDry64D[key],false);
});

test('rigid, reversible plan transform and all 128 physical landing/author face identities',()=>{
 eachNear(sourceDry64D.dieToBoardTranslationUm,[-20.0005,2325.3435]);
 for(const p of [...artwork64D.outlineUm,...artwork64D.bondPadCentersUm]){
  eachNear(pcbToDiePlanUm(dieToPcbPlanUm(p)),p);
  eachNear(displayToDiePlanUm(dieToDisplayPlanUm(p)),p);
 }
 for(const p of [...pcb64D.outlineUm,...pcb64D.landings.map(l=>l.centerUm)]){
  eachNear(displayToPcbPlanUm(pcbToDisplayPlanUm(p)),p);
  eachNear(pcbToDisplayPlanUm(p),[p[1]-2325.3435,-p[0]-20.0005]);
 }
 const unique=new Set();
 for(const landing of pcb64D.landings){const channel=channelFor(landing);unique.add(landing.id);
  const a=nominal64DPlanPair(channel,'top'),b=nominal64DPlanPair(channel,'bottom');
  for(const p of [a,b]){
   const map=channelMapping64D(channel,p.face);
   assert.equal(p.physicalLandingId,landing.id);assert.equal(p.sourceRegion,landing.traceSourceRegion);
   assert.equal(p.authorConnectorChannel,map.connectorPin);assert.equal(p.intanAcquisitionZero,map.amplifierZero);assert.equal(p.manufacturerPin,null);
   assert.deepEqual(p.dieReticleUm,artwork64D.bondPadCentersUm[channel-1]);assert.deepEqual(p.boardPcbUm,landing.centerUm);
   near(Math.abs(p.planVectorUm[1]),344.7525);assert.ok(Math.abs(p.planVectorUm[0])<=.06200001);
   near(p.planMidpointUm[0],(p.dieDisplayUm[0]+p.boardDisplayUm[0])/2);near(p.planMidpointUm[1],(p.dieDisplayUm[1]+p.boardDisplayUm[1])/2);
   near(Math.cos(p.inferredPlanYawRad)*p.planVectorUm[0]+Math.sin(p.inferredPlanYawRad)*p.planVectorUm[1],p.planSpanUm);
   near(-Math.sin(p.inferredPlanYawRad)*p.planVectorUm[0]+Math.cos(p.inferredPlanYawRad)*p.planVectorUm[1],0);
   for(const key of ['operationQualified','measuredElectricalContinuity','bondCreated','seatQualified','boardOpeningVerified'])assert.equal(p[key],false);
   assert.equal(p.conductiveEdge,null);assert.equal(p.actualEndpointDeltaZUm,null);assert.equal(p.actualRegisteredPose,null);
  }
  assert.deepEqual(a.boardDisplayUm,b.boardDisplayUm);assert.deepEqual(a.dieDisplayUm,b.dieDisplayUm);
  assert.equal(a.authorConnectorChannel,65-channel);assert.equal(b.authorConnectorChannel,channel);
 }
 assert.equal(unique.size,64);
 assert.equal(nominal64DPlanPair(0),null);assert.equal(nominal64DPlanPair(65),null);assert.equal(nominal64DPlanPair(1,'front'),null);
 for(const invalid of [[NaN,0],[1,2,3],null])assert.throws(()=>pcbToDisplayPlanUm(invalid));
});

test('actual metric mesh uses source outline, nominal FR4 and all 65 source drill holes, not fabricated plating/height',()=>{
 const h=createNominal64DBoardMesh(T,{maskGuide:false});try{
  h.group.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(h.substrate),size=box.getSize(new T.Vector3());
  eachNear(size.toArray(),[.020000002,.00046,.0093804],2e-9);
  near(box.max.y,0,1e-10);near(box.min.y,-.00046,1e-10);
  assert.equal(h.group.children.length,12);assert.equal(h.substrate.userData.drillCount,65);assert.equal(h.substrate.userData.platingMeasured,false);
  const holes=[...pcb64D.landings.map(p=>({center:p.drillCenterUm,diameter:pcb64D.viaAperture.drillDiameterUm})),{center:pcb64D.otherDrill.centerUm,diameter:pcb64D.otherDrill.diameterUm}];
  for(const p of holes)for(const layer of ['top','bottom']){
   assert.equal(worldRay(h.group,p.center,layer).intersectObject(h.substrate,false).length,0,'source drill must be open through substrate');
   // Check both sides of a nominal aperture, well away from tessellation error.
   assert.ok(worldRay(h.group,[p.center[0]+p.diameter*.6,p.center[1]],layer).intersectObject(h.substrate,false).length,'substrate must remain near drilled void');
  }
  assert.equal(h.group.getObjectByName('D18 common opening · source boundary guide'),undefined);
  assert.ok(h.group.children.every(m=>!m.name.match(/wire loop|bonded|encapsulation|accepted/i)));
  assert.equal(h.pick({object:h.substrate,faceIndex:0}),null);
 }finally{h.dispose();}
});

test('actual ray hits all 64 source D17, D11 and D12 geometries in both author faces, under a rotated host',()=>{
 const root=new T.Group();root.position.set(.42,.28,-.19);root.rotation.y=.84;
 const h=createNominal64DBoardMesh(T);root.add(h.group);root.updateMatrixWorld(true);
 try{
  const roles=[['top','D17 intended landing','centerUm'],['top','D11 connector land','connectorCenterUm'],['bottom','D11 connector land','connectorCenterUm'],['top','D12 via land','viaCenterUm'],['bottom','D12 via land','viaCenterUm']];
  for(const landing of pcb64D.landings){const chan=channelFor(landing);
   for(const [layer,role,center] of roles){const p=[...landing[center]];if(role==='D12 via land')p[0]+=120;
    const hits=against(h,layer,role,p);assert.ok(hits.length,`${landing.id} ${layer} ${role}`);
    for(const face of ['top','bottom']){const r=h.pick(hits[0],face);assert.ok(r);assert.equal(r.channel,chan);assert.equal(r.physicalLandingId,landing.id);assert.equal(r.selectedLayer,layer);assert.equal(r.selectedSourceRole,role);assert.equal(r.authorConnectorChannel,face==='top'?65-chan:chan);assert.equal(r.actualEndpointDeltaZUm,null);assert.equal(r.bondCreated,false);}
   }
   for(const layer of ['top','bottom'])assert.equal(against(h,layer,'D12 via land',landing.drillCenterUm).length,0,'via land hole must not cover drilled void');
  }
  assert.equal(h.pick({object:h.mesh('top','D17 intended landing'),faceIndex:1e9}),null);
  assert.equal(h.pick({object:h.mesh('top','D17 intended landing'),faceIndex:0},'other'),null);
  const guide=h.group.getObjectByName('D18 common opening · source boundary guide');assert.ok(guide);assert.equal(guide.userData.fullMaskRendered,true);assert.equal(guide.userData.actualMaskThicknessUm,null);
  assert.equal(h.pick({object:guide,faceIndex:0}),null);
 }finally{h.dispose();}
});

test('all actual trace triangle batches preserve source polygons and pick route identities; bottom unassigned copper regions do not invent neural routes',()=>{
 const h=createNominal64DBoardMesh(T);try{
  assert.equal(h.mesh('bottom','source routing polygon'),null);
  const m=h.mesh('top','source routing polygon'),p=m.geometry.attributes.position,n=p.count/3;
  const seen=new Set(),byId=new Map(pcb64D.landings.map(r=>[r.id,r]));
  for(let faceIndex=0;faceIndex<n;faceIndex++){
   const r=h.pick({object:m,faceIndex});assert.ok(r);seen.add(r.physicalLandingId);
   const vertices=byId.get(r.physicalLandingId).tracePolygonUm.map(pcbToDisplayPlanUm);
   for(let k=0;k<3;k++){const i=3*faceIndex+k,x=p.getX(i)/um,z=p.getZ(i)/um;
    assert.ok(vertices.some(v=>Math.hypot(v[0]-x,v[1]-z)<.002),`trace ${r.physicalLandingId} vertex differs from source`);near(p.getY(i),0,1e-10);}
  }
  assert.equal(seen.size,64);
  // Real rays at each route's first triangle centroid independently exercise
  // the raycaster's face index and the batch source-ID mapping.
  const raySeen=new Set();for(let i=0;i<n;i++){const r=h.pick({object:m,faceIndex:i});if(raySeen.has(r.physicalLandingId))continue;
   const xyz=[0,0,0];for(let j=0;j<3;j++){xyz[0]+=p.getX(i*3+j)/3;xyz[2]+=p.getZ(i*3+j)/3;}
   const source=displayToPcbPlanUm([xyz[0]/um,xyz[2]/um]);const hits=against(h,'top','source routing polygon',source);
   assert.ok(hits.some(x=>h.pick(x)?.physicalLandingId===r.physicalLandingId));raySeen.add(r.physicalLandingId);
  }
  assert.equal(raySeen.size,64);
  console.log('64 traced top routes:',n,'triangles; nine copper batches, one substrate, two nominal mask planes and optional guide.');
 }finally{h.dispose();}
});

test('one owned model, idempotent disposal, no mutation or disposal of external host or pinned source objects',()=>{
 const before=JSON.stringify(pcb64D),ownCalls=new Map();
 const host=new T.Group(),outsideGeometry=new T.BoxGeometry(1,1,1),outsideMaterial=new T.MeshBasicMaterial(),outside=new T.Mesh(outsideGeometry,outsideMaterial);host.add(outside);
 let outsideDisposed=0;outsideGeometry.addEventListener('dispose',()=>outsideDisposed++);outsideMaterial.addEventListener('dispose',()=>outsideDisposed++);
 const h=createNominal64DBoardMesh(T);host.add(h.group);
 h.group.traverse(o=>{for(const resource of [o.geometry,...[o.material].flat()].filter(Boolean)){if(ownCalls.has(resource))continue;ownCalls.set(resource,0);resource.addEventListener('dispose',()=>ownCalls.set(resource,ownCalls.get(resource)+1));}});
 assert.equal(h.group.children.length,13);h.dispose();h.dispose();
 assert.deepEqual(host.children,[outside]);assert.equal(h.group.children.length,0);
 assert.ok([...ownCalls.values()].every(n=>n===1));assert.equal(outsideDisposed,0);
 assert.equal(h.pick({object:h.substrate,faceIndex:0}),null);assert.equal(h.mesh('top','D17 intended landing'),null);
 assert.equal(JSON.stringify(pcb64D),before);outsideGeometry.dispose();outsideMaterial.dispose();
});

test('entire-model ray occlusion refuses far-side hidden D17 and hidden group; physical layer and author face remain distinct',()=>{
 const h=createNominal64DBoardMesh(T);try{
  for(const p of pcb64D.landings){const chan=channelFor(p);
   const top=h.pickRay(worldRay(h.group,p.centerUm,'top'),'bottom');
   assert.equal(top?.selectedSourceRole,'D17 intended landing');assert.equal(top.selectedLayer,'top');assert.equal(top.authorConnectorChannel,chan);
   // There is no D17 on the bottom. A ray from that side must not pick the top through the solid FR4.
   assert.equal(h.pickRay(worldRay(h.group,p.centerUm,'bottom'),'top'),null);
   for(const layer of ['top','bottom']){const land=h.pickRay(worldRay(h.group,p.connectorCenterUm,layer),'top');assert.equal(land?.selectedSourceRole,'D11 connector land');assert.equal(land.selectedLayer,layer);assert.equal(land.channel,chan);}
  }
  h.group.visible=false;assert.equal(h.pickRay(worldRay(h.group,pcb64D.landings[0].centerUm,'top')),null);
 }finally{h.dispose();}
});

test('actual D17 mesh extents for every source landing retain the 203.2 × 50.8 µm width and source centre',()=>{
 const h=createNominal64DBoardMesh(T);try{
  const m=h.mesh('top','D17 intended landing'),p=m.geometry.attributes.position,coords=new Map();
  for(let i=0;i<p.count;i++){
   const r=h.pick({object:m,faceIndex:Math.floor(i/3)}),v=displayToPcbPlanUm([p.getX(i)/um,p.getZ(i)/um]);
   if(!coords.has(r.physicalLandingId))coords.set(r.physicalLandingId,[]);coords.get(r.physicalLandingId).push(v);
  }
  assert.equal(coords.size,64);
  for(const a of pcb64D.landings){const v=coords.get(a.id),ext=[0,1].map(k=>[Math.min(...v.map(x=>x[k])),Math.max(...v.map(x=>x[k]))]);
   eachNear(ext.map(([lo,hi])=>hi-lo),[203.2,50.8],.002);
   eachNear(ext.map(([lo,hi])=>(lo+hi)/2),a.centerUm,.002);
  }
 }finally{h.dispose();}
});

test('failed mesh construction retires privately created substrate/material resources and does not affect source',()=>{
 const owned=[];class TrackingMaterial extends T.MeshStandardMaterial{constructor(...args){super(...args);owned.push(this);}}
 class TrackingExtrusion extends T.ExtrudeGeometry{constructor(...args){super(...args);owned.push(this);}}
 class FailShape extends T.ShapeGeometry{constructor(...args){throw Error('intentional first source shape failure');}}
 const fake={...T,MeshStandardMaterial:TrackingMaterial,ExtrudeGeometry:TrackingExtrusion,ShapeGeometry:FailShape};
 let count=0;for(const C of [TrackingMaterial,TrackingExtrusion])C.prototype.dispose=function(){count++;return Object.getPrototypeOf(C.prototype).dispose.call(this);};
 assert.throws(()=>createNominal64DBoardMesh(fake),/intentional first source shape failure/);assert.equal(owned.length,3);assert.equal(count,3);assert.ok(Object.isFrozen(pcb64D));
});

test('actual rotated FR4 exit face is not pickable from inside the substrate or from a near-clipped ray',()=>{
 const host=new T.Group();host.position.set(.22,.41,-.16);host.rotation.set(.39,.83,-.27);
 const h=createNominal64DBoardMesh(T);host.add(h.group);host.updateMatrixWorld(true);
 const p=pcb64D.landings[0],q=p.connectorCenterUm;
 const rayAt=(point,yUm,sign,nearM=0)=>{const [x,z]=pcbToDisplayPlanUm(point),o=h.group.localToWorld(new T.Vector3(x*um,yUm*um,z*um)),d=new T.Vector3(0,sign,0).transformDirection(h.group.matrixWorld);return new T.Raycaster(o,d,nearM,.02);};
 try{
  // Original actual reproduction: inside nominal FR4, looking upward at L01.
  assert.equal(h.pickRay(rayAt(p.centerUm,-200,1)),null);
  assert.equal(h.pickRay(rayAt(q,-200,-1)),null);
  assert.equal(h.pickRay(rayAt(p.centerUm,5000,-1))?.physicalLandingId,p.id);
  assert.equal(h.pickRay(rayAt(q,-5000,1))?.selectedLayer,'bottom');
  // Near clipping skips the nominal front face but not the exit copper.
  assert.equal(h.pickRay(rayAt(q,5000,-1,.0052)),null);
  assert.equal(h.pickRay(rayAt(q,-5000,1,.00474)),null);
  assert.ok(h.pickRay(rayAt(q,5000,-1,.0049))); // before entry stays valid
  // The through-drill void is genuinely open, not a solid-box approximation.
  assert.equal(h.pickRay(rayAt(p.drillCenterUm,-200,1)),null);
  const through=rayAt(p.drillCenterUm,-200,1).intersectObject(h.substrate,false);assert.equal(through.length,0);
 }finally{h.dispose();}
});

test('real mesh ray picking honors hidden shared material, individual face material and camera layers',()=>{
 const host=new T.Group();host.rotation.set(.26,.65,.13);host.position.set(.3,.25,-.2);
 const h=createNominal64DBoardMesh(T);host.add(h.group);host.updateMatrixWorld(true);
 const p=pcb64D.landings[0],other=pcb64D.landings[1],mesh=h.mesh('top','D17 intended landing');
 const shared=mesh.material,hidden=new T.MeshStandardMaterial({side:T.DoubleSide,visible:false});
 try{
  const ray=worldRay(h.group,p.centerUm,'top');const hits=ray.intersectObject(mesh,false);assert.ok(hits.length);
  shared.visible=false;assert.equal(h.pickRay(ray),null);assert.equal(h.pick(hits[0]),null);shared.visible=true;
  assert.equal(h.pickRay(ray)?.physicalLandingId,p.id);
  mesh.visible=false;assert.equal(h.pickRay(ray),null);mesh.visible=true;
  // Actual material group and face index from Three, not a mocked hit.
  // Source Gerber flash ordering is authoritative, not L01-first.
  // Hide the actual selected source rectangle's two rendered triangles.
  const start=Math.floor(hits[0].faceIndex/2)*6,count=mesh.geometry.attributes.position.count;
  mesh.material=[shared,hidden];mesh.geometry.clearGroups();
  if(start)mesh.geometry.addGroup(0,start,0);
  mesh.geometry.addGroup(start,6,1);
  if(start+6<count)mesh.geometry.addGroup(start+6,count-start-6,0);
  const grouped=ray.intersectObject(mesh,false);assert.ok(grouped.length&&grouped.every(x=>x.face.materialIndex===1));
  assert.equal(h.pickRay(ray),null);assert.equal(h.pick(grouped[0]),null);
  assert.equal(h.pickRay(worldRay(h.group,other.centerUm,'top'))?.physicalLandingId,other.id);
  mesh.material=shared;mesh.geometry.clearGroups();
  mesh.layers.set(3);assert.equal(h.pickRay(ray),null);
  ray.layers.set(3);assert.equal(h.pickRay(ray)?.physicalLandingId,p.id);
  mesh.layers.set(0);assert.equal(h.pickRay(ray),null);ray.layers.set(0);
  assert.equal(h.pickRay(ray)?.physicalLandingId,p.id);
 }finally{mesh.material=shared;mesh.geometry.clearGroups();hidden.dispose();h.dispose();}
});

test('throwing owned-resource disposal still clears every owned resource and leaves external siblings untouched',()=>{
 const host=new T.Group(),outside=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial());host.add(outside);
 const h=createNominal64DBoardMesh(T);host.add(h.group);
 const events=new Map();let external=0;outside.geometry.addEventListener('dispose',()=>external++);outside.material.addEventListener('dispose',()=>external++);
 h.group.traverse(o=>{for(const resource of [o.geometry,...[o.material].flat()].filter(Boolean)){if(events.has(resource))continue;events.set(resource,0);resource.addEventListener('dispose',()=>events.set(resource,events.get(resource)+1));}});
 const fault=new Error('intentional substrate disposal listener failure');h.substrate.geometry.addEventListener('dispose',()=>{throw fault;});
 assert.throws(()=>h.dispose(),e=>e instanceof AggregateError&&e.errors.length===1&&e.errors[0]===fault);
 assert.deepEqual(host.children,[outside]);assert.equal(h.group.children.length,0);assert.equal(external,0);
 assert.ok([...events.values()].every(n=>n===1));assert.equal(h.mesh('top','D17 intended landing'),null);assert.equal(h.pickRay(new T.Raycaster()),null);
 h.dispose();assert.ok([...events.values()].every(n=>n===1));outside.geometry.dispose();outside.material.dispose();
});

test('construction failure remains the original cause when private cleanup also throws; every other owned resource is retired',()=>{
 const attempts=[],original=new Error('original construction fault'),cleanup=new Error('nested owned resource dispose fault');
 let i=0;class TrackingMaterial extends T.MeshStandardMaterial{constructor(...args){super(...args);this.n=++i;}dispose(){attempts.push(this.n);super.dispose();if(this.n===1)throw cleanup;}}
 class TrackingExtrusion extends T.ExtrudeGeometry{constructor(...args){super(...args);this.n=++i;}dispose(){attempts.push(this.n);super.dispose();}}
 class FailShape extends T.ShapeGeometry{constructor(...args){throw original;}}
 const fake={...T,MeshStandardMaterial:TrackingMaterial,ExtrudeGeometry:TrackingExtrusion,ShapeGeometry:FailShape};
 assert.throws(()=>createNominal64DBoardMesh(fake),e=>e instanceof AggregateError&&e.cause===original&&e.errors[0]===original&&e.errors[1]===cleanup);
 assert.deepEqual(attempts,[1,2,3]);assert.ok(Object.isFrozen(pcb64D));
});

test('all public direct plan transforms reject sparse, inherited and invalid coordinates while accepting dense finite arrays',()=>{
 const inherited=new Array(2);const proto=Object.create(Array.prototype);proto[0]=10;proto[1]=20;Object.setPrototypeOf(inherited,proto);
 const invalid=[new Array(2),[1,,],[,2],inherited,[NaN,0],[1,Infinity],[undefined,1],[1,undefined],[],[1],[1,2,3],null,{0:1,1:2,length:2}];
 for(const f of [dieToPcbPlanUm,pcbToDiePlanUm,dieToDisplayPlanUm,displayToDiePlanUm,pcbToDisplayPlanUm,displayToPcbPlanUm]){
  for(const p of invalid)assert.throws(()=>f(p),TypeError);
  for(const p of [[0,0],[1,2],[-100.25,3.1],Object.freeze([0,-2])])assert.ok(f(p).every(Number.isFinite));
 }
 eachNear(pcbToDiePlanUm(dieToPcbPlanUm([1,2])),[1,2]);eachNear(displayToPcbPlanUm(pcbToDisplayPlanUm([1,2])),[1,2]);
});

test('complete selected source layer record counts/polarities, original old data and all source drill targets',()=>{
 const g=pcb64D.sourceGeometry;
 assert.strictEqual(pcb64D,commonPcb64D);
 assert.equal(g.drills.length,65);assert.equal(new Set(g.drills.map(d=>d.id)).size,65);
 const expected={'top_copper.gbr':{D17:64,D11:64,D12:64,D16:2},
  'bottom_copper.gbr':{D11:64,D12:64,D13:1,D14:1},
  'top_solder_mask.gbr':{D18:1,D11:64,D16:2},
  'bottom_solder_mask.gbr':{D11:64,D16:2}};
 for(const [name,l] of Object.entries(g.layers)){
  assert.deepEqual(l.flashes.reduce((a,f)=>(a[f.apertureId]=(a[f.apertureId]||0)+1,a),{}),expected[name]);
  assert.equal(new Set(l.flashes.map(f=>f.sourceFlashOrdinal)).size,l.flashes.length);
  assert.equal(new Set(l.regions.map(r=>r.sourceRegion)).size,l.regions.length);
  assert.equal(l.polarity,name.includes('solder_mask')?'negative openings':'positive copper artwork');
  for(const p of l.flashes)p.sourcePanelCenterMm.forEach((x,k)=>near((x-pcb64D.panelOriginMm[k])*1000,p.centerUm[k]));
 }
 assert.equal(g.layers['top_copper.gbr'].regions.length,64);
 assert.equal(g.layers['bottom_copper.gbr'].regions.length,2);
 assert.equal(g.layers['top_solder_mask.gbr'].openingOverlap,false);
 assert.equal(g.layers['bottom_solder_mask.gbr'].openingOverlap,false);
 for(const [layer,other] of [['top','D16'],['bottom','D14']]){
  const cuts=g.layers[layer+'_copper.gbr'].flashes.flatMap(f=>f.drillCutIds.map(id=>[f.apertureId,id]));
  assert.equal(cuts.length,65);
  assert.equal(cuts.filter(([a,id])=>a==='D12'&&id.startsWith('T01@')).length,64);
  assert.equal(cuts.filter(([a,id])=>a===other&&id.startsWith('T02@')).length,1);
 }
 for(const layer of ['top','bottom']){
  const d=g.layers[layer+'_solder_mask.gbr'];
  assert.equal(d.physicalMaskThicknessUm,null);assert.equal(d.viaTentingKnown,false);
  assert.equal(d.flashes.flatMap(f=>f.sourceDrillsWithinOpening).length,1);
 }
 const witnessed=inspectNominal64DPlanPair({serial:'dry-serial-reference',revision:7,channel:64,face:'bottom'});
 assert.deepEqual(witnessed.parent,{serial:'dry-serial-reference',revision:7});
 assert.equal(witnessed.parentIdentityVerified,false);assert.ok(Object.isFrozen(witnessed.parent));assert.equal(witnessed.operationQualified,false);
 assert.equal(witnessed.actualEndpointDeltaZUm,null);assert.equal(witnessed.conductiveEdge,null);
 for(const req of [{serial:'',revision:7,channel:1},{serial:'s',revision:NaN,channel:1},{serial:'s',revision:0,channel:0},{serial:'s',revision:0,channel:1,face:'side'}])assert.throws(()=>inspectNominal64DPlanPair(req));
});

test('actual mask planes have exact nominal negative apertures, all64 intended landing/trace picks and source-only hidden via inspection',()=>{
 const host=new T.Group();host.rotation.set(.26,.73,-.12);host.position.set(.22,.34,-.09);
 const h=createNominal64DBoardMesh(T);host.add(h.group);host.updateMatrixWorld(true);
 const maskArea=m=>{
  const a=m.geometry.attributes.position;let sum=0;
  for(let i=0;i<a.count;i+=3){
   const p=[a.getX(i),a.getZ(i)],q=[a.getX(i+1),a.getZ(i+1)],r=[a.getX(i+2),a.getZ(i+2)];
   sum+=Math.abs((q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]))/2/um**2;
  }return sum;
 };
 try{
  const boardArea=pcb64D.boardSizeUm[0]*pcb64D.boardSizeUm[1];
  for(const layer of ['top','bottom']){
   const m=h.mesh(layer,'nominal-mask-surface'),data=pcb64D.sourceGeometry.layers[layer+'_solder_mask.gbr'];
   assert.ok(m&&m.visible);assert.equal(m.userData.openingCount,data.flashes.length);assert.equal(m.userData.actualMaskThicknessUm,null);assert.equal(m.userData.viaTentingKnown,false);
   const holes=data.flashes.reduce((sum,f)=>{const [w,d]=pcb64D.sourceGeometry.apertures[f.apertureId].sizeUm;return sum+w*d;},0);
   near(maskArea(m),boardArea-holes,110); // Float32 metre-scale visualization, not nm metrology
   for(const f of data.flashes)assert.equal(worldRay(h.group,f.centerUm,layer).intersectObject(m,false).length,0,'negative source opening is not mask material');
  }
  for(const landing of pcb64D.landings){
   const c=channelFor(landing),sign=landing.side==='L'?-1:1;
   const exposed=[sign*750,landing.centerUm[1]],covered=[sign*940,landing.centerUm[1]];
   const top=worldRay(h.group,exposed,'top'),hidden=worldRay(h.group,covered,'top');
   assert.equal(h.pickRay(top)?.channel,c);assert.equal(h.pickRay(top)?.selectedSourceRole,'source routing polygon');
   assert.ok(against(h,'top','source routing polygon',covered).length);
   assert.ok(worldRay(h.group,covered,'top').intersectObject(h.mesh('top','nominal-mask-surface'),false).length);
   assert.equal(h.pickRay(hidden),null,'source mask covers route at same visual plane');
   const via=[landing.viaCenterUm[0]+120,landing.viaCenterUm[1]];
   for(const layer of ['top','bottom']){
    assert.equal(h.pickRay(worldRay(h.group,via,layer)),null,'D12 via nominally mask-covered; actual tenting unknown');
    assert.equal(h.setMaskVisible(layer,false),true);
    const picked=h.pickRay(worldRay(h.group,via,layer),layer);assert.equal(picked?.channel,c);assert.equal(picked.selectedSourceRole,'D12 via land');
    assert.equal(h.setMaskVisible(layer,true),true);
   }
  }
  assert.equal(h.setMaskVisible('side',false),false);
  assert.equal(h.setMaskVisible('top','false'),false);
 }finally{h.dispose();}
 assert.equal(h.setMaskVisible('top',false),false);
});

test('actual full backside broad copper records cannot be mistaken for top neural landings or fabricated shields; T02 cuts both copper faces',()=>{
 const h=createNominal64DBoardMesh(T);try{
  const first=pcb64D.landings[0];
  assert.equal(h.pickRay(worldRay(h.group,first.centerUm,'bottom')),null,'bottom mask covers broad copper');
  assert.equal(h.setMaskVisible('bottom',false),true);
  const under=h.pickRay(worldRay(h.group,first.centerUm,'bottom'));
  assert.equal(under?.kind,'source-dry-unassigned-copper');assert.equal(under.selectedLayer,'bottom');assert.equal(under.selectedAperture,'D14');assert.equal(under.channel,null);
  assert.equal(under.conductiveEdge,null);assert.equal(under.measuredElectricalContinuity,false);
  const T02=pcb64D.sourceGeometry.drills.find(x=>x.tool==='T02');
  for(const layer of ['top','bottom']){
   h.setMaskVisible(layer,false);
   assert.equal(worldRay(h.group,T02.centerUm,layer).intersectObject(h.substrate,false).length,0);
   assert.equal(against(h,layer,'other copper flashes · net unknown',T02.centerUm).length,0);
   assert.equal(h.pickRay(worldRay(h.group,T02.centerUm,layer)),null,'no inferred plated barrel or wire');
   const q=[T02.centerUm[0]+150,T02.centerUm[1]],other=h.pickRay(worldRay(h.group,q,layer));
   assert.equal(other?.kind,'source-dry-unassigned-copper');assert.equal(other.selectedAperture,layer==='top'?'D16':'D14');
   assert.ok(other.selectedDrillCutIds.includes(T02.id));assert.equal(other.channel,null);
  }
  const b=h.mesh('bottom','other copper regions · net unknown'),v=b.geometry.attributes.position;
  const seen=new Set();
  for(let i=0;i<v.count;i+=3){
   const rec=h.pick({object:b,faceIndex:i/3});
   assert.equal(rec.kind,'source-dry-unassigned-copper');assert.equal(rec.channel,null);seen.add(rec.selectedSourceRegion);
   const poly=pcb64D.sourceGeometry.layers['bottom_copper.gbr'].regions.find(x=>x.sourceRegion===rec.selectedSourceRegion).polygonUm.map(pcbToDisplayPlanUm);
   for(let j=0;j<3;j++)assert.ok(poly.some(([x,z])=>Math.hypot(x-v.getX(i+j)/um,z-v.getZ(i+j)/um)<.002));
  }
  assert.equal(seen.size,2);
 }finally{h.dispose();}
});


test('new common 64D source-only modules survive the exact hashed Foundry publication closure without public-path fallback',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'64d-source-runtime-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 await writeFile(join(dir,'package.json'),'{"type":"module"}');
 const names=['cleanroom-64d-artwork','cleanroom-64d-pcb-artwork','cleanroom-64d-pcb-plan','cleanroom-64d-pcb-mesh'];
 assert.ok(probeRuntime.endsWith('/'+revision+'/'));
 const paths=getStaticPaths();
 for(const name of names){
  const p=paths.find(x=>x.params.name===name);assert.ok(p);assert.equal(p.params.revision,revision);
  const r=GET(p);assert.equal(r.status,200);const source=await r.text();
  assert.equal(source,modules.get(name));const raw=read('public/simulations/foundry/'+name+'.js').toString('utf8');
  assert.equal(source,name==='cleanroom-64d-artwork'?licensed64DArtwork(raw,masmanidisNotice()):raw);
  assert.doesNotMatch(source,/['"]\/simulations\/foundry\/|['"]\.\.\/\.\.\/equipment-prototypes/);
  await writeFile(join(dir,name+'.js'),source);
 }
 const u=pathToFileURL(dir).href+'/',a=await import(u+'cleanroom-64d-pcb-artwork.js'),plan=await import(u+'cleanroom-64d-pcb-plan.js'),mesh=await import(u+'cleanroom-64d-pcb-mesh.js');
 assert.deepEqual(a.pcb64D,pcb64D);
 for(const face of ['top','bottom'])for(let channel=1;channel<=64;channel++)assert.deepEqual(plan.nominal64DPlanPair(channel,face),nominal64DPlanPair(channel,face));
 const h=mesh.createNominal64DBoardMesh(T);try{
  assert.equal(h.scope.operationQualified,false);assert.equal(h.pickRay(worldRay(h.group,pcb64D.landings[0].centerUm,'top'))?.physicalLandingId,'PCB-L01');
 }finally{h.dispose();}
 assert.equal(GET({params:{name:'cleanroom-64d-pcb-plan',revision:'stale'}}).status,404);
});

test('every rendered copper flash outer extent and negative mask ring vertex use exact selected Gerber source records',()=>{
 const h=createNominal64DBoardMesh(T);try{
  const all=pcb64D.sourceGeometry,seen=new Map();
  const rectangle=(f)=>{const [w,d]=all.apertures[f.apertureId].sizeUm,[x,y]=f.centerUm;return [[x-w/2,y-d/2],[x+w/2,y-d/2],[x+w/2,y+d/2],[x-w/2,y+d/2]];};
  for(const layer of ['top','bottom']){
   const file=layer+'_copper.gbr',data=all.layers[file];
   for(const role of ['D17 intended landing','D11 connector land','D12 via land','other copper flashes · net unknown']){
    const mesh=h.mesh(layer,role);if(!mesh)continue;const p=mesh.geometry.attributes.position;
    for(let i=0;i<p.count;i++){
     const rec=h.pick({object:mesh,faceIndex:Math.floor(i/3)});assert.ok(rec);
     const k=file+'/'+rec.selectedSourceFlashOrdinal;
     if(!seen.has(k))seen.set(k,[]);
     const point=displayToPcbPlanUm([p.getX(i)/um,p.getZ(i)/um]);
     seen.get(k).push(point);near(p.getY(i),layer==='top'?0:-.00046,1e-10);
    }
   }
   for(const f of data.flashes){
    const v=seen.get(file+'/'+f.sourceFlashOrdinal);assert.ok(v);
    const ext=[0,1].map(k=>[Math.min(...v.map(x=>x[k])),Math.max(...v.map(x=>x[k]))]);
    eachNear(ext.map(([lo,hi])=>hi-lo),all.apertures[f.apertureId].sizeUm,.003);
    eachNear(ext.map(([lo,hi])=>(lo+hi)/2),f.centerUm,.003);
   }
   const maskFile=layer+'_solder_mask.gbr',mask=h.mesh(layer,'nominal-mask-surface'),p=mask.geometry.attributes.position;
   const vertices=[...pcb64D.outlineUm,...all.layers[maskFile].flashes.flatMap(rectangle)];
   for(let i=0;i<p.count;i++){
    const v=displayToPcbPlanUm([p.getX(i)/um,p.getZ(i)/um]);
    assert.ok(vertices.some(q=>Math.hypot(q[0]-v[0],q[1]-v[1])<.003),'mask vertex not a source outline/opening vertex');
    near(p.getY(i),layer==='top'?0:-.00046,1e-10);
   }
  }
  assert.equal(seen.size,324); // all selected top and bottom copper flashes
 }finally{h.dispose();}
});
