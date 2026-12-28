// LOCAL analytical/scene-fixture evidence. This helper lives in tests,
// never in the Palace client, and creates no writer/placement/input token.
// It models only the pinned installed layout plus the isolated actual donor
// roots; neither a nominal floor corridor nor a ray is physical custody.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {createApprovedPalaceLayout} from '../../src/lib/crystal-palace/table-layout.js';
import {navigationFromData} from '../../src/lib/crystal-palace/palace-navigation.js';
import {installedOwnerWedgeLayout,isNativeWedgeMount} from '../../src/lib/crystal-palace/assembly/wedge-native-layout.js';
import {installedWedgeStop} from '../../src/lib/crystal-palace/culture/routes.js';
import {cupId,cupFootprint,cupView} from '../../src/lib/crystal-palace/coffee-cup.js';
import {looseFootprints,handlingView} from '../../src/lib/crystal-palace/palace-loose-items.js';
import {tableSurface} from '../../src/lib/crystal-palace/table-surfaces.js';
import {createTableModel} from '../../src/lib/crystal-palace/table-model.js';
import {supported,overlaps} from '../../src/lib/crystal-palace/foundry/layout.js';

export const CARRIER_EVIDENCE_SCOPE='Isolated actual donor and table triangles with pinned nominal static room layout; hypothetical passive carrier, no production or physical transport, manipulation, retention, full-scene clearance, optical or hardware qualification.';
const pinned=Object.freeze({
 'public/models/crystal-palace-vr/machines-grab.glb':'4edbc4e8d0f84a6d4dbf6ddb51569d303de2164e95550609f615d300fc0d6a90',
 'public/models/crystal-palace-vr/navigation.json':'bb4db0487276f3a75f5d3b52a217882e56281215276378731f511eefb4b18f50',
 'public/models/crystal-palace-vr/equipment-footprints.json':'16de469fd652825a6f064ff61668de963f5c8f600383ba0c56363fb8d5e9504c',
 'src/lib/crystal-palace/approved-furniture-layout.json':'f1877e63f1a70bdbaf241285235a7978be0319eddbef0847d476b94884932593',
 'src/lib/crystal-palace/table-layout.js':'4137a6ee79e4ae556f071517b5dc9c044c0b3426c1ff25b429472268d36715a4',
 'src/lib/crystal-palace/table-surfaces.js':'f10bad0cb6d1161c6a0c29b429d4d6e1d024b12e8c2446058453d2ed5bd55771',
 'src/lib/crystal-palace/palace-navigation.js':'4b18917b5e31ec28bb27973ee1e5013d84fe9556a23427ac63712bc8fb4fa5bc',
 'src/lib/crystal-palace/control-viewpoints.json':'607cd7d4e54009bf348c88bb58da63074a6d7b559d7bf8b9b2678b2670563f51',
 'src/lib/crystal-palace/assembly/wedge-native-layout.js':'7af2f616b9d6e8d873ed3992876cb7a93ff5b6a8992425a046f8e713275ba869'
});
const need=(p,msg)=>{if(!p)throw Error(msg);};
const sha=b=>createHash('sha256').update(b).digest('hex');
const immutable=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))immutable(v);Object.freeze(o);}return o;};
const finite=v=>typeof v==='number'&&Number.isFinite(v);
function denseVector(a,n){need(Array.isArray(a)&&Object.getPrototypeOf(a)===Array.prototype&&a.length===n&&Reflect.ownKeys(a).length===n+1,'Dense finite coordinate required.');return Array.from({length:n},(_,i)=>{const d=Object.getOwnPropertyDescriptor(a,String(i));need(d&&Object.hasOwn(d,'value')&&finite(d.value),'Dense finite coordinate required.');return d.value;});}
const point=a=>new T.Vector3(...denseVector(a,3));
const rounded=a=>a.map(x=>Math.abs(x)<1e-15?0:x);
const boxData=b=>({min:rounded(b.min.toArray()),max:rounded(b.max.toArray())});
const within=(a,b,tol)=>Math.abs(a-b)<=tol;
const read=path=>{const bytes=readFileSync(new URL('../../'+path,import.meta.url));need(sha(bytes)===pinned[path],'Pinned room asset/source changed: '+path);return bytes;};
const json=path=>JSON.parse(read(path).toString('utf8'));
const roomBrands=new WeakSet(),candidateRooms=new WeakMap();
export const REPAIRED_RECEIVER_ROW=Object.freeze([-9.8428,8.6414,.2245,.173,2.32338,1.4340000000000002,.9]);
export function loadExactCarrierLayout(){
 // Hash every actual source before using it (this is an isolated local test
 // module, not a production dynamic-code loader). No network or user data.
 for(const p of Object.keys(pinned))read(p);
 const layout=json('public/models/crystal-palace-vr/navigation.json'),fp=json('public/models/crystal-palace-vr/equipment-footprints.json'),approved=json('src/lib/crystal-palace/approved-furniture-layout.json'),views=json('src/lib/crystal-palace/control-viewpoints.json');
 const mesh=read('public/models/crystal-palace-vr/machines-grab.glb');need(mesh.readUInt32LE(0)===0x46546c67&&mesh.readUInt32LE(4)===2&&mesh.readUInt32LE(8)===mesh.length&&mesh.readUInt32LE(16)===0x4e4f534a,'Actual GLB header changed.');
 const meta=JSON.parse(mesh.subarray(20,20+mesh.readUInt32LE(12)).toString('utf8'));
 const p=createApprovedPalaceLayout({...fp,stations:{...fp.stations,[cupId]:cupFootprint,...looseFootprints}},layout,[...views,cupView,handlingView],approved),nav=navigationFromData(layout,p.sourceFootprints,p,p.revisedFootprints.stations),cert=installedOwnerWedgeLayout(p,nav);
 const row=id=>{const r=p.revisedFootprints.stations[id];need(r?.length===7&&r.every(finite),'Missing actual owner row.');return r;};
 const metadata=id=>{const xs=meta.nodes.filter(n=>n.extras?.equipmentId===id);need(xs.length===1,'Missing or duplicate exact station metadata.');return xs[0].extras;};
 const frame=id=>{const d=metadata(id),delta=denseVector(p.defaultPoses[id],4);return new T.Matrix4().makeRotationY(delta[3]).setPosition(...delta.slice(0,3)).multiply(new T.Matrix4().fromArray(denseVector(d.equipmentBasis,16)));};
 need(p.audit.totalStations===199&&p.tables.length===17&&isNativeWedgeMount(cert.wedgeMount)&&cert.wedgeMount.placementMode==='installed-owner'&&cert.wedgeMount.operator.tableId==='custom:25','Actual approved room/certificate changed.');
 const table=id=>{const t=p.tables.find(t=>t.id===id);need(t&&t.row[5]===.9,'Exact worktop absent.');return t;};
 const stop=installedWedgeStop(cert,nav,{station:'08-02'});need(!stop.blocked&&[stop.x,stop.y,stop.z].every(finite),'Actual installed source stop blocked.');
 const result=Object.freeze({p,nav,layout,row,frame,metadata,table,stop,sourceHashes:pinned});
 roomBrands.add(result);return result;
}
// Explicit test-only alternate owner layout. Never write the real saved map.
// Keep the original blocked certificate and its route/landing unchanged.
export function loadRepairedCarrierLayout(){
 const original=loadExactCarrierLayout(),layout=original.layout,fp=json('public/models/crystal-palace-vr/equipment-footprints.json'),
  saved=json('src/lib/crystal-palace/approved-furniture-layout.json'),views=json('src/lib/crystal-palace/control-viewpoints.json');
 const row=saved.tables.find(q=>q.kind==='device'&&q.source==='12-01');
 need(row?.x===-10.1202&&row.y===.963&&row.z===8.9011&&row.yaw===0,'Pinned original receiver owner row changed.');
 Object.assign(row,{x:-9.8428,y:.9,z:8.6414});
 const p=createApprovedPalaceLayout({...fp,stations:{...fp.stations,[cupId]:cupFootprint,...looseFootprints}},layout,[...views,cupView,handlingView],saved),
  nav=navigationFromData(layout,p.sourceFootprints,p,p.revisedFootprints.stations);
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),changed=(a,b)=>Object.keys(a).filter(id=>!same(a[id],b[id]));
 need(same(p.revisedFootprints.stations['12-01'],REPAIRED_RECEIVER_ROW)&&same(changed(p.revisedFootprints.stations,original.p.revisedFootprints.stations),['12-01'])&&
  same(changed(p.defaultPoses,original.p.defaultPoses),['12-01'])&&same(p.tables,original.p.tables)&&same(p.audit,original.p.audit),'Detached candidate unexpectedly changes another owner pose or table.');
 const frame=id=>new T.Matrix4().makeRotationY(p.defaultPoses[id][3]).setPosition(...p.defaultPoses[id].slice(0,3))
   .multiply(new T.Matrix4().fromArray(original.metadata(id).equipmentBasis));
 const result=Object.freeze({...original,p,nav,frame,row:id=>p.revisedFootprints.stations[id],table:id=>p.tables.find(q=>q.id===id)});
 roomBrands.add(result);candidateRooms.set(result,original);return result;
}
// The same center-X/Z + bottom-Y match as createNativeWedgeDetail/place
// and createHandle/place in the exact source. It is a nominal local
// fixture transform, not a live owner frame certificate or movable scene.
export function nominalDonorFrame(room,id,neutral){
 need(roomBrands.has(room)&&['08-02','12-01'].includes(id)&&neutral instanceof T.Box3&&!neutral.isEmpty(),'Require exact pinned room and donor bounds.');
 const local=room.metadata(id).equipmentLocalBounds,box=new T.Box3(point(local.slice(0,3)),point(local.slice(3)));
 const size=neutral.getSize(new T.Vector3()),expected=box.getSize(new T.Vector3());
 need(size.toArray().every((v,i)=>within(v,expected.toArray()[i],1e-5)),'Actual full metric donor size differs.');
 const offset=box.getCenter(new T.Vector3()).sub(neutral.getCenter(new T.Vector3()));offset.y=box.min.y-neutral.min.y;
 return room.frame(id).multiply(new T.Matrix4().makeTranslation(...offset.toArray()));
}
function localWorld(node){
 const chain=[];for(let n=node;n;n=n.parent){need(n?.isObject3D&&!chain.includes(n)&&n.matrixWorldAutoUpdate===true,'Unsupported actual fixture transform chain.');if(n.parent)need(n.parent.children.filter(x=>x===n).length===1,'Inconsistent actual fixture child membership.');chain.push(n);}
 const m=new T.Matrix4();
 for(let i=chain.length-1;i>=0;i--){const n=chain[i];need(typeof n.matrixAutoUpdate==='boolean','Unsupported local transform mode.');const v=n.matrixAutoUpdate?new T.Matrix4().compose(n.position,n.quaternion,n.scale):n.matrix;need(v.elements.every(finite),'Nonfinite actual fixture matrix.');m.multiply(v);}
 return m;
}
const matrixClose=(a,b,tol=2e-8)=>a.elements.every((x,i)=>within(x,b.elements[i],tol));
function fromIndices(mesh,frame){
 const g=mesh.geometry,a=g.attributes.position,idx=g.index;
 need(mesh.isMesh&&!mesh.isInstancedMesh&&!mesh.isSkinnedMesh&&!mesh.morphTargetInfluences&&g.isBufferGeometry&&a?.itemSize===3&&
  (idx===null||idx.itemSize===1)&&Number.isSafeInteger(a.count)&&a.count>0&&g.drawRange.start===0&&g.drawRange.count===Infinity,'Unsupported actual fixture mesh geometry.');
 const stock=Object.getPrototypeOf(a);need([T.BufferAttribute.prototype,T.Float32BufferAttribute.prototype,T.InterleavedBufferAttribute.prototype].includes(stock)&&
  ['getX','getY','getZ'].every(k=>!Object.hasOwn(a,k)&&a[k]===stock[k]),'Unknown source position accessor.');
 if(idx)need(['getX'].every(k=>!Object.hasOwn(idx,k)&&idx[k]===T.BufferAttribute.prototype[k]),'Unknown source triangle accessor.');
 const vs=Array.from({length:a.count},(_,i)=>{const v=new T.Vector3(a.getX(i),a.getY(i),a.getZ(i)).applyMatrix4(frame);need(v.toArray().every(finite),'Nonfinite actual fixture vertex.');return v;});
 const count=idx?.count??a.count;need(count%3===0,'Nontriangulated source buffer.');
 const ts=[];for(let i=0;i<count;i+=3){const inds=[0,1,2].map(k=>idx?idx.getX(i+k):i+k);need(inds.every(j=>Number.isSafeInteger(j)&&j>=0&&j<vs.length),'Out-of-range actual source triangle.');ts.push(new T.Triangle(...inds.map(j=>vs[j])));}
 return {box:new T.Box3().setFromPoints(vs),triangles:ts};
}
function actualMeshes(root,exclude){
 const inv=localWorld(root).invert(),rows=[],seen=new Set();
 function visit(n,visible){
  need(!seen.has(n)&&typeof n.visible==='boolean','Unsupported actual fixture hierarchy/visibility.');seen.add(n);visible&&=n.visible;
  if(!visible)return;
  if(n.isMesh&&!exclude.has(n)){
   need(n.raycast===T.Mesh.prototype.raycast&&n.onBeforeRender===T.Object3D.prototype.onBeforeRender,'Unknown actual fixture ray/render semantics.');
   rows.push({name:n.name,object:n,...fromIndices(n,inv.clone().multiply(localWorld(n)))});
  }
  for(const c of n.children)visit(c,visible);
 }
 visit(root,true);return rows;
}
function hits(box,rows){return rows.flatMap(r=>{if(!box.intersectsBox(r.box))return [];const count=r.triangles.filter(t=>box.intersectsTriangle(t)).length;return count?[{mesh:r.name,triangles:count}]:[];});}
function axisSweep(rows,relative,a,b,margin=[0,0,0]){
 a=point(a);b=point(b);
 need(a.toArray().filter((v,i)=>v!==b.toArray()[i]).length<=1,'Only axis-exact translation is proved by this candidate.');
 const m=point(margin);need(m.toArray().every(v=>v>=0),'Negative sweep margin.');
 const box=relative.clone().translate(a).union(relative.clone().translate(b)).expandByVector(m);
 return immutable({startM:a.toArray(),endM:b.toArray(),marginM:m.toArray(),boundsM:boxData(box),trianglesTested:rows.reduce((n,r)=>n+r.triangles.length,0),intersections:hits(box,rows)});
}
function ownedBounds(root,body){
 const inv=localWorld(root).invert(),b=new T.Box3();
 for(const n of body.children){need(n.isMesh&&n.children.length===0,'Require direct accepted body source meshes.');b.union(fromIndices(n,inv.clone().multiply(localWorld(n))).box);}
 return b;
}
const planRelative=(r,u,v)=>[r[0]+u*Math.cos(r[4])+v*Math.sin(r[4]),r[1]-u*Math.sin(r[4])+v*Math.cos(r[4])];
const area=poly=>Math.abs(poly.reduce((s,a,i)=>{const b=poly[(i+1)%poly.length];return s+a[0]*b[1]-a[1]*b[0];},0))/2;
function clip(poly,axis,bound,greater){
 if(!poly.length)return [];
 const inside=p=>greater?p[axis]>=bound:p[axis]<=bound,out=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],A=inside(a),B=inside(b);
  if(A)out.push(a);
  if(A!==B){const d=(bound-a[axis])/(b[axis]-a[axis]);out.push([a[0]+(b[0]-a[0])*d,a[1]+(b[1]-a[1])*d]);}
 }
 return out;
}
function topFootprint(table,center,yaw,width,depth){
 const g=tableSurface(table.polygon,table.row[5]),mat=new T.MeshBasicMaterial({side:T.DoubleSide}),mesh=new T.Mesh(g,mat);
 try{
  const c=Math.cos(yaw),s=Math.sin(yaw),[x,z]=center,toLocal=v=>[(v.x-x)*c-(v.z-z)*s,(v.x-x)*s+(v.z-z)*c];
  const rows=fromIndices(mesh,new T.Matrix4()),top=table.row[5],faces=rows.triangles.filter(t=>[t.a,t.b,t.c].every(v=>within(v.y,top,3e-8)));
  let covered=0;for(const t of faces){let poly=[t.a,t.b,t.c].map(toLocal);for(const [a,v,g] of [[0,-width/2,true],[0,width/2,false],[1,-depth/2,true],[1,depth/2,false]])poly=clip(poly,a,v,g);covered+=area(poly);}
  const probes=[[-1,-1],[-1,1],[1,-1],[1,1],[0,0]].map(([u,v])=>{const xx=u*width/2,zz=v*depth/2,wx=x+xx*c+zz*s,wz=z-xx*s+zz*c;
   const hit=new T.Raycaster(new T.Vector3(wx,1.8,wz),new T.Vector3(0,-1,0),0,1).intersectObject(mesh)[0];return [wx,hit?.point.y??null,wz];});
  return immutable({tableId:table.id,centerM:[x,top,z],yawRad:yaw,widthM:width,depthM:depth,coveredAreaM2:covered,requiredAreaM2:width*depth,
   triangles:faces.length,probes,supportEnvelope:Math.abs(covered-width*depth)<=2e-10&&probes.every(p=>p[1]!==null&&within(p[1],top,3e-8)),actualTopM:probes.at(-1)[1]});
 }finally{g.dispose();mat.dispose();}
}
function sampledNearest(room,row,localXZ){
 let best=null;
 // Explicit nominal geometric search, not an exact minimum or ergonomic proof.
 for(let uu=-200;uu<=200;uu++)for(let vv=-100;vv<=200;vv++){const u=uu/100,v=vv/100,distance=Math.hypot(u-localXZ[0],v-localXZ[1]);if(best&&distance>=best.distanceM)continue;const [x,z]=planRelative(row,u,v);
  if(room.nav.floorAt(x,z,0,.23)===0)best={localM:[u,v],worldXZ:[x,z],distanceM:distance};}
 return immutable({gridM:.01,bodyRadiusM:.23,result:best,physicalReachVerified:false});
}
function segmentSamples(room,a,b){
 a=denseVector(a,2);b=denseVector(b,2);
 const length=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(length/.02));let blocked=0;
 for(let i=0;i<=n;i++)if(room.nav.floorAt(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,0,.36)!==0)blocked++;
 return immutable({fromXZ:a,toXZ:b,lengthM:length,samples:n+1,maximumSpacingM:length/n,blocked});
}
function rowFrame(row){return new T.Matrix4().makeRotationY(row[4]).setPosition(row[0],0,row[1]);}
function candidateSupport(room,receiver,receiverScope){
 const rr=room.row('12-01'),table=room.table('custom:33'),pad=[rr[0],rr[1],rr[2]+.025,rr[3]+.025,...rr.slice(4)],
  support=(u,v,w,d)=>topFootprint(table,planRelative(rr,u,v),rr[4],w,d);
 const base=support(0,0,.449,.346),padded=support(0,0,.499,.396),
  feet=[-.187,.187].flatMap(u=>[.128,-.124].map(v=>support(u,v,.033,.035)));
 need(base.supportEnvelope&&padded.supportEnvelope&&feet.every(q=>q.supportEnvelope)&&supported(room.p,pad)&&
  Object.entries(room.p.revisedFootprints.stations).every(([id,row])=>id==='12-01'||!overlaps(pad,row)),'Actual candidate worktop/neighbor/lamp support refused.');
 const corners=[[-pad[2],pad[3]],[pad[2],pad[3]],[pad[2],-pad[3]],[-pad[2],-pad[3]]].map(([u,v])=>planRelative(rr,u,v));
 need(corners.every(([x,z],i)=>corners.slice(i+1).every(([u,v])=>{const d=Math.hypot(u-x,v-z);return !room.nav.blocksGrab({x,y:1.167,z},{x:(u-x)/d,y:0,z:(v-z)/d},d);})), 'Candidate padded wall obstruction.');
 const inverse=rowFrame(rr).invert(),poly=table.polygon.map(([x,z])=>new T.Vector3(x,0,z).applyMatrix4(inverse).toArray());
 const edge=u=>Math.max(...poly.flatMap((a,i)=>{const b=poly[(i+1)%poly.length],d=b[0]-a[0];
  return Math.abs(d)>1e-8&&u>=Math.min(a[0],b[0])&&u<=Math.max(a[0],b[0])?[a[2]+(b[2]-a[2])*(u-a[0])/d]:[];}));
 const front=Math.max(...Array.from({length:91},(_,i)=>edge(-.45+i*.01)));
 function clear(u,v,radius){
  const [x,z]=planRelative(rr,u,v);
  return room.nav.floorAt(x,z,0,radius)===0&&Object.values(room.p.revisedFootprints.stations).every(([cx,cz,w,d,a,top,floor])=>{
   if(top<=0||floor>=1.8)return true;
   const X=x-cx,Z=z-cz,c=Math.cos(a),s=Math.sin(a);
   return Math.hypot(Math.max(0,Math.abs(X*c-Z*s)-w),Math.max(0,Math.abs(X*s+Z*c)-d))>radius;});
 }
 let aisle=null;
 outer:for(let i=2;i<=30;i++){
  const v=front+i*.01;
  for(let j=0;j<=36;j++)for(let k=0;k<=36;k++)if(!clear(-.45+j*.025,v+k*.025,.018))continue outer;
  aisle=v;break;
 }
 need(aisle!==null,'No actual candidate 0.90m square nominal operator approach.');
 // Check actual table-model stock indexed geometry (including instances)
 // above its intentional support plane. No room/owner change or fake floor.
 const tableModel=createTableModel({tables:[table]}),tableRoot=tableModel.group;
 const machine=new T.Box3(point([-.2495,.9000001,-.198]),point([.2495,1.459,.198]));
 let tableObjects=0,indexedTableTriangles=0,tableOverlaps=0;
 const tableMeshes=[];
 try{
  tableRoot.updateMatrixWorld(true);
  tableRoot.traverseVisible(n=>{
   if(!n.isMesh||n.material.visible===false)return;
   tableObjects++;tableMeshes.push(n);
   const g=n.geometry,a=g.attributes.position,idx=g.index;
   for(let i=0;i<(n.isInstancedMesh?n.count:1);i++){
    const m=inverse.clone().multiply(n.matrixWorld);if(n.isInstancedMesh){const q=new T.Matrix4();n.getMatrixAt(i,q);m.multiply(q);}
    const vs=Array.from({length:a.count},(_,j)=>new T.Vector3(a.getX(j),a.getY(j),a.getZ(j)).applyMatrix4(m));
    if(!machine.intersectsBox(new T.Box3().setFromPoints(vs)))continue;
    for(let j=0;j<(idx?.count??a.count);j+=3){indexedTableTriangles++;if(machine.intersectsTriangle(new T.Triangle(...[0,1,2].map(k=>vs[idx?idx.getX(j+k):j+k]))))tableOverlaps++;}
   }
  });
  need(tableOverlaps===0,'Actual nominal table source mesh obstructs receiver support.');
  // Genuine owner-scoped source ray witnesses at the tested settled service
  // pose. Only known actual table and registered row/wall blockers; not a
  // whole rendered scene or 3-D human/hand reach claim.
  const stance=[[-.10,.50],[-.12,.50],[.08,.52],[-.06,.50]];
  need(stance.every(([u,v])=>clear(u,v,.23)),'Candidate source-control stance changed.');
  const requested=[
   ['V12_CoarseFocus',0,1.64],['V12_FineFocus',1,1.64],['V12_ZoomWheel',2,1.64],['V12_HIPDisplay',2,1.64],
   ['V12_LampSwitch',2,1.64],['V12_VirtualSpotFace',2,1.40],['V12_SpotBarrel',2,1.64],['V12_Eyepiece_L',3,1.64],['V12_Eyepiece_R',3,1.64]];
  const all=[];receiver.traverseVisible(n=>{if(n.isMesh&&n.material.visible!==false)all.push(n);});
  function otherRowHit(a,b){
   for(const [id,row] of Object.entries(room.p.revisedFootprints.stations)){
    if(id==='12-01')continue;const c=Math.cos(row[4]),s=Math.sin(row[4]);let lo=0,hi=1;
    for(const [q,w,min,max] of [[(a.x-row[0])*c-(a.z-row[1])*s,(b.x-a.x)*c-(b.z-a.z)*s,-row[2]-.002,row[2]+.002],
    [(a.x-row[0])*s+(a.z-row[1])*c,(b.x-a.x)*s+(b.z-a.z)*c,-row[3]-.002,row[3]+.002],[a.y,b.y-a.y,row[6]-.002,row[5]+.002]]){
     if(Math.abs(w)<1e-12){if(q<min||q>max){lo=2;break;}}
     else{const t0=(min-q)/w,t1=(max-q)/w;lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));if(lo>hi)break;}
    }
    if(lo<=hi)return true;
   }return false;
  }
  const ray=new T.Raycaster(),sourceRays=[];
  for(const [name,which,eye] of requested){
   const node=receiver.getObjectByName(name),members=new Set(),targets=[],[x,z]=planRelative(rr,...stance[which]),o=new T.Vector3(x,eye,z);
   need(node,'Missing exact receiver source control.');
   node.traverseVisible(n=>{if(!n.isMesh)return;members.add(n);const g=n.geometry,a=g.attributes.position,idx=g.index,count=idx?.count??a.count,step=Math.max(3,Math.floor(count/30/3)*3);
    for(let i=0;i+2<count;i+=step){const v=new T.Vector3();for(let k=0;k<3;k++){const j=idx?idx.getX(i+k):i+k;v.add(new T.Vector3(a.getX(j),a.getY(j),a.getZ(j)));}targets.push(v.multiplyScalar(1/3).applyMatrix4(n.matrixWorld));}});
   let accepted=null;
   for(const target of targets){
    const d=target.clone().sub(o).normalize();ray.set(o,d);ray.near=0;ray.far=2;
    const hit=ray.intersectObjects(all,false)[0];if(!hit||!members.has(hit.object)||otherRowHit(o,hit.point))continue;
    const horizontal=Math.hypot(x-hit.point.x,z-hit.point.z);if(horizontal>.6||room.nav.blocksGrab(o,d,hit.distance))continue;
    const tb=ray.intersectObjects(tableMeshes,false)[0];if(tb&&tb.distance<hit.distance-.00001)continue;
    const actual=receiverScope.observe(o.toArray(),d.toArray());
    if(actual?.controlNodeName===name&&actual.meshName===hit.object.name&&actual.faceIndex===hit.faceIndex){
     accepted={name,mesh:actual.meshName,faceIndex:actual.faceIndex,originM:o.toArray(),direction:d.toArray(),pointM:actual.pointWorldM,horizontalM:horizontal,distance3DM:hit.distance};break;
    }
   }
   need(accepted,'No actual bounded receiver source-control witness: '+name);sourceRays.push(accepted);
  }
  return immutable({base,padded,feet,aisle:{widthM:.9,depthM:.9,startM:aisle,samples:1369},tableObjects,indexedTableTriangles,tableOverlaps,
   sourceRays,sourceControlScope:'Actual private scoped source triangles and known table/registered row/wall blockers only; no full rendered scene or human hand reach.',
   userLayoutChanged:false,physicalSupportQualified:false,physicalHandReachVerified:false});
 }finally{tableModel.dispose();}
}
// No owner/authority token or scene mutation. Every fixture source sweep
// uses actual stock indexed triangles in its own metric local coordinate;
// aisle proof explicitly only the exact pinned nominal plan.
export function analyzeCarrierCandidate(room,sourceRig,receiverRig,receiverProof,receiverScope=null){
 need(roomBrands.has(room),'Use exact pinned local room assets.');
 const src=sourceRig.root,receiver=receiverRig.root,body=sourceRig.payload,report=receiverRig.report();
 need(body.children.length===7&&body.children.reduce((n,o)=>n+o.geometry.attributes.position.count,0)===556&&
   body.children.reduce((n,o)=>n+o.geometry.index.count/3,0)===892&&report.ok&&report.settled&&report.state.focusMm===9&&report.state.stageXmm===0&&report.state.stageYmm===0&&report.state.reticle==='parked','Exact accepted source and settled receiver service pose required.');
 const srcFrame=nominalDonorFrame(room,'08-02',new T.Box3(point([-.3400000035762787,-3.7592843699085776e-8,-.3500000014901161]),point([.3400000035762787,.5300000309944153,.3499999865889549]))),
  recFrame=nominalDonorFrame(room,'12-01',new T.Box3(point([-.22450000047683716,0,-.212999876588583]),point([.22450000047683716,.534000018145889,.13300010934472084])));
 need(matrixClose(localWorld(src),srcFrame)&&matrixClose(localWorld(receiver),recFrame),'Actual fixture owner transforms do not match pinned installed metric station frames.');
 const mounted=localWorld(src).invert().multiply(localWorld(body)),origin=point(mounted.elements.slice(12,15)),bounds=ownedBounds(src,body),relative=bounds.clone().translate(origin.clone().negate());
 need(origin.distanceTo(point([0,.1550000011920929,.164250004529953]))<2e-9&&matrixClose(mounted,new T.Matrix4().makeRotationY(Math.PI/2).setPosition(origin),2e-8)&&
   relative.min.distanceTo(point([-.002,-.00023,-.002]))<2e-9&&relative.max.distanceTo(point([.002,.0001725,.002]))<2e-9,
   'Exact archived mounted source body pose/bounds changed.');
 const sources=actualMeshes(src,new Set([...body.children,sourceRig.hitArea])),receivers=actualMeshes(receiver,new Set());
 need(sources.length===130&&sources.reduce((n,r)=>n+r.triangles.length,0)===47483&&receivers.length===170&&receivers.reduce((n,r)=>n+r.triangles.length,0)===18708,
   'Actual fixture mesh/triangle census changed.');
 const z=.37,top=.008,y=origin.y+.004,start=origin.toArray(),lift=[origin.x,y,origin.z],front=[origin.x,y,z],home=[origin.x,top,z];
 const rise=axisSweep(sources,relative,[origin.x,origin.y+1e-7,origin.z],lift,[.0005,0,.0005]),slide=axisSweep(sources,relative,lift,front,[.0005,.0005,.0005]),lower=axisSweep(sources,relative,front,home,[.0005,.0005,.0005]);
 const wrongLift=axisSweep(sources,relative,[origin.x,origin.y+1e-7,origin.z],[origin.x,origin.y+.008,origin.z]),wrongSide=axisSweep(sources,relative,[origin.x,origin.y+.003,origin.z],[origin.x+.04,origin.y+.003,origin.z]),initial=axisSweep(sources,relative,start,start);
 need([rise,slide,lower,initial].every(q=>q.intersections.length===0)&&wrongLift.intersections.some(q=>q.mesh.includes('Wedge_ceramic'))&&wrongSide.intersections.some(q=>q.mesh.includes('Clamp_R')),'Source clearance/negative witness changed: '+JSON.stringify([initial,rise,slide,lower,wrongLift,wrongSide].map(q=>q.intersections)));
 const original=candidateRooms.get(room),sr=room.row('08-02'),rr=room.row('12-01'),landingRow=original?.row('12-01')??rr,srcHome=point([origin.x,0,z]).applyMatrix4(srcFrame),receiveLanding=planRelative(landingRow,0,.59),
  yaw=Math.atan2(srcFrame.elements[8],srcFrame.elements[0])+Math.PI/2;
 const srcTable=topFootprint(room.table('custom:25'),[srcHome.x,srcHome.z],yaw,.018,.014),landingTable=topFootprint(room.table('custom:33'),receiveLanding,yaw,.018,.014);
 const stageLocal=receiverProof.proof.datum.gridDatumMm.map(v=>v/1000),plate=receiverProof.proof.datum.plate.topYMm/1000,
   rc=point(stageLocal).applyMatrix4(recFrame),receiverCenteredLocal=rc.clone().applyMatrix4(room.frame('12-01').invert()).toArray();
 const rbox=new T.Box3(point([-.009,0,-.007]),point([.009,.0081725,.007])),serviceY=plate+.005;
 const approach=axisSweep(receivers,rbox,[0,serviceY,.55],[0,serviceY,.149],[.0005,.0005,.0005]),
  insert=axisSweep(receivers,rbox,[0,serviceY,.149],[0,serviceY,stageLocal[2]],[.0005,.0005,.0005]),
  settle=axisSweep(receivers,rbox,[0,serviceY,stageLocal[2]],[0,plate+1e-7,stageLocal[2]]),
  wrongApproach=axisSweep(receivers,rbox,[0,plate+.07,.149],[0,plate+.07,stageLocal[2]],[.0005,.0005,.0005]);
 need([approach,insert,settle].every(q=>q.intersections.length===0)&&wrongApproach.intersections.some(q=>q.mesh.includes('PlanApo')),'Receiver source sweep/negative witness changed.');
 const waypoints=[[room.stop.x,room.stop.z],[7.8,3],[-8.65,4.4],planRelative(landingRow,0,1.15)],segments=waypoints.slice(1).map((b,i)=>segmentSamples(room,waypoints[i],b)),direct=segmentSamples(room,waypoints[0],waypoints.at(-1));
 need(segments.every(s=>s.blocked===0)&&direct.blocked>0&&srcTable.supportEnvelope&&landingTable.supportEnvelope,'Pinned nominal route or exact top support changed.');
 const sourceReach=sampledNearest(room,sr,[origin.x,z]),receiverReach=sampledNearest(room,rr,[receiverCenteredLocal[0],receiverCenteredLocal[2]]),lp=new T.Vector3(receiveLanding[0],0,receiveLanding[1]).applyMatrix4(rowFrame(rr).invert()),landingReach=sampledNearest(room,rr,[lp.x,lp.z]);
 const base=point([0,0,0]).applyMatrix4(recFrame).y,stageTableGapM=base-landingTable.actualTopM;
 let repaired=null;
 if(original){
  need(receiverScope?.current()&&Math.abs(stageTableGapM)<3e-8&&receiverReach.result.distanceM<=.6,'Actual detached candidate source placement/reach refused.');
  const support=candidateSupport(room,receiver,receiverScope),landing=point([receiveLanding[0],landingTable.actualTopM,receiveLanding[1]]).applyMatrix4(recFrame.clone().invert()),
   rad=Math.hypot(.009,.007)+.0005,radial=new T.Box3(point([-rad,0,-rad]),point([rad,.0086725,rad])),
   lower=[0,plate+1e-7,stageLocal[2]],stageBase=[0,plate,stageLocal[2]],service=[landing.x,serviceY,landing.z],
   align=[0,serviceY,landing.z],atEntrance=[0,serviceY,.149],atDatum=[0,serviceY,stageLocal[2]];
  const radialCap=topFootprint(room.table('custom:33'),receiveLanding,rr[4],2*rad,2*rad);
  const checks=[
   axisSweep(receivers,radial,landing.toArray(),landing.toArray()),
   axisSweep(receivers,radial,landing.toArray(),service),
   axisSweep(receivers,rbox,service,align,[.0005,.0005,.0005]),
   axisSweep(receivers,rbox,align,atEntrance,[.0005,.0005,.0005]),
   axisSweep(receivers,rbox,atEntrance,atDatum,[.0005,.0005,.0005]),
   axisSweep(receivers,rbox,atDatum,lower)];
  // Final exact modeled support contact. The closed sweep may meet the
  // original plate top only; no other original donor triangle is admitted.
  const contact=axisSweep(receivers,rbox,lower,stageBase);
  need(radialCap.supportEnvelope&&checks.every(q=>!q.intersections.length)&&contact.intersections.every(q=>q.mesh==='V12_ObjectPlate120')&&
   contact.intersections.some(q=>q.mesh==='V12_ObjectPlate120'),'Actual candidate landing/receiver source swept envelope or exact support cap refused.');
  repaired={originalOwnerRowM:original.row('12-01').slice(),candidateOwnerRowM:rr.slice(),support,radialLandingSupport:radialCap,
   sourceLandingLocalM:landing.toArray(),sourcePathLocalM:[landing.toArray(),service,align,atEntrance,atDatum,lower,stageBase],
   forwardSupportMarginM:lp.z-rr[3]-rad,checks,contact,
   nominalSeatCandidate:true,actualInstalledSeatAdmitted:false,userLayoutChanged:false};
 }else need(stageTableGapM>.0629&&stageTableGapM<.0631&&receiverReach.result.distanceM>.6,'Expected installed receiver support/reach blockers changed; independent placement review required.');
 return immutable({schema:'bts.local-carrier-candidate-evidence.v1',scope:CARRIER_EVIDENCE_SCOPE,actualSourceInputVerified:false,actualPlacementVerified:false,operationQualified:false,durable:false,
  installation:{sourceStation:'08-02',receiverStation:'12-01',sourceOwnerRowM:sr.slice(),receiverOwnerRowM:rr.slice(),sourceFrame:srcFrame.elements.slice(),receiverFrame:recFrame.elements.slice(),
   receiverInstalledBaseYM:base,receiverTableTopYM:landingTable.actualTopM,nominalUnsupportedRiseM:stageTableGapM,receiverInstalledSeatAdmitted:false,physicalReachVerified:false,sourceReach,receiverReach,landingReach,...(repaired?{repairedCandidate:repaired}:{})},
  body:{sourceMeshes:7,vertices:556,triangles:892,nominalSourceRelativeBoundsM:boxData(relative),originalMountedPoseSourceLocal:mounted.elements.slice(),sourcePadWorldM:origin.clone().applyMatrix4(srcFrame).toArray()},
  carrier:{inferred:true,widthM:.018,depthM:.014,supportHeightM:.00777,padAboveSupportBaseM:.008,material:null,retention:null,sourceTable:srcTable,receiverLandingTable:landingTable},
  source:{sourceMeshCount:sources.length,sourceTriangleCount:47483,initial,rise,slide,lower,wrongLift,wrongSide,waypointsM:[start,lift,front,home],
   supportContactException:'Intentional fixture departure; first 0.1µm only and no inflation into the departure plane, not a physical tolerance.'},
  room:{waypointsXZ:waypoints,segments,direct,lengthM:segments.reduce((s,q)=>s+q.lengthM,0),testedRadiusM:.36,conditionalCombinedEnvelopeM:.34,
   maximumCenterOffsetM:.30,maximumCarrierRadialM:Math.hypot(.009,.007),samplingBoundM:.02,fullSceneClearanceVerified:false,requiredFreshSceneCensus:true,proposedCarryHeightM:1.2,
   endpointCarryMotionVerified:false},
  receiver:{receiverSourceMeshCount:receivers.length,receiverTriangleCount:18708,parkedReticleOriginalMeshes:receiverProof.proof.datum.reticleMeshNames.length,
   localPadM:stageLocal,padWorldM:rc.toArray(),plateTopM:plate,approach,insert,settle,wrongApproach,nominalSourceOnly:true,actualInstalledStageFitVerified:false,
   actualRetentionVerified:false,opticalImage:null,measuredContinuity:null},storageWrites:0});
}

