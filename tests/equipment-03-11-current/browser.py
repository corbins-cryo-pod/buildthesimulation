import argparse,functools,http.server,threading,pathlib,json,hashlib,math
from playwright.sync_api import sync_playwright
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('--public',required=True);p.add_argument('--out',required=True);p.add_argument('--chrome',required=True);args=p.parse_args()
root=pathlib.Path(args.public).resolve();out=pathlib.Path(args.out);out.mkdir(parents=True,exist_ok=True)
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root)));threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}';url=base+'/equipment-prototypes/03-11/current/'; key='bts.instrument.03-11.replay.v2'
checks=[];errors=[];network=[]
def check(value,name):
 assert value,name
 checks.append(name)
def audit(page):return page.evaluate('rtpCurrentAudit()')
def ready(page):page.wait_for_function('rtpCurrentAudit().canWrite&&!rtpCurrentAudit().flight')
def click(page,selector,expected=None):
 ready(page);before=len(audit(page)['events']);page.locator(selector).click();ready(page);now=audit(page)
 if expected:check(len(now['events'])==before+1 and now['events'][-1]['command']['type']==expected,'action '+expected)
 return now
def view(page,name):page.locator(f'[data-view={name}]').click();page.wait_for_timeout(180)
def shot(page,name,loc=None):
 (page.locator(loc) if loc else page).screenshot(path=str(out/name));Image.open(out/name).verify()
def direct(page,name,action,event):
 ready(page);a=audit(page);r=a['scene']['projections'][name];check(r['visible'],'source projection '+name);c=page.locator('#model').bounding_box();page.mouse.click(c['x']+r['x'],c['y']+r['y']);ready(page);v=audit(page);
 if not v['lastHit'] or v['lastHit']['action']!=action or len(v['events'])!=len(a['events'])+1:
  shot(page,'FAILED-'+name+'-'+event+'.png','#viewport');print('DIRECT FAILURE',name,event,v['lastHit'],r,v['state'],flush=True)
 check(v['lastHit']['action']==action and len(v['events'])==len(a['events'])+1 and v['events'][-1]['command']['type']==event,'trusted named ray '+name+' '+event);return v
