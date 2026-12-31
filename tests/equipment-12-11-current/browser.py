import argparse,functools,http.server,threading,pathlib,json,math
from playwright.sync_api import sync_playwright
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('--public',required=True);p.add_argument('--out',required=True);p.add_argument('--chrome',required=True);args=p.parse_args()
root=pathlib.Path(args.public).resolve();out=pathlib.Path(args.out);out.mkdir(parents=True,exist_ok=True)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root)));threading.Thread(target=srv.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{srv.server_port}';url=base+'/equipment-prototypes/12-11/current/';key='bts.instrument.12-11.cold-image.v2';checks=[];errors=[];graphics=[];network=[]
def check(v,name):
 assert v,name
 checks.append(name);print('CHECK',name,flush=True)
def audit(page):return page.evaluate('lmdCurrentAudit()')
def ready(page):page.wait_for_function('window.lmdCurrentAudit?.().canWrite&&!lmdCurrentAudit().flight',timeout=30000)
def observe(page):
 page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:network.append(r.url));page.on('console',lambda m:graphics.append(m.text) if m.type in ('warning','error') and ('WebGL' in m.text or 'THREE' in m.text) else None)
def got(page):
 observe(page);page.goto(url);page.wait_for_function('window.lmdCurrentAudit?.().source!==null&&lmdCurrentAudit().frames>0',timeout=30000)
def view(page,name):page.locator('[data-view='+name+']').click();page.wait_for_timeout(170)
def click(page,selector,event=None):
 ready(page);a=audit(page);page.locator(selector).click();ready(page);b=audit(page)
 if event:check(len(b['events'])==len(a['events'])+1 and b['events'][-1]['command']['type']==event,'action '+event+' '+selector)
 return b
def shot(page,name,loc=None):
 (page.locator(loc) if loc else page).screenshot(path=str(out/name));Image.open(out/name).verify()
def direct(page,name,event,touch=False):
 ready(page);a=audit(page);q=a['scene']['projections'][name];check(q['visible'],'source ray in view '+name)
 b=page.locator('#model').bounding_box();x=b['x']+q['x'];y=b['y']+q['y']
 if touch:page.touchscreen.tap(x,y)
 else:page.mouse.click(x,y)
 ready(page);r=audit(page)
 if not(r['lastHit'] and r['lastHit']['action']==name and len(r['events'])==len(a['events'])+1):print('RAY_FAILED',name,event,r['lastHit'],r['state']['custody'],q,flush=True);shot(page,'failure-'+name+'-'+event+'.png','#viewport')
 check(r['lastHit'] and r['lastHit']['action']==name and len(r['events'])==len(a['events'])+1 and r['events'][-1]['command']['type']==event,'trusted source ray '+name+' '+event)
 return r
