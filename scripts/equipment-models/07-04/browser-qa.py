#!/usr/bin/env python3
"""Actual standard-dist browser QA only. No product hooks or source patches."""
import argparse, hashlib, http.server, json, math, os, pathlib, statistics, sys, threading, time, traceback, urllib.request
from playwright.sync_api import sync_playwright, expect
from PIL import Image, ImageDraw
KEY='bts.instrument.07-04.current.v1'
ROUTE='/equipment-prototypes/07-04/current/'
CASES=['normal','math','shared','authority','consent','lifecycle','early','gl','broad','macros','narrow','integrity']
SHA=lambda b:hashlib.sha256(b).hexdigest()
FIXTURE_SHA='049bafd9fbeda9b428c1aaf27cb7d4920abe753aace591b6ac83115872c859ef'
MODULE_SHA='0ebb4a97fe01b8f99eb13580b14cb56c105eddbe17ef349297a636b31f07a8ec'
MODULE_PATH='/equipment/07-04/solver.mjs'
MODULE_BYTES=2491
# Passive instrumentation, except the explicitly adversarial peer/stall/fault fixtures.
# On a genuine scheduled shared callback, its original body is invoked once by the real
# browser RAF; no product getter before it. Same-origin iframe has distinct Document.
INSTRUMENT=r'''({key,seed,units,denyStartup,delayLease,bootStage})=>{
 if(window!==top||location.origin==='null')return;
 const get=Storage.prototype.getItem,set=Storage.prototype.setItem,remove=Storage.prototype.removeItem,localArea=window.localStorage,sessionArea=window.sessionStorage;
 if(!sessionStorage.getItem('qa-seeded')){if(units!==null)set.call(localStorage,key,String.fromCharCode(...units));else if(seed!==null)set.call(localStorage,key,seed);else remove.call(localStorage,key);sessionStorage.setItem('qa-seeded','1')}
 const q=window.__qa={reads:0,writes:[],events:[],deferred:[],storageEvents:[],draws:0,denyRead:denyStartup,denyWrite:false,arm:null,gl:null,documentId:crypto.randomUUID(),blobs:[],blobTasks:[],flatDraws:0,flatShaders:[],flatProgram:false,fileEvents:[],fileTasks:[],modalOpens:[],leaseEvents:[],leaseGate:null,statusEvents:[],accessorFaults:[],capturedStorageAfter:[]};
 // Controlled scheduling of native source/font promise on first station
 // document only; native fetch/body and FontFaceSet promises still run.
 q.boot={stage:null,reached:false,released:false,returned:false,leaseRequests:0,events:[]};
 if(bootStage&&location.pathname==="/equipment-prototypes/07-04/current/"&&!get.call(sessionArea,"qa-boot-fixture-used")){
  set.call(sessionArea,"qa-boot-fixture-used","1");q.boot.stage=bootStage;
  const stop=async(name,result)=>{const value=await result;q.boot.events.push({kind:"native-promise-resolved",name,at:performance.now()});q.boot.reached=true;await new Promise(r=>q.bootGate=()=>{q.boot.released=true;q.boot.events.push({kind:"controlled-release",name,at:performance.now()});r()});q.boot.returned=true;q.boot.events.push({kind:"native-result-returned",name,at:performance.now()});return value};
  if(bootStage==="source"){
   // Controlled source-body seam: preserve the exact actual Response from
   // one native fetch and hold its original native ArrayBuffer, not headers.
   // No replay, clone, new bytes or product digest before controlled release.
   const exactURL=new URL("/equipment/07-04/solver.mjs",location.href).href,fetchNative=window.fetch.bind(window),bodyNative=Response.prototype.arrayBuffer,digestNative=SubtleCrypto.prototype.digest;
   let namedResponse=null,heldBuffer=null;const receipt=q.boot.sourceBody={seam:"native original Response.arrayBuffer result held before application digest",fetchCalls:0,bodyCalls:0,qaDigestCalls:0,appDigests:[],originalResultHeld:false,returnedSameObject:false};
   window.fetch=(url,...args)=>{
    const requested=typeof url==="string"||url instanceof URL?new URL(url,location.href).href:url instanceof Request?url.url:null;
    if(requested!==exactURL)return fetchNative(url,...args);
    if(++receipt.fetchCalls!==1)throw Error("Repeated exact source fetch in held QA document");
    return fetchNative(url,...args).then(r=>{if(!(r instanceof Response)||r.url!==exactURL||r.status!==200||r.type!=="basic"||!r.ok||r.bodyUsed)throw Error("Not the exact live native source response");namedResponse=r;receipt.response={url:r.url,status:r.status,type:r.type,ok:r.ok,instance:true,bodyUsedBefore:r.bodyUsed,redirected:r.redirected,contentType:r.headers.get("content-type"),contentLength:r.headers.get("content-length"),contentEncoding:r.headers.get("content-encoding"),cacheControl:r.headers.get("cache-control"),fetchResolvedAt:performance.now()};return r});
   };
   Response.prototype.arrayBuffer=function(...args){
    if(namedResponse===null||this!==namedResponse)return bodyNative.apply(this,args);
    if(++receipt.bodyCalls!==1||this.bodyUsed||args.length!==0)throw Error("Exact original source body already read or altered arguments");
    const self=this;receipt.sameResponse=self===namedResponse;receipt.argsLength=args.length;receipt.bodyCalledAt=performance.now();const actual=bodyNative.apply(self,args);
    return actual.then(async bytes=>{if(!(bytes instanceof ArrayBuffer)||!self.bodyUsed)throw Error("Native exact source body not an ArrayBuffer");heldBuffer=bytes;receipt.nativeResolvedAt=performance.now();receipt.bodyUsedAfter=self.bodyUsed;receipt.nativeArrayBuffer=true;receipt.bytes=bytes.byteLength;receipt.qaDigestCalls++;const hash=await digestNative.call(crypto.subtle,"SHA-256",bytes);receipt.sha256=Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,"0")).join("");receipt.qaDigestAt=performance.now();receipt.originalResultHeld=true;const returned=await stop("source",Promise.resolve(bytes));receipt.returnedSameObject=returned===heldBuffer;receipt.returnedAt=performance.now();if(!receipt.returnedSameObject)throw Error("Native source body identity changed");return returned});
   };
   SubtleCrypto.prototype.digest=function(algorithm,bytes,...args){if(heldBuffer!==null&&bytes===heldBuffer){receipt.appDigests.push({sameBuffer:true,algorithm:typeof algorithm==="string"?algorithm:algorithm?.name,at:performance.now(),released:q.boot.released,returned:q.boot.returned});if(!q.boot.released||!q.boot.returned)throw Error("Exact source app digest before controlled release")}return digestNative.call(this,algorithm,bytes,...args)};
  }
  if(bootStage==="font-load"){const load=FontFaceSet.prototype.load;FontFaceSet.prototype.load=function(...args){const result=load.apply(this,args);return this===document.fonts&&args[0]==='600 42px "BTS Gothic"'?stop("font-load",result):result}}
  if(bootStage==="font-ready"){const descriptor=Object.getOwnPropertyDescriptor(FontFaceSet.prototype,"ready");if(!descriptor?.get||!descriptor.configurable)throw Error("Native font ready getter unavailable");Object.defineProperty(FontFaceSet.prototype,"ready",{...descriptor,get(){const result=descriptor.get.call(this);return this===document.fonts&&!q.boot.reached&&(new Error().stack??'').includes('/equipment-prototypes/07-04/current/app.mjs')?stop("font-ready",result):result}})}
  const request=LockManager.prototype.request;LockManager.prototype.request=function(name,...args){if(this===navigator.locks&&name===key)q.boot.leaseRequests++;return request.call(this,name,...args)};
 }
 const exact=()=>get.call(localArea,key);q.raw=exact;q.units=()=>{let x=exact();return x===null?null:Array.from({length:x.length},(_,i)=>x.charCodeAt(i))};
 Storage.prototype.getItem=function(k){if(this===localArea&&k===key){q.reads++;if(q.denyRead)throw new DOMException('deliberate QA saved-read denial','SecurityError')}return get.call(this,k)};
 Storage.prototype.setItem=function(k,v){if(this===localArea&&k===key){q.writes.push({raw:String(v),fault:q.denyWrite,at:performance.now()});if(q.denyWrite)throw new DOMException('deliberate QA targeted write fault','QuotaExceededError')}return set.call(this,k,v)};
 // Passively observe actual Blob creation and revocation. The original URL methods
 // are each called once, unmodified input/output. Blob byte reads do not feed source.
 const create=URL.createObjectURL,revoke=URL.revokeObjectURL;
 URL.createObjectURL=function(obj){const url=create.call(URL,obj);if(obj instanceof Blob){const row={url,origin:location.origin,type:obj.type,size:obj.size,createdAt:performance.now(),stack:new Error().stack??'',sha256:null,observedBytes:null,revokedAt:null};q.blobs.push(row);q.blobTasks.push(obj.arrayBuffer().then(async b=>{row.observedBytes=b.byteLength;row.sha256=[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('')},e=>{row.error=String(e)}))}return url};
 URL.revokeObjectURL=function(url){const result=revoke.call(URL,url);const row=q.blobs.find(x=>x.url===url);if(row)row.revokedAt=performance.now();return result};
 q.blobEvidence=async()=>{await Promise.all(q.blobTasks);return {documentId:q.documentId,origin:location.origin,objects:q.blobs,boot:q.boot}};
 const getContext=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(...args){const gl=getContext.apply(this,args);if(this.id==='instrument'&&args[0]==='webgl2'&&gl)q.gl=gl;return gl};
 // Track genuine GL shader program use, not an inferred renderer invocation.
 // Preserve source text and all native GL calls; only count draw calls on programs
 // whose compiled fragment source actually enables derivative flat normals.
 const shaders=new WeakMap(),programs=new WeakMap(),shaderSource=WebGL2RenderingContext.prototype.shaderSource,attachShader=WebGL2RenderingContext.prototype.attachShader,useProgram=WebGL2RenderingContext.prototype.useProgram;
 WebGL2RenderingContext.prototype.shaderSource=function(shader,src){const flat=this===q.gl&&/^\s*#define\s+FLAT_SHADED(?:\s|$)/m.test(src)&&src.includes('cross( fdx, fdy )')&&src.includes('dFdx( vViewPosition )')&&src.includes('dFdy( vViewPosition )');shaders.set(shader,flat);if(flat)q.flatShaders.push({chars:src.length,define:true,derivatives:true,at:performance.now()});return shaderSource.call(this,shader,src)};
 WebGL2RenderingContext.prototype.attachShader=function(program,shader){if(this===q.gl&&shaders.get(shader))programs.set(program,true);return attachShader.call(this,program,shader)};
 WebGL2RenderingContext.prototype.useProgram=function(program){if(this===q.gl)q.flatProgram=!!program&&programs.get(program)===true;return useProgram.call(this,program)};
 for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements']){const orig=WebGL2RenderingContext.prototype[name];if(typeof orig==='function')WebGL2RenderingContext.prototype[name]=function(...args){if(this===q.gl){q.draws++;if(q.flatProgram)q.flatDraws++}return orig.apply(this,args)}}

 // Capture native File bytes before an app handler clears the input, without
 // altering the selected File or its own application read. Modal receipt is passive.
 for(const type of ['click','pointerdown','pointerup','input','change','webglcontextlost','webglcontextrestored','pagehide'])addEventListener(type,e=>{
  q.events.push({type,isTrusted:e.isTrusted,id:e.target.id||null,tag:e.target.tagName||null,act:e.target.dataset?.act||null,mode:e.target.dataset?.mode||null,view:e.target.dataset?.view||null,x:e.clientX??null,y:e.clientY??null,at:performance.now(),nativeLost:q.gl?.isContextLost()??null});
  if((type==='input'||type==='change')&&e.target.id==='file-session'&&e.target.files?.[0]){const f=e.target.files[0],row={type,isTrusted:e.isTrusted,name:f.name,size:f.size,sha256:null,bytes:null,at:performance.now()};q.fileEvents.push(row);q.fileTasks.push(f.arrayBuffer().then(async b=>{row.bytes=b.byteLength;row.sha256=[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('')}))}
 },true);
 q.fileEvidence=async()=>{await Promise.all(q.fileTasks);return q.fileEvents};
 addEventListener("DOMContentLoaded",()=>{const el=document.getElementById("event");if(el)new MutationObserver(()=>q.statusEvents.push({text:el.textContent,at:performance.now()})).observe(el,{childList:true,characterData:true,subtree:true})},{once:true});
 const showModal=HTMLDialogElement.prototype.showModal;
 HTMLDialogElement.prototype.showModal=function(...a){const r=showModal.apply(this,a);if(this.id==='consent-dialog')q.modalOpens.push({at:performance.now(),open:this.open});return r};
 addEventListener('storage',e=>{const row={key:e.key,isTrusted:e.isTrusted,local:e.storageArea===localArea,session:e.storageArea===sessionArea,oldValue:e.oldValue,newValue:e.newValue,at:performance.now()};if(q.captureAccessorEvent)row.before=q.captureAccessorEvent();q.storageEvents.push(row)},true);
 // Control only fresh global accessor, after actual source startup. The captured
 // native Storage object/methods remain real, as in the independent repro.
 q.denyGlobalAccessor=()=>{const descriptor=Object.getOwnPropertyDescriptor(window,'localStorage');if(!descriptor?.configurable)throw Error('Native localStorage accessor cannot be faulted');Object.defineProperty(window,'localStorage',{configurable:true,enumerable:descriptor.enumerable,get(){q.accessorFaults.push({at:performance.now(),stack:new Error().stack??''});throw new DOMException('deliberate QA fresh accessor fault','SecurityError')}});let probe;try{void window.localStorage}catch(e){probe={name:e.name,message:e.message}}return {configured:Object.getOwnPropertyDescriptor(window,'localStorage').get!==descriptor.get,probe}};
 // Adversarial controlled scheduling only for the actual native station LockManager.
 // Native request/offer are real. The optional wrapper delays app callback while
 // the native object is held; actual genuine pagehide then releases the gate.
 if(delayLease&&location.pathname==="/equipment-prototypes/07-04/current/"){const req=LockManager.prototype.request;const retain=(kind,lock,extra={})=>{q.leaseEvents.push({kind,name:lock?.name??null,mode:lock?.mode??null,at:performance.now(),raw:exact(),writes:q.writes.length,...extra});try{set.call(sessionArea,'qa-late-lease-events',JSON.stringify(q.leaseEvents))}catch{}};LockManager.prototype.request=function(name,options,cb){if(this!==navigator.locks||name!==key)return req.call(this,name,options,cb);return req.call(this,name,options,async lock=>{retain('native-offer-before-app',lock);await new Promise(resolve=>q.leaseGate=resolve);retain('native-offer-delivered-to-app',lock,{pagehideObserved:q.pagehideObserved===true});const result=await cb(lock);const a=window.rasterTrackInspection;retain('app-callback-returned',lock,{pagehideObserved:q.pagehideObserved===true,writable:a?.writable??false,lease:a?.leaseHeld??false,unknown:a?.unknownSaved??true});return result})}}
 const raf=requestAnimationFrame.bind(window);const dom=()=>({visibility:getComputedStyle(document.getElementById('instrument')).visibility,unknown:!document.getElementById('scene-unavailable').hidden,body:document.getElementById('track-frame').textContent,panelChildren:document.getElementById('panel-plot').childElementCount,networkChildren:document.getElementById('network-plot').childElementCount,authority:document.getElementById('authority').textContent,exportDisabled:document.getElementById('export-session').disabled,caseText:document.querySelector('[data-act=track-evaluate]').textContent,caseDisabled:document.querySelector('[data-act=track-evaluate]').disabled,modal:document.getElementById('consent-dialog').open});q.dom=dom;
 q.peer=raw=>{const f=document.querySelector('#qa-peer');if(!f)throw Error('separate peer document absent');const p=f.contentWindow;const distinct=p.document!==document&&p!==window;const a=p.localStorage.getItem(key);if(raw===null)p.localStorage.removeItem(key);else p.localStorage.setItem(key,raw);const b=p.localStorage.getItem(key);return {distinct,before:a,after:b,at:performance.now()}};
 window.requestAnimationFrame=function(cb){const src=Function.prototype.toString.call(cb),shared=src.includes('renderer.render(...last)')&&src.includes('active && last && canvas.isConnected');return raf(ts=>{
  if(shared){let peer=null;const arm=q.arm;if(arm){q.arm=null;peer=q.peer(arm.raw)}const before={reads:q.reads,writes:q.writes.length,draws:q.draws,raw:exact(),storageEvents:q.storageEvents.length,dom:dom(),at:performance.now()};let error=null;try{cb(ts)}catch(e){error=String(e);throw e}finally{q.deferred.push({src,ts,peer,before,after:{reads:q.reads,writes:q.writes.length,draws:q.draws,raw:exact(),storageEvents:q.storageEvents.length,dom:dom(),at:performance.now()},error})}return}
  cb(ts);
 })};
}'''
# Lone UTF-16 surrogates must never cross Playwright/CDP as scalar strings.
# Actual native localStorage and source operations remain untouched. For an
# object field, retain explicit field:null with a sibling numeric marker.
# For a top-level or array-only string, retain a record with raw:null.
TRANSPORT=r'''(value=>{
 const invalid=s=>{if(typeof s!=="string")return false;for(let i=0;i<s.length;i++){const n=s.charCodeAt(i);if(n>=0xd800&&n<=0xdbff){const m=s.charCodeAt(i+1);if(!(m>=0xdc00&&m<=0xdfff))return true;i++}else if(n>=0xdc00&&n<=0xdfff)return true}return false};
 const marker=s=>({encoding:"malformed UTF-16 code units",units:Array.from({length:s.length},(_,i)=>s.charCodeAt(i))});
 const walk=x=>{if(invalid(x))return {raw:null,rawMalformedUTF16:marker(x)};if(Array.isArray(x))return x.map(walk);if(x!==null&&typeof x==="object"){const v={};for(const [k,z] of Object.entries(x)){if(invalid(k))throw Error("QA transport refused malformed object key");if(invalid(z)){v[k]=null;v[k+"MalformedUTF16"]=marker(z)}else v[k]=walk(z)}return v}return x};
 return walk(value)
})'''
def transport_eval(p,expression,arg=None):
 # Preserve synchronous original callback execution; only actual promise
 # results chain once, then encode before crossing the driver boundary.
 return p.evaluate("a=>{const f=("+expression+");const v=typeof f==='function'?f(a):f;const pack="+TRANSPORT+";return v&&typeof v.then==='function'?v.then(pack):pack(v)}",arg)
def raw_field(obj,key='raw'):
 k=key+'MalformedUTF16'
 if k in obj:
  assert obj[key] is None and obj[k]['encoding']=='malformed UTF-16 code units' and all(type(v) is int and 0<=v<=65535 for v in obj[k]['units'])
  return {'raw':None,'rawMalformedUTF16':obj[k]}
 return obj[key]
