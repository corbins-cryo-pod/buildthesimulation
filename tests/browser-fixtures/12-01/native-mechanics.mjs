// Isolated test-only mechanical exhibit. Import the original verified
// source modules, not the embedded exhibit app or a generic mirror.
// No specimen, storage, writer, live Palace owner, hand or optical model.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createPlacement,knownRayClear,sha,INPUTS} from './placement.mjs';

const BASE='/equipment-prototypes/08-02/current/';
const REVISION='/equipment-revised/12-01/ZEISS-Discovery-V12-Interactive.html';
const WORKING='/simulations/crystal-palace/working-models/12-01.glb.gz';
const need=(p,msg)=>{if(!p)throw Error(msg);};
const near=(a,b,t=1e-8)=>Math.abs(a-b)<=t;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const RECT=e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
const views=Object.freeze({
 overview:{name:null,stance:2,eye:1.64,fov:50},coarse:{name:'V12_CoarseFocus',stance:0,eye:1.64,fov:29},
 fine:{name:'V12_FineFocus',stance:1,eye:1.64,fov:29},zoom:{name:'V12_ZoomWheel',stance:2,eye:1.64,fov:29},
 hip:{name:'V12_HIPDisplay',stance:2,eye:1.64,fov:25},lamp:{name:'V12_LampSwitch',stance:2,eye:1.64,fov:26},
 'spot-face':{name:'V12_VirtualSpotFace',stance:2,eye:1.4,fov:25},'spot-barrel':{name:'V12_SpotBarrel',stance:2,eye:1.64,fov:27},
 'eye-left':{name:'V12_Eyepiece_L',stance:3,eye:1.64,fov:29},'eye-right':{name:'V12_Eyepiece_R',stance:3,eye:1.64,fov:29},
 marker:{name:'V12_TeachingCoupon',stance:3,eye:1.64,fov:27},iris:{name:'V12_IrisWheel',stance:2,eye:1.64,fov:28}
});
const names=['V12_FocusCarriage','V12_CoarseFocus','V12_FineFocus','V12_ZoomWheel','V12_HIPDisplay','V12_IrisWheel',
 'V12_LampSwitch','V12_VirtualSpotFace','V12_SpotBarrel','V12_Eyepiece_L','V12_Eyepiece_R','V12_TeachingCoupon','V12_ObjectPlate120'];
