// LOCAL detached geometric fixture only. This module never admits a live
// station, controls an instrument, writes custody or produces optical data.
// Its nodes are allocated once and initially outside every rendered scene;
// the owning mechanical rig alone may place the prepared local display.
import {assessStereoReceiverFit,V12_VIRTUAL} from './stereo-receiver-fit.mjs';
import {metricLocalPoint,SEATS,advanceInspectionPlan} from './coupon-inspection-handoff.mjs';
import {isDisposableNativeSourceTravelerBridge} from './native-rig.mjs';
import {acceptedRecipeFromInspectionPlan} from './workpiece-inspection-visual.mjs';
import {createAcceptedWorkpieceMaterials,createAcceptedWorkpieceMeshes} from './workpiece-geometry.mjs';
import {stockStereoSourceMethods} from './stereo-receiver-source.mjs';

export const DISPLAY_SCOPE='Hypothetical detached receiver display; source-derived virtual geometry and inferred passive support only. No durable custody, hardware fit, retention, insertion sweep, optical image, material or electrical measurement.';
const MARGIN=2e-9; // source float / scene calculation tolerance only, not a manufacturing tolerance
const need=(p,m)=>{if(!p)throw Error(m);};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const data=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o,k);need(d&&Object.hasOwn(d,'value'),'Unexpected owned visual accessor: '+k);return d.value;};
const childrenAre=(o,c)=>{const a=data(o,'children');return Array.isArray(a)&&data(a,'length')===c.length&&
 Reflect.ownKeys(a).length===c.length+1&&c.every((n,i)=>data(a,String(i))===n);};
const close=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=MARGIN;
const vectorValues=(v,keys)=>keys.map(k=>data(v,k));
const posStamp=o=>vectorValues(data(o,'position'),['x','y','z']);
const qStamp=o=>vectorValues(data(o,'quaternion'),['_x','_y','_z','_w']);
const sStamp=o=>vectorValues(data(o,'scale'),['x','y','z']);
const exact=(a,b)=>a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
function pose(o){
 return {p:posStamp(o),q:qStamp(o),s:sStamp(o),pRef:data(o,'position'),qRef:data(o,'quaternion'),sRef:data(o,'scale'),
  name:data(o,'name'),visible:data(o,'visible'),layers:data(o,'layers'),layer:data(data(o,'layers'),'mask'),
  update:data(o,'matrixAutoUpdate'),worldUpdate:data(o,'matrixWorldAutoUpdate')};
}
function poseSame(o,p){
 return data(o,'position')===p.pRef&&data(o,'quaternion')===p.qRef&&data(o,'scale')===p.sRef&&data(o,'layers')===p.layers&&
  data(o,'name')===p.name&&exact(posStamp(o),p.p)&&exact(qStamp(o),p.q)&&exact(sStamp(o),p.s)&&data(o,'visible')===p.visible&&
  data(data(o,'layers'),'mask')===p.layer&&data(o,'matrixAutoUpdate')===p.update&&data(o,'matrixWorldAutoUpdate')===p.worldUpdate;
}
// Bounded audited stock attributes/materials created by this fixture only.
// Check effective descriptor identity without calling any upload/render hook.
// This is not verification of GPU contents or a patched arbitrary JS realm.
function effectiveDescriptor(o,k){
 for(let q=o;q;q=Object.getPrototypeOf(q)){const d=Object.getOwnPropertyDescriptor(q,k);if(d)return d;}
 return undefined;
}
const effectiveMethod=(o,k)=>{const d=effectiveDescriptor(o,k);return d&&Object.hasOwn(d,'value')&&typeof d.value==='function'?d.value:null;};
function stockMethods(o,proto,keys){
 return keys.map(k=>{
  const fn=effectiveMethod(proto,k);
  need(fn&&!Object.hasOwn(o,k)&&effectiveMethod(o,k)===fn,'Unknown stock visual method: '+k);
  return [k,fn];
 });
}
const methodsSame=(o,rows)=>rows.every(([k,fn])=>!Object.hasOwn(o,k)&&effectiveMethod(o,k)===fn);
function stockAccessor(o,proto,k){
 const d=effectiveDescriptor(proto,k),current=effectiveDescriptor(o,k);
 need(d&&!Object.hasOwn(d,'value')&&!Object.hasOwn(o,k)&&current&&current.get===d.get&&current.set===d.set,'Unknown stock visual accessor: '+k);
 return {k,get:d.get,set:d.set};
}
function accessorSame(o,s){
 if(Object.hasOwn(o,s.k))return false;
 const d=effectiveDescriptor(o,s.k);
 return !!d&&!Object.hasOwn(d,'value')&&d.get===s.get&&d.set===s.set;
}
const attributeKeys=['isBufferAttribute','name','itemSize','count','normalized','usage','gpuType','version'];
const gpuMethods=['onUploadCallback','clearUpdateRanges','addUpdateRange','onUpload','setUsage','getX','getY','getZ','getW'];
const alternativeBufferFields=['isInterleavedBufferAttribute','isInstancedBufferAttribute','isGLBufferAttribute','isFloat16BufferAttribute',
 'isInstancedInterleavedBuffer','meshPerAttribute','data','buffer','elementSize'];