// This further test-only function checks endpoint and candidate carry
// translations against the two actual known donor triangle sets and the
// remaining pinned room station rectangles. It intentionally does NOT claim
// that these are all rendered scene objects. The static route's nav floor
// proof remains separate; an actual live scene census would be mandatory.
export function analyzeCarrierEndpointSweeps(room,sourceRig,receiverRig,evidence){
 need(roomBrands.has(room)&&evidence?.scope===CARRIER_EVIDENCE_SCOPE&&!evidence.room.fullSceneClearanceVerified,'Require local descriptor; no live placement authority.');
 const src=sourceRig.root,rec=receiverRig.root,sourceFrame=localWorld(src),receiverFrame=localWorld(rec),
  expectedSource=new T.Matrix4().fromArray(evidence.installation.sourceFrame),expectedReceiver=new T.Matrix4().fromArray(evidence.installation.receiverFrame);
 need(matrixClose(sourceFrame,expectedSource)&&matrixClose(receiverFrame,expectedReceiver),'Actual endpoint coordinate frames changed.');
 const sets=[[src,sourceFrame,new Set([...sourceRig.payload.children,sourceRig.hitArea])],[rec,receiverFrame,new Set()]];
 const rows=sets.flatMap(([root,m,exclude])=>actualMeshes(root,exclude).map(r=>{
  const triangles=r.triangles.map(t=>new T.Triangle(t.a.clone().applyMatrix4(m),t.b.clone().applyMatrix4(m),t.c.clone().applyMatrix4(m)));
  return {name:r.name,triangles,box:new T.Box3().setFromPoints(triangles.flatMap(t=>[t.a,t.b,t.c]))};
 }));
 const pointHome=evidence.carrier.sourceTable.centerM,pointLanding=evidence.carrier.receiverLandingTable.centerM,carry=evidence.room.proposedCarryHeightM;
 // Use actual measured top rather than nominal authored scalar.
 const home=[pointHome[0],evidence.carrier.sourceTable.actualTopM,pointHome[2]],landing=[pointLanding[0],evidence.carrier.receiverLandingTable.actualTopM,pointLanding[2]];
 const path=[home,[home[0],carry,home[2]],...evidence.room.waypointsXZ.map(([x,z])=>[x,carry,z]),[landing[0],carry,landing[2]],landing];
 const hx=Math.hypot(evidence.carrier.widthM/2,evidence.carrier.depthM/2)+.0005,h=.0081725,relative=new T.Box3(point([-hx,0,-hx]),point([hx,h+.0005,hx]));
 const obstacles=Object.entries(room.p.revisedFootprints.stations).filter(([id])=>!['08-02','12-01'].includes(id));
 function pinnedRowHit(box,row){
  if(row[5]<box.min.y||row[6]>box.max.y)return false;
  const center=box.getCenter(new T.Vector3()),half=box.getSize(new T.Vector3()).multiplyScalar(.5),dx=center.x-row[0],dz=center.z-row[1],c=Math.cos(row[4]),s=Math.sin(row[4]);
  // World AABB projected conservatively to actual station row axes.
  return Math.abs(dx*c-dz*s)<=row[2]+Math.abs(c)*half.x+Math.abs(s)*half.z&&
    Math.abs(dx*s+dz*c)<=row[3]+Math.abs(s)*half.x+Math.abs(c)*half.z;
 }
 const checks=path.slice(1).map((b,j)=>{
  const a=path[j],A=point(a),B=point(b),n=Math.max(1,Math.ceil(A.distanceTo(B)/.02));let first=null;
  for(let i=1;i<=n;i++){
   const p=A.clone().lerp(B,(i-1)/n),q=A.clone().lerp(B,i/n);
   // Union encloses the entire subsegment translation, including diagonal
   // world movement and constant yaw under the conservative radial bound.
   const box=relative.clone().translate(p).union(relative.clone().translate(q)),meshHits=hits(box,rows),
    registered=obstacles.filter(([,row])=>pinnedRowHit(box,row)).map(([id])=>id);
   if(meshHits.length||registered.length){first={at:[p.toArray(),q.toArray()],meshHits,registered};break;}
  }
  return immutable({fromM:a,toM:b,subsegments:n,maximumSpacingM:A.distanceTo(B)/n,firstObstruction:first});
 });
 return immutable({scope:'Two actual donor indexed triangle sets and pinned other registered station rectangles only; no full rendered scene, head/hand or installed receiver stage claim.',
  waypointsM:path,checks,knownDonorTriangles:rows.reduce((n,r)=>n+r.triangles.length,0),allKnownEnvelopeClear:checks.every(q=>q.firstObstruction===null),
  fullSceneClearanceVerified:false,actualPhysicalTransportVerified:false,installedSeatAdmitted:false});
}

// Read-only actual source envelope at a specific settled or intermediate
// private fixture sample. Only the actual accepted body's own mesh refs
// and the known nonphysical hit tolerance are omitted. After removal the
// accepted body is outside the source root and no source mesh is omitted.
export function observeCarrierSourceEnvelope(sourceRig){
 const rows=actualMeshes(sourceRig.root,new Set([...sourceRig.payload.children,sourceRig.hitArea])),b=new T.Box3();
 for(const row of rows)b.union(row.box);
 const count=rows.reduce((n,r)=>n+r.triangles.length,0);
 need(rows.length===130&&count===47483,'Actual reset source mesh/triangle census changed.');
 return immutable({scope:'Actual local stock donor indexed-vertex bounds at this sample; no hardware calibration.',meshCount:rows.length,triangleCount:count,boundsM:boxData(b)});
}
