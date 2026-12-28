// Local pinned GLTF source-root identity prerequisite only.
// No live Palace wiring, generic registration, subtree/geometry coverage,
// input authority, renderer/GPU or scene/cache mutation.
import {Group,Scene} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {sourceChildren,sourceOwn,sourceSceneRoot,sourceOwnVisible} from './scene-source-membership.js';

const fileRoot='/models/crystal-palace-vr/';
const pinned=Object.freeze({
 palace:Object.freeze({file:'palace-detail.glb',size:2596824,sha:'1b359c7ec811244d21f7d6726d061fbba8108d0ef1543f5fbcfc180e8afd5701',git:'32a9749cb198ad9256695c1cd000bab12721ee02',roots:42,nodes:47,meshes:42}),
 machines:Object.freeze({file:'machines-grab.glb',size:1992228,sha:'4edbc4e8d0f84a6d4dbf6ddb51569d303de2164e95550609f615d300fc0d6a90',git:'5484b2f3cad534bc111e504722612ce3ea7a92a4',roots:32,nodes:792,meshes:241})
});
const parseAsync=GLTFLoader.prototype.parseAsync,parse=GLTFLoader.prototype.parse,setMeshoptDecoder=GLTFLoader.prototype.setMeshoptDecoder;
const fixedLength=Object.getOwnPropertyDescriptor(ArrayBuffer.prototype,'byteLength').get;
const resizable=Object.getOwnPropertyDescriptor(ArrayBuffer.prototype,'resizable')?.get;
const stock=()=>[['parseAsync',parseAsync],['parse',parse],['setMeshoptDecoder',setMeshoptDecoder]].every(([k,v])=>Object.getOwnPropertyDescriptor(GLTFLoader.prototype,k)?.value===v);
function privateBytes(bytes,size){
 try{
  if(Object.getPrototypeOf(bytes??{})!==ArrayBuffer.prototype||Reflect.ownKeys(bytes).length!==0||fixedLength.call(bytes)!==size||resizable?.call(bytes)===true)return null;
  const copy=new ArrayBuffer(size),src=new Uint8Array(bytes),dst=new Uint8Array(copy);
  for(let i=0;i<size;i++)dst[i]=src[i];return copy;
 }catch{return null;}
}
const owners=new WeakMap(),loaderOwners=new WeakMap();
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
export async function parsePinnedPalaceSourceRoot(id,urlValue,bytes,scene){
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
 return rootHandle(id,url,p,decoded,scene);
}
function rootHandle(id,url,p,decoded,scene){
 const {root,parser,rows}=decoded,associations=parser.associations;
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
 owners.set(result,Object.freeze({scene,observeCurrent}));return result;
}
export function observePinnedPalaceSourceRoot(owner,scene){
 try{const q=owners.get(owner);return q?.scene===scene?q.observeCurrent():null;}catch{return null;}
}

// QA-only source producer of the existing shared Palace loader. The same
// actual loader also remains available for ordinary nested machine loads.
// Root provenance accepts no caller-supplied root or parser registration.
export function createObservedPalaceSourceLoader(scene){
 if(Object.getPrototypeOf(scene??{})!==Scene.prototype||sourceOwn(scene,'parent')!==null||!stock())throw Error('Current Palace QA source loader unavailable.');
 const loader=new GLTFLoader();setMeshoptDecoder.call(loader,MeshoptDecoder);
 const current=()=>stock()&&loader.parseAsync===parseAsync&&loader.parse===parse&&loader.meshoptDecoder===MeshoptDecoder;
 const records=new Map(),calls=new Map();let retired=false;
 async function parseModel(id,url,bytes){
  if(retired||!current())throw Error('Current Palace QA source loader changed.');
  const p=typeof id==='string'&&Object.hasOwn(pinned,id)?pinned[id]:null,approved=p?approvedURL(id,url):null;
  let copy=approved?privateBytes(bytes,p.size):null,sha=null,reason=approved?'source-bytes-unsupported':'source-url-unapproved';
  if(copy){try{sha=hex(await crypto.subtle.digest('SHA-256',copy));reason=sha===p.sha?null:'source-digest-mismatch';}catch{reason='source-digest-unavailable';}}
  if(retired||!current())throw Error('Current Palace QA source loader changed.');
  // One real stock parse. Unapproved URL/digest must still get its original
  // bytes, not a retry or substituted known asset.
  if(p)calls.set(id,(calls.get(id)??0)+1);
  const gltf=await parseAsync.call(loader,reason===null?copy:bytes,new URL('.',url).href);
  let handle=null;
  if(reason===null&&!retired&&current()){
   try{const decoded=parserRoots(gltf,p);
    if(decoded)handle=rootHandle(id,approved,p,decoded,scene);else reason='source-parser-association-unavailable';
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
 loaderOwners.set(result,{scene,observe});return result;
}
export function observePalaceGltfProducer(owner,scene){
 try{const q=loaderOwners.get(owner);return q?.scene===scene?q.observe():null;}catch{return null;}
}
