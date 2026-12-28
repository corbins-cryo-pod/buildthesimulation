"""Actual headful default Palace cold-start; no seeded storage or route.
Separate queryless desktop/narrow and read-only wedgeQA telemetry observations.
Run locally against complete production dist, never production backend.
"""
import argparse
import json
import os
from pathlib import Path
import shutil
import time
import traceback
from urllib.parse import urlsplit

PATH = '/simulations/crystal-palace/'
KEY = 'bts.instrument.08-02.session.v2'
SOURCE = '50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c'
ASSETS = {'palace-detail.glb', 'machines-grab.glb', 'forest-detail.glb', 'hall-reflections.hdr'}
GUEST = {'status':'Guest visit · Your changes stay in this visit.', 'signInHidden':False,
         'signOutHidden':True,'retryHidden':True,'useDraftHidden':True,'useSharedHidden':True,'ownerDraftKeys':[]}

# Exact authored neutral virtual coupon/empty programme, verified against the
# existing donor/session defaults and independently recorded initial Fast custody.
# These are expected fixture values, not a claim of a successful Balanced run.
NEUTRAL_COUPON = {'schema': 'bts.ks4523d-session.v2',
 'stationId': '08-02',
 'sampleId': 'package-fanout-01',
 'revision': 0,
 'padMap': {'schema': 'bts.wedge-pad-map.v1',
            'units': 'um',
            'coordinateFrame': 'package-local-z-up',
            'sampleId': 'package-fanout-01',
            'revision': 0,
            'history': [],
            'marginUm': 15,
            'pads': [{'id': 'PAD-A', 'netId': 'SENSE-1', 'centerUm': [0, 0, 0], 'sizeUm': [200, 180]},
                     {'id': 'PAD-B', 'netId': 'SENSE-1', 'centerUm': [500, 0, 0], 'sizeUm': [200, 180]}],
            'keepouts': [{'id': 'LID', 'minUm': [200, -50], 'maxUm': [300, 50], 'topUm': 115}]},
 'operations': [],
 'orientationWitnesses': [],
 'programWitnesses': [],
 'setup': {'power': False,
           'mounted': False,
           'ids': ['PAD-A', 'PAD-B'],
           'turnDeg': 90,
           'offset': [0, 0],
           'grossOffset': [0, 0],
           'apex': 160,
           'phase': 'reset',
           'panel': {'mode': 'semi',
                     'searchUm': [90, 90],
                     'channel': 0,
                     'resetHigh': False,
                     'light': False,
                     'clampOpen': False,
                     'stitchCount': 0,
                     'stitchPending': False},
           'manualDemand': 0,
           'optics': {'focusTick': 0, 'zoomTick': 0, 'pitchDeg': 0, 'yawDeg': 0, 'pivotLocked': True},
           'toolLifted': False},
 'events': []}
NEUTRAL_ACCESSORIES = {'schema': 'bts.palace-native-wedge-accessories.v1',
 'settings': {'focusTick': 0, 'zoomTick': 0, 'pitchDeg': 0, 'yawDeg': 0, 'pivotLocked': True},
 'toolProtected': False,
 'custody': 'Typed coupon station settings',
 'view': 'Source objective geometric inspection only; through-objective rendering and calibrated optics '
         'are not implemented in the Palace.',
 'observation': None}
EMPTY_PROGRAM = {'schema': 'bts.palace-native-wedge-program.v1',
 'status': 'editor',
 'available': True,
 'screen': {'config': {'schema': 'bts.ks4523d.program.v1',
                       'mode': 'standard',
                       'timeMode': None,
                       'tailMode': None,
                       'wires': [{'channels': [{'searchUm': 90,
                                                'powerHundredth': None,
                                                'timeTenth': None,
                                                'forceTenth': None},
                                               {'searchUm': 90,
                                                'powerHundredth': None,
                                                'timeTenth': None,
                                                'forceTenth': None}],
                                  'loopUm': 160,
                                  'tailTenth': None,
                                  'tearTenth': None}]},
            'cursor': {'screen': 'channel', 'wire': 0, 'channel': 0, 'field': 'powerHundredth'},
            'view': 'status',
            'dialog': None,
            'slot': 1,
            'sourceSlot': None},
 'memory': {'revision': 0, 'count': 0, 'slot': 1, 'slotRevision': None},
 'lcdRows': ['                    ',
             '                    ',
             '                    ',
             '                    '],
 'units': 'Source-informed raw display settings; no calibrated power, force, timing, weld quality or '
          'extra physical channels.',
 'custody': 'Instrument-owned memory, separate from the portable v2 workpiece. Read-only when another '
            'editor owns the station.'}
