"""Actual IWER 2.9.0 software XR installed placement-card evidence; no physical Quest.
Requires built dist and a locally bundled pinned IWER dependency, see workflow.
The opt-in audit is read-only actual nearest source rays/custody. No app action
or successful XR event is injected: only emulator controller trigger states.
"""
import argparse, json, os, time, shutil, math, hashlib, traceback
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
p.add_argument('--base',default='http://127.0.0.1:4321')
p.add_argument('--artifacts',required=True)
args=p.parse_args()
out=Path(args.artifacts);out.mkdir(parents=True,exist_ok=True)
key='bts.instrument.08-02.session.v2'
url=args.base.rstrip('/')+'/simulations/crystal-palace/?route=bond&stop=4&graphics=fast&wedgePlacement=installed&wedgeQA=1&wedgeXRQA=1'
# This isolated test builds a static dist served only on loopback; the real
# Cloudflare functions/api/palace/[action].js is not served by http.server.
# Match the application's unauthenticated, empty-world visitor contract
# (world-session.js and crystal-palace-world.test.mjs), NOT the live lab.
# Never route a production origin, authenticate, save, or fake a PUT success.
origin=args.base.rstrip('/')
parsed=urlsplit(origin)
assert parsed.scheme=='http' and parsed.hostname in ('127.0.0.1','localhost','::1') and not (parsed.username or parsed.password or parsed.path or parsed.query or parsed.fragment),origin
world_url=origin+'/api/palace/world'
peer_url=origin+'/__iwer_08_02_lock_peer__.html'
fixture={'scope':'Loopback-only static-build fixture: empty anonymous visitor GET and inert same-origin lock peer; no live backend or owner behavior',
         'handled':[],'apiRequests':[],'responses':[],'visitorStartup':None,'visitorFinal':None,'peer':None}
def serve_fixture(route,kind):
    request=route.request
    headers=request.all_headers()
    expected=world_url if kind=='visitor-world' else peer_url
    row={'kind':kind,'url':request.url,'method':request.method,'hasCookie':bool(headers.get('cookie')),
         'hasAuthorization':bool(headers.get('authorization')),'fulfilled':False}
    fixture['handled'].append(row)
    response_headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
    if request.url!=expected or request.method!='GET' or row['hasCookie'] or row['hasAuthorization']:
        # A non-GET or authenticated attempt invalidates this test even if
        # the app handles the refusal. The endpoint never accepts writes.
        row['status']=405 if request.method!='GET' else 403
        response_headers['Content-Type']='application/json'
        body=json.dumps({'error':'Anonymous GET-only test fixture'})
    elif kind=='visitor-world':
        row['status']=200
        row['body']={'role':'visitor','revision':0,'world':None,'savedAt':None,'serverTime':int(time.time()*1000)}
        response_headers['Content-Type']='application/json'
        body=json.dumps(row['body'])
    else:
        row['status']=200
        response_headers['Content-Type']='text/html; charset=utf-8'
        body='<!doctype html><html><head><title>Inert lock peer</title><link rel="icon" href="data:,"></head><body>Inert same-origin lock peer</body></html>'
    route.fulfill(status=row['status'],headers=response_headers,body=body)
    row['fulfilled']=True
def observe_request(request):
    if urlsplit(request.url).path.startswith('/api/palace/'):
        fixture['apiRequests'].append({'url':request.url,'method':request.method})
def observe_response(response):
    if response.url in (world_url,peer_url):
        fixture['responses'].append({'url':response.url,'method':response.request.method,'status':response.status})
def visitor_ui(page):
    return page.evaluate("""()=>({status:document.querySelector('[data-world-status]').textContent,
      signInHidden:document.querySelector('[data-lab-signin]').hidden,
      signOutHidden:document.querySelector('[data-signout]').hidden,
      retryHidden:document.querySelector('[data-world-retry]').hidden,
      useDraftHidden:document.querySelector('[data-use-draft]').hidden,
      useSharedHidden:document.querySelector('[data-use-shared]').hidden,
      ownerDraftKeys:Object.keys(localStorage).filter(k=>k.startsWith('palace.owner-draft.v1.'))})""")
visitor_expected={'status':'Guest visit · Your changes stay in this visit.','signInHidden':False,'signOutHidden':True,
                  'retryHidden':True,'useDraftHidden':True,'useSharedHidden':True,'ownerDraftKeys':[]}
code=Path(os.environ['IWER_BUNDLE']).read_text()+r''';
// IWER defaults to a mono desktop preview (right-eye viewport width 0).
// Explicitly request its documented stereo emulation option before runtime
// install/session. No library patch, artificial viewport or renderer call.
globalThis.questEmu=new IWER.XRDevice(IWER.metaQuest3,{stereoEnabled:true});
globalThis.qaStereoConfig={requested:true,beforeInstall:questEmu.stereoEnabled};
questEmu.installRuntime({forceInstall:true});
qaStereoConfig.afterInstall=questEmu.stereoEnabled;
const req=navigator.xr.requestSession.bind(navigator.xr);
globalThis.xrEvents=[];globalThis.xrSessions=[];const sourceIds=new WeakMap();let nextSource=0;
// QA-only access to the same private diagnostic identity table. Playwright
// evaluations do not share the init script's lexical scope. Accept only the
// actual unique current controller source; samples never allocate an ID.
globalThis.qaCardSourceId=(session,source,allocate=false)=>{
 if(!session||session!==globalThis.qaXRSession||!xrSessions.includes(session)||session.visibilityState!=='visible'||
    !source||source.hand||!['left','right'].includes(source.handedness))return null;
 const current=Array.from(session.inputSources??[]).filter(x=>x.handedness===source.handedness&&!x.hand);
 if(current.length!==1||current[0]!==source)return null;
 if(allocate===true&&!sourceIds.has(source))sourceIds.set(source,++nextSource);
 return sourceIds.get(source)??null;
};
navigator.xr.requestSession=async(...a)=>{
 const s=await req(...a);globalThis.qaXRSession=s;xrSessions.push(s);
 for(const n of ['selectstart','select','selectend','inputsourceschange','end'])s.addEventListener(n,e=>{
   const x=e.inputSource;if(x&&!sourceIds.has(x))sourceIds.set(x,++nextSource);
   xrEvents.push({kind:n,hand:x?.handedness??null,source:x?sourceIds.get(x):null,session:xrSessions.indexOf(s),frame:e.frame?.session===s});
 });
 return s;
};
// Observation only: no preventDefault, exception suppression, or altered
// emulator/application behaviour. Record actual browser ErrorEvent stacks
// and live GL/renderer event state to distinguish a compositor error from
// a Palace application error at the loss/restore boundary.
globalThis.qaBrowserErrorEvents=[];
// IWER 2.9.0's additional immersive base-layer clear reads COLOR_CLEAR_VALUE
// before invoking the application callback. On lost WebGL that returns null;
// its unguarded [0] caused the actual external onDeviceFrame errors in 84284.
// Use IWER's documented host option only while the deliberately lost context
// is unavailable. Healthy rendering and actual WebXR input stay unchanged;
// this is an emulator limitation workaround, not a Palace/runtime fix.
globalThis.qaIwerLossClear=null;
globalThis.qaRestoreIwerLossClear=phase=>{
 const w=qaIwerLossClear;
 if(w&&w.restoredAt===null){
   questEmu.frameClearEnabled=w.before;
   w.after=questEmu.frameClearEnabled;
   w.restoredAt=phase;
   w.contextLostAtRestore=qaRendererContext.isContextLost();
 }
 return w;
};
window.addEventListener('error',e=>{
 const gl=globalThis.qaRendererContext;
 qaBrowserErrorEvents.push({trusted:e.isTrusted,message:e.message,filename:e.filename,line:e.lineno,column:e.colno,
  stack:e.error?.stack??null,timeMs:performance.now(),contextLost:gl?gl.isContextLost():null,
  rendererEvents:(globalThis.qaRendererEvents??[]).map(x=>x.type),phase:globalThis.qaLossPhase??'before-loss',
  frameClearEnabled:questEmu.frameClearEnabled});
});'''
def audit(page,xr=True):
    return page.evaluate("""xr=>{const e=document.querySelector(xr?'[data-wedge-xr-audit]':'[data-wedge-audit]');return e?JSON.parse(xr?e.dataset.wedgeXrAudit:e.dataset.wedgeAudit):null;}""",xr)
