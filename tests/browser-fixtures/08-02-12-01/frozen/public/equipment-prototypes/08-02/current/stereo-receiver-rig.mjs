// LOCAL host-injected mechanical rig for the exact existing 12-01 donor.
// No renderer, iframe, live scene/custody authority, storage, optical
// acquisition, measurement, calibration, hardware qualification or live input.
// Optional detached static display is strictly local and hypothetical.
// Jt/Nd/dx/fx from the digest-verified revised exhibit define virtual motion;
// reticle parking is explicitly an inferred geometric demonstration.
import {claimVerifiedStereoDonor,stockStereoSourceMethods} from './stereo-receiver-source.mjs';
import {V12_VIRTUAL} from './stereo-receiver-fit.mjs';
import {createDetachedStereoDisplay,createSameBodyStereoDisplay,fitLocalDisplay,nextLocalDisplayPlan} from './stereo-receiver-display.mjs';
import {reserveDisposableNativeSourceTraveler,observeDisposableNativeCarrierScope,readDisposableNativeCarrierSourcePlan} from './native-rig.mjs';
import {advanceInspectionPlan} from './coupon-inspection-handoff.mjs';

// Private actual V12 local fixture scope. Only this constructor's real
// owner closure mints/binds an object; no public generic scope factory.
// The source bridge can observe exact receiver phases, not mutate them.
const receiverSourceScopes=new WeakMap(),carrierReceiverOwners=new WeakMap();
// A private fixture-only owner reservation. Neither ordinary rig callers
// nor browser clients can manufacture the native source scope.
export function openDisposableStereoCarrierScope(rig,owner,sourceScope,proof){
 if(typeof globalThis.window!=='undefined'||globalThis.process?.release?.name!=='node'||!globalThis.process?.env?.NODE_TEST_CONTEXT)return null;
 return carrierReceiverOwners.get(rig)?.(owner,sourceScope,proof)??null;
}
export function observeDisposableStereoSourceScope(scope,action,tray,root,y){
 try{return receiverSourceScopes.get(scope)?.(action,tray,root,y)===true;}catch{return false;}
}
const SCOPE='Source-derived virtual mechanics and inferred reticle handling only; no real instrument, optical image, calibration, physical retention, or operation qualification.';
const PARK_X_M=-.040,LIFT_M=.002,GEOMETRIC_PARK_SPEED_M_S=.020;
const TOL=1e-9,poseTol=1e-8;
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const check=(x,m)=>{if(!x)throw Error(m);};
const actionNames=Object.freeze(['coarse.up','coarse.down','fine.up','fine.down','zoom.next','zoom.prev',
 'iris','light','ipd','stage.right','stage.left','stage.away','stage.near','stage.origin','stage.marker']);
const freezeResult=(ok,reason,fields={})=>Object.freeze({ok,reason,scope:SCOPE,operationQualified:false,inputAuthority:false,storageWrites:0,...fields});
function dense(a,n){
 if(!Array.isArray(a)||Object.getPrototypeOf(a)!==Array.prototype||Reflect.ownKeys(a).length!==n+1)return null;
 const out=[];for(let i=0;i<n;i++){const d=Object.getOwnPropertyDescriptor(a,String(i));if(!d?.enumerable||!Object.hasOwn(d,'value')||!finite(d.value))return null;out.push(d.value);}return out;
}
function sameValues(a,b,tol=0){return a.length===b.length&&a.every((v,i)=>Number.isFinite(v)&&Math.abs(v-b[i])<=tol);}
function matrixEqual(a,b){return sameValues(a.elements,b.elements,TOL);}
function capture(o){return {position:o.position.clone(),quaternion:o.quaternion.clone(),rotation:o.rotation.clone(),scale:o.scale.clone(),
 visible:o.visible,layer:o.layers.mask,parent:o.parent,children:o.children.slice(),matrixAutoUpdate:o.matrixAutoUpdate,matrixWorldAutoUpdate:o.matrixWorldAutoUpdate};}
function samePose(o,p){return o.parent===p.parent&&o.children.length===p.children.length&&o.children.every((c,i)=>c===p.children[i])&&
 o.visible===p.visible&&o.layers.mask===p.layer&&o.matrixAutoUpdate===p.matrixAutoUpdate&&o.matrixWorldAutoUpdate===p.matrixWorldAutoUpdate&&
 o.position.equals(p.position)&&o.quaternion.equals(p.quaternion)&&o.scale.equals(p.scale);}
function setPose(o,p){o.position.copy(p.position);o.quaternion.copy(p.quaternion);o.scale.copy(p.scale);o.visible=p.visible;}
function rigidMatrix(T,m){
 const e=m.elements,axes=[0,4,8].map(i=>new T.Vector3().fromArray(e,i));
 return e.every(finite)&&Math.abs(e[3])<TOL&&Math.abs(e[7])<TOL&&Math.abs(e[11])<TOL&&Math.abs(e[15]-1)<TOL&&
  Math.abs(m.determinant()-1)<poseTol&&axes.every((a,i)=>Math.abs(a.lengthSq()-1)<poseTol&&axes.every((b,j)=>i===j||Math.abs(a.dot(b))<poseTol));
}
function states(){return {focusMm:3,zoom:.8,stageXmm:0,stageYmm:0,ipdMm:63,aperture:'open',light:'bright',reticle:'mounted',revision:0};}
const materialFields=['visible','transparent','opacity','side','wireframe','depthWrite','depthTest','alphaTest','alphaHash','alphaMap','displacementMap','onBeforeCompile','onBeforeRender'];
const materialValues=m=>[...materialFields.map(k=>m[k]),...m.color.toArray(),...m.emissive.toArray(),m.emissiveIntensity,m.roughness,m.metalness];
const attributeMeta=a=>[a.itemSize,a.count,a.normalized,a.usage,a.gpuType,a.version];
function snapshotGeometry(g){
 const attrs=Object.entries(g.attributes).map(([name,a])=>({name,a,array:a.array,values:a.array.slice(),meta:attributeMeta(a)}));
 const index=g.index;
 return {g,attrs,index,indexArray:index.array,indexValues:index.array.slice(),indexMeta:attributeMeta(index),
  bounds:g.boundingBox,boxMin:g.boundingBox.min.clone(),boxMax:g.boundingBox.max.clone(),
  sphere:g.boundingSphere,sphereCenter:g.boundingSphere.center.clone(),sphereRadius:g.boundingSphere.radius,
  drawStart:g.drawRange.start,drawCount:g.drawRange.count};
}
function geometryUnchanged(s){
 const g=s.g;
 if(g.index!==s.index||g.index.array!==s.indexArray||attributeMeta(g.index).some((v,i)=>v!==s.indexMeta[i])||
  g.index.array.length!==s.indexValues.length||g.index.array.some((v,i)=>!Object.is(v,s.indexValues[i]))||
  Object.keys(g.attributes).length!==s.attrs.length||g.groups.length||Object.keys(g.morphAttributes).length||
  g.drawRange.start!==s.drawStart||g.drawRange.count!==s.drawCount||
  g.boundingBox!==s.bounds||!g.boundingBox.min.equals(s.boxMin)||!g.boundingBox.max.equals(s.boxMax)||
  g.boundingSphere!==s.sphere||!g.boundingSphere.center.equals(s.sphereCenter)||g.boundingSphere.radius!==s.sphereRadius)return false;
 return s.attrs.every(({name,a,array,values,meta})=>g.attributes[name]===a&&a.array===array&&attributeMeta(a).every((v,i)=>v===meta[i])&&
  a.array.length===values.length&&!a.array.some((v,i)=>!Object.is(v,values[i])));
}

