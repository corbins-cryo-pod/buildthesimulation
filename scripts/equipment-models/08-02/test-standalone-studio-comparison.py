"""Isolated queryless 08-02 studio PMREM matched visual evidence.
Two immutable built sources; actual headful Chrome, fresh contexts and origins,
ordinary view/theme controls only, no forced render, input/reducer writes or
pixel-quality threshold. A positive evidence result is NOT visual acceptance.
"""
import argparse,base64,hashlib,io,json,math,os,re,threading,time,traceback
from collections import Counter
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from PIL import Image,ImageChops,ImageStat
from playwright.sync_api import sync_playwright

ROUTE='/equipment-prototypes/08-02/current/'
DONOR='/equipment-prototypes/08-02/'
KEY='bts.instrument.08-02.session.v2'
SOURCE='50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c'
LIGHT={'baseline':'a2b0e658fb54f6e229e9b170a48481d06f710f6ec5a45b1961d2969def95dc96','candidate':'2d47df3a03c237b930b2094f44e3c4669e2184cf90788e8f082a3f5d2ebb3302'}
WARN='THREE.sigmaRadians, 0.045, is too large and will clip, as it requested 22 samples when the maximum is set to 20'
VIEWS=('threeQuarter','front','side','controls');THEMES=('light','dark')
VIEW={'width':1600,'height':1200}
SCENE_KEYS=('stage','gross','holderQuaternion','jawX','mouse','tip','tipLiftM','lifterQuaternion','focusKnobQuaternion','zoomKnobQuaternion','lcdRows','areaLight','viewName','viewFit')
STATE_KEYS=('phase','revision','apex','offset','grossOffset','turnDeg','manualDemand','optics','toolLifted','panel','program','programMemory','accepted','events','pending','sampleId')
INIT="""(()=>{const events=[],writes=[];globalThis.studioEvents=events;globalThis.studioSourceWrites=writes;
for(const kind of ['setItem','removeItem','clear']){const original=Storage.prototype[kind];Storage.prototype[kind]=function(...args){const result=Reflect.apply(original,this,args);
 if(this===localStorage&&(kind==='clear'||String(args[0])==='bts.instrument.08-02.session.v2'))writes.push({kind,key:kind==='clear'?null:String(args[0]),time:performance.now()});return result;};}
for(const kind of ['pointerdown','pointerup','click'])window.addEventListener(kind,e=>events.push({type:e.type,trusted:e.isTrusted,view:e.target?.closest?.('[data-view]')?.dataset.view??null,theme:!!e.target?.closest?.('[data-theme-toggle]'),time:performance.now()}),true);
})();"""
READ="""()=>{const a=window.wedgeAudit?.();if(!a?.scene)return null;
const c=document.querySelector('#scene canvas'),g=c?.getContext('webgl2');if(c&&g&&!window.studioCanvas){window.studioCanvas=c;window.studioGL=g;}
const b=c?.getBoundingClientRect(),s=c&&getComputedStyle(c);
return {url:location.href,theme:document.documentElement.dataset.theme,hidden:document.hidden,fonts:document.fonts.status,view:[innerWidth,innerHeight],dpr:devicePixelRatio,
 raw:localStorage.getItem('bts.instrument.08-02.session.v2'),sourceWrites:studioSourceWrites.slice(),audit:a,events:studioEvents.slice(),same:!!g&&c===window.studioCanvas&&g===window.studioGL,
 lost:g?.isContextLost()??null,rect:b?[b.left,b.top,b.width,b.height]:null,buffer:g?[g.drawingBufferWidth,g.drawingBufferHeight]:null,visible:!!c&&c.isConnected&&s.display!=='none'&&s.visibility==='visible',
 hit:!!b&&[.1,.3,.5,.7,.9].every(x=>[.1,.3,.5,.7,.9].every(y=>document.elementFromPoint(b.left+x*b.width,b.top+y*b.height)===c))};}"""