const rawArrayOverrides=['length','byteLength','byteOffset','buffer','BYTES_PER_ELEMENT','constructor','slice','subarray',Symbol.iterator];
const noAlternateBuffer=a=>alternativeBufferFields.every(k=>effectiveDescriptor(a,k)===undefined);
const rawArrayStock=(a,proto)=>ArrayBuffer.isView(a)&&Object.getPrototypeOf(a)===proto&&rawArrayOverrides.every(k=>!Object.hasOwn(a,k));
const emptyStockRanges=r=>Array.isArray(r)&&Object.getPrototypeOf(r)===Array.prototype&&data(r,'length')===0&&Reflect.ownKeys(r).length===1;
function attributeStamp(T,a){
 const arr=data(a,'array'),proto=Object.getPrototypeOf(a),ranges=data(a,'updateRanges');
 const stockClass=[[T.Float32BufferAttribute,Float32Array.prototype],[T.Uint16BufferAttribute,Uint16Array.prototype],[T.Uint32BufferAttribute,Uint32Array.prototype],
  [T.BufferAttribute,Float32Array.prototype],[T.BufferAttribute,Uint16Array.prototype],[T.BufferAttribute,Uint32Array.prototype]]
  .find(([C,arrayProto])=>C&&proto===C.prototype&&Object.getPrototypeOf(arr)===arrayProto);
 need(stockClass&&rawArrayStock(arr,stockClass[1])&&noAlternateBuffer(a)&&emptyStockRanges(ranges)&&data(a,'isBufferAttribute')===true,
  'Owned display requires stock static numeric GPU attributes.');
 return {a,proto,arr,arrayProto:stockClass[1],copy:arr.slice(),byteLength:arr.byteLength,byteOffset:arr.byteOffset,buffer:arr.buffer,
  ranges,meta:attributeKeys.map(k=>data(a,k)),methods:stockMethods(a,T.BufferAttribute.prototype,gpuMethods),
  update:stockAccessor(a,T.BufferAttribute.prototype,'needsUpdate')};
}
function attributeSame(a,s){
 if(a!==s.a||Object.getPrototypeOf(a)!==s.proto||data(a,'array')!==s.arr||!rawArrayStock(s.arr,s.arrayProto)||
  s.arr.byteLength!==s.byteLength||s.arr.byteOffset!==s.byteOffset||s.arr.buffer!==s.buffer||
  !noAlternateBuffer(a)||data(a,'updateRanges')!==s.ranges||!emptyStockRanges(s.ranges)||
  !methodsSame(a,s.methods)||!accessorSame(a,s.update)||!exact(attributeKeys.map(k=>data(a,k)),s.meta)||
  s.arr.length!==s.copy.length)return false;
 for(let i=0;i<s.copy.length;i++)if(!Object.is(s.arr[i],s.copy[i]))return false;
 return true;
}
const boundsStamp=b=>[...b.min.toArray(),...b.max.toArray()];
function geometryStamp(T,g){
 g.computeBoundingBox();g.computeBoundingSphere();
 const attrs=data(g,'attributes'),groups=data(g,'groups'),range=data(g,'drawRange');
 return {g,attrs,fields:Object.keys(attrs).map(k=>[k,attributeStamp(T,data(attrs,k))]),index:attributeStamp(T,data(g,'index')),
  groups,groupFields:groups.map(x=>[x,data(x,'start'),data(x,'count'),data(x,'materialIndex')]),range,
  rangeFields:[data(range,'start'),data(range,'count')],indirect:data(g,'indirect'),indirectOffset:data(g,'indirectOffset'),
  morphRelative:data(g,'morphTargetsRelative'),box:g.boundingBox,boxFields:boundsStamp(g.boundingBox),
  sphere:g.boundingSphere,sphereFields:[...g.boundingSphere.center.toArray(),g.boundingSphere.radius]};
}
function geometrySame(g,s){
 const attrs=data(g,'attributes'),groups=data(g,'groups'),range=data(g,'drawRange');
 return g===s.g&&attrs===s.attrs&&Object.keys(attrs).length===s.fields.length&&s.fields.every(([k,a])=>attributeSame(data(attrs,k),a))&&
  attributeSame(data(g,'index'),s.index)&&groups===s.groups&&groups.length===s.groupFields.length&&groups.every((x,i)=>exact([x,data(x,'start'),data(x,'count'),data(x,'materialIndex')],s.groupFields[i]))&&
  range===s.range&&exact([data(range,'start'),data(range,'count')],s.rangeFields)&&Object.keys(data(g,'morphAttributes')).length===0&&
  data(g,'indirect')===s.indirect&&data(g,'indirectOffset')===s.indirectOffset&&data(g,'morphTargetsRelative')===s.morphRelative&&
  data(g,'boundingBox')===s.box&&exact(boundsStamp(s.box),s.boxFields)&&
  data(g,'boundingSphere')===s.sphere&&exact([...s.sphere.center.toArray(),s.sphere.radius],s.sphereFields);
}
// Exact current stock MeshStandardMaterial state. All source fixture maps
// are deliberately absent; a newly supplied map/texture is foreign, not a
// revised accepted workpiece appearance. Never sample or dispose that map.
const mapKeys=['map','lightMap','aoMap','emissiveMap','bumpMap','normalMap','displacementMap','roughnessMap','metalnessMap','alphaMap','envMap'];
const noForeignMaps=m=>mapKeys.every(k=>data(m,k)===null);
const materialKeys=['isMaterial','isMeshStandardMaterial','type','visible','side','transparent','opacity','vertexColors','wireframe',
 'wireframeLinewidth','wireframeLinecap','wireframeLinejoin','flatShading','fog','depthWrite','depthTest','depthFunc','colorWrite','_alphaTest','alphaHash',
 'shadowSide','precision','blending','blendSrc','blendDst','blendEquation','blendSrcAlpha','blendDstAlpha','blendEquationAlpha','blendAlpha',
 'stencilWrite','stencilWriteMask','stencilFunc','stencilRef','stencilFuncMask','stencilFail','stencilZFail','stencilZPass',
 'polygonOffset','polygonOffsetFactor','polygonOffsetUnits','dithering','alphaToCoverage','premultipliedAlpha','forceSinglePass','allowOverride','toneMapped',
 'clippingPlanes','clipIntersection','clipShadows','metalness','roughness','emissiveIntensity','lightMapIntensity','aoMapIntensity','bumpScale',
 'normalMapType','displacementScale','displacementBias','envMapIntensity','version'];