async function bytes(url){
 const expected=new URL(url,location.href);
 const r=await fetch(expected.href,{credentials:'omit',cache:'no-store',redirect:'error'});
 need(r.ok&&r.url===expected.href,'Exact local asset refused: '+url);
 return new Uint8Array(await r.arrayBuffer());
}
function modelDisposer(root){
 const geometry=new Set(),materials=new Set();
 root.traverse(n=>{if(n.isMesh){geometry.add(n.geometry);materials.add(n.material);}});
 root.removeFromParent();for(const g of geometry)g.dispose();for(const m of materials)m.dispose();
}
function under(n,parent){for(let q=n;q;q=q.parent)if(q===parent)return true;return false;}
function sourcePoint(root,name){
 if(!name)return new T.Box3().setFromObject(root,true).getCenter(new T.Vector3());
 const n=root.getObjectByName(name);need(n,'Actual source group missing: '+name);
 return new T.Box3().setFromObject(n,true).getCenter(new T.Vector3());
}
function visibleMesh(n,root){
 if(!n?.isMesh||!n.material||n.material.visible!==true)return false;
 for(let a=n;a;a=a.parent){if(a.visible!==true)return false;if(a===root)return true;}return false;
}
export function makeCamera(placement,root,key,width,height){
 need(views[key]&&width>0&&height>0,'Unknown actual source camera view.');
 const v=views[key],fov=(key==='overview'&&width/height<1.1)?64:v.fov,
  camera=new T.PerspectiveCamera(fov,width/height,.01,18);
 camera.position.copy(placement.stance(v.stance,v.eye));camera.lookAt(sourcePoint(root,v.name));camera.updateMatrixWorld(true);
 return camera;
}
function cssRay(camera,rect,x,y){
 if(!finite(x)||!finite(y)||rect[2]<=0||rect[3]<=0||x<rect[0]||x>=rect[0]+rect[2]||y<rect[1]||y>=rect[1]+rect[3])return null;
 const ndc=new T.Vector2(2*(x-rect[0])/rect[2]-1,1-2*(y-rect[1])/rect[3]);
 const r=new T.Raycaster();r.setFromCamera(ndc,camera);r.near=0;r.far=2;
 return r;
}
export function currentSourceRay({placement,root,rig,owner,camera,rect},x,y,reverse=false){
 const r=cssRay(camera,rect,x,y);if(!r)return null;
 const source=rig.observe(owner,r.ray.origin.toArray(),r.ray.direction.toArray(),reverse,0,2);
 if(!source?.ok)return null;
 const hit=r.intersectObject(root,true).find(h=>visibleMesh(h.object,root));
 if(!hit||hit.object.name!==source.meshName||hit.faceIndex!==source.faceIndex||
  hit.point.distanceTo(new T.Vector3(...source.pointWorldM))>1e-8||!knownRayClear(placement,r.ray.origin,hit.point))return null;
 return {receipt:source,mesh:hit.object,point:hit.point,origin:r.ray.origin,direction:r.ray.direction,distance:hit.distance,
  horizontalM:Math.hypot(hit.point.x-r.ray.origin.x,hit.point.z-r.ray.origin.z)};
}
function cssProject(v,camera,rect){
 const p=v.clone().project(camera);
 if(p.z< -1||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1)return null;
 return [Math.round(rect[0]+(p.x+1)*rect[2]/2),Math.round(rect[1]+(1-p.y)*rect[3]/2)];
}
// Read-only target finder. Select *only* a currently real exterior source
// ray; test clicks the returned CSS pixel, app independently re-acquires.
export function projectedSourcePoint(ctx,key,accept=()=>true){
 const n=ctx.root.getObjectByName(views[key]?.name);if(!n||key==='iris')return null;
 const candidates=[],meshes=[];
 n.traverse(o=>{if(visibleMesh(o,ctx.root))meshes.push(o);});
 for(const o of meshes){
  const a=o.geometry.attributes.position,idx=o.geometry.index,count=idx.count,step=Math.max(3,Math.floor(count/90/3)*3);
  for(let i=0;i+2<count;i+=step){
   const v=new T.Vector3();
   for(let k=0;k<3;k++)v.add(new T.Vector3().fromBufferAttribute(a,idx.getX(i+k)));
   const p=cssProject(v.multiplyScalar(1/3).applyMatrix4(o.matrixWorld),ctx.camera,ctx.rect);if(p)candidates.push(p);
  }
 }
 const seen=new Set();for(const p of candidates){
  if(seen.has(p.join(','))||!accept(p[0],p[1]))continue;seen.add(p.join(','));
  const hit=currentSourceRay(ctx,...p);
  if(hit?.receipt.controlNodeName===n.name&&under(hit.mesh,n))return {x:p[0],y:p[1],mesh:hit.mesh.name,face:hit.receipt.faceIndex,
   action:hit.receipt.action,control:n.name,horizontalM:hit.horizontalM,distanceM:hit.distance,pointM:hit.point.toArray()};
 }
 return null;
}
export function hiddenIrisPoint(ctx,accept=()=>true){
 const iris=ctx.root.getObjectByName('V12_IrisWheel');need(iris,'Missing original iris.');
 const pos=sourcePoint(ctx.root,'V12_IrisWheel'),c=cssProject(pos,ctx.camera,ctx.rect);
 if(!c)return null;
 // Read-only screen projection of the actual hidden source iris. Accept
 // only if another real stock foreground source surface blocks it and the
 // actual rig does not admit a physical source action there.
 for(const dy of [0,-1,1,-2,2])for(const dx of [0,-1,1,-2,2]){
  const x=c[0]+dx,y=c[1]+dy;if(!accept(x,y))continue;
  const r=cssRay(ctx.camera,ctx.rect,x,y);if(!r)continue;
  const hits=r.intersectObject(ctx.root,true).filter(h=>visibleMesh(h.object,ctx.root)),first=hits[0];
  if(!first||under(first.object,iris)||!Number.isInteger(first.faceIndex))continue;
  const rear=hits.find(h=>under(h.object,iris)&&Number.isInteger(h.faceIndex)&&h.distance>first.distance+.000001);
  // A genuinely observed original iris triangle is BEHIND the earlier
  // foreground on that same ray. Neither a projected empty bounding box
  // nor a no-action result on unrelated geometry proves occlusion.
  if(rear&&!ctx.rig.observe(ctx.owner,r.ray.origin.toArray(),r.ray.direction.toArray(),false,0,2).ok)
   return {x,y,occludingMesh:first.object.name,foregroundFace:first.faceIndex,foregroundDistanceM:first.distance,foregroundPointM:first.point.toArray(),
    irisMesh:rear.object.name,irisFace:rear.faceIndex,irisDistanceM:rear.distance,irisPointM:rear.point.toArray(),originM:r.ray.origin.toArray(),
    direction:r.ray.direction.toArray(),actualHiddenIris:true};
 }
 return null;
}