NEUTRAL_EVIDENCE = 'Inert virtual coupon. No measured assembly or evidence on the Phase III carrier.'
TEMP_ROW = [-5.591771887626027,-6.320887005019802,.34,.35,.71157,1.43,.9]

def safe_origin(origin):
    p=urlsplit(origin)
    return p.scheme=='http' and p.hostname in ('127.0.0.1','localhost','::1') and not (
        p.username or p.password or p.path or p.query or p.fragment)

def guest_response(method, url, expected, headers):
    if method!='GET': return 405, {'error':'Anonymous GET-only test fixture'}
    if url!=expected or headers.get('cookie') or headers.get('authorization'):
        return 403, {'error':'Anonymous GET-only test fixture'}
    return 200, {'role':'visitor','revision':0,'world':None,'savedAt':None,'serverTime':int(time.time()*1000)}

def exact(a,b):
    return json.dumps(a,sort_keys=True,separators=(',',':'))==json.dumps(b,sort_keys=True,separators=(',',':'))

def model_ok(d):
    if not isinstance(d,dict):return False
    placement=d.get('placement',{})
    if not isinstance(placement,dict):return False
    row=placement.get('row')
    return (d.get('schema')=='bts.palace-native-wedge-custody.v1' and d.get('stationId')=='08-02'
        and d.get('stationKey')=='palace.bench.v1.08-02' and d.get('modelSha256')==SOURCE
        and set(placement)=={'kind','row'} and placement.get('kind')=='native-phase-iii'
        and isinstance(row,list) and len(row)==7 and all(type(a) in (int,float) and abs(a-b)<1e-6 for a,b in zip(row,TEMP_ROW))
        and row[2:4]==[.34,.35] and abs(row[5]-row[6]-.53)<1e-7
        and d.get('mode')=='coupon' and d.get('isolatedFromPhaseIII') is True
        and exact(d.get('couponSession'),NEUTRAL_COUPON)
        and exact(d.get('accessories'),NEUTRAL_ACCESSORIES)
        and exact(d.get('program'),EMPTY_PROGRAM) and d.get('evidence')==NEUTRAL_EVIDENCE
        and set(d)=={'schema','stationId','stationKey','modelSha256','placement','mode','isolatedFromPhaseIII','couponSession','accessories','program','evidence'})

def source_ok(q):
    if not isinstance(q,dict) or q.get('ready') is not True or not model_ok(q.get('custody')):return False
    p=q.get('pose',{});ray=q.get('worldRays',{}).get('power',{});control=q.get('controls',{}).get('power')
    tag=p.get('visualSource',{}).get('identityPrint',{})
    def vec(v,n):return isinstance(v,list) and len(v)==n and all(type(x) in (int,float) and abs(x)<1e6 for x in v)
    return (p.get('visible') is True and p.get('readonly') is False and p.get('phase')=='reset'
        and p.get('holding','missing') is None and p.get('cycleOwner','missing') is None
        and all(p.get(k) is True for k in ('headReady','stageReady','grossReady','neutralHolder','accessoryReady','cycleReady'))
        and p.get('toolProtected') is False and p.get('releaseReady') is False
        and p.get('dryMotionRefusal','missing') is None and p.get('dryProgramRefusal','missing') is None
        and exact(p.get('optics'),NEUTRAL_ACCESSORIES['settings'])
        and exact(p.get('renderedAccessories'),{'focusCarriageMm':0,'pitchDeg':0,'yawDeg':0,
            'knobTurnDeg':{'focusLeft':0,'focusRight':0,'zoomLeft':0,'zoomRight':0},
            'lifterLeverTurnDeg':0,'headHeightMm':6.6})
        and tag.get('attachedToOriginal') is True and tag.get('sourceName')=='Enclosure • Muted porcelain enamel'
        and ray.get('surface')=='Power_Rocker' and vec(ray.get('origin'),3) and vec(ray.get('direction'),3)
        and abs(sum(v*v for v in ray['direction'])-1)<1e-9
        and vec(control,2) and all(0<=v<=1 for v in control)
        and (ray['origin'][0]-TEMP_ROW[0])**2+(ray['origin'][2]-TEMP_ROW[1])**2<9)

