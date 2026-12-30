"""Actual isolated standard production-dist legacy Oxford ICP180 dry schematic teaching evidence. No measured holdout or physical process."""
import argparse,base64,hashlib,json,math,pathlib,threading,traceback
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlsplit
from urllib.request import urlopen
from playwright.sync_api import sync_playwright
from PIL import Image
P=argparse.ArgumentParser()
for k in ['public','out','runtime22','runtime24']:P.add_argument('--'+k,type=pathlib.Path,required=True)
P.add_argument('--chrome',required=True);P.add_argument('--headful',action='store_true');args=P.parse_args();args.out.mkdir(parents=True,exist_ok=True)
CURRENT='/equipment-prototypes/04-02/current/';ENTRY=CURRENT+'index.html?evidence=1';KEY='bts.instrument.04-02.etch-schematic.v1'
SOURCES={"geometry":["/equipment/04-02/oxford-icp180.gltf",169036,"ae84d41ed42852c5e14bc69f899444625b0b0bc344473cdec80ccda0c12ccace"],"solver":["/equipment/04-02/etch-engine.mjs",6794,"c2db0f180f15abc20e7f1f310e0a25f5ba35bae5203567ee2e86b7c4f9704557"],"template":["/equipment/04-02/calibration-example.json",850,"ee6ec4ac3638fd0f3d20a9f0f2564dbfbff9fb8a6c05c433fd894a4de661b02d"],"example":["/equipment/04-02/example-result.json",1932,"efc7e28924bb980e7c1dd15452c7681222b020587a45cd818ed6f1de198453ba"],"modelSource":["/equipment/04-02/model-source.json",96652,"00371a1e3c01e94e8af326b08c430cbb8a0d8f6b7754502b716be7ffb50d18bf"]}
PROGRAM=['app.mjs?viewer-theme=1','identity.mjs','state.mjs','controller.mjs','rig.mjs','labels.mjs','display.mjs','station.css']
FLAGS=['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--force-device-scale-factor=1']
METRIC=['metric-'+x+'.png' for x in ['front','rear','left','right','overall']]
MACROS=['macro-'+x+'.png' for x in ['lock','source','console','controls','wafer']]
NARROW_MODEL=['narrow-'+x+'-'+t+'.png' for t in ['light','dark'] for x in ['top','entry','focus','lock','console','wafer']]
DISPLAY_NAMES=['desktop-reference','desktop-synthetic','desktop-partial','desktop-oxide','narrow-light-reference','narrow-dark-reference']
DISPLAY=['display-'+x+'-section.png' for x in DISPLAY_NAMES]
LINKED=['linked-desktop-reference-console.png','linked-desktop-synthetic-console.png']
OPERATOR_IMAGES=['source-open-lid.png','source-wafer-lock.png','source-logical-chuck-cut.png','source-chuck-default-occluded.png','source-chuck-wafer-oblique.png','source-returned-wafer.png']+[f'raised-lid-{name}-{kind}.png' for name in ['loaded-lock','returned-rest'] for kind in ['default-occluded','rear-orbit']];REQUIRED=METRIC+MACROS+NARROW_MODEL+DISPLAY+LINKED+OPERATOR_IMAGES
LABEL_NAMES={"Load lid handle":"Load lid handle","Wafer 100mm":"Same wafer · 100 mm","Transfer fork":"Transfer fork (static)","Transfer gate housing":"Gate housing (static)","RF biased chuck":"RF chuck (schematic)","Water-cooled RF coil 3":"RF coil","ICP source cover":"Source cover","Authored teaching display":"Teaching display","Control panel":"OEM panel (static)","Brand plate":"Oxford","Rear services panel":"Rear services","Authored inert rest mat":"Authored rest mat"}
FIXTURE_SOURCE=args.runtime22/'runtime-manifest.json'
FIXTURE_SHA=json.loads(FIXTURE_SOURCE.read_text())['fixtureSHA256']
overrides={}
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  p=urlsplit(self.path).path
  if p in overrides:
   payload=overrides[p];self.send_response(200);self.send_header('Content-Type',self.guess_type(p));self.send_header('Content-Length',str(len(payload)));self.end_headers();self.wfile.write(payload);return
  super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(args.public.resolve())));threading.Thread(target=server.serve_forever,daemon=True).start();origin='http://127.0.0.1:'+str(server.server_port)
result={'scope':'actual isolated standard production dist; original legacy summary and pinned synthetic table only; not published/native/physical or measured','checks':[],'requests':[],'requestFailures':[],'externalRequests':[],'errors':[],'warnings':[],'screens':[],'captureFailures':[],'rayHits':[],'rawRecords':[],'downloads':[],'serializationAnomalies':[],'labelChecks':[],'displayProofs':[],'waitingStage':'initial','physicalHeadset':False,'nativePalace':False,'hardwareConnected':False,'measured':False,'physicalClearance':False,'physicalOperation':False,'recipeQualified':False,'empiricalHoldout':False,'headfulRequested':args.headful,'requestedArguments':FLAGS}
response_objects={};download_objects={}
browser_index={'fixtureSHA256':FIXTURE_SHA,'portable':[],'peers':[],'imports':[],'operator':[],'reports':[]}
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
 safe=evidence_value(result,'result');safe_index=evidence_value(browser_index,'runtime');safe['serializationAnomalies']=list(result['serializationAnomalies'])
 (args.out/'result.json').write_text(json.dumps(safe,indent=2,ensure_ascii=True,allow_nan=False)+'\n')
 (args.out/'runtime-browser.json').write_text(json.dumps(safe_index,indent=2,ensure_ascii=True,allow_nan=False)+'\n')
def ck(name,value):
 result['checks'].append({'name':name,'pass':bool(value)});save();print(('PASS ' if value else 'FAIL ')+name,flush=True);assert value,name
def stage(name):result['waitingStage']=name;save();print('START '+name,flush=True)
def diag(page):return page.evaluate('window.__oxfordInspection?.()')
def session_raw(page):return page.evaluate('k=>window.__qaPeek(k)',KEY)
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
def context(browser,viewport=None,deny_start=False,gate_lease=False,no_locks=False):
 c=browser.new_context(viewport=viewport or {'width':1600,'height':1200},device_scale_factor=1,color_scheme='light',accept_downloads=True)
 c.add_init_script("""(()=>{
 const K='bts.instrument.04-02.etch-schematic.v1',area=window.localStorage,origGet=Storage.prototype.getItem,origSet=Storage.prototype.setItem,origClear=Storage.prototype.clear;
 window.__qaReads=0;window.__qaWrites=0;window.__qaAttempts=0;window.__qaEvents=[];window.__qaQuota=false;window.__qaDenyRead=DENY_START_TOKEN;
 window.__qaPeek=k=>origGet.call(area,k);window.__qaExternalSet=(k,v)=>origSet.call(area,k,v);window.__qaExternalClear=()=>origClear.call(area);
 Storage.prototype.getItem=function(k){if(this===area&&k===K){window.__qaReads++;if(window.__qaDenyRead)throw Error('test-only read denial')}return origGet.call(this,k)};
 Storage.prototype.setItem=function(k,v){if(this===area&&k===K){window.__qaAttempts++;if(window.__qaQuota)throw new DOMException('test-only quota','QuotaExceededError');const ret=origSet.call(this,k,v);window.__qaWrites++;return ret}return origSet.call(this,k,v)};
 window.__qaSuppressStorage=false;window.__qaGLEvents=[];window.__qaBlobModules=[];
 window.__qaOperatorEvents=[];window.__qaMotionActive=false;window.__qaMotionWitnesses=[];for(const type of ['pointerdown','pointerup','click','change','input'])document.addEventListener(type,e=>{if(['model','section-map','case-select','cal-select','open','close','load','unload','chuck','return','run','recover','cut'].includes(e.target.id))window.__qaOperatorEvents.push({type,trusted:e.isTrusted,id:e.target.id,value:e.target.value??null,x:e.clientX??null,y:e.clientY??null,raw:origGet.call(area,K),writes:window.__qaWrites})},true);
 // Observe an existing real wheel event, never synthesize, prevent or
 // redirect scrolling. Only the explicit narrow ordinary-entry witness uses it.
 window.__qaWheelEvents=[];window.addEventListener('wheel',e=>{if(window.__qaTrackEntryWheel)window.__qaWheelEvents.push({trusted:e.isTrusted,deltaX:e.deltaX,deltaY:e.deltaY,deltaMode:e.deltaMode,x:e.clientX,y:e.clientY,target:e.target?.tagName??null,targetOnModel:!!e.target?.closest?.('#model'),scrollX,scrollY,focus:document.body.dataset.modelFocus==='true',raw:origGet.call(area,K),writes:window.__qaWrites})},{capture:true,passive:true});
 // Passive pre-handler evidence: actual browser File bytes, trusted event
 // identity, current raw and write count. Independent File.arrayBuffer reads
 // cannot create a source event, set a value or change session authority.
 window.__qaImportEvents=[];window.__qaConsentEvents=[];
 const eventRaw=()=>{const raw=origGet.call(area,K);return raw===String.fromCharCode(120,0,55296,13,10)?{raw:null,rawTransportOmittedForExactNumericWitness:true,forensicUnits:Array.from({length:raw.length},(_,i)=>raw.charCodeAt(i))}:{raw}};
 for(const type of ['input','change','cancel'])document.addEventListener(type,e=>{if(e.target.id==='replace-confirm')window.__qaConsentEvents.push({type,trusted:e.isTrusted,checked:e.target.checked,...eventRaw(),writes:window.__qaWrites});if(e.target.id!=='import-file')return;
 const files=[...(e.target.files??[])],row={type,trusted:e.isTrusted,...eventRaw(),writes:window.__qaWrites,confirmed:document.querySelector('#replace-confirm').checked,files:files.map(f=>({name:f.name,size:f.size,type:f.type,sha256:null,error:null}))};window.__qaImportEvents.push(row);
 files.forEach((f,i)=>f.arrayBuffer().then(b=>crypto.subtle.digest('SHA-256',b)).then(b=>row.files[i].sha256=Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join(''),err=>row.files[i].error=String(err)));
 },true);
 let viewer;const observedRenderers=new WeakSet();window.__qaActualFrame=null;window.__qaRenderSequence=0;window.__qaTrackRenderWitness=false;window.__qaRenderWitnesses=[];window.__qaThemeRAF=[];window.__qaAttachedRenderer=null;window.__qaBoundaryWitnesses=[];window.__qaThemeCallbackID=0;window.__qaActiveThemeCallback=null;
 Object.defineProperty(window,'BTSViewer',{configurable:true,get:()=>viewer,set(value){if(!value?.attach){viewer=value;return}
  viewer=Object.freeze({...value,attach(renderer){const r=value.attach(renderer);if(r.domElement?.id==='model'&&!observedRenderers.has(r)){
   observedRenderers.add(r);window.__qaAttachedRenderer=r;const actualRender=r.render.bind(r);r.render=(scene,camera)=>{const source=scene.getObjectByName('Original Oxford PlasmaLab System 100 ICP180 04-02'),witness=window.__qaTrackRenderWitness?{callbackId:window.__qaActiveThemeCallback,raw:origGet.call(area,K),sceneUUID:scene.uuid,cameraUUID:camera.uuid,sourceUUID:source?.uuid??null,sourceVisible:!!source?.visible,canvasVisible:!r.domElement.hidden,boundIDs:['Authored teaching display','Wafer 100mm'].map(k=>source?.getObjectByName(k)?.uuid??null)}:null;const motion=window.__qaMotionActive&&source?{raw:origGet.call(area,K),writes:window.__qaWrites,waferUUID:source.getObjectByName('Wafer 100mm')?.uuid??null,waferPosition:source.getObjectByName('Wafer 100mm')?.getWorldPosition(source.position.clone()).toArray()??null,lidQuaternion:source.getObjectByName('Load lid pivot')?.quaternion.toArray()??null,sourceVisible:source.visible}:null;const result=actualRender(scene,camera);if(motion)window.__qaMotionWitnesses.push({...motion,sequence:window.__qaRenderSequence+1});window.__qaActualFrame={scene,camera,sequence:++window.__qaRenderSequence};if(witness){window.__qaRenderWitnesses.push({...witness,sequence:window.__qaRenderSequence});if(window.__qaRenderWitnesses.length>80)window.__qaRenderWitnesses.shift()}return result};
  }return r}})}
 });
 // Install an outer passive observer AFTER the actual corrected station
 // constructor has wrapped the attached renderer. It merely calls that
 // exact existing method once with the same receiver/arguments and records
 // the actual return/raw/read/write/visibility/inner sequence before/after.
 // It never calls render itself, never grants access, never resets state.
 window.__qaInstallStationBoundaryWitness=()=>{const r=window.__qaAttachedRenderer,f=window.__qaActualFrame,station=r?.render;if(!r||!f||r.domElement!==document.querySelector('#model')||typeof station!=='function')throw Error('Actual attached station renderer missing');const guardSource=Function.prototype.toString.call(station);
  if(!guardSource.includes('currentForDisplay()')||!guardSource.includes('attachedRender(s,c)')||!guardSource.includes('drawing||instance!==renderer'))throw Error('Actual station draw boundary missing');
  const capture=(s,c)=>{const src=s.getObjectByName('Original Oxford PlasmaLab System 100 ICP180 04-02'),last=window.__qaActualFrame;return {sequence:window.__qaRenderSequence,raw:origGet.call(area,K),reads:window.__qaReads,writes:window.__qaWrites,sceneUUID:s.uuid,cameraUUID:c.uuid,sourceUUID:src?.uuid??null,sameScene:s===last?.scene,sameCamera:c===last?.camera,sourceVisible:!!src?.visible,canvasVisible:!r.domElement.hidden,labelsVisible:!document.querySelector('#labels').hidden,sliceVisible:!document.querySelector('#section-map').hidden,monitorVisible:!!src?.visible&&!!src?.getObjectByName('Authored teaching display')?.visible,boundIDs:['Authored teaching display','Wafer 100mm'].map(k=>src?.getObjectByName(k)?.uuid??null)}};
  r.render=function(s,c){if(!window.__qaTrackRenderWitness)return station.call(this,s,c);const w={callbackId:window.__qaActiveThemeCallback,receiverIsRenderer:this===r,before:capture(s,c),returned:null,thrown:null};try{const out=station.call(this,s,c);w.returned=out??null;return out}catch(err){w.thrown=String(err);throw err}finally{w.after=capture(s,c);window.__qaBoundaryWitnesses.push(w);if(window.__qaBoundaryWitnesses.length>80)window.__qaBoundaryWitnesses.shift()}};
  return {guardSource,actualThemeAttach:r.domElement.hasAttribute('data-bts-3d'),sceneUUID:f.scene.uuid,cameraUUID:f.camera.uuid,sourceUUID:f.scene.getObjectByName('Original Oxford PlasmaLab System 100 ICP180 04-02')?.uuid??null,boundIDs:['Authored teaching display','Wafer 100mm'].map(k=>f.scene.getObjectByName(k)?.uuid??null),sequence:f.sequence}
 };
 // Passive actual monitor canvas draw calls, TextMetrics and source stroke paths.
 const C=CanvasRenderingContext2D.prototype,nativeRect=C.fillRect,nativeText=C.fillText,nativeArc=C.arc,nativeBegin=C.beginPath,nativeMove=C.moveTo,nativeLine=C.lineTo,nativeStroke=C.stroke,nativeFill=C.fill;
 window.__qaMonitorFrames={};window.__qaMonitorSeq=0;
 const monitors=['section-map','teaching-monitor'],paths=new WeakMap(),canvasId=c=>c.id==='section-map'?'section-map':(!c.id&&c.width===648&&c.height===424?'teaching-monitor':null),frame=ctx=>window.__qaMonitorFrames[canvasId(ctx.canvas)];window.__qaMonitorCanvas=null;
 C.fillRect=function(x,y,w,h){const id=canvasId(this.canvas);if(monitors.includes(id)){if(id==='teaching-monitor')window.__qaMonitorCanvas=this.canvas;const m=this.getTransform();if(x===0&&y===0&&w*m.a===this.canvas.width&&h*m.d===this.canvas.height)window.__qaMonitorFrames[id]={sequence:++window.__qaMonitorSeq,backing:[this.canvas.width,this.canvas.height],logical:[w,h],matrix:[m.a,m.b,m.c,m.d,m.e,m.f],background:this.fillStyle,texts:[],rects:[],arcs:[],strokes:[],fills:[]};const f=frame(this);if(f)f.rects.push({x,y,w,h,color:this.fillStyle,alpha:this.globalAlpha})}return nativeRect.apply(this,arguments)};
 C.fillText=function(t,x,y){const f=frame(this);if(f){const m=this.measureText(t);f.texts.push({text:String(t),x,y,font:this.font,align:this.textAlign,baseline:this.textBaseline,ink:this.fillStyle,metrics:{width:m.width,left:m.actualBoundingBoxLeft,right:m.actualBoundingBoxRight,ascent:m.actualBoundingBoxAscent,descent:m.actualBoundingBoxDescent}})}return nativeText.apply(this,arguments)};
 const nativeClose=C.closePath;C.closePath=function(){if(frame(this))paths.get(this)?.push({type:'close'});return nativeClose.apply(this,arguments)};
 C.beginPath=function(){if(frame(this))paths.set(this,[]);return nativeBegin.apply(this,arguments)};
 C.moveTo=function(x,y){if(frame(this))paths.get(this)?.push({type:'move',x,y});return nativeMove.apply(this,arguments)};
 C.lineTo=function(x,y){if(frame(this))paths.get(this)?.push({type:'line',x,y});return nativeLine.apply(this,arguments)};
 C.arc=function(x,y,r,start,end){const f=frame(this);if(f){const a={type:'arc',x,y,r,start,end};f.arcs.push(a);paths.get(this)?.push(a)}return nativeArc.apply(this,arguments)};
 C.stroke=function(){const f=frame(this);if(f)f.strokes.push({color:this.strokeStyle,width:this.lineWidth,path:[...(paths.get(this)??[])]});return nativeStroke.apply(this,arguments)};
 C.fill=function(){const f=frame(this);if(f)f.fills.push({color:this.fillStyle,path:[...(paths.get(this)??[])]});return nativeFill.apply(this,arguments)};
 window.addEventListener('storage',e=>{const relevant=e.isTrusted&&e.storageArea===area&&(e.key===K||e.key===null),suppressed=relevant&&window.__qaSuppressStorage;window.__qaEvents.push({key:e.key,clear:e.newValue===null,trusted:e.isTrusted,local:e.storageArea===area,other:e.storageArea!==area,length:e.newValue?.length??null,suppressed});if(suppressed)e.stopImmediatePropagation()},true);
 for(const type of ['webglcontextlost','webglcontextrestored'])document.addEventListener(type,e=>{if(e.target.id==='model')window.__qaGLEvents.push({type,trusted:e.isTrusted,actualLost:e.target.getContext('webgl2').isContextLost()})},true);
 const nativeCreate=URL.createObjectURL.bind(URL);URL.createObjectURL=blob=>{const u=nativeCreate(blob);if(blob.type==='text/javascript'){const event={url:u,size:blob.size,type:blob.type};window.__qaBlobModules.push(event);blob.arrayBuffer().then(b=>crypto.subtle.digest('SHA-256',b)).then(b=>event.sha256=Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join(''))}return u};
 if(NO_LOCKS_TOKEN)Object.defineProperty(navigator,'locks',{configurable:true,value:undefined});window.__qaGateLease=GATE_LEASE_TOKEN;window.__qaLeaseCallbacks=[];const lockRequest=LockManager.prototype.request;
 LockManager.prototype.request=function(name,opts,fn){return lockRequest.call(this,name,opts,async lock=>{if(name===K&&lock&&window.__qaGateLease)await new Promise(resolve=>window.__qaLeaseCallbacks.push(resolve));return fn(lock)})};
 const nativeRAF=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=fn=>{const source=Function.prototype.toString.call(fn);
 const theme=window.__qaTrackRenderWitness&&source.includes('renderer.render(...last)')&&source.includes('canvas.isConnected')&&source.includes('getScissorTest'),w=theme?{id:++window.__qaThemeCallbackID,source,scheduledSequence:window.__qaRenderSequence,ran:false}:null;if(w)window.__qaThemeRAF.push(w);
 return nativeRAF(ts=>{const previous=window.__qaActiveThemeCallback;if(w){w.sequenceBefore=window.__qaRenderSequence;w.rawBefore=origGet.call(area,K);w.ran=true;window.__qaActiveThemeCallback=w.id}try{return fn(ts)}finally{if(w){w.sequenceAfter=window.__qaRenderSequence;w.rawAfter=origGet.call(area,K);window.__qaActiveThemeCallback=previous}}})};
 })()""".replace("DENY_START_TOKEN","true" if deny_start else "false").replace("GATE_LEASE_TOKEN","true" if gate_lease else "false").replace("NO_LOCKS_TOKEN","true" if no_locks else "false"))
 return c
