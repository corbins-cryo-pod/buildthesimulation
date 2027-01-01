import * as T from 'three';
import {directNodes,installedNodes} from './node-roster.mjs';
export {directNodes,installedNodes};
const seq=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const part=(id,indices,label,view,note)=>Object.freeze({id:String(id),indices:Object.freeze(indices),label,view,note});
export const directParts=Object.freeze([
 part(0,[0],'Original cabinet and fixed enclosure','cabinet','Selected WL-300A exterior reference, not identified installed model. Includes original passive fixed deck, controls and ventilation shapes.'),
 part(1,[1],'Opaque inspection shroud','shroud','Original movable visual shroud; the authored preview lift is not verified physical travel or an interlock.'),
 part(2,[2],'Inert package fixture','fixture','Original nominal display carrier and passive clamps; not measured tooling.'),
 part(3,[3],'Inert package and lid','fixture','Original schematic package solids. This is not a weld, fabricated specimen or inspected physical seal.'),
 part(4,[4],'Ergonomic arm and console','console','Original inferred external arm and keyboard support; fixed documentary shape.'),
 part(5,[5],'Inactive display panel','console','Original camera-display silhouette, no operating interface or machine command.')
]);
export const installedParts=Object.freeze([
 part(0,[0],'Historical control surface bracket','console','Archived external mounting shape.'),
 part(1,[1,2],'Historical inactive display legends','console','Archived label surfaces, no live instrument information.'),
 part(3,seq(3,43),'Historical keyboard plate and keys','console','Fixed passive key silhouettes; no real commands.'),
 part(44,[44,45,46],'Historical monitor enclosure','console','Archived passive monitor, glass and rear mount.'),
 part(47,[47,48,50,51,52],'Historical monitor support and arm','console','Fixed archived support and hinge shapes.'),
 part(49,[49],'Historical pointing pad','console','Inactive pointing surface.'),
 part(53,[53,89,94,102],'Historical maker/model/exterior badges','cabinet','Archived visible badges do not establish installed model identity.'),
 part(54,[54,67,68,90,91,92,93,103],'Historical lower enclosure and seams','cabinet','Closed cabinet silhouette; no inferred interior.'),
 part(55,seq(55,66),'Historical casters and forks','cabinet','Archived wheel shapes, passive.'),
 part(69,[69,84],'Historical disconnect silhouette','cabinet','External fixed passive geometry; not a safety-control representation.'),
 part(70,[70,71],'Historical fixed ergonomic mount','cabinet','Archived rigid attachment and receiver.'),
 part(72,seq(72,77),'Historical fixed console vents','cabinet','External ventilation silhouettes, no air-system claim.'),
 part(78,[78,79,80,81,83],'Historical pulls and grip details','shroud','Fixed opaque cabinet external handle geometry.'),
 part(82,[82,95,122],'Historical solid opaque front cover','shroud','Archived closed cover; no transparent path, active laser or interior visualization.'),
 part(85,seq(85,88),'Historical inactive panel inserts','cabinet','Fixed cosmetic shapes, not status signals.'),
 part(96,seq(96,99),'Historical captive fastener silhouettes','cabinet','Original passive fastener representations.'),
 part(100,[100,101],'Historical outboard module silhouettes','cabinet','Closed outer housings; contents unknown.'),
 part(104,seq(104,108),'Historical rear enclosure and blank plates','rear','Closed factory rear panel and capped blank shapes.'),
 part(109,seq(109,119),'Historical rear grille details','rear','Archived narrow grille geometry, no internal hardware claim.'),
 part(120,[120],'Historical shielded rear stub','rear','Archived inactive closed stub.'),
 part(121,[121],'Historical recessed command face','cabinet','Fixed external face, no simulated safety or command state.'),
 part(123,seq(123,138),'Historical side module vent details','side','Original fixed side ventilation patterns.')
]);
const directBounds={whole:[[-.543,0,-.44],[1.032,2.305,.463]],cabinet:[[-.543,0,-.44],[.543,1.88,.445]],shroud:[[-.505,.937,.397],[.505,2.260,.44]],fixture:[[-.118,.944,.077],[.118,.990,.253]],console:[[.540,1.027,.076],[1.032,1.601,.463]],rear:[[-.543,0,-.44],[.543,1.88,.445]]};
const historyBounds={whole:[[-.693,-.000001,-1.228],[.879,1.88,-.336]],cabinet:[[-.693,-.000001,-1.166],[.393,1.88,-.336]],shroud:[[-.575,1.031,-1.142],[.275,1.88,-.336]],console:[[.367,1.033,-.639],[.879,1.54,-.383]],rear:[[-.556,.113,-1.228],[.256,.966,-1.125]],side:[[-.669,.334,-.499],[.369,.493,-.493]]};
export const directViews=Object.freeze({whole:[[2,1.91,4.37],[.22,1.13,.04]],cabinet:[[.5,1.25,3.4],[0,.95,.02]],shroud:[[.15,1.85,2.7],[0,1.6,.42]],fixture:[[.33,1.42,1.34],[0,1.0,.165]],console:[[1.80,1.76,1.40],[.78,1.32,.25]],rear:[[1.7,1.4,-3.4],[0,.95,0]]});
export const historyViews=Object.freeze({whole:[[1.85,1.91,3.65],[.07,.98,-.72]],cabinet:[[.25,1.25,2.7],[-.15,.95,-.74]],shroud:[[.0,1.8,1.5],[-.15,1.46,-.72]],console:[[1.7,1.76,.62],[.63,1.29,-.5]],rear:[[.25,1.20,-2.75],[-.15,.55,-1.17]],side:[[.2,.9,.76],[-.15,.42,-.50]]});
export const assets=Object.freeze({
 direct:Object.freeze({url:'/equipment/08-08/amada-wl-300a.glb',bytes:109332,sha256:'7c6bffb6122b9e955d5e1f36f54146329316818ee63d7dbca7abd9954f0a437f',nodes:6,meshes:22,triangles:1572}),
 history:Object.freeze({url:'/simulations/crystal-palace/working-models/08-08.glb.gz',bytes:74251,sha256:'72f4dcfe4c206fbbdb6a754e66f93cd95f43cb1d26ea9b37ad11bcf7f14d6ae0',rawBytes:1045532,rawSHA:'c187cc2de8e41260c5df59fb3907715d51d51d4a92e4c937bf42454abcf08acc',nodes:139,meshes:139,triangles:15128})
});
export function previewPose(nodes,asset,open,_unused,loaded){
 if(asset!=='direct'||typeof open!=='boolean'||typeof loaded!=='boolean'||_unused!==false||nodes.get(1)?.name!=='inspection_door'||nodes.get(3)?.name!=='package')return false;
 nodes.get(1).position.y=1.374+(open?.425:0);nodes.get(3).visible=loaded;nodes.get(1).updateMatrixWorld(true);nodes.get(3).updateMatrixWorld(true);return true
}
export function viewPlan(asset,view,aspect){
 if(!Number.isFinite(aspect)||aspect<=0||!['direct','history'].includes(asset))return null;
 const hist=asset==='history',views=hist?historyViews:directViews;if(!Object.hasOwn(views,view))return null;
 const [position,target]=views[view],box=(hist?historyBounds:directBounds)[view],cam=new T.PerspectiveCamera(38,aspect,.006,15);
 cam.position.set(...position);cam.lookAt(...target);cam.updateMatrixWorld(true);let tangent=0;
 for(const x of [box[0][0],box[1][0]])for(const y of [box[0][1],box[1][1]])for(const z of [box[0][2],box[1][2]]){const p=new T.Vector3(x,y,z).applyMatrix4(cam.matrixWorldInverse),depth=-p.z;if(depth<=0)return null;tangent=Math.max(tangent,Math.abs(p.x)/(depth*aspect),Math.abs(p.y)/depth)}
 return {position:[...position],target:[...target],fov:Math.max(38,T.MathUtils.radToDeg(2*Math.atan(tangent/.88)))}
}
export function resolveNodes(gltf,asset){
 const expected=asset==='direct'?directNodes:asset==='history'?installedNodes:null,p=gltf?.parser;
 if(!expected||!p?.json||!p.associations||p.json.nodes.length!==expected.length||!p.json.nodes.every((n,i)=>(n.name??null)===expected[i]))throw Error('Unexpected documentary node roster');
 const result=new Map();gltf.scene.traverse(o=>{const a=p.associations.get(o);if(a?.nodes!==undefined){if(result.has(a.nodes))throw Error('Ambiguous documentary node');result.set(a.nodes,o)}});
 if(result.size!==expected.length||!expected.every((_,i)=>result.has(i)))throw Error('Missing documentary node association');return result
}
export function documentaryOwners(nodes,asset){
 const owners=new Map(),glazing=new Set(),parts=asset==='direct'?directParts:asset==='history'?installedParts:null,seen=new Set();if(!parts)throw Error('Unknown source asset');
 for(const p of parts)for(const index of p.indices){const node=nodes.get(index);if(!node||seen.has(index))throw Error('Missing/ambiguous documentary node');seen.add(index);node.traverse(o=>{if(o.isMesh){if(owners.has(o))throw Error('Duplicate documentary primitive');owners.set(o,p.id)}})}
 if(owners.size!==assets[asset].meshes||seen.size!==nodes.size)throw Error('Incomplete documentary breakdown');return {owners,glazing}
}
export function effectiveVisible(o){for(let p=o;p;p=p.parent)if(p.visible===false)return false;return !!o}
export function pickDocumentary(hits,owners,glazing){const h=hits.find(q=>effectiveVisible(q.object)&&!glazing.has(q.object));return h&&owners.has(h.object)?owners.get(h.object):null}
export function partBounds(nodes,part){const box=new T.Box3();for(const id of part.indices){const o=nodes.get(id);if(o&&effectiveVisible(o))box.union(new T.Box3().setFromObject(o))}return box}