def put_raw(obj,key,value):
 if isinstance(value,dict) and 'rawMalformedUTF16' in value:
  assert value['raw'] is None;obj[key]=None;obj[key+'MalformedUTF16']=value['rawMalformedUTF16']
 else:obj[key]=value
def exact_damaged(value,units):
 assert value=={'raw':None,'rawMalformedUTF16':{'encoding':'malformed UTF-16 code units','units':units}},value
# Exact known built static resources; text MIME only for verified UTF-8 bytes.
ORBIT='/vendor/three/OrbitControls.js'
ORBIT_RAW=(38797,'6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48')
ORBIT_DECODED=(38794,'a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991')
CONDITIONAL=('if-match','if-none-match','if-modified-since','if-unmodified-since','if-range','range')
MIMES={
 ROUTE:('text/html; charset=utf-8',('document',)),
 '/qa-lifecycle-sink.html':('text/html; charset=utf-8',('document',)),
 '/scripts/theme.js?v=3':('text/javascript; charset=utf-8',('script',)),
 '/scripts/viewer-theme.js':('text/javascript; charset=utf-8',('script',)),
 '/styles/viewer-theme.css':('text/css; charset=utf-8',('stylesheet',)),
 '/styles/technical-publication.css':('text/css; charset=utf-8',('stylesheet',)),
 '/styles/theme.css':('text/css; charset=utf-8',('stylesheet',)),
 '/vendor/three/three.module.js':('text/javascript; charset=utf-8',('script',)),
 '/vendor/three/three.core.js':('text/javascript; charset=utf-8',('script',)),
 ORBIT:('text/javascript; charset=utf-8',('script',)),
 '/equipment/07-04/solver.mjs':('text/javascript; charset=utf-8',('fetch',)),
 '/equipment/07-04/example-metadata.json':('application/json; charset=utf-8',('fetch',)),
 '/equipment/07-04/interactions.json':('application/json; charset=utf-8',('fetch',)),
 '/equipment/07-04/echo-cellcyte-gen2.glb':('model/gltf-binary',('fetch',)),
 '/simulations/crystal-palace/working-models/07-04.glb.gz':('application/gzip',('fetch',)),
 '/favicon.ico':('image/x-icon',('other','image')),
 '/fonts/bodoni/BodoniMT-Compressed.ttf':('font/ttf',('font',)),
 '/fonts/urw-base35/C059-Roman.otf':('font/otf',('font',)),
 '/fonts/urw-base35/URWGothic-Demi.otf':('font/otf',('font',))
}
for n in ['app.mjs','rig.mjs','session.mjs','state.mjs','station.css']:
 MIMES[ROUTE+n+('?viewer-theme=1' if n=='app.mjs' else '')]=('text/css; charset=utf-8',('stylesheet',)) if n=='station.css' else ('text/javascript; charset=utf-8',('script',))
def file_key(path):
 return path.split('?',1)[0].lstrip('/')+('index.html' if path==ROUTE else '')
class Handler(http.server.SimpleHTTPRequestHandler):
 def guess_type(self,path):
  rel=pathlib.Path(path).relative_to(pathlib.Path(self.directory)).as_posix()
  exact=next((m[0] for p,m in MIMES.items() if file_key(p)==rel),None)
  return exact if exact is not None else super().guess_type(path)
 def end_headers(self):
  self.send_header('Cache-Control','no-store');super().end_headers()
 def log_message(self,*a):pass
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*a,**kw):raise AssertionError('Unexpected redirect in direct raw HTTP proof')
def direct_http(url):
 opener=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect())
 request=urllib.request.Request(url,headers={'Accept-Encoding':'identity'},method='GET')
 with opener.open(request,timeout=10) as r:
  b=r.read();return b,{'url':r.url,'requestedURL':url,'status':r.status,'contentType':r.headers.get('Content-Type'),'contentEncoding':r.headers.get('Content-Encoding'),'contentLength':r.headers.get('Content-Length'),'cacheControl':r.headers.get('Cache-Control'),'location':r.headers.get('Location'),'conditional':{k:{a.lower():v for a,v in request.header_items()}.get(k) for k in CONDITIONAL},'bytes':len(b),'sha256':SHA(b),'leadingBytes':list(b[:3]),'scope':'independent direct same-loopback server HTTP raw byte request; not product fetch, browser auto request or substituted module bytes'}
def exact_orbit_counterpart(base):
 b,r=direct_http(base+ORBIT)
 assert (len(b),SHA(b))==ORBIT_RAW and b[:3]==bytes([239,187,191]) and (len(b[3:]),SHA(b[3:]))==ORBIT_DECODED
 assert r['url']==r['requestedURL']==base+ORBIT and r['status']==200 and r['contentType']==MIMES[ORBIT][0] and r['contentLength']==str(ORBIT_RAW[0]) and r['contentEncoding'] is None and r['cacheControl']=='no-store' and r['location'] is None and r['conditional']==dict.fromkeys(CONDITIONAL)
 return r
def typed_http(base,r,prov,integrity=False):
 path=r['url'][len(base):];pin=prov['routes'].get(path)
 assert pin is not None and path in MIMES and r['status']==200 and r['cacheControl']=='no-store' and r['conditional']==dict.fromkeys(CONDITIONAL) and r['redirectedFrom']==r['redirectedTo']==[] and r['location'] is None and r['contentType']==MIMES[path][0] and r['contentEncoding'] is None and r['contentLength']==str(pin['bytes']) and r['resourceType'] in MIMES[path][1],r
 actual=(r['bytes'],r['sha256']);want=(pin['bytes'],pin['sha256'])
 if actual==want:assert 'orbitRawCounterpart' not in r;return
 if integrity and path in prov['tamper'] and actual==(pin['bytes'],prov['tamper'][path]):assert 'orbitRawCounterpart' not in r;return
 assert path==ORBIT and want==ORBIT_RAW and actual==ORBIT_DECODED,('exact HTTP representation refused',r,want)
 z=r['orbitRawCounterpart'];assert z['url']==z['requestedURL']==base+ORBIT and z['status']==200 and z['contentType']==MIMES[ORBIT][0] and z['contentLength']==str(ORBIT_RAW[0]) and z['contentEncoding'] is None and z['cacheControl']=='no-store' and z['location'] is None and z['conditional']==dict.fromkeys(CONDITIONAL) and (z['bytes'],z['sha256'])==ORBIT_RAW and z['leadingBytes']==[239,187,191] and z['scope'].startswith('independent direct same-loopback server HTTP raw byte request; not product fetch'),z