const materialVectors=[['color',['r','g','b']],['emissive',['r','g','b']],['blendColor',['r','g','b']],['normalScale',['x','y']],
 ['envMapRotation',['_x','_y','_z','_order']]];
const materialHooks=['onBeforeCompile','customProgramCacheKey','onBeforeRender'];
const alternateMaterialFlags=['isMeshPhysicalMaterial','isShaderMaterial','isRawShaderMaterial','isNodeMaterial'];
const noAlternateMaterial=m=>alternateMaterialFlags.every(k=>effectiveDescriptor(m,k)===undefined);
function materialStamp(T,m){
 need(Object.getPrototypeOf(m)===T.MeshStandardMaterial.prototype&&noForeignMaps(m)&&noAlternateMaterial(m)&&
  data(m,'isMeshStandardMaterial')===true&&data(m,'clippingPlanes')===null,'Use exact owned texture-free stock appearance.');
 return {m,proto:T.MeshStandardMaterial.prototype,values:materialKeys.map(k=>data(m,k)),
  vectors:materialVectors.map(([k,fields])=>{const value=data(m,k);return {k,fields,value,values:vectorValues(value,fields)};}),
  methods:stockMethods(m,T.Material.prototype,materialHooks),alpha:stockAccessor(m,T.Material.prototype,'alphaTest'),
  update:stockAccessor(m,T.Material.prototype,'needsUpdate'),
  defines:data(m,'defines'),defineFields:Reflect.ownKeys(data(m,'defines')).map(k=>[k,data(m.defines,k)])};
}
function materialSame(m,s){
 return m===s.m&&Object.getPrototypeOf(m)===s.proto&&noForeignMaps(m)&&noAlternateMaterial(m)&&exact(materialKeys.map(k=>data(m,k)),s.values)&&
  s.vectors.every(({k,fields,value,values})=>data(m,k)===value&&exact(vectorValues(value,fields),values))&&
  data(m,'defines')===s.defines&&Reflect.ownKeys(s.defines).length===s.defineFields.length&&s.defineFields.every(([k,v])=>data(s.defines,k)===v)&&
  methodsSame(m,s.methods)&&accessorSame(m,s.alpha)&&accessorSame(m,s.update);
}