def wait(page,predicate,xr=True):
    deadline=time.monotonic()+180
    last=None
    while time.monotonic()<deadline:
        last=audit(page,xr)
        if last and predicate(last):return last
        page.wait_for_timeout(100)
    raise AssertionError(f'Actual audit not ready: {last}')
def raw(page):return page.evaluate('k=>localStorage.getItem(k)',key)
def run(page):
    s=json.loads(raw(page));return s['activeRun'] if s.get('schema')=='bts.ks4523d.station.v1' else s
def pose(page,phase,xr=True,ready='headReady'):
    return wait(page,lambda w:w.get('pose',{}).get('phase')==phase and w['pose'].get(ready) is True,xr)
def panel(page,names):
    page.locator('.culture-strip [data-route="controls"]').click()
    for n in names:page.get_by_role('button',name=n,exact=True).click()
    page.get_by_role('button',name='Close instrument controls',exact=True).click()
def aim(page,name,hand):
    sample=wait(page,lambda w:w.get('sessionVisible') and w.get('sourceCount',0)>=2 and name in w.get('worldRays',{}))
    ray=sample['worldRays'][name]
    assert len(ray['origin'])==len(ray['direction'])==3
    page.evaluate("""([r,hand])=>{
      const c=questEmu.controllers[hand],d=r.direction;
      // Quaternion taking reference-space -Z onto the actual audited ray.
      const x=d[1], y=-d[0], w=1-d[2], n=Math.hypot(x,y,w);
      if(n<1e-8)c.quaternion.set(0,1,0,0);else c.quaternion.set(x/n,y/n,0,w/n);
      c.position.set(...r.origin);
      }""",[ray,hand])
    page.wait_for_timeout(250)
    return ray
EDGE_TIMINGS=[]
EDGE_BUDGET_SECONDS=30.0
EDGE_SETTLE_MS=250
# One browser task captures the boundary and issues the existing single
# controller command. No forced frame, source substitution or event injection.
EDGE_COMMAND = """([hand,v,cancel])=>{
  const session=globalThis.qaXRSession,gl=globalThis.qaRendererContext;
  const sources=Array.from(session?.inputSources??[]).filter(s=>s.handedness===hand&&!s.hand);
  const receipt={eventStart:xrEvents.length,rawStart:qaCardRaw.length,serial:qaCardFrames.at(-1)?.serial??0,
    timeOrigin:performance.timeOrigin,session:xrSessions.indexOf(session),sourceBefore:null,
    sourcePresent:sources.length===1,sessionVisible:session?.visibilityState==='visible',
    healthy:!!gl&&!gl.isContextLost()&&gl===qaRendererCanvas.getContext('webgl2'),issued:false};
  if(!receipt.sourcePresent||!receipt.sessionVisible||!receipt.healthy||receipt.session<0)return receipt;
  // Allocate the existing *diagnostic* ID for this exact actual source now,
  // before its first select event. Do not alter the source or emulator.
  receipt.sourceBefore=globalThis.qaCardSourceId(session,sources[0],true);
  if(!Number.isInteger(receipt.sourceBefore)||receipt.sourceBefore<=0)return receipt;
  const c=questEmu.controllers[hand];receipt.browserIssued=performance.now();
  receipt.issued=true;
  if(cancel)c.setButtonValueImmediate('trigger',v);else c.updateButtonValue('trigger',v);
  receipt.browserReturned=performance.now();return receipt;
}"""
# Actual registered event/ray slices from the same browser task and clock.
# This is observation only, independent of injected RAF polling.
EDGE_SAMPLE = """([eventStart,rawStart,hand])=>{
  const session=globalThis.qaXRSession,gl=globalThis.qaRendererContext;
  const sources=Array.from(session?.inputSources??[]).filter(s=>s.handedness===hand&&!s.hand);
  const result={events:xrEvents.slice(eventStart),raw:qaCardRaw.slice(rawStart),serial:qaCardFrames.at(-1)?.serial??0,
    timeOrigin:performance.timeOrigin,session:xrSessions.indexOf(session),
    source:sources.length===1?globalThis.qaCardSourceId(session,sources[0],false):null,sourcePresent:sources.length===1,
    sessionVisible:session?.visibilityState==='visible',
    healthy:!!gl&&!gl.isContextLost()&&gl===qaRendererCanvas.getContext('webgl2')};
  result.browserNow=performance.now();return result;
}"""
def edge_observation(command,sample,expected,hand,issued,returned,received,deadline):
    # Python monotonic timestamps bound the *whole* operation, including the
    # controller command, sampling and settle. Browser timestamps establish
    # actual event order on its own unchanged timeOrigin. Never accept a
    # post-deadline observation even if its browser event timestamp looks timely.
    def number(x):return type(x) in (int,float) and math.isfinite(x)
    if not all(number(x) for x in (issued,returned,received,deadline)) or not issued<=returned<=received<=deadline or deadline!=issued+EDGE_BUDGET_SECONDS:return 'late'
    if not isinstance(command,dict) or not isinstance(sample,dict):return 'invalid'
    if not command.get('issued') is True or not all(command.get(k) is True and sample.get(k) is True for k in ('sourcePresent','sessionVisible','healthy')):return 'unavailable'
    start,end,now=(command.get('browserIssued'),command.get('browserReturned'),sample.get('browserNow'))
    if not all(number(x) for x in (start,end,now,command.get('timeOrigin'),sample.get('timeOrigin'))) or not start<=end<=now or now-start>EDGE_BUDGET_SECONDS*1000:return 'late'
    session=command.get('session')
    if (not type(session) is int or session<0 or not int_is(sample.get('session'),session) or
        command['timeOrigin']!=sample['timeOrigin'] or not type(command.get('serial')) is int or
        not type(sample.get('serial')) is int or sample['serial']<command['serial']):return 'invalid'
    prior,source=command.get('sourceBefore'),sample.get('source')
    if type(prior) is not int or prior<=0 or not int_is(source,prior):return 'invalid'
    events,actual=sample.get('events'),sample.get('raw')
    if not isinstance(events,list) or not isinstance(actual,list) or len(events)!=len(actual) or len(events)>len(expected):return 'invalid'
    for e,r,k in zip(events,actual,expected):
        if (not isinstance(e,dict) or not isinstance(r,dict) or not type(source) is int or source<=0 or
            any(v.get('kind')!=k or v.get('hand')!=hand or not int_is(v.get('source'),source)
                or not int_is(v.get('session'),session) or v.get('frame') is not True for v in (e,r))):return 'invalid'
        stamp=r.get('time')
        if not number(stamp) or not start<=stamp<=now or stamp-start>EDGE_BUDGET_SECONDS*1000:return 'late'
        if not finite_list(r.get('matrix'),16):return 'invalid'
    if any(a['time']>b['time'] for a,b in zip(actual,actual[1:])):return 'invalid'
    return 'complete' if len(events)==len(expected) else 'waiting'
