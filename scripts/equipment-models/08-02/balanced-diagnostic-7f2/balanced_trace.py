"""Bounded passive Balanced QA trace; never an application or render API."""
import json
import time
from collections import deque
from pathlib import Path

# Independent passive listener. No preventDefault, input dispatch, RAF, timer,
# WebGL API hook, extra renderer/context, allocation or render call.
GL_EVENTS = """(()=>{
 const events=[];let total=0;
 Object.defineProperty(window,'__btsBalancedPassiveEvents',{value:()=>({total,events:events.slice()}),configurable:true});
 for(const type of ['webglcontextlost','webglcontextrestored'])window.addEventListener(type,e=>{
  const row={type,at:performance.now(),eventTimestamp:e.timeStamp,trusted:e.isTrusted,
   canvas:e.target?.matches?.('.palace-stage > canvas')===true,targetTag:e.target?.tagName??null,
   statusMessage:e.statusMessage??null,visibility:document.visibilityState};
  total++;if(events.length<16)events.push(row);
 },{capture:true,passive:true});
})()"""

# This expression executes INSIDE the exact existing SAMPLE function's
# evaluation, using its already resolved actual canvas and gl. It neither
# calls getContext nor changes GL state, and does not consume getError.
# Never enable extensions or create another context to report telemetry.
PASSIVE = """(()=>{
 try{
  const t=performance.now(),p=performance.getEntriesByType('resource');
  const describe=x=>({name:x.name,initiator:x.initiatorType,start:x.startTime,duration:x.duration,
    responseStart:x.responseStart,responseEnd:x.responseEnd,transfer:x.transferSize,
    encoded:x.encodedBodySize,decoded:x.decodedBodySize,responseStatus:x.responseStatus??null});
  const names=['palace-detail.glb','machines-grab.glb','forest-detail.glb','hall-reflections.hdr'];
  const assets=Object.fromEntries(names.map(n=>{
   const match=p.filter(x=>{try{return new URL(x.name).pathname.endsWith('/'+n);}catch{return false;}});
   return [n,match.length?describe(match.at(-1)):null];
  }));
  let descriptor=null;
  if(gl&&!gl.isContextLost()){
   // At most one read-only descriptor per actual context. No gl extension,
   // shader query, getError, renderer or new WebGL context.
   if(window.__btsBalancedPassiveGL?.context===gl)descriptor=window.__btsBalancedPassiveGL.descriptor;
   else{
    try{descriptor={version:gl.getParameter(gl.VERSION),shadingLanguage:gl.getParameter(gl.SHADING_LANGUAGE_VERSION),
      renderer:gl.getParameter(gl.RENDERER),vendor:gl.getParameter(gl.VENDOR),
      maxTextureSize:gl.getParameter(gl.MAX_TEXTURE_SIZE),
      maxRenderbufferSize:gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),
      attributes:gl.getContextAttributes()};}
    catch(e){descriptor={error:String(e)};}
    window.__btsBalancedPassiveGL={context:gl,descriptor};
   }
  }else if(gl&&window.__btsBalancedPassiveGL?.context===gl)descriptor=window.__btsBalancedPassiveGL.descriptor;
  return {time:t,timeOrigin:performance.timeOrigin,visibility:document.visibilityState,
   canvas:c?{width:c.width,height:c.height,connected:c.isConnected,clientWidth:c.clientWidth,clientHeight:c.clientHeight,
      dpr:devicePixelRatio,buffer:gl?[gl.drawingBufferWidth,gl.drawingBufferHeight]:null}:null,
   resourceCount:p.length,requiredAssets:assets,recentResources:p.slice(-12).map(describe),
   knownGL:descriptor,glEvents:window.__btsBalancedPassiveEvents?.()??null};
 }catch(e){return {diagnosticError:String(e)};}
})()"""

def augment_sample(source):
    old='audit:root?.dataset.wedgeAudit?JSON.parse(root.dataset.wedgeAudit):null};}'
    new='audit:root?.dataset.wedgeAudit?JSON.parse(root.dataset.wedgeAudit):null,__balancedPassive:'+PASSIVE+'};}'
    if source.count(old)!=1 or new in source:raise ValueError('exact original SAMPLE seam required')
    projected=source.replace(old,new,1)
    if projected.count(new)!=1 or projected.replace(new,old,1)!=source:
        raise ValueError('SAMPLE projection inverse not exact')
    return projected

