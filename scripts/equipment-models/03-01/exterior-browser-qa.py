#!/usr/bin/env python3
"""Prospective actual Chromium comparison for BJD authored exterior only.
Run the unchanged V5 browser-qa.py independently too, against refined default.
No physical instrument, OEM dimensions, deposition, operation or validation.
"""
import argparse, functools, hashlib, http.server, json, pathlib, threading, math
from playwright.sync_api import sync_playwright
from PIL import Image
STORE='bts.equipment.03-01.cold-witness.v1'
MODEL='a249afcf5cb5c7ad90d58d2efc2847404da54ebce53e496b0765f1e6c329074a'
SOLVER='9b53273379937229867c6d436aad17efc0a5cb9cd4c6a239a5b63b6fa9d9cf6b'
VIEWS=['front','rear','side','quarter','overview']
WHOLE_ZOOM=.95**4 # one real +400 wheel event, same in both modes; no per-object fit
MACROS={'rack':1.45,'module':.3375,'cabinet':.85,'chamber':.60}
PATH='/equipment/03-01/current/'
def dig(b):return hashlib.sha256(b).hexdigest()
def audit(p):return p.evaluate('window.bts0301Audit()')
def settled(p,writer=True):
    p.wait_for_function('(want)=>{const a=window.bts0301Audit?.();return !!(a&&a.sourceOK&&a.healthy&&a.frameCount>0&&!a.transition&&a.writer===want)}',arg=writer,timeout=20000)
    return audit(p)
def near(a,b,tol=1e-9):return len(a)==len(b) and all(abs(x-y)<=tol for x,y in zip(a,b))
def wait_draw(p,n):
    p.wait_for_function('(n)=>window.bts0301Audit?.().frameCount>n',arg=n,timeout=20000);return settled(p)
def view(p,name):
    before=audit(p)['frameCount'];control=p.locator('button[data-view="'+name+'"]')
    # An active viewport also carries data-view for its label CSS. Target
    # the sole actual button, not the selected viewport or a synthetic event.
    assert control.count()==1 and control.evaluate('(e,name)=>e.tagName==="BUTTON"&&e.dataset.view===name',name),name
    control.click();p.locator('#viewport').scroll_into_view_if_needed()
    a=wait_draw(p,before);assert a['inspection']['view']==name;return a
def mode(p,name):
    before=audit(p);p.locator('[data-exterior="'+name+'"]').click();a=wait_draw(p,before['frameCount'])
    assert a['exterior']['mode']==name and a['raw']==before['raw'] and a['state']==before['state'] and a['source']['body']==before['source']['body']
    assert a['source']['cover']==before['source']['cover'] and a['inspection']['position']==before['inspection']['position']
    return a
def label_mode(p,on):
    button=p.locator('#labels-toggle')
    if (button.get_attribute('aria-pressed')=='true')!=on:
        before=audit(p)['frameCount'];button.click();wait_draw(p,before)
def click(p,selector):
    p.locator(selector).click();return settled(p)
def click_target(p,key,category='targets',finish=True):
    a=audit(p);pt=a[category][key];box=p.locator('#canvas').bounding_box()
    assert pt['inside'],(key,pt)
    p.mouse.click(box['x']+pt['x'],box['y']+pt['y'])
    return settled(p) if finish else audit(p)
def label_stats(p):
    return p.evaluate("""()=>{const v=document.querySelector('#viewport').getBoundingClientRect();return [...document.querySelectorAll('#labels .tag')].map(e=>{const b=e.getBoundingClientRect();return {text:e.textContent,fontPx:parseFloat(getComputedStyle(e).fontSize),x:b.x-v.x,y:b.y-v.y,w:b.width,h:b.height,inside:b.left>=v.left&&b.right<=v.right&&b.top>=v.top&&b.bottom<=v.bottom}})}""")
