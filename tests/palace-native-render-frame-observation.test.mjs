import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createSubmittedFrameObserver} from '../src/lib/crystal-palace/native-render-frame-observation.js';

// Actual Three scene/camera/matrix semantics, with deliberately synthetic
// renderer callback protocol and XR objects. No browser/GL/headset proof.
function fixture(presenting=false,projectionLayer=false){
  const scene=new T.Scene(),rig=new T.Group(),camera=new T.PerspectiveCamera(66,1.5,.04,80);
  rig.position.set(2,1.1,-3);rig.rotation.y=.2;scene.add(rig);rig.add(camera);
  camera.position.set(0,.52,0);scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  const gl={drawingBufferWidth:1100,drawingBufferHeight:800,lost:false,isContextLost(){return this.lost;}};
  const viewport=new T.Vector4(0,0,1100,800),target=presenting?new T.WebGLRenderTarget(2000,1000):null;
  const session={visibilityState:'visible',renderState:null},reference={},rawViews=[],eyes=[];
  const layer=projectionLayer?{textureWidth:2000,textureHeight:1000}:{framebufferWidth:2000,framebufferHeight:1000,getViewport:v=>v.rawViewport};
  session.renderState=projectionLayer?{layers:[layer]}:{baseLayer:layer};
  const binding={getViewSubImage:(l,v)=>{assert.equal(l,layer);return {viewport:v.rawViewport};}};
  for(let i=0;i<2;i++){
    const eye=new T.PerspectiveCamera(70,1,.04,80),local=new T.Matrix4().makeTranslation(i===0?-.032:.032,.52,0);
    eye.matrix.copy(local);eye.matrixWorld.copy(rig.matrixWorld).multiply(local);eye.matrixWorldInverse.copy(eye.matrixWorld).invert();
    eye.layers.mask=i===0?3:5;eye.viewport=new T.Vector4(i*1000,0,1000,1000);eyes.push(eye);
    rawViews.push({eye:i===0?'left':'right',transform:{matrix:local.toArray()},projectionMatrix:eye.projectionMatrix.toArray(),
      rawViewport:{x:i*1000,y:0,width:1000,height:1000}});
  }
  const array=new T.ArrayCamera(eyes);array.layers.mask=7;array.matrixWorld.copy(eyes[0].matrixWorld);array.matrixWorldInverse.copy(array.matrixWorld).invert();
  array.projectionMatrix.copy(eyes[0].projectionMatrix);array.projectionMatrixInverse.copy(array.projectionMatrix).invert();
  const frame={session,getViewerPose:r=>{assert.equal(r,reference);return {views:rawViews};}};
  const xr={isPresenting:presenting,enabled:true,frame:presenting?frame:null,session:presenting?session:null,reference,layer,
    getFrame(){return this.frame;},getSession(){return this.session;},getReferenceSpace(){return this.reference;},
    getCamera:()=>array,getBaseLayer(){return this.layer;},getBinding:()=>binding};
  const renderer={isWebGLRenderer:true,xr,info:{render:{frame:5,calls:0}},target,
    getContext:()=>gl,getRenderTarget(){return this.target;},getCurrentViewport:t=>t.copy(viewport)};
  const observe=createSubmittedFrameObserver({T,renderer,scene,rig,camera});
  const start=(extra={})=>observe.begin({mode:'normal-direct',inspection:false,cinematic:false,reflection:false,
    frame:presenting?xr.frame:null,time:123,...extra});
  const before=(token,extra={})=>observe.before(token,extra.renderer??renderer,extra.scene??scene,extra.camera??(presenting?array:camera),
    Object.hasOwn(extra,'target')?extra.target:target);
  const footer=()=>{renderer.info.render.frame++;renderer.info.render.calls=5;};
  const after=(token,extra={})=>observe.after(token,extra.renderer??renderer,extra.scene??scene,extra.camera??(presenting?array:camera));
  function finish(){const token=start();assert.equal(before(token).reason,'await-completed-render');footer();assert.equal(after(token).reason,'await-render-return');return observe.complete(token);}
  const caches=()=>[scene,rig,camera,...eyes,array].map(c=>[c.matrix.toArray(),c.matrixWorld.toArray(),c.matrixWorldInverse?.toArray()??null,c.matrixWorldNeedsUpdate]);
  return {scene,rig,camera,gl,viewport,target,session,reference,frame,rawViews,eyes,array,xr,renderer,observe,start,before,footer,after,finish,caches};
}
test('local desktop normal callback submission exact current real Three camera, no actual browser or render authority',()=>{
  const f=fixture(),initial=f.caches(),q=f.finish();
  assert.equal(q.ok,true,q.reason);assert.equal(q.scope,'synthetic-source-callback-protocol-only');
  assert.deepEqual(q.views[0].viewport,[0,0,1100,800]);assert.equal(q.views[0].eye,'desktop');assert.equal(q.renderFrame,6);
  assert.equal(q.actualBrowserVerified,false);assert.equal(q.renderedSourceVerified,false);assert.equal(q.inputAuthority,false);
  assert.equal(q.pixelVisibilityVerified,false);assert.equal(q.completeScene,false);assert.equal(q.operationQualified,false);
  assert.ok(Object.isFrozen(q)&&Object.isFrozen(q.views[0].matrixWorld));assert.deepEqual(f.caches(),initial);
  assert.equal(f.observe.observeCurrent(q),q);assert.equal(f.observe.observeCurrent({...q}).ok,false);assert.equal(f.observe.observeCurrent(q),q);
  f.rig.position.x+=.001;assert.equal(f.observe.observeCurrent(q).ok,false); // no scene cache update
  f.rig.position.x-=.001;assert.equal(f.observe.observeCurrent(q).ok,false); // observed invalid cannot resurrect
  assert.deepEqual(f.caches(),initial);
});
test('local exact two actual Three eye cameras match synthetic raw XR views in both current layer protocols',()=>{
  for(const projectionLayer of [false,true]){
    const f=fixture(true,projectionLayer),initial=f.caches(),q=f.finish();
    assert.equal(q.ok,true,q.reason);assert.deepEqual(q.views.map(v=>[v.eye,v.layers,v.viewport]),[['left',3,[0,0,1000,1000]],['right',5,[1000,0,1000,1000]]]);
    assert.deepEqual(q.buffer,[2000,1000]);assert.equal(q.actualBrowserVerified,false);assert.deepEqual(f.caches(),initial);
    assert.equal(f.observe.observeCurrent(q),q);f.xr.frame=null;assert.equal(f.observe.observeCurrent(q).ok,false);
  }
});
test('synthetic actual invocation callback protocol rejects wrong/nested/foreign/incomplete/other render paths',()=>{
  for(const extra of [{mode:'cinematic'},{inspection:true},{cinematic:true},{reflection:true},{time:NaN}]){
    const f=fixture();assert.equal(f.start(extra).ok,false);
  }
  let f=fixture(),t=f.start();assert.equal(f.start().reason,'nested-outer-invocation');assert.equal(f.before(t).ok,false);
  for(const key of ['renderer','scene','camera','target']){
    f=fixture();t=f.start();assert.equal(f.before(t,{[key]:key==='scene'?new T.Scene():{}}).ok,false);
  }
  f=fixture();t=f.start();assert.equal(f.observe.complete(t).reason,'render-footer-incomplete');
  f=fixture();t=f.start();f.before(t);assert.equal(f.observe.complete(t).reason,'render-footer-incomplete');
  f=fixture();t=f.start();f.before(t);assert.equal(f.before(t).reason,'incorrect-before-render-callback');
  f=fixture();t=f.start();f.before(t);f.footer();assert.equal(f.after(t,{camera:new T.PerspectiveCamera()}).reason,'incorrect-after-render-callback');
  f=fixture();t=f.start();f.before(t);f.footer();f.after(t);f.renderer.info.render.calls=0;assert.equal(f.observe.complete(t).reason,'render-footer-incomplete');
  f=fixture();t=f.start();f.before(t);f.footer();f.after(t);f.gl.lost=true;assert.equal(f.observe.complete(t).reason,'render-footer-source-changed');
  f=fixture();t=f.start();f.before(t);f.footer();f.after(t);f.renderer.getContext=()=>({...f.gl});assert.equal(f.observe.complete(t).reason,'render-footer-source-changed');
  f=fixture();t=f.start();f.before(t);f.footer();f.after(t);assert.equal(f.after(t).reason,'incorrect-after-render-callback');
  f=fixture();t=f.start();f.before(t);f.footer();f.renderer.info.render.frame++;assert.equal(f.after(t).reason,'incorrect-after-render-callback');
  f=fixture();const last=f.finish();assert.equal(f.observe.observeCurrent(last).ok,true);f.renderer.info.render.frame++;assert.equal(f.observe.observeCurrent(last).ok,false);
  f=fixture();const older=f.finish();f.start();assert.equal(f.observe.observeCurrent(older).ok,false);
  f=fixture();t=f.start();f.before(t);f.footer();f.rig.position.x+=.001;assert.equal(f.after(t).reason,'after-render-source-changed');
  f=fixture();t=f.start();f.before(t);f.footer();f.after(t);f.observe.abort();assert.equal(f.observe.complete(t).ok,false);
});
test('current XR callback rejects raw frame/session/reference/actual camera/eye/projection/layer/viewport mismatch and loss',()=>{
  const mutations=[
    f=>{f.xr.frame={...f.frame};},f=>{f.xr.session={...f.session};},f=>{f.xr.reference={};},f=>{f.session.visibilityState='hidden';},
    f=>{f.rawViews[0].eye='right';},f=>{f.rawViews.pop();},f=>{f.array.cameras=[f.eyes[0],f.eyes[0]];},
    f=>{f.eyes[0].projectionMatrix.elements[0]+=.1;f.eyes[0].projectionMatrixInverse.copy(f.eyes[0].projectionMatrix).invert();},
    f=>{f.eyes[0].matrixWorld.elements[12]+=.01;f.eyes[0].matrixWorldInverse.copy(f.eyes[0].matrixWorld).invert();},
    f=>{f.eyes[0].matrixWorldInverse.elements[0]+=.1;},f=>{f.eyes[0].layers.mask=7;},f=>{f.array.layers.mask=1;},
    f=>{f.eyes[0].viewport.z=999;},f=>{f.rawViews[0].rawViewport.width=2001;},f=>{f.target.width=1900;},f=>{f.xr.layer={};},
    f=>{f.renderer.target=new T.WebGLRenderTarget(2000,1000);},f=>{f.session.renderState={layers:[]};},
    f=>{f.gl.lost=true;},f=>{f.rig.position.z+=.01;}
  ];
  for(const mutate of mutations){const f=fixture(true),token=f.start();mutate(f);
    assert.equal(f.before(token).ok,false);
    f.footer();assert.equal(f.after(token).ok,false);assert.equal(f.observe.complete(token).ok,false);
  }
  const f=fixture(true),token=f.start();assert.equal(f.before(token).reason,'await-completed-render');f.footer();
  f.eyes[1].viewport.x+=1;assert.equal(f.after(token).reason,'after-render-source-changed');assert.equal(f.observe.complete(token).ok,false);
  const prior=fixture(true),q=prior.finish();assert.equal(q.ok,true);prior.xr.reference={};assert.equal(prior.observe.observeCurrent(q).ok,false);
});

