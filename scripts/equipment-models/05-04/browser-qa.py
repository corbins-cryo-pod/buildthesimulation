"""05-04 actual standalone browser rehearsal. No physical or installed Palace/XR claim."""
import argparse,hashlib,json,pathlib,threading,traceback
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from urllib.request import urlopen
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,TimeoutError as PlaywrightTimeout
from PIL import Image
P=argparse.ArgumentParser();P.add_argument('--public',type=pathlib.Path,required=True);P.add_argument('--out',type=pathlib.Path,required=True);P.add_argument('--chrome',required=True);P.add_argument('--headful',action='store_true');P.add_argument('--production',action='store_true');P.add_argument('--runtime22',type=pathlib.Path,required=True);P.add_argument('--runtime24',type=pathlib.Path,required=True);args=P.parse_args();args.out.mkdir(parents=True,exist_ok=True)
KEY='bts.instrument.05-04.ellipsometry.v1';ENTRY='/equipment-prototypes/05-04/current/index.html?evidence=1'
SOURCES={'donor':('/equipment/05-04/alpha-se.glb',322616,'fed44bde8f8d5ed55192577c255ffb9737b2c57bb9b20716f1b87f79e02061d5'),'solver':('/equipment/05-04/solver.mjs',9332,'88121cd011457433878e846685e13a423a75243b85db7cc9ea80ef6c7983bf52'),'reference':('/equipment/05-04/independent-spectrum.json',11448,'aaa31162f306223e159908f8d42597e5e69eceb0ba53ad478ad88302cf959b07'),'portable-receipts':('/equipment-prototypes/05-04/current/portable-fit-receipts.json',173915,'bb7e20f7f208c228592f9e4fa2b6e8bbe7beb44b97ffbfe83f21976701b1c751')}
CURRENT='/equipment-prototypes/05-04/current/'
ENTRY_HASH={'raw': 'a2c438d45eeb425181d41d762da9a3ea77459b364a506bc717393de77648951a', 'published': '312953be93b685d6630f67e9000479147495b4fedba23db5bee1b9169ef9154c'}
VENDOR_HASH={'raw':'d835eab0b3bca3fdfd51e2ce7d06911f4a089b08db73cc3cd70fe5e3005a623f','published':'5808864a9b3b341b971e12018c2df30ffeb3ade38e78c3f34e9e6ee31a8eaa79'}
PROGRAM={'app.mjs': '725b0afe53fd30a06eb250d7c4cedf2e336d22ce5c36c3e7d85dea5b1392af1b', 'charts.mjs': '2141b9935ba3b1104c931597a7dc6d92421de0a8b281026a62ecbfa55348ed2e', 'controller.mjs': 'b1d241443d3ad8ea05e95507897659dc56d492fba7d79d2b4fb1744541e3e1f4', 'identity.mjs': '45f2e2b8be54de777af900e691020b900d54f51a528ff852b1af0a73064eecb1', 'rig.mjs': '1b704daad6b8b5415228c11aa67bfa1d29150a3698bf59b2f4115f5dba306769', 'state.mjs': 'a36a1e8010768b3776aaef0242fe01602884cd2ee4b46069ecaad5bde402b635', 'station.css': '8b8ec8ed79b4a07e8a9d85093d3b5d6d1004b9959d35f4d77e3d657e42b1d1d2'}
METRIC=['metric-'+x+'.png' for x in ['front','rear','left','right','overall']]
MACRO={'macro-parked-'+k+'.png':v for k,v in [('source',.36),('detector',.36),('power',.20),('vacuum',.20),('tray',.32),('chuck',.29)]}
NARROW=['narrow-light.png','narrow-dark.png','narrow-model-light.png','narrow-model-dark.png']
REQUIRED=METRIC+list(MACRO)+['loaded-chuck-light.png','loaded-report-dark.png','report-detail-dark.png','straight-through-inspection.png']+NARROW
FLAGS=['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,fmt,*a):
  with (args.out/'http.log').open('a') as f:f.write(fmt%a+'\n')
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(args.public.resolve())));threading.Thread(target=server.serve_forever,daemon=True).start();origin='http://127.0.0.1:'+str(server.server_port)
result={'scope':'actual standalone standard production dist, not deployed' if args.production else 'actual standalone raw public source, not production or deployed','checks':[],'requests':[],'requestFailures':[],'externalRequests':[],'errors':[],'warnings':[],'screens':[],'captureFailures':[],'rawRecords':[],'waitingStage':'launch','physicalHeadset':False,'nativePalace':False,'measuredHardware':False,'headfulRequested':args.headful,'startupDiagnostics':'passive request/DOM/console; existing actual WebGL queried only after readiness','requestedBrowserArguments':FLAGS}
def sha(b):return hashlib.sha256(b).hexdigest()
def save(): (args.out/'result.json').write_text(json.dumps(result,indent=2)+'\n')
def ck(name,v):
 result['checks'].append({'name':name,'pass':bool(v)});save();print(('PASS ' if v else 'FAIL ')+name,flush=True);assert v,name
def stage(name):result['waitingStage']=name;save();print('START '+name,flush=True)
def raw(p):return p.evaluate('(k)=>localStorage.getItem(k)',KEY)
def snap(p):return json.loads(raw(p))['snapshot']
def diag(p):return p.evaluate('window.__alphaInspection?.()')
def writer(p):return bool((diag(p) or {}).get('authority',{}).get('writer'))
response_objects={}
def monitor(p):
 def track(r):
  result['requests'].append({'status':r.status,'url':r.url})
  if r.url.startswith(origin+'/'):response_objects.setdefault((p,r.url),[]).append(r)
 p.on('response',track);p.on('request',lambda r:result['externalRequests'].append(r.url) if r.url.startswith(('http://','https://')) and not r.url.startswith(origin+'/') else None)
 p.on('requestfailed',lambda r:result['requestFailures'].append({'url':r.url,'failure':r.failure}))
 p.on('pageerror',lambda e:result['errors'].append(str(e)));p.on('console',lambda e:result['warnings'].append({'type':e.type,'text':e.text}) if e.type in ('error','warning') else None)
def ready(p,own=True):
 p.goto(origin+ENTRY,wait_until='domcontentloaded',timeout=60000);p.wait_for_function('()=>window.__alphaInspection?.().ready',timeout=45000)
 if own:p.wait_for_function('()=>window.__alphaInspection?.().authority.writer',timeout=45000)
def click(p,q):p.locator(q).click(timeout=15000)
def action(p,q,accepted=True):
 old=raw(p);click(p,q);ck('trusted accessible '+q,(raw(p)!=old)==accepted)
def ray(p,kind,views,expected,accepted=True):
 stage('actual ray '+kind);attempts=[]
 for v in views:
  click(p,'[data-view="'+v+'"]');p.locator('#model').scroll_into_view_if_needed();d=diag(p);t=d['targets'].get(kind);attempts.append({'view':v,'targets':list(d['targets'])})
  if t:
   old=raw(p);p.mouse.click(t['x'],t['y']);d=diag(p);r=d['lastRay'];result.setdefault('actualRayHits',[]).append({'view':v,'target':t,'hit':r});save()
   ck('trusted visible '+kind+' → '+expected,r and r['kind']==kind and r['action']['type']==expected and r['accepted']==accepted and (raw(p)!=old)==accepted);return
 result.setdefault('unavailableTargets',[]).append({'kind':kind,'attempts':attempts});save();ck('actual visible target '+kind,False)
def retain(p,name):
 r=raw(p);assert r is not None;f=args.out/(name+'.json');f.write_text(r)
 result['rawRecords'].append({'file':f.name,'sha256':sha(r.encode()),'revision':json.loads(r)['snapshot']['revision'] if r.startswith('{') else None});save();return r
def export(p,selector,name):
 with p.expect_download(timeout=15000) as d:click(p,selector)
 f=args.out/name;d.value.save_as(f);return f.read_bytes()