def edge(page,hand,value,expected,cancel=False):
    record={'hand':hand,'value':int(value),'expected':list(expected),'cancel':bool(cancel),'budgetSeconds':EDGE_BUDGET_SECONDS,'settleMs':EDGE_SETTLE_MS,
            'samples':[],'verified':False}
    EDGE_TIMINGS.append(record);save('edge-timings.json',EDGE_TIMINGS)
    issued=time.monotonic();deadline=issued+EDGE_BUDGET_SECONDS
    record['commandStartedMonotonic']=issued;record['deadlineMonotonic']=deadline;save('edge-timings.json',EDGE_TIMINGS)
    try:
        command=page.evaluate(EDGE_COMMAND,[hand,int(value),cancel])
        returned=time.monotonic();record['commandReturnedMonotonic']=returned;record['command']=command
        save('edge-timings.json',EDGE_TIMINGS)
        assert returned<=deadline and isinstance(command,dict) and command.get('issued') is True,('Controller edge unavailable or command deadline exceeded',record)
        n=command['eventStart'];raw_n=command['rawStart']
        def observe(phase):
            at=time.monotonic()
            assert at<=deadline,('Edge deadline before sample',phase,record)
            sample=page.evaluate(EDGE_SAMPLE,[n,raw_n,hand])
            received=time.monotonic()
            state=edge_observation(command,sample,expected,hand,issued,returned,received,deadline)
            row={'phase':phase,'sampleStartedMonotonic':at,'sampleReturnedMonotonic':received,'status':state,'observation':sample}
            record['samples'].append(row);save('edge-timings.json',EDGE_TIMINGS)
            assert state in ('waiting','complete'),('Controller edge observation failed',phase,state,record)
            return state,sample
        while True:
            status,sample=observe('poll')
            if status=='complete':break
            remaining=deadline-time.monotonic()
            assert remaining>0,('Controller edge deadline without matching event',record)
            page.wait_for_timeout(min(150,remaining*1000))
        first_complete=sample
        record['settleStartedMonotonic']=time.monotonic()
        assert deadline-record['settleStartedMonotonic']>=EDGE_SETTLE_MS/1000,('No time for original 250ms settle',record)
        page.wait_for_timeout(EDGE_SETTLE_MS)
        record['settleReturnedMonotonic']=time.monotonic()
        status,sample=observe('settled')
        assert status=='complete' and record['settleReturnedMonotonic']-record['settleStartedMonotonic']>=EDGE_SETTLE_MS/1000,record
        assert json_equal(sample['events'],first_complete['events']) and json_equal(sample['raw'],first_complete['raw']),record
        events=sample['events']
        assert [e['kind'] for e in events]==expected,events
        assert all(e['hand']==hand and e['frame'] and e['source'] for e in events),events
        record['verified']=True;save('edge-timings.json',EDGE_TIMINGS)
        return events
    except BaseException:
        record['verified']=False;record['failure']=traceback.format_exc();record['failedMonotonic']=time.monotonic()
        save('edge-timings.json',EDGE_TIMINGS);raise
def enter(page):
    page.locator('.palace-vr-enter').click()
    q=wait(page,lambda q:q.get('ready') and q.get('sessionVisible') and q.get('sourceCount',0)>=2 and 'power' in q.get('worldRays',{}))
    # IWER 2.9.0 moves its *actual* baseLayer.context.canvas to an immersive
    # container. The exact renderer canvas/context captured while desktop
    # is still live and is the active session's base layer, not a new canvas.
    witness=page.evaluate("""()=>{const c=qaRendererCanvas,gl=qaRendererContext,layer=qaXRSession.renderState.baseLayer;
      const q={connected:c.isConnected,reparented:c.parentElement!==qaRendererParent,contextIdentity:c.getContext('webgl2')===gl,
        baseLayerIdentity:layer.context===gl,baseLayerCanvas:layer.context.canvas===c,healthy:!gl.isContextLost(),
        originalSelectorAbsent:document.querySelector('.palace-stage > canvas')===null,
        frameClearDefault:questEmu.frameClearEnabled===true};
      qaRendererWitnesses.push(q);return q;}""")
    assert all(witness.values()),witness
    return q
