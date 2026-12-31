import * as T from 'three';
import {directNodes,installedNodes} from './node-roster.mjs';
export {directNodes,installedNodes};
const row=(index,label,note,view)=>Object.freeze({id:String(index),index,label,note,view});
export const directParts=Object.freeze([
 row(0,'Nominal upright base','Original documented nominal shell; closed exterior only.','exterior'),
 row(1,'Opaque cover','Original estimated sealed closure; no vessel or actuator is modeled.','exterior'),
 row(2,'Separate nominal housing','Dimensioned placeholder only; cosmetic appearance not established.','exterior'),
 row(3,'Instrument stand','Original authored display stand, not supplied instrument.','whole'),
 row(4,'Detached outline desk','Independent fixed geometry exhibit, unrelated to instrument.','chart'),
 row(5,'Detached outline display','Read stored drawing, not instrument display.','chart'),
 row(6,'Rectangle key','Independent geometry key.','chart'),
 row(7,'Notched key','Independent geometry key.','chart'),
 row(8,'Flat key','Independent geometry key.','chart')
]);
export const installedParts=Object.freeze([
 row(9,'Historical closed outer shell','Original Palace representation, unmodified and passive.','exterior'),
 row(10,'Historical closure plates','Historical passive closure representation.','front'),
 row(2,'Historical auxiliary case','Nominal case only; no working controls.','front'),
 row(0,'Historical outer plate','Approximate original exterior surface.','front'),
 row(5,'Historical detached passive form','Fixed historic passive geometry.','exterior')
]);
export const directBounds=Object.freeze({whole:[[-.4245,0,-.235],[.706,1.1165,.2855]],front:[[-.4245,0,-.235],[.706,1.1165,.2855]],exterior:[[-.3635,.79,-.1895],[.0985,1.019,.088]],chart:[[.283,.79,.0115],[.639,1.1165,.2305]]});
export const directViews=Object.freeze({whole:[[1.07,1.19,1.94],[.134,.60,.025]],front:[[.125,1.175,1.78],[.142,.60,.042]],exterior:[[-.519,1.296,.712],[-.15,.884,-.041]],chart:[[.761,1.294,.953],[.461,.927,.102]]});
export const historicalBounds=Object.freeze([[-.3635,.72,-1.5065],[.1075,.949,-1.232]]);
const c=historicalBounds[0].map((v,i)=>(v+historicalBounds[1][i])/2);
export const historyViews=Object.freeze({whole:[[c[0]+.55,c[1]+.46,c[2]+.85],c],front:[[c[0],c[1]+.20,c[2]+.85],c],exterior:[[c[0]-.55,c[1]+.46,c[2]+.85],c]});
export function viewPlan(asset,view,aspect){
 if(!Number.isFinite(aspect)||aspect<=0||!['direct','history'].includes(asset))return null;
 const h=asset==='history',poses=h?historyViews:directViews;if(!Object.hasOwn(poses,view))return null;
 const [position,target]=poses[view],box=h?historicalBounds:directBounds[view],cam=new T.PerspectiveCamera(35,aspect,.002,15);
 cam.position.set(...position);cam.lookAt(...target);cam.updateMatrixWorld(true);let tangent=0;
 for(const x of [box[0][0],box[1][0]])for(const y of [box[0][1],box[1][1]])for(const z of [box[0][2],box[1][2]]){
  const q=new T.Vector3(x,y,z).applyMatrix4(cam.matrixWorldInverse),depth=-q.z;if(depth<=0)return null;tangent=Math.max(tangent,Math.abs(q.x)/(depth*aspect),Math.abs(q.y)/depth)
 }
 return {position:[...position],target:[...target],fov:Math.max(35,T.MathUtils.radToDeg(2*Math.atan(tangent/.88)))};
}
export function resolveNodes(gltf,asset){
 const expected=asset==='direct'?directNodes:asset==='history'?installedNodes:null;
 if(!expected||!gltf?.parser?.json||!gltf?.parser?.associations||gltf.parser.json.nodes.length!==expected.length||!gltf.parser.json.nodes.every((n,i)=>n.name===expected[i]))throw Error('Unexpected documentary model node roster');
 const result=new Map();gltf.scene.traverse(o=>{const a=gltf.parser.associations.get(o);if(a?.nodes!==undefined){if(result.has(a.nodes))throw Error('Ambiguous documentary node');result.set(a.nodes,o)}});
 if(result.size!==expected.length||!expected.every((_,i)=>result.has(i)))throw Error('Missing documentary node association');return result;
}
export function documentaryOwners(nodes){
 const actions=new Map();
 for(const [index,name,action] of [[5,'display','view'],[6,'select_rectangle','select:rectangle'],[7,'select_notched','select:notched'],[8,'select_flat','select:flat']]){
  const node=nodes.get(index);if(!node||directNodes[index]!==name)throw Error('Original detached control missing');
  node.traverse(o=>{if(o.isMesh)actions.set(o,action)});if(![...actions.values()].includes(action))throw Error('Missing detached control mesh');
 }
 return actions;
}
