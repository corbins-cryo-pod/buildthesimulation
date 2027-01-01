import * as T from 'three';
import {enhancedParts} from './enhanced-model.mjs';
const names=[
 ['case','Lower enclosure','front'],['grille','Front grille and vent detail','front'],['base','Base and support structure','bed'],['rear','Rear housing and connector surrounds','rear'],['hinge','Hood hinges and bearing supports','rear'],['table','Integrated table and guide structure','bed'],['gantry','Rear gantry and bellows','gantry'],['head','Stationary head and camera housings','head'],['rack','Twenty-position holder rack','rack'],['hood','Original hood and glazing','hood'],['foot','Support feet','feet'],['detail','Original exterior identity and controls','front']];
const group=(a,i)=>{
 if(a==='direct'){if(i===0)return 0;if(i===1||i===7||i>=8&&i<=24)return 1;if(i===2)return 2;if(i>=3&&i<=6)return 10;if(i>=25&&i<=40)return 3;if(i>=41&&i<=44)return 4;if(i>=45&&i<=77)return 5;if(i>=78&&i<=94)return 6;if(i>=95&&i<=101)return 7;if(i>=102&&i<=122)return 8;if(i===123)return 5;return 9}
 if(i===0)return 0;if(i===1||i>=7&&i<=27)return 1;if(i===2)return 2;if(i>=3&&i<=6)return 10;if(i>=28&&i<=34)return 4;if(i>=35&&i<=55)return 3;if(i>=56&&i<=73)return 5;if(i>=74&&i<=116)return 8;if(i>=117&&i<=185)return 5;if(i>=186&&i<=212)return 6;if(i>=213&&i<=222)return 7;if(i>=223&&i<=225||i>=251)return 11;return 9
};
function rows(a){return Object.freeze(names.map(([key,label,view],i)=>Object.freeze({id:key,label,view,note:'Immutable '+(a==='direct'?'original metric reference GLB':'historical installed Palace geometry')+'; authored visual detail is not independently measured.'})).filter((_,i)=>a==='history'||i!==11))}
export const directParts=rows('direct'),installedParts=rows('history');
export function resolveNodes(gltf,a){
 const nodes=new Map();gltf.scene.traverse(o=>{const x=gltf.parser.associations.get(o);if(Number.isInteger(x?.nodes))nodes.set(x.nodes,o)});
 if(nodes.size!==(a==='direct'?129:261)||[...Array(nodes.size)].some((_,i)=>!nodes.has(i)))throw Error('Original node roster mismatch');return nodes
}
export function documentaryOwners(nodes,a){const owners=new Map();for(const [i,o]of nodes){if(o.isMesh){owners.set(o,names[group(a,i)][0]);o.userData.glazing=/hood_glazing/.test(o.name)}}return owners}
export function previewPose(nodes,a,open){if(a==='history')return false;const hood=nodes.get(128);if(!hood||hood.name!=='acoustic_hood')throw Error('Original hood identity mismatch');hood.rotation.x=open?-.78:0;hood.updateMatrixWorld(true);return true}
const views={
 whole:[[1.14,.90,1.31],[0,.27,0],36],
 front:[[.0,.64,1.48],[0,.26,0],37],
 side:[[1.47,.65,.11],[0,.27,0],37],
 rear:[[.94,.71,-1.15],[0,.25,-.03],38],
 hood:[[.90,.89,1.05],[0,.43,-.08],42],
 bed:[[.36,.66,.65],[0,.285,.035],39],
 head:[[.29,.53,.48],[0,.39,-.055],31],
 gantry:[[-.58,.59,.47],[0,.37,-.16],38],
 rack:[[-.50,.58,.48],[-.08,.31,-.13],35],
 coupon:[[.16,.48,.36],[0,.274,.082],29],
 feet:[[.64,-.16,.68],[0,.014,0],37]
};
export const enhancedViews=Object.freeze(views),directViews=Object.freeze(Object.fromEntries(Object.entries(views).filter(([k])=>k!=='coupon'))),historyViews=directViews;
export function viewPlan(a,v,aspect){const row=(a==='enhanced'?enhancedViews:a==='history'?historyViews:directViews)[v];if(!row||!Number.isFinite(aspect)||aspect<=0)return null;
 const [p,t,fov]=row.map(x=>Array.isArray(x)?[...x]:x),P=new T.Vector3(...p),Q=new T.Vector3(...t),offset=a==='history'?new T.Vector3(.17,.9,-.76):new T.Vector3();
 P.sub(Q).multiplyScalar(Math.max(1,1.10/aspect)).add(Q).add(offset);Q.add(offset);return {position:P.toArray(),target:Q.toArray(),fov}
}
export function visibleMesh(m){for(let o=m;o;o=o.parent)if(!o.visible)return false;return true}
export function frontmost(hits,owners,selected=null){return hits.find(h=>visibleMesh(h.object)&&(!h.object.userData.glazing||selected!==null&&owners.get(h.object)===selected))}
export function visibleAnchor(record,id,camera){
 const scene=record.gltf.scene;scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const candidates=[];
 for(const [m,o]of record.owners){if(o!==id||!visibleMesh(m))continue;const g=m.geometry,p=g.attributes.position,index=g.index,n=index?index.count:p.count,step=Math.max(3,3*Math.floor(n/57));for(let i=0;i+2<n;i+=step){
  const at=j=>new T.Vector3().fromBufferAttribute(p,index?index.getX(j):j);
  const q=at(i).add(at(i+1)).add(at(i+2)).multiplyScalar(1/3).applyMatrix4(m.matrixWorld).project(camera);
  if(![q.x,q.y,q.z].every(Number.isFinite)||Math.abs(q.x)>.94||Math.abs(q.y)>.90||Math.abs(q.z)>1)continue;candidates.push(q)
 }}
 candidates.sort((a,b)=>a.x*a.x+a.y*a.y-b.x*b.x-b.y*b.y);const ray=new T.Raycaster(),used=[];
 for(const q of candidates){if(used.some(p=>Math.abs(p.x-q.x)<.015&&Math.abs(p.y-q.y)<.015))continue;used.push(q);if(used.length>96)break;ray.setFromCamera(new T.Vector2(q.x,q.y),camera);const h=frontmost(ray.intersectObject(scene,true),record.owners,id);if(h&&record.owners.get(h.object)===id)return h.point.clone()}
 return null
}
