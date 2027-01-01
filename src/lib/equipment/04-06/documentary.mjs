import * as T from 'three';
import {PARTS,VIEWS,visibleSource,frontmost} from './enhanced-model.mjs';
export const originalPaths=Object.freeze({direct:'/equipment/04-06/wet-bench.glb',history:'/simulations/crystal-palace/working-models/04-06.glb.gz'});

// Exact original main assets, not inferred geometry or a count-only check.
// WebCrypto is a mandatory admission gate; unavailable decoding/crypto
// fails closed and the active previous source stays in the viewer.
const PINS=Object.freeze({
 direct:Object.freeze({bytes:823376,sha256:'43d4a56876a914b2776f14e02ef2aa49494edb5277507fe969751327ae8166ea'}),
 history:Object.freeze({bytes:24257,sha256:'9486ff0fe4e75a6319f01d79260628788b5339b126e50131115a2343175eb6a1'}),
 decoded:Object.freeze({bytes:108244,sha256:'9e34bfc69cd6f91313587e8d6eaa474db4235c319762a85c9f583669c6f88422'})
});
async function authenticate(raw,pin){
 if(!(raw instanceof ArrayBuffer)||raw.byteLength!==pin.bytes)throw Error('Original source byte length mismatch');
 const subtle=globalThis.crypto?.subtle;
 if(!subtle||typeof subtle.digest!=='function')throw Error('Original source verification unavailable');
 const digest=await subtle.digest('SHA-256',raw);
 if(!(digest instanceof ArrayBuffer)||digest.byteLength!==32)throw Error('Original source verification unavailable');
 const hash=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
 if(hash!==pin.sha256)throw Error('Original source SHA-256 mismatch');
 return raw;
}
export async function verifiedOriginal(asset,raw){
 if(asset!=='direct'&&asset!=='history')throw Error('Invalid original source');
 await authenticate(raw,PINS[asset]);
 if(asset==='direct')return raw;
 if(typeof DecompressionStream!=='function')throw Error('Original archive decoder unavailable');
 const unpacked=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 return authenticate(unpacked,PINS.decoded);
}

const categories=[
 ['body','Original opaque cabinet and toe','whole'],['deck','Original dry deck and blind recess','deck'],['back','Original rear wall and blind slot silhouettes','deck'],['head','Original upper enclosure and fascia','head'],['controls','Original inactive molded controls','controls'],['shield','Original fixed clear shield silhouette','shield'],['side','Original external fittings and side details','side'],['puzzle','Original separate footprint fixture','puzzle'],['other','Other original documentary geometry','whole']
];
export const originalParts=Object.freeze(Object.fromEntries(['direct','history'].map(a=>[a,Object.freeze(categories.filter(c=>a==='direct'||c[0]!=='puzzle').map(([id,label,view])=>Object.freeze({id:a+'-'+id,label,view,action:'passive'})))])));
export function category(name,a){
 if(a==='direct'){
  if(/^Footprint_/.test(name))return'puzzle';
  if(/^Bench_(fixed_sheet|clear_sheet)/.test(name))return'shield';
  if(/^Bench_(blank_molded|round_decorative|dormant_dial|blank_dial)/.test(name))return'controls';
  if(/^Bench_(upper_inactive|top_blue|enclosure_cap)/.test(name))return'head';
  if(/^Bench_(passive_backsplash|blind_vertical_slot)/.test(name))return'back';
  if(/^Bench_(dry_counter|dry_rim|dry_recess)/.test(name))return'deck';
  if(/^Bench_(main_back|front_undertray|solid_side_foot|lower_blue_band|nominal_label)/.test(name))return'body';
 }else{
  if(/^Sash_|^Fixed_curved_transparent/.test(name))return'shield';
  if(/^Blank_control|^Inactive_window|^Unlit_bezel|^Control_facade|^Dormant_analog|^Blank_dark_smoked/.test(name))return'controls';
  if(/^Upper_|^Crown_|^Opaque_crown|^Inactive_front_facade/.test(name))return'head';
  if(/^Continuous_blind_rear|^Dry_blind_dark_rear/.test(name))return'back';
  if(/^Dry_recess|^Dry_display|^Faux_front_deck|^Authored_width_deck|^Dry_counter|^Fixed_dry_counter/.test(name))return'deck';
  if(/^Nonfunctional_end_face|^Continuous_solid_cabinet_end|^Assumed_rear_upright/.test(name))return'side';
  if(/^Published_baseline|^Sealed_rear|^Lower_|^Inactive_front_panel|^Toe_|^Fixed_floor|^Dry_exhibit|^Closed_door/.test(name))return'body';
 }
 return'other';
}
export function originalRecord(gltf,asset){
 if(!Object.hasOwn(originalPaths,asset)||!gltf?.scene)throw Error('Invalid original source');
 const owners=new Map(),glazing=new Set();
 gltf.scene.traverse(m=>{if(!m.isMesh)return;const cat=category(m.name,asset),id=asset+'-'+cat;owners.set(m,id);if((asset==='direct'&&m.name==='Bench_fixed_sheet')||(asset==='history'&&m.name==='Fixed_curved_transparent_facade_continuous'))glazing.add(m)});
 const expected=asset==='direct'?90:333;if(owners.size!==expected)throw Error('Original exact mesh roster unavailable');
 gltf.scene.updateMatrixWorld(true);return {scene:gltf.scene,owners,glazing,parts:originalParts[asset].filter(p=>[...owners.values()].includes(p.id))};
}
export function plan(asset,name,aspect){
 if(!Number.isFinite(aspect)||aspect<=0)return null;
 let v=name==='puzzle'&&asset==='direct'?{p:[1.59,1.42,.96],t:[1.20,.855,.290]}:VIEWS[name];
 if(!v)return null;
 const p=new T.Vector3(...v.p),t=new T.Vector3(...v.t);
 // Installed archive's local geometry uses the same documented authored
 // axes; no per-asset fit or normalization of the matched whole/front/side.
 p.sub(t).multiplyScalar(Math.max(1,1.08/aspect)).add(t);
 return {position:p.toArray(),target:t.toArray(),fov:38}
}
export function selectedPoint(record,id,camera){
 const scene=record.scene;scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const candidates=[];
 for(const [m,o]of record.owners){if(o!==id||!visibleSource(m))continue;const g=m.geometry,p=g.attributes.position,index=g.index,n=index?index.count:p.count,step=Math.max(3,3*Math.floor(n/57));
 for(let i=0;i+2<n;i+=step){const at=j=>new T.Vector3().fromBufferAttribute(p,index?index.getX(j):j);const q=at(i).add(at(i+1)).add(at(i+2)).multiplyScalar(1/3).applyMatrix4(m.matrixWorld).project(camera);if(![q.x,q.y,q.z].every(Number.isFinite)||Math.abs(q.x)>.94||Math.abs(q.y)>.9||Math.abs(q.z)>1)continue;candidates.push(q)}}
 candidates.sort((a,b)=>a.x*a.x+a.y*a.y-b.x*b.x-b.y*b.y);const ray=new T.Raycaster(),used=[];
 for(const q of candidates){if(used.some(p=>Math.abs(p.x-q.x)<.015&&Math.abs(p.y-q.y)<.015))continue;used.push(q);if(used.length>100)break;ray.setFromCamera(new T.Vector2(q.x,q.y),camera);const h=frontmost(ray.intersectObject(scene,true),record.owners,record.glazing);if(h?.owner===id)return h.hit.point.clone()}
 return null;
}
