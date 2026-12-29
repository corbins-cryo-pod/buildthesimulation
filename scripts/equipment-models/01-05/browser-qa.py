"""Actual isolated standard production-dist Neural data analysis console evidence. Synthetic fixture only."""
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
CURRENT='/equipment-prototypes/01-05/current/';ENTRY=CURRENT+'index.html?evidence=1';KEY='bts.instrument.01-05.analysis-synthetic.v1'
SOURCES={"geometry":["/equipment/01-05/analysis-console.glb",38408,"1f294e70220442e90522edb3c17efa4d67ab86c694f1234d61492411ba5b186c"],"solver":["/equipment/01-05/analysis.mjs",6142,"ae0b83f0d86a1afe40fd6090eaa59609a41171d1fcc9098a901e4cda26ac1573"],"recording":["/equipment/01-05/example-recording.json",1729,"3ad34b7eb63c36cffd2fb77616763be78ab3859dece220c3215ea4f104c06aec"],"example":["/equipment/01-05/example-result.json",3798,"24ca0ef93ef333809a0507cda6468ef650ff6cf6ffb664f47fe7f89229fd8c28"],"reference":["/equipment/01-05/reference-plan.json",868,"2d138cc7abc60f2b7ba356c95a66c30fc921f36ed71250d8640060cd97577339"],"manifest":["/equipment/01-05/vr-station.json",2029,"ddcc9f8b11b90059c04b555e95ce27a5b321824aceb7d730da9907396f5643ab"],"verification":["/equipment/01-05/verification.json",2594,"fb42d5d765d0d6b3bf0bf73820a44e84daa53d65edd876f816a4b4e7c470fdfe"],"references":["/equipment/01-05/references.json",1076,"e369282cf35a186b45ed5b3112c6f83e82d2b0ecb36c407acea44f44f0ca37c3"]}
PROGRAM=['app.mjs?viewer-theme=1','identity.mjs','state.mjs','controller.mjs','rig.mjs','labels.mjs','display.mjs','station.css']
FLAGS=['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--force-device-scale-factor=1']
METRIC=['metric-'+x+'.png' for x in ['front','rear','left','right','overall']]
MACROS=['macro-'+x+'.png' for x in ['screens','controls','primary','side']]
NARROW_MODEL=['narrow-'+x+'-'+t+'.png' for t in ['light','dark'] for x in ['top','entry','focus','controls','primary','side']]
DISPLAY_NAMES=['desktop-ref20','desktop-ref21','narrow-light-ref20','narrow-light-ref21','narrow-dark-ref20','narrow-dark-ref21']
DISPLAY=['display-'+x+'-'+map+'.png' for x in DISPLAY_NAMES for map in ['raster','waveform']]
LINKED=['linked-desktop-'+l+'-'+m+'.png' for l in ['ref20','ref21'] for m in ['primary','side']]
REQUIRED=METRIC+MACROS+NARROW_MODEL+DISPLAY+LINKED
LABEL_NAMES={'raster_live_display':'Raster screen','waveform_live_display':'Waveform screen','Trigger_wheel':'Trigger wheel','Run_analysis_button':'Run key','Reset_button':'Reset key','Keyboard_frame':'Keyboard (static)','Workstation_CPU':'CPU (static)','ConsoleTop_1100x620':'Console top'}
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
result={'scope':'actual isolated standard production dist; original fixed synthetic fixture, not published/native/physical or measured','checks':[],'requests':[],'requestFailures':[],'externalRequests':[],'errors':[],'warnings':[],'screens':[],'captureFailures':[],'rayHits':[],'rawRecords':[],'downloads':[],'serializationAnomalies':[],'labelChecks':[],'displayProofs':[],'waitingStage':'initial','physicalHeadset':False,'nativePalace':False,'hardwareConnected':False,'authenticTissue':False,'realAcquisition':False,'spikeSorting':False,'NWBCompatible':False,'serviceConnected':False,'measuredBiology':False,'headfulRequested':args.headful,'requestedArguments':FLAGS}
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
def diag(page):return page.evaluate('window.__analysisConsoleInspection?.()')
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
 const K='bts.instrument.01-05.analysis-synthetic.v1',area=window.localStorage,origGet=Storage.prototype.getItem,origSet=Storage.prototype.setItem,origClear=Storage.prototype.clear;
 window.__qaReads=0;window.__qaWrites=0;window.__qaAttempts=0;window.__qaEvents=[];window.__qaQuota=false;window.__qaDenyRead=DENY_START_TOKEN;
 window.__qaPeek=k=>origGet.call(area,k);window.__qaExternalSet=(k,v)=>origSet.call(area,k,v);window.__qaExternalClear=()=>origClear.call(area);
 Storage.prototype.getItem=function(k){if(this===area&&k===K){window.__qaReads++;if(window.__qaDenyRead)throw Error('test-only read denial')}return origGet.call(this,k)};
 Storage.prototype.setItem=function(k,v){if(this===area&&k===K){window.__qaAttempts++;if(window.__qaQuota)throw new DOMException('test-only quota','QuotaExceededError');const ret=origSet.call(this,k,v);window.__qaWrites++;return ret}return origSet.call(this,k,v)};
 window.__qaSuppressStorage=false;window.__qaGLEvents=[];window.__qaBlobModules=[];
 window.__qaOperatorEvents=[];for(const type of ['pointerdown','pointerup','click','change','input'])document.addEventListener(type,e=>{if(['model','raster-map','waveform-map','trigger-select','run','reset','raster','waveform','recover'].includes(e.target.id))window.__qaOperatorEvents.push({type,trusted:e.isTrusted,id:e.target.id,value:e.target.value??null,x:e.clientX??null,y:e.clientY??null,raw:origGet.call(area,K),writes:window.__qaWrites})},true);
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
   observedRenderers.add(r);window.__qaAttachedRenderer=r;const actualRender=r.render.bind(r);r.render=(scene,camera)=>{const source=scene.getObjectByName('Original BTS-ANALYSIS Mk I 01-05'),witness=window.__qaTrackRenderWitness?{callbackId:window.__qaActiveThemeCallback,raw:origGet.call(area,K),sceneUUID:scene.uuid,cameraUUID:camera.uuid,sourceUUID:source?.uuid??null,sourceVisible:!!source?.visible,canvasVisible:!r.domElement.hidden,screenIDs:['raster_live_display','waveform_live_display'].map(k=>source?.getObjectByName(k)?.uuid??null)}:null;const result=actualRender(scene,camera);window.__qaActualFrame={scene,camera,sequence:++window.__qaRenderSequence};if(witness){window.__qaRenderWitnesses.push({...witness,sequence:window.__qaRenderSequence});if(window.__qaRenderWitnesses.length>80)window.__qaRenderWitnesses.shift()}return result};
  }return r}})}
 });
 // Install an outer passive observer AFTER the actual corrected station
 // constructor has wrapped the attached renderer. It merely calls that
 // exact existing method once with the same receiver/arguments and records
 // the actual return/raw/read/write/visibility/inner sequence before/after.
 // It never calls render itself, never grants access, never resets state.
 window.__qaInstallStationBoundaryWitness=()=>{const r=window.__qaAttachedRenderer,f=window.__qaActualFrame,station=r?.render;if(!r||!f||r.domElement!==document.querySelector('#model')||typeof station!=='function')throw Error('Actual attached station renderer missing');const guardSource=Function.prototype.toString.call(station);
  if(!guardSource.includes('currentForDisplay()')||!guardSource.includes('attachedRender(s,c)')||!guardSource.includes('drawing||instance!==renderer'))throw Error('Actual station draw boundary missing');
  const capture=(s,c)=>{const src=s.getObjectByName('Original BTS-ANALYSIS Mk I 01-05'),last=window.__qaActualFrame;return {sequence:window.__qaRenderSequence,raw:origGet.call(area,K),reads:window.__qaReads,writes:window.__qaWrites,sceneUUID:s.uuid,cameraUUID:c.uuid,sourceUUID:src?.uuid??null,sameScene:s===last?.scene,sameCamera:c===last?.camera,sourceVisible:!!src?.visible,canvasVisible:!r.domElement.hidden,labelsVisible:!document.querySelector('#labels').hidden,sliceVisible:!document.querySelector('#raster-map').hidden,sideVisible:!document.querySelector('#waveform-map').hidden,screenIDs:['raster_live_display','waveform_live_display'].map(k=>src?.getObjectByName(k)?.uuid??null)}};
  r.render=function(s,c){if(!window.__qaTrackRenderWitness)return station.call(this,s,c);const w={callbackId:window.__qaActiveThemeCallback,receiverIsRenderer:this===r,before:capture(s,c),returned:null,thrown:null};try{const out=station.call(this,s,c);w.returned=out??null;return out}catch(err){w.thrown=String(err);throw err}finally{w.after=capture(s,c);window.__qaBoundaryWitnesses.push(w);if(window.__qaBoundaryWitnesses.length>80)window.__qaBoundaryWitnesses.shift()}};
  return {guardSource,actualThemeAttach:r.domElement.hasAttribute('data-bts-3d'),sceneUUID:f.scene.uuid,cameraUUID:f.camera.uuid,sourceUUID:f.scene.getObjectByName('Original BTS-ANALYSIS Mk I 01-05')?.uuid??null,screenIDs:['raster_live_display','waveform_live_display'].map(k=>f.scene.getObjectByName(k)?.uuid??null),sequence:f.sequence}
 };
 // Passive actual monitor canvas draw calls, TextMetrics and source stroke paths.
 const C=CanvasRenderingContext2D.prototype,nativeRect=C.fillRect,nativeText=C.fillText,nativeArc=C.arc,nativeBegin=C.beginPath,nativeMove=C.moveTo,nativeLine=C.lineTo,nativeStroke=C.stroke,nativeFill=C.fill;
 window.__qaMonitorFrames={};window.__qaMonitorSeq=0;
 const monitors=['raster-map','waveform-map'],paths=new WeakMap(),frame=ctx=>window.__qaMonitorFrames[ctx.canvas.id];
 C.fillRect=function(x,y,w,h){const id=this.canvas.id;if(monitors.includes(id)){const m=this.getTransform();if(x===0&&y===0&&w*m.a===this.canvas.width&&h*m.d===this.canvas.height)window.__qaMonitorFrames[id]={sequence:++window.__qaMonitorSeq,backing:[this.canvas.width,this.canvas.height],logical:[w,h],matrix:[m.a,m.b,m.c,m.d,m.e,m.f],background:this.fillStyle,texts:[],rects:[],arcs:[],strokes:[],fills:[]};const f=frame(this);if(f)f.rects.push({x,y,w,h,color:this.fillStyle,alpha:this.globalAlpha})}return nativeRect.apply(this,arguments)};
 C.fillText=function(t,x,y){const f=frame(this);if(f){const m=this.measureText(t);f.texts.push({text:String(t),x,y,font:this.font,align:this.textAlign,baseline:this.textBaseline,ink:this.fillStyle,metrics:{width:m.width,left:m.actualBoundingBoxLeft,right:m.actualBoundingBoxRight,ascent:m.actualBoundingBoxAscent,descent:m.actualBoundingBoxDescent}})}return nativeText.apply(this,arguments)};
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
 p.wait_for_function('()=>window.__analysisConsoleInspection?.().ready===true && !!window.__analysisConsoleInspection().authority',timeout=45000)
 if writer:p.wait_for_function('()=>window.__analysisConsoleInspection().authority.writer===true',timeout=45000)
