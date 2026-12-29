"""Isolated actual production-dist browser proof. No native, XR, physical or deployed acceptance."""
import argparse, base64, hashlib, json, math, pathlib, threading, traceback
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
from urllib.request import urlopen
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops
P=argparse.ArgumentParser()
for k in ['public','out','runtime22','runtime24']:P.add_argument('--'+k,type=pathlib.Path,required=True)
P.add_argument('--chrome',required=True);P.add_argument('--headful',action='store_true');args=P.parse_args();args.out.mkdir(parents=True,exist_ok=True)
CURRENT='/equipment-prototypes/08-06/current/';ENTRY=CURRENT+'index.html?evidence=1';KEY='bts.instrument.08-06.synthetic-pull.v1'
SOURCES={
 'geometry':('/equipment/08-06/dage-4000.glb',41868,'7882fdb4adf044d6726c329ce631fc5a75a9409e23ab4820938303f7304dd88e'),
 'solver':('/equipment/08-06/pull.mjs',4517,'38af247d4c4b2e09a27e0c872736676f22f4a718ef5c310584d4f4cf0a612250'),
 'reference':('/equipment/08-06/reference-plan.json',756,'73c4d04b6f9f9e2ff7115a7ce75bb2f0041568af515ffc92091408af6da220b1'),
 'manifest':('/equipment/08-06/vr-station.json',2408,'1110e1f0613a1e449a0e9e2158dfe9bebc0697919c8d37efe47abde5ea770b01'),
 'example':('/equipment/08-06/example-event.json',2155,'d8ae0f57b384e4b3580413f474259c0f66b4f050f9779a3479c294bdacb9ad27'),
 'schema':('/equipment/08-06/output-schema.json',813,'19bf47f3560299b6575dd4b21ec4ebe64a534ffaa48fc6ba148b6103df6916e1')}
PROGRAM=['app.mjs?viewer-theme=1','identity.mjs','state.mjs','controller.mjs','rig.mjs','labels.mjs','station.css']
FLAGS=['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--force-device-scale-factor=1']
METRIC=['metric-front.png','metric-rear.png','metric-left.png','metric-right.png','metric-overall.png']
MACROS={'microscope':(.38,.05),'hook':(.28,.05),'stage':(.34,.05),'left-control':(.21,.02),'right-control':(.21,.02),'coupon':(.10,.01),'link':(.04,.005)}
NARROW=['narrow-entry-light.png','narrow-focus-light.png','narrow-entry-dark.png','narrow-focus-dark.png']
NARROW_DETAIL=['narrow-focus-'+part+'-'+theme+'.png' for theme in ['light','dark'] for part in ['microscope','hook','coupon','link']]
MICRO_COMPARE=['macro-coupon.png','after-coupon.png','rest-coupon.png','reseated-coupon.png']+[n for n in NARROW_DETAIL if '-coupon-' in n]
LABEL_NAMES={'seat':'Source seat','tray':'Virtual rest*','hook':'Virtual hook','run':'Replay*','previous':'Previous link*','next':'Next link*','focus':'Inspect link*','B1':'B1 · P1/P2','B2':'B2 · P3/P4','B3':'B3 · P5/P6'}
OPS=['rest-stage.png','engaged-hook.png','after-coupon.png','after-link.png','report-detail-dark.png','report-detail-light.png','rest-coupon.png','reseated-coupon.png']
NARROW_CHART=['narrow-chart-light.png','narrow-chart-dark.png']
CHARTS=['report-detail-light.png','report-detail-dark.png']+NARROW_CHART
REQUIRED=METRIC+['macro-'+k+'.png' for k in MACROS]+OPS+NARROW+NARROW_DETAIL+NARROW_CHART
overrides={}
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  p=urlsplit(self.path).path
  if p in overrides:
   payload=overrides[p];self.send_response(200);self.send_header('Content-Type',self.guess_type(p));self.send_header('Content-Length',str(len(payload)));self.end_headers();self.wfile.write(payload);return
  super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(args.public.resolve())));threading.Thread(target=server.serve_forever,daemon=True).start();origin='http://127.0.0.1:'+str(server.server_port)
result={'scope':'actual isolated standard production dist, not published or native/physical','checks':[],'requests':[],'requestFailures':[],'externalRequests':[],'errors':[],'warnings':[],'screens':[],'captureFailures':[],'rayHits':[],'rawRecords':[],'downloads':[],'serializationAnomalies':[],'labelChecks':[],'microPixelComparisons':[],'chartProofs':[],'custodyProofs':[],'waitingStage':'initial','physicalHeadset':False,'nativePalace':False,'measuredHardware':False,'headfulRequested':args.headful,'requestedArguments':FLAGS}
response_objects={};download_objects={}
browser_index={'fixtureSHA256':'0d041358d154ddbcd2baeab69af4c794b180d433be1b4f82204800a9becd18c7','portable':[],'peers':[],'imports':[],'operator':[],'capStages':[],'custody':[]}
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
def diag(page):return page.evaluate('window.__dageInspection?.()')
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
def context(browser,viewport=None,deny_start=False,gate_lease=False):
 c=browser.new_context(viewport=viewport or {'width':1600,'height':1200},device_scale_factor=1,color_scheme='light',accept_downloads=True)
 c.add_init_script("""(()=>{
 const K='bts.instrument.08-06.synthetic-pull.v1',area=window.localStorage,origGet=Storage.prototype.getItem,origSet=Storage.prototype.setItem,origClear=Storage.prototype.clear;
 window.__qaReads=0;window.__qaWrites=0;window.__qaAttempts=0;window.__qaEvents=[];window.__qaQuota=false;window.__qaDenyRead=DENY_START_TOKEN;
 window.__qaPeek=k=>origGet.call(area,k);window.__qaExternalSet=(k,v)=>origSet.call(area,k,v);window.__qaExternalClear=()=>origClear.call(area);
 Storage.prototype.getItem=function(k){if(this===area&&k===K){window.__qaReads++;if(window.__qaDenyRead)throw Error('test-only read denial')}return origGet.call(this,k)};
 Storage.prototype.setItem=function(k,v){if(this===area&&k===K){window.__qaAttempts++;if(window.__qaQuota)throw new DOMException('test-only quota','QuotaExceededError');const ret=origSet.call(this,k,v);window.__qaWrites++;return ret}return origSet.call(this,k,v)};
 window.__qaSuppressStorage=false;window.__qaGLEvents=[];window.__qaBlobModules=[];
 // Evidence-only interception of the genuine existing viewer attach/render.
 // The original themed attach and original render each execute exactly once.
 // Only a reference to actual successfully-rendered scene/camera is retained.
 let viewer;const observedRenderers=new WeakSet();window.__qaActualFrame=null;window.__qaRenderSequence=0;
 Object.defineProperty(window,'BTSViewer',{configurable:true,get:()=>viewer,set(value){if(!value?.attach){viewer=value;return}
  viewer=Object.freeze({...value,attach(renderer){const r=value.attach(renderer);if(r.domElement?.id==='model'&&!observedRenderers.has(r)){
   observedRenderers.add(r);const actualRender=r.render.bind(r);r.render=(scene,camera)=>{const result=actualRender(scene,camera);window.__qaActualFrame={scene,camera,sequence:++window.__qaRenderSequence};return result};
  }return r}})}
 });
 // Observe actual Canvas2D glyph metrics immediately before the identical
 // original fillText call; the prior fillRect marks current full plot frame.
 const nativeRect=CanvasRenderingContext2D.prototype.fillRect,nativeText=CanvasRenderingContext2D.prototype.fillText,nativeArc=CanvasRenderingContext2D.prototype.arc;
 window.__qaPlotFrame=null;window.__qaPlotSeq=0;
 CanvasRenderingContext2D.prototype.fillRect=function(x,y,w,h){if(this.canvas.id!=='plot')return nativeRect.apply(this,arguments);const t=this.getTransform();if(x===0&&y===0&&t.b===0&&t.c===0&&t.e===0&&t.f===0&&Math.abs(w*t.a-this.canvas.width)<1e-7&&Math.abs(h*t.d-this.canvas.height)<1e-7)window.__qaPlotFrame={sequence:++window.__qaPlotSeq,width:w,height:h,backing:[this.canvas.width,this.canvas.height],transform:[t.a,t.b,t.c,t.d,t.e,t.f],background:this.fillStyle,texts:[],arcs:[]};return nativeRect.apply(this,arguments)};
 CanvasRenderingContext2D.prototype.fillText=function(text,x,y){if(this.canvas.id==='plot'&&window.__qaPlotFrame){
  const m=this.measureText(text),t=this.getTransform();window.__qaPlotFrame.texts.push({text:String(text),x,y,font:this.font,align:this.textAlign,baseline:this.textBaseline,direction:this.direction,ink:this.fillStyle,transform:[t.a,t.b,t.c,t.d,t.e,t.f],metrics:{width:m.width,left:m.actualBoundingBoxLeft,right:m.actualBoundingBoxRight,ascent:m.actualBoundingBoxAscent,descent:m.actualBoundingBoxDescent}})
 }return nativeText.apply(this,arguments)};
 CanvasRenderingContext2D.prototype.arc=function(x,y,r,start,end){if(this.canvas.id==='plot'&&window.__qaPlotFrame)window.__qaPlotFrame.arcs.push({x,y,r,start,end});return nativeArc.apply(this,arguments)};

 window.addEventListener('storage',e=>{const relevant=e.isTrusted&&e.storageArea===area&&(e.key===K||e.key===null),suppressed=relevant&&window.__qaSuppressStorage;window.__qaEvents.push({key:e.key,clear:e.newValue===null,trusted:e.isTrusted,local:e.storageArea===area,other:e.storageArea!==area,length:e.newValue?.length??null,suppressed});if(suppressed)e.stopImmediatePropagation()},true);
 for(const type of ['webglcontextlost','webglcontextrestored'])document.addEventListener(type,e=>{if(e.target.id==='model')window.__qaGLEvents.push({type,trusted:e.isTrusted,actualLost:e.target.getContext('webgl2').isContextLost()})},true);
 const nativeCreate=URL.createObjectURL.bind(URL);URL.createObjectURL=blob=>{const u=nativeCreate(blob);if(blob.type==='text/javascript'){const event={url:u,size:blob.size,type:blob.type};window.__qaBlobModules.push(event);blob.arrayBuffer().then(b=>crypto.subtle.digest('SHA-256',b)).then(b=>event.sha256=Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join(''))}return u};
 window.__qaGateLease=GATE_LEASE_TOKEN;window.__qaLeaseCallbacks=[];const lockRequest=LockManager.prototype.request;
 LockManager.prototype.request=function(name,opts,fn){return lockRequest.call(this,name,opts,async lock=>{if(name===K&&lock&&window.__qaGateLease)await new Promise(resolve=>window.__qaLeaseCallbacks.push(resolve));return fn(lock)})};
 const nativeRAF=window.requestAnimationFrame.bind(window);window.__qaMotionFns=[];window.__qaHeldMotion=[];window.__qaHoldMotion=false;window.__qaTraceFns=[];window.__qaHeldTrace=[];window.__qaHoldTrace=false;
 window.requestAnimationFrame=fn=>{const source=Function.prototype.toString.call(fn),motion=fn.name==='frame'&&source.includes('motion!==token'),trace=fn.name==='traceFrame'&&source.includes('playback!==token');if(motion)window.__qaMotionFns.push(fn);if(trace)window.__qaTraceFns.push(fn);return nativeRAF(ts=>{if(motion&&window.__qaHoldMotion){window.__qaHeldMotion.push({fn,ts});return}if(trace&&window.__qaHoldTrace){window.__qaHeldTrace.push({fn,ts});return}fn(ts)})};
 })()""".replace("DENY_START_TOKEN","true" if deny_start else "false").replace("GATE_LEASE_TOKEN","true" if gate_lease else "false"))
 return c
def page_new(c):
 p=c.new_page();monitor(p);return p
def ready(p,writer=True):
 p.goto(origin+ENTRY,wait_until='domcontentloaded',timeout=60000)
 p.wait_for_function('()=>window.__dageInspection?.().ready===true && !!window.__dageInspection().authority',timeout=45000)
 if writer:p.wait_for_function('()=>window.__dageInspection().authority.writer===true',timeout=45000)
