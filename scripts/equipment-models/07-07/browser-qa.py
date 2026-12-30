"""One real headful Chromium run of standard-built dist; Countess documentary sealed source and isolated original geometric badge cards only."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread,Lock
from urllib.parse import urlsplit
from urllib.request import Request,build_opener,ProxyHandler,HTTPRedirectHandler
import base64
import argparse,json,math,hashlib,traceback,struct,time
from PIL import Image,ImageStat,ImageDraw
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser();P.add_argument("--chrome",required=True);P.add_argument("--public",required=True);P.add_argument("--out",required=True);args=P.parse_args()
out=Path(args.out);out.mkdir(parents=True,exist_ok=True);dist=Path(args.public).resolve();key="bts.instrument.07-07.current.v1";entry="/equipment-prototypes/07-07/current/index.html";lock=Lock()
FLAGS=["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--force-device-scale-factor=1"]
def sha(b):return hashlib.sha256(b).hexdigest()
def hs(s):return sha(s.encode()) if s is not None else None
def save(n,o):(out/n).write_text(json.dumps(o,indent=2,ensure_ascii=True,allow_nan=False)+"\n")
def prov(o):
 with lock,(out/"responses.jsonl").open("a") as f:f.write(json.dumps(o,ensure_ascii=True,allow_nan=False)+"\n")
# Evidence-only server: exact known UTF-8 source routes; raw bytes are unchanged.
# Do not let DevTools guess a legacy single-byte charset, or change bytes,
# source files, product fetch behavior, or any unrelated route MIME type.
ORBIT="/vendor/three/OrbitControls.js"
ORBIT_RAW=(38797,"6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48")
ORBIT_STRIPPED=(38794,"a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991")
CONDITIONAL=("if-match","if-none-match","if-modified-since","if-unmodified-since","if-range","range")
UTF8_TEXT_ROUTES={
 "/equipment-prototypes/07-07/current/index.html":"text/html; charset=utf-8",
 "/qa-peer.html":"text/html; charset=utf-8",
 "/scripts/theme.js?v=3":"text/javascript; charset=utf-8",
 "/styles/viewer-theme.css":"text/css; charset=utf-8",
 "/scripts/viewer-theme.js":"text/javascript; charset=utf-8",
 "/equipment-prototypes/07-07/current/station.css":"text/css; charset=utf-8",
 "/equipment-prototypes/07-07/current/app.mjs?viewer-theme=1":"text/javascript; charset=utf-8",
 **{"/equipment-prototypes/07-07/current/"+n:"text/javascript; charset=utf-8" for n in ("state.mjs","session.mjs","rig.mjs","consent.mjs")},
 **{"/vendor/three/"+n:"text/javascript; charset=utf-8" for n in ("three.module.js","OrbitControls.js","three.core.js")},
 "/equipment/07-07/count-board.mjs":"text/javascript; charset=utf-8",
 "/equipment/07-07/example-count.json":"application/json; charset=utf-8",
 "/equipment/07-07/vr.json":"application/json; charset=utf-8",
}
BINARY_MIMES={
 "/equipment/07-07/countess-3-fl.glb":"model/gltf-binary",
 "/simulations/crystal-palace/working-models/07-07.glb.gz":"application/gzip",
 "/equipment/07-07/station.webp":"image/webp","/equipment/07-07/rear.webp":"image/webp",
 "/fonts/bodoni/BodoniMT-Compressed.ttf":"font/ttf",
 "/fonts/tex-gyre-schola/texgyreschola-regular.otf":"font/otf","/fonts/urw-base35/URWGothic-Demi.otf":"font/otf"
}
MIMES={**UTF8_TEXT_ROUTES,**BINARY_MIMES}
class Quiet(SimpleHTTPRequestHandler):
 def guess_type(self,path):
  if self.path in MIMES:return MIMES[self.path]
  return super().guess_type(path)
 def end_headers(self):
  self.send_header("Cache-Control","no-store, max-age=0");super().end_headers()
 def log_message(self,*a):pass
 def do_GET(self):
  if self.path=="/qa-peer.html":
   b=b"<!doctype html><title>QA independent origin peer</title>";self.send_response(200);self.send_header("Content-Type",UTF8_TEXT_ROUTES[self.path]);self.send_header("Content-Length",str(len(b)));self.end_headers();self.wfile.write(b);return
  return super().do_GET()
 def log_request(self,code="-",size="-"):prov(dict(kind="http",url="http://"+str(self.headers.get("Host"))+self.path,method=self.command,status=int(code) if str(code).isdigit() else str(code),qaCounterpart=self.headers.get("X-BTS-QA-Counterpart"),conditional={k:self.headers.get(k) for k in CONDITIONAL}))
srv=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(dist)));Thread(target=srv.serve_forever,daemon=True).start();base=f"http://127.0.0.1:{srv.server_port}";url=base+entry
blob_pages=[];page_labels={};events=[];screens=[];crops=[];errors=[];requests=[];console=[];dialogs=[];metrics_rows=[];pointers=[];motions=[];raw_rows=[];files=[];replacements=[];contexts=[];startup=[];peers=[];layouts=[];charts=[];exports=[];science=[];theme_proofs=[];screen_headings=[];authority_cases=[];visual_failures=[];network_events=[];request_ids={};network_responses={};departures=[]
def step(title,**v):
 events.append(dict(step=title,**v));save("events.json",events);print(title,flush=True)
def snapshot(p):return p.evaluate("countessInspection.snapshot()")
def state(p):return snapshot(p)["state"]
def raw(p):return p.evaluate("k=>qaPeek(k)",key)
def codes(p):return p.evaluate("k=>{const s=qaPeek(k);return s===null?null:Array.from({length:s.length},(_,i)=>s.charCodeAt(i))}",key)
def counts(p):return p.evaluate("()=>({reads:qaReads,writes:qaWrites,attempts:qaAttempts})")
def writes(p):return counts(p)["writes"]
def metric_data(p):return p.evaluate("countessInspection.metrics()")
def wait(p):p.wait_for_function("window.countessInspection!==undefined&&!countessInspection.busy()",timeout=30000)
def message(p,s):p.wait_for_function("s=>document.querySelector('#event').textContent.includes(s)",arg=s,timeout=30000)
def shot(p,n,sel=None):
 f=out/(n+".png");assert not f.exists(),n
 if sel:p.locator(sel).screenshot(path=f,scale="css")
 else:p.screenshot(path=f,full_page=True)
 with Image.open(f) as im:
  std=ImageStat.Stat(im.convert("RGB")).stddev;v=dict(name=n,width=im.width,height=im.height,stddev=std,sha256=sha(f.read_bytes()));screens.append(v);save("screens.json",screens);assert im.width>250 and im.height>100 and max(std)>5,(n,im.size,std)
 return v
# Passive listeners retain actual browser File hashes, source/renderer identities, and actual
# original shared theme callback. Test-only raw mutations/paused callback are labeled.
INIT=r"""(()=>{
const K='bts.instrument.07-07.current.v1',area=localStorage,sessionArea=sessionStorage,get=Storage.prototype.getItem,set=Storage.prototype.setItem,clear=Storage.prototype.clear,remove=Storage.prototype.removeItem;
window.qaNativeLocal=area;window.qaNativeSession=sessionArea;window.qaDenyAccessor=false;window.qaDenialReads=0;
const ld=Object.getOwnPropertyDescriptor(window,'localStorage');Object.defineProperty(window,'localStorage',{configurable:true,get(){if(qaDenyAccessor){qaDenialReads++;throw Error('test-only accessor denial')}return area}});
window.qaReads=0;window.qaWrites=0;window.qaAttempts=0;window.qaDeny=DENY;window.qaQuota=false;window.qaSuppress=false;window.qaStoreEvents=[];window.qaGL=[];window.qaBlobs=[];
window.qaPeek=k=>get.call(area,k);window.qaExternalSet=(k,v)=>set.call(area,k,v);window.qaExternalClear=()=>clear.call(area);window.qaExternalRemove=k=>remove.call(area,k);
Storage.prototype.getItem=function(k){if(this===area&&k===K){qaReads++;if(qaDeny)throw Error('test-only read denial')}return get.call(this,k)};
Storage.prototype.setItem=function(k,v){if(this===area&&k===K){qaAttempts++;if(qaQuota)throw new DOMException('test-only quota','QuotaExceededError');const q=set.call(this,k,v);qaWrites++;return q}return set.call(this,k,v)};
window.addEventListener('storage',e=>{const relevant=e.isTrusted&&e.storageArea===area&&(e.key===K||e.key===null);qaStoreEvents.push({key:e.key,trusted:e.isTrusted,relevant,area:e.storageArea===area?"local":e.storageArea===sessionArea?"session":"other",clear:e.newValue===null,suppressed:relevant&&qaSuppress,oldValue:e.oldValue===null?null:Array.from({length:e.oldValue.length},(_,i)=>e.oldValue.charCodeAt(i)),newValue:e.newValue===null?null:Array.from({length:e.newValue.length},(_,i)=>e.newValue.charCodeAt(i))});if(relevant&&qaSuppress)e.stopImmediatePropagation()},true);
for(const type of ['webglcontextlost','webglcontextrestored'])document.addEventListener(type,e=>{if(e.target.id==='instrument')qaGL.push({type,trusted:e.isTrusted,lost:e.target.getContext('webgl2').isContextLost()})},true);
const nativeCreate=URL.createObjectURL.bind(URL),nativeRevoke=URL.revokeObjectURL.bind(URL);window.qaRevokes=[];window.qaAllBlobs=[];URL.createObjectURL=blob=>{const u=nativeCreate(blob);qaAllBlobs.push({url:u,type:blob.type,bytes:blob.size});if(blob.type==='text/javascript'){const row={url:u,bytes:blob.size,type:blob.type,sha256:null};qaBlobs.push(row);blob.arrayBuffer().then(b=>crypto.subtle.digest('SHA-256',b)).then(v=>row.sha256=[...new Uint8Array(v)].map(n=>n.toString(16).padStart(2,'0')).join(''))}return u};URL.revokeObjectURL=u=>{qaRevokes.push(u);return nativeRevoke(u)};
let viewer;const observed=new WeakSet(),SOURCE='Original_Countess3FL_metric_source';
window.qaMotionTrack=false;window.qaMotionFrames=[];window.qaLowFps=false;window.qaFrame=null;window.qaRenderSeq=0;window.qaTrack=false;window.qaUnderlying=[];window.qaBoundary=[];window.qaCallback=[];window.qaCBID=0;window.qaActiveCB=null;window.qaOrderedCallbacks=0;window.qaRenderer=null;window.qaHoldShared=false;window.qaSharedResume=null;
const visible=o=>{if(!o)return false;for(;o;o=o.parent)if(!o.visible)return false;return true};
function passive(scene,camera){const root=scene.getObjectByName(SOURCE),board=scene.getObjectByName('Detached_original_badge_board'),outlines=scene.getObjectByName('Authored_badge_outlines_nonphysical'),c=document.querySelector('#instrument'),id=x=>document.querySelector(x),names=['Offline_badge_tile_square.001','Offline_badge_tile_square.003','Offline_badge_tile_square','Offline_badge_tile_square.002'];
 const model=o=>o?{uuid:o.uuid,world:o.matrixWorld.toArray(),quaternion:o.quaternion.toArray(),position:o.position.toArray(),visible:visible(o)}:null;
 return {sceneUUID:scene.uuid,cameraUUID:camera.uuid,sourceUUID:root?.uuid??null,sourceRest:model(root),cabinet:model(root?.getObjectByName('Original_sealed_cabinet')),board:model(board),tiles:Object.fromEntries(names.map((n,i)=>['ABCD'[i],model(board?.getObjectByName(n))])),sourceVisible:visible(root),boardVisible:visible(board),outlineRoot:model(outlines),outlinesVisible:visible(outlines),outlines:Object.fromEntries(['A','B','C','D'].map(n=>[n,model(outlines?.getObjectByName('Authored_badge_outline_'+n))])),referenceLabelVisible:visible(scene.getObjectByName('Authored_unknown_title')),canvasVisible:getComputedStyle(c).visibility==='visible'&&c.dataset.unrecoveredGraphics!=='held',canvasHeld:c.dataset.unrecoveredGraphics==='held',identity:id('#fixture').textContent,custody:id('#position').textContent,mark:id('#mark').textContent,chart:id('#geometry-status').textContent,patternHidden:id('#pattern').hidden,groupRows:id('#group-table').children.length,rawExportDisabled:id('#export').disabled,resultExportDisabled:id('#export-diagnostic').disabled,journalRows:id('#journal').children.length}
}
window.qaPassive=()=>qaFrame?passive(qaFrame.scene,qaFrame.camera):null;
// Only the existing accepted narrow boardTop render is observed. Do not call
// render, bind framebuffers, change pack state, preserve buffers, or consume GL errors.
window.qaNarrowProbe=null;
const nativePack=gl=>({drawDefault:gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null,readDefault:gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)===null,framebufferDefault:gl.getParameter(gl.FRAMEBUFFER_BINDING)===null,readBuffer:gl.getParameter(gl.READ_BUFFER),back:gl.BACK,pixelPackBufferNull:gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING)===null,alignment:gl.getParameter(gl.PACK_ALIGNMENT),rowLength:gl.getParameter(gl.PACK_ROW_LENGTH),skipRows:gl.getParameter(gl.PACK_SKIP_ROWS),skipPixels:gl.getParameter(gl.PACK_SKIP_PIXELS),viewport:Array.from(gl.getParameter(gl.VIEWPORT)),samples:gl.getParameter(gl.SAMPLES),rgbaBits:[gl.RED_BITS,gl.GREEN_BITS,gl.BLUE_BITS,gl.ALPHA_BITS].map(k=>gl.getParameter(k)),lost:gl.isContextLost(),attributes:gl.getContextAttributes(),dimensions:[gl.drawingBufferWidth,gl.drawingBufferHeight]});
const frameAudit=(r,scene,camera)=>({sequence:qaRenderSeq,nativeFrame:r.info.render.frame,raw:get.call(area,K),reads:qaReads,writes:qaWrites,attempts:qaAttempts,authority:document.querySelector("#authority").textContent,scene:passive(scene,camera),projection:camera.projectionMatrix.toArray(),world:camera.matrixWorld.toArray(),worldInverse:camera.matrixWorldInverse.toArray(),rect:[r.domElement.getBoundingClientRect().x,r.domElement.getBoundingClientRect().y,r.domElement.getBoundingClientRect().width,r.domElement.getBoundingClientRect().height],canvas:[r.domElement.width,r.domElement.height],sameAttached:qaRenderer===r,sameFrameScene:qaFrame?.scene===scene,sameFrameCamera:qaFrame?.camera===camera,dpr:devicePixelRatio,theme:document.documentElement.dataset.theme});
window.qaArmNarrowProbe=name=>{if(qaNarrowProbe!==null||!qaRenderer||!qaFrame)throw Error("narrow diagnostic already active or no accepted renderer");qaNarrowProbe={name,baseline:qaRenderSeq,nativeBaseline:qaRenderer.info.render.frame,frames:[],overflow:false};return {name,baseline:qaRenderSeq,nativeBaseline:qaRenderer.info.render.frame}};
function nativeFramebufferAfterAccepted(r,scene,camera,nativeBefore){
 const probe=qaNarrowProbe;if(!probe)return;if(probe.frames.length>=8){probe.overflow=true;return}
 const rec={nativeBefore,acceptedSequence:qaRenderSeq,readCalls:0,error:null};
 try{
  const gl=r.getContext();rec.webgl2=gl instanceof WebGL2RenderingContext;rec.before=frameAudit(r,scene,camera);rec.stateBefore=nativePack(gl);const b=rec.stateBefore,[w,h]=b.dimensions;
  if(!rec.webgl2||rec.before.nativeFrame!==nativeBefore+1||!b.drawDefault||!b.readDefault||!b.framebufferDefault||b.readBuffer!==b.back||!b.pixelPackBufferNull||b.alignment!==4||b.rowLength!==0||b.skipRows!==0||b.skipPixels!==0||b.lost||b.attributes?.preserveDrawingBuffer!==false||!b.attributes?.antialias||b.viewport.join(",")!==[0,0,Math.round(rec.before.rect[2]*rec.before.dpr),Math.round(rec.before.rect[3]*rec.before.dpr)].join(",")||w!==Math.floor(rec.before.rect[2]*rec.before.dpr)||h!==Math.floor(rec.before.rect[3]*rec.before.dpr)||w<=0||h<=0||w>390||h>844||rec.before.authority!=="Exclusive writer lease"||!rec.before.scene.canvasVisible||rec.before.scene.canvasHeld||!rec.before.scene.boardVisible||!rec.before.scene.outlinesVisible)throw Error("native default framebuffer diagnostic precondition");
  const rgba=new Uint8Array(w*h*4);rec.readCalls++;gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
  rec.stateAfter=nativePack(gl);rec.after=frameAudit(r,scene,camera);rec.sameContext=r.getContext()===gl;rec.format={format:gl.RGBA,type:gl.UNSIGNED_BYTE,origin:"lower-left",channels:4};rec.bytes=rgba.length;rec.rgba=rgba;
 }catch(e){rec.error=String(e)}
 probe.frames.push(rec)
}
window.qaStopNarrowProbe=()=>{const q=qaNarrowProbe;qaNarrowProbe=null;if(!q)throw Error("narrow diagnostic not armed");const last=q.frames.at(-1),encode=a=>{let s="";for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)};return {name:q.name,baseline:q.baseline,nativeBaseline:q.nativeBaseline,overflow:q.overflow,frames:q.frames.map(({rgba,...m})=>m),selectedSequence:last?.acceptedSequence??null,rgbaBase64:last?.rgba?encode(last.rgba):null,currentSequence:qaRenderSeq,currentNativeFrame:qaRenderer.info.render.frame}};
window.qaNarrowCurrent=()=>frameAudit(qaRenderer,qaFrame.scene,qaFrame.camera);
// Native LockManager query only: no request, release, peer acquisition, or
// product authority getter. Query itself is bracketed by passive frame reads.
window.qaNarrowLeaseAudit=async()=>{const before=qaNarrowCurrent(),locks=navigator.locks,native=LockManager.prototype.query;const snapshot=await native.call(locks),after=qaNarrowCurrent(),row=v=>({name:v.name,mode:v.mode,clientId:v.clientId});return {native:true,nativeQueryUnchanged:locks.query===native,origin:location.origin,url:location.href,before,after,held:snapshot.held.map(row),pending:snapshot.pending.map(row)}};


