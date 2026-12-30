"""One real headful Chromium run of standard-built dist; MSO64B documentary source and original synthetic single-channel witness only."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread,Lock
from urllib.parse import urlsplit
from urllib.request import Request,build_opener,ProxyHandler,HTTPRedirectHandler
import argparse,json,math,hashlib,traceback,struct,time,base64
from PIL import Image,ImageStat,ImageDraw
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser();P.add_argument("--chrome",required=True);P.add_argument("--public",required=True);P.add_argument("--out",required=True);args=P.parse_args()
out=Path(args.out);out.mkdir(parents=True,exist_ok=True);dist=Path(args.public).resolve();key="bts.instrument.09-04.current.v1";entry="/equipment-prototypes/09-04/current/index.html";lock=Lock()
FLAGS=["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--force-device-scale-factor=1"]
def sha(b):return hashlib.sha256(b).hexdigest()
def hs(s):return sha(s.encode()) if s is not None else None
def save(n,o):(out/n).write_text(json.dumps(o,indent=2,ensure_ascii=True,allow_nan=False)+"\n")
http_rows=[]
def prov(o):
 with lock,(out/"responses.jsonl").open("a") as f:
  if o["kind"]=="http":
   o["httpOrdinal"]=len(http_rows)+1;o["receivedUnixNs"]=time.time_ns();http_rows.append(o.copy())
  f.write(json.dumps(o,ensure_ascii=True,allow_nan=False)+"\n")
# Evidence-only server: exact known UTF-8 source routes; raw bytes are unchanged.
# Do not let DevTools guess a legacy single-byte charset, or change bytes,
# source files, product fetch behavior, or any unrelated route MIME type.
FAVICON="/favicon.ico"
FAVICON_MIME="image/vnd.microsoft.icon"
FAVICON_BYTES=2630
FAVICON_SHA="6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5"
ORBIT="/vendor/three/OrbitControls.js"
ORBIT_RAW=(38797,"6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48")
ORBIT_STRIPPED=(38794,"a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991")
CONDITIONAL=("if-match","if-none-match","if-modified-since","if-unmodified-since","if-range","range")
UTF8_TEXT_ROUTES={
 "/equipment-prototypes/09-04/current/index.html":"text/html; charset=utf-8",
 "/qa-peer.html":"text/html; charset=utf-8",
 "/scripts/theme.js?v=3":"text/javascript; charset=utf-8",
 "/styles/viewer-theme.css":"text/css; charset=utf-8",
 "/scripts/viewer-theme.js":"text/javascript; charset=utf-8",
 "/equipment-prototypes/09-04/current/station.css":"text/css; charset=utf-8",
 "/equipment-prototypes/09-04/current/app.mjs?viewer-theme=1":"text/javascript; charset=utf-8",
 **{"/equipment-prototypes/09-04/current/"+n:"text/javascript; charset=utf-8" for n in ("state.mjs","session.mjs","rig.mjs","consent.mjs","plot.mjs")},
 **{"/vendor/three/"+n:"text/javascript; charset=utf-8" for n in ("three.module.js","OrbitControls.js","three.core.js")},
 "/equipment/09-04/solver.mjs":"text/javascript; charset=utf-8",
 "/equipment/09-04/example-capture.csv":"text/csv; charset=utf-8",
 "/equipment/09-04/verification.json":"application/json; charset=utf-8",
 "/equipment/09-04/vr-manifest.json":"application/json; charset=utf-8",
}
BINARY_MIMES={
 "/equipment/09-04/mso64b.glb":"model/gltf-binary",
 "/simulations/crystal-palace/working-models/09-04.glb.gz":"application/gzip",
 **{"/equipment/09-04/"+n:"image/png" for n in ("front.png","rear.png","controls.png","ports.png")},
 "/fonts/bodoni/BodoniMT-Compressed.ttf":"font/ttf",
 "/fonts/tex-gyre-schola/texgyreschola-regular.otf":"font/otf","/fonts/urw-base35/URWGothic-Demi.otf":"font/otf"
}
MIMES={**UTF8_TEXT_ROUTES,**BINARY_MIMES}
class Quiet(SimpleHTTPRequestHandler):
 def guess_type(self,path):
  if self.path==FAVICON:return FAVICON_MIME
  if self.path in MIMES:return MIMES[self.path]
  return super().guess_type(path)
 def end_headers(self):
  self.send_header("Cache-Control","no-store, max-age=0");super().end_headers()
 def log_message(self,*a):pass
 def do_GET(self):
  if self.path=="/qa-peer.html":
   b=b"<!doctype html><title>QA independent origin peer</title>";self.send_response(200);self.send_header("Content-Type",UTF8_TEXT_ROUTES[self.path]);self.send_header("Content-Length",str(len(b)));self.end_headers();self.wfile.write(b);return
  return super().do_GET()
 def log_request(self,code="-",size="-"):prov(dict(kind="http",url="http://"+str(self.headers.get("Host"))+self.path,method=self.command,status=int(code) if str(code).isdigit() else str(code),qaCounterpart=self.headers.get("X-BTS-QA-Counterpart"),referer=self.headers.get("Referer"),fetchDest=self.headers.get("Sec-Fetch-Dest"),fetchMode=self.headers.get("Sec-Fetch-Mode"),fetchSite=self.headers.get("Sec-Fetch-Site"),conditional={k:self.headers.get(k) for k in CONDITIONAL}))
srv=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(dist)));Thread(target=srv.serve_forever,daemon=True).start();base=f"http://127.0.0.1:{srv.server_port}";url=base+entry
blob_pages=[];page_labels={};events=[];screens=[];crops=[];errors=[];requests=[];console=[];dialogs=[];metrics_rows=[];pointers=[];motions=[];raw_rows=[];files=[];replacements=[];contexts=[];startup=[];peers=[];layouts=[];charts=[];exports=[];science=[];theme_proofs=[];screen_headings=[];authority_cases=[];visual_failures=[];network_events=[];request_ids={};network_responses={};departures=[]
def step(title,**v):
 events.append(dict(step=title,**v));save("events.json",events);print(title,flush=True)
def snapshot(p):return p.evaluate("msoInspection.snapshot()")
def state(p):return snapshot(p)["state"]
def raw(p):return p.evaluate("k=>qaPeek(k)",key)
def codes(p):return p.evaluate("k=>{const s=qaPeek(k);return s===null?null:Array.from({length:s.length},(_,i)=>s.charCodeAt(i))}",key)
def counts(p):return p.evaluate("()=>({reads:qaReads,writes:qaWrites,attempts:qaAttempts})")
def writes(p):return counts(p)["writes"]
def metric_data(p):return p.evaluate("msoInspection.metrics()")
def wait(p):p.wait_for_function("window.msoInspection!==undefined&&!msoInspection.busy()",timeout=30000)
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
const K='bts.instrument.09-04.current.v1',area=localStorage,sessionArea=sessionStorage,get=Storage.prototype.getItem,set=Storage.prototype.setItem,clear=Storage.prototype.clear,remove=Storage.prototype.removeItem;
window.qaNativeLocal=area;window.qaNativeSession=sessionArea;window.qaDenyAccessor=DENY_ACCESSOR;window.qaDenialReads=0;window.qaDeniedAccessorStacks=[];
const ld=Object.getOwnPropertyDescriptor(window,'localStorage');Object.defineProperty(window,'localStorage',{configurable:true,get(){if(qaDenyAccessor){qaDenialReads++;const e=Error('test-only accessor denial');qaDeniedAccessorStacks.push(e.stack);throw e}return area}});
window.qaReads=0;window.qaWrites=0;window.qaAttempts=0;window.qaDeny=DENY;window.qaQuota=false;window.qaSuppress=false;window.qaStoreEvents=[];window.qaGL=[];window.qaBlobs=[];
window.qaPeek=k=>get.call(area,k);window.qaExternalSet=(k,v)=>set.call(area,k,v);window.qaExternalClear=()=>clear.call(area);window.qaExternalRemove=k=>remove.call(area,k);
Storage.prototype.getItem=function(k){if(this===area&&k===K){qaReads++;if(qaDeny)throw Error('test-only read denial')}return get.call(this,k)};
Storage.prototype.setItem=function(k,v){if(this===area&&k===K){qaAttempts++;if(qaQuota)throw new DOMException('test-only quota','QuotaExceededError');const q=set.call(this,k,v);qaWrites++;return q}return set.call(this,k,v)};
window.addEventListener('storage',e=>{const relevant=e.isTrusted&&e.storageArea===area&&(e.key===K||e.key===null);qaStoreEvents.push({key:e.key,trusted:e.isTrusted,relevant,targetWindow:e.target===window,currentWindow:e.currentTarget===window,area:e.storageArea===area?"local":e.storageArea===sessionArea?"session":"other",clear:e.newValue===null,suppressed:relevant&&qaSuppress,oldValue:e.oldValue===null?null:Array.from({length:e.oldValue.length},(_,i)=>e.oldValue.charCodeAt(i)),newValue:e.newValue===null?null:Array.from({length:e.newValue.length},(_,i)=>e.newValue.charCodeAt(i))});if(relevant&&qaSuppress)e.stopImmediatePropagation()},true);
for(const type of ['webglcontextlost','webglcontextrestored'])document.addEventListener(type,e=>{if(e.target.id==='instrument')qaGL.push({type,trusted:e.isTrusted,lost:e.target.getContext('webgl2').isContextLost()})},true);
const nativeCreate=URL.createObjectURL.bind(URL),nativeRevoke=URL.revokeObjectURL.bind(URL);window.qaRevokes=[];window.qaAllBlobs=[];URL.createObjectURL=blob=>{const u=nativeCreate(blob);qaAllBlobs.push({url:u,type:blob.type,bytes:blob.size});if(blob.type==='text/javascript'){const row={url:u,bytes:blob.size,type:blob.type,sha256:null};qaBlobs.push(row);blob.arrayBuffer().then(b=>crypto.subtle.digest('SHA-256',b)).then(v=>row.sha256=[...new Uint8Array(v)].map(n=>n.toString(16).padStart(2,'0')).join(''))}return u};URL.revokeObjectURL=u=>{qaRevokes.push(u);return nativeRevoke(u)};
let viewer;const observed=new WeakSet(),SOURCE='Original_MSO64B_metric_source';
window.qaMotionTrack=false;window.qaMotionFrames=[];window.qaLowFps=false;window.qaFrame=null;window.qaRenderSeq=0;window.qaTrack=false;window.qaUnderlying=[];window.qaBoundary=[];window.qaCallback=[];window.qaCBID=0;window.qaActiveCB=null;window.qaOrderedCallbacks=0;window.qaRenderer=null;window.qaHoldShared=false;window.qaSharedResume=null;
const visible=o=>{if(!o)return false;for(;o;o=o.parent)if(!o.visible)return false;return true};
const probeNames=['Probe_CH1_TekVPI','Probe_CH1_lead','Probe_CH1_barrel','Probe_CH1_tip'],dialNames=['Authored_Vertical_scale_axis','Authored_Timebase_scale_axis','Authored_Trigger_level_axis'],keyNames=['Authored_Run_key_spring','Authored_Single_key_spring'];
const poseModel=o=>o?{uuid:o.uuid,world:o.matrixWorld.toArray(),quaternion:o.quaternion.toArray(),position:o.position.toArray(),visible:visible(o)}:null;
function passive(scene,camera){const root=scene.getObjectByName(SOURCE),grp=scene.getObjectByName('Authored_same_source_probe_group'),c=document.querySelector('#instrument'),id=x=>document.querySelector(x),history=scene.getObjectByName('Original_MSO64B_Palace_dormant_comparator');
 return {sceneUUID:scene.uuid,cameraUUID:camera.uuid,sourceUUID:root?.uuid??null,sourceRest:poseModel(root),cabinet:poseModel(root?.getObjectByName('Original_MSO64B_bare_enclosure')),probe:poseModel(grp),probeParts:Object.fromEntries(probeNames.map(n=>[n,poseModel(root?.getObjectByName(n))])),dials:Object.fromEntries(dialNames.map(n=>[n,poseModel(root?.getObjectByName(n))])),keys:Object.fromEntries(keyNames.map(n=>[n,poseModel(root?.getObjectByName(n))])),sourceVisible:visible(root),probeVisible:visible(grp),displayVisible:visible(scene.getObjectByName('Authored_linked_synthetic_display')),historyVisible:visible(history),referenceLabelVisible:visible(scene.getObjectByName('Authored_unknown_title')),canvasVisible:getComputedStyle(c).visibility==='visible'&&c.dataset.unrecoveredGraphics!=='held',canvasHeld:c.dataset.unrecoveredGraphics==='held',identity:id('#fixture').textContent,custody:id('#position').textContent,mark:id('#mark').textContent,chart:id('#capture-status').textContent,chartHidden:id('#waveform').hidden,reportRows:id('#capture-report').children.length,sampleRows:id('#sample-table').children.length,rawExportDisabled:id('#export').disabled,resultExportDisabled:id('#export-diagnostic').disabled,journalRows:id('#journal').children.length}
}
window.qaPassive=()=>qaFrame?passive(qaFrame.scene,qaFrame.camera):null;
Object.defineProperty(window,'BTSViewer',{configurable:true,get:()=>viewer,set(value){if(!value?.attach){viewer=value;return}viewer=Object.freeze({...value,attach(renderer){const r=value.attach(renderer);if(r.domElement?.id==='instrument'&&!observed.has(r)){observed.add(r);qaRenderer=r;const attached=r.render.bind(r);r.render=(scene,camera)=>{const pre=qaTrack?{callbackId:qaActiveCB,raw:get.call(area,K),...passive(scene,camera)}:null;const result=attached(scene,camera);qaFrame={scene,camera,sequence:++qaRenderSeq};if(qaMotionTrack){qaMotionFrames.push({seq:qaRenderSeq,time:performance.now(),...passive(scene,camera)})}if(pre)qaUnderlying.push({...pre,sequence:qaRenderSeq});return result}}return r}})}});
window.qaInstallBoundary=()=>{const r=qaRenderer,f=qaFrame,station=r?.render;if(!r||!f||r.domElement!==document.querySelector('#instrument')||typeof station!=='function')throw Error('Actual attached renderer absent');const guard=Function.prototype.toString.call(station);if(!guard.includes('if(active)return false')||!guard.includes('permit()!==true')||!guard.includes('attached(...args)'))throw Error('Actual final station guard missing');
 const capture=(scene,camera)=>({sequence:qaRenderSeq,raw:get.call(area,K),reads:qaReads,writes:qaWrites,sameScene:scene===qaFrame?.scene,sameCamera:camera===qaFrame?.camera,...passive(scene,camera)});
 r.render=function(scene,camera){if(!qaTrack)return station.call(this,scene,camera);const w={callbackId:qaActiveCB,receiver:this===r,before:capture(scene,camera),returned:null,thrown:null};try{const x=station.call(this,scene,camera);w.returned=x??null;return x}catch(e){w.thrown=String(e);throw e}finally{w.after=capture(scene,camera);qaBoundary.push(w)}};
 return {guard,attached:r.domElement.hasAttribute('data-bts-3d'),sequence:f.sequence,...passive(f.scene,f.camera)}
};
// Passive native Canvas2D text receipts: record actual calls, sizes, metrics and exact
// text, native fillText still called exactly once; this is not OCR or a replacement chart.
const nativeText=CanvasRenderingContext2D.prototype.fillText,nativeRect=CanvasRenderingContext2D.prototype.fillRect;
window.qaCanvasRows={chart:[],screen:[]};const targetCanvas=x=>x.canvas.id==='waveform'?'chart':x.canvas.width===1600&&x.canvas.height===900?'screen':null;
CanvasRenderingContext2D.prototype.fillRect=function(x,y,w,h){const k=targetCanvas(this);if(k&&x===0&&y===0&&w===this.canvas.width&&h===this.canvas.height)qaCanvasRows[k]=[];return Reflect.apply(nativeRect,this,arguments)};
CanvasRenderingContext2D.prototype.fillText=function(t,x,y,m){const k=targetCanvas(this);if(k){const a=this.measureText(String(t)),w=Math.min(a.width,m??Infinity),align=this.textAlign,base=this.textBaseline;qaCanvasRows[k].push({text:String(t),x,y,maxWidth:m??null,rawWidth:a.width,actualWidth:w,font:this.font,align,baseline:base,ascent:a.actualBoundingBoxAscent,descent:a.actualBoundingBoxDescent,canvas:[this.canvas.width,this.canvas.height],fill:this.fillStyle,rect:[align==='center'?x-w/2:align==='right'||align==='end'?x-w:x,y-a.actualBoundingBoxAscent,align==='center'?x+w/2:align==='right'||align==='end'?x:x+w,y+a.actualBoundingBoxDescent]})}return Reflect.apply(nativeText,this,arguments)};
const nativeBitmap=createImageBitmap.bind(window);window.qaBitmaps=[];window.createImageBitmap=function(...a){const x=a[0],q={type:x?.type??null,bytes:x?.size??null,sha256:null,width:null,height:null};qaBitmaps.push(q);const result=nativeBitmap(...a);if(x instanceof Blob)Blob.prototype.arrayBuffer.call(x).then(b=>crypto.subtle.digest('SHA-256',b)).then(v=>q.sha256=[...new Uint8Array(v)].map(n=>n.toString(16).padStart(2,'0')).join('')).catch(err=>{q.hashError=String(err)});result.then(im=>{q.width=im.width;q.height=im.height},err=>{q.nativeError=String(err)});return result};
const nativeFetch=fetch.bind(window),nativeResponseBody=Response.prototype.arrayBuffer,nativeDigest=crypto.subtle.digest;window.qaSourceAttempts=[];window.qaSourceWait=false;window.qaSourceResume=null;window.qaSourceFetches=0;window.qaSourceReceipts=[];window.qaSourceBody=null;
let heldResponse=null,heldBuffer=null,poisonBuffer=null,poisonRecord=null;
if(HOLD_SOURCE||POISON_FIRST||POISON_SECOND)Object.defineProperty(crypto.subtle,'digest',{configurable:true,writable:true,value:function(...a){if(heldBuffer!==null&&a[1]===heldBuffer){const q=qaSourceBody;q.appDigestCalls++;q.appDigestAlgorithm=a[0];q.appDigestSameBuffer=true;q.appDigestAfterRelease=q.releaseRequested&&q.returnedSameBuffer&&q.returned}
 const result=Reflect.apply(nativeDigest,this,a);
 if(poisonBuffer!==null&&a[1]===poisonBuffer){const q=poisonRecord;q.appDigestCalls++;q.appDigestSameBuffer=true;q.appDigestAlgorithm=a[0];result.then(v=>q.appDigestResult=[...new Uint8Array(v)].map(n=>n.toString(16).padStart(2,'0')).join(''),err=>{q.appDigestError=String(err)})}return result}});
const bytes64=b=>btoa(String.fromCharCode(...b)),hexDigest=async b=>[...new Uint8Array(await Reflect.apply(nativeDigest,crypto.subtle,['SHA-256',b]))].map(x=>x.toString(16).padStart(2,'0')).join('');
window.fetch=async(...a)=>{qaSourceAttempts.push({url:String(a[0]),reads:qaReads,writes:qaWrites});const r=await nativeFetch(...a);if(String(a[0]).endsWith('/equipment/09-04/solver.mjs')){qaSourceFetches++;const responseMeta=()=>({url:r.url,status:r.status,ok:r.ok,type:r.type,redirected:r.redirected,headers:[...r.headers.entries()],cache:r.headers.get("cache-control"),contentType:r.headers.get("content-type"),contentEncoding:r.headers.get("content-encoding"),contentLength:r.headers.get("content-length"),location:r.headers.get("location")});const q={...responseMeta(),ordinal:qaSourceFetches,poisoned:false};qaSourceReceipts.push(q);if((POISON_FIRST&&qaSourceFetches===1)||(POISON_SECOND&&qaSourceFetches===2)){
 if(poisonRecord!==null||r.arrayBuffer!==nativeResponseBody||r.bodyUsed)throw Error('Poison case requires one untouched genuine native source response');
 q.nativeOriginal={nativeResponse:r instanceof Response,nativeMethod:r.arrayBuffer===nativeResponseBody,bodyUsedBefore:r.bodyUsed,invocations:0,bodyUsedAfter:null};q.nativeOriginal.invocations++;
 const b=new Uint8Array(await Reflect.apply(nativeResponseBody,r,[]));q.nativeOriginal.bodyUsedAfter=r.bodyUsed;q.originalLength=b.length;q.originalBase64=bytes64(b);q.originalSHA=await hexDigest(b);q.originalFirst=b[0];
 b[0]^=1;q.returnedSHA=await hexDigest(b);q.returnedLength=b.length;q.returnedBase64=bytes64(b);q.returnedFirst=b[0];q.poisoned=true;poisonRecord=q;
 const replacement=new Response(b,{status:200});q.replacement={nativeResponse:replacement instanceof Response,nativeMethod:replacement.arrayBuffer===nativeResponseBody,bodyUsedBefore:replacement.bodyUsed,invocations:0,receiverSame:false,argsLength:null,bodyUsedAfter:null,nativeArrayBuffer:false,returnedSameBuffer:false,bytes:null,base64:null};
 q.appDigestCalls=0;q.appDigestSameBuffer=false;q.appDigestAlgorithm=null;q.appDigestResult=null;
 Object.defineProperty(replacement,'arrayBuffer',{configurable:true,writable:true,value:async function(...args){const v=q.replacement;v.invocations++;v.receiverSame=this===replacement;v.argsLength=args.length;if(!v.receiverSame||v.invocations!==1||this.bodyUsed)throw Error('Poison replacement native body invocation invalid');const buffer=await Reflect.apply(nativeResponseBody,this,args);poisonBuffer=buffer;v.bodyUsedAfter=this.bodyUsed;v.nativeArrayBuffer=buffer instanceof ArrayBuffer;v.bytes=buffer.byteLength;v.base64=bytes64(new Uint8Array(buffer));v.returnedSameBuffer=buffer===poisonBuffer;return buffer}});
 return replacement;
}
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
window.qaLife=[];window.addEventListener('pagehide',e=>{qaLife.push({type:'pagehide',trusted:e.isTrusted,correct:e.target===window||e.target===document,currentWindow:e.currentTarget===window,persisted:e.persisted})},true);
const nativeRAF=requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>{const source=Function.prototype.toString.call(fn);if(source.includes('function orderedTick'))qaOrderedCallbacks++;const shared=qaTrack&&source.includes('renderer.render(...last)')&&source.includes('canvas.isConnected')&&source.includes('getScissorTest'),w=shared?{id:++qaCBID,source,scheduledSequence:qaRenderSeq,ran:false,held:false}:null;if(w)qaCallback.push(w);
 const run=t=>{const prior=qaActiveCB;if(w){w.ran=true;w.sequenceBefore=qaRenderSeq;w.rawBefore=get.call(area,K);qaActiveCB=w.id}try{return fn(t)}finally{if(w){w.sequenceAfter=qaRenderSeq;w.rawAfter=get.call(area,K);qaActiveCB=prior}}};
 if(qaLowFps&&source.includes('function orderedTick'))return nativeRAF(t=>setTimeout(()=>nativeRAF(run),200));return nativeRAF(t=>{if(w&&qaHoldShared){w.held=true;w.heldTime=t;qaSharedResume=()=>{qaHoldShared=false;qaSharedResume=null;nativeRAF(run)};return}return run(t)})
};
window.qaResetTheme=()=>{qaTrack=true;qaUnderlying=[];qaBoundary=[];qaCallback=[];qaSharedResume=null};
})()"""
def ctx(browser,viewport=None,deny=False,deny_accessor=False,touch=False,stored=None,font=False,lock_hold=False,file_hold=False,source_hold=False,poison=False,poison_second=False):
 opts={} if stored is None else {"storage_state":{"cookies":[],"origins":[{"origin":base,"localStorage":[{"name":key,"value":stored}]}]}}
 c=browser.new_context(viewport=viewport or {"width":1440,"height":1080},device_scale_factor=1,color_scheme="dark",accept_downloads=True,has_touch=touch,**opts)
 script=INIT.replace("DENY_ACCESSOR","true" if deny_accessor else "false").replace("DENY","true" if deny else "false").replace("HOLD_FONT","true" if font else "false").replace("HOLD_LOCK","true" if lock_hold else "false").replace("HOLD_FILE","true" if file_hold else "false").replace("HOLD_SOURCE","true" if source_hold else "false").replace("POISON_FIRST","true" if poison else "false").replace("POISON_SECOND","true" if poison_second else "false");c.add_init_script(script)
 return c