def idle(p):p.wait_for_function('()=>!window.__dageInspection().motion',timeout=12000)
def click(p,sel):p.locator(sel).click(timeout=15000)
def action(p,sel,accepted=True,wait=True):
 before=session_raw(p);click(p,sel)
 if wait:idle(p)
 after=session_raw(p);ck('trusted accessible '+sel,(after!=before)==accepted);return after
def set_view(p,name):
 click(p,'[data-view="'+name+'"]');p.locator('#model').scroll_into_view_if_needed();p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
def ray(p,kind,wanted,views,accepted=True,wait=True,mesh_prefix=None):
 stage('actual ray '+kind+' '+str(wanted));tries=[]
 for view in views:
  set_view(p,view);d=diag(p);target=d['targets'].get(kind);tries.append({'view':view,'targets':list(d['targets'])})
  if target:
   before=session_raw(p);p.mouse.click(target['x'],target['y'])
   if wait:idle(p)
   d=diag(p);hit=d['lastRay'];result['rayHits'].append({'view':view,'target':target,'lastRay':hit,'tries':tries});save()
   ck('actual whole-rig first-hit '+kind+' '+str(wanted),hit and hit['hit']['kind']==kind and (hit['action']['type'] if hit['action'] else None)==wanted and hit['accepted']==accepted and (session_raw(p)!=before)==(accepted and wanted is not None) and (not mesh_prefix or hit['hit']['name'].startswith(mesh_prefix)) and (wanted is not None or hit.get('viewOnly') is True));return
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
def actual_label_dom(p):
 return p.evaluate("""()=>{const d=window.__dageInspection(),c=document.querySelector('#model'),layer=document.querySelector('#labels'),r=c.getBoundingClientRect(),relative=e=>{const b=e.getBoundingClientRect();return {left:b.left-r.left,top:b.top-r.top,right:b.right-r.left,bottom:b.bottom-r.top}},pointer=e=>getComputedStyle(e).pointerEvents;return {hidden:layer.hidden,layout:d.labelLayout,targets:d.targets,visible:[...layer.querySelectorAll('span:not([hidden])')].map(e=>({kind:e.dataset.anchor,text:e.textContent,...relative(e),pointer:pointer(e),visible:!!e.getClientRects().length})),reserved:[relative(document.querySelector('#view-caption')),relative(document.querySelector('#metric-bar'))],layerPointer:pointer(layer),svgPointer:pointer(layer.querySelector('svg')),lines:[...layer.querySelectorAll('line')].map(e=>({x1:Number(e.getAttribute('x1')),y1:Number(e.getAttribute('y1')),x2:Number(e.getAttribute('x2')),y2:Number(e.getAttribute('y2')),pointer:pointer(e)})),hitElements:Object.entries(d.targets).map(([kind,t])=>({kind,element:document.elementFromPoint(t.x,t.y)===c,within:t.x>=0&&t.y>=0&&t.x<innerWidth&&t.y<innerHeight}))}} """)
def rectangles_overlap(a,b,gap=0):
 return a['left']<b['right']+gap and a['right']+gap>b['left'] and a['top']<b['bottom']+gap and a['bottom']+gap>b['top']
def centroid_rect(x,y,pad=4):return {'left':x-pad,'right':x+pad,'top':y-pad,'bottom':y+pad}
def rect_equal(a,b):return all(abs(a[k]-b[k])<.02 for k in ['left','top','right','bottom'])
def measured_inside_placement(a,b):return abs(a['left']-b['left'])<.02 and abs(a['top']-b['top'])<.02 and 0<=b['right']-a['right']<1 and 0<=b['bottom']-a['bottom']<1
def check_labels(row):
 name=row['file'];data=row['labels'];layout=data['layout'];visible=data['visible'];targets=data['targets'];box=row['layout']['canvas']
 assert layout is not None,name
 kinds=[x['kind'] for x in visible];eligible=layout['eligible'];placements=layout['placements']
 expected=[k for k in targets if k in LABEL_NAMES and (not layout['micro'] or k==row['selected'])]
 result['labelChecks'].append({'file':name,'actualDOM':data,'expectedEligible':expected});save()
 ck('actual eligible labels retained '+name,not data['hidden'] and set(kinds)==set(eligible)==set(expected)==set(x['kind'] for x in placements) and len(kinds)==len(set(kinds)) and not layout['omitted'])
 ck('actual label names and visible measured rectangles '+name,all(x['visible'] and x['text']==LABEL_NAMES[x['kind']] and x['left']>=0 and x['top']>=0 and x['right']<=box['width'] and x['bottom']<=box['height'] and rect_equal(x,next(z for z in layout['visible'] if z['kind']==x['kind'])) for x in visible))
 ck('actual disjoint tags, scale, and eligible source anchors '+name,all(not rectangles_overlap(a,b,3) for i,a in enumerate(visible) for b in visible[:i]) and all(not rectangles_overlap(a,b,3) for a in visible for b in data['reserved']) and all(not rectangles_overlap(a,centroid_rect(targets[k]['localX'],targets[k]['localY']),3) for a in visible for k in eligible))
 ck('actual overlay pointer-transparent and first-surface source anchors '+name,data['layerPointer']==data['svgPointer']=='none' and all(x['pointer']=='none' for x in visible+data['lines']) and all(x['element'] for x in data['hitElements'] if x['within'] and x['kind'] in eligible) and all(abs(x['anchorX']-targets[x['kind']]['localX'])<1e-7 and abs(x['anchorY']-targets[x['kind']]['localY'])<1e-7 for x in placements))
 if layout['micro']:
  group=layout['featureGroup'];ck('actual selected source identity in detail margin and no overlapping feature annotation '+name,group is not None and kinds==[row['selected']] and visible[0]['top']<=10 and not data['lines'] and placements[0]['leader'] is None and all(not rectangles_overlap(a,b,3) for a in visible for b in [group['bounds']]+group['features']))
  ck('actual projected source pad/wire mesh identities '+name,len(group['features']) in (18,21) and len([x for x in group['features'] if x['name'].startswith('Pad_')])==6)
 else:
  ck('actual leader paths originate at real source anchors '+name,len(data['lines'])==len(placements) and all(any(all(abs(line[k]-place['leader'][k])<1e-7 for k in ['x1','y1','x2','y2']) for line in data['lines']) and abs(place['leader']['x1']-place['anchorX'])<1e-7 and abs(place['leader']['y1']-place['anchorY'])<1e-7 and measured_inside_placement(next(x for x in visible if x['kind']==place['kind']),place) for place in placements))
 if name in NARROW:
  ck('actual narrow top rail preserves stage/run/link area '+name,layout['rail'] and {'seat','hook','run'}<=set(kinds) and all(x['bottom']<min(targets[k]['localY'] for k in ['seat','run','B1','B2','B3'] if k in targets)-6 for x in visible))
def micro_compare(p,name):
 row=next(x for x in result['screens'] if x['file']==name);data=row['labels'];group=data['layout']['featureGroup'];rect=row['layout']['canvas'];before=session_raw(p);writes=counts(p)['writes'];off_name=name.replace('.png','-labels-off.png')
 p.locator('#show-labels').uncheck(timeout=15000);p.evaluate('window.scrollTo(0,0)');p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
 d=diag(p);off=actual_label_dom(p);rect_off=p.evaluate("""()=>{const r=document.querySelector('#model').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}}""")
 p.screenshot(path=str(args.out/off_name),timeout=20000,animations='disabled')
 ck('actual trusted labels off, unchanged camera/canvas/state '+name,off['hidden'] and off['layout'] is None and d['camera']==row['camera'] and rect_off==rect and session_raw(p)==before and counts(p)['writes']==writes)
 def pixel_box(b,pad=2):return (math.floor(rect['x']+b['left'])-pad,math.floor(rect['y']+b['top'])-pad,math.ceil(rect['x']+b['right'])+pad,math.ceil(rect['y']+b['bottom'])+pad)
 with Image.open(args.out/name) as a0,Image.open(args.out/off_name) as b0:
  a=a0.convert('RGB');b=b0.convert('RGB');bounds=pixel_box(group['bounds']);size=a.size
  assert a.size==b.size and 0<=bounds[0]<bounds[2]<=size[0] and 0<=bounds[1]<bounds[3]<=size[1],(name,bounds,size)
  crop_a=a.crop(bounds);crop_b=b.crop(bounds);changed=ImageChops.difference(crop_a,crop_b).getbbox()
  assert len(data['visible'])==1,(name,data['visible']);tag_box=pixel_box(data['visible'][0],0);tag_changed=ImageChops.difference(a.crop(tag_box),b.crop(tag_box)).getbbox()
  evidence={'name':name,'labelOffFile':off_name,'labelOffSHA256':sha((args.out/off_name).read_bytes()),'labelOnSHA256':row['sha256'],'size':list(size),'projectedFeatureRect':list(bounds),'featurePixelsChanged':changed is not None,'featureOnSHA256':sha(crop_a.tobytes()),'featureOffSHA256':sha(crop_b.tobytes()),'tagPixelsChanged':tag_changed is not None,'featureCount':len(group['features']),'sourceFeatureRects':group['features'],'scope':'Actual composed RGB crop unchanged by labels; separate visual inspection must establish visible features, not pixel ownership or physical scale.'}
  result['microPixelComparisons'].append(evidence);save();ck('actual source coupon projected feature crop unaffected by tag '+name,changed is None and tag_changed is not None)
 p.locator('#show-labels').check(timeout=15000)
def shot(p,name,scroll=None,capture_labels=True):
 try:
  p.evaluate('document.fonts.ready')
  if scroll:p.locator(scroll).scroll_into_view_if_needed()
  else:p.evaluate('window.scrollTo(0,0)')
  p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
  p.screenshot(path=str(args.out/name),timeout=20000,animations='disabled')
  with Image.open(args.out/name) as im:
   d=diag(p);layout=p.evaluate("""()=>{const r=document.querySelector('#model').getBoundingClientRect(),b=document.querySelector('#metric-bar i').getBoundingClientRect();return {rootWidth:document.documentElement.clientWidth,rootScroll:document.documentElement.scrollWidth,bodyScroll:document.body.scrollWidth,scrollX,scrollY,dpr:devicePixelRatio,viewport:[innerWidth,innerHeight],focus:document.body.dataset.modelFocus==='true',canvas:{x:r.x,y:r.y,width:r.width,height:r.height},barWidth:b.width}}""")
   result['screens'].append({'file':name,'format':im.format,'width':im.width,'height':im.height,'sha256':sha((args.out/name).read_bytes()),'camera':d['camera'],'canvas':d['canvas'],'selected':d['authority']['session']['snapshot']['selected'],'theme':d['theme'],'poseVisible':d['poseVisible'],'layout':layout,'labels':actual_label_dom(p) if capture_labels else None,'actualFullViewportPng':True});im.verify();save()
 except Exception as e:result['captureFailures'].append({'file':name,'error':str(e)});save();raise
def unknown(p):
 d=diag(p);return d['authority']['session']['unknown'] and not d['authority']['writer'] and d['authority']['session']['raw'] is None and d['authority']['session']['snapshot'] is None and not d['poseVisible'] and d['actual'] is None and all(p.locator('#'+k).is_hidden() for k in ['model','plot','labels']) and p.locator('#bonds tr').count()==0 and p.locator('#samples tr').count()==0 and all(p.locator('#'+k).is_disabled() for k in ['report-json','report-csv','export-raw','export-forensic','lease']) and d['lastRay'] is None and d['lastAction'] is None and not d['motion'] and d['playback'] is None
def unlock(p):p.wait_for_function('async k=>!(await navigator.locks.query()).held.some(x=>x.name===k)',arg=KEY,timeout=15000)
def lose(p):
 p.evaluate("""()=>{const gl=document.querySelector('#model').getContext('webgl2'),e=gl.getExtension('WEBGL_lose_context');if(!e)throw Error('Actual loss extension missing');window.__qaLoss=e;e.loseContext()}""")
 p.wait_for_function('()=>document.querySelector("#model").getContext("webgl2").isContextLost()&&!window.__dageInspection().authority.writer&&window.__qaGLEvents.some(e=>e.type==="webglcontextlost"&&e.trusted&&e.actualLost)',timeout=20000)
