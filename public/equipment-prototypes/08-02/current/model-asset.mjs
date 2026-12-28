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
 const {LoadingManager}=await import('../../../vendor/three/three.module.js');
 const manager=new LoadingManager(),loader=new GLTFLoader(manager),callbacks=loader.pluginCallbacks;
 stockLoaders.set(loader,{prototype:Object.getPrototypeOf(loader),entries:ownEntries(loader),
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
export function isVerifiedManualCap(root,manual,slider){
 const q=verifiedManualCaps.get(root);
 return !!q&&q.manual===manual&&q.slider===slider&&slider.parent===manual&&slider.geometry===q.geometry&&
   slider.geometry.attributes.position===q.position&&slider.geometry.index===q.index&&
   q.position.array.length===q.vertices.length&&q.index.array.length===q.indices.length&&
   q.vertices.every((v,i)=>v===q.position.array[i])&&q.indices.every((v,i)=>v===q.index.array[i]);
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
 const scene=(await loader.parseAsync(bytes.buffer,MODEL_SOURCE)).scene;
 try{
  for(const name of named)requiredSourceNode(scene,name);
  if(!stockBefore||!stockConfig(loader))return scene;
  verifiedDetailedRoots.add(scene);
  // Optional source-only receipt: do not change valid ordinary model load
  // semantics if this later direct-hand source cannot be observed.
  try{
   const manual=requiredSourceNode(scene,'Manual_Z_Trigger'),slider=requiredSourceNode(scene,'Black thumb slider');
   const geometry=slider.geometry,position=geometry?.attributes?.position,index=geometry?.index;
   if(slider.parent===manual&&slider.isMesh&&position?.count===277&&index?.count===564)
    verifiedManualCaps.set(scene,{manual,slider,geometry,position,index,vertices:position.array.slice(),indices:index.array.slice()});
  }catch{}
  return scene;
 }
 catch(error){try{disposeOwnedGraph(scene);}catch(cleanup){error.assetDisposal=cleanup.message;}throw error;}
}