WITNESS="""()=>{const b=document.querySelector('#scene canvas').getBoundingClientRect();
const controls=Object.fromEntries(['power','mode','enter','manualZ','focusLeft','zoomRight'].map(k=>{const p=wedgeControlPoint(k);return [k,p?[p.x-b.left,p.y-b.top]:null];}));
return {tag:wedgeInventoryWitness(),controls};}"""
def sha(b):return hashlib.sha256(b).hexdigest()
def save(path,v):path.write_text(json.dumps(v,indent=2,allow_nan=False))
def known(x):return type(x) in (int,float) and math.isfinite(x)
def vector(x,n):return isinstance(x,list) and len(x)==n and all(known(y) for y in x)
def ready(s,url,view,theme,after=None):
    try:
        a=s['audit'];g=a['scene'];r=g['render'];fit=g['viewFit']
        if not isinstance(s['buffer'],list) or len(s['buffer'])!=2 or not vector(s['rect'],4) or min(s['rect'][2:])<=0 or not isinstance(fit['bounds'],list) or len(fit['bounds'])!=2 or not all(vector(v,3) for v in fit['bounds']) or not all(v<w for v,w in zip(*fit['bounds'])) or not known(fit['aspect']) or fit['aspect']<=0 or not known(fit['maximumNDC']) or not 0<=fit['maximumNDC']<.88:return False
        if not all(type(a[k]) is int and a[k]==0 for k in ('revision','accepted','events')) or not known(a['manualDemand']) or a['manualDemand']!=0 or r['lastPaintedPhase']!='reset':return False
        return s['url']==url and s['theme']==theme and s['hidden'] is False and s['fonts']=='loaded' and s['view']==[1600,1200] and s['dpr']==1 and s['same'] is True and s['lost'] is False and s['visible'] is True and vector(s['rect'],4) and all(type(x) is int and x>0 for x in s['buffer']) and s['raw'] is None and s['sourceWrites']==[] and a['leaseOwner'] is True and a['storageBlocked'] is False and a['graphicsLost'] is False and not a['startupFailure'] and a['phase']=='reset' and a['revision']==0 and a['accepted']==0 and a['events']==0 and a['pending'] is False and a['manualDemand']==0 and not a['unsavedInspection'] and g['cyclePoseReady'] is True and g['boardVisible'] is False and g['immersive'] is False and g['viewName']==view and g['viewFit']['maximumNDC']<.88 and r['finalPainted'] is True and r['graphicsLost'] is False and r['pendingDraw'] is False and type(r['frames']) is int and r['frames']>0 and (after is None or r['frames']>after) and a['now']>=a['readyAt']
    except (KeyError,TypeError,ValueError):return False
def cropbox(s):
    x,y,w,h=s['rect'];box=[math.ceil(x),math.ceil(y),math.floor(x+w),math.floor(y+h)]
    return box if w>0 and h>0 and 0<=box[0]<box[2]<=1600 and 0<=box[1]<box[3]<=1200 and s['hit'] is True else None
def source_state(s,w):
    a=s['audit'];g=a['scene']
    return {'state':{k:a[k] for k in STATE_KEYS},'scene':{k:g[k] for k in SCENE_KEYS},'buffer':s['buffer'],'cssSize':s['rect'][2:],'raw':s['raw'],'theme':s['theme'],'tag':w['tag'],'controls':w['controls']}
def matched_sources(a,b):
    if set(a)!=set(b):return False
    if any(a[k]!=b[k] for k in a if k!='controls'):return False
    if a['controls'].keys()!=b['controls'].keys():return False
    for k,x in a['controls'].items():
        y=b['controls'][k]
        if x is None and y is None:continue
        if not vector(x,2) or not vector(y,2) or math.dist(x,y)>1e-6:return False
    return True
def diagnostics_ok(label,data):
    return not data['errors'] and not data['outside'] and not data['requestFailures'] and not data['popups'] and data['warnings']==([WARN,WARN] if label=='baseline' else [])
