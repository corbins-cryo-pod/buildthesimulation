"""Read-only opt-in CPU submission provenance, exact source-owned Three hooks.
No instrument operation, no tuning, physical headset or GPU timing claim.
"""
import argparse,json,os,shutil,time,runpy,traceback,math
from pathlib import Path
from urllib.parse import urlsplit
from collections import defaultdict

# This is the archived 0803 FIRST ACTUAL FRAME effective worldNow derived
# from its recorded target hour and the original public anchor, not the
# unavailable original GET serverTime. Both new A/B runs use this same
# explicit anonymous response reference; browser Date.now remains live.
REFERENCE_FIRST_FRAME_WORLD_NOW_MS=1798454747887
PUBLIC_ANCHOR_MS=1767295800000  # Date.UTC(2026,0,1,19,30)
PUBLIC_ANCHOR_HOUR=14.5
DAY_MS=86400000

def pinned_guest_response(prior,method,url,world,headers):
    status,body=prior['guest_response'](method,url,world,headers)
    if status==200:
        assert body['role']=='visitor' and body['revision']==0 and body['world'] is None and body['savedAt'] is None
        body={**body,'serverTime':REFERENCE_FIRST_FRAME_WORLD_NOW_MS}
    return status,body

def effective_world_now(target):
    # The recorded hoursAt target is modulo 24. The actual new bounded
    # run is within minutes of its reference day, so choose the nearest
    # cycle and recover millisecond wall time, not an arbitrary clock.
    if type(target) not in (float,int) or not math.isfinite(target) or not 0<=target<24:return None
    base=PUBLIC_ANCHOR_MS+round((target-PUBLIC_ANCHOR_HOUR)*3600000)
    return base+round((REFERENCE_FIRST_FRAME_WORLD_NOW_MS-base)/DAY_MS)*DAY_MS

def clock_observations(record,status):
    time_origin=status.get('browserTimeOriginMs') if isinstance(status,dict) else None
    rows=[]
    for f in record.get('frames',[]):
        env=f.get('shadowEnvironment') or {}
        target=env.get('targetHour');world=effective_world_now(target)
        raf=f.get('rafTimeMs');start=f.get('startMs')
        bounds=None
        if world is not None and all(type(v) in (float,int) and math.isfinite(v) for v in (time_origin,raf,start)) and start>=raf:
            # The actual world target was sampled during the existing
            # frame callback before render submission. This is only an
            # inferred local offset range, not the private exact apply-time offset.
            bounds=[world-(time_origin+start),world-(time_origin+raf)]
        rows.append({'ordinal':f.get('ordinal'),'displayedHour':env.get('hour'),'targetHour':target,'clock':env.get('clock'),
          'effectiveWorldNowMsDerived':world,'elapsedSinceFixtureReferenceMs':world-REFERENCE_FIRST_FRAME_WORLD_NOW_MS if world is not None else None,
          'rafTimeMs':raf,'submitStartMs':start,'inferredBrowserOffsetRangeMs':bounds})
    return {'referenceFirstFrameWorldNowMs':REFERENCE_FIRST_FRAME_WORLD_NOW_MS,
      'publicAnchorMs':PUBLIC_ANCHOR_MS,'publicAnchorHour':PUBLIC_ANCHOR_HOUR,'browserTimeOriginMs':time_origin,
      'offsetScope':'Actual target-derived wall time and approximate offset range from RAF to submit start, not exact private apply-time offset.',
      'frames':rows}