test('authentic completed frame loss/restore retires exact old receipt permanently; new complete epoch and projection metadata remain explicit',()=>{
  for(const presenting of [false,true]){
    const f=fixture(presenting),old=f.finish();assert.equal(old.ok,true);
    assert.equal(f.observe.observeCurrent({...old}).ok,false);assert.equal(f.observe.observeCurrent(old),old);
    f.gl.lost=true;assert.equal(f.observe.observeCurrent(old).ok,false);
    f.gl.lost=false;assert.equal(f.observe.observeCurrent(old).ok,false);
    if(presenting)f.xr.frame={...f.frame};
    const fresh=f.finish();assert.equal(fresh.ok,true,fresh.reason);assert.notEqual(fresh.epoch,old.epoch);
    assert.equal(f.observe.observeCurrent(old).ok,false);assert.equal(f.observe.observeCurrent(fresh),fresh);
  }
  const base=fixture(true),t=base.start();
  base.rawViews[1].rawViewport.x=0;base.eyes[1].viewport.x=0;
  assert.equal(base.before(t).reason,'before-render-source-unavailable');
  const projection=fixture(true,true);
  projection.rawViews[1].rawViewport.x=0;projection.eyes[1].viewport.x=0;
  const q=projection.finish();assert.equal(q.ok,true,q.reason);
  assert.equal(q.layerKind,'projection-layer');assert.equal(q.viewportLayout,'per-view-metadata-only');
  assert.equal(q.stereoCoverageVerified,false);assert.equal(q.actualBrowserVerified,false);
  const sideBySide=fixture(true).finish();assert.equal(sideBySide.ok,true);
  assert.equal(sideBySide.viewportLayout,'non-overlapping-shared-framebuffer-rectangles');
  assert.equal(sideBySide.stereoCoverageVerified,false);
});