def saved(name,raw):(out/name).write_text(raw,encoding='utf-8')
def put(page,raw):page.locator('#session-file').set_input_files({'name':'journal.json','mimeType':'application/json','buffer':raw.encode()})
def loss(page):page.evaluate("window.lossExt=document.querySelector('#model').getContext('webgl2').getExtension('WEBGL_lose_context');window.lossExt.loseContext()")
def restoregl(page):page.evaluate('window.lossExt.restoreContext()');page.wait_for_function('!lmdCurrentAudit().contextLost',timeout=15000)
def near(a,b):return math.dist(a,b)<1e-6
def register(page):
 for k in ['A','B']:
  click(page,'#go'+k,'MOVE');click(page,'#mark'+k,'MARK')
 return click(page,'#center','CENTER')
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=args.chrome,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);version=browser.version
  ctx=browser.new_context(viewport={'width':1400,'height':1000},accept_downloads=True,color_scheme='light',device_scale_factor=1)
  page=ctx.new_page();got(page);ready(page);page.evaluate('document.fonts.ready')
  a=audit(page);check(a['source']=='9103c47335304dc89427ea83a904e1bad5f51094c4984639178b4f6b5cad673f' and len(a['nodes'])==260 and a['triangles']==64606 and a['uniqueTriangles']==64606 and a['meshNodes']==253,'exact original source topology');check(page.evaluate("['BTSBodoni','BTSCentury','BTSLabel'].every(x=>document.fonts.check('16px '+x))"),'site font loading');check(a['raw'] is None and a['state']['custody']=='stowed','initial one stowed same body empty journal')
  shot(page,'01-whole-light.png','#viewport');poses={}
  for k in ['front','rear','side','quarter']:
   view(page,k);shot(page,'std-'+k+'.png','#viewport');poses[k]=audit(page)['scene']['camera']
  check(len({tuple(p['position']) for p in poses.values()})==4 and len({tuple(p['target']) for p in poses.values()})==1 and max(math.dist(p['position'],p['target']) for p in poses.values())-min(math.dist(p['position'],p['target']) for p in poses.values())<.0001,'four matched exterior radius poses')
  (out/'camera-poses.json').write_text(json.dumps(poses,indent=2)+'\n')
  view(page,'whole');a=audit(page);q=a['scene']['projections']['passive'];bb=page.locator('#model').bounding_box();page.mouse.click(bb['x']+q['x'],bb['y']+q['y']);a=audit(page);check(a['lastHit'] and a['lastHit']['action'] is None and a['raw'] is None,'original hardware passive ray no writes')
  f=a['frames'];page.wait_for_timeout(250);check(audit(page)['frames']==f,'settled idle frames constant')
  view(page,'stage');shot(page,'02-stage-stowed.png','#viewport');a=direct(page,'coupon','SEAT');check(a['scene']['couponCount']==1 and near(a['scene']['coupon'],a['scene']['seat']),'original same coupon at actual seated datum');shot(page,'03-stage-seated.png','#viewport')
  view(page,'pendant');shot(page,'04-pendant.png','#viewport');ax=a['scene']['carriageX'];a=direct(page,'xPlus','MOVE');check(a['state']['stageUm']==[500,0] and math.isclose(a['scene']['carriageX'][0],ax[0]-.0005,abs_tol=1e-7),'source X carriage opposed to field');direct(page,'zero','ZERO')
  a=click(page,'#markA');check('tolerance' in page.locator('#status').inner_text() and not a['state']['observations']['A'],'off-mark refusal')
  a=register(page);check(a['state']['registration']['quarterTurns']==0 and a['state']['registration']['translationUm']==[0,0],'exact two-mark registration')
  a=direct(page,'capture','CAPTURE');r=a['state']['lastReceipt'];check(r['pixelCount']==48 and r['analyticAreaMm2']==r['maskAreaMm2']==12,'exact original reference 48 pixels 12mm²')
  check(r['mask']['originParentPx']==[12,5] and r['mask']['width']==8 and r['mask']['height']==6 and r['mask']['data']==[1]*48,'exact parent crop origin and mask')
  src=a['state']['input']['image']['pixels'];check(r['mask']['pixels']==[src[(y+5)*32+x+12] for y in range(6) for x in range(8)],'immutable parent pixel values mapped')
  check(all(r[k] is False for k in ['physical','measured','calibrated','operationQualified','materialRevisionChanged','laserEnabled','tissueCollected','parentMutated']),'no actual process/measurement flags')
  shot(page,'05-parent-plot.png','#parent-plot');shot(page,'06-child-mask.png','.card:has(#child-plot)');view(page,'macro');shot(page,'07-macro-seated.png','#viewport');check(audit(page)['scene']['overlayCount']==7 and page.locator('#window-legend').is_visible(),'mathematical overlay explicitly labeled and source count')
  with page.expect_download() as d:page.locator('#receipt').click()
  d.value.save_as(out/'nominal-receipt.json');check(json.loads((out/'nominal-receipt.json').read_text())==r,'exact child receipt')
  page.locator('#x').fill('3');page.locator('#y').fill('0');a=click(page,'#move','MOVE');raw=a['raw'];click(page,'#capture');check(audit(page)['raw']==raw and 'no partial' in page.locator('#status').inner_text(),'out-of-field capture does not write');check(page.locator('#seat').is_disabled(),'recover away from zero refused')
  click(page,'#zero','ZERO');a=click(page,'#triangle','ROI');a=click(page,'#capture','CAPTURE');check(a['state']['lastReceipt']['analyticAreaMm2']==6 and a['state']['lastReceipt']['maskAreaMm2']>0,'off-grid triangle actual child')
  click(page,'#rect','ROI');a=click(page,'#capture','CAPTURE');pending=a['raw'];saved('seated-session.json',pending)
  with page.expect_download() as d:page.locator('#receipt').click()
  d.value.save_as(out/'retained-receipt.json');check(json.loads((out/'retained-receipt.json').read_text())==a['state']['lastReceipt'],'exact retained snapshot receipt')
  peer=ctx.new_page();got(peer);check(not audit(peer)['writer'] and audit(peer)['raw']==pending,'same-origin second tab inspection only');loss(peer);peer.wait_for_function('lmdCurrentAudit().contextLost');check('no writer command' in peer.locator('#status').inner_text() and audit(page)['raw']==pending,'passive peer loss no write');restoregl(peer);check(not audit(peer)['canWrite'],'peer restored inspection only')
  loss(page);page.wait_for_function('lmdCurrentAudit().contextLost&&!lmdCurrentAudit().canWrite&&lmdCurrentAudit().state.hold');held=audit(page)['raw'];saved('held-session.json',held);check(held!=pending and audit(page)['events'][-1]['command']=={'type':'HOLD','reason':'graphics-loss'},'actual writer loss persisted hold');restoregl(page);check(not audit(page)['canWrite'] and audit(page)['raw']==held,'restored writer read-only')
  peer.reload();ready(peer);check(audit(peer)['raw']==held,'new exclusive writer exact held raw');page.close();page=peer;click(page,'#resume','RESUME');view(page,'macro');a=direct(page,'coupon','RECOVER');check(near(a['scene']['coupon'],a['scene']['stow']) and a['scene']['couponCount']==1,'actual same source recovered to stow');check([(v['from'],v['to']) for v in a['events'] if v['from']!=v['to']]==[('stowed','seat'),('seat','recovered')],'one same-body pair of transitions');completed=a['raw'];saved('nominal-complete.json',completed);view(page,'stage');shot(page,'08-recovered.png','#viewport')
  with page.expect_download() as d:page.locator('#session-export').click()
  d.value.save_as(out/'nominal-export.json');check((out/'nominal-export.json').read_text()==completed,'journal export byte exact');page.reload();ready(page);check(audit(page)['raw']==completed,'off-seat reload exact bytes')
  a=click(page,'#rotated','INPUT');view(page,'stage');direct(page,'coupon','SEAT');a=register(page);check(a['state']['registration']['quarterTurns']==1 and a['state']['registration']['translationUm']==[1000,-500],'authored rotated translation registered');a=click(page,'#capture','CAPTURE');r1=a['state']['lastReceipt'];check(r1['pixelCount']==48 and r1['mask']['pixels']==r['mask']['pixels'],'rotated authored input same parent pixels');shot(page,'09-rotated-plane.png','#parent-plot')
  click(page,'#zero','ZERO');view(page,'macro');direct(page,'coupon','RECOVER');rotated=audit(page)['raw'];saved('rotated-complete.json',rotated);put(page,completed);page.wait_for_function('lmdCurrentAudit().state.input.sampleId==="COLD-GRID-12-11"');check(audit(page)['raw']==completed,'restore exact nominal file')
  page.evaluate("()=>{window.oldBlob=Blob.prototype.text;window.pendingBlob=false;Blob.prototype.text=async function(){const x=await window.oldBlob.call(this);await new Promise(r=>{window.resolveBlob=r;window.pendingBlob=true});return x;};}")
  put(page,rotated);page.wait_for_function('window.pendingBlob===true');click(page,'#rotated','INPUT');page.evaluate('()=>{window.resolveBlob();Blob.prototype.text=window.oldBlob}');page.wait_for_function("document.querySelector('#status').innerText.includes('Authority changed')");check(audit(page)['raw']!=rotated,'stale async import refused by actual concurrent input')
  authored=audit(page)['state']['input'];authored['sampleId']='IMPORTED-SYNTHETIC-03';page.locator('summary').filter(has_text='Import a synthetic image').click();page.locator('#input-file').set_input_files({'name':'image.json','mimeType':'application/json','buffer':json.dumps(authored).encode()});page.wait_for_function('lmdCurrentAudit().state.input.sampleId==="IMPORTED-SYNTHETIC-03"');check(audit(page)['state']['input']['image']['pixels']==authored['image']['pixels'],'typed authored input file exact parent pixels')
  authored['image']['pixels'][0]=256;prior=audit(page)['raw'];page.locator('#input-file').set_input_files({'name':'invalid.json','mimeType':'application/json','buffer':json.dumps(authored).encode()});page.wait_for_function("document.querySelector('#status').innerText.includes('uint8')");check(audit(page)['raw']==prior,'invalid authored input file leaves prior raw unchanged');ctx.close()
  fault=browser.new_context(viewport={'width':1400,'height':1000},color_scheme='light');bad=fault.new_page();bad.add_init_script("localStorage.setItem("+json.dumps(key)+",'broken-journal')");got(bad);bad.wait_for_function('lmdCurrentAudit().writer');check(audit(bad)['corrupt'] and not audit(bad)['canWrite'] and audit(bad)['raw']=='broken-journal','corrupt raw preserved read-only');bad.locator('#repair').check();put(bad,completed);bad.wait_for_function('lmdCurrentAudit().canWrite');check(audit(bad)['raw']==completed,'explicit repair exact canonical raw');view(bad,'stage');direct(bad,'coupon','SEAT');before=audit(bad)['raw'];bad.evaluate("()=>{const p=Storage.prototype;window.savedSet=p.setItem;p.setItem=function(){throw Error('injected storage quota')};}");loss(bad);bad.wait_for_function('lmdCurrentAudit().contextLost');check(audit(bad)['holdFailure'] and audit(bad)['raw']==before and not audit(bad)['state']['hold'] and not audit(bad)['canWrite'],'actual GL loss and storage failure prior raw retained no false hold');restoregl(bad);check('hold failed' in bad.locator('#storage').inner_text() and not audit(bad)['canWrite'],'failed hold restored read-only');shot(bad,'10-failed-hold.png','.card:has(#status)');fault.close()
  for mode in ['missing','tamper']:
   cc=browser.new_context();q=cc.new_page();observe(q)
   def route(h):
    if mode=='missing':h.fulfill(status=404,body='missing')
    else:h.fulfill(status=200,content_type='text/html',body='tampered source')
   q.route('**/equipment-prototypes/12-11/index.html',route);q.goto(url);q.wait_for_function("document.querySelector('#loading').innerText.includes('unavailable')");check(not audit(q)['canWrite'] and audit(q)['raw'] is None and q.locator('#seat').is_disabled(),'donor '+mode+' fail closed');cc.close()
  mobile=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1,color_scheme='dark',reduced_motion='reduce');m=mobile.new_page();got(m);ready(m);m.evaluate('document.fonts.ready');check(m.evaluate('document.documentElement.scrollWidth===innerWidth'),'narrow no horizontal spill');view(m,'stage');check(audit(m)['scene']['floor']=='39352f','charcoal dark source scene');shot(m,'11-dark-mobile-stage.png','#viewport');direct(m,'coupon','SEAT',True);m.locator('#goA').focus();m.keyboard.press('Enter');ready(m);check(audit(m)['state']['stageUm']==[-4000,0],'actual mobile keyboard field move');click(m,'#markA','MARK');click(m,'#goB','MOVE');click(m,'#markB','MARK');click(m,'#center','CENTER');a=click(m,'#capture','CAPTURE');check(a['state']['lastReceipt']['pixelCount']==48 and a['plotStats']['fontCssPx']==13,'narrow exact capture and 13px graph labels');shot(m,'12-dark-mobile-plot.png','#parent-plot');shot(m,'13-dark-mobile-controls.png','.card:has(#child-plot)');m.locator('#theme').click();m.locator('#theme').click();check(audit(m)['scene']['background']=='d7cebf' and audit(m)['scene']['floor']=='d1c7b7','explicit mobile light scene switch');shot(m,'14-light-mobile-stage.png','#viewport');mobile.close();browser.close()
  check(errors==[],'no uncaught page errors');check(graphics==[],'no graphics warnings/errors');check(all(u.startswith(base+'/') for u in network),'loopback-only requests')
  (out/'metrics.json').write_text(json.dumps({'browser':version,'checks':checks,'errors':errors,'graphics':graphics,'networkCount':len(network)},indent=2)+'\n')
finally:srv.shutdown()
