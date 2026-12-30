// QA-only. Materialize solely in a disposable exact 7f2 build, never in product.
// Existing Palace renderer remains the only renderer. No authority or raw writes.
export const POSES=Object.freeze({
 front:[[0,.265,2],[0,.265,0]],rear:[[0,.265,-2],[0,.265,0]],
 side:[[2,.265,0],[0,.265,0]],threeQuarter:[[1.4,.95,1.4],[0,.265,0]]
});
// Passive diagnostics only. The active record exists solely inside the
// already-occurring owner sample; other calls are exact no-op returns.
const TRACE_LABELS=["healthy.canvasIdentity","healthy.contextIdentity","healthy.contextNotLost","healthy.documentVisible","healthy.eligible","healthy.exception","healthy.notDisposed","outer.correctURL","outer.cultureActive","outer.documentVisible","outer.fast","outer.furnitureGroup","outer.graphicsObserved","outer.mode","outer.noCommandMenu","outer.noConstruction","outer.noControllerHold","outer.noCultureHold","outer.noDrag","outer.noEnvironment","outer.noGrabPointer","outer.noGraphicsInterruption","outer.noHeldKeys","outer.noHeldTouches","outer.noHologramGrip","outer.noHousing","outer.noInstrumentOverlay","outer.noMap","outer.noPan","outer.noPatchHold","outer.noPointerLock","outer.noResearch","outer.noShiftHand","outer.noValidation","outer.notClosed","outer.notRiding","outer.notXR","outer.partsTarget","outer.pilotActive","outer.ready","outer.stageVisible","owner.exception","owner.finalStable","owner.geometryMatrix","owner.geometryReason","owner.geometryStable","owner.initialStable","owner.programBank","owner.stable.claim","owner.stable.claimSame","owner.stable.coupon","owner.stable.installed","owner.stable.installedOwner","owner.stable.installedSame","owner.stable.journal","owner.stable.journalCurrent","owner.stable.journalSame","owner.stable.lease","owner.stable.leaseHeld","owner.stable.leaseSame","owner.stable.owner","owner.stable.ownerSame","owner.stable.recoveryClear","owner.stable.referenceBlockClear","owner.stable.referenceStorageCurrent","owner.stable.rigRoot","owner.stable.session","owner.stable.sessionSame","owner.stable.virtualSourceCurrent","owner.stable.visible","owner.stable.writable","palace.eligible.noCinematic","palace.eligible.noFixture","palace.eligible.noHousing","palace.eligible.noReferencePanel","palace.eligible.noVirtual","palace.eligible.outer","palace.nativeHandle","palace.rigRoot","parked.check.cycleIdentity","parked.check.cycleReady","parked.check.dialogClear","parked.check.grossIdentity","parked.check.grossReady","parked.check.manualDemandClear","parked.check.motionTimeReady","parked.check.pendingClear","parked.check.reset","parked.check.stitchClear","parked.cyclePresent","parked.final.claimChanged","parked.final.cyclePresent","parked.final.holdPresent","parked.final.notParked","parked.final.ownerChanged","parked.final.sessionChanged","parked.first","parked.geometryReceipt","parked.holdPresent","parked.missingClaim","parked.missingSession","parked.ownerChanged","rigid.affine","rigid.affineValues","rigid.badLength","rigid.finite","rigid.gram","rigid.gramValues","rigid.sourceMatrix","sample.actualWorld","sample.exception","sample.matrix","sample.owner","sample.placementIdentity","sample.rigid","sample.sourceIdentity","sample.worldMatrixNear","virtual.exception","virtual.finalStable","virtual.firstStable","virtual.parkedReceipt","virtual.parkedValid","virtual.stable.anchorMembership","virtual.stable.coupon","virtual.stable.groupMembership","virtual.stable.installedMembership","virtual.stable.leaseHeld","virtual.stable.leaseSame","virtual.stable.ownerSame","virtual.stable.placementSame","virtual.stable.sourceSHA","virtual.stable.stationId","virtual.stable.stationKey","virtual.stable.writable"];
let activeTrace=null;
const printable=v=>v===undefined?'undefined':v===null?null:
 typeof v==='number'?(Number.isFinite(v)?v:String(v)):
 ['boolean','string'].includes(typeof v)?v:typeof v;