# Read-only rendering observation, not an app API or fallback: require the
# ACTUAL card texture uploaded from a painted named caption and actual draw.
# Exact source tag RGBA FNV32/length from the unchanged donor rig's original
# 1024x324 DataTexture; only its original 6-index group is accepted.
observer=r''';
globalThis.qaCardObserverErrors=[];
globalThis.qaCardFrames=[];
globalThis.qaCardRaw=[];
globalThis.qaCardRef=null;
globalThis.qaRouteTransitions=[];
const routeState=()=>{const u=new URL(location.href);return {path:u.pathname,route:u.searchParams.get('route'),stop:u.searchParams.get('stop'),placement:u.searchParams.get('wedgePlacement')};};
for(const name of ['replaceState','pushState']){
 const real=History.prototype[name];
 History.prototype[name]=function(...args){
   let before=null;try{before=routeState();}catch(err){qaCardObserverErrors.push({name:'route-before',message:String(err)});}
   const value=real.apply(this,args);
   try{const after=routeState();if(before&&JSON.stringify(before)!==JSON.stringify(after))qaRouteTransitions.push({name,before,after,time:performance.now()});}
   catch(err){qaCardObserverErrors.push({name:'route-after',message:String(err)});}
   return value;
 };
}
window.addEventListener('popstate',()=>qaRouteTransitions.push({name:'popstate',after:routeState(),time:performance.now()}));
let observing=null,serial=0;
const actualCaption=new WeakMap(),knownTexture=new WeakMap(),glStates=new WeakMap();
const captions=new Set(['Use temporary visit','Use installed owner']);
const closeArray=(a,b,t=1e-5)=>a?.length===b?.length&&a.every((v,i)=>Number.isFinite(v)&&Math.abs(v-b[i])<=t);
const vector4=(m,v)=>[0,1,2,3].map(i=>m[i]*v[0]+m[4+i]*v[1]+m[8+i]*v[2]+m[12+i]*v[3]);
const parseFinite=(a,n)=>a?.length===n&&Array.from(a).every(Number.isFinite)?Array.from(a):null;
function actualCardTarget(draw,view,u=.85,y=87){
 if(!(u>=.67&&u<=1&&y>=66&&y<108))return null;
 const p=[(u-.5)*.53,(.5-y/368)*.19,0,1],eye=vector4(draw.modelView,p),clip=vector4(draw.projection,eye);
 if(!(clip[3]>0&&Math.abs(clip[0])<clip[3]&&Math.abs(clip[1])<clip[3]&&Math.abs(clip[2])<clip[3]))return null;
 const world=vector4(view.transform,eye);
 if(!world.every(Number.isFinite)||Math.abs(world[3]-1)>1e-5)return null;
 const origin=[view.transform[12],view.transform[13]-.08,view.transform[14]],delta=world.slice(0,3).map((v,i)=>v-origin[i]);
 const len=Math.hypot(...delta);
 if(len<.1||len>1.5)return null;
 return {origin,direction:delta.map(v=>v/len),point:world.slice(0,3),uv:[u,1-y/368],clip:clip.map(v=>v/clip[3]),eye:view.eye};
}
globalThis.qaCardTarget=actualCardTarget;
const fill=CanvasRenderingContext2D.prototype.fillText;
CanvasRenderingContext2D.prototype.fillText=function(text,...rest){
 const value=fill.call(this,text,...rest);
 // Record the actual completed source paint on its existing canvas.
 try{
   if(this.canvas.width===1024&&this.canvas.height===368&&captions.has(text)&&rest[0]===700&&rest[1]===94&&rest[2]===310)
     actualCaption.set(this.canvas,text);
 }catch(err){qaCardObserverErrors.push({name:'actual-caption',message:String(err)});}
 return value;
};
function state(gl){let s=glStates.get(gl);if(!s){s={unit:0,bindings:new Map()};glStates.set(gl,s);}return s;}
const fnv=data=>{let h=2166136261;for(const b of data)h=Math.imul(h^b,16777619);return h>>>0;};
const W=WebGL2RenderingContext.prototype;
function hook(name,observe){
 const real=W[name];
 W[name]=function(...args){
   const value=real.apply(this,args);
   try{observe(this,args);}catch(err){qaCardObserverErrors.push({name,message:String(err)});}
   return value;
 };
}
hook('activeTexture',(gl,a)=>{state(gl).unit=a[0]-gl.TEXTURE0;});
hook('bindTexture',(gl,a)=>{if(a[0]===gl.TEXTURE_2D)state(gl).bindings.set(state(gl).unit,a[1]);});
function upload(gl,args){
 if(args[0]!==gl.TEXTURE_2D||args[1]!==0)return;
 const texture=state(gl).bindings.get(state(gl).unit);if(!texture)return;
 knownTexture.delete(texture);
 const canvas=args.find(x=>x instanceof HTMLCanvasElement&&actualCaption.has(x));
 if(canvas){knownTexture.set(texture,{kind:'card',caption:actualCaption.get(canvas),width:canvas.width,height:canvas.height});return;}
 const data=args.find(x=>ArrayBuffer.isView(x)&&x.byteLength===1327104);
 if(data&&args.includes(1024)&&args.includes(324)&&data instanceof Uint8Array&&fnv(data)===0x0ad36731){
   const receipt={kind:'tag',fnv32:'0ad36731',width:1024,height:324,sha256:null};
   knownTexture.set(texture,receipt);
   crypto.subtle.digest('SHA-256',data.slice()).then(bytes=>{
     const sha=Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
     if(knownTexture.get(texture)===receipt&&sha==='97b4b015dd628b1bec547273a6460a790f7d1474c027949ea91b4c37e48bb573')receipt.sha256=sha;
   }).catch(err=>qaCardObserverErrors.push({name:'tag-digest',message:String(err)}));
 }
}
hook('texImage2D',upload);hook('texSubImage2D',upload);
hook('drawElements',(gl,a)=>{
 if(!observing||gl!==globalThis.qaRendererContext||a[0]!==gl.TRIANGLES||a[1]!==6)return;
 const s=state(gl);
 if(![...s.bindings.values()].some(t=>t&&knownTexture.has(t)))return;
 const program=gl.getParameter(gl.CURRENT_PROGRAM),map=program&&gl.getUniformLocation(program,'map');
 if(!map)return;
 const unit=gl.getUniform(program,map),texture=s.bindings.get(unit),tag=texture&&knownTexture.get(texture);
 if(!tag)return;
 if(tag.kind==='card'&&a[3]!==0)return;
 if(tag.kind==='tag'&&(!tag.sha256||a[2]!==gl.UNSIGNED_SHORT||a[3]!==1248))return;
 const matrix=name=>{const loc=gl.getUniformLocation(program,name);return loc?parseFinite(gl.getUniform(program,loc),16):null;};
 const draw={...tag,count:a[1],type:a[2],offset:a[3],viewport:parseFinite(gl.getParameter(gl.VIEWPORT),4),
    modelView:matrix('modelViewMatrix'),projection:matrix('projectionMatrix'),model:matrix('modelMatrix')};
 if(!draw.viewport||!draw.modelView||!draw.projection||(tag.kind==='tag'&&!draw.model))return;
 // Require the actual current immersive view, not a guessed route-camera matrix.
 const match=observing.views.filter(v=>closeArray(v.viewport,draw.viewport,0)&&closeArray(v.projection,draw.projection));
 if(match.length!==1)return;
 draw.eye=match[0].eye;
 if(tag.kind==='card'){
   draw.target=actualCardTarget(draw,match[0]);if(!draw.target)return;
 }
 observing.draws.push(draw);
});
// Observe the real session, its returned reference space and raw frame;
// no synthetic event, altered pose, renderer call, or application method.
const originalRequest=navigator.xr.requestSession.bind(navigator.xr);
navigator.xr.requestSession=async(...args)=>{
 const session=await originalRequest(...args);
 const requestRef=session.requestReferenceSpace.bind(session);
 session.requestReferenceSpace=async(type)=>{
   const ref=await requestRef(type);if(type==='local-floor')qaCardRef=ref;return ref;
 };
 const raf=session.requestAnimationFrame.bind(session);
 session.requestAnimationFrame=callback=>raf((time,frame)=>{
   let seen=null;
   try{
     const layer=session.renderState.baseLayer,pose=qaCardRef&&frame.getViewerPose(qaCardRef);
     if(layer&&pose&&layer.context===globalThis.qaRendererContext&&frame.session===session){
       const gl=layer.context;
       seen={serial:++serial,time,session:xrSessions.indexOf(session),
         stereoEnabled:questEmu.stereoEnabled,framebuffer:[layer.framebufferWidth,layer.framebufferHeight],
         drawingBuffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],views:pose.views.map(v=>{
         const vp=layer.getViewport(v);
         return {eye:v.eye,viewport:[vp.x,vp.y,vp.width,vp.height],projection:Array.from(v.projectionMatrix),transform:Array.from(v.transform.matrix)};
       }),draws:[]};
     }
   }catch(err){qaCardObserverErrors.push({name:'viewer-pose',message:String(err)});}
   observing=seen;
   try{return callback(time,frame);}
   finally{
     observing=null;
     if(seen){
       try{
         const el=document.querySelector('[data-wedge-xr-audit]'),gl=globalThis.qaRendererContext;
         seen.audit=el?JSON.parse(el.dataset.wedgeXrAudit):null;
         seen.raw=localStorage.getItem('bts.instrument.08-02.session.v2');
         seen.url=location.href;
         seen.title=document.querySelector('.culture-strip b')?.textContent??'';
         seen.completedAt=performance.now();
         const lossWitness=globalThis.qaCardContextWitness;
         seen.contextWitness=!!lossWitness&&lossWitness.canvas===qaRendererCanvas&&lossWitness.context===gl;
         seen.contextEvents=lossWitness?.events.slice()??null;
         seen.losses=seen.contextWitness?seen.contextEvents.filter(e=>e.type==='webglcontextlost').length:null;
         seen.stageInert=document.querySelector('.palace-stage')?.inert===true;
         seen.hidden=document.hidden;
         seen.iframeCount=document.querySelectorAll('iframe[data-instrument="08-02"]').length;
         seen.canvasConnected=qaRendererCanvas.isConnected;
         seen.sameContext=layerIdentity(session,gl);
         seen.contextLost=gl.isContextLost();
         const currentLayer=session.renderState.baseLayer;
         seen.stereoAfterFrame=questEmu.stereoEnabled;
         seen.framebufferAfter=currentLayer?[currentLayer.framebufferWidth,currentLayer.framebufferHeight]:null;
         seen.drawingBufferAfter=[gl.drawingBufferWidth,gl.drawingBufferHeight];
         qaCardFrames.push(seen);if(qaCardFrames.length>24)qaCardFrames.shift();
       }catch(err){qaCardObserverErrors.push({name:'completed-frame',message:String(err)});}
     }
   }
 });
 function layerIdentity(s,gl){const layer=s.renderState.baseLayer;return layer?.context===gl&&layer.context.canvas===qaRendererCanvas&&qaRendererCanvas.getContext('webgl2')===gl;}
 for(const kind of ['selectstart','select','selectend'])session.addEventListener(kind,e=>{
   try{
     const source=e.inputSource,p=qaCardRef&&e.frame?.getPose(source.targetRaySpace,qaCardRef);
     qaCardRaw.push({kind,hand:source.handedness,source:sourceIds.get(source)??null,session:xrSessions.indexOf(session),
       frame:e.frame?.session===session,matrix:p?Array.from(p.transform.matrix):null,time:performance.now()});
   }catch(err){qaCardObserverErrors.push({name:'raw-input-observation',message:String(err)});}
 });
 return session;
};'''
code+=observer

