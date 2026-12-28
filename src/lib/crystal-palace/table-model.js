import {
  BoxGeometry, BufferAttribute, CanvasTexture, CylinderGeometry, DoubleSide, DynamicDrawUsage, FloatType, Float32BufferAttribute, InstancedBufferAttribute, Scene, StaticDrawUsage, Uint16BufferAttribute, Uint32BufferAttribute,
  Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, Quaternion, SRGBColorSpace, Vector2, Vector3
} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createPalaceFinishes,observeOwnedNominalFinishHook,observeCapturedNominalFinishPredecessor} from './palace-finishes.js';
import {tableSurface} from './table-surfaces.js';
import {tableBayDepth} from './table-profiles.js';
import {sourceSceneRoot,sourceOwn,sourceOwnVisible} from './scene-source-membership.js';
const tableRootOwners=new WeakMap();
export function observeTableRootRoster(owner,scene){const observe=tableRootOwners.get(owner);return observe?observe(scene):null;}

const up=new Vector3(0,1,0), unit=new Vector3(1,1,1), identity=new Quaternion();
const v=(x,y,z)=>new Vector3(x,y,z);
const zAxis=[0,0,1], xAxis=[1,0,0], yAxis=[0,1,0];
const paint=(name,color,metalness,roughness,options={})=>
  new MeshStandardMaterial({name,color,metalness,roughness,...options});
function turned(profile) {
  return new LatheGeometry(profile.map(([r,h])=>new Vector2(r,h)),24);
}

// Actual factory-owned table root, mesh/material/geometry relationships.
// An arbitrary new child or cloned material cannot become an authored finish
// source merely by borrowing a known hook or name.
const tableFinishOwners=new WeakMap(),tableInstanceOwners=new WeakMap(),tableMeshOwners=new WeakMap(),tableGeometryOwners=new WeakMap(),tableCachedRowOwners=new WeakMap(),tableRolledSteelOwners=new WeakMap(),tableContactSourceOwners=new WeakMap(),tableCpuSampleOwners=new WeakMap(),tableCpuSamples=new WeakMap();
const ownData=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o,k);return d&&Object.hasOwn(d,'value')?d.value:undefined;};
const refuseTableFinish=reason=>Object.freeze({kind:'palace-table-finish-nominal-hook',ok:false,reason,renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false});
export function observeOwnedTableFinishHook(root,mesh,material){
 const source=tableFinishOwners.get(root);return source?source.observe(mesh,material):refuseTableFinish('unrecognized-table-root');
}
export function captureOwnedTableFinishSources(root){
 const source=tableFinishOwners.get(root);return source?source.capture():null;
}
export function observeCapturedTableFinishPredecessor(root,mesh,material,receipt,compile,key){
 const source=tableFinishOwners.get(root);return source?source.captured(mesh,material,receipt,compile,key):refuseTableFinish('unrecognized-table-root');
}
// Separate private actual constructor batch witness. Nominal row custody
// is not WebGL upload, rendered visibility, complete scene or input proof.
const instanceReply=(ok,reason,fields={})=>Object.freeze({kind:'palace-table-instance-row-observation',ok,reason,
 sourceOwnershipOnly:true,actualUploadVerified:false,completeScene:false,renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false,...fields});