def pixels(a,b):
    if a.size!=b.size or a.mode!='RGB' or b.mode!='RGB':raise ValueError('unmatched actual crop')
    n=a.width*a.height;diff=ImageChops.difference(a,b);stat=ImageStat.Stat(diff)
    # Measured, never compared to an invented pixel acceptance threshold.
    aa,bb=a.tobytes(),b.tobytes()
    return {'pixels':n,'differentPixels':sum(aa[i:i+3]!=bb[i:i+3] for i in range(0,len(aa),3)),'meanAbsRGB':stat.mean,'rmsRGB':stat.rms,'maxAbsRGB':[x[1] for x in diff.getextrema()]}
def pure():
    assert diagnostics_ok('baseline',{'errors':[],'outside':[],'requestFailures':[],'popups':[],'warnings':[WARN,WARN]})
    assert diagnostics_ok('candidate',{'errors':[],'outside':[],'requestFailures':[],'popups':[],'warnings':[]})
    for v in ([WARN],[],[WARN,WARN,'other']):assert not diagnostics_ok('baseline',{'errors':[],'outside':[],'requestFailures':[],'popups':[],'warnings':v})
    assert not diagnostics_ok('candidate',{'errors':[],'outside':[],'requestFailures':[],'popups':[],'warnings':[WARN]})
    state={'url':'loopback','theme':'light','hidden':False,'fonts':'loaded','view':[1600,1200],'dpr':1,'same':True,'lost':False,'visible':True,'rect':[10,20,600,400],'buffer':[600,400],'raw':None,'sourceWrites':[],
      'audit':{'leaseOwner':True,'storageBlocked':False,'graphicsLost':False,'startupFailure':None,'phase':'reset','revision':0,'accepted':0,'events':0,'pending':False,'manualDemand':0,'unsavedInspection':False,'now':50,'readyAt':10,
      'scene':{'cyclePoseReady':True,'boardVisible':False,'immersive':False,'viewName':'front','viewFit':{'maximumNDC':.85,'bounds':[[0,0,0],[1,1,1]],'aspect':1.5},'render':{'finalPainted':True,'graphicsLost':False,'pendingDraw':False,'frames':4,'lastPaintedPhase':'reset'}}}}
    assert ready(state,'loopback','front','light',3) and not ready(state,'loopback','side','light',3) and not ready(state,'loopback','front','light',4)
    import copy
    for k,v in [('buffer',[1]),('buffer',[False,4]),('raw','unexpected'),('sourceWrites',[{}]),('lost',True),('same',False),('rect',[0,0,0,1])]:
        assert not ready({**state,k:v},'loopback','front','light',3)
    for key,value in [('maximumNDC',-1),('maximumNDC',False),('aspect',0),('bounds',[[0,0,0],[1,1,0]])]:
        bad=copy.deepcopy(state);bad['audit']['scene']['viewFit'][key]=value;assert not ready(bad,'loopback','front','light',3)
    x={'rect':[.2,2.5,100.8,80.4],'hit':True};assert cropbox(x)==[1,3,101,82] and cropbox({**x,'hit':False}) is None
    a={'state':{'phase':'reset'},'controls':{'power':[1.,2.],'mode':None},'buffer':[100,100]}
    assert matched_sources(a,a) and not matched_sources(a,{**a,'buffer':[99,100]}) and not matched_sources(a,{**a,'controls':{'power':[1.01,2],'mode':None}})
    x=Image.new('RGB',(2,2),'black');y=x.copy();y.putpixel((0,0),(1,2,3));assert pixels(x,y)['differentPixels']==1
    assert pixels(x,x)['differentPixels']==0
    print('Pure exact matched-source, diagnostic, crop and pixel-report predicates PASS (no browser).')

