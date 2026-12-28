import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {createEquipmentTargets} from '../src/lib/crystal-palace/equipment-targets.js';
import {parsePinnedPalaceSourceRoot,observePinnedOriginal08_01Bound,observePinnedPalaceSourceRoot,createObservedPalaceSourceLoader,observePalaceGltfOriginal08_01Bound,observePalaceGltfProducer} from '../src/lib/crystal-palace/gltf-source-root-provenance.js';
import {createPalaceLamps,observeOwnedLampScene,observeOwnedNominalVertexHook} from '../src/lib/crystal-palace/palace-lamps.js';
import {createPalaceSubmittedFrameQA,observeOwnedSubmittedFrameScene} from '../src/lib/crystal-palace/palace-submitted-frame-qa.js';
import layout from '../public/models/crystal-palace-vr/navigation.json' with {type:'json'};
import footprints from '../public/models/crystal-palace-vr/equipment-footprints.json' with {type:'json'};
import approved from '../src/lib/crystal-palace/approved-furniture-layout.json' with {type:'json'};
import views from '../src/lib/crystal-palace/control-viewpoints.json' with {type:'json'};
import {cupId,cupFootprint,cupView} from '../src/lib/crystal-palace/coffee-cup.js';
import {looseFootprints,handlingView} from '../src/lib/crystal-palace/palace-loose-items.js';
import {createApprovedPalaceLayout} from '../src/lib/crystal-palace/table-layout.js';
import {navigationFromData} from '../src/lib/crystal-palace/palace-navigation.js';
import {nativeWedgePhaseLayout,installedOwnerWedgeLayout} from '../src/lib/crystal-palace/assembly/wedge-native-layout.js';
const room={...footprints,stations:{...footprints.stations,[cupId]:cupFootprint,...looseFootprints}};
const plan=createApprovedPalaceLayout(room,layout,[...views,cupView,handlingView],approved);
const nav=navigationFromData(layout,plan.sourceFootprints,plan,plan.revisedFootprints.stations);
const installed=installedOwnerWedgeLayout(plan,nav),temporary=nativeWedgePhaseLayout(plan,nav);
const URL0='https://buildthesimulation.com/models/crystal-palace-vr/machines-grab.glb?v=atrium1';
async function fixture(){
 const file=await readFile(new URL('../public/models/crystal-palace-vr/machines-grab.glb',import.meta.url)),scene=new T.Scene();
 const owner=await parsePinnedPalaceSourceRoot('machines',URL0,file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),scene);assert.ok(owner);
 scene.add(owner.root);const targets=createEquipmentTargets();targets.setDefaultPoses(plan.defaultPoses);targets.register(owner.root);
 const station=owner.root.getObjectByName('Station_08-01'),mesh=station.children[0].children[0];
 return {scene,owner,targets,station,mesh,observe:(a,b)=>observePinnedOriginal08_01Bound(owner,scene,targets,a,b)};
}
const cache=root=>{let r=[];root.traverse(n=>r.push([n.id,n.matrix.toArray(),n.matrixWorld.toArray(),n.matrixWorldNeedsUpdate,n.visible,n.layers.mask]));return r;};
// Authored source rocker approach (nominal geometry; not tracked hand).
function approach(row,u=-.265,y=.157,v=.038){
 const [x,z,,,yaw,,base]=row,c=Math.cos(yaw),s=Math.sin(yaw);
 return [.04,0].map(d=>[x+u*c+(v+d)*s,base+y,z-u*s+(v+d)*c]);
}
function allInside(q,mesh){
 const m=new T.Matrix4().fromArray(q.worldMatrix),g=mesh.geometry,idx=g.index,p=g.attributes.position,
  box=new T.Box3(new T.Vector3(...q.worldBox.slice(0,3)),new T.Vector3(...q.worldBox.slice(3)));
 let n=0;for(let i=0;i<idx.count;i++){const v=new T.Vector3().fromBufferAttribute(p,idx.getX(i)).applyMatrix4(m);assert.ok(box.containsPoint(v));n++;}
 assert.equal(n,2622);return n;
}
test('actual pinned 08-01 sole registered overview source all indexed vertices, current real owner displacement and near refusal',async()=>{
 const f=await fixture(),initial=cache(f.scene),raw=f.targets.snapshot(),segments=[approach(installed.wedgeMount.row),approach(temporary.wedgeMount.row)];
 const before=performance.now(),rows=[];
 for(const segment of segments){const q=f.observe(...segment);assert.ok(q);assert.equal(q.far,true);assert.equal(q.object,f.mesh);assert.deepEqual([q.positions,q.indexReferences,q.triangles],[635,2622,874]);assert.equal(allInside(q,f.mesh),2622);
  assert.deepEqual([q.completeScene,q.renderedVisibilityVerified,q.actualUploadVerified,q.inputAuthority,q.operationQualified],[false,false,false,false,false]);rows.push(q);}
 const near=rows[0].worldBox.slice(0,3).map((x,i)=>(x+rows[0].worldBox[i+3])/2);
 assert.equal(f.observe(near,[near[0]+.02,near[1],near[2]]).far,false);
 assert.equal(f.observe([0,0,0],[0,0,0]),null);assert.equal(f.observe([0,0,0],[0,0,.06]),null);
 assert.deepEqual(cache(f.scene),initial);assert.deepEqual(f.targets.snapshot(),raw);
 const timings=[];for(let i=0;i<20;i++){const t=performance.now();assert.ok(f.observe(...segments[0]).far);timings.push(performance.now()-t);}
 timings.sort((a,b)=>a-b);console.log('Nominal source-only actual 08-01 2622 references, edge median/p95 ms',timings[10],timings[18],'bounds',JSON.stringify(rows[0].worldBox),'initial two receipts and independent indexed checks ms',performance.now()-before);
 // Genuine existing registry restore is the ordinary source displacement
 // mechanism. The observation itself never requests a cache update.
 const pose=plan.defaultPoses['08-01'].slice();pose[0]+=.75;
 f.targets.restore({'08-01':{pose}});
 const movedCache=cache(f.scene),moved=f.observe(...segments[0]);assert.ok(moved);assert.ok(Math.abs(moved.worldBox[0]-rows[0].worldBox[0]-.75)<1e-9);
 allInside(moved,f.mesh);assert.deepEqual(cache(f.scene),movedCache);
 const mid=segments[0][0].map((v,i)=>(v+segments[0][1][i])/2),ctr=moved.worldBox.slice(0,3).map((v,i)=>(v+moved.worldBox[i+3])/2),
  obstructing=pose.slice();obstructing[0]+=mid[0]-ctr[0];obstructing[2]+=mid[2]-ctr[2];
 f.targets.restore({'08-01':{pose:obstructing}});const blocked=f.observe(...segments[0]);assert.ok(blocked);assert.equal(blocked.far,false);
 allInside(blocked,f.mesh);f.targets.restore({'08-01':{pose}});assert.ok(f.observe(...segments[0]).far);
 f.targets.coverInstrument('08-01',true);assert.equal(f.observe(...segments[0]),null);
 f.targets.coverInstrument('08-01',false);assert.ok(f.observe(...segments[0]));
 // No other registered representation can silently become the selected
 // source; a high/clone/mixed representation is explicitly unknown.
 const fake=f.station.clone();const alternate=new T.Group();alternate.add(fake);f.scene.add(alternate);f.targets.register(alternate);
 assert.equal(f.observe(...segments[0]),null);f.targets.unregister(alternate);f.scene.remove(alternate);assert.ok(f.observe(...segments[0]));
 f.targets.unregister(f.owner.root);assert.equal(f.observe(...segments[0]),null);
});
test('actual original 08-01 foreign owner, changed source geometry/bytes/hook/path and stale unregistered transform refuse',async()=>{
 const f=await fixture(),segment=approach(installed.wedgeMount.row),m=f.mesh,g=m.geometry,mat=m.material;
 assert.ok(f.observe(...segment));assert.equal(observePinnedOriginal08_01Bound({...f.owner},f.scene,f.targets,...segment),null);
 assert.equal(observePinnedOriginal08_01Bound(f.owner,new T.Scene(),f.targets,...segment),null);
 assert.equal(observePinnedOriginal08_01Bound(f.owner,f.scene,{...f.targets},...segment),null);
 const baseline=cache(f.scene),original=g.attributes.position.array[0];g.attributes.position.array[0]=original+1;assert.equal(f.observe(...segment),null);g.attributes.position.array[0]=original;assert.ok(f.observe(...segment));
 const idx=g.index.array[0];g.index.array[0]=idx===0?1:0;assert.equal(f.observe(...segment),null);g.index.array[0]=idx;assert.ok(f.observe(...segment));
 const rangeOwner=g.index;rangeOwner.addUpdateRange(0,1);assert.equal(f.observe(...segment),null);
 // Local fixture restores the original CPU property, not an actual upload.
 rangeOwner.clearUpdateRanges();assert.ok(f.observe(...segment));
 m.geometry=g.clone();assert.equal(f.observe(...segment),null);m.geometry.dispose();m.geometry=g;
 m.material=mat.clone();assert.equal(f.observe(...segment),null);m.material.dispose();m.material=mat;
 let calls=0;mat.onBeforeCompile=()=>{calls++;};assert.equal(f.observe(...segment),null);delete mat.onBeforeCompile;assert.ok(f.observe(...segment));
 const n=g.attributes.normal,upload=n.isInterleavedBufferAttribute?n.data:n;upload.onUploadCallback=()=>{calls++;};assert.equal(f.observe(...segment),null);delete upload.onUploadCallback;assert.ok(f.observe(...segment));
 const descriptor=Object.getOwnPropertyDescriptor(g.attributes,'position'),p=descriptor.value;
 Object.defineProperty(g.attributes,'position',{get(){calls++;return p;},configurable:true,enumerable:true});assert.equal(f.observe(...segment),null);
 Object.defineProperty(g.attributes,'position',descriptor);assert.equal(calls,0);assert.ok(f.observe(...segment));
 const x=m.position.x;m.position.x+=1;assert.equal(f.observe(...segment),null);m.position.x=x;assert.ok(f.observe(...segment));
 const fixed=f.station.matrix.elements[12];f.station.matrix.elements[12]+=1;assert.equal(f.observe(...segment),null);f.station.matrix.elements[12]=fixed;assert.ok(f.observe(...segment));
 m.visible=false;assert.equal(f.observe(...segment),null);m.visible=true;assert.ok(f.observe(...segment));
 const holder=m.parent,foreign=new T.Group();f.scene.add(foreign);foreign.add(m);assert.equal(f.observe(...segment),null);holder.add(m);f.scene.remove(foreign);assert.ok(f.observe(...segment));
 assert.deepEqual(cache(f.scene),baseline);
 assert.ok(observePinnedPalaceSourceRoot(f.owner,f.scene));f.owner.retire();assert.equal(f.observe(...segment),null);
});

