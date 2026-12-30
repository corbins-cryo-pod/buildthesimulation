// Exact original Reference 600+ donor, with explicitly inferred disconnected cable display.
// No real cable mechanics, instrument operation, or calibration modeled.
import * as T from 'three';
import {CONTACTS} from '../../../../public/equipment/09-01/passive-session.mjs';
const vec=(x,y,z)=>new T.Vector3(x,y,z);
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const q of Object.values(x))freeze(q);Object.freeze(x)}return x};
export const POSES=freeze({bench:{from:[.48,.36,.70],target:[.092,.086,.10]},front:{from:[0,.095,.58],target:[0,.095,.02]},rear:{from:[0,.095,-.53],target:[0,.095,-.01]},side:{from:[.65,.12,.04],target:[.01,.08,.005]},work:{from:[.27,.26,.47],target:[.151,.016,.288]}});
export const VIRTUAL_LIFT=.018,VIRTUAL_PLUG_TRAVEL=.025;
const cableBounds=freeze({WE:[[-77,-109,-936],[624,249,21]],WS:[[-337,-109,-948],[54,247,21]],RE:[[-1181,-109,-957],[80,257,21]],CE:[[-1993,-110,-962],[81,296,21]]});
const TIP_BOUNDS=freeze([[-105,-98,-108],[105,98,108]]);
const actionSet=new Set(['power','cable',...CONTACTS.map(k=>'lead:'+k)]);
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function need(x,m){if(!x)throw Error(m)}
function rawPosition(p,i,k){return p.isInterleavedBufferAttribute?p.data.array[i*p.data.stride+p.offset+k]:p.array[i*p.itemSize+k]}
export function sourceLeadPartition(mesh,k){
 need(CONTACTS.includes(k)&&mesh?.isMesh,'Missing original lead source mesh '+k);
 const g=mesh.geometry,p=g.getAttribute('position'),ix=g.getIndex();
 need(p?.count===174&&p.itemSize===3&&p.normalized===true&&(p.isInterleavedBufferAttribute?p.data.array:p.array) instanceof Int16Array&&ix?.count===612,'Unverified original source lead topology '+k);
 const xyz=Array.from({length:p.count},(_,i)=>[0,1,2].map(a=>rawPosition(p,i,a)));
 const par=xyz.map((_,i)=>i),root=i=>{while(par[i]!==i){par[i]=par[par[i]];i=par[i]}return i},join=(a,b)=>{a=root(a);b=root(b);if(a!==b)par[b]=a};
 const coincident=new Map();
 xyz.forEach((a,i)=>{const key=a.join(',');if(coincident.has(key))join(i,coincident.get(key));else coincident.set(key,i)});
 for(let i=0;i<ix.count;i+=3){const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2);need([a,b,c].every(v=>Number.isInteger(v)&&v>=0&&v<p.count),'Invalid original source indices');join(a,b);join(a,c)}
 const groups=new Map();
 for(let i=0;i<ix.count;i+=3){const q=root(ix.getX(i));if(!groups.has(q))groups.set(q,{triangles:[],bounds:[[Infinity,Infinity,Infinity],[-Infinity,-Infinity,-Infinity]]});const row=groups.get(q);row.triangles.push(i/3);
  for(let d=0;d<3;d++){const a=xyz[ix.getX(i+d)];for(let z=0;z<3;z++){row.bounds[0][z]=Math.min(row.bounds[0][z],a[z]);row.bounds[1][z]=Math.max(row.bounds[1][z],a[z])}}}
 const parts=[...groups.values()].sort((a,b)=>a.triangles[0]-b.triangles[0]);
 need(parts.length===2&&parts[0].triangles.length===52&&parts[1].triangles.length===152&&parts[0].triangles.every((n,i)=>n===i)&&parts[1].triangles.every((n,i)=>n===i+52)&&eq(parts[0].bounds,TIP_BOUNDS)&&eq(parts[1].bounds,cableBounds[k]),'Original source lead island mismatch '+k);
 return freeze({source:mesh.name,tipTriangles:52,cableTriangles:152,tipIndexRange:[0,156],tipQuantizedBounds:parts[0].bounds,cableQuantizedBounds:parts[1].bounds});
}
export function sourceTipGeometry(mesh,k){
 const receipt=sourceLeadPartition(mesh,k),g=mesh.geometry.clone(),index=g.getIndex(),p=g.getAttribute('position');
 // Exact original first 156 source indices; no generated tip vertices.
 const src=index.array,subset=new src.constructor(src.slice(0,156));g.setIndex(new T.BufferAttribute(subset,1));g.setDrawRange(0,156);g.clearGroups();
 const bounds=new T.Box3();for(let i=0;i<subset.length;i++)bounds.expandByPoint(vec(p.getX(subset[i]),p.getY(subset[i]),p.getZ(subset[i])));
 g.boundingBox=bounds;g.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
 return {geometry:g,receipt};
}
const yUp=p=>vec(p[0]/1000,p[2]/1000,-p[1]/1000);
const oldLead=(k,i)=>{const x=[120,143,169,194][i];return [[134,-267,17],[137+5*i,-278,20+i*.8],[x,-286,25],[x,-295,21]].map(yUp)};
const oldTrunk=[[26,-155,69],[26,-181,61],[6,-201,21],[40,-264,11],[160,-325,10],[226,-248,10],[177,-189,15],[121,-221,19],[134,-262,17]].map(yUp);
const color={WE:0x40694a,WS:0x476d9b,RE:0xe6e2d9,CE:0x9e5143};
export function displayFractions(state){return {connector:state.cable?0:1,...Object.fromEntries(CONTACTS.map(k=>[k,state.leads[k]?0:1]))}}
export function mixFractions(a,b,t){need(Number.isFinite(t),'Invalid display fraction');t=Math.min(1,Math.max(0,t));return Object.fromEntries(Object.keys(a).map(k=>[k,t===0?a[k]:t===1?b[k]:a[k]+(b[k]-a[k])*t]))}
export function buildPassiveRig(model){
 need(model.position.equals(vec(0,0,0))&&model.quaternion.equals(new T.Quaternion())&&model.scale.equals(vec(1,1,1)),'Original donor root frame changed');
 const root=new T.Group();root.name='source-owned passive virtual fixture';root.add(model);const inferred=new T.Group();inferred.name='INFERRED disconnected flexible display only';root.add(inferred);
 const find=n=>{const all=[];model.traverse(o=>{if(o.name===n)all.push(o)});need(all.length===1,'Original named source node missing/ambiguous '+n);return all[0]};
 const plug=find('plug'),trunk=find('trunk'),rocker=find('rear_rocker'),leds=Object.fromEntries(['cell','overload','power','usb'].map(n=>[n,find('led_'+n)]));
 const origins={plug:plug.position.clone(),rocker:rocker.quaternion.clone()},leadRows={};
 const flex=(name,c,radius)=>{const m=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({color:c,roughness:.72,metalness:.03}));m.name=name;m.userData.inferred=true;m.visible=false;inferred.add(m);return {m,radius,last:null}};
 const trunkFlex=flex('Inferred detached connector sleeve',0x3d3c3a,.0034);
 for(const [i,k]of CONTACTS.entries()){
  const source=find('lead_'+k),port=find('port_'+k),{geometry,receipt}=sourceTipGeometry(source,k);
  need(source.parent===model,'Unexpected original lead transform nesting');
  const tip=new T.Mesh(geometry,source.material);tip.name='Detached original tip '+k;tip.userData={action:'lead:'+k,sourceNode:source.name,sourceUUID:source.uuid,sourceTip:true};tip.position.copy(source.position);tip.quaternion.copy(source.quaternion);tip.scale.copy(source.scale);tip.visible=false;inferred.add(tip);
  const curve=flex('Inferred flexible display '+k,color[k],.0016);
  leadRows[k]={source,port,tip,curve,receipt,origin:source.position.clone(),baseQ:source.quaternion.clone(),baseScale:source.scale.clone(),path:oldLead(k,i)};
 }
 for(const l of Object.values(leds))l.traverse(o=>{if(o.isMesh){const a=Array.isArray(o.material)?o.material:[o.material];const cloned=a.map(m=>m.clone());o.material=Array.isArray(o.material)?cloned:cloned[0]}});
 function indicator(name,c){leds[name].traverse(o=>{if(o.isMesh){for(const m of Array.isArray(o.material)?o.material:[o.material])if(m.name!=='chrome'&&m.emissive){m.emissive.setHex(c);m.emissiveIntensity=c ? .48 : .02}}})}
 function redrawFlex(f,points,v){
  if(v===0){f.m.visible=false;return}
  if(f.last!==v){const geom=new T.TubeGeometry(new T.CatmullRomCurve3(points,false,'centripetal'),32,f.radius,8,false);f.m.geometry.dispose();f.m.geometry=geom;f.last=v}
  f.m.visible=true;
 }
 function checkedFraction(f){need(Number.isFinite(f)&&f>=0&&f<=1,'Invalid virtual display fraction');return f}
 function pose(state,f=displayFractions(state),result=null){
  const c=checkedFraction(f.connector);
  plug.position.copy(origins.plug);if(c!==0)plug.position.z+=VIRTUAL_PLUG_TRAVEL*c;
  trunk.visible=c===0;const trunkPoints=oldTrunk.map(v=>v.clone());
  trunkPoints[0].z+=VIRTUAL_PLUG_TRAVEL*c;trunkPoints[1].z+=.010*c;redrawFlex(trunkFlex,trunkPoints,c);
  for(const k of CONTACTS){
   const r=leadRows[k],v=checkedFraction(f[k]);r.source.visible=v===0;r.tip.visible=v!==0;r.tip.position.copy(r.origin);if(v!==0)r.tip.position.y+=VIRTUAL_LIFT*v;
   const points=r.path.map(p=>p.clone());points[2].y+=.006*v;points[3].y+=VIRTUAL_LIFT*v;redrawFlex(r.curve,points,v);
  }
  rocker.quaternion.copy(origins.rocker);if(!state.power)rocker.rotateX(-.16);
  const powered=state.power;indicator('power',powered?0x3f8cff:0);indicator('usb',powered?0x27dabb:0);indicator('cell',powered&&result?0x48d37b:0);indicator('overload',powered&&result?.overloadCount?0xff7027:0);
  root.updateMatrixWorld(true);
 }
 function firstHit(ray){
  root.updateMatrixWorld(true);
  for(const h of ray.intersectObject(root,true)){
   let p=h.object,a=null,source=null,sourceUUID=null,visible=true;
   while(p){visible=visible&&p.visible;if(a===null&&actionSet.has(p.userData.action)){a=p.userData.action;source=p.userData.sourceNode??p.name;sourceUUID=p.userData.sourceUUID??p.uuid}if(p===root)break;p=p.parent}
   if(!visible)continue;
   return {action:a,source,object:h.object.name,uuid:h.object.uuid,sourceUUID,inferred:!!h.object.userData.inferred,distance:h.distance,point:h.point.clone()};
  }return null
 }
 return {root,model,inferred,plug,trunk,rocker,leds,leadRows,trunkFlex,pose,firstHit};
}
