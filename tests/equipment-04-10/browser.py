import argparse,functools,http.server,threading,pathlib,json,math
from playwright.sync_api import sync_playwright
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('--public',required=True);p.add_argument('--out',required=True);p.add_argument('--chrome',required=True);a=p.parse_args()
root=pathlib.Path(a.public).resolve();out=pathlib.Path(a.out);out.mkdir(parents=True,exist_ok=True)
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root)));threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}';url=base+'/equipment-prototypes/04-10/current/';key='bts.instrument.04-10.cold-index.v2'
checks=[];errors=[];warnings=[];network=[]
def check(v,n):
 assert v,n
 checks.append(n)
def audit(q):return q.evaluate('r4CurrentAudit()')
def ready(q):q.wait_for_function('window.r4CurrentAudit?.().canWrite&&!r4CurrentAudit().flight',timeout=30000)
def observe(q):
 q.on('pageerror',lambda e:errors.append(str(e)));q.on('request',lambda r:network.append(r.url));q.on('console',lambda m:warnings.append(m.text) if m.type=='warning' else None)
def got(q):observe(q);q.goto(url);q.wait_for_function('window.r4CurrentAudit?.().source!==null && r4CurrentAudit().frames>0',timeout=30000)
def shot(q,name,loc=None):
 (q.locator(loc) if loc else q).screenshot(path=str(out/name));Image.open(out/name).verify()
def view(q,name):q.locator(f'[data-view={name}]').click();q.wait_for_timeout(160)
def click(q,selector,event=None):
 ready(q);before=len(audit(q)['events']);q.locator(selector).click();ready(q);x=audit(q)
 if event:check(len(x['events'])==before+1 and x['events'][-1]['command']['type']==event,'accessible '+event)
 return x
def direct(q,name,event=None,touch=False):
 ready(q);q.locator('#model').scroll_into_view_if_needed();x=audit(q);pt=x['scene']['projections'][name];check(pt['visible'],'source projected '+name);b=q.locator('#model').bounding_box()
 if touch:q.touchscreen.tap(b['x']+pt['x'],b['y']+pt['y'])
 else:q.mouse.click(b['x']+pt['x'],b['y']+pt['y'])
 ready(q);y=audit(q)
 if y['lastHit'] is None or y['lastHit']['action']!=name or (event and (len(y['events'])!=len(x['events'])+1 or y['events'][-1]['command']['type']!=event)):
  shot(q,'FAILED-'+name+'-'+str(event)+'.png','#viewport');print('DIRECT_FAILURE',name,event,y['lastHit'],pt,flush=True)
 check(y['lastHit'] is not None and y['lastHit']['action']==name,'trusted named '+('touch ' if touch else 'ray ')+name)
 if event:check(len(y['events'])==len(x['events'])+1 and y['events'][-1]['command']['type']==event,'trusted event '+event)
 else:check(y['raw']==x['raw'],'blocked named ray no write')
 return y
def same(a,b):return math.dist(a,b)<1e-7
def put(q,raw):q.locator('#session-file').set_input_files({'name':'session.json','mimeType':'application/json','buffer':raw.encode()})
def dump(n,raw):(out/n).write_text(raw,encoding='utf-8')
def loss(q):
 q.evaluate("window.lossExt=document.querySelector('#model').getContext('webgl2').getExtension('WEBGL_lose_context');window.lossExt.loseContext()")
 q.wait_for_function('r4CurrentAudit().contextLost')