def summary(frame):
    totals=defaultdict(lambda:{'calls':0,'triangles':0,'lines':0,'points':0})
    for d in frame['observed']+[{'pass':'unattributed','category':'unattributed','actual':a} for a in frame['unattributed']]:
        a=d['actual']; n=a['count']; mode=a['mode']; inst=a['instances']
        assert all(type(x) is int and x>=0 for x in (n,mode,inst)),a
        t=totals[(d['pass'],d['category'])];t['calls']+=1
        if mode==4:t['triangles']+=n/3*inst
        elif mode==0:t['points']+=n*inst
        elif mode==1:t['lines']+=n/2*inst
        elif mode==2:t['lines']+=n*inst
        elif mode==3:t['lines']+=(n-1)*inst
        else:raise AssertionError('Unsupported Three accounting mode: '+str(mode))
    return [{'pass':k[0],'category':k[1],**v} for k,v in totals.items()]

def frame_summary(f):
    by=summary(f)
    fields=('calls','triangles','lines','points')
    totals=lambda predicate:{k:sum(x[k] for x in by if predicate(x)) for k in fields}
    gross=totals(lambda x:True)
    canvas=totals(lambda x:x['pass']=='palace-canvas-color')
    after={k:f['after'][k] for k in fields} if 'after' in f else None
    return {'ordinal':f['ordinal'],'loaderHiddenBefore':f.get('loaderHiddenBefore'),'documentHiddenBefore':f.get('documentHiddenBefore'),
        'canvasConnectedBefore':f.get('canvasConnectedBefore'),'byPassAndCategory':by,'allObservedSubmissions':gross,
        'palaceCanvasColorSubtotal':canvas,'rendererFinalInfoCounters':after,
        'allObservedMinusFinal':{k:gross[k]-after[k] for k in fields} if after else None,
        'canvasSubtotalMinusFinal':{k:canvas[k]-after[k] for k in fields} if after else None,
        'comparisonScope':'Not an accounting reconciliation: Three resets info after shadows and may reset during nested renders; observed submissions span these resets. Neither measure is GPU time.'}

def shadow_schedule(record):
    """Describe observed causes and submitted caster subset, never depth equality."""
    shadow=record.get('shadow',{})
    events=shadow.get('events',[])
    rows=[]
    for f in record.get('frames',[]):
        e=[x for x in events if x.get('nextOrdinal')==f.get('ordinal')]
        draws=[d for d in f.get('observed',[]) if d.get('pass')=='shadow-or-filter']
        requests=[x for x in e if x.get('kind')=='schedule' and x.get('requested') is True]
        causes=[]
        for x in requests:
            causes.append({'dirty':x.get('dirty'),'directionExceeded':isinstance(x.get('deltaSquared'),(int,float)) and x['deltaSquared']>0.000001,
                'deltaSquared':x.get('deltaSquared'),'elapsed':x.get('elapsed'),'interval':x.get('interval'),'timeMs':x.get('timeMs')})
        rows.append({'ordinal':f.get('ordinal'),'invalidations':[x for x in e if x.get('kind')=='invalidate'],
            'scheduleRequests':causes,'environment':f.get('shadowEnvironment'),'before':f.get('shadowBefore'),'after':f.get('shadowAfter'),
            'draws':len(draws),'witnessedDraws':sum(isinstance(d.get('shadowWitness'),dict) for d in draws)})
    return {'scope':shadow.get('scope'),'droppedEvents':shadow.get('droppedEvents'),'totalEvents':len(events),
            'frames':rows,'depthEquivalenceProven':False}

