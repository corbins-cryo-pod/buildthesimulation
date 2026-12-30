"""Independent exact isolated standard production-dist NE200 sealed documentary source and two independent mathematical teaching fixtures. No device operation or physical manufacture."""
import argparse,base64,hashlib,json,math,pathlib,threading,traceback,time
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlsplit
from urllib.request import urlopen
from playwright.sync_api import sync_playwright
from PIL import Image,ImageFont
P=argparse.ArgumentParser()
for k in ['public','out','runtime22','runtime24']:P.add_argument('--'+k,type=pathlib.Path,required=True)
P.add_argument('--chrome',required=True);P.add_argument('--headful',action='store_true');args=P.parse_args();args.out.mkdir(parents=True,exist_ok=True)
CURRENT='/equipment-prototypes/06-05/current/';ENTRY=CURRENT+'index.html?evidence=1';KEY='bts.instrument.06-05.detached-teaching.v1'
SOURCES={"geometry":["/equipment/06-05/ne200.glb",505552,"96baa8bc8b985d6a61f1b211a5c05e1d1cc2cd3440a7eb9869bcb8422fe14dcb"],"rectangle":["/equipment/06-05/rectangle.mjs",981,"4d0889cedf5f41855524a284f66678bee567626199a6e4515e9a85c94978b504"],"example":["/equipment/06-05/example-rectangle.json",258,"c60d117b26d929712f89fce3799bfbcf61813d5f2a3ba8804437f3ffc5671cfa"],"manifest":["/equipment/06-05/vr.json",850,"30641188abfbd92c5b81bd333342a1aeb29a42a49909c8dd43b30211d7b45a13"]}
PROGRAM=['app.mjs?viewer-theme=1','identity.mjs','state.mjs','controller.mjs','rig.mjs','labels.mjs','display.mjs','station.css']
FLAGS=['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--force-device-scale-factor=1']
METRIC=['overall','front','rear','left','right'];MACROS=['panel','board','rectangle','orientation'];MAPS=['rectangle-map','orientation-map'];SOURCE_ROOT='Original NE200 sealed exterior and detached teaching stand 06-05'
FIXTURE_SHA='50e32c88f78e9ff3852ab4a5d50df7743232d1a2d01033186bd85dfcf3a1e72d'
FIXTURE_DATA=json.loads(args.runtime22.read_bytes());assert hashlib.sha256(args.runtime22.read_bytes()).hexdigest()==FIXTURE_SHA and args.runtime22.read_bytes()==args.runtime24.read_bytes()
FIXTURE={k:v['raw'] for k,v in FIXTURE_DATA['cases'].items()}
overrides={}
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  p=urlsplit(self.path).path
  if p=='/qa-lifecycle-host':
   payload=b'<!doctype html><meta charset="utf-8"><title>Isolated lifecycle evidence host</title><script>window.receipts=[];addEventListener("message",e=>{if(e.origin===location.origin&&e.data?.qaNE200===true)receipts.push(e.data)})</script>'
   self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(payload)));self.end_headers();self.wfile.write(payload);return
  if p in overrides:
   payload=overrides[p];self.send_response(200);self.send_header('Content-Type',self.guess_type(p));self.send_header('Content-Length',str(len(payload)));self.end_headers();self.wfile.write(payload);return
  super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(args.public.resolve())));threading.Thread(target=server.serve_forever,daemon=True).start();origin='http://127.0.0.1:'+str(server.server_port)
result={'scope':'actual isolated standard production dist; source sealed and independent mathematical fixtures only; no native Palace, actual fiber or manufacture','checks':[],'requests':[],'requestFailures':[],'externalRequests':[],'errors':[],'warnings':[],'screens':[],'captureFailures':[],'rayHits':[],'rawRecords':[],'downloads':[],'serializationAnomalies':[],'labelChecks':[],'displayProofs':[],'waitingStage':'initial','physicalHeadset':False,'nativePalace':False,'hardwareConnected':False,'measured':False,'physicalOperation':False,'manufactured':False,'deviceConnection':False,'headfulRequested':args.headful,'requestedArguments':FLAGS}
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
def diag(page):return page.evaluate('window.__ne200Inspection?.()')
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
def context(browser,viewport=None,deny_start=False,gate_lease=False,no_locks=False,source_gate=None):
 c=browser.new_context(viewport=viewport or {'width':1600,'height':1200},device_scale_factor=1,color_scheme='light',accept_downloads=True)
 c.add_init_script("""(()=>{
 const K='bts.instrument.06-05.detached-teaching.v1',area=window.localStorage,origGet=Storage.prototype.getItem,origSet=Storage.prototype.setItem,origClear=Storage.prototype.clear;
 window.__qaReads=0;window.__qaWrites=0;window.__qaAttempts=0;window.__qaEvents=[];window.__qaQuota=false;window.__qaDenyRead=DENY_START_TOKEN;
 window.__qaPeek=k=>origGet.call(area,k);window.__qaExternalSet=(k,v)=>origSet.call(area,k,v);window.__qaExternalClear=()=>origClear.call(area);
 Storage.prototype.getItem=function(k){if(this===area&&k===K){window.__qaReads++;if(window.__qaDenyRead)throw Error('test-only read denial')}return origGet.call(this,k)};
 Storage.prototype.setItem=function(k,v){if(this===area&&k===K){window.__qaAttempts++;if(window.__qaQuota)throw new DOMException('test-only quota','QuotaExceededError');const ret=origSet.call(this,k,v);window.__qaWrites++;return ret}return origSet.call(this,k,v)};
 window.__qaSuppressStorage=false;window.__qaGLEvents=[];window.__qaBlobModules=[];
 window.__qaOperatorEvents=[];window.__qaMotionActive=false;window.__qaMotionWitnesses=[];for(const type of ['pointerdown','pointerup','click','change','input'])document.addEventListener(type,e=>{if(['model','rectangle-width','rectangle-next','fixture','seed','frame','orientation-next','recover','lease'].includes(e.target.id))window.__qaOperatorEvents.push({type,trusted:e.isTrusted,id:e.target.id,value:e.target.value??null,x:e.clientX??null,y:e.clientY??null,raw:origGet.call(area,K),writes:window.__qaWrites})},true);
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
   observedRenderers.add(r);window.__qaAttachedRenderer=r;const actualRender=r.render.bind(r);r.render=(scene,camera)=>{const source=scene.getObjectByName('Original NE200 sealed exterior and detached teaching stand 06-05'),witness=window.__qaTrackRenderWitness?{callbackId:window.__qaActiveThemeCallback,raw:origGet.call(area,K),sceneUUID:scene.uuid,cameraUUID:camera.uuid,sourceUUID:source?.uuid??null,sourceVisible:!!source?.visible,canvasVisible:!r.domElement.hidden,boundIDs:['Offline_gold_rect','Authored orientation tray'].map(k=>source?.getObjectByName(k)?.uuid??null)}:null;const result=actualRender(scene,camera);window.__qaActualFrame={scene,camera,sequence:++window.__qaRenderSequence};if(witness){window.__qaRenderWitnesses.push({...witness,sequence:window.__qaRenderSequence});if(window.__qaRenderWitnesses.length>80)window.__qaRenderWitnesses.shift()}return result};
  }return r}})}
 });
 // Install an outer passive observer AFTER the actual corrected station
 // constructor has wrapped the attached renderer. It merely calls that
 // exact existing method once with the same receiver/arguments and records
 // the actual return/raw/read/write/visibility/inner sequence before/after.
 // It never calls render itself, never grants access, never resets state.
 window.__qaInstallStationBoundaryWitness=()=>{const r=window.__qaAttachedRenderer,f=window.__qaActualFrame,station=r?.render;if(!r||!f||r.domElement!==document.querySelector('#model')||typeof station!=='function')throw Error('Actual attached station renderer missing');const guardSource=Function.prototype.toString.call(station);
  if(!guardSource.includes('currentForDisplay()')||!guardSource.includes('attachedRender(s,c)')||!guardSource.includes('drawing||instance!==renderer'))throw Error('Actual station draw boundary missing');
  const capture=(s,c)=>{const src=s.getObjectByName('Original NE200 sealed exterior and detached teaching stand 06-05'),last=window.__qaActualFrame;return {sequence:window.__qaRenderSequence,raw:origGet.call(area,K),reads:window.__qaReads,writes:window.__qaWrites,sceneUUID:s.uuid,cameraUUID:c.uuid,sourceUUID:src?.uuid??null,sameScene:s===last?.scene,sameCamera:c===last?.camera,sourceVisible:!!src?.visible,canvasVisible:!r.domElement.hidden,labelsVisible:!document.querySelector('#labels').hidden,sliceVisible:!document.querySelector('#rectangle-map').hidden,monitorVisible:!document.querySelector('#orientation-map').hidden,boundIDs:['Offline_gold_rect','Authored orientation tray'].map(k=>src?.getObjectByName(k)?.uuid??null)}};
  r.render=function(s,c){if(!window.__qaTrackRenderWitness)return station.call(this,s,c);const w={callbackId:window.__qaActiveThemeCallback,receiverIsRenderer:this===r,before:capture(s,c),returned:null,thrown:null};try{const out=station.call(this,s,c);w.returned=out??null;return out}catch(err){w.thrown=String(err);throw err}finally{w.after=capture(s,c);window.__qaBoundaryWitnesses.push(w);if(window.__qaBoundaryWitnesses.length>80)window.__qaBoundaryWitnesses.shift()}};
  return {guardSource,actualThemeAttach:r.domElement.hasAttribute('data-bts-3d'),sceneUUID:f.scene.uuid,cameraUUID:f.camera.uuid,sourceUUID:f.scene.getObjectByName('Original NE200 sealed exterior and detached teaching stand 06-05')?.uuid??null,boundIDs:['Offline_gold_rect','Authored orientation tray'].map(k=>f.scene.getObjectByName(k)?.uuid??null),sequence:f.sequence}
 };
 // Passive actual monitor canvas draw calls, TextMetrics and source stroke paths.
 const C=CanvasRenderingContext2D.prototype,nativeRect=C.fillRect,nativeText=C.fillText,nativeArc=C.arc,nativeBegin=C.beginPath,nativeMove=C.moveTo,nativeLine=C.lineTo,nativeStroke=C.stroke,nativeFill=C.fill;
 window.__qaMonitorFrames={};window.__qaMonitorSeq=0;
 const monitors=['rectangle-map','orientation-map'],paths=new WeakMap(),canvasId=c=>monitors.includes(c.id)?c.id:null,frame=ctx=>window.__qaMonitorFrames[canvasId(ctx.canvas)];window.__qaMonitorCanvas=null;
 C.fillRect=function(x,y,w,h){const id=canvasId(this.canvas);if(monitors.includes(id)){const m=this.getTransform();if(x===0&&y===0&&w*m.a===this.canvas.width&&h*m.d===this.canvas.height)window.__qaMonitorFrames[id]={sequence:++window.__qaMonitorSeq,backing:[this.canvas.width,this.canvas.height],logical:[w,h],matrix:[m.a,m.b,m.c,m.d,m.e,m.f],background:this.fillStyle,texts:[],rects:[],arcs:[],strokes:[],fills:[]};const f=frame(this);if(f)f.rects.push({x,y,w,h,color:this.fillStyle,alpha:this.globalAlpha})}return nativeRect.apply(this,arguments)};
 C.fillText=function(t,x,y){const f=frame(this);if(f){const m=this.measureText(t);f.texts.push({text:String(t),x,y,font:this.font,align:this.textAlign,baseline:this.textBaseline,ink:this.fillStyle,metrics:{width:m.width,left:m.actualBoundingBoxLeft,right:m.actualBoundingBoxRight,ascent:m.actualBoundingBoxAscent,descent:m.actualBoundingBoxDescent}})}return nativeText.apply(this,arguments)};
 const nativeClose=C.closePath;C.closePath=function(){if(frame(this))paths.get(this)?.push({type:'close'});return nativeClose.apply(this,arguments)};
 C.beginPath=function(){if(frame(this))paths.set(this,[]);return nativeBegin.apply(this,arguments)};
 C.moveTo=function(x,y){if(frame(this))paths.get(this)?.push({type:'move',x,y});return nativeMove.apply(this,arguments)};
 C.lineTo=function(x,y){if(frame(this))paths.get(this)?.push({type:'line',x,y});return nativeLine.apply(this,arguments)};
 C.arc=function(x,y,r,start,end){const f=frame(this);if(f){const a={type:'arc',x,y,r,start,end};f.arcs.push(a);paths.get(this)?.push(a)}return nativeArc.apply(this,arguments)};
 C.stroke=function(){const f=frame(this);if(f)f.strokes.push({color:this.strokeStyle,width:this.lineWidth,path:[...(paths.get(this)??[])]});return nativeStroke.apply(this,arguments)};
 C.fill=function(){const f=frame(this);if(f)f.fills.push({color:this.fillStyle,path:[...(paths.get(this)??[])]});return nativeFill.apply(this,arguments)};
 // Passive storage receipts plus one explicitly controlled external native
 // restoration in the receiving document, armed only for its named QA case.
 // The genuine peer-delivered trusted StorageEvent remains untouched.
 window.__qaABAControl=null;window.__qaABAProof=[];window.__qaExternalRestoreCount=0;
 window.__qaCaptureStorageState=()=>{const f=window.__qaActualFrame,s=f?.scene.getObjectByName('Original NE200 sealed exterior and detached teaching stand 06-05'),q=id=>document.querySelector(id);return {raw:origGet.call(area,K),reads:window.__qaReads,writes:window.__qaWrites,attempts:window.__qaAttempts,sequence:window.__qaRenderSequence,sourceUUID:s?.uuid??null,sourceVisible:!!s?.visible,canvasHidden:q('#model')?.hidden??null,labelsHidden:q('#labels')?.hidden??null,chartsHidden:!!q('#rectangle-map')?.hidden&&!!q('#orientation-map')?.hidden,authorityText:q('#authority')?.textContent??null,revisionText:q('#session-revision')?.textContent??null,reportDisabled:!!q('#report-json')?.disabled,rectangleDisabled:!!q('#rectangle-json')?.disabled,rawExportDisabled:!!q('#export-raw')?.disabled,leaseDisabled:!!q('#lease')?.disabled,externalRestoreCount:window.__qaExternalRestoreCount}};
 const capturedPayload=e=>({key:e.key,oldRaw:e.oldValue,newRaw:e.newValue,trusted:e.isTrusted,local:e.storageArea===area,currentTargetWindow:e.currentTarget===window,url:e.url});
 window.addEventListener('storage',e=>{
  const relevant=e.isTrusted&&e.storageArea===area&&(e.key===K||e.key===null),suppressed=relevant&&window.__qaSuppressStorage,beforeRaw=origGet.call(area,K),cfg=window.__qaABAControl;
  if(cfg&&relevant&&!suppressed&&e.key===K&&e.oldValue===cfg.A&&e.newValue===cfg.B){window.__qaABAControl=null;const proof={mode:'controlled receiving-document external original Storage.setItem before unmodified source listener',payloadBefore:capturedPayload(e),before:window.__qaCaptureStorageState(),restored:false,error:null};try{if(beforeRaw!==cfg.B)throw Error('Controlled native B event live raw not B');origSet.call(area,K,cfg.A);window.__qaExternalRestoreCount++;proof.restored=true}catch(err){proof.error=String(err)}proof.payloadAfter=capturedPayload(e);proof.after=window.__qaCaptureStorageState();window.__qaABAProof.push(proof)}
  window.__qaEvents.push({key:e.key,clear:e.newValue===null,trusted:e.isTrusted,local:e.storageArea===area,other:e.storageArea!==area,length:e.newValue?.length??null,newRaw:e.newValue,oldRaw:e.oldValue,actualRawBefore:beforeRaw,actualRaw:origGet.call(area,K),suppressed});
  if(suppressed)e.stopImmediatePropagation()
 },true);
 for(const type of ['webglcontextlost','webglcontextrestored'])document.addEventListener(type,e=>{if(e.target.id==='model')window.__qaGLEvents.push({type,trusted:e.isTrusted,actualLost:e.target.getContext('webgl2').isContextLost()})},true);
 const nativeCreate=URL.createObjectURL.bind(URL);URL.createObjectURL=blob=>{const u=nativeCreate(blob);if(blob.type==='text/javascript'){const event={url:u,size:blob.size,type:blob.type};window.__qaBlobModules.push(event);blob.arrayBuffer().then(b=>crypto.subtle.digest('SHA-256',b)).then(b=>event.sha256=Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join(''))}return u};const nativeRevoke=URL.revokeObjectURL.bind(URL);URL.revokeObjectURL=u=>{const x=window.__qaBlobModules.find(q=>q.url===u);if(x)x.revoked=true;return nativeRevoke(u)};
 if(NO_LOCKS_TOKEN)Object.defineProperty(navigator,'locks',{configurable:true,value:undefined});window.__qaGateLease=GATE_LEASE_TOKEN;window.__qaLeaseCallbacks=[];const lockRequest=LockManager.prototype.request;
 LockManager.prototype.request=function(name,opts,fn){return lockRequest.call(this,name,opts,async lock=>{if(name===K&&lock&&window.__qaGateLease){lifePost('native-lock-offered');await new Promise(resolve=>window.__qaLeaseCallbacks.push(resolve));lifePost('late-lock-callback-enter')}try{return await fn(lock)}finally{if(name===K&&lock&&window.__qaDepartedObserved)lifePost('late-lock-callback-return')}})};
 // Actual registered station listeners remain intact. Add a passive witness
 // immediately after the real source handler, never replace or dispatch it.
 window.__qaStorageAfter=[];window.__qaLifecycle=[];window.__qaDepartedObserved=false;
 const nativeAdd=window.addEventListener.bind(window),lifePost=(kind,extra={})=>{const row={qaNE200:true,kind,path:location.pathname,raw:origGet.call(area,K),writes:window.__qaWrites,attempts:window.__qaAttempts,canvasHidden:document.querySelector('#model')?.hidden??null,labelsHidden:document.querySelector('#labels')?.hidden??null,rectangleHidden:document.querySelector('#rectangle-map')?.hidden??null,orientationHidden:document.querySelector('#orientation-map')?.hidden??null,sourceStatus:document.querySelector('#source-status')?.textContent??null,authorityText:document.querySelector('#authority')?.textContent??null,...extra};window.__qaLifecycle.push(row);if(window.parent!==window)window.parent.postMessage(row,location.origin);return row};
 const passiveStorage=e=>{if(e.isTrusted&&e.storageArea===area&&(e.key===K||e.key===null)){const q=window.__qaCaptureStorageState();window.__qaStorageAfter.push({key:e.key,newRaw:e.newValue,oldRaw:e.oldValue,actualRaw:q.raw,writes:q.writes,canvasHidden:q.canvasHidden,chartsHidden:q.chartsHidden,authorityText:q.authorityText,payload:capturedPayload(e),state:q})}};
 window.addEventListener=function(type,fn,opts){const ret=nativeAdd(type,fn,opts);if(type==='storage'&&fn?.name==='handleStorage')nativeAdd(type,passiveStorage);if(type==='pagehide'&&fn?.name==='handlePageHide'){window.__qaPagehideRegistered=true;nativeAdd(type,e=>{const native=e.isTrusted&&e.currentTarget===window&&(e.target===window||e.target===document);if(native)window.__qaDepartedObserved=true;const diagnostic=window.__ne200Inspection?.();lifePost('pagehide-after-source',{trusted:e.isTrusted,currentTargetWindow:e.currentTarget===window,targetWindow:e.target===window,targetDocument:e.target===document,persisted:e.persisted,ready:diagnostic?.ready??false,closed:diagnostic?.authority?.closed??null,writer:diagnostic?.authority?.writer??null,lease:diagnostic?.authority?.lease??null,unknown:diagnostic?.authority?.session?.unknown??null});if(native){for(const release of window.__qaLeaseCallbacks.splice(0))release();for(const release of window.__qaSourceGates.splice(0))release()}})}return ret};
 window.__qaSourceGates=[];const nativeFetch=window.fetch.bind(window),gatePath=SOURCE_GATE_TOKEN;
 if(gatePath)window.fetch=async function(input,options){const u=new URL(typeof input==='string'?input:input.url,location.href),r=await nativeFetch(input,options);if(u.pathname===gatePath){lifePost('exact-source-response-gated',{path:u.pathname,status:r.status});await new Promise(resolve=>window.__qaSourceGates.push(resolve));lifePost('source-gate-released',{path:u.pathname})}return r};
 const nativeRAF=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=fn=>{const source=Function.prototype.toString.call(fn);
 const theme=window.__qaTrackRenderWitness&&source.includes('renderer.render(...last)')&&source.includes('canvas.isConnected')&&source.includes('getScissorTest'),w=theme?{id:++window.__qaThemeCallbackID,source,scheduledSequence:window.__qaRenderSequence,ran:false}:null;if(w)window.__qaThemeRAF.push(w);
 return nativeRAF(ts=>{const previous=window.__qaActiveThemeCallback;if(w){w.sequenceBefore=window.__qaRenderSequence;w.rawBefore=origGet.call(area,K);w.ran=true;window.__qaActiveThemeCallback=w.id}try{return fn(ts)}finally{if(w){w.sequenceAfter=window.__qaRenderSequence;w.rawAfter=origGet.call(area,K);window.__qaActiveThemeCallback=previous}}})};
 })()""".replace("DENY_START_TOKEN","true" if deny_start else "false").replace("GATE_LEASE_TOKEN","true" if gate_lease else "false").replace("NO_LOCKS_TOKEN","true" if no_locks else "false").replace("SOURCE_GATE_TOKEN",json.dumps(source_gate)))
 return c