test('actual source identity cannot retain ordinary far proof after stock instance, skin, or geometry kind replacement',async()=>{
 const f=await fixture(),segment=approach(installed.wedgeMount.row),mesh=f.mesh,g=mesh.geometry,base=f.observe(...segment);assert.ok(base?.far);
 const world=new T.Matrix4().fromArray(base.worldMatrix),first=new T.Vector3().fromBufferAttribute(g.attributes.position,g.index.getX(0));
 const midpoint=new T.Vector3(...segment[0]).lerp(new T.Vector3(...segment[1]),.5);
 const localTarget=midpoint.clone().applyMatrix4(world.clone().invert()),delta=localTarget.sub(first);
 // Real stock InstancedMesh instance row whose actual first indexed
 // source vertex is inside the authored short segment. This is nominal
 // CPU geometry, not an actual renderer or GPU witness.
 const instance=new T.InstancedMesh(g,mesh.material,1);instance.setMatrixAt(0,new T.Matrix4().makeTranslation(...delta.toArray()));
 const row=new T.Matrix4();instance.getMatrixAt(0,row);
 assert.ok(first.clone().applyMatrix4(row).applyMatrix4(world).distanceTo(midpoint)<1e-6);
 const proto=Object.getPrototypeOf(mesh),saved=new Map();
 const install=(o,k,v)=>{saved.set(k,Object.getOwnPropertyDescriptor(o,k));Object.defineProperty(o,k,{value:v,writable:true,configurable:true,enumerable:true});};
 for(const k of ['isInstancedMesh','instanceMatrix','instanceColor','morphTexture','count'])install(mesh,k,instance[k]);
 Object.setPrototypeOf(mesh,T.InstancedMesh.prototype);
 assert.equal(f.observe(...segment),null);
 Object.setPrototypeOf(mesh,proto);
 // Even a stock source object carrying only new instance metadata is
 // explicitly unsupported, before any use of its current instance rows.
 assert.equal(f.observe(...segment),null);
 for(const [k,d] of saved)if(d)Object.defineProperty(mesh,k,d);else delete mesh[k];
 assert.ok(f.observe(...segment)?.far);
 Object.setPrototypeOf(mesh,T.SkinnedMesh.prototype);assert.equal(f.observe(...segment),null);Object.setPrototypeOf(mesh,proto);
 mesh.isSkinnedMesh=true;assert.equal(f.observe(...segment),null);delete mesh.isSkinnedMesh;
 mesh.morphTargetInfluences=[];assert.equal(f.observe(...segment),null);mesh.morphTargetInfluences=undefined;
 mesh.count=2;assert.equal(f.observe(...segment),null);mesh.count=1;
 const geometryProto=Object.getPrototypeOf(g);Object.setPrototypeOf(g,T.InstancedBufferGeometry.prototype);
 assert.equal(f.observe(...segment),null);Object.setPrototypeOf(g,geometryProto);
 g.isInstancedBufferGeometry=true;assert.equal(f.observe(...segment),null);delete g.isInstancedBufferGeometry;
 const holder=mesh.parent,holderProto=Object.getPrototypeOf(holder);Object.setPrototypeOf(holder,T.Group.prototype);assert.equal(f.observe(...segment),null);Object.setPrototypeOf(holder,holderProto);
 holder.isMesh=true;assert.equal(f.observe(...segment),null);delete holder.isMesh;
 assert.ok(f.observe(...segment)?.far);
});

