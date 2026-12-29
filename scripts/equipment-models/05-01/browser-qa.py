#!/usr/bin/env python3
"""Actual standalone Dektak candidate browser evidence, not real hardware."""
import argparse,functools,hashlib,http.server,json,pathlib,threading,time,csv,io
from playwright.sync_api import sync_playwright
from PIL import Image
STORE='bts.equipment.05-01.profile-witness.v1'
MODEL='f8e8c74e0ec9bf7221a6d7a5723e0c8977e7f4af195a229b1dcea63d48347cef'
SOLVER='1a0b2a3c379362c8740252f9bd483cfd732d39a3b728f91f7ca0ee3c79a83042'
FIXTURE='15e46eaddbf535b68fed2814e3b83aeb6230363130011881f50cfa4d26a6697c'
PATH='/equipment/05-01/current/'
def digest(data):return hashlib.sha256(data).hexdigest()
def audit(page):return page.evaluate('window.bts0501Audit()')
def settled(page,writer=True):
    page.wait_for_function('(want)=>{const a=window.bts0501Audit?.();return !!(a&&a.sourceOK&&a.healthy&&a.frameCount>0&&!a.transition&&a.writer===want)}',arg=writer,timeout=20000)
    return audit(page)
def click(page,selector):
    page.locator(selector).click();return settled(page)
def view(page,name,writer=True):
    page.locator('[data-view="'+name+'"]').click();page.locator('#viewport').scroll_into_view_if_needed();page.wait_for_timeout(180)
    return settled(page,writer)
def ray(page,key,action,finish=True):
    a=audit(page);pt=a['targets'][key];box=page.locator('#canvas').bounding_box()
    assert pt['inside'] and pt['hit']==action,(key,pt)
    page.mouse.click(box['x']+pt['x'],box['y']+pt['y'])
    return settled(page) if finish else audit(page)
def delayed_read(page):
    page.evaluate("""(()=>{const original=File.prototype.text;window.__qaOriginalText=original;File.prototype.text=function(){const file=this;return new Promise((resolve,reject)=>{window.__qaReleaseFile=()=>original.call(file).then(resolve,reject)})}})()""")