def restore(p,known=True):
 p.evaluate('()=>window.__qaLoss.restoreContext()')
 p.wait_for_function('()=>!document.querySelector("#model").getContext("webgl2").isContextLost()&&window.__qaGLEvents.some(e=>e.type==="webglcontextrestored"&&e.trusted&&!e.actualLost)',timeout=30000)
 if known:p.wait_for_function('()=>window.__dageInspection().authority.healthy',timeout=15000)
 else:p.wait_for_function('()=>window.__dageInspection().authority.session.unknown',timeout=15000)
def wait_writer(p):p.wait_for_function('()=>window.__dageInspection().authority.writer',timeout=20000)
def wait_peer(p):p.wait_for_function('()=>window.__dageInspection().authority.healthy&&!window.__dageInspection().authority.waiting',timeout=20000)
def source_bytes(page,url,expected):
 responses=response_objects.get((page,origin+url),[]);assert responses,'Required exact response absent: '+url
 resp=responses[-1];body=resp.body()
 with urlopen(origin+url) as r:refetch=r.read();status=r.status
 disk=(args.public/urlsplit(url).path.lstrip('/')).read_bytes()
 row={'url':resp.url,'status':resp.status,'refetchStatus':status,'browserBytes':len(body),'browserSHA256':sha(body),'refetchSHA256':sha(refetch),'diskSHA256':sha(disk)}
 result.setdefault('resourceIdentity',[]).append(row);save();ck('actual browser/refetch/disk resource exact '+url,resp.status==200 and status==200 and body==refetch==disk==expected)
 return body
def theme_observation(page):
 return page.evaluate("""()=>{const c=document.querySelector('#model');return {theme:document.documentElement.dataset.theme,hook:c.hasAttribute('data-bts-3d'),palette:window.BTSViewer?.color(),computed:getComputedStyle(c).backgroundColor}}""")
def fixture_invariants(page,selected=None,engaged=None,seated=None,target=None):
 d=diag(page)['actual'];s=snapshot(page);selected=selected or s['selected'];engaged=s['engaged'] if engaged is None else engaged;seated=s['seated'] if seated is None else seated
 result.setdefault('sourcePoses',[]).append({'selected':selected,'engaged':engaged,'seated':seated,'target':target,'actual':d});save()
 ck('actual same original specimen and source topology',d['bodyCount']==1 and d['sampleId']=='BTS-WIRE-COUPON-A' and d['specimenParent']=='Stage_X' and d['boardParent']=='Specimen' and d['rootScale']==[1,1,1] and d['topology']=={'nodes':105,'meshes':15,'draws':98,'triangles':19232,'materials':23,'sourceNormals':False} and d['sourceSHA256']==SOURCES['geometry'][2] and d['sourceEnvelope']['envelopeM']==[.425,.67,.73] and not any(d[k] for k in ['measured','physicalContactModeled','clearanceCertified','materialModified','conductiveEdgeCreated']))
 ck('actual original same-body links and fragments only target',d['fixtureRevision']==(1 if target else 0) and len(d['connections'])==3 and all(x['parent']=='Specimen' and len(x['pads'])==2 and x['intactVisible']==(x['id']!=target) and x['fragmentsVisible']==[x['id']==target]*2 for x in d['connections']))
 ck('actual same custody pose and parked/engaged source hook projection',s['selected']==selected and s['engaged']==engaged and s['seated']==seated and abs(d['hookOffsetM']-(-.024 if engaged else 0))<1e-7 and abs(d['boardBottomM']-(d['seatTopM'] if seated else d['restTopM']))<1e-7 and (seated or abs(d['boardCenterM'][0])<1e-7 and abs(d['boardCenterM'][2]-.215)<1e-7))
 if seated:ck('actual exact selected stage source displacement',abs(d['stageOffsetM']-{'B1':.015,'B2':0,'B3':-.015}[selected])<1e-7)
 if engaged:ck('actual authored illustrative overlap, explicitly not clearance/contact',abs(d['tipToOriginalLoopAABBVerticalGapM']+.004323652809054723)<1e-7 and all(abs(a-b)<1e-7 for a,b in zip(d['illustrativeHookLoopAABBOverlapM'],[.0009,.004323652809054723,.0059986832980505195])))
 else:ck('actual parked original illustrative positive AABB separation',abs(d['tipToOriginalLoopAABBVerticalGapM']-(.01967634719094527 if seated else .16267634719094527))<1e-7 and d['illustrativeHookLoopAABBOverlapM'] is None)
def chart_proof(p,name):
 # Exactly one passive native PNG export of the already-drawn source canvas.
 # No extra draw, no getImageData, no context option or console filtering.
 # The independent Pillow crops use actual current TextMetrics and native bytes.
 screen=next(x for x in result['screens'] if x['file']==name)
 raw=session_raw(p);writes=counts(p)['writes'];observ=p.evaluate("""()=>{const c=document.querySelector('#plot'),r=c.getBoundingClientRect(),f=window.__qaPlotFrame,style=getComputedStyle(c);
 return {frame:f,rect:{x:r.x,y:r.y,width:r.width,height:r.height},contentRect:{x:r.x+parseFloat(style.borderLeftWidth),y:r.y+parseFloat(style.borderTopWidth),width:r.width-parseFloat(style.borderLeftWidth)-parseFloat(style.borderRightWidth),height:r.height-parseFloat(style.borderTopWidth)-parseFloat(style.borderBottomWidth)},actualCanvas:{width:c.width,height:c.height},client:[c.clientWidth,c.clientHeight],actualView:[innerWidth,innerHeight],devicePixelRatio,fontStatus:document.fonts.status,theme:document.documentElement.dataset.theme,receipt:window.__dageInspection().authority.session.snapshot.receipt,playback:window.__dageInspection().playback,nativePNG:c.toDataURL('image/png'),frameSequenceAfter:window.__qaPlotFrame.sequence}}""")
 rect=observ['rect'];content=observ['contentRect'];frame=observ['frame'];cw=observ['actualCanvas']['width'];ch=observ['actualCanvas']['height'];fw=frame['width'];fh=frame['height'];sx=content['width']/fw;sy=content['height']/fh;bx=cw/fw;by=ch/fh;narrow=name in NARROW_CHART
 encoded=observ.pop('nativePNG');assert encoded.startswith('data:image/png;base64,')
 native_file='chart-native-'+name;native_bytes=base64.b64decode(encoded.split(',',1)[1],validate=True);(args.out/native_file).write_bytes(native_bytes)
 box=(math.floor(rect['x']),math.floor(rect['y']),math.ceil(rect['x']+rect['width']),math.ceil(rect['y']+rect['height']))
 def rgb(v):
  assert isinstance(v,str) and len(v)==7 and v[0]=='#',v
  return [int(v[i:i+2],16) for i in (1,3,5)]
 def pixels(image,pb,ink,bg,cutoff):
  crop=image.crop(pb);return sum(math.dist(v,ink)<cutoff and math.dist(v,bg)>45 for v in crop.getdata()),sha(crop.tobytes())
 fields=frame['texts']
 proof={'file':name,'screenSHA256':screen['sha256'],'nativeFile':native_file,'nativeSHA256':sha(native_bytes),'nativeSize':[cw,ch],'nativeBytes':len(native_bytes),'singleNativeExport':True,'plotRect':rect,'cropBox':list(box),'rawSHA256':sha(raw.encode()),'writesBefore':writes,'writesAfter':counts(p)['writes'],'observation':observ};result['chartProofs'].append(proof);save()
 with Image.open(args.out/name) as original, Image.open(args.out/native_file) as native:
  im=original.convert('RGB');ni=native.convert('RGB');assert native.format=='PNG' and ni.size==(cw,ch)
  assert 0<=box[0]<box[2]<=im.width and 0<=box[1]<box[3]<=im.height,(name,box,im.size)
  crop_file='chart-crop-'+name;im.crop(box).save(args.out/crop_file)
  for t in fields:
   m=t['metrics'];b={'left':t['x']-m['left'],'right':t['x']+m['right'],'top':t['y']-m['ascent'],'bottom':t['y']+m['descent']}
   nb=(math.floor(bx*b['left']),math.floor(by*b['top']),math.ceil(bx*b['right']),math.ceil(by*b['bottom']))
   pb=(math.floor(content['x']+sx*b['left']),math.floor(content['y']+sy*b['top']),math.ceil(content['x']+sx*b['right']),math.ceil(content['y']+sy*b['bottom']))
   assert 0<=nb[0]<nb[2]<=cw and 0<=nb[1]<nb[3]<=ch,(name,t['text'],nb,(cw,ch))
   assert box[0]<=pb[0]<pb[2]<=box[2] and box[1]<=pb[1]<pb[3]<=box[3],(name,t['text'],pb,box)
   ink=rgb(t['ink']);bg=rgb(frame['background']);nn,nh=pixels(ni,nb,ink,bg,45);pn,ph=pixels(im,pb,ink,bg,65)
   t.update(bounds=b,nativePixelBox=list(nb),nativeInkPixels=nn,nativeRGBSHA256=nh,viewportPixelBox=list(pb),viewportInkPixels=pn,viewportRGBSHA256=ph,inkRGB=ink,backgroundRGB=bg,effectiveGlyphHeightCSS=sy*(b['bottom']-b['top']))
 proof.update(derivedCropFile=crop_file,derivedCropSHA256=sha((args.out/crop_file).read_bytes()),writesAfter=counts(p)['writes']);save()
 bytext={t['text']:t for t in fields};title=bytext['Fixed synthetic source trace' if narrow else 'Fixed synthetic source trace · no sensor measurement'];unit=bytext['Pull force (N)'];tick=bytext['0.35']
 ck('actual chart source screenshot identity and full genuine graph '+name,screen['sha256']==sha((args.out/name).read_bytes()) and frame['backing']==[cw,ch] and frame['sequence']==observ['frameSequenceAfter'] and observ['fontStatus']=='loaded' and observ['receipt']['bondId']=='B1' and observ['playback'] is None and session_raw(p)==raw and counts(p)['writes']==writes and observ['theme']==screen['theme'])
 ck('actual canvas text align, positions and finite actual ink bounds '+name,all(t['transform']==frame['transform']==[bx,0,0,by,0,0] and t['bounds']['left']>=0 and t['bounds']['right']<=fw and t['bounds']['top']>=0 and t['bounds']['bottom']<=fh and t['metrics']['ascent']>0 and t['metrics']['width']>0 for t in fields) and (narrow or (observ['actualCanvas']=={'width':1056,'height':480} and [fw,fh]==[1056,480] and title['align']=='start' and unit['align']=='right' and tick['align']=='start' and [title['x'],title['y'],unit['x'],unit['y'],tick['x']]==[24,30,1032,30,18] and abs(tick['y']-55)<1e-10)))
 header=[title,unit,tick]+([bytext['· no sensor measurement']] if narrow else [])
 ck('actual header unit/title/highest tick ink boxes disjoint '+name,all(not rectangles_overlap(a['bounds'],b['bounds'],1) for i,a in enumerate(header) for b in header[:i]) and (narrow or (title['bounds']['right']+2<unit['bounds']['left'] and max(title['bounds']['bottom'],unit['bounds']['bottom'])+2<tick['bounds']['top'])))
 ck('actual positive native canvas and composed viewport glyph ink each '+name,all(t['nativeInkPixels']>0 and t['viewportInkPixels']>0 and t['effectiveGlyphHeightCSS']>0 for t in fields))
 expected=[str(v) for v in [0,50,100,150,200]]+[f'{i*.05:.2f}' for i in range(8)]+['Vertical displacement (µm)','0.32 N at 140 µm','Pull force (N)']+(['Fixed synthetic source trace','· no sensor measurement'] if narrow else ['Fixed synthetic source trace · no sensor measurement'])
 ck('actual original chart tick and peak annotations retained '+name,len(fields)==len(bytext)==len(expected) and set(bytext)==set(expected))
 samples=json.loads((args.public/'equipment/08-06/example-event.json').read_text())['trace']['samples']
 X=lambda v:(52+v/200*(fw-74)) if narrow else (82+v/200*(fw-125))
 Y=lambda v:(fh-63-v/.35*(fh-123)) if narrow else (fh-70-v/.35*(fh-120))
 ck('actual original eight fixed source sample markers and graph domains '+name,len(samples)==len(frame['arcs'])==8 and all(abs(a['x']-X(v[1]))<1e-7 and abs(a['y']-Y(v[2]))<1e-7 and a['r']==(3 if narrow else 5) and a['start']==0 and abs(a['end']-math.tau)<1e-9 for a,v in zip(frame['arcs'],samples)))
 if narrow:
  detail=bytext['· no sensor measurement'];axis=bytext['Vertical displacement (µm)'];peak=bytext['0.32 N at 140 µm'];numeric=[bytext[t] for t in expected[:13]]
  ck('actual narrow chart real CSS height and logical pixel backing '+name,rect['height']==300 and [fw,fh]==observ['client'] and [cw,ch]==[round(fw*max(1,min(2,observ['devicePixelRatio']))),round(fh*max(1,min(2,observ['devicePixelRatio'])))] and abs(sx-1)<.01 and abs(sy-1)<.01 and 300<=fw<=480 and 0<=rect['x'] and rect['x']+rect['width']<=observ['actualView'][0] and box[3]<=observ['actualView'][1])
  # Use the identical source operation ordering, not a decimal literal or
  # tolerance: JS's final 7*.05 is 0.35000000000000003, not 0.35.
  # Logical dimensions and actual backing have already been validated above.
  top=82 if fw<300 else 60;bottom=fh-63;last_force=7*.05
  expected_tick_y=bottom-last_force/.35*(bottom-top)+5
  observed_coordinates=[title['x'],title['y'],detail['x'],detail['y'],unit['x'],unit['y'],tick['x'],tick['y']]
  expected_coordinates=[10,19,10,39,fw-10,39,6,expected_tick_y]
  collisions=[{'first':a['text'],'second':b['text'],'firstBounds':a['bounds'],'secondBounds':b['bounds']} for i,a in enumerate(fields) for b in fields[:i] if rectangles_overlap(a['bounds'],b['bounds'],1)]
  layout_conditions={
   'exact source title detail unit and tick coordinates':observed_coordinates==expected_coordinates,
   'centered displacement ticks and axis title':all(t['align']=='center' for t in numeric[:5]+[axis]),
   'left-aligned force ticks and chart headings':all(t['align']=='left' for t in numeric[5:]+[title,detail]),
   'right-aligned force unit and peak':unit['align']==peak['align']=='right',
   'all eighteen measured ink boxes disjoint':not collisions,
   'header to maximum force tick gap':max(title['bounds']['bottom'],detail['bounds']['bottom'],unit['bounds']['bottom'])+2<tick['bounds']['top']}
  proof['narrowLayoutDiagnostics']={'conditions':layout_conditions,'observedCoordinates':observed_coordinates,'expectedCoordinates':expected_coordinates,'sourceArithmetic':{'logicalW':fw,'logicalH':fh,'top':top,'bottom':bottom,'lastForce':last_force,'denominator':.35,'labelOffset':5,'expectedTickY':expected_tick_y,'observedTickY':tick['y']},'alignments':{t['text']:t['align'] for t in fields},'collisions':collisions,'headerBottomPlus2':max(title['bounds']['bottom'],detail['bounds']['bottom'],unit['bounds']['bottom'])+2,'maxTickTop':tick['bounds']['top']};save()
  for condition,passed in layout_conditions.items():ck('actual narrow '+condition+' '+name,passed)
  ck('actual narrow full graph label placement, nonoverlap and signed ranges '+name,all(layout_conditions.values()))
  ck('actual narrow title/unit/axes/peak font and native glyph size '+name,all('15px Century' in t['font'] for t in [title,detail,unit,axis,peak]) and all('17px Century' in t['font'] for t in numeric) and min(t['effectiveGlyphHeightCSS'] for t in fields)>=9 and min(t['nativeInkPixels'] for t in fields)>=5 and min(t['viewportInkPixels'] for t in fields)>=5)
 # Record exact metric and native positive glyph raster evidence; final human
 # readability still needs inspection of the genuine composed images.
