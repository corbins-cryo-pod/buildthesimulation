import * as T from 'three';
// Exact original-node labels; no new machine geometry or functional controls.
const part=(id,label,nodes,view,note)=>Object.freeze({id,label,nodes:Object.freeze(nodes),view,note});
// GLTFLoader sanitizes runtime object names; bind the exact original node
// index, parser JSON name and original userData name rather than fuzzy aliases.
export const sourceNodeNames=Object.freeze([
 'detached_outline_exhibit Fine navy seams','detached_outline_panel','Exhibit frame mark','Exhibit stem','detached_outline_exhibit',
 'Core black frame','core_case_envelope','core_static_blank_display','lonza_core_closed_module Deep blue fixed front and side trim',
 'lonza_core_closed_module Muted exterior trim relief','lonza_core_closed_module Pale documentary labeling','Plain Core rear silhouette','lonza_core_closed_module',
 'closed_front_reference','Fixed X identification','lonza_x_closed_module Deep blue fixed front and side trim',
 'lonza_x_closed_module Fine navy seams','Plain X rear silhouette','x_case_envelope','x_sealed_drawer_outline','lonza_x_closed_module','bts_bench_anchor'
]);
export function resolveSourceNodes(asset){
 const nodes=asset?.parser?.json?.nodes,associations=asset?.parser?.associations;if(!Array.isArray(nodes)||nodes.length!==sourceNodeNames.length||!associations)throw Error('Invalid exact source model associations');
 if(nodes.some((n,i)=>n.name!==sourceNodeNames[i]))throw Error('Original source model node roster mismatch');
 const map=new Map();asset.scene.traverse(o=>{
  const i=associations.get(o)?.nodes;if(i===undefined)return;
  const n=sourceNodeNames[i];if(!Number.isInteger(i)||!n||o.userData?.name!==n||map.has(n))throw Error('Exact source model node association mismatch '+i);map.set(n,o);
 });
 if(map.size!==sourceNodeNames.length)throw Error('Incomplete original source model node association roster');
 return n=>{if(!map.has(n))throw Error('Missing exact source model node '+n);return map.get(n)};
}
export const parts=Object.freeze([
 part('core','Core closed enclosure',['lonza_core_closed_module'],'front','OEM AAF-1003B upper module; the retained geometry uses its nominal exterior envelope.'),
 part('display','Core blank touchscreen',['core_static_blank_display','Core black frame'],'front','The manufacturer documents an angled touchscreen. The retained display is inactive; no controls or settings are represented.'),
 part('front-relief','Core fixed front relief',['lonza_core_closed_module Muted exterior trim relief'],'front','Original authored fixed reliefs, not connectable or operational components.'),
 part('core-side','Core side trim',['lonza_core_closed_module Deep blue fixed front and side trim'],'side','Exterior color and broad shape follow the OEM photograph; trim geometry is approximate.'),
 part('x','X closed enclosure',['lonza_x_closed_module'],'front','OEM AAF-1003X lower closed module; no actual interior or accessory geometry.'),
 part('drawer','X sealed front outline',['x_sealed_drawer_outline'],'front','The OEM depicts a front drawer. This original flat outline stays sealed and inert.'),
 part('rear','Closed rear silhouettes',['Plain Core rear silhouette','Plain X rear silhouette'],'rear','Original inferred closed rear surfaces; connectors and internal arrangement are not asserted.'),
 part('archive','Separate drawing archive',['detached_outline_exhibit'],'archive','The retained independent synthetic drawing panel compares observed and cropped edges; it is unrelated to the instrument.')
]);
export const partById=id=>typeof id==='string'?parts.find(p=>p.id===id)??null:null;
export const poses=Object.freeze({
 orbit:Object.freeze([[.44,.41,1.1],[-.04,.13,.02],'bts_bench_anchor']),
 front:Object.freeze([[.175,.21,.61],[.175,.13,.01],'stack']),
 side:Object.freeze([[.63,.29,.32],[.173,.126,0],'stack']),
 rear:Object.freeze([[.175,.30,-.62],[.175,.13,0],'stack']),
 archive:Object.freeze([[-.255,.24,.46],[-.255,.191,.046],'detached_outline_exhibit'])
});
for(const x of Object.values(poses)){Object.freeze(x[0]);Object.freeze(x[1])}

// Fit the exact source model bounds of the named view, not the user's live orbit.
export function fitFov(pose,box,aspect){
 if(!Number.isFinite(aspect)||aspect<=0||box.isEmpty())return null;
 const camera=new T.PerspectiveCamera(41,aspect,.016,15);camera.position.fromArray(pose[0]);camera.lookAt(new T.Vector3(...pose[1]));camera.updateMatrixWorld();let tangent=0;
 for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
  const q=new T.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse);if(q.z>=-.016)return 120;
  tangent=Math.max(tangent,Math.abs(q.x)/(-q.z*aspect),Math.abs(q.y)/(-q.z));
 }
 return Math.max(41,T.MathUtils.radToDeg(2*Math.atan(tangent/.85)));
}