TEMP_ROW=[-5.591771887626027,-6.320887005019802,.34,.35,.71157,1.43,.9]
INST_ROW=[9.26,2.0217,.34,.35,-.11921,1.43,.9]
# Exact original native donor tag mesh relative root from recovered geometry:
# [-.12700000405311584,.3569999933242798,-.10700000077486038].
TAG_REL=(-.12700000405311584,.3569999933242798,-.10700000077486038)
def near(a,b,t=1e-5):
    return isinstance(a,list) and len(a)==len(b) and all(type(v) in (int,float) and math.isfinite(v) and abs(v-w)<=t for v,w in zip(a,b))
def tag_model(row):
    x,z,_,_,yaw,_,floor=row
    c,s=math.cos(yaw),math.sin(yaw)
    a,b,d=TAG_REL
    return [c,0,-s,0,0,1,0,0,s,0,c,0,x+c*a+s*d,floor+b,z-s*a+c*d,1]
def finite_list(v,n):
    return isinstance(v,list) and len(v)==n and all(type(x) in (int,float) and math.isfinite(x) for x in v)
def projected_target(draw,view):
    m,p,v=draw.get('modelView'),draw.get('projection'),view.get('transform')
    if not all(finite_list(x,16) for x in (m,p,v)):return None
    def mul(a,b):return [sum(a[4*j+i]*b[j] for j in range(4)) for i in range(4)]
    eye=mul(m,[(.85-.5)*.53,(.5-87/368)*.19,0,1]);clip=mul(p,eye)
    if clip[3]<=0 or any(abs(x)>=clip[3] for x in clip[:3]):return None
    point=mul(v,eye)
    if abs(point[3]-1)>1e-5:return None
    origin=[v[12],v[13]-.08,v[14]];delta=[x-y for x,y in zip(point[:3],origin)];length=math.hypot(*delta)
    if not .1<=length<=1.5:return None
    return {'origin':origin,'direction':[x/length for x in delta],'point':point[:3],
            'uv':[.85,1-87/368],'clip':[x/clip[3] for x in clip],'eye':view.get('eye')}
def valid_draw(d,view):
    viewport=d.get('viewport');p=d.get('projection')
    if not(finite_list(viewport,4) and viewport==view.get('viewport') and finite_list(p,16) and
           near(p,view.get('projection'),1e-5) and finite_list(d.get('modelView'),16)):return False
    return d.get('eye')==view.get('eye') and d.get('count')==6
def strict_json(raw):
    def pairs(items):
        out={}
        for k,v in items:
            if k in out:raise ValueError('duplicate JSON field')
            out[k]=v
        return out
    def reject_constant(_):raise ValueError('nonfinite JSON constant')
    return json.loads(raw,object_pairs_hook=pairs,parse_constant=reject_constant)
def int_is(value,expected):return type(value) is int and value==expected
def json_equal(a,b):
    # Python bool is a subclass of int and 1==1.0; these are not exact
    # typed JSON custody matches. Preserve types, keys, order of arrays.
    if type(a) is not type(b):return False
    if isinstance(a,dict):return a.keys()==b.keys() and all(json_equal(a[k],b[k]) for k in a)
    if isinstance(a,list):return len(a)==len(b) and all(json_equal(x,y) for x,y in zip(a,b))
    return a==b
def placement(q,installed,raw_value,allow_unseeded=False):
    if not isinstance(q,dict) or q.get('ready') is not True or q.get('sessionVisible') is not True or not int_is(q.get('sourceCount'),2):return False
    p=q.get('pose',{});c=q.get('custody',{});w=c.get('placement',{});program=c.get('program',{});memory=program.get('memory',{});screen=program.get('screen',{})
    tag=p.get('visualSource',{}).get('identityPrint',{})
    if not(p.get('visible') is True and p.get('readonly') is False and p.get('phase')=='reset' and p.get('holding','missing') is None and p.get('cycleOwner','missing') is None
           and c.get('schema')=='bts.palace-native-wedge-custody.v1' and c.get('stationId')=='08-02' and c.get('stationKey')=='palace.bench.v1.08-02'
           and c.get('mode')=='coupon' and c.get('isolatedFromPhaseIII') is True
           and c.get('modelSha256')=='50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c'
           and int_is(q.get('sourceTagView',{}).get('visible'),9) and tag.get('attachedToOriginal') is True and int_is(tag.get('printedTriangles'),2)
           and program.get('status')=='editor' and program.get('available') is True):return False
    source_ray=q.get('worldRays',{}).get('power',{})
    if source_ray.get('surface')!='Power_Rocker' or not finite_list(source_ray.get('origin'),3) or not finite_list(source_ray.get('direction'),3):return False
    active=c.get('couponSession')
    if not isinstance(active,dict) or active.get('schema')!='bts.ks4523d-session.v2' or active.get('stationId')!='08-02' or not int_is(active.get('revision'),0) or not json_equal(active.get('operations'),[]):return False
    if allow_unseeded:
        if raw_value is not None or not json_equal(active.get('events'),[]) or not int_is(memory.get('revision'),0) or not int_is(memory.get('count'),0):return False
    else:
        try:envelope=strict_json(raw_value)
        except (TypeError,ValueError):return False
        if not isinstance(envelope,dict) or envelope.get('schema')!='bts.ks4523d.station.v1' or not json_equal(envelope.get('activeRun'),active):return False
        bank=envelope.get('programBank')
        if not isinstance(bank,dict) or bank.get('schema')!='bts.ks4523d.program-bank.v1' or not int_is(bank.get('revision'),1):return False
        slots,events=bank.get('slots'),bank.get('events')
        if not isinstance(slots,list) or len(slots)!=1 or not isinstance(events,list) or len(events)!=1:return False
        slot=slots[0]
        if not isinstance(slot,dict) or not int_is(slot.get('revision'),1) or type(slot.get('slot')) is not int or not 1<=slot['slot']<=200 or not int_is(screen.get('slot'),slot['slot']):return False
        if not int_is(memory.get('revision'),1) or not int_is(memory.get('count'),1) or not int_is(memory.get('slot'),slot['slot']) or not int_is(memory.get('slotRevision'),1):return False
        event=events[0]
        if not isinstance(event,dict) or not int_is(event.get('index'),1) or not int_is(event.get('slot'),slot['slot']) or not int_is(event.get('priorRevision'),0) or not isinstance(slot.get('program'),dict) or not json_equal(event.get('program'),slot.get('program')):return False
        stored_program=active.get('setup',{}).get('program')
        if not isinstance(stored_program,dict) or any(k not in screen or k not in stored_program or not json_equal(screen[k],stored_program[k]) for k in ('config','cursor','view','dialog','slot','sourceSlot')):return False
    if installed:return near(w.get('row'),INST_ROW) and w.get('mode')=='installed-owner' and w.get('tableId')=='custom:25'
    return near(w.get('row'),TEMP_ROW) and 'mode' not in w and 'tableId' not in w
