"""Actual IWER 2.9.0 software XR controller events; not a physical Quest.
Requires built dist and a locally bundled pinned IWER dependency, see workflow.
The opt-in audit is read-only actual nearest source rays/custody. No app action
or successful XR event is injected: only emulator controller trigger states.
"""
import argparse, json, os, time, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
p.add_argument('--base',default='http://127.0.0.1:4321')
p.add_argument('--artifacts',required=True)
args=p.parse_args()
out=Path(args.artifacts);out.mkdir(parents=True,exist_ok=True)
key='bts.instrument.08-02.session.v2'
url=args.base.rstrip('/')+'/simulations/crystal-palace/?route=bond&stop=4&graphics=fast&wedgeQA=1&wedgeXRQA=1'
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
};'''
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
    return wait(page,lambda q:q.get('ready') and q.get('sessionVisible') and q.get('sourceCount',0)>=2 and 'power' in q.get('worldRays',{}))
with sync_playwright() as pw:
    chrome=os.environ.get('CHROME_BIN') or shutil.which('google-chrome') or shutil.which('chromium')
    assert chrome
    b=pw.chromium.launch(executable_path=chrome,headless=False,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    page=b.new_page(viewport={'width':1100,'height':800});page.set_default_timeout(180000);errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)));page.add_init_script(script=code)
    try:
        page.goto(url,wait_until='domcontentloaded')
        wait(page,lambda q:q.get('ready') and q.get('custody',{}).get('mode')=='coupon' and not q['pose']['readonly'],False)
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
        preloss=run(page)
        actual=page.evaluate("""()=>{const gl=document.querySelector('.palace-stage > canvas').getContext('webgl2');
          const ext=gl.getExtension('WEBGL_lose_context');if(!ext)return false;
          ext.loseContext();return gl.isContextLost();}""")
        assert actual is True
        page.wait_for_function("document.querySelector('.palace-stage').inert===true")
        after=run(page);assert after['revision']==preloss['revision']==0 and not after['operations']
        assert after['events'][:len(preloss['events'])]==preloss['events']
        assert after['events'][len(preloss['events']):] and after['events'][-1]['action']=='cancel'
        assert after['setup']['phase']=='reset'
        assert not errors,errors
        (out/'result.json').write_text(json.dumps({'scope':'IWER 2.9.0 actual software controller event runtime; no physical Quest','events':page.evaluate('xrEvents'),'initialRay':ray,'finalRun':run(page),'realContextLost':actual},indent=2))
        page.screenshot(path=str(out/'parked-context-loss.png'))
    finally:
        (out/'events.json').write_text(json.dumps(page.evaluate('xrEvents'),indent=2))
        (out/'errors.json').write_text(json.dumps(errors,indent=2))
        b.close()