def shot(p,name,scroll_selector=None):
 try:
  p.evaluate('document.fonts.ready')
  if scroll_selector:p.locator(scroll_selector).scroll_into_view_if_needed()
  else:p.evaluate('window.scrollTo(0,0)')
  p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
  p.screenshot(path=str(args.out/name),timeout=20000,animations='disabled')
  im=Image.open(args.out/name);d=diag(p)
  layout=p.evaluate('''()=>{const b=document.querySelector('#model').getBoundingClientRect(),m=document.querySelector('#metric-bar i').getBoundingClientRect();return {viewport:{width:innerWidth,height:innerHeight},dpr:devicePixelRatio,canvas:{x:b.x,y:b.y,width:b.width,height:b.height},metricCSSWidth:m.width,scroll:{x:scrollX,y:scrollY},focus:document.body.dataset.modelFocus==="true"}}''')
  result['screens'].append({'file':name,'width':im.width,'height':im.height,'format':im.format,'sha256':sha((args.out/name).read_bytes()),'camera':d.get('camera'),'canvas':d.get('canvas'),'poseVisible':d.get('poseVisible'),'theme':d.get('theme'),'scroll':layout['scroll'],'layout':layout,'actualFullViewportPNG':True,'scrollSelector':scroll_selector});im.verify();save()
 except Exception as e:result['captureFailures'].append({'name':name,'error':str(e)});save();print('VISUAL CAPTURE FAILED '+name,flush=True)
def verify_screens():
 names=[x['file'] for x in result['screens']];result['requiredScreens']=REQUIRED;save()
 ck('all 19 named actual viewport PNGs exactly once and no capture failure',len(names)==len(REQUIRED) and set(names)==set(REQUIRED) and len(set(names))==len(names) and not result['captureFailures'])
 rows={x['file']:x for x in result['screens']}
 for name in REQUIRED:
  row=rows[name];data=(args.out/name).read_bytes();layout=row['layout'];w,h=(390,844) if name in NARROW else (1600,1200)
  with Image.open(args.out/name) as im:im.verify()
  ck('actual unrescaled viewport PNG bytes dimensions and visible pose '+name,row['format']=='PNG' and row['width']==w and row['height']==h and row['sha256']==sha(data) and row['actualFullViewportPNG'] and layout['dpr']==1 and row['poseVisible'] and row['canvas']['visible'])
 for name,width in [(n,.76) for n in METRIC]+list(MACRO.items()):
  row=rows[name];l=row['layout'];b=l['canvas'];camera=row['camera'];cn=row['canvas'];mm=.1 if width>.4 else .025
  ck('actual fixed-scale integral focus model and scale bar '+name,l['focus'] and camera['orthographic'] and camera['zoom']==1 and abs(camera['horizontalWidthM']-width)<1e-9 and b['x']>=0 and b['y']>=0 and b['x']+b['width']<=1600 and b['y']+b['height']<=1200 and abs(cn['width']-b['width'])<=1 and abs(cn['height']-b['height'])<=1 and abs(l['metricCSSWidth']-(mm/width)*cn['clientWidth'])<=1)
 common=[rows[n] for n in METRIC]
 ck('all common cardinal/three-quarter captures use same camera target and actual canvas pixels',all(x['camera']['target']==common[0]['camera']['target'] and x['canvas']['width']==common[0]['canvas']['width'] and x['canvas']['height']==common[0]['canvas']['height'] for x in common))
 for name,axis,sign in [('metric-front.png',2,1),('metric-rear.png',2,-1),('metric-left.png',0,-1),('metric-right.png',0,1)]:
  c=rows[name]['camera'];d=[x-y for x,y in zip(c['position'],c['target'])]
  ck('actual exact cardinal camera direction '+name,abs(d[axis]-sign*1.3)<1e-6 and all(abs(d[i])<1e-6 for i in range(3) if i!=axis))
 ck('actual three-quarter direction',all(a>b for a,b in zip(rows['metric-overall.png']['camera']['position'],rows['metric-overall.png']['camera']['target'])))
 ck('actual original optical view themes and supplemental narrow model viewport',rows['loaded-chuck-light.png']['theme']=='light' and rows['loaded-report-dark.png']['theme']=='dark' and rows['report-detail-dark.png']['theme']=='dark' and rows['narrow-light.png']['theme']=='light' and rows['narrow-dark.png']['theme']=='dark' and rows['narrow-model-light.png']['theme']=='light' and rows['narrow-model-dark.png']['theme']=='dark')
def lose(p):
 p.evaluate('''()=>{const ex=document.querySelector('#model').getContext('webgl2').getExtension('WEBGL_lose_context');if(!ex)throw Error('Actual loss extension unavailable');window.__qaLostExtension=ex;ex.loseContext()}''')
def restore(p):p.evaluate('()=>window.__qaLostExtension.restoreContext()')
def free(p):p.wait_for_function('async k=>!(await navigator.locks.query()).held.some(x=>x.name===k)',arg=KEY,timeout=20000)
def exact_response(p,path,name,expected=None):
 found=response_objects.get((p,origin+path),[]);ck('one actual response '+name,len(found)==1 and found[0].status==200)
 body=found[0].body();(args.out/(name+'.browser.bin')).write_bytes(body)
 with urlopen(origin+path,timeout=20) as response:status=response.status;independent=response.read()
 (args.out/(name+'.independent.bin')).write_bytes(independent)
 disk=(args.public/urlsplit(path).path.lstrip('/')).read_bytes();result.setdefault('responseIdentity',{})[name]={'url':origin+path,'actualBytes':len(body),'actualSHA256':sha(body),'independentStatus':status,'independentSHA256':sha(independent),'diskSHA256':sha(disk)};save()
 ck('actual browser and distinct refetch exact served source '+name,status==200 and body==independent==disk and (expected is None or sha(body)==expected))
def exact_orbit_response(p):
 # One specifically observed Playwright/CDP text-body representation strips the
 # leading UTF-8 BOM. Never normalize any other URL or accept a changed program.
 path='/vendor/three/OrbitControls.js';name='vendor-orbit';url=origin+path
 raw_pin='6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48'
 decoded_pin='a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991'
 bom=b'\xef\xbb\xbf'
 found=response_objects.get((p,url),[]);ck('one actual response vendor-orbit',len(found)==1 and found[0].status==200 and found[0].url==url)
 response=found[0];body=response.body();(args.out/'vendor-orbit.browser.bin').write_bytes(body)
 with urlopen(url,timeout=20) as independent_response:
  status=independent_response.status;independent_url=independent_response.geturl();independent=independent_response.read()
 (args.out/'vendor-orbit.independent.bin').write_bytes(independent)
 disk=(args.public/path.lstrip('/')).read_bytes()
 row={'url':url,'actualBytes':len(body),'actualSHA256':sha(body),'actualStatus':response.status,'actualHeaders':response.all_headers(),'independentStatus':status,'independentURL':independent_url,'independentBytes':len(independent),'independentSHA256':sha(independent),'diskBytes':len(disk),'diskSHA256':sha(disk),'representation':'Pin the previously observed exact Playwright text response without its single leading UTF-8 BOM; compare separately with browser Fetch arrayBuffer bytes.'}
 result.setdefault('responseIdentity',{})[name]=row;save()
 ck('actual OrbitControls raw disk and independent HTTP exact original BOM bytes',status==200 and independent_url==url and disk==independent and len(disk)==38797 and sha(disk)==raw_pin and disk.startswith(bom) and disk.count(bom)==1)
 ck('actual OrbitControls Playwright response exact BOM-free representation and literal reversal',len(body)==38794 and sha(body)==decoded_pin and not body.startswith(bom) and body==disk[3:] and bom+body==disk==independent)
 # This extra real browser fetch has the same exact URL, no route interception,
 # and independent byte-mode evidence; the original Response.body stays retained.
 fetched=p.evaluate('''async url=>{const r=await fetch(url,{cache:'no-store',credentials:'same-origin'});return {url:r.url,status:r.status,redirected:r.redirected,type:r.type,contentType:r.headers.get('content-type'),bytes:Array.from(new Uint8Array(await r.arrayBuffer()))}}''',url)
 wire=bytes(fetched.pop('bytes'));(args.out/'vendor-orbit.page-arraybuffer.bin').write_bytes(wire)
 observed=response_objects.get((p,url),[])
 row['pageArrayBuffer']={**fetched,'bytes':len(wire),'sha256':sha(wire),'observedSameURLResponses':len(observed),'secondResponseStatus':observed[1].status if len(observed)==2 else None}
 row['literalBOMReversal']=bom+body==wire==disk==independent;save()
 ck('actual same-URL browser Fetch arrayBuffer exact full original BOM bytes, separate from Playwright body',fetched['url']==url and fetched['status']==200 and not fetched['redirected'] and fetched['type']=='basic' and len(observed)==2 and observed[1].status==200 and observed[1].url==url and len(wire)==38797 and sha(wire)==raw_pin and wire==disk==independent and row['literalBOMReversal'])