def page_new(c):p=c.new_page();monitor(p);return p
def ready(p,writer=True):
 p.goto(origin+ENTRY,wait_until='domcontentloaded',timeout=60000)
 p.wait_for_function('()=>window.__ne200Inspection?.().ready===true && !!window.__ne200Inspection().authority',timeout=45000)
 if writer:p.wait_for_function('()=>window.__ne200Inspection().authority.writer===true',timeout=45000)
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
 obs=p.evaluate("""a=>{const measure=v=>v===null?null:{length:v.length,units:Array.from({length:v.length},(_,i)=>v.charCodeAt(i))};return {storage:measure(window.__qaPeek(a[0])),authority:a[1]?measure(window.__ne200Inspection().authority.session.raw):undefined}}""",[KEY,authority])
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
 return p.evaluate("""()=>{const a=window.__ne200Inspection().authority,s=a.session,raw=s.raw;if(raw!==String.fromCharCode(120,0,55296,13,10))throw Error('Malformed repair authority raw differs from exact code-unit sentinel');return {...a,session:{...s,raw:null,rawTransportOmittedForExactNumericWitness:true,forensicUnits:Array.from({length:raw.length},(_,i)=>raw.charCodeAt(i))}}}""")
def forensic_flags(p):
 return p.evaluate("""()=>{const a=window.__ne200Inspection().authority,s=a.session;return {writer:a.writer,invalid:s.invalid,rawKnown:s.rawKnown,unknown:s.unknown,oversize:s.oversize}}""")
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
 d=diag(p);return d['authority']['session']['unknown'] and not d['authority']['writer'] and d['authority']['session']['raw'] is None and d['authority']['session']['snapshot'] is None and not d['poseVisible'] and d['actual'] is None and not d['maps']['visible'] and all(p.locator('#'+k).is_hidden() for k in ['model','rectangle-map','orientation-map','labels']) and all(p.locator('#'+k).is_disabled() for k in ['report-json','rectangle-json','export-raw','export-forensic','lease']) and d['lastRay'] is None and d['lastAction'] is None and d['displayProof'] is None
def unlock(p):p.wait_for_function('async k=>!(await navigator.locks.query()).held.some(x=>x.name===k)',arg=KEY,timeout=15000)
def lose(p):
 p.evaluate("""()=>{const gl=document.querySelector('#model').getContext('webgl2'),e=gl.getExtension('WEBGL_lose_context');if(!e)throw Error('Actual loss extension missing');window.__qaLoss=e;e.loseContext()}""")
 p.wait_for_function('()=>document.querySelector("#model").getContext("webgl2").isContextLost()&&!window.__ne200Inspection().authority.writer&&window.__qaGLEvents.some(e=>e.type==="webglcontextlost"&&e.trusted&&e.actualLost)',timeout=20000)
def restore(p,known=True):
 p.evaluate('()=>window.__qaLoss.restoreContext()')
 p.wait_for_function('()=>!document.querySelector("#model").getContext("webgl2").isContextLost()&&window.__qaGLEvents.some(e=>e.type==="webglcontextrestored"&&e.trusted&&!e.actualLost)',timeout=30000)
 if known:p.wait_for_function('()=>window.__ne200Inspection().authority.healthy',timeout=15000)
 else:p.wait_for_function('()=>window.__ne200Inspection().authority.session.unknown',timeout=15000)