def render_ok(r, viewport, canvas):
    return (isinstance(r,dict) and r.get('profile')=='balanced' and r.get('scenery')=='loaded'
        and set(r.get('assets',[]))=={'palace','machines','forest'} and r.get('lightingLoaded') is True
        and all(type(r.get(k)) is int and r[k]>0 for k in ('calls','triangles','geometries','textures'))
        and type(r.get('nearbyDetail')) is int and r['nearbyDetail']>=0
        and r.get('viewport')==viewport and r.get('drawingBuffer')==canvas
        and all(type(x) is int and x>0 for x in viewport+canvas))

def self_test():
    from copy import deepcopy
    assert safe_origin('http://127.0.0.1:4321')
    for s in ('https://localhost','http://example.com','http://localhost/a','http://u@localhost','http://localhost?q=1'):
        assert not safe_origin(s)
    u='http://127.0.0.1:4321/api/palace/world'
    assert guest_response('GET',u,u,{})[0]==200
    for m in ('POST','PUT','PATCH','DELETE'):
        assert guest_response(m,u,u,{})[0]==405
    for h in ({'cookie':'x'},{'authorization':'x'}):
        assert guest_response('GET',u,u,h)[0]==403
    assert guest_response('GET',u+'?x',u,{})[0]==403
    r={'profile':'balanced','scenery':'loaded','assets':['palace','machines','forest'],'lightingLoaded':True,
       'calls':1,'triangles':2,'geometries':3,'textures':4,'nearbyDetail':5,'viewport':[1100,800],'drawingBuffer':[1033,566]}
    assert render_ok(r,[1100,800],[1033,566])
    for k,v in [('profile','fast'),('lightingLoaded',False),('assets',['palace','machines']),('triangles',0),('viewport',[1,2])]:
        q=deepcopy(r);q[k]=v;assert not render_ok(q,[1100,800],[1033,566])
    d={'schema':'bts.palace-native-wedge-custody.v1','stationId':'08-02','stationKey':'palace.bench.v1.08-02','modelSha256':SOURCE,
       'placement':{'kind':'native-phase-iii','row':TEMP_ROW},'mode':'coupon','isolatedFromPhaseIII':True,
       'couponSession':NEUTRAL_COUPON,'accessories':NEUTRAL_ACCESSORIES,'program':EMPTY_PROGRAM,'evidence':NEUTRAL_EVIDENCE}
    assert model_ok(d)
    for k,v in [('revision',1),('events',[{}]),('operations',[{}]),('programWitnesses',[{'calibrated':True}]),('orientationWitnesses',[{}])]:
        q=deepcopy(d);q['couponSession'][k]=v;assert not model_ok(q)
    q=deepcopy(d);q['placement']['row'][0]+=1;assert not model_ok(q)
    q=deepcopy(d);q['placement']['tableId']='custom:25';assert not model_ok(q)
    q=deepcopy(d);q['couponSession']['setup']['turnDeg']=0;assert not model_ok(q)
    q=deepcopy(d);q['program']['memory']['count']=1;assert not model_ok(q)
    q=deepcopy(d);q['program']['memory']['revision']=1;assert not model_ok(q)
    q=deepcopy(d);q['program']['memory']['slotRevision']=1;assert not model_ok(q)
    q=deepcopy(d);q['couponSession']['revision']=False;assert not model_ok(q)
    pose={'visible':True,'readonly':False,'phase':'reset','holding':None,'cycleOwner':None,
          'headReady':True,'stageReady':True,'grossReady':True,'neutralHolder':True,'accessoryReady':True,'cycleReady':True,
          'toolProtected':False,'releaseReady':False,'dryMotionRefusal':None,'dryProgramRefusal':None,
          'optics':NEUTRAL_ACCESSORIES['settings'],
          'renderedAccessories':{'focusCarriageMm':0,'pitchDeg':0,'yawDeg':0,
            'knobTurnDeg':{'focusLeft':0,'focusRight':0,'zoomLeft':0,'zoomRight':0},'lifterLeverTurnDeg':0,'headHeightMm':6.6},
          'visualSource':{'identityPrint':{'sourceName':'Enclosure • Muted porcelain enamel','attachedToOriginal':True}}}
    q={'ready':True,'custody':d,'pose':pose,'controls':{'power':[.4,.5]},'worldRays':{'power':{
       'surface':'Power_Rocker','origin':[-4.886506404674654,1.62,-5.502962437252477],
       'direction':[-.7249167367431344,-.46647005048505297,-.5068544335311247]}}}
    assert source_ok(q)
    for k in ('grossReady','neutralHolder','accessoryReady','cycleReady','headReady','stageReady'):
        bad=deepcopy(q);bad['pose'][k]=False;assert not source_ok(bad)
    for k,v in [('toolProtected',True),('releaseReady',True),('dryMotionRefusal',{}),('dryProgramRefusal',{})]:
        bad=deepcopy(q);bad['pose'][k]=v;assert not source_ok(bad)
    for direction in ([0,0,0],[2,0,0],[.1,.1,.1]):
        bad=deepcopy(q);bad['worldRays']['power']['direction']=direction;assert not source_ok(bad)
    bad=deepcopy(q);bad['pose']['optics']['focusTick']=1;assert not source_ok(bad)
    bad=deepcopy(q);bad['pose']['renderedAccessories']['knobTurnDeg']['zoomLeft']=10;assert not source_ok(bad)
    print('Pure fixture predicates passed; this is not browser evidence.')

