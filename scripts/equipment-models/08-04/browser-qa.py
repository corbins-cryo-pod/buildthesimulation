"""Isolated actual production-dist browser proof. No native, XR, physical or deployed acceptance."""
import argparse, hashlib, json, math, pathlib, threading, traceback
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
from urllib.request import urlopen
from playwright.sync_api import sync_playwright
from PIL import Image
P=argparse.ArgumentParser()
for k in ['public','out','runtime22','runtime24']:P.add_argument('--'+k,type=pathlib.Path,required=True)
P.add_argument('--chrome',required=True);P.add_argument('--headful',action='store_true');args=P.parse_args();args.out.mkdir(parents=True,exist_ok=True)
CURRENT='/equipment-prototypes/08-04/current/';ENTRY=CURRENT+'index.html?evidence=1';KEY='bts.instrument.08-04.dry-registration.v1'
SOURCES={
 'donor':('/equipment/08-04/fineplacer-lambda.glb',239692,'530980cd7c58343aa60eb3d7779fe0e9ce77c09a0db6641b16e1602c92c96f82'),
 'solver':('/equipment/08-04/solver.mjs',5698,'e5e23471819b24d1ca1fe0c98f6aba430f6f79ba05682fd0860593c02dea9fce'),
 'reference':('/equipment/08-04/reference-cases.json',1660,'1977a45109d602e276a5a3e4d0362b2e17994239bd383e9620db45ae8dc05deb'),
 'action-manifest':('/equipment/08-04/xr-manifest.json',1357,'07ea3553c8e40c22a6a8b54153fbf3894e56a69ba811176a78500f79b79a59e3')}
PROGRAM=['app.mjs?viewer-theme=1','identity.mjs','state.mjs','controller.mjs','rig.mjs','station.css']
FLAGS=['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--force-device-scale-factor=1']
METRIC=['metric-front.png','metric-rear.png','metric-left.png','metric-right.png','metric-overall.png']
MACROS={'optics':.56,'arm':.43,'stage':.47,'z':.16,'controller':.42,'controller-rear':.40,'die':.008,'coupon':.016}
NARROW=['narrow-entry-light.png','narrow-focus-light.png','narrow-entry-dark.png','narrow-focus-dark.png']
OPS=['unaligned-overlay-light.png','aligned-overlay-dark.png','dry-lowered-light.png','report-detail-dark.png']
REQUIRED=METRIC+['macro-'+k+'.png' for k in MACROS]+OPS+NARROW
overrides={}
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  p=urlsplit(self.path).path
  if p in overrides:
   payload=overrides[p];self.send_response(200);self.send_header('Content-Type',self.guess_type(p));self.send_header('Content-Length',str(len(payload)));self.end_headers();self.wfile.write(payload);return
  super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(args.public.resolve())));threading.Thread(target=server.serve_forever,daemon=True).start();origin='http://127.0.0.1:'+str(server.server_port)
result={'scope':'actual isolated standard production dist, not published or native/physical','checks':[],'requests':[],'requestFailures':[],'externalRequests':[],'errors':[],'warnings':[],'screens':[],'captureFailures':[],'rayHits':[],'rawRecords':[],'downloads':[],'serializationAnomalies':[],'waitingStage':'initial','physicalHeadset':False,'nativePalace':False,'measuredHardware':False,'headfulRequested':args.headful,'requestedArguments':FLAGS}
response_objects={};download_objects={}
browser_index={'fixtureSHA256':'fef1af0aa069dcfabe298bd197bcf91dcf44d3a9fe413ddf58f7976342d34307','portable':[],'peers':[],'imports':[],'operator':[]}
def sha(data):return hashlib.sha256(data).hexdigest()
def evidence_value(value,location='root'):
 if value is None or isinstance(value,(str,bool,int)):return value
 if isinstance(value,float):
  if math.isfinite(value):return value
  marker={'path':location,'observedNonfinite':repr(value)}
 elif isinstance(value,list):return [evidence_value(x,location+'.'+str(i)) for i,x in enumerate(value)]
 elif isinstance(value,dict) and all(isinstance(k,str) for k in value):return {k:evidence_value(v,location+'.'+k) for k,v in value.items()}
 else:marker={'path':location,'unexpectedType':type(value).__name__}
 if marker not in result['serializationAnomalies']:result['serializationAnomalies'].append(marker)
 return marker
def save():
 safe=evidence_value(result,'result');safe_index=evidence_value(browser_index,'runtime')
 safe['serializationAnomalies']=list(result['serializationAnomalies'])
 (args.out/'result.json').write_text(json.dumps(safe,indent=2,ensure_ascii=True,allow_nan=False)+'\n')
 (args.out/'runtime-browser.json').write_text(json.dumps(safe_index,indent=2,ensure_ascii=True,allow_nan=False)+'\n')
def ck(name,value):
 result['checks'].append({'name':name,'pass':bool(value)});save();print(('PASS ' if value else 'FAIL ')+name,flush=True);assert value,name
def stage(name):result['waitingStage']=name;save();print('START '+name,flush=True)
def diag(page):return page.evaluate('window.__fineplacerInspection?.()')
def session_raw(page):return page.evaluate('k=>window.__qaPeek(k)',KEY)
def revision(page):
 d=diag(page);return d['authority']['session']['snapshot']['revision']
