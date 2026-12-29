import argparse,functools,http.server,threading,pathlib,json,math
from playwright.sync_api import sync_playwright
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('--public',required=True);p.add_argument('--out',required=True);p.add_argument('--chrome',required=True);args=p.parse_args()
root=pathlib.Path(args.public).resolve();out=pathlib.Path(args.out);out.mkdir(parents=True,exist_ok=True)
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root)));threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}';url=base+'/equipment-prototypes/13-04/current/';key='bts.instrument.13-04.offline-registration.v1';checks=[];errors=[];graphics=[];network=[]
def check(v,n):
 assert v,n
 checks.append(n);print('CHECK',n,flush=True)
def audit(p):return p.evaluate('volumeScopeCurrentAudit()')
def ready(p):p.wait_for_function('window.volumeScopeCurrentAudit?.().canWrite&&!volumeScopeCurrentAudit().flight',timeout=30000)
def view(p,n):p.locator(f'[data-view={n}]').click();p.wait_for_timeout(200)
def click(p,sel,event=None):
 ready(p);a=audit(p);p.locator(sel).click();ready(p);b=audit(p)
 if event:check(len(b['events'])==len(a['events'])+1 and b['events'][-1]['command']['type']==event,'action '+event)
 return b
def shot(p,n,loc=None):
 (p.locator(loc) if loc else p).screenshot(path=str(out/n));Image.open(out/n).verify()
def direct(p,name,event,touch=False):
 ready(p);a=audit(p);q=a['scene']['projections'][name];check(q['visible'],'source ray in view '+name)
 b=p.locator('#model').bounding_box();x=b['x']+q['x'];y=b['y']+q['y']
 if touch:p.touchscreen.tap(x,y)
 else:p.mouse.click(x,y)
 ready(p);r=audit(p);action='seat' if name=='cassette' else name
 if not(r['lastHit'] and r['lastHit']['action']==action and len(r['events'])==len(a['events'])+1):print('RAY_FAILED',name,event,r['lastHit'],flush=True);shot(p,'failure-'+name+'-'+event+'.png','#viewport')
 check(r['lastHit']['action']==action and len(r['events'])==len(a['events'])+1 and r['events'][-1]['command']['type']==event,'trusted source ray '+name+' '+event);return r
def obs(p):
 p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:network.append(r.url));p.on('console',lambda m:graphics.append(m.text) if m.type in ('warning','error') and ('WebGL' in m.text or 'THREE' in m.text) else None)
