#!/usr/bin/env python3
"""Actual Chrome evidence harness for isolated 03-01 candidate, not run on physical equipment."""
import argparse, functools, hashlib, http.server, json, pathlib, threading, time
from playwright.sync_api import sync_playwright
from PIL import Image
STORE='bts.equipment.03-01.cold-witness.v1'
MODEL='a249afcf5cb5c7ad90d58d2efc2847404da54ebce53e496b0765f1e6c329074a'
SOLVER='9b53273379937229867c6d436aad17efc0a5cb9cd4c6a239a5b63b6fa9d9cf6b'
PATH='/equipment/03-01/current/'
def digest(data): return hashlib.sha256(data).hexdigest()
def audit(page): return page.evaluate('window.bts0301Audit()')
def settled(page,writer=True):
    page.wait_for_function('(want)=>{const a=window.bts0301Audit?.();return !!(a&&a.sourceOK&&a.healthy&&a.frameCount>0&&!a.transition&&a.writer===want)}',arg=writer,timeout=20000)
    return audit(page)
def click(page,selector):
    page.locator(selector).click()
    return settled(page)
def view(page,name,writer=True):
    page.locator('[data-view="'+name+'"]').click()
    page.locator('#viewport').scroll_into_view_if_needed()
    page.wait_for_timeout(180)
    return settled(page,writer)
def ray(page,key,action):
    a=audit(page); pt=a['targets'][key]; box=page.locator('#canvas').bounding_box()
    assert pt['inside'] and pt['hit']==action,(key,pt)
    page.mouse.click(box['x']+pt['x'],box['y']+pt['y'])
    return settled(page)
def delayed_file_read(page):
    page.evaluate("""(()=>{const original=File.prototype.text;window.__qaOriginalText=original;
      File.prototype.text=function(){const file=this;return new Promise((resolve,reject)=>{window.__qaReleaseFile=()=>original.call(file).then(resolve,reject)})}})()""")
def release_file_read(page):
    page.evaluate("window.__qaReleaseFile();File.prototype.text=window.__qaOriginalText;delete window.__qaReleaseFile")
def fill_quota(page):
    # Real origin storage writes until the browser's native QuotaExceededError.
    return page.evaluate("""(()=>{let lo=0,hi=16*1024*1024,seen=false;
      while(lo+1<hi){const n=Math.floor((lo+hi)/2);try{localStorage.setItem('__qaFill','x'.repeat(n));lo=n}
      catch(e){if(e.name!=='QuotaExceededError')throw e;seen=true;hi=n}}
      localStorage.setItem('__qaFill','x'.repeat(lo));return {seen,chars:lo}})()""")
def unknown_proof(page,a,*,denied=False,repair=False,exportable=False):
    # Capture actual UI/diagnostic state separately from saved raw bytes.
    d={'authority':page.locator('#authority').inner_text(),'action':page.locator('#action-status').inner_text(),
       'sequence':page.locator('#sequence').inner_text(),'cover':page.locator('#cover-status').inner_text(),'custody':page.locator('#custody-status').inner_text(),
       'pocket':page.locator('#pocket-status').inner_text(),'sample':page.locator('#sample').input_value(),'diameter':page.locator('#diameter').input_value(),
       'geometryHidden':page.locator('#geometry').is_hidden(),'chartHidden':page.locator('#chart').is_hidden(),
       'geometryChildren':page.locator('#geometry').evaluate('(e)=>e.childElementCount'),'chartChildren':page.locator('#chart').evaluate('(e)=>e.childElementCount'),
       'labels':page.locator('#labels .tag').count(),'journalRows':page.locator('#journal tr').count(),
       'canvasVisibility':page.locator('#canvas').evaluate('(e)=>getComputedStyle(e).visibility'),
       'faultVisible':page.locator('#viewport-fault').is_visible(),'faultText':page.locator('#viewport-fault').inner_text(),
       'exportDisabled':page.locator('#export').is_disabled(),'repairVisible':page.locator('#repair-journal').is_visible(),
       'writeDisabled':all(page.locator(q).is_disabled() for q in ['#cover','#transfer','#observe','#sample','#diameter','#import','#reset-journal','[data-exterior="source"]','[data-exterior="refined"]','[data-view="carrier"]','#labels-toggle'])}
    return d