def release_read(page):page.evaluate("window.__qaReleaseFile();File.prototype.text=window.__qaOriginalText;delete window.__qaReleaseFile")
def quota(page):
    return page.evaluate("""(()=>{let lo=0,hi=16*1024*1024,seen=false;while(lo+1<hi){const n=Math.floor((lo+hi)/2);try{localStorage.setItem('__qaFill','x'.repeat(n));lo=n}catch(e){if(e.name!=='QuotaExceededError')throw e;seen=true;hi=n}}localStorage.setItem('__qaFill','x'.repeat(lo));return {seen,chars:lo}})()""")
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--public',type=pathlib.Path,required=True);ap.add_argument('--out',type=pathlib.Path,required=True);ap.add_argument('--chrome',required=True);ap.add_argument('--revision',required=True);ap.add_argument('--headful',action='store_true');args=ap.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    root=args.public/'equipment/05-01'
    assert digest((root/'dektakxt.glb').read_bytes())==MODEL and digest((root/'solver.mjs').read_bytes())==SOLVER and digest((root/'ionmill-input-example.json').read_bytes())==FIXTURE
    requests=[]
    class Server(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a):pass
        def do_GET(self):requests.append(self.path);super().do_GET()
    serv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Server,directory=str(args.public.resolve())))
    threading.Thread(target=serv.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{serv.server_port}{PATH}'
    result={'revision':args.revision,'mode':'actual Chrome software WebGL, virtual rigid contact only, no physical measurement or headset','source':{'modelSha256':MODEL,'solverSha256':SOLVER,'fixtureSha256':FIXTURE},'actions':[],'screenshots':[],'pageErrors':[],'consoleErrors':[],'requests':requests}
    def log(name,a,extra=None):
        d={'step':name,'audit':a}
        if extra is not None:d['extra']=extra
        result['actions'].append(d)
    def open_page(ctx,label):
        page=ctx.new_page();page.on('pageerror',lambda err:result['pageErrors'].append({'page':label,'error':str(err)}));page.on('console',lambda m:result['consoleErrors'].append({'page':label,'text':m.text}) if m.type=='error' else None)
        page.goto(url,wait_until='networkidle');return page
    def cap(page,name,full=False):
        page.evaluate('document.fonts.ready');page.wait_for_timeout(180);path=args.out/(name+'.png');page.screenshot(path=str(path),full_page=full,animations='disabled')
        with Image.open(path) as im:
            w,h=im.size;assert w>300 and h>300 and len(im.convert('RGB').resize((80,80)).getcolors(6400) or [])>20
        result['screenshots'].append({'file':path.name,'width':w,'height':h,'sha256':digest(path.read_bytes()),'fullPage':full,'theme':page.evaluate('getComputedStyle(document.documentElement).getPropertyValue("--paper").trim()')})
    def export(page,selector,name):
        with page.expect_download() as dl:page.locator(selector).click()
        f=args.out/name;dl.value.save_as(str(f));return f
    def cleanup(page):
        a=audit(page)['state']
        if a['down']:click(page,'#tower')
        if a['loaded'] and not a['hood']:click(page,'#hood')
        if a['loaded']:click(page,'#load')
        if audit(page)['state']['hood']:click(page,'#hood')
        if audit(page)['state']['power']:click(page,'#power')
        return settled(page)
    try:
      with sync_playwright() as p:
        b=p.chromium.launch(executable_path=args.chrome,headless=not args.headful,args=['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        result['browserVersion']=b.version
        ctx=b.new_context(viewport={'width':1440,'height':1100},color_scheme='light',accept_downloads=True)
        pg=open_page(ctx,'desktop');a=settled(pg);assert a['source']['sha']==MODEL and a['source']['triangles']==5613 and a['source']['couponObjects']==1
        assert not any(a['state'][k] for k in ['power','hood','down','loaded','hold']) and a['raw'] is None
        log('safe cold initial exact source',a);cap(pg,'01-overview-light',True)
        for name in ['front','rear','side','quarter']:
            view(pg,name);cap(pg,'02-'+name)
        view(pg,'overview');before=a['raw'];a=click(pg,'#scan');assert a['raw']==before and 'Power on' in pg.locator('#action-status').inner_text();log('cold scan refusal',a)
        a=ray(pg,'power','power');assert a['state']['power'];a=ray(pg,'hood','hood');assert a['state']['hood'] and abs(a['source']['hood']+64*3.141592653589793/180)<1e-9
        log('trusted source power and hood rays',a);view(pg,'cradle');cap(pg,'03-parked-open')
        a=ray(pg,'coupon','load');assert a['state']['loaded'] and a['source']['body']==a['source']['seat'];log('trusted original coupon transfer to exact seat',a)
        a=click(pg,'#hood');assert not a['state']['hood'];view(pg,'front');a=ray(pg,'tower','tower');assert a['state']['down'];log('trusted source tower ray',a);view(pg,'stage');cap(pg,'04-seated-stylus')
        view(pg,'display');before=audit(pg);ray(pg,'scan','scan',False)
        pg.wait_for_function('([stage,body])=>{const a=window.bts0501Audit?.();return a?.transition&&Math.abs(a.source.stage[2]-stage[2])>.00001&&Math.abs((a.source.body[2]-body[2])-(a.source.stage[2]-stage[2]))<1e-8}',arg=[before['source']['stage'],before['source']['body']])
        log('actual scan stage and same coupon move together',audit(pg))
        a=settled(pg);r=a['state']['receipt']['original'];assert abs(r['meanStepUm']-9.993)<1e-10 and r['referenceExpandedUm']==.029
        assert [q['direction'] for q in r['runs']]==['forward','reverse'] and r['runs'][1]['trace'][-1]['time']==4.4
        assert all(a['state']['receipt'][k] is False for k in ['measurementPerformed','calibrated','materialChanged'])
        log('exact virtual reference acquisition',a);mounted_raw=a['raw'];mounted_count=a['state']['eventCount'];cap(pg,'05-reference-trace',True)
        rfile=export(pg,'#export-result','reference-trace.json');assert json.loads(rfile.read_text())==r
        cfile=export(pg,'#export-csv','reference-trace.csv');rows=list(csv.reader(io.StringIO(cfile.read_text())));assert len(rows)==803 and rows[0][0]=='sampleId'
        # Playwright select_option dispatches synthetic input/change (v1.57.0
        # injectedScript.ts); the production control deliberately ignores it.
        # Use genuine Chromium keyboard events and passively witness the native
        # trusted change, actual DOM selection and exact durable settings event.
        selection=pg.locator('[data-setting="range"]')
        pg.evaluate("""()=>{window.__qaRangeChanges=[];document.querySelector('[data-setting="range"]').addEventListener('change',ev=>window.__qaRangeChanges.push({trusted:ev.isTrusted,value:ev.target.value}),{capture:true})}""")
        def range_observation(page,selected):
            return {'domValue':selected.input_value(),'changes':page.evaluate('window.__qaRangeChanges.slice()'),
                    'status':page.locator('#action-status').inner_text(),'persistentRaw':page.evaluate('(k)=>localStorage.getItem(k)',STORE)}
        def choose_range(previous,key,value):
            selection.focus();pg.keyboard.press(key);current=settled(pg);details=range_observation(pg,selection)
            log('native keyboard digitizing span '+str(value),current,details)
            assert details['domValue']==str(value) and details['changes'][-1:]==[{'trusted':True,'value':str(value)}],details
            assert current['writer'] and current['state']['range']==value and current['state']['eventCount']==previous['state']['eventCount']+1 and current['state']['receipt'] is None
            assert current['raw']!=previous['raw'] and details['persistentRaw']==current['raw'] and json.loads(current['raw'])['events'][-1]['command']=={'type':'settings','key':'range','value':value},details
            return current
        a=settled(pg);log('mounted original span before keyboard change',a,range_observation(pg,selection))
        assert a['state']['range']==65.5 and selection.input_value()=='65.5'
        a=choose_range(a,'ArrowUp',6.5);prior=a
        a=click(pg,'#scan');details=range_observation(pg,selection)
        log('vertical range refused without mutation',a,details)
        assert a['raw']==prior['raw'] and details['persistentRaw']==prior['raw'] and a['state']['eventCount']==prior['state']['eventCount'] and a['state']['receipt'] is None and a['writer']
        assert details['status']=='Profile exceeds selected LVDT range; choose a larger range or shorter path.',details
        restored=choose_range(a,'ArrowDown',65.5)
        assert range_observation(pg,selection)['changes']==[{'trusted':True,'value':'6.5'},{'trusted':True,'value':'65.5'}]
        a=cleanup(pg);assert not any(a['state'][k] for k in ['power','hood','down','loaded','hold'])
        pg.locator('#theme').click();pg.locator('#theme').click();pg.wait_for_timeout(200);assert audit(pg)['source']['background']!=before['source']['background'];cap(pg,'06-dark-terminal',True)
        click(pg,'#power');click(pg,'#hood');pg.locator('#example').click();pg.wait_for_function('window.bts0501Audit?.().state?.sample.sampleId==="AU-STEP-TRANSFER"');a=settled(pg);assert a['state']['sample']['sampleId']=='AU-STEP-TRANSFER' and not a['state']['loaded'] and a['state']['sample']['map']['row']==8
        click(pg,'#load');click(pg,'#hood');click(pg,'#tower');a=click(pg,'#scan');r=a['state']['receipt']['original'];assert abs(r['runs'][0]['signedStepUm']+.06)<1e-10 and r['referenceExpandedUm'] is None
        log('exact pinned original 04-04 handoff scan',a);cap(pg,'07-handoff-trace',True);a=cleanup(pg)
        saved=a['raw'];fp=export(pg,'#export','journal.json');assert fp.read_text()==saved
        peer=open_page(ctx,'peer');pa=settled(peer,False);assert pa['raw']==saved and peer.locator('#power').is_disabled()
        pg.close();peer.reload(wait_until='networkidle');pa=settled(peer);assert pa['raw']==saved;log('exclusive peer handoff',pa)
        delayed_read(peer);peer.locator('#import').set_input_files(str(fp));peer.wait_for_function('typeof window.__qaReleaseFile==="function"')
        click(peer,'#power');newer=click(peer,'#power');release_read(peer);peer.wait_for_function('document.querySelector("#action-status").textContent.includes("Import refused")');assert audit(peer)['raw']==newer['raw']
        log('stale async terminal journal import refused',audit(peer));peer.once('dialog',lambda dialog:dialog.accept());peer.locator('#import').set_input_files(str(fp));peer.wait_for_function('(raw)=>window.bts0501Audit?.().raw===raw',arg=saved);settled(peer)
        click(peer,'#hood');rawfile=args.out/'user-surface.json';rawfile.write_text(json.dumps({'schema':'bts.surface-line.v1','sampleId':'QA-user-step','revision':2,'segments':[[-700,0,0],[0,700,.2]],'edgeUm':0}))
        delayed_read(peer);peer.locator('#surface-file').set_input_files(str(rawfile));peer.wait_for_function('typeof window.__qaReleaseFile==="function"')
        click(peer,'#hood');newer=click(peer,'#hood');release_read(peer);peer.wait_for_function('document.querySelector("#action-status").textContent.includes("Surface declaration refused")');assert audit(peer)['raw']==newer['raw']
        log('stale asynchronous surface declaration refused',audit(peer));peer.locator('#surface-file').set_input_files(str(rawfile));peer.wait_for_function('window.bts0501Audit?.().state?.sample.sampleId==="QA-user-step"');settled(peer);click(peer,'#power');click(peer,'#load');click(peer,'#hood');a=click(peer,'#tower');prior=a['state']['eventCount']
        assert peer.evaluate("(()=>{const ext=document.querySelector('#canvas').getContext('webgl2').getExtension('WEBGL_lose_context');if(!ext)return false;window.__qaLoss=ext;ext.loseContext();return true})()")
        peer.wait_for_function('window.bts0501Audit?.().contextEvents.some(x=>x.type==="lost")');a=audit(peer);assert a['state']['hold'] and a['state']['eventCount']==prior+1 and not a['writer'] and a['contextEvents'][-1]['trusted'];assert peer.locator('#labels .tag').count()==0
        held=a['raw'];log('native context loss held custody',a);cap(peer,'08-native-hold')
        peer.evaluate('window.__qaLoss.restoreContext()');peer.wait_for_function('window.bts0501Audit?.().contextEvents.some(x=>x.type==="restored")');assert not audit(peer)['writer'] and peer.locator('#viewport-fault').is_hidden()
        peer.reload(wait_until='networkidle');a=settled(peer);assert a['raw']==held and a['state']['hold'];click(peer,'#recover');a=settled(peer);assert not any(a['state'][k] for k in ['power','hood','down','loaded','hold'])
        log('held same-coupon ordered recovery',a)
        lc=b.new_context(viewport={'width':1200,'height':900});loss=open_page(lc,'quota-plus-GL');settled(loss);click(loss,'#power');click(loss,'#hood');click(loss,'#load');click(loss,'#hood');a=click(loss,'#tower');raw=a['raw'];n=a['state']['eventCount']
        qinfo=quota(loss);assert qinfo['seen'] and qinfo['chars']>1000000
        assert loss.evaluate("(()=>{const ext=document.querySelector('#canvas').getContext('webgl2').getExtension('WEBGL_lose_context');if(!ext)return false;window.__qaLoss=ext;ext.loseContext();return true})()")
        loss.wait_for_function('window.bts0501Audit?.().contextEvents.some(x=>x.type==="lost")');a=audit(loss);assert not a['writer'] and not a['state']['hold'] and a['raw']==raw and a['state']['eventCount']==n and loss.evaluate('(k)=>localStorage.getItem(k)',STORE)==raw
        assert 'Could not persist recovery hold' in loss.locator('#action-status').inner_text();log('real quota rejects native hold; no fabricated hold',a,qinfo)
        loss.evaluate('window.__qaLoss.restoreContext()');loss.wait_for_function('window.bts0501Audit?.().contextEvents.some(x=>x.type==="restored")');assert not audit(loss)['writer']
        loss.evaluate('localStorage.removeItem("__qaFill")');loss.reload(wait_until='networkidle');a=settled(loss);assert a['raw']==raw and a['state']['loaded'] and a['state']['down'];a=cleanup(loss);log('new authority safely cleans exact prior custody',a);lc.close()
        # A real denied getItem over preseeded mounted raw must not fabricate
        # a parked reference, graph, sequence, diagnostic scene or empty export.
        dc=b.new_context(viewport={'width':1200,'height':900},accept_downloads=True)
        dc.add_init_script(f"""(()=>{{if(!sessionStorage.getItem('__qaDenySeed')){{
          const key={json.dumps(STORE)},raw={json.dumps(mounted_raw)};
          localStorage.setItem(key,raw);sessionStorage.setItem('__qaDenySeed','1');
          const get=Storage.prototype.getItem,set=Storage.prototype.setItem;
          window.__qaUnderlyingRaw=()=>get.call(localStorage,key);window.__qaDeniedWrites=0;
          Storage.prototype.getItem=function(k){{if(k===key)throw new DOMException('QA denied mounted journal read','SecurityError');return get.call(this,k)}};
          Storage.prototype.setItem=function(k,v){{if(k===key)window.__qaDeniedWrites++;return set.call(this,k,v)}};
        }}}})()""")
        denied=open_page(dc,'denied-mounted-read');a=settled(denied,False)
        assert a['unknownSaved'] and a['state'] is None and a['source'] is None and a['targets']=={} and a['raw'] is None and not a['repairOnly']
        assert denied.evaluate('window.__qaDeniedWrites')==0 and denied.evaluate('window.__qaUnderlyingRaw()')==mounted_raw
        assert denied.locator('#export').is_disabled() and denied.locator('#power').is_disabled() and denied.locator('#import').is_disabled() and denied.locator('#repair-journal').is_hidden()
        assert denied.locator('#sample-id').inner_text()=='Saved coupon unknown' and denied.locator('#sequence').inner_text()=='REV —'
        assert denied.locator('#custody-status').inner_text()=='Unknown' and denied.locator('#graph').is_hidden() and denied.locator('#runs tr').count()==0 and denied.locator('#labels .tag').count()==0
        assert denied.locator('#viewport-fault').is_visible() and 'Saved custody unknown' in denied.locator('#viewport-fault').inner_text()
        log('denied startup saved read leaves all custody/scene/diagnostics unknown, no writes or export',a);cap(denied,'11-denied-read-unknown',True)
        denied.reload(wait_until='networkidle');a=settled(denied);assert a['raw']==mounted_raw and a['state']['eventCount']==mounted_count and a['state']['loaded'] and a['state']['down'] and not a['unknownSaved'] and a['source'] is not None
        log('reload after denied-read retrieves exact prior mounted journal without mutation',a);dc.close()
        rc=b.new_context(viewport={'width':1200,'height':900},accept_downloads=True)
        # Fixed adversarial UTF-16 code units. Transport only numbers through
        # Playwright, not a JS string containing isolated surrogates.
        units=[*map(ord,'invalid raw '),0,0xd800,13,10,0xdc00,*map(ord,' profile')]
        bad=''.join(chr(x) for x in units)
        expected_bytes=b''.join(x.to_bytes(2,'little') for x in units)
        assert expected_bytes==bad.encode('utf-16le','surrogatepass')
        rc.add_init_script(f"""(()=>{{if(!sessionStorage.getItem('__qaSeed')){{
          const key={json.dumps(STORE)},expected={json.dumps(units)},raw=String.fromCharCode(...expected);
          localStorage.setItem(key,raw);sessionStorage.setItem('__qaSeed','1');
          const live=localStorage.getItem(key);window.__qaCorruptSeedUnits=Array.from({{length:live.length}},(_,i)=>live.charCodeAt(i));
        }}}})()""")
        def corrupt_observation(page):
            # Copy every audit field except the raw string. Its exact code units
            # are retained as numeric arrays, with a same-browser equality test.
            d=page.evaluate("""key=>{const a=window.bts0501Audit(),safe={...a};delete safe.raw;
              const raw=a.raw,stored=localStorage.getItem(key),code=s=>typeof s==='string'?Array.from({length:s.length},(_,i)=>s.charCodeAt(i)):null;
              return {audit:safe,rawCodeUnits:code(raw),storageCodeUnits:code(stored),seedCodeUnits:window.__qaCorruptSeedUnits??null,
                rawLength:typeof raw==='string'?raw.length:null,storageLength:typeof stored==='string'?stored.length:null,seedLength:window.__qaCorruptSeedUnits?.length??null,
                rawSameAsStorage:typeof raw==='string'&&raw===stored,
                authority:document.querySelector('#authority').textContent,authorityFault:document.querySelector('#authority').dataset.fault,
                status:document.querySelector('#action-status').textContent,statusFault:document.querySelector('#action-status').dataset.fault,
                writerText:document.querySelector('#writer').textContent};
            }""",STORE)
            d['expectedCodeUnits']=units
            d['graphHidden']=page.locator('#graph').is_hidden();d['sampleText']=page.locator('#sample-id').inner_text();d['custodyText']=page.locator('#custody-status').inner_text()
            d['labelCount']=page.locator('#labels .tag').count();d['powerDisabled']=page.locator('#power').is_disabled();d['importDisabled']=page.locator('#import').is_disabled()
            d['exportDisabled']=page.locator('#export').is_disabled();d['repairVisible']=page.locator('#repair-journal').is_visible()
            return d
        def log_corrupt(name,proof):
            log(name,proof['audit'],{k:v for k,v in proof.items() if k!='audit'})
        repair=open_page(rc,'repair')
        proof=corrupt_observation(repair);log_corrupt('corrupt startup before exclusive repair readiness',proof)
        cap(repair,'12-corrupt-initial-observation',True)
        # Generic settled(False) only means no writer; healthy is set before
        # awaiting the lease. Wait for true repair-only authority or the app's
        # definitive explicit refusal, still requiring repair-only to proceed.
        try:
            repair.wait_for_function("""()=>{const a=window.bts0501Audit?.(),msg=document.querySelector('#authority')?.textContent??'';
                return !!(a&&a.sourceOK&&a.healthy&&a.frameCount>0&&!a.transition&&!a.writer&&a.repairOnly)||
                  /no exclusive repair lease|^Persistent journal inaccessible:|^Startup refused:|^Persistent storage unreadable/.test(msg)
               }""",timeout=20000)
        except Exception:
            proof=corrupt_observation(repair);log_corrupt('corrupt repair readiness timeout',proof);raise
        proof=corrupt_observation(repair);log_corrupt('corrupt saved state exact independent code-unit and terminal authority observation',proof)
        cap(repair,'13-corrupt-terminal-observation',True)
        a=proof['audit']
        assert proof['seedCodeUnits']==units and proof['seedLength']==len(units),proof
        assert proof['storageCodeUnits']==units and proof['storageLength']==len(units),proof
        assert proof['rawCodeUnits']==units and proof['rawLength']==len(units) and proof['rawSameAsStorage'],proof
        assert a['repairOnly'] and not a['writer'] and proof['writerText']=='REPAIR ONLY' and proof['repairVisible'],proof
        assert a['unknownSaved'] and a['state'] is None and a['source'] is None and a['targets']=={},proof
        assert proof['graphHidden'] and proof['sampleText']=='Saved coupon unknown' and proof['custodyText']=='Unknown',proof
        assert proof['labelCount']==0 and proof['powerDisabled'] and proof['importDisabled'] and not proof['exportDisabled'],proof
        corrupt_export=export(repair,'#export','corrupt-raw.utf16le.bin')
        actual_bytes=corrupt_export.read_bytes();proof['downloadedByteHex']=actual_bytes.hex();proof['expectedByteHex']=expected_bytes.hex()
        log_corrupt('corrupt forensic download exact original code-unit bytes',proof)
        assert actual_bytes==expected_bytes,proof
        qinfo=quota(repair);repair.once('dialog',lambda d:d.accept());repair.locator('#repair-journal').click();repair.wait_for_function('document.querySelector("#action-status").textContent.includes("Repair refused")')
        proof=corrupt_observation(repair);proof['quota']=qinfo;log_corrupt('actual quota refused corrupt repair with exact raw retained',proof)
        a=proof['audit']
        assert proof['storageCodeUnits']==units and proof['storageLength']==len(units) and proof['rawCodeUnits']==units and proof['rawLength']==len(units) and proof['rawSameAsStorage'],proof
        assert a['repairOnly'] and not a['writer'] and a['unknownSaved'] and a['state'] is None and a['source'] is None and a['targets']=={},proof
        repair.evaluate('localStorage.removeItem("__qaFill")');repair.once('dialog',lambda d:d.accept());repair.locator('#repair-journal').click();a=settled(repair)
        log('explicit corrupt raw repair after actual quota refusal',a,{'quota':qinfo,'authority':repair.locator('#authority').inner_text(),'status':repair.locator('#action-status').inner_text(),'graphVisible':repair.locator('#graph').is_visible()})
        assert a['state']['eventCount']==0 and not a['unknownSaved'] and a['source'] is not None and repair.locator('#graph').is_visible();rc.close()
        # Exact model pin rejection with delayed legitimate solver response; no unhandled errors.
        mc=b.new_context(viewport={'width':1200,'height':900},accept_downloads=True);mc.add_init_script(f'localStorage.setItem({json.dumps(STORE)},{json.dumps(saved)})')
        badmodel=(root/'dektakxt.glb').read_bytes();badmodel=badmodel[:80]+bytes([badmodel[80]^1])+badmodel[81:]
        exactsolver=(root/'solver.mjs').read_bytes();timing={'model':False,'pending':None,'delay':None}
        def later(route):
            t=time.monotonic();time.sleep(.5);timing['delay']=(time.monotonic()-t)*1000;route.fulfill(status=200,content_type='text/javascript',body=exactsolver)
        def bad_route(route):
            route.fulfill(status=200,content_type='model/gltf-binary',body=badmodel);timing['model']=True
            if timing['pending'] is not None:later(timing.pop('pending'))
        def solver_route(route):
            if timing['model']:later(route)
            else:timing['pending']=route
        mc.route('**/equipment/05-01/dektakxt.glb',bad_route);mc.route('**/equipment/05-01/solver.mjs',solver_route)
        tam=open_page(mc,'tampered-model');tam.wait_for_function('document.querySelector("#authority").dataset.fault==="true"')
        a=audit(tam);assert not a['writer'] and not a['sourceOK'] and a['raw']==saved and timing['delay']>=500
        assert 'Original model integrity mismatch.' in tam.locator('#authority').inner_text() and a['state'] is None and a['source'] is None;assert export(tam,'#export','tampered-model-retained-raw.utf16le.bin').read_bytes()==saved.encode('utf-16le','surrogatepass')
        log('tampered model refused while exact solver delayed',a,{'delayMs':timing['delay']});mc.close()
        tc=b.new_context(viewport={'width':1200,'height':900},accept_downloads=True);tc.add_init_script(f'localStorage.setItem({json.dumps(STORE)},{json.dumps(saved)});window.__qaBad=false');tc.route('**/equipment/05-01/solver.mjs',lambda route:route.fulfill(status=200,content_type='text/javascript',body='window.__qaBad=true;export const x=0;'))
        tam=open_page(tc,'tampered-solver');tam.wait_for_function('document.querySelector("#authority").dataset.fault==="true"');assert not tam.evaluate('window.__qaBad') and not audit(tam)['writer'] and audit(tam)['state'] is None and audit(tam)['source'] is None;assert export(tam,'#export','tampered-solver-retained-raw.utf16le.bin').read_bytes()==saved.encode('utf-16le','surrogatepass');log('tampered solver never executes',audit(tam));tc.close()
        nc=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1,color_scheme='dark')
        def narrow_widths(page):
            # A classic vertical scrollbar can make innerWidth wider than the
            # usable CSS layout area. Inspect the actual root/body boundary.
            return page.evaluate("""()=>{const root=document.documentElement,body=document.body,v=window.visualViewport;return {
               innerWidth,innerHeight,devicePixelRatio,scrollX,scrollY,
               visualViewport:v?{width:v.width,height:v.height,scale:v.scale}:null,
               rootClientWidth:root.clientWidth,rootScrollWidth:root.scrollWidth,bodyClientWidth:body.clientWidth,bodyScrollWidth:body.scrollWidth,
               classicScrollbarWidth:innerWidth-root.clientWidth,
               exactNoOverflow:root.scrollWidth===root.clientWidth&&body.scrollWidth<=root.clientWidth&&scrollX===0
             }}""")
        mob=open_page(nc,'narrow');a=settled(mob);widths=narrow_widths(mob)
        log('narrow initial layout dimensions',a,widths);cap(mob,'09-narrow-dark',True)
        assert widths['exactNoOverflow'],widths
        for selector in ['#power','#hood','#load','#hood','#tower','#scan']:mob.locator(selector).tap();a=settled(mob)
        widths=narrow_widths(mob);log('narrow touch-equivalent trace acquisition',a,widths);cap(mob,'10-narrow-trace',True)
        assert abs(a['state']['receipt']['original']['meanStepUm']-9.993)<1e-10 and widths['exactNoOverflow'],widths
        assert not result['pageErrors'],result['pageErrors']
        result['pass']=True;b.close()
    finally:
      (args.out/'evidence.json').write_text(json.dumps(result,indent=2)+'\n');serv.shutdown()
if __name__=='__main__':main()