test('isolated actual-source QA wrapper fixture uses one existing normal render call, stock callback restoration, and no normal fallback draw',async()=>{
  const {createPalaceSubmittedFrameQA}=await import('../src/lib/crystal-palace/palace-submitted-frame-qa.js');
  const scene=new T.Scene(),rig=new T.Group(),camera=new T.PerspectiveCamera(66,1.5,.04,80);
  scene.add(rig);rig.add(camera);scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  const canvas=new EventTarget();Object.defineProperty(canvas,'isConnected',{value:true});
  const gl={drawingBufferWidth:1100,drawingBufferHeight:800,isContextLost:()=>false};
  const root={dataset:{}},meta={inspection:false,profile:'balanced',scenery:'loaded',assets:['palace','machines','forest'],lightingLoaded:true};
  let renders=0,throwRender=false;const sentinel={returnValue:true};
  const xr={isPresenting:false,enabled:true,getSession:()=>null,getFrame:()=>null};
  const renderer={isWebGLRenderer:true,xr,info:{render:{frame:0,calls:0}},getContext:()=>gl,getRenderTarget:()=>null,
    getCurrentViewport:t=>t.set(0,0,1100,800),render(s,c){
      renders++;assert.equal(s,scene);assert.equal(c,camera);if(throwRender)throw Error('intentional renderer fixture throw');
      s.onBeforeRender(renderer,s,c,null);renderer.info.render.frame++;renderer.info.render.calls=3;
      s.onAfterRender(renderer,s,c);return sentinel;
    }};
  // Disposable fixture reading only; real app reads actual localStorage.
  const d=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>null},configurable:true});
  try{
    const initial=[scene.matrixWorld.toArray(),rig.matrixWorld.toArray(),camera.matrixWorld.toArray()];
    const qa=createPalaceSubmittedFrameQA({T,root,renderer,scene,rig,camera,canvas});
    assert.equal(qa.render(1,null,{...meta,scenery:'loading'}),sentinel);assert.equal(renders,1);
    assert.equal(qa.render(2,null,meta),sentinel);assert.equal(qa.render(3,null,meta),sentinel);
    assert.equal(qa.render(4,null,meta),sentinel);assert.equal(renders,4);
    const result=JSON.parse(root.dataset.submittedFrameQa);assert.equal(result.rows.length,2);assert.deepEqual(result.failures,[]);
    assert.ok(result.rows.every(r=>r.beforeCount===1&&r.afterCount===1&&r.contract.ok&&r.raw===null));
    assert.deepEqual([scene.matrixWorld.toArray(),rig.matrixWorld.toArray(),camera.matrixWorld.toArray()],initial);
    qa.dispose();assert.equal(scene.onBeforeRender,T.Object3D.prototype.onBeforeRender);assert.equal(scene.onAfterRender,T.Object3D.prototype.onAfterRender);
    assert.equal(Object.hasOwn(scene,'onBeforeRender'),false);
    const unknown=()=>{};scene.onBeforeRender=unknown;
    const disabled=createPalaceSubmittedFrameQA({T,root,renderer,scene,rig,camera,canvas});
    assert.equal(disabled.render(5,null,meta),sentinel);assert.equal(renders,5);assert.equal(scene.onBeforeRender,unknown);
    assert.equal(JSON.parse(root.dataset.submittedFrameQa).failures[0].reason,'unknown-existing-scene-hook');
    disabled.dispose();delete scene.onBeforeRender;
    const failed=createPalaceSubmittedFrameQA({T,root,renderer,scene,rig,camera,canvas});throwRender=true;
    assert.throws(()=>failed.render(6,null,meta),/intentional renderer fixture throw/);assert.equal(renders,6);
    assert.equal(JSON.parse(root.dataset.submittedFrameQa).failures[0].reason,'actual-render-threw');failed.dispose();
  }finally{if(d)Object.defineProperty(globalThis,'localStorage',d);else delete globalThis.localStorage;}
});

