import argparse,functools,http.server,threading,pathlib,json,math
from playwright.sync_api import sync_playwright
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('--public',required=True);p.add_argument('--out',required=True);p.add_argument('--chrome',required=True);args=p.parse_args()
root=pathlib.Path(args.public).resolve();out=pathlib.Path(args.out);out.mkdir(parents=True,exist_ok=True)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root)));threading.Thread(target=srv.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{srv.server_port}';url=base+'/equipment-prototypes/15-08/current/';key='bts.instrument.15-08.cold-study.v2';checks=[];errors=[];graphics=[];network=[]
def check(v,name):
 assert v,name
 checks.append(name);print('CHECK',name,flush=True)
def audit(page):return page.evaluate('iconeusAudit()')
def ready(page):page.wait_for_function('window.iconeusAudit?.().canWrite&&!iconeusAudit().flight',timeout=30000)
def observe(page):
 def record_error(e):
  err=f'{e}\n{getattr(e,"stack","")}';errors.append(err);print('PAGEERROR',page.url,err,flush=True)
 page.on('pageerror',record_error);page.on('request',lambda r:network.append(r.url));page.on('console',lambda m:graphics.append(m.text) if m.type in ('warning','error') and ('WebGL' in m.text or 'THREE' in m.text) else None)
def got(page):
 observe(page);page.goto(url);page.wait_for_function('window.iconeusAudit?.().source!==null&&iconeusAudit().frames>0',timeout=30000)
def view(page,name):
 page.locator('[data-view='+name+']').click();page.locator('#viewport').scroll_into_view_if_needed();page.wait_for_timeout(180)
def click(page,selector,event=None):
 ready(page);a=audit(page);page.locator(selector).click();ready(page);b=audit(page)
 if event:check(len(b['events'])==len(a['events'])+1 and b['events'][-1]['command']['type']==event,'action '+event+' '+selector)
 return b
def shot(page,name,loc=None):
 if loc:page.locator(loc).screenshot(path=str(out/name))
 else:page.screenshot(path=str(out/name),full_page=True)
 Image.open(out/name).verify()
def ray(page,name,touch=False):
 page.locator('#viewport').scroll_into_view_if_needed();page.wait_for_timeout(150)
 q=page.evaluate('iconeusProjection('+json.dumps(name)+')');check(q is not None,'original source ray visible '+name)
 if touch:page.touchscreen.tap(*q['xy'])
 else:page.mouse.click(*q['xy'])
 return q
def direct(page,name,event=None,touch=False):
 ready(page);a=audit(page);ray(page,name,touch);ready(page);r=audit(page)
 if not r['lastHit'] or r['lastHit']['action']!=name:print('RAY_FAILED',name,r['lastHit'],flush=True);shot(page,'failure-'+name+'.png','#viewport')
 check(r['lastHit'] and r['lastHit']['action']==name,'trusted original key '+name)
 if event:check(len(r['events'])==len(a['events'])+1 and r['events'][-1]['command']['type']==event,'source key '+name+' commits '+event)
 return r
def saved(name,raw):(out/name).write_text(raw,encoding='utf-8')
def put(page,raw):page.locator('#session-input').set_input_files({'name':'journal.json','mimeType':'application/json','buffer':raw.encode()})
def put_input(page,selector,data):page.locator(selector).set_input_files({'name':'input.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
def loss(page):page.evaluate("()=>{window.lossExt=document.querySelector('#model').getContext('webgl2').getExtension('WEBGL_lose_context');window.lossExt.loseContext()}")
def restoregl(page):page.evaluate('()=>{window.lossExt.restoreContext()}');page.wait_for_function('!iconeusAudit().contextLost',timeout=15000)
def near(a,b,t=1e-6):return abs(a-b)<t
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=args.chrome,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);version=browser.version
  ctx=browser.new_context(viewport={'width':1400,'height':1000},accept_downloads=True,color_scheme='light',device_scale_factor=1)
  page=ctx.new_page();got(page);ready(page);page.evaluate('document.fonts.ready');a=audit(page)
  check(a['source']=='3a72e75b61240c236d04ec715765858a5dd686773e924c59b18d9fa2049cdece' and len(a['nodes'])==120 and a['meshNodes']==108 and a['triangles']==25049,'exact original named source topology')
  check(page.evaluate("['BTSBodoni','BTSCentury','BTSLabel'].every(x=>document.fonts.check('16px '+x))"),'site font loading')
  check(a['raw'] is None and a['state']['tick']==0 and a['scene']['cart']==[0,0,-.6],'one original cart home initial no raw')
  shot(page,'01-overview.png','#viewport');poses={}
  for name in ['front','rear','side','quarter']:
   view(page,name);shot(page,'std-'+name+'.png','#viewport');poses[name]=audit(page)['scene']['camera']
  check(len({tuple(x['position']) for x in poses.values()})==4 and len({tuple(x['target']) for x in poses.values()})==1 and max(math.dist(x['position'],x['target']) for x in poses.values())-min(math.dist(x['position'],x['target']) for x in poses.values())<.0001,'matched exterior target and radius four views')
  (out/'camera-poses.json').write_text(json.dumps(poses,indent=2)+'\n')
  view(page,'front');bb=page.locator('#model').bounding_box();page.mouse.click(bb['x']+bb['width']*.5,bb['y']+bb['height']*.53);a=audit(page);check(a['lastHit'] and a['lastHit']['object'] is not None and a['lastHit']['action'] is None and a['raw'] is None,'closed cart actual passive mesh no writes')
  view(page,'caster');shot(page,'02-caster.png','#viewport')
  view(page,'console');shot(page,'03-console.png','#viewport')
  a=direct(page,'check','CHECK');q=a['state']['checked']['result'];check(q['status']=='overlap' and near(q['minimum']['total']['marginMm'],1100-math.hypot(810,974)) and near(q['minimum']['total']['yawDeg'],math.degrees(math.atan2(974,810))),'analytic continuous interior minimum despite clear endpoints')
  check(q['timeline'][0]['status']==q['timeline'][-1]['status']=='clear','both endpoint poses clear')
  a=click(page,'#ledger tr:nth-child(2)','SEEK');print('CRITICAL_ACTUAL',json.dumps({'tick':a['state']['tick'],'corners':a['scene']['corners'],'wallInnerX':a['scene']['wallInnerX']}),flush=True);(out/'critical-scene.json').write_text(json.dumps({'tick':a['state']['tick'],'corners':a['scene']['corners'],'wallInnerX':a['scene']['wallInnerX']},indent=2)+'\n');check(near(a['state']['tick'],q['minimum']['total']['tick']) and near(max(x[0] for x in a['scene']['corners'])*1000,633.398768549,.0001) and near(min(x[0] for x in a['scene']['corners'])*1000,-633.398768549,.0001),'critical ledger selection yields actual authored outline beyond both walls');view(page,'corridor');shot(page,'critical-interior-pose.png','#viewport');shot(page,'critical-interior-plan.png','#projection');view(page,'console');a=direct(page,'home','HOME')
  before=a['raw'];a=direct(page,'step','STEP');check(a['state']['tick']==15 and near(a['scene']['yaw'],15) and near(a['scene']['cart'][2],-.4),'actual source key moves same cart 15 degrees and 200mm')
  check(all(x['roll']>0 for x in a['scene']['casters']) and len({round(x['roll'],5) for x in a['scene']['casters']})==4,'source four wheels roll differing deterministic witness lengths')
  cart=a['scene']['cart'];fixture=a['scene']['fixture'];wheels=[x['roll'] for x in a['scene']['casters']];saved('displaced-session.json',a['raw'])
  view(page,'corridor');shot(page,'04-corridor-pose.png','#viewport')
  view(page,'console');a=direct(page,'home','HOME');check(a['scene']['cart']==[0,0,-.6] and all(near(x['roll'],0) for x in a['scene']['casters']),'home deterministic reset of same index and caster witness')
  a=direct(page,'step','STEP');check(a['scene']['cart']==cart and [x['roll'] for x in a['scene']['casters']]==wheels and a['scene']['fixture']==fixture,'seek history independent cart and stationary console')
  a=direct(page,'turn','TURN');check(a['state']['tick']==90 and near(a['scene']['yaw'],90) and near(a['scene']['cart'][2],.6),'turn endpoint actual same cart')
  check(a['scene']['wallInnerX']==[-.55,.55],'actual source inner-wall planes remain nominal')
  view(page,'corridor');shot(page,'05-turn-end.png','#viewport')
  view(page,'console');a=direct(page,'leave');check(a['state']['tick']==90 and a['events'][-1]['command']['type']=='TURN' and 'no immersive' in page.locator('#status').inner_text(),'historical leave passive no journal write')
  with page.expect_download() as d:ray(page,'export')
  d.value.save_as(out/'route-receipt.json');rr=json.loads((out/'route-receipt.json').read_text());check(rr['minimum']==q['minimum'] and rr['source']==a['state']['route'] and all(rr[k] is False for k in ['physical','measured','calibrated','operationQualified','collisionValidated','materialRevisionChanged']),'actual source Export exact analytic result and limits')
  before=a['raw'];page.locator('#route-choice').select_option('unknown');check(page.locator('#load').is_disabled(),'off-home route input disabled')
  a=direct(page,'load');check(a['raw']==before and 'Return' in page.locator('#status').inner_text(),'off-home physical load refused unchanged')
  peer=ctx.new_page();got(peer);check(not audit(peer)['writer'] and audit(peer)['raw']==before,'same-origin second tab inspection only')
  loss(peer);peer.wait_for_function('iconeusAudit().contextLost');check('no journal write' in peer.locator('#status').inner_text() and audit(page)['raw']==before,'passive observer graphics loss no journal write');restoregl(peer);check(not audit(peer)['canWrite'],'restored observer inspection only')
  loss(page);page.wait_for_function('iconeusAudit().contextLost&&!iconeusAudit().canWrite&&iconeusAudit().state.hold');held=audit(page)['raw'];saved('held-session.json',held);check(held!=before and audit(page)['events'][-1]['command']=={'type':'HOLD'},'actual writer graphics loss durable hold')
  restoregl(page);check(not audit(page)['canWrite'] and audit(page)['raw']==held,'restored graphics inspection-only exact bytes')
  peer.reload();ready(peer);check(audit(peer)['raw']==held,'separate successor writer exact held raw');page.close();page=peer
  click(page,'#resume','RESUME');view(page,'console');a=direct(page,'home','HOME');check(a['scene']['cart']==[0,0,-.6] and not a['state']['hold'],'source key same cart returned to start')
  a=click(page,'#pd-analyze','ANALYZE');a=click(page,'#pd-next','PD_NEXT');a=click(page,'#pd-next','PD_NEXT');v=a['state']['analysis']['result'];fr=v['frames'][2]
  check(fr['eventOffsetMs']==0 and fr['mapPercent']==[10,10,0,0,None,None,-5,10] and fr['roiA']['meanPercent']==10 and fr['roiB']['meanPercent']==0,'register witness +10 percent / zero control with explicit undefined pixels')
  check(all(v[k] is False for k in ['physical','measured','calibrated','acquisitionCreated','neuralActivityMeasured','biologicalInferenceValidated','materialRevisionChanged','operationQualified']),'offline authored arithmetic no physical flags')
  shot(page,'06-route-map.png','#projection');shot(page,'07-doppler-map.png','#doppler-map');shot(page,'08-doppler-trace.png','#doppler-graph')
  with page.expect_download() as d:page.locator('#pd-export').click()
  d.value.save_as(out/'doppler-receipt.json');pr=json.loads((out/'doppler-receipt.json').read_text());check(pr['frames']==v['frames'] and pr['source']==a['state']['stack'] and pr['baselineMean']==[100,100,100,100,0,None,80,90],'actual exported detached exact parent frames and baseline')
  complete=a['raw'];saved('complete-session.json',complete)
  with page.expect_download() as d:page.locator('#export-session').click()
  d.value.save_as(out/'complete-export.json');check((out/'complete-export.json').read_text()==complete,'canonical export byte identical')
  page.reload();ready(page);check(audit(page)['raw']==complete,'reload exact complete raw')
  page.locator('#route-choice').select_option('unknown');view(page,'console');a=direct(page,'load','LOAD');check(a['scene']['wallInnerX']==[None,None] and a['state']['checked'] is None,'unknown route hides only authored walls and invalidates checked result')
  a=direct(page,'check','CHECK');check(a['state']['checked']['result']['status']=='unresolved' and all(x is None for x in a['state']['checked']['result']['minimum'].values()),'unknown width has null continuous minima');view(page,'corridor');shot(page,'09-unknown-walls.png','#viewport')
  page.locator('#route-choice').select_option('grazing');view(page,'console');direct(page,'load','LOAD');a=direct(page,'check','CHECK');check(a['state']['checked']['result']['status']=='grazing' and a['state']['checked']['result']['minimum']['total']['marginMm']==0,'grazing analytic zero tolerance')
  a=direct(page,'reset','LOAD');check(a['state']['route']['routeId']=='CART-15-08-01' and a['scene']['wallInnerX']==[-.55,.55],'source Reset nominal walls without body duplication')
  authored=json.loads(json.dumps(a['state']['route']));authored['routeId']='IMPORTED-ROUTE';authored['footprint']={'widthMm':1000,'lengthMm':700};authored['lateralOffsetMm']=100;put_input(page,'#route-input',authored);page.wait_for_function('iconeusAudit().state.route.routeId==="IMPORTED-ROUTE"');a=audit(page);check(a['state']['route']['footprint']==authored['footprint'] and near(a['scene']['cart'][0],.1),'typed route actual source and lateral pose')
  a=click(page,'#check','CHECK');check(a['state']['checked']['result']['source']==authored,'receipt exact imported authored geometry')
  conflict=json.loads(json.dumps(authored));conflict['footprint']['widthMm']=1100;prior=a['raw'];put_input(page,'#route-input',conflict);page.wait_for_function("document.querySelector('#status').innerText.includes('Conflicting')");check(audit(page)['raw']==prior,'same identity conflicting source refused unchanged')
  bad_route=json.loads(json.dumps(authored));bad_route['corridorWidthMm']=0;put_input(page,'#route-input',bad_route);page.wait_for_function("document.querySelector('#status').innerText.includes('Wall width')");check(audit(page)['raw']==prior,'invalid unknown substitution zero refused')
  stack=json.loads(json.dumps(a['state']['stack']));stack['id']='IMPORTED-STACK';stack['frames'][2]['power'][1]=None;put_input(page,'#pd-input',stack);page.wait_for_function('iconeusAudit().state.stack.id==="IMPORTED-STACK"');a=click(page,'#pd-analyze','ANALYZE');check(a['state']['analysis']['result']['frames'][2]['roiA']=={'meanPercent':10,'supported':1,'total':2},'typed stack and support count for missing ROI pixel')
  bad_stack=json.loads(json.dumps(stack));bad_stack['roiA']=[2];prior=a['raw'];put_input(page,'#pd-input',bad_stack);page.wait_for_function("document.querySelector('#status').innerText.includes('overlap')");check(audit(page)['raw']==prior,'overlapping ROI mask refused unchanged')
  alternate=audit(page)['raw'];saved('alternate-session.json',alternate);put(page,complete);page.wait_for_function('iconeusAudit().state.route.routeId==="CART-15-08-01"');check(audit(page)['raw']==complete,'restore exact prior canonical raw')
  page.evaluate("()=>{window.oldBlob=Blob.prototype.text;window.pendingBlob=false;Blob.prototype.text=async function(){const x=await window.oldBlob.call(this);await new Promise(r=>{window.resolveBlob=r;window.pendingBlob=true});return x;};}")
  put(page,alternate);page.wait_for_function('window.pendingBlob===true');click(page,'#reset','LOAD');page.evaluate('()=>{window.resolveBlob();Blob.prototype.text=window.oldBlob}');page.wait_for_function("document.querySelector('#status').innerText.includes('Authority changed')");check(audit(page)['raw']!=alternate,'actual stale async journal import refused')
  ctx.close()
  fault=browser.new_context(viewport={'width':1400,'height':1000},color_scheme='light');bad=fault.new_page();bad.add_init_script("localStorage.setItem("+json.dumps(key)+",'broken-journal')");got(bad);bad.wait_for_function('iconeusAudit().writer');check(audit(bad)['corrupt'] and not audit(bad)['canWrite'] and audit(bad)['raw']=='broken-journal','corrupt raw retained and read only')
  bad.locator('#repair').check();put(bad,complete);bad.wait_for_function('iconeusAudit().canWrite');check(audit(bad)['raw']==complete,'explicit repair exact canonical bytes')
  click(bad,'#step','STEP');before=audit(bad)['raw'];bad.evaluate("()=>{const p=Storage.prototype;window.savedSet=p.setItem;p.setItem=function(){throw Error('injected storage quota')};}")
  loss(bad);bad.wait_for_function('iconeusAudit().contextLost');check(audit(bad)['holdFailure'] and audit(bad)['raw']==before and not audit(bad)['state']['hold'] and not audit(bad)['canWrite'],'true GL loss plus storage quota prior bytes retained no false hold')
  restoregl(bad);check('no durable hold' in bad.locator('#status').inner_text() and not audit(bad)['canWrite'],'failed hold restore explicitly inspection-only');shot(bad,'10-failed-hold.png','.card:has(#status)');fault.close()
  for mode in ['missing','tamper']:
   cc=browser.new_context();q=cc.new_page();observe(q)
   def intercept(h):
    if mode=='missing':h.fulfill(status=404,body='missing')
    else:h.fulfill(status=200,content_type='text/html',body='tampered source')
   q.route('**/equipment-prototypes/15-08/index.html',intercept);q.goto(url);q.wait_for_function("document.querySelector('#loading').innerText.includes('unavailable')");check(not audit(q)['canWrite'] and audit(q)['raw'] is None and q.locator('#check').is_disabled(),'donor '+mode+' fail closed');cc.close()
  mobile=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1,color_scheme='dark',reduced_motion='reduce');m=mobile.new_page();got(m);ready(m);m.evaluate('document.fonts.ready');check(m.evaluate('document.documentElement.scrollWidth===innerWidth'),'narrow no horizontal overflow')
  view(m,'console');shot(m,'11-narrow-dark-console.png','#viewport');direct(m,'step','STEP',True)
  m.locator('#home').focus();m.keyboard.press('Enter');ready(m);check(audit(m)['state']['tick']==0,'actual mobile keyboard home')
  click(m,'#pd-analyze','ANALYZE');click(m,'#pd-next','PD_NEXT');a=click(m,'#pd-next','PD_NEXT');check(a['state']['analysis']['result']['frames'][2]['roiA']['meanPercent']==10 and a['plotStats']['pd']['fontCssPx']==13,'narrow actual ROI result and 13px chart labels');shot(m,'12-narrow-dark-map.png','#doppler-map');shot(m,'13-narrow-dark-graph.png','#doppler-graph');shot(m,'14-narrow-dark-full.png')
  view(m,'quarter');shot(m,'narrow-dark-quarter.png','#viewport');m.locator('[data-theme-choice=light]').click();view(m,'overview');check(audit(m)['scene']['background']=='d7cebf' and audit(m)['scene']['floor']=='c8bfae','explicit mobile light scene switch');shot(m,'15-narrow-light-view.png','#viewport');mobile.close();browser.close()
  print('DIAGNOSTICS',json.dumps({'errors':errors,'graphics':graphics,'networkCount':len(network)}),flush=True)
  check(errors==[],'no uncaught page errors');check(graphics==[],'no graphics warnings/errors');check(all(u.startswith(base+'/') for u in network),'loopback-only requests')
  (out/'metrics.json').write_text(json.dumps({'browser':version,'checks':checks,'errors':errors,'graphics':graphics,'networkCount':len(network)},indent=2)+'\n')
finally:srv.shutdown()