def counts(page):return page.evaluate('()=>({reads:window.__qaReads,writes:window.__qaWrites,attempts:window.__qaAttempts,events:window.__qaEvents})')
def snapshot(page):return diag(page)['authority']['session']['snapshot']
def monitor(page):
 def response(r):
  result['requests'].append({'status':r.status,'url':r.url,'page':str(page.url)})
  if r.url.startswith(origin+'/'):response_objects.setdefault((page,r.url),[]).append(r)
 def got_download(d):
  row={'url':d.url,'suggestedName':d.suggested_filename};result['downloads'].append(row);download_objects.setdefault(page,[]).append(row)
 page.on('download',got_download);page.on('response',response);page.on('request',lambda r:result['externalRequests'].append(r.url) if r.url.startswith(('http://','https://')) and not r.url.startswith(origin+'/') else None)
 page.on('requestfailed',lambda r:result['requestFailures'].append({'url':r.url,'failure':r.failure}));page.on('pageerror',lambda e:result['errors'].append(str(e)));page.on('console',lambda e:result['warnings'].append({'type':e.type,'text':e.text,'location':e.location}) if e.type in ('error','warning') else None)
def context(browser,viewport=None,deny_start=False):
 c=browser.new_context(viewport=viewport or {'width':1600,'height':1200},device_scale_factor=1,color_scheme='light',accept_downloads=True)
 c.add_init_script("""(()=>{
 const K='bts.instrument.08-04.dry-registration.v1',area=window.localStorage,origGet=Storage.prototype.getItem,origSet=Storage.prototype.setItem,origClear=Storage.prototype.clear;
 window.__qaReads=0;window.__qaWrites=0;window.__qaAttempts=0;window.__qaEvents=[];window.__qaQuota=false;window.__qaDenyRead=DENY_START_TOKEN;
 window.__qaPeek=k=>origGet.call(area,k);window.__qaExternalSet=(k,v)=>origSet.call(area,k,v);window.__qaExternalClear=()=>origClear.call(area);
 Storage.prototype.getItem=function(k){if(this===area&&k===K){window.__qaReads++;if(window.__qaDenyRead)throw Error('test-only read denial')}return origGet.call(this,k)};
 Storage.prototype.setItem=function(k,v){if(this===area&&k===K){window.__qaAttempts++;if(window.__qaQuota)throw new DOMException('test-only quota','QuotaExceededError');const ret=origSet.call(this,k,v);window.__qaWrites++;return ret}return origSet.call(this,k,v)};
 window.addEventListener('storage',e=>window.__qaEvents.push({key:e.key,clear:e.newValue===null,trusted:e.isTrusted,local:e.storageArea===area,other:e.storageArea!==area,length:e.newValue?.length??null}));
 const nativeRAF=window.requestAnimationFrame.bind(window);window.__qaMotionFns=[];window.__qaHeldMotion=[];window.__qaHoldMotion=false;
 window.requestAnimationFrame=fn=>{const motion=fn.name==='frame'&&Function.prototype.toString.call(fn).includes('motion!==token');if(motion)window.__qaMotionFns.push(fn);return nativeRAF(ts=>{if(motion&&window.__qaHoldMotion){window.__qaHeldMotion.push({fn,ts});return}fn(ts)})};
 })()""".replace("DENY_START_TOKEN","true" if deny_start else "false"))
 return c
def page_new(c):
 p=c.new_page();monitor(p);return p
def ready(p,writer=True):
 p.goto(origin+ENTRY,wait_until='domcontentloaded',timeout=60000)
 p.wait_for_function('()=>window.__fineplacerInspection?.().ready===true && !!window.__fineplacerInspection().authority',timeout=45000)
 if writer:p.wait_for_function('()=>window.__fineplacerInspection().authority.writer===true',timeout=45000)
def idle(p):p.wait_for_function('()=>!window.__fineplacerInspection().motion',timeout=12000)
def click(p,sel):p.locator(sel).click(timeout=15000)
def action(p,sel,accepted=True,wait=True):
 before=session_raw(p);click(p,sel)
 if wait:idle(p)
 after=session_raw(p);ck('trusted accessible '+sel,(after!=before)==accepted);return after
def set_view(p,name):
 click(p,'[data-view="'+name+'"]');p.locator('#model').scroll_into_view_if_needed();p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
def ray(p,kind,wanted,views,accepted=True,wait=True,authored=False):
 stage('actual ray '+kind+' '+wanted);tries=[]
 for view in views:
  set_view(p,view);d=diag(p);target=d['targets'].get(kind);tries.append({'view':view,'targets':list(d['targets'])})
  if target:
   before=session_raw(p);p.mouse.click(target['x'],target['y'])
   if wait:idle(p)
   d=diag(p);hit=d['lastRay'];result['rayHits'].append({'view':view,'target':target,'lastRay':hit,'tries':tries});save()
   ck('actual whole-rig first-hit '+kind+' '+wanted,hit and hit['hit']['kind']==kind and hit['action']['type']==wanted and hit['accepted']==accepted and (session_raw(p)!=before)==accepted and (not authored or hit['hit']['name']=='Authored_pivot_grip_cap'));return
 result.setdefault('missingRayTargets',[]).append({'kind':kind,'tries':tries});save();ck('actual target '+kind,False)
def retain(p,name):
 data=session_raw(p);assert data is not None;f=args.out/('operator-'+name+'.json');f.write_bytes(data.encode());row={'file':f.name,'sha256':sha(f.read_bytes()),'revision':json.loads(data)['snapshot']['revision']};browser_index['operator'].append(row);result['rawRecords'].append(row);save();return data,f.name
def download(p,selector,name):
 with p.expect_download(timeout=15000) as d:click(p,selector)
 f=args.out/name;d.value.save_as(f);return f.read_bytes()
def import_bytes(p,name,body,expected=True):
 before=session_raw(p);p.locator('#replace-confirm').check(timeout=15000)
 with p.expect_file_chooser(timeout=15000) as fc:click(p,'#choose-import')
 fc.value.set_files({'name':name+'.json','mimeType':'application/json','buffer':body})
 if expected:p.wait_for_function('a=>window.__qaPeek(a[0])===a[1]',arg=[KEY,body.decode()],timeout=25000);idle(p)
 else:p.wait_for_function('()=>!document.querySelector("#replace-confirm").checked',timeout=15000)
 ck('trusted actual archive selection '+name,(session_raw(p)==body.decode()) if expected else session_raw(p)==before)
 return session_raw(p)
