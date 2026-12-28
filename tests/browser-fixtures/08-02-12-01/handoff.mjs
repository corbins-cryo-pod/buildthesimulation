// Actual isolated browser scene fixture: one real stock native source and
// one verified stock V12 donor. No production route, v2 custody, hardware
// measurement, hand/force, optics or physical retention authority.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {detailedModel,MODEL_SHA256} from '../../../public/equipment-prototypes/08-02/current/model-asset.mjs';
import {createNativeRig,createBrowserFixtureNativeSourceTransfer} from '../../../public/equipment-prototypes/08-02/current/native-rig.mjs';
import {verifyStereoExhibit,loadVerifiedStereoDonor} from '../../../public/equipment-prototypes/08-02/current/stereo-receiver-source.mjs';
import {createStereoReceiverRig} from '../../../public/equipment-prototypes/08-02/current/stereo-receiver-rig.mjs';
import {exactRawSha256} from '../../../public/equipment-prototypes/08-02/current/coupon-inspection-handoff.mjs';
import {loadExactCarrierLayout,loadRepairedCarrierLayout,nominalDonorFrame} from '../../helpers/workpiece-carrier-candidate.mjs';
import {createPlacement,sha} from '../12-01/placement.mjs';
import {makeCamera,currentSourceRay,projectedSourcePoint,hiddenIrisPoint} from '../12-01/actual-source-ray-utilities.mjs';
import {mintBrowserFixtureBinding,armBrowserRemoval,browserBindingReport,retireBrowserBinding,exactFixtureRawDigests} from './browser-authority.mjs';
const QA='/__qa-handoff__/',REVISED='/equipment-revised/12-01/ZEISS-Discovery-V12-Interactive.html',WORKING='/simulations/crystal-palace/working-models/12-01.glb.gz';
const mountedDigest='c2eedcf52c566162d8e60d5fb01f5ea846dd983cdd75658628c11ce6e7cc5d98',unmountedDigest='4e23cc71d52cfc2d52bf7669cfa790cfeff980a1fdae48ec5d084c380188de50';
const need=(p,msg)=>{if(!p)throw Error(msg);},near=(a,b,t=2e-8)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=t;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),byId=id=>document.getElementById(id),rect=e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
const mode=document.querySelector('meta[name="bts-handoff-mode"]')?.content??'candidate';
need(['candidate','original-row'].includes(mode),'Unknown isolated fixture mode.');
const isCandidate=mode==='candidate',stageEl=byId('stage'),statusEl=byId('status'),stateEl=byId('state');
let scene,renderer,canvas,gl,camera,sourceRoot,receiverRoot,sourceRig,receiverRig,receiverOwner,placement,proof,sourceAnchor,receiverAnchor,environment;
let receiverCameraTag=null;
let binding,source,archivedRaw,expectedRaw,initialRefs=[],initialFingerprint=null,finalFingerprint=null,supportRef=null,workpieceBody=null,carrierRef=null;
let ready=false,busy=false,inert=false,disposed=false,fatal=null,phase='loading',view='source',frame=0,epoch=0,lastT=null,rafId=0,pendingRay=null;
let originalDraw,originalDirect,glOwn,sourceObserver=null,draws=[],latest=null,lastStep=null,motion=null,carryCount=0,midPaused=false;
let candidateReceipt=null,commitReceipt=null,resetReceipt=null,closeReceipt=null,rootEvidence=null;
const steps=[],mechanics=[],events=[],losses=[],resourceCounts=new Map(),donorResources=new Set(),bodyRefs=new Set(),receiverSet=new Set(),receiverReticleSet=new Set();
const worldVec=v=>new T.Vector3(...v),viewPoint=(p)=>new T.Vector3().fromArray(p);
const track=(o,kind)=>{if(!o||resourceCounts.has(o))return;const r={kind,uuid:o.uuid,count:0};resourceCounts.set(o,r);o.addEventListener('dispose',()=>r.count++);};
const trackDonor=(root,kind)=>root.traverse(n=>{if(n.isMesh){donorResources.add(n.geometry);track(n.geometry,kind+'-geometry');for(const m of Array.isArray(n.material)?n.material:[n.material]){donorResources.add(m);track(m,kind+'-material');}}});
function log(kind,extra={}){events.push({seq:events.length+1,time:performance.now(),kind,phase,frame,epoch,...extra});need(events.length<1200,'Unexpected input log growth.');}
async function response(path){
 const url=new URL(path,location.href),r=await fetch(url.href,{credentials:'omit',cache:'no-store',redirect:'error'});
 need(r.ok&&r.url===url.href,'Exact isolated asset refused: '+path);return r;
}
async function bytes(path){return new Uint8Array(await (await response(path)).arrayBuffer());}
const pinnedRead=p=>bytes(QA+p);
function cleanGraph(root){
 if(!root)return;const geos=new Set(),mats=new Set();root.traverse(n=>{if(n.isMesh){geos.add(n.geometry);for(const m of Array.isArray(n.material)?n.material:[n.material])mats.add(m);}});
 root.removeFromParent();
 for(const g of geos)if((resourceCounts.get(g)?.count??0)===0)g.dispose();
 for(const m of mats)if((resourceCounts.get(m)?.count??0)===0)m.dispose();
}
function place(room,id,root){
 const box=new T.Box3().setFromObject(root,true),m=nominalDonorFrame(room,id,box),anchor=new T.Group();
 anchor.name=id+' · disposable exact metric owner frame';anchor.matrixAutoUpdate=false;anchor.matrix.copy(m);anchor.add(root);scene.add(anchor);return anchor;
}
function healthy(){
 try{return ready&&!inert&&!disposed&&document.visibilityState==='visible'&&canvas?.isConnected&&renderer?.domElement===canvas&&renderer.getContext()===gl&&!gl.isContextLost()&&sourceRoot.parent===sourceAnchor&&receiverRoot.parent===receiverAnchor;}
 catch{return false;}
}
function currentFrame(){
 return healthy()&&!busy&&latest?.serial===frame&&latest?.epoch===epoch&&latest.contextHealthy===true&&latest.view===view&&latest.phase===phase&&
   (binding===undefined||browserBindingReport(binding).raw===expectedRaw);
}
function canvasPoint(x,y){return document.elementFromPoint(x,y)===canvas;}
function sourceBodyCenter(){
 if(workpieceBody?.parent)return workpieceBody.getWorldPosition(new T.Vector3());
 if(sourceRig?.payload?.parent)return sourceRig.payload.getWorldPosition(new T.Vector3());
 return new T.Box3().setFromObject(sourceRoot,true).getCenter(new T.Vector3());
}
// Fit only the ordinary paused mid-route inspection camera. The metric
// geometry stays untouched, and neither movement nor any other view changes.
function fitCarryInspectionCamera(c,p,body,support){
 const bounds=new T.Box3().setFromObject(support,true).union(new T.Box3().setFromObject(body,true));
 need(!bounds.isEmpty()&&[...bounds.min.toArray(),...bounds.max.toArray()].every(Number.isFinite),'Actual carrier inspection bounds unavailable.');
 c.updateMatrixWorld(true);
 const right=new T.Vector3().setFromMatrixColumn(c.matrixWorld,0),up=new T.Vector3().setFromMatrixColumn(c.matrixWorld,1),
  back=new T.Vector3().setFromMatrixColumn(c.matrixWorld,2),proj=c.projectionMatrix.elements,margin=.88,corners=[];
 need([proj[0],proj[5],c.near].every(x=>Number.isFinite(x)&&x>0),'Invalid actual inspection projection.');
 // Retain the existing pad target and camera direction. Solve a distance
 // against every conservative actual world AABB corner with a 6% border.
 let distance=0;
 for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
  const corner=new T.Vector3(x,y,z),rel=corner.clone().sub(p),depth=back.dot(rel);corners.push(corner);
  distance=Math.max(distance,depth+Math.abs(right.dot(rel))*proj[0]/margin,depth+Math.abs(up.dot(rel))*proj[5]/margin,depth+2*c.near);
 }
 need(Number.isFinite(distance)&&distance>0,'Actual inspection fit distance unavailable.');
 c.position.copy(p).addScaledVector(back,distance);c.lookAt(p);c.updateMatrixWorld(true);
 need(corners.every(v=>{const q=v.clone().project(c);return [q.x,q.y,q.z].every(Number.isFinite)&&Math.abs(q.x)<=margin+1e-9&&Math.abs(q.y)<=margin+1e-9&&q.z>=-1&&q.z<=1;}),'Actual carrier inspection bounds do not fit the viewport.');
}
function cameraFor(){
 if(view==='coarse'||view==='marker'){
  // Select the actual source view once. Reticle motion itself must not
  // re-aim the viewer or create a moving-camera witness.
  const tag=view+':'+canvas.width+'x'+canvas.height;
  if(camera&&receiverCameraTag===tag)return camera;
  receiverCameraTag=tag;
  return makeCamera(placement,receiverRoot,view,canvas.width,canvas.height);
 }
 receiverCameraTag=null;
 const p=sourceBodyCenter(),c=new T.PerspectiveCamera(42,canvas.width/canvas.height,.0005,100);
 if(view==='source'){
  const off=sourceRoot.localToWorld(new T.Vector3(.105,.27,.46));c.position.copy(off);c.lookAt(p);
 }else if(view==='carrier'){
  // During original donor extraction keep the viewer outside its known
  // front enclosure rather than inside the machine. After it clears the
  // donor, follow the same unscaled metric body with a detached camera.
  // These are viewing cameras, not a second object or physical hand.
  const local=sourceRoot.worldToLocal(p.clone());
  if((phase==='extraction-ready'||phase==='extract')&&local.z<.35)c.position.copy(sourceRoot.localToWorld(new T.Vector3(.105,.27,.46)));
  else c.position.copy(p).add(new T.Vector3(.072,.061,.09));
  c.lookAt(p);
  if(phase==='carry-inspection'){
   need(!motion&&midPaused&&carryCount===500&&carrierRef?.parent===scene&&supportRef?.parent===carrierRef&&workpieceBody?.parent===carrierRef&&refsIntact(),'Exact paused carrier inspection owner unavailable.');
   fitCarryInspectionCamera(c,p,workpieceBody,supportRef);
  }
 }else{
  c.fov=25;c.updateProjectionMatrix();c.position.copy(placement.stance(3,1.40));c.lookAt(p);
 }
 c.updateMatrixWorld(true);return c;
}
function adjustCanvas(){
 const [, ,w,h]=rect(stageEl),width=Math.round(w),height=Math.round(h);need(width>0&&height>0&&width<=1800&&height<=1500,'Invalid actual fixture canvas.');
 if(canvas.width!==width||canvas.height!==height){cancelRay('resize');renderer.setSize(width,height,false);epoch++;camera=cameraFor();}
}
function cancelRay(reason){if(!pendingRay)return;log('pointer-cancel',{reason,revision:receiverRig.report().state.revision});try{if(canvas.hasPointerCapture(pendingRay.id))canvas.releasePointerCapture(pendingRay.id);}catch{}pendingRay=null;}
const cameraSig=()=>[...camera.matrixWorld.elements,...camera.projectionMatrix.elements,...rect(canvas)];
const ctx=()=>({placement,root:receiverRoot,rig:receiverRig,owner:receiverOwner,camera,rect:rect(canvas)});
function refsIntact(){
 if(!initialRefs.length)return false;
 const n=workpieceBody?.parent?workpieceBody:sourceRig.payload;
 if(n.children.length!==7||!initialRefs.every(([m,g,a],i)=>n.children[i]===m&&m.geometry===g&&m.material===a))return false;
 const count=new Map(initialRefs.map(([m])=>[m,0]));scene.traverse(o=>{if(count.has(o))count.set(o,count.get(o)+1);});
 return [...count.values()].every(x=>x===1)&&(!workpieceBody||!workpieceBody.parent||sourceRig.payload.children.length===0)&&
  (!carrierRef||carrierRef.parent===null||carrierRef.children.length===2&&carrierRef.children[0]===supportRef&&carrierRef.children[1]===workpieceBody);
}
async function fingerprint(refs){
 const rows=[];
 for(const [n,g,m] of refs){
  const attrs=[];for(const [name,a] of Object.entries(g.attributes)){
   need(a.array&&ArrayBuffer.isView(a.array),'Unexpected accepted source attribute.');
   attrs.push([name,a.count,a.itemSize,await sha(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength))]);
  }
  const a=g.index.array;rows.push({mesh:n.uuid,geometry:g.uuid,material:m.uuid,name:n.name,position:n.position.toArray(),quaternion:n.quaternion.toArray(),scale:n.scale.toArray(),
   attrs,index:await sha(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)),appearance:[m.color.getHexString(),m.roughness,m.metalness,m.side,m.transparent,m.opacity,m.depthWrite]});
 }
 return rows;
}
function userSummary(){
 const r=receiverRig?.report()?.state,b=binding?browserBindingReport(binding):null;
 return {phase,view,fixtureMode:mode,sourceRevision:commitReceipt?.revision??(initialRefs.length?1:null),receiver:r??null,
  steps:steps.length,seedWrites:b?.seedWrites??0,removalWrites:b?.removalWrites??0,bodySame:initialRefs.length?refsIntact():null,
  actualInput:'Trusted fixture controls only; motion is bounded nominal illustration, not physical hand or force.',durableReceiverCustody:false};
}
function setButtons(){
 const h=healthy()&&!busy&&!motion,canReceiver=h&&phase==='mounted'&&view==='coarse';
 byId('open-fixture').disabled=!(h&&phase==='ready');
 for(const b of document.querySelectorAll('[data-view]'))b.disabled=!(h&&['mounted','ready','prepared','preflight-refused','receiver-seated'].includes(phase));
 byId('panel-coarse').disabled=!(h&&phase==='mounted'&&!isCandidate);
 byId('park-grid').disabled=!(h&&phase==='mounted'&&receiverRig.report().settled===true);
 byId('prepare-carrier').disabled=!(h&&phase==='mounted'&&receiverRig.report().state.reticle==='parked'&&receiverRig.report().settled===true);
 byId('remove-coupon').disabled=!(h&&phase==='prepared');
 byId('extract-body').disabled=!(h&&phase==='extraction-ready');
 byId('settle-source').disabled=!(h&&phase==='source-home');
 byId('carry-body').disabled=!(h&&phase==='source-ready-to-carry');
 byId('resume-carrier').disabled=!(h&&phase==='carry-inspection');
 byId('seat-body').disabled=!(h&&phase==='receiver-landing');
 byId('close-fixture').disabled=disposed||!renderer;
}
function publish(){setButtons();stateEl.textContent=JSON.stringify(userSummary(),null,1);statusEl.textContent=fatal??(busy?'Verifying exact source and current owner…':inert?'Closed or retired. No physical or durable receiver acceptance.':phase+' · '+view);}
function sourceCounts(){
 const b=workpieceBody?.parent?workpieceBody:sourceRig?.payload;
 return {sourcePayload:sourceRig?.payload?.children.length??null,bodyCount:b?.children.length??null,sourceRoots:scene?.children.map(n=>n.name)??[],
  sameMeshRefs:initialRefs.length?refsIntact():null,bodyUuid:workpieceBody?.uuid??null,carrierUuid:carrierRef?.uuid??null,supportUuid:supportRef?.uuid??null,
  attachedToReceiver:!!carrierRef&&carrierRef.parent===receiverRoot};
}
function captureBounds(){
 if(!canvas?.isConnected)return null;
 const r=rect(canvas),points=[];
 for(let y=0;y<16;y++)for(let x=0;x<24;x++){
  const px=Math.floor(r[0]+(x+.5)*r[2]/24),py=Math.floor(r[1]+(y+.5)*r[3]/16);
  if(px>=0&&py>=0&&px<innerWidth&&py<innerHeight&&document.elementFromPoint(px+.5,py+.5)===canvas)points.push([px,py]);
 }
 return {canvas:r,stage:rect(stageEl),root:rect(document.querySelector('.left')),scroll:[scrollX,scrollY],points,attached:true};
}
function audit(full=false){
 const b=binding?browserBindingReport(binding):null;
 return {ready,inert,disposed,fatal,busy,phase,view,frame,epoch,latest,mode,raw:b?.raw??null,expectedLiteralCurrent:b?b.raw===expectedRaw:null,binding:b,
  receiverState:receiverRig?.report()?.state??null,receiverSettled:receiverRig?.report()?.settled??null,sourceCounts:sourceCounts(),
  contextHealthy:!disposed&&!!gl&&!gl.isContextLost(),sameCanvas:renderer?.domElement===canvas,sameContext:renderer?.getContext()===gl,
  canvas:canvas?[canvas.width,canvas.height]:null,viewport:[innerWidth,innerHeight],rect:canvas?.isConnected?rect(canvas):null,captureBounds:captureBounds(),
  visible:document.visibilityState==='visible',canvasCount:document.querySelectorAll('canvas').length,iframeCount:document.querySelectorAll('iframe').length,
  steps:steps.length,carryCount,midPaused,losses:losses.slice(),cleanup:closeReceipt,rootEvidence,
  sourceWrites:source?.stats()?.writes??0,storageKeys:Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)),sessionKeys:Array.from({length:sessionStorage.length},(_,i)=>sessionStorage.key(i)),
  scope:'Actual disposable source Remove and same-body nominal visual carrier only; source v1 unmounted, no durable receiver seat, live Palace, physical, optical or XR authority.',
  productionMutationAvailable:false,durableReceiverCustody:false,actualPhysicalInsertionVerified:false,operationQualified:false,
  ...(full?{events:events.slice(),stepTrace:steps.slice(),mechanics:mechanics.slice(),candidateReceipt,commitReceipt,resetReceipt,initialFingerprint,finalFingerprint}: {})};
}
Object.defineProperty(window,'handoffQA',{value:Object.freeze({audit:()=>audit(false),full:()=>audit(true),project:key=>{
 if(!currentFrame()||phase!=='mounted'||view!==key||!['coarse','marker'].includes(key)||!isCandidate)return null;
 const q=projectedSourcePoint(ctx(),key,canvasPoint);return q&&latest.receiverDrawIds.includes(receiverRoot.getObjectByName(q.mesh)?.uuid)?q:null;
}}),writable:false,configurable:false});
function createEnvironment(){
 // Neutral fixture-only illumination. No additional scene geometry/root,
 // no source material replacement and no claim of real microscope light.
 // Three r182 derives cube face size from equirect width / 4. The
 // stock CubeUV shader requires at least a 16-texel face (LOD_MIN=4).
 // Keep the same authored normalized gradient; only its sampling changes.
 const width=128,height=64;
 const data=new Uint8Array(width*height*4);for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=(y*width+x)*4,v=Math.round(95+135*Math.sin(Math.PI*(y+.5)/height)+20*Math.cos(2*Math.PI*x/width));data.set([v,Math.min(255,v+3),Math.min(255,v+7),255],i);
 }
 const tex=new T.DataTexture(data,width,height,T.RGBAFormat);tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;track(tex,'fixture-illumination');return tex;
}
function installDrawObserver(){
 glOwn=Object.getOwnPropertyDescriptor(gl,'drawElements');originalDraw=gl.drawElements;originalDirect=renderer.renderBufferDirect;
 Object.defineProperty(gl,'drawElements',{configurable:true,writable:true,value:function(...args){
  const result=Reflect.apply(originalDraw,this,args);
  if(sourceObserver&&this===gl&&renderer.getRenderTarget()===null){sourceObserver.count++;sourceObserver.indices.push(args[1]);}
  return result;
 }});
 renderer.renderBufferDirect=function(cameraArg,sceneArg,geometry,material,object,group){
  const prior=sourceObserver,eligible=(bodyRefs.has(object)||receiverSet.has(object)||object===supportRef)&&object.geometry===geometry&&object.material===material&&sceneArg===scene&&cameraArg===camera&&renderer.getRenderTarget()===null;
  const before=renderer.info.render.calls,w=eligible?{count:0,indices:[]}:null;sourceObserver=w;
  try{const result=Reflect.apply(originalDirect,this,arguments);
   if(w&&w.count>0&&w.indices.every(n=>Number.isInteger(n)&&n>0)&&renderer.info.render.calls>before&&!gl.isContextLost())draws.push({mesh:object.uuid,geometry:geometry.uuid,material:material.uuid,count:w.count,indices:w.indices});
   return result;
  }finally{sourceObserver=prior;}
 };
}
function closeOwned(reason,trusted=false){
 if(disposed)return;disposed=true;inert=true;motion=null;cancelRay(reason);cancelAnimationFrame(rafId);
 const errors=[];const attempt=fn=>{try{fn();}catch(e){errors.push(String(e?.stack??e));}};
 const beforeCloseBinding=binding?browserBindingReport(binding):null;
 // Receiver-first retirement matches the exact approved same-body fixture;
 // keeper releases only its own carrier/mesh/material refs, never raw.
 attempt(()=>receiverRig?.dispose());attempt(()=>source?.close());attempt(()=>sourceRig?.dispose());
 attempt(()=>{for(const root of [sourceRoot,receiverRoot])cleanGraph(root);});
 attempt(()=>placement?.tableModel.dispose());
 // Any original donor resource detached by the known constructor remains
 // host owned. Dispose only undisposed originals, never foreign additions.
 for(const r of donorResources)if(resourceCounts.get(r)?.count===0)attempt(()=>r.dispose());
 attempt(()=>{sourceAnchor?.removeFromParent();receiverAnchor?.removeFromParent();});
 attempt(()=>{if(renderer&&originalDirect)renderer.renderBufferDirect=originalDirect;if(gl&&originalDraw){if(glOwn)Object.defineProperty(gl,'drawElements',glOwn);else delete gl.drawElements;}});
 attempt(()=>environment?.dispose());attempt(()=>renderer?.dispose());attempt(()=>canvas?.remove());
 attempt(()=>{if(binding)retireBrowserBinding(binding,reason);});
 const resources=Array.from(resourceCounts.values(),x=>({...x})),b=binding?browserBindingReport(binding):null;
 let originalBodySceneChildren=0;scene?.traverse(n=>{if(bodyRefs.has(n))originalBodySceneChildren++;});
 closeReceipt={reason,trusted,resources,errors,sourceRootDetached:sourceRoot?.parent===null,receiverRootDetached:receiverRoot?.parent===null,canvasDetached:canvas?!canvas.isConnected:true,
  travelerDetached:!workpieceBody||workpieceBody.parent===null||carrierRef?.parent===null,supportRetired:!supportRef||supportRef.parent===null||carrierRef?.parent===null,
  originalBodySceneChildren,originalBodyMeshesDetached:initialRefs.every(([n])=>n.parent===null),
  rawBeforeClose:beforeCloseBinding?.raw??null,rawAfterClose:b?.raw??null,seedWrites:b?.seedWrites??0,removalWrites:b?.removalWrites??0,durableReceiverCustody:false};
 phase='closed';if(errors.length){fatal='Actual fixture cleanup failed';console.error(fatal,errors);}publish();
}
function fail(e){fatal=String(e?.stack??e);log('fixture-failure',{message:fatal});console.error('Isolated same-body fixture failed',e);closeOwned('failure',false);}
function retire(reason,trusted=false){if(inert||disposed)return;log('retirement',{reason,trusted});closeOwned(reason,trusted);}
async function action(e,id,fn){
 if(!e.isTrusted||e.currentTarget!==byId(id)||e.currentTarget.disabled||!currentFrame())return;
 cancelRay('action');log('trusted-action',{action:id,trusted:true});busy=true;publish();
 try{await fn();}catch(err){fail(err);}finally{busy=false;epoch++;if(!disposed)publish();}
}
function stepOne(){
 if(!motion)return null;
 const prior=motion,limit=prior==='carry'?.02:.001,q=source.stepCarrierIllustration(limit);
 need(q.ok,q.notice??q.code);const next=q.carrierStep;need(next.steps===steps.length+1&&[next.padWorldM,next.carrierWorldM].every(a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)),'Actual bounded path ordinal/pose missing.');
 const prev=steps.at(-1)?.padWorldM??initialWorld;
 need(worldVec(prev).distanceTo(worldVec(next.padWorldM))<=limit+2e-7,'Actual source-body path discontinuity.');
 lastStep=next;
 if(prior==='carry')carryCount++;
 if(next.phase!==prior){
  motion=null;phase=next.phase;epoch++;if(next.phase==='receiver-seated')view='receiver';
 }else if(prior==='carry'&&carryCount===500&&!midPaused){midPaused=true;motion=null;phase='carry-inspection';epoch++;}
 return {prior,limit,next};
}
let initialWorld=null;
function tick(t){
 if(disposed||inert)return;
 if(!healthy()){if(gl?.isContextLost()){retire('actual-graphics-context-lost');return;}if(ready){retire('fixture-document-or-owner-lost');return;}}
 try{
  if(binding){const b=browserBindingReport(binding);if(!busy&&b.raw!==expectedRaw){retire('actual-storage-literal-changed');return;}if(!busy&&!b.leaseObservedActive){retire('actual-browser-lease-retired');return;}}
  adjustCanvas();const dt=lastT===null?0:Math.min(.25,Math.max(0,(t-lastT)/1000));lastT=t;
  const before=receiverRig.report();
  if(!before.settled&&dt>0)need(receiverRig.advance(receiverOwner,dt).ok,'Actual original V12 mechanical advance refused.');
  const sample=!busy?stepOne():null;
  if(initialRefs.length)need(refsIntact(),'Same original source references no longer exactly present.');
  camera=cameraFor();scene.updateMatrixWorld(true);draws=[];
  renderer.render(scene,camera);need(!gl.isContextLost(),'Actual renderer context lost during fixture.');
  frame++;
  const receiverDrawIds=draws.filter(x=>receiverSetHasId(x.mesh)).map(x=>x.mesh),bodyDraws=draws.filter(x=>bodyHasId(x.mesh));
  latest={serial:frame,rafTime:t,epoch,phase,view,contextHealthy:true,bodyDraws,receiverDrawIds,
   reticleDraws:receiverDrawIds.filter(id=>receiverReticleSet.has(id)).length,totalCalls:renderer.info.render.calls,totalTriangles:renderer.info.render.triangles,cameraMatrix:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray(),canvas:rect(canvas)};
  const after=receiverRig.report();
  if(!before.settled||after.state.reticle==='moving')mechanics.push({frame,rafTime:t,dt,state:after.state,reticleLocal:receiverRoot.getObjectByName('V12_TeachingCoupon').position.toArray(),reticleDraws:latest.reticleDraws,view,cameraMatrix:latest.cameraMatrix,projection:latest.projection});
  if(sample){
   need(bodyDraws.length>0&&refsIntact(),'Actual traveler was not submitted on its natural path frame.');
   const b=browserBindingReport(binding);need(b.raw===expectedRaw&&b.leaseObservedActive&&b.seedWrites===1&&b.removalWrites===1,'Actual custody literal/lock changed during path.');
   // Independent evidence consumes current stock scene matrices and the
   // actual complete seven mesh census as well as the private path receipt.
   // A submitted subset is not a claim that all parts were visually clear.
   const padMatrix=workpieceBody.matrixWorld.toArray(),carrierMatrix=carrierRef.matrixWorld.toArray(),supportMatrix=supportRef.matrixWorld.toArray();
   const bodyMeshRefs=workpieceBody.children.map(n=>({mesh:n.uuid,geometry:n.geometry.uuid,material:n.material.uuid}));
   need([padMatrix,carrierMatrix,supportMatrix].every(m=>m.length===16&&m.every(Number.isFinite))&&bodyMeshRefs.length===7&&
    worldVec(padMatrix.slice(12,15)).distanceTo(worldVec(sample.next.padWorldM))<=2e-7&&worldVec(carrierMatrix.slice(12,15)).distanceTo(worldVec(sample.next.carrierWorldM))<=2e-7,
    'Actual rendered scene pose differs from the current private path sample.');
   steps.push({ordinal:sample.next.steps,phase:sample.prior,nextPhase:sample.next.phase,maxSampleM:sample.limit,padWorldM:sample.next.padWorldM,carrierWorldM:sample.next.carrierWorldM,
    padMatrix,carrierMatrix,supportMatrix,bodyMeshRefs,rotationArcM:sample.next.boundedNominalRotationArcM??null,frame,rafTime:t,meshDraws:bodyDraws,meshSame:true,rawSame:true,sourceWriteCount:source.stats().writes,carrierUuid:carrierRef.uuid,supportUuid:supportRef.uuid,
    nominalOnly:true,operationQualified:false});
   need(steps.length<=1900,'Unexpected skipped/unbounded nominal path.');
   if(phase==='receiver-seated'){
    need(steps.length===1783&&sample.next.localNominalSeat===true&&carrierRef.parent===receiverRoot,'Actual terminal candidate pose/ordinal differs.');
    busy=true;fingerprint(initialRefs).then(p=>{if(disposed)return;const b=browserBindingReport(binding);need(same(p,initialFingerprint)&&refsIntact()&&b.raw===expectedRaw&&b.leaseObservedActive,'Original workpiece bytes/materials or actual current owner changed.');finalFingerprint=p;busy=false;epoch++;publish();}).catch(fail);
   }
  }
  if(mechanics.length>4000)throw Error('Unbounded original receiver motion.');
  publish();rafId=requestAnimationFrame(tick);
 }catch(e){fail(e);}
}
let receiverIds=new Set(),bodyIds=new Set();
const receiverSetHasId=id=>receiverIds.has(id),bodyHasId=id=>bodyIds.has(id);
async function main(){
 const data=await bytes(QA+'tests/fixtures/equipment-08-02-stereo-source-envelope.json');
 archivedRaw=new TextDecoder('utf-8',{fatal:true}).decode(data);need(await exactRawSha256(archivedRaw)===mountedDigest,'Exact archived source literal differs.');
 const room=loadExactCarrierLayout(),candidateRoom=loadRepairedCarrierLayout();
 scene=new T.Scene();scene.background=new T.Color(0xcbd2d2);environment=createEnvironment();scene.environment=environment;scene.environmentIntensity=1.5;
 sourceRoot=await detailedModel(new GLTFLoader(),{fetchAsset:path=>{need(path==='/equipment-prototypes/08-02/','Unknown original source donor.');return response(path);}});
 trackDonor(sourceRoot,'08-02-original');let sourceOriginalMeshCount=0;sourceRoot.traverse(n=>{if(n.isMesh)sourceOriginalMeshCount++;});
 sourceAnchor=place(room,'08-02',sourceRoot);sourceRig=createNativeRig(T,sourceRoot);
 sourceRoot.traverse(n=>{if(n.isMesh){track(n.geometry,'08-02-source');for(const m of Array.isArray(n.material)?n.material:[n.material])track(m,'08-02-source');}});
 const [html,gzip]=await Promise.all([bytes(REVISED),bytes(WORKING)]);proof=await verifyStereoExhibit(new TextDecoder('utf-8',{fatal:true}).decode(html),gzip);
 const handle=await loadVerifiedStereoDonor(T,new GLTFLoader(),proof,{disposeModel:cleanGraph});receiverRoot=handle.root;trackDonor(receiverRoot,'12-01-original');
 placement=await createPlacement(pinnedRead,receiverRoot,proof.proof);
 receiverRig=createStereoReceiverRig(T,handle);receiverRoot.traverse(n=>{if(n.isMesh)track(n.material,'12-01-owned-spot');});
 receiverAnchor=place(isCandidate?candidateRoom:room,'12-01',receiverRoot);receiverOwner=Symbol('actual disposable receiver fixture owner');
 need(receiverRig.acquire(receiverOwner).ok,'Exact actual receiver owner unavailable.');
 if(isCandidate)need(receiverAnchor.matrix.elements.every((v,i)=>near(v,placement.frame.elements[i])),'Exact V12 candidate frame differs.');
 receiverRoot.traverse(n=>{if(n.isMesh)receiverSet.add(n);});receiverIds=new Set([...receiverSet].map(n=>n.uuid));
 receiverRoot.getObjectByName('V12_TeachingCoupon').traverse(n=>{if(n.isMesh)receiverReticleSet.add(n.uuid);});
 need(receiverIds.size===170&&receiverReticleSet.size===33&&scene.children.length===2&&sourceAnchor.parent===scene&&receiverAnchor.parent===scene,'Exact distinct stock donor census differs.');
 rootEvidence={sourceModelSha256:MODEL_SHA256,sourceRoot:sourceRoot.uuid,receiverRoot:receiverRoot.uuid,receiverModel:proof.source.donorSha256,receiverGeometry:handle.geometry,
  sourceParses:1,receiverParses:1,sourceOriginalMeshCount,receiverMeshCount:receiverIds.size,receiverReticleMeshCount:receiverReticleSet.size,sourceFrame:sourceAnchor.matrix.toArray(),receiverFrame:receiverAnchor.matrix.toArray(),
  roomStations:room.p.audit.totalStations,mode,originalOwnerRow:room.row('12-01'),candidateOwnerRow:candidateRoom.row('12-01'),ownerMapChanged:false,neutralFixtureLighting:true,noDuplicateModel:true};
 renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:false});renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
 canvas=renderer.domElement;gl=renderer.getContext();canvas.tabIndex=0;canvas.setAttribute('aria-label','Actual isolated same-body source and receiver view');stageEl.append(canvas);
 renderer.setSize(Math.round(rect(stageEl)[2]),Math.round(rect(stageEl)[3]),false);camera=cameraFor();installDrawObserver();
 canvas.addEventListener('webglcontextlost',e=>{losses.push({trusted:e.isTrusted,actualLost:gl.isContextLost(),frame,steps:steps.length});retire('actual-graphics-context-lost',e.isTrusted);});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)retire('document-hidden');});window.addEventListener('pagehide',e=>retire('pagehide',e.isTrusted));
 canvas.addEventListener('pointerdown',e=>{
  if(!e.isTrusted||e.button!==0||!e.isPrimary||!currentFrame()||phase!=='mounted'||view!=='coarse'||!isCandidate||pendingRay||!canvasPoint(e.clientX,e.clientY))return;
  try{const q=currentSourceRay(ctx(),e.clientX,e.clientY,e.shiftKey);
  if(!q||!latest.receiverDrawIds.includes(q.mesh.uuid)){log('pointer-refused',{trusted:true});return;}
  pendingRay={id:e.pointerId,key:view,epoch,revision:receiverRig.report().state.revision,signature:cameraSig(),mesh:q.mesh,face:q.receipt.faceIndex,point:q.point.toArray(),action:q.receipt.action};
  canvas.setPointerCapture(e.pointerId);log('pointer-start',{trusted:true,mesh:q.mesh.uuid,face:q.receipt.faceIndex,action:q.receipt.action});}catch(err){fail(err);}
 });
 canvas.addEventListener('pointerup',e=>{
  if(!e.isTrusted||e.button!==0||!pendingRay||e.pointerId!==pendingRay.id)return;
  const p=pendingRay;pendingRay=null;try{if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);}catch{}
  try{const q=currentFrame()?currentSourceRay(ctx(),e.clientX,e.clientY,e.shiftKey):null;
  if(!q||p.key!==view||p.epoch!==epoch||p.revision!==receiverRig.report().state.revision||!same(p.signature,cameraSig())||q.mesh!==p.mesh||q.receipt.faceIndex!==p.face||!q.point.toArray().every((v,i)=>near(v,p.point[i]))||q.receipt.action!==p.action){log('pointer-refused',{trusted:true,reason:'stale-current-source-ray'});return;}
  const before=receiverRig.report().state,rr=receiverRig.operate(receiverOwner,q.receipt);need(rr.ok,rr.reason);log('actual-source-coarse',{trusted:true,action:q.receipt.action,before,result:receiverRig.report().state,mesh:q.mesh.name,face:q.receipt.faceIndex,horizontalM:q.horizontalM});epoch++;}catch(err){fail(err);}
 });
 canvas.addEventListener('lostpointercapture',()=>cancelRay('lost-pointer-capture'));
 for(const button of document.querySelectorAll('[data-view]'))button.addEventListener('click',e=>{if(!e.isTrusted||button.disabled||!currentFrame())return;cancelRay('view-change');receiverCameraTag=null;view=button.dataset.view;epoch++;log('view',{trusted:true,view});});
 byId('open-fixture').addEventListener('click',async e=>{
  if(!e.isTrusted||byId('open-fixture').disabled||!currentFrame())return;
  try{binding=mintBrowserFixtureBinding(e,{canvas,renderer,scene,sourceRig,receiverRig,receiverOwner,mountedRaw:archivedRaw});expectedRaw=archivedRaw;busy=true;log('trusted-action',{action:'open-fixture',trusted:true});publish();
   source=await createBrowserFixtureNativeSourceTransfer(sourceRig,archivedRaw,binding);need(!disposed&&healthy()&&source.stats().writes===0&&source.raw()===archivedRaw&&browserBindingReport(binding).leaseObservedActive,'Unexpected source fixture seed/restore or late owner.');
   initialRefs=sourceRig.payload.children.map(n=>[n,n.geometry,n.material]);need(initialRefs.length===7&&new Set(initialRefs.map(x=>x[1])).size===7&&new Set(initialRefs.map(x=>x[2])).size===3,'Exact accepted source body identity missing.');
   bodyIds=new Set(initialRefs.map(x=>x[0].uuid));initialRefs.forEach(([n,g,m])=>{bodyRefs.add(n);track(g,'accepted-body-geometry');track(m,'accepted-body-material');});
   need(refsIntact(),'Source accepted body not mounted exactly once.');initialWorld=sourceRig.payload.getWorldPosition(new T.Vector3()).toArray();initialFingerprint=await fingerprint(initialRefs);
   need(!disposed&&healthy()&&browserBindingReport(binding).raw===archivedRaw&&browserBindingReport(binding).leaseObservedActive&&refsIntact(),'Source changed during initial exact fingerprint.');phase='mounted';view='source';
  }catch(e){fail(e);}finally{busy=false;epoch++;if(!disposed)publish();}
 });
 byId('panel-coarse').addEventListener('click',e=>action(e,'panel-coarse',async()=>{const pre=receiverRig.report().state,r=receiverRig.panelCommand(receiverOwner,'coarse.up');need(r.ok,r.reason);log('virtual-panel-coarse',{trusted:true,before:pre,result:receiverRig.report().state});}));
 byId('park-grid').addEventListener('click',e=>action(e,'park-grid',async()=>{const before=receiverRig.report().state,r=receiverRig.transfer(receiverOwner,'park');log('reticle-transfer',{trusted:true,before,result:r});if(before.focusMm===9&&before.stageXmm===0&&before.stageYmm===0)need(r.ok,r.reason);else need(!r.ok,'Wrong service state admitted reticle park.');}));
 byId('prepare-carrier').addEventListener('click',e=>action(e,'prepare-carrier',async()=>{
  need(receiverRig.report().settled&&receiverRig.report().state.reticle==='parked'&&receiverRig.report().state.focusMm===9,'Receiver original source not service parked.');
  const q=await source.prepareCandidateCarrierIllustration(receiverRig,proof,receiverOwner);candidateReceipt=q;
  if(!isCandidate){need(!q.ok&&source.stats().writes===0&&source.raw()===archivedRaw,'Unsupported original row incorrectly admitted.');phase='preflight-refused';return;}
  need(q.ok,q.notice??q.code);need(q.carrier.receipt.evidence.installation.repairedCandidate.nominalSeatCandidate===true&&q.carrier.receipt.evidence.installation.repairedCandidate.actualInstalledSeatAdmitted===false,'Candidate fit evidence is not truthful.');
  phase='prepared';view='source';
 }));
 byId('remove-coupon').addEventListener('click',async e=>{
  if(!e.isTrusted||byId('remove-coupon').disabled||!currentFrame())return;
  try{need(armBrowserRemoval(binding,e),'Actual trusted Remove intent refused.');busy=true;log('trusted-action',{action:'remove-coupon',trusted:true});publish();
   const t=await source.prepareRemoval();need(t.ok,t.notice??t.code);const q=source.commit(t.ticket);need(q.ok,q.notice??q.code);commitReceipt=q;
   // Publish the actual reparent refs synchronously, before any await can
   // allow a natural RAF to inspect the now-empty source payload.
   expectedRaw=source.raw();
   const v=source.visual();workpieceBody=v.body;carrierRef=v.transfer;supportRef=carrierRef.children[0];need(carrierRef.children.length===2&&carrierRef.children[1]===workpieceBody&&carrierRef.parent===scene&&sourceRig.payload.children.length===0&&refsIntact(),'Source reparent did not preserve the same original body.');
   track(supportRef.geometry,'inferred-support-geometry');track(supportRef.material,'inferred-support-material');
   for(const child of scene.children.filter(n=>n!==sourceAnchor&&n!==receiverAnchor&&n!==carrierRef))if(child.isMesh){track(child.geometry,'fixture-table-cap-geometry');track(child.material,'fixture-table-cap-material');}
   need(workpieceBody.getWorldPosition(new T.Vector3()).distanceTo(worldVec(initialWorld))<=2e-7,'Actual reparent teleported original body.');
   need(expectedRaw.length===22055&&await exactRawSha256(expectedRaw)===unmountedDigest&&q.actualFixtureWriteCount===1&&q.exactReadback===true&&q.revision===1&&q.eventIndex===58&&q.programBankRevision===1,'Exact actual source Remove digest or replay differed.');
   const b=browserBindingReport(binding);need(!disposed&&healthy()&&b.raw===expectedRaw&&b.leaseObservedActive&&refsIntact(),'Actual source fixture lost during post-Remove digest check.');
   phase='extraction-ready';view='carrier';
  }catch(e){fail(e);}finally{busy=false;epoch++;if(!disposed)publish();}
 });
 byId('extract-body').addEventListener('click',e=>action(e,'extract-body',async()=>{need(source.report().carrierIllustration.phase==='extract','Carrier not at actual start.');motion='extract';phase='extract';view='carrier';}));
 byId('settle-source').addEventListener('click',e=>action(e,'settle-source',async()=>{const q=source.settleCarrierSourceIllustration();need(q.ok,q.notice??q.code);resetReceipt=q.resetEvidence;need(resetReceipt.actualUnchangedAdvanceCalls===16,'Ordinary original source reset differed.');phase='source-ready-to-carry';}));
 byId('carry-body').addEventListener('click',e=>action(e,'carry-body',async()=>{const q=source.startCarrierIllustration();need(q.ok,q.notice??q.code);motion='carry';phase='carry';view='carrier';}));
 byId('resume-carrier').addEventListener('click',e=>action(e,'resume-carrier',async()=>{need(midPaused&&source.report().carrierIllustration.phase==='carry','No exact paused nominal path.');motion='carry';phase='carry';view='carrier';}));
 byId('seat-body').addEventListener('click',e=>action(e,'seat-body',async()=>{const q=source.startCandidateSeatIllustration();need(q.ok,q.notice??q.code);motion='receiver-seat';phase='receiver-seat';view='carrier';}));
 byId('close-fixture').addEventListener('click',e=>{if(e.isTrusted&&!disposed)closeOwned('explicit-fixture-close',true);});
 ready=true;phase='ready';publish();rafId=requestAnimationFrame(tick);
}
main().catch(fail);