async function main(){
 need(location.protocol==='http:'&&location.hostname==='127.0.0.1'&&location.pathname.startsWith('/__qa-v12__/'),'Test-only loopback entry.');
 const stage=document.getElementById('stage'),loading=document.getElementById('loading'),status=document.getElementById('status'),
  stateEl=document.getElementById('state'),viewLabel=document.getElementById('view-label');
 const {verifyStereoExhibit,loadVerifiedStereoDonor}=await import(BASE+'stereo-receiver-source.mjs'),
  {createStereoReceiverRig}=await import(BASE+'stereo-receiver-rig.mjs');
 let fatal=null,inert=false,disposed=false,losses=[],events=[],motions=[],lastFrame=null,serial=0,frameTime=null,raf=0,epoch=0,pending=null,view='overview',active=null;
 let renderer=null,gl=null,canvas=null,scene=null,camera=null,root=null,placement=null,rig=null,owner=null,initialSource=null,proofReceipt=null,
  sourceMeshes=[],sourceSet=null,reticle=null,reticleIds=null,parts=null,glOwn=null,oldDraw=null,oldDirect=null,sourceObserver=null,drawWitness=null,cleanupReceipt=null;
 const sourceResources=new Map();
 const record=(entry)=>{events.push({seq:events.length+1,time:performance.now(),...entry});};
 const report=()=>rig?.report()??null;
 function partState(){
  if(!root||!parts)return {};
  return Object.fromEntries(names.map(k=>{const n=parts.get(k);
   return [k,{uuid:n.uuid,position:n.position.toArray(),quaternion:n.quaternion.toArray(),world:n.matrixWorld.elements.slice(),
    ...(k==='V12_VirtualSpotFace'?{color:n.material.color.toArray(),emissive:n.material.emissive.toArray(),emissiveIntensity:n.material.emissiveIntensity}:{})}];}));
 }
 function captureBounds(){
  if(!canvas)return null;
  const c=RECT(canvas),s=RECT(stage),m=RECT(document.querySelector('main')),points=[];
  for(let j=0;j<16;j++)for(let i=0;i<24;i++){
   const x=Math.floor(c[0]+(i+.5)*c[2]/24),y=Math.floor(c[1]+(j+.5)*c[3]/16);
   if(x>=0&&x<innerWidth&&y>=0&&y<innerHeight&&document.elementFromPoint(x+.5,y+.5)===canvas)points.push([x,y]);
  }
  return {canvas:c,stage:s,root:m,scroll:[scrollX,scrollY],points,attached:canvas.isConnected};
 }
 function currentSourceIdentities(){
  if(!root||!reticle)return null;
  const now=[];root.traverse(n=>{if(n.isMesh)now.push(n);});
  const r=[];reticle.traverse(n=>{if(n.isMesh)r.push(n.uuid);});
  return {sameMeshes:now.length===sourceMeshes.length&&now.every((o,i)=>o===sourceMeshes[i].node&&o.geometry===sourceMeshes[i].geometry&&o.material===sourceMeshes[i].material),
   sourceMeshCount:now.length,sourceMeshIds:now.map(n=>n.uuid),reticleMeshIds:r,reticleSame:same(r,reticleIds),
   reticleVisible:reticle.visible&&r.length===33&&r.every(id=>visibleMesh(now.find(n=>n.uuid===id),root))};
 }
 function healthy(){
  return !fatal&&!disposed&&!inert&&renderer&&gl&&canvas?.isConnected&&renderer.domElement===canvas&&renderer.getContext()===gl&&!gl.isContextLost()&&!document.hidden;
 }
 function signature(){
  return {view,epoch,cameraMatrix:camera.matrixWorld.elements.slice(),projection:camera.projectionMatrix.elements.slice(),rect:RECT(canvas),
   rootMatrix:root.matrixWorld.elements.slice(),drawingBuffer:[gl.drawingBufferWidth,gl.drawingBufferHeight]};
 }
 function currentFrame(){
  const q=report();
  return healthy()&&q?.ok&&q.settled&&lastFrame?.state?.revision===q.state.revision&&same(lastFrame.signature,signature())&&lastFrame.sourceDraws.length>0?q:null;
 }
 const ctx=()=>({placement,root,rig,owner,camera,rect:RECT(canvas)});
 const canvasPoint=(x,y)=>healthy()&&document.elementFromPoint(x,y)===canvas;
 const rendered=(mesh)=>lastFrame?.sourceDraws.some(d=>d.uuid===mesh.uuid&&d.draws>0&&d.triangles>0);
 function sourceHit(x,y,reverse){
  if(!currentFrame()||!canvasPoint(x,y))return null;
  const q=currentSourceRay(ctx(),x,y,reverse);return q&&rendered(q.mesh)?q:null;
 }
 function cancel(reason){
  if(!pending)return;
  const p=pending;pending=null;
  try{if(canvas.hasPointerCapture(p.id))canvas.releasePointerCapture(p.id);}catch{}
  record({kind:'pointer-cancel',reason,revision:report()?.state.revision??null});
 }
 function retire(reason){
  if(inert||disposed)return;inert=true;cancel(reason);cancelAnimationFrame(raf);
  try{if(rig&&owner)rig.release(owner);}catch{}
  status.textContent='Fixture inert · '+reason;
  for(const b of document.querySelectorAll('button:not([data-close])'))b.disabled=true;
 }
 function audit(){
  const q=report(),bounds=captureBounds(),identity=currentSourceIdentities(),outside=[];
  if(scene&&root)scene.traverse(n=>{if(n.isMesh&&n.name.startsWith('V12_')&&!under(n,root))outside.push(n.name);});
  return {ready:!!rig,fatal,inert,disposed,scope:'Isolated actual source mechanical model; no physical/optical/custody approval.',
   source:proofReceipt,placement:placement?.receipt??null,sourceGeometry:initialSource,identities:identity,
   state:q?.state??null,settled:q?.settled??false,sourceCurrent:q?.ok??false,sourceClaimed:q?.claimed??false,reticleTransfer:q?.reticleTransfer??null,
   lastFrame,serial,frameTime,view,epoch,parts:partState(),events:events.slice(),motions:motions.slice(),losses:losses.slice(),cleanup:cleanupReceipt,
   pending:pending?{pointer:true,control:pending.receipt.controlNodeName}:null,captureBounds:bounds,viewport:[innerWidth,innerHeight],canvas:canvas?[canvas.width,canvas.height]:null,
   sameCanvas:renderer?.domElement===canvas&&!!canvas?.isConnected,sameContext:renderer?.getContext()===gl&&!!gl,contextLost:gl?.isContextLost()??null,
   visible:!!bounds?.attached&&!document.hidden,documentHidden:document.hidden,canvasCount:document.querySelectorAll('canvas').length,
   iframeCount:document.querySelectorAll('iframe').length,sceneRootCount:scene?.children.length??0,sourceNamedMeshesOutsideRoot:outside,sourceRootCount:scene&&root?scene.children.filter(n=>under(root,n)).length:0,
   raw:localStorage.getItem('bts.instrument.08-02.session.v2'),storageKeys:Object.keys(localStorage),sessionKeys:Object.keys(sessionStorage),
   rootOwnerLayoutChanged:false,sourceRigReportedWrites:q?.storageWrites??null,actualInputScope:'Genuine local fixture events only; no live source authority.',
   operationQualified:false,physicalSupportVerified:false,physicalHandReachVerified:false,actualOpticalImage:null,actualContinuity:null,fullSceneClearanceVerified:false};
 }
 // Read-only QA observer/projection; no rig, owner, action mutation, frame
 // request, renderer or storage writer exposed to the browser test driver.
 Object.defineProperty(window,'v12QA',{value:Object.freeze({audit,
  project:key=>{
   if(!currentFrame()||key!==view)return null;
   const q=projectedSourcePoint(ctx(),key,canvasPoint);
   const n=q?root.getObjectByName(q.mesh):null;
   return q&&n&&rendered(n)?q:null;
  },hiddenIris:()=>currentFrame()&&view==='iris'?hiddenIrisPoint(ctx(),canvasPoint):null
 }),writable:false,configurable:false});
 try{
  const [html,gzip]=await Promise.all([bytes(REVISION),bytes(WORKING)]),witness=await verifyStereoExhibit(new TextDecoder('utf-8',{fatal:true}).decode(html),gzip);
  const h=await loadVerifiedStereoDonor(T,new GLTFLoader(),witness,{disposeModel:modelDisposer});root=h.root;
  const track=(value,kind)=>{if(sourceResources.has(value))return;const entry={kind,uuid:value.uuid,count:0};sourceResources.set(value,entry);value.addEventListener('dispose',()=>entry.count++);};
  root.traverse(n=>{if(n.isMesh){track(n.geometry,'source-geometry');track(n.material,'source-material');}});
  proofReceipt={...witness.source,wrapperSha256:await sha(html),wrapperByteLength:html.byteLength,programExecuted:witness.programExecuted,
   exactRevisedProgramVerified:witness.exactRevisedProgramVerified,externalAssetsFetched:witness.externalAssetsFetched,parseCount:1,geometry:h.geometry};
  placement=await createPlacement(f=>bytes(f.startsWith('public/')?'/'+f.slice(7):'/__qa-v12__/'+f),root,witness.proof);
  // Bind the verified unparented neutral donor first, then position the
  // one original hierarchy on the verified metric candidate anchor.
  rig=createStereoReceiverRig(T,h);
  root.traverse(n=>{if(n.isMesh)track(n.material,sourceResources.has(n.material)?'source-material':'owned-spot-clone');});
  scene=new T.Scene();scene.background=new T.Color(0xcbd2d2);
  const anchor=new T.Group();anchor.name='12-01 · actual candidate disposable metric anchor';anchor.matrixAutoUpdate=false;anchor.matrix.copy(placement.frame);anchor.add(root);
  scene.add(anchor,placement.tableModel.group);
  const hemi=new T.HemisphereLight(0xf2f6ff,0x6d7065,2.1),key=new T.DirectionalLight(0xfff6e4,3.1),fill=new T.DirectionalLight(0xc5d8f6,1.7);
  key.position.copy(placement.stance(0,1.64)).add(new T.Vector3(.4,1,.4));fill.position.copy(placement.stance(3,1.64)).add(new T.Vector3(-1,.5,-.7));
  scene.add(hemi,key,fill);scene.updateMatrixWorld(true);
  owner=Symbol('actual isolated 12-01 mechanics viewer');
  need(rig.acquire(owner).ok,'Actual private receiver owner unavailable.');
  parts=new Map(names.map(k=>[k,root.getObjectByName(k)]));need([...parts.values()].every(Boolean),'Missing actual source landmark.');
  reticle=parts.get('V12_TeachingCoupon');
  root.traverse(n=>{if(n.isMesh)sourceMeshes.push({node:n,geometry:n.geometry,material:n.material});});
  sourceSet=new Set(sourceMeshes.map(q=>q.node));reticleIds=[];reticle.traverse(n=>{if(n.isMesh)reticleIds.push(n.uuid);});
  initialSource={rootUuid:root.uuid,meshCount:sourceMeshes.length,reticleCount:reticleIds.length,meshIds:sourceMeshes.map(q=>q.node.uuid),reticleIds:reticleIds.slice(),
   initialParts:partState(),oneStockDonor:true,renderedFlattenedWorkingModel:false};
  need(initialSource.meshCount===170&&initialSource.reticleCount===33,'Actual source mesh census differs.');
  renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:false});renderer.setPixelRatio(1);
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
  canvas=renderer.domElement;gl=renderer.getContext();canvas.tabIndex=0;canvas.setAttribute('aria-label','Actual 12-01 physical source controls');
  stage.append(canvas);
  // Actual pass-through GL submission and renderer object attribution.
  // Never patch an authenticated source mesh or its render hooks.
  glOwn=Object.getOwnPropertyDescriptor(gl,'drawElements');oldDraw=gl.drawElements;
  need(typeof oldDraw==='function','Actual indexed WebGL draw unavailable.');
  Object.defineProperty(gl,'drawElements',{configurable:true,writable:true,value:function(...args){
   const returned=Reflect.apply(oldDraw,this,args);
   if(sourceObserver&&this===gl&&renderer.getRenderTarget()===null){sourceObserver.glCalls++;sourceObserver.indexCounts.push(args[1]);}
   return returned;
  }});
  oldDirect=renderer.renderBufferDirect;
  renderer.renderBufferDirect=function(cameraArg,sceneArg,geometry,material,object,group){
   const prior=sourceObserver,eligible=sourceSet.has(object)&&object.geometry===geometry&&object.material===material&&sceneArg===scene&&cameraArg===camera&&renderer.getRenderTarget()===null;
   const before={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles},w=eligible?{glCalls:0,indexCounts:[]}:null;
   sourceObserver=w;
   try{
    const result=Reflect.apply(oldDirect,this,arguments);
    if(w&&drawWitness&&w.glCalls>0&&w.indexCounts.every(n=>Number.isInteger(n)&&n>0)&&!gl.isContextLost()){
     const calls=renderer.info.render.calls-before.calls,triangles=renderer.info.render.triangles-before.triangles;
     if(calls>0&&triangles>0)drawWitness.push({uuid:object.uuid,mesh:object.name,geometry:geometry.uuid,material:material.uuid,draws:w.glCalls,calls,triangles,indexCounts:w.indexCounts});
    }
    return result;
   }finally{sourceObserver=prior;}
  };
  const resize=()=>{
   const [, ,w,h]=RECT(stage),width=Math.round(w),height=Math.round(h);
   need(width>0&&height>0&&width<=1800&&height<=1500,'Invalid actual canvas geometry.');
   if(canvas.width!==width||canvas.height!==height){
    cancel('canvas-resize');renderer.setSize(width,height,false);camera=makeCamera(placement,root,view,width,height);epoch++;
   }
  };
  renderer.setSize(Math.round(RECT(stage)[2]),Math.round(RECT(stage)[3]),false);
  camera=makeCamera(placement,root,view,canvas.width,canvas.height);
  const listen=(e,type,fn,options)=>e.addEventListener(type,fn,options);
  listen(canvas,'pointerdown',e=>{
   if(!e.isTrusted||e.button!==0||!e.isPrimary||pending)return;
   e.preventDefault();canvas.focus({preventScroll:true});
   const q=sourceHit(e.clientX,e.clientY,e.shiftKey);
   if(!q){record({kind:'pointer-refused',trusted:e.isTrusted,x:e.clientX,y:e.clientY,revision:report()?.state.revision,reason:'no-current-visible-source-control'});return;}
   pending={id:e.pointerId,receipt:q.receipt,mesh:q.mesh,epoch,signature:signature(),revision:report().state.revision,reverse:e.shiftKey};
   canvas.setPointerCapture(e.pointerId);record({kind:'pointer-start',trusted:e.isTrusted,x:e.clientX,y:e.clientY,control:q.receipt.controlNodeName,
    mesh:q.mesh.name,face:q.receipt.faceIndex,revision:pending.revision,horizontalM:q.horizontalM,distanceM:q.distance});
  });
  listen(canvas,'pointerup',e=>{
   if(!e.isTrusted||e.button!==0||!pending||pending.id!==e.pointerId)return;
   const p=pending;pending=null;
   try{if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);}catch{}
   const q=sourceHit(e.clientX,e.clientY,p.reverse);
   if(!q||!healthy()||p.epoch!==epoch||p.revision!==report()?.state.revision||!same(p.signature,signature())||
    q.mesh!==p.mesh||q.receipt.faceIndex!==p.receipt.faceIndex||q.receipt.controlNodeName!==p.receipt.controlNodeName||q.receipt.action!==p.receipt.action){
    record({kind:'pointer-refused',trusted:e.isTrusted,reason:'stale-source-ray',revision:report()?.state.revision});return;
   }
   const result=rig.operate(owner,p.receipt);record({kind:'physical',trusted:e.isTrusted,x:e.clientX,y:e.clientY,control:q.receipt.controlNodeName,mesh:q.mesh.name,
    face:q.receipt.faceIndex,sourcePointM:q.point.toArray(),originM:q.origin.toArray(),direction:q.direction.toArray(),horizontalM:q.horizontalM,distanceM:q.distance,
    action:q.receipt.action,before:p.revision,result,after:report().state.revision,frame:lastFrame.serial});
  });
  listen(canvas,'pointercancel',()=>cancel('pointer-cancel'));listen(canvas,'lostpointercapture',()=>cancel('lost-capture'));
  listen(window,'blur',()=>cancel('window-blur'));listen(document,'keydown',e=>{if(e.isTrusted&&e.key==='Escape')cancel('escape');});
  listen(document,'visibilitychange',()=>{if(document.hidden)retire('document-hidden');});
  listen(canvas,'webglcontextlost',e=>{losses.push({trusted:e.isTrusted,time:performance.now(),actualLost:gl.isContextLost(),revision:report()?.state.revision??null});retire('actual-graphics-context-lost');});
  for(const btn of document.querySelectorAll('[data-view]'))listen(btn,'click',e=>{
   if(!e.isTrusted||!healthy())return;cancel('view-change');view=btn.dataset.view;epoch++;
   camera=makeCamera(placement,root,view,canvas.width,canvas.height);
   for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b===btn));
   viewLabel.textContent='View: '+btn.textContent;record({kind:'view',trusted:e.isTrusted,view,epoch});
  });
  for(const btn of document.querySelectorAll('[data-panel],[data-transfer]'))listen(btn,'click',e=>{
   if(!e.isTrusted||!currentFrame()){if(e.isTrusted)record({kind:'panel-refused',reason:'no-current-render',trusted:true});return;}
   cancel('panel-action');const before=report().state.revision,action=btn.dataset.panel??btn.dataset.transfer;
   const result=btn.dataset.panel?rig.panelCommand(owner,action):rig.transfer(owner,action);
   record({kind:btn.dataset.panel?'panel':'reticle-transfer',trusted:e.isTrusted,action,before,result,after:report().state.revision,frame:lastFrame.serial});
  });
  function loop(t){
   if(!healthy()){if(gl?.isContextLost()&&!inert)retire('actual-graphics-context-lost');return;}
   try{
    resize();const dt=frameTime===null?0:Math.min(.25,Math.max(0,(t-frameTime)/1000));frameTime=t;
    const pre=report();need(pre?.ok&&pre.claimed,'Actual mechanical owner/source changed.');
    if(!pre.settled)need(rig.advance(owner,dt).ok,'Actual model mechanical advance refused.');
    const q=report();need(q.ok,'Actual donor became incoherent.');drawWitness=[];
    renderer.render(scene,camera);
    need(healthy()&&drawWitness.length>0,'No actual submitted visible donor source draws.');
    const signatureNow=signature(),landmarks=partState();
    lastFrame={serial:++serial,rafTime:t,settled:q.settled,state:{...q.state},signature:signatureNow,sourceDraws:drawWitness.slice(),
     totalCalls:renderer.info.render.calls,totalTriangles:renderer.info.render.triangles};
    if(!pre.settled||q.state.reticle==='moving'||q.reticleTransfer)motions.push({serial,rafTime:t,dt,state:{...q.state},settled:q.settled,reticleLocal:landmarks.V12_TeachingCoupon.position,
     focusLocal:landmarks.V12_FocusCarriage.position,sourceDrawCount:drawWitness.length,sourceReticleDraws:drawWitness.filter(d=>reticleIds.includes(d.uuid)).length,
     canvasVisibleFraction:Math.max(0,Math.min(innerWidth,signatureNow.rect[0]+signatureNow.rect[2])-Math.max(0,signatureNow.rect[0]))*
      Math.max(0,Math.min(innerHeight,signatureNow.rect[1]+signatureNow.rect[3])-Math.max(0,signatureNow.rect[1]))/(signatureNow.rect[2]*signatureNow.rect[3]),
     canvasCenterHit:document.elementFromPoint(signatureNow.rect[0]+signatureNow.rect[2]/2,signatureNow.rect[1]+signatureNow.rect[3]/2)===canvas});
    if(motions.length>4000)throw Error('Bounded motion evidence exceeded.');
    const line=JSON.stringify(q.state,null,1);if(stateEl.textContent!==line)stateEl.textContent=line;
    status.textContent=q.settled?'Current actual source frame · virtual mechanics only':'Original source model moving · await settled frame';
    loading.hidden=true;
   }catch(e){fatal=String(e.message??e);retire('source/render verification failure');return;}
   raf=requestAnimationFrame(loop);
  }
  function closeOwned(reason,trusted){
   if(disposed)return;
   retire(reason);disposed=true;
   const errors=[],attempt=fn=>{try{fn();}catch(e){errors.push(String(e?.message??e));}};
   attempt(()=>rig.dispose());
   attempt(()=>{if(renderer&&oldDirect)renderer.renderBufferDirect=oldDirect;if(gl&&oldDraw){if(glOwn)Object.defineProperty(gl,'drawElements',glOwn);else delete gl.drawElements;}});
   attempt(()=>modelDisposer(root));attempt(()=>placement.tableModel.dispose());attempt(()=>renderer.dispose());attempt(()=>canvas.remove());
   const resources=[...sourceResources.values()].map(q=>({...q}));
   cleanupReceipt={reason,trusted,resources,errors,rootDetached:root.parent===null,canvasDetached:!canvas.isConnected,sourceClaimed:report()?.claimed??false,sourceScopeOnly:true};
   document.getElementById('close-fixture').disabled=true;record({kind:'close',trusted,reason,resources:resources.length,errors:errors.slice()});
   if(errors.length){fatal='Actual source fixture cleanup failed';console.error(fatal,errors);}
  }
  listen(document.getElementById('close-fixture'),'click',e=>{if(e.isTrusted)closeOwned('explicit-fixture-close',true);});
  listen(window,'pagehide',e=>closeOwned('pagehide',e.isTrusted),{once:true});
  raf=requestAnimationFrame(loop);
 }catch(e){fatal=String(e?.message??e);loading.textContent='Actual source fixture refused: '+fatal;retire('source admission failure');throw e;}
}
if(typeof window!=='undefined')main().catch(e=>{console.error('12-01 source mechanics QA',e);});
