import * as T from 'three';
import {directNodes,installedNodes} from './node-roster.mjs';
export {directNodes,installedNodes};
const row=(index,label,note,view)=>Object.freeze({id:String(index),index,label,note,view});
export const directParts=Object.freeze([
 row(11,'Original cabinet','Photo-informed nominal enclosure, not a dimensioned manufacturer assembly.','front'),
 row(2,'Clear virtual guard','Original inferred swing panel. A visual pose preview is not a hardware interlock.','front'),
 row(3,'Guard handle','Original virtual handle; no operational command.','front'),
 row(4,'Guard frame','Original author-modeled supporting geometry.','front'),
 row(13,'Front control fascia','Original decorative control face; no firmware or electrical status.','front'),
 row(21,'Standby-shaped key','Original documentary button geometry; no actual power control.','front'),
 row(26,'Run-shaped key','Original documentary button geometry; no actual machine command.','front'),
 row(6,'Pickup-shaped key','Original documentary button geometry. The separate preview uses the legacy visual joint only.','front'),
 row(7,'Witness-shaped key','Original documentary button geometry; no actual sample handling.','front'),
 row(12,'Optical station frame','Original combined satin guide and camera/chuck representations. Specific internal mechanism unverified.','stage'),
 row(17,'Virtual pickup head','Original authored two-mesh assembly and visual approach pose. Not a process or calibrated travel.','head'),
 row(22,'Receiver clamp','Original inferred fixture representation; no clamping action or force.','stage'),
 row(23,'Receiver ferrule','Original inert nominal ferrule silhouette; no actual optical emission or detection.','stage'),
 row(27,'Fictional witness','Original 4 mm virtual witness; no material or sample.','head'),
 row(30,'Operator display','Original unpowered authored console geometry.','console'),
 row(29,'Workstation support','Original approximate support and stand.','console')
]);
export const installedParts=Object.freeze([
 row(82,'Historical cabinet','Original installed photo-informed passive cabinet, not a metrology scan.','front'),
 row(102,'Historical front fascia','Original decorative front panel; no firmware status.','front'),
 row(83,'Historical stop-shaped key','Historical passive shape only. No safety or electrical operation.','front'),
 row(103,'Historical optical deck','Original passive deck from the installed model.','stage'),
 row(85,'Historical central chuck','Original passive central holder; actual dimensions and mechanics unverified.','stage'),
 row(77,'Historical bottom-view barrel','Original author-labeled passive camera barrel; no imaging simulation.','stage'),
 row(78,'Historical bottom-view lens','Original inferred lens silhouette; no calibration.','stage'),
 row(119,'PUT1 cantilever','Historical left placement assembly as drawn; physical kinematics unverified.','left'),
 row(120,'PUT1 dummy nozzle','Original historical inert tip representation.','left'),
 row(123,'PUT1 camera objective','Original historical passive optical assembly.','left'),
 row(129,'PUT1 vertical carriage','Historical static guide and carriage shape.','left'),
 row(134,'PUT1 saddle','Historical static lateral positioning shape.','left'),
 row(142,'PUT2 cantilever','Historical right placement assembly as drawn; physical kinematics unverified.','right'),
 row(143,'PUT2 dummy nozzle','Original historical inert tip representation.','right'),
 row(146,'PUT2 camera objective','Original historical passive optical assembly.','right'),
 row(152,'PUT2 vertical carriage','Historical static guide and carriage shape.','right'),
 row(157,'PUT2 saddle','Historical passive lateral positioning shape.','right'),
 row(64,'Historical left-screen original image','Exact original installed display bitmap, not live machine software.','console'),
 row(66,'Historical right-screen original image','Exact original installed display bitmap, not live machine software.','console'),
 row(2,'Historical keyboard','Original passive keyboard body.','console'),
 row(116,'Historical service panel','Original passive service geometry.','rear'),
 row(163,'Historical rear service cap','Original passive connector-shaped part.','rear')
]);
const D=Object.freeze({whole:[[-.481,-.001,-.401],[1.157,1.709,.419]],front:[[-.481,-.001,-.401],[.481,1.709,.419]],stage:[[-.30,.94,-.29],[.30,1.40,.24]],head:[[-.09,1.04,-.02],[.10,1.34,.23]],console:[[.454,0,-.2],[1.157,1.54,.254]],rear:[[-.481,-.001,-.401],[.481,1.709,.419]]});
const H=Object.freeze({whole:[[-.791,-.001,-1.206],[.847,1.709,-.399]],front:[[-.791,-.001,-1.206],[.171,1.709,-.399]],stage:[[-.67,.97,-.98],[.05,1.49,-.62]],left:[[-.67,1.03,-.92],[-.35,1.49,-.68]],right:[[-.27,1.03,-.92],[.05,1.49,-.68]],console:[[.14,0,-1.011],[.85,1.54,-.56]],rear:[[-.791,-.001,-1.206],[.171,1.709,-.399]]});
export const directBounds=D,historicalBounds=H;
export const directViews=Object.freeze({whole:[[1.29,1.66,2.72],[.24,.90,.02]],front:[[.22,1.36,2.65],[0,.87,0]],stage:[[.48,1.68,1.03],[0,1.16,.05]],head:[[.32,1.48,.77],[.015,1.18,.115]],console:[[1.72,1.64,1.37],[.8,.83,.02]],rear:[[.57,1.46,-2.55],[0,.87,0]]});
export const historyViews=Object.freeze({whole:[[.98,1.66,1.91],[-.07,.90,-.79]],front:[[-.10,1.36,1.84],[-.31,.87,-.81]],stage:[[.17,1.68,.22],[-.31,1.18,-.76]],left:[[-.07,1.58,.02],[-.50,1.24,-.79]],right:[[.36,1.58,.02],[-.10,1.24,-.79]],console:[[1.41,1.64,.56],[.49,.83,-.79]],rear:[[.26,1.46,-3.36],[-.31,.87,-.81]]});
export const preview=Object.freeze({guardDegrees:-72,headVisualApproachM:.0295});
export function previewPose(nodes,asset,open,approach){
 if(asset!=='direct'||typeof open!=='boolean'||typeof approach!=='boolean'||nodes.get(5)?.name!=='guard_hinge'||nodes.get(17)?.name!=='pickup_head')return false;
 // Exact original legacy visual-motion contract, not actual device kinematics.
 const guard=nodes.get(5),head=nodes.get(17);
 guard.rotation.y=open?preview.guardDegrees*Math.PI/180:0;
 head.position.y=1.2079999446868896-(approach?preview.headVisualApproachM:0);
 guard.updateMatrixWorld(true);head.updateMatrixWorld(true);return true
}
export function viewPlan(asset,view,aspect,open=false){
 if(!Number.isFinite(aspect)||aspect<=0||!['direct','history'].includes(asset)||typeof open!=='boolean')return null;
 const hist=asset==='history',poses=hist?historyViews:directViews;
 if(!Object.hasOwn(poses,view))return null;
 const [position,target]=poses[view];
 let box=(hist?H:D)[view];
 if(!hist&&open&&(view==='front'||view==='whole'))box=[[box[0][0],box[0][1],box[0][2]],[box[1][0],box[1][1],Math.max(box[1][2],1.22)]];
 const cam=new T.PerspectiveCamera(40,aspect,.006,15);
 cam.position.set(...position);cam.lookAt(...target);cam.updateMatrixWorld(true);let tangent=0;
 for(const x of [box[0][0],box[1][0]])for(const y of [box[0][1],box[1][1]])for(const z of [box[0][2],box[1][2]]){
  const q=new T.Vector3(x,y,z).applyMatrix4(cam.matrixWorldInverse),depth=-q.z;if(depth<=0)return null;tangent=Math.max(tangent,Math.abs(q.x)/(depth*aspect),Math.abs(q.y)/depth)
 }
 return {position:[...position],target:[...target],fov:Math.max(40,T.MathUtils.radToDeg(2*Math.atan(tangent/.88)))}
}
export function resolveNodes(gltf,asset){
 const expected=asset==='direct'?directNodes:asset==='history'?installedNodes:null;
 if(!expected||!gltf?.parser?.json||!gltf?.parser?.associations||gltf.parser.json.nodes.length!==expected.length||!gltf.parser.json.nodes.every((n,i)=>(n.name??null)===expected[i]))throw Error('Unexpected documentary node roster');
 const result=new Map();gltf.scene.traverse(o=>{const a=gltf.parser.associations.get(o);if(a?.nodes!==undefined){if(result.has(a.nodes))throw Error('Ambiguous documentary node');result.set(a.nodes,o)}});
 if(result.size!==expected.length||!expected.every((_,i)=>result.has(i)))throw Error('Missing documentary node association');return result
}
export function documentaryOwners(nodes,asset){
 const actions=new Map(),parts=asset==='direct'?directParts:asset==='history'?installedParts:null;
 if(!parts)throw Error('Unknown asset');
 for(const p of parts){const node=nodes.get(p.index);if(!node)throw Error('Missing part');node.traverse(o=>{if(o.isMesh){if(actions.has(o))throw Error('Ambiguous documentary part mesh');actions.set(o,p.id)}})}
 return actions
}