# Independent actual native CDP transport observer. Keep CDP identities distinct
# from Playwright frame/request IDs; the current document anchor is actual
# Page.getFrameTree and exact named HTTP tuples are correlated, not invented IDs.
cdp_sessions={};cdp_events=[];cdp_receipts=[];cdp_icons={}
def observe_cdp(p,label):
 c=p.context.new_cdp_session(p);cdp_sessions[label]=c
 def keep(kind,value):
  if kind=="Debugger.scriptParsed" and not value.get("url","").startswith("blob:"):return
  q=dict(page=label,event=kind,sequence=len(cdp_events)+1,record=value);cdp_events.append(q)
  with (out/"cdp-events.jsonl").open("a") as f:f.write(json.dumps(q,ensure_ascii=True,allow_nan=False)+"\n")
 for event in ("Network.requestWillBeSent","Network.responseReceived","Network.loadingFinished","Network.loadingFailed","Network.requestServedFromCache","Network.requestWillBeSentExtraInfo","Network.responseReceivedExtraInfo","Page.frameNavigated","Runtime.executionContextCreated","Runtime.executionContextDestroyed","Runtime.executionContextsCleared","Debugger.scriptParsed"):
  c.on(event,lambda value,event=event:keep(event,value))
 c.send("Page.enable");c.send("Runtime.enable");c.send("Debugger.enable");c.send("Network.enable",{"maxTotalBufferSize":50000000,"maxResourceBufferSize":5000000})
def cdp_frame_nodes(root):
 return [root["frame"]]+[f for n in root.get("childFrames",[]) for f in cdp_frame_nodes(n)]
def cdp_header(h,k):
 return {a.lower():str(v) for a,v in h.items()}.get(k)
CDP_HEADERS=("content-type","content-length","content-encoding","cache-control","location")
def cdp_auto_icon(rows,frame,loader,document,pw):
 # Only the exact real Chromium automatic CDP-only icon discovered in the
 # first actual red. This is a distinct native transport class, never a
 # Playwright source response or a blanket Other/URL exception.
 origin=urlsplit(document).scheme+"://"+urlsplit(document).netloc;url=origin+FAVICON
 if any(x["url"]==url for x in pw):raise AssertionError("Automatic icon unexpectedly in named PW source roster")
 starts=[q for q in rows if q["event"]=="Network.requestWillBeSent" and q["record"].get("frameId")==frame and q["record"].get("loaderId")==loader and q["record"]["request"]["url"]==url]
 if not starts:return None
 if len(starts)!=1:raise AssertionError("Duplicate automatic native favicon request in current document")
 start=starts[0];a=start["record"];rid=a["requestId"];req=a["request"];all_events=[x for x in rows if x["record"].get("requestId")==rid]
 ev=[x for x in all_events if x["event"] in ("Network.requestWillBeSent","Network.responseReceived","Network.loadingFinished","Network.loadingFailed","Network.requestServedFromCache")]
 if [x["event"] for x in ev]!=["Network.requestWillBeSent","Network.responseReceived","Network.loadingFinished"]:raise AssertionError("Missing/ambiguous native favicon lifecycle")
 b=ev[1]["record"];r=b["response"];f=ev[2]["record"]
 extra=[x for x in all_events if x["event"]=="Network.requestWillBeSentExtraInfo"];extra_response=[x for x in all_events if x["event"]=="Network.responseReceivedExtraInfo"]
 if len(extra)!=1 or len(extra_response)!=1:raise AssertionError("Missing/ambiguous native favicon extra header receipt")
 x=extra[0]["record"]["headers"];y=extra_response[0]["record"]
 if a.get("type")!="Other" or a.get("initiator",{}).get("type")!="other" or a.get("documentURL")!=document or a.get("hasUserGesture") is not False or a.get("redirectResponse") is not None or req["method"]!="GET" or cdp_header(req.get("headers",{}),"referer")!=document or cdp_header(x,"referer")!=document or [cdp_header(x,k) for k in ("sec-fetch-dest","sec-fetch-mode","sec-fetch-site")]!=["image","no-cors","same-origin"] or any(cdp_header(h,k) is not None for h in (req.get("headers",{}),x) for k in CONDITIONAL):raise AssertionError("Not the exact automatic native favicon request class")
 if b.get("frameId")!=frame or b.get("loaderId")!=loader or b.get("type")!="Other" or r["status"]!=200 or r["url"]!=url or r.get("fromDiskCache",False) or r.get("fromServiceWorker",False) or r.get("fromPrefetchCache",False) or f.get("encodedBodyLength") not in (None,FAVICON_BYTES):raise AssertionError("Wrong native favicon response frame/type/status/body length")
 expected=[FAVICON_MIME,str(FAVICON_BYTES),None,"no-store, max-age=0",None]
 if [cdp_header(r["headers"],k) for k in CDP_HEADERS]!=expected or [cdp_header(y["headers"],k) for k in CDP_HEADERS]!=expected or y["statusCode"]!=200:raise AssertionError("Wrong native favicon response type/length/cache")
 return dict(url=url,cdpRequestId=rid,frameId=frame,loaderId=loader,documentURL=document,events=[x["sequence"] for x in ev],requestExtraEvent=extra[0]["sequence"],responseExtraEvent=extra_response[0]["sequence"],requestWallTime=a["wallTime"],responseWallTimeMs=r["responseTime"],type="Other",initiator="other",responseHeaders=r["headers"],scope="actual browser automatic CDP-only favicon; no Playwright request attributed")
def match_icon_server(icon,server,used):
 low=icon["requestWallTime"]*1e9-1e6;high=icon["responseWallTimeMs"]*1e6+1e6
 # Two actual wall clocks from the same runner; 1ms accounts only for
 # recorded epoch float/millisecond precision. Exact referer and typed
 # browser request must match one unique actual server receipt.
 matches=[x for x in server if x["httpOrdinal"] not in used and x["url"]==icon["url"] and x["method"]=="GET" and x["status"]==200 and x["referer"]==icon["documentURL"] and (x["fetchDest"],x["fetchMode"],x["fetchSite"])==("image","no-cors","same-origin") and x["qaCounterpart"] is None and x["conditional"]==dict.fromkeys(CONDITIONAL) and low<=x["receivedUnixNs"]<=high]
 if len(matches)!=1:raise AssertionError("Missing/ambiguous same-document native favicon server receipt")
 return matches[0]
def exact_icon_body(body,source):
 return len(body)==len(source)==FAVICON_BYTES and sha(body)==sha(source)==FAVICON_SHA and body==source
def cdp_icon_roster(rows,server,icons,origin):
 starts={(x["page"],x["record"]["requestId"]) for x in rows if x["event"]=="Network.requestWillBeSent" and x["record"]["request"]["url"]==origin+FAVICON}
 responses={(x["page"],x["record"]["requestId"]) for x in rows if x["event"]=="Network.responseReceived" and x["record"]["response"]["url"]==origin+FAVICON}
 return starts==responses==set(icons) and {x["httpOrdinal"] for x in server if x["url"]==origin+FAVICON}=={x["serverReceipt"]["httpOrdinal"] for x in icons.values()} and len({x["serverReceipt"]["httpOrdinal"] for x in icons.values()})==len(icons)
def cdp_pair(rows,frame,loader,document,pw):
 # Real raw CDP lifecycle events, exact current-frame+loader ordinary
 # request starts, method/type/status/headers compared to independent PW.
 wanted={x["url"]:x for x in pw if not x["path"].startswith("blob:")}
 if len(wanted)!=len([x for x in pw if not x["path"].startswith("blob:")]):raise AssertionError("Ambiguous named Playwright document URL")
 starts=[q for q in rows if q["event"]=="Network.requestWillBeSent" and q["record"].get("frameId")==frame and q["record"].get("loaderId")==loader and not q["record"]["request"]["url"].startswith("blob:")]
 actual=[x for x in starts if x["record"]["request"]["url"].startswith(urlsplit(document).scheme+"://"+urlsplit(document).netloc+"/")];icon=cdp_auto_icon(rows,frame,loader,document,pw)
 if icon is not None:actual=[x for x in actual if x["record"]["requestId"]!=icon["cdpRequestId"]]
 if len(actual)!=len(wanted) or {x["record"]["request"]["url"] for x in actual}!=set(wanted):raise AssertionError("CDP named HTTP tuple count/current document differs")
 pairs=[]
 for start in actual:
  q=start["record"];rid=q["requestId"];u=q["request"]["url"];v=wanted[u]
  ev=[x for x in rows if x["record"].get("requestId")==rid and x["event"] in ("Network.requestWillBeSent","Network.responseReceived","Network.loadingFinished","Network.loadingFailed","Network.requestServedFromCache")]
  if [x["event"] for x in ev]!=["Network.requestWillBeSent","Network.responseReceived","Network.loadingFinished"]:raise AssertionError("Incomplete/ambiguous CDP native source lifecycle")
  rr=ev[1]["record"];r=rr["response"];req=q["request"]
  if q.get("documentURL")!=document or q.get("redirectResponse") is not None or req["method"]!="GET" or q["type"].lower()!=v["resourceType"] or rr["type"].lower()!=v["resourceType"] or rr.get("loaderId")!=loader or r["url"]!=u or r["status"]!=v["status"] or r.get("fromDiskCache",False) or r.get("fromServiceWorker",False) or r.get("fromPrefetchCache",False):raise AssertionError("CDP current-document native source type/identity/status differs")
  if any(cdp_header(req.get("headers",{}),k) is not None for k in CONDITIONAL):raise AssertionError("CDP conditional native source request")
  actual_headers=[cdp_header(r.get("headers",{}),k) for k in CDP_HEADERS];pw_headers=[v["responseHeaders"].get(k) for k in CDP_HEADERS]
  if actual_headers!=pw_headers:raise AssertionError("CDP selected native response headers differ")
  pairs.append(dict(url=u,type=q["type"],method=req["method"],status=r["status"],headers=actual_headers,cdpRequestId=rid,pwRequestId=v["requestId"],frameId=frame,loaderId=loader,documentURL=document,initiator=q.get("initiator"),events=[x["sequence"] for x in ev]))
 return sorted(pairs,key=lambda a:a["pwRequestId"])