def wait_writer(p):p.wait_for_function('()=>window.__ne200Inspection().authority.writer',timeout=20000)
def wait_peer(p):p.wait_for_function('()=>window.__ne200Inspection().authority.healthy&&!window.__ne200Inspection().authority.waiting',timeout=20000)
def source_bytes(page,url,expected):
 responses=response_objects.get((page,origin+url),[]);assert responses,'Required exact response absent: '+url
 resp=responses[-1];body=resp.body()
 with urlopen(origin+url) as r:refetch=r.read();status=r.status
 disk=(args.public/urlsplit(url).path.lstrip('/')).read_bytes()
 row={'url':resp.url,'status':resp.status,'refetchStatus':status,'browserBytes':len(body),'browserSHA256':sha(body),'refetchSHA256':sha(refetch),'diskSHA256':sha(disk)}
 result.setdefault('resourceIdentity',[]).append(row);save();ck('actual browser/refetch/disk resource exact '+url,resp.status==200 and status==200 and body==refetch==disk==expected)
 return body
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
 return p.evaluate("""async k=>{const f=window.__qaActualFrame,src=f?.scene.getObjectByName('Original NE200 sealed exterior and detached teaching stand 06-05'),q=id=>document.querySelector(id);return {drift:window.__qaThemeDrift,witnesses:window.__qaRenderWitnesses,boundary:window.__qaBoundaryWitnesses,callbacks:window.__qaThemeRAF,afterSequence:window.__qaRenderSequence,raw:window.__qaPeek(k),writes:window.__qaWrites,held:(await navigator.locks.query()).held.filter(x=>x.name===k).map(x=>x.name),passive:{sceneUUID:f?.scene?.uuid??null,cameraUUID:f?.camera?.uuid??null,sourceUUID:src?.uuid??null,sourceVisible:!!src?.visible,canvasVisible:!q('#model').hidden,labelsVisible:!q('#labels').hidden,sliceVisible:!q('#rectangle-map').hidden,monitorVisible:!q('#orientation-map').hidden,reportDisabled:q('#report-json').disabled,rawExportDisabled:q('#export-raw').disabled,rows:0,nodes:0,edits:0,theme:document.documentElement.dataset.theme}}}""",KEY)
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

def settle(p):
 p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
def rect_full(r,v):
 return r['x']>=0 and r['y']>=0 and r['x']+r['width']<=v[0] and r['y']+r['height']<=v[1]
def layout(p,selector='#model'):
 return p.evaluate("""sel=>{const r=document.querySelector(sel).getBoundingClientRect(),c=document.querySelector('#model').getBoundingClientRect(),b=document.querySelector('#metric-bar i').getBoundingClientRect();return {rootWidth:document.documentElement.clientWidth,rootScroll:document.documentElement.scrollWidth,bodyScroll:document.body.scrollWidth,scrollX,scrollY,dpr:devicePixelRatio,viewport:[innerWidth,innerHeight],focus:document.body.dataset.modelFocus==='true',rect:{x:r.x,y:r.y,width:r.width,height:r.height},canvas:{x:c.x,y:c.y,width:c.width,height:c.height},barWidth:b.width}}""",selector)
def capture(p,name,selector='#model',prepare=True,full=True):
 row={'file':name,'selector':selector,'before':layout(p,selector),'cameraBefore':diag(p)['camera'],'rawBefore':session_raw(p),'writesBefore':counts(p)['writes']}
 try:
  if prepare:p.locator(selector).evaluate("e=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
  p.evaluate('document.fonts.ready');settle(p);row['layout']=layout(p,selector);row['cameraAfter']=diag(p)['camera'];row['rawAfter']=session_raw(p);row['writesAfter']=counts(p)['writes']
  path=args.out/name;p.screenshot(path=str(path),timeout=20000,animations='disabled')
  with Image.open(path) as integrity:integrity.verify()
  with Image.open(path) as im:
   row.update(format=im.format,width=im.width,height=im.height,sha256=sha(path.read_bytes()))
   if full:
    r=row['layout']['rect'];crop=im.crop((math.ceil(r['x']),math.ceil(r['y']),math.floor(r['x']+r['width']),math.floor(r['y']+r['height']))).convert('RGB')
    colors=crop.getcolors(crop.width*crop.height);row['composedCrop']={'width':crop.width,'height':crop.height,'distinctColors':len(colors),'mostFrequent':max(n for n,_ in colors),'pixels':crop.width*crop.height}
  result['screens'].append(row);save()
  L=row['layout'];ck('actual native composed '+name,row['format']=='PNG' and [row['width'],row['height']]==L['viewport'] and L['dpr']==1 and L['rootWidth']==L['rootScroll'] and L['bodyScroll']<=L['rootWidth'] and L['scrollX']==0 and row['cameraBefore']==row['cameraAfter'] and row['rawBefore']==row['rawAfter'] and row['writesBefore']==row['writesAfter'] and (not full or rect_full(L['rect'],L['viewport']) and row['composedCrop']['distinctColors']>12 and row['composedCrop']['mostFrequent']<row['composedCrop']['pixels']*.995))
  return row
 except Exception as e:result['captureFailures'].append({'file':name,'error':str(e),'partial':row});save();raise
def camera_vertices(p,k):
 return p.evaluate("""async name=>{const T=await import('/vendor/three/three.module.js'),f=window.__qaActualFrame,s=f.scene.getObjectByName('Original NE200 sealed exterior and detached teaching stand 06-05'),c=f.camera,rows=[];s.updateMatrixWorld(true);c.updateMatrixWorld(true);let x=0,y=0,z=0,n=0;const v=new T.Vector3();for(const o of s.children){const selected=name==='rectangle'?o.name==='Offline_gold_rect':name==='orientation'?o.name==='Authored orientation tray'||o.name.startsWith('Authored synthetic axis'):name==='board'?o.name==='Offline_gold_rect'||o.name==='Offline_rectangle_board'||o.name==='Authored orientation tray'||o.name.startsWith('Authored synthetic axis'):!['panel'].includes(name)?true:false;if(!selected)continue;const b=o.geometry.attributes.position;rows.push({name:o.name,uuid:o.uuid,vertices:b.count});for(let i=0;i<b.count;i++){v.fromBufferAttribute(b,i).applyMatrix4(o.matrixWorld).project(c);x=Math.max(x,Math.abs(v.x));y=Math.max(y,Math.abs(v.y));z=Math.max(z,Math.abs(v.z));n++}}return {x,y,z,n,rows,sourceUUID:s.uuid,visible:s.visible,zoom:c.zoom,orthographic:c.isOrthographicCamera,width:(c.right-c.left)/c.zoom}}""",k)
def label_proof(p,name):
 d=diag(p);row=p.evaluate("""()=>{const c=document.querySelector('#model').getBoundingClientRect();return [...document.querySelectorAll('#labels span:not([hidden])')].map(e=>{const r=e.getBoundingClientRect();return {kind:e.dataset.anchor,text:e.textContent,relative:{left:r.left-c.left,top:r.top-c.top,right:r.right-c.left,bottom:r.bottom-c.top},pointer:getComputedStyle(e).pointerEvents}})}""");L=d['labelLayout'];result['labelChecks'].append({'name':name,'native':row,'layout':L});save()
 def overlaps(a,b):return a['left']<b['right'] and a['right']>b['left'] and a['top']<b['bottom'] and a['bottom']>b['top']
 if L is None:ck('actual source label layout present '+name,False);return
 ck('actual collision-aware model labels do not cover protected display or each other '+name,bool(row) and all(x['pointer']=='none' and x['kind'] in L['eligible'] and x['relative']['left']>=0 and x['relative']['top']>=0 and x['relative']['right']<=L['width']+.02 and x['relative']['bottom']<=L['height']+.02 for x in row) and all(not overlaps(a['relative'],b['relative']) for i,a in enumerate(row) for b in row[i+1:]) and all(not overlaps(a['relative'],b) for a in row for b in L['protectedRects']))
def metric(p,name,k,prepare=True):
 set_view(p,k);r=capture(p,name,prepare=prepare);v=camera_vertices(p,k);d=diag(p);w={'overall':2.10,'front':2.10,'rear':2.10,'left':2.10,'right':2.10,'panel':.78,'board':.34,'rectangle':.27,'orientation':.10}[k];b={'overall':.25,'front':.25,'rear':.25,'left':.25,'right':.25,'panel':.10,'board':.05,'rectangle':.05,'orientation':.01}[k];r['actualVertices']=v;save()
 L=r['layout'];ck('actual metric source geometry and scale '+name,v['visible'] and v['orthographic'] and v['zoom']==1 and v['width']==w and d['camera']['horizontalWidthM']==w and abs(L['barWidth']-b/w*L['canvas']['width'])<=1 and (k=='panel' or v['n']>100 and max(v['x'],v['y'],v['z'])<=1) and (k not in METRIC or len(v['rows'])==70))
 label_proof(p,name)
 if k in ['rectangle','orientation']:
  expected='Offline_gold_rect' if k=='rectangle' else 'Authored orientation tray';actual=diag(p)['labelLayout'];ck('actual visible named detached macro label '+name,actual is not None and any(q['kind']==expected for q in actual['visible']))
 return r
def ray_probe(p,kind):
 return p.evaluate("""async k=>{const d=window.__ne200Inspection(),a=d.targets[k];if(!a)return null;const T=await import('/vendor/three/three.module.js'),f=window.__qaActualFrame,s=f.scene.getObjectByName('Original NE200 sealed exterior and detached teaching stand 06-05'),c=document.querySelector('#model'),r=c.getBoundingClientRect(),ray=new T.Raycaster(),rows=[];for(const dx of [0,-1,1,-2,2])for(const dy of [0,-1,1,-2,2]){const x=Math.round(a.x)+dx,y=Math.round(a.y)+dy;if(x<r.left||x>=r.right||y<r.top||y>=r.bottom||document.elementFromPoint(x,y)!==c)continue;ray.setFromCamera(new T.Vector2(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height),f.camera);const hits=ray.intersectObject(s,true).filter(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true});if(!hits.length)continue;const h=hits[0],n=h.object.userData.detachedOrientation?'Authored orientation tray':h.object.name;rows.push({x,y,sourceName:n,mesh:h.object.name,uuid:h.object.uuid,original:!!h.object.userData.original,authored:!!h.object.userData.detachedOrientation,point:h.point.toArray()})}return {anchor:a,rows,chosen:rows.find(x=>x.sourceName===k)??null}}""",kind)
def original_name_glyph_probe(p):
 # The original blue NE200 lettering consists of disconnected glyph strokes.
 # Sparse AABB label anchors can legitimately miss them. Only this named
 # inert original source uses a bounded true-mesh integer interior search.
 return p.evaluate("""async()=>{const d=window.__ne200Inspection(),k='NE200_model_name',T=await import('/vendor/three/three.module.js'),f=window.__qaActualFrame,s=f.scene.getObjectByName('Original NE200 sealed exterior and detached teaching stand 06-05'),c=document.querySelector('#model'),r=c.getBoundingClientRect(),mesh=s?.getObjectByName(k),cam=f.camera,ray=new T.Raycaster(),v=new T.Vector3();if(d.targets[k]!==undefined||!d.actual||d.actual.sourceUUID!==s?.uuid||!mesh?.isMesh||mesh.parent!==s||!mesh.visible||!mesh.userData.original||!s.visible||c.hidden||!cam.isOrthographicCamera||cam.zoom!==1||d.camera.view!=='overall'||d.camera.horizontalWidthM!==2.10||mesh.geometry.attributes.position.count!==73||mesh.geometry.index.count!==201||!(mesh.geometry.attributes.position.array instanceof Float32Array))throw Error('Exact current original glyph/source/camera/omitted anchor contract absent');const identity=d.actual.sourceTransforms.find(q=>q.name===k);if(!identity||identity.uuid!==mesh.uuid)throw Error('Original glyph UUID not bound to current verified source');const vertices=[];for(let i=0;i<mesh.geometry.attributes.position.count;i++){v.fromBufferAttribute(mesh.geometry.attributes.position,i).applyMatrix4(mesh.matrixWorld).project(cam);if(!Number.isFinite(v.x+v.y+v.z)||Math.abs(v.z)>1)throw Error('Original glyph projects outside source depth');vertices.push({x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2,z:v.z})}const projected={left:Math.min(...vertices.map(q=>q.x)),right:Math.max(...vertices.map(q=>q.x)),top:Math.min(...vertices.map(q=>q.y)),bottom:Math.max(...vertices.map(q=>q.y))},bounds={left:Math.max(Math.ceil(r.left),Math.ceil(projected.left)),right:Math.min(Math.ceil(r.right)-1,Math.floor(projected.right)),top:Math.max(Math.ceil(r.top),Math.ceil(projected.top)),bottom:Math.min(Math.ceil(r.bottom)-1,Math.floor(projected.bottom))};if(bounds.right<bounds.left||bounds.bottom<bounds.top||((bounds.right-bounds.left+1)*(bounds.bottom-bounds.top+1))>8192)throw Error('Bounded original visible glyph integer scan invalid');const sample=(x,y)=>{const owned=x>=r.left&&x<r.right&&y>=r.top&&y<r.bottom&&document.elementFromPoint(x,y)===c;if(!owned)return {x,y,owned,sourceName:null,mesh:null,uuid:null,original:false,authored:false,point:null};ray.setFromCamera(new T.Vector2(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height),cam);const hits=ray.intersectObject(s,true).filter(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true}),h=hits[0];if(!h)return {x,y,owned,sourceName:null,mesh:null,uuid:null,original:false,authored:false,point:null};return {x,y,owned,sourceName:h.object.userData.detachedOrientation?'Authored orientation tray':h.object.name,mesh:h.object.name,uuid:h.object.uuid,original:!!h.object.userData.original,authored:!!h.object.userData.detachedOrientation,point:h.point.toArray()}};const same=q=>q.owned&&q.sourceName===k&&q.mesh===k&&q.uuid===mesh.uuid&&q.original&&!q.authored;const rows=[],matches=[],robust=[];for(let x=bounds.left;x<=bounds.right;x++)for(let y=bounds.top;y<=bounds.bottom;y++){const center=sample(x,y);rows.push(center);if(!same(center))continue;const neighbors=[];for(const dx of [-.25,0,.25])for(const dy of [-.25,0,.25])neighbors.push({dx,dy,...sample(x+dx,y+dy)});const q={...center,neighbors};matches.push(q);if(neighbors.length===9&&neighbors.every(same))robust.push(q)}return {method:'actual-current-original-glyph-integer-interior',anchor:null,anchorAbsent:true,sourceUUID:s.uuid,meshUUID:mesh.uuid,meshVertices:vertices.length,meshTriangles:mesh.geometry.index.count/3,sceneUUID:f.scene.uuid,cameraUUID:cam.uuid,canvasRect:{x:r.x,y:r.y,width:r.width,height:r.height},camera:d.camera,projectedBounds:projected,integerBounds:bounds,scanned:rows.length,matched:matches.length,robust:robust.length,rows,matches,chosen:robust[0]??null}}""")
def source_ray(p,kind,view,name,event=None):
 set_view(p,view);p.locator('#model').evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})");settle(p);before=diag(p);raw=session_raw(p);n=counts(p)['writes'];probe=ray_probe(p,kind)
 if kind=='NE200_model_name' and probe is None:probe=original_name_glyph_probe(p)
 result['rayHits'].append({'name':name,'kind':kind,'view':view,'probe':probe,'before':before,'rawBefore':raw,'writesBefore':n});save()
 ck('actual closest integer native source candidate '+name,probe is not None and probe['chosen'] is not None);q=probe['chosen']
 if kind=='NE200_model_name':
  names=[v for v in before['actual']['sourceTransforms'] if v['name']==kind]
  ck('actual omitted sparse anchor has robust genuine original disconnected glyph interior',probe.get('method')=='actual-current-original-glyph-integer-interior' and probe['anchor'] is None and probe['anchorAbsent'] and kind not in before['targets'] and len(names)==1 and probe['sourceUUID']==before['actual']['sourceUUID'] and probe['meshUUID']==names[0]['uuid']==q['uuid'] and probe['meshVertices']==73 and probe['meshTriangles']==67 and probe['camera']==before['camera'] and probe['scanned']==len(probe['rows']) and 0<probe['robust']<=probe['matched']<=probe['scanned']<=8192 and q['owned'] and q['original'] and not q['authored'] and q['mesh']==q['sourceName']==kind and type(q['x']) is int and type(q['y']) is int and len(q['neighbors'])==9 and {(v['dx'],v['dy']) for v in q['neighbors']}=={(x,y) for x in [-.25,0,.25] for y in [-.25,0,.25]} and all(v['owned'] and v['sourceName']==v['mesh']==kind and v['uuid']==q['uuid'] and v['original'] and not v['authored'] and v['x']==q['x']+v['dx'] and v['y']==q['y']+v['dy'] for v in q['neighbors']))
 ev0=p.evaluate('window.__qaOperatorEvents.length');p.mouse.click(q['x'],q['y']);settle(p);after=diag(p);events=p.evaluate('n=>window.__qaOperatorEvents.slice(n)',ev0);actual=after['lastRay'];new=session_raw(p);row=result['rayHits'][-1];row.update(after=after,events=events,rawAfter=new,writesAfter=counts(p)['writes']);save()
 ck('actual native trusted ray matches original nearest visible surface '+name,actual and actual['hit']['sourceName']==kind and actual['hit']['uuid']==q['uuid'] and actual['hit']['original']==q['original'] and bool([e for e in events if e['id']=='model' and e['type']=='pointerup' and e['trusted'] and e['x']==q['x'] and e['y']==q['y']]) and actual['accepted']==bool(event) and actual['action']==event and (new!=raw)==bool(event) and counts(p)['writes']==n+int(bool(event)))
 if kind=='NE200_model_name':
  ck('actual trusted original name glyph click inert with exact same camera and durable source',after['camera']==before['camera'] and after['actual']['sourceUUID']==before['actual']['sourceUUID'] and after['actual']['sourceTransforms']==before['actual']['sourceTransforms'] and actual['hit']['name']==kind and actual['hit']['uuid']==q['uuid'] and actual['hit']['original'] and not actual['hit']['authoredOrientation'] and actual['action'] is None and not actual['accepted'] and new==raw and counts(p)['writes']==n)
 if event:
  ck('actual exact one canonical native source action '+name,json.loads(new)['events'][-1]==event)
  retain(p,name)
 return after
