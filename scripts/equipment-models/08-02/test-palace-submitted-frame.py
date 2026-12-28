"""Actual healthy normal render callback source evidence, not input/visibility.

Desktop is full Balanced with an explicit QA flag; stereo IWER 2.9.0 uses
the explicit Fast installed route. No deliberate loss/reload, no renderer
call or synthetic input, no physical Quest claim.
"""
import argparse, hashlib, json, math, os, runpy, shutil, time, traceback
from pathlib import Path
from urllib.parse import urlsplit, parse_qs

KEY='bts.instrument.08-02.session.v2'
ROOT='[data-palace-vr]'
BASE=Path(__file__).resolve().with_name('test-palace-balanced.py')
PRIOR=runpy.run_path(str(BASE))

OBS=r"""
// Observe actual app-created renderer context and draw calls, not a new
// GL context. Every original getter/RAF/GL call is passed through unchanged.
globalThis.qaSubmittedBrowserFrames=[];globalThis.qaSubmittedWarmupFrames=[];globalThis.qaSubmittedObserverErrors=[];globalThis.qaSubmittedContextEvents=[];
globalThis.qaSubmittedCanvas=null;globalThis.qaSubmittedGL=null;globalThis.qaSubmittedParent=null;
let active=null,sourceId=0;const sources=new WeakMap();const observed=new Set(),observedWarmups=new Set();
function bind(gl){if(!gl||!gl.canvas?.matches?.('.palace-stage > canvas'))return;
 if(qaSubmittedGL&&qaSubmittedGL!==gl){qaSubmittedObserverErrors.push('another Palace GL context');return;}
 if(qaSubmittedGL)return;qaSubmittedGL=gl;qaSubmittedCanvas=gl.canvas;qaSubmittedParent=gl.canvas.parentElement;
 for(const n of ['webglcontextlost','webglcontextrestored'])qaSubmittedCanvas.addEventListener(n,e=>{
   qaSubmittedContextEvents.push({type:n,trusted:e.isTrusted,sameCanvas:e.target===qaSubmittedCanvas,rawLost:gl.isContextLost(),time:performance.now()});
 });
}
const get=HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext=function(...args){const value=get.apply(this,args);
 try{if(args[0]==='webgl2'&&value)bind(value);}catch(e){qaSubmittedObserverErrors.push(String(e));}return value;};
const W=WebGL2RenderingContext.prototype;
// Independent observation of actual draw-buffer binding and viewport, from
// genuine existing GL calls only. No getParameter/getError/readPixels or
// forced graphics operation. A default binding must have an actual observed
// null bind witness; unknown/deleted current state is not inferred healthy.
let glSerial=0,fbSerial=0,drawBinding=null,lastViewport=null;
const framebuffers=new WeakMap();
const iwerParams=new URL(location.href).searchParams;
const observeIwerGL=iwerParams.getAll('submittedFrameQA').length===1&&iwerParams.get('submittedFrameQA')==='1'&&
  iwerParams.getAll('submittedFrameIwerQA').length===1&&iwerParams.get('submittedFrameIwerQA')==='1'&&
  !!globalThis.questEmu&&!!globalThis.IWER&&questEmu instanceof IWER.XRDevice;
if(observeIwerGL){
const realCreateFramebuffer=W.createFramebuffer;
W.createFramebuffer=function(...args){const result=realCreateFramebuffer.apply(this,args);
 try{if(this===qaSubmittedGL&&result)framebuffers.set(result,++fbSerial);}catch(e){qaSubmittedObserverErrors.push(String(e));}return result;};
const realDeleteFramebuffer=W.deleteFramebuffer;
W.deleteFramebuffer=function(...args){const result=realDeleteFramebuffer.apply(this,args);
 try{if(this===qaSubmittedGL&&args[0]){const id=framebuffers.get(args[0]);if(drawBinding?.id===id)drawBinding=null;framebuffers.delete(args[0]);}}catch(e){qaSubmittedObserverErrors.push(String(e));}return result;};
const realBindFramebuffer=W.bindFramebuffer;
W.bindFramebuffer=function(...args){const result=realBindFramebuffer.apply(this,args);
 try{if(this===qaSubmittedGL){
  const [target,fb]=args;
  if(target===this.FRAMEBUFFER||target===this.DRAW_FRAMEBUFFER){const id=fb===null?null:framebuffers.get(fb);drawBinding=fb===null||Number.isSafeInteger(id)&&id>0?{id,ordinal:++glSerial,target}:null;}
  else if(target!==this.READ_FRAMEBUFFER)qaSubmittedObserverErrors.push('unknown actual framebuffer bind target');
 }}catch(e){qaSubmittedObserverErrors.push(String(e));}return result;};
const realViewport=W.viewport;
W.viewport=function(...args){const result=realViewport.apply(this,args);
 try{if(this===qaSubmittedGL)lastViewport=args.length===4&&args.every(Number.isSafeInteger)?{rect:[...args],ordinal:++glSerial}:null;}
 catch(e){qaSubmittedObserverErrors.push(String(e));}return result;};
}
function observeDraw(gl,f){
 if(!observeIwerGL||f.phase!=='xr')return;
 const r={bindingKnown:drawBinding!==null,framebuffer:drawBinding?.id??null,bindOrdinal:drawBinding?.ordinal??null,bindTarget:drawBinding?.target??null,
  viewport:lastViewport?.rect?.slice()??null,viewportOrdinal:lastViewport?.ordinal??null,drawingBuffer:[gl.drawingBufferWidth,gl.drawingBufferHeight]};
 const tail=f.glDrawRuns.at(-1);
 if(tail&&JSON.stringify(tail.state)===JSON.stringify(r))tail.count++;
 else f.glDrawRuns.push({state:r,count:1});
}
for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
 const real=W[name];W[name]=function(...args){const value=real.apply(this,args);
   try{if(!qaSubmittedGL)bind(this);if(active&&this===qaSubmittedGL){active.draws++;observeDraw(this,active);}}
   catch(e){qaSubmittedObserverErrors.push(String(e));}return value;};
}
function finish(f){
 if(!f||!f.draws||!qaSubmittedGL)return;
 try{
   if(f.phase==='xr')f.glEndSerial=glSerial;
   const root=document.querySelector('[data-palace-vr]'),state=root?.dataset.submittedFrameQa?JSON.parse(root.dataset.submittedFrameQa):null;
   for(const r of state?.warmupRefusals??[]){
     if(r.phase===f.phase&&r.time===f.time&&!observedWarmups.has(r.warmupOrdinal)){
       observedWarmups.add(r.warmupOrdinal);qaSubmittedWarmupFrames.push({...f,warmupOrdinal:r.warmupOrdinal,nonpassing:true,
         contextHealthy:!qaSubmittedGL.isContextLost(),sameCanvas:qaSubmittedGL.canvas===qaSubmittedCanvas,
         drawingBuffer:[qaSubmittedGL.drawingBufferWidth,qaSubmittedGL.drawingBufferHeight],raw:localStorage.getItem('bts.instrument.08-02.session.v2')});
     }
   }
   for(const r of state?.rows??[]){
     const id=r.contract?.epoch;
     if(r.phase===f.phase&&r.time===f.time&&!observed.has(id)){
       observed.add(id);qaSubmittedBrowserFrames.push({...f,epoch:id,contextHealthy:!qaSubmittedGL.isContextLost(),
         sameCanvas:qaSubmittedGL.canvas===qaSubmittedCanvas,drawingBuffer:[qaSubmittedGL.drawingBufferWidth,qaSubmittedGL.drawingBufferHeight],raw:localStorage.getItem('bts.instrument.08-02.session.v2')});
     }
   }
 }catch(e){qaSubmittedObserverErrors.push(String(e));}
}
const desktopRAF=window.requestAnimationFrame;
window.requestAnimationFrame=function(callback){return desktopRAF.call(this,function(time){
 const old=active,f={phase:'desktop',time,draws:0};active=f;
 try{return callback.call(this,time);}finally{active=old;finish(f);}
 });};
globalThis.qaObserveSubmittedXR=()=>{
 const original=navigator.xr.requestSession.bind(navigator.xr);
 navigator.xr.requestSession=async(...args)=>{
   const session=await original(...args);globalThis.qaSubmittedSession=session;let reference=null;
   const requestRef=session.requestReferenceSpace.bind(session);
   session.requestReferenceSpace=async(...a)=>{const value=await requestRef(...a);if(a[0]==='local-floor')reference=value;return value;};
   const raf=session.requestAnimationFrame.bind(session);
   session.requestAnimationFrame=callback=>raf((time,frame)=>{
     const old=active;let f=null;
     try{
       const layer=session.renderState.baseLayer,pose=reference&&frame.getViewerPose(reference);
       if(layer&&pose&&layer.context===qaSubmittedGL&&layer.context.canvas===qaSubmittedCanvas&&frame.session===session){
         f={phase:'xr',time,draws:0,glDrawRuns:[],glStartSerial:glSerial,frameSession:true,framebuffer:[layer.framebufferWidth,layer.framebufferHeight],
           actualNullExternal:layer.framebuffer===null,actualLayerContext:layer.context===qaSubmittedGL,
           actualIwerClasses:questEmu instanceof IWER.XRDevice&&navigator.xr instanceof IWER.XRSystem&&session instanceof IWER.XRSession&&frame instanceof IWER.XRFrame&&layer instanceof IWER.XRWebGLLayer,
           stereo:questEmu.stereoEnabled,views:pose.views.map(v=>{const p=layer.getViewport(v);
             return {eye:v.eye,viewport:[p.x,p.y,p.width,p.height],projection:Array.from(v.projectionMatrix),transform:Array.from(v.transform.matrix)};}),
           inputs:Array.from(session.inputSources).map(s=>{if(!sources.has(s))sources.set(s,++sourceId);
             return {id:sources.get(s),handedness:s.handedness,targetRayMode:s.targetRayMode,hand:!!s.hand};})};
       }
     }catch(e){qaSubmittedObserverErrors.push(String(e));}
     active=f;
     try{return callback(time,frame);}finally{active=old;finish(f);}
   });
   return session;
 };
};
"""
READ=r"""
()=>{const root=document.querySelector('[data-palace-vr]'),stage=root?.querySelector('.palace-stage'),canvas=qaSubmittedCanvas,gl=qaSubmittedGL;
 const parse=k=>{try{return root?.dataset[k]?JSON.parse(root.dataset[k]):null;}catch{return null;}};
 const rect=canvas?.getBoundingClientRect();const viewport=[innerWidth,innerHeight];
 const points=[];
 if(rect&&canvas.isConnected){const x0=Math.max(0,rect.left),x1=Math.min(innerWidth,rect.right),y0=Math.max(0,rect.top),y1=Math.min(innerHeight,rect.bottom);
   for(let i=1;i<16;i++)for(let j=1;j<16;j++){const x=Math.floor(x0+(x1-x0)*i/16),y=Math.floor(y0+(y1-y0)*j/16);
     if(x>=0&&x<innerWidth&&y>=0&&y<innerHeight&&document.elementFromPoint(x,y)===canvas)points.push([x,y]);}
 }
 return {url:location.href,qa:parse('submittedFrameQa'),browser:qaSubmittedBrowserFrames,warmupBrowser:qaSubmittedWarmupFrames,observerErrors:qaSubmittedObserverErrors,
  losses:qaSubmittedContextEvents,contextHealthy:!!gl&&!gl.isContextLost(),sameCanvas:!!gl&&gl.canvas===canvas,
  sameContext:!!canvas&&canvas.getContext('webgl2')===gl,canvasConnected:!!canvas&&canvas.isConnected,
  viewport,rect:rect?[rect.x,rect.y,rect.width,rect.height]:null,points,buffer:canvas?[canvas.width,canvas.height]:null,
  stageInert:stage?.inert??null,loadingHidden:stage?.querySelector('.palace-loading')?.hidden??null,
  documentHidden:document.hidden,raw:localStorage.getItem('bts.instrument.08-02.session.v2'),
  ownerLayouts:Object.keys(localStorage).filter(k=>k.startsWith('palace.owner-draft.')||k.startsWith('palace.furniture-studio.')),
  guest:document.querySelector('[data-world-status]')?.textContent??null,iframeCount:document.querySelectorAll('iframe[data-instrument="08-02"]').length,
  audit:parse('wedgeAudit'),xrAudit:parse('wedgeXrAudit'),routeTitle:stage?.querySelector('.culture-strip:not([hidden]) b')?.textContent??null,
  xr:!!globalThis.qaSubmittedSession&&qaSubmittedSession.visibilityState==='visible',
  xrCanvas:!!globalThis.qaSubmittedSession&&qaSubmittedSession.renderState.baseLayer?.context===gl&&gl?.canvas===canvas,
  canvasReparented:!!canvas&&canvas.parentElement!==qaSubmittedParent,stageCanvas:stage?.querySelector(':scope > canvas')===canvas,
  stereo:globalThis.questEmu?.stereoEnabled??null};
}
"""

def numeric(x):return type(x) in (int,float) and math.isfinite(x)
def vec(v,n):return isinstance(v,list) and len(v)==n and all(numeric(x) for x in v)
def integer(x):return type(x) is int and x>0
def close(a,b,tol=1e-7):return isinstance(a,list) and isinstance(b,list) and len(a)==len(b) and all(numeric(x) and numeric(y) and abs(x-y)<=tol*max(1,abs(x),abs(y)) for x,y in zip(a,b))
def multiply(a,b):return [sum(a[i+4*k]*b[k+4*j] for k in range(4)) for j in range(4) for i in range(4)]
def buffer_ok(b):return isinstance(b,list) and len(b)==2 and all(integer(x) for x in b)
def rect_ok(v,b):return (vec(v,4) and all(type(x) is int for x in v) and vec(b,2) and all(integer(x) for x in b)
    and v[0]>=0 and v[1]>=0 and v[2]>0 and v[3]>0 and v[0]+v[2]<=b[0] and v[1]+v[3]<=b[1])
def neutral_audit(z):
    if not isinstance(z,dict) or z.get('ready') is not True:return False
    c=z.get('custody',{});p=z.get('pose',{});placement=c.get('placement',{});tag=z.get('sourceTagView',{})
    return (c.get('schema')=='bts.palace-native-wedge-custody.v1' and c.get('stationId')=='08-02' and c.get('modelSha256')==PRIOR['SOURCE']
        and c.get('mode')=='coupon' and c.get('isolatedFromPhaseIII') is True and placement.get('mode')=='installed-owner' and placement.get('tableId')=='custom:25'
        and close(placement.get('row'),[9.26,2.0217,.34,.35,-.11921,1.43,.9],1e-7)
        and PRIOR['exact'](c.get('couponSession'),PRIOR['NEUTRAL_COUPON']) and PRIOR['exact'](c.get('accessories'),PRIOR['NEUTRAL_ACCESSORIES'])
        and PRIOR['exact'](c.get('program'),PRIOR['EMPTY_PROGRAM']) and p.get('phase')=='reset' and p.get('visible') is True and p.get('readonly') is False
        and p.get('holding','missing') is None and p.get('cycleOwner','missing') is None
        and all(p.get(k) is True for k in ('headReady','stageReady','grossReady','neutralHolder','accessoryReady','cycleReady'))
        and tag.get('sampled')==9 and tag.get('visible')==9 and all(x.get('visible') is True for x in tag.get('samples',[])) and len(tag.get('samples',[]))==9)
