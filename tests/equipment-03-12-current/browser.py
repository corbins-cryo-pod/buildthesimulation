import argparse,functools,http.server,threading,pathlib,json,hashlib,math
from playwright.sync_api import sync_playwright
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('--public',required=True);p.add_argument('--out',required=True);p.add_argument('--chrome',required=True);args=p.parse_args()
root=pathlib.Path(args.public).resolve();out=pathlib.Path(args.out);out.mkdir(parents=True,exist_ok=True)
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root)));threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}';url=base+'/equipment-prototypes/03-12/current/';key='bts.instrument.03-12.cold-index.v1'
checks=[];errors=[];warnings=[];network=[]
def ck(value,name):assert value,name;checks.append(name)
def audit(p):return p.evaluate('harrickCurrentAudit()')
def ready(p):p.wait_for_function('harrickCurrentAudit().canWrite&&!harrickCurrentAudit().flight',timeout=15000)
def click(p,sel,event=None):
 ready(p);a=audit(p);p.locator(sel).click();ready(p);b=audit(p)
 if event:ck(len(b['events'])==len(a['events'])+1 and b['events'][-1]['command']['type']==event,'command '+event)
 return b
def view(p,name):p.locator('[data-view='+name+']').click();p.wait_for_timeout(180)
def shot(p,name,loc=None):
 (p.locator(loc) if loc else p).screenshot(path=str(out/name));Image.open(out/name).verify()
def direct(p,name,action,event=None):
 ready(p);a=audit(p);z=a['scene']['points'][name];ck(z['visible'],'source projection '+name);p.locator('#model').scroll_into_view_if_needed();c=p.locator('#model').bounding_box();p.mouse.click(c['x']+z['x'],c['y']+z['y']);ready(p);b=audit(p)
 if not b['lastHit'] or b['lastHit']['action']!=action or (event and (len(b['events'])!=len(a['events'])+1 or b['events'][-1]['command']['type']!=event)):
  shot(p,'FAILED-'+action+'.png','#viewport');print('RAY FAILURE',name,action,event,z,b['lastHit'],b['state'],flush=True);raise AssertionError('trusted named '+action)
 ck(b['lastHit']['action']==action and (event is None or b['events'][-1]['command']['type']==event),'trusted ray '+action+' '+str(event))
 if event is None:ck(a['raw']==b['raw'],'passive control no write')
 return b
def fascia(p,display):
 f=audit(p)['scene']['fascia'];ck(f['labels']==['DIMENSIONLESS','NOT TORR'] and f['display']==display,'explicit dimensionless teaching fascia '+display)
 ck(f['screen']['allVisible'] and f['screen']['height']>=65 and f['screen']['width']>=105,'actual projected teaching fascia fit')
 ck({x['name'] for x in f['sourceLegendCoverage']}=={'Gauge panel PRESSURE','Gauge panel TORR'} and all(x['originalVisible'] and x['total']==8 and x['covered']==8 and x['minGapM']>0 for x in f['sourceLegendCoverage']),'actual fascia occludes all original legend bounding corners, authored meshes intact')
 return f
def observe(p):
 p.on('pageerror',lambda e:errors.append(str(e)));p.on('console',lambda m:warnings.append(m.text) if m.type=='warning' else None);p.on('request',lambda r:network.append(r.url))
def got(p):
 observe(p);p.goto(url);p.wait_for_function('window.harrickCurrentAudit?.().source!==null && window.harrickCurrentAudit?.().frames>0',timeout=30000)
def upload(p,raw):p.locator('#session-file').set_input_files({'name':'session.json','mimeType':'application/json','buffer':raw.encode()})
def lose(p):
 p.evaluate("window.lossExt=document.querySelector('#model').getContext('webgl2').getExtension('WEBGL_lose_context');window.lossExt.loseContext()");p.wait_for_function('harrickCurrentAudit().contextLost')