def stereo_viewports(f,views):
    # The public IWER device option, declared layer dimensions and actual
    # WebGL buffer must agree before/after the same frame. In this pinned
    # non-host emulator the two viewports occupy separate equal half-widths
    # of the actual framebuffer. Never infer a second eye from a mono view.
    if f.get('stereoEnabled') is not True or f.get('stereoAfterFrame') is not True:return False
    size=f.get('framebuffer')
    if not isinstance(size,list) or len(size)!=2 or not all(type(v) is int and v>0 for v in size):return False
    if not all(json_equal(f.get(k),size) for k in ('drawingBuffer','framebufferAfter','drawingBufferAfter')):return False
    by_eye={v.get('eye'):v.get('viewport') for v in views}
    if set(by_eye)!={'left','right'}:return False
    left,right=by_eye['left'],by_eye['right']
    if not all(finite_list(v,4) and all(type(x) is int for x in v) for v in (left,right)):return False
    width,height=size
    return (left[0:2]==[0,0] and right[0:2]==[left[2],0] and left[2]>0 and right[2]==left[2]
            and left[2]+right[2]==width and left[3]==right[3]==height)
def frame_match(f,installed,expected_raw=None,after=0,allow_unseeded=False,after_time=0):
    try:return _frame_match(f,installed,expected_raw,after,allow_unseeded,after_time)
    except (TypeError,ValueError,AttributeError,KeyError,IndexError):return False
def _frame_match(f,installed,expected_raw=None,after=0,allow_unseeded=False,after_time=0):
    if not f or f.get('serial',0)<=after or f.get('completedAt',0)<=after_time or not f.get('canvasConnected') or not f.get('sameContext') or f.get('contextLost') is not False or f.get('contextWitness') is not True or not int_is(f.get('losses'),0) or not json_equal(f.get('contextEvents'),[]) or f.get('stageInert') is not False or f.get('hidden') is not False or f.get('iframeCount')!=0:return False
    if f.get('raw')!=expected_raw or not placement(f.get('audit'),installed,f.get('raw'),allow_unseeded):return False
    from urllib.parse import parse_qs
    p=parse_qs(urlsplit(f['url']).query)
    if p.get('route')!=['bond'] or p.get('stop')!=['4'] or p.get('wedgePlacement')!=(['installed'] if installed else None):return False
    if not ('INSTALLED owner 4523D / custom:25' if installed else 'metric 4523D / temporary visit') in f.get('title',''):return False
    # Exact declared Quest stereo current view set. No mono/unknown-eye
    # substitute or merely plausible target dictionary.
    views=f.get('views')
    if not isinstance(views,list) or len(views)!=2 or {v.get('eye') for v in views}!={'left','right'}:return False
    if any(not finite_list(v.get('projection'),16) or not finite_list(v.get('transform'),16) or
           not finite_list(v.get('viewport'),4) or min(v['viewport'][2:])<=0 for v in views) or views[0]['viewport']==views[1]['viewport']:return False
    if not stereo_viewports(f,views):return False
    tag=tag_model(INST_ROW if installed else TEMP_ROW);caption='Use temporary visit' if installed else 'Use installed owner'
    draws=f.get('draws',[])
    cards=[d for d in draws if d.get('kind')=='card'];tags=[d for d in draws if d.get('kind')=='tag']
    if len(cards)!=2 or len(tags)!=2:return False
    for view in views:
        eye=view['eye'];c=[d for d in cards if d.get('eye')==eye];t=[d for d in tags if d.get('eye')==eye]
        if len(c)!=1 or len(t)!=1:return False
        c,t=c[0],t[0]
        if not valid_draw(c,view) or not valid_draw(t,view) or c.get('caption')!=caption or c.get('offset')!=0 or t.get('offset')!=1248 or t.get('fnv32')!='0ad36731' or t.get('sha256')!='97b4b015dd628b1bec547273a6460a790f7d1474c027949ea91b4c37e48bb573' or not near(t.get('model'),tag,.0003):return False
        exact=projected_target(c,view);observed=c.get('target')
        if not isinstance(observed,dict) or not exact or observed.get('eye')!=eye or not all(near(observed.get(k),exact[k],1e-6) for k in ('origin','direction','point','uv','clip')):return False
    return True
def ready_frame(page,installed,expected_raw=None,after=0,allow_unseeded=False,after_time=0):
    deadline=time.monotonic()+180;last=None
    while time.monotonic()<deadline:
        fs=page.evaluate('qaCardFrames.slice(-8)')
        if fs:last=fs[-1]
        # Only the latest completed actual frame is used, not an older
        # matching frame before the current requested transition.
        if frame_match(last,installed,expected_raw,after,allow_unseeded,after_time):return last
        page.wait_for_timeout(150)
    (out/'unmatched-frame.json').write_text(json.dumps(last,indent=2))
    raise AssertionError('No verified actual same-frame card + source-tag draw; do not infer XR placement from URL or old audit.')
def aim_card(page,installed,hand,expected_raw,after=0):
    f=ready_frame(page,installed,expected_raw,after)
    caption='Use temporary visit' if installed else 'Use installed owner'
    tags=[d for d in f['draws'] if d.get('kind')=='tag' and near(d.get('model'),tag_model(INST_ROW if installed else TEMP_ROW),.0003)]
    cards=[d for d in f['draws'] if d.get('kind')=='card' and d.get('caption')==caption and d.get('target') and sum(t.get('eye')==d.get('eye') for t in tags)==1]
    card=next((d for d in cards if d['eye']=='left'),cards[0])
    ray=card['target']
    page.evaluate("""([r,hand])=>{const c=questEmu.controllers[hand],d=r.direction;
      const x=d[1],y=-d[0],w=1-d[2],n=Math.hypot(x,y,w);
      if(n<1e-8)c.quaternion.set(0,1,0,0);else c.quaternion.set(x/n,y/n,0,w/n);
      c.position.set(...r.origin);}""",[ray,hand])
    page.wait_for_timeout(250)
    return f,ray
def prove_raw_target(raw_events,ray,expected,hand):
    assert [x['kind'] for x in raw_events]==expected,raw_events
    assert all(x['hand']==hand and x['source'] and x['frame'] and x['session']==raw_events[0]['session'] and x['source']==raw_events[0]['source'] for x in raw_events),raw_events
    for e in raw_events:
        m=e.get('matrix');assert finite_list(m,16)
        origin=m[12:15];direction=[-m[8],-m[9],-m[10]]
        assert near(origin,ray['origin'],.002) and near(direction,ray['direction'],.002),(e,ray)
        gap=[p-o for p,o in zip(ray['point'],origin)]
        dist=sum(d*v for d,v in zip(direction,gap));err=math.sqrt(sum((v-d*dist)**2 for d,v in zip(direction,gap)))
        assert dist>0 and err<.003,(dist,err)
def card_edge(page,hand,value,expected,ray,cancel=False):
    n=page.evaluate('qaCardRaw.length');events=edge(page,hand,value,expected,cancel)
    actual=page.evaluate('n=>qaCardRaw.slice(n)',n);prove_raw_target(actual,ray,expected,hand)
    return {'events':events,'actualRawRays':actual,'target':ray}
