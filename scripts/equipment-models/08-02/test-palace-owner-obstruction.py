"""Separate live-owner placement observation in a disposable LOCAL Chrome context.

Uses the real Move instruments UI, nearest visible tooltip, trusted mouse/key
events, normal physics settlement and explicit Reset equipment. Never loads a
saved Furniture Studio draft, mutates app state/storage, touches a user profile,
or claims a planned position was actually achieved. Fails if real UI/graphics/
physics cannot produce the obstruction. No physical Quest/hardware claim.
"""
import argparse,json,os,shutil,time
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser()
parser.add_argument('--base',default='http://127.0.0.1:4321')
parser.add_argument('--artifacts',required=True)
args=parser.parse_args()
origin=args.base.rstrip('/')
assert urlparse(origin).hostname in ('127.0.0.1','localhost','::1') and urlparse(origin).scheme=='http', 'Use only the disposable local static site'
out=Path(args.artifacts);out.mkdir(parents=True,exist_ok=True)
key='bts.instrument.08-02.session.v2'
digest='50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c'
url=origin+'/simulations/crystal-palace/?route=bond&stop=4&graphics=fast&wedgeQA=1&wedgePlacement=installed'
result={'scope':'actual headful software pointer and live owner physics, disposable browser; no saved-draft application, physical Quest or hardware','verified':False}
(out/'result.json').write_text(json.dumps(result,indent=2))
errors=[];writes=[];notes=[]
watch="""
window.ownerMoveLosses=0;window.ownerMoveEvents=[];
window.addEventListener('webglcontextlost',e=>{window.ownerMoveLosses++;},true);
for(const type of ['pointerdown','pointerup','keydown','lostpointercapture']){
  window.addEventListener(type,e=>{
    if(e.target instanceof HTMLCanvasElement && e.target.closest('.palace-stage')){
      window.ownerMoveEvents.push({type,code:e.code??null,id:e.pointerId??null,trusted:e.isTrusted});
    }
  },true);
}
"""
def read(page):
    return page.evaluate("""()=>{const root=document.querySelector('[data-wedge-render]')??document.querySelector('[data-wedge-audit]'),s=document.querySelector('.palace-stage'),c=s?.querySelector(':scope > canvas');
      const read=k=>{try{return root?.dataset[k]?JSON.parse(root.dataset[k]):null}catch{return null}};
      return {audit:read('wedgeAudit'),render:read('wedgeRender'),losses:window.ownerMoveLosses,
        lost:c?.getContext('webgl2')?.isContextLost()===true,inert:s?.inert===true,
        status:document.querySelector('.palace-status')?.textContent??'',
        title:document.querySelector('.culture-strip b')?.textContent??'',
        subtitle:document.querySelector('.culture-strip span')?.textContent??'',
        routeVisible:!!document.querySelector('.culture-strip:not([hidden])'),
        controlsHidden:document.querySelector('.culture-strip [data-route="controls"]')?.hidden??true,
        tooltip:document.querySelector('.palace-part-tooltip:not([hidden])')?.textContent??'',
        context:[c?.width,c?.height],events:window.ownerMoveEvents};}""")
def healthy(q):
    assert q['losses']==0 and not q['lost'] and not q['inert'] and 'graphics context was interrupted' not in q['status'],('actual context unavailable',q)
    assert not errors,errors
    assert not writes,writes
def wait(page,description,predicate,seconds=180):
    deadline=time.monotonic()+seconds
    last=None
    while time.monotonic()<deadline:
        last=read(page);healthy(last)
        if predicate(last):
            notes.append({'check':description,'state':last})
            return last
        page.wait_for_timeout(200)
    raise AssertionError(f'{description} failed: {json.dumps(last)}')