def restore_gl(p):p.evaluate('window.lossExt.restoreContext()');p.wait_for_function('!harrickCurrentAudit().contextLost')
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=args.chrome,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  context=b.new_context(viewport={'width':1400,'height':1000},accept_downloads=True,color_scheme='light',device_scale_factor=1);page=context.new_page();got(page);ready(page);page.evaluate('document.fonts.ready')
  a=audit(page);ck(a['source']=='e85115f5bd523fe990a56947ef21440754edb041cc52aa73dd204a20873e0aff' and len(a['nodes'])==321 and a['triangles']==56819,'exact donor');ck(page.evaluate("['BTSBodoni','BTSCentury','BTSLabel'].every(x=>document.fonts.check('16px '+x))"),'site font readiness');shot(page,'01-whole-light.png')
  f=a['frames'];page.wait_for_timeout(400);ck(audit(page)['frames']==f,'idle draw stops')
  click(page,'#carrier-control');ck(audit(page)['raw'] is None,'closed carrier refused')
  view(page,'front');direct(page,'RF_SELECTOR_LOCKED_OFF','rf');direct(page,'POWER_ROCKER','power');shot(page,'02-controls-off.png','#viewport')
  # Door click on actual viewport glass, carrier from panel before exposed named ray recovery.
  view(page,'chamber');v=direct(page,'Coated viewing glass | no emissive plasma','door','OPEN');ck(abs(v['scene']['doorQ'][1]+math.sin(math.radians(55)))<1e-7,'actual source hinge 110 degrees')
  v=click(page,'#carrier-control','EXTEND');ck(abs(v['scene']['carrier'][2]-.2)<1e-7,'actual source carrier travel 150mm');shot(page,'03-extended-carrier.png','#viewport')
  v=direct(page,'SAMPLE_COUPON','coupon','LOAD');ck(math.dist(v['scene']['coupon'],[-.025,.1114,.198])<1e-6,'same original coupon seated');shot(page,'04-loaded-coupon.png','#viewport')
  click(page,'#door-control');ck(audit(page)['state']['door']=='open','door blocked before retract')
  v=direct(page,'Cradle edge 21','carrier','RETRACT');ck(abs(v['scene']['carrier'][2]-.05)<1e-7 and math.dist(v['scene']['coupon'],[-.025,.1114,.048])<1e-6,'carrier and actual coupon move together')
  click(page,'#door-control','CLOSE');click(page,'[data-action=DRAW]','DRAW');v=click(page,'[data-steps="1"]','ADVANCE');ck(v['state']['index']==72800,'exact abstract index 72.800')
  view(page,'meter');direct(page,'GAUGE_POWER_ROCKER','gauge','GAUGE');ck(audit(page)['state']['gauge']==False,'optional indicator off');f_off=fascia(page,'OFF');shot(page,'05a-meter-off.png','#viewport');direct(page,'GAUGE_POWER_ROCKER','gauge','GAUGE');f_light=fascia(page,'72.8');shot(page,'05-index-meter.png','#viewport')
  saved=audit(page)['raw'];(out/'running.json').write_text(saved)
  click(page,'#door-control');ck(audit(page)['raw']==saved,'open under model draw refused and no write')
  peer=context.new_page();got(peer);ck(not audit(peer)['canWrite'] and audit(peer)['raw']==saved,'same-origin second writer refused');lose(peer);ck(audit(page)['raw']==saved and 'no writer hold attempted' in peer.locator('#status').inner_text(),'peer context loss no writer action');restore_gl(peer)
  lose(page);hold=audit(page)['raw'];ck(hold!=saved and audit(page)['state']['mode']=='hold' and audit(page)['events'][-1]['command']['type']=='CONTEXT_HOLD','actual loss durably holds');(out/'held.json').write_text(hold);restore_gl(page);ck(not audit(page)['canWrite'] and audit(page)['raw']==hold,'restored context read-only')
  peer.reload();peer.wait_for_function('harrickCurrentAudit().canWrite');ck(audit(peer)['raw']==hold,'successor exact held replay');page.close();page=peer
  view(page,'front');direct(page,'Isolate-vent lever','valve','EQUALIZE')
  while audit(page)['state']['mode']=='equalizing':click(page,'[data-steps="4"]','ADVANCE')
  ck(audit(page)['state']['index']==100000,'abstract equality exactly 100')
  view(page,'chamber');direct(page,'Coated viewing glass | no emissive plasma','door','OPEN');click(page,'#carrier-control','EXTEND');shot(page,'06-returned-holder.png','#viewport')
  direct(page,'SAMPLE_COUPON','coupon','RECOVER');click(page,'#carrier-control','RETRACT');click(page,'#door-control','CLOSE')
  final=audit(page);raw=final['raw'];ck(final['state']['coupon']['id']=='COLD-0312' and final['state']['coupon']['revision']==0 and final['state']['custody']=='recovered' and math.dist(final['scene']['coupon'],[-.19,.0105,.2])<1e-8,'same original body recovered');ck([(e['from']['custody'],e['to']['custody']) for e in final['events'] if e['from']['custody']!=e['to']['custody']]==[('staged','holder'),('holder','recovered')],'two explicit custody changes');(out/'complete.json').write_text(raw)
  with page.expect_download() as d:page.locator('#receipt').click()
  d.value.save_as(out/'receipt.json');receipt=json.loads((out/'receipt.json').read_text());ck(all(receipt[x] is False for x in ['rfEnergized','physical','measured','calibrated','materialRevisionChanged','operationQualified']),'explicit no physical flags')
  with page.expect_download() as d:page.locator('#session-export').click()
  d.value.save_as(out/'export.json');ck((out/'export.json').read_text()==raw,'actual exported exact raw')
  page.reload();ready(page);ck(audit(page)['raw']==raw,'reload exact recovered raw');page.locator('#new-run').click();ready(page);upload(page,raw);page.wait_for_function('harrickCurrentAudit().state.custody==="recovered"');ck(audit(page)['raw']==raw,'import exact completed raw')
  page.locator('#theme').click();view(page,'meter');f_dark=fascia(page,'100.0');shot(page,'07-dark-meter.png','#viewport');ck(audit(page)['scene']['background']=='302c26' and audit(page)['scene']['floor']=='40382c','dark viewer and floor theme')
  page.locator('#theme').click();view(page,'whole');shot(page,'08-complete-light.png',None);page.close();context.close()
  mob=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,color_scheme='dark',device_scale_factor=1);m=mob.new_page();got(m);ready(m);m.evaluate('document.fonts.ready')
  ck(m.evaluate('document.documentElement.scrollWidth===390'),'390 narrow no horizontal spill');view(m,'chamber');m.locator('#door-control').tap();ready(m);m.locator('#carrier-control').tap();ready(m);shot(m,'09-mobile-open.png','#viewport');ck(audit(m)['state']['carrier']=='outside' and audit(m)['scene']['points']['SAMPLE_CARRIER']['visible'],'narrow actual touch/holder visible');m.locator('#coupon-control').tap();ready(m);m.locator('#carrier-control').tap();ready(m);m.locator('#door-control').tap();ready(m);m.locator('[data-action=DRAW]').tap();ready(m);m.locator('[data-steps="1"]').tap();ready(m)
  shot(m,'10-mobile-graph.png','#trace');prior=audit(m)['raw'];m.evaluate("()=>{Storage.prototype.setItem=function(){throw new DOMException('forced storage failure','QuotaExceededError')};return true}");lose(m);ck(audit(m)['raw']==prior and audit(m)['state']['mode']=='drawing' and 'NOT durably saved' in m.locator('#status').inner_text(),'actual failed context hold retains prior raw');restore_gl(m);ck(not audit(m)['canWrite'] and audit(m)['raw']==prior,'failed hold restored inspection only');shot(m,'11-mobile-failed-hold.png','#status')
  m.close();mob.close()
  # Fail-closed malformed stored bytes and exact source tampering.
  broken=b.new_context();p=broken.new_page();p.add_init_script("localStorage.setItem("+json.dumps(key)+",'invalid')");got(p);p.wait_for_function('harrickCurrentAudit().corrupt');ck(audit(p)['raw']=='invalid' and not audit(p)['canWrite'],'corrupt retained readonly');p.locator('#repair').check();upload(p,raw);p.wait_for_function('harrickCurrentAudit().state.custody==="recovered"');ck(audit(p)['raw']==raw,'explicit repair exact journal');broken.close()
  for fault in ('tamper','missing'):
   c=b.new_context();p=c.new_page();observe(p)
   def route(r):
    if fault=='missing':r.fulfill(status=404,body='missing')
    else:r.fulfill(status=200,content_type='text/html',body='modified source')
   p.route('**/equipment-prototypes/03-12/index.html',route);p.goto(url);p.wait_for_function("document.querySelector('#loading').textContent.includes('unavailable')");ck(not audit(p)['canWrite'] and audit(p)['source'] is None,'source '+fault+' fail closed');c.close()
  ck(not errors,'zero uncaught errors');ck(all(x.startswith(base) for x in network),'loopback only');ck(not warnings,'no graphics warnings')
  (out/'metrics.json').write_text(json.dumps({'browser':b.version,'checks':checks,'errors':errors,'warnings':warnings,'requests':len(network),'fascia':{'off':f_off,'light':f_light,'dark':f_dark},'scope':'actual isolated static browser, no native or physical'},indent=2));print('SUCCESS',len(checks),b.version,flush=True);b.close()
finally:server.shutdown()