SAMPLE = """key=>{const stage=document.querySelector('.palace-stage'),c=stage?.querySelector('canvas'),
  load=stage?.querySelector('.palace-loading'),menu=document.querySelector('.palace-destination select'),
  root=document.querySelector('[data-wedge-render]'),gl=c?.getContext('webgl2');
  const vis=e=>!!e&&!e.hidden&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none';
  const q=s=>document.querySelector(s),isHidden=s=>q(s)?.hidden??null;
  return {url:location.href,status:q('.palace-status')?.textContent,loadingHidden:load?.hidden??null,
    sameCanvas:window.btsBalancedRenderer?window.btsBalancedRenderer.canvas===c:null,
    sameContext:window.btsBalancedRenderer?window.btsBalancedRenderer.gl===gl:null,
    contextLost:gl?gl.isContextLost():null,losses:window.btsBalancedLosses,stageInert:stage?.inert??null,
    visible:vis(c),documentHidden:document.hidden,canvas:c?[c.width,c.height]:null,viewport:[innerWidth,innerHeight],
    locationEnabled:!!menu&&!menu.disabled&&vis(menu),
    garden:menu?.querySelector('optgroup[label="Garden paths"] option')?.textContent??null,
    instrument:menu?.querySelector('optgroup[label="Instrument register"] option[data-bench="08-02"]')?.textContent??null,
    retryVisible:vis(q('.palace-retry')),sceneryVisible:vis(q('.palace-scenery')),
    menuEnabled:!!q('.palace-command-enter')&&!q('.palace-command-enter').disabled,
    controlVisible:vis(q('.culture-strip [data-route="controls"]')),
    exportVisible:vis(q('.culture-strip [data-route="wedgeExport"]')),
    routeTitle:q('.culture-strip b')?.textContent??null,
    iframeCount:document.querySelectorAll('iframe[data-instrument="08-02"]').length,
    raw:localStorage.getItem(key),
    guest:{status:q('[data-world-status]')?.textContent,signInHidden:isHidden('[data-lab-signin]'),
      signOutHidden:isHidden('[data-signout]'),retryHidden:isHidden('[data-world-retry]'),
      useDraftHidden:isHidden('[data-use-draft]'),useSharedHidden:isHidden('[data-use-shared]'),
      ownerDraftKeys:Object.keys(localStorage).filter(k=>k.startsWith('palace.owner-draft.v1.'))},
    render:root?.dataset.wedgeRender?JSON.parse(root.dataset.wedgeRender):null,
    audit:root?.dataset.wedgeAudit?JSON.parse(root.dataset.wedgeAudit):null};}"""