LAYER_IDS={'mesh_29':64434,'mesh_15':48999,'mesh_22':44214,'mesh_9':43683}
LAYER_MATERIALS={'mesh_29':'Near / Gallery / Metal','mesh_15':'Near / Upper / Joinery','mesh_22':'Near / Shoulder / Joinery','mesh_9':'Near / Window / Joinery'}
LAYER_ASSET='1b359c7ec811244d21f7d6726d061fbba8108d0ef1543f5fbcfc180e8afd5701'
def layer_observations(record):
    rows=[]
    for f in record.get('frames',[]):
        q=f.get('staticLayerCull') or {}
        layers=q.get('layers')
        layers=layers if isinstance(layers,list) and all(isinstance(l,dict) for l in layers) else []
        checks=[]
        for l in layers:
            name=l.get('mesh');shared=l.get('shared');chosen=l.get('chosen')
            ordered=isinstance(shared,list) and isinstance(chosen,list) and all(type(i) is int and 0<=i<(32 if name=='mesh_9' else 36) for i in shared+chosen)
            ordered=ordered and shared==sorted(set(shared)) and chosen==sorted(set(chosen)) and set(chosen)<=set(shared)
            observed=[d for d in f.get('observed',[]) if d.get('pass')=='palace-canvas-color' and d.get('mesh',{}).get('name')==name and d.get('category')=='source-palace']
            count=l.get('chosenCount');actual_ok=type(count) is int and (not observed if count==0 else len(observed)==1 and observed[0].get('material',{}).get('name')==LAYER_MATERIALS.get(name) and type(observed[0]['actual']['instances']) is int and observed[0]['actual']['instances']==count and type(observed[0]['actual']['count']) is int and observed[0]['actual']['count']==LAYER_IDS.get(name))
            exact=(name in LAYER_IDS and ordered and type(l.get('sharedCount')) is int and l['sharedCount']==len(shared)
                and type(count) is int and count==len(chosen) and l.get('indices')==LAYER_IDS[name] and l.get('eligible') is True
                and l.get('prefixVerified') is True and l.get('reason')=='exact-indexed-bounds' and l.get('material')==LAYER_MATERIALS[name] and actual_ok)
            checks.append({'layer':l,'actualDraws':[d['actual'] for d in observed],'verified':exact})
        verified=q.get('active') is True and q.get('failure') is None and q.get('detached') is False and q.get('assetVerified') is True and q.get('assetSha256')==LAYER_ASSET and len(layers)==4 and {l.get('mesh') for l in layers}==set(LAYER_IDS) and all(x['verified'] for x in checks)
        rows.append({'ordinal':f.get('ordinal'),'assetVerified':q.get('assetVerified'),'assetSha256':q.get('assetSha256'),'verified':verified,'layers':checks,
            'geometryOnlySavedTriangles':sum((l['sharedCount']-l['chosenCount'])*LAYER_IDS[l['mesh']]/3 for l in layers) if verified else None})
    return {'scope':'Actual submitted source layer instances versus exact geometric shared plan; guardMs is CPU select check before renderer submission; RAF-to-submit includes other updates and CPU submit includes observation, no timing, visibility or context-loss improvement claim.','frames':rows}

def visible_healthy(f):
    return (f.get('completed') is True and f.get('contextLost') is False
        and f.get('loaderHiddenBefore') is True and f.get('documentHiddenBefore') is False
        and f.get('canvasConnectedBefore') is True)

def positive_canvas(frame,counts):
    c=counts['palaceCanvasColorSubtotal'];a=frame.get('after',{})
    return (type(c.get('calls')) is int and c['calls']>0 and type(c.get('triangles')) in (int,float) and c['triangles']>0
        and type(a.get('calls')) is int and a['calls']>0 and type(a.get('triangles')) in (int,float) and a['triangles']>0)

def visible_bounds(s):
    r=s.get('bounds');i=s.get('intersection');v=s.get('viewport');b=s.get('drawingBuffer')
    return (isinstance(r,list) and len(r)==4 and isinstance(i,list) and len(i)==2 and isinstance(v,list) and v==[1100,800]
        and all(type(x) in (int,float) and abs(x)<1e6 for x in r+i) and r[2]>0 and r[3]>0 and i[0]>0 and i[1]>0
        and isinstance(b,list) and len(b)==2 and all(type(x) is int and x>0 for x in b)
        and s.get('dpr')==1 and s.get('canvasConnected') is True and s.get('cssVisible') is True
        and s.get('sameCanvas') is True and s.get('sameContext') is True
        and s.get('contextLost') is False and s.get('hidden') is False and s.get('loaderHidden') is True and s.get('stageInert') is False)