def record_ok(r,f,phase,profile,identities,emulator=False):
    if not isinstance(r,dict) or not isinstance(f,dict):return False
    c=r.get('contract',{});views=c.get('views')
    if not (r.get('phase')==phase and f.get('phase')==phase and numeric(r.get('time')) and r['time']==f.get('time')
        and r.get('sourceCallbacksObserved') is True and type(r.get('beforeCount')) is int and r['beforeCount']==1
        and type(r.get('afterCount')) is int and r['afterCount']==1 and r.get('beforeReason')=='await-completed-render' and r.get('afterReason')=='await-render-return'
        and c.get('ok') is True and c.get('scope')=='synthetic-source-callback-protocol-only' and c.get('kind')=='normal-render-submission-observation'
        and all(c.get(k) is False for k in ('actualBrowserVerified','renderedSourceVerified','completeScene','pixelVisibilityVerified','claimVerified','inputAuthority','operationQualified','stereoCoverageVerified'))
        and integer(c.get('epoch')) and c['epoch']==f.get('epoch') and integer(c.get('renderFrame')) and integer(c.get('calls')) and integer(f.get('draws'))
        and 'raw' in r and r['raw'] is None and 'raw' in f and f['raw'] is None and r.get('contextHealthy') is True and f.get('contextHealthy') is True
        and buffer_ok(r.get('drawingBuffer')) and buffer_ok(f.get('drawingBuffer')) and PRIOR['exact'](r['drawingBuffer'],f['drawingBuffer'])
        and r.get('canvasConnected') is True and f.get('sameCanvas') is True and r.get('profile')==profile
        and all(integer(r.get(k)) and r[k]==identities.get(k) for k in ('renderer','scene','canvas','context','rig','userCamera'))
        and integer(r.get('actualCamera')) and vec(r.get('rigWorld'),16) and type(r.get('sourceCameraLayers')) is int
        and isinstance(views,list) and c.get('presenting') is (phase=='xr')):return False
    if profile=='balanced':
        if r.get('scenery')!='loaded' or r.get('lightingLoaded') is not True or sorted(r.get('assets',[]))!=['forest','machines','palace']:return False
    elif r.get('scenery')!='deferred' or r.get('lightingLoaded') is not False or sorted(r.get('assets',[]))!=['machines','palace']:return False
    if phase=='desktop':
        return (c.get('layerKind')=='desktop' and c.get('viewportLayout')=='desktop' and len(views)==1 and views[0].get('eye')=='desktop'
            and r.get('actualCamera')==r.get('userCamera') and all(r.get(k,'missing') is None for k in ('renderTarget','session','reference','frame','currentFrame','inputSources'))
            and rect_ok(views[0].get('viewport'),c.get('buffer')) and PRIOR['exact'](c['buffer'],f['drawingBuffer'])
            and PRIOR['exact'](views[0]['viewport'],[0,0,*f['drawingBuffer']]) and type(views[0].get('layers')) is int and views[0]['layers']==r['sourceCameraLayers']
            and vec(views[0].get('matrixWorld'),16) and vec(views[0].get('projectionMatrix'),16))
    if not (c.get('layerKind')==('iwer-default-framebuffer' if emulator else 'base-layer') and c.get('viewportLayout')=='non-overlapping-shared-framebuffer-rectangles'
        and r.get('currentFrame') is True and all(integer(r.get(k)) for k in ('session','reference','frame','renderTarget'))
        and f.get('frameSession') is True and f.get('stereo') is True and PRIOR['exact'](f.get('framebuffer'),c.get('buffer'))
        and isinstance(f.get('views'),list) and len(f['views'])==len(views)==2):return False
    for i,(v,w) in enumerate(zip(views,f['views'])):
        mask=(r['sourceCameraLayers']|6)&(3 if i==0 else 5)
        if not (v.get('eye')==w.get('eye')==('left' if i==0 else 'right') and rect_ok(v.get('viewport'),c['buffer'])
            and PRIOR['exact'](v.get('viewport'),w.get('viewport')) and type(v.get('layers')) is int and v['layers']==mask
            and vec(v.get('projectionMatrix'),16) and close(v['projectionMatrix'],w.get('projection'))
            and vec(w.get('transform'),16) and close(v.get('matrixWorld'),multiply(r['rigWorld'],w['transform']))):return False
    a,b=[v['viewport'] for v in views]
    if min(a[0]+a[2],b[0]+b[2])>max(a[0],b[0]) and min(a[1]+a[3],b[1]+b[3])>max(a[1],b[1]):return False
    def inputs(s):
        if not isinstance(s,list) or len(s)!=2 or not all(integer(x.get('id')) and x.get('hand') is False and x.get('targetRayMode')=='tracked-pointer' for x in s):return False
        return sorted(x.get('handedness') for x in s)==['left','right'] and len({x['id'] for x in s})==2
    return inputs(r.get('inputSources')) and inputs(f.get('inputs')) and (not emulator or iwer_default_draws_ok(c,f,views))

def iwer_default_draws_ok(c,f,views):
    if not (c.get('bufferSource')=='actual-null-external-layer-and-drawing-buffer' and buffer_ok(c.get('wrapperBuffer'))
        and integer(c.get('externalTargetSequence')) and f.get('actualNullExternal') is True and f.get('actualLayerContext') is True and f.get('actualIwerClasses') is True
        and buffer_ok(f.get('drawingBuffer')) and PRIOR['exact'](c['buffer'],f['drawingBuffer']) and PRIOR['exact'](c['buffer'],f.get('framebuffer'))
        and type(f.get('glStartSerial')) is int and f['glStartSerial']>=0 and integer(f.get('glEndSerial')) and f['glEndSerial']>f['glStartSerial']):return False
    runs=f.get('glDrawRuns')
    if not isinstance(runs,list) or not runs:return False
    eye_rects=[v['viewport'] for v in views];eye_counts=[0,0];total=0;last_eye=-1;last_bind=0;last_viewport=0
    for run in runs:
        if not isinstance(run,dict) or set(run)!={'state','count'} or not integer(run.get('count')):return False
        z=run['state']
        if not isinstance(z,dict) or set(z)!={'bindingKnown','framebuffer','bindOrdinal','bindTarget','viewport','viewportOrdinal','drawingBuffer'}:return False
        if z['bindingKnown'] is not True or not integer(z['bindOrdinal']) or z['bindTarget'] not in (0x8D40,0x8CA9) or type(z['bindTarget']) is not int or not integer(z['viewportOrdinal']):return False
        if not last_bind<=z['bindOrdinal']<=f['glEndSerial'] or not last_viewport<=z['viewportOrdinal']<=f['glEndSerial'] or z['bindOrdinal']==z['viewportOrdinal']:return False
        last_bind=z['bindOrdinal'];last_viewport=z['viewportOrdinal']
        if not buffer_ok(z['drawingBuffer']) or not vec(z['viewport'],4) or not all(type(x) is int for x in z['viewport']) or z['viewport'][2]<=0 or z['viewport'][3]<=0:return False
        total+=run['count']
        if z['framebuffer'] is None:
            if not PRIOR['exact'](z['drawingBuffer'],c['buffer']) or z['viewportOrdinal']<=f['glStartSerial']:return False
            matches=[i for i,v in enumerate(eye_rects) if PRIOR['exact'](z['viewport'],v)]
            if len(matches)!=1 or matches[0]<last_eye:return False
            last_eye=matches[0];eye_counts[last_eye]+=run['count']
        elif not integer(z['framebuffer']):return False
    return total==f.get('draws') and all(n>0 for n in eye_counts)

def healthy(q):
    return (isinstance(q,dict) and type(q.get('observerErrors')) is list and q['observerErrors']==[] and type(q.get('losses')) is list and q['losses']==[] and q.get('contextHealthy') is True and q.get('sameCanvas') is True
        and q.get('sameContext') is True and q.get('canvasConnected') is True and q.get('stageInert') is False and q.get('documentHidden') is False
        and q.get('loadingHidden') is True and 'raw' in q and q['raw'] is None and q.get('ownerLayouts')==[] and q.get('guest')==PRIOR['GUEST']['status'] and q.get('iframeCount')==0)

def cold_warmup_ok(r,f,identities):
    if not isinstance(r,dict) or not isinstance(f,dict):return False
    c=r.get('contract',{});d=r.get('diagnostics')
    if not (r.get('kind')=='cold-nested-counter-refusal' and r.get('scope')=='source-consistent cold nested counter diagnostic only, not a strict receipt or causal GPU claim' and r.get('verified') is False and r.get('nonpassing') is True
        and type(r.get('warmupOrdinal')) is int and r['warmupOrdinal']==1 and type(f.get('warmupOrdinal')) is int and f['warmupOrdinal']==1 and f.get('nonpassing') is True
        and r.get('phase')==f.get('phase')=='desktop' and numeric(r.get('time')) and r['time']==f.get('time') and integer(f.get('draws'))
        and r.get('profile')=='balanced' and r.get('scenery')=='loaded' and r.get('lightingLoaded') is True and sorted(r.get('assets',[]))==['forest','machines','palace']
        and type(r.get('beforeCount')) is int and r['beforeCount']==1 and type(r.get('afterCount')) is int and r['afterCount']==1
        and r.get('beforeReason')=='await-completed-render' and r.get('afterReason')=='incorrect-after-render-callback'
        and c.get('ok') is False and c.get('reason')=='render-footer-incomplete' and c.get('kind')=='normal-render-submission-observation' and c.get('scope')=='synthetic-source-callback-protocol-only'
        and all(c.get(k) is False for k in ('actualBrowserVerified','renderedSourceVerified','completeScene','pixelVisibilityVerified','claimVerified','inputAuthority','operationQualified','stereoCoverageVerified'))
        and all(integer(r.get(k)) and r[k]==identities.get(k) for k in ('renderer','scene','canvas','context','rig','userCamera'))
        and r.get('actualCamera')==r.get('userCamera') and 'renderTarget' in r and r['renderTarget'] is None
        and r.get('contextHealthy') is True and f.get('contextHealthy') is True and r.get('canvasConnected') is True and f.get('sameCanvas') is True
        and 'raw' in r and r['raw'] is None and 'raw' in f and f['raw'] is None and buffer_ok(r.get('drawingBuffer')) and buffer_ok(f.get('drawingBuffer'))
        and PRIOR['exact'](r['drawingBuffer'],f['drawingBuffer']) and isinstance(d,list) and len(d)==6):return False
    def countrow(q,stage,category,frame,calls):
        return (isinstance(q,dict) and q.get('stage')==stage and q.get('category')==category and type(q.get('frame')) is int and q['frame']==frame
                and type(q.get('calls')) is int and q['calls']==calls)
    if not isinstance(d[2],dict) or not integer(d[2].get('calls')):return False
    n=d[2]['calls']
    return (countrow(d[0],'start','outer-invocation',0,0) and type(d[0].get('startFrame')) is int and d[0]['startFrame']==0 and d[0].get('presenting') is False
        and countrow(d[1],'before','actual-callback',0,0) and type(d[1].get('startFrame')) is int and d[1]['startFrame']==0 and d[1].get('active') is True and d[1].get('phase')=='begun'
        and all(d[1].get(k) is True for k in ('tokenMatches','rendererMatches','sceneMatches','targetMatches'))
        and countrow(d[2],'after','actual-callback',20,n) and type(d[2].get('startFrame')) is int and d[2]['startFrame']==0 and d[2].get('active') is True and d[2].get('phase')=='before'
        and all(d[2].get(k) is True for k in ('tokenMatches','rendererMatches','sceneMatches','cameraMatches'))
        and PRIOR['exact'](d[3],{'stage':'failure','category':'incorrect-after-render-callback'})
        and countrow(d[4],'return','outer-render-return',20,n) and 'startFrame' in d[4] and d[4]['startFrame'] is None and d[4].get('active') is False and 'phase' in d[4] and d[4]['phase'] is None and d[4].get('tokenMatches') is False
        and PRIOR['exact'](d[5],{'stage':'failure','category':'render-footer-incomplete'}))

def matched(q,phase,profile):
    if not healthy(q):return False
    query=parse_qs(urlsplit(q.get('url','')).query,keep_blank_values=True) if isinstance(q.get('url',''),str) else {}
    emulator=phase=='xr' and query.get('submittedFrameIwerQA')==['1'] and query.get('submittedFrameQA')==['1']
    s=q.get('qa')
    if not isinstance(s,dict) or s.get('scope')!='actual-normal-render-callback-evidence-only' or s.get('failures')!=[] or s.get('contextEvents')!=[]:return False
    if any(s.get(k) is not False for k in ('actualBrowserVerified','renderedSourceVerified','completeScene','pixelVisibilityVerified','inputAuthority','operationQualified')):return False
    warm=s.get('warmupRefusals');warmframes=q.get('warmupBrowser')
    if type(warm) is not list or type(warmframes) is not list or len(warm)!=len(warmframes):return False
    if phase=='desktop' and profile=='balanced':
        if len(warm)>1 or warm and not cold_warmup_ok(warm[0],warmframes[0],s.get('identities',{})):return False
    elif warm or warmframes:return False
    rows=[r for r in s.get('rows',[]) if r.get('phase')==phase];fs=[f for f in q.get('browser',[]) if f.get('phase')==phase]
    if len(rows)!=2 or len(fs)!=2:return False
    if not all(record_ok(r,f,phase,profile,s.get('identities',{}),emulator) for r,f in zip(rows,fs)):return False
    if warm and not (rows[0]['time']>warm[0]['time'] and rows[0]['contract']['renderFrame']>20):return False
    if not (rows[1]['time']>rows[0]['time'] and rows[1]['contract']['epoch']>rows[0]['contract']['epoch'] and rows[1]['contract']['renderFrame']>rows[0]['contract']['renderFrame']):return False
    if phase=='xr':
        return (q.get('xr') is True and q.get('xrCanvas') is True and q.get('canvasReparented') is True and q.get('stageCanvas') is False and q.get('stereo') is True and neutral_audit(q.get('xrAudit'))
            and all(rows[0][k]==rows[1][k] for k in ('session','reference','actualCamera','renderTarget'))
            and rows[0]['frame']!=rows[1]['frame']
            and (not emulator or rows[1]['contract']['externalTargetSequence']>rows[0]['contract']['externalTargetSequence'])
            and PRIOR['exact'](rows[0]['inputSources'],rows[1]['inputSources']) and PRIOR['exact'](fs[0]['inputs'],fs[1]['inputs']))
    return q.get('xr') is False and q.get('canvasReparented') is False and q.get('stageCanvas') is True