def click(p,sel):p.locator(sel).click(timeout=15000)
def action(p,sel,accepted=True):
 before=session_raw(p);click(p,sel);after=session_raw(p);ck('trusted accessible '+sel,(after!=before)==accepted);return after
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
 obs=p.evaluate("""a=>{const measure=v=>v===null?null:{length:v.length,units:Array.from({length:v.length},(_,i)=>v.charCodeAt(i))};return {storage:measure(window.__qaPeek(a[0])),authority:a[1]?measure(window.__analysisConsoleInspection().authority.session.raw):undefined}}""",[KEY,authority])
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
 return p.evaluate("""()=>{const a=window.__analysisConsoleInspection().authority,s=a.session,raw=s.raw;if(raw!==String.fromCharCode(120,0,55296,13,10))throw Error('Malformed repair authority raw differs from exact code-unit sentinel');return {...a,session:{...s,raw:null,rawTransportOmittedForExactNumericWitness:true,forensicUnits:Array.from({length:raw.length},(_,i)=>raw.charCodeAt(i))}}}""")
def forensic_flags(p):
 return p.evaluate("""()=>{const a=window.__analysisConsoleInspection().authority,s=a.session;return {writer:a.writer,invalid:s.invalid,rawKnown:s.rawKnown,unknown:s.unknown,oversize:s.oversize}}""")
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
 d=diag(p);return d['authority']['session']['unknown'] and not d['authority']['writer'] and d['authority']['session']['raw'] is None and d['authority']['session']['snapshot'] is None and not d['poseVisible'] and d['actual'] is None and not d['maps']['visible'] and all(p.locator('#'+k).is_hidden() for k in ['model','raster-map','waveform-map','labels']) and all(p.locator('#'+k+' tr').count()==0 for k in ['events','means']) and all(p.locator('#'+k).is_disabled() for k in ['report-json','export-raw','export-forensic','lease']) and d['lastRay'] is None and d['lastAction'] is None and d['displayProof'] is None
def unlock(p):p.wait_for_function('async k=>!(await navigator.locks.query()).held.some(x=>x.name===k)',arg=KEY,timeout=15000)
def lose(p):
 p.evaluate("""()=>{const gl=document.querySelector('#model').getContext('webgl2'),e=gl.getExtension('WEBGL_lose_context');if(!e)throw Error('Actual loss extension missing');window.__qaLoss=e;e.loseContext()}""")
 p.wait_for_function('()=>document.querySelector("#model").getContext("webgl2").isContextLost()&&!window.__analysisConsoleInspection().authority.writer&&window.__qaGLEvents.some(e=>e.type==="webglcontextlost"&&e.trusted&&e.actualLost)',timeout=20000)
def restore(p,known=True):
 p.evaluate('()=>window.__qaLoss.restoreContext()')
 p.wait_for_function('()=>!document.querySelector("#model").getContext("webgl2").isContextLost()&&window.__qaGLEvents.some(e=>e.type==="webglcontextrestored"&&e.trusted&&!e.actualLost)',timeout=30000)
 if known:p.wait_for_function('()=>window.__analysisConsoleInspection().authority.healthy',timeout=15000)
 else:p.wait_for_function('()=>window.__analysisConsoleInspection().authority.session.unknown',timeout=15000)
def wait_writer(p):p.wait_for_function('()=>window.__analysisConsoleInspection().authority.writer',timeout=20000)
def wait_peer(p):p.wait_for_function('()=>window.__analysisConsoleInspection().authority.healthy&&!window.__analysisConsoleInspection().authority.waiting',timeout=20000)
def source_bytes(page,url,expected):
 responses=response_objects.get((page,origin+url),[]);assert responses,'Required exact response absent: '+url
 resp=responses[-1];body=resp.body()
 with urlopen(origin+url) as r:refetch=r.read();status=r.status
 disk=(args.public/urlsplit(url).path.lstrip('/')).read_bytes()
 row={'url':resp.url,'status':resp.status,'refetchStatus':status,'browserBytes':len(body),'browserSHA256':sha(body),'refetchSHA256':sha(refetch),'diskSHA256':sha(disk)}
 result.setdefault('resourceIdentity',[]).append(row);save();ck('actual browser/refetch/disk resource exact '+url,resp.status==200 and status==200 and body==refetch==disk==expected)
 return body
def actual_label_dom(p):
 return p.evaluate("""()=>{const d=window.__analysisConsoleInspection(),c=document.querySelector('#model'),layer=document.querySelector('#labels'),r=c.getBoundingClientRect(),relative=e=>{const b=e.getBoundingClientRect();return {left:b.left-r.left,top:b.top-r.top,right:b.right-r.left,bottom:b.bottom-r.top}},pointer=e=>getComputedStyle(e).pointerEvents;return {hidden:layer.hidden,layout:d.labelLayout,targets:d.targets,visible:[...layer.querySelectorAll('span:not([hidden])')].map(e=>({kind:e.dataset.anchor,text:e.textContent,...relative(e),pointer:pointer(e),visible:!!e.getClientRects().length})),reserved:[relative(document.querySelector('#view-caption')),relative(document.querySelector('#metric-bar'))],layerPointer:pointer(layer),svgPointer:pointer(layer.querySelector('svg')),lines:[...layer.querySelectorAll('line')].map(e=>({x1:Number(e.getAttribute('x1')),y1:Number(e.getAttribute('y1')),x2:Number(e.getAttribute('x2')),y2:Number(e.getAttribute('y2')),pointer:pointer(e)})),hitElements:Object.entries(d.targets).map(([kind,t])=>({kind,element:document.elementFromPoint(t.x,t.y)===c,within:t.x>=0&&t.y>=0&&t.x<innerWidth&&t.y<innerHeight}))}} """)
def rectangles_overlap(a,b,gap=0):return a['left']<b['right']+gap and a['right']+gap>b['left'] and a['top']<b['bottom']+gap and a['bottom']+gap>b['top']
def centroid_rect(x,y,pad=4):return {'left':x-pad,'right':x+pad,'top':y-pad,'bottom':y+pad}
def rect_equal(a,b):return all(abs(a[k]-b[k])<.02 for k in ['left','top','right','bottom'])
def label_proof(row):
 name=row['file'];data=row['labels'];layout=data['layout'];visible=data['visible'];targets=data['targets'];box=row['layout']['canvas']
 assert layout is not None,name
 focus={'primary':'raster_live_display','side':'waveform_live_display'}.get(row['camera']['view']);expected=[k for k in targets if k in LABEL_NAMES and (not focus or k==focus)]
 kinds=[x['kind'] for x in visible];eligible=layout['eligible'];placements=layout['placements'];omitted=layout['omitted']
 result['labelChecks'].append({'file':name,'actualDOM':data,'expectedEligible':expected});save()
 ck('actual eligible labels consistently placed or explicitly omitted '+name,not data['hidden'] and set(eligible)==set(expected) and set(kinds)==set(x['kind'] for x in placements) and set(kinds).isdisjoint(omitted) and set(kinds+omitted)==set(eligible))
 ck('actual labels within viewport, correct source names '+name,all(x['visible'] and x['text']==LABEL_NAMES[x['kind']] and 0<=x['left']<=x['right']<=box['width'] and 0<=x['top']<=x['bottom']<=box['height'] and rect_equal(x,next(z for z in layout['visible'] if z['kind']==x['kind'])) for x in visible))
 ck('actual visible source label bounds disjoint and protected '+name,all(not rectangles_overlap(a,b,3) for i,a in enumerate(visible) for b in visible[:i]) and all(not rectangles_overlap(a,b,3) for a in visible for b in data['reserved']+layout['protectedRects']) and all(not rectangles_overlap(a,centroid_rect(targets[k]['localX'],targets[k]['localY']),3) for a in visible for k in eligible))
 ck('actual label pointer transparency and genuine anchors '+name,data['layerPointer']==data['svgPointer']=='none' and all(x['pointer']=='none' for x in visible+data['lines']) and all(x['element'] for x in data['hitElements'] if x['within'] and x['kind'] in eligible))
 if focus:ck('actual macro source identity not obscured '+name,kinds==[focus] and not omitted and layout['featureBounds'] and not data['lines'] and not rectangles_overlap(visible[0],layout['featureBounds'],3))
 elif row['camera']['view']=='controls':ck('actual three operator controls retain distinct labels '+name,{'Trigger_wheel','Run_analysis_button','Reset_button'}.issubset(kinds) and all(x['element'] for x in data['hitElements'] if x['kind'] in ('Trigger_wheel','Run_analysis_button','Reset_button') and x['within']))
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
 return p.evaluate("""async k=>{const f=window.__qaActualFrame,src=f?.scene.getObjectByName('Original BTS-ANALYSIS Mk I 01-05'),q=id=>document.querySelector(id);return {drift:window.__qaThemeDrift,witnesses:window.__qaRenderWitnesses,boundary:window.__qaBoundaryWitnesses,callbacks:window.__qaThemeRAF,afterSequence:window.__qaRenderSequence,raw:window.__qaPeek(k),writes:window.__qaWrites,held:(await navigator.locks.query()).held.filter(x=>x.name===k).map(x=>x.name),passive:{sceneUUID:f?.scene?.uuid??null,cameraUUID:f?.camera?.uuid??null,sourceUUID:src?.uuid??null,sourceVisible:!!src?.visible,canvasVisible:!q('#model').hidden,labelsVisible:!q('#labels').hidden,sliceVisible:!q('#raster-map').hidden,sideVisible:!q('#waveform-map').hidden,reportDisabled:q('#report-json').disabled,rawExportDisabled:q('#export-raw').disabled,rows:q('#events').children.length,nodes:q('#means').children.length,edits:0,theme:document.documentElement.dataset.theme}}}""",KEY)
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
  if b['receiverIsRenderer'] and b['returned'] is True and b['thrown'] is None and x['sequence']==cb['sequenceBefore'] and y['sequence']==cb['sequenceAfter'] and v['sequence']==cb['sequenceAfter'] and all(exact_attached_source(z,ident) and z['raw']==raw and z['sourceVisible'] and z['canvasVisible'] and z['screenIDs']==ident['screenIDs'] for z in [x,y,v]) and x['sameScene'] and x['sameCamera'] and y['sameScene'] and y['sameCamera'] and x['writes']==y['writes']==writes and y['reads']==x['reads']+1:pairs.append({'callback':cb,'boundary':b,'underlying':v})
 return pairs