def shot(p,name,scroll=None):
 try:
  p.evaluate('document.fonts.ready')
  if scroll:p.locator(scroll).scroll_into_view_if_needed()
  else:p.evaluate('window.scrollTo(0,0)')
  p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
  p.screenshot(path=str(args.out/name),timeout=20000,animations='disabled')
  im=Image.open(args.out/name);d=diag(p)
  layout=p.evaluate("""()=>{const r=document.querySelector('#model').getBoundingClientRect(),b=document.querySelector('#metric-bar i').getBoundingClientRect();return {rootWidth:document.documentElement.clientWidth,rootScroll:document.documentElement.scrollWidth,bodyScroll:document.body.scrollWidth,scrollX,scrollY,dpr:devicePixelRatio,viewport:[innerWidth,innerHeight],focus:document.body.dataset.modelFocus==='true',canvas:{x:r.x,y:r.y,width:r.width,height:r.height},barWidth:b.width}}""")
  result['screens'].append({'file':name,'format':im.format,'width':im.width,'height':im.height,'sha256':sha((args.out/name).read_bytes()),'camera':d['camera'],'canvas':d['canvas'],'theme':d['theme'],'poseVisible':d['poseVisible'],'layout':layout,'actualFullViewportPng':True});im.verify();save()
 except Exception as e:result['captureFailures'].append({'file':name,'error':str(e)});save();print('CAPTURE FAILED '+name+': '+str(e),flush=True)
def unknown(p):
 d=diag(p);return d['authority']['session']['unknown'] and not d['authority']['writer'] and not d['poseVisible'] and d['actual'] is None and p.locator('#model').is_hidden() and p.locator('#overlay').is_hidden() and p.locator('#labels').is_hidden() and p.locator('#pairs tr').count()==0 and p.locator('#report-json').is_disabled() and p.locator('#report-csv').is_disabled() and p.locator('#export-raw').is_disabled() and p.locator('#export-forensic').is_disabled()
def unlock(p):p.wait_for_function('async k=>!(await navigator.locks.query()).held.some(x=>x.name===k)',arg=KEY,timeout=15000)
def lose(p):
 p.evaluate("""()=>{const gl=document.querySelector('#model').getContext('webgl2'),e=gl.getExtension('WEBGL_lose_context');if(!e)throw Error('Actual loss extension missing');window.__qaLoss=e;e.loseContext()}""")
 p.wait_for_function('()=>document.querySelector("#model").getContext("webgl2").isContextLost() && !window.__fineplacerInspection().authority.writer',timeout=20000)
def restore(p):
 p.evaluate('()=>window.__qaLoss.restoreContext()')
 p.wait_for_function('()=>!document.querySelector("#model").getContext("webgl2").isContextLost() && window.__fineplacerInspection().authority.healthy',timeout=30000)
def source_bytes(page,url,expected):
 responses=response_objects.get((page,origin+url),[]);assert responses,'Required exact response absent: '+url
 resp=responses[-1];body=resp.body();refetch=urlopen(origin+url).read();disk=(args.public/urlsplit(url).path.lstrip('/')).read_bytes()
 row={'url':resp.url,'status':resp.status,'browserBytes':len(body),'browserSHA256':sha(body),'refetchSHA256':sha(refetch),'diskSHA256':sha(disk)}
 result.setdefault('resourceIdentity',[]).append(row);save();ck('actual browser/refetch/disk resource exact '+url,resp.status==200 and body==refetch==disk==expected)
 return body
def theme_observation(page):
 return page.evaluate("""()=>{const c=document.querySelector('#model');return {theme:document.documentElement.dataset.theme,hook:c.hasAttribute('data-bts-3d'),palette:window.BTSViewer?.color(),computed:getComputedStyle(c).backgroundColor}}""")
def physical_invariants(page,down=False):
 d=diag(page)['actual'];ck('actual same original body parent identities and unscaled source',d['sourceDieBodyCount']==d['sourceCarrierBodyCount']==1 and d['dieId']=='BTS-08-04-SYN-DIE' and d['carrierId']=='BTS-08-04-SYN-CARRIER' and d['dieParent']=='placer_arm' and d['carrierParent']=='carrier_stage' and d['rootScale']==[1,1,1] and d['topology']=={'nodes':100,'meshes':97,'draws':97,'triangles':2900,'materials':10} and d['conductiveEdge'] is None and not d['physicalBond'] and not d['fullCollisionCertification'])
 ck('actual source nominal seating and positive base clearance',abs(d['carrierBodyBottomM']-d['insertTopM'])<1e-7 and d['tableBaseGapM']>.00049)
 if down:ck('actual lowered source 90 degree arm and nominal authored dry separation',abs(d['armRotationRad']-1.5707963267948966)<1e-7 and abs(d['opticsPositionM'][0]-.113)<1e-7 and abs(d['bodyGapM']-.0001)<1e-7 and d['annotatedGapM']>.000095 and d['teachingGripBottomM']>d['insertTopM'])
def terminal_return(p):
 for sel in ['#arm','#optics']:
  if (sel=='#arm' and snapshot(p)['armDown']) or (sel=='#optics' and snapshot(p)['opticsParked']):action(p,sel)
 if snapshot(p)['light']:action(p,'#light')
