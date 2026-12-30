with sync_playwright() as pw:
    # All event/session/aim/edge/fixture helpers above are exact frozen original.
    import base64, hashlib, math, re, struct, traceback
    SOURCE='50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c'
    MATRIX=[.9929023852438993,0,.1189323406362693,0,0,1,0,0,-.1189323406362693,0,.9929023852438993,0,9.260004373968329,.9000000175928438,2.0216993045829197,1]
    GRAM=[1.0000000482722462,1,1.0000000482722462,0,0,0,1.0000000482722462]
    ROW=[9.26,2.0217,.34,.35,-.11920999999999982,1.4300000000000002,.9]
    PLACEMENT={'mode':'installed-owner','row':ROW,'tableId':'custom:25'}
    result={'scope':'Actual IWER 2.9.0 emulated controller native installed 08-02 inert coupon; no physical Quest, measured continuity or fabrication claim',
            'verified':False,'steps':[],'raws':{},'events':[],'requests':[],'responses':[],'errors':[],'screenshots':[]}
    def require(ok,msg):
        if not ok:raise AssertionError(msg)
    source_proof=json.loads(Path(os.environ['BTS_SOURCE_FRAME_PROOF']).read_bytes())
    require(source_proof['matrix']==MATRIX and source_proof['gram']==GRAM and source_proof['source']==SOURCE and source_proof['placement']==PLACEMENT,'exact independent stock source-basis receipt')
    result['sourceFrameProof']=source_proof
    def save(): (out/'positive-result.json').write_text(json.dumps(result,indent=2))
    def note(k,v):result['steps'].append({'step':k,'evidence':v});save()
    def digest(s):return hashlib.sha256(s.encode()).hexdigest()
    def closevec(a,b,t=1e-9):return isinstance(a,list) and len(a)==len(b) and all(type(x) in (float,int) and math.isfinite(x) and abs(x-y)<t for x,y in zip(a,b))
    def transform(m,v,w=1):
        return [sum(m[i+j*4]*v[j] for j in range(3))+m[12+i]*w for i in range(3)]
    def minus(a,b):return [x-y for x,y in zip(a,b)]
    def f32(v):return struct.unpack('f',struct.pack('f',v))[0]
    def state(q):return q['custody']['couponSession']
    def envelope(raw_text):
        x=json.loads(raw_text)
        require(x['schema'] in ('bts.ks4523d.station.v1','bts.ks4523d-session.v2'),'exact known portable custody schema')
        return x.get('activeRun',x)
    def health():
        return page.evaluate("""()=>{const c=globalThis.qaRendererCanvas,g=globalThis.qaRendererContext,s=globalThis.qaXRSession;
          return {url:location.href,healthy:!!c&&!!g&&!g.isContextLost()&&c.isConnected&&c.getContext('webgl2')===g,
           visible:!document.hidden,loss:globalThis.qaRendererEvents??[],sessionVisible:s?.visibilityState==='visible',
           baseLayer:!s?.renderState?.baseLayer||s.renderState.baseLayer.context===g,
           iframe:document.querySelectorAll('iframe[data-instrument="08-02"]').length,
           guest:document.querySelector('[data-world-status]')?.textContent}}""")
    def owner(q):
        if not q or not q.get('ready'):return False
        c=q.get('custody') or {};o=q.get('controllerPositive') or {};p=q.get('pose') or {}
        d=c.get('placement') or {}
        return (c.get('mode')=='coupon' and c.get('modelSha256')==SOURCE and d.get('mode')=='installed-owner' and
                d.get('row')==ROW and d.get('tableId')=='custom:25' and c.get('isolatedFromPhaseIII') is True and
                p.get('visible') is True and p.get('readonly') is False and o.get('source')==SOURCE and
                o.get('placement')==PLACEMENT and closevec(o.get('matrix'),MATRIX) and closevec(o.get('gram'),GRAM) and
                o.get('ownerSerial')>=1 and o.get('phase')==state(q)['setup']['phase'] and
                o.get('revision')==state(q)['revision'] and bool(o.get('payload')) and
                o['payload'].get('attachedToSource') is True and (o.get('mechanism') or {}).get('stage',{}).get('name')=='Stage_XY' and (o.get('mechanism') or {}).get('mouse',{}).get('name')=='Multi_Mouse' and c.get('program',{}).get('memory',{}).get('revision')==0)
    def alive():
        h=health()
        require(h['url']==url and h['healthy'] and h['visible'] and h['baseLayer'] and h['loss']==[] and h['iframe']==0 and
          h['guest']==visitor_expected['status'] and not result['errors'],'same real healthy renderer, installed visitor, no errors')
        return h
    def locks():
        return page.evaluate("""async k=>{const l=await navigator.locks.query();return l.held.filter(x=>x.name===k)}""",key)
    expected_lease=None
    def exclusive():
        l=locks();require(len(l)==1 and l[0]['mode']=='exclusive','one exact station exclusive lease')
        require(expected_lease is None or l==expected_lease,'same exact exclusive lease through this document lifetime');return l
    def waitq(predicate,xr=True,raw_match=False):
        def ready(q):
            if not owner(q) or (xr and (q.get('sourceCount',0)<2 or q.get('sessionVisible') is not True)):return False
            if raw_match:
                text=raw(page)
                if text is None or envelope(text)!=state(q):return False
            return predicate(q)
        q=wait(page,ready,xr);alive();exclusive();return q
    def snapshot(label,q):
        h=alive();r=raw(page);require(r is not None and envelope(r)==state(q),label+' raw == live custody')
        x=state(q);p=q['pose'];o=q['controllerPositive']
        accepted=[m for m in o['payload']['rows'] if m['name'].startswith('Accepted ')]
        tentative=[m for m in o['payload']['rows'] if m['name'].startswith('Tentative first ribbon contact ')]
        require(all(m['materialVisible'] and m['vertexCount']>0 for m in accepted+tentative),label+' actual attached mesh')
        fn=label+'-raw.json';(out/fn).write_bytes(r.encode())
        result['raws'][label]={'file':fn,'sha256':digest(r),'bytes':len(r.encode()),'revision':x['revision'],'operations':len(x['operations']),'events':len(x['events'])}
        note(label,{'pose':p,'owner':o,'custody':q['custody'],'health':h,'locks':exclusive(),'accepted':accepted,'tentative':tentative})
        return r,x,accepted,tentative
    def picture(label):
        alive(); path=out/(label+'.png');page.screenshot(path=str(path));require(path.stat().st_size>1000,'actual screenshot available')
        result['screenshots'].append({'path':path.name,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()});save()
    def event_receipt(label,events,hand,sid=None,source=None):
        require(all(e['hand']==hand and e['frame'] and e['source'] and (sid is None or e['session']==sid) and (source is None or e['source']==source) for e in events),label+' real same-current source/session/frame')
        result['events'].append({'step':label,'events':events});save()
    def drive_ray(ray,hand):
        # Same quaternion mapping as the frozen aim() helper. Only the real
        # IWER tracked controller pose changes; no app action or event injection.
        page.evaluate("""([r,hand])=>{const c=questEmu.controllers[hand],d=r.direction;
          const x=d[1],y=-d[0],w=1-d[2],n=Math.hypot(x,y,w);
          if(n<1e-8)c.quaternion.set(0,1,0,0);else c.quaternion.set(x/n,y/n,0,w/n);
          c.position.set(...r.origin);}""",[ray,hand])
        return controller_pose(hand)
    def controller_pose(hand):
        return page.evaluate("""hand=>{const c=questEmu.controllers[hand];return {position:[c.position.x,c.position.y,c.position.z],quaternion:[c.quaternion.x,c.quaternion.y,c.quaternion.z,c.quaternion.w],positionArray:c.position.vec3.constructor.name,quaternionArray:c.quaternion.quat.constructor.name}}""",hand)
    def aim_current(name,hand):
        q=waitq(lambda q:name in q['worldRays'])
        r=q['worldRays'][name]
        expected={'power':'Power_Rocker','semi':'Semi_Auto_Trigger','mouse':'Multi_Mouse'}[name]
        require(r['surface']==expected and len(r['origin'])==len(r['direction'])==3,'actual source first-hit '+name)
        cp=drive_ray(r,hand)
        require(cp['positionArray']==cp['quaternionArray']=='Float32Array' and cp['position']==[f32(v) for v in r['origin']],'actual IWER first-hit aim pose')
        note('aim-'+hand+'-'+name,{'sourceRay':r,'emulatorControllerPose':cp,'ownerSerial':q['controllerPositive']['ownerSerial']})
        page.wait_for_timeout(250) # frozen original aim settling delay
        return r
    def phase(q,n,ready='cycleReady',held=False):
        p=q['pose'];o=q['controllerPositive']
        return (state(q)['setup']['phase']==n and p['phase']==n and p.get(ready) is True and
          (p.get('holding')=='tracked' if held else p.get('holding') is None) and o.get('holding') is held and (not held or o.get('heldByCycle') is True))
    # Function grammar above is intentionally checked by local AST.
    chrome=os.environ.get('CHROME_BIN')
    require(bool(chrome),'exact prepared .58 Chrome path')
    b=pw.chromium.launch(executable_path=chrome,headless=False,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    context=b.new_context(viewport={'width':1100,'height':800},device_scale_factor=1)
    context.on('request',observe_request);context.on('response',observe_response)
    context.on('request',lambda r:result['requests'].append({'url':r.url,'method':r.method}))
    context.on('response',lambda r:result['responses'].append({'url':r.url,'status':r.status}))
    context.on('requestfailed',lambda r:result['errors'].append({'failed':r.url,'error':r.failure}))
    def donor_finished(r):
        if urlsplit(r.url).path!='/equipment-prototypes/08-02/':return
        try:
            rsp=r.response();html=rsp.body()
            m=re.search(rb'globalThis\.BTS_MODEL="data:model/gltf-binary;base64,([A-Za-z0-9+/=]+)"',html)
            require(m is not None,'actual embedded source GLB present')
            glb=base64.b64decode(m.group(1),validate=True)
            stock=Path(os.environ['BTS_STOCK_DONOR']).read_bytes()
            require(rsp.status==200 and html==stock and len(glb)==2761576 and hashlib.sha256(glb).hexdigest()==SOURCE,'exact actual donor response / source model')
            name='actual-donor-response-'+str(len(result.get('donorResponses',[])))+'.html';(out/name).write_bytes(html)
            result.setdefault('donorResponses',[]).append({'url':r.url,'status':rsp.status,'file':name,'htmlBytes':len(html),'htmlSHA':hashlib.sha256(html).hexdigest(),'glbBytes':len(glb),'glbSHA':SOURCE});save()
        except Exception as e:result['errors'].append({'actualDonor':str(e)});save()
    context.on('requestfinished',donor_finished)
    def route_all(route):
        r=route.request;u=urlsplit(r.url)
        if r.url==world_url:return serve_fixture(route,'visitor-world')
        if r.url==peer_url:return serve_fixture(route,'inert-peer')
        if r.url.startswith(origin+'/') and r.method=='GET' and not u.path.startswith('/api/palace/'):return route.continue_()
        result['errors'].append({'blocked':r.url,'method':r.method});route.abort()
    context.route('**/*',route_all)
    page=context.new_page();page.set_default_timeout(180000);peer=None;errors=[];console_errors=[]
    page.on('pageerror',lambda e:result['errors'].append({'pageerror':str(e)}))
    page.on('console',lambda m:result['errors'].append({'console':m.text,'location':m.location}) if m.type=='error' else None)
    page.add_init_script(code+"\n;globalThis.qaTrustedSetupClicks=[];document.addEventListener('click',e=>{const b=e.target?.closest?.('button,[data-route]');if(b&&qaTrustedSetupClicks.length<40)qaTrustedSetupClicks.push({trusted:e.isTrusted,label:b.textContent?.trim(),route:b.getAttribute('data-route')});},{capture:true,passive:true});")
    try:
        cdp=b.new_browser_cdp_session()
        try:
            version=cdp.send('Browser.getVersion');gpu=cdp.send('SystemInfo.getInfo')['gpu']
            require(b.version=='159.0.8154.58' and version['product']=='Chrome/159.0.8154.58','exact actual Chrome version')
            command=cdp.send('Browser.getBrowserCommandLine')['arguments']
            require(all(x in command for x in ('--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage')) and any('SwiftShader' in x.get('deviceString','') for x in gpu.get('devices',[])),'observed exact real software renderer and original flags')
            note('browser',{'version':version,'gpu':gpu,'arguments':command})
        finally:cdp.detach()
        def capture_renderer():
            q=page.evaluate("""()=>{const c=document.querySelector('.palace-stage > canvas'),gl=c?.getContext('webgl2');
              if(!c||!gl)return null;globalThis.qaRendererCanvas=c;globalThis.qaRendererContext=gl;globalThis.qaRendererParent=c.parentElement;
              globalThis.qaRendererWitnesses=[];globalThis.qaRendererEvents=[];
              for(const type of ['webglcontextlost','webglcontextrestored'])c.addEventListener(type,e=>qaRendererEvents.push({
                type,trusted:e.isTrusted,sameCanvas:e.target===c,contextLost:gl.isContextLost()}));
              return {connected:c.isConnected,contextIdentity:gl.canvas===c,healthy:!gl.isContextLost(),frameClearDefault:questEmu.frameClearEnabled===true};}""")
            require(q and all(q.values()),'actual ordinary source renderer before XR');note('renderer',q)
        require(page.goto(url,wait_until='domcontentloaded').status==200,'actual installed entry')
        q=wait(page,owner,False);capture_renderer();alive();expected_lease=exclusive()
        page.wait_for_function("(()=>{const root=document.querySelector('[data-wedge-render]');if(!root)return false;try{const r=JSON.parse(root.dataset.wedgeRender);return r.profile==='fast'&&r.scenery==='deferred'&&r.native?.custody?.placement?.mode==='installed-owner';}catch{return false;}})()")
        note('actual-fast-installed-render',page.evaluate("JSON.parse(document.querySelector('[data-wedge-render]').dataset.wedgeRender)"))
        require(raw(page) is None and state(q)['revision']==0 and not state(q)['operations'],'fresh no prewritten source state')
        fixture['visitorStartup']=visitor_ui(page);require(fixture['visitorStartup']==visitor_expected,'read-only anonymous visitor')
        # Inert peer has no app or mutation capability. The real second context
        # cannot acquire the existing writer lock and sees the same raw bytes.
        peer=context.new_page();peer.on('pageerror',lambda e:result['errors'].append({'peerError':str(e)}))
        require(peer.goto(peer_url,wait_until='domcontentloaded').status==200,'actual inert lock peer')
        fixture['peer']={'status':200,'origin':peer.evaluate('location.origin'),'title':peer.title()}
        require(fixture['peer']=={'status':200,'origin':origin,'title':'Inert lock peer'},'exact real peer')
        def peer_try():return peer.evaluate("k=>navigator.locks.request(k,{mode:'exclusive',ifAvailable:true},lock=>!!lock)",key)
        require(peer_try() is False and raw(peer) is None,'actual competing writer denied')
        page.bring_to_front();alive()
        note('fresh-peer-denied',{'held':exclusive(),'raw':None})
        enter(page);aim_current('power','right');a=edge(page,'right',True,['selectstart']);event_receipt('power-start',a,'right')
        require(raw(page) is None,'discrete selection start did not power')
        z=edge(page,'right',False,['select','selectend']);event_receipt('power-positive',z,'right',a[0]['session'],a[0]['source'])
        q=waitq(lambda q:state(q)['setup']['power'] is True,True,True);snapshot('power',q)
        # Normal session end before setup only; after first contact never leave
        # or use a DOM/reducer alignment shortcut.
        page.evaluate('qaXRSession.end()');page.wait_for_function("document.querySelector('.palace-vr-enter').textContent==='Enter VR'")
        waitq(lambda q:phase(q,'reset'),False,True)
        panel(page,['Seat inert coupon'])
        waitq(lambda q:phase(q,'reset') and state(q)['setup']['mounted'] is True,False,True)
        panel(page,['Align first coupon pad'])
        clicks=page.evaluate('qaTrustedSetupClicks')
        for label in ('Seat inert coupon','Align first coupon pad'):
            require(sum(x['trusted'] is True and x['label']==label for x in clicks)==1,'actual trusted accessible setup click '+label)
        note('trusted-before-cycle-accessible-setup',clicks)
        q=waitq(lambda q:phase(q,'reset') and state(q)['setup']['mounted'] is True and closevec(state(q)['setup']['offset'],[0,250]),False,True)
        before,r0,links,tent=snapshot('aligned-first',q)
        require(r0['setup']['apex']==160 and r0['setup']['turnDeg']==90 and r0['setup']['panel']['mode']=='semi' and r0['setup']['grossOffset']==[0,0] and r0['setup']['ids']==['PAD-A','PAD-B'] and not links and not tent,'actual default deterministic two-contact setup')
        enter(page);aim_current('semi','right')
        e=edge(page,'right',True,['selectstart']);sid=e[0]['session'];source=e[0]['source']
        require(sid!=a[0]['session'],'new actual XR session after pre-cycle setup')
        event_receipt('first-semi-start',e,'right',sid,source)
        q=waitq(lambda q:phase(q,'search1','releaseReady',True),True,True)
        first_owner=q['controllerPositive']['ownerSerial'];cycle=q['controllerPositive']['cycleSerial']
        require(cycle is not None,'actual held first cycle token')
        _,r,links,tent=snapshot('search-first-held',q)
        require(r['revision']==0 and not links and not tent,'actual search no contact before release')
        e=edge(page,'right',False,['select','selectend']);event_receipt('first-semi-select',e,'right',sid,source)
        q=waitq(lambda q:phase(q,'loop') and q['controllerPositive']['cycleSerial']==cycle,True,True)
        first,r1,links,tent=snapshot('first-contact-loop',q)
        require(q['controllerPositive']['ownerSerial']==first_owner and r1['revision']==0 and not r1['operations'] and not links and
                [m['name'] for m in tent]==['Tentative first ribbon contact PAD-A'] and r1['setup'].get('pendingProgram') is not None and
                r1['events'][-1]['action']=='release' and r1['events'][-1]['ok'] and r1['events'][-1]['payload']['recordProgram'] is True,
                'first actual tentative source contact only')
        picture('first-contact-loop')
        # Genuine competing left source cannot inherit the right cycle.
        aim_current('semi','left')
        e=edge(page,'left',True,['selectstart']);left_source=e[0]['source'];require(left_source!=source,'distinct actual source')
        event_receipt('left-competing-start',e,'left',sid,left_source)
        e=edge(page,'left',False,['select','selectend']);event_receipt('left-competing-select',e,'left',sid,left_source)
        q=waitq(lambda q:phase(q,'loop') and q['controllerPositive']['cycleSerial']==cycle and
                'owned by another input' in q['pose'].get('notice',''),True,True)
        peer_before=raw(peer)
        require(raw(page)==first and peer_before==first and peer_try() is False,'competing source and lease cannot alter exact first contact raw')
        snapshot('competing-left-refused',q)
        # Current actual full-scene first-hit Multi_Mouse source ray and its
        # read-only authored rig-plane translation. Never act via audit API.
        q=waitq(lambda q:'mouse' in q['worldRays'] and q['controllerPositive'].get('reference') and q['controllerPositive'].get('observedDrag'),True,True)
        o=q['controllerPositive'];d=o['observedDrag'];ref=o['reference'];rr=q['worldRays']['mouse']
        require(o['ownerSerial']==first_owner and o['cycleSerial']==cycle and d['sourceAction']=='mouseDrag' and d['sourceSurface']==rr['surface']=='Multi_Mouse' and
          closevec(d['matrix'],MATRIX) and closevec(d['localDelta'],[0,0,.003],1e-12) and closevec(minus(d['targetLocal'],d['startLocal']),[0,0,.003],1e-12) and
          closevec(d['plane']['normal'],[0,1,0]) and closevec(d['currentFine'],[0,250]) and closevec(d['expectedFine'],[0,-250]) and d['actualRigPredictedStep']==[0,-500] and
          d['padIds']==['PAD-A','PAD-B'] and d['padSpacingUm']==500 and d['teachingMouseRatio']==6 and d['roundingUm']==10 and
          closevec(rr['origin'],ref['start']['origin']) and closevec(rr['direction'],ref['start']['direction']) and
          closevec(ref['target']['direction'],ref['start']['direction']) and
          closevec(transform(ref['rigMatrix'],ref['start']['origin']),d['start']['origin']) and closevec(transform(ref['rigMatrix'],ref['target']['origin']),d['target']['origin']) and
          closevec(minus(d['target']['origin'],d['start']['origin']),transform(MATRIX,[0,0,.003],0),1e-12),'exact current source plane / actual installed XR reference conversion')
        note('mouse-source-destination',{'sourceRay':rr,'projection':d,'reference':ref})
        cp=drive_ray(ref['start'],'right')
        require(cp['positionArray']==cp['quaternionArray']=='Float32Array' and cp['position']==[f32(v) for v in ref['start']['origin']],'actual IWER pinned Float32 starting pose')
        note('mouse-controller-start-pose',cp);page.wait_for_timeout(250)
        e=edge(page,'right',True,['selectstart']);event_receipt('mouse-start',e,'right',sid,source)
        q=waitq(lambda q:phase(q,'loop','headReady',True) and q['pose']['stageReady'] is True and q['controllerPositive']['cycleSerial']==cycle,True,True)
        require(raw(page)==first,'actual right mouse grasp did not change stage before travel')
        snapshot('mouse-held-before-travel',q);mechanism_before=q['controllerPositive']['mechanism']
        # One deliberate controller translation at unchanged orientation.
        # This moves actual emulator input-source position, not the app rig.
        page.evaluate("p=>questEmu.controllers.right.position.set(...p)",ref['target']['origin'])
        cp2=controller_pose('right');require(cp2['positionArray']==cp2['quaternionArray']=='Float32Array' and cp2['position']==[f32(v) for v in ref['target']['origin']] and cp2['quaternion']==cp['quaternion'],'actual IWER pinned Float32 input pose translation only')
        drift=minus(minus(cp2['position'],cp['position']),minus(ref['target']['origin'],ref['start']['origin']))
        note('mouse-controller-target-pose',{'pose':cp2,'actualReferenceTranslation':minus(cp2['position'],cp['position']),'float32TranslationResidualM':drift,'notGeneralStageTolerance':True})
        q=waitq(lambda q:phase(q,'loop','stageReady',True) and q['controllerPositive']['cycleSerial']==cycle and closevec(state(q)['setup']['offset'],[0,-250]),True,True)
        moved,r2,links,tent=snapshot('mouse-held-after-travel',q)
        mechanism_after=q['controllerPositive']['mechanism'];stage_motion=minus(mechanism_after['stage']['position'],mechanism_before['stage']['position']);mouse_motion=minus(mechanism_after['mouse']['position'],mechanism_before['mouse']['position'])
        require(math.hypot(stage_motion[0],stage_motion[2]-.0005)<=.000012 and abs(stage_motion[1])<1e-12 and closevec(mouse_motion,[6*x for x in stage_motion],1e-12),'actual original rendered stage/mouse displacement; two source stage readiness endpoints each ≤6µm')
        note('actual-source-stage-motion',{'stageDeltaM':stage_motion,'mouseDeltaM':mouse_motion,'sourceStageSettlePerEndpointUm':6,'notPhysicalCalibration':True})
        appended=r2['events'][len(r1['events']):]
        require(r2['events'][:len(r1['events'])]==r1['events'] and appended and
          all(e['action']=='jog' and e['ok'] and e['revisionBefore']==e['revisionAfter']==0 for e in appended) and
          closevec([sum(e['payload']['step'][i] for e in appended) for i in range(2)],[0,-500]) and
          r2['setup']['pendingProgram']==r1['setup']['pendingProgram'] and not links and len(tent)==1,'actual typed accepted jog path, no early contact')
        e=edge(page,'right',False,['select','selectend']);event_receipt('mouse-release',e,'right',sid,source)
        q=waitq(lambda q:phase(q,'loop') and q['controllerPositive']['cycleSerial']==cycle,True,True)
        require(raw(page)==moved,'mouse release no hidden action');snapshot('aligned-second',q)
        aim_current('semi','right')
        e=edge(page,'right',True,['selectstart']);event_receipt('second-semi-start',e,'right',sid,source)
        q=waitq(lambda q:phase(q,'search2','releaseReady',True) and q['controllerPositive']['cycleSerial']==cycle,True,True)
        _,r3,links,tent=snapshot('search-second-held',q)
        require(r3['revision']==0 and not links and len(tent)==1 and closevec(r3['setup']['offset'],[0,-250]),'no second accepted link before actual select')
        e=edge(page,'right',False,['select','selectend']);event_receipt('second-semi-select',e,'right',sid,source)
        q=waitq(lambda q:phase(q,'reset') and state(q)['revision']==1 and q['controllerPositive']['cycleSerial'] is None and
           len([m for m in q['controllerPositive']['payload']['rows'] if m['name'].startswith('Accepted ')])==3,True,True)
        accepted,r4,geometry,tent=snapshot('accepted-parked-xr',q)
        require(q['controllerPositive']['ownerSerial']==first_owner and not tent and r4['revision']==1 and
           r4['operations']==[{'fromPadId':'PAD-A','toPadId':'PAD-B','stockId':'ribbon-25x127','loopHeightUm':160}] and
           r4['events'][:len(r3['events'])]==r3['events'] and len(r4['events'])==len(r3['events'])+1 and
           r4['events'][-1]['action']=='release' and r4['events'][-1]['ok'] and r4['events'][-1]['payload']['recordProgram'] is True and
           r4['events'][-1]['phaseBefore']=='search2' and r4['events'][-1]['phaseAfter']=='reset' and
           r4['events'][-1]['revisionBefore']==0 and r4['events'][-1]['revisionAfter']==1 and
           r4['events'][-1]['assessment']['kind']=='simulated' and abs(r4['events'][-1]['assessment']['gapUm']-26.1)<1e-9 and
           r4['events'][-1]['assessment']['issues']==[] and len(r4['orientationWitnesses'])==len(r4['programWitnesses'])==1,
           'exact one actual accepted simulated link and recorded second contact')
        program=r4['programWitnesses'][0]
        require(program['first']==r1['setup']['pendingProgram'] and program['second'] is not None and program['first']['loopUm']==program['second']['loopUm']==160 and
                program['first']['channel']==1 and program['second']['channel']==2 and program['first']['calibrated'] is False and program['second']['calibrated'] is False and
                sorted(x['name'] for x in geometry)==sorted(['Accepted ribbon '+program['bondId'],'Accepted contact PAD-A','Accepted contact PAD-B']),
                'actual uncalibrated per-contact program and source-attached accepted mesh identity')
        picture('accepted-parked-xr')
        require(raw(peer)==accepted and peer_try() is False,'writer still exclusive after actual accepted link')
        note('actual-xr-events',page.evaluate('xrEvents'));note('actual-renderer-witnesses',page.evaluate('qaRendererWitnesses'))
        page.evaluate('qaXRSession.end()');page.wait_for_function("document.querySelector('.palace-vr-enter').textContent==='Enter VR'")
        page.wait_for_function("qaRendererCanvas.parentElement===qaRendererParent&&qaRendererCanvas.getContext('webgl2')===qaRendererContext")
        q=waitq(lambda q:phase(q,'reset') and state(q)['revision']==1,False,True)
        parked,_,g,_=snapshot('ordinary-parked',q);require(parked==accepted and g==geometry,'ordinary renderer restore exact raw and same geometry')
        picture('ordinary-parked')
        # Capture full actual session event history before normal reload.
        note('session-ended-events',page.evaluate('xrEvents'));fixture['visitorFinal']=visitor_ui(page)
        expected_lease=None
        require(page.reload(wait_until='domcontentloaded').status==200,'ordinary real reload')
        q=wait(page,lambda q:owner(q) and phase(q,'reset') and state(q)['revision']==1,False)
        capture_renderer();alive();expected_lease=exclusive()
        q=waitq(lambda q:phase(q,'reset') and state(q)['revision']==1,False,True)
        restored,rr,g,t=snapshot('reloaded-parked',q)
        require(restored==accepted and rr==r4 and g==geometry and not t and raw(peer)==accepted and peer_try() is False,
                'same exact raw/accepted program and source geometry after real reload; peer still denied')
        picture('reloaded-parked')
        require(visitor_ui(page)==visitor_expected and fixture['visitorFinal']==fixture['visitorStartup']==visitor_expected,'exact anonymous visitor unchanged')
        page.close()
        # Wait for browser's real pagehide lease retirement; do not write raw
        # or take over a live writer. One normal same-origin peer lock query.
        peer.wait_for_function("async k=>!(await navigator.locks.query()).held.some(x=>x.name===k)",arg=key,timeout=30000)
        require(peer_try() is True and raw(peer)==accepted,'successor exclusive and exact retained accepted raw')
        note('successor-exclusive',{'rawSHA256':digest(accepted),'acceptedRevision':1,'acquired':True})
        require(fixture['apiRequests']==[{'url':world_url,'method':'GET'}]*2 and
          sorted((x['kind'],x['url'],x['method'],x['status'],x['fulfilled'],x['hasCookie'],x['hasAuthorization']) for x in fixture['handled'])==
          sorted([('visitor-world',world_url,'GET',200,True,False,False)]*2+[('inert-peer',peer_url,'GET',200,True,False,False)]) and
          sorted((x['url'],x['method'],x['status']) for x in fixture['responses'])==sorted([(world_url,'GET',200)]*2+[(peer_url,'GET',200)]) and
          result.get('donorResponses') and all(x['glbSHA']==SOURCE for x in result['donorResponses']) and
          not result['errors'] and all(x['status']<400 for x in result['responses']),'exact loopback visitor fixture/no errors')
        result['verified']=True;result['finalRawSHA256']=digest(accepted);result['finalRun']=r4;save()
    except BaseException:
        result['failure']=traceback.format_exc()
        if not page.is_closed():
            for label,fn in [('lastAudit',lambda:audit(page)),('lastOrdinaryAudit',lambda:audit(page,False)),('lastRaw',lambda:raw(page)),('lastEvents',lambda:page.evaluate('xrEvents')),('lastHealth',health)]:
                try:result[label]=fn()
                except Exception as e:result[label]={'unavailable':str(e)}
            try:page.screenshot(path=str(out/'failure.png'))
            except Exception as e:result['failureScreenshotUnavailable']=str(e)
        save();raise
    finally:
        (out/'visitor-fixture.json').write_text(json.dumps(fixture,indent=2));save()
        try:
            if peer is not None and not peer.is_closed():peer.close()
            if not page.is_closed():page.close()
            context.close()
        finally:b.close()