def close_enough(a,b):return math.dist(a,b)<1e-6
def put(page,obj):page.locator('#session-file').set_input_files({'name':'session.json','mimeType':'application/json','buffer':obj.encode()})
def observe(page):page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:network.append(r.url))
def got(page):observe(page);page.goto(url);page.wait_for_function('window.rtpCurrentAudit?.().source!==null && window.rtpCurrentAudit?.().frames>0',timeout=30000)
def rawfile(path,raw):path.write_text(raw,encoding='utf-8')
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=args.chrome,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  context=browser.new_context(viewport={'width':1400,'height':1000},accept_downloads=True,color_scheme='light',device_scale_factor=1)
  page=context.new_page();got(page);ready(page);page.evaluate('document.fonts.ready')
  a=audit(page);check(a['source']=='25a24b3691c8dcdc026daf1b22ad9ee26cc72835c230b9260bd28d4a9e0ecac6' and len(a['nodes'])==166 and a['triangles']==37319,'exact authored donor');check(page.evaluate("['BTSBodoni','BTSCentury','BTSLabel'].every(x=>document.fonts.check('16px '+x))"),'site fonts ready')
  shot(page,'01-system-light.png');f=audit(page)['frames'];page.wait_for_timeout(350);check(audit(page)['frames']==f,'idle drawing stopped')
  click(page,'#drawer');check(audit(page)['state']['door']=='closed' and audit(page)['raw'] is None,'unlatched open refused without write')
  view(page,'panel');direct(page,'DoorUnlock','latch','UNLOCK');shot(page,'02-panel-unlock.png','#viewport')
  view(page,'drawer');v=direct(page,'DrawerGrip','drawer','OPEN');check(abs(v['scene']['drawerZ']-.23)<1e-7,'exact authored 230mm joint');shot(page,'03-open-drawer.png','#viewport')
  # Choose source disk by actual ray, fixed locator coordinates are never used.
  direct(page,'InertWitness','sample','LOAD');v=audit(page);check(close_enough(v['scene']['body'],v['scene']['anchor']),'same actual witness at source anchor');shot(page,'04-loaded-witness.png','#viewport')
  view(page,'tc');direct(page,'TCPlug','channel','CONNECT');v=audit(page);check(v['state']['channel'],'virtual TC source plug connected');shot(page,'05-tc-connected.png','#viewport')
  click(page,'#drawer','CLOSE');check(close_enough(audit(page)['scene']['body'],audit(page)['scene']['anchor']),'same source disk moved with drawer')
  click(page,'[data-action=START]','START');click(page,'[data-action=ADVANCE]','ADVANCE');check('310.000' in page.locator('#readout').inner_text(),'actual indexed temperature 310 C at 1s')
  view(page,'monitor');shot(page,'06-monitor-running.png','#viewport')
  saved=audit(page)['raw'];rawfile(out/'running-session.json',saved)
  peer=context.new_page();got(peer);check(not audit(peer)['canWrite'] and audit(peer)['raw']==saved,'same-origin peer inspection only')
  peer.evaluate("window.lossExt=document.querySelector('#model').getContext('webgl2').getExtension('WEBGL_lose_context');window.lossExt.loseContext()");peer.wait_for_function('rtpCurrentAudit().contextLost');check('no writer command or hold attempted' in peer.locator('#status').inner_text() and audit(page)['raw']==saved,'read-only peer loss no writer command');peer.evaluate('window.lossExt.restoreContext()');peer.wait_for_function('!rtpCurrentAudit().contextLost')
  page.evaluate("window.lossExt=document.querySelector('#model').getContext('webgl2').getExtension('WEBGL_lose_context');window.lossExt.loseContext()")
  page.wait_for_function("rtpCurrentAudit().contextLost && rtpCurrentAudit().state.phase==='held' && !rtpCurrentAudit().canWrite")
  hold=audit(page)['raw'];check(hold!=saved and audit(page)['events'][-1]['command']=={'type':'HOLD','reason':'graphics-loss'},'actual WebGL loss durable hold');rawfile(out/'held-session.json',hold)
  page.evaluate('window.lossExt.restoreContext()');page.wait_for_function('!rtpCurrentAudit().contextLost');check(not audit(page)['canWrite'] and audit(page)['raw']==hold,'restored context inspection-only')
  peer.reload();peer.wait_for_function('window.rtpCurrentAudit?.().canWrite');check(audit(peer)['raw']==hold,'successor writer exact held replay');page.close();page=peer
  click(page,'#hold','RESUME');click(page,'[data-action=FINISH]','FINISH');rec=audit(page)['state']['lastReceipt'];check(rec['metrics']['peakDwellS']==0 and rec['metrics']['peakC']==320 and [q['rateCPerS'] for q in rec['metrics']['segments']]==[10,-10],'actual triangle no invented dwell');check(all(rec[k] is False for k in ['physical','measured','calibrated','operationQualified','materialRevisionChanged']),'nonphysical flags')
  view(page,'monitor');shot(page,'07-monitor-complete.png','#viewport');view(page,'panel');direct(page,'DoorUnlock','latch','UNLOCK');view(page,'drawer');direct(page,'DrawerGrip','drawer','OPEN');view(page,'tc');direct(page,'TCPlug','channel','DISCONNECT');view(page,'drawer');direct(page,'InertWitness','sample','RETRIEVE');click(page,'#drawer','CLOSE')
  a=audit(page);check(a['state']['sample']['id']=='WITNESS-01' and a['state']['sample']['revision']==0 and a['state']['custody']=='recovered' and close_enough(a['scene']['body'],[-.35,.004,.25]),'same witness recovered on original pad');check([(q['from'],q['to']) for q in a['events'] if q['from']!=q['to']]==[('staging','tray'),('tray','recovered')],'two explicit ownership changes')
  complete=a['raw'];rawfile(out/'triangle-session.json',complete)
  with page.expect_download() as d:page.locator('#receipt').click()
  d.value.save_as(out/'triangle-observation.json');check(json.loads((out/'triangle-observation.json').read_text())==rec,'download exactly observed receipt')
  with page.expect_download() as d:page.locator('#session-export').click()
  d.value.save_as(out/'exact-session.json');check((out/'exact-session.json').read_text()==complete,'exact raw download')
  click(page,'#trial','NEW_TRIAL');click(page,'#plateau','SELECT_TRACE')
  # Second path verifies accessible controls and exact synthetic plateau.
  for selector,event in [('#latch','UNLOCK'),('#drawer','OPEN'),('#sample','LOAD'),('#channel','CONNECT'),('#drawer','CLOSE'),('[data-action=START]','START'),('[data-action=FINISH]','FINISH')]:click(page,selector,event)
  v=audit(page);check(v['state']['lastReceipt']['metrics']['peakDwellS']==2 and v['state']['lastReceipt']['metrics']['durationS']==6,'actual plateau exact dwell')
  for selector,event in [('#latch','UNLOCK'),('#drawer','OPEN'),('#channel','DISCONNECT'),('#sample','RETRIEVE'),('#drawer','CLOSE')]:click(page,selector,event)
  rawfile(out/'plateau-session.json',audit(page)['raw']);shot(page,'08-completed-analysis.png', '#metrics')
  put(page,complete);page.wait_for_function('(x)=>rtpCurrentAudit().raw===x',arg=complete);check(audit(page)['state']['trial']==1 and audit(page)['state']['custody']=='recovered','restore exact journal')
  page.locator('#theme').click();page.wait_for_timeout(250);check(audit(page)['scene']['background']=='302c26' and audit(page)['scene']['floor']=='39352f','dark scene floor and background');view(page,'system');shot(page,'09-system-dark.png','#viewport')
  page.set_viewport_size({'width':390,'height':844});page.wait_for_timeout(300);view(page,'drawer');check(page.evaluate('document.documentElement.scrollWidth===390'),'390px no overflow');check(audit(page)['scene']['projections']['InertWitness']['visible'],'narrow source witness visible');shot(page,'10-mobile-dark.png','#viewport');shot(page,'11-mobile-plot.png','#profile')
  check(page.locator('#profile').bounding_box()['width']>=300,'mobile plot ≥300 css px');rawfile(out/'final-audit.json',json.dumps(audit(page),indent=2))
  page.close()
  fault=context.new_page();fault.goto(url);ready(fault);fault.evaluate("(k)=>localStorage.setItem(k,'{corrupt')",key);fault.reload();fault.wait_for_function('rtpCurrentAudit().corrupt && !rtpCurrentAudit().canWrite');check(audit(fault)['raw']=='{corrupt','corrupt stored raw preserved')
  with fault.expect_download() as d:fault.locator('#session-export').click()
  d.value.save_as(out/'corrupt-retained.txt');check((out/'corrupt-retained.txt').read_text()=='{corrupt','corrupt raw downloadable')
  fault.locator('#repair').check();put(fault,complete);fault.wait_for_function('(x)=>rtpCurrentAudit().raw===x && rtpCurrentAudit().canWrite',arg=complete);check(not audit(fault)['corrupt'],'explicit repair only');fault.close();context.close()
  bad=browser.new_context(viewport={'width':390,'height':844});bad.route('**/instrument.glb',lambda route:route.fulfill(status=200,body=b'tampered'));bp=bad.new_page();observe(bp);bp.goto(url);bp.wait_for_function("document.querySelector('#loading').textContent.includes('unavailable')");check(not audit(bp)['canWrite'] and audit(bp)['raw'] is None,'tampered source fails closed');bad.close()
  quota=browser.new_context(viewport={'width':1400,'height':1000},reduced_motion='reduce');qp=quota.new_page();got(qp);ready(qp)
  for selector,event in [('#latch','UNLOCK'),('#drawer','OPEN'),('#sample','LOAD'),('#channel','CONNECT'),('#drawer','CLOSE'),('[data-action=START]','START')]:click(qp,selector,event)
  before=audit(qp)['raw'];qp.evaluate("Storage.prototype.setItem=function(){throw Error('injected quota failure')};window.lossExt=document.querySelector('#model').getContext('webgl2').getExtension('WEBGL_lose_context');window.lossExt.loseContext()")
  qp.wait_for_function('rtpCurrentAudit().contextLost && rtpCurrentAudit().holdFailure');check(audit(qp)['raw']==before and qp.evaluate('(k)=>localStorage.getItem(k)',key)==before and audit(qp)['state']['phase']=='running','actual GL loss plus storage refusal retains prior raw; no false hold');qp.evaluate('window.lossExt.restoreContext()');qp.wait_for_function('!rtpCurrentAudit().contextLost');check(not audit(qp)['canWrite'] and 'durable hold failed' in qp.locator('#storage').inner_text(),'restored inspection-only explicit failed hold');shot(qp,'12-failed-hold.png','#storage');quota.close()
  mobile=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1,reduced_motion='reduce',color_scheme='dark')
  mp=mobile.new_page();got(mp);ready(mp)
  near={'schema':'bts.synthetic-tc-trace.v1','mode':'synthetic-replay','id':'NARROW-PRECISION','units':{'time':'s','temperature':'degC'},'points':[{'timeS':0,'temperatureC':1999.998},{'timeS':1,'temperatureC':1999.999}]}
  mp.locator('#trace-file').set_input_files({'name':'near-flat.json','mimeType':'application/json','buffer':json.dumps(near).encode()});mp.wait_for_function("rtpCurrentAudit().state.trace.id==='NARROW-PRECISION'");check(audit(mp)['state']['trace']==near,'actual milli-degree input preserves exact knots');shot(mp,'14-mobile-near-flat.png','#profile')
  view(mp,'panel');mp.locator('#model').scroll_into_view_if_needed();a=audit(mp);pt=a['scene']['projections']['DoorUnlock'];b=mp.locator('#model').bounding_box();check(pt['visible'],'mobile latch projection');mp.touchscreen.tap(b['x']+pt['x'],b['y']+pt['y']);ready(mp);check(audit(mp)['state']['unlocked'] and audit(mp)['lastHit']['action']=='latch','trusted mobile latch touch')
  mp.locator('#drawer').focus();mp.keyboard.press('Enter');ready(mp);check(audit(mp)['state']['door']=='open','mobile keyboard drawer')
  view(mp,'drawer');mp.locator('#model').scroll_into_view_if_needed();a=audit(mp);pt=a['scene']['projections']['InertWitness'];b=mp.locator('#model').bounding_box();check(pt['visible'],'mobile staged witness projection');mp.touchscreen.tap(b['x']+pt['x'],b['y']+pt['y']);ready(mp);check(audit(mp)['state']['custody']=='tray' and audit(mp)['lastHit']['action']=='sample','trusted mobile same witness touch');shot(mp,'13-mobile-actual-loaded.png','#viewport')
  check(mp.evaluate('document.documentElement.scrollWidth===390'),'actual mobile no overflow');check(all(q['bounds']['width']<=172 for q in audit(mp)['scene']['labels'] if q['visible']),'mobile label bounds');mobile.close()
  check(all(r.startswith(base) or r.startswith('blob:') or r.startswith('data:') for r in network),'loopback only');check(not errors,'no uncaught browser errors');version=browser.version;browser.close()
  metrics={'checks':checks,'errors':errors,'browser':version,'physicalQuest':False,'operationQualified':False,'staticEntryOnly':True,'requests':len(network)}
  (out/'metrics.json').write_text(json.dumps(metrics,indent=2)+'\n');print(json.dumps(metrics,indent=2))
finally:
 server.shutdown()