def stationary_target(before,after,ray):
    eye=ray['eye'];a=[d for d in before['draws'] if d.get('kind')=='card' and d.get('eye')==eye];b=[d for d in after['draws'] if d.get('kind')=='card' and d.get('eye')==eye]
    if len(a)!=1 or len(b)!=1:return False
    return all(near(a[0]['target'][k],ray[k],1e-6) and near(b[0]['target'][k],ray[k],1e-6) for k in ('point','origin','direction','uv','clip')) and all(near(a[0][k],b[0][k],1e-6) for k in ('modelView','projection','viewport'))
def route_changes(rows,before,after):
    if len(rows)!=1:return False
    row=rows[0];a=row.get('before',{});b=row.get('after',{})
    return row.get('name') in ('replaceState','pushState') and a=={'path':'/simulations/crystal-palace/','route':'bond','stop':'4','placement':before} and b=={'path':'/simulations/crystal-palace/','route':'bond','stop':'4','placement':after}
def same_edge_source(start,end):
    a,b=start['actualRawRays'][0],end['actualRawRays'][0]
    return a['source']==b['source'] and a['session']==b['session'] and a['hand']==b['hand']
def save(name,record):(out/name).write_text(json.dumps(record,indent=2))
def current_serial(page):return page.evaluate('qaCardFrames.at(-1)?.serial??0')

