// Node-test-only local visual illustration. Not packaged into the site.
// The actual native source fixture invokes this after private construction;
// this module never receives real Storage, a user action, or a live route.
// Exactly two real donor roots plus two actual source-table top fixtures;
// the remaining pinned room route is a schematic clearance envelope only.
import * as T from 'three';
import {loadExactCarrierLayout,loadRepairedCarrierLayout,analyzeCarrierCandidate,analyzeCarrierEndpointSweeps,observeCarrierSourceEnvelope} from './workpiece-carrier-candidate.mjs';
import {tableSurface} from '../../src/lib/crystal-palace/table-surfaces.js';
const need=(p,m)=>{if(!p)throw Error(m);};
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
const data=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o,k);need(d&&Object.hasOwn(d,'value'),'Unexpected local carrier descriptor: '+k);return d.value;};
const stock=(o,p,k)=>{need(!Object.hasOwn(o,k)&&o[k]===p[k],'Unexpected local carrier method: '+k);return p[k];};
const childList=o=>{const rows=data(o,'children');need(Array.isArray(rows)&&Reflect.ownKeys(rows).length===rows.length+1,'Unsupported local carrier child list.');return Array.from({length:rows.length},(_,i)=>data(rows,String(i)));};
const membership=(o,rows)=>same(childList(o),rows)&&rows.every(n=>data(n,'parent')===o);
const denseMatrix=m=>{const e=data(m,'elements');need(Object.getPrototypeOf(m)===T.Matrix4.prototype&&Array.isArray(e)&&Reflect.ownKeys(e).length===17&&e.length===16&&Array.from({length:16},(_,i)=>data(e,String(i))).every(Number.isFinite),'Unsupported local carrier matrix.');return e.slice();};
const vec=(v,keys)=>keys.map(k=>data(v,k));
const local=n=>data(n,'matrixAutoUpdate')===true?new T.Matrix4().compose(data(n,'position'),data(n,'quaternion'),data(n,'scale')):new T.Matrix4().fromArray(denseMatrix(data(n,'matrix')));
function world(n){const chain=[];for(let q=n;q;q=data(q,'parent')){need(!chain.includes(q)&&data(q,'matrixWorldAutoUpdate')===true,'Unsupported local carrier world chain.');if(q.parent)need(childList(q.parent).filter(x=>x===q).length===1,'Invalid carrier parent membership.');chain.push(q);}const m=new T.Matrix4();for(let i=chain.length-1;i>=0;i--)m.multiply(local(chain[i]));return m;}
const knownMethods=['add','remove','removeFromParent','dispatchEvent','updateMatrix','updateMatrixWorld','updateWorldMatrix','onBeforeRender','onAfterRender','onBeforeShadow','onAfterShadow'];
function methods(n){for(const k of knownMethods)stock(n,T.Object3D.prototype,k);if(n.isMesh)stock(n,T.Mesh.prototype,'raycast');return true;}
function identity(n){return {n,m:data(n,'matrix'),pos:data(n,'position'),q:data(n,'quaternion'),scale:data(n,'scale'),
 values:[data(n,'matrixAutoUpdate'),data(n,'matrixWorldAutoUpdate'),data(n,'visible'),data(n,'layers'),data(data(n,'layers'),'mask')],
 pose:local(n).elements.slice()};}
function identityCurrent(r,move=false){const n=r.n;return methods(n)&&data(n,'matrix')===r.m&&data(n,'position')===r.pos&&data(n,'quaternion')===r.q&&data(n,'scale')===r.scale&&
 same([data(n,'matrixAutoUpdate'),data(n,'matrixWorldAutoUpdate'),data(n,'visible'),data(n,'layers'),data(data(n,'layers'),'mask')],r.values)&&
 (move||same(local(n).elements,r.pose));}
