// Exact original source triangles, not AABB hit proxies. Semantic AABBs only
// identify entire triangles in the immutable authored material batches.
// The detached plug/flex and rocker pivot are explicitly inferred visual poses.
import * as T from 'three';
const vec=(...v)=>new T.Vector3(...v),need=(x,m)=>{if(!x)throw Error(m)};
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x};
export const POSES=freeze({bench:{from:[.45,.33,1.05],target:[0,.055,0]},front:{from:[0,.064,1.1],target:[0,.064,.15]},inputs:{from:[.169,.114,.436],target:[.143,.066,.15]},rear:{from:[0,.09,-1.1],target:[0,.061,-.15]},station:{from:[.65,.47,1.3],target:[.135,.08,-.015]}});
export const LIFT=.018,ROCKER=-.12,BOUNDS_EPS=.00000055;
const ports=Object.freeze([...Array.from({length:8},(_,i)=>'AI'+i),'USB_B']);
const expected=Object.fromEntries(ports.map(k=>[k,k==='USB_B'?{steel:12,black:12}:{steel:184,cream:96,gold:64}]));
const meshList=o=>{const a=[];o.traverse(n=>{if(n.isMesh)a.push(n)});return a};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function matName(m){need(m.material&&!Array.isArray(m.material),'Source primitive material unavailable');return m.material.name}
function triangle(g,i,out){
 const p=g.getAttribute('position'),ix=g.getIndex();need(ix&&p?.itemSize===3&&i*3+2<ix.count,'Source indexed triangle unavailable');
 for(let k=0;k<3;k++)out[k].fromBufferAttribute(p,ix.getX(i*3+k));
}
export function sourceMembership(fixed,manifest){
 need(manifest.device==='10-02'&&eq(manifest.physicalCabinetWHD,[.483,.109,.363])&&manifest.geometry.nodes===46&&manifest.geometry.triangles===13468,'Unverified archived Digidata manifest');
 const meshes=meshList(fixed),names=meshes.map(matName).sort();need(eq(names,['black','blue','cream','dark','front','gold','lightmetal','rear','steel']),'Unexpected fixed authored material batches');
 const boxes=new Map(ports.map(k=>{const x=manifest.interactionNodes[k];need(x&&x.action===(k==='USB_B'?'usb':'map')&&(k==='USB_B'||x.index===Number(k.slice(2))),'Source semantic port identity unavailable');return [k,new T.Box3(vec(...x.boundsM.min),vec(...x.boundsM.max)).expandByScalar(BOUNDS_EPS)]}));
 const byMesh=new Map(),counts=Object.fromEntries(ports.map(k=>[k,{}]));let total=0,unassigned=0;const v=[vec(),vec(),vec()];
 for(const m of meshes){const g=m.geometry,n=g.getIndex().count/3;need(Number.isInteger(n),'Unverified triangle count');const a=new Array(n).fill(null),material=matName(m);for(let i=0;i<n;i++){
  triangle(g,i,v);const matches=ports.filter(k=>v.every(p=>boxes.get(k).containsPoint(p)));need(matches.length<=1,'Ambiguous authored port triangle');
  if(matches.length){const k=matches[0];a[i]=k;counts[k][material]=(counts[k][material]||0)+1}else unassigned++;
 }total+=n;byMesh.set(m,a)}
 for(const k of ports){need(Object.keys(counts[k]).length===Object.keys(expected[k]).length&&Object.entries(expected[k]).every(([m,n])=>counts[k][m]===n),'Source port membership differs: '+k)}
 need(total===12528&&unassigned===9752,'Source fixed triangle roster changed');
 return {byMesh,counts:freeze(counts),fixedTriangles:total,staticTriangles:unassigned};
}
function visible(o,root){for(let n=o;n;n=n.parent){if(!n.visible)return false;if(n===root)return true}return false}
function materialPrimitive(o,name){const found=meshList(o).filter(m=>matName(m)===name);need(found.length===1,'Exact '+name+' source primitive unavailable');return found[0]}
export function displayFractions(s){return freeze({power:s.power?0:1,usb:s.usb?1:0,lift:s.connected?0:1,x:(s.firstInput%4)*.0207,y:s.firstInput>=4?-.027:0})}
export function mixFractions(a,b,t){
 t=Math.max(0,Math.min(1,t));const mix=(x,y,z)=>z===0?x:z===1?y:x+(y-x)*z;
 const map=a.x!==b.x||a.y!==b.y;
 let lift=mix(a.lift,b.lift,t),x=mix(a.x,b.x,t),y=mix(a.y,b.y,t);
 if(map){if(t<=1/3){lift=mix(a.lift,1,t*3);x=a.x;y=a.y}else if(t<=2/3){lift=1;x=mix(a.x,b.x,(t-1/3)*3);y=mix(a.y,b.y,(t-1/3)*3)}else{lift=mix(1,b.lift,(t-2/3)*3);x=b.x;y=b.y}}
 if(t===1)return b;if(t===0)return a;return {power:mix(a.power,b.power,t),usb:mix(a.usb,b.usb,t),lift,x,y};
}
export function buildPassiveRig(donor,manifest){
 need(donor&&donor.children.length===46,'Exact original author donor node roster unavailable');
 const root=new T.Group();root.add(donor);const node=n=>{const o=donor.getObjectByName(n);need(o,'Missing original named source '+n);return o};
 const fixed=node('fixed_hardware'),membership=sourceMembership(fixed,manifest),switchNode=node('power_switch'),rocker=materialPrimitive(switchNode,'dark'),patch=node('signal_patch'),steel=materialPrimitive(patch,'steel'),flex=materialPrimitive(patch,'black'),host=node('generic_host'),usb=node('usb_lead');
 const pivot=vec(-.190,.045,.161),rockerHome=rocker.position.clone(),steelHome=steel.position.clone(),patchHome=patch.position.clone(),originalFlex=flex.geometry;
 const flexGeo=originalFlex.clone(),basePos=new Float32Array(originalFlex.getAttribute('position').array),baseNormals=new Float32Array(originalFlex.getAttribute('normal').array);flex.geometry=flexGeo;
 need(flexGeo.getAttribute('position').count*3===basePos.length&&flexGeo.getAttribute('normal').count*3===baseNormals.length,'Unsupported source flex layout');
 const light=(n,material)=>{const m=materialPrimitive(node(n),material);m.material=m.material.clone();return {m,color:m.material.color.clone()}};
 const powerLED=light('POWER_LED','green'),readyLED=light('READY_LED','amber');
 const meshMap=membership.byMesh,sourceName=o=>{for(let n=o;n&&n!==donor;n=n.parent){if(n.parent===donor)return n.name}return o.name};
 let view='bench',lastLift=null,lastUSB=1;
 function setView(name){need(Object.hasOwn(POSES,name),'Unknown source view');view=name;host.visible=view==='station';usb.visible=view==='station'&&lastUSB>=.5}
 function pose(s,f,r){
  need(Object.values(f).every(Number.isFinite)&&f.lift>=0&&f.lift<=1&&f.power>=0&&f.power<=1&&f.usb>=0&&f.usb<=1,'Invalid visual pose fraction');
  patch.position.copy(patchHome).add(vec(f.x,f.y,0));steel.position.copy(steelHome).add(vec(0,0,LIFT*f.lift));
  // Only the exact steel plug translates; the original cable source triangles
  // are displayed with an inferred tapering flex offset, neutral at the far end.
  if(lastLift!==f.lift){const p=flexGeo.getAttribute('position'),n=flexGeo.getAttribute('normal');if(f.lift===0){p.array.set(basePos);n.array.set(baseNormals);n.needsUpdate=true}else{
   for(let i=0;i<p.count;i++){const z=basePos[i*3+2],w=Math.max(0,Math.min(1,1-(z-.179)/.070));p.setXYZ(i,basePos[i*3],basePos[i*3+1],z+LIFT*f.lift*w)}flexGeo.computeVertexNormals()
  }p.needsUpdate=true;flexGeo.computeBoundingBox();flexGeo.computeBoundingSphere();lastLift=f.lift}
  rocker.rotation.x=f.power===0?0:ROCKER*f.power;rocker.position.copy(rockerHome);if(f.power!==0)rocker.position.add(pivot).sub(pivot.clone().applyQuaternion(rocker.quaternion));
  powerLED.m.material.color.copy(powerLED.color).multiplyScalar(f.power<.5?1:.18);
  readyLED.m.material.color.copy(readyLED.color).multiplyScalar(f.power<.5&&f.usb>=.5?1:.18);
  lastUSB=f.usb;setView(view);root.updateMatrixWorld(true);
 }
 function firstHit(ray){
  root.updateMatrixWorld(true);const hits=ray.intersectObject(root,true).filter(h=>visible(h.object,root));if(!hits.length)return null;
  const identify=h=>{const o=h.object,semantic=meshMap.get(o)?.[h.faceIndex]??null;let source=semantic||sourceName(o),action=null,value=null;
   if(semantic){action=semantic==='USB_B'?'usb':'map';value=semantic==='USB_B'?null:Number(semantic.slice(2))}
   else if(o===rocker){source='power_switch';action='power'}
   else if(o===steel){source='signal_patch';action='connected'}
   return {source,object:o.name,action,value,distance:h.distance,faceIndex:h.faceIndex,point:h.point.toArray()};};
  const first=identify(hits[0]);if(hits.slice(1).some(h=>h.distance===first.distance&&(()=>{const x=identify(h);return x.source!==first.source||x.action!==first.action||x.value!==first.value})()))return {...first,action:null,value:null};
  // Every other visible solid, including cable flex, wins but has no action.
  return first;
 }
 setView(view);
 return {root,pose,setView,firstHit,membership,source:{fixed,rocker,steel,flex,originalFlex,patch,host,usb}};
}