class Owned:
    def __init__(self,public,label,out,data):
        self.log=(out/(label+'-server.log')).open('w');self.data=data;owner=self
        class Handler(SimpleHTTPRequestHandler):
            def parse_request(self):
                if not super().parse_request():return False
                if self.command!='GET' or any(k.lower() in ('cookie','authorization','proxy-authorization') for k in self.headers):
                    owner.data['errors'].append('server refused nonanonymous GET');self.send_error(403);return False
                return True
            def log_message(self,fmt,*args):print(fmt%args,file=owner.log,flush=True)
            def log_request(self,code='-',size='-'):
                super().log_request(code,size)
                if int(code)>=400:owner.data['errors'].append({'serverHTTP':int(code),'path':self.path})
        class Server(ThreadingHTTPServer):
            daemon_threads=False;block_on_close=True
            def handle_error(self,*args):owner.data['errors'].append(traceback.format_exc())
        try:self.server=Server(('127.0.0.1',4321 if label=='baseline' else 4322),partial(Handler,directory=str(public)))
        except BaseException:self.log.close();raise
        self.origin='http://127.0.0.1:'+str(self.server.server_port)
        def run():
            try:self.server.serve_forever()
            except BaseException:owner.data['errors'].append(traceback.format_exc())
        self.thread=threading.Thread(target=run,daemon=False);self.thread.start()
    def close(self):
        ok=self.thread.is_alive()
        if ok:self.server.shutdown()
        self.server.server_close();self.thread.join();self.log.close()
        return bool(ok and not self.thread.is_alive() and self.server.socket.fileno()==-1 and self.log.closed)

