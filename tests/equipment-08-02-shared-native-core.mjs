import test from 'node:test';

import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three/three.module.js';
import {detailedModel,requiredSourceNode,createDetailedStockLoader,isVerifiedDetailedModelRoot,isVerifiedManualCap} from '../public/equipment-prototypes/08-02/current/model-asset.mjs';
import {createNativeRig,isNativeSourceAttribution} from '../public/equipment-prototypes/08-02/current/native-rig.mjs';
import {createSessionStore,createSession,applyDurably,acquireEditorLease,STORAGE_KEY,snapshotSession} from '../public/equipment-prototypes/08-02/current/session.mjs';
import {createExample} from '../public/equipment-prototypes/08-02/current/engine.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const ab=a=>a?{type:a.array.constructor.name,size:a.itemSize,count:a.count,normalized:a.normalized,sha:sha(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))}:null;

import * as Bundled from 'three';
import {GLTFLoader as BundledLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {acceptedRecipeFromAssembly,createAcceptedWorkpieceMaterials,createAcceptedWorkpieceMeshes} from '../public/equipment-prototypes/08-02/current/workpiece-geometry.mjs';

const sourceURL=new URL('../public/vendor/three/three.module.js',import.meta.url).href;
const archive=readFileSync(new URL('../public/equipment-prototypes/08-02/index.html',import.meta.url),'utf8');
const fetchAsset=async()=>new Response(archive);
async function vendorRoot(stock=false){
 const hooks=registerHooks({resolve(s,c,n){return n(s==='/vendor/three/three.module.js'?sourceURL:s,c)}});
 try{
  const {GLTFLoader}=await import('../public/simulations/foundry/cleanroom-gltf.js');
  return await detailedModel(stock?await createDetailedStockLoader():new GLTFLoader(),{fetchAsset});
 }finally{hooks.deregister()}
}
async function bundledRoot(){
 assert.equal(Bundled.REVISION,'182');assert.notEqual(Bundled.Mesh,T.Mesh);
 const loader=new BundledLoader();loader.setMeshoptDecoder(MeshoptDecoder);
 return detailedModel(loader,{fetchAsset});
}
// Generated independently from the exact immutable common1504 native-rig
// (Git 9fa2d9465f357ac36b834d562b371b136de8d349), using this same
// canonical action/rig-state fixture in its own disposable source scene.
// Includes all packed geometry attributes/index bytes, order/pose, material
// values, shadow state and exact raw station journal hash. No pixel claim.
const BASELINE=[
 {
  "label": "initial",
  "hash": "818cec72a4c31bdac322748f21aa5147251809b45651c267dd88133a49c15e73",
  "rawSha": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "names": [],
  "revision": 0,
  "phase": "reset"
 },
 {
  "label": "mounted",
  "hash": "dc60fccc29852d9bacdc7f80de12c5b3d908a1c9f56bf98240e2a29c66d18718",
  "rawSha": "ca2beb2cac45b53052f820eb501dd47562cb835475af2963e69f0ec5939b4f11",
  "names": [
   "Inert coupon · package-fanout-01",
   "Physical pad PAD-A",
   "Physical pad PAD-B",
   "Physical keep-out LID"
  ],
  "revision": 0,
  "phase": "reset"
 },
 {
  "label": "trial160",
  "hash": "0b699653acd5ae8a8a71c62eca815d351abb15ca4cf65b996eddd245acdceb37",
  "rawSha": "e011f18ab89bf5cb55956fb12b2444577882d939e02e4f62ab449394352277cc",
  "names": [
   "Inert coupon · package-fanout-01",
   "Physical pad PAD-A",
   "Physical pad PAD-B",
   "Physical keep-out LID",
   "Predicted ribbon route",
   "Predicted contact PAD-A",
   "Predicted contact PAD-B"
  ],
  "revision": 0,
  "phase": "reset"
 },
 {
  "label": "trial120",
  "hash": "1a1fc58a00daa66f1fea2ef5ec553ad96d443675748a221657d607883151dd41",
  "rawSha": "c381bf16db4e9d81bd31642c8bfdaef0b6bf543d4854434da1f7413f1bca2a56",
  "names": [
   "Inert coupon · package-fanout-01",
   "Physical pad PAD-A",
   "Physical pad PAD-B",
   "Physical keep-out LID",
   "Predicted ribbon route",
   "Predicted contact PAD-A",
   "Predicted contact PAD-B"
  ],
  "revision": 0,
  "phase": "reset"
 },
 {
  "label": "pending",
  "hash": "298a18fefe430d20c83ddd4c9e5ab13199b44d8026d936a346c5e6c5afeac874",
  "rawSha": "0d643cebd6acd9e7c98b2f3ba2bfa3b877f7a44eff33711bbe1505b3e0a510fe",
  "names": [
   "Inert coupon · package-fanout-01",
   "Physical pad PAD-A",
   "Physical pad PAD-B",
   "Physical keep-out LID",
   "Tentative first ribbon contact PAD-A"
  ],
  "revision": 0,
  "phase": "loop"
 },
 {
  "label": "accepted",
  "hash": "0869b22a11c7767d20aeb286e2fb2c2609dea1402ee39baffe94d966824ed329",
  "rawSha": "4c7edbbbf652688c1da6a34ba61d3c230fcd860292b5dd09b41e3ab974dcaf88",
  "names": [
   "Inert coupon · package-fanout-01",
   "Physical pad PAD-A",
   "Physical pad PAD-B",
   "Physical keep-out LID",
   "Accepted ribbon 08-02:r1",
   "Accepted contact PAD-A",
   "Accepted contact PAD-B"
  ],
  "revision": 1,
  "phase": "reset"
 },
 {
  "label": "removed",
  "hash": "818cec72a4c31bdac322748f21aa5147251809b45651c267dd88133a49c15e73",
  "rawSha": "64c1fb8e663330d01e3d9768b8545a2fbdff9bfe7621a57ccb480003533b84cd",
  "names": [],
  "revision": 1,
  "phase": "reset"
 },
 {
  "label": "reseated",
  "hash": "0869b22a11c7767d20aeb286e2fb2c2609dea1402ee39baffe94d966824ed329",
  "rawSha": "269ddda72be5a329fa504cc11fa099f1b12a5b16024d5e2f653f01811463c57f",
  "names": [
   "Inert coupon · package-fanout-01",
   "Physical pad PAD-A",
   "Physical pad PAD-B",
   "Physical keep-out LID",
   "Accepted ribbon 08-02:r1",
   "Accepted contact PAD-A",
   "Accepted contact PAD-B"
  ],
  "revision": 1,
  "phase": "reset"
 },
 {
  "label": "reopened",
  "hash": "818cec72a4c31bdac322748f21aa5147251809b45651c267dd88133a49c15e73",
  "rawSha": "6f654729ffe6125ca5cedfd940d711cb5ba31945c07322a36c242d4668d950cd",
  "names": [],
  "revision": 1,
  "phase": "reset"
 },
 {
  "label": "new-unmounted",
  "hash": "818cec72a4c31bdac322748f21aa5147251809b45651c267dd88133a49c15e73",
  "rawSha": "3fca036508724f163c3f3218429a9ceef2a6b50d220fa5abe2f1d9b477fd7a04",
  "names": [],
  "revision": 0,
  "phase": "reset"
 },
 {
  "label": "new-mounted",
  "hash": "e77f998925047cb399b94e25a4c714ad923df4b214d816721aef36cb02200c9c",
  "rawSha": "8c5bceaf3ac611bb5b700485361a98fa2ffe9434d18bd2c1de1ab4066c4fa1c7",
  "names": [
   "Inert coupon · parity-new-specimen",
   "Physical pad PAD-A",
   "Physical pad PAD-B",
   "Physical keep-out LID"
  ],
  "revision": 0,
  "phase": "reset"
 }
];

test('actual current rig has exact common1504 workpiece visual and canonical raw parity through eleven states',async()=>{
 const root=await vendorRoot();
const scene=new T.Scene();scene.add(root);
const lease=await acquireEditorLease(navigator.locks,STORAGE_KEY);assert.ok(lease.held());
const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),get length(){return memory.size;},key:i=>[...memory.keys()][i]??null};
const journal=createSessionStore(storage,STORAGE_KEY,lease.held);let run=journal.initial,now=0;
const rig=createNativeRig(T,root);
 const tracked=new Map();let sourceDisposals=0;
 const sourceGeometry=requiredSourceNode(root,'Black thumb slider').geometry;sourceGeometry.addEventListener('dispose',()=>sourceDisposals++);
 function track(){for(const o of rig.payload.children){const g=o.geometry;if(!tracked.has(g)){tracked.set(g,0);g.addEventListener('dispose',()=>tracked.set(g,tracked.get(g)+1));}}}
function settle(){now+=1800;rig.advance(run.device,now);scene.updateMatrixWorld(true);track();}
function go(type,extra={},ok=true){
 settle();const poseReady=type==='aim'?rig.headMotionReady(run.device):type==='press'?rig.cyclePoseReady(run.device):type==='release'?rig.motionReady(run.device):undefined;
 const q=applyDurably(run,{type,...extra,now,poseReady,...(type==='release'?{recordProgram:true}:{})},journal);
 assert.equal(q.ok,ok,q.notice);run=q.session;rig.advance(run.device,now);scene.updateMatrixWorld(true);track();assert.ok(journal.matchesCurrent(run));return q;
}
function observation(label){
 assert.equal(rig.payload.parent,rig.parts.origin);
 const rows=rig.payload.children.map(o=>{
  const g=o.geometry,m=o.material;
  return {name:o.name,position:o.position.toArray(),quaternion:o.quaternion.toArray(),scale:o.scale.toArray(),
    geometry:{type:g.type,attributes:Object.fromEntries(Object.keys(g.attributes).sort().map(k=>[k,ab(g.attributes[k])])),index:ab(g.index),groups:g.groups,drawRange:{start:g.drawRange.start,count:String(g.drawRange.count)}},
    material:{type:m.type,color:m.color.getHex(),roughness:m.roughness,metalness:m.metalness,opacity:m.opacity,transparent:m.transparent,side:m.side},
    castShadow:o.castShadow,receiveShadow:o.receiveShadow};
 });
 const v={payloadPose:rig.payload.quaternion.toArray(),rows};
 return {label,hash:sha(JSON.stringify(v)),rawSha:sha(storage.getItem(STORAGE_KEY)??''),names:rows.map(q=>q.name),revision:run.device.assembly.revision,phase:run.device.phase};
}
try{
 rig.restoreParkedPose(run.device,now);settle();const out=[observation('initial')];
 go('power');go('mount');out.push(observation('mounted'));
 go('trial');assert.ok(run.device.result.ok);out.push(observation('trial160'));
 go('height',{value:120});go('trial');assert.equal(run.device.result.ok,false);out.push(observation('trial120'));
 go('height',{value:160});go('aim',{index:0});go('press');go('release');assert.ok(run.device.assembly.pending);out.push(observation('pending'));
 go('aim',{index:1});go('press');go('release');assert.equal(run.device.assembly.revision,1);out.push(observation('accepted'));
 go('mount');assert.equal(run.device.mounted,false);out.push(observation('removed'));
 go('mount');out.push(observation('reseated'));go('mount');go('power');
 const oldRaw=storage.getItem(STORAGE_KEY),reopened=createSessionStore(storage,STORAGE_KEY,lease.held);
 assert.deepEqual(snapshotSession(reopened.initial).operations,snapshotSession(run).operations);
 assert.equal(storage.getItem(STORAGE_KEY),oldRaw);rig.restoreParkedPose(reopened.initial.device,now);out.push(observation('reopened'));
 const next=createSession({...createExample(),sampleId:'parity-new-specimen'});const replacement=journal.replace(run,next);assert.equal(replacement.ok,true,replacement.notice);run=replacement.session;rig.restoreParkedPose(run.device,now);out.push(observation('new-unmounted'));
 go('power');go('mount');out.push(observation('new-mounted'));
 assert.deepEqual(out,BASELINE);const liveGeometries=rig.payload.children.map(o=>o.geometry);
 for(const [g,count] of tracked)assert.equal(count,liveGeometries.includes(g)?0:1);
 rig.dispose();assert.ok([...tracked.values()].every(n=>n===1));assert.equal(sourceDisposals,0);
 assert.equal(rig.payload.parent,null);assert.equal(root.parent,scene);

 }finally{rig.dispose();lease.release();}
});