def pure():
    # Actual numeric contract shape unit checks only, not a browser result.
    I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];assert multiply(I,I)==I
    assert rect_ok([0,0,10,20],[10,20]) and not rect_ok([0,0,11,20],[10,20]) and not rect_ok([False,0,10,20],[10,20])
    assert close(I,I) and not close(I,I[:-1]+[2])
    identity={k:i for i,k in enumerate(('renderer','scene','canvas','context','rig','userCamera'),1)}
    c={'ok':True,'scope':'synthetic-source-callback-protocol-only','kind':'normal-render-submission-observation','epoch':1,'renderFrame':1,'calls':5,
       'actualBrowserVerified':False,'renderedSourceVerified':False,'completeScene':False,'pixelVisibilityVerified':False,'claimVerified':False,
       'inputAuthority':False,'operationQualified':False,'stereoCoverageVerified':False,'presenting':False,
       'views':[{'eye':'desktop','viewport':[0,0,10,20],'layers':1,'matrixWorld':I,'projectionMatrix':I}],'buffer':[10,20],'layerKind':'desktop','viewportLayout':'desktop'}
    r={**identity,'phase':'desktop','time':1.5,'sourceCallbacksObserved':True,'beforeCount':1,'afterCount':1,'beforeReason':'await-completed-render','afterReason':'await-render-return',
       'contract':c,'raw':None,'contextHealthy':True,'canvasConnected':True,'profile':'balanced','scenery':'loaded','lightingLoaded':True,'assets':['palace','machines','forest'],
       'drawingBuffer':[10,20],'actualCamera':identity['userCamera'],'rigWorld':I,'sourceCameraLayers':1,'renderTarget':None,'session':None,'reference':None,'frame':None,'currentFrame':None,'inputSources':None}
    f={'phase':'desktop','time':1.5,'epoch':1,'draws':5,'raw':None,'contextHealthy':True,'sameCanvas':True,'drawingBuffer':[10,20]}
    assert record_ok(r,f,'desktop','balanced',identity)
    for k,v in [('time',2),('beforeCount',True),('contextHealthy',False),('raw','bad'),('profile','fast'),('actualCamera',99),('canvas',False)]:
        assert not record_ok({**r,k:v},f,'desktop','balanced',identity)
    for k,v in [('renderedSourceVerified',True),('calls',False),('epoch',2),('pixelVisibilityVerified',True),('presenting',True)]:
        assert not record_ok({**r,'contract':{**c,k:v}},f,'desktop','balanced',identity)
    assert not record_ok(r,{**f,'draws':0},'desktop','balanced',identity)
    from copy import deepcopy
    for key in ('raw','drawingBuffer'):
        bad=deepcopy(r);del bad[key];assert not record_ok(bad,f,'desktop','balanced',identity)
        bad=deepcopy(f);del bad[key];assert not record_ok(r,bad,'desktop','balanced',identity)
    for malformed in ([0,20],[True,20],[10.,20],[10],None):
        assert not record_ok({**r,'drawingBuffer':malformed},f,'desktop','balanced',identity)
        assert not record_ok(r,{**f,'drawingBuffer':malformed},'desktop','balanced',identity)
    for viewport in ([0,0,1,1],[1,0,9,20],[0,1,10,19]):
        bad=deepcopy(r);bad['contract']['views'][0]['viewport']=viewport
        assert not record_ok(bad,f,'desktop','balanced',identity)
    assert not record_ok(r,{**f,'drawingBuffer':[20,20]},'desktop','balanced',identity)
    h={'observerErrors':[],'losses':[],'contextHealthy':True,'sameCanvas':True,'sameContext':True,'canvasConnected':True,'stageInert':False,
       'documentHidden':False,'loadingHidden':True,'raw':None,'ownerLayouts':[],'guest':PRIOR['GUEST']['status'],'iframeCount':0}
    assert healthy(h)
    for key in ('observerErrors','losses','raw'):
        bad=deepcopy(h);del bad[key];assert not healthy(bad)
    for key in ('observerErrors','losses'):
        for value in (False,None,{},'',0,['loss or error']):assert not healthy({**h,key:value})
    # Hypothetical cold refusal record only; actual independent RAF/GL draw
    # and later two naturally scheduled strict records remain mandatory.
    fault={k:v for k,v in c.items() if k in ('scope','kind','actualBrowserVerified','renderedSourceVerified','completeScene','pixelVisibilityVerified','claimVerified','inputAuthority','operationQualified','stereoCoverageVerified')}
    fault.update(ok=False,reason='render-footer-incomplete')
    d=[{'stage':'start','category':'outer-invocation','frame':0,'calls':0,'startFrame':0,'presenting':False},
       {'stage':'before','category':'actual-callback','frame':0,'calls':0,'startFrame':0,'active':True,'phase':'begun','tokenMatches':True,'rendererMatches':True,'sceneMatches':True,'targetMatches':True},
       {'stage':'after','category':'actual-callback','frame':20,'calls':333,'startFrame':0,'active':True,'phase':'before','tokenMatches':True,'rendererMatches':True,'sceneMatches':True,'cameraMatches':True},
       {'stage':'failure','category':'incorrect-after-render-callback'},
       {'stage':'return','category':'outer-render-return','frame':20,'calls':333,'startFrame':None,'active':False,'phase':None,'tokenMatches':False},
       {'stage':'failure','category':'render-footer-incomplete'}]
    warm={**r,'kind':'cold-nested-counter-refusal','scope':'source-consistent cold nested counter diagnostic only, not a strict receipt or causal GPU claim','verified':False,'nonpassing':True,'warmupOrdinal':1,
          'contract':fault,'time':.5,'afterReason':'incorrect-after-render-callback','diagnostics':d}
    wf={**f,'warmupOrdinal':1,'nonpassing':True,'time':.5}
    assert cold_warmup_ok(warm,wf,identity)
    for patch in ({'verified':True},{'nonpassing':False},{'profile':'fast'},{'beforeCount':True},{'afterReason':'await-render-return'},{'raw':'changed'},{'contextHealthy':False}):
        assert not cold_warmup_ok({**warm,**patch},wf,identity)
    for patch in ({'warmupOrdinal':True},{'draws':0},{'time':1},{'contextHealthy':False},{'drawingBuffer':[20,20]}):
        assert not cold_warmup_ok(warm,{**wf,**patch},identity)
    for idx,key,value in ((0,'frame',1),(1,'targetMatches',False),(2,'frame',19),(2,'calls',0),(2,'cameraMatches',False),(4,'calls',334),(4,'startFrame',0),(5,'category','other')):
        bad=deepcopy(warm);bad['diagnostics'][idx][key]=value;assert not cold_warmup_ok(bad,wf,identity)
    for target in (warm,wf):
        bad=deepcopy(target);del bad['raw'];assert not (cold_warmup_ok(bad,wf,identity) if target is warm else cold_warmup_ok(warm,bad,identity))
    r1=deepcopy(r);r1['contract']['renderFrame']=21;r2=deepcopy(r1);r2['time']=2.5;r2['contract'].update(epoch=2,renderFrame=22)
    f2={**f,'time':2.5,'epoch':2};state={**h,'xr':False,'canvasReparented':False,'stageCanvas':True,'browser':[f,f2],'warmupBrowser':[wf],
       'qa':{'scope':'actual-normal-render-callback-evidence-only','failures':[],'contextEvents':[],'actualBrowserVerified':False,'renderedSourceVerified':False,
       'completeScene':False,'pixelVisibilityVerified':False,'inputAuthority':False,'operationQualified':False,'identities':identity,'rows':[r1,r2],'warmupRefusals':[warm]}}
    assert matched(state,'desktop','balanced')
    assert not matched({**state,'browser':[],'qa':{**state['qa'],'rows':[]}},'desktop','balanced')
    assert not matched({**state,'warmupBrowser':[]},'desktop','balanced')
    earlier=deepcopy(state);earlier['qa']['rows'][0]['contract']['renderFrame']=20;assert not matched(earlier,'desktop','balanced')
    assert not matched(state,'desktop','fast')
    xr=deepcopy(r);xf=deepcopy(f);xr.update(phase='xr',profile='fast',scenery='deferred',lightingLoaded=False,assets=['palace','machines'],
       actualCamera=7,renderTarget=8,session=9,reference=10,frame=11,currentFrame=True)
    inputs=[{'id':1,'handedness':'left','targetRayMode':'tracked-pointer','hand':False},{'id':2,'handedness':'right','targetRayMode':'tracked-pointer','hand':False}]
    xr['inputSources']=inputs;xf.update(phase='xr',frameSession=True,stereo=True,framebuffer=[20,20],inputs=inputs)
    views=[];rawviews=[]
    for i,eye in enumerate(('left','right')):
        raw=I.copy();raw[12]=-.032 if i==0 else .032
        vp=[10*i,0,10,20];views.append({'eye':eye,'viewport':vp,'layers':3 if i==0 else 5,'matrixWorld':raw,'projectionMatrix':I})
        rawviews.append({'eye':eye,'viewport':vp,'transform':raw,'projection':I})
    xr['contract'].update(presenting=True,views=views,buffer=[20,20],layerKind='base-layer',viewportLayout='non-overlapping-shared-framebuffer-rectangles')
    xf['views']=rawviews
    assert record_ok(xr,xf,'xr','fast',identity)
    for patch in [{'stereo':False},{'frameSession':False},{'framebuffer':[10,20]},{'inputs':[inputs[0],inputs[0]]}]:
        assert not record_ok(xr,{**xf,**patch},'xr','fast',identity)
    bad=deepcopy(xf);bad['views'][1]['transform'][12]+=.01;assert not record_ok(xr,bad,'xr','fast',identity)
    bad=deepcopy(xr);bad['contract']['views'][1]['layers']=3;assert not record_ok(bad,xf,'xr','fast',identity)
    bad=deepcopy(xr);other=deepcopy(xf);bad['contract']['views'][1]['viewport']=[0,0,10,20];other['views'][1]['viewport']=[0,0,10,20]
    assert not record_ok(bad,other,'xr','fast',identity)
    # Synthetic exact IWER source/independent actual-call observation shape;
    # only the real pinned IWER browser can establish this later evidence.
    ir=deepcopy(xr);ix=deepcopy(xf);ir['contract'].update(layerKind='iwer-default-framebuffer',bufferSource='actual-null-external-layer-and-drawing-buffer',wrapperBuffer=[13,16],externalTargetSequence=1)
    ir['drawingBuffer']=[20,20];ix.update(drawingBuffer=[20,20],actualNullExternal=True,actualLayerContext=True,actualIwerClasses=True,glStartSerial=10,glEndSerial=17,draws=8)
    def draw_run(fb,bind,vp,rect,count):return {'state':{'bindingKnown':True,'framebuffer':fb,'bindOrdinal':bind,'bindTarget':0x8D40,'viewport':rect,'viewportOrdinal':vp,'drawingBuffer':[20,20]},'count':count}
    ix['glDrawRuns']=[draw_run(3,11,12,[0,0,4,4],2),draw_run(None,13,14,[0,0,10,20],3),draw_run(None,13,15,[10,0,10,20],3)]
    assert record_ok(ir,ix,'xr','fast',identity,True)
    assert not record_ok(ir,ix,'xr','fast',identity)
    assert not record_ok(xr,xf,'xr','fast',identity,True)
    for key,value in [('actualNullExternal',False),('actualLayerContext',False),('actualIwerClasses',False),('glStartSerial',15),('glEndSerial',14),('draws',7),('framebuffer',[13,16])]:
        assert not record_ok(ir,{**ix,key:value},'xr','fast',identity,True)
    for key,value in [('wrapperBuffer',[True,16]),('externalTargetSequence',0),('bufferSource','generic')]:
        bad=deepcopy(ir);bad['contract'][key]=value;assert not record_ok(bad,ix,'xr','fast',identity,True)
    for idx,key,value in ((0,'framebuffer',None),(1,'bindingKnown',False),(1,'bindOrdinal',None),(1,'bindTarget',0x8CA8),(1,'viewport',[0,0,13,16]),(1,'viewportOrdinal',10),(1,'drawingBuffer',[13,16]),(2,'framebuffer',4),(2,'viewport',[0,0,10,20]),(2,'viewportOrdinal',13)):
        bad=deepcopy(ix);bad['glDrawRuns'][idx]['state'][key]=value;assert not record_ok(ir,bad,'xr','fast',identity,True)
    bad=deepcopy(ix);bad['glDrawRuns'][1]['count']=0;assert not record_ok(ir,bad,'xr','fast',identity,True)
    bad=deepcopy(ix);bad['glDrawRuns'].append(draw_run(None,13,16,[0,0,20,20],1));bad['draws']+=1;assert not record_ok(ir,bad,'xr','fast',identity,True)
    print('Pure callback/identity/geometry predicates passed; no actual browser claim.')