def metric_layout(p):
    return p.evaluate("""()=>{const v=document.querySelector('#viewport'),c=document.querySelector('#canvas'),r=v.getBoundingClientRect(),q=c.getBoundingClientRect();
      const rr=e=>{const b=e.getBoundingClientRect();return {left:b.left,top:b.top,right:b.right,bottom:b.bottom,width:b.width,height:b.height,docLeft:b.left+scrollX,docTop:b.top+scrollY,docRight:b.right+scrollX,docBottom:b.bottom+scrollY}};
      const vs=rr(v),cs=rr(c),adjacent=[];
      for(const sel of ['.mast','.notice','#authority','.viewer-panel .section-head','.model-modes','.views','.viewer-note','.controls','.optics','.ledger','.documentation','footer']){
        const e=document.querySelector(sel);if(!e)continue;const a=e.getBoundingClientRect();adjacent.push({selector:sel,rect:rr(e),overlap:a.width>0&&a.height>0&&a.right>r.left&&a.left<r.right&&a.bottom>r.top&&a.top<r.bottom});
      }
      const hits=[];for(const y of [.02,.50,.98])for(const x of [.02,.50,.98]){const px=r.left+x*r.width,py=r.top+y*r.height,top=document.elementFromPoint(px,py);hits.push({x:px,y:py,topId:top?.id??null,tag:top?.tagName??null,inside:!!top&&v.contains(top)});}
      return {viewport:vs,canvas:cs,adjacent,hits,scrollX,scrollY,innerWidth,innerHeight,dpr:devicePixelRatio,
        client:[c.clientWidth,c.clientHeight],backing:[c.width,c.height],computed:[getComputedStyle(c).width,getComputedStyle(c).height],
        canvasVisible:getComputedStyle(c).visibility==='visible',elementOwned:hits.every(h=>h.inside),noAdjacentOverlap:adjacent.every(a=>!a.overlap)};
    }""")
def require_metric(d):
    exact={'left':0,'top':0,'right':1600,'bottom':1200,'width':1600,'height':1200,'docLeft':0,'docTop':0,'docRight':1600,'docBottom':1200}
    assert d['viewport']==exact and d['canvas']==exact,(d['viewport'],d['canvas'])
    assert d['dpr']==1 and d['client']==[1600,1200] and d['backing']==[1600,1200] and d['computed']==['1600px','1200px'],d
    assert d['scrollX']==0 and d['scrollY']==0 and d['canvasVisible'] and d['elementOwned'] and d['noAdjacentOverlap'] and len(d['hits'])==9,d
