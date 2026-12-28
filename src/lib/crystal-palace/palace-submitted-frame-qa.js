// Isolated evidence branch instrumentation only. Never used for input,
// operation, visibility, scene authority, or normal queryless rendering.
// Wrap the existing normal renderer.render call once, preserve callbacks,
// arguments, returns and errors. No extra draw/update or GL readback.
import {createSubmittedFrameObserver,createIwerExternalFramebufferObservation} from './native-render-frame-observation.js';
import {createTableCpuFrameDiagnostic} from './palace-table-cpu-frame-diagnostic.js';
import {createRootRosterFrameDiagnostic} from './palace-root-roster-frame-diagnostic.js';
import {createMachine08FrameDiagnostic} from './palace-machine08-frame-diagnostic.js';
const key='bts.instrument.08-02.session.v2';
const scope='actual-normal-render-callback-evidence-only';
// Private actual owner of the existing QA Scene hooks. This is a
// transform-only nominal source prerequisite, never a frame receipt.
const submittedSceneOwners=new WeakMap();
export function observeOwnedSubmittedFrameScene(owner,scene){
 try{return submittedSceneOwners.get(owner)?.(scene)===true;}catch{return false;}
}
export function createPalaceSubmittedFrameQA({T,root,renderer,scene,rig,camera,canvas,iwerQA=null,tableQA=false,rootRosterQA=false,gltfRosterQA=false,machine08QA=false,machine08ReplacementQA=false}){
 const ids=new WeakMap(),rows=[],warmupRefusals=[],failures=[],contextEvents=[],counts={desktop:0,xr:0};
 const iwerDefaultFramebuffer=iwerQA?createIwerExternalFramebufferObservation({renderer,canvas,IWER:iwerQA.IWER,device:iwerQA.device,system:iwerQA.system}):null;
 const observer=createSubmittedFrameObserver({T,renderer,scene,rig,camera,iwerDefaultFramebuffer});
 const gl=renderer.getContext();let serial=0,active=null,latest=null,disposed=false,disabled=false;
 const tableFrames=[];let tableDiagnostic=null,tableIdentity=null;
 function setTableSource(tableRoot,lighting,floor){if(!tableQA||tableDiagnostic)return false;tableDiagnostic=createTableCpuFrameDiagnostic(scene,tableRoot,lighting,floor);tableIdentity={root:identify(tableRoot),lighting:identify(lighting),floor:identify(floor),scene:identify(scene)};return true;}
 const identify=o=>{if(o===null||o===undefined)return null;if(!ids.has(o))ids.set(o,++serial);return ids.get(o);};
 const rosterFrames=[],rosterDiagnostic=rootRosterQA?createRootRosterFrameDiagnostic(scene,identify,gltfRosterQA):null;
 const bindRootRosterSource=(kind,owner)=>rosterDiagnostic?.bind(kind,owner)??false;
 const machineFrames=[],machineDiagnostic=machine08QA?createMachine08FrameDiagnostic(T,scene,identify,{replacementQA:machine08ReplacementQA}):null;
 const bindMachine08Source=(kind,owner)=>machineDiagnostic?.bind(kind,owner)??false;
 const identities={renderer:identify(renderer),scene:identify(scene),canvas:identify(canvas),context:identify(gl),rig:identify(rig),userCamera:identify(camera)};
 const publish=()=>{try{root.dataset.submittedFrameQa=JSON.stringify({scope,actualBrowserVerified:false,renderedSourceVerified:false,
   completeScene:false,pixelVisibilityVerified:false,inputAuthority:false,operationQualified:false,identities,rows,warmupRefusals,failures,contextEvents,...(tableQA?{tableFrames}:{} ),...(rootRosterQA?{rosterFrames}:{}),...(machine08QA?{machineFrames}:{})});}catch{}};
 const failure=(reason,extra={})=>{disabled=true;failures.push({reason,...extra});publish();};
 const tableUnknown=reason=>({scope:'table-cpu-source-callback-diagnostic-only',tableFrameVerified:false,actualUploadVerified:false,renderedVisibilityVerified:false,completeScene:false,pixelVisibilityVerified:false,inputAuthority:false,operationQualified:false,nominalCpuSourceCoherent:false,firstRefusal:reason});
 function tableStage(invocation,stage){if(!invocation.tableStarted||invocation.tableError)return;try{if(!tableDiagnostic.sample(invocation.token,stage))invocation.tableError='table-source-stage-refused';}catch{invocation.tableError='table-source-stage-unavailable';}}
 function rosterStage(invocation,stage){if(!invocation.rosterStarted||invocation.rosterError)return;try{if(!rosterDiagnostic.sample(invocation.token,stage))invocation.rosterError='roster-stage-refused';}catch{invocation.rosterError='roster-stage-unavailable';}}
 function machineStage(invocation,stage,camera){if(!invocation.machineStarted||invocation.machineError)return;try{if(!machineDiagnostic.sample(invocation.token,stage,camera))invocation.machineError='machine-stage-refused';}catch{invocation.machineError='machine-stage-unavailable';}}
 function finishMachine(invocation,contract,withReturn){
  if(!machine08QA)return;let diagnostic=null;
  try{if(invocation.machineStarted){if(withReturn)machineStage(invocation,'return',invocation.actualCamera);
   diagnostic=machineDiagnostic.finish(invocation.token,!invocation.machineError&&withReturn&&contract?.ok===true&&observer.observeCurrent(contract)===contract,contract);}}
  catch{invocation.machineError='machine-footer-unavailable';}
  machineFrames.push({phase:invocation.phase,time:invocation.time,invocationSerial:invocation.token.serial,renderer:identities.renderer,scene:identities.scene,
    canvas:identities.canvas,context:identities.context,diagnostic,error:invocation.machineError??null});
 }
 function finishRoster(invocation,contract,withReturn){
  if(!rootRosterQA)return;
  let diagnostic=null;
  try{if(invocation.rosterStarted){if(withReturn)rosterStage(invocation,'return');diagnostic=rosterDiagnostic.finish(invocation.token,!invocation.rosterError&&withReturn&&contract?.ok===true&&observer.observeCurrent(contract)===contract,contract?.epoch,contract?.renderFrame);}}catch{invocation.rosterError='roster-footer-unavailable';}
  rosterFrames.push({phase:invocation.phase,time:invocation.time,invocationSerial:invocation.token.serial,renderer:identities.renderer,scene:identities.scene,canvas:identities.canvas,context:identities.context,diagnostic,error:invocation.rosterError??null});
 }
 function finishTable(invocation,contract,withReturn){
  if(!tableQA)return;
  let diagnostic=tableUnknown(invocation.tableError??'actual-table-source-not-bound');
  try{
   if(invocation.tableStarted){
    if(withReturn)tableStage(invocation,'return');
    const current=!invocation.tableError&&withReturn&&contract?.ok===true&&observer.observeCurrent(contract)===contract;
    const observed=tableDiagnostic.finish(invocation.token,current,contract?.epoch,contract?.renderFrame);
    if(observed)diagnostic=invocation.tableError?{...observed,nominalCpuSourceCoherent:false,firstRefusal:invocation.tableError}:observed;
   }
  }catch{diagnostic=tableUnknown('table-source-footer-unavailable');}
  tableFrames.push({phase:invocation.phase,time:invocation.time,invocationSerial:invocation.token.serial,source:tableIdentity,
    renderer:identities.renderer,scene:identities.scene,canvas:identities.canvas,context:identities.context,diagnostic});
 }
 const stock=T.Object3D.prototype;
 const beforeSaved=Object.getOwnPropertyDescriptor(scene,'onBeforeRender'),afterSaved=Object.getOwnPropertyDescriptor(scene,'onAfterRender');
 // The current actual Scene has stock hooks. Unknown caller hooks are not
 // instrumented; ordinary existing render still happens unchanged.
 const method=(object,name)=>{
   for(let p=object;p;p=Object.getPrototypeOf(p)){
     const d=Object.getOwnPropertyDescriptor(p,name);
     if(d)return Object.hasOwn(d,'value')?d.value:null;
   }return null;
 };
 // The extra source-only observer may read only the same originally
 // admitted real data methods. The existing render/GL observer is unchanged.
 const initialGetContext=method(renderer,'getContext'),initialIsContextLost=method(gl,'isContextLost');
 const stockHook=name=>method(scene,name)===stock[name];
 const restore=(name,owned,previous)=>{
   if(method(scene,name)===owned){
     if(previous)Object.defineProperty(scene,name,previous);else delete scene[name];
   }
 };
 let installed=false;
 const beforeOriginal=stock.onBeforeRender,afterOriginal=stock.onAfterRender;
 function beforeHook(...args){
   const value=beforeOriginal.apply(this,args);
   if(active){try{
     active.beforeCount++;active.actualCamera=args[2];active.target=args[3];
     active.beforeReason=observer.before(active.token,...args).reason;
     tableStage(active,'before');rosterStage(active,'before');if(machine08QA)machineStage(active,'before',args[2]);
   }catch(e){failure('before-observer-error',{message:String(e)});}}
   return value;
 }
 function afterHook(...args){
   const value=afterOriginal.apply(this,args);
   if(active){try{active.afterCount++;active.afterReason=observer.after(active.token,...args).reason;
     tableStage(active,'after');rosterStage(active,'after');if(machine08QA)machineStage(active,'after',args[2]);}
     catch(e){failure('after-observer-error',{message:String(e)});}}
   return value;
 }
 if(iwerQA&&!iwerDefaultFramebuffer)failure('iwer-default-framebuffer-observer-setup-refused');
 if(stockHook('onBeforeRender')&&stockHook('onAfterRender')){
   try{scene.onBeforeRender=beforeHook;scene.onAfterRender=afterHook;installed=true;}
   catch(e){restore('onBeforeRender',beforeHook,beforeSaved);restore('onAfterRender',afterHook,afterSaved);failure('scene-hook-installation-refused',{message:String(e)});}
 }else failure('unknown-existing-scene-hook');
 function onContext(e){
   try{
    const old=latest?observer.observeCurrent(latest):null;
    contextEvents.push({type:e.type,trusted:e.isTrusted,sameCanvas:e.target===canvas,contextIdentity:renderer.getContext()===gl,
      rawContextLost:gl.isContextLost(),oldReceiptAvailable:old?.ok===true,timeMs:performance.now()});
    if(e.type==='webglcontextlost')disabled=true;
    publish();
   }catch(err){failure('context-observer-error',{message:String(err)});}
 }
 canvas.addEventListener('webglcontextlost',onContext);canvas.addEventListener('webglcontextrestored',onContext);
 // The original strict observer MUST refuse the first cold outer render
 // whose global frame count includes the exact source-consistent HDR
 // PMREM 19 nested increments. Retain this nonpassing witness separately.
 // Only later naturally scheduled strict +1 callback receipts can pass.
 function coldNestedCounterRefusal(invocation,contract,meta,time){
   if(invocation.phase!=='desktop'||meta.profile!=='balanced'||meta.scenery!=='loaded'||meta.lightingLoaded!==true||
      counts.desktop!==0||counts.xr!==0||warmupRefusals.length!==0||invocation.beforeCount!==1||invocation.afterCount!==1||
      invocation.actualCamera!==camera||invocation.target!==null||invocation.beforeReason!=='await-completed-render'||
      invocation.afterReason!=='incorrect-after-render-callback'||contract.ok!==false||contract.reason!=='render-footer-incomplete')return false;
   const d=observer.diagnostics();
   if(d.length!==6||d[0].stage!=='start'||d[0].category!=='outer-invocation'||d[0].frame!==0||d[0].calls!==0||d[0].startFrame!==0||d[0].presenting!==false||
      d[1].stage!=='before'||d[1].category!=='actual-callback'||d[1].frame!==0||d[1].calls!==0||d[1].startFrame!==0||d[1].active!==true||d[1].phase!=='begun'||
      d[1].tokenMatches!==true||d[1].rendererMatches!==true||d[1].sceneMatches!==true||d[1].targetMatches!==true||
      d[2].stage!=='after'||d[2].category!=='actual-callback'||d[2].frame!==20||!Number.isSafeInteger(d[2].calls)||d[2].calls<=0||d[2].startFrame!==0||d[2].active!==true||d[2].phase!=='before'||
      d[2].tokenMatches!==true||d[2].rendererMatches!==true||d[2].sceneMatches!==true||d[2].cameraMatches!==true||
      d[3].stage!=='failure'||d[3].category!=='incorrect-after-render-callback'||
      d[4].stage!=='return'||d[4].category!=='outer-render-return'||d[4].frame!==20||d[4].calls!==d[2].calls||d[4].startFrame!==null||d[4].active!==false||d[4].phase!==null||d[4].tokenMatches!==false||
      d[5].stage!=='failure'||d[5].category!=='render-footer-incomplete')return false;
   if(renderer.getContext()!==gl||gl.isContextLost()!==false||canvas.isConnected!==true||localStorage.getItem(key)!==null)return false;
   const record={kind:'cold-nested-counter-refusal',verified:false,nonpassing:true,scope:'source-consistent cold nested counter diagnostic only, not a strict receipt or causal GPU claim',
     warmupOrdinal:1,phase:'desktop',time,contract,beforeCount:1,afterCount:1,beforeReason:invocation.beforeReason,afterReason:invocation.afterReason,
     diagnostics:d,renderer:identify(renderer),scene:identify(scene),canvas:identify(canvas),context:identify(gl),rig:identify(rig),userCamera:identify(camera),
     actualCamera:identify(invocation.actualCamera),renderTarget:null,contextHealthy:true,canvasConnected:true,
     drawingBuffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],profile:meta.profile,scenery:meta.scenery,assets:meta.assets,lightingLoaded:meta.lightingLoaded,raw:null};
   warmupRefusals.push(record);publish();return true;
 }
 function render(time,frame,meta){
   const phase=renderer.xr.isPresenting?'xr':'desktop';
   if(disposed||disabled||!installed||counts[phase]>=2)return renderer.render(scene,camera);
   // Wait only for naturally reached requested scenery readiness; do not
   // force frames or let an early incomplete scene stand in for the gate.
   const assets=new Set(meta.assets);
   const readyProfile=meta.profile==='balanced'?meta.scenery==='loaded'&&meta.lightingLoaded===true&&assets.size===3&&
     ['palace','machines','forest'].every(x=>assets.has(x)):
     meta.profile==='fast'&&meta.scenery==='deferred'&&meta.lightingLoaded===false&&assets.size===2&&assets.has('palace')&&assets.has('machines');
   if(!readyProfile)return renderer.render(scene,camera);
   if(method(scene,'onBeforeRender')!==beforeHook||method(scene,'onAfterRender')!==afterHook){
     failure('current-scene-hook-changed');return renderer.render(scene,camera);
   }
   let token;
   try{token=observer.begin({mode:'normal-direct',inspection:meta.inspection,cinematic:false,reflection:false,
     frame:phase==='xr'?frame:null,time});}
   catch(e){failure('begin-observer-error',{message:String(e)});return renderer.render(scene,camera);}
   if(token.kind!=='local-render-invocation'){failure(token.reason,{phase,time});return renderer.render(scene,camera);}
   const invocation={token,phase,time,beforeCount:0,afterCount:0,actualCamera:null,target:null,beforeReason:null,afterReason:null};
   active=invocation;
   if(tableQA){try{invocation.tableStarted=tableDiagnostic?.begin(token)===true;}catch{invocation.tableError='table-source-begin-unavailable';}}
   if(rootRosterQA){try{invocation.rosterStarted=rosterDiagnostic.begin(token)===true;}catch{invocation.rosterError='roster-begin-unavailable';}}
   if(machine08QA){try{invocation.machineStarted=machineDiagnostic.begin(token)===true;}catch{invocation.machineError='machine-begin-unavailable';}}
   let value;
   try{value=renderer.render(scene,camera);}
   catch(e){observer.abort();finishTable(invocation,null,false);finishRoster(invocation,null,false);finishMachine(invocation,null,false);failure('actual-render-threw',{phase,time,message:String(e)});throw e;}
   finally{active=null;}
   try{
     const contract=observer.complete(token);
     finishTable(invocation,contract,true);finishRoster(invocation,contract,true);finishMachine(invocation,contract,true);
     if(!contract.ok||invocation.beforeCount!==1||invocation.afterCount!==1){
       if(coldNestedCounterRefusal(invocation,contract,meta,time))return value;
       failure('actual-callback-contract-refused',{phase,time,contract,beforeCount:invocation.beforeCount,afterCount:invocation.afterCount,
         beforeReason:invocation.beforeReason,afterReason:invocation.afterReason,diagnostics:observer.diagnostics()});return value;
     }
     const session=phase==='xr'?renderer.xr.getSession():null,reference=phase==='xr'?renderer.xr.getReferenceSpace():null;
     const inputSources=session?Array.from(session.inputSources??[]).map(s=>({id:identify(s),handedness:s.handedness,
       targetRayMode:s.targetRayMode,hand:!!s.hand})):null;
     const record={phase,time,completedAt:performance.now(),contract,sourceCallbacksObserved:true,
       beforeCount:invocation.beforeCount,afterCount:invocation.afterCount,beforeReason:invocation.beforeReason,afterReason:invocation.afterReason,diagnostics:observer.diagnostics(),
       renderer:identify(renderer),scene:identify(scene),canvas:identify(canvas),context:identify(gl),
       actualCamera:identify(invocation.actualCamera),userCamera:identify(camera),rig:identify(rig),renderTarget:identify(invocation.target),
       session:identify(session),reference:identify(reference),frame:phase==='xr'?identify(frame):null,
       currentFrame:phase==='xr'?renderer.xr.getFrame()===frame:null,contextHealthy:renderer.getContext()===gl&&!gl.isContextLost(),canvasConnected:canvas.isConnected,
       inputSources,rigWorld:rig.matrixWorld.toArray(),sourceCameraLayers:camera.layers.mask,
       drawingBuffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],
       profile:meta.profile,scenery:meta.scenery,assets:meta.assets,lightingLoaded:meta.lightingLoaded,
       raw:localStorage.getItem(key)};
     latest=contract;counts[phase]++;rows.push(record);publish();
   }catch(e){failure('completed-observer-error',{phase,time,message:String(e)});}
   return value;
 }
 function dispose(){disposed=true;
   canvas.removeEventListener('webglcontextlost',onContext);canvas.removeEventListener('webglcontextrestored',onContext);
   restore('onBeforeRender',beforeHook,beforeSaved);restore('onAfterRender',afterHook,afterSaved);
   observer.abort();iwerDefaultFramebuffer?.dispose();
 }
 publish();const owner={render,dispose,setTableSource,bindRootRosterSource,bindMachine08Source};
 submittedSceneOwners.set(owner,current=>{
   if(current!==scene||disposed||disabled||!installed||method(scene,'onBeforeRender')!==beforeHook||method(scene,'onAfterRender')!==afterHook||
      typeof initialGetContext!=='function'||typeof initialIsContextLost!=='function'||
      method(renderer,'getContext')!==initialGetContext||method(gl,'isContextLost')!==initialIsContextLost)return false;
   if(initialGetContext.call(renderer)!==gl||method(gl,'isContextLost')!==initialIsContextLost)return false;
   return initialIsContextLost.call(gl)===false&&method(renderer,'getContext')===initialGetContext&&method(gl,'isContextLost')===initialIsContextLost;
 });
 if(machine08QA)bindMachine08Source('frame',owner);
 return owner;
}
