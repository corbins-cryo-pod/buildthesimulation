import * as T from 'three';
import {directNodes,installedNodes} from './node-roster.mjs';
export {directNodes,installedNodes};
const row=(index,label,note,view)=>Object.freeze({id:String(index),index,label,note,view});
export const directParts=Object.freeze([
 row(67,'5600i base','Original nominal envelope; body seams and internal layout inferred.','front'),
 row(72,'5630i scarlet head','Original simplified wedge-wedge head cap from OEM photograph.','head'),
 row(70,'Camera objective','Original schematic optical assembly; optical performance not modeled.','head'),
 row(75,'Transducer block','Illustrative static block; no ultrasonic actuation.','head'),
 row(77,'Wedge tool','Original nominal 25.4 mm tool geometry; no force or deformation.','head'),
 row(80,'Wire spool hub','Static original spool representation; feed mechanics unmodeled.','head'),
 row(111,'Workholder','Original approximate 100 mm chuck; shape and mount inferred.','stage'),
 row(90,'Mechanical clamp','Original static inferred jaw; clamping forces unmodeled.','stage'),
 row(63,'Inert coupon','Original fictional substrate, not an electronic device.','stage'),
 row(113,'XY stage','Original simplified schematic stage; not calibrated positioning.','stage'),
 row(60,'External display','Original blank virtual console geometry.','console'),
 row(56,'Keyboard','Original separate console, approximate geometry.','console'),
 row(94,'Rear service panel','Original inferred rear I/O arrangement, inspection only.','rear')
]);
export const installedParts=Object.freeze([
 row(1,'Historical chassis','Original Palace installed passive body, not a dimensional scan.','front'),
 row(84,'Historical scarlet head','Historical passive alternate visual representation.','head'),
 row(67,'Historical camera','Historical passive model, no optics.','head'),
 row(73,'Historical transducer','De-energized passive hardware representation.','head'),
 row(77,'Historical wedge barrel','Historical visible nominal 25.4 mm wedge element.','head'),
 row(69,'Historical spool','Dummy spool, passive.','head'),
 row(4,'Historical workplate','Historical perforated workplate rendering; no clamp operation.','stage'),
 row(48,'Historical clamp knob','Passive control-shaped surface, not connected to any real mechanism.','stage'),
 row(94,'Historical joystick key','Passive control-shaped surface, no command.','stage'),
 row(159,'Historical trace key','Passive control-shaped surface, no actual firmware.','front'),
 row(182,'Historical LCD','Historical original unpowered console representation.','console'),
 row(123,'Historical rear I/O','Historical original inferred passive rear panel.','rear')
]);
const fullD=[[-.3501,-.0001,-.3251],[.8796,.7001,.3281]],fullH=[[-.5101,.8999,-1.1051],[.7196,1.6018,-.4549]];
const stageD=[[-.095,.165,-.013],[.095,.255,.180]],headD=[[-.135,.218,-.052],[.123,.532,.114]],consoleD=[[.37,0,-.09],[.88,.546,.14]],machineD=[[-.3501,-.0001,-.3251],[.3501,.7001,.3281]];
const shift=(b,p)=>b.map(v=>v.map((x,i)=>x+p[i]));
const H=[-.16,.9,-.78]; // Only a camera comparison offset; historical mesh is different, not transformed.
const stageH=[[-.250,1.05,-.78],[.093,1.185,-.58]],headH=[[-.25,1.148,-.765],[-.057,1.446,-.61]],consoleH=[[.20,.90,-.90],[.72,1.445,-.65]],machineH=[[-.5101,.8999,-1.1051],[.1901,1.6018,-.4549]];
export const directBounds=Object.freeze({whole:fullD,front:machineD,rear:machineD,stage:stageD,head:headD,console:consoleD});
export const historicalBounds=Object.freeze({whole:fullH,front:machineH,rear:machineH,stage:stageH,head:headH,console:consoleH});
export const directViews=Object.freeze({whole:[[1.27,.88,1.79],[.27,.30,0]],front:[[.62,.63,1.35],[0,.34,0]],rear:[[-.31,.63,-1.31],[0,.34,0]],stage:[[.23,.38,.46],[0,.216,.084]],head:[[.35,.51,.63],[0,.38,.032]],console:[[1.02,.68,.86],[.62,.27,.02]]});
export const historyViews=Object.freeze(Object.fromEntries(Object.entries(directViews).map(([k,v])=>[k,shift(v,H)])));
export function viewPlan(asset,view,aspect){
 if(!Number.isFinite(aspect)||aspect<=0||!['direct','history'].includes(asset))return null;
 const h=asset==='history',poses=h?historyViews:directViews;if(!Object.hasOwn(poses,view))return null;
 const [position,target]=poses[view],box=(h?historicalBounds:directBounds)[view],cam=new T.PerspectiveCamera(39,aspect,.002,15);
 cam.position.set(...position);cam.lookAt(...target);cam.updateMatrixWorld(true);let tangent=0;
 for(const x of [box[0][0],box[1][0]])for(const y of [box[0][1],box[1][1]])for(const z of [box[0][2],box[1][2]]){
  const q=new T.Vector3(x,y,z).applyMatrix4(cam.matrixWorldInverse),depth=-q.z;if(depth<=0)return null;tangent=Math.max(tangent,Math.abs(q.x)/(depth*aspect),Math.abs(q.y)/depth)
 }
 return {position:[...position],target:[...target],fov:Math.max(39,T.MathUtils.radToDeg(2*Math.atan(tangent/.88)))};
}
export function resolveNodes(gltf,asset){
 const expected=asset==='direct'?directNodes:asset==='history'?installedNodes:null;
 if(!expected||!gltf?.parser?.json||!gltf?.parser?.associations||gltf.parser.json.nodes.length!==expected.length||!gltf.parser.json.nodes.every((n,i)=>(n.name??null)===expected[i]))throw Error('Unexpected documentary node roster');
 const result=new Map();gltf.scene.traverse(o=>{const a=gltf.parser.associations.get(o);if(a?.nodes!==undefined){if(result.has(a.nodes))throw Error('Ambiguous documentary node');result.set(a.nodes,o)}});
 if(result.size!==expected.length||!expected.every((_,i)=>result.has(i)))throw Error('Missing documentary node association');return result;
}
export function documentaryOwners(nodes,asset){
 const actions=new Map(),parts=asset==='direct'?directParts:asset==='history'?installedParts:null;
 if(!parts)throw Error('Unknown asset');for(const p of parts){const node=nodes.get(p.index);if(!node)throw Error('Missing part');node.traverse(o=>{if(o.isMesh){if(actions.has(o))throw Error('Ambiguous documentary part mesh');actions.set(o,p.id)}})}
 return actions;
}