def native_select(p,selector,value,event,name):
 before=session_raw(p);n=counts(p)['writes'];e0=p.evaluate('window.__qaOperatorEvents.length');loc=p.locator(selector);loc.focus();opts=loc.locator('option');values=opts.evaluate_all('(a)=>a.map(x=>x.value)');idx=values.index(str(value));old=values.index(loc.input_value());delta=idx-old
 ck('native selector target differs '+name,delta!=0)
 loc.press('ArrowDown' if delta>0 else 'ArrowUp') if abs(delta)==1 else loc.press('End' if idx==len(values)-1 else 'Home')
 settle(p);events=p.evaluate('n=>window.__qaOperatorEvents.slice(n)',e0);after=session_raw(p);result.setdefault('nativeSelects',[]).append({'name':name,'before':before,'after':after,'writesBefore':n,'writesAfter':counts(p)['writes'],'events':events});save()
 ck('actual trusted native selector '+name,loc.input_value()==str(value) and after!=before and counts(p)['writes']==n+1 and json.loads(after)['events'][-1]==event and any(e['type']=='change' and e['trusted'] and e['value']==str(value) for e in events))
 retain(p,name)
def render_report(p,expect):
 d=diag(p);r=d['diagnostic'];a=d['actual'];s=d['authority']['session']['snapshot'];ck('actual source and detached identity revision '+expect,r is not None and a['sourceDraws']==53 and a['sourceTriangles']==8823 and a['cabinetDraws']==45 and a['cabinetSealed'] and a['trayOnBoard'] and a['detachedGapM']>.00599 and a['tileUntranslated'] and len(a['orientationLines'])==16 and r['rectangle']['revision']==s['rectRevision'] and r['orientationRevision']==s['orientationRevision'] and all(r[k] is False and r['orientation'][k] is False for k in ['physical','measured','manufactured','deviceConnection']))
 return d
def compare_source(a,b,name):
 x,y=a['actual'],b['actual'];ck('same source assembly and static cabinet/stand exact matrices '+name,x['sourceUUID']==y['sourceUUID'] and x['trayUUID']==y['trayUUID'] and x['tileUUID']==y['tileUUID'] and [q['uuid'] for q in x['orientationLines']]==[q['uuid'] for q in y['orientationLines']] and [q for q in x['sourceTransforms'] if q['name']!='Offline_gold_rect']==[q for q in y['sourceTransforms'] if q['name']!='Offline_gold_rect'])
def chart_capture(p,name,map_id):
 row=capture(p,'chart-'+name+'.png','#'+map_id);d=diag(p);f=p.evaluate("(id)=>window.__qaMonitorFrames[id]",map_id);data=p.locator('#'+map_id).evaluate("e=>e.toDataURL('image/png')");native=base64.b64decode(data.split(',',1)[1],validate=True);path=args.out/('native-'+name+'.png');path.write_bytes(native);native2=path.read_bytes();assert native==native2
 r=row['layout']['rect'];scalex=r['width']/f['logical'][0];scaley=r['height']/f['logical'][1];texts=[];bg=f['background'];expected=d['displayProof']['rectangle' if map_id=='rectangle-map' else 'orientation']
 with Image.open(path) as integrity:integrity.verify()
 with Image.open(path) as im:
  rgb=im.convert('RGB');actual_bg=tuple(int(bg[i:i+2],16) for i in [1,3,5]);native_size=list(rgb.size)
  for t in f['texts']:
   m=t['metrics'];x1=t['x']-m['left'];x2=t['x']+m['right'];y1=t['y']-m['ascent'];y2=t['y']+m['descent'];a=max(0,math.floor(x1*2));b=max(0,math.floor(y1*2));c=min(rgb.width,math.ceil(x2*2));e=min(rgb.height,math.ceil(y2*2));crop=rgb.crop((a,b,c,e));ink=sum(max(abs(q[i]-actual_bg[i]) for i in range(3))>45 for q in crop.getdata())
   texts.append({'text':t['text'],'font':t['font'],'ink':ink,'bounds':[x1,y1,x2,y2],'cssGlyphHeight':(y2-y1)*scaley,'actualInkRGB':list(actual_bg),'pixelArea':crop.width*crop.height})
 row={'name':name,'map':map_id,'nativeFile':path.name,'bytes':len(native),'sha256':sha(native),'nativeSize':native_size,'frame':f,'expectedReport':expected,'cssScale':[scalex,scaley],'textMetrics':texts,'raw':session_raw(p),'writes':counts(p)['writes'],'composed':row};result['displayProofs'].append(row);save()
 def disjoint(a,b):return a[2]<=b[0] or b[2]<=a[0] or a[3]<=b[1] or b[3]<=a[1]
 ck('actual native chart exact source dimensions/text/path data '+name,native_size==f['backing']==[2*f['logical'][0],2*f['logical'][1]] and f['matrix']==[2,0,0,2,0,0] and f['logical']==[expected['width'],expected['height']] and [x['text'] for x in f['texts']]==[x['text'] for x in expected['texts']] and bool(texts) and all(x['ink']>0 and x['bounds'][0]>=0 and x['bounds'][1]>=0 and x['bounds'][2]<=f['logical'][0] and x['bounds'][3]<=f['logical'][1] and x['cssGlyphHeight']>=9 for x in texts) and all(disjoint(a['bounds'],b['bounds']) for i,a in enumerate(texts) for b in texts[i+1:]))
 if map_id=='orientation-map':
  o=d['diagnostic']['orientation'];ck('actual chart finite 16 plotted axes and exact bin counts '+name,len(expected['paths'])==16 and [x['count'] for x in expected['bars']]==o['bins'] and expected['C']==o['CNumerator'] and expected['S']==o['SNumerator'] and expected['order']==o['axialOrder'] and len(f['strokes'])>=19 and all(any(q['path']==[{'type':'move','x':a['pxFrom'][0],'y':a['pxFrom'][1]},{'type':'line','x':a['pxTo'][0],'y':a['pxTo'][1]}] for q in f['strokes']) for a in expected['paths']))
 else:
  r=d['diagnostic']['rectangle'];ck('actual chart original rectangle exact geometry '+name,expected['selected']==[r['width'],r['height']] and expected['area']==r['area']==100 and expected['perimeter']==r['perimeter'] and expected['revision']==r['revision'])
 return row