def main(args):
    from playwright.sync_api import sync_playwright
    origin=args.base.rstrip('/')
    assert safe_origin(origin), 'Loopback HTTP only'
    out=Path(args.artifacts);out.mkdir(parents=True,exist_ok=True)
    viewport={'width':390,'height':844} if args.mode=='narrow' else {'width':1100,'height':800}
    diagnostic=args.mode=='telemetry'
    url=origin+PATH+('?wedgeQA=1' if diagnostic else '')
    expected_query={'wedgeQA':['1']} if diagnostic else {}
    from urllib.parse import parse_qs
    world=origin+'/api/palace/world'
    results={'verified':False,'mode':args.mode,'entryURL':url,'viewport':viewport,
        'budgetPerStageSeconds':args.stage_seconds,'softwareGL':True,'physicalQuest':False,
        'qualification':'Loopback static build, anonymous GET-only guest fixture; no live backend or owner, no instrument operation or physical measurement.',
        'timings':{},'samples':{},'requests':[],'responses':[],'fixture':[],'errors':[],'warnings':[]}
    started=time.monotonic()
    chrome=os.environ.get('CHROME_BIN') or shutil.which('google-chrome') or shutil.which('google-chrome-stable') or shutil.which('chromium')
    assert chrome and os.environ.get('BTS_HEADFUL')=='1','System Chrome and BTS_HEADFUL=1 required'
    def save():
        (out/'result.json').write_text(json.dumps(results,indent=2))
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=chrome,headless=False,args=[
            '--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        context=browser.new_context(viewport=viewport,device_scale_factor=1,accept_downloads=True)
        page=context.new_page()
        def fixture(route):
            req=route.request; headers=req.all_headers()
            status,body=guest_response(req.method,req.url,world,headers)
            results['fixture'].append({'method':req.method,'url':req.url,'status':status,'cookie':bool(headers.get('cookie')),
                                       'authorization':bool(headers.get('authorization')),'body':body})
            route.fulfill(status=status,headers={'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'},body=json.dumps(body))
        context.route(world,fixture)
        page.on('request',lambda req:results['requests'].append({'url':req.url,'method':req.method,'sec':time.monotonic()-started}))
        page.on('response',lambda r:results['responses'].append({'url':r.url,'status':r.status,'sec':time.monotonic()-started}))
        page.on('requestfailed',lambda r:results['errors'].append({'kind':'requestfailed','url':r.url,'error':r.failure}))
        page.on('pageerror',lambda e:results['errors'].append({'kind':'pageerror','message':str(e)}))
        def console(m):
            if m.type=='error': results['errors'].append({'kind':'console','message':m.text})
            elif m.type=='warning': results['warnings'].append(m.text)
        page.on('console',console)
        page.add_init_script("""window.btsBalancedLosses=0;
          window.addEventListener('webglcontextlost',e=>{if(e.isTrusted&&e.target.matches?.('.palace-stage > canvas'))window.btsBalancedLosses++;},true);""")
        def sample():return page.evaluate(SAMPLE,KEY)
        def clean(s):
            assert s['losses']==0 and s['contextLost'] is False and s['stageInert'] is False and not s['documentHidden'],s
            assert not s['retryVisible'] and not s['sceneryVisible'],s
            assert s['raw'] is None,'Fresh read-only visit must not write instrument bytes'
            assert (s['sameCanvas'] is None and s['sameContext'] is None) or (s['sameCanvas'] is True and s['sameContext'] is True),s
            assert 'graphics' not in parse_qs(urlsplit(s['url']).query),s['url']
            assert not results['errors'],results['errors']
            assert not [r for r in results['responses'] if r['status']>=400],results['responses']
        def stage(label,pred,deadline=None):
            begin=time.monotonic();end=deadline or begin+args.stage_seconds
            while time.monotonic()<end:
                s=sample();results['samples'][label]=s
                if s['losses'] or s['contextLost'] is True or s['stageInert'] is True or s['retryVisible'] or s['raw'] is not None or s['sameCanvas'] is False or s['sameContext'] is False:
                    raise AssertionError('Actual interrupted/failed startup: '+str(s))
                if pred(s) and time.monotonic()<=end:
                    clean(s)
                    results['timings'][label]={'stageSeconds':time.monotonic()-begin,'sinceNavigationSeconds':time.monotonic()-started}
                    save();return s
                page.wait_for_timeout(250)
            raise AssertionError('Stage deadline exceeded: '+label)
        def asset_success():
            return ASSETS.issubset({urlsplit(r['url']).path.rsplit('/',1)[-1] for r in results['responses'] if 200<=r['status']<300 and r['url'].startswith(origin+'/models/crystal-palace-vr/') and urlsplit(r['url']).path in {'/models/crystal-palace-vr/'+a for a in ASSETS}})
        def ready(s):
            return (s['loadingHidden'] is True and s['visible'] and s['locationEnabled'] and s['menuEnabled']
                and s['garden'] and s['instrument'] and s['guest']==GUEST and asset_success()
                and (not diagnostic or render_ok(s['render'],s['viewport'],s['canvas'])))
        def expect_route(s):
            q=parse_qs(urlsplit(s['url']).query)
            return (q==dict(expected_query,route=['bond'],stop=['4']) and s['controlVisible'] and s['exportVisible']
                and s['iframeCount']==0 and 'metric 4523D / temporary visit' in (s['routeTitle'] or '')
                and (not diagnostic or (render_ok(s['render'],s['viewport'],s['canvas'])
                     and source_ok(s['audit']) and source_ok(s['render'].get('native'))
                     and s['render']['nearbyDetail']>0 and s['audit']['custody']==s['render']['native']['custody'])))
        def painted(label,predicate):
            # Two genuine browser RAF callbacks after route/DOM readiness;
            # no synthetic events, rendering or application calls. Capture
            # witness only; downstream await still checks exact live state.
            before=sample();clean(before);assert predicate(before),before
            after=page.evaluate("""ms=>new Promise(resolve=>{
                const timer=setTimeout(()=>resolve(null),ms);
                requestAnimationFrame(a=>requestAnimationFrame(b=>{clearTimeout(timer);resolve([a,b]);}));
            })""",args.stage_seconds*1000)
            assert after and after[1]>after[0],after
            s=sample();clean(s);assert s['sameCanvas'] is True and s['sameContext'] is True and predicate(s),s
            results['samples'][label]=s;results['timings'][label]={'rafTimestampsMs':after,'sinceNavigationSeconds':time.monotonic()-started}
            save()
        def export(label):
            before=sample()['raw']
            with page.expect_download(timeout=args.stage_seconds*1000) as download:
                page.locator('.culture-strip [data-route="wedgeExport"]').click(timeout=args.stage_seconds*1000)
            file=download.value
            assert file.suggested_filename=='08-02-coupon-custody.json',file.suggested_filename
            d=json.loads(file.path().read_text())
            assert model_ok(d),d
            assert before is None and sample()['raw'] is None,'Read-only export changed instrument store'
            (out/f'{label}-custody.json').write_text(json.dumps(d,indent=2))
            return d
        try:
            save();started=time.monotonic()
            page.goto(url,wait_until='domcontentloaded',timeout=args.stage_seconds*1000)
            assert page.url==url,page.url
            stage('first-visible-ready-frame',ready,started+args.stage_seconds)
            assert page.url==url,page.url
            assert sample()['raw'] is None
            page.evaluate("""()=>{const canvas=document.querySelector('.palace-stage > canvas'),gl=canvas.getContext('webgl2');
                window.btsBalancedRenderer={canvas,gl};}""")
            painted('first-visible-frame-confirmed',ready)
            page.locator('.palace-stage > canvas').scroll_into_view_if_needed(timeout=args.stage_seconds*1000)
            page.locator('.palace-stage > canvas').screenshot(path=str(out/'cold-default.png'),timeout=args.stage_seconds*1000)
            clean(sample())
            select=page.locator('.palace-destination select')
            option=select.locator('optgroup[label="Instrument register"] option[data-bench="08-02"]')
            assert option.count()==1 and '08-02' in option.inner_text()
            value=option.get_attribute('value'); assert value
            select.select_option(value=value,timeout=args.stage_seconds*1000)
            stage('native-entry',expect_route)
            # Bank-export becoming visible witnesses the actual active native handle,
            # unlike route-strip markup alone which precedes asset acquisition.
            stage('native-editor',lambda s:expect_route(s) and page.locator('.culture-strip [data-route="wedgeProgramExport"]').is_visible())
            page.locator('.culture-strip [data-route="controls"]').click(timeout=args.stage_seconds*1000)
            page.get_by_role('button',name='Seat inert coupon',exact=True).wait_for(state='visible',timeout=args.stage_seconds*1000)
            page.screenshot(path=str(out/'native-controls.png'),timeout=args.stage_seconds*1000)
            page.get_by_role('button',name='Close instrument controls',exact=True).click(timeout=args.stage_seconds*1000)
            painted('native-entry-confirmed',expect_route)
            first=export('native-entry')
            page.locator('.palace-stage > canvas').screenshot(path=str(out/'native-entry.png'),timeout=args.stage_seconds*1000)
            garden=select.locator('optgroup[label="Garden paths"] option').filter(has_text='Garden · fern bank')
            assert garden.count()==1
            garden_value=garden.get_attribute('value');assert garden_value
            select.select_option(value=garden_value,timeout=args.stage_seconds*1000)
            def garden_ready(s):return (parse_qs(urlsplit(s['url']).query)==expected_query and
                  s['status']=='At Garden · fern bank.' and not s['controlVisible'] and ready(s)
                  and (not diagnostic or (s['audit'] is None and s['render'].get('native') is None)))
            stage('garden-visit',garden_ready)
            painted('garden-frame-confirmed',garden_ready)
            page.locator('.palace-stage > canvas').screenshot(path=str(out/'garden.png'),timeout=args.stage_seconds*1000)
            select.select_option(value=value,timeout=args.stage_seconds*1000)
            stage('native-return',expect_route)
            stage('native-return-editor',lambda s:expect_route(s) and page.locator('.culture-strip [data-route="wedgeProgramExport"]').is_visible())
            painted('native-return-confirmed',expect_route)
            assert export('native-return')==first,'Read-only visit changed native custody'
            page.locator('.palace-stage > canvas').screenshot(path=str(out/'native-return.png'),timeout=args.stage_seconds*1000)
            clean(sample())
            assert asset_success()
            assert len(results['fixture'])==1 and results['fixture'][0]['status']==200 and not results['fixture'][0]['cookie'] and not results['fixture'][0]['authorization']
            api=[r for r in results['requests'] if urlsplit(r['url']).path.startswith('/api/palace/')]
            assert [(r['url'],r['method']) for r in api]==[(world,'GET')],api
            assert sample()['guest']==GUEST
            assert not [w for w in results['warnings'] if w.startswith(('Palace lighting','Palace machines','Palace forest','Palace walkthrough','Palace exterior','Palace canopy shadows'))],results['warnings']
            results['verified']=True
        except BaseException:
            results['failure']=traceback.format_exc()
            save()
            try: page.screenshot(path=str(out/'failure.png'),timeout=20000)
            except Exception as e: results['failureScreenshotError']=str(e)
            raise
        finally:
            results['totalSeconds']=time.monotonic()-started
            save();context.close();browser.close()

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--base',default='http://127.0.0.1:4321')
    p.add_argument('--artifacts')
    p.add_argument('--mode',choices=['desktop','narrow','telemetry'],default='desktop')
    p.add_argument('--stage-seconds',type=int,choices=[180,300],default=180)
    p.add_argument('--self-test',action='store_true')
    a=p.parse_args()
    if a.self_test:self_test()
    else:
        if not a.artifacts:p.error('--artifacts required')
        main(a)