# Separate CPU-source diagnostic evidence. The original frame matcher,
# screenshot, GL/IWER, context/guest gates remain literal and mandatory.
TABLE_SCOPE='table-cpu-source-callback-diagnostic-only'
TABLE_LIMITS=('actualUploadVerified','renderedVisibilityVerified','completeScene','pixelVisibilityVerified','inputAuthority','operationQualified','tableFrameVerified')
COMPARE_FIELDS=('sameCensus','sameTransforms','sameMeshes','sameGeometry','sameRows','sameRanges')
def table_stage_ok(s,stage):
    if not isinstance(s,dict) or s.get('stage')!=stage or not numeric(s.get('durationMs')) or s['durationMs']<0:return False
    meshes=s.get('visibleMeshes')
    # Real browser constructor includes the actual ID plaque mesh in
    # addition to the 16 renderer-free source fixture meshes.
    if not isinstance(meshes,list) or len(meshes)!=17 or not integer(s.get('authoredNodes')):return False
    rows=0;pending=0;batches=0;rolled=0;static=0;first=None;geometry_rows=True;known=True;shared=[]
    for ordinal,m in enumerate(meshes):
        if not isinstance(m,dict) or type(m.get('ordinal')) is not int or m['ordinal']!=ordinal or any(type(m.get(k)) is not bool for k in ('rolledSteel','contactCoordinatesOmitInstanceMatrix','geometrySourceExact','hookExact')) or m.get('renderedShadingAccuracyVerified') is not False:return False
        if 'contactSourceKind' not in m or m['contactSourceKind'] not in (None,'rolled-steel-source','directional-stainless-source-batch'):return False
        if any(not isinstance(m.get(k),str) for k in ('hookReason','authoredHookReason')) or 'stockHookReason' not in m or m['stockHookReason'] is not None and not isinstance(m['stockHookReason'],str):return False
        if m['geometrySourceExact']:
            if not integer(m.get('geometryTriangles')) or not integer(m.get('geometryPositions')) or not integer(m.get('geometryByteLength')):return False
        elif any(m.get(k,'missing') is not None for k in ('geometryTriangles','geometryPositions','geometryByteLength')):return False
        if 'row' not in m:return False
        row=m['row'];row_exact=True
        if row is None:static+=1
        else:
            if not isinstance(row,dict) or not integer(row.get('rows')) or type(row.get('version')) is not int or row['version']<0 or type(row.get('sourceVersion')) is not int or row['sourceVersion']<0 or type(row.get('byteLength')) is not int or row['byteLength']!=64*row['rows'] or type(row.get('pendingRanges')) is not int or row['pendingRanges']<0:return False
            if any(type(row.get(k)) is not bool for k in ('rowsMatchCurrentSource','ownerCurrent')) or row.get('actualUploadVerified') is not False or not isinstance(row.get('reason'),str):return False
            rr=row.get('ranges');limit=16*row['rows']
            if not isinstance(rr,list) or len(rr)!=row['pendingRanges'] or len(rr)>limit:return False
            if any(not isinstance(x,list) or len(x)!=2 or any(type(v) is not int for v in x) or x[0]<0 or x[1]<1 or x[0]+x[1]>limit for x in rr):return False
            if row['ownerCurrent'] and row['version']!=row['sourceVersion']:return False
            if row['rowsMatchCurrentSource'] and row['ownerCurrent'] and row['reason']!=('pending-instance-update-ranges' if rr else 'exact-current-nominal-table-instance-rows'):return False
            rows+=row['rows'];pending+=len(rr);batches+=1;row_exact=row['rowsMatchCurrentSource'] and row['ownerCurrent']
            if row['rows']==1050:shared.append(m)
        if m['rolledSteel']:
            rolled+=1
            if row is not None or m['contactSourceKind']!='rolled-steel-source' or m['contactCoordinatesOmitInstanceMatrix']:return False
        elif m['contactSourceKind']=='rolled-steel-source':return False
        if m['contactSourceKind']=='directional-stainless-source-batch' and (row is None or row['rows']!=1050 or m['hookExact'] and not m['contactCoordinatesOmitInstanceMatrix']):return False
        if m['contactCoordinatesOmitInstanceMatrix'] and (m['contactSourceKind']!='directional-stainless-source-batch' or not m['hookExact']):return False
        reason=('geometry-source-unavailable' if not m['geometrySourceExact'] else m['hookReason'] if not m['hookExact'] else row['reason'] if row is not None and not row['rowsMatchCurrentSource'] else 'pending-instance-update-ranges' if row is not None and row['pendingRanges']>0 else None)
        if 'firstRefusal' not in m or m['firstRefusal']!=reason:return False
        if first is None and reason is not None:first={'ordinal':ordinal,'reason':reason}
        geometry_rows=geometry_rows and m['geometrySourceExact'] and row_exact;known=known and m['geometrySourceExact'] and m['hookExact'] and row_exact
    if not (rows==3782 and batches==15 and static==2 and rolled==1 and len(shared)==1):return False
    if shared[0]['hookExact'] and (shared[0]['contactSourceKind']!='directional-stainless-source-batch' or shared[0]['contactCoordinatesOmitInstanceMatrix'] is not True):return False
    return type(s.get('instanceRows')) is int and s['instanceRows']==rows and type(s.get('pendingRanges')) is int and s['pendingRanges']==pending and s.get('geometryAndRowsExactAtSample') is geometry_rows and s.get('knownCpuSourceAtSample') is known and s.get('sourceRangesSettled') is (pending==0) and 'firstRefusal' in s and PRIOR['exact'](s['firstRefusal'],first)

def table_compare_ok(q):
    return isinstance(q,dict) and all(type(q.get(k)) is bool for k in COMPARE_FIELDS) and q.get('exactCpuSamplesOnly') is True and q.get('actualUploadVerified') is False

def table_frames_evidence(q):
    if not isinstance(q,dict) or not isinstance(q.get('qa'),dict):return None
    qa=q['qa'];identities=qa.get('identities',{});frames=qa.get('tableFrames');rows=qa.get('rows');warmups=qa.get('warmupRefusals')
    if not all(isinstance(v,list) for v in (frames,rows,warmups)) or not frames or len(frames)!=len(rows)+len(warmups) or len(frames)>5:return None
    expected={(r['phase'],r['time']):r for r in [*rows,*warmups]}
    if len(expected)!=len(frames):return None
    last_serial=0;source=None;summary=[];complete=True
    for f in frames:
        if not isinstance(f,dict) or not numeric(f.get('time')) or f.get('phase') not in ('desktop','xr') or not integer(f.get('invocationSerial')) or f['invocationSerial']<=last_serial:return None
        row=expected.pop((f['phase'],f['time']),None)
        if row is None or not all(integer(f.get(k)) and f[k]==identities.get(k) for k in ('renderer','scene','canvas','context')):return None
        last_serial=f['invocationSerial'];src=f.get('source')
        if not isinstance(src,dict) or set(src)!={'root','lighting','floor','scene'} or not all(integer(v) for v in src.values()) or src['scene']!=f['scene'] or len(set(src.values()))!=4:return None
        if source is None:source=src
        elif not PRIOR['exact'](source,src):return None
        d=f.get('diagnostic');contract=row['contract'];current=contract.get('ok') is True
        if not isinstance(d,dict) or d.get('scope')!=TABLE_SCOPE or any(d.get(k) is not False for k in TABLE_LIMITS) or d.get('frameContractCompleted') is not current or type(d.get('nominalCpuSourceCoherent')) is not bool:return None
        if current:
            if type(d.get('epoch')) is not int or d['epoch']!=contract['epoch'] or d['epoch']!=last_serial or type(d.get('renderFrame')) is not int or d['renderFrame']!=contract['renderFrame']:return None
        elif d.get('epoch','missing') is not None or d.get('renderFrame','missing') is not None or d['nominalCpuSourceCoherent'] is not False:return None
        stages=d.get('stages');ba=d.get('beforeAfter');ar=d.get('afterReturn')
        if not isinstance(stages,list) or len(stages)!=3 or not all(table_stage_ok(v,k) for v,k in zip(stages,('before','after','return'))):return None
        if not table_compare_ok(ba) or not table_compare_ok(ar):return None
        exact=all(v['knownCpuSourceAtSample'] and v['sourceRangesSettled'] and v['firstRefusal'] is None for v in stages)
        same=all(v[k] for v in (ba,ar) for k in COMPARE_FIELDS)
        if d['nominalCpuSourceCoherent'] is not (current and exact and same):return None
        reason=next((v['firstRefusal'] for v in stages if v['firstRefusal'] is not None),None)
        if reason is None:reason='normal-frame-contract-unavailable' if not current else 'source-samples-incomplete-or-pending' if not exact else 'source-samples-changed' if not same else None
        if 'firstRefusal' not in d or not PRIOR['exact'](d['firstRefusal'],reason):return None
        summary.append({'phase':f['phase'],'time':f['time'],'epoch':d['epoch'],'renderFrame':d['renderFrame'],'nominalCpuSourceCoherent':d['nominalCpuSourceCoherent'],
                        'pendingRanges':[v['pendingRanges'] for v in stages],'geometryAndRowsExact':[v['geometryAndRowsExactAtSample'] for v in stages],
                        'knownCpuSource':[v['knownCpuSourceAtSample'] for v in stages],'firstRefusal':reason})
    if expected:return None
    return {'scope':TABLE_SCOPE,'captured':True,'source':source,'frames':summary,'actualUploadVerified':False,'renderedVisibilityVerified':False,'tableFrameVerified':False,'inputAuthority':False,'operationQualified':False}

ROSTER_SCOPE='direct-source-root-roster-callback-diagnostic-only'
# Exact ordered raw scene.nodes arrays from the pinned GLB decoder inputs.
GLTF_ROOT_NODES={'palace':[*range(37),42,43,44,45,46],
                 'machines':[6,21,39,48,55,77,98,122,149,156,178,213,261,285,318,339,367,434,461,488,518,539,546,612,657,710,737,741,748,766,787,791]}
ROSTER_LIMITS=('completeScene','subtreeCoverage','sourceTransformVerified','renderedVisibilityVerified','inputAuthority','operationQualified')
def roster_sample_ok(s,scene,gltf=False):
    if not isinstance(s,dict) or s.get('available') is not True or s.get('scene')!=scene or not integer(s.get('scene')):return False
    roots=s.get('roots');owners=s.get('owners')
    if not isinstance(roots,list) or not roots or not isinstance(owners,list) or len(owners)!=(5 if gltf else 4):return False
    if any(not isinstance(o,dict) or not isinstance(o.get('kind'),str) for o in owners):return False
    if [o['kind'] for o in owners]!=['detail','culture','table','lighting']+(['gltf'] if gltf else []):return False
    if ('gltfSources' in s) is not gltf:return False
    ids=set();owner_ids=set();nested_ids=set();parent_ids=set();counts={'detail':0,'culture':0,'table':0,'lighting':0};gltf_roots={}
    if gltf:counts['gltf']=0
    for r in roots:
        if not isinstance(r,dict) or set(r)!={'identity','visible','name','type','known'} or not integer(r['identity']) or r['identity'] in ids or r['identity']==scene or type(r['visible']) is not bool:return False
        ids.add(r['identity'])
        if any(v is not None and (type(v) is not str or len(v)>160) for v in (r['name'],r['type'])):return False
        k=r['known']
        if k is None:continue
        if not isinstance(k,dict) or set(k)!={'source','group','workbench'} or type(k['source']) is not str:return False
        kind={'native-working-detail-08-02':'detail','culture-room-source':'culture','fitted-table-source':'table','palace-lamp-source':'lighting'}.get(k['source'])
        if gltf and k['source'] in ('palace-gltf-source','machines-gltf-source'):
            kind='gltf';sourceid=k['source'].split('-')[0]
            if sourceid in gltf_roots:return False
            gltf_roots[sourceid]=r['identity']
        if kind is None:return False
        counts[kind]+=1
        if kind=='detail':
            if not integer(k['group']) or k['group'] in nested_ids or k['workbench'] is not None:return False
            nested_ids.add(k['group'])
        elif k['group'] is not None:return False
        if kind!='culture' and k['workbench'] is not None:return False
        w=k['workbench']
        if w is not None:
            if not isinstance(w,dict) or set(w)!={'layer','visible','card','cardVisible','strip','stripVisible','items'} or not all(integer(w[x]) for x in ('layer','card','strip')) or not all(type(w[x]) is bool for x in ('visible','cardVisible','stripVisible')) or not isinstance(w['items'],list):return False
            core={w['layer'],w['card'],w['strip']}
            if len(core)!=3 or core&nested_ids:return False
            nested_ids.update(core);seen=set()
            for v in w['items']:
                if not isinstance(v,dict) or set(v)!={'id','object','mesh','parent','visible'} or type(v['id']) is not str or v['id'] in seen or not all(integer(v[x]) for x in ('object','mesh','parent')) or type(v['visible']) is not bool:return False
                if v['object']==v['mesh'] or v['object'] in nested_ids or v['mesh'] in nested_ids or v['parent'] in (v['object'],v['mesh']):return False
                nested_ids.update((v['object'],v['mesh']));parent_ids.add(v['parent']);seen.add(v['id'])
    for o in owners:
        if set(o)!={'kind','owner','status','count'} or type(o['count']) is not int or o['count']!=counts[o['kind']]:return False
        if o['status']=='source-observed':
            if not integer(o['owner']) or o['owner']==scene or o['owner'] in ids or o['owner'] in owner_ids:return False
            owner_ids.add(o['owner'])
        elif o['status']=='not-created-or-bound':
            if o['owner'] is not None or o['count']!=0 or o['kind']!='culture':return False
        else:return False
    if gltf:
        sources=s.get('gltfSources')
        if not isinstance(sources,list) or len(sources)!=2 or any(not isinstance(v,dict) for v in sources) or [v.get('id') for v in sources]!=['palace','machines']:return False
        pinned={'palace':('palace-detail.glb','1b359c7ec811244d21f7d6726d061fbba8108d0ef1543f5fbcfc180e8afd5701','32a9749cb198ad9256695c1cd000bab12721ee02',42,47),'machines':('machines-grab.glb','4edbc4e8d0f84a6d4dbf6ddb51569d303de2164e95550609f615d300fc0d6a90','5484b2f3cad534bc111e504722612ce3ea7a92a4',32,792)}
        seen=set()
        for v in sources:
            if set(v)!={'id','status','url','sha','parseCount','identity','direct','reason','children','assetGitBlob'} or type(v['parseCount']) is not int or v['parseCount']!=1 or not integer(v['identity']) or v['identity'] in seen or v['identity'] not in ids or v['direct'] is not True:return False
            seen.add(v['identity']);filename,sha,git,childcount,nodecount=pinned[v['id']]
            # These evidence fixtures navigate the exact loopback production path.
            if v['url']!='http://127.0.0.1:4321/models/crystal-palace-vr/'+filename+'?v=atrium1' or v['sha']!=sha:return False
            if v['status']=='source-observed':
                if v['reason'] is not None or v['assetGitBlob']!=git or gltf_roots.get(v['id'])!=v['identity'] or not isinstance(v['children'],list) or len(v['children'])!=childcount:return False
                indices=set()
                for c in v['children']:
                    if not isinstance(c,dict) or set(c)!={'identity','nodeIndex','visible'} or not integer(c['identity']) or c['identity'] in nested_ids or type(c['nodeIndex']) is not int or not 0<=c['nodeIndex']<nodecount or c['nodeIndex'] in indices or type(c['visible']) is not bool:return False
                    nested_ids.add(c['identity']);indices.add(c['nodeIndex'])
                if [c['nodeIndex'] for c in v['children']]!=GLTF_ROOT_NODES[v['id']]:return False
            elif v['status']=='source-unknown':
                if v['id'] in gltf_roots or v['children'] is not None or v['assetGitBlob'] is not None or v['reason'] not in ('source-parser-association-unavailable','source-root-preparation-association-changed','source-root-current-association-unavailable'):return False
                if next(r for r in roots if r['identity']==v['identity'])['known'] is not None:return False
            else:return False
    if nested_ids & (ids|owner_ids|{scene}) or parent_ids & (ids|owner_ids|{scene}):return False
    if counts['detail']>1 or counts['culture']>1:return False
    return type(s.get('knownCount')) is int and s['knownCount']==sum(counts.values()) and type(s.get('unknownCount')) is int and s['unknownCount']==len(roots)-s['knownCount'] and s.get('visibilityFlagsComplete') is True and counts['table']==counts['lighting']==1