def formula_capture(p,name):
 # Exact current source DOM text and actual composed pixels, no added render
 # or font substitution. Each native character Range is measured in its
 # actual shipped font; the crop is taken from the unscaled composed PNG.
 selector='.scientific > div:nth-child(2) > p:first-of-type';needle='|mean exp(2iθ)|'
 shotrow=capture(p,'formula-'+name+'.png',selector)
 dom=p.evaluate("""a=>{const e=document.querySelector(a[0]),needle=a[1],tw=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let n,index=-1;while(n=tw.nextNode()){index=n.data.indexOf(needle);if(index>=0)break}if(!n||index<0)throw Error('Exact current formula text absent');const css=getComputedStyle(e),family=css.fontFamily.split(',')[0].trim().replace(/["']/g,''),rect=r=>({x:r.x,y:r.y,width:r.width,height:r.height}),range=document.createRange();range.setStart(n,index);range.setEnd(n,index+needle.length);const full=rect(range.getBoundingClientRect()),individual=[];for(let pos=0;pos<needle.length;pos++){const q=document.createRange();q.setStart(n,index+pos);q.setEnd(n,index+pos+1);individual.push({char:needle[pos],code:needle.charCodeAt(pos),rect:rect(q.getBoundingClientRect())})}let bg=null;for(let q=e;q;q=q.parentElement){const a=getComputedStyle(q).backgroundColor;if(a!=='rgba(0, 0, 0, 0)'&&a!=='transparent'){bg=a;break}}return {text:e.textContent,needle:range.toString(),full,individual,background:bg,color:css.color,fontFamily:css.fontFamily,actualFamily:family,fontSize:css.fontSize,fontWeight:css.fontWeight,fontCheck:document.fonts.check(css.fontSize+' '+family,needle),matchingFontFaces:[...document.fonts].filter(x=>x.family.replace(/["']/g,'')===family).map(x=>({family:x.family,status:x.status,weight:x.weight,style:x.style})),theme:document.documentElement.dataset.theme}}""",[selector,needle])
 post=layout(p,selector);path=args.out/shotrow['file'];font_file=args.public/'fonts/tex-gyre-schola/texgyreschola-regular.otf';font=ImageFont.truetype(str(font_file),size=round(float(dom['fontSize'].removesuffix('px'))))
 def mask(c):
  q=font.getmask(c);b=bytes(q);return {'size':list(q.size),'ink':sum(b),'sha256':sha(b)}
 missing=[mask(c) for c in ['〈','〉','\U0010ffff']];reference=[{'char':c,**mask(c)} for c in dict.fromkeys(needle)]
 def rgb(s):
  assert isinstance(s,str) and s.startswith('rgb(') and s.endswith(')'),s
  return tuple(int(x.strip()) for x in s[4:-1].split(','))
 bg=rgb(dom['background']);ink=rgb(dom['color']);pixels=[]
 with Image.open(path) as image:
  im=image.convert('RGB')
  for char in dom['individual']:
   r=char['rect'];box=(max(0,math.floor(r['x'])),max(0,math.floor(r['y'])),min(im.width,math.ceil(r['x']+r['width'])),min(im.height,math.ceil(r['y']+r['height'])));g=im.crop(box);observed=sum(max(abs(q[i]-bg[i]) for i in range(3))>45 for q in g.getdata());pixels.append({'char':char['char'],'box':list(box),'nativeInkPixels':observed,'area':g.width*g.height})
  r=dom['full'];box=(math.floor(r['x']),math.floor(r['y']),math.ceil(r['x']+r['width']),math.ceil(r['y']+r['height']));crop=im.crop(box);out=args.out/('formula-native-'+name+'.png');crop.save(out)
 row={'name':name,'actualDOM':dom,'actualFontSHA256':sha(font_file.read_bytes()),'missingReferenceMasks':missing,'replacementReferenceMasks':reference,'nativePerCharacterInk':pixels,'nativeCrop':out.name,'nativeCropSHA256':sha(out.read_bytes()),'nativeCropDimensions':list(crop.size),'nativeCropBox':list(box),'backgroundRGB':list(bg),'textRGB':list(ink),'postLayout':post,'composedFile':shotrow['file'],'composedSHA256':shotrow['sha256'],'scope':'Actual shipped Schola font glyph masks and actual DOM/composed unscaled pixels; visual legibility also independently inspected, no new source render.'};result.setdefault('formulaProofs',[]).append(row);save()
 ref_by={q['char']:{k:v for k,v in q.items() if k!='char'} for q in reference}
 ck('actual pinned original Schola supports every corrected formula glyph and lacks legacy bracket glyphs '+name,row['actualFontSHA256']=='c362df3941cb94782e1407ba1d76fd3023d03397218f75d9b163e235c0dbef2c' and missing[0]==missing[1]==missing[2] and all((c==' ' and q['ink']==0) or (c!=' ' and q['ink']>0 and q!=missing[0]) for c,q in ref_by.items()))
 ck('actual current DOM exact formula visible in original loaded font and native composed glyph regions '+name,dom['needle']==needle and 'Axial order is '+needle+'.' in dom['text'] and '〈' not in dom['text'] and '〉' not in dom['text'] and '(dx²−dy², 2dxdy)/(dx²+dy²)' in dom['text'] and dom['actualFamily']=='Schola' and dom['fontCheck'] and any(q['status']=='loaded' and q['weight'] in ['normal','400'] for q in dom['matchingFontFaces']) and post==shotrow['layout'] and dom['theme']==name.split('-')[-1] and rect_full(dom['full'],post['viewport']) and [q['char'] for q in dom['individual']]==list(needle) and [q['char'] for q in pixels]==list(needle) and all(rect_full(q['rect'],post['viewport']) and q['rect']['width']>0 and q['rect']['height']>0 for q in dom['individual']) and all(q['area']>0 and (q['char']==' ' or q['nativeInkPixels']>0) for q in pixels) and max(abs(bg[i]-ink[i]) for i in range(3))>45)
 return row
def native_report(p,name,selector,expected):
 data=download(p,selector,name+'.json');parsed=json.loads(data);ck('actual exact derived report export '+name,parsed==expected)
 row={'name':name,'file':name+'.json','sha256':sha(data),'expected':expected};browser_index['reports'].append(row);save()
def lifecycle_case(browser,kind):
 source_gate={'before-teaching':'/equipment/06-05/rectangle.mjs','before-geometry':'/equipment/06-05/ne200.glb'}.get(kind)
 c=context(browser,gate_lease=kind=='pending',source_gate=source_gate);host=page_new(c);host.goto(origin+'/qa-lifecycle-host');host.evaluate("u=>{const f=document.createElement('iframe');f.name='station';f.id='station';f.style.cssText='width:1440px;height:1000px';f.src=u;document.body.append(f)}",origin+ENTRY);host.wait_for_function("()=>!!document.querySelector('#station').contentWindow.__qaPagehideRegistered",timeout=45000);fr=host.frame(name='station');assert fr
 if source_gate:host.wait_for_function("()=>receipts.some(r=>r.kind==='exact-source-response-gated')",timeout=45000);fr.wait_for_function("()=>window.__qaSourceGates.length===1",timeout=15000)
 elif kind=='pending':host.wait_for_function("()=>receipts.some(r=>r.kind==='native-lock-offered')",timeout=45000);fr.wait_for_function("()=>window.__qaLeaseCallbacks.length===1",timeout=15000)
 else:
  fr.wait_for_function("()=>window.__ne200Inspection?.()?.authority?.writer===true",timeout=45000);fr.locator('#rectangle-next').click();fr.wait_for_function("k=>window.__qaPeek(k)!==null",arg=KEY)
  # Synthetic/wrong target does not close the registered real source.
  fr.evaluate("""()=>{window.dispatchEvent(new PageTransitionEvent('pagehide'));document.querySelector('#model').dispatchEvent(new PageTransitionEvent('pagehide',{bubbles:true}))}""")
  ck('actual synthetic pagehide and wrong-source-target events inert',diag(fr)['authority']['writer'] and diag(fr)['poseVisible'] and counts(fr)['writes']==1)
 before={'raw':session_raw(fr),'writes':counts(fr)['writes'],'diagnostic':diag(fr),'receipts':host.evaluate('receipts')};host.evaluate("()=>{document.querySelector('#station').src='/qa-lifecycle-host?replacement=1'}")
 host.wait_for_function("()=>receipts.some(r=>r.kind==='pagehide-after-source'&&r.trusted)",timeout=20000);host.wait_for_function("()=>document.querySelector('#station').contentWindow.location.pathname==='/qa-lifecycle-host'",timeout=20000)
 host.wait_for_function("async k=>!(await navigator.locks.query()).held.some(q=>q.name===k)",arg=KEY,timeout=20000);receipts=host.evaluate('receipts');native=[r for r in receipts if r['kind']=='pagehide-after-source' and r['trusted']];final=host.evaluate("k=>window.__qaPeek(k)",KEY);row={'kind':kind,'before':before,'receipts':receipts,'native':native,'afterRaw':final,'lateCallbackObserved':any(r['kind']=='late-lock-callback-enter' for r in receipts)};result.setdefault('lifecycleEvidence',[]).append(row);save()
 ck('actual genuine native pagehide source withdrawal '+kind,len(native)==1 and native[0]['currentTargetWindow'] and (native[0]['targetWindow'] or native[0]['targetDocument']) and native[0]['canvasHidden'] and native[0]['labelsHidden'] and native[0]['rectangleHidden'] and native[0]['orientationHidden'] and native[0]['raw']==before['raw']==final and native[0]['writes']==before['writes'] and native[0]['writer'] in [False,None] and native[0]['lease'] in [False,None] and (native[0]['closed'] is None if source_gate else native[0]['closed'] is True))
 if kind=='pending':
  if row['lateCallbackObserved']:
   ck('actual late offered lock callback entered without adoption/write',all(r['raw']==before['raw'] and r['writes']==before['writes'] for r in receipts if r['kind'].startswith('late-lock-callback')))
  else:row['lateCallbackLimitation']='Browser destroyed departed frame before callback could be observed; actual native offered lock and release after pagehide verified, callback execution itself not observed. Local controller late-offer regression remains separate.';save()
 c.close()