def got(p):obs(p);p.goto(url);p.wait_for_function('volumeScopeCurrentAudit()?.source!==null && volumeScopeCurrentAudit().frames>0',timeout=30000)
def put(p,raw):p.locator('#session-file').set_input_files({'name':'journal.json','mimeType':'application/json','buffer':raw.encode()})
def saved(n,raw):(out/n).write_text(raw,encoding='utf-8')
def loss(p):p.evaluate("window.lossExt=document.querySelector('#model').getContext('webgl2').getExtension('WEBGL_lose_context');window.lossExt.loseContext()")
def restoregl(p):p.evaluate('window.lossExt.restoreContext()');p.wait_for_function('!volumeScopeCurrentAudit().contextLost',timeout=15000)
def near(a,b):return math.dist(a,b)<1e-6
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=args.chrome,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  version=browser.version;ctx=browser.new_context(viewport={'width':1400,'height':1000},accept_downloads=True,color_scheme='light',device_scale_factor=1)
  page=ctx.new_page();got(page);ready(page);page.evaluate('document.fonts.ready')
  a=audit(page);check(a['source']=='96b94b5738644647ced09581e7518e233edc3aab987b9e01c75015db3b9dea9f' and len(a['nodes'])==218 and a['triangles']==26662 and a['meshNodes']==208,'exact source topology');check(page.evaluate("['BTSBodoni','BTSCentury','BTSLabel'].every(x=>document.fonts.check('16px '+x))"),'site font loading');check(a['raw'] is None and a['scene']['cassetteCount']==1,'one source cassette, initial raw absent');shot(page,'01-whole-light.png','#viewport')
  view(page,'exterior');shot(page,'02-exterior-three-quarter.png','#viewport');poses={'three-quarter':audit(page)['scene']['camera']}
  for v,n in [('ext-front','front'),('ext-rear','rear'),('ext-side','side')]:
   view(page,v);shot(page,'std-exterior-'+n+'.png','#viewport');poses[n]=audit(page)['scene']['camera']
  check(len({tuple(x['target']) for x in poses.values()})==1 and all(abs(math.dist(x['position'],x['target'])-math.dist(poses['front']['position'],poses['front']['target']))<1e-8 for x in poses.values()),'four matched exterior camera poses');(out/'exterior-camera-poses.json').write_text(json.dumps(poses,indent=2)+'\n')
  view(page,'exterior');a=audit(page);q=a['scene']['projections']['passive'];b=page.locator('#model').bounding_box();page.mouse.click(b['x']+q['x'],b['y']+q['y']);a=audit(page);check(a['lastHit'] and a['lastHit']['action'] is None and a['raw'] is None,'documentary cabinet source ray passive')
  f=a['frames'];page.wait_for_timeout(300);check(audit(page)['frames']==f,'settled render count constant')
  view(page,'reader');shot(page,'03-reader-light.png','#viewport');check(page.locator('#register').is_disabled(),'register without seat blocked')
  view(page,'cassette');a=direct(page,'cassette','SEAT');check(near(a['scene']['cassette'],a['scene']['seat']) and a['scene']['cassetteCount']==1,'actual same cassette at source datum');shot(page,'04-cassette-seated.png','#viewport')
  view(page,'keys');a=direct(page,'register','REGISTER');r=a['state']['result'];check(r['planes'][1]['shiftPx']==[2,-1] and r['planes'][1]['validPixels']==90 and r['planes'][1]['heldOutMaxPx']==0,'exact original registration +2,-1,90 support')
  check(r['planes'][1]['sourceIndex'].count(None)==30 and r['planes'][1]['registered'].count(None)==30 and all(x==None if j is None else x==r['planes'][1]['raw'][j] for j,x in zip(r['planes'][1]['sourceIndex'],r['planes'][1]['registered'])),'indexed source every pixel; 30 unsupported null')
  check(all(r[k] is False for k in ['physical','measured','calibrated','operationQualified','materialRevisionChanged','acquisitionPerformed']),'all physical/acquisition flags false');shot(page,'05-registered-maps.png','#maps')
  view(page,'screen');shot(page,'06-monitor-registered.png','#viewport');view(page,'keys');a=direct(page,'next','NEXT');check(a['state']['selected']==2 and a['state']['result']['planes'][2]['registered'] is None and a['state']['input']['planes'][2]['zUm']==4,'missing z4 no raster')
  shot(page,'07-missing-map.png','#maps');a=direct(page,'next','NEXT');check(a['state']['selected']==3 and a['state']['result']['planes'][3]['registered']==[0]*120,'present black z6 not missing');shot(page,'08-black-map.png','#maps');direct(page,'prev','PREV');a=direct(page,'prev','PREV')
  pending=a['raw'];saved('seated-session.json',pending)
  with page.expect_download() as d:page.locator('#receipt').click()
  d.value.save_as(out/'registration-receipt.json');check(json.loads((out/'registration-receipt.json').read_text())==r,'actual registration receipt exact')
  peer=ctx.new_page();got(peer);check(not audit(peer)['writer'] and audit(peer)['raw']==pending,'same-origin peer inspection only')
  loss(peer);peer.wait_for_function('volumeScopeCurrentAudit().contextLost');check('no writer command or hold attempted' in peer.locator('#status').inner_text() and audit(page)['raw']==pending,'passive peer context loss no write');restoregl(peer);check(not audit(peer)['canWrite'],'peer context restored read-only')
  loss(page);page.wait_for_function('volumeScopeCurrentAudit().contextLost&&!volumeScopeCurrentAudit().canWrite&&volumeScopeCurrentAudit().state.hold');held=audit(page)['raw'];saved('held-session.json',held);check(held!=pending and audit(page)['events'][-1]['command']=={'type':'HOLD','reason':'graphics-loss'},'writer actual context loss persisted hold')
  restoregl(page);check(not audit(page)['canWrite'] and audit(page)['raw']==held,'writer restored inspection only')
  peer.reload();ready(peer);check(audit(peer)['raw']==held,'successor writer exact held journal');page.close();page=peer;view(page,'cassette');click(page,'#resume','RESUME');a=direct(page,'cassette','RECOVER');check(near(a['scene']['cassette'],[-.93,.878,.21]) and a['state']['owner']=='recovered' and a['state']['input']['sampleId']=='GRID-13-04' and a['state']['input']['revision']==1,'same body and original stack recovered')
  check([(e['from'][0],e['to'][0]) for e in a['events'] if e['from'][0]!=e['to'][0]]==[('staged','reader'),('reader','recovered')],'exact two owner changes');completed=a['raw'];saved('complete-session.json',completed);shot(page,'09-cassette-recovered.png','#viewport')
  with page.expect_download() as d:page.locator('#session-export').click()
  d.value.save_as(out/'complete-export.json');check((out/'complete-export.json').read_text()==completed,'journal export exact')
  page.reload();ready(page);check(audit(page)['raw']==completed,'off-reader reload byte exact');view(page,'reader')
  for btn,case,msg in [('#bad-case','held-out','held-out check failed'),('#fit-case','fit','fit marks disagree')]:
   click(page,btn,'LOAD');view(page,'cassette');direct(page,'cassette','SEAT');before=audit(page)['raw'];view(page,'keys');q=audit(page)['scene']['projections']['register'];b=page.locator('#model').bounding_box();page.mouse.click(b['x']+q['x'],b['y']+q['y']);ready(page);check(audit(page)['raw']==before and audit(page)['state']['result'] is None and msg in page.locator('#status').inner_text(),'actual '+case+' rejected, no output or write');shot(page,'10-'+case+'-failure.png','.card:has(#status)');view(page,'cassette');direct(page,'cassette','RECOVER')
  badraw=audit(page)['raw'];saved('failed-cases-session.json',badraw)
  put(page,completed);page.wait_for_function('volumeScopeCurrentAudit().state.input.stackId==="STACK-13-04"');check(audit(page)['raw']==completed,'exact file restore')
  page.evaluate("()=>{window.originalBlobText=Blob.prototype.text;Blob.prototype.text=async function(){const x=await window.originalBlobText.call(this);await new Promise(r=>setTimeout(r,1400));return x;};}")
  put(page,badraw);click(page,'#next','NEXT');page.wait_for_timeout(1600);check('Authority changed' in page.locator('#status').inner_text() and audit(page)['raw']!=badraw,'stale async import refused');page.evaluate('()=>{Blob.prototype.text=window.originalBlobText}')
  src=audit(page)['state']['input'];src['stackId']='FILE-STACK-13-04';page.locator('#source-file').set_input_files({'name':'source.json','mimeType':'application/json','buffer':json.dumps(src).encode()});page.wait_for_function('volumeScopeCurrentAudit().state.input.stackId==="FILE-STACK-13-04"');check(audit(page)['state']['input']==src and audit(page)['state']['owner']=='staged','typed source file exact LOAD')
  page.evaluate("()=>{window.originalBlobText=Blob.prototype.text;Blob.prototype.text=async function(){const x=await window.originalBlobText.call(this);await new Promise(r=>setTimeout(r,1400));return x;};}")
  stale=json.loads(json.dumps(src));stale['stackId']='STALE-STACK';page.locator('#source-file').set_input_files({'name':'source.json','mimeType':'application/json','buffer':json.dumps(stale).encode()});click(page,'#next','NEXT');page.wait_for_timeout(1600);check('Authority changed while reading source' in page.locator('#status').inner_text() and audit(page)['state']['input']==src,'stale asynchronous source file refused');page.evaluate('()=>{Blob.prototype.text=window.originalBlobText}')
  ctx.close()
  fault=browser.new_context(viewport={'width':1400,'height':1000},color_scheme='light');bad=fault.new_page();bad.add_init_script("localStorage.setItem("+json.dumps(key)+",'broken-journal')");got(bad);bad.wait_for_function('volumeScopeCurrentAudit().writer');check(audit(bad)['corrupt'] and not audit(bad)['canWrite'] and audit(bad)['raw']=='broken-journal','corrupt bytes retained read-only')
  view(bad,'reader');bad.locator('#repair').check();put(bad,completed);bad.wait_for_function('volumeScopeCurrentAudit().canWrite');check(audit(bad)['raw']==completed,'explicit repair exact canonical raw');view(bad,'cassette');direct(bad,'cassette','SEAT');before=audit(bad)['raw'];bad.evaluate("()=>{const p=Storage.prototype;window.savedSet=p.setItem;p.setItem=function(){throw Error('injected storage quota')};}")
  loss(bad);bad.wait_for_function('volumeScopeCurrentAudit().contextLost');check(audit(bad)['holdFailure'] and audit(bad)['raw']==before and audit(bad)['state']['hold'] is None and not audit(bad)['canWrite'],'actual GL loss failed save retains prior raw, no invented hold');restoregl(bad);check('hold failed' in bad.locator('#storage').inner_text() and not audit(bad)['canWrite'],'failed hold restored inspection-only');shot(bad,'11-storage-failure.png','.card:has(#status)');fault.close()
  for mode in ['missing','tamper']:
   cc=browser.new_context();q=cc.new_page();obs(q)
   def route(r):r.fulfill(status=404 if mode=='missing' else 200,content_type='text/html',body=mode+' source')
   q.route('**/equipment-prototypes/13-04/index.html',route);q.goto(url);q.wait_for_function("document.querySelector('#loading').innerText.includes('unavailable')");check(not audit(q)['canWrite'] and audit(q)['raw'] is None and q.locator('#seat').is_disabled(),'donor '+mode+' fail closed');cc.close()
  mobile=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True,color_scheme='dark',reduced_motion='reduce');m=mobile.new_page();got(m);ready(m);m.evaluate('document.fonts.ready')
  check(m.evaluate('document.documentElement.scrollWidth===innerWidth'),'narrow no horizontal overflow');view(m,'reader');src=audit(m)['state']['input'];src['sampleId']='X'*96;src['stackId']='Y'*96;m.locator('#source-file').set_input_files({'name':'long.json','mimeType':'application/json','buffer':json.dumps(src).encode()});m.wait_for_function('volumeScopeCurrentAudit().state.input.sampleId.length===96');check(m.evaluate('document.documentElement.scrollWidth===innerWidth'),'96-character identities wrap on narrow');click(m,'#next','NEXT');view(m,'cassette');check(audit(m)['scene']['floor']=='39352f','charcoal dark scene floor');shot(m,'12-mobile-dark-cassette.png','#viewport')
  direct(m,'cassette','SEAT',True);view(m,'keys');m.locator('#register').focus();m.keyboard.press('Enter');ready(m);check(audit(m)['state']['result']['planes'][1]['validPixels']==90,'actual narrow touch + keyboard registration')
  check(audit(m)['plotStats']['fontCssPx']>=13,'narrow plot labels 13 CSS px');shot(m,'13-mobile-dark-maps.png','#maps');view(m,'screen');shot(m,'14-mobile-dark-screen.png','#viewport')
  m.locator('#theme').click();m.locator('#theme').click();check(audit(m)['scene']['background']=='d7cebf' and audit(m)['scene']['floor']=='d1c7b7','mobile light mode updates scene');shot(m,'15-mobile-light-screen.png','#viewport');mobile.close();browser.close()
  check(errors==[],'no uncaught page errors');check(graphics==[],'no graphics warnings/errors');check(all(u.startswith(base+'/') for u in network),'loopback only requests')
  (out/'metrics.json').write_text(json.dumps({'browser':version,'checks':checks,'errors':errors,'graphics':graphics,'networkCount':len(network)},indent=2)+'\n')
finally:server.shutdown()