function arrayView(a){need(ArrayBuffer.isView(a)&&!Object.hasOwn(a,'buffer')&&!Object.hasOwn(a,'byteOffset')&&!Object.hasOwn(a,'byteLength')&&!Object.hasOwn(a,'length')&&!(a.buffer instanceof SharedArrayBuffer),'Unsupported local carrier buffer.');return Buffer.from(a.buffer,a.byteOffset,a.byteLength);}
const attributeProtos=[T.BufferAttribute.prototype,T.Float32BufferAttribute.prototype,T.Uint16BufferAttribute.prototype,T.Uint32BufferAttribute.prototype,T.Int8BufferAttribute.prototype,T.Uint8BufferAttribute.prototype,T.Int16BufferAttribute.prototype,T.Int32BufferAttribute.prototype];
function attributeStampWithoutCopy(a){
 const proto=Object.getPrototypeOf(a),inter=proto===T.InterleavedBufferAttribute.prototype;
 need(inter||attributeProtos.includes(proto),'Unknown local source buffer attribute class.');
 const owner=inter?data(a,'data'):a;
 need(!inter||Object.getPrototypeOf(owner)===T.InterleavedBuffer.prototype,'Unknown local source interleaved owner class.');
 const arr=data(owner,'array'),range=data(owner,'updateRanges');
 need(Array.isArray(range)&&range.length===0&&Reflect.ownKeys(range).length===1,'Pending source GPU range.');
 for(const k of ['getX','getY','getZ'])stock(a,proto,k);
 for(const k of ['onUploadCallback','clearUpdateRanges'])stock(owner,inter?T.InterleavedBuffer.prototype:T.BufferAttribute.prototype,k);
 const count=inter?data(owner,'count'):data(a,'count');need(!inter||!Object.hasOwn(a,'count'),'Unknown source interleaved count accessor.');
 const format=[data(a,'itemSize'),count,data(a,'normalized'),data(owner,'version'),data(owner,'usage'),inter?data(a,'offset'):null,inter?data(owner,'stride'):null];
 return {owner,arr,range,format};
}
function attributeStamp(a){const q=attributeStampWithoutCopy(a);return {a,...q,bytes:Buffer.from(arrayView(q.arr))};}
function attrCurrent(r){try{
 const q=attributeStampWithoutCopy(r.a);return q.owner===r.owner&&q.arr===r.arr&&q.range===r.range&&same(q.format,r.format)&&arrayView(q.arr).equals(r.bytes);
}catch{return false;}}
function geometryStamp(n){const g=data(n,'geometry'),a=data(g,'attributes'),i=data(g,'index'),range=data(g,'drawRange'),morph=data(g,'morphAttributes');
 need(!n.isInstancedMesh&&!n.isSkinnedMesh&&!n.morphTargetInfluences&&g.isBufferGeometry===true&&Reflect.ownKeys(morph).length===0&&
  Object.getPrototypeOf(a)===Object.prototype&&data(range,'start')===0&&data(range,'count')===Infinity,'Unsupported fixture source geometry.');
 return {g,a,i,range,morph,position:attributeStamp(data(a,'position')),index:i?attributeStamp(i):null};}
function geometryCurrent(n,s){const g=data(n,'geometry'),r=data(g,'drawRange'),a=data(g,'attributes');return g===s.g&&a===s.a&&r===s.range&&
 data(g,'index')===s.i&&data(g,'morphAttributes')===s.morph&&Reflect.ownKeys(s.morph).length===0&&
 data(r,'start')===0&&data(r,'count')===Infinity&&data(a,'position')===s.position.a&&attrCurrent(s.position)&&(!s.index||attrCurrent(s.index));}