def stale_theme_pairs(obs,ident,raw,writes):
 pairs=[];drift=obs['drift']
 for cb in obs['callbacks']:
  if not callback_exact_source(cb) or cb['scheduledSequence']>drift['sequence'] or cb['sequenceBefore']<drift['sequence'] or cb['sequenceAfter']!=cb['sequenceBefore'] or cb['rawBefore']!=raw or cb['rawAfter']!=raw:continue
  bounds=[b for b in obs['boundary'] if b['callbackId']==cb['id']]
  actual=[v for v in obs['witnesses'] if v['callbackId']==cb['id']]
  if len(bounds)!=1 or actual:continue
  b=bounds[0];x=b['before'];y=b['after']
  if b['receiverIsRenderer'] and b['returned'] is False and b['thrown'] is None and x['sequence']==cb['sequenceBefore'] and y['sequence']==cb['sequenceAfter'] and all(exact_attached_source(z,ident) and z['raw']==raw and z['sameScene'] and z['sameCamera'] and z['writes']==writes for z in [x,y]) and x['sourceVisible'] and x['canvasVisible'] and x['screenIDs']==ident['screenIDs'] and y['reads']==x['reads']+1 and not any(y[k] for k in ['sourceVisible','canvasVisible','labelsVisible','sliceVisible','sideVisible']):pairs.append({'callback':cb,'boundary':b})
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
   canonical=p.evaluate('()=>JSON.stringify(window.__analysisConsoleInspection().authority.session.record)')
   result['screens'].append({'file':name,'format':im.format,'width':im.width,'height':im.height,'sha256':sha((args.out/name).read_bytes()),'camera':d['camera'],'canvas':d['canvas'],'selected':d['authority']['session']['snapshot']['triggerId'],'theme':d['theme'],'poseVisible':d['poseVisible'],'layout':layout,'labels':actual_label_dom(p) if capture_labels else None,'actualFullViewportPng':True,'canonical':canonical});im.verify();save()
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

def actual_source(p,prior=None):
 d=diag(p);a=d['actual'];s=d['authority']['session']['snapshot'];assert a is not None and s is not None
 row={'actual':a,'snapshot':s,'display':d['displayProof'],'maps':d['maps']};result.setdefault('sourcePoses',[]).append(row);save()
 ck('actual exact original source topology and same two physical canvas bindings',a['sourceMeshes']==107 and len(a['sourceTransforms'])==107 and a['textureBindings'] and len(set(a['screenUUIDs'].values()))==2 and a['sourceVisible'] and d['maps']['visible'] and all(v>0 for k in ['raster','waveform'] for v in d['maps'][k]) and d['displayProof']['revision']==s['revision'])
 ck('actual exact source metric anchors and dimensions',all(abs(a['screenWorld'][k][i]-v[i])<1e-7 for k,v in {'raster_live_display':[-.224,1.217,-.197],'waveform_live_display':[.224,1.217,-.197]}.items() for i in range(3)) and all(abs(a['originalDimensions'][k][i]-v[i])<1e-7 for k,v in {'ConsoleTop_1100x620':[1.1,.031,.62],'Raster_screen':[.377,.215,.003],'Waveform_screen':[.377,.215,.003],'Run_analysis_button':[.061,.016,.044],'Reset_button':[.025,.011,.024]}.items() for i in range(3)))
 if prior is not None:
  static=lambda x:[m for m in x['sourceTransforms'] if m['name'] not in ('Trigger_wheel','Trigger_mark')]
  wk=a['wheel'];pk=prior['wheel'];ang=s['triggerId']=='sync-21';expected=[.366,.988,.138] if ang else [.364,.988,.106]
  ck('actual source UUIDs/static transforms exact and rigid authored marker rotation',a['sourceUUID']==prior['sourceUUID'] and a['screenUUIDs']==prior['screenUUIDs'] and a['screenWorld']==prior['screenWorld'] and static(a)==static(prior) and wk['uuid']==pk['uuid'] and wk['markerUUID']==pk['markerUUID'] and abs(wk['relativeRadius']-pk['relativeRadius'])<1e-10 and all(abs(x-y)<1e-9 for x,y in zip(wk['marker'],expected)) and all(abs(x-y)<1e-9 for x,y in zip(wk['quaternion'],[0,1,0,0] if ang else [0,0,0,1])))
 return a
def strict_action(p,selector,event,name):
 before=session_raw(p);n=counts(p)['writes'];old=snapshot(p);offset=p.evaluate('window.__qaOperatorEvents.length');click(p,selector);after=session_raw(p);new=snapshot(p);events=p.evaluate('n=>window.__qaOperatorEvents.slice(n)',offset)
 r={'name':name,'selector':selector,'before':before,'after':after,'beforeSnapshot':old,'afterSnapshot':new,'writes':[n,counts(p)['writes']],'events':events};result.setdefault('operatorEvidence',[]).append(r);save()
 ck('actual trusted accessible exact action '+name,after!=before and new['revision']==old['revision']+1 and counts(p)['writes']==n+1 and json.loads(after)['events']==(json.loads(before)['events'] if before is not None else [])+[event] and any(e['trusted'] and e['type']=='click' and e['id']==selector[1:] for e in events));retain(p,name);return new
def native_trigger(p,id,name):
 before=session_raw(p);n=counts(p)['writes'];old=snapshot(p);off=p.evaluate('window.__qaOperatorEvents.length');select=p.locator('#trigger-select');select.focus();select.press('ArrowDown' if id=='sync-21' else 'ArrowUp');after=session_raw(p);new=snapshot(p);events=p.evaluate('n=>window.__qaOperatorEvents.slice(n)',off)
 row={'name':name,'before':before,'after':after,'writes':[n,counts(p)['writes']],'events':events,'actualValue':select.input_value(),'snapshot':new};result.setdefault('operatorEvidence',[]).append(row);save()
 ck('actual native keyboard reference selector '+name,row['actualValue']==id and new['triggerId']==id and new['resultRevision'] is None and new['revision']==old['revision']+1 and counts(p)['writes']==n+1 and json.loads(after)['events']==(json.loads(before)['events'] if before else [])+[{'type':'trigger','id':id}] and any(e['trusted'] and e['id']=='trigger-select' and e['type']=='change' and e['value']==id for e in events));retain(p,name);return new
def source_ray(p,kind,name,event):
 view={'raster_live_display':'primary','waveform_live_display':'side'}.get(kind,'controls');set_view(p,view);d=diag(p);before=session_raw(p);n=counts(p)['writes'];old=snapshot(p);offset=p.evaluate('window.__qaOperatorEvents.length');target=d['targets'].get(kind)
 ck('actual visible nearest source anchor '+name,target is not None);p.mouse.click(target['x'],target['y']);after=session_raw(p);d=diag(p);hit=d['lastRay'];events=p.evaluate('n=>window.__qaOperatorEvents.slice(n)',offset)
 row={'name':name,'kind':kind,'target':target,'lastRay':hit,'before':before,'after':after,'writes':[n,counts(p)['writes']],'events':events};result['rayHits'].append(row);save()
 expected_kind={'raster_live_display':'raster','waveform_live_display':'waveform','Run_analysis_button':'run','Trigger_wheel':'trigger','Reset_button':'reset'}[kind]
 ck('actual trusted nearest original source ray '+name,hit and hit['hit']['kind']==expected_kind and hit['hit']['sourceName']==kind and hit['action']==event and hit['accepted'] and any(e['trusted'] and e['type']=='pointerup' and e['id']=='model' for e in events) and after!=before and counts(p)['writes']==n+1)
 if kind in ('raster_live_display','waveform_live_display'):ck('actual original authored screen first-surface UV '+name,hit['hit']['authoredTexture'] and not hit['hit']['original'] and all(0<=u<=1 for u in hit['hit']['uv']) and target['firstHit']['name']==kind)
 else:ck('actual source physical control first surface '+name,hit['hit']['original'] and not hit['hit']['authoredTexture'] and (hit['hit']['name']==kind or (kind=='Trigger_wheel' and hit['hit']['name']=='Trigger_mark')))
 ck('actual exact source ray canonical event '+name,json.loads(after)['events']==(json.loads(before)['events'] if before else [])+[event] and d['authority']['session']['snapshot']['revision']==old['revision']+1);retain(p,name)
 return d['authority']['session']['snapshot']
def analysis_check(p,name,trigger):
 d=diag(p);s=d['authority']['session']['snapshot'];r=d['diagnostic']['result'];idx=trigger-20
 row={'name':name,'snapshot':s,'diagnostic':d['diagnostic'],'display':d['displayProof'],'eventRows':p.locator('#events tr').all_text_contents(),'meanRows':p.locator('#means tr').all_text_contents(),'eventCells':p.locator('#events tr').evaluate_all('rows=>rows.map(r=>[...r.cells].map(c=>c.textContent))'),'meanCells':p.locator('#means tr').evaluate_all('rows=>rows.map(r=>[...r.cells].map(c=>c.textContent))'),'raw':session_raw(p)};result.setdefault('analysisChecks',[]).append(row);save()
 ck('actual independently expected original four labels and reference offsets '+name,r and r['trigger']['sampleIndex']==trigger and r['trigger']['id']=='sync-'+str(trigger) and r['trigger']['clockTimeS']==trigger/2000 and r['samplePeriodMs']==.5 and [(e['id'],e['channelId'],e['sampleIndex'],e['clockTimeS'],e['offsetSamples'],e['offsetMs']) for e in r['events']]==[(id,ch,i,t,o-idx,(o-idx)*.5) for id,ch,i,t,o in [('spk-a1','A',12,.006,-8),('spk-b1','B',16,.008,-4),('spk-a2','A',28,.014,8),('spk-b2','B',32,.016,12)]] and [(c['channelId'],c['count'],c['waveformCount'],c['excludedEdgeWaveforms'],c['meanWaveformUV']) for c in r['summary']]==[('A',2,2,0,[0,-15,-60,-15,0]),('B',2,2,0,[0,-12,-45,-12,0])] and r['waveformTimeMs']==[-1,-.5,0,.5,1])
 ck('actual both screens, active run and table share source analysis revision '+name,d['actual']['textureBindings'] and d['displayProof']['revision']==s['revision'] and all(d['displayProof'][k]['analysisRevision']==s['resultRevision'] and d['displayProof'][k]['trigger']==trigger for k in ['raster','waveform']) and s['analysisRevision']==s['resultRevision'] and len(row['eventRows'])==4 and len(row['meanRows'])==2 and row['eventCells']==[[e['id'],e['channelId'],str(e['sampleIndex']),format(e['clockTimeS'],'g'),str(e['offsetSamples']),format(e['offsetMs'],'g')] for e in r['events']] and row['meanCells']==[[c['channelId'],str(c['count']),str(c['waveformCount']),str(c['excludedEdgeWaveforms']),', '.join(str(x) for x in c['meanWaveformUV'])] for c in r['summary']])
 return r
