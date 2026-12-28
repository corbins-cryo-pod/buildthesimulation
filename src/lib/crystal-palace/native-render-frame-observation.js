// Local source-callback protocol fixture only, not wired into Palace.
// No render, scene/cache update, GL sync/readback, input, claim or action.
// The actual host must later bind its own normal direct render invocation
// and genuine renderer callbacks; local tests supply synthetic XR frames.
// Separate isolated IWER default-framebuffer QA evidence. Generic physical
// XR/base-layer and projection-layer guards remain strict. This brand only
// observes the real existing source setter on this actual renderer instance;
// no target resize, new GL operation or renderer mutation beyond pass-through.
const iwerExternalEvidence=new WeakMap();
export function createIwerExternalFramebufferObservation({renderer,canvas,IWER,device,system}={}){
 try{
  if(!renderer?.isWebGLRenderer||!IWER||!(device instanceof IWER.XRDevice)||!(system instanceof IWER.XRSystem)||
     device.stereoEnabled!==true||!canvas||!renderer.xr)return null;
  const gl=renderer.getContext(),descriptor=Object.getOwnPropertyDescriptor(renderer,'setRenderTargetFramebuffer');
  if(!gl||gl.canvas!==canvas||!descriptor||!Object.hasOwn(descriptor,'value')||typeof descriptor.value!=='function'||descriptor.writable!==true)return null;
  const original=descriptor.value;let sequence=0,current=null,disposed=false;
  const dimensions=(w,h)=>Number.isSafeInteger(w)&&w>0&&Number.isSafeInteger(h)&&h>0?[w,h]:null;
  const same=(a,b)=>!!a&&!!b&&a[0]===b[0]&&a[1]===b[1];
  function snap(target){
   const xr=renderer.xr,session=xr.getSession(),reference=xr.getReferenceSpace(),frame=xr.getFrame(),layer=xr.getBaseLayer();
   if(!xr.isPresenting||!(session instanceof IWER.XRSession)||!(frame instanceof IWER.XRFrame)||frame.session!==session||
      session.visibilityState!=='visible'||!reference||!(layer instanceof IWER.XRWebGLLayer)||session.renderState?.baseLayer!==layer||
      layer.framebuffer!==null||layer.context!==gl||renderer.getContext()!==gl||gl.canvas!==canvas||canvas.isConnected!==true||
      !target?.isWebGLRenderTarget||device.stereoEnabled!==true)return null;
   const buffer=dimensions(gl.drawingBufferWidth,gl.drawingBufferHeight),layerBuffer=dimensions(layer.framebufferWidth,layer.framebufferHeight),
         wrapperBuffer=dimensions(target.width,target.height),canvasBuffer=dimensions(canvas.width,canvas.height);
   if(!buffer||!wrapperBuffer||!same(buffer,layerBuffer)||!same(buffer,canvasBuffer))return null;
   return {xr,session,reference,frame,layer,target,buffer,wrapperBuffer};
  }
  function wrapped(...args){
   // Always preserve actual method argument/this/return/exception. An
   // observation error cannot modify or replace the existing operation.
   // Retire the prior witness before the real next setter. A throw or
   // reentrant call cannot leave an older null-framebuffer proof current.
   current=null;
   let value;try{value=original.apply(this,args);}catch(error){current=null;throw error;}
   try{
    if(!disposed&&this===renderer&&args.length===2&&args[1]===null){const s=snap(args[0]);if(s)current={...s,sequence:++sequence};}
   }catch{}
   return value;
  }
  Object.defineProperty(renderer,'setRenderTargetFramebuffer',{...descriptor,value:wrapped});
  function observe(s){
   try{
    if(disposed||!current||Object.getOwnPropertyDescriptor(renderer,'setRenderTargetFramebuffer')?.value!==wrapped||renderer.getRenderTarget()!==s.target)return null;
    const q=snap(s.target);
    if(!q||['xr','session','reference','frame','layer','target'].some(k=>q[k]!==current[k]||q[k]!==s[k])||
       !same(q.buffer,current.buffer)||!same(q.wrapperBuffer,current.wrapperBuffer))return null;
    return {sequence:current.sequence,buffer:q.buffer.slice(),wrapperBuffer:q.wrapperBuffer.slice()};
   }catch{return null;}
  }
  const owner=Object.freeze({dispose(){disposed=true;current=null;if(Object.getOwnPropertyDescriptor(renderer,'setRenderTargetFramebuffer')?.value===wrapped)Object.defineProperty(renderer,'setRenderTargetFramebuffer',descriptor);}});
  iwerExternalEvidence.set(owner,observe);return owner;
 }catch{return null;}
}
export function createSubmittedFrameObserver({T,renderer,scene,rig,camera,iwerDefaultFramebuffer=null}={}){
  const scope='synthetic-source-callback-protocol-only';
  const receipt=(ok,reason,fields={})=>Object.freeze({kind:'normal-render-submission-observation',scope,ok,reason,
    actualBrowserVerified:false,renderedSourceVerified:false,completeScene:false,pixelVisibilityVerified:false,
    claimVerified:false,inputAuthority:false,operationQualified:false,stereoCoverageVerified:false,...fields});
  let active=null,last=null,serial=0,trace=[];
  // Diagnostic only: retain the original guard's first refused category
  // and already-read source metadata rather than replacing a failed
  // callback with a generic footer reason. Never consult it for acceptance.
  const note=(stage,category,fields={})=>{if(trace.length<32)trace.push(Object.freeze({stage,category,...fields}));};
  const renderCounters=()=>({frame:renderer?.info?.render?.frame??null,calls:renderer?.info?.render?.calls??null});
  const diagnostics=()=>Object.freeze(trace.slice());
  const refusedSample=(stage,category,fields={})=>{note(stage,category,fields);return null;};
  const finite=v=>typeof v==='number'&&Number.isFinite(v);
  const list=(v,n)=>{if(!v||v.length!==n)return null;const a=[];for(let i=0;i<n;i++){if(!finite(v[i]))return null;a.push(v[i]);}return a;};
  const exact=(a,b)=>!!a&&!!b&&a.length===b.length&&a.every((v,i)=>v===b[i]);
  const near=(a,b,tol=1e-8)=>!!a&&!!b&&a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<=tol*Math.max(1,Math.abs(v),Math.abs(b[i])));
  const matrix=m=>{const a=list(m?.elements??m,16);return a?new T.Matrix4().fromArray(a):null;};
  const invertible=m=>m&&finite(m.determinant())&&Math.abs(m.determinant())>1e-12;
  const rigid=m=>{
    if(!invertible(m))return false;const e=m.elements,axes=[0,4,8].map(i=>new T.Vector3().fromArray(e,i));
    return Math.abs(e[3])+Math.abs(e[7])+Math.abs(e[11])+Math.abs(e[15]-1)<1e-7&&
      Math.abs(m.determinant()-1)<1e-6&&axes.every((u,i)=>Math.abs(u.lengthSq()-1)<1e-6&&axes.every((v,j)=>i===j||Math.abs(u.dot(v))<1e-6));
  };
  const integer=v=>Number.isSafeInteger(v)&&v>=0;
  const positive=v=>Number.isSafeInteger(v)&&v>0;
  const layers=o=>Number.isInteger(o?.layers?.mask)&&o.layers.mask===(o.layers.mask|0)?o.layers.mask:null;
  const dimensions=(w,h)=>positive(w)&&positive(h)?[w,h]:null;
  function viewport(v,bounds){
    const p=v?.isVector4?list(v.toArray(),4):list([v?.x,v?.y,v?.width,v?.height],4);
    if(!p||!bounds||!integer(p[0])||!integer(p[1])||!positive(p[2])||!positive(p[3])||
      p[0]+p[2]>bounds[0]||p[1]+p[3]>bounds[1])return null;
    return p;
  }
  const world=node=>{
    const chain=[];
    for(let n=node;n;n=n.parent){
      if(!n.isObject3D||chain.includes(n)||n.matrixWorldAutoUpdate!==true)return null;
      chain.push(n);if(n===scene)break;
      if(!n.parent?.children.includes(n))return null;
    }
    if(chain.at(-1)!==scene||scene.parent!==null)return null;
    const out=new T.Matrix4();
    for(let i=chain.length-1;i>=0;i--){
      const n=chain[i],m=n.matrixAutoUpdate===true?new T.Matrix4().compose(n.position,n.quaternion,n.scale):matrix(n.matrix);
      if(!invertible(m))return null;out.multiply(m);
    }
    return out;
  };
  const infoFrame=()=>renderer?.info?.render?.frame;
  const rawHealthy=s=>renderer?.getContext?.()===s.gl&&s.gl?.isContextLost?.()===false;
  const snapshotCamera=(c,stage='current-observation',label='camera')=>{
    const no=(why,fields)=>refusedSample(stage,label+'-'+why,fields);
    if(!c?.isCamera)return no('identity-invalid');
    const w=matrix(c.matrixWorld),wi=matrix(c.matrixWorldInverse),p=matrix(c.projectionMatrix),pi=matrix(c.projectionMatrixInverse),mask=layers(c);
    if(!rigid(w))return no('world-not-rigid',{world:w?.elements?.slice()??null});
    if(!invertible(p))return no('projection-not-invertible',{projection:p?.elements?.slice()??null});
    if(!wi)return no('world-inverse-invalid');
    if(!pi)return no('projection-inverse-invalid');
    if(mask===null)return no('layer-mask-invalid');
    if(!near(w.clone().invert().elements,wi.elements))return no('world-inverse-differ',{world:w.elements.slice(),inverse:wi.elements.slice()});
    if(!near(p.clone().invert().elements,pi.elements))return no('projection-inverse-differ',{projection:p.elements.slice(),inverse:pi.elements.slice()});
    return {world:w.elements.slice(),inverse:wi.elements.slice(),projection:p.elements.slice(),projectionInverse:pi.elements.slice(),layers:mask};
  };
  const cameraEqual=(a,b)=>!!a&&!!b&&a.layers===b.layers&&['world','inverse','projection','projectionInverse'].every(k=>exact(a[k],b[k]));
  function sample(s,actualCamera,stage='current-observation'){
    const no=(category,fields)=>refusedSample(stage,category,fields);
    if(!rawHealthy(s))return no('raw-context-unavailable');
    if(renderer.xr!==s.xr)return no('xr-manager-changed');
    if(renderer.getRenderTarget()!==s.target)return no('render-target-changed');
    if(camera.parent!==rig||!rig.children.includes(camera))return no('camera-rig-parent-changed');
    const currentRig=world(rig),actualRig=matrix(rig.matrixWorld);
    if(!rigid(currentRig)||!actualRig||!near(currentRig.elements,actualRig.elements))return no('rig-world-incoherent',{currentRig:currentRig?.elements?.slice()??null,actualRig:actualRig?.elements?.slice()??null});
    const sourceMask=layers(camera);
    if(sourceMask===null||sourceMask!==s.sourceMask)return no('source-camera-layer-changed',{sourceMask,expected:s.sourceMask});
    if(s.xr.isPresenting!==s.presenting)return no('xr-presentation-changed');
    if(!s.presenting){
      if(s.xr.getSession()!==null)return no('desktop-session-present');
      if(s.xr.getFrame()!==null)return no('desktop-frame-present');
      if(s.target!==null)return no('desktop-target-present');
      if(actualCamera!==camera||camera.isArrayCamera)return no('desktop-camera-identity');
      const desktop=snapshotCamera(camera,stage,'desktop-camera'),local=world(camera),buffer=dimensions(s.gl.drawingBufferWidth,s.gl.drawingBufferHeight);
      const vp=viewport(renderer.getCurrentViewport(new T.Vector4()),buffer);
      if(!desktop)return no('desktop-camera-world-projection-inverse-or-layer-invalid');
      if(!local||!near(local.elements,desktop.world))return no('desktop-camera-world-incoherent',{local:local?.elements?.slice()??null,world:desktop.world});
      if(!vp)return no('desktop-viewport-invalid',{buffer});
      return {actualCamera,rig:currentRig.elements.slice(),sourceMask,target:s.target,buffer,
        views:[{eye:'desktop',camera,viewport:vp,...desktop}],array:null,layerKind:'desktop'};
    }
    if(s.xr.enabled!==true)return no('xr-disabled');
    if(s.xr.getSession()!==s.session||s.session.visibilityState!=='visible')return no('xr-session-or-visibility-changed');
    if(s.xr.getReferenceSpace()!==s.reference)return no('xr-reference-changed');
    if(s.xr.getFrame()!==s.frame||s.frame.session!==s.session)return no('xr-frame-changed');
    if(s.xr.getCamera()!==actualCamera||!actualCamera?.isArrayCamera)return no('xr-array-camera-identity');
    if(!Array.isArray(actualCamera.cameras)||actualCamera.cameras.length!==2||actualCamera.cameras[0]===actualCamera.cameras[1])return no('xr-eye-camera-count-or-identity');
    if(s.xr.getBaseLayer()!==s.layer)return no('xr-layer-identity-changed');
    const pose=s.frame.getViewerPose(s.reference);
    if(!pose||!Array.isArray(pose.views)||pose.views.length!==2||pose.views[0]?.eye!=='left'||pose.views[1]?.eye!=='right')return no('xr-view-pose-or-eye-order');
    const array=snapshotCamera(actualCamera,stage,'xr-array-camera'),mask=sourceMask|0b110;
    if(!array||array.layers!==mask)return no('xr-array-camera-world-projection-inverse-or-layer',{expectedMask:mask,actualMask:array?.layers??null});
    const targetBounds=dimensions(s.target?.width,s.target?.height);
    if(!s.target?.isWebGLRenderTarget||!targetBounds)return no('xr-render-target-dimensions',{targetBounds});
    // Exact Three r182 WebXRManager source: baseLayer.getViewport or
    // current actual projection-layer binding's getViewSubImage viewport.
    // The latter metadata-only path requires the layer already be active
    // in renderState; actual manager made its binding at session setup.
    let layerBounds,readViewport,binding=null,layerKind;
    if(s.session.renderState?.baseLayer===s.layer&&typeof s.layer.getViewport==='function'){
      layerKind='base-layer';layerBounds=dimensions(s.layer.framebufferWidth,s.layer.framebufferHeight);
      readViewport=v=>s.layer.getViewport(v);
    }else if(Array.from(s.session.renderState?.layers??[]).includes(s.layer)&&typeof s.xr.getBinding==='function'){
      layerKind='projection-layer';layerBounds=dimensions(s.layer.textureWidth,s.layer.textureHeight);
      binding=s.xr.getBinding();if(!binding||typeof binding.getViewSubImage!=='function')return no('xr-projection-layer-binding');
      readViewport=v=>binding.getViewSubImage(s.layer,v)?.viewport; // metadata only, no texture reads
    }else return no('xr-render-state-layer-unavailable');
    let effectiveBounds=targetBounds,external=null;
    if(iwerDefaultFramebuffer!==null&&layerKind==='base-layer'){
      const observe=iwerExternalEvidence.get(iwerDefaultFramebuffer);external=observe?.(s)??null;
      if(!external||!exact(external.buffer,layerBounds)||!exact(external.wrapperBuffer,targetBounds))
        return no('iwer-default-framebuffer-source-unavailable',{layerBounds,targetBounds});
      effectiveBounds=external.buffer;layerKind='iwer-default-framebuffer';
    }else if(!layerBounds||!exact(layerBounds,targetBounds))return no('xr-target-layer-dimensions-differ',{layerKind,layerBounds,targetBounds});
    const views=[];
    for(let i=0;i<2;i++){
      const view=pose.views[i],eye=actualCamera.cameras[i],rawMatrix=matrix(view.transform?.matrix),rawProjection=matrix(view.projectionMatrix);
      const current=snapshotCamera(eye,stage,'xr-eye-'+i+'-camera'),rawViewport=viewport(readViewport(view),effectiveBounds),eyeViewport=viewport(eye.viewport,effectiveBounds);
      const expectedMask=mask&(i===0?0b011:0b101);
      const eyeIndex=i;
      if(!rigid(rawMatrix))return no('xr-raw-eye-transform',{eyeIndex});
      if(!invertible(rawProjection))return no('xr-raw-eye-projection',{eyeIndex});
      if(!current)return no('xr-eye-camera-world-projection-inverse-invalid',{eyeIndex});
      if(current.layers!==expectedMask)return no('xr-eye-camera-layer',{eyeIndex,expectedMask,actualMask:current.layers});
      if(!rawViewport||!exact(rawViewport,eyeViewport))return no('xr-eye-viewport-differ',{eyeIndex,rawViewport,eyeViewport,targetBounds});
      if(!near(currentRig.clone().multiply(rawMatrix).elements,current.world))return no('xr-eye-world-differ',{eyeIndex,rawTransform:rawMatrix.elements.slice(),world:current.world,rig:currentRig.elements.slice()});
      if(!near(rawProjection.elements,current.projection))return no('xr-eye-projection-differ',{eyeIndex,rawProjection:rawProjection.elements.slice(),projection:current.projection});
      views.push({eye:view.eye,camera:eye,viewport:eyeViewport,rawTransform:rawMatrix.elements.slice(),
        rawProjection:rawProjection.elements.slice(),...current});
    }
    // An actual XRWebGLLayer shares one framebuffer. Its two declared
    // eye rectangles must be distinct/non-overlapping for a stereo
    // callback observation. XRProjectionLayer may have separate texture
    // layout/slices; viewport metadata alone proves no stereo coverage.
    if(layerKind==='base-layer'||layerKind==='iwer-default-framebuffer'){
      const [a,b]=views.map(v=>v.viewport);
      if(Math.min(a[0]+a[2],b[0]+b[2])>Math.max(a[0],b[0])&&
         Math.min(a[1]+a[3],b[1]+b[3])>Math.max(a[1],b[1]))return no('xr-base-layer-viewports-overlap',{viewports:[a,b]});
    }
    return {actualCamera,rig:currentRig.elements.slice(),sourceMask,target:s.target,buffer:effectiveBounds,array,views,binding,layerKind,
      ...(external?{wrapperBuffer:external.wrapperBuffer,externalTargetSequence:external.sequence}:{})};
  }
  function same(a,b){
    return !!a&&!!b&&a.actualCamera===b.actualCamera&&a.target===b.target&&a.binding===b.binding&&a.layerKind===b.layerKind&&a.sourceMask===b.sourceMask&&
      exact(a.rig,b.rig)&&exact(a.buffer,b.buffer)&&(a.wrapperBuffer===b.wrapperBuffer||exact(a.wrapperBuffer,b.wrapperBuffer))&&
      a.externalTargetSequence===b.externalTargetSequence&&(a.array===b.array||cameraEqual(a.array,b.array))&&
      a.views.length===b.views.length&&a.views.every((v,i)=>{
        const q=b.views[i];return v.eye===q.eye&&v.camera===q.camera&&exact(v.viewport,q.viewport)&&cameraEqual(v,q)&&
          (v.rawTransform===q.rawTransform||exact(v.rawTransform,q.rawTransform))&&(v.rawProjection===q.rawProjection||exact(v.rawProjection,q.rawProjection));
      });
  }
  function sampleDifference(a,b,stage){
    if(!a||!b)return; // sample() already retained its first refusal.
    for(const k of ['actualCamera','target','binding','layerKind','sourceMask'])if(a[k]!==b[k]){note(stage,'snapshot-'+k+'-changed');return;}
    for(const k of ['rig','buffer'])if(!exact(a[k],b[k])){note(stage,'snapshot-'+k+'-changed',{before:a[k],after:b[k]});return;}
    if(a.array!==b.array&&!cameraEqual(a.array,b.array)){note(stage,'snapshot-array-camera-changed');return;}
    if(a.views.length!==b.views.length){note(stage,'snapshot-view-count-changed');return;}
    for(let i=0;i<a.views.length;i++){
      const v=a.views[i],q=b.views[i];
      for(const k of ['eye','camera','layers'])if(v[k]!==q[k]){note(stage,'snapshot-view-'+k+'-changed',{eyeIndex:i});return;}
      for(const k of ['viewport','world','inverse','projection','projectionInverse','rawTransform','rawProjection'])if(v[k]!==q[k]&&!exact(v[k],q[k])){note(stage,'snapshot-view-'+k+'-changed',{eyeIndex:i,before:v[k]??null,after:q[k]??null});return;}
    }
    note(stage,'snapshot-other-change');
  }
  const fail=reason=>{note('failure',reason);active=null;last=null;return receipt(false,reason);};
  function begin({mode,inspection,cinematic,reflection,frame=null,time}={}){
    if(active)return fail('nested-outer-invocation');
    last=null;trace=[];
    try{
      if(mode!=='normal-direct'||inspection!==false||cinematic!==false||reflection!==false||!finite(time)||
        !scene?.isScene||scene.parent!==null||!rig?.isObject3D||camera.parent!==rig||!renderer?.isWebGLRenderer||
        !renderer.xr||!integer(infoFrame()))return receipt(false,'unsupported-render-invocation');
      const xr=renderer.xr,presenting=xr.isPresenting;
      if(typeof presenting!=='boolean')return receipt(false,'unsupported-render-invocation');
      const gl=renderer.getContext(),target=renderer.getRenderTarget(),sourceMask=layers(camera);
      const s={token:Object.freeze({kind:'local-render-invocation',serial:++serial}),xr,presenting,gl,target,sourceMask,frame,time,
        startFrame:infoFrame(),phase:'begun',session:null,reference:null,layer:null};
      note('start','outer-invocation',{...renderCounters(),startFrame:s.startFrame,presenting});
      if(sourceMask===null||!rawHealthy(s))return receipt(false,'render-graphics-unavailable');
      if(presenting){
        s.session=xr.getSession();s.reference=xr.getReferenceSpace();s.layer=xr.getBaseLayer();
        if(xr.enabled!==true||!s.session||!s.reference||!s.layer||!frame||xr.getFrame()!==frame||frame.session!==s.session||
          s.session.visibilityState!=='visible'||!target?.isWebGLRenderTarget)return receipt(false,'current-xr-frame-unavailable');
      }else if(frame!==null||xr.getFrame()!==null||xr.getSession()!==null||target!==null)return receipt(false,'unsupported-desktop-render-target');
      active=s;return s.token;
    }catch{return fail('render-invocation-unavailable');}
  }
  function before(token,actualRenderer,actualScene,actualCamera,actualTarget){
    const s=active;
    try{
      note('before','actual-callback',{...renderCounters(),startFrame:s?.startFrame??null,active:!!s,phase:s?.phase??null,tokenMatches:!!s&&token===s.token,rendererMatches:actualRenderer===renderer,sceneMatches:actualScene===scene,targetMatches:!!s&&actualTarget===s.target});
      if(!s||token!==s.token||s.phase!=='begun'||actualRenderer!==renderer||actualScene!==scene||actualTarget!==s.target||
        infoFrame()!==s.startFrame)return fail('incorrect-before-render-callback');
      const q=sample(s,actualCamera,'before');if(!q)return fail('before-render-source-unavailable');
      s.before=q;s.phase='before';return receipt(false,'await-completed-render');
    }catch{return fail('before-render-source-unavailable');}
  }
  function after(token,actualRenderer,actualScene,actualCamera){
    const s=active;
    try{
      note('after','actual-callback',{...renderCounters(),startFrame:s?.startFrame??null,active:!!s,phase:s?.phase??null,tokenMatches:!!s&&token===s.token,rendererMatches:actualRenderer===renderer,sceneMatches:actualScene===scene,cameraMatches:!!s?.before&&actualCamera===s.before.actualCamera});
      if(!s||token!==s.token||s.phase!=='before'||actualRenderer!==renderer||actualScene!==scene||
        actualCamera!==s.before.actualCamera||infoFrame()!==s.startFrame+1)return fail('incorrect-after-render-callback');
      const q=sample(s,actualCamera,'after');if(!same(s.before,q)){sampleDifference(s.before,q,'after');return fail('after-render-source-changed');}
      s.after=q;s.phase='after';return receipt(false,'await-render-return');
    }catch{return fail('after-render-source-unavailable');}
  }
  function complete(token){
    const s=active;
    try{
      note('return','outer-render-return',{...renderCounters(),startFrame:s?.startFrame??null,active:!!s,phase:s?.phase??null,tokenMatches:!!s&&token===s.token});
      if(!s||token!==s.token||s.phase!=='after'||infoFrame()!==s.startFrame+1||
        !positive(renderer.info.render.calls))return fail('render-footer-incomplete');
      const q=sample(s,s.after.actualCamera,'return');if(!same(s.after,q)){sampleDifference(s.after,q,'return');return fail('render-footer-source-changed');}
      const views=q.views.map(v=>Object.freeze({eye:v.eye,viewport:Object.freeze(v.viewport.slice()),layers:v.layers,
        matrixWorld:Object.freeze(v.world.slice()),projectionMatrix:Object.freeze(v.projection.slice())}));
      const result=receipt(true,'synthetic-complete-submission-callback-protocol',{epoch:s.token.serial,
        renderFrame:infoFrame(),calls:renderer.info.render.calls,presenting:s.presenting,views:Object.freeze(views),
        buffer:Object.freeze(q.buffer.slice()),layerKind:q.layerKind,
        viewportLayout:q.layerKind==='base-layer'||q.layerKind==='iwer-default-framebuffer'?'non-overlapping-shared-framebuffer-rectangles':q.layerKind==='projection-layer'?'per-view-metadata-only':'desktop',
        ...(q.layerKind==='iwer-default-framebuffer'?{bufferSource:'actual-null-external-layer-and-drawing-buffer',wrapperBuffer:Object.freeze(q.wrapperBuffer.slice()),externalTargetSequence:q.externalTargetSequence}:{})});
      last={result,s,q};active=null;return result;
    }catch{return fail('render-footer-unavailable');}
  }
  // Positive only within the exact same current source state/frame; after
  // XR manager clears getFrame(), an earlier completed receipt is history.
  function observeCurrent(value){
    // Foreign/forged values do not retire the genuine latest receipt.
    // Once the authentic receipt fails a current observation, however,
    // it is permanently retired even if GL/session/camera later restores.
    const invalid=()=>receipt(false,'current-render-observation-unavailable');
    if(!last||last.result!==value)return invalid();
    const current=last;
    try{
      if(!active&&infoFrame()===current.result.renderFrame&&same(current.q,sample(current.s,current.q.actualCamera)))return current.result;
    }catch{}
    last=null;return invalid();
  }
  function abort(){return fail('render-invocation-aborted');}
  return Object.freeze({begin,before,after,complete,observeCurrent,abort,diagnostics});
}