export function visiblePartPoint(scene,camera,owners,glazing,selected){
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 const eye=new T.Vector3().setFromMatrixPosition(camera.matrixWorld),ray=new T.Raycaster();
 for(const [o,id]of owners){if(id!==selected||!effectiveVisible(o))continue;
  const b=new T.Box3().setFromObject(o);if(b.isEmpty())continue;
  const center=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3()),points=[center];
  for(const dx of [-.38,.38])for(const dy of [-.38,.38])for(const dz of [-.38,.38])points.push(center.clone().add(new T.Vector3(size.x*dx,size.y*dy,size.z*dz)));
  for(const p of points){const ndc=p.clone().project(camera);if(![ndc.x,ndc.y,ndc.z].every(Number.isFinite)||Math.abs(ndc.x)>.88||Math.abs(ndc.y)>.80||Math.abs(ndc.z)>1)continue;
   ray.set(eye,p.clone().sub(eye).normalize());const h=ray.intersectObject(scene,true).find(q=>effectiveVisible(q.object)&&!glazing.has(q.object));if(h&&owners.get(h.object)===selected){const q=h.point.clone().project(camera);if(Math.abs(q.x)<.90&&Math.abs(q.y)<.82&&Math.abs(q.z)<=1)return h.point.clone()}
  }
 }
 return null
}