def run_one(browser,public,label,out,data,save_all):
    server=ctx=page=None;done=False;closed_pages=[];closed_context=[];watched=[]
    data.update(errors=[],warnings=[],outside=[],requestFailures=[],popups=[],requests=[],source=[],captures=[],closure={})
    try:
        server=Owned(public,label,out,data);origin=server.origin;url=origin+ROUTE;data['origin']=origin
        ctx=browser.new_context(viewport=VIEW,device_scale_factor=1,color_scheme='light',reduced_motion='reduce',service_workers='block')
        ctx.on('close',lambda _:closed_context.append(True))
        def watch(p):
            watched.append(p);p.on('close',lambda _:closed_pages.append(p))
            p.on('popup',lambda pop:data['popups'].append(pop.url))
            p.on('pageerror',lambda e:data['errors'].append({'pageerror':str(e)}))
            p.on('console',lambda m:data['warnings' if m.type in ('warning','warn') else 'errors'].append(m.text) if m.type in ('warning','warn','error') else None)
        def route(r):
            q=r.request;headers=q.all_headers();bad=any(k.lower() in ('cookie','authorization','proxy-authorization') for k in headers)
            data['requests'].append({'url':q.url,'method':q.method,'credentialPresent':bad})
            if q.method!='GET' or bad or not q.url.startswith(origin+'/'):data['outside'].append(q.url);r.abort()
            else:r.continue_()
        def finished(q):
            if q.url not in (origin+DONOR,origin+ROUTE+'studio-light.mjs'):return
            try:
                r=q.response();b=r.body();rec={'path':q.url[len(origin):],'status':r.status,'sha256':sha(b)}
                if rec['path']==DONOR:
                    m=re.search(rb'globalThis\.BTS_MODEL="data:model/gltf-binary;base64,([A-Za-z0-9+/=]+)"',b)
                    rec['glbSha256']=sha(base64.b64decode(m.group(1),validate=True)) if m else None
                data['source'].append(rec)
            except BaseException:data['errors'].append(traceback.format_exc())
        ctx.on('page',watch);ctx.route('**/*',route);ctx.on('requestfinished',finished)
        ctx.on('requestfailed',lambda r:data['requestFailures'].append({'url':r.url,'reason':r.failure}));ctx.on('response',lambda r:data['errors'].append({'http':r.status,'url':r.url}) if r.status>=400 else None)
        ctx.add_init_script(INIT);page=ctx.new_page();page.set_default_timeout(30000)
        assert page.goto(url,wait_until='domcontentloaded',timeout=180000).status==200
        page.evaluate('()=>document.fonts.ready.then(()=>true)')
        def wait(view,theme,after=None):
            end=time.monotonic()+180;last=None
            while time.monotonic()<end:
                last=page.evaluate(READ)
                if data['errors'] or data['outside'] or data['requestFailures']:raise AssertionError('actual browser diagnostics failed')
                if last and (last['lost'] is True or last['audit']['graphicsLost']):raise AssertionError('actual context lost')
                if ready(last,url,view,theme,after) and time.monotonic()<=end:return last
                page.wait_for_timeout(150)
            data['last']=last;raise AssertionError('actual natural current view did not settle')
        current=wait('threeQuarter','light')
        lock=page.evaluate("async k=>(await navigator.locks.query()).held.filter(x=>x.name===k)",KEY);assert len(lock)==1 and lock[0]['mode']=='exclusive';data['lease']=lock
        def act(view,theme,selector,kind):
            before=current;start=time.monotonic();page.locator(selector).click(timeout=30000)
            assert time.monotonic()-start<=30
            s=wait(view,theme,before['audit']['scene']['render']['frames'])
            events=s['events'][len(before['events']):]
            assert len([e for e in events if e['type']=='click' and e['trusted'] is True and (e['theme'] if kind=='theme' else e['view']==view)])==1
            return s
        for theme in THEMES:
            if theme=='dark':current=act('controls','dark','[data-theme-toggle]','theme')
            for view in VIEWS:
                if current['audit']['scene']['viewName']!=view:current=act(view,theme,'[data-view="'+view+'"]','view')
                page.locator('#scene canvas').scroll_into_view_if_needed(timeout=30000)
                before=wait(view,theme);w0=page.evaluate(WITNESS);box=cropbox(before);assert box is not None
                if view=='front':assert w0['tag']['visibleSamples']==9 and w0['tag']['widthCSS']>=85 and w0['tag']['heightCSS']>=22
                if view=='threeQuarter':assert w0['tag']['visibleSamples']==9 and w0['tag']['widthCSS']>=40
                tag=label+'-'+theme+'-'+view
                data['capturePending']={'name':tag,'before':before,'box':box};save_all()
                start=time.monotonic();png=page.screenshot(path=str(out/(tag+'.png')),timeout=60000);elapsed=time.monotonic()-start
                assert elapsed<=60 and len(png)>10000 and png.startswith(b'\x89PNG\r\n\x1a\n')
                after=wait(view,theme);w1=page.evaluate(WITNESS)
                assert box==cropbox(after) and before['rect']==after['rect'] and before['buffer']==after['buffer'] and before['raw']==after['raw'] and matched_sources(source_state(before,w0),source_state(after,w1))
                assert page.evaluate("async k=>(await navigator.locks.query()).held.filter(x=>x.name===k)",KEY)==lock
                image=Image.open(io.BytesIO(png)).convert('RGB');assert list(image.size)==[1600,1200]
                crop=image.crop(box);assert any(lo<hi for lo,hi in crop.getextrema());crop.save(out/(tag+'-canvas.png'))
                data['captures'].append({'name':tag,'theme':theme,'view':view,'viewportSHA256':sha(png),'canvasSHA256':sha((out/(tag+'-canvas.png')).read_bytes()),'box':box,'elapsed':elapsed,'sourceState':source_state(after,w1),'before':before,'after':after})
                data.pop('capturePending',None);save_all();current=after
        assert len(data['captures'])==8 and len(watched)==1
        final=wait('controls','dark');final_witness=page.evaluate(WITNESS)
        assert matched_sources(data['captures'][-1]['sourceState'],source_state(final,final_witness)) and final['sourceWrites']==[] and final['raw'] is None
        assert page.evaluate("async k=>(await navigator.locks.query()).held.filter(x=>x.name===k)",KEY)==lock
        data['final']=final
        sources={s['path']:s for s in data['source']};assert len(sources)==len(data['source'])==2
        assert sources[DONOR]['status']==200 and sources[DONOR]['glbSha256']==SOURCE
        assert sources[ROUTE+'studio-light.mjs']['status']==200 and sources[ROUTE+'studio-light.mjs']['sha256']==LIGHT[label]
        assert data['requests'] and all(x['method']=='GET' and not x['credentialPresent'] for x in data['requests'])
        done=True
    except BaseException:data['failure']=traceback.format_exc()
    finally:
        if ctx:
            try:ctx.close();data['closure']['context']=closed_context==[True] and len(watched)==len(closed_pages)==1 and all(p.is_closed() for p in watched) and not ctx.pages
            except BaseException:data['errors'].append(traceback.format_exc());data['closure']['context']=False
        if server:
            try:data['closure']['server']=server.close()
            except BaseException:data['errors'].append(traceback.format_exc());data['closure']['server']=False
        data['completed']=bool(done and data['closure']=={'context':True,'server':True} and diagnostics_ok(label,data));save_all()