export function fitLocalDisplay(proof,plan,state,purpose){
 // The rig supplies its own verified proof and settled state. Public use of
 // this pure function still returns only a nominal detached fit, not authority.
 need(state.reticle==='parked'&&state.focusMm>=V12_VIRTUAL.serviceFocusMinMm&&state.stageXmm===0&&state.stageYmm===0,'Requires actual settled service pose with original reticle parked at XY origin.');
 const fit=assessStereoReceiverFit(proof,plan,{purpose,support:'passive-tray',reticleParked:true,
  focusMm:state.focusMm,stageXmm:state.stageXmm,stageYmm:state.stageYmm});
 need(fit.eligible&&fit.code==='NOMINAL_ENVELOPE_ONLY','Unverified or incompatible hypothetical receiver fit.');
 const v=acceptedRecipeFromInspectionPlan(plan);
 need(v.workpiece.sampleId===fit.workpiece.sampleId&&v.workpiece.revision===1&&v.recipe.bonds.length===1&&
  v.sourceRawSha256===fit.workpiece.sourceRawSha256&&v.geometrySha256===fit.workpiece.geometrySha256&&
  v.custody.sequence===fit.ownership.sequence&&v.custody.owner===fit.ownership.owner&&v.custody.seat===fit.ownership.seat,
  'Exact original accepted plan and nominal fit disagree.');
 return {fit,v};
}
export function nextLocalDisplayPlan(previous,next,action){
 // Both private trusted plans, exact original raw and geometry, exact one
 // hypothetical event and prefix. No live freshness/storage claim.
 try{
  metricLocalPoint(previous,[250,0,0]);metricLocalPoint(next,[250,0,0]);
  const terminal={seat:[SEATS.tray,SEATS.stage],unseat:[SEATS.stage,SEATS.tray]}[action];
  return !!terminal&&previous.seat===terminal[0]&&next.seat===terminal[1]&&
   previous.sourceRaw===next.sourceRaw&&previous.sourceRawSha256===next.sourceRawSha256&&previous.geometrySha256===next.geometrySha256&&
   previous.source.sampleId===next.source.sampleId&&previous.source.revision===next.source.revision&&
   next.sequence===previous.sequence+1&&next.events.length===previous.events.length+1&&
   previous.events.every((e,i)=>same(e,next.events[i]))&&next.events.at(-1).action===action&&next.events.at(-1).hypothetical===true;
 }catch{return false;}
}