def page_new(c):p=c.new_page();monitor(p);return p
def ready(p,writer=True):
 p.goto(origin+ENTRY,wait_until='domcontentloaded',timeout=60000)
 p.wait_for_function('()=>window.__oxfordInspection?.().ready===true && !!window.__oxfordInspection().authority',timeout=45000)
 if writer:p.wait_for_function('()=>window.__oxfordInspection().authority.writer===true',timeout=45000)
def click(p,sel):p.locator(sel).click(timeout=15000)
def action(p,sel,accepted=True):
 settle(p);before=session_raw(p);click(p,sel);settle(p);after=session_raw(p);ck('trusted accessible '+sel,(after!=before)==accepted);return after
def set_view(p,name):
 click(p,'[data-view="'+name+'"]');p.locator('#model').scroll_into_view_if_needed();p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
def retain(p,name):
 raw=session_raw(p);assert raw is not None;f=args.out/('operator-'+name+'.json');f.write_bytes(raw.encode());row={'name':name,'file':f.name,'sha256':sha(f.read_bytes()),'revision':json.loads(raw)['snapshot']['revision']};browser_index['operator'].append(row);result['rawRecords'].append(row);save();return raw,f.name
def download(p,selector,name):
 with p.expect_download(timeout=15000) as d:click(p,selector)
 f=args.out/name;d.value.save_as(f);return f.read_bytes()
FORENSIC_UNITS=[120,0,55296,13,10]
FORENSIC_BYTES=bytes.fromhex('7800000000d80d000a00')
FORENSIC_SHA='e8433d464a8ca56235e740edb56a3d347879067db902ba8a76e4de67afb3c576'
def units_encoding(units):
 if not isinstance(units,list) or any(type(v) is not int or not 0<=v<=65535 for v in units):raise ValueError('Not exact UTF-16 code units')
 return b''.join(v.to_bytes(2,'little') for v in units)
def unit_observation(p,authority=False):
 # Numeric UTF-16 code units inside the browser, not driver string transport.
 obs=p.evaluate("""a=>{const measure=v=>v===null?null:{length:v.length,units:Array.from({length:v.length},(_,i)=>v.charCodeAt(i))};return {storage:measure(window.__qaPeek(a[0])),authority:a[1]?measure(window.__oxfordInspection().authority.session.raw):undefined}}""",[KEY,authority])
 for k in ['storage','authority']:
  if obs.get(k) is not None:
   v=obs[k];binary=units_encoding(v['units']);v['byteLength']=len(binary);v['hex']=binary.hex();v['sha256']=sha(binary)
 return obs
def exact_forensic(obs,authority=False):
 expected={'length':5,'units':FORENSIC_UNITS,'byteLength':10,'hex':FORENSIC_BYTES.hex(),'sha256':FORENSIC_SHA}
 def same(v):
  return isinstance(v,dict) and type(v.get('length')) is int and type(v.get('byteLength')) is int and v==expected and units_encoding(v['units'])==FORENSIC_BYTES
 return same(obs.get('storage')) and (not authority or same(obs.get('authority')))
def transport_diagnostic(p):
 try:
  v=session_raw(p)
  return {'isNull':v is None,'pythonCodePoints':None if v is None else [ord(x) for x in v],'pythonUTF16LEHex':None if v is None else v.encode('utf-16le','surrogatepass').hex(),'pythonDirectEquality':v=='x\x00\ud800\r\n'}
 except Exception as err:return {'exception':type(err).__name__,'error':str(err)}
def forensic_authority(p):
 # Sanitize the actual exact malformed raw in the page, before any driver
 # transport. Preserve all other authority/session fields and a numeric
 # raw witness; an unexpected raw is a hard QA failure, not hidden.
 return p.evaluate("""()=>{const a=window.__oxfordInspection().authority,s=a.session,raw=s.raw;if(raw!==String.fromCharCode(120,0,55296,13,10))throw Error('Malformed repair authority raw differs from exact code-unit sentinel');return {...a,session:{...s,raw:null,rawTransportOmittedForExactNumericWitness:true,forensicUnits:Array.from({length:raw.length},(_,i)=>raw.charCodeAt(i))}}}""")
def forensic_flags(p):
 return p.evaluate("""()=>{const a=window.__oxfordInspection().authority,s=a.session;return {writer:a.writer,invalid:s.invalid,rawKnown:s.rawKnown,unknown:s.unknown,oversize:s.oversize}}""")
def file_checkpoint(p,live=True,forensic=False):
 numeric=unit_observation(p,authority=live) if forensic else None
 malformed=forensic and exact_forensic(numeric)
 # Do not require even a successful Python raw-string transport for this
 # exact malformed fixture. Store separate diagnostic code points/bytes.
 raw=None if malformed else session_raw(p)
 row={'raw':raw,'writes':counts(p)['writes'],'consent':p.locator('#replace-confirm').is_checked(),'consentDisabled':p.locator('#replace-confirm').is_disabled(),'chooseDisabled':p.locator('#choose-import').is_disabled(),'status':p.locator('#action-status').text_content(),'eventCount':p.evaluate('window.__qaImportEvents.length'),'consentEvents':p.evaluate('window.__qaConsentEvents.length')}
 # Never call the authority/projection diagnostic between an external
 # raw drift and the pending actual native file event.
 if live:row['authority']=forensic_authority(p) if malformed else diag(p)['authority']
 if forensic:row['numericRaw']=numeric
 if malformed:row['rawTransportOmittedForExactNumericWitness']=True;row['transportDiagnostic']=transport_diagnostic(p)
 return row
def file_raw_match(row,event,prior,expected):
 # Only the explicitly named malformed repair uses code units. The browser
 # must have actually observed exactly that five-unit invalid raw. All
 # ordinary canonical raw strings retain exact prior event equality.
 if not row['forensicRepair']:return event==dict(expected,raw=prior['raw'])
 return exact_forensic(prior['numericRaw']) and event.get('forensicUnits')==FORENSIC_UNITS and units_encoding(event['forensicUnits'])==FORENSIC_BYTES and event==dict(expected,raw=None,rawTransportOmittedForExactNumericWitness=True,forensicUnits=FORENSIC_UNITS)
def file_event_proof(row,trusted):
 prior=row['preselection'];events=row['events'];want={'name':row['filename'],'size':row['size'],'type':'application/json','sha256':row['sha256'],'error':None}
 return len(events)==2 and all(file_raw_match(row,e,prior,{'type':type,'trusted':trusted,'writes':prior['writes'],'confirmed':True,'files':[want]}) for type,e in zip(['input','change'],events))
def file_attempt(p,name,body,mode,expected=True,drift=None,target_raw=None):
 forensic=name=='known-invalid-repair';before=file_checkpoint(p,forensic=forensic);filename=name+'.json';f=args.out/'uploads'/filename;f.parent.mkdir(exist_ok=True);f.write_bytes(body);assert f.read_bytes()==body
 row={'mode':mode,'filename':filename,'file':str(f.relative_to(args.out)),'size':len(body),'sha256':sha(body),'before':before,'forensicRepair':forensic};result.setdefault('nativeImportEvidence',[]).append(row);save()
 if forensic:ck('actual malformed repair starts from exact current authority and storage units',exact_forensic(before['numericRaw'],authority=True) and before['authority']['session']['invalid'] and before['authority']['session']['rawKnown'] and not before['authority']['session']['unknown'] and before['authority']['session']['raw'] is None and before['authority']['session']['rawTransportOmittedForExactNumericWitness'] is True and before['authority']['session']['forensicUnits']==FORENSIC_UNITS and before['authority']['writer'] and before['writes']==0)
 try:
  checkbox=p.locator('#replace-confirm')
  # The refused synthetic file can leave DOM checked, though consent was
  # cancelled. Obtain a fresh actual operator change, never assign checked.
  if checkbox.is_checked():checkbox.uncheck(timeout=15000)
  checkbox.check(timeout=15000)
  row['consented']=file_checkpoint(p,False,forensic=forensic)
  row['consentChanges']=p.evaluate('n=>window.__qaConsentEvents.slice(n)',before['consentEvents']);save()
  expected_flags=([False] if before['consent'] else [])+[True]
  expected_changes=[{'type':kind,'trusted':True,'checked':value,'writes':before['writes']} for value in expected_flags for kind in ['input','change']]
  same_consent=len(row['consentChanges'])==len(expected_changes) and all(file_raw_match(row,e,before,x) for e,x in zip(row['consentChanges'],expected_changes))
  same_raw=exact_forensic(row['consented']['numericRaw']) if forensic else row['consented']['raw']==before['raw']
  ck('actual trusted fresh file confirmation '+name,same_consent and row['consented']['consent'] and not row['consented']['chooseDisabled'] and same_raw and row['consented']['writes']==before['writes'])
  with p.expect_file_chooser(timeout=15000) as chooser:click(p,'#choose-import')
  if drift is not None:p.evaluate('x=>window.__qaExternalSet(x[0],x[1])',[KEY,drift])
  row['preselection']=file_checkpoint(p,False,forensic=forensic);save()
  if mode=='synthetic negative':
   # The old exact buffer route invokes injected synthetic input/change.
   # Deliberately run that old API as a negative, never a positive.
   chooser.value.set_files({'name':filename,'mimeType':'application/json','buffer':body})
  else:
   # Existing on-disk fixture via local-path Chromium CDP file chooser.
   # Trust is not assumed: both real event objects and bytes must match.
   chooser.value.set_files(str(f.resolve()))
  p.wait_for_function('n=>{const e=window.__qaImportEvents.slice(n);return e.length>=2&&e.every(x=>x.files.every(f=>f.sha256||f.error))}',arg=before['eventCount'],timeout=15000)
  row['events']=p.evaluate('n=>window.__qaImportEvents.slice(n)',before['eventCount']);save()
  ck('actual file input/change trust and exact File bytes '+name,file_event_proof(row,mode!='synthetic negative'))
  if mode=='valid native' and expected:p.wait_for_function('a=>window.__qaPeek(a[0])===a[1]&&!document.querySelector("#replace-confirm").checked&&document.querySelector("#action-status").textContent==="Exact validated virtual session restored."',arg=[KEY,target_raw if target_raw is not None else body.decode()],timeout=25000)
  elif mode=='stale native':
   # Observe product completion through passive DOM before a live diagnostic
   # could itself revoke the stale authority. No allow-list/timeout waiver.
   p.wait_for_function('old=>!document.querySelector("#replace-confirm").checked&&document.querySelector("#action-status").textContent!==old&&document.querySelector("#action-status").textContent!=="Exact validated virtual session restored."',arg=row['preselection']['status'],timeout=15000)
  elif mode=='valid native':p.wait_for_function('()=>!document.querySelector("#replace-confirm").checked',timeout=15000)
 finally:
  row['events']=p.evaluate('n=>window.__qaImportEvents.slice(n)',before['eventCount'])
  row['postPassive']=file_checkpoint(p,False,forensic=forensic);save()
  row['after']=file_checkpoint(p,forensic=forensic);save()
 return row
def import_bytes(p,name,body,expected=True,target_raw=None):
 row=file_attempt(p,name,body,'valid native',expected=expected,target_raw=target_raw);b=row['before'];a=row['after'];target=target_raw if target_raw is not None else body.decode()
 ck('trusted actual session archive selection '+name,(a['raw']==target) if expected else a['raw']==b['raw'])
 if expected:ck('actual native import exact one canonical write and live projection '+name,a['writes']==b['writes']+1 and a['authority']['session']['raw']==target and a['authority']['session']['snapshot']==json.loads(target)['snapshot'] and a['authority']['writer'] and not a['consent'] and a['status']=='Exact validated virtual session restored.')
 if name=='known-invalid-repair' and expected:
  e=body.decode().encode('utf-16le','surrogatepass');units=[int.from_bytes(e[i:i+2],'little') for i in range(0,len(e),2)];want={'length':len(units),'units':units,'byteLength':len(e),'hex':e.hex(),'sha256':sha(e)}
  ck('actual explicit repair replaces malformed raw with exact valid storage and authority code units',a['numericRaw']['storage']==a['numericRaw']['authority']==want and a['raw']==body.decode() and a['writes']==b['writes']+1)
 return a['raw']
def synthetic_file_negative(p,body):
 row=file_attempt(p,'synthetic-empty',body,'synthetic negative');b=row['before'];a=row['after']
 ck('actual original synthetic file payload refuses canonical write',a['raw']==b['raw'] and a['writes']==b['writes'] and a['authority']['session']['snapshot']==b['authority']['session']['snapshot'] and a['authority']['writer'] and row['preselection']['raw']==b['raw'] and row['preselection']['writes']==b['writes'])
def unknown(p):
 d=diag(p);return d['authority']['session']['unknown'] and not d['authority']['writer'] and d['authority']['session']['raw'] is None and d['authority']['session']['snapshot'] is None and not d['poseVisible'] and d['actual'] is None and not d['maps']['visible'] and all(p.locator('#'+k).is_hidden() for k in ['model','section-map','labels']) and all(p.locator('#'+k+' tr').count()==0 for k in ['result-table']) and all(p.locator('#'+k).is_disabled() for k in ['report-json','export-raw','export-forensic','lease']) and d['lastRay'] is None and d['lastAction'] is None and d['displayProof'] is None
def unlock(p):p.wait_for_function('async k=>!(await navigator.locks.query()).held.some(x=>x.name===k)',arg=KEY,timeout=15000)
def lose(p):
 p.evaluate("""()=>{const gl=document.querySelector('#model').getContext('webgl2'),e=gl.getExtension('WEBGL_lose_context');if(!e)throw Error('Actual loss extension missing');window.__qaLoss=e;e.loseContext()}""")
 p.wait_for_function('()=>document.querySelector("#model").getContext("webgl2").isContextLost()&&!window.__oxfordInspection().authority.writer&&window.__qaGLEvents.some(e=>e.type==="webglcontextlost"&&e.trusted&&e.actualLost)',timeout=20000)
def restore(p,known=True):
 p.evaluate('()=>window.__qaLoss.restoreContext()')
 p.wait_for_function('()=>!document.querySelector("#model").getContext("webgl2").isContextLost()&&window.__qaGLEvents.some(e=>e.type==="webglcontextrestored"&&e.trusted&&!e.actualLost)',timeout=30000)
 if known:p.wait_for_function('()=>window.__oxfordInspection().authority.healthy',timeout=15000)
 else:p.wait_for_function('()=>window.__oxfordInspection().authority.session.unknown',timeout=15000)
def wait_writer(p):p.wait_for_function('()=>window.__oxfordInspection().authority.writer',timeout=20000)
def wait_peer(p):p.wait_for_function('()=>window.__oxfordInspection().authority.healthy&&!window.__oxfordInspection().authority.waiting',timeout=20000)
def source_bytes(page,url,expected):
 responses=response_objects.get((page,origin+url),[]);assert responses,'Required exact response absent: '+url
 resp=responses[-1];body=resp.body()
 with urlopen(origin+url) as r:refetch=r.read();status=r.status
 disk=(args.public/urlsplit(url).path.lstrip('/')).read_bytes()
 row={'url':resp.url,'status':resp.status,'refetchStatus':status,'browserBytes':len(body),'browserSHA256':sha(body),'refetchSHA256':sha(refetch),'diskSHA256':sha(disk)}
 result.setdefault('resourceIdentity',[]).append(row);save();ck('actual browser/refetch/disk resource exact '+url,resp.status==200 and status==200 and body==refetch==disk==expected)
 return body
def actual_label_dom(p):
 return p.evaluate("""()=>{const d=window.__oxfordInspection(),c=document.querySelector('#model'),layer=document.querySelector('#labels'),r=c.getBoundingClientRect(),relative=e=>{const b=e.getBoundingClientRect();return {left:b.left-r.left,top:b.top-r.top,right:b.right-r.left,bottom:b.bottom-r.top}},pointer=e=>getComputedStyle(e).pointerEvents;return {hidden:layer.hidden,layout:d.labelLayout,targets:d.targets,visible:[...layer.querySelectorAll('span:not([hidden])')].map(e=>({kind:e.dataset.anchor,text:e.textContent,...relative(e),pointer:pointer(e),visible:!!e.getClientRects().length})),reserved:[relative(document.querySelector('#view-caption')),relative(document.querySelector('#metric-bar'))],layerPointer:pointer(layer),svgPointer:pointer(layer.querySelector('svg')),lines:[...layer.querySelectorAll('line')].map(e=>({x1:Number(e.getAttribute('x1')),y1:Number(e.getAttribute('y1')),x2:Number(e.getAttribute('x2')),y2:Number(e.getAttribute('y2')),pointer:pointer(e)})),hitElements:Object.entries(d.targets).map(([kind,t])=>({kind,element:document.elementFromPoint(t.x,t.y)===c,within:t.x>=0&&t.y>=0&&t.x<innerWidth&&t.y<innerHeight}))}} """)
def rectangles_overlap(a,b,gap=0):return a['left']<b['right']+gap and a['right']+gap>b['left'] and a['top']<b['bottom']+gap and a['bottom']+gap>b['top']
def centroid_rect(x,y,pad=4):return {'left':x-pad,'right':x+pad,'top':y-pad,'bottom':y+pad}
def rect_equal(a,b):return all(abs(a[k]-b[k])<.02 for k in ['left','top','right','bottom'])
def label_proof(row):
 name=row['file'];data=row['labels'];layout=data['layout'];visible=data['visible'];targets=data['targets'];box=row['layout']['canvas']
 assert layout is not None,name
 focus={'console':'Authored teaching display','wafer':'Wafer 100mm'}.get(row['camera']['view']);expected=[k for k in targets if k in LABEL_NAMES and (not focus or k==focus)]
 kinds=[x['kind'] for x in visible];eligible=layout['eligible'];placements=layout['placements'];omitted=layout['omitted']
 result['labelChecks'].append({'file':name,'actualDOM':data,'expectedEligible':expected});save()
 ck('actual eligible labels consistently placed or explicitly omitted '+name,not data['hidden'] and set(eligible)==set(expected) and set(kinds)==set(x['kind'] for x in placements) and set(kinds).isdisjoint(omitted) and set(kinds+omitted)==set(eligible))
 ck('actual labels within viewport, correct source names '+name,all(x['visible'] and x['text']==LABEL_NAMES[x['kind']] and 0<=x['left']<=x['right']<=box['width'] and 0<=x['top']<=x['bottom']<=box['height'] and rect_equal(x,next(z for z in layout['visible'] if z['kind']==x['kind'])) for x in visible))
 ck('actual visible source label bounds disjoint and protected '+name,all(not rectangles_overlap(a,b,3) for i,a in enumerate(visible) for b in visible[:i]) and all(not rectangles_overlap(a,b,3) for a in visible for b in data['reserved']+layout['protectedRects']) and all(not rectangles_overlap(a,centroid_rect(targets[k]['localX'],targets[k]['localY']),3) for a in visible for k in eligible))
 ck('actual label pointer transparency and genuine anchors '+name,data['layerPointer']==data['svgPointer']=='none' and all(x['pointer']=='none' for x in visible+data['lines']) and all(x['element'] for x in data['hitElements'] if x['within'] and x['kind'] in eligible))
 if focus:ck('actual macro source identity not obscured '+name,kinds==[focus] and not omitted and layout['featureBounds'] and not data['lines'] and not rectangles_overlap(visible[0],layout['featureBounds'],3))
