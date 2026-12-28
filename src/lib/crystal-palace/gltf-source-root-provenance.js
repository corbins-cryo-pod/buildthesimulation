// Local pinned GLTF source-root identity prerequisite only.
// No live Palace wiring, generic registration, subtree/geometry coverage,
// input authority, renderer/GPU or scene/cache mutation.
import {Group,Scene} from 'three';
import * as T from 'three';
import {observeOriginalOverviewBinding,observeOriginalOverviewStatus} from './equipment-targets.js';
import {captureOriginalNominalStockMesh,inspectNominalStockLocalTransform} from './original-08-01-nominal-source.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {sourceChildren,sourceOwn,sourceSceneRoot,sourceOwnVisible} from './scene-source-membership.js';

const fileRoot='/models/crystal-palace-vr/';
const pinned=Object.freeze({
 palace:Object.freeze({file:'palace-detail.glb',size:2596824,sha:'1b359c7ec811244d21f7d6726d061fbba8108d0ef1543f5fbcfc180e8afd5701',git:'32a9749cb198ad9256695c1cd000bab12721ee02',roots:42,nodes:47,meshes:42}),
 machines:Object.freeze({file:'machines-grab.glb',size:1992228,sha:'4edbc4e8d0f84a6d4dbf6ddb51569d303de2164e95550609f615d300fc0d6a90',git:'5484b2f3cad534bc111e504722612ce3ea7a92a4',roots:32,nodes:792,meshes:241})
});
const parseAsync=GLTFLoader.prototype.parseAsync,parse=GLTFLoader.prototype.parse,setMeshoptDecoder=GLTFLoader.prototype.setMeshoptDecoder,register=GLTFLoader.prototype.register;
const fixedLength=Object.getOwnPropertyDescriptor(ArrayBuffer.prototype,'byteLength').get;
const resizable=Object.getOwnPropertyDescriptor(ArrayBuffer.prototype,'resizable')?.get;
const stock=()=>[['parseAsync',parseAsync],['parse',parse],['setMeshoptDecoder',setMeshoptDecoder],['register',register]].every(([k,v])=>Object.getOwnPropertyDescriptor(GLTFLoader.prototype,k)?.value===v);
function privateBytes(bytes,size){
 try{
  if(Object.getPrototypeOf(bytes??{})!==ArrayBuffer.prototype||Reflect.ownKeys(bytes).length!==0||fixedLength.call(bytes)!==size||resizable?.call(bytes)===true)return null;
  const copy=new ArrayBuffer(size),src=new Uint8Array(bytes),dst=new Uint8Array(copy);
  for(let i=0;i<size;i++)dst[i]=src[i];return copy;
 }catch{return null;}
}
const owners=new WeakMap(),loaderOwners=new WeakMap();
// The actual existing source-created shared loader is branded at creation,
// before it is returned to ordinary callers. No supplied loader can register.
const workingStockLoaders=new WeakMap();
function dataArray(a,n){
 if(!Array.isArray(a)||Object.getPrototypeOf(a)!==Array.prototype||sourceOwn(a,'length')!==n||Reflect.ownKeys(a).length!==n+1)return null;
 const values=[];for(let i=0;i<n;i++){const v=sourceOwn(a,String(i));if(v===undefined)return null;values.push(v);}return values;
}
function recordWorkingStockLoader(loader){
 const plugins=sourceOwn(loader,'pluginCallbacks'),callbacks=dataArray(plugins,17);
 const keys=['manager','crossOrigin','withCredentials','path','resourcePath','requestHeader','dracoLoader','ktx2Loader','meshoptDecoder'];
 const config=keys.map(k=>sourceOwn(loader,k)),header=config[5];
 if(!callbacks||callbacks.some(v=>typeof v!=='function')||!header||Object.getPrototypeOf(header)!==Object.prototype||Reflect.ownKeys(header).length!==0)return;
 workingStockLoaders.set(loader,{plugins,callbacks,keys,config,header});
}
export function isSourceCreatedWorkingStockLoader(loader){
 try{
  const q=workingStockLoaders.get(loader),plugins=sourceOwn(loader,'pluginCallbacks');
  if(!q||!stock()||Object.getPrototypeOf(loader)!==GLTFLoader.prototype||plugins!==q.plugins||q.keys.some((k,i)=>sourceOwn(loader,k)!==q.config[i])||
    Reflect.ownKeys(q.header).length!==0||['parseAsync','parse','register','setMeshoptDecoder'].some(k=>Object.hasOwn(loader,k)))return false;
  const callbacks=dataArray(plugins,17);return !!callbacks&&callbacks.every((v,i)=>v===q.callbacks[i]);
 }catch{return false;}
}