def raw(page):return page.evaluate('key=>localStorage.getItem(key)',key)
def same_native(q,installed):
    a=q.get('audit');r=q.get('render')
    if not isinstance(a,dict) or not isinstance(r,dict) or not a.get('ready'):return False
    custody=a.get('custody') or {};p=a.get('pose') or {}
    n=r.get('native') or {};np=n.get('pose') or {}
    place=custody.get('placement') or {};row=place.get('row') or []
    if len(row)!=7 or custody.get('mode')!='coupon' or custody.get('modelSha256')!=digest:return False
    if not(p.get('visible') is True and p.get('readonly') is False and n.get('ready') and np.get('visible') is True and np.get('readonly') is False and n.get('custody')==custody):return False
    if not all(isinstance(r.get(k),int) and not isinstance(r[k],bool) and r[k]>0 for k in ('calls','triangles','geometries','textures','nearbyDetail')):return False
    if row[2:4]!=[.34,.35] or abs(row[5]-row[6]-.53)>1e-7:return False
    if installed:return place.get('mode')=='installed-owner' and place.get('tableId')=='custom:25' and abs(row[0]-9.26)<1e-6 and abs(row[1]-2.0217)<1e-6 and abs(row[4]+.11921)<1e-6
    return place.get('mode') is None and abs(row[0]+5.591771887626027)<1e-6 and abs(row[1]+6.320887005019801)<1e-6
def ready(page,installed):
    q=wait(page,'actual current and rendered '+('installed' if installed else 'temporary')+' metric claim',lambda q:same_native(q,installed))
    assert page.locator('iframe[data-instrument="08-02"]').count()==0
    return q['audit']
def blocked(page):
    q=wait(page,'settled actual installed owner refusal',lambda s:s['routeVisible'] and 'INSTALLED owner 4523D / blocked' in s['title'] and 'awaits settled' not in s['subtitle'] and any(k in s['subtitle'] for k in ('worktop','intersects','approach','reach','viewpoint')) and s['controlsHidden'] and s.get('audit') is None and isinstance(s.get('render'),dict) and s['render'].get('native') is None and s['render'].get('calls',0)>0)
    assert page.locator('iframe[data-instrument="08-02"]').count()==0
    assert page.locator('.culture-strip [data-route="wedgePlacement"]').is_visible()
    # If this read-only temporary lock cannot be granted after the settled
    # refusal, the actual source editor has not released custody.
    lease=page.evaluate('key=>navigator.locks.request(key,{ifAvailable:true,mode:"exclusive"},lock=>!!lock)',key)
    assert lease is True,'Blocked installed route still owns native editor lease'
    return q
def pixel(page,fraction):
    canvas=page.locator('.palace-stage > canvas').first
    canvas.scroll_into_view_if_needed()
    b=canvas.bounding_box();assert b
    x=b['x']+b['width']*fraction[0];y=b['y']+b['height']*fraction[1]
    return x,y
def choose_owner(page):
    register=page.locator('.palace-destination select')
    option=register.locator('option[data-bench="08-02"]');assert option.count()==1
    register.select_option(option.get_attribute('value'));healthy(read(page))
def shot(page,name):page.screenshot(path=str(out/(name+'.png')))
def save_evidence(page):
    (out/'observations.json').write_text(json.dumps(notes,indent=2))
    (out/'errors.json').write_text(json.dumps(errors,indent=2))
    (out/'excluded-network-writes.json').write_text(json.dumps(writes,indent=2))
    try:(out/'final-state.json').write_text(json.dumps(read(page),indent=2))
    except Exception:pass