def verify_screens():
 rows={x['file']:x for x in result['screens']};ck('all required named actual PNGs exactly once, no failed captures',set(rows)==set(REQUIRED) and len(result['screens'])==len(REQUIRED) and not result['captureFailures'])
 for name in REQUIRED:
  r=rows[name];w,h=(390,844) if name in NARROW else (1600,1200);f=args.out/name
  with Image.open(f) as im:im.verify()
  ck('actual viewport image '+name,r['format']=='PNG' and r['width']==w and r['height']==h and r['sha256']==sha(f.read_bytes()) and r['layout']['dpr']==1 and r['actualFullViewportPng'] and r['poseVisible'])
 for name in METRIC+['macro-'+k+'.png' for k in MACROS]:
  r=rows[name];l=r['layout'];c=r['camera'];v=l['canvas'];width=1.45 if name in METRIC else MACROS[name.removeprefix('macro-').removesuffix('.png')]; bar=.1 if name in METRIC else (.001 if width==.008 else .002 if width==.016 else .01 if width==.16 else .05)
  ck('actual fixed metric camera and scale bar '+name,c['orthographic'] and abs(c['horizontalWidthM']-width)<1e-9 and c['zoom']==1 and l['focus'] and v['x']>=0 and v['y']>=0 and v['x']+v['width']<=1600 and v['y']+v['height']<=1200 and abs(r['canvas']['width']-v['width'])<=1 and abs(r['canvas']['height']-v['height'])<=1 and abs(l['barWidth']-bar/width*r['canvas']['clientWidth'])<=1)
 base=rows['metric-front.png'];ck('same actual common target and canvas across all five',all(rows[n]['camera']['target']==base['camera']['target'] and rows[n]['canvas']['width']==base['canvas']['width'] and rows[n]['canvas']['height']==base['canvas']['height'] for n in METRIC))
 for name,axis,sign in [('metric-front.png',2,1),('metric-rear.png',2,-1),('metric-left.png',0,-1),('metric-right.png',0,1)]:
  c=rows[name]['camera'];delta=[a-b for a,b in zip(c['position'],c['target'])];ck('actual cardinal direction '+name,abs(delta[axis]-1.7*sign)<1e-7 and all(abs(delta[i])<1e-7 for i in range(3) if i!=axis))
 ck('actual three-quarter camera',all(a>b for a,b in zip(rows['metric-overall.png']['camera']['position'],rows['metric-overall.png']['camera']['target'])))
 for n in NARROW:
  x=rows[n];l=x['layout'];ck('actual narrow strict drawable root/no horizontal scroll '+n,l['rootWidth']==l['rootScroll'] and l['bodyScroll']<=l['rootWidth'] and l['scrollX']==0 and l['focus']==('focus' in n) and x['theme']==('dark' if 'dark' in n else 'light'))
 for theme in ['light','dark']:ck('distinct actual narrow entry and focused model '+theme,rows['narrow-entry-'+theme+'.png']['sha256']!=rows['narrow-focus-'+theme+'.png']['sha256'])