def cdp_module(rows,blob,frame,loader,document):
 # CDP Network may not expose local Blob protocol traffic. Complete actual
 # native PW Blob response remains required; independently exact native
 # Debugger module/default-frame source is required for every actual module.
 url=blob["url"];starts=[q for q in rows if q["event"]=="Network.requestWillBeSent" and q["record"]["request"]["url"]==url];responses=[q for q in rows if q["event"]=="Network.responseReceived" and q["record"]["response"]["url"]==url]
 network=None
 if starts or responses:
  if len(starts)!=1 or len(responses)!=1:raise AssertionError("Partial or ambiguous actual CDP module network observation")
  a,b=starts[0]["record"],responses[0]["record"];rid=a["requestId"];events=[x for x in rows if x["record"].get("requestId")==rid and x["event"] in ("Network.requestWillBeSent","Network.responseReceived","Network.loadingFinished","Network.loadingFailed","Network.requestServedFromCache")];r=b["response"]
  if [x["event"] for x in events]!=["Network.requestWillBeSent","Network.responseReceived","Network.loadingFinished"] or b["requestId"]!=rid or a["request"]["method"]!="GET" or a["type"].lower()!="script" or b["type"].lower()!="script" or r["status"]!=200 or r["url"]!=url or any(x.get("frameId") not in (None,"",frame) or x.get("loaderId") not in (None,"",loader) for x in (a,b)) or a.get("documentURL") not in (None,"",document) or cdp_header(r["headers"],"content-type")!="text/javascript" or cdp_header(r["headers"],"content-length") not in (None,str(SOLVER_BYTES)) or any(cdp_header(r["headers"],k) is not None for k in ("content-encoding","location")) or any(r.get(k,False) for k in ("fromDiskCache","fromServiceWorker","fromPrefetchCache")):raise AssertionError("Actual CDP Blob network lifecycle incomplete or wrong identity")
  network=dict(cdpRequestId=rid,events=[q["sequence"] for q in events],requestFrameId=a.get("frameId"),requestLoaderId=a.get("loaderId"),requestDocumentURL=a.get("documentURL"),responseFrameId=b.get("frameId"),responseLoaderId=b.get("loaderId"),status=r["status"],responseHeaders=r["headers"])
 scripts=[q for q in rows if q["event"]=="Debugger.scriptParsed" and q["record"].get("url")==url]
 if len(scripts)!=1 or scripts[0]["record"].get("isModule") is not True:raise AssertionError("Missing/ambiguous native CDP exact module parse")
 script=scripts[0]["record"];script_seq=scripts[0]["sequence"]
 navs=[q for q in rows if q["event"]=="Page.frameNavigated" and q["record"]["frame"].get("id")==frame and q["sequence"]<script_seq]
 if not navs:raise AssertionError("No actual current-document navigation before module parse")
 nav=navs[-1];doc=nav["record"]["frame"]
 if doc.get("loaderId")!=loader or doc.get("url")!=document:raise AssertionError("Native module belongs to another loader/document")
 contexts=[q for q in rows if q["event"]=="Runtime.executionContextCreated" and q["record"]["context"]["id"]==script["executionContextId"] and nav["sequence"]<q["sequence"]<script_seq]
 if len(contexts)!=1:raise AssertionError("Missing/ambiguous actual module current-document context")
 context=contexts[0];ctx=context["record"]["context"];aux=ctx.get("auxData",{});origin=urlsplit(document).scheme+"://"+urlsplit(document).netloc;uid=ctx.get("uniqueId")
 if aux.get("isDefault") is not True or aux.get("frameId")!=frame or not uid or not isinstance(uid,str) or ctx.get("origin")!=origin:raise AssertionError("Wrong native module current-document default context/frame/origin")
 for q in rows:
  if not context["sequence"]<q["sequence"]<script_seq:continue
  k=q["event"];v=q["record"]
  if k=="Runtime.executionContextsCleared" or (k=="Runtime.executionContextDestroyed" and (v.get("executionContextId")==ctx["id"] or v.get("executionContextUniqueId")==uid)) or (k=="Page.frameNavigated" and v["frame"].get("id")==frame):raise AssertionError("Native module context/document retired before parse")
 return dict(url=url,pwRequestId=blob["requestId"],network=network,networkObserved=network is not None,scriptId=script["scriptId"],scriptEvent=script_seq,contextEvent=context["sequence"],navigationEvent=nav["sequence"],executionContextId=script["executionContextId"],executionContextUniqueId=uid,contextOrigin=ctx["origin"],frameId=frame,loaderId=loader,documentURL=document)
def cdp_module_roster(rows,named,blobs):
 expected=[(q["label"],q["module"]["url"],q["module"]["scriptId"],q["module"]["executionContextId"],q["module"]["scriptEvent"]) for q in named if q["module"] is not None]
 actual=[(x["page"],x["record"]["url"],x["record"]["scriptId"],x["record"]["executionContextId"],x["sequence"]) for x in rows if x["event"]=="Debugger.scriptParsed" and x["record"].get("url","").startswith("blob:")]
 if len(expected)!=len(set(expected)) or len(actual)!=len(set(actual)) or sorted(actual)!=sorted(expected) or len({(a[0],a[1]) for a in actual})!=len(actual):raise AssertionError("Actual native Blob scriptParsed roster differs from exact named PW modules")
 observed=[]
 for q in named:
  m=q["module"]
  if m is not None and m["networkObserved"]:
   n=m["network"];observed.extend([(q["label"],m["url"],"Network.requestWillBeSent",n["cdpRequestId"],n["events"][0]),(q["label"],m["url"],"Network.responseReceived",n["cdpRequestId"],n["events"][1])])
 network=[];non_script=[]
 for x in rows:
  k=x["event"];v=x["record"]
  if k not in ("Network.requestWillBeSent","Network.responseReceived"):continue
  url=(v["request"] if k=="Network.requestWillBeSent" else v["response"])["url"]
  if not url.startswith("blob:"):continue
  row=(x["page"],url,k,v["requestId"],x["sequence"])
  if v.get("type","").lower()=="script":network.append(row)
  else:non_script.append(dict(page=x["page"],url=url,event=k,requestId=v["requestId"],sequence=x["sequence"],resourceType=v.get("type")))
 if len(observed)!=len(set(observed)) or sorted(network)!=sorted(observed):raise AssertionError("Actual native CDP Script Blob network roster differs from observed positive subset")
 downloads={(q["page"],v["url"]) for q in blobs for v in q["all"] if v["type"]!="text/javascript"}
 if any((x["page"],x["url"]) not in downloads for x in non_script):raise AssertionError("Unattributed non-Script Blob network event; not a module or verified download claim")
 return dict(actualScriptParsed=[list(x) for x in actual],expectedScriptParsed=[list(x) for x in expected],actualScriptNetwork=[list(x) for x in network],expectedScriptNetwork=[list(x) for x in observed],nonScriptDownloadEvents=non_script)
def verified_initiator_frame(data,origin):
 # Compare actual stack frame URL and function, never a substring of JSON.
 expected=origin+"/equipment-prototypes/09-04/current/session.mjs"
 stack=data.get("stack") if isinstance(data,dict) else None
 while isinstance(stack,dict):
  for frame in stack.get("callFrames",[]):
   if frame.get("url")==expected and frame.get("functionName")=="verified":return frame
  stack=stack.get("parent")
 return None

def collect_cdp(p,q):
 c=cdp_sessions[q["label"]];tree=c.send("Page.getFrameTree");root=tree["frameTree"];main=root["frame"];expected_url=base+("/qa-peer.html" if q["peerOnly"] else entry)
 if q["peerOnly"] and q["label"]=="area-identities":frames=[x for x in cdp_frame_nodes(root) if x["url"]==expected_url and x["id"]!=main["id"]]
 else:frames=[main] if main["url"]==expected_url else []
 assert len(frames)==1,("Actual CDP current document anchor",q["label"],frames);f=frames[0];anchor=dict(frameId=f["id"],loaderId=f["loaderId"],url=f["url"],main=f["id"]==main["id"]);assert anchor["loaderId"]
 name=q["receiptName"].replace(".json","-cdp.json");rec=dict(name=name,label=q["label"],pwReceipt=q["receiptName"],anchor=anchor,frameTree=tree,complete=False,pairs=[],module=None,solver=None,autoIcon=None);save(name,rec)
 # Only wait on named expected native events, never global networkidle.
 deadline=time.monotonic()+30;problem=None
 while True:
  rows=[v for v in cdp_events if v["page"]==q["label"]]
  try:
   pairs=cdp_pair(rows,anchor["frameId"],anchor["loaderId"],anchor["url"],q["bodies"])
   modules=[b for b in q["bodies"] if b["path"].startswith("blob:")];assert len(modules)==int(q["wantBlob"]);module=cdp_module(rows,modules[0],anchor["frameId"],anchor["loaderId"],anchor["url"]) if modules else None
   break
  except AssertionError as err:
   problem=str(err)
   if time.monotonic()>=deadline:rec["problem"]=problem;save(name,rec);raise
   p.wait_for_timeout(40)
 rec["pairs"]=pairs;rec["module"]=module;icon=cdp_auto_icon(rows,anchor["frameId"],anchor["loaderId"],anchor["url"],q["bodies"]);rec["autoIcon"]=icon;save(name,rec)
 if icon is not None:
  key=(q["label"],icon["cdpRequestId"]);prior=cdp_icons.get(key)
  if prior is None:
   server=match_icon_server(icon,http_rows,{x["serverReceipt"]["httpOrdinal"] for x in cdp_icons.values()})
   body=c.send("Network.getResponseBody",{"requestId":icon["cdpRequestId"]});b=base64.b64decode(body["body"],validate=True) if body["base64Encoded"] else body["body"].encode("utf-8")
   fp=out/(name.replace(".json","-favicon.bin"));fp.write_bytes(b)
   icon.update(serverReceipt=server,bodyPath=fp.name,base64Encoded=body["base64Encoded"],bytes=len(b),sha256=sha(b));save(name,rec)
   assert exact_icon_body(b,(dist/FAVICON.lstrip("/")).read_bytes());cdp_icons[key]=dict(icon)
  else:
   assert all(prior[k]==v for k,v in icon.items());rec["autoIcon"]=prior;save(name,rec)

 # Native CDP body for original named solver after genuine loadingFinished,
 # not an additional request. Raw DevTools representation retained verbatim.
 solver=[x for x in pairs if x["url"]==base+SOLVER_PATH];assert len(solver)==int(SOLVER_PATH in q["expected"])
 if solver:
  x=solver[0];body=c.send("Network.getResponseBody",{"requestId":x["cdpRequestId"]});b=base64.b64decode(body["body"],validate=True) if body["base64Encoded"] else body["body"].encode("utf-8")
  fp=out/(name.replace(".json","-solver.bin"));fp.write_bytes(b);rec["solver"]=dict(requestId=x["cdpRequestId"],pwRequestId=x["pwRequestId"],base64Encoded=body["base64Encoded"],path=fp.name,bytes=len(b),sha256=sha(b),initiator=x["initiator"]);save(name,rec)
  assert len(b)==SOLVER_BYTES and sha(b)==SOLVER_SHA and b==(dist/SOLVER_PATH.lstrip("/")).read_bytes()
  frame=verified_initiator_frame(x["initiator"],base);assert frame is not None,("Exact same-origin verified source initiator absent",x["initiator"]);rec["solver"]["verifiedInitiatorFrame"]=frame
 if module:
  source=c.send("Debugger.getScriptSource",{"scriptId":module["scriptId"]});b=source["scriptSource"].encode("utf-8");fp=out/(name.replace(".json","-module.bin"));fp.write_bytes(b);module.update(sourcePath=fp.name,sourceBytes=len(b),sourceSHA=sha(b));save(name,rec)
  assert len(b)==SOLVER_BYTES and sha(b)==SOLVER_SHA and b==(dist/SOLVER_PATH.lstrip("/")).read_bytes()
 rec["complete"]=True;save(name,rec);cdp_receipts.append(dict(name=name,label=q["label"],pwReceipt=q["receiptName"],complete=True));save("cdp-receipts.json",cdp_receipts);return name

def observe_network(p,label):
 observe_cdp(p,label)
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
 "/equipment-prototypes/09-04/current/station.css":"stylesheet",
 **{"/equipment/09-04/"+n:"image" for n in ("front.png","rear.png","controls.png","ports.png")},
 "/equipment-prototypes/09-04/current/app.mjs?viewer-theme=1":"script",
 **{"/equipment-prototypes/09-04/current/"+n:"script" for n in ("state.mjs","session.mjs","rig.mjs","consent.mjs","plot.mjs")},
 **{"/fonts/"+n:"font" for n in ("urw-base35/URWGothic-Demi.otf","bodoni/BodoniMT-Compressed.ttf","tex-gyre-schola/texgyreschola-regular.otf")},
 **{"/vendor/three/"+n:"script" for n in ("three.module.js","OrbitControls.js","three.core.js")},
 **{"/equipment/09-04/"+n:"fetch" for n in ("mso64b.glb","solver.mjs","example-capture.csv","vr-manifest.json","verification.json")},
 "/simulations/crystal-palace/working-models/09-04.glb.gz":"fetch",
}
assert len(DEPARTURE_ROUTES)==27
SOLVER_PATH="/equipment/09-04/solver.mjs"
SOLVER_SHA="b4041a4c96314cbd153846c75cc26f4eef76e4551ef4f0ed653bd14db5ab3816"
SOLVER_BYTES=8550
network_receipts=[]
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
def exact_document(row,label,peer_only,ordinal=1):
 # A real main-frame navigation to peer after source is document 2; a native
 # same-origin session iframe remains its own actual frame/document 1.
 path=native_request_path(row["url"])
 if not peer_only:return row["mainFrame"] and row["documentOrdinal"]==ordinal and row["documentURL"]==url and row["navigationRequest"]==(path==entry)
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
def collect_network(p,label,expected,receipt_name,gate,want_blob=False,peer_only=False,ordinal=1):
 # Named native request/response/finish and true native Response.body exact bytes.
 # No global networkidle or body wait in an event callback.
 deadline=time.monotonic()+30
 def current():return [x for x in requests if x["page"]==label and ((not peer_only and x["documentOrdinal"]==ordinal) or (peer_only and native_request_path(x["url"])=="/qa-peer.html"))]
 def result(rows):
  paths=[(native_request_path(x["url"]),x["resourceType"]) for x in rows];ordinary=[x for x in paths if x[0] is not None and not x[0].startswith("blob:")];modules=[x for x in paths if x[0] is not None and x[0].startswith("blob:")]
  return len(paths)==len(expected)+int(want_blob) and sorted(ordinary)==sorted(expected.items()) and len(modules)==int(want_blob) and all(x[1]=="script" for x in modules) and all(exact_lifecycle(x["requestId"]) and exact_document(x,label,peer_only,ordinal) for x in rows)
 rows=current()
 while not result(rows) and time.monotonic()<deadline:p.wait_for_timeout(40);rows=current()
 q=dict(receiptName=receipt_name,gate=gate,label=label,ordinal=ordinal,expected=expected,wantBlob=want_blob,peerOnly=peer_only,requestIds=[x["requestId"] for x in rows],events=[x for x in lifecycle_rows(label) if x["requestId"] in {r["requestId"] for r in rows}],allPageEvents=lifecycle_rows(label),pendingIds=[x["requestId"] for x in rows if not any(r["kind"] in ("browser-requestfinished","browser-requestfailed") for r in request_group(x["requestId"]))],bodies=[],complete=False)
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
 q["cdpReceipt"]=collect_cdp(p,q);q["complete"]=True;save(receipt_name,q);network_receipts.append(dict(name=receipt_name,label=label,gate=gate,requests=len(rows),complete=True));save("network-receipts.json",network_receipts);return q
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

fixture_names=["initial","pulse","cursor","park","return","dial","fall","sine","rc","invalidated","cap"]
rows=json.loads((out/"node22-canonical.json").read_text());assert len(rows)==len(fixture_names)==11 and (out/"node22-canonical.json").read_bytes()==(out/"node24-canonical.json").read_bytes()
assert [x["id"] for x in rows]==fixture_names;fixtures=dict(zip(fixture_names,rows))
for n,x in fixtures.items():(out/("fixture-"+n+".json")).write_bytes(x["raw"].encode())
def capture_blobs(p,tag=None):
 p.wait_for_function("qaBlobs.every(x=>x.sha256!==null)&&qaAllBlobs.every(x=>qaRevokes.includes(x.url))")
 q=p.evaluate("()=>({module:qaBlobs,all:qaAllBlobs,revokes:qaRevokes,source:qaSourceReceipts,fetches:qaSourceFetches})");q.update(page=page_labels[p],tag=tag,url=p.url,ordinal=max(x["documentOrdinal"] for x in requests if x["page"]==page_labels[p] and native_request_path(x["url"])==entry))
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
 rays=p.evaluate("""n=>import('/equipment-prototypes/09-04/current/rig.mjs').then(({T})=>{const s=qaFrame.scene,c=qaFrame.camera,o=s.getObjectByName(n),b=o.geometry.parameters,r=document.querySelector('#instrument').getBoundingClientRect(),visible=x=>{for(;x;x=x.parent)if(!x.visible)return false;return true},rows=[];for(const i of [-.28,0,.28])for(const j of [-.25,0,.25]){const v=o.localToWorld(new T.Vector3(i*b.width,j*b.height,0)).project(c),px=Math.fround(r.x+(v.x+1)*r.width/2),py=Math.fround(r.y+(1-v.y)*r.height/2),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(px-r.x)/r.width-1,1-2*(py-r.y)/r.height),c);const h=ray.intersectObjects(s.children,true).find(z=>visible(z.object));rows.push({point:[px,py],owned:document.elementFromPoint(px,py)===document.querySelector('#instrument'),node:h?.object.name??null})}return rows})""",n)
 final=metric_data(p);q.update(fullPNG=name+".png",fullSHA=sha((out/(name+".png")).read_bytes()),crop=cp.name if cp else None,sha256=sha(cp.read_bytes()) if cp else None,inkCount=len(ink),perpendicularNativeInkHeightPx=height,minHeightPx=min_height,visibleRays=rays,rawBefore=old,rawAfter=raw(p),writesBefore=wr,writesAfter=writes(p),nativeSequenceBefore=seq,nativeSequenceAfter=p.evaluate("qaRenderSeq"),sourceUUIDBefore=source["sourceRoot"]["uuid"],sourceUUIDAfter=final["sourceRoot"]["uuid"],cameraBefore=source["camera"],cameraAfter=final["camera"])
 # Source authenticity, current authority, unchanged geometry and read-only
 # native receipt are not part of the deferred visual relaxation.
 assert q["rawBefore"]==q["rawAfter"] and q["writesBefore"]==q["writesAfter"] and q["nativeSequenceBefore"]==q["nativeSequenceAfter"] and q["sourceUUIDBefore"]==q["sourceUUIDAfter"] and q["cameraBefore"]==q["cameraAfter"],q
 expected_font=116 if n.startswith("Authored_scale_") else {"Authored_controls_title":122,"Authored_display_title":124,"Authored_probe_title":124,"Authored_port_title":128}.get(n,118)
 assert q["texture"]==[768,184] and q["font"]=="bold "+str(expected_font)+"px Arial",q
 predicates=dict(visible=q["visible"],inFrame=bounds_ok,ink=bool(ink),height=height>=min_height,nineOwnRays=len(rays)==9 and all(x["owned"] and x["node"]==n for x in rays))
 q["predicates"]=predicates;q["failedPredicates"]=[k for k,v in predicates.items() if not v];q["complete"]=True
 save(name+"-"+n+"-plaque.json",q)
 if q["failedPredicates"]:
  visual_failures.append(dict(metric=name,node=n,failed=q["failedPredicates"],receipt=name+"-"+n+"-plaque.json",fullPNG=q["fullPNG"],fullSHA=q["fullSHA"],crop=q["crop"]));save("visual-failures.json",visual_failures)
 return q