def roster_frames_evidence(q,gltf=False):
    if not isinstance(q,dict) or not isinstance(q.get('qa'),dict):return None
    qa=q['qa'];frames=qa.get('rosterFrames');rows=qa.get('rows');warmups=qa.get('warmupRefusals');ids=qa.get('identities',{})
    if not all(isinstance(v,list) for v in (frames,rows,warmups)) or not frames or len(frames)!=len(rows)+len(warmups) or len(frames)>5:return None
    expected={(r['phase'],r['time']):r for r in [*rows,*warmups]}
    serial=0;summary=[]
    for f in frames:
        if not isinstance(f,dict) or f.get('error','missing') is not None or not integer(f.get('invocationSerial')) or f['invocationSerial']<=serial:return None
        row=expected.pop((f.get('phase'),f.get('time')),None)
        if row is None or not all(integer(f.get(k)) and f[k]==ids.get(k) for k in ('renderer','scene','canvas','context')):return None
        serial=f['invocationSerial'];d=f.get('diagnostic');c=row['contract'];current=c.get('ok') is True
        if not isinstance(d,dict) or d.get('scope')!=ROSTER_SCOPE or any(d.get(k) is not False for k in ROSTER_LIMITS) or d.get('frameContractCompleted') is not current:return None
        if current:
            if type(d.get('epoch')) is not int or d['epoch']!=c['epoch'] or d['epoch']!=serial or type(d.get('renderFrame')) is not int or d['renderFrame']!=c['renderFrame']:return None
        elif d.get('epoch','missing') is not None or d.get('renderFrame','missing') is not None:return None
        stages=d.get('stages')
        if not isinstance(stages,list) or len(stages)!=3 or any(not isinstance(s,dict) or s.get('stage')!=k or not roster_sample_ok(s.get('observation'),f['scene'],gltf) for s,k in zip(stages,('before','after','return'))):return None
        obs=stages[0]['observation']
        if not all(PRIOR['exact'](s['observation'],obs) for s in stages):return None
        stable=current
        if d.get('stablePartialInventory') is not stable or d.get('allActualDirectRootsKnown') is not (stable and obs['unknownCount']==0):return None
        reason='normal-frame-contract-unavailable' if not current else 'unknown-direct-source-roots-retained' if obs['unknownCount'] else 'all-direct-roots-known-subset-only'
        if d.get('reason')!=reason:return None
        summary.append({'phase':f['phase'],'time':f['time'],'epoch':d['epoch'],'renderFrame':d['renderFrame'],'knownCount':obs['knownCount'],'unknownCount':obs['unknownCount'],'stablePartialInventory':stable,**({'gltfSources':obs['gltfSources']} if gltf else {})})
    if expected:return None
    complete=[r for r in summary if r['stablePartialInventory']]
    extension=gltf and bool(complete) and all(r['gltfSources'][1]['status']=='source-observed' for r in complete)
    return {'scope':ROSTER_SCOPE,'captured':True,'frames':summary,**{k:False for k in ROSTER_LIMITS},**({'machineSourceExtensionVerified':extension} if gltf else {})}

def roster_diagnostic_pure():
    # Synthetic shape only; exact actual source fixture is separate.
    from copy import deepcopy
    ids={'renderer':1,'scene':2,'canvas':3,'context':4}
    def owner(kind,idx,status,count):return dict(kind=kind,owner=idx,status=status,count=count)
    obs=dict(available=True,scene=2,knownCount=2,unknownCount=1,visibilityFlagsComplete=True,
      owners=[owner('detail',5,'source-observed',0),owner('culture',None,'not-created-or-bound',0),owner('table',6,'source-observed',1),owner('lighting',7,'source-observed',1)],
      roots=[dict(identity=i,visible=v,name='root',type='Group',known=None if k is None else dict(source=k,group=None,workbench=None)) for i,v,k in [(8,False,None),(9,True,'fitted-table-source'),(10,True,'palace-lamp-source')]])
    d=dict(scope=ROSTER_SCOPE,**{k:False for k in ROSTER_LIMITS},frameContractCompleted=True,epoch=1,renderFrame=3,stablePartialInventory=True,allActualDirectRootsKnown=False,reason='unknown-direct-source-roots-retained',stages=[dict(stage=s,observation=deepcopy(obs)) for s in ('before','after','return')])
    q={'qa':{'identities':ids,'rows':[{'phase':'desktop','time':2.,'contract':{'ok':True,'epoch':1,'renderFrame':3}}],'warmupRefusals':[],'rosterFrames':[dict(phase='desktop',time=2.,invocationSerial=1,**ids,diagnostic=d,error=None)]}}
    assert roster_frames_evidence(q)['captured']
    for key,val in [('unknownCount',0),('visibilityFlagsComplete',False),('knownCount',True),('roots',[]),('owners',[])]:
        bad=deepcopy(q);bad['qa']['rosterFrames'][0]['diagnostic']['stages'][1]['observation'][key]=val;assert roster_frames_evidence(bad) is None
    for key,val in [('stablePartialInventory',False),('allActualDirectRootsKnown',True),('completeScene',True),('epoch',True),('reason','ok')]:
        bad=deepcopy(q);bad['qa']['rosterFrames'][0]['diagnostic'][key]=val;assert roster_frames_evidence(bad) is None
    # Change every stage identically so the existing continuity predicate
    # alone cannot reject impossible physical identity/owner aliases.
    for alias in ('root-is-scene','owner-is-scene','owner-is-root','duplicate-owner','duplicate-detail','duplicate-culture','missing-table','nested-is-root','nested-is-owner','nested-is-scene','invalid-source'):
        bad=deepcopy(q)
        for s in bad['qa']['rosterFrames'][0]['diagnostic']['stages']:
            o=s['observation'];r=o['roots'];owners=o['owners']
            if alias=='root-is-scene':r[0]['identity']=2
            elif alias=='owner-is-scene':owners[0]['owner']=2
            elif alias=='owner-is-root':owners[0]['owner']=r[0]['identity']
            elif alias=='duplicate-owner':owners[0]['owner']=owners[2]['owner']
            elif alias=='missing-table':r[1]['known']=None;owners[2]['count']=0;o['knownCount']=1;o['unknownCount']=2
            elif alias=='invalid-source':r[1]['known']['source']={}
            else:
                role='detail' if alias=='duplicate-detail' else 'culture'
                source='native-working-detail-08-02' if role=='detail' else 'culture-room-source'
                ix=0 if role=='detail' else 1
                owners[ix].update(owner=11,status='source-observed',count=2 if alias.startswith('duplicate-') else 1)
                if alias.startswith('duplicate-'):
                    r.extend([dict(identity=20+i,visible=True,name=None,type='Group',known=dict(source=source,group=30+i if role=='detail' else None,workbench=None)) for i in range(2)])
                    o['knownCount']+=2
                else:
                    target=8 if alias=='nested-is-root' else 6 if alias=='nested-is-owner' else 2
                    r.append(dict(identity=20,visible=True,name=None,type='Group',known=dict(source=source,group=None,workbench=dict(layer=target,visible=True,card=31,cardVisible=True,strip=32,stripVisible=True,items=[]))))
                    o['knownCount']+=1
        assert roster_frames_evidence(bad) is None,alias
    valid=deepcopy(q)
    for s in valid['qa']['rosterFrames'][0]['diagnostic']['stages']:
        o=s['observation'];o['owners'][1].update(owner=11,status='source-observed',count=1);o['knownCount']+=1
        o['roots'].append(dict(identity=20,visible=True,name=None,type='Group',known=dict(source='culture-room-source',group=None,workbench=dict(layer=30,visible=True,card=31,cardVisible=True,strip=32,stripVisible=True,items=[dict(id='a',object=33,mesh=34,parent=30,visible=True),dict(id='b',object=35,mesh=36,parent=30,visible=False)]))))
    assert roster_frames_evidence(valid)['captured'],'genuine nested shared parent alias retained'
    # Synthetic valid source scope (actual parser fixture is independent).
    gltf=deepcopy(q)
    for s in gltf['qa']['rosterFrames'][0]['diagnostic']['stages']:
        o=s['observation'];o['owners'].append(owner('gltf',11,'source-observed',1));o['knownCount']+=1;o['unknownCount']+=1
        o['roots'].extend([dict(identity=20,visible=True,name='palace',type='Group',known=None),dict(identity=21,visible=True,name='machines',type='Group',known=dict(source='machines-gltf-source',group=None,workbench=None))])
        prefix='http://127.0.0.1:4321/models/crystal-palace-vr/'
        o['gltfSources']=[dict(id='palace',status='source-unknown',url=prefix+'palace-detail.glb?v=atrium1',sha='1b359c7ec811244d21f7d6726d061fbba8108d0ef1543f5fbcfc180e8afd5701',parseCount=1,identity=20,direct=True,reason='source-root-preparation-association-changed',children=None,assetGitBlob=None),
          dict(id='machines',status='source-observed',url=prefix+'machines-grab.glb?v=atrium1',sha='4edbc4e8d0f84a6d4dbf6ddb51569d303de2164e95550609f615d300fc0d6a90',parseCount=1,identity=21,direct=True,reason=None,children=[dict(identity=30+i,nodeIndex=n,visible=True) for i,n in enumerate(GLTF_ROOT_NODES['machines'])],assetGitBlob='5484b2f3cad534bc111e504722612ce3ea7a92a4')]
    assert roster_frames_evidence(gltf,True)['captured']
    for key,value in [('identity',20),('parseCount',True),('parseCount',2),('direct',False),('url','wrong'),('sha','wrong'),('assetGitBlob','wrong'),('children',[]),('reason','untrusted')]:
        bad=deepcopy(gltf)
        for s in bad['qa']['rosterFrames'][0]['diagnostic']['stages']:s['observation']['gltfSources'][1][key]=value
        assert roster_frames_evidence(bad,True) is None,key
    assert roster_frames_evidence(gltf,True)['machineSourceExtensionVerified'] is True
    for mode in ('wrong-order','wrong-raw-index','synthetic-sequence','unknown-only'):
        bad=deepcopy(gltf)
        for s in bad['qa']['rosterFrames'][0]['diagnostic']['stages']:
            o=s['observation'];m=o['gltfSources'][1]
            if mode=='wrong-order':m['children'][0],m['children'][1]=m['children'][1],m['children'][0]
            elif mode=='wrong-raw-index':m['children'][0]['nodeIndex']=0
            elif mode=='synthetic-sequence':
                for i,c in enumerate(m['children']):c['nodeIndex']=i
            else:
                m.update(status='source-unknown',children=None,assetGitBlob=None,reason='source-root-current-association-unavailable')
                o['roots'][-1]['known']=None;o['knownCount']-=1;o['unknownCount']+=1;o['owners'][-1]['count']=0
        r=roster_frames_evidence(bad,True)
        if mode=='unknown-only':assert r['captured'] is True and r['machineSourceExtensionVerified'] is False
        else:assert r is None,mode
    # Architecture is allowed to stay explicitly unknown after actual prep;
    # if it ever attests, its own exact independently pinned order is mandatory.
    goodpalace=deepcopy(gltf)
    for s in goodpalace['qa']['rosterFrames'][0]['diagnostic']['stages']:
        o=s['observation'];v=o['gltfSources'][0];v.update(status='source-observed',reason=None,assetGitBlob='32a9749cb198ad9256695c1cd000bab12721ee02',children=[dict(identity=100+i,nodeIndex=n,visible=True) for i,n in enumerate(GLTF_ROOT_NODES['palace'])])
        o['roots'][-2]['known']=dict(source='palace-gltf-source',group=None,workbench=None);o['knownCount']+=1;o['unknownCount']-=1;o['owners'][-1]['count']+=1
    assert roster_frames_evidence(goodpalace,True)['machineSourceExtensionVerified'] is True
    for s in goodpalace['qa']['rosterFrames'][0]['diagnostic']['stages']:s['observation']['gltfSources'][0]['children'][-1]['nodeIndex']=41
    assert roster_frames_evidence(goodpalace,True) is None
    print('Pure roster diagnostic source/identity/unknown/non-authority predicates passed; no browser claim.')
    return gltf

def table_diagnostic_pure():
    # Hypothetical Python shape only. Real table/source positive and explicit
    # pending negative run separately in the actual Three protocol fixture.
    from copy import deepcopy
    counts=[1018,272,402,1050,62,200,246,23,115,132,23,23,60,78,78]
    meshes=[]
    for i,n in enumerate([None,*counts,None]):
        rr=[[0,16]] if n==1018 else [];row=None if n is None else {'rows':n,'version':1,'sourceVersion':1,'byteLength':64*n,'pendingRanges':len(rr),'ranges':rr,'rowsMatchCurrentSource':True,'ownerCurrent':True,'reason':'pending-instance-update-ranges' if rr else 'exact-current-nominal-table-instance-rows','actualUploadVerified':False}
        reason='pending-instance-update-ranges' if rr else None
        meshes.append({'ordinal':i,'rolledSteel':i==0,'contactSourceKind':'rolled-steel-source' if i==0 else 'directional-stainless-source-batch' if n==1050 else None,'contactCoordinatesOmitInstanceMatrix':n==1050,'renderedShadingAccuracyVerified':False,'geometrySourceExact':True,'geometryTriangles':1,'geometryPositions':3,'geometryByteLength':72,'hookExact':True,'hookReason':'known','authoredHookReason':'known','stockHookReason':None,'row':row,'firstRefusal':reason})
    stages=[{'stage':k,'authoredNodes':100,'visibleMeshes':deepcopy(meshes),'instanceRows':3782,'pendingRanges':1,'firstRefusal':{'ordinal':1,'reason':'pending-instance-update-ranges'},'durationMs':1.,'geometryAndRowsExactAtSample':True,'knownCpuSourceAtSample':True,'sourceRangesSettled':False} for k in ('before','after','return')]
    compare={**{k:True for k in COMPARE_FIELDS},'exactCpuSamplesOnly':True,'actualUploadVerified':False};identities={'renderer':1,'scene':2,'canvas':3,'context':4}
    d={'scope':TABLE_SCOPE,**{k:False for k in TABLE_LIMITS},'frameContractCompleted':True,'epoch':1,'renderFrame':3,'stages':stages,'beforeAfter':compare,'afterReturn':compare,'nominalCpuSourceCoherent':False,'firstRefusal':stages[0]['firstRefusal']}
    frame={'phase':'desktop','time':2.,'invocationSerial':1,'source':{'root':8,'lighting':9,'floor':10,'scene':2},**identities,'diagnostic':d}
    q={'qa':{'identities':identities,'rows':[{'phase':'desktop','time':2.,'contract':{'ok':True,'epoch':1,'renderFrame':3}}],'warmupRefusals':[],'tableFrames':[frame]}}
    assert table_stage_ok(stages[0],'before');assert table_frames_evidence(q)['captured']
    for key,value in [('pendingRanges',0),('instanceRows',True),('sourceRangesSettled',True),('knownCpuSourceAtSample',False),('durationMs',False)]:
        bad=deepcopy(q);bad['qa']['tableFrames'][0]['diagnostic']['stages'][0][key]=value;assert table_frames_evidence(bad) is None
    for key,value in [('rows',True),('version',False),('sourceVersion',False),('sourceVersion',99),('byteLength',64),('pendingRanges',False),('ranges',[[0,False]]),('actualUploadVerified',True)]:
        bad=deepcopy(q);bad['qa']['tableFrames'][0]['diagnostic']['stages'][0]['visibleMeshes'][1]['row'][key]=value;assert table_frames_evidence(bad) is None
    for key,value in [('nominalCpuSourceCoherent',True),('tableFrameVerified',True),('frameContractCompleted',False),('epoch',True),('renderFrame',4),('stages',[])]:
        bad=deepcopy(q);bad['qa']['tableFrames'][0]['diagnostic'][key]=value;assert table_frames_evidence(bad) is None
    bad=deepcopy(q);bad['qa']['tableFrames'][0]['source']['scene']=99;assert table_frames_evidence(bad) is None
    bad=deepcopy(q);bad['qa']['tableFrames'][0]['diagnostic']['beforeAfter']['actualUploadVerified']=True;assert table_frames_evidence(bad) is None
    bad=deepcopy(q);bad['qa']['tableFrames'][0]['diagnostic']['stages'][0]['visibleMeshes'][4]['contactCoordinatesOmitInstanceMatrix']=False;assert table_frames_evidence(bad) is None
    bad=deepcopy(q);bad['qa']['tableFrames'][0]['diagnostic']['stages'][1]['visibleMeshes'].pop();assert table_frames_evidence(bad) is None
    print('Pure table CPU diagnostic shape/identity/pending/non-authority predicates passed; no actual browser claim.')