// Only the one original pinned cell/station/mesh association audited here.
// Other overview equipment and replacement/high-detail/covered versions
// remain unknown. This is not a full-root or rendered visibility proof.
function capture08_01(decoded,scene,{frameOwner=null,lightingOwner=null}={}){
 try{
  const {root,parser,rows}=decoded,associations=parser.associations;
  const cell=rows.find(r=>r.nodeIndex===787)?.node;if(!cell)return null;
  const child=(parent,id)=>sourceChildren(parent)?.find(n=>sourceOwn(associations.get(n),'nodes')===id);
  const station=child(cell,776),assembly=child(station,783),mesh=child(assembly,769);
  if(!station||!assembly||!mesh||sourceOwn(associations.get(mesh),'meshes')!==235||
     sourceChildren(station)?.length!==1||sourceChildren(assembly)?.length!==1||sourceChildren(mesh)?.length!==0)return null;
  const userData=sourceOwn(station,'userData'),basis=sourceOwn(userData,'equipmentBasis'),localBounds=sourceOwn(userData,'equipmentLocalBounds');
  const authoredBasis=dataArray(basis,16),authoredBounds=dataArray(localBounds,6);
  if(!authoredBasis||!authoredBounds||![...authoredBasis,...authoredBounds].every(Number.isFinite))return null;
  const authoredCurrent=()=>sourceOwn(station,'userData')===userData&&sourceOwn(userData,'equipmentBasis')===basis&&sourceOwn(userData,'equipmentLocalBounds')===localBounds&&
    [dataArray(basis,16),dataArray(localBounds,6)].every((a,i)=>a&&a.every((v,j)=>Object.is(v,[authoredBasis,authoredBounds][i][j])));
  const nodes=[scene,root,cell,station,assembly,mesh],classes=[T.Scene,T.Group,T.Object3D,T.Object3D,T.Object3D,T.Mesh];
  const exactClasses=()=>nodes.every((n,i)=>Object.getPrototypeOf(n)===classes[i].prototype&&
    (i===5||!['isMesh','isInstancedMesh','isSkinnedMesh','isBatchedMesh','geometry','instanceMatrix','skeleton'].some(k=>Object.hasOwn(n,k))));
  if(!exactClasses())return null;
  const original=nodes.map((n,i)=>inspectNominalStockLocalTransform(T,n,i===0?frameOwner:null));
  if(original.some(r=>!r))return null;
  const sourceMesh=captureOriginalNominalStockMesh(T,mesh,scene,lightingOwner),initial=sourceMesh?.initial;if(!initial||initial.positions!==635||initial.indexReferences!==2622||initial.triangles!==874)return null;
  const children=[cell,station,assembly,mesh].map(sourceChildren),assoc=[cell,station,assembly,mesh].map(n=>associations.get(n));
  if(children.some(r=>!r)||assoc.some(a=>!a))return null;
  const stationWorld=new T.Matrix4();
  for(const r of original.slice(0,4))stationWorld.multiply(new T.Matrix4().fromArray(r.matrix));
  const same=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((v,i)=>Object.is(v,b[i])||v===b[i]);
  const currentPath=()=>parser.associations===associations&&sourceSceneRoot(scene,root)&&exactClasses()&&
       [cell,station,assembly,mesh].every((n,i)=>associations.get(n)===assoc[i]&&sourceOwn(assoc[i],'nodes')===[787,776,783,769][i]&&same(sourceChildren(n),children[i]))&&sourceOwn(assoc[3],'meshes')===235;
  const observe=(targets,origin,endpoint,layerMask)=>{
   try{
    if(!Array.isArray(origin)||!Array.isArray(endpoint)||Reflect.ownKeys(origin).length!==4||Reflect.ownKeys(endpoint).length!==4||
      ![0,1,2].every(i=>Number.isFinite(sourceOwn(origin,String(i)))&&Number.isFinite(sourceOwn(endpoint,String(i))))||
      !Number.isInteger(layerMask)||layerMask< -2147483648||layerMask>4294967295||(layerMask|0)===0)return null;
    const a=new T.Vector3(sourceOwn(origin,'0'),sourceOwn(origin,'1'),sourceOwn(origin,'2')),
      b=new T.Vector3(sourceOwn(endpoint,'0'),sourceOwn(endpoint,'1'),sourceOwn(endpoint,'2')),len=a.distanceTo(b);
    if(len<=1e-9||len>.054+1e-9)return null;
    const rep=observeOriginalOverviewBinding(targets,root,station,mesh,'08-01');
    if(!rep||!same(rep.originalWorld,stationWorld.elements))return null;
    if(parser.associations!==associations||!sourceSceneRoot(scene,root)||
       ![cell,station,assembly,mesh].every((n,i)=>associations.get(n)===assoc[i]&&sourceOwn(assoc[i],'nodes')===[787,776,783,769][i]&&
          same(sourceChildren(n),children[i]))||sourceOwn(assoc[3],'meshes')!==235)return null;
    if(!exactClasses())return null;
    const current=nodes.map((n,i)=>inspectNominalStockLocalTransform(T,n,i===0?frameOwner:null));
    if(current.some(r=>!r||!r.visible)||!(current[5].layerMask&layerMask)||
      current.some((r,i)=>r.layerMask!==original[i].layerMask||!same(r.matrix,i===3?rep.expectedLocal:original[i].matrix)))return null;
    const q=sourceMesh.observe();if(!q)return null;
    const world=new T.Matrix4();for(const r of current)world.multiply(new T.Matrix4().fromArray(r.matrix));
    // Guarded affine current world transform of the complete original
    // indexed bound; no cached matrixWorld nor boundingBox read/update.
    const box=new T.Box3(new T.Vector3(...q.localBox.slice(0,3)),new T.Vector3(...q.localBox.slice(3))).applyMatrix4(world).expandByScalar(1e-7);
    const corridor=new T.Box3().setFromPoints([a,b]).expandByScalar(1e-7);
    const far=!box.intersectsBox(corridor);
    return Object.freeze({kind:'original-08-01-nominal-source-bound',station:'08-01',nodeIndex:776,meshNodeIndex:769,meshIndex:235,
       positions:q.positions,indexReferences:q.indexReferences,triangles:q.triangles,assetSha256:pinned.machines.sha,
       worldMatrix:Object.freeze(world.toArray()),worldBox:Object.freeze([...box.min.toArray(),...box.max.toArray()]),
       object:mesh,far,nominalSourceOnly:true,materialHook:q.materialHook,fragmentProbe:q.fragmentProbe,renderedVisibilityVerified:false,actualUploadVerified:false,completeScene:false,inputAuthority:false,operationQualified:false});
   }catch{return null;}
  };
  function describe(targets){
   try{
    if(!currentPath()||!authoredCurrent())return null;
    const status=observeOriginalOverviewStatus(targets,root,station,mesh);
    const current=nodes.map((n,i)=>inspectNominalStockLocalTransform(T,n,i===0?frameOwner:null));
    if(!status||current.some(r=>!r))return null;
    const source=sourceMesh.observe();
    const currentStationWorld=new T.Matrix4();for(const r of current.slice(0,4))currentStationWorld.multiply(new T.Matrix4().fromArray(r.matrix));
    return Object.freeze({root,cell,station,mesh,sourceIndices:Object.freeze([787,776,783,769,235]),assetSha256:pinned.machines.sha,
      authoredPlacement:Object.freeze({basis:Object.freeze(authoredBasis.slice()),localBounds:Object.freeze(authoredBounds.slice())}),
      registeredPlacement:Object.freeze({originalStationWorld:Object.freeze(stationWorld.toArray()),currentStationWorld:Object.freeze(currentStationWorld.toArray()),registeredDelta:status.registeredDelta,homeDelta:status.homeDelta}),
      covered:status.covered,representations:status.representations,held:status.held,articulated:status.articulated,
      placementCurrent:same(status.originalWorld,stationWorld.elements)&&same(current[3].matrix,status.expectedLocal)&&current.every((r,i)=>i===3||same(r.matrix,original[i].matrix)),
      visibleFlags:Object.freeze(current.map(r=>r.visible)),layerMasks:Object.freeze(current.map(r=>r.layerMask)),
      materialHook:source?.materialHook??null,fragmentProbe:source?.fragmentProbe??null});
   }catch{return null;}
  }
  return Object.freeze({observe,describe});
 }catch{return null;}
}