export function observeOwnedTableInstanceRows(scene,root,mesh){
 const observe=tableInstanceOwners.get(root);return observe?observe(scene,mesh):instanceReply(false,'unrecognized-table-root');
}
// Private actual constructor source membership, never a root name or
// caller predicate. This is nominal identity only (not submitted pixels).
export function isOwnedTableModelRoot(root){return tableMeshOwners.has(root);}
export function observeOwnedTableNominalMesh(scene,root,mesh){
 const observe=tableMeshOwners.get(root);return observe?observe(scene,mesh):false;
}
export function observeOwnedTableRolledSteelMesh(scene,root,mesh,layout=null){
 const source=tableRolledSteelOwners.get(root);return !!source&&source.mesh===mesh&&(layout===null||source.layout===layout)&&observeOwnedTableNominalMesh(scene,root,mesh);
}
// Exact actual constructor roles, not material/name inference. The
// rolled mesh and its single source steel box batch share a material.
export function observeOwnedTableBenchContactSource(scene,root,mesh){
 const source=tableContactSourceOwners.get(root);return source?source.observe(scene,mesh):null;
}
export function captureOwnedTableBenchContactSources(scene,root,rolled){
 const source=tableContactSourceOwners.get(root);return source?source.capture(scene,rolled):null;
}
export function observeOwnedTableNominalGeometry(scene,root,mesh){
 const observe=tableGeometryOwners.get(root);return observe?observe(scene,mesh):null;
}
export function observeOwnedTableCachedRows(scene,root,mesh){
 const observe=tableCachedRowOwners.get(root);return observe?observe(scene,mesh):instanceReply(false,'unrecognized-table-root');
}
// QA-only CPU source observation, not a GPU upload, submitted pixel,
// complete scene, input, or operation receipt. Private snapshots never
// expose row bytes/driver data for mutation or accept caller-branded samples.
export function captureOwnedTableCpuSample(scene,root){
 const capture=tableCpuSampleOwners.get(root);return capture?capture(scene):null;
}
function equalByteSnapshots(a,b){if(!a||!b||a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true;}
export function compareOwnedTableCpuSamples(before,after){
 const a=tableCpuSamples.get(before),b=tableCpuSamples.get(after);
 if(!a||!b||a.scene!==b.scene||a.root!==b.root)return null;
 const sameCensus=a.nodes.length===b.nodes.length&&a.nodes.every((v,i)=>v.node===b.nodes[i].node&&v.visible===b.nodes[i].visible);
 const sameTransforms=sameCensus&&a.nodes.every((v,i)=>exactElements(v.local,b.nodes[i].local));
 const sameMeshes=a.meshes.length===b.meshes.length&&a.meshes.every((v,i)=>v.mesh===b.meshes[i].mesh&&v.material===b.meshes[i].material&&v.shown===b.meshes[i].shown);
 const sameGeometry=sameMeshes&&a.meshes.every((v,i)=>v.geometryProof!==null&&v.geometryProof===b.meshes[i].geometryProof);
 const sameRows=sameMeshes&&a.meshes.every((v,i)=>{const q=b.meshes[i];return v.row===null?q.row===null:!!q.row&&v.row.attribute===q.row.attribute&&v.row.array===q.row.array&&v.row.version===q.row.version&&equalByteSnapshots(v.row.bytes,q.row.bytes);});
 const sameRanges=sameMeshes&&a.meshes.every((v,i)=>{const q=b.meshes[i];return v.row===null?q.row===null:!!q.row&&v.row.ranges.length===q.row.ranges.length&&v.row.ranges.every((rr,j)=>exactElements(rr,q.row.ranges[j]));});
 return Object.freeze({sameCensus,sameTransforms,sameMeshes,sameGeometry,sameRows,sameRanges,exactCpuSamplesOnly:true,actualUploadVerified:false});
}
const effectiveDescriptor=(o,k)=>{for(let p=o;p;p=Object.getPrototypeOf(p)){const d=Object.getOwnPropertyDescriptor(p,k);if(d)return d;}return null;};
const sameDescriptor=(a,b)=>a===null||b===null?a===b:['value','get','set','writable','enumerable','configurable'].every(k=>Object.is(a[k],b[k]));
const instanceGpuMethods=['onUploadCallback','onUpload','clearUpdateRanges','addUpdateRange','setUsage','needsUpdate'];
const stockInstanceGpuMethods=instanceGpuMethods.map(k=>effectiveDescriptor(InstancedBufferAttribute.prototype,k));
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const identityElements=Object.freeze(new Matrix4().elements.slice());
const exactElements=(a,b)=>!!a&&!!b&&a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
function inertNumbers(o,keys){const a=keys.map(k=>ownData(o,k));return a.every(finite)?a:null;}
function currentLocal(n){
 const auto=ownData(n,'matrixAutoUpdate');if(typeof auto!=='boolean'||ownData(n,'matrixWorldAutoUpdate')!==true)return null;
 if(auto){const p=ownData(n,'position'),q=ownData(n,'quaternion'),s=ownData(n,'scale');
  if(Object.getPrototypeOf(p??{})!==Vector3.prototype||Object.getPrototypeOf(q??{})!==Quaternion.prototype||Object.getPrototypeOf(s??{})!==Vector3.prototype)return null;
  const pv=inertNumbers(p,['x','y','z']),qv=inertNumbers(q,['_x','_y','_z','_w']),sv=inertNumbers(s,['x','y','z']);
  if(!pv||!qv||!sv)return null;
  const m=new Matrix4().compose(new Vector3(...pv),new Quaternion(...qv),new Vector3(...sv));return m.elements.every(finite)?m:null;
 }
 const m=ownData(n,'matrix'),e=ownData(m??{},'elements');
 if(Object.getPrototypeOf(m??{})!==Matrix4.prototype||!Array.isArray(e)||e.length!==16)return null;
 const a=Array.from({length:16},(_,i)=>ownData(e,String(i)));return a.every(finite)?new Matrix4().fromArray(a):null;
}
// Source membership is an exact dense own-data edge, not an arbitrary
// array method. A stale parent pointer alone is never a child witness.
function ownsChild(parent,child,cache=new Map()){
 if(!parent||ownData(child,'parent')!==parent)return false;
 if(!cache.has(parent)){
  const a=ownData(parent,'children'),length=ownData(a??{},'length');
  if(!Array.isArray(a)||Object.getPrototypeOf(a)!==Array.prototype||!Number.isSafeInteger(length)||length<0||Reflect.ownKeys(a).length!==length+1){cache.set(parent,null);return false;}
  const actual=new Set();for(let i=0;i<length;i++){
   const n=ownData(a,String(i));if(!n||typeof n!=='object'||actual.has(n)||ownData(n,'parent')!==parent){cache.set(parent,null);return false;}actual.add(n);
  }
  cache.set(parent,actual);
 }
 return cache.get(parent)?.has(child)===true;
}
function sourcePath(node,root,cache=new Map()){
 const path=[];for(let n=node;n;n=ownData(n,'parent')){
  if(path.includes(n))return null;path.push(n);if(n===root)return path;
  const p=ownData(n,'parent');if(!ownsChild(p,n,cache))return null;
 }return null;
}
function instanceOwnerExact(mesh,q){
 try{
  const a=ownData(mesh,'instanceMatrix'),array=ownData(a??{},'array'),ranges=ownData(a??{},'updateRanges');
  if(a!==q.attribute||Object.getPrototypeOf(a)!==InstancedBufferAttribute.prototype||array!==q.array||Object.getPrototypeOf(array)!==Float32Array.prototype||
     ['length','buffer','byteLength','byteOffset','constructor'].some(k=>Object.hasOwn(array,k))||Object.hasOwn(array,Symbol.iterator)||array.length!==q.count*16||
     ranges!==q.ranges||!Array.isArray(ranges)||Object.getPrototypeOf(ranges)!==Array.prototype||ownData(a,'count')!==q.count||ownData(mesh,'count')!==q.count||
     ownData(a,'itemSize')!==16||ownData(a,'normalized')!==false||ownData(a,'meshPerAttribute')!==1||ownData(a,'gpuType')!==FloatType||ownData(a,'usage')!==DynamicDrawUsage||
     ownData(a,'isBufferAttribute')!==true||ownData(a,'isInstancedBufferAttribute')!==true||Object.hasOwn(a,'isGLBufferAttribute')||Object.hasOwn(a,'isFloat16BufferAttribute')||
     ownData(mesh,'instanceColor')!==null||ownData(mesh,'morphTexture')!==null||instanceGpuMethods.some((k,i)=>Object.hasOwn(a,k)||!sameDescriptor(effectiveDescriptor(a,k),stockInstanceGpuMethods[i])))return false;
  return true;
 }catch{return false;}
}
// Constructor-owned immutable geometry byte receipts, not version-only
// approximations. Stock geometry format here is ordinary Float32 positions
// and Uint16/Uint32 indices; unknown layouts refuse rather than expand claims.
const geometryGpuFields=['count','itemSize','normalized','version','usage','gpuType','isBufferAttribute','updateRanges'];
const stockGeometryGpuMethods=instanceGpuMethods.map(k=>effectiveDescriptor(BufferAttribute.prototype,k));
function rawBytes(a){
 if(!a||![Float32Array,Uint16Array,Uint32Array].some(C=>Object.getPrototypeOf(a)===C.prototype)||
    ['length','buffer','byteLength','byteOffset','constructor'].some(k=>Object.hasOwn(a,k))||Object.hasOwn(a,Symbol.iterator)||
    (typeof SharedArrayBuffer!=='undefined'&&a.buffer instanceof SharedArrayBuffer))return null;
 return new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
}
function bytesMatch(a,b){const bytes=rawBytes(a);if(!bytes||bytes.length!==b.length)return false;for(let i=0;i<b.length;i++)if(bytes[i]!==b[i])return false;return true;}
function stockGeometryAttribute(a){
 if(![BufferAttribute,Float32BufferAttribute,Uint16BufferAttribute,Uint32BufferAttribute].some(C=>Object.getPrototypeOf(a)===C.prototype))return null;
 const raw=ownData(a,'array'),bytes=rawBytes(raw),meta=geometryGpuFields.map(k=>ownData(a,k)),[count,size,normalized,version,usage,gpuType,isAttribute,ranges]=meta;
 if(!bytes||!Number.isSafeInteger(count)||count<1||!Number.isSafeInteger(size)||size<1||raw.length!==count*size||normalized!==false||
    !Number.isSafeInteger(version)||version<0||usage!==StaticDrawUsage||gpuType!==FloatType||isAttribute!==true||
    !Array.isArray(ranges)||Object.getPrototypeOf(ranges)!==Array.prototype||ownData(ranges,'length')!==0||Reflect.ownKeys(ranges).length!==1||
    Object.hasOwn(a,'isGLBufferAttribute')||Object.hasOwn(a,'isFloat16BufferAttribute')||instanceGpuMethods.some((k,i)=>Object.hasOwn(a,k)||!sameDescriptor(effectiveDescriptor(a,k),stockGeometryGpuMethods[i])))return null;
 return {raw,bytes,meta};
}
function geometryShape(g){
 const attributes=ownData(g,'attributes'),index=ownData(g,'index'),range=ownData(g,'drawRange'),groups=ownData(g,'groups'),morph=ownData(g,'morphAttributes');
 if(!attributes||typeof attributes!=='object'||!range||!morph||Reflect.ownKeys(morph).length||!Array.isArray(groups)||Object.getPrototypeOf(groups)!==Array.prototype)return null;
 const keys=Reflect.ownKeys(attributes);if(keys.some(k=>typeof k!=='string')||!keys.includes('position'))return null;
 const n=ownData(groups,'length'),start=ownData(range,'start'),count=ownData(range,'count');
 if(!Number.isSafeInteger(n)||n<0||Reflect.ownKeys(groups).length!==n+1||!Number.isSafeInteger(start)||start<0||!(count===Infinity||Number.isSafeInteger(count)&&count>=0))return null;
 const groupData=[];for(let i=0;i<n;i++){const q=ownData(groups,String(i));if(!q)return null;const entry=['start','count','materialIndex'].map(k=>ownData(q,k));if(entry.some(x=>!Number.isSafeInteger(x)||x<0))return null;groupData.push([q,...entry]);}
 const values=keys.map(k=>ownData(attributes,k));if(values.some(x=>!x)||index===undefined)return null;
 return {attributes,index,range,groups,morph,keys,values,groupData,start,count};
}
function captureGeometry(g){
 try{
  const shape=geometryShape(g);if(!shape)return null;
  const snapshots=[];for(const a of [...shape.values,...(shape.index===null?[]:[shape.index])]){const q=stockGeometryAttribute(a);if(!q)return null;snapshots.push({a,prototype:Object.getPrototypeOf(a),raw:q.raw,meta:q.meta,bytes:q.bytes.slice()});}
  const pos=snapshots[shape.keys.indexOf('position')],idx=shape.index===null?null:snapshots.at(-1);
  if(Object.getPrototypeOf(pos.raw)!==Float32Array.prototype||pos.meta[1]!==3||idx&&(idx.meta[1]!==1||![Uint16Array.prototype,Uint32Array.prototype].includes(Object.getPrototypeOf(idx.raw))))return null;
  const count=idx?idx.meta[0]:pos.meta[0],min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  if(count<1||shape.start>count)return null;
  for(let i=0;i<count;i++){const j=idx?idx.raw[i]:i;if(j>=pos.meta[0])return null;for(let k=0;k<3;k++){const v=pos.raw[j*3+k];if(!finite(v))return null;min[k]=Math.min(min[k],v);max[k]=Math.max(max[k],v);}}
  return {shape,snapshots,prototype:Object.getPrototypeOf(g),retired:false,proof:Object.freeze({box:Object.freeze([...min,...max]),triangles:Math.ceil(count/3),positionCount:pos.meta[0],sourceGeometryOnly:true,actualUploadVerified:false})};
 }catch{return null;}
}
function currentGeometry(g,q){
 if(!q||q.retired)return null;
 try{
  const s=geometryShape(g),o=q.shape;if(!s||Object.getPrototypeOf(g)!==q.prototype||['attributes','index','range','groups','morph','start','count'].some(k=>s[k]!==o[k])||
    !exactElements(s.keys,o.keys)||!exactElements(s.values,o.values)||s.groupData.length!==o.groupData.length||s.groupData.some((v,i)=>!exactElements(v,o.groupData[i])))throw Error('geometry-source-layout');
  for(const a of q.snapshots){const now=stockGeometryAttribute(a.a);if(!now||Object.getPrototypeOf(a.a)!==a.prototype||now.raw!==a.raw||!exactElements(now.meta,a.meta)||!bytesMatch(now.raw,a.bytes))throw Error('geometry-source-bytes');}
  return q.proof;
 }catch{q.retired=true;return null;}
}
// Capture current actual own local source data, not cached matrixWorld.
function localData(node){
 const auto=ownData(node,'matrixAutoUpdate');if(typeof auto!=='boolean'||ownData(node,'matrixWorldAutoUpdate')!==true)return null;
 if(auto){const p=ownData(node,'position'),q=ownData(node,'quaternion'),s=ownData(node,'scale');
  if(Object.getPrototypeOf(p??{})!==Vector3.prototype||Object.getPrototypeOf(q??{})!==Quaternion.prototype||Object.getPrototypeOf(s??{})!==Vector3.prototype)return null;
  const pv=inertNumbers(p,['x','y','z']),qv=inertNumbers(q,['_x','_y','_z','_w']),sv=inertNumbers(s,['x','y','z']);return pv&&qv&&sv?[auto,p,q,s,...pv,...qv,...sv]:null;
 }
 const m=ownData(node,'matrix'),e=ownData(m??{},'elements');if(Object.getPrototypeOf(m??{})!==Matrix4.prototype||!Array.isArray(e)||ownData(e,'length')!==16)return null;
 const a=Array.from({length:16},(_,i)=>ownData(e,String(i)));return a.every(finite)?[auto,m,e,...a]:null;
}
export function createTableModel(layout,{sourceScene=null}={}) {
  const group=new Group();
  group.name='Crystal Palace | fitted steel worktables';
  const controls=[],occluders=[],heads=[],batches=new Map(),moving=[],staticTops=[],plaques=[],sharedSteelMeshes=[];
  const finishes=createPalaceFinishes(),authoredFinishMeshes=new WeakMap(),capturedFinishReceipts=new WeakMap(),authoredFinishSources=[],instanceRowsByMesh=new WeakMap();let observationDisposed=false;
  const steel=paint('Directional satin stainless',0xd4d9d8,.87,.29);
  const bright=paint('Polished steel edges',0xc8ced0,.9,.19);
  const frame=paint('Deep olive enamel',0x565e51,.46,.33);
  const enamel=paint('Graphite-olive drawer enamel',0x747c6d,.43,.34);
  const sand=paint('Warm machine enamel',0xa49f8d,.39,.36);
  const charcoal=paint('Charcoal instrument enamel',0x4d5552,.42,.34);
  const ash=paint('Smoke bronze cabinet trim',0x95846b,.58,.32);
  const graphite=paint('Graphite lining',0x393c39,.21,.55);
  const brass=paint('Brushed brass hardware',0xb58e55,.77,.26);
  const glass=paint('Opal lamp lens',0xffe9c1,.05,.43,{emissive:0xffdd9a,emissiveIntensity:1.9});
  const proxyMaterial=new MeshBasicMaterial({visible:false});
  const box=new BoxGeometry(1,1,1), tube=new CylinderGeometry(1,1,1,12);
  const foot=new CylinderGeometry(1,1,1,10);
  const shade=turned([[.082,-.055],[.083,-.051],[.078,-.040],[.063,-.020],[.040,-.002],[.023,.004],[.018,.018]]);
  const lampBase=turned([[.001,0],[.074,0],[.076,.003],[.071,.014],[.059,.019],[.036,.022],[.001,.022]]);
  const lens=turned([[0,-.046],[.058,-.049],[.077,-.051],[.077,-.048],[0,-.043]]);
  glass.side=DoubleSide;
  const materials=[steel,bright,frame,enamel,sand,charcoal,ash,graphite,brass,glass,proxyMaterial];
  for(const m of [steel,bright])finishes.apply(m,'steel');
  for(const m of [frame,enamel,sand,charcoal])finishes.apply(m,'enamel');
  for(const m of [brass,ash])finishes.apply(m,'brass');
  const geometries=[box,tube,foot,shade,lampBase,lens],textures=[];
  const matrix=new Matrix4(),vector=new Vector3();
  const drivers=new Map();
  function shape(parent,geometry,material,position,scale,rotation=identity,hit=false) {
    const local=new Matrix4().compose(position,rotation,scale);
    const key=geometry.uuid+material.uuid;
    let batch=batches.get(key);
    if(!batch){
      batch={geometry,material,items:[]};
      batches.set(key,batch);
    }
    const driver=drivers.get(parent);
    const item={parent,local,batch,index:batch.items.length};
    batch.items.push(item);
    if(driver) driver.items.push(item);
    if(hit || driver){
      const proxy=new Mesh(geometry,proxyMaterial);
      proxy.matrixAutoUpdate=false;
      proxy.matrix.copy(local);
      parent.add(proxy);
      if(!driver)occluders.push(proxy);
    }
  }
  function block(p,m,x,y,z,w,h,d,occludes=false){
    shape(p,box,m,v(x,y,z),v(w,h,d),identity,occludes);
  }
  function rod(p,m,start,end,radius){
    const a=v(...start), b=v(...end), diff=b.clone().sub(a);
    shape(p,tube,m,a.add(b).multiplyScalar(.5),v(radius,diff.length(),radius),
      new Quaternion().setFromUnitVectors(up,diff.normalize()));
  }
  function joint(parent,id,key,label,axis,type,min,max,x,y,z) {
    const object=new Group();
    object.name=label;object.position.set(x,y,z);parent.add(object);
    controls.push({stationId:id,partId:key,label,type,axis,min,max,object});
    const driver={object,items:[],last:new Matrix4()};
    drivers.set(object,driver);moving.push(driver);
    return object;
  }
  function drawer(parent,m,id,{key,y,x,width,depth,height,tray=false,z=0,sign=1,travel=depth*.76,finish=enamel,style=''}) {
    const label=(tray?'Pull-out work shelf':height>.20?'Parts drawer':'Instrument drawer')+' · '+(m.stationId??m.id)
      +(sign<0?' · opposite aisle':'');
    const p=joint(parent,id,key,label,zAxis,'slide',0,travel,x,y,z);
    if(sign<0)p.rotation.y=Math.PI;
    p.userData.face=sign===1?'front':'rear';
    const f=depth*.5-.014;
    if(tray){
      block(p,steel,0,.014,0,width-.018,.026,depth-.035);
      block(p,graphite,0,.031,-.003,width-.052,.006,depth-.075);
    }else{
      block(p,steel,0,.011,0,width-.027,.018,depth-.04);
      for(const side of [-1,1])block(p,steel,side*(width/2-.019),height*.33,-.006,.012,height*.59,depth-.055);
      block(p,steel,0,height*.33,-f+.013,width-.03,height*.59,.012);
      if(height<.19)for(const part of [-.17,.17])block(p,steel,width*part,.029,.015,.005,.047,depth-.092);
    }
    block(p,tray?frame:finish,0,height*.5,f,width-.012,height-.006,.023);
    if(style==='cabinet'||style==='trestle'){
      block(p,style==='cabinet'?ash:graphite,0,height*.20,f+.013,width-.032,.009,.005);
    }
    const bar=Math.min(.112,width*.26),handleY=height*(tray?.5:.70);
    p.userData.grip=[0,handleY,f+.047];
    for(const side of [-1,1])block(p,bright,side*bar,handleY,f+.025,.014,.015,.040);
    block(p,bright,0,handleY,f+.047,bar*2+.013,.016,.013);
    if(!tray && width>.35){
      block(p,brass,width*.31,height*.32,f+.013,.058,.024,.003);
      block(p,graphite,width*.31,height*.32,f+.015,.049,.015,.0015);
    }
  }
  function cabinet(parent,m,id,x,width,depth){
    const z=(depth-Math.min(depth,.64))/2;
    depth=Math.min(depth,.64);
    const top=.801,bottom=.123;
    for(const side of [-1,1])block(parent,frame,x+side*(width/2-.012),(top+bottom)/2,z,.024,top-bottom,depth,true);
    block(parent,frame,x,(top+bottom)/2,z-depth/2+.011,width,top-bottom,.022,true);
    block(parent,frame,x,bottom,z,width,.028,depth,true);
    block(parent,graphite,x,.085,z-.013,width-.042,.065,depth-.045);
    let y=.142;
    for(const [i,h] of [.294,.196,.154].entries()){
      drawer(parent,m,id,{key:'drawer'+(i+1),y,x,z,width:width-.047,depth:depth-.024,height:h});
      y+=h+.007;
    }
  }
  // A center spine separates the opposing boxes. A drawer stays on its
  // own rails and can never travel through the facing bank when both are open.
  function fittedStorage(parent,table,m,id,width,depth){
    const access=m.storageAccess??{},style=table.profile.style;
    const front=access.front,rear=access.rear;
    const sides=[{sign:1,max:front},{sign:-1,max:rear}].filter(o=>o.max);
    if(!sides.length)return;
    const dual=sides.length===2;
    const cases={
      bridge:{span:.69,levels:[.168,.147],top:.80,finish:sand,base:false},
      scribe:{span:.64,levels:[.205,.161],top:.798,finish:sand,base:false},
      rail:{span:.78,levels:[.164,.137],top:.806,finish:charcoal,base:false},
      cabinet:{span:.63,levels:[.286,.197,.147],top:.807,finish:enamel,base:true},
      pedestal:{span:.73,levels:[.295,.231,.132],top:.805,finish:sand,base:true},
      trestle:{span:.83,levels:[.17,.132],top:.802,finish:charcoal,base:false},
    };
    const {span,levels,top,finish,base}=cases[style]??cases.bridge;
    const shellW=Math.min(.735,width*span),shellD=Math.max(.15,depth-.112),edge=shellD/2;
    const center=0,bottom=top-levels.reduce((n,h)=>n+h+.010,0);
    const stop=dual?.035:0;
    const splitD=dual?edge-stop:shellD-.028;
    const depthBox=Math.max(.10,splitD-.011);
    const oldIndex=Number.isFinite(Number((m.stationId??'').split('-')[1]))?
      Number(m.stationId.split('-')[0])*13+Number(m.stationId.split('-')[1]):m.index;
    const oldCabinet=m.cabinet||oldIndex%3===0||width>1.06;
    // Glides and recessed kick plates provide one grounded silhouette, with
    // open knee space under the elevated instrument banks.
    for(const x of [-shellW/2+.011,shellW/2-.011])block(parent,frame,x,(top+bottom)/2,center,.022,top-bottom,shellD,true);
    block(parent,frame,0,bottom-.009,center,shellW,.018,shellD,true);
    if(base){
      block(parent,graphite,0,Math.max(.07,bottom)*.50,0,shellW*.88,Math.max(.07,bottom)-.018,shellD*.76,true);
      block(parent,bright,0,.023,0,shellW*.86,.027,shellD*.73,true);
    }
    if(dual)block(parent,frame,0,(top+bottom)/2,0,shellW,top-bottom,.033,true);
    else block(parent,frame,0,(top+bottom)/2,-sides[0].sign*(edge-.015),shellW,top-bottom,.022,true);
    for(const {sign,max} of sides){
      const term=sign===1?'':'Rear';
      const z=sign*(edge-depthBox/2);
      let y=bottom+.012;
      for(const [i,height] of levels.entries()){
        // Preserve saved front joint names wherever that kind still exists.
        // Rear names never alias a front instance on the same station.
        const key=term ? 'drawerRear'+(i+1) : (i===0&&!oldCabinet?'workShelf':'drawer'+(i+1));
        drawer(parent,m,id,{key,y,x:0,z,sign,width:shellW-.046,depth:depthBox,height,
          travel:Math.min(max,depthBox*.78),finish,style});
        y+=height+.010;
      }
    }
  }
  function cubbies(parent,x,width,depth){
    // A shallow six-cell pigeonhole bank fits under the top; below it is knee space.
    const back=depth*.09,front=depth*.47,h=.245,cy=.685;
    block(parent,frame,x,cy,back,width,h,.011,true);
    for(const y of [cy-h/2,cy,cy+h/2])block(parent,enamel,x,y,(front+back)/2,width,.012,front-back,true);
    for(const fraction of [-.5,-1/6,1/6,.5])block(parent,enamel,x+width*fraction,cy,(front+back)/2,.012,h,front-back,true);
  }
  function lamp(parent,m,id,lx,lz){
    shape(parent,lampBase,brass,v(lx,.9,lz),unit);
    const swivel=joint(parent,id,'lampTurn','Task lamp swivel · '+(m.stationId??m.id),yAxis,'hinge',-.88,.88,lx,.922,lz);
    rod(swivel,brass,[0,0,0],[0,.111,0],.017);
    const elbow=joint(swivel,id,'lampArm','Lamp arm · '+(m.stationId??m.id),xAxis,'hinge',-.42,.46,0,.106,0);
    for(const x of [-.012,.012])rod(elbow,bright,[x,0,0],[x,.249,.064],.008);
    rod(elbow,brass,[-.028,0,0],[.028,0,0],.025);
    const boom=joint(elbow,id,'lampReach','Lamp reach · '+(m.stationId??m.id),xAxis,'hinge',-.52,.48,0,.249,.064);
    rod(boom,brass,[-.026,0,0],[.026,0,0],.023);
    for(const y of [-.009,.009])rod(boom,bright,[0,y,0],[0,y+.048,.218],.007);
    const head=joint(boom,id,'lampHead','Lamp shade · '+(m.stationId??m.id),xAxis,'hinge',-.63,.63,0,.048,.218);
    rod(head,brass,[-.016,0,0],[.016,0,0],.015);
    rod(head,brass,[0,-.038,0],[0,.004,0],.012);
    shape(head,shade,brass,v(0,-.045,0),unit);
    shape(head,lens,glass,v(0,-.045,0),unit);
    heads.push(head);
  }
  function module(table,m){
    const parent=new Group(), {width}=m;
    parent.rotation.y=m.yaw+(m.front===-1?Math.PI:0);
    const {offset,depth}=tableBayDepth(table,m,parent.rotation.y);
    parent.position.set(m.x+Math.sin(parent.rotation.y)*offset,0,m.z+Math.cos(parent.rotation.y)*offset);
    parent.name=(table.profile?.name??'Bench')+' · '+(m.stationId??m.id);
    parent.userData.tableId=table.id;
    group.add(parent);
    const id='prop-table-'+(m.stationId??m.id);
    const style=table.profile?.style;
    const edge=depth/2-.058,side=Math.max(.08,width/2-.04);
    // Welded rectangular tubing, rear stretcher and levelling glides.
    for(const x of [-side,side]){
      for(const z of [-edge,edge]){
        if(style==='trestle'||style==='pedestal'){
          const rise=style==='trestle'?.13:.04;
          const leanStyle=style==='trestle'?.072:.052;
          const legX=Math.sign(x)*Math.max(.028,Math.abs(x)-leanStyle);
          const footZ=Math.sign(z)*Math.max(.055,Math.abs(z)-.022);
          rod(parent,bright,[legX,.04,footZ],[x,.825,Math.sign(z)*(Math.abs(z)-rise)],style==='trestle'?.019:.021);
        }else block(parent,bright,x,.44,z,style==='rail'?.022:.031,.785,style==='bridge'?.04:.031);
        shape(parent,foot,graphite,v(x,.027,z),v(.024,.026,.024));
      }
      block(parent,bright,x,.159,0,.020,.023,2*edge);
    }
    if(style==='trestle'){
      block(parent,frame,0,.355,0,width-.069,.041,.029);
    }else if(!style||style==='rail'||style==='bridge')block(parent,bright,0,.16,-edge,width-.07,.025,.021);
    for(const z of [-edge,edge])block(parent,frame,0,.831,z,width-.065,.047,.027);
    if(m.supportOnly)return;
    // Tool IDs retain their cabinetry and saved joints if a footprint list is reordered.
    const [category,number]=(m.stationId??'').split('-').map(Number);
    const index=Number.isFinite(number) ? category*13+number : m.index;
    const bankWidth=Math.min(width*.56,.505), bankX=-(width-bankWidth)*.46;
    if(table.profile){
      fittedStorage(parent,table,m,id,width,depth);
    }else if(!m.cabinet && index%10===2){
      cubbies(parent,0,Math.min(width-.098,.70),depth-.035);
    }else if(m.cabinet || index%3===0 || width>1.06){
      cabinet(parent,m,id,bankX,bankWidth,depth-.084);
      if(width-bankWidth>.58){
        drawer(parent,m,id,{key:'workShelf',y:.735,x:bankX+width*.49,width:width-bankWidth-.09,
          depth:Math.min(.66,depth-.083),z:Math.max(0,(depth-.083-.66)/2),height:.065,tray:true});
      }
    }else{
      drawer(parent,m,id,{key:'workShelf',y:.725,x:0,width:Math.min(.82,width-.115),
        depth:Math.min(.66,depth-.088),z:Math.max(0,(depth-.088-.66)/2),height:.08,tray:true});
    }
    if(m.stationId) {
      plaques.push({parent,id:m.stationId,w:Math.min(.142,width*.18),x:side-.085,z:edge+.016});
    }
    if(m.lamp){
      parent.updateWorldMatrix(true,false);
      const local=parent.worldToLocal(v(m.lamp.x,.9,m.lamp.z));
      lamp(parent,m,id,local.x,local.z);
    }
  }
  for(const table of layout.tables){
    const geometry=tableSurface(table.polygon,table.row[5]);
    staticTops.push(geometry);
    const proxy=new Mesh(geometry,proxyMaterial);
    group.add(proxy);occluders.push(proxy);geometries.push(geometry);
    for(const m of table.modules)module(table,m);
  }
  if(staticTops.length){
    const g=mergeGeometries(staticTops),tops=new Mesh(g,steel);
    tops.name='Rolled stainless work surfaces'; tops.castShadow=tops.receiveShadow=true;
    tableRolledSteelOwners.set(group,Object.freeze({mesh:tops,layout}));
    group.add(tops);geometries.push(g);
    authoredFinishMeshes.set(tops,Object.freeze({geometry:g,material:steel}));authoredFinishSources.push(Object.freeze({mesh:tops,material:steel}));
  }
  group.updateMatrixWorld(true);
  // Compact engraved ID plates reuse a single atlas and single draw.
  if(plaques.length && typeof document!=='undefined'){
    const atlas=document.createElement('canvas');atlas.width=1024;atlas.height=2**Math.ceil(Math.log2(Math.ceil(plaques.length/8)*32));
    const ctx=atlas.getContext('2d');
    if(ctx){
      const faces=[];
      plaques.forEach(({parent,id,x,z,w},i)=>{
        const col=i%8,row=Math.floor(i/8),u=col*128,y=row*32;
        ctx.fillStyle='#414943';ctx.fillRect(u,y,128,32);
        ctx.strokeStyle='#b8b6a3';ctx.strokeRect(u+2,y+2,124,28);
        ctx.fillStyle='#e1dccc';ctx.textAlign='center';ctx.font='bold 22px monospace';ctx.fillText(id,u+64,y+23);
        const g=new PlaneGeometry(w,.035),uv=g.attributes.uv;
        for(let j=0;j<uv.count;j++)uv.setXY(j,(u+2+124*uv.getX(j))/atlas.width,1-(y+2+28*(1-uv.getY(j)))/atlas.height);
        g.translate(x,.831,z).applyMatrix4(parent.matrixWorld);
        faces.push(g);
      });
      const map=new CanvasTexture(atlas);map.colorSpace=SRGBColorSpace;map.anisotropy=4;
      const mat=paint('Instrument ID plates',0xffffff,.36,.37,{map});
      const g=mergeGeometries(faces);faces.forEach(f=>f.dispose());
      group.add(new Mesh(g,mat));geometries.push(g);textures.push(map);materials.push(mat);
    }
  }
  for(const batch of batches.values()){
    const mesh=new InstancedMesh(batch.geometry,batch.material,batch.items.length);
    mesh.name=batch.material.name;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    batch.mesh=mesh;
    for(const item of batch.items)mesh.setMatrixAt(item.index,matrix.multiplyMatrices(item.parent.matrixWorld,item.local));
    mesh.computeBoundingSphere();
    // Full travel of any moving component is less than one metre.
    mesh.boundingSphere.radius+=1;
    group.add(mesh);
    authoredFinishMeshes.set(mesh,Object.freeze({geometry:batch.geometry,material:batch.material}));
    authoredFinishSources.push(Object.freeze({mesh,material:batch.material}));
    if(batch.material===steel&&batch.geometry===box)sharedSteelMeshes.push(mesh);
    const attribute=mesh.instanceMatrix;
    const membership=new Map();
    const rowSources=batch.items.map((item,index)=>Object.freeze({item,index,parent:item.parent,local:item.local,
      path:Object.freeze(sourcePath(item.parent,group,membership)?.slice()??[]),localElements:Object.freeze(item.local.elements.slice())}));
    instanceRowsByMesh.set(mesh,{batch,geometry:batch.geometry,material:batch.material,attribute,array:attribute.array,ranges:attribute.updateRanges,
      count:batch.items.length,version:attribute.version,sourceDrift:false,cachedRows:null,cacheRejected:false,rowSources:Object.freeze(rowSources)});
  }
  function observeInstanceRows(scene,mesh){
    try{
      const q=instanceRowsByMesh.get(mesh),membership=new Map();
      if(observationDisposed||!q||q.batch.mesh!==mesh||Object.getPrototypeOf(scene??{})!==Scene.prototype||ownData(scene,'parent')!==null||
         !ownsChild(scene,group,membership)||!ownsChild(group,mesh,membership)||
         ownData(mesh,'geometry')!==q.geometry||ownData(mesh,'material')!==q.material||Object.getPrototypeOf(mesh)!==InstancedMesh.prototype)
        return instanceReply(false,'current-authored-table-batch-unavailable');
      const sm=currentLocal(scene);if(!exactElements(sm?.elements,identityElements))return instanceReply(false,'source-scene-frame-moved');
      const gm=currentLocal(group),mm=currentLocal(mesh);
      if(!exactElements(gm?.elements,identityElements)||!exactElements(mm?.elements,identityElements))return instanceReply(false,'source-table-or-batch-frame-moved');
      if(q.sourceDrift||!instanceOwnerExact(mesh,q)||ownData(q.attribute,'version')!==q.version||!Number.isSafeInteger(q.version)||q.version<0)
        return instanceReply(false,'source-instance-buffer-owner-or-version-changed');
      const cache=new Map(),expected=new Matrix4();let checked=0;
      function currentWorld(node,path){
        const actual=sourcePath(node,group,membership);if(!actual||actual.length!==path.length||actual.some((n,i)=>n!==path[i]))return null;
        if(cache.has(node))return cache.get(node);
        const m=new Matrix4();for(let i=actual.length-1;i>=0;i--){const local=currentLocal(actual[i]);if(!local)return null;m.multiply(local);}
        cache.set(node,m);return m;
      }
      for(const r of q.rowSources){
        const item=q.batch.items[r.index];
        if(item!==r.item||item?.index!==r.index||item.parent!==r.parent||item.local!==r.local||!exactElements(item.local.elements,r.localElements))
          return instanceReply(false,'source-instance-row-identity-changed',{checkedRows:checked});
        const w=currentWorld(r.parent,r.path);if(!w)return instanceReply(false,'source-instance-driver-frame-changed',{checkedRows:checked});
        expected.multiplyMatrices(w,item.local);
        for(let k=0;k<16;k++)if(!finite(expected.elements[k])||!Object.is(Math.fround(expected.elements[k]),q.array[r.index*16+k]))
          return instanceReply(false,'current-instance-row-differs',{checkedRows:checked,mismatchedRow:r.index,mismatchedComponent:k});
        checked++;
      }
      // The normal renderer clears actual update ranges on upload. This
      // observer never clears them, invents a settled version, or calls GL.
      if(!instanceOwnerExact(mesh,q)||ownData(q.attribute,'version')!==q.version)return instanceReply(false,'source-instance-buffer-owner-or-version-changed',{checkedRows:checked});
      if(q.ranges.length!==0)return instanceReply(false,'pending-instance-update-ranges',{checkedRows:checked,rowsMatchCurrentSource:true,sourceVersion:q.version,pendingRanges:q.ranges.length});
      return instanceReply(true,'exact-current-nominal-table-instance-rows',{checkedRows:checked,rowsMatchCurrentSource:true,sourceVersion:q.version,pendingRanges:0});
    }catch{return instanceReply(false,'table-instance-row-observation-unavailable');}
  }
  tableInstanceOwners.set(group,observeInstanceRows);
  // Only a known normal source write invalidates/reopens a rejected row cache.
  // Until real update ranges settle, no new positive receipt is possible.
  function observeCachedRows(scene,mesh){
    const q=instanceRowsByMesh.get(mesh),refuse=reason=>instanceReply(false,reason);
    if(!q||observationDisposed)return refuse('current-authored-table-batch-unavailable');
    try{
      if(!observeOwnedTableNominalMesh(scene,group,mesh)||q.sourceDrift||!instanceOwnerExact(mesh,q)||ownData(q.attribute,'version')!==q.version){q.cacheRejected=true;return refuse('source-instance-cache-owner-or-version-changed');}
      if(ownData(q.ranges,'length')!==0||Reflect.ownKeys(q.ranges).length!==1)return refuse('pending-instance-update-ranges');
      if(q.cacheRejected)return refuse('source-instance-cache-retired');
      const membership=new Map();
      if(!q.cachedRows){
        const full=observeInstanceRows(scene,mesh);if(!full.ok){q.cacheRejected=true;return full;}
        const paths=new Map(),nodes=new Map();
        for(const r of q.rowSources){if(!paths.has(r.parent))paths.set(r.parent,r.path);for(const node of r.path)if(!nodes.has(node)){const data=localData(node);if(!data){q.cacheRejected=true;return refuse('source-instance-cache-local-data-unavailable');}nodes.set(node,data);}}
        const bytes=rawBytes(q.array);if(!bytes){q.cacheRejected=true;return refuse('source-instance-cache-bytes-unavailable');}
        q.cachedRows={paths,nodes,scene:localData(scene),mesh:localData(mesh),version:q.version,bytes:bytes.slice()};
      }
      const c=q.cachedRows;
      if(c.version!==q.version||!exactElements(localData(scene),c.scene)||!exactElements(localData(mesh),c.mesh)||!bytesMatch(q.array,c.bytes)){q.cacheRejected=true;return refuse('source-instance-cache-content-changed');}
      for(const [node,path] of c.paths){const actual=sourcePath(node,group,membership);if(!exactElements(actual,path)){q.cacheRejected=true;return refuse('source-instance-cache-path-changed');}}
      for(const [node,data] of c.nodes)if(!exactElements(localData(node),data)){q.cacheRejected=true;return refuse('source-instance-cache-driver-changed');}
      return instanceReply(true,'exact-current-cached-nominal-table-instance-rows',{checkedRows:q.count,rowsMatchCurrentSource:true,sourceVersion:q.version,pendingRanges:0,cachedSourceOnly:true});
    }catch{q.cacheRejected=true;return refuse('source-instance-cache-unavailable');}
  }
  tableCachedRowOwners.set(group,observeCachedRows);
  const authoredMeshes=new WeakMap(),sourceMembership=new Map(),authoredNodes=[];
  group.traverse(mesh=>{authoredNodes.push(mesh);if(mesh.isMesh)authoredMeshes.set(mesh,Object.freeze({geometry:mesh.geometry,material:mesh.material,
    path:Object.freeze(sourcePath(mesh,group,sourceMembership)?.slice()??[])}));});
  tableMeshOwners.set(group,(scene,mesh)=>{
    try{
      const original=authoredMeshes.get(mesh),membership=new Map();
      if(observationDisposed||!original||Object.getPrototypeOf(scene??{})!==Scene.prototype||ownData(scene,'parent')!==null||
         !ownsChild(scene,group,membership)||ownData(mesh,'geometry')!==original.geometry||ownData(mesh,'material')!==original.material)return false;
      const path=sourcePath(mesh,group,membership);return !!path&&path.length===original.path.length&&path.every((n,i)=>n===original.path[i]);
    }catch{return false;}
  });
  const geometryReceipts=new WeakMap();
  group.traverse(mesh=>{if(mesh.isMesh&&!geometryReceipts.has(mesh.geometry))geometryReceipts.set(mesh.geometry,captureGeometry(mesh.geometry));});
  tableGeometryOwners.set(group,(scene,mesh)=>{
    if(!observeOwnedTableNominalMesh(scene,group,mesh))return null;
    const g=ownData(mesh,'geometry');return currentGeometry(g,geometryReceipts.get(g));
  });
  const sharedSteelSource=Object.freeze(sharedSteelMeshes.slice());
  function observeContactSource(scene,mesh){
    if(!observeOwnedTableNominalMesh(scene,group,mesh)||ownData(mesh,'material')!==steel)return null;
    const rolled=tableRolledSteelOwners.get(group)?.mesh;
    if(mesh===rolled)return Object.freeze({kind:'rolled-steel-source',rows:null,pendingRanges:0,actualUploadVerified:false});
    if(!sharedSteelSource.includes(mesh)||sharedSteelSource.length!==1||ownData(mesh,'geometry')!==box)return null;
    const row=observeInstanceRows(scene,mesh);
    if(!row.rowsMatchCurrentSource||row.checkedRows!==ownData(mesh,'count')||row.actualUploadVerified!==false)return null;
    return Object.freeze({kind:'directional-stainless-source-batch',rows:row.checkedRows,pendingRanges:row.pendingRanges,actualUploadVerified:false});
  }
  tableContactSourceOwners.set(group,Object.freeze({observe:observeContactSource,capture:(scene,rolled)=>{
    if(!observeOwnedTableRolledSteelMesh(scene,group,rolled)||sharedSteelSource.length!==1)return null;
    const entries=[rolled,...sharedSteelSource];return entries.every(mesh=>observeContactSource(scene,mesh)!==null)?Object.freeze(entries):null;
  }}));
  function captureCpuSample(scene){
    try{
      const membership=new Map(),nodes=[],meshes=[];
      if(observationDisposed||Object.getPrototypeOf(scene??{})!==Scene.prototype||ownData(scene,'parent')!==null||!ownsChild(scene,group,membership))return null;
      function visit(node,parentVisible){
        const show=ownData(node,'visible'),local=localData(node),children=ownData(node,'children'),n=ownData(children??{},'length');
        if(typeof show!=='boolean'||!local||!Array.isArray(children)||Object.getPrototypeOf(children)!==Array.prototype||!Number.isSafeInteger(n)||n<0||Reflect.ownKeys(children).length!==n+1)throw Error('unknown-table-node');
        const visible=show&&parentVisible;nodes.push({node,visible,local});
        const seen=new Set();for(let i=0;i<n;i++){const child=ownData(children,String(i));if(!child||seen.has(child)||ownData(child,'parent')!==node)throw Error('unknown-table-child');seen.add(child);visit(child,visible);}
      }
      visit(group,true);
      if(nodes.length!==authoredNodes.length||nodes.some((q,i)=>q.node!==authoredNodes[i]))return null;
      for(const {node:mesh,visible} of nodes){
        if(!authoredMeshes.has(mesh))continue;
        if(!observeOwnedTableNominalMesh(scene,group,mesh))return null;
        const material=ownData(mesh,'material'),materialVisible=ownData(material,'visible');if(typeof materialVisible!=='boolean')return null;
        const shown=visible&&materialVisible;if(!shown)continue;
        const geometryProof=observeOwnedTableNominalGeometry(scene,group,mesh),geometrySource=geometryReceipts.get(ownData(mesh,'geometry')),q=instanceRowsByMesh.get(mesh);let row=null,summary=null;
        const geometryByteLength=geometryProof&&geometrySource?geometrySource.snapshots.reduce((n,a)=>n+a.bytes.length,0):null;
        if(q){
          if(!instanceOwnerExact(mesh,q))return null;
          const ranges=q.ranges,n=ownData(ranges,'length'),rr=[];if(!Number.isSafeInteger(n)||n<0||n>q.count*16||Reflect.ownKeys(ranges).length!==n+1)return null;
          for(let i=0;i<n;i++){const entry=ownData(ranges,String(i));if(Object.getPrototypeOf(entry??{})!==Object.prototype)return null;const start=ownData(entry,'start'),count=ownData(entry,'count');if(!Number.isSafeInteger(start)||start<0||!Number.isSafeInteger(count)||count<1||start+count>q.count*16)return null;rr.push([start,count]);}
          const raw=rawBytes(q.array);if(!raw)return null;
          // Full exact source proof also reports whether actual source rows
          // match while ranges are still pending. No clearing or draw.
          const observed=observeInstanceRows(scene,mesh);
          row={attribute:q.attribute,array:q.array,version:ownData(q.attribute,'version'),bytes:raw.slice(),ranges:rr};
          summary=Object.freeze({rows:q.count,version:row.version,sourceVersion:q.version,byteLength:row.bytes.length,pendingRanges:rr.length,ranges:Object.freeze(rr.map(x=>Object.freeze(x.slice()))),
            rowsMatchCurrentSource:observed.rowsMatchCurrentSource===true,ownerCurrent:!q.sourceDrift&&row.version===q.version,reason:observed.reason,actualUploadVerified:false});
        }
        meshes.push({mesh,material,shown,geometryProof,geometryByteLength,row,summary});
      }
      const result=Object.freeze({kind:'table-nominal-cpu-source-sample',actualUploadVerified:false,renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false,
        authoredNodes:nodes.length,visibleMeshes:Object.freeze(meshes.map(q=>Object.freeze({mesh:q.mesh,material:q.material,geometrySourceExact:q.geometryProof!==null,
          geometryTriangles:q.geometryProof?.triangles??null,geometryPositions:q.geometryProof?.positionCount??null,geometryByteLength:q.geometryByteLength,row:q.summary})))});
      tableCpuSamples.set(result,{scene,root:group,nodes,meshes});return result;
    }catch{return null;}
  }
  tableCpuSampleOwners.set(group,captureCpuSample);
  function observeFinish(mesh,material,previous=null){
    try{
      const q=authoredFinishMeshes.get(mesh);
      if(observationDisposed||!q||q.material!==material||ownData(mesh,'material')!==material||ownData(mesh,'geometry')!==q.geometry||
         !ownsChild(group,mesh))return refuseTableFinish('current-authored-table-source-unavailable');
      const prior=previous===null?null:capturedFinishReceipts.get(previous.receipt);
      if(previous!==null&&(!prior||prior.mesh!==mesh||prior.material!==material||prior.q!==q))return refuseTableFinish('captured-table-source-mismatch');
      const observed=previous===null?observeOwnedNominalFinishHook(finishes,material):
        observeCapturedNominalFinishPredecessor(finishes,material,prior.observed,previous.compile,previous.key);
      if(!observed.ok)return refuseTableFinish(observed.reason);
      const result=Object.freeze({...observed,kind:'palace-table-finish-nominal-hook',authoredTableMesh:true,sourceMembershipOnly:true});
      if(previous===null)capturedFinishReceipts.set(result,Object.freeze({mesh,material,q,observed}));return result;
    }catch{return refuseTableFinish('table-finish-observation-unavailable');}
  }
  function captureFinishSources(){
    if(observationDisposed)return null;
    const entries=[];for(const {mesh,material} of authoredFinishSources){
      const receipt=observeFinish(mesh,material);
      if(receipt.ok)entries.push(Object.freeze({mesh,material,receipt}));
    }
    return Object.freeze(entries);
  }
  tableFinishOwners.set(group,Object.freeze({observe:observeFinish,capture:captureFinishSources,
    captured:(mesh,material,receipt,compile,key)=>observeFinish(mesh,material,{receipt,compile,key})}));
  // Actual articulated lamp heads are the sources of the world-space task field.
  const lampPositions=heads.map((head,i)=>({id:'bench-lamp-'+i,x:0,y:0,z:0,dx:0,dy:-1,dz:0,power:3.4,range:2.8,angle:.93,penumbra:.64}));
  const origin=new Vector3(),direction=new Vector3();
  function updateLights(){
    for(const driver of moving){
      const {object,last,items}=driver;
      object.updateWorldMatrix(false,false);
      if(last.equals(object.matrixWorld))continue;
      last.copy(object.matrixWorld);
      for(const {batch,index,local} of items){
        const q=instanceRowsByMesh.get(batch.mesh);
        // Observationally follow only the exact source-owned version increment.
        // Unknown external version/owner drift cannot be blessed by a later
        // legitimate mechanism update; existing writes are unchanged.
        let known=false;try{known=!!q&&!q.sourceDrift&&instanceOwnerExact(batch.mesh,q)&&ownData(q.attribute,'version')===q.version;}catch{}
        batch.mesh.setMatrixAt(index,matrix.multiplyMatrices(last,local));
        batch.mesh.instanceMatrix.addUpdateRange(index*16,16);
        batch.mesh.instanceMatrix.needsUpdate=true;
        if(q){try{if(known&&instanceOwnerExact(batch.mesh,q)&&ownData(q.attribute,'version')===q.version+1){q.version++;q.cachedRows=null;q.cacheRejected=false;}else q.sourceDrift=true;}catch{q.sourceDrift=true;}}
      }
    }

  }
  function lampSources(){
    for(let i=0;i<heads.length;i++){
      const head=heads[i],source=lampPositions[i];
      head.updateWorldMatrix(true,false);
      origin.set(0,-.099,0).applyMatrix4(head.matrixWorld);
      direction.set(0,-1,0).transformDirection(head.matrixWorld);
      Object.assign(source,{x:origin.x,y:origin.y,z:origin.z,dx:direction.x,dy:direction.y,dz:direction.z});
    }
    return lampPositions;
  }
  function setLampLevel(value){glass.emissiveIntensity=1.9*Math.max(0,Math.min(1,value));}
  function dispose(){
    observationDisposed=true;
    group.removeFromParent();
    finishes.dispose();
    for(const batch of batches.values())batch.mesh.dispose();
    for(const geometry of geometries)geometry.dispose();
    for(const texture of textures)texture.dispose();
    for(const material of materials)material.dispose();
  }
  const result={group,controls,occluders,updateLights,lampSources,setLampLevel,dispose};
  tableRootOwners.set(result,scene=>!observationDisposed&&scene===sourceScene&&sourceOwn(result,'group')===group&&sourceSceneRoot(scene,group)?
    Object.freeze({object:group,source:'fitted-table-source',visible:sourceOwnVisible(group),sourceOwnershipOnly:true}):null);return result;
}