Object.defineProperty(window,'BTSViewer',{configurable:true,get:()=>viewer,set(value){if(!value?.attach){viewer=value;return}viewer=Object.freeze({...value,attach(renderer){const r=value.attach(renderer);if(r.domElement?.id==='instrument'&&!observed.has(r)){observed.add(r);qaRenderer=r;const attached=r.render.bind(r);r.render=(scene,camera)=>{const pre=qaTrack?{callbackId:qaActiveCB,raw:get.call(area,K),...passive(scene,camera)}:null;const nativeBefore=qaNarrowProbe? r.info.render.frame:null;const result=attached(scene,camera);qaFrame={scene,camera,sequence:++qaRenderSeq};if(qaNarrowProbe)nativeFramebufferAfterAccepted(r,scene,camera,nativeBefore);if(qaMotionTrack){const names=['Offline_badge_tile_square.001','Offline_badge_tile_square.003','Offline_badge_tile_square','Offline_badge_tile_square.002'],part=n=>{const o=scene.getObjectByName(n);return o?{uuid:o.uuid,quaternion:o.quaternion.toArray(),position:o.position.toArray(),world:o.matrixWorld.elements.slice(12,15),visible:visible(o)}:null};qaMotionFrames.push({seq:qaRenderSeq,time:performance.now(),tiles:Object.fromEntries(names.map((n,i)=>['ABCD'[i],part(n)])),outlines:Object.fromEntries(['A','B','C','D'].map(n=>[n,part('Authored_badge_outline_'+n)]))})}if(pre)qaUnderlying.push({...pre,sequence:qaRenderSeq});return result}}return r}})}});
window.qaInstallBoundary=()=>{const r=qaRenderer,f=qaFrame,station=r?.render;if(!r||!f||r.domElement!==document.querySelector('#instrument')||typeof station!=='function')throw Error('Actual attached renderer absent');const guard=Function.prototype.toString.call(station);if(!guard.includes('if(active)return false')||!guard.includes('permit()!==true')||!guard.includes('attached(...args)'))throw Error('Actual final station guard missing');
 const capture=(scene,camera)=>({sequence:qaRenderSeq,raw:get.call(area,K),reads:qaReads,writes:qaWrites,sameScene:scene===qaFrame?.scene,sameCamera:camera===qaFrame?.camera,...passive(scene,camera)});
 r.render=function(scene,camera){if(!qaTrack)return station.call(this,scene,camera);const w={callbackId:qaActiveCB,receiver:this===r,before:capture(scene,camera),returned:null,thrown:null};try{const x=station.call(this,scene,camera);w.returned=x??null;return x}catch(e){w.thrown=String(e);throw e}finally{w.after=capture(scene,camera);qaBoundary.push(w)}};
 return {guard,attached:r.domElement.hasAttribute('data-bts-3d'),sequence:f.sequence,...passive(f.scene,f.camera)}
};
const nativeFetch=fetch.bind(window),nativeResponseBody=Response.prototype.arrayBuffer,nativeDigest=crypto.subtle.digest;window.qaSourceWait=false;window.qaSourceResume=null;window.qaSourceFetches=0;window.qaSourceReceipts=[];window.qaSourceBody=null;
let heldResponse=null,heldBuffer=null;
if(HOLD_SOURCE)Object.defineProperty(crypto.subtle,'digest',{configurable:true,writable:true,value:function(...a){if(heldBuffer!==null&&a[1]===heldBuffer){const q=qaSourceBody;q.appDigestCalls++;q.appDigestAlgorithm=a[0];q.appDigestSameBuffer=true;q.appDigestAfterRelease=q.releaseRequested&&q.returnedSameBuffer&&q.returned}return Reflect.apply(nativeDigest,this,a)}});
window.fetch=async(...a)=>{const r=await nativeFetch(...a);if(String(a[0]).endsWith('/equipment/07-07/count-board.mjs')){qaSourceFetches++;const responseMeta=()=>({url:r.url,status:r.status,ok:r.ok,type:r.type,redirected:r.redirected,headers:[...r.headers.entries()],cache:r.headers.get("cache-control"),contentType:r.headers.get("content-type"),contentEncoding:r.headers.get("content-encoding"),contentLength:r.headers.get("content-length"),location:r.headers.get("location")});const q={...responseMeta(),ordinal:qaSourceFetches,poisoned:false};qaSourceReceipts.push(q);if((POISON_FIRST&&qaSourceFetches===1)||(POISON_SECOND&&qaSourceFetches===2)){const b=new Uint8Array(await r.arrayBuffer());q.originalLength=b.length;const dig=async v=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',v))].map(x=>x.toString(16).padStart(2,'0')).join('');q.originalSHA=await dig(b);b[0]^=1;q.returnedSHA=await dig(b);q.returnedLength=b.length;q.poisoned=true;return new Response(b,{status:200})}
 if(HOLD_SOURCE){if(qaSourceFetches!==1||heldResponse!==null||r.arrayBuffer!==nativeResponseBody||r.bodyUsed)throw Error('Held source must be one untouched native response');heldResponse=r;
  const h=qaSourceBody={...responseMeta(),nativeResponse:r instanceof Response,nativeMethod:r.arrayBuffer===nativeResponseBody,prototypeUnchanged:Response.prototype.arrayBuffer===nativeResponseBody,returnedSameResponse:false,invocations:0,receiverSame:false,argsLength:null,bodyUsedBefore:r.bodyUsed,bodyUsedAfter:null,nativeCompleted:false,nativeArrayBuffer:false,bytes:null,sha256:null,releaseRequested:false,returned:false,returnedSameBuffer:false,appDigestCalls:0,appDigestSameBuffer:false,appDigestAfterRelease:false,appDigestAlgorithm:null};
  q.heldBody=h;
  Object.defineProperty(r,'arrayBuffer',{configurable:true,writable:true,value:async function(...args){h.invocations++;h.receiverSame=this===heldResponse;h.argsLength=args.length;if(!h.receiverSame||h.invocations!==1||this.bodyUsed)throw Error('Held native body invocation invalid');
   const bytes=await Reflect.apply(nativeResponseBody,this,args);heldBuffer=bytes;h.nativeCompleted=true;h.nativeArrayBuffer=bytes instanceof ArrayBuffer;h.bodyUsedAfter=this.bodyUsed;h.bytes=bytes.byteLength;h.afterNativeHeaders=responseMeta();
   h.sha256=[...new Uint8Array(await Reflect.apply(nativeDigest,crypto.subtle,['SHA-256',bytes]))].map(x=>x.toString(16).padStart(2,'0')).join('');
   qaSourceWait=true;await new Promise(resolve=>qaSourceResume=()=>{h.releaseRequested=true;resolve()});h.returnedSameBuffer=bytes===heldBuffer;h.returned=true;return bytes;
  }});
  h.returnedSameResponse=r===heldResponse;
 }
 }return r};
const nativeFontGetter=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(document.fonts),"ready").get;window.qaFontWait=false;window.qaFontReleased=false;
if(HOLD_FONT){let done;const gate=new Promise(r=>done=r);Object.defineProperty(document.fonts,'ready',{configurable:true,get(){qaFontWait=true;return Promise.all([nativeFontGetter.call(document.fonts),gate]).then(x=>x[0])}});window.qaFontRelease=()=>{qaFontReleased=true;done()}}
const lockRequest=navigator.locks.request.bind(navigator.locks);window.qaNativeLockRequest=lockRequest;window.qaLockEntered=0;window.qaLockPassed=0;window.qaLockResume=null;
if(HOLD_LOCK)navigator.locks.request=(name,opts,fn)=>lockRequest(name,opts,async l=>{if(name===K){qaLockEntered++;await new Promise(r=>qaLockResume=r);qaLockPassed++}return fn(l)});
const nativeFile=File.prototype.arrayBuffer;window.qaFileWaiting=0;window.qaFileResume=null;
if(HOLD_FILE)File.prototype.arrayBuffer=function(){const bytes=nativeFile.call(this);qaFileWaiting++;return bytes.then(b=>new Promise(r=>qaFileResume=()=>r(b)))};
window.qaLife=[];window.addEventListener('pagehide',e=>{qaLife.push({type:'pagehide',trusted:e.isTrusted,correct:e.target===window||e.target===document,persisted:e.persisted})},true);
const nativeRAF=requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>{const source=Function.prototype.toString.call(fn);if(source.includes('function orderedTick'))qaOrderedCallbacks++;const shared=qaTrack&&source.includes('renderer.render(...last)')&&source.includes('canvas.isConnected')&&source.includes('getScissorTest'),w=shared?{id:++qaCBID,source,scheduledSequence:qaRenderSeq,ran:false,held:false}:null;if(w)qaCallback.push(w);
 const run=t=>{const prior=qaActiveCB;if(w){w.ran=true;w.sequenceBefore=qaRenderSeq;w.rawBefore=get.call(area,K);qaActiveCB=w.id}try{return fn(t)}finally{if(w){w.sequenceAfter=qaRenderSeq;w.rawAfter=get.call(area,K);qaActiveCB=prior}}};
 if(qaLowFps&&source.includes('function orderedTick'))return nativeRAF(t=>setTimeout(()=>nativeRAF(run),200));return nativeRAF(t=>{if(w&&qaHoldShared){w.held=true;w.heldTime=t;qaSharedResume=()=>{qaHoldShared=false;qaSharedResume=null;nativeRAF(run)};return}return run(t)})
};
window.qaResetTheme=()=>{qaTrack=true;qaUnderlying=[];qaBoundary=[];qaCallback=[];qaSharedResume=null};
})()"""
def ctx(browser,viewport=None,deny=False,stored=None,font=False,lock_hold=False,file_hold=False,source_hold=False,poison=False,poison_second=False):
 opts={} if stored is None else {"storage_state":{"cookies":[],"origins":[{"origin":base,"localStorage":[{"name":key,"value":stored}]}]}}
 c=browser.new_context(viewport=viewport or {"width":1440,"height":1080},device_scale_factor=1,color_scheme="dark",accept_downloads=True,**opts)
 script=INIT.replace("DENY","true" if deny else "false").replace("HOLD_FONT","true" if font else "false").replace("HOLD_LOCK","true" if lock_hold else "false").replace("HOLD_FILE","true" if file_hold else "false").replace("HOLD_SOURCE","true" if source_hold else "false").replace("POISON_FIRST","true" if poison else "false").replace("POISON_SECOND","true" if poison_second else "false");c.add_init_script(script)
 return c
def observe_network(p,label):
 # Passive native event callbacks retain actual Playwright objects and document identity.
 # Full native headers, redirects and body are read only after requestfinished.
 frames={};documents={};identity={};native_refs={}
 def received(kind,r,**extra):
  d=identity[r];q=dict(kind=kind,requestId=request_ids.get(r),page=label,url=r.url,resourceType=r.resource_type,sequence=len(network_events)+1,monotonicNs=time.monotonic_ns(),**d,**extra);network_events.append(q);prov(q)
 def on_request(r):
  assert r not in request_ids
  frame=r.frame
  if frame not in frames:frames[frame]=len(frames)+1
  navigation=r.is_navigation_request()
  if navigation:
   previous=documents.get(frame);documents[frame]=(1 if previous is None else previous[0]+1,r.url)
  assert frame in documents,("Native request without a current document identity",r.url)
  ordinal,target=documents[frame]
  d=dict(frameId=frames[frame],mainFrame=frame==p.main_frame,documentOrdinal=ordinal,documentURL=target,navigationRequest=navigation,frameURLAtRequest=frame.url,frameName=frame.name)
  identity[r]=d;native_refs[r]=frame;rid=len(requests)+1;request_ids[r]=rid
  headers=r.headers;conditional=dict(ifNoneMatch=headers.get("if-none-match"),ifModifiedSince=headers.get("if-modified-since"),requestCacheControl=headers.get("cache-control"),requestPragma=headers.get("pragma"))
  requests.append(dict(page=label,url=r.url,resourceType=r.resource_type,requestId=rid,method=r.method,**d,**conditional))
  received("browser-request",r,method=r.method,**conditional)
 def on_response(r):
  req=r.request;rid=request_ids.get(req);assert rid is not None and rid not in network_responses
  network_responses[rid]=r
  received("browser-response",req,responseUrl=r.url,status=r.status,method=req.method,cacheControl=r.headers.get("cache-control"),fromServiceWorker=r.from_service_worker,contentType=r.headers.get("content-type"),contentEncoding=r.headers.get("content-encoding"),contentLength=r.headers.get("content-length"),location=r.headers.get("location"))
 p.on("request",on_request);p.on("response",on_response)
 p.on("requestfinished",lambda r:received("browser-requestfinished",r))
 p.on("requestfailed",lambda r:received("browser-requestfailed",r,failure=r.failure))

# Exact named request contract for this immutable Countess source
# entry. Local script query strings are retained, not discarded for matching.
DEPARTURE_ROUTES={
 entry:"document", "/scripts/theme.js?v=3":"script", "/styles/viewer-theme.css":"stylesheet", "/scripts/viewer-theme.js":"script",
 "/equipment-prototypes/07-07/current/station.css":"stylesheet",
 "/equipment/07-07/station.webp":"image","/equipment/07-07/rear.webp":"image",
 "/equipment-prototypes/07-07/current/app.mjs?viewer-theme=1":"script",
 **{"/equipment-prototypes/07-07/current/"+n:"script" for n in ("state.mjs","session.mjs","rig.mjs","consent.mjs")},
 **{"/fonts/"+n:"font" for n in ("urw-base35/URWGothic-Demi.otf","bodoni/BodoniMT-Compressed.ttf","tex-gyre-schola/texgyreschola-regular.otf")},
 **{"/vendor/three/"+n:"script" for n in ("three.module.js","OrbitControls.js","three.core.js")},
 **{"/equipment/07-07/"+n:"fetch" for n in ("countess-3-fl.glb","count-board.mjs","example-count.json","vr.json")},
 "/simulations/crystal-palace/working-models/07-07.glb.gz":"fetch",
}
assert len(DEPARTURE_ROUTES)==23
SOLVER_PATH="/equipment/07-07/count-board.mjs"
SOLVER_SHA="c5591be58e36e1a237c82d7e2e5245c2bf5ad517a857972a45633c7c97609a97"
SOLVER_BYTES=1903
network_receipts=[]
contrast_rows=[];framebuffer_diagnostics=[]
PEER_BODY=b"<!doctype html><title>QA independent origin peer</title>"
def native_request_path(u):
 if u.startswith(base+"/"):return u[len(base):]
 if u.startswith("blob:"+base+"/"):return u
 return None
def lifecycle_rows(label=None):
 return [x for x in network_events if label is None or x["page"]==label]
def request_group(rid):
 return [x for x in network_events if x["requestId"]==rid]
def exact_lifecycle(rid):
 q=request_group(rid)
 same=("requestId","page","url","resourceType","frameId","mainFrame","documentOrdinal","documentURL","navigationRequest","frameURLAtRequest","frameName")
 return [x["kind"] for x in q]==["browser-request","browser-response","browser-requestfinished"] and all(all(x[k]==q[0][k] for k in same) for x in q) and q[1]["responseUrl"]==q[0]["url"] and q[1]["status"]==200 and q[0]["method"]==q[1]["method"]=="GET" and not q[1]["fromServiceWorker"] and q[0]["ifNoneMatch"] is None and q[0]["ifModifiedSince"] is None and q[1]["location"] is None and q[0]["navigationRequest"]==(q[0]["resourceType"]=="document") and (not q[0]["url"].startswith(base+"/") or q[1]["cacheControl"]=="no-store, max-age=0")
def exact_document(row,label,peer_only):
 # A real main-frame navigation to peer after source is document 2; a native
 # same-origin session iframe remains its own actual frame/document 1.
 path=native_request_path(row["url"])
 if not peer_only:return row["mainFrame"] and row["documentOrdinal"]==1 and row["documentURL"]==url and row["navigationRequest"]==(path==entry)
 if path!="/qa-peer.html" or row["resourceType"]!="document" or not row["navigationRequest"] or row["documentURL"]!=base+path:return False
 if label=="area-identities":return not row["mainFrame"] and row["documentOrdinal"]==1
 if label.startswith("pagehide-"):return row["mainFrame"] and row["documentOrdinal"]==2
 return row["mainFrame"] and row["documentOrdinal"]==1
class NoRedirect(HTTPRedirectHandler):
 def redirect_request(self,*a,**kw):raise AssertionError("Unexpected direct raw HTTP redirect")
def direct_orbit_raw():
 # Not a browser auto request or product fetch: exact original raw transport
 # counterpart, only when native DevTools body was the pinned BOM-stripped form.
 u=base+ORBIT;opener=build_opener(ProxyHandler({}),NoRedirect());req=Request(u,headers={"Accept-Encoding":"identity","X-BTS-QA-Counterpart":"orbit-native-representation"},method="GET")
 with opener.open(req,timeout=10) as r:
  b=r.read();h={k.lower():v for k,v in r.headers.items()};metadata=dict(url=r.url,requestedURL=u,status=r.status,headers=h,contentType=h.get("content-type"),contentLength=h.get("content-length"),contentEncoding=h.get("content-encoding"),cacheControl=h.get("cache-control"),location=h.get("location"),conditional={k:{a.lower():v for a,v in req.header_items()}.get(k) for k in CONDITIONAL},bytes=len(b),sha256=sha(b),leadingBytes=list(b[:3]),scope="Independent direct same-loopback raw counterpart, not a native browser request or substituted product/module body")
 assert (len(b),sha(b))==ORBIT_RAW and b[:3]==b"\xef\xbb\xbf" and (len(b[3:]),sha(b[3:]))==ORBIT_STRIPPED
 assert metadata["url"]==metadata["requestedURL"]==u and metadata["status"]==200 and metadata["contentType"]==MIMES[ORBIT] and metadata["contentLength"]==str(ORBIT_RAW[0]) and metadata["contentEncoding"] is None and metadata["location"] is None and metadata["cacheControl"]=="no-store, max-age=0" and metadata["conditional"]==dict.fromkeys(CONDITIONAL),metadata
 return b,metadata
def typed_native(row,original,native):
 path=row["path"];is_blob=path.startswith("blob:")
 if row["method"]!="GET" or row["postData"] is not None or row["status"]!=200 or row["fromServiceWorker"] or row["conditional"]!=dict.fromkeys(CONDITIONAL) or row["redirectedFrom"] or row["redirectedTo"] or row["location"] is not None or row["contentEncoding"] is not None or row["responseURL"]!=row["url"]:return False
 if row["requestHeaders"] is None or row["responseHeaders"] is None:return False
 if any(row["requestHeaders"].get(k)!=row["conditional"][k] for k in CONDITIONAL):return False
 for k,header in (("contentType","content-type"),("contentEncoding","content-encoding"),("contentLength","content-length"),("cacheControl","cache-control"),("location","location")):
  if row[k]!=row["responseHeaders"].get(header):return False
 if is_blob:
  return row["resourceType"]=="script" and row["url"].startswith("blob:"+base+"/") and row["contentType"]=="text/javascript" and row["contentLength"] in (None,str(SOLVER_BYTES)) and (len(original),sha(original))==(SOLVER_BYTES,SOLVER_SHA) and native==original and row["representation"]=="exact" and "orbitRawCounterpart" not in row
 if path not in MIMES or row["resourceType"]!=(DEPARTURE_ROUTES.get(path) if path!="/qa-peer.html" else "document") or row["contentType"]!=MIMES[path] or row["contentLength"]!=str(len(original)) or row["cacheControl"]!="no-store, max-age=0":return False
 if path in UTF8_TEXT_ROUTES and original.decode("utf-8","strict").encode("utf-8")!=original:return False
 if native==original:return row["representation"]=="exact" and "orbitRawCounterpart" not in row
 if path!=ORBIT or (len(original),sha(original))!=ORBIT_RAW or original[:3]!=b"\xef\xbb\xbf" or (len(native),sha(native))!=ORBIT_STRIPPED or native!=original[3:] or row["representation"]!="pinned-native-BOM-stripped":return False
 q=row.get("orbitRawCounterpart",{})
 return q.get("url")==q.get("requestedURL")==base+ORBIT and q.get("status")==200 and q.get("contentType")==MIMES[ORBIT] and q.get("contentLength")==str(ORBIT_RAW[0]) and q.get("contentEncoding") is None and q.get("location") is None and q.get("cacheControl")=="no-store, max-age=0" and q.get("conditional")==dict.fromkeys(CONDITIONAL) and (q.get("bytes"),q.get("sha256"))==ORBIT_RAW and q.get("leadingBytes")==[239,187,191] and q.get("scope","").startswith("Independent direct same-loopback raw counterpart")
def collect_network(p,label,expected,receipt_name,gate,want_blob=False,peer_only=False):
 # Named native request/response/finish and true native Response.body exact bytes.
 # No global networkidle or body wait in an event callback.
 deadline=time.monotonic()+30
 def current():return [x for x in requests if x["page"]==label and (not peer_only or native_request_path(x["url"])=="/qa-peer.html")]
 def result(rows):
  paths=[(native_request_path(x["url"]),x["resourceType"]) for x in rows];ordinary=[x for x in paths if x[0] is not None and not x[0].startswith("blob:")];modules=[x for x in paths if x[0] is not None and x[0].startswith("blob:")]
  return len(paths)==len(expected)+int(want_blob) and sorted(ordinary)==sorted(expected.items()) and len(modules)==int(want_blob) and all(x[1]=="script" for x in modules) and all(exact_lifecycle(x["requestId"]) and exact_document(x,label,peer_only) for x in rows)
 rows=current()
 while not result(rows) and time.monotonic()<deadline:p.wait_for_timeout(40);rows=current()
 q=dict(receiptName=receipt_name,gate=gate,label=label,expected=expected,wantBlob=want_blob,peerOnly=peer_only,requestIds=[x["requestId"] for x in rows],events=[x for x in lifecycle_rows(label) if x["requestId"] in {r["requestId"] for r in rows}],allPageEvents=lifecycle_rows(label),pendingIds=[x["requestId"] for x in rows if not any(r["kind"] in ("browser-requestfinished","browser-requestfailed") for r in request_group(x["requestId"]))],bodies=[],complete=False)
 save(receipt_name,q);assert result(rows),q
 folder=out/"actual-response-bodies";folder.mkdir(exist_ok=True)
 for x in rows:
  rid=x["requestId"];path=native_request_path(x["url"]);resp=network_responses[rid];is_blob=path.startswith("blob:")
  original=PEER_BODY if path=="/qa-peer.html" else (dist/(SOLVER_PATH if is_blob else urlsplit(path).path).lstrip("/")).read_bytes()
  # Genuine native Playwright response body after actual requestfinished, including
  # module Blob. Failure is retained and fails; no source substitution/exemption.
  try:b=resp.body()
  except Exception as err:
   q["bodies"].append(dict(requestId=rid,path=path,error=str(err)));save(receipt_name,q);raise
  digest=sha(b);f=folder/(digest+".bin")
  if not f.exists():f.write_bytes(b)
  else:assert f.read_bytes()==b
  req=resp.request;request_headers=req.all_headers();response_headers=resp.all_headers()
  def redirects(request,which):
   z=[];v=getattr(request,which)
   while v is not None:z.append(v.url);v=getattr(v,which)
   return z
  r=dict(requestId=rid,url=x["url"],path=path,resourceType=x["resourceType"],frameId=x["frameId"],mainFrame=x["mainFrame"],documentOrdinal=x["documentOrdinal"],documentURL=x["documentURL"],navigationRequest=x["navigationRequest"],frameURLAtRequest=x["frameURLAtRequest"],frameName=x["frameName"],bodyPath=str(f.relative_to(out)),bytes=len(b),sha256=digest,expectedSHA=sha(original),expectedBytes=len(original),exact=b==original,representation="exact" if b==original else "unaccepted",method=req.method,postData=req.post_data,status=resp.status,responseURL=resp.url,fromServiceWorker=resp.from_service_worker,requestHeaders=request_headers,responseHeaders=response_headers,conditional={k:request_headers.get(k) for k in CONDITIONAL},redirectedFrom=redirects(req,"redirected_from"),redirectedTo=redirects(req,"redirected_to"),contentType=response_headers.get("content-type"),contentEncoding=response_headers.get("content-encoding"),contentLength=response_headers.get("content-length"),cacheControl=response_headers.get("cache-control"),location=response_headers.get("location"))
  if b!=original and path==ORBIT and (len(original),sha(original))==ORBIT_RAW and original[:3]==b"\xef\xbb\xbf" and (len(b),sha(b))==ORBIT_STRIPPED and b==original[3:]:
   rb,receipt=direct_orbit_raw();assert rb==original;bf=folder/(sha(rb)+".bin")
   if not bf.exists():bf.write_bytes(rb)
   else:assert bf.read_bytes()==rb
   r.update(representation="pinned-native-BOM-stripped",orbitRawCounterpart={**receipt,"bodyPath":str(bf.relative_to(out))})
  q["bodies"].append(r);save(receipt_name,q)
  e=request_group(rid)[1];assert all(r[k]==e[k] for k in ("contentType","contentEncoding","contentLength","cacheControl","location","status","fromServiceWorker")),r
  assert typed_native(r,original,b),("exact typed native representation refused",r)
 q["complete"]=True;save(receipt_name,q);network_receipts.append(dict(name=receipt_name,label=label,gate=gate,requests=len(rows),complete=True));save("network-receipts.json",network_receipts);return q
def ensure_station_network(p,label,expected=None,want_blob=True,gate="ready",receipt_name=None):
 # One exact native body observation for this actual current document, before
 # any later peer mutation, not a replacement fetch or repeated body proof.
 wanted=DEPARTURE_ROUTES if expected is None else expected
 prior=[x for x in network_receipts if x["label"]==label and not json.loads((out/x["name"]).read_text())["peerOnly"]]
 if prior:
  assert len(prior)==1
  z=json.loads((out/prior[0]["name"]).read_text());assert z["expected"]==wanted and z["wantBlob"]==want_blob and z["complete"],z;return z
 return collect_network(p,label,wanted,receipt_name or label+"-network.json",gate,want_blob=want_blob)
def page_new(c,label,ready=True,route=None,native_blob=None):
 p=c.new_page();page_labels[p]=label
 def page_error(e):
  # Passive Playwright error receipt: no browser evaluation, no product getter,
  # no event suppression. Retain absent stack/name as null rather than inventing.
  q=dict(page=label,text=str(e),name=getattr(e,"name",None),message=getattr(e,"message",None),stack=getattr(e,"stack",None),url=p.url,receivedUnixNs=time.time_ns(),receivedMonotonicNs=time.monotonic_ns(),lastRecordedStep=events[-1]["step"] if events else None,sourceReceipt="pageerror-source.json")
  errors.append(q);save("errors.json",errors);prov(dict(kind="pageerror",**q))
 p.on("pageerror",page_error);observe_network(p,label)
 def log(m):
  q=dict(kind="console",page=label,type=m.type,text=m.text,location=m.location);console.append(q);prov(q)
 p.on("console",log)
 def native(d):dialogs.append(d.message);d.dismiss()
 p.on("dialog",native)
 if route:route(p)
 p.goto(url,wait_until="domcontentloaded",timeout=60000)
 if ready:
  try:
   wait(p);p.evaluate("document.fonts.ready");p.wait_for_function("qaBlobs.length===1&&qaBlobs[0].sha256!==null&&qaRevokes.includes(qaBlobs[0].url)");g=metric_data(p);assert g["webgl"].startswith("WebGL 2") and g["renderer"] and p.evaluate("!!qaRenderer&&document.querySelector('#instrument').hasAttribute('data-bts-3d')")
   startup.append(dict(label=label,authority=p.locator("#authority").inner_text(),webgl=g["webgl"],renderer=g["renderer"],blobs=p.evaluate("qaBlobs"),revocations=p.evaluate("qaRevokes"),attached=True));ensure_station_network(p,label)
  except Exception:
   startup.append(dict(label=label,failed=True,authority=p.locator("#authority").inner_text(timeout=2000)));p.screenshot(path=out/("startup-failed-"+label+".png"),full_page=True);(out/("startup-failed-"+label+".html")).write_text(p.content());raise
 return p
def pose(p,n):p.locator('[data-pose="'+n+'"]').click();wait(p)
def click(p,s):p.locator(s).click();wait(p)
def theme(p,v):
 if p.locator("html").get_attribute("data-theme")!=v:click(p,"#theme")
 assert p.locator("html").get_attribute("data-theme")==v
def download(p,sel,n):
 with p.expect_download(timeout=15000) as d:p.locator(sel).click()
 d.value.save_as(out/n);return d.value.suggested_filename
def viewport(p,n):
 q=p.evaluate("()=>{const r=document.documentElement,b=document.body;return {client:r.clientWidth,scroll:r.scrollWidth,body:b.scrollWidth,x:scrollX,inner:innerWidth,visual:visualViewport.width,theme:r.dataset.theme,fonts:document.fonts.status}}");layouts.append(dict(name=n,**q));shot(p,n);assert q["scroll"]==q["client"] and q["body"]<=q["client"] and q["x"]==0 and q["fonts"]=="loaded";step("strict actual viewport "+n,layout=q)
def wait_consent(p):
 p.locator("#replacement-consent").wait_for(state="visible",timeout=30000);assert p.evaluate("document.querySelector('#replacement-consent').open&&document.activeElement===document.querySelector('#replacement-cancel')")
def decide(p,v):
 wait_consent(p)
 if v=="escape":p.keyboard.press("Escape")
 elif v=="keyboard":p.locator("#replacement-confirm").focus();p.keyboard.press("Space")
 elif v is True:p.locator("#replacement-confirm").click()
 else:p.locator("#replacement-cancel").click()
 p.locator("#replacement-consent").wait_for(state="hidden",timeout=30000)
def upload(p,n,kind="json",answer=None,synthetic=False):
 source=(out/n).resolve();b=source.read_bytes();folder=out/"native-chooser";folder.mkdir(exist_ok=True);path=(folder/(str(len(files)).zfill(2)+"-"+source.name)).resolve();assert not path.exists();path.write_bytes(b);w=writes(p);id="session-file";button={"json":"#import-btn","repair":"#repair-btn"}[kind];prior=codes(p)
 p.evaluate("""([k,id])=>{window.qaFiles=[];for(const type of ['input','change'])document.addEventListener(type,function listener(e){if(e.target.id!==id)return;document.removeEventListener(type,listener,true);const f=[...(e.target.files??[])],s=qaPeek(k),q={type,trusted:e.isTrusted,target:e.target.id,codes:s===null?null:Array.from({length:s.length},(_,i)=>s.charCodeAt(i)),writes:qaWrites,files:f.map(x=>({name:x.name,size:x.size,type:x.type,sha256:null,error:null}))};qaFiles.push(q);f.forEach((x,i)=>Blob.prototype.arrayBuffer.call(x).then(v=>crypto.subtle.digest('SHA-256',v)).then(v=>q.files[i].sha256=[...new Uint8Array(v)].map(z=>z.toString(16).padStart(2,'0')).join(''),err=>q.files[i].error=String(err)))},true)}""",[key,id])
 with p.expect_file_chooser(timeout=15000) as chooser:p.locator(button).click()
 if synthetic:chooser.value.set_files(dict(name=path.name,mimeType="application/json",buffer=b))
 else:chooser.value.set_files(str(path))
 p.wait_for_function("qaFiles.length===2&&qaFiles.every(x=>x.files.every(f=>f.sha256||f.error))",timeout=15000);rows=p.evaluate("qaFiles");q=dict(name=n,uniquePath=str(path.relative_to(out)),kind=kind,synthetic=synthetic,events=rows,fileSHA=sha(b),bytes=len(b));files.append(q);save("native-files.json",files)
 assert [x["type"] for x in rows]==["input","change"] and all(x["trusted"]!=synthetic and x["target"]==id and x["writes"]==w and x["codes"]==prior and len(x["files"])==1 and x["files"][0]["name"]==path.name and x["files"][0]["size"]==len(b) and x["files"][0]["sha256"]==sha(b) and x["files"][0]["error"] is None for x in rows),q
 assert all(x["files"][0]["type"]=="application/json" for x in rows)
 if answer is not None:decide(p,answer)
def probe(p):return p.evaluate("k=>qaNativeLockRequest(k,{ifAvailable:true,mode:'exclusive'},l=>!!l)",key)
def lease_free(p):p.wait_for_function("async k=>!(await navigator.locks.query()).held.some(l=>l.name===k)",arg=key)

fixture_names=["initial","next-touch","card-touch","next-back","card-back","three","cap127","cap128"]
rows=json.loads((out/"node22-canonical.json").read_text());assert len(rows)==len(fixture_names)==8 and (out/"node22-canonical.json").read_bytes()==(out/"node24-canonical.json").read_bytes()
fixtures=dict(zip(fixture_names,rows))
for n,x in fixtures.items():(out/("fixture-"+n+".json")).write_bytes(x["raw"].encode())
def capture_blobs(p,tag=None):
 p.wait_for_function("qaBlobs.every(x=>x.sha256!==null)&&qaAllBlobs.every(x=>qaRevokes.includes(x.url))")
 q=p.evaluate("()=>({module:qaBlobs,all:qaAllBlobs,revokes:qaRevokes,source:qaSourceReceipts,fetches:qaSourceFetches})");q.update(page=page_labels[p],tag=tag,url=p.url)
 blob_pages.append(q);save("blob-pages.json",blob_pages);return q
def close_station(p,expect_blob=True,extra_peer=False):
 label=page_labels[p];q=capture_blobs(p,"close");assert len(q["module"])==int(expect_blob)
 expected=DEPARTURE_ROUTES.copy()
 if extra_peer:expected["/qa-peer.html"]="document"
 ensure_station_network(p,label,expected,want_blob=expect_blob,gate="close")
 p.close()
def peer(c,label):
 p=c.new_page();observe_network(p,label);p.goto(base+"/qa-peer.html",wait_until="domcontentloaded")
 collect_network(p,label,{"/qa-peer.html":"document"},label+"-network.json","peer",peer_only=True);return p
def raw_set(p,v):p.evaluate("([k,v])=>{qaExternalSet(k,v)}",[key,v]);assert raw(p)==v
def settle(p):p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
def body_ids(m):return {"root":m["sourceRoot"]["uuid"],"cabinet":m["source"]["cabinet"]["uuid"],"board":m["source"]["board"]["uuid"],"plate":m["source"]["plate"]["uuid"],**{k:v["uuid"] for k,v in m["source"]["tiles"].items()}}
def expected_center(card,i):
 x,y=([(8,6),(28,6),(8,19),(29,20)] if card=="isolated" else [(8,6),(13,6),(8,19),(29,20)])[i]
 return [.254+(x+2.5-24)*.003,.0618,.045+(y+2.5-16)*.003]
def expected_raster(card):
 centers=[(8,6),(28,6),(8,19),(29,20)] if card=="isolated" else [(8,6),(13,6),(8,19),(29,20)]
 groups=[1,2,3,4] if card=="isolated" else [1,1,2,3];palette=[[38,35,30],[215,185,130],[108,166,157],[169,144,201],[211,136,115]]
 labels=[0]*1536
 for (x,y),g in zip(centers,groups):
  for dy in range(5):
   for dx in range(5):assert labels[(y+dy)*48+x+dx]==0;labels[(y+dy)*48+x+dx]=g
 return bytes(c for g in labels for c in palette[g]+[255])
def record(p,n,fixture=None):
 e=snapshot(p);r=raw(p);diag=p.evaluate("JSON.stringify(countessInspection.diagnostic())");d=json.loads(diag);g=metric_data(p);assert e and r is not None and e==json.loads(r)
 row=dict(name=n,raw=r,derived=diag,metric=g);raw_rows.append(row);save("browser-raw-rows.json",raw_rows)
 if fixture:assert r==fixtures[fixture]["raw"] and d==json.loads(fixtures[fixture]["derived"]),row
 card=e["state"]["card"];q=d["originalReport"];groups=[25,25,25,25] if card=="isolated" else [50,25,25];assert q["schema"]=="bts.07-07.offline-badges.v1" and q["source"]=="fixed nonbiological geometric badge card" and q["authoredSquares"]==4 and q["groupPixels"]==groups and q["connectedGroups"]==len(groups) and q["foregroundPixels"]==100 and q["deviceConnection"] is False and q["connectivity"]=="four adjacent raster edges" and q["revision"]==e["state"]["revision"]==d["reviewRevision"]
 assert all(x is False for x in d["flags"].values()) and d["coverage"]=={"occupiedPixels":100,"totalPixels":1536} and d["unit"]=="raster pixels"
 actual=p.evaluate("()=>{const c=document.querySelector('#pattern'),x=c.getContext('2d'),r=c.getBoundingClientRect();return {rgba:[...x.getImageData(0,0,c.width,c.height).data],size:[c.width,c.height],rect:[r.width,r.height],hidden:c.hidden,rows:[...document.querySelectorAll('#group-table tr')].map(t=>[...t.cells].map(x=>x.textContent)),status:document.querySelector('#geometry-status').textContent}}")
 assert actual["size"]==[48,32] and bytes(actual["rgba"])==expected_raster(card) and not actual["hidden"] and actual["rect"][0]>0 and len(actual["rows"])==4
 for i,t in enumerate(d["tiles"]):
  assert t["id"]=="ABCD"[i] and t["pixels"]==25 and math.dist(t["centerM"],expected_center(card,i))<1e-12 and t["sourceNode"]==g["source"]["tiles"][t["id"]]["name"]
  assert actual["rows"][i]==[t["id"],"Group "+str(t["group"]),"25 px",t["sourceNode"]]
  if g["camera"]["pose"]!="donor":assert math.dist(g["source"]["tiles"][t["id"]]["local"],t["centerM"])<1e-10
 row["raster"]=actual;save("browser-raw-rows.json",raw_rows);step("exact original geometric witness "+n,rawSHA=hs(r),card=card,groups=groups);return row
def pattern_shot(p,n):
 f=shot(p,n+"-raster","#pattern");card=state(p)["card"];im=Image.open(out/(n+"-raster.png")).convert("RGB");w,h=im.size;expected=expected_raster(card);samples=[]
 for y in range(32):
  for x in range(48):
   pt=(min(w-1,math.floor((x+.5)*w/48)),min(h-1,math.floor((y+.5)*h/32)));v=im.getpixel(pt);target=list(expected[(y*48+x)*4:(y*48+x)*4+3]);samples.append(dict(point=pt,actual=v,expected=target))
 ok=all(list(x["actual"])==x["expected"] for x in samples);t=shot(p,n+"-table",".group-table");dom=p.locator(".group-table").evaluate("t=>({rect:[t.getBoundingClientRect().width,t.getBoundingClientRect().height],cells:[...t.querySelectorAll('th,td')].map(o=>({text:o.textContent,rect:[o.getBoundingClientRect().width,o.getBoundingClientRect().height],font:getComputedStyle(o).fontSize,scroll:o.scrollWidth,client:o.clientWidth}))})")
 rec=dict(name=n,card=card,png=f,table=t,samples=samples,dom=dom,exact=ok);charts.append(rec);save("charts.json",charts);assert ok and all(float(x["font"].removesuffix("px"))>=11 and x["scroll"]<=x["client"] for x in dom["cells"]),rec;step("native raster/table "+n)

POSES={
 "overview":([.60,.40,.75],[.105,.105,.024],.76,100),
 "front":([0,.15,.75],[0,.145,0],.52,100),
 "three":([-.48,.39,.60],[0,.145,0],.56,100),
 "rear":([.30,.30,-.60],[0,.145,0],.54,100),
 "display":([-.20,.58,.47],[-.004,.22,.00],.34,50),
 "slot":([.08,.22,.65],[.05,.17,.08],.28,50),
 "board":([.254,.43,.30],[.254,.075,.045],.32,50),
 "boardTop":([.254,.68,.065],[.254,.061,.035],.34,50),
 "donor":([.60,.40,.75],[.105,.105,.024],.76,100),
 "archivedFront":([0,.15,.75],[0,.145,0],.52,100),
 "archivedThree":([-.48,.39,.60],[0,.145,0],.56,100)
}
LABELS={"overview":["source_title","board_title"],"front":["source_title"],"three":["source_title"],"rear":["rear_title"],"display":["display_title"],"slot":["slot_title"],"board":["board_title"],"boardTop":["board_title"],"donor":["original_title"],"archivedFront":["archive_title"],"archivedThree":["archive_title"]}
NODES=["Offline_badge_tile_square.001","Offline_badge_tile_square.003","Offline_badge_tile_square","Offline_badge_tile_square.002"]
ROOT="Original_Countess3FL_metric_source";HISTORY="Original_Countess_Palace_dormant_comparator"
def motion(p,label,b,a):
 r=p.evaluate("countessInspection.receipt()");actual=p.evaluate("qaMotionFrames");controlled=p.evaluate("qaLowFps");gaps=[dict(before=x["seq"],after=y["seq"],gapMs=y["time"]-x["time"]) for x,y in zip(actual,actual[1:])];slow=max(gaps,key=lambda x:x["gapMs"],default=None)
 row=dict(name=label,receipt=r,nativeDraws=actual,before=body_ids(b),after=body_ids(a),controlled=controlled,gaps=gaps,maxGap=slow);motions.append(row);save("motions.json",motions)
 assert r and r["operation"]=="card" and r["tile"]=="B" and r["notPhysicalTiming"] and r["physicalClearance"] is False and r["from"]!=r["to"] and row["before"]==row["after"]
 path=r["path"];start=expected_center(r["from"],1);end=expected_center(r["to"],1);expected=[start,[start[0],start[1]+.018,start[2]],[end[0],end[1]+.018,end[2]],end]
 assert all(math.dist(x,y)<1e-12 for x,y in zip(path,expected)) and [x["phase"] for x in r["frames"]]==[0,1,2,3]
 idx=-1;matched=[]
 for f,pos in zip(r["frames"],expected):
  assert math.dist(f["tiles"]["B"]["local"],pos)<1e-10
  for i,k in enumerate("ABCD"):
   v=f["tiles"][k];assert v["uuid"]==row["before"][k] and v["quaternion"]==b["source"]["tiles"][k]["quaternion"]
   if k!="B":assert math.dist(v["local"],expected_center(r["from"],i))<1e-10
  for j in range(idx+1,len(actual)):
   y=actual[j]
   if math.dist(y["tiles"]["B"]["position"],pos)<1e-10:idx=j;matched.append(y);break
  else:raise AssertionError(("Missing actual ordered endpoint",f,actual))
 outline_ids={k:actual[0]["outlines"][k]["uuid"] for k in "ABCD"}
 assert all(x["outlines"][k]["uuid"]==outline_ids[k] and x["outlines"][k]["visible"] and math.dist(x["outlines"][k]["world"],x["tiles"][k]["world"])<1e-10 and x["outlines"][k]["quaternion"]==x["tiles"][k]["quaternion"] for x in actual for k in "ABCD"),row
 row["outlineUUIDs"]=outline_ids
 assert all(x["after"]==x["before"]+1 and x["gapMs"]>=0 for x in gaps)
 if controlled:assert slow and slow["gapMs"]>=100,row
 for y,f in zip(matched,r["frames"]):
  assert all(y["tiles"][k]["uuid"]==row["before"][k] and y["tiles"][k]["quaternion"]==f["tiles"][k]["quaternion"] and math.dist(y["tiles"][k]["world"],f["tiles"][k]["world"])<1e-10 for k in "ABCD")
 for x,y in zip(expected,expected[1:]):
  mid=[(a+b)/2 for a,b in zip(x,y)];assert any(math.dist(v["tiles"]["B"]["position"],mid)<math.dist(x,y)*.49 for v in actual),row
 row["matched"]=matched;save("motions.json",motions);step("actual ordered authored B endpoints "+label)
def pointer(p,world,expected,op=None,slow=False):
 b=metric_data(p);old=raw(p);w=writes(p);p.locator("#instrument").scroll_into_view_if_needed()
 q=p.evaluate("""([p,review])=>import('/equipment-prototypes/07-07/current/rig.mjs').then(({T,firstHit})=>{const s=qaFrame.scene,c=qaFrame.camera,canvas=document.querySelector('#instrument'),r=canvas.getBoundingClientRect(),g=s.getObjectByName('Original_Countess3FL_metric_source');s.updateMatrixWorld(true);
 const origin=new T.Vector3(...p).project(c),pt=[r.x+(origin.x+1)*r.width/2,r.y+(1-origin.y)*r.height/2],rows=[];
 for(const dx of [-.45,0,.45])for(const dy of [-.45,0,.45]){const x=Math.fround(pt[0]+dx),y=Math.fround(pt[1]+dy),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(x-r.x)/r.width-1,1-2*(y-r.y)/r.height),c);rows.push({point:[x,y],owned:document.elementFromPoint(x,y)===canvas,hit:firstHit(ray,{root:g},s.children.filter(o=>o!==g),review)})}
 return {point:pt,ndc:origin.toArray(),inner:[innerWidth,innerHeight],rows}})""",[world,b["camera"]["pose"] in ("overview","board","boardTop")])
 save("pointer-pre-"+str(len(pointers))+".json",dict(world=world,expected=expected,operation=op,projection=q,raw=old,writes=w));assert all(abs(v)<1 for v in q["ndc"]) and all(0<v<q["inner"][i] for i,v in enumerate(q["point"])) and len(q["rows"])==9 and all(x["owned"] and x["hit"] and x["hit"]["sourceNode"]==expected and x["hit"]["action"]==op for x in q["rows"]),q
 p.evaluate("""()=>{window.qaPointer=[];for(const kind of ['pointerdown','pointerup'])document.addEventListener(kind,function h(e){document.removeEventListener(kind,h,true);qaPointer.push({kind,trusted:e.isTrusted,x:e.clientX,y:e.clientY,target:e.target.id})},true)}""")
 p.evaluate("v=>{qaMotionFrames=[];qaMotionTrack=true;qaLowFps=v}",slow);p.mouse.click(*q["point"]);wait(p);settle(p)
 after=metric_data(p);actual=p.evaluate("qaPointer");h=p.evaluate("countessInspection.hit()");r=dict(expected=expected,operation=op,projection=q,actual=actual,hit=h,rawBefore=old,rawAfter=raw(p),writesBefore=w,writesAfter=writes(p),before=body_ids(b),after=body_ids(after));pointers.append(r);save("pointers.json",pointers)
 assert len(actual)==2 and [x["kind"] for x in actual]==["pointerdown","pointerup"] and all(x["trusted"] and x["target"]=="instrument" and math.dist([x["x"],x["y"]],q["point"])<=2 for x in actual) and h and h["sourceNode"]==expected and h["action"]==op and r["before"]==r["after"] and (r["rawBefore"]!=r["rawAfter"])==bool(op) and r["writesAfter"]==w+int(bool(op)),r
 if op:motion(p,expected+"-"+str(len(pointers)),b,after)
 p.evaluate("()=>{qaMotionTrack=false;qaLowFps=false}");step("trusted actual nearest source "+expected,operation=op)
def act(p,sel="#next",card=None,slow=False):
 old=raw(p);w=writes(p);b=metric_data(p);p.evaluate("v=>{qaMotionFrames=[];qaMotionTrack=true;qaLowFps=v}",slow)
 if card:
  p.locator("#card").focus();p.keyboard.press("Home" if card=="isolated" else "End");p.keyboard.press("Tab")
 else:p.locator(sel).click()
 wait(p);settle(p);a=metric_data(p);assert raw(p)!=old and writes(p)==w+1 and body_ids(a)==body_ids(b);motion(p,sel+"-"+str(len(motions)),b,a);p.evaluate("()=>{qaMotionTrack=false;qaLowFps=false}")
def native_plaque(p,n,im,name,min_height):
 # Strict native label-only predicate: retain exact geometry, full screenshot,
 # optional in-frame crop, real native first-hit pixels and every failed predicate.
 # Only these non-mutating visual predicates defer to the final red gate.
 settle(p);old=raw(p);wr=writes(p);seq=p.evaluate("qaRenderSeq");source=metric_data(p)
 q=p.evaluate("""n=>{const s=qaFrame.scene,c=qaFrame.camera,r=document.querySelector('#instrument').getBoundingClientRect(),o=s.getObjectByName(n),g=o.geometry.parameters,m=o.material.map.image,x=m.getContext('2d'),v=(a,b)=>{const q=o.position.clone().set(a,b,0);o.localToWorld(q);q.project(c);return [r.x+(q.x+1)*r.width/2,r.y+(1-q.y)*r.height/2,q.z]};let visible=true;for(let p=o;p;p=p.parent)visible=visible&&p.visible;return {name:n,uuid:o.uuid,visible,texture:[m.width,m.height],font:x.font,outer:[v(-g.width/2,-g.height/2),v(g.width/2,-g.height/2),v(g.width/2,g.height/2),v(-g.width/2,g.height/2)],inner:[v(-g.width*.44,-g.height*.37),v(g.width*.44,-g.height*.37),v(g.width*.44,g.height*.37),v(-g.width*.44,g.height*.37)]}}""",n)
 pts=[(v[0]-120,v[1]-80) for v in q["outer"]];x0=math.floor(min(x for x,y in pts));x1=math.ceil(max(x for x,y in pts));y0=math.floor(min(y for x,y in pts));y1=math.ceil(max(y for x,y in pts));q["bounds"]=[x0,y0,x1,y1]
 bounds_ok=0<x0<x1<1600 and 0<y0<y1<1200;ink=[];height=0;cp=None
 if bounds_ok:
  crop=im.crop((x0,y0,x1,y1));cp=out/(name+"-"+n+"-plaque.png");crop.save(cp);mask=Image.new("1",crop.size);ImageDraw.Draw(mask).polygon([(v[0]-120-x0,v[1]-80-y0) for v in q["inner"]],fill=1);a=[pts[1][i]-pts[0][i] for i in (0,1)];l=math.hypot(*a);assert l>0
  normal=[-a[1]/l,a[0]/l]
  for y in range(crop.height):
   for x in range(crop.width):
    if mask.getpixel((x,y)) and max(abs(a-b) for a,b in zip(crop.getpixel((x,y)),[240,219,176]))<=18:ink.append((x,y))
  height=max((x*normal[0]+y*normal[1] for x,y in ink),default=0)-min((x*normal[0]+y*normal[1] for x,y in ink),default=0)+(1 if ink else 0)
 rays=p.evaluate("""n=>import('/equipment-prototypes/07-07/current/rig.mjs').then(({T})=>{const s=qaFrame.scene,c=qaFrame.camera,o=s.getObjectByName(n),b=o.geometry.parameters,r=document.querySelector('#instrument').getBoundingClientRect(),visible=x=>{for(;x;x=x.parent)if(!x.visible)return false;return true},rows=[];for(const i of [-.28,0,.28])for(const j of [-.25,0,.25]){const v=o.localToWorld(new T.Vector3(i*b.width,j*b.height,0)).project(c),px=Math.fround(r.x+(v.x+1)*r.width/2),py=Math.fround(r.y+(1-v.y)*r.height/2),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(px-r.x)/r.width-1,1-2*(py-r.y)/r.height),c);const h=ray.intersectObjects(s.children,true).find(z=>visible(z.object));rows.push({point:[px,py],owned:document.elementFromPoint(px,py)===document.querySelector('#instrument'),node:h?.object.name??null})}return rows})""",n)
 final=metric_data(p);q.update(fullPNG=name+".png",fullSHA=sha((out/(name+".png")).read_bytes()),crop=cp.name if cp else None,sha256=sha(cp.read_bytes()) if cp else None,inkCount=len(ink),perpendicularNativeInkHeightPx=height,minHeightPx=min_height,visibleRays=rays,rawBefore=old,rawAfter=raw(p),writesBefore=wr,writesAfter=writes(p),nativeSequenceBefore=seq,nativeSequenceAfter=p.evaluate("qaRenderSeq"),sourceUUIDBefore=source["sourceRoot"]["uuid"],sourceUUIDAfter=final["sourceRoot"]["uuid"],cameraBefore=source["camera"],cameraAfter=final["camera"])
 # Source authenticity, current authority, unchanged geometry and read-only
 # native receipt are not part of the deferred visual relaxation.
 assert q["rawBefore"]==q["rawAfter"] and q["writesBefore"]==q["writesAfter"] and q["nativeSequenceBefore"]==q["nativeSequenceAfter"] and q["sourceUUIDBefore"]==q["sourceUUIDAfter"] and q["cameraBefore"]==q["cameraAfter"],q
 expected_font=96 if n.startswith("Authored_scale_") else 124 if n=="Authored_board_title" else 104
 assert q["texture"]==[768,184] and q["font"]=="bold "+str(expected_font)+"px Arial",q
 predicates=dict(visible=q["visible"],inFrame=bounds_ok,ink=bool(ink),height=height>=min_height,nineOwnRays=len(rays)==9 and all(x["owned"] and x["node"]==n for x in rays))
 q["predicates"]=predicates;q["failedPredicates"]=[k for k,v in predicates.items() if not v];q["complete"]=True
 save(name+"-"+n+"-plaque.json",q)
 if q["failedPredicates"]:
  visual_failures.append(dict(metric=name,node=n,failed=q["failedPredicates"],receipt=name+"-"+n+"-plaque.json",fullPNG=q["fullPNG"],fullSHA=q["fullSHA"],crop=q["crop"]));save("visual-failures.json",visual_failures)
 return q

# Deterministic actual rendered review contrast; no physical or WCAG-conformance claim.
def luminance(rgb):
 v=[x/255 for x in rgb];return sum(w*(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for w,x in zip((.2126,.7152,.0722),v))
def ratio(a,b):
 x,y=luminance(a),luminance(b);return (max(x,y)+.05)/(min(x,y)+.05)
def area_polygon(poly):
 return abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(poly,poly[1:]+poly[:1])))/2 if len(poly)>2 else 0
def clip_axis(poly,axis,level,keep_greater):
 if not poly:return []
 out=[]
 for a,b in zip(poly,poly[1:]+poly[:1]):
  av=(a[axis]>=level if keep_greater else a[axis]<=level);bv=(b[axis]>=level if keep_greater else b[axis]<=level)
  if av:out.append(a)
  if av!=bv:
   t=(level-a[axis])/(b[axis]-a[axis]);out.append([a[j]+(b[j]-a[j])*t for j in (0,1)])
 return out
def pixel_coverage(poly,x,y):
 q=clip_axis(poly,0,x,True);q=clip_axis(q,0,x+1,False);q=clip_axis(q,1,y,True);q=clip_axis(q,1,y+1,False);return area_polygon(q)
def geometric_candidates(poly):
 x0=math.floor(min(v[0] for v in poly));x1=math.ceil(max(v[0] for v in poly));y0=math.floor(min(v[1] for v in poly));y1=math.ceil(max(v[1] for v in poly))
 candidates=[(pixel_coverage(poly,x,y),y,x) for y in range(y0,y1) for x in range(x0,x1)];return [{"point":[x,y],"coverage":v} for v,y,x in sorted(candidates,key=lambda q:(-round(q[0],12),q[1],q[2])) if v>=.20]
def choose_outline_pixel(p,name,poly,origin,source,annotation):
 candidates=geometric_candidates(poly);assert candidates
 tested=p.evaluate("""([rows,origin,source,annotation])=>import('/equipment-prototypes/07-07/current/rig.mjs').then(({T,firstHit})=>{const s=qaFrame.scene,c=qaFrame.camera,canvas=document.querySelector('#instrument'),r=canvas.getBoundingClientRect(),g=s.getObjectByName('Original_Countess3FL_metric_source'),a=s.getObjectByName(annotation);s.updateMatrixWorld(true);const result=[];
 for(const x of rows){const px=Math.fround(x.point[0]+origin[0]+.5),py=Math.fround(x.point[1]+origin[1]+.5),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(px-r.x)/r.width-1,1-2*(py-r.y)/r.height),c);const hit=firstHit(ray,{root:g},s.children.filter(o=>o!==g),true),owned=document.elementFromPoint(px,py)===canvas,annotationRayCount=ray.intersectObject(a,false).length,eligible=owned&&annotationRayCount===0&&hit?.sourceNode===source&&hit.action===null;result.push({...x,actualPoint:[px,py],hit,owned,annotationRayCount,eligible});if(eligible)break}
 return result})""",[candidates,origin,source,annotation])
 save(name+"-"+annotation+"-candidate-rays.json",dict(candidates=candidates,tested=tested,source=source,annotation=annotation))
 assert tested and len(tested)<=len(candidates) and all(x["annotationRayCount"]==0 and (not x["hit"] or x["hit"]["sourceNode"]!=annotation) for x in tested) and not any(x["eligible"] for x in tested[:-1]) and tested[-1]["eligible"],tested
 return tested[-1]["point"],tested[-1]["coverage"],tested
def median_patch(im,pt,radius):
 x,y=pt;assert radius<=x<im.width-radius and radius<=y<im.height-radius
 pix=[list(im.getpixel((i,j))) for j in range(y-radius,y+radius+1) for i in range(x-radius,x+radius+1)];return dict(point=pt,radius=radius,pixels=pix,median=[sorted(v[k] for v in pix)[len(pix)//2] for k in range(3)])
def audit_outlines(p,n,card):
 q=p.evaluate("""([n,c])=>{const s=qaFrame.scene,cam=qaFrame.camera,r=document.querySelector('#instrument').getBoundingClientRect(),root=s.getObjectByName('Original_Countess3FL_metric_source'),o=s.getObjectByName('Authored_badge_outlines_nonphysical'),names=['Offline_badge_tile_square.001','Offline_badge_tile_square.003','Offline_badge_tile_square','Offline_badge_tile_square.002'],visible=x=>{for(;x;x=x.parent)if(!x.visible)return false;return true},project=v=>{const a=v.project(cam);return [r.x+(a.x+1)*r.width/2,r.y+(1-a.y)*r.height/2,a.z]};s.updateMatrixWorld(true);const tiles={},groups={};
 for(let i=0;i<4;i++){const k='ABCD'[i],a=root.getObjectByName(names[i]),g=o.getObjectByName('Authored_badge_outline_'+k),b=a.geometry.boundingBox;
 const v=a.localToWorld(a.position.clone().set((b.min.x+b.max.x)/2,b.max.y,(b.min.z+b.max.z)/2));tiles[k]={name:a.name,uuid:a.uuid,geometryUUID:a.geometry.uuid,parent:a.parent.name,materialUUID:a.material.uuid,color:a.material.color.toArray(),roughness:a.material.roughness,metalness:a.material.metalness,localBounds:[b.min.toArray(),b.max.toArray()],position:a.position.toArray(),world:a.matrixWorld.elements.slice(12,15),quaternion:a.quaternion.toArray(),visible:visible(a),fillWorld:v.toArray(),fillPoint:project(v)};
 groups[k]={name:g.name,uuid:g.uuid,parent:g.parent.name,position:g.position.toArray(),world:g.matrixWorld.elements.slice(12,15),quaternion:g.quaternion.toArray(),visible:visible(g),nonphysical:g.userData.nonphysicalReviewAnnotation===true,strips:g.children.map(x=>{const w=x.geometry.parameters.width,h=x.geometry.parameters.height,aw=w>h?w*.25:w/2,ah=h>w?h*.25:h/2,point=(a,b)=>project(x.localToWorld(x.position.clone().set(a,b,0)));return {name:x.name,uuid:x.uuid,parent:x.parent.name,width:w,height:h,localPosition:x.position.toArray(),renderOrder:x.renderOrder,depthTest:x.material.depthTest,depthWrite:x.material.depthWrite,toneMapped:x.material.toneMapped,color:x.material.color.getHexString(),nonphysical:x.userData.nonphysicalReviewAnnotation===true,sourceNode:x.userData.sourceNode??null,visible:visible(x),quad:[point(-aw,-ah),point(aw,-ah),point(aw,ah),point(-aw,ah)]}})};
 }
 const plate=project(cam.position.clone().set(.254,.0615,.045));return {view:n,card:c,scene:s.uuid,source:root.uuid,root:{uuid:o.uuid,parent:o.parent.name,parentType:o.parent.type,visible:visible(o),nonphysical:o.userData.nonphysicalReviewAnnotation===true,sourceNode:o.userData.sourceNode??null},tiles,groups,platePoint:plate,rect:[r.x,r.y,r.width,r.height],dpr:devicePixelRatio,nativeSequence:qaRenderSeq}}""",[n,card])
 review=n in ("overview","board","boardTop");save("outline-audit-"+n+"-"+card+"-"+p.locator("html").get_attribute("data-theme")+"-"+str(q["nativeSequence"])+".json",q);assert q["root"]["parentType"]=="Scene" and q["root"]["nonphysical"] and q["root"]["sourceNode"] is None and q["root"]["visible"]==review and len(q["tiles"])==len(q["groups"])==4
 for i,k in enumerate("ABCD"):
  tile=q["tiles"][k];g=q["groups"][k];assert tile["name"]==NODES[i] and tile["parent"]=="Detached_original_badge_board" and g["parent"]=="Authored_badge_outlines_nonphysical" and g["uuid"]!=tile["uuid"] and g["nonphysical"] and g["visible"]==review and math.dist(tile["world"],g["world"])<1e-10 and tile["quaternion"]==g["quaternion"] and len(g["strips"])==4
  assert all(x["parent"]==g["name"] and x["nonphysical"] and x["sourceNode"] is None and x["visible"]==review and x["renderOrder"]==10 and x["depthTest"] and not x["depthWrite"] and not x["toneMapped"] and x["color"]=="392b1c" for x in g["strips"])
  low,high=tile["localBounds"];cx=(low[0]+high[0])/2;cz=(low[2]+high[2])/2;top=high[1]+.00008
  expected={"front":[cx,top,high[2]-.0015],"rear":[cx,top,low[2]+.0015],"left":[low[0]+.0015,top,cz],"right":[high[0]-.0015,top,cz]}
  assert {x["name"] for x in g["strips"]}=={g["name"]+"_"+k for k in expected}
  for x in g["strips"]:
   side=x["name"].rsplit("_",1)[1];assert math.dist(x["localPosition"],expected[side])<1e-12 and abs(min(x["width"],x["height"])-.002)<1e-12 and abs(max(x["width"],x["height"])-.012)<1e-8
   assert abs((x["width"] if side in ("front","rear") else x["height"])-((high[0]-low[0] if side in ("front","rear") else high[2]-low[2])-.003))<1e-12
  if n=="donor":assert math.dist(tile["color"],[.7200000286102295,.7699999809265137,.7099999785423279])<1e-9 and abs(tile["roughness"]-.3799999952316284)<1e-9 and tile["metalness"]==0
  if review:
   groups=[1,2,3,4] if card=="isolated" else [1,1,2,3];colors={1:[100,64,26],2:[108,166,157],3:[169,144,201],4:[211,136,115]}
   exp=[x/255 for x in colors[groups[i]]];linear=[x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in exp]
   assert math.dist(tile["color"],linear)<1e-5 and tile["visible"],tile
 return q
def actual_contrast(p,name,n,card,t,png,im,audit,origin,narrow=False):
 old=raw(p);w=writes(p);g=metric_data(p);seq=p.evaluate("qaRenderSeq");assert audit["dpr"]==1 and audit["root"]["visible"] and state(p)["card"]==card
 q=dict(name=name,pose=n,card=card,theme=t,narrow=narrow,origin=origin,fullPNG=png["name"]+".png",fullSHA=png["sha256"],sourceAudit=audit,rawBefore=old,writesBefore=w,priorActualContrast=dict(artifact=18225734051,aRGB=[229,213,171],plateRGB=[233,215,157],ratio=1.016236343882418),groups={},failedPredicates=[])
 def point(v):return [math.floor(v[0]-origin[0]),math.floor(v[1]-origin[1])]
 radius=1 if narrow else 2
 plate=median_patch(im,point(audit["platePoint"]),radius);plate["world"]=[.254,.0615,.045];q["plate"]=plate
 probes=[dict(name="plate",point=[plate["point"][0]+origin[0]+.5,plate["point"][1]+origin[1]+.5],sourceNode="Offline_count_plate",annotation=None,action="next")]
 allpoints=[plate["point"]];ids=[1,2,3,4] if card=="isolated" else [1,1,2,3]
 for i,k in enumerate("ABCD"):
  t0=audit["tiles"][k];fill=median_patch(im,point(t0["fillPoint"]),radius);fill["world"]=t0["fillWorld"];fill["ratioToPlate"]=ratio(fill["median"],plate["median"]);fill["group"]=ids[i];allpoints.append(fill["point"])
  if ids[i]==1 and fill["ratioToPlate"]<3.0:q["failedPredicates"].append(k+" group1 fill ratio<3")
  probes.append(dict(name=k+"-fill",point=[fill["point"][0]+origin[0]+.5,fill["point"][1]+origin[1]+.5],sourceNode=t0["name"],annotation=None,action=None))
  data=dict(tileUUID=t0["uuid"],outlineUUID=audit["groups"][k]["uuid"],fill=fill,strips=[])
  for strip in audit["groups"][k]["strips"]:
   poly=[[v[0]-origin[0],v[1]-origin[1]] for v in strip["quad"]];chosen,cov,tested=choose_outline_pixel(p,name,poly,origin,t0["name"],strip["name"]);x,y=chosen;assert 0<=x<im.width and 0<=y<im.height;v=list(im.getpixel((x,y)));allpoints.append(chosen)
   edgePlate=ratio(v,plate["median"]);edgeFill=ratio(v,fill["median"]);dark=luminance(v)<luminance(fill["median"]);ink=max(abs(a-b) for a,b in zip(v,[57,43,28]))<=24
   predicates=dict(coverage=cov>=.20,darkerThanFill=dark,edgeFill=edgeFill>=1.10,edgePlate=edgePlate>=(3.0 if ids[i]==1 else 1.5),opaqueInk=ink if cov>=.80 else True)
   f=[a for a,b in predicates.items() if not b];q["failedPredicates"] += [strip["name"]+" "+x for x in f]
   data["strips"].append(dict(name=strip["name"],quad=poly,selectedPixel=chosen,coverage=cov,candidateRays=tested,rgb=v,ratioToPlate=edgePlate,ratioToFill=edgeFill,nearCharcoal=ink,predicates=predicates,failed=f))
   probes.append(dict(name=strip["name"],point=[x+origin[0]+.5,y+origin[1]+.5],sourceNode=t0["name"],annotation=strip["name"],action=None))
  q["groups"][k]=data
 rays=p.evaluate("""v=>import('/equipment-prototypes/07-07/current/rig.mjs').then(({T,firstHit})=>{const s=qaFrame.scene,c=qaFrame.camera,canvas=document.querySelector('#instrument'),r=canvas.getBoundingClientRect(),g=s.getObjectByName('Original_Countess3FL_metric_source');s.updateMatrixWorld(true);
 return v.map(x=>{const px=Math.fround(x.point[0]),py=Math.fround(x.point[1]),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(px-r.x)/r.width-1,1-2*(py-r.y)/r.height),c);const h=firstHit(ray,{root:g},s.children.filter(o=>o!==g),true),a=x.annotation?s.getObjectByName(x.annotation):null,ar=a?ray.intersectObject(a,false):[];return {...x,actualPoint:[px,py],owned:document.elementFromPoint(px,py)===canvas,hit:h,annotationRayCount:ar.length}})})""",probes)
 q["rays"]=rays;after=metric_data(p);q["rawAfter"]=raw(p);q["writesAfter"]=writes(p);q["nativeSequenceBefore"]=seq;q["nativeSequenceAfter"]=p.evaluate("qaRenderSeq");q["bodyBefore"]=body_ids(g);q["bodyAfter"]=body_ids(after)
 q["cameraBefore"]=g["camera"];q["cameraAfter"]=after["camera"];q["actualRasterCard"]=state(p)["card"];save(name+"-contrast-preassert.json",q)
 assert q["rawBefore"]==q["rawAfter"] and q["writesBefore"]==q["writesAfter"] and q["nativeSequenceBefore"]==q["nativeSequenceAfter"] and q["bodyBefore"]==q["bodyAfter"] and q["cameraBefore"]==q["cameraAfter"] and q["actualRasterCard"]==card
 assert len(rays)==21 and all(x["owned"] and x["hit"] and x["hit"]["sourceNode"]==x["sourceNode"] and x["hit"]["action"]==x["action"] and x["annotationRayCount"]==0 for x in rays),rays
 cropBox=[max(0,min(x[0] for x in allpoints)-6),max(0,min(x[1] for x in allpoints)-6),min(im.width,max(x[0] for x in allpoints)+7),min(im.height,max(x[1] for x in allpoints)+7)];f=out/(name+"-contrast-region.png");im.crop(tuple(cropBox)).save(f);q.update(crop=f.name,cropBox=cropBox,cropSHA=sha(f.read_bytes()),complete=True)
 contrast_rows.append(q);save("contrast.json",contrast_rows)
 if q["failedPredicates"]:visual_failures.append(dict(metric=name,node="authored badge contrast",failed=q["failedPredicates"],fullPNG=q["fullPNG"],fullSHA=q["fullSHA"],crop=q["crop"]));save("visual-failures.json",visual_failures)
 step("native authored badge contrast "+name,group1=[v["fill"]["ratioToPlate"] for v in q["groups"].values() if v["fill"]["group"]==1],failed=q["failedPredicates"]);return q
def native_lease_owner(q):
 assert q["native"] is True and q["nativeQueryUnchanged"] is True and q["before"]==q["after"] and q["before"]["authority"]=="Exclusive writer lease" and q["before"]["scene"]["canvasVisible"] and not q["before"]["scene"]["canvasHeld"]
 target=[v for v in q["held"] if v["name"]==key];assert len(target)==1 and target[0]["mode"]=="exclusive" and isinstance(target[0]["clientId"],str) and target[0]["clientId"] and not any(v["name"]==key for v in q["pending"])
 assert q["origin"]==base and q["url"]==url
 return target[0]
def require_native_lease_bracket(before,after,armed,post,selected):
 assert native_lease_owner(before)==native_lease_owner(after)
 a=before["after"];z=after["before"];assert a["sequence"]==armed["baseline"] and a["nativeFrame"]==armed["nativeBaseline"] and z==post and z["raw"]==selected["raw"]==a["raw"] and z["authority"]==selected["authority"]==a["authority"] and z["writes"]==selected["writes"]==a["writes"] and z["attempts"]==selected["attempts"]==a["attempts"]
 # The legitimate original pose can render and perform its preexisting reads.
 # Neither query nor the native readback may change those counters.
 assert a["sequence"]<z["sequence"] and a["nativeFrame"]<z["nativeFrame"] and a["reads"]<=selected["reads"]<=z["reads"]
 for k in ("sceneUUID","cameraUUID","sourceUUID"):assert a["scene"][k]==selected["scene"][k]==z["scene"][k]
 for k in "ABCD":
  assert a["scene"]["tiles"][k]["uuid"]==selected["scene"]["tiles"][k]["uuid"]==z["scene"]["tiles"][k]["uuid"]
def capture_framebuffer_diagnostic(p,name,armed,native,binary,b,before_page,after_page,page,im,lease_before):
 # The composed page and its old strict predicates remain unaltered.
 frames=native["frames"];assert native["name"]==armed["name"]==name and native["baseline"]==armed["baseline"] and native["nativeBaseline"]==armed["nativeBaseline"]
 assert frames and not native["overflow"] and [f["acceptedSequence"] for f in frames]==list(range(armed["baseline"]+1,native["currentSequence"]+1)) and [f["nativeBefore"] for f in frames]==list(range(armed["nativeBaseline"],native["currentNativeFrame"]))
 for f in frames:
  assert f["error"] is None and f["readCalls"]==1 and f["webgl2"] and f["sameContext"] and f["before"]==f["after"] and f["stateBefore"]==f["stateAfter"],f
  z=f["stateBefore"];w,h=z["dimensions"];assert z["drawDefault"] and z["readDefault"] and z["framebufferDefault"] and z["readBuffer"]==z["back"] and z["pixelPackBufferNull"] and z["alignment"]==4 and z["rowLength"]==z["skipRows"]==z["skipPixels"]==0 and not z["lost"] and z["attributes"]["preserveDrawingBuffer"] is False and z["attributes"]["antialias"] and z["viewport"]==[0,0,math.floor(f["before"]["rect"][2]*f["before"]["dpr"]+.5),math.floor(f["before"]["rect"][3]*f["before"]["dpr"]+.5)] and [w,h]==[math.floor(f["before"]["rect"][2]*f["before"]["dpr"]),math.floor(f["before"]["rect"][3]*f["before"]["dpr"])]
  assert f["before"]["sequence"]==f["acceptedSequence"] and f["before"]["nativeFrame"]==f["nativeBefore"]+1 and f["before"]["sameAttached"] and f["before"]["sameFrameScene"] and f["before"]["sameFrameCamera"] and f["before"]["dpr"]==1 and f["before"]["canvas"]==[w,h] and f["before"]["authority"]=="Exclusive writer lease" and f["before"]["scene"]["canvasVisible"] and not f["before"]["scene"]["canvasHeld"] and f["before"]["scene"]["boardVisible"] and f["before"]["scene"]["outlinesVisible"]
  assert f["format"]=={"format":6408,"type":5121,"origin":"lower-left","channels":4} and f["bytes"]==w*h*4
 last=frames[-1];actual=last["after"];W,H=last["stateAfter"]["dimensions"];audit=page["sourceAudit"];rect=audit["rect"];x,y,cw,ch=rect;vx,vy,VW,VH=last["stateAfter"]["viewport"];top=H-vy-VH
 assert native["selectedSequence"]==native["currentSequence"]==last["acceptedSequence"]==before_page["sequence"]==after_page["sequence"]==page["nativeSequenceBefore"]==page["nativeSequenceAfter"] and native["currentNativeFrame"]==actual["nativeFrame"]==before_page["nativeFrame"]==after_page["nativeFrame"]
 # Existing pose and scroll can move CSS origin; capture and page must retain
 # dimensions, camera matrices, scene identity and exact current raw.
 for k in ["scene","projection","world","worldInverse","canvas","sameAttached","sameFrameScene","sameFrameCamera","dpr","theme","raw","writes","attempts","authority"]:
  assert actual[k]==before_page[k]==after_page[k],k
 assert before_page["rect"]==after_page["rect"]==rect and actual["rect"][2:]==rect[2:] and actual["canvas"]==page["cameraBefore"]["backing"]==[W,H] and page["cameraBefore"]["rectangle"]==rect
 assert actual["theme"]==page["theme"] and actual["scene"]["sceneUUID"]==audit["scene"] and actual["scene"]["sourceUUID"]==audit["source"]==page["bodyBefore"]["root"]
 assert actual["raw"]==page["rawBefore"]==page["rawAfter"] and actual["writes"]==page["writesBefore"]==page["writesAfter"] and len(b)==last["bytes"]==W*H*4
 fb=Image.frombytes("RGBA",(W,H),b).transpose(Image.Transpose.FLIP_TOP_BOTTOM);assert max(ImageStat.Stat(fb.convert("RGB")).stddev)>5
 native_png=out/(name+"-framebuffer-top-down.png");fb.save(native_png)
 q=dict(name=name,card=page["card"],theme=page["theme"],scope="Diagnostic only: original accepted default WebGL2 framebuffer read synchronously before returning from attached renderer. Separate actual GL viewport geometry and physical canvas backing-to-page mapping. No change to composed-page strict visual criterion.",armed=armed,native=native,leaseBefore=lease_before,beforePage=before_page,afterPage=after_page,sourceRect=rect,backing=[W,H],viewport=last["stateAfter"]["viewport"],rawFile=binary.name,rawBytes=len(b),rawSHA=sha(b),nativePNG=native_png.name,nativePNGSHA=sha(native_png.read_bytes()),pagePNG=page["fullPNG"],pageSHA=page["fullSHA"],groups={},complete=False)
 save(name+"-framebuffer-diagnostic-preassert.json",q)
 direct=lambda v:[vx+(v[0]-x)*VW/cw,top+(v[1]-y)*VH/ch];entries=[]
 for k,g in audit["groups"].items():
  tile=audit["tiles"][k];q["groups"][k]=dict(tileUUID=tile["uuid"],outlineUUID=g["uuid"],strips=[])
  assert actual["scene"]["tiles"][k]["uuid"]==tile["uuid"] and actual["scene"]["outlines"][k]["uuid"]==g["uuid"]
  for s0,p0 in zip(g["strips"],page["groups"][k]["strips"]):
   assert s0["name"]==p0["name"];poly=[direct(v) for v in s0["quad"]];ranked=[a for a in geometric_candidates(poly) if 0<=a["point"][0]<W and 0<=a["point"][1]<H];assert ranked
   entries.append(dict(k=k,source=tile["name"],annotation=s0["name"],poly=poly,candidates=ranked,pagePoint=p0["selectedPixel"],pageRGB=p0["rgb"],pagePredicates=p0["predicates"]))
 pre=p.evaluate("qaNarrowCurrent()")
 tested=p.evaluate("""([entries,rect,backing,viewport])=>import('/equipment-prototypes/07-07/current/rig.mjs').then(({T,firstHit})=>{const s=qaFrame.scene,c=qaFrame.camera,canvas=document.querySelector('#instrument'),g=s.getObjectByName('Original_Countess3FL_metric_source'),[x,y,cw,ch]=rect,[W,H]=backing,[vx,vy,VW,VH]=viewport,top=H-vy-VH;return entries.map(e=>{const a=s.getObjectByName(e.annotation),prefix=[];for(const v of e.candidates){const sourceCSS=[x+(v.point[0]+.5-vx)*cw/VW,y+(v.point[1]+.5-top)*ch/VH],displayCSS=[x+(v.point[0]+.5)*cw/W,y+(v.point[1]+.5)*ch/H],px=Math.fround(sourceCSS[0]),py=Math.fround(sourceCSS[1]),r=new T.Raycaster();r.setFromCamera(new T.Vector2(2*(px-x)/cw-1,1-2*(py-y)/ch),c);const hit=firstHit(r,{root:g},s.children.filter(o=>o!==g),true),owned=document.elementFromPoint(px,py)===canvas,annotationRayCount=r.intersectObject(a,false).length,eligible=owned&&annotationRayCount===0&&hit?.sourceNode===e.source&&hit.action===null;prefix.push({...v,sourceCSS,displayCSS,actualPoint:[px,py],hit,owned,annotationRayCount,eligible});if(eligible)break}return prefix})})""",[entries,rect,[W,H],last["stateAfter"]["viewport"]])
 post=p.evaluate("qaNarrowCurrent()");assert pre==post==after_page and len(tested)==len(entries)==16
 for e,rays in zip(entries,tested):
  assert rays and len(rays)<=len(e["candidates"]) and all(r["annotationRayCount"]==0 for r in rays) and all(not r["eligible"] for r in rays[:-1]) and rays[-1]["eligible"],rays
  selected=rays[-1];u,v=selected["point"];assert 1<=u<W-1 and 1<=v<H-1
  native_rgba=list(fb.getpixel((u,v)));raw_index=((H-1-v)*W+u)*4;assert native_rgba==list(b[raw_index:raw_index+4])
  patch=[list(fb.getpixel((i,j))) for j in range(v-1,v+2) for i in range(u-1,u+2)]
  page_at=[math.floor(a) for a in selected["displayCSS"]];assert 0<=page_at[0]<im.width and 0<=page_at[1]<im.height
  px=list(im.getpixel(tuple(page_at)));oldpx=list(im.getpixel(tuple(e["pagePoint"])));assert oldpx==e["pageRGB"]
  q["groups"][e["k"]]["strips"].append(dict(name=e["annotation"],sourceNode=e["source"],quad=e["poly"],candidates=e["candidates"],candidateRays=rays,selectedPixel=[u,v],coverage=selected["coverage"],rawOffset=raw_index,nativeRGBA=native_rgba,nativePatch3x3=patch,nativeNearInk=max(abs(a-b) for a,b in zip(native_rgba[:3],[57,43,28]))<=24,sourceCSS=selected["sourceCSS"],displayCSS=selected["displayCSS"],mappedPagePixel=page_at,mappedPageRGB=px,oldPageSelected=e["pagePoint"],oldPageRGB=oldpx,oldPagePredicates=e["pagePredicates"]))
 lease_after=p.evaluate("qaNarrowLeaseAudit()");q.update(beforeRay=pre,afterRay=post,leaseAfter=lease_after);save(name+"-framebuffer-lease-preassert.json",q)
 require_native_lease_bracket(lease_before,lease_after,armed,post,actual)
 q.update(complete=True);framebuffer_diagnostics.append(q);save("framebuffer-diagnostics.json",framebuffer_diagnostics);save(name+"-framebuffer-diagnostic.json",q)
def narrow_contrast(p,t,card):
 name="narrow-"+t+"-"+card+"-boardTop-contrast";lease_before=p.evaluate("qaNarrowLeaseAudit()");save(name+"-framebuffer-lease-before-arm.json",lease_before);native_lease_owner(lease_before);armed=p.evaluate("n=>qaArmNarrowProbe(n)",name);assert armed["baseline"]==lease_before["after"]["sequence"] and armed["nativeBaseline"]==lease_before["after"]["nativeFrame"];pose(p,"boardTop");p.locator("#instrument").scroll_into_view_if_needed();settle(p)
 native=p.evaluate("qaStopNarrowProbe()");before_page=p.evaluate("qaNarrowCurrent()");data=native.pop("rgbaBase64");save(name+"-framebuffer-capture-preassert.json",dict(armed=armed,native=native,beforePage=before_page));assert data is not None
 binary=out/(name+"-framebuffer-bottom-up.rgba");b=base64.b64decode(data,validate=True);binary.write_bytes(b)
 rect=p.locator("#instrument").evaluate("c=>{const r=c.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,dpr:devicePixelRatio,inner:[innerWidth,innerHeight],scrollX,owns:[r.x+.5,r.x+r.width-.5].every(x=>[r.y+.5,r.y+r.height-.5].every(y=>document.elementFromPoint(x,y)===c))}}")
 assert rect["inner"]==[390,844] and rect["dpr"]==1 and rect["scrollX"]==0 and rect["x"]>=0 and rect["y"]>=0 and rect["x"]+rect["w"]<=390 and rect["y"]+rect["h"]<=844 and rect["owns"],rect
 f=out/(name+".png");assert not f.exists();p.screenshot(path=f,full_page=False,scale="css");im=Image.open(f).convert("RGB");assert im.size==(390,844);png=dict(name=name,width=im.width,height=im.height,stddev=ImageStat.Stat(im).stddev,sha256=sha(f.read_bytes()));screens.append(png);save("screens.json",screens)
 audit=audit_outlines(p,"boardTop",card);page_row=actual_contrast(p,name,"boardTop",card,t,png,im,audit,[0,0],True);after_page=p.evaluate("qaNarrowCurrent()");save(name+"-framebuffer-paired-preassert.json",dict(beforePage=before_page,afterPage=after_page,pageName=page_row["name"],pageSHA=page_row["fullSHA"],rawSHA=sha(b),rawBytes=len(b)));capture_framebuffer_diagnostic(p,name,armed,native,binary,b,before_page,after_page,page_row,im,lease_before);pose(p,"overview")
def metric(p,n,t,card):
 pose(p,n);canvas=p.locator("#instrument");prior=p.viewport_size;style=canvas.get_attribute("style");name=t+"-metric-"+card+"-"+n;eye,target,width,amount=POSES[n]
 try:
  p.set_viewport_size({"width":1840,"height":1360});p.evaluate("window.scrollTo(0,0)")
  canvas.evaluate("c=>{c.style.cssText='position:fixed;left:120px;top:80px;width:1600px;height:1200px;aspect-ratio:auto;max-width:none;max-height:none;margin:0;padding:0;border:0;z-index:2147483000;box-sizing:border-box'}")
  p.wait_for_function("(()=>{const c=document.querySelector('#instrument'),r=c.getBoundingClientRect(),g=c.getContext('webgl2');return r.width===1600&&r.height===1200&&c.width===1600&&c.height===1200&&g.drawingBufferWidth===1600&&g.drawingBufferHeight===1200})()");settle(p)
  g=metric_data(p);cam=g["camera"];prefix="Authored_scale_"+n;scale=1600/width
  rect=canvas.evaluate("""c=>{const r=c.getBoundingClientRect(),g=c.getContext('webgl2'),s=getComputedStyle(c),xs=[r.left+.5,r.left+r.width/2,r.right-.5],ys=[r.top+.5,r.top+r.height/2,r.bottom-.5];return {x:r.x,y:r.y,width:r.width,height:r.height,bufferWidth:g.drawingBufferWidth,bufferHeight:g.drawingBufferHeight,dpr:devicePixelRatio,scrollX,scrollY,border:[s.borderLeftWidth,s.borderRightWidth,s.borderTopWidth,s.borderBottomWidth],padding:[s.paddingLeft,s.paddingRight,s.paddingTop,s.paddingBottom],ownership:xs.flatMap(x=>ys.map(y=>document.elementFromPoint(x,y)===c))}}""")
  ticks=p.evaluate("a=>a.map(n=>countessInspection.project(n))",[prefix+"_tickL",prefix+"_tickR"]);hidden=p.evaluate("a=>a.every(n=>countessInspection.project(n)===null)",["Authored_scale_"+x+"_label" for x in POSES if x!=n]);png=shot(p,name,"#instrument");im=Image.open(out/(name+".png")).convert("RGB")
  row=dict(name=n,theme=t,card=card,rect=rect,metric=g,projectedTicks=ticks,hiddenOtherRulers=hidden,png=png,barPixels=[],plaques=[],sourceMeshes=[]);metrics_rows.append(row);save("metrics.json",metrics_rows)
  assert cam["pose"]==n and cam["width"]==width and cam["zoom"]==1 and cam["backing"]==[1600,1200] and rect["x"]==120 and rect["y"]==80 and rect["width"]==rect["bufferWidth"]==png["width"]==1600 and rect["height"]==rect["bufferHeight"]==png["height"]==1200 and rect["dpr"]==1 and rect["scrollX"]==rect["scrollY"]==0 and all(rect["ownership"]) and rect["border"]==rect["padding"]==["0px"]*4
  assert hidden and abs(math.dist(ticks[0][:2],ticks[1][:2])-amount*.001*scale)<.002 and math.dist(cam["position"],eye)<1e-7 and math.dist(cam["target"],target)<1e-9
  assert g["sourceTriangles"]==5246 and g["historicalTriangles"]==7227 and g["webgl"].startswith("WebGL 2") and g["renderer"]
  assert all(abs(x-y)<1e-6 for x,y in zip([g["source"]["cabinetBounds"][1][i]-g["source"]["cabinetBounds"][0][i] for i in range(3)],[.24384,.23876,.171]))
  for i in range(9):
   v=p.evaluate("([n,a])=>countessInspection.project(n,a)",[prefix+"_bar",[-amount*.001*.4+i*amount*.001*.1,0,.00031]])
   x,y=map(round,[v[0]-120,v[1]-80]);assert 2<x<1598 and 2<y<1198
   pixels=[im.getpixel((xx,yy)) for xx in range(x-1,x+2) for yy in range(y-1,y+2)];matches=sum(max(abs(a-b) for a,b in zip(q,[240,219,176]))<=18 for q in pixels);row["barPixels"].append(dict(point=[x,y],pixels=pixels,matches=matches));save("metrics.json",metrics_rows)
   if matches<3:visual_failures.append(dict(metric=name,node=prefix+"_bar",index=i,failed=["native bar pixel"],fullPNG=png["name"]+".png",fullSHA=png["sha256"]))
  source=p.evaluate("""()=>{const r=document.querySelector('#instrument').getBoundingClientRect(),c=qaFrame.camera,s=qaFrame.scene,rows=[];s.updateMatrixWorld(true);for(const name of ['Original_Countess3FL_metric_source','Original_Countess_Palace_dormant_comparator'])s.getObjectByName(name).traverse(o=>{if(!o.isMesh||!o.userData.sourceNode)return;for(let p=o;p;p=p.parent)if(!p.visible)return;const a=o.geometry.attributes.position,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<a.count;i++){const v=c.position.clone().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c),q=[r.x+(v.x+1)*r.width/2,r.y+(1-v.y)*r.height/2,v.z];for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],q[j]);hi[j]=Math.max(hi[j],q[j])}}rows.push({root:name,node:o.name,count:a.count,lo,hi})});return rows}""")
  row["sourceMeshes"]=source;row["sourceVertices"]=sum(x["count"] for x in source);expected=18472 if n.startswith("archived") else 7365 if n in ("overview","donor") else 1895 if n in ("board","boardTop") else 5470
  assert row["sourceVertices"]==expected and {x["root"] for x in source}==({HISTORY} if n.startswith("archived") else {ROOT})
  lo=[min(x["lo"][j] for x in source) for j in range(3)];hi=[max(x["hi"][j] for x in source) for j in range(3)];row["sourceBounds"]=[lo,hi]
  if n not in ("display","slot") and not (160<lo[0]<hi[0]<1680 and 110<lo[1]<hi[1]<1250):visual_failures.append(dict(metric=name,node="source vertices",failed=["frame bounds"],fullPNG=png["name"]+".png",fullSHA=png["sha256"]))
  if n in ("display","slot"):
   landmark="Countess_blank_display" if n=="display" else "Countess_sealed_slot_impression";specific=[x for x in source if x["node"]==landmark];assert len(specific)==1;row["macroLandmark"]=specific[0]
   if not (160<specific[0]["lo"][0]<specific[0]["hi"][0]<1680 and 110<specific[0]["lo"][1]<specific[0]["hi"][1]<1250):visual_failures.append(dict(metric=name,node=landmark,failed=["macro landmark frame"],fullPNG=png["name"]+".png",fullSHA=png["sha256"]))
  def norm(v):m=math.sqrt(sum(x*x for x in v));return [x/m for x in v]
  def cross(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  fwd=norm([b-a for a,b in zip(eye,target)]);right=norm(cross(fwd,[0,1,0]));up=cross(right,fwd);basis=p.evaluate("""t=>{const c=qaFrame.camera,r=document.querySelector('#instrument').getBoundingClientRect();return [[0,0,0],[.001,0,0],[0,.001,0],[0,0,.001]].map(v=>{const q=c.position.clone().set(...v.map((x,i)=>x+t[i])).project(c);return [r.x+(q.x+1)*r.width/2,r.y+(1-q.y)*r.height/2,q.z]})}""",target)
  delta=[[basis[i+1][j]-basis[0][j] for j in (0,1)] for i in range(3)];predicted=[[scale*right[i]*.001,-scale*up[i]*.001] for i in range(3)];row.update(actualBasis=basis,actualDelta=delta,predictedDelta=predicted);assert all(abs(delta[i][j]-predicted[i][j])<.002 for i in range(3) for j in (0,1))
  # Predeclared source-free ambient ROI at top-right. Verify all actual rays
  # meet no visible source/annotation; never choose a background pixel by color.
  roi=[1528,28,1533,33];roi_image=im.crop(tuple(roi));roi_file=out/(name+"-ambient-roi.png");roi_image.save(roi_file)
  proof=p.evaluate("""b=>import('/equipment-prototypes/07-07/current/rig.mjs').then(({T})=>{const s=qaFrame.scene,c=qaFrame.camera,r=document.querySelector('#instrument').getBoundingClientRect(),visible=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true},rows=[];for(let y=b[1];y<b[3];y++)for(let x=b[0];x<b[2];x++){const px=r.x+x+.5,py=r.y+y+.5,ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(px-r.x)/r.width-1,1-2*(py-r.y)/r.height),c);const h=ray.intersectObjects(s.children,true).find(z=>visible(z.object));rows.push({point:[px,py],owned:document.elementFromPoint(px,py)===document.querySelector('#instrument'),node:h?.object.name??null})}return rows})""",roi)
  row["background"]={"box":roi,"png":roi_file.name,"sha256":sha(roi_file.read_bytes()),"pixels":[roi_image.getpixel((x,y)) for y in range(5) for x in range(5)],"rays":proof,"data":p.evaluate("()=>({theme:document.documentElement.dataset.theme,body:getComputedStyle(document.body).backgroundColor,scene:qaFrame.scene.background.getHexString()})")}
  if not(len(proof)==25 and all(x["owned"] and x["node"] is None for x in proof)):visual_failures.append(dict(metric=name,node="ambient ROI",failed=["not source-free"],fullPNG=png["name"]+".png",fullSHA=png["sha256"]))
  row["outlineAudit"]=audit_outlines(p,n,card)
  if n in ("overview","board","boardTop"):actual_contrast(p,name,n,card,t,png,im,row["outlineAudit"],[120,80])
  row["scalePlaque"]=native_plaque(p,prefix+"_label",im,name,14)
  for label in LABELS[n]:row["plaques"].append(native_plaque(p,"Authored_"+label,im,name,14))
  save("metrics.json",metrics_rows);save("visual-failures.json",visual_failures);step("actual fixed integral metric "+name,sourceVertices=row["sourceVertices"])
 finally:
  canvas.evaluate("(c,s)=>s===null?c.removeAttribute('style'):c.setAttribute('style',s)",style);p.set_viewport_size(prior);wait(p)

def unknown(p,held=True,damaged=False):
 q=p.evaluate("""()=>({snapshot:countessInspection.snapshot(),diagnostic:countessInspection.diagnostic(),metrics:countessInspection.metrics(),project:countessInspection.project('Offline_count_plate'),receipt:countessInspection.receipt(),frames:countessInspection.frames(),hit:countessInspection.hit(),writable:countessInspection.writable(),canExport:countessInspection.canExport(),canRepair:countessInspection.canRepair(),passive:qaPassive()})""")
 assert all(q[k] is None for k in ("snapshot","diagnostic","metrics","project","receipt","hit")) and q["frames"]==[] and not q["writable"] and q["canExport"]==damaged and q["canRepair"]==damaged,q
 a=q["passive"];assert a["identity"]==a["custody"]==a["mark"]=="Unknown saved state" and not a["boardVisible"] and not a["outlinesVisible"] and not any(x["visible"] for x in a["outlines"].values()) and not any(x["visible"] for x in a["tiles"].values()) and a["resultExportDisabled"] and a["journalRows"]==0 and a["patternHidden"] and a["groupRows"]==0 and "No recovered geometric card." in a["chart"],q
 if held:assert a["canvasHeld"] and not a["canvasVisible"],q
 return q
def actual_theme(p):
 return p.evaluate("""async k=>({callbacks:qaCallback,boundary:qaBoundary,underlying:qaUnderlying,sequence:qaRenderSeq,raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,reads:qaReads,passive:qaPassive(),held:(await navigator.locks.query()).held.filter(x=>x.name===k).map(x=>x.name),storage:qaStoreEvents})""",key)
def theme_callback(p,target,read_only=False):
 p.evaluate("qaInstallBoundary()");p.evaluate("qaResetTheme()");old=raw(p);w=writes(p);theme(p,target);p.wait_for_function("qaCallback.some(x=>x.ran&&Number.isInteger(x.sequenceAfter))");settle(p);o=actual_theme(p)
 theme_proofs.append(dict(name="healthy-read-only" if read_only else "healthy-writer",evidence=o));save("theme-proof.json",theme_proofs)
 assert p.evaluate("countessInspection.writable()")!=read_only and o["callbacks"] and o["raw"]==old and o["writes"]==w and o["held"]==[key] and o["passive"]["canvasVisible"] and o["passive"]["boardVisible"]
 for cb in o["callbacks"]:
  b=[x for x in o["boundary"] if x["callbackId"]==cb["id"]];u=[x for x in o["underlying"] if x["callbackId"]==cb["id"]]
  assert len(b)==len(u)==1 and b[0]["returned"] is True and b[0]["thrown"] is None and b[0]["before"]["reads"]+1==b[0]["after"]["reads"] and cb["sequenceAfter"]==cb["sequenceBefore"]+1 and cb["rawBefore"]==cb["rawAfter"]==old
 step("actual original shared healthy callback")
def stale_callback(p,other,external):
 old=raw(p);w=writes(p);p.evaluate("()=>{qaResetTheme();qaHoldShared=true;qaSuppress=true}");p.locator("#theme").click();p.wait_for_function("qaCallback.some(x=>x.held&&!x.ran)&&typeof qaSharedResume==='function'");settle(p);pre=actual_theme(p);raw_set(other,external);p.wait_for_function("qaStoreEvents.some(x=>x.suppressed&&x.relevant)");drift=actual_theme(p)
 p.evaluate("qaSharedResume()");p.wait_for_function("qaCallback.some(x=>x.ran&&Number.isInteger(x.sequenceAfter))");lease_free(p);o=actual_theme(p)
 row=dict(name="stale-controlled-actual-peer",pre=pre,drift=drift,evidence=o,firstPublicGetters=None);theme_proofs.append(row);save("theme-proof.json",theme_proofs);shot(p,"shared-stale-before-getter")
 assert drift["raw"]==external and drift["passive"]["boardVisible"] and drift["passive"]["canvasVisible"] and drift["sequence"]==pre["sequence"] and o["raw"]==external and o["writes"]==w and o["held"]==[] and o["sequence"]==drift["sequence"] and len(o["callbacks"])==1 and not [x for x in o["underlying"] if x["callbackId"] is not None],row
 cb=o["callbacks"][0];b=next(x for x in o["boundary"] if x["callbackId"]==cb["id"]);a=b["after"];assert b["returned"] is False and b["thrown"] is None and b["before"]["reads"]+1==a["reads"] and cb["rawBefore"]==cb["rawAfter"]==external and a["canvasHeld"] and not a["canvasVisible"] and not a["boardVisible"] and not a["outlinesVisible"] and all(not x["visible"] for x in a["outlines"].values()) and all(not x["visible"] for x in a["tiles"].values()) and a["identity"]=="Unknown saved state" and "No recovered geometric card." in a["chart"] and a["resultExportDisabled"] and a["rawExportDisabled"] and a["journalRows"]==0 and a["patternHidden"] and a["groupRows"]==0
 row["firstPublicGetters"]=unknown(p);save("theme-proof.json",theme_proofs);step("actual original stale shared callback refused before getter")
def neutral_passive(p):
 return p.evaluate("""async k=>{const c=document.querySelector('#instrument');return {raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,reads:qaReads,denialReads:qaDenialReads,sequence:qaRenderSeq,nativeLost:c.getContext('webgl2').isContextLost(),canvasHeld:c.dataset.unrecoveredGraphics,inert:c.inert,aria:c.getAttribute('aria-hidden'),computed:getComputedStyle(c).visibility,passive:qaPassive(),sourceHit:document.querySelector('#source-hit').textContent,authority:document.querySelector('#authority').textContent,referenceOnly:!document.querySelector('#reference-only').hidden,geometryRows:document.querySelector('#geometry-report').children.length,controls:[...document.querySelectorAll('#card,#next,#export-diagnostic,#export,#import-btn,#new-btn,#repair-btn')].map(o=>({id:o.id,disabled:o.disabled})),held:(await navigator.locks.query()).held.filter(l=>l.name===k).map(l=>l.name),storage:qaStoreEvents,boundary:qaBoundary,underlying:qaUnderlying,confirm:window.qaNeutralConfirm??null}}""",key)
def neutral_explicit(p,name,before,drift,external):
 assert name in ("stale-consent","captured-area-denied-accessor");captured=name=="captured-area-denied-accessor";assert (drift is None)==captured;anchor=before if captured else drift;initial=neutral_passive(p);e=dict(name=name,before=before,drift=drift,initialAfterTrigger=initial,firstPublicGetter=None);save(name+"-neutral.json",e)
 lease_free(p);after=neutral_passive(p);e["after"]=after;e["screenshot"]=shot(p,name+"-neutral-desktop");a=after["passive"]
 if a["canvasVisible"]:e["canvas"]=shot(p,name+"-neutral-canvas","#instrument")
 final=neutral_passive(p);e["afterAllScreensBeforeGetter"]=final;save(name+"-neutral.json",e)
 assert before["raw"]!=external and initial["raw"]==after["raw"]==final["raw"]==external and all(z["writes"]==z["attempts"]==0 for z in (before,anchor,initial,after,final)) and before["held"]==anchor["held"]==[key] and after["held"]==final["held"]==[] and before["passive"]["boardVisible"] and anchor["passive"]["canvasVisible"] and not before["nativeLost"]
 if captured:
  assert all(z["denialReads"]==0 for z in (before,initial,after,final)) and before["confirm"] is None and not any(x["relevant"] for x in before["storage"])
  assert any(x["trusted"] and not x["relevant"] and x["area"]=="session" for x in before["storage"]) and any(not x["trusted"] and not x["relevant"] and x["area"]=="local" for x in before["storage"])
  native=[x for x in initial["storage"] if x["trusted"] and x["relevant"] and not x["suppressed"] and x["area"]=="local"];assert len(native)==1 and native[0]["oldValue"]==list(map(ord,before["raw"])) and native[0]["newValue"]==list(map(ord,external))
 else:
  assert drift["raw"]==external and any(x["trusted"] and x["relevant"] and x["suppressed"] and x["oldValue"]==list(map(ord,before["raw"])) and x["newValue"]==list(map(ord,external)) for x in drift["storage"])
  q=after["confirm"];assert q and q["trusted"] and q["target"]=="replacement-confirm" and q["raw"]==external and q["writes"]==q["attempts"]==0
 for z in (initial,after,final):
  a=z["passive"];assert a["identity"]==a["custody"]==a["mark"]=="Unknown saved state" and a["sourceVisible"] and a["referenceLabelVisible"] and not a["boardVisible"] and not a["outlinesVisible"] and all(not x["visible"] for x in a["outlines"].values()) and all(not x["visible"] for x in a["tiles"].values()) and a["rawExportDisabled"] and a["resultExportDisabled"] and a["journalRows"]==0 and a["patternHidden"] and a["groupRows"]==0 and z["geometryRows"]==0 and z["referenceOnly"] and "No recovered geometric card." in a["chart"] and "No recovered source selection" in z["sourceHit"] and len(z["controls"])==7 and all(x["disabled"] for x in z["controls"])
  assert a["sourceRest"]==before["passive"]["sourceRest"] and all(a["tiles"][k]["uuid"]==before["passive"]["tiles"][k]["uuid"] for k in "ABCD")
 draws=[x for x in final["underlying"] if x["sequence"]>anchor["sequence"]];assert all(x["raw"]==external and x["sourceVisible"] and x["referenceLabelVisible"] and not x["boardVisible"] and not x["outlinesVisible"] and x["identity"]=="Unknown saved state" for x in draws)
 a=after["passive"];assert final["passive"]["canvasVisible"]==a["canvasVisible"] and final["passive"]["canvasHeld"]==a["canvasHeld"]
 if a["canvasVisible"]:
  assert not after["nativeLost"] and after["canvasHeld"]=="clear" and not after["inert"] and after["aria"] is None and after["computed"]=="visible" and draws and any(x["returned"] is True and x["after"]["sequence"] in {d["sequence"] for d in draws} and x["before"]["canvasHeld"] for x in after["boundary"])
  e["outcome"]="successful visible neutral static reference only"
 else:
  assert a["canvasHeld"] and after["inert"] and after["aria"]=="true" and after["computed"]=="hidden"
  if after["nativeLost"]:assert not draws and after["sequence"]==anchor["sequence"]
  e["outcome"]="honest held no scene"
 e["firstPublicGetter"]=unknown(p,held=not a["canvasVisible"]);e["afterGetter"]=neutral_passive(p);save(name+"-neutral.json",e);assert e["afterGetter"]["raw"]==external and e["afterGetter"]["writes"]==e["afterGetter"]["attempts"]==0 and e["afterGetter"]["held"]==[];return e
def replacement_observer(p,success):
 p.evaluate("""([k,success])=>{window.qaReplacement=null;window.qaReplacementNext=null;const take=()=>({codes:(()=>{const r=qaPeek(k);return r===null?null:Array.from({length:r.length},(_,i)=>r.charCodeAt(i))})(),writes:qaWrites,attempts:qaAttempts,sequence:qaRenderSeq,ordered:qaOrderedCallbacks,event:document.querySelector('#event').textContent,passive:qaPassive()});const ob=new MutationObserver(()=>{if(document.querySelector('#event').textContent.includes(success)){ob.disconnect();qaReplacement=take();requestAnimationFrame(()=>qaReplacementNext=take())}});ob.observe(document.querySelector('#event'),{childList:true,subtree:true,characterData:true})}""",[key,success])
def import_fixture(p,n,answer=True,kind="json",new=False):
 prior=codes(p);w=writes(p);b=p.evaluate("qaPassive()");ordered=p.evaluate("qaOrderedCallbacks");success="Damaged record repaired after explicit validation." if kind=="repair" else "New original geometric badge review started." if new else "Exact original-input session restored after consent."
 replacement_observer(p,success)
 if new:p.locator("#new-btn").click();decide(p,answer)
 else:upload(p,"fixture-"+n+".json",kind=kind,answer=answer)
 message(p,success);p.wait_for_function("qaReplacement!==null&&qaReplacementNext!==null");now=p.evaluate("qaReplacement");later=p.evaluate("qaReplacementNext");expected=fixtures[n]["raw"]
 row=dict(fixture=n,kind=kind,new=new,priorCodes=prior,writesBefore=w,before=b,immediate=now,nextRAF=later,orderedBefore=ordered);replacements.append(row);save("replacements.json",replacements)
 assert now["codes"]==later["codes"]==list(map(ord,expected)) and now["writes"]==later["writes"]==w+1 and now["ordered"]==later["ordered"]==ordered and now["passive"]["sourceUUID"]==later["passive"]["sourceUUID"]==b["sourceUUID"]
 for i,k in enumerate("ABCD"):
  a=now["passive"]["tiles"][k];z=later["passive"]["tiles"][k];assert a["uuid"]==z["uuid"]==b["tiles"][k]["uuid"] and a["position"]==z["position"] and math.dist(a["position"],expected_center(json.loads(expected)["state"]["card"],i))<1e-10
  oa=now["passive"]["outlines"][k];oz=later["passive"]["outlines"][k];assert oa["uuid"]==oz["uuid"]==b["outlines"][k]["uuid"] and oa["visible"] and oz["visible"] and oa["position"]==a["position"] and oz["position"]==z["position"]
 assert raw(p)==expected and p.evaluate("countessInspection.receipt()") is None and not p.evaluate("countessInspection.busy()");row["current"]=raw(p);row["actualCanonical"]=metric_data(p);save("replacements.json",replacements);step("trusted exact replacement "+n)
def loss(p):
 p.evaluate("()=>{qaGL=[];window.qaLoss=document.querySelector('#instrument').getContext('webgl2').getExtension('WEBGL_lose_context');if(!qaLoss)throw Error('Native context-loss extension unavailable');qaLoss.loseContext()}");p.wait_for_function("document.querySelector('#instrument').getContext('webgl2').isContextLost()&&qaGL.some(e=>e.trusted&&e.type==='webglcontextlost'&&e.lost)");lease_free(p)
def restore(p,known=True):
 p.evaluate("qaLoss.restoreContext()");p.wait_for_function("!document.querySelector('#instrument').getContext('webgl2').isContextLost()&&qaGL.some(e=>e.trusted&&e.type==='webglcontextrestored'&&!e.lost)");settle(p);assert p.evaluate("qaGL")==[{"type":"webglcontextlost","trusted":True,"lost":True},{"type":"webglcontextrestored","trusted":True,"lost":False}]
 if known:p.wait_for_function("countessInspection.writable()&&document.querySelector('#instrument').dataset.unrecoveredGraphics==='clear'")
def native_source_headers(h):
 if not h:return False
 z=dict(h["headers"])
 return h["url"]==base+SOLVER_PATH and h["status"]==200 and h["ok"] is True and h["type"]=="basic" and h["redirected"] is False and h["cache"]=="no-store, max-age=0" and h["contentType"]==MIMES[SOLVER_PATH] and h["contentEncoding"] is None and h["contentLength"]==str(SOLVER_BYTES) and h["location"] is None and all(h[k]==z.get(v) for k,v in (("cache","cache-control"),("contentType","content-type"),("contentEncoding","content-encoding"),("contentLength","content-length"),("location","location")))
def held_body_valid(h,stage):
 if not h:return False
 common=(native_source_headers(h) and native_source_headers(h["afterNativeHeaders"]) and h["headers"]==h["afterNativeHeaders"]["headers"] and h["url"]==base+"/equipment/07-07/count-board.mjs" and h["status"]==200 and h["cache"]=="no-store, max-age=0" and h["nativeResponse"] is True and h["nativeMethod"] is True and h["prototypeUnchanged"] is True and h["returnedSameResponse"] is True and h["invocations"]==1 and h["receiverSame"] is True and h["argsLength"]==0 and h["bodyUsedBefore"] is False and h["bodyUsedAfter"] is True and h["nativeCompleted"] is True and h["nativeArrayBuffer"] is True and h["bytes"]==1903 and h["sha256"]=="c5591be58e36e1a237c82d7e2e5245c2bf5ad517a857972a45633c7c97609a97")
 held=(h["releaseRequested"] is False and h["returned"] is False and h["returnedSameBuffer"] is False and h["appDigestCalls"]==0 and h["appDigestSameBuffer"] is False and h["appDigestAfterRelease"] is False and h["appDigestAlgorithm"] is None)
 released=(h["releaseRequested"] is True and h["returned"] is True and h["returnedSameBuffer"] is True and h["appDigestCalls"]==1 and h["appDigestSameBuffer"] is True and h["appDigestAfterRelease"] is True and h["appDigestAlgorithm"]=="SHA-256")
 optional=(h["releaseRequested"] is True and h["returnedSameBuffer"]==h["returned"] and (released or h["appDigestCalls"]==0 and h["appDigestSameBuffer"] is False and h["appDigestAfterRelease"] is False and h["appDigestAlgorithm"] is None))
 return common and {"held":held,"released":released,"optional":optional}[stage]
def early(p,peerpage,kind,gate):
 old=raw(p);assert old==fixtures["next-touch"]["raw"];p.wait_for_function("qaFontWait" if gate=="font" else "qaSourceWait")
 label=page_labels[p];f=label+"-held-body-network.json";net=ensure_station_network(p,label,want_blob=gate=="font",gate=label,receipt_name=f);extra={"heldBodyNetwork":net["receiptName"]}
 if gate=="source":
  beforeBody=p.evaluate("""async k=>({body:qaSourceBody,raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,reads:qaReads,draws:qaRenderSeq,controller:typeof countessInspection,blobs:qaBlobs.length,held:(await navigator.locks.query()).held.filter(l=>l.name===k)})""",key)
  extra=dict(heldBodyNetwork=f,heldBodyBefore=beforeBody);save(label+"-held-body-before.json",beforeBody);assert held_body_valid(beforeBody["body"],"held") and beforeBody["raw"]==old and beforeBody["writes"]==beforeBody["attempts"]==beforeBody["reads"]==beforeBody["draws"]==beforeBody["blobs"]==0 and beforeBody["controller"]=="undefined" and not beforeBody["held"],beforeBody
 if kind=="B-A":raw_set(peerpage,fixtures["next-back"]["raw"]);p.wait_for_function("qaStoreEvents.some(e=>e.relevant&&e.newValue!==null)");raw_set(peerpage,old)
 elif kind=="clear-A":peerpage.evaluate("qaExternalClear()");p.wait_for_function("qaStoreEvents.some(e=>e.relevant&&e.key===null)");raw_set(peerpage,old)
 else:peerpage.evaluate("k=>qaExternalRemove(k)",key);p.wait_for_function("k=>qaStoreEvents.some(e=>e.relevant&&e.key===k&&e.newValue===null)",arg=key);raw_set(peerpage,old)
 p.wait_for_function("qaStoreEvents.filter(e=>e.relevant).length>=2")
 if gate=="source":
  h=p.evaluate("qaSourceBody");extra["heldBodyBeforeRelease"]=h;save(page_labels[p]+"-held-body-before-release.json",h);assert held_body_valid(h,"held"),h
 p.evaluate("qaFontRelease()" if gate=="font" else "qaSourceResume()")
 p.wait_for_function("document.querySelector('#authority').textContent.includes('Startup interrupted')")
 receipt=p.evaluate("""async k=>({raw:qaPeek(k),writes:qaWrites,reads:qaReads,events:qaStoreEvents,draws:qaRenderSeq,controller:typeof countessInspection,canvas:document.querySelector('#instrument').dataset.unrecoveredGraphics,identity:document.querySelector('#fixture').textContent,held:(await navigator.locks.query()).held.filter(l=>l.name===k)})""",key)
 assert receipt["raw"]==old and receipt["writes"]==0 and receipt["draws"]==0 and receipt["controller"]=="undefined" and receipt["canvas"]=="held" and receipt["identity"]=="Unknown saved state" and not receipt["held"] and len([e for e in receipt["events"] if e["relevant"] and e["trusted"]])>=2 and receipt["reads"]==(1 if gate=="font" else 0),receipt
 relevant=[x for x in receipt["events"] if x["relevant"] and x["trusted"]];assert len(relevant)==2 and relevant[0]["oldValue"]==(None if kind=="clear-A" else list(map(ord,old))) and relevant[1]["newValue"]==list(map(ord,old)) and relevant[0]["area"]==relevant[1]["area"]=="local"
 if kind=="B-A":assert relevant[0]["key"]==relevant[1]["key"]==key and relevant[0]["newValue"]==relevant[1]["oldValue"]==list(map(ord,fixtures["next-back"]["raw"]))
 elif kind=="clear-A":assert relevant[0]["key"] is None and relevant[0]["oldValue"] is None and relevant[0]["newValue"] is None and relevant[1]["key"]==key and relevant[1]["oldValue"] is None
 else:assert relevant[0]["key"]==relevant[1]["key"]==key and relevant[0]["newValue"] is None and relevant[1]["oldValue"] is None
 if gate=="source":
  afterBody=p.evaluate("()=>({body:qaSourceBody,blobs:qaBlobs.length,fetches:qaSourceFetches})");extra["heldBodyAfter"]=afterBody;save(page_labels[p]+"-held-body-after.json",afterBody);assert held_body_valid(afterBody["body"],"released") and afterBody["blobs"]==0 and afterBody["fetches"]==1,afterBody
 peers.append(dict(name="early-"+gate+"-"+kind,receipt=receipt,**extra));save("peers.json",peers);shot(p,"early-"+gate+"-"+kind);step("real early captured native storage "+gate+" "+kind)
def departure_state(p,gate):
 return p.evaluate("""async ([k,gate])=>({gate,origin:location.origin,url:location.href,raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,reads:qaReads,draws:qaRenderSeq,controller:typeof countessInspection,sourceWait:qaSourceWait,sourceResume:typeof qaSourceResume,heldSourceBody:qaSourceBody,moduleBlobs:qaBlobs.length,fontWait:qaFontWait,fontReleased:qaFontReleased,lockEntered:qaLockEntered,lockPassed:qaLockPassed,lockResume:typeof qaLockResume,fileWaiting:qaFileWaiting,fileResume:typeof qaFileResume,canvas:document.querySelector('#instrument').dataset.unrecoveredGraphics,visible:getComputedStyle(document.querySelector('#instrument')).visibility==='visible',authority:document.querySelector('#authority').textContent,identity:document.querySelector('#fixture').textContent,scene:qaPassive(),held:(await navigator.locks.query()).held.filter(l=>l.name===k).map(l=>({name:l.name,mode:l.mode}))})""",[key,gate])
def depart(p,gate):
 # Genuine navigation with a deliberately pending named *application* gate.
 # No global idle, timeout relaxation, product getter, or forced release.
 label=page_labels[p];preNet=ensure_station_network(p,label,want_blob=gate!="source",gate=gate,receipt_name="departure-"+gate+"-station-network.json");other=peer(p.context,"departure-peer-"+gate)
 before=departure_state(p,gate)
 readyCheck={"source":before["sourceWait"] and before["sourceResume"]=="function" and held_body_valid(before["heldSourceBody"],"held") and before["moduleBlobs"]==0 and before["controller"]=="undefined" and before["reads"]==0 and before["draws"]==0 and before["scene"] is None,"font":before["fontWait"] and not before["fontReleased"] and before["controller"]=="undefined" and before["reads"]==1 and before["draws"]==0 and before["scene"] is None,"lock":before["lockEntered"]==1 and before["lockPassed"]==0 and before["lockResume"]=="function" and before["controller"]=="undefined","file":before["fileWaiting"]==1 and before["fileResume"]=="function" and before["controller"]=="object" and before["scene"] is not None and before["scene"]["sourceVisible"] and before["scene"]["boardVisible"]}[gate]
 otherBefore=dict(origin=other.evaluate("location.origin"),raw=raw(other),writes=writes(other),held=other.evaluate("async k=>(await navigator.locks.query()).held.filter(l=>l.name===k).map(l=>({name:l.name,mode:l.mode}))",key),available=probe(other))
 old=before["raw"];w=before["writes"];rr=dict(gate=gate,before=before,peerBefore=otherBefore,namedReady=readyCheck,preNetwork=preNet["receiptName"],peerNetwork="departure-peer-"+gate+"-network.json",complete=False);departures.append(rr);save("departures.json",departures)
 assert readyCheck and old==fixtures["next-touch"]["raw"] and w==before["attempts"]==otherBefore["writes"]==0 and otherBefore["raw"]==old and before["origin"]==otherBefore["origin"]==base and before["url"]==url and before["held"]==otherBefore["held"] and len(before["held"])==int(gate in ("lock","file")) and otherBefore["available"]==(gate in ("source","font")),rr
 assert before["canvas"]==("clear" if gate=="file" else "held"),rr
 # Native capture and later listener receipts retain actual observed phase; capture may already be held.
 # The separate passive pre-navigation receipt is the proven earlier state. Release only matching held promise.
 p.evaluate("""([k,gate])=>{const take=e=>({trusted:e.isTrusted,correct:e.target===window||e.target===document,persisted:e.persisted,gate,raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,reads:qaReads,draws:qaRenderSeq,controller:typeof countessInspection,sourceWait:qaSourceWait,heldSourceBody:qaSourceBody,moduleBlobs:qaBlobs.length,fontWait:qaFontWait,lockEntered:qaLockEntered,lockPassed:qaLockPassed,fileWaiting:qaFileWaiting,canvas:document.querySelector('#instrument').dataset.unrecoveredGraphics,visible:getComputedStyle(document.querySelector('#instrument')).visibility==='visible',authority:document.querySelector('#authority').textContent,identity:document.querySelector('#fixture').textContent,scene:qaPassive(),journalRows:document.querySelector('#journal').children.length,chart:document.querySelector('#geometry-status').textContent,exportDisabled:document.querySelector('#export').disabled,resultDisabled:document.querySelector('#export-diagnostic').disabled});window.addEventListener('pagehide',e=>qaNativeSession.setItem('qa-depart-before',JSON.stringify(take(e))),{capture:true,once:true});window.addEventListener('pagehide',e=>{qaNativeSession.setItem('qa-depart',JSON.stringify(take(e)));if(gate==='font')qaFontRelease();if(gate==='source')qaSourceResume();if(gate==='lock')qaLockResume();if(gate==='file')qaFileResume();queueMicrotask(()=>qaNativeSession.setItem('qa-depart-microtask',JSON.stringify(take(e))));},{once:true})}""",[key,gate])
 capture_blobs(p,"before-pagehide")
 p.goto(base+"/qa-peer.html",wait_until="domcontentloaded")
 pre=p.evaluate("JSON.parse(qaNativeSession.getItem('qa-depart-before'))");r=p.evaluate("JSON.parse(qaNativeSession.getItem('qa-depart'))");micro=p.evaluate("JSON.parse(qaNativeSession.getItem('qa-depart-microtask'))")
 rr.update(nativeBefore=pre,nativeAfter=r,microtask=micro,postRaw=raw(p),postWrites=writes(p));save("departures.json",departures)
 assert pre and r and pre["trusted"] and pre["correct"] and r["trusted"] and r["correct"] and r["raw"]==pre["raw"]==old and r["writes"]==pre["writes"]==w and r["attempts"]==pre["attempts"]==0 and r["draws"]==pre["draws"] and r["canvas"]=="held" and not r["visible"] and r["identity"]=="Unknown saved state" and "Page departed" in r["authority"] and r["journalRows"]==0 and "No recovered geometric card." in r["chart"] and r["exportDisabled"] and r["resultDisabled"] and raw(p)==old,rr
 assert {"source":r["sourceWait"],"font":r["fontWait"],"lock":r["lockEntered"]==1 and r["lockPassed"]==0,"file":r["fileWaiting"]==1}[gate]
 if r["scene"] is not None:assert not r["scene"]["boardVisible"] and not r["scene"]["outlinesVisible"] and not r["scene"]["canvasVisible"] and r["scene"]["sourceUUID"]==pre["scene"]["sourceUUID"]
 if micro:assert micro["raw"]==old and micro["writes"]==w and micro["attempts"]==0 and micro["canvas"]=="held" and micro["draws"]==r["draws"]
 if gate=="source":
  assert held_body_valid(pre["heldSourceBody"],"held") and held_body_valid(r["heldSourceBody"],"held") and pre["moduleBlobs"]==r["moduleBlobs"]==0 and pre["reads"]==r["reads"]==0 and pre["controller"]==r["controller"]=="undefined"
  if micro:assert held_body_valid(micro["heldSourceBody"],"optional") and micro["moduleBlobs"]==0 and micro["reads"]==0 and micro["controller"]=="undefined"
 postNet=collect_network(p,label,{"/qa-peer.html":"document"},"departure-"+gate+"-post-network.json",gate,peer_only=True)
 lease_free(p);lease_free(other);post=dict(raw=raw(other),writes=writes(other),available=probe(other),navigationAvailable=probe(p),origin=other.evaluate("location.origin"));rr.update(postNetwork="departure-"+gate+"-post-network.json",peerAfter=post);save("departures.json",departures)
 assert post["raw"]==old and post["writes"]==0 and post["available"] and post["navigationAvailable"] and post["origin"]==base
 rr["complete"]=True;save("departures.json",departures);other.close()
 peers.append(dict(name="genuine-native-pagehide-"+gate,receipt=r,microtask=micro,departure=preNet["receiptName"],lateContinuationClaim=False,explanation="Actual pending callback released at native pagehide. The departed document is not observed later; persisted flag retained, no claim of later resumed execution. Separate exact dual-runtime extracted app test proves late return guard."));save("peers.json",peers);step("native pagehide "+gate)

def run(browser):
 c=ctx(browser,stored=fixtures["initial"]["raw"]);p=page_new(c,"operator");assert p.evaluate("countessInspection.writable()") and raw(p)==fixtures["initial"]["raw"] and writes(p)==0
 record(p,"initial","initial");p.wait_for_function("Array.from(document.querySelectorAll('.source-plates img')).every(i=>i.complete&&i.naturalWidth>0)");refs=p.locator(".source-plates img").evaluate_all("imgs=>imgs.map(i=>({complete:i.complete,width:i.naturalWidth,height:i.naturalHeight,src:i.src,caption:i.nextElementSibling.textContent}))");assert len(refs)==2 and all(x["complete"] and x["width"]>0 and x["height"]>0 for x in refs);save("source-plates.json",refs)
 for t in ("dark","light"):
  theme(p,t);viewport(p,"desktop-"+t+"-isolated");pattern_shot(p,"desktop-"+t+"-isolated")
  for n in POSES:metric(p,n,t,"isolated")
 # Same fixed source comparator and original source positions are separately truthful.
 pose(p,"donor");q=metric_data(p);expected=[[.219,.0618,.021],[.289,.0618,.021],[.219,.0618,.069],[.289,.0618,.069]]
 for i,k in enumerate("ABCD"):assert math.dist(q["source"]["tiles"][k]["local"],expected[i])<1e-6
 assert q["source"]["board"]["visible"] and q["source"]["cabinet"]["visible"]
 pose(p,"archivedFront");z=metric_data(p);assert z["historical"]["body"]["visible"] and not z["sourceRoot"]["visible"] # historical rigid scale proven in source regression; metric independently measures bounds
 assert math.dist([z["historical"]["sourceBounds"][1][i]-z["historical"]["sourceBounds"][0][i] for i in range(3)],[z["historical"]["body"]["bounds"][1][i]-z["historical"]["body"]["bounds"][0][i] for i in range(3)])<1e-9
 save("donor-archive.json",dict(donor=q,archive=z));step("actual direct and dormant source comparator separately")
 pose(p,"front");pointer(p,[0,.13,.085],"Countess_closed_outer_case")
 # Real robust interior targets computed from exact original mesh bounds, all passive.
 pose(p,"display");pointer(p,[-.00400000019,.22069999576,-.01400000043],"Countess_blank_display")
 pose(p,"slot");pointer(p,[.05799999833,.16899999976,.08179999888],"Countess_sealed_slot_impression")
 pose(p,"rear");pointer(p,[.03799999878,.11699999869,-.08572000265],"Countess_rear_static_detail.004")
 pose(p,"boardTop");pointer(p,[expected_center("isolated",0)[0],.0623,expected_center("isolated",0)[2]],NODES[0]);pointer(p,[expected_center("isolated",0)[0],.06238,expected_center("isolated",0)[2]+.00685],NODES[0]);pointer(p,[.254,.0615,.045],"Offline_count_plate","next",slow=True);record(p,"plate-touch","next-touch")
 for t in ("light","dark"):
  theme(p,t);viewport(p,"desktop-"+t+"-touching");pattern_shot(p,"desktop-"+t+"-touching")
  for n in ("overview","board","boardTop"):metric(p,n,t,"touching")
 pose(p,"boardTop");pointer(p,[expected_center("touching",0)[0],.0623,expected_center("touching",0)[2]],NODES[0]);pointer(p,[expected_center("touching",0)[0],.06238,expected_center("touching",0)[2]+.00685],NODES[0]);pointer(p,[.254,.0615,.045],"Offline_count_plate","next");record(p,"plate-back","next-back")
 act(p,card="touching");record(p,"keyboard-card")
 old=raw(p);w=writes(p);diag=p.evaluate("JSON.stringify(countessInspection.diagnostic())")
 assert download(p,"#archive-original","original-archive.json")=="original-countess-geometric-example.json" and (out/"original-archive.json").read_bytes()==(dist/"equipment/07-07/example-count.json").read_bytes()
 assert download(p,"#export","current-session.json")=="countess-input-session.json" and (out/"current-session.json").read_text()==old
 assert download(p,"#export-diagnostic","current-diagnostic.json")=="countess-geometric-review-diagnostic.json" and (out/"current-diagnostic.json").read_text()==diag and raw(p)==old and writes(p)==w
 exports.append(dict(raw=old,diagnostic=diag,archiveSHA=sha((out/"original-archive.json").read_bytes()),inputSHA=sha((out/"current-session.json").read_bytes()),diagSHA=sha((out/"current-diagnostic.json").read_bytes()),writes=w));save("exports.json",exports);step("actual exact archive, current input and separate diagnostic downloads")
 close_station(p);p=page_new(c,"reload");assert raw(p)==old and writes(p)==0 and p.evaluate("countessInspection.writable()");record(p,"reload");close_station(p);c.close()
 # Native missing raw is distinct from denial: valid initial inspection/export, no auto-write.
 c=ctx(browser);p=page_new(c,"fresh-empty");assert raw(p) is None and writes(p)==0 and p.evaluate("countessInspection.writable()&&countessInspection.canExport()") and snapshot(p)==json.loads(fixtures["initial"]["raw"])
 assert download(p,"#export","fresh-empty-initial.json")=="countess-input-session.json" and (out/"fresh-empty-initial.json").read_text()==fixtures["initial"]["raw"] and raw(p) is None and writes(p)==0
 act(p);record(p,"fresh-first","next-touch");close_station(p);c.close()
 # Real narrow screen and actual current chart/table/glyph native view in both states.
 c=ctx(browser,viewport={"width":390,"height":844},stored=fixtures["initial"]["raw"]);p=page_new(c,"narrow");record(p,"narrow-initial","initial")
 for t in ("dark","light"):theme(p,t);viewport(p,"narrow-"+t+"-isolated");pattern_shot(p,"narrow-"+t+"-isolated");shot(p,"narrow-"+t+"-source-isolated","#instrument");narrow_contrast(p,t,"isolated")
 act(p);record(p,"narrow-touching","next-touch")
 for t in ("light","dark"):theme(p,t);viewport(p,"narrow-"+t+"-touching");pattern_shot(p,"narrow-"+t+"-touching");shot(p,"narrow-"+t+"-source-touching","#instrument");narrow_contrast(p,t,"touching")
 close_station(p);c.close()
 # Actual native chooser, cancellation, unsupported file, exact consent/replace.
 c=ctx(browser,stored=fixtures["next-touch"]["raw"]);p=page_new(c,"file-import");old=raw(p);(out/"duplicate.json").write_text(old);(out/"bom.json").write_bytes(b"\xef\xbb\xbf"+fixtures["next-back"]["raw"].encode());(out/"invalid-utf8.json").write_bytes(b"\xff\xfe\x00");(out/"tampered.json").write_text(fixtures["next-back"]["raw"]+" ")
 upload(p,"fixture-next-back.json",answer="escape");message(p,"Replacement canceled");assert raw(p)==old and writes(p)==0
 upload(p,"fixture-next-back.json",synthetic=True);settle(p);assert raw(p)==old and writes(p)==0 and not p.locator("#replacement-consent").is_visible()
 for n in ("duplicate.json","bom.json","invalid-utf8.json","tampered.json"):
  prior=p.locator("#event").inner_text();upload(p,n);p.wait_for_function("v=>document.querySelector('#event').textContent!==v&&document.querySelector('#event').textContent.includes('Input refused')",arg=prior);assert raw(p)==old and writes(p)==0 and not p.locator("#replacement-consent").is_visible()
 import_fixture(p,"next-back",answer="keyboard");record(p,"file-restored","next-back")
 import_fixture(p,"initial",new=True);record(p,"new-initial","initial");close_station(p);c.close()
 c=ctx(browser,stored=fixtures["cap127"]["raw"]);p=page_new(c,"cap");assert len(snapshot(p)["journal"])==127 and p.locator("#next").is_enabled() and p.locator("#new-btn").is_enabled();act(p);assert len(snapshot(p)["journal"])==128 and not p.locator("#next").is_enabled() and not p.locator("#card").is_enabled() and p.locator("#new-btn").is_enabled();record(p,"cap-terminal","cap128");shot(p,"cap-terminal")
 import_fixture(p,"initial",new=True);record(p,"cap-new","initial");close_station(p);c.close()
 # Actual original shared viewer callbacks, healthy owner/reader and controlled real stale peer.
 c=ctx(browser,stored=fixtures["next-touch"]["raw"]);p=page_new(c,"theme-owner");assert p.evaluate("countessInspection.writable()");pose(p,"overview");theme_callback(p,"light")
 ro=page_new(c,"theme-reader");assert not ro.evaluate("countessInspection.writable()") and raw(ro)==raw(p);theme_callback(ro,"light",read_only=True);close_station(ro)
 other=peer(c,"theme-stale-peer");stale_callback(p,other,fixtures["next-back"]["raw"]);assert raw(other)==fixtures["next-back"]["raw"];other.close();close_station(p);c.close()
 # Actual genuine and synthetic GL. No state-dependent display after native clear or suppressed peer during loss.
 c=ctx(browser,stored=fixtures["next-touch"]["raw"]);p=page_new(c,"gl");old=raw(p);ids=body_ids(metric_data(p));p.evaluate("()=>{let c=document.querySelector('#instrument');c.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));c.dispatchEvent(new Event('webglcontextrestored'))}")
 synthetic=p.evaluate("qaGL");assert len(synthetic)==2 and all(not x["trusted"] and not x["lost"] for x in synthetic) and p.evaluate("countessInspection.writable()") and not probe(p) and raw(p)==old and writes(p)==0
 loss(p);before=p.evaluate("qaPassive()");assert before["canvasHeld"] and not before["canvasVisible"] and not p.evaluate("countessInspection.writable()") and raw(p)==old and writes(p)==0;shot(p,"native-gl-held")
 restore(p);assert body_ids(metric_data(p))==ids and raw(p)==old and writes(p)==0;record(p,"gl-restored","next-touch")
 other=peer(c,"gl-clear-peer");loss(p);other.evaluate("qaExternalClear()");p.wait_for_function("qaStoreEvents.some(e=>e.trusted&&e.relevant&&e.key===null)");pre=p.evaluate("qaPassive()");assert pre["canvasHeld"] and not pre["canvasVisible"] and not pre["boardVisible"] and not pre["outlinesVisible"];q=unknown(p);assert raw(p) is None and writes(p)==0;shot(p,"native-gl-clear-unknown");restore(p,False);after=unknown(p,held=False)
 contexts.append(dict(name="native-loss-restore-clear",synthetic=synthetic,firstHeld=before,beforeGetter=pre,events=p.evaluate("qaGL"),unknown=q,after=after));save("contexts.json",contexts);other.close();close_station(p);c.close()
 c=ctx(browser,stored=fixtures["next-touch"]["raw"]);p=page_new(c,"gl-peer-held");other=peer(c,"gl-held-peer");loss(p);p.evaluate("qaSuppress=true");external=fixtures["next-back"]["raw"];raw_set(other,external);p.wait_for_function("qaStoreEvents.some(e=>e.relevant&&e.suppressed)");pre=p.evaluate("qaPassive()");q=unknown(p);assert raw(p)==external and writes(p)==0 and pre["canvasHeld"] and not pre["canvasVisible"] and not q["passive"]["boardVisible"];shot(p,"native-gl-peer-before-restore");restore(p,False);q2=unknown(p,held=False);assert raw(p)==external and writes(p)==0;lease_free(p)
 contexts.append(dict(name="native-loss-held-peer-getter-before-restore",pre=pre,unknown=q,after=q2,events=p.evaluate("qaGL")));save("contexts.json",contexts);other.close();close_station(p);c.close()
 # Trusted stale modal consent; only exact healthy neutral draw may be revealed.
 c=ctx(browser,stored=fixtures["next-touch"]["raw"]);p=page_new(c,"consent-stale");other=peer(c,"consent-peer");settle(p);p.evaluate("qaInstallBoundary()");p.evaluate("qaResetTheme()");before=neutral_passive(p);p.evaluate("qaSuppress=true");upload(p,"fixture-card-touch.json");wait_consent(p)
 external=fixtures["next-back"]["raw"];raw_set(other,external);p.wait_for_function("qaStoreEvents.some(e=>e.suppressed&&e.relevant)");drift=neutral_passive(p);save("stale-consent-pre.json",dict(before=before,drift=drift,peerRaw=raw(other)))
 p.evaluate("""k=>{window.qaNeutralConfirm=null;document.addEventListener('click',function h(e){if(e.target.id!=='replacement-confirm')return;document.removeEventListener('click',h,true);qaNeutralConfirm={trusted:e.isTrusted,target:e.target.id,raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,sequence:qaRenderSeq}},true)}""",key);decide(p,True);e=neutral_explicit(p,"stale-consent",before,drift,external);assert raw(other)==external
 peers.append(dict(name="stale-consent",unknown=e["firstPublicGetter"],raw=raw(p),neutralReceipt="stale-consent-neutral.json",peerRaw=raw(other)));other.close();close_station(p);c.close()
 # Current getters, quota, and denied reads hold strictly; no synthetic current state.
 c=ctx(browser,stored=fixtures["next-touch"]["raw"]);p=page_new(c,"active-denied");p.evaluate("qaDeny=true");q=unknown(p);assert raw(p)==fixtures["next-touch"]["raw"] and writes(p)==0;lease_free(p);authority_cases.append(dict(name="active-denied",raw=raw(p),counts=counts(p),unknown=q));shot(p,"active-denied");close_station(p)
 p=page_new(c,"quota");p.evaluate("qaQuota=true");p.locator("#next").click();wait(p);q=unknown(p);assert raw(p)==fixtures["next-touch"]["raw"] and writes(p)==0 and counts(p)["attempts"]==1;lease_free(p);authority_cases.append(dict(name="quota-denied",raw=raw(p),counts=counts(p),unknown=q));shot(p,"quota-denied");close_station(p)
 p=page_new(c,"held-notify");other=peer(c,"held-getter-peer");p.evaluate("qaSuppress=true");raw_set(other,fixtures["next-back"]["raw"]);p.wait_for_function("qaStoreEvents.some(e=>e.suppressed&&e.relevant)");pre=p.evaluate("qaPassive()");assert pre["boardVisible"] and pre["canvasVisible"];q=unknown(p);lease_free(p);assert raw(p)==fixtures["next-back"]["raw"] and writes(p)==0;peers.append(dict(name="getter-before-notification",before=pre,unknown=q));shot(p,"held-notify-unknown");other.close();close_station(p);c.close()
 c=ctx(browser,deny=True,stored=fixtures["next-touch"]["raw"]);p=page_new(c,"startup-denied",False);p.wait_for_function("typeof countessInspection!=='undefined'");q=unknown(p,held=False);assert raw(p)==fixtures["next-touch"]["raw"] and writes(p)==0;authority_cases.append(dict(name="startup-denied",raw=raw(p),counts=counts(p),unknown=q));shot(p,"startup-denied");close_station(p);c.close()
 # Malformed UTF16 can never cross the driver as a string; numeric receipts only.
 c=ctx(browser,stored=fixtures["next-touch"]["raw"]);p=page_new(c,"seed-malformed");malformed=[120,0,55296,13,10,56320];p.evaluate("([k,cs])=>{qaExternalSet(k,String.fromCharCode(...cs));return true}",[key,malformed]);assert codes(p)==malformed;close_station(p)
 p=page_new(c,"malformed",False);p.wait_for_function("typeof countessInspection!=='undefined'");assert codes(p)==malformed and p.evaluate("countessInspection.canRepair()");q=unknown(p,held=False,damaged=True)
 assert download(p,"#export","forensic.bin")=="countess-damaged.utf16le.bin" and (out/"forensic.bin").read_bytes()==b"".join(x.to_bytes(2,"little") for x in malformed) and codes(p)==malformed and writes(p)==0;authority_cases.append(dict(name="malformed-forensic",codes=codes(p),counts=counts(p),sha256=sha((out/"forensic.bin").read_bytes()),unknown=q));shot(p,"forensic");import_fixture(p,"next-back",kind="repair");record(p,"repaired","next-back");close_station(p);c.close()
 # Genuine early relevant native local events with actual held source/font.
 for gate in ("font","source"):
  for kind in ("B-A","clear-A","remove-A"):
   c=ctx(browser,stored=fixtures["next-touch"]["raw"],font=gate=="font",source_hold=gate=="source");p=page_new(c,"early-"+gate+"-"+kind,False);p.wait_for_function("qaFontWait" if gate=="font" else "qaSourceWait");ensure_station_network(p,page_labels[p],want_blob=gate=="font",gate=page_labels[p],receipt_name=page_labels[p]+"-held-body-network.json");other=peer(c,"early-"+gate+"-"+kind+"-peer");early(p,other,kind,gate);other.close();b=capture_blobs(p,"early-close");assert len(b["module"])==int(gate=="font");p.close();c.close()
 # Exact captured session-v-local identities; unrelated/synthetic wrong target inert.
 c=ctx(browser,stored=fixtures["next-touch"]["raw"],font=True);p=page_new(c,"area-identities",False);p.wait_for_function("qaFontWait");ensure_station_network(p,"area-identities");p.evaluate("""()=>{qaDenyAccessor=true;const f=document.createElement('iframe');f.src='/qa-peer.html';f.id='native-peer-frame';document.body.append(f)}""");p.locator("#native-peer-frame").wait_for()
 p.wait_for_function("document.querySelector('#native-peer-frame').contentDocument?.readyState==='complete'");collect_network(p,"area-identities",{"/qa-peer.html":"document"},"area-session-peer-network.json","captured session-area peer",peer_only=True);p.evaluate("k=>document.querySelector('#native-peer-frame').contentWindow.sessionStorage.setItem(k,'foreign session test')",key);p.wait_for_function("qaStoreEvents.some(e=>e.trusted&&e.area==='session'&&e.key==='"+key+"')")
 p.evaluate("""k=>{window.dispatchEvent(new StorageEvent('storage',{key:k,storageArea:qaNativeLocal,newValue:'synthetic'}));document.querySelector('main').dispatchEvent(new Event('pagehide',{bubbles:true}));qaFontRelease()}""",key);wait(p);assert p.evaluate("countessInspection.writable()") and raw(p)==fixtures["next-touch"]["raw"] and writes(p)==0 and p.evaluate("qaDenialReads")==0
 other=peer(c,"captured-local-peer");settle(p);p.evaluate("qaInstallBoundary()");p.evaluate("qaResetTheme()");before=neutral_passive(p);external=fixtures["next-back"]["raw"];raw_set(other,external);p.wait_for_function("qaStoreEvents.some(e=>e.trusted&&e.relevant&&!e.suppressed)");e=neutral_explicit(p,"captured-area-denied-accessor",before,None,external);assert raw(other)==external and p.evaluate("qaDenialReads")==0
 peers.append(dict(name="captured-area-denied-accessor",unknown=e["firstPublicGetter"],events=p.evaluate("qaStoreEvents"),neutralReceipt="captured-area-denied-accessor-neutral.json",peerRaw=raw(other)));other.close();close_station(p);c.close()
 # Genuine pagehide with named held actual native source/font/lock/file.
 for gate in ("source","font","lock","file"):
  c=ctx(browser,stored=fixtures["next-touch"]["raw"],source_hold=gate=="source",font=gate=="font",lock_hold=gate=="lock",file_hold=gate=="file");p=page_new(c,"pagehide-"+gate,ready=gate=="file")
  if gate=="file":upload(p,"fixture-next-back.json");p.wait_for_function("qaFileWaiting===1&&typeof qaFileResume==='function'")
  else:p.wait_for_function({"source":"qaSourceWait","font":"qaFontWait","lock":"qaLockEntered===1&&typeof qaLockResume==='function'"}[gate])
  depart(p,gate);p.close();c.close()
 # Native original actual 200, same-length returned byte poison refused before import.
 c=ctx(browser,poison=True);p=page_new(c,"returned-source-poison",False);p.wait_for_function("document.querySelector('#authority').textContent.includes('Source digest mismatch')");x=p.evaluate("qaSourceReceipts")
 assert len(x)==1 and x[0]["poisoned"] and x[0]["originalLength"]==x[0]["returnedLength"]==SOLVER_BYTES and x[0]["originalSHA"]==SOLVER_SHA and x[0]["originalSHA"]!=x[0]["returnedSHA"] and p.evaluate("typeof countessInspection==='undefined'&&qaSourceFetches===1&&qaBlobs.length===0&&qaWrites===0") and raw(p) is None;shot(p,"returned-source-poison");step("actual same-length source poison denied before execution");close_station(p,expect_blob=False);c.close()
 c=ctx(browser,stored=fixtures["initial"]["raw"],poison_second=True);p=page_new(c,"verified-first-no-second");act(p);record(p,"verified-single-fetch","next-touch");x=p.evaluate("qaSourceReceipts");assert len(x)==1 and x[0]["ordinal"]==1 and not x[0]["poisoned"] and p.evaluate("qaBlobs.length===1&&qaSourceFetches===1");close_station(p);c.close()

passed=False;material_complete=False;browser_version=None
pageerror_paths={"app":"equipment-prototypes/07-07/current/app.mjs","rig":"equipment-prototypes/07-07/current/rig.mjs","sharedViewer":"scripts/viewer-theme.js"}
source_receipt={k:dict(path=v,bytes=len((dist/v).read_bytes()),sha256=sha((dist/v).read_bytes())) for k,v in pageerror_paths.items()}
save("pageerror-source.json",dict(entry=url,source=source_receipt,clock="Host receipt Unix/monotonic nanoseconds; not native exception time.",stack="Actual Playwright exception stack if available; no causal attribution."));save("errors.json",errors)
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=args.chrome,headless=False,args=FLAGS);browser_version=browser.version;run(browser);browser.close()
 assert not errors and not dialogs,(errors,dialogs)
 assert all(x["url"].startswith((base+"/","blob:"+base+"/")) for x in requests),requests
 assert len(metrics_rows)==28 and len({(x["name"],x["theme"],x["card"]) for x in metrics_rows})==28 and len(pointers)==10 and len(motions)==7 and sum(x["controlled"] for x in motions)==1
 assert len(framebuffer_diagnostics)==4 and all(x["complete"] for x in framebuffer_diagnostics) and {(x["card"],x["theme"]) for x in framebuffer_diagnostics}=={(c,t) for c in ("isolated","touching") for t in ("dark","light")}
 assert len(contrast_rows)==16 and len({(x["pose"],x["card"],x["theme"],x["narrow"]) for x in contrast_rows})==16 and len(layouts)==8 and len(charts)==8 and len(theme_proofs)==3 and len(contexts)==2 and len(peers)==13
 assert {x["name"] for x in peers}=={"stale-consent","getter-before-notification","captured-area-denied-accessor",*["early-"+g+"-"+k for g in ("source","font") for k in ("B-A","clear-A","remove-A")],*["genuine-native-pagehide-"+g for g in ("source","font","lock","file")]}
 assert len(raw_rows)==15 and len({x["name"] for x in raw_rows})==15 and len(replacements)==4 and len(files)==10 and len(authority_cases)==4 and len(exports)==1
 assert [x["gate"] for x in departures]==["source","font","lock","file"] and all(x["complete"] for x in departures)
 traffic=[json.loads(x) for x in (out/"responses.jsonl").read_text().splitlines()];resp=[x for x in traffic if x["kind"]=="browser-response"];server=[x for x in traffic if x["kind"]=="http"];assert server and all(x["status"]==200 for x in server) and all(x["status"]==200 for x in resp) and not [x for x in traffic if x["kind"]=="browser-requestfailed"]
 assert all(x["cacheControl"]=="no-store, max-age=0" and not x["fromServiceWorker"] for x in resp if x["url"].startswith(base+"/"))
 assert [x["requestId"] for x in requests]==list(range(1,len(requests)+1)) and len(network_events)==3*len(requests) and all(exact_lifecycle(x["requestId"]) for x in requests)
 # Every actual unique native Request must be covered by one exact native body
 # receipt, including one actual imported solver Blob per successful document.
 receipt_ids=[];orbit_counterparts=0
 for n in network_receipts:
  z=json.loads((out/n["name"]).read_text());assert z["complete"] and not z["pendingIds"] and len(z["bodies"])==len(z["requestIds"])==n["requests"]
  receipt_ids.extend(z["requestIds"]);orbit_counterparts+=sum(b.get("representation")=="pinned-native-BOM-stripped" for b in z["bodies"])
 assert sorted(receipt_ids)==list(range(1,len(requests)+1)),("missing or duplicate native body receipts",len(receipt_ids),len(requests));assert sum(v["qaCounterpart"]=="orbit-native-representation" for v in server)==orbit_counterparts and all(v["qaCounterpart"] in (None,"orbit-native-representation") for v in server)
 module_urls=[]
 for page in blob_pages:
  assert page["fetches"]==len(page["source"])==1 and native_source_headers(page["source"][0])
  assert len(page["module"]) in (0,1)
  for blob in page["module"]:
   module_urls.append(blob["url"]);assert blob["bytes"]==SOLVER_BYTES and blob["sha256"]==SOLVER_SHA and blob["url"].startswith("blob:"+base+"/") and blob["url"] in page["revokes"]
   rr=[x for x in requests if x["url"]==blob["url"]];rs=[x for x in resp if x["url"]==blob["url"]];assert len(rr)==len(rs)==1 and rr[0]["resourceType"]==rs[0]["resourceType"]=="script" and rs[0]["status"]==200 and rr[0]["page"]==rs[0]["page"]==page["page"]
  assert len(page["all"])==len(page["revokes"]) and set(x["url"] for x in page["all"])==set(page["revokes"])
 assert len(blob_pages)==30 and len(module_urls)==len(set(module_urls))==25 and len([x for x in requests if x["url"].startswith("blob:")])==25
 assert len([x for x in requests if x["url"].endswith(SOLVER_PATH)])==len(blob_pages)==30 and len(requests)==736 and len(network_receipts)==51
 # strict matched source-free ambient pixel difference, same camera/model metric.
 by={(x["name"],x["card"],x["theme"]):x for x in metrics_rows}
 for n,card,t in list(by):
  if t!="dark":continue
  d=by[n,card,"dark"];l=by[n,card,"light"];assert d["rect"]==l["rect"] and d["metric"]["camera"]==l["metric"]["camera"] and d["sourceMeshes"]==l["sourceMeshes"] and d["outlineAudit"]["root"]==l["outlineAudit"]["root"] and d["outlineAudit"]["tiles"]==l["outlineAudit"]["tiles"] and d["outlineAudit"]["groups"]==l["outlineAudit"]["groups"]
  dist_px=[math.dist(a,b) for a,b in zip(d["background"]["pixels"],l["background"]["pixels"])]
  if not(len(dist_px)==25 and all(x>40 for x in dist_px)):visual_failures.append(dict(metric=n+"-"+card,node="ambient theme pair",failed=["native theme distance"],distances=dist_px))
  theme_proofs.append(dict(name="ambient-"+n+"-"+card,distances=dist_px))
 material_complete=True;save("visual-failures.json",visual_failures);assert not visual_failures,("Strict final visual-only gate",visual_failures);passed=True
finally:
 for n,v in (("events",events),("screens",screens),("errors",errors),("requests",requests),("console",console),("dialogs",dialogs),("metrics",metrics_rows),("pointers",pointers),("motions",motions),("browser-raw-rows",raw_rows),("native-files",files),("replacements",replacements),("contexts",contexts),("startup",startup),("peers",peers),("layouts",layouts),("charts",charts),("theme-proof",theme_proofs),("blob-pages",blob_pages),("unknown-cases",authority_cases),("visual-failures",visual_failures),("request-lifecycle",network_events),("departures",departures),("network-receipts",network_receipts),("exports",exports),("contrast",contrast_rows),("framebuffer-diagnostics",framebuffer_diagnostics)):save(n+".json",v)
 save("summary.json",dict(passQA=passed,materialComplete=material_complete,visualFailures=len(visual_failures),contrastCases=len(contrast_rows),departureCases=sum(x["complete"] for x in departures),requestLifecycleEvents=len(network_events),pendingRequestIds=[r["requestId"] for r in requests if not any(x["kind"] in ("browser-requestfinished","browser-requestfailed") for x in request_group(r["requestId"]))],scope="Actual standard dist original closed documentary Countess source and disconnected fixed geometric badge cards only. No actual equipment operation, biological specimen/image measurement, clinical/calibrated volume or result, physical/Quest/native Palace or production release.",events=len(events),screens=len(screens),metrics=len(metrics_rows),pointers=len(pointers),motions=len(motions),nativeFiles=len(files),replacements=len(replacements),contexts=len(contexts),peers=len(peers),layouts=len(layouts),charts=len(charts),rawRows=len(raw_rows),themeProofs=len(theme_proofs),blobPages=len(blob_pages),unknownCases=len(authority_cases),networkReceipts=len(network_receipts),errors=errors,dialogs=dialogs,consoleTypes=sorted({x["type"] for x in console}),consoleCount=len(console),browser=browser_version,flags=FLAGS));srv.shutdown()