def metric_proof(p,row,full=True):
 a=p.evaluate("""()=>{const f=window.__qaActualFrame,r=f.scene.getObjectByName('Original BTS-ANALYSIS Mk I 01-05');r.updateMatrixWorld(true);let lo=[Infinity,Infinity],hi=[-Infinity,-Infinity],count=0;for(const o of r.children){o.traverse(m=>{if(!m.isMesh||!m.userData.original)return;const a=m.geometry.attributes.position,v=m.position.clone();for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld).project(f.camera);lo=[Math.min(lo[0],v.x),Math.min(lo[1],v.y)];hi=[Math.max(hi[0],v.x),Math.max(hi[1],v.y)];count++}})}return {count,lo,hi,source:r.uuid,frame:f.sequence}}""")
 result.setdefault('metricProofs',[]).append({'file':row['file'],'actual':a});save();b=row['layout']['canvas'];c=row['camera'];w=row['layout']['rootWidth'];expected={'overall':2.86,'front':2.86,'rear':2.86,'left':2.86,'right':2.86,'screens':1.12,'controls':.48,'primary':.47,'side':.47}[c['view']]
 ck('actual fixed metric camera and no horizontal page overflow '+row['file'],c['orthographic'] and c['zoom']==1 and c['horizontalWidthM']==expected and row['layout']['rootScroll']==w and row['layout']['bodyScroll']<=w and row['layout']['scrollX']==0 and row['poseVisible'] and b['width']>0 and b['height']>0)
 if full:ck('actual source complete metric vertex framing '+row['file'],a['count']>1000 and all(-1<x<1 for x in a['lo']+a['hi']) and b['x']>=0 and b['x']+b['width']<=row['width'] and b['y']>=0 and b['y']+b['height']<=row['height'])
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
def display_proof(p,name,map_id):
 prep=prepare_map_capture(p,name,map_id);kind='raster' if map_id=='raster-map' else 'waveform'
 shot(p,'display-'+name+'-'+kind+'.png',capture_labels=False,preserve_scroll=True)
 captured=map_capture_checkpoint(p,map_id);prep['captured']=captured;save()
 ck('actual composed display capture preserves settled exact prepared viewport '+name+' '+map_id,map_full(captured) and map_capture_preserved(prep['after'],captured) and prep['after']['layout']['rect']==captured['layout']['rect'] and prep['after']['layout']['scrollY']==captured['layout']['scrollY'])
 f=p.evaluate("""id=>{const e=document.getElementById(id),r=e.getBoundingClientRect(),f=window.__qaMonitorFrames[id];return {rect:{x:r.x,y:r.y,width:r.width,height:r.height},viewport:[innerWidth,innerHeight],rootWidth:document.documentElement.clientWidth,rootScroll:document.documentElement.scrollWidth,bodyScroll:document.body.scrollWidth,frame:f,raw:window.__qaPeek('bts.instrument.01-05.analysis-synthetic.v1'),writes:window.__qaWrites,png:e.toDataURL('image/png').split(',')[1]}}""",map_id)
 native=base64.b64decode(f.pop('png'));file='native-'+name+'-'+map_id+'.png';(args.out/file).write_bytes(native)
 with Image.open(args.out/file) as image:png={'size':list(image.size),'format':image.format,'sha256':sha(native)};image.verify()
 d=diag(p);s=d['authority']['session']['snapshot'];r=f['rect'];frame=f['frame'];w,h=frame['logical'];sx=r['width']/w;sy=r['height']/h;boxes=[]
 data=d['displayProof'][kind]
 for t in frame['texts']:
  m=t['metrics'];box={'text':t['text'],'left':t['x']-m['left'],'right':t['x']+m['right'],'top':t['y']-m['ascent'],'bottom':t['y']+m['descent'],'cssGlyphHeight':(m['ascent']+m['descent'])*sy,'cssFontSize':float(t['font'].split('px')[0].split()[-1])*sy};boxes.append(box)
 # Use one native PNG export. Independent actual native ink in each measured glyph box.
 ink_rows=[]
 with Image.open(args.out/file) as im:
  im=im.convert('RGB')
  for t,b in zip(frame['texts'],boxes):
   coords=[max(0,math.floor(b['left']*2)),max(0,math.floor(b['top']*2)),min(im.width,math.ceil(b['right']*2)),min(im.height,math.ceil(b['bottom']*2))]
   color=[int(t['ink'][i:i+2],16) for i in (1,3,5)];crop=im.crop(tuple(coords));ink=sum(max(abs(x-y) for x,y in zip(pixel,color))<=35 for pixel in crop.getdata());ink_rows.append({'text':t['text'],'bounds':coords,'inkRGB':color,'nearInkPixels':ink})
 row={'name':name,'map':map_id,'file':file,'native':png,'actual':f,'glyphBoxes':boxes,'nativeGlyphInk':ink_rows,'diagnostic':d['diagnostic'],'display':data};result['displayProofs'].append(row);save()
 ck('actual native map bytes and full ordinary viewport '+name+' '+map_id,png['format']=='PNG' and png['size']==frame['backing']==[w*2,h*2] and frame['matrix']==[2,0,0,2,0,0] and f['rootWidth']==f['rootScroll'] and f['bodyScroll']<=f['rootWidth'] and r['x']>=0 and r['y']>=0 and r['x']+r['width']<=f['viewport'][0] and r['y']+r['height']<=f['viewport'][1] and len(boxes)>=10 and sx>0 and sy>0 and data['width']==w and data['height']==h)
 ck('actual native glyph boxes inside logical canvas, disjoint and readable sizes '+name+' '+map_id,all(0<=b['left']<b['right']<=w and 0<=b['top']<b['bottom']<=h and b['cssFontSize']>=13 and b['cssGlyphHeight']>=9 for b in boxes) and all(not rectangles_overlap(a,b,0) for i,a in enumerate(boxes) for b in boxes[:i]) and all(x['nearInkPixels']>=3 for x in ink_rows))
 trigger=20 if s['triggerId']=='sync-20' else 21;palette={'A':'#89c5c3','B':'#f3bf82'} if d['theme']=='dark' else {'A':'#22686b','B':'#9b542d'}
 if kind=='raster':
  expected=[('spk-a1','A',12,-8-(trigger-20)),('spk-b1','B',16,-4-(trigger-20)),('spk-a2','A',28,8-(trigger-20)),('spk-b2','B',32,12-(trigger-20))]
  marks=data['marks'];actual_marks=[x for x in frame['strokes'] if x['width']==3 and x['color'] in palette.values()]
  ck('actual native raster four original colored strokes and independently aligned samples '+name,len(actual_marks)==4 and [(x['id'],x['channel'],x['sample'],x['offsetSamples']) for x in marks]==expected and all(x['offsetMs']==x['offsetSamples']*.5 and abs(x['x']-(42+(x['offsetMs']+5)/12*(w-22-42)))<1e-9 and abs(x['y']-(57+(h-48-57)*(.29 if x['channel']=='A' else .71)))<1e-9 for x in marks) and all(a['color']==palette[b['channel']] and a['path']==[{'type':'move','x':b['x'],'y':b['y']-12},{'type':'line','x':b['x'],'y':b['y']+12}] for a,b in zip(actual_marks,marks)) and any(t['text']=='Time from trigger (ms)' for t in frame['texts']) and any(t['text']=='−4' for t in frame['texts']) and any(t['text'].startswith('Reference sample '+str(trigger)) for t in frame['texts']))
 else:
  points=data['marks'];actual_lines=[x for x in frame['strokes'] if x['width']==2.5 and x['color'] in palette.values()]
  ck('actual native waveform original ten sample centers and eight source colored strokes '+name,len(actual_lines)==8 and len(frame['arcs'])==10 and [(x['channel'],[p['voltageUV'] for p in x['points']]) for x in points]==[('A',[0,-15,-60,-15,0]),('B',[0,-12,-45,-12,0])] and all([p['t'] for p in x['points']]==[-1,-.5,0,.5,1] and all(abs(p['x']-(55+(p['t']+1)/2*(w-20-55)))<1e-9 and abs(p['y']-(56+(8-p['voltageUV'])/78*(h-48-56)))<1e-9 for p in x['points']) for x in points) and all(a['color']==palette[c['channel']] and a['path']==[{'type':'move','x':u['x'],'y':u['y']},{'type':'line','x':v['x'],'y':v['y']}] for a,(c,u,v) in zip(actual_lines,[(c,u,v) for c in points for u,v in zip(c['points'],c['points'][1:])])) and all(a['x']==b['x'] and a['y']==b['y'] and a['r']==3 for a,b in zip(frame['arcs'],[p for c in points for p in c['points']])) and any(t['text']=='Mean waveforms (µV)' for t in frame['texts']) and any(t['text']=='−60' for t in frame['texts']) and any(t['text']=='Time from event (ms)' for t in frame['texts']))
 return row
def rgb_values(value):
 # PIL getpixel on an RGB image returns the intentional 3-int tuple.
 # Normalize only this specific diagnostic field, never general evidence.
 if type(value) is not tuple or len(value)!=3 or any(type(x) is not int or not 0<=x<=255 for x in value):raise ValueError('Expected exactly three native RGB integers')
 return list(value)
