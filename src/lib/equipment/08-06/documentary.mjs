import * as T from 'three';
import {directNodes,installedNodes} from './node-roster.mjs';
export {directNodes,installedNodes};
const row=(index,label,note,view)=>Object.freeze({id:String(index),index,label,note,view});
export const directParts=Object.freeze([
 row(1,'Original base plate','Original nominal 425 × 670 × 730 mm envelope includes wrist rests and joystick; the casing details are not metrology.','whole'),
 row(17,'Original top casing','Photo-informed original housing representation; internal structure unverified.','front'),
 row(39,'Stereo microscope body','Original documentary binocular optics; no optical calibration or actual imaging.','optics'),
 row(40,'Objective barrel','Original passive microscope silhouette; lens and magnification not inferred.','optics'),
 row(42,'Focus-shaped knob','Original passive control geometry; no focusing command or calibration.','optics'),
 row(14,'Original replay-shaped button','Original virtual control shape. In this viewer it is a label, not an equipment command.','front'),
 row(50,'X/Y carriage','Original stage representation; real axis dimensions and motion not inferred.','stage'),
 row(51,'Round stage platen','Original passive workholder silhouette; no clamping or vacuum operation.','stage'),
 row(56,'Inert coupon seat','Original teaching fixture representation; separate exact legacy visual preview only.','stage'),
 row(58,'Three-bond teaching coupon','Original enlarged fictional coupon, not actual bond-wire metrology.','stage'),
 row(59,'Teaching bond B1','Original passive B1 marker; the legacy viewer retains its fixed data replay.','stage'),
 row(70,'Teaching bond B2','Original passive B2 marker; not a measured bond.','stage'),
 row(81,'Teaching bond B3','Original passive B3 marker; not a measured bond.','stage'),
 row(92,'Cartridge mount','Original inferred mount shape. OEM quick-change cartridge family documented; mechanical internals unverified.','head'),
 row(94,'WP100g cartridge silhouette','Original legacy wire-pull cartridge representation. Nominal family capacity is documentary, not a current calibrated load.','head'),
 row(96,'Hook shaft','Original virtual hook representation; separately preview the authored position, not an operational approach.','head'),
 row(98,'Hook curve','Original authored enlarged hook bend; no hook diameter or actual contact claim.','stage'),
 row(35,'Rear power-shaped panel','Original inferred decorative rear connector, not a verified installed port.','rear'),
 row(36,'Rear data-shaped panel','Original inferred decorative rear connector, not a verified installed port.','rear'),
 row(37,'Rear vacuum-shaped panel','Original inferred decorative rear connector; no supply or vacuum use modeled.','rear')
]);
export const installedParts=Object.freeze([
 row(166,'Historical solid base','Original installed Palace geometry in its original coordinates; photo-informed passive exterior.','whole'),
 row(179,'Historical upper casting','Original installed passive chassis representation, not a scan.','front'),
 row(0,'Historical binocular mount','Original historical passive optic support; configuration-specific details unknown.','optics'),
 row(160,'Historical prism body','Original historical author-labeled optics shape, not verified optical internals.','optics'),
 row(155,'Historical eyepiece surface','Original passive lens silhouette; no optical simulation.','optics'),
 row(5,'Historical cartridge carriage','Original passive quick-change representation; exact release mechanism unknown.','head'),
 row(11,'Historical WP100 body','Original historical wire-pull cartridge silhouette, not a measured unit.','head'),
 row(8,'Historical hook chuck','Original passive tool-holder representation; no tooling dimensions or release procedure.','head'),
 row(9,'Historical hook bow','Original passive author-modeled J-shaped hook. No operational or calibrated contact.','stage'),
 row(46,'Historical head support','Original static support geometry; no axis movement.','head'),
 row(13,'Historical stage platen','Original passive round workholder geometry.','stage'),
 row(14,'Historical clamp jaw','Original static clamp depiction; no force or operation.','stage'),
 row(43,'Historical X saddle','Original static carriage depiction.','stage'),
 row(30,'Historical teaching specimen','Original miniature inert teaching coupon, not an actual sample.','stage'),
 row(24,'Historical B1 wire silhouette','Original passive fictional wire representation.','stage'),
 row(26,'Historical B2 wire silhouette','Original passive fictional wire representation.','stage'),
 row(28,'Historical B3 wire silhouette','Original passive fictional wire representation.','stage'),
 row(67,'Historical left joystick','Original passive operator control representation.','front'),
 row(69,'Historical right joystick','Original passive operator control representation.','front'),
 row(125,'Historical mock replay key','Original decorative educational control. No machine command.','front'),
 row(133,'Historical rear panel','Original inferred rear connector arrangement.','rear'),
 row(132,'Historical power-shaped cap','Original passive decorative cap; no installed electrical claim.','rear')
]);
const D=Object.freeze({whole:[[-.213,-.001,-.366],[.213,.671,.366]],front:[[-.213,-.001,-.366],[.213,.671,.366]],head:[[-.112,.192,-.065],[.080,.401,.112]],stage:[[-.125,.123,-.082],[.125,.211,.132]],optics:[[-.040,.374,.06],[.167,.575,.285]],rear:[[-.213,-.001,-.366],[.213,.671,.366]]});
const E=Object.freeze({...D,left:[[-.206,.199,-.215],[-.040,.668,.123]],coupon:[[-.092,.14,.01],[.093,.221,.103]]});
const H=Object.freeze({whole:[[-.213,.920,-1.086],[.213,1.592,-.354]],front:[[-.213,.920,-1.086],[.213,1.592,-.354]],head:[[-.100,1.118,-.770],[.06,1.421,-.615]],stage:[[-.119,1.054,-.797],[.119,1.138,-.565]],optics:[[.045,1.32,-.740],[.167,1.50,-.440]],rear:[[-.213,.920,-1.086],[.213,1.592,-.354]]});
export const directBounds=D,historicalBounds=H;
export const directViews=Object.freeze({whole:[[.65,.68,1.03],[0,.34,-.024]],front:[[.01,.51,1.22],[0,.34,0]],head:[[.24,.47,.46],[-.025,.28,.04]],stage:[[.17,.30,.35],[0,.163,.04]],optics:[[.34,.67,.52],[.08,.48,.13]],rear:[[.66,.61,-.98],[0,.34,-.11]]});
export const enhancedViews=Object.freeze({...directViews,left:[[-.67,.58,.52],[-.115,.425,-.047]],coupon:[[.20,.26,.29],[0,.171,.053]]});
export const historyViews=Object.freeze({whole:[[.65,1.6015,.31],[0,1.2615,-.744]],front:[[.01,1.4315,.50],[0,1.2615,-.72]],head:[[.24,1.3915,-.26],[-.025,1.2015,-.68]],stage:[[.17,1.2215,-.37],[0,1.0845,-.68]],optics:[[.34,1.5915,-.20],[.08,1.4015,-.59]],rear:[[.66,1.5315,-1.70],[0,1.2615,-.83]]});
export const preview=Object.freeze({stage:Object.freeze({'B1':.015,'B2':0,'B3':-.015}),hookDropM:-.024});
export function previewPose(nodes,asset,stage,hook,seated){
 if(asset!=='direct'||typeof stage!=='string'||!Object.hasOwn(preview.stage,stage)||typeof hook!=='boolean'||typeof seated!=='boolean'||hook&&!seated||nodes.get(55)?.name!=='Stage_X'||nodes.get(93)?.name!=='Hook_pose'||nodes.get(57)?.name!=='Specimen')return false;
 // Original legacy visual poses only; the older static trace/replay is a
 // separate archived experience. No destructive event is generated here.
 const assembly=nodes.get(55),tool=nodes.get(93),specimen=nodes.get(57);
 assembly.position.x=preview.stage[stage];tool.position.y=hook?preview.hookDropM:0;specimen.visible=seated;
 for(const i of [62,73,84])nodes.get(i).visible=true;
 for(const i of [68,69,79,80,90,91])nodes.get(i).visible=false;
 assembly.updateMatrixWorld(true);tool.updateMatrixWorld(true);return true
}
export function viewPlan(asset,view,aspect){
 if(!Number.isFinite(aspect)||aspect<=0||!['enhanced','direct','history'].includes(asset))return null;
 const hist=asset==='history',poses=hist?historyViews:asset==='enhanced'?enhancedViews:directViews;
 if(!Object.hasOwn(poses,view))return null;
 const [position,target]=poses[view],box=(hist?H:asset==='enhanced'?E:D)[view],cam=new T.PerspectiveCamera(40,aspect,.003,8);
 cam.position.set(...position);cam.lookAt(...target);cam.updateMatrixWorld(true);let tangent=0;
 for(const x of [box[0][0],box[1][0]])for(const y of [box[0][1],box[1][1]])for(const z of [box[0][2],box[1][2]]){
  const q=new T.Vector3(x,y,z).applyMatrix4(cam.matrixWorldInverse),depth=-q.z;if(depth<=0)return null;tangent=Math.max(tangent,Math.abs(q.x)/(depth*aspect),Math.abs(q.y)/depth)
 }
 return {position:[...position],target:[...target],fov:Math.max(40,T.MathUtils.radToDeg(2*Math.atan(tangent/.86)))}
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
