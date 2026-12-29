import argparse,functools,http.server,threading,pathlib,json,hashlib,math
from playwright.sync_api import sync_playwright
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('--public',required=True);p.add_argument('--out',required=True);p.add_argument('--chrome',required=True);args=p.parse_args()
root=pathlib.Path(args.public).resolve();out=pathlib.Path(args.out);out.mkdir(parents=True,exist_ok=True);server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root)));threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}';url=base+'/equipment-prototypes/13-10/current/';key='bts.instrument.13-10.carrier.v1';checks=[];errors=[];graphics=[];network=[]
def check(value,name):
 assert value,name
 checks.append(name);print('CHECK',name,flush=True)
def audit(page):return page.evaluate('aceCurrentAudit()')
def ready(page):page.wait_for_function('window.aceCurrentAudit?.().canWrite&&!aceCurrentAudit().flight',timeout=30000)
def view(page,name):page.locator(f'[data-view={name}]').click();page.wait_for_timeout(150)
def click(page,selector,event=None):
 ready(page);a=audit(page);page.locator(selector).click();ready(page);b=audit(page)
 if event:check(len(b['events'])==len(a['events'])+1 and b['events'][-1]['command']['type']==event,'action '+event)
 return b
def shot(page,name,loc=None):
 (page.locator(loc) if loc else page).screenshot(path=str(out/name));Image.open(out/name).verify()
def direct(page,name,event,touch=False):
 ready(page);page.locator('#model').scroll_into_view_if_needed();a=audit(page);q=a['scene']['projections'][name];check(q['visible'],'source ray in view '+name);b=page.locator('#model').bounding_box();x=b['x']+q['x'];y=b['y']+q['y']
 if touch:page.touchscreen.tap(x,y)
 else:page.mouse.click(x,y)
 ready(page);r=audit(page)
 if not (r['lastHit'] and r['lastHit']['action']==name and len(r['events'])==len(a['events'])+1):print('RAY_FAILED',name,event,r['lastHit'],r['state'],flush=True);shot(page,'failure-'+name+'-'+event+'.png','#viewport')
 check(r['lastHit']['action']==name and len(r['events'])==len(a['events'])+1 and r['events'][-1]['command']['type']==event,'trusted source ray '+name+' '+event);return r
def obs(page):
 page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:network.append(r.url));page.on('console',lambda m:graphics.append(m.text) if m.type in ('warning','error') and ('WebGL' in m.text or 'THREE' in m.text) else None)
def got(page):
 obs(page);page.goto(url);page.wait_for_function('aceCurrentAudit()?.source!==null && aceCurrentAudit().frames>0',timeout=30000)