def exact_attached_source(x,ident):
 return x['sceneUUID']==ident['sceneUUID'] and x['cameraUUID']==ident['cameraUUID'] and x['sourceUUID']==ident['sourceUUID']
def reset_theme_witness(p):
 p.evaluate('()=>{window.__qaTrackRenderWitness=true;window.__qaRenderWitnesses=[];window.__qaBoundaryWitnesses=[];window.__qaThemeRAF=[];window.__qaThemeDrift=null}')
def wait_actual_theme_callback(p):
 p.wait_for_function('()=>window.__qaThemeRAF.some(w=>w.ran&&Number.isInteger(w.sequenceAfter))',timeout=15000)
 p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
def theme_observation(p):
 # No own product getter; the actual browser wrapper, native callback and
 # real scene/canvas/DOM observations are evidence before diagnosis.
 return p.evaluate("""async k=>{const f=window.__qaActualFrame,src=f?.scene.getObjectByName('Original Oxford PlasmaLab System 100 ICP180 04-02'),q=id=>document.querySelector(id);return {drift:window.__qaThemeDrift,witnesses:window.__qaRenderWitnesses,boundary:window.__qaBoundaryWitnesses,callbacks:window.__qaThemeRAF,afterSequence:window.__qaRenderSequence,raw:window.__qaPeek(k),writes:window.__qaWrites,held:(await navigator.locks.query()).held.filter(x=>x.name===k).map(x=>x.name),passive:{sceneUUID:f?.scene?.uuid??null,cameraUUID:f?.camera?.uuid??null,sourceUUID:src?.uuid??null,sourceVisible:!!src?.visible,canvasVisible:!q('#model').hidden,labelsVisible:!q('#labels').hidden,sliceVisible:!q('#section-map').hidden,monitorVisible:!!src?.visible&&!!src?.getObjectByName('Authored teaching display')?.visible,reportDisabled:q('#report-json').disabled,rawExportDisabled:q('#export-raw').disabled,rows:q('#result-table').children.length,nodes:0,edits:0,theme:document.documentElement.dataset.theme}}}""",KEY)
def callback_exact_source(cb):
 return cb['ran'] and isinstance(cb['id'],int) and cb['id']>0 and all(fragment in cb['source'] for fragment in ['renderer.render(...last)','canvas.isConnected','getScissorTest'])
def healthy_theme_pairs(obs,ident,raw,writes):
 pairs=[]
 for cb in obs['callbacks']:
  if not callback_exact_source(cb) or cb['rawBefore']!=raw or cb['rawAfter']!=raw or cb['sequenceAfter']!=cb['sequenceBefore']+1:continue
  bounds=[b for b in obs['boundary'] if b['callbackId']==cb['id']]
  actual=[v for v in obs['witnesses'] if v['callbackId']==cb['id']]
  if len(bounds)!=1 or len(actual)!=1:continue
  b=bounds[0];v=actual[0];x=b['before'];y=b['after']
  if b['receiverIsRenderer'] and b['returned'] is True and b['thrown'] is None and x['sequence']==cb['sequenceBefore'] and y['sequence']==cb['sequenceAfter'] and v['sequence']==cb['sequenceAfter'] and all(exact_attached_source(z,ident) and z['raw']==raw and z['sourceVisible'] and z['canvasVisible'] and z['boundIDs']==ident['boundIDs'] for z in [x,y,v]) and x['sameScene'] and x['sameCamera'] and y['sameScene'] and y['sameCamera'] and x['writes']==y['writes']==writes and y['reads']==x['reads']+1:pairs.append({'callback':cb,'boundary':b,'underlying':v})
 return pairs
def stale_theme_pairs(obs,ident,raw,writes):
 pairs=[];drift=obs['drift']
 for cb in obs['callbacks']:
  if not callback_exact_source(cb) or cb['scheduledSequence']>drift['sequence'] or cb['sequenceBefore']<drift['sequence'] or cb['sequenceAfter']!=cb['sequenceBefore'] or cb['rawBefore']!=raw or cb['rawAfter']!=raw:continue
  bounds=[b for b in obs['boundary'] if b['callbackId']==cb['id']]
  actual=[v for v in obs['witnesses'] if v['callbackId']==cb['id']]
  if len(bounds)!=1 or actual:continue
  b=bounds[0];x=b['before'];y=b['after']
  if b['receiverIsRenderer'] and b['returned'] is False and b['thrown'] is None and x['sequence']==cb['sequenceBefore'] and y['sequence']==cb['sequenceAfter'] and all(exact_attached_source(z,ident) and z['raw']==raw and z['sameScene'] and z['sameCamera'] and z['writes']==writes for z in [x,y]) and x['sourceVisible'] and x['canvasVisible'] and x['boundIDs']==ident['boundIDs'] and y['reads']==x['reads']+1 and not any(y[k] for k in ['sourceVisible','canvasVisible','labelsVisible','sliceVisible','monitorVisible']):pairs.append({'callback':cb,'boundary':b})
 return pairs
def shot(p,name,scroll=None,capture_labels=True,preserve_scroll=False):
 try:
  p.evaluate('document.fonts.ready')
  if scroll:p.locator(scroll).scroll_into_view_if_needed()
  elif not preserve_scroll:p.evaluate('window.scrollTo(0,0)')
  p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
  p.screenshot(path=str(args.out/name),timeout=20000,animations='disabled')
  with Image.open(args.out/name) as im:
   d=diag(p);layout=p.evaluate("""()=>{const r=document.querySelector('#model').getBoundingClientRect(),b=document.querySelector('#metric-bar i').getBoundingClientRect();return {rootWidth:document.documentElement.clientWidth,rootScroll:document.documentElement.scrollWidth,bodyScroll:document.body.scrollWidth,scrollX,scrollY,dpr:devicePixelRatio,viewport:[innerWidth,innerHeight],focus:document.body.dataset.modelFocus==='true',canvas:{x:r.x,y:r.y,width:r.width,height:r.height},barWidth:b.width}}""")
   canonical=p.evaluate('()=>JSON.stringify(window.__oxfordInspection().authority.session.record)')
   result['screens'].append({'file':name,'format':im.format,'width':im.width,'height':im.height,'sha256':sha((args.out/name).read_bytes()),'camera':d['camera'],'canvas':d['canvas'],'selected':d['authority']['session']['snapshot']['custody'],'theme':d['theme'],'poseVisible':d['poseVisible'],'layout':layout,'labels':actual_label_dom(p) if capture_labels else None,'actualFullViewportPng':True,'canonical':canonical});im.verify();save()
 except Exception as e:result['captureFailures'].append({'file':name,'error':str(e)});save();raise
def entry_checkpoint(p):
 d=diag(p)
 layout=p.evaluate("""()=>{const c=document.querySelector('#model'),r=c.getBoundingClientRect(),s=getComputedStyle(c),target=document.elementFromPoint(4,400);return {scrollX,scrollY,viewport:[innerWidth,innerHeight],rootWidth:document.documentElement.clientWidth,rootScroll:document.documentElement.scrollWidth,bodyScroll:document.body.scrollWidth,focus:document.body.dataset.modelFocus==='true',rect:{x:r.x,y:r.y,width:r.width,height:r.height},computed:{display:s.display,visibility:s.visibility,position:s.position,width:s.width,height:s.height},pointerTarget:target?.tagName??null,pointerOnModel:!!target?.closest?.('#model')}}""")
 return {'layout':layout,'camera':d['camera'],'canvas':d['canvas'],'actual':d['actual'],'poseVisible':d['poseVisible'],'raw':session_raw(p),'writes':counts(p)['writes']}
def entry_scroll_proof(row):
 before=row['before'];after=row['after'];b=before['layout'];a=after['layout'];old=b['rect'];new=a['rect'];events=row['events']
 # Passive wheel delivery can be before or during compositor scroll. Its
 # exact observed offset must be on the measured forward scroll interval;
 # the independent before/after actual viewport gate remains strict.
 return len(events)==1 and type(events[0].get('scrollY')) in (int,float) and 0<=events[0]['scrollY']<=a['scrollY'] and {k:v for k,v in events[0].items() if k!='scrollY'}=={'trusted':True,'deltaX':0,'deltaY':row['requestedDelta'],'deltaMode':0,'x':4,'y':400,'target':b['pointerTarget'],'targetOnModel':False,'scrollX':0,'focus':False,'raw':before['raw'],'writes':before['writes']} and b['pointerTarget'] not in (None,'CANVAS') and a['pointerTarget'] not in (None,'CANVAS') and not b['pointerOnModel'] and not a['pointerOnModel'] and 4<old['x'] and 4<new['x'] and b['scrollX']==a['scrollX']==0 and b['scrollY']==0 and a['scrollY']>0 and b['viewport']==a['viewport']==[390,844] and b['rootWidth']==b['rootScroll']==a['rootWidth']==a['rootScroll'] and b['bodyScroll']<=b['rootWidth'] and a['bodyScroll']<=a['rootWidth'] and not b['focus'] and not a['focus'] and b['computed']==a['computed'] and all(old[k]==new[k] for k in ['x','width','height']) and old['y']-a['scrollY']==new['y'] and new['x']>=0 and new['y']>=0 and new['x']+new['width']<=390 and new['y']+new['height']<=844 and before['camera']==after['camera'] and before['camera']['view']=='overall' and before['camera']['orthographic'] and before['camera']['horizontalWidthM']==2.86 and before['camera']['zoom']==1 and before['canvas']==after['canvas'] and before['actual']==after['actual'] and before['poseVisible'] and after['poseVisible'] and before['raw']==after['raw'] and before['writes']==after['writes']
def narrow_entry_wheel(p,theme):
 top='narrow-top-'+theme+'.png';entry='narrow-entry-'+theme+'.png'
 # First retain truthful at-top page appearance, including any below-fold
 # portion. Then, independently, a real operator wheel scroll in normal mode.
 shot(p,top)
 row={'theme':theme,'topFile':top,'entryFile':entry,'before':entry_checkpoint(p)};result.setdefault('narrowEntryWheel',[]).append(row);save()
 gutter=row['before']['layout'];ck('actual ordinary entry pointer in horizontal page gutter before wheel '+theme,gutter['pointerTarget'] not in (None,'CANVAS') and not gutter['pointerOnModel'] and 4<gutter['rect']['x'] and gutter['scrollX']==gutter['scrollY']==0 and not gutter['focus'])
 p.evaluate('()=>{window.__qaWheelEvents=[];window.__qaTrackEntryWheel=true}')
 try:
  # Use horizontal page gutter, outside the canvas even after vertical
  # compositor movement. Previous actual x20 wheel retargeted to the
  # canvas and legitimately zoomed; never reset or suppress that control.
  row['requestedDelta']=round(gutter['rect']['y']-max(12,(844-gutter['rect']['height'])/2));assert row['requestedDelta']>0;save();p.mouse.move(4,400);p.mouse.wheel(0,row['requestedDelta'])
  p.wait_for_function('()=>{const r=document.querySelector("#model").getBoundingClientRect();return window.__qaWheelEvents.some(e=>e.trusted)&&scrollY>0&&r.y>=0&&r.bottom<=innerHeight}',timeout=15000)
  # Await the observed natural scrolling to settle; no scrollTo, resize or
  # focus intervention. Subsequent capture explicitly preserves actual scroll.
  p.evaluate('()=>new Promise((resolve,reject)=>{let prev=scrollY,stable=0,frames=0;function step(){stable=prev===scrollY?stable+1:0;prev=scrollY;if(stable>=3)return resolve();if(++frames>90)return reject(Error("Wheel scroll did not settle"));requestAnimationFrame(step)}requestAnimationFrame(step)})')
  shot(p,entry,preserve_scroll=True)
 finally:
  row['events']=p.evaluate('window.__qaWheelEvents');p.evaluate('window.__qaTrackEntryWheel=false');row['after']=entry_checkpoint(p);save()
 ck('actual trusted ordinary entry wheel preserves source metric and exact raw '+theme,entry_scroll_proof(row))

REST=[-.525,1.012,.305];LOCK=[-.525,1.206,-.015];CHUCK=[.032,1.229,-.015]
CUT=['Process chamber shell','ICP source cover','Grounded process vessel','Dielectric source tube','Viewport rim','Viewport glass','Caution plate','Transfer gate housing','Cover handle']
MOVING={'Load lid','Load lid inspection window','Load lid seal','Load lid handle','Wafer 100mm'}
MOVE_TYPES=['open','close','load','unload','chuck','return']
def settle(p):
 p.wait_for_function('()=>window.__oxfordInspection().motion===null',timeout=20000)
 p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
def close_vector(a,b,t=1e-8):return len(a)==len(b) and all(abs(x-y)<=t for x,y in zip(a,b))
def actual_source(p,prior=None):
 settle(p);d=diag(p);a=d['actual'];s=d['authority']['session']['snapshot'];assert a is not None and s is not None
 row={'actual':a,'snapshot':s,'display':d['displayProof'],'maps':d['maps']};result.setdefault('sourcePoses',[]).append(row);save()
 ck('actual exact source topology and one physical original wafer/teaching texture',a['sourceDraws']==391 and a['sourceTriangles']==17692 and len(a['sourceTransforms'])==391 and len({x['uuid'] for x in a['sourceTransforms']})==391 and a['sourceVisible'] and a['waferUUID'] and a['carrierUUID'] and a['monitorUUID'] and a['monitorBound'] and d['maps']['visible'] and d['maps']['monitor']==[648,424] and d['displayProof']['revision']==s['revision'])
 target={'rest':REST,'lock':LOCK,'chuck':CHUCK}[s['custody']];q=[math.sin(-100*math.pi/360),0,0,math.cos(-100*math.pi/360)] if s['lidOpen'] else [0,0,0,1]
 expected_gap={'rest':(a['matTop'],.0002375),'lock':(a['forkTop'],.0017375),'chuck':(a['seatTop'],.0017375)}[s['custody']]
 ck('actual same wafer metric endpoint, nominal gap, original source lid',close_vector(a['waferPosition'],target) and close_vector(a['waferDimensions'],[.1,.000525,.1]) and close_vector(a['lidQuaternion'],q) and abs(a['waferLowest']-expected_gap[0]-expected_gap[1])<1e-8 and a['posed']=={'custody':s['custody'],'lidOpen':s['lidOpen'],'progress':1})
 ck('actual named inspection cut is original opaque proxies only',a['hiddenOriginal']==(CUT if a['cut'] else []) and all(x['visible']==(a['cut'] if x['name']=='Plasma schematic' else not(a['cut'] and x['name'] in CUT)) for x in a['sourceTransforms']))
 if prior:
  static=lambda x:[{k:v for k,v in m.items() if k!='visible'} for m in x['sourceTransforms'] if m['name'] not in MOVING]
  ck('actual one body and all unaffected original transforms retained',all(a[k]==prior[k] for k in ['sourceUUID','waferUUID','carrierUUID','originalLidUUID','monitorUUID','matUUID']) and static(a)==static(prior))
 return a
def sampled_path(p,prior):
 # Read actual displayed original scene while open/rest, use exact station
 # poseAt and a translated original wafer AABB without mutating the scene.
 before=session_raw(p);n=counts(p)['writes'];row=p.evaluate("""async()=>{const f=window.__qaActualFrame,src=f.scene.getObjectByName('Original Oxford PlasmaLab System 100 ICP180 04-02'),{Box3,Vector3}=await import('/vendor/three/three.module.js'),{poseAt,REST,LOCK}=await import('/equipment-prototypes/04-02/current/rig.mjs'),wafer=src.getObjectByName('Wafer 100mm'),a={custody:'rest',lidOpen:true},b={custody:'lock',lidOpen:true};src.updateMatrixWorld(true);const pos=wafer.getWorldPosition(new Vector3()),w=new Box3().setFromObject(wafer),others=[];src.traverse(m=>{if(m.isMesh&&m.userData.original&&m!==wafer)others.push([m.name,new Box3().setFromObject(m)])});const paths=[];for(const [from,to] of [[a,b],[b,a]]){const samples=[];for(let i=0;i<=120;i++){const k=i/120,p=poseAt(from,to,k),box=w.clone().translate(new Vector3().fromArray(p.location).sub(pos));samples.push({i,k,location:p.location,intersections:others.filter(x=>x[1].intersectsBox(box)).map(x=>x[0])})}paths.push(samples)}return {source:src.uuid,wafer:wafer.uuid,position:pos.toArray(),otherCount:others.length,paths,scope:'sampled authored original source AABBs only, not continuous or physical collision clearance'}}""")
 result['actualSampledPath']=row;save()
 ck('actual source scene 121 sampled forward and reverse original AABB path without sampled overlap',row['source']==prior['sourceUUID'] and row['wafer']==prior['waferUUID'] and close_vector(row['position'],REST) and row['otherCount']==390 and len(row['paths'])==2 and all(len(x)==121 and all(not y['intersections'] and y['k']==y['i']/120 for y in x) for x in row['paths']) and row['paths'][0][0]['location']==REST and row['paths'][0][-1]['location']==LOCK and row['paths'][1][0]['location']==LOCK and row['paths'][1][-1]['location']==REST and before==session_raw(p) and n==counts(p)['writes'])
