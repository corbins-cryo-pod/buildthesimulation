import * as T from 'three';
import {directNodes,installedNodes} from './node-roster.mjs';
export {directNodes,installedNodes};
const row=(index,label,note,view)=>Object.freeze({id:String(index),index,label,note,view});
export const directParts=Object.freeze([
 row(2,'Closed main body','Original sealed cabinet, exterior only.','front'),
 row(4,'Fixed insulated door','Original closed modeled door; no opening, loading or seal simulation.','front'),
 row(6,'Front panel seam','2018 sheet datum 464.8 mm above floor.','front'),
 row(16,'Fixed right hinge','Static model; does not move.','front'),
 row(24,'Blue display bezel','Blank, unpowered exterior display representation.','front'),
 row(29,'Fixed left grip','Original approximate exterior grip.','front'),
 row(34,'Front grille','Cosmetic face; no airflow or real opening.','front'),
 row(36,'Rear grille','Cosmetic face; no airflow or real opening.','rear'),
 row(37,'Service cover','Sealed original plate; no service access.','rear'),
 row(42,'Detached drawing frame','Independent shape exercise, unrelated to freezer.','chart'),
 row(44,'Choose fixed shape','Original detached drawing control, not an instrument key.','chart'),
 row(45,'Rotate drawing','Original detached drawing control, not an instrument key.','chart')
]);
export const installedParts=Object.freeze([
 row(13,'Closed outer skin','Historical Palace static exterior.','front'),row(16,'Front seam','Historical passive panel break.','front'),
 row(35,'Closed single door','Historical passive exterior plate.','front'),row(38,'Fixed grip','Historical passive outer grip.','front'),
 row(30,'Front grille','Historical blind grille geometry.','front'),row(42,'Rear vent bars','Historical blind vent, not flow model.','rear'),
 row(77,'Display bezel','Historical blank unpowered exterior.','front'),row(79,'Blank display','Historical static glass.','front')
]);
export const directBounds=Object.freeze({whole:[[-.569,0,-.487],[1.155,1.981,.537]],front:[[-.569,0,-.487],[.54,1.981,.537]],rear:[[-.569,0,-.487],[.54,1.981,.537]],chart:[[.629,.790,.100],[1.155,1.277,.252]]});
export const directViews=Object.freeze({whole:[[1.91,2.19,4.41],[.37,1,.042]],front:[[-.62,1.45,3.4],[0,.98,.24]],rear:[[.98,1.65,-3.9],[0,1,0]],chart:[[.85,1.21,1.16],[.892,1.018,.194]]});
export const historicalBounds=Object.freeze([[-1.00,-.00001,-1.098],[.135,1.981,-.084]]);
const c=historicalBounds[0].map((v,i)=>(v+historicalBounds[1][i])/2);
export const historyViews=Object.freeze({whole:[[c[0]+1.91,c[1]+1.19,c[2]+4.41],c],front:[[c[0]-.62,c[1]+.45,c[2]+3.4],c],rear:[[c[0]+.98,c[1]+.65,c[2]-3.9],c]});
export function viewPlan(asset,view,aspect){
 if(!Number.isFinite(aspect)||aspect<=0||!['direct','history'].includes(asset))return null;
 const h=asset==='history',poses=h?historyViews:directViews;if(!Object.hasOwn(poses,view))return null;
 const [position,target]=poses[view],box=h?historicalBounds:directBounds[view],cam=new T.PerspectiveCamera(39,aspect,.002,15);
 cam.position.set(...position);cam.lookAt(...target);cam.updateMatrixWorld(true);let tangent=0;
 for(const x of [box[0][0],box[1][0]])for(const y of [box[0][1],box[1][1]])for(const z of [box[0][2],box[1][2]]){
  const q=new T.Vector3(x,y,z).applyMatrix4(cam.matrixWorldInverse),depth=-q.z;if(depth<=0)return null;tangent=Math.max(tangent,Math.abs(q.x)/(depth*aspect),Math.abs(q.y)/depth)
 }
 return {position:[...position],target:[...target],fov:Math.max(39,T.MathUtils.radToDeg(2*Math.atan(tangent/.88)))};
}
export function resolveNodes(gltf,asset){
 const expected=asset==='direct'?directNodes:asset==='history'?installedNodes:null;
 if(!expected||!gltf?.parser?.json||!gltf?.parser?.associations||gltf.parser.json.nodes.length!==expected.length||!gltf.parser.json.nodes.every((n,i)=>n.name===expected[i]))throw Error('Unexpected documentary model node roster');
 const result=new Map();gltf.scene.traverse(o=>{const a=gltf.parser.associations.get(o);if(a?.nodes!==undefined){if(result.has(a.nodes))throw Error('Ambiguous documentary node');result.set(a.nodes,o)}});
 if(result.size!==expected.length||!expected.every((_,i)=>result.has(i)))throw Error('Missing documentary node association');return result;
}
export function documentaryOwners(nodes){
 const actions=new Map();for(const [index,name,action]of [[44,'Choose_fixed_shape','cycle'],[45,'Rotate_fixed_drawing','rotate']]){
  const node=nodes.get(index);if(!node||directNodes[index]!==name)throw Error('Original detached control missing');
  node.traverse(o=>{if(o.isMesh)actions.set(o,action)});if(![...actions.values()].includes(action))throw Error('Missing detached control mesh')
 }
 return actions;
}