def unknown_ui(p):
 d=diag(p);v=d['authority'];s=v['session']
 return d['rig'] is None and not d['poseVisible'] and not d['canvas']['visible'] and p.locator('#model').is_hidden() and p.locator('#metric-bar').is_hidden() and p.locator('#view-tag').is_hidden() and s['unknown'] and not s['rawKnown'] and s['raw'] is None and s['record'] is None and s['snapshot'] is None and v['conflict'] is None and not v['writer'] and not v['lease'] and not v['canReplace'] and all(p.locator(sel).is_disabled() for sel in ['#export-raw','#export-capture','#export-spectrum','#export-report','#export-csv','#repair-confirm','#replace-confirm','#reacquire']) and 'unavailable' in p.locator('#sample-info').text_content().lower() and p.locator('#hover').is_hidden() and p.locator('#labels').locator('span').count()==0
def watch_storage(p):
 p.evaluate('''k=>{window.__qaStorageEvents=[];window.__qaOwnStationWrites=0;window.addEventListener('storage',e=>window.__qaStorageEvents.push({trusted:e.isTrusted,area:e.storageArea===localStorage?'local':e.storageArea===sessionStorage?'session':'other',key:e.key,newValue:e.newValue}));const set=Storage.prototype.setItem;Storage.prototype.setItem=function(x,v){if(x===k&&this===localStorage)window.__qaOwnStationWrites++;return set.call(this,x,v)}}''',KEY)
def event_log(p,name):
 log=p.evaluate('()=>({events:window.__qaStorageEvents,ownWrites:window.__qaOwnStationWrites})');(args.out/(name+'.json')).write_text(json.dumps(log,indent=2)+'\n');return log
def context(b,**kw):
 return b.new_context(viewport={'width':1600,'height':1200},device_scale_factor=1,accept_downloads=True,reduced_motion='reduce',color_scheme='light',**kw)
def index_accessible(p,angle):
 for side in ('source','detector'):
  action(p,'[data-pull="'+side+'"]');action(p,'[data-index="'+side+':'+str(angle)+'"]');action(p,'[data-release="'+side+'"]')
def fill(p):
 return p.evaluate('''()=>{const k='__alphaQAFill';let lo=0,hi=16*1024*1024,denials=0;while(lo<hi){let n=Math.ceil((lo+hi)/2);try{localStorage.setItem(k,'x'.repeat(n));lo=n}catch(e){if(e.name!=='QuotaExceededError')throw e;denials++;hi=n-1}}localStorage.setItem(k,'x'.repeat(lo));let verified=false;try{localStorage.setItem(k,'x'.repeat(lo+1))}catch(e){if(e.name!=='QuotaExceededError')throw e;verified=true}return {codeUnits:lo,denials,verified,actual:localStorage.getItem(k).length}}''')