def linked_screen(p,name,view,native_proof):
 before=session_raw(p);n=counts(p)['writes'];set_view(p,view);file='linked-'+name+'-'+view+'.png';shot(p,file,scroll='#model',preserve_scroll=True);metric_proof(p,result['screens'][-1],False)
 w,h=native_proof['native']['size'];data=native_proof['display'];kind='raster_live_display' if view=='primary' else 'waveform_live_display'
 # Three background pixels and two data feature centers; no arbitrary crop or source mutation.
 points=[(m['x'],m['y']) for m in data['marks'][:2]] if view=='primary' else [(c['points'][2]['x'],c['points'][2]['y']) for c in data['marks']]
 samples=[[20,12],[w-24,12],[20,h-20]]+[[round(x*2),round(y*2)] for x,y in points]
 actual=p.evaluate("""a=>{const f=window.__qaActualFrame,src=f.scene.getObjectByName('Original BTS-ANALYSIS Mk I 01-05'),o=src.getObjectByName(a[0]),r=document.querySelector('#model').getBoundingClientRect(),w=a[1],h=a[2],size=a[3],loc=(x,y)=>{const p=o.position.clone().set((x/w-.5)*size[0],(.5-y/h)*size[1],0);o.localToWorld(p);p.project(f.camera);return [r.left+(p.x+1)*r.width/2,r.top+(1-p.y)*r.height/2]};return {source:src.uuid,sourceVisible:src.visible,screen:o.uuid,textureID:o.material.map.image.id,textureSize:[o.material.map.image.width,o.material.map.image.height],frame:f.sequence,corners:[[0,0],[w,0],[0,h],[w,h]].map(z=>loc(...z)),samples:a[4].map(z=>({native:z,page:loc(...z)}))}}""",[kind,w,h,[.362,.196],samples])
 xs=[v[0] for v in actual['corners']];ys=[v[1] for v in actual['corners']];bounds=[math.ceil(min(xs)),math.ceil(min(ys)),math.floor(max(xs)),math.floor(max(ys))]
 with Image.open(args.out/file) as composed,Image.open(args.out/native_proof['file']) as native:
  composed=composed.convert('RGB');native=native.convert('RGB');assert 0<=bounds[0]<bounds[2]<=composed.width and 0<=bounds[1]<bounds[3]<=composed.height
  crop=composed.crop(tuple(bounds));cropfile='source-crop-'+name+'-'+view+'.png';crop.save(args.out/cropfile)
  pairs=[]
  for k,sample in enumerate(actual['samples']):
   x,y=sample['native'];a,b=sample['page'];i,j=int(round(a)),int(round(b));expected=rgb_values(native.getpixel((x,y)));observed=rgb_values(composed.getpixel((i,j)))
   choices=[{'pixel':[px,py],'rgb':rgb_values(composed.getpixel((px,py)))} for px in range(max(bounds[0],i-2),min(bounds[2],i+3)) for py in range(max(bounds[1],j-2),min(bounds[3],j+3))]
   for c in choices:c['maxChannelDifference']=max(abs(v-u) for u,v in zip(expected,c['rgb']))
   best=min(choices,key=lambda c:c['maxChannelDifference'])
   pairs.append({'feature':k>=3,'nativePixel':[x,y],'actualViewportPixel':[i,j],'nativeRGB':expected,'composedRGB':observed,'maxChannelDifference':max(abs(v-u) for u,v in zip(expected,observed)),'nearestComposedPixelWithin2':best})
  distinct=len(crop.getcolors(maxcolors=crop.width*crop.height));crop_sha=sha((args.out/cropfile).read_bytes())
 d=diag(p);row={'file':file,'crop':cropfile,'sha256':crop_sha,'nativeFile':native_proof['file'],'nativeSHA':native_proof['native']['sha256'],'actual':actual,'bounds':bounds,'distinctRGB':distinct,'samples':pairs,'rawBefore':before,'rawAfter':session_raw(p),'writes':[n,counts(p)['writes']],'nearestSource':d['targets'].get(kind)};result.setdefault('linkedScreenProofs',[]).append(row);save()
 colors=[[34,104,107],[155,84,45]]
 ck('actual composed linked native screen physical source pixels incl both data features '+name+' '+view,actual['sourceVisible'] and actual['screen']==d['actual']['screenUUIDs'][kind] and actual['textureID']==native_proof['map'] and actual['textureSize']==[w,h] and row['nearestSource'] and row['nearestSource']['firstHit']['sourceName']==kind and row['nearestSource']['firstHit']['authoredTexture'] and native_proof['actual']['raw']==before==session_raw(p) and n==counts(p)['writes'] and distinct>12 and all(x['maxChannelDifference']<=25 for x in pairs[:3]) and all(max(abs(u-v) for u,v in zip(x['nativeRGB'],col))<=20 and x['nearestComposedPixelWithin2']['maxChannelDifference']<=35 for x,col in zip(pairs[3:],colors)))
def diagnostic_report(p,name):
 raw,sfile=retain(p,'report-'+name);b=download(p,'#report-json','report-'+name+'.json');doc=json.loads(b);d=diag(p)['diagnostic'];record=json.loads(raw)
 ck('actual exact original solver analysis report and canonical source '+name,doc['schema']=='buildthesimulation.spike-alignment.v1' and doc['recording']==json.loads((args.public/SOURCES['recording'][0].lstrip('/')).read_bytes()) and doc['stationSession']==raw and doc['analysis']==d['result'] and doc['analysisRevision']==record['snapshot']['resultRevision'] and doc['triggerId']==record['snapshot']['triggerId'] and doc['provenance']['kind']=='synthetic' and not doc['hardwareConnected'] and not doc['measuredBiology'])
 browser_index['reports'].append({'name':name,'file':'report-'+name+'.json','sessionFile':sfile,'sha256':sha(b)});save();return b,raw
def verify_screens():
 names=[x['file'] for x in result['screens']]
 ck('all mandatory composed actual viewport images captured',sorted(names)==sorted(REQUIRED) and not result['captureFailures'])
 for r in result['screens']:
  ck('actual composed screenshot size and digest '+r['file'],r['format']=='PNG' and [r['width'],r['height']]==r['layout']['viewport'] and r['actualFullViewportPng'] and sha((args.out/r['file']).read_bytes())==r['sha256'])
 ck('all mandatory actual native monitor images and text metrics',len(result['displayProofs'])==len(DISPLAY_NAMES)*2 and len({x['file'] for x in result['displayProofs']})==len(DISPLAY_NAMES)*2)
 ck('all four actual linked physical monitor evidence crops retained',len(result.get('linkedScreenProofs',[]))==4 and all(sha((args.out/x['crop']).read_bytes())==x['sha256'] for x in result['linkedScreenProofs']))