with sync_playwright() as pw:
    chrome=os.environ.get('CHROME_BIN') or shutil.which('google-chrome') or shutil.which('chromium');assert chrome
    b=pw.chromium.launch(executable_path=chrome,headless=False,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    context=b.new_context(viewport={'width':1100,'height':800})
    context.on('request',observe_request);context.on('response',observe_response)
    context.route(world_url,lambda route:serve_fixture(route,'visitor-world'))
    context.route(peer_url,lambda route:serve_fixture(route,'inert-peer'))
    page=context.new_page();page.set_default_timeout(180000);errors=[];console_errors=[];result={'scope':'IWER 2.9.0 actual software controller raw events, real card/source-tag GL draws; no physical Quest','verified':False}
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:console_errors.append({'message':m.text,'location':m.location}) if m.type=='error' else None)
    page.add_init_script(script=code);save('result.json',result)
    save('edge-timings.json',EDGE_TIMINGS)
    stereo_witness={}
    save('stereo-config.json',stereo_witness)
    try:
        page.goto(url,wait_until='domcontentloaded')
        wait(page,lambda q:q.get('ready') and not q['pose']['readonly'] and near(q['custody']['placement']['row'],INST_ROW),False)
        fixture['visitorStartup']=visitor_ui(page);assert fixture['visitorStartup']==visitor_expected
        initial=page.evaluate("""()=>{const c=document.querySelector('.palace-stage > canvas'),gl=c?.getContext('webgl2');
          if(!c||!gl)return null;globalThis.qaRendererCanvas=c;globalThis.qaRendererContext=gl;globalThis.qaRendererParent=c.parentElement;
          globalThis.qaRendererWitnesses=[];
          const witness=globalThis.qaCardContextWitness={canvas:c,context:gl,events:[]};
          for(const type of ['webglcontextlost','webglcontextrestored'])c.addEventListener(type,e=>{
            witness.events.push({type:e.type,trusted:e.isTrusted,sameCanvas:e.target===c,contextLost:gl.isContextLost(),time:performance.now()});
          });
          return {connected:c.isConnected,contextIdentity:gl.canvas===c,healthy:!gl.isContextLost(),frameClearDefault:questEmu.frameClearEnabled===true};}""")
        assert initial and all(initial.values())
        stereo_witness['constructor']=page.evaluate('qaStereoConfig')
        stereo_witness['beforeSession']=page.evaluate('questEmu.stereoEnabled')
        save('stereo-config.json',stereo_witness)
        assert json_equal(stereo_witness['constructor'],{'requested':True,'beforeInstall':True,'afterInstall':True}) and stereo_witness['beforeSession'] is True,stereo_witness
        enter(page)
        stereo_witness['afterEnter']=page.evaluate('questEmu.stereoEnabled')
        save('stereo-config.json',stereo_witness);assert stereo_witness['afterEnter'] is True,stereo_witness
        first=ready_frame(page,True,allow_unseeded=True);initial_route_base=page.evaluate('qaRouteTransitions.length')
        save('initial-installed-drawn.json',first);page.screenshot(path=str(out/'initial-installed-xr.png'))
        # Seed a real editable activeRun + bank through actual named source
        # physical controller rays. No journal storage write or fake coupon.
        aim(page,'power','right');edge(page,'right',True,['selectstart']);edge(page,'right',False,['select','selectend'])
        wait(page,lambda q:q['custody']['couponSession']['setup']['power'] is True)
        aim(page,'keySave','left');edge(page,'left',True,['selectstart']);edge(page,'left',False,['select','selectend'])
        wait(page,lambda q:q['custody']['program']['screen']['dialog']=='save')
        aim(page,'enter','left');edge(page,'left',True,['selectstart']);edge(page,'left',False,['select','selectend'])
        wait(page,lambda q:q['custody']['program']['memory']['revision']==1 and q['custody']['program']['screen']['dialog'] is None)
        # Open a second actual confirmation without saving it, so the typed
        # bank exists throughout every card observation and refusal.
        aim(page,'keySave','left');edge(page,'left',True,['selectstart']);edge(page,'left',False,['select','selectend'])
        wait(page,lambda q:q['custody']['program']['screen']['dialog']=='save')
        prompt_raw=raw(page);f,ray=aim_card(page,True,'right',prompt_raw);route0=page.evaluate('qaRouteTransitions.length')
        foreign_start=card_edge(page,'right',True,['selectstart'],ray)
        assert raw(page)==prompt_raw and page.evaluate('qaRouteTransitions.length')==route0
        foreign_end=card_edge(page,'right',False,['select','selectend'],ray)
        assert same_edge_source(foreign_start,foreign_end)
        denied=ready_frame(page,True,prompt_raw,f['serial'],after_time=foreign_end['actualRawRays'][-1]['time'])
        assert denied['session']==first['session'] and denied['audit']['custody']['program']['screen']['dialog']=='save'
        assert raw(page)==prompt_raw and page.evaluate('qaRouteTransitions.length')==route0
        save('foreign-prompt-card-refused.json',{'before':f,'start':foreign_start,'end':foreign_end,'after':denied})
        aim(page,'escape','left');edge(page,'left',True,['selectstart']);edge(page,'left',False,['select','selectend'])
        wait(page,lambda q:q['custody']['program']['memory']['revision']==1 and q['custody']['program']['screen']['dialog'] is None)
        held_raw=raw(page);envelope=strict_json(held_raw);assert envelope['schema']=='bts.ks4523d.station.v1' and int_is(envelope['programBank']['revision'],1)
        assert int_is(envelope['activeRun']['revision'],0) and json_equal(envelope['activeRun']['operations'],[])
        # Real canceled/end-only on the current painted card does not switch.
        f,ray=aim_card(page,True,'right',held_raw);route0=page.evaluate('qaRouteTransitions.length')
        a=card_edge(page,'right',True,['selectstart'],ray);assert raw(page)==held_raw and page.evaluate('qaRouteTransitions.length')==route0
        b_end=card_edge(page,'right',False,['selectend'],ray,True)
        assert same_edge_source(a,b_end)
        denied=ready_frame(page,True,held_raw,f['serial'],after_time=b_end['actualRawRays'][-1]['time'])
        assert denied['session']==first['session'] and page.evaluate('qaRouteTransitions.length')==route0
        save('end-only-card-refused.json',{'before':f,'start':a,'end':b_end,'after':denied})
        # Both real sources acquire the old painted card; left success moves
        # to temporary. The right's old success/end must not be inherited.
        f,ray_right=aim_card(page,True,'right',held_raw);route0=page.evaluate('qaRouteTransitions.length')
        right_start=card_edge(page,'right',True,['selectstart'],ray_right)
        assert raw(page)==held_raw and page.evaluate('qaRouteTransitions.length')==route0
        g,ray_left=aim_card(page,True,'left',held_raw)
        left_start=card_edge(page,'left',True,['selectstart'],ray_left)
        assert right_start['actualRawRays'][0]['source']!=left_start['actualRawRays'][0]['source']
        assert raw(page)==held_raw and page.evaluate('qaRouteTransitions.length')==route0
        before=current_serial(page);assert raw(page)==held_raw and page.evaluate('qaRouteTransitions.length')==route0
        left_end=card_edge(page,'left',False,['select','selectend'],ray_left)
        assert same_edge_source(left_start,left_end)
        temp=ready_frame(page,False,held_raw,before,after_time=left_end['actualRawRays'][-1]['time'])
        page.screenshot(path=str(out/'temporary-xr.png'))
        changed=page.evaluate('n=>qaRouteTransitions.slice(n)',route0)
        assert route_changes(changed,'installed',None)
        # Aim the STILL HELD old source at the actual new painted opposite
        # card, so the stale release cannot pass merely by missing geometry.
        target_frame,stale_ray=aim_card(page,False,'right',held_raw,temp['serial']-1)
        stale=card_edge(page,'right',False,['select','selectend'],stale_ray)
        assert same_edge_source(right_start,stale)
        post=ready_frame(page,False,held_raw,target_frame['serial'],after_time=stale['actualRawRays'][-1]['time'])
        assert raw(page)==held_raw and temp['session']==post['session']==first['session'] and page.evaluate('n=>qaRouteTransitions.slice(n)',route0)==changed
        save('installed-to-temporary.json',{'before':f,'rightStart':right_start,'leftStart':left_start,'leftEnd':left_end,'matched':temp,'staleTargetFrame':target_frame,'staleRelease':stale,'afterStale':post,'routeChanges':changed})
        # Fresh successful same-source positive at newly painted temporary
        # card. Never call the app command or desktop placement button.
        # No movement/re-aim between stale negative and fresh positive:
        # independently observe the stationary exact current hotspot again,
        # then operate from the same actual raw reference ray/source.
        f=ready_frame(page,False,held_raw,post['serial']-1)
        ray=stale_ray;assert stationary_target(target_frame,f,ray)
        route0=page.evaluate('qaRouteTransitions.length');a=card_edge(page,'right',True,['selectstart'],ray);before=current_serial(page)
        assert raw(page)==held_raw and page.evaluate('qaRouteTransitions.length')==route0
        e=card_edge(page,'right',False,['select','selectend'],ray)
        assert same_edge_source(a,e) and same_edge_source(right_start,a) and all(near(x['matrix'],stale['actualRawRays'][0]['matrix'],1e-6) for x in a['actualRawRays']+e['actualRawRays'])
        final=ready_frame(page,True,held_raw,before,after_time=e['actualRawRays'][-1]['time'])
        changed=page.evaluate('n=>qaRouteTransitions.slice(n)',route0)
        assert raw(page)==held_raw and final['session']==first['session'] and route_changes(changed,None,'installed')
        save('temporary-to-installed.json',{'before':f,'start':a,'end':e,'matched':final,'routeChanges':changed})
        page.screenshot(path=str(out/'installed-restored-xr.png'))
        # Actual desktop post-render witness corroborates same world row
        # after ending XR. No desktop placement change.
        page.evaluate('qaXRSession.end()')
        page.wait_for_function("document.querySelector('.palace-vr-enter').textContent==='Enter VR'")
        stereo_witness['afterEnd']=page.evaluate('questEmu.stereoEnabled')
        save('stereo-config.json',stereo_witness);assert stereo_witness['afterEnd'] is True,stereo_witness
        q=wait(page,lambda q:q.get('ready') and near(q['custody']['placement']['row'],INST_ROW) and not q['pose']['readonly'],False)
        deadline=time.monotonic()+180;render=None
        while time.monotonic()<deadline:
            render=page.evaluate("""()=>{const e=document.querySelector('[data-wedge-render]');return e?JSON.parse(e.dataset.wedgeRender):null;}""")
            if render and near(render.get('native',{}).get('custody',{}).get('placement',{}).get('row'),INST_ROW) and render['native'].get('ready'):break
            page.wait_for_timeout(150)
        else:raise AssertionError('No post-XR actual desktop rendered installed witness')
        assert raw(page)==held_raw and not errors and not console_errors
        assert not page.evaluate('qaCardObserverErrors') and not page.evaluate('qaBrowserErrorEvents')
        all_changes=page.evaluate('n=>qaRouteTransitions.slice(n)',initial_route_base)
        assert len(all_changes)==2 and route_changes(all_changes[:1],'installed',None) and route_changes(all_changes[1:],None,'installed')
        actual_context=page.evaluate("""()=>{const w=globalThis.qaCardContextWitness;return w?{events:w.events.slice(),sameCanvas:w.canvas===qaRendererCanvas,connected:w.canvas.isConnected,sameContext:w.context===qaRendererContext&&w.canvas.getContext('webgl2')===w.context,healthy:!w.context.isContextLost()}:null;}""")
        assert actual_context=={'events':[],'sameCanvas':True,'connected':True,'sameContext':True,'healthy':True}
        save('context-events.json',actual_context)
        fixture['visitorFinal']=visitor_ui(page);assert fixture['visitorFinal']==visitor_expected
        assert fixture['apiRequests']==[{'url':world_url,'method':'GET'}]
        assert [(r['kind'],r['url'],r['method'],r['status'],r['fulfilled'],r['hasCookie'],r['hasAuthorization']) for r in fixture['handled']]==[('visitor-world',world_url,'GET',200,True,False,False)]
        assert fixture['responses']==[{'url':world_url,'method':'GET','status':200}]
        save('desktop-after-xr.json',{'audit':q,'render':render,'raw':held_raw})
        result.update({'verified':True,'stereoEmulation':True,'installedToTemporary':True,'temporaryToInstalled':True,'endOnlyRefused':True,'foreignPromptRefused':True,'staleSourceRefused':True,'rawSha256':hashlib.sha256(held_raw.encode()).hexdigest(),'bankRevision':1,'couponRevision':0,'scope':result['scope']+'; no accepted bond in this separate fixture'})
        save('result.json',result)
    finally:
        try:
            stereo_witness['finalObserved']=page.evaluate('globalThis.questEmu?.stereoEnabled??null')
            save('stereo-config.json',stereo_witness)
            save('events.json',page.evaluate('xrEvents'));save('raw-events.json',page.evaluate('qaCardRaw'))
            save('last-rendered-frames.json',page.evaluate('qaCardFrames.slice(-4)'))
            save('route-transitions.json',page.evaluate('qaRouteTransitions'));save('context-events-retained.json',page.evaluate('globalThis.qaCardContextWitness?.events??null'));save('observer-errors.json',page.evaluate('qaCardObserverErrors'));save('browser-error-events.json',page.evaluate('qaBrowserErrorEvents'));save('page-errors.json',errors);save('console-errors.json',console_errors);save('visitor-fixture.json',fixture)
            page.screenshot(path=str(out/'final-or-failed.png'))
        finally:
            try:context.close()
            finally:b.close()