def run(args):
    out=Path(args.artifacts);out.mkdir(parents=True,exist_ok=True)
    result={'verified':False,'visualQualityAccepted':False,'scope':'actual matched ordinary standalone software-render evidence only; no pixel-quality threshold or physical claim','baseline':{},'candidate':{},'browserCleanup':{}}
    save_all=lambda:save(out/'result.json',result);save_all()
    manager=pw=browser=None;closed=[]
    try:
        manager=sync_playwright();pw=manager.start();browser=pw.chromium.launch(executable_path=os.environ['CHROME_BIN'],headless=False,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        browser.on('disconnected',lambda _:closed.append(True));result['browserVersion']=browser.version;assert browser.version.startswith('159.')
        for label,public in [('baseline',args.baseline),('candidate',args.candidate)]:run_one(browser,Path(public).resolve(),label,out,result[label],save_all)
    except BaseException:result['failure']=traceback.format_exc()
    finally:
        if browser:
            try:browser.close();result['browserCleanup']['browser']=closed==[True] and not browser.is_connected()
            except BaseException:result['browserCleanup']['browser']=False;result['browserError']=traceback.format_exc()
        if pw:
            try:pw.stop();result['browserCleanup']['playwright']=True
            except BaseException:result['browserCleanup']['playwright']=False;result['driverError']=traceback.format_exc()
        elif manager:
            try:manager.__exit__(None,None,None)
            except BaseException:result['driverError']=traceback.format_exc()
        save_all()
    try:
        old,new=result['baseline'],result['candidate']
        assert old.get('completed') is True and new.get('completed') is True and result['browserCleanup']=={'browser':True,'playwright':True} and 'failure' not in result and diagnostics_ok('baseline',old) and diagnostics_ok('candidate',new)
        assert old['origin']!=new['origin'] # separate actual origins AND contexts
        assert next(x for x in old['source'] if x['path']==DONOR)==next(x for x in new['source'] if x['path']==DONOR)
        comparisons=[]
        for a,b in zip(old['captures'],new['captures']):
            assert (a['theme'],a['view'])==(b['theme'],b['view']) and matched_sources(a['sourceState'],b['sourceState'])
            with Image.open(out/(a['name']+'-canvas.png')) as x,Image.open(out/(b['name']+'-canvas.png')) as y:
                comparisons.append({'theme':a['theme'],'view':a['view'],**pixels(x,y)})
        assert len(comparisons)==8
        result['comparisons']=comparisons;result['verified']=True
    except BaseException:result['comparisonFailure']=traceback.format_exc();raise
    finally:save_all()

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--pure',action='store_true');p.add_argument('--baseline');p.add_argument('--candidate');p.add_argument('--artifacts');a=p.parse_args()
    if a.pure:pure()
    else:
        assert a.baseline and a.candidate and a.artifacts
        run(a)