const hex=buffer=>Array.from(new Uint8Array(buffer),b=>b.toString(16).padStart(2,'0')).join('');
const scope={kind:'pinned-gltf-source-root-identity',scope:'source-provenance-only',sourceTransformVerified:false,subtreeCoverage:false,geometryVerified:false,renderedVisibilityVerified:false,actualUploadVerified:false,completeScene:false,inputAuthority:false,operationQualified:false};
function approvedURL(id,value){
 if(typeof value!=='string')return null;
 try{
  const url=new URL(value),p=pinned[id],loopback=url.protocol==='http:'&&['127.0.0.1','localhost'].includes(url.hostname);
  if(url.href!==value||!(url.origin==='https://buildthesimulation.com'||loopback)||url.username||url.password||url.hash||
    url.pathname!==fileRoot+p.file||url.search!=='?v=atrium1')return null;
  return url;
 }catch{return null;}
}
function parserRoots(gltf,p){
 const root=gltf.scene,parser=gltf.parser,children=sourceChildren(root);
 if(Object.getPrototypeOf(root)!==Group.prototype||sourceOwn(root,'parent')!==null||!children||children.length!==p.roots||
   sourceOwnVisible(root)===null||!parser||!(parser.associations instanceof Map))return null;
 const json=parser.json,expected=json?.scenes?.[json.scene??0]?.nodes;
 if(!Array.isArray(expected)||expected.length!==p.roots||json.nodes.length!==p.nodes||json.meshes.length!==p.meshes)return null;
 const rows=children.map((node,i)=>{
  const association=parser.associations.get(node);
  if(!association||association.nodes!==expected[i]||sourceOwnVisible(node)===null)return null;
  return Object.freeze({node,association,nodeIndex:expected[i]});
 });
 return rows.every(Boolean)?{root,parser,rows:Object.freeze(rows)}:null;
}
// A new actual stock parser is created here; callers may supply bytes,
// an explicit supported source URL and intended scene only, never a
// parser, root, registration, association, or verifier.
export async function parsePinnedPalaceSourceRoot(id,urlValue,bytes,scene,{lightingOwner=null}={}){
 if(typeof id!=='string'||!Object.hasOwn(pinned,id)||Object.getPrototypeOf(scene??{})!==Scene.prototype||sourceOwn(scene,'parent')!==null||
   Object.getPrototypeOf(bytes??{})!==ArrayBuffer.prototype)return null;
 const p=pinned[id],url=approvedURL(id,urlValue);
 if(!url||!stock())return null;
 // Copy exactly once before the first await; hash and parse same private bytes.
 const copy=privateBytes(bytes,p.size);if(!copy)return null;
 if(hex(await crypto.subtle.digest('SHA-256',copy))!==p.sha||!stock()||sourceOwn(scene,'parent')!==null)return null;
 const loader=new GLTFLoader();setMeshoptDecoder.call(loader,MeshoptDecoder);
 if(!stock()||loader.parseAsync!==parseAsync||loader.parse!==parse||loader.meshoptDecoder!==MeshoptDecoder)return null;
 const gltf=await parseAsync.call(loader,copy,new URL('.',url).href);
 if(!stock()||loader.parseAsync!==parseAsync||loader.parse!==parse||loader.meshoptDecoder!==MeshoptDecoder)return null;
 const decoded=parserRoots(gltf,p);if(!decoded)throw Error('Exact pinned GLTF scene-source parser association unavailable.');
 return rootHandle(id,url,p,decoded,scene,{lightingOwner});
}
function rootHandle(id,url,p,decoded,scene,machine08Source=null){
 const {root,parser,rows}=decoded,associations=parser.associations;
 const observe08=id==='machines'&&machine08Source!==null?capture08_01(decoded,scene,machine08Source):null;
 let attached=false,retired=false;
 const observeCurrent=()=>{
  if(retired)return null;
  const children=sourceChildren(root);
  // Only the exact raw direct source children are covered. Future normal
  // preparation additions remain unknown pending separate source authority.
  if(!children||children.length!==rows.length||!rows.every((r,i)=>children[i]===r.node&&sourceOwnVisible(r.node)!==null&&
    parser.associations===associations&&associations.get(r.node)===r.association&&r.association.nodes===r.nodeIndex)||
    !sourceSceneRoot(scene,root)){
   if(attached)retired=true;return null;
  }
  attached=true;
  return Object.freeze({...scope,source:id,assetSha256:p.sha,assetGitBlob:p.git,sourceURL:url.href,object:root,visible:sourceOwnVisible(root),
    directSourceChildren:Object.freeze(rows.map(r=>Object.freeze({object:r.node,nodeIndex:r.nodeIndex,visible:sourceOwnVisible(r.node)}))),rootOwnershipOnly:true});
 };
 const result=Object.freeze({root,retire(){retired=true;}});
 owners.set(result,Object.freeze({scene,observeCurrent,observe08}));return result;
}
export function observePinnedPalaceSourceRoot(owner,scene){
 try{const q=owners.get(owner);return q?.scene===scene?q.observeCurrent():null;}catch{return null;}
}