test('diagnostic-only callback trace preserves exact refusal and prior counter/source category through generic footer',()=>{
  const f=fixture(),token=f.start();f.renderer.info.render.frame+=2;
  assert.equal(f.before(token).reason,'incorrect-before-render-callback');
  f.footer();assert.equal(f.after(token).reason,'incorrect-after-render-callback');
  assert.equal(f.observe.complete(token).reason,'render-footer-incomplete');
  const trace=f.observe.diagnostics();assert.deepEqual(trace.filter(x=>['start','before','after','return'].includes(x.stage)).map(x=>[x.stage,x.frame,x.calls]),[['start',5,0],['before',7,0],['after',8,5],['return',8,5]]);
  assert.equal(trace.find(x=>x.stage==='before').startFrame,5);assert.equal(trace.find(x=>x.stage==='after').active,false);
  assert.equal(trace.find(x=>x.stage==='failure').category,'incorrect-before-render-callback');
  const cases=[
    [x=>x.gl.lost=true,'raw-context-unavailable'],[x=>x.xr.reference={},'xr-reference-changed'],[x=>x.xr.session={},'xr-session-or-visibility-changed'],
    [x=>x.xr.layer={},'xr-layer-identity-changed'],[x=>x.rig.position.z+=.02,'rig-world-incoherent'],
    [x=>x.rawViews[1].rawViewport.x+=1,'xr-eye-viewport-differ'],[x=>x.rawViews[1].projectionMatrix[0]*=1.2,'xr-eye-projection-differ'],
    [x=>x.rawViews[1].transform.matrix[12]+=.03,'xr-eye-world-differ'],[x=>x.renderer.target=new T.WebGLRenderTarget(2000,1000),'render-target-changed']
  ];
  for(const [mutate,expected] of cases){const x=fixture(true),t=x.start();mutate(x);assert.equal(x.before(t).reason,'before-render-source-unavailable');x.footer();assert.equal(x.after(t).ok,false);assert.equal(x.observe.complete(t).reason,'render-footer-incomplete');
    assert.equal(x.observe.diagnostics().find(q=>q.stage==='before'&&q.category!=='actual-callback')?.category,expected);}
  const x=fixture(),t=x.start();assert.equal(x.before(t).reason,'await-completed-render');x.footer();x.viewport.set(1,0,1099,800);
  assert.equal(x.after(t).reason,'after-render-source-changed');assert.equal(x.observe.complete(t).reason,'render-footer-incomplete');
  assert.equal(x.observe.diagnostics().find(q=>q.stage==='after'&&q.category!=='actual-callback').category,'snapshot-view-viewport-changed');
  const ok=fixture(true),receipt=ok.finish();assert.equal(receipt.ok,true);assert.deepEqual(ok.observe.diagnostics().map(q=>q.stage),['start','before','after','return']);
  assert.equal(receipt.inputAuthority,false);assert.equal(receipt.actualBrowserVerified,false);
});