def metric(p,n,t,card):
 pose(p,n);canvas=p.locator("#instrument");prior=p.viewport_size;style=canvas.get_attribute("style");name=t+"-metric-"+card+"-"+n;eye,target,width,amount=POSES[n]
 try:
  p.set_viewport_size({"width":1840,"height":1360});p.evaluate("window.scrollTo(0,0)")
  canvas.evaluate("c=>{c.style.cssText='position:fixed;left:120px;top:80px;width:1600px;height:1200px;aspect-ratio:auto;max-width:none;max-height:none;margin:0;padding:0;border:0;z-index:2147483000;box-sizing:border-box'}")
  p.wait_for_function("(()=>{const c=document.querySelector('#instrument'),r=c.getBoundingClientRect(),g=c.getContext('webgl2');return r.width===1600&&r.height===1200&&c.width===1600&&c.height===1200&&g.drawingBufferWidth===1600&&g.drawingBufferHeight===1200})()");settle(p)
  g=metric_data(p);cam=g["camera"];prefix="Authored_scale_"+n;scale=1600/width
  rect=canvas.evaluate("""c=>{const r=c.getBoundingClientRect(),g=c.getContext('webgl2'),s=getComputedStyle(c),xs=[r.left+.5,r.left+r.width/2,r.right-.5],ys=[r.top+.5,r.top+r.height/2,r.bottom-.5];return {x:r.x,y:r.y,width:r.width,height:r.height,bufferWidth:g.drawingBufferWidth,bufferHeight:g.drawingBufferHeight,dpr:devicePixelRatio,scrollX,scrollY,border:[s.borderLeftWidth,s.borderRightWidth,s.borderTopWidth,s.borderBottomWidth],padding:[s.paddingLeft,s.paddingRight,s.paddingTop,s.paddingBottom],ownership:xs.flatMap(x=>ys.map(y=>document.elementFromPoint(x,y)===c))}}""")
  ticks=p.evaluate("a=>a.map(n=>msoInspection.project(n))",[prefix+"_tickL",prefix+"_tickR"]);hidden=p.evaluate("a=>a.every(n=>msoInspection.project(n)===null)",["Authored_scale_"+x+"_label" for x in POSES if x!=n]);png=shot(p,name,"#instrument");im=Image.open(out/(name+".png")).convert("RGB")
  row=dict(name=n,theme=t,card=card,rect=rect,metric=g,projectedTicks=ticks,hiddenOtherRulers=hidden,png=png,barPixels=[],plaques=[],sourceMeshes=[]);metrics_rows.append(row);save("metrics.json",metrics_rows)
  assert cam["pose"]==n and cam["width"]==width and cam["zoom"]==1 and cam["backing"]==[1600,1200] and rect["x"]==120 and rect["y"]==80 and rect["width"]==rect["bufferWidth"]==png["width"]==1600 and rect["height"]==rect["bufferHeight"]==png["height"]==1200 and rect["dpr"]==1 and rect["scrollX"]==rect["scrollY"]==0 and all(rect["ownership"]) and rect["border"]==rect["padding"]==["0px"]*4
  assert hidden and abs(math.dist(ticks[0][:2],ticks[1][:2])-amount*.001*scale)<.002 and math.dist(cam["position"],eye)<1e-7 and math.dist(cam["target"],target)<1e-9
  assert g["sourceTriangles"]==26563 and g["historicalTriangles"]==27462 and g["webgl"].startswith("WebGL 2") and g["renderer"]
  assert all(abs(x-y)<1e-6 for x,y in zip([g["source"]["bareBounds"][1][i]-g["source"]["bareBounds"][0][i] for i in range(3)],[.454,.371,.2051]))
  for i in range(9):
   v=p.evaluate("([n,a])=>msoInspection.project(n,a)",[prefix+"_bar",[-amount*.001*.4+i*amount*.001*.1,0,.00031]])
   x,y=map(round,[v[0]-120,v[1]-80]);assert 2<x<1598 and 2<y<1198
   pixels=[im.getpixel((xx,yy)) for xx in range(x-1,x+2) for yy in range(y-1,y+2)];matches=sum(max(abs(a-b) for a,b in zip(q,[240,219,176]))<=18 for q in pixels);row["barPixels"].append(dict(point=[x,y],pixels=pixels,matches=matches));save("metrics.json",metrics_rows)
   if matches<3:visual_failures.append(dict(metric=name,node=prefix+"_bar",index=i,failed=["native bar pixel"],fullPNG=png["name"]+".png",fullSHA=png["sha256"]))
  source=p.evaluate("""()=>{const r=document.querySelector('#instrument').getBoundingClientRect(),c=qaFrame.camera,s=qaFrame.scene,rows=[];s.updateMatrixWorld(true);for(const name of ['Original_MSO64B_metric_source','Original_MSO64B_Palace_dormant_comparator'])s.getObjectByName(name).traverse(o=>{if(!o.isMesh||!o.userData.sourceNode)return;for(let p=o;p;p=p.parent)if(!p.visible)return;const a=o.geometry.attributes.position,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<a.count;i++){const v=c.position.clone().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c),q=[r.x+(v.x+1)*r.width/2,r.y+(1-v.y)*r.height/2,v.z];for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],q[j]);hi[j]=Math.max(hi[j],q[j])}}rows.push({root:name,node:o.name,count:a.count,lo,hi})});return rows}""")
  row["sourceMeshes"]=source;row["sourceVertices"]=sum(x["count"] for x in source);expected=42409 if n.startswith("archived") else 38272
  assert row["sourceVertices"]==expected and {x["root"] for x in source}==({HISTORY} if n.startswith("archived") else {ROOT})
  lo=[min(x["lo"][j] for x in source) for j in range(3)];hi=[max(x["hi"][j] for x in source) for j in range(3)];row["sourceBounds"]=[lo,hi]
  macro={"display":["Display_active"],"controls":["Vertical_scale","Timebase_scale","Trigger_level","Run_key","Single_key"],"port":["Flex_1_barrel"],"probe":["Probe_CH1_TekVPI","Probe_CH1_lead","Probe_CH1_barrel","Probe_CH1_tip"]}.get(n)
  check=source if macro is None else [x for x in source if x["node"] in macro];assert len(check)==(len(source) if macro is None else len(macro))
  row["macroLandmarks"]=[x["node"] for x in check] if macro else []
  # Exact broad source and declared macro landmarks only. A macro can crop
  # unrelated cabinet portions. Native visual failures are deferred, not waived.
  bad=[x["node"] for x in check if not (160<x["lo"][0]<x["hi"][0]<1680 and 110<x["lo"][1]<x["hi"][1]<1250)]
  if bad:visual_failures.append(dict(metric=name,node="source vertices",failed=["frame bounds"],meshes=bad,fullPNG=png["name"]+".png",fullSHA=png["sha256"]))
  def norm(v):m=math.sqrt(sum(x*x for x in v));return [x/m for x in v]
  def cross(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  fwd=norm([b-a for a,b in zip(eye,target)]);right=norm(cross(fwd,[0,1,0]));up=cross(right,fwd);basis=p.evaluate("""t=>{const c=qaFrame.camera,r=document.querySelector('#instrument').getBoundingClientRect();return [[0,0,0],[.001,0,0],[0,.001,0],[0,0,.001]].map(v=>{const q=c.position.clone().set(...v.map((x,i)=>x+t[i])).project(c);return [r.x+(q.x+1)*r.width/2,r.y+(1-q.y)*r.height/2,q.z]})}""",target)
  delta=[[basis[i+1][j]-basis[0][j] for j in (0,1)] for i in range(3)];predicted=[[scale*right[i]*.001,-scale*up[i]*.001] for i in range(3)];row.update(actualBasis=basis,actualDelta=delta,predictedDelta=predicted);assert all(abs(delta[i][j]-predicted[i][j])<.002 for i in range(3) for j in (0,1))
  # Predeclared source-free ambient ROI at top-right. Verify all actual rays
  # meet no visible source/annotation; never choose a background pixel by color.
  roi=[28,28,33,33] if n=="port" else [1528,28,1533,33];roi_image=im.crop(tuple(roi));roi_file=out/(name+"-ambient-roi.png");roi_image.save(roi_file)
  # Port-only fixed left-top region is outside actual full original source
  # vertex bounds; unlike the old covered top-right, never choose by color.
  if n=="port":assert 120+roi[2]<lo[0]
  proof=p.evaluate("""b=>import('/equipment-prototypes/09-04/current/rig.mjs').then(({T})=>{const s=qaFrame.scene,c=qaFrame.camera,r=document.querySelector('#instrument').getBoundingClientRect(),visible=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true},rows=[];for(let y=b[1];y<b[3];y++)for(let x=b[0];x<b[2];x++){const px=r.x+x+.5,py=r.y+y+.5,ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(px-r.x)/r.width-1,1-2*(py-r.y)/r.height),c);const h=ray.intersectObjects(s.children,true).find(z=>visible(z.object));rows.push({point:[px,py],owned:document.elementFromPoint(px,py)===document.querySelector('#instrument'),node:h?.object.name??null})}return rows})""",roi)
  row["background"]={"box":roi,"png":roi_file.name,"sha256":sha(roi_file.read_bytes()),"pixels":[roi_image.getpixel((x,y)) for y in range(5) for x in range(5)],"rays":proof,"data":p.evaluate("()=>({theme:document.documentElement.dataset.theme,body:getComputedStyle(document.body).backgroundColor,scene:qaFrame.scene.background.getHexString()})")}
  if not(len(proof)==25 and all(x["owned"] and x["node"] is None for x in proof)):visual_failures.append(dict(metric=name,node="ambient ROI",failed=["not source-free"],fullPNG=png["name"]+".png",fullSHA=png["sha256"]))
  if n=="display" and p.evaluate("msoInspection.diagnostic().record!==null"):
   screen=p.evaluate("""()=>import('/equipment-prototypes/09-04/current/rig.mjs').then(({T})=>{const s=qaFrame.scene,c=qaFrame.camera,o=s.getObjectByName('Authored_linked_synthetic_display'),r=document.querySelector('#instrument').getBoundingClientRect(),g=o.geometry.parameters,m=o.material.map.image,x=m.getContext('2d'),rows=[];for(const u of [.12,.37,.76])for(const v of [.18,.32,.63,.77]){const a=o.localToWorld(new T.Vector3((u-.5)*g.width,(.5-v)*g.height,0)).project(c),px=r.x+(a.x+1)*r.width/2,py=r.y+(1-a.y)*r.height/2,src=[Math.floor(u*m.width),Math.floor(v*m.height)];rows.push({uv:[u,v],projected:[px,py,a.z],source:src,rgba:Array.from(x.getImageData(...src,1,1).data)})}return {uuid:o.uuid,width:g.width,height:g.height,center:o.position.toArray(),sourceSize:[m.width,m.height],rows,png:m.toDataURL()}})""")
   import base64
   fp=out/(name+"-actual-screen-texture.png");fp.write_bytes(base64.b64decode(screen.pop("png").split(",")[1]));screen["texturePNG"]=dict(path=fp.name,sha256=sha(fp.read_bytes()))
   assert abs(screen["width"]-.34428)<1e-12 and abs(screen["height"]-.19366)<1e-12 and screen["center"]==[-.036,.174,.0935] and screen["sourceSize"]==[1600,900]
   for i,z in enumerate(screen["rows"]):
    x,y=map(round,[z["projected"][0]-120,z["projected"][1]-80]);assert 2<x<1598 and 2<y<1198
    pixels=[im.getpixel((xx,yy)) for xx in range(x-1,x+2) for yy in range(y-1,y+2)];matches=sum(max(abs(a-b) for a,b in zip(q,z["rgba"][:3]))<=12 for q in pixels);z.update(actual=[x,y],pixels=pixels,matches=matches)
    if matches<3:visual_failures.append(dict(metric=name,node="linked screen",index=i,failed=["native composed texture pixel"],fullPNG=png["name"]+".png",fullSHA=png["sha256"]))
   row["linkedScreen"]=screen
  row["scalePlaque"]=native_plaque(p,prefix+"_label",im,name,14)
  for label in LABELS[n]:row["plaques"].append(native_plaque(p,"Authored_"+label,im,name,14))
  save("metrics.json",metrics_rows);save("visual-failures.json",visual_failures);step("actual fixed integral metric "+name,sourceVertices=row["sourceVertices"])
 finally:
  canvas.evaluate("(c,s)=>s===null?c.removeAttribute('style'):c.setAttribute('style',s)",style);p.set_viewport_size(prior);wait(p)
def actual_theme(p):
 return p.evaluate("""async k=>({callbacks:qaCallback,boundary:qaBoundary,underlying:qaUnderlying,sequence:qaRenderSeq,raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,reads:qaReads,passive:qaPassive(),held:(await navigator.locks.query()).held.filter(x=>x.name===k).map(x=>x.name),storage:qaStoreEvents})""",key)
def theme_callback(p,target,read_only=False):
 p.evaluate("qaInstallBoundary()");p.evaluate("qaResetTheme()");old=raw(p);w=writes(p);theme(p,target);p.wait_for_function("qaCallback.some(x=>x.ran&&Number.isInteger(x.sequenceAfter))");settle(p);o=actual_theme(p)
 theme_proofs.append(dict(name="healthy-read-only" if read_only else "healthy-writer",evidence=o));save("theme-proof.json",theme_proofs)
 assert p.evaluate("msoInspection.writable()")!=read_only and o["callbacks"] and o["raw"]==old and o["writes"]==w and o["held"]==[key] and o["passive"]["canvasVisible"] and o["passive"]["probeVisible"]
 for cb in o["callbacks"]:
  b=[x for x in o["boundary"] if x["callbackId"]==cb["id"]];u=[x for x in o["underlying"] if x["callbackId"]==cb["id"]]
  assert len(b)==len(u)==1 and b[0]["returned"] is True and b[0]["thrown"] is None and b[0]["before"]["reads"]+1==b[0]["after"]["reads"] and cb["sequenceAfter"]==cb["sequenceBefore"]+1 and cb["rawBefore"]==cb["rawAfter"]==old
 step("actual original shared healthy callback")
def stale_callback(p,other,external):
 old=raw(p);w=writes(p);p.evaluate("()=>{qaResetTheme();qaHoldShared=true;qaSuppress=true}");p.locator("#theme").click();p.wait_for_function("qaCallback.some(x=>x.held&&!x.ran)&&typeof qaSharedResume==='function'");settle(p);pre=actual_theme(p);raw_set(other,external);p.wait_for_function("qaStoreEvents.some(x=>x.suppressed&&x.relevant)");drift=actual_theme(p)
 p.evaluate("qaSharedResume()");p.wait_for_function("qaCallback.some(x=>x.ran&&Number.isInteger(x.sequenceAfter))");lease_free(p);o=actual_theme(p)
 row=dict(name="stale-controlled-actual-peer",pre=pre,drift=drift,evidence=o,firstPublicGetters=None);theme_proofs.append(row);save("theme-proof.json",theme_proofs);shot(p,"shared-stale-before-getter")
 assert drift["raw"]==external and drift["passive"]["probeVisible"] and drift["passive"]["canvasVisible"] and drift["sequence"]==pre["sequence"] and o["raw"]==external and o["writes"]==w and o["held"]==[] and o["sequence"]==drift["sequence"] and len(o["callbacks"])==1 and not [x for x in o["underlying"] if x["callbackId"] is not None],row
 cb=o["callbacks"][0];b=next(x for x in o["boundary"] if x["callbackId"]==cb["id"]);a=b["after"];assert b["returned"] is False and b["thrown"] is None and b["before"]["reads"]+1==a["reads"] and cb["rawBefore"]==cb["rawAfter"]==external and a["canvasHeld"] and not a["canvasVisible"] and not a["probeVisible"] and all(not x["visible"] for x in a["probeParts"].values()) and a["identity"]=="Unknown saved state" and "No recovered synthetic capture." in a["chart"] and a["resultExportDisabled"] and a["rawExportDisabled"] and a["journalRows"]==0 and a["chartHidden"] and a["reportRows"]==0 and a["sampleRows"]==0 and not a["displayVisible"]
 row["firstPublicGetters"]=unknown(p);save("theme-proof.json",theme_proofs);step("actual original stale shared callback refused before getter")
def loss(p):
 p.evaluate("()=>{qaGL=[];window.qaLoss=document.querySelector('#instrument').getContext('webgl2').getExtension('WEBGL_lose_context');if(!qaLoss)throw Error('Native context-loss extension unavailable');qaLoss.loseContext()}");p.wait_for_function("document.querySelector('#instrument').getContext('webgl2').isContextLost()&&qaGL.some(e=>e.trusted&&e.type==='webglcontextlost'&&e.lost)");lease_free(p)
def restore(p,known=True):
 p.evaluate("qaLoss.restoreContext()");p.wait_for_function("!document.querySelector('#instrument').getContext('webgl2').isContextLost()&&qaGL.some(e=>e.trusted&&e.type==='webglcontextrestored'&&!e.lost)");settle(p);assert p.evaluate("qaGL")==[{"type":"webglcontextlost","trusted":True,"lost":True},{"type":"webglcontextrestored","trusted":True,"lost":False}]
 if known:p.wait_for_function("msoInspection.writable()&&document.querySelector('#instrument').dataset.unrecoveredGraphics==='clear'")
POISON_SHA="6c1d9a8ead6526b61235c88a1c02f715fadea9f93e49a808d4fa36e2d5dfcd88"
def exact_poison(q):
 try:
  original=base64.b64decode(q["originalBase64"],validate=True);mutated=base64.b64decode(q["returnedBase64"],validate=True);v=q["replacement"];n=q["nativeOriginal"]
  return native_source_headers(q) and q["ordinal"]==1 and q["poisoned"] is True and q["originalLength"]==q["returnedLength"]==v["bytes"]==len(original)==len(mutated)==8550 and sha(original)==q["originalSHA"]==SOLVER_SHA and sha(mutated)==q["returnedSHA"]==q["appDigestResult"]==POISON_SHA and mutated==bytes([original[0]^1])+original[1:] and q["originalFirst"]==original[0] and q["returnedFirst"]==mutated[0] and n==dict(nativeResponse=True,nativeMethod=True,bodyUsedBefore=False,invocations=1,bodyUsedAfter=True) and all(v[k] is True for k in ("nativeResponse","nativeMethod","receiverSame","bodyUsedAfter","nativeArrayBuffer","returnedSameBuffer")) and v["bodyUsedBefore"] is False and v["invocations"]==1 and v["argsLength"]==0 and base64.b64decode(v["base64"],validate=True)==mutated and q["appDigestCalls"]==1 and q["appDigestSameBuffer"] is True and q["appDigestAlgorithm"]=="SHA-256"
 except (ValueError,TypeError,KeyError,IndexError):return False
def native_source_headers(h):
 if not h:return False
 z=dict(h["headers"])
 return h["url"]==base+SOLVER_PATH and h["status"]==200 and h["ok"] is True and h["type"]=="basic" and h["redirected"] is False and h["cache"]=="no-store, max-age=0" and h["contentType"]==MIMES[SOLVER_PATH] and h["contentEncoding"] is None and h["contentLength"]==str(SOLVER_BYTES) and h["location"] is None and all(h[k]==z.get(v) for k,v in (("cache","cache-control"),("contentType","content-type"),("contentEncoding","content-encoding"),("contentLength","content-length"),("location","location")))
def held_body_valid(h,stage):
 if not h:return False
 common=(native_source_headers(h) and native_source_headers(h["afterNativeHeaders"]) and h["headers"]==h["afterNativeHeaders"]["headers"] and h["url"]==base+"/equipment/09-04/solver.mjs" and h["status"]==200 and h["cache"]=="no-store, max-age=0" and h["nativeResponse"] is True and h["nativeMethod"] is True and h["prototypeUnchanged"] is True and h["returnedSameResponse"] is True and h["invocations"]==1 and h["receiverSame"] is True and h["argsLength"]==0 and h["bodyUsedBefore"] is False and h["bodyUsedAfter"] is True and h["nativeCompleted"] is True and h["nativeArrayBuffer"] is True and h["bytes"]==8550 and h["sha256"]=="b4041a4c96314cbd153846c75cc26f4eef76e4551ef4f0ed653bd14db5ab3816")
 held=(h["releaseRequested"] is False and h["returned"] is False and h["returnedSameBuffer"] is False and h["appDigestCalls"]==0 and h["appDigestSameBuffer"] is False and h["appDigestAfterRelease"] is False and h["appDigestAlgorithm"] is None)
 released=(h["releaseRequested"] is True and h["returned"] is True and h["returnedSameBuffer"] is True and h["appDigestCalls"]==1 and h["appDigestSameBuffer"] is True and h["appDigestAfterRelease"] is True and h["appDigestAlgorithm"]=="SHA-256")
 optional=(h["releaseRequested"] is True and h["returnedSameBuffer"]==h["returned"] and (released or h["appDigestCalls"]==0 and h["appDigestSameBuffer"] is False and h["appDigestAfterRelease"] is False and h["appDigestAlgorithm"] is None))
 retired=h["releaseRequested"] is True and h["returned"] is True and h["returnedSameBuffer"] is True and h["appDigestCalls"]==0 and h["appDigestSameBuffer"] is False and h["appDigestAfterRelease"] is False and h["appDigestAlgorithm"] is None
 return common and {"held":held,"released":released,"optional":optional,"retired":retired}[stage]
ROOT="Original_MSO64B_metric_source";HISTORY="Original_MSO64B_Palace_dormant_comparator"
PROBE_NAMES=["Probe_CH1_TekVPI","Probe_CH1_lead","Probe_CH1_barrel","Probe_CH1_tip"]
POSES={
 "overview":([.67,.58,.84],[0,.185,.087],.90,100),"front":([0,.185,.90],[0,.185,.087],.75,100),"three":([-.60,.40,.76],[0,.185,.087],.84,100),"rear":([.34,.42,-.80],[0,.185,0],.88,100),
 "display":([-.036,.174,.70],[-.036,.174,.0935],.44,50),"controls":([.178,.185,.64],[.178,.185,.100],.36,50),"port":([-.135,.10,.70],[-.135,.10,.115],.34,50),"probe":([.42,.28,.79],[.065,.055,.185],.70,100),
 "donor":([.67,.58,.84],[0,.185,.087],.90,100),"archivedFront":([0,.185,.90],[0,.185,.087],.75,100),"archivedThree":([-.60,.40,.76],[0,.185,.087],.84,100)}
LABELS={n:[("archive_title" if n.startswith("archived") else {"donor":"original_title","rear":"rear_title","display":"display_title","controls":"controls_title","port":"port_title","probe":"probe_title"}.get(n,"source_title"))] for n in POSES}
# Exact actual object names as authored, not aliases for source components.
LABELS.update(donor=["original_title"],archivedFront=["archive_title"],archivedThree=["archive_title"])
PARK=[.13,0,.09]
def body_ids(m):
 s=m["source"];g=s["groups"];return {"root":m["sourceRoot"]["uuid"],"cabinet":s["cabinet"]["uuid"],"probe":g["probe"]["uuid"],"probeParts":{x["name"]:x["uuid"] for x in g["probeParts"]},"dials":{k:v["uuid"] for k,v in g["dials"].items()},"keys":{k:v["uuid"] for k,v in g["keys"].items()},"display":s["display"]["uuid"],"linkedDisplay":s["linkedDisplay"]["uuid"],"history":m["historical"]["body"]["uuid"]}
def diagnostic(p):return p.evaluate("msoInspection.diagnostic()")
def record(p,n,fixture=None,expect_capture=None):
 e=snapshot(p);assert e and e["id"]=="09-04.MSO64B.CLOSED.IDEAL.CH1";s=e["state"];d=diagnostic(p);rawtext=raw(p);encoded=p.evaluate("JSON.stringify(msoInspection.snapshot())");m=metric_data(p)
 if rawtext is not None:assert encoded==rawtext
 if fixture:assert encoded==fixtures[fixture]["raw"],(n,fixture)
 if expect_capture is not None:assert bool(d["record"])==expect_capture
 assert d["schema"]=="bts.mso64b.runtime-synthetic-diagnostic.v1" and d["reviewRevision"]==s["revision"] and d["captureRequestRevision"]==s["captureRevision"] and d["settings"]==s["settings"] and not any(d["flags"].values())
 r=d["record"]; assert (r is None)==(s["captureRevision"] is None),(n,r,d["error"])
 if r:
  a=r["sampling"];z=r["measurements"];v=r["voltageV"];t=r["timeRelativeS"];c=s["settings"]
  assert r["sampleId"]=="bench-"+c["source"] and r["contactId"]=="CH1" and r["revision"]==1 and r["parentRevision"]==0 and r["kind"]=="simulated" and r["settings"]==c and a["rateHz"]==c["rate"] and a["n"]==len(v)==len(t) and a["triggerIndex"]==(len(v)-1)//4 and t[a["triggerIndex"]]==0 and all(math.isfinite(x) for x in v+t)
  assert abs(z["peakToPeakV"]-(max(v)-min(v)))<1e-12 and abs(z["rmsV"]-math.sqrt(sum(x*x for x in v)/len(v)))<1e-12 and abs(z["lsbV"]-10*c["voltsDiv"]/4095)<1e-12 and 0<=z["clipCount"]<=len(v)
  assert all(abs(q-(i-a["triggerIndex"])*a["intervalS"])<1e-12 for i,q in enumerate(t));assert abs(d["deltaS"]-abs(d["cursors"][1]-d["cursors"][0])*a["intervalS"])<1e-12
  if z["secondEdgeIndex"] is not None:assert z["periodS"]==(z["secondEdgeIndex"]-a["triggerIndex"])*a["intervalS"]
 else:assert d["cursors"] is None and d["deltaS"] is None
 q=dict(name=n,raw=encoded,savedRaw=rawtext,fixture=fixture,writes=writes(p),state=s,diagnosticFile=n+"-diagnostic.json",source=body_ids(m),capture=bool(r));raw_rows.append(q);save(n+"-diagnostic.json",d);save("browser-raw-rows.json",raw_rows);step("exact current synthetic journal "+n,revision=s["revision"],capture=bool(r))
 return d
def chart_clip(a,b):
 # CSS-scale Playwright element screenshot encloses each absolute page edge.
 # Exact stable viewport/scroll is required; no width/height tolerance.
 if a!=b or a["dpr"]!=1 or a["visualScale"]!=1 or a["pageOffset"]!=a["scroll"]:return None
 x,y,w,h=a["rect"];sx,sy=a["scroll"]
 if not all(math.isfinite(v) for v in (x,y,w,h,sx,sy)) or w<=0 or h<=0:return None
 return [math.floor(x+sx),math.floor(y+sy),math.ceil(x+sx+w),math.ceil(y+sy+h)]
def chart_proof(p,n):
 d=diagnostic(p);assert d["record"];old=raw(p);w=writes(p);p.locator("#waveform").scroll_into_view_if_needed();settle(p)
 q=p.evaluate("""()=>{const c=document.querySelector('#waveform'),x=c.getContext('2d'),b=c.getBoundingClientRect(),m=qaFrame.scene.getObjectByName('Authored_linked_synthetic_display'),im=m.material.map.image;return{chart:qaCanvasRows.chart,screen:qaCanvasRows.screen,rect:[b.x,b.y,b.width,b.height],chartSize:[c.width,c.height],chartData:c.toDataURL(),screenData:im.toDataURL(),screenUUID:m.uuid,screenSize:[im.width,im.height],capture:document.querySelector('#capture-status').textContent}}""")
 import base64
 for k in ("chart","screen"):
  f=out/(n+"-"+k+"-native.png");f.write_bytes(base64.b64decode(q.pop(k+"Data").split(",")[1]));q[k+"PNG"]=dict(path=f.name,sha256=sha(f.read_bytes()))
 bounds_capture="""()=>{const b=document.querySelector('#waveform').getBoundingClientRect();return{rect:[b.x,b.y,b.width,b.height],scroll:[scrollX,scrollY],pageOffset:[visualViewport.pageLeft,visualViewport.pageTop],visualScale:visualViewport.scale,dpr:devicePixelRatio}}"""
 before=p.evaluate(bounds_capture);page=shot(p,n+"-chart","#waveform");after=p.evaluate(bounds_capture);edges=chart_clip(before,after)
 q.update(name=n,rawBefore=old,rawAfter=raw(p),writesBefore=w,writesAfter=writes(p),pagePNG=page,diagnosticName=d["record"]["sampleId"],sourceRevision=d["captureRequestRevision"],captureBefore=before,captureAfter=after,absoluteClipEdges=edges)
 save(n+"-chart-capture.json",q)
 assert q["rawBefore"]==q["rawAfter"] and q["writesBefore"]==q["writesAfter"] and q["screenSize"]==[1600,900] and q["rect"]==before["rect"] and edges is not None and [edges[2]-edges[0],edges[3]-edges[1]]==[page["width"],page["height"]],dict(rect=q["rect"],before=before,after=after,edges=edges,png=[page["width"],page["height"]])
 failures=[]
 for k in ("chart","screen"):
  rows=q[k];texts=[z["text"] for z in rows];assert rows and texts[0].startswith("CH1") and "V" in texts and "ms · trigger-relative" in texts
  with Image.open(out/q[k+"PNG"]["path"]) as im:
   assert im.size==tuple(rows[0]["canvas"]) and max(ImageStat.Stat(im.convert("RGB")).stddev)>5
   for z in rows:
    # Native font command + native actual ink crop, not inferred OCR. The
    # baseline-specific DOM Canvas ink may vary with the runtime; retain all.
    box=z["rect"];x0=max(0,int(math.floor(box[0]-2)));x1=min(im.width,int(math.ceil(box[2]+2)));y0=max(0,int(math.floor(box[1]-2)));y1=min(im.height,int(math.ceil(box[3]+2)));z["inkBox"]=[x0,y0,x1,y1]
    if x1<=x0 or y1<=y0:failures.append([k,z["text"],"bounds"]);continue
    crop=im.convert("RGB").crop((x0,y0,x1,y1));target=[int(z["fill"][i:i+2],16) for i in (1,3,5)] if z["fill"].startswith("#") and len(z["fill"])==7 else None
    hit=[(x,y) for y in range(crop.height) for x in range(crop.width) if target and max(abs(a-b) for a,b in zip(crop.getpixel((x,y)),target))<=30];z["inkCount"]=len(hit);z["nativeInkHeight"]=max((y for x,y in hit),default=-1)-min((y for x,y in hit),default=0)+1
    if not hit or z["nativeInkHeight"]<7:failures.append([k,z["text"],"native ink"])
 # Native labels retain exact chart values and units; ticks correspond to original record.
 v=d["record"]["settings"];assert any(x["text"]=="V" for x in q["chart"]) and any(x["text"]=="ms · trigger-relative" for x in q["chart"])
 q["visualFailures"]=failures;charts.append(q);save("charts.json",charts)
 if failures:visual_failures.append(dict(metric=n,node="native chart",failed=failures,fullPNG=page["name"]+".png",fullSHA=page["sha256"]))
 step("actual linked native chart and screen "+n)
def scope_target(p,name,allowed,action,button="left",slow=False,shift=False):
 b=metric_data(p);old=raw(p);w=writes(p);p.locator("#instrument").scroll_into_view_if_needed()
 data=p.evaluate("""([name,review,dir])=>import('/equipment-prototypes/09-04/current/rig.mjs').then(({T,firstHit})=>{const s=qaFrame.scene,c=qaFrame.camera,cn=document.querySelector('#instrument'),r=cn.getBoundingClientRect(),g=s.getObjectByName('Original_MSO64B_metric_source'),o=s.getObjectByName(name);s.updateMatrixWorld(true);const box=new T.Box3().setFromObject(o,true),w=box.getCenter(new T.Vector3()),origin=w.clone().project(c),pt=[r.x+(origin.x+1)*r.width/2,r.y+(1-origin.y)*r.height/2],rows=[];for(const dx of [-.25,0,.25])for(const dy of [-.25,0,.25]){const x=Math.fround(pt[0]+dx),y=Math.fround(pt[1]+dy),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(x-r.x)/r.width-1,1-2*(y-r.y)/r.height),c);rows.push({point:[x,y],owned:document.elementFromPoint(x,y)===cn,hit:firstHit(ray,{root:g},s.children.filter(o=>o!==g),review,dir)})}return {name,world:w.toArray(),point:pt,ndc:origin.toArray(),inner:[innerWidth,innerHeight],rows}})""",[name,not(b["camera"]["pose"]=="donor" or b["camera"]["pose"].startswith("archived")),-1 if shift else 1])
 save("pointer-pre-"+str(len(pointers))+".json",dict(projection=data,allowed=allowed,expected=action,button=button,old=old,writes=w))
 assert all(abs(v)<1 for v in data["ndc"]) and all(0<v<data["inner"][i] for i,v in enumerate(data["point"])) and len(data["rows"])==9 and all(x["owned"] and x["hit"] and x["hit"]["sourceNode"] in allowed and x["hit"]["action"]==action for x in data["rows"]),data
 p.evaluate("""()=>{window.qaPointer=[];for(const kind of ['pointerdown','pointerup'])document.addEventListener(kind,function h(e){document.removeEventListener(kind,h,true);qaPointer.push({kind,trusted:e.isTrusted,x:e.clientX,y:e.clientY,target:e.target.id,pointerId:e.pointerId,primary:e.isPrimary,button:e.button,buttons:e.buttons,pointerType:e.pointerType})},true)}""")
 p.evaluate("v=>{qaMotionFrames=[];qaMotionTrack=true;qaLowFps=v}",slow)
 if shift:p.keyboard.down("Shift")
 try:
  p.mouse.click(*data["point"],button=button)
  if button=="right":p.keyboard.press("Escape")
 finally:
  if shift:p.keyboard.up("Shift")
 wait(p);settle(p);after=metric_data(p);actual=p.evaluate("qaPointer");hit=p.evaluate("msoInspection.hit()");row=dict(name=name,allowed=allowed,operation=action,button=button,projection=data,actual=actual,hit=hit,rawBefore=old,rawAfter=raw(p),writesBefore=w,writesAfter=writes(p),before=body_ids(b),after=body_ids(after));pointers.append(row);save("pointers.json",pointers)
 execute=bool(action) and button=="left";num={"left":0,"middle":1,"right":2}[button];mask={"left":1,"middle":4,"right":2}[button]
 assert len(actual)==2 and [x["kind"] for x in actual]==["pointerdown","pointerup"] and all(x["trusted"] and x["target"]=="instrument" and x["button"]==num and x["primary"] and math.dist([x["x"],x["y"]],data["point"])<=2 for x in actual) and actual[0]["pointerId"]==actual[1]["pointerId"] and actual[0]["buttons"]==mask and actual[1]["buttons"]==0 and row["before"]==row["after"] and (row["rawBefore"]!=row["rawAfter"])==execute and row["writesAfter"]==w+int(execute),row
 if button=="left":assert hit and hit["sourceNode"] in allowed and hit["action"]==action,row
 if execute:motion(p,name+"-"+str(len(pointers)),b,after)
 p.evaluate("()=>{qaMotionTrack=false;qaLowFps=false}");step("trusted actual source gesture "+name+" "+button,operation=action,executed=execute);return data["point"]
def motion(p,label,b,a):
 r=p.evaluate("msoInspection.receipt()");actual=p.evaluate("qaMotionFrames");controlled=p.evaluate("qaLowFps");gaps=[y["time"]-x["time"] for x,y in zip(actual,actual[1:])];q=dict(name=label,receipt=r,nativeDraws=actual,before=body_ids(b),after=body_ids(a),controlled=controlled,gaps=gaps);motions.append(q);save("motions.json",motions)
 assert r and r["notPhysicalTiming"] and r["physicalClearance"] is False and r["actualOperation"] is False and q["before"]==q["after"] and all(y["seq"]==x["seq"]+1 for x,y in zip(actual,actual[1:])) and all(g>=0 for g in gaps)
 if controlled:assert gaps and max(gaps)>=100
 op=r["operation"];group=r["frames"];expected=[];field=None
 if op=="connect":
  expected=r["path"];assert expected in ([[0,0,0],[0,0,.06],PARK],[PARK,[0,0,.06],[0,0,0]]) and r["parts"]==PROBE_NAMES
  key="probe";field="position";positions=[x["parts"]["probe"]["local"] for x in group];native=lambda row:row["probe"]["position"]
 elif op=="single":
  expected=r["path"];assert len(expected)==3 and math.dist(expected[0],expected[2])<1e-12 and abs(expected[1][2]-expected[0][2]+.0015)<1e-12
  k=r["key"];positions=[x["parts"]["keys"][k]["local"] for x in group];name="Authored_"+k.capitalize()+"_key_spring";native=lambda row:row["keys"][name]["position"]
 else:
  assert op in ("vertical","timebase","threshold");expected=[[r["from"]],[r["to"]]];name={"vertical":"Authored_Vertical_scale_axis","timebase":"Authored_Timebase_scale_axis","threshold":"Authored_Trigger_level_axis"}[op]
  angle=lambda q:[2*math.atan2(q[2],q[3])];positions=[angle(x["parts"]["dials"][op]["quaternion"]) for x in group];native=lambda row:angle(row["dials"][name]["quaternion"])
 assert [x["phase"] for x in group]==list(range(len(expected))) and all(math.dist(x,y)<1e-9 for x,y in zip(positions,expected)),q
 idx=-1;matched=[]
 for v in expected:
  for i in range(idx+1,len(actual)):
   if math.dist(native(actual[i]),v)<1e-9:idx=i;matched.append(actual[i]);break
  else:raise AssertionError(("Missing actual ordered source endpoint",label,v))
 for x,y in zip(expected,expected[1:]):
  mid=[(a+b)/2 for a,b in zip(x,y)];assert any(math.dist(native(v),mid)<math.dist(x,y)*.49 for v in actual),q
 for m in matched:
  assert m["probe"]["uuid"]==q["before"]["probe"] and all(m["probeParts"][n]["uuid"]==q["before"]["probeParts"][n] for n in PROBE_NAMES)
 q["matched"]=matched;save("motions.json",motions);step("actual ordered dry source motion "+label)
def ui_action(p,selector,slow=False,expectWrite=True,moving=False):
 old=raw(p);w=writes(p);b=metric_data(p);p.evaluate("v=>{qaMotionTrack=true;qaMotionFrames=[];qaLowFps=v}",slow);p.locator(selector).click();wait(p);settle(p);a=metric_data(p)
 assert (raw(p)!=old)==expectWrite and writes(p)==w+int(expectWrite) and body_ids(a)==body_ids(b)
 if moving:motion(p,selector+"-"+str(len(motions)),b,a)
 p.evaluate("()=>{qaMotionTrack=false;qaLowFps=false}")
def edit(p,k,value):
 old=raw(p);w=writes(p);el=p.locator('[data-setting="'+k+'"]')
 if el.evaluate("e=>e.tagName")== "SELECT":
  options=el.locator("option").evaluate_all("a=>a.map(x=>x.value)");current=options.index(el.input_value());goal=options.index(str(value));assert abs(goal-current)==1;el.focus();el.press("ArrowDown" if goal>current else "ArrowUp");el.press("Tab")
 else:el.fill(str(value));el.press("Tab")
 wait(p);assert raw(p)!=old and writes(p)==w+1 and state(p)["settings"][k]==value and diagnostic(p)["record"] is None;step("trusted typed input "+k,value=value)
def unknown(p,held=True,damaged=False):
 q=p.evaluate("""()=>({snapshot:msoInspection.snapshot(),diagnostic:msoInspection.diagnostic(),metrics:msoInspection.metrics(),receipt:msoInspection.receipt(),frames:msoInspection.frames(),project:msoInspection.project('Probe_CH1_TekVPI'),writable:msoInspection.writable(),canExport:msoInspection.canExport(),canRepair:msoInspection.canRepair(),hit:msoInspection.hit(),passive:qaPassive()})""")
 assert all(q[k] is None for k in ("snapshot","diagnostic","metrics","receipt","project","hit")) and q["frames"]==[] and not q["writable"] and q["canExport"]==damaged and q["passive"]["canvasHeld"]==held
 return q
def passive_unknown(a,held=None):
 assert a["identity"]==a["custody"]==a["mark"]=="Unknown saved state" and not a["probeVisible"] and not a["displayVisible"] and not a["historyVisible"] and all(not x["visible"] for x in a["probeParts"].values()) and a["referenceLabelVisible"] and a["chartHidden"] and a["sampleRows"]==a["reportRows"]==a["journalRows"]==0 and a["rawExportDisabled"] and a["resultExportDisabled"]
 if held is not None:assert a["canvasHeld"]==held and a["canvasVisible"]!=held
def replacement_observer(p,success):
 p.evaluate("""([k,success])=>{window.qaReplacement=null;window.qaReplacementNext=null;const take=()=>({raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,sequence:qaRenderSeq,ordered:qaOrderedCallbacks,event:document.querySelector('#event').textContent,passive:qaPassive()});const ob=new MutationObserver(()=>{if(document.querySelector('#event').textContent.includes(success)){ob.disconnect();qaReplacement=take();requestAnimationFrame(()=>qaReplacementNext=take())}});ob.observe(document.querySelector('#event'),{childList:true,subtree:true,characterData:true})}""",[key,success])
def import_fixture(p,n,answer=True,kind="json",new=False):
 priorCodes=codes(p);old=None if kind=="repair" else raw(p);w=writes(p);before=p.evaluate("qaPassive()");ordered=p.evaluate("qaOrderedCallbacks");success="Damaged record repaired after explicit validation." if kind=="repair" else "New original synthetic scope review started." if new else "Exact original-input session restored after consent;"
 replacement_observer(p,success)
 if new:p.locator("#new-btn").click();decide(p,answer)
 else:upload(p,"fixture-"+n+".json",kind=kind,answer=answer)
 try:p.wait_for_function("qaReplacement!==null&&qaReplacementNext!==null")
 except Exception:save("replacement-timeout-"+n+".json",dict(event=p.locator("#event").inner_text(),raw=raw(p),counts=counts(p),passive=p.evaluate("qaPassive()"),observer=p.evaluate("()=>[qaReplacement,qaReplacementNext]")));raise
 now,later=p.evaluate("()=>[qaReplacement,qaReplacementNext]");expected=fixtures[n]["raw"];z=dict(name=n,kind=kind,new=new,prior=old,priorCodes=priorCodes,writesBefore=w,before=before,immediate=now,nextRAF=later,orderedBefore=ordered);replacements.append(z);save("replacements.json",replacements)
 assert now["raw"]==later["raw"]==raw(p)==expected and now["writes"]==later["writes"]==w+1 and now["ordered"]==later["ordered"]==ordered and now["passive"]["sourceUUID"]==later["passive"]["sourceUUID"]==before["sourceUUID"] and now["passive"]["probe"]["uuid"]==later["passive"]["probe"]["uuid"]==before["probe"]["uuid"]
 assert all(now["passive"]["probeParts"][k]["uuid"]==later["passive"]["probeParts"][k]["uuid"]==before["probeParts"][k]["uuid"] for k in PROBE_NAMES)
 assert now["passive"]["probe"]["position"]==later["passive"]["probe"]["position"]==([0,0,0] if json.loads(expected)["state"]["settings"]["connected"] else PARK)
 assert p.evaluate("msoInspection.receipt()") is None and not p.evaluate("msoInspection.busy()");record(p,"replacement-"+str(len(replacements)),n);step("explicit replacement without fabricated motion "+n)
def native_touch_negative(p,point):
 # Actual Chromium input stream (CDP), not dispatchEvent or forged trust.
 old=raw(p);w=writes(p);p.evaluate("""()=>{window.qaMulti=[];for(const kind of ['pointerdown','pointerup','pointercancel'])document.addEventListener(kind,e=>qaMulti.push({kind,trusted:e.isTrusted,target:e.target.id,primary:e.isPrimary,id:e.pointerId,button:e.button,buttons:e.buttons,type:e.pointerType,x:e.clientX,y:e.clientY}),true)}""")
 cdp=p.context.new_cdp_session(p);x,y=point
 cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":x,"y":y,"id":11},{"x":x+10,"y":y+8,"id":12}]})
 cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]});settle(p);rows=p.evaluate("qaMulti");q=dict(name="actual-mixed-nonprimary-pair",rows=rows,rawBefore=old,rawAfter=raw(p),writesBefore=w,writesAfter=writes(p));save("touch-multipointer.json",q)
 assert q["rawBefore"]==q["rawAfter"] and q["writesBefore"]==q["writesAfter"] and len({r["id"] for r in rows if r["kind"]=="pointerdown"})==2 and any(r["kind"]=="pointerdown" and not r["primary"] for r in rows) and all(r["trusted"] and r["type"]=="touch" and r["target"]=="instrument" for r in rows),q
 p.evaluate("qaMulti=[]");cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":x,"y":y,"id":21}]});cdp.send("Input.dispatchTouchEvent",{"type":"touchCancel","touchPoints":[]});settle(p);z=p.evaluate("qaMulti");r=dict(name="actual-primary-cancel",rows=z,rawBefore=old,rawAfter=raw(p),writesBefore=w,writesAfter=writes(p));save("touch-cancel.json",r)
 assert r["rawBefore"]==r["rawAfter"] and r["writesBefore"]==r["writesAfter"] and any(x["kind"]=="pointercancel" and x["trusted"] for x in z) and all(x["trusted"] for x in z);cdp.detach();step("actual trusted mixed primary/nonprimary and canceled touch negative")
