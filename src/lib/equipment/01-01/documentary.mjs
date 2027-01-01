import * as T from 'three';
import {PARTS} from './physical-model.mjs';
export const ASSETS=Object.freeze({
 direct:Object.freeze({url:'/equipment/01-01/mask-console.glb',bytes:941188,sha256:'d7dc0d8ee8fa535edc1facca633abd9407acd06a7b210fa162910466720b240a',nodes:134,meshes:127,images:0}),
 history:Object.freeze({url:'/simulations/crystal-palace/working-models/01-01.glb.gz',bytes:175326,sha256:'5302e5f362ccf4919bdb46434cf5ae5963aff1d152da497f78a6d16c181fd79a',rawBytes:1640400,rawSha:'84ee149a56c6bd4e65159425c5c01154ab1bdcf6263ad81cef64d5287aa0e1d5',nodes:233,meshes:233,images:1})
});
const between=(i,a,b)=>i>=a&&i<=b;
export function originalPart(a,i){
 if(a==='direct'){
  if(between(i,0,12)||i===130||i===131)return'desk';
  if(i===13)return'inspection';if(i===14||i===15)return'LAYER_PADS';if(i===16||i===17)return'LAYER_TRACES';if(i===18||i===19)return'RUN_CHECK';
  if(between(i,21,78))return'keyboard';if(i===81)return'screen';if(i===96)return'ports';if(between(i,80,97))return'monitor';
  if(between(i,99,103))return'arm';if([105,106,110,112,113,124,125,126,127].includes(i))return'ports';if(between(i,105,127))return'tower';
  if(i===133)return'cables';return null
 }
 if(a==='history'){
  if(between(i,0,12)||i===229||i===230)return'desk';if(i===14||i===48)return'screen';if(i===46)return'ports';if(between(i,13,47))return'monitor';
  if(between(i,63,68))return'LAYER_PADS';if(between(i,96,101))return'RUN_CHECK';if(between(i,49,113))return'inspection';
  if(between(i,114,171))return'keyboard';if(between(i,172,180))return'arm';if(between(i,181,184))return'mouse';
  if(between(i,187,196)||between(i,201,202)||i===204||i===206||between(i,207,211)||between(i,225,228))return'ports';
  if(between(i,185,228))return'tower';if(i===231||i===232)return'cables';return null
 }
 return null
}
export function originalRecord(gltf,asset){
 const spec=ASSETS[asset];if(!spec||gltf.parser.json.nodes.length!==spec.nodes||gltf.parser.json.meshes.length!==spec.meshes||(gltf.parser.json.images??[]).length!==spec.images)throw Error('Exact original source registry mismatch');
 const ix=new Map(),owners=new Map(),ids=new Set();
 gltf.scene.traverse(o=>{const i=gltf.parser.associations.get(o)?.nodes;if(Number.isInteger(i)){if(ix.has(i))throw Error('Repeated exact original source node');ix.set(i,o);if(o.isMesh){const p=originalPart(asset,i);if(!p)throw Error('Unassigned original mesh '+i);owners.set(o,p);ids.add(p)}}});
 if(ix.size!==spec.nodes||owners.size!==spec.meshes||[...Array(spec.nodes)].some((_,i)=>!ix.has(i)))throw Error('Exact original source hierarchy mismatch');
 return {root:gltf.scene,owners,nodes:ix,parts:PARTS.filter(p=>ids.has(p.id)).map(p=>({...p,label:p.label.split(' — ')[0]+' · passive original reference'}))};
}
export function sameBytes(bytes,expectedBytes,expectedHash,actualHash){
 if(!(bytes instanceof ArrayBuffer)||bytes.byteLength!==expectedBytes||typeof actualHash!=='string'||actualHash!==expectedHash)throw Error('Exact original source byte admission failed.');return bytes
}
export async function verifiedOriginal(asset,fetcher=fetch,digest=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(v=>v.toString(16).padStart(2,'0')).join(''),decode=async b=>new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()){
 const spec=ASSETS[asset];if(!spec)throw Error('Unknown original source');const r=await fetcher(spec.url,{cache:'no-store'});if(!r.ok)throw Error('Original source unavailable');let b=await r.arrayBuffer();sameBytes(b,spec.bytes,spec.sha256,await digest(b));
 if(asset==='history'){b=await decode(b);sameBytes(b,spec.rawBytes,spec.rawSha,await digest(b))}
 return b
}
export function nativeState({active,asset,view,chosen,revision,layoutRevision,loading,pressed}){
 return {asset,view,chosen,active:active?.root?.uuid??null,revision,layoutRevision,loading,pressed};
}
export function ownerBounds(record,part){const box=new T.Box3();for(const [m,id]of record.owners)if(id===part)box.expandByObject(m);return box}