class QA:
 def __init__(self,browser,base,out,seeds,dist,prov):
  self.browser,self.base,self.out,self.seeds,self.dist=browser,base,out,seeds,dist;self.counters=[];self.contexts=[];self.results=[];self.responses=[];self.errors=[];self.console=[];self.downloads=[];self.downloadReceipts=[];self.rendererReceipts=[];self.blobReceipts=[];self.pageIDs={};self.fileInputs=0;self.prov=prov;self.earlyPages={};self.netEvents=[];self.out.mkdir(parents=True,exist_ok=True)
 def save(self,name,obj):
  p=self.out/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(obj,ensure_ascii=True,indent=2)+'\n');return obj
 def group(self,name,**data):
  self.results.append({'group':name,**data});self.save('groups.json',self.results)
 def open(self,seed='initial',size=(1440,1000),units=None,tamper=None,denyStartup=False,delayLease=False,bootStage=None):
  c=self.browser.new_context(viewport={'width':size[0],'height':size[1]},device_scale_factor=1,accept_downloads=True,color_scheme='light');self.contexts.append(c)
  raw=self.seeds['records'][seed]['raw'] if seed else None
  c.add_init_script(script='('+INSTRUMENT+')('+json.dumps({'key':KEY,'seed':raw,'units':units,'denyStartup':denyStartup,'delayLease':delayLease,'bootStage':bootStage})+')')
  p=c.new_page();page_id='page-'+str(len(self.pageIDs)+1);self.pageIDs[p]=page_id
  p.on('download',lambda d:self.downloads.append(d.suggested_filename));p.on('pageerror',lambda e:self.errors.append(str(e)));p.on('console',lambda m:self.console.append({'type':m.type,'text':m.text}))
  self.earlyPages[p]={'document':0,'requests':{},'serial':0}
  p.on('request',lambda r:self.early_request(p,r));p.on('response',lambda r:self.early_response(p,r));p.on('requestfinished',lambda r:self.early_end(p,r,'finished'));p.on('requestfailed',lambda r:self.early_end(p,r,'failed'))
  if tamper:
   def change(route):
    res=route.fetch();data=res.body();headers={k:v for k,v in res.headers.items() if k.lower() not in ['content-length','content-encoding']};route.fulfill(status=res.status,headers={**headers,'content-length':str(len(data))},body=bytes([data[0]^1])+data[1:])
   p.route('**'+tamper,change)
  p.goto(self.base+ROUTE,wait_until='domcontentloaded');return p
 def ready(self,p,writable=True):
  p.wait_for_function('window.rasterTrackInspection!==undefined');p.wait_for_function('window.__qa.gl!==null');p.wait_for_function('(v)=>window.rasterTrackInspection.writable===v',arg=writable)
  a=self.audit(p)
  if a['scene'] and a['scene']['renderer']:self.rendererReceipts.append(a['scene']['renderer'])
  return a
 def raw(self,p):return raw_field(transport_eval(p,'()=>({raw:window.__qa.raw()})'))
 def audit(self,p):
  return transport_eval(p,'''()=>{const a=window.rasterTrackInspection,q=window.__qa;return {raw:q.raw(),writes:q.writes,reads:q.reads,draws:q.draws,events:q.events,storageEvents:q.storageEvents,dom:q.dom(),writable:a?.writable??false,lease:a?.leaseHeld??false,unknown:a?.unknownSaved??true,corrupt:a?.corrupt??false,repair:a?.canRepair??false,checkpoint:a?.checkpoint()??null,metrics:a?.metrics()??null,scene:a?.scene()??null,lastInput:a?.lastInput()??null,diagnostic:a?.diagnostic()??null,knownArchive:a?.knownArchive()??null,busy:a?.busy??false}}''')
 def settle(self,p):p.wait_for_function('!window.rasterTrackInspection.busy');return self.audit(p)
 def click(self,p,selector):
  loc=p.locator(selector);expect(loc).to_be_enabled();loc.click()
 def act(self,p,selector,event,settle=True):
  before=self.raw(p);n=len(json.loads(before)['journal']);self.click(p,selector)
  p.wait_for_function('([n,event])=>{const x=JSON.parse(window.__qa.raw());return x.journal.length>=n+1&&x.journal[n].type===event}',arg=[n,event]);a=self.settle(p) if settle else self.audit(p);return before,a
 def shot(self,p,name,full=False):
  s=self.out/(name+'.png');s.parent.mkdir(parents=True,exist_ok=True);p.screenshot(path=str(s),full_page=full);return {'file':str(s.relative_to(self.out)),'sha256':SHA(s.read_bytes()),'size':Image.open(s).size}
 def download(self,p,selector,name):
  with p.expect_download() as d:self.click(p,selector)
  path=self.out/name;path.parent.mkdir(parents=True,exist_ok=True);d.value.save_as(str(path));b=path.read_bytes();self.downloadReceipts.append({'page':self.pageIDs[p],'navigation':self.earlyPages[p]['document'],'file':str(path.relative_to(self.out)),'bytes':len(b),'sha256':SHA(b),'name':d.value.suggested_filename});self.save('download-receipts.json',self.downloadReceipts);return b
 def response(self,r,page_id):
  row={'page':page_id,'url':r.url,'status':r.status,'resourceType':r.request.resource_type}
  self.responses.append(row);self.complete_response(r,row)
 def complete_response(self,r,row):
  try:
   h=r.all_headers();req=r.request.all_headers()
   def chain(obj,name):
    out=[];v=getattr(obj,name)
    while v is not None:
     assert v.url not in out,'redirect cycle';out.append(v.url);v=getattr(v,name)
    return out
   row.update(cacheControl=h.get('cache-control'),lastModified=h.get('last-modified'),etag=h.get('etag'),conditional={k:req.get(k) for k in CONDITIONAL},contentType=h.get('content-type'),contentEncoding=h.get('content-encoding'),contentLength=h.get('content-length'),location=h.get('location'),redirectedFrom=chain(r.request,'redirected_from'),redirectedTo=chain(r.request,'redirected_to'))
   body=r.body();row.update(bytes=len(body),sha256=SHA(body))
   if r.url==self.base+ORBIT and (len(body),SHA(body))==ORBIT_DECODED:row['orbitRawCounterpart']=exact_orbit_counterpart(self.base)
  except Exception as e:row['bodyError']=str(e)
 def early_event(self,x,event,**extra):
  self.netEvents.append({**x['identity'],'event':event,'at':time.monotonic(),**extra})
 def early_request(self,p,r):
  # Passive native callbacks: no header/body reads or waits.
  q=self.earlyPages[p];nav=r.is_navigation_request() and r.frame==p.main_frame
  if nav:q['document']+=1
  q['serial']+=1
  x={'identity':{'page':self.pageIDs[p],'document':q['document'],'id':self.pageIDs[p]+'/request-'+str(q['serial']),'url':r.url,'resourceType':r.resource_type,'method':r.method,'mainNavigation':nav},'response':None,'row':None,'ended':None,'complete':False}
  assert r not in q['requests'];q['requests'][r]=x;self.early_event(x,'request')
 def early_response(self,p,r):
  x=self.earlyPages[p]['requests'][r.request];assert x['response'] is None
  x['response']=r;x['row']={'page':x['identity']['page'],'url':r.url,'status':r.status,'resourceType':r.request.resource_type,'requestId':x['identity']['id'],'document':x['identity']['document']}
  self.responses.append(x['row']);self.early_event(x,'response',status=r.status)
 def early_end(self,p,r,event):
  x=self.earlyPages[p]['requests'][r];assert x['ended'] is None;x['ended']=event
  if event=='failed':
   self.responses.append({'page':x['identity']['page'],'url':r.url,'failure':r.failure,'requestId':x['identity']['id'],'document':x['identity']['document']});self.early_event(x,event,failure=r.failure)
  else:self.early_event(x,event)
 def early_flush_finished(self,p):
  for x in list(self.earlyPages[p]['requests'].values()):
   if x['ended']=='finished' and x['response'] is not None and not x['complete']:
    self.complete_response(x['response'],x['row']);x['complete']=True;self.early_event(x,'metadata-read',receipt={k:v for k,v in x['row'].items() if k not in ['page','url','resourceType','requestId','document']})
 def early_required(self):
  paths={ROUTE:(self.prov['published']['htmlBytes'],self.prov['published']['htmlSHA'])}
  for n in ['scripts/theme.js?v=3','styles/viewer-theme.css','equipment-prototypes/07-04/current/station.css','vendor/three/three.module.js','vendor/three/three.core.js','vendor/three/OrbitControls.js','scripts/viewer-theme.js','equipment-prototypes/07-04/current/app.mjs?viewer-theme=1','equipment-prototypes/07-04/current/state.mjs','equipment-prototypes/07-04/current/session.mjs','equipment-prototypes/07-04/current/rig.mjs','equipment/07-04/echo-cellcyte-gen2.glb','equipment/07-04/solver.mjs','equipment/07-04/example-metadata.json','equipment/07-04/interactions.json','simulations/crystal-palace/working-models/07-04.glb.gz']:
   paths['/'+n]=(self.prov['routes']['/'+n]['bytes'],self.prov['routes']['/'+n]['sha256'])
  assert paths[MODULE_PATH]==(MODULE_BYTES,MODULE_SHA)
  return paths
 def early_snapshot(self,p):
  q=self.earlyPages[p];xs=[x for x in q['requests'].values() if x['identity']['document']==q['document']]
  return {'page':self.pageIDs[p],'document':q['document'],'eventCount':len(self.netEvents),'requests':[{'identity':x['identity'],'ended':x['ended'],'complete':x['complete'],'row':x['row']} for x in xs],'pending':[x['identity']['id'] for x in xs if x['ended'] is None]}
 def early_gate(self,p,stage,kind,peer=True):
  p.wait_for_function('window.__qa.boot.reached&&typeof window.rasterTrackInspection==="object"')
  # Exact required native request IDs, not global idle while the app's
  # native-result promise is intentionally held. Same 30s bound.
  deadline=time.monotonic()+30;required=self.early_required();q=self.earlyPages[p]
  while True:
   xs=[x for x in q['requests'].values() if x['identity']['document']==q['document']]
   matched={path:[x for x in xs if x['identity']['url']==self.base+path] for path in required}
   if any(len(v)>1 or any(x['ended']=='failed' for x in v) for v in matched.values()):break
   if all(len(v)==1 and v[0]['ended']=='finished' and v[0]['response'] is not None for v in matched.values()):break
   if time.monotonic()>=deadline:break
   p.wait_for_timeout(20)
  inspect='''()=>{const q=window.__qa;return {documentId:q.documentId,boot:q.boot,raw:q.raw(),reads:q.reads,writes:q.writes,draws:q.draws,gl:q.gl!==null,dom:q.dom(),origin:location.origin,sourceObjects:q.blobs.filter(v=>v.type==='text/javascript').length}}'''
  beforeBody=transport_eval(p,inspect);self.save(f'early-{stage}-{kind}-network-before-body.json',{'proof':beforeBody,'network':self.early_snapshot(p)});self.save('early-request-lifecycle.json',self.netEvents)
  self.early_flush_finished(p);proof=transport_eval(p,inspect)
  receipt={'stage':stage,'kind':kind,'proof':proof,'network':self.early_snapshot(p),'required':{path:list(pin) for path,pin in required.items()},'matched':{path:[x['identity']['id'] for x in v] for path,v in matched.items()},'scope':'actual native required Response and requestfinished before any body read/peer action; no global idle'}
  self.save(f'early-{stage}-{kind}-network-before-peer.json',receipt);self.save('early-request-lifecycle.json',self.netEvents)
  assert proof==beforeBody,'held native stage changed during deferred body read'
  if stage=='source':
   source_body_hold(proof['boot'],self.base,False);assert proof['sourceObjects']==0
  assert proof['boot']['stage']==stage and proof['boot']['reached'] and not proof['boot']['released'] and not proof['boot']['returned'] and proof['boot']['leaseRequests']==proof['reads']==proof['draws']==0 and not proof['writes'] and not proof['gl'] and proof['dom']['visibility']=='hidden' and proof['dom']['exportDisabled']
  assert proof['origin']==self.base and q['document']==1 and proof['raw']==self.seeds['records']['F0']['raw']
  for path,pin in required.items():
   v=matched[path];assert len(v)==1 and v[0]['ended']=='finished' and v[0]['complete'],(path,receipt)
   r=v[0]['row'];assert 'bodyError' not in r and 'headerError' not in r and pin==(self.prov['routes'][path]['bytes'],self.prov['routes'][path]['sha256']),(path,r,pin);typed_http(self.base,r,self.prov)
  if peer:
   self.add_peer(p)
   ready=transport_eval(p,'''key=>{const q=window.__qa,f=document.getElementById('qa-peer'),w=f.contentWindow;return{documentId:q.documentId,distinct:w.document!==document,origin:w.origin,ownOrigin:location.origin,readback:w.localStorage.getItem(key),raw:q.raw(),reads:q.reads,writes:q.writes,draws:q.draws,boot:q.boot,gl:q.gl!==null}}''',KEY)
   self.save(f'early-{stage}-{kind}-network-peer-ready.json',ready)
   assert ready['documentId']==proof['documentId'] and ready['distinct'] and ready['origin']==ready['ownOrigin']==self.base and ready['readback']==ready['raw']==proof['raw'] and ready['reads']==ready['draws']==ready['boot']['leaseRequests']==0 and not ready['writes'] and not ready['gl'] and not ready['boot']['released'] and not ready['boot']['returned']
   if stage=='source':source_body_hold(ready['boot'],self.base,False)
 def early_finish(self,p):
  # After actual work, explicitly finish observed request IDs; no global idle.
  q=self.earlyPages[p];deadline=time.monotonic()+30
  while any(x['ended'] is None for x in q['requests'].values()):
   if time.monotonic()>=deadline:break
   p.wait_for_timeout(20)
  self.early_flush_finished(p);self.save('early-request-lifecycle.json',self.netEvents)
  self.save('early-'+self.pageIDs[p]+'-document-'+str(q['document'])+'-network-end.json',self.early_snapshot(p))
  assert all(x['ended']=='finished' and x['response'] is not None and x['complete'] for x in q['requests'].values()),self.early_snapshot(p)
 def collect_blobs(self,p):
  p.wait_for_function('window.__qa.blobs.every(x=>x.revokedAt!==null || x.type==="text/javascript")')
  if p in self.earlyPages:self.early_finish(p)
  q=transport_eval(p,'()=>window.__qa.blobEvidence()');q['page']=self.pageIDs[p];q['navigation']=self.earlyPages[p]['document']
  if not any(x['documentId']==q['documentId'] for x in self.blobReceipts):self.blobReceipts.append(q)
  self.save('blob-provenance.json',self.blobReceipts)
 def close(self,p):
  self.collect_blobs(p)
  if p in self.earlyPages:self.early_finish(p)
  p.context.close()
 def add_peer(self,p):transport_eval(p,"()=>{const f=document.createElement('iframe');f.id='qa-peer';f.src='about:blank';f.style.display='none';document.body.append(f)}");p.wait_for_function("document.querySelector('#qa-peer')?.contentDocument!==null")
 def exact_identity(self,a,ident):
  assert a['metrics'] is not None
  for k in ['bodyId','sourceBodyUUID','historyBodyUUID','deskUUID','sourceDisplayUUID','trackBoardUUID','trackBodyUUID','markerUUID','fragmentUUID']:assert a['metrics'][k]==ident[k],k
 def neutral(self,a):
  assert a['unknown'] and not a['writable'] and not a['lease'] and a['metrics'] is None and a['scene'] is None and a['diagnostic'] is None
  d=a['dom'];assert d['visibility']=='hidden' and d['unknown'] and d['body']=='Unavailable' and d['panelChildren']==d['networkChildren']==0 and d['exportDisabled'] and d['caseDisabled'] 
 def ray(self,p,name,view,source,value=None,event=None,hit_action=None):
  hit_action=hit_action or event
  self.click(p,'button[data-view="'+view+'"]');p.locator('#instrument').scroll_into_view_if_needed();transport_eval(p,'window.scrollBy(0,document.getElementById("instrument").getBoundingClientRect().top-8)')
  hit=transport_eval(p,'''({name,source,value,event})=>{const a=window.rasterTrackInspection,q=a.target(name);if(!q)return null;const f=Math.fround;const tries=[[0,0]];for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++)if(dx||dy)tries.push([dx,dy]);tries.sort((i,j)=>i[0]*i[0]+i[1]*i[1]-j[0]*j[0]-j[1]*j[1]);for(const [dx,dy] of tries){const x=f(q.x+dx),y=f(q.y+dy),samples=[];for(const oy of [-.35,0,.35])for(const ox of [-.35,0,.35]){const X=f(x+ox),Y=f(y+oy),h=a.hit(X,Y);samples.push({x:X,y:Y,hit:h,own:document.elementFromPoint(X,Y)===document.getElementById('instrument')})}if(samples.every(s=>s.own&&s.hit?.action===event&&(source?s.hit.source===true&&s.hit.name===name&&s.hit.value===value:s.hit.authored===true&&s.hit.name.startsWith(name))))return {target:q,x,y,dx,dy,samples}}return {target:q,failed:true,center:a.hit(f(q.x),f(q.y))}}''',{'name':name,'source':source,'value':value,'event':hit_action})
  before=self.raw(p);n=len(json.loads(before)['journal']);eventStart=transport_eval(p,'window.__qa.events.length');hit['eventStart']=eventStart;self.save('rays/'+name+'-'+str(n)+'.json',hit);assert hit and not hit.get('failed'),(name,view,hit)
  p.mouse.click(hit['x'],hit['y']);p.wait_for_function('([n,event])=>JSON.parse(window.__qa.raw()).journal[n]?.type===event',arg=[n,event])
  actual=transport_eval(p,'''start=>{const q=window.__qa,a=window.rasterTrackInspection,events=q.events.slice(start),e=events.filter(e=>e.type==="pointerup").at(-1);return {events,event:e,input:a.lastInput(),hit:a.hit(e.x,e.y),own:document.elementFromPoint(e.x,e.y)===document.getElementById('instrument'),raw:q.raw()}}''',eventStart);hit['actual']=actual;hit['beforeRaw']=before;self.save('rays/'+name+'-'+str(n)+'-actual.json',hit)
  assert len([e for e in actual['events'] if e['type']=='pointerup'])==1 and actual['event']['isTrusted'] and actual['event']['id']=='instrument' and actual['own'] and actual['hit']['action']==hit_action and actual['input']['type']==event and actual['input']['origin'].startswith('Trusted native pointer')
  assert (actual['hit']['source'] is True and actual['hit']['name']==name and actual['hit']['value']==value) if source else (actual['hit']['authored'] is True and actual['hit']['name'].startswith(name))
  assert json.loads(actual['raw'])['journal'][n]=={'seq':n+1,'type':event,'payload':value}
  return hit,n+1
 def passive_ray(self,p,view,world,group):
  self.click(p,'button[data-view="'+view+'"]');p.locator('#instrument').scroll_into_view_if_needed();transport_eval(p,'window.scrollBy(0,document.getElementById("instrument").getBoundingClientRect().top-8)')
  q=transport_eval(p,'''v=>{const z=window.__qa,a=window.rasterTrackInspection,s=a.scene(),r=document.getElementById('instrument').getBoundingClientRect(),mul=(m,x)=>[0,1,2,3].map(i=>[0,1,2,3].reduce((z,j)=>z+m[i+4*j]*x[j],0)),p=mul(s.projection,mul(s.worldInverse,[...v,1])),x=Math.fround(r.left+(p[0]/p[3]+1)*r.width/2),y=Math.fround(r.top+(1-p[1]/p[3])*r.height/2);return{x,y,world:v,scene:s,rect:[r.left,r.top,r.right,r.bottom],viewport:[innerWidth,innerHeight],hit:a.hit(x,y),own:document.elementFromPoint(x,y)===document.getElementById('instrument'),beforeRaw:z.raw(),beforeWrites:z.writes.slice(),eventStart:z.events.length}}''',world);self.save('rays/'+group+'-pre.json',q);assert q['own'] and q['hit'] and not q['hit']['action'],q
  p.mouse.click(q['x'],q['y']);a=self.audit(p);native=transport_eval(p,'''start=>{const q=window.__qa,a=window.rasterTrackInspection,events=q.events.slice(start),ups=events.filter(e=>e.type==="pointerup"),e=ups.at(-1);return {events,event:e??null,hit:e?a.hit(e.x,e.y):null,own:!!e&&document.elementFromPoint(e.x,e.y)===document.getElementById('instrument'),raw:q.raw(),writes:q.writes.slice()}}''',q['eventStart']);q['actual']=native;self.save('rays/'+group+'-actual.json',{'ray':q,'audit':a})
  assert a['raw']==native['raw']==q['beforeRaw'] and a['writes']==native['writes']==q['beforeWrites'] and native['event']['isTrusted'] and native['event']['id']=='instrument' and native['own'] and native['hit']['name']==q['hit']['name'] and not native['hit']['action'] and len([e for e in native['events'] if e['type']=='pointerup'])==1;return q,a
 def exact_source(self,a,frame,read=True):
  d=a['diagnostic']['sourcePanel'];r=d['result'];m=r['measurement'];want={'complete':(1120,[43,33,82,60],40,28,10,5.6,56,'complete'),'cropped':(784,[100,33,127,60],None,None,None,None,None,'edge-clipped'),'blank':(0,None,None,None,None,None,None,'blank')}[frame]
  assert r['frameId']==frame and d['read'] is read and (m['visiblePixels'],m['visibleBoundsPx'],m['widthPx'],m['heightPx'],m['widthMm'],m['heightMm'],m['areaMm2'],m['status'])==want
  gray=r['raster']['grayscale'];assert len(gray)==128*96 and all(v==(212 if want[1] and want[1][0]<=i%128<=want[1][2] and want[1][1]<=i//128<=want[1][3] else 29) for i,v in enumerate(gray));assert 'grayscale' not in d['metadata']['raster']
  assert a['knownArchive']==(read and d['originalExampleMatches']);return r
 def exact_track(self,a,frame):
  d=a['diagnostic'];o=d['selected'];v=d['row'];rows=d['series']['rows'];ids=['F'+str(i) for i in range(7)];ts=[0,2000,5000,9000,11000,14000,17000];statuses=['complete','complete','missing','complete','complete','edge-clipped','blank'];counts=[1120,1120,None,1120,1120,784,0];centers=[[15625,9300],[16625,9700],None,[18625,10300],[19625,9900],None,None];bounds=[[43,33,82,60],[47,35,86,62],None,[55,38,94,65],[59,36,98,63],[100,36,127,63],None]
  vel=[None,[{'num':1,'den':2},{'num':1,'den':5}],None,None,[{'num':1,'den':2},{'num':-1,'den':5}],None,None];delta=[None,[1000,400],None,None,[1000,-400],None,None]
  assert len(rows)==7 and d['series']['authoritative'] is False and d['series']['nominalSpacingUm']==[250,200]
  for i,x in enumerate(rows):
   assert (x['frameId'],x['tMs'],x['status'],x['visiblePixels'],x['centerNominalUm'],x['visibleBoundsPx'],x['velocityNominalMmPerS'],x['deltaNominalUm'],x['elapsedMs'],x['priorFrameId'],x['gap'])==(ids[i],ts[i],statuses[i],counts[i],centers[i],bounds[i],vel[i],delta[i],None if i==0 else ts[i]-ts[i-1],None if i==0 else ids[i-1],i in [2,3,5,6]),x
   assert x['trackId']=='07-04/inert-rectangle-track-01' and x['speedSquaredNominalMm2PerS2']==({'num':29,'den':100} if i in [1,4] else None)
  i=ids.index(frame);assert v==rows[i] and o['frameId']==frame and o['status']==statuses[i] and o['centerNominalUm']==centers[i] and o['visibleBoundsPx']==bounds[i] and o['visiblePixels']==counts[i]
  if i==2:assert o['raster'] is None
  else:
   q=o['raster'];assert q['width']==128 and q['height']==96;g=q['grayscale'];assert len(g)==12288 and all(p==(212 if bounds[i] and bounds[i][0]<=j%128<=bounds[i][2] and bounds[i][1]<=j//128<=bounds[i][3] else 29) for j,p in enumerate(g))
  assert d['authoritative'] is False and d['flags']=={'virtualOnly':True,'documentaryPassiveFrame':True,'authoredInertRectangleTrack':True,'actualEquipmentControl':False,'actualAcquisition':False,'actualOptics':False,'actualCalibration':False,'physicalMeasurement':False,'biologicalSample':False,'culture':False,'viabilityAssay':False,'actualProcess':False}
  if d['evaluated']:assert d['evaluated']['result']==v and d['evaluated']['request']['frameId']==frame and d['evaluated']['request']['bodyId']==v['trackId']
  e=json.loads(a['raw']);assert e['state']['trackFrame']==frame and not any(k in a['raw'] for k in ['"grayscale"','"centerNominalUm"','"velocityNominalMmPerS"'])
  m=a['metrics'];assert m['bodyId']==v['trackId'] and m['trackFrame']==frame and m['markerVisible']==(i in [0,1,3,4]) and m['fragmentVisible']==(i==5)
  if centers[i]:
   p=[(centers[i][0]/250-63.5)*.0025,.092,-.04+(centers[i][1]/200-47.5)*.002];assert m['markerLocal']==p and all(abs(x-y)<1e-7 for x,y in zip(m['markerBox']['size'],[.1,.003,.056]))
  else:assert m['markerLocal'] is None and m['markerBox'] is None
  if i==5:assert m['fragmentScale']==[.7,1,1] and abs(m['fragmentBox']['size'][0]-.070)<1e-7
  else:assert m['fragmentBox'] is None
  return d
 def normal(self):
  p=self.open();a=self.ready(p);ident=a['metrics'];self.exact_source(a,'complete',False);self.exact_track(a,'F0');assert not a['knownArchive'] and p.locator('#export-archive').is_disabled() and p.locator('#export-panel').is_disabled();self.group('locked-preview-no-read',audit=a,image=self.shot(p,'preview'))
  for name,value in [('drawing_display',None),('select_cropped','cropped'),('select_blank','blank'),('select_complete','complete')]:
   event='source-view' if value is None else 'source-select';h,n=self.ray(p,name,'display' if value is None else 'desk-top',True,value,event);a=self.audit(p);self.exact_identity(a,ident);self.exact_source(a,value or 'complete');self.group('native-original-'+name,ray=h,audit=a,image=self.shot(p,'source-'+name))
  before=self.raw(p);b=self.download(p,'#export-panel','downloads/original-static.json');assert json.loads(b)==a['diagnostic']['sourcePanel']['result'];b2=self.download(p,'#export-png','downloads/original-static.png');im=Image.open(self.out/'downloads/original-static.png').convert('RGBA');assert im.size==(128,96) and list(im.getdata())==[(v,v,v,255) for v in a['diagnostic']['sourcePanel']['result']['raster']['grayscale']]
  assert p.locator('#export-archive').is_disabled() and self.raw(p)==before;self.group('raw-raster-json-and-native-png',raw=before,jsonSHA=SHA(b),pngSHA=SHA(b2),pixels=12288,archiveAvailable=False)
  for name,event,frame in [('NEXT','track-next','F1'),('READ','track-evaluate','F1'),('NEXT','track-next','F2'),('READ','track-evaluate','F2'),('PREV','track-prev','F1'),('FIRST','track-first','F0')]:
   h,_=self.ray(p,name,'track-top',False,None,event);a=self.audit(p);self.exact_identity(a,ident);self.exact_track(a,frame);self.group('native-authored-'+name+'-'+frame,ray=h,audit=a,image=self.shot(p,'authored-'+name+'-'+frame))
  for view,world,name in [('display',[.255,.261,-.0059],'authored inset exact original raster pixels'),('front-exterior',[-.218,.294,-.1662],None)]:
   q,a=self.passive_ray(p,view,world,'passive-'+view);assert (q['hit']['name']==name if name else q['hit']['origin']=='historical-passive-body') and not q['hit']['source'] and not q['hit']['authored'];self.group('passive-'+view,ray=q,audit=a)
  before=self.raw(p);self.click(p,'button[data-mode="prior"]');a=self.audit(p);assert a['raw']==before and a['metrics']['historyBodyVisible'] and not a['metrics']['deskVisible'] and not a['metrics']['sourceBodyVisible'] and not a['metrics']['teachingVisible'] and p.locator('button[data-act=source-view]').is_disabled()
  self.click(p,'button[data-mode="source"]');a=self.audit(p);assert a['raw']==before and a['metrics']['sourceBodyVisible'] and a['metrics']['deskVisible'] and not a['metrics']['historyBodyVisible'] and not a['metrics']['teachingVisible']
  self.click(p,'button[data-mode="refined"]');a=self.audit(p);self.exact_identity(a,ident);assert a['raw']==before and a['metrics']['historyBodyVisible'] and a['metrics']['deskVisible'] and a['metrics']['teachingVisible'] and not a['metrics']['sourceBodyVisible'];self.group('exclusive-comparator-and-no-mutation',audit=a)
  _,a=self.act(p,'button[data-act=track-evaluate]','track-evaluate');d=self.exact_track(a,'F0');raw=a['raw'];r=self.download(p,'#export-network','downloads/authored-track.json');diag=json.loads(r);assert diag['schema']=='bts.07-04.authored-inert-track-report.v1' and diag['authoritative'] is False and diag['result']==d['row'] and diag['series']==d['series'] and diag['request']==d['evaluated']['request'] and diag['selected']==d['selected'];b=self.download(p,'#export-session','downloads/canonical.json');assert b==raw.encode()
  self.collect_blobs(p);p.reload(wait_until='domcontentloaded');a=self.ready(p);assert a['raw']==raw and not a['writes'];self.exact_track(a,'F0');self.group('evaluated-export-canonical-reload',reportSHA=SHA(r),rawSHA=SHA(b),audit=a,image=self.shot(p,'reloaded'));self.close(p)
 def math(self):
  p=self.open();a=self.ready(p);ident=a['metrics'];_,a=self.act(p,'button[data-act=source-view]','source-view');self.exact_source(a,'complete');assert a['knownArchive'];b=self.download(p,'#export-archive','downloads/exact-original-metadata.json');assert len(b)==887 and SHA(b)==FIXTURE_SHA;self.group('exact-original-metadata-read-archive',audit=a,archiveSHA=SHA(b),image=self.shot(p,'exact-archive'))
  for i in range(7):
   f='F'+str(i)
   if i:_,a=self.act(p,'button[data-act=track-frame][data-value="'+f+'"]','track-frame')
   _,a=self.act(p,'button[data-act=track-evaluate]','track-evaluate');self.exact_identity(a,ident);d=self.exact_track(a,f);assert d['evaluated']['request']['frameId']==f;self.group('exact-seven-fixed-frames-'+f,audit=a,image=self.shot(p,'math-'+f))
  assert p.locator('button[data-act=track-next]').is_disabled()
  before=self.raw(p);_,a=self.act(p,'button[data-act=track-clear]','track-clear');assert a['diagnostic']['evaluated'] is None and a['raw']!=before and p.locator('#export-network').is_disabled();self.group('terminal-no-report-after-clear',audit=a);self.close(p)
  p=self.open('capacity');a=self.ready(p);raw=a['raw'];assert len(json.loads(raw)['journal'])==192;self.click(p,'button[data-act=source-view]');a=self.audit(p);assert a['raw']==raw and not a['writes'] and 'capacity' in p.locator('#event').inner_text().lower();self.group('canonical-capacity-refusal',audit=a);self.close(p)
 def shared(self):
  p=self.open('integrated');a=self.ready(p);assert a['scene'] and a['writable'];self.add_peer(p);p.wait_for_function('window.__qa.draws>0')
  before=transport_eval(p,'window.__qa.deferred.length');self.click(p,'#theme');p.wait_for_function('n=>window.__qa.deferred.length>n',arg=before);rows=transport_eval(p,'window.__qa.deferred');healthy=[x for x in rows[before:] if not x['peer'] and x['after']['draws']>x['before']['draws']];assert healthy,rows;h=healthy[-1];assert h['after']['reads']==h['before']['reads']+1 and h['before']['raw']==h['after']['raw'] and h['after']['writes']==h['before']['writes'] and h['after']['dom']['visibility']=='visible';self.group('published-healthy-native-shared-callback',row=h,image=self.shot(p,'shared-healthy'))
  target=self.seeds['records']['F0']['raw'];transport_eval(p,'b=>window.__qa.arm={raw:b}',target);self.click(p,'#theme');p.wait_for_function('window.__qa.deferred.some(x=>x.peer!==null)');row=transport_eval(p,'window.__qa.deferred.find(x=>x.peer!==null)');self.save('shared-peer-raw.json',row);assert row['peer']['distinct'] and row['peer']['after']==target and row['before']['raw']==target and row['after']['raw']==target;assert row['after']['draws']==row['before']['draws'] and row['after']['writes']==row['before']['writes'] and row['after']['reads']==row['before']['reads']+1 and row['after']['storageEvents']==row['before']['storageEvents'];assert row['after']['dom']['visibility']=='hidden' and row['after']['dom']['unknown'] and row['after']['dom']['panelChildren']==row['after']['dom']['networkChildren']==0 and row['after']['dom']['exportDisabled']
  p.wait_for_function('async()=>!(await navigator.locks.query()).held.some(x=>x.name==="'+KEY+'")');locks=transport_eval(p,'async()=>navigator.locks.query()');p.locator('#viewport').scroll_into_view_if_needed();passive=transport_eval(p,'''()=>{const q=window.__qa,v=document.getElementById("viewport"),r=v.getBoundingClientRect(),c=getComputedStyle(document.getElementById("scene-unavailable"));return{raw:q.raw(),reads:q.reads,writes:q.writes.length,draws:q.draws,dom:q.dom(),cover:{background:c.backgroundColor,display:c.display,visibility:c.visibility,opacity:c.opacity},center:document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.id}}''');path=self.out/'shared-stale-cover.png';p.locator('#viewport').screenshot(path=str(path));im=Image.open(path).convert('RGB');rgb=tuple(map(int,passive['cover']['background'][4:-1].split(', ')));coverage=sum(v==rgb for v in im.getdata())/(im.width*im.height);assert passive['reads']==row['after']['reads'] and passive['writes']==row['after']['writes'] and passive['draws']==row['after']['draws'] and passive['raw']==target and passive['center']=='scene-unavailable' and passive['cover']['visibility']=='visible' and passive['cover']['opacity']=='1' and coverage>=.9;passive['coverage']=coverage;passive['image']={'file':path.name,'sha256':SHA(path.read_bytes()),'size':list(im.size)};a=self.audit(p);self.neutral(a);self.group('published-stale-native-shared-callback',row=row,locks=locks,passive=passive,audit=a,image=self.shot(p,'shared-stale'));self.close(p)
 def captured_accessor_fault(self,kind):
  p=self.open('F0');a=self.ready(p);assert a['writable'] and a['lease'] and a['dom']['visibility']=='visible';self.add_peer(p);p.wait_for_function('window.__qa.draws>0');p.locator('#viewport').scroll_into_view_if_needed()
  beforefile=self.out/f'accessor-{kind}-before.png';p.locator('#viewport').screenshot(path=str(beforefile));raw=self.raw(p);target=self.seeds['records']['integrated']['raw']
  receipt=transport_eval(p,'''({kind,target,raw,key})=>{const q=window.__qa,peer=document.getElementById('qa-peer').contentWindow;const info=()=>{const view=document.getElementById('viewport'),cover=document.getElementById('scene-unavailable'),c=document.getElementById('instrument'),r=view.getBoundingClientRect(),o=getComputedStyle(cover);return {raw:q.raw(),reads:q.reads,writes:q.writes.length,draws:q.draws,dom:q.dom(),cover:{background:o.backgroundColor,display:o.display,visibility:o.visibility,opacity:o.opacity},viewport:[r.width,r.height],centerOwner:document.elementFromPoint(r.left+r.width*.5,r.top+r.height*.5)?.id??null,canvas:c.id,accessorFaultCount:q.accessorFaults.length}};q.captureAccessorEvent=info;window.addEventListener('storage',e=>{const captured=q.storageEvents.at(-1);q.capturedStorageAfter.push({event:captured,after:info(),sameTrusted:e.isTrusted===captured.isTrusted,sameKey:e.key===captured.key})});const nativeFault=q.denyGlobalAccessor(),before=info(),eventStart=q.storageEvents.length;let readback;if(kind==='roundtrip'){peer.localStorage.setItem(key,target);const b=peer.localStorage.getItem(key);peer.localStorage.setItem(key,raw);readback=[b,peer.localStorage.getItem(key)]}else{peer.localStorage.clear();readback=[peer.localStorage.getItem(key)];if(kind==='clear-then-restore'){peer.localStorage.setItem(key,raw);readback.push(peer.localStorage.getItem(key))}}return {documentId:q.documentId,distinct:peer.document!==document&&peer!==window,kind,target,raw,readback,nativeFault,before,eventStart,finalRaw:q.raw(),afterPeer:{reads:q.reads,writes:q.writes.length,events:q.storageEvents.length}}}''',{'kind':kind,'target':target,'raw':raw,'key':KEY})
  self.save(f'accessor-{kind}-initial.json',receipt);assert receipt['nativeFault']['configured'] and receipt['nativeFault']['probe']['name']=='SecurityError' and receipt['distinct'] and receipt['before']['dom']['visibility']=='visible' and receipt['before']['dom']['panelChildren']>0 and receipt['before']['dom']['networkChildren']>0;assert receipt['afterPeer']=={'reads':receipt['before']['reads'],'writes':receipt['before']['writes'],'events':receipt['eventStart']}
  need=1 if kind=='clear' else 2;p.wait_for_function('n=>window.__qa.capturedStorageAfter.length>=n',arg=need)
  # No product getter after peer mutation. Post-listener runs synchronously in
  # the same real event after the original app handler, before any own getter.
  actual=transport_eval(p,'''async key=>{const q=window.__qa,locks=await navigator.locks.query();return {rows:q.capturedStorageAfter,raw:q.raw(),reads:q.reads,writes:q.writes,draws:q.draws,dom:q.dom(),locks,accessorFaults:q.accessorFaults}}''',KEY)
  self.save(f'accessor-{kind}-post-event.json',actual);rows=actual['rows'];assert len(rows)==need and all(x['sameTrusted'] and x['sameKey'] and x['event']['isTrusted'] and x['event']['local'] and not x['event']['session'] for x in rows);assert receipt['finalRaw']==actual['raw']==(None if kind=='clear' else raw)
  expected=[(KEY,raw,target),(KEY,target,raw)] if kind=='roundtrip' else [(None,None,None)]+([(KEY,None,raw)] if kind=='clear-then-restore' else [])
  assert [(x['event']['key'],x['event']['oldValue'],x['event']['newValue']) for x in rows]==expected
  assert receipt['readback']==([target,raw] if kind=='roundtrip' else [None,raw] if kind=='clear-then-restore' else [None]);assert rows[0]['event']['before']['dom']['visibility']=='visible'
  for x in rows:
   b=x['event']['before'];r=x['after'];assert b['raw']==r['raw']==receipt['finalRaw'] and b['reads']==r['reads']==receipt['before']['reads'] and b['writes']==r['writes']==receipt['before']['writes'] and b['draws']==r['draws'] and r['dom']['visibility']=='hidden' and r['dom']['unknown'] and r['dom']['body']=='Unavailable' and r['dom']['panelChildren']==r['dom']['networkChildren']==0 and r['dom']['exportDisabled'] and r['dom']['caseDisabled']  and 'External storage event' in r['dom']['authority'];assert r['cover']['display']!='none' and r['cover']['visibility']=='visible' and r['cover']['opacity']=='1' and r['centerOwner']=='scene-unavailable'
  p.wait_for_function('async key=>!(await navigator.locks.query()).held.some(x=>x.name===key)',arg=KEY);actual['releasedBeforeGetter']=transport_eval(p,'async()=>navigator.locks.query()');assert not any(x['name']==KEY for x in actual['releasedBeforeGetter']['held']);assert actual['reads']==receipt['before']['reads'] and len(actual['writes'])==receipt['before']['writes']==0 and not any('/equipment-prototypes/07-04/current/app.mjs' in x['stack'] for x in actual['accessorFaults'])
  afterfile=self.out/f'accessor-{kind}-after.png';p.locator('#viewport').screenshot(path=str(afterfile));images=[{'file':f.name,'sha256':SHA(f.read_bytes()),'size':list(Image.open(f).size)} for f in [beforefile,afterfile]]
  with Image.open(beforefile) as b,Image.open(afterfile) as c:
   b=b.convert('RGB');c=c.convert('RGB');assert b.size==c.size;bg=rows[-1]['after']['cover']['background'];assert bg.startswith('rgb(');rgb=tuple(map(int,bg[4:-1].split(', ')));xy=[(int(c.width*x/10),int(c.height*y/10)) for x in [1,3,5,7,9] for y in [1,3,7,9]];samples=[{'xy':list(pt),'before':list(b.getpixel(pt)),'after':list(c.getpixel(pt))} for pt in xy];assert all(x['after']==list(rgb) for x in samples) and any(x['before']!=x['after'] for x in samples);coverage=sum(px==rgb for px in c.getdata())/(c.width*c.height);assert coverage>=.9 and images[0]['sha256']!=images[1]['sha256']
  actual['pixelEvidence']={'background':list(rgb),'coverage':coverage,'samples':samples};actual['beforeFirstGetter']=transport_eval(p,'()=>({raw:window.__qa.raw(),reads:window.__qa.reads,writes:window.__qa.writes,dom:window.__qa.dom()})');assert actual['beforeFirstGetter']['reads']==receipt['before']['reads'] and not actual['beforeFirstGetter']['writes'] and actual['beforeFirstGetter']['raw']==receipt['finalRaw'];self.save(f'accessor-{kind}-complete-passive.json',actual)
  a=self.audit(p);self.neutral(a);assert a['raw']==receipt['finalRaw'] and not a['writes']
  self.collect_blobs(p);p.reload(wait_until='domcontentloaded');restored=self.ready(p);reentry=transport_eval(p,'()=>({documentId:window.__qa.documentId,accessorOK:window.localStorage instanceof Storage,raw:window.__qa.raw(),faults:window.__qa.accessorFaults})');assert reentry['documentId']!=receipt['documentId'] and reentry['accessorOK'] and not reentry['faults'] and reentry['raw']==receipt['finalRaw'] and restored['raw']==receipt['finalRaw'] and restored['writable'] and restored['lease'] and restored['dom']['visibility']=='visible' and not restored['writes'];self.group('captured-accessor-denied-'+kind,receipt=receipt,actual=actual,audit=a,reentry=reentry,restored=restored,images=images);self.close(p)
 def authority(self):
  getters={'writable':False,'leaseHeld':False,'unknownSaved':True,'corrupt':False,'canRepair':False,'busy':False,'snapshot':None,'checkpoint':None,'diagnostic':None,'knownArchive':None,'scene':None,'metrics':None,'lastInput':None,'target':None,'hit':None}
  for drift in ['change','clear','denial']:
   for k,expected in getters.items():
    p=self.open('F0');self.ready(p);self.add_peer(p);target=self.seeds['records']['integrated']['raw']
    r=transport_eval(p,'''({drift,k,target})=>{const q=window.__qa,a=window.rasterTrackInspection,prior=q.raw(),events=q.storageEvents.length,writes=q.writes.length;let peer=null;if(drift==='change')peer=q.peer(target);if(drift==='clear')peer=q.peer(null);if(drift==='denial')q.denyRead=true;const member=a[k];const first=typeof member==='function'?member('select_complete',0):member,after={raw:q.raw(),writes:q.writes.length,storageEvents:q.storageEvents.length,dom:q.dom()};return {first,prior,events,writes,peer,after}}''',{'drift':drift,'k':k,'target':target});self.save('getter-'+drift+'-'+k+'.json',r);assert r['first']==expected and r['writes']==r['after']['writes'] and r['events']==r['after']['storageEvents'];assert r['after']['dom']['visibility']=='hidden' and r['after']['dom']['body']=='Unavailable' and r['after']['dom']['panelChildren']==r['after']['dom']['networkChildren']==0 and r['after']['dom']['exportDisabled'];assert r['after']['raw']==(target if drift=='change' else None if drift=='clear' else r['prior']);a=self.audit(p);self.neutral(a);self.group('first-getter-'+drift+'-'+k,first=r,audit=a);self.close(p)
  for kind in ['roundtrip','clear-key-null','other-area']:
   p=self.open('F0');self.ready(p);self.add_peer(p);raw=self.raw(p);target=self.seeds['records']['integrated']['raw']
   r=transport_eval(p,'''({kind,target,raw,key})=>{const q=window.__qa,p=document.getElementById('qa-peer').contentWindow,events=q.storageEvents.length;let readback;if(kind==='roundtrip'){p.localStorage.setItem(key,target);const b=p.localStorage.getItem(key);p.localStorage.setItem(key,raw);readback=[b,p.localStorage.getItem(key)]}else if(kind==='clear-key-null'){p.localStorage.clear();readback=p.localStorage.getItem(key)}else{p.sessionStorage.setItem(key,target);readback=p.sessionStorage.getItem(key)}return {distinct:p.document!==document,events,readback,raw:q.raw(),writes:q.writes.length}}''',{'kind':kind,'target':target,'raw':raw,'key':KEY})
   self.save('captured-'+kind+'.json',r);assert r['distinct'];p.wait_for_function('n=>window.__qa.storageEvents.length>=n',arg=r['events']+(2 if kind=='roundtrip' else 1));a=self.audit(p);events=a['storageEvents'][r['events']:];assert all(x['isTrusted'] for x in events) and len(a['writes'])==r['writes']
   if kind=='roundtrip':assert r['readback']==[target,raw] and a['raw']==raw and [(x['oldValue'],x['newValue']) for x in events[:2]]==[(raw,target),(target,raw)] and all(x['local'] for x in events[:2]);self.neutral(a)
   elif kind=='clear-key-null':assert r['readback'] is None and a['raw'] is None and any(x['key'] is None and x['local'] for x in events);self.neutral(a)
   else:assert r['readback']==target and a['raw']==raw and events[0]['session'] and not events[0]['local'] and a['writable'] and a['lease'] and not a['unknown']
   self.group('captured-'+kind,peer=r,audit=a,image=self.shot(p,'authority-'+kind));self.close(p)
  for kind in ['roundtrip','clear','clear-then-restore']:self.captured_accessor_fault(kind)
  p=self.open('F0',denyStartup=True);a=self.ready(p,False);self.neutral(a);assert a['raw']==self.seeds['records']['F0']['raw'] and not a['writes'];self.group('denied-startup-no-default',audit=a,image=self.shot(p,'authority-denied-startup'));self.close(p)
  p=self.open('F0');self.ready(p);transport_eval(p,'''()=>document.getElementById('export-session').addEventListener('click',e=>{if(e.isTrusted)window.__qa.denyRead=true},{once:true,capture:true})''');before=self.raw(p);self.click(p,'#export-session');a=self.audit(p);assert a['raw']==before and not a['writes'] and not self.downloads;self.neutral(a);self.group('trusted-export-denied',audit=a,image=self.shot(p,'authority-export'));self.close(p)
  p=self.open('initial');self.ready(p);before=self.raw(p);quota=transport_eval(p,'''()=>{let i=0;for(;i<32;i++){try{localStorage.setItem('qa-fill-'+i,'x'.repeat(262144))}catch(e){if(e.name!=='QuotaExceededError')throw e;break}}if(i===32)throw Error('native storage quota not observed');let lo=0,hi=262144;while(lo<hi){const mid=Math.ceil((lo+hi)/2);try{localStorage.setItem('qa-tail','x'.repeat(mid));lo=mid}catch(e){if(e.name!=='QuotaExceededError')throw e;hi=mid-1}}return {blocks:i,tail:lo,observedNativeQuota:true}}''');self.click(p,'button[data-act=track-evaluate]');p.wait_for_function('!window.rasterTrackInspection.writable');a=self.audit(p);assert a['raw']==before and not a['writable'] and a['writes'] and a['writes'][-1]['fault'] is False;self.group('actual-native-growing-quota',quota=quota,audit=a,image=self.shot(p,'authority-native-quota'));self.close(p)
 def choose(self,p,selector,data,name='session.json',buffer_negative=False):
  self.fileInputs+=1;number=self.fileInputs;path=self.out/'native-inputs'/f'{number:02d}-{name}';path.parent.mkdir(exist_ok=True);path.write_bytes(data)
  start=transport_eval(p,'window.__qa.events.length');fstart=transport_eval(p,'window.__qa.fileEvents.length');before=self.raw(p);modals=transport_eval(p,'window.__qa.modalOpens.length');writes=transport_eval(p,'window.__qa.writes.length')
  with p.expect_file_chooser() as ch:self.click(p,selector)
  if buffer_negative:ch.value.set_files({'name':name,'mimeType':'application/json','buffer':data})
  else:ch.value.set_files(str(path.resolve()))
  p.wait_for_function('n=>window.__qa.events.slice(n).some(e=>e.type==="change"&&e.id==="file-session")',arg=start)
  events=transport_eval(p,'n=>window.__qa.events.slice(n)',start);files=transport_eval(p,'async n=>(await window.__qa.fileEvidence()).slice(n)',fstart)
  clicks=[e for e in events if e['type']=='click' and e['id']==selector.removeprefix('#')];changes=[e for e in events if e['type'] in ['input','change'] and e['id']=='file-session']
  receipt={'fixture':str(path.relative_to(self.out)),'mode':'explicit synthetic payload-buffer negative' if buffer_negative else 'native local filesystem path chooser','expectedSHA':SHA(data),'expectedBytes':len(data),'files':files,'events':events,'modalsBefore':modals,'writesBefore':writes};put_raw(receipt,'beforeRaw',before);put_raw(receipt,'afterRaw',self.raw(p));self.save(f'native-inputs/receipt-{number:02d}.json',receipt)
  assert clicks and clicks[-1]['isTrusted'] and {e['type'] for e in changes}=={'input','change'} and all(e['isTrusted'] is (not buffer_negative) for e in changes),receipt
  assert len(files)>=2 and {e['type'] for e in files}=={'input','change'} and all(e['sha256']==SHA(data) and e['bytes']==e['size']==len(data) and e['isTrusted'] is (not buffer_negative) for e in files),receipt
  if not buffer_negative:assert all(e['name']==path.name for e in files)
  assert raw_field(receipt,'afterRaw')==before
  return receipt
 def refused_file(self,p,selector,data,name,buffer=False):
  status=transport_eval(p,'window.__qa.statusEvents.length');file=self.choose(p,selector,data,name,buffer);p.wait_for_function('n=>window.__qa.statusEvents.slice(n).some(x=>x.text.startsWith("Import refused:"))',arg=status)
  a=self.audit(p);modal=transport_eval(p,'window.__qa.modalOpens.length');assert raw_field(a)==raw_field(file,'beforeRaw') and len(a['writes'])==file['writesBefore'] and modal==file['modalsBefore'] and not a['dom']['modal'];file['modalsAfter']=modal;file['writesAfter']=len(a['writes']);return file,a
 def consent(self):
  valid=self.seeds['records']['F0']['raw'].encode();units=[65,0,55296,66,56320,13,10]
  for scope in ['valid','damaged']:
   p=self.open('initial',units=units if scope=='damaged' else None);self.ready(p,scope=='valid');sel='#repair-session' if scope=='damaged' else '#import-session'
   if scope=='damaged':
    p.wait_for_function('window.rasterTrackInspection.canRepair');assert transport_eval(p,'window.__qa.units()')==units
    b=self.download(p,'#export-forensic','downloads/damaged-original.utf16le.bin');assert b==b''.join(x.to_bytes(2,'little') for x in units);a=self.audit(p);assert a['corrupt'] and a['repair'] and not a['writable'] and a['dom']['visibility']=='hidden';exact_damaged(self.raw(p),units);exact_damaged(raw_field(a),units);self.group('damaged-exact-utf16-forensic',units=units,sha=SHA(b),audit=a)
   for kind,data,buffer in [('untrusted-buffer',valid,True),('noncanonical-space',b' '+valid,False),('duplicate-schema',valid.replace(b'\"schema\":',b'\"schema\":\"shadow\",\"schema\":',1),False),('utf8-bom',b'\xef\xbb\xbf'+valid,False),('malformed-utf8',valid+b'\xff',False)]:
    f,a=self.refused_file(p,sel,data,scope+'-'+kind+'.json',buffer);
    if scope=='damaged':exact_damaged(raw_field(f,'beforeRaw'),units);exact_damaged(raw_field(f,'afterRaw'),units);exact_damaged(raw_field(a),units)
    self.group(scope+'-refused-'+kind,file=f,audit=a)
   f=self.choose(p,sel,valid,scope+'-valid.json');expect(p.locator('#consent-dialog')).to_be_visible();f['modalBeforeDecision']=transport_eval(p,'()=>({open:document.getElementById("consent-dialog").open,count:window.__qa.modalOpens.length})');self.click(p,'#consent-cancel');a=self.audit(p);assert raw_field(a)==raw_field(f,'beforeRaw') and len(a['writes'])==f['writesBefore'] and not a['dom']['modal'];
   if scope=='damaged':exact_damaged(raw_field(f,'beforeRaw'),units);exact_damaged(raw_field(f,'afterRaw'),units);exact_damaged(raw_field(a),units)
   self.group(scope+'-native-cancel',file=f,audit=a)
   f=self.choose(p,sel,valid,scope+'-accept.json');expect(p.locator('#consent-dialog')).to_be_visible();f['modalBeforeDecision']=transport_eval(p,'()=>({open:document.getElementById("consent-dialog").open,count:window.__qa.modalOpens.length})');self.click(p,'#consent-accept');p.wait_for_function('v=>window.__qa.raw()===v',arg=valid.decode());a=self.audit(p);assert a['writable'] and a['raw']==valid.decode() and len(a['writes'])==f['writesBefore']+1;
   if scope=='damaged':exact_damaged(raw_field(f,'beforeRaw'),units);exact_damaged(raw_field(f,'afterRaw'),units)
   self.group(scope+'-native-accept-exact',file=f,audit=a,image=self.shot(p,'consent-'+scope+'-accepted'));self.close(p)
  target=self.seeds['records']['integrated']['raw']
  for scope in ['valid','damaged']:
   for path in ['notification-cancels','affirmative-capture']:
    p=self.open('initial',units=units if scope=='damaged' else None);self.ready(p,scope=='valid');self.add_peer(p);sel='#repair-session' if scope=='damaged' else '#import-session'
    if scope=='damaged':p.wait_for_function('window.rasterTrackInspection.canRepair')
    f=self.choose(p,sel,valid,scope+'-'+path+'.json');expect(p.locator('#consent-dialog')).to_be_visible();f['modalBeforeDecision']=transport_eval(p,'()=>({open:document.getElementById("consent-dialog").open,count:window.__qa.modalOpens.length})')
    if path=='notification-cancels':
     peer=transport_eval(p,'v=>window.__qa.peer(v)',target);assert peer['distinct'] and peer['after']==target and raw_field(peer,'before')==raw_field(f,'beforeRaw')
     if scope=='damaged':exact_damaged(raw_field(peer,'before'),units)
     p.wait_for_function('window.rasterTrackInspection.unknownSaved&&!window.rasterTrackInspection.writable&&!document.getElementById("consent-dialog").open');a=self.audit(p);assert a['raw']==target and not a['writes'];self.neutral(a);
     if scope=='damaged':
      old=[e for e in a['storageEvents'] if e['isTrusted'] and e['key']==KEY and e['newValue']==target];assert len(old)==1;exact_damaged(raw_field(old[0],'oldValue'),units)
     self.group(scope+'-peer-notification-cancels',file=f,peer=peer,audit=a)
    else:
     transport_eval(p,'''b=>document.getElementById('consent-accept').addEventListener('click',e=>{if(!e.isTrusted)return;const q=window.__qa;q.consentPeer={event:{isTrusted:e.isTrusted,id:e.target.id},before:q.raw(),writes:q.writes.length,modal:q.dom().modal,peer:q.peer(b),after:q.raw(),storageEvents:q.storageEvents.length}},{once:true,capture:true})''',target)
     self.click(p,'#consent-accept');p.wait_for_function('window.rasterTrackInspection.unknownSaved&&!window.rasterTrackInspection.writable&&!document.getElementById("consent-dialog").open')
     p.wait_for_function('([key,target])=>window.__qa.storageEvents.some(x=>x.isTrusted&&x.key===key&&x.newValue===target)',arg=[KEY,target]);peer=transport_eval(p,'window.__qa.consentPeer');a=self.audit(p);self.save(scope+'-affirmative-peer.json',peer);assert peer['event']['isTrusted'] and peer['modal'] and peer['peer']['distinct'] and peer['after']==target and a['raw']==target and len(a['writes'])==peer['writes']==0 and raw_field(peer,'before')==raw_field(peer['peer'],'before')==raw_field(f,'beforeRaw');self.neutral(a);
     if scope=='damaged':
      exact_damaged(raw_field(peer,'before'),units);exact_damaged(raw_field(peer['peer'],'before'),units);old=[e for e in a['storageEvents'] if e['isTrusted'] and e['key']==KEY and e['newValue']==target];assert len(old)==1;exact_damaged(raw_field(old[0],'oldValue'),units)
     self.group(scope+'-peer-before-native-affirmative',file=f,peer=peer,audit=a)
    self.close(p)
 def lifecycle(self):
  for delayed in [False,True]:
   p=self.open('F0',delayLease=delayed);a=self.ready(p,not delayed);before=self.raw(p)
   if delayed:
    p.wait_for_function('window.__qa.leaseEvents.some(x=>x.kind==="native-offer-before-app")');stage=transport_eval(p,'async()=>({events:window.__qa.leaseEvents,locks:await navigator.locks.query(),writer:window.rasterTrackInspection.writable,lease:window.rasterTrackInspection.leaseHeld,raw:window.__qa.raw()})');assert stage['events'][0]['name']==KEY and stage['events'][0]['mode']=='exclusive' and any(x['name']==KEY for x in stage['locks']['held']) and not stage['writer'] and not stage['lease'] and stage['raw']==before;self.group('actual-native-lock-offered-delayed',stage=stage)
   else:
    p.wait_for_function('window.__qa.draws>0');p.locator('#instrument').scroll_into_view_if_needed();s=self.out/'lifecycle-before-synthetic.png';p.locator('#instrument').screenshot(path=str(s));before_sha=SHA(s.read_bytes())
    transport_eval(p,"window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))");a=self.audit(p);t=self.out/'lifecycle-after-synthetic.png';p.locator('#instrument').screenshot(path=str(t));assert SHA(t.read_bytes())==before_sha and a['raw']==before and not a['writes'] and a['writable'] and a['lease'] and a['dom']['visibility']=='visible' and any(e['type']=='pagehide' and not e['isTrusted'] for e in a['events']);self.group('synthetic-pagehide-inert',audit=a,images=[{'file':s.name,'sha256':before_sha,'size':list(Image.open(s).size)},{'file':t.name,'sha256':SHA(t.read_bytes()),'size':list(Image.open(t).size)}])
   # Actual navigation causes trusted native pagehide. Listener installed after
   # product handler records its synchronous withdrawal. Native offered lock
   # may be released by browser document departure, or by the late app callback;
   # observe which events actually occur, not infer a callback ran.
   transport_eval(p,'''()=>window.addEventListener('pagehide',e=>{const q=window.__qa,a=window.rasterTrackInspection;const receipt={trusted:e.isTrusted,target:e.target===window?'window':e.target===document?'document':'other',current:e.currentTarget===window,raw:q.raw(),writes:q.writes,lease:a.leaseHeld,writable:a.writable,unknown:a.unknownSaved,dom:q.dom(),lockEvents:q.leaseEvents};sessionStorage.setItem('qa-pagehide-receipt',JSON.stringify(receipt));q.pagehideObserved=e.isTrusted;if(q.leaseGate)q.leaseGate()},{once:true})''')
   self.collect_blobs(p);sink=self.base+'/qa-lifecycle-sink.html';p.route(sink,lambda route:route.fulfill(status=200,content_type='text/html; charset=utf-8',headers={'Cache-Control':'no-store','Content-Length':str(len(b'<!doctype html><title>Local QA navigation destination</title><p>Independent local QA destination</p>'))},body='<!doctype html><title>Local QA navigation destination</title><p>Independent local QA destination</p>'));p.goto(sink,wait_until='domcontentloaded')
   receipt=transport_eval(p,"JSON.parse(sessionStorage.getItem('qa-pagehide-receipt'))");self.save('lifecycle-departure-'+str(delayed)+'.json',receipt);assert receipt and receipt['trusted'] and receipt['target'] in ['window','document'] and receipt['current'] and receipt['raw']==before and not receipt['writes'] and not receipt['lease'] and not receipt['writable'] and receipt['unknown'] and receipt['dom']['visibility']=='hidden' and receipt['dom']['panelChildren']==receipt['dom']['networkChildren']==0
   p.wait_for_function('async key=>!(await navigator.locks.query()).held.some(x=>x.name===key)',arg=KEY)
   successor=transport_eval(p,'''async key=>{const before=await navigator.locks.query(),raw=localStorage.getItem(key),offer=await navigator.locks.request(key,{ifAvailable:true,mode:'exclusive'},lock=>({name:lock?.name??null,mode:lock?.mode??null}));return {before,raw,offer,after:await navigator.locks.query(),lateAppEvents:JSON.parse(sessionStorage.getItem('qa-late-lease-events')||'null')}}''',KEY);assert successor['raw']==before and successor['offer']=={'name':KEY,'mode':'exclusive'} and not any(x['name']==KEY for x in successor['after']['held'])
   late=successor['lateAppEvents'];classification='not applicable; established writer'
   if delayed:
    assert late and late[0]==receipt['lockEvents'][0] and late[0]['kind']=='native-offer-before-app' and all(x['raw']==before and x['writes']==0 and x['name']==KEY and x['mode']=='exclusive' for x in late)
    if len(late)==1:classification='native offer observed; old app callback delivery not observed; no cancellation claim'
    else:
     assert [x['kind'] for x in late]==['native-offer-before-app','native-offer-delivered-to-app','app-callback-returned'] and late[0]['at']<=late[1]['at']<=late[2]['at'] and late[1]['pagehideObserved'] and late[2]['pagehideObserved'] and not late[2]['writable'] and not late[2]['lease'] and late[2]['unknown'];classification='actual old app callback delivery and return observed after trusted pagehide; successor proves native lock released'
   else:assert late is None
   self.save('lifecycle-successor-'+str(delayed)+'.json',{'successor':successor,'classification':classification});self.group('genuine-pagehide-'+('delayed-native-offer' if delayed else 'established-writer'),receipt=receipt,successor=successor,classification=classification)
   self.early_finish(p);p.context.close()
 def early_inert_stages(self,p,stage,initial,target):
  receipts=[];cases=[('synthetic-current',KEY,initial,target,False,True,False),('trusted-unrelated-local','qa-irrelevant',None,'independent-inert-local',True,True,False),('trusted-same-top-session',KEY,None,target,True,False,True)]
  for name,key,old,new,trust,local,session in cases:
   action=transport_eval(p,'''({name,key,old,new:nextValue,initial,target})=>{const q=window.__qa,peer=document.getElementById("qa-peer").contentWindow,info=q.captureAccessorEvent,start=q.capturedStorageAfter.length,nativeStart=q.storageEvents.length,before=info();let oldRead,newRead,dispatch=null;
    if(name==="synthetic-current"){oldRead=q.raw();dispatch=window.dispatchEvent(new StorageEvent("storage",{key,oldValue:old,newValue:nextValue,storageArea:window.localStorage}));newRead=q.raw()}
    else if(name==="trusted-unrelated-local"){oldRead=peer.localStorage.getItem(key);peer.localStorage.setItem(key,nextValue);newRead=peer.localStorage.getItem(key)}
    else{oldRead=peer.sessionStorage.getItem(key);peer.sessionStorage.setItem(key,nextValue);newRead=peer.sessionStorage.getItem(key)}
    return {name,key,old,new:nextValue,oldRead,newRead,dispatch,distinct:peer!==window&&peer.document!==document,sameTop:peer.top===window,documentId:q.documentId,start,nativeStart,before,afterAction:info(),capturedAfterAction:q.capturedStorageAfter.length,nativeAfterAction:q.storageEvents.length}}''',{'name':name,'key':key,'old':old,'new':new,'initial':initial,'target':target})
   self.save(f'early-{stage}-inert-{name}-action.json',action)
   p.wait_for_function('n=>window.__qa.capturedStorageAfter.length>n',arg=action['start'])
   current=transport_eval(p,'()=>({rows:window.__qa.capturedStorageAfter,events:window.__qa.storageEvents,after:window.__qa.captureAccessorEvent()})')
   self.save(f'early-{stage}-inert-{name}-observed.json',current)
   assert action['distinct'] and action['sameTop'] and action['name']==name and action['key']==key and action['old']==old and action['new']==new
   assert len(current['rows'])==action['start']+1 and len(current['events'])==action['nativeStart']+1
   row=current['rows'][action['start']];e=row['event'];assert e==current['events'][action['nativeStart']]
   assert row['sameTrusted'] and row['sameKey'] and e['key']==key and e['oldValue']==old and e['newValue']==new and e['isTrusted'] is trust and e['local'] is local and e['session'] is session,(name,row)
   if name=='synthetic-current':
    assert action['dispatch'] is True and action['oldRead']==action['newRead']==initial and action['capturedAfterAction']==action['start']+1 and action['nativeAfterAction']==action['nativeStart']+1
   else:
    assert action['dispatch'] is None and action['oldRead']==old and action['newRead']==new and action['capturedAfterAction']==action['start'] and action['nativeAfterAction']==action['nativeStart']
   for b in [action['before'],action['afterAction'],e['before'],row['after'],current['after']]:
    assert b['raw']==initial and b['reads']==b['writes']==b['draws']==b['boot']['leaseRequests']==0 and not b['gl'] and b['dom']['visibility']=='hidden' and b['dom']['panelChildren']==b['dom']['networkChildren']==0 and b['dom']['exportDisabled'] and 'during initialization' not in b['dom']['authority']
   receipts.append({'action':action,'observed':current});self.save(f'early-{stage}-inert-stages.json',receipts)
  readback=transport_eval(p,'''key=>{const q=window.__qa,peer=document.getElementById("qa-peer").contentWindow;return {readback:[peer.localStorage.getItem(key),peer.sessionStorage.getItem(key)],afterPeer:q.captureAccessorEvent(),rows:q.capturedStorageAfter}}''',KEY)
  self.save(f'early-{stage}-inert-all-before-assert.json',readback)
  assert readback['readback']==[initial,target] and len(readback['rows'])==3
  return receipts,readback
 def early(self):
  # Actual native peer Storage events while real source/font promise held.
  # No app inspection getter prior to passive receipt.
  for stage in ['source','font-load','font-ready']:
   for kind in ['roundtrip','clear','clear-then-restore','inert']:
    p=self.open('F0',bootStage=stage);self.early_gate(p,stage,kind)
    initial=self.raw(p);target=self.seeds['records']['integrated']['raw'];r=transport_eval(p,'''({kind,target,key})=>{const q=window.__qa,peer=document.getElementById('qa-peer').contentWindow,initial=q.raw();const info=()=>({raw:q.raw(),reads:q.reads,writes:q.writes.length,draws:q.draws,gl:q.gl!==null,boot:JSON.parse(JSON.stringify(q.boot)),dom:q.dom()});q.captureAccessorEvent=info;window.addEventListener('storage',e=>{const captured=q.storageEvents.at(-1);q.capturedStorageAfter.push({event:captured,after:info(),sameTrusted:e.isTrusted===captured.isTrusted,sameKey:e.key===captured.key})});const before=info(),eventStart=q.storageEvents.length,nativeFault=kind==='inert'?null:q.denyGlobalAccessor();let readback;if(kind==='roundtrip'){peer.localStorage.setItem(key,target);const b=peer.localStorage.getItem(key);peer.localStorage.setItem(key,initial);readback=[b,peer.localStorage.getItem(key)]}else if(kind==='inert'){readback=null}else{peer.localStorage.clear();readback=[peer.localStorage.getItem(key)];if(kind==='clear-then-restore'){peer.localStorage.setItem(key,initial);readback.push(peer.localStorage.getItem(key))}}return{kind,target,initial,distinct:peer.document!==document,nativeFault,before,eventStart,readback,afterPeer:info(),documentId:q.documentId}}''',{'kind':kind,'target':target,'key':KEY});self.save(f'early-{stage}-{kind}-peer.json',r)
    assert r['distinct'] and r['initial']==initial and r['before']['reads']==r['before']['writes']==r['before']['draws']==r['before']['boot']['leaseRequests']==0 and not r['before']['gl'] and r['before']['dom']['visibility']=='hidden' and r['before']['dom']['panelChildren']==r['before']['dom']['networkChildren']==0
    if kind=='inert':
     stages,observed=self.early_inert_stages(p,stage,initial,target);r.update(inertStages=stages,readback=observed['readback'],afterPeer=observed['afterPeer']);rows=observed['rows'];expect_count=3;self.save(f'early-{stage}-{kind}-peer.json',r)
    else:
     expect_count=1 if kind=='clear' else 2;p.wait_for_function('n=>window.__qa.capturedStorageAfter.length>=n',arg=expect_count);rows=transport_eval(p,'window.__qa.capturedStorageAfter')
    # Actual native rows retained before assertions, also on failed case.
    self.save(f'early-{stage}-{kind}-events.json',rows);assert len(rows)==expect_count;final=None if kind=='clear' else initial
    if kind=='inert':
     assert r['readback']==[initial,target] and len(r['inertStages'])==3 and all('during initialization' not in x['after']['dom']['authority'] for x in rows)
    else:
     want=[(KEY,initial,target),(KEY,target,initial)] if kind=='roundtrip' else [(None,None,None)]+([(KEY,None,initial)] if kind=='clear-then-restore' else [])
     assert [(x['event']['key'],x['event']['oldValue'],x['event']['newValue']) for x in rows]==want and all(x['sameTrusted'] and x['sameKey'] and x['event']['isTrusted'] and x['event']['local'] and not x['event']['session'] for x in rows)
     assert r['nativeFault']['configured'] and r['nativeFault']['probe']['name']=='SecurityError' and r['readback']==([target,initial] if kind=='roundtrip' else [None,initial] if kind=='clear-then-restore' else [None])
    for x in rows:
     b=x['event']['before'];z=x['after'];assert b['reads']==z['reads']==b['writes']==z['writes']==b['draws']==z['draws']==z['boot']['leaseRequests']==0 and not z['gl'] and b['raw']==z['raw']==final and z['dom']['visibility']=='hidden' and z['dom']['panelChildren']==z['dom']['networkChildren']==0 and z['dom']['exportDisabled']
     if kind!='inert':assert 'during initialization' in z['dom']['authority']
     if stage=='source':source_body_hold(b['boot'],self.base,False);source_body_hold(z['boot'],self.base,False)
    self.save(f'early-{stage}-{kind}-events.json',rows);transport_eval(p,'window.__qa.bootGate()');p.wait_for_function('window.__qa.boot.returned')
    if stage=='source':p.wait_for_function('window.__qa.boot.sourceBody.appDigests.length===1')
    transport_eval(p,'()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(r,150))))')
    if kind=='inert':
     a=self.ready(p);assert a['raw']==initial and a['writable'] and a['lease'] and not a['writes'];proof=transport_eval(p,'()=>({boot:window.__qa.boot,raw:window.__qa.raw(),reads:window.__qa.reads,writes:window.__qa.writes,draws:window.__qa.draws,gl:window.__qa.gl!==null,dom:window.__qa.dom()})');assert proof['boot']['leaseRequests']==1 and proof['gl'];
     if stage=='source':source_body_hold(proof['boot'],self.base,True)
     self.group('early-'+stage+'-'+kind,peer=r,rows=rows,passive=proof,audit=a,image=self.shot(p,'early-'+stage+'-'+kind));self.close(p);continue
    proof=transport_eval(p,'''async()=>{const q=window.__qa;return {documentId:q.documentId,boot:q.boot,raw:q.raw(),reads:q.reads,writes:q.writes,draws:q.draws,gl:q.gl!==null,dom:q.dom(),locks:await navigator.locks.query(),accessorFaults:q.accessorFaults}}''');self.save(f'early-{stage}-{kind}-passive.json',proof)
    if stage=='source':source_body_hold(proof['boot'],self.base,True)
    assert proof['raw']==final and proof['reads']==proof['draws']==proof['boot']['leaseRequests']==0 and not proof['writes'] and not proof['gl'] and not any(x['name']==KEY for x in proof['locks']['held']) and proof['dom']['visibility']=='hidden' and proof['dom']['panelChildren']==proof['dom']['networkChildren']==0 and 'during initialization' in proof['dom']['authority'] and not any('/equipment-prototypes/07-04/current/app.mjs' in x['stack'] for x in proof['accessorFaults'])
    p.locator('#viewport').scroll_into_view_if_needed();cover=transport_eval(p,'''()=>{const q=window.__qa,r=document.getElementById('viewport').getBoundingClientRect(),s=getComputedStyle(document.getElementById('scene-unavailable'));return{background:s.backgroundColor,opacity:s.opacity,visibility:s.visibility,center:document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.id,raw:q.raw(),reads:q.reads,writes:q.writes.length,draws:q.draws}}''');path=self.out/f'early-{stage}-{kind}-cover.png';p.locator('#viewport').screenshot(path=str(path));im=Image.open(path).convert('RGB');rgb=tuple(map(int,cover['background'][4:-1].split(', ')));coverage=sum(v==rgb for v in im.getdata())/(im.width*im.height);assert cover['raw']==final and cover['reads']==cover['writes']==cover['draws']==0 and cover['opacity']=='1' and cover['visibility']=='visible' and cover['center']=='scene-unavailable' and coverage>=.9;proof['cover']={**cover,'coverage':coverage,'image':{'file':path.name,'sha256':SHA(path.read_bytes()),'size':list(im.size)}};self.save(f'early-{stage}-{kind}-passive.json',proof);a=self.audit(p);self.neutral(a);assert a['raw']==final and not a['writes'];image=self.shot(p,'early-'+stage+'-'+kind);self.collect_blobs(p);self.early_finish(p);p.reload(wait_until='domcontentloaded');fresh=self.ready(p);assert fresh['raw']==final and fresh['writable'] and fresh['lease'] and not fresh['writes'] and fresh['dom']['visibility']=='visible';reentry={'documentId':transport_eval(p,'window.__qa.documentId'),'accessorOK':transport_eval(p,'window.localStorage instanceof Storage'),'audit':fresh};assert reentry['documentId']!=r['documentId'] and reentry['accessorOK'];self.group('early-'+stage+'-'+kind,peer=r,rows=rows,passive=proof,audit=a,reentry=reentry,image=image);self.close(p)
  # Native departure before session/renderer. Successor real lock; no claim
  # of old app return if unobserved.
  p=self.open('F0',bootStage='source');self.early_gate(p,'source','genuine-pagehide',False);before=self.raw(p)
  transport_eval(p,'''()=>{const q=window.__qa;window.dispatchEvent(new PageTransitionEvent("pagehide",{persisted:true}));window.addEventListener("pagehide",e=>{const out={documentId:q.documentId,trusted:e.isTrusted,target:e.target===window?"window":e.target===document?"document":"other",current:e.currentTarget===window,raw:q.raw(),reads:q.reads,writes:q.writes,draws:q.draws,gl:q.gl!==null,boot:q.boot,dom:q.dom(),synthetic:q.events.some(x=>x.type==="pagehide"&&!x.isTrusted)};sessionStorage.setItem("qa-early-pagehide",JSON.stringify(out));if(q.bootGate)q.bootGate()},{once:true})}''');self.collect_blobs(p);sink=self.base+'/qa-lifecycle-sink.html';p.route(sink,lambda route:route.fulfill(status=200,content_type='text/html; charset=utf-8',headers={'Cache-Control':'no-store','Content-Length':str(len(b'<!doctype html><title>Local QA navigation destination</title>'))},body='<!doctype html><title>Local QA navigation destination</title>'));p.goto(sink,wait_until='domcontentloaded')
  receipt=transport_eval(p,'JSON.parse(sessionStorage.getItem("qa-early-pagehide"))');successor=transport_eval(p,'''async key=>{const raw=localStorage.getItem(key),offer=await navigator.locks.request(key,{ifAvailable:true,mode:'exclusive'},lock=>({name:lock?.name??null,mode:lock?.mode??null}));return {raw,offer,after:await navigator.locks.query()}}''',KEY)
  source_body_hold(receipt['boot'],self.base,False)
  assert receipt['trusted'] and receipt['synthetic'] and receipt['target'] in ['window','document'] and receipt['current'] and receipt['raw']==successor['raw']==before and receipt['reads']==receipt['draws']==receipt['boot']['leaseRequests']==0 and not receipt['writes'] and not receipt['gl'] and receipt['dom']['visibility']=='hidden' and 'Page departed' in receipt['dom']['authority'] and successor['offer']=={'name':KEY,'mode':'exclusive'} and not any(x['name']==KEY for x in successor['after']['held']);self.group('early-genuine-pagehide',receipt=receipt,successor=successor,classification='actual native early departure and successor; old app continuation not observed, no cancellation claim');self.early_finish(p);p.context.close()
 def gl(self):
  for kind in ['healthy','peer-restore','read-denied-restore']:
   p=self.open('F0');a=self.ready(p);ident=a['metrics'];initial=a['raw'];p.wait_for_function('window.__qa.gl!==null');self.add_peer(p)
   if kind=='healthy':
    p.wait_for_function('window.__qa.draws>0');p.locator('#instrument').scroll_into_view_if_needed();s=self.out/'gl-before-synthetic.png';p.locator('#instrument').screenshot(path=str(s));transport_eval(p,'''()=>{const c=document.getElementById('instrument');c.dispatchEvent(new Event('webglcontextlost',{bubbles:true,cancelable:true}));c.dispatchEvent(new Event('webglcontextrestored',{bubbles:true}))}''');a=self.audit(p);t=self.out/'gl-after-synthetic.png';p.locator('#instrument').screenshot(path=str(t));assert SHA(s.read_bytes())==SHA(t.read_bytes()) and a['raw']==initial and not a['writes'] and a['writable'] and a['lease'] and not transport_eval(p,'window.__qa.gl.isContextLost()');self.exact_identity(a,ident);self.group('synthetic-gl-refused',audit=a,images=[{'file':s.name,'sha256':SHA(s.read_bytes()),'size':list(Image.open(s).size)},{'file':t.name,'sha256':SHA(t.read_bytes()),'size':list(Image.open(t).size)}])
   receipt=transport_eval(p,'''()=>{const q=window.__qa;const before={raw:q.raw(),writes:q.writes.length,draws:q.draws};q.lossExt=q.gl.getExtension('WEBGL_lose_context');if(!q.lossExt)throw Error('Actual WebGL lose extension unavailable');q.lossExt.loseContext();return before}''');p.wait_for_function("window.__qa.events.some(x=>x.type==='webglcontextlost'&&x.isTrusted&&x.nativeLost===true)");p.wait_for_function('window.__qa.gl.isContextLost()');lost=self.audit(p);self.save('gl-'+kind+'-lost.json',lost);assert receipt['raw']==lost['raw']==initial and not lost['writes'] and not lost['writable'] and lost['scene'] is None and lost['metrics'] is None and lost['dom']['visibility']=='hidden' and lost['dom']['panelChildren']==lost['dom']['networkChildren']==0 and lost['checkpoint']['receipt']['frameId']=='F0';peer=None
   if kind=='peer-restore':target=self.seeds['records']['integrated']['raw'];peer=transport_eval(p,'v=>{const q=window.__qa,r=q.peer(v);r.storageEvents=q.storageEvents.length;q.lossExt.restoreContext();return r}',target);assert peer['distinct'] and peer['after']==target
   elif kind=='read-denied-restore':target=initial;transport_eval(p,'()=>{const q=window.__qa;q.denyRead=true;q.lossExt.restoreContext()}')
   else:target=initial;transport_eval(p,'window.__qa.lossExt.restoreContext()')
   p.wait_for_function("window.__qa.events.some(x=>x.type==='webglcontextrestored'&&x.isTrusted&&x.nativeLost===false)");p.wait_for_function('!window.__qa.gl.isContextLost()')
   if kind=='healthy':p.wait_for_function('window.rasterTrackInspection.writable&&window.rasterTrackInspection.scene()!==null')
   else:p.wait_for_function('!window.rasterTrackInspection.writable')
   end=self.audit(p);self.save('gl-'+kind+'-restored.json',end);assert end['raw']==target and not end['writes']
   if kind=='healthy':self.exact_identity(end,ident);self.exact_track(end,'F0');assert end['dom']['visibility']=='visible' and end['lease'] and end['writable']
   else:self.neutral(end)
   image=self.shot(p,'gl-'+kind);reentry=None
   if kind!='healthy':
    oldDoc=transport_eval(p,'window.__qa.documentId');self.collect_blobs(p);p.reload(wait_until='domcontentloaded');q=self.ready(p);reentry={'oldDocument':oldDoc,'newDocument':transport_eval(p,'window.__qa.documentId'),'audit':q};assert reentry['newDocument']!=oldDoc and q['writable'] and q['lease'] and q['raw']==target and not q['writes'] and q['dom']['visibility']=='visible'
   self.group('native-gl-'+kind,initial=initial,identity=ident,receipt=receipt,lost=lost,end=end,peer=peer,reentry=reentry,image=image);self.close(p)
 def integrity(self):
  for path in ['/equipment/07-04/echo-cellcyte-gen2.glb','/equipment/07-04/solver.mjs']:
   p=self.open('F0',tamper=path);p.wait_for_function("document.getElementById('authority').textContent.includes('Source digest mismatch')");p.wait_for_load_state('networkidle');a=self.audit(p);self.neutral(a);assert a['raw']==self.seeds['records']['F0']['raw'] and not a['writes'] and transport_eval(p,'window.__qa.gl===null');self.group('same-length-digest-refusal-'+path.split('/')[-1],audit=a,image=self.shot(p,'integrity-'+path.split('/')[-1]))
   opener=urllib.request.build_opener(urllib.request.ProxyHandler({}));with_url=self.base+'/favicon.ico'
   with opener.open(with_url,timeout=10) as res:data=res.read();receipt={'url':res.url,'status':res.status,'bytes':len(data),'sha256':SHA(data),'cacheControl':res.headers.get('Cache-Control'),'kind':'explicit separate localhost server probe, not browser-auto/page fetch'}
   assert receipt['status']==200 and receipt['cacheControl']=='no-store' and len(data)==2630 and SHA(data)=='6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5';self.group('independent-icon-'+path.split('/')[-1],receipt=receipt);self.close(p)
 def metric_fixture(self,p):
  p.set_viewport_size({'width':2000,'height':1480});return p.add_style_tag(content='main{max-width:none!important;width:1800px!important}.workspace{grid-template-columns:1fr!important}#viewport{width:1600px!important;height:1200px!important;max-width:none!important;border:0!important;margin:0 auto!important;overflow:visible!important}#instrument{width:1600px!important;height:1200px!important;border:0!important;max-width:none!important;position:relative!important;left:0;top:0}')
 def native_legend_evidence(self,p,metric,path):
  specs={'desk':[('source desk legend',[.255,.037,.1908],.296,.025,False)],'track':[('track face legend',[.735,.046,.196],.401,.035,False)],'track-top':[('track top legend',[.735,.0825,-.138],.390,.034,True),('track axes legend',[.735,.0825,.090],.365,.027,True)]}[metric['view']]
  result=transport_eval(p,'''specs=>{const q=window.__qa,a=window.rasterTrackInspection,s=a.scene(),c=document.getElementById("instrument"),r=c.getBoundingClientRect(),mul=(m,v)=>[0,1,2,3].map(i=>[0,1,2,3].reduce((sum,j)=>sum+m[i+4*j]*v[j],0)),project=w=>{const p=mul(s.projection,mul(s.worldInverse,[...w,1])),ndc=p.slice(0,3).map(v=>v/p[3]),px=(ndc[0]+1)*r.width/2,py=(1-ndc[1])*r.height/2;return{world:w,ndc,pixel:[px,py],x:Math.fround(r.left+px),y:Math.fround(r.top+py)}};const before={raw:q.raw(),writes:q.writes.length};const out=[];
  for(const [name,center,w,h,flat] of specs){const world=(x,y)=>[center[0]+x,center[1]+(flat?0:y),center[2]-(flat?y:0)],corners=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([x,y])=>project(world(x,y))),samples=[];for(const x of [-w*.3,0,w*.3])for(const y of [-h*.3,0,h*.3]){const v=project(world(x,y));samples.push({...v,owned:document.elementFromPoint(v.x,v.y)===c,hit:a.hit(v.x,v.y)})}out.push({name,center,corners,samples,label:s.labels.find(v=>v.name===name)})}
  return{scene:s,rect:[r.left,r.top,r.right,r.bottom],before,after:{raw:q.raw(),writes:q.writes.length},labels:out}}''',specs)
  self.save('metric/'+path.stem+'-native-label-rays.json',result);assert result['scene']==metric['scene'] and result['rect']==metric['rect'] and result['before']==result['after'] and result['before']['raw']==metric['raw']
  im=Image.open(path).convert('RGB')
  for x in result['labels']:
   corners=[v['pixel'] for v in x['corners']];rect=[math.floor(min(v[0] for v in corners))-2,math.floor(min(v[1] for v in corners))-2,math.ceil(max(v[0] for v in corners))+2,math.ceil(max(v[1] for v in corners))+2]
   assert 0<=rect[0]<rect[2]<=1600 and 0<=rect[1]<rect[3]<=1200 and all(all(abs(y)<1 for y in v['ndc']) for v in x['corners'])
   crop=im.crop(tuple(rect));pout=self.out/'metric'/(path.stem+'-'+x['name'].replace(' ','-')+'-native-crop.png');crop.save(pout);mask=Image.new('1',crop.size);ImageDraw.Draw(mask).polygon([(v[0]-rect[0],v[1]-rect[1]) for v in corners],fill=1);luma=[.2126*r+.7152*g+.0722*b for (r,g,b),m in zip(crop.getdata(),mask.getdata()) if m];assert luma
   x['raster']={'rect':rect,'file':str(pout.relative_to(self.out)),'sha256':SHA(pout.read_bytes()),'size':list(crop.size),'pixels':len(luma),'minLuma':min(luma),'maxLuma':max(luma),'scope':'unscaled native screenshot crop, luminance descriptive; inspect text visually'}
  self.save('metric/'+path.stem+'-native-label-rays.json',result)
  for x in result['labels']:
   label=x['label'];assert label and label['visible'] and label['inkHeightCSS']>=12 and all(abs(v)<1 for v in label['ndc'])
   assert len(x['samples'])==9 and all(v['owned'] and v['hit'] and v['hit']['name']==x['name'] and v['hit']['origin']=='authored-passive-label' and v['hit']['action'] is None and not v['hit']['source'] and not v['hit']['authored'] for v in x['samples']),x
   assert x['raster']['minLuma']<x['raster']['maxLuma']
  return result
 def native_desk_projection(self,metric):
  import struct
  data=(self.dist/'equipment/07-04/echo-cellcyte-gen2.glb').read_bytes();assert (len(data),SHA(data))==(48644,'65dd3c84803275c56360bec188a7c4c472ef9860330ba7466d0551388adb9172')
  artifact=self.out/'metric'/'desk-exact-built-source.glb';artifact.write_bytes(data)
  magic,version,total,jlen,jtype=struct.unpack_from('<5I',data);assert (magic,version,total,jtype)==(0x46546c67,2,len(data),0x4e4f534a)
  j=json.loads(data[20:20+jlen]);off=20+jlen;blen,btype=struct.unpack_from('<2I',data,off);assert btype==0x004e4942 and off+8+blen==len(data);start=off+8
  names=['desk','drawing_display','select_complete','select_cropped','select_blank'];parts={}
  for n in j['nodes']:
   if n['name'] not in names:continue
   assert n.get('children',[])==[] and not any(k in n for k in ('rotation','scale','matrix')) and j['nodes'].index(n) in j['scenes'][j.get('scene',0)]['nodes']
   points=[]
   for p in j['meshes'][n['mesh']]['primitives']:
    a=j['accessors'][p['attributes']['POSITION']];v=j['bufferViews'][a['bufferView']];assert a['componentType']==5126 and a['type']=='VEC3' and v['buffer']==0 and not a.get('sparse') and not a.get('normalized')
    base=start+v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',12)
    for i in range(a['count']):
     points.append([x+y for x,y in zip(struct.unpack_from('<3f',data,base+i*stride),n['translation'])])
   parts[n['name']]=points
  assert list(parts)==names and sum(map(len,parts.values()))==408
  if metric['mode']=='refined':
   for name,w,h,p in [('authored inset exact original raster pixels',.18,.135,[.255,.261,-.0059]),('source desk legend',.296,.025,[.255,.037,.1908])]:
    f32=lambda x:struct.unpack('<f',struct.pack('<f',x))[0];parts[name]=[[p[0]+f32(x),p[1]+f32(y),p[2]] for x in [-w/2,w/2] for y in [-h/2,h/2]]
  s=metric['scene'];assert s['view']=='desk' and s['mode']==metric['mode'] and s['zoom']==1 and metric['metrics']['deskVisible']
  assert all(abs(x-y)<1e-12 for x,y in zip(s['position']+s['target']+[s['left'],s['right'],s['bottom'],s['top']],[.45,.55,.9,.255,.17,.04,-.31,.31,-.2325,.2325]))
  def mul(m,v):return [sum(m[i+4*k]*v[k] for k in range(4)) for i in range(4)]
  rows={name:[mul(s['projection'],mul(s['worldInverse'],p+[1])) for p in pts] for name,pts in parts.items()};rows={name:[[v[i]/v[3] for i in range(3)] for v in pts] for name,pts in rows.items()}
  points=[v for pts in rows.values() for v in pts];bound={'min':[min(p[i] for p in points) for i in range(3)],'max':[max(p[i] for p in points) for i in range(3)]}
  proof={'source':{'file':'metric/desk-exact-built-source.glb','bytes':len(data),'sha256':SHA(data)},'mode':metric['mode'],'count':len(points),'ndc':rows,'bounds':bound,'scope':'exact pinned built source vertices and declared authored planes projected through actual native camera matrices, not hardware or native vertex readback'}
  self.save('metric/'+metric['image']['file'].split('/')[-1].replace('.png','-desk-exact-projection.json'),proof)
  assert len(points)==(416 if metric['mode']=='refined' else 408) and all(math.isfinite(x) and abs(x)<1 for p in points for x in p),proof
  assert all(abs(a-b)<1e-7 for a,b in zip(bound['min']+bound['max'],[-.5952244904673761,-.9462991830786646,-.9329663328643949,.6000897414395124,.9074508164528372,-.9056352321414534])),proof
  return proof
 def metric(self,p,mode,view,theme):
  native_before=transport_eval(p,'()=>({draws:window.__qa.draws,flatDraws:window.__qa.flatDraws})')
  self.click(p,'button[data-mode="'+mode+'"]');self.click(p,'button[data-view="'+view+'"]');p.wait_for_function('([m,v])=>{let s=window.rasterTrackInspection.scene();return s?.mode===m&&s?.view===v&&s.drawingBuffer[0]===1600&&s.drawingBuffer[1]===1200}',arg=[mode,view])
  transport_eval(p,'''()=>{const c=document.getElementById('instrument');c.style.left='0px';c.style.top='0px';let r=c.getBoundingClientRect();c.style.left=(Math.round(r.left+scrollX)-(r.left+scrollX))+'px';c.style.top=(Math.round(r.top+scrollY)-(r.top+scrollY))+'px';r=c.getBoundingClientRect();scrollTo(0,Math.round(r.top+scrollY)-100)}''');p.wait_for_function('document.getElementById("instrument").getBoundingClientRect().top>=0');transport_eval(p,'()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
  metric=transport_eval(p,'''()=>{let c=document.getElementById('instrument'),r=c.getBoundingClientRect(),o=document.querySelector('.operator').getBoundingClientRect(),s=window.rasterTrackInspection.scene(),m=window.rasterTrackInspection.metrics();let css=getComputedStyle(c);return {rect:[r.left,r.top,r.right,r.bottom],docRect:[r.left+scrollX,r.top+scrollY,r.right+scrollX,r.bottom+scrollY],operator:[o.left,o.top,o.right,o.bottom],viewport:[innerWidth,innerHeight],backing:[c.width,c.height],client:[c.clientWidth,c.clientHeight],computed:[css.width,css.height,css.borderTopWidth],dpr:devicePixelRatio,hits:[.1,.5,.9].flatMap(x=>[.1,.5,.9].map(y=>document.elementFromPoint(r.left+x*r.width,r.top+y*r.height)===c)),scene:s,metrics:m,raw:window.__qa.raw(),theme:document.documentElement.dataset.theme}}''')
  l,t,r,b=metric['rect'];ol,ot,orr,ob=metric['operator'];dl,dt,dr,db=metric['docRect'];assert metric['backing']==metric['client']==[1600,1200] and metric['dpr']==1 and metric['computed']==['1600px','1200px','0px'];assert r-l==dr-dl==1600 and b-t==db-dt==1200 and all(x==int(x) for x in metric['docRect']);assert 0<=l<r<=metric['viewport'][0] and 0<=t<b<=metric['viewport'][1] and all(metric['hits']);assert r<=ol or orr<=l or b<=ot or ob<=t;assert metric['theme']==theme
  a=metric['scene'];assert a['drawingBuffer']==[1600,1200] and a['zoom']==1;assert abs((a['right']-a['left'])/(a['top']-a['bottom'])-4/3)<1e-12
  path=self.out/'metric'/f'{theme}-{view}-{mode}.png';path.parent.mkdir(exist_ok=True);p.locator('#instrument').screenshot(path=str(path));assert Image.open(path).size==(1600,1200);metric['image']={'file':str(path.relative_to(self.out)),'sha256':SHA(path.read_bytes()),'size':[1600,1200]};metric['cornersRGBA']=[Image.open(path).convert('RGBA').getpixel(x) for x in [(2,2),(1597,2),(2,1197),(1597,1197)]];metric['mode']=mode;metric['view']=view
  M=a['projection'];W=a['worldInverse'];m=metric['metrics'];names={'source':['sourceBox','deskBox'],'prior':['historyBox'],'refined':['historyBox','deskBox','authoredInsetAndLegendBox','teachingBox']}[mode];boxes=[m[k] for k in names]
  def mul(mat,v):return [sum(mat[i+j*4]*v[j] for j in range(4)) for i in range(4)]
  corners=[mul(M,mul(W,[x,y,z,1])) for box in boxes for x in [box['min'][0],box['max'][0]] for y in [box['min'][1],box['max'][1]] for z in [box['min'][2],box['max'][2]]];n=[[x[i]/x[3] for i in range(3)] for x in corners];metric['boxNdc']={'min':[min(x[i] for x in n) for i in range(3)],'max':[max(x[i] for x in n) for i in range(3)]};metric['wholeBoxClipped']=any(abs(x)>1 for x in metric['boxNdc']['min']+metric['boxNdc']['max'])
  native_after=transport_eval(p,'()=>({draws:window.__qa.draws,flatDraws:window.__qa.flatDraws,flatShaders:window.__qa.flatShaders})');metric['nativeShading']={'before':native_before,'after':native_after,'scope':'actual native GL draws; not renderer invocation count'}
  self.save('metric/'+path.stem+'.json',metric)
  if view=='desk':
   metric['deskExactProjection']=self.native_desk_projection(metric);self.save('metric/'+path.stem+'.json',metric)
  if mode=='refined' and view in ['desk','track','track-top']:
   metric['nativeLegendProof']=self.native_legend_evidence(p,metric,path);self.save('metric/'+path.stem+'.json',metric)
  assert native_after['draws']>native_before['draws'],'no actual native drawing'
  assert native_after['flatDraws']==native_before['flatDraws'] and not native_after['flatShaders'],'unexpected derivative flat normals in source supplied-normal geometry'
  if view in ['whole','front','rear','side','top']:assert not metric['wholeBoxClipped'],metric
  return metric
 def match(self,p,view,theme,modes):
  rows=[self.metric(p,m,view,theme) for m in modes];fields=['zoom','left','right','top','bottom','position','target','projection','worldInverse','drawingBuffer'];ref=rows[-1]['scene'];assert all(all(r['scene'][k]==ref[k] for k in fields) and r['raw']==rows[-1]['raw'] for r in rows);self.group('matched-'+theme+'-'+view,rows=rows,pairs=len(rows)-1)
  return rows
 def broad(self):
  p=self.open('F0',size=(2000,1480));self.ready(p);style=self.metric_fixture(p);light=self.match(p,'whole','light',['source','prior','refined'])
  for v in ['front','rear','side','top']:self.match(p,v,'light',['source','prior','refined'])
  style.evaluate('(s)=>s.remove()');self.click(p,'#theme');p.wait_for_function("document.documentElement.dataset.theme==='dark'");self.metric_fixture(p);dark=self.match(p,'whole','dark',['source','prior','refined']);assert all(a['image']['sha256']!=b['image']['sha256'] and a['cornersRGBA']!=b['cornersRGBA'] and a['raw']==b['raw'] for a,b in zip(light,dark));self.close(p)
 def macros(self):
  p=self.open('F0',size=(2000,1480));self.ready(p);self.metric_fixture(p)
  for v in ['exterior','front-exterior','rear-exterior']:self.match(p,v,'light',['source','prior','refined'])
  for v in ['desk','desk-top','display']:self.match(p,v,'light',['source','refined'])
  for v in ['track','track-top']:self.match(p,v,'light',['refined'])
  self.close(p)
 def narrow(self):
  for seed,frame,sourceFrame in [('F0','F0','complete'),('F2','F2','complete'),('F5','F5','complete'),('integrated','F4','blank')]:
   p=self.open(seed,size=(1440,900));a=self.ready(p);before=a['raw'];d=self.exact_track(a,frame);self.exact_source(a,sourceFrame,d['sourcePanel']['read'])
   for theme in ['light','dark']:
    if theme=='dark':self.click(p,'#theme');p.wait_for_function("document.documentElement.dataset.theme==='dark'")
    for w,h in [(390,844),(430,932),(1000,844),(1440,900)]:
     p.set_viewport_size({'width':w,'height':h});transport_eval(p,'()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
     q=transport_eval(p,'''()=>{const root=document.documentElement;let charts={};for(const id of ['panel-plot','network-plot']){const s=document.getElementById(id),r=s.getBoundingClientRect(),texts=[...s.querySelectorAll('text')].map(t=>{const r=t.getBoundingClientRect();return{text:t.textContent,rect:[r.left,r.top,r.right,r.bottom],height:r.height,width:r.width,font:getComputedStyle(t).fontSize,family:getComputedStyle(t).fontFamily}});charts[id]={rect:[r.left,r.top,r.right,r.bottom],presentation:s.dataset.presentation,viewBox:s.getAttribute('viewBox'),data:{...s.dataset},texts,rects:[...s.querySelectorAll('rect')].map(t=>({x:t.getAttribute('x'),y:t.getAttribute('y'),w:t.getAttribute('width'),h:t.getAttribute('height'),bounds:t.dataset.bounds??null})),intervals:[...s.querySelectorAll('[data-interval]')].map(t=>({id:t.dataset.interval,x1:t.getAttribute('x1'),x2:t.getAttribute('x2'),y1:t.getAttribute('y1'),y2:t.getAttribute('y2')})),dots:[...s.querySelectorAll('[data-center-um]')].map(t=>({frame:t.dataset.frame,axis:t.dataset.axis,center:t.dataset.centerUm,x:t.getAttribute('cx'),y:t.getAttribute('cy')})),gaps:[...s.querySelectorAll('[data-gap]')].map(t=>t.dataset.gap),selected:[...s.querySelectorAll('[data-selected]')].map(t=>t.dataset.selected)}}return{root:[root.scrollWidth,root.clientWidth],body:document.body.scrollWidth,scrollX,viewport:[innerWidth,innerHeight],theme:root.dataset.theme,charts,raw:window.__qa.raw(),state:window.rasterTrackInspection.diagnostic(),table:[...document.querySelectorAll('#branch-rows tr')].map(r=>[...r.querySelectorAll('td')].map(x=>x.textContent)),writes:window.__qa.writes.length}}''')
     for id,c in q['charts'].items():
      path=self.out/f'chart-{seed}-{theme}-{w}-{id}.png';p.locator('#'+id).screenshot(path=str(path));c['image']={'file':path.name,'sha256':SHA(path.read_bytes()),'size':Image.open(path).size}
     q['viewportImage']=self.shot(p,f'viewport-{seed}-{theme}-{w}');q['fixture']=seed;self.save(f'narrow-{seed}-{theme}-{w}.json',q)
     assert q['root'][0]==q['root'][1] and q['body']<=q['root'][1] and q['scrollX']==0 and q['raw']==before and q['writes']==0 and q['theme']==theme and q['viewport']==[w,h] and q['viewportImage']['size']==(w,h) and q['state']==d
     for id,c in q['charts'].items():
      assert c['texts'] and all('BTS Gothic' in t['family'] and t['height']>=9 for t in c['texts']);l,t,z,b=c['rect'];assert all(x['rect'][0]>=l-.01 and x['rect'][2]<=z+.01 and x['rect'][1]>=t-.01 and x['rect'][3]<=b+.01 for x in c['texts'])
      for i,x in enumerate(c['texts']):
       for y in c['texts'][i+1:]:
        a,b=x['rect'],y['rect'];assert min(a[2],b[2])-max(a[0],b[0])<=.5 or min(a[3],b[3])-max(a[1],b[1])<=.5,(id,x,y)
      if id=='panel-plot':
       r=d['sourcePanel']['result'];m=r['measurement'];want={'presentation':c['presentation'],'frame':sourceFrame,'status':m['status'],'pixels':str(m['visiblePixels']),'bounds':','.join(map(str,m['visibleBoundsPx'])) if m['visibleBoundsPx'] else 'null','read':str(d['sourcePanel']['read']).lower()};assert c['data']==want and len(c['rects'])==(2 if m['visibleBoundsPx'] else 1)
       assert [v['text'] for v in c['texts']]==['Original locked raster · '+sourceFrame,str(m['visiblePixels'])+' visible pixels · '+m['status'],'Original read · dimensions nominal' if d['sourcePanel']['read'] else 'Locked preview · no read receipt']
      else:
       assert [v['id'] for v in c['intervals']]==['F0-F1']*2+['F3-F4']*2 and c['gaps']==['F2','F5','F6'] and c['selected']==[frame]
       assert [(v['frame'],v['axis'],int(v['center'])) for v in c['dots']]==[(r['frameId'],ax,r['centerNominalUm'][i]) for r in d['series']['rows'] if r['centerNominalUm'] for i,ax in enumerate(['X','Y'])]
       W=360 if c['presentation']=='compact' else 720;X=lambda t:49+(W-69)*t/17000;Y=lambda z:233-161*z/24000
       for v in c['dots']:
        row=next(r for r in d['series']['rows'] if r['frameId']==v['frame']);assert abs(float(v['x'])-X(row['tMs']))<1e-10 and abs(float(v['y'])-Y(int(v['center'])))<1e-10
       assert [v['text'] for v in c['texts']]==['Archived inert rectangle*','X position','Y position','0','8','16','24','0','2','5','9','11','14','17','Archived time (s)* · nominal positions (mm)*']
     assert len(q['table'])==7 and [r[:3] for r in q['table']]==[[r['frameId'],str(r['tMs']//1000),r['status']] for r in d['series']['rows']]
     self.group(f'{seed}-charts-{theme}-{w}',metric=q)
   self.close(p)

def source_body_hold(boot,base,released):
 r=boot['sourceBody'];x=r['response']
 assert r['seam']=='native original Response.arrayBuffer result held before application digest' and r['fetchCalls']==r['bodyCalls']==r['qaDigestCalls']==1 and r['sameResponse'] is True and r['argsLength']==0 and r['bodyUsedAfter'] is True and r['nativeArrayBuffer'] is True and r['bytes']==MODULE_BYTES and r['sha256']==MODULE_SHA and r['originalResultHeld'] is True
 assert x['url']==base+MODULE_PATH and x['status']==200 and x['type']=='basic' and x['ok'] is True and x['instance'] is True and x['bodyUsedBefore'] is False and x['redirected'] is False and x['contentType']=='text/javascript; charset=utf-8' and x['contentLength']==str(MODULE_BYTES) and x['contentEncoding'] is None and x['cacheControl']=='no-store'
 assert x['fetchResolvedAt']<=r['bodyCalledAt']<=r['nativeResolvedAt']<=r['qaDigestAt']<=boot['events'][0]['at']
 if released:
  assert boot['released'] and boot['returned'] and r['returnedSameObject'] is True and len(r['appDigests'])==1 and r['appDigests'][0]['sameBuffer'] and r['appDigests'][0]['algorithm']=='SHA-256' and r['appDigests'][0]['released'] and r['appDigests'][0]['returned'] and boot['events'][0]['at']<=boot['events'][1]['at']<=boot['events'][2]['at']<=r['returnedAt']<=r['appDigests'][0]['at']
 else:assert not boot['released'] and not boot['returned'] and r['returnedSameObject'] is False and not r['appDigests'] and 'returnedAt' not in r

def verify_provenance(base,responses,documents,events,prov,integrity=False,downloads=()):
 # Every actual request has a unique observed page/navigation ID and exactly one
 # native response, requestfinished, body receipt. No broad URL or cache exemptions.
 req={};rows={}
 for e in events:
  x=req.setdefault(e['id'],[]);x.append(e)
 for r in responses:
  assert r.get('requestId') not in rows and r.get('requestId') is not None and 'failure' not in r and 'bodyError' not in r, r;rows[r['requestId']]=r
 assert set(req)==set(rows)
 for k,es in req.items():
  r=rows[k];assert [e['event'] for e in es]==['request','response','finished','metadata-read'],(k,es)
  assert all((e['page'],e['document'],e['url'],e['resourceType'])==(r['page'],r['document'],r['url'],r['resourceType']) for e in es);assert es[0]['method']=='GET' and es[1]['status']==r['status']==200 and all(es[i]['at']<=es[i+1]['at'] for i in range(3))
  assert r.get('bytes') is not None and r.get('sha256') and es[-1]['receipt']['bytes']==r['bytes'] and es[-1]['receipt']['sha256']==r['sha256']
  if r['url'].startswith(base+'/'):
   typed_http(base,r,prov,integrity)
  else:assert r['url'].startswith('blob:'+base+'/'),r
 # Exactly one approved source HTTP response and one intended JS Blob execution
 # per eligible station document, matched by actual page AND navigation.
 keys=set();objects={};result=[];withheld=[];usedDownloads=set()
 for d in documents:
  key=(d['page'],d['navigation']);assert key not in keys and d['origin']==base;keys.add(key)
  here=[v for v in responses if (v['page'],v['document'])==key];found=[r for r in here if r['url']==base+MODULE_PATH];assert len(found)==1
  http=found[0];expected=prov['routes'][MODULE_PATH];assert all(sum(r['url']==base+p for r in here)==1 for p in prov['mandatory'])
  modules=[o for o in d['objects'] if o['type']=='text/javascript']
  for o in d['objects']:
   assert o['url'].startswith('blob:'+base+'/') and o['origin']==base and o['url'] not in objects and o['size']==o['observedBytes'] and o['revokedAt'] is not None and o['revokedAt']>=o['createdAt'] and '/equipment-prototypes/07-04/current/app.mjs' in o['stack'];objects[o['url']]=(key,o)
   if o['type']=='text/javascript':assert o['size']==MODULE_BYTES and o['sha256']==MODULE_SHA
   else:
    mime={'application/json':'.json','application/octet-stream':'.utf16le','image/png':'.png'};assert o['type'] in mime
    eligible=[i for i,r in enumerate(downloads) if i not in usedDownloads and (r['page'],r['navigation'],r['bytes'],r['sha256'])==(*key,o['size'],o['sha256']) and r['name'].endswith(mime[o['type']])]
    assert len(eligible)>=1,('unmatched native download Blob',o);usedDownloads.add(eligible[0])
  if not modules:
   assert integrity or d['boot']['stage']=='source' and d['boot']['reached'] and d['boot']['leaseRequests']==0;withheld.append(key)
  else:
   assert not integrity and len(modules)==1 and (http['bytes'],http['sha256'])==(MODULE_BYTES,MODULE_SHA)
   o=modules[0];matches=[r for r in here if r['url']==o['url']];assert len(matches)==1 and matches[0]['resourceType']=='script' and (matches[0]['bytes'],matches[0]['sha256'])==(MODULE_BYTES,MODULE_SHA);assert responses.index(http)<responses.index(matches[0]);result.append({'page':key[0],'navigation':key[1],'documentId':d['documentId'],'source':http,'object':o,'module':matches[0]})
 for r in responses:
  if r['url'].startswith('blob:'):
   assert r['url'] in objects and objects[r['url']][0]==(r['page'],r['document']);o=objects[r['url']][1];assert (r['bytes'],r['sha256'])==(o['size'],o['sha256']) and ((o['type']=='text/javascript' and r['resourceType']=='script') or o['type']!='text/javascript') and r['redirectedFrom']==r['redirectedTo']==[] and r['conditional']==dict.fromkeys(CONDITIONAL) and r['contentType']==o['type'] and r['contentEncoding'] is None and r['contentLength'] in [None,str(o['size'])] and r['location'] is None
  else:
   if r['url']!=base+'/qa-lifecycle-sink.html':assert (r['page'],r['document']) in keys
 assert usedDownloads==set(range(len(downloads)))
 if integrity:
  assert len(documents)==2 and not result
  for path,sha in prov['tamper'].items():assert sum(r['url']==base+path and r['sha256']==sha for r in responses)==1
 return {'documents':len(documents),'matchedModuleBlobs':result,'withheldBeforeModule':withheld,'actualNativeRequests':len(rows),'scope':'strict actual native current document response/finished exact HTTP bytes and source Blob body; download Blob independently paired to actual saved file'}
TECH_PATH='/styles/technical-publication.css'
TECH_RAW=(5799,'c552dbbcd5712b1bcf949ae4e6cb06c2dc3813e8f9ceb1e7cfba8e427b331b79')
TECH_PREFIX=(1234,'9e3eb7b94e51fa5e241e5936f4048dc56ae938ac0ae31efbed3601076c4d1811')
TECH_SERVED=(7033,'11a34c4f76d4b1b9726edba7c938270fd41dc2d15823ad9cd62f6128ffee1cdb')
THEME_SHA='8790afb554a7eb6016605e5375d0730ab9727317db6def7bbb8bfc156a7ca27b'
PUBLISHER_SHA='98509eab56af7d71220d70b71e13c6cf2c751cd6fb7ed6f194359a316cf6b91b'
def exact_technical_publication(source,dist,out):
 # Independent reproduction of frozen official technical-publication.mjs
 # lines153–162 with precisely locked PostCSS8.5.6. Read the actual dist and
 # retain every raw/expected/served/ledger byte before any browser launches.
 import subprocess
 raw=(source/TECH_PATH[1:]).read_bytes();served=(dist/TECH_PATH[1:]).read_bytes();ledger=(dist/'technical-publication.json').read_bytes();theme=(source/'styles/theme.css').read_bytes();publisher=pathlib.Path('scripts/technical-publication.mjs').read_bytes()
 proof=out/'technical-publisher-proof';proof.mkdir(parents=True,exist_ok=True)
 for n,b in [('raw.css',raw),('served.css',served),('technical-publication.json',ledger),('theme.css',theme)]: (proof/n).write_bytes(b)
 assert SHA(publisher)==PUBLISHER_SHA and SHA(theme)==THEME_SHA
 script=r'''const {readFileSync}=require('node:fs'),postcss=require('postcss');if(require('postcss/package.json').version!=='8.5.6')throw Error('Wrong pinned PostCSS');const raw=readFileSync(process.argv[1]),text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(raw);if(!Buffer.from(text).equals(raw))throw Error('Nonexact UTF8 theme');const canonical=postcss.parse(text);const aliases=canonical.nodes.filter(n=>n.type==='rule'&&[':root','html[data-theme="dark"]'].includes(n.selector)).map(n=>{const rule=n.clone();rule.nodes=rule.nodes.filter(d=>d.type==='decl'&&d.prop.startsWith('--'));rule.walkDecls(d=>{d.prop='--bts-site-'+d.prop.slice(2);d.value=d.value.replaceAll('var(--','var(--bts-site-');});return rule.toString()}).join(String.fromCharCode(10));process.stdout.write(aliases+String.fromCharCode(10));'''
 prefix=subprocess.check_output(['node','-e',script,str((source/'styles/theme.css').resolve())]);(proof/'alias-prefix.css').write_bytes(prefix)
 expected=prefix+raw;(proof/'expected.css').write_bytes(expected)
 def receipt(name,b):return {'file':'technical-publisher-proof/'+name,'bytes':len(b),'sha256':SHA(b)}
 rows={k:receipt(n,b) for k,n,b in [('raw','raw.css',raw),('theme','theme.css',theme),('prefix','alias-prefix.css',prefix),('expected','expected.css',expected),('served','served.css',served),('ledger','technical-publication.json',ledger)]}
 rows.update({'path':TECH_PATH,'postcssVersion':'8.5.6','publisherSHA':SHA(publisher),'scope':'actual standard built served CSS and exact official alias prefix, not native browser request'})
 (proof/'receipt.json').write_text(json.dumps(rows,indent=2)+chr(10))
 # No tolerance or generic transform exception; only one exact CSS path.
 assert (len(raw),SHA(raw))==TECH_RAW and (len(prefix),SHA(prefix))==TECH_PREFIX and (len(expected),SHA(expected))==TECH_SERVED and (len(served),SHA(served))==TECH_SERVED and served==expected
 assert all(b.decode('utf-8','strict').encode('utf-8')==b for b in [raw,prefix,served,theme,ledger])
 j=json.loads(ledger);assert j.get(TECH_PATH)==TECH_SERVED[1]
 return rows

def http_selftest():
 # Actual loopback TCP response bytes/headers from the same Handler. This is
 # a raw source fixture test only, never native Chrome or standard-dist claim.
 import tempfile,functools
 with tempfile.TemporaryDirectory() as t:
  out=pathlib.Path(t);rows=[]
  for path,(mime,types) in MIMES.items():
   target=out/file_key(path);target.parent.mkdir(parents=True,exist_ok=True)
   body=b'<!doctype html><title>Local QA navigation destination</title>' if path=='/qa-lifecycle-sink.html' else (pathlib.Path('public')/file_key(path)).read_bytes()
   if mime.endswith('charset=utf-8'):assert body.decode('utf-8','strict').encode('utf-8')==body
   target.write_bytes(body)
  server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(out)));thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start();base=f'http://127.0.0.1:{server.server_port}'
  try:
   for path,(mime,types) in MIMES.items():
    b,r=direct_http(base+path);want=(out/file_key(path)).read_bytes()
    assert b==want and r['url']==r['requestedURL']==base+path and r['status']==200 and r['cacheControl']=='no-store' and r['contentType']==mime and r['contentEncoding'] is None and r['contentLength']==str(len(want)) and r['location'] is None and r['conditional']==dict.fromkeys(CONDITIONAL)
    rows.append({'path':path,'bytes':len(b),'sha256':SHA(b),'contentType':mime,'contentLength':r['contentLength'],'actualLocalHTTP':True})
   raw=exact_orbit_counterpart(base);assert raw['leadingBytes']==[239,187,191] and raw['sha256']==ORBIT_RAW[1]
   print(json.dumps({'actualLoopbackHTTP':rows,'orbitRaw':raw,'scope':'actual local raw pinned source HTTP server test, no browser or production dist claim'},indent=2))
  finally:server.shutdown();server.server_close();thread.join(timeout=2)
def main():
 parser=argparse.ArgumentParser();parser.add_argument('--case',choices=CASES,required=True);parser.add_argument('--dist',type=pathlib.Path,required=True);parser.add_argument('--seeds',type=pathlib.Path,required=True);parser.add_argument('--out',type=pathlib.Path,required=True);parser.add_argument('--chrome',required=True);parser.add_argument('--revision',required=True);args=parser.parse_args();args.dist=args.dist.resolve();args.out=args.out.resolve();args.out.mkdir(parents=True,exist_ok=True)
 source=pathlib.Path('public');route=ROUTE.strip('/')+'/index.html';rawHTML=(source/route).read_bytes();rawVendor=(source/'vendor/three/three.module.js').read_bytes();html=(args.dist/route).read_bytes();vendor=(args.dist/'vendor/three/three.module.js').read_bytes()
 # Recalculate exact expected publisher transform from pinned official module,
 # using strict UTF-8; no approximate/substring-only acceptance.
 script="""import {readFileSync} from 'node:fs';import {adaptStaticDocument,adaptStaticScript} from './scripts/viewer-publication.mjs';const x=process.argv.slice(1);for(const f of x){const b=readFileSync('public/'+f);const t=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b);if(!Buffer.from(t).equals(b))throw Error('invalid exact UTF8');let r=f.endsWith('.html')?adaptStaticDocument(t,f):adaptStaticScript(t,f);process.stdout.write(JSON.stringify({file:f,code:r.code,bundled:r.bundled})+'\\n')}"""
 import subprocess
 expectRows=[json.loads(v) for v in subprocess.check_output(['node','--input-type=module','-e',script,route,'vendor/three/three.module.js']).decode().splitlines()]
 assert expectRows[0]['code'].encode()==html and expectRows[1]['code'].encode()==vendor and expectRows[1]['bundled']>0
 coverage=json.loads((args.dist/'viewer-theme-coverage.json').read_text());assert any(x['file']==route for x in coverage['changed']) and any(x['file']=='vendor/three/three.module.js' and x['bundled']>0 for x in coverage['changed'])
 files=['favicon.ico','fonts/bodoni/BodoniMT-Compressed.ttf','fonts/urw-base35/C059-Roman.otf','fonts/urw-base35/URWGothic-Demi.otf','scripts/theme.js','scripts/viewer-theme.js','styles/viewer-theme.css','styles/technical-publication.css','styles/theme.css','vendor/three/three.module.js','vendor/three/three.core.js','vendor/three/OrbitControls.js','equipment/07-04/echo-cellcyte-gen2.glb','equipment/07-04/solver.mjs','equipment/07-04/example-metadata.json','equipment/07-04/interactions.json','simulations/crystal-palace/working-models/07-04.glb.gz']+['equipment-prototypes/07-04/current/'+n for n in ['app.mjs','rig.mjs','session.mjs','state.mjs','station.css']]
 technical=exact_technical_publication(source,args.dist,args.out)
 prov={'routes':{},'tamper':{},'published':{'htmlBytes':len(html),'htmlSHA':SHA(html),'htmlSourceSHA':SHA(rawHTML),'vendorBytes':len(vendor),'vendorSHA':SHA(vendor),'vendorSourceSHA':SHA(rawVendor),'coverageSHA':SHA((args.dist/'viewer-theme-coverage.json').read_bytes()),'technicalPublicationSHA':SHA((args.dist/'technical-publication.json').read_bytes()),'technicalCSS':technical,'scope':'actual exact standard publisher transform and strict UTF8; not raw public'}}
 for n in files:
  a=(source/n).read_bytes();b=(args.dist/n).read_bytes();assert n in ['vendor/three/three.module.js',TECH_PATH[1:]] or a==b,n
  if n==TECH_PATH[1:]:assert (len(a),SHA(a))==TECH_RAW and (len(b),SHA(b))==TECH_SERVED and technical['served']['sha256']==SHA(b)
  if pathlib.Path(n).suffix in ['.mjs','.js','.css','.json']:assert a.decode('utf-8').encode()==a and b.decode('utf-8').encode()==b
  suffix='?v=3' if n=='scripts/theme.js' else '?viewer-theme=1' if n.endswith('/current/app.mjs') else '';prov['routes']['/'+n+suffix]={'bytes':len(b),'sha256':SHA(b),'sourceSHA':SHA(a),'sourceEqual':a==b}
 prov['routes'][ROUTE]={'bytes':len(html),'sha256':SHA(html),'sourceSHA':SHA(rawHTML),'sourceEqual':False}
 sink=b'<!doctype html><title>Local QA navigation destination</title><p>Independent local QA destination</p>';earlySink=b'<!doctype html><title>Local QA navigation destination</title>'
 # Both separately pinned QA-owned static destinations; one exact variant
 # selected by case, neither is product or remote content.
 sink=earlySink if args.case=='early' else sink;prov['routes']['/qa-lifecycle-sink.html']={'bytes':len(sink),'sha256':SHA(sink),'sourceEqual':False}
 for n in ['equipment/07-04/echo-cellcyte-gen2.glb','equipment/07-04/solver.mjs']:
  a=(source/n).read_bytes();prov['tamper']['/'+n]=SHA(bytes([a[0]^1])+a[1:])
 prov['mandatory']=[ROUTE,'/scripts/theme.js?v=3','/scripts/viewer-theme.js','/styles/viewer-theme.css','/equipment-prototypes/07-04/current/app.mjs?viewer-theme=1','/equipment-prototypes/07-04/current/state.mjs','/equipment-prototypes/07-04/current/session.mjs','/equipment-prototypes/07-04/current/rig.mjs','/equipment-prototypes/07-04/current/station.css','/vendor/three/three.module.js','/vendor/three/three.core.js','/vendor/three/OrbitControls.js','/equipment/07-04/echo-cellcyte-gen2.glb',MODULE_PATH,'/equipment/07-04/example-metadata.json','/equipment/07-04/interactions.json','/simulations/crystal-palace/working-models/07-04.glb.gz']
 assert set(prov['routes'])==set(MIMES)
 for path,r in prov['routes'].items():
  r['contentType'],types=MIMES[path];r['resourceTypes']=list(types)
  if path!='/qa-lifecycle-sink.html' and r['contentType'].endswith('charset=utf-8'):
   raw=(args.dist/file_key(path)).read_bytes();assert raw.decode('utf-8','strict').encode('utf-8')==raw and SHA(raw)==r['sha256']
 (args.out/'provenance.json').write_text(json.dumps(prov,indent=2)+'\n')
 import functools
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(args.dist)));threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}';seeds=json.loads(args.seeds.read_text());assert seeds['canonicalSha256']=='a5a724cdcaad4a0adbb9bf02f37de71dd48a964d97baeb8daf8d98ec0c0a927f';start=time.monotonic();q=None;err=None
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=args.chrome,headless=False,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);version=browser.version;q=QA(browser,base,args.out,seeds,args.dist,prov)
  try:
   getattr(q,args.case)();assert not q.errors,q.errors
   unexpected=[x for x in q.console if x['type'] in ['error','warning'] and not (args.case=='integrity' and x['type']=='error' and 'digest mismatch' in x['text'].lower()) and not (args.case=='gl' and ('context lost' in x['text'].lower() or 'context restored' in x['text'].lower()) and 'delete' not in x['text'].lower())];assert not unexpected,unexpected
   q.save('verified-provenance.json',verify_provenance(base,q.responses,q.blobReceipts,q.netEvents,prov,args.case=='integrity',q.downloadReceipts))
  except BaseException as e:
   err=traceback.format_exc();print(err[:6000],file=sys.stderr)  # complete raw exception remains in case-result.json
   for i,c in enumerate(q.contexts):
    try:
     for j,p in enumerate(c.pages):
      try:q.collect_blobs(p)
      except Exception as x:q.save(f'failure-{i}-{j}-blob-collection-error.json',{'error':str(x)})
      try:q.save(f'failure-{i}-{j}-passive.json',transport_eval(p,'()=>({raw:window.__qa?.raw(),dom:window.__qa?.dom(),events:window.__qa?.events,storageEvents:window.__qa?.storageEvents,capturedStorageAfter:window.__qa?.capturedStorageAfter,boot:window.__qa?.boot,rawReads:window.__qa?.reads,draws:window.__qa?.draws,gl:window.__qa?.gl!=null,deferred:window.__qa?.deferred,writes:window.__qa?.writes,blobs:window.__qa?.blobs})'));q.shot(p,f'failure-{i}-{j}')
      except Exception:pass
    except Exception:pass
  finally:
   if q.earlyPages:q.save('early-request-lifecycle.json',q.netEvents);q.save('early-request-partial.json',[q.early_snapshot(p) for p in q.earlyPages])
   q.save('groups.json',q.results);q.save('responses.json',q.responses);q.save('blob-provenance.json',q.blobReceipts);q.save('console.json',q.console);q.save('page-errors.json',q.errors);q.save('downloads.json',q.downloads);q.save('download-receipts.json',q.downloadReceipts);q.save('case-result.json',{'case':args.case,'revision':args.revision,'pass':err is None,'error':err,'seconds':time.monotonic()-start,'browser':version,'rendererReceipts':q.rendererReceipts,'url':base+ROUTE,'rawSourceOnly':False,'nativePhysical':False,'actualHardware':False,'actualProcess':False,'physicalQuest':False,'groups':[r['group'] for r in q.results]});browser.close();server.shutdown()
 if err:raise SystemExit(1)
if __name__=='__main__':
 if sys.argv[1:]==['--http-selftest']:http_selftest()
 else:main()