export function createStereoReceiverRig(T,handle){
 const {root,nodes,source}=claimVerifiedStereoDonor(T,handle);
 const get=name=>{const node=nodes.get(name);check(node,'Missing exact donor node '+name);return node;};
 const parts={focus:get('V12_FocusCarriage'),coarse:get('V12_CoarseFocus'),fine:get('V12_FineFocus'),
  zoom:get('V12_ZoomWheel'),hip:get('V12_HIPDisplay'),iris:get('V12_IrisWheel'),
  left:get('V12_Eyepiece_L'),right:get('V12_Eyepiece_R'),lamp:get('V12_LampSwitch'),
  spot:get('V12_VirtualSpotFace'),barrel:get('V12_SpotBarrel'),plate:get('V12_ObjectPlate120'),
  stage:get('V12_ObjectStage'),reticle:get('V12_TeachingCoupon'),tab:get('V12_StageManualTab')};
 const rootChild=root.children[0],all=[...nodes.values()],neutral=new Map(all.map(n=>[n,capture(n)]));
 const meshRows=all.filter(n=>n.isMesh).map(n=>({n,geometry:n.geometry,material:n.material,
  geometrySnapshot:snapshotGeometry(n.geometry),materialSnapshot:materialValues(n.material),raycast:n.raycast,hook:n.onBeforeRender}));
 const registry=new Map([[parts.coarse,'coarse.down'],[parts.fine,'fine.down'],[parts.zoom,'zoom.next'],[parts.hip,'zoom.next'],
  // The actual source iris grip is buried in the donor housing in the
  // tested exterior ray census. Preserve original mechanical/panel action;
  // no physical acquisition until a source-backed visible control is verified.
  [parts.lamp,'light'],[parts.spot,'light'],[parts.barrel,'light'],[parts.left,'ipd'],[parts.right,'ipd'],
  [parts.reticle,'stage.marker']]);
 const moved=new Set([parts.focus,parts.coarse,parts.fine,parts.zoom,parts.iris,parts.left,parts.right,parts.reticle]);
 const reticleMeshes=meshRows.filter(row=>{for(let n=row.n;n;n=n.parent)if(n===parts.reticle)return true;return false;});
 check(reticleMeshes.length===33&&reticleMeshes.some(row=>row.n===parts.tab),'Whole exact reticle must remain one group.');
 const originalSpot=parts.spot.material,spotClone=originalSpot.clone();
 parts.spot.material=spotClone;
 const spotRow=meshRows.find(row=>row.n===parts.spot);spotRow.material=spotClone;spotRow.materialSnapshot=materialValues(spotClone);
 let state=states(),owner=null,pending=null,failed=false,disposed=false,interrupted=false,epoch=0,expected=new Map(),freshHits=new WeakMap(),motionRoot=null;
 // One local hypothetical display lifecycle; never a second station or live holder.
 let inspection=null,inspectionUsed=false,inspectionPreparing=false,carrierClaim=null;
 const remember=()=>{expected=new Map(all.map(n=>[n,capture(n)]));};
 const localBase=n=>neutral.get(n);
 const sync=()=>root.updateWorldMatrix(true,true);
 function retireInspection(){
  if(!inspection)return null;
  const prior=inspection;inspection=null;if(prior.scopeRecord)prior.scopeRecord.phase='cleanup';
  try{prior.fixture.cleanup();return null;}catch(error){return error;}
 }
 function invalidate(reason){
  const cleanup=retireInspection(),claim=carrierClaim;
  if(claim){claim.retired=true;observeDisposableNativeCarrierScope(claim.sourceScope,'retire',null,root);}

  failed=true;interrupted=true;owner=null;pending=null;motionRoot=null;epoch++;
  if(state.reticle==='moving')state={...state,reticle:'interrupted'};
  return freezeResult(false,reason,cleanup?{inspectionCleanupFailed:true}:{});
 }
 function worldOK(){
  if(!root.visible||root.matrixWorldAutoUpdate!==true)return false;
  for(let n=root;n;n=n.parent)if(n.visible!==true||n.matrixWorldAutoUpdate!==true)return false;
  sync();return rigidMatrix(T,root.matrixWorld);
 }
 function rootSlotIntact(){
  if(carrierClaim)return root.children[0]===rootChild&&root.children.length===(carrierClaim.attached?2:1)&&
   (!carrierClaim.attached||root.children[1]===carrierClaim.attached&&carrierClaim.attached.parent===root);
  if(root.children[0]!==rootChild||root.children.length!==(inspection?.attached?2:1))return false;
  if(!inspection)return true;
  return (!inspection.attached||root.children[1]===inspection.fixture.tray)&&root.parent===inspection.rootParent&&
   matrixEqual(inspection.rootMatrix,root.matrixWorld)&&state.revision===inspection.mechanicalRevision&&
   inspection.fixture.intact(inspection.attached?root:null);
 }
 function intact(deep=true,checkSlot=true){
  try{
   if(disposed||failed||!worldOK()||!stockStereoSourceMethods(T,root)||(checkSlot&&!rootSlotIntact())||
      all.some(n=>!samePose(n,expected.get(n))||!stockStereoSourceMethods(T,n)))return false;
   for(const row of meshRows){
    const {n,geometrySnapshot}=row;
    if(n.geometry!==row.geometry||n.material!==row.material||n.raycast!==row.raycast||n.onBeforeRender!==row.hook||
     materialValues(n.material).some((v,i)=>v!==row.materialSnapshot[i])||
     deep&&!geometryUnchanged(geometrySnapshot))return false;
   }
   return true;
  }catch{return false;}
 }
 function checkOwner(token,deep=true){
  if(disposed||failed||interrupted)return freezeResult(false,'rig-inert');
  if(typeof token!=='symbol'||owner!==token)return freezeResult(false,'owner-refused');
  if(!intact(deep))return invalidate('source-hierarchy-geometry-or-pose-changed');
  if(carrierClaim&&(carrierClaim.retired||!matrixEqual(carrierClaim.matrix,root.matrixWorld)||!observeDisposableNativeCarrierScope(carrierClaim.sourceScope,'observe',null,root)))
   return invalidate('local-candidate-source-custody-changed');
  if(motionRoot&&!matrixEqual(motionRoot,root.matrixWorld))return invalidate('source-placement-changed-during-motion');
  return null;
 }
 function targetPositions(){
  const f=localBase(parts.focus).position.clone();f.y+=state.focusMm/1000;
  const r=localBase(parts.reticle).position.clone();r.x+=state.stageXmm/1000;r.z-=state.stageYmm/1000;
  const eyes=[parts.left,parts.right].map((n,i)=>{const v=localBase(n).position.clone(),x=(i===0?-1:1)*state.ipdMm/2000;
    v.x=x;v.y+=Math.sqrt(.049**2-x*x)-Math.sqrt(.049**2-.0315**2);return [n,v];});
  return [[parts.focus,f],...(state.reticle==='mounted'&&!pending?[[parts.reticle,r]]:[]),...eyes];
 }
 function applyMechanical(dt,instant=false){
  const mix=instant?1:Math.min(1,dt*14);
  for(const [n,v] of targetPositions()){n.position.lerp(v,mix);if(n.position.distanceTo(v)<TOL)n.position.copy(v);}
  for(const [n,angle] of [[parts.coarse,state.focusMm*.105],[parts.fine,state.focusMm*.55],
    [parts.zoom,Math.log2(state.zoom/.8)*.53],[parts.iris,state.aperture==='stopped'?.7:0]]){
   n.rotation.copy(localBase(n).rotation);n.rotation.x+=angle;
  }
  for(const [i,n] of [parts.left,parts.right].entries()){
   n.rotation.copy(localBase(n).rotation);n.rotation.z=(i===0?1:-1)*(state.ipdMm-63)*.007;
  }
  spotClone.color.setHex(state.light==='off'?3686466:state.light==='dim'?12893061:16771776);
  spotClone.emissive.setHex(state.light==='off'?0:16753995);
  spotClone.emissiveIntensity=state.light==='off'?0:state.light==='dim'?.18:.52;
  spotRow.materialSnapshot=materialValues(spotClone);sync();remember();
 }
 function settledPose(){return !pending&&!interrupted&&targetPositions().every(([n,v])=>n.position.distanceTo(v)<=TOL);}
 function report(){
  const current=!disposed&&!failed&&!interrupted&&intact()&&(!motionRoot||matrixEqual(motionRoot,root.matrixWorld))&&
   (!carrierClaim||!carrierClaim.retired&&matrixEqual(carrierClaim.matrix,root.matrixWorld)&&
    observeDisposableNativeCarrierScope(carrierClaim.sourceScope,'observe',null,root));
  if(!current&&owner!==null&&!disposed&&!failed)invalidate('source-hierarchy-geometry-or-pose-changed');
  return freezeResult(current,'mechanical-report',{state:Object.freeze({...state}),claimed:owner!==null,settled:current&&settledPose(),
   reticleTransfer:pending?Object.freeze({kind:pending.kind,segment:pending.segment+1,segmentCount:3,
     inferred:true,nominalOnly:true}):null,mechanicalSourceVerified:current,sourceIdentityVerifiedAtBind:true,reticleHandlingInferred:true,
   physicalIrisAccess:'Panel-only in this local rig; original grip failed the checked source exterior rays. No fabricated grip.',
   measuredOptics:null,measuredContinuity:null,physicalFitVerified:false,
   ...(current&&inspection?{inspectionDisplay:inspectionReport()}: {}),
   ...(carrierClaim?{localCandidateCarrierReserved:true,localNominalCarrierAtPlate:current&&carrierClaim.attached!==null,...(current&&carrierClaim.attached?{localCandidateNominalFit:carrierClaim.nominalFit}:{})}: {})});
 }
 function acquire(token){
  if(typeof token!=='symbol'||disposed||failed||interrupted||owner!==null)return freezeResult(false,'owner-refused');
  if(!intact())return invalidate('source-hierarchy-geometry-or-pose-changed');
  owner=token;epoch++;return freezeResult(true,'local-owner-claimed');
 }
 function release(token){
  if(owner!==token||typeof token!=='symbol')return freezeResult(false,'owner-refused');
  if(!intact()||(motionRoot&&!matrixEqual(motionRoot,root.matrixWorld)))return invalidate('source-hierarchy-geometry-or-pose-changed');
  if(inspection||carrierClaim)return freezeResult(false,'local-inspection-display-static');
  const complete=settledPose();
  owner=null;epoch++;motionRoot=null;
  if(!complete){interrupted=true;pending=null;state={...state,reticle:state.reticle==='moving'?'interrupted':state.reticle};}
  return freezeResult(true,complete?'local-owner-released':'motion-interrupted-no-settled-claim',{settled:complete});
 }
 function command(token,action){
  const refusal=checkOwner(token);if(refusal)return refusal;
  if(inspection||carrierClaim)return freezeResult(false,'local-inspection-display-static');
  if(!settledPose())return freezeResult(false,'wait-for-actual-settled-source-pose');
  if(typeof action!=='string'||!actionNames.includes(action))return freezeResult(false,'unsupported-source-control');
  const next={...state};
  switch(action){
   case 'coarse.up':next.focusMm+=2;break;case 'coarse.down':next.focusMm-=2;break;
   case 'fine.up':next.focusMm+=.5;break;case 'fine.down':next.focusMm-=.5;break;
   case 'zoom.next':next.zoom=V12_VIRTUAL.zooms[(V12_VIRTUAL.zooms.indexOf(state.zoom)+1)%V12_VIRTUAL.zooms.length];break;
   case 'zoom.prev':next.zoom=V12_VIRTUAL.zooms[Math.max(0,V12_VIRTUAL.zooms.indexOf(state.zoom)-1)];break;
   case 'iris':next.aperture=state.aperture==='open'?'stopped':'open';break;
   case 'light':next.light=state.light==='bright'?'dim':state.light==='dim'?'off':'bright';break;
   case 'ipd':next.ipdMm=state.ipdMm===63?75:state.ipdMm===75?51:63;break;
   case 'stage.right':next.stageXmm++;break;case 'stage.left':next.stageXmm--;break;
   case 'stage.away':next.stageYmm++;break;case 'stage.near':next.stageYmm--;break;
   case 'stage.origin':next.stageXmm=next.stageYmm=0;break;
   case 'stage.marker':next.stageXmm=-2;next.stageYmm=1.5;break;
  }
  if(action.startsWith('stage.')&&state.reticle!=='mounted')return freezeResult(false,'original-grid-not-on-stage');
  if(next.focusMm<V12_VIRTUAL.focusMinMm||next.focusMm>V12_VIRTUAL.focusMaxMm||Math.max(Math.abs(next.stageXmm),Math.abs(next.stageYmm))>V12_VIRTUAL.stageAxisLimitMm)
   return freezeResult(false,'source-travel-limit');
  state={...next,revision:state.revision+1};epoch++;applyMechanical(0);
  if(!settledPose())motionRoot=root.matrixWorld.clone();
  return freezeResult(true,'local-virtual-control-applied',{action,revision:state.revision});
 }
 // Source node rays are local geometric evidence only. Real world/Palace
 // occluders, rendered frame, tracked pose, and input authority are not here.
 function nearest(origin,direction,near=0,far=3,mask=1){
  const a=dense(origin,3),b=dense(direction,3);
  if(!a||!b||!finite(near)||near<0||!finite(far)||far<=near||far>10||
     !Number.isInteger(mask)||(mask|0)!==mask||mask===0)return null;
  const o=new T.Vector3().fromArray(a),d=new T.Vector3().fromArray(b);
  if(Math.abs(d.lengthSq()-1)>TOL)return null;
  const rootBounds=meshRows.reduce((box,{n})=>box.union(n.geometry.boundingBox.clone().applyMatrix4(n.matrixWorld)),new T.Box3());
  // Conservative local admission: do not accept an origin inside the
  // donor's envelope, where FrontSide backface exits could be ambiguous.
  if(rootBounds.containsPoint(o))return null;
  const ray=new T.Raycaster(o,d,near,far);ray.layers.mask=mask;
  const hits=ray.intersectObject(root,true).filter(h=>{
   if(!h.object.isMesh)return false;
   for(let n=h.object;n;n=n.parent){if(n.visible!==true)return false;if(n===root)break;}
   const m=h.object.material;if(m?.visible===false)return false;
   return true;
  });
  const hit=hits[0];if(!hit||!Number.isInteger(hit.faceIndex)||hit.distance<=1e-6)return null;
  const mat=hit.object.material;
  if(mat.transparent||mat.opacity!==1||mat.wireframe||mat.displacementMap||mat.alphaMap||mat.alphaTest!==0||
    mat.clippingPlanes?.length||mat.alphaHash||mat.depthTest!==true||mat.depthWrite!==true)return null;
  let node=hit.object,action;
  for(;node&&node!==root;node=node.parent){if(registry.has(node)){action=registry.get(node);break;}}
  if(!action||(action==='stage.marker'&&state.reticle!=='mounted'))return null;
  // Different source controls at the nearly same geometric range are
  // ambiguous. Adjacent triangles of the same actual mesh are acceptable.
  if(hits.slice(1).some(h=>h.object!==hit.object&&Math.abs(h.distance-hit.distance)<=.000001))return null;
  return {hit,action,node};
 }
 function observe(token,origin,direction,reverse=false,near=0,far=3,mask=1){
  const refusal=checkOwner(token);if(refusal)return refusal;
  if(inspection||carrierClaim)return freezeResult(false,'local-inspection-display-static');
  if(typeof reverse!=='boolean'||!settledPose())return freezeResult(false,'unsettled-or-invalid-ray');
  const h=nearest(origin,direction,near,far,mask);
  if(!h)return freezeResult(false,'no-unambiguous-visible-source-control');
  const reverseAction={'coarse.down':'coarse.up','fine.down':'fine.up','zoom.next':'zoom.prev'};
  const action=reverse?(reverseAction[h.action]??h.action):h.action;
  const receipt=freezeResult(true,'scoped-source-control-intersection',{action,meshName:h.hit.object.name,
    controlNodeName:h.node.name,faceIndex:h.hit.faceIndex,pointWorldM:Object.freeze(h.hit.point.toArray()),
    scopedRigOnly:true,renderedVisibilityVerified:false});
  freshHits.set(receipt,{owner:token,epoch,rootMatrix:root.matrixWorld.clone(),origin:dense(origin,3),direction:dense(direction,3),
   reverse,near,far,mask,mesh:h.hit.object,face:h.hit.faceIndex,node:h.node,action});
  return receipt;
 }
 function operate(token,receipt){
  const refusal=checkOwner(token);if(refusal)return refusal;
  if(inspection||carrierClaim)return freezeResult(false,'local-inspection-display-static');
  const h=freshHits.get(receipt);
  if(!h||h.owner!==token||h.epoch!==epoch||!settledPose()||!matrixEqual(h.rootMatrix,root.matrixWorld))
   return freezeResult(false,'stale-untrusted-or-foreign-control');
  const actual=nearest(h.origin,h.direction,h.near,h.far,h.mask);
  if(!actual||actual.hit.object!==h.mesh||actual.hit.faceIndex!==h.face||actual.node!==h.node)
   return freezeResult(false,'stale-untrusted-or-foreign-control');
  freshHits.delete(receipt);
  const r=command(token,h.action);return Object.freeze({...r,source:'actual-scoped-source-ray'});
 }
 function panelCommand(token,action){
  const r=command(token,action);return Object.freeze({...r,source:'existing-revised-virtual-panel-action'});
 }
 function localBox(n){
  const matrix=new T.Matrix4().copy(root.matrixWorld).invert().multiply(n.matrixWorld);
  return n.geometry.boundingBox.clone().applyMatrix4(matrix);
 }
 const under=(n,p)=>{for(;n;n=n.parent)if(n===p)return true;return false;};
 const reticleBox=()=>reticleMeshes.reduce((box,row)=>box.union(localBox(row.n)),new T.Box3());
 function parkPlan(kind){
  // No new reticle geometry: translate the one real 33-mesh source
  // group. This source placement's parent basis is identity translation.
  const plate=localBox(parts.plate),center=plate.getCenter(new T.Vector3()),box=reticleBox();
  const parentMatrix=new T.Matrix4().copy(root.matrixWorld).invert().multiply(parts.reticle.parent.matrixWorld),
   linear=parentMatrix.elements;
  check([0,1,2,4,5,6,8,9,10].every(i=>Math.abs(linear[i]-new T.Matrix4().elements[i])<poseTol),'Reticle parent basis changed.');
  const origin=localBase(parts.reticle).position.clone(),current=parts.reticle.position.clone();
  const drop=kind==='park'?plate.max.y-box.min.y:origin.y-current.y;
  const parked=kind==='park'?origin.clone().add(new T.Vector3(PARK_X_M,drop,0)):current.clone();
  const highY=origin.y+LIFT_M;
  const goals=kind==='park'?[origin.clone().setY(highY),parked.clone().setY(highY),parked]:
   [parked.clone().setY(highY),origin.clone().setY(highY),origin.clone()];
  const actualStart=current,allOthers=meshRows.filter(({n})=>n!==parts.plate&&!under(n,parts.reticle)).map(({n})=>localBox(n));
  let previous=actualStart,maxRadial=0;
  const results=[];
  for(const goal of goals){
   const sweep=box.clone().translate(previous.clone().sub(actualStart)).union(box.clone().translate(goal.clone().sub(actualStart)));
   check(sweep.min.y>=plate.max.y-TOL&&!allOthers.some(b=>sweep.intersectsBox(b)),'Reticle swept box intersects actual source geometry.');
   for(const x of [sweep.min.x,sweep.max.x])for(const z of [sweep.min.z,sweep.max.z])maxRadial=Math.max(maxRadial,Math.hypot(x-center.x,z-center.z));
   check(maxRadial*1000<source.proof.datum.plate.inradiusMm,'Reticle swept support exceeds actual plate polygon.');
   results.push(Object.freeze({minMm:Object.freeze(sweep.min.toArray().map(x=>x*1000)),maxMm:Object.freeze(sweep.max.toArray().map(x=>x*1000))}));
   previous=goal;
  }
  return {goals,proof:Object.freeze({inferred:true,nominalAABBOnly:true,sourceMeshCount:33,
    actualCollisionTestedOnHardware:false,retentionVerified:false,proposedSpeedMPerS:GEOMETRIC_PARK_SPEED_M_S,
    maxRadialMm:maxRadial*1000,plateInradiusMm:source.proof.datum.plate.inradiusMm,sweeps:Object.freeze(results)})};
 }
 function transfer(token,kind){
  const refusal=checkOwner(token);if(refusal)return refusal;
  if(inspection||carrierClaim)return freezeResult(false,'local-inspection-display-static');
  if(kind!=='park'&&kind!=='restore')return freezeResult(false,'unsupported-reticle-transfer');
  if(!settledPose()||state.focusMm<V12_VIRTUAL.serviceFocusMinMm||state.stageXmm!==0||state.stageYmm!==0)
   return freezeResult(false,'requires-settled-service-focus-and-grid-origin');
  if((kind==='park'?'mounted':'parked')!==state.reticle)return freezeResult(false,'wrong-reticle-seat');
  let p;try{p=parkPlan(kind);}catch(e){return freezeResult(false,'reticle-nominal-sweep-refused',{detail:e.message});}
  pending={kind,goals:p.goals,segment:0,proof:p.proof};
  state={...state,reticle:'moving',revision:state.revision+1};epoch++;motionRoot=root.matrixWorld.clone();
  return freezeResult(true,'inferred-reticle-transfer-started',{sweep:p.proof,completed:false});
 }
 function advance(token,dt){
  const refusal=checkOwner(token);if(refusal)return refusal;
  if(inspection||carrierClaim)return freezeResult(false,'local-inspection-display-static');
  if(!finite(dt)||dt<0||dt>.25)return freezeResult(false,'invalid-local-frame-duration');
  if(pending){
   let budget=GEOMETRIC_PARK_SPEED_M_S*dt;
   while(pending&&budget>=0){
    const target=pending.goals[pending.segment],distance=parts.reticle.position.distanceTo(target);
    if(distance>budget&&distance>TOL){parts.reticle.position.lerp(target,budget/distance);break;}
    parts.reticle.position.copy(target);budget=Math.max(0,budget-distance);pending.segment++;
    if(pending.segment===pending.goals.length){
     state={...state,reticle:pending.kind==='park'?'parked':'mounted'};pending=null;epoch++;break;
    }
    if(budget===0)break;
   }
  }
  applyMechanical(dt);
  if(settledPose())motionRoot=null;
  return freezeResult(true,'local-mechanical-frame',{settled:settledPose(),reticle:state.reticle});
 }
 // A source-owned local display, admitted only at a settled source service
 // pose. The exact source group stays parked (not hidden or replaced).
 // Conservative source AABB comparison at a static pose; no insertion path.
 const servicePose=()=>settledPose()&&state.reticle==='parked'&&state.focusMm>=V12_VIRTUAL.serviceFocusMinMm&&
   state.stageXmm===0&&state.stageYmm===0;
 function certifyStaticEnvelope(fixture){
  check(servicePose()&&reticleMeshes.length===33&&reticleMeshes.every(({n})=>{
   for(let a=n;a;a=a.parent){if(a.visible!==true)return false;if(a===root)return true;}return false;
  }),'Original whole reticle is not visibly parked in settled virtual service pose.');
  const box=fixture.combined,plate=localBox(parts.plate),plateCenter=plate.getCenter(new T.Vector3());
  const datum=source.proof.datum,eps=2e-9;
  check(Math.abs(plate.max.y-datum.plate.topYMm/1000)<=eps&&Math.abs(box.min.y-plate.max.y)<=eps,
   'Local tray bottom must rest on the exact nominal source support cap.');
  const radial=Math.max(...[box.min.x,box.max.x].flatMap(x=>[box.min.z,box.max.z].map(z=>Math.hypot(x-plateCenter.x,z-plateCenter.z))));
  check(radial<datum.plate.inradiusMm/1000,'Static visual exceeds source plate polygon support.');
  const overlap=(a,b)=>['x','y','z'].every(k=>Math.min(a.max[k],b.max[k])-Math.max(a.min[k],b.min[k])>eps);
  const others=meshRows.filter(({n})=>n!==parts.plate);
  check(!others.some(({n})=>overlap(box,localBox(n))),'Static visual overlaps another nominal source mesh bounds.');
  const parked=reticleBox();
  const gap=Math.max(parked.min.x-box.max.x,box.min.x-parked.max.x);
  check(gap>eps,'Parked original reticle and tray lack disjoint source-local plan extents.');
  return Object.freeze({geometricOnly:true,actualSourceVisibleMeshCount:reticleMeshes.length,otherSourceMeshBoundsChecked:others.length,
   noNominalAABBInteriorOverlap:true,renderedVisibilityVerified:false,completeScene:false,sourceCapYMm:plate.max.y*1000,conservativeRadialMm:radial*1000,
   parkedReticleXGapMm:gap*1000,reticleBoundsLocalM:Object.freeze([...parked.min.toArray(),...parked.max.toArray()]),
   scope:'Actual virtual source mesh bounds only at settled static pose; no hardware fit, insertion sweep or measured retention.'});
 }
 function inspectionReport(){
  const {fixture,attached,plan,proof}=inspection;
  return Object.freeze({...fixture.manifest,attached,oneLocalBody:true,
   bodyReparentedWithoutClone:['seat','unseat'].includes(plan.events.at(-1)?.action),sourceRootUuid:root.uuid,
   hypothesisSequence:plan.sequence,hypothesisSeat:plan.seat,hypothesisOwner:plan.owner,localMechanicalRevision:state.revision,
   sourceServiceEnvelope:proof,localStatic:true,durable:false,storageWrites:0});
 }
 function prepareInspectionVisual(token,plan){
  const refusal=checkOwner(token);if(refusal)return refusal;
  if(inspection||inspectionUsed||inspectionPreparing||carrierClaim)return freezeResult(false,'one-local-inspection-body-only');
  if(!servicePose())return freezeResult(false,'requires-parked-settled-service-origin');
  let fixture;
  try{
   fixture=createDetachedStereoDisplay(T,source.proof,plan,state);
   const proof=certifyStaticEnvelope(fixture);
   inspection={fixture,attached:false,plan,proof,rootParent:root.parent,rootMatrix:root.matrixWorld.clone(),mechanicalRevision:state.revision};
   if(!intact())return invalidate('local-display-preparation-incoherent');
   inspectionUsed=true;epoch++;
   return freezeResult(true,'local-detached-inspection-visual-prepared',{inspectionDisplay:inspectionReport()});
  }catch(error){
   if(fixture){try{fixture.cleanup();}catch{inspection=null;inspectionUsed=true;return invalidate('local-display-preparation-cleanup-failed');}}
   inspection=null;return freezeResult(false,'local-display-preparation-refused',{detail:String(error.message??error)});
  }
 }
 function attachInspectionVisual(token,plan){
  const refusal=checkOwner(token);if(refusal)return refusal;
  if(inspection?.kind==='traveling-source')return freezeResult(false,'use-private-same-source-fixture');
  if(!inspection||inspection.attached||!servicePose()||!nextLocalDisplayPlan(inspection.plan,plan,'seat'))
   return freezeResult(false,'stale-foreign-or-incompatible-local-visual-plan');
  try{
   const {fit}=fitLocalDisplay(source.proof,plan,state,'inspect'),{fixture}=inspection;
   check(JSON.stringify(fit.virtualPose.proposedMetricLocalTransform)===JSON.stringify(fixture.fit.virtualPose.proposedMetricLocalTransform)&&
    JSON.stringify(fit.tray)===JSON.stringify(fixture.fit.tray),'Trusted source fit changed.');
   const proof=certifyStaticEnvelope(fixture);
   // The exact existing body, previously in a detached transfer parent;
   // a statically relocated illustration, NOT a simulated insertion path.
   const pos=fit.virtualPose.proposedMetricLocalTransform.translationM;
   fixture.body.position.set(0,pos[1]-fixture.tray.position.y,0);
   fixture.tray.add(fixture.body);root.add(fixture.tray);
   inspection.attached=true;inspection.plan=plan;inspection.proof=proof;epoch++;
   if(!intact())return invalidate('local-display-attachment-incoherent');
   return freezeResult(true,'local-hypothetical-receiver-visual-attached',{inspectionDisplay:inspectionReport()});
  }catch{return invalidate('local-display-attachment-refused');}
 }
 function detachInspectionVisual(token,plan){
  const refusal=checkOwner(token);if(refusal)return refusal;
  if(inspection?.kind==='traveling-source')return freezeResult(false,'use-private-same-source-fixture');
  if(!inspection?.attached||!servicePose()||!nextLocalDisplayPlan(inspection.plan,plan,'unseat'))
   return freezeResult(false,'stale-foreign-or-incompatible-local-visual-plan');
  try{
   const {fit}=fitLocalDisplay(source.proof,plan,state,'seat'),{fixture}=inspection;
   check(JSON.stringify(fit.virtualPose.proposedMetricLocalTransform)===JSON.stringify(fixture.fit.virtualPose.proposedMetricLocalTransform)&&
    JSON.stringify(fit.tray)===JSON.stringify(fixture.fit.tray),'Trusted source fit changed.');
   root.remove(fixture.tray);fixture.transfer.add(fixture.body);fixture.body.position.set(0,0,0);
   inspection.attached=false;inspection.plan=plan;epoch++;
   if(!intact())return invalidate('local-display-detachment-incoherent');
   return freezeResult(true,'local-visual-detached-same-body',{inspectionDisplay:inspectionReport()});
  }catch{return invalidate('local-display-detachment-refused');}
 }
 function discardInspectionVisual(token){
  const refusal=checkOwner(token);if(refusal)return refusal;
  if(inspection?.kind==='traveling-source')return freezeResult(false,'use-private-same-source-fixture');
  if(!inspection||inspection.attached)return freezeResult(false,'requires-detached-local-visual');
  const cleanup=retireInspection();epoch++;
  if(cleanup)return invalidate('local-display-cleanup-failed');
  return freezeResult(true,'local-detached-visual-disposed');
 }

 // Exact actual source fixture adoption, solely in the isolated Node
 // source/receiver model. No caller plan/receipt/bool is admission. The
 // original Phase C fresh-body illustrative path is still separate.
 function openCarrierScope(token,sourceScope,proof){
  if(checkOwner(token)||carrierClaim||inspection||inspectionPreparing||inspectionUsed||proof!==source||
     !servicePose()||state.focusMm!==9||!observeDisposableNativeCarrierScope(sourceScope,'observe',null,root))return null;
  // Exact private current owner and fixed source mechanical frame.
  const claim={sourceScope,token,revision:state.revision,epoch:++epoch,parent:root.parent,matrix:root.matrixWorld.clone(),attached:null,retired:false};
  carrierClaim=claim;
  function current(){
   return carrierClaim===claim&&!claim.retired&&!disposed&&!failed&&!interrupted&&owner===claim.token&&epoch===claim.epoch&&state.revision===claim.revision&&
    root.parent===claim.parent&&intact()&&matrixEqual(claim.matrix,root.matrixWorld)&&servicePose()&&state.focusMm===9&&
    reticleMeshes.length===33&&reticleMeshes.every(({n})=>{for(let a=n;a;a=a.parent){if(a.visible!==true)return false;if(a===root)return true;}return false;})&&
    observeDisposableNativeCarrierScope(sourceScope,'observe',null,root);
  }
  function observe(origin,direction){
   // Read-only actual owner-scoped geometry; not an actionable receipt.
   if(!current()||claim.attached)return null;
   const h=nearest(origin,direction,0,2);return h?freezeResult(true,'local-candidate-source-ray',{
    controlNodeName:h.node.name,meshName:h.hit.object.name,faceIndex:h.hit.faceIndex,pointWorldM:Object.freeze(h.hit.point.toArray())}):null;
  }
  function attach(transfer){
   if(!current()||claim.attached||!observeDisposableNativeCarrierScope(sourceScope,'attach',transfer,root))return false;
   try{
    const home=readDisposableNativeCarrierSourcePlan(sourceScope,transfer,root);
    check(home&&home.sourceRawSha256==='4e23cc71d52cfc2d52bf7669cfa790cfeff980a1fdae48ec5d084c380188de50','Actual archived source fit plan unavailable.');
    // The existing pure plan is used SOLELY to verify the actual
    // geometry against the source-backed virtual receiver fit. Its
    // modeled booleans never establish real custody or write anything.
    function nominalMove(p,action){
     const q=advanceInspectionPlan(p,{action,sampleId:p.source.sampleId,revision:p.source.revision,sourceRawSha256:p.sourceRawSha256,
      expectedRaw:p.sourceRaw,expectedSequence:p.sequence,expectedOwner:p.owner,modeledCommit:{leaseHeld:true,rawStillCurrent:true,storageAvailable:true}});
     check(q.ok===true,'Existing nominal source fit plan refused.');return q.state;
    }
    const trayPlan=nominalMove(home,'dispatch'),seatPlan=nominalMove(trayPlan,'seat'),
     fit=fitLocalDisplay(source.proof,trayPlan,state,'seat').fit,seatFit=fitLocalDisplay(source.proof,seatPlan,state,'inspect').fit,
     datum=source.proof.datum,plateY=datum.plate.topYMm/1000,z=datum.gridDatumMm[2]/1000,
     expected=new T.Matrix4().makeTranslation(0,plateY,z),expectedWorld=root.matrixWorld.clone().multiply(expected);
    check(JSON.stringify(fit.tray)===JSON.stringify(seatFit.tray)&&
     JSON.stringify(fit.virtualPose.proposedMetricLocalTransform)===JSON.stringify(seatFit.virtualPose.proposedMetricLocalTransform)&&
     Math.abs(fit.tray.outerPlanSizeMm[0]-18)<2e-5&&Math.abs(fit.tray.outerPlanSizeMm[1]-14)<2e-5&&
     Math.abs(fit.tray.supportHeightAbovePlateMm-7.77)<2e-5&&fit.virtualPose.proposedMetricLocalTransform.proposedYawDeg===0,
     'Existing exact accepted workpiece nominal fit does not match the same existing carrier.');
    // Check actual same-group support geometry at the final source-local
    // orientation against the actual plate and other source mesh bounds.
    transfer.updateWorldMatrix(true,true);
    const inv=root.matrixWorld.clone().invert(),combined=new T.Box3();
    let count=0;transfer.traverse(n=>{
     if(n.isMesh){count++;const a=n.geometry.attributes.position;
      combined.union(new T.Box3().setFromBufferAttribute(a).applyMatrix4(inv.clone().multiply(n.matrixWorld)));}
    });
    check(count===8&&!combined.isEmpty(),'Require exactly the one support and seven existing source meshes.');
    certifyStaticEnvelope({combined});
    claim.nominalFit=fit;
    // Exact genuine source bridge already checked the SINGLE existing
    // support/body and continuous route. Verify the independent actual
    // source datum and visible original parked reticle here; no new mesh.
    transfer.updateWorldMatrix(true,true);
    check(matrixEqual(transfer.matrixWorld,expectedWorld),'Existing carrier must already be at the actual source datum.');
    check(root.attach===T.Object3D.prototype.attach&&transfer.applyMatrix4===T.Object3D.prototype.applyMatrix4&&
      transfer.matrixAutoUpdate===false&&root.children.length===1,'Unexpected private local carrier reparent semantics.');
    claim.attached=transfer;
    root.attach(transfer);
    sync();check(matrixEqual(transfer.matrixWorld,expectedWorld)&&matrixEqual(transfer.matrix,expected)&&current(),
      'Existing carrier world pose or genuine receiver scope changed at model seat.');
    inspectionUsed=true;return true;
   }catch{
    claim.retired=true;observeDisposableNativeCarrierScope(sourceScope,'retire',null,root);return false;
   }
  }
  function release(){
   if(carrierClaim!==claim)return false;
   // The actual source lifetime owns the tray and body, never the receiver.
   // Cleanup must have removed its known exact group first. Otherwise keep
   // the receiver inert; never mutate foreign attachments.
   if(claim.attached?.parent===root){claim.retired=true;return false;}
   if(root.children.length!==1||root.children[0]!==rootChild){claim.retired=true;return false;}
   claim.retired=true;carrierClaim=null;epoch++;return true;
  }
  return Object.freeze({current,observe,attach,release});
 }
 function privateTravelingReceiverScope(token){
  const scope=Object.freeze({kind:'private-actual-v12-source-fixture-scope'}),record={
   token,epoch,revision:state.revision,parent:root.parent,matrix:root.matrixWorld.clone(),phase:'reserve',fixture:null,y:null
  };
  receiverSourceScopes.set(scope,(action,tray,requestedRoot,y)=>{
   if(disposed||failed||interrupted||owner!==record.token||epoch!==record.epoch||state.revision!==record.revision||
      root.parent!==record.parent||!servicePose()||!intact(true,false)||!matrixEqual(record.matrix,root.matrixWorld)||
      root.children[0]!==rootChild)return false;
   if(action==='reserve')return record.phase==='reserve'&&inspectionPreparing&&!inspection&&!inspectionUsed&&root.children.length===1;
   const f=record.fixture;if(!f||record.y===null)return false;
   const owned=inspection?.scopeRecord===record&&inspection.fixture===f&&inspection.kind==='traveling-source';
   if(action==='attach'){
    if(record.phase!=='attaching'||!owned||inspection.attached||tray!==f.tray||requestedRoot!==root||y!==record.y||
       f.tray.parent!==null||root.children.length!==1)return false;
   }else if(action==='confirm'){
    if(record.phase!=='attaching'||!owned||inspection.attached||f.tray.parent!==root||root.children.length!==2||root.children[1]!==f.tray)return false;
   }else if(action==='detach'){
    if(!((record.phase==='detaching'&&owned&&inspection.attached)||record.phase==='cleanup')||
       f.tray.parent!==null||root.children.length!==1)return false;
   }else return false;
   // Exact existing source service geometry and internally prepared
   // support datum, not an externally asserted fit/result.
   certifyStaticEnvelope(f);return true;
  });
  return {scope,record};
 }
 async function prepareTravelingSourceVisual(token,sourceFixture){
  const refusal=checkOwner(token);if(refusal)return refusal;
  if(inspection||inspectionUsed||inspectionPreparing||carrierClaim)return freezeResult(false,'one-local-inspection-body-only');
  if(!servicePose())return freezeResult(false,'requires-parked-settled-service-origin');
  const gen=epoch,rev=state.revision,parent=root.parent,matrix=root.matrixWorld.clone();
  inspectionPreparing=true;let bridge=null,fixture=null;
  const privateReceiver=privateTravelingReceiverScope(token),scopeRecord=privateReceiver.record;
  try{
   bridge=await reserveDisposableNativeSourceTraveler(sourceFixture,privateReceiver.scope);
   if(!bridge)return freezeResult(false,'actual-private-source-body-unavailable');
   if(disposed||failed||interrupted||owner!==token||epoch!==gen||state.revision!==rev||root.parent!==parent||inspection||inspectionUsed||!intact()||!matrixEqual(matrix,root.matrixWorld)||!servicePose()){
    bridge.release();bridge=null;return freezeResult(false,'receiver-or-source-changed-before-preparation');
   }
   fixture=createSameBodyStereoDisplay(T,source.proof,bridge,state,root);
   const proof=certifyStaticEnvelope(fixture);
   scopeRecord.fixture=fixture;scopeRecord.y=fixture.fit.virtualPose.proposedMetricLocalTransform.translationM[1]-fixture.tray.position.y;
   inspection={kind:'traveling-source',fixture,scopeRecord,attached:false,plan:fixture.trayPlan,proof,rootParent:root.parent,rootMatrix:root.matrixWorld.clone(),mechanicalRevision:state.revision};
   inspectionUsed=true;epoch++;scopeRecord.epoch=epoch;scopeRecord.phase='prepared';
   if(!intact())return invalidate('same-source-display-preparation-incoherent');
   return freezeResult(true,'same-source-detached-visual-prepared',{inspectionDisplay:inspectionReport()});
  }catch(error){
   try{if(fixture)fixture.cleanup();else if(bridge)bridge.release();}
   catch{inspection=null;inspectionUsed=true;return invalidate('same-source-preparation-cleanup-failed');}
   inspection=null;return freezeResult(false,'same-source-visual-preparation-refused',{detail:String(error.message??error)});
  }finally{inspectionPreparing=false;if(inspection?.scopeRecord!==scopeRecord)scopeRecord.phase='retired';}
 }
 function attachTravelingSourceVisual(token){
  const refusal=checkOwner(token);if(refusal)return refusal;
  if(inspection?.kind!=='traveling-source'||inspection.attached||!servicePose())return freezeResult(false,'current-private-source-receiver-unavailable');
  try{
   const {fixture,scopeRecord}=inspection,proof=certifyStaticEnvelope(fixture);
   scopeRecord.phase='attaching';fixture.attach();inspection.attached=true;inspection.plan=fixture.seatPlan;inspection.proof=proof;epoch++;
   scopeRecord.epoch=epoch;scopeRecord.phase='attached';
   if(!intact())return invalidate('same-source-attachment-incoherent');
   return freezeResult(true,'same-source-hypothetical-receiver-attached',{inspectionDisplay:inspectionReport()});
  }catch{return invalidate('same-source-attachment-refused');}
 }
 function detachTravelingSourceVisual(token){
  const refusal=checkOwner(token);if(refusal)return refusal;
  if(inspection?.kind!=='traveling-source'||!inspection.attached||!servicePose())return freezeResult(false,'current-private-source-receiver-unavailable');
  try{
   const {fixture,scopeRecord}=inspection,proof=certifyStaticEnvelope(fixture);
   scopeRecord.phase='detaching';fixture.detach();inspection.attached=false;inspection.plan=fixture.backPlan;inspection.proof=proof;epoch++;
   scopeRecord.epoch=epoch;scopeRecord.phase='detached';
   if(!intact())return invalidate('same-source-detachment-incoherent');
   const observed=inspectionReport(),cleanup=retireInspection();if(cleanup)return invalidate('same-source-borrow-cleanup-failed');
   return freezeResult(true,'same-source-detached-to-transfer',{inspectionDisplay:observed});
  }catch{return invalidate('same-source-detachment-refused');}
 }
 function discardTravelingSourceVisual(token){
  const refusal=checkOwner(token);if(refusal)return refusal;
  if(inspection?.kind!=='traveling-source'||inspection.attached)return freezeResult(false,'requires-detached-private-source-visual');
  const cleanup=retireInspection();epoch++;if(cleanup)return invalidate('same-source-borrow-cleanup-failed');
  return freezeResult(true,'detached-source-borrow-released');
 }
 function dispose(){
  if(disposed)return;
  const claim=carrierClaim;
  if(claim){claim.retired=true;observeDisposableNativeCarrierScope(claim.sourceScope,'retire',null,root);}
  const cleanup=retireInspection();
  // Restore only owned source motions when the actual source remains intact.
  // A corrupted or externally replaced source is not rewritten. All source
  // geometry/resources are caller-owned; dispose only our cloned spot.
  if(!failed&&intact(false)){
   for(const n of moved)setPose(n,localBase(n));
   if(parts.spot.material===spotClone)parts.spot.material=originalSpot;
   sync();
  }else if(parts.spot.material===spotClone)parts.spot.material=originalSpot;
  owner=null;pending=null;motionRoot=null;disposed=true;epoch++;
  spotClone.dispose();
  if(cleanup)throw cleanup;
 }
 try{sync();remember();check(worldOK(),'Unrigid placement cannot host donor mechanics.');applyMechanical(0,true);}
 catch(e){parts.spot.material=originalSpot;spotClone.dispose();throw e;}
 const api=Object.freeze({root,source,acquire,release,report,advance,panelCommand,observe,operate,transfer,dispose,
  prepareInspectionVisual,attachInspectionVisual,detachInspectionVisual,discardInspectionVisual,
  prepareTravelingSourceVisual,attachTravelingSourceVisual,detachTravelingSourceVisual,discardTravelingSourceVisual,
  scope:SCOPE,operationQualified:false,inputAuthority:false});
 carrierReceiverOwners.set(api,openCarrierScope);return api;
}