def asset_success(responses,origin):
    required={origin+'/models/crystal-palace-vr/'+name for name in
        ('palace-detail.glb','machines-grab.glb','forest-detail.glb','hall-reflections.hdr')}
    return required.issubset({r['url'].split('?',1)[0] for r in responses if 200<=r['status']<300})

def main():
    from playwright.sync_api import sync_playwright
    p=argparse.ArgumentParser();p.add_argument('--base',default='http://127.0.0.1:4321');p.add_argument('--artifacts',required=True);a=p.parse_args()
    prior=runpy.run_path(str(Path(__file__).with_name('test-palace-balanced.py')))
    origin=a.base.rstrip('/');assert prior['safe_origin'](origin)
    world=origin+'/api/palace/world'
    out=Path(a.artifacts);out.mkdir(parents=True,exist_ok=True)
    result={'verified':False,'scope':'Only opt-in CPU submission observations; no GPU timing, expensive-object causality, physical Quest, or normal startup performance claim',
            'frames':[],'errors':[],'warnings':[],'requests':[],'responses':[],'fixture':[],'fixturePayloads':[],
            'fixtureReference':{'referenceFirstFrameWorldNowMs':REFERENCE_FIRST_FRAME_WORLD_NOW_MS,
              'referenceSource':'0803c6ff66e9bf2702a00696315a84493ce75873 archived first frame targetHour5.7633019444438105; effective worldNow, NOT recovered original GET serverTime',
              'liveProgression':True,'publicAnchorMs':PUBLIC_ANCHOR_MS,'publicAnchorHour':PUBLIC_ANCHOR_HOUR}}
    chrome=os.environ.get('CHROME_BIN') or shutil.which('google-chrome') or shutil.which('chromium')
    assert chrome and os.environ.get('BTS_HEADFUL')=='1'
    url=origin+'/simulations/crystal-palace/?balancedRenderQA=1&balancedLayerCullQA=1'
    def save():(out/'result.json').write_text(json.dumps(result,indent=2))
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=chrome,headless=False,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        c=b.new_context(viewport={'width':1100,'height':800},device_scale_factor=1)
        page=c.new_page()
        def fixture(route):
            req=route.request;h=req.all_headers();status,body=pinned_guest_response(prior,req.method,req.url,world,h)
            result['fixture'].append({'method':req.method,'url':req.url,'status':status,'cookie':bool(h.get('cookie')),'authorization':bool(h.get('authorization'))})
            result['fixturePayloads'].append({'status':status,'body':body,'responseHostWallTimeMs':int(time.time()*1000)})
            route.fulfill(status=status,headers={'Content-Type':'application/json','Cache-Control':'no-store'},body=json.dumps(body))
        c.route(world,fixture)
        page.on('request',lambda r:result['requests'].append({'url':r.url,'method':r.method}))
        page.on('response',lambda r:result['responses'].append({'url':r.url,'status':r.status}))
        page.on('requestfailed',lambda r:result['errors'].append({'kind':'requestfailed','url':r.url,'error':r.failure}))
        page.on('pageerror',lambda e:result['errors'].append({'kind':'pageerror','message':str(e)}))
        page.on('console',lambda m:result['errors'].append({'kind':'console','message':m.text}) if m.type=='error' else result['warnings'].append(m.text) if m.type=='warning' else None)
        page.add_init_script("""window.btsProvenanceLosses=[];window.addEventListener('webglcontextlost',e=>{if(e.isTrusted&&e.target.matches?.('.palace-stage > canvas'))btsProvenanceLosses.push(performance.now());},true)""")
        report_expr="()=>document.querySelector('.palace-stage')?.parentElement?.balancedRenderProvenance??null"
        status_expr="""()=>{const s=document.querySelector('.palace-stage'),c=s?.querySelector('canvas'),gl=c?.getContext('webgl2'),r=s?.parentElement?.balancedRenderProvenance;
          // Exact canvas/GL identity retained on first actual UI sample.
          // This is an observational reference, not an application API.
          if(c&&gl&&!window.btsProvenanceCanvasWitness)window.btsProvenanceCanvasWitness={canvas:c,gl};
          const witness=window.btsProvenanceCanvasWitness,rect=c?.getBoundingClientRect(),style=c?getComputedStyle(c):null;
          const intersection=rect?[Math.max(0,Math.min(innerWidth,rect.right)-Math.max(0,rect.left)),Math.max(0,Math.min(innerHeight,rect.bottom)-Math.max(0,rect.top))]:null;
          return {url:location.href,frames:r?.frames.length??0,losses:btsProvenanceLosses,contextLost:gl?.isContextLost()??null,
            browserTimeOriginMs:performance.timeOrigin,browserPerformanceNowMs:performance.now(),browserWallTimeMs:Date.now(),
            loaderHidden:s?.querySelector('.palace-loading')?.hidden??null,stageInert:s?.inert??null,hidden:document.hidden,
            sameCanvas:!!witness&&witness.canvas===c,sameContext:!!witness&&witness.gl===gl,canvasConnected:c?.isConnected??null,
            bounds:rect?[rect.x,rect.y,rect.width,rect.height]:null,intersection,viewport:[innerWidth,innerHeight],
            drawingBuffer:c?[c.width,c.height]:null,dpr:devicePixelRatio,
            cssVisible:!!style&&style.display!=='none'&&style.visibility==='visible'&&Number(style.opacity)>0,
            status:document.querySelector('.palace-status')?.textContent??null,guest:document.querySelector('[data-world-status]')?.textContent??null};}"""
        started=time.monotonic()
        try:
            page.goto(url,wait_until='domcontentloaded',timeout=300000)
            assert page.url==url
            deadline=started+300
            while time.monotonic()<deadline:
                st=page.evaluate(status_expr);result['lastState']=st
                if st['losses'] or st['contextLost'] is True or st['stageInert'] is True:break
                if st['frames']>=6 and st['loaderHidden'] is True:break
                page.wait_for_timeout(250)
            record=page.evaluate(report_expr);result['record']=record
            assert record and record['schema']=='bts.palace.render-provenance.qa.v1'
            frames=record['frames'];result['frames']=[frame_summary(f) for f in frames]
            result['firstReadySubmission']=result['frames'][0] if frames else None
            result['shadowSchedule']=shadow_schedule(record)
            result['clockObservations']=clock_observations(record,result.get('lastState'))
            result['layerObservations']=layer_observations(record)
            result['overlayEligibleFrameOrdinals']=[f['ordinal'] for f in frames[1:] if visible_healthy(f)]
            result['boundsObservationScope']='Per-frame eligibility is loader-hidden/attached/document-visible; actual geometric canvas intersection sampled in browser before/after single viewport screenshot, not claimed per-frame pixel visibility.'
            save()
            # Partial early loss stays useful evidence, but not a passing run.
            assert len(frames)==6 and len(result['overlayEligibleFrameOrdinals'])>=4 and not record['observerErrors'] and not result['errors']
            shadow=result['shadowSchedule']
            assert shadow['droppedEvents']==0 and shadow['totalEvents']>0 and shadow['depthEquivalenceProven'] is False
            assert all(isinstance(f['before'],dict) and isinstance(f['after'],dict) and isinstance(f['environment'],dict)
                and f['draws']==f['witnessedDraws'] for f in shadow['frames'])
            assert any(f['scheduleRequests'] for f in shadow['frames'])
            assert all(f['verified'] for f in result['layerObservations']['frames'])
            completion=record.get('staticLayerCompletion',{})
            assert completion.get('detached') is True and completion.get('active') is False and completion.get('restoredShared') is True and completion.get('failure') is None
            restorations=completion.get('restorations',[])
            assert len(restorations)==4 and {r.get('mesh') for r in restorations}==set(LAYER_IDS) and all(r.get('restored') is True and r.get('actualCount')==len(r.get('shared',[])) for r in restorations)
            assert all(f['completed'] and f['contextLost'] is False and f['profile']=='balanced' and f['lightingLoaded'] is True and set(f['assets'])=={'palace','machines','forest'} and f['observed'] for f in frames)
            assert all(f['cameraWorld']==frames[0]['cameraWorld'] and f['cameraProjection']==frames[0]['cameraProjection'] for f in frames),'Camera moved: do not compare frame costs'
            assert all(positive_canvas(f,counts) for f,counts in zip(frames,result['frames'])),'No positive actual canvas color or final counters'
            assert all(f['viewport']==[1100,800] and f['dpr']==1 and isinstance(f['drawingBuffer'],list) and len(f['drawingBuffer'])==2 and all(type(x) is int and x>0 for x in f['drawingBuffer']) for f in frames)
            assert all(frames[i]['rafTimeMs']>frames[i-1]['rafTimeMs'] for i in range(1,len(frames)))
            assert not result['lastState']['losses'] and result['lastState']['contextLost'] is False and result['lastState']['loaderHidden'] is True and result['lastState']['stageInert'] is False and result['lastState']['hidden'] is False
            assert result['lastState']['guest']=='Guest visit · Your changes stay in this visit.'
            assert result['fixture']==[{'method':'GET','url':world,'status':200,'cookie':False,'authorization':False}]
            assert len(result['fixturePayloads'])==1 and result['fixturePayloads'][0]['body']=={
                'role':'visitor','revision':0,'world':None,'savedAt':None,'serverTime':REFERENCE_FIRST_FRAME_WORLD_NOW_MS}
            clock_rows=result['clockObservations']['frames']
            assert len(clock_rows)==len(frames) and all(r['clock'] is True and type(r['elapsedSinceFixtureReferenceMs']) is int and r['elapsedSinceFixtureReferenceMs']>=0 for r in clock_rows)
            assert all(b['elapsedSinceFixtureReferenceMs']>a['elapsedSinceFixtureReferenceMs'] for a,b in zip(clock_rows,clock_rows[1:]))
            assert [(r['url'],r['method']) for r in result['requests'] if urlsplit(r['url']).path.startswith('/api/palace/')]==[(world,'GET')]
            assert not [r for r in result['responses'] if r['status']>=400] and asset_success(result['responses'],origin)
            before=page.evaluate(status_expr);result['screenshotBefore']=before
            assert before['url']==url and visible_bounds(before) and before['drawingBuffer']==frames[-1]['drawingBuffer'] and not before['losses']
            save()
            # A single real viewport Page screenshot, no locator capture,
            # scroll, retry, resize, extra render or altered source geometry.
            page.screenshot(path=str(out/'visible-observation.png'),timeout=20000)
            result['lastState']=page.evaluate(status_expr)
            assert result['lastState']['url']==url and visible_bounds(result['lastState']) and not result['lastState']['losses'] and not result['errors']
            assert all(result['lastState'][k]==before[k] for k in ('bounds','intersection','viewport','drawingBuffer','dpr'))
            assert not [r for r in result['responses'] if r['status']>=400]
            result['verified']=True
        except BaseException:
            result['failure']=traceback.format_exc()
            try:
                result['record']=page.evaluate(report_expr);result['lastState']=page.evaluate(status_expr)
                if result['record']:
                    result['shadowSchedule']=shadow_schedule(result['record'])
                    result['clockObservations']=clock_observations(result['record'],result.get('lastState'))
                    result['layerObservations']=layer_observations(result['record'])
            except Exception as e:result['diagnosticError']=str(e)
            raise
        finally:
            result['totalSeconds']=time.monotonic()-started;save();c.close();b.close()
if __name__=='__main__':main()