function visible(o){for(let n=o;n;n=n.parent)if(!n.visible)return false;return true;}
function opaque(o){return (Array.isArray(o.material)?o.material:[o.material]).some(m=>m?.visible!==false&&(m?.opacity??1)>.1);}
function sourceRay(T,root,o,face){
 const g=o.geometry,p=g.attributes.position,ix=g.index,k=face*3;
 const a=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,ix?ix.getX(k+j):k+j).applyMatrix4(o.matrixWorld));
 const point=a[0].clone().add(a[1]).add(a[2]).multiplyScalar(1/3),normal=new T.Triangle(...a).getNormal(new T.Vector3());
 assert.ok(normal.length()>.9);
 return new T.Raycaster(point.clone().addScaledVector(normal,.002),normal.clone().negate(),.000001,.005);
}
function witness(T,scene,root,o,face){
 scene.updateMatrixWorld(true);
 const ray=sourceRay(T,root,o,face),first=ray.intersectObjects([root],true).find(h=>visible(h.object)&&opaque(h.object));
 assert.equal(first.object,o);assert.equal(first.faceIndex,face);
 const material=Array.isArray(o.material)?o.material[first.face.materialIndex]:o.material;
 const request={scene,object:o,geometry:o.geometry,material,faceIndex:face,pointMachineM:root.worldToLocal(first.point.clone()).toArray(),layerMask:1};
 return {ray,request,first};
}
for(const [label,Three,load] of [['vendor ordinary',T,()=>vendorRoot()],['Palace bundled ordinary',Bundled,bundledRoot]])test('actual '+label+' stock donor keeps authored registry, old picker and null direct-hand receipt',async()=>{
 const root=await load(),scene=new Three.Scene(),anchor=new Three.Group();scene.add(anchor);anchor.add(root);
 anchor.position.set(3,.91,-4);anchor.rotation.y=.37;
 const rig=createNativeRig(Three,root);
 try{
  assert.equal(isVerifiedDetailedModelRoot(root),false);assert.equal(rig.manualHandSource(),null);
  assert.throws(()=>createNativeRig(Three,root),/already has an active/);
  const cases=[['Line power rocker',0,'power'],['LOOP_PLUS keycap',10,'programKey'],['Tool_Lifter • Anodized charcoal',0,'toolLifter']];
  for(const [name,face,type] of cases){
   const o=requiredSourceNode(root,name),{request,ray}=witness(Three,scene,root,o,face);
   const q=rig.observeRegisteredTriangle(request),id=rig.observeRegisteredTriangleIdentity(request);
   for(const receipt of [q,id]){
    assert.equal(receipt.ok,true,JSON.stringify(receipt));assert.deepEqual(receipt.action,rig.pick(ray));assert.equal(receipt.action.type,type);
    assert.equal(receipt.renderedVisibilityVerified,false);assert.equal(receipt.inputAuthority,false);assert.equal(receipt.operationQualified,false);assert.equal(receipt.completeScene,false);
    assert.ok(isNativeSourceAttribution(receipt,rig));assert.equal(isNativeSourceAttribution({...receipt},rig),false);
   }
   assert.equal(q.materialHookVerified,true);assert.equal(id.materialHookVerified,false);
   assert.equal(rig.observeRegisteredTriangle({...request,pointMachineM:[99,99,99]}).ok,false);
   assert.equal(rig.observeRegisteredTriangle({...request,layerMask:0}).ok,false);
   const parent=o.parent,local=o.position.clone();o.position.x+=.015;
   assert.equal(rig.observeRegisteredTriangle(request).ok,false);o.position.copy(local);
   assert.equal(rig.observeRegisteredTriangle(request).ok,true);
   const material=o.material;o.material=material.clone();assert.equal(rig.observeRegisteredTriangle(request).ok,false);o.material.dispose();o.material=material;
   parent.remove(o);assert.equal(rig.observeRegisteredTriangle(request).ok,false);parent.add(o);
   assert.equal(rig.observeRegisteredTriangle(request).ok,true);
  }
  const cap=requiredSourceNode(root,'Black thumb slider'),c=witness(Three,scene,root,cap,0);
  assert.equal(rig.pick(c.ray).type,'manualZ');
  assert.equal(rig.observeRegisteredTriangle(c.request).ok,false);assert.equal(rig.observeRegisteredTriangleIdentity(c.request).ok,false);
  const inventory=rig.identity.mesh,iv=witness(Three,scene,root,inventory,208);
  const inventoryRequest={...iv.request,pointWorldM:iv.first.point.toArray(),matrixWorld:inventory.matrixWorld.toArray()};
  assert.equal(rig.observeInventoryTriangle(inventoryRequest),true);
  assert.equal(rig.observeInventoryTriangle({...inventoryRequest,faceIndex:207}),false);
  // An actual newly registered external surface still routes ordinarily,
  // but cannot manufacture private native-source geometry attribution.
  const o=new Three.Mesh(new Three.BoxGeometry(.006,.006,.006),new Three.MeshStandardMaterial());
  o.name='External accessibility fixture';root.add(o);o.position.set(0,.65,0);
  rig.registerAction(o,{type:'power',surface:o.name});scene.updateMatrixWorld(true);
  const ray=new Three.Raycaster(o.getWorldPosition(new Three.Vector3()).add(new Three.Vector3(0,.02,0)),new Three.Vector3(0,-1,0),.0001,.05);
  assert.equal(rig.pick(ray).surface,o.name);
  const ext=witness(Three,scene,root,o,4);assert.equal(rig.observeRegisteredTriangle(ext.request).ok,false);
  o.removeFromParent();o.geometry.dispose();o.material.dispose();
  const rocker=requiredSourceNode(root,'Line power rocker'),old=witness(Three,scene,root,rocker,0),receipt=rig.observeRegisteredTriangle(old.request);
  assert.ok(receipt.ok);rig.dispose();assert.equal(isNativeSourceAttribution(receipt,rig),false);assert.equal(rig.observeRegisteredTriangle(old.request).ok,false);
  assert.equal(root.parent,anchor);const successor=createNativeRig(Three,root);try{assert.equal(successor.manualHandSource(),null);assert.equal(isNativeSourceAttribution(receipt,successor),false);}finally{successor.dispose();}
 }finally{rig.dispose();}
});