def custody_probe(p,name,screen_name,expected_seated):
 # Read genuine last successfully-rendered scene and camera object refs.
 # No updateMatrixWorld, no second render, no source or camera mutation.
 raw=session_raw(p);writes=counts(p)['writes'];before=diag(p);screen=next(x for x in result['screens'] if x['file']==screen_name)
 probe=p.evaluate("""async()=>{const T=await import('/vendor/three/three.module.js'),f=window.__qaActualFrame;if(!f)throw Error('No actual rendered frame');const {scene,camera,sequence}=f,specimen=scene.getObjectByName('Specimen'),board=scene.getObjectByName('Inert_three_bond_board'),r=document.querySelector('#model').getBoundingClientRect();if(!specimen||!board)throw Error('Missing actual source body');
 function bounds(root){let worldMin=[Infinity,Infinity,Infinity],worldMax=[-Infinity,-Infinity,-Infinity],projectedMin=[Infinity,Infinity],projectedMax=[-Infinity,-Infinity],vertices=0;const p=new T.Vector3();root.traverse(o=>{if(!o.isMesh||!o.geometry.attributes.position)return;for(let q=o;q;q=q.parent)if(!q.visible)return;const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);const v=p.toArray();worldMin=worldMin.map((n,k)=>Math.min(n,v[k]));worldMax=worldMax.map((n,k)=>Math.max(n,v[k]));p.project(camera);projectedMin=[Math.min(projectedMin[0],p.x),Math.min(projectedMin[1],p.y)];projectedMax=[Math.max(projectedMax[0],p.x),Math.max(projectedMax[1],p.y)];vertices++}});return {worldMin,worldMax,projectedMin,projectedMax,vertices}}
 let bodyCount=0;scene.traverse(o=>{if(o.userData.sourceNode&&o.name==='Specimen')bodyCount++});return {sequence,sceneUUID:scene.uuid,cameraUUID:camera.uuid,specimenUUID:specimen.uuid,boardUUID:board.uuid,specimenParent:specimen.parent.name,boardParent:board.parent.name,bodyCount,board:bounds(board),specimen:bounds(specimen),worldBoardOrigin:[board.matrixWorld.elements[12],board.matrixWorld.elements[13],board.matrixWorld.elements[14]],actualCanvas:{x:r.x,y:r.y,width:r.width,height:r.height},cameraActual:{position:camera.position.toArray(),width:(camera.right-camera.left)/camera.zoom,zoom:camera.zoom},sameSourceGLB:scene.getObjectByName('Assembly')!==undefined}}""")
 after=diag(p);data=screen['labels'];grp=data['layout']['featureGroup'];rect=screen['layout']['canvas'];pad_counts=[];caption={'view':p.locator('#view-caption').text_content(),'custody':p.locator('#custody').text_content(),'detail':p.locator('#custody-note').text_content()}
 with Image.open(args.out/screen_name) as im0:
  im=im0.convert('RGB')
  for f in grp['features']:
   if not f['name'].startswith('Pad_'):continue
   pb=(math.floor(rect['x']+f['left']),math.floor(rect['y']+f['top']),math.ceil(rect['x']+f['right']),math.ceil(rect['y']+f['bottom']))
   assert 0<=pb[0]<pb[2]<=im.width and 0<=pb[1]<pb[3]<=im.height
   crop=im.crop(pb);gold=sum(r>=120 and g>=75 and b<140 and r>g>b and r-b>35 for r,g,b in crop.getdata());pad_counts.append({'name':f['name'],'pixelBox':list(pb),'goldLikePixels':gold,'cropRGBSHA256':sha(crop.tobytes())})
 file='custody-'+name+'.json';raw_file='custody-'+name+'-raw.json'
 # A known empty initial journal has no storage string; canonical in-memory
 # empty record is retained separately and labelled, not invented prior raw.
 canonical= p.evaluate('()=>JSON.stringify(window.__dageInspection().authority.session.record)')
 if raw is not None:(args.out/raw_file).write_bytes(raw.encode())
 row={'name':name,'rawFile':raw_file if raw is not None else None,'rawSHA256':sha(raw.encode()) if raw is not None else None,'rawKnownEmpty':raw is None,'canonicalRecord':canonical,'canonicalSHA256':sha(canonical.encode()),'snapshot':after['authority']['session']['snapshot'],'actualRender':probe,'actualPose':after['actual'],'actualLabel':data,'caption':caption,'screen':screen_name,'screenSHA256':sha((args.out/screen_name).read_bytes()),'writesBefore':writes,'writesAfter':counts(p)['writes'],'padPixels':pad_counts};(args.out/file).write_text(json.dumps(evidence_value(row),indent=2,ensure_ascii=True,allow_nan=False)+'\n')
 result['custodyProofs'].append(row);browser_index['custody'].append({'name':name,'file':file,'sha256':sha((args.out/file).read_bytes())});save()
 ck('actual genuine rendered same source specimen UUID and camera read-only '+name,probe['sameSourceGLB'] and probe['bodyCount']==1 and probe['specimenParent']=='Stage_X' and probe['boardParent']=='Specimen' and all(probe[k] for k in ['sceneUUID','cameraUUID','specimenUUID','boardUUID']) and probe['cameraActual']['width']==.10 and probe['cameraActual']['zoom']==1 and probe['cameraActual']['position']==screen['camera']['position'] and probe['actualCanvas']==rect and before['camera']==after['camera']==screen['camera'] and before['actual']==after['actual'] and session_raw(p)==raw and counts(p)['writes']==writes)
 ck('actual same-body world and projected visible bounds '+name,after['authority']['session']['snapshot']['seated']==expected_seated and probe['board']['vertices']>0 and probe['specimen']['vertices']>0 and all(-1<=x<=1 for part in ['board','specimen'] for k in ['projectedMin','projectedMax'] for x in probe[part][k]) and abs(probe['board']['worldMin'][1]-after['actual']['boardBottomM'])<1e-7 and abs(after['actual']['boardBottomM']-(after['actual']['seatTopM'] if expected_seated else after['actual']['restTopM']))<1e-7)
 ck('actual truthful same-body custody readout plus coupon macro caption '+name,caption['custody']==('On stage' if expected_seated else 'Inert rest*') and caption['view']=='Original coupon detail · B1 · 0.100 m width' and 'Same BTS-WIRE-COUPON-A' in caption['detail'] and ('original source stage' if expected_seated else 'authored front rest') in caption['detail'])
 ck('actual native six source pad regions gold-like pixels and truthful margin identity '+name,len(pad_counts)==6 and all(x['goldLikePixels']>0 for x in pad_counts) and len(grp['features'])==21 and len(data['visible'])==1 and data['visible'][0]['kind']=='B1' and data['layout']['placements'][0]['leader'] is None)
 # Pixel counts provide positive feature visibility in projected source
 # regions; not unique per-mesh pixel ownership or OEM/physical fidelity.
 return row
CAP_SHA={
 'start':'845f25137f558a4cce53556c907c9b51cb6d1224be15c54e83967c5ae6becc49',
 'replay':'8cca2e7d5ce151e1909fc0ba4527f8042697c779b389d17d7514c483c9091c80',
 'replay-held':'d5e1009919670b9ca62d9b6c4827cc2b6a368e5acd5779a6b176d3d97b82ebf7',
 'replay-terminal':'87707b903d3d978a65157c1d0637ade89337c9fa14b5a9605d0d7e1f73f126c2',
 'loss-held':'7a38a03073351cfa4cb3e3df50524fb3407e2cac40d1bf6fcb6531dfad55551f',
 'loss-parked':'8976d30692b30ad262c75d7c0ad2d20197687bc46d95979bab806e04d300650e',
 'loss-terminal':'451c9161d9b6ccd389343fd2212406317f84b31f35edff22fdb2c65f65c05b8c'}