test('only exact first cold Balanced nested-counter refusal retained nonpassing, later normal strict naturally invoked receipts required',async()=>{
 const {createPalaceSubmittedFrameQA}=await import('../src/lib/crystal-palace/palace-submitted-frame-qa.js');
 const originalStorage=Object.getOwnPropertyDescriptor(globalThis,'localStorage');Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>null},configurable:true});
 try{
  function setup(profile='balanced'){
   const scene=new T.Scene(),rig=new T.Group(),camera=new T.PerspectiveCamera(66,1.5,.04,80);scene.add(rig);rig.add(camera);scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
   const canvas=new EventTarget();Object.defineProperty(canvas,'isConnected',{value:true});const root={dataset:{}};
   const gl={drawingBufferWidth:1100,drawingBufferHeight:800,isContextLost:()=>false};let calls=0,increment=1;
   const xr={isPresenting:false,enabled:true,getSession:()=>null,getFrame:()=>null};
   const renderer={isWebGLRenderer:true,xr,info:{render:{frame:0,calls:0}},getContext:()=>gl,getRenderTarget:()=>null,getCurrentViewport:t=>t.set(0,0,1100,800),render(s,c){
    calls++;s.onBeforeRender(renderer,s,c,null);renderer.info.render.frame+=increment;renderer.info.render.calls=333;s.onAfterRender(renderer,s,c);return calls;}};
   const meta={inspection:false,profile,scenery:profile==='balanced'?'loaded':'deferred',assets:profile==='balanced'?['palace','machines','forest']:['palace','machines'],lightingLoaded:profile==='balanced'};
   const qa=createPalaceSubmittedFrameQA({T,root,renderer,scene,rig,camera,canvas});return {qa,renderer,step(n=1){increment=n;return qa.render(calls+1,null,meta);},data:()=>JSON.parse(root.dataset.submittedFrameQa),count:()=>calls};
  }
  const balanced=setup();assert.equal(balanced.step(20),1);let q=balanced.data();assert.equal(q.warmupRefusals.length,1);assert.equal(q.warmupRefusals[0].contract.ok,false);assert.equal(q.warmupRefusals[0].verified,false);assert.equal(q.warmupRefusals[0].nonpassing,true);assert.deepEqual(q.rows,[]);assert.deepEqual(q.failures,[]);
  assert.equal(balanced.step(),2);assert.equal(balanced.step(),3);q=balanced.data();assert.deepEqual(q.rows.map(r=>r.contract.renderFrame),[21,22]);assert.deepEqual(q.failures,[]);assert.equal(q.warmupRefusals.length,1);assert.equal(balanced.count(),3);balanced.qa.dispose();
  for(const [profile,first] of [['balanced',19],['balanced',21],['fast',20]]){const bad=setup(profile);assert.equal(bad.step(first),1);assert.equal(bad.data().warmupRefusals.length,0);assert.equal(bad.data().failures.length,1);bad.step();assert.deepEqual(bad.data().rows,[]);bad.qa.dispose();}
  const repeated=setup();repeated.step(20);repeated.step(20);assert.equal(repeated.data().warmupRefusals.length,1);assert.equal(repeated.data().failures.length,1);assert.deepEqual(repeated.data().rows,[]);repeated.qa.dispose();
  const natural=setup();natural.step();natural.step();assert.equal(natural.data().warmupRefusals.length,0);assert.equal(natural.data().rows.length,2);natural.qa.dispose();
 }finally{if(originalStorage)Object.defineProperty(globalThis,'localStorage',originalStorage);else delete globalThis.localStorage;}
});