def require_unknown(a,d,*,denied=False,repair=False,exportable=False):
    assert a['unknownSaved'] and a['storageDenied']==denied and not a['writer'] and a['repairOnly']==repair,a
    assert a['state'] is None and a['source'] is None and a['exterior'] is None and a['inspection'] is None and a['targets']=={} and a['detailTargets']=={},a
    assert d['sequence']=='REV —' and d['cover']=='Unknown' and d['custody']=='Unknown' and d['pocket']=='—' and d['sample']=='' and d['diameter']=='',d
    assert d['geometryHidden'] and d['chartHidden'] and d['geometryChildren']==0 and d['chartChildren']==0 and d['labels']==0 and d['journalRows']==0,d
    assert d['canvasVisibility']=='hidden' and d['faultVisible'] and 'Saved custody unknown' in d['faultText'],d
    assert d['writeDisabled'] and d['exportDisabled']==(not exportable) and d['repairVisible']==repair,d
    if denied:assert a['raw'] is None
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--public',type=pathlib.Path,required=True);ap.add_argument('--out',type=pathlib.Path,required=True);ap.add_argument('--chrome',required=True);ap.add_argument('--revision',required=True);ap.add_argument('--headful',action='store_true');args=ap.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    assert digest((args.public/'equipment/03-01/bjd-1800-witness.glb').read_bytes())==MODEL
    assert digest((args.public/'equipment/03-01/solver.mjs').read_bytes())==SOLVER
    requests=[]
    class Server(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a): pass
        def do_GET(self): requests.append(self.path); super().do_GET()
    serv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Server,directory=str(args.public.resolve())))
    threading.Thread(target=serv.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{serv.server_port}{PATH}'
    result={'revision':args.revision,'mode':'local runner actual Chrome, software WebGL, no physical Quest or scientific measurements','source':{'modelSha256':MODEL,'solverSha256':SOLVER},'observations':[],'actions':[],'screenshots':[],'pageErrors':[],'consoleErrors':[],'requests':requests}
    def log(name,a,extra=None):
        record={'step':name,'audit':a}
        if extra is not None: record['extra']=extra
        result['actions'].append(record)
    def observe_page(page,label):
        page.on('pageerror',lambda err:result['pageErrors'].append({'page':label,'error':str(err)}))
        page.on('console',lambda msg:result['consoleErrors'].append({'page':label,'text':msg.text}) if msg.type=='error' else None)
    def cap(page,name,full=False):
        page.evaluate('document.fonts.ready')
        page.wait_for_timeout(180)
        path=args.out/f'{name}.png'
        page.screenshot(path=str(path),full_page=full,animations='disabled')
        with Image.open(path) as im:
            assert im.width>300 and im.height>300
            w,h=im.size
            # This is a recorded visible viewport, not an automated photorealism or mesh-fidelity verdict.
            assert len(im.convert('RGB').resize((80,80)).getcolors(6400) or [])>20
        result['screenshots'].append({'file':path.name,'width':w,'height':h,'sha256':digest(path.read_bytes()),'fullPage':full,'viewport':page.viewport_size,'theme':page.evaluate('getComputedStyle(document.documentElement).getPropertyValue("--paper").trim()')})
    def open_page(ctx,label):
        q=ctx.new_page();observe_page(q,label);q.goto(url,wait_until='networkidle');return q
    try:
      with sync_playwright() as p:
        b=p.chromium.launch(executable_path=args.chrome,headless=not args.headful,args=['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        result['browserVersion']=b.version
        ctx=b.new_context(viewport={'width':1440,'height':1100},color_scheme='light',accept_downloads=True)
        pg=open_page(ctx,'desktop');a=settled(pg);assert a['source']['originalNodes'].count('witness')==1 and a['source']['witnessObjects']==1 and a['source']['triangles']==7484 and a['source']['sha']==MODEL
        assert a['state']['cover']=='closed' and a['state']['custody']=='parked' and a['raw'] is None
        log('desktop source and exclusive lease',a)
        cap(pg,'01-overview-light',True)
        for name in ['front','rear','side','quarter']:
            view(pg,name);cap(pg,'02-'+name)
        view(pg,'overview')
        initial_cover=a['source']['cover'];a=ray(pg,'cover','cover');assert a['state']['cover']=='open' and abs(a['source']['cover'][1]-initial_cover[1]-.3)<1e-9
        log('trusted source cover pointer',a);view(pg,'carrier');cap(pg,'03-open-carrier')
        for key in ['P1','P2','P3','P4','P5','P6']: assert audit(pg)['targets'][key]['hit']=='pocket:'+key[-1]
        a=ray(pg,'P4','pocket:4');assert a['state']['configuration']['pocket']==4
        log('trusted source pocket P4 pointer',a)
        pg.locator('#sample').fill('qa-inert-disc');pg.locator('#diameter').fill('105');a=click(pg,'[data-write=configure]');assert a['state']['fit']=={'clearanceMm':-.5,'fits':False}
        before=a['raw'];a=click(pg,'#transfer');assert a['raw']==before and a['state']['custody']=='parked' and 'Oversized' in pg.locator('#action-status').inner_text()
        log('oversized transfer refused without journal mutation',a);cap(pg,'04-oversize-refusal')
        pg.locator('#diameter').fill('100');a=click(pg,'[data-write=configure]');assert a['state']['fit']['clearanceMm']==2
        view(pg,'cradle');cap(pg,'05-parked-witness')
        a=ray(pg,'witness','transfer');assert a['state']['custody']=='seated' and a['source']['witnessObjects']==1
        assert all(abs(x-y)<1e-9 for x,y in zip(a['source']['body'],[.34,.979,-.188]))
        log('trusted same original witness transfer into P4',a);view(pg,'carrier');cap(pg,'06-seated-P4')
        before=a['raw'];a=click(pg,'#cover');assert a['raw']==before and 'Park' in pg.locator('#action-status').inner_text()
        view(pg,'optical')
        for angle,expected in [(45,4),(60,7),(0,0)]:
            if angle!=45:click(pg,'[data-angle="'+str(angle)+'"]')
            a=ray(pg,'card','observe');r=a['state']['receipt'];o=r['original']
            assert o['lightShadow']['shadowCells']==expected and o['sampleId']=='qa-inert-disc' and o['pocketId']=='P4'
            assert all(r[k] is False for k in ['materialChanged','measurementPerformed','calibrated','toolOperated'])
            result['observations'].append(r);log('trusted optical card '+str(angle),a);cap(pg,f'07-optics-{angle}',True)
        mounted_raw=a['raw'];mounted_state=a['state'];assert mounted_raw and mounted_state['custody']=='seated' and mounted_state['receipt'];before=a['raw'];bg=a['source']['background'];pg.locator('#theme').click();pg.locator('#theme').click();pg.wait_for_timeout(250)
        a=settled(pg);assert a['source']['background']!=bg and a['raw']==before;cap(pg,'08-dark-optical',True)
        view(pg,'carrier');a=ray(pg,'witness','transfer');assert a['state']['custody']=='parked';a=click(pg,'#cover');assert a['state']['cover']=='closed'
        log('same-body return and cover replacement',a);saved=a['raw'];assert saved
        with pg.expect_download() as dl:pg.locator('#export').click()
        fp=args.out/'exported-journal.json';dl.value.save_as(str(fp));assert fp.read_text()==saved
        result['journalSha256']=digest(fp.read_bytes())
        peer=open_page(ctx,'peer');a2=settled(peer,False);assert a2['state']==a['state'] and peer.locator('#cover').is_disabled();log('second tab inspection only',a2)
        pg.close();peer.reload(wait_until='networkidle');a2=settled(peer);assert a2['raw']==saved and a2['state']==a['state'];log('peer acquires released lease on reload',a2)
        # Current nonterminal custody cannot replace or reset the journal.
        a3=click(peer,'#cover');assert a3['raw']!=saved and peer.locator('#import').is_disabled() and peer.locator('#reset-journal').is_disabled()
        a3=click(peer,'#cover');assert a3['state']['cover']=='closed' and not peer.locator('#import').is_disabled()
        # Asynchronous file read: another complete round trip changes epoch and raw
        # even though the custody returns to the same terminal pose.
        delayed_file_read(peer)
        peer.locator('#import').set_input_files(str(fp));peer.wait_for_function('typeof window.__qaReleaseFile==="function"')
        click(peer,'#cover');newer=click(peer,'#cover');assert newer['raw']!=saved
        release_file_read(peer);peer.wait_for_function('document.querySelector("#action-status").textContent.includes("Import refused")')
        assert audit(peer)['raw']==newer['raw'];log('stale asynchronous import rejected after newer terminal actions',audit(peer))
        peer.once('dialog',lambda dialog:dialog.accept())
        peer.locator('#import').set_input_files(str(fp));peer.wait_for_function('(raw)=>window.bts0301Audit?.().raw===raw',arg=saved,timeout=10000)
        a3=settled(peer);assert a3['raw']==saved and a3['state']==a['state'];log('confirmed exact journal import from terminal',a3)
        # A file read already pending must not gain authority after context loss.
        delayed_file_read(peer);peer.locator('#import').set_input_files(str(fp));peer.wait_for_function('typeof window.__qaReleaseFile==="function"')
        assert peer.evaluate("(()=>{const ext=document.querySelector('#canvas').getContext('webgl2').getExtension('WEBGL_lose_context');if(!ext)return false;window.__qaPendingLoss=ext;ext.loseContext();return true})()")
        peer.wait_for_function('window.bts0301Audit?.().contextEvents.some(x=>x.type==="lost")')
        release_file_read(peer);peer.wait_for_function('document.querySelector("#action-status").textContent.includes("Import refused")')
        assert audit(peer)['raw']==saved and not audit(peer)['writer'];log('context loss revokes pending import token',audit(peer))
        peer.evaluate('window.__qaPendingLoss.restoreContext()');peer.wait_for_function('window.bts0301Audit?.().contextEvents.some(x=>x.type==="restored")')
        peer.reload(wait_until='networkidle');settled(peer)
        # Actual context loss while open/seated; no subsequent ordinary write permitted.
        click(peer,'#cover');click(peer,'#transfer');a3=audit(peer);prior=a3['state']['sequence']
        assert peer.evaluate("(()=>{const gl=document.querySelector('#canvas').getContext('webgl2');const ext=gl.getExtension('WEBGL_lose_context');if(!ext)return false;window.__qaLose=ext;ext.loseContext();return true})()")
        peer.wait_for_function('window.bts0301Audit?.().contextEvents.some(x=>x.type==="lost")',timeout=10000)
        a4=audit(peer);assert not a4['writer'] and not a4['healthy'] and a4['state']['hold'] and a4['state']['sequence']==prior+1 and a4['contextEvents'][-1]['trusted']
        assert peer.locator('#transfer').is_disabled() and peer.locator('#viewport-fault').is_visible() and peer.locator('#labels .tag').count()==0;held=a4['raw'];log('native WebGL loss and durable hold',a4);cap(peer,'09-context-hold')
        peer.evaluate('window.__qaLose.restoreContext()');peer.wait_for_function('window.bts0301Audit?.().contextEvents.some(x=>x.type==="restored")',timeout=15000)
        a5=audit(peer);assert a5['healthy'] and not a5['writer'] and a5['raw']==held and a5['contextEvents'][-1]['trusted'] and peer.locator('#viewport-fault').is_hidden()
        log('native context restoration remains inspection only',a5)
        peer.reload(wait_until='networkidle');a6=settled(peer);assert a6['state']['hold'] and a6['raw']==held
        click(peer,'#resume');a6=click(peer,'#transfer');a6=click(peer,'#cover');assert a6['state']['custody']=='parked' and a6['state']['cover']=='closed'
        log('recovered hold through explicit resume',a6)
        # Actual native browser quota failure must not replace the prior raw.
        qc=b.new_context(viewport={'width':1200,'height':900});quota=open_page(qc,'quota');settled(quota)
        before=click(quota,'[data-angle="0"]')['raw'];assert before
        qinfo=fill_quota(quota);assert qinfo['seen'] and qinfo['chars']>1000000
        quota.locator('#cover').click();quota.wait_for_function('document.querySelector("#action-status").dataset.fault==="true"')
        qa=audit(quota);assert qa['raw']==before and qa['state']['cover']=='closed' and qa['writer']
        assert quota.evaluate('(k)=>localStorage.getItem(k)',STORE)==before
        log('native quota failure retained exact raw',qa,qinfo)
        quota.evaluate('localStorage.removeItem("__qaFill")');assert click(quota,'#cover')['state']['cover']=='open';qc.close()
        # Real native quota failure during a genuine WebGL lost event: holding
        # custody must not be fabricated when storage rejects that new event.
        lc=b.new_context(viewport={'width':1200,'height':900})
        loss=open_page(lc,'quota-plus-GL-loss');settled(loss)
        click(loss,'#cover');la=click(loss,'#transfer');loss_raw=la['raw'];loss_sequence=la['state']['sequence']
        loss_body=la['source']['body'];assert loss_raw and la['state']['custody']=='seated' and not la['state']['hold']
        combined_quota=fill_quota(loss);assert combined_quota['seen'] and combined_quota['chars']>1000000
        assert loss.evaluate("(()=>{const ext=document.querySelector('#canvas').getContext('webgl2').getExtension('WEBGL_lose_context');if(!ext)return false;window.__qaQuotaLose=ext;ext.loseContext();return true})()")
        loss.wait_for_function('window.bts0301Audit?.().contextEvents.some(x=>x.type==="lost")')
        la=audit(loss);assert la['contextEvents'][-1]=={'type':'lost','trusted':True}
        assert not la['writer'] and not la['healthy'] and not la['state']['hold'] and la['state']['sequence']==loss_sequence
        assert la['raw']==loss_raw and la['source']['body']==loss_body and loss.evaluate('(k)=>localStorage.getItem(k)',STORE)==loss_raw
        assert 'Could not persist recovery hold' in loss.locator('#action-status').inner_text()
        assert loss.locator('#transfer').is_disabled() and loss.locator('#cover').is_disabled() and loss.locator('#viewport-fault').is_visible() and loss.locator('#labels .tag').count()==0
        log('native quota rejects genuine context-loss hold; exact seated raw retained without fabricated hold',la,combined_quota)
        cap(loss,'13-quota-loss-failed-hold')
        loss.evaluate('window.__qaQuotaLose.restoreContext()')
        loss.wait_for_function('window.bts0301Audit?.().contextEvents.some(x=>x.type==="restored")')
        la=audit(loss);assert la['contextEvents'][-1]=={'type':'restored','trusted':True} and la['healthy'] and not la['writer']
        assert la['raw']==loss_raw and not la['state']['hold'] and loss.locator('#transfer').is_disabled() and loss.locator('#viewport-fault').is_hidden()
        loss.evaluate('localStorage.removeItem("__qaFill")')
        assert not audit(loss)['writer'];assert loss.evaluate('(k)=>localStorage.getItem(k)',STORE)==loss_raw
        loss.reload(wait_until='networkidle');la=settled(loss);assert la['raw']==loss_raw and not la['state']['hold'] and la['state']['custody']=='seated'
        log('new authority resumes exact last committed seated state after failed hold',la)
        click(loss,'#transfer');la=click(loss,'#cover');assert la['state']['custody']=='parked' and la['state']['cover']=='closed'
        assert la['state']['sequence']==loss_sequence+2
        log('safe cleanup after failed hold requires new authority',la);lc.close()
        # Denied mounted raw at startup: no fictitious parked source, refined
        # scene, data, writer or export. Real underlying storage must survive.
        dc=b.new_context(viewport={'width':1200,'height':900},accept_downloads=True)
        dc.add_init_script(f"""(()=>{{if(!sessionStorage.getItem('__qaDenySeed')){{
          const key={json.dumps(STORE)},raw={json.dumps(mounted_raw)};
          localStorage.setItem(key,raw);sessionStorage.setItem('__qaDenySeed','1');
          const get=Storage.prototype.getItem,set=Storage.prototype.setItem;window.__qaUnderlyingRaw=()=>get.call(localStorage,key);window.__qaDeniedWrites=0;
          Storage.prototype.getItem=function(k){{if(k===key)throw new DOMException('QA denied mounted raw','SecurityError');return get.call(this,k)}};
          Storage.prototype.setItem=function(k,v){{if(k===key)window.__qaDeniedWrites++;return set.call(this,k,v)}};
        }}}})()""")
        denied=open_page(dc,'denied-mounted-startup');da=settled(denied,False);proof=unknown_proof(denied,da)
        proof.update({'underlyingRaw':denied.evaluate('window.__qaUnderlyingRaw()'),'deniedWrites':denied.evaluate('window.__qaDeniedWrites')})
        log('denied mounted startup no substituted source or refined scene',da,proof);cap(denied,'14-denied-mounted-unknown',True)
        require_unknown(da,proof,denied=True);assert proof['underlyingRaw']==mounted_raw and proof['deniedWrites']==0
        denied.reload(wait_until='networkidle');da=settled(denied)
        assert da['raw']==mounted_raw and da['state']==mounted_state and not da['unknownSaved'] and not da['storageDenied'] and da['source'] is not None and da['exterior'] is not None
        assert denied.locator('#chart').is_visible() and denied.locator('#geometry').is_visible()
        log('reload after denied startup restores exact mounted custody and optical receipt',da);dc.close()
        # Active native command CAS read denial in Exact source mode: no stale
        # source display, no old raw export, no write, released authority.
        ac=b.new_context(viewport={'width':1200,'height':900},accept_downloads=True)
        ac.add_init_script(f'if(!sessionStorage.getItem("__qaActiveSeed")){{localStorage.setItem({json.dumps(STORE)},{json.dumps(mounted_raw)});sessionStorage.setItem("__qaActiveSeed","1")}}')
        active=open_page(ac,'active-denied-CAS');aa=settled(active);assert aa['raw']==mounted_raw and aa['state']==mounted_state
        active.locator('[data-exterior="source"]').click();active.wait_for_function('window.bts0301Audit?.().exterior?.mode==="source"')
        active.evaluate("""key=>{const get=Storage.prototype.getItem,set=Storage.prototype.setItem;window.__qaUnderlyingRaw=()=>get.call(localStorage,key);window.__qaDeniedWrites=0;
          Storage.prototype.getItem=function(k){if(k===key)throw new DOMException('QA active CAS denied','SecurityError');return get.call(this,k)};
          Storage.prototype.setItem=function(k,v){if(k===key)window.__qaDeniedWrites++;return set.call(this,k,v)};
        }""",STORE)
        active.locator('#transfer').click();active.wait_for_function('window.bts0301Audit?.().unknownSaved===true')
        aa=audit(active);proof=unknown_proof(active,aa);proof.update({'underlyingRaw':active.evaluate('window.__qaUnderlyingRaw()'),'deniedWrites':active.evaluate('window.__qaDeniedWrites')})
        log('active native CAS denial hides exact source, prior custody and old raw',aa,proof);cap(active,'15-active-denied-unknown',True)
        require_unknown(aa,proof,denied=True);assert proof['underlyingRaw']==mounted_raw and proof['deniedWrites']==0
        active.reload(wait_until='networkidle');aa=settled(active);assert aa['raw']==mounted_raw and aa['state']==mounted_state and not aa['unknownSaved']
        log('new exclusive writer resumes exact mounted raw after active denial',aa)
        # A newly denied read before a real export click cannot use cached raw.
        active.evaluate("""key=>{const get=Storage.prototype.getItem,set=Storage.prototype.setItem;window.__qaUnderlyingRaw=()=>get.call(localStorage,key);window.__qaDeniedWrites=0;
          Storage.prototype.getItem=function(k){if(k===key)throw new DOMException('QA export CAS denied','SecurityError');return get.call(this,k)};
          Storage.prototype.setItem=function(k,v){if(k===key)window.__qaDeniedWrites++;return set.call(this,k,v)};
        }""",STORE)
        denied_downloads=[];active.on('download',lambda dl:denied_downloads.append(dl.suggested_filename));active.locator('#export').click()
        active.wait_for_function('window.bts0301Audit?.().unknownSaved===true');active.wait_for_timeout(180)
        aa=audit(active);proof=unknown_proof(active,aa);proof.update({'underlyingRaw':active.evaluate('window.__qaUnderlyingRaw()'),'deniedWrites':active.evaluate('window.__qaDeniedWrites'),'downloads':denied_downloads})
        log('real export click rechecks access and never downloads cached denied raw',aa,proof)
        require_unknown(aa,proof,denied=True);assert proof['underlyingRaw']==mounted_raw and proof['deniedWrites']==0 and proof['downloads']==[];ac.close()
        # Actual external localStorage.clear() produces a key-null event in
        # other tabs. Writer and inspection peer must invalidate stale custody.
        kc=b.new_context(viewport={'width':1200,'height':900})
        cw=open_page(kc,'clear-key-null-writer');settled(cw);click(cw,'#cover');click(cw,'#transfer');ca=click(cw,'#observe')
        before_clear=ca['raw'];assert before_clear and ca['state']['custody']=='seated'
        cr=open_page(kc,'clear-key-null-peer');ra=settled(cr,False);assert ra['raw']==before_clear and ra['state']==ca['state']
        actor=open_page(kc,'clear-key-null-actor');settled(actor,False)
        for page_to_observe in [cw,cr]:
            page_to_observe.evaluate("key=>{window.__qaClearEvents=[];window.addEventListener('storage',ev=>window.__qaClearEvents.push({key:ev.key,trusted:ev.isTrusted,oldValue:ev.oldValue,newValue:ev.newValue}))}",STORE)
        actor.evaluate('localStorage.clear()')
        for page_to_observe,name in [(cw,'writer'),(cr,'peer')]:
            page_to_observe.wait_for_function('window.bts0301Audit?.().unknownSaved===true&&window.__qaClearEvents?.some(e=>e.key===null&&e.trusted===true)')
            ca=audit(page_to_observe);proof=unknown_proof(page_to_observe,ca);proof.update({'events':page_to_observe.evaluate('window.__qaClearEvents'),'storageRaw':page_to_observe.evaluate('(k)=>localStorage.getItem(k)',STORE)})
            log('real key-null clear invalidates '+name+' and prior report',ca,proof)
            require_unknown(ca,proof);assert ca['raw'] is None and proof['storageRaw'] is None and any(x['key'] is None and x['trusted'] for x in proof['events'])
        cap(cw,'16-key-null-clear-unknown',True);actor.close();cr.close();cw.reload(wait_until='networkidle');ca=settled(cw)
        assert ca['state']['sequence']==0 and ca['state']['custody']=='parked' and ca['raw'] is None and not ca['unknownSaved']
        log('new exclusive writer after actual clear knows empty state',ca);kc.close()
        # Readable corrupt raw: exact numeric UTF-16 units, unknown scene,
        # repair-only lease, actual binary forensic download and quota refusal.
        units=[*map(ord,'not canonical: ⚠ broken 03-01 raw'),0,0xd800,13,10,0xdc00]
        corrupt=''.join(chr(x) for x in units);expected_bytes=b''.join(x.to_bytes(2,'little') for x in units)
        assert expected_bytes==corrupt.encode('utf-16le','surrogatepass')
        rc=b.new_context(viewport={'width':1200,'height':900},accept_downloads=True)
        rc.add_init_script(f"""(()=>{{if(!sessionStorage.getItem('__qaSeed')){{
          const key={json.dumps(STORE)},expected={json.dumps(units)},raw=String.fromCharCode(...expected);
          localStorage.setItem(key,raw);sessionStorage.setItem('__qaSeed','1');
          const live=localStorage.getItem(key);window.__qaCorruptSeedUnits=Array.from({{length:live.length}},(_,i)=>live.charCodeAt(i));
        }}}})()""")
        def corrupt_proof(page):
            d=page.evaluate("""key=>{const a=window.bts0301Audit(),safe={...a};delete safe.raw;
              const raw=a.raw,stored=localStorage.getItem(key),code=s=>typeof s==='string'?Array.from({length:s.length},(_,i)=>s.charCodeAt(i)):null;
              return {audit:safe,rawUnits:code(raw),storageUnits:code(stored),seedUnits:window.__qaCorruptSeedUnits??null,
               rawLength:typeof raw==='string'?raw.length:null,storageLength:typeof stored==='string'?stored.length:null,seedLength:window.__qaCorruptSeedUnits?.length??null,
               equalInBrowser:typeof raw==='string'&&raw===stored};
            }""",STORE)
            d.update(unknown_proof(page,d['audit']));d['expectedUnits']=units;return d
        def require_corrupt(d):
            require_unknown(d['audit'],d,repair=True,exportable=True)
            assert d['rawUnits']==units and d['storageUnits']==units and d['seedUnits']==units and d['equalInBrowser'],d
            assert d['rawLength']==d['storageLength']==d['seedLength']==len(units),d
        rep=open_page(rc,'repair');proof=corrupt_proof(rep);log('initial corrupt saved-state candidate',proof['audit'],{k:v for k,v in proof.items() if k!='audit'})
        try:
            rep.wait_for_function("""()=>{const a=window.bts0301Audit?.(),msg=document.querySelector('#authority')?.textContent??'';
              return !!(a&&a.sourceOK&&a.healthy&&a.frameCount>0&&!a.transition&&!a.writer&&a.repairOnly)||/no exclusive repair lease|Persistent storage unreadable|^Startup refused:/.test(msg)}""",timeout=20000)
        except Exception:
            proof=corrupt_proof(rep);log('corrupt repair readiness timeout',proof['audit'],{k:v for k,v in proof.items() if k!='audit'});raise
        proof=corrupt_proof(rep);log('terminal corrupt repair authority and exact UTF16 code units',proof['audit'],{k:v for k,v in proof.items() if k!='audit'});cap(rep,'17-corrupt-unknown',True);require_corrupt(proof)
        with rep.expect_download() as dl:rep.locator('#export').click()
        badfile=args.out/'corrupt-raw.utf16le.bin';dl.value.save_as(str(badfile));actual=badfile.read_bytes()
        log('actual forensic corrupt binary exact bytes',proof['audit'],{'expectedHex':expected_bytes.hex(),'actualHex':actual.hex()});assert actual==expected_bytes
        rquota=fill_quota(rep);assert rquota['seen']
        rep.once('dialog',lambda dialog:dialog.accept());rep.locator('#repair-journal').click()
        rep.wait_for_function('document.querySelector("#action-status").textContent.includes("Repair refused")')
        proof=corrupt_proof(rep);proof['quota']=rquota;log('native quota repair failed safely; exact corrupt raw retained',proof['audit'],{k:v for k,v in proof.items() if k!='audit'});require_corrupt(proof)
        rep.evaluate('localStorage.removeItem("__qaFill")');rep.once('dialog',lambda dialog:dialog.accept());rep.locator('#repair-journal').click()
        ra=settled(rep);assert ra['state']['sequence']==0 and ra['state']['custody']=='parked' and ra['state']['cover']=='closed' and not ra['unknownSaved']
        assert json.loads(ra['raw'])['events']==[] and ra['source'] is not None and ra['exterior'] is not None and rep.locator('#chart').is_visible() and rep.locator('#geometry').is_visible()
        log('explicit corrupt raw repair commits new empty journal',ra);rc.close()
        # Near-hard-limit and held recovery canonical files, imported only from terminal.
        capctx=b.new_context(viewport={'width':1440,'height':1100})
        cp=open_page(capctx,'capacity');settled(cp)
        template=json.loads(saved);commands=[{'type':'cover'},{'type':'transfer'}]
        while len(commands)<256:commands.append({'type':'angle','angleDeg':0 if len(commands)%2==0 else 45})
        for _ in range(4):commands.extend([{'type':'hold'},{'type':'resume'}])
        def capacity_file(name,cmds):
            data={'schema':template['schema'],'pins':template['pins'],'events':[{'sequence':i+1,'command':cmd} for i,cmd in enumerate(cmds)]}
            path=args.out/name;path.write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False));return path
        near=capacity_file('near-limit-journal.json',commands);heldfile=capacity_file('held-limit-journal.json',commands+[{'type':'hold'}])
        cp.once('dialog',lambda dialog:dialog.accept());cp.locator('#import').set_input_files(str(near))
        cp.wait_for_function('window.bts0301Audit?.().state?.sequence===264');ca=settled(cp)
        assert ca['state']['custody']=='seated' and cp.locator('#observe').is_disabled() and not cp.locator('#transfer').is_disabled()
        assert cp.locator('#import').is_disabled() and cp.locator('#reset-journal').is_disabled()
        click(cp,'#transfer');ca=click(cp,'#cover');assert ca['state']['sequence']==266 and ca['state']['cover']=='closed'
        log('near-hard-limit same-witness manual return and closure',ca)
        cp.once('dialog',lambda dialog:dialog.accept());cp.locator('#reset-journal').click();ca=settled(cp);assert ca['state']['sequence']==0
        cp.once('dialog',lambda dialog:dialog.accept());cp.locator('#import').set_input_files(str(heldfile))
        cp.wait_for_function('window.bts0301Audit?.().state?.sequence===265');ca=settled(cp)
        assert ca['state']['hold'] and cp.locator('#resume').is_disabled() and not cp.locator('#recover').is_disabled()
        before_body=ca['source']['body'];before_cover=ca['source']['cover']
        cp.locator('#recover').click()
        cp.wait_for_function('([body,cover])=>{const a=window.bts0301Audit?.();return a?.transition&&a.source.body.some((x,i)=>Math.abs(x-body[i])>.002)&&a.source.cover.every((x,i)=>Math.abs(x-cover[i])<1e-9)}',arg=[before_body,before_cover])
        log('explicit recovery moves body before cover',audit(cp))
        ca=settled(cp);assert ca['state']['sequence']==266 and ca['state']['custody']=='parked' and ca['state']['cover']=='closed' and not ca['state']['hold']
        assert ca['source']['witnessObjects']==1;log('held recovery terminal at capacity',ca);cap(cp,'12-capacity-recovery',True);capctx.close()
        # Tampered module is not executed, and saved canonical raw remains exportable.
        tc=b.new_context(viewport={'width':1200,'height':900},accept_downloads=True)
        tc.add_init_script(f'localStorage.setItem({json.dumps(STORE)},{json.dumps(saved)});window.__qaBadSolver=false')
        tc.route('**/equipment/03-01/solver.mjs',lambda route:route.fulfill(status=200,content_type='text/javascript',body='window.__qaBadSolver=true;export const x=0;'))
        tam=open_page(tc,'tampered-solver');tam.wait_for_function('document.querySelector("#authority")?.dataset.fault==="true"')
        ta=audit(tam);assert not ta['writer'] and not ta['sourceOK'] and not tam.evaluate('window.__qaBadSolver') and ta['raw']==saved
        assert tam.locator('#cover').is_disabled() and not tam.locator('#export').is_disabled()
        assert 'Original solver integrity mismatch.' in tam.locator('#authority').inner_text()
        assert tam.locator('#import').is_disabled() and tam.locator('#reset-journal').is_disabled()
        with tam.expect_download() as dl:tam.locator('#export').click()
        tampered_solver_raw=args.out/'tampered-solver-retained-raw.utf16le.bin';dl.value.save_as(str(tampered_solver_raw));assert tampered_solver_raw.read_bytes()==saved.encode('utf-16le','surrogatepass')
        proof=unknown_proof(tam,ta);log('tampered solver rejected before execution; exact forensic raw export retained',ta,proof);require_unknown(ta,proof,exportable=True);tc.close()
        # Force the exact V4 race: fail the model fast, but hold the real solver
        # response until the model has been fulfilled and a recorded delay elapsed.
        mc=b.new_context(viewport={'width':1200,'height':900},accept_downloads=True)
        mc.add_init_script(f'localStorage.setItem({json.dumps(STORE)},{json.dumps(saved)})')
        bad=(args.public/'equipment/03-01/bjd-1800-witness.glb').read_bytes();bad=bad[:80]+bytes([bad[80]^1])+bad[81:]
        exact_solver=(args.public/'equipment/03-01/solver.mjs').read_bytes();assert digest(exact_solver)==SOLVER
        timing={'modelFulfilled':False,'solverRoute':None,'solverDelayMs':None}
        def finish_solver(route):
            start=time.monotonic();time.sleep(.5);timing['solverDelayMs']=(time.monotonic()-start)*1000
            route.fulfill(status=200,content_type='text/javascript',body=exact_solver)
        def bad_model_route(route):
            route.fulfill(status=200,content_type='model/gltf-binary',body=bad);timing['modelFulfilled']=True
            if timing['solverRoute'] is not None:finish_solver(timing.pop('solverRoute'))
        def delayed_solver_route(route):
            if timing['modelFulfilled']:finish_solver(route)
            else:timing['solverRoute']=route
        mc.route('**/equipment/03-01/bjd-1800-witness.glb',bad_model_route)
        mc.route('**/equipment/03-01/solver.mjs',delayed_solver_route)
        tam=open_page(mc,'tampered-model');tam.wait_for_function('document.querySelector("#authority")?.dataset.fault==="true"')
        ta=audit(tam);assert not ta['writer'] and not ta['sourceOK'] and ta['raw']==saved and ta['state'] is None
        assert timing['modelFulfilled'] and timing['solverDelayMs'] is not None and timing['solverDelayMs']>=500
        assert 'Original model integrity mismatch.' in tam.locator('#authority').inner_text()
        assert tam.locator('#cover').is_disabled() and tam.locator('#transfer').is_disabled() and tam.locator('#import').is_disabled() and tam.locator('#reset-journal').is_disabled()
        assert not tam.locator('#export').is_disabled() and tam.locator('#viewport-fault').is_visible()
        assert tam.evaluate('(k)=>localStorage.getItem(k)',STORE)==saved
        with tam.expect_download() as dl:tam.locator('#export').click()
        tampered_model_raw=args.out/'tampered-model-retained-raw.utf16le.bin';dl.value.save_as(str(tampered_model_raw));assert tampered_model_raw.read_bytes()==saved.encode('utf-16le','surrogatepass')
        assert not [x for x in result['pageErrors'] if x['page']=='tampered-model'],result['pageErrors']
        proof=unknown_proof(tam,ta);proof['delayMs']=timing['solverDelayMs'];log('tampered model rejected during delayed real solver fetch; no page error, exact forensic raw retained',ta,proof);require_unknown(ta,proof,exportable=True);mc.close()
        nc=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1,color_scheme='dark')
        mob=open_page(nc,'narrow');ma=settled(mob);assert mob.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
        assert ma['source']['screen']['width']<=390 and ma['source']['screen']['height']>350
        cap(mob,'10-narrow-dark',True)
        mob.locator('#cover').tap();ma=settled(mob);assert ma['state']['cover']=='open'
        mob.locator('[data-pocket="2"]').tap();ma=settled(mob);assert ma['state']['configuration']['pocket']==2
        mob.locator('#transfer').tap();ma=settled(mob);assert ma['state']['custody']=='seated'
        mob.locator('#observe').tap();ma=settled(mob);assert ma['state']['receipt']['original']['lightShadow']['shadowCells']==4
        log('narrow touch-equivalent controls',ma);cap(mob,'11-narrow-seated-observation',True)
        assert mob.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
        assert not result['pageErrors'],result['pageErrors']
        result['pass']=True
        b.close()
    finally:
      (args.out/'evidence.json').write_text(json.dumps(result,indent=2)+'\n')
      serv.shutdown()
if __name__=='__main__': main()
