// Local source-only 08-01 resting WorkingDetail prerequisite. Private exact
// decoder and real source membership; no lamp/renderer/current pixels,
// hand, contact, complete scene, lease, input or operation authority.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {isSourceCreatedWorkingStockLoader} from './gltf-source-root-provenance.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {captureExactRestGeometry,inspectNominalStockLocalTransform} from './original-08-01-nominal-source.js';
import {sourceOwn,sourceChildren,sourceSceneRoot,sourcePathToRoot} from './scene-source-membership.js';
import {observeOwnedLampScene,observeOwnedWorking08NominalVertexHook} from './palace-lamps.js';
import {hasStockMaterialHookChain,observedMaterialHook} from './palace-probes.js';
import {observeOwnedNominalFinishHook,observeCapturedNominalFinishPredecessor} from './palace-finishes.js';

export const WORKING08_SOURCE=Object.freeze({path:'/simulations/crystal-palace/working-models/08-01.glb.gz',
 gzipBytes:232700,gzipSha:'6fc1d517fda1c9aecb3dfb2b0e8d010ecfe46c37af177ee8fe759b842c746bb7',
 glbBytes:1400244,glbSha:'53f5935bcd0375f195e01e3055b94ba803167e96c543a1343056581cdcc9262b'});
const finishProfiles=new Map([[0,'enamel'],[1,'steel'],[2,'enamel'],[4,'steel'],[6,'enamel'],[9,'enamel'],[10,'enamel']]);
const expectedBatches=new Map([[0,[23,13488]],[1,[79,30780]],[2,[8,4512]],[3,[4,5508]],[4,[32,9408]],[6,[8,3483]],[9,[3,828]]]);
const parseAsync=GLTFLoader.prototype.parseAsync,parse=GLTFLoader.prototype.parse;
const owners=new WeakMap(),finishRoots=new WeakMap(),finishLampReceipts=new WeakMap(),observedRestReceipts=new WeakMap();
export function observeRestReceiptIdentities(receipt){return observedRestReceipts.get(receipt)??null;}
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
const digest=async b=>hex(await crypto.subtle.digest('SHA-256',b));
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i]);
const identity=new T.Matrix4().toArray();
function method(o,k){for(let p=o;p;p=Object.getPrototypeOf(p)){const d=Object.getOwnPropertyDescriptor(p,k);if(d)return Object.hasOwn(d,'value')?d.value:null;}return null;}
const loaderStock=loader=>isSourceCreatedWorkingStockLoader(loader)&&Object.getPrototypeOf(loader??{})===GLTFLoader.prototype&&method(loader,'parseAsync')===parseAsync&&method(loader,'parse')===parse&&sourceOwn(loader,'meshoptDecoder')===MeshoptDecoder;
function approved(url){
 try{const u=new URL(url);return u.href===url&&u.pathname===WORKING08_SOURCE.path&&!u.search&&!u.hash&&!u.username&&!u.password&&
  (u.origin==='https://buildthesimulation.com'||u.protocol==='http:'&&['127.0.0.1','localhost'].includes(u.hostname));}catch{return false;}
}
const byteLength=Object.getOwnPropertyDescriptor(ArrayBuffer.prototype,'byteLength').get,resizable=Object.getOwnPropertyDescriptor(ArrayBuffer.prototype,'resizable')?.get;
function copyExact(b){
 try{if(Object.getPrototypeOf(b??{})!==ArrayBuffer.prototype||Reflect.ownKeys(b).length!==0||resizable?.call(b)===true)return null;
  const n=byteLength.call(b);if(n!==WORKING08_SOURCE.gzipBytes&&n!==WORKING08_SOURCE.glbBytes)return null;
  const c=new ArrayBuffer(n),a=new Uint8Array(b),z=new Uint8Array(c);for(let i=0;i<n;i++)z[i]=a[i];return c;
 }catch{return null;}
}
function materialOpaque(m){
 if(Object.getPrototypeOf(m)!==T.MeshStandardMaterial.prototype)return false;
 const props={visible:true,transparent:false,opacity:1,alphaMap:null,_alphaTest:0,alphaHash:false,displacementMap:null,wireframe:false,depthTest:true,depthWrite:true,colorWrite:true,stencilWrite:false,polygonOffset:false,
  depthFunc:T.LessEqualDepth,blending:T.NormalBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation,
  blendSrcAlpha:null,blendDstAlpha:null,blendEquationAlpha:null,alphaToCoverage:false,premultipliedAlpha:false,forceSinglePass:false,clipIntersection:false,clipShadows:false};
 const clipping=sourceOwn(m,'clippingPlanes'),defs=sourceOwn(m,'defines');
 return Object.entries(props).every(([k,v])=>sourceOwn(m,k)===v)&&!Object.hasOwn(m,'alphaTest')&&[T.FrontSide,T.BackSide,T.DoubleSide].includes(sourceOwn(m,'side'))&&
  (clipping===null||Array.isArray(clipping)&&Reflect.ownKeys(clipping).length===1&&clipping.length===0)&&
  Object.getPrototypeOf(defs??{})===Object.prototype&&Reflect.ownKeys(defs).length===1&&sourceOwn(defs,'STANDARD')==='';
}
function capture(gltf){
 const root=gltf.scene,parser=gltf.parser,children=sourceChildren(root),associations=parser.associations;
 if(Object.getPrototypeOf(root)!==T.Group.prototype||!children||children.length!==164||sourceOwn(root,'parent')!==null||
    !same(parser.json.scenes[parser.json.scene??0].nodes,Array.from({length:164},(_,i)=>i))||
    parser.json.nodes.length!==164||parser.json.meshes.length!==164||parser.json.materials.length!==12)return null;
 const tr=inspectNominalStockLocalTransform(T,root);if(!tr||!same(tr.matrix,identity)||!tr.visible||tr.layerMask!==1)return null;
 const materials=new Map(),rows=[];
 for(let i=0;i<children.length;i++){
  const node=children[i],assoc=associations.get(node),mat=sourceOwn(node,'material'),matAssoc=associations.get(mat),id=sourceOwn(matAssoc,'materials');
  if(sourceOwn(assoc,'nodes')!==i||sourceOwn(assoc,'meshes')!==i||!Number.isInteger(id)||id<0||id>=12||sourceChildren(node)?.length!==0||
    !materialOpaque(mat)||!hasStockMaterialHookChain(mat))return null;
  if(materials.has(id)&&materials.get(id).material!==mat)return null;
  materials.set(id,{material:mat,assoc:matAssoc});
  const geometry=captureExactRestGeometry(T,node),local=inspectNominalStockLocalTransform(T,node);
  if(!geometry||!local||!local.visible||local.layerMask!==1)return null;
  rows.push(Object.freeze({node,index:i,id,assoc,material:mat,geometry,local:local.matrix}));
 }
 if(materials.size!==12||new Set([...materials.values()].map(q=>q.material)).size!==12||rows.reduce((a,r)=>a+r.geometry.initial.indexReferences,0)!==72351)return null;
 const token=Object.freeze({});
 owners.set(token,{root,parser,associations,rows,materials,finish:null,prepared:null});return token;
}
// Same one ordinary decoder call. Only exact source/stock decoder gets a
// private source receipt; unsupported URL/bytes retain ordinary loading.
export async function parseWorking08RestSource(loader,url,raw,base){
 const candidate=approved(url)&&loaderStock(loader)?copyExact(raw):null;
 let input=candidate??raw,known=!!candidate;
 const prefix=new Uint8Array(input,0,Math.min(input.byteLength,2)),gzip=prefix[0]===31&&prefix[1]===139;
 if(gzip){
  if(known)known=input.byteLength===WORKING08_SOURCE.gzipBytes&&await digest(input)===WORKING08_SOURCE.gzipSha;
  input=await new Response(new Blob([input]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 }
 if(known)known=input.byteLength===WORKING08_SOURCE.glbBytes&&await digest(input)===WORKING08_SOURCE.glbSha&&loaderStock(loader);
 const gltf=known?await parseAsync.call(loader,input,base):await loader.parseAsync(input,base);
 let source=null;
 if(known&&loaderStock(loader)){try{source=capture(gltf);}catch{source=null;}}
 return {gltf,source};
}
function originalsCurrent(record){
 const {root,parser,associations,rows}=record;
 return parser.associations===associations&&rows.every(r=>sourceOwn(r.node,'parent')===root&&sourceOwn(r.node,'material')===r.material&&
  associations.get(r.node)===r.assoc&&sourceOwn(r.assoc,'nodes')===r.index&&sourceOwn(r.assoc,'meshes')===r.index&&
  r.geometry.observe()&&sourceChildren(r.node)?.length===0&&same(inspectNominalStockLocalTransform(T,r.node)?.matrix,r.local))&&
  [...record.materials].every(([i,q])=>associations.get(q.material)===q.assoc&&sourceOwn(q.assoc,'materials')===i);
}
// Called once at the exact existing WorkingDetail pre-lamp preparation
// boundary, after the actual finish owner applies the source materials.
export function captureWorking08FinishPredecessors(token,root,finishes){
 try{
  const q=owners.get(token);if(!q||q.root!==root||q.finish||!originalsCurrent(q)||!same(sourceChildren(root),q.rows.map(r=>r.node)))return false;
  const entries=new Map();
  for(const [id,{material}] of q.materials){
   if(!materialOpaque(material))return false;
   const compile=observedMaterialHook(material,'onBeforeCompile'),key=observedMaterialHook(material,'customProgramCacheKey');
   const profile=finishProfiles.get(id);
   if(profile){
    const receipt=observeOwnedNominalFinishHook(finishes,material);
    if(receipt.ok!==true||receipt.profile!==profile||receipt.stockBase!==true||receipt.finishPositionVaryingOnly!==true||receipt.fragmentReliefOnly!==true)return false;
    entries.set(id,{material,receipt,compile,key,profile});
   }else{
    if(!hasStockMaterialHookChain(material))return false;
    entries.set(id,{material,receipt:null,compile,key,profile:null});
   }
  }
  q.finish={owner:finishes,entries};finishRoots.set(root,q);return true;
 }catch{return false;}
}
function predecessor(q,id){
 const p=q.finish?.entries.get(id);if(!p||!materialOpaque(p.material))return null;
 if(p.profile){
  const v=observeCapturedNominalFinishPredecessor(q.finish.owner,p.material,p.receipt,p.compile,p.key);
  if(v.ok!==true||v.predecessorOnly!==true||v.profile!==p.profile)return null;
 }else if(p.compile!==T.Material.prototype.onBeforeCompile||p.key!==T.Material.prototype.customProgramCacheKey)return null;
 return p;
}
function currentFinish(q,id){
 const p=predecessor(q,id);if(!p||observedMaterialHook(p.material,'onBeforeCompile')!==p.compile||observedMaterialHook(p.material,'customProgramCacheKey')!==p.key)return false;
 if(p.profile){const v=observeOwnedNominalFinishHook(q.finish.owner,p.material);return v.ok===true&&v.profile===p.profile;}
 return hasStockMaterialHookChain(p.material);
}
// Only exact authenticated original material IDs, before the real lamp
// preparation. Batches do not exist yet and cannot register other material
// consumers. Current full source/batch mapping is checked by the outer proof.
export function captureOwnedWorking08FinishSources(root){
 try{
  const q=finishRoots.get(root);if(!q||q.root!==root||q.prepared||!originalsCurrent(q)||!same(sourceChildren(root),q.rows.map(r=>r.node)))return null;
  const result=[];for(const [id,{material}] of q.materials){
   const p=predecessor(q,id);if(!p||!currentFinish(q,id))return null;
   const rows=q.rows.filter(r=>r.id===id),receipt=Object.freeze({material,id,profile:p.profile});
   finishLampReceipts.set(receipt,{q,p,rows});
   result.push(receipt);
  }
  return Object.freeze(result);
 }catch{return null;}
}
export function observeCapturedWorking08FinishPredecessor(root,material,receipt,compile,key){
 try{
  const r=finishLampReceipts.get(receipt),q=finishRoots.get(root);
  if(!r||r.q!==q||q.root!==root||receipt.material!==material||q.materials.get(receipt.id)?.material!==material||
     r.p.compile!==compile||r.p.key!==key||predecessor(q,receipt.id)!==r.p)return false;
  const children=sourceChildren(root);
  return !!children&&r.rows.every(row=>sourceOwn(row.node,'material')===material&&children.includes(row.node));
 }catch{return false;}
}
function indexed(node){
 const g=sourceOwn(node,'geometry'),idx=sourceOwn(g,'index'),p=sourceOwn(sourceOwn(g,'attributes'),'position'),a=sourceOwn(p,'array'),b=sourceOwn(idx,'array');
 if(Object.getPrototypeOf(a)!==Float32Array.prototype||![Uint16Array.prototype,Uint32Array.prototype].includes(Object.getPrototypeOf(b))||
    sourceOwn(p,'itemSize')!==3||sourceOwn(p,'normalized')!==false||sourceOwn(idx,'itemSize')!==1||sourceOwn(idx,'normalized')!==false)return null;
 return {a,b};
}
function indexedPoint(a,b,i,target){const j=b[i]*3;return target.set(a[j],a[j+1],a[j+2]);}
// Actual created batch records are supplied only by existing private
// WorkingDetail.createHandle. Independently compare every indexed batch
// reference against source member coordinates, in original source order.
export function captureWorking08RestBatches(token,root,batches){
 try{
  const q=owners.get(token);if(!q||q.root!==root||!q.finish||q.prepared||!originalsCurrent(q)||!Array.isArray(batches)||batches.length!==7)return false;
  const originals=q.rows.map(r=>r.node),actual=sourceChildren(root),records=[],membersSeen=new Set(),materialSeen=new Set();
  if(!actual||actual.length!==171||!same(actual.slice(0,164),originals)||!same(actual.slice(164),batches.map(r=>r.mesh)))return false;
  let refs=0,residual=0;
  for(const {mesh,members} of batches){
   if(!Array.isArray(members)||!members.length||originals.includes(mesh)||sourceChildren(mesh)?.length!==0)return false;
   const rows=members.map(n=>q.rows.find(r=>r.node===n));if(rows.some(r=>!r)||rows.some((r,i)=>membersSeen.has(r)||i>0&&r.index<=rows[i-1].index))return false;
   const id=rows[0].id,expected=expectedBatches.get(id),tr=inspectNominalStockLocalTransform(T,mesh),geometry=captureExactRestGeometry(T,mesh);
   if(!expected||materialSeen.has(id)||rows.length!==expected[0]||rows.some(r=>r.id!==id)||sourceOwn(mesh,'material')!==rows[0].material||
      !tr||!same(tr.matrix,identity)||!tr.visible||tr.layerMask!==1||!geometry||geometry.initial.indexReferences!==expected[1])return false;
   const out=indexed(mesh);if(!out)return false;
   let i=0;for(const r of rows){
    if(sourceOwnVisible(r.node)!==false)return false;membersSeen.add(r);
    const inp=indexed(r.node),m=new T.Matrix4().fromArray(r.local);if(!inp)return false;
    for(let j=0;j<inp.b.length;j++,i++){
     if(i>=out.b.length)return false;
     const a=indexedPoint(inp.a,inp.b,j,new T.Vector3()).applyMatrix4(m),b=indexedPoint(out.a,out.b,i,new T.Vector3());
     const error=a.distanceTo(b);if(!Number.isFinite(error)||error>1e-7)return false;residual=Math.max(residual,error);
    }
   }
   if(i!==out.b.length)return false;refs+=i;materialSeen.add(id);records.push(Object.freeze({mesh,rows,id,geometry,local:tr.matrix}));
  }
  if(membersSeen.size!==157||refs!==68007||q.rows.some(r=>sourceOwnVisible(r.node)===membersSeen.has(r)))return false;
  q.prepared={children:actual,records,membersSeen,refs,residual};return true;
 }catch{return false;}
}
// Exact current attached resting source geometry, either original pre-lamp
// finish authenticity or same-scene source-owned known lamp/probe chain.
// A lamp-prepared model without its exact current owner remains unqualified.
const sourceOwnVisible=n=>typeof sourceOwn(n,'visible')==='boolean'?sourceOwn(n,'visible'):null;
function world(node,scene,frameOwner=null){
 const chain=sourcePathToRoot(node,scene);if(!chain)return null;const m=new T.Matrix4();
 for(const n of chain.slice().reverse()){const tr=inspectNominalStockLocalTransform(T,n,n===scene?frameOwner:null);if(!tr||!tr.visible)return null;m.multiply(new T.Matrix4().fromArray(tr.matrix));}
 return m;
}
export function observeWorking08RestSource(token,scene,anchor,group,station,expectedGroup,expectedAnchor,lightingOwner=null,frameOwner=null,registeredPlacement=null){
 try{
  const q=owners.get(token),p=q?.prepared;
  if(!q||!p||q.root!==group||!sourceSceneRoot(scene,anchor)||!same(sourceChildren(anchor),[group])||!same(sourceChildren(group),p.children)||
     !sourcePathToRoot(station,scene)||!originalsCurrent(q))return null;
  const rootWorld=world(group,scene,frameOwner),a=inspectNominalStockLocalTransform(T,anchor),g=inspectNominalStockLocalTransform(T,group);
  if(!rootWorld||!a||!g||!a.visible||!g.visible||a.layerMask!==1||g.layerMask!==1||!same(a.matrix,expectedAnchor)||!same(g.matrix,expectedGroup))return null;
  const lampChain=lightingOwner!==null;
  if(lampChain&&!observeOwnedLampScene(lightingOwner,scene))return null;
  for(const [id,{material}] of q.materials){
   if(lampChain){const lamp=observeOwnedWorking08NominalVertexHook(lightingOwner,group,material,id);
    if(lamp?.ok!==true||lamp.profile!==(finishProfiles.get(id)??null))return null;
   }else if(!currentFinish(q,id))return null;
  }
  const bound=new T.Box3(),included=[],rows=[];let refs=0;
  for(const r of q.rows){
   const tr=inspectNominalStockLocalTransform(T,r.node),hidden=p.membersSeen.has(r);
   if(!tr||tr.visible===hidden||tr.layerMask!==1)return null;
   const row={object:r.node,geometry:sourceOwn(r.node,'geometry'),material:r.material,sourceIndex:r.index,materialId:r.id,visible:tr.visible,mask:tr.layerMask,indexReferences:r.geometry.initial.indexReferences,localBox:null,worldMatrix:null};
   rows.push(row);if(!hidden)included.push({mesh:r.node,geometry:r.geometry,local:tr.matrix,row});
  }
  for(const r of p.records){
   const tr=inspectNominalStockLocalTransform(T,r.mesh);
   if(!tr||!tr.visible||tr.layerMask!==1||!same(tr.matrix,r.local)||sourceOwn(r.mesh,'material')!==q.materials.get(r.id).material||sourceChildren(r.mesh)?.length!==0)return null;
   const row={object:r.mesh,geometry:sourceOwn(r.mesh,'geometry'),material:q.materials.get(r.id).material,sourceIndex:null,materialId:r.id,visible:tr.visible,mask:tr.layerMask,indexReferences:r.geometry.initial.indexReferences,localBox:null,worldMatrix:null};
   rows.push(row);included.push({mesh:r.mesh,geometry:r.geometry,local:tr.matrix,row});
  }
  for(const r of included){
   const geometry=r.geometry.observe();if(!geometry)return null;
   const m=rootWorld.clone().multiply(new T.Matrix4().fromArray(r.local));
   const box=new T.Box3(new T.Vector3(...geometry.localBox.slice(0,3)),new T.Vector3(...geometry.localBox.slice(3))).applyMatrix4(m);
   bound.union(box);refs+=geometry.indexReferences;r.row.localBox=geometry.localBox;r.row.worldMatrix=Object.freeze(m.toArray());
  }
  if(included.length!==14||refs!==72351)return null;
  bound.expandByScalar(1e-7);
  const receipt=Object.freeze({kind:lampChain?'08-01-resting-source-known-lamp-chain':'08-01-resting-source-finish-predecessor-only',sourceSha:WORKING08_SOURCE.glbSha,originalNodes:164,batches:7,visibleMeshes:14,hiddenOriginals:157,indexReferences:refs,
   batchIndexReferences:p.refs,maxBatchReferenceResidualM:p.residual,finishMaterialIds:Object.freeze([...finishProfiles.keys()]),stockMaterialIds:Object.freeze([3,5,7,8,11]),
   nominalWorldBox:Object.freeze([...bound.min.toArray(),...bound.max.toArray()]),lampChainVerified:lampChain,actualUploadVerified:false,renderedVisibilityVerified:false,completeScene:false,inputAuthority:false,operationQualified:false});
  observedRestReceipts.set(receipt,Object.freeze({anchor,group,station,rows:Object.freeze(rows.map(Object.freeze)),anchorMask:a.layerMask,groupMask:g.layerMask,anchorWorld:Object.freeze(world(anchor,scene,frameOwner).toArray()),groupWorld:Object.freeze(rootWorld.toArray()),groupLocal:g.matrix,registeredPlacement}));return receipt;
 }catch{return null;}
}