MACHINE08_SCOPE='original-08-01-nominal-callback-diagnostic-only'
MACHINE08_LIMITS=('completeScene','renderedVisibilityVerified','actualUploadVerified','inputAuthority','operationQualified')
MACHINE08_ROW=[9.26,2.0217,.34,.35,-0.11920999999999982,1.4300000000000002,.9]
MACHINE08_SHA='4edbc4e8d0f84a6d4dbf6ddb51569d303de2164e95550609f615d300fc0d6a90'
NATIVE08_SHA='50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c'
MACHINE08_HOOK='exact-stock-lamp-hook-chain'
def machine08_points(m,c):
    return [[m[12+i]+(c[0]-.265)*m[i]+(c[1]+.157)*m[4+i]+(c[2]+.038+d)*m[8+i] for i in range(3)] for d in (.04,0)]
def machine08_world_box(m):
    # Independent exact raw indexed local UINT16 envelope from the pinned
    # actual mesh235 (all 2622 index references) and source matrix.
    pts=[[m[12+i]+x*m[i]+y*m[4+i]+z*m[8+i] for i in range(3)] for x in (2220,4409) for y in (3262,4601) for z in (3547,5882)]
    return [min(p[i] for p in pts)-1e-7 for i in range(3)]+[max(p[i] for p in pts)+1e-7 for i in range(3)]
def machine08_far(box,points):
    return any(box[i+3]<min(p[i] for p in points)-1e-7 or box[i]>max(p[i] for p in points)+1e-7 for i in range(3))
def machine08_sample_ok(q,roster,views,scene):
    if not isinstance(q,dict) or set(q)!={'available','source','corridor','cameraMasks','bound','refusal'} or q['available'] is not True:return False
    masks=q['cameraMasks']
    if not isinstance(masks,list) or not 1<=len(masks)<=2 or any(type(x) is not int or x==0 or not -(2**31)<=x<2**31 for x in masks) or not PRIOR['exact'](masks,[v['layers'] for v in views]):return False
    src=q['source'];roots=roster['roots'];root_ids={x['identity'] for x in roots};machine=roster['gltfSources'][1]
    # The previously strict roster matcher proves these identity roles.
    # New nested source roles must not alias ANY independently described
    # root/owner/known child/item/parent; only the separately matched
    # machine root/cell and native anchor/group may share their actual IDs.
    known_ids=root_ids|{scene}|{o['owner'] for o in roster.get('owners',[]) if o['owner'] is not None}
    for gltf_source in roster['gltfSources']:
        known_ids.update(c['identity'] for c in gltf_source.get('children') or [])
    for r in roots:
        k=r.get('known')
        if not k:continue
        if k.get('group') is not None:known_ids.add(k['group'])
        w=k.get('workbench')
        if w:
            known_ids.update(w[v] for v in ('layer','card','strip'))
            known_ids.update(i[v] for i in w['items'] for v in ('object','mesh','parent'))
    if src is not None:
        keys={'root','cell','station','mesh','assetSha256','sourceIndices','covered','representations','held','articulated','visibleFlags','layerMasks','materialHook','fragmentProbe'}
        if not isinstance(src,dict) or set(src)!=keys or not all(integer(src[k]) for k in ('root','cell','station','mesh')) or len({src[k] for k in ('root','cell','station','mesh')})!=4:return False
        if machine['status']!='source-observed' or src['root']!=machine['identity'] or src['root'] not in root_ids or any(src[k] in root_ids|{scene} for k in ('cell','station','mesh')) or src['cell']!=next((c['identity'] for c in machine['children'] if c['nodeIndex']==787),None):return False
        if src['station'] in known_ids or src['mesh'] in known_ids:return False
        if src['assetSha256']!=MACHINE08_SHA or not PRIOR['exact'](src['sourceIndices'],[787,776,783,769,235]) or not integer(src['representations']) or any(type(src[k]) is not bool for k in ('covered','held','articulated')):return False
        if not isinstance(src['visibleFlags'],list) or len(src['visibleFlags'])!=6 or any(type(v) is not bool for v in src['visibleFlags']):return False
        if not isinstance(src['layerMasks'],list) or len(src['layerMasks'])!=6 or any(type(v) is not int or not -(2**31)<=v<2**31 for v in src['layerMasks']):return False
        if src['materialHook'] not in (None,MACHINE08_HOOK) or (src['fragmentProbe'] is not None if src['materialHook'] is None else type(src['fragmentProbe']) is not bool):return False
    c=q['corridor'];b=q['bound'];refusal=q['refusal']
    if not isinstance(c,dict) or c.get('kind') not in ('unknown','nominal-plan-pre-anchor','current-anchor-nominal-segment'):return False
    native=next((r for r in roots if r.get('known') and r['known']['source']=='native-working-detail-08-02'),None)
    current=c['kind']=='current-anchor-nominal-segment'
    if c['kind']=='unknown':
        if set(c)!={'kind','reason'} or c['reason'] not in ('original-installed-plan-unavailable','working-detail-source-unavailable','current-native-anchor-unavailable','current-native-source-or-installed-row-changed','current-native-anchor-or-group-frame-unavailable','current-native-installed-frame-mismatch'):return False
    else:
        if not PRIOR['exact'](c.get('row'),MACHINE08_ROW) or c.get('currentAnchor') is not current or c.get('sourceSurfaceContact') is not False or not isinstance(c.get('points'),list) or len(c['points'])!=2 or not all(vec(p,3) for p in c['points']):return False
        if current:
            if set(c)!={'kind','row','points','anchor','group','installed','claim','sourceSha','anchorWorld','localCenter','currentAnchor','sourceSurfaceContact'} or not native or c['anchor']!=native['identity'] or c['group']!=native['known']['group'] or c['sourceSha']!=NATIVE08_SHA:return False
            if not all(integer(c[k]) for k in ('anchor','group','installed','claim')) or len({c[k] for k in ('anchor','group','installed','claim')})!=4 or any(c[k] in root_ids|{scene} for k in ('group','installed','claim')):return False
            if c['installed'] in known_ids or c['claim'] in known_ids or (src is not None and {c[k] for k in ('anchor','group','installed','claim')}&{src[k] for k in ('root','cell','station','mesh')}):return False
            m=c['anchorWorld'];center=c['localCenter']
            if not vec(m,16) or not vec(center,3) or not PRIOR['exact'](m[3:16:4],[0,0,0,1]):return False
            x,z,_,_,yaw,_,base=MACHINE08_ROW;cy,sy=math.cos(yaw),math.sin(yaw)
            if any(abs(m[i]-v)>1e-5 for i,v in zip((0,1,2,4,5,6,8,9,10),(cy,0,-sy,0,1,0,sy,0,cy))):return False
            bottom=[m[12+i]+sum(center[j]*m[4*j+i] for j in range(3)) for i in range(3)]
            if math.dist(bottom,[x,base,z])>=.0001:return False
        else:
            if set(c)!={'kind','row','points','currentAnchor','sourceSurfaceContact'} or native is not None:return False
            x,z,_,_,yaw,_,base=MACHINE08_ROW;cy,sy=math.cos(yaw),math.sin(yaw)
            m=[cy,0,-sy,0,0,1,0,0,sy,0,cy,0,x,base,z,1];center=[0,0,0]
        if not all(close(p,e) for p,e in zip(c['points'],machine08_points(m,center))) or not abs(math.dist(*c['points'])-.04)<1e-6:return False
    why=('current-original-overview-unavailable' if src is None else 'original-overview-covered' if src['covered'] else
      'multiple-or-high-overview-representations' if src['representations']!=1 else 'held-or-articulated-original-unavailable' if src['held'] or src['articulated'] else
      'original-overview-hidden-or-layer-excluded' if not all(src['visibleFlags']) or any(not (m&src['layerMasks'][5]) for m in masks) else
      'current-original-lamp-or-geometry-source-unavailable' if src['materialHook']!=MACHINE08_HOOK else 'current-nominal-corridor-unavailable' if c['kind']=='unknown' else None)
    if why is not None:return b is None and refusal==why
    if b is None:return refusal=='current-original-nominal-bound-unavailable'
    if refusal is not None or not isinstance(b,dict) or set(b)!={'positions','indexReferences','triangles','worldMatrix','worldBox','materialHook','fragmentProbe','far','nominalPlanSeparated'}:return False
    if not PRIOR['exact']([b[k] for k in ('positions','indexReferences','triangles')],[635,2622,874]) or b['materialHook']!=MACHINE08_HOOK or b['fragmentProbe'] is not src['fragmentProbe'] or not vec(b['worldMatrix'],16) or not vec(b['worldBox'],6):return False
    if not PRIOR['exact'](b['worldMatrix'][3:16:4],[0,0,0,1]) or not close(b['worldBox'],machine08_world_box(b['worldMatrix'])):return False
    separated=machine08_far(b['worldBox'],c['points'])
    return (b['far'] is separated and b['nominalPlanSeparated'] is None) if current else (b['far'] is None and b['nominalPlanSeparated'] is separated)


REST08_SHA='53f5935bcd0375f195e01e3055b94ba803167e96c543a1343056581cdcc9262b'
REST08_GZIP_SHA='6fc1d517fda1c9aecb3dfb2b0e8d010ecfe46c37af177ee8fe759b842c746bb7'
REST08_FINISH=[0,1,2,4,6,9,10]
REST08_STOCK=[3,5,7,8,11]
REST08_DEFAULT_POSE=[11.531148477618297,0,-10.683569639881405,-1.5135]
REST08_BATCH={0:(23,13488),1:(79,30780),2:(8,4512),3:(4,5508),4:(32,9408),6:(8,3483),9:(3,828)}
def matrix_mul(a,b):return [sum(a[4*k+r]*b[4*c+k] for k in range(4)) for c in range(4) for r in range(4)]
def xform_point(m,p):return [m[12+i]+sum(p[j]*m[4*j+i] for j in range(3)) for i in range(3)]
def bounds_points(points):return [min(p[i] for p in points) for i in range(3)]+[max(p[i] for p in points) for i in range(3)]
def box_corners(box):return [[x,y,z] for x in (box[0],box[3]) for y in (box[1],box[4]) for z in (box[2],box[5])]
from functools import lru_cache
@lru_cache(maxsize=1)
def rest08_expected():
    # Independent actual pinned asset decode, using only referenced vertices.
    import gzip, struct
    raw=(Path(__file__).resolve().parents[3]/'public/simulations/crystal-palace/working-models/08-01.glb.gz').read_bytes()
    assert len(raw)==232700 and hashlib.sha256(raw).hexdigest()==REST08_GZIP_SHA
    data=gzip.decompress(raw);assert len(data)==1400244 and hashlib.sha256(data).hexdigest()==REST08_SHA
    n=struct.unpack_from('<I',data,12)[0];j=json.loads(data[20:20+n]);blob=memoryview(data)[28+n:]
    def accessor(i,fmt,components):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];size=struct.calcsize(fmt)*components
        start=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',size)
        assert stride>=size and a.get('normalized',False) is False and not a.get('sparse')
        return [struct.unpack_from('<'+fmt*components,blob,start+k*stride) for k in range(a['count'])]
    rows=[];by_mat={}
    for i,node in enumerate(j['nodes']):
        primitive=j['meshes'][node['mesh']]['primitives'][0];mid=primitive['material'];m=node['matrix']
        assert j['accessors'][primitive['attributes']['POSITION']]['componentType']==5126
        pos=accessor(primitive['attributes']['POSITION'],'f',3);ix=primitive['indices'];comp=j['accessors'][ix]['componentType'];idx=accessor(ix,{5123:'H',5125:'I'}[comp],1)
        pts=[pos[k[0]] for k in idx];visible=mid not in REST08_BATCH
        rows.append((i,mid,len(idx),visible,bounds_points(pts) if visible else None,m if visible else None))
        if not visible:
            # The genuine merge produces float32 positions after source
            # transforms; independently reproduce rounding of each coordinate.
            by_mat.setdefault(mid,[]).extend(tuple(struct.unpack('<f',struct.pack('<f',v))[0] for v in xform_point(m,p)) for p in pts)
    assert len(rows)==164 and sum(r[2] for r in rows)==72351
    for mid,pts in by_mat.items():
        assert len(pts)==REST08_BATCH[mid][1]
        rows.append((None,mid,len(pts),True,bounds_points(pts),[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]))
    assert len(rows)==171
    return rows
@lru_cache(maxsize=1)
def rest08_authored_placement():
    import gzip,struct
    root=Path(__file__).resolve().parents[3]
    original=(root/'public/models/crystal-palace-vr/machines-grab.glb').read_bytes()
    assert hashlib.sha256(original).hexdigest()==MACHINE08_SHA
    n=struct.unpack_from('<I',original,12)[0];j=json.loads(original[20:20+n]);cell=j['nodes'][787];station=j['nodes'][776]
    assert 776 in cell['children'] and station['extras']['equipmentId']=='08-01'
    ident=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
    assert all(not any(k in node for k in ('translation','rotation','scale')) and PRIOR['exact'](node.get('matrix',ident),ident) for node in (cell,station))
    e=station['extras'];basis=e['equipmentBasis'];bounds=e['equipmentLocalBounds']
    raw=(root/'public/simulations/crystal-palace/working-models/08-01.glb.gz').read_bytes()
    assert hashlib.sha256(raw).hexdigest()==REST08_GZIP_SHA
    decoded=gzip.decompress(raw);assert hashlib.sha256(decoded).hexdigest()==REST08_SHA
    n=struct.unpack_from('<I',decoded,12)[0];model=json.loads(decoded[20:20+n]);b=model['scenes'][0]['extras']['equipmentBounds']
    group=ident.copy();group[12]=(bounds[0]+bounds[3]-b[0]-b[3])/2;group[13]=bounds[1]-b[1];group[14]=(bounds[2]+bounds[5]-b[2]-b[5])/2
    x,y,z,yaw=REST08_DEFAULT_POSE;cy,sy=math.cos(yaw),math.sin(yaw);delta=[cy,0,-sy,0,0,1,0,0,sy,0,cy,0,x,y,z,1]
    return basis,bounds,ident,delta,group
def rigid_affine(m):
    if not vec(m,16) or not PRIOR['exact'](m[3:16:4],[0,0,0,1]):return False
    columns=[m[i:i+3] for i in (0,4,8)]
    dot=lambda a,b:sum(x*y for x,y in zip(a,b))
    if any(abs(dot(a,b)-(i==j))>1e-6 for i,a in enumerate(columns) for j,b in enumerate(columns)):return False
    a,b,c=columns;det=a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0])
    return abs(det-1)<1e-6