const machineBytes=async()=>{const b=await readFile(new URL('../public/models/crystal-palace-vr/machines-grab.glb',import.meta.url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
const ownedTargets=root=>{const targets=createEquipmentTargets();targets.setDefaultPoses(plan.defaultPoses);targets.register(root);return targets;};
test('actual parsed source before genuine same-scene lamp preparation binds exact stock predecessor, actual current lamp/probe chain only',async()=>{
 const scene=new T.Scene(),lamps=createPalaceLamps(scene),other=createPalaceLamps(scene),foreignScene=new T.Scene(),foreign=createPalaceLamps(foreignScene);
 try{
  const owner=await parsePinnedPalaceSourceRoot('machines',URL0,await machineBytes(),scene,{lightingOwner:lamps}),root=owner.root;
  const mesh=root.getObjectByName('Station_08-01').children[0].children[0],mat=mesh.material,segment=approach(installed.wedgeMount.row);
  let shared=0;root.traverse(n=>{if(n.isMesh&&n.material===mat)shared++;});assert.equal(shared,241);
  assert.equal(mat.onBeforeCompile,T.Material.prototype.onBeforeCompile);
  scene.add(root);const targets=ownedTargets(root),q=()=>observePinnedOriginal08_01Bound(owner,scene,targets,...segment);
  assert.equal(q(),null,'intended lamp-bound proof must not pass prior to real prepare');
  lamps.prepare(root);assert.equal(mesh.material,mat);assert.equal(observeOwnedLampScene(lamps,scene),true);
  assert.equal(observeOwnedNominalVertexHook(lamps,mat).ok,true);
  const initial=cache(scene),actual=q();assert.ok(actual?.far);assert.equal(actual.materialHook,'exact-stock-lamp-hook-chain');assert.equal(actual.fragmentProbe,true);allInside(actual,mesh);
  assert.deepEqual(cache(scene),initial);
  const hook=mat.onBeforeCompile;let calls=0;mat.onBeforeCompile=()=>{calls++;};assert.equal(q(),null);mat.onBeforeCompile=hook;assert.equal(calls,0);assert.ok(q());
  mat.depthWrite=false;assert.equal(q(),null);mat.depthWrite=true;assert.ok(q());
  targets.coverInstrument('08-01',true);assert.equal(q(),null);targets.coverInstrument('08-01',false);assert.ok(q());
  // A different actual same-scene owner prepares the source instead of
  // the owner bound before the real parser result returned.
  const wrong=await parsePinnedPalaceSourceRoot('machines',URL0,await machineBytes(),scene,{lightingOwner:lamps});
  scene.add(wrong.root);const wrongTargets=ownedTargets(wrong.root);
  const wrongMat=wrong.root.getObjectByName('Station_08-01').children[0].children[0].material;
  other.prepare(wrong.root);assert.equal(observeOwnedNominalVertexHook(other,wrongMat).ok,true);
  assert.equal(observePinnedOriginal08_01Bound(wrong,scene,wrongTargets,...segment),null);
  const foreignOwner=await parsePinnedPalaceSourceRoot('machines',URL0,await machineBytes(),scene,{lightingOwner:foreign});
  scene.add(foreignOwner.root);const foreignTargets=ownedTargets(foreignOwner.root);foreign.prepare(foreignOwner.root);
  assert.equal(observePinnedOriginal08_01Bound(foreignOwner,scene,foreignTargets,...segment),null);
  // Existing original stock-only path remains unqualified after any
  // nonstock preparation, even with a genuine source owner elsewhere.
  const stock=await parsePinnedPalaceSourceRoot('machines',URL0,await machineBytes(),scene);
  scene.add(stock.root);const stockTargets=ownedTargets(stock.root);assert.ok(observePinnedOriginal08_01Bound(stock,scene,stockTargets,...segment));
  lamps.prepare(stock.root);assert.equal(observePinnedOriginal08_01Bound(stock,scene,stockTargets,...segment),null);
  lamps.dispose();assert.equal(q(),null);
 }finally{lamps.dispose();other.dispose();foreign.dispose();}
});
test('actual observed loader one source parse with exact existing private QA scene wrapper; synthetic renderer protocol only, no render',async()=>{
 const scene=new T.Scene(),rig=new T.Group(),camera=new T.PerspectiveCamera(66,1.5,.04,80);
 scene.add(rig);rig.add(camera);const canvas=new EventTarget(),gl={isContextLost:()=>false};
 let renders=0;const renderer={isWebGLRenderer:true,getContext:()=>gl,render(){renders++;throw Error('No render intended');}};
 const qa=createPalaceSubmittedFrameQA({T,root:{dataset:{}},renderer,scene,rig,camera,canvas});
 const lamps=createPalaceLamps(scene),segment=approach(installed.wedgeMount.row);
 try{
  assert.equal(observeOwnedSubmittedFrameScene(qa,scene),true);assert.equal(observeOwnedSubmittedFrameScene({...qa},scene),false);
  assert.equal(observeOwnedSubmittedFrameScene(qa,new T.Scene()),false);
  const loader=createObservedPalaceSourceLoader(scene,{machine08QAOwner:qa,lightingOwner:lamps});
  const parsed=await loader.parseModel('machines',URL0,await machineBytes()),root=parsed.scene;
  const mesh=root.getObjectByName('Station_08-01').children[0].children[0];
  lamps.prepare(root);scene.add(root);assert.equal(loader.observeAttached('machines'),true);
  const targets=ownedTargets(root),q=()=>observePalaceGltfOriginal08_01Bound(loader,scene,targets,...segment);
  assert.equal(observePalaceGltfProducer(loader,scene).find(r=>r.id==='machines').parseCount,1);
  const initial=cache(scene),bound=q();assert.ok(bound?.far);allInside(bound,mesh);assert.equal(bound.materialHook,'exact-stock-lamp-hook-chain');assert.deepEqual(cache(scene),initial);
  assert.equal(bound.completeScene,false);assert.equal(bound.actualUploadVerified,false);assert.equal(bound.inputAuthority,false);
  const before=scene.onBeforeRender,after=scene.onAfterRender;let unknownCalls=0;
  scene.onBeforeRender=()=>{unknownCalls++;};assert.equal(q(),null);scene.onBeforeRender=before;assert.ok(q());
  scene.onAfterRender=()=>{unknownCalls++;};assert.equal(q(),null);scene.onAfterRender=after;assert.ok(q());assert.equal(unknownCalls,0);
  // Actual owner source proof must not invoke ordinary late replacement
  // data methods or accessors, even if they return the old valid values.
  const contextDescriptor=Object.getOwnPropertyDescriptor(renderer,'getContext'),lossDescriptor=Object.getOwnPropertyDescriptor(gl,'isContextLost');
  renderer.getContext=()=>{unknownCalls++;return gl;};assert.equal(q(),null);Object.defineProperty(renderer,'getContext',contextDescriptor);assert.ok(q());
  gl.isContextLost=()=>{unknownCalls++;return false;};assert.equal(q(),null);Object.defineProperty(gl,'isContextLost',lossDescriptor);assert.ok(q());
  Object.defineProperty(renderer,'getContext',{get(){unknownCalls++;return contextDescriptor.value;},configurable:true});
  assert.equal(q(),null);Object.defineProperty(renderer,'getContext',contextDescriptor);assert.ok(q());
  Object.defineProperty(gl,'isContextLost',{get(){unknownCalls++;return lossDescriptor.value;},configurable:true});
  assert.equal(q(),null);Object.defineProperty(gl,'isContextLost',lossDescriptor);assert.ok(q());assert.equal(unknownCalls,0);

  const ordinary=createObservedPalaceSourceLoader(scene),ordinaryParsed=await ordinary.parseModel('machines',URL0,await machineBytes());
  lamps.prepare(ordinaryParsed.scene);scene.add(ordinaryParsed.scene);assert.equal(ordinary.observeAttached('machines'),true);
  assert.equal(observePalaceGltfOriginal08_01Bound(ordinary,scene,ownedTargets(ordinaryParsed.scene),...segment),null);
  const forged=createObservedPalaceSourceLoader(scene,{machine08QAOwner:{...qa},lightingOwner:lamps}),forgedParsed=await forged.parseModel('machines',URL0,await machineBytes());
  lamps.prepare(forgedParsed.scene);scene.add(forgedParsed.scene);assert.equal(forged.observeAttached('machines'),true);
  assert.equal(observePalaceGltfOriginal08_01Bound(forged,scene,ownedTargets(forgedParsed.scene),...segment),null);
  assert.equal(renders,0);qa.dispose();assert.equal(q(),null);assert.equal(observeOwnedSubmittedFrameScene(qa,scene),false);
  loader.retire();assert.equal(q(),null);
 }finally{qa.dispose();lamps.dispose();}
});
