import * as T from 'three';
import {parts as enhancedParts,KEYS} from './enhanced-model.mjs';
export const assets=Object.freeze({
 direct:Object.freeze({url:'/equipment/02-07/laurell.glb',bytes:152144,sha256:'56e5e614cd22ec948c073bcc519e6c66b64609ab16a5fe911b0a31fabca7e087',nodes:81,meshes:73}),
 history:Object.freeze({url:'/simulations/crystal-palace/working-models/02-07.glb.gz',bytes:57212,sha256:'bf2e9437c5365e633bb7b9fff53eeb40dae24d814faec33f35cdb948b5837c89',rawBytes:217324,rawSHA:'9a462fae1a53f1ef15355667ab2414d63ae7829a65fbb8d9df8bc4d4f3797ba9',nodes:97,meshes:97})
});
const keys=['select','run','edit','info','vac','f1','f2','up','left','down','right','pageup','pagedown','start','stop','pause','fwd'];
const between=(i,a,b)=>i>=a&&i<=b;
function idFor(a,i){
 if(a==='direct'){
  if(between(i,2,7))return'cabinet';if(between(i,8,11))return'bowl';if(between(i,12,13)||i===35)return'latch';if(between(i,14,15))return'identification';if(between(i,16,18))return'hinge';if(between(i,20,34))return'lid';if(between(i,37,41))return'chuck';if(between(i,43,45))return'wafer';if(i===47||i===48||i===68)return'controller';if(i===49||i===50)return'display';if(between(i,51,67))return'key-'+keys[i-51];if(i===70)return'drain';if(i===71||i===72)return'collector';if(between(i,73,76))return'utilities';if(between(i,78,80))return'pipette';return null
 }
 if(between(i,0,5))return'cabinet';if(between(i,6,9))return'bowl';if(between(i,10,15)||i===41)return'latch';if(between(i,16,17))return'identification';if(between(i,18,20)||between(i,24,26))return'hinge';if(i===23)return'gutter';if(i===21||i===22||between(i,27,40))return'lid';if(between(i,42,46))return'chuck';
 if(between(i,47,53)||i===77||i===78)return'controller';if(i===54||i===55)return'display';if(between(i,56,63))return'key-'+keys[Math.floor((i-56)/2)];if(between(i,64,76))return'key-'+keys[i-60];
 if(between(i,79,86))return'key-'+['select','run','vac','up','down','start','stop','pause'][i-79];if(i===87)return'drain';if(i===88||i===89)return'collector';if(between(i,90,93))return'utilities';if(between(i,94,96))return'pipette';return null
}
export function resolveNodes(gltf,a){
 const nodes=new Map();gltf.scene.traverse(o=>{const i=gltf.parser.associations.get(o)?.nodes;if(Number.isInteger(i)){if(nodes.has(i))throw Error('Repeated original node');nodes.set(i,o)}});
 if(nodes.size!==assets[a].nodes||[...Array(nodes.size)].some((_,i)=>!nodes.has(i)))throw Error('Exact original node roster mismatch');
 return nodes
}
export function documentaryOwners(nodes,a){
 const owners=new Map(),glazing=new Set(),ids=new Set();
 for(const [i,o]of nodes){if(o.isMesh){const id=idFor(a,i);if(!id)throw Error('Unassigned original mesh '+i);owners.set(o,id);ids.add(id);if((a==='direct'?[21,71]:[27,88]).includes(i))glazing.add(o)}}
 if(owners.size!==assets[a].meshes)throw Error('Exact original mesh count mismatch');
 return {owners,glazing,ids}
}
const extra={id:'pipette',label:'Original inferred manual pipette',view:'bowl'};
const names=[...enhancedParts,extra],recordParts=(a)=>Object.freeze(names.filter(p=>[...Array(assets[a].nodes)].some((_,i)=>idFor(a,i)===p.id)).map(p=>Object.freeze({...p,label:p.id.startsWith('key-')?p.label.replace(' (inert relief)',' (original source geometry)'):p.label,note:'Immutable '+(a==='direct'?'original metric reference':'historical installed Palace comparator')+'; no manufacturer measurement.'})));
export const directParts=recordParts('direct'),installedParts=recordParts('history');
export {enhancedParts};
const views={
 whole:{p:[.66,.56,.76],t:[0,.225,-.018],f:42,b:[[-.295,0,-.315],[.28,.51,.259]]},
 front:{p:[0,.32,.82],t:[0,.16,.018],f:39,b:[[-.13,0,-.13],[.275,.298,.162]]},
 rear:{p:[.48,.36,-.68],t:[.01,.145,-.125],f:38,b:[[-.135,0,-.301],[.28,.295,-.06]]},
 bowl:{p:[-.15,.63,.38],t:[0,.215,0],f:38,b:[[-.13,.185,-.13],[.13,.302,.13]]},
 lid:{p:[.22,.58,.43],t:[0,.35,-.09],f:37,b:[[-.13,.19,-.15],[.13,.512,.14]]},
 chuck:{p:[.11,.355,.20],t:[0,.225,0],f:36,b:[[-.046,.19,-.046],[.046,.25,.046]]},
 rack:{p:[-.37,.31,.40],t:[-.20,.018,.175],f:36,b:[[-.286,0,.09],[-.112,.025,.26]]},
 controller:{p:[.205,.34,.47],t:[.205,.085,.075],f:35,b:[[.136,0,-.045],[.274,.218,.170]]},
 feet:{p:[.48,.10,.45],t:[0,.025,0],f:39,b:[[-.13,0,-.13],[.13,.055,.13]]}
};
export const enhancedViews=Object.freeze(Object.keys(views)),directViews=Object.freeze(enhancedViews.filter(v=>v!=='rack')),historyViews=directViews;
export function viewPlan(a,v,aspect){
 if(!Number.isFinite(aspect)||aspect<=0||!(a==='enhanced'?enhancedViews:a==='history'?historyViews:directViews).includes(v))return null;
 const q=views[v],target=new T.Vector3(...q.t),axis=new T.Vector3(...q.p).sub(target),distance0=axis.length();axis.normalize();
 const right=new T.Vector3(0,1,0).cross(axis).normalize(),up=axis.clone().cross(right),f=Math.tan(q.f*Math.PI/360)*.90;
 let distance=distance0;for(const x of [q.b[0][0],q.b[1][0]])for(const y of [q.b[0][1],q.b[1][1]])for(const z of [q.b[0][2],q.b[1][2]]){
  const d=new T.Vector3(x,y,z).sub(target);distance=Math.max(distance,d.dot(axis)+Math.abs(d.dot(right))/(f*aspect),d.dot(axis)+Math.abs(d.dot(up))/f)
 }
 const offset=a==='history'?new T.Vector3(-.09,.886,-.7):new T.Vector3();return {position:target.clone().addScaledVector(axis,distance).add(offset).toArray(),target:target.add(offset).toArray(),fov:q.f}
}
export function visibleMesh(m){for(let o=m;o;o=o.parent)if(!o.visible)return false;return true}
export function frontmost(hits,record,selected=null){return hits.find(h=>visibleMesh(h.object)&&(!record.glazing.has(h.object)||selected!==null&&record.owners.get(h.object)===selected))}
export function visibleAnchor(record,id,camera){
 const scene=record.scene;scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const candidates=[];
 for(const [m,o]of record.owners){if(o!==id||!visibleMesh(m)||!scene.getObjectById(m.id))continue;const g=m.geometry,p=g.attributes.position,index=g.index,n=index?index.count:p.count,step=Math.max(3,3*Math.floor(n/57));for(let i=0;i+2<n;i+=step){
  const at=j=>new T.Vector3().fromBufferAttribute(p,index?index.getX(j):j);
  const q=at(i).add(at(i+1)).add(at(i+2)).multiplyScalar(1/3).applyMatrix4(m.matrixWorld).project(camera);
  if(![q.x,q.y,q.z].every(Number.isFinite)||Math.abs(q.x)>.94||Math.abs(q.y)>.90||Math.abs(q.z)>1)continue;candidates.push(q)
 }}
 candidates.sort((a,b)=>a.x*a.x+a.y*a.y-b.x*b.x-b.y*b.y);const ray=new T.Raycaster(),used=[];
 for(const q of candidates){if(used.some(p=>Math.abs(p.x-q.x)<.015&&Math.abs(p.y-q.y)<.015))continue;used.push(q);if(used.length>96)break;ray.setFromCamera(new T.Vector2(q.x,q.y),camera);const h=frontmost(ray.intersectObject(scene,true),record,id);if(h&&record.owners.get(h.object)===id)return h.point.clone()}
 return null
}