// Diagnostic copies inspect only own data descriptors, never call a getter,
// toJSON, input method or arbitrary string coercion on a source object.
function copyTrace(v,depth=0){
 if(v===null||typeof v!=='object')return printable(v);
 if(depth>=3)return '<depth>';
 const ds=Object.getOwnPropertyDescriptors(v);
 if(Array.isArray(v)){
  const n=ds.length?.value;
  if(!Number.isInteger(n)||n<0||n>32)return '<array length unavailable>';
  return Array.from({length:n},(_,i)=>ds[i]&&Object.hasOwn(ds[i],'value')?copyTrace(ds[i].value,depth+1):'<not data>');
 }
 return Object.fromEntries(Object.entries(ds).slice(0,32).map(([k,d])=>[k,Object.hasOwn(d,'value')?copyTrace(d.value,depth+1):'<not data>']));
}
export function metricTrace(label,value){
 try{if(activeTrace){if(activeTrace.steps.length<512)activeTrace.steps.push([label,printable(value)]);else activeTrace.truncated++;}}catch{}
 return value;
}
export function metricTraceData(label,value){
 try{if(activeTrace){if(activeTrace.steps.length<512)activeTrace.steps.push([label,copyTrace(value)]);else activeTrace.truncated++;}}catch{}
 return value;
}
export function metricTraceObservation(label,value){
 try{if(activeTrace){const d=Object.getOwnPropertyDescriptors(value);metricTraceData(label,{valid:d.valid?.value,reason:d.reason?.value});}}catch{}
 return value;
}
export function metricTraceError(label,error){
 try{if(activeTrace){const d=error&&typeof error==='object'?Object.getOwnPropertyDescriptors(error):{};metricTraceData(label,{name:d.name?.value??typeof error,message:d.message?.value??printable(error)});}}catch{}
}
export function makeMetricTrace(){
 const routes=Object.create(null),stages=Object.create(null);let serial=0,first=null,latest=null,changed=[],dropped=0,signature=null;
 function route(name){try{routes[name]=(routes[name]??0)+1;}catch{}}
 function sample(stage,fn){
  let row=null,prior=activeTrace;
  try{row={stage,serial:++serial,steps:[],truncated:0};activeTrace=row;}catch{activeTrace=null;}
  try{return fn();}
  finally{
   activeTrace=prior;
   try{if(row){stages[stage]=(stages[stage]??0)+1;first??=row;latest=row;
    const sig=JSON.stringify([row.stage,row.steps,row.truncated]);
    if(sig!==signature){if(changed.length<12)changed.push(row);else dropped++;signature=sig;}
   }}catch{}
  }
 }
 function read(){try{
  const annotated=row=>{if(!row)return null;const values=Object.fromEntries(TRACE_LABELS.map(k=>[k,null]));
   for(const [k,v] of row.steps)(values[k]??=[]).push(v);
   return {...row,operandValues:values};};
  return JSON.parse(JSON.stringify({routes,stages,first:annotated(first),latest:annotated(latest),changed:changed.map(annotated),dropped}));
 }catch{return {diagnosticReadError:true};}}
 return Object.freeze({route,sample,read});
}
// Exact frozen installed source frame, independently reconstructed in
// source-basis.mjs from pinned stock GLB basis, furniture relocation and
// precise original donor bounding box. The rounding is not a fit or scale
// correction; original source geometry and camera transformation stay intact.
export const SOURCE_FRAME=Object.freeze({
 source:'50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c',
 placement:Object.freeze({mode:'installed-owner',row:Object.freeze([9.26,2.0217,0.34,0.35,-0.11920999999999982,1.4300000000000002,0.9]),tableId:'custom:25'}),
 matrix:Object.freeze([0.9929023852438993,0,0.1189323406362693,0,0,1,0,0,-0.1189323406362693,0,0.9929023852438993,0,9.260004373968329,0.9000000175928438,2.0216993045829197,1]),
 gram:Object.freeze([1.0000000482722462,1,1.0000000482722462,0,0,0,1.0000000482722462])
});
const finite=v=>Array.isArray(v)&&v.every(Number.isFinite);
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const near=(a,b)=>finite(a)&&finite(b)&&a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<1e-9);
const mat=o=>o.elements.slice();
const own=(o,k)=>Object.getOwnPropertyDescriptor(o,k);
const raw=()=>[localStorage.getItem('bts.instrument.08-02.session.v2'),localStorage.getItem('palace.foundry.1')];
function sourceMetricFrame(m){
 if(!metricTrace('rigid.finite',finite(m))||metricTrace('rigid.badLength',m.length!==16)||!metricTrace('rigid.affine',near(metricTraceData('rigid.affineValues',[m[3],m[7],m[11],m[15]]),[0,0,0,1]))||!metricTrace('rigid.sourceMatrix',near(m,SOURCE_FRAME.matrix)))return false;
 const a=m.slice(0,3),b=m.slice(4,7),c=m.slice(8,11),d=(u,v)=>u.reduce((p,x,i)=>p+x*v[i],0);
 return metricTrace('rigid.gram',near(metricTraceData('rigid.gramValues',[d(a,a),d(b,b),d(c,c),d(a,b),d(a,c),d(b,c),d([a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],c)]),SOURCE_FRAME.gram));
}
function cameraRecord(c){return {world:mat(c.matrixWorld),projection:mat(c.projectionMatrix),position:c.position.toArray(),quaternion:c.quaternion.toArray()};}
function rect(canvas,gl){
 const r=canvas.getBoundingClientRect(),a=[r.left,r.top,r.width,r.height],buffer=[gl.drawingBufferWidth,gl.drawingBufferHeight];
 const hits=[.05,.5,.95].flatMap(x=>[.05,.5,.95].map(y=>document.elementFromPoint(r.x+x*r.width,r.y+y*r.height)===canvas));
 return {rect:a,buffer,css:[canvas.clientWidth,canvas.clientHeight],bitmap:[canvas.width,canvas.height],view:[innerWidth,innerHeight],dpr:devicePixelRatio,hits};
}
const goodRect=r=>eq(r.rect,[100,100,1600,1200])&&eq(r.buffer,[1600,1200])&&eq(r.css,[1600,1200])&&eq(r.bitmap,[1600,1200])&&eq(r.view,[2200,1600])&&r.dpr===1&&r.hits.every(Boolean);
const publicOwner=o=>({group:o.group.uuid,anchor:o.anchor.uuid,installed:o.installed.uuid,source:o.source,placement:o.placement,matrix:o.matrix,revision:o.revision,accepted:o.accepted,bankRevision:o.bankRevision});
const sameOwner=(a,b)=>a&&b&&a.owner===b.owner&&a.session===b.session&&a.claim===b.claim&&a.lease===b.lease&&a.journal===b.journal&&a.group===b.group&&a.anchor===b.anchor&&a.installed===b.installed&&eq(publicOwner(a),publicOwner(b));
export function createNativeMetricReview({T,renderer,scene,canvas,enabled,owner,eligible}){
 if(!enabled)return null;
 const trace=makeMetricTrace();
 const gl=renderer.getContext();let active=null,status='idle',error=null,last=null,ordinary=null,blocked=[],serial=0,previousFrame=-1,disposed=false,quarantine=false;
 const healthy=()=>{try{return metricTrace('healthy.notDisposed',!disposed)&&metricTrace('healthy.documentVisible',!document.hidden)&&metricTrace('healthy.contextIdentity',renderer.getContext()===gl)&&metricTrace('healthy.contextNotLost',!gl.isContextLost())&&metricTrace('healthy.canvasIdentity',renderer.domElement===canvas)&&metricTrace('healthy.eligible',eligible())}catch(e){metricTraceError('healthy.exception',e);return false}};
 const sample=stage=>trace.sample(stage,()=>{try{if(!healthy())return null;const o=owner();return metricTrace('sample.owner',o)&&metricTrace('sample.sourceIdentity',o.source===SOURCE_FRAME.source)&&metricTrace('sample.placementIdentity',eq(o.placement,SOURCE_FRAME.placement))&&metricTrace('sample.rigid',sourceMetricFrame(metricTraceData('sample.matrix',o.matrix)))&&metricTrace('sample.worldMatrixNear',near(metricTraceData('sample.actualWorld',mat(o.group.matrixWorld)),o.matrix))?o:null}catch(e){metricTraceError('sample.exception',e);return null}});

 const assert=(v,label)=>{if(!v)throw Error(label);};
 function reject(reason){error=String(reason);active=null;status='restoring';}
 const gate=e=>{if(status==='active'||status==='restoring'||quarantine){quarantine=true;blocked.push({type:e.type,trusted:e.isTrusted,id:e.pointerId??null});e.preventDefault();e.stopImmediatePropagation();reject('Unexpected input during technical paint');}};
 const types=['pointerdown','pointermove','pointerup','pointercancel','touchstart','touchend','touchmove','wheel','keydown','keyup','click','dblclick'];
 for(const t of types)window.addEventListener(t,gate,{capture:true,passive:false});
 function request(name){
  if(!Object.hasOwn(POSES,name)||status!=='idle'||!ordinary||!goodRect(rect(canvas,gl)))return false;
  try{
   const o=sample('request');assert(o&&sameOwner(o,ordinary.owner)&&eq(raw(),ordinary.raw),'Owner/raw no longer current');
   const [eye,target]=POSES[name],M=new T.Matrix4().fromArray(o.matrix),c=new T.OrthographicCamera(-.6,.6,.45,-.45,.001,12);
   c.position.fromArray(eye).applyMatrix4(M);c.up.set(0,1,0).transformDirection(M);
   c.lookAt(new T.Vector3().fromArray(target).applyMatrix4(M));c.updateProjectionMatrix();c.updateMatrixWorld(true);
   active={id:++serial,name,o,raw:raw(),c,normal:ordinary.camera,localEye:eye,localTarget:target};
   last=null;error=null;status='active';return true;
  }catch(e){reject(e.message);return false;}
 }
 function draw(normal,render){
  // The caller supplies the only original render invocation. Even a refusal
  // invokes it once with the normal camera; never throws or renders twice.
  trace.route('draw-entry');
 let a=active,o=null,which=normal,draws=[],restores=[],completed=false,fail=null;
  try{
   if(a){o=sample('preMetric');assert(sameOwner(o,a.o)&&eq(raw(),a.raw)&&goodRect(rect(canvas,gl))&&near(mat(normal.projectionMatrix),a.normal.projection)&&near(mat(normal.matrixWorld),a.normal.world),'Pre-draw ownership, camera or viewport changed');
    which=a.c;
    o.group.traverseVisible(node=>{
     if(!node.isMesh)return;
     const d=own(node,'onAfterRender'),old=node.onAfterRender;
     assert(typeof old==='function'&&(!d||d.writable===true),'Non-restorable source callback');
     restores.push(()=>{if(d)Object.defineProperty(node,'onAfterRender',d);else delete node.onAfterRender;});
     node.onAfterRender=function(r,s,c,...args){
      try{return old.call(this,r,s,c,...args);}finally{if(r===renderer&&s===scene&&c===which)draws.push({uuid:node.uuid,name:node.name,geometry:node.geometry?.uuid??null});}
     };
    });
   }
  }catch(e){fail=e.message;which=normal;reject(fail);for(const undo of restores.reverse())undo();restores=[];}
  try{render(which);completed=true;trace.route(which===normal?'normal-complete':'metric-complete');}finally{
   for(const undo of restores.reverse())undo();
   try{
    if(a&&which===a.c&&completed){
     const q=sample('postMetric'),r=rect(canvas,gl),frame=renderer.info.render.frame;
     assert(sameOwner(q,a.o)&&eq(raw(),a.raw)&&goodRect(r)&&Number.isInteger(frame)&&frame>previousFrame&&draws.length>0,'Post-draw ownership, frame or source submission missing');
     previousFrame=frame;
     last={id:a.id,pose:a.name,owner:publicOwner(q),raw:a.raw,localEye:a.localEye,localTarget:a.localTarget,camera:cameraRecord(a.c),normal:a.normal,layout:r,frame,draws,scope:'actual source submissions, not proof of unoccluded visible pixels'};
    }else if(which===normal&&completed&&!a){
     const q=sample('ordinary');if(q){ordinary={owner:q,raw:raw(),camera:cameraRecord(normal),frame:renderer.info.render.frame,layout:rect(canvas,gl)};
      if(status==='restoring')status=error?'failed':'idle';}
    }
   }catch(e){reject(e.message);}
  }
 }
 function release(){if(status!=='active'||!last)return false;active=null;status='restoring';return true;}
 function read(){return {status,error,last,ordinary:ordinary?{camera:ordinary.camera,owner:publicOwner(ordinary.owner),raw:ordinary.raw,frame:ordinary.frame,layout:ordinary.layout}:null,blocked:blocked.slice()};}
 function dispose(){disposed=true;active=null;for(const t of types)window.removeEventListener(t,gate,true);}
 return Object.freeze({request,release,read,draw,dispose,traceRead:trace.read,route:trace.route});
}