const stockMaterials=[T.MeshStandardMaterial.prototype,T.MeshBasicMaterial.prototype];
function materialGeometryStamp(m){
 const ms=Array.isArray(m)?m:[m];return ms.map(q=>{
  need(q&&stockMaterials.includes(Object.getPrototypeOf(q)),'Unknown local source material class.');
  stock(q,T.Material.prototype,'onBeforeCompile');stock(q,T.Material.prototype,'onBeforeRender');
  const d=Object.getOwnPropertyDescriptor(q,'displacementMap'),visible=data(q,'visible');
  need((!d||Object.hasOwn(d,'value')&&d.value===null)&&typeof visible==='boolean','Unknown source material/vertex semantics.');
  return {q,visible,proto:Object.getPrototypeOf(q),hasDisplacement:!!d};
 });
}
function materialGeometryCurrent(r){
 const {q,visible,proto,hasDisplacement}=r,d=Object.getOwnPropertyDescriptor(q,'displacementMap');
 return Object.getPrototypeOf(q)===proto&&data(q,'visible')===visible&&!!d===hasDisplacement&&(!d||Object.hasOwn(d,'value')&&d.value===null)&&
  stock(q,T.Material.prototype,'onBeforeCompile')&&stock(q,T.Material.prototype,'onBeforeRender');
}
function sourceStamp(anchor,exclude=new Set()){
 const rows=[],seen=new Set();
 function walk(n){need(!seen.has(n)&&methods(n),'Unknown/cyclic local fixture root.');seen.add(n);
  const kids=childList(n).filter(c=>!exclude.has(c));
  rows.push({node:n,identity:identity(n),kids,geometry:n.isMesh?geometryStamp(n):null,
   parent:data(n,'parent'),material:n.isMesh?data(n,'material'):null,materialGeometry:n.isMesh?materialGeometryStamp(data(n,'material')):null});
  kids.forEach(walk);
 }
 walk(anchor);
 return (coherentResetPoses=new Map())=>{
  try{return rows.every(r=>data(r.node,'parent')===r.parent&&identityCurrent(r.identity,coherentResetPoses.has(r.node))&&
    (!coherentResetPoses.has(r.node)||same(local(r.node).elements,coherentResetPoses.get(r.node)))&&
    same(childList(r.node).filter(c=>!exclude.has(c)),r.kids)&&
    (!r.geometry||data(r.node,'material')===r.material&&geometryCurrent(r.node,r.geometry)&&r.materialGeometry.every(materialGeometryCurrent)));}catch{return false;}
 };
}
function localTop(table,name){
 const g=tableSurface(table.polygon,table.row[5]),m=new T.MeshStandardMaterial({color:0x8a8c88,metalness:.48,roughness:.54}),mesh=new T.Mesh(g,m);
 mesh.name=name;return mesh;
}
const closeMatrix=(a,b,tol=5e-8)=>a.elements.every((v,i)=>Math.abs(v-b.elements[i])<=tol);
const exactMatrix=(a,b)=>same(denseMatrix(a),denseMatrix(b));
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const blend=(a,b,f)=>a.map((x,i)=>x+(b[i]-x)*f);
const finite=x=>typeof x==='number'&&Number.isFinite(x);
// Actual Node fixture only. All geometry/path values are internally derived
// from the exact source and table/room bytes, not a caller plan or bool.
export function prepareCarrierVisualization(sourceRig,receiverRig,receiverProof,candidate=null){
 const root=sourceRig.root,rec=receiverRig.root,payload=sourceRig.payload,sourceAnchor=root.parent,receiverAnchor=rec.parent,scene=sourceAnchor?.parent;
 need(scene?.isScene&&scene.parent===null&&receiverAnchor?.parent===scene&&sourceAnchor!==receiverAnchor&&membership(sourceAnchor,[root])&&membership(receiverAnchor,[rec])&&
  membership(scene,[sourceAnchor,receiverAnchor])&&world(scene).equals(new T.Matrix4()),'Require the exact isolated donor-only fixture scene; not a full Palace scene.');
 // Before any analytical source triangle access, require the exact
 // audited stock local geometry/material/transform descriptors. This is
 // not arbitrary-JS-realm or GPU attestation; it precludes unsupported
 // ordinary fixture inputs from being treated as stock geometry.
 const actualMeshes=childList(payload),preRemovalSource=sourceStamp(sourceAnchor,new Set(actualMeshes)),
  receiverScope=candidate?.receiverScope??null,receiverCurrent=sourceStamp(receiverAnchor,new Set(candidate?[candidate.traveler.transfer]:[])),sceneId=identity(scene);
 need(!candidate||receiverScope?.current()&&candidate.traveler.body.parent===null&&candidate.traveler.transfer.parent===null,'Require actual private receiver/source scope.');
 const room=candidate?loadRepairedCarrierLayout():loadExactCarrierLayout(),
  evidence=analyzeCarrierCandidate(room,sourceRig,receiverRig,receiverProof,receiverScope),endpoint=analyzeCarrierEndpointSweeps(room,sourceRig,receiverRig,evidence);
 const repaired=evidence.installation.repairedCandidate??null;
 need(preRemovalSource()&&receiverCurrent()&&endpoint.allKnownEnvelopeClear&&!endpoint.fullSceneClearanceVerified&&!evidence.installation.receiverInstalledSeatAdmitted,'Known local transport geometry refused.');
 const receipt=Object.freeze({evidence,endpoint,fixtureOnly:true,productionMutationAvailable:false,
  actualInputVerified:false,installedSeatAdmitted:false,fullSceneClearanceVerified:false,visualIllustrationOnly:true});
 let sourceCurrent=preRemovalSource,reset=null,resetComplete=null;
 let topA=null,topB=null,support=null,transfer=null,body=null,closed=false,active=false,phase='prepared',segment=0,partial=0,steps=0,lastBody=null,lastTransfer=null,bodyIdentity=null,transferIdentity=null,seatAttached=false;
 const errors=[],issued=[];
 const track=n=>{issued.push({n,geometry:data(n,'geometry'),mat:data(n,'material')});return n;};
 function detachOwn(n){
  const parent=data(n,'parent');if(parent===null)return;
  // Never remove a foreign attachment or a group with an unowned child.
  need(childList(n).length===0&&childList(parent).filter(x=>x===n).length===1&&
   stock(parent,T.Object3D.prototype,'remove')&&stock(parent,T.Object3D.prototype,'dispatchEvent')&&stock(n,T.Object3D.prototype,'dispatchEvent'),
   'Local carrier cleanup encountered a foreign attachment or unsupported removal.');
  T.Object3D.prototype.remove.call(parent,n);
 }
 function cleanup(){
  if(closed)return false;closed=true;
  // Dispose exact originally allocated resources, never a currently
  // substituted foreign geometry/material or a foreign descendant.
  for(const {n,geometry,mat} of issued){
   try{detachOwn(n);}catch(e){errors.push(e);}
   try{T.BufferGeometry.prototype.dispose.call(geometry);}catch(e){errors.push(e);}
   try{T.Material.prototype.dispose.call(mat);}catch(e){errors.push(e);}
  }
  if(transfer?.parent===scene||candidate&&transfer?.parent===rec)try{detachOwn(transfer);}catch(e){errors.push(e);}
  if(receiverScope)try{need(receiverScope.release(),'Local receiver scope could not release its known slot.');}catch(e){errors.push(e);}
  if(errors.length)throw new AggregateError(errors,'Local carrier fixture cleanup failed.');return true;
 }
 try{
  topA=track(localTop(room.table('custom:25'),'Exact authored source worktop · local fixture only'));topB=track(localTop(room.table('custom:33'),'Exact authored receiver landing worktop · local fixture only'));
  support=track(new T.Mesh(new T.BoxGeometry(evidence.carrier.widthM,evidence.carrier.supportHeightM,evidence.carrier.depthM),new T.MeshStandardMaterial({color:0x8a8277,metalness:.12,roughness:.7})));
  support.name='Inferred passive support · material and retention unknown';support.position.y=evidence.carrier.supportHeightM/2;
 }catch(e){try{cleanup();}catch(q){throw new AggregateError([e,q],'Local carrier allocation failed.',{cause:e});}throw e;}
 try{
 const mapKeys=['map','lightMap','aoMap','emissiveMap','bumpMap','normalMap','displacementMap','roughnessMap','metalnessMap','alphaMap','envMap'];
 const ownStatic=[topA,topB,support].map(n=>({n,pose:identity(n),geometry:geometryStamp(n),mat:data(n,'material'),
  materialFields:[data(n.material,'version'),data(n.material,'visible'),data(n.material,'metalness'),data(n.material,'roughness'),...vec(data(n.material,'color'),['r','g','b']),...mapKeys.map(k=>data(n.material,k))]}));
 const staticCurrent=()=>ownStatic.every(r=>identityCurrent(r.pose)&&geometryCurrent(r.n,r.geometry)&&data(r.n,'material')===r.mat&&
  same([data(r.mat,'version'),data(r.mat,'visible'),data(r.mat,'metalness'),data(r.mat,'roughness'),...vec(data(r.mat,'color'),['r','g','b']),...mapKeys.map(k=>data(r.mat,k))],r.materialFields)&&
  r.mat.onBeforeCompile===T.Material.prototype.onBeforeCompile&&r.mat.onBeforeRender===T.Material.prototype.onBeforeRender);
 // Preserve exact source body's existing world pose at the reparent.
 const srcFrame=new T.Matrix4().fromArray(evidence.installation.sourceFrame),mounted=new T.Matrix4().fromArray(evidence.body.originalMountedPoseSourceLocal),
  initialWorld=world(payload),carrierHome=endpoint.waypointsM[0],base=srcFrame.clone().multiply(new T.Matrix4().makeRotationY(Math.PI/2)).setPosition(...carrierHome);
 const way=evidence.source.waypointsM.map(p=>new T.Vector3(...p).applyMatrix4(srcFrame).toArray());
 need(closeMatrix(initialWorld,srcFrame.clone().multiply(mounted)), 'Original mounted world frame differs.');
 // The final body datum is anchored exactly to the measured actual table
 // top and the existing nominal carrier support height + substrate bottom.
 const homeBody=[carrierHome[0],carrierHome[1]+evidence.carrier.padAboveSupportBaseM,carrierHome[2]];
 need(dist(homeBody,way.at(-1))<2e-7,'Nominal home source sweep and measured table datum differ.');way[way.length-1]=homeBody;
 const extraction=way,carry=endpoint.waypointsM.map(p=>p.slice()),bodyLocalFor=p=>base.clone().invert().multiply(initialWorld.clone().setPosition(...p));
 const transferFor=p=>base.clone().setPosition(...p);
 const sourcesCurrent=()=>sourceCurrent()&&receiverCurrent()&&identityCurrent(sceneId)&&(!receiverScope||receiverScope.current());
 function sceneCurrent(){
  try{return !closed&&sourcesCurrent()&&staticCurrent()&&
   (active?membership(scene,seatAttached?[sourceAnchor,receiverAnchor,topA,topB]:[sourceAnchor,receiverAnchor,topA,topB,transfer])&&data(transfer,'parent')===(seatAttached?rec:scene)&&membership(transfer,[support,body])&&
     identityCurrent(transferIdentity,true)&&identityCurrent(bodyIdentity,true)&&exactMatrix(data(transfer,'matrix'),lastTransfer)&&exactMatrix(data(body,'matrix'),lastBody)&&data(body,'parent')===transfer&&data(transfer,'matrixAutoUpdate')===false&&data(body,'matrixAutoUpdate')===false&&methods(transfer)&&methods(body):
    membership(scene,[sourceAnchor,receiverAnchor])&&[topA,topB,support].every(n=>n.parent===null));}catch{return false;}
 }
 function setFixed(n,value){need(!Object.hasOwn(n.matrix,'copy')&&n.matrix.copy===T.Matrix4.prototype.copy&&Object.getOwnPropertyDescriptor(n,'matrixAutoUpdate')?.writable&&
   Object.getOwnPropertyDescriptor(n,'matrixWorldNeedsUpdate')?.writable,'Unsafe local carrier fixed transform.');
  n.matrixAutoUpdate=false;T.Matrix4.prototype.copy.call(n.matrix,value);n.matrixWorldNeedsUpdate=true;need(exactMatrix(n.matrix,value),'Local carrier transform failed.');}
 function activate(actualBody,actualTransfer){
  need(!active&&phase==='prepared'&&sceneCurrent()&&actualBody?.isGroup&&actualTransfer?.isGroup&&actualBody.parent===null&&actualTransfer.parent===null&&
   membership(actualBody,actualMeshes)&&membership(actualTransfer,[])&&(!candidate||candidate.traveler.body===actualBody&&candidate.traveler.transfer===actualTransfer),'Exact original source body and local holder required.');
  transfer=actualTransfer;body=actualBody;lastTransfer=base.clone();lastBody=base.clone().invert().multiply(initialWorld);
  setFixed(transfer,lastTransfer);setFixed(body,lastBody);transferIdentity=identity(transfer);bodyIdentity=identity(body);
  transfer.add(support,body);scene.add(topA,topB,transfer);active=true;phase='extract';
  need(sceneCurrent()&&closeMatrix(world(body),initialWorld,2e-8),'Initial world pose did not survive the exact local reparent.');
  return true;
 }
 // Candidate only: original transport is unchanged. At the existing
 // landing the SAME support and body move together, first the bounded
 // shortest yaw rotation inside the prechecked radial envelope, then the
 // exact axis translations. The same group is reparented at the source
 // plate only after its world pose already matches the independent datum.
 const receiverFrame=repaired?new T.Matrix4().fromArray(evidence.installation.receiverFrame):null,
  receiverPath=repaired?.sourcePathLocalM??null,radial=Math.hypot(evidence.carrier.widthM/2,evidence.carrier.depthM/2)+.0005;
 const yaw=m=>Math.atan2(m.elements[8],m.elements[0]),turn=receiverFrame?Math.atan2(Math.sin(yaw(receiverFrame)-yaw(base)),Math.cos(yaw(receiverFrame)-yaw(base))):0;
 const seatSegments=receiverPath?[{kind:'rotation',length:Math.abs(turn)*radial},
  ...receiverPath.slice(1).map((b,i)=>({kind:'translation',a:receiverPath[i],b,length:dist(receiverPath[i],b)}))]:null;
 const plateMatrix=()=>receiverFrame.clone().multiply(new T.Matrix4().makeTranslation(...receiverPath.at(-1)));
 function readyForReceiver(t,r){
  return !!repaired&&phase==='receiver-contact'&&!seatAttached&&t===transfer&&r===rec&&sceneCurrent()&&closeMatrix(world(transfer),plateMatrix(),1e-9)&&
   closeMatrix(local(body),new T.Matrix4().makeTranslation(0,evidence.carrier.padAboveSupportBaseM,0),1e-7);
 }
 function startReceiverSeat(){
  need(repaired&&phase==='receiver-landing'&&sceneCurrent()&&resetComplete?.sourceMechanicsSettled&&
   seatSegments.every(q=>q.length>0)&&closeMatrix(world(transfer),base.clone().setPosition(...endpoint.waypointsM.at(-1)),1e-8)&&
   closeMatrix(local(body),new T.Matrix4().makeTranslation(0,evidence.carrier.padAboveSupportBaseM,0),1e-7),
   'Require exact current candidate, same carrier/body at existing landing, and original modeled source reset.');
  phase='receiver-seat';segment=0;partial=0;return true;
 }
 function receiverStep(distance){
  need(phase==='receiver-seat'&&distance<=.001&&sceneCurrent(),'Candidate source receiver path not current.');
  const q=seatSegments[segment];need(q&&partial>=0&&partial<q.length,'Invalid candidate path cursor.');
  partial=Math.min(q.length,partial+distance);
  const f=partial/q.length;
  if(q.kind==='rotation'){
   // Use the unchanged physical-size source/receiver bases. Their
   // original authored float transforms differ only by numerical rigid
   // basis roundoff; the final exact source frame defines the datum.
   lastTransfer=f===1?receiverFrame.clone().setPosition(...endpoint.waypointsM.at(-1)):
    base.clone().multiply(new T.Matrix4().makeRotationY(turn*f)).setPosition(...endpoint.waypointsM.at(-1));
  }else lastTransfer=receiverFrame.clone().multiply(new T.Matrix4().makeTranslation(...blend(q.a,q.b,f)));
  setFixed(transfer,lastTransfer);steps++;
  if(partial===q.length){
   segment++;partial=0;
   if(segment===seatSegments.length){
    phase='receiver-contact';
    need(readyForReceiver(transfer,rec)&&receiverScope.attach(transfer),'Actual current private receiver/source reparent refused.');
    seatAttached=true;lastTransfer=local(transfer);phase='receiver-seated';segment=0;
    need(closeMatrix(world(transfer),plateMatrix(),1e-9),'Exact existing carrier failed to preserve world pose at receiver datum.');
   }
  }
  need(sceneCurrent(),'Local candidate seat motion or private owner scope lost.');
  return Object.freeze({phase,padWorldM:world(body).elements.slice(12,15),carrierWorldM:world(transfer).elements.slice(12,15),steps,maxSampleM:.001,
   boundedNominalRotationArcM:q.kind==='rotation'?Math.min(distance,q.length):null,
   localNominalSeat:seatAttached,fullSceneClearanceVerified:false,installedSeatAdmitted:false,actualPhysicalInsertionVerified:false,operationQualified:false});
 }
 function step(distance){
  need(finite(distance)&&distance>0&&sceneCurrent()&&active,'Local carrier path not current.');
  if(phase==='receiver-seat')return receiverStep(distance);
  const extract=phase==='extract',move=phase==='carry';
  need(extract||move,'No active local carrier segment.');
  need(distance<=(extract?.001:.02),'Local carrier sample exceeds fixed stage spacing.');
  const path=extract?extraction:carry,a=path[segment],b=path[segment+1],length=dist(a,b);
  need(length>0&&partial>=0&&partial<=length,'Invalid local path cursor.');
  partial=Math.min(length,partial+distance);
  const at=blend(a,b,partial/length);
  if(extract){lastBody=bodyLocalFor(at);setFixed(body,lastBody);}
  else{lastTransfer=transferFor(at);setFixed(transfer,lastTransfer);}
  steps++;
  if(partial===length){segment++;partial=0;if(segment===path.length-1){segment=0;phase=extract?'source-home':'receiver-landing';}}
  need(sceneCurrent(),'Local carrier motion lost fixture integrity.');
  return Object.freeze({phase,padWorldM:world(body).elements.slice(12,15),carrierWorldM:world(transfer).elements.slice(12,15),steps,maxSampleM:extract?.001:.02,fullSceneClearanceVerified:false,installedSeatAdmitted:false});
 }
 // The one actual Remove reducer changes the fine offset to zero. Preserve
 // the exact parked source donor ONLY while the hypothetical bare-body
 // extraction is in progress. At its actual-front home support, the
 // native fixture alone advances the ordinary unmounted source.
 const stage=sourceRig.parts.stage,mouse=sourceRig.parts.mouse,stageAtRemoval=local(stage).elements.slice(),mouseAtRemoval=local(mouse).elements.slice();
 need(stage.name==='Stage_XY'&&mouse.name==='Multi_Mouse'&&stageAtRemoval.length===16&&mouseAtRemoval.length===16,'Exact source reset mechanisms absent.');
 const stageGoalZ=stageAtRemoval[14]-.00025,mouseGoalZ=mouseAtRemoval[14]-.0015;
 // The actual archived 90-degree pose carries a signed −1.5308085e−20m
 // fine-X residual from rotation of the −250µm alignment. Its ordinary
 // reset converges monotonically to zero. It is numerical, not a measured
 // travel or clearance tolerance. No other X/rotation may change.
 need(Math.abs(stageAtRemoval[12]+1.5308084989341914e-20)<1e-30,'Unexpected archived fine-X residual.');
 const homeLowerZ=.37-Math.hypot(evidence.carrier.widthM/2,evidence.carrier.depthM/2)-.0005;
 function resetDeviceCurrent(s){return s?.mounted===false&&s?.phase==='reset'&&s?.assembly?.revision===1&&s?.assembly?.input?.sampleId==='package-fanout-01'&&
  s?.offset?.length===2&&s.offset[0]===0&&s.offset[1]===0&&s?.grossOffset?.length===2&&s.grossOffset[0]===0&&s.grossOffset[1]===0&&s.turnDeg===90;}
 function sourceSample(){
  const s=local(stage).elements.slice(),m=local(mouse).elements.slice();
  need(s.every((v,i)=>i===12||i===14||Object.is(v,stageAtRemoval[i]))&&m.every((v,i)=>i===14||Object.is(v,mouseAtRemoval[i])),
   'Unexpected non-translation source reset mechanism movement.');
  const xs=s[12],zs=s[14],zm=m[14],ds=zs-stageAtRemoval[14],dm=zm-mouseAtRemoval[14];
  // The existing mechanism's positive bounded exponential interpolation is
  // monotone in the single remaining fine-Z coordinate. Multi Mouse has
  // the exact authored 6:1 source relation. No arbitrary transforms may
  // be refreshed or adopted under this proof.
  need(xs>=stageAtRemoval[12]-1e-30&&xs<=1e-30&&zs>=stageGoalZ-1e-12&&zs<=stageAtRemoval[14]+1e-12&&zm>=mouseGoalZ-1e-12&&zm<=mouseAtRemoval[14]+1e-12&&
    Math.abs(dm-6*ds)<=2e-12,'Actual source reset exceeded the known monotone stage/mouse translation.');
  const override=new Map([[stage,s],[mouse,m]]);
  need(preRemovalSource(override),'Source geometry or other mechanism changed during the actual reset.');
  return {xs,zs,zm,override};
 }
 function checkKnownResetEnvelope(sample){
  const e=observeCarrierSourceEnvelope(sourceRig),front=e.boundsM.max[2];
  // Every source descendant has only the exact stage or mouse monotone
  // local translation, with fixed relative poses; the union of its
  // indexed endpoint bounds encloses the continuous interpolation.
  // Carrier lies wholly beyond the conservative source front plane
  // (radial entire support envelope + .5mm margin), not just outside
  // a potentially misleading source mesh bounding-box void.
  need(front<homeLowerZ,'Actual source indexed reset envelope reaches the local carrier.');
  return {stageLocalXM:sample.xs,stageLocalZM:sample.zs,mouseLocalZM:sample.zm,sourceEnvelope:e,frontClearanceM:homeLowerZ-front};
 }
 function beginReset(s){
  need(!reset&&phase==='source-home'&&sceneCurrent()&&resetDeviceCurrent(s),'Require exact retained unmounted source and completed safe extraction.');
  const sample=sourceSample(),e=checkKnownResetEnvelope(sample);
  reset={device:s,samples:[Object.freeze({time:10000000,...e})],expected:sample.override,priorTime:10000000};
  sourceCurrent=()=>preRemovalSource(reset.expected);phase='source-resetting';
  need(sceneCurrent(),'Local actual source reset scene not current.');return true;
 }
 function observeReset(s,time){
  need(reset&&phase==='source-resetting'&&s===reset.device&&resetDeviceCurrent(s)&&Number.isSafeInteger(time)&&time>reset.priorTime,'Unexpected source reset sample or clock.');
  const sample=sourceSample(),e=checkKnownResetEnvelope(sample),prior=reset.samples.at(-1);
  need(sample.xs>=prior.stageLocalXM-1e-30&&sample.zs<=prior.stageLocalZM+1e-12&&sample.zm<=prior.mouseLocalZM+1e-12,'Source reset reversed direction.');
  reset.expected=sample.override;reset.priorTime=time;reset.samples.push(Object.freeze({time,...e}));
  need(sceneCurrent(),'Actual source reset changed scene ownership or visual geometry.');return true;
 }
 function finishReset(s){
  need(reset&&phase==='source-resetting'&&s===reset.device&&resetDeviceCurrent(s)&&sceneCurrent(),'Source reset state changed.');
  const last=reset.samples.at(-1);
  need(reset.samples.length>=3&&Math.abs(last.stageLocalXM)<=1e-30&&Math.abs(last.stageLocalZM-stageGoalZ)<=1e-9&&Math.abs(last.mouseLocalZM-mouseGoalZ)<=1e-9&&
   Math.abs(reset.samples[0].stageLocalZM-last.stageLocalZM)>.000249&&Math.abs(reset.samples[0].mouseLocalZM-last.mouseLocalZM)>.001499,'Actual source reset did not reach its own neutral coordinate.');
  // Refresh only after the complete exact source movement witness above.
  // Re-evaluate actual post-reset stock triangles, not old endpoint masks,
  // across every complete conservative source/receiver/registered-row
  // pickup and landing sweep before any further illustration movement.
  const post=analyzeCarrierEndpointSweeps(room,sourceRig,receiverRig,evidence);
  need(post.allKnownEnvelopeClear&&!post.fullSceneClearanceVerified&&post.knownDonorTriangles===66191,'Actual post-reset known endpoint envelope refused.');
  sourceCurrent=sourceStamp(sourceAnchor,new Set(actualMeshes));
  resetComplete=Object.freeze({sourceMechanicsSettled:true,actualUnchangedAdvanceCalls:reset.samples.length-1,
    samples:Object.freeze(reset.samples.slice()),stageGoalLocalZM:stageGoalZ,mouseGoalLocalZM:mouseGoalZ,carrierLowerConservativeSourceZM:homeLowerZ,
    minimumConservativeFrontClearanceM:Math.min(...reset.samples.map(q=>q.frontClearanceM)),postResetEndpoint:post,
    actualHardwareTimingVerified:false,operationQualified:false,fullSceneClearanceVerified:false});
  phase='source-ready-to-carry';need(sceneCurrent(),'Restamped current unmounted source scene refused.');return resetComplete;
 }
 function startCarry(){need(sceneCurrent()&&phase==='source-ready-to-carry'&&resetComplete?.sourceMechanicsSettled,'Carrier cannot leave before actual modeled source reset and endpoint recheck.');phase='carry';segment=0;partial=0;return true;}
 return Object.freeze({receipt,scene,sourceRoot:root,sourceBody:payload,current:sceneCurrent,activate,step,beginReset,observeReset,finishReset,startCarry,startReceiverSeat,readyForReceiver,cleanup,
  report:()=>Object.freeze({phase,steps,visible:active&&!closed,fixtureOnly:true,fullSceneClearanceVerified:false,installedSeatAdmitted:false,actualPhysicalTransportVerified:false,
   bodyUuid:body?.uuid??null,carrierUuid:transfer?.uuid??null,supportUuid:support.uuid,
   sourceMechanicsHeldAtPreRemovalPose:phase==='extract'||phase==='source-home',sourceMechanicsSettled:resetComplete!==null,resetEvidence:resetComplete,receipt,
   ...(repaired?{candidateOwnerScope:true,localNominalSeat:seatAttached&&sceneCurrent(),sameSupportCarrier:true,nominalTurnRad:turn,actualPhysicalInsertionVerified:false,operationQualified:false}: {})}),
  resources:()=>Object.freeze({support,topA,topB})});
 }catch(e){try{cleanup();}catch(q){throw new AggregateError([e,q],'Local carrier fixture preflight and cleanup failed.',{cause:e});}throw e;}
}