// Creates one detached body and one inferred support slab. It does not
// attach or mutate any receiver/source/root; exact slot admission is private
// to the owning mechanical rig. No second root or separate accepted device.
export function createDetachedStereoDisplay(T,proof,plan,state){
 const {fit,v}=fitLocalDisplay(proof,plan,state,'seat');
 need(plan.events.at(-1)?.action==='dispatch','Only the first trusted dispatch plan prepares this local body.');
 const datum=proof.datum,plateY=datum.plate.topYMm/1000,
  pad=fit.virtualPose.proposedMetricLocalTransform.translationM,top=fit.tray.supportPlaneYMm/1000,
  [w,d]=fit.tray.outerPlanSizeMm.map(x=>x/1000),height=fit.tray.supportHeightAbovePlateMm/1000;
 need(close(top,plateY+height)&&close(pad[0],datum.gridDatumMm[0]/1000)&&close(pad[2],datum.gridDatumMm[2]/1000)&&
  fit.virtualPose.proposedMetricLocalTransform.proposedYawDeg===0&&fit.virtualPose.proposedMetricLocalTransform.bonderHolderYawNotApplied===true,
  'Exact source datum or orientation changed.');
 const tray=new T.Group(),body=new T.Group(),transfer=new T.Group();
 tray.name='12-01 · inferred passive tray (hypothetical geometry only)';
 body.name='08-02 · same accepted teaching coupon (detached geometry)';
 transfer.name='Detached hypothetical transfer (not in scene)';
 tray.position.set(pad[0],plateY,pad[2]);
 const ownedMaterials=[],ownedMeshes=[],ownedGeometries=[];
 let support=null,meshes=[],disposed=false;
 const attemptAll=(list,fn,errors)=>{for(const item of list)try{fn(item);}catch(e){errors.push(e);}};
 function cleanup(cause=null){
  const errors=cause?[cause]:[];
  if(!disposed){
   disposed=true;
   // Remove our nodes only; never dispose donor/other scene resources.
   attemptAll([body,tray],n=>n.removeFromParent(),errors);
   attemptAll(ownedMeshes,n=>n.removeFromParent(),errors);
   attemptAll(ownedGeometries,g=>g.dispose(),errors);
   attemptAll(ownedMaterials,m=>m.dispose(),errors);
  }
  if(errors.length)throw new AggregateError(errors,'Local detached display cleanup failed.',cause?{cause}:undefined);
 }
 try{
  const materials=createAcceptedWorkpieceMaterials(T);ownedMaterials.push(...Object.values(materials));
  meshes=createAcceptedWorkpieceMeshes(T,v.recipe,materials);ownedMeshes.push(...meshes);ownedGeometries.push(...meshes.map(n=>n.geometry));
  const supportMat=new T.MeshStandardMaterial({color:0x9d9183,roughness:.8});ownedMaterials.push(supportMat);
  const supportGeom=new T.BoxGeometry(w,height,d);ownedGeometries.push(supportGeom);
  support=new T.Mesh(supportGeom,supportMat);ownedMeshes.push(support);
  support.name='Inferred support slab · material / retention unknown';support.position.y=height/2;
  support.castShadow=true;support.receiveShadow=true;tray.add(support);
  body.add(...meshes);transfer.add(body); // the one body starts detached from everything visible
  const stamps=[...ownedMeshes].map(n=>({n,pose:pose(n),name:n.name,geometry:geometryStamp(T,n.geometry),material:materialStamp(T,n.material),
   castShadow:n.castShadow,receiveShadow:n.receiveShadow}));
  const trayPose=pose(tray),bodyPose=pose(body),transferPose=pose(transfer),
   attachedBodyPose={...bodyPose,p:[0,pad[1]-plateY,0]},
   supportBox=support.geometry.boundingBox.clone().translate(support.position).translate(tray.position),
   bodyBox=new T.Box3();
  for(const n of meshes){n.updateMatrix();bodyBox.union(n.geometry.boundingBox.clone().applyMatrix4(n.matrix));}
  bodyBox.translate(new T.Vector3(...pad));
  need(close(supportBox.min.y,plateY)&&close(supportBox.max.y,top)&&close(bodyBox.min.y,top)&&
   bodyBox.min.x>=supportBox.min.x-MARGIN&&bodyBox.max.x<=supportBox.max.x+MARGIN&&bodyBox.min.z>=supportBox.min.z-MARGIN&&bodyBox.max.z<=supportBox.max.z+MARGIN&&
   close(bodyBox.max.y,fit.tray.nominalMaximumAssemblyHeightAbovePlateMm/1000+plateY),
   'Detached mesh bounds differ from the nominal source tray support and accepted coupon.');
  const combined=supportBox.clone().union(bodyBox);
  function intact(root=null){
   try{
    const attached=root!==null;
    return !disposed&&data(transfer,'parent')===null&&data(tray,'parent')===root&&
     data(body,'parent')===(attached?tray:transfer)&&childrenAre(transfer,attached?[]:[body])&&childrenAre(tray,attached?[support,body]:[support])&&childrenAre(body,meshes)&&
     poseSame(tray,trayPose)&&poseSame(body,attached?attachedBodyPose:bodyPose)&&poseSame(transfer,transferPose)&&
     stamps.every(s=>childrenAre(s.n,[])&&data(s.n,'parent')===(s.n===support?tray:body)&&poseSame(s.n,s.pose)&&s.n.name===s.name&&
      geometrySame(data(s.n,'geometry'),s.geometry)&&materialSame(data(s.n,'material'),s.material)&&
      data(s.n,'castShadow')===s.castShadow&&data(s.n,'receiveShadow')===s.receiveShadow)&&
     [tray,body,transfer,...ownedMeshes].every(n=>stockStereoSourceMethods(T,n));
   }catch{return false;}
  }
  need(intact(),'Fresh detached display failed exact local source geometry check.');
  const manifest=Object.freeze({scope:DISPLAY_SCOPE,stationId:'12-01',sourceStationId:'08-02',sampleId:v.workpiece.sampleId,
   sourceRevision:v.workpiece.revision,sourceRawSha256:v.sourceRawSha256,geometrySha256:v.geometrySha256,sourceModelSha256:v.workpiece.modelSha256,
   bodyUuid:body.uuid,trayUuid:tray.uuid,transferParentUuid:transfer.uuid,bodyMeshes:meshes.length,
   units:'m',padDatumReceiverLocalM:Object.freeze([...pad]),supportOuterPlanSizeMm:fit.tray.outerPlanSizeMm,supportPlaneYMm:fit.tray.supportPlaneYMm,
   supportHeightAbovePlateMm:fit.tray.supportHeightAbovePlateMm,bodyBoundsLocalM:Object.freeze(boundsStamp(bodyBox)),
   supportBoundsLocalM:Object.freeze(boundsStamp(supportBox)),proposedYawDeg:0,inferredSupport:true,actualMaterial:v.workpiece.actualMaterial,actualDefects:v.workpiece.actualDefects,
   actualRetentionVerified:false,actualStageFitVerified:false,actualInsertionSweepVerified:false,globalLiveOccupancyVerified:false,
   connectivity:v.workpiece.connectivity,measuredContinuity:null,opticalImage:null,calibration:null,operationQualified:false,inputAuthority:false,storageWrites:0});
  // Return only local detached tools; private rig owns every actual attach.
  return Object.freeze({fit,manifest,body,tray,transfer,support,combined,intact,cleanup});
 }catch(e){cleanup(e);}
}