with sync_playwright() as pw:
    chrome=os.environ.get('CHROME_BIN') or shutil.which('google-chrome') or shutil.which('chromium')
    assert chrome
    browser=pw.chromium.launch(executable_path=chrome,headless=False,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    context=browser.new_context(viewport={'width':1100,'height':800})
    page=context.new_page();page.set_default_timeout(180000);page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:writes.append(r.method+' '+r.url) if r.method in ('PUT','PATCH','POST','DELETE') and '/api/palace/' in r.url else None)
    page.add_init_script(watch)
    try:
        page.goto(url,wait_until='domcontentloaded')
        a=ready(page,True)
        assert page.evaluate("""()=>Object.keys(localStorage).filter(k=>k.startsWith('palace.owner-draft.')||k.startsWith('palace.furniture-studio.')).length""")==0
        assert raw(page) is None
        shot(page,'01-installed-original')
        # An actual durable journal action is a custody sentinel; no
        # synthetic deposit or saved programme in this isolated fixture.
        assert a['custody']['couponSession']['setup']['power'] is False
        page.mouse.click(*pixel(page,a['controls']['power']))
        a=wait(page,'actual power sentinel saved',lambda s:same_native(s,True) and s['audit']['custody']['couponSession']['setup']['power'] is True)['audit']
        saved=raw(page);assert saved and json.loads(saved)['setup']['power'] is True
        controls=a['controls']
        # Normal move mode exits the route. It may legitimately load the
        # distant garden; observe failure explicitly rather than hiding it.
        page.locator('.palace-target select').select_option('station')
        scenery=wait(page,'ordinary live movable room after leaving route',lambda s:not s['routeVisible'] and isinstance(s.get('render'),dict) and s['render'].get('scenery') in ('loaded','failed') and s['render'].get('calls',0)>0)
        result['leaveRouteScenery']=scenery['render']['scenery']
        assert raw(page)==saved
        # Candidate pointer rays from the original actual model location;
        # only a verified real whole-machine tooltip can authorize the grab.
        hit=None
        for name in ('gross','collar','power','semi','mouse','keySave','focusLeft','toolLifter'):
            if name not in controls:continue
            pos=pixel(page,controls[name]);page.mouse.move(*pos)
            deadline=time.monotonic()+3
            while time.monotonic()<deadline:
                q=read(page);healthy(q)
                if q['tooltip'].split('\n')[0]=='Manual wedge bonder':
                    hit={'name':name,'pixel':pos,'tooltip':q['tooltip']};break
                page.wait_for_timeout(120)
            if hit:break
        assert hit,'Could not identify actual owner 08-02 by its move-mode tooltip; do not issue blind physical move.'
        result['actualOwnerHit']=hit;shot(page,'02-owner-move-hover')
        start=len(read(page)['events'])
        page.mouse.down()
        wait(page,'real physical whole-owner pickup',lambda s:'Holding Manual wedge bonder' in s['status'],seconds=20)
        # Existing real Q/E control rotates a held physical instrument by
        # 10 degree increments. Geometry planning motivates this choice;
        # only actual post-settle refusal below can pass the test.
        page.keyboard.press('q');page.wait_for_timeout(1500)
        page.keyboard.press('q');page.wait_for_timeout(2500)
        healthy(read(page));shot(page,'03-owner-held-after-two-turns')
        page.mouse.up()
        released=wait(page,'real physical release',lambda s:'Released Manual wedge bonder' in s['status'],seconds=20)
        events=released['events'][start:]
        assert sum(e['type']=='pointerdown' and e['trusted'] for e in events)==1,events
        assert sum(e['type']=='keydown' and e['trusted'] and e['code']=='KeyQ' for e in events)==2,events
        assert sum(e['type']=='pointerup' and e['trusted'] for e in events)==1,events
        result['actualMoveEvents']=events
        # This is the same live document; choose the actual registry
        # station, not a navigation/reload that discards guest movements.
        choose_owner(page)
        b=blocked(page);result['actualRefusal']=b['subtitle'];assert raw(page)==saved
        shot(page,'04-installed-actual-obstruction')
        page.locator('.culture-strip [data-route="wedgePlacement"]').click()
        ready(page,False);assert raw(page)==saved
        shot(page,'05-explicit-temporary-coupon')
        page.locator('.culture-strip [data-route="wedgePlacement"]').click()
        again=blocked(page);assert again['subtitle']==b['subtitle'];assert raw(page)==saved
        shot(page,'06-return-still-obstructed')
        # The existing explicit reset restores all owner equipment to its
        # approved original arrangement in THIS isolated guest visit only.
        page.locator('.palace-reset').click()
        # Revisit via the actual instrument registry; if needed choose the
        # clearly labeled explicit temporary then installed placement before
        # examining the final certificate.
        choose_owner(page)
        page.locator('.culture-strip [data-route="wedgePlacement"]').click()
        ready(page,False)
        page.locator('.culture-strip [data-route="wedgePlacement"]').click()
        ready(page,True);assert raw(page)==saved
        shot(page,'07-restored-approved-installed')
        healthy(read(page))
        assert page.evaluate("""()=>Object.keys(localStorage).filter(k=>k.startsWith('palace.owner-draft.')||k.startsWith('palace.furniture-studio.')).length""")==0
        result.update(verified=True,rawJournalPreserved=True,actualEditorReleasedOnBlocked=True,explicitTemporaryThenBlockedReturn=True,explicitResetRecertified=True,physicalQuestVerified=False)
    except BaseException as e:
        result['failure']=str(e)
        try:shot(page,'failure')
        except Exception:pass
        raise
    finally:
        (out/'result.json').write_text(json.dumps(result,indent=2))
        save_evidence(page);context.close();browser.close()