def replacement_sample_ok(v,obs,roster,scene):
    if not isinstance(v,dict) or set(v)!={'bound','reason'}:return False
    src=obs['source'];c=obs['corridor'];b=v['bound'];masks=obs['cameraMasks']
    if not src or not src['covered']:return b is None and v['reason']=='original-not-currently-covered'
    if c.get('currentAnchor') is not True:return b is None and v['reason']=='current-native-corridor-unavailable'
    if b is None:return v['reason'] in ('current-authenticated-resting-replacement-unavailable','replacement-eye-layer-excluded','replacement-registered-placement-moved')
    if src.get('held') is not False or src.get('articulated') is not False or type(src.get('representations')) is not int or src['representations']!=1 or not PRIOR['exact'](src.get('visibleFlags'),[True]*6) or not PRIOR['exact'](src.get('layerMasks'),[1,1,1,1,1,0]):return False
    keys={'kind','sourceSha','originalNodes','batches','visibleMeshes','hiddenOriginals','indexReferences','batchIndexReferences','maxBatchReferenceResidualM','finishMaterialIds','stockMaterialIds','nominalWorldBox','lampChainVerified','actualUploadVerified','renderedVisibilityVerified','completeScene','inputAuthority','operationQualified','anchor','group','station','anchorMask','groupMask','anchorWorld','groupWorld','groupLocal','registeredPlacement','rows','far'}
    if v['reason'] is not None or not isinstance(b,dict) or set(b)!=keys or b['kind']!='08-01-resting-source-known-lamp-chain' or b['sourceSha']!=REST08_SHA or b['lampChainVerified'] is not True or any(b[k] is not False for k in MACHINE08_LIMITS):return False
    if not PRIOR['exact']([b[k] for k in ('originalNodes','batches','visibleMeshes','hiddenOriginals','indexReferences','batchIndexReferences')],[164,7,14,157,72351,68007]) or not numeric(b['maxBatchReferenceResidualM']) or not 0<=b['maxBatchReferenceResidualM']<=1e-7 or not PRIOR['exact'](b['finishMaterialIds'],REST08_FINISH) or not PRIOR['exact'](b['stockMaterialIds'],REST08_STOCK):return False
    if not all(integer(b[k]) for k in ('anchor','group','station')) or len({b[k] for k in ('anchor','group','station')})!=3 or b['station']!=src['station']:return False
    roots=roster['roots'];owner_ids={o['owner'] for o in roster.get('owners',[]) if o['owner'] is not None}
    existing={scene,*owner_ids,*[r['identity'] for r in roots],src['root'],src['cell'],src['station'],src['mesh'],c['anchor'],c['group'],c['installed'],c['claim']}
    for g in roster['gltfSources']:existing.update(x['identity'] for x in g.get('children') or [])
    for r in roots:
        k=r.get('known') or {};w=k.get('workbench')
        if k.get('group') is not None:existing.add(k['group'])
        if w:existing.update(w[x] for x in ('layer','card','strip'));existing.update(i[x] for i in w['items'] for x in ('object','mesh','parent'))
    direct=next((r for r in roots if r['identity']==b['anchor']),None)
    if not direct or direct['known'] is not None or direct['visible'] is not True or b['anchor'] in {src['root'],src['cell'],src['station'],src['mesh'],c['anchor'],c['group'],c['installed'],c['claim'],scene}|owner_ids or b['group'] in existing:return False
    if not PRIOR['exact']([b['anchorMask'],b['groupMask']],[1,1]) or any(not m&1 for m in masks):return False
    placement=b['registeredPlacement'];basis,bounds,original,delta,group=rest08_authored_placement()
    if not isinstance(placement,dict) or set(placement)!={'basis','localBounds','originalStationWorld','currentStationWorld','registeredDelta','homeDelta'}:return False
    if not close(placement['basis'],basis,0) or not close(placement['localBounds'],bounds,0) or not close(placement['originalStationWorld'],original):return False
    if not all(rigid_affine(placement[k]) for k in ('originalStationWorld','currentStationWorld','registeredDelta','homeDelta')) or not close(placement['registeredDelta'],delta,1e-9) or not close(placement['homeDelta'],delta,1e-9) or not close(placement['currentStationWorld'],matrix_mul(delta,original),1e-9):return False
    if not all(rigid_affine(b[k]) for k in ('anchorWorld','groupWorld','groupLocal')) or not close(b['groupLocal'],group,1e-8) or not close(b['anchorWorld'],matrix_mul(placement['currentStationWorld'],basis),1e-8) or not close(b['groupWorld'],matrix_mul(b['anchorWorld'],group),1e-8):return False
    rows=b['rows'];expected=rest08_expected()
    if not isinstance(rows,list) or len(rows)!=171:return False
    used=existing|{b['group']};materials={};boxes=[]
    for r,(index,mid,refs,visible,local,localmat) in zip(rows,expected):
        if not isinstance(r,dict) or set(r)!={'object','geometry','material','sourceIndex','materialId','visible','mask','indexReferences','localBox','worldMatrix'} or not PRIOR['exact']([r['sourceIndex'],r['materialId'],r['indexReferences'],r['visible'],r['mask']],[index,mid,refs,visible,1]):return False
        o,g,m=(r[k] for k in ('object','geometry','material'))
        if not all(integer(x) for x in (o,g,m)) or o==g or o in used or g in used or o in materials.values() or g in materials.values() or m in used or m in (o,g):return False
        used.update((o,g))
        if mid in materials and materials[mid]!=m or mid not in materials and m in materials.values():return False
        materials[mid]=m
        if not visible:
            if r['localBox'] is not None or r['worldMatrix'] is not None:return False
            continue
        if not vec(r['localBox'],6) or not close(r['localBox'],local) or not vec(r['worldMatrix'],16) or not close(r['worldMatrix'],matrix_mul(b['groupWorld'],localmat)):return False
        boxes.extend(xform_point(r['worldMatrix'],p) for p in box_corners(r['localBox']))
    if len(materials)!=12 or not vec(b['nominalWorldBox'],6):return False
    box=bounds_points(boxes);padded=[v+(-1e-7 if i<3 else 1e-7) for i,v in enumerate(box)]
    return close(b['nominalWorldBox'],padded) and b['far'] is machine08_far(b['nominalWorldBox'],c['points'])

def machine08_frames_evidence(q,replacement=False):
    if not isinstance(q,dict) or not isinstance(q.get('qa'),dict):return None
    qa=q['qa'];frames=qa.get('machineFrames');rows=qa.get('rows');rosters=qa.get('rosterFrames');ids=qa.get('identities',{})
    if not all(isinstance(v,list) for v in (frames,rows,rosters)) or not frames or len(frames)!=len(rows) or len(frames)!=len(rosters) or len(frames)>4:return None
    if not roster_frames_evidence(q,True):return None
    summary=[]
    for f,row,r in zip(frames,rows,rosters):
        if not isinstance(f,dict) or set(f)!={'phase','time','invocationSerial','renderer','scene','canvas','context','diagnostic','error'} or f['error'] is not None:return None
        if not all(f[k]==r[k]==row[k] for k in ('phase','time','renderer','scene','canvas','context')) or not all(integer(f[k]) and f[k]==ids.get(k) for k in ('renderer','scene','canvas','context')):return None
        d=f['diagnostic'];c=row['contract']
        if not isinstance(d,dict) or set(d)!=({'scope',*MACHINE08_LIMITS,'frameContractCompleted','epoch','renderFrame','diagnosticCaptured','nominalOverviewBoundVerified','far','stages','reason'}|({'replacementDiagnosticCaptured','nominalRestingReplacementBoundVerified','replacementFar'} if replacement else set())) or d['scope']!=MACHINE08_SCOPE or any(d[k] is not False for k in MACHINE08_LIMITS):return None
        if d['frameContractCompleted'] is not True or c.get('ok') is not True or not integer(d['epoch']) or d['epoch']!=c['epoch'] or d['epoch']!=f['invocationSerial'] or d['epoch']!=r['invocationSerial'] or not integer(d['renderFrame']) or d['renderFrame']!=c['renderFrame']:return None
        obs=d['stages'];rr=r['diagnostic']['stages']
        if not isinstance(obs,list) or len(obs)!=3 or any(not isinstance(s,dict) or set(s)!={'stage','observation'} or s['stage']!=k or not machine08_sample_ok({k:v for k,v in s['observation'].items() if not replacement or k!='replacement'},rr[i]['observation'],c['views'],f['scene']) or replacement and not replacement_sample_ok(s['observation'].get('replacement'),s['observation'],rr[i]['observation'],f['scene']) for i,(s,k) in enumerate(zip(obs,('before','after','return')))):return None
        first=obs[0]['observation']
        if not all(PRIOR['exact'](s['observation'],first) for s in obs) or d['diagnosticCaptured'] is not True:return None
        bound=first['bound'];current=first['corridor']['kind']=='current-anchor-nominal-segment';verified=current and bound is not None and first['refusal'] is None
        if d['nominalOverviewBoundVerified'] is not verified or d['far'] is not (bound['far'] if verified else None):return None
        if d['reason']!=(first['refusal'] or ('current-original-nominal-bound' if current else 'pre-anchor-plan-diagnostic-only')):return None
        if replacement:
            rv=first['replacement'];positive=current and rv['bound'] is not None and rv['reason'] is None
            if d['replacementDiagnosticCaptured'] is not True or d['nominalRestingReplacementBoundVerified'] is not positive or d['replacementFar'] is not (rv['bound']['far'] if positive else None):return None
        summary.append({'phase':f['phase'],'epoch':d['epoch'],'renderFrame':d['renderFrame'],'sourceIdentityObserved':first['source'] is not None,
          'currentAnchorObserved':current,'nominalOverviewBoundVerified':verified,'far':d['far'],'reason':d['reason'],**({'replacementDiagnosticCaptured':True,'nominalRestingReplacementBoundVerified':positive,'replacementFar':d['replacementFar'],'replacementReason':rv['reason']} if replacement else {})})
    return {'scope':MACHINE08_SCOPE,'diagnosticCaptured':True,'frames':summary,**{k:False for k in MACHINE08_LIMITS},
      'anyCurrentAnchorObserved':any(s['currentAnchorObserved'] for s in summary),'anyNominalOverviewBoundVerified':any(s['nominalOverviewBoundVerified'] for s in summary),**({'replacementDiagnosticCaptured':True,'anyNominalRestingReplacementBoundVerified':any(s['nominalRestingReplacementBoundVerified'] for s in summary)} if replacement else {})}

def machine08_diagnostic_pure():
    from copy import deepcopy
    x,z,_,_,yaw,_,base=MACHINE08_ROW;cy,sy=math.cos(yaw),math.sin(yaw);m=[cy,0,-sy,0,0,1,0,0,sy,0,cy,0,x,base,z,1]
    source={'root':13,'cell':17,'station':18,'mesh':19,'assetSha256':MACHINE08_SHA,'sourceIndices':[787,776,783,769,235],
      'covered':False,'representations':1,'held':False,'articulated':False,'visibleFlags':[True]*6,'layerMasks':[1]*6,'materialHook':MACHINE08_HOOK,'fragmentProbe':True}
    roster={'roots':[{'identity':13,'known':{'source':'machines-gltf-source'}},{'identity':21,'known':{'source':'native-working-detail-08-02','group':22}}],
      'gltfSources':[{}, {'status':'source-observed','identity':13,'children':[{'identity':17,'nodeIndex':787},{'identity':25,'nodeIndex':741}]}],
      'owners':[{'owner':26}]}
    corridor={'kind':'current-anchor-nominal-segment','row':MACHINE08_ROW,'points':machine08_points(m,[0,0,0]),'anchor':21,'group':22,'installed':23,'claim':24,'sourceSha':NATIVE08_SHA,'anchorWorld':m,'localCenter':[0,0,0],'currentAnchor':True,'sourceSurfaceContact':False}
    world=[.000275926781,0,0,0,0,.000275926781,0,0,0,0,.000275926781,0,10,0,1,1]
    box=machine08_world_box(world);separated=machine08_far(box,corridor['points'])
    bound={'positions':635,'indexReferences':2622,'triangles':874,'worldMatrix':world,'worldBox':box,'materialHook':MACHINE08_HOOK,'fragmentProbe':True,'far':separated,'nominalPlanSeparated':None}
    obs={'available':True,'source':source,'corridor':corridor,'cameraMasks':[1],'bound':bound,'refusal':None}
    check=lambda v:machine08_sample_ok(v,roster,[{'layers':1}],2)
    assert check(obs)
    for key,value in [('far',not separated),('positions',True),('indexReferences',2621),('worldBox',[0]*6)]:
        bad=deepcopy(obs);bad['bound'][key]=value;assert not check(bad),key
    for key,value in [('mesh',13),('cell',99),('covered',True),('sourceIndices',[0]*5),('materialHook',None),('layerMasks',[0]*6)]:
        bad=deepcopy(obs);bad['source'][key]=value;assert not check(bad),key
    for key,value in [('anchor',99),('sourceSurfaceContact',True),('currentAnchor',False),('points',[[0,0,0],[0,0,0]])]:
        bad=deepcopy(obs);bad['corridor'][key]=value;assert not check(bad),key
    # Every stage can be identically forged; source vs native claim and
    # unrelated ordered direct GLTF child aliases must still fail.
    for role,value in [('mesh',corridor['claim']),('station',25),('mesh',26),('station',corridor['installed']),('mesh',corridor['group'])]:
        bad=deepcopy(obs);bad['source'][role]=value;assert not check(bad),(role,value)
    for role,value in [('claim',source['cell']),('installed',25),('claim',26)]:
        bad=deepcopy(obs);bad['corridor'][role]=value;assert not check(bad),(role,value)
    covered=deepcopy(obs);covered['source']['covered']=True;covered['source']['layerMasks'][5]=0;covered['bound']=None;covered['refusal']='original-overview-covered';assert check(covered)
    unknown=deepcopy(obs);unknown['source']=None;unknown['bound']=None;unknown['refusal']='current-original-overview-unavailable';assert check(unknown)
    pre=deepcopy(obs);pre['corridor']={k:v for k,v in corridor.items() if k in ('kind','row','points','currentAnchor','sourceSurfaceContact')};pre['corridor'].update(kind='nominal-plan-pre-anchor',currentAnchor=False)
    pre['bound'].update(far=None,nominalPlanSeparated=separated)
    pre_roster=deepcopy(roster);pre_roster['roots'].pop()
    assert machine08_sample_ok(pre,pre_roster,[{'layers':1}],2) and not check(pre)
    # Cross-check every actual frame association predicate using the old
    # synthetic exact GLTF roster shape, rather than testing only a sample.
    full=roster_diagnostic_pure();qa=full['qa'];row=qa['rows'][0];rf=qa['rosterFrames'][0];row.update(qa['identities']);row['contract']['views']=[{'layers':1}]
    rp=rf['diagnostic']['stages'][0]['observation'];pre['source'].update(root=rp['gltfSources'][1]['identity'],cell=next(c['identity'] for c in rp['gltfSources'][1]['children'] if c['nodeIndex']==787),station=80,mesh=81)
    diag={'scope':MACHINE08_SCOPE,**{k:False for k in MACHINE08_LIMITS},'frameContractCompleted':True,'epoch':1,'renderFrame':3,
      'diagnosticCaptured':True,'nominalOverviewBoundVerified':False,'far':None,'stages':[{'stage':k,'observation':deepcopy(pre)} for k in ('before','after','return')],'reason':'pre-anchor-plan-diagnostic-only'}
    qa['machineFrames']=[dict(phase='desktop',time=2.,invocationSerial=1,**qa['identities'],diagnostic=diag,error=None)]
    assert machine08_frames_evidence(full)['diagnosticCaptured']
    extension=deepcopy(full);ed=extension['qa']['machineFrames'][0]['diagnostic']
    ed.update(replacementDiagnosticCaptured=True,nominalRestingReplacementBoundVerified=False,replacementFar=None)
    for sample in ed['stages']:sample['observation']['replacement']={'bound':None,'reason':'original-not-currently-covered'}
    assert machine08_frames_evidence(extension,True)['replacementDiagnosticCaptured'] is True
    assert machine08_frames_evidence(extension,True)['anyNominalRestingReplacementBoundVerified'] is False
    for key,value in [('replacementDiagnosticCaptured',False),('nominalRestingReplacementBoundVerified',True),('replacementFar',True)]:
        malformed=deepcopy(extension);malformed['qa']['machineFrames'][0]['diagnostic'][key]=value;assert machine08_frames_evidence(malformed,True) is None
    malformed=deepcopy(extension);malformed['qa']['machineFrames'][0]['diagnostic']['stages'][1]['observation']['replacement']['reason']='current-authenticated-resting-replacement-unavailable'
    assert machine08_frames_evidence(malformed,True) is None

    for key,value in [('diagnosticCaptured',False),('nominalOverviewBoundVerified',True),('far',True),('epoch',2),('operationQualified',True)]:
        bad=deepcopy(full);bad['qa']['machineFrames'][0]['diagnostic'][key]=value;assert machine08_frames_evidence(bad) is None,key
    bad=deepcopy(full);bad['qa']['machineFrames'][0]['diagnostic']['stages'][1]['observation']['source']['layerMasks'][5]=2;assert machine08_frames_evidence(bad) is None
    bad=deepcopy(full);other_child=next(c['identity'] for c in rp['gltfSources'][1]['children'] if c['nodeIndex']==741)
    for stage in bad['qa']['machineFrames'][0]['diagnostic']['stages']:stage['observation']['source']['station']=other_child
    assert machine08_frames_evidence(bad) is None

    print('Pure original 08-01 nominal source shape/corridor/covered/unknown predicates passed (no actual browser).')

