// Local source-callback protocol fixture only, not wired into Palace.
// No render, scene/cache update, GL sync/readback, input, claim or action.
// The actual host must later bind its own normal direct render invocation
// and genuine renderer callbacks; local tests supply synthetic XR frames.
export function createSubmittedFrameObserver({T,renderer,scene,rig,camera}={}){
  const scope='synthetic-source-callback-protocol-only';
  const receipt=(ok,reason,fields={})=>Object.freeze({kind:'normal-render-submission-observation',scope,ok,reason,
    actualBrowserVerified:false,renderedSourceVerified:false,completeScene:false,pixelVisibilityVerified:false,
    claimVerified:false,inputAuthority:false,operationQualified:false,stereoCoverageVerified:false,...fields});
  let active=null,last=null,serial=0;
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
  const snapshotCamera=c=>{
    if(!c?.isCamera)return null;
    const w=matrix(c.matrixWorld),wi=matrix(c.matrixWorldInverse),p=matrix(c.projectionMatrix),pi=matrix(c.projectionMatrixInverse),mask=layers(c);
    if(!rigid(w)||!invertible(p)||!wi||!pi||mask===null||!near(w.clone().invert().elements,wi.elements)||
      !near(p.clone().invert().elements,pi.elements))return null;
    return {world:w.elements.slice(),inverse:wi.elements.slice(),projection:p.elements.slice(),projectionInverse:pi.elements.slice(),layers:mask};
  };
  const cameraEqual=(a,b)=>!!a&&!!b&&a.layers===b.layers&&['world','inverse','projection','projectionInverse'].every(k=>exact(a[k],b[k]));
  function sample(s,actualCamera){
    if(!rawHealthy(s)||renderer.xr!==s.xr||renderer.getRenderTarget()!==s.target||camera.parent!==rig||!rig.children.includes(camera))return null;
    const currentRig=world(rig),actualRig=matrix(rig.matrixWorld);
    if(!rigid(currentRig)||!actualRig||!near(currentRig.elements,actualRig.elements))return null;
    const sourceMask=layers(camera);
    if(sourceMask===null||sourceMask!==s.sourceMask)return null;
    if(s.xr.isPresenting!==s.presenting)return null;
    if(!s.presenting){
      if(s.xr.getSession()!==null||s.xr.getFrame()!==null||s.target!==null||actualCamera!==camera||camera.isArrayCamera)return null;
      const desktop=snapshotCamera(camera),local=world(camera),buffer=dimensions(s.gl.drawingBufferWidth,s.gl.drawingBufferHeight);
      const vp=viewport(renderer.getCurrentViewport(new T.Vector4()),buffer);
      if(!desktop||!local||!near(local.elements,desktop.world)||!vp)return null;
      return {actualCamera,rig:currentRig.elements.slice(),sourceMask,target:s.target,buffer,
        views:[{eye:'desktop',camera,viewport:vp,...desktop}],array:null,layerKind:'desktop'};
    }
    if(s.xr.enabled!==true||s.xr.getSession()!==s.session||s.session.visibilityState!=='visible'||s.xr.getReferenceSpace()!==s.reference||
      s.xr.getFrame()!==s.frame||s.frame.session!==s.session||s.xr.getCamera()!==actualCamera||!actualCamera?.isArrayCamera||
      !Array.isArray(actualCamera.cameras)||actualCamera.cameras.length!==2||actualCamera.cameras[0]===actualCamera.cameras[1]||s.xr.getBaseLayer()!==s.layer)return null;
    const pose=s.frame.getViewerPose(s.reference);
    if(!pose||!Array.isArray(pose.views)||pose.views.length!==2||pose.views[0]?.eye!=='left'||pose.views[1]?.eye!=='right')return null;
    const array=snapshotCamera(actualCamera),mask=sourceMask|0b110;
    if(!array||array.layers!==mask)return null;
    const targetBounds=dimensions(s.target?.width,s.target?.height);
    if(!s.target?.isWebGLRenderTarget||!targetBounds)return null;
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
      binding=s.xr.getBinding();if(!binding||typeof binding.getViewSubImage!=='function')return null;
      readViewport=v=>binding.getViewSubImage(s.layer,v)?.viewport; // metadata only, no texture reads
    }else return null;
    if(!layerBounds||!exact(layerBounds,targetBounds))return null;
    const views=[];
    for(let i=0;i<2;i++){
      const view=pose.views[i],eye=actualCamera.cameras[i],rawMatrix=matrix(view.transform?.matrix),rawProjection=matrix(view.projectionMatrix);
      const current=snapshotCamera(eye),rawViewport=viewport(readViewport(view),targetBounds),eyeViewport=viewport(eye.viewport,targetBounds);
      const expectedMask=mask&(i===0?0b011:0b101);
      if(!rigid(rawMatrix)||!invertible(rawProjection)||!current||current.layers!==expectedMask||!rawViewport||
        !exact(rawViewport,eyeViewport)||!near(currentRig.clone().multiply(rawMatrix).elements,current.world)||
        !near(rawProjection.elements,current.projection))return null;
      views.push({eye:view.eye,camera:eye,viewport:eyeViewport,rawTransform:rawMatrix.elements.slice(),
        rawProjection:rawProjection.elements.slice(),...current});
    }
    // An actual XRWebGLLayer shares one framebuffer. Its two declared
    // eye rectangles must be distinct/non-overlapping for a stereo
    // callback observation. XRProjectionLayer may have separate texture
    // layout/slices; viewport metadata alone proves no stereo coverage.
    if(layerKind==='base-layer'){
      const [a,b]=views.map(v=>v.viewport);
      if(Math.min(a[0]+a[2],b[0]+b[2])>Math.max(a[0],b[0])&&
         Math.min(a[1]+a[3],b[1]+b[3])>Math.max(a[1],b[1]))return null;
    }
    return {actualCamera,rig:currentRig.elements.slice(),sourceMask,target:s.target,buffer:targetBounds,array,views,binding,layerKind};
  }
  function same(a,b){
    return !!a&&!!b&&a.actualCamera===b.actualCamera&&a.target===b.target&&a.binding===b.binding&&a.layerKind===b.layerKind&&a.sourceMask===b.sourceMask&&
      exact(a.rig,b.rig)&&exact(a.buffer,b.buffer)&&(a.array===b.array||cameraEqual(a.array,b.array))&&
      a.views.length===b.views.length&&a.views.every((v,i)=>{
        const q=b.views[i];return v.eye===q.eye&&v.camera===q.camera&&exact(v.viewport,q.viewport)&&cameraEqual(v,q)&&
          (v.rawTransform===q.rawTransform||exact(v.rawTransform,q.rawTransform))&&(v.rawProjection===q.rawProjection||exact(v.rawProjection,q.rawProjection));
      });
  }
  const fail=reason=>{active=null;last=null;return receipt(false,reason);};
  function begin({mode,inspection,cinematic,reflection,frame=null,time}={}){
    if(active)return fail('nested-outer-invocation');
    last=null;
    try{
      if(mode!=='normal-direct'||inspection!==false||cinematic!==false||reflection!==false||!finite(time)||
        !scene?.isScene||scene.parent!==null||!rig?.isObject3D||camera.parent!==rig||!renderer?.isWebGLRenderer||
        !renderer.xr||!integer(infoFrame()))return receipt(false,'unsupported-render-invocation');
      const xr=renderer.xr,presenting=xr.isPresenting;
      if(typeof presenting!=='boolean')return receipt(false,'unsupported-render-invocation');
      const gl=renderer.getContext(),target=renderer.getRenderTarget(),sourceMask=layers(camera);
      const s={token:Object.freeze({kind:'local-render-invocation',serial:++serial}),xr,presenting,gl,target,sourceMask,frame,time,
        startFrame:infoFrame(),phase:'begun',session:null,reference:null,layer:null};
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
      if(!s||token!==s.token||s.phase!=='begun'||actualRenderer!==renderer||actualScene!==scene||actualTarget!==s.target||
        infoFrame()!==s.startFrame)return fail('incorrect-before-render-callback');
      const q=sample(s,actualCamera);if(!q)return fail('before-render-source-unavailable');
      s.before=q;s.phase='before';return receipt(false,'await-completed-render');
    }catch{return fail('before-render-source-unavailable');}
  }
  function after(token,actualRenderer,actualScene,actualCamera){
    const s=active;
    try{
      if(!s||token!==s.token||s.phase!=='before'||actualRenderer!==renderer||actualScene!==scene||
        actualCamera!==s.before.actualCamera||infoFrame()!==s.startFrame+1)return fail('incorrect-after-render-callback');
      const q=sample(s,actualCamera);if(!same(s.before,q))return fail('after-render-source-changed');
      s.after=q;s.phase='after';return receipt(false,'await-render-return');
    }catch{return fail('after-render-source-unavailable');}
  }
  function complete(token){
    const s=active;
    try{
      if(!s||token!==s.token||s.phase!=='after'||infoFrame()!==s.startFrame+1||
        !positive(renderer.info.render.calls))return fail('render-footer-incomplete');
      const q=sample(s,s.after.actualCamera);if(!same(s.after,q))return fail('render-footer-source-changed');
      const views=q.views.map(v=>Object.freeze({eye:v.eye,viewport:Object.freeze(v.viewport.slice()),layers:v.layers,
        matrixWorld:Object.freeze(v.world.slice()),projectionMatrix:Object.freeze(v.projection.slice())}));
      const result=receipt(true,'synthetic-complete-submission-callback-protocol',{epoch:s.token.serial,
        renderFrame:infoFrame(),calls:renderer.info.render.calls,presenting:s.presenting,views:Object.freeze(views),
        buffer:Object.freeze(q.buffer.slice()),layerKind:q.layerKind,
        viewportLayout:q.layerKind==='base-layer'?'non-overlapping-shared-framebuffer-rectangles':q.layerKind==='projection-layer'?'per-view-metadata-only':'desktop'});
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
  return Object.freeze({begin,before,after,complete,observeCurrent,abort});
}
