import argparse,functools,http.server,threading,pathlib,json,hashlib,math
from playwright.sync_api import sync_playwright
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('--public',required=True);p.add_argument('--out',required=True);p.add_argument('--chrome',required=True);args=p.parse_args()
root=pathlib.Path(args.public).resolve();out=pathlib.Path(args.out);out.mkdir(parents=True,exist_ok=True)
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root)));threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}';url=base+'/equipment-prototypes/04-12/current/';key='bts.instrument.04-12.replay.v2'; checks=[];errors=[];graphics=[];network=[]
def check(value,name):
 assert value,name
 checks.append(name);print('CHECK',name,flush=True)
def audit(page):return page.evaluate('evgCurrentAudit()')
def ready(page):page.wait_for_function('window.evgCurrentAudit?.().canWrite&&!evgCurrentAudit().flight',timeout=30000)
def view(page,name):page.locator(f'[data-view={name}]').click();page.wait_for_timeout(200)
def click(page,selector,event=None):
 ready(page);a=audit(page);page.locator(selector).click();ready(page);b=audit(page)
 if event:check(len(b['events'])==len(a['events'])+1 and b['events'][-1]['command']['type']==event,'action '+event)
 return b
def shot(page,name,loc=None):
 (page.locator(loc) if loc else page).screenshot(path=str(out/name));Image.open(out/name).verify()
def direct(page,name,event,touch=False):
 ready(page);a=audit(page);q=a['scene']['projections'][name];check(q['visible'],'source ray in view '+name);b=page.locator('#model').bounding_box();x=b['x']+q['x'];y=b['y']+q['y']
 if touch:page.touchscreen.tap(x,y)
 else:page.mouse.click(x,y)
 ready(page);r=audit(page)
 if not (r['lastHit'] and r['lastHit']['action']==name and len(r['events'])==len(a['events'])+1):print('RAY_FAILED',name,event,r['lastHit'],r['state'],flush=True);shot(page,'failure-'+name+'-'+event+'.png','#viewport')
 check(r['lastHit']['action']==name and len(r['events'])==len(a['events'])+1 and r['events'][-1]['command']['type']==event,'trusted source ray '+name+' '+event);return r
def obs(page):
 page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:network.append(r.url));page.on('console',lambda m:graphics.append(m.text) if m.type in ('warning','error') and ('WebGL' in m.text or 'THREE' in m.text) else None)
def got(page):
 obs(page);page.goto(url);page.wait_for_function('evgCurrentAudit()?.source!==null && evgCurrentAudit().frames>0',timeout=30000)
