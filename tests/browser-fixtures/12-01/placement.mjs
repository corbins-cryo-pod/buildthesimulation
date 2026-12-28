// Isolated evidence-only 12-01 placement. Actual saved owner file remains
// unchanged. Neither this certificate nor a source ray establishes live
// Palace ownership, physical support/hand reach or full-scene clearance.
import * as T from 'three';
import {createApprovedPalaceLayout} from '../../../src/lib/crystal-palace/table-layout.js';
import {navigationFromData} from '../../../src/lib/crystal-palace/palace-navigation.js';
import {cupId,cupFootprint,cupView} from '../../../src/lib/crystal-palace/coffee-cup.js';
import {looseFootprints,handlingView} from '../../../src/lib/crystal-palace/palace-loose-items.js';
import {tableSurface} from '../../../src/lib/crystal-palace/table-surfaces.js';
import {createTableModel} from '../../../src/lib/crystal-palace/table-model.js';
import {supported,overlaps} from '../../../src/lib/crystal-palace/foundry/layout.js';

const need=(ok,message)=>{if(!ok)throw Error(message);};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const point=a=>new T.Vector3(...a);
const near=(a,b,t=2e-8)=>Math.abs(a-b)<=t;
const frozen=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))frozen(v);Object.freeze(o);}return o;};
export const INPUTS=Object.freeze({
  'public/models/crystal-palace-vr/navigation.json':'bb4db0487276f3a75f5d3b52a217882e56281215276378731f511eefb4b18f50',
  'public/models/crystal-palace-vr/equipment-footprints.json':'16de469fd652825a6f064ff61668de963f5c8f600383ba0c56363fb8d5e9504c',
  'public/models/crystal-palace-vr/machines-grab.glb':'4edbc4e8d0f84a6d4dbf6ddb51569d303de2164e95550609f615d300fc0d6a90',
  'src/lib/crystal-palace/approved-furniture-layout.json':'f1877e63f1a70bdbaf241285235a7978be0319eddbef0847d476b94884932593',
  'src/lib/crystal-palace/control-viewpoints.json':'607cd7d4e54009bf348c88bb58da63074a6d7b559d7bf8b9b2678b2670563f51'
});
export const CANDIDATE=Object.freeze([-9.8428,8.6414,.2245,.173,2.32338,1.4340000000000002,.9]);
const ORIGINAL=Object.freeze([-10.1202,8.9011,.2245,.173,2.32338,1.4969999999999999,.963]);
const FRAME=Object.freeze([-.68352866,0,-.72992367,0,0,1,0,0,.72992367,0,-.68352866,0,-9.81360615814711,.89999998,8.614056763147746,1]);
const STANCES=Object.freeze([[-.10,.50],[-.12,.50],[.08,.52],[-.06,.50]].map(Object.freeze));
export async function sha(bytes){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
}
export async function readExactInputs(read){
 const result={};for(const [path,expected] of Object.entries(INPUTS)){
  const bytes=new Uint8Array(await read(path));
  need(await sha(bytes)===expected,'Exact placement input changed: '+path);
  result[path]=bytes;
 }
 return result;
}
const decode=bytes=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
function metadata(bytes){
 const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 need(dv.getUint32(0,true)===0x46546c67&&dv.getUint32(4,true)===2&&dv.getUint32(8,true)===bytes.byteLength&&dv.getUint32(16,true)===0x4e4f534a,'Unexpected actual register GLB.');
 const size=dv.getUint32(12,true),g=decode(bytes.subarray(20,20+size)),nodes=g.nodes.filter(n=>n.extras?.equipmentId==='12-01');
 need(nodes.length===1,'Missing/ambiguous installed metric receiver metadata.');return nodes[0].extras;
}
function rowWorld(r,u,v){const c=Math.cos(r[4]),s=Math.sin(r[4]);return [r[0]+u*c+v*s,r[1]-u*s+v*c];}
function rowMatrix(r){return new T.Matrix4().makeRotationY(r[4]).setPosition(r[0],0,r[1]);}
function clearStance(p,nav,row,u,v,radius){
 const [x,z]=rowWorld(row,u,v);
 return nav.floorAt(x,z,0,radius)===0&&Object.values(p.revisedFootprints.stations).every(([cx,cz,w,d,a,top,floor])=>{
  if(top<=0||floor>=1.8)return true;
  const X=x-cx,Z=z-cz,c=Math.cos(a),s=Math.sin(a);
  return Math.hypot(Math.max(0,Math.abs(X*c-Z*s)-w),Math.max(0,Math.abs(X*s+Z*c)-d))>radius;
 });
}
function nearest(p,nav,row,target){
 let best=null;
 for(let i=-35;i<=35;i++)for(let j=0;j<=90;j++){
  const u=i*.02,v=j*.02,[x,z]=rowWorld(row,u,v),distance=Math.hypot(x-target.x,z-target.z);
  if((!best||distance<best.distanceM)&&clearStance(p,nav,row,u,v,.23))best={distanceM:distance,localM:[u,v],worldXZ:[x,z]};
 }
 return best;
}
function planFrame(plan,data,neutral){
 const local=new T.Box3(point(data.equipmentLocalBounds.slice(0,3)),point(data.equipmentLocalBounds.slice(3))),
  delta=plan.defaultPoses['12-01'],offset=local.getCenter(new T.Vector3()).sub(neutral.getCenter(new T.Vector3()));
 need(neutral.getSize(new T.Vector3()).distanceTo(local.getSize(new T.Vector3()))<1e-5,'Actual donor dimensions differ from installed metric bounds.');
 offset.y=local.min.y-neutral.min.y;
 return new T.Matrix4().makeRotationY(delta[3]).setPosition(...delta.slice(0,3))
  .multiply(new T.Matrix4().fromArray(data.equipmentBasis)).multiply(new T.Matrix4().makeTranslation(...offset.toArray()));
}
const area=poly=>Math.abs(poly.reduce((s,a,i)=>{const b=poly[(i+1)%poly.length];return s+a[0]*b[1]-a[1]*b[0];},0))/2;
function clip(poly,axis,bound,greater){
 if(!poly.length)return [];
 const inside=p=>greater?p[axis]>=bound:p[axis]<=bound,out=[];
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],A=inside(a),B=inside(b);if(A)out.push(a);
  if(A!==B){const f=(bound-a[axis])/(b[axis]-a[axis]);out.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]);}}
 return out;
}
function capRows(table,inv){
 const g=tableSurface(table.polygon,table.row[5]),p=g.attributes.position,idx=g.index,rows=[];
 try{
  for(let i=0;i<idx.count;i+=3){
   const a=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,idx.getX(i+k)));
   if(a.every(v=>near(v.y,table.row[5],3e-8)))rows.push(a.map(v=>{const q=v.applyMatrix4(inv);return [q.x,q.z];}));
  }
  return rows;
 }finally{g.dispose();}
}
function capCoverage(rows,u,v,w,d){
 let covered=0;
 for(const row of rows){let poly=row;for(const [a,b,g] of [[0,u-w/2,true],[0,u+w/2,false],[1,v-d/2,true],[1,v+d/2,false]])poly=clip(poly,a,b,g);covered+=area(poly);}
 return {centerRowM:[u,v],widthM:w,depthM:d,requiredAreaM2:w*d,coveredAreaM2:covered,supported:near(covered,w*d,2e-10)};
}
function actualPaddedTable(tableModel,inv){
 const box=new T.Box3(point([-.2495,.9000001,-.198]),point([.2495,1.459,.198]));
 let meshObjects=0,triangles=0,intersections=0;
 tableModel.group.updateMatrixWorld(true);
 tableModel.group.traverseVisible(n=>{
  if(!n.isMesh||n.material.visible===false)return;meshObjects++;
  const g=n.geometry,a=g.attributes.position,idx=g.index;
  for(let i=0;i<(n.isInstancedMesh?n.count:1);i++){
   const m=inv.clone().multiply(n.matrixWorld);if(n.isInstancedMesh){const q=new T.Matrix4();n.getMatrixAt(i,q);m.multiply(q);}
   const vs=Array.from({length:a.count},(_,j)=>new T.Vector3().fromBufferAttribute(a,j).applyMatrix4(m));
   if(!new T.Box3().setFromPoints(vs).intersectsBox(box))continue;
   for(let j=0;j<(idx?.count??a.count);j+=3){
    triangles++;if(box.intersectsTriangle(new T.Triangle(...[0,1,2].map(k=>vs[idx?idx.getX(j+k):j+k]))))intersections++;
   }
  }
 });
 need(intersections===0,'Actual rendered table/lamp geometry obstructs candidate support.');
 return {meshObjects,indexedTrianglesNarrowPhase:triangles,intersections};
}
export async function createPlacement(read,root,proof){
 // Signed exact data first. Only mutate the separate cloned owner record.
 const b=await readExactInputs(read),navData=decode(b['public/models/crystal-palace-vr/navigation.json']),
  fp=decode(b['public/models/crystal-palace-vr/equipment-footprints.json']),
  saved=decode(b['src/lib/crystal-palace/approved-furniture-layout.json']),views=decode(b['src/lib/crystal-palace/control-viewpoints.json']),
  data=metadata(b['public/models/crystal-palace-vr/machines-grab.glb']);
 const inputs={...fp,stations:{...fp.stations,[cupId]:cupFootprint,...looseFootprints}},v=[...views,cupView,handlingView];
 const old=createApprovedPalaceLayout(inputs,navData,v,saved),oldNav=navigationFromData(navData,old.sourceFootprints,old,old.revisedFootprints.stations);
 const clone=structuredClone(saved),device=clone.tables.find(r=>r.kind==='device'&&r.source==='12-01');
 need(device?.x===-10.1202&&device.y===.963&&device.z===8.9011&&device.yaw===0,'Original saved receiver row changed.');
 Object.assign(device,{x:CANDIDATE[0],y:CANDIDATE[6],z:CANDIDATE[1]});
 const p=createApprovedPalaceLayout(inputs,navData,v,clone),nav=navigationFromData(navData,p.sourceFootprints,p,p.revisedFootprints.stations);
 const only=(a,c)=>Object.keys(a).filter(k=>!equal(a[k],c[k]));
 const row=p.revisedFootprints.stations['12-01'],oldRow=old.revisedFootprints.stations['12-01'];
 need(equal(row,CANDIDATE)&&equal(oldRow,ORIGINAL)&&equal(only(p.revisedFootprints.stations,old.revisedFootprints.stations),['12-01'])&&
  equal(only(p.defaultPoses,old.defaultPoses),['12-01'])&&equal(p.tables,old.tables)&&equal(p.audit,old.audit)&&p.audit.totalStations===199&&p.tables.length===17&&p.audit.lamps===23,
  'Candidate changed another owner record, table or lamp.');
 const neutral=new T.Box3().setFromObject(root,true),frame=planFrame(p,data,neutral),oldFrame=planFrame(old,data,neutral),inv=rowMatrix(row).invert();
 need(frame.elements.every((x,i)=>near(x,FRAME[i])),'Candidate actual metric frame changed.');
 const table=p.tables.find(t=>t.id==='custom:33'),rows=capRows(table,inv),base=capCoverage(rows,0,0,.449,.346),padded=capCoverage(rows,0,0,.499,.396);
 need(rows.length===44&&base.supported&&padded.supported,'Exact actual indexed worktop support refused.');
 const feet=[];
 root.traverse(n=>{
  if(!n.isMesh||!/^V12_SoftFoot(?:[0-9]+)?$/.test(n.name))return;
  const local=new T.Box3().setFromObject(n,true);
  // The exact source feet are box-aligned in the donor frame. Derive their
  // metric centers before yaw and preserve their original contact plane.
  const center=local.getCenter(new T.Vector3()).applyMatrix4(frame).applyMatrix4(inv),size=local.getSize(new T.Vector3());
  need(near(local.min.y,0)&&near(size.x,.033)&&near(size.z,.035),'Exact source contact foot changed.');
  const q=capCoverage(rows,center.x,center.z,size.x,size.z);need(q.supported,'Actual source foot is unsupported.');
  feet.push({mesh:n.name,minLocalYM:local.min.y,...q});
 });
 need(feet.length===4,'Expected all four original source contact feet.');
 const paddedRow=[row[0],row[1],row[2]+.025,row[3]+.025,...row.slice(4)];
 need(supported(p,paddedRow)&&Object.entries(p.revisedFootprints.stations).every(([id,q])=>id==='12-01'||!overlaps(paddedRow,q)),'Known station or lamp support refused.');
 const corners=[[-paddedRow[2],paddedRow[3]],[paddedRow[2],paddedRow[3]],[paddedRow[2],-paddedRow[3]],[-paddedRow[2],-paddedRow[3]]].map(([u,w])=>rowWorld(row,u,w));
 need(corners.every(([x,z],i)=>corners.slice(i+1).every(([u,w])=>{const d=Math.hypot(u-x,w-z);return !nav.blocksGrab({x,y:1.167,z},{x:(u-x)/d,y:0,z:(w-z)/d},d);})), 'Known candidate wall support refused.');
 const polygon=table.polygon.map(([x,z])=>point([x,0,z]).applyMatrix4(inv).toArray());
 const edge=u=>Math.max(...polygon.flatMap((a,i)=>{const c=polygon[(i+1)%polygon.length],d=c[0]-a[0];
  return Math.abs(d)>1e-8&&u>=Math.min(a[0],c[0])&&u<=Math.max(a[0],c[0])?[a[2]+(c[2]-a[2])*(u-a[0])/d]:[];}));
 const front=Math.max(...Array.from({length:91},(_,i)=>edge(-.45+i*.01)));let aisle=null;
 outer:for(let i=2;i<=30;i++){const w=front+i*.01;
  for(let j=0;j<=36;j++)for(let k=0;k<=36;k++)if(!clearStance(p,nav,row,-.45+j*.025,w+k*.025,.018))continue outer;
  aisle=w;break;}
 need(aisle!==null&&STANCES.every(([u,w])=>clearStance(p,nav,row,u,w,.23)),'Known candidate operator aisle/stance refused.');
 const grid=proof.datum.gridDatumMm.map(x=>x/1000),newReach=nearest(p,nav,row,point(grid).applyMatrix4(frame)),oldReach=nearest(old,oldNav,oldRow,point(grid).applyMatrix4(oldFrame));
 need(oldReach?.distanceM>.6&&newReach?.distanceM<=.6&&near(oldFrame.elements[13]-table.row[5],.063,3e-8)&&near(frame.elements[13],table.row[5],3e-8),'Original refusal/candidate reach mismatch.');
 const tableModel=createTableModel({tables:[table]});
 try{
  const actualTable=actualPaddedTable(tableModel,inv),capHits=[];
  // Independent actual stock render-table ray support at the corners of
  // each original foot envelope, not just the analytic top polygons.
  const ray=new T.Raycaster();
  for(const f of feet)for(const [du,dv] of [[-1,-1],[-1,1],[1,-1],[1,1],[0,0]]){
   const [x,z]=rowWorld(row,f.centerRowM[0]+du*f.widthM/2,f.centerRowM[1]+dv*f.depthM/2);
   ray.set(point([x,.905,z]),point([0,-1,0]));ray.near=0;ray.far=.02;
   const hit=ray.intersectObject(tableModel.group,true).find(h=>visibleMesh(h.object,tableModel.group));
   need(hit&&near(hit.point.y,.9,3e-8),'Actual table stock foot support ray refused.');
   capHits.push({foot:f.mesh,pointM:hit.point.toArray(),tableMesh:hit.object.name});
  }
  const receipt=frozen({scope:'Exact disposable original owner file clone and known source/table geometry, not complete rendered scene, physical support or reach.',
    originalRowM:oldRow.slice(),candidateRowM:row.slice(),originalRefused:true,originalGapM:oldFrame.elements[13]-table.row[5],originalReach:oldReach,candidateReach:newReach,
    frameM:frame.elements.slice(),ownerFileSha256:INPUTS['src/lib/crystal-palace/approved-furniture-layout.json'],savedLayoutChanged:false,otherRowsChanged:0,audit:p.audit,
    base,padded,feet,capVertices:rows.length,actualTable,actualFootCapHits:capHits,aisle:{widthM:.9,depthM:.9,startLocalM:aisle,samples:1369},
    physicalSupportVerified:false,physicalHandReachVerified:false,fullSceneClearanceVerified:false});
  return {receipt,frame,row,nav,p,tableModel,stance:(i,eye)=>{need(Number.isInteger(i)&&STANCES[i]&&[1.64,1.4].includes(eye),'Unknown actual stance.');const [x,z]=rowWorld(row,...STANCES[i]);return point([x,eye,z]);}};
 }catch(e){tableModel.dispose();throw e;}
}
function visibleMesh(n,root){
 if(!n.isMesh||!n.material||n.material.visible===false)return false;
 for(let a=n;a;a=a.parent){if(a.visible!==true)return false;if(a===root)return true;}return false;
}
export function knownRayClear(placement,origin,hit){
 const d=hit.clone().sub(origin),distance=d.length();if(!(distance>0&&distance<=2&&Math.hypot(d.x,d.z)<=.6))return false;
 const dir=d.clone().normalize();if(placement.nav.blocksGrab(origin,dir,distance))return false;
 for(const [id,row] of Object.entries(placement.p.revisedFootprints.stations)){
  if(id==='12-01')continue;const c=Math.cos(row[4]),s=Math.sin(row[4]);let lo=0,hi=1;
  for(const [q,w,min,max] of [[(origin.x-row[0])*c-(origin.z-row[1])*s,d.x*c-d.z*s,-row[2]-.002,row[2]+.002],
   [(origin.x-row[0])*s+(origin.z-row[1])*c,d.x*s+d.z*c,-row[3]-.002,row[3]+.002],[origin.y,d.y,row[6]-.002,row[5]+.002]]){
   if(Math.abs(w)<1e-12){if(q<min||q>max){lo=2;break;}}
   else{const a=(min-q)/w,b=(max-q)/w;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));if(lo>hi)break;}
  }
  if(lo<=hi)return false;
 }
 const ray=new T.Raycaster(origin,dir,0,distance);
 const earlier=ray.intersectObject(placement.tableModel.group,true).find(h=>visibleMesh(h.object,placement.tableModel.group));
 return !earlier||earlier.distance>=distance-1e-5;
}