def put(page,raw):page.locator('#session-file').set_input_files({'name':'journal.json','mimeType':'application/json','buffer':raw.encode()})
def saved(name,raw):(out/name).write_text(raw,encoding='utf-8')
def loss(page):page.evaluate("window.lossExt=document.querySelector('#model').getContext('webgl2').getExtension('WEBGL_lose_context');window.lossExt.loseContext()")
def restoregl(page):page.evaluate('window.lossExt.restoreContext()');page.wait_for_function('!aceCurrentAudit().contextLost',timeout=15000)
def near(a,b):return math.dist(a,b)<1e-6
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=args.chrome,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  browser_version=browser.version;ctx=browser.new_context(viewport={'width':1400,'height':1000},accept_downloads=True,color_scheme='light',device_scale_factor=1)
  page=ctx.new_page();got(page);ready(page);page.evaluate('document.fonts.ready');a=audit(page)
  check(a['source']=='647b1edffcc90fbe18dc6006557306c8f9d686e1cc023ecc2cc7bf8d320a3f6f' and len(a['nodes'])==143 and a['triangles']==24673 and a['meshNodes']==110,'exact donor topology')
  check(page.evaluate("['BTSBodoni','BTSCentury','BTSLabel'].every(x=>document.fonts.check('16px '+x))"),'site fonts loaded')
  check(a['raw'] is None and a['state']['custody']=='rack' and a['scene']['tileCount']==1,'initial same original body on rack, empty journal')
  shot(page,'01-overview-light.png','#viewport');poses={'three-quarter':audit(page)['scene']['camera']}
  for v in ['front','rear','side']:
   view(page,v);shot(page,'std-exterior-'+v+'.png','#viewport');poses[v]=audit(page)['scene']['camera']
  check(len({tuple(q['position']) for q in poses.values()})==4 and len({tuple(q['target']) for q in poses.values()})==1 and all(abs(math.dist(q['position'],q['target'])-math.dist(poses['front']['position'],poses['front']['target']))<1e-8 for q in poses.values()),'matched exterior target and radius');(out/'exterior-camera-poses.json').write_text(json.dumps(poses,indent=2)+'\n')
  view(page,'panel');shot(page,'02-panel-light.png','#viewport')
  q=audit(page)['scene']['projections']['console'];b=page.locator('#model').bounding_box();page.mouse.click(b['x']+q['x'],b['y']+q['y']);check(audit(page)['lastHit']['action'] is None and audit(page)['raw'] is None,'original console background passive')
  view(page,'door');direct(page,'door','OPEN');check(abs(audit(page)['scene']['doorDeg']-105)<1e-6,'105 degree original pivot');shot(page,'03-door-open.png','#viewport')
  view(page,'rack');direct(page,'key','KEY');a=direct(page,'tile','LOAD');check(a['scene']['tileParent']=='CarrierRoot' and near(a['scene']['tile'],a['scene']['seat']) and a['scene']['tileCount']==1,'same authored tile/stub at immutable source seat');shot(page,'04-rack-empty.png','#viewport')
  view(page,'carrier');shot(page,'05-carrier-seated.png','#viewport');click(page,'#door','CLOSE')
  view(page,'panel');a=direct(page,'capture','CAPTURE');check(a['state']['captures'][-1]['visibleAreaUm2']==48_000_000,'actual original Read key at home yields 48 mm²')
  r0=a['raw'];page.locator('[data-action=CAPTURE]').click();check(audit(page)['raw']==r0 and 'Duplicate' in page.locator('#status').inner_text(),'duplicate capture refused without write')
  page.locator('#angle').fill('179.5');page.locator('#turn').click();check(audit(page)['raw']==r0,'fractional-angle command refused without write')
  page.locator('#angle').fill('180');a=direct(page,'turn','TURN');check(abs(abs(a['scene']['tableDeg'])-180)<1e-6 and near(a['scene']['tile'],[-.002,.279,.1]),'original source table half-turn, one body rotates about +Y')
  check(page.locator('#door').is_disabled(),'non-home access blocked')
  a=direct(page,'capture','CAPTURE');check(a['state']['captures'][-1]['visibleAreaUm2']==16_000_000,'actual half-turn footprint 16 mm²')
  view(page,'observer');shot(page,'06-observer-half.png','#viewport');view(page,'macro');check(not audit(page)['canWrite'] and page.locator('#view-legend').is_visible(),'cutaway visibly analytical and input locked');shot(page,'06-macro-half.png','#viewport');shot(page,'07-plot-half.png','#projection')
  view(page,'panel');direct(page,'mask','MASK');a=direct(page,'capture','CAPTURE');check(a['state']['captures'][-1]['visibleAreaUm2']==64_000_000,'mask off full authored tile 64 mm²');direct(page,'mask','MASK')
  page.locator('#angle').fill('90');direct(page,'turn','TURN');a=direct(page,'capture','CAPTURE');check(a['state']['captures'][-1]['visibleAreaUm2']==0,'quarter-turn outside fixed half-plane')
  page.locator('#angle').fill('270');direct(page,'turn','TURN');a=direct(page,'capture','CAPTURE');check(a['state']['captures'][-1]['visibleAreaUm2']==64_000_000,'opposite quarter-turn full footprint')
  direct(page,'home','HOME');check(abs(audit(page)['scene']['tableDeg'])<1e-7,'actual Home key restores index');pending=audit(page)['raw'];saved('mounted-session.json',pending)
  view(page,'macro');shot(page,'08-macro-home.png','#viewport');view(page,'carrier')
  peer=ctx.new_page();got(peer);check(not audit(peer)['writer'] and audit(peer)['raw']==pending,'same-origin peer inspection only');loss(peer);peer.wait_for_function('aceCurrentAudit().contextLost');check('no writer command or hold attempted' in peer.locator('#status').inner_text() and audit(page)['raw']==pending,'passive peer context loss no write');restoregl(peer);check(not audit(peer)['canWrite'],'peer restored read-only')
  loss(page);page.wait_for_function('aceCurrentAudit().contextLost&&!aceCurrentAudit().canWrite&&aceCurrentAudit().state.hold');held=audit(page)['raw'];saved('held-session.json',held);check(held!=pending and audit(page)['events'][-1]['command']=={'type':'HOLD','reason':'graphics-loss'},'writer genuine loss persisted custody hold');restoregl(page);check(not audit(page)['canWrite'] and audit(page)['raw']==held,'writer restored inspection only')
  peer.reload();ready(peer);check(audit(peer)['raw']==held,'successor same exact held journal');page.close();page=peer;click(page,'#resume','RESUME');click(page,'#door','OPEN');view(page,'carrier');a=direct(page,'tile','RECOVER');check(a['scene']['tileParent']=='ACE600-exact-original' and near(a['scene']['tile'],[-.218,.047,.122]) and a['scene']['tileCount']==1,'same tile recovered to rack');a=click(page,'#door','CLOSE');completed=a['raw'];saved('complete-session.json',completed)
  with page.expect_download() as d:page.locator('#receipt').click()
  d.value.save_as(out/'nominal-receipt.json');r=json.loads((out/'nominal-receipt.json').read_text());check(r['fixture']['sample']['id']=='COUPON-13-10-01' and r['fixture']['sample']['revision']==3 and len(r['ownerTransitions'])==2 and r['custody']=='recovered','receipt same tile/respective two custody changes');check([x['visibleAreaUm2'] for x in r['captures']]==[48_000_000,16_000_000,64_000_000,0,64_000_000] and all(r[k] is False for k in ['physical','measured','calibrated','operationQualified','materialRevisionChanged','depositionCreated']) and r['filmThicknessNm'] is None,'receipt preserves exact synthetic observations/no film claim')
  with page.expect_download() as d:page.locator('#session-export').click()
  d.value.save_as(out/'raw-export.json');check((out/'raw-export.json').read_text()==completed,'journal download byte exact')
  view(page,'rack');shot(page,'09-recovered-rack.png','#viewport');page.reload();ready(page);check(audit(page)['raw']==completed,'saved recovered reload byte exact')
  click(page,'[data-case=oversize]','SELECT');click(page,'#door','OPEN');click(page,'[data-action=KEY]','KEY');r0=audit(page)['raw'];page.locator('#tile').click();check(audit(page)['raw']==r0 and 'exceeds' in page.locator('#status').inner_text(),'oversize source stub refusal without write');click(page,'#door','CLOSE')
  click(page,'[data-case=oblong]','SELECT');click(page,'#door','OPEN');click(page,'[data-action=KEY]','KEY');click(page,'#tile','LOAD');click(page,'#door','CLOSE');a=click(page,'[data-action=CAPTURE]','CAPTURE');check(a['state']['captures'][-1]['visibleAreaUm2']==35_000_000,'oblong home 35 mm²');page.locator('#angle').fill('180');click(page,'#turn','TURN');a=click(page,'[data-action=CAPTURE]','CAPTURE');check(a['state']['captures'][-1]['visibleAreaUm2']==15_000_000,'oblong half-turn 15 mm²');click(page,'[data-action=HOME]','HOME');click(page,'#door','OPEN');click(page,'#tile','RECOVER');click(page,'#door','CLOSE');other=audit(page)['raw'];saved('oblong-complete-session.json',other)
  put(page,completed);page.wait_for_function('aceCurrentAudit().state.fixture.sample.id==="COUPON-13-10-01"');check(audit(page)['raw']==completed,'file restore exact original completed journal')
  page.evaluate("()=>{window.originalBlobText=Blob.prototype.text;Blob.prototype.text=async function(){const x=await window.originalBlobText.call(this);await new Promise(r=>setTimeout(r,1400));return x;};}")
  put(page,other);click(page,'[data-case=oblong]','SELECT');page.wait_for_timeout(1600);check('Authority changed' in page.locator('#status').inner_text() and audit(page)['raw']!=other,'stale asynchronous journal import refused');page.evaluate('()=>{Blob.prototype.text=window.originalBlobText}')
  fixture={'schema':'bts.ace600-tile.v1','fixtureId':'OTHER-13-10','sample':{'id':'OTHER-TILE','revision':5,'widthMm':7.5,'lengthMm':6}}
  page.locator('#fixture-file').set_input_files({'name':'tile.json','mimeType':'application/json','buffer':json.dumps(fixture).encode()});page.wait_for_function('aceCurrentAudit().state.fixture.sample.id==="OTHER-TILE"');check(audit(page)['state']['fixture']==fixture,'typed original fixture schema accepted, identity intact');prior=audit(page)['raw'];badfixture={**fixture,'sample':{**fixture['sample'],'widthMm':9}};page.locator('#fixture-file').set_input_files({'name':'bad-tile.json','mimeType':'application/json','buffer':json.dumps(badfixture).encode()});page.wait_for_function("document.querySelector('#status').innerText.includes('Conflicting geometry')");check(audit(page)['raw']==prior,'conflicting sample identity revision refused without write');ctx.close()
  fault=browser.new_context(viewport={'width':1400,'height':1000},color_scheme='light')
  bad=fault.new_page();bad.add_init_script("localStorage.setItem("+json.dumps(key)+",'broken-journal')");got(bad);bad.wait_for_function('aceCurrentAudit().writer');check(audit(bad)['corrupt'] and not audit(bad)['canWrite'] and audit(bad)['raw']=='broken-journal','corrupt retained read-only');bad.locator('#repair').check();put(bad,completed);bad.wait_for_function('aceCurrentAudit().canWrite');check(audit(bad)['raw']==completed,'explicit repair exact saved raw');click(bad,'[data-case=nominal]','SELECT');click(bad,'#door','OPEN');click(bad,'[data-action=KEY]','KEY');click(bad,'#tile','LOAD');before=audit(bad)['raw'];bad.evaluate("()=>{const p=Storage.prototype;window.savedSet=p.setItem;p.setItem=function(){throw Error('injected storage quota')};}")
  loss(bad);bad.wait_for_function('aceCurrentAudit().contextLost');check(audit(bad)['holdFailure'] and audit(bad)['raw']==before and audit(bad)['state']['hold'] is None and not audit(bad)['canWrite'],'genuine GL loss quota fault preserves prior raw, no claimed hold');restoregl(bad);check('hold failed' in bad.locator('#storage').inner_text() and not audit(bad)['canWrite'],'failed hold restored inspection only');shot(bad,'10-storage-failure.png','.card:has(#status)');fault.close()
  for mode in ['missing','tamper']:
   cc=browser.new_context();q=cc.new_page();obs(q)
   def route(r):
    if mode=='missing':r.fulfill(status=404,body='missing')
    else:r.fulfill(status=200,content_type='text/html',body='tampered source')
   q.route('**/equipment-prototypes/13-10/index.html',route);q.goto(url);q.wait_for_function("document.querySelector('#loading').innerText.includes('unavailable')");check(not audit(q)['canWrite'] and audit(q)['raw'] is None and q.locator('#tile').is_disabled(),'donor '+mode+' fail closed');cc.close()
  mobile=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True,color_scheme='dark',reduced_motion='reduce');m=mobile.new_page();got(m);ready(m);m.evaluate('document.fonts.ready');check(m.evaluate('document.documentElement.scrollWidth===innerWidth'),'actual narrow no horizontal spill');check(audit(m)['scene']['floor']=='39352f','dark scene charcoal floor')
  view(m,'door');direct(m,'door','OPEN',True);view(m,'rack');m.locator('[data-action=KEY]').focus();m.keyboard.press('Enter');ready(m);check(audit(m)['state']['keyed'],'narrow actual keyboard key');direct(m,'tile','LOAD',True);click(m,'#door','CLOSE');view(m,'panel');direct(m,'capture','CAPTURE',True);check(audit(m)['state']['captures'][-1]['visibleAreaUm2']==48_000_000 and audit(m)['plotStats']['fontCssPx']>=13,'narrow actual 48 mm² and graph font');shot(m,'11-mobile-dark-panel.png','#viewport');shot(m,'12-mobile-dark-projection.png','#projection');m.locator('#theme').click();m.locator('#theme').click();check(audit(m)['scene']['background']=='d7cebf' and audit(m)['scene']['floor']=='d1c7b7','mobile explicit light scheme');shot(m,'13-mobile-light-panel.png','#viewport');mobile.close();browser.close()
  check(errors==[],'no uncaught page errors');check(graphics==[],'no graphics warnings/errors');check(all(u.startswith(base+'/') for u in network),'loopback only')
  (out/'metrics.json').write_text(json.dumps({'browser':browser_version,'checks':checks,'errors':errors,'graphics':graphics,'networkCount':len(network)},indent=2)+'\n')
finally:server.shutdown()