def early_state(p):
 return p.evaluate("""async k=>({raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,reads:qaReads,draws:qaRenderSeq,controller:typeof msoInspection,blobs:qaBlobs.length,sourceAttempts:qaSourceAttempts,sourceFetches:qaSourceFetches,body:qaSourceBody,events:qaStoreEvents,authority:document.querySelector('#authority').textContent,identity:document.querySelector('#fixture').textContent,canvas:document.querySelector('#instrument').dataset.unrecoveredGraphics,visible:getComputedStyle(document.querySelector('#instrument')).visibility==='visible',scene:qaPassive(),held:(await navigator.locks.query()).held.filter(l=>l.name===k).map(l=>({name:l.name,mode:l.mode})),lockEntered:qaLockEntered,lockPassed:qaLockPassed,fontWait:qaFontWait,fontReleased:qaFontReleased,fileWaiting:qaFileWaiting,sourceWait:qaSourceWait})""",key)
def early(p,other,kind,gate):
 label=page_labels[p];old=raw(p);assert old==fixtures["pulse"]["raw"];p.wait_for_function("qaFontWait" if gate=="font" else "qaSourceWait")
 net=ensure_station_network(p,label,want_blob=gate=="font",gate="early-"+gate,receipt_name=label+"-network.json");before=early_state(p);save(label+"-before.json",before)
 assert before["writes"]==before["attempts"]==before["draws"]==0 and before["controller"]=="undefined" and not before["held"] and before["reads"]>=2 and len(before["sourceAttempts"])==6 and all(x["reads"]>=2 and x["writes"]==0 for x in before["sourceAttempts"]) and before["blobs"]==int(gate=="font"),before
 if gate=="source":assert held_body_valid(before["body"],"held") and before["sourceFetches"]==1
 if kind=="B-A":raw_set(other,fixtures["park"]["raw"])
 elif kind=="clear-A":other.evaluate("qaExternalClear()")
 else:other.evaluate("k=>qaExternalRemove(k)",key)
 p.wait_for_function("qaStoreEvents.some(e=>e.relevant&&e.trusted)");raw_set(other,old);p.wait_for_function("qaStoreEvents.filter(e=>e.relevant&&e.trusted).length===2");drift=early_state(p)
 if gate=="source":assert held_body_valid(drift["body"],"held")
 p.evaluate("qaFontRelease()" if gate=="font" else "qaSourceResume()");p.wait_for_function("document.querySelector('#authority').textContent.includes('Startup interrupted')")
 if gate=="source":p.wait_for_function("qaSourceBody.returned===true")
 after=early_state(p);row=dict(name=label,gate=gate,kind=kind,network=net["receiptName"],before=before,drift=drift,after=after);peers.append(row);save("peers.json",peers);shot(p,label)
 assert after["raw"]==old and after["reads"]==drift["reads"]==before["reads"] and after["writes"]==after["attempts"]==after["draws"]==0 and after["controller"]=="undefined" and after["canvas"]=="held" and after["identity"]=="Unknown saved state" and not after["held"] and after["blobs"]==before["blobs"] and after["sourceAttempts"]==before["sourceAttempts"],row
 ev=[e for e in after["events"] if e["trusted"] and e["relevant"]];assert len(ev)==2 and all(e["targetWindow"] and e["currentWindow"] and e["area"]=="local" for e in ev) and ev[1]["newValue"]==list(map(ord,old)),ev
 if kind=="B-A":assert ev[0]["oldValue"]==list(map(ord,old)) and ev[0]["newValue"]==ev[1]["oldValue"]==list(map(ord,fixtures["park"]["raw"]))
 elif kind=="clear-A":assert ev[0]["key"] is None and ev[0]["oldValue"] is None and ev[0]["newValue"] is None and ev[1]["oldValue"] is None
 else:assert ev[0]["key"]==key and ev[0]["oldValue"]==list(map(ord,old)) and ev[0]["newValue"] is None
 if gate=="source":assert held_body_valid(after["body"],"retired") and after["sourceFetches"]==1
 capture_blobs(p,"early-retired");step("actual early native "+gate+" "+kind)
