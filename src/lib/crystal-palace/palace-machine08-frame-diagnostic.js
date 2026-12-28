// One bounded nominal original 08-01 source diagnostic per existing
// ordinary submitted-frame callback. No draw, input, GPU/upload or complete
// scene/visibility claim. Unsupported current high/covered source is unknown.
import {describePalaceGltfOriginal08_01,observePalaceGltfOriginal08_01Bound} from './gltf-source-root-provenance.js';
import {observeWorkingDetailNominalAnchor,observeWorkingDetailResting08Source} from './working-detail.js';
import {observeRestReceiptIdentities} from './working-08-01-rest-source.js';
import {inspectNominalStockLocalTransform} from './original-08-01-nominal-source.js';
import {sourcePathToRoot,sourceOwn} from './scene-source-membership.js';
const scope='original-08-01-nominal-callback-diagnostic-only';
const limits={completeScene:false,renderedVisibilityVerified:false,actualUploadVerified:false,inputAuthority:false,operationQualified:false};
const planRow=Object.freeze([9.26,2.0217,.34,.35,-.11920999999999982,1.4300000000000002,.9]);
const modelSha='50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c';
const exact=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i]);
const finite=a=>Array.isArray(a)&&a.every(Number.isFinite);
const near=(a,b,tol)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<=tol);
const integer=n=>Number.isSafeInteger(n)&&n>0;
export function createMachine08FrameDiagnostic(T,scene,identify,{replacementQA=false}={}){
 let frameOwner=null,targets=null,gltf=null,detail=null,initialRow=null,active=null;
 function bind(kind,value){
  if(!value||typeof value!=='object')return false;
  if(kind==='frame'&&frameOwner===null)frameOwner=value;
  else if(kind==='targets'&&targets===null)targets=value;
  else if(kind==='gltf'&&gltf===null)gltf=value;
  else if(kind==='detail'&&detail===null)detail=value;
  else if(kind==='plan'&&initialRow===null&&exact(value,planRow))initialRow=Object.freeze(value.slice());
  else return false;return true;
 }
 function world(node){
  const chain=sourcePathToRoot(node,scene);if(!chain)return null;
  const m=new T.Matrix4();
  for(const n of chain.slice().reverse()){
   const q=inspectNominalStockLocalTransform(T,n,n===scene?frameOwner:null);if(!q||!q.visible)return null;
   m.multiply(new T.Matrix4().fromArray(q.matrix));
  }return m;
 }
 const endpoints=(center,m)=>[.04,0].map(d=>new T.Vector3(center[0]-.265,center[1]+.157,center[2]+.038+d).applyMatrix4(m).toArray());
 function corridor(){
  if(!initialRow)return {kind:'unknown',reason:'original-installed-plan-unavailable'};
  const current=detail?observeWorkingDetailNominalAnchor(detail,scene):null;
  if(!detail||!current)return {kind:'unknown',reason:'working-detail-source-unavailable'};
  if(current.status==='pre-anchor'){
   const [x,z,,,yaw,,base]=initialRow,m=new T.Matrix4().makeRotationY(yaw).setPosition(x,base,z);
   return {kind:'nominal-plan-pre-anchor',row:initialRow,points:endpoints([0,0,0],m),currentAnchor:false,sourceSurfaceContact:false};
  }
  if(current?.status!=='current')return {kind:'unknown',reason:'current-native-anchor-unavailable'};
  const q=current.source,{anchor,group,installed,placement}=q;
  if(q.sourceSha!==modelSha||!exact(placement.row,initialRow)||!finite(q.basis)||q.basis.length!==16||!finite(q.localCenter)||q.localCenter.length!==3)return {kind:'unknown',reason:'current-native-source-or-installed-row-changed'};
  const m=world(anchor),source=world(installed),g=inspectNominalStockLocalTransform(T,group);
  if(!m||!source||!g||!g.visible||!near(g.matrix,q.expectedGroup,1e-9))return {kind:'unknown',reason:'current-native-anchor-or-group-frame-unavailable'};
  const expected=source.multiply(new T.Matrix4().fromArray(q.basis)),row=placement.row;
  const bottom=new T.Vector3(...q.localCenter).applyMatrix4(m),yaw=Math.atan2(m.elements[8],m.elements[0]);
  const rotation=new T.Matrix4().makeRotationY(row[4]).elements;
  if(!near(m.elements,expected.elements,1e-9)||bottom.distanceTo(new T.Vector3(row[0],row[6],row[1]))>=.0001||
     Math.abs(Math.atan2(Math.sin(yaw-row[4]),Math.cos(yaw-row[4])))>=1e-5||
     ![0,1,2,4,5,6,8,9,10].every(i=>Math.abs(m.elements[i]-rotation[i])<1e-5))return {kind:'unknown',reason:'current-native-installed-frame-mismatch'};
  return {kind:'current-anchor-nominal-segment',row,points:endpoints(q.localCenter,m),anchor:identify(anchor),group:identify(group),
    installed:identify(installed),claim:identify(q.claimIdentity),sourceSha:q.sourceSha,anchorWorld:m.toArray(),localCenter:q.localCenter,
    currentAnchor:true,sourceSurfaceContact:false};
 }
 function masks(camera){
  if(Object.getPrototypeOf(camera??{})===T.PerspectiveCamera.prototype){
    const m=sourceOwn(sourceOwn(camera,'layers'),'mask');return Number.isInteger(m)&&m===(m|0)&&m!==0?[m]:null;
  }
  if(Object.getPrototypeOf(camera??{})!==T.ArrayCamera.prototype)return null;
  const a=sourceOwn(camera,'cameras');if(!Array.isArray(a)||a.length!==2||Reflect.ownKeys(a).length!==3)return null;
  const ms=[sourceOwn(a,'0'),sourceOwn(a,'1')].map(c=>Object.getPrototypeOf(c??{})===T.PerspectiveCamera.prototype?sourceOwn(sourceOwn(c,'layers'),'mask'):null);
  return ms.every(m=>Number.isInteger(m)&&m===(m|0)&&m!==0)?ms:null;
 }
 function capture(camera){
  const layers=masks(camera),c=corridor();
  if(!layers)return {available:false,reason:'actual-camera-layer-masks-unavailable'};
  const q=gltf&&targets?describePalaceGltfOriginal08_01(gltf,scene,targets):null;
  const source=q?{root:identify(q.root),cell:identify(q.cell),station:identify(q.station),mesh:identify(q.mesh),assetSha256:q.assetSha256,sourceIndices:q.sourceIndices,
    covered:q.covered,representations:q.representations,held:q.held,articulated:q.articulated,visibleFlags:q.visibleFlags,layerMasks:q.layerMasks,
    materialHook:q.materialHook,fragmentProbe:q.fragmentProbe}:null;
  let refusal=null,bound=null;
  if(!source)refusal='current-original-overview-unavailable';
  else if(source.covered)refusal='original-overview-covered';
  else if(source.representations!==1)refusal='multiple-or-high-overview-representations';
  else if(source.held||source.articulated)refusal='held-or-articulated-original-unavailable';
  else if(source.visibleFlags.some(v=>!v)||layers.some(m=>(m&source.layerMasks[5])===0))refusal='original-overview-hidden-or-layer-excluded';
  else if(source.materialHook!=='exact-stock-lamp-hook-chain')refusal='current-original-lamp-or-geometry-source-unavailable';
  else if(c.kind==='unknown')refusal='current-nominal-corridor-unavailable';
  else{
   const result=observePalaceGltfOriginal08_01Bound(gltf,scene,targets,...c.points,layers.reduce((a,b)=>a|b,0));
   if(!result||result.object!==q.mesh)refusal='current-original-nominal-bound-unavailable';
   else bound={positions:result.positions,indexReferences:result.indexReferences,triangles:result.triangles,worldMatrix:result.worldMatrix,worldBox:result.worldBox,
      materialHook:result.materialHook,fragmentProbe:result.fragmentProbe,far:c.currentAnchor?result.far:null,
      nominalPlanSeparated:c.currentAnchor?null:result.far};
  }
  const replacement=()=>{
   if(!source||!source.covered)return {bound:null,reason:'original-not-currently-covered'};
   if(c.currentAnchor!==true)return {bound:null,reason:'current-native-corridor-unavailable'};
   const r=observeWorkingDetailResting08Source(detail,scene),ids=observeRestReceiptIdentities(r);
   if(!r||!ids||r.lampChainVerified!==true||ids.station!==q.station)return {bound:null,reason:'current-authenticated-resting-replacement-unavailable'};
   const home=ids.registeredPlacement?.homeDelta,delta=ids.registeredPlacement?.registeredDelta;
   if(!exact(home,delta))return {bound:null,reason:'replacement-registered-placement-moved'};
   if(layers.some(m=>!(m&ids.anchorMask)||!(m&ids.groupMask)||ids.rows.some(row=>row.visible&&!(m&row.mask))))return {bound:null,reason:'replacement-eye-layer-excluded'};
   const box=new T.Box3(new T.Vector3(...r.nominalWorldBox.slice(0,3)),new T.Vector3(...r.nominalWorldBox.slice(3)));
   const short=new T.Box3().setFromPoints(c.points.map(p=>new T.Vector3(...p))).expandByScalar(1e-7);
   return {bound:{...r,anchor:identify(ids.anchor),group:identify(ids.group),station:identify(ids.station),anchorMask:ids.anchorMask,groupMask:ids.groupMask,anchorWorld:ids.anchorWorld,groupWorld:ids.groupWorld,groupLocal:ids.groupLocal,registeredPlacement:ids.registeredPlacement,
     rows:ids.rows.map(row=>({...row,object:identify(row.object),geometry:identify(row.geometry),material:identify(row.material)})),far:!box.intersectsBox(short)},reason:null};
  };
  return {available:true,source,corridor:c,cameraMasks:layers,bound,refusal,...(replacementQA?{replacement:replacement()}:{})};
 }
 function begin(token){if(active||!token)return false;active={token,samples:[]};return true;}
 function sample(token,stage,camera){
  if(!active||active.token!==token||['before','after','return'][active.samples.length]!==stage)return false;
  let observation;try{observation=capture(camera);}catch{observation={available:false,reason:'original-source-capture-unavailable'};}
  active.samples.push({stage,observation});return true;
 }
 function finish(token,completed,contract){
  if(!active||active.token!==token)return null;const {samples}=active;active=null;
  const frameContractCompleted=completed===true&&contract?.ok===true&&integer(contract.epoch)&&integer(contract.renderFrame);
  const q=samples[0]?.observation,all=samples.length===3&&samples.every(s=>s.observation.available===true);
  const stable=all&&samples.slice(1).every(s=>JSON.stringify(s.observation)===JSON.stringify(q));
  const layers=frameContractCompleted&&Array.isArray(contract.views)&&q?.cameraMasks?exact(q.cameraMasks,contract.views.map(v=>v.layers)):false;
  const diagnosticCaptured=frameContractCompleted&&stable&&layers;
  const replacementDiagnosticCaptured=replacementQA&&diagnosticCaptured&&q?.replacement!==undefined;
  const nominalRestingReplacementBoundVerified=replacementDiagnosticCaptured&&q.corridor.currentAnchor===true&&q.replacement.bound!==null&&q.replacement.reason===null;
  const nominalOverviewBoundVerified=diagnosticCaptured&&q.corridor.currentAnchor===true&&q.bound!==null&&q.refusal===null;
  return {scope,...limits,frameContractCompleted,epoch:frameContractCompleted?contract.epoch:null,renderFrame:frameContractCompleted?contract.renderFrame:null,
    diagnosticCaptured,nominalOverviewBoundVerified,far:nominalOverviewBoundVerified?q.bound.far:null,
    ...(replacementQA?{replacementDiagnosticCaptured,nominalRestingReplacementBoundVerified,replacementFar:nominalRestingReplacementBoundVerified?q.replacement.bound.far:null}:{}),
    stages:samples,reason:!frameContractCompleted?'normal-frame-unavailable':!all?'source-samples-unavailable':!stable?'source-samples-changed':!layers?'actual-frame-layer-mismatch':q.refusal??(q.corridor.currentAnchor===true?'current-original-nominal-bound':'pre-anchor-plan-diagnostic-only')};
 }
 return Object.freeze({bind,begin,sample,finish});
}