test('private vendor cap receipt binds actual stock geometry, raw bytes, authored manual action, one current rig and nearest source only',async()=>{
 const root=await vendorRoot(true),scene=new T.Scene();scene.add(root);
 const rig=createNativeRig(T,root);
 try{
  const cap=requiredSourceNode(root,'Black thumb slider'),manual=requiredSourceNode(root,'Manual_Z_Trigger');
  assert.ok(isVerifiedDetailedModelRoot(root));assert.ok(isVerifiedManualCap(root,manual,cap));
  const view=rig.manualHandSource(),g=cap.geometry,p=g.attributes.position,i=g.index,m=cap.material;
  assert.equal(view.slider,cap);assert.equal(view.manual,manual);assert.equal(view.root,root);assert.ok(Object.isFrozen(view));
  const actual=witness(T,scene,root,cap,0);
  assert.equal(view.contact(actual.ray).object,cap);assert.equal(rig.observeRegisteredTriangle(actual.request).ok,false);assert.equal(rig.observeRegisteredTriangleIdentity(actual.request).ok,false);
  const deny=()=>{assert.equal(rig.manualHandSource(),null);assert.equal(view.contact(actual.ray),null);};
  for(const [obj,proto] of [[cap,T.InstancedMesh.prototype],[cap,T.SkinnedMesh.prototype],[g,T.BoxGeometry.prototype],[p,T.InstancedBufferAttribute.prototype],[i,T.InterleavedBufferAttribute.prototype]]){
   const prior=Object.getPrototypeOf(obj);Object.setPrototypeOf(obj,proto);try{deny();assert.equal(isVerifiedManualCap(root,manual,cap),false);}finally{Object.setPrototypeOf(obj,prior);}
   assert.equal(rig.manualHandSource(),view);
  }
  const before=p.array[0];p.array[0]+=.001;deny();p.array[0]=before;assert.equal(rig.manualHandSource(),view);
  const indexBefore=i.array[0];i.array[0]=(indexBefore+1)%p.count;deny();i.array[0]=indexBefore;assert.equal(rig.manualHandSource(),view);
  const arr=p.array;p.array=arr.slice();deny();p.array=arr;assert.equal(rig.manualHandSource(),view);
  const ia=i.array;i.array=ia.slice();deny();i.array=ia;assert.equal(rig.manualHandSource(),view);
  g.morphAttributes.position=[p];deny();delete g.morphAttributes.position;assert.equal(rig.manualHandSource(),view);
  cap.material=m.clone();deny();cap.material.dispose();cap.material=m;assert.equal(rig.manualHandSource(),view);
  cap.visible=false;deny();cap.visible=true;assert.equal(rig.manualHandSource(),view);
  // Genuine authored child is fixed relative to its moving manual parent.
  // Relocating the child itself or spoofing its stock raycast must refuse.
  cap.position.y+=.05;scene.updateMatrixWorld(true);
  const relocated=sourceRay(T,root,cap,0);deny();assert.equal(view.contact(relocated),null);
  cap.position.y-=.05;scene.updateMatrixWorld(true);assert.equal(rig.manualHandSource(),view);
  cap.matrixAutoUpdate=false;cap.matrix.makeTranslation(0,.05,0);scene.updateMatrixWorld(true);deny();
  cap.matrixAutoUpdate=true;cap.matrix.identity();scene.updateMatrixWorld(true);assert.equal(rig.manualHandSource(),view);
  let fakeRaycasts=0;cap.raycast=()=>{fakeRaycasts++;};deny();assert.equal(fakeRaycasts,0);delete cap.raycast;
  assert.equal(rig.manualHandSource(),view);
  manual.remove(cap);deny();manual.add(cap);assert.equal(rig.manualHandSource(),view);
  const clone=cap.clone();clone.name=cap.name;manual.add(clone);deny();manual.remove(clone);assert.equal(rig.manualHandSource(),view);
  scene.updateMatrixWorld(true);
  const nearest=actual.first.point.clone(),ray=actual.ray;
  const blocker=new T.Mesh(new T.BoxGeometry(.001,.001,.001),new T.MeshStandardMaterial());
  blocker.position.copy(nearest).addScaledVector(ray.ray.direction,-.001);scene.add(blocker);scene.updateMatrixWorld(true);
  assert.equal(view.contact(ray,[blocker]),null);blocker.removeFromParent();blocker.geometry.dispose();blocker.material.dispose();
  assert.equal(view.contact(ray).object,cap);
  // The same public action payload is not the same initial authored record.
  rig.registerAction(manual,{type:'manualZ',surface:'Manual_Z_Trigger'});
  assert.equal(rig.pick(ray).type,'manualZ');deny();
  rig.dispose();deny();
  const next=createNativeRig(T,root);try{const fresh=next.manualHandSource();assert.ok(fresh);assert.notEqual(fresh,view);assert.equal(view.contact(ray),null);assert.equal(fresh.contact(ray).object,cap);}finally{next.dispose();}
 }finally{rig.dispose();}
});

