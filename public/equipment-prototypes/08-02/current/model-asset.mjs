// A single geometric source: the exact 2026-11-27 source-backed GLB.
// Keep the released self-contained historical page byte-for-byte intact.
// Read the embedded bytes as data; never execute or adopt the old page.
import {disposeOwnedGraph} from './startup-resources.mjs';
export const MODEL_SHA256='50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c';
export const MODEL_BYTES=2761576;
export const MODEL_SOURCE='/equipment-prototypes/08-02/';
const verifiedDetailedRoots=new WeakSet(),verifiedManualCaps=new WeakMap(),stockLoaders=new WeakMap();
const ownData=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o,k);return d&&Object.hasOwn(d,'value')?d.value:undefined;};
const ownEntries=o=>Reflect.ownKeys(o).map(k=>[k,Object.getOwnPropertyDescriptor(o,k)]);
function sameEntries(o,entries){
 const keys=Reflect.ownKeys(o);
 return keys.length===entries.length&&entries.every(([k,v],i)=>{
  const d=Object.getOwnPropertyDescriptor(o,k);
  return keys[i]===k&&!!d&&Object.hasOwn(d,'value')&&Object.hasOwn(v,'value')&&
    d.value===v.value&&d.enumerable===v.enumerable&&d.writable===v.writable&&d.configurable===v.configurable;
 });
}
// Optional direct-hand source fixture producer; there is no ordinary
// renderer/input caller. No caller-supplied constructor or registration.
// The original GLB has only one embedded BIN buffer, no images/extensions.
export async function createDetailedStockLoader(){
 const {GLTFLoader}=await import('../../../simulations/foundry/cleanroom-gltf.js');
 const {LoadingManager,Mesh,BufferGeometry,BufferAttribute,Matrix4}=await import('../../../vendor/three/three.module.js');
 const manager=new LoadingManager(),loader=new GLTFLoader(manager),callbacks=loader.pluginCallbacks;
 stockLoaders.set(loader,{prototype:Object.getPrototypeOf(loader),entries:ownEntries(loader),
   kinds:Object.freeze({mesh:Mesh.prototype,geometry:BufferGeometry.prototype,attribute:BufferAttribute.prototype,
     matrix:Matrix4.prototype,raycast:Mesh.prototype.raycast}),
   manager,managerEntries:ownEntries(manager).filter(([k])=>k!=='_abortController'),
   header:loader.requestHeader,headerEntries:ownEntries(loader.requestHeader),
   callbacks,callbackEntries:ownEntries(callbacks),
   parse:loader.parse,parseAsync:loader.parseAsync,register:loader.register,unregister:loader.unregister});
 return loader;
}
function stockConfig(loader){
 const q=stockLoaders.get(loader);if(!q)return false;
 try{
  // Preserve exact stock parser and original dense ordered callbacks,
  // including after an ordinary custom plugin is unregistered. Unknown
  // configurations still parse once normally, but gain no source receipt.
  if(Object.getPrototypeOf(loader)!==q.prototype||!sameEntries(loader,q.entries)||
     ownData(loader,'pluginCallbacks')!==q.callbacks||q.callbacks.length!==17||
     !sameEntries(q.callbacks,q.callbackEntries)||
     ownData(loader,'requestHeader')!==q.header||!sameEntries(q.header,q.headerEntries)||
     ownData(loader,'manager')!==q.manager||loader.parse!==q.parse||loader.parseAsync!==q.parseAsync||
     loader.register!==q.register||loader.unregister!==q.unregister)return false;
  const descriptors=Reflect.ownKeys(q.manager).filter(k=>k!=='_abortController');
  return descriptors.length===q.managerEntries.length&&q.managerEntries.every(([k,v],i)=>
    descriptors[i]===k&&ownData(q.manager,k)===v.value);
 }catch{return false;}
}
// Source identity only; it is not renderer, input, or ownership authority.
export const isVerifiedDetailedModelRoot=root=>verifiedDetailedRoots.has(root);
// The pinned cap is an ordinary indexed stock mesh, not an instanced,
// skinned, interleaved or morphed substitute. These exact stock kinds
// belong to the optional vendor loader realm and are never inferred by
// name, checksum alone, or from an ordinary host's injected Three realm.
function stockCapKind(slider,geometry,position,index,kinds){
 return !!kinds&&Object.getPrototypeOf(slider)===kinds.mesh&&Object.getPrototypeOf(geometry)===kinds.geometry&&
   !Object.hasOwn(slider,'raycast')&&slider.raycast===kinds.raycast&&kinds.mesh.raycast===kinds.raycast&&
   slider.matrixAutoUpdate===true&&slider.matrixWorldAutoUpdate===true&&Object.getPrototypeOf(slider.matrix)===kinds.matrix&&
   Object.getPrototypeOf(position)===kinds.attribute&&Object.getPrototypeOf(index)===kinds.attribute&&
   !Object.keys(geometry.morphAttributes).length&&!slider.morphTargetInfluences?.length&&
   position.itemSize===3&&position.count===277&&position.normalized===false&&
   Object.getPrototypeOf(position.array)===Float32Array.prototype&&position.array.length===831&&
   index.itemSize===1&&index.count===564&&index.normalized===false&&
   Object.getPrototypeOf(index.array)===Uint16Array.prototype&&index.array.length===564;
}
const rawBytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const equalBytes=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const sourceName=o=>typeof o.userData?.name==='string'?o.userData.name:o.name;
const sameValues=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
// Independently read the two exact authored cap accessors from the checked
// original GLB before giving the single parse its buffer. A private loader
// configuration can identify the constructor, but cannot attest arbitrary
// parser changes made before the factory was called. These are private
// copied source bytes, never a baseline sampled from the returned mesh.
function authoredCap(bytes){
 const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),jsonLength=dv.getUint32(12,true);
 const binHeader=20+jsonLength,binStart=binHeader+8,binLength=dv.getUint32(binHeader,true);
 if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2||dv.getUint32(8,true)!==bytes.length||
    dv.getUint32(16,true)!==0x4e4f534a||dv.getUint32(binHeader+4,true)!==0x004e4942||binStart+binLength!==bytes.length)return null;
 const j=JSON.parse(new TextDecoder().decode(bytes.subarray(20,binHeader)).trim());
 if(j.buffers?.length!==1||j.buffers[0].uri||j.buffers[0].byteLength!==binLength||j.images||j.extensionsUsed||j.extensionsRequired)return null;
 const path=[80,81,87,150].map(i=>j.nodes[i]),names=['Black thumb slider','Manual_Z_Trigger','Multi_Mouse','KS4523D'];
 const primitive=j.meshes[57]?.primitives;
 if(path.some((n,i)=>n?.name!==names[i]||n.matrix||i>0&&!n.children?.includes([80,81,87][i-1]))||
    !j.scenes[j.scene??0].nodes.includes(150)||path[0].mesh!==57||primitive?.length!==1||
    primitive[0].attributes?.POSITION!==211||primitive[0].indices!==214)return null;
 function copyAccessor(id,count,type,component,offset,length){
  const a=j.accessors[id],v=j.bufferViews[a.bufferView];
  if(a.bufferView!==id||a.count!==count||a.type!==type||a.componentType!==component||
     a.sparse||a.normalized||a.byteOffset||v.buffer!==0||v.byteStride||v.byteOffset!==offset||
     v.byteLength!==length||offset+length>binLength)return null;
  return bytes.slice(binStart+offset,binStart+offset+length);
 }
 const vertexBytes=copyAccessor(211,277,'VEC3',5126,1145588,3324),
   indexBytes=copyAccessor(214,564,'SCALAR',5123,1154452,1128);
 if(!vertexBytes||!indexBytes)return null;
 return {vertexBytes,indexBytes,path:path.map(n=>({name:n.name,position:n.translation??[0,0,0],
    quaternion:n.rotation??[0,0,0,1],scale:n.scale??[1,1,1]}))};
}
const capMatrixIdentity=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
function exactSourcePose(node,source){
 return sourceName(node)===source.name&&sameValues(node.position.toArray(),source.position)&&
   sameValues(node.quaternion.toArray(),source.quaternion)&&sameValues(node.scale.toArray(),source.scale);
}
function actualCapPath(root,slider,original){
 const path=[];let node=slider;
 for(const expected of original.path){
  if(!node||!exactSourcePose(node,expected))return null;
  path.push(node);node=node.parent;
 }
 if(node!==root)return null;
 path.push(root);
 return currentCapPath(path)?Object.freeze(path):null;
}
function currentCapPath(path){
 return path.every((node,i)=>i===path.length-1||
   node.parent===path[i+1]&&Array.isArray(path[i+1].children)&&
   Array.from({length:path[i+1].children.length},(_,j)=>Object.getOwnPropertyDescriptor(path[i+1].children,String(j)))
     .filter(d=>d&&Object.hasOwn(d,'value')&&d.value===node).length===1);
}
export function isVerifiedManualCap(root,manual,slider){
 try{
  const q=verifiedManualCaps.get(root);
  if(!q||q.manual!==manual||q.slider!==slider||slider.parent!==manual||slider.geometry!==q.geometry||
     slider.geometry.attributes.position!==q.position||slider.geometry.index!==q.index||
     !stockCapKind(slider,q.geometry,q.position,q.index,q.kinds)||
     q.position.array!==q.positionArray||q.index.array!==q.indexArray||
     !currentCapPath(q.path)||!exactSourcePose(slider,q.capSource)||slider.matrix!==q.matrix||
     !sameValues(slider.matrix.elements,capMatrixIdentity))return false;
  return equalBytes(q.vertexBytes,rawBytes(q.position.array))&&equalBytes(q.indexBytes,rawBytes(q.index.array));
 }catch{return false;}
}
const named=['Stage_XY','Tool_Z','Work_Origin','Tool_Tip','Semi_Auto_Trigger','Multi_Mouse','Clamp_Jaw_Movable','Feed_Spool','Power_Rocker','Gross_Workholder','Workholder','Digital_Control','20 x 4 LCD glass','Key_LOOP_PLUS','Key_LOOP_MINUS','Stitch_Trigger','Manual_Z_Trigger','Key_SEARCH_PLUS','Key_SEARCH_MINUS','Key_UP','Key_DOWN','Key_MANUAL','Key_ENTER','Key_ESC','Key_LEFT','Key_RIGHT','Key_ADDVALUE','Key_SUBVALUE','Key_ADD','Key_SAVE','Key_LOAD','Key_TAIL_PLUS','Key_TAIL_MINUS','Membrane keypad charcoal','Temperature_Panel','Spotlight','Floating work table','Adjustable holder base flange','Tool_Lifter','Optics_Cluster','Focus_Knob_L','Focus_Knob_R','Keypad','Enclosure','Temperature_Panel • Gray keycaps','Heater dark display'];
export {named as REQUIRED_NODES};
export function embeddedModel(html){
 const match=html.match(/globalThis\.BTS_MODEL="data:model\/gltf-binary;base64,([A-Za-z0-9+/=]+)"/);
 if(!match)throw Error('The original detailed asset is missing.');
 const data=atob(match[1]),bytes=Uint8Array.from(data,c=>c.charCodeAt(0));
 if(bytes.length!==MODEL_BYTES)throw Error('Detailed asset size changed.');
 return bytes;
}
// The production GLTFLoader sanitizes spaces in Object3D.name for track
// compatibility, and records the untouched authored name in userData.name.
// Validate exact original source names when provided; reject ambiguities.
export function requiredSourceNode(root,name){
 const found=[];root.traverse(node=>{
  const raw=typeof node.userData?.name==='string'?node.userData.name:node.name;
  if(raw===name)found.push(node);
 });
 if(found.length!==1)throw Error((found.length?'Ambiguous':'Missing')+' required source mechanism: '+name);
 return found[0];
}
export async function detailedModel(loader,{fetchAsset=globalThis.fetch}={}){
 if(!globalThis.crypto?.subtle)throw Error('A secure browser origin is required to verify model integrity.');
 const response=await fetchAsset(MODEL_SOURCE);
 if(!response.ok)throw Error('Detailed original asset unavailable ('+response.status+').');
 const bytes=embeddedModel(await response.text());
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
 if(hash!==MODEL_SHA256)throw Error('Detailed model checksum changed; no fallback model is permitted.');
 const stockBefore=stockConfig(loader);
 let original=null;
 if(stockBefore){try{original=authoredCap(bytes);}catch{}}
 const scene=(await loader.parseAsync(bytes.buffer,MODEL_SOURCE)).scene;
 try{
  for(const name of named)requiredSourceNode(scene,name);
  if(!stockBefore||!original||!stockConfig(loader))return scene;
  // Optional source-only receipt: do not change valid ordinary model load
  // semantics if this later direct-hand source cannot be observed.
  try{
   const manual=requiredSourceNode(scene,'Manual_Z_Trigger'),slider=requiredSourceNode(scene,'Black thumb slider');
   const geometry=slider.geometry,position=geometry?.attributes?.position,index=geometry?.index;
   const kinds=stockLoaders.get(loader).kinds,path=actualCapPath(scene,slider,original);
   if(path&&path[1]===manual&&path[2]===requiredSourceNode(scene,'Multi_Mouse')&&
      stockCapKind(slider,geometry,position,index,kinds)&&sameValues(slider.matrix.elements,capMatrixIdentity)&&
      equalBytes(original.vertexBytes,rawBytes(position.array))&&equalBytes(original.indexBytes,rawBytes(index.array))){
    verifiedManualCaps.set(scene,{manual,slider,geometry,position,index,kinds,path,capSource:original.path[0],matrix:slider.matrix,
      positionArray:position.array,indexArray:index.array,vertexBytes:original.vertexBytes,indexBytes:original.indexBytes});
    verifiedDetailedRoots.add(scene);
   }
  }catch{}
  return scene;
 }
 catch(error){try{disposeOwnedGraph(scene);}catch(cleanup){error.assetDisposal=cleanup.message;}throw error;}
}