def depart(p,gate):
 label=page_labels[p];preNet=ensure_station_network(p,label,want_blob=gate!="source",gate=gate,receipt_name=label+"-station-network.json");other=peer(p.context,"departure-peer-"+gate);before=early_state(p);old=before["raw"]
 ready={"source":before["sourceWait"] and held_body_valid(before["body"],"held") and before["blobs"]==0 and before["controller"]=="undefined" and before["draws"]==0,"font":before["fontWait"] and not before["fontReleased"] and before["controller"]=="undefined" and before["draws"]==0,"lock":before["lockEntered"]==1 and before["lockPassed"]==0 and before["controller"]=="undefined","file":before["fileWaiting"]==1 and before["controller"]=="object" and before["scene"] is not None and before["scene"]["probeVisible"]}[gate]
 peerBefore=dict(raw=raw(other),writes=writes(other),available=probe(other),held=other.evaluate("async k=>(await navigator.locks.query()).held.filter(l=>l.name===k).map(l=>({name:l.name,mode:l.mode}))",key))
 row=dict(gate=gate,before=before,peerBefore=peerBefore,namedReady=ready,preNetwork=preNet["receiptName"],peerNetwork="departure-peer-"+gate+"-network.json",complete=False);departures.append(row);save("departures.json",departures)
 assert ready and old==fixtures["pulse"]["raw"] and before["reads"]>=2 and before["writes"]==before["attempts"]==peerBefore["writes"]==0 and peerBefore["raw"]==old and before["held"]==peerBefore["held"] and len(before["held"])==int(gate in ("lock","file")) and peerBefore["available"]==(gate in ("source","font")),row
 # Native actual pagehide: earlier explicitly retained passive pre-navigation
 # phase, capture/later currentTarget Window receipt; only same pending promise.
 p.evaluate("""([k,gate])=>{const take=e=>({trusted:e.isTrusted,correct:e.target===window||e.target===document,currentWindow:e.currentTarget===window,persisted:e.persisted,raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,reads:qaReads,draws:qaRenderSeq,controller:typeof msoInspection,sourceWait:qaSourceWait,body:qaSourceBody,blobs:qaBlobs.length,fontWait:qaFontWait,lockEntered:qaLockEntered,lockPassed:qaLockPassed,fileWaiting:qaFileWaiting,canvas:document.querySelector('#instrument').dataset.unrecoveredGraphics,visible:getComputedStyle(document.querySelector('#instrument')).visibility==='visible',identity:document.querySelector('#fixture').textContent,authority:document.querySelector('#authority').textContent,scene:qaPassive(),journalRows:document.querySelector('#journal').children.length,chart:document.querySelector('#capture-status').textContent,chartHidden:document.querySelector('#waveform').hidden,exportDisabled:document.querySelector('#export').disabled,resultDisabled:document.querySelector('#export-diagnostic').disabled});window.addEventListener('pagehide',e=>qaNativeSession.setItem('qa-depart-capture',JSON.stringify(take(e))),{capture:true,once:true});window.addEventListener('pagehide',e=>{qaNativeSession.setItem('qa-depart',JSON.stringify(take(e)));if(gate==='font')qaFontRelease();if(gate==='source')qaSourceResume();if(gate==='lock')qaLockResume();if(gate==='file')qaFileResume();queueMicrotask(()=>qaNativeSession.setItem('qa-depart-microtask',JSON.stringify(take(e))));},{once:true})}""",[key,gate])
 capture_blobs(p,"before-pagehide");p.goto(base+"/qa-peer.html",wait_until="domcontentloaded")
 cap=p.evaluate("JSON.parse(qaNativeSession.getItem('qa-depart-capture'))");after=p.evaluate("JSON.parse(qaNativeSession.getItem('qa-depart'))");micro=p.evaluate("JSON.parse(qaNativeSession.getItem('qa-depart-microtask'))")
 row.update(nativeCapture=cap,nativeAfter=after,microtaskReceipt=micro,postRaw=raw(p),postWrites=writes(p));save("departures.json",departures)
 assert cap and after and all(x["trusted"] and x["correct"] and x["currentWindow"] and x["raw"]==old and x["writes"]==x["attempts"]==0 and x["draws"]==before["draws"] for x in (cap,after)) and after["canvas"]=="held" and not after["visible"] and after["identity"]=="Unknown saved state" and "Page departed" in after["authority"] and after["journalRows"]==0 and after["chartHidden"] and "No recovered synthetic capture." in after["chart"] and after["exportDisabled"] and after["resultDisabled"] and raw(p)==old,row
 if after["scene"]:passive_unknown(after["scene"],True)
 if gate=="source":assert held_body_valid(cap["body"],"held") and held_body_valid(after["body"],"held") and cap["blobs"]==after["blobs"]==0 and cap["controller"]==after["controller"]=="undefined"
 if micro:assert micro["raw"]==old and micro["writes"]==micro["attempts"]==0 and micro["canvas"]=="held" and micro["draws"]==after["draws"]
 post=collect_network(p,label,{"/qa-peer.html":"document"},label+"-post-network.json",gate,peer_only=True);lease_free(other);lease_free(p);peerAfter=dict(raw=raw(other),writes=writes(other),available=probe(other),navigationAvailable=probe(p));row.update(postNetwork=post["receiptName"],peerAfter=peerAfter,complete=True,lateContinuationClaim=False);save("departures.json",departures)
 assert peerAfter["raw"]==old and peerAfter["writes"]==0 and peerAfter["available"] and peerAfter["navigationAvailable"],row
 other.close();step("actual native pagehide "+gate)
