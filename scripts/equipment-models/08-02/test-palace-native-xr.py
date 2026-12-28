"""Actual IWER 2.9.0 software XR controller events; not a physical Quest.
Requires built dist and a locally bundled pinned IWER dependency, see workflow.
The opt-in audit is read-only actual nearest source rays/custody. No app action
or successful XR event is injected: only emulator controller trigger states.
"""
import argparse, json, os, time, shutil
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
p.add_argument('--base',default='http://127.0.0.1:4321')
p.add_argument('--artifacts',required=True)
args=p.parse_args()
out=Path(args.artifacts);out.mkdir(parents=True,exist_ok=True)
key='bts.instrument.08-02.session.v2'
url=args.base.rstrip('/')+'/simulations/crystal-palace/?route=bond&stop=4&graphics=fast&wedgeQA=1&wedgeXRQA=1'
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
globalThis.questEmu=new IWER.XRDevice(IWER.metaQuest3);
questEmu.installRuntime({forceInstall:true});
const req=navigator.xr.requestSession.bind(navigator.xr);
globalThis.xrEvents=[];globalThis.xrSessions=[];const sourceIds=new WeakMap();let nextSource=0;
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
def edge(page,hand,value,expected,cancel=False):
    n=page.evaluate('xrEvents.length')
    page.evaluate("""([hand,v,cancel])=>{const c=questEmu.controllers[hand];if(cancel)c.setButtonValueImmediate('trigger',v);else c.updateButtonValue('trigger',v);}""",[hand,int(value),cancel])
    page.wait_for_function('n=>xrEvents.length>n',arg=n,timeout=30000)
    page.wait_for_timeout(250)
    events=page.evaluate('n=>xrEvents.slice(n).filter(e=>e.kind.startsWith("select"))',n)
    assert [e['kind'] for e in events]==expected,events
    assert all(e['hand']==hand and e['frame'] and e['source'] for e in events),events
    return events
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
with sync_playwright() as pw:
    chrome=os.environ.get('CHROME_BIN') or shutil.which('google-chrome') or shutil.which('chromium')
    assert chrome
    b=pw.chromium.launch(executable_path=chrome,headless=False,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    context=b.new_context(viewport={'width':1100,'height':800})
    # Exact URLs, and only this disposable browser context. All other
    # resources use the actual built static server; no app code is replaced.
    context.on('request',observe_request);context.on('response',observe_response)
    context.route(world_url,lambda route:serve_fixture(route,'visitor-world'))
    context.route(peer_url,lambda route:serve_fixture(route,'inert-peer'))
    page=context.new_page();page.set_default_timeout(180000);errors=[];error_details=[];console_errors=[];phase='startup'
    def page_error(e,source='primary'):
        errors.append(str(e))
        error_details.append({'message':str(e),'stack':getattr(e,'stack',None),'monotonicS':time.monotonic(),'lastHarnessPhase':phase,'page':source})
    def console_error(message,source='primary'):
        if message.type=='error':
            console_errors.append({'message':message.text,'location':message.location,'monotonicS':time.monotonic(),'lastHarnessPhase':phase,'page':source})
    page.on('console',console_error)
    page.on('pageerror',page_error);page.add_init_script(script=code)
    try:
        page.goto(url,wait_until='domcontentloaded')
        wait(page,lambda q:q.get('ready') and q.get('custody',{}).get('mode')=='coupon' and not q['pose']['readonly'],False)
        fixture['visitorStartup']=visitor_ui(page)
        assert fixture['visitorStartup']==visitor_expected,fixture
        initial=page.evaluate("""()=>{const c=document.querySelector('.palace-stage > canvas'),gl=c?.getContext('webgl2');
          if(!c||!gl)return null;globalThis.qaRendererCanvas=c;globalThis.qaRendererContext=gl;globalThis.qaRendererParent=c.parentElement;
          globalThis.qaRendererWitnesses=[];globalThis.qaRendererEvents=[];
          for(const type of ['webglcontextlost','webglcontextrestored'])c.addEventListener(type,e=>qaRendererEvents.push({
            type,trusted:e.isTrusted,sameCanvas:e.target===c,contextLost:gl.isContextLost()}));
          return {connected:c.isConnected,contextIdentity:gl.canvas===c,healthy:!gl.isContextLost(),frameClearDefault:questEmu.frameClearEnabled===true};}""")
        assert initial and all(initial.values()),initial
        enter(page)
        # Real end-only on physical discrete button: not a power mutation.
        ray=aim(page,'power','right');before=raw(page)
        edge(page,'right',True,['selectstart']);edge(page,'right',False,['selectend'],True)
        assert raw(page)==before
        # Genuine positive event is the one that changes durable power.
        edge(page,'right',True,['selectstart']);assert raw(page)==before
        e=edge(page,'right',False,['select','selectend']);right_session=e[0]['session']
        wait(page,lambda q:q['custody']['couponSession']['setup']['power'] is True)
        assert run(page)['setup']['power'] is True
        # Actual overlapping triggers on physical ENTER and SAVE surfaces:
        # pre-acquired right ENTER must not confirm the later left dialogue.
        aim(page,'enter','right');aim(page,'keySave','left')
        bank0=wait(page,lambda q:q['custody']['program']['memory']['revision']>=0)['custody']['program']['memory']['revision']
        before=raw(page)
        edge(page,'right',True,['selectstart']);edge(page,'left',True,['selectstart'])
        assert raw(page)==before
        edge(page,'left',False,['select','selectend'])
        wait(page,lambda q:q['custody']['program']['screen']['dialog']=='save')
        pending=raw(page)
        edge(page,'right',False,['select','selectend'])
        assert raw(page)==pending
        q=wait(page,lambda q:q['custody']['program']['screen']['dialog']=='save')
        assert q['custody']['program']['memory']['revision']==bank0
        # Only left can confirm, through a fresh real ENTER ray and event.
        aim(page,'enter','left');edge(page,'left',True,['selectstart']);edge(page,'left',False,['select','selectend'])
        wait(page,lambda q:q['custody']['program']['screen']['dialog'] is None and q['custody']['program']['memory']['revision']==bank0+1)
        assert run(page)['revision']==0 and not run(page)['operations']
        page.evaluate('qaXRSession.end()');page.wait_for_function("document.querySelector('.palace-vr-enter').textContent==='Enter VR'")
        wait(page,lambda q:q.get('ready'),False)
        panel(page,['Seat inert coupon','Align first coupon pad']);pose(page,'reset',False)
        enter(page);aim(page,'semi','right')
        edge(page,'right',True,['selectstart']);pose(page,'search1',ready='releaseReady')
        edge(page,'right',False,['selectend'],True);pose(page,'reset')
        assert run(page)['revision']==0 and len(run(page)['operations'])==0
        # Re-entered session is a new generation even if the emulator reuses an input-source object.
        e=edge(page,'right',True,['selectstart']);assert e[0]['session']!=right_session
        pose(page,'search1',ready='releaseReady')
        edge(page,'right',False,['select','selectend']);pose(page,'loop')
        before=raw(page);aim(page,'semi','left')
        edge(page,'left',True,['selectstart']);edge(page,'left',False,['select','selectend'])
        assert raw(page)==before
        # Actual session end removes sources; it cannot commit a second edge.
        page.evaluate('qaXRSession.end()');page.wait_for_function("document.querySelector('.palace-vr-enter').textContent==='Enter VR'")
        pose(page,'reset',False);assert run(page)['revision']==0 and len(run(page)['operations'])==0
        # Separate actual graphics-loss boundary: capture the physical control,
        # then lose the real WebGL context before a successful release.
        panel(page,['Align first coupon pad']);pose(page,'reset',False)
        enter(page);aim(page,'semi','right')
        edge(page,'right',True,['selectstart']);pose(page,'search1',ready='releaseReady')
        preloss=run(page);phase='actual-loss-request'
        loss=page.evaluate("""key=>{const c=qaRendererCanvas,gl=qaRendererContext,layer=qaXRSession.renderState.baseLayer;
          const live=c.isConnected&&c.parentElement!==qaRendererParent&&c.getContext('webgl2')===gl&&layer.context===gl&&layer.context.canvas===c&&!gl.isContextLost();
          const ext=gl.getExtension('WEBGL_lose_context');if(!live||!ext)return {live,extension:!!ext,lost:false};
          globalThis.qaRendererLossExtension=ext;const eventsBefore=qaRendererEvents.length;
          globalThis.qaLossPhase='lose-context-requested';
          const frameClearBefore=questEmu.frameClearEnabled;
          ext.loseContext();const lost=gl.isContextLost(),eventsImmediately=qaRendererEvents.length;
          globalThis.qaLossPhase='actual-loss-before-queued-event';
          if(lost){
            // In the same task, after real GL loss and before the same actual
            // controller release. No healthy frame or loss event is skipped.
            globalThis.qaIwerLossClear={scope:'IWER 2.9.0 lost-context pre-callback clear workaround only',
              actualContextLost:lost,before:frameClearBefore,during:null,after:null,restoredAt:null,contextLostAtRestore:null};
            questEmu.frameClearEnabled=false;
            qaIwerLossClear.during=questEmu.frameClearEnabled;
          }
          // Same task, before the trusted loss event: request release via
          // real IWER controller input, never an app/DOM action. The runtime
          // may not emit select once its lost frame stream has stopped.
          const xrEventsBeforeRelease=xrEvents.length;
          questEmu.controllers.right.updateButtonValue('trigger',0);
          const envelope=JSON.parse(localStorage.getItem(key)),run=envelope.activeRun??envelope;
          return {live,extension:true,lost,eventsBefore,eventsImmediately,releaseRequested:true,immediateRevision:run.revision,
            immediateOperations:run.operations.length,xrEventsBeforeRelease,xrEventsAfterRelease:xrEvents.length,
            iwerFrameClear:qaIwerLossClear};}""",key)
        actual=loss['lost'];assert actual is True
        assert loss['live'] is True and loss['extension'] is True and loss['eventsBefore']==loss['eventsImmediately']==0,loss
        assert loss['releaseRequested'] is True and loss['immediateRevision']==preloss['revision']==0 and loss['immediateOperations']==0,loss
        frame_clear=loss['iwerFrameClear']
        assert frame_clear['actualContextLost'] is True and frame_clear['before'] is True and frame_clear['during'] is False and frame_clear['after'] is None,frame_clear
        phase='await-trusted-loss'
        page.wait_for_function("document.querySelector('.palace-stage').inert===true")
        page.wait_for_function("qaRendererEvents.some(e=>e.type==='webglcontextlost'&&e.trusted&&e.sameCanvas&&e.contextLost)")
        assert page.evaluate("qaRendererContext.isContextLost()") is True
        after=run(page);assert after['revision']==preloss['revision']==0 and not after['operations']
        assert after['events'][:len(preloss['events'])]==preloss['events']
        assert after['events'][len(preloss['events']):] and after['events'][-1]['action']=='cancel'
        assert after['setup']['phase']=='reset'
        assert len(after['events'])==len(preloss['events'])+1
        parked=raw(page);phase='trusted-loss-parked'
        # The actual context can be restored, but the interrupted Palace and
        # native input lease must stay retired. End the real IWER session
        # if it has not already ended, then restore the identical context.
        page.evaluate("()=>{globalThis.qaLossPhase='trusted-loss-session-end';if(!xrEvents.some(e=>e.kind==='end'&&e.session===xrSessions.indexOf(qaXRSession)))return qaXRSession.end();}")
        page.wait_for_function("qaRendererCanvas.parentElement===qaRendererParent&&qaRendererCanvas.getContext('webgl2')===qaRendererContext")
        phase='await-trusted-restore'
        page.evaluate("()=>{globalThis.qaLossPhase='restore-requested';qaRendererLossExtension.restoreContext();}")
        page.wait_for_function("qaRendererEvents.some(e=>e.type==='webglcontextrestored'&&e.trusted&&e.sameCanvas&&!e.contextLost)&&!qaRendererContext.isContextLost()")
        frame_clear=page.evaluate("qaRestoreIwerLossClear('trusted-context-restored')")
        assert frame_clear['before'] is True and frame_clear['during'] is False and frame_clear['after'] is True and frame_clear['restoredAt']=='trusted-context-restored' and frame_clear['contextLostAtRestore'] is False,frame_clear
        assert page.evaluate("document.querySelector('.palace-stage').inert===true") is True
        assert raw(page)==parked
        phase='successor-lease'
        peer=context.new_page()
        try:
            assert peer.context==context and page.context==context
            peer.on('pageerror',lambda e:page_error(e,'peer'))
            peer.on('console',lambda message:console_error(message,'peer'))
            peer_response=peer.goto(peer_url,wait_until='domcontentloaded')
            fixture['peer']={'status':peer_response.status if peer_response else None,
                             'origin':peer.evaluate('location.origin'),'title':peer.title()}
            assert fixture['peer']=={'status':200,'origin':origin,'title':'Inert lock peer'},fixture
            assert peer.evaluate("k=>navigator.locks.request(k,{mode:'exclusive',ifAvailable:true},lock=>!!lock)",key) is True
            assert raw(peer)==parked
        finally:peer.close()
        fixture['visitorFinal']=visitor_ui(page)
        (out/'visitor-fixture.json').write_text(json.dumps(fixture,indent=2))
        assert fixture['visitorFinal']==visitor_expected,fixture
        assert fixture['apiRequests']==[{'url':world_url,'method':'GET'}],fixture
        assert [(r['kind'],r['url'],r['method'],r['status'],r['fulfilled'],r['hasCookie'],r['hasAuthorization']) for r in fixture['handled']]==[
            ('visitor-world',world_url,'GET',200,True,False,False),('inert-peer',peer_url,'GET',200,True,False,False)],fixture
        assert fixture['responses']==[{'url':world_url,'method':'GET','status':200},{'url':peer_url,'method':'GET','status':200}],fixture
        (out/'console-errors.json').write_text(json.dumps(console_errors,indent=2))
        assert not errors,errors
        assert not console_errors,console_errors
        (out/'result.json').write_text(json.dumps({'scope':'IWER 2.9.0 actual software controller event runtime; no physical Quest','events':page.evaluate('xrEvents'),'initialRay':ray,'finalRun':run(page),'realContextLost':actual,'loss':loss,'rendererIdentity':page.evaluate('qaRendererWitnesses'),'rendererEvents':page.evaluate('qaRendererEvents'),'successorLease':True,'iwerFrameClear':frame_clear,'visitorFixture':fixture},indent=2))
        page.screenshot(path=str(out/'parked-context-loss.png'))
    finally:
        try:
            # Also restore the exact prior flag on any failure. Idempotent
            # after healthy restoration; no app action or error is suppressed.
            frame_clear_cleanup=page.evaluate("globalThis.qaRestoreIwerLossClear?.('failure-cleanup')??null")
            (out/'iwer-frame-clear.json').write_text(json.dumps(frame_clear_cleanup,indent=2))
            (out/'visitor-fixture.json').write_text(json.dumps(fixture,indent=2))
            (out/'console-errors.json').write_text(json.dumps(console_errors,indent=2))
            (out/'events.json').write_text(json.dumps(page.evaluate('xrEvents'),indent=2))
            (out/'errors.json').write_text(json.dumps(errors,indent=2))
            (out/'pageerror-details.json').write_text(json.dumps(error_details,indent=2))
            (out/'browser-error-events.json').write_text(json.dumps(page.evaluate("globalThis.qaBrowserErrorEvents??[]"),indent=2))
            (out/'renderer-witness.json').write_text(json.dumps(page.evaluate("()=>({identity:globalThis.qaRendererWitnesses??[],events:globalThis.qaRendererEvents??[]})"),indent=2))
        finally:
            try:context.close()
            finally:b.close()