test('detached canonical accepted recipe does not grant parent, source, custody or acceptance authority',()=>{
 const s=createSession(),receipt=acceptedRecipeFromAssembly(s.device.assembly,s.device.ctr);
 assert.ok(Object.isFrozen(receipt));assert.equal(receipt.authority,false);assert.equal(receipt.operationQualified,false);assert.equal(receipt.measuredContinuity,null);
 assert.throws(()=>acceptedRecipeFromAssembly(structuredClone(s.device.assembly),s.device.ctr));
 const materials=createAcceptedWorkpieceMaterials(T);
 assert.throws(()=>createAcceptedWorkpieceMeshes(T,structuredClone(receipt),materials));
 const objects=createAcceptedWorkpieceMeshes(T,receipt,materials);
 assert.equal(objects.length,4);assert.ok(objects.every(o=>o.parent===null));
 assert.ok(objects.every(o=>!o.name.startsWith('Accepted ribbon')));
 for(const o of objects)o.geometry.dispose();for(const mat of Object.values(materials))mat.dispose();
});

test('actual shared rebuild cleans partially constructed local payload on injected construction failure without changing canonical raw',async()=>{
 const root=await vendorRoot(),scene=new T.Scene();scene.add(root);
 let armed=false,calls=0;const constructed=new Map();
 class TrackedBox extends T.BoxGeometry{constructor(...args){super(...args);if(armed){constructed.set(this,0);this.addEventListener('dispose',()=>constructed.set(this,constructed.get(this)+1));}}}
 class FailingMesh extends T.Mesh{constructor(g,m){if(armed&&++calls===2)throw Error('test-only second payload mesh construction failure');super(g,m);}}
 const rig=createNativeRig({...T,Mesh:FailingMesh,BoxGeometry:TrackedBox},root);
 const lease=await acquireEditorLease(navigator.locks,STORAGE_KEY);assert.ok(lease.held());
 const values=new Map(),storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),get length(){return values.size;},key:i=>[...values.keys()][i]??null};
 const journal=createSessionStore(storage,STORAGE_KEY,lease.held);let run=journal.initial,now=0;
 try{
  for(const type of ['power','mount']){const r=applyDurably(run,{type,now:now+=1800},journal);assert.ok(r.ok);run=r.session;rig.advance(run.device,now);}
  const old=rig.payload.children.map(o=>o.geometry),oldCounts=old.map(()=>0);
  old.forEach((g,i)=>g.addEventListener('dispose',()=>oldCounts[i]++));
  const r=applyDurably(run,{type:'trial',now:now+=1800},journal);assert.ok(r.ok);run=r.session;
  const raw=storage.getItem(STORAGE_KEY),bank=JSON.stringify(journal.programBank());
  armed=true;assert.throws(()=>rig.advance(run.device,now),/test-only second payload/);armed=false;
  assert.deepEqual(oldCounts,[1,1,1,1]);assert.equal(constructed.size,2);assert.deepEqual([...constructed.values()],[1,1]);
  assert.equal(rig.payload.children.length,0);assert.equal(storage.getItem(STORAGE_KEY),raw);assert.equal(JSON.stringify(journal.programBank()),bank);assert.ok(journal.matchesCurrent(run));
  rig.advance(run.device,now+1800);assert.equal(rig.payload.children.length,7);assert.equal(storage.getItem(STORAGE_KEY),raw);
 }finally{armed=false;rig.dispose();lease.release();}
});