def put(page,raw):page.locator('#session-file').set_input_files({'name':'journal.json','mimeType':'application/json','buffer':raw.encode()})
def saved(name,raw):(out/name).write_text(raw,encoding='utf-8')
def loss(page):page.evaluate("window.lossExt=document.querySelector('#model').getContext('webgl2').getExtension('WEBGL_lose_context');window.lossExt.loseContext()")
def restoregl(page):page.evaluate('window.lossExt.restoreContext()');page.wait_for_function('!evgCurrentAudit().contextLost',timeout=15000)
def near(a,b):return math.dist(a,b)<1e-6
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=args.chrome,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  browser_version=browser.version;ctx=browser.new_context(viewport={'width':1400,'height':1000},accept_downloads=True,color_scheme='light',device_scale_factor=1)
  page=ctx.new_page();got(page);ready(page);page.evaluate('document.fonts.ready')
  a=audit(page);check(a['source']=='73b07d226328b452991f52375e973e7d44ab5f9e05be0728f80057c9dcc9c4ed' and len(a['nodes'])==387 and a['triangles']==56016 and a['uniqueTriangles']==25536 and a['meshNodes']==366,'exact source topology');check(page.evaluate("['BTSBodoni','BTSCentury','BTSLabel'].every(x=>document.fonts.check('16px '+x))"),'site font loading');check(a['scene']['exteriorVisible'] and not a['scene']['fixtureVisible'] and a['raw'] is None,'initial documentary mode and empty journal');shot(page,'01-exterior-light.png','#viewport');poses={'three-quarter':audit(page)['scene']['camera']}
  for v,name in [('ext-front','front'),('ext-rear','rear'),('ext-side','side')]:
   view(page,v);shot(page,'std-exterior-'+name+'.png','#viewport');poses[name]=audit(page)['scene']['camera']
  view(page,'exterior');check(len({tuple(q['position']) for q in poses.values()})==4 and len({tuple(q['target']) for q in poses.values()})==1 and all(abs(math.dist(q['position'],q['target'])-math.dist(poses['front']['position'],poses['front']['target']))<1e-8 for q in poses.values()),'four matched exterior camera poses');(out/'exterior-camera-poses.json').write_text(json.dumps(poses,indent=2)+'\n');a=audit(page)
  q=a['scene']['projections']['passive'];b=page.locator('#model').bounding_box();page.mouse.click(b['x']+q['x'],b['y']+q['y']);a=audit(page);check(a['lastHit'] and a['lastHit']['action'] is None and a['raw'] is None,'documentary cap physical ray passive')
  f=a['frames'];page.wait_for_timeout(300);check(audit(page)['frames']==f,'settled idle render count constant')
  view(page,'fixture');shot(page,'02-fixture-light.png','#viewport');check(page.locator('#upper').is_disabled() and audit(page)['raw'] is None,'upper first blocked');view(page,'top')
  a=direct(page,'lower','LOWER_SEAT');check(near(a['scene']['lower'],a['scene']['seat']),'original lower body at exact datum');shot(page,'03-lower-seated.png','#viewport')
  a=direct(page,'upper','UPPER_SEAT');check(near(a['scene']['upper'],[0,.92555,0]) and a['scene']['waferCount']==2,'same source upper body at exact datum');check(page.locator('#lower').is_disabled(),'lower cannot be recovered under upper');shot(page,'04-two-disc.png','#viewport')
  a=click(page,'#review','REVIEW');check(a['state']['lastReceipt']['areasMm2']['overlap']==100,'aligned area100')
  a=click(page,'[data-action=HALF]','HALF');check(near(a['scene']['upper'],[.005,.92555,0]) and a['state']['activeObservation'] is None,'5mm indexed offset and stale observation');click(page,'#review','REVIEW');check(audit(page)['state']['lastReceipt']['areasMm2']['overlap']==50,'half-width area50')
  click(page,'#mask','MASK');a=click(page,'#review','REVIEW');r=a['state']['lastReceipt'];check(r['areasMm2']=={'lower':100,'upper':100,'overlap':50,'excluded':6,'available':44},'known mask exact 6 and net44');check(all(r[k] is False for k in ['physical','measured','calibrated','operationQualified','materialRevisionChanged','bondCreated']) and r['actualBondAreaMm2'] is None,'no physical bond flags')
  saved('seated-session.json',a['raw']);shot(page,'05-projected-fixture.png','#viewport');view(page,'window');check(page.locator('#window-legend').is_visible(),'magnified window explicitly marked projection only');shot(page,'std-window-detail.png','#viewport');view(page,'top');shot(page,'06-projection-light.png','#projection');shot(page,'07-controls-light.png');pending=a['raw'];
  with page.expect_download() as d:page.locator('#receipt').click()
  d.value.save_as(out/'square-projection.json');check(json.loads((out/'square-projection.json').read_text())==r,'receipt download exact')
  peer=ctx.new_page();got(peer);check(not audit(peer)['writer'] and audit(peer)['raw']==pending,'same-origin peer inspection only')
  loss(peer);peer.wait_for_function('evgCurrentAudit().contextLost');check('no writer command or hold attempted' in peer.locator('#status').inner_text() and audit(page)['raw']==pending,'passive peer context loss no write');restoregl(peer);check(not audit(peer)['canWrite'],'peer context restored read-only')
  loss(page);page.wait_for_function('evgCurrentAudit().contextLost&&!evgCurrentAudit().canWrite&&evgCurrentAudit().state.hold');held=audit(page)['raw'];saved('held-session.json',held);check(held!=pending and audit(page)['events'][-1]['command']=={'type':'HOLD','reason':'graphics-loss'},'writer genuine context loss persisted hold')
  restoregl(page);check(not audit(page)['canWrite'] and audit(page)['raw']==held,'writer restored inspection only')
  peer.reload();ready(peer);check(audit(peer)['raw']==held,'new writer exact held journal');page.close();page=peer;view(page,'top');click(page,'#resume','RESUME');a=direct(page,'upper','UPPER_RECOVER');check(near(a['scene']['upper'],[.225,.92555,0]),'same upper disc back on authored pad');a=direct(page,'lower','LOWER_RECOVER');check(near(a['scene']['lower'],[-.225,.925,0]) and a['state']['lower']==a['state']['upper']=='recovered','same lower disc recovered and both parents retained');
  check([(x['from'],x['to']) for x in a['events'] if x['from']!=x['to']]==[(['staging','staging'],['seat','staging']),(['seat','staging'],['seat','seat']),(['seat','seat'],['seat','recovered']),(['seat','recovered'],['recovered','recovered'])],'exact four custody changes');completed=a['raw'];saved('square-complete-session.json',completed);shot(page,'08-recovered-fixture.png','#viewport')
  with page.expect_download() as d:page.locator('#session-export').click()
  d.value.save_as(out/'square-export.json');check((out/'square-export.json').read_text()==completed,'journal download byte exact')
  page.reload();ready(page);check(audit(page)['raw']==completed,'saved off-seat reload byte exact')
  view(page,'top');click(page,'[data-case=rectangle]','SELECT');direct(page,'lower','LOWER_SEAT');direct(page,'upper','UPPER_SEAT')
  page.locator('#x').fill('6');page.locator('#y').fill('0');page.locator('#yaw').select_option('0');click(page,'#pose','POSE');click(page,'#review','REVIEW');check(audit(page)['state']['lastReceipt']['areasMm2']['overlap']==24,'rectangular offset24')
  page.locator('#yaw').select_option('1');click(page,'#pose','POSE');click(page,'#review','REVIEW');a=audit(page);check(a['state']['lastReceipt']['areasMm2']['overlap']==20,'quarter-turn rectangle overlap20');check(a['state']['pose']=={'xUm':6000,'yUm':0,'quarterTurns':1},'indexed signed pose exactly saved')
  page.locator('#x').fill('20');page.locator('#y').fill('20');r0=a['raw'];click(page,'#pose');check(audit(page)['raw']==r0 and '20 mm' in page.locator('#status').inner_text(),'out-of-radius input refused without write')
  page.locator('#x').fill('12');page.locator('#y').fill('16');page.locator('#yaw').select_option('3');click(page,'#pose','POSE');a=audit(page);check(near(a['scene']['upper'],[.012,.92555,-.016]),'exact positive XY to source world X −Z');click(page,'#review','REVIEW');check(audit(page)['state']['lastReceipt']['areasMm2']['overlap']==0,'distant projected windows zero')
  view(page,'side');shot(page,'09-side-offset.png','#viewport');click(page,'#upper','UPPER_RECOVER');click(page,'#lower','LOWER_RECOVER');rectraw=audit(page)['raw'];saved('rectangle-complete-session.json',rectraw)
  put(page,completed);page.wait_for_function('evgCurrentAudit().state.caseId==="square"');check(audit(page)['raw']==completed,'file restore exact original completed journal')
  page.evaluate("()=>{window.originalBlobText=Blob.prototype.text;Blob.prototype.text=async function(){const x=await window.originalBlobText.call(this);await new Promise(r=>setTimeout(r,1400));return x;};}")
  put(page,rectraw);click(page,'[data-case=rectangle]','SELECT');page.wait_for_timeout(1600);check('Authority changed' in page.locator('#status').inner_text() and audit(page)['raw']!=rectraw,'stale asynchronous import refused');page.evaluate('()=>{Blob.prototype.text=window.originalBlobText}')
  ctx.close()
  # Separate fixture: read-only corrupt bytes and explicit repair.
  fault=browser.new_context(viewport={'width':1400,'height':1000},color_scheme='light')
  bad=fault.new_page();bad.add_init_script("localStorage.setItem("+json.dumps(key)+",'broken-journal')");got(bad);bad.wait_for_function('evgCurrentAudit().writer');check(audit(bad)['corrupt'] and not audit(bad)['canWrite'] and audit(bad)['raw']=='broken-journal','corrupt raw preserved read-only')
  view(bad,'fixture');bad.locator('#repair').check();put(bad,completed);bad.wait_for_function('evgCurrentAudit().canWrite');check(audit(bad)['raw']==completed,'explicit repair accepts exact canonical raw');view(bad,'top');direct(bad,'lower','LOWER_SEAT');before=audit(bad)['raw']
  bad.evaluate("()=>{const p=Storage.prototype;window.savedSet=p.setItem;p.setItem=function(){throw Error('injected storage quota')};}")
  loss(bad);bad.wait_for_function('evgCurrentAudit().contextLost');check(audit(bad)['holdFailure'] and audit(bad)['raw']==before and audit(bad)['state']['hold'] is None and not audit(bad)['canWrite'],'real GL loss failed persistence retains exact prior raw, no claimed hold');restoregl(bad);check('hold failed' in bad.locator('#storage').inner_text() and not audit(bad)['canWrite'],'failed hold restored read-only');shot(bad,'10-storage-failure.png','.card:has(#status)');fault.close()
  for mode in ['missing','tamper']:
   cc=browser.new_context();q=cc.new_page();obs(q)
   def route(r):
    if mode=='missing':r.fulfill(status=404,body='missing')
    else:r.fulfill(status=200,content_type='text/html',body='tampered source')
   q.route('**/equipment-prototypes/04-12/index.html',route);q.goto(url);q.wait_for_function("document.querySelector('#loading').innerText.includes('unavailable')");check(not audit(q)['canWrite'] and audit(q)['raw'] is None and q.locator('#lower').is_disabled(),'donor '+mode+' fail closed');cc.close()
  mobile=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True,color_scheme='dark',reduced_motion='reduce');m=mobile.new_page();got(m);ready(m);m.evaluate('document.fonts.ready');check(m.evaluate('document.documentElement.scrollWidth===innerWidth'),'narrow no horizontal spill');view(m,'top');check(audit(m)['scene']['floor']=='39352f','charcoal dark scene ground');shot(m,'11-dark-mobile-stage.png','#viewport')
  direct(m,'lower','LOWER_SEAT',True);m.locator('#upper').focus();m.keyboard.press('Enter');ready(m);check(audit(m)['state']['upper']=='seat','actual narrow keyboard upper');click(m,'[data-action=HALF]','HALF');click(m,'#mask','MASK');a=click(m,'#review','REVIEW');check(a['state']['lastReceipt']['areasMm2']['available']==44,'narrow exact result44');check(a['plotStats']['fontCssPx']>=13,'actual narrow graph font >=13 CSS px')
  shot(m,'12-dark-mobile-projection.png','#projection');shot(m,'13-dark-mobile-controls.png','.card:has(#projection)');m.locator('#theme').click();m.locator('#theme').click();check(audit(m)['scene']['background']=='d7cebf' and audit(m)['scene']['floor']=='d1c7b7','mobile explicit light theme switches scene');shot(m,'14-light-mobile-stage.png','#viewport');mobile.close();browser.close()
  check(errors==[],'no uncaught page errors');check(graphics==[],'no graphics warnings/errors');check(all(u.startswith(base+'/') for u in network),'loopback only requests')
  (out/'metrics.json').write_text(json.dumps({'browser':browser_version,'checks':checks,'errors':errors,'graphics':graphics,'networkCount':len(network)},indent=2)+'\n')
finally:server.shutdown()