// Source-owned local receiver adoption. Unlike the original independent
// hypothetical display above, this fixture NEVER constructs a workpiece
// mesh/material/geometry/body. The actual Node-only source bridge owns
// those exact original handles. Only the inferred support slab is new.
export const SAME_BODY_SCOPE='Actual local source/receiver same-body fixture with one prior private Remove coupon write; inferred static support only. No production custody, input, insertion sweep, retention, optics, electrical measurement or hardware fit.';
function nominalFitMove(p,action){
 // This wholly internal modeled plan selects existing Phase C GEOMETRY,
 // not a source or receiver operation/lease/commit token.
 const q=advanceInspectionPlan(p,{action,sampleId:p.source.sampleId,revision:p.source.revision,sourceRawSha256:p.sourceRawSha256,
  expectedRaw:p.sourceRaw,expectedSequence:p.sequence,expectedOwner:p.owner,modeledCommit:{leaseHeld:true,rawStillCurrent:true,storageAvailable:true}});
 need(q.ok===true,'Nominal source geometry plan failed.');return q.state;
}
export function createSameBodyStereoDisplay(T,proof,bridge,state,root){
 need(isDisposableNativeSourceTravelerBridge(bridge)&&bridge.intact(false),'Require genuine current private source fixture bridge.');
 const receipt=bridge.receipt,home=bridge.plan,visual=bridge.visual;
 need(receipt.fixtureOnly===true&&receipt.exactFixtureReadback===true&&receipt.actualFixtureWrites===1&&receipt.eventIndex===58&&
  receipt.sourceRevision===1&&receipt.programBankRevision===1&&receipt.sourceMounted===false&&receipt.actualInputVerified===false&&
  receipt.sourceRawSha256===home.sourceRawSha256&&receipt.geometrySha256===home.geometrySha256&&receipt.sourceModelSha256===home.source.modelSha256&&
  home.sourceRawSha256==='4e23cc71d52cfc2d52bf7669cfa790cfeff980a1fdae48ec5d084c380188de50'&&home.source.activeRun.setup.mounted===false&&home.seat===SEATS.home&&
  visual.meshes.length===7&&visual.body.parent===visual.transfer&&visual.transfer.parent===null,'Exact actual source removal/receipt/body differs.');
 const trayPlan=nominalFitMove(home,'dispatch'),seatPlan=nominalFitMove(trayPlan,'seat'),backPlan=nominalFitMove(seatPlan,'unseat');
 const {fit,v}=fitLocalDisplay(proof,trayPlan,state,'seat'),seatFit=fitLocalDisplay(proof,seatPlan,state,'inspect');
 need(same(fit.virtualPose.proposedMetricLocalTransform,seatFit.fit.virtualPose.proposedMetricLocalTransform)&&same(fit.tray,seatFit.fit.tray),'Existing nominal source fit differs between detached/seat geometry.');
 const datum=proof.datum,plateY=datum.plate.topYMm/1000,pad=fit.virtualPose.proposedMetricLocalTransform.translationM,top=fit.tray.supportPlaneYMm/1000,
  [w,d]=fit.tray.outerPlanSizeMm.map(x=>x/1000),height=fit.tray.supportHeightAbovePlateMm/1000;
 need(close(top,plateY+height)&&close(pad[0],datum.gridDatumMm[0]/1000)&&close(pad[2],datum.gridDatumMm[2]/1000)&&
  fit.virtualPose.proposedMetricLocalTransform.proposedYawDeg===0&&fit.virtualPose.proposedMetricLocalTransform.bonderHolderYawNotApplied===true,'Exact source datum differs.');
 const body=visual.body,tray=new T.Group();tray.name='12-01 · inferred passive tray (same-source local fixture)';
 tray.position.set(pad[0],plateY,pad[2]);
 let supportMat=null,supportGeom=null,support=null,disposed=false,attached=false;
 function cleanup(){
  if(disposed)return;disposed=true;const errors=[],attempt=fn=>{try{fn();}catch(e){errors.push(e);}};
  // Receiver owns ONLY this tray/support, never the body allocations.
  let wasCurrent=false;
  if(attached)attempt(()=>{wasCurrent=bridge.intact(true);});
  attempt(()=>{if(tray.parent===root)root.remove(tray);else if(tray.parent!==null)tray.removeFromParent();});
  if(wasCurrent)attempt(()=>{if(!bridge.detach())throw Error('Exact source borrower could not detach; retire its own visual.');});
  attempt(()=>bridge.release());
  if(support)attempt(()=>support.removeFromParent());
  if(supportGeom)attempt(()=>supportGeom.dispose());
  if(supportMat)attempt(()=>supportMat.dispose());
  if(errors.length)throw new AggregateError(errors,'Same-body receiver support/borrow cleanup failed.');
 }
 try{
  supportMat=new T.MeshStandardMaterial({color:0x9d9183,roughness:.8});
  supportGeom=new T.BoxGeometry(w,height,d);support=new T.Mesh(supportGeom,supportMat);
  support.name='Inferred support slab · material / retention unknown';support.position.y=height/2;support.castShadow=true;support.receiveShadow=true;tray.add(support);
  const trayPose=pose(tray),supportPose=pose(support),supportStamp=geometryStamp(T,supportGeom),matStamp=materialStamp(T,supportMat);
  const supportBox=supportGeom.boundingBox.clone().translate(support.position).translate(tray.position),bodyBox=new T.Box3();
  // Actual same source indexed geometry and local child metric transforms,
  // not a second generated recipe/mesh or a mutation of source caches.
  const point=new T.Vector3(),matrix=new T.Matrix4();
  need(bridge.intact(false),'Original detached source body changed.');
  for(const n of visual.meshes){
   matrix.compose(n.position,n.quaternion,n.scale);const attr=n.geometry.attributes.position;
   for(let i=0;i<attr.count;i++)bodyBox.expandByPoint(point.fromBufferAttribute(attr,i).applyMatrix4(matrix));
  }
  bodyBox.translate(new T.Vector3(...pad));
  need(close(supportBox.min.y,plateY)&&close(supportBox.max.y,top)&&close(bodyBox.min.y,top)&&
   bodyBox.min.x>=supportBox.min.x-MARGIN&&bodyBox.max.x<=supportBox.max.x+MARGIN&&bodyBox.min.z>=supportBox.min.z-MARGIN&&bodyBox.max.z<=supportBox.max.z+MARGIN&&
   close(bodyBox.max.y,fit.tray.nominalMaximumAssemblyHeightAbovePlateMm/1000+plateY),'Original accepted body differs from nominal support geometry.');
  const combined=supportBox.clone().union(bodyBox);
  function intact(expectedRoot=null){
   try{return !disposed&&data(tray,'parent')===expectedRoot&&attached===(expectedRoot!==null)&&
    childrenAre(tray,attached?[support,body]:[support])&&data(support,'parent')===tray&&childrenAre(support,[])&&
    poseSame(tray,trayPose)&&poseSame(support,supportPose)&&stockStereoSourceMethods(T,tray)&&stockStereoSourceMethods(T,support)&&
    geometrySame(data(support,'geometry'),supportStamp)&&materialSame(data(support,'material'),matStamp)&&
    data(support,'castShadow')===true&&data(support,'receiveShadow')===true&&bridge.intact(attached);
   }catch{return false;}
  }
  function attach(){
   need(intact(),'Exact detached source/receiver support changed.');
   need(bridge.attach(tray,root,pad[1]-plateY),'Source fixture body borrow attachment refused.');
   root.add(tray);attached=true;need(bridge.confirm()&&intact(root),'Exact same-body receiver attachment changed.');
  }
  function detach(){
   need(intact(root),'Exact same-body receiver fixture changed.');
   root.remove(tray);need(bridge.detach(),'Same source body detachment refused.');attached=false;
   need(intact(),'Same exact source body did not return to detached transfer.');
  }
  const manifest=Object.freeze({scope:SAME_BODY_SCOPE,stationId:'12-01',sourceStationId:'08-02',sampleId:receipt.sampleId,
   sourceRevision:receipt.sourceRevision,sourceRawSha256:receipt.sourceRawSha256,geometrySha256:receipt.geometrySha256,sourceModelSha256:receipt.sourceModelSha256,
   sourceFixtureReceipt:receipt,bodyUuid:body.uuid,trayUuid:tray.uuid,transferParentUuid:visual.transfer.uuid,bodyMeshes:visual.meshes.length,
   newSpecimenMeshes:0,newSpecimenGeometries:0,newSpecimenMaterials:0,newSupportMeshes:1,
   units:'m',padDatumReceiverLocalM:Object.freeze([...pad]),supportOuterPlanSizeMm:fit.tray.outerPlanSizeMm,supportPlaneYMm:fit.tray.supportPlaneYMm,
   supportHeightAbovePlateMm:fit.tray.supportHeightAbovePlateMm,bodyBoundsLocalM:Object.freeze(boundsStamp(bodyBox)),supportBoundsLocalM:Object.freeze(boundsStamp(supportBox)),
   proposedYawDeg:0,inferredSupport:true,actualMaterial:v.workpiece.actualMaterial,actualDefects:v.workpiece.actualDefects,
   actualRetentionVerified:false,actualStageFitVerified:false,actualInsertionSweepVerified:false,globalLiveOccupancyVerified:false,
   connectivity:v.workpiece.connectivity,measuredContinuity:null,opticalImage:null,calibration:null,operationQualified:false,inputAuthority:false,storageWrites:0});
  need(intact(),'Exact detached same body support observation failed.');
  return Object.freeze({fit,manifest,body,tray,transfer:visual.transfer,support,combined,intact,attach,detach,cleanup,trayPlan,seatPlan,backPlan});
 }catch(error){try{cleanup();}catch(cleanupError){throw new AggregateError([error,cleanupError],'Same-body support preparation failed.',{cause:error});}throw error;}
}