def width_stats(p):
    return p.evaluate("""()=>{const r=document.documentElement,b=document.body;return {innerWidth,innerHeight,rootClientWidth:r.clientWidth,rootScrollWidth:r.scrollWidth,bodyClientWidth:b.clientWidth,bodyScrollWidth:b.scrollWidth,scrollX,scrollY,exactNoOverflow:r.clientWidth===r.scrollWidth&&b.scrollWidth<=r.clientWidth&&scrollX===0}}""")
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--public',type=pathlib.Path,required=True);ap.add_argument('--out',type=pathlib.Path,required=True);ap.add_argument('--chrome',required=True);ap.add_argument('--revision',required=True);ap.add_argument('--headful',action='store_true');args=ap.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    root=args.public/'equipment/03-01'
    assert dig((root/'bjd-1800-witness.glb').read_bytes())==MODEL and dig((root/'solver.mjs').read_bytes())==SOLVER
    requests=[]
    class Server(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a):pass
        def do_GET(self):requests.append(self.path);super().do_GET()
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Server,directory=str(args.public.resolve())))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{srv.server_port}{PATH}'
    result={'revision':args.revision,'mode':'actual headful software WebGL comparison, photo-observed exterior vs exact source; no physical instrument or XR','source':{'modelSha256':MODEL,'solverSha256':SOLVER,'exteriorSha256':dig((root/'current/exterior.mjs').read_bytes())},'captures':[],'actions':[],'pageErrors':[],'consoleErrors':[],'requests':requests}
    def log(step,a,extra=None):
        r={'step':step,'audit':a}
        if extra is not None:r['extra']=extra
        result['actions'].append(r)
    def open_page(ctx,name):
        p=ctx.new_page();p.on('pageerror',lambda er:result['pageErrors'].append({'page':name,'error':str(er)}));p.on('console',lambda m:result['consoleErrors'].append({'page':name,'text':m.text}) if m.type=='error' else None)
        p.goto(url,wait_until='networkidle');p.evaluate('document.fonts.ready');return p
    def image_cap(p,name,*,metric=True,span=None,zoom=1,macro=False,full=False,known_clip=False,supplement=False):
        p.evaluate('document.fonts.ready');p.locator('#viewport').scroll_into_view_if_needed()
        if metric:p.evaluate('window.scrollTo(0,0)')
        a=audit(p);info=a['inspection'];labs=label_stats(p);f=args.out/(name+'.png');layout=metric_layout(p) if metric else None
        if metric:
            # Before capture, retain exact layout proof. No screenshot crop or
            # resize; the entire owned viewport must already be an integral rect.
            result.setdefault('metricAttempts',[]).append({'file':f.name,'layout':layout,'camera':info,'mode':a['exterior']['mode']})
            require_metric(layout);p.locator('#viewport').screenshot(path=str(f),animations='disabled')
        else:p.screenshot(path=str(f),full_page=full,animations='disabled')
        with Image.open(f) as im:
            w,h=im.size;assert len(im.convert('RGB').resize((80,80)).getcolors(6400) or [])>20
        record={'file':f.name,'sha256':dig(f.read_bytes()),'width':w,'height':h,'mode':a['exterior']['mode'],'theme':p.evaluate('getComputedStyle(document.documentElement).getPropertyValue("--paper").trim()'),'camera':info,'scene':a['exterior'],'labels':labs,'metricCanvas':metric,'sourceBody':a['source']['body'],'sourceCover':a['source']['cover'],'sequence':a['state']['sequence'],'layoutBefore':layout,'layoutAfter':metric_layout(p) if metric else None,'knownClippedOverview':known_clip,'commonWholeBodySupplement':supplement,
                'effectiveVerticalSpanM':(info['top']-info['bottom'])/info['zoom'],'effectiveHorizontalSpanM':(info['right']-info['left'])/info['zoom']}
        result['captures'].append(record)
        if metric:
            require_metric(record['layoutAfter'])
            assert (w,h)==(1600,1200) and info['drawingBuffer']==[1600,1200] and info['canvas']['width']==1600 and info['canvas']['height']==1200,(name,record)
            assert abs(info['zoom']-zoom)<1e-12 and abs(info['top']-info['bottom']-span)<1e-10 and abs(info['right']-info['left']-span*4/3)<1e-10,(name,info)
            assert abs(record['effectiveVerticalSpanM']-span/zoom)<1e-10 and abs(record['effectiveHorizontalSpanM']-span*4/3/zoom)<1e-10,record
            post=audit(p)['inspection'];assert post['projection']==info['projection'] and post['worldInverse']==info['worldInverse'] and post['zoom']==info['zoom'],(name,post,info)
        if macro:
            assert labs and all(x['fontPx']>=14 and x['inside'] for x in labs),(name,labs)
            for i,x in enumerate(labs):
                for y in labs[i+1:]:assert x['x']+x['w']<=y['x'] or y['x']+y['w']<=x['x'] or x['y']+x['h']<=y['y'] or y['y']+y['h']<=x['y'],(name,x,y)
        return record
    def same_camera(a,b):
        # OrbitControls spherical round-trip produces sub-picometre IEEE-754
        # residuals even for the original prescribed camera. Require same
        # projection and target; record actual matrices in each capture.
        for key in ['view','zoom','left','right','top','bottom','drawingBuffer']:
            assert a[key]==b[key],(key,a[key],b[key])
        for key in ['position','target','projection','worldInverse']:
            assert near(a[key],b[key],1e-12),(key,a[key],b[key])
        result.setdefault('cameraComparisons',[]).append({'view':a['view'],'positionResidualM':max(abs(x-y) for x,y in zip(a['position'],b['position'])),'targetResidualM':max(abs(x-y) for x,y in zip(a['target'],b['target'])),'projectionResidual':max(abs(x-y) for x,y in zip(a['projection'],b['projection'])),'worldInverseResidual':max(abs(x-y) for x,y in zip(a['worldInverse'],b['worldInverse']))})
    def zoom_whole(p):
        a=view(p,'overview');assert a['inspection']['zoom']==1
        p.evaluate('window.scrollTo(0,0)');require_metric(metric_layout(p));before=a['inspection']
        box=p.locator('#canvas').bounding_box();p.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2);p.mouse.wheel(0,400)
        p.wait_for_function('window.bts0301Audit?.().inspection?.zoom<1',timeout=20000);a=settled(p)
        assert abs(a['inspection']['zoom']-WHOLE_ZOOM)<1e-12 and near(a['inspection']['position'],before['position'],1e-12) and near(a['inspection']['target'],before['target'],1e-12),a['inspection']
        return a
    try:
      with sync_playwright() as p:
        b=p.chromium.launch(executable_path=args.chrome,headless=not args.headful,args=['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        result['browserVersion']=b.version
        mc=b.new_context(viewport={'width':1920,'height':1440},device_scale_factor=1,color_scheme='light',accept_downloads=True)
        pg=open_page(mc,'matched-actual');a=settled(pg)
        assert a['source']['sha']==MODEL and a['source']['triangles']==7484 and a['source']['witnessObjects']==1 and a['exterior']['mode']=='refined' and a['raw'] is None
        # Actual CSS test fixture fixes only the canvas size. Camera math, model,
        # controls, rendering, source bits and journal remain production code.
        metric_style=pg.add_style_tag(content="""html,body{margin:0!important;padding:0!important;min-width:0!important}
          .mast,.notice,#authority,.viewer-panel>.section-head{display:none!important}
          main{width:1600px!important;max-width:none!important;margin:0!important;padding:0!important}
          .workspace{display:block!important;width:1600px!important;margin:0!important;padding:0!important;gap:0!important}
          .viewer-panel{width:1600px!important;max-width:none!important;border:0!important;margin:0!important;padding:0!important}
          #viewport{width:1600px!important;height:1200px!important;max-width:none!important;flex:none!important;margin:0!important;border:0!important;padding:0!important}
          #canvas{width:1600px!important;height:1200px!important;border:0!important;margin:0!important;padding:0!important}
        """)
        pg.wait_for_function("()=>{const c=document.querySelector('#canvas');return c.clientWidth===1600&&c.clientHeight===1200&&c.width===1600&&c.height===1200}")
        pg.evaluate('window.scrollTo(0,0)');first_layout=metric_layout(pg);result['initialMetricLayout']=first_layout;require_metric(first_layout)
        label_mode(pg,False)
        original={};refined={};whole={}
        for name,records in [('source',original),('refined',refined)]:
            a=mode(pg,name);assert a['raw'] is None and a['state']['sequence']==0
            assert len(a['exterior']['replacedSourcePrimitives'])==11
            assert all(x['visible']==(name=='source') for x in a['exterior']['replacedSourcePrimitives'])
            for v in VIEWS:
                view(pg,v);c=image_cap(pg,'metric-'+name+'-'+v,span=1.90,known_clip=(v=='overview'));records[v]=c['camera']
            zoom_whole(pg);c=image_cap(pg,'metric-'+name+'-overview-whole',span=1.90,zoom=WHOLE_ZOOM,supplement=True);whole[name]=c['camera']
            log('closed matched metric '+name,audit(pg))
        for v in VIEWS:same_camera(original[v],refined[v])
        same_camera(whole['source'],whole['refined'])
        assert near(whole['source']['position'],original['overview']['position'],1e-12) and near(whole['source']['target'],original['overview']['target'],1e-12)
        for v,pos in [('front',[.07,.83,3]),('rear',[.07,.83,-3]),('side',[3,.83,-.015]),('quarter',[1.87,.83,2.385]),('overview',[1.8,1.95,2.5])]:
            assert near(original[v]['position'],pos,1e-12),(v,original[v]['position'])
        # Same camera and label condition for both visual variants in each macro.
        label_mode(pg,True)
        original={};refined={}
        for name,records in [('source',original),('refined',refined)]:
            mode(pg,name)
            for v,span in MACROS.items():
                view(pg,v);c=image_cap(pg,'macro-'+name+'-'+v,span=span,macro=True);records[v]=c['camera']
        for v in MACROS:same_camera(original[v],refined[v])
        # Actual static face hits cannot become operational actions.
        for target,v in [('monitor','module'),('bay','cabinet'),('port','cabinet'),('latch','cabinet')]:
            a=view(pg,v);pt=a['detailTargets'][target]
            assert pt['inside'] and pt['refined'] and pt['hit'] is None and pt['expectedAction'] is None,(target,pt)
            raw=a['raw'];a=click_target(pg,target,'detailTargets')
            status=pg.locator('#action-status').inner_text();log('trusted static exterior refusal '+target,a,{'priorRaw':raw,'status':status,'hit':pt})
            assert a['raw']==raw and a['state']['sequence']==0 and 'Static equipment geometry' in status
        # Actual oblique cover boss belongs to the original source cover.
        a=view(pg,'chamber');pt=a['detailTargets']['boss'];assert pt['inside'] and pt['refined'] and pt['hit']=='cover' and pt['expectedAction']=='cover',pt
        old=a['source']['cover'];a=click_target(pg,'boss','detailTargets');assert a['state']['cover']=='open' and abs(a['source']['cover'][1]-old[1]-.3)<1e-9
        log('trusted refined exterior cover boss uses original source cover action',a,pt)
        # Same six original source recesses from both modes in the exact open pose.
        for name in ['source','refined']:
            mode(pg,name);a=view(pg,'carrier')
            assert a['state']['cover']=='open' and a['state']['custody']=='parked'
            assert all(a['targets']['P'+str(k)]['hit']=='pocket:'+str(k) for k in range(1,7))
            image_cap(pg,'open-carrier-'+name,span=.90)
            log('all six low-angle original source pocket rays '+name,a)
        for k in [2,3,4,5,6,1,4]:
            a=audit(pg);pt=a['targets']['P'+str(k)];assert pt['hit']=='pocket:'+str(k)
            a=click_target(pg,'P'+str(k));assert a['state']['configuration']['pocket']==k;log('trusted original source pocket '+str(k),a)
        a=view(pg,'cradle');assert a['targets']['witness']['hit']=='transfer';image_cap(pg,'refined-parked-witness',span=.78)
        before=a['source']['body'];click_target(pg,'witness',finish=False)
        pg.wait_for_function('(p)=>{const a=window.bts0301Audit?.();return a?.transition&&a.source.witnessObjects===1&&a.source.body.some((x,i)=>Math.abs(x-p[i])>.002)}',arg=before,timeout=20000)
        log('actual same-body transfer in motion',audit(pg));a=settled(pg)
        assert a['source']['witnessObjects']==1 and near(a['source']['body'],[.34,.979,-.188]) and a['state']['custody']=='seated'
        # Switching exterior is only presentation, even while specimen is seated.
        for name in ['source','refined']:
            mode(pg,name);view(pg,'carrier');image_cap(pg,'seated-P4-'+name,span=.90)
        view(pg,'optical');a=audit(pg);assert a['targets']['card']['hit']=='observe'
        for angle,expected in [(45,4),(60,7),(0,0)]:
            if angle!=45:click(pg,'[data-angle="'+str(angle)+'"]')
            a=click_target(pg,'card');r=a['state']['receipt'];assert r['original']['lightShadow']['shadowCells']==expected
            assert all(r[k] is False for k in ['materialChanged','measurementPerformed','calibrated','toolOperated'])
            log('trusted exact optical '+str(angle),a)
        image_cap(pg,'refined-optical-card',span=.60)
        view(pg,'carrier');a=click_target(pg,'witness');assert a['state']['custody']=='parked' and near(a['source']['body'],[.06,.9195,.25])
        a=click(pg,'#cover');assert a['state']['cover']=='closed';log('same original body returned and cover replaced',a)
        # Real theme switch, matched dark scene in both modes.
        pg.locator('#theme').click();pg.locator('#theme').click();a=view(pg,'overview');old=a['raw']
        dark={};dark_whole={}
        for name in ['source','refined']:
            mode(pg,name);view(pg,'overview');c=image_cap(pg,'metric-dark-'+name,span=1.90,known_clip=True);dark[name]=c['camera'];assert audit(pg)['raw']==old
            zoom_whole(pg);c=image_cap(pg,'metric-dark-'+name+'-overview-whole',span=1.90,zoom=WHOLE_ZOOM,supplement=True);dark_whole[name]=c['camera'];assert audit(pg)['raw']==old
        same_camera(dark['source'],dark['refined']);same_camera(dark_whole['source'],dark_whole['refined']);log('theme and mode switch retain raw',audit(pg))
        # Remove the QA CSS exactly; return to normal site layout before any
        # standard desktop/narrow or separate V5/authority browser suite.
        metric_style.evaluate('(e)=>e.remove()')
        pg.wait_for_function("()=>{const c=document.querySelector('#canvas');return c.clientWidth<1600&&c.clientHeight<1200&&document.querySelector('.mast').getBoundingClientRect().height>0}")
        view(pg,'overview');a=settled(pg);normal={'rect':pg.locator('#canvas').bounding_box(),'mastVisible':pg.locator('.mast').is_visible(),'controlsVisible':pg.locator('.controls').is_visible(),'rawSame':a['raw']==old}
        log('metric QA fixture removed; normal layout restored',a,normal);assert normal['rect']['width']<1600 and normal['rect']['height']<1200 and normal['mastVisible'] and normal['controlsVisible'] and normal['rawSame'],normal
        mc.close()
        nc=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1,color_scheme='dark')
        narrow=open_page(nc,'narrow-actual');a=settled(narrow)
        for name in ['source','refined']:
            # Native touchscreen-equivalent comparison button, not JS mutation.
            previous=audit(narrow);narrow.locator('[data-exterior="'+name+'"]').tap();a=wait_draw(narrow,previous['frameCount']);assert a['exterior']['mode']==name and a['raw']==previous['raw']
            dims=width_stats(narrow);log('narrow layout '+name,a,dims);image_cap(narrow,'narrow-'+name,metric=False,full=True);assert dims['exactNoOverflow'],dims
        for selector in ['#cover','[data-pocket="4"]','#transfer','#observe']:
            narrow.locator(selector).tap();a=settled(narrow)
        assert a['state']['receipt']['original']['lightShadow']['shadowCells']==4 and a['source']['witnessObjects']==1
        dims=width_stats(narrow);log('narrow real touch specimen observation',a,dims);image_cap(narrow,'narrow-refined-observation',metric=False,full=True);assert dims['exactNoOverflow'],dims
        nc.close();assert not result['pageErrors'] and not result['consoleErrors'],(result['pageErrors'],result['consoleErrors'])
        result['pass']=True;b.close()
    finally:
      (args.out/'exterior-evidence.json').write_text(json.dumps(result,indent=2)+'\n');srv.shutdown()
if __name__=='__main__':main()