try:
 with sync_playwright() as play:
  browser=play.chromium.launch(executable_path=args.chrome,headless=not args.headful,args=FLAGS);result['browser']=browser.version;browser_index['browser']=browser.version;save()
  stage('four pinned source same-length actual browser refusal routes')
  for key,(url,n,digest) in SOURCES.items():
   b=(args.public/url.lstrip('/')).read_bytes();ck('actual built original source pin '+key,len(b)==n and sha(b)==digest)
   modified=bytearray(b);modified[3]^=1;modified=bytes(modified);overrides[url]=modified;c=context(browser);p=page_new(c);p.goto(origin+ENTRY,wait_until='domcontentloaded',timeout=60000)
   p.wait_for_function('()=>document.querySelector("#source-status").textContent.includes("digest mismatch")',timeout=45000)
   d=diag(p);resp=response_objects[(p,origin+url)][-1];body=resp.body()
   with urlopen(origin+url) as rr:refetch=rr.read();status=rr.status
   row={'source':key,'url':url,'expectedOriginalSHA':digest,'mutationSHA':sha(modified),'actualBodySHA':sha(body),'actualRefetchSHA':sha(refetch),'browserStatus':resp.status,'refetchStatus':status,'sourceStatus':p.locator('#source-status').text_content(),'actual':d,'writes':counts(p)['writes'],'raw':session_raw(p),'leaseHeld':p.evaluate("async k=>(await navigator.locks.query()).held.some(x=>x.name===k)",KEY)};result.setdefault('sourceNegatives',[]).append(row);save()
   ck('actual same-length original source negative no lease/write '+key,len(modified)==len(b) and sha(modified)!=digest and resp.status==status==200 and body==refetch==modified and not d['ready'] and d['authority'] is None and not d['poseVisible'] and d['actual'] is None and row['writes']==0 and row['raw'] is None and not row['leaseHeld'] and p.locator('#rectangle-next').is_disabled() and p.locator('#orientation-next').is_disabled() and p.locator('#model').is_hidden())
   p.wait_for_load_state('networkidle',timeout=15000);c.close();del overrides[url]
  stage('actual positive standard transformed source entry and exact immutable source bytes')
  c=context(browser);p=page_new(c);ready(p);ck('actual known empty journal no automatic write',session_raw(p) is None and counts(p)['writes']==0 and snapshot(p)['revision']==0)
  source_bytes(p,ENTRY,(args.public/CURRENT.lstrip('/')/'index.html').read_bytes())
  for key,(url,n,digest) in SOURCES.items():source_bytes(p,url,(args.public/url.lstrip('/')).read_bytes())
  for m in PROGRAM:
   url=CURRENT+m;source_bytes(p,url,(args.public/urlsplit(url).path.lstrip('/')).read_bytes())
  for url in ['/vendor/three/three.module.js','/vendor/three/three.core.js','/scripts/theme.js?viewer-theme=1','/scripts/viewer-theme.js','/styles/viewer-theme.css','/equipment/06-05/station.webp','/equipment/06-05/rear.webp']:
   source_bytes(p,url,(args.public/urlsplit(url).path.lstrip('/')).read_bytes())
  orbit='/vendor/three/OrbitControls.js';resp=response_objects[(p,origin+orbit)][-1];body=resp.body();disk=(args.public/orbit.lstrip('/')).read_bytes()
  with urlopen(origin+orbit) as rr:refetch=rr.read();status=rr.status
  inpage=p.evaluate("""async u=>{const r=await fetch(u,{cache:'no-store'}),b=await r.arrayBuffer(),h=await crypto.subtle.digest('SHA-256',b);return {url:r.url,status:r.status,size:b.byteLength,sha:Array.from(new Uint8Array(h),v=>v.toString(16).padStart(2,'0')).join(''),bom:Array.from(new Uint8Array(b,0,3))}}""",origin+orbit)
  result['orbitTransport']={'actualBrowserBodySHA':sha(body),'bodyBytes':len(body),'actualRefetchSHA':sha(refetch),'diskSHA':sha(disk),'actualInpage':inpage,'bodyStatus':resp.status,'refetchStatus':status};save()
  ck('exact OrbitControls BOM-only known CDP transport normalization',resp.status==status==200 and disk==refetch and len(disk)==38797 and sha(disk)=='6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48' and disk[:3]==b'\xef\xbb\xbf' and body==disk[3:] and len(body)==38794 and sha(body)=='a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991' and inpage=={'url':origin+orbit,'status':200,'size':len(disk),'sha':sha(disk),'bom':[239,187,191]})
  p.wait_for_function('()=>window.__qaBlobModules.some(x=>x.sha256&&x.revoked)',timeout=15000);blob=p.evaluate('window.__qaBlobModules');result['verifiedOriginalRectangleBlob']=blob;save();ck('actual original verified rectangle module Blob exact and revoked',len(blob)==1 and blob[0]['size']==SOURCES['rectangle'][1] and blob[0]['sha256']==SOURCES['rectangle'][2] and blob[0]['type']=='text/javascript' and blob[0]['url'].startswith('blob:'+origin) and blob[0]['revoked'])
  renderer=p.evaluate("""()=>{const c=document.querySelector('#model'),gl=c.getContext('webgl2'),x=gl.getExtension('WEBGL_debug_renderer_info');return {version:gl.getParameter(gl.VERSION),vendor:gl.getParameter(x.UNMASKED_VENDOR_WEBGL),renderer:gl.getParameter(x.UNMASKED_RENDERER_WEBGL),lost:gl.isContextLost(),attached:c.hasAttribute('data-bts-3d'),dpr:devicePixelRatio}}""");result['actualRenderer']=renderer;save();ck('actual Chrome software WebGL renderer and theme attachment',renderer['attached'] and not renderer['lost'] and 'WebGL 2' in renderer['version'] and 'SwiftShader' in renderer['renderer'] and renderer['dpr']==1)
  base=render_report(p,'initial');ck('actual sealed reference and explicit no device/manufacture controls',p.locator('main').inner_text().count('NO DEVICE CONNECTION')==1 and 'No internal assembly' in p.locator('main').inner_text() and 'No physical headset or real process qualification' in p.locator('main').inner_text() and base['diagnostic']['rectangle']['area']==100 and base['diagnostic']['orientation']['axialOrder']==0)
  p.evaluate('document.fonts.ready');settle(p)
  for url in ['/fonts/bodoni/BodoniMT-Compressed.ttf','/fonts/tex-gyre-schola/texgyreschola-regular.otf','/fonts/tex-gyre-schola/texgyreschola-bold.otf','/fonts/twentieth-century/Twentieth-Century-Bold.ttf']:source_bytes(p,url,(args.public/url.lstrip('/')).read_bytes())
  glb=(args.public/'equipment/06-05/ne200.glb').read_bytes();g=json.loads(glb[20:20+int.from_bytes(glb[12:16],'little')])
  mats=p.evaluate("""()=>{const f=window.__qaActualFrame,s=f.scene.getObjectByName('Original NE200 sealed exterior and detached teaching stand 06-05');return {meshes:s.children.filter(o=>o.userData.original).map(o=>({name:o.name,material:o.material.name,color:o.material.color.toArray(),opacity:o.material.opacity,metalness:o.material.metalness,roughness:o.material.roughness,side:o.material.side,texture:!!o.material.map})),lights:f.scene.children.filter(o=>o.isLight).map(o=>({type:o.type,intensity:o.intensity,color:o.color.toArray()}))}}""");result['actualOriginalMaterials']=mats;save()
  expected=[]
  for node in g['nodes']:
   mat=g['materials'][g['meshes'][node['mesh']]['primitives'][0]['material']];q=mat['pbrMetallicRoughness'];expected.append({'name':node['name'],'material':mat['name'],'color':q['baseColorFactor'][:3],'opacity':q['baseColorFactor'][3],'metalness':q['metallicFactor'],'roughness':q['roughnessFactor'],'side':2 if mat['doubleSided'] else 0,'texture':False})
  ck('actual original 53 named source meshes use exact original twelve material values, no invented texture, real three lights',mats['meshes']==expected and len({x['material'] for x in expected})==12 and [x['type'] for x in mats['lights']]==['HemisphereLight','DirectionalLight','DirectionalLight'] and all(x['intensity']>0 for x in mats['lights']))
  stage('actual ordinary desktop and enlarged fixed metric source views light')
  capture(p,'ordinary-desktop-light.png',prepare=True);click(p,'#focus');p.wait_for_function('()=>document.body.dataset.modelFocus==="true"');settle(p)
  for k in METRIC+MACROS:metric(p,'metric-light-'+k+'.png',k)
  click(p,'#focus');settle(p)
  stage('actual genuine static original fascia refusal and two detached source actions')
  for name,view in [('NE200_model_name','overall'),('NE200_opaque_front_window','front'),('NE200_static_horizontal_handle','panel'),('NE200_unpowered_screen','panel'),('NE200_inactive_amber_beacon','rear'),('NE200_opaque_right_glazing','right'),('NE200_opaque_left_glazing','left'),('NE200_rear_and_sides','rear')]:
   d=source_ray(p,name,view,'inert-'+name);compare_source(base,d,name)
  d=source_ray(p,'Offline_gold_rect','rectangle','gold-next',{'type':'rectangleNext'});compare_source(base,d,'original rectangle');ck('actual original detached 12.5×8 equal area and exact revision',d['diagnostic']['rectangle']['width']==12.5 and d['diagnostic']['rectangle']['height']==8 and d['diagnostic']['rectangle']['area']==100 and d['diagnostic']['rectangle']['perimeter']==41 and snapshot(p)['rectRevision']==1 and snapshot(p)['orientationRevision']==0)
  d=source_ray(p,'Authored orientation tray','orientation','tray-next',{'type':'orientationNext'});compare_source(base,d,'orientation independent');ck('actual aligned fixture exact C/S order and independent rectangle revision',d['diagnostic']['orientation']['CNumerator']==400 and d['diagnostic']['orientation']['SNumerator']==0 and d['diagnostic']['orientation']['axialOrder']==1 and snapshot(p)['rectRevision']==1 and snapshot(p)['orientationRevision']==1)
  native_select(p,'#fixture','mixed',{'type':'fixture','id':'mixed'},'native-mixed');native_select(p,'#seed','47',{'type':'seed','seed':47},'native-seed47');native_select(p,'#frame','90',{'type':'frame','degrees':90},'native-frame90');native_select(p,'#rectangle-width','20',{'type':'rectangleWidth','width':20},'native-wide')
  d=render_report(p,'combined-native');compare_source(base,d,'combined');o=d['diagnostic']['orientation'];ck('actual mixed rotated exact signed moment and original wide area',o['axialOrder']==.5 and o['CNumerator']==-200 and o['SNumerator']==0 and o['denominator']==400 and o['seed']==47 and o['frameDegrees']==90 and d['diagnostic']['rectangle']['width']==20 and d['diagnostic']['rectangle']['area']==100 and d['diagnostic']['rectangle']['perimeter']==50)
  chart_capture(p,'desktop-light-rectangle','rectangle-map');chart_capture(p,'desktop-light-orientation','orientation-map');formula_capture(p,'desktop-light')
  ck('actual exact geometry revision remains after native chart capture',session_raw(p)==retain(p,'combined-before-export')[0])
  raw=session_raw(p);report=download(p,'#report-json','combined-report.json');v=json.loads(report);ck('actual combined derived report with exact canonical session and original source pins',v['session']==raw and v['rectangle']==d['diagnostic']['rectangle'] and v['orientation']==d['diagnostic']['orientation'] and v['source']['geometry']['sha256']==SOURCES['geometry'][2] and all(v[k] is False for k in ['physical','measured','manufactured','deviceConnection']));browser_index['reports'].append({'name':'combined-report','file':'combined-report.json','sha256':sha(report),'kind':'combined'});save()
  rectangle_report=download(p,'#rectangle-json','original-rectangle-report.json');ck('actual original native rectangle export exact original reducer report',json.loads(rectangle_report)==d['diagnostic']['rectangle']);browser_index['reports'].append({'name':'original-rectangle-report','file':'original-rectangle-report.json','sha256':sha(rectangle_report),'kind':'rectangle','session':raw});save()
  exact=download(p,'#export-raw','actual-combined-session.json');ck('actual exact native canonical session export bytes',exact==raw.encode());click(p,'#theme');click(p,'#focus');settle(p)
  for k in ['overall','panel','board','rectangle','orientation']:metric(p,'metric-dark-'+k+'.png',k)
  click(p,'#focus');chart_capture(p,'desktop-dark-rectangle','rectangle-map');chart_capture(p,'desktop-dark-orientation','orientation-map');formula_capture(p,'desktop-dark');ck('actual both theme source/diagrams no state mutation',session_raw(p)==raw and json.loads(raw)['snapshot']==snapshot(p))
  c.close()
  stage('actual separate historical reader still uses original geometry and original rectangle without new journal')
  hc=context(browser);hp=page_new(hc);historical='/simulations/equipment/06-05/simulator/';r=hp.goto(origin+historical,wait_until='domcontentloaded',timeout=60000);assert r and r.status==200
  hp.wait_for_function('()=>document.querySelector("#ne-viewstatus")?.textContent.includes("Metric GLB loaded")',timeout=45000);source_bytes(hp,SOURCES['geometry'][0],(args.public/SOURCES['geometry'][0].lstrip('/')).read_bytes());initial=hp.locator('#ne-readout').text_content();click(hp,'#ne-next');middle=hp.locator('#ne-readout').text_content();click(hp,'#ne-next');wide=hp.locator('#ne-readout').text_content();data=download(hp,'#ne-export','historical-original-report.json');historical_report=json.loads(data);histpath=args.out/'historical-original-reader.png';hp.locator('#ne-model').evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})");hp.screenshot(path=str(histpath),timeout=20000,animations='disabled')
  historical_body=r.body();historical_disk=(args.public/historical.strip('/')/'index.html').read_bytes()
  result['historicalReader']={'url':r.url,'status':r.status,'actualBodySHA':sha(historical_body),'distSHA':sha(historical_disk),'readouts':[initial,middle,wide],'report':historical_report,'fileSHA':sha(data),'actualPNG':histpath.name,'pngSHA':sha(histpath.read_bytes()),'newJournalRaw':session_raw(hp),'newJournalWrites':counts(hp)['writes']};save()
  ck('actual historical rectangle page exact standalone original geometry, no new station linkage or write',historical_body==historical_disk and ['10 × 10' in initial,'12.5 × 8' in middle,'20 × 5' in wide]==[True,True,True] and historical_report=={'schema':'bts.06-05.offline-rectangle.v1','source':'independent geometry diagram','revision':2,'width':20,'height':5,'area':100,'perimeter':50,'aspectRatio':4,'units':'fictional grid units','deviceConnection':False} and session_raw(hp) is None and counts(hp)['writes']==0)
  hc.close()
  stage('actual all eleven canonical histories imported via real local files, peer observation and independent reload')
  for key,expected in FIXTURE.items():
   cc=context(browser);pp=page_new(cc);ready(pp);import_bytes(pp,'portable-'+key,expected.encode());d=render_report(pp,'portable-'+key)
   want=FIXTURE_DATA['cases'][key];o=d['diagnostic']['orientation'];ck('actual exact cross-runtime stored source report '+key,d['diagnostic']['rectangle']==want['rectangle'] and {k:o[f] for k,f in [('distribution','distribution'),('seed','seed'),('frame','frameDegrees'),('order','axialOrder'),('C','CNumerator'),('S','SNumerator'),('bins','bins'),('lines','lines')]}==want['orientation'])
   rb=download(pp,'#export-raw','portable-'+key+'.json');ck('actual exact Node-sourced archive roundtrip '+key,rb==expected.encode());browser_index['portable'].append({'name':key,'raw':rb.decode(),'sha256':sha(rb)});browser_index['imports'].append({'name':key,'raw':expected,'sha256':sha(expected.encode())});save()
   peer=page_new(cc);ready(peer,False);wait_peer(peer);ck('actual peer inspection exact raw and lease exclusion '+key,session_raw(peer)==expected and not diag(peer)['authority']['writer'] and diag(peer)['poseVisible'] and counts(peer)['writes']==0);browser_index['peers'].append({'name':key+'-peer','raw':session_raw(peer),'sha256':sha(expected.encode())});save()
   pp.close();unlock(peer);click(peer,'#lease');wait_writer(peer);ck('actual successor exclusive lease and raw unchanged '+key,session_raw(peer)==expected and counts(peer)['writes']==0);peer.close();reloaded=page_new(cc);ready(reloaded);ck('actual independent reload canonical exact '+key,session_raw(reloaded)==expected and diag(reloaded)['authority']['session']['raw']==expected and counts(reloaded)['writes']==0);browser_index['peers'].append({'name':key+'-reload','raw':session_raw(reloaded),'sha256':sha(expected.encode())});save();cc.close()
  stage('actual alternate real file and malformed/forensic/consent refusal')
  fc=context(browser);fp=page_new(fc);ready(fp);import_bytes(fp,'baseline',FIXTURE['combined'].encode());n=counts(fp)['writes'];synthetic_file_negative(fp,FIXTURE['initial'].encode())
  for key,data in [('bom',b'\xef\xbb\xbf'+FIXTURE['initial'].encode()),('invalid-utf8',b'\xff'),('forged-source',FIXTURE['initial'].replace('06-05','06-06',1).encode()),('derived-report',report)]:
   row=file_attempt(fp,key,data,'valid native',expected=False);ck('actual trusted malformed/forged/derived import refuses exact current '+key,row['after']['raw']==FIXTURE['combined'] and row['after']['writes']==n and row['after']['authority']['writer'])
  stale=file_attempt(fp,'stale',FIXTURE['initial'].encode(),'stale native',expected=False,drift=FIXTURE['mixed']);ck('actual stale native asynchronous consent exact external raw no write',stale['postPassive']['raw']==FIXTURE['mixed'] and stale['postPassive']['writes']==n and not stale['postPassive']['consent'] and unknown(fp));fc.close()
  fc=context(browser);fp=page_new(fc);ready(fp);fp.evaluate('x=>window.__qaExternalSet(x[0],String.fromCharCode(...x[1]))',[KEY,FORENSIC_UNITS]);ck('actual injected malformed exact numeric code units',exact_forensic(unit_observation(fp)) and counts(fp)['writes']==0);fp.close();fp=page_new(fc);ready(fp);b={'units':unit_observation(fp,True),'flags':forensic_flags(fp),'writes':counts(fp)['writes']};ck('actual known invalid source hidden and repair blocked before exact forensic',exact_forensic(b['units'],True) and b['flags']['invalid'] and fp.locator('#model').is_hidden() and fp.locator('#replace-confirm').is_disabled());data=download(fp,'#export-forensic','forensic-invalid-utf16le.bin');a={'units':unit_observation(fp,True),'flags':forensic_flags(fp),'writes':counts(fp)['writes']};result['forensic']={'before':b,'after':a,'fileSHA':sha(data),'fileHex':data.hex(),'actualTransportDiagnostic':transport_diagnostic(fp)};save();ck('actual exact forensic UTF16LE including NUL isolated surrogate CRLF and no write',b==a and data==FORENSIC_BYTES and sha(data)==FORENSIC_SHA and not fp.locator('#replace-confirm').is_disabled());import_bytes(fp,'known-invalid-repair',FIXTURE['initial'].encode());fc.close()
  stage('actual oversized invalid raw forensic-only no repair or projection')
  oc=context(browser);op=page_new(oc);ready(op);huge='x'*256001;op.evaluate('x=>window.__qaExternalSet(x[0],x[1])',[KEY,huge]);op.close();op=page_new(oc);ready(op);ck('actual oversize invalid current raw forensic-only',diag(op)['authority']['session']['oversize'] and op.locator('#model').is_hidden() and op.locator('#replace-confirm').is_disabled());out=download(op,'#export-forensic','oversize-invalid-raw-utf16le.bin');ck('actual oversize exact forensic bytes with repair refused',out==huge.encode('utf-16le') and session_raw(op)==huge and counts(op)['writes']==0 and op.locator('#replace-confirm').is_disabled());oc.close()
  stage('actual real graphics loss/recovery and full terminal reserve')
  gc=context(browser);gp=page_new(gc);ready(gp);import_bytes(gp,'graphics-baseline',FIXTURE['aligned'].encode());n=counts(gp)['writes'];gp.evaluate("""()=>{const c=document.querySelector('#model');c.dispatchEvent(new Event('webglcontextlost'));c.dispatchEvent(new Event('webglcontextrestored'))}""");ck('actual synthetic GL events inert',session_raw(gp)==FIXTURE['aligned'] and diag(gp)['authority']['writer'] and counts(gp)['writes']==n);lose(gp);ck('actual true GL loss exact one hold and no active writer',snapshot(gp)['hold'] and json.loads(session_raw(gp))['events'][-1]=={'type':'lost'} and counts(gp)['writes']==n+1 and gp.locator('#model').is_hidden());retain(gp,'native-gl-held');restore(gp);unlock(gp);click(gp,'#lease');wait_writer(gp);action(gp,'#recover');ck('actual explicit true-context recovery exact typed event',json.loads(session_raw(gp))['events'][-1]=={'type':'recover'} and not snapshot(gp)['hold'] and counts(gp)['writes']==n+2);retain(gp,'native-gl-recovered');gc.close()
  cap=json.loads(FIXTURE['cap']);precap=json.dumps(dict(cap,events=cap['events'][:-2],snapshot=dict(cap['snapshot'],revision=158)),separators=(',',':'));assert json.loads(precap)['snapshot']['rectRevision']==158
  gc=context(browser);gp=page_new(gc);ready(gp);import_bytes(gp,'precap',precap.encode());ck('actual reserve forbids ordinary actions and permits true loss',snapshot(gp)['revision']==158 and gp.locator('#rectangle-next').is_disabled() and gp.locator('#orientation-next').is_disabled());lose(gp);ck('actual cap holds revision159',snapshot(gp)['revision']==159 and snapshot(gp)['hold']);restore(gp);unlock(gp);click(gp,'#lease');wait_writer(gp);action(gp,'#recover');ck('actual exact terminal revision160 matches original Node canonical fixture',session_raw(gp)==FIXTURE['cap'] and snapshot(gp)['revision']==160 and not snapshot(gp)['hold']);retain(gp,'native-cap-terminal');gc.close()
  stage('actual prior-owner true graphics loss, peer drift before restore and pending stale lease')
  gc=context(browser);gp=page_new(gc);ready(gp);import_bytes(gp,'graphics-peer-baseline',FIXTURE['aligned'].encode());lose(gp);unlock(gp);n=counts(gp)['writes'];peer=page_new(gc);ready(peer);gp.evaluate('window.__qaSuppressStorage=true');peer.evaluate('x=>window.__qaExternalSet(x[0],x[1])',[KEY,FIXTURE['mixed']]);gp.wait_for_function('()=>window.__qaEvents.some(e=>e.suppressed&&e.trusted)',timeout=15000);restore(gp,False);ck('actual prior-owner peer raw drift before restore sticky unknown no writes',unknown(gp) and session_raw(gp)==FIXTURE['mixed'] and counts(gp)['writes']==n);gc.close()
  lc=context(browser,gate_lease=True);lp=page_new(lc);ready(lp,False);lp.wait_for_function('()=>window.__qaLeaseCallbacks.length===1',timeout=15000);lp.evaluate('x=>{window.__qaExternalSet(x[0],x[1]);window.__qaGateLease=false;window.__qaLeaseCallbacks.shift()()}',[KEY,FIXTURE['mixed']]);lp.wait_for_function('()=>window.__ne200Inspection().authority.session.unknown',timeout=15000);ck('actual pending stale first lease exact peer source refusal no writes',unknown(lp) and session_raw(lp)==FIXTURE['mixed'] and counts(lp)['writes']==0);lc.close()
  stage('actual natural two genuine peer B and A storage events with exact native source withdrawal and no assumed race')
  bc=context(browser);bp=page_new(bc);ready(bp);import_bytes(bp,'aba-natural-baseline',FIXTURE['combined'].encode());peer=page_new(bc);ready(peer,False);wait_peer(peer);n=counts(bp)['writes'];A=FIXTURE['combined'];B=FIXTURE['mixed']
  peer.evaluate("a=>{window.__qaExternalSet(a[0],a[1]);window.__qaExternalSet(a[0],a[2])}",[KEY,B,A]);bp.wait_for_function("a=>{const q=window.__qaStorageAfter.filter(x=>x.key===a[0]);return q.some(x=>x.newRaw===a[1])&&q.some(x=>x.newRaw===a[2])}",arg=[KEY,B,A],timeout=20000)
  witness=bp.evaluate('window.__qaStorageAfter');capture_events=counts(bp)['events'];unlock(bp);natural={'afterSourceBeforeGetter':witness,'captured':capture_events,'raw':session_raw(bp),'writes':counts(bp)['writes'],'naturalRaceObserved':any(x['key']==KEY and x['newRaw']==B and x['actualRaw']==A for x in capture_events),'qaExternalRestoreCount':bp.evaluate('window.__qaExternalRestoreCount')};result['actualABA']={'naturalTwoPeerEvents':natural};save()
  q=[x for x in witness if x['key']==KEY];events=[x for x in capture_events if x['key']==KEY]
  ck('actual natural peer B then A genuine trusted original local events both withdraw without own writes',len(q)==len(events)==2 and [(v['oldRaw'],v['newRaw']) for v in q]==[(A,B),(B,A)] and [(v['oldRaw'],v['newRaw']) for v in events]==[(A,B),(B,A)] and all(v['trusted'] and v['local'] and not v['suppressed'] and v['actualRaw'] in [A,B] for v in events) and all(v['canvasHidden'] and v['chartsHidden'] and 'Fault' in v['authorityText'] and v['writes']==n for v in q) and session_raw(bp)==A and counts(bp)['writes']==n and natural['qaExternalRestoreCount']==0)
  ck('actual natural peer transition prior-owner sticky unknown after passive witness',unknown(bp));bc.close()
  stage('actual controlled receiving-document external restore A during genuine peer native B event before original source listener')
  bc=context(browser);bp=page_new(bc);ready(bp);import_bytes(bp,'aba-controlled-baseline',A.encode());peer=page_new(bc);ready(peer,False);wait_peer(peer);n=counts(bp)['writes'];settle(bp)
  baseline=bp.evaluate("async k=>({state:window.__qaCaptureStorageState(),held:(await navigator.locks.query()).held.filter(x=>x.name===k).map(x=>x.name),sourceObserverAttached:!!window.__qaActualFrame})",KEY)
  ck('actual prior-owner controlled original source baseline healthy exact A and lease',baseline['state']['raw']==A and baseline['state']['writes']==n and baseline['held']==[KEY] and baseline['sourceObserverAttached'] and baseline['state']['sourceVisible'] and not baseline['state']['canvasHidden'] and not baseline['state']['chartsHidden'] and baseline['state']['sequence']>0 and baseline['state']['externalRestoreCount']==0)
  bp.evaluate("x=>{if(window.__qaABAControl!==null||window.__qaABAProof.length)throw Error('Controlled restoration already armed');window.__qaABAControl={A:x[0],B:x[1]}}",[A,B])
  # One real peer write emits a genuine trusted event. ONLY the earlier
  # receiver-side test observer restores real native storage before source.
  # No event creation, alteration, dispatch, delayed/manual source call or
  # product diagnostic getter between the native write and source receipt.
  peer.evaluate("a=>window.__qaExternalSet(a[0],a[1])",[KEY,B]);bp.wait_for_function("a=>window.__qaABAProof.length===1&&window.__qaStorageAfter.some(x=>x.key===a[0]&&x.newRaw===a[1])",arg=[KEY,B],timeout=20000)
  witness=bp.evaluate('window.__qaStorageAfter');capture_events=counts(bp)['events'];proof=bp.evaluate('window.__qaABAProof');unlock(bp)
  peer.wait_for_function("a=>window.__qaEvents.some(x=>x.key===a[0]&&x.oldRaw===a[1]&&x.newRaw===a[2]&&x.trusted&&x.local)",arg=[KEY,B,A],timeout=20000)
  peer_events=peer.evaluate('window.__qaEvents');after=bp.evaluate("async k=>({state:window.__qaCaptureStorageState(),held:(await navigator.locks.query()).held.filter(x=>x.name===k).map(x=>x.name),controlDisarmed:window.__qaABAControl===null})",KEY)
  result['actualABA']['controlledReceivingDocumentRestore']={'scope':'Actual trusted peer native B event; QA external original Storage.setItem restore A in receiving document during early capture before unchanged source listener. Not a two-peer timing claim.','baseline':baseline,'proof':proof,'afterSourceBeforeGetter':witness,'captured':capture_events,'peerCorroboratingRestorationEvents':peer_events,'afterLeaseBeforeGetter':after};save()
  q=[x for x in witness if x['key']==KEY and x['newRaw']==B];events=[x for x in capture_events if x['key']==KEY and x['newRaw']==B];peer_rows=[x for x in peer_events if x['key']==KEY and x['oldRaw']==B and x['newRaw']==A]
  p0=proof[0];x=p0['before'];y=p0['after'];payload=p0['payloadBefore']
  ck('actual native captured B transition while actual storage already A, synchronously hidden and no write before getter',len(q)==1 and len(events)==1 and len(proof)==1 and p0['restored'] and p0['error'] is None and x['raw']==B and y['raw']==A and p0['payloadBefore']==p0['payloadAfter']==q[0]['payload'] and payload['key']==KEY and payload['oldRaw']==A and payload['newRaw']==B and payload['trusted'] and payload['local'] and payload['currentTargetWindow'] and events[0]['trusted'] and events[0]['local'] and events[0]['actualRawBefore']==B and events[0]['actualRaw']==A and q[0]['actualRaw']==A and q[0]['canvasHidden'] and q[0]['chartsHidden'] and 'Fault' in q[0]['authorityText'] and q[0]['writes']==n and session_raw(bp)==A and counts(bp)['writes']==n)
  ck('actual controlled original native external restore separate from own source read write or draw, exact hidden neutral before getter and lease released',x['sourceUUID']==y['sourceUUID']==q[0]['state']['sourceUUID']==after['state']['sourceUUID']==baseline['state']['sourceUUID'] and x['sourceVisible'] and y['sourceVisible'] and not x['canvasHidden'] and not y['canvasHidden'] and x['externalRestoreCount']==0 and y['externalRestoreCount']==q[0]['state']['externalRestoreCount']==after['state']['externalRestoreCount']==1 and x['writes']==y['writes']==q[0]['state']['writes']==after['state']['writes']==n and x['attempts']==y['attempts']==q[0]['state']['attempts']==after['state']['attempts'] and x['reads']==y['reads']==q[0]['state']['reads']==after['state']['reads'] and x['sequence']==y['sequence']==q[0]['state']['sequence']==after['state']['sequence'] and all(not v['sourceVisible'] and v['canvasHidden'] and v['labelsHidden'] and v['chartsHidden'] and v['raw']==A and v['revisionText']=='—' and v['reportDisabled'] and v['rectangleDisabled'] and v['rawExportDisabled'] and v['leaseDisabled'] and 'Fault' in v['authorityText'] for v in [q[0]['state'],after['state']]) and after['held']==[] and after['controlDisarmed'] and len(peer_rows)==1 and peer_rows[0]['trusted'] and peer_rows[0]['local'] and peer_rows[0]['actualRaw']==A)
  ck('actual ABA prior-owner sticky unknown after passive witness',unknown(bp));bc.close()
  stage('actual real trusted same-origin storage clear and global accessor denial')
  for mode in ['normal-clear','getter-denied-clear']:
   cc=context(browser);pp=page_new(cc);ready(pp);import_bytes(pp,mode,FIXTURE['aligned'].encode());n=counts(pp)['writes'];peer=page_new(cc);ready(peer,False);wait_peer(peer)
   pp.evaluate("k=>{window.dispatchEvent(new StorageEvent('storage',{key:k,newValue:null,storageArea:localStorage}));const f=document.createElement('iframe');document.body.append(f);f.contentWindow.sessionStorage.setItem(k,'other-area')}",KEY)
   pp.wait_for_function("()=>window.__qaEvents.some(e=>e.trusted&&e.other)",timeout=15000);ck('actual other storage area and synthetic event do not withdraw '+mode,diag(pp)['authority']['writer'] and counts(pp)['writes']==n)
   if mode=='getter-denied-clear':pp.evaluate("()=>Object.defineProperty(window,'localStorage',{configurable:true,get(){throw Error('test-only captured localStorage accessor denied')}})")
   peer.evaluate('window.__qaExternalClear()');pp.wait_for_function("()=>window.__qaStorageAfter.some(e=>e.key===null)",timeout=20000);q=pp.evaluate('window.__qaStorageAfter');result.setdefault('actualStorageClear',[]).append({'mode':mode,'afterSource':q,'captured':counts(pp)['events']});save();ck('actual trusted own clear sticky unknown '+mode,unknown(pp) and session_raw(pp) is None and counts(pp)['writes']==n);cc.close()
  stage('actual native pagehide while pre-controller source pending, lease pending, and established')
  for k in ['before-teaching','before-geometry','pending','established']:lifecycle_case(browser,k)
  stage('actual initial read denial, unsupported lock and storage/export/quota failures')
  cc=context(browser,deny_start=True);pp=page_new(cc);ready(pp,False);ck('actual initial denied storage no source or writer',unknown(pp) and counts(pp)['writes']==0);cc.close()
  cc=context(browser,no_locks=True);pp=page_new(cc);ready(pp,False);pp.wait_for_function('()=>window.__ne200Inspection().authority.healthy');ck('actual unsupported locks known source inspection only',diag(pp)['poseVisible'] and not diag(pp)['authority']['writer'] and not diag(pp)['authority']['locksSupported'] and pp.locator('#rectangle-next').is_disabled() and counts(pp)['writes']==0);cc.close()
  for mode in ['raw-export-denial','report-export-drift','rectangle-export-drift','quota']:
   cc=context(browser);pp=page_new(cc);ready(pp);import_bytes(pp,mode,FIXTURE['combined'].encode());n=counts(pp)['writes'];a=session_raw(pp)
   if mode=='quota':
    pp.evaluate('window.__qaQuota=true');action(pp,'#rectangle-next',False);d=diag(pp);ck('actual quota failure confirmed previous raw no write and writer withdrawn',d['authority']['session']['raw']==a and not d['authority']['writer'] and not d['poseVisible'] and counts(pp)['writes']==n);peer=page_new(cc);ready(peer,False);peer.evaluate('window.__qaExternalClear()');pp.wait_for_function('()=>window.__ne200Inspection().authority.session.unknown');ck('actual quota then peer clear sticky unknown',unknown(pp) and session_raw(pp) is None)
   else:
    selector={'raw-export-denial':'#export-raw','report-export-drift':'#report-json','rectangle-export-drift':'#rectangle-json'}[mode];pp.locator(selector).scroll_into_view_if_needed();box=pp.locator(selector).bounding_box();assert box
    if mode=='raw-export-denial':pp.evaluate('window.__qaDenyRead=true');expected=a
    else:pp.evaluate("x=>window.__qaExternalSet(x[0],x[1])",[KEY,FIXTURE['aligned']]);expected=FIXTURE['aligned']
    nd=len(download_objects.get(pp,[]));pp.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2);pp.wait_for_function('()=>window.__ne200Inspection().authority.session.unknown');ck('actual guarded export exact current refusal '+mode,unknown(pp) and session_raw(pp)==expected and len(download_objects.get(pp,[]))==nd and counts(pp)['writes']==n)
   cc.close()
  stage('actual narrow ordinary top and strict scrolled model, both themes and visible native charts')
  cc=context(browser,{'width':390,'height':844});pp=page_new(cc);ready(pp);import_bytes(pp,'narrow',FIXTURE['combined'].encode());n=counts(pp)['writes'];raw=session_raw(pp)
  for theme in ['light','dark']:
   if theme=='dark':click(pp,'#theme')
   set_view(pp,'overall');pp.evaluate('window.scrollTo(0,0)');settle(pp);capture(pp,'narrow-top-'+theme+'.png',prepare=False,full=False)
   # Ordinary screenshot centering only: no focus, zoom, camera refit or state change.
   rr=capture(pp,'narrow-ordinary-'+theme+'.png',prepare=True);ck('actual ordinary narrow full canvas with unchanged fixed metric '+theme,not rr['layout']['focus'] and rr['layout']['scrollY']>0 and rr['cameraAfter']['horizontalWidthM']==2.10 and rr['cameraAfter']['zoom']==1)
   click(pp,'#focus');settle(pp)
   for k in ['overall','panel','rectangle','orientation']:metric(pp,'narrow-focus-'+theme+'-'+k+'.png',k)
   click(pp,'#focus');settle(pp);chart_capture(pp,'narrow-'+theme+'-rectangle','rectangle-map');chart_capture(pp,'narrow-'+theme+'-orientation','orientation-map');formula_capture(pp,'narrow-'+theme)
   ck('actual narrow views and chart source raw unchanged '+theme,session_raw(pp)==raw and counts(pp)['writes']==n)
  cc.close()
  stage('actual shared original theme deferred callback healthy and stale post-raw-drift refusal before diagnostic')
  tc=context(browser);tp=page_new(tc);ready(tp);import_bytes(tp,'theme-baseline',FIXTURE['combined'].encode());oldraw=session_raw(tp);oldw=counts(tp)['writes'];tp.locator('#theme').scroll_into_view_if_needed();settle(tp);ident=tp.evaluate('window.__qaInstallStationBoundaryWitness()');theme={'identity':ident,'healthy':[]};result['actualSharedTheme']=theme;save()
  ck('actual established attached renderer and preceding exact source scene identity',ident['actualThemeAttach'] and ident['sceneUUID'] and ident['cameraUUID'] and ident['sourceUUID'] and ident['sequence']>0 and all(ident['boundIDs']))
  for expected_theme in ['dark','light']:
   reset_theme_witness(tp);click(tp,'#theme');wait_actual_theme_callback(tp);obs=theme_observation(tp);pairs=healthy_theme_pairs(obs,ident,oldraw,oldw);theme['healthy'].append({'expected':expected_theme,'actual':obs,'pairs':pairs});save()
   ck('actual healthy original shared deferred callback one native draw '+expected_theme,bool(pairs) and len(pairs)==len(obs['callbacks']) and obs['raw']==oldraw and obs['writes']==oldw and obs['held']==[KEY] and obs['passive']['theme']==expected_theme and obs['passive']['sourceVisible'] and obs['passive']['canvasVisible'] and exact_attached_source(obs['passive'],ident))
  reset_theme_witness(tp);tp.evaluate("""a=>{window.addEventListener('bts:viewer-theme',()=>queueMicrotask(()=>{const f=window.__qaActualFrame,s=f?.scene.getObjectByName('Original NE200 sealed exterior and detached teaching stand 06-05');window.__qaExternalSet(a[0],a[1]);window.__qaThemeDrift={sequence:window.__qaRenderSequence,sceneUUID:f?.scene?.uuid??null,cameraUUID:f?.camera?.uuid??null,sourceUUID:s?.uuid??null,sourceVisible:!!s?.visible,canvasVisible:!document.querySelector('#model').hidden,raw:window.__qaPeek(a[0]),theme:document.documentElement.dataset.theme}}),{once:true})}""",[KEY,FIXTURE['mixed']]);click(tp,'#theme');tp.wait_for_function('()=>!!window.__qaThemeDrift');wait_actual_theme_callback(tp);obs=theme_observation(tp);pairs=stale_theme_pairs(obs,ident,FIXTURE['mixed'],oldw);theme['beforeGetter']={'actual':obs,'pairs':pairs};save();ck('actual original scheduled callback executed after exact same origin raw drift with no underlying draw otherwise inconclusive',bool(pairs) and len(pairs)==len(obs['callbacks']) and obs['drift']['raw']==FIXTURE['mixed'] and obs['drift']['sourceVisible'] and obs['drift']['canvasVisible'] and exact_attached_source(obs['drift'],ident) and obs['afterSequence']==obs['drift']['sequence'] and not [x for x in obs['witnesses'] if x['sequence']>obs['drift']['sequence']] and obs['writes']==oldw)
  unlock(tp);before_getter=theme_observation(tp);theme['afterLeaseBeforeGetter']=before_getter;save();passive=before_getter['passive'];ck('actual stale shared theme boundary withdrew model/labels/both charts and lease before own getter',before_getter['held']==[] and before_getter['raw']==FIXTURE['mixed'] and before_getter['writes']==oldw and exact_attached_source(passive,ident) and not any(passive[k] for k in ['sourceVisible','canvasVisible','labelsVisible','sliceVisible','monitorVisible']) and passive['reportDisabled'] and passive['rawExportDisabled']);ck('actual later getter sticky unknown no adoption',unknown(tp));tc.close()
  stage('all exact browser receipt inventories and strict diagnostics')
  browser_index['actualRaws']=[{'raw':x['raw'],'sha256':x['sha256']} for k in ['portable','peers','imports'] for x in browser_index[k]]+[{'raw':(args.out/x['file']).read_text(),'sha256':x['sha256']} for x in browser_index['operator']]
  ck('actual all eleven portable roundtrips, 22 independent peer/reload and operator raw histories',len(browser_index['portable'])==11 and len(browser_index['peers'])==22 and len(browser_index['imports'])==11 and len(browser_index['operator'])>=9 and len(browser_index['reports'])==2 and len(browser_index['actualRaws'])>=53)
  required=['ordinary-desktop-light.png']+['metric-light-'+k+'.png' for k in METRIC+MACROS]+['metric-dark-'+k+'.png' for k in ['overall','panel','board','rectangle','orientation']]+['narrow-'+x+'-'+t+'.png' for t in ['light','dark'] for x in ['top','ordinary']]+['narrow-focus-'+t+'-'+k+'.png' for t in ['light','dark'] for k in ['overall','panel','rectangle','orientation']]+['chart-'+t+'-'+m+'.png' for t in ['desktop-light','desktop-dark','narrow-light','narrow-dark'] for m in ['rectangle','orientation']]+['formula-'+t+'.png' for t in ['desktop-light','desktop-dark','narrow-light','narrow-dark']]
  ck('all mandatory actual composed images and eight native chart PNGs retained',len(result['screens'])==len(required) and len({x['file'] for x in result['screens']})==len(required) and {x['file'] for x in result['screens']}==set(required) and len(result['displayProofs'])==8 and not result['captureFailures'])
  ck('all four actual native composed formula captures and native unscaled crops retained',len(result.get('formulaProofs',[]))==4 and {q['name'] for q in result['formulaProofs']}=={'desktop-light','desktop-dark','narrow-light','narrow-dark'} and all((args.out/q['nativeCrop']).is_file() and sha((args.out/q['nativeCrop']).read_bytes())==q['nativeCropSHA256'] for q in result['formulaProofs']))
  ck('actual no uncaught application errors',not result['errors']);ck('actual loopback only HTTP(S)',not result['externalRequests']);ck('actual no request failures or application warning observations',not result['requestFailures'] and not result['warnings']);failures=[x for x in result['requests'] if x['status']>=400 and urlsplit(x['url']).path!='/favicon.ico'];result['httpFailures']=[x for x in result['requests'] if x['status']>=400];save();ck('actual no required HTTP failures',not failures);ck('strict finite typed evidence serialization',not result['serializationAnomalies'])
  browser.close();stage('complete');save()
except Exception as e:
 result['failure']={'type':type(e).__name__,'error':str(e),'traceback':traceback.format_exc()};save();raise
finally:
 overrides.clear();server.shutdown()