def chuck_wafer_oblique(p):
 # Default authored elevated wafer macro can be genuinely occluded by
 # retained original coils/flange. Preserve that actual normal view first.
 # Then use only trusted native pointer drag through real OrbitControls.
 settle(p);set_view(p,'wafer');p.locator('#model').evaluate("e=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
 p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
 d=diag(p);before=session_raw(p);n=counts(p)['writes'];initial={'camera':d['camera'],'actual':d['actual'],'targets':d['targets']}
 shot(p,'source-chuck-default-occluded.png',preserve_scroll=True);ck('actual default elevated chuck macro truthfully occluded by retained source',initial['camera']['view']=='wafer' and initial['camera']['horizontalWidthM']==.26 and initial['camera']['zoom']==1 and initial['actual']['cut'] and close_vector(initial['actual']['waferPosition'],CHUCK) and 'Wafer 100mm' not in initial['targets'])
 b=p.locator('#model').bounding_box();cam=d['camera'];dx=cam['position'][0]-cam['target'][0];dy=cam['position'][1]-cam['target'][1];dz=cam['position'][2]-cam['target'][2];elevation=math.atan2(dy,math.hypot(dx,dz));requested=-round(b['height']*(elevation-.045)/(2*math.pi));assert requested<0
 x=b['x']+b['width']/2;y=b['y']+b['height']*.60;off=p.evaluate('window.__qaOperatorEvents.length')
 p.mouse.move(x,y);p.mouse.down();p.mouse.move(x,y+requested,steps=6);p.mouse.up();p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
 after=diag(p);events=p.evaluate('n=>window.__qaOperatorEvents.slice(n)',off);row={'default':initial,'after':{'camera':after['camera'],'actual':after['actual'],'targets':after['targets']},'rawBefore':before,'rawAfter':session_raw(p),'writes':[n,counts(p)['writes']],'events':events,'requestedDragY':requested};result['chuckWaferOblique']=row;save()
 ck('actual trusted operator orbit reveals original wafer at schematic chuck without canonical or geometry changes',any(e['type']=='pointerdown' and e['trusted'] and e['id']=='model' for e in events) and any(e['type']=='pointerup' and e['trusted'] and e['id']=='model' for e in events) and after['camera']['view']=='wafer' and after['camera']['horizontalWidthM']==.26 and after['camera']['zoom']==1 and close_vector(after['camera']['target'],initial['camera']['target']) and after['camera']['position']!=initial['camera']['position'] and after['actual']==initial['actual'] and before==session_raw(p) and n==counts(p)['writes'] and after['targets'].get('Wafer 100mm',{}).get('firstHit',{}).get('name')=='Wafer 100mm' and after['targets']['Wafer 100mm']['firstHit']['original'])
 shot(p,'source-chuck-wafer-oblique.png',preserve_scroll=True);metric_proof(p,result['screens'][-1],False)
def motion_start(p):p.evaluate('()=>{window.__qaMotionWitnesses=[];window.__qaMotionActive=true}')
def motion_finish(p,name,old,new,prior,expected,moving=True):
 settle(p);p.evaluate('window.__qaMotionActive=false');w=p.evaluate('window.__qaMotionWitnesses');raw=session_raw(p);d=diag(p);a=d['actual'];r={'name':name,'frames':w,'before':old,'after':new,'beforeActual':prior,'afterActual':a,'raw':raw};result.setdefault('motionEvidence',[]).append(r);save()
 if not moving:return
 field='lidQuaternion' if expected['type'] in ['open','close'] else 'waferPosition';x=prior[field];y=a[field]
 ck('actual original real motion draw same specimen, no fake frame '+name,len(w)>=3 and all(v['sourceVisible'] and v['waferUUID']==prior['waferUUID'] and v['raw']==raw for v in w) and close_vector(w[0][field],x) and close_vector(w[-1][field],y) and any(not close_vector(v[field],x,1e-5) and not close_vector(v[field],y,1e-5) for v in w[1:-1]) and all(v['writes']==counts(p)['writes'] for v in w))
def strict_action(p,selector,event,name):
 settle(p);before=session_raw(p);n=counts(p)['writes'];old=snapshot(p);prior=diag(p)['actual'];offset=p.evaluate('window.__qaOperatorEvents.length');motion_start(p);click(p,selector);settle(p);after=session_raw(p);new=snapshot(p);events=p.evaluate('n=>window.__qaOperatorEvents.slice(n)',offset)
 row={'name':name,'selector':selector,'before':before,'after':after,'beforeSnapshot':old,'afterSnapshot':new,'writes':[n,counts(p)['writes']],'events':events};result.setdefault('operatorEvidence',[]).append(row);save()
 ck('actual trusted accessible exact dry action '+name,after!=before and new['revision']==old['revision']+1 and counts(p)['writes']==n+1 and json.loads(after)['events']==(json.loads(before)['events'] if before is not None else [])+[event] and any(e['trusted'] and e['type']=='click' and e['id']==selector[1:] for e in events));motion_finish(p,name,old,new,prior,event,event['type'] in MOVE_TYPES);retain(p,name);return new
def native_select(p,selector,id,event,name):
 settle(p);before=session_raw(p);n=counts(p)['writes'];old=snapshot(p);off=p.evaluate('window.__qaOperatorEvents.length');select=p.locator(selector);old_index=select.evaluate('e=>e.selectedIndex');choices=select.locator('option').evaluate_all('es=>es.map(e=>e.value)');index=choices.index(id);assert old_index>=0 and index!=old_index
 select.focus();step='ArrowDown' if index>old_index else 'ArrowUp'
 # One actual trusted keyboard change per discrete adjacent selection, not
 # synthetic select_option. Capture full typed events for every intermediate.
 for _ in range(abs(index-old_index)):select.press(step)
 after=session_raw(p);new=snapshot(p);events=p.evaluate('n=>window.__qaOperatorEvents.slice(n)',off);want=choices[old_index+1:index+1] if index>old_index else list(reversed(choices[index:old_index]));wantEvents=[{'type':event,'id':k} for k in want]
 row={'name':name,'before':before,'after':after,'writes':[n,counts(p)['writes']],'events':events,'actualValue':select.input_value(),'snapshot':new,'expected':wantEvents};result.setdefault('operatorEvidence',[]).append(row);save()
 ck('actual native keyboard exact typed teaching selection '+name,row['actualValue']==id and new['caseId' if event=='case' else 'calibration']==id and new['sampleRevision']==0 and new['resultFlag'] is None and new['revision']==old['revision']+len(want) and counts(p)['writes']==n+len(want) and json.loads(after)['events']==(json.loads(before)['events'] if before else [])+wantEvents and [e['value'] for e in events if e['trusted'] and e['id']==selector[1:] and e['type']=='change']==want);retain(p,name);return new
def reveal_raised_lid(p,name):
 # The exact default lock macro genuinely clips and occludes the raised
 # original source handle. Preserve actual visible geometry and all twelve
 # original source candidate ray outcomes, then use a trusted canvas-owned
 # horizontal orbit only. No source hiding, direct camera setters or snap
 # between the native orbit and subsequent actual original handle click.
 settle(p);set_view(p,'lock');p.locator('#model').evaluate("e=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
 p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
 d=diag(p);before=session_raw(p);n=counts(p)['writes'];old=d['authority']['session']['snapshot'];initial={'camera':d['camera'],'actual':d['actual'],'targets':d['targets'],'snapshot':old}
 default=p.evaluate("""async()=>{const f=window.__qaActualFrame,src=f.scene.getObjectByName('Original Oxford PlasmaLab System 100 ICP180 04-02'),handle=src.getObjectByName('Load lid handle'),{Box3,Vector3,Raycaster,Vector2}=await import('/vendor/three/three.module.js');const box=new Box3().setFromObject(handle),center=box.getCenter(new Vector3()),size=box.getSize(new Vector3()),points=[];for(const [x,y,z] of [[0,.5,0],[0,0,.5],[0,0,0],[.25,0,.5],[-.25,0,.5],[0,.3,.5],[0,-.3,.5],[.3,.5,0],[-.3,.5,0],[.5,0,0],[-.5,0,0],[0,0,-.5]]){const v=center.clone().add(new Vector3(x*size.x,y*size.y,z*size.z)).project(f.camera),ray=new Raycaster();ray.setFromCamera(new Vector2(v.x,v.y),f.camera);const q=ray.intersectObject(src,true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true});points.push({ndc:v.toArray(),inFrustum:Math.abs(v.x)<=1&&Math.abs(v.y)<=1&&v.z>=-1&&v.z<=1,firstHit:q?.object?.name??null,original:!!q?.object?.userData?.original})}return {sourceUUID:src.uuid,handleUUID:handle.uuid,handleCenter:handle.getWorldPosition(new Vector3()).toArray(),lidUUID:handle.parent.uuid,points}}""")
 file='raised-lid-'+name+'-default-occluded.png';shot(p,file,preserve_scroll=True);row={'name':name,'defaultFile':file,'default':initial,'defaultRayProjection':default,'rawBefore':before,'writesBefore':n,'scope':'Genuine user orbit inspection, not matched default view, source alteration or physical clearance.'};result.setdefault('raisedLidAccess',[]).append(row);save()
 ck('actual default raised original handle genuinely clipped and occluded '+name,old['lidOpen'] and old['custody']==('lock' if name=='loaded-lock' else 'rest') and initial['camera']['view']=='lock' and initial['camera']['horizontalWidthM']==.85 and initial['camera']['zoom']==1 and not initial['actual']['cut'] and 'Load lid handle' not in initial['targets'] and default['sourceUUID']==initial['actual']['sourceUUID'] and default['lidUUID']==initial['actual']['originalLidUUID'] and len(default['points'])==12 and all(not v['inFrustum'] and v['ndc'][1]>1 and v['firstHit']=='Load lid' and v['original'] for v in default['points']) and before==session_raw(p) and n==counts(p)['writes'])
 b=p.locator('#model').bounding_box();H=d['canvas']['clientHeight'];drag=round(2.4*H/(2*math.pi));assert drag>0;X=b['x']+b['width']*.25;Y=b['y']+b['height']*.50
 owned=p.evaluate('a=>a.every(p=>document.elementFromPoint(p[0],p[1])===document.querySelector("#model"))',[[X,Y],[X+drag,Y]])
 row['requestedDrag']={'from':[X,Y],'to':[X+drag,Y],'dx':drag,'clientHeight':H,'bothCanvasOwned':owned};save()
 ck('actual native pointer orbit starts and ends on visible existing canvas '+name,owned and X+drag<b['x']+b['width'] and X>=b['x'] and Y>=b['y'] and Y<b['y']+b['height'])
 off=p.evaluate('window.__qaOperatorEvents.length');p.mouse.move(X,Y);p.mouse.down();p.mouse.move(X+drag,Y,steps=8);p.mouse.up();p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
 after=diag(p);events=p.evaluate('n=>window.__qaOperatorEvents.slice(n)',off);downs=[e for e in events if e['type']=='pointerdown' and e['id']=='model' and e['trusted']];ups=[e for e in events if e['type']=='pointerup' and e['id']=='model' and e['trusted']]
 def angles(c):
  x,y,z=[a-b for a,b in zip(c['position'],c['target'])];rad=math.sqrt(x*x+y*y+z*z);return {'radius':rad,'elevation':math.asin(y/rad),'yaw':math.atan2(x,z)}
 a=angles(initial['camera']);z=angles(after['camera']);observed=math.atan2(math.sin(z['yaw']-a['yaw']),math.cos(z['yaw']-a['yaw']));actualdx=ups[0]['x']-downs[0]['x'] if len(downs)==len(ups)==1 else None;expected=-2*math.pi*actualdx/H if actualdx is not None else None;residual=None if expected is None else math.atan2(math.sin(observed-expected),math.cos(observed-expected))
 tar=after['targets'].get('Load lid handle');element=bool(tar and p.evaluate('a=>document.elementFromPoint(a[0],a[1])===document.querySelector("#model")',[tar['x'],tar['y']]))
 row.update(after={'camera':after['camera'],'actual':after['actual'],'snapshot':after['authority']['session']['snapshot'],'targets':after['targets']},events=events,angles={'before':a,'after':z,'actualDx':actualdx,'expectedYawChange':expected,'observedYawChange':observed,'yawResidual':residual},actualHandleTarget=tar,targetCanvasOwned=element,rawAfter=session_raw(p),writesAfter=counts(p)['writes']);save()
 ck('actual trusted native horizontal orbit exact yaw only, same original source and raw '+name,len(downs)==len(ups)==1 and actualdx==drag and ups[0]['y']==downs[0]['y'] and downs[0]['raw']==ups[0]['raw']==before and downs[0]['writes']==ups[0]['writes']==n and residual is not None and abs(residual)<1e-8 and abs(a['radius']-z['radius'])<1e-8 and abs(a['elevation']-z['elevation'])<1e-8 and close_vector(after['camera']['target'],initial['camera']['target']) and after['camera']['view']=='lock' and after['camera']['horizontalWidthM']==.85 and after['camera']['zoom']==1 and initial['actual']==after['actual'] and old==after['authority']['session']['snapshot'] and before==session_raw(p) and n==counts(p)['writes'])
 ck('actual rear user inspection now exposes genuine nearest original raised handle '+name,tar is not None and element and tar['firstHit']['sourceName']==tar['firstHit']['name']=='Load lid handle' and tar['firstHit']['original'] and not tar['firstHit']['authoredTexture'])
 rear='raised-lid-'+name+'-rear-orbit.png';shot(p,rear,preserve_scroll=True);metric_proof(p,result['screens'][-1],False);row['rearFile']=rear;save()
 return after['camera']
def actual_display_interior(p,name):
 # Click a visible interior of the existing authored teaching plane, not the
 # mathematical edge anchor used for labels. The fourth actual run's edge
 # hit was rejected by the real original monitor as it should be. Record
 # each actual source ray at the current projected center and its 1 CSS px
 # neighborhood, in the actual renderer's existing camera and DOM. No draw,
 # fake hit target, source/matrix changes, or direct operation.
 row=p.evaluate("""async()=>{const f=window.__qaActualFrame,src=f.scene.getObjectByName('Original Oxford PlasmaLab System 100 ICP180 04-02'),o=src.getObjectByName('Authored teaching display'),canvas=document.querySelector('#model'),r=canvas.getBoundingClientRect(),{Vector2,Vector3,Raycaster}=await import('/vendor/three/three.module.js');const center=o.getWorldPosition(new Vector3()),v=center.clone().project(f.camera),x=r.left+(v.x+1)*r.width/2,y=r.top+(1-v.y)*r.height/2;const probe=(dx,dy)=>{const a=Math.fround(x+dx),b=Math.fround(y+dy),ray=new Raycaster();ray.setFromCamera(new Vector2(2*(a-r.left)/r.width-1,1-2*(b-r.top)/r.height),f.camera);const q=ray.intersectObject(src,true).find(h=>{for(let n=h.object;n;n=n.parent)if(!n.visible)return false;return true});return {offset:[dx,dy],requested:[x+dx,y+dy],nativeF32:[a,b],domOwned:document.elementFromPoint(a,b)===canvas,insideViewport:a>=0&&a<innerWidth&&b>=0&&b<innerHeight,hit:q?{name:q.object.name,uuid:q.object.uuid,original:!!q.object.userData.original,authoredTexture:!!q.object.userData.authoredLiveTexture,authoredRest:!!q.object.userData.authoredRest,point:q.point.toArray(),distance:q.distance,uv:q.uv?.toArray()??null}:null}};const points=[[0,0],[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]].map(a=>probe(...a));return {sourceUUID:src.uuid,sourceVisible:src.visible,screenUUID:o.uuid,screenVisible:o.visible,screenBound:o.material.map.image===window.__qaMonitorCanvas,sourceCenter:center.toArray(),cameraPosition:f.camera.position.toArray(),orthographic:f.camera.isOrthographicCamera,horizontalWidth:(f.camera.right-f.camera.left)/f.camera.zoom,zoom:f.camera.zoom,sequence:f.sequence,ndc:v.toArray(),domRect:[r.left,r.top,r.width,r.height],client:[canvas.clientWidth,canvas.clientHeight],viewport:[innerWidth,innerHeight],center:[x,y],points}}""")
 row['name']=name;return row
def source_ray(p,kind,view,name,event,accepted=True,expected_camera=None):
 settle(p)
 if view is not None:set_view(p,view)
 p.locator('#model').evaluate("e=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})");p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
 d=diag(p);before=session_raw(p);n=counts(p)['writes'];old=snapshot(p);prior=d['actual'];offset=p.evaluate('window.__qaOperatorEvents.length');target=d['targets'].get(kind)
 original_anchor=target;display_probe=None
 if kind=='Authored teaching display':
  display_probe=actual_display_interior(p,name);q=display_probe['points'][0];hit=q['hit']
  display_probe.update(originalLabelAnchor=original_anchor,rawBefore=before,rawAfter=session_raw(p),writes=[n,counts(p)['writes']],cameraBefore=d['camera'],cameraAfter=diag(p)['camera'],sourceUnchanged=diag(p)['actual']==prior);result.setdefault('displayInteriorRays',[]).append(display_probe);save()
  expected_offsets=[[0,0],[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]]
  ck('actual nine current nearest source display interior rays without perturbing source or authority '+name,original_anchor is not None and original_anchor['firstHit']['authoredTexture'] and display_probe['sourceUUID']==prior['sourceUUID'] and display_probe['screenUUID']==prior['monitorUUID'] and display_probe['sourceVisible'] and display_probe['screenVisible'] and display_probe['screenBound'] and display_probe['orthographic'] and display_probe['horizontalWidth']==.42 and display_probe['zoom']==1 and display_probe['cameraPosition']==d['camera']['position'] and display_probe['cameraBefore']==display_probe['cameraAfter'] and display_probe['sourceUnchanged'] and display_probe['rawBefore']==display_probe['rawAfter'] and display_probe['writes']==[n,n] and all(abs(z)<=1 for z in display_probe['ndc']) and [v['offset'] for v in display_probe['points']]==expected_offsets and all(v['domOwned'] and v['insideViewport'] and v['hit'] and v['hit']['uuid']==prior['monitorUUID'] and v['hit']['name']==kind and not v['hit']['original'] and v['hit']['authoredTexture'] and not v['hit']['authoredRest'] and len(v['hit']['uv'])==2 and all(0<u<1 for u in v['hit']['uv']) for v in display_probe['points']))
  target={'x':q['nativeF32'][0],'y':q['nativeF32'][1],'localX':q['nativeF32'][0]-display_probe['domRect'][0],'localY':q['nativeF32'][1]-display_probe['domRect'][1],'firstHit':dict(hit,sourceName=kind)}
 element=bool(target and p.evaluate('a=>document.elementFromPoint(a[0],a[1])===document.querySelector("#model")',[target['x'],target['y']]))
 result.setdefault('rayPreconditions',[]).append({'name':name,'kind':kind,'camera':d['camera'],'expectedPreservedCamera':expected_camera,'target':target,'allTargets':d['targets'],'targetCanvasOwned':element,'raw':before,'writes':n});save()
 if expected_camera is not None:ck('actual user orbit camera preserved exactly until source click '+name,view is None and d['camera']==expected_camera)
 ck('actual visible nearest source anchor '+name,target is not None and element)
 motion_start(p);p.mouse.click(target['x'],target['y']);settle(p);after=session_raw(p);d=diag(p);hit=d['lastRay'];events=p.evaluate('n=>window.__qaOperatorEvents.slice(n)',offset)
 row={'name':name,'kind':kind,'target':target,'lastRay':hit,'before':before,'after':after,'writes':[n,counts(p)['writes']],'events':events};result['rayHits'].append(row);save()
 ck('actual trusted nearest source ray '+name,hit and hit['hit']['sourceName']==kind and hit['action']==event and hit['accepted']==accepted and any(e['trusted'] and e['type']=='pointerup' and e['id']=='model' for e in events) and (after!=before)==accepted and counts(p)['writes']==n+int(accepted))
 if kind=='Authored teaching display':
  ups=[e for e in events if e['type']=='pointerup' and e['id']=='model' and e['trusted']];v=display_probe['points'][0];expected_hit={k:z for k,z in v['hit'].items() if k!='uuid'};expected_hit['sourceName']=kind
  display_probe.update(actualReturnedHit=hit['hit'],actualTrustedPointerUps=ups,actualAction=hit['action'],actualAccepted=hit['accepted'],actualRawAfterClick=after,actualWritesAfterClick=counts(p)['writes'],cameraAfterClick=d['camera'],sourceAfterClickUnchanged=d['actual']==prior);save()
  ck('actual authored teaching screen first-surface UV '+name,hit['hit']['authoredTexture'] and not hit['hit']['original'] and all(0<u<1 for u in hit['hit']['uv']) and target['firstHit']['name']==kind and len(ups)==1 and [ups[0]['x'],ups[0]['y']]==v['nativeF32'] and ups[0]['raw']==before and ups[0]['writes']==n and hit['hit']==expected_hit and display_probe['cameraAfterClick']==display_probe['cameraBefore'] and display_probe['sourceAfterClickUnchanged'])
 else:ck('actual original source physical first surface '+name,hit['hit']['original'] and not hit['hit']['authoredTexture'] and hit['hit']['name']==kind)
 new=d['authority']['session']['snapshot']
 if accepted:
  ck('actual exact source-ray canonical event '+name,json.loads(after)['events']==(json.loads(before)['events'] if before else [])+[event] and new['revision']==old['revision']+1);retain(p,name)
 motion_finish(p,name,old,new,prior,event,accepted and event['type'] in MOVE_TYPES)
 return new
def evaluation(p,name,expected):
 d=diag(p);s=d['authority']['session']['snapshot'];r=d['diagnostic']['result'];o=r['output'] if r else None;cells=p.locator('#result-table tr').evaluate_all('rs=>rs.map(r=>[...r.cells].map(c=>c.textContent))')
 row={'name':name,'snapshot':s,'diagnostic':d['diagnostic'],'display':d['displayProof'],'rows':cells,'raw':session_raw(p)};result.setdefault('evaluationChecks',[]).append(row);save()
 if expected is None:
  ck('actual original outside-domain refusal no profile or sample revision '+name,r is None and s['sampleRevision']==0 and s['resultFlag'] is None and not d['diagnostic']['canPredict'] and d['diagnostic']['selectedDiagnosticFlag']=='out-of-domain' and not cells and p.locator('#run').is_disabled() and p.locator('#report-json').is_disabled());return
 depth,mask,angle,flag=expected
 ck('actual original analytical model independently expected depth, mask, angle, partial '+name,r and o and o['sampleId']=='SOI-04-02-001' and o['revision']==1 and o['parentRevision']==0 and s['sampleRevision']==1 and r['flag']==s['resultFlag']==flag and o['partial']==(flag!='in-domain') and abs(o['totalDepthNm']-depth)<1e-8 and abs(o['remainingMaskNm']-mask)<1e-8 and abs(o['angleDeg']-angle)<1e-8 and d['diagnostic']['measured'] is False and d['diagnostic']['holdoutVerified'] is False and d['diagnostic']['physical'] is False and d['diagnostic']['qualified'] is False)
 ck('actual result rows/native chart and same input source '+name,len(cells)==10 and cells[0][0]=='Elapsed' and float(cells[3][1])==o['totalDepthNm'] and float(cells[4][1])==o['remainingMaskNm'] and float(cells[5][1])==o['angleDeg'] and d['displayProof']['section']['profile']==o['profile'] and d['displayProof']['section']['remainingMaskNm']==o['remainingMaskNm'] and d['displayProof']['monitor']['sampleRevision']==1 and p.locator('#run').is_disabled() and not p.locator('#report-json').is_disabled())
def diagnostic_report(p,name):
 raw,sfile=retain(p,'report-'+name);b=download(p,'#report-json','report-'+name+'.json');doc=json.loads(b);d=diag(p)['diagnostic']
 ck('actual exact original runtime diagnostic and separate canonical session '+name,doc['schema']=='bts.04-02.runtime-diagnostic.v1' and doc['session']==raw and doc['diagnostic']==d and not doc['measured'] and not doc['qualified'] and doc['portableCanonical'].startswith('Typed exact session only') and doc['source']['solver']['sha256']==SOURCES['solver'][2])
 browser_index['reports'].append({'name':name,'file':'report-'+name+'.json','sessionFile':sfile,'sha256':sha(b)});save();return b,raw
def metric_proof(p,row,full=True):
 a=p.evaluate("""()=>{const f=window.__qaActualFrame,r=f.scene.getObjectByName('Original Oxford PlasmaLab System 100 ICP180 04-02');r.updateMatrixWorld(true);let lo=[Infinity,Infinity],hi=[-Infinity,-Infinity],count=0;for(const o of r.children){o.traverse(m=>{if(!m.isMesh||!m.userData.original)return;const a=m.geometry.attributes.position,v=m.position.clone();for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld).project(f.camera);lo=[Math.min(lo[0],v.x),Math.min(lo[1],v.y)];hi=[Math.max(hi[0],v.x),Math.max(hi[1],v.y)];count++}})}return {count,lo,hi,source:r.uuid,frame:f.sequence}}""")
 result.setdefault('metricProofs',[]).append({'file':row['file'],'actual':a});save();b=row['layout']['canvas'];c=row['camera'];w=row['layout']['rootWidth'];expected={'overall':2.86,'front':2.86,'rear':2.86,'left':2.86,'right':2.86,'lock':.85,'source':.83,'console':.42,'controls':.62,'wafer':.26}[c['view']]
 ck('actual fixed metric camera and no horizontal page overflow '+row['file'],c['orthographic'] and c['zoom']==1 and c['horizontalWidthM']==expected and row['layout']['rootScroll']==w and row['layout']['bodyScroll']<=w and row['layout']['scrollX']==0 and row['poseVisible'] and b['width']>0 and b['height']>0)
 if c['view']=='overall':
  expected_camera={'position':[2.7,1.4,3.1],'target':[0,.77,0],'horizontalWidthM':2.86,'zoom':1};camera_gate={'expected':expected_camera,'actual':c,'vertexCount':a['count'],'actualNDC':{'lo':a['lo'],'hi':a['hi']},'canvas':b,'sameSourceWidth':c['horizontalWidthM']==2.86,'oldActualCropRun':52643879966};result.setdefault('correctedOverallCameraProofs',[]).append(camera_gate);save()
  ck('actual corrected fixed overall camera same metric scale '+row['file'],close_vector(c['position'],expected_camera['position']) and close_vector(c['target'],expected_camera['target']) and c['horizontalWidthM']==2.86 and c['zoom']==1 and a['count']==53076)
  if b['width']==1559 and b['height']==1008:ck('actual prior failed canvas size corrected exact original vertex framing '+row['file'],close_vector(a['lo'],[-.6013175586235726,-.9420621684548309]) and close_vector(a['hi'],[.6013175586235727,.9317396898574671]) and (1+a['lo'][1])*b['height']/2>29 and (1-a['hi'][1])*b['height']/2>34)
 if full:ck('actual source complete metric vertex framing '+row['file'],a['count']==53076 and all(-1<x<1 for x in a['lo']+a['hi']) and b['x']>=0 and b['x']+b['width']<=row['width'] and b['y']>=0 and b['y']+b['height']<=row['height'])
 label_proof(row)
def map_capture_checkpoint(p,map_id):
 d=diag(p);a=p.evaluate("""id=>{const e=document.getElementById(id),r=e.getBoundingClientRect(),s=getComputedStyle(e);return {rect:{x:r.x,y:r.y,width:r.width,height:r.height},viewport:[innerWidth,innerHeight],rootWidth:document.documentElement.clientWidth,rootScroll:document.documentElement.scrollWidth,bodyScroll:document.body.scrollWidth,scrollX,scrollY,focus:document.body.dataset.modelFocus==='true',computed:{width:s.width,height:s.height,display:s.display,visibility:s.visibility,position:s.position}}}""",map_id)
 return {'layout':a,'camera':d['camera'],'source':d['actual'],'poseVisible':d['poseVisible'],'raw':session_raw(p),'writes':counts(p)['writes']}
def map_full(q):
 a=q['layout'];r=a['rect'];return r['width']>0 and r['height']>0 and 0<=r['x'] and 0<=r['y'] and r['x']+r['width']<=a['viewport'][0] and r['y']+r['height']<=a['viewport'][1]
def map_capture_preserved(before,after):
 a,b=before['layout'],after['layout'];return before['camera']==after['camera'] and before['source']==after['source'] and before['raw']==after['raw'] and before['writes']==after['writes'] and before['poseVisible'] and after['poseVisible'] and all(a[k]==b[k] for k in ['viewport','rootWidth','rootScroll','bodyScroll','scrollX','focus','computed']) and not a['focus'] and all(a['rect'][k]==b['rect'][k] for k in ['x','width','height']) and b['rootWidth']==b['rootScroll'] and b['bodyScroll']<=b['rootWidth']
def prepare_map_capture(p,name,map_id):
 # Ordinary screenshot preparation, not a claimed trusted operator action.
 # Preserve the actual first partially visible view when scrollIntoViewIfNeeded
 # leaves even a fractional edge outside the viewport. Do not fit, resize,
 # change camera, suppress source controls, crop or relax the strict gate.
 p.locator('#'+map_id).scroll_into_view_if_needed();p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
 before=map_capture_checkpoint(p,map_id);row={'name':name,'map':map_id,'scope':'ordinary page scroll for screenshot preparation; not trusted operator input','before':before,'centered':False};result.setdefault('displayPreparations',[]).append(row);save()
 if not map_full(before):
  partial='prep-partial-'+name+'-'+map_id+'.png';p.screenshot(path=str(args.out/partial),timeout=20000,animations='disabled')
  with Image.open(args.out/partial) as im:
   row['partial']={'file':partial,'size':list(im.size),'format':im.format,'sha256':sha((args.out/partial).read_bytes())};im.verify()
  row['afterPartial']=map_capture_checkpoint(p,map_id);save()
  ck('actual first partial ordinary display preparation retained '+name+' '+map_id,row['partial']['format']=='PNG' and row['partial']['size']==before['layout']['viewport'] and not map_full(row['afterPartial']) and map_capture_preserved(before,row['afterPartial']) and before['layout']['rect']==row['afterPartial']['layout']['rect'] and before['layout']['scrollY']==row['afterPartial']['layout']['scrollY'])
  row['centered']=True;p.locator('#'+map_id).evaluate("e=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
  p.evaluate("""id=>new Promise((resolve,reject)=>{let key='',stable=0,frames=0;function step(){const r=document.getElementById(id).getBoundingClientRect(),n=JSON.stringify([scrollX,scrollY,r.x,r.y,r.width,r.height]);stable=n===key?stable+1:0;key=n;if(stable>=3)return resolve();if(++frames>90)return reject(Error('Ordinary screenshot scroll did not settle'));requestAnimationFrame(step)}requestAnimationFrame(step)})""",map_id)
 row['after']=map_capture_checkpoint(p,map_id);save()
 ck('actual prepared ordinary display stays exact and whole strict viewport '+name+' '+map_id,map_full(row['after']) and map_capture_preserved(before,row['after']) and (not row['centered'] or row['after']['layout']['scrollY']!=before['layout']['scrollY']))
 return row
def rgb_values(value):
 if type(value) is not tuple or len(value)!=3 or any(type(x) is not int or not 0<=x<=255 for x in value):raise ValueError('Expected exactly three native RGB integers')
 return list(value)
def color_rgb(v):return [int(v[i:i+2],16) for i in (1,3,5)]
def glyph_evidence(frame,native_file,css_scale=1):
 w,h=frame['logical'];sx=frame['matrix'][0];sy=frame['matrix'][3];boxes=[];ink_rows=[]
 with Image.open(native_file) as image:
  im=image.convert('RGB')
  for t in frame['texts']:
   m=t['metrics'];b={'text':t['text'],'left':t['x']-m['left'],'right':t['x']+m['right'],'top':t['y']-m['ascent'],'bottom':t['y']+m['descent'],'cssGlyphHeight':(m['ascent']+m['descent'])*css_scale,'cssFontSize':float(t['font'].split('px')[0].split()[-1])*css_scale};boxes.append(b)
   coords=[max(0,math.floor(b['left']*sx)),max(0,math.floor(b['top']*sy)),min(im.width,math.ceil(b['right']*sx)),min(im.height,math.ceil(b['bottom']*sy))]
   color=color_rgb(t['ink']);crop=im.crop(tuple(coords));ink=sum(max(abs(x-y) for x,y in zip(pixel,color))<=35 for pixel in crop.getdata());ink_rows.append({'text':t['text'],'bounds':coords,'inkRGB':color,'nearInkPixels':ink})
 return boxes,ink_rows
def display_proof(p,name):
 map_id='section-map';prep=prepare_map_capture(p,name,map_id);shot(p,'display-'+name+'-section.png',capture_labels=False,preserve_scroll=True)
 captured=map_capture_checkpoint(p,map_id);prep['captured']=captured;save()
 ck('actual composed cross-section capture preserves settled whole exact viewport '+name,map_full(captured) and map_capture_preserved(prep['after'],captured) and prep['after']['layout']['rect']==captured['layout']['rect'] and prep['after']['layout']['scrollY']==captured['layout']['scrollY'])
 f=p.evaluate("""id=>{const e=document.getElementById(id),r=e.getBoundingClientRect(),f=window.__qaMonitorFrames[id];return {rect:{x:r.x,y:r.y,width:r.width,height:r.height},viewport:[innerWidth,innerHeight],rootWidth:document.documentElement.clientWidth,rootScroll:document.documentElement.scrollWidth,bodyScroll:document.body.scrollWidth,frame:f,raw:window.__qaPeek('bts.instrument.04-02.etch-schematic.v1'),writes:window.__qaWrites,png:e.toDataURL('image/png').split(',')[1]}}""",map_id)
 native=base64.b64decode(f.pop('png'));file='native-'+name+'-section.png';(args.out/file).write_bytes(native)
 with Image.open(args.out/file) as image:png={'size':list(image.size),'format':image.format,'sha256':sha(native)};image.verify()
 d=diag(p);s=d['authority']['session']['snapshot'];r=f['rect'];frame=f['frame'];w,h=frame['logical'];sx=r['width']/w;sy=r['height']/h;boxes,ink_rows=glyph_evidence(frame,args.out/file,sy)
 data=d['displayProof']['section'];o=d['diagnostic']['result']['output'];i=d['diagnostic']['input'];axes=data['axes'];scale=axes['pxPerNm'][0];x0,z0=axes['origin'];half=axes['x'][1];X=lambda n:x0+n*scale;Z=lambda n:z0+n*scale
 pal={'bg':'#25231f','si':'#617c80','oxide':'#977f50','mask':'#b18e5e','outline':'#b6d3d0'} if d['theme']=='dark' else {'bg':'#e9dcc4','si':'#9daba9','oxide':'#d6bd88','mask':'#866342','outline':'#315b61'}
 marks=[('trench',0,o['totalDepthNm']/2,pal['bg']),('silicon',half*.85,i['siNm']*.55,pal['si']),('oxide',half*.85,i['siNm']+i['oxideNm']/2,pal['oxide'])]
 if o['remainingMaskNm']>0:marks.append(('mask',half*.85,-o['remainingMaskNm']/2,pal['mask']))
 pixels=[]
 with Image.open(args.out/file) as im:
  im=im.convert('RGB')
  for label,x,z,color in marks:
   xy=[round(X(x)*2),round(Z(z)*2)];rgb=rgb_values(im.getpixel(tuple(xy)));pixels.append({'material':label,'nm':[x,z],'pixel':xy,'actualRGB':rgb,'expectedRGB':color_rgb(color)})
 row={'name':name,'map':map_id,'file':file,'native':png,'actual':f,'glyphBoxes':boxes,'nativeGlyphInk':ink_rows,'pixelSamples':pixels,'diagnostic':d['diagnostic'],'display':data};result['displayProofs'].append(row);save()
 ck('actual native cross-section bytes and whole ordinary viewport '+name,png['format']=='PNG' and png['size']==frame['backing']==[w*2,h*2] and frame['matrix']==[2,0,0,2,0,0] and f['rootWidth']==f['rootScroll'] and f['bodyScroll']<=f['rootWidth'] and r['x']>=0 and r['y']>=0 and r['x']+r['width']<=f['viewport'][0] and r['y']+r['height']<=f['viewport'][1] and len(boxes)==10 and sx>0 and sy>0 and data['width']==w and data['height']==h)
 ck('actual native glyph boxes disjoint and readable CSS sizes '+name,all(0<=b['left']<b['right']<=w and 0<=b['top']<b['bottom']<=h and b['cssFontSize']>=13 and b['cssGlyphHeight']>=9 for b in boxes) and all(not rectangles_overlap(a,b) for j,a in enumerate(boxes) for b in boxes[:j]) and all(x['nearInkPixels']>=3 for x in ink_rows))
 # Reconstruct original model output coordinates exactly from its native
 # x/z axes (same scalar per nm). Compare actual existing Canvas2D strokes,
 # not a redrawn or injected diagram.
 points=o['profile'];paths=[x for x in frame['strokes'] if x['width']==2 and x['color']==pal['outline']]
 want=[{'type':'move','x':X(a[0]),'y':Z(a[1])} for a in points]
 ck('actual equal x/z nm scientific axes and original profile native paths '+name,axes['pxPerNm']==[scale,scale] and scale>0 and axes['x'][0]==-axes['x'][1] and axes['z'][0]<0 and data['profile']==points and data['remainingMaskNm']==o['remainingMaskNm'] and data['flag']==d['diagnostic']['result']['flag'] and len(paths)==len(points)-1 and all(a['path']==[want[j],dict(want[j+1],type='line')] for j,a in enumerate(paths)) and any(t['text']=='z (nm)' for t in frame['texts']) and any(t['text']=='x (nm) · equal scale' for t in frame['texts']) and any(t['text'].startswith('−') for t in frame['texts']))
 ck('actual original profile/material native pixels '+name,all(x['actualRGB']==x['expectedRGB'] for x in pixels) and len(pixels)==(4 if o['remainingMaskNm']>0 else 3));return row
# The actual texture uses sRGB storage, LinearFilter, no mipmaps and an
# untone-mapped source plane, rendered to sRGB. Decode before bilinear
# interpolation, then encode; sample the physical projected texel location
# at each observed viewport pixel center, with no fitted shift or nearest
# search. Modest one-pixel compositor/raster phase can affect edge colors,
# so require entire registered glyph masks AND tonal contrast correlation
# AND a substantial fraction of the original RGB<=35 color matches.
def screen_rgb_distance(a,b):return max(abs(x-y) for x,y in zip(a,b))
SCREEN_SRGB_LINEAR=tuple((x/255)/12.92 if x/255<=.04045 else ((x/255+.055)/1.055)**2.4 for x in range(256))
def screen_linear_encode(x):return round(255*(12.92*x if x<=.0031308 else 1.055*x**(1/2.4)-.055))
def screen_sample_linear(im,x,y):
 ix=math.floor(x);iy=math.floor(y);fx=x-ix;fy=y-iy;rows=[(im.getpixel((max(0,min(im.width-1,ix+dx)),max(0,min(im.height-1,iy+dy)))),(fx if dx else 1-fx)*(fy if dy else 1-fy)) for dy in (0,1) for dx in (0,1)]
 return [screen_linear_encode(sum(SCREEN_SRGB_LINEAR[p[k]]*f for p,f in rows)) for k in range(3)]
def screen_patch_metrics(expected,observed,bg,fg):
 if len(expected)!=len(observed) or not expected:raise ValueError('Nonempty registered RGB raster pair required')
 N=len(expected);E=[screen_rgb_distance(p,bg) for p in expected];O=[screen_rgb_distance(p,bg) for p in observed];diff=[screen_rgb_distance(a,b) for a,b in zip(expected,observed)];threshold=screen_rgb_distance(fg,bg)/2
 em=[v>threshold for v in E];om=[v>threshold for v in O];ec=sum(em);oc=sum(om);tp=sum(e and o for e,o in zip(em,om));fp=oc-tp;fn=ec-tp
 ae=sum(E)/N;ao=sum(O)/N;se=math.sqrt(sum((x-ae)**2 for x in E));so=math.sqrt(sum((x-ao)**2 for x in O));correlation=sum((x-ae)*(y-ao) for x,y in zip(E,O))/(se*so) if se and so else None
 # Register at least three quarters of the foreground (F1), correlate
 # actual contrast (>=.88), retain the original <=35 feature-color test on
 # at least half the predicted ink and four fifths of all projected pixels,
 # with overall mean maximum-channel difference <=25. This is not an
 # existential dark-pixel or a coordinate-search acceptance. Require
 # genuine native foreground and actual foreground.
 out={'pixels':N,'halfNativeContrast':threshold,'expectedInk':ec,'observedInk':oc,'truePositive':tp,'falsePositive':fp,'falseNegative':fn,'f1':2*tp/(ec+oc) if ec+oc else None,'contrastCorrelation':correlation,'meanMaxRGB':sum(diff)/N,'rgbWithin35':sum(x<=35 for x in diff),'inkRGBWithin35':sum(e and x<=35 for e,x in zip(em,diff))}
 out['pass']=threshold>0 and ec>=3 and oc>=3 and out['f1'] is not None and out['f1']>=.75 and correlation is not None and correlation>=.88 and out['meanMaxRGB']<=25 and out['rgbWithin35']*5>=4*N and out['inkRGBWithin35']*2>=ec
 return out
def registered_monitor_patch(native,composed,corners,ink,wrong_ink,bg):
 w,h=native.size;a,b,c,d=corners;X=lambda x:a[0]+(b[0]-a[0])*x/w;Y=lambda y:a[1]+(c[1]-a[1])*y/h
 box=ink['bounds'];bounds=[math.ceil(X(box[0])),math.ceil(Y(box[1])),math.floor(X(box[2])),math.floor(Y(box[3]))]
 # The previous red used saturated five-pixel plus neighborhoods. Preserve
 # the historical test as an explicit diagnostic count, not a thickness
 # requirement unrelated to genuine, normally antialiased glyphs.
 color=ink['inkRGB'];old_cross=0
 for y in range(max(box[1]+1,1),min(box[3]-1,h-1)):
  for x in range(max(box[0]+1,1),min(box[2]-1,w-1)):
   if all(screen_rgb_distance(native.getpixel((x+dx,y+dy)),color)<=20 for dx,dy in [(0,0),(-1,0),(1,0),(0,-1),(0,1)]):old_cross+=1
 expected=[];observed=[];shiftx=[];shifty=[];wrong=[];wrongdx=wrong_ink['bounds'][0]-box[0];wrongdy=wrong_ink['bounds'][1]-box[1]
 for y in range(bounds[1],bounds[3]):
  for x in range(bounds[0],bounds[2]):
   sx=(x+.5-a[0])/(b[0]-a[0])*w-.5;sy=(y+.5-a[1])/(c[1]-a[1])*h-.5
   expected.append(screen_sample_linear(native,sx,sy));observed.append(rgb_values(composed.getpixel((x,y))))
   shiftx.append(rgb_values(composed.getpixel((x+2,y))));shifty.append(rgb_values(composed.getpixel((x,y+2))))
   # Same real captured native Canvas2D but a deliberately different
   # glyph row at this fixed physical location. This is an offline
   # negative test of the verifier, not a mutated product or display.
   wrong.append(screen_sample_linear(native,sx+wrongdx,sy+wrongdy))
 metrics=screen_patch_metrics(expected,observed,bg,color);blank=[bg]*len(expected)
 negatives={'shifted2pxX':screen_patch_metrics(expected,shiftx,bg,color),'shifted2pxY':screen_patch_metrics(expected,shifty,bg,color),'blankObserved':screen_patch_metrics(expected,blank,bg,color),'wrongSourceGlyph':screen_patch_metrics(wrong,observed,bg,color),'noGlyphExpected':screen_patch_metrics(blank,observed,bg,color)}
 return {'text':ink['text'],'nativeBounds':box,'viewportBounds':bounds,'pixelsOrder':'row-major actual viewport pixel centers; no geometric fit','nativeInkRGB':color,'nativeBackgroundRGB':bg,'nativeNearInkPixels':ink['nearInkPixels'],'priorFivePixelCross20Count':old_cross,'wrongSourceText':wrong_ink['text'],'wrongSourceNativeOffset':[wrongdx,wrongdy],'expectedRGB':expected,'actualComposedRGB':observed,'negativeRGB':{'shifted2pxXObserved':shiftx,'shifted2pxYObserved':shifty,'wrongSourceExpected':wrong},'metrics':metrics,'negativeVerifierControls':negatives}
def write_registered_glyph_arrays(path,patches):
 # Exact UTF-8 JSON and a single LF byte, never the two characters backslash
 # and n. The sixth actual browser completed every gate but the separately
 # stored raster JSON had that literal suffix. A strict reader now checks
 # the exact persisted bytes and value roundtrip on every incremental write
 # before the browser can finish; no repair or trimming in either Node reader.
 payload=json.dumps(patches,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode('utf-8')+bytes([10])
 path.write_bytes(payload);actual=path.read_bytes();r={'bytes':len(actual),'sha256':sha(actual),'tailHex':actual[-3:].hex(),'exactBytes':actual==payload,'strictReadback':False,'exactValueRoundtrip':False,'parsedRows':None,'error':None}
 try:
  value=json.loads(actual.decode('utf-8','strict'));r['strictReadback']=True;r['exactValueRoundtrip']=value==patches;r['parsedRows']=len(value) if isinstance(value,list) else None
 except (UnicodeDecodeError,json.JSONDecodeError) as exc:r['error']=str(exc)
 return r
def linked_monitor(p,name):
 before=session_raw(p);n=counts(p)['writes'];set_view(p,'console');p.locator('#model').evaluate("e=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})");file='linked-'+name+'-console.png';shot(p,file,preserve_scroll=True);metric_proof(p,result['screens'][-1],False)
 actual=p.evaluate("""()=>{const f=window.__qaActualFrame,src=f.scene.getObjectByName('Original Oxford PlasmaLab System 100 ICP180 04-02'),o=src.getObjectByName('Authored teaching display'),t=o.material.map,m=t.image,canvas=document.querySelector('#model'),r=canvas.getBoundingClientRect(),renderer=window.__qaAttachedRenderer,w=m.width,h=m.height,size=[o.geometry.parameters.width,o.geometry.parameters.height],loc=(x,y)=>{const p=o.position.clone().set((x/w-.5)*size[0],(.5-y/h)*size[1],0);o.localToWorld(p);p.project(f.camera);return [r.left+(p.x+1)*r.width/2,r.top+(1-p.y)*r.height/2]};return {source:src.uuid,sourceVisible:src.visible,screen:o.uuid,screenVisible:o.visible,screenMatrix:o.matrixWorld.toArray(),exactObservedCanvas:m===window.__qaMonitorCanvas,textureSize:[w,h],sourceGeometry:size,texture:{colorSpace:t.colorSpace,minFilter:t.minFilter,magFilter:t.magFilter,generateMipmaps:t.generateMipmaps,toneMapped:o.material.toneMapped},renderer:{outputColorSpace:renderer.outputColorSpace,canvasIdentity:renderer.domElement===canvas},frame:f.sequence,camera:{position:f.camera.position.toArray(),orthographic:f.camera.isOrthographicCamera,width:(f.camera.right-f.camera.left)/f.camera.zoom,zoom:f.camera.zoom},domRect:[r.left,r.top,r.width,r.height],client:[canvas.clientWidth,canvas.clientHeight],corners:[[0,0],[w,0],[0,h],[w,h]].map(z=>loc(...z)),nativeFrame:window.__qaMonitorFrames['teaching-monitor'],png:m.toDataURL('image/png').split(',')[1]}}""")
 native=base64.b64decode(actual.pop('png'));nativefile='native-'+name+'-monitor.png';(args.out/nativefile).write_bytes(native)
 frame=actual['nativeFrame'];w,h=frame['logical'];boxes,inks=glyph_evidence(frame,args.out/nativefile)
 # Actual orthographic frontal source-plane corners, no image fitting.
 c=actual['corners'];bounds=[math.ceil(min(x[0] for x in c)),math.ceil(min(x[1] for x in c)),math.floor(max(x[0] for x in c)),math.floor(max(x[1] for x in c))]
 pairs=[];cropfile='source-crop-'+name+'-console.png';arrayfile='registered-'+name+'-monitor-glyph-pixels.json'
 d=diag(p);row={'file':file,'crop':cropfile,'nativeFile':nativefile,'nativeSHA':sha(native),'actual':actual,'bounds':bounds,'glyphBoxes':boxes,'nativeGlyphInk':inks,'samples':pairs,'rawBefore':before,'rawAfter':session_raw(p),'writes':[n,counts(p)['writes']],'nearestSource':d['targets'].get('Authored teaching display'),'glyphPixelArrays':arrayfile};result.setdefault('linkedScreenProofs',[]).append(row);save()
 with Image.open(args.out/file) as composed,Image.open(args.out/nativefile) as im:
  composed=composed.convert('RGB');im=im.convert('RGB');assert 0<=bounds[0]<bounds[2]<=composed.width and 0<=bounds[1]<bounds[3]<=composed.height
  crop=composed.crop(tuple(bounds));crop.save(args.out/cropfile);row['sha256']=sha((args.out/cropfile).read_bytes());row['distinctRGB']=len(crop.getcolors(maxcolors=crop.width*crop.height));save()
  # Preserve original exact geometric background sample mapping and its
  # RGB<=25 requirement. Glyph correspondence is whole-patch linear-light,
  # not an existential nearest darker pixel in a 5x5 search.
  for x,y in [[10,10],[w-10,12],[10,h-12]]:
   X=c[0][0]+(c[1][0]-c[0][0])*x/w;Y=c[0][1]+(c[2][1]-c[0][1])*y/h;i,k=round(X),round(Y);expected=rgb_values(im.getpixel((x,y)));observed=rgb_values(composed.getpixel((i,k)))
   pairs.append({'feature':False,'nativePixel':[x,y],'viewportPixel':[i,k],'nativeRGB':expected,'composedRGB':observed,'maxDifference':screen_rgb_distance(expected,observed)})
  background=rgb_values(im.getpixel((10,10)));selected=[(0,2),(2,4),(4,6),(6,7),(7,4),(8,0)];patches=[]
  for idx,wrongidx in selected:
   proof=registered_monitor_patch(im,composed,c,inks[idx],inks[wrongidx],background);proof['textIndex']=idx
   nf='native-'+name+'-glyph-'+str(idx)+'.png';cf='composed-'+name+'-glyph-'+str(idx)+'.png';im.crop(tuple(proof['nativeBounds'])).save(args.out/nf);composed.crop(tuple(proof['viewportBounds'])).save(args.out/cf)
   proof.update(nativeCrop=nf,composedCrop=cf,nativeCropSHA=sha((args.out/nf).read_bytes()),composedCropSHA=sha((args.out/cf).read_bytes()));patches.append(proof)
   # Retain exact expected/actual raster arrays and all numerical negative
   # controls before any evidentiary assertion. These are derived crops of
   # an existing viewport/native capture, not additional scene renders.
   receipt=write_registered_glyph_arrays(args.out/arrayfile,patches);row['glyphPixelArraysSHA']=receipt['sha256'];row.setdefault('glyphSerializationReceipts',[]).append(receipt);row['registeredGlyphs']=[{k:v for k,v in z.items() if k not in ['expectedRGB','actualComposedRGB','negativeRGB']} for z in patches]
   ck('actual registered glyph raster exact UTF-8 JSON LF readback '+name+' '+str(idx),receipt['bytes']>1 and receipt['tailHex']=='7d5d0a' and receipt['exactBytes'] and receipt['strictReadback'] and receipt['exactValueRoundtrip'] and receipt['parsedRows']==len(patches) and receipt['error'] is None and sha((args.out/arrayfile).read_bytes())==row['glyphPixelArraysSHA'])
 row['rawAfter']=session_raw(p);row['writes']=[n,counts(p)['writes']]
 captured=result['screens'][-1];vr=actual['domRect'];client=actual['client'];cx=vr[0]+vr[2]/2;cy=vr[1]+vr[3]/2;dx=actual['sourceGeometry'][0]*vr[2]/actual['camera']['width']/2;dy=actual['sourceGeometry'][1]*vr[3]/(actual['camera']['width']*client[1]/client[0])/2
 independentCorners=[[cx-dx,cy-dy],[cx+dx,cy-dy],[cx-dx,cy+dy],[cx+dx,cy+dy]];row['independentMetricCorners']=independentCorners;row['cornerResidualCSSPx']=[[x-y for x,y in zip(a,b)] for a,b in zip(c,independentCorners)];row['capturedViewport']=captured['layout'];row['capturedClient']=[captured['canvas']['clientWidth'],captured['canvas']['clientHeight']];save()
 words=[t['text'] for t in frame['texts']];snap=d['authority']['session']['snapshot'];output=d['diagnostic']['result']['output'];wantSource='legacy summary' if snap['calibration']=='legacy-summary' else 'synthetic table'
 ck('actual linked monitor exact visible source geometry, sRGB linear filter and genuine source raw '+name,actual['sourceVisible'] and actual['screenVisible'] and actual['screen']==d['actual']['monitorUUID'] and actual['source']==d['actual']['sourceUUID'] and actual['exactObservedCanvas'] and actual['textureSize']==[648,424] and actual['sourceGeometry']==[.324,.212] and actual['screenMatrix']==[1,0,0,0,0,1,0,0,0,0,1,0,.57,1.32,-.0045,1] and actual['domRect']==[captured['layout']['canvas'][k] for k in ['x','y','width','height']] and actual['client']==row['capturedClient'] and all(abs(z)<1e-8 for a in row['cornerResidualCSSPx'] for z in a) and actual['texture']=={'colorSpace':'srgb','minFilter':1006,'magFilter':1006,'generateMipmaps':False,'toneMapped':False} and actual['renderer']=={'outputColorSpace':'srgb','canvasIdentity':True} and actual['camera']['orthographic'] and actual['camera']['width']==.42 and actual['camera']['zoom']==1 and actual['camera']['position']==d['camera']['position'] and frame['backing']==[648,424] and frame['matrix']==[1,0,0,1,0,0] and c[0][0]==c[2][0] and c[1][0]==c[3][0] and c[0][1]==c[1][1] and c[2][1]==c[3][1] and c[0][0]<c[1][0] and c[0][1]<c[2][1] and row['nearestSource'] and row['nearestSource']['firstHit']['authoredTexture'] and row['rawBefore']==row['rawAfter'] and n==counts(p)['writes'] and row['distinctRGB']>12)
 ck('actual full native linked monitor source and scientific text preserved '+name,len(words)==10 and words[0]=='PLASMALAB · 04-02' and words[2]=='SOI-04-02-001 · R'+str(snap['sampleRevision']) and words[4]=='Source: '+wantSource and words[6]=='Depth '+format(output['totalDepthNm'],'.3f')+' nm' and words[7]=='Mask '+format(output['remainingMaskNm'],'.3f')+' nm' and words[8]=='No measured output / holdout' and all(x['nearInkPixels']>=3 for x in inks) and all(x['maxDifference']<=25 for x in pairs))
 ck('actual physically linked authored teaching monitor native texture and source pixels '+name,len(row['registeredGlyphs'])==6 and all(z['metrics']['pass'] and len(z['negativeVerifierControls'])==5 and not any(v['pass'] for v in z['negativeVerifierControls'].values()) for z in row['registeredGlyphs']) and sha((args.out/arrayfile).read_bytes())==row['glyphPixelArraysSHA'] and all(sha((args.out/z['nativeCrop']).read_bytes())==z['nativeCropSHA'] and sha((args.out/z['composedCrop']).read_bytes())==z['composedCropSHA'] for z in row['registeredGlyphs']))
def verify_screens():
 names=[x['file'] for x in result['screens']]
 ck('all mandatory composed actual viewport images captured',sorted(names)==sorted(REQUIRED) and not result['captureFailures'])
 for r in result['screens']:ck('actual composed screenshot size and digest '+r['file'],r['format']=='PNG' and [r['width'],r['height']]==r['layout']['viewport'] and r['actualFullViewportPng'] and sha((args.out/r['file']).read_bytes())==r['sha256'])
 ck('all mandatory actual native cross-section images, glyph and material pixels',len(result['displayProofs'])==len(DISPLAY_NAMES) and len({x['file'] for x in result['displayProofs']})==len(DISPLAY_NAMES))
 ck('both actual linked teaching monitor native and physical source crops',len(result.get('linkedScreenProofs',[]))==2 and all(sha((args.out/x['crop']).read_bytes())==x['sha256'] and sha((args.out/x['nativeFile']).read_bytes())==x['nativeSHA'] for x in result['linkedScreenProofs']))
def fresh_session(p):
 settle(p);before=session_raw(p);writes=counts(p)['writes'];p.locator('#replace-confirm').check();click(p,'#new-session');settle(p);after=session_raw(p);ck('actual explicit confirmed new terminal session one write',after is not None and snapshot(p)['revision']==0 and snapshot(p)['custody']=='rest' and counts(p)['writes']==writes+1 and not p.locator('#replace-confirm').is_checked())
def dry_into(p,tag):
 for k in ['open','load','close','chuck']:strict_action(p,'#'+k,{'type':k},tag+'-'+k)
def dry_out(p,tag):
 for k in ['return','open','unload','close']:strict_action(p,'#'+k,{'type':k},tag+'-'+k)
try:
 with sync_playwright() as play:
  browser=play.chromium.launch(executable_path=args.chrome,headless=not args.headful,args=FLAGS)
  result['browser']=browser.version;browser_index['browser']=browser.version;save()
  stage('five verified-source same-length actual browser negative routes')
  for key,(url,n,digest) in SOURCES.items():
   b=(args.public/url.lstrip('/')).read_bytes();ck('actual built raw original source pin '+key,len(b)==n and sha(b)==digest)
   if key=='template':
    modified=b.replace(b'"siRate": 80',b'"siRate": 81',1);x=json.loads(b);y=json.loads(modified)
    ck('same-source-name valid synthetic table mutation retains original conditions and byte length',len(modified)==len(b) and x['source']==y['source'] and x['conditions']==y['conditions'] and x['points'][0]['siRate']==80 and y['points'][0]['siRate']==81)
   else:
    a=bytearray(b);a[3]^=1;modified=bytes(a)
   overrides[url]=modified;c=context(browser);p=page_new(c);p.goto(origin+ENTRY,wait_until='domcontentloaded',timeout=60000);p.wait_for_function('()=>document.querySelector("#source-status").textContent.includes("digest mismatch")',timeout=45000)
   d=diag(p);resp=response_objects[(p,origin+url)][-1];body=resp.body()
   with urlopen(origin+url) as rr:refetch=rr.read();status=rr.status
   row={'key':key,'url':url,'exactOriginalSHA':sha(b),'sameLengthMutationSHA':sha(modified),'actualBrowserSHA':sha(body),'independentRefetchSHA':sha(refetch),'httpStatus':resp.status,'status':p.locator('#source-status').text_content(),'actual':d,'writes':counts(p)['writes'],'raw':session_raw(p)};result.setdefault('sourceNegatives',[]).append(row);save()
   ck('actual same-length verified-source negative refuses no write '+key,resp.status==status==200 and body==refetch==modified and len(modified)==n and not d['ready'] and d['authority'] is None and not d['poseVisible'] and d['actual'] is None and row['writes']==0 and row['raw'] is None and p.locator('#run').is_disabled() and p.locator('#model').is_hidden() and p.locator('#section-map').is_hidden())
   p.wait_for_load_state('networkidle',timeout=15000);c.close();del overrides[url]
  stage('actual positive immutable source entry and renderer')
  c=context(browser);p=page_new(c);ready(p);initial_raw=session_raw(p);initial_writes=counts(p)['writes'];ck('actual known empty source no auto write',initial_raw is None and initial_writes==0 and snapshot(p)['sampleRevision']==0 and snapshot(p)['resultFlag'] is None and snapshot(p)['custody']=='rest')
  source_bytes(p,ENTRY,(args.public/CURRENT.lstrip('/')/'index.html').read_bytes())
  for key,(url,n,digest) in SOURCES.items():source_bytes(p,url,(args.public/url.lstrip('/')).read_bytes())
  for module in PROGRAM:
   url=CURRENT+module;source_bytes(p,url,(args.public/urlsplit(url).path.lstrip('/')).read_bytes())
  for url in ['/vendor/three/three.module.js','/vendor/three/three.core.js','/scripts/theme.js?viewer-theme=1','/scripts/viewer-theme.js','/styles/viewer-theme.css']:
   source_bytes(p,url,(args.public/urlsplit(url).path.lstrip('/')).read_bytes())
  orbit='/vendor/three/OrbitControls.js';resp=response_objects[(p,origin+orbit)][-1];body=resp.body();disk=(args.public/orbit.lstrip('/')).read_bytes()
  with urlopen(origin+orbit) as rr:refetch=rr.read();status=rr.status
  inpage=p.evaluate("""async u=>{const r=await fetch(u,{cache:'no-store'}),b=await r.arrayBuffer(),h=await crypto.subtle.digest('SHA-256',b);return {url:r.url,status:r.status,size:b.byteLength,sha:Array.from(new Uint8Array(h),v=>v.toString(16).padStart(2,'0')).join(''),bom:Array.from(new Uint8Array(b,0,3))}}""",origin+orbit)
  result['orbitTransport']={'actualBrowserBodySHA':sha(body),'bodyBytes':len(body),'actualRefetchSHA':sha(refetch),'diskSHA':sha(disk),'actualInpage':inpage,'bodyStatus':resp.status,'refetchStatus':status};save()
  ck('exact source OrbitControls BOM transport proof',resp.status==status==200 and disk==refetch and len(disk)==38797 and sha(disk)=='6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48' and disk[:3]==b'\xef\xbb\xbf' and body==disk[3:] and len(body)==38794 and sha(body)=='a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991' and inpage=={'url':origin+orbit,'status':200,'size':len(disk),'sha':sha(disk),'bom':[239,187,191]})
  p.wait_for_function('()=>window.__qaBlobModules.some(x=>x.sha256)',timeout=15000)
  blob=p.evaluate('window.__qaBlobModules');result['actualSolverBlob']=blob;save();ck('actual original verified immutable Blob solver execution',len(blob)==1 and blob[0]['size']==SOURCES['solver'][1] and blob[0]['sha256']==SOURCES['solver'][2] and blob[0]['url'].startswith('blob:'))
  renderer=p.evaluate("""()=>{const gl=document.querySelector('#model').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info'),f=window.__qaActualFrame;return {version:gl.getParameter(gl.VERSION),vendor:ext?gl.getParameter(ext.UNMASKED_VENDOR_WEBGL):null,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,contextLost:gl.isContextLost(),actualThemeAttach:document.querySelector('#model').hasAttribute('data-bts-3d'),actualFrame:!!f,scene:f?.scene?.uuid??null,source:f?.scene?.getObjectByName('Original Oxford PlasmaLab System 100 ICP180 04-02')?.uuid??null}}""")
  result['renderer']=renderer;save();ck('actual headful SwiftShader WebGL2 and original rendered source',args.headful and 'WebGL 2.0' in renderer['version'] and 'SwiftShader' in renderer['renderer'] and not renderer['contextLost'] and renderer['actualThemeAttach'] and renderer['actualFrame'] and renderer['scene'] and renderer['source'])

  prior=actual_source(p)
  provenance=p.locator('.records').inner_text();result['actualProvenanceText']=provenance;save()
  required_provenance=['95 nm/min','72 nm/min','87–90°','*88.5°*','*1.9 nm/min*','95/50','conflicts','not a corrected measured datum','No independent held-out measured depth','This remains an unchanged analytical example, not a measured trench.','no measurements']
  provenance_operands=[{'exactRequiredText':x,'observed':x in provenance} for x in required_provenance]
  result['actualProvenanceOperands']={'required':provenance_operands,'previousIncorrectLiteralNotMeasuredPresent':'not measured' in provenance,'previousFailureRun':52641916801,'scope':'Exact actual original DOM phrase; no product/scientific wording change.'};save()
  ck('actual visible scientific provenance distinguishes typical values, assumptions, inconsistent oxide and no holdout',all(x['observed'] for x in provenance_operands))
  stage('actual common source metric views and initial original component macros')
  click(p,'#focus');p.wait_for_function('()=>document.body.dataset.modelFocus==="true"')
  for n in ['front','rear','left','right','overall']:
   set_view(p,n);shot(p,'metric-'+n+'.png');metric_proof(p,result['screens'][-1])
  for n in ['lock','source','console','controls','wafer']:
   set_view(p,n);shot(p,'macro-'+n+'.png');metric_proof(p,result['screens'][-1],False)
  set_view(p,'overall');click(p,'#focus');ck('actual metric source inspections do not mutate exact state',session_raw(p)==initial_raw and counts(p)['writes']==initial_writes)
  stage('actual trusted source lid, single wafer, gate/fork, original teaching screen and return')
  source_ray(p,'Load lid handle','lock','ray-open-lid',{'type':'open'});a=actual_source(p,prior);shot(p,'source-open-lid.png',scroll='#model',preserve_scroll=True);metric_proof(p,result['screens'][-1],False);sampled_path(p,a)
  source_ray(p,'Wafer 100mm','lock','ray-wafer-load',{'type':'load'});a=actual_source(p,prior);shot(p,'source-wafer-lock.png',scroll='#model',preserve_scroll=True);metric_proof(p,result['screens'][-1],False)
  rear_camera=reveal_raised_lid(p,'loaded-lock');source_ray(p,'Load lid handle',None,'ray-close-lid',{'type':'close'},expected_camera=rear_camera);actual_source(p,prior)
  source_ray(p,'Transfer gate housing','lock','ray-gate-to-logical-chuck',{'type':'chuck'});actual_source(p,prior)
  before=session_raw(p);n=counts(p)['writes'];p.locator('#cut').check();set_view(p,'source');actual_source(p,prior);shot(p,'source-logical-chuck-cut.png',scroll='#model',preserve_scroll=True);metric_proof(p,result['screens'][-1],False)
  ck('actual inspection cut only original named opaque proxies, no canonical change',diag(p)['actual']['cut'] and session_raw(p)==before and counts(p)['writes']==n);chuck_wafer_oblique(p)
  source_ray(p,'Authored teaching display','console','ray-reference-evaluate',{'type':'run'});evaluation(p,'reference',(190,56,88.5,'in-domain'));actual_source(p,prior);diagnostic_report(p,'reference');display_proof(p,'desktop-reference');linked_monitor(p,'desktop-reference')
  source_ray(p,'Authored teaching display','console','ray-second-evaluation-refusal',{'type':'run'},False)
  source_ray(p,'Transfer fork','source','ray-fork-return',{'type':'return'});actual_source(p,prior)
  p.locator('#cut').uncheck();source_ray(p,'Load lid handle','lock','ray-return-open',{'type':'open'});source_ray(p,'Wafer 100mm','lock','ray-wafer-unload',{'type':'unload'});rear_camera=reveal_raised_lid(p,'returned-rest');source_ray(p,'Load lid handle',None,'ray-return-close',{'type':'close'},expected_camera=rear_camera);actual_source(p,prior);set_view(p,'lock');shot(p,'source-returned-wafer.png',scroll='#model',preserve_scroll=True);metric_proof(p,result['screens'][-1],False)
  ck('actual source terminal rest same wafer R1, no case/table overwrite',snapshot(p)['custody']=='rest' and not snapshot(p)['lidOpen'] and snapshot(p)['sampleRevision']==1 and p.locator('#cal-select').is_disabled() and p.locator('#case-select').is_disabled())
  stage('actual rear source occlusion and no through-click to authored screen')
  set_view(p,'rear');pre=session_raw(p);n=counts(p)['writes'];target=p.evaluate("""()=>{const f=window.__qaActualFrame,o=f.scene.getObjectByName('Authored teaching display'),r=document.querySelector('#model').getBoundingClientRect(),v=o.getWorldPosition(o.position.clone()).project(f.camera);return {x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2}}""");p.mouse.click(target['x'],target['y']);hit=diag(p)['lastRay'];result['rearOcclusion']={'target':target,'ray':hit};save()
  ck('actual source rear nearest physical obstruction refuses through-click',hit and hit['hit'] and hit['hit']['sourceName']!='Authored teaching display' and hit['action'] is None and not hit['accepted'] and session_raw(p)==pre and counts(p)['writes']==n)
  stage('actual synthetic calibration grid, partial boundary and oxide-entry fixed cases')
  fresh_session(p);native_select(p,'#cal-select','synthetic-template','calibration','native-synthetic-table');dry_into(p,'synthetic');strict_action(p,'#run',{'type':'run'},'synthetic-model');evaluation(p,'synthetic',(220,80,89,'in-domain'));diagnostic_report(p,'synthetic');display_proof(p,'desktop-synthetic');linked_monitor(p,'desktop-synthetic');dry_out(p,'synthetic-return')
  fresh_session(p);native_select(p,'#case-select','mask-limit','case','native-mask-case');dry_into(p,'partial');strict_action(p,'#run',{'type':'run'},'partial-model');evaluation(p,'partial',(95,0,88.5,'mask-breakthrough'));diagnostic_report(p,'partial');display_proof(p,'desktop-partial');dry_out(p,'partial-return')
  fresh_session(p);native_select(p,'#case-select','oxide-entry','case','native-oxide-case');dry_into(p,'oxide');strict_action(p,'#run',{'type':'run'},'oxide-model');evaluation(p,'oxide',(96.9,356,88.5,'in-domain'));diagnostic_report(p,'oxide');display_proof(p,'desktop-oxide');dry_out(p,'oxide-return')
  fresh_session(p);native_select(p,'#case-select','grid-comparison','case','native-legacy-off-point');dry_into(p,'legacy-off-point');evaluation(p,'legacy-off-point',None);source_ray(p,'Authored teaching display','console','legacy-off-point-refused',{'type':'run'},False);dry_out(p,'legacy-off-point-return')
  fresh_session(p);native_select(p,'#cal-select','synthetic-template','calibration','native-grid-table');native_select(p,'#case-select','grid-comparison','case','native-grid-case');dry_into(p,'grid-comparison');strict_action(p,'#run',{'type':'run'},'grid-interpolated-model');evaluation(p,'grid-interpolated',(190,100,88.5,'in-domain'));dry_out(p,'grid-return')
  stage('actual outside supplied domain and typed nonterminal replacement blocks')
  fresh_session(p);before=session_raw(p);n=counts(p)['writes'];off=p.evaluate('window.__qaOperatorEvents.length');p.locator('#case-select').select_option('outside');events=p.evaluate('n=>window.__qaOperatorEvents.slice(n)',off);result['syntheticSelect']={'events':events,'rawBefore':before,'rawAfter':session_raw(p),'writes':[n,counts(p)['writes']]};save();ck('actual synthetic select option cannot write typed station state',session_raw(p)==before and counts(p)['writes']==n and snapshot(p)['caseId']=='reference' and any(e['type']=='change' and e['id']=='case-select' and not e['trusted'] for e in events))
  # Real source synchronization restores native displayed selection; use a
  # genuine exclusive empty replacement, then actual keyboard events.
  fresh_session(p);native_select(p,'#case-select','outside','case','native-outside-case');dry_into(p,'outside');evaluation(p,'outside',None)
  ck('actual nonterminal replacement and source-table changes blocked',p.locator('#replace-confirm').is_disabled() and p.locator('#new-session').is_disabled() and p.locator('#case-select').is_disabled() and p.locator('#cal-select').is_disabled())
  source_ray(p,'Authored teaching display','console','outside-source-evaluation-refusal',{'type':'run'},False);evaluation(p,'outside-refusal',None);dry_out(p,'outside-return')
  stage('actual independent Chromium ten canonical histories and both pinned peer runtime exact inputs')
  generated=p.evaluate("""async()=>{const {loadScience}=await import('/equipment-prototypes/04-02/current/identity.mjs'),{createModel}=await import('/equipment-prototypes/04-02/current/state.mjs'),s=await loadScience(),m=createModel(s);window.__qaCanonicalModel=m;const open={type:'open'},close={type:'close'},load={type:'load'},unload={type:'unload'},chuck={type:'chuck'},back={type:'return'},run={type:'run'},lost={type:'lost'},recover={type:'recover'},grid={type:'calibration',id:'synthetic-template'},mask={type:'case',id:'mask-limit'},oxide={type:'case',id:'oxide-entry'},outside={type:'case',id:'outside'},comparison={type:'case',id:'grid-comparison'},into=[open,load,close,chuck],out=[back,open,unload,close],idle=Array.from({length:150},(_,i)=>i%2?close:open),hist={empty:[],reference:[...into,run,...out],synthetic:[grid,...into,run,...out],partial:[mask,...into,run,...out],oxide:[oxide,...into,run,...out],gridCompare:[grid,comparison,...into,run,...out],outside:[outside,...into,...out],held:[...into,run,lost],recovered:[...into,run,lost,...out,recover],cap:[...idle,...into,lost,...out,recover]};return {records:Object.entries(hist).map(([name,e])=>({name,raw:m.serialize(e)})),nearcap:m.serialize([...idle,...into])}}""")
  fixture={x['name']:x['raw'] for x in generated['records']};nearcap_raw=generated['nearcap'];ck('actual independent Chromium ten exact canonical histories',len(fixture)==10)
  for name,v in fixture.items():
   file='chromium-generated-'+name+'.json';(args.out/file).write_bytes(v.encode());browser_index['portable'].append({'name':name,'file':file,'sha256':sha(v.encode())})
  for runtime,folder in [('v22.15.0',args.runtime22),('v24.24.0',args.runtime24)]:
   mm=json.loads((folder/'runtime-manifest.json').read_text());ck('actual exact peer runtime manifest '+runtime,mm['runtime']==runtime and mm['fixtureSHA256']==FIXTURE_SHA and len(mm['records'])==10)
   for row in mm['records']:
    value=(folder/row['file']).read_bytes();ok=p.evaluate('v=>{const m=window.__qaCanonicalModel,q=m.parse(v);return m.serialize(q.events)===v&&JSON.stringify(q)===v}',value.decode());ck('actual Chromium exact peer replay '+runtime+' '+row['name'],ok and value.decode()==fixture[row['name']] and sha(value)==row['sha256']);f='peer-'+runtime+'-'+row['name']+'.json';(args.out/f).write_bytes(value);browser_index['peers'].append({'name':row['name'],'runtime':runtime,'file':f,'sha256':sha(value)})
  stage('actual real native portable session imports and historical source/data/report refusal')
  synthetic_file_negative(p,fixture['empty'].encode())
  for name,v in fixture.items():
   import_bytes(p,name,v.encode());exported=download(p,'#export-raw','imported-'+name+'.json');ck('actual imported exact UI raw export '+name,exported==v.encode());browser_index['imports'].append({'name':name,'file':'imported-'+name+'.json','sha256':sha(exported)})
   if snapshot(p)['hold']:
    ck('actual held nonterminal import preserves same custody and cannot replace/recover early',snapshot(p)['custody']=='chuck' and p.locator('#replace-confirm').is_disabled() and p.locator('#recover').is_disabled())
    dry_out(p,'held-import-return');strict_action(p,'#recover',{'type':'recover'},'held-import-recovery')
  before=session_raw(p);n=counts(p)['writes'];spoof=json.loads(fixture['reference']);spoof['geometrySHA256']='0'*64
  for name,body in [('same-ID-forged-source',json.dumps(spoof,separators=(',',':')).encode()),('original-template',(args.public/SOURCES['template'][0].lstrip('/')).read_bytes()),('original-archive',(args.public/SOURCES['example'][0].lstrip('/')).read_bytes()),('runtime-diagnostic',(args.out/'report-reference.json').read_bytes())]:
   import_bytes(p,name,body,expected=False);ck('actual noncanonical/scientific source import refuses no write '+name,session_raw(p)==before and counts(p)['writes']==n and diag(p)['authority']['writer'])
  stage('actual exact reload of terminal reference and true graphics hold/cap return')
  import_bytes(p,'reload-reference',fixture['reference'].encode());raw_before=session_raw(p);actual=download(p,'#export-raw','before-reload.json');ck('actual exact raw export before reload',actual==raw_before.encode());p.reload(wait_until='domcontentloaded');p.wait_for_function('()=>window.__oxfordInspection?.().authority?.writer',timeout=45000);ck('actual same exact raw terminal source across reload',session_raw(p)==raw_before and snapshot(p)==json.loads(raw_before)['snapshot'] and counts(p)['writes']==0);evaluation(p,'actual-reloaded',(190,56,88.5,'in-domain'))
  old=session_raw(p);own=counts(p)['writes'];fake=p.evaluate("""()=>{const c=document.querySelector('#model'),gl=c.getContext('webgl2');c.dispatchEvent(new Event('webglcontextlost',{bubbles:false,cancelable:true}));c.dispatchEvent(new Event('webglcontextrestored',{bubbles:false}));return {actualLost:gl.isContextLost(),events:window.__qaGLEvents}}""");result['syntheticGL']=fake;save();ck('actual synthetic graphics ignored before Three',not fake['actualLost'] and diag(p)['authority']['writer'] and session_raw(p)==old and counts(p)['writes']==own and all(not e['trusted'] for e in fake['events']))
  import_bytes(p,'nearcap',nearcap_raw.encode());ck('actual cap154 logical chuck required reserve prevents run/replacement',snapshot(p)['revision']==154 and snapshot(p)['custody']=='chuck' and p.locator('#run').is_disabled() and p.locator('#replace-confirm').is_disabled());writes=counts(p)['writes'];lose(p);held=session_raw(p);hh=json.loads(held);ck('actual cap real GL held155 same source custody, one write, all hidden',hh['events']==json.loads(nearcap_raw)['events']+[{'type':'lost'}] and hh['snapshot']['revision']==155 and hh['snapshot']['hold'] and hh['snapshot']['custody']=='chuck' and counts(p)['writes']==writes+1 and all(p.locator('#'+k).is_hidden() for k in ['model','section-map','labels']));retain(p,'cap-real-held');unlock(p);restore(p);ck('actual context restored does not silently regain writer',not diag(p)['authority']['writer'] and session_raw(p)==held);click(p,'#lease');wait_writer(p);ck('actual held nonterminal only ordered return, no run/recover',p.locator('#run').is_disabled() and p.locator('#recover').is_disabled() and p.locator('#return').is_enabled());dry_out(p,'cap-held-return');ck('actual cap159 closed rest still held; final recovery reserved',snapshot(p)['revision']==159 and snapshot(p)['hold'] and snapshot(p)['custody']=='rest' and not snapshot(p)['lidOpen'] and p.locator('#recover').is_enabled());strict_action(p,'#recover',{'type':'recover'},'cap-recover');ck('actual cap160 exact portable terminal after ordered same-body return',session_raw(p)==fixture['cap'] and not snapshot(p)['hold'] and snapshot(p)['revision']==160);fresh_session(p);ck('actual explicit fresh terminal session only',session_raw(p)==fixture['empty'] and snapshot(p)['revision']==0)
  stage('actual trusted peer exact live inspection, same origin single writer and successor')
  action(p,'#open');settle(p);peer=page_new(c);ready(peer,False);wait_peer(peer);ck('actual second peer read-only and same exact raw',not diag(peer)['authority']['writer'] and session_raw(peer)==session_raw(p) and p.locator('#close').is_enabled() and peer.locator('#close').is_disabled())
  action(p,'#close');settle(p);expected=session_raw(p);peer.wait_for_function('()=>window.__qaEvents.some(e=>e.trusted&&e.local&&!e.clear)',timeout=20000);peer.wait_for_function('r=>window.__oxfordInspection().authority.session.raw===r',arg=expected,timeout=20000);ck('actual benign never-writer peer observes exact current raw',not diag(peer)['authority']['writer'] and diag(peer)['authority']['session']['raw']==expected and counts(peer)['writes']==0)
  p.close();unlock(peer);click(peer,'#lease');wait_writer(peer);ck('actual successor acquired same exact raw',session_raw(peer)==expected);action(peer,'#open');settle(peer);retain(peer,'peer-successor')
  stage('actual prior-owner lost, peer changes nonnull raw before notification and redraw')
  w=page_new(c);ready(w,False);wait_peer(w);peer.evaluate('window.__qaSuppressStorage=true');lose(peer);unlock(peer);own=counts(peer)['writes'];w.evaluate('x=>window.__qaExternalSet(x[0],x[1])',[KEY,fixture['synthetic']]);peer.wait_for_function('()=>window.__qaEvents.some(e=>e.suppressed&&e.trusted)',timeout=15000)
  restore(peer,False);ck('actual prior owner drift before restore sticky unknown exact peer raw and no writes',unknown(peer) and session_raw(peer)==fixture['synthetic'] and counts(peer)['writes']==own);fresh=page_new(c);ready(fresh);ck('actual independent fresh session sees source exact raw',diag(fresh)['authority']['session']['raw']==fixture['synthetic']);c.close()
  stage('actual initial denied read and no source projection or authority')
  dctx=context(browser,deny_start=True);dpage=page_new(dctx);ready(dpage,False);dpage.wait_for_function('()=>window.__oxfordInspection().authority.session.unknown');ck('actual denied initial read unknown no writes',unknown(dpage) and counts(dpage)['writes']==0 and session_raw(dpage) is None);dctx.close()
  stage('actual no Web Locks inspection-only known source and zero writes')
  lc0=context(browser,no_locks=True);lp0=page_new(lc0);ready(lp0,False);lp0.wait_for_function('()=>window.__oxfordInspection().authority.healthy');ck('actual missing Web Locks no writer, source inspection known, mutation blocked',diag(lp0)['poseVisible'] and not diag(lp0)['authority']['writer'] and not diag(lp0)['authority']['locksSupported'] and lp0.locator('#open').is_disabled() and session_raw(lp0) is None and counts(lp0)['writes']==0);lc0.close()
  stage('actual live getter same-tab raw drift and report/raw export denial')
  for mode in ['getter-drift','export-denial','raw-export-drift']:
   dc=context(browser);dp=page_new(dc);ready(dp);import_bytes(dp,'export-guard-'+mode,fixture['reference'].encode());prior=session_raw(dp);n=counts(dp)['writes']
   if mode=='getter-drift':dp.evaluate('x=>window.__qaExternalSet(x[0],x[1])',[KEY,fixture['partial']]);diag(dp);expected=fixture['partial']
   else:
    selector='#report-json' if mode=='export-denial' else '#export-raw';dp.locator(selector).scroll_into_view_if_needed();b=dp.locator(selector).bounding_box();assert b
    if mode=='export-denial':dp.evaluate('window.__qaDenyRead=true');expected=prior
    else:dp.evaluate('x=>window.__qaExternalSet(x[0],x[1])',[KEY,fixture['partial']]);expected=fixture['partial']
    before_download=len(download_objects.get(dp,[]));dp.mouse.click(b['x']+b['width']/2,b['y']+b['height']/2);dp.wait_for_function('()=>window.__oxfordInspection().authority.session.unknown');ck('actual denied live export produces no download '+mode,len(download_objects.get(dp,[]))==before_download)
   ck('actual '+mode+' exact raw and sticky unknown no write',unknown(dp) and session_raw(dp)==expected and counts(dp)['writes']==n);dc.close()
  stage('actual pending lease raw change before acquisition refuses')
  lc=context(browser,gate_lease=True);lp=page_new(lc);ready(lp,False);lp.wait_for_function('()=>window.__qaLeaseCallbacks.length===1',timeout=15000);lp.evaluate('x=>{window.__qaExternalSet(x[0],x[1]);window.__qaGateLease=false;window.__qaLeaseCallbacks.shift()()}',[KEY,fixture['oxide']]);lp.wait_for_function('()=>window.__oxfordInspection().authority.session.unknown',timeout=15000);ck('actual pending first lease stale source never becomes writer',unknown(lp) and session_raw(lp)==fixture['oxide'] and counts(lp)['writes']==0);lc.close()
  stage('actual storage unrelated/session area and trusted local clear')
  sc=context(browser);sp=page_new(sc);ready(sp);action(sp,'#open');settle(sp);originraw=session_raw(sp);ow=counts(sp)['writes'];other=page_new(sc);ready(other,False);wait_peer(other)
  sp.evaluate("""k=>{window.dispatchEvent(new StorageEvent('storage',{key:k,newValue:null,storageArea:localStorage}));const f=document.createElement('iframe');f.id='qa-other-area';document.body.append(f);f.contentWindow.sessionStorage.setItem(k,'other-area')}""",KEY)
  sp.wait_for_function('()=>window.__qaEvents.some(e=>e.trusted&&e.other)',timeout=15000);ck('actual synthetic and session-storage events do not withdraw local authority',diag(sp)['authority']['writer'] and session_raw(sp)==originraw and counts(sp)['writes']==ow)
  other.evaluate('window.__qaExternalClear()');sp.wait_for_function('()=>window.__oxfordInspection().authority.session.unknown',timeout=15000);ck('actual trusted same-area clear withdraws all source and reports',unknown(sp) and session_raw(sp) is None and counts(sp)['writes']==ow);sc.close()
  stage('actual relevant local clear with denied localStorage getter fails sticky unknown')
  gc=context(browser);gp=page_new(gc);ready(gp);action(gp,'#open');settle(gp);gn=counts(gp)['writes'];gpeer=page_new(gc);ready(gpeer,False);wait_peer(gpeer)
  gp.evaluate("""()=>Object.defineProperty(window,'localStorage',{configurable:true,get(){throw Error('test-only localStorage getter denied')}})""");gpeer.evaluate('window.__qaExternalClear()');gp.wait_for_function('()=>window.__qaEvents.some(e=>e.trusted&&e.local&&e.key===null)',timeout=15000);ck('actual trusted clear while getter denied no cached source or writes',unknown(gp) and session_raw(gp) is None and counts(gp)['writes']==gn);gc.close()
  stage('actual quota preserves only confirmed prior raw then later trusted clear becomes unknown')
  qc=context(browser);qp=page_new(qc);ready(qp);action(qp,'#open');settle(qp);before=session_raw(qp);n=counts(qp)['writes'];qp.evaluate('window.__qaQuota=true');action(qp,'#close',False);qstate=diag(qp);ck('actual quota no source mutation and exact known prior bytes',not qstate['authority']['writer'] and qstate['authority']['session']['raw']==before and counts(qp)['writes']==n and not qstate['poseVisible']);qb=page_new(qc);ready(qb,False);qb.evaluate('window.__qaExternalClear()');qp.wait_for_function('()=>window.__oxfordInspection().authority.session.unknown',timeout=15000);ck('actual postfault clear cached bytes withdrawn',unknown(qp) and session_raw(qp) is None and counts(qp)['writes']==n);qc.close()
  stage('actual malformed UTF16LE forensic, explicit known invalid repair')
  fc=context(browser);fp=page_new(fc);ready(fp);bad='x\x00\ud800\r\n';fp.evaluate('x=>window.__qaExternalSet(x[0],String.fromCharCode(...x[1]))',[KEY,FORENSIC_UNITS])
  forensic_row={'injected':unit_observation(fp),'injectionTransportDiagnostic':transport_diagnostic(fp),'injectionWrites':counts(fp)['writes'],'expectedHex':FORENSIC_BYTES.hex(),'expectedSHA':FORENSIC_SHA};result['forensicCodeUnits']=forensic_row;save()
  ck('actual initially injected malformed exact UTF16 code units',exact_forensic(forensic_row['injected']) and forensic_row['injectionWrites']==0 and units_encoding(FORENSIC_UNITS)==bad.encode('utf-16le','surrogatepass')==FORENSIC_BYTES and sha(FORENSIC_BYTES)==FORENSIC_SHA)
  fp.close();fp=page_new(fc);ready(fp)
  ck('actual invalid source projection withheld and separate repair blocked before forensic',forensic_flags(fp)['invalid'] and fp.locator('#model').is_hidden() and fp.locator('#replace-confirm').is_disabled())
  forensic_row['before']={'numeric':unit_observation(fp,authority=True),'transportDiagnostic':transport_diagnostic(fp),'writes':counts(fp)['writes'],**forensic_flags(fp)};save()
  data=download(fp,'#export-forensic','invalid-raw-utf16le.bin')
  forensic_row['download']={'bytes':len(data),'hex':data.hex(),'sha256':sha(data)}
  forensic_row['after']={'numeric':unit_observation(fp,authority=True),'transportDiagnostic':transport_diagnostic(fp),'writes':counts(fp)['writes'],**forensic_flags(fp)};save()
  ck('actual exact NUL/surrogate/CRLF forensic bytes',data==bad.encode('utf-16le','surrogatepass')==FORENSIC_BYTES and len(data)==10 and sha(data)==FORENSIC_SHA and exact_forensic(forensic_row['before']['numeric'],authority=True) and exact_forensic(forensic_row['after']['numeric'],authority=True))
  ck('actual forensic current raw and authority unchanged without canonical write',forensic_row['before']['numeric']==forensic_row['after']['numeric'] and forensic_row['before']['writes']==forensic_row['after']['writes']==0 and forensic_row['before']['writer'] and forensic_row['after']['writer'] and forensic_row['before']['invalid'] and forensic_row['after']['invalid'] and forensic_row['before']['rawKnown'] and forensic_row['after']['rawKnown'] and not forensic_row['before']['unknown'] and not forensic_row['after']['unknown'] and not forensic_row['before']['oversize'] and not forensic_row['after']['oversize'] and fp.locator('#model').is_hidden() and not fp.locator('#replace-confirm').is_disabled())
  import_bytes(fp,'known-invalid-repair',fixture['reference'].encode());ck('actual explicitly repaired raw and source recovered',session_raw(fp)==fixture['reference'] and diag(fp)['poseVisible']);fc.close()
  stage('actual oversize raw forensic-only source state')
  oc=context(browser);op=page_new(oc);ready(op);huge='x'*256001;op.evaluate('x=>window.__qaExternalSet(x[0],x[1])',[KEY,huge]);op.close();op=page_new(oc);ready(op)
  ck('actual oversize raw known invalid forensic-only without current projection',diag(op)['authority']['session']['oversize'] and op.locator('#model').is_hidden() and op.locator('#replace-confirm').is_disabled());hugefile=download(op,'#export-forensic','oversize-raw-utf16le.bin');ck('actual oversize forensic exact no repair',hugefile==huge.encode('utf-16le') and op.locator('#replace-confirm').is_disabled() and session_raw(op)==huge and counts(op)['writes']==0);oc.close()
  stage('actual async trusted replacement consent stale raw refuses file')
  ac=context(browser);ap=page_new(ac);ready(ap);import_bytes(ap,'stale-baseline',fixture['reference'].encode());n=counts(ap)['writes']
  stale_row=file_attempt(ap,'stale',fixture['synthetic'].encode(),'stale native',expected=False,drift=fixture['partial'])
  ck('actual native stale file processed before own diagnostic with external exact bytes',stale_row['preselection']['raw']==fixture['partial'] and stale_row['preselection']['writes']==n and stale_row['postPassive']['raw']==fixture['partial'] and stale_row['postPassive']['writes']==n and not stale_row['postPassive']['consent'] and stale_row['postPassive']['status']!=stale_row['preselection']['status'] and stale_row['postPassive']['status']!='Exact validated virtual session restored.')
  ap.wait_for_function('()=>window.__oxfordInspection().authority.session.unknown',timeout=15000)
  ck('actual stale async replacement no overwrite or adoption',unknown(ap) and session_raw(ap)==fixture['partial'] and counts(ap)['writes']==n);ac.close()
  stage('actual narrow ordinary page both themes, original source macros and native section')
  nc=context(browser,{'width':390,'height':844});np=page_new(nc);ready(np);nraw=session_raw(np);nw=counts(np)['writes']
  for theme in ['light','dark']:
   if theme=='dark':click(np,'#theme')
   set_view(np,'overall');narrow_entry_wheel(np,theme);metric_proof(np,result['screens'][-1]);click(np,'#focus');np.wait_for_function('()=>document.body.dataset.modelFocus==="true"');shot(np,'narrow-focus-'+theme+'.png');metric_proof(np,result['screens'][-1])
   for k in ['lock','console','wafer']:
    set_view(np,k);shot(np,'narrow-'+k+'-'+theme+'.png');metric_proof(np,result['screens'][-1],False)
   set_view(np,'overall');click(np,'#focus')
  ck('actual both theme/narrow source inspections do not change canonical raw',session_raw(np)==nraw and counts(np)['writes']==nw)
  import_bytes(np,'narrow-reference',fixture['reference'].encode());click(np,'#theme');evaluation(np,'narrow-light-reference',(190,56,88.5,'in-domain'));display_proof(np,'narrow-light-reference');click(np,'#theme');evaluation(np,'narrow-dark-reference',(190,56,88.5,'in-domain'));display_proof(np,'narrow-dark-reference')
  nc.close();verify_screens()
  stage('actual shared themed queued redraw and exact same-tab raw drift before notification')
  tc=context(browser);tp=page_new(tc);ready(tp);action(tp,'#open');settle(tp);old_theme_raw=session_raw(tp);old_theme_writes=counts(tp)['writes'];tp.locator('#theme').scroll_into_view_if_needed()
  tp.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
  ident=tp.evaluate('window.__qaInstallStationBoundaryWitness()')
  theme_row={'oldRawSHA256':sha(old_theme_raw.encode()),'externalRawSHA256':sha(fixture['partial'].encode()),'stationBoundaryIdentity':ident,'notes':'Passive evidence of actual existing shared themed renderer callback, station boundary and underlying invocation; not a screenshot or composed pixel assertion.'};result['actualSharedThemeRedraw']=theme_row;save()
  ck('actual attached station boundary observer identity and genuine preceding frame',ident['actualThemeAttach'] and ident['sceneUUID'] and ident['cameraUUID'] and ident['sourceUUID'] and ident['sequence']>0 and 'currentForDisplay()' in ident['guardSource'] and 'attachedRender(s,c)' in ident['guardSource'])
  # A valid normal theme transition really executes the original deferred
  # callback and one underlying attached draw. Restore light normally too
  # before reproducing the exact former drift race; no synthetic render.
  theme_row['healthy']=[]
  for expected_theme in ['dark','light']:
   stage('actual healthy original shared deferred callback '+expected_theme)
   reset_theme_witness(tp);click(tp,'#theme');wait_actual_theme_callback(tp)
   valid=theme_observation(tp);pairs=healthy_theme_pairs(valid,ident,old_theme_raw,old_theme_writes);theme_row['healthy'].append({'theme':expected_theme,'actual':valid,'positivePairs':pairs});save()
   ck('actual healthy attached shared deferred callback one exact native draw '+expected_theme,bool(pairs) and len(pairs)==len(valid['callbacks']) and valid['raw']==old_theme_raw and valid['writes']==old_theme_writes and valid['held']==[KEY] and valid['passive']['theme']==expected_theme and valid['passive']['sourceVisible'] and valid['passive']['canvasVisible'] and exact_attached_source(valid['passive'],ident))
  stage('actual attached source baseline immediately before shared deferred stale race')
  theme_baseline=tp.evaluate("""async k=>{const authority=window.__oxfordInspection().authority,locks=await navigator.locks.query(),f=window.__qaActualFrame,source=f?.scene.getObjectByName('Original Oxford PlasmaLab System 100 ICP180 04-02'),canvas=document.querySelector('#model');return {writer:authority.writer,held:locks.held.filter(x=>x.name===k).map(x=>x.name),sequence:f?.sequence??null,actualThemeAttach:canvas.hasAttribute('data-bts-3d'),sceneUUID:f?.scene?.uuid??null,cameraUUID:f?.camera?.uuid??null,sourceUUID:source?.uuid??null,sourceVisible:!!source?.visible,canvasVisible:!canvas.hidden,boundIDs:['Authored teaching display','Wafer 100mm'].map(k=>source?.getObjectByName(k)?.uuid??null),raw:window.__qaPeek(k),theme:document.documentElement.dataset.theme}}""",KEY)
  theme_row['baseline']=theme_baseline;save()
  ck('actual attached genuine original same-wafer source baseline before shared-theme drift',isinstance(theme_baseline['sequence'],int) and theme_baseline['sequence']>0 and theme_baseline['actualThemeAttach'] and theme_baseline['writer'] and theme_baseline['held']==[KEY] and exact_attached_source(theme_baseline,ident) and theme_baseline['sourceVisible'] and theme_baseline['canvasVisible'] and theme_baseline['boundIDs']==ident['boundIDs'] and theme_baseline['raw']==old_theme_raw and theme_baseline['theme']=='light')
  reset_theme_witness(tp)
  tp.evaluate("""a=>{window.addEventListener('bts:viewer-theme',()=>queueMicrotask(()=>{const f=window.__qaActualFrame,source=f?.scene.getObjectByName('Original Oxford PlasmaLab System 100 ICP180 04-02');window.__qaExternalSet(a[0],a[1]);window.__qaThemeDrift={sequence:window.__qaRenderSequence,sceneUUID:f?.scene?.uuid??null,cameraUUID:f?.camera?.uuid??null,sourceUUID:source?.uuid??null,sourceVisible:!!source?.visible,canvasVisible:!document.querySelector('#model').hidden,raw:window.__qaPeek(a[0]),theme:document.documentElement.dataset.theme}}),{once:true})}""",[KEY,fixture['partial']])
  stage('actual original shared queued callback reaches live station boundary after external raw drift')
  click(tp,'#theme');tp.wait_for_function('()=>!!window.__qaThemeDrift',timeout=15000)
  wait_actual_theme_callback(tp)
  # Actual passive evidence first, without invoking the product diagnostic
  # getter. A refused original callback must be positively identified even
  # though its native renderer sequence correctly does NOT increase.
  theme_evidence=theme_observation(tp);pairs=stale_theme_pairs(theme_evidence,ident,fixture['partial'],old_theme_writes)
  observed_stale=[x for x in theme_evidence['witnesses'] if x['sequence']>theme_evidence['drift']['sequence'] and x['raw']==fixture['partial'] and x['sourceVisible'] and x['canvasVisible']]
  postdrift=[x for x in theme_evidence['witnesses'] if x['sequence']>theme_evidence['drift']['sequence']]
  theme_row.update(beforeGetter=theme_evidence,observedStaleVisibleDraws=observed_stale,actualDeferredThemeCallbackRefusals=pairs,actualPostDriftRenderWitnesses=postdrift);save()
  ck('actual same-tab theme drift exact external raw and no own write',theme_evidence['drift']['raw']==fixture['partial'] and exact_attached_source(theme_evidence['drift'],ident) and theme_evidence['drift']['theme']=='dark' and session_raw(tp)==fixture['partial'] and theme_evidence['writes']==old_theme_writes)
  ck('actual original shared deferred callback executed genuine post-drift station boundary refusal (otherwise inconclusive)',bool(pairs) and len(pairs)==len(theme_evidence['callbacks']) and theme_evidence['drift']['sourceVisible'] and theme_evidence['drift']['canvasVisible'] and theme_evidence['afterSequence']==theme_evidence['drift']['sequence'] and not postdrift)
  ck('actual deferred shared theme redraw never paints stale visible original selection',not observed_stale)
  # Real lease release and UI/source withdrawal must be observed without a
  # diagnostic getter first. No current/inspection guard is called by QA.
  unlock(tp);before_diagnosis=theme_observation(tp);theme_row['afterLeaseBeforeGetter']=before_diagnosis;save()
  passive=before_diagnosis['passive']
  ck('actual shared theme boundary withdrew original source labels and chart and monitor and lease before own getter',before_diagnosis['held']==[] and before_diagnosis['raw']==fixture['partial'] and before_diagnosis['writes']==old_theme_writes and before_diagnosis['afterSequence']==theme_evidence['drift']['sequence'] and exact_attached_source(passive,ident) and not any(passive[k] for k in ['sourceVisible','canvasVisible','labelsVisible','sliceVisible','monitorVisible']) and passive['reportDisabled'] and passive['rawExportDisabled'] and passive['rows']==passive['nodes']==passive['edits']==0)
  ck('actual getter after real theme callback sticky unknown no adoption',unknown(tp) and session_raw(tp)==fixture['partial'] and counts(tp)['writes']==old_theme_writes);tc.close()
  ck('all actual canonical browser evidence counts',len(browser_index['portable'])==10 and len(browser_index['peers'])==20 and len(browser_index['imports'])==10 and len(browser_index['operator'])>=15 and len(browser_index['reports'])==4)
  ck('actual no uncaught application errors',not result['errors']);ck('actual loopback only HTTP(S)',not result['externalRequests']);ck('actual no request failures or application warning observations',not result['requestFailures'] and not result['warnings'])
  failures=[x for x in result['requests'] if x['status']>=400 and urlsplit(x['url']).path!='/favicon.ico'];result['httpFailures']=[x for x in result['requests'] if x['status']>=400];save();ck('actual no failed required HTTP resource',not failures);ck('evidence serialization preserves finite typed observations without anomalies',not result['serializationAnomalies'])
  browser.close();stage('complete');save()
except Exception as e:
 result['failure']={'type':type(e).__name__,'error':str(e),'traceback':traceback.format_exc()};save();raise
finally:
 overrides.clear();server.shutdown()