try:
 with sync_playwright() as play:
  browser=play.chromium.launch(executable_path=args.chrome,headless=not args.headful,args=FLAGS)
  result['browser']=browser.version;browser_index['browser']=browser.version;save()
  stage('eight verified-source same-length actual browser negative routes')
  for key,(url,n,digest) in SOURCES.items():
   b=(args.public/url.lstrip('/')).read_bytes();ck('actual built raw source pin '+key,len(b)==n and sha(b)==digest)
   if key=='recording':
    modified=b.replace(b'-60',b'-61',1);x=json.loads(b);y=json.loads(modified)
    ck('same-ID structurally valid recording spoof retains fixed source ID/revision and byte length',len(modified)==len(b) and x['recordingId']==y['recordingId']=='toy-2ch-v1' and x['revision']==y['revision']==1 and x['channels'][0]['traceUV'][12]==-60 and y['channels'][0]['traceUV'][12]==-61)
   else:
    a=bytearray(b);a[3]^=1;modified=bytes(a)
   overrides[url]=modified;c=context(browser);p=page_new(c);p.goto(origin+ENTRY,wait_until='domcontentloaded',timeout=60000);p.wait_for_function('()=>document.querySelector("#source-status").textContent.includes("digest mismatch")',timeout=45000)
   d=diag(p);responses=response_objects.get((p,origin+url),[]);resp=responses[-1];body=resp.body()
   with urlopen(origin+url) as rr:refetch=rr.read();status=rr.status
   row={'key':key,'url':url,'exactOriginalSHA':sha(b),'sameLengthMutationSHA':sha(modified),'actualBrowserSHA':sha(body),'independentRefetchSHA':sha(refetch),'httpStatus':resp.status,'status':p.locator('#source-status').text_content(),'actual':d,'writes':counts(p)['writes'],'raw':session_raw(p)};result.setdefault('sourceNegatives',[]).append(row);save()
   ck('actual same-length verified-source negative refuses no write '+key,resp.status==status==200 and body==refetch==modified and len(modified)==n and not d['ready'] and d['authority'] is None and not d['poseVisible'] and d['actual'] is None and row['writes']==0 and row['raw'] is None and p.locator('#run').is_disabled() and p.locator('#model').is_hidden() and p.locator('#raster-map').is_hidden() and p.locator('#waveform-map').is_hidden())
   p.wait_for_load_state('networkidle',timeout=15000);c.close();del overrides[url]
  stage('actual positive immutable source entry and renderer')
  c=context(browser);p=page_new(c);ready(p);initial_raw=session_raw(p);initial_writes=counts(p)['writes'];ck('actual known empty source no auto write',initial_raw is None and initial_writes==0 and snapshot(p)['analysisRevision']==0 and snapshot(p)['resultRevision'] is None)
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
  renderer=p.evaluate("""()=>{const gl=document.querySelector('#model').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info'),f=window.__qaActualFrame;return {version:gl.getParameter(gl.VERSION),vendor:ext?gl.getParameter(ext.UNMASKED_VENDOR_WEBGL):null,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,contextLost:gl.isContextLost(),actualThemeAttach:document.querySelector('#model').hasAttribute('data-bts-3d'),actualFrame:!!f,scene:f?.scene?.uuid??null,source:f?.scene?.getObjectByName('Original BTS-ANALYSIS Mk I 01-05')?.uuid??null}}""")
  result['renderer']=renderer;save();ck('actual headful SwiftShader WebGL2 and original rendered source',args.headful and 'WebGL 2.0' in renderer['version'] and 'SwiftShader' in renderer['renderer'] and not renderer['contextLost'] and renderer['actualThemeAttach'] and renderer['actualFrame'] and renderer['scene'] and renderer['source'])
  prior=actual_source(p)
  stage('actual matched common and original component metric views')
  click(p,'#focus');p.wait_for_function('()=>document.body.dataset.modelFocus==="true"')
  for n in ['front','rear','left','right','overall']:
   set_view(p,n);shot(p,'metric-'+n+'.png');metric_proof(p,result['screens'][-1])
  for n in ['screens','controls','primary','side']:
   set_view(p,n);shot(p,'macro-'+n+'.png');metric_proof(p,result['screens'][-1],False)
  set_view(p,'overall');click(p,'#focus');ck('actual metric view inspections do not change exact canonical state',session_raw(p)==initial_raw and counts(p)['writes']==initial_writes)
  stage('actual original five nearest controls, linked results and independent trigger alignment')
  s=source_ray(p,'Run_analysis_button','ray-run20',{'type':'run'});ck('actual first analysis run revision one',s['analysisRevision']==s['resultRevision']==1);analysis_check(p,'physical-run20',20)
  actual_source(p,prior);report20,archive20=diagnostic_report(p,'ref20')
  for id,view in [('raster-map','primary'),('waveform-map','side')]:
   proof=display_proof(p,'desktop-ref20',id);linked_screen(p,'desktop-ref20',view,proof)
  s=source_ray(p,'waveform_live_display','ray-wave-view',{'type':'view','id':'waveform'});ck('actual waveform screen updates view without rerunning',s['view']=='waveform' and s['analysisRevision']==s['resultRevision']==1)
  s=source_ray(p,'raster_live_display','ray-raster-view',{'type':'view','id':'raster'});ck('actual raster screen same run and reference',s['view']=='raster' and s['analysisRevision']==s['resultRevision']==1)
  s=source_ray(p,'Trigger_wheel','ray-trigger21',{'type':'trigger','id':'sync-21'});ck('actual authored 180 wheel detent changes only reference, invalidates active result',s['triggerId']=='sync-21' and s['resultRevision'] is None and s['analysisRevision']==1 and diag(p)['diagnostic']['result'] is None and p.locator('#report-json').is_disabled())
  rotated=actual_source(p,prior);ck('actual wheel marker rotated, other source parts unchanged',rotated['wheel']['marker']!=prior['wheel']['marker'] and rotated['wheel']['quaternion']!=prior['wheel']['quaternion'])
  s=source_ray(p,'Run_analysis_button','ray-run21',{'type':'run'});ck('actual second run revision two',s['resultRevision']==s['analysisRevision']==2);analysis_check(p,'physical-run21',21)
  report21,archive21=diagnostic_report(p,'ref21')
  for id,view in [('raster-map','primary'),('waveform-map','side')]:
   proof=display_proof(p,'desktop-ref21',id);linked_screen(p,'desktop-ref21',view,proof)
  stage('actual rear housing prevents through-click to either physical screen')
  for kind in ['raster_live_display','waveform_live_display']:
   set_view(p,'rear');pre=session_raw(p);n=counts(p)['writes'];target=p.evaluate("""kind=>{const f=window.__qaActualFrame,o=f.scene.getObjectByName(kind),r=document.querySelector('#model').getBoundingClientRect(),v=o.getWorldPosition(o.position.clone()).project(f.camera);return {x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2}}""",kind);p.mouse.click(target['x'],target['y']);hit=diag(p)['lastRay'];result.setdefault('rearOcclusion',[]).append({'kind':kind,'target':target,'ray':hit});save()
   ck('actual source rear housing nearest refuses through-click '+kind,hit and hit['hit'] and hit['hit']['kind'] is None and hit['action'] is None and not hit['accepted'] and session_raw(p)==pre and counts(p)['writes']==n)
  stage('actual same-source wheel reverse and reset retain run history')
  s=source_ray(p,'Trigger_wheel','ray-trigger20',{'type':'trigger','id':'sync-20'});ck('actual second wheel position invalidates result not source',s['triggerId']=='sync-20' and s['resultRevision'] is None and s['analysisRevision']==2);actual_source(p,prior)
  s=strict_action(p,'#run',{'type':'run'},'accessible-run20');analysis_check(p,'accessible-run20',20)
  before_reset=json.loads(session_raw(p));s=source_ray(p,'Reset_button','ray-reset',{'type':'reset'});ck('actual original reset clears result but keeps monotonic run/revision history',s['triggerId']=='sync-20' and s['view']=='raster' and s['resultRevision'] is None and s['analysisRevision']==before_reset['snapshot']['analysisRevision'] and json.loads(session_raw(p))['events']==before_reset['events']+[{'type':'reset'}] and p.locator('#report-json').is_disabled())
  native_trigger(p,'sync-21','native-reference21');strict_action(p,'#run',{'type':'run'},'accessible-run21');analysis_check(p,'accessible-run21',21)
  native_trigger(p,'sync-20','native-reference20');strict_action(p,'#run',{'type':'run'},'accessible-run20-again');analysis_check(p,'accessible-run20-again',20)
  stage('actual original pinned recording and result imports, report reimport and reload exact')
  raw_before=session_raw(p);actual=download(p,'#export-raw','before-reload.json');ck('actual raw exact export prior reload',actual==raw_before.encode())
  p.reload(wait_until='domcontentloaded');p.wait_for_function('()=>window.__analysisConsoleInspection?.().authority?.writer',timeout=45000);ck('actual same exact raw across reload and run revision',session_raw(p)==raw_before and snapshot(p)==json.loads(raw_before)['snapshot'] and counts(p)['writes']==0);analysis_check(p,'actual-reloaded',20)
  # The original pinned historical fixture/result file and new full reports
  # map to explicit independently generated exact canonical records.
  original_archive=p.evaluate("""async()=>{const {loadScience}=await import('/equipment-prototypes/01-05/current/identity.mjs'),{createModel}=await import('/equipment-prototypes/01-05/current/state.mjs'),s=await loadScience(),m=createModel(s);return {empty:m.serialize([]),run:m.serialize([{type:'run'}])}}""")
  result['originalArchiveProof']=[]
  for name,body,expected_raw,trigger in [('original-recording',(args.public/SOURCES['recording'][0].lstrip('/')).read_bytes(),original_archive['empty'],None),('original-result',(args.public/SOURCES['example'][0].lstrip('/')).read_bytes(),original_archive['run'],20),('analysis-report20',report20,archive20,20),('analysis-report21',report21,archive21,21)]:
   import_bytes(p,name,body,target_raw=expected_raw);after=download(p,'#export-raw','original-restored-'+name+'.json');row={'name':name,'sourceBytes':len(body),'sourceSHA':sha(body),'canonicalSHA':sha(after),'raw':session_raw(p),'snapshot':snapshot(p)};result['originalArchiveProof'].append(row);save()
   ck('actual exact native archive import maps only to independently expected canonical session '+name,after==expected_raw.encode() and session_raw(p)==expected_raw)
   retain(p,'restored-'+name)
   if trigger is not None:analysis_check(p,'restored-'+name,trigger)
  forged_input=(args.public/SOURCES['recording'][0].lstrip('/')).read_bytes().replace(b'-60',b'-61',1);before=session_raw(p);n=counts(p)['writes'];import_bytes(p,'same-ID-recording-spoof',forged_input,expected=False);ck('actual same-ID altered source recording file refuses without write',session_raw(p)==before and counts(p)['writes']==n)
  bad_report=json.loads(report21);bad_report['analysis']['events'][0]['offsetSamples']+=1;import_bytes(p,'forged-derived-output',json.dumps(bad_report,separators=(',',':')).encode(),expected=False);ck('actual forged derived report refuses exact prior canonical raw',session_raw(p)==before and counts(p)['writes']==n)
  retain(p,'reloaded');stage('actual synthetic graphics events ignored, genuine real GL hold and recovery')
  old=session_raw(p);own=counts(p)['writes'];fake=p.evaluate("""()=>{const c=document.querySelector('#model'),gl=c.getContext('webgl2');c.dispatchEvent(new Event('webglcontextlost',{bubbles:false,cancelable:true}));c.dispatchEvent(new Event('webglcontextrestored',{bubbles:false}));return {actualLost:gl.isContextLost(),events:window.__qaGLEvents}}""");result['syntheticGL']=fake;save()
  ck('actual synthetic graphics ignored before Three',not fake['actualLost'] and diag(p)['authority']['writer'] and session_raw(p)==old and counts(p)['writes']==own and all(not e['trusted'] for e in fake['events']))
  lose(p);held=session_raw(p);hh=json.loads(held);ck('actual real GL hold one event retains exact run result and hides all source',hh['events']==json.loads(old)['events']+[{'type':'lost'}] and all(hh['snapshot'][k]==json.loads(old)['snapshot'][k] for k in ['triggerId','view','analysisRevision','resultRevision']) and hh['snapshot']['hold'] and counts(p)['writes']==own+1 and all(p.locator('#'+k).is_hidden() for k in ['model','raster-map','waveform-map','labels']))
  retain(p,'real-GL-held');unlock(p);restore(p);ck('actual restore does not silently regain writer',not diag(p)['authority']['writer'] and session_raw(p)==held);click(p,'#lease');wait_writer(p);ck('actual held state blocks run/trigger until explicit recover',p.locator('#run').is_disabled() and p.locator('#trigger-select').is_disabled() and not p.locator('#recover').is_disabled());action(p,'#recover');retain(p,'real-GL-recovered')
  stage('actual independent Chromium ten canonical histories and both peer runtime exact input')
  generated=p.evaluate("""async()=>{const {loadScience}=await import('/equipment-prototypes/01-05/current/identity.mjs'),{createModel}=await import('/equipment-prototypes/01-05/current/state.mjs'),s=await loadScience(),m=createModel(s);window.__qaCanonicalModel=m;const demo={type:'run'},zoom={type:'trigger',id:'sync-21'},branch={type:'trigger',id:'sync-20'},reset={type:'reset'},wave={type:'view',id:'waveform'},raster={type:'view',id:'raster'},lost={type:'lost'},recover={type:'recover'},cap=Array.from({length:158},()=>demo),hist={empty:[],ref20:[demo],ref21:[zoom,demo],both:[demo,zoom,demo],view:[demo,wave,raster],reset:[demo,reset,demo],held:[demo,lost],recovered:[demo,lost,recover,zoom,demo],back:[zoom,demo,branch,demo],cap:[...cap,lost,recover]};return {records:Object.entries(hist).map(([name,e])=>({name,raw:m.serialize(e)})),nearcap:m.serialize(cap)}}""")
  fixture={x['name']:x['raw'] for x in generated['records']};nearcap_raw=generated['nearcap'];ck('actual independent Chromium ten exact canonical histories',len(fixture)==10)
  for name,v in fixture.items():
   file='chromium-generated-'+name+'.json';(args.out/file).write_bytes(v.encode());browser_index['portable'].append({'name':name,'file':file,'sha256':sha(v.encode())})
  for runtime,folder in [('v22.15.0',args.runtime22),('v24.24.0',args.runtime24)]:
   mm=json.loads((folder/'runtime-manifest.json').read_text());ck('actual peer fixture identity '+runtime,mm['runtime']==runtime and mm['fixtureSHA256']==FIXTURE_SHA and len(mm['records'])==10)
   for row in mm['records']:
    value=(folder/row['file']).read_bytes();ok=p.evaluate('v=>{const m=window.__qaCanonicalModel,q=m.parse(v);return m.serialize(q.events)===v&&JSON.stringify(q)===v}',value.decode());ck('actual Chromium exact peer replay '+runtime+' '+row['name'],ok and value.decode()==fixture[row['name']] and sha(value)==row['sha256']);f='peer-'+runtime+'-'+row['name']+'.json';(args.out/f).write_bytes(value);browser_index['peers'].append({'name':row['name'],'runtime':runtime,'file':f,'sha256':sha(value)})
  stage('actual synthetic file payload refusal and ten genuine native exact imports')
  synthetic_file_negative(p,fixture['empty'].encode())
  for name,v in fixture.items():
   import_bytes(p,name,v.encode());out=download(p,'#export-raw','imported-'+name+'.json');ck('actual imported exact UI raw export '+name,out==v.encode());browser_index['imports'].append({'name':name,'file':'imported-'+name+'.json','sha256':sha(out)})
   if snapshot(p)['hold']:action(p,'#recover')
  spoof=json.loads(fixture['ref20']);spoof['recordingSHA256']='0'*64;before=session_raw(p);n=counts(p)['writes'];import_bytes(p,'same-ID-forged-source',json.dumps(spoof,separators=(',',':')).encode(),expected=False);ck('actual same-ID forged fixture digest import refuses exact prior raw',session_raw(p)==before and counts(p)['writes']==n and diag(p)['authority']['writer'])
  stage('actual cap terminal reserve and real loss/recover 158→160')
  import_bytes(p,'nearcap',nearcap_raw.encode());ck('actual nearcap normal run/reference operations blocked',snapshot(p)['revision']==158 and p.locator('#run').is_disabled() and p.locator('#trigger-select').is_disabled());writes=counts(p)['writes'];lose(p);ck('actual cap held159',snapshot(p)['revision']==159 and snapshot(p)['hold'] and counts(p)['writes']==writes+1);unlock(p);restore(p);click(p,'#lease');wait_writer(p);action(p,'#recover');current=session_raw(p);ck('actual cap terminal160 exact portable fixture',current==fixture['cap'] and snapshot(p)['revision']==160 and not snapshot(p)['hold'] and p.locator('#run').is_disabled());retain(p,'cap-terminal');p.locator('#replace-confirm').check();action(p,'#new-session');ck('actual explicit fresh terminal session',session_raw(p)==fixture['empty'] and snapshot(p)['revision']==0)
  stage('actual trusted peer exact live inspection, same origin single writer and successor')
  action(p,'#run');peer=page_new(c);ready(peer,False);wait_peer(peer);ck('actual second peer read-only and same exact raw',not diag(peer)['authority']['writer'] and session_raw(peer)==session_raw(p) and p.locator('#run').is_enabled() and peer.locator('#run').is_disabled())
  action(p,'#run');expected=session_raw(p);peer.wait_for_function('()=>window.__qaEvents.some(e=>e.trusted&&e.local&&!e.clear)',timeout=20000);peer.wait_for_function('r=>window.__analysisConsoleInspection().authority.session.raw===r',arg=expected,timeout=20000);ck('actual benign never-writer peer observes exact current raw',not diag(peer)['authority']['writer'] and diag(peer)['authority']['session']['raw']==expected and counts(peer)['writes']==0)
  p.close();unlock(peer);click(peer,'#lease');wait_writer(peer);ck('actual successor acquired same exact raw',session_raw(peer)==expected);action(peer,'#run');retain(peer,'peer-successor')
  stage('actual prior-owner lost, peer changes nonnull raw before notification and redraw')
  w=page_new(c);ready(w,False);wait_peer(w);peer.evaluate('window.__qaSuppressStorage=true');lose(peer);unlock(peer);own=counts(peer)['writes'];w.evaluate('x=>window.__qaExternalSet(x[0],x[1])',[KEY,fixture['ref21']]);peer.wait_for_function('()=>window.__qaEvents.some(e=>e.suppressed&&e.trusted)',timeout=15000)
  restore(peer,False);ck('actual prior owner drift before restore sticky unknown exact peer raw and no writes',unknown(peer) and session_raw(peer)==fixture['ref21'] and counts(peer)['writes']==own);fresh=page_new(c);ready(fresh);ck('actual independent fresh session sees source exact raw',diag(fresh)['authority']['session']['raw']==fixture['ref21']);c.close()
  stage('actual initial denied read and no source projection or authority')
  dctx=context(browser,deny_start=True);dpage=page_new(dctx);ready(dpage,False);dpage.wait_for_function('()=>window.__analysisConsoleInspection().authority.session.unknown');ck('actual denied initial read unknown no writes',unknown(dpage) and counts(dpage)['writes']==0 and session_raw(dpage) is None);dctx.close()
  stage('actual no Web Locks inspection-only known source and zero writes')
  lc0=context(browser,no_locks=True);lp0=page_new(lc0);ready(lp0,False);lp0.wait_for_function('()=>window.__analysisConsoleInspection().authority.healthy');ck('actual missing Web Locks no writer, source inspection known, mutation blocked',diag(lp0)['poseVisible'] and not diag(lp0)['authority']['writer'] and not diag(lp0)['authority']['locksSupported'] and lp0.locator('#run').is_disabled() and session_raw(lp0) is None and counts(lp0)['writes']==0);lc0.close()
  stage('actual live getter same-tab raw drift and report/raw export denial')
  for mode in ['getter-drift','export-denial','raw-export-drift']:
   dc=context(browser);dp=page_new(dc);ready(dp);action(dp,'#run');prior=session_raw(dp);n=counts(dp)['writes']
   if mode=='getter-drift':dp.evaluate('x=>window.__qaExternalSet(x[0],x[1])',[KEY,fixture['back']]);diag(dp);expected=fixture['back']
   else:
    selector='#report-json' if mode=='export-denial' else '#export-raw';dp.locator(selector).scroll_into_view_if_needed();b=dp.locator(selector).bounding_box();assert b
    if mode=='export-denial':dp.evaluate('window.__qaDenyRead=true');expected=prior
    else:dp.evaluate('x=>window.__qaExternalSet(x[0],x[1])',[KEY,fixture['back']]);expected=fixture['back']
    before_download=len(download_objects.get(dp,[]));dp.mouse.click(b['x']+b['width']/2,b['y']+b['height']/2);dp.wait_for_function('()=>window.__analysisConsoleInspection().authority.session.unknown');ck('actual denied live export produces no download '+mode,len(download_objects.get(dp,[]))==before_download)
   ck('actual '+mode+' exact raw and sticky unknown no write',unknown(dp) and session_raw(dp)==expected and counts(dp)['writes']==n);dc.close()
  stage('actual pending lease raw change before acquisition refuses')
  lc=context(browser,gate_lease=True);lp=page_new(lc);ready(lp,False);lp.wait_for_function('()=>window.__qaLeaseCallbacks.length===1',timeout=15000);lp.evaluate('x=>{window.__qaExternalSet(x[0],x[1]);window.__qaGateLease=false;window.__qaLeaseCallbacks.shift()()}',[KEY,fixture['both']]);lp.wait_for_function('()=>window.__analysisConsoleInspection().authority.session.unknown',timeout=15000);ck('actual pending first lease stale source never becomes writer',unknown(lp) and session_raw(lp)==fixture['both'] and counts(lp)['writes']==0);lc.close()
  stage('actual storage unrelated/session area and trusted local clear')
  sc=context(browser);sp=page_new(sc);ready(sp);action(sp,'#run');originraw=session_raw(sp);ow=counts(sp)['writes'];other=page_new(sc);ready(other,False);wait_peer(other)
  sp.evaluate("""k=>{window.dispatchEvent(new StorageEvent('storage',{key:k,newValue:null,storageArea:localStorage}));const f=document.createElement('iframe');f.id='qa-other-area';document.body.append(f);f.contentWindow.sessionStorage.setItem(k,'other-area')}""",KEY)
  sp.wait_for_function('()=>window.__qaEvents.some(e=>e.trusted&&e.other)',timeout=15000);ck('actual synthetic and session-storage events do not withdraw local authority',diag(sp)['authority']['writer'] and session_raw(sp)==originraw and counts(sp)['writes']==ow)
  other.evaluate('window.__qaExternalClear()');sp.wait_for_function('()=>window.__analysisConsoleInspection().authority.session.unknown',timeout=15000);ck('actual trusted same-area clear withdraws all source and reports',unknown(sp) and session_raw(sp) is None and counts(sp)['writes']==ow);sc.close()
  stage('actual relevant local clear with denied localStorage getter fails sticky unknown')
  gc=context(browser);gp=page_new(gc);ready(gp);action(gp,'#run');gn=counts(gp)['writes'];gpeer=page_new(gc);ready(gpeer,False);wait_peer(gpeer)
  gp.evaluate("""()=>Object.defineProperty(window,'localStorage',{configurable:true,get(){throw Error('test-only localStorage getter denied')}})""");gpeer.evaluate('window.__qaExternalClear()');gp.wait_for_function('()=>window.__qaEvents.some(e=>e.trusted&&e.local&&e.key===null)',timeout=15000);ck('actual trusted clear while getter denied no cached source or writes',unknown(gp) and session_raw(gp) is None and counts(gp)['writes']==gn);gc.close()
  stage('actual quota preserves only confirmed prior raw then later trusted clear becomes unknown')
  qc=context(browser);qp=page_new(qc);ready(qp);action(qp,'#run');before=session_raw(qp);n=counts(qp)['writes'];qp.evaluate('window.__qaQuota=true');action(qp,'#run',False);qstate=diag(qp);ck('actual quota no source mutation and exact known prior bytes',not qstate['authority']['writer'] and qstate['authority']['session']['raw']==before and counts(qp)['writes']==n and not qstate['poseVisible']);qb=page_new(qc);ready(qb,False);qb.evaluate('window.__qaExternalClear()');qp.wait_for_function('()=>window.__analysisConsoleInspection().authority.session.unknown',timeout=15000);ck('actual postfault clear cached bytes withdrawn',unknown(qp) and session_raw(qp) is None and counts(qp)['writes']==n);qc.close()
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
  import_bytes(fp,'known-invalid-repair',fixture['ref20'].encode());ck('actual explicitly repaired raw and source recovered',session_raw(fp)==fixture['ref20'] and diag(fp)['poseVisible']);fc.close()
  stage('actual oversize raw forensic-only source state')
  oc=context(browser);op=page_new(oc);ready(op);huge='x'*256001;op.evaluate('x=>window.__qaExternalSet(x[0],x[1])',[KEY,huge]);op.close();op=page_new(oc);ready(op)
  ck('actual oversize raw known invalid forensic-only without current projection',diag(op)['authority']['session']['oversize'] and op.locator('#model').is_hidden() and op.locator('#replace-confirm').is_disabled());hugefile=download(op,'#export-forensic','oversize-raw-utf16le.bin');ck('actual oversize forensic exact no repair',hugefile==huge.encode('utf-16le') and op.locator('#replace-confirm').is_disabled() and session_raw(op)==huge and counts(op)['writes']==0);oc.close()
  stage('actual async trusted replacement consent stale raw refuses file')
  ac=context(browser);ap=page_new(ac);ready(ap);action(ap,'#run');n=counts(ap)['writes']
  stale_row=file_attempt(ap,'stale',fixture['ref21'].encode(),'stale native',expected=False,drift=fixture['back'])
  ck('actual native stale file processed before own diagnostic with external exact bytes',stale_row['preselection']['raw']==fixture['back'] and stale_row['preselection']['writes']==n and stale_row['postPassive']['raw']==fixture['back'] and stale_row['postPassive']['writes']==n and not stale_row['postPassive']['consent'] and stale_row['postPassive']['status']!=stale_row['preselection']['status'] and stale_row['postPassive']['status']!='Exact validated virtual session restored.')
  ap.wait_for_function('()=>window.__analysisConsoleInspection().authority.session.unknown',timeout=15000)
  ck('actual stale async replacement no overwrite or adoption',unknown(ap) and session_raw(ap)==fixture['back'] and counts(ap)['writes']==n);ac.close()
  stage('actual narrow ordinary page, both themes, original controls and physical monitor macros')
  nc=context(browser,{'width':390,'height':844});np=page_new(nc);ready(np);nraw=session_raw(np);nw=counts(np)['writes']
  for theme in ['light','dark']:
   if theme=='dark':click(np,'#theme')
   set_view(np,'overall');narrow_entry_wheel(np,theme);metric_proof(np,result['screens'][-1]);click(np,'#focus');np.wait_for_function('()=>document.body.dataset.modelFocus==="true"');shot(np,'narrow-focus-'+theme+'.png');metric_proof(np,result['screens'][-1])
   for k in ['controls','primary','side']:
    set_view(np,k);shot(np,'narrow-'+k+'-'+theme+'.png');metric_proof(np,result['screens'][-1],False)
   set_view(np,'overall');click(np,'#focus')
  ck('actual both theme and narrow source inspections do not change canonical raw',session_raw(np)==nraw and counts(np)['writes']==nw)
  click(np,'#theme');strict_action(np,'#run',{'type':'run'},'narrow-initial-run')
  for theme in ['light','dark']:
   if theme=='dark':click(np,'#theme')
   if snapshot(np)['triggerId']!='sync-20':native_trigger(np,'sync-20','narrow-'+theme+'-ref20');strict_action(np,'#run',{'type':'run'},'narrow-'+theme+'-run20')
   analysis_check(np,'narrow-'+theme+'-ref20',20)
   for id in ['raster-map','waveform-map']:display_proof(np,'narrow-'+theme+'-ref20',id)
   native_trigger(np,'sync-21','narrow-'+theme+'-ref21');strict_action(np,'#run',{'type':'run'},'narrow-'+theme+'-run21');analysis_check(np,'narrow-'+theme+'-ref21',21)
   for id in ['raster-map','waveform-map']:display_proof(np,'narrow-'+theme+'-ref21',id)
  nc.close();verify_screens()
  stage('actual shared themed queued redraw and exact same-tab raw drift before notification')
  tc=context(browser);tp=page_new(tc);ready(tp);action(tp,'#run');old_theme_raw=session_raw(tp);old_theme_writes=counts(tp)['writes'];tp.locator('#theme').scroll_into_view_if_needed()
  tp.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
  ident=tp.evaluate('window.__qaInstallStationBoundaryWitness()')
  theme_row={'oldRawSHA256':sha(old_theme_raw.encode()),'externalRawSHA256':sha(fixture['back'].encode()),'stationBoundaryIdentity':ident,'notes':'Passive evidence of actual existing shared themed renderer callback, station boundary and underlying invocation; not a screenshot or composed pixel assertion.'};result['actualSharedThemeRedraw']=theme_row;save()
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
  theme_baseline=tp.evaluate("""async k=>{const authority=window.__analysisConsoleInspection().authority,locks=await navigator.locks.query(),f=window.__qaActualFrame,source=f?.scene.getObjectByName('Original BTS-ANALYSIS Mk I 01-05'),canvas=document.querySelector('#model');return {writer:authority.writer,held:locks.held.filter(x=>x.name===k).map(x=>x.name),sequence:f?.sequence??null,actualThemeAttach:canvas.hasAttribute('data-bts-3d'),sceneUUID:f?.scene?.uuid??null,cameraUUID:f?.camera?.uuid??null,sourceUUID:source?.uuid??null,sourceVisible:!!source?.visible,canvasVisible:!canvas.hidden,screenIDs:['raster_live_display','waveform_live_display'].map(k=>source?.getObjectByName(k)?.uuid??null),raw:window.__qaPeek(k),theme:document.documentElement.dataset.theme}}""",KEY)
  theme_row['baseline']=theme_baseline;save()
  ck('actual attached genuine original linked screen source baseline before shared-theme drift',isinstance(theme_baseline['sequence'],int) and theme_baseline['sequence']>0 and theme_baseline['actualThemeAttach'] and theme_baseline['writer'] and theme_baseline['held']==[KEY] and exact_attached_source(theme_baseline,ident) and theme_baseline['sourceVisible'] and theme_baseline['canvasVisible'] and theme_baseline['screenIDs']==ident['screenIDs'] and theme_baseline['raw']==old_theme_raw and theme_baseline['theme']=='light')
  reset_theme_witness(tp)
  tp.evaluate("""a=>{window.addEventListener('bts:viewer-theme',()=>queueMicrotask(()=>{const f=window.__qaActualFrame,source=f?.scene.getObjectByName('Original BTS-ANALYSIS Mk I 01-05');window.__qaExternalSet(a[0],a[1]);window.__qaThemeDrift={sequence:window.__qaRenderSequence,sceneUUID:f?.scene?.uuid??null,cameraUUID:f?.camera?.uuid??null,sourceUUID:source?.uuid??null,sourceVisible:!!source?.visible,canvasVisible:!document.querySelector('#model').hidden,raw:window.__qaPeek(a[0]),theme:document.documentElement.dataset.theme}}),{once:true})}""",[KEY,fixture['back']])
  stage('actual original shared queued callback reaches live station boundary after external raw drift')
  click(tp,'#theme');tp.wait_for_function('()=>!!window.__qaThemeDrift',timeout=15000)
  wait_actual_theme_callback(tp)
  # Actual passive evidence first, without invoking the product diagnostic
  # getter. A refused original callback must be positively identified even
  # though its native renderer sequence correctly does NOT increase.
  theme_evidence=theme_observation(tp);pairs=stale_theme_pairs(theme_evidence,ident,fixture['back'],old_theme_writes)
  observed_stale=[x for x in theme_evidence['witnesses'] if x['sequence']>theme_evidence['drift']['sequence'] and x['raw']==fixture['back'] and x['sourceVisible'] and x['canvasVisible']]
  postdrift=[x for x in theme_evidence['witnesses'] if x['sequence']>theme_evidence['drift']['sequence']]
  theme_row.update(beforeGetter=theme_evidence,observedStaleVisibleDraws=observed_stale,actualDeferredThemeCallbackRefusals=pairs,actualPostDriftRenderWitnesses=postdrift);save()
  ck('actual same-tab theme drift exact external raw and no own write',theme_evidence['drift']['raw']==fixture['back'] and exact_attached_source(theme_evidence['drift'],ident) and theme_evidence['drift']['theme']=='dark' and session_raw(tp)==fixture['back'] and theme_evidence['writes']==old_theme_writes)
  ck('actual original shared deferred callback executed genuine post-drift station boundary refusal (otherwise inconclusive)',bool(pairs) and len(pairs)==len(theme_evidence['callbacks']) and theme_evidence['drift']['sourceVisible'] and theme_evidence['drift']['canvasVisible'] and theme_evidence['afterSequence']==theme_evidence['drift']['sequence'] and not postdrift)
  ck('actual deferred shared theme redraw never paints stale visible original selection',not observed_stale)
  # Real lease release and UI/source withdrawal must be observed without a
  # diagnostic getter first. No current/inspection guard is called by QA.
  unlock(tp);before_diagnosis=theme_observation(tp);theme_row['afterLeaseBeforeGetter']=before_diagnosis;save()
  passive=before_diagnosis['passive']
  ck('actual shared theme boundary withdrew original source labels and both maps and lease before own getter',before_diagnosis['held']==[] and before_diagnosis['raw']==fixture['back'] and before_diagnosis['writes']==old_theme_writes and before_diagnosis['afterSequence']==theme_evidence['drift']['sequence'] and exact_attached_source(passive,ident) and not any(passive[k] for k in ['sourceVisible','canvasVisible','labelsVisible','sliceVisible','sideVisible']) and passive['reportDisabled'] and passive['rawExportDisabled'] and passive['rows']==passive['nodes']==passive['edits']==0)
  ck('actual getter after real theme callback sticky unknown no adoption',unknown(tp) and session_raw(tp)==fixture['back'] and counts(tp)['writes']==old_theme_writes);tc.close()
  ck('all actual canonical browser evidence counts',len(browser_index['portable'])==10 and len(browser_index['peers'])==20 and len(browser_index['imports'])==10 and len(browser_index['operator'])>=15 and len(browser_index['reports'])>=2)
  ck('actual no uncaught application errors',not result['errors']);ck('actual loopback only HTTP(S)',not result['externalRequests']);ck('actual no request failures or application warning observations',not result['requestFailures'] and not result['warnings'])
  failures=[x for x in result['requests'] if x['status']>=400 and urlsplit(x['url']).path!='/favicon.ico'];result['httpFailures']=[x for x in result['requests'] if x['status']>=400];save();ck('actual no failed required HTTP resource',not failures);ck('evidence serialization preserves finite typed observations without anomalies',not result['serializationAnomalies'])
  browser.close();stage('complete');save()
except Exception as e:
 result['failure']={'type':type(e).__name__,'error':str(e),'traceback':traceback.format_exc()};save();raise
finally:
 overrides.clear();server.shutdown()
