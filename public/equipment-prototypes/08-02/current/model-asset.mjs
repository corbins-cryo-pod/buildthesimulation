// A single geometric source: the exact 2026-11-27 source-backed GLB.
// Keep the released self-contained historical page byte-for-byte intact.
// Read the embedded bytes as data; never execute or adopt the old page.
import {disposeOwnedGraph} from './startup-resources.mjs';
export const MODEL_SHA256='50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c';
export const MODEL_BYTES=2761576;
export const MODEL_SOURCE='/equipment-prototypes/08-02/';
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
 const scene=(await loader.parseAsync(bytes.buffer,MODEL_SOURCE)).scene;
 try{for(const name of named)requiredSourceNode(scene,name);return scene;}
 catch(error){try{disposeOwnedGraph(scene);}catch(cleanup){error.assetDisposal=cleanup.message;}throw error;}
}