def run(a):
    from playwright.sync_api import sync_playwright
    origin=a.base.rstrip('/');assert PRIOR['safe_origin'](origin)
    out=Path(a.artifacts);out.mkdir(parents=True,exist_ok=True)
    result={'verified':False,'mode':a.mode,'scope':'Actual healthy normal callback evidence only; no deliberate loss/reload, source pixel visibility, workpiece input or Quest.',
            'requests':[],'responses':[],'errors':[],'warnings':[],'fixture':[]}
    def save():(out/'result.json').write_text(json.dumps(result,indent=2))
    save();chrome=os.environ.get('CHROME_BIN') or shutil.which('google-chrome') or shutil.which('chromium');assert chrome and os.environ.get('BTS_HEADFUL')=='1'
    xr=a.mode=='xr';profile='fast' if xr else 'balanced'
    query='route=bond&stop=4&graphics=fast&wedgePlacement=installed&wedgeQA=1&wedgeXRQA=1&submittedFrameQA=1&submittedFrameIwerQA=1' if xr else 'submittedFrameQA=1'
    if a.table_diagnostic:query+='&submittedFrameTableQA=1'
    if a.root_roster_diagnostic:query+='&submittedFrameRootRosterQA=1'
    if a.gltf_roster_diagnostic:query+='&submittedFrameGltfRosterQA=1'
    if a.machine08_diagnostic:query+='&submittedFrameMachine08QA=1'
    if a.replacement08_diagnostic:query+='&submittedFrameMachine08ReplacementQA=1'
    url=origin+'/simulations/crystal-palace/?'+query;world=origin+'/api/palace/world'
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=chrome,headless=False,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        c=b.new_context(viewport={'width':1100,'height':800},device_scale_factor=1,service_workers='block')
        def route(r):
            req=r.request;headers=req.all_headers();u=req.url
            result['requests'].append({'url':u,'method':req.method,'cookie':bool(headers.get('cookie')),'authorization':bool(headers.get('authorization'))})
            if u==world:
                status,body=PRIOR['guest_response'](req.method,u,world,headers);result['fixture'].append({'url':u,'method':req.method,'status':status})
                r.fulfill(status=status,headers={'Content-Type':'application/json','Cache-Control':'no-store'},body=json.dumps(body));return
            if u.startswith(origin+'/') and req.method=='GET' and not urlsplit(u).path.startswith('/api/') and not headers.get('cookie') and not headers.get('authorization'):
                r.continue_();return
            result['errors'].append({'unexpectedRequest':u});r.abort('blockedbyclient')
        c.route('**/*',route)
        c.on('response',lambda r:result['responses'].append({'url':r.url,'status':r.status}))
        c.on('requestfailed',lambda r:result['errors'].append({'failure':r.failure,'url':r.url}))
        c.on('weberror',lambda e:result['errors'].append(str(e.error)))
        c.on('console',lambda m:result['errors'].append(m.text) if m.type=='error' else result['warnings'].append(m.text) if m.type=='warning' else None)
        if xr:
            code=Path(os.environ['IWER_BUNDLE']).read_text()+"""
;globalThis.questEmu=new IWER.XRDevice(IWER.metaQuest3,{stereoEnabled:true});questEmu.installRuntime({forceInstall:true});
"""+OBS+";qaObserveSubmittedXR();"
        else:code=OBS
        c.add_init_script(code);page=c.new_page();page.set_default_timeout(180000)
        def read():return page.evaluate(READ)
        def clean(q):
            assert not result['errors'] and not result['warnings'] and not q['observerErrors'] and not q['losses'],q
            assert not q['qa'] or not q['qa']['failures'],q
        def wait(label,pred,seconds=300):
            deadline=time.monotonic()+seconds;last=None
            while time.monotonic()<=deadline:
                last=read();clean(last)
                if time.monotonic()<=deadline and pred(last):
                    result[label]=last;save();return last
                page.wait_for_timeout(200)
            result[label+'-timeout']=last;save();raise AssertionError('Actual bounded '+label+' unavailable')
        try:
            page.goto(url,wait_until='domcontentloaded',timeout=300000)
            if xr:
                q=wait('neutral-installed-fast-desktop',lambda s: matched(s,'desktop','fast') and neutral_audit(s['audit']))
                assert q['raw'] is None and 'INSTALLED owner 4523D / custom:25' in (q['routeTitle'] or '')
                page.locator('.palace-vr-enter').click(timeout=180000)
                q=wait('actual-healthy-stereo-callbacks',lambda s:matched(s,'xr','fast'))
            else:
                q=wait('actual-normal-balanced-callbacks',lambda s:matched(s,'desktop','balanced'))
                assert q['url']==url and q['routeTitle'] is None and q['audit'] is None
            # One real viewport screenshot, no forced frame or locator retry.
            # Independent actual hit-test pixels are inside existing canvas.
            before=read();clean(before);assert matched(before,'xr' if xr else 'desktop',profile)
            assert len(before['points'])>=30
            image=page.screenshot(path=str(out/'actual-healthy-viewport.png'),full_page=False,animations='allow',scale='css',timeout=60000)
            result['screenshotSHA256']=hashlib.sha256(image).hexdigest()
            after=read();clean(after);assert matched(after,'xr' if xr else 'desktop',profile)
            assert PRIOR['exact'](before['viewport'],after['viewport']) and PRIOR['exact'](before['rect'],after['rect']) and PRIOR['exact'](before['buffer'],after['buffer'])
            points=[p for p in before['points'] if p in after['points']];assert len(points)>=30
            metrics=PRIOR['capture_pixels'](image,before['viewport'],points);assert PRIOR['nonblank'](metrics),metrics
            result['screenshot']={'scope':'Actual same current healthy stage viewport; not exact recorded frame pixel claim','metrics':metrics,'before':before,'after':after};save()
            assert result['fixture']==[{'url':world,'method':'GET','status':200}],result['fixture']
            assert all(r['status']<400 for r in result['responses']) and not result['errors'] and not result['warnings']
        except BaseException:
            result['failure']=traceback.format_exc()
            try:result['lastState']=read()
            except Exception as e:result['diagnosticError']=str(e)
            save();raise
        finally:
            # Context-wide observers remain active through real cleanup.
            # A cleanup exception or late failed request cannot leave a
            # pre-emptively verified partial artifact.
            cleanup=[]
            for label,close_fn in [('context',c.close),('browser',b.close)]:
                try:close_fn()
                except BaseException:
                    cleanup.append({'stage':label,'traceback':traceback.format_exc()})
            result['cleanup']={'completed':not cleanup,'errors':cleanup}
            save()
        try:
            assert result['cleanup']['completed'] is True and not result['cleanup']['errors']
            assert all(r['status']<400 for r in result['responses']) and not result['errors'] and not result['warnings']
            if a.root_roster_diagnostic:
                result['frameCallbackVerified']=True
                final_roster=roster_frames_evidence(after,a.gltf_roster_diagnostic);prior_roster=roster_frames_evidence(before,a.gltf_roster_diagnostic)
                initial_state=result['actual-healthy-stereo-callbacks' if xr else 'actual-normal-balanced-callbacks']
                prefix_state=result['neutral-installed-fast-desktop'] if xr else initial_state
                roster_history=final_roster is not None and prior_roster is not None and roster_frames_evidence(initial_state,a.gltf_roster_diagnostic) is not None and roster_frames_evidence(prefix_state,a.gltf_roster_diagnostic) is not None and PRIOR['exact'](before['qa']['rosterFrames'],after['qa']['rosterFrames']) and PRIOR['exact'](initial_state['qa']['rosterFrames'],after['qa']['rosterFrames']) and PRIOR['exact'](prefix_state['qa']['rosterFrames'],after['qa']['rosterFrames'][:len(prefix_state['qa']['rosterFrames'])])
                result['rootRosterDiagnostic']=final_roster if roster_history else {'scope':ROSTER_SCOPE,'captured':False,'reason':'strict current source roster samples unavailable or changed history',**{k:False for k in ROSTER_LIMITS}}
                save()
            if a.table_diagnostic:
                # Original complete healthy callback evidence is separate
                # from whether the additional table diagnostic was captured.
                result['frameCallbackVerified']=True
                final=table_frames_evidence(after);prior=table_frames_evidence(before)
                initial_state=result['actual-healthy-stereo-callbacks' if xr else 'actual-normal-balanced-callbacks'];initial=table_frames_evidence(initial_state)
                prefix=table_frames_evidence(result['neutral-installed-fast-desktop']) if xr else initial
                exact_history=final is not None and prior is not None and initial is not None and prefix is not None and PRIOR['exact'](before['qa']['tableFrames'],after['qa']['tableFrames']) and PRIOR['exact'](initial_state['qa']['tableFrames'],after['qa']['tableFrames']) and (not xr or PRIOR['exact'](result['neutral-installed-fast-desktop']['qa']['tableFrames'],after['qa']['tableFrames'][:len(result['neutral-installed-fast-desktop']['qa']['tableFrames'])]))
                result['tableDiagnostic']=final if exact_history else {'scope':TABLE_SCOPE,'captured':False,'tableFrameVerified':False,'actualUploadVerified':False,'renderedVisibilityVerified':False,'inputAuthority':False,'operationQualified':False,'reason':'strict actual table CPU samples unavailable or changed history'}
                save();assert exact_history,'Actual table CPU diagnostic incomplete; original callback gate independently passed'
            if a.root_roster_diagnostic:assert roster_history,'Actual direct source roster diagnostic incomplete; original callback and table gates separate'
            if a.gltf_roster_diagnostic:assert final_roster['machineSourceExtensionVerified'] is True,'Complete partial diagnostics retained; actual machine GLTF extension not verified'
            if a.machine08_diagnostic:
                end=machine08_frames_evidence(after,a.replacement08_diagnostic);prior=machine08_frames_evidence(before,a.replacement08_diagnostic)
                prefix_state=result['neutral-installed-fast-desktop'];initial_state=result['actual-healthy-stereo-callbacks']
                machine_history=end is not None and prior is not None and machine08_frames_evidence(initial_state,a.replacement08_diagnostic) is not None and machine08_frames_evidence(prefix_state,a.replacement08_diagnostic) is not None and PRIOR['exact'](before['qa']['machineFrames'],after['qa']['machineFrames']) and PRIOR['exact'](initial_state['qa']['machineFrames'],after['qa']['machineFrames']) and PRIOR['exact'](prefix_state['qa']['machineFrames'],after['qa']['machineFrames'][:len(prefix_state['qa']['machineFrames'])])
                result['machine08Diagnostic']=end if machine_history else {'scope':MACHINE08_SCOPE,'diagnosticCaptured':False,'reason':'strict actual nominal source samples unavailable or changed history',**{k:False for k in MACHINE08_LIMITS}}
                save();assert machine_history,'Actual nominal original 08-01 diagnostic incomplete; original source/normal callback gates separate'
                if a.replacement08_diagnostic:
                    result['replacement08Diagnostic']={k:v for k,v in end.items() if k in ('replacementDiagnosticCaptured','anyNominalRestingReplacementBoundVerified','frames')}
                    save()
            result['verified']=True;save()
        except BaseException:
            result['verified']=False;result['failure']=traceback.format_exc();save();raise
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--mode',choices=('desktop','xr'),default='desktop');p.add_argument('--base',default='http://127.0.0.1:4321')
    p.add_argument('--artifacts');p.add_argument('--pure',action='store_true');p.add_argument('--table-diagnostic',action='store_true');p.add_argument('--root-roster-diagnostic',action='store_true');p.add_argument('--gltf-roster-diagnostic',action='store_true');p.add_argument('--machine08-diagnostic',action='store_true');p.add_argument('--replacement08-diagnostic',action='store_true');a=p.parse_args()
    if a.replacement08_diagnostic and not a.machine08_diagnostic:p.error('--replacement08-diagnostic requires --machine08-diagnostic')
    if a.machine08_diagnostic and (not a.gltf_roster_diagnostic or a.mode!='xr'):p.error('--machine08-diagnostic requires all prior diagnostics and --mode xr')
    if a.gltf_roster_diagnostic and not a.root_roster_diagnostic:p.error('--gltf-roster-diagnostic requires --root-roster-diagnostic')
    if a.root_roster_diagnostic and not a.table_diagnostic:p.error('--root-roster-diagnostic requires --table-diagnostic')
    if a.pure:
        pure()
        if a.table_diagnostic:table_diagnostic_pure()
        if a.root_roster_diagnostic:roster_diagnostic_pure()
        if a.machine08_diagnostic:machine08_diagnostic_pure()
    else:assert a.artifacts;run(a)
