import * as T from 'three';
export const directNodes=Object.freeze(['stand','left_shell','right_shell','opaque_front','desk','drawing_display','select_AB','select_BC','select_CA']);
export const installedNodes=Object.freeze(['Correct_exact_white_model_identity','Immovable_left_inset_dark_surround_trace','Left_arched_cover_base_hidden_join','Opaque_fully_closed_narrow_right_lower_strip','Purple_continuous_arched_top_shell','Static-only_museum_face_legend','Browser batch · Dark ivory-gray decorative closed accent','Browser batch · Neutral pale manufacturer painted enclosure','Browser batch · Exact BD FACSAria II mid-indigo daylight shell interpretation','Browser batch · Light neutral static off-white outer panel','Browser batch · Dark cover blank floor foot','Browser batch · Gray appearance furniture noninstrument structure frame','Browser batch · Dark cover blank floor foot']);
export const directParts=Object.freeze([
 ['stand','Instrument stand','Original modeled furniture; not part of the instrument.','front'],
 ['left_shell','Left exterior cover','Closed original outer surface, estimated trim; not an optics model.','exterior'],
 ['right_shell','Right upper exterior','Closed original outer surface; source drawing supports exterior only.','exterior'],
 ['opaque_front','Opaque front region','Original surrogate surface. OEM identifies separate front chambers, but their interiors are not represented.','exterior'],
 ['desk','Detached triangle desk','Original non-instrument teaching furniture.','desk'],
 ['drawing_display','Triangle display','Original drawing display; read only the current abstract side.','desk'],
 ['select_AB','Segment AB key','Original detached drawing side key.','desk'],
 ['select_BC','Segment BC key','Original detached drawing side key.','desk'],
 ['select_CA','Segment CA key','Original detached drawing side key.','desk']
].map(([id,label,note,view])=>Object.freeze({id,label,note,view})));
export const installedParts=Object.freeze([
 [0,'Model identity','Installed historical visual identity label; no instrument control.'],
 [1,'Left inset trace','Installed decorative closed surface.'],[2,'Left cover join','Installed decorative closed cover join.'],
 [3,'Closed lower strip','Installed passive opaque front strip.'],[4,'Indigo arched cover','Installed outer cover only.'],
 [5,'Museum face legend','Installed static visual legend.'],[11,'Furniture frame','Installed supporting furniture, not instrument internals.']
].map(([index,label,note])=>Object.freeze({id:'history-'+index,index,label,note,view:'front'})));
export const directViews=Object.freeze({bench:Object.freeze([[1.77,1.78,3.65],[.016,.78,.02]]),front:Object.freeze([[-.02,1.31,3.33],[.016,.79,.065]]),exterior:Object.freeze([[-1.27,1.58,1.96],[-.535,1.12,-.043]]),desk:Object.freeze([[1.021,1.453,1.216],[.615,.998,.118]])});
export const directBounds=Object.freeze({bench:[[-1.21,0,-.488],[.982,1.485,.364]],front:[[-1.21,0,-.488],[.982,1.485,.364]],exterior:[[-1.145,.775,-.437],[.075,1.485,.273]],desk:[[.415,.780,-.020],[.815,1.232,.275]]});
export const historicalBounds=Object.freeze([[-1.1490000486373901,0,-2.1409999656677243],[.07900001853704453,1.4850000143051147,-1.3829999792575836]]);
const historyCenter=historicalBounds[0].map((v,i)=>(v+historicalBounds[1][i])/2);
export const historyViews=Object.freeze({bench:[[historyCenter[0]+1.8,historyCenter[1]+1.2,historyCenter[2]+2.7],historyCenter],front:[[historyCenter[0],historyCenter[1]+.3,historyCenter[2]+2.9],historyCenter],exterior:[[historyCenter[0]-1.4,historyCenter[1]+.6,historyCenter[2]+2.1],historyCenter]});
export function viewPlan(asset,view,aspect){
 if(!Number.isFinite(aspect)||aspect<=0)return null;
 const history=asset==='history';if(!history&&asset!=='direct')return null;
 const poses=history?historyViews:directViews;if(!Object.hasOwn(poses,view))return null;
 const [p,target]=poses[view],box=history?historicalBounds:directBounds[view],c=new T.PerspectiveCamera(35,aspect,.006,15);
 c.position.set(...p);c.lookAt(...target);c.updateMatrixWorld(true);let t=0;
 for(const x of [box[0][0],box[1][0]])for(const y of [box[0][1],box[1][1]])for(const z of [box[0][2],box[1][2]]){
  const q=new T.Vector3(x,y,z).applyMatrix4(c.matrixWorldInverse),depth=-q.z;if(depth<=0)return null;t=Math.max(t,Math.abs(q.x)/(depth*aspect),Math.abs(q.y)/depth)
 }
 return {position:[...p],target:[...target],fov:Math.max(35,T.MathUtils.radToDeg(2*Math.atan(t/.88)))};
}
// Resolve exact raw GLB node index via GLTFLoader associations, not a display name
// that the loader may sanitize or disambiguate.
export function resolveNodes(gltf,asset){
 const expected=asset==='direct'?directNodes:asset==='history'?installedNodes:null;
 if(!expected||!gltf?.parser?.json||!gltf?.parser?.associations||gltf.parser.json.nodes.length!==expected.length||!gltf.parser.json.nodes.every((n,i)=>n.name===expected[i]))throw Error('Unexpected documentary model node roster');
 const result=new Map();gltf.scene.traverse(o=>{const a=gltf.parser.associations.get(o);if(a?.nodes!==undefined){if(result.has(a.nodes))throw Error('Ambiguous documentary node');result.set(a.nodes,o)}});
 if(result.size!==expected.length||!expected.every((_,i)=>result.has(i)))throw Error('Missing documentary node association');return result;
}
export function documentaryOwners(nodes){
 const actions=new Map();for(const [index,id]of [[5,'view'],[6,'select:AB'],[7,'select:BC'],[8,'select:CA']]){
  const node=nodes.get(index);if(!node||node.userData?.action!==id)throw Error('Unexpected original detached action '+id);
  node.traverse(o=>{if(o.isMesh)actions.set(o,id)});
 }
 for(const i of [0,1,2,3,4])if(nodes.get(i)?.userData?.action)throw Error('Unexpected original instrument action');
 return actions;
}