try:
 with sync_playwright() as pw:
  stage('actual browser launch')
  b=pw.chromium.launch(executable_path=args.chrome,headless=not args.headful,args=FLAGS);result['browser']=b.version
  cdp=b.new_browser_cdp_session()
  try:result['observedArguments']=cdp.send('Browser.getBrowserCommandLine')['arguments'];ck('actual requested flags observed',all(f in result['observedArguments'] for f in FLAGS))
  finally:cdp.detach()
  stage('actual three immutable original source negative gates and authored portable receipt table')
  for name,(path,size,digest) in SOURCES.items():
   data=(args.public/path.lstrip('/')).read_bytes();ck('exact served pre-gate '+name,len(data)==size and sha(data)==digest)
   bad=bytearray(data);bad[-5]^=1;bad=bytes(bad)
   cc=context(b);p=cc.new_page();monitor(p);p.route(origin+path,lambda route:route.fulfill(status=200,body=bad))
   p.goto(origin+ENTRY,wait_until='domcontentloaded',timeout=60000)
   p.wait_for_function('()=>window.__alphaInspection?.().sourceFault?.includes("integrity mismatch")',timeout=45000)
   rr=response_objects.get((p,origin+path),[]);ck('actual intercepted same length '+name,len(rr)==1 and rr[0].status==200 and rr[0].body()==bad)
   (args.out/('negative-'+name+'.bin')).write_bytes(rr[0].body())
   d=diag(p);ck('actual altered '+name+' no rig, writer, raw write or lease',d['rig'] is None and d['authority'] is None and raw(p) is None and not p.evaluate('async k=>(await navigator.locks.query()).held.some(x=>x.name===k)',KEY));cc.close()
  stage('actual source and exclusive owner')
  c=context(b);p=c.new_page();monitor(p);ready(p)
  cdp=b.new_browser_cdp_session()
  try:result['actualBrowserGPU']=cdp.send('SystemInfo.getInfo').get('gpu',{})
  finally:cdp.detach()
  result['actualWebGL']=p.evaluate('''()=>{const g=document.querySelector('#model').getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info');return {version:g.getParameter(g.VERSION),renderer:g.getParameter(g.RENDERER),actualRenderer:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):null,lost:g.isContextLost()}}''')
  ck('actual WebGL2 and observed SwiftShader',result['actualWebGL']['version'].startswith('WebGL 2.0') and not result['actualWebGL']['lost'] and 'swiftshader' in ((result['actualWebGL'].get('actualRenderer') or '')+' '+str((result['actualBrowserGPU'].get('auxAttributes') or {}).get('glRenderer',''))).lower())
  for name,(path,size,digest) in SOURCES.items():exact_response(p,path,name,digest)
  kind='published' if args.production else 'raw'
  exact_response(p,ENTRY,'entry',ENTRY_HASH[kind])
  for file,digest in PROGRAM.items():
   query='?viewer-theme=1' if file=='app.mjs' and args.production else ''
   exact_response(p,CURRENT+file+query,'current-'+file,digest)
  exact_response(p,'/vendor/three/three.module.js','vendor-module',VENDOR_HASH[kind])
  exact_response(p,'/vendor/three/three.core.js','vendor-core','283be43b2229e15f46dac84cd19354ede5f06cac7ffb185e765cfcfb2c1eec90')
  exact_orbit_response(p)
  d=diag(p);ck('actual 1:1 donor source, 11/36/6662 and decoded embedded textures',d['rig']['rootScale']==[1,1,1] and d['rig']['sourceTopology']=={'nodes':11,'draws':36,'triangles':6662,'materials':11,'embeddedTexturesDecoded':True} and raw(p) is None)
  ck('actual portable receipt authority exact before operation',d['receiptIdentity']['sha256']==SOURCES['portable-receipts'][2] and d['authority']['session']['record']['schema']=='bts.instrument.05-04.ellipsometry-session.v2' and d['authority']['session']['record']['receiptTableSHA256']==SOURCES['portable-receipts'][2])
  ck('actual light viewport',d['actualBackdrop']=='e8dfce')
  click(p,'#focus-view')
  for pose in ['front','rear','left','right','overall']:
   click(p,'[data-view="'+pose+'"]');ck('actual common metric orthographic '+pose,diag(p)['camera']['orthographic'] and abs(diag(p)['camera']['horizontalWidthM']-.76)<1e-9);shot(p,'metric-'+pose+'.png')
  for pose in ['source','detector','power','vacuum','tray','chuck']:
   click(p,'[data-view="'+pose+'"]');shot(p,'macro-parked-'+pose+'.png')
  click(p,'#focus-view')
  ray(p,'sample',['tray','overall'],'pick');ck('actual original sample held',snap(p)['custody']=='held')
  ray(p,'stage',['chuck','overall'],'seat');ck('actual same original sample seated on source stage',snap(p)['custody']=='seated' and diag(p)['rig']['sampleParent']=='stage')
  ray(p,'power',['power','front','overall'],'power');ray(p,'vacuum',['vacuum','right','overall'],'vacuum')
  old=diag(p)['rig']['sampleTopM'];action(p,'[data-action="align"]');d=diag(p)
  ck('actual nominal Z motion 5 mm and reflected path to original sample',abs(d['rig']['sampleTopM']-old-.005)<1e-7 and abs(d['rig']['sampleTopM']-.089)<1e-7 and d['rig']['reflectionPath'] and d['rig']['beamVisible'])
  action(p,'[data-action="acquire"]');ck('actual original 70° captured 27 independent rows',len(snap(p)['captures']['70']['rows'])==27)
  action(p,'#fit-single');single=export(p,'#export-report','single-report.json');single_report=json.loads(single)
  ck('actual one-datum model ambiguity, no hardware claim',single_report['fit']['rowCount']==1 and single_report['fit']['diagnostics']['status']=='multiple-orders' and single_report['fit']['diagnostics']['candidateCount']>1 and not single_report['measuredPhysical'])
  action(p,'[data-action="park"]');ck('actual prior result archived not stale active',snap(p)['report'] is None and snap(p)['archive']['mode']=='single')
  p.locator('#target-angle').select_option('65')
  ray(p,'source-indexer',['source','front'],'pull');ck('actual original pulled source indexer moves 8 mm authored',abs(diag(p)['rig']['sourceIndexerM'][2]+.047)<1e-8)
  ray(p,'source-support',['source','overall'],'index');ck('actual source arm alone at 65°',abs(diag(p)['rig']['actualSourceAngleDeg']-65)<1e-7 and abs(diag(p)['rig']['actualDetectorAngleDeg']-70)<1e-7)
  ray(p,'source-indexer',['source','front'],'release');ray(p,'source-support',['source','overall'],'index',False)
  ck('actual mismatched detents block alignment/acquisition',p.locator('[data-action="align"]').is_disabled() and p.locator('[data-action="acquire"]').is_disabled())
  ray(p,'detector-indexer',['detector','front'],'pull');ray(p,'detector-support',['detector','overall'],'index');ray(p,'detector-indexer',['detector','front'],'release')
  ck('actual both independently matched 65°',abs(diag(p)['rig']['actualSourceAngleDeg']-65)<1e-7 and abs(diag(p)['rig']['actualDetectorAngleDeg']-65)<1e-7)
  action(p,'[data-action="align"]');action(p,'[data-action="acquire"]');action(p,'[data-action="park"]');index_accessible(p,75);action(p,'[data-action="align"]');action(p,'[data-action="acquire"]');action(p,'#fit-combined')
  s=snap(p);f=s['report']['fit'];ck('actual independently captured 81 rows fixed-index fit exact reference interval',f['rowCount']==81 and 123.38<=f['thicknessNm']<=123.42 and f['rmsDeg']<1e-5 and f['diagnostics']['status']=='unique-in-search' and f['parentRevision']==0 and f['revision']==1 and not s['report']['measuredPhysical'] and not s['report']['materialModified'])
  report=json.loads(export(p,'#export-report','combined-report.json'));ck('actual report export exact active record',report==s['report'])
  ck('actual canonical full fit authority and separately visible runtime solver diagnostic',report['schema']=='bts.alpha-se.reference-report.v2' and report['fitAuthority']['runtime']=='Node v24.24.0' and report['fitAuthority']['fitSHA256']=='c62644e87fdd8eea4ade9e4a2a87740f94bfb0a7fb223d025bc846cdbee1f74e' and 'Current browser original solver diagnostic (not persisted)' in p.locator('#fit-info').text_content())
  spec=json.loads(export(p,'#export-spectrum','collected-spectrum.json'));original=json.loads((args.public/SOURCES['reference'][0].lstrip('/')).read_text());ck('actual collected 81 independent original rows exact',spec['rows']==original['rows'])
  for angle in (65,70,75):
   p.locator('#capture-angle').select_option(str(angle));data=json.loads(export(p,'#export-capture','capture-'+str(angle)+'.json'));ck('actual captured angle exact '+str(angle),data==s['captures'][str(angle)])
  csv=export(p,'#export-csv','residuals.csv').decode();ck('actual residual CSV 81 source-consistent rows and revision',len(csv.splitlines())==84 and csv.startswith('# sampleId: DIELECTRIC-REF-1234\n# revision: 1\n'))
  saved=retain(p,'combined-session');ck('actual exact canonical session export',export(p,'#export-raw','combined-export.json').decode()==saved)
  click(p,'[data-view="chuck"]');shot(p,'loaded-chuck-light.png');click(p,'#theme');ck('actual renderer dark scene follows site theme',diag(p)['theme']=='dark' and diag(p)['actualBackdrop']=='302f2d');shot(p,'loaded-report-dark.png');shot(p,'report-detail-dark.png','#fit-info')
  stage('actual exclusive passive peer and graphics loss')
  peer=c.new_page();monitor(peer);ready(peer,False);peer.wait_for_function('()=>!window.__alphaInspection().authority.waiting',timeout=15000)
  ck('actual peer exact raw passive, no mutation authority',raw(peer)==saved and not writer(peer) and peer.locator('[data-action="acquire"]').is_disabled())
  lose(p);p.wait_for_function('(k)=>JSON.parse(localStorage.getItem(k)).snapshot.hold',arg=KEY,timeout=20000);held=retain(p,'graphics-held')
  ck('actual durable hold retains same mounted body and clamp with virtual power off',snap(p)['custody']=='seated' and snap(p)['vacuum'] and not snap(p)['power'] and snap(p)['revision']==s['revision']+1)
  free(p);click(peer,'#reacquire');peer.wait_for_function('()=>window.__alphaInspection().authority.writer',timeout=15000)
  ck('actual successor obtains exact held raw',raw(peer)==held);action(peer,'[data-action="recover"]');ck('actual explicit recovery retains same specimen and off state',snap(peer)['custody']=='seated' and not snap(peer)['power'])
  # Separate actual straight-through inspection after same-body terminal return.
  for q in ['[data-action="park"]','#vacuum','[data-action="lift"]','[data-action="return"]']:action(peer,q)
  action(peer,'#power');index_accessible(peer,90);ck('actual matched 90 straight-through inspection only',diag(peer)['rig']['straightThroughInspection'] and peer.locator('[data-action="acquire"]').is_disabled());shot(peer,'straight-through-inspection.png')
  action(peer,'#power');retain(peer,'terminal-session');c.close()
  stage('actual finite reserve seeded fixture and repeated genuine GL loss')
  cap=context(b);p=cap.new_page();monitor(p);p.goto(origin+'/equipment-prototypes/05-04/current/model-manifest.json')
  seed=p.evaluate('''async k=>{
   const m=await import('/equipment-prototypes/05-04/current/state.mjs'),i=await import('/equipment-prototypes/05-04/current/identity.mjs'),x=await i.loadScience(),model=m.createModel(x.solver,x.reference,x.receipts);
   const e=[];for(let j=0;j<74;j++)e.push({type:'power',on:true},{type:'power',on:false});
   e.push({type:'pick'},{type:'seat'},{type:'power',on:true},{type:'vacuum',on:true},{type:'align'});
   const raw=model.serialize(e);localStorage.setItem(k,raw);return raw
  }''',KEY)
  ready(p);ck('actual seeded r153 reserve disables capture and replacement',raw(p)==seed and snap(p)['revision']==153 and p.locator('[data-action="acquire"]').is_disabled() and p.locator('#replace-confirm').is_disabled());retain(p,'capacity-seeded')
  lose(p);p.wait_for_function('(k)=>JSON.parse(localStorage.getItem(k)).snapshot.hold',arg=KEY,timeout=20000);hold=retain(p,'capacity-hold');free(p)
  q=cap.new_page();monitor(q);ready(q);ck('actual low-budget held state blocks premature recover',raw(q)==hold and q.locator('[data-action="recover"]').is_disabled())
  action(q,'[data-action="park"]');parked=retain(q,'capacity-park');lose(q);q.wait_for_function('()=>!window.__alphaInspection().authority.lease',timeout=15000);ck('actual repeated loss preserves exact already-held raw',raw(q)==parked);free(q)
  r=cap.new_page();monitor(r);ready(r)
  for sel in ['#vacuum','[data-action="lift"]','[data-action="return"]']:action(r,sel)
  ck('actual same original terminal coupon while hold remains',snap(r)['custody']=='tray' and snap(r)['hold'] and diag(r)['rig']['sampleId']=='DIELECTRIC-REF-1234')
  action(r,'[data-action="recover"]');ck('actual terminal r159 safe with explicit recovery and no further unsafe action',snap(r)['revision']==159 and not snap(r)['hold'] and not snap(r)['power'] and not snap(r)['vacuum'] and r.locator('[data-action="pick"]').is_disabled());retain(r,'capacity-terminal');cap.close()
  stage('actual native storage quota and genuine loss with successor')
  qc=context(b);q=qc.new_page();monitor(q);ready(q)
  for sel in ['[data-action="pick"]','[data-action="seat"]','#power','#vacuum','[data-action="align"]']:action(q,sel)
  prior=retain(q,'quota-prior');qi=fill(q);result['actualQuota']=qi;ck('actual native origin quota verified',qi['verified'] and qi['denials']>0 and qi['actual']==qi['codeUnits'])
  lose(q);q.wait_for_function('()=>window.__alphaInspection().authority.session.failed',timeout=20000)
  ck('actual quota fails durable loss hold; prior raw exact no fabricated hold or lease',raw(q)==prior and not snap(q)['hold'] and not writer(q));retain(q,'quota-failed');free(q)
  r=qc.new_page();monitor(r);ready(r);ck('actual successor reads exact prior raw under new lease',raw(r)==prior and writer(r));r.evaluate("localStorage.removeItem('__alphaQAFill')")
  watch_storage(q);action(r,'#power');ck('actual successor deliberate power-off retains same mounted coupon',snap(r)['custody']=='seated' and not snap(r)['power']);after=retain(r,'quota-successor')
  q.wait_for_function('()=>window.__alphaInspection().authority.session.unknown',timeout=15000)
  qlog=event_log(q,'quota-faulted-peer-change');ck('actual faulted prior owner withdraws on successor non-null change, no external adoption or write',raw(q)==after and unknown_ui(q) and qlog['ownWrites']==0 and any(x['trusted'] and x['area']=='local' and x['key']==KEY and x['newValue']==after for x in qlog['events']))
  # A second real quota failure retains the successor's known exact prior raw.
  qi2=fill(r);result['actualQuotaSecond']=qi2;ck('second actual native quota verified',qi2['verified'] and qi2['denials']>0 and qi2['actual']==qi2['codeUnits'])
  lose(r);r.wait_for_function('()=>window.__alphaInspection().authority.session.failed',timeout=20000);free(r)
  ck('actual quota-faulted owner retains exact stored prior before clear',raw(r)==after and diag(r)['authority']['session']['raw']==after and diag(r)['poseVisible'])
  watch_storage(r);q.evaluate('''a=>{localStorage.clear();localStorage.setItem(a[0],a[1])}''',[KEY,after])
  r.wait_for_function('()=>window.__alphaInspection().authority.session.unknown',timeout=15000)
  rlog=event_log(r,'quota-faulted-clear-readd');ck('actual global clear withdraws faulted pose while graphics lost despite exact re-add and no own write',raw(r)==after and unknown_ui(r) and rlog['ownWrites']==0 and any(x['trusted'] and x['area']=='local' and x['key'] is None for x in rlog['events']))
  restore(r);r.wait_for_function('()=>window.__alphaInspection().ready',timeout=20000)
  ck('actual restored graphics cannot show prior stale specimen after unknown clear',raw(r)==after and unknown_ui(r));qc.close()
  stage('actual deferred File.text completion after GL loss and successor acquisition')
  rc=context(b);a=rc.new_page();monitor(a);ready(a);click(a,'#replace-confirm')
  a.evaluate('''()=>{const original=File.prototype.text;window.__qaOriginalText=original;File.prototype.text=function(){const file=this;return new Promise((resolve,reject)=>{window.__qaReleaseFile=()=>original.call(file).then(resolve,reject)})}}''')
  a.locator('#import-file').set_input_files({'name':'saved.json','mimeType':'application/json','buffer':saved.encode()});a.wait_for_function('()=>typeof window.__qaReleaseFile==="function"')
  lose(a);a.wait_for_function('(k)=>JSON.parse(localStorage.getItem(k)).snapshot.hold',arg=KEY,timeout=20000);old=retain(a,'deferred-held');free(a)
  r=rc.new_page();monitor(r);ready(r);ck('actual successor exact hold and predecessor no lease',raw(r)==old and not writer(a))
  action(r,'[data-action="recover"]');action(r,'[data-action="pick"]');new=retain(r,'deferred-successor')
  restore(a);a.wait_for_function('()=>window.__alphaInspection().ready',timeout=20000)
  a.evaluate('()=>{window.__qaReleaseFile();File.prototype.text=window.__qaOriginalText;delete window.__qaReleaseFile}')
  a.wait_for_function('()=>document.querySelector("#operator-status").textContent.includes("Stale consent")',timeout=15000)
  ck('actual delayed import refused after new writer; exact successor raw unchanged',raw(a)==raw(r)==new and not writer(a) and writer(r));rc.close()
  stage('actual observed peer consent drift; no synthetic click bypass')
  pc=context(b);a=pc.new_page();monitor(a);ready(a);action(a,'[data-action="pick"]');action(a,'[data-action="return"]');before=retain(a,'consent-baseline')
  p=pc.new_page();monitor(p);ready(p,False);p.wait_for_function('()=>!window.__alphaInspection().authority.waiting',timeout=15000)
  ck('actual baseline equal raw both pages with one writer',raw(p)==before and writer(a) and not writer(p))
  click(a,'#replace-confirm');ck('actual nonblocking consent visibly armed without changing raw',a.locator('#replace-confirm').is_checked() and raw(a)==before)
  watch_storage(a)
  drift=p.evaluate('''a=>{const before=localStorage.getItem(a[0]);localStorage.setItem(a[0],a[1]);return {before,after:localStorage.getItem(a[0])}}''',[KEY,saved])
  ck('actual peer immediate exact raw observation before user affirmative attempt',drift['before']==before and drift['after']==saved)
  a.wait_for_function('(d)=>localStorage.getItem(d.key)===d.raw&&!window.__alphaInspection().authority.writer',arg={'key':KEY,'raw':saved},timeout=20000)
  ck('actual writer observed exact peer drift, revoked consent and lease',not writer(a) and not writer(p) and raw(a)==raw(p)==saved and not a.locator('#replace-confirm').is_checked() and a.locator('#new-session').is_disabled())
  a.locator('#new-session').scroll_into_view_if_needed();box=a.locator('#new-session').bounding_box();a.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2)
  ck('actual trusted attempted disabled affirmative cannot overwrite peer exact bytes',raw(a)==raw(p)==saved and not writer(a))
  (args.out/'consent-prior.json').write_text(before);(args.out/'consent-external.json').write_text(saved)
  ck('actual prior faulted peer-drift inspection remains exact until clear',diag(a)['authority']['session']['raw']==saved and diag(a)['poseVisible'] and not a.locator('#export-raw').is_disabled())
  p.evaluate('(k)=>localStorage.removeItem(k)',KEY);a.wait_for_function('()=>window.__alphaInspection().authority.session.unknown',timeout=15000)
  alog=event_log(a,'drift-faulted-key-clear');ck('actual genuine relevant key clear withdraws prior faulted pose/report/raw and lease without own write',raw(a) is None and unknown_ui(a) and alog['ownWrites']==0 and any(x['trusted'] and x['area']=='local' and x['key']==KEY and x['newValue'] is None for x in alog['events']))
  p.evaluate('(a)=>localStorage.setItem(a[0],a[1])',[KEY,saved]);a.wait_for_function('k=>{const e=window.__qaStorageEvents.filter(x=>x.trusted&&x.area==="local"&&x.key===k);return e.length>=3&&e.at(-1).newValue!==null}',arg=KEY,timeout=15000)
  ck('actual re-added raw never auto-adopts or regains faulted authority',raw(a)==saved and unknown_ui(a) and a.evaluate('window.__qaOwnStationWrites')==0);pc.close()
  stage('actual sessionStorage and synthetic events do not withdraw authority')
  sc=context(b);a=sc.new_page();monitor(a);ready(a);action(a,'[data-action="pick"]');before=raw(a);watch_storage(a)
  a.evaluate('''()=>{const f=document.createElement('iframe');f.id='__qaSessionStoragePeer';f.src='/equipment-prototypes/05-04/current/model-manifest.json';document.body.append(f)}''')
  a.frame_locator('#__qaSessionStoragePeer').locator('body').wait_for(timeout=15000)
  a.evaluate('''k=>{const w=document.querySelector('#__qaSessionStoragePeer').contentWindow;w.sessionStorage.setItem(k,'session only');w.sessionStorage.clear()}''',KEY)
  a.wait_for_function('k=>window.__qaStorageEvents.some(x=>x.trusted&&x.area==="session"&&x.key===k)&&window.__qaStorageEvents.some(x=>x.trusted&&x.area==="session"&&x.key===null)',arg=KEY,timeout=15000)
  a.evaluate('''k=>{window.dispatchEvent(new StorageEvent('storage',{key:k,newValue:null,storageArea:localStorage}));window.dispatchEvent(new StorageEvent('storage',{key:null,newValue:null,storageArea:localStorage}))}''',KEY)
  scope=event_log(a,'storage-area-scope');ck('actual same-area sessionStorage key/global and synthetic local events leave exact writer pose/raw intact',raw(a)==before and writer(a) and diag(a)['authority']['session']['raw']==before and diag(a)['poseVisible'] and scope['ownWrites']==0 and any(not x['trusted'] and x['area']=='local' and x['key']==KEY for x in scope['events']) and any(not x['trusted'] and x['area']=='local' and x['key'] is None for x in scope['events']))
  action(a,'[data-action="return"]');sc.close()
  stage('actual external key and global clear no fabricated state')
  for method in ['key','global']:
   cc=context(b);a=cc.new_page();monitor(a);ready(a);action(a,'[data-action="pick"]')
   p=cc.new_page();monitor(p);ready(p,False);p.wait_for_function('()=>!window.__alphaInspection().authority.waiting',timeout=15000)
   if method=='key':p.evaluate('(k)=>localStorage.removeItem(k)',KEY)
   else:p.evaluate('()=>localStorage.clear()')
   a.wait_for_function('()=>window.__alphaInspection().authority.session.unknown',timeout=15000)
   ck('actual external '+method+' clear null unknown state, no export, pose, lease or repair',diag(a)['rig'] is None and diag(a)['authority']['session']['snapshot'] is None and not writer(a) and a.locator('#export-raw').is_disabled() and a.locator('#repair-confirm').is_disabled() and a.locator('#export-report').is_disabled() and raw(a) is None);cc.close()
  stage('actual known-invalid exact code units and separately explicit repair')
  fc=context(b);p=fc.new_page();monitor(p);p.goto(origin+'/equipment-prototypes/05-04/current/model-manifest.json')
  p.evaluate('(k)=>localStorage.setItem(k,String.fromCharCode(120,0,0xd800,13,10,0xdfff))',KEY);ready(p)
  ck('actual invalid raw no current pose/identity/report and explicit repair not auto-selected',diag(p)['rig'] is None and diag(p)['authority']['session']['invalid'] and p.locator('#replace-confirm').is_disabled() and p.locator('#export-report').is_disabled())
  ck('actual forensic code units exact NUL D800 CRLF DFFF',export(p,'#export-raw','invalid.utf16le.bin')==bytes([120,0,0,0,0,216,13,0,10,0,255,223]))
  click(p,'#repair-confirm');click(p,'#replace-confirm');click(p,'#new-session');p.wait_for_function('(k)=>JSON.parse(localStorage.getItem(k)).snapshot.custody==="tray"',arg=KEY,timeout=15000)
  terminal_raw=retain(p,'repair-terminal');ck('actual known invalid separately authorized repair restores same source terminal pose',diag(p)['rig']['sampleId']=='DIELECTRIC-REF-1234' and not diag(p)['authority']['session']['invalid']);fc.close()
  stage('actual initial and active denied reads suppress current raw and no writes')
  dc=context(b);p=dc.new_page();monitor(p);p.goto(origin+'/equipment-prototypes/05-04/current/model-manifest.json');p.evaluate('(a)=>localStorage.setItem(a.key,a.raw)',{'key':KEY,'raw':terminal_raw})
  denied='''k=>{const get=Storage.prototype.getItem,set=Storage.prototype.setItem;window.__qaOriginal=()=>get.call(localStorage,k);window.__qaWrites=0;Storage.prototype.getItem=function(x){if(x===k)throw new DOMException('denied test read','SecurityError');return get.call(this,x)};Storage.prototype.setItem=function(x,v){if(x===k)window.__qaWrites++;return set.call(this,x,v)}}'''
  p.add_init_script(script='('+denied+')('+json.dumps(KEY)+')');ready(p,False)
  ck('actual initial denied read unknown current pose/identity/report/lease/export, zero writes',diag(p)['authority']['session']['unknown'] and diag(p)['rig'] is None and not writer(p) and p.locator('#export-raw').is_disabled() and p.locator('#repair-confirm').is_disabled() and p.evaluate('window.__qaOriginal()')==terminal_raw and p.evaluate('window.__qaWrites')==0);p.close()
  p=dc.new_page();monitor(p);ready(p);click(p,'#replace-confirm');p.evaluate(denied,KEY);click(p,'#new-session')
  p.wait_for_function('()=>window.__alphaInspection().authority.session.unknown',timeout=15000)
  ck('actual active denied CAS revokes lease and suppresses current unknown, zero writes',not writer(p) and diag(p)['rig'] is None and p.locator('#export-raw').is_disabled() and p.evaluate('window.__qaOriginal()')==terminal_raw and p.evaluate('window.__qaWrites')==0)
  free(p);q=dc.new_page();monitor(q);ready(q);ck('actual successor exact known prior terminal raw',raw(q)==terminal_raw);dc.close()
  stage('actual every export denies fresh read failure and same-tab drift')
  for mode in ['denied','drift']:
   for sel in ['#export-raw','#export-capture','#export-spectrum','#export-report','#export-csv']:
    cc=context(b);p=cc.new_page();monitor(p);p.goto(origin+'/equipment-prototypes/05-04/current/model-manifest.json')
    p.evaluate('(a)=>localStorage.setItem(a[0],a[1])',[KEY,saved]);ready(p)
    ck('actual valid exact cached report before '+mode+' '+sel,raw(p)==saved and diag(p)['authority']['session']['snapshot']['report']['fit']['rowCount']==81 and not p.locator(sel).is_disabled() and writer(p))
    # Changed fixture bytes are deliberately written by the noncooperating same tab BEFORE counters.
    p.evaluate('''a=>{const [k,mode,external]=a,get=Storage.prototype.getItem,set=Storage.prototype.setItem;if(mode==='drift')set.call(localStorage,k,external);window.__qaOriginal=()=>get.call(localStorage,k);window.__qaReads=0;window.__qaWrites=0;window.__qaTrustedDownloadClicks=[];window.addEventListener('click',e=>{if(e.target.id?.startsWith('export-'))window.__qaTrustedDownloadClicks.push({id:e.target.id,trusted:e.isTrusted})},true);Storage.prototype.getItem=function(x){if(x===k&&this===localStorage){window.__qaReads++;if(mode==='denied')throw new DOMException('denied test export read','SecurityError')}return get.call(this,x)};Storage.prototype.setItem=function(x,v){if(x===k&&this===localStorage)window.__qaWrites++;return set.call(this,x,v)}}''',[KEY,mode,terminal_raw])
    target_raw=saved if mode=='denied' else terminal_raw
    ck('actual stale cached pose before live export '+mode+' '+sel,diag(p)['authority']['session']['raw']==saved and p.evaluate('window.__qaOriginal()')==target_raw and p.evaluate('window.__qaReads')==0)
    blocked=False
    try:
     with p.expect_download(timeout=2000):click(p,sel)
    except PlaywrightTimeout:blocked=True
    p.wait_for_function('()=>document.querySelector("#operator-status").textContent.includes("No download")&&window.__alphaInspection().authority.session.unknown',timeout=15000)
    obs=p.evaluate('()=>({raw:window.__qaOriginal(),reads:window.__qaReads,writes:window.__qaWrites,clicks:window.__qaTrustedDownloadClicks})')
    (args.out/('export-fault-'+mode+'-'+sel[1:]+'.json')).write_text(json.dumps(obs,indent=2)+'\n')
    ck('actual trusted download blocked, live read, exact source raw and zero writes '+mode+' '+sel,blocked and obs['raw']==target_raw and obs['reads']==1 and obs['writes']==0 and obs['clicks']==[{'id':sel[1:],'trusted':True}] and unknown_ui(p))
    free(p);cc.close()
  stage('actual V2 portable raw generation and receiving Node24 fixture histories')
  fp=args.public.resolve().parent/'tests/fixtures';v2b=(fp/'equipment-05-04-portable-v2.json').read_bytes();v1b=(fp/'equipment-05-04-legacy-v1.json').read_bytes()
  ck('exact independent Node24 portable fixture and previous actual legacy source',sha(v2b)=='a68a7a22ba6a8a06049f07b44fd756640603f494d90de3e0c70ccb6ef3e22883' and sha(v1b)=='ab65d3f792b4274980ea9d8b9be33806f9f8d8951a56cb97c9ac5598d739883b')
  v2=json.loads(v2b);v1=json.loads(v1b);runtime_records={}
  for tag,directory,version in [('node22',args.runtime22,'v22.15.0'),('node24',args.runtime24,'v24.24.0')]:
   m=json.loads((directory/'runtime-manifest.json').read_text())
   ck('actual distinct runtime writer manifest '+tag,m['tag']==tag and m['runtime']==version and m['receiptTableSHA256']==SOURCES['portable-receipts'][2] and len(m['records'])==7 and len(m['legacy'])==14 and len(m['live'])==4)
   rows=[]
   for f in v2['records']:
    meta=next(r for r in m['records'] if r['name']==f['name']);record_bytes=(directory/('portable-'+f['name']+'.json')).read_bytes()
    ck('actual independent runtime file bytes before browser receipt '+tag+' '+f['name'],record_bytes==f['raw'].encode() and sha(record_bytes)==f['sha256']==meta['sha256'] and len(record_bytes)==meta['bytes'])
    rows.append({'name':f['name'],'sha256':sha(record_bytes),'raw':record_bytes.decode('utf8')})
   runtime_records[tag]=rows
  pc=context(b);p=pc.new_page();monitor(p);ready(p)
  cross=p.evaluate('''async a=>{
   const m=await import('/equipment-prototypes/05-04/current/state.mjs'),i=await import('/equipment-prototypes/05-04/current/identity.mjs'),x=await i.loadScience(),model=m.createModel(x.solver,x.reference,x.receipts);
   const portable=a.v2.map(f=>{const q=model.parse(f.raw),report=q.snapshot.report??q.snapshot.archive;return {name:f.name,raw:model.serialize(q.events),live:report?JSON.stringify(model.liveDiagnostic(report)):null,canonicalFit:report?.fitAuthority??null}});
   const legacy=a.v1.map(f=>{const s=model.session({raw:f.raw}),v=s.view();return {file:f.file,raw:s.export(),profile:v.legacyProfile,readOnly:v.readOnly,legacy:v.legacy,invalid:v.invalid,canonical:JSON.stringify(model.parse(f.raw))}});
   const peers=Object.entries(a.peers).flatMap(([runtime,rows])=>rows.map(f=>({runtime,name:f.name,raw:model.serialize(model.parse(f.raw).events)})));
   return {portable,legacy,peers};
  }''',{'v2':runtime_records['node24'],'v1':v1['records'],'peers':runtime_records})
  evidence=[]
  for x in cross['portable']:
   expected=next(r for r in v2['records'] if r['name']==x['name']);record_bytes=x['raw'].encode()
   (args.out/('browser-portable-'+x['name']+'.json')).write_bytes(record_bytes)
   ck('actual Chromium generates exact same portable Node24 bytes '+x['name'],x['raw']==expected['raw'] and sha(record_bytes)==expected['sha256'] and x['canonicalFit']['tableSHA256']==SOURCES['portable-receipts'][2])
   if x['name'].startswith('fit-'):
    live=x['live'].encode();l=json.loads(live);canonical=json.loads(x['raw'])['snapshot']['report']['fit'];(args.out/('browser-live-'+x['name']+'.json')).write_bytes(live)
    ck('actual original runtime diagnostic separate from canonical fit '+x['name'],l['sampleId']==canonical['sampleId'] and l['rowCount']==canonical['rowCount'] and 123.38<=l['thicknessNm']<=123.42 and 123.38<=canonical['thicknessNm']<=123.42 and l['diagnostics']['status']==canonical['diagnostics']['status'] and l['diagnostics']['candidateCount']==canonical['diagnostics']['candidateCount'])
    evidence.append({'name':x['name'],'canonicalSHA256':x['canonicalFit']['fitSHA256'],'runtimeSHA256':sha(live),'runtimeThicknessNm':l['thicknessNm'],'runtimeRmsDeg':l['rmsDeg'],'canonicalRmsDeg':canonical['rmsDeg']})
  for x in cross['legacy']:
   expected=next(r for r in v1['records'] if r['file']==x['file'])
   ck('actual Chromium exact historical V1 whole profile read-only '+x['file'],x['raw']==x['canonical']==expected['raw'] and sha(x['raw'].encode())==expected['sha256'] and x['legacy'] and x['readOnly'] and not x['invalid'])
  for x in cross['peers']:
   expected=next(r for r in runtime_records[x['runtime']] if r['name']==x['name']);record_bytes=x['raw'].encode()
   (args.out/('browser-replayed-'+x['runtime']+'-'+x['name']+'.json')).write_bytes(record_bytes)
   ck('actual Chromium receives and replays exact independent runtime bytes '+x['runtime']+' '+x['name'],x['raw']==expected['raw'] and sha(record_bytes)==expected['sha256'])
  result['portableCrossRuntime']={'fixtureWriter':v2['writerRuntime'],'browser':result['browser'],'portableExact':len(cross['portable']),'legacyExact':len(cross['legacy']),'liveDiagnostics':evidence,'peerExact':len(cross['peers']),'peerRuntimes':['node22','node24']};save();pc.close()
  for x in runtime_records['node24']:
   if not x['name'].startswith('fit-'):continue
   cc=context(b);p=cc.new_page();monitor(p);ready(p);click(p,'#replace-confirm')
   p.locator('#import-file').set_input_files({'name':x['name']+'.json','mimeType':'application/json','buffer':x['raw'].encode()})
   p.wait_for_function('a=>localStorage.getItem(a[0])===a[1]',arg=[KEY,x['raw']],timeout=15000)
   d=diag(p);ck('actual terminal consent imports exact Node24 V2 session '+x['name'],raw(p)==x['raw'] and d['authority']['session']['record']['schema']=='bts.instrument.05-04.ellipsometry-session.v2' and writer(p) and d['rig']['sampleId']=='DIELECTRIC-REF-1234' and 'Current browser original solver diagnostic (not persisted)' in p.locator('#fit-info').text_content())
   downloaded=export(p,'#export-raw','node24-import-export-'+x['name']+'.json');ck('actual browser re-exports imported Node24 canonical bytes '+x['name'],downloaded==x['raw'].encode());cc.close()
  for x in runtime_records['node22']:
   if not x['name'].startswith('fit-'):continue
   cc=context(b);p=cc.new_page();monitor(p);ready(p);click(p,'#replace-confirm')
   p.locator('#import-file').set_input_files({'name':'node22-'+x['name']+'.json','mimeType':'application/json','buffer':x['raw'].encode()})
   p.wait_for_function('a=>localStorage.getItem(a[0])===a[1]',arg=[KEY,x['raw']],timeout=15000)
   d=diag(p);ck('actual terminal consent imports independently authored Node22 V2 session '+x['name'],raw(p)==x['raw'] and d['authority']['session']['record']['schema']=='bts.instrument.05-04.ellipsometry-session.v2' and writer(p) and d['rig']['sampleId']=='DIELECTRIC-REF-1234' and 'Current browser original solver diagnostic (not persisted)' in p.locator('#fit-info').text_content())
   downloaded=export(p,'#export-raw','node22-import-export-'+x['name']+'.json');ck('actual browser re-exports imported Node22 canonical bytes '+x['name'],downloaded==x['raw'].encode());cc.close()
  for name in ['combined-session.json','graphics-held.json','terminal-session.json']:
   cc=context(b);p=cc.new_page();monitor(p);p.goto(origin+CURRENT+'model-manifest.json');x=next(r for r in v1['records'] if r['file']==name)
   p.evaluate('a=>localStorage.setItem(a[0],a[1])',[KEY,x['raw']]);ready(p)
   d=diag(p);ck('actual supported legacy V1 remains exact visible read-only and unmodified '+name,d['authority']['session']['legacy'] and d['authority']['session']['readOnly'] and raw(p)==x['raw'] and d['poseVisible'] and p.locator('#power').is_disabled() and p.locator('#replace-confirm').is_disabled())
   downloaded=export(p,'#export-raw','legacy-exact-export-'+name);ck('actual legacy raw download preserves exact original '+name,downloaded==x['raw'].encode() and raw(p)==x['raw'])
   if name=='terminal-session.json':
    ck('actual legacy terminal replacement only after exact raw export and saved-copy confirmation',not p.locator('#replace-confirm').is_disabled() and 'I saved the exact legacy JSON' in p.locator('#replace-confirm-label').text_content())
    click(p,'#replace-confirm');click(p,'#new-session');p.wait_for_function('k=>JSON.parse(localStorage.getItem(k)).schema.endsWith(".v2")',arg=KEY,timeout=15000)
    ck('actual explicit terminal legacy replacement writes fresh V2, original downloaded copy unchanged',snap(p)['revision']==0 and not diag(p)['authority']['session']['legacy'] and downloaded==x['raw'].encode())
   else:
    ck('actual mounted or held legacy cannot be replaced after export',p.locator('#replace-confirm').is_disabled() and p.locator('#new-session').is_disabled() and raw(p)==x['raw'])
    lose(p);p.wait_for_function('()=>!window.__alphaInspection().authority.lease',timeout=20000)
    ck('actual legacy read-only graphics loss releases lease without modifying raw',raw(p)==x['raw'] and not writer(p))
   cc.close()
  cc=context(b);p=cc.new_page();monitor(p);p.goto(origin+CURRENT+'model-manifest.json');x=next(r for r in v1['records'] if r['file']=='combined-session.json')
  bad=p.evaluate('''a=>{const q=JSON.parse(a[1]);q.snapshot.report.fit.rmsDeg+=1e-13;const raw=JSON.stringify(q);localStorage.setItem(a[0],raw);return raw}''',[KEY,x['raw']]);ready(p)
  ck('actual unsupported recognized legacy V1 forfeits pose and repair/replacement even with a tiny changed fit',diag(p)['authority']['session']['legacyUnsupported'] and diag(p)['authority']['session']['invalid'] and diag(p)['rig'] is None and p.locator('#repair-confirm').is_disabled() and p.locator('#replace-confirm').is_disabled() and p.locator('#new-session').is_disabled())
  ck('actual unsupported old raw forensic bytes exact and no automatic reset',export(p,'#export-raw','unsupported-legacy-v1.utf16le.bin')==bad.encode('utf-16le','surrogatepass') and raw(p)==bad);cc.close()
  cc=context(b);p=cc.new_page();monitor(p);p.goto(origin+CURRENT+'model-manifest.json')
  huge=p.evaluate('''k=>{const raw='{"schema":"bts.instrument.05-04.ellipsometry-session.v1","unknown":"'+('x'.repeat(512000))+'"}';localStorage.setItem(k,raw);return raw}''',KEY);ready(p)
  ck('actual oversize observed raw forensic-only no repair or replacement',diag(p)['authority']['session']['oversize'] and diag(p)['rig'] is None and p.locator('#repair-confirm').is_disabled() and p.locator('#replace-confirm').is_disabled() and p.locator('#new-session').is_disabled())
  ck('actual oversize raw forensic bytes exact, no automatic reset',export(p,'#export-raw','oversize-legacy.utf16le.bin')==huge.encode('utf-16le','surrogatepass') and raw(p)==huge);cc.close()
  for name in ['combined-session','graphics-held','terminal-session']:
   x=next(r for r in v2['records'] if r['name']=='actual-history-'+name);observed=(args.out/(name+'.json')).read_bytes()
   ck('actual trusted action history matches independent Node24 portable journal '+name,observed==x['raw'].encode() and sha(observed)==x['sha256'])
  stage('actual fresh narrow viewport')
  n=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True,accept_downloads=True,color_scheme='light');p=n.new_page();monitor(p);ready(p)
  result['narrowDOM']=p.evaluate('''()=>({innerWidth,visualViewportWidth:visualViewport?.width??null,root:{scrollWidth:document.documentElement.scrollWidth,clientWidth:document.documentElement.clientWidth},body:{scrollWidth:document.body.scrollWidth,clientWidth:document.body.clientWidth},scrollX,devicePixelRatio})''');save();shot(p,'narrow-light.png');shot(p,'narrow-model-light.png','#model')
  d=result['narrowDOM'];ck('actual strict narrow root/body no horizontal overflow',d['root']['scrollWidth']==d['root']['clientWidth'] and d['body']['scrollWidth']<=d['root']['clientWidth'] and d['scrollX']==0)
  click(p,'#theme');ck('actual narrow dark renderer background',diag(p)['theme']=='dark' and diag(p)['actualBackdrop']=='302f2d');shot(p,'narrow-dark.png');shot(p,'narrow-model-dark.png','#model');n.close()
  stage('required actual composed viewport PNG evidence');verify_screens()
  ck('no uncaught application errors',not result['errors']);ck('loopback only, no external HTTP',not result['externalRequests'])
  result['waitingStage']='complete';b.close()
except Exception as e:result['failure']=str(e);traceback.print_exc()
finally:save();server.shutdown();server.server_close()
if result.get('failure') or any(not r['pass'] for r in result['checks']):raise SystemExit(1)
