"""One real headful Chromium run of standard-built dist; VIOS documentary dry source and independent archive analysis only."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread,Lock
from urllib.parse import urlsplit
import argparse,json,math,hashlib,traceback,struct,time
from PIL import Image,ImageStat,ImageDraw
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser();P.add_argument("--chrome",required=True);P.add_argument("--public",required=True);P.add_argument("--out",required=True);args=P.parse_args()
out=Path(args.out);out.mkdir(parents=True,exist_ok=True);dist=Path(args.public).resolve();key="bts.instrument.07-02.current.v1";entry="/equipment-prototypes/07-02/current/index.html";lock=Lock()
FLAGS=["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--force-device-scale-factor=1"]
def sha(b):return hashlib.sha256(b).hexdigest()
def hs(s):return sha(s.encode()) if s is not None else None
def save(n,o):(out/n).write_text(json.dumps(o,indent=2,ensure_ascii=True,allow_nan=False)+"\n")
def prov(o):
 with lock,(out/"responses.jsonl").open("a") as f:f.write(json.dumps(o,ensure_ascii=True,allow_nan=False)+"\n")
# Evidence-only local server: precisely two pinned UTF-8 Markdown files.
# Do not let DevTools guess a legacy single-byte charset, or change bytes,
# source files, product fetch behavior, or any unrelated route MIME type.
UTF8_MARKDOWN_ROUTES=frozenset(("/equipment/07-02/geometry/model-notes.md","/equipment/07-02/records/evidence.md"))
class Quiet(SimpleHTTPRequestHandler):
 def guess_type(self,path):
  if self.path in UTF8_MARKDOWN_ROUTES:return "text/markdown; charset=utf-8"
  return super().guess_type(path)
 def end_headers(self):
  self.send_header("Cache-Control","no-store, max-age=0");super().end_headers()
 def log_message(self,*a):pass
 def do_GET(self):
  if self.path=="/qa-peer.html":
   b=b"<!doctype html><title>QA independent origin peer</title>";self.send_response(200);self.send_header("Content-Type","text/html");self.send_header("Content-Length",str(len(b)));self.end_headers();self.wfile.write(b);return
  return super().do_GET()
 def log_request(self,code="-",size="-"):prov(dict(kind="http",url="http://"+str(self.headers.get("Host"))+self.path,method=self.command,status=int(code) if str(code).isdigit() else str(code)))
srv=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(dist)));Thread(target=srv.serve_forever,daemon=True).start();base=f"http://127.0.0.1:{srv.server_port}";url=base+entry
blob_pages=[];page_labels={};events=[];screens=[];crops=[];errors=[];requests=[];console=[];dialogs=[];metrics_rows=[];pointers=[];motions=[];raw_rows=[];files=[];replacements=[];contexts=[];startup=[];peers=[];layouts=[];charts=[];exports=[];science=[];theme_proofs=[];screen_headings=[];authority_cases=[];visual_failures=[];network_events=[];request_ids={};network_responses={};departures=[]
def step(title,**v):
 events.append(dict(step=title,**v));save("events.json",events);print(title,flush=True)
def snapshot(p):return p.evaluate("viosInspection.snapshot()")
def state(p):return snapshot(p)["state"]
def raw(p):return p.evaluate("k=>qaPeek(k)",key)
def codes(p):return p.evaluate("k=>{const s=qaPeek(k);return s===null?null:Array.from({length:s.length},(_,i)=>s.charCodeAt(i))}",key)
def counts(p):return p.evaluate("()=>({reads:qaReads,writes:qaWrites,attempts:qaAttempts})")
def writes(p):return counts(p)["writes"]
def metric_data(p):return p.evaluate("viosInspection.metrics()")
def wait(p):p.wait_for_function("window.viosInspection!==undefined&&!viosInspection.busy()",timeout=30000)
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
const K='bts.instrument.07-02.current.v1',area=localStorage,sessionArea=sessionStorage,get=Storage.prototype.getItem,set=Storage.prototype.setItem,clear=Storage.prototype.clear;
window.qaNativeLocal=area;window.qaNativeSession=sessionArea;window.qaDenyAccessor=false;window.qaDenialReads=0;
const ld=Object.getOwnPropertyDescriptor(window,'localStorage');Object.defineProperty(window,'localStorage',{configurable:true,get(){if(qaDenyAccessor){qaDenialReads++;throw Error('test-only accessor denial')}return area}});
window.qaReads=0;window.qaWrites=0;window.qaAttempts=0;window.qaDeny=DENY;window.qaQuota=false;window.qaSuppress=false;window.qaStoreEvents=[];window.qaGL=[];window.qaBlobs=[];
window.qaPeek=k=>get.call(area,k);window.qaExternalSet=(k,v)=>set.call(area,k,v);window.qaExternalClear=()=>clear.call(area);
Storage.prototype.getItem=function(k){if(this===area&&k===K){qaReads++;if(qaDeny)throw Error('test-only read denial')}return get.call(this,k)};
Storage.prototype.setItem=function(k,v){if(this===area&&k===K){qaAttempts++;if(qaQuota)throw new DOMException('test-only quota','QuotaExceededError');const q=set.call(this,k,v);qaWrites++;return q}return set.call(this,k,v)};
window.addEventListener('storage',e=>{const relevant=e.isTrusted&&e.storageArea===area&&(e.key===K||e.key===null);qaStoreEvents.push({key:e.key,trusted:e.isTrusted,relevant,area:e.storageArea===area?"local":e.storageArea===sessionArea?"session":"other",clear:e.newValue===null,suppressed:relevant&&qaSuppress,oldValue:e.oldValue,newValue:e.newValue});if(relevant&&qaSuppress)e.stopImmediatePropagation()},true);
for(const type of ['webglcontextlost','webglcontextrestored'])document.addEventListener(type,e=>{if(e.target.id==='instrument')qaGL.push({type,trusted:e.isTrusted,lost:e.target.getContext('webgl2').isContextLost()})},true);
const nativeCreate=URL.createObjectURL.bind(URL),nativeRevoke=URL.revokeObjectURL.bind(URL);window.qaRevokes=[];window.qaAllBlobs=[];URL.createObjectURL=blob=>{const u=nativeCreate(blob);qaAllBlobs.push({url:u,type:blob.type,bytes:blob.size});if(blob.type==='text/javascript'){const row={url:u,bytes:blob.size,type:blob.type,sha256:null};qaBlobs.push(row);blob.arrayBuffer().then(b=>crypto.subtle.digest('SHA-256',b)).then(v=>row.sha256=[...new Uint8Array(v)].map(n=>n.toString(16).padStart(2,'0')).join(''))}return u};URL.revokeObjectURL=u=>{qaRevokes.push(u);return nativeRevoke(u)};
let viewer;const observed=new WeakSet(),SOURCE='Original_VIOS160i_metric_source';
window.qaMotionTrack=false;window.qaMotionFrames=[];window.qaLowFps=false;window.qaFrame=null;window.qaRenderSeq=0;window.qaTrack=false;window.qaUnderlying=[];window.qaBoundary=[];window.qaCallback=[];window.qaCBID=0;window.qaActiveCB=null;window.qaOrderedCallbacks=0;window.qaRenderer=null;window.qaHoldShared=false;window.qaSharedResume=null;
const visible=o=>{if(!o)return false;for(;o;o=o.parent)if(!o.visible)return false;return true};
function passive(scene,camera){const root=scene.getObjectByName(SOURCE),ind=scene.getObjectByName('Authored_virtual_occupancy_indicators'),c=document.querySelector('#instrument'),id=x=>document.querySelector(x);
 const outer=root?.getObjectByName('OuterDoorPivot'),glass=root?.getObjectByName('GlassDoorPivot'),A=ind?.getObjectByName('Authored_inert_VIOS-A'),B=ind?.getObjectByName('Authored_inert_VIOS-B');
 const model=o=>o?{uuid:o.uuid,world:o.matrixWorld.toArray(),quaternion:o.quaternion.toArray(),position:o.position.toArray(),visible:visible(o)}:null;
 return {sceneUUID:scene.uuid,cameraUUID:camera.uuid,sourceUUID:root?.uuid??null,sourceRest:model(root),outer:model(outer),glass:model(glass),samples:{A:model(A),B:model(B)},sourceVisible:visible(root),indicatorsVisible:visible(ind),referenceLabelVisible:visible(scene.getObjectByName('Authored_unknown_reference_title')),canvasVisible:getComputedStyle(c).visibility==='visible'&&c.dataset.unrecoveredGraphics!=='held',canvasHeld:c.dataset.unrecoveredGraphics==='held',identity:id('#fixture').textContent,custody:id('#position').textContent,doorState:id('#mark').textContent,chart:id('#geometry-chart').textContent,rawExportDisabled:id('#export').disabled,resultExportDisabled:id('#export-diagnostic').disabled,journalRows:id('#journal').children.length}
}
window.qaPassive=()=>qaFrame?passive(qaFrame.scene,qaFrame.camera):null;
Object.defineProperty(window,'BTSViewer',{configurable:true,get:()=>viewer,set(value){if(!value?.attach){viewer=value;return}viewer=Object.freeze({...value,attach(renderer){const r=value.attach(renderer);if(r.domElement?.id==='instrument'&&!observed.has(r)){observed.add(r);qaRenderer=r;const attached=r.render.bind(r);r.render=(scene,camera)=>{const pre=qaTrack?{callbackId:qaActiveCB,raw:get.call(area,K),...passive(scene,camera)}:null;const result=attached(scene,camera);qaFrame={scene,camera,sequence:++qaRenderSeq};if(qaMotionTrack){const part=n=>{const o=scene.getObjectByName(n);return o?{uuid:o.uuid,quaternion:o.quaternion.toArray(),position:o.position.toArray(),world:o.matrixWorld.elements.slice(12,15)}:null};qaMotionFrames.push({seq:qaRenderSeq,time:performance.now(),outer:part('OuterDoorPivot'),glass:part('GlassDoorPivot'),grip:part('OuterDoorGrip'),latch:part('GlassLatchHandle'),A:part('Authored_inert_VIOS-A'),B:part('Authored_inert_VIOS-B')})}if(pre)qaUnderlying.push({...pre,sequence:qaRenderSeq});return result}}return r}})}});
window.qaInstallBoundary=()=>{const r=qaRenderer,f=qaFrame,station=r?.render;if(!r||!f||r.domElement!==document.querySelector('#instrument')||typeof station!=='function')throw Error('Actual attached renderer absent');const guard=Function.prototype.toString.call(station);if(!guard.includes('if(active)return false')||!guard.includes('permit()!==true')||!guard.includes('attached(...args)'))throw Error('Actual final station guard missing');
 const capture=(scene,camera)=>({sequence:qaRenderSeq,raw:get.call(area,K),reads:qaReads,writes:qaWrites,sameScene:scene===qaFrame?.scene,sameCamera:camera===qaFrame?.camera,...passive(scene,camera)});
 r.render=function(scene,camera){if(!qaTrack)return station.call(this,scene,camera);const w={callbackId:qaActiveCB,receiver:this===r,before:capture(scene,camera),returned:null,thrown:null};try{const x=station.call(this,scene,camera);w.returned=x??null;return x}catch(e){w.thrown=String(e);throw e}finally{w.after=capture(scene,camera);qaBoundary.push(w)}};
 return {guard,attached:r.domElement.hasAttribute('data-bts-3d'),sequence:f.sequence,...passive(f.scene,f.camera)}
};
const nativeFetch=fetch.bind(window),nativeResponseBody=Response.prototype.arrayBuffer,nativeDigest=crypto.subtle.digest;window.qaSourceWait=false;window.qaSourceResume=null;window.qaSourceFetches=0;window.qaSourceReceipts=[];window.qaSourceBody=null;
let heldResponse=null,heldBuffer=null;
if(HOLD_SOURCE)Object.defineProperty(crypto.subtle,'digest',{configurable:true,writable:true,value:function(...a){if(heldBuffer!==null&&a[1]===heldBuffer){const q=qaSourceBody;q.appDigestCalls++;q.appDigestAlgorithm=a[0];q.appDigestSameBuffer=true;q.appDigestAfterRelease=q.releaseRequested&&q.returnedSameBuffer&&q.returned}return Reflect.apply(nativeDigest,this,a)}});
window.fetch=async(...a)=>{const r=await nativeFetch(...a);if(String(a[0]).endsWith('/equipment/07-02/solver.mjs')){qaSourceFetches++;const q={url:r.url,status:r.status,cache:r.headers.get('cache-control'),ordinal:qaSourceFetches,poisoned:false};qaSourceReceipts.push(q);if((POISON_FIRST&&qaSourceFetches===1)||(POISON_SECOND&&qaSourceFetches===2)){const b=new Uint8Array(await r.arrayBuffer());q.originalLength=b.length;const dig=async v=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',v))].map(x=>x.toString(16).padStart(2,'0')).join('');q.originalSHA=await dig(b);b[0]^=1;q.returnedSHA=await dig(b);q.returnedLength=b.length;q.poisoned=true;return new Response(b,{status:200})}
 if(HOLD_SOURCE){if(qaSourceFetches!==1||heldResponse!==null||r.arrayBuffer!==nativeResponseBody||r.bodyUsed)throw Error('Held source must be one untouched native response');heldResponse=r;
  const h=qaSourceBody={url:r.url,status:r.status,cache:r.headers.get('cache-control'),nativeResponse:r instanceof Response,nativeMethod:r.arrayBuffer===nativeResponseBody,prototypeUnchanged:Response.prototype.arrayBuffer===nativeResponseBody,returnedSameResponse:false,invocations:0,receiverSame:false,argsLength:null,bodyUsedBefore:r.bodyUsed,bodyUsedAfter:null,nativeCompleted:false,nativeArrayBuffer:false,bytes:null,sha256:null,releaseRequested:false,returned:false,returnedSameBuffer:false,appDigestCalls:0,appDigestSameBuffer:false,appDigestAfterRelease:false,appDigestAlgorithm:null};
  q.heldBody=h;
  Object.defineProperty(r,'arrayBuffer',{configurable:true,writable:true,value:async function(...args){h.invocations++;h.receiverSame=this===heldResponse;h.argsLength=args.length;if(!h.receiverSame||h.invocations!==1||this.bodyUsed)throw Error('Held native body invocation invalid');
   const bytes=await Reflect.apply(nativeResponseBody,this,args);heldBuffer=bytes;h.nativeCompleted=true;h.nativeArrayBuffer=bytes instanceof ArrayBuffer;h.bodyUsedAfter=this.bodyUsed;h.bytes=bytes.byteLength;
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
 # Native lifecycle identities only: track public Playwright Request objects,
 # not guessed URL equivalence. No body reads inside event callbacks.
 def received(kind,r,**extra):
  q=dict(kind=kind,requestId=request_ids.get(r),page=label,url=r.url,resourceType=r.resource_type,sequence=len(network_events)+1,monotonicNs=time.monotonic_ns(),**extra);network_events.append(q);prov(q)
 def on_request(r):
  assert r not in request_ids
  rid=len(requests)+1;request_ids[r]=rid
  requests.append(dict(page=label,url=r.url,resourceType=r.resource_type,requestId=rid))
  received("browser-request",r)
 def on_response(r):
  req=r.request;rid=request_ids.get(req);assert rid is not None and rid not in network_responses
  network_responses[rid]=r
  received("browser-response",req,responseUrl=r.url,status=r.status,method=req.method,cacheControl=r.headers.get("cache-control"),fromServiceWorker=r.from_service_worker,contentType=r.headers.get("content-type"),contentEncoding=r.headers.get("content-encoding"),contentLength=r.headers.get("content-length"))
 p.on("request",on_request);p.on("response",on_response)
 p.on("requestfinished",lambda r:received("browser-requestfinished",r))
 p.on("requestfailed",lambda r:received("browser-requestfailed",r,failure=r.failure))

# Exact named request contract from the immutable previous actual pagehide-source
# entry. Local script query strings are retained, not discarded for matching.
DEPARTURE_ROUTES={
 "/equipment-prototypes/07-02/current/index.html":"document",
 "/scripts/theme.js?v=3":"script","/styles/viewer-theme.css":"stylesheet","/scripts/viewer-theme.js":"script",
 "/equipment-prototypes/07-02/current/station.css":"stylesheet",
 "/equipment/07-02/geometry/front.webp":"image","/equipment/07-02/geometry/chamber.webp":"image",
 "/equipment-prototypes/07-02/current/app.mjs?viewer-theme=1":"script",
 **{"/equipment-prototypes/07-02/current/"+n:"script" for n in ("state.mjs","session.mjs","rig.mjs","charts.mjs","consent.mjs")},
 **{"/fonts/"+n:"font" for n in ("urw-base35/URWGothic-Demi.otf","bodoni/BodoniMT-Compressed.ttf","tex-gyre-schola/texgyreschola-regular.otf")},
 **{"/vendor/three/"+n:"script" for n in ("three.module.js","OrbitControls.js","three.core.js")},
 **{"/equipment/07-02/"+n:"fetch" for n in ("geometry/heracell-vios-160i.glb","solver.mjs","records/tc180-co2.csv","records/center-temperature.csv","example-result.json","example-samples.json","verification.json","geometry/model-notes.md","records/evidence.md")},
 "/simulations/crystal-palace/working-models/07-02.glb.gz":"fetch",
}
assert len(DEPARTURE_ROUTES)==29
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
 return [x["kind"] for x in q]==["browser-request","browser-response","browser-requestfinished"] and all(x["requestId"]==rid and x["page"]==q[0]["page"] and x["url"]==q[0]["url"] and x["resourceType"]==q[0]["resourceType"] for x in q) and q[1]["responseUrl"]==q[0]["url"] and q[1]["status"]==200 and q[1]["method"]=="GET" and not q[1]["fromServiceWorker"] and (not q[0]["url"].startswith(base+"/") or q[1]["cacheControl"]=="no-store, max-age=0")
def departure_network(p,label,expected,receipt_name,gate,want_blob=False,peer_only=False):
 # Bounded named condition; not global network-idle with a deliberately held
 # JS promise. Require actual requestfinished before public Response.body().
 # Existing 30 s limit retained. Save incomplete actual lifecycle before fail.
 deadline=time.monotonic()+30
 def current():
  rows=[x for x in requests if x["page"]==label and (not peer_only or native_request_path(x["url"])=="/qa-peer.html")]
  return rows
 def result(rows):
  paths=[(native_request_path(r["url"]),r["resourceType"]) for r in rows]
  ordinary=[x for x in paths if x[0] is not None and not x[0].startswith("blob:")]
  modules=[x for x in paths if x[0] is not None and x[0].startswith("blob:")]
  return len(paths)==len(expected)+int(want_blob) and sorted(ordinary)==sorted(expected.items()) and len(modules)==int(want_blob) and all(x[1]=="script" for x in modules) and all(exact_lifecycle(r["requestId"]) for r in rows)
 rows=current()
 while not result(rows) and time.monotonic()<deadline:
  p.wait_for_timeout(40);rows=current()
 receipt=dict(gate=gate,label=label,expected=expected,wantBlob=want_blob,peerOnly=peer_only,requestIds=[r["requestId"] for r in rows],events=[x for x in lifecycle_rows(label) if any(x["requestId"]==r["requestId"] for r in rows)],allPageEvents=lifecycle_rows(label),pendingIds=[r["requestId"] for r in rows if not any(x["kind"] in ("browser-requestfinished","browser-requestfailed") for x in request_group(r["requestId"]))],bodies=[],complete=False)
 save(receipt_name,receipt)
 assert result(rows),receipt
 # Exact necessary original source bodies (all ten boot fetches, native
 # entry, current app and rig, shared viewer and Three), plus real peer.
 # Blob remains subject to the original exact create/hash/revoke and native
 # request/response gates plus requestfinished; no new body assumption on
 # a now-revoked module URL. Read outside callbacks, after actual finish.
 body_rows=[r for r in rows if r["resourceType"]=="fetch" or native_request_path(r["url"]) in ("/qa-peer.html",entry,"/equipment-prototypes/07-02/current/app.mjs?viewer-theme=1","/equipment-prototypes/07-02/current/rig.mjs","/scripts/viewer-theme.js","/vendor/three/three.module.js")]
 receipt["bodyRequiredIds"]=[r["requestId"] for r in body_rows];save(receipt_name,receipt);assert len(body_rows)==(1 if peer_only else 15)
 folder=out/"departure-native-bodies"/gate/label;folder.mkdir(parents=True,exist_ok=True)
 for r in body_rows:
  rid=r["requestId"];path=native_request_path(r["url"]);resp=network_responses[rid];b=resp.body()
  original=PEER_BODY if path=="/qa-peer.html" else (dist/urlsplit(path).path.lstrip("/")).read_bytes()
  f=folder/(str(rid)+".bin");assert not f.exists();f.write_bytes(b)
  q=dict(requestId=rid,url=r["url"],resourceType=r["resourceType"],bodyPath=str(f.relative_to(out)),bytes=len(b),sha256=sha(b),expectedSHA=sha(original),exact=b==original,contentType=resp.headers.get("content-type"),contentEncoding=resp.headers.get("content-encoding"),contentLength=resp.headers.get("content-length"));receipt["bodies"].append(q);save(receipt_name,receipt);assert q["exact"],q
  response=request_group(rid)[1];assert all(q[k]==response[k] for k in ("contentType","contentEncoding","contentLength")),q
  if path in UTF8_MARKDOWN_ROUTES:assert q["contentType"]=="text/markdown; charset=utf-8" and q["contentEncoding"] is None and q["contentLength"]==str(len(original)),q
 receipt["complete"]=True;save(receipt_name,receipt);return receipt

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
   startup.append(dict(label=label,authority=p.locator("#authority").inner_text(),webgl=g["webgl"],renderer=g["renderer"],blobs=p.evaluate("qaBlobs"),revocations=p.evaluate("qaRevokes"),attached=True))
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
def type_field(p,s,v):
 loc=p.locator("#"+s);loc.click();p.keyboard.press("ControlOrMeta+A");p.keyboard.type(str(v));p.keyboard.press("Tab");assert float(loc.input_value())==float(v),(s,loc.input_value(),v)
def fit_point(p,n,v):
 p.locator("#instrument").scroll_into_view_if_needed();q=p.evaluate("""([n,v])=>{const c=document.querySelector('#instrument'),point=viosInspection.project(n,v),r=c.getBoundingClientRect(),[x,y]=point;return {point:[x,y],depth:point[2],ndc:[2*(x-r.x)/r.width-1,1-2*(y-r.y)/r.height],inner:[innerWidth,innerHeight],owned:document.elementFromPoint(x,y)===c}}""",[n,v]);assert q["owned"] and all(abs(v)<1 for v in q["ndc"]) and abs(q["depth"])<1 and all(0<v<q["inner"][i] for i,v in enumerate(q["point"])),q;return q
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
fixtures={x["name"]:x for x in json.loads((out/"node22-canonical.json").read_text())}
assert len(fixtures)==12 and (out/"node22-canonical.json").read_bytes()==(out/"node24-canonical.json").read_bytes()
for n,x in fixtures.items():(out/("fixture-"+n+".json")).write_bytes(x["raw"].encode())
def capture_blobs(p,tag=None):
 if p not in page_labels:return
 p.wait_for_function("qaBlobs.every(x=>x.sha256!==null)")
 q=p.evaluate("()=>({module:qaBlobs,all:qaAllBlobs,revokes:qaRevokes,source:qaSourceReceipts,fetches:qaSourceFetches})");q.update(page=page_labels[p],tag=tag,url=p.url)
 blob_pages.append(q);save("blob-pages.json",blob_pages)
def close_page(p):
 if p in page_labels and p.url==url:capture_blobs(p,"close")
 p.close()
def peer(c,label=None):
 p=c.new_page()
 if label is None:p.goto(base+"/qa-peer.html")
 else:
  observe_network(p,label);p.goto(base+"/qa-peer.html",wait_until="domcontentloaded")
 return p
def raw_set(p,v):p.evaluate("([k,v])=>{qaExternalSet(k,v)}",[key,v]);assert raw(p)==v
def settle(p):p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")

def record(p,n,fixture=None):
 e=snapshot(p);r=raw(p);d=p.evaluate("viosInspection.archive()")
 assert e is not None and r is not None and e==json.loads(r)
 row=dict(name=n,raw=r,derived=d);raw_rows.append(row);save("browser-raw-rows.json",raw_rows)
 if fixture:assert r==fixtures[fixture]["raw"] and d==fixtures[fixture]["derived"],row
 s=e["state"];t=d["traceAnalysis"];k="co2_pct" if s["kind"]=="tc" else "temp_C";unused="temp_C" if k=="co2_pct" else "co2_pct"
 assert d["schema"]=="bts.vios.archived-review-diagnostic.v1" and d["reviewRevision"]==s["revision"] and d["cursorS"]==s["cursorS"] and d["kind"]==s["kind"] and d["reading"][unused] is None and all(x[unused] is None for x in t["chamber"])
 assert all(d["flags"][k] is False for k in ("actualEquipmentOperation","liveGasControl","culture","growth","sterility","specimenTemperature","measuredCurrentExperiment","calibration","physicalFit","crossStationTransfer"))
 assert t["intervalConvention"]=="[enter_s, leave_s); final knot is the interpolation limit only" and t["provenance"]["sourceFile"]==("tc180-co2.csv" if s["kind"]=="tc" else "center-temperature.csv")
 for x,q,o in zip(s["samples"],t["samples"],d["occupancy"]):
  assert x["sampleId"]==q["sampleId"]==o["sampleId"] and x["shelf"]==q["shelf"]==o["shelf"] and o["present"]==(x["enter_s"]<=s["cursorS"]<x["leave_s"])
  assert q["revision"]==1 and q["parentRevision"]==0 and q["statistics"][unused] is None and q["readings"][0]["time_s"]==x["enter_s"] and q["readings"][-1]["time_s"]==x["leave_s"]
  clip=q["readings"];vals=[v[k] for v in clip];v=q["statistics"][k];total=sum((a[k]+b[k])/2*(b["time_s"]-a["time_s"]) for a,b in zip(clip,clip[1:]))
  overlap=sum(max(0,min(x["leave_s"],z["end_s"])-max(x["enter_s"],z["start_s"])) for z in t["events"] if z["glass"])
  assert q["glassOpen_s"]==overlap and q["duration_s"]==x["leave_s"]-x["enter_s"] and v["min"]==min(vals) and v["max"]==max(vals) and math.isclose(v["mean"],total/q["duration_s"],rel_tol=1e-14,abs_tol=1e-14)
 g=metric_data(p);assert g["sourceTriangles"]==43768 and g["historicalTriangles"]==11918
 for o in d["occupancy"]:
  v=g["source"]["samples"][o["sampleId"]]["local"];i=["VIOS-A","VIOS-B"].index(o["sampleId"]);expected=[-.075,[.225,.414,.603][o["shelf"]-1],.155] if o["present"] else [-.66-.14*i,.035,.19]
  assert math.dist(v,expected)<1e-9,(o,v,expected)
 step("actual canonical independent archive "+n,rawSHA=hs(r),kind=s["kind"],cursor=s["cursorS"])
 return row
def body_ids(m):
 return {k:v["uuid"] for k,v in [("root",m["sourceRoot"]),*[(k,m["source"][k]) for k in ("outer","glass","grip","latch")],*m["source"]["samples"].items()]}
def motion(p,op,b,a):
 r=p.evaluate("viosInspection.receipt()");actual=p.evaluate("qaMotionFrames");controlled=p.evaluate("qaLowFps");gaps=[dict(beforeSequence=x["seq"],afterSequence=y["seq"],gapMs=y["time"]-x["time"]) for x,y in zip(actual,actual[1:])];slow=max(gaps,key=lambda x:x["gapMs"],default=None)
 row=dict(operation=op,receipt=r,nativeDraws=actual,bodyBefore=body_ids(b),bodyAfter=body_ids(a),controlledLowFps=controlled,gaps=gaps,maxNativeDrawGap=slow)
 motions.append(row);save("motions.json",motions)
 assert r and r["operation"]==op and r["authoredDry"] and r["notPhysicalTiming"] and row["bodyBefore"]==row["bodyAfter"] and r["path"] in (([0,137],[137,0]) if op=="outer" else ([0,113],[113,0])),row
 fs=r["frames"];assert [f["phase"] for f in fs]==[0,1]
 idx=-1;matched=[]
 for f,v in zip(fs,r["path"]):
  quat=[0,math.sin(math.radians(v)/2),0,math.cos(math.radians(v)/2)]
  assert math.dist(f[op]["quaternion"],quat)<1e-7 and f[op]["uuid"]==row["bodyBefore"][op] and all(f["samples"][k]["uuid"]==row["bodyBefore"][k] for k in ("VIOS-A","VIOS-B"))
  for i in range(idx+1,len(actual)):
   x=actual[i]
   if math.dist(x[op]["quaternion"],f[op]["quaternion"])<1e-9:idx=i;matched.append(x);break
  else:raise AssertionError(("Missing actual underlying endpoint",f,actual))
 assert all(z["outer"]["uuid"]==row["bodyBefore"]["outer"] and z["glass"]["uuid"]==row["bodyBefore"]["glass"] and z["grip"]["uuid"]==row["bodyBefore"]["grip"] and z["latch"]["uuid"]==row["bodyBefore"]["latch"] and z["A"]["uuid"]==row["bodyBefore"]["VIOS-A"] and z["B"]["uuid"]==row["bodyBefore"]["VIOS-B"] for z in matched) and all(math.dist(z["grip" if op=="outer" else "latch"]["world"],f["grip" if op=="outer" else "latch"]["world"])<1e-9 for z,f in zip(matched,fs));assert matched[0]["seq"]<matched[1]["seq"] and any(math.dist(x[op]["quaternion"],fs[0][op]["quaternion"])>1e-5 and math.dist(x[op]["quaternion"],fs[1][op]["quaternion"])>1e-5 for x in actual)
 assert all(x["afterSequence"]==x["beforeSequence"]+1 and math.isfinite(x["gapMs"]) and x["gapMs"]>=0 for x in gaps)
 if controlled:assert slow and slow["gapMs"]>=100,row
 row["matchedOrderedDraws"]=matched;save("motions.json",motions)
def source_click(p,node,expected,changed,op=None,slow=False):
 b=metric_data(p);old=raw(p);w=writes(p)
 # Actual native node center from original rendered mesh and actual camera.
 # Use world bounding-box center of real mesh vertices, not hidden target proxy.
 local=p.evaluate("""n=>{const o=qaFrame.scene.getObjectByName(n),b=o.geometry.boundingBox;return [0,1,2].map(i=>(b.min.getComponent(i)+b.max.getComponent(i))/2)}""",node)
 q=fit_point(p,node,local)
 # True passive nine first-hit rays around the candidate in native canvas coords;
 # no clicked target selected through its covering source. Reuse loaded exact rig.
 ray=p.evaluate("""a=>import('/equipment-prototypes/07-02/current/rig.mjs').then(({T,firstHit})=>{const s=qaFrame.scene,c=qaFrame.camera,g=s.getObjectByName('Original_VIOS160i_metric_source'),w=s.getObjectByName('Authored_virtual_occupancy_indicators'),r=document.querySelector('#instrument').getBoundingClientRect(),q=[];s.updateMatrixWorld(true);for(const dx of [-.004,0,.004])for(const dy of [-.004,0,.004]){const x=Math.fround(a[0]+dx*r.width/2),y=Math.fround(a[1]+dy*r.height/2),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(x-r.x)/r.width-1,1-2*(y-r.y)/r.height),c);q.push({point:[x,y],owned:document.elementFromPoint(x,y)===document.querySelector('#instrument'),hit:firstHit(ray,{root:g},w,s.children.filter(o=>o.name.startsWith('Authored_scale_')||['Original_VIOS_Palace_dormant_comparator','Authored_source_title','Authored_history_title','Authored_unknown_reference_title'].includes(o.name)))})}return q})""",q["point"])
 save("pointer-pre-"+str(len(pointers))+".json",dict(node=node,expected=expected,point=q,rays=ray,raw=old,writes=w));assert all(x["owned"] and x["hit"] and x["hit"]["sourceNode"]==expected for x in ray),ray
 p.evaluate("""()=>{window.qaPointer=[];for(const kind of ['pointerdown','pointerup'])document.addEventListener(kind,function h(e){document.removeEventListener(kind,h,true);qaPointer.push({kind,trusted:e.isTrusted,x:e.clientX,y:e.clientY,target:e.target.id})},true)}""")
 p.evaluate("v=>{qaMotionFrames=[];qaMotionTrack=true;qaLowFps=v}",slow)
 p.mouse.click(*q["point"]);wait(p);settle(p)
 h=p.evaluate("viosInspection.hit()");actual=p.evaluate("qaPointer");after=metric_data(p)
 rr=dict(node=node,expected=expected,projected=q,passiveNine=ray,actual=actual,hit=h,rawBefore=old,rawAfter=raw(p),writesBefore=w,writesAfter=writes(p),bodyBefore=body_ids(b),bodyAfter=body_ids(after));pointers.append(rr);save("pointers.json",pointers)
 assert len(actual)==2 and all(x["trusted"] and x["target"]=="instrument" and math.dist([x["x"],x["y"]],q["point"])<=2 for x in actual)
 assert all(x["owned"] and x["hit"] and x["hit"]["sourceNode"]==expected for x in ray) and h and h["sourceNode"]==expected and h["action"]==op and rr["bodyBefore"]==rr["bodyAfter"] and (rr["rawBefore"]!=rr["rawAfter"])==changed and rr["writesAfter"]==w+int(changed),rr
 if op:motion(p,op,b,after)
 p.evaluate("()=>{qaMotionTrack=false;qaLowFps=false}");step("trusted real source "+expected,changed=changed)
def act(p,sel,op=None):
 old=raw(p);w=writes(p);b=metric_data(p);p.evaluate("()=>{qaMotionFrames=[];qaMotionTrack=true}");click(p,sel);settle(p);a=metric_data(p)
 assert raw(p)!=old and writes(p)==w+1 and body_ids(a)==body_ids(b)
 if op:motion(p,op,b,a)
 p.evaluate("qaMotionTrack=false");step("trusted action "+sel)
POSES={"overview":([ -1.85,1.50,2.90],[.22,.48,.13],2.70,250),"front":([0,.45,3],[0,.45,0],2.10,200),"rear":([0,.45,-3],[0,.45,0],2.10,200),"side":([-3,.45,0],[0,.45,0],2.20,200),"three":([-.95,1.04,1.52],[0,.45,0],2.40,200),"chamber":([-.33,.60,1.60],[.02,.45,.05],1.45,100),"grip":([-.55,.75,1.60],[-.18,.67,.33],.95,100),"openGrip":([1.756,.974,-.277],[.766,.724,.713],.95,100),"openLatch":([-.229,.706,1.984],[.471,.456,.772],.95,100),"archivedFront":([0,.45,3],[0,.45,0],2.10,200),"archivedThree":([-.95,1.04,1.52],[0,.45,0],2.40,200)}
CROPS={"chamber","grip","openGrip","openLatch"}
def native_plaque(p,n,im,name,min_height):
 # Strict native label-only predicate: retain exact geometry, full screenshot,
 # optional in-frame crop, real native first-hit pixels and every failed predicate.
 # Only these non-mutating visual predicates defer to the final red gate.
 settle(p);old=raw(p);wr=writes(p);seq=p.evaluate("qaRenderSeq");source=metric_data(p)
 q=p.evaluate("""n=>{const s=qaFrame.scene,c=qaFrame.camera,r=document.querySelector('#instrument').getBoundingClientRect(),o=s.getObjectByName(n),g=o.geometry.parameters,m=o.material.map.image,x=m.getContext('2d'),v=(a,b)=>{const q=o.position.clone().set(a,b,0);o.localToWorld(q);q.project(c);return [r.x+(q.x+1)*r.width/2,r.y+(1-q.y)*r.height/2,q.z]};let visible=true;for(let p=o;p;p=p.parent)visible=visible&&p.visible;return {name:n,uuid:o.uuid,visible,texture:[m.width,m.height],font:x.font,outer:[v(-g.width/2,-g.height/2),v(g.width/2,-g.height/2),v(g.width/2,g.height/2),v(-g.width/2,g.height/2)],inner:[v(-g.width*.44,-g.height*.37),v(g.width*.44,-g.height*.37),v(g.width*.44,g.height*.37),v(-g.width*.44,g.height*.37)]}}""",n)
 pts=[(v[0]-120,v[1]-80) for v in q["outer"]];x0=math.floor(min(x for x,y in pts));x1=math.ceil(max(x for x,y in pts));y0=math.floor(min(y for x,y in pts));y1=math.ceil(max(y for x,y in pts));q["bounds"]=[x0,y0,x1,y1]
 bounds_ok=0<x0<x1<1600 and 0<y0<y1<1340;ink=[];height=0;cp=None
 if bounds_ok:
  crop=im.crop((x0,y0,x1,y1));cp=out/(name+"-"+n+"-plaque.png");crop.save(cp);mask=Image.new("1",crop.size);ImageDraw.Draw(mask).polygon([(v[0]-120-x0,v[1]-80-y0) for v in q["inner"]],fill=1);a=[pts[1][i]-pts[0][i] for i in (0,1)];l=math.hypot(*a);assert l>0
  normal=[-a[1]/l,a[0]/l]
  for y in range(crop.height):
   for x in range(crop.width):
    if mask.getpixel((x,y)) and max(abs(a-b) for a,b in zip(crop.getpixel((x,y)),[240,219,176]))<=18:ink.append((x,y))
  height=max((x*normal[0]+y*normal[1] for x,y in ink),default=0)-min((x*normal[0]+y*normal[1] for x,y in ink),default=0)+(1 if ink else 0)
 rays=p.evaluate("""n=>import('/equipment-prototypes/07-02/current/rig.mjs').then(({T})=>{const s=qaFrame.scene,c=qaFrame.camera,o=s.getObjectByName(n),b=o.geometry.parameters,r=document.querySelector('#instrument').getBoundingClientRect(),visible=x=>{for(;x;x=x.parent)if(!x.visible)return false;return true},rows=[];for(const i of [-.28,0,.28])for(const j of [-.25,0,.25]){const v=o.localToWorld(new T.Vector3(i*b.width,j*b.height,0)).project(c),px=Math.fround(r.x+(v.x+1)*r.width/2),py=Math.fround(r.y+(1-v.y)*r.height/2),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(px-r.x)/r.width-1,1-2*(py-r.y)/r.height),c);const h=ray.intersectObjects(s.children,true).find(z=>visible(z.object));rows.push({point:[px,py],owned:document.elementFromPoint(px,py)===document.querySelector('#instrument'),node:h?.object.name??null})}return rows})""",n)
 final=metric_data(p);q.update(fullPNG=name+".png",fullSHA=sha((out/(name+".png")).read_bytes()),crop=cp.name if cp else None,sha256=sha(cp.read_bytes()) if cp else None,inkCount=len(ink),perpendicularNativeInkHeightPx=height,minHeightPx=min_height,visibleRays=rays,rawBefore=old,rawAfter=raw(p),writesBefore=wr,writesAfter=writes(p),nativeSequenceBefore=seq,nativeSequenceAfter=p.evaluate("qaRenderSeq"),sourceUUIDBefore=source["sourceRoot"]["uuid"],sourceUUIDAfter=final["sourceRoot"]["uuid"],cameraBefore=source["camera"],cameraAfter=final["camera"])
 # Source authenticity, current authority, unchanged geometry and read-only
 # native receipt are not part of the deferred visual relaxation.
 assert q["rawBefore"]==q["rawAfter"] and q["writesBefore"]==q["writesAfter"] and q["nativeSequenceBefore"]==q["nativeSequenceAfter"] and q["sourceUUIDBefore"]==q["sourceUUIDAfter"] and q["cameraBefore"]==q["cameraAfter"],q
 assert q["texture"]==[768,184] and q["font"]=="bold "+("96" if n=="Authored_source_title" else "128" if n=="Authored_staging_label" or n in ("VIOS-A_identity","VIOS-B_identity") else "68")+"px Arial",q
 predicates=dict(visible=q["visible"],inFrame=bounds_ok,ink=bool(ink),height=height>=min_height,nineOwnRays=len(rays)==9 and all(x["owned"] and x["node"]==n for x in rays))
 q["predicates"]=predicates;q["failedPredicates"]=[k for k,v in predicates.items() if not v];q["complete"]=True
 save(name+"-"+n+"-plaque.json",q)
 if q["failedPredicates"]:
  visual_failures.append(dict(metric=name,node=n,failed=q["failedPredicates"],receipt=name+"-"+n+"-plaque.json",fullPNG=q["fullPNG"],fullSHA=q["fullSHA"],crop=q["crop"]));save("visual-failures.json",visual_failures)
 return q
def metric(p,n,t,tag="closed",sample=None):
 pose(p,n);canvas=p.locator("#instrument");prior=p.viewport_size;style=canvas.get_attribute("style");name=t+"-metric-"+tag+"-"+n;eye,target,width,amount=POSES[n]
 try:
  p.set_viewport_size({"width":1840,"height":1500});p.evaluate("window.scrollTo(0,0)")
  canvas.evaluate("c=>{c.style.cssText='position:fixed;left:120px;top:80px;width:1600px;height:1340px;margin:0;padding:0;border:0;z-index:2147483000;box-sizing:border-box'}")
  p.wait_for_function("(()=>{const c=document.querySelector('#instrument'),r=c.getBoundingClientRect(),g=c.getContext('webgl2');return r.width===1600&&r.height===1340&&c.width===1600&&c.height===1340&&g.drawingBufferWidth===1600&&g.drawingBufferHeight===1340})()")
  g=metric_data(p);cam=g["camera"];prefix="Authored_scale_"+n;scale=1600/width
  rect=canvas.evaluate("""c=>{const r=c.getBoundingClientRect(),g=c.getContext('webgl2'),s=getComputedStyle(c),xs=[r.left+.5,r.left+r.width/2,r.right-.5],ys=[r.top+.5,r.top+r.height/2,r.bottom-.5];return {x:r.x,y:r.y,width:r.width,height:r.height,bufferWidth:g.drawingBufferWidth,bufferHeight:g.drawingBufferHeight,dpr:devicePixelRatio,scrollX,scrollY,border:[s.borderLeftWidth,s.borderRightWidth,s.borderTopWidth,s.borderBottomWidth],padding:[s.paddingLeft,s.paddingRight,s.paddingTop,s.paddingBottom],ownership:xs.flatMap(x=>ys.map(y=>document.elementFromPoint(x,y)===c))}}""")
  ticks=p.evaluate("a=>a.map(n=>viosInspection.project(n))",[prefix+"_tickL",prefix+"_tickR"]);hidden=p.evaluate("a=>a.every(n=>viosInspection.project(n)===null)",["Authored_scale_"+x+"_label" for x in POSES if x!=n])
  f=shot(p,name,"#instrument");im=Image.open(out/(name+".png")).convert("RGB")
  background=p.evaluate("()=>({sceneColor:qaFrame.scene.background.getHexString(),theme:document.documentElement.dataset.theme,body:getComputedStyle(document.body).backgroundColor})");background["nativePixel"]=im.getpixel((100,100));row=dict(name=n,theme=t,tag=tag,rect=rect,metric=g,projectedTicks=ticks,hiddenOtherRulers=hidden,png=f,barPixels=[],plaques=[],background=background);metrics_rows.append(row);save("metrics.json",metrics_rows)
  q=native_plaque(p,prefix+"_label",im,name,14);row["scalePlaque"]=q
  assert cam["pose"]==n and cam["width"]==width and cam["zoom"]==1 and cam["backing"]==[1600,1340] and rect["x"]==120 and rect["y"]==80 and rect["width"]==rect["bufferWidth"]==f["width"]==1600 and rect["height"]==rect["bufferHeight"]==f["height"]==1340 and rect["dpr"]==1 and rect["scrollX"]==rect["scrollY"]==0 and all(rect["ownership"]) and rect["border"]==rect["padding"]==["0px"]*4
  assert hidden and abs(math.dist(ticks[0][:2],ticks[1][:2])-amount*.001*scale)<.002 and math.dist(cam["position"],eye)<1e-7 and math.dist(cam["target"],target)<1e-9
  for i in range(9):
   v=p.evaluate("([n,a])=>viosInspection.project(n,a)",[prefix+"_bar",[-amount*.001*.4+i*amount*.001*.1,0,.00031]])
   x,y=map(round,[v[0]-120,v[1]-80]);assert 2<x<1598 and 2<y<1338
   pixels=[im.getpixel((xx,yy)) for xx in range(x-1,x+2) for yy in range(y-1,y+2)];matches=sum(max(abs(a-b) for a,b in zip(q,[240,219,176]))<=18 for q in pixels);row["barPixels"].append(dict(point=[x,y],pixels=pixels,matches=matches));assert matches>=3,row
  # Actual current camera projects every original source vertex; retain
  # per-mesh extrema and total, not fabricated raw camera or geometry arrays.
  source=p.evaluate("""()=>{const r=document.querySelector('#instrument').getBoundingClientRect(),c=qaFrame.camera,s=qaFrame.scene,rows=[];s.updateMatrixWorld(true);for(const name of ['Original_VIOS160i_metric_source','Original_VIOS_Palace_dormant_comparator'])s.getObjectByName(name).traverse(o=>{if(!o.isMesh||!o.userData.sourceNode)return;for(let p=o;p;p=p.parent)if(!p.visible)return;const a=o.geometry.attributes.position,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<a.count;i++){const v=c.position.clone().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c),q=[r.x+(v.x+1)*r.width/2,r.y+(1-v.y)*r.height/2,v.z];for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],q[j]);hi[j]=Math.max(hi[j],q[j])}}rows.push({root:name,node:o.name,count:a.count,lo,hi})});return rows}""")
  row["sourceMeshes"]=source;row["sourceVertices"]=sum(x["count"] for x in source);assert row["sourceVertices"]==(22872 if n.startswith("archived") else 55729) and {x["root"] for x in source}==({"Original_VIOS_Palace_dormant_comparator"} if n.startswith("archived") else {"Original_VIOS160i_metric_source"})
  lo=[min(x["lo"][j] for x in source) for j in range(3)];hi=[max(x["hi"][j] for x in source) for j in range(3)];row["sourceBounds"]=[lo,hi]
  if n=="openLatch" and tag=="openA":
   # Frozen native ROI from independently inspected second actual red:
   # (100,100) falls on source cabinet; retain that invariant separately.
   # Only this one matched pair uses fixed source-free ambient [1448,1453)×[98,103).
   box=[1448,98,1453,103];cp=out/(name+"-ambient-roi.png");patch=im.crop(tuple(box));patch.save(cp)
   proof=p.evaluate("""()=>{const r=document.querySelector('#instrument').getBoundingClientRect(),c=qaFrame.camera,s=qaFrame.scene,rows=[],visible=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};s.updateMatrixWorld(true);s.getObjectByName('Authored_scale_openLatch').traverse(o=>{if(!o.isMesh||!visible(o))return;const a=o.geometry.attributes.position,lo=[Infinity,Infinity],hi=[-Infinity,-Infinity];for(let i=0;i<a.count;i++){const v=c.position.clone().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c),q=[r.x+(v.x+1)*r.width/2,r.y+(1-v.y)*r.height/2];for(let j=0;j<2;j++){lo[j]=Math.min(lo[j],q[j]);hi[j]=Math.max(hi[j],q[j])}}rows.push({node:o.name,count:a.count,lo,hi})});const points=Array.from({length:5},(_,y)=>Array.from({length:5},(_,x)=>document.elementFromPoint(r.x+1448+x+.5,r.y+98+y+.5)===document.querySelector('#instrument'))).flat();return {rulerMeshes:rows,ownership:points,otherAuthoredVisible:['Authored_virtual_occupancy_indicators','Authored_source_title','Authored_history_title','Authored_unknown_reference_title'].map(n=>{const o=s.getObjectByName(n);return [n,!!o,o?visible(o):false]})}}""")
   assert len(proof["rulerMeshes"])==5 and all(proof["ownership"]) and all(q[1] is True and q[2] is False for q in proof["otherAuthoredVisible"]),proof
   rlo=[min(x["lo"][i] for x in proof["rulerMeshes"]) for i in (0,1)];rhi=[max(x["hi"][i] for x in proof["rulerMeshes"]) for i in (0,1)];left=rect["x"]+box[0]
   assert hi[0]<left and rhi[0]<left,proof
   background["openLatchAmbientPatch"]=dict(nativeCenter=[1450,100],nativeBounds=box,pixels=[patch.getpixel((x,y)) for y in range(5) for x in range(5)],png=cp.name,sha256=sha(cp.read_bytes()),fullSHA=f["sha256"],rulerBounds=[rlo,rhi],sourceBounds=[lo,hi],nativeOwnership=proof["ownership"],rulerMeshes=proof["rulerMeshes"],otherAuthoredVisible=proof["otherAuthoredVisible"],originalSourcePixel=background["nativePixel"])
   save("metrics.json",metrics_rows)
  if n not in CROPS:assert 200<lo[0]<hi[0]<1640 and 160<lo[1]<hi[1]<1340,row
  # Orthographic world-basis receipt, same fixed camera/metric without auto-fit.
  def norm(v):m=math.sqrt(sum(x*x for x in v));return [x/m for x in v]
  def cross(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  fwd=norm([b-a for a,b in zip(eye,target)]);right=norm(cross(fwd,[0,1,0]));up=cross(right,fwd);basis=p.evaluate("""t=>{const c=qaFrame.camera,r=document.querySelector('#instrument').getBoundingClientRect();return [[0,0,0],[.001,0,0],[0,.001,0],[0,0,.001]].map(v=>{const q=c.position.clone().set(...v.map((x,i)=>x+t[i])).project(c);return [r.x+(q.x+1)*r.width/2,r.y+(1-q.y)*r.height/2,q.z]})}""",target)
  delta=[[basis[i+1][j]-basis[0][j] for j in (0,1)] for i in range(3)];predicted=[[scale*right[i]*.001,-scale*up[i]*.001] for i in range(3)];row.update(actualBasis=basis,actualDelta=delta,predictedDelta=predicted)
  assert all(abs(delta[i][j]-predicted[i][j])<.002 for i in range(3) for j in (0,1))
  if n=="overview":
   row["plaques"].append(native_plaque(p,"Authored_source_title",im,name,12));row["plaques"].append(native_plaque(p,"Authored_staging_label",im,name,10))
  if sample:row["plaques"].append(native_plaque(p,sample+"_identity",im,name,10))
  save("metrics.json",metrics_rows);step("actual integral metric "+name,sourceVertices=row["sourceVertices"])
 finally:
  canvas.evaluate("(c,s)=>s===null?c.removeAttribute('style'):c.setAttribute('style',s)",style);p.set_viewport_size(prior);wait(p)
def chart_views(p,n):
 id="geometry-chart";img=shot(p,n+"-"+id,"#"+id);d=p.evaluate("viosInspection.archive()");v=p.locator("#"+id).evaluate("""s=>({viewBox:[s.viewBox.baseVal.width,s.viewBox.baseVal.height],texts:[...s.querySelectorAll('text')].map(t=>{const b=t.getBBox(),r=t.getBoundingClientRect();return {text:t.textContent,bounds:[b.x,b.y,b.width,b.height],client:[r.x,r.y,r.width,r.height],font:getComputedStyle(t).fontSize}}),markers:[...s.querySelectorAll('circle')].map(t=>({x:+t.getAttribute('cx'),y:+t.getAttribute('cy')})),bands:[...s.querySelectorAll('[data-sample]')].map(t=>({sample:t.dataset.sample,interval:t.dataset.interval,x:+t.getAttribute('x'),width:+t.getAttribute('width')})),paths:[...s.querySelectorAll('polyline')].map(t=>({source:t.dataset.source,points:t.getAttribute('points')})),content:s.textContent})""")
 boxes=[x["bounds"] for x in v["texts"]]
 def overlap(a,b):return min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0])>1 and min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1])>1
 q=dict(name=n,id=id,png=img,chart=v,kind=d["kind"],cursor=d["cursorS"]);charts.append(q);save("charts.json",charts)
 assert v["viewBox"]==[640,420] and all(0<=a[0]<a[0]+a[2]<=640 and 0<=a[1]<a[1]+a[3]<=420 for a in boxes) and all(not overlap(a,b) for i,a in enumerate(boxes) for b in boxes[:i]) and all(x["client"][3]>=10 for x in v["texts"]),q
 assert ("vol % CO₂" if d["kind"]=="tc" else "°C") in [x["text"] for x in v["texts"]] and "Independent archive clock (s)" in v["content"] and len(v["paths"])==len(v["markers"])==1 and v["paths"][0]["source"]==d["traceAnalysis"]["provenance"]["sourceFile"]
 assert abs(v["markers"][0]["x"]-(94+516*d["cursorS"]/1800))<1e-9 and len(v["bands"])==2
 for a,b in zip(v["bands"],d["traceAnalysis"]["samples"]):assert a["sample"]==b["sampleId"] and a["interval"]==f'[{b["enter_s"]},{b["leave_s"]})' and abs(a["x"]-(94+516*b["enter_s"]/1800))<1e-9 and abs(a["width"]-516*(b["leave_s"]-b["enter_s"])/1800)<1e-9
 step("actual native chart "+n)

def unknown(p,held=True,damaged=False):
 q=p.evaluate("""()=>({snapshot:viosInspection.snapshot(),archive:viosInspection.archive(),metrics:viosInspection.metrics(),project:viosInspection.project('OuterDoorGrip'),receipt:viosInspection.receipt(),frames:viosInspection.frames(),hit:viosInspection.hit(),writable:viosInspection.writable(),canExport:viosInspection.canExport(),canRepair:viosInspection.canRepair(),passive:qaPassive()})""")
 assert all(q[k] is None for k in ("snapshot","archive","metrics","project","receipt","hit")) and q["frames"]==[] and not q["writable"] and q["canExport"]==damaged and q["canRepair"]==damaged,q
 a=q["passive"];assert a["identity"]==a["custody"]==a["doorState"]=="Unknown saved state" and not a["indicatorsVisible"] and not any(x["visible"] for x in a["samples"].values()) and a["resultExportDisabled"] and a["journalRows"]==0 and "No recovered archive selection" in a["chart"]
 if held:assert a["canvasHeld"] and not a["canvasVisible"]
 return q
def actual_theme(p):
 return p.evaluate("""async k=>({callbacks:qaCallback,boundary:qaBoundary,underlying:qaUnderlying,sequence:qaRenderSeq,raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,reads:qaReads,passive:qaPassive(),held:(await navigator.locks.query()).held.filter(x=>x.name===k).map(x=>x.name),storage:qaStoreEvents})""",key)
def theme_callback(p,target,read_only=False):
 p.evaluate("qaInstallBoundary()");p.evaluate("qaResetTheme()");old=raw(p);w=writes(p);theme(p,target)
 p.wait_for_function("qaCallback.some(x=>x.ran&&Number.isInteger(x.sequenceAfter))");settle(p);o=actual_theme(p)
 theme_proofs.append(dict(name="healthy-read-only" if read_only else "healthy-writer",evidence=o));save("theme-proof.json",theme_proofs)
 assert p.evaluate("viosInspection.writable()")!=read_only and o["callbacks"] and o["raw"]==old and o["writes"]==w and o["held"]==[key] and o["passive"]["canvasVisible"] and o["passive"]["indicatorsVisible"]
 for cb in o["callbacks"]:
  b=[x for x in o["boundary"] if x["callbackId"]==cb["id"]];u=[x for x in o["underlying"] if x["callbackId"]==cb["id"]]
  assert len(b)==len(u)==1 and b[0]["returned"] is True and b[0]["thrown"] is None and b[0]["before"]["reads"]+1==b[0]["after"]["reads"] and cb["sequenceAfter"]==cb["sequenceBefore"]+1 and cb["rawBefore"]==cb["rawAfter"]==old
 step("real original shared healthy callback")
def stale_callback(p,peerpage,external):
 old=raw(p);w=writes(p);p.evaluate("()=>{qaResetTheme();qaHoldShared=true;qaSuppress=true}");p.locator("#theme").click()
 p.wait_for_function("qaCallback.some(x=>x.held&&!x.ran)&&typeof qaSharedResume==='function'");settle(p);pre=actual_theme(p);raw_set(peerpage,external);p.wait_for_function("qaStoreEvents.some(x=>x.suppressed&&x.relevant)");drift=actual_theme(p)
 p.evaluate("qaSharedResume()");p.wait_for_function("qaCallback.some(x=>x.ran&&Number.isInteger(x.sequenceAfter))");lease_free(p);o=actual_theme(p)
 row=dict(name="stale-controlled-actual-peer",pre=pre,drift=drift,evidence=o,firstPublicGetters=None);theme_proofs.append(row);save("theme-proof.json",theme_proofs);shot(p,"shared-stale-before-getter")
 assert drift["raw"]==external and drift["passive"]["indicatorsVisible"] and drift["passive"]["canvasVisible"] and drift["sequence"]==pre["sequence"]
 assert o["raw"]==external and o["writes"]==w and o["held"]==[] and o["sequence"]==drift["sequence"] and len(o["callbacks"])==1 and not [x for x in o["underlying"] if x["callbackId"] is not None]
 cb=o["callbacks"][0];b=next(x for x in o["boundary"] if x["callbackId"]==cb["id"]);a=b["after"]
 assert b["returned"] is False and b["thrown"] is None and b["before"]["reads"]+1==a["reads"] and cb["rawBefore"]==cb["rawAfter"]==external and a["canvasHeld"] and not a["canvasVisible"] and not a["indicatorsVisible"] and all(not x["visible"] for x in a["samples"].values()) and a["identity"]=="Unknown saved state" and "No recovered archive selection" in a["chart"] and a["resultExportDisabled"] and a["rawExportDisabled"] and a["journalRows"]==0
 row["firstPublicGetters"]=unknown(p);save("theme-proof.json",theme_proofs);step("real original stale shared callback refused before getter")
def neutral_passive(p):
 # Valid canonical raw only in these two contexts; never call for damaged
 # UTF16. All input/scene/lock/native reads occur before own public getter.
 return p.evaluate("""async k=>{const c=document.querySelector('#instrument');return {raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,reads:qaReads,denialReads:qaDenialReads,sequence:qaRenderSeq,nativeLost:c.getContext('webgl2').isContextLost(),canvasHeld:c.dataset.unrecoveredGraphics,inert:c.inert,aria:c.getAttribute('aria-hidden'),computed:getComputedStyle(c).visibility,passive:qaPassive(),identity:document.querySelector('#fixture').textContent,sourceHit:document.querySelector('#source-hit').textContent,authority:document.querySelector('#authority').textContent,referenceOnly:!document.querySelector('#reference-only').hidden,geometryRows:document.querySelector('#geometry-report').children.length,controls:[...document.querySelectorAll('#kind,#cursor,#a-shelf,#a-enter,#a-leave,#b-shelf,#b-enter,#b-leave,#apply-schedule,#discard,#set-cursor,#outer,#glass,#export-diagnostic,#export,#import-btn,#new-btn,#repair-btn')].map(o=>({id:o.id,disabled:o.disabled})),held:(await navigator.locks.query()).held.filter(l=>l.name===k).map(l=>l.name),storage:qaStoreEvents,boundary:qaBoundary,underlying:qaUnderlying,confirm:window.qaNeutralConfirm??null}}""",key)
def neutral_explicit(p,name,before,drift,external):
 assert name in ("stale-consent","captured-area-denied-accessor");captured=name=="captured-area-denied-accessor";assert (drift is None)==captured;anchor=before if captured else drift
 initial=neutral_passive(p);e=dict(name=name,trigger="native-captured-area" if captured else "trusted-stale-consent",before=before,drift=drift,initialAfterTrigger=initial,firstPublicGetter=None);save(name+"-neutral-receipt.json",e)
 lease_free(p);after=neutral_passive(p);e["after"]=after;save(name+"-neutral-receipt.json",e);e["screenshot"]=shot(p,name+"-neutral-desktop")
 if after["passive"]["canvasVisible"]:e["canvasScreenshot"]=shot(p,name+"-neutral-canvas","#instrument")
 final=neutral_passive(p);e["afterAllScreensBeforeGetter"]=final;save(name+"-neutral-receipt.json",e)
 assert before["raw"]!=external and initial["raw"]==after["raw"]==final["raw"]==external and all(z["writes"]==z["attempts"]==0 for z in (before,anchor,initial,after,final)) and before["held"]==anchor["held"]==[key] and after["held"]==final["held"]==[] and before["passive"]["indicatorsVisible"] and anchor["passive"]["canvasVisible"] and not before["nativeLost"]
 if captured:
  assert all(z["denialReads"]==0 for z in (before,initial,after,final)) and before["confirm"] is None and after["confirm"] is None and not any(x["relevant"] for x in before["storage"])
  assert any(x["trusted"] and not x["relevant"] and x["area"]=="session" and x["key"]==key for x in before["storage"]) and any(not x["trusted"] and not x["relevant"] and x["area"]=="local" and x["key"]==key for x in before["storage"])
  event=[x for x in initial["storage"] if x["trusted"] and x["relevant"] and not x["suppressed"] and x["area"]=="local" and x["key"]==key];assert len(event)==1 and event[0]["oldValue"]==before["raw"] and event[0]["newValue"]==external
 else:
  assert drift["raw"]==external and any(x["trusted"] and x["relevant"] and x["suppressed"] and x["oldValue"]==before["raw"] and x["newValue"]==external for x in drift["storage"])
  q=after["confirm"];assert q and q["trusted"] and q["target"]=="replacement-confirm" and q["raw"]==external and q["writes"]==q["attempts"]==0
 for z in (initial,after,final):
  a=z["passive"];assert a["identity"]==a["custody"]==a["doorState"]=="Unknown saved state" and a["sourceVisible"] and a["referenceLabelVisible"] and not a["indicatorsVisible"] and all(not x["visible"] for x in a["samples"].values()) and a["rawExportDisabled"] and a["resultExportDisabled"] and a["journalRows"]==0 and z["geometryRows"]==0 and z["referenceOnly"] and "No recovered archive selection" in a["chart"] and "No recovered source selection" in z["sourceHit"] and len(z["controls"])==18 and all(x["disabled"] for x in z["controls"])
  assert a["sourceRest"]==before["passive"]["sourceRest"] and a["outer"]["uuid"]==before["passive"]["outer"]["uuid"] and a["glass"]["uuid"]==before["passive"]["glass"]["uuid"]
  assert all(a["samples"][k]["uuid"]==before["passive"]["samples"][k]["uuid"] for k in ("A","B"))
 draws=[x for x in after["underlying"] if x["sequence"]>anchor["sequence"]];later=[x for x in final["underlying"] if x["sequence"]>anchor["sequence"]]
 assert all(x["raw"]==external and x["sourceVisible"] and x["referenceLabelVisible"] and not x["indicatorsVisible"] and x["identity"]=="Unknown saved state" for x in later)
 a=after["passive"];assert final["passive"]["canvasVisible"]==a["canvasVisible"] and final["passive"]["canvasHeld"]==a["canvasHeld"]
 if a["canvasVisible"]:
  assert not after["nativeLost"] and after["canvasHeld"]=="clear" and not after["inert"] and after["aria"] is None and after["computed"]=="visible" and draws and draws[-1]["sequence"]==after["sequence"] and any(x["returned"] is True and x["after"]["sequence"] in {d["sequence"] for d in draws} and x["before"]["canvasHeld"] and not x["before"]["canvasVisible"] for x in after["boundary"])
  e["outcome"]="actual successful visible neutral reference draw"
 else:
  assert a["canvasHeld"] and after["canvasHeld"]=="held" and after["inert"] and after["aria"]=="true" and after["computed"]=="hidden"
  if after["nativeLost"]:assert not draws and after["sequence"]==anchor["sequence"]
  e["outcome"]="honest held graphics; no current visible scene"
 e["firstPublicGetter"]=unknown(p,held=not a["canvasVisible"]);e["afterGetter"]=neutral_passive(p);save(name+"-neutral-receipt.json",e);assert e["afterGetter"]["raw"]==external and e["afterGetter"]["writes"]==e["afterGetter"]["attempts"]==0 and e["afterGetter"]["held"]==[]
 return e
def replacement_observer(p,success):
 # This observer records genuine product status and actual native scene/record
 # immediately on successful replacement, before any own public getter.
 p.evaluate("""([k,success])=>{window.qaReplacement=null;window.qaReplacementNext=null;const take=()=>({codes:(()=>{const r=qaPeek(k);return r===null?null:Array.from({length:r.length},(_,i)=>r.charCodeAt(i))})(),writes:qaWrites,attempts:qaAttempts,sequence:qaRenderSeq,ordered:qaOrderedCallbacks,event:document.querySelector('#event').textContent,passive:qaPassive()});const ob=new MutationObserver(()=>{if(document.querySelector('#event').textContent.includes(success)){ob.disconnect();qaReplacement=take();requestAnimationFrame(()=>qaReplacementNext=take())}});ob.observe(document.querySelector('#event'),{childList:true,subtree:true,characterData:true})}""",[key,success])
def import_fixture(p,n,answer=True,kind="json",new=False):
 prior=codes(p);w=writes(p);b=p.evaluate("qaPassive()");ordered=p.evaluate("qaOrderedCallbacks");success="Damaged record repaired" if kind=="repair" else "New original archived review started." if new else "Exact original-input session restored"
 replacement_observer(p,success)
 if new:p.locator("#new-btn").click();decide(p,answer)
 else:upload(p,"fixture-"+n+".json",kind=kind,answer=answer)
 message(p,success);p.wait_for_function("qaReplacement!==null&&qaReplacementNext!==null");immediate=p.evaluate("qaReplacement");later=p.evaluate("qaReplacementNext")
 row=dict(fixture=n,kind=kind,new=new,priorCodes=prior,writesBefore=w,before=b,immediate=immediate,nextRAF=later,orderedBefore=ordered);replacements.append(row);save("replacements.json",replacements)
 expected=fixtures[n]["raw"];assert immediate["codes"]==later["codes"]==list(map(ord,expected)) and immediate["writes"]==later["writes"]==w+1 and immediate["ordered"]==later["ordered"]==ordered and immediate["passive"]["sourceUUID"]==later["passive"]["sourceUUID"]==b["sourceUUID"]
 for k in ("A","B"):assert immediate["passive"]["samples"][k]["uuid"]==later["passive"]["samples"][k]["uuid"]==b["samples"][k]["uuid"]
 assert raw(p)==expected and p.evaluate("viosInspection.receipt()") is None and not p.evaluate("viosInspection.busy()")
 actual=metric_data(p);assert all(immediate["passive"]["samples"][short]["position"]==later["passive"]["samples"][short]["position"]==actual["source"]["samples"][ident]["local"] for short,ident in (("A","VIOS-A"),("B","VIOS-B")));assert actual["sourceRoot"]["uuid"]==b["sourceUUID"] and immediate["passive"]["outer"]["quaternion"]==later["passive"]["outer"]["quaternion"]==actual["source"]["outer"]["quaternion"] and immediate["passive"]["glass"]["quaternion"]==later["passive"]["glass"]["quaternion"]==actual["source"]["glass"]["quaternion"]
 row["current"]=raw(p);row["actualCanonical"]=actual;save("replacements.json",replacements);step("trusted exact replacement "+n)
def loss(p):
 p.evaluate("()=>{qaGL=[];window.qaLoss=document.querySelector('#instrument').getContext('webgl2').getExtension('WEBGL_lose_context');if(!qaLoss)throw Error('Native context-loss extension unavailable');qaLoss.loseContext()}");p.wait_for_function("document.querySelector('#instrument').getContext('webgl2').isContextLost()&&qaGL.some(e=>e.trusted&&e.type==='webglcontextlost'&&e.lost)");lease_free(p)
def restore(p,known=True):
 p.evaluate("qaLoss.restoreContext()");p.wait_for_function("!document.querySelector('#instrument').getContext('webgl2').isContextLost()&&qaGL.some(e=>e.trusted&&e.type==='webglcontextrestored'&&!e.lost)");settle(p);assert p.evaluate("qaGL")==[{"type":"webglcontextlost","trusted":True,"lost":True},{"type":"webglcontextrestored","trusted":True,"lost":False}]
 if known:p.wait_for_function("viosInspection.writable()&&document.querySelector('#instrument').dataset.unrecoveredGraphics==='clear'")
def held_body_valid(h,stage):
 if not h:return False
 common=(h["url"]==base+"/equipment/07-02/solver.mjs" and h["status"]==200 and h["cache"]=="no-store, max-age=0" and h["nativeResponse"] is True and h["nativeMethod"] is True and h["prototypeUnchanged"] is True and h["returnedSameResponse"] is True and h["invocations"]==1 and h["receiverSame"] is True and h["argsLength"]==0 and h["bodyUsedBefore"] is False and h["bodyUsedAfter"] is True and h["nativeCompleted"] is True and h["nativeArrayBuffer"] is True and h["bytes"]==10576 and h["sha256"]=="9873bffd05cf66f05e9edcabe97532ad042b465d97f5f7583fbc4e5c81070c85")
 held=(h["releaseRequested"] is False and h["returned"] is False and h["returnedSameBuffer"] is False and h["appDigestCalls"]==0 and h["appDigestSameBuffer"] is False and h["appDigestAfterRelease"] is False and h["appDigestAlgorithm"] is None)
 released=(h["releaseRequested"] is True and h["returned"] is True and h["returnedSameBuffer"] is True and h["appDigestCalls"]==1 and h["appDigestSameBuffer"] is True and h["appDigestAfterRelease"] is True and h["appDigestAlgorithm"]=="SHA-256")
 optional=(h["releaseRequested"] is True and h["returnedSameBuffer"]==h["returned"] and (released or h["appDigestCalls"]==0 and h["appDigestSameBuffer"] is False and h["appDigestAfterRelease"] is False and h["appDigestAlgorithm"] is None))
 return common and {"held":held,"released":released,"optional":optional}[stage]
def early(p,peerpage,kind,gate):
 old=raw(p);assert old==fixtures["A-departs"]["raw"];p.wait_for_function("qaFontWait" if gate=="font" else "qaSourceWait")
 extra={}
 if gate=="source":
  label=page_labels[p];f=label+"-held-body-network.json";net=departure_network(p,label,DEPARTURE_ROUTES,f,label,want_blob=False)
  beforeBody=p.evaluate("""async k=>({body:qaSourceBody,raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,reads:qaReads,draws:qaRenderSeq,controller:typeof viosInspection,blobs:qaBlobs.length,held:(await navigator.locks.query()).held.filter(l=>l.name===k)})""",key)
  extra=dict(heldBodyNetwork=f,heldBodyBefore=beforeBody);save(label+"-held-body-before.json",beforeBody);assert held_body_valid(beforeBody["body"],"held") and beforeBody["raw"]==old and beforeBody["writes"]==beforeBody["attempts"]==beforeBody["reads"]==beforeBody["draws"]==beforeBody["blobs"]==0 and beforeBody["controller"]=="undefined" and not beforeBody["held"],beforeBody
 if kind=="B-A":raw_set(peerpage,fixtures["B-enters"]["raw"]);p.wait_for_function("qaStoreEvents.some(e=>e.relevant&&e.newValue!==null)");raw_set(peerpage,old)
 else:peerpage.evaluate("qaExternalClear()");p.wait_for_function("qaStoreEvents.some(e=>e.relevant&&e.key===null)");raw_set(peerpage,old)
 p.wait_for_function("qaStoreEvents.filter(e=>e.relevant).length>=2")
 if gate=="source":
  h=p.evaluate("qaSourceBody");extra["heldBodyBeforeRelease"]=h;save(page_labels[p]+"-held-body-before-release.json",h);assert held_body_valid(h,"held"),h
 p.evaluate("qaFontRelease()" if gate=="font" else "qaSourceResume()")
 p.wait_for_function("document.querySelector('#authority').textContent.includes('Startup interrupted')")
 receipt=p.evaluate("""async k=>({raw:qaPeek(k),writes:qaWrites,reads:qaReads,events:qaStoreEvents,draws:qaRenderSeq,controller:typeof viosInspection,canvas:document.querySelector('#instrument').dataset.unrecoveredGraphics,identity:document.querySelector('#fixture').textContent,held:(await navigator.locks.query()).held.filter(l=>l.name===k)})""",key)
 assert receipt["raw"]==old and receipt["writes"]==0 and receipt["draws"]==0 and receipt["controller"]=="undefined" and receipt["canvas"]=="held" and receipt["identity"]=="Unknown saved state" and not receipt["held"] and len([e for e in receipt["events"] if e["relevant"] and e["trusted"]])>=2 and receipt["reads"]==(1 if gate=="font" else 0),receipt
 if gate=="source":
  afterBody=p.evaluate("()=>({body:qaSourceBody,blobs:qaBlobs.length,fetches:qaSourceFetches})");extra["heldBodyAfter"]=afterBody;save(page_labels[p]+"-held-body-after.json",afterBody);assert held_body_valid(afterBody["body"],"released") and afterBody["blobs"]==0 and afterBody["fetches"]==1,afterBody
 peers.append(dict(name="early-"+gate+"-"+kind,receipt=receipt,**extra));save("peers.json",peers);shot(p,"early-"+gate+"-"+kind);step("real early captured native storage "+gate+" "+kind)
def departure_state(p,gate):
 return p.evaluate("""async ([k,gate])=>({gate,origin:location.origin,url:location.href,raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,reads:qaReads,draws:qaRenderSeq,controller:typeof viosInspection,sourceWait:qaSourceWait,sourceResume:typeof qaSourceResume,heldSourceBody:qaSourceBody,moduleBlobs:qaBlobs.length,fontWait:qaFontWait,fontReleased:qaFontReleased,lockEntered:qaLockEntered,lockPassed:qaLockPassed,lockResume:typeof qaLockResume,fileWaiting:qaFileWaiting,fileResume:typeof qaFileResume,canvas:document.querySelector('#instrument').dataset.unrecoveredGraphics,visible:getComputedStyle(document.querySelector('#instrument')).visibility==='visible',authority:document.querySelector('#authority').textContent,identity:document.querySelector('#fixture').textContent,scene:qaPassive(),held:(await navigator.locks.query()).held.filter(l=>l.name===k).map(l=>({name:l.name,mode:l.mode}))})""",[key,gate])
def depart(p,gate):
 # Genuine navigation with a deliberately pending named *application* gate.
 # No global idle, timeout relaxation, product getter, or forced release.
 label=page_labels[p];other=peer(p.context,"departure-peer-"+gate)
 peerNet=departure_network(other,"departure-peer-"+gate,{"/qa-peer.html":"document"},"departure-"+gate+"-peer-network.json",gate,peer_only=True)
 preNet=departure_network(p,label,DEPARTURE_ROUTES,"departure-"+gate+"-station-network.json",gate,want_blob=gate!="source")
 before=departure_state(p,gate)
 readyCheck={"source":before["sourceWait"] and before["sourceResume"]=="function" and held_body_valid(before["heldSourceBody"],"held") and before["moduleBlobs"]==0 and before["controller"]=="undefined" and before["reads"]==0 and before["draws"]==0 and before["scene"] is None,"font":before["fontWait"] and not before["fontReleased"] and before["controller"]=="undefined" and before["reads"]==1 and before["draws"]==0 and before["scene"] is None,"lock":before["lockEntered"]==1 and before["lockPassed"]==0 and before["lockResume"]=="function" and before["controller"]=="undefined","file":before["fileWaiting"]==1 and before["fileResume"]=="function" and before["controller"]=="object" and before["scene"] is not None and before["scene"]["sourceVisible"] and before["scene"]["indicatorsVisible"]}[gate]
 otherBefore=dict(origin=other.evaluate("location.origin"),raw=raw(other),writes=writes(other),held=other.evaluate("async k=>(await navigator.locks.query()).held.filter(l=>l.name===k).map(l=>({name:l.name,mode:l.mode}))",key),available=probe(other))
 old=before["raw"];w=before["writes"];rr=dict(gate=gate,before=before,peerBefore=otherBefore,namedReady=readyCheck,preNetwork="departure-"+gate+"-station-network.json",peerNetwork="departure-"+gate+"-peer-network.json",complete=False);departures.append(rr);save("departures.json",departures)
 assert readyCheck and old==fixtures["A-departs"]["raw"] and w==before["attempts"]==otherBefore["writes"]==0 and otherBefore["raw"]==old and before["origin"]==otherBefore["origin"]==base and before["url"]==url and before["held"]==otherBefore["held"] and len(before["held"])==int(gate in ("lock","file")) and otherBefore["available"]==(gate in ("source","font")),rr
 assert before["canvas"]==("clear" if gate=="file" else "held"),rr
 # Native capture before source's registered non-capture listener, then
 # later receipt after product withdrawal; release only matching held promise.
 p.evaluate("""([k,gate])=>{const take=e=>({trusted:e.isTrusted,correct:e.target===window||e.target===document,persisted:e.persisted,gate,raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,reads:qaReads,draws:qaRenderSeq,controller:typeof viosInspection,sourceWait:qaSourceWait,heldSourceBody:qaSourceBody,moduleBlobs:qaBlobs.length,fontWait:qaFontWait,lockEntered:qaLockEntered,lockPassed:qaLockPassed,fileWaiting:qaFileWaiting,canvas:document.querySelector('#instrument').dataset.unrecoveredGraphics,visible:getComputedStyle(document.querySelector('#instrument')).visibility==='visible',authority:document.querySelector('#authority').textContent,identity:document.querySelector('#fixture').textContent,scene:qaPassive(),journalRows:document.querySelector('#journal').children.length,chart:document.querySelector('#geometry-chart').textContent,exportDisabled:document.querySelector('#export').disabled,resultDisabled:document.querySelector('#export-diagnostic').disabled});window.addEventListener('pagehide',e=>qaNativeSession.setItem('qa-depart-before',JSON.stringify(take(e))),{capture:true,once:true});window.addEventListener('pagehide',e=>{qaNativeSession.setItem('qa-depart',JSON.stringify(take(e)));if(gate==='font')qaFontRelease();if(gate==='source')qaSourceResume();if(gate==='lock')qaLockResume();if(gate==='file')qaFileResume();queueMicrotask(()=>qaNativeSession.setItem('qa-depart-microtask',JSON.stringify(take(e))));},{once:true})}""",[key,gate])
 capture_blobs(p,"before-pagehide")
 p.goto(base+"/qa-peer.html",wait_until="domcontentloaded")
 pre=p.evaluate("JSON.parse(qaNativeSession.getItem('qa-depart-before'))");r=p.evaluate("JSON.parse(qaNativeSession.getItem('qa-depart'))");micro=p.evaluate("JSON.parse(qaNativeSession.getItem('qa-depart-microtask'))")
 rr.update(nativeBefore=pre,nativeAfter=r,microtask=micro,postRaw=raw(p),postWrites=writes(p));save("departures.json",departures)
 assert pre and r and pre["trusted"] and pre["correct"] and r["trusted"] and r["correct"] and r["raw"]==pre["raw"]==old and r["writes"]==pre["writes"]==w and r["attempts"]==pre["attempts"]==0 and r["draws"]==pre["draws"] and r["canvas"]=="held" and not r["visible"] and r["identity"]=="Unknown saved state" and "Page departed" in r["authority"] and r["journalRows"]==0 and "No recovered archive selection" in r["chart"] and r["exportDisabled"] and r["resultDisabled"] and raw(p)==old,rr
 assert {"source":r["sourceWait"],"font":r["fontWait"],"lock":r["lockEntered"]==1 and r["lockPassed"]==0,"file":r["fileWaiting"]==1}[gate]
 if r["scene"] is not None:assert not r["scene"]["indicatorsVisible"] and not r["scene"]["canvasVisible"] and r["scene"]["sourceUUID"]==pre["scene"]["sourceUUID"]
 if micro:assert micro["raw"]==old and micro["writes"]==w and micro["attempts"]==0 and micro["canvas"]=="held" and micro["draws"]==r["draws"]
 if gate=="source":
  assert held_body_valid(pre["heldSourceBody"],"held") and held_body_valid(r["heldSourceBody"],"held") and pre["moduleBlobs"]==r["moduleBlobs"]==0 and pre["reads"]==r["reads"]==0 and pre["controller"]==r["controller"]=="undefined"
  if micro:assert held_body_valid(micro["heldSourceBody"],"optional") and micro["moduleBlobs"]==0 and micro["reads"]==0 and micro["controller"]=="undefined"
 postNet=departure_network(p,label,{"/qa-peer.html":"document"},"departure-"+gate+"-post-network.json",gate,peer_only=True)
 lease_free(p);lease_free(other);post=dict(raw=raw(other),writes=writes(other),available=probe(other),navigationAvailable=probe(p),origin=other.evaluate("location.origin"));rr.update(postNetwork="departure-"+gate+"-post-network.json",peerAfter=post);save("departures.json",departures)
 assert post["raw"]==old and post["writes"]==0 and post["available"] and post["navigationAvailable"] and post["origin"]==base
 rr["complete"]=True;save("departures.json",departures);close_page(other)
 peers.append(dict(name="genuine-native-pagehide-"+gate,receipt=r,microtask=micro,departure="departure-"+gate+"-station-network.json",lateContinuationClaim=False,explanation="Actual pending callback released at native pagehide. The departed document is not observed later; persisted flag retained, no claim of later resumed execution. Separate exact dual-runtime extracted app test proves late return guard."));save("peers.json",peers);step("native pagehide "+gate)

def select_key(p,id,keyname,expected):
 loc=p.locator("#"+id);loc.focus();p.keyboard.press(keyname);p.keyboard.press("Tab");assert loc.input_value()==expected,(id,loc.input_value(),expected)
def cursor(p,t):
 type_field(p,"cursor",t);act(p,"#set-cursor")
def run(browser):
 c=ctx(browser,stored=fixtures["original"]["raw"]);p=page_new(c,"operator");assert p.evaluate("viosInspection.writable()") and raw(p)==fixtures["original"]["raw"] and writes(p)==0
 record(p,"original","original");g=metric_data(p);assert g["sourceTriangles"]==43768 and g["historicalTriangles"]==11918 and all(abs(a-b)<.0005 for a,b in zip([g["source"]["closed"][1][i]-g["source"]["closed"][0][i] for i in range(3)],[.637,.905,.7902])) and all(abs(a-b)<.0001 for a,b in zip(g["source"]["chamber"],[.47,.607,.576]))
 p.wait_for_function("Array.from(document.querySelectorAll('.source-plates img')).every(i=>i.complete&&i.naturalWidth>0)");refs=p.locator(".source-plates img").evaluate_all("imgs=>imgs.map(i=>({complete:i.complete,width:i.naturalWidth,height:i.naturalHeight,src:i.src,caption:i.nextElementSibling.textContent}))")
 assert len(refs)==2 and all(x["complete"] and x["width"]>0 and x["height"]>0 and x["src"].startswith(base+"/equipment/07-02/geometry/") for x in refs);save("source-preview.json",refs)
 assert download(p,"#archive-original","archive-original.json")=="original-vios-archival-reference.json" and (out/"archive-original.json").read_bytes()==(dist/"equipment/07-02/example-result.json").read_bytes()
 for t in ("dark","light"):
  theme(p,t);pose(p,"overview");viewport(p,"tc-"+t+"-desktop");chart_views(p,"tc-"+t+"-desktop")
  for n in ("overview","front","rear","side","three","grip","archivedFront","archivedThree"):metric(p,n,t)
  p.set_viewport_size({"width":390,"height":844});pose(p,"overview");viewport(p,"tc-"+t+"-narrow");chart_views(p,"tc-"+t+"-narrow");p.set_viewport_size({"width":1440,"height":1080});wait(p)
 pose(p,"chamber");source_click(p,"GlassLatchHandle","OuterDoorPanel",False)
 pose(p,"grip");source_click(p,"OuterDoorGrip","OuterDoorGrip",True,"outer",slow=True);record(p,"dry-outer","dry-outer")
 pose(p,"chamber");source_click(p,"GlassLatchHandle","GlassLatchHandle",True,"glass");record(p,"dry-both","dry-both")
 assert not p.locator("#outer").is_enabled() and not p.locator("#new-btn").is_enabled() and not p.locator("#import-btn").is_enabled() and not p.locator("#kind").is_enabled()
 cursor(p,317);record(p,"open-A-cursor");assert p.evaluate("viosInspection.archive().occupancy[0].present")
 for t in ("dark","light"):
  theme(p,t)
  for n in ("overview","front","rear","side","three","chamber","openGrip","openLatch"):metric(p,n,t,"openA","VIOS-A" if n=="chamber" else None)
 cursor(p,900);record(p,"open-B-cursor")
 for t in ("dark","light"):
  theme(p,t);metric(p,"chamber",t,"openB","VIOS-B")
 cursor(p,317);pose(p,"openLatch");source_click(p,"GlassLatchHandle","GlassLatchHandle",True,"glass");pose(p,"openGrip");source_click(p,"OuterDoorGrip","OuterDoorGrip",True,"outer");record(p,"dry-recovered")
 for t,n in ((254,"pre-edge"),(255,"edge-start"),(285,"edge-end"),(600,"A-departs"),(900,"B-enters"),(1200,"B-departs")):
  cursor(p,t);record(p,n)
 # Actual typed schedule and strict shared edge; no overlap accepted.
 w=writes(p);old=raw(p);select_key(p,"b-shelf","Home","1");type_field(p,"b-enter",599);assert not p.locator("#apply-schedule").is_enabled() and raw(p)==old and writes(p)==w
 type_field(p,"b-enter",600);act(p,"#apply-schedule");cursor(p,600);record(p,"same-shelf-edge")
 old=raw(p);w=writes(p);select_key(p,"kind","End","temperature");wait(p);assert writes(p)==w+1 and raw(p)!=old;cursor(p,369);record(p,"temperature-trough")
 for t in ("dark","light"):
  theme(p,t);pose(p,"overview");viewport(p,"temp-"+t+"-desktop");chart_views(p,"temp-"+t+"-desktop")
  p.set_viewport_size({"width":390,"height":844});pose(p,"overview");viewport(p,"temp-"+t+"-narrow");chart_views(p,"temp-"+t+"-narrow");p.set_viewport_size({"width":1440,"height":1080});wait(p)
 assert download(p,"#export-diagnostic","current-archive-diagnostic.json")=="vios-archived-review-diagnostic.json" and json.loads((out/"current-archive-diagnostic.json").read_text())==p.evaluate("viosInspection.archive()")
 assert download(p,"#export","portable.json")=="vios-input-session.json" and (out/"portable.json").read_bytes()==raw(p).encode()
 old=raw(p);capture_blobs(p,"before-reload");p.reload(wait_until="domcontentloaded");wait(p);assert raw(p)==old and p.evaluate("viosInspection.writable()") and writes(p)==0;record(p,"reload")
 upload(p,"fixture-original.json",answer="escape");assert raw(p)==old and writes(p)==0
 upload(p,"fixture-original.json",synthetic=True);assert raw(p)==old and writes(p)==0 and not p.locator("#replacement-consent").is_visible()
 (out/"duplicate.json").write_bytes(old.encode());(out/"bom.json").write_bytes(b"\xef\xbb\xbf"+fixtures["original"]["raw"].encode());(out/"invalid-utf8.json").write_bytes(b"\xff\xfe")
 bad=json.loads(fixtures["original"]["raw"]);bad["state"]["cursorS"]=999;(out/"tampered.json").write_text(json.dumps(bad,separators=(",",":")))
 for n in ("duplicate.json","bom.json","invalid-utf8.json","tampered.json"):
  prior=p.locator("#event").inner_text();upload(p,n);p.wait_for_function("v=>document.querySelector('#event').textContent!==v&&document.querySelector('#event').textContent.includes('Input refused')",arg=prior);assert raw(p)==old and writes(p)==0 and not p.locator("#replacement-consent").is_visible()
 import_fixture(p,"dry-both",answer="keyboard");record(p,"import-open","dry-both");assert not p.locator("#new-btn").is_enabled()
 act(p,"#glass","glass");act(p,"#outer","outer");record(p,"import-recovered")
 import_fixture(p,"original",new=True);record(p,"new-review","original");close_page(p);c.close()
 # Exact cap generated on runner by the immutable actual reducer, not a Python
 # fabricated fixture. Legitimate native two close operations reach terminal.
 cap=json.loads((out/"cap-fixtures.json").read_text())
 c=ctx(browser,stored=cap["open"]["raw"]);p=page_new(c,"cap");assert len(snapshot(p)["journal"])==126 and not p.locator("#outer").is_enabled() and not p.locator("#new-btn").is_enabled();old=raw(p);type_field(p,"cursor",22);assert not p.locator("#set-cursor").is_enabled() and raw(p)==old and writes(p)==0
 act(p,"#glass","glass");assert len(snapshot(p)["journal"])==127 and p.locator("#outer").is_enabled()
 act(p,"#outer","outer");assert raw(p)==cap["closed"]["raw"] and p.evaluate("viosInspection.archive()")==cap["closed"]["derived"] and len(snapshot(p)["journal"])==128 and p.locator("#new-btn").is_enabled() and not p.locator("#outer").is_enabled();record(p,"cap-terminal");shot(p,"cap-terminal");close_page(p);c.close()
 # Genuine attached original shared callback, healthy owner and read-only peer,
 # then controlled real peer drift with notification held and native callback refused.
 c=ctx(browser,stored=fixtures["A-departs"]["raw"]);p=page_new(c,"theme-owner");assert p.evaluate("viosInspection.writable()")
 pose(p,"overview");theme_callback(p,"light" if p.locator("html").get_attribute("data-theme")=="dark" else "dark")
 ro=page_new(c,"theme-reader");assert not ro.evaluate("viosInspection.writable()") and raw(ro)==raw(p);theme_callback(ro,"light" if ro.locator("html").get_attribute("data-theme")=="dark" else "dark",read_only=True);close_page(ro)
 other=peer(c);stale_callback(p,other,fixtures["B-enters"]["raw"]);close_page(other);close_page(p);c.close()
 # Native context loss/healthy restore, exact raw and same geometry identity;
 # deliberate genuine key-null clear while lost, no stale display before getter.
 c=ctx(browser,stored=fixtures["dry-both"]["raw"]);p=page_new(c,"gl");old=raw(p);ids=body_ids(metric_data(p));p.evaluate("()=>{let c=document.querySelector('#instrument');c.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));c.dispatchEvent(new Event('webglcontextrestored'))}")
 synthetic=p.evaluate("qaGL");assert len(synthetic)==2 and all(not x["trusted"] and not x["lost"] for x in synthetic) and p.evaluate("viosInspection.writable()") and not probe(p) and raw(p)==old and writes(p)==0
 loss(p);before=p.evaluate("qaPassive()");assert before["canvasHeld"] and not before["canvasVisible"] and not p.evaluate("viosInspection.writable()") and raw(p)==old and writes(p)==0;shot(p,"native-gl-held")
 restore(p);assert body_ids(metric_data(p))==ids and raw(p)==old and writes(p)==0;record(p,"gl-restored","dry-both")
 peerpage=peer(c);loss(p);peerpage.evaluate("qaExternalClear()");p.wait_for_function("qaStoreEvents.some(e=>e.trusted&&e.relevant&&e.key===null)");pre=p.evaluate("qaPassive()");assert pre["canvasHeld"] and not pre["canvasVisible"] and not pre["indicatorsVisible"];q=unknown(p);assert raw(p) is None and writes(p)==0;shot(p,"native-gl-clear-unknown");restore(p,False);after=unknown(p,held=False)
 contexts.append(dict(name="native-loss-restore-clear",synthetic=synthetic,firstHeld=before,beforeGetter=pre,events=p.evaluate("qaGL"),unknown=q,after=after));save("contexts.json",contexts);peerpage.close();close_page(p);c.close()
 c=ctx(browser,stored=fixtures["dry-both"]["raw"]);p=page_new(c,"gl-peer-held");other=peer(c);loss(p);p.evaluate("qaSuppress=true");external=fixtures["B-enters"]["raw"];raw_set(other,external);p.wait_for_function("qaStoreEvents.some(e=>e.relevant&&e.suppressed)");pre=p.evaluate("qaPassive()");q=unknown(p);assert raw(p)==external and writes(p)==0 and pre["canvasHeld"] and not pre["canvasVisible"] and not q["passive"]["indicatorsVisible"];shot(p,"native-gl-peer-before-restore");restore(p,False);q2=unknown(p,held=False);assert raw(p)==external and writes(p)==0;lease_free(p)
 contexts.append(dict(name="native-loss-held-peer-getter-before-restore",pre=pre,unknown=q,after=q2,events=p.evaluate("qaGL")));save("contexts.json",contexts);close_page(other);close_page(p);c.close()
 # Trusted stale consent with actual C peer while dialog open: explicit healthy
 # refresh may reveal only freshly rendered neutral static reference, not current.
 c=ctx(browser,stored=fixtures["A-departs"]["raw"]);p=page_new(c,"consent-stale");other=peer(c);settle(p);p.evaluate("qaInstallBoundary()");p.evaluate("qaResetTheme()");before=neutral_passive(p);p.evaluate("qaSuppress=true");upload(p,"fixture-temperature-only.json");wait_consent(p)
 external=fixtures["B-enters"]["raw"];raw_set(other,external);p.wait_for_function("qaStoreEvents.some(e=>e.suppressed&&e.relevant)");drift=neutral_passive(p);save("stale-consent-neutral-pre.json",dict(before=before,drift=drift,peerExactRaw=raw(other)))
 p.evaluate("""k=>{window.qaNeutralConfirm=null;document.addEventListener('click',function h(e){if(e.target.id!=='replacement-confirm')return;document.removeEventListener('click',h,true);qaNeutralConfirm={trusted:e.isTrusted,target:e.target.id,raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,sequence:qaRenderSeq}},true)}""",key)
 decide(p,True);e=neutral_explicit(p,"stale-consent",before,drift,external);assert raw(other)==external
 peers.append(dict(name="stale-consent",unknown=e["firstPublicGetter"],raw=raw(p),neutralReceipt="stale-consent-neutral-receipt.json",peerExactRaw=raw(other)));save("peers.json",peers);close_page(other);close_page(p);c.close()
 # Strict active read / quota / suppressed-peer current getter unknown paths.
 c=ctx(browser,stored=fixtures["A-departs"]["raw"]);p=page_new(c,"active-denied");p.evaluate("qaDeny=true");q=unknown(p);assert raw(p)==fixtures["A-departs"]["raw"] and writes(p)==0;lease_free(p);authority_cases.append(dict(name="active-denied",raw=raw(p),counts=counts(p),unknown=q));save("unknown-cases.json",authority_cases);shot(p,"active-denied");close_page(p)
 p=page_new(c,"quota");p.evaluate("qaQuota=true");p.locator("#outer").click();wait(p);q=unknown(p);assert raw(p)==fixtures["A-departs"]["raw"] and writes(p)==0 and counts(p)["attempts"]==1;lease_free(p);authority_cases.append(dict(name="quota-denied",raw=raw(p),counts=counts(p),unknown=q));save("unknown-cases.json",authority_cases);shot(p,"quota-denied");close_page(p)
 p=page_new(c,"held-notify");other=peer(c);p.evaluate("qaSuppress=true");raw_set(other,fixtures["B-enters"]["raw"]);p.wait_for_function("qaStoreEvents.some(e=>e.suppressed&&e.relevant)");pre=p.evaluate("qaPassive()");assert pre["indicatorsVisible"] and pre["canvasVisible"];q=unknown(p);lease_free(p);assert raw(p)==fixtures["B-enters"]["raw"] and writes(p)==0;peers.append(dict(name="getter-before-notification",before=pre,unknown=q));save("peers.json",peers);shot(p,"held-notify-unknown");close_page(other);close_page(p);c.close()
 # No malformed UTF16 string crosses the automation driver, including all
 # nested prior/partial file receipts, replacement events or page captures.
 c=ctx(browser,deny=True,stored=fixtures["A-departs"]["raw"]);p=page_new(c,"startup-denied",False);p.wait_for_function("typeof viosInspection!=='undefined'");q=unknown(p,held=False);assert raw(p)==fixtures["A-departs"]["raw"] and writes(p)==0;authority_cases.append(dict(name="startup-denied",raw=raw(p),counts=counts(p),unknown=q));save("unknown-cases.json",authority_cases);shot(p,"startup-denied");close_page(p);c.close()
 c=ctx(browser,stored=fixtures["A-departs"]["raw"]);p=page_new(c,"seed-malformed");malformed=[120,0,55296,13,10,56320];p.evaluate("([k,cs])=>{qaExternalSet(k,String.fromCharCode(...cs));return true}",[key,malformed]);assert codes(p)==malformed;close_page(p)
 p=page_new(c,"malformed",False);p.wait_for_function("typeof viosInspection!=='undefined'");assert codes(p)==malformed and p.evaluate("viosInspection.canRepair()");q=unknown(p,held=False,damaged=True)
 assert download(p,"#export","forensic.bin")=="vios-damaged.utf16le.bin" and (out/"forensic.bin").read_bytes()==b"".join(x.to_bytes(2,"little") for x in malformed) and codes(p)==malformed and writes(p)==0;authority_cases.append(dict(name="malformed-forensic",codes=codes(p),counts=counts(p),sha256=sha((out/"forensic.bin").read_bytes()),unknown=q));save("unknown-cases.json",authority_cases);shot(p,"forensic");import_fixture(p,"B-enters",kind="repair");record(p,"repaired","B-enters");close_page(p);c.close()
 # Genuine early source and font awaits with actual same-origin peer B→A and clear→A.
 for gate in ("font","source"):
  for kind in ("B-A","clear-A"):
   c=ctx(browser,stored=fixtures["A-departs"]["raw"],font=gate=="font",source_hold=gate=="source");p=page_new(c,"early-"+gate+"-"+kind,False);other=peer(c);early(p,other,kind,gate);close_page(other);close_page(p);c.close()
 # Native captured sessionStorage event and synthetic local event inert despite
 # denied later accessor; subsequent native captured-local C withdraws authority.
 c=ctx(browser,stored=fixtures["A-departs"]["raw"],font=True);p=page_new(c,"area-identities",False);p.wait_for_function("qaFontWait");p.evaluate("""()=>{qaDenyAccessor=true;const f=document.createElement('iframe');f.src='/qa-peer.html';f.id='native-peer-frame';document.body.append(f)}""");p.locator("#native-peer-frame").wait_for()
 p.wait_for_function("document.querySelector('#native-peer-frame').contentDocument?.readyState==='complete'");p.evaluate("k=>document.querySelector('#native-peer-frame').contentWindow.sessionStorage.setItem(k,'foreign session test')",key);p.wait_for_function("qaStoreEvents.some(e=>e.trusted&&e.area==='session'&&e.key==='"+key+"')")
 p.evaluate("""k=>{window.dispatchEvent(new StorageEvent('storage',{key:k,storageArea:qaNativeLocal,newValue:'synthetic'}));document.querySelector('main').dispatchEvent(new Event('pagehide',{bubbles:true}));qaFontRelease()}""",key)
 wait(p);assert p.evaluate("viosInspection.writable()") and raw(p)==fixtures["A-departs"]["raw"] and writes(p)==0 and p.evaluate("qaDenialReads")==0
 other=peer(c);settle(p);p.evaluate("qaInstallBoundary()");p.evaluate("qaResetTheme()");before=neutral_passive(p);external=fixtures["B-enters"]["raw"];raw_set(other,external);p.wait_for_function("qaStoreEvents.some(e=>e.trusted&&e.relevant&&!e.suppressed)")
 e=neutral_explicit(p,"captured-area-denied-accessor",before,None,external);assert raw(other)==external and p.evaluate("qaDenialReads")==0
 peers.append(dict(name="captured-area-denied-accessor",unknown=e["firstPublicGetter"],events=p.evaluate("qaStoreEvents"),neutralReceipt="captured-area-denied-accessor-neutral-receipt.json",peerExactRaw=raw(other)));save("peers.json",peers);close_page(other);close_page(p);c.close()
 # Actual genuine native page departure during controlled original source/font,
 # real pending native Web Lock callback, and native file reader promise.
 for gate in ("source","font","lock","file"):
  c=ctx(browser,stored=fixtures["A-departs"]["raw"],source_hold=gate=="source",font=gate=="font",lock_hold=gate=="lock",file_hold=gate=="file");p=page_new(c,"pagehide-"+gate,ready=gate=="file")
  if gate=="file":upload(p,"fixture-temperature-only.json");p.wait_for_function("qaFileWaiting===1&&typeof qaFileResume==='function'")
  else:p.wait_for_function({"source":"qaSourceWait","font":"qaFontWait","lock":"qaLockEntered===1&&typeof qaLockResume==='function'"}[gate])
  depart(p,gate);close_page(p);c.close()
 # Exact observed original 200 HTTP source, same-length controlled byte poison.
 c=ctx(browser,poison=True);p=page_new(c,"returned-source-poison",False);p.wait_for_function("document.querySelector('#authority').textContent.includes('Source digest mismatch')");x=p.evaluate("qaSourceReceipts")
 assert len(x)==1 and x[0]["poisoned"] and x[0]["originalLength"]==x[0]["returnedLength"]==10576 and x[0]["originalSHA"]=="9873bffd05cf66f05e9edcabe97532ad042b465d97f5f7583fbc4e5c81070c85" and x[0]["originalSHA"]!=x[0]["returnedSHA"] and p.evaluate("typeof viosInspection==='undefined'&&qaSourceFetches===1&&qaBlobs.length===0&&qaWrites===0") and raw(p) is None;shot(p,"returned-source-poison");step("actual same-length source poison denied before execution");close_page(p);c.close()
 c=ctx(browser,stored=fixtures["original"]["raw"],poison_second=True);p=page_new(c,"verified-first-no-second");cursor(p,317);record(p,"verified-single-fetch");x=p.evaluate("qaSourceReceipts");assert len(x)==1 and x[0]["ordinal"]==1 and not x[0]["poisoned"] and p.evaluate("qaBlobs.length===1&&qaSourceFetches===1");close_page(p);c.close()

passed=False;material_complete=False;browser_version=None
pageerror_paths={"app":"equipment-prototypes/07-02/current/app.mjs","rig":"equipment-prototypes/07-02/current/rig.mjs","sharedViewer":"scripts/viewer-theme.js"}
source_receipt={k:dict(path=v,bytes=len((dist/v).read_bytes()),sha256=sha((dist/v).read_bytes())) for k,v in pageerror_paths.items()}
save("pageerror-source.json",dict(entry=url,source=source_receipt,clock="Host receipt Unix/monotonic nanoseconds; not native exception time.",stack="Actual Playwright exception stack if available; no causal attribution."));save("errors.json",errors)
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=args.chrome,headless=False,args=FLAGS);browser_version=browser.version;run(browser);browser.close()
 assert not errors and not dialogs,(errors,dialogs)
 assert all(x["url"].startswith((base+"/","blob:"+base+"/","data:")) for x in requests),requests
 assert len(metrics_rows)==34 and len({(x["name"],x["theme"],x["tag"]) for x in metrics_rows})==34 and len(pointers)==5 and len(motions)==8 and sum(x["controlledLowFps"] for x in motions)==1
 assert len(layouts)==8 and len(charts)==8 and len(theme_proofs)==3 and len(contexts)==2 and len(peers)==11
 assert {x["name"] for x in peers}=={"stale-consent","getter-before-notification","captured-area-denied-accessor",*["early-"+g+"-"+k for g in ("source","font") for k in ("B-A","clear-A")],*["genuine-native-pagehide-"+g for g in ("source","font","lock","file")]}
 assert len(raw_rows)==22 and len({x["name"] for x in raw_rows})==22 and len(replacements)==3 and len(files)==10 and len(authority_cases)==4
 assert [x["gate"] for x in departures]==["source","font","lock","file"] and all(x["complete"] for x in departures)
 # Material-completion gate includes all observed ordinary local network
 # responses and exact executed solver provenance, independent of label failures.
 traffic=[json.loads(x) for x in (out/"responses.jsonl").read_text().splitlines()];resp=[x for x in traffic if x["kind"]=="browser-response"];server=[x for x in traffic if x["kind"]=="http"];assert server and all(x["status"]==200 for x in server) and all(x["status"]==200 for x in resp) and not [x for x in traffic if x["kind"]=="browser-requestfailed"]
 assert all(x["cacheControl"]=="no-store, max-age=0" and not x["fromServiceWorker"] for x in resp if x["url"].startswith(base+"/"))
 # The same exact two local UTF-8 declarations are observed in all named
 # source fetches, not only early departure body cases. No decode exception.
 for path in UTF8_MARKDOWN_ROUTES:
  q=[x for x in resp if x["url"]==base+path];expected=(dist/path.lstrip("/")).read_bytes();assert len(q)==25 and expected.decode("utf-8").encode("utf-8")==expected and all(x["resourceType"]=="fetch" and x["contentType"]=="text/markdown; charset=utf-8" and x["contentEncoding"] is None and x["contentLength"]==str(len(expected)) for x in q),(path,q)
 assert [x["requestId"] for x in requests]==list(range(1,len(requests)+1)) and len(network_events)==3*len(requests) and all(exact_lifecycle(x["requestId"]) for x in requests)
 solver_sha=sha((dist/"equipment/07-02/solver.mjs").read_bytes());assert solver_sha=="9873bffd05cf66f05e9edcabe97532ad042b465d97f5f7583fbc4e5c81070c85" and len(blob_pages)==25
 module_urls=[]
 for page in blob_pages:
  assert page["fetches"]==len(page["source"])==1 and page["source"][0]["status"]==200 and page["source"][0]["cache"]=="no-store, max-age=0"
  for blob in page["module"]:
   module_urls.append(blob["url"]);assert blob["bytes"]==10576 and blob["sha256"]==solver_sha and blob["url"] in page["revokes"]
   rr=[x for x in requests if x["url"]==blob["url"]];rs=[x for x in resp if x["url"]==blob["url"]];assert len(rr)==len(rs)==1 and rr[0]["resourceType"]==rs[0]["resourceType"]=="script" and rs[0]["status"]==200 and rr[0]["page"]==rs[0]["page"]==page["page"]
 assert len(module_urls)==len(set(module_urls))==21 and len([x for x in requests if x["url"].endswith("/equipment/07-02/solver.mjs")])==len([x for x in resp if x["url"].endswith("/equipment/07-02/solver.mjs")])==25
 material_complete=True;save("visual-failures.json",visual_failures);assert not visual_failures,("Strict final visual-only gate",visual_failures);passed=True
finally:
 for n,v in (("events",events),("screens",screens),("errors",errors),("requests",requests),("console",console),("dialogs",dialogs),("metrics",metrics_rows),("pointers",pointers),("motions",motions),("browser-raw-rows",raw_rows),("native-files",files),("replacements",replacements),("contexts",contexts),("startup",startup),("peers",peers),("layouts",layouts),("charts",charts),("theme-proof",theme_proofs),("blob-pages",blob_pages),("unknown-cases",authority_cases),("visual-failures",visual_failures),("request-lifecycle",network_events),("departures",departures)):save(n+".json",v)
 save("summary.json",dict(passQA=passed,materialComplete=material_complete,visualFailures=len(visual_failures),departureCases=sum(x["complete"] for x in departures),requestLifecycleEvents=len(network_events),pendingRequestIds=[r["requestId"] for r in requests if not any(x["kind"] in ("browser-requestfinished","browser-requestfailed") for x in request_group(r["requestId"]))],scope="Actual standard dist documentary VIOS original dry source and independent archived chamber graph analysis only; no actual equipment operation, biological process, gas/control/calibration, specimen temperature, physical/XR or production release.",events=len(events),screens=len(screens),metrics=len(metrics_rows),pointers=len(pointers),motions=len(motions),nativeFiles=len(files),replacements=len(replacements),contexts=len(contexts),peers=len(peers),layouts=len(layouts),charts=len(charts),rawRows=len(raw_rows),themeProofs=len(theme_proofs),blobPages=len(blob_pages),unknownCases=len(authority_cases),errors=errors,dialogs=dialogs,consoleTypes=sorted({x["type"] for x in console}),consoleCount=len(console),browser=browser_version,flags=FLAGS));srv.shutdown()