def historical_native(p,label):
 p.wait_for_function("qaBitmaps.length===1&&qaBitmaps[0].sha256!==null&&qaBitmaps[0].width!==null");q=p.evaluate("""()=>{const o=qaFrame.scene.getObjectByName('Historical_original_unnamed_node_238'),m=o.material.map;return{bitmap:qaBitmaps,node:o.name,index:o.userData.sourceNodeIndex,originalName:o.userData.originalNodeName,image:[m.image.width,m.image.height],flipY:m.flipY,colorSpace:m.colorSpace,mag:m.magFilter,min:m.minFilter,wrap:[m.wrapS,m.wrapT],uuid:o.uuid,material:o.material.type,sourceTexture:o.material.userData.pinnedEmbeddedTexture}}""")
 assert q["bitmap"]==[{"type":"image/png","bytes":34876,"sha256":"8f19ef06daba3184e27d6a59c09873dd56bee08624950df618dddbae358f5d54","width":1024,"height":576}] and q["index"]==238 and q["originalName"] is None and q["image"]==[1024,576] and q["flipY"] is False and q["colorSpace"]=="srgb" and q["sourceTexture"] is True and q["material"]=="MeshBasicMaterial",q
 save(label+"-historical-texture.json",q);step("exact native historical embedded PNG decode "+label)
def boot_ready_after_gate(p,label):
 wait(p);p.evaluate("document.fonts.ready");p.wait_for_function("qaBlobs.length===1&&qaBlobs[0].sha256!==null&&qaRevokes.includes(qaBlobs[0].url)");g=metric_data(p);assert g["webgl"].startswith("WebGL 2") and g["renderer"];startup.append(dict(label=label,authority=p.locator("#authority").inner_text(),webgl=g["webgl"],renderer=g["renderer"],blobs=p.evaluate("qaBlobs"),revocations=p.evaluate("qaRevokes"),attached=True));save("startup.json",startup)
def check_source_start(p,n):
 q=early_state(p);assert len(q["sourceAttempts"])==6 and len({z["url"] for z in q["sourceAttempts"]})==6 and all(z["reads"]>=2 and z["writes"]==0 for z in q["sourceAttempts"]) and q["sourceFetches"]==1 and q["blobs"]==1;save(n+"-source-start.json",q)
def archive_download(p,n):
 old=raw(p);w=writes(p);f=n+"-archive.csv";name=download(p,"#archive-original",f);actual=(out/f).read_bytes();expected=(dist/"equipment/09-04/example-capture.csv").read_bytes();assert actual==expected and raw(p)==old and writes(p)==w;exports.append(dict(name=n,kind="original exact archive",file=f,sha256=sha(actual),bytes=len(actual),suggested=name,rawBefore=old,rawAfter=raw(p)));save("exports.json",exports)
