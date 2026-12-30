"""One real headful Chromium run of standard-built dist; P-1000 documentary source and fictional solid-rod interval arithmetic only."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread,Lock
from urllib.parse import urlsplit
from urllib.request import Request,build_opener,ProxyHandler,HTTPRedirectHandler
import argparse,json,math,hashlib,traceback,struct,time,base64,gzip
from PIL import Image,ImageStat,ImageDraw
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser();P.add_argument("--chrome",required=True);P.add_argument("--public",required=True);P.add_argument("--out",required=True);args=P.parse_args()
out=Path(args.out);out.mkdir(parents=True,exist_ok=True);dist=Path(args.public).resolve();key="bts.instrument.10-06.current.v1";entry="/equipment-prototypes/10-06/current/index.html";lock=Lock()
FLAGS=["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--force-device-scale-factor=1"]
def sha(b):return hashlib.sha256(b).hexdigest()
def hs(s):return sha(s.encode()) if s is not None else None
def save(n,o):(out/n).write_text(json.dumps(o,indent=2,ensure_ascii=True,allow_nan=False)+"\n")
http_rows=[];http_starts=[]
def _log_locked(o):
 with (out/"responses.jsonl").open("a") as f:f.write(json.dumps(o,ensure_ascii=True,allow_nan=False)+"\n")
def prov(o):
 with lock:_log_locked(o)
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
 "/equipment-prototypes/10-06/current/index.html":"text/html; charset=utf-8",
 "/qa-peer.html":"text/html; charset=utf-8",
 "/scripts/theme.js?v=3":"text/javascript; charset=utf-8",
 "/styles/viewer-theme.css":"text/css; charset=utf-8",
 "/scripts/viewer-theme.js":"text/javascript; charset=utf-8",
 "/equipment-prototypes/10-06/current/station.css":"text/css; charset=utf-8",
 "/equipment-prototypes/10-06/current/app.mjs?viewer-theme=1":"text/javascript; charset=utf-8",
 **{"/equipment-prototypes/10-06/current/"+n:"text/javascript; charset=utf-8" for n in ("state.mjs","session.mjs","rig.mjs","consent.mjs","diagram.mjs")},
 **{"/vendor/three/"+n:"text/javascript; charset=utf-8" for n in ("three.module.js","OrbitControls.js","three.core.js")},
 "/equipment/10-06/dry-gauges.mjs":"text/javascript; charset=utf-8",
 "/equipment/10-06/example-fit.json":"application/json; charset=utf-8",
 "/equipment/10-06/vr.json":"application/json; charset=utf-8",
}
BINARY_MIMES={
 "/equipment/10-06/p1000.glb":"model/gltf-binary",
 "/simulations/crystal-palace/working-models/10-06.glb.gz":"application/gzip",
 **{"/equipment/10-06/"+n:"image/webp" for n in ("station.webp","gauge.webp")},
 "/fonts/bodoni/BodoniMT-Compressed.ttf":"font/ttf",
 "/fonts/tex-gyre-schola/texgyreschola-regular.otf":"font/otf","/fonts/urw-base35/URWGothic-Demi.otf":"font/otf"
}
MIMES={**UTF8_TEXT_ROUTES,**BINARY_MIMES}
fixture_arm=None;fixture_receipts=[];fixture_epochs=[]
def arm_fixture(label,ordinal):
 global fixture_arm
 with lock:
  assert fixture_arm is None and (label,ordinal) in (("poison-first",1),("poison-second",2)) and len(fixture_epochs)==ordinal-1
  fixture_arm=dict(epoch=len(fixture_epochs)+1,label=label,ordinal=ordinal,armedMonotonicNs=time.monotonic_ns(),observed=0,issued=0,reserved=[],completed=[])
  fixture_epochs.append(dict(epoch=fixture_arm["epoch"],label=label,ordinal=ordinal,armedMonotonicNs=fixture_arm["armedMonotonicNs"]))
  _log_locked(dict(kind="fixture-arm",**fixture_epochs[-1]))
def disarm_fixture():
 global fixture_arm
 with lock:
  q=fixture_arm;assert q and q["observed"]==1 and q["issued"]==int(q["ordinal"]==1) and q["reserved"]==q["completed"] and len(q["completed"])==1
  completed=next(v for v in http_rows if v["httpOrdinal"]==q["completed"][0]);assert completed["streamComplete"] is True and completed["fixtureEpoch"]==q["epoch"]
  q["disarmedMonotonicNs"]=time.monotonic_ns();assert q["armedMonotonicNs"]<=completed["receivedMonotonicNs"]<=completed["completedMonotonicNs"]<=q["disarmedMonotonicNs"]
  fixture_receipts.append({**q,"reserved":list(q["reserved"]),"completed":list(q["completed"])});_log_locked(dict(kind="fixture-disarm",**fixture_receipts[-1]));save("server-fixtures.json",fixture_receipts);fixture_arm=None
def reserve_http(meta):
 # This ordinal belongs only to our server journal, not a PW or CDP ID.
 # Start, fixture epoch/reservation/variant and counters are atomic under lock.
 with lock:
  row={**meta,"httpOrdinal":len(http_starts)+1,"receivedUnixNs":time.time_ns(),"receivedMonotonicNs":time.monotonic_ns(),"fixtureEpoch":None,"fixtureOrdinal":None,"fixture":None,"fixtureScopeAccepted":None}
  if row["path"]=="/equipment/10-06/dry-gauges.mjs" and fixture_arm is not None:
   f=fixture_arm;row["fixtureScopeAccepted"]=row["method"]=="GET" and row["referer"]=="http://"+row["host"]+entry and row["qaCounterpart"] is None and row["conditional"]==dict.fromkeys(CONDITIONAL)
   f["observed"]+=1;f["reserved"].append(row["httpOrdinal"]);row["fixtureEpoch"]=f["epoch"];row["fixtureOrdinal"]=f["observed"]
   if row["fixtureScopeAccepted"] and f["observed"]==f["ordinal"]:f["issued"]+=1;row["fixture"]=f["label"]
  http_starts.append(dict(row));_log_locked(dict(kind="http-start",**row));return row
def finish_http(row,status,original,body,mime,headers_ended,written,flushed,error=None):
 # Completion receipt denotes successful write/flush of the exact server
 # response stream only. Independent native PW/CDP body+finish remain required.
 with lock:
  assert not any(v["httpOrdinal"]==row["httpOrdinal"] for v in http_rows) and row==http_starts[row["httpOrdinal"]-1]
  complete=status==200 and error is None and headers_ended is True and written==len(body) and flushed is True
  q=dict(kind="http",**row,status=status,contentType=mime,contentLength=len(body),bodySHA=sha(body),originalSHA=sha(original),responseHeaders={"content-type":mime,"content-length":str(len(body)),"cache-control":"no-store, max-age=0"} if status==200 else {},headersEnded=headers_ended,writtenBytes=written,flushed=flushed,streamComplete=complete,streamError=error,completedMonotonicNs=time.monotonic_ns(),completedUnixNs=time.time_ns())
  assert row["receivedMonotonicNs"]<=q["completedMonotonicNs"];http_rows.append(q);_log_locked(q)
  if row["fixtureEpoch"] is not None:
   assert fixture_arm is not None and fixture_arm["epoch"]==row["fixtureEpoch"] and row["httpOrdinal"] in fixture_arm["reserved"] and row["httpOrdinal"] not in fixture_arm["completed"]
   fixture_arm["completed"].append(row["httpOrdinal"])
def completed_server(row):
 return row.get("status")==200 and row.get("headersEnded") is True and type(row.get("writtenBytes")) is int and row["writtenBytes"]==row["contentLength"] and row.get("flushed") is True and row.get("streamComplete") is True and row.get("streamError") is None and row.get("responseHeaders")=={"content-type":row["contentType"],"content-length":str(row["contentLength"]),"cache-control":"no-store, max-age=0"} and row["receivedMonotonicNs"]<=row["completedMonotonicNs"] and row["receivedUnixNs"]<=row["completedUnixNs"]
class Quiet(SimpleHTTPRequestHandler):
 def guess_type(self,path):
  if self.path==FAVICON:return FAVICON_MIME
  if self.path in MIMES:return MIMES[self.path]
  return super().guess_type(path)
 def log_message(self,*a):pass
 def log_request(self,*args):pass
 def do_GET(self):
  p=self.path;host=str(self.headers.get("Host"));row=reserve_http(dict(url="http://"+host+p,host=host,path=p,method=self.command,qaCounterpart=self.headers.get("X-BTS-QA-Counterpart"),referer=self.headers.get("Referer"),fetchDest=self.headers.get("Sec-Fetch-Dest"),fetchMode=self.headers.get("Sec-Fetch-Mode"),fetchSite=self.headers.get("Sec-Fetch-Site"),conditional={k:self.headers.get(k) for k in CONDITIONAL}))
  b=original=b"";mime=None;ended=flushed=False;written=0;status=404
  try:
   assert row["fixtureScopeAccepted"] in (None,True),"Unexpected source request outside exact armed fixture scope"
   if p=="/qa-peer.html":b=b"<!doctype html><title>QA independent origin peer</title>"
   elif p in MIMES or p==FAVICON:b=(dist/urlsplit(p).path.lstrip("/")).read_bytes()
   else:
    self.send_error(404);finish_http(row,404,original,b,None,False,0,False,"Unregistered exact route");return
   original=b
   if row["fixture"] is not None:
    assert p=="/equipment/10-06/dry-gauges.mjs" and (row["fixture"],row["fixtureOrdinal"]) in (("poison-first",1),("poison-second",2))
    b=bytes([b[0]^1])+b[1:]
   mime=self.guess_type(p);status=200;self.send_response(200);self.send_header("Content-Type",mime);self.send_header("Content-Length",str(len(b)));self.send_header("Cache-Control","no-store, max-age=0");self.end_headers();ended=True
   written=self.wfile.write(b);self.wfile.flush();flushed=True
   assert written==len(b)
  except BaseException as err:
   finish_http(row,status,original,b,mime,ended,written,flushed,dict(type=type(err).__name__,message=str(err)));raise
  finish_http(row,status,original,b,mime,ended,written,flushed)
srv=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(dist)));Thread(target=srv.serve_forever,daemon=True).start();base=f"http://127.0.0.1:{srv.server_port}";url=base+entry
blob_pages=[];page_labels={};events=[];screens=[];crops=[];errors=[];requests=[];console=[];dialogs=[];metrics_rows=[];pointers=[];motions=[];raw_rows=[];files=[];replacements=[];contexts=[];startup=[];peers=[];layouts=[];charts=[];exports=[];science=[];theme_proofs=[];screen_headings=[];authority_cases=[];visual_failures=[];network_events=[];request_ids={};network_responses={};departures=[]
def step(title,**v):
 events.append(dict(step=title,**v));save("events.json",events);print(title,flush=True)
def snapshot(p):return p.evaluate("p1000Inspection.snapshot()")
def state(p):return snapshot(p)["state"]
def raw(p):return p.evaluate("k=>qaPeek(k)",key)
def codes(p):return p.evaluate("k=>{const s=qaPeek(k);return s===null?null:Array.from({length:s.length},(_,i)=>s.charCodeAt(i))}",key)
def counts(p):return p.evaluate("()=>({reads:qaReads,writes:qaWrites,attempts:qaAttempts})")
def writes(p):return counts(p)["writes"]
def metric_data(p):return p.evaluate("p1000Inspection.metrics()")
def wait(p):p.wait_for_function("window.p1000Inspection!==undefined&&!p1000Inspection.busy()",timeout=30000)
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
const K='bts.instrument.10-06.current.v1',area=localStorage,sessionArea=sessionStorage,get=Storage.prototype.getItem,set=Storage.prototype.setItem,clear=Storage.prototype.clear,remove=Storage.prototype.removeItem;
window.qaNativeLocal=area;window.qaNativeSession=sessionArea;window.qaDenyAccessor=DENY_ACCESSOR;window.qaDenialReads=0;window.qaDeniedAccessorStacks=[];
const ld=Object.getOwnPropertyDescriptor(window,'localStorage');Object.defineProperty(window,'localStorage',{configurable:true,get(){if(qaDenyAccessor){qaDenialReads++;const e=Error('test-only accessor denial');qaDeniedAccessorStacks.push(e.stack);throw e}return area}});
window.qaReads=0;window.qaWrites=0;window.qaAttempts=0;window.qaDeny=DENY;window.qaQuota=false;window.qaSuppress=false;window.qaStoreEvents=[];window.qaGL=[];window.qaBlobs=[];
window.qaPeek=k=>get.call(area,k);window.qaExternalSet=(k,v)=>set.call(area,k,v);window.qaExternalClear=()=>clear.call(area);window.qaExternalRemove=k=>remove.call(area,k);
Storage.prototype.getItem=function(k){if(this===area&&k===K){qaReads++;if(qaDeny)throw Error('test-only read denial')}return get.call(this,k)};
Storage.prototype.setItem=function(k,v){if(this===area&&k===K){qaAttempts++;if(qaQuota)throw new DOMException('test-only quota','QuotaExceededError');const q=set.call(this,k,v);qaWrites++;return q}return set.call(this,k,v)};
window.addEventListener('storage',e=>{const relevant=e.isTrusted&&e.storageArea===area&&(e.key===K||e.key===null);qaStoreEvents.push({nativeTime:e.timeStamp,observedTime:performance.now(),key:e.key,trusted:e.isTrusted,relevant,targetWindow:e.target===window,currentWindow:e.currentTarget===window,area:e.storageArea===area?"local":e.storageArea===sessionArea?"session":"other",clear:e.newValue===null,suppressed:relevant&&qaSuppress,oldValue:e.oldValue===null?null:Array.from({length:e.oldValue.length},(_,i)=>e.oldValue.charCodeAt(i)),newValue:e.newValue===null?null:Array.from({length:e.newValue.length},(_,i)=>e.newValue.charCodeAt(i))});if(relevant&&qaSuppress)e.stopImmediatePropagation()},true);
for(const type of ['webglcontextlost','webglcontextrestored'])document.addEventListener(type,e=>{if(e.target.id==='instrument')qaGL.push({type,trusted:e.isTrusted,lost:e.target.getContext('webgl2').isContextLost()})},true);
const nativeCreate=URL.createObjectURL.bind(URL),nativeRevoke=URL.revokeObjectURL.bind(URL);window.qaRevokes=[];window.qaAllBlobs=[];URL.createObjectURL=blob=>{const u=nativeCreate(blob);qaAllBlobs.push({url:u,type:blob.type,bytes:blob.size});if(blob.type==='text/javascript'){const row={url:u,bytes:blob.size,type:blob.type,sha256:null};qaBlobs.push(row);blob.arrayBuffer().then(b=>crypto.subtle.digest('SHA-256',b)).then(v=>row.sha256=[...new Uint8Array(v)].map(n=>n.toString(16).padStart(2,'0')).join(''))}return u};URL.revokeObjectURL=u=>{qaRevokes.push(u);return nativeRevoke(u)};
let viewer;const observed=new WeakSet(),SOURCE='Original_P1000_metric_source';
window.qaMotionTrack=false;window.qaMotionFrames=[];window.qaLowFps=false;window.qaFrame=null;window.qaRenderSeq=0;window.qaTrack=false;window.qaUnderlying=[];window.qaBoundary=[];window.qaCallback=[];window.qaCBID=0;window.qaActiveCB=null;window.qaOrderedCallbacks=0;window.qaRenderer=null;window.qaHoldShared=false;window.qaSharedResume=null;
const visible=o=>{if(!o)return false;for(;o;o=o.parent)if(!o.visible)return false;return true};
const coverParts=['Cover_front_glazing','Cover_front_rail','Cover_handle','Cover_rear_rail','Cover_side_-253','Cover_side_253','Cover_smoked_main'],passiveNames=['Dry_band_left','Dry_band_right','Cabinet_floor','Inactive_touch_screen','Static_dial'];
const poseModel=o=>o?{uuid:o.uuid,world:o.matrixWorld.toArray(),quaternion:o.quaternion.toArray(),position:o.position.toArray(),scale:o.scale.toArray(),angle:o.rotation.x,visible:visible(o)}:null;
function passive(scene,camera){const root=scene.getObjectByName(SOURCE),cover=root?.getObjectByName('Visual_cover_hinge'),rod=scene.getObjectByName('Authored_inert_solid_rod_P1000_INERT_GAUGE_01'),c=document.querySelector('#instrument'),id=x=>document.querySelector(x),history=scene.getObjectByName('Original_P1000_Palace_dormant_closed_comparator');
 return {sceneUUID:scene.uuid,cameraUUID:camera.uuid,sourceUUID:root?.uuid??null,sourceRest:poseModel(root),cabinet:poseModel(root?.getObjectByName('Cabinet_floor')),cover:poseModel(cover),rod:poseModel(rod),coverParts:Object.fromEntries(coverParts.map(n=>[n,poseModel(root?.getObjectByName(n))])),passiveParts:Object.fromEntries(passiveNames.map(n=>[n,poseModel(root?.getObjectByName(n))])),sourceVisible:visible(root),rodVisible:visible(rod),historyVisible:visible(history),referenceLabelVisible:visible(scene.getObjectByName('Authored_unknown_title')),canvasVisible:getComputedStyle(c).visibility==='visible'&&c.dataset.unrecoveredGraphics!=='held',canvasHeld:c.dataset.unrecoveredGraphics==='held',identity:id('#fixture').textContent,custody:id('#position').textContent,mark:id('#mark').textContent,chart:id('#capture-status').textContent,chartHidden:id('#interval-diagram').hasAttribute('hidden'),chartChildren:id('#interval-diagram').childElementCount,chartDisplay:getComputedStyle(id('#interval-diagram')).display,chartBox:(()=>{const b=id('#interval-diagram').getBoundingClientRect();return[b.width,b.height]})(),chartText:[...id('#interval-diagram').querySelectorAll('text')].map(x=>x.textContent),reportRows:id('#capture-report').children.length,rawExportDisabled:id('#export').disabled,resultExportDisabled:id('#export-diagnostic').disabled,journalRows:id('#journal').children.length}
}
window.qaPassive=()=>qaFrame?passive(qaFrame.scene,qaFrame.camera):null;
Object.defineProperty(window,'BTSViewer',{configurable:true,get:()=>viewer,set(value){if(!value?.attach){viewer=value;return}viewer=Object.freeze({...value,attach(renderer){const r=value.attach(renderer);if(r.domElement?.id==='instrument'&&!observed.has(r)){observed.add(r);qaRenderer=r;const attached=r.render.bind(r);r.render=(scene,camera)=>{const pre=qaTrack?{callbackId:qaActiveCB,raw:get.call(area,K),...passive(scene,camera)}:null;const result=attached(scene,camera);qaFrame={scene,camera,sequence:++qaRenderSeq};if(qaMotionTrack){qaMotionFrames.push({seq:qaRenderSeq,time:performance.now(),...passive(scene,camera)})}if(pre)qaUnderlying.push({...pre,sequence:qaRenderSeq});return result}}return r}})}});
window.qaInstallBoundary=()=>{const r=qaRenderer,f=qaFrame,station=r?.render;if(!r||!f||r.domElement!==document.querySelector('#instrument')||typeof station!=='function')throw Error('Actual attached renderer absent');const guard=Function.prototype.toString.call(station);if(!guard.includes('if(active)return false')||!guard.includes('permit()!==true')||!guard.includes('attached(...args)'))throw Error('Actual final station guard missing');
 const capture=(scene,camera)=>({sequence:qaRenderSeq,raw:get.call(area,K),reads:qaReads,writes:qaWrites,sameScene:scene===qaFrame?.scene,sameCamera:camera===qaFrame?.camera,...passive(scene,camera)});
 r.render=function(scene,camera){if(!qaTrack)return station.call(this,scene,camera);const w={callbackId:qaActiveCB,receiver:this===r,before:capture(scene,camera),returned:null,thrown:null};try{const x=station.call(this,scene,camera);w.returned=x??null;return x}catch(e){w.thrown=String(e);throw e}finally{w.after=capture(scene,camera);qaBoundary.push(w)}};
 return {guard,attached:r.domElement.hasAttribute('data-bts-3d'),sequence:f.sequence,...passive(f.scene,f.camera)}
};
const nativeFetch=fetch.bind(window),nativeResponseBody=Response.prototype.arrayBuffer,nativeDigest=crypto.subtle.digest;window.qaSourceAttempts=[];window.qaSourceWait=false;window.qaSourceResume=null;window.qaSourceFetches=0;window.qaSourceReceipts=[];window.qaSourceBody=null;
let heldResponse=null,heldBuffer=null,poisonBuffer=null,poisonRecord=null;
if(HOLD_SOURCE||POISON_FIRST||POISON_SECOND)Object.defineProperty(crypto.subtle,'digest',{configurable:true,writable:true,value:function(...a){if(heldBuffer!==null&&a[1]===heldBuffer){const q=qaSourceBody;q.appDigestCalls++;q.appDigestAlgorithm=a[0];q.appDigestSameBuffer=true;q.appDigestAfterRelease=q.releaseRequested&&q.returnedSameBuffer&&q.returned}
 const result=Reflect.apply(nativeDigest,this,a);
 if(poisonBuffer!==null&&a[1]===poisonBuffer){const q=poisonRecord;q.appDigestCalls++;q.appDigestSameBuffer=true;q.appDigestAlgorithm=a[0];result.then(v=>q.appDigestResult=[...new Uint8Array(v)].map(n=>n.toString(16).padStart(2,'0')).join(''),err=>{q.appDigestError=String(err)})}return result}});
const bytes64=b=>btoa(String.fromCharCode(...b)),hexDigest=async b=>[...new Uint8Array(await Reflect.apply(nativeDigest,crypto.subtle,['SHA-256',b]))].map(x=>x.toString(16).padStart(2,'0')).join('');
window.fetch=async(...a)=>{qaSourceAttempts.push({url:String(a[0]),reads:qaReads,writes:qaWrites});const r=await nativeFetch(...a);if(String(a[0]).endsWith('/equipment/10-06/dry-gauges.mjs')){qaSourceFetches++;const responseMeta=()=>({url:r.url,status:r.status,ok:r.ok,type:r.type,redirected:r.redirected,headers:[...r.headers.entries()],cache:r.headers.get("cache-control"),contentType:r.headers.get("content-type"),contentEncoding:r.headers.get("content-encoding"),contentLength:r.headers.get("content-length"),location:r.headers.get("location")});const q={...responseMeta(),ordinal:qaSourceFetches,poisoned:false};qaSourceReceipts.push(q);if(POISON_FIRST||POISON_SECOND){
 if(poisonRecord!==null||r.arrayBuffer!==nativeResponseBody||r.bodyUsed)throw Error('Source fixture must observe one untouched native Response');
 q.poisoned=(POISON_FIRST&&qaSourceFetches===1)||(POISON_SECOND&&qaSourceFetches===2);poisonRecord=q;q.appDigestCalls=0;q.appDigestSameBuffer=false;q.appDigestAlgorithm=null;q.appDigestResult=null;
 q.native={nativeResponse:r instanceof Response,nativeMethod:r.arrayBuffer===nativeResponseBody,bodyUsedBefore:r.bodyUsed,invocations:0,receiverSame:false,argsLength:null,bodyUsedAfter:null,nativeArrayBuffer:false,returnedSameBuffer:false,bytes:null,base64:null,sha256:null};
 Object.defineProperty(r,'arrayBuffer',{configurable:true,writable:true,value:async function(...args){const v=q.native;v.invocations++;v.receiverSame=this===r;v.argsLength=args.length;if(!v.receiverSame||v.invocations!==1||this.bodyUsed)throw Error('Source fixture native body invocation invalid');const buffer=await Reflect.apply(nativeResponseBody,this,args);poisonBuffer=buffer;v.bodyUsedAfter=this.bodyUsed;v.nativeArrayBuffer=buffer instanceof ArrayBuffer;v.bytes=buffer.byteLength;v.base64=bytes64(new Uint8Array(buffer));v.sha256=await hexDigest(buffer);v.returnedSameBuffer=buffer===poisonBuffer;return buffer}});
 return r;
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
cdp_sessions={};cdp_events=[];cdp_receipts=[];cdp_icons={};cdp_http_bodies={};cdp_module_bodies={}
def observe_cdp(p,label):
 c=p.context.new_cdp_session(p);cdp_sessions[label]=c
 def keep(kind,value):
  if kind=="Debugger.scriptParsed" and not value.get("url","").startswith("blob:"):return
  q=dict(page=label,event=kind,sequence=len(cdp_events)+1,observedNs=time.monotonic_ns(),record=value);cdp_events.append(q)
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
 x=extra[0]["record"]["headers"];y=extra_response[0]["record"];assert sum(k.lower()=="referer" for k in req["headers"])==1 and all(sum(k.lower()==v for k in x)==1 for v in ("referer","sec-fetch-dest","sec-fetch-mode","sec-fetch-site"))
 if a.get("type")!="Other" or a.get("initiator",{}).get("type")!="other" or a.get("documentURL")!=document or type(a.get("hasUserGesture")) is not bool or a.get("redirectResponse") is not None or req["method"]!="GET" or cdp_header(req.get("headers",{}),"referer")!=document or cdp_header(x,"referer")!=document or [cdp_header(x,k) for k in ("sec-fetch-dest","sec-fetch-mode","sec-fetch-site")]!=["image","no-cors","same-origin"] or any(cdp_header(h,k) is not None for h in (req.get("headers",{}),x) for k in CONDITIONAL):raise AssertionError("Not the exact automatic native favicon request class")
 if b.get("frameId")!=frame or b.get("loaderId")!=loader or b.get("type")!="Other" or r["status"]!=200 or r["url"]!=url or r.get("fromDiskCache",False) or r.get("fromServiceWorker",False) or r.get("fromPrefetchCache",False) or f.get("encodedBodyLength") not in (None,FAVICON_BYTES):raise AssertionError("Wrong native favicon response frame/type/status/body length")
 expected=[FAVICON_MIME,str(FAVICON_BYTES),None,"no-store, max-age=0",None]
 if [cdp_header(r["headers"],k) for k in CDP_HEADERS]!=expected or [cdp_header(y["headers"],k) for k in CDP_HEADERS]!=expected or y["statusCode"]!=200:raise AssertionError("Wrong native favicon response type/length/cache")
 return dict(extras=native_extras(rows,rid,ev),timing=native_transport_timing(ev,origin),url=url,cdpRequestId=rid,frameId=frame,loaderId=loader,documentURL=document,events=[x["sequence"] for x in ev],requestExtraEvent=extra[0]["sequence"],responseExtraEvent=extra_response[0]["sequence"],requestWallTime=a["wallTime"],responseWallTimeMs=r["responseTime"],type="Other",initiator="other",hasUserGesture=a["hasUserGesture"],responseHeaders=r["headers"],scope="actual browser automatic CDP-only favicon; no Playwright request attributed")
def icon_server_candidates(icon,server,used):
 low=icon["requestWallTime"]*1e9-1e6;high=icon["responseWallTimeMs"]*1e6+1e6
 # Two actual wall clocks from the same runner; 1ms accounts only for
 # recorded epoch float/millisecond precision. Exact referer and typed
 # browser request must match one unique actual server receipt.
 matches=[x for x in server if completed_server(x) and x["httpOrdinal"] not in used and x["url"]==icon["url"] and x["path"]==FAVICON and x["host"]==urlsplit(icon["url"]).netloc and x["method"]=="GET" and x["status"]==200 and x["referer"]==icon["documentURL"] and (x["fetchDest"],x["fetchMode"],x["fetchSite"])==("image","no-cors","same-origin") and x["qaCounterpart"] is None and x["conditional"]==dict.fromkeys(CONDITIONAL) and x["contentLength"]==FAVICON_BYTES and x["contentType"]==FAVICON_MIME and x["bodySHA"]==FAVICON_SHA and low<=x["receivedUnixNs"]<=high]
 return matches
def match_icon_server(icon,server,used):
 matches=icon_server_candidates(icon,server,used)
 if len(matches)!=1:raise AssertionError("Missing/ambiguous same-document native favicon server receipt")
 return matches[0]
def exact_icon_body(body,source):
 return len(body)==len(source)==FAVICON_BYTES and sha(body)==sha(source)==FAVICON_SHA and body==source
def cdp_icon_roster(rows,server,icons,origin):
 starts={(x["page"],x["record"]["requestId"]) for x in rows if x["event"]=="Network.requestWillBeSent" and x["record"]["request"]["url"]==origin+FAVICON}
 responses={(x["page"],x["record"]["requestId"]) for x in rows if x["event"]=="Network.responseReceived" and x["record"]["response"]["url"]==origin+FAVICON}
 return starts==responses==set(icons) and {x["httpOrdinal"] for x in server if x["url"]==origin+FAVICON}=={x["serverReceipt"]["httpOrdinal"] for x in icons.values()} and len({x["serverReceipt"]["httpOrdinal"] for x in icons.values()})==len(icons)
def native_transport_timing(ev,origin,blob=False):
 a,b,f=[x["record"] for x in ev];z=b["response"];ts=[a["timestamp"],b["timestamp"],f["timestamp"]];obs=[x["observedNs"] for x in ev]
 assert len(ev)==3 and a["requestId"]==b["requestId"]==f["requestId"] and all(type(v) in (int,float) and math.isfinite(v) and v>=0 for v in ts) and ts[0]<=ts[1] and ts[0]<=ts[2]
 assert all(type(n) is int and n>=0 for n in obs) and obs[0]<=obs[1]<=obs[2]
 out=dict(nativeStart=ts[0],responseEvent=ts[1],nativeFinish=ts[2],observedNs=obs,responseEventAfterFinish=ts[1]>ts[2])
 if blob:
  assert a["request"]["url"].startswith("blob:"+origin+"/") and a["type"]=="Script" and "timing" not in z
  return dict(out,kind="native-Script-Blob-timing-absent",nativeResourceTimingAbsent=True)
 assert a["request"]["url"].startswith(origin+"/") and all(type(v) in (int,float) and math.isfinite(v) and v>=0 for v in (a["wallTime"],z["responseTime"]))
 tm=z["timing"];t0,h0,h1=tm["requestTime"],tm["receiveHeadersStart"],tm["receiveHeadersEnd"]
 assert all(type(v) in (int,float) and math.isfinite(v) and v>=0 for v in (t0,h0,h1))
 hs=t0+h0/1000;he=t0+h1/1000
 assert ts[0]<=t0<=hs<=he<=ts[2] and he<=ts[1],(ts,t0,hs,he)
 return dict(out,kind="actual-native-HTTP-ResourceTiming",requestTime=t0,receiveHeadersStartMs=h0,receiveHeadersEndMs=h1,headerStart=hs,headerEnd=he)
def native_extras(rows,rid,ev,http=True):
 rq=[x for x in rows if x["event"]=="Network.requestWillBeSentExtraInfo" and x["record"].get("requestId")==rid]
 rs=[x for x in rows if x["event"]=="Network.responseReceivedExtraInfo" and x["record"].get("requestId")==rid];flag=ev[1]["record"].get("hasExtraInfo")
 assert type(flag) is bool and len(rq)==len(rs)==int(flag) and (flag or not http),dict(id=rid,flag=flag,requestExtra=len(rq),responseExtra=len(rs))
 if flag:
  for mapping,keys in ((rq[0]["record"]["headers"],CONDITIONAL),(rs[0]["record"]["headers"],(*CDP_HEADERS,"content-range")),(ev[1]["record"]["response"]["headers"],(*CDP_HEADERS,"content-range"))):
   assert all(sum(n.lower()==k for n in mapping)<=1 for k in keys)
  assert cdp_header(rs[0]["record"]["headers"],"content-range") is None and cdp_header(ev[1]["record"]["response"]["headers"],"content-range") is None
  assert rs[0]["record"]["statusCode"]==ev[1]["record"]["response"]["status"]
  assert all(cdp_header(rq[0]["record"]["headers"],k) is None for k in CONDITIONAL)
  assert [cdp_header(rs[0]["record"]["headers"],k) for k in CDP_HEADERS]==[cdp_header(ev[1]["record"]["response"]["headers"],k) for k in CDP_HEADERS]
 return dict(hasExtraInfo=flag,requestExtraEvent=rq[0]["sequence"] if rq else None,responseExtraEvent=rs[0]["sequence"] if rs else None)
def typed_request_fields(headers):
 assert all(sum(n.lower()==k for n in headers)<=1 for k in ("referer","sec-fetch-dest","sec-fetch-mode","sec-fetch-site"))
 return {k:cdp_header(headers,v) for k,v in (("referer","referer"),("fetchDest","sec-fetch-dest"),("fetchMode","sec-fetch-mode"),("fetchSite","sec-fetch-site"))}
def server_body_candidates(pair,body,server,used):
 lo=pair["requestWallTime"]*1e9-1e6;hi=pair["responseWallTimeMs"]*1e6+1e6
 is_solver=body["path"]==SOLVER_PATH;source_sha=SOLVER_SHA if is_solver else body["expectedSHA"];variant="poison-first" if is_solver and body["expectedSHA"]!=SOLVER_SHA else None
 typed=typed_request_fields(body["requestHeaders"]);assert typed==pair["nativeRequestFields"]
 return [x for x in server if completed_server(x) and x["httpOrdinal"] not in used and x["url"]==pair["url"] and x["path"]==body["path"] and x["host"]==urlsplit(pair["url"]).netloc and x["method"]=="GET" and x["qaCounterpart"] is None and x["conditional"]==dict.fromkeys(CONDITIONAL) and all(x[k]==v for k,v in typed.items()) and x["bodySHA"]==body["expectedSHA"] and x["originalSHA"]==source_sha and x["fixture"]==variant and x["contentLength"]==body["expectedBytes"] and x["contentType"]==body["contentType"] and lo<=x["receivedUnixNs"]<=hi]
def server_body_match(pair,body,server,used):
 matches=server_body_candidates(pair,body,server,used);assert len(matches)==1,(pair,matches)
 return matches[0]
def wait_server(p,candidates,description):
 deadline=time.monotonic()+30
 while True:
  with lock:matches=candidates(list(http_rows))
  assert len(matches)<=1,(description,matches)
  if matches:return matches[0]
  assert time.monotonic()<deadline,("Missing completed named actual server stream",description)
  p.wait_for_timeout(20)
def expected_native_bytes(label,path,original):
 if label=="poison-first" and path==SOLVER_PATH:
  assert len(original)==SOLVER_BYTES and sha(original)==SOLVER_SHA
  return bytes([original[0]^1])+original[1:]
 return original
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
  if q.get("documentURL")!=document or q.get("redirectResponse") is not None or req["method"]!="GET" or q["type"].lower()!=v["resourceType"] or rr["type"].lower()!=v["resourceType"] or rr.get("loaderId")!=loader or rr.get("frameId")!=frame or r["url"]!=u or r["status"]!=v["status"] or r.get("fromDiskCache",False) or r.get("fromServiceWorker",False) or r.get("fromPrefetchCache",False):raise AssertionError("CDP current-document native source type/identity/status differs")
  if any(cdp_header(req.get("headers",{}),k) is not None for k in CONDITIONAL):raise AssertionError("CDP conditional native source request")
  actual_headers=[cdp_header(r.get("headers",{}),k) for k in CDP_HEADERS];pw_headers=[v["responseHeaders"].get(k) for k in CDP_HEADERS]
  if actual_headers!=pw_headers:raise AssertionError("CDP selected native response headers differ")
  rqextra=[x for x in rows if x["event"]=="Network.requestWillBeSentExtraInfo" and x["record"].get("requestId")==rid];assert len(rqextra)==1;native_fields=typed_request_fields(rqextra[0]["record"]["headers"]);assert native_fields==typed_request_fields(v["requestHeaders"])
  pairs.append(dict(nativeRequestFields=native_fields,url=u,type=q["type"],method=req["method"],status=r["status"],headers=actual_headers,cdpRequestId=rid,pwRequestId=v["requestId"],frameId=frame,loaderId=loader,documentURL=document,initiator=q.get("initiator"),events=[x["sequence"] for x in ev],timing=native_transport_timing(ev,urlsplit(document).scheme+"://"+urlsplit(document).netloc),extras=native_extras(rows,rid,ev,http=True),requestWallTime=q["wallTime"],responseWallTimeMs=r["responseTime"]))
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
  network=dict(timing=native_transport_timing(events,urlsplit(document).scheme+"://"+urlsplit(document).netloc,blob=True),extras=native_extras(rows,rid,events,http=False),cdpRequestId=rid,events=[q["sequence"] for q in events],requestFrameId=a.get("frameId"),requestLoaderId=a.get("loaderId"),requestDocumentURL=a.get("documentURL"),responseFrameId=b.get("frameId"),responseLoaderId=b.get("loaderId"),status=r["status"],responseHeaders=r["headers"])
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
 expected=origin+"/equipment-prototypes/10-06/current/session.mjs"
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
   server=wait_server(p,lambda rows:icon_server_candidates(icon,rows,{x["serverReceipt"]["httpOrdinal"] for x in cdp_icons.values()}),icon["url"])
   body=c.send("Network.getResponseBody",{"requestId":icon["cdpRequestId"]});b=base64.b64decode(body["body"],validate=True) if body["base64Encoded"] else body["body"].encode("utf-8")
   fp=out/(name.replace(".json","-favicon.bin"));fp.write_bytes(b)
   icon.update(serverReceipt=server,bodyPath=fp.name,base64Encoded=body["base64Encoded"],bytes=len(b),sha256=sha(b));save(name,rec)
   assert exact_icon_body(b,(dist/FAVICON.lstrip("/")).read_bytes());cdp_icons[key]=dict(icon)
  else:
   assert all(prior[k]==v for k,v in icon.items());rec["autoIcon"]=prior;save(name,rec)

 # All ordinary named HTTP native CDP bodies, matched to independently native PW body.
 folder=out/"actual-response-bodies";folder.mkdir(exist_ok=True)
 for pair in pairs:
  v=next(x for x in q["bodies"] if x["requestId"]==pair["pwRequestId"]);k=(q["label"],pair["cdpRequestId"]);prior=cdp_http_bodies.get(k)
  if prior is None:
   server=wait_server(p,lambda rows:server_body_candidates(pair,v,rows,{x["serverReceipt"]["httpOrdinal"] for x in cdp_http_bodies.values()}),pair["url"])
   native=c.send("Network.getResponseBody",{"requestId":pair["cdpRequestId"]});assert type(native["base64Encoded"]) is bool
   b=base64.b64decode(native["body"],validate=True) if native["base64Encoded"] else native["body"].encode("utf-8")
   fp=folder/(sha(b)+".bin")
   if fp.exists():assert fp.read_bytes()==b
   else:fp.write_bytes(b)
   original=PEER_BODY if v["path"]=="/qa-peer.html" else (dist/urlsplit(v["path"]).path.lstrip("/")).read_bytes();expected=expected_native_bytes(q["label"],v["path"],original)
   assert b==expected or (v["path"]==ORBIT and (len(expected),sha(expected))==ORBIT_RAW and expected[:3]==b"\xef\xbb\xbf" and b==expected[3:] and (len(b),sha(b))==ORBIT_STRIPPED)
   counterpart=None
   if b!=expected:
    rb,counterpart=direct_orbit_raw();assert rb==expected;ff=folder/(sha(rb)+".bin")
    if ff.exists():assert ff.read_bytes()==rb
    else:ff.write_bytes(rb)
    counterpart={**counterpart,"bodyPath":str(ff.relative_to(out))}
   representation="exact" if b==expected else "pinned-native-BOM-stripped"
   prior=dict(requestId=pair["cdpRequestId"],pwRequestId=v["requestId"],bodyPath=str(fp.relative_to(out)),base64Encoded=native["base64Encoded"],bytes=len(b),sha256=sha(b),representation=representation,expectedSHA=sha(expected),expectedBytes=len(expected),rawCounterpart=counterpart,serverReceipt=server)
   cdp_http_bodies[k]=prior
  else:assert prior["pwRequestId"]==v["requestId"] and prior["expectedSHA"]==v["expectedSHA"]
  pair["nativeBody"]=prior
  save(name,rec)
 solver=[x for x in pairs if x["url"]==base+SOLVER_PATH];assert len(solver)==int(SOLVER_PATH in q["expected"])
 if solver:
  x=solver[0];frame=verified_initiator_frame(x["initiator"],base);assert frame is not None
  rec["solver"]=dict(requestId=x["cdpRequestId"],pwRequestId=x["pwRequestId"],body=x["nativeBody"],initiator=x["initiator"],verifiedInitiatorFrame=frame)
 if module:
  source=c.send("Debugger.getScriptSource",{"scriptId":module["scriptId"]});b=source["scriptSource"].encode("utf-8");fp=out/(name.replace(".json","-module.bin"));fp.write_bytes(b);module.update(sourcePath=fp.name,sourceBytes=len(b),sourceSHA=sha(b));save(name,rec)
  assert len(b)==SOLVER_BYTES and sha(b)==SOLVER_SHA and b==(dist/SOLVER_PATH.lstrip("/")).read_bytes()
  if module["networkObserved"]:
   native=c.send("Network.getResponseBody",{"requestId":module["network"]["cdpRequestId"]});assert type(native["base64Encoded"]) is bool
   nb=base64.b64decode(native["body"],validate=True) if native["base64Encoded"] else native["body"].encode("utf-8");assert nb==b
   bf=folder/(sha(nb)+".bin")
   if bf.exists():assert bf.read_bytes()==nb
   else:bf.write_bytes(nb)
   module["nativeNetworkBody"]=dict(path=str(bf.relative_to(out)),bytes=len(nb),sha256=sha(nb),base64Encoded=native["base64Encoded"])
  else:module["nativeNetworkBody"]=None
  save(name,rec)
 rec["completedMonotonicNs"]=time.monotonic_ns();assert all(v["nativeBody"]["serverReceipt"]["completedMonotonicNs"]<=rec["completedMonotonicNs"] and max(v["timing"]["observedNs"])<=rec["completedMonotonicNs"] for v in pairs) and (not rec["autoIcon"] or rec["autoIcon"]["serverReceipt"]["completedMonotonicNs"]<=rec["completedMonotonicNs"]);rec["complete"]=True;save(name,rec);cdp_receipts.append(dict(name=name,label=q["label"],pwReceipt=q["receiptName"],complete=True,completedMonotonicNs=rec["completedMonotonicNs"]));save("cdp-receipts.json",cdp_receipts);return name

native_documents=[];native_navigations=[];native_ownership={};native_requests={};native_current_documents={};action_receipts=[]
def observe_network(p,label):
 observe_cdp(p,label)
 frames={};documents={};committed={};identity={};native_refs={};native_parents={}
 def frame_id(f):
  if f is None:return None
  if f not in frames:frames[f]=len(frames)+1
  return frames[f]
 def phase(r,rid,resp=None):
  f=r.frame;d=documents.get(f);c=committed.get(f)
  return dict(documentOrdinal=d[0] if d else None,documentURL=d[1] if d else None,committedOrdinal=c[0] if c else None,committedURL=c[1] if c else None,frameURL=f.url,frameName=f.name,mainFrame=f is p.main_frame,frameId=frame_id(f),parentFrameId=frame_id(f.parent_frame),sameActualPage=f.page is p,sameActualRequest=native_requests.get(rid) is r,sameActualFrame=native_refs.get(r) is f,sameActualParent=r in native_parents and native_parents[r] is f.parent_frame,sameActualResponse=None if resp is None else network_responses.get(rid) is resp and resp.request is r and resp.url==r.url,attached=not f.is_detached(),observedNs=time.monotonic_ns())
 def received(kind,r,resp=None,**extra):
  d=identity[r];rid=request_ids.get(r);proof=phase(r,rid,resp);q=dict(kind=kind,requestId=rid,page=label,url=r.url,resourceType=r.resource_type,sequence=len(network_events)+1,monotonicNs=proof["observedNs"],ownership=proof,**d,**extra);network_events.append(q);prov(q)
 def on_request(r):
  assert r not in request_ids
  frame=r.frame;fid=frame_id(frame);navigation=r.is_navigation_request();previous=documents.get(frame);prev_commit=committed.get(frame)
  if navigation:
   ordinal=1 if previous is None else previous[0]+1;documents[frame]=(ordinal,r.url);native_documents.append(dict(page=label,frameId=fid,ordinal=ordinal,url=r.url,parentFrameId=frame_id(frame.parent_frame),previousCommittedOrdinal=prev_commit[0] if prev_commit else None,previousCommittedURL=prev_commit[1] if prev_commit else None,frameURLAtStart=frame.url,commits=[]))
  assert frame in documents,("Native request without a current document identity",r.url)
  ordinal,target=documents[frame];d=dict(frameId=fid,mainFrame=frame==p.main_frame,documentOrdinal=ordinal,documentURL=target,navigationRequest=navigation,frameURLAtRequest=frame.url,frameName=frame.name)
  identity[r]=d;native_refs[r]=frame;native_parents[r]=frame.parent_frame;rid=len(requests)+1;request_ids[r]=rid;native_requests[rid]=r
  headers=r.headers;conditional=dict(ifNoneMatch=headers.get("if-none-match"),ifModifiedSince=headers.get("if-modified-since"),requestCacheControl=headers.get("cache-control"),requestPragma=headers.get("pragma"))
  requests.append(dict(page=label,url=r.url,resourceType=r.resource_type,requestId=rid,method=r.method,**d,**conditional));received("browser-request",r,method=r.method,**conditional)
  if navigation:
   nd=next(v for v in native_documents if (v["page"],v["frameId"],v["ordinal"],v["url"])==(label,fid,ordinal,target));nd["navigationRequestId"]=rid;nd["requestedMonotonicNs"]=network_events[-1]["monotonicNs"]
 def on_response(r):
  req=r.request;rid=request_ids.get(req);assert rid is not None and rid not in network_responses;network_responses[rid]=r
  received("browser-response",req,r,responseUrl=r.url,status=r.status,method=req.method,cacheControl=r.headers.get("cache-control"),fromServiceWorker=r.from_service_worker,contentType=r.headers.get("content-type"),contentEncoding=r.headers.get("content-encoding"),contentLength=r.headers.get("content-length"),location=r.headers.get("location"))
 def on_nav(f):
  fid=frame_id(f);d=documents.get(f);previous=committed.get(f);proof=dict(page=label,frameId=fid,frameURL=f.url,frameName=f.name,parentFrameId=frame_id(f.parent_frame),sameActualPage=f.page is p,attached=not f.is_detached(),observedNs=time.monotonic_ns(),currentOrdinal=d[0] if d else None,currentURL=d[1] if d else None,previousCommittedOrdinal=previous[0] if previous else None)
  native_navigations.append(proof)
  if d and d[1]==f.url:
   target=next(x for x in native_documents if x["page"]==label and x["frameId"]==fid and x["ordinal"]==d[0]);assert not target["commits"] and proof["sameActualPage"] and proof["attached"];target["commits"].append(proof);committed[f]=d
  else:assert f.url in ("","about:blank") and previous is None
 p.on("request",on_request);p.on("response",on_response);p.on("framenavigated",on_nav)
 p.on("requestfinished",lambda r:received("browser-requestfinished",r,network_responses.get(request_ids.get(r))))
 p.on("requestfailed",lambda r:received("browser-requestfailed",r,network_responses.get(request_ids.get(r)),failure=r.failure))
 native_ownership[label]=phase
 def current_documents():
  return [dict(key=[label,frame_id(f),d[0],d[1]],main=f is p.main_frame,frameURL=f.url,sameActualPage=f.page is p,attached=not f.is_detached()) for f,d in committed.items() if not f.is_detached() and documents.get(f)==d]
 native_current_documents[label]=current_documents

# Exact named request contract for this immutable MultiClamp source
# entry. Local script query strings are retained, not discarded for matching.
DEPARTURE_ROUTES={
 entry:"document", "/scripts/theme.js?v=3":"script", "/styles/viewer-theme.css":"stylesheet", "/scripts/viewer-theme.js":"script",
 "/equipment-prototypes/10-06/current/station.css":"stylesheet",
 **{"/equipment/10-06/"+n:"image" for n in ("station.webp","gauge.webp")},
 "/equipment-prototypes/10-06/current/app.mjs?viewer-theme=1":"script",
 **{"/equipment-prototypes/10-06/current/"+n:"script" for n in ("state.mjs","session.mjs","rig.mjs","consent.mjs","diagram.mjs")},
 **{"/fonts/"+n:"font" for n in ("urw-base35/URWGothic-Demi.otf","bodoni/BodoniMT-Compressed.ttf","tex-gyre-schola/texgyreschola-regular.otf")},
 **{"/vendor/three/"+n:"script" for n in ("three.module.js","OrbitControls.js","three.core.js")},
 **{"/equipment/10-06/"+n:"fetch" for n in ("p1000.glb","dry-gauges.mjs","example-fit.json","vr.json")},
 "/simulations/crystal-palace/working-models/10-06.glb.gz":"fetch",
}
assert len(DEPARTURE_ROUTES)==24
SOLVER_PATH="/equipment/10-06/dry-gauges.mjs"
SOLVER_SHA="305b5493f9c0572dd385dce2d3a526b02a4eb1d9984ccb3ace0317cd1b1859fb"
SOLVER_BYTES=1877
network_receipts=[];pw_body_cache={}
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
direct_orbit_cache=None
def direct_orbit_raw():
 global direct_orbit_cache
 if direct_orbit_cache is not None:return direct_orbit_cache
 # Not a browser auto request or product fetch: exact original raw transport
 # counterpart, only when native DevTools body was the pinned BOM-stripped form.
 u=base+ORBIT;opener=build_opener(ProxyHandler({}),NoRedirect());req=Request(u,headers={"Accept-Encoding":"identity","X-BTS-QA-Counterpart":"orbit-native-representation"},method="GET")
 with opener.open(req,timeout=10) as r:
  b=r.read();h={k.lower():v for k,v in r.headers.items()};metadata=dict(url=r.url,requestedURL=u,status=r.status,headers=h,contentType=h.get("content-type"),contentLength=h.get("content-length"),contentEncoding=h.get("content-encoding"),cacheControl=h.get("cache-control"),location=h.get("location"),conditional={k:{a.lower():v for a,v in req.header_items()}.get(k) for k in CONDITIONAL},bytes=len(b),sha256=sha(b),leadingBytes=list(b[:3]),scope="Independent direct same-loopback raw counterpart, not a native browser request or substituted product/module body")
 assert (len(b),sha(b))==ORBIT_RAW and b[:3]==b"\xef\xbb\xbf" and (len(b[3:]),sha(b[3:]))==ORBIT_STRIPPED
 assert metadata["url"]==metadata["requestedURL"]==u and metadata["status"]==200 and metadata["contentType"]==MIMES[ORBIT] and metadata["contentLength"]==str(ORBIT_RAW[0]) and metadata["contentEncoding"] is None and metadata["location"] is None and metadata["cacheControl"]=="no-store, max-age=0" and metadata["conditional"]==dict.fromkeys(CONDITIONAL),metadata
 deadline=time.monotonic()+30
 while True:
  with lock:rows=[x for x in http_rows if x["url"]==u and x["qaCounterpart"]=="orbit-native-representation"]
  assert len(rows)<=1
  if rows:break
  assert time.monotonic()<deadline;time.sleep(.01)
 server=rows[0];assert completed_server(server) and server["bodySHA"]==server["originalSHA"]==ORBIT_RAW[1] and server["contentLength"]==ORBIT_RAW[0];metadata["serverReceipt"]=server
 direct_orbit_cache=(b,metadata);return direct_orbit_cache
def typed_native(row,original,native):
 path=row["path"];is_blob=path.startswith("blob:")
 if row["method"]!="GET" or row["postData"] is not None or row["status"]!=200 or row["fromServiceWorker"] or row["conditional"]!=dict.fromkeys(CONDITIONAL) or row["redirectedFrom"] or row["redirectedTo"] or row["location"] is not None or row["contentEncoding"] is not None or row["responseURL"]!=row["url"]:return False
 if row["requestHeaders"] is None or row["responseHeaders"] is None or row["responseHeaders"].get("content-range") is not None:return False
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
def native_phase_proof(body,events,docs):
 origin=body["documentURL"];ordinal=body["documentOrdinal"];fid=body["frameId"];page=events[0]["page"]
 d=[x for x in docs if x["page"]==page and x["frameId"]==fid and x["ordinal"]==ordinal]
 assert len(d)==1 and d[0]["url"]==origin and len(d[0]["commits"])==1
 d=d[0];commit=d["commits"][0];assert commit["frameURL"]==origin
 phases=[x["ownership"] for x in events]+[body["metadataBefore"],body["metadataAfter"]]
 assert len(events)==3 and all(type(v["observedNs"]) is int and v["observedNs"]>=0 for v in phases) and all(phases[i]["observedNs"]<=phases[i+1]["observedNs"] for i in range(4))
 for i,z in enumerate(phases):
  assert z["sameActualPage"] and z["sameActualRequest"] and z["sameActualFrame"] and z["sameActualParent"] and z["attached"] and z["frameId"]==fid and z["documentOrdinal"]==ordinal and z["documentURL"]==origin and z["parentFrameId"]==d["parentFrameId"]
  if i==0:assert z["sameActualResponse"] is None
  else:assert z["sameActualResponse"] is True
  if z["observedNs"]<commit["observedNs"]:assert z["committedOrdinal"]==d["previousCommittedOrdinal"] and z["committedURL"]==d["previousCommittedURL"] and z["frameURL"] in (d["frameURLAtStart"],origin)
  else:assert z["committedOrdinal"]==ordinal and z["committedURL"]==origin and z["frameURL"]==origin
 assert phases[-1]["committedOrdinal"]==ordinal
 for k in CONDITIONAL:assert not any(x["name"].lower()==k for x in body["requestHeaderList"])
 for k in ("referer","sec-fetch-dest","sec-fetch-mode","sec-fetch-site"):assert [x["value"] for x in body["requestHeaderList"] if x["name"].lower()==k]==([body["requestHeaders"][k]] if k in body["requestHeaders"] else [])
 for k in (*CDP_HEADERS,"content-range"):
  vals=[x["value"] for x in body["responseHeaderList"] if x["name"].lower()==k];assert vals==([body["responseHeaders"][k]] if k in body["responseHeaders"] else [])
 return True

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
  original=PEER_BODY if path=="/qa-peer.html" else (dist/(SOLVER_PATH if is_blob else urlsplit(path).path).lstrip("/")).read_bytes();original=expected_native_bytes(label,path,original)
  if rid in pw_body_cache:
   r=pw_body_cache[rid];assert r["path"]==path and r["expectedSHA"]==sha(original) and native_phase_proof(r,request_group(rid),native_documents)
   q["bodies"].append(r);save(receipt_name,q);continue
  # Genuine native Playwright response body after actual requestfinished, including
  # module Blob. Failure is retained and fails; no source substitution/exemption.
  try:
   meta_before=native_ownership[label](resp.request,rid,resp);b=resp.body()
  except Exception as err:
   q["bodies"].append(dict(requestId=rid,path=path,error=str(err)));save(receipt_name,q);raise
  digest=sha(b);f=folder/(digest+".bin")
  if not f.exists():f.write_bytes(b)
  else:assert f.read_bytes()==b
  req=resp.request;request_headers=req.all_headers();response_headers=resp.all_headers();request_header_list=req.headers_array();response_header_list=resp.headers_array();meta_after=native_ownership[label](req,rid,resp)
  def redirects(request,which):
   z=[];v=getattr(request,which)
   while v is not None:z.append(v.url);v=getattr(v,which)
   return z
  r=dict(metadataBefore=meta_before,metadataAfter=meta_after,requestHeaderList=request_header_list,responseHeaderList=response_header_list,requestId=rid,url=x["url"],path=path,resourceType=x["resourceType"],frameId=x["frameId"],mainFrame=x["mainFrame"],documentOrdinal=x["documentOrdinal"],documentURL=x["documentURL"],navigationRequest=x["navigationRequest"],frameURLAtRequest=x["frameURLAtRequest"],frameName=x["frameName"],bodyPath=str(f.relative_to(out)),bytes=len(b),sha256=digest,expectedSHA=sha(original),expectedBytes=len(original),exact=b==original,representation="exact" if b==original else "unaccepted",method=req.method,postData=req.post_data,status=resp.status,responseURL=resp.url,fromServiceWorker=resp.from_service_worker,requestHeaders=request_headers,responseHeaders=response_headers,conditional={k:request_headers.get(k) for k in CONDITIONAL},redirectedFrom=redirects(req,"redirected_from"),redirectedTo=redirects(req,"redirected_to"),contentType=response_headers.get("content-type"),contentEncoding=response_headers.get("content-encoding"),contentLength=response_headers.get("content-length"),cacheControl=response_headers.get("cache-control"),location=response_headers.get("location"))
  if b!=original and path==ORBIT and (len(original),sha(original))==ORBIT_RAW and original[:3]==b"\xef\xbb\xbf" and (len(b),sha(b))==ORBIT_STRIPPED and b==original[3:]:
   rb,receipt=direct_orbit_raw();assert rb==original;bf=folder/(sha(rb)+".bin")
   if not bf.exists():bf.write_bytes(rb)
   else:assert bf.read_bytes()==rb
   r.update(representation="pinned-native-BOM-stripped",orbitRawCounterpart={**receipt,"bodyPath":str(bf.relative_to(out))})
  q["bodies"].append(r);save(receipt_name,q)
  assert native_phase_proof(r,request_group(rid),native_documents)
  e=request_group(rid)[1];assert all(r[k]==e[k] for k in ("contentType","contentEncoding","contentLength","cacheControl","location","status","fromServiceWorker")),r
  assert typed_native(r,original,b),("exact typed native representation refused",r)
  pw_body_cache[rid]=r
 q["cdpReceipt"]=collect_cdp(p,q);native_cdp=json.loads((out/q["cdpReceipt"]).read_text());q["completedMonotonicNs"]=time.monotonic_ns();assert native_cdp["completedMonotonicNs"]<=q["completedMonotonicNs"] and all(v["metadataAfter"]["observedNs"]<=q["completedMonotonicNs"] for v in q["bodies"]);q["documentKey"]=[label,rows[0]["frameId"],rows[0]["documentOrdinal"],rows[0]["documentURL"]];assert all([label,x["frameId"],x["documentOrdinal"],x["documentURL"]]==q["documentKey"] for x in rows);q["complete"]=True;save(receipt_name,q);network_receipts.append(dict(name=receipt_name,label=label,gate=gate,requests=len(rows),complete=True,completedMonotonicNs=q["completedMonotonicNs"],documentKey=q["documentKey"]));save("network-receipts.json",network_receipts);return q
def ensure_station_network(p,label,expected=None,want_blob=True,gate="ready",receipt_name=None):
 # One exact native body observation for this actual current document, before
 # any later peer mutation, not a replacement fetch or repeated body proof.
 wanted=DEPARTURE_ROUTES if expected is None else expected
 prior=[x for x in network_receipts if x["label"]==label and not json.loads((out/x["name"]).read_text())["peerOnly"]]
 if prior:
  assert len(prior)==1
  z=json.loads((out/prior[0]["name"]).read_text());assert z["expected"]==wanted and z["wantBlob"]==want_blob and z["complete"],z;return z
 return collect_network(p,label,wanted,receipt_name or label+"-network.json",gate,want_blob=want_blob)
def page_new(c,label,ready=True):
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

fixture_names=["initial","open","nominal","shifted","oversize","left","right","long","fractional","closed","edited","rechecked"]
rows=json.loads((out/"node22-canonical.json").read_text());assert len(rows)==len(fixture_names)==12 and (out/"node22-canonical.json").read_bytes()==(out/"node24-canonical.json").read_bytes()
assert [x["name"] for x in rows]==fixture_names;fixtures=dict(zip(fixture_names,rows))
cap=fixtures["initial"]["raw"]
def append_fixture(raw,kind,p=None):
 e=json.loads(raw);s=e["state"];c=s["settings"];s["revision"]+=1;s["checkRevision"]=None
 if kind=="cover":c["coverOpen"]=not c["coverOpen"]
 elif kind=="set":c[p[0]]=p[1]
 else:raise AssertionError(kind)
 e["journal"].append(dict(seq=s["revision"],type=kind,p=p));return json.dumps(e,separators=(",",":"),ensure_ascii=False)
cap=append_fixture(cap,"cover")
for i in range(1,127):cap=append_fixture(cap,"set",["centerMm",1 if i%2 else 0])
assert json.loads(cap)["state"]["revision"]==127 and json.loads(cap)["state"]["settings"]["coverOpen"]
fixtures["cap"]={"raw":cap}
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
def binding(p,document_key=None):
 label=page_labels[p];live=native_current_documents[label]();targets=[x for x in live if (x["key"]==document_key if document_key is not None else x["main"])]
 assert len(targets)==1 and targets[0]["sameActualPage"] and targets[0]["attached"] and targets[0]["frameURL"]==targets[0]["key"][3]
 k=targets[0]["key"];records=[q for q in network_receipts if q["documentKey"]==k and q["complete"]];assert records
 receipt=max(records,key=lambda v:v["completedMonotonicNs"]);r=json.loads((out/receipt["name"]).read_text());cdp=json.loads((out/r["cdpReceipt"]).read_text());tree=cdp_sessions[label].send("Page.getFrameTree");anchor=cdp["anchor"];frames=[v for v in cdp_frame_nodes(tree["frameTree"]) if v["id"]==anchor["frameId"] and v["loaderId"]==anchor["loaderId"] and v["url"]==anchor["url"]]
 assert len(frames)==1 and r["documentKey"]==k and cdp["complete"] and anchor["url"]==k[3] and anchor["main"]==targets[0]["main"] and cdp["completedMonotonicNs"]<=r["completedMonotonicNs"]<=time.monotonic_ns()
 return dict(documentKey=k,receipt=r["receiptName"],receiptCompletedMonotonicNs=r["completedMonotonicNs"],cdpReceipt=r["cdpReceipt"],cdpCompletedMonotonicNs=cdp["completedMonotonicNs"],pwRequestIds=r["requestIds"],cdpRequestIds=[x["cdpRequestId"] for x in cdp["pairs"]],cdpAnchor=anchor,frameTree=tree,actualPW=targets[0])
def begin_action(subject,kind,actor=None,actor_doc=None):
 # Host monotonic chronology immediately before real driver issue, exact
 # named current-document completed evidence and passive raw code units.
 b=binding(subject);a=binding(actor,actor_doc) if actor is not None else None
 r=dict(id=len(action_receipts)+1,kind=kind,subject=b,actor=a,sourceBefore=codes(subject),actorBefore=codes(actor) if actor is not None else None,preparedMonotonicNs=time.monotonic_ns(),issueMonotonicNs=None,complete=False)
 assert b["receiptCompletedMonotonicNs"]<=r["preparedMonotonicNs"] and (not a or a["receiptCompletedMonotonicNs"]<=r["preparedMonotonicNs"]);action_receipts.append(r);save("native-preactions.json",action_receipts);return r
def mark_issue(r):
 assert r["issueMonotonicNs"] is None;r["issueMonotonicNs"]=time.monotonic_ns();assert r["preparedMonotonicNs"]<=r["issueMonotonicNs"]
def end_action(r,subject,actor=None,navigated=False):
 returned=time.monotonic_ns();r.update(driverReturnedMonotonicNs=returned,sourceAfter=codes(subject),actorAfter=codes(actor) if actor is not None else None,subjectAfterKeys=[x["key"] for x in native_current_documents[page_labels[subject]]()],actorAfterKeys=[x["key"] for x in native_current_documents[page_labels[actor]]()] if actor is not None else None,navigated=navigated,complete=True,readbackMonotonicNs=time.monotonic_ns())
 assert r["issueMonotonicNs"]<=returned<=r["readbackMonotonicNs"] and (navigated or r["subject"]["documentKey"] in r["subjectAfterKeys"]) and (r["actor"] is None or r["actor"]["documentKey"] in r["actorAfterKeys"]);save("native-preactions.json",action_receipts);return r
def action_call(subject,kind,fn,actor=None,actor_doc=None,navigated=False):
 r=begin_action(subject,kind,actor,actor_doc);mark_issue(r)
 try:result=fn()
 except BaseException:save("native-preactions.json",action_receipts);raise
 end_action(r,subject,actor,navigated);return result,r
def peer(c,label,subject=None):
 p=c.new_page();page_labels[p]=label;observe_network(p,label)
 r=begin_action(subject,"peer-navigate:"+label) if subject is not None else None
 if r:mark_issue(r)
 p.goto(base+"/qa-peer.html",wait_until="domcontentloaded")
 if r:end_action(r,subject)
 q=collect_network(p,label,{"/qa-peer.html":"document"},label+"-network.json","peer",peer_only=True)
 if r:r["peerReturned"]=binding(p);r["peerReturnedRaw"]=codes(p);r["peerReturnedMonotonicNs"]=time.monotonic_ns();assert r["peerReturnedRaw"]==r["sourceAfter"] and r["driverReturnedMonotonicNs"]<=r["peerReturnedMonotonicNs"] and q["completedMonotonicNs"]<=r["peerReturnedMonotonicNs"];save("native-preactions.json",action_receipts)
 return p
def raw_set(p,v,subject=None):
 def issue():p.evaluate("([k,v])=>{qaExternalSet(k,v)}",[key,v])
 if subject is None:issue();assert raw(p)==v
 else:
  _,r=action_call(subject,"peer-set:"+page_labels[p],issue,p);assert r["sourceAfter"]==r["actorAfter"]==list(map(ord,v))
def raw_clear(p,subject):
 _,r=action_call(subject,"peer-clear:"+page_labels[p],lambda:p.evaluate("qaExternalClear()"),p);assert r["sourceAfter"] is r["actorAfter"] is None
def raw_remove(p,subject):
 _,r=action_call(subject,"peer-remove:"+page_labels[p],lambda:p.evaluate("k=>qaExternalRemove(k)",key),p);assert r["sourceAfter"] is r["actorAfter"] is None
def release_gate(p,name,expression):
 return action_call(p,"held-release:"+name,lambda:p.evaluate(expression))[1]
def settle(p):p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
def finite_pair(value):
 return isinstance(value,list) and len(value)==2 and all(type(v) in (int,float) and math.isfinite(v) for v in value)
def exact_roi_rays(rows,box,rect,owner):
 if len(rows)!=25 or len(box)!=4 or box[2]-box[0]!=5 or box[3]-box[1]!=5:return False
 expected=[[rect[0]+x+.5,rect[1]+y+.5] for y in range(box[1],box[3]) for x in range(box[0],box[2])]
 return all(finite_pair(v["point"]) and v["point"]==p and v["owned"] is True and v["node"]==owner for v,p in zip(rows,expected))
def exact_offset_points(rows,center,step):
 if len(rows)!=9 or not finite_pair(center):return False
 def f32(x):return struct.unpack("<f",struct.pack("<f",x))[0]
 expected=[[f32(center[0]+x),f32(center[1]+y)] for x in (-step,0,step) for y in (-step,0,step)]
 return all(finite_pair(v["point"]) and v["point"]==p and v["owned"] is True for v,p in zip(rows,expected))
def native_event_times(rows):
 return bool(rows) and all(type(v[k]) in (int,float) and math.isfinite(v[k]) and v[k]>=0 for v in rows for k in ("nativeTime","observedTime")) and all(v["nativeTime"]<=v["observedTime"] for v in rows) and all(a["nativeTime"]<=b["nativeTime"] and a["observedTime"]<=b["observedTime"] for a,b in zip(rows,rows[1:]))
def exact_touch_stream(q,mixed):
 rows=q["rows"]
 if q["rawBefore"]!=q["rawAfter"] or q["writesBefore"]!=q["writesAfter"] or q["attemptsBefore"]!=q["attemptsAfter"] or "Authored virtual" in q["hitAfter"] or len(rows)!=(4 if mixed else 2) or not native_event_times(rows):return False
 if not all(v["trusted"] is True and v["type"]=="touch" and v["target"]=="instrument" and type(v["id"]) is int and v["id"]>=0 and type(v["primary"]) is bool and type(v["button"]) is int and type(v["buttons"]) is int for v in rows):return False
 count=2 if mixed else 1;downs=rows[:count];ups=rows[count:]
 if not all(v["kind"]=="pointerdown" and v["button"]==0 and v["buttons"]==1 and v["ray"]["owned"] is True for v in downs) or len({v["id"] for v in downs})!=count or [v["primary"] for v in downs]!=([True,False] if mixed else [True]):return False
 if {v["id"] for v in ups}!={v["id"] for v in downs} or len({v["id"] for v in ups})!=count:return False
 before={v["id"]:v for v in downs}
 return all(v["kind"] in (("pointerup","pointercancel") if mixed else ("pointercancel",)) and v["buttons"]==0 and v["primary"] is before[v["id"]]["primary"] and (v["button"]==0 if v["kind"]=="pointerup" else v["button"] in (-1,0)) and before[v["id"]]["nativeTime"]<=v["nativeTime"] for v in ups)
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
 rays=p.evaluate("""n=>import('/equipment-prototypes/10-06/current/rig.mjs').then(({T})=>{const s=qaFrame.scene,c=qaFrame.camera,o=s.getObjectByName(n),b=o.geometry.parameters,r=document.querySelector('#instrument').getBoundingClientRect(),visible=x=>{for(;x;x=x.parent)if(!x.visible)return false;return true},rows=[];for(const i of [-.28,0,.28])for(const j of [-.25,0,.25]){const v=o.localToWorld(new T.Vector3(i*b.width,j*b.height,0)).project(c),px=Math.fround(r.x+(v.x+1)*r.width/2),py=Math.fround(r.y+(1-v.y)*r.height/2),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(px-r.x)/r.width-1,1-2*(py-r.y)/r.height),c);const h=ray.intersectObjects(s.children,true).find(z=>visible(z.object));rows.push({point:[px,py],owned:document.elementFromPoint(px,py)===document.querySelector('#instrument'),node:h?.object.name??null})}return rows})""",n)
 final=metric_data(p);q.update(fullPNG=name+".png",fullSHA=sha((out/(name+".png")).read_bytes()),crop=cp.name if cp else None,sha256=sha(cp.read_bytes()) if cp else None,inkCount=len(ink),perpendicularNativeInkHeightPx=height,minHeightPx=min_height,visibleRays=rays,rawBefore=old,rawAfter=raw(p),writesBefore=wr,writesAfter=writes(p),nativeSequenceBefore=seq,nativeSequenceAfter=p.evaluate("qaRenderSeq"),sourceUUIDBefore=source["sourceRoot"]["uuid"],sourceUUIDAfter=final["sourceRoot"]["uuid"],cameraBefore=source["camera"],cameraAfter=final["camera"])
 # Source authenticity, current authority, unchanged geometry and read-only
 # native receipt are not part of the deferred visual relaxation.
 assert q["rawBefore"]==q["rawAfter"] and q["writesBefore"]==q["writesAfter"] and q["nativeSequenceBefore"]==q["nativeSequenceAfter"] and q["sourceUUIDBefore"]==q["sourceUUIDAfter"] and q["cameraBefore"]==q["cameraAfter"],q
 expected_font=116 if n.startswith("Authored_scale_") else 118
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
  ticks=p.evaluate("a=>a.map(n=>p1000Inspection.project(n))",[prefix+"_tickL",prefix+"_tickR"]);hidden=p.evaluate("a=>a.every(n=>p1000Inspection.project(n)===null)",["Authored_scale_"+x+"_label" for x in POSES if x!=n]);png=shot(p,name,"#instrument");im=Image.open(out/(name+".png")).convert("RGB")
  row=dict(name=n,theme=t,card=card,rect=rect,metric=g,projectedTicks=ticks,hiddenOtherRulers=hidden,png=png,barPixels=[],plaques=[],sourceMeshes=[]);metrics_rows.append(row);save("metrics.json",metrics_rows)
  assert cam["pose"]==n and cam["width"]==width and cam["zoom"]==1 and cam["backing"]==[1600,1200] and rect["x"]==120 and rect["y"]==80 and rect["width"]==rect["bufferWidth"]==png["width"]==1600 and rect["height"]==rect["bufferHeight"]==png["height"]==1200 and rect["dpr"]==1 and rect["scrollX"]==rect["scrollY"]==0 and all(rect["ownership"]) and rect["border"]==rect["padding"]==["0px"]*4
  assert hidden and abs(math.dist(ticks[0][:2],ticks[1][:2])-amount*.001*scale)<.002 and math.dist(cam["position"],eye)<1e-7 and math.dist(cam["target"],target)<1e-9
  assert g["sourceTriangles"]==13235 and g["historicalTriangles"]==38671 and g["webgl"].startswith("WebGL 2") and g["renderer"]
  assert all(abs(x-y)<1e-6 for x,y in zip([g["source"]["directBounds"][1][i]-g["source"]["directBounds"][0][i] for i in range(3)],[.5305,.297,.3725]))
  for i in range(9):
   v=p.evaluate("([n,a])=>p1000Inspection.project(n,a)",[prefix+"_bar",[-amount*.001*.4+i*amount*.001*.1,0,.00031]])
   x,y=map(round,[v[0]-120,v[1]-80]);assert 2<x<1598 and 2<y<1198
   pixels=[im.getpixel((xx,yy)) for xx in range(x-1,x+2) for yy in range(y-1,y+2)];matches=sum(max(abs(a-b) for a,b in zip(q,[240,219,176]))<=18 for q in pixels);row["barPixels"].append(dict(point=[x,y],pixels=pixels,matches=matches));save("metrics.json",metrics_rows)
   if matches<3:visual_failures.append(dict(metric=name,node=prefix+"_bar",index=i,failed=["native bar pixel"],fullPNG=png["name"]+".png",fullSHA=png["sha256"]))
  source=p.evaluate("""()=>{const r=document.querySelector('#instrument').getBoundingClientRect(),c=qaFrame.camera,s=qaFrame.scene,rows=[];s.updateMatrixWorld(true);for(const name of ['Original_P1000_metric_source','Original_P1000_Palace_dormant_closed_comparator'])s.getObjectByName(name).traverse(o=>{if(!o.isMesh||!o.userData.sourceNode)return;for(let p=o;p;p=p.parent)if(!p.visible)return;const a=o.geometry.attributes.position,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<a.count;i++){const v=c.position.clone().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c),q=[r.x+(v.x+1)*r.width/2,r.y+(1-v.y)*r.height/2,v.z];for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],q[j]);hi[j]=Math.max(hi[j],q[j])}}rows.push({root:name,node:o.name,count:a.count,sourceIndex:o.userData.sourceNodeIndex,originalName:o.userData.originalNodeName,uuid:o.uuid,worldMatrix:o.matrixWorld.elements.slice(),lo,hi})});return rows}""")
  row["sourceProjection"]=p.evaluate("()=>({view:qaFrame.camera.matrixWorldInverse.elements.slice(),projection:qaFrame.camera.projectionMatrix.elements.slice()})");row["sourceMeshes"]=source;row["sourceVertices"]=sum(x["count"] for x in source);expected=113187 if n.startswith("archived") else 19472
  assert row["sourceVertices"]==expected and {x["root"] for x in source}==({HISTORY} if n.startswith("archived") else {ROOT})
  lo=[min(x["lo"][j] for x in source) for j in range(3)];hi=[max(x["hi"][j] for x in source) for j in range(3)];row["sourceBounds"]=[lo,hi]
  macro={"fascia":["Inactive_touch_screen","Static_dial","Static_indicator_left","Static_indicator_right","Model_mark","Maker_mark"],"gauge":["Dry_band_left","Dry_band_right","Dry_saddle_left","Dry_saddle_right"]}.get(n)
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
  roi=[28,28,33,33] if n in ("gauge","fascia") else [1528,28,1533,33];roi_image=im.crop(tuple(roi));roi_file=out/(name+"-ambient-roi.png");roi_image.save(roi_file)
  # Fixed left patch for head/load chosen from all25 original CPU rays; native ownership and null first-hit still strict.
  proof=p.evaluate("""b=>import('/equipment-prototypes/10-06/current/rig.mjs').then(({T})=>{const s=qaFrame.scene,c=qaFrame.camera,r=document.querySelector('#instrument').getBoundingClientRect(),visible=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true},rows=[];for(let y=b[1];y<b[3];y++)for(let x=b[0];x<b[2];x++){const px=r.x+x+.5,py=r.y+y+.5,ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(px-r.x)/r.width-1,1-2*(py-r.y)/r.height),c);const h=ray.intersectObjects(s.children,true).find(z=>visible(z.object));rows.push({point:[px,py],owned:document.elementFromPoint(px,py)===document.querySelector('#instrument'),node:h?.object.name??null})}return rows})""",roi)
  row["background"]={"box":roi,"png":roi_file.name,"sha256":sha(roi_file.read_bytes()),"pixels":[roi_image.getpixel((x,y)) for y in range(5) for x in range(5)],"rays":proof,"data":p.evaluate("()=>({theme:document.documentElement.dataset.theme,body:getComputedStyle(document.body).backgroundColor,scene:qaFrame.scene.background.getHexString()})")}
  row["background"]["scope"]="fixed source-owned gauge macro" if n=="gauge" else "fixed source-free ambient"
  if not exact_roi_rays(proof,roi,[rect["x"],rect["y"],rect["width"],rect["height"]],"Deck_plate" if n=="gauge" else None):visual_failures.append(dict(metric=name,node="ambient ROI",failed=["not source-free"],fullPNG=png["name"]+".png",fullSHA=png["sha256"]))
  if n=="gauge" and card=="nominal":
   p.evaluate("""async()=>{const {T}=await import('/equipment-prototypes/10-06/current/rig.mjs');window.qaGaugeRod=()=>{const s=qaFrame.scene,c=qaFrame.camera,cn=document.querySelector('#instrument'),r=cn.getBoundingClientRect(),o=s.getObjectByName('Authored_inert_solid_rod_P1000_INERT_GAUGE_01'),v=o.getWorldPosition(new T.Vector3()).project(c),xy=[r.x+(v.x+1)*r.width/2,r.y+(1-v.y)*r.height/2];return {uuid:o.uuid,world:o.getWorldPosition(new T.Vector3()).toArray(),ndc:v.toArray(),center:xy,rect:[r.x,r.y,r.width,r.height],rays:[-.25,0,.25].flatMap(dx=>[-.25,0,.25].map(dy=>{const x=Math.fround(xy[0]+dx),y=Math.fround(xy[1]+dy),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(x-r.x)/r.width-1,1-2*(y-r.y)/r.height),c);const hit=ray.intersectObjects(s.children,true).find(z=>{for(let o=z.object;o;o=o.parent)if(!o.visible)return false;return true});return {point:[x,y],owned:document.elementFromPoint(x,y)===cn,node:hit?.object.name??null}}))}}}""");rodq=p.evaluate("qaGaugeRod()");x,y=map(round,[rodq["center"][0]-120,rodq["center"][1]-80]);assert 1<x<1599 and 1<y<1199
   rodq["pixelCenter"]=[x,y];rodq["pixels"]=[im.getpixel((i,j)) for j in range(y-1,y+2) for i in range(x-1,x+2)];row["rodNative"]=rodq
   assert rodq["uuid"]==g["source"]["groups"]["rod"]["uuid"] and rodq["world"]==g["source"]["groups"]["rod"]["world"] and rodq["rect"]==[120,80,1600,1200] and rodq["center"]==[120+(rodq["ndc"][0]+1)*800,80+(1-rodq["ndc"][1])*600] and g["source"]["groups"]["rod"]["visible"]
   if not (exact_offset_points(rodq["rays"],rodq["center"],.25) and all(v["node"]=="Authored_inert_solid_rod_P1000_INERT_GAUGE_01" for v in rodq["rays"])):visual_failures.append(dict(metric=name,node="same authored solid rod",failed=["native rod first hit"],fullPNG=png["name"]+".png",fullSHA=png["sha256"]))
  row["scalePlaque"]=native_plaque(p,prefix+"_label",im,name,14)
  row["plaques"].append(native_plaque(p,"Authored_title_"+n,im,name,14))
  save("metrics.json",metrics_rows);save("visual-failures.json",visual_failures);step("actual fixed integral metric "+name,sourceVertices=row["sourceVertices"])
 finally:
  canvas.evaluate("(c,s)=>s===null?c.removeAttribute('style'):c.setAttribute('style',s)",style);p.set_viewport_size(prior);wait(p)

def exact_svg_visibility(q,visible):
 # Native SVG does not expose the HTML hidden property. Require the actual
 # attribute, actual computed display and actual original children/text.
 try:
  if type(q["chartHidden"]) is not bool or type(q["chartChildren"]) is not int or type(q["chartDisplay"]) is not str or not q["chartDisplay"] or type(q["chartText"]) is not list:return False
  box=q["chartBox"]
  if type(box) is not list or len(box)!=2 or any(type(v) not in (int,float) or not math.isfinite(v) for v in box):return False
  if visible:return q["chartHidden"] is False and q["chartDisplay"]=="block" and all(v>0 for v in box) and q["chartChildren"]==21 and q["chartText"]==["Dry interval geometry","mm","−80","−40","0","40","80","Solid drawing","Fictional bands","Interval overlap"]
  return q["chartHidden"] is True and q["chartDisplay"]=="none" and box==[0,0] and q["chartChildren"]==0 and q["chartText"]==[]
 except (KeyError,TypeError):return False

def actual_theme(p):
 return p.evaluate("""async k=>({callbacks:qaCallback,boundary:qaBoundary,underlying:qaUnderlying,sequence:qaRenderSeq,raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,reads:qaReads,passive:qaPassive(),held:(await navigator.locks.query()).held.filter(x=>x.name===k).map(x=>x.name),storage:qaStoreEvents})""",key)
def theme_callback(p,target,read_only=False):
 p.evaluate("qaInstallBoundary()");p.evaluate("qaResetTheme()");old=raw(p);w=writes(p);theme(p,target);p.wait_for_function("qaCallback.some(x=>x.ran&&Number.isInteger(x.sequenceAfter))");settle(p);o=actual_theme(p)
 theme_proofs.append(dict(name="healthy-read-only" if read_only else "healthy-writer",evidence=o));save("theme-proof.json",theme_proofs)
 assert p.evaluate("p1000Inspection.writable()")!=read_only and o["callbacks"] and o["raw"]==old and o["writes"]==w and o["held"]==[key] and o["passive"]["canvasVisible"] and o["passive"]["rodVisible"] and exact_svg_visibility(o["passive"],True)
 for cb in o["callbacks"]:
  b=[x for x in o["boundary"] if x["callbackId"]==cb["id"]];u=[x for x in o["underlying"] if x["callbackId"]==cb["id"]]
  assert len(b)==len(u)==1 and b[0]["returned"] is True and b[0]["thrown"] is None and b[0]["before"]["reads"]+1==b[0]["after"]["reads"] and cb["sequenceAfter"]==cb["sequenceBefore"]+1 and cb["rawBefore"]==cb["rawAfter"]==old and exact_svg_visibility(b[0]["before"],True) and exact_svg_visibility(b[0]["after"],True) and exact_svg_visibility(u[0],True)
 step("actual original shared healthy callback")
def stale_callback(p,other,external):
 old=raw(p);w=writes(p);p.evaluate("()=>{qaResetTheme();qaHoldShared=true;qaSuppress=true}");p.locator("#theme").click();p.wait_for_function("qaCallback.some(x=>x.held&&!x.ran)&&typeof qaSharedResume==='function'");settle(p);pre=actual_theme(p);raw_set(other,external,p);p.wait_for_function("qaStoreEvents.some(x=>x.suppressed&&x.relevant)");drift=actual_theme(p)
 release_gate(p,"original-shared","qaSharedResume()");p.wait_for_function("qaCallback.some(x=>x.ran&&Number.isInteger(x.sequenceAfter))");lease_free(p);o=actual_theme(p)
 row=dict(name="stale-controlled-actual-peer",pre=pre,drift=drift,evidence=o,firstPublicGetters=None);theme_proofs.append(row);save("theme-proof.json",theme_proofs);shot(p,"shared-stale-before-getter")
 assert drift["raw"]==external and drift["passive"]["rodVisible"] and drift["passive"]["canvasVisible"] and drift["sequence"]==pre["sequence"] and o["raw"]==external and o["writes"]==w and o["held"]==[] and o["sequence"]==drift["sequence"] and len(o["callbacks"])==1 and not [x for x in o["underlying"] if x["callbackId"] is not None] and exact_svg_visibility(pre["passive"],True) and exact_svg_visibility(drift["passive"],True) and exact_svg_visibility(o["passive"],False),row
 cb=o["callbacks"][0];b=next(x for x in o["boundary"] if x["callbackId"]==cb["id"]);a=b["after"];assert b["returned"] is False and b["thrown"] is None and b["before"]["reads"]+1==a["reads"] and cb["rawBefore"]==cb["rawAfter"]==external and a["canvasHeld"] and not a["canvasVisible"] and not a["rodVisible"]  and a["identity"]=="Unknown saved state" and "No recovered interval report." in a["chart"] and a["resultExportDisabled"] and a["rawExportDisabled"] and a["journalRows"]==0 and exact_svg_visibility(b["before"],True) and exact_svg_visibility(a,False) and a["reportRows"]==0
 row["firstPublicGetters"]=unknown(p);save("theme-proof.json",theme_proofs);step("actual original stale shared callback refused before getter")
def loss(p):
 p.evaluate("()=>{qaGL=[];window.qaLoss=document.querySelector('#instrument').getContext('webgl2').getExtension('WEBGL_lose_context');if(!qaLoss)throw Error('Native context-loss extension unavailable');qaLoss.loseContext()}");p.wait_for_function("document.querySelector('#instrument').getContext('webgl2').isContextLost()&&qaGL.some(e=>e.trusted&&e.type==='webglcontextlost'&&e.lost)");lease_free(p)
def restore(p,known=True):
 p.evaluate("qaLoss.restoreContext()");p.wait_for_function("!document.querySelector('#instrument').getContext('webgl2').isContextLost()&&qaGL.some(e=>e.trusted&&e.type==='webglcontextrestored'&&!e.lost)");settle(p);assert p.evaluate("qaGL")==[{"type":"webglcontextlost","trusted":True,"lost":True},{"type":"webglcontextrestored","trusted":True,"lost":False}]
 if known:p.wait_for_function("p1000Inspection.writable()&&document.querySelector('#instrument').dataset.unrecoveredGraphics==='clear'")

def native_pointer_guard(p,point):
 # Actual Chromium JS-created events are untrusted; refuse before vendor
 # capture/authority access. Genuine native mouse down stays active through
 # direct document same-ID events, then genuine up is the planned single move.
 lease0=p.evaluate("async k=>(await navigator.locks.query()).held.filter(x=>x.name===k)",key);error0=len(errors);assert len(lease0)==1 and lease0[0]["mode"]=="exclusive"
 init=p.evaluate("""([x,y])=>{const c=document.querySelector('#instrument'),abort=new AbortController(),opts={signal:abort.signal},capture={...opts,capture:true},rows=[],bubble=[],unrelated=[];
 const entry=e=>({type:e.type,trusted:e.isTrusted,id:e.pointerId,primary:e.isPrimary,button:e.button,buttons:e.buttons,pointerType:e.pointerType,target:e.target===document?'document':e.target.id,current:e.currentTarget===document?'document':e.currentTarget.id,x:e.clientX,y:e.clientY});
 for(const t of ['pointerdown','pointermove','pointerup','pointercancel']){document.addEventListener(t,e=>{if(!e.isTrusted)rows.push(entry(e))},capture);c.addEventListener(t,e=>{if(!e.isTrusted)bubble.push(entry(e))},opts);document.addEventListener(t,e=>{if(!e.isTrusted)unrelated.push(entry(e))},opts)}
 const snap=id=>({id,hasCapture:c.hasPointerCapture(id),raw:qaPeek('bts.instrument.10-06.current.v1'),reads:qaReads,writes:qaWrites,attempts:qaAttempts,draws:qaRenderSeq,scene:qaPassive(),camera:{position:qaFrame.camera.position.toArray(),quaternion:qaFrame.camera.quaternion.toArray(),zoom:qaFrame.camera.zoom},authority:document.querySelector('#authority').textContent,hit:document.querySelector('#source-hit').textContent});
 const fire=(target,t,id,px,py)=>target.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:id,pointerType:'mouse',isPrimary:true,button:0,buttons:t==='pointerdown'||t==='pointermove'?1:0,clientX:px,clientY:py}));
 window.qaPointerGuard={abort,rows,bubble,unrelated,snap,fire};const before=snap(123);for(const t of ['pointerdown','pointermove','pointerup','pointercancel'])fire(c,t,123,x,y);return{before,after:snap(123),rows:rows.slice(),bubble:bubble.slice(),unrelated:unrelated.slice()}}""",point)
 save("native-pointer-guard.json",dict(idle=init,complete=False))
 assert init["before"]==init["after"] and not init["before"]["hasCapture"] and not init["bubble"] and not init["unrelated"] and [q["type"] for q in init["rows"]]==["pointerdown","pointermove","pointerup","pointercancel"] and all(not q["trusted"] and q["id"]==123 and q["target"]=="instrument" and q["current"]=="document" for q in init["rows"]),init
 p.mouse.down(button="left")
 active=p.evaluate("""([x,y])=>{const c=document.querySelector('#instrument'),g=qaPointerGuard,n=qaPointer[0];if(!n||!n.trusted||n.kind!=='pointerdown')throw Error('Actual trusted native down missing');const id=n.pointerId,before=g.snap(id),offset=g.rows.length;for(const t of ['pointerdown','pointermove','pointerup','pointercancel'])g.fire(c,t,id,x,y);for(const t of ['pointermove','pointerup'])g.fire(document,t,id,x+48,y+24);const after=g.snap(id),q={nativeDown:n,before,after,rows:g.rows.slice(offset),bubble:g.bubble.slice(),unrelated:g.unrelated.slice()};g.abort.abort();return q}""",point)
 lease1=p.evaluate("async k=>(await navigator.locks.query()).held.filter(x=>x.name===k)",key);proof=dict(idle=init,active=active,leaseBefore=lease0,leaseAfter=lease1,errorsBefore=error0,errorsAfter=len(errors),complete=True);save("native-pointer-guard.json",proof);assert lease0==lease1 and len(errors)==error0
 assert active["before"]==active["after"] and active["before"]["hasCapture"] and active["nativeDown"]["trusted"] and active["nativeDown"]["primary"] and active["nativeDown"]["target"]=="instrument" and not active["bubble"]
 assert [x["type"] for x in active["rows"]]==["pointerdown","pointermove","pointerup","pointercancel","pointermove","pointerup"] and [x["target"] for x in active["rows"]]==["instrument"]*4+["document"]*2 and all(not x["trusted"] and x["id"]==active["nativeDown"]["pointerId"] and x["current"]=="document" for x in active["rows"])
 assert active["unrelated"]==active["rows"][-2:] and all(x["target"]=="document" for x in active["unrelated"]),active
 p.evaluate("qaMotionFrames=[]");p.mouse.up(button="left")
 step("actual synthetic unknown123 and active native-ID direct document refused before capture/authority; trusted pair continues")
def actual_pointer_setup(p):
 # Passive source ray receipt for every actual native down/up. Original source
 # geometry and same canvas/camera at event time; never invokes public getter.
 p.evaluate("""async()=>{const {T,firstHit}=await import('/equipment-prototypes/10-06/current/rig.mjs');window.qaPointer=[];window.qaCaptureEvents=[];window.qaCaptureArmed=false;window.qaProjectedHit=(x,y)=>{const sc=qaFrame.scene,c=qaFrame.camera,cn=document.querySelector('#instrument'),r=cn.getBoundingClientRect(),g=sc.getObjectByName('Original_P1000_metric_source'),h=sc.getObjectByName('Original_P1000_Palace_dormant_closed_comparator'),rod=sc.getObjectByName('Authored_inert_solid_rod_P1000_INERT_GAUGE_01'),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(x-r.x)/r.width-1,1-2*(y-r.y)/r.height),c);sc.updateMatrixWorld(true);let label=sc.children.find(o=>o.visible&&o.name.startsWith('Authored_title_'))?.name??'';let tag=label.replace('Authored_title_',''),review=['overview','front','gauge','rear'].includes(tag);return {owned:document.elementFromPoint(x,y)===cn,hit:firstHit(ray,{root:g},[h,rod,...sc.children.filter(o=>o.name.startsWith('Authored_')&&o!==rod)],review,g.getObjectByName('Visual_cover_hinge').rotation.x!==0),camera:[c.position.toArray(),c.quaternion.toArray(),c.zoom,c.projectionMatrix.elements.slice()],rect:[r.x,r.y,r.width,r.height]}};
 const take=e=>({kind:e.type,trusted:e.isTrusted,nativeTime:e.timeStamp,observedTime:performance.now(),x:e.clientX,y:e.clientY,target:e.target.id,pointerId:e.pointerId,primary:e.isPrimary,button:e.button,buttons:e.buttons,pointerType:e.pointerType,ray:qaProjectedHit(e.clientX,e.clientY),reads:qaReads,writes:qaWrites,attempts:qaAttempts,raw:qaPeek('bts.instrument.10-06.current.v1')});if(window.qaPointerStop)qaPointerStop.abort();const controller=new AbortController();window.qaPointerStop=controller;for(const kind of ['pointerdown','pointerup','pointermove','pointercancel','gotpointercapture','lostpointercapture'])document.addEventListener(kind,e=>{if(!e.isTrusted)return;const instrument=e.target.id==='instrument';if(!instrument&&!qaCaptureArmed)return;if(kind==='gotpointercapture'&&!qaCaptureArmed)return;const row=take(e);if(instrument&&kind!=='gotpointercapture')qaPointer.push(row);if(qaCaptureArmed)qaCaptureEvents.push({...row,targetNode:e.target.nodeName,currentDocument:e.currentTarget===document,targetInstrument:e.target===document.querySelector('#instrument'),sourceUUID:qaFrame.scene.getObjectByName('Original_P1000_metric_source')?.uuid??null,cameraUUID:qaFrame.camera.uuid,sceneUUID:qaFrame.scene.uuid})},{capture:true,signal:controller.signal})}""")
def pointer_canvas(p):
 old=p.locator("#instrument").get_attribute("style");vp=p.viewport_size
 p.evaluate("window.scrollTo(0,0)")
 p.locator("#instrument").evaluate("c=>c.style.cssText='position:fixed;left:120px;top:80px;width:800px;height:600px;aspect-ratio:auto;max-width:none;max-height:none;margin:0;padding:0;border:0;z-index:2147483000;box-sizing:border-box'")
 p.wait_for_function("(()=>{const c=document.querySelector('#instrument'),r=c.getBoundingClientRect();return r.width===800&&r.height===600&&c.width===800&&c.height===600})()");settle(p)
 return old,vp
def pointer_unfix(p,old):
 p.locator("#instrument").evaluate("(c,s)=>s===null?c.removeAttribute('style'):c.setAttribute('style',s)",old[0]);p.set_viewport_size(old[1]);settle(p)
def projected_target(p,name,local):
 return p.evaluate("""([n,l])=>{const c=qaFrame.camera,s=qaFrame.scene,cn=document.querySelector('#instrument'),r=cn.getBoundingClientRect(),o=s.getObjectByName(n),w=o.localToWorld(c.position.clone().set(...l)),v=w.clone().project(c),point=[r.x+(v.x+1)*r.width/2,r.y+(1-v.y)*r.height/2];return {name:n,local:l,sourceUUID:s.getObjectByName("Original_P1000_metric_source").uuid,nodeUUID:o.uuid,worldMatrix:o.matrixWorld.elements.slice(),world:w.toArray(),viewMatrix:c.matrixWorldInverse.elements.slice(),projectionMatrix:c.projectionMatrix.elements.slice(),rect:[r.x,r.y,r.width,r.height],point,ndc:v.toArray(),rows:[-.5,0,.5].flatMap(dx=>[-.5,0,.5].map(dy=>{const q=[Math.fround(point[0]+dx),Math.fround(point[1]+dy)];return {point:q,...qaProjectedHit(...q)}}))}}""",[name,local])
def source_target(p,name,local,expected_node,action,button="left",slow=False,guard_probe=False):
 b=metric_data(p);f=pointer_canvas(p)
 try:
  actual_pointer_setup(p);data=projected_target(p,name,local);save("pointer-pre-"+str(len(pointers))+".json",data)
  assert data["sourceUUID"]==body_ids(b)["root"] and data["rect"]==[120,80,800,600] and data["point"]==[120+(data["ndc"][0]+1)*400,80+(1-data["ndc"][1])*300] and all(abs(v)<1 for v in data["ndc"]) and exact_offset_points(data["rows"],data["point"],.5) and all(x["owned"] and x["hit"] and x["hit"]["sourceNode"]==expected_node and x["hit"]["action"]==action for x in data["rows"]),data
  p.mouse.move(*data["point"]);settle(p);p.evaluate("v=>{qaPointer=[];qaMotionFrames=[];qaMotionTrack=true;qaLowFps=v}",slow);old=raw(p);basecounts=counts(p);prior_hit=p.locator("#source-hit").inner_text()
  if guard_probe:native_pointer_guard(p,data["point"])
  else:p.mouse.click(*data["point"],button=button)
  before_get=counts(p);actual_all=p.evaluate("qaPointer");native=[x for x in actual_all if x["kind"] in ("pointerdown","pointerup")]
  wait(p);settle(p);after=metric_data(p);hit=p.evaluate("p1000Inspection.hit()");row=dict(name=name,local=local,expectedNode=expected_node,operation=action,button=button,projection=data,actual=native,allActual=actual_all,hit=hit,rawBefore=old,rawAfter=raw(p),countsBefore=basecounts,countsBeforeGetter=before_get,writesAfter=writes(p),before=body_ids(b),after=body_ids(after),priorHit=prior_hit,afterHit=p.locator("#source-hit").inner_text());pointers.append(row);save("pointers.json",pointers)
  execute=action is not None and button=="left";num={"left":0,"middle":1,"right":2}[button];mask={"left":1,"middle":4,"right":2}[button]
  assert len(native)==2 and native_event_times(native) and [x["kind"] for x in native]==["pointerdown","pointerup"] and all(type(x["button"]) is int and type(x["buttons"]) is int and type(x["pointerId"]) is int and x["pointerId"]>=0 and x["primary"] is True and x["trusted"] is True and all(abs(v-c)<=1 for v,c in zip([x["x"],x["y"]],data["point"])) and x["ray"]["rect"]==data["rect"] and x["trusted"] and x["target"]=="instrument" and x["pointerType"]=="mouse" and x["primary"] and x["button"]==num and x["ray"]["owned"] and x["ray"]["hit"]["sourceNode"]==expected_node and x["ray"]["hit"]["action"]==action for x in native) and native[0]["pointerId"]==native[1]["pointerId"] and native[0]["buttons"]==mask and native[1]["buttons"]==0 and row["before"]==row["after"] and (row["rawBefore"]!=row["rawAfter"])==execute and row["writesAfter"]==basecounts["writes"]+int(execute),row
  if button=="left":assert hit and hit["sourceNode"]==expected_node and hit["action"]==action,row
  else:assert before_get==basecounts and row["afterHit"]==prior_hit,row
  if guard_probe:
   proof=json.loads((out/"native-pointer-guard.json").read_text());proof.update(positive=dict(pointer=native,rawBefore=old,rawAfter=raw(p),writesBefore=basecounts["writes"],writesAfter=writes(p),captureReleased=p.evaluate("id=>!document.querySelector('#instrument').hasPointerCapture(id)",native[0]["pointerId"]),bodyBefore=body_ids(b),bodyAfter=body_ids(after)));assert proof["positive"]["captureReleased"] and proof["positive"]["writesAfter"]==basecounts["writes"]+1 and proof["positive"]["rawAfter"]!=old;save("native-pointer-guard.json",proof)
  if execute and action["type"]=="cover":motion(p,name+"-"+str(len(pointers)),b,after)
  p.evaluate("()=>{qaMotionTrack=false;qaLowFps=false;qaPointerStop.abort()}");step("trusted actual original source "+name+" "+button,operation=action,executed=execute)
 finally:pointer_unfix(p,f)
def capture_phase(p,proof,name,id=None,point=None):
 # Passive native capture/scene/raw receipt. No station getter or added draw.
 v=p.evaluate("""async ([id,point,k])=>{const c=document.querySelector('#instrument'),r=c.getBoundingClientRect(),f=qaFrame;const observedTime=performance.now(),native=qaCaptureEvents.slice(),counts={reads:qaReads,writes:qaWrites,attempts:qaAttempts},raw=qaPeek(k),authority=document.querySelector('#authority').textContent,hit=document.querySelector('#source-hit').textContent,scene=qaPassive(),camera=[f.camera.position.toArray(),f.camera.quaternion.toArray(),f.camera.zoom,f.camera.projectionMatrix.elements.slice()],sequence=qaRenderSeq,hasCapture=id===null?null:c.hasPointerCapture(id),ray=point===null?null:qaProjectedHit(...point);const held=(await navigator.locks.query()).held.filter(l=>l.name===k);return{observedTime,native,counts,raw,authority,hit,scene,camera,sequence,hasCapture,ray,held,rect:[r.x,r.y,r.width,r.height],backing:[c.width,c.height]}}""",[id,point,key])
 proof["phases"].append(dict(name=name,**v));save("native-capture-phases.json",proof);return v

def capture_event_shape(e,scene):
 # Capture targets need not be hit-tested motion targets. Preserve actual
 # native coordinates and optional native nearest-hit metadata, not a forced
 # equality to any movement; phase/source motion rays are proven separately.
 try:
  def vector(v,n):return type(v) is list and len(v)==n and all(type(x) in (int,float) and math.isfinite(x) for x in v)
  r=e["ray"];c=r["camera"];h=r["hit"]
  if not vector([e["x"],e["y"]],2) or e["targetNode"]!="CANVAS" or any(type(e[k]) is not str or not e[k] or e[k]!=scene[k] for k in ("sourceUUID","cameraUUID","sceneUUID")):return False
  if type(r["owned"]) is not bool or r["rect"]!=[120,80,800,600] or type(c) is not list or len(c)!=4 or not vector(c[0],3) or not vector(c[1],4) or not vector([c[2]],1) or c[2]<=0 or not vector(c[3],16):return False
  if h is None:return True
  return all(type(h[k]) is str and bool(h[k]) for k in ("node","sourceNode")) and vector(h["point"],3) and vector([h["distance"]],1) and h["distance"]>=0 and (h["action"] is None or h["action"] in (dict(type="cover",p=None),dict(type="check",p=None)))
 except (KeyError,TypeError,ValueError,AttributeError):return False

def exact_capture_phases(proof,q):
 # Validate the actual native event order and exact passive state receipts.
 try:
  phases=proof["phases"];names=["beforeDown","afterDown","afterMove1","beforeRelease","afterRelease","afterMove2","beforeUp","afterUp"]
  if proof["complete"] is not True or [v["name"] for v in phases]!=names:return False
  start=proof["start"];expected=[[start[0]+x,start[1]] for x in (0,1,2)]
  if proof["moves"]!=expected[1:] or q["point"]!=[start,start]:return False
  d,g,m1,l,m2,u=phases[-1]["native"];native=phases[-1]["native"];pid=d["pointerId"]
  if [x["kind"] for x in native]!=["pointerdown","gotpointercapture","pointermove","lostpointercapture","pointermove","pointerup"] or not native_event_times(native):return False
  if not all(type(x["pointerId"]) is int and x["pointerId"]==pid and pid>=0 and x["trusted"] is True and x["primary"] is True and x["pointerType"]=="mouse" and x["target"]=="instrument" and x["currentDocument"] is True and x["targetInstrument"] is True and type(x["button"]) is int and type(x["buttons"]) is int for x in native):return False
  if [d["button"],d["buttons"],m1["buttons"],m2["buttons"],u["button"],u["buttons"]]!=[0,1,1,1,0,0]:return False
  f32=lambda x:struct.unpack("<f",struct.pack("<f",x))[0]
  if [[x["x"],x["y"]] for x in (d,m1,m2,u)]!=[[f32(x),f32(y)] for x,y in [*expected,expected[-1]]]:return False
  if not all(x["ray"]["owned"] is True and x["ray"]["rect"]==[120,80,800,600] and x["ray"]["hit"]["sourceNode"]=="Cover_handle" and x["ray"]["hit"]["action"]=={"type":"cover","p":None} for x in (d,m1,m2,u)):return False
  if not (g["observedTime"]<=phases[3]["observedTime"]<=phases[4]["observedTime"]<=l["observedTime"]<=phases[6]["observedTime"]<=u["observedTime"]):return False
  if [v["hasCapture"] for v in phases]!=[None,True,True,True,False,False,False,False]:return False
  if [len(v["native"]) for v in phases]!=[0,1,3,3,3,5,5,6] or any(v["native"]!=native[:len(v["native"])] for v in phases):return False
  base=phases[0];scene=base["scene"];held=base["held"];pr=proof["projection"]
  if pr["name"]!="Cover_handle" or pr["sourceUUID"]!=scene["sourceUUID"] or pr["nodeUUID"]!=scene["coverParts"]["Cover_handle"]["uuid"] or pr["point"]!=start or pr["rect"]!=[120,80,800,600] or not exact_offset_points(pr["rows"],start,.5):return False
  if len(held)!=1 or held[0]["mode"]!="exclusive" or held[0]["name"]!="bts.instrument.10-06.current.v1" or type(held[0].get("clientId")) is not str or not held[0]["clientId"] or base["authority"]!="Exclusive writer lease" or scene["canvasHeld"] is not False or scene["canvasVisible"] is not True:return False
  if not all(capture_event_shape(e,scene) for e in native):return False
  if not all(v["scene"]==scene and v["raw"]==base["raw"]==q["rawBefore"]==q["rawAfter"] and v["authority"]==base["authority"] and v["hit"]==base["hit"]==q["beforeHit"]==q["afterHit"] and v["held"]==held and v["rect"]==[120,80,800,600] and v["backing"]==[800,600] and v["counts"]["writes"]==base["counts"]["writes"]==q["countsBefore"]["writes"]==q["countsBeforeGetter"]["writes"] and v["counts"]["attempts"]==base["counts"]["attempts"]==q["countsBefore"]["attempts"]==q["countsBeforeGetter"]["attempts"] for v in phases):return False
  if not all(v["ray"]["camera"]==v["camera"] and v["ray"]["rect"]==v["rect"] and v["ray"]["owned"] is True and v["ray"]["hit"]["sourceNode"]=="Cover_handle" and v["ray"]["hit"]["action"]=={"type":"cover","p":None} for v in phases):return False
  if not all(type(v["observedTime"]) in (int,float) and math.isfinite(v["observedTime"]) and v["observedTime"]>=0 and type(v["sequence"]) is int and v["sequence"]>=0 and type(v["counts"]["reads"]) is int and v["counts"]["reads"]>=0 for v in phases):return False
  if any(a["observedTime"]>b["observedTime"] or a["sequence"]>b["sequence"] or a["counts"]["reads"]>b["counts"]["reads"] for a,b in zip(phases,phases[1:])):return False
  if any(len(v["native"]) and v["native"][-1]["observedTime"]>v["observedTime"] for v in phases):return False
  if not all(e["raw"]==base["raw"] and e["writes"]==base["counts"]["writes"] and e["attempts"]==base["counts"]["attempts"] for e in native):return False
  plain=lambda e:{k:v for k,v in e.items() if k not in ("targetNode","currentDocument","targetInstrument","sourceUUID","cameraUUID","sceneUUID")}
  if [plain(e) for e in native if e["kind"]!="gotpointercapture"]!=q["native"]:return False
  return q["lostCapture"]["id"]==pid and q["lostCapture"]["event"]==plain(l) and q["body"]["root"]==scene["sourceUUID"] and q["body"]["cover"]==scene["cover"]["uuid"] and q["body"]["rod"]==scene["rod"]["uuid"] and scene["cover"]["angle"]==0
 except (KeyError,ValueError,TypeError,IndexError,AttributeError):return False

def negative_native_gestures(p):
 # Actual native mouse stream; a movement may genuinely change OrbitControls
 # camera, which is itself a valid retirement. No same-camera assumption.
 rows=[]
 for case in ("passive-active","active-passive","drag-return","resize-ABA","view-reset","lost-capture","mouse-pen"):
  pose(p,"overview");f=pointer_canvas(p);capture=None;pid=None
  try:
   actual_pointer_setup(p);control=projected_target(p,"Cover_handle",[0,0,0]);point=control["point"];a=[443,365];z=[446,365]
   pre_sem=p.evaluate("a=>a.map(x=>qaProjectedHit(...x))",[a,z]);assert [x["hit"]["sourceNode"] for x in pre_sem]==["Cover_smoked_main","Cover_handle"]
   if case=="passive-active":start,end=a,z
   elif case=="active-passive":start,end=z,a
   elif case=="mouse-pen":start=end=a
   else:start=end=point
   p.mouse.move(*start);settle(p);p.evaluate("qaPointer=[]");old=raw(p);bc=counts(p);hit0=p.locator("#source-hit").inner_text();seq0=p.evaluate("qaRenderSeq")
   capture=None;pid=None
   if case=="lost-capture":
    capture=dict(start=start,moves=[[start[0]+1,start[1]],[start[0]+2,start[1]]],projection=control,phases=[],complete=False)
    p.evaluate("()=>{qaCaptureEvents=[];qaCaptureArmed=true}");capture_phase(p,capture,"beforeDown",point=start)
   p.mouse.down();resizes=[];type_mismatch=None;lost_receipt=None
   if case in ("passive-active","active-passive"):p.mouse.move(*end)
   elif case=="drag-return":p.mouse.move(start[0]+12,start[1]+9);p.mouse.move(*start)
   elif case=="resize-ABA":
    for width in (840,800):
     p.locator("#instrument").evaluate("(c,w)=>c.style.width=w+'px'",width);p.wait_for_function("w=>document.querySelector('#instrument').width===w",arg=width);settle(p);resizes.append(p.evaluate("()=>{const c=document.querySelector('#instrument'),r=c.getBoundingClientRect();return{css:[r.width,r.height],backing:[c.width,c.height],projection:qaFrame.camera.projectionMatrix.elements.slice(),sequence:qaRenderSeq}}"))
   elif case=="view-reset":
    # Native keyboard on the explicit view button, not a synthetic click.
    p.locator('[data-pose="overview"]').focus();p.keyboard.press("Space");settle(p)
   elif case=="lost-capture":
    pid=p.evaluate("qaPointer.find(e=>e.kind==='pointerdown').pointerId");assert capture_phase(p,capture,"afterDown",pid,start)["hasCapture"] is True
    p.mouse.move(*capture["moves"][0]);capture_phase(p,capture,"afterMove1",pid,capture["moves"][0])
    p.wait_for_function("id=>qaCaptureEvents.some(e=>e.kind==='gotpointercapture'&&e.pointerId===id&&e.trusted&&e.primary&&e.targetInstrument&&e.pointerType==='mouse')",arg=pid)
    before=capture_phase(p,capture,"beforeRelease",pid,capture["moves"][0]);before_lost=before["hasCapture"];assert before_lost is True and any(e["kind"]=="gotpointercapture" and e["pointerId"]==pid for e in before["native"])
    p.locator("#instrument").evaluate("(c,id)=>c.releasePointerCapture(id)",pid);assert capture_phase(p,capture,"afterRelease",pid,capture["moves"][0])["hasCapture"] is False
    p.mouse.move(*capture["moves"][1]);capture_phase(p,capture,"afterMove2",pid,capture["moves"][1])
    p.wait_for_function("id=>qaCaptureEvents.some(e=>e.kind==='lostpointercapture'&&e.pointerId===id&&e.trusted&&e.primary&&e.targetInstrument&&e.pointerType==='mouse')",arg=pid)
    capture_phase(p,capture,"beforeUp",pid,capture["moves"][1])
    lost_receipt=dict(id=pid,beforeCaptured=before_lost,afterCaptured=p.evaluate("id=>document.querySelector('#instrument').hasPointerCapture(id)",pid),event=p.evaluate("id=>qaPointer.find(e=>e.kind==='lostpointercapture'&&e.pointerId===id&&e.trusted)",pid));assert lost_receipt["afterCaptured"] is False and lost_receipt["event"]["pointerType"]=="mouse" and lost_receipt["event"]["target"]=="instrument" and lost_receipt["event"]["primary"] is True and type(lost_receipt["event"]["button"]) is int and type(lost_receipt["event"]["buttons"]) is int
   elif case=="mouse-pen":
    before_type=dict(counts=counts(p),raw=raw(p),hit=p.locator("#source-hit").inner_text(),draws=p.evaluate("qaRenderSeq"))
    cdp=p.context.new_cdp_session(p);cdp.send("Input.dispatchMouseEvent",{"type":"mouseReleased","x":start[0],"y":start[1],"button":"left","buttons":0,"clickCount":1,"pointerType":"pen"});cdp.detach()
    after_type=dict(counts=counts(p),raw=raw(p),hit=p.locator("#source-hit").inner_text(),draws=p.evaluate("qaRenderSeq"))
    type_mismatch=dict(before=before_type,after=after_type,native=p.evaluate("qaPointer"));assert before_type["raw"]==after_type["raw"] and before_type["hit"]==after_type["hit"] and before_type["counts"]["writes"]==after_type["counts"]["writes"] and (before_type["draws"]!=after_type["draws"] or before_type["counts"]["reads"]==after_type["counts"]["reads"])
   pre_release=dict(counts=counts(p),draws=p.evaluate("qaRenderSeq"))
   if case!="mouse-pen":p.mouse.up()
   else:p.mouse.up() # separate genuine mouse cleanup at passive source only
   if capture is not None:capture_phase(p,capture,"afterUp",pid,capture["moves"][1]);capture["complete"]=True;save("native-capture-phases.json",capture);p.evaluate("qaCaptureArmed=false")
   ac=counts(p);after_release_draws=p.evaluate("qaRenderSeq");native=p.evaluate("qaPointer");after=metric_data(p);q=dict(name=case,typeMismatch=type_mismatch,lostCapture=lost_receipt,preRelease=pre_release,afterReleaseDraws=after_release_draws,preSemantic=pre_sem,point=[start,end],native=native,observedResizes=resizes,rawBefore=old,rawAfter=raw(p),countsBefore=bc,countsBeforeGetter=ac,beforeRender=seq0,afterRender=p.evaluate("qaRenderSeq"),beforeHit=hit0,afterHit=p.locator("#source-hit").inner_text(),body=body_ids(after));rows.append(q);save("native-gesture-negatives.json",rows)
   assert old==q["rawAfter"] and bc["writes"]==ac["writes"] and native_event_times(native) and all(e["trusted"] is True for e in native) and any(e["kind"]=="pointerdown" and e["primary"] is True for e in native),q
   down=next(e for e in native if e["kind"]=="pointerdown");end_event=next((e for e in native if e["kind"]=="pointerup" and e["pointerType"]=="mouse"),None)
   assert down["ray"]["owned"] and down["ray"]["hit"]["sourceNode"]==("Cover_smoked_main" if case in ("passive-active","mouse-pen") else "Cover_handle"),q
   if case!="mouse-pen":assert end_event is not None and end_event["pointerId"]==down["pointerId"] and (q["preRelease"]["draws"]!=q["afterReleaseDraws"] or q["preRelease"]["counts"]["reads"]==q["countsBeforeGetter"]["reads"])
   q["sameObservedCamera"]=bool(end_event and down["ray"]["camera"]==end_event["ray"]["camera"]);q["nativeDown"]=down;q["nativeMouseUp"]=end_event
   if capture is not None:assert exact_capture_phases(capture,q),capture
   if case in ("passive-active","active-passive") and q["sameObservedCamera"]:assert end_event["ray"]["hit"]["sourceNode"]==("Cover_handle" if case=="passive-active" else "Cover_smoked_main")
   if case=="resize-ABA":assert [v["css"] for v in resizes]==[[840,600],[800,600]] and [v["backing"] for v in resizes]==[[840,600],[800,600]] and resizes[0]["projection"]!=resizes[1]["projection"] and resizes[0]["sequence"]<resizes[1]["sequence"]
   if case=="drag-return":assert any(e["kind"]=="pointermove" and math.dist([e["x"],e["y"]],[down["x"],down["y"]])>5 for e in native)
   save("native-gesture-negatives.json",rows)
   if case!="mouse-pen":assert q["afterHit"]==hit0 or case=="view-reset" and q["afterHit"]=="No current source selection in this view."
   else:assert any(e["pointerType"]=="pen" and e["kind"]=="pointerup" for e in native),q
   p.evaluate("qaPointerStop.abort()")
  except BaseException as exc:
   if capture is not None:
    capture["complete"]=False;capture["failed"]=repr(exc);save("native-capture-phases.json",capture)
    try:capture_phase(p,capture,"failure",pid)
    except Exception as receipt_error:capture["failureReceiptError"]=repr(receipt_error);save("native-capture-phases.json",capture)
   raise
  finally:pointer_unfix(p,f)
 # Actual multi-contact and trusted cancel, starting on passive source. These
 # cannot commit a dry action; a primary touch selecting passive is harmless.
 pose(p,"overview");f=pointer_canvas(p)
 try:actual_pointer_setup(p);native_touch_negative(p,[443,365]);p.evaluate("qaPointerStop.abort()")
 finally:pointer_unfix(p,f)
 step("actual native semantic mismatch/observed resize ABA/drag-return/view-reset/type and touch cancel negatives")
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
 q=p.evaluate("""()=>({snapshot:p1000Inspection.snapshot(),diagnostic:p1000Inspection.diagnostic(),metrics:p1000Inspection.metrics(),receipt:p1000Inspection.receipt(),frames:p1000Inspection.frames(),project:p1000Inspection.project('Cover_handle'),writable:p1000Inspection.writable(),canExport:p1000Inspection.canExport(),canRepair:p1000Inspection.canRepair(),hit:p1000Inspection.hit(),passive:qaPassive()})""")
 assert all(q[k] is None for k in ("snapshot","diagnostic","metrics","receipt","project","hit")) and q["frames"]==[] and not q["writable"] and q["canExport"]==damaged and q["passive"]["canvasHeld"]==held
 return q
def passive_unknown(a,held=None):
 assert a["identity"]==a["custody"]==a["mark"]=="Unknown saved state" and not a["rodVisible"] and a["cover"]["angle"]==0 and not a["historyVisible"]  and a["referenceLabelVisible"] and exact_svg_visibility(a,False) and a["reportRows"]==a["journalRows"]==0 and a["rawExportDisabled"] and a["resultExportDisabled"]
 if held is not None:assert a["canvasHeld"]==held and a["canvasVisible"]!=held
def replacement_observer(p,success):
 p.evaluate("""([k,success])=>{window.qaReplacement=null;window.qaReplacementNext=null;const take=()=>({raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,sequence:qaRenderSeq,ordered:qaOrderedCallbacks,event:document.querySelector('#event').textContent,passive:qaPassive()});const ob=new MutationObserver(()=>{if(document.querySelector('#event').textContent.includes(success)){ob.disconnect();qaReplacement=take();requestAnimationFrame(()=>qaReplacementNext=take())}});ob.observe(document.querySelector('#event'),{childList:true,subtree:true,characterData:true})}""",[key,success])
def import_fixture(p,n,answer=True,kind="json",new=False):
 priorCodes=codes(p);old=None if kind=="repair" else raw(p);w=writes(p);before=p.evaluate("qaPassive()");ordered=p.evaluate("qaOrderedCallbacks");success="Damaged record repaired after explicit validation." if kind=="repair" else "New original dry gauge review started." if new else "Exact original-input dry gauge session restored after consent;"
 replacement_observer(p,success)
 if new:p.locator("#new-btn").click();decide(p,answer)
 else:upload(p,"fixture-"+n+".json",kind=kind,answer=answer)
 try:p.wait_for_function("qaReplacement!==null&&qaReplacementNext!==null")
 except Exception:save("replacement-timeout-"+n+".json",dict(event=p.locator("#event").inner_text(),raw=raw(p),counts=counts(p),passive=p.evaluate("qaPassive()"),observer=p.evaluate("()=>[qaReplacement,qaReplacementNext]")));raise
 now,later=p.evaluate("()=>[qaReplacement,qaReplacementNext]");expected=fixtures[n]["raw"];z=dict(name=n,kind=kind,new=new,prior=old,priorCodes=priorCodes,writesBefore=w,before=before,immediate=now,nextRAF=later,orderedBefore=ordered);replacements.append(z);save("replacements.json",replacements)
 assert now["raw"]==later["raw"]==raw(p)==expected and now["writes"]==later["writes"]==w+1 and now["ordered"]==later["ordered"]==ordered and now["passive"]["sourceUUID"]==later["passive"]["sourceUUID"]==before["sourceUUID"] and now["passive"]["rod"]["uuid"]==later["passive"]["rod"]["uuid"]==before["rod"]["uuid"] and now["passive"]["cover"]["uuid"]==later["passive"]["cover"]["uuid"]==before["cover"]["uuid"]
 assert all(now["passive"]["coverParts"][k]["uuid"]==later["passive"]["coverParts"][k]["uuid"]==before["coverParts"][k]["uuid"] for k in COVER_NAMES)
 assert now["passive"]["cover"]["angle"]==later["passive"]["cover"]["angle"]==(-1.35 if json.loads(expected)["state"]["settings"]["coverOpen"] else 0) and now["passive"]["rodVisible"]==later["passive"]["rodVisible"]==(json.loads(expected)["state"]["checkRevision"] is not None)
 assert p.evaluate("p1000Inspection.receipt()") is None and not p.evaluate("p1000Inspection.busy()");record(p,"replacement-"+str(len(replacements)),n);step("explicit replacement without fabricated motion "+n)
def native_touch_negative(p,point):
 # Actual Chromium input stream (CDP), not dispatchEvent or forged trust.
 old=raw(p);w=writes(p);attempts=counts(p)["attempts"];hit0=p.locator("#source-hit").inner_text();p.evaluate("""()=>{window.qaMulti=[];for(const kind of ['pointerdown','pointerup','pointercancel'])document.addEventListener(kind,e=>qaMulti.push({kind,trusted:e.isTrusted,nativeTime:e.timeStamp,observedTime:performance.now(),target:e.target.id,primary:e.isPrimary,id:e.pointerId,button:e.button,buttons:e.buttons,type:e.pointerType,x:e.clientX,y:e.clientY,ray:qaProjectedHit(e.clientX,e.clientY)}),true)}""")
 cdp=p.context.new_cdp_session(p);x,y=point
 cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":x,"y":y,"id":11},{"x":x+3,"y":y,"id":12}]})
 cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]});settle(p);rows=p.evaluate("qaMulti");q=dict(name="actual-mixed-nonprimary-pair",rows=rows,rawBefore=old,rawAfter=raw(p),writesBefore=w,writesAfter=writes(p),attemptsBefore=attempts,attemptsAfter=counts(p)["attempts"],hitBefore=hit0,hitAfter=p.locator("#source-hit").inner_text());save("touch-multipointer.json",q)
 assert exact_touch_stream(q,True),q
 p.evaluate("qaMulti=[]");hit0=p.locator("#source-hit").inner_text();cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":x+3,"y":y,"id":21}]});cdp.send("Input.dispatchTouchEvent",{"type":"touchCancel","touchPoints":[]});settle(p);z=p.evaluate("qaMulti");r=dict(name="actual-primary-cancel",rows=z,rawBefore=old,rawAfter=raw(p),writesBefore=w,writesAfter=writes(p),attemptsBefore=attempts,attemptsAfter=counts(p)["attempts"],hitBefore=hit0,hitAfter=p.locator("#source-hit").inner_text());save("touch-cancel.json",r)
 assert exact_touch_stream(r,False),r;cdp.detach();step("actual trusted mixed primary/nonprimary and canceled touch negative")
def early_state(p):
 return p.evaluate("""async k=>({raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,reads:qaReads,draws:qaRenderSeq,controller:typeof p1000Inspection,blobs:qaBlobs.length,sourceAttempts:qaSourceAttempts,sourceFetches:qaSourceFetches,body:qaSourceBody,events:qaStoreEvents,authority:document.querySelector('#authority').textContent,identity:document.querySelector('#fixture').textContent,canvas:document.querySelector('#instrument').dataset.unrecoveredGraphics,visible:getComputedStyle(document.querySelector('#instrument')).visibility==='visible',scene:qaPassive(),held:(await navigator.locks.query()).held.filter(l=>l.name===k).map(l=>({name:l.name,mode:l.mode})),lockEntered:qaLockEntered,lockPassed:qaLockPassed,fontWait:qaFontWait,fontReleased:qaFontReleased,fileWaiting:qaFileWaiting,sourceWait:qaSourceWait})""",key)
def early(p,other,kind,gate):
 label=page_labels[p];old=raw(p);assert old==fixtures["nominal"]["raw"];p.wait_for_function("qaFontWait" if gate=="font" else "qaSourceWait")
 net=ensure_station_network(p,label,want_blob=gate=="font",gate="early-"+gate,receipt_name=label+"-network.json");before=early_state(p);save(label+"-before.json",before)
 assert before["writes"]==before["attempts"]==before["draws"]==0 and before["controller"]=="undefined" and not before["held"] and before["reads"]>=2 and len(before["sourceAttempts"])==5 and all(x["reads"]>=2 and x["writes"]==0 for x in before["sourceAttempts"]) and before["blobs"]==int(gate=="font"),before
 if gate=="source":assert held_body_valid(before["body"],"held") and before["sourceFetches"]==1
 if kind=="B-A":raw_set(other,fixtures["closed"]["raw"],p)
 elif kind=="clear-A":raw_clear(other,p)
 else:raw_remove(other,p)
 p.wait_for_function("qaStoreEvents.some(e=>e.relevant&&e.trusted)");raw_set(other,old,p);p.wait_for_function("qaStoreEvents.filter(e=>e.relevant&&e.trusted).length===2");drift=early_state(p)
 if gate=="source":assert held_body_valid(drift["body"],"held")
 release_gate(p,gate,"qaFontRelease()" if gate=="font" else "qaSourceResume()");p.wait_for_function("document.querySelector('#authority').textContent.includes('Startup interrupted')")
 if gate=="source":p.wait_for_function("qaSourceBody.returned===true")
 after=early_state(p);row=dict(name=label,gate=gate,kind=kind,network=net["receiptName"],before=before,drift=drift,after=after);peers.append(row);save("peers.json",peers);shot(p,label)
 assert after["raw"]==old and after["reads"]==drift["reads"]==before["reads"] and after["writes"]==after["attempts"]==after["draws"]==0 and after["controller"]=="undefined" and after["canvas"]=="held" and after["identity"]=="Unknown saved state" and not after["held"] and after["blobs"]==before["blobs"] and after["sourceAttempts"]==before["sourceAttempts"],row
 ev=[e for e in after["events"] if e["trusted"] and e["relevant"]];assert len(ev)==2 and all(type(e[k]) in (int,float) and math.isfinite(e[k]) and e[k]>=0 for e in ev for k in ("nativeTime","observedTime")) and all(e["nativeTime"]<=e["observedTime"] for e in ev) and ev[0]["observedTime"]<=ev[1]["observedTime"] and all(e["targetWindow"] and e["currentWindow"] and e["area"]=="local" for e in ev) and ev[1]["newValue"]==list(map(ord,old)),ev
 if kind=="B-A":assert ev[0]["oldValue"]==list(map(ord,old)) and ev[0]["newValue"]==ev[1]["oldValue"]==list(map(ord,fixtures["closed"]["raw"]))
 elif kind=="clear-A":assert ev[0]["key"] is None and ev[0]["oldValue"] is None and ev[0]["newValue"] is None and ev[1]["oldValue"] is None
 else:assert ev[0]["key"]==key and ev[0]["oldValue"]==list(map(ord,old)) and ev[0]["newValue"] is None
 if gate=="source":assert held_body_valid(after["body"],"retired") and after["sourceFetches"]==1
 capture_blobs(p,"early-retired");step("actual early native "+gate+" "+kind)
def depart(p,gate):
 label=page_labels[p];preNet=ensure_station_network(p,label,want_blob=gate!="source",gate=gate,receipt_name=label+"-station-network.json");other=peer(p.context,"departure-peer-"+gate,p);before=early_state(p);old=before["raw"]
 ready={"source":before["sourceWait"] and held_body_valid(before["body"],"held") and before["blobs"]==0 and before["controller"]=="undefined" and before["draws"]==0,"font":before["fontWait"] and not before["fontReleased"] and before["controller"]=="undefined" and before["draws"]==0,"lock":before["lockEntered"]==1 and before["lockPassed"]==0 and before["controller"]=="undefined","file":before["fileWaiting"]==1 and before["controller"]=="object" and before["scene"] is not None and before["scene"]["rodVisible"] is False}[gate]
 peerBefore=dict(raw=raw(other),writes=writes(other),available=probe(other),held=other.evaluate("async k=>(await navigator.locks.query()).held.filter(l=>l.name===k).map(l=>({name:l.name,mode:l.mode}))",key))
 row=dict(gate=gate,before=before,peerBefore=peerBefore,namedReady=ready,preNetwork=preNet["receiptName"],peerNetwork="departure-peer-"+gate+"-network.json",complete=False);departures.append(row);save("departures.json",departures)
 assert ready and old==fixtures["closed" if gate=="file" else "nominal"]["raw"] and before["reads"]>=2 and before["writes"]==before["attempts"]==peerBefore["writes"]==0 and peerBefore["raw"]==old and before["held"]==peerBefore["held"] and len(before["held"])==int(gate in ("lock","file")) and peerBefore["available"]==(gate in ("source","font")),row
 # Native actual pagehide: earlier explicitly retained passive pre-navigation
 # phase, capture/later currentTarget Window receipt; only same pending promise.
 p.evaluate("""([k,gate])=>{const take=e=>({trusted:e.isTrusted,correct:e.target===window||e.target===document,currentWindow:e.currentTarget===window,persisted:e.persisted,raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,reads:qaReads,draws:qaRenderSeq,controller:typeof p1000Inspection,sourceWait:qaSourceWait,body:qaSourceBody,blobs:qaBlobs.length,fontWait:qaFontWait,lockEntered:qaLockEntered,lockPassed:qaLockPassed,fileWaiting:qaFileWaiting,canvas:document.querySelector('#instrument').dataset.unrecoveredGraphics,visible:getComputedStyle(document.querySelector('#instrument')).visibility==='visible',identity:document.querySelector('#fixture').textContent,authority:document.querySelector('#authority').textContent,scene:qaPassive(),journalRows:document.querySelector('#journal').children.length,chart:document.querySelector('#capture-status').textContent,chartHidden:document.querySelector('#interval-diagram').hasAttribute('hidden'),chartChildren:document.querySelector('#interval-diagram').childElementCount,chartDisplay:getComputedStyle(document.querySelector('#interval-diagram')).display,chartBox:(()=>{const b=document.querySelector('#interval-diagram').getBoundingClientRect();return[b.width,b.height]})(),chartText:[...document.querySelector('#interval-diagram').querySelectorAll('text')].map(x=>x.textContent),exportDisabled:document.querySelector('#export').disabled,resultDisabled:document.querySelector('#export-diagnostic').disabled});window.addEventListener('pagehide',e=>qaNativeSession.setItem('qa-depart-capture',JSON.stringify(take(e))),{capture:true,once:true});window.addEventListener('pagehide',e=>{qaNativeSession.setItem('qa-depart',JSON.stringify(take(e)));if(gate==='font')qaFontRelease();if(gate==='source')qaSourceResume();if(gate==='lock')qaLockResume();if(gate==='file')qaFileResume();queueMicrotask(()=>qaNativeSession.setItem('qa-depart-microtask',JSON.stringify(take(e))));},{once:true})}""",[key,gate])
 capture_blobs(p,"before-pagehide");nav_action=begin_action(p,"native-pagehide:"+gate,other);mark_issue(nav_action);p.goto(base+"/qa-peer.html",wait_until="domcontentloaded");end_action(nav_action,p,other,True)
 cap=p.evaluate("JSON.parse(qaNativeSession.getItem('qa-depart-capture'))");after=p.evaluate("JSON.parse(qaNativeSession.getItem('qa-depart'))");micro=p.evaluate("JSON.parse(qaNativeSession.getItem('qa-depart-microtask'))")
 row.update(nativeCapture=cap,nativeAfter=after,microtaskReceipt=micro,postRaw=raw(p),postWrites=writes(p));save("departures.json",departures)
 assert cap and after and all(x["trusted"] and x["correct"] and x["currentWindow"] and x["raw"]==old and x["writes"]==x["attempts"]==0 and x["draws"]==before["draws"] for x in (cap,after)) and after["canvas"]=="held" and not after["visible"] and after["identity"]=="Unknown saved state" and "Page departed" in after["authority"] and after["journalRows"]==0 and exact_svg_visibility(after,False) and "No recovered interval report." in after["chart"] and after["exportDisabled"] and after["resultDisabled"] and raw(p)==old,row
 if after["scene"]:passive_unknown(after["scene"],True)
 if gate=="source":assert held_body_valid(cap["body"],"held") and held_body_valid(after["body"],"held") and cap["blobs"]==after["blobs"]==0 and cap["controller"]==after["controller"]=="undefined"
 if micro:assert micro["raw"]==old and micro["writes"]==micro["attempts"]==0 and micro["canvas"]=="held" and micro["draws"]==after["draws"] and exact_svg_visibility(micro,False)
 post=collect_network(p,label,{"/qa-peer.html":"document"},label+"-post-network.json",gate,peer_only=True);nav_action["postNavigation"]=binding(p);nav_action["postNavigationMonotonicNs"]=time.monotonic_ns();save("native-preactions.json",action_receipts);lease_free(other);lease_free(p);peerAfter=dict(raw=raw(other),writes=writes(other),available=probe(other),navigationAvailable=probe(p));row.update(postNetwork=post["receiptName"],peerAfter=peerAfter,complete=True,lateContinuationClaim=False);save("departures.json",departures)
 assert peerAfter["raw"]==old and peerAfter["writes"]==0 and peerAfter["available"] and peerAfter["navigationAvailable"],row
 other.close();step("actual native pagehide "+gate)

def boot_ready_after_gate(p,label):
 wait(p);p.evaluate("document.fonts.ready");p.wait_for_function("qaBlobs.length===1&&qaBlobs[0].sha256!==null&&qaRevokes.includes(qaBlobs[0].url)");g=metric_data(p);assert g["webgl"].startswith("WebGL 2") and g["renderer"];startup.append(dict(label=label,authority=p.locator("#authority").inner_text(),webgl=g["webgl"],renderer=g["renderer"],blobs=p.evaluate("qaBlobs"),revocations=p.evaluate("qaRevokes"),attached=True));save("startup.json",startup)
def check_source_start(p,n):
 q=early_state(p);assert len(q["sourceAttempts"])==5 and len({z["url"] for z in q["sourceAttempts"]})==5 and all(z["reads"]>=2 and z["writes"]==0 for z in q["sourceAttempts"]) and q["sourceFetches"]==1 and q["blobs"]==1;save(n+"-source-start.json",q)
def archive_download(p,n):
 old=raw(p);w=writes(p);f=n+"-archive.json";name=download(p,"#archive-original",f);actual=(out/f).read_bytes();expected=(dist/"equipment/10-06/example-fit.json").read_bytes();assert actual==expected and raw(p)==old and writes(p)==w;exports.append(dict(name=n,kind="original exact archive",file=f,sha256=sha(actual),bytes=len(actual),suggested=name,rawBefore=old,rawAfter=raw(p)));save("exports.json",exports)

ROOT="Original_P1000_metric_source";HISTORY="Original_P1000_Palace_dormant_closed_comparator"
COVER_NAMES=["Cover_front_glazing","Cover_front_rail","Cover_handle","Cover_rear_rail","Cover_side_-253","Cover_side_253","Cover_smoked_main"]
ROD="Authored_inert_solid_rod_P1000_INERT_GAUGE_01"
POSES={
"overview":([.78,.60,.95],[0,.25,0],1.48,100),"front":([0,.35,1.10],[0,.23,0],1.48,100),"gauge":([.18,.37,.34],[0,.167,.043],.29,25),"rear":([.66,.55,-1.02],[0,.25,0],1.48,100),"fascia":([0,.17,.90],[0,.095,.165],.62,25),"donor":([.78,.60,.95],[0,.25,0],1.48,100),"archivedFront":([0,.35,1.10],[0,.23,0],1.48,100),"archivedThree":([.78,.60,.95],[0,.25,0],1.48,100)}
def body_ids(m):
 s=m["source"]["groups"];return dict(root=m["sourceRoot"]["uuid"],cover=s["cover"]["uuid"],handle=s["handle"]["uuid"],rail=s["rail"]["uuid"],bands=[x["uuid"] for x in s["bands"]],rod=s["rod"]["uuid"],history=m["historical"]["body"]["uuid"])
def diagnostic(p):return p.evaluate("p1000Inspection.diagnostic()")
def exact_interval(d,s):
 r=d["record"];assert d["schema"]=="bts.p1000.runtime-dry-geometry.v1" and d["reviewRevision"]==s["revision"] and d["checkRequestRevision"]==s["checkRevision"] and d["settings"]==s["settings"] and not any(d["flags"].values()) and d["archiveDefaultExact"] is True and d["error"] is None and (r is None)==(s["checkRevision"] is None)
 if r:
  c=s["settings"];g=r["geometry"];ends=[c["centerMm"]-c["lengthMm"]/2,c["centerMm"]+c["lengthMm"]/2];bands=[[-55,-41],[41,55]];overlap=[max(0,min(b,ends[1])-max(a,ends[0])) for a,b in bands];diam=7-c["diameterMm"]
  assert r["schema"]=="bts.inert-gauge-fit.v1" and r["source"]=="simulated" and r["sampleId"]=="P1000-INERT-GAUGE-01" and r["instrumentId"]=="10-06" and r["state"]=="non-operational-visualization" and r["units"]=="mm" and r["revision"]==1+s["checkCount"] and r["coverOpen"] is True
  assert g==dict(rodLengthMm=c["lengthMm"],rodDiameterMm=c["diameterMm"],rodCenterMm=c["centerMm"],rodIntervalMm=ends,bandIntervalsMm=bands,overlapMm=overlap,minOverlapMm=8,gaugeDiameterMm=7,diametricalMarginMm=diam,fits=diam>=0 and all(x>=8 for x in overlap))
 return r
def record(p,n,fixture=None,expect_capture=None):
 e=snapshot(p);assert e and e["id"]=="10-06.P1000.DRY.GEOMETRY";s=e["state"];d=diagnostic(p);rawtext=raw(p);encoded=p.evaluate("JSON.stringify(p1000Inspection.snapshot())");m=metric_data(p)
 if rawtext is not None:assert encoded==rawtext
 if fixture:assert encoded==fixtures[fixture]["raw"]
 if expect_capture is not None:assert bool(d["record"])==expect_capture
 r=exact_interval(d,s);g=m["source"]["groups"];review=m["camera"]["pose"] in ("overview","front","rear","gauge");assert g["angle"]==(-1.35 if s["settings"]["coverOpen"] and review else 0) and g["rod"]["visible"]==bool(r and review)
 if r and review:
  c=s["settings"];assert all(abs(a-b)<1e-8 for a,b in zip(g["rod"]["local"],[c["centerMm"]*.001,.1707,.042])) and g["rodScale"]==[c["diameterMm"]*.0005,c["lengthMm"]*.001,c["diameterMm"]*.0005] and g["rod"]["bounds"][0][1]>m["source"]["bandBounds"][0][1][1]
 else:assert g["rodScale"] is None and set(g["rod"])=={"name","uuid","visible"}
 q=dict(name=n,raw=encoded,savedRaw=rawtext,fixture=fixture,writes=writes(p),state=s,diagnosticFile=n+"-diagnostic.json",source=body_ids(m),capture=bool(r),geometry=g,pose=m["camera"]["pose"]);raw_rows.append(q);save(q["diagnosticFile"],d);save("browser-raw-rows.json",raw_rows)
 step("current exact fictional interval journal "+n,revision=s["revision"],capture=bool(r));return d
def chart_clip(a,b):
 if a!=b or a["dpr"]!=1 or a["visualScale"]!=1 or a["pageOffset"]!=a["scroll"]:return None
 x,y,w,h=a["rect"];sx,sy=a["scroll"]
 if not all(math.isfinite(v) for v in (x,y,w,h,sx,sy)) or w<=0 or h<=0:return None
 return [math.floor(x+sx),math.floor(y+sy),math.ceil(x+sx+w),math.ceil(y+sy+h)]
def diagram_proof(p,n):
 d=diagnostic(p);g=d["record"]["geometry"];old=raw(p);w=writes(p);p.locator("#interval-diagram").scroll_into_view_if_needed();settle(p)
 capture="""()=>{const s=document.querySelector('#interval-diagram'),b=s.getBoundingClientRect();return {rect:[b.x,b.y,b.width,b.height],scroll:[scrollX,scrollY],pageOffset:[visualViewport.pageLeft,visualViewport.pageTop],visualScale:visualViewport.scale,dpr:devicePixelRatio}}"""
 before=p.evaluate(capture);q=p.evaluate("""()=>{const s=document.querySelector('#interval-diagram'),v=s.viewBox.baseVal,r=s.getBoundingClientRect(),m=s.getScreenCTM(),text=[...s.querySelectorAll('text')].map(o=>{const b=o.getBBox(),c=o.getBoundingClientRect(),style=getComputedStyle(o);return {text:o.textContent,cls:o.getAttribute('class'),font:style.fontSize,weight:style.fontWeight,family:style.fontFamily,fill:style.fill,x:Number(o.getAttribute('x')),y:Number(o.getAttribute('y')),anchor:style.textAnchor,local:[b.x,b.y,b.width,b.height],screen:[c.x,c.y,c.width,c.height]}}),rectangles=[...s.querySelectorAll('rect')].map(o=>({cls:o.getAttribute('class'),x:Number(o.getAttribute('x')),y:Number(o.getAttribute('y')),width:Number(o.getAttribute('width')),height:Number(o.getAttribute('height'))}));return {view:[v.x,v.y,v.width,v.height],matrix:[m.a,m.b,m.c,m.d,m.e,m.f],rect:[r.x,r.y,r.width,r.height],text,rectangles,theme:document.documentElement.dataset.theme,aria:s.getAttribute('aria-label')}}""")
 png=shot(p,n+"-diagram","#interval-diagram");after=p.evaluate(capture);edges=chart_clip(before,after)
 q.update(name=n,rawBefore=old,rawAfter=raw(p),writesBefore=w,writesAfter=writes(p),captureBefore=before,captureAfter=after,absoluteClipEdges=edges,png=png,geometry=g,revision=d["checkRequestRevision"]);charts.append(q);save("charts.json",charts)
 assert old==q["rawAfter"] and w==q["writesAfter"] and q["rect"]==before["rect"] and edges and [edges[2]-edges[0],edges[3]-edges[1]]==[png["width"],png["height"]] and q["view"][0:2]==[0,0] and q["view"][3]==205 and "not physical contact" in q["aria"]
 W=q["view"][2];x=lambda v:28+(v+90)/180*(W-46)
 rect=lambda a,b,y,h,cls:dict(cls=cls,x=x(a),y=y,width=x(b)-x(a),height=h)
 a,b=g["rodIntervalMm"];expected=[rect(a,b,49,22,"diagram-rod" if g["fits"] else "diagram-rod-fail")]+[rect(c,f,96,26,"diagram-band") for c,f in g["bandIntervalsMm"]]+[rect(max(c,a),min(f,b),145,23,"diagram-overlap") for c,f in g["bandIntervalsMm"] if min(f,b)>max(c,a)]
 assert len(q["rectangles"])==len(expected) and all(v["cls"]==e["cls"] and all(abs(v[k]-e[k])<1e-8 for k in ("x","y","width","height")) for v,e in zip(q["rectangles"],expected))
 texts=q["text"];assert [v["text"] for v in texts]==["Dry interval geometry","mm","−80","−40","0","40","80","Solid drawing","Fictional bands","Interval overlap"] and [v["x"] for v in texts[2:7]]==[x(k) for k in (-80,-40,0,40,80)]
 failures=[];im=check_image(out/(png["name"]+".png"))
 for idx,v in enumerate(texts):
  x0,y0,w0,h0=v["screen"];sx,sy=before["scroll"];box=[math.floor(x0+sx-edges[0]),math.floor(y0+sy-edges[1]),math.ceil(x0+w0+sx-edges[0]),math.ceil(y0+h0+sy-edges[1])];v["inkBox"]=box
  if not (0<=box[0]<box[2]<=im.width and 0<=box[1]<box[3]<=im.height and v["font"]=="14px" and v["weight"]==("700" if 2<=idx<=6 else "400")):failures.append([v["text"],"bounds or native font"]);continue
  rgb=[int(a) for a in __import__("re").findall(r"\d+",v["fill"])[:3]];crop=im.crop(box);hits=[(i,j) for j in range(crop.height) for i in range(crop.width) if max(abs(a-b) for a,b in zip(crop.getpixel((i,j)),rgb))<=30];v["inkCount"]=len(hits);v["inkHeight"]=max((j for i,j in hits),default=-1)-min((j for i,j in hits),default=0)+1
  if v["inkHeight"]<7:failures.append([v["text"],"native ink"])
 for r in (texts[:2],texts[2:7]):
  if not all(a["screen"][0]+a["screen"][2]<b["screen"][0] for a,b in zip(r,r[1:])):failures.append(["title/unit or signed ticks","overlap"])
 q["visualFailures"]=failures;save("charts.json",charts);save(n+"-diagram.json",q)
 if failures:visual_failures.append(dict(metric=n,node="native interval diagram",failed=failures,fullPNG=png["name"]+".png",fullSHA=png["sha256"]));save("visual-failures.json",visual_failures)
 step("native exact interval diagram "+n)
def check_image(path):
 with Image.open(path) as im:return im.convert("RGB")
def motion(p,label,b,a):
 receipt=p.evaluate("p1000Inspection.receipt()");actual=p.evaluate("qaMotionFrames");controlled=p.evaluate("qaLowFps");gaps=[y["time"]-x["time"] for x,y in zip(actual,actual[1:])]
 z=dict(name=label,receipt=receipt,nativeDraws=actual,before=body_ids(b),after=body_ids(a),controlled=controlled,gaps=gaps);motions.append(z);save("motions.json",motions)
 assert receipt and receipt["operation"]=="cover" and receipt["notPhysicalTiming"] and receipt["physicalClearance"] is False and receipt["actualOperation"] is False and receipt["authoredVisualMotion"] is True and z["before"]==z["after"] and all(y["seq"]==x["seq"]+1 for x,y in zip(actual,actual[1:])) and all(t>=0 for t in gaps)
 if controlled:assert gaps and max(gaps)>=100
 path=receipt["path"];assert path in ([0,-1.35],[-1.35,0]);frames=receipt["frames"];assert [x["phase"] for x in frames]==[0,1] and [x["parts"]["angle"] for x in frames]==path
 matched=[];search=-1
 for v in path:
  for i in range(search+1,len(actual)):
   if abs(actual[i]["cover"]["angle"]-v)<1e-9:search=i;matched.append(actual[i]);break
  else:raise AssertionError(("Missing native documentary cover endpoint",v))
 assert any(-1.35<x["cover"]["angle"]<0 for x in actual)
 for item in actual:
  assert item["cover"]["uuid"]==z["before"]["cover"] and item["rod"]["uuid"]==z["before"]["rod"] and item["passiveParts"]==actual[0]["passiveParts"] and all(item["coverParts"][k]["uuid"]==actual[0]["coverParts"][k]["uuid"] for k in COVER_NAMES)
 z["matched"]=matched;save("motions.json",motions);step("actual ordered authored visual cover "+label)
def native_source_headers(h):
 if not h:return False
 z=dict(h["headers"])
 return h["url"]==base+SOLVER_PATH and h["status"]==200 and h["ok"] is True and h["type"]=="basic" and h["redirected"] is False and h["cache"]=="no-store, max-age=0" and h["contentType"]==MIMES[SOLVER_PATH] and h["contentEncoding"] is None and h["contentLength"]==str(SOLVER_BYTES) and h["location"] is None and all(h[k]==z.get(v) for k,v in (("cache","cache-control"),("contentType","content-type"),("contentEncoding","content-encoding"),("contentLength","content-length"),("location","location")))
def held_body_valid(h,stage):
 if not h:return False
 common=(native_source_headers(h) and native_source_headers(h["afterNativeHeaders"]) and h["headers"]==h["afterNativeHeaders"]["headers"] and h["url"]==base+"/equipment/10-06/dry-gauges.mjs" and h["status"]==200 and h["cache"]=="no-store, max-age=0" and h["nativeResponse"] is True and h["nativeMethod"] is True and h["prototypeUnchanged"] is True and h["returnedSameResponse"] is True and h["invocations"]==1 and h["receiverSame"] is True and h["argsLength"]==0 and h["bodyUsedBefore"] is False and h["bodyUsedAfter"] is True and h["nativeCompleted"] is True and h["nativeArrayBuffer"] is True and h["bytes"]==1877 and h["sha256"]=="305b5493f9c0572dd385dce2d3a526b02a4eb1d9984ccb3ace0317cd1b1859fb")
 held=(h["releaseRequested"] is False and h["returned"] is False and h["returnedSameBuffer"] is False and h["appDigestCalls"]==0 and h["appDigestSameBuffer"] is False and h["appDigestAfterRelease"] is False and h["appDigestAlgorithm"] is None)
 released=(h["releaseRequested"] is True and h["returned"] is True and h["returnedSameBuffer"] is True and h["appDigestCalls"]==1 and h["appDigestSameBuffer"] is True and h["appDigestAfterRelease"] is True and h["appDigestAlgorithm"]=="SHA-256")
 optional=(h["releaseRequested"] is True and h["returnedSameBuffer"]==h["returned"] and (released or h["appDigestCalls"]==0 and h["appDigestSameBuffer"] is False and h["appDigestAfterRelease"] is False and h["appDigestAlgorithm"] is None))
 retired=h["releaseRequested"] is True and h["returned"] is True and h["returnedSameBuffer"] is True and h["appDigestCalls"]==0 and h["appDigestSameBuffer"] is False and h["appDigestAfterRelease"] is False and h["appDigestAlgorithm"] is None
 return common and {"held":held,"released":released,"optional":optional,"retired":retired}[stage]

def exact_poison(q):
 try:
  orig=(dist/SOLVER_PATH.lstrip("/")).read_bytes();expect=bytes([orig[0]^1])+orig[1:];v=q["native"];actual=base64.b64decode(v["base64"],validate=True)
  return native_source_headers(q) and q["ordinal"]==1 and q["poisoned"] is True and len(orig)==len(actual)==v["bytes"]==SOLVER_BYTES and sha(orig)==SOLVER_SHA and actual==expect and v["sha256"]==q["appDigestResult"]==sha(expect) and v["nativeResponse"] is True and v["nativeMethod"] is True and v["receiverSame"] is True and v["bodyUsedBefore"] is False and v["bodyUsedAfter"] is True and v["nativeArrayBuffer"] is True and v["returnedSameBuffer"] is True and v["invocations"]==1 and v["argsLength"]==0 and q["appDigestCalls"]==1 and q["appDigestSameBuffer"] is True and q["appDigestAlgorithm"]=="SHA-256"
 except (ValueError,TypeError,KeyError,IndexError):return False

def run(browser):
 c=ctx(browser,touch=True,stored=fixtures["initial"]["raw"]);p=page_new(c,"desktop")
 check_source_start(p,"desktop");record(p,"initial","initial",False);archive_download(p,"initial");viewport(p,"desktop-initial")
 negative_native_gestures(p);pose(p,"overview")
 invalid=[]
 for text in ("17","-17",""):
  el=p.locator('[data-setting="centerMm"]');old=raw(p);w=writes(p);el.fill(text);el.press("Tab");wait(p);q=dict(input=text,rawBefore=old,rawAfter=raw(p),writesBefore=w,writesAfter=writes(p),restored=el.input_value(),event=p.locator("#event").inner_text());invalid.append(q);save("native-invalid-input.json",invalid);assert q["rawBefore"]==q["rawAfter"] and q["writesBefore"]==q["writesAfter"] and q["restored"]=="0"
 step("trusted out-of-bounds and empty fictional drawing input refused")
 cover={"type":"cover","p":None};check={"type":"check","p":None}
 source_target(p,"Cover_handle",[0,0,0],"Cover_handle",cover,button="right")
 source_target(p,"Cover_handle",[0,0,0],"Cover_handle",cover,button="middle")
 source_target(p,"Dry_band_left",[0,.0015,.010],"Cover_front_glazing",None)
 source_target(p,"Cover_handle",[0,0,0],"Cover_handle",cover,slow=True,guard_probe=True);record(p,"opened-source","open",False)
 pose(p,"gauge");source_target(p,"Dry_band_left",[0,.0015,.010],"Dry_band_left",check);d=record(p,"nominal","nominal",True);assert d["record"]["geometry"]["overlapMm"]==[14,14] and d["record"]["geometry"]["diametricalMarginMm"]==1
 assert p.locator("#import-btn").is_disabled() and p.locator("#new-btn").is_disabled()
 diagram_proof(p,"nominal-dark");theme(p,"light");diagram_proof(p,"nominal-light")
 archive_download(p,"nominal");n="runtime-diagnostic.json";name=download(p,"#export-diagnostic",n);obj=json.loads((out/n).read_text());assert obj["schema"]=="bts.p1000.runtime-dry-geometry.v1" and obj["canonicalInput"]==raw(p) and obj["producer"]["userAgent"] and obj["record"]==diagnostic(p)["record"] and not any(obj["flags"].values());exports.append(dict(kind="runtime diagnostic",file=n,sha256=sha((out/n).read_bytes()),bytes=(out/n).stat().st_size,suggested=name));save("exports.json",exports)
 name=download(p,"#export","portable-input.json");assert (out/"portable-input.json").read_text()==fixtures["nominal"]["raw"];exports.append(dict(kind="canonical input",file="portable-input.json",sha256=sha((out/"portable-input.json").read_bytes()),suggested=name))
 for t in ("dark","light"):
  theme(p,t)
  for n in POSES:metric(p,n,t,"nominal")
 pose(p,"gauge");source_target(p,"Dry_band_right",[0,.0015,.010],"Dry_band_right",check);record(p,"right-band-repeat",expect_capture=True)
 pose(p,"overview");source_target(p,"Cover_front_rail",[.18,.009,.006],"Cover_front_rail",cover);record(p,"closed-source",expect_capture=False)
 for t in ("dark","light"):
  theme(p,t);metric(p,"overview",t,"closed")
 pose(p,"fascia");source_target(p,"Static_dial",[0,0,0],"Static_dial",None);pose(p,"donor");source_target(p,"Cover_handle",[0,0,0],"Cover_handle",None);pose(p,"overview")
 w=writes(p);remain=raw(p)
 upload(p,"fixture-nominal.json",answer=False);assert raw(p)==remain and writes(p)==w
 upload(p,"fixture-nominal.json",answer="escape");assert raw(p)==remain and writes(p)==w
 upload(p,"fixture-nominal.json",synthetic=True);settle(p);assert not p.locator("#replacement-consent").is_visible() and writes(p)==w and raw(p)==remain
 import_fixture(p,"initial",new=True);edit(p,"lengthMm",100);edit(p,"centerMm",12);ui_action(p,"#cover-btn");ui_action(p,"#check-btn");d=record(p,"shifted","shifted",True);assert d["record"]["geometry"]["overlapMm"]==[0,14] and not d["record"]["geometry"]["fits"];diagram_proof(p,"shifted-light")
 ui_action(p,"#cover-btn");import_fixture(p,"oversize",answer="keyboard");diagram_proof(p,"oversize-light");assert diagnostic(p)["record"]["geometry"]["diametricalMarginMm"]==-1;ui_action(p,"#cover-btn")
 for fixture in ("left","right","long","fractional","edited","rechecked"):
  import_fixture(p,fixture);ui_action(p,"#cover-btn")
 import_fixture(p,"cap");assert p.locator("#check-btn").is_disabled() and p.locator("#cover-btn").is_enabled() and p.locator("#new-btn").is_disabled();ui_action(p,"#cover-btn");record(p,"cap-terminal",expect_capture=False);assert state(p)["revision"]==128 and p.locator("#new-btn").is_enabled()
 import_fixture(p,"initial",new=True);import_fixture(p,"nominal")
 # Genuine browser reload, exact same saved canonical input, separate new document
 # source lifecycle and one original Blob in each actual document.
 old=raw(p);capture_blobs(p,"pre-reload");reload_action=begin_action(p,"native-reload");mark_issue(reload_action);p.reload(wait_until="domcontentloaded");end_action(reload_action,p,navigated=True);boot_ready_after_gate(p,"desktop-reload");collect_network(p,"desktop",DEPARTURE_ROUTES,"desktop-reload-network.json","real-reload",want_blob=True,ordinal=2);reload_action["postNavigation"]=binding(p);reload_action["postNavigationMonotonicNs"]=time.monotonic_ns();save("native-preactions.json",action_receipts);assert raw(p)==old and writes(p)==0;record(p,"actual-reload","nominal",True);capture_blobs(p,"post-reload")
 # Native shared actual writer + read-only theme callbacks, then actual peer
 # drift controlled after original callback queued and before own getter.
 theme_callback(p,"light" if p.locator("html").get_attribute("data-theme")=="dark" else "dark");reader_action=begin_action(p,"competing-reader-navigate");mark_issue(reader_action);reader=page_new(c,"reader");end_action(reader_action,p);reader_action["peerReturned"]=binding(reader);reader_action["peerReturnedRaw"]=codes(reader);reader_action["peerReturnedMonotonicNs"]=time.monotonic_ns();save("native-preactions.json",action_receipts);assert reader_action["peerReturnedRaw"]==reader_action["sourceAfter"] and not reader.evaluate("p1000Inspection.writable()");record(reader,"reader","nominal",True);theme_callback(reader,"light" if reader.locator("html").get_attribute("data-theme")=="dark" else "dark",True);close_station(reader)
 other=peer(c,"shared-peer",p);stale_callback(p,other,fixtures["closed"]["raw"]);capture_blobs(p,"stale");other.close();p.close();c.close()
 # Native actual diagram and strict viewport in both themes, separate current document.
 c=ctx(browser,viewport={"width":390,"height":844},stored=fixtures["nominal"]["raw"]);p=page_new(c,"narrow");record(p,"narrow","nominal",True);viewport(p,"narrow-dark");diagram_proof(p,"narrow-dark");theme(p,"light");viewport(p,"narrow-light");diagram_proof(p,"narrow-light");before320=(raw(p),writes(p),binding(p));p.set_viewport_size({"width":320,"height":844});theme(p,"dark");viewport(p,"narrow320-dark");diagram_proof(p,"narrow320-dark");theme(p,"light");viewport(p,"narrow320-light");diagram_proof(p,"narrow320-light");after320=(raw(p),writes(p),binding(p));assert before320==after320;save("narrow320-same-document.json",dict(before=before320,after=after320));close_station(p);c.close()
 # Native context controlled genuine loss/restore, synthetic negatives, raw and
 # original mesh identity; then actual peer clear while graphics lost.
 c=ctx(browser,stored=fixtures["nominal"]["raw"]);p=page_new(c,"gl");other=peer(c,"gl-peer",p);before=metric_data(p);q=early_state(p)
 p.evaluate("""()=>{const c=document.querySelector('#instrument');for(const t of ['webglcontextlost','webglcontextrestored'])c.dispatchEvent(new Event(t,{bubbles:true,cancelable:true}))}""");settle(p);assert p.evaluate("p1000Inspection.writable()") and raw(p)==q["raw"] and writes(p)==0
 loss(p);assert not p.evaluate("p1000Inspection.writable()") and raw(p)==q["raw"];restore(p);assert body_ids(metric_data(p))==body_ids(before);record(p,"gl-restored","nominal",True);contexts.append(dict(name="native genuine loss/restore",before=q,after=early_state(p),events=p.evaluate("qaGL"),body=body_ids(before)));save("contexts.json",contexts);assert exact_svg_visibility(contexts[-1]["before"]["scene"],True) and exact_svg_visibility(contexts[-1]["after"]["scene"],True)
 loss(p);raw_clear(other,p);p.wait_for_function("qaStoreEvents.some(x=>x.relevant&&x.key===null&&x.trusted)");lease_free(p);a=early_state(p);passive_unknown(a["scene"],True);assert raw(p) is None and writes(p)==0;shot(p,"gl-clear-hidden-before-restore");z=unknown(p);restore(p,False);after=early_state(p);passive_unknown(after["scene"]);assert after["raw"] is None and after["writes"]==0 and not after["held"];contexts.append(dict(name="native loss plus peer clear",before=a,after=after,firstGetter=z,events=p.evaluate("qaGL")));save("contexts.json",contexts);close_station(p);other.close();c.close()
 # Native storage healthy explicit neutral refresh and stale consent refusal.
 c=ctx(browser,stored=fixtures["closed"]["raw"]);p=page_new(c,"stale-consent");other=peer(c,"stale-consent-peer",p);upload(p,"fixture-nominal.json");wait_consent(p);p.evaluate("qaSuppress=true");raw_set(other,fixtures["shifted"]["raw"],p);p.wait_for_function("qaStoreEvents.some(x=>x.suppressed&&x.relevant)");pre=early_state(p);action_call(p,"held-release:stale-consent",lambda:decide(p,True));lease_free(p);a=early_state(p);passive_unknown(a["scene"]);assert a["raw"]==fixtures["shifted"]["raw"] and a["writes"]==a["attempts"]==0 and not a["held"];assert a["draws"]==pre["draws"]+int(not a["scene"]["canvasHeld"]) and a["scene"]["sourceVisible"];shot(p,"stale-consent-before-getter");z=unknown(p,held=a["scene"]["canvasHeld"]);peers.append(dict(name="stale-consent",before=pre,after=a,firstGetter=z));save("peers.json",peers);close_station(p);other.close();c.close()
 # Exact live raw getter with actual delayed peer notification, and active read denial.
 c=ctx(browser,stored=fixtures["nominal"]["raw"]);p=page_new(c,"stale-getter");other=peer(c,"stale-getter-peer",p);p.evaluate("qaSuppress=true");pre=early_state(p);raw_set(other,fixtures["closed"]["raw"],p);p.wait_for_function("qaStoreEvents.some(x=>x.suppressed&&x.relevant)");drift=early_state(p);assert drift["scene"]["rodVisible"] and drift["raw"]==fixtures["closed"]["raw"] and drift["draws"]==pre["draws"];retire_result,_=action_call(p,"retire:live-getter",lambda:p.evaluate("p1000Inspection.metrics()"));assert retire_result is None;lease_free(p);a=early_state(p);passive_unknown(a["scene"],True);assert a["draws"]==drift["draws"] and a["writes"]==a["attempts"]==0 and a["raw"]==drift["raw"] and not a["held"];peers.append(dict(name="getter-before-notification",before=pre,drift=drift,after=a,firstGetter=unknown(p)));save("peers.json",peers);shot(p,"getter-stale-held");close_station(p);other.close();c.close()
 c=ctx(browser,stored=fixtures["nominal"]["raw"]);p=page_new(c,"active-denied");pre=early_state(p);p.evaluate("qaDeny=true");assert p.evaluate("p1000Inspection.snapshot()") is None;lease_free(p);a=early_state(p);passive_unknown(a["scene"],True);assert a["raw"]==pre["raw"] and a["writes"]==a["attempts"]==0 and a["draws"]==pre["draws"];peers.append(dict(name="active-denied",before=pre,after=a,firstGetter=unknown(p)));save("peers.json",peers);close_station(p);c.close()
 # Captured native storage identity remains authoritative even if later global
 # accessor fails: trusted session-area and synthetic own events are inert;
 # genuine actual local-area event invalidates before public getter.
 c=ctx(browser,stored=fixtures["nominal"]["raw"]);p=page_new(c,"area-identities");other=peer(c,"area-identities-peer",p);_,iframe_action=action_call(p,"native-iframe-peer-insert",lambda:p.evaluate("()=>{let f=document.createElement('iframe');f.id='qa-frame';f.src='/qa-peer.html';document.body.append(f)}"));p.locator("#qa-frame").wait_for();p.wait_for_function("document.querySelector('#qa-frame').contentDocument?.title==='QA independent origin peer'");frame_receipt=collect_network(p,"area-identities",{"/qa-peer.html":"document"},"area-identities-frame-network.json","native-session-frame",peer_only=True);iframe_action["peerReturned"]=binding(p,frame_receipt["documentKey"]);iframe_action["peerReturnedRaw"]=codes(p);iframe_action["peerReturnedMonotonicNs"]=time.monotonic_ns();save("native-preactions.json",action_receipts)
 p.evaluate("qaDenyAccessor=true");before=early_state(p);denials=p.evaluate("qaDenialReads");action_call(p,"peer-session-area",lambda:p.frame_locator("#qa-frame").locator("body").evaluate("(_e,k)=>qaNativeSession.setItem(k,'session-only')",key),p,frame_receipt["documentKey"]);p.wait_for_function("qaStoreEvents.some(x=>x.trusted&&x.area==='session')");p.evaluate("k=>window.dispatchEvent(new StorageEvent('storage',{key:k,storageArea:qaNativeLocal,newValue:'synthetic'}))",key);settle(p);inert=early_state(p);assert inert["raw"]==before["raw"] and inert["scene"]["rodVisible"] and inert["held"]==before["held"] and p.evaluate("qaDenialReads")==denials and not any(x["relevant"] for x in inert["events"])
 raw_set(other,fixtures["closed"]["raw"],p);p.wait_for_function("qaStoreEvents.some(x=>x.trusted&&x.relevant&&x.area==='local')");lease_free(p);a=early_state(p);passive_unknown(a["scene"]);assert a["raw"]==fixtures["closed"]["raw"] and a["writes"]==a["attempts"]==0 and not a["held"] and p.evaluate("qaDenialReads")==denials;assert a["draws"]==inert["draws"]+int(not a["scene"]["canvasHeld"]) and a["scene"]["sourceVisible"];shot(p,"captured-area-before-getter");peers.append(dict(name="captured-area",before=before,inert=inert,after=a,firstGetter=unknown(p,held=a["scene"]["canvasHeld"]),denials=denials));save("peers.json",peers);capture_blobs(p,"captured-area");other.close();p.close();c.close()
 # Native selected file read held while actual peer changes record. A stale
 # validated token never presents replacement consent or writes current bytes.
 c=ctx(browser,stored=fixtures["closed"]["raw"],file_hold=True);p=page_new(c,"stale-file");other=peer(c,"stale-file-peer",p);upload(p,"fixture-nominal.json");p.wait_for_function("qaFileWaiting===1&&typeof qaFileResume==='function'");p.evaluate("qaSuppress=true");before=early_state(p);raw_set(other,fixtures["shifted"]["raw"],p);p.wait_for_function("qaStoreEvents.some(x=>x.suppressed&&x.relevant)");release_gate(p,"file","qaFileResume()");lease_free(p);a=early_state(p);passive_unknown(a["scene"]);assert a["raw"]==fixtures["shifted"]["raw"] and a["writes"]==a["attempts"]==0 and not p.locator("#replacement-consent").is_visible();peers.append(dict(name="stale-file",before=before,after=a,firstGetter=unknown(p,held=a["scene"]["canvasHeld"])));save("peers.json",peers);close_station(p);other.close();c.close()
 # Quota failure cannot fabricate new input or source paint.
 c=ctx(browser,stored=fixtures["nominal"]["raw"]);p=page_new(c,"quota");p.evaluate("qaQuota=true");p.locator("#cover-btn").click();lease_free(p);a=early_state(p);passive_unknown(a["scene"],True);assert a["raw"]==fixtures["nominal"]["raw"] and a["writes"]==0 and a["attempts"]==1;shot(p,"quota-before-getter");peers.append(dict(name="quota-refusal",after=a,firstGetter=unknown(p)));save("peers.json",peers);close_station(p);c.close()
 # Actual corrupt UTF16 exact code units without sending surrogate strings
 # through the driver; deliberate verified native chooser repair.
 c=ctx(browser);other=peer(c,"corrupt-seed");units=[98,97,100,0xd800,0,0xdc00,0xffff];_,seed_action=action_call(other,"peer-seed-malformed",lambda:other.evaluate("([k,u])=>qaExternalSet(k,String.fromCharCode(...u))",[key,units]));assert codes(other)==units and seed_action["sourceAfter"]==units
 p=page_new(c,"corrupt",ready=False);p.wait_for_function("typeof p1000Inspection==='object'&&p1000Inspection.canRepair()");p.evaluate("document.fonts.ready");ensure_station_network(p,"corrupt");assert codes(p)==units and p.evaluate("p1000Inspection.canExport()");n="damaged.utf16le.bin";download(p,"#export",n);assert (out/n).read_bytes()==struct.pack("<"+"H"*len(units),*units);files.append(dict(name="malformed-numeric-units",units=units,file=n,bytes=(out/n).stat().st_size,sha256=sha((out/n).read_bytes())));save("native-files.json",files)
 import_fixture(p,"nominal",kind="repair");assert raw(p)==fixtures["nominal"]["raw"];close_station(p);other.close();c.close()
 # Exact initial native storage denial: source assets never requested, no
 # source digest/Blob/renderer/lease, even when a prior saved raw exists.
 noSource={k:v for k,v in DEPARTURE_ROUTES.items() if v!="fetch"}
 for label,options in (("denied-read",{"deny":True}),("denied-accessor",{"deny_accessor":True})):
  c=ctx(browser,stored=fixtures["nominal"]["raw"],**options);p=page_new(c,label,ready=False);p.wait_for_function("document.querySelector('#authority').textContent.includes('Storage read refused before startup')");p.evaluate("document.fonts.ready");ensure_station_network(p,label,expected=noSource,want_blob=False);a=early_state(p)
  assert a["raw"]==fixtures["nominal"]["raw"] and a["sourceAttempts"]==[] and a["sourceFetches"]==0 and a["blobs"]==a["draws"]==a["writes"]==a["attempts"]==0 and a["controller"]=="undefined" and not a["held"] and a["canvas"]=="held" and a["reads"]==(1 if label=="denied-read" else 0)
  stacks=p.evaluate("qaDeniedAccessorStacks");assert (any("/equipment-prototypes/10-06/current/app.mjs" in z for z in stacks) if label=="denied-accessor" else stacks==[]);a["deniedAccessorStacks"]=stacks;capture_blobs(p,"denied");peers.append(dict(name=label,after=a));save("peers.json",peers);shot(p,label);p.close();c.close()
 # Actual source poison first is refused; poison-second armed but never a second
 # original source request. Native original transport and exact module evidence.
 arm_fixture("poison-first",1);c=ctx(browser,stored=fixtures["nominal"]["raw"],poison=True);p=page_new(c,"poison-first",ready=False);p.wait_for_function("document.querySelector('#authority').textContent.includes('Source digest mismatch')");p.wait_for_function("qaSourceReceipts.length===1&&typeof qaSourceReceipts[0].appDigestResult==='string'");p.evaluate("document.fonts.ready");ensure_station_network(p,"poison-first",want_blob=False);a=early_state(p);q=p.evaluate("qaSourceReceipts");assert len(q)==1 and exact_poison(q[0]) and a["blobs"]==a["draws"]==a["writes"]==a["attempts"]==0 and a["controller"]=="undefined" and a["raw"]==fixtures["nominal"]["raw"] and not a["held"] and a["canvas"]=="held" and a["scene"] is None
 original=(dist/SOLVER_PATH.lstrip("/")).read_bytes();(out/"poison-first-original.bin").write_bytes(original);(out/"poison-first-mutated.bin").write_bytes(base64.b64decode(q[0]["native"]["base64"],validate=True));disarm_fixture()
 capture_blobs(p,"poison-first");peers.append(dict(name="poison-first",after=a,source=q));save("peers.json",peers);p.close();c.close()
 arm_fixture("poison-second",2);c=ctx(browser,stored=fixtures["nominal"]["raw"],poison_second=True);p=page_new(c,"poison-second");check_source_start(p,"poison-second");q=p.evaluate("qaSourceReceipts");assert len(q)==1 and not q[0]["poisoned"] and native_source_headers(q[0]) and q[0]["native"]["sha256"]==q[0]["appDigestResult"]==SOLVER_SHA and q[0]["native"]["returnedSameBuffer"] and q[0]["appDigestSameBuffer"] and q[0]["appDigestCalls"]==1;disarm_fixture();record(p,"poison-second","nominal",True);close_station(p);c.close()
 # Positive exact held body finishes natively before release, same native
 # ArrayBuffer receives exactly one original app digest; no early controller.
 c=ctx(browser,stored=fixtures["nominal"]["raw"],source_hold=True);p=page_new(c,"held-positive",ready=False);p.wait_for_function("qaSourceWait");ensure_station_network(p,"held-positive",want_blob=False,gate="same-native-body-before-release");a=early_state(p);assert held_body_valid(a["body"],"held") and a["reads"]>=2 and a["blobs"]==a["draws"]==a["writes"]==0 and a["controller"]=="undefined" and not a["held"];release_gate(p,"source","qaSourceResume()");boot_ready_after_gate(p,"held-positive");b=early_state(p);assert held_body_valid(b["body"],"released") and b["raw"]==a["raw"] and b["writes"]==0;peers.append(dict(name="same-native-buffer-positive",before=a,after=b));save("peers.json",peers)
 # This document gained exactly one genuine Blob request after held phase.
 # Separate full network receipt includes the original same native body.
 collect_network(p,"held-positive",DEPARTURE_ROUTES,"held-positive-full-network.json","same-native-body-complete",want_blob=True);capture_blobs(p,"positive");record(p,"held-positive","nominal",True);p.close();c.close()
 # Native body held, notification deliberately delayed: exact live raw
 # itself retires startup before product digest, not event-only protection.
 c=ctx(browser,stored=fixtures["nominal"]["raw"],source_hold=True);p=page_new(c,"early-no-notify",ready=False);p.wait_for_function("qaSourceWait");ensure_station_network(p,"early-no-notify",want_blob=False);other=peer(c,"early-no-notify-peer",p);before=early_state(p);p.evaluate("qaSuppress=true");raw_set(other,fixtures["closed"]["raw"],p);p.wait_for_function("qaStoreEvents.some(x=>x.suppressed&&x.relevant)");release_gate(p,"source","qaSourceResume()");p.wait_for_function("document.querySelector('#authority').textContent.includes('Exact saved dry gauge input changed before startup')");p.wait_for_function("qaSourceBody.returned");a=early_state(p);assert held_body_valid(a["body"],"retired") and a["blobs"]==a["draws"]==a["writes"]==a["attempts"]==0 and a["controller"]=="undefined" and a["raw"]==fixtures["closed"]["raw"] and not a["held"];raw_set(other,fixtures["nominal"]["raw"],p);settle(p);z=early_state(p);assert z["controller"]=="undefined" and z["draws"]==z["writes"]==0 and z["raw"]==fixtures["nominal"]["raw"] and z["canvas"]=="held";peers.append(dict(name="early-no-notify",before=before,after=a,reverted=z));save("peers.json",peers);capture_blobs(p,"silent-drift");other.close();p.close();c.close()
 for gate in ("source","font"):
  for kind in ("B-A","clear-A","remove-A"):
   label="early-"+gate+"-"+kind;c=ctx(browser,stored=fixtures["nominal"]["raw"],source_hold=gate=="source",font=gate=="font");p=page_new(c,label,ready=False);p.wait_for_function("qaSourceWait" if gate=="source" else "qaFontWait");ensure_station_network(p,label,want_blob=gate=="font",gate="early-"+gate,receipt_name=label+"-network.json");other=peer(c,label+"-peer",p);early(p,other,kind,gate);other.close();p.close();c.close()
 for gate in ("source","font","lock","file"):
  label="pagehide-"+gate;c=ctx(browser,stored=fixtures["closed" if gate=="file" else "nominal"]["raw"],source_hold=gate=="source",font=gate=="font",lock_hold=gate=="lock",file_hold=gate=="file");p=page_new(c,label,ready=gate=="file")
  if gate=="source":p.wait_for_function("qaSourceWait")
  elif gate=="font":p.wait_for_function("qaFontWait")
  elif gate=="lock":p.wait_for_function("qaLockEntered===1&&typeof qaLockResume==='function'")
  else:upload(p,"fixture-nominal.json");p.wait_for_function("qaFileWaiting===1&&typeof qaFileResume==='function'")
  depart(p,gate);p.close();c.close()
 # Actual theme pair contrast from predeclared source-free native 5×5 patch.
 pairs=[]
 for n in POSES:
  a,b=[next(x for x in metrics_rows if x["name"]==n and x["theme"]==t and x["card"]=="nominal") for t in ("dark","light")];distances=[math.dist(x,y) for x,y in zip(a["background"]["pixels"],b["background"]["pixels"])];pair=dict(pose=n,dark=a["png"]["name"],light=b["png"]["name"],distances=distances,scope="source-owned gauge; no ambient claim" if n=="gauge" else "source-free ambient");pairs.append(pair)
  if n!="gauge" and min(distances)<=40:visual_failures.append(dict(metric=n,node="ambient matched theme",failed=["native contrast"],fullPNG=a["png"]["name"]+".png",fullSHA=a["png"]["sha256"]))
 save("theme-pairs.json",pairs);step("actual native matched theme pairs",count=len(pairs))

def server_stream_roster(starts,done,fixtures,epochs):
 assert len(starts)==len(done)>0 and {x["httpOrdinal"] for x in starts}=={x["httpOrdinal"] for x in done}==set(range(1,len(starts)+1))
 assert len({x["httpOrdinal"] for x in done})==len(done) and all(completed_server(x) for x in done)
 for q in done:assert all(q[k]==v for k,v in starts[q["httpOrdinal"]-1].items())
 assert [(v["epoch"],v["label"],v["ordinal"]) for v in fixtures]==[(1,"poison-first",1),(2,"poison-second",2)] and len(epochs)==2
 for f,e in zip(fixtures,epochs):
  assert all(f[k]==v for k,v in e.items()) and f["reserved"]==f["completed"] and len(f["reserved"])==1 and f["observed"]==1 and f["issued"]==int(f["ordinal"]==1)
  r=[x for x in done if x["fixtureEpoch"]==f["epoch"]];assert len(r)==1 and r[0]["httpOrdinal"]==f["reserved"][0] and r[0]["fixtureOrdinal"]==1 and r[0]["fixtureScopeAccepted"] is True and r[0]["path"]==SOLVER_PATH
  assert r[0]["fixture"]==("poison-first" if f["ordinal"]==1 else None) and f["armedMonotonicNs"]<=r[0]["receivedMonotonicNs"]<=r[0]["completedMonotonicNs"]<=f["disarmedMonotonicNs"]
 assert all((v["fixtureEpoch"] in (1,2) and v["fixtureOrdinal"]==1 and v["fixtureScopeAccepted"] is True and v["path"]==SOLVER_PATH) or (v["fixtureEpoch"] is v["fixtureOrdinal"] is v["fixture"] is v["fixtureScopeAccepted"] is None) for v in done)
 return True
def doc_key(v):
 return (v["page"],v["frameId"],v["documentOrdinal"],v["documentURL"])
def document_roster(reqs,events,docs,nav,receipts):
 # Independently observable native PW navigation/commit/doc/current named
 # receipt reciprocal set. No receipt may stand in for an extra real document.
 d={(q["page"],q["frameId"],q["ordinal"],q["url"]):q for q in docs};assert len(d)==len(docs)>0
 starts=[q for q in reqs if q["navigationRequest"]];assert all(q["resourceType"]=="document" and q["url"]==q["documentURL"] for q in starts)
 by={doc_key(q):q for q in starts};assert len(by)==len(starts) and set(by)==set(d)
 assert {doc_key(q) for q in reqs}==set(d)
 commits=[];blanks=[]
 for k,q in d.items():
  req=by[k];ev=[x for x in events if x["requestId"]==req["requestId"] and x["kind"]=="browser-request"]
  assert len(ev)==1 and q["navigationRequestId"]==req["requestId"] and q["requestedMonotonicNs"]==ev[0]["monotonicNs"] and len(q["commits"])==1
  c=q["commits"][0];assert c["page"]==k[0] and c["frameId"]==k[1] and c["currentOrdinal"]==k[2] and c["currentURL"]==c["frameURL"]==k[3] and c["parentFrameId"]==q["parentFrameId"] and c["sameActualPage"] and c["attached"] and q["requestedMonotonicNs"]<=c["observedNs"] and c["previousCommittedOrdinal"]==q["previousCommittedOrdinal"]
  assert c in nav and nav.count(c)==1;commits.append(c)
  prior=[x for x in docs if x["page"]==k[0] and x["frameId"]==k[1] and x["ordinal"]==k[2]-1]
  if k[2]==1:assert q["previousCommittedOrdinal"] is q["previousCommittedURL"] is None and not prior
  else:assert len(prior)==1 and q["previousCommittedOrdinal"]==prior[0]["ordinal"] and q["previousCommittedURL"]==prior[0]["url"] and prior[0]["commits"][0]["observedNs"]<=q["requestedMonotonicNs"]
 for n in nav:
  if n in commits:continue
  same=[q for q in docs if (q["page"],q["frameId"],q["ordinal"])==(n["page"],n["frameId"],1)]
  assert len(same)==1 and n["frameURL"] in ("","about:blank") and n["previousCommittedOrdinal"] is None and n["sameActualPage"] and n["attached"] and n["observedNs"]<=same[0]["commits"][0]["observedNs"] and (n["currentOrdinal"],n["currentURL"]) in ((None,None),(1,same[0]["url"]))
  blanks.append(n)
 assert len({(x["page"],x["frameId"]) for x in blanks})==len(blanks) and len(nav)==len(commits)+len(blanks)
 rr={}
 for q in receipts:
  k=tuple(q["documentKey"]);assert k in d and q["complete"] and q["label"]==k[0] and q["completedMonotonicNs"]>=d[k]["commits"][0]["observedNs"]
  rr.setdefault(k,[]).append(q)
 assert set(rr)==set(d)
 for k,items in rr.items():
  actual={v["requestId"] for v in reqs if doc_key(v)==k}
  if len(items)==1:assert set(items[0]["requestIds"])==actual
  else:
   assert k[0]=="held-positive" and len(items)==2
   x,y=sorted(items,key=lambda z:z["completedMonotonicNs"]);assert not x["wantBlob"] and y["wantBlob"] and x["gate"]=="same-native-body-before-release" and y["gate"]=="same-native-body-complete" and len(x["requestIds"])==24 and len(y["requestIds"])==25 and set(x["requestIds"])<set(y["requestIds"])==actual and len(set(y["requestIds"])-set(x["requestIds"]))==1
   only=next(v for v in reqs if v["requestId"] in set(y["requestIds"])-set(x["requestIds"]));assert only["url"].startswith("blob:") and only["resourceType"]=="script"
 return dict(keys=[list(k) for k in sorted(d)],blankNavigationReceipts=blanks,navigationRequestIds=sorted(q["requestId"] for q in starts),documentCount=len(d),complete=True)
def expected_preactions():
 rows=[("desktop","native-reload"),("desktop","competing-reader-navigate"),("desktop","peer-navigate:shared-peer"),("desktop","peer-set:shared-peer"),("desktop","held-release:original-shared"),
 ("gl","peer-navigate:gl-peer"),("gl","peer-clear:gl-peer"),("stale-consent","peer-navigate:stale-consent-peer"),("stale-consent","peer-set:stale-consent-peer"),("stale-consent","held-release:stale-consent"),
 ("stale-getter","peer-navigate:stale-getter-peer"),("stale-getter","peer-set:stale-getter-peer"),("stale-getter","retire:live-getter"),("area-identities","peer-navigate:area-identities-peer"),("area-identities","native-iframe-peer-insert"),("area-identities","peer-session-area"),("area-identities","peer-set:area-identities-peer"),
 ("stale-file","peer-navigate:stale-file-peer"),("stale-file","peer-set:stale-file-peer"),("stale-file","held-release:file"),("corrupt-seed","peer-seed-malformed"),("held-positive","held-release:source"),
 ("early-no-notify","peer-navigate:early-no-notify-peer"),("early-no-notify","peer-set:early-no-notify-peer"),("early-no-notify","held-release:source"),("early-no-notify","peer-set:early-no-notify-peer")]
 for gate in ("source","font"):
  for kind in ("B-A","clear-A","remove-A"):
   n="early-"+gate+"-"+kind;peer=n+"-peer";op={"B-A":"set","clear-A":"clear","remove-A":"remove"}[kind]
   rows.extend([(n,"peer-navigate:"+peer),(n,"peer-"+op+":"+peer),(n,"peer-set:"+peer),(n,"held-release:"+gate)])
 for gate in ("source","font","lock","file"):rows.extend([("pagehide-"+gate,"peer-navigate:departure-peer-"+gate),("pagehide-"+gate,"native-pagehide:"+gate)])
 return rows
def typed_host_times(value):
 # Real host integer nanosecond receipts, never Boolean or inferred timestamp.
 if isinstance(value,list):return all(typed_host_times(v) for v in value)
 if isinstance(value,dict):
  return all((type(v) is int and v>=0) if k.endswith("Ns") else typed_host_times(v) for k,v in value.items())
 return True
def preaction_roster(actions):
 # Every recorded action includes same actual current subject doc/native IDs,
 # optional actual actor and exact host issue/return; no delayed adoption.
 assert actions and typed_host_times(actions) and [x["id"] for x in actions]==list(range(1,len(actions)+1)) and all(x["complete"] for x in actions) and [(x["subject"]["documentKey"][0],x["kind"]) for x in actions]==expected_preactions()
 for a in actions:
  assert a["subject"]["receiptCompletedMonotonicNs"]<=a["preparedMonotonicNs"]<=a["issueMonotonicNs"]<=a["driverReturnedMonotonicNs"]<=a["readbackMonotonicNs"]
  if a["actor"]:assert a["actor"]["receiptCompletedMonotonicNs"]<=a["issueMonotonicNs"]
  if a["kind"].startswith("peer-navigate:") or a["kind"] in ("competing-reader-navigate","native-iframe-peer-insert"):assert a["peerReturnedRaw"]==a["sourceAfter"] and a["peerReturned"]["receiptCompletedMonotonicNs"]<=a["peerReturnedMonotonicNs"] and a["driverReturnedMonotonicNs"]<=a["peerReturnedMonotonicNs"]
  if a["kind"].startswith("native-pagehide:") or a["kind"]=="native-reload":assert a["navigated"] and a["postNavigation"]["receiptCompletedMonotonicNs"]<=a["postNavigationMonotonicNs"] and a["driverReturnedMonotonicNs"]<=a["postNavigationMonotonicNs"] and a["subject"]["documentKey"]!=a["postNavigation"]["documentKey"]
  else:assert not a["navigated"]
 assert len([a for a in actions if a["kind"].startswith("native-pagehide:")])==4 and len([a for a in actions if a["kind"]=="native-reload"])==1
 return True
def assert_station_roster():
 assert len(raw_rows)==25 and len({x["name"] for x in raw_rows})==25 and len(files)==17 and len(replacements)==12 and len(metrics_rows)==18 and len(pointers)==9 and len(motions)==2 and len(charts)==8 and len(contexts)==2 and len(layouts)==5 and len(screens)==45
 assert [x["name"] for x in replacements]==["initial","oversize","left","right","long","fractional","edited","rechecked","cap","initial","nominal","nominal"]
 assert [x["name"] for x in charts]==["nominal-dark","nominal-light","shifted-light","oversize-light","narrow-dark","narrow-light","narrow320-dark","narrow320-light"]
 assert len(json.loads((out/"native-gesture-negatives.json").read_text()))==7
 assert {(v["name"],v["card"],v["theme"]) for v in metrics_rows}=={(n,"nominal",t) for n in POSES for t in ("dark","light")}|{("overview","closed",t) for t in ("dark","light")}
def final_transport_roster():
 assert preaction_roster(action_receipts)
 assert all(typed_host_times(v) for v in (network_events,cdp_events,http_rows,http_starts,fixture_receipts,fixture_epochs,native_documents,native_navigations,network_receipts,cdp_receipts))
 named_docs=[json.loads((out/q["name"]).read_text()) for q in network_receipts];docproof=document_roster(requests,network_events,native_documents,native_navigations,named_docs);save("native-document-roster.json",docproof);assert docproof["documentCount"]==51
 assert server_stream_roster(http_starts,http_rows,fixture_receipts,fixture_epochs)
 expected_http={(k[0],k[1]) for k in cdp_http_bodies};expected_icon=set(cdp_icons)
 expected_blob=set()
 for n in cdp_receipts:
  d=json.loads((out/n["name"]).read_text())
  m=d.get("module")
  if m and m.get("networkObserved"):expected_blob.add((n["label"],m["network"]["cdpRequestId"]))
 for event in ("Network.requestWillBeSent","Network.responseReceived","Network.loadingFinished"):
  q=[(v["page"],v["record"]["requestId"]) for v in cdp_events if v["event"]==event]
  assert len(q)==len(set(q)) and set(q)==expected_http|expected_icon|expected_blob,(event,len(q),len(expected_http|expected_icon|expected_blob))
 assert not [v for v in cdp_events if v["event"] in ("Network.loadingFailed","Network.requestServedFromCache")]
 for event in ("Network.requestWillBeSentExtraInfo","Network.responseReceivedExtraInfo"):
  q=[(v["page"],v["record"]["requestId"]) for v in cdp_events if v["event"]==event];assert len(q)==len(set(q)) and expected_http|expected_icon<=set(q)<=expected_http|expected_icon|expected_blob
 claimed={v["serverReceipt"]["httpOrdinal"] for v in cdp_http_bodies.values()}|{v["serverReceipt"]["httpOrdinal"] for v in cdp_icons.values()}
 # Only exact direct native Orbit BOM raw counterpart requests, each explicitly
 # retained with a receipt; they are not fabricated browser lifecycle.
 extra=[v for v in http_rows if v["httpOrdinal"] not in claimed];assert all(v["url"]==base+ORBIT and v["qaCounterpart"]=="orbit-native-representation" and v["bodySHA"]==ORBIT_RAW[1] and v["contentLength"]==ORBIT_RAW[0] for v in extra),extra
 assert len(extra)==int(direct_orbit_cache is not None) and len(claimed)==len(expected_http)+len(expected_icon)
 save("native-final-roster.json",dict(http=sorted(expected_http),icons=sorted(expected_icon),blobNetwork=sorted(expected_blob),serverClaimed=sorted(claimed),serverExactOrbitCounterparts=extra,pwIDs=sorted(pw_body_cache),complete=True))
save("pageerror-source.json",dict(entry=entry,source={n:sha((dist/("equipment-prototypes/10-06/current/"+n)).read_bytes()) for n in ("index.html","app.mjs","session.mjs","rig.mjs","state.mjs","consent.mjs","diagram.mjs")},scope="exact standard-published candidate bytes; page errors separately passive"))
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
 assert_station_roster()
 assert all(x["complete"] for x in network_receipts) and all(x["complete"] for x in cdp_receipts) and len(cdp_receipts)==len(network_receipts)==52 and len(peers)==17 and len(theme_proofs)==3
 # Every actual browser request belongs to at least one retained exact native
 # response body receipt; pair-held original source receipts are not re-fetches.
 covered=set()
 for q in network_receipts:
  body=json.loads((out/q["name"]).read_text());assert body["complete"];covered.update(body["requestIds"])
 assert covered=={x["requestId"] for x in requests}==set(pw_body_cache)
 assert cdp_icon_roster(cdp_events,http_rows,cdp_icons,base)
 save("cdp-auto-icons.json",[dict(page=k[0],**v) for k,v in cdp_icons.items()])
 named=[json.loads((out/q["name"]).read_text()) for q in cdp_receipts];roster=cdp_module_roster(cdp_events,named,blob_pages);save("cdp-module-roster.json",roster);assert len(roster["actualScriptParsed"])==20
 assert all(len(q["module"])<=1 for q in blob_pages) and all(x["sha256"]==SOLVER_SHA and x["bytes"]==SOLVER_BYTES and x["url"] in q["revokes"] for q in blob_pages for x in q["module"])
 final_transport_roster();material_complete=True;save("visual-failures.json",visual_failures);assert not visual_failures,("Strict final visual-only gate",visual_failures);passed=True
except Exception as error:
 save("failure.json",dict(type=type(error).__name__,message=str(error),traceback=traceback.format_exc(),lastRecordedStep=events[-1]["step"] if events else None));raise
finally:
 for n,v in (("events",events),("screens",screens),("errors",errors),("requests",requests),("console",console),("dialogs",dialogs),("metrics",metrics_rows),("pointers",pointers),("motions",motions),("browser-raw-rows",raw_rows),("native-files",files),("replacements",replacements),("contexts",contexts),("startup",startup),("peers",peers),("layouts",layouts),("charts",charts),("theme-proof",theme_proofs),("blob-pages",blob_pages),("visual-failures",visual_failures),("request-lifecycle",network_events),("departures",departures),("network-receipts",network_receipts),("cdp-receipts",cdp_receipts),("exports",exports),("native-documents",native_documents),("native-navigations",native_navigations),("native-preactions",action_receipts),("server-http",http_rows),("server-starts",http_starts),("server-fixtures",fixture_receipts),("server-fixture-epochs",fixture_epochs),("pw-native-once",list(pw_body_cache.values())),("cdp-http-bodies",[dict(page=k[0],**v) for k,v in cdp_http_bodies.items()]),("cdp-events",cdp_events)):save(n+".json",v)
 save("summary.json",dict(passQA=passed,materialComplete=material_complete,visualFailures=len(visual_failures),departureCases=sum(x["complete"] for x in departures),requestLifecycleEvents=len(network_events),pendingRequestIds=[r["requestId"] for r in requests if not any(x["kind"] in ("browser-requestfinished","browser-requestfailed") for x in request_group(r["requestId"]))],scope="Actual standard published P-1000 documentary source and fictional solid-rod interval arithmetic only; no glass, pulling/heat/fabrication, actual equipment operation/contact/clearance/measurement, biology, wiring, downstream handoff, native Palace/physical Quest or product integration.",events=len(events),screens=len(screens),metrics=len(metrics_rows),pointers=len(pointers),motions=len(motions),nativeFiles=len(files),replacements=len(replacements),contexts=len(contexts),peers=len(peers),layouts=len(layouts),charts=len(charts),rawRows=len(raw_rows),themeProofs=len(theme_proofs),blobPages=len(blob_pages),networkReceipts=len(network_receipts),cdpReceipts=len(cdp_receipts),cdpEventCount=len(cdp_events),autoFaviconReceipts=len(cdp_icons),errors=errors,dialogs=dialogs,consoleTypes=sorted({x["type"] for x in console}),consoleCount=len(console),browser=browser_version,flags=FLAGS));srv.shutdown()