test('isolated synthetic IWER default-framebuffer source proof requires actual observed existing null setter, generic mismatch still refuses',async()=>{
 const {createIwerExternalFramebufferObservation}=await import('../src/lib/crystal-palace/native-render-frame-observation.js');
 // Deliberately synthetic emulated classes and real Three target/cameras;
 // this exercises the private source protocol, not actual IWER/browser/GL.
 class XRDevice{stereoEnabled=true;}class XRSystem{}class XRSession{}class XRFrame{}class XRWebGLLayer{}
 const IWER={XRDevice,XRSystem,XRSession,XRFrame,XRWebGLLayer};
 function setup(){
  const f=fixture(true);f.layer=f.xr.layer;const canvas={width:1100,height:800,isConnected:true};f.gl.canvas=canvas;f.gl.drawingBufferWidth=1100;f.gl.drawingBufferHeight=800;
  Object.setPrototypeOf(f.session,XRSession.prototype);Object.setPrototypeOf(f.frame,XRFrame.prototype);Object.setPrototypeOf(f.layer,XRWebGLLayer.prototype);
  f.layer.framebuffer=null;f.layer.context=f.gl;f.layer.framebufferWidth=1100;f.layer.framebufferHeight=800;f.target.setSize(1033,566);
  for(let i=0;i<2;i++){f.eyes[i].viewport.set(i*550,0,550,800);f.rawViews[i].rawViewport={x:i*550,y:0,width:550,height:800};}
  let calls=0,throwSetter=false;const sentinel={sourceReturn:true};const original=function(...args){calls++;assert.equal(this,f.renderer);if(throwSetter)throw Error('setter fixture error');return sentinel;};
  f.renderer.setRenderTargetFramebuffer=original;
  const evidence=createIwerExternalFramebufferObservation({renderer:f.renderer,canvas,IWER,device:new XRDevice(),system:new XRSystem()});assert.ok(evidence);
  const observer=createSubmittedFrameObserver({T,renderer:f.renderer,scene:f.scene,rig:f.rig,camera:f.camera,iwerDefaultFramebuffer:evidence});
  const start=()=>observer.begin({mode:'normal-direct',inspection:false,cinematic:false,reflection:false,frame:f.xr.frame,time:123});
  const before=t=>observer.before(t,f.renderer,f.scene,f.array,f.target),after=t=>observer.after(t,f.renderer,f.scene,f.array);
  const setter=(target=f.target,fb=null)=>f.renderer.setRenderTargetFramebuffer(target,fb);
  return {f,canvas,evidence,observer,start,before,after,setter,original,sentinel,calls:()=>calls,throw(){throwSetter=true;},restore(){throwSetter=false;}};
 }
 const x=setup();assert.equal(x.setter(),x.sentinel);assert.equal(x.calls(),1);
 // Existing generic helper still refuses the same actual wrapper mismatch.
 const generic=x.f.start();assert.equal(x.f.before(generic).reason,'before-render-source-unavailable');
 assert.equal(x.f.observe.diagnostics().find(r=>r.category==='xr-target-layer-dimensions-differ')?.category,'xr-target-layer-dimensions-differ');
 const token=x.start();assert.equal(x.before(token).reason,'await-completed-render');x.f.footer();assert.equal(x.after(token).reason,'await-render-return');const q=x.observer.complete(token);
 assert.equal(q.ok,true,q.reason);assert.equal(q.layerKind,'iwer-default-framebuffer');assert.equal(q.bufferSource,'actual-null-external-layer-and-drawing-buffer');
 assert.deepEqual(q.buffer,[1100,800]);assert.deepEqual(q.wrapperBuffer,[1033,566]);assert.deepEqual(q.views.map(v=>v.viewport),[[0,0,550,800],[550,0,550,800]]);
 assert.equal(q.externalTargetSequence,1);assert.equal(q.stereoCoverageVerified,false);assert.equal(q.actualBrowserVerified,false);assert.equal(q.inputAuthority,false);
 assert.equal(x.calls(),1);x.evidence.dispose();assert.equal(x.f.renderer.setRenderTargetFramebuffer,x.original);
 for(const mutate of [y=>{},y=>y.setter(y.f.target,{}),y=>{y.setter();y.f.xr.frame={...y.f.frame};},y=>{y.setter();y.f.layer.framebuffer={};},y=>{y.setter();y.f.layer.context={};},y=>{y.setter();y.canvas.width=1099;},y=>{y.setter();y.f.target.width=1034;},y=>{y.setter();y.f.renderer.setRenderTargetFramebuffer=()=>{};}]){
   const y=setup();mutate(y);const t=y.start();assert.equal(y.before(t).ok,false);y.f.footer();assert.equal(y.after(t).ok,false);assert.equal(y.observer.complete(t).ok,false);y.evidence.dispose();
 }
 const y=setup();y.throw();assert.throws(()=>y.setter(),/setter fixture error/);assert.equal(y.calls(),1);assert.equal(y.before(y.start()).ok,false);y.evidence.dispose();
 const stale=setup();assert.equal(stale.setter(),stale.sentinel);stale.throw();assert.throws(()=>stale.setter(),/setter fixture error/);assert.equal(stale.calls(),2);
 const rejected=stale.start();assert.equal(stale.before(rejected).reason,'before-render-source-unavailable');stale.f.footer();assert.equal(stale.after(rejected).ok,false);assert.equal(stale.observer.complete(rejected).ok,false);
 stale.restore();assert.equal(stale.setter(),stale.sentinel);assert.equal(stale.calls(),3);const fresh=stale.start();assert.equal(stale.before(fresh).reason,'await-completed-render');stale.f.footer();assert.equal(stale.after(fresh).reason,'await-render-return');
 const freshReceipt=stale.observer.complete(fresh);assert.equal(freshReceipt.ok,true,freshReceipt.reason);assert.equal(freshReceipt.externalTargetSequence,2);assert.equal(stale.calls(),3);stale.evidence.dispose();
});