def restore(q):
 q.evaluate('window.lossExt.restoreContext()');q.wait_for_function('!r4CurrentAudit().contextLost')
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=a.chrome,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  ctx=b.new_context(viewport={'width':1400,'height':1000},accept_downloads=True,color_scheme='light',device_scale_factor=1)
  q=ctx.new_page();got(q);ready(q);q.evaluate('document.fonts.ready')
  x=audit(q);check(x['source']=='9ad2051d9260f9127ce76a060c5e2d16b627e976290be97106e6eed8dcf9666e' and len(x['nodes'])==178 and x['triangles']==36655,'exact source');check(q.evaluate("['BTSBodoni','BTSCentury','BTSLabel'].every(x=>document.fonts.check('16px '+x))"),'fonts loaded');check(x['scene']['propCount']==1 and same(x['scene']['slide'],x['scene']['home']),'same original coupon at home');shot(q,'01-overview-light.png','#viewport')
  f=x['frames'];q.wait_for_timeout(450);check(audit(q)['frames']==f,'no idle draws')
  view(q,'cabinet');shot(q,'02-cabinet.png','#viewport');q.locator('#model').scroll_into_view_if_needed();r=q.locator('#model').bounding_box();q.mouse.click(r['x']+r['width']*.5,r['y']+r['height']*.5);check(audit(q)['raw'] is None,'cabinet inert')
  view(q,'fixture');shot(q,'03-fixture-front.png','#viewport');direct(q,'flip')
  v=direct(q,'seat','SEAT');check(same(v['scene']['slide'],v['scene']['seat']) and same(v['scene']['body'],v['scene']['seat']) and abs(math.dist(v['scene']['slide'],v['scene']['home'])-.18)<1e-7,'actual same body 180mm slide')
  v=direct(q,'flip','FLIP');check(abs(v['scene']['flip']-math.pi)<1e-7 and v['scene']['propCount']==1,'actual 180 degree reverse one prop')
  view(q,'coupon');shot(q,'04-reverse-coupon.png','#viewport')
  v=direct(q,'inspect','INSPECT');rec=v['state']['lastReceipt'];check(rec['signedClearanceRoundedUm']==100 and rec['withinRing'] and rec['heldOutUm']==0 and rec['rotationDeg']==90 and rec['translationUm']==[10000,20000],'nominal receipt +0.100 mm exact')
  check(all(rec[k] is False for k in ['physical','measured','calibrated','operationQualified','materialRevisionChanged','laserEnabled']) and rec['kerf'] is None and rec['heatAffectedWidth'] is None,'nonphysical exact flags')
  shot(q,'05-nominal-plots.png','.plots');view(q,'monitor');shot(q,'06-monitor-nominal.png','#viewport');mounted=v['raw'];dump('mounted-session.json',mounted)
  peer=ctx.new_page();got(peer);check(not audit(peer)['canWrite'] and audit(peer)['raw']==mounted,'same-origin peer read-only exact raw');loss(peer);check('Read-only graphics loss' in peer.locator('#status').inner_text() and audit(q)['raw']==mounted,'peer context loss no writer command');restore(peer)
  loss(q);q.wait_for_function("r4CurrentAudit().state.hold==='graphics-loss'");held=audit(q)['raw'];check(held!=mounted and not audit(q)['canWrite'] and audit(q)['events'][-1]['command']=={'type':'HOLD','reason':'graphics-loss'},'actual WebGL loss durable hold');dump('held-session.json',held);restore(q);check(audit(q)['raw']==held and not audit(q)['canWrite'],'actual restore inspection-only')
  peer.reload();ready(peer);check(audit(peer)['raw']==held,'successor writer exact held raw');q.close();q=peer;click(q,'#resume','RESUME');view(q,'fixture');direct(q,'flip','FLIP');v=direct(q,'seat','UNSEAT')
  check(v['state']['owner']=='home' and same(v['scene']['slide'],v['scene']['home']) and v['state']['coupon']['couponId']=='R4-COLD-COUPON-01' and v['state']['activeInspection'] is None and v['state']['lastReceipt']==rec,'same coupon recovered and distinct retained result')
  check([(e['from'],e['to']) for e in v['events'] if e['from']!=e['to']]==[('home','index'),('index','home')],'two exact ownership transitions')
  nominal=v['raw'];dump('nominal-session.json',nominal)
  with q.expect_download() as d:q.locator('#receipt').click()
  d.value.save_as(out/'nominal-placement.json');check(json.loads((out/'nominal-placement.json').read_text())==rec,'actual exact receipt download')
  with q.expect_download() as d:q.locator('#session-export').click()
  d.value.save_as(out/'nominal-export.json');check((out/'nominal-export.json').read_text()==nominal,'exact journal export')
  click(q,'[data-case=ring-fail]','SELECT');click(q,'#seat','SEAT');click(q,'#flip','FLIP');v=click(q,'#inspect','INSPECT');check(v['state']['lastReceipt']['signedClearanceRoundedUm']==-50 and not v['state']['lastReceipt']['withinRing'],'ring failure −0.050 mm exact');shot(q,'07-ring-fail-plots.png','.plots');click(q,'#flip','FLIP');click(q,'#seat','UNSEAT')
  click(q,'[data-case=check-fail]','SELECT');click(q,'#seat','SEAT');click(q,'#flip','FLIP');v=click(q,'#inspect','INSPECT');check(v['state']['attempt']['heldOutUm']==60 and v['state']['lastReceipt'] is None and q.locator('#receipt').is_disabled(),'held-out check failure no receipt');shot(q,'08-withheld-fail-plots.png','.plots');click(q,'#flip','FLIP');click(q,'#seat','UNSEAT');dump('all-cases-session.json',audit(q)['raw'])
  put(q,nominal);q.wait_for_function('(r)=>r4CurrentAudit().raw===r',arg=nominal);check(audit(q)['raw']==nominal,'exact session restored at home')
  q.evaluate("()=>{window.fileText=File.prototype.text;File.prototype.text=function(){const f=this;return new Promise(res=>setTimeout(()=>res(window.fileText.call(f)),1800))}}")
  put(q,nominal);click(q,'#seat','SEAT');q.wait_for_timeout(2100);check(audit(q)['state']['owner']=='index' and 'Authority changed' in q.locator('#status').inner_text(),'actual stale async import fails closed');q.evaluate('()=>{File.prototype.text=window.fileText}');click(q,'#seat','UNSEAT')
  q.locator('#theme').click();q.wait_for_timeout(220);view(q,'overview');check(audit(q)['scene']['background']=='302c26' and audit(q)['scene']['floor']=='39352f','dark viewer matches site');shot(q,'09-dark-assembly.png','#viewport')
  q.set_viewport_size({'width':390,'height':844});q.wait_for_timeout(250);view(q,'fixture');check(q.evaluate('document.documentElement.scrollWidth===390'),'390px no overflow');check(all(z['bounds']['width']<=172 for z in audit(q)['scene']['labels'] if z['visible']),'390 label cap');shot(q,'10-narrow-fixture.png','#viewport');shot(q,'11-narrow-plots.png','.plots')
  q.close()
  fault=ctx.new_page();got(fault);ready(fault);fault.evaluate("(k)=>localStorage.setItem(k,'{corrupt')",key);fault.reload();fault.wait_for_function('r4CurrentAudit().corrupt && !r4CurrentAudit().canWrite');check(audit(fault)['raw']=='{corrupt','corrupt retains exact raw')
  with fault.expect_download() as d:fault.locator('#session-export').click()
  d.value.save_as(out/'corrupt-retained.txt');check((out/'corrupt-retained.txt').read_text()=='{corrupt','corrupt exact export');fault.locator('#repair').check();put(fault,nominal);fault.wait_for_function('(r)=>r4CurrentAudit().raw===r && r4CurrentAudit().canWrite',arg=nominal);check(not audit(fault)['corrupt'],'explicit repair only');ctx.close()
  bad=b.new_context(viewport={'width':390,'height':844});bad.route('**/04-10/index.html',lambda r:r.fulfill(status=200,body=b'tampered'));z=bad.new_page();observe(z);z.goto(url);z.wait_for_function("document.querySelector('#loading').textContent.includes('unavailable')");check(not audit(z)['canWrite'] and audit(z)['raw'] is None,'tampered source closed');bad.close()
  missing=b.new_context(viewport={'width':390,'height':844});missing.route('**/04-10/index.html',lambda r:r.fulfill(status=404,body='missing'));z=missing.new_page();observe(z);z.goto(url);z.wait_for_function("document.querySelector('#loading').textContent.includes('unavailable')");check(not audit(z)['canWrite'] and audit(z)['raw'] is None,'missing source closed');missing.close()
  quota=b.new_context(viewport={'width':1400,'height':1000},reduced_motion='reduce');z=quota.new_page();got(z);ready(z);click(z,'#seat','SEAT');click(z,'#flip','FLIP');before=audit(z)['raw'];z.evaluate("()=>{Storage.prototype.setItem=function(){throw Error('injected quota failure')}}");loss(z);z.wait_for_function('r4CurrentAudit().holdFailure');check(audit(z)['raw']==before and z.evaluate('(k)=>localStorage.getItem(k)',key)==before and audit(z)['state']['hold'] is None,'actual GL loss plus storage refusal preserves raw; no false hold');restore(z);check(not audit(z)['canWrite'] and 'hold failed' in z.locator('#storage').inner_text(),'explicit failed hold inspection only');shot(z,'12-failed-hold.png','#storage');quota.close()
  mobile=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1,reduced_motion='reduce',color_scheme='dark')
  m=mobile.new_page();got(m);ready(m);view(m,'fixture');direct(m,'seat','SEAT',True);m.locator('#flip').focus();m.keyboard.press('Enter');ready(m);check(audit(m)['state']['face']=='reverse','mobile keyboard reverse');view(m,'coupon');direct(m,'inspect','INSPECT',True);check(audit(m)['state']['lastReceipt']['signedClearanceRoundedUm']==100,'mobile actual nominal receipt');check(m.evaluate('document.documentElement.scrollWidth===390'),'touch 390 no overflow');shot(m,'13-touch-coupon.png','#viewport');shot(m,'14-touch-mobile-page.png','.work');dump('mobile-audit.json',json.dumps(audit(m),indent=2));mobile.close()
  check(all(u.startswith(base) or u.startswith('blob:') or u.startswith('data:') for u in network),'loopback only');check(not errors,'no uncaught errors');metrics={'checks':checks,'errors':errors,'warnings':warnings,'browser':b.version,'requests':len(network),'physicalQuest':False,'operationQualified':False,'staticEntryOnly':True};dump('metrics.json',json.dumps(metrics,indent=2)+'\n');print(json.dumps(metrics,indent=2));b.close()
finally:server.shutdown()