class ColdTrace:
    # Fixed memory/file caps. No independent poll, sleep, frame or screenshot.
    # Retain first/recent, changed readiness, actual loss and stage boundaries.
    MAX_EMITS=512
    MAX_BYTES=12*1024*1024
    MAX_ROW_BYTES=24000
    def __init__(self,out,mode):
        self.out=Path(out);self.mode=mode;self.begin=time.monotonic()
        self.stage_name='before-navigation';self.sequence=0;self.sample_count=0
        self.emits=0;self.bytes=0;self.dropped=0;self.last_key=None
        self.first=[];self.tail=deque(maxlen=24);self.last_healthy=None;self.last_unhealthy=None
        self.gl_first_loss=None;self.failures=deque(maxlen=12);self.browser_meta=None
        self.errors=deque(maxlen=16);self.seen_gl_events=0
    def _row(self,kind,details):
        self.sequence+=1
        return {'seq':self.sequence,'elapsedSeconds':time.monotonic()-self.begin,
                'stage':self.stage_name,'kind':kind,'details':details}
    def _write(self,row):
        try:
            encoded=(json.dumps(row,ensure_ascii=True,allow_nan=False,separators=(',',':'))+'\n').encode()
            if self.emits>=self.MAX_EMITS or self.bytes+len(encoded)>self.MAX_BYTES or len(encoded)>self.MAX_ROW_BYTES:
                self.dropped+=1;return
            with (self.out/'balanced-passive-timeline.jsonl').open('ab') as f:f.write(encoded)
            self.emits+=1;self.bytes+=len(encoded)
        except Exception as exc:self.errors.append('timeline write: '+str(exc)[:300])
    def event(self,kind,details):
        try:self._write(self._row(kind,details))
        except Exception as exc:self.errors.append('event: '+str(exc)[:300])
    def stage(self,name):
        try:self.stage_name=name;self.event('stage',{'name':name})
        except Exception as exc:self.errors.append('stage: '+str(exc)[:300])
    def capture_browser(self,browser):
        # Read-only actual CDP metadata before navigation. No network enable,
        # trace start, GPU command stream, renderer/state mutation, page eval.
        try:
            c=browser.new_browser_cdp_session()
            try:
                def get(name):
                    try:return c.send(name)
                    except Exception as exc:return {'error':str(exc)[:1200]}
                self.browser_meta={'browserVersion':browser.version,'version':get('Browser.getVersion'),
                  'system':get('SystemInfo.getInfo'),'command':get('Browser.getBrowserCommandLine')}
                # Preserve complete CDP dump separately; timeline only summary.
                (self.out/'balanced-passive-cdp.json').write_text(json.dumps(self.browser_meta,indent=2))
                self.event('browser-metadata',{'browserVersion':browser.version,'file':'balanced-passive-cdp.json'})
            finally:c.detach()
        except Exception as exc:self.errors.append('CDP: '+str(exc)[:500])
    def console(self,m):
        try:
            if m.type in ('error','warning'):
                self.event('browser-console',{'type':m.type,'message':m.text[:3500],
                  'messageLength':len(m.text),'location':m.location})
        except Exception as exc:self.errors.append('console: '+str(exc)[:300])
    def observe(self,s,passive=None,label=None):
        try:
            self.sample_count+=1
            keys=('url','status','loadingHidden','sameCanvas','sameContext','contextLost','losses',
                  'stageInert','visible','documentHidden','canvas','viewport','locationEnabled','garden',
                  'instrument','retryVisible','sceneryVisible','menuEnabled','controlVisible','exportVisible','routeTitle','iframeCount')
            observed={k:s.get(k) for k in keys};observed['rawPresent']=s.get('raw') is not None
            # Existing original SAMPLE returns full render and audit; retain
            # compact source state, counters, explicitly null in queryless.
            render=s.get('render')
            if isinstance(render,dict):
                observed['render']={k:render.get(k) for k in ('profile','scenery','assets','lightingLoaded','calls','triangles','geometries','textures','nearbyDetail','drawingBuffer','viewport')}
                observed['render']['nativePresent']=render.get('native') is not None
            else:observed['render']=None
            audit=s.get('audit')
            if isinstance(audit,dict):
                po=audit.get('pose') or {};cu=audit.get('custody') or {}
                observed['audit']={'ready':audit.get('ready'),'source':cu.get('modelSha256'),'mode':cu.get('mode'),
                     'placement':cu.get('placement'),'pose':{k:po.get(k) for k in ('phase','visible','readonly','headReady','stageReady','cycleReady','holding','cycleOwner')}}
            else:observed['audit']=None
            row=self._row('existing-sample',{'label':label or self.stage_name,'ordinal':self.sample_count,
                      'original':observed,'passive':passive})
            healthy=(observed['contextLost'] is False and observed['losses']==0 and observed['stageInert'] is False and not observed['documentHidden'])
            self.tail.append(row)
            if len(self.first)<12:self.first.append(row)
            if healthy:self.last_healthy=row
            else:self.last_unhealthy=row
            if observed['contextLost'] is True and self.gl_first_loss is None:self.gl_first_loss=row
            changed=tuple(observed.get(k) for k in ('url','status','loadingHidden','contextLost','losses','stageInert','sameCanvas','sameContext','retryVisible','routeTitle','rawPresent'))
            gl_total=((passive or {}).get('glEvents') or {}).get('total',0)
            important=(self.sample_count<=12 or changed!=self.last_key or gl_total!=self.seen_gl_events or self.sample_count%24==0 or not healthy)
            self.last_key=changed;self.seen_gl_events=gl_total
            if important:self._write(row)
        except Exception as exc:self.errors.append('sample: '+str(exc)[:500])
    def failure(self,reason):
        try:
            self.failures.append(str(reason)[:12000]);self.event('original-failure',{'message':str(reason)[:12000]})
        except Exception as exc:self.errors.append('failure trace: '+str(exc)[:500])
    def finish(self,verified):
        try:
            # Only Python I/O. No final GL inspection or new screenshot.
            result={'scope':'passive existing-test sidecar only; no independent render, tick, input, scene, quality or timeout change',
              'mode':self.mode,'originalVerified':verified,'sampleCount':self.sample_count,'totalEvents':self.sequence,
              'emitted':self.emits,'bytes':self.bytes,'dropped':self.dropped,'first':self.first,'recent':list(self.tail),
              'lastHealthy':self.last_healthy,'lastUnhealthy':self.last_unhealthy,'firstActualContextLostSample':self.gl_first_loss,
              'originalFailures':list(self.failures),'sidecarErrors':list(self.errors),'lastStage':self.stage_name,
              'metadataFile':'balanced-passive-cdp.json' if self.browser_meta is not None else None,
              'limits':{'records':self.MAX_EMITS,'bytes':self.MAX_BYTES,'rowBytes':self.MAX_ROW_BYTES,'firstSamples':12,'recentSamples':24}}
            (self.out/'balanced-passive-summary.json').write_text(json.dumps(result,indent=2,allow_nan=False))
        except Exception as exc:self.errors.append('summary: '+str(exc)[:500])