def cap_checkpoint(p,name,key,rev,engaged,hold,assembly,writer,buttons,expected_writes):
 # Each actual checkpoint retains raw, separate snapshot, DOM button properties,
 # rendered source pose and trusted graphics events, not a composite-only result.
 raw=session_raw(p);assert raw is not None;d=diag(p);a=d['authority'];s=a['session']['snapshot']
 dom=p.evaluate("""()=>Object.fromEntries(['replay','recover','return-step','engage','lease'].map(id=>[id,document.getElementById(id).disabled]))""")
 gl=p.evaluate('()=>({actualLost:document.querySelector("#model").getContext("webgl2").isContextLost(),events:window.__qaGLEvents})')
 file='cap-stage-'+name+'.json';b=raw.encode();(args.out/file).write_bytes(b)
 row={'name':name,'key':key,'file':file,'sha256':sha(b),'revision':s['revision'],'snapshot':s,'domDisabled':dom,'authority':{k:a[k] for k in ['writer','healthy','lease','fault','blockedAfterLoss']},'visible':d['poseVisible'],'source':d['actual'],'graphics':gl,'writes':counts(p)['writes'],'expectedWrites':expected_writes};browser_index['capStages'].append(row);save()
 ck('actual cap exact raw '+name,a['session']['raw']==raw and sha(b)==CAP_SHA[key] and json.loads(raw)['snapshot']==s)
 ck('actual cap separate revision/engagement/custody/assembly '+name,s['revision']==rev and s['selected']=='B1' and s['seated'] and s['engaged']==engaged and s['hold']==hold and s['assembly']['revision']==assembly)
 ck('actual cap separate authority/source visibility '+name,a['writer']==writer and a['lease']==writer and a['healthy']==writer and a['fault'] is None and d['poseVisible']==writer and (d['actual'] is not None)==writer and gl['actualLost']!=writer)
 ck('actual cap separate DOM button state '+name,all(dom[id]==disabled for id,disabled in buttons.items()))
 ck('actual cap own write count '+name,row['writes']==expected_writes)
 return raw
def verify_screens():
 rows={x['file']:x for x in result['screens']};ck('all named actual composed PNGs once, no failed captures',set(rows)==set(REQUIRED) and len(result['screens'])==len(REQUIRED) and not result['captureFailures'])
 for name in REQUIRED:
  r=rows[name];w,h=(390,844) if name in NARROW+NARROW_DETAIL+NARROW_CHART else (1600,1200);f=args.out/name
  with Image.open(f) as im:im.verify()
  ck('actual viewport screenshot '+name,r['format']=='PNG' and r['width']==w and r['height']==h and r['sha256']==sha(f.read_bytes()) and r['layout']['dpr']==1 and r['actualFullViewportPng'] and r['poseVisible'])
 for name in METRIC+['macro-'+k+'.png' for k in MACROS]:
  r=rows[name];l=r['layout'];c=r['camera'];v=l['canvas'];width,bar=(1.45,.1) if name in METRIC else MACROS[name.removeprefix('macro-').removesuffix('.png')]
  ck('actual fixed metric camera and scale bar '+name,c['orthographic'] and abs(c['horizontalWidthM']-width)<1e-9 and c['zoom']==1 and l['focus'] and v['x']>=0 and v['y']>=0 and v['x']+v['width']<=1600 and v['y']+v['height']<=1200 and abs(r['canvas']['width']-v['width'])<=1 and abs(r['canvas']['height']-v['height'])<=1 and abs(l['barWidth']-bar/width*r['canvas']['clientWidth'])<=1)
 base=rows['metric-front.png'];ck('same actual common target and canvas across five',all(rows[n]['camera']['target']==base['camera']['target'] and rows[n]['canvas']['width']==base['canvas']['width'] and rows[n]['canvas']['height']==base['canvas']['height'] for n in METRIC))
 for name,axis,sign in [('metric-front.png',2,1),('metric-rear.png',2,-1),('metric-left.png',0,-1),('metric-right.png',0,1)]:
  c=rows[name]['camera'];delta=[a-b for a,b in zip(c['position'],c['target'])];ck('actual cardinal camera '+name,abs(delta[axis]-1.7*sign)<1e-7 and all(abs(delta[i])<1e-7 for i in range(3) if i!=axis))
 ck('actual three-quarter camera',all(a>b for a,b in zip(rows['metric-overall.png']['camera']['position'],rows['metric-overall.png']['camera']['target'])))
 for n in NARROW+NARROW_DETAIL+NARROW_CHART:
  x=rows[n];l=x['layout'];ck('actual narrow root/body no horizontal scroll '+n,l['rootWidth']==l['rootScroll'] and l['bodyScroll']<=l['rootWidth'] and l['scrollX']==0 and l['focus']==('focus' in n) and x['theme']==('dark' if 'dark' in n else 'light'))
 for theme in ['light','dark']:ck('distinct narrow entry and focus '+theme,rows['narrow-entry-'+theme+'.png']['sha256']!=rows['narrow-focus-'+theme+'.png']['sha256'])
 for n in REQUIRED:
  if rows[n]['labels'] is not None:check_labels(rows[n])
 ck('actual four chart crops separately retained',len(result['chartProofs'])==4 and {x['file'] for x in result['chartProofs']}==set(CHARTS) and all(sha((args.out/x['derivedCropFile']).read_bytes())==x['derivedCropSHA256'] for x in result['chartProofs']))
 ck('actual four single-export native chart PNGs separately retained',len({x['nativeFile'] for x in result['chartProofs']})==4 and all(x['singleNativeExport'] and sha((args.out/x['nativeFile']).read_bytes())==x['nativeSHA256'] and (args.out/x['nativeFile']).stat().st_size==x['nativeBytes'] for x in result['chartProofs']))
 ck('actual named coupon label-on/off proof retained',len(result['microPixelComparisons'])==len(MICRO_COMPARE) and {x['name'] for x in result['microPixelComparisons']}==set(MICRO_COMPARE) and all(sha((args.out/x['labelOffFile']).read_bytes())==x['labelOffSHA256'] for x in result['microPixelComparisons']))