test('actual settled native jog rejects stale cap and explicit fixture matrices before the private nearest-source contact only',async()=>{
 const root=await vendorRoot(true),scene=new T.Scene();scene.add(root);
 const rig=createNativeRig(T,root),lease=await acquireEditorLease(navigator.locks,STORAGE_KEY);assert.ok(lease.held());
 const values=new Map(),storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),get length(){return values.size;},key:i=>[...values.keys()][i]??null};
 const journal=createSessionStore(storage,STORAGE_KEY,lease.held);let run=journal.initial,now=0;
 try{
  rig.restoreParkedPose(run.device,now);
  for(const type of ['power','mount']){
   const q=applyDurably(run,{type,now:now+=1800},journal);assert.ok(q.ok,q.notice);run=q.session;rig.advance(run.device,now);
  }
  rig.advance(run.device,now+=1800);scene.updateMatrixWorld(true);
  const view=rig.manualHandSource(),cap=view.slider,old=witness(T,scene,root,cap,0);
  assert.equal(view.contact(old.ray).object,cap);
  const oldMatrix=cap.matrixWorld.elements.slice(),oldMouse=rig.parts.mouse.position.clone();
  const jog=applyDurably(run,{type:'jog',step:[2000,0],now:now+=1800,poseReady:rig.headMotionReady(run.device)},journal);
  assert.ok(jog.ok,jog.notice);run=jog.session;
  // Actual mechanism advancement without any render/scene matrix refresh.
  rig.advance(run.device,now);rig.advance(run.device,now+=1800);
  assert.ok(Math.abs(rig.parts.mouse.position.x-oldMouse.x-.012)<1e-8);
  assert.deepEqual(cap.matrixWorld.elements,oldMatrix,'genuine old descendant matrix has not yet been refreshed');
  const raw=storage.getItem(STORAGE_KEY),bank=JSON.stringify(journal.programBank());
  assert.equal(view.contact(old.ray),null,'old ray must not hit the moved source cap');
  assert.notDeepEqual(cap.matrixWorld.elements,oldMatrix);
  const currentRay=sourceRay(T,root,cap,0),observed=view.contact(currentRay);
  assert.equal(observed.object,cap);assert.ok(observed.point.distanceTo(old.first.point)>.01);
  // Real explicitly supplied fixture is moved into the current ray with
  // its old world matrix still away; the private ray must refresh it too.
  const blocker=new T.Mesh(new T.BoxGeometry(.001,.001,.001),new T.MeshStandardMaterial());
  scene.add(blocker);blocker.position.set(1,1,1);scene.updateMatrixWorld(true);
  const blockerOld=blocker.matrixWorld.elements.slice();
  blocker.position.copy(observed.point).addScaledVector(currentRay.ray.direction,-.001);
  assert.deepEqual(blocker.matrixWorld.elements,blockerOld);
  assert.equal(view.contact(currentRay,[blocker]),null);
  assert.notDeepEqual(blocker.matrixWorld.elements,blockerOld);
  blocker.position.set(1,1,1);assert.equal(view.contact(currentRay,[blocker]).object,cap);
  const other=new T.Scene();other.add(blocker);assert.equal(view.contact(currentRay,[blocker]),null);scene.add(blocker);
  // A source motion during the genuine ray calls must not be reinterpreted
  // as a positive under their old current-transform witness.
  const originalRaycast=blocker.raycast,mouse=rig.parts.mouse.position.clone();let moved=0;
  blocker.raycast=function(...args){if(!moved++){rig.parts.mouse.position.x+=.012;}return originalRaycast.apply(this,args);};
  assert.equal(view.contact(currentRay,[blocker]),null);assert.ok(moved>0);
  rig.parts.mouse.position.copy(mouse);delete blocker.raycast;
  assert.equal(view.contact(currentRay,[blocker]).object,cap);
  blocker.removeFromParent();blocker.geometry.dispose();blocker.material.dispose();
  assert.equal(storage.getItem(STORAGE_KEY),raw);assert.equal(JSON.stringify(journal.programBank()),bank);
  assert.equal(run.device.assembly.revision,0);assert.ok(journal.matchesCurrent(run));
 }finally{rig.dispose();lease.release();}
});