try:
 with sync_playwright() as play:
  browser=play.chromium.launch(executable_path=args.chrome,headless=not args.headful,args=FLAGS)
  result['browser']=browser.version;browser_index['browser']=browser.version;save()
  # Negative source integrity cases in separate actual contexts.
  for key,(url,n,digest) in SOURCES.items():
   stage('same-length original source mutation '+key);original=(args.public/url.lstrip('/')).read_bytes();assert len(original)==n and sha(original)==digest;bad=bytearray(original);bad[len(bad)//2]^=1;overrides[url]=bytes(bad)
   neg=context(browser);p=page_new(neg);p.goto(origin+ENTRY,wait_until='domcontentloaded',timeout=60000);p.wait_for_function('()=>document.querySelector("#source-status").textContent.includes("digest mismatch")',timeout=30000)
   resp=response_objects[(p,origin+url)][-1];body=resp.body();(args.out/('negative-'+key+'.bin')).write_bytes(body);d=diag(p)
   ck('actual mutated exact length delivered and source refused without lease/write '+key,body==bad and resp.status==200 and not d['ready'] and d['authority'] is None and session_raw(p) is None and counts(p)['writes']==0 and p.locator('#model').is_hidden() and not p.evaluate('async k=>(await navigator.locks.query()).held.some(x=>x.name===k)',KEY))
   neg.close();overrides.clear()
  stage('actual real headful standard production entry and source/model bytes');main=context(browser);p=page_new(main);ready(p)
  cdp=main.new_cdp_session(p);result['observedArguments']=cdp.send('Browser.getBrowserCommandLine').get('arguments',[]);gpu=p.evaluate("""()=>{const gl=document.querySelector('#model').getContext('webgl2'),d=gl.getExtension('WEBGL_debug_renderer_info');return {version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(gl.RENDERER),actualRenderer:d?gl.getParameter(d.UNMASKED_RENDERER_WEBGL):null,lost:gl.isContextLost()}}""");result['actualWebGL']=gpu
  ck('actual headful WebGL2 SwiftShader and requested actual browser arguments',args.headful and not any(x.startswith('--headless') for x in result['observedArguments']) and 'WebGL 2.0' in gpu['version'] and 'SwiftShader' in (gpu['actualRenderer'] or '') and not gpu['lost'])
  source_bytes(p,ENTRY,(args.public/CURRENT.lstrip('/')/'index.html').read_bytes())
  for url,n,digest in SOURCES.values():
   original=(args.public/url.lstrip('/')).read_bytes();ck('actual published source exact original '+url,len(original)==n and sha(original)==digest);source_bytes(p,url,original)
  for rel in PROGRAM:source_bytes(p,CURRENT+rel,(args.public/urlsplit(CURRENT+rel).path.lstrip('/')).read_bytes())
  p.wait_for_function('()=>Array.from(document.querySelectorAll("#references img")).every(x=>x.complete&&x.naturalWidth>0)')
  for url in ['/scripts/theme.js?v=3','/styles/viewer-theme.css','/scripts/viewer-theme.js','/equipment/08-04/front.webp','/equipment/08-04/side.webp']:source_bytes(p,url,(args.public/urlsplit(url).path.lstrip('/')).read_bytes())
  p.evaluate('document.fonts.ready')
  for url in ['/fonts/bodoni/BodoniMT-Compressed.ttf','/fonts/tex-gyre-schola/texgyreschola-regular.otf','/fonts/tex-gyre-schola/texgyreschola-bold.otf','/fonts/twentieth-century/Twentieth-Century-Bold.ttf']:source_bytes(p,url,(args.public/url.lstrip('/')).read_bytes())
  result['actualFontFaceStatus']=p.evaluate('()=>Array.from(document.fonts).map(f=>({family:f.family,weight:f.weight,status:f.status}))');save()
  ck('actual four source font faces loaded',all(any(x['family'].strip('"')==name and x['status']=='loaded' and (x['weight']==weight or weight=='normal' and x['weight']=='400') for x in result['actualFontFaceStatus']) for name,weight in [('Bodoni','normal'),('Schola','normal'),('Schola','700'),('Century','700')]))
  for rel in ['three.module.js','three.core.js']:source_bytes(p,'/vendor/three/'+rel,(args.public/'vendor/three'/rel).read_bytes())
  # Historically Playwright Response.body strips exactly the one BOM for this JS.
  # Raw browser fetch arrayBuffer and same-URL independent HTTP remain unmodified.
  u='/vendor/three/OrbitControls.js';resp=response_objects[(p,origin+u)][-1];body=resp.body();disk=(args.public/u.lstrip('/')).read_bytes();external=urlopen(origin+u).read();array=bytes(p.evaluate('async u=>Array.from(new Uint8Array(await (await fetch(u)).arrayBuffer()))',origin+u))
  (args.out/'orbit-browser-response.bin').write_bytes(body);(args.out/'orbit-browser-arraybuffer.bin').write_bytes(array);(args.out/'orbit-independent.bin').write_bytes(external)
  result['orbitTransport']={'actualURL':resp.url,'status':resp.status,'rawSHA':sha(disk),'rawBytes':len(disk),'decodedSHA':sha(body),'decodedBytes':len(body),'arraySHA':sha(array),'arrayBytes':len(array)};save()
  ck('exact OrbitControls raw BOM and exact single-BOM CDP transport representation',resp.status==200 and len(disk)==38797 and sha(disk)=='6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48' and disk[:3]==b'\xef\xbb\xbf' and disk==external==array and len(body)==38794 and sha(body)=='a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991' and b'\xef\xbb\xbf'+body==disk)
  physical_invariants(p);result['themeLight']=theme_observation(p);ck('actual site viewer theme hook, light matte',result['themeLight']['hook'] and result['themeLight']['theme']=='light' and result['themeLight']['palette']=='#e8dfce' and result['themeLight']['computed']=='rgb(232, 223, 206)');result['commonStateRaw']=p.evaluate('()=>JSON.stringify(window.__fineplacerInspection().authority.session.record)');save()
  stage('actual fixed-scale model views and original source macros');click(p,'#focus');p.wait_for_function('()=>document.body.dataset.modelFocus==="true"')
  for name in ['front','rear','left','right','overall']:set_view(p,name);shot(p,'metric-'+name+'.png')
  for name in MACROS:set_view(p,name);shot(p,'macro-'+name+'.png')
  click(p,'#focus');set_view(p,'overall')
  stage('actual operator light, stage jog, stale callback intervention and original interlock')
  ray(p,'arm','lower-arm',['left','right','front'],accepted=False,authored=True)
  ray(p,'light','light',['overall','optics','stage'],accepted=True);shot(p,'unaligned-overlay-light.png','#overlay')
  ray(p,'x','jog',['overall','stage','front']);ck('actual first source X jog persisted integer input',snapshot(p)['input']['xNm']==121000)
  # Retain earlier real scheduled frame, hold the newly scheduled motion callback
  # while deliberately invoking the old callback. This is test instrumentation.
  p.evaluate('()=>{window.__qaOldFrame=window.__qaMotionFns[0];window.__qaHoldMotion=true}')
  ray(p,'y','jog',['overall','stage','front'],wait=False)
  p.wait_for_function('()=>window.__qaHeldMotion.length>0&&window.__fineplacerInspection().motion')
  motion_probe=p.evaluate("""()=>{const D=()=>window.__fineplacerInspection(),b=D(),calls=window.__qaWrites;window.__qaOldFrame(performance.now()+5000);const a=D();const current=window.__qaHeldMotion.shift();current.fn(-1);const n=D();return {before:b.actual,after:a.actual,negative:n.actual,motion:a.motion&&n.motion,rawBefore:b.authority.session.raw,rawAfter:n.authority.session.raw,writesBefore:calls,writesAfter:window.__qaWrites}}""")
  result['motionProbe']=motion_probe;save();(args.out/'actual-motion-token-instrumentation.json').write_text(json.dumps(evidence_value(motion_probe,'motionProbe'),indent=2,allow_nan=False));ck('actual old callback and negative timestamp inert against newer held motion',motion_probe['before']==motion_probe['after']==motion_probe['negative'] and motion_probe['motion'] and motion_probe['rawBefore']==motion_probe['rawAfter'] and motion_probe['writesBefore']==motion_probe['writesAfter'])
  p.wait_for_function('()=>window.__qaHeldMotion.length>0');p.evaluate('()=>{window.__qaHoldMotion=false;const q=window.__qaHeldMotion.splice(0);for(const t of q)t.fn(performance.now())}');idle(p)
  ck('actual exact newest Y jog endpoint and integer input',snapshot(p)['input']['yNm']==-54000 and not diag(p)['motion'])
  ray(p,'z','z',['stage','overall','z']);ck('actual positive clearance jog',snapshot(p)['clearanceUm']==3200);p.locator('#jog-sign').select_option('-1');ray(p,'z','z',['stage','overall','z']);ck('actual nominal clearance restored',snapshot(p)['clearanceUm']==3100);p.locator('#jog-sign').select_option('1')
  for k,value in [('x','120'),('y','-55'),('t','2')]:p.locator('#pose-'+k).fill(value)
  action(p,'#set-pose');action(p,'#align');ck('actual default registered input and positive source model',snapshot(p)['aligned'] and snapshot(p)['input']=={'xNm':120000,'yNm':-55000,'thetaMdeg':2000})
  before_theme=session_raw(p);click(p,'#theme');result['themeDark']=theme_observation(p);ck('actual dark viewer matte follows site, canonical unchanged',result['themeDark']['hook'] and result['themeDark']['theme']=='dark' and result['themeDark']['palette']=='#302f2d' and result['themeDark']['computed']=='rgb(48, 47, 45)' and session_raw(p)==before_theme);shot(p,'aligned-overlay-dark.png','#overlay');click(p,'#theme')
  ray(p,'light','light',['overall','stage','optics']);ray(p,'optics','park-optics',['overall','optics']);ray(p,'arm','lower-arm',['left','right','front'],authored=True);physical_invariants(p,True);shot(p,'dry-lowered-light.png')
  ck('actual restore interlock while original arm down',p.locator('#optics').is_disabled())
  action(p,'#record');trusted_raw,trusted_file=retain(p,'recorded-dry')
  body=download(p,'#report-json','trusted-dry-diagnostic.json');j=json.loads(body);ck('actual full original solver receipt E zero, four passes, no bond',j['receipt']==snapshot(p)['report'] and sum(x['status']=='geometric-pass' for x in j['live']['connections'])==4 and j['live']['connections'][-1]['overlapFraction']==0 and abs(j['live']['connections'][-1]['distanceUm']-120)<1e-8 and not j['physicalBond'] and j['conductiveEdge'] is None and not j['measuredElectricalContinuity'])
  browser_index['trustedReport']={'rawFile':trusted_file,'diagnosticFile':'trusted-dry-diagnostic.json','diagnosticSHA':sha(body)};save()
  csv=download(p,'#report-csv','trusted-dry-geometry.csv');ck('actual dry CSV explicit source/nonphysical flags',b'synthetic dry geometry,false,null,false,false' in csv and b'BTS-08-04-SYN-DIE,BTS-08-04-SYN-CARRIER' in csv and csv.count(b'\n')==6)
  ck('actual portable session raw download equals exact stored bytes',download(p,'#export-raw','trusted-session-export.json')==trusted_raw.encode())
  before=session_raw(p);p.locator('#alternate').check();ck('actual separate counterfactual 5/5 no state/body mutation','5/5 modeled passes' in p.locator('#alternate-result').text_content() and session_raw(p)==before);p.locator('#alternate').uncheck()
  click(p,'#theme');shot(p,'report-detail-dark.png','#scientific');click(p,'#theme')
  # Same-origin read-only writer exclusion and actual peer state observation.
  peer=page_new(main);ready(peer,False);ck('actual second same-origin page read-only and persisted raw',not diag(peer)['authority']['writer'] and session_raw(peer)==trusted_raw and diag(peer)['authority']['session']['raw']==trusted_raw and peer.locator('#record').is_disabled())
  stage('actual WebGL loss and stale callback while same body remains held');lose(p);held_raw,held_file=retain(p,'graphics-held');ev=json.loads(held_raw)['events'];ck('actual GL loss only host event, same report/custody',ev[-1]=={'type':'lost'} and json.loads(held_raw)['snapshot']['report']==json.loads(trusted_raw)['snapshot']['report'] and not diag(p)['poseVisible'])
  p.evaluate('()=>window.__qaOldFrame(performance.now()+5000)');ck('actual canceled callback after GL loss remains invisible/raw exact',not diag(p)['poseVisible'] and session_raw(p)==held_raw)
  unlock(peer);restore(p);ck('actual restore does not silently claim lease',not diag(p)['authority']['writer']);click(p,'#lease');p.wait_for_function('()=>window.__fineplacerInspection().authority.writer');action(p,'#recover');physical_invariants(p,True)
  ray(p,'arm','raise-arm',['overall','front','stage'],authored=True);ray(p,'optics','restore-optics',['overall','optics']);terminal_raw,terminal_file=retain(p,'terminal')
  peer.wait_for_function('raw=>window.__fineplacerInspection().authority.session.raw===raw',arg=terminal_raw)
  ck('actual same stored terminal record and peer still read-only',not diag(peer)['authority']['writer'] and session_raw(peer)==terminal_raw and diag(peer)['authority']['session']['raw']==terminal_raw)
  p.close();unlock(peer);click(peer,'#lease');peer.wait_for_function('()=>window.__fineplacerInspection().authority.writer');ck('actual successor exact terminal state',session_raw(peer)==terminal_raw);peer.close();main.close()
  # Independent fixture histories and runtime outputs via actual product model API in Chromium.
  stage('actual independent Chromium canonical replay and separate solver reports')
  fixture_path=args.public.parent/'tests/fixtures/equipment-08-04-portable.json';fx=json.loads(fixture_path.read_text());ck('exact original portable fixture bytes',sha(fixture_path.read_bytes())==browser_index['fixtureSHA256'])
  runtime_records={}
  for tag,directory,version in [('node22',args.runtime22,'v22.15.0'),('node24',args.runtime24,'v24.24.0')]:
   manifest=json.loads((directory/'runtime-manifest.json').read_text());ck('actual distinct pinned runtime fixture writer '+tag,manifest['runtime']==version and len(manifest['records'])==8 and manifest['fixtureSHA256']==browser_index['fixtureSHA256'])
   rows=[]
   for f in fx['records']:
    data=(directory/(f['name']+'.json')).read_bytes();ck('actual independent runtime file exact '+tag+' '+f['name'],data==f['raw'].encode() and sha(data)==f['sha256']);rows.append({'name':f['name'],'raw':data.decode()})
   runtime_records[tag]=rows
  c=context(browser);p=page_new(c);ready(p)
  cross=p.evaluate("""async a=>{const x=await import('/equipment-prototypes/08-04/current/identity.mjs'),s=await import('/equipment-prototypes/08-04/current/state.mjs'),science=await x.loadScience(),m=s.createModel(science.solver,science.reference);const output=a.fixtures.map(f=>{const r=m.parse(f.raw);return {name:f.name,raw:m.serialize(r.events),live:r.snapshot.report?JSON.stringify(m.diagnostic(r.snapshot.report)):null}});const peers=Object.entries(a.peers).flatMap(([runtime,list])=>list.map(f=>({runtime,name:f.name,raw:m.serialize(m.parse(f.raw).events)})));return {output,peers}}""",{'fixtures':fx['records'],'peers':runtime_records})
  for item in cross['output']:
   data=item['raw'].encode();f=next(x for x in fx['records'] if x['name']==item['name']);name='chromium-'+item['name']+'.json';(args.out/name).write_bytes(data);row={'name':item['name'],'file':name,'sha256':sha(data)};ck('actual Chromium independent exact canonical '+item['name'],data==f['raw'].encode() and sha(data)==f['sha256'])
   if item['live'] is not None:
    live_bytes=item['live'].encode();name='chromium-live-'+item['name']+'.json';(args.out/name).write_bytes(live_bytes);row.update(liveFile=name,liveSHA256=sha(live_bytes))
   browser_index['portable'].append(row);save()
  for item in cross['peers']:
   expected=next(x for x in fx['records'] if x['name']==item['name']);data=item['raw'].encode();name='chromium-replayed-'+item['runtime']+'-'+item['name']+'.json';(args.out/name).write_bytes(data);ck('actual Chrome receives independent '+item['runtime']+' '+item['name'],data==expected['raw'].encode());browser_index['peers'].append({'runtime':item['runtime'],'name':item['name'],'file':name,'sha256':sha(data)});save()
  c.close()
  # Real UI import/export from both Node runtimes, separately from API replay.
  for tag,directory,names in [('node22',args.runtime22,['defaultDry','arbitrary']),('node24',args.runtime24,['held','terminal'])]:
   for name in names:
    c=context(browser);p=page_new(c);ready(p);data=(directory/(name+'.json')).read_bytes();import_bytes(p,tag+'-'+name,data);out='ui-'+tag+'-'+name+'.json';actual=download(p,'#export-raw',out);ck('actual UI imported and exported independent '+tag+' '+name,actual==data);browser_index['imports'].append({'runtime':tag,'name':name,'file':out,'sha256':sha(actual)});save();c.close()
  # Stale trusted consent and cap-safe actual held return.
  stage('actual stale consent after in-page mutation and cap-safe held return')
  c=context(browser);p=page_new(c);ready(p);p.locator('#replace-confirm').check()
  with p.expect_file_chooser(timeout=15000) as choice:click(p,'#choose-import')
  action(p,'#light');prior=session_raw(p);choice.value.set_files({'name':'stale.json','mimeType':'application/json','buffer':(args.runtime22/'defaultDry.json').read_bytes()});p.wait_for_function('()=>!document.querySelector("#replace-confirm").checked');ck('actual stale pending file cannot replace active raw',session_raw(p)==prior)
  action(p,'#light');import_bytes(p,'nearcap',(args.runtime22/'nearcap.json').read_bytes());physical_invariants(p,True);ck('actual reserved nonterminal r156 cannot record',revision(p)==156 and p.locator('#record').is_disabled())
  lose(p);ck('actual cap loss r157',revision(p)==157 and snapshot(p)['hold']);restore(p);click(p,'#lease');p.wait_for_function('()=>window.__fineplacerInspection().authority.writer')
  ck('actual held cap recover disabled until ordered return',p.locator('#recover').is_disabled())
  action(p,'#return-step');action(p,'#return-step');action(p,'#recover');ck('actual terminal exact r160 after ordered held return',revision(p)==160 and not snapshot(p)['hold'] and not snapshot(p)['armDown'] and not snapshot(p)['opticsParked']);retain(p,'cap-terminal');c.close()
  # Real relevant getter denial and genuine peer area events.
  for change_mode in ['clear','key-change']:
   stage('actual denied localStorage getter on relevant trusted peer '+change_mode+'; other area ignored')
   c=context(browser);p=page_new(c);ready(p);action(p,'#light');exact=session_raw(p);peer=page_new(c);ready(peer,False)
   p.evaluate("""()=>{Object.defineProperty(window,'localStorage',{configurable:true,get(){throw Error('test-only denied localStorage getter')}})}""")
   # Same top-level browsing context iframe produces genuine sessionStorage event.
   p.evaluate("""async k=>{const f=document.createElement('iframe');f.src='/equipment-prototypes/08-04/current/model-manifest.json';f.style.display='none';document.body.append(f);await new Promise(r=>f.onload=r);f.contentWindow.sessionStorage.setItem(k,'other-area');}""",KEY)
   p.wait_for_function('k=>window.__qaEvents.some(e=>e.key===k&&e.trusted&&e.other)',arg=KEY)
   ck('actual trusted other storage area ignored despite denied getter '+change_mode,diag(p)['authority']['writer'] and session_raw(p)==exact and diag(p)['poseVisible'])
   own=counts(p)['writes']
   if change_mode=='clear':peer.evaluate('()=>window.__qaExternalClear()');expected=None;event_key=None
   else:expected=fx['records'][0]['raw'];event_key=KEY;peer.evaluate('a=>window.__qaExternalSet(a[0],a[1])',[KEY,expected])
   p.wait_for_function('()=>window.__fineplacerInspection().authority.session.unknown')
   ck('actual relevant trusted '+change_mode+' with denied getter revokes and hides without own write',unknown(p) and counts(p)['writes']==own and session_raw(p)==expected and any(x['trusted'] and x['local'] and x['key']==event_key for x in counts(p)['events']))
   unlock(peer);c.close()
  # Actual context loss + external clear while lost, then graphical restore.
  stage('actual graphics-lost and genuine clear followed by restoration remains unknown')
  c=context(browser);p=page_new(c);ready(p);action(p,'#light');lose(p);peer=page_new(c);ready(peer);own=counts(p)['writes'];peer.evaluate('()=>window.__qaExternalClear()');p.wait_for_function('()=>window.__fineplacerInspection().authority.session.unknown')
  p.evaluate('()=>window.__qaLoss.restoreContext()');p.wait_for_function('()=>!document.querySelector("#model").getContext("webgl2").isContextLost()',timeout=30000)
  ck('actual restored GL after external clear remains unknown and no own write',unknown(p) and counts(p)['writes']==own and session_raw(p) is None);c.close()
  # Active read-denial before export, same-tab external drift, quota followed by real clear.
  for mode in ['read-denied','same-tab-drift','quota-clear']:
   stage('actual export/storage fault '+mode);c=context(browser);p=page_new(c);ready(p);action(p,'#light');prior=session_raw(p);own=counts(p)['writes']
   if mode=='read-denied':
    p.evaluate('()=>window.__qaDenyRead=true');downloads_before=len(download_objects.get(p,[]));click(p,'#export-raw');p.wait_for_timeout(250);ck('actual live denied read blocks current download and projection',unknown(p) and counts(p)['writes']==own and session_raw(p)==prior and len(download_objects.get(p,[]))==downloads_before)
   elif mode=='same-tab-drift':
    p.evaluate('a=>window.__qaExternalSet(a[0],a[1])',[KEY,fx['records'][0]['raw']]);downloads_before=len(download_objects.get(p,[]));click(p,'#export-raw');p.wait_for_timeout(250);ck('actual same-tab drift blocks current export/known scene',unknown(p) and counts(p)['writes']==own and session_raw(p)==fx['records'][0]['raw'] and len(download_objects.get(p,[]))==downloads_before)
   else:
    p.evaluate('()=>window.__qaQuota=true');click(p,'#light');ck('actual quota refuses write with exact confirmed prior',session_raw(p)==prior and counts(p)['writes']==own and not diag(p)['authority']['writer'] and not diag(p)['authority']['session']['unknown']);ck('actual prior raw export still exact before clear',download(p,'#export-raw','quota-prior-export.json')==prior.encode())
    peer=page_new(c);ready(peer);peer.evaluate('()=>window.__qaExternalClear()');p.wait_for_function('()=>window.__fineplacerInspection().authority.session.unknown');ck('actual genuine clear after fault invalidates prior raw/export',unknown(p) and counts(p)['writes']==own and session_raw(p) is None)
   c.close()
  stage('actual initial denied storage read no fabricated current state')
  c=context(browser,deny_start=True);p=page_new(c);ready(p,False)
  ck('actual denied startup raw unknown model hidden no writer',unknown(p) and counts(p)['writes']==0 and not p.evaluate('async k=>(await navigator.locks.query()).held.some(x=>x.name===k)',KEY));c.close()
  # Actual original invalid string, UTF16LE bytes, separately confirmed repair.
  stage('actual known-invalid forensic and terminal repair');c=context(browser);p=page_new(c);p.goto(origin+CURRENT+'model-manifest.json')
  p.evaluate('k=>window.__qaExternalSet(k,String.fromCharCode(120,0,0xd800,13,10))',KEY);ready(p);ck('actual known invalid raw no model but exact forensic export',diag(p)['authority']['session']['invalid'] and not diag(p)['poseVisible'] and p.locator('#replace-confirm').is_disabled())
  body=download(p,'#export-forensic','known-invalid-utf16le.bin');ck('actual NUL and unpaired surrogate forensic exact code units',body==bytes([120,0,0,0,0,216,13,0,10,0]));p.locator('#replace-confirm').check();click(p,'#new-session');p.wait_for_function('()=>!window.__fineplacerInspection().authority.session.invalid');ck('actual separate repair creates exact empty journal',session_raw(p)==fx['records'][0]['raw']);c.close()
  stage('actual narrow themed page and distinct model focused views');n=context(browser,{'width':390,'height':844});p=page_new(n);ready(p);shot(p,'narrow-entry-light.png');click(p,'#focus');p.wait_for_function('()=>document.body.dataset.modelFocus==="true"');shot(p,'narrow-focus-light.png');click(p,'#focus');click(p,'#theme');shot(p,'narrow-entry-dark.png');click(p,'#focus');p.wait_for_function('()=>document.body.dataset.modelFocus==="true"');shot(p,'narrow-focus-dark.png');n.close()
  verify_screens();ck('all actual canonical browser evidence counts',len(browser_index['portable'])==8 and len(browser_index['peers'])==16 and len(browser_index['imports'])==4 and len(browser_index['operator'])>=4)
  ck('actual no uncaught application errors',not result['errors']);ck('actual loopback only',not result['externalRequests'])
  failures=[x for x in result['requests'] if x['status']>=400 and urlsplit(x['url']).path!='/favicon.ico'];result['httpFailures']=[x for x in result['requests'] if x['status']>=400];save();ck('actual no failed required HTTP resource',not failures);ck('evidence serialization preserves finite typed observations without anomalies',not result['serializationAnomalies'])
  browser.close();stage('complete');save()
except Exception as e:
 result['failure']={'type':type(e).__name__,'error':str(e),'traceback':traceback.format_exc()};save();raise
finally:
 overrides.clear();server.shutdown()