try:
 with sync_playwright() as play:
  browser=play.chromium.launch(executable_path=args.chrome,headless=not args.headful,args=FLAGS)
  result['browser']=browser.version;browser_index['browser']=browser.version;save()
  for key,(url,n,digest) in SOURCES.items():
   stage('same-length actual original source mutation '+key);original=(args.public/url.lstrip('/')).read_bytes();assert len(original)==n and sha(original)==digest;bad=bytearray(original);bad[len(bad)//2]^=1;overrides[url]=bytes(bad)
   neg=context(browser);p=page_new(neg);p.goto(origin+ENTRY,wait_until='domcontentloaded',timeout=60000);p.wait_for_function('()=>document.querySelector("#source-status").textContent.includes("digest mismatch")',timeout=30000)
   resp=response_objects[(p,origin+url)][-1];body=resp.body();(args.out/('negative-'+key+'.bin')).write_bytes(body);d=diag(p)
   ck('actual source mutated exact length refuses before lease/write '+key,body==bad and resp.status==200 and not d['ready'] and d['authority'] is None and session_raw(p) is None and counts(p)['writes']==0 and p.locator('#model').is_hidden() and not p.evaluate('async k=>(await navigator.locks.query()).held.some(x=>x.name===k)',KEY))
   neg.close();overrides.clear()
  stage('actual headful standard production entry, original source and program')
  main=context(browser);p=page_new(main);ready(p)
  cdp=main.new_cdp_session(p);result['observedArguments']=cdp.send('Browser.getBrowserCommandLine').get('arguments',[]);gpu=p.evaluate("""()=>{const gl=document.querySelector('#model').getContext('webgl2'),d=gl.getExtension('WEBGL_debug_renderer_info');return {version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(gl.RENDERER),actualRenderer:d?gl.getParameter(d.UNMASKED_RENDERER_WEBGL):null,lost:gl.isContextLost()}}""");result['actualWebGL']=gpu
  ck('actual headful WebGL2 SwiftShader and browser arguments',args.headful and not any(x.startswith('--headless') for x in result['observedArguments']) and 'WebGL 2.0' in gpu['version'] and 'SwiftShader' in (gpu['actualRenderer'] or '') and not gpu['lost'])
  source_bytes(p,ENTRY,(args.public/CURRENT.lstrip('/')/'index.html').read_bytes())
  for url,n,digest in SOURCES.values():
   original=(args.public/url.lstrip('/')).read_bytes();ck('actual published original source exact '+url,len(original)==n and sha(original)==digest);source_bytes(p,url,original)
  for rel in PROGRAM:source_bytes(p,CURRENT+rel,(args.public/urlsplit(CURRENT+rel).path.lstrip('/')).read_bytes())
  for url in ['/scripts/theme.js?v=3','/styles/viewer-theme.css','/scripts/viewer-theme.js']:
   source_bytes(p,url,(args.public/urlsplit(url).path.lstrip('/')).read_bytes())
  p.evaluate('document.fonts.ready')
  for url in ['/fonts/bodoni/BodoniMT-Compressed.ttf','/fonts/tex-gyre-schola/texgyreschola-regular.otf','/fonts/tex-gyre-schola/texgyreschola-bold.otf','/fonts/twentieth-century/Twentieth-Century-Bold.ttf']:source_bytes(p,url,(args.public/url.lstrip('/')).read_bytes())
  result['actualFontFaceStatus']=p.evaluate('()=>Array.from(document.fonts).map(f=>({family:f.family,weight:f.weight,status:f.status}))');save()
  ck('actual four source font faces loaded',all(any(x['family'].strip('"')==name and x['status']=='loaded' and (x['weight']==weight or weight=='normal' and x['weight']=='400') for x in result['actualFontFaceStatus']) for name,weight in [('Bodoni','normal'),('Schola','normal'),('Schola','700'),('Century','700')]))
  for rel in ['three.module.js','three.core.js']:source_bytes(p,'/vendor/three/'+rel,(args.public/'vendor/three'/rel).read_bytes())
  u='/vendor/three/OrbitControls.js';resp=response_objects[(p,origin+u)][-1];body=resp.body();disk=(args.public/u.lstrip('/')).read_bytes()
  with urlopen(origin+u) as r:external=r.read();ext_status=r.status
  array=bytes(p.evaluate('async u=>Array.from(new Uint8Array(await (await fetch(u)).arrayBuffer()))',origin+u))
  (args.out/'orbit-browser-response.bin').write_bytes(body);(args.out/'orbit-browser-arraybuffer.bin').write_bytes(array);(args.out/'orbit-independent.bin').write_bytes(external)
  result['orbitTransport']={'actualURL':resp.url,'status':resp.status,'refetchStatus':ext_status,'rawSHA':sha(disk),'rawBytes':len(disk),'decodedSHA':sha(body),'decodedBytes':len(body),'arraySHA':sha(array),'arrayBytes':len(array)};save()
  ck('actual exact OrbitControls raw BOM and single-BOM transport representation',resp.status==ext_status==200 and len(disk)==38797 and sha(disk)=='6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48' and disk[:3]==b'\xef\xbb\xbf' and disk==external==array and len(body)==38794 and sha(body)=='a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991' and b'\xef\xbb\xbf'+body==disk)
  p.wait_for_function('()=>window.__qaBlobModules.some(x=>x.sha256)');result['actualSolverBlob']=p.evaluate('()=>window.__qaBlobModules');save()
  ck('actual application verified original solver bound into imported JS Blob',len(result['actualSolverBlob'])==1 and result['actualSolverBlob'][0]['url'].startswith('blob:'+origin+'/') and result['actualSolverBlob'][0]['size']==SOURCES['solver'][1] and result['actualSolverBlob'][0]['sha256']==SOURCES['solver'][2])
  fixture_invariants(p);result['themeLight']=theme_observation(p);ck('actual site viewer theme hook and light matte',result['themeLight']['hook'] and result['themeLight']['theme']=='light' and result['themeLight']['palette']=='#e8dfce' and result['themeLight']['computed']=='rgb(232, 223, 206)');result['commonStateRaw']=p.evaluate('()=>JSON.stringify(window.__dageInspection().authority.session.record)');save()
  stage('actual fixed metric cameras and source inspection macros');click(p,'#focus')
  for name in ['front','rear','left','right','overall']:set_view(p,name);shot(p,'metric-'+name+'.png')
  for name in MACROS:
   set_view(p,name);shot(p,'macro-'+name+'.png')
   if name=='coupon':micro_compare(p,'macro-coupon.png');custody_probe(p,'seated-before','macro-coupon.png',True)
  click(p,'#focus');set_view(p,'overall')
  stage('actual source controls with guarded same specimen movement and target selection')
  ray(p,'run','replay',['overall','right-control','stage'],accepted=False,mesh_prefix='Joystick_run__')
  ray(p,'seat','seat',['overall','stage'],mesh_prefix='Seat_coupon');fixture_invariants(p,seated=False);ck('actual rest refuses engage and replay',p.locator('#engage').is_disabled() and p.locator('#replay').is_disabled())
  click(p,'#focus');set_view(p,'stage');shot(p,'rest-stage.png')
  set_view(p,'coupon');shot(p,'rest-coupon.png');micro_compare(p,'rest-coupon.png');custody_probe(p,'inert-rest','rest-coupon.png',False);click(p,'#focus')
  ray(p,'tray','seat',['overall','stage'],mesh_prefix='Authored_inert_rest_side_grip');fixture_invariants(p)
  click(p,'#focus');set_view(p,'coupon');shot(p,'reseated-coupon.png');micro_compare(p,'reseated-coupon.png');custody_probe(p,'reseated','reseated-coupon.png',True);click(p,'#focus')
  custody=result['custodyProofs'];source_keys=['sceneUUID','cameraUUID','specimenUUID','boardUUID']
  ck('actual before/rest/reseat exact single source scene/camera/specimen/board UUIDs',len(custody)==3 and all(len({x['actualRender'][k] for x in custody})==1 for k in source_keys) and all(x['actualRender']['bodyCount']==1 for x in custody))
  ck('actual same original board world movement to rest and exact back',all(custody[0]['actualRender']['board'][k]==custody[2]['actualRender']['board'][k] for k in ['worldMin','worldMax','vertices']) and custody[0]['actualRender']['worldBoardOrigin']==custody[2]['actualRender']['worldBoardOrigin'] and all(abs(a-b)<1e-9 for k in ['projectedMin','projectedMax'] for a,b in zip(custody[0]['actualRender']['board'][k],custody[2]['actualRender']['board'][k])) and abs(custody[1]['actualRender']['board']['worldMin'][1]-custody[0]['actualRender']['board']['worldMin'][1]+.143)<1e-7 and abs(custody[1]['actualRender']['worldBoardOrigin'][2]-custody[0]['actualRender']['worldBoardOrigin'][2]-.162)<1e-7)
  ck('actual custody camera proof did not write, original seat/rest/seat exact events and R0',custody[0]['rawKnownEmpty'] and [json.loads(x['canonicalRecord'])['events'] for x in custody]==[[],[{'type':'seat','seated':False}],[{'type':'seat','seated':False},{'type':'seat','seated':True}]] and all(x['snapshot']['assembly']['revision']==0 and x['writesBefore']==x['writesAfter'] for x in custody))
  ray(p,'next','select',['overall','right-control'],mesh_prefix='Joystick_knob_174');fixture_invariants(p,selected='B2')
  # Inject a stale earlier actual RAF and a negative time into the pending next motion.
  p.evaluate('()=>{window.__qaOldFrame=window.__qaMotionFns[0];window.__qaHoldMotion=true}')
  ray(p,'previous','select',['overall','left-control'],wait=False,mesh_prefix='Joystick_knob_-174');p.wait_for_function('()=>window.__qaHeldMotion.length>0&&window.__dageInspection().motion')
  probe=p.evaluate("""()=>{const D=()=>window.__dageInspection(),b=D(),writes=window.__qaWrites;window.__qaOldFrame(performance.now()+5000);const a=D();const current=window.__qaHeldMotion.shift();current.fn(-1);const n=D();return {before:b.actual,after:a.actual,negative:n.actual,motion:a.motion&&n.motion,rawBefore:b.authority.session.raw,rawAfter:n.authority.session.raw,writesBefore:writes,writesAfter:window.__qaWrites}}""")
  result['motionProbe']=probe;save();ck('actual old and negative RAF inert despite newer held motion',probe['before']==probe['after']==probe['negative'] and probe['motion'] and probe['rawBefore']==probe['rawAfter'] and probe['writesBefore']==probe['writesAfter'])
  p.wait_for_function('()=>window.__qaHeldMotion.length>0');p.evaluate('()=>{window.__qaHoldMotion=false;for(const t of window.__qaHeldMotion.splice(0))t.fn(performance.now())}');idle(p);fixture_invariants(p,selected='B1')
  ray(p,'B3','select',['coupon','stage','overall']);fixture_invariants(p,selected='B3')
  ray(p,'B2','select',['coupon','stage','overall']);fixture_invariants(p,selected='B2')
  ray(p,'B1','select',['coupon','stage','overall']);fixture_invariants(p,selected='B1')
  ray(p,'focus',None,['overall','microscope'],mesh_prefix='Focus_knob_');ck('actual microscope focus is inspection only',diag(p)['camera']['view']=='link')
  ray(p,'hook','engage',['overall','hook'],mesh_prefix='Hook_shaft');fixture_invariants(p,engaged=True);ck('actual engaged guard prevents custody and selecting other link',p.locator('#seat').is_disabled() and p.locator('#select-B2').is_disabled())
  click(p,'#focus');set_view(p,'hook');shot(p,'engaged-hook.png');click(p,'#focus')
  ray(p,'hook','park',['overall','hook'],mesh_prefix='Hook_shaft');fixture_invariants(p)
  ray(p,'hook','engage',['overall','hook'],mesh_prefix='Hook_shaft');fixture_invariants(p,engaged=True)
  ray(p,'run','replay',['overall','right-control','stage'],mesh_prefix='Joystick_run__');fixture_invariants(p,target='B1');p.wait_for_function('()=>window.__dageInspection().playback===null')
  ck('actual one fixed source replay, further virtual engage/replay disabled',p.locator('#engage').is_disabled() and p.locator('#replay').is_disabled() and snapshot(p)['receipt']['bondId']=='B1' and snapshot(p)['assembly']['revision']==1)
  trusted_raw,trusted_file=retain(p,'B1-replayed');body=download(p,'#report-json','trusted-B1-diagnostic.json');report=json.loads(body);source_example=json.loads((args.public/'equipment/08-06/example-event.json').read_text())
  ck('actual original B1 full diagnostic matches separately published source example',report['receipt']==snapshot(p)['receipt'] and report['event']==source_example and report['event']['peak']['forceN']==.32 and report['event']['peak']['displacementUm']==140 and len(report['event']['trace']['samples'])==8 and not any(report[k] for k in ['physicalMeasurement','mechanicalStrengthQualified','materialModified','physicalBondCreated','measuredElectricalContinuity']))
  browser_index['trustedReport']={'rawFile':trusted_file,'diagnosticFile':'trusted-B1-diagnostic.json','diagnosticSHA':sha(body)};save()
  csv=download(p,'#report-csv','trusted-B1-source-trace.csv');ck('actual exact source CSV eight discrete samples and provenance',b'# origin=simulated\n# sampleId=BTS-WIRE-COUPON-A\n# bondId=B1\n# parentRevision=0\n# revision=1\n# failure=wire-break\n' in csv and csv.count(b'\n')==15 and b'0.4,140,0.32\n' in csv)
  ck('actual exact portable stored raw export',download(p,'#export-raw','trusted-B1-session.json')==trusted_raw.encode())
  # Passive playback should not write. Capture one live callback, then invoke it
  # while a newer playback is deliberately held; negative timestamp stays at 1.
  p.evaluate('()=>{window.__qaOldTrace=window.__qaTraceFns[0];window.__qaHoldTrace=true}');click(p,'#play');p.wait_for_function('()=>window.__qaHeldTrace.length>0&&window.__dageInspection().playback')
  trace_probe=p.evaluate("""()=>{const D=()=>window.__dageInspection(),b=D(),writes=window.__qaWrites;window.__qaOldTrace(performance.now()+5000);const a=D();window.__qaHeldTrace.shift().fn(-1);const n=D();return {before:b.playback,after:a.playback,negative:n.playback,rawBefore:b.authority.session.raw,rawAfter:n.authority.session.raw,writesBefore:writes,writesAfter:window.__qaWrites}}""")
  result['playbackProbe']=trace_probe;save();ck('actual stale passive playback and negative timestamp inert, no canonical writes',trace_probe['before']==trace_probe['after']==trace_probe['negative']=={'shown':1} and trace_probe['rawBefore']==trace_probe['rawAfter'] and trace_probe['writesBefore']==trace_probe['writesAfter'])
  p.wait_for_function('()=>window.__qaHeldTrace.length>0');p.evaluate('()=>{window.__qaHoldTrace=false;for(const t of window.__qaHeldTrace.splice(0))t.fn(performance.now())}');p.wait_for_function('()=>window.__dageInspection().playback===null');ck('actual completed passive playback preserves exact raw',session_raw(p)==trusted_raw)
  click(p,'#focus');set_view(p,'coupon');shot(p,'after-coupon.png');micro_compare(p,'after-coupon.png');set_view(p,'link');shot(p,'after-link.png');click(p,'#focus')
  click(p,'#theme');result['themeDark']=theme_observation(p);ck('actual theme dark matte and no raw changes',result['themeDark']['hook'] and result['themeDark']['theme']=='dark' and result['themeDark']['palette']=='#302f2d' and result['themeDark']['computed']=='rgb(48, 47, 45)' and session_raw(p)==trusted_raw);shot(p,'report-detail-dark.png','#scientific',False);chart_proof(p,'report-detail-dark.png');click(p,'#theme');shot(p,'report-detail-light.png','#scientific',False);chart_proof(p,'report-detail-light.png')
  # Synthetic events with healthy graphics and real loss afterwards. Another
  # never-owner page sees the exact held/restored history read-only.
  peer=page_new(main);ready(peer,False);wait_peer(peer);ck('actual same-origin second reader exclusive writer exclusion',not diag(peer)['authority']['writer'] and diag(peer)['authority']['session']['raw']==trusted_raw and peer.locator('#replay').is_disabled())
  before=diag(p);own=counts(p)['writes'];synth=p.evaluate("""()=>{const c=document.querySelector('#model');for(const type of ['webglcontextlost','webglcontextrestored'])c.dispatchEvent(new Event(type,{bubbles:true,cancelable:true}));return {events:window.__qaGLEvents,actualLost:c.getContext('webgl2').isContextLost()}}""");result['syntheticGL']=synth;save()
  ck('actual untrusted synthetic GL events leave Three healthy, writer, raw, model and zero writes',len(synth['events'])==2 and all(not e['trusted'] and not e['actualLost'] for e in synth['events']) and not synth['actualLost'] and diag(p)['authority']==before['authority'] and diag(p)['actual']==before['actual'] and diag(p)['poseVisible'] and counts(p)['writes']==own and session_raw(p)==trusted_raw)
  lose(p);held_raw,_=retain(p,'B1-graphics-held');ck('actual true loss creates only one hold preserving same receipt',json.loads(held_raw)['events']==json.loads(trusted_raw)['events']+[{'type':'lost'}] and snapshot(p)['receipt']==json.loads(trusted_raw)['snapshot']['receipt'] and counts(p)['writes']==own+1 and not diag(p)['poseVisible'])
  p.evaluate('()=>{window.__qaOldFrame(performance.now()+5000);window.__qaOldTrace(performance.now()+5000)}');ck('actual stale RAFs after loss no visible projection or writes',not diag(p)['poseVisible'] and session_raw(p)==held_raw)
  unlock(peer);restore(p);ck('actual matching raw restored without silent lease',not diag(p)['authority']['writer'] and diag(p)['authority']['session']['raw']==held_raw and counts(p)['writes']==own+1)
  click(p,'#lease');wait_writer(p);action(p,'#recover');fixture_invariants(p,target='B1');terminal_raw,_=retain(p,'B1-terminal')
  peer.wait_for_function('raw=>window.__dageInspection().authority.session.raw===raw',arg=terminal_raw);ck('actual never-owner peer sees explicit legitimate update read-only',not diag(peer)['authority']['writer'] and diag(peer)['authority']['session']['raw']==terminal_raw)
  p.close();unlock(peer);click(peer,'#lease');wait_writer(peer);ck('actual matching successor lease exact saved raw',session_raw(peer)==terminal_raw);main.close()

  stage('actual independent B2 and B3 guarded source fixtures')
  for target in ['B2','B3']:
   c=context(browser);p=page_new(c);ready(p)
   ray(p,target,'select',['coupon','stage','overall']);fixture_invariants(p,selected=target)
   ray(p,'hook','engage',['hook','overall'],mesh_prefix='Hook_shaft');fixture_invariants(p,engaged=True,selected=target)
   ray(p,'run','replay',['right-control','overall'],mesh_prefix='Joystick_run__');fixture_invariants(p,target=target,selected=target);p.wait_for_function('()=>window.__dageInspection().playback===null')
   raw,rawfile=retain(p,target+'-replayed');out=target+'-diagnostic.json';b=download(p,'#report-json',out);j=json.loads(b)
   ck('actual fixed replay '+target+' only target original link invalidated',j['receipt']==snapshot(p)['receipt'] and j['event']['bondId']==target and j['event']['trace']==source_example['trace'] and j['event']['peak']==source_example['peak'] and j['event']['preTest']==source_example['preTest'] and j['event']['postTest']==snapshot(p)['assembly'])
   browser_index.setdefault('targetReports',[]).append({'rawFile':rawfile,'diagnosticFile':out,'diagnosticSHA':sha(b)});save();c.close()
  stage('actual dual Node source fixtures and independent Chrome exact replay')
  fixture_path=args.public.parent/'tests/fixtures/equipment-08-06-portable.json';fx=json.loads(fixture_path.read_text());ck('actual exact portable fixture source bytes',sha(fixture_path.read_bytes())==browser_index['fixtureSHA256'])
  fixture={f['name']:f for f in fx['records']};runtime_records={}
  for tag,directory,version in [('node22',args.runtime22,'v22.15.0'),('node24',args.runtime24,'v24.24.0')]:
   manifest=json.loads((directory/'runtime-manifest.json').read_text());ck('actual independent pinned runtime fixture generator '+tag,manifest['runtime']==version and len(manifest['records'])==8 and manifest['fixtureSHA256']==browser_index['fixtureSHA256'])
   rows=[]
   for f in fx['records']:
    data=(directory/(f['name']+'.json')).read_bytes();ck('exact independent Node file '+tag+' '+f['name'],data==f['raw'].encode() and sha(data)==f['sha256']);rows.append({'name':f['name'],'raw':data.decode()})
   runtime_records[tag]=rows
  c=context(browser);p=page_new(c);ready(p)
  cross=p.evaluate("""async a=>{const x=await import('/equipment-prototypes/08-06/current/identity.mjs'),s=await import('/equipment-prototypes/08-06/current/state.mjs'),science=await x.loadScience(),m=s.createModel(science.solver,science.reference,science.example),engage={type:'engage'},replay={type:'replay'},lost={type:'lost'},park={type:'park'},recover={type:'recover'},select=id=>id==='B1'?[]:[{type:'select',bondId:id}],nearcap=[...Array.from({length:156},(_,i)=>({type:'seat',seated:i%2===1})),engage],histories={empty:[],B1:[engage,replay],B2:[...select('B2'),engage,replay],B3:[...select('B3'),engage,replay],rest:[{type:'seat',seated:false}],held:[engage,lost],nearcap,cap:[...nearcap,lost,park,recover]};const output=a.fixtures.map(f=>{const raw=m.serialize(histories[f.name]),r=m.parse(raw);return {name:f.name,raw,live:r.snapshot.receipt?JSON.stringify(m.diagnostic(r.snapshot.receipt)):null}});const peers=Object.entries(a.peers).flatMap(([runtime,list])=>list.map(f=>({runtime,name:f.name,raw:m.serialize(m.parse(f.raw).events)})));return {output,peers}}""",{'fixtures':fx['records'],'peers':runtime_records})
  for item in cross['output']:
   b=item['raw'].encode();f=fixture[item['name']];name='chromium-'+item['name']+'.json';(args.out/name).write_bytes(b);row={'name':item['name'],'file':name,'sha256':sha(b)};ck('actual independent Chrome generates exact '+item['name'],b==f['raw'].encode() and sha(b)==f['sha256'])
   if item['live'] is not None:
    live=item['live'].encode();name='chromium-live-'+item['name']+'.json';(args.out/name).write_bytes(live);row.update(liveFile=name,liveSHA256=sha(live))
   browser_index['portable'].append(row);save()
  for item in cross['peers']:
   f=fixture[item['name']];b=item['raw'].encode();name='chromium-replayed-'+item['runtime']+'-'+item['name']+'.json';(args.out/name).write_bytes(b);ck('actual Chrome receives exact independent '+item['runtime']+' '+item['name'],b==f['raw'].encode());browser_index['peers'].append({'runtime':item['runtime'],'name':item['name'],'file':name,'sha256':sha(b)});save()
  c.close()
  for tag,directory,names in [('node22',args.runtime22,['B1','B2','rest','held']),('node24',args.runtime24,['B3','empty','nearcap','cap'])]:
   for name in names:
    c=context(browser);p=page_new(c);ready(p);data=(directory/(name+'.json')).read_bytes();import_bytes(p,tag+'-'+name,data);out='ui-'+tag+'-'+name+'.json';actual=download(p,'#export-raw',out);ck('actual UI imported/exported exact '+tag+' '+name,actual==data);browser_index['imports'].append({'runtime':tag,'name':name,'file':out,'sha256':sha(actual)});save();c.close()
  ck('actual B2 and B3 operator raw matches independently generated fixture',all(sha((args.out/('operator-'+target+'-replayed.json')).read_bytes())==fixture[target]['sha256'] for target in ['B2','B3']))
  stage('actual stale pending file and cap-safe genuine host hold')
  c=context(browser);p=page_new(c);ready(p);p.locator('#replace-confirm').check()
  with p.expect_file_chooser(timeout=15000) as choice:click(p,'#choose-import')
  action(p,'#seat');prior=session_raw(p);choice.value.set_files({'name':'stale.json','mimeType':'application/json','buffer':(args.runtime22/'B1.json').read_bytes()});p.wait_for_function('()=>!document.querySelector("#replace-confirm").checked');ck('actual stale pending file cannot replace changed virtual custody',session_raw(p)==prior)
  action(p,'#seat');import_bytes(p,'nearcap',(args.runtime22/'nearcap.json').read_bytes());fixture_invariants(p,engaged=True);ow=counts(p)['writes']
  cap_checkpoint(p,'replay-first-start','start',157,True,False,0,True,{'replay':False,'recover':True,'return-step':False,'engage':False,'lease':True},ow)
  # The fixed replay returns to a parked terminal pose, so r157 may consume
  # one slot and still reserve two for loss/recovery. Actually exercise it.
  action(p,'#replay');fixture_invariants(p,target='B1');p.wait_for_function('()=>window.__dageInspection().playback===null')
  cap_checkpoint(p,'replay-first-commit','replay',158,False,False,1,True,{'replay':True,'recover':True,'return-step':True,'engage':True,'lease':True},ow+1)
  lose(p);cap_checkpoint(p,'replay-first-lost','replay-held',159,False,True,1,False,{'replay':True,'recover':True,'return-step':True,'engage':True,'lease':True},ow+2)
  restore(p);click(p,'#lease');wait_writer(p);fixture_invariants(p,target='B1')
  cap_checkpoint(p,'replay-first-held-lease','replay-held',159,False,True,1,True,{'replay':True,'recover':False,'return-step':True,'engage':True,'lease':True},ow+2)
  action(p,'#recover');fixture_invariants(p,target='B1');cap_replay_raw=cap_checkpoint(p,'replay-first-terminal','replay-terminal',160,False,False,1,True,{'replay':True,'recover':True,'return-step':True,'engage':True,'lease':True},ow+3)
  rr,_=retain(p,'cap-replayed-terminal');ck('actual replay-first r160 terminal exact derived canonical bytes',rr==cap_replay_raw and sha(rr.encode())==CAP_SHA['replay-terminal'])
  ck('actual replay-first trusted graphics exactly one real loss and restoration',p.evaluate('()=>window.__qaGLEvents')==[{'type':'webglcontextlost','trusted':True,'actualLost':True},{'type':'webglcontextrestored','trusted':True,'actualLost':False}]);c.close()
  # Separate new context, identical nearcap import. Loss prior to replay
  # must forbid replay/recover until the single ordered park has occurred.
  stage('actual separate loss-first cap path');c=context(browser);p=page_new(c);ready(p);import_bytes(p,'loss-first-nearcap',(args.runtime22/'nearcap.json').read_bytes());fixture_invariants(p,engaged=True);ow=counts(p)['writes']
  cap_checkpoint(p,'loss-first-start','start',157,True,False,0,True,{'replay':False,'recover':True,'return-step':False,'engage':False,'lease':True},ow)
  lose(p);ck('actual cap host loss r158',revision(p)==158 and snapshot(p)['hold'])
  cap_checkpoint(p,'loss-first-lost','loss-held',158,True,True,0,False,{'replay':True,'recover':True,'return-step':True,'engage':True,'lease':True},ow+1)
  restore(p);click(p,'#lease');wait_writer(p);fixture_invariants(p,engaged=True);ck('actual held cap recover disabled until ordered hook park',p.locator('#recover').is_disabled())
  cap_checkpoint(p,'loss-first-held-lease','loss-held',158,True,True,0,True,{'replay':True,'recover':True,'return-step':False,'engage':False,'lease':True},ow+1)
  action(p,'#return-step');fixture_invariants(p)
  cap_checkpoint(p,'loss-first-parked','loss-parked',159,False,True,0,True,{'replay':True,'recover':False,'return-step':True,'engage':True,'lease':True},ow+2)
  action(p,'#recover');fixture_invariants(p);cap_checkpoint(p,'loss-first-terminal','loss-terminal',160,False,False,0,True,{'replay':True,'recover':True,'return-step':True,'engage':True,'lease':True},ow+3)
  cap_raw,_=retain(p,'cap-terminal');ck('actual ordered cap terminal r160 exact fixture',revision(p)==160 and cap_raw==fixture['cap']['raw'] and not snapshot(p)['hold'] and not snapshot(p)['engaged'])
  ck('actual loss-first trusted graphics exactly one real loss and restoration',p.evaluate('()=>window.__qaGLEvents')==[{'type':'webglcontextlost','trusted':True,'actualLost':True},{'type':'webglcontextrestored','trusted':True,'actualLost':False}]);c.close()
  # Nonnull peer changes, actual same-origin storage notification optionally
  # intercepted by test-only capture listener to isolate redraw/retry races.
  for mode in ['before-restore','before-retry','observe']:
   stage('actual previous-owner lost raw drift '+mode);c=context(browser);p=page_new(c);ready(p);import_bytes(p,'B1',fixture['B1']['raw'].encode());lose(p);old=session_raw(p);own=counts(p)['writes'];unlock(p)
   peer=page_new(c);ready(peer);ck('actual fresh second page obtains exact held bytes',session_raw(peer)==old and diag(peer)['authority']['writer'])
   if mode=='before-retry':restore(p);ck('actual old page exact matching redraw prior to later drift',diag(p)['poseVisible'] and not diag(p)['authority']['writer'] and diag(p)['authority']['session']['raw']==old)
   if mode!='observe':p.evaluate('()=>window.__qaSuppressStorage=true')
   peer.evaluate('a=>window.__qaExternalSet(a[0],a[1])',[KEY,fixture['B3']['raw']])
   p.wait_for_function('a=>window.__qaEvents.some(e=>e.key===a[0]&&e.trusted&&e.local&&e.suppressed===a[1])',arg=[KEY,mode!='observe'],timeout=15000)
   if mode=='before-restore':ck('actual nonnull peer event suppressed before restore without old paint',not diag(p)['poseVisible'] and diag(p)['authority']['session']['raw']==old);restore(p,False)
   elif mode=='before-retry':click(p,'#lease');p.wait_for_function('()=>window.__dageInspection().authority.session.unknown')
   else:p.wait_for_function('()=>window.__dageInspection().authority.session.unknown');restore(p,False)
   result.setdefault('priorOwnerDrift',[]).append({'mode':mode,'events':counts(p)['events'],'state':diag(p),'actualRawSHA':sha(session_raw(p).encode())});save()
   ck('actual previous owner changed raw fails sticky unknown, no adoption/own writes '+mode,unknown(p) and session_raw(p)==fixture['B3']['raw'] and counts(p)['writes']==own)
   peer.close();unlock(p);fresh=page_new(c);ready(fresh);ck('actual separate fresh reader now exact changed raw '+mode,diag(fresh)['authority']['writer'] and diag(fresh)['authority']['session']['raw']==fixture['B3']['raw'] and unknown(p) and counts(p)['writes']==own);c.close()
  stage('actual first pending Web Lock exact raw mismatch (native lock plus test-only held callback)')
  c=context(browser,gate_lease=True);p=page_new(c);ready(p,False)
  p.wait_for_function('()=>window.__qaLeaseCallbacks.length===1&&window.__dageInspection().authority.waiting')
  p.evaluate('()=>window.__qaSuppressStorage=true');peer=page_new(c);ready(peer,False)
  peer.evaluate('a=>window.__qaExternalSet(a[0],a[1])',[KEY,fixture['B2']['raw']]);p.wait_for_function('k=>window.__qaEvents.some(e=>e.key===k&&e.trusted&&e.local&&e.suppressed)',arg=KEY)
  p.evaluate('()=>{window.__qaGateLease=false;window.__qaLeaseCallbacks.shift()()}');p.wait_for_function('()=>window.__dageInspection().authority.session.unknown')
  ck('actual first pending lease rejects mismatched raw, no adoption or write',unknown(p) and session_raw(p)==fixture['B2']['raw'] and counts(p)['writes']==0);unlock(p);c.close()
  stage('actual never-owner read-only after unobserved change refuses first explicit acquisition')
  c=context(browser);p=page_new(c);ready(p);peer=page_new(c);ready(peer,False);wait_peer(peer);peer.evaluate('()=>window.__qaSuppressStorage=true');p.evaluate('a=>window.__qaExternalSet(a[0],a[1])',[KEY,fixture['B2']['raw']]);peer.wait_for_function('k=>window.__qaEvents.some(e=>e.key===k&&e.trusted&&e.local&&e.suppressed)',arg=KEY);p.close();unlock(peer);click(peer,'#lease');peer.wait_for_function('()=>window.__dageInspection().authority.session.unknown');ck('actual unobserved changed raw before first retry rejects rather than adopting',unknown(peer) and session_raw(peer)==fixture['B2']['raw'] and counts(peer)['writes']==0);c.close()
  # Genuine other-area event ignored even when localStorage getter denied;
  # genuine relevant local event fails unknown with no write.
  for mode in ['clear','key-change']:
   stage('actual denied localStorage getter and trusted relevant '+mode);c=context(browser);p=page_new(c);ready(p);import_bytes(p,'B1',fixture['B1']['raw'].encode());peer=page_new(c);ready(peer,False);wait_peer(peer)
   exact=session_raw(p);p.evaluate("""()=>{Object.defineProperty(window,'localStorage',{configurable:true,get(){throw Error('test-only denied localStorage getter')}})}""")
   p.evaluate("""async k=>{const f=document.createElement('iframe');f.src='/equipment-prototypes/08-06/current/model-manifest.json';f.style.display='none';document.body.append(f);await new Promise(r=>f.onload=r);f.contentWindow.sessionStorage.setItem(k,'other-area')}""",KEY)
   p.wait_for_function('k=>window.__qaEvents.some(e=>e.key===k&&e.trusted&&e.other)',arg=KEY);ck('actual known other storage area ignored despite denied getter '+mode,diag(p)['authority']['writer'] and session_raw(p)==exact and diag(p)['poseVisible'])
   own=counts(p)['writes'];event_key=None if mode=='clear' else KEY;expected=None if mode=='clear' else fixture['empty']['raw']
   if mode=='clear':peer.evaluate('()=>window.__qaExternalClear()')
   else:peer.evaluate('a=>window.__qaExternalSet(a[0],a[1])',[KEY,expected])
   p.wait_for_function('()=>window.__dageInspection().authority.session.unknown');ck('actual trusted local '+mode+' revokes and hides despite denied getter',unknown(p) and counts(p)['writes']==own and session_raw(p)==expected and any(x['trusted'] and x['local'] and x['key']==event_key for x in counts(p)['events']));unlock(peer);c.close()
  stage('actual lost canvas + real local clear + restore must remain unknown')
  c=context(browser);p=page_new(c);ready(p);import_bytes(p,'B1',fixture['B1']['raw'].encode());lose(p);peer=page_new(c);ready(peer);own=counts(p)['writes'];peer.evaluate('()=>window.__qaExternalClear()');p.wait_for_function('()=>window.__dageInspection().authority.session.unknown');restore(p,False);ck('actual restored GL with clear remains unknown/no own write',unknown(p) and counts(p)['writes']==own and session_raw(p) is None);c.close()

  for mode in ['read-denied','same-tab-drift','quota-clear','report-json','report-csv','forensic']:
   stage('actual live export/storage fault '+mode);c=context(browser);p=page_new(c)
   if mode=='forensic':
    p.goto(origin+CURRENT+'model-manifest.json');p.evaluate('k=>window.__qaExternalSet(k,String.fromCharCode(120,0,0xd800,13,10))',KEY)
   ready(p)
   if mode!='forensic':import_bytes(p,'B1',fixture['B1']['raw'].encode())
   prior=session_raw(p);own=counts(p)['writes']
   if mode=='quota-clear':
    p.evaluate('()=>window.__qaQuota=true');click(p,'#select-B2');ck('actual quota write refused, exact confirmed prior cached read-only',session_raw(p)==prior and counts(p)['writes']==own and not diag(p)['authority']['writer'] and not diag(p)['authority']['session']['unknown'])
    ck('actual confirmed quota prior export only with live exact read',download(p,'#export-raw','quota-prior-export.json')==prior.encode())
    peer=page_new(c);ready(peer);peer.evaluate('()=>window.__qaExternalClear()');p.wait_for_function('()=>window.__dageInspection().authority.session.unknown');ck('actual postfault genuine clear invalidates prior stored state, no own write',unknown(p) and counts(p)['writes']==own and session_raw(p) is None)
   else:
    sel={'report-json':'#report-json','report-csv':'#report-csv','forensic':'#export-forensic'}.get(mode,'#export-raw')
    expected=prior
    if mode in ['same-tab-drift','report-csv']:
     expected=fixture['B3']['raw'];p.evaluate('a=>window.__qaExternalSet(a[0],a[1])',[KEY,expected])
    else:p.evaluate('()=>window.__qaDenyRead=true')
    downloads_before=len(download_objects.get(p,[]));click(p,sel);p.wait_for_function('()=>window.__dageInspection().authority.session.unknown');p.wait_for_timeout(250)
    ck('actual current raw cannot be exported on drift/denial '+mode,unknown(p) and counts(p)['writes']==own and session_raw(p)==expected and len(download_objects.get(p,[]))==downloads_before)
   c.close()
  stage('actual initial denied storage read no fabricated display/authority')
  c=context(browser,deny_start=True);p=page_new(c);ready(p,False);ck('actual startup denial unknown hidden no lease/writes',unknown(p) and counts(p)['writes']==0 and not p.evaluate('async k=>(await navigator.locks.query()).held.some(x=>x.name===k)',KEY));c.close()
  stage('actual malformed raw forensic exact code units, explicit repair')
  c=context(browser);p=page_new(c);p.goto(origin+CURRENT+'model-manifest.json');p.evaluate('k=>window.__qaExternalSet(k,String.fromCharCode(120,0,0xd800,13,10))',KEY);ready(p)
  ck('actual invalid known raw hides source and gates repair until forensic save',diag(p)['authority']['session']['invalid'] and not diag(p)['poseVisible'] and p.locator('#replace-confirm').is_disabled())
  forensic=download(p,'#export-forensic','known-invalid-utf16le.bin');ck('actual NUL/unpaired surrogate CRLF exact UTF16LE forensic',forensic==bytes([120,0,0,0,0,216,13,0,10,0]));p.locator('#replace-confirm').check();click(p,'#new-session');p.wait_for_function('()=>!window.__dageInspection().authority.session.invalid');ck('actual explicit separately confirmed repair exact empty',session_raw(p)==fixture['empty']['raw'])
  # Actual valid but noncanonical bytes do not replace current record.
  import_bytes(p,'noncanonical',(' '+fixture['B1']['raw']).encode(),False);ck('actual noncanonical raw refused, old exact empty unchanged',session_raw(p)==fixture['empty']['raw']);c.close()
  stage('actual narrow themed desktop/phone-sized model, source macros and labels')
  n=context(browser,{'width':390,'height':844});p=page_new(n);ready(p);narrow_raw=session_raw(p);narrow_writes=counts(p)['writes']
  for theme in ['light','dark']:
   if theme=='dark':click(p,'#theme')
   set_view(p,'overall');shot(p,'narrow-entry-'+theme+'.png');click(p,'#focus');p.wait_for_function('()=>document.body.dataset.modelFocus==="true"');shot(p,'narrow-focus-'+theme+'.png')
   for name in ['microscope','hook','coupon','link']:
    set_view(p,name);filename='narrow-focus-'+name+'-'+theme+'.png';shot(p,filename)
    if name=='coupon':micro_compare(p,filename)
   set_view(p,'overall');click(p,'#focus')
  ck('actual narrow camera/theme labels change no canonical raw/writes',session_raw(p)==narrow_raw and counts(p)['writes']==narrow_writes)
  stage('actual narrow chart after trusted exact source B1 import in both themes');click(p,'#theme');import_bytes(p,'narrow-chart-B1',fixture['B1']['raw'].encode());chart_raw=session_raw(p);chart_writes=counts(p)['writes']
  for theme in ['light','dark']:
   if theme=='dark':click(p,'#theme')
   name='narrow-chart-'+theme+'.png';shot(p,name,'#plot',False);chart_proof(p,name)
  ck('actual narrow chart themes do not mutate canonical source receipt',session_raw(p)==chart_raw and counts(p)['writes']==chart_writes);n.close()
  verify_screens();ck('all actual canonical browser evidence distinct exact counts',len(browser_index['portable'])==8 and len(browser_index['peers'])==16 and len(browser_index['imports'])==8 and len(browser_index['operator'])==7 and len(browser_index['targetReports'])==2 and len(browser_index['capStages'])==10)
  frozen_operator={'operator-B1-replayed.json':'dfdf4a5e29a57f6fbea9b5918240a10395683e2238c772e5055242704df8d68c','operator-B1-graphics-held.json':'70a2cc2164faf1c2290e56b51a60d1c9cfb4bf87a007a9787cff9356e5a843e1','operator-B1-terminal.json':'50d1f870bc9f364da9e92b29eaaf7db0384ea301accc206f57f4b8d04b067ed3','operator-B2-replayed.json':'02926ef14a1f686df360284c535765924f8e6459021da204d3d174af2c0843f1','operator-B3-replayed.json':'999bdd594b6ea6479b46ae8208480e674b9706b201b440bb2b5c5dfe25881b6d','operator-cap-replayed-terminal.json':CAP_SHA['replay-terminal'],'operator-cap-terminal.json':CAP_SHA['loss-terminal']}
  ck('all seven previous actual operator histories byte exact',{x['file']:x['sha256'] for x in result['rawRecords']}==frozen_operator and all(sha((args.out/k).read_bytes())==v for k,v in frozen_operator.items()))
  ck('actual no uncaught application errors',not result['errors']);ck('actual loopback only HTTP(S)',not result['externalRequests']);ck('actual no request failures or application warning observations',not result['requestFailures'] and not result['warnings'])
  failures=[x for x in result['requests'] if x['status']>=400 and urlsplit(x['url']).path!='/favicon.ico'];result['httpFailures']=[x for x in result['requests'] if x['status']>=400];save();ck('actual no failed required HTTP resource',not failures);ck('evidence serialization preserves finite typed observations without anomalies',not result['serializationAnomalies'])
  browser.close();stage('complete');save()
except Exception as e:
 result['failure']={'type':type(e).__name__,'error':str(e),'traceback':traceback.format_exc()};save();raise
finally:
 overrides.clear();server.shutdown()