// QA-only source producer of the existing shared Palace loader. The same
// actual loader also remains available for ordinary nested machine loads.
// Root provenance accepts no caller-supplied root or parser registration.
export function createObservedPalaceSourceLoader(scene,{machine08QAOwner=null,lightingOwner=null}={}){
 // Optional dormant source prerequisite only. Without both actual owners
 // the existing observed root loader has no machine-bound capture path.
 const machine08Source=machine08QAOwner!==null&&lightingOwner!==null?
  Object.freeze({frameOwner:machine08QAOwner,lightingOwner}):null;
 if(Object.getPrototypeOf(scene??{})!==Scene.prototype||sourceOwn(scene,'parent')!==null||!stock())throw Error('Current Palace QA source loader unavailable.');
 const loader=new GLTFLoader();setMeshoptDecoder.call(loader,MeshoptDecoder);
 recordWorkingStockLoader(loader);
 const current=()=>stock()&&loader.parseAsync===parseAsync&&loader.parse===parse&&loader.meshoptDecoder===MeshoptDecoder;
 const records=new Map(),calls=new Map();let retired=false;
 async function parseModel(id,url,bytes){
  if(retired||!current())throw Error('Current Palace QA source loader changed.');
  const p=typeof id==='string'&&Object.hasOwn(pinned,id)?pinned[id]:null,approved=p?approvedURL(id,url):null;
  let copy=approved&&isSourceCreatedWorkingStockLoader(loader)?privateBytes(bytes,p.size):null,sha=null,reason=approved?'source-bytes-or-loader-unsupported':'source-url-unapproved';
  if(copy){try{sha=hex(await crypto.subtle.digest('SHA-256',copy));reason=sha===p.sha?null:'source-digest-mismatch';}catch{reason='source-digest-unavailable';}}
  if(retired||!current())throw Error('Current Palace QA source loader changed.');
  if(reason===null&&!isSourceCreatedWorkingStockLoader(loader))reason='source-loader-customized';
  // One real stock parse. Unapproved URL/digest must still get its original
  // bytes, not a retry or substituted known asset.
  if(p)calls.set(id,(calls.get(id)??0)+1);
  const gltf=await parseAsync.call(loader,reason===null?copy:bytes,new URL('.',url).href);
  let handle=null;
  if(reason===null&&!retired&&current()&&isSourceCreatedWorkingStockLoader(loader)){
   try{const decoded=parserRoots(gltf,p);
    if(decoded)handle=rootHandle(id,approved,p,decoded,scene,machine08Source);else reason='source-parser-association-unavailable';
   }catch{reason='source-parser-association-unavailable';}
  }else if(reason===null)reason='source-loader-changed-after-parse';
  const old=records.get(id);if(old?.handle)old.handle.retire();
  if(p)records.set(id,{id,url,sha,handle,object:gltf.scene,reason,attached:false});
  return gltf;
 }
 function observeAttached(id){
  const q=records.get(id);if(!q||retired)return false;
  if(!sourceSceneRoot(scene,q.object)){q.reason='source-root-not-direct-attached';q.handle?.retire();return false;}
  q.attached=true;
  if(q.handle&&!observePinnedPalaceSourceRoot(q.handle,scene)){q.handle.retire();q.reason='source-root-preparation-association-changed';}
  return true;
 }
 function observe(){
  if(retired||!current())return null;
  return Object.freeze(['palace','machines'].map(id=>{
   const q=records.get(id);
   if(!q)return Object.freeze({id,status:'not-loaded',url:null,sha:null,object:null,source:null,reason:'source-not-loaded',parseCount:calls.get(id)??0});
   const source=q.attached&&q.handle?observePinnedPalaceSourceRoot(q.handle,scene):null;
   if(q.handle&&q.attached&&!source){q.handle.retire();q.reason=q.reason??'source-root-current-association-unavailable';}
   return Object.freeze({id,status:source?'source-observed':'source-unknown',url:q.url,sha:q.sha,object:q.object,source,reason:source?null:q.reason??'source-root-not-direct-attached',parseCount:calls.get(id)??0});
  }));
 }
 const result=Object.freeze({loader,parseModel,observeAttached,retire(){retired=true;for(const q of records.values())q.handle?.retire();}});
 loaderOwners.set(result,{scene,observe,observe08(targets,origin,endpoint,layerMask){
  if(retired||!current()||machine08Source===null)return null;
  const q=records.get('machines');
  return q?.attached&&q.handle?observePinnedOriginal08_01Bound(q.handle,scene,targets,origin,endpoint,layerMask):null;
 },describe08(targets){
  if(retired||!current()||machine08Source===null)return null;
  const q=records.get('machines'),h=q?.attached&&q.handle?owners.get(q.handle):null;
  return h?.observeCurrent()?h.observe08?.describe(targets)??null:null;
 }});return result;
}
export function observePalaceGltfProducer(owner,scene){
 try{const q=loaderOwners.get(owner);return q?.scene===scene?q.observe():null;}catch{return null;}
}

export function observePinnedOriginal08_01Bound(owner,scene,targets,origin,endpoint,layerMask=1){
 try{const q=owners.get(owner);return q?.scene===scene&&q.observeCurrent()?q.observe08?.observe(targets,origin,endpoint,layerMask)??null:null;}catch{return null;}
}
export function observePalaceGltfOriginal08_01Bound(owner,scene,targets,origin,endpoint,layerMask=1){
 try{const q=loaderOwners.get(owner);return q?.scene===scene?q.observe08(targets,origin,endpoint,layerMask):null;}catch{return null;}
}

export function describePalaceGltfOriginal08_01(owner,scene,targets){
 try{const q=loaderOwners.get(owner);return q?.scene===scene?q.describe08(targets):null;}catch{return null;}
}

export function describePinnedOriginal08_01(owner,scene,targets){
 try{const q=owners.get(owner);return q?.scene===scene&&q.observeCurrent()?q.observe08?.describe(targets)??null:null;}catch{return null;}
}