def run(browser):
 # Ordinary desktop, genuine original controls and current mathematical witness.
 c=ctx(browser,touch=True);p=page_new(c,"desktop")
 check_source_start(p,"desktop");historical_native(p,"desktop");record(p,"initial","initial",False);archive_download(p,"initial");viewport(p,"desktop-initial")
 pose(p,"controls");scope_target(p,"Single_key",["Single_key","Single_key_text"],{"type":"single","p":"single"});d=record(p,"nominal","pulse",True);r=d["record"];assert r["sampling"]["n"]==5001 and r["sampling"]["triggerIndex"]==1250 and r["measurements"]["secondEdgeIndex"]==2250 and r["measurements"]["periodS"]==.001 and r["sampling"]["triggerSourceTimeS"]==.002 and r["measurements"]["peakToPeakV"]==2.4993894993894994 and r["measurements"]["lsbV"]==.001221001221001221
 chart_proof(p,"nominal-dark");theme(p,"light");chart_proof(p,"nominal-light")
 # Actual matched fixed metric scene in each theme; no scale fit or hiding.
 for t in ("dark","light"):
  theme(p,t)
  for n in POSES:metric(p,n,t,"nominal")
 # Explicit actual chart input cursors and exact native reuse of same source.
 pose(p,"display");scope_target(p,"Display_active",["Display_active"],None)
 for k,v in [("cursor-a",0),("cursor-b",5000)]:
  w=writes(p);el=p.locator("#"+k);el.fill(str(v));el.press("Tab");wait(p);assert writes(p)==w+1
 d=record(p,"cursor-expanded",expect_capture=True);assert d["cursors"]==[0,5000] and d["deltaS"]==.005 and d["captureRequestRevision"]==1
 # Real original right and auxiliary native pointer negatives, real
 # nonprimary/mismatched multi-touch and cancel, then primary source positive.
 pose(p,"controls");point=scope_target(p,"Vertical_scale",["Vertical_scale","Vertical_scale_index"],{"type":"vertical","p":1},button="right");scope_target(p,"Vertical_scale",["Vertical_scale","Vertical_scale_index"],{"type":"vertical","p":1},button="middle");native_touch_negative(p,point);pose(p,"controls")
 scope_target(p,"Vertical_scale",["Vertical_scale","Vertical_scale_index"],{"type":"vertical","p":1});record(p,"vertical",expect_capture=False);assert state(p)["settings"]["voltsDiv"]==1
 scope_target(p,"Vertical_scale",["Vertical_scale","Vertical_scale_index"],{"type":"vertical","p":-1},shift=True);assert state(p)["settings"]["voltsDiv"]==.5
 scope_target(p,"Timebase_scale",["Timebase_scale","Timebase_scale_index"],{"type":"timebase","p":1});assert state(p)["settings"]["secDiv"]==.001
 scope_target(p,"Trigger_level",["Trigger_level","Trigger_level_index"],{"type":"threshold","p":1});assert state(p)["settings"]["level"]==1.125
 scope_target(p,"Run_key",["Run_key","Run_key_text"],{"type":"single","p":"run"});record(p,"knob-run",expect_capture=True)
 # Seated source probe vs exposed original actual source port, one dry body.
 pose(p,"port");scope_target(p,"Flex_1_barrel",["Probe_CH1_TekVPI"],{"type":"connect","p":None},slow=True);record(p,"parked-source",expect_capture=False);assert not state(p)["settings"]["connected"]
 assert p.locator("#single-btn").is_disabled();metric(p,"front","light","parked")
 pose(p,"port");scope_target(p,"Flex_1_barrel",["Flex_1_center","Flex_1_dielectric","Flex_1_barrel"],{"type":"connect","p":None},slow=True);record(p,"returned-source",expect_capture=False);assert state(p)["settings"]["connected"]
 pose(p,"front");scope_target(p,"Flex_2_barrel",["Flex_2_center","Flex_2_dielectric","Flex_2_barrel","Flex_2_smart_contacts"],None)
 pose(p,"donor");scope_target(p,"Vertical_scale",["Vertical_scale","Vertical_scale_index"],None)
 # File/import/export explicit current exact typed record. No arbitrary external waveform packet.
 import_fixture(p,"pulse");archive_download(p,"nominal");n="runtime-diagnostic.json";name=download(p,"#export-diagnostic",n);obj=json.loads((out/n).read_text());assert obj["schema"]=="bts.mso64b.runtime-synthetic-diagnostic.v1" and obj["canonicalInput"]==raw(p) and obj["producer"]["userAgent"] and obj["record"]==diagnostic(p)["record"] and not any(obj["flags"].values());exports.append(dict(kind="runtime diagnostic",file=n,sha256=sha((out/n).read_bytes()),bytes=(out/n).stat().st_size,suggested=name));save("exports.json",exports)
 name=download(p,"#export","portable-input.json");assert (out/"portable-input.json").read_text()==fixtures["pulse"]["raw"]
 w=writes(p);upload(p,"fixture-park.json",answer=False);assert raw(p)==fixtures["pulse"]["raw"] and writes(p)==w
 upload(p,"fixture-park.json",answer="escape");assert raw(p)==fixtures["pulse"]["raw"] and writes(p)==w
 upload(p,"fixture-park.json",synthetic=True);settle(p);assert not p.locator("#replacement-consent").is_visible() and writes(p)==w and raw(p)==fixtures["pulse"]["raw"]
 import_fixture(p,"cursor",answer="keyboard")
 # Canonical typed input and distinct same-runtime solver numerical profiles.
 import_fixture(p,"initial",new=True);edit(p,"edge","falling");ui_action(p,"#single-btn",moving=True);record(p,"falling","fall",True);assert diagnostic(p)["record"]["sampling"]["triggerSourceTimeS"]==.0015
 import_fixture(p,"initial",new=True);edit(p,"source","sine");edit(p,"centerV",0);edit(p,"level",0);ui_action(p,"#single-btn",moving=True);record(p,"sine","sine",True);chart_proof(p,"sine-light")
 edit(p,"source","rc");edit(p,"level",.5);ui_action(p,"#run-btn",moving=True);record(p,"rc-current",expect_capture=True);chart_proof(p,"rc-light")
 edit(p,"voltsDiv",.1);ui_action(p,"#single-btn",moving=True);d=record(p,"rc-clipped",expect_capture=True);assert d["record"]["measurements"]["clipCount"]>0
 import_fixture(p,"cap");assert p.locator("#single-btn").is_disabled() and p.locator("#connect-btn").is_disabled() and not p.locator("#new-btn").is_disabled();import_fixture(p,"initial",new=True);import_fixture(p,"pulse")
 # Genuine browser reload, exact same saved canonical input, separate new document
 # source lifecycle and one original Blob in each actual document.
 old=raw(p);capture_blobs(p,"pre-reload");p.reload(wait_until="domcontentloaded");boot_ready_after_gate(p,"desktop-reload");collect_network(p,"desktop",DEPARTURE_ROUTES,"desktop-reload-network.json","real-reload",want_blob=True,ordinal=2);assert raw(p)==old and writes(p)==0;record(p,"actual-reload","pulse",True);historical_native(p,"reload");capture_blobs(p,"post-reload")
 # Native shared actual writer + read-only theme callbacks, then actual peer
 # drift controlled after original callback queued and before own getter.
 theme_callback(p,"light" if p.locator("html").get_attribute("data-theme")=="dark" else "dark");reader=page_new(c,"reader");assert not reader.evaluate("msoInspection.writable()");record(reader,"reader","pulse",True);theme_callback(reader,"light" if reader.locator("html").get_attribute("data-theme")=="dark" else "dark",True);close_station(reader)
 other=peer(c,"shared-peer");stale_callback(p,other,fixtures["park"]["raw"]);capture_blobs(p,"stale");other.close();p.close();c.close()
 # Narrow actual layout and native chart in both themes, separate exact document.
 c=ctx(browser,viewport={"width":390,"height":844},stored=fixtures["pulse"]["raw"]);p=page_new(c,"narrow");record(p,"narrow","pulse",True);viewport(p,"narrow-dark");chart_proof(p,"narrow-dark");theme(p,"light");viewport(p,"narrow-light");chart_proof(p,"narrow-light");close_station(p);c.close()
 # Native context controlled genuine loss/restore, synthetic negatives, raw and
 # original mesh identity; then actual peer clear while graphics lost.
 c=ctx(browser,stored=fixtures["pulse"]["raw"]);p=page_new(c,"gl");other=peer(c,"gl-peer");before=metric_data(p);q=early_state(p)
 p.evaluate("""()=>{const c=document.querySelector('#instrument');for(const t of ['webglcontextlost','webglcontextrestored'])c.dispatchEvent(new Event(t,{bubbles:true,cancelable:true}))}""");settle(p);assert p.evaluate("msoInspection.writable()") and raw(p)==q["raw"] and writes(p)==0
 loss(p);assert not p.evaluate("msoInspection.writable()") and raw(p)==q["raw"];restore(p);assert body_ids(metric_data(p))==body_ids(before);record(p,"gl-restored","pulse",True);contexts.append(dict(name="native genuine loss/restore",before=q,after=early_state(p),events=p.evaluate("qaGL"),body=body_ids(before)));save("contexts.json",contexts)
 loss(p);other.evaluate("qaExternalClear()");p.wait_for_function("qaStoreEvents.some(x=>x.relevant&&x.key===null&&x.trusted)");lease_free(p);a=early_state(p);passive_unknown(a["scene"],True);assert raw(p) is None and writes(p)==0;shot(p,"gl-clear-hidden-before-restore");z=unknown(p);restore(p,False);after=early_state(p);passive_unknown(after["scene"]);assert after["raw"] is None and after["writes"]==0 and not after["held"];contexts.append(dict(name="native loss plus peer clear",before=a,after=after,firstGetter=z,events=p.evaluate("qaGL")));save("contexts.json",contexts);close_station(p);other.close();c.close()
 # Native storage healthy explicit neutral refresh and stale consent refusal.
 c=ctx(browser,stored=fixtures["pulse"]["raw"]);p=page_new(c,"stale-consent");other=peer(c,"stale-consent-peer");upload(p,"fixture-park.json");wait_consent(p);p.evaluate("qaSuppress=true");raw_set(other,fixtures["cursor"]["raw"]);p.wait_for_function("qaStoreEvents.some(x=>x.suppressed&&x.relevant)");pre=early_state(p);decide(p,True);lease_free(p);a=early_state(p);passive_unknown(a["scene"]);assert a["raw"]==fixtures["cursor"]["raw"] and a["writes"]==a["attempts"]==0 and not a["held"];shot(p,"stale-consent-before-getter");z=unknown(p,held=a["scene"]["canvasHeld"]);peers.append(dict(name="stale-consent",before=pre,after=a,firstGetter=z));save("peers.json",peers);close_station(p);other.close();c.close()
 # Exact live raw getter with actual delayed peer notification, and active read denial.
 c=ctx(browser,stored=fixtures["pulse"]["raw"]);p=page_new(c,"stale-getter");other=peer(c,"stale-getter-peer");p.evaluate("qaSuppress=true");pre=early_state(p);raw_set(other,fixtures["park"]["raw"]);p.wait_for_function("qaStoreEvents.some(x=>x.suppressed&&x.relevant)");drift=early_state(p);assert drift["scene"]["probeVisible"] and drift["raw"]==fixtures["park"]["raw"] and drift["draws"]==pre["draws"];assert p.evaluate("msoInspection.metrics()") is None;lease_free(p);a=early_state(p);passive_unknown(a["scene"],True);assert a["draws"]==drift["draws"] and a["writes"]==a["attempts"]==0 and a["raw"]==drift["raw"] and not a["held"];peers.append(dict(name="getter-before-notification",before=pre,drift=drift,after=a,firstGetter=unknown(p)));save("peers.json",peers);shot(p,"getter-stale-held");close_station(p);other.close();c.close()
 c=ctx(browser,stored=fixtures["pulse"]["raw"]);p=page_new(c,"active-denied");pre=early_state(p);p.evaluate("qaDeny=true");assert p.evaluate("msoInspection.snapshot()") is None;lease_free(p);a=early_state(p);passive_unknown(a["scene"],True);assert a["raw"]==pre["raw"] and a["writes"]==a["attempts"]==0 and a["draws"]==pre["draws"];peers.append(dict(name="active-denied",before=pre,after=a,firstGetter=unknown(p)));save("peers.json",peers);close_station(p);c.close()
 # Captured native storage identity remains authoritative even if later global
 # accessor fails: trusted session-area and synthetic own events are inert;
 # genuine actual local-area event invalidates before public getter.
 c=ctx(browser,stored=fixtures["pulse"]["raw"]);p=page_new(c,"area-identities");other=peer(c,"area-identities-peer");p.evaluate("()=>{let f=document.createElement('iframe');f.id='qa-frame';f.src='/qa-peer.html';document.body.append(f)}");p.locator("#qa-frame").wait_for();p.wait_for_function("document.querySelector('#qa-frame').contentDocument?.title==='QA independent origin peer'");collect_network(p,"area-identities",{"/qa-peer.html":"document"},"area-identities-frame-network.json","native-session-frame",peer_only=True)
 p.evaluate("qaDenyAccessor=true");before=early_state(p);denials=p.evaluate("qaDenialReads");p.frame_locator("#qa-frame").locator("body").evaluate("(_e,k)=>qaNativeSession.setItem(k,'session-only')",key);p.wait_for_function("qaStoreEvents.some(x=>x.trusted&&x.area==='session')");p.evaluate("k=>window.dispatchEvent(new StorageEvent('storage',{key:k,storageArea:qaNativeLocal,newValue:'synthetic'}))",key);settle(p);inert=early_state(p);assert inert["raw"]==before["raw"] and inert["scene"]["probeVisible"] and inert["held"]==before["held"] and p.evaluate("qaDenialReads")==denials and not any(x["relevant"] for x in inert["events"])
 raw_set(other,fixtures["park"]["raw"]);p.wait_for_function("qaStoreEvents.some(x=>x.trusted&&x.relevant&&x.area==='local')");lease_free(p);a=early_state(p);passive_unknown(a["scene"]);assert a["raw"]==fixtures["park"]["raw"] and a["writes"]==a["attempts"]==0 and not a["held"] and p.evaluate("qaDenialReads")==denials;shot(p,"captured-area-before-getter");peers.append(dict(name="captured-area",before=before,inert=inert,after=a,firstGetter=unknown(p,held=a["scene"]["canvasHeld"]),denials=denials));save("peers.json",peers);capture_blobs(p,"captured-area");other.close();p.close();c.close()
 # Native selected file read held while actual peer changes record. A stale
 # validated token never presents replacement consent or writes current bytes.
 c=ctx(browser,stored=fixtures["pulse"]["raw"],file_hold=True);p=page_new(c,"stale-file");other=peer(c,"stale-file-peer");upload(p,"fixture-park.json");p.wait_for_function("qaFileWaiting===1&&typeof qaFileResume==='function'");p.evaluate("qaSuppress=true");before=early_state(p);raw_set(other,fixtures["cursor"]["raw"]);p.wait_for_function("qaStoreEvents.some(x=>x.suppressed&&x.relevant)");p.evaluate("qaFileResume()");lease_free(p);a=early_state(p);passive_unknown(a["scene"]);assert a["raw"]==fixtures["cursor"]["raw"] and a["writes"]==a["attempts"]==0 and not p.locator("#replacement-consent").is_visible();peers.append(dict(name="stale-file",before=before,after=a,firstGetter=unknown(p,held=a["scene"]["canvasHeld"])));save("peers.json",peers);close_station(p);other.close();c.close()
 # Quota failure cannot fabricate new input or source paint.
 c=ctx(browser,stored=fixtures["pulse"]["raw"]);p=page_new(c,"quota");p.evaluate("qaQuota=true");p.locator("#connect-btn").click();lease_free(p);a=early_state(p);passive_unknown(a["scene"],True);assert a["raw"]==fixtures["pulse"]["raw"] and a["writes"]==0 and a["attempts"]==1;shot(p,"quota-before-getter");peers.append(dict(name="quota-refusal",after=a,firstGetter=unknown(p)));save("peers.json",peers);close_station(p);c.close()
 # Actual corrupt UTF16 exact code units without sending surrogate strings
 # through the driver; deliberate verified native chooser repair.
 c=ctx(browser);other=peer(c,"corrupt-seed");units=[98,97,100,0xd800,0,0xdc00,0xffff];other.evaluate("([k,u])=>qaExternalSet(k,String.fromCharCode(...u))",[key,units]);assert codes(other)==units
 p=page_new(c,"corrupt",ready=False);p.wait_for_function("typeof msoInspection==='object'&&msoInspection.canRepair()");p.evaluate("document.fonts.ready");ensure_station_network(p,"corrupt");assert codes(p)==units and p.evaluate("msoInspection.canExport()");n="damaged.utf16le.bin";download(p,"#export",n);assert (out/n).read_bytes()==struct.pack("<"+"H"*len(units),*units);files.append(dict(name="malformed-numeric-units",units=units,file=n,bytes=(out/n).stat().st_size,sha256=sha((out/n).read_bytes())));save("native-files.json",files)
 import_fixture(p,"pulse",kind="repair");assert raw(p)==fixtures["pulse"]["raw"];close_station(p);other.close();c.close()
 # Exact initial native storage denial: source assets never requested, no
 # source digest/Blob/renderer/lease, even when a prior saved raw exists.
 noSource={k:v for k,v in DEPARTURE_ROUTES.items() if v!="fetch"}
 for label,options in (("denied-read",{"deny":True}),("denied-accessor",{"deny_accessor":True})):
  c=ctx(browser,stored=fixtures["pulse"]["raw"],**options);p=page_new(c,label,ready=False);p.wait_for_function("document.querySelector('#authority').textContent.includes('Storage read refused before startup')");p.evaluate("document.fonts.ready");ensure_station_network(p,label,expected=noSource,want_blob=False);a=early_state(p)
  assert a["raw"]==fixtures["pulse"]["raw"] and a["sourceAttempts"]==[] and a["sourceFetches"]==0 and a["blobs"]==a["draws"]==a["writes"]==a["attempts"]==0 and a["controller"]=="undefined" and not a["held"] and a["canvas"]=="held" and a["reads"]==(1 if label=="denied-read" else 0)
  stacks=p.evaluate("qaDeniedAccessorStacks");assert (any("/equipment-prototypes/09-04/current/app.mjs" in z for z in stacks) if label=="denied-accessor" else stacks==[]);a["deniedAccessorStacks"]=stacks;capture_blobs(p,"denied");peers.append(dict(name=label,after=a));save("peers.json",peers);shot(p,label);p.close();c.close()
 # Actual source poison first is refused; poison-second armed but never a second
 # original source request. Native original transport and exact module evidence.
 c=ctx(browser,stored=fixtures["pulse"]["raw"],poison=True);p=page_new(c,"poison-first",ready=False);p.wait_for_function("document.querySelector('#authority').textContent.includes('Source digest mismatch')");p.wait_for_function("qaSourceReceipts.length===1&&typeof qaSourceReceipts[0].appDigestResult==='string'");p.evaluate("document.fonts.ready");ensure_station_network(p,"poison-first",want_blob=False);a=early_state(p);q=p.evaluate("qaSourceReceipts");assert len(q)==1 and exact_poison(q[0]) and a["blobs"]==a["draws"]==a["writes"]==a["attempts"]==0 and a["controller"]=="undefined" and a["raw"]==fixtures["pulse"]["raw"] and not a["held"] and a["canvas"]=="held" and a["scene"] is None
 for label,field in (("original","originalBase64"),("mutated","returnedBase64")):
  b=base64.b64decode(q[0][field],validate=True);(out/("poison-first-"+label+".bin")).write_bytes(b)
 capture_blobs(p,"poison-first");peers.append(dict(name="poison-first",after=a,source=q));save("peers.json",peers);p.close();c.close()
 c=ctx(browser,stored=fixtures["pulse"]["raw"],poison_second=True);p=page_new(c,"poison-second");check_source_start(p,"poison-second");assert len(p.evaluate("qaSourceReceipts"))==1 and not p.evaluate("qaSourceReceipts[0].poisoned");record(p,"poison-second","pulse",True);close_station(p);c.close()
 # Positive exact held body finishes natively before release, same native
 # ArrayBuffer receives exactly one original app digest; no early controller.
 c=ctx(browser,stored=fixtures["pulse"]["raw"],source_hold=True);p=page_new(c,"held-positive",ready=False);p.wait_for_function("qaSourceWait");ensure_station_network(p,"held-positive",want_blob=False,gate="same-native-body-before-release");a=early_state(p);assert held_body_valid(a["body"],"held") and a["reads"]>=2 and a["blobs"]==a["draws"]==a["writes"]==0 and a["controller"]=="undefined" and not a["held"];p.evaluate("qaSourceResume()");boot_ready_after_gate(p,"held-positive");b=early_state(p);assert held_body_valid(b["body"],"released") and b["raw"]==a["raw"] and b["writes"]==0;peers.append(dict(name="same-native-buffer-positive",before=a,after=b));save("peers.json",peers)
 # This document gained exactly one genuine Blob request after held phase.
 # Separate full network receipt includes the original same native body.
 collect_network(p,"held-positive",DEPARTURE_ROUTES,"held-positive-full-network.json","same-native-body-complete",want_blob=True);capture_blobs(p,"positive");record(p,"held-positive","pulse",True);p.close();c.close()
 # Native body held, notification deliberately delayed: exact live raw
 # itself retires startup before product digest, not event-only protection.
 c=ctx(browser,stored=fixtures["pulse"]["raw"],source_hold=True);p=page_new(c,"early-no-notify",ready=False);p.wait_for_function("qaSourceWait");ensure_station_network(p,"early-no-notify",want_blob=False);other=peer(c,"early-no-notify-peer");before=early_state(p);p.evaluate("qaSuppress=true");raw_set(other,fixtures["park"]["raw"]);p.wait_for_function("qaStoreEvents.some(x=>x.suppressed&&x.relevant)");p.evaluate("qaSourceResume()");p.wait_for_function("document.querySelector('#authority').textContent.includes('Exact saved scope input changed before startup')");p.wait_for_function("qaSourceBody.returned");a=early_state(p);assert held_body_valid(a["body"],"retired") and a["blobs"]==a["draws"]==a["writes"]==a["attempts"]==0 and a["controller"]=="undefined" and a["raw"]==fixtures["park"]["raw"] and not a["held"];raw_set(other,fixtures["pulse"]["raw"]);settle(p);z=early_state(p);assert z["controller"]=="undefined" and z["draws"]==z["writes"]==0 and z["raw"]==fixtures["pulse"]["raw"] and z["canvas"]=="held";peers.append(dict(name="early-no-notify",before=before,after=a,reverted=z));save("peers.json",peers);capture_blobs(p,"silent-drift");other.close();p.close();c.close()
 for gate in ("source","font"):
  for kind in ("B-A","clear-A","remove-A"):
   label="early-"+gate+"-"+kind;c=ctx(browser,stored=fixtures["pulse"]["raw"],source_hold=gate=="source",font=gate=="font");p=page_new(c,label,ready=False);p.wait_for_function("qaSourceWait" if gate=="source" else "qaFontWait");other=peer(c,label+"-peer");early(p,other,kind,gate);other.close();p.close();c.close()
 for gate in ("source","font","lock","file"):
  label="pagehide-"+gate;c=ctx(browser,stored=fixtures["pulse"]["raw"],source_hold=gate=="source",font=gate=="font",lock_hold=gate=="lock",file_hold=gate=="file");p=page_new(c,label,ready=gate=="file")
  if gate=="source":p.wait_for_function("qaSourceWait")
  elif gate=="font":p.wait_for_function("qaFontWait")
  elif gate=="lock":p.wait_for_function("qaLockEntered===1&&typeof qaLockResume==='function'")
  else:upload(p,"fixture-park.json");p.wait_for_function("qaFileWaiting===1&&typeof qaFileResume==='function'")
  depart(p,gate);p.close();c.close()
 # Actual theme pair contrast from predeclared source-free native 5×5 patch.
 pairs=[]
 for n in POSES:
  a,b=[next(x for x in metrics_rows if x["name"]==n and x["theme"]==t and x["card"]=="nominal") for t in ("dark","light")];distances=[math.dist(x,y) for x,y in zip(a["background"]["pixels"],b["background"]["pixels"])];pair=dict(pose=n,dark=a["png"]["name"],light=b["png"]["name"],distances=distances);pairs.append(pair)
  if min(distances)<=40:visual_failures.append(dict(metric=n,node="ambient matched theme",failed=["native contrast"],fullPNG=a["png"]["name"]+".png",fullSHA=a["png"]["sha256"]))
 save("theme-pairs.json",pairs);step("actual native matched theme pairs",count=len(pairs))
browser_version=None;passed=False;material_complete=False
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=args.chrome,headless=False,args=FLAGS)
  browser_version=browser.version;save("actual-browser.json",dict(version=browser_version,executable=args.chrome,flags=FLAGS,headless=False))
  try:run(browser)
  finally:browser.close()
 # All actual HTTP/Blob requests have retained complete lifecycle, never a
 # blanket exception or fabricated response. Distinct original document
 # proof can be retained twice at a held native source stage without re-fetch.
 assert not errors and not dialogs,(errors,dialogs)
 assert all(exact_lifecycle(r["requestId"]) for r in requests)
 assert all(native_request_path(r["url"]) is not None for r in requests)
 assert all(q["complete"] for q in departures) and len(departures)==4
 assert len(metrics_rows)==23 and len(raw_rows)==25 and len(pointers)==13 and len(motions)==12 and len(charts)==6 and len(replacements)==8 and len(contexts)==2 and len(layouts)==3
 assert all(x["complete"] for x in network_receipts) and all(x["complete"] for x in cdp_receipts) and len(cdp_receipts)==len(network_receipts)==52 and len(requests)==787 and len(peers)==17 and len(files)==12 and len(theme_proofs)==3
 # Every actual browser request belongs to at least one retained exact native
 # response body receipt; pair-held original source receipts are not re-fetches.
 covered=set()
 for q in network_receipts:
  body=json.loads((out/q["name"]).read_text());assert body["complete"];covered.update(body["requestIds"])
 assert covered=={x["requestId"] for x in requests}
 assert cdp_icon_roster(cdp_events,http_rows,cdp_icons,base)
 save("cdp-auto-icons.json",[dict(page=k[0],**v) for k,v in cdp_icons.items()])
 named=[json.loads((out/q["name"]).read_text()) for q in cdp_receipts];roster=cdp_module_roster(cdp_events,named,blob_pages);save("cdp-module-roster.json",roster);assert len(roster["actualScriptParsed"])==20
 assert all(len(q["module"])<=1 for q in blob_pages) and all(x["sha256"]==SOLVER_SHA and x["bytes"]==SOLVER_BYTES and x["url"] in q["revokes"] for q in blob_pages for x in q["module"])
 material_complete=True;save("visual-failures.json",visual_failures);assert not visual_failures,("Strict final visual-only gate",visual_failures);passed=True
except Exception as error:
 save("failure.json",dict(type=type(error).__name__,message=str(error),traceback=traceback.format_exc(),lastRecordedStep=events[-1]["step"] if events else None));raise
finally:
 for n,v in (("events",events),("screens",screens),("errors",errors),("requests",requests),("console",console),("dialogs",dialogs),("metrics",metrics_rows),("pointers",pointers),("motions",motions),("browser-raw-rows",raw_rows),("native-files",files),("replacements",replacements),("contexts",contexts),("startup",startup),("peers",peers),("layouts",layouts),("charts",charts),("theme-proof",theme_proofs),("blob-pages",blob_pages),("visual-failures",visual_failures),("request-lifecycle",network_events),("departures",departures),("network-receipts",network_receipts),("cdp-receipts",cdp_receipts),("exports",exports)):save(n+".json",v)
 save("summary.json",dict(passQA=passed,materialComplete=material_complete,visualFailures=len(visual_failures),departureCases=sum(x["complete"] for x in departures),requestLifecycleEvents=len(network_events),pendingRequestIds=[r["requestId"] for r in requests if not any(x["kind"] in ("browser-requestfinished","browser-requestfailed") for x in request_group(r["requestId"]))],scope="Actual standard published source candidate, MSO64B documentary source and bounded original ideal single-channel synthetic numerical witness; no actual instrument operation, measurement, calibration, cross-device transfer, native Palace or physical Quest, no production integration.",events=len(events),screens=len(screens),metrics=len(metrics_rows),pointers=len(pointers),motions=len(motions),nativeFiles=len(files),replacements=len(replacements),contexts=len(contexts),peers=len(peers),layouts=len(layouts),charts=len(charts),rawRows=len(raw_rows),themeProofs=len(theme_proofs),blobPages=len(blob_pages),networkReceipts=len(network_receipts),cdpReceipts=len(cdp_receipts),cdpEventCount=len(cdp_events),autoFaviconReceipts=len(cdp_icons),errors=errors,dialogs=dialogs,consoleTypes=sorted({x["type"] for x in console}),consoleCount=len(console),browser=browser_version,flags=FLAGS));srv.shutdown()