test('exact browser observer script synthetic call-through tracks default per-eye draw runs without GL queries or extra calls',async()=>{
 const {readFile}=await import('node:fs/promises'),{runInNewContext}=await import('node:vm');
 const py=await readFile(new URL('../scripts/equipment-models/08-02/test-palace-submitted-frame.py',import.meta.url),'utf8'),OBS=py.match(/OBS=r"""([\s\S]*?)"""/)[1];
 const calls=[],root={dataset:{}},sentinel={original:true};
 class WebGL2RenderingContext{
  constructor(canvas){this.canvas=canvas;this.FRAMEBUFFER=0x8D40;this.DRAW_FRAMEBUFFER=0x8CA9;this.READ_FRAMEBUFFER=0x8CA8;this.drawingBufferWidth=1100;this.drawingBufferHeight=800;}
  createFramebuffer(){calls.push(['create']);return {};}
  deleteFramebuffer(...a){calls.push(['delete',...a]);return sentinel;}
  bindFramebuffer(...a){calls.push(['bind',...a]);if(a[0]===-1)throw Error('synthetic original bind failure');return sentinel;}
  viewport(...a){calls.push(['viewport',...a]);return sentinel;}
  drawElements(...a){calls.push(['elements',...a]);return sentinel;}
  drawArrays(...a){calls.push(['arrays',...a]);return sentinel;}
  drawElementsInstanced(...a){calls.push(['instanced-elements',...a]);return sentinel;}
  drawArraysInstanced(...a){calls.push(['instanced-arrays',...a]);return sentinel;}
  isContextLost(){return false;}
 }
 class HTMLCanvasElement{constructor(){this.parentElement={};this.context=new WebGL2RenderingContext(this);}matches(){return true;}getContext(...a){calls.push(['context',...a]);return this.context;}addEventListener(){}}
 class XRDevice{stereoEnabled=true;}class XRSystem{async requestSession(){return session;}}class XRSession{async requestReferenceSpace(){return reference;}requestAnimationFrame(cb){return cb(123,frame);}}class XRFrame{constructor(session){this.session=session;}getViewerPose(r){assert.equal(r,reference);return {views};}}class XRWebGLLayer{constructor(context){this.context=context;this.framebuffer=null;this.framebufferWidth=1100;this.framebufferHeight=800;}getViewport(v){return v.vp;}}
 const IWER={XRDevice,XRSystem,XRSession,XRFrame,XRWebGLLayer},questEmu=new XRDevice(),system=new XRSystem(),canvas=new HTMLCanvasElement(),gl=canvas.context;
 const session=new XRSession(),frame=new XRFrame(session),reference={},I=new T.Matrix4().toArray(),views=[{eye:'left',vp:{x:0,y:0,width:550,height:800},transform:{matrix:I},projectionMatrix:I},{eye:'right',vp:{x:550,y:0,width:550,height:800},transform:{matrix:I},projectionMatrix:I}];
 session.renderState={baseLayer:new XRWebGLLayer(gl)};session.inputSources=[];
 const ctx={URL,location:{href:'https://example.test/?submittedFrameQA=1&submittedFrameIwerQA=1'},window:{requestAnimationFrame:cb=>cb(1)},HTMLCanvasElement,WebGL2RenderingContext,document:{querySelector:()=>root},navigator:{xr:system},IWER,questEmu,localStorage:{getItem:()=>null},performance:{now:()=>1}};
 runInNewContext(OBS,ctx);assert.equal(canvas.getContext('webgl2'),gl);ctx.qaObserveSubmittedXR();const actual=await system.requestSession('immersive-vr');assert.equal(actual,session);assert.equal(await actual.requestReferenceSpace('local-floor'),reference);
 const shadow=gl.createFramebuffer();actual.requestAnimationFrame(()=>{
   assert.equal(gl.bindFramebuffer(gl.FRAMEBUFFER,shadow),sentinel);assert.equal(gl.viewport(0,0,16,16),sentinel);assert.equal(gl.drawElements(4,3,5123,0),sentinel);
   assert.equal(gl.bindFramebuffer(gl.FRAMEBUFFER,null),sentinel);assert.equal(gl.viewport(0,0,550,800),sentinel);assert.equal(gl.drawArrays(4,0,3),sentinel);assert.equal(gl.drawElementsInstanced(4,3,5123,0,2),sentinel);
   assert.equal(gl.viewport(550,0,550,800),sentinel);assert.equal(gl.drawArraysInstanced(4,0,3,2),sentinel);
   root.dataset.submittedFrameQa=JSON.stringify({rows:[{phase:'xr',time:123,contract:{epoch:1}}]});
 });
 const rows=JSON.parse(JSON.stringify(ctx.qaSubmittedBrowserFrames));assert.equal(rows.length,1);assert.equal(rows[0].draws,4);assert.equal(rows[0].actualNullExternal,true);assert.equal(rows[0].actualIwerClasses,true);
 assert.deepEqual(rows[0].glDrawRuns.map(r=>[r.state.framebuffer,r.state.viewport,r.count]),[[1,[0,0,16,16],1],[null,[0,0,550,800],2],[null,[550,0,550,800],1]]);
 assert.equal(rows[0].glStartSerial,0);assert.equal(rows[0].glEndSerial,5);assert.equal(ctx.qaSubmittedObserverErrors.length,0);
 assert.deepEqual(calls.map(x=>x[0]),['context','create','bind','viewport','elements','bind','viewport','arrays','instanced-elements','viewport','instanced-arrays']);
 assert.equal(gl.deleteFramebuffer(shadow),sentinel);assert.throws(()=>gl.bindFramebuffer(-1,null),/synthetic original bind failure/);assert.equal(calls.at(-1)[0],'bind');
});
