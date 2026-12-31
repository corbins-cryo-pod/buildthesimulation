"""Prospective headful Chromium QA for standard-built original nominal unbuilt exterior and independent abstract paper illustration only."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread,Lock
from urllib.parse import urlsplit
from urllib.request import Request,build_opener,ProxyHandler,HTTPRedirectHandler
import argparse,json,math,hashlib,traceback,struct,time,base64,gzip,re,re
from PIL import Image,ImageStat,ImageDraw
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser();P.add_argument("--chrome",required=True);P.add_argument("--public",required=True);P.add_argument("--out",required=True);args=P.parse_args()
out=Path(args.out);out.mkdir(parents=True,exist_ok=True);dist=Path(args.public).resolve();key="bts.instrument.11-10.current.v1";entry="/equipment-prototypes/11-10/current/index.html";lock=Lock()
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
 "/equipment-prototypes/11-10/current/index.html":"text/html; charset=utf-8",
 "/qa-peer.html":"text/html; charset=utf-8",
 "/scripts/theme.js?v=3":"text/javascript; charset=utf-8",
 "/styles/viewer-theme.css":"text/css; charset=utf-8",
 "/scripts/viewer-theme.js":"text/javascript; charset=utf-8",
 "/equipment-prototypes/11-10/current/station.css":"text/css; charset=utf-8",
 "/equipment-prototypes/11-10/current/app.mjs?viewer-theme=1":"text/javascript; charset=utf-8",
 **{"/equipment-prototypes/11-10/current/"+n:"text/javascript; charset=utf-8" for n in ("state.mjs","session.mjs","rig.mjs","consent.mjs","diagram.mjs")},
 **{"/vendor/three/"+n:"text/javascript; charset=utf-8" for n in ("three.module.js","OrbitControls.js","three.core.js")},
 "/equipment/11-10/solver.mjs":"text/javascript; charset=utf-8",
 "/equipment/11-10/reference-cases.json":"application/json; charset=utf-8",
 "/equipment/11-10/card-example.json":"application/json; charset=utf-8",
 "/equipment/11-10/verification.json":"application/json; charset=utf-8",
 "/equipment/11-10/xr-manifest.json":"application/json; charset=utf-8",
}
BINARY_MIMES={
 "/equipment/11-10/fixture-concept-static.glb":"model/gltf-binary",
 "/equipment/11-10/front.webp":"image/webp","/equipment/11-10/detail.webp":"image/webp",
 "/simulations/crystal-palace/working-models/11-10.glb.gz":"application/gzip",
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
  if row["path"]=="/equipment/11-10/solver.mjs" and fixture_arm is not None:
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
    assert p=="/equipment/11-10/solver.mjs" and (row["fixture"],row["fixtureOrdinal"]) in (("poison-first",1),("poison-second",2))
    b=bytes([b[0]^1])+b[1:]
   mime=self.guess_type(p);status=200;self.send_response(200);self.send_header("Content-Type",mime);self.send_header("Content-Length",str(len(b)));self.send_header("Cache-Control","no-store, max-age=0");self.end_headers();ended=True
   written=self.wfile.write(b);self.wfile.flush();flushed=True
   assert written==len(b)
  except BaseException as err:
   finish_http(row,status,original,b,mime,ended,written,flushed,dict(type=type(err).__name__,message=str(err)));raise
  finish_http(row,status,original,b,mime,ended,written,flushed)
srv=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(dist)));Thread(target=srv.serve_forever,daemon=True).start();base=f"http://127.0.0.1:{srv.server_port}";url=base+entry
blob_pages=[];page_labels={};events=[];screens=[];crops=[];errors=[];requests=[];console=[];dialogs=[];metrics_rows=[];pointers=[];motions=[];raw_rows=[];files=[];replacements=[];contexts=[];startup=[];peers=[];layouts=[];charts=[];exports=[];science=[];theme_proofs=[];theme_positions=[];screen_headings=[];authority_cases=[];visual_failures=[];network_events=[];request_ids={};network_responses={};departures=[]
def step(title,**v):
 events.append(dict(step=title,**v));save("events.json",events);print(title,flush=True)
def snapshot(p):return p.evaluate("seriesCardInspection.snapshot()")
def state(p):return snapshot(p)["state"]
def raw(p):return p.evaluate("k=>qaPeek(k)",key)
def codes(p):return p.evaluate("k=>{const s=qaPeek(k);return s===null?null:Array.from({length:s.length},(_,i)=>s.charCodeAt(i))}",key)
def counts(p):return p.evaluate("()=>({reads:qaReads,writes:qaWrites,attempts:qaAttempts})")
def writes(p):return counts(p)["writes"]
def metric_data(p):return p.evaluate("seriesCardInspection.metrics()")
def wait(p):p.wait_for_function("window.seriesCardInspection!==undefined",timeout=30000)
def message(p,s):p.wait_for_function("s=>document.querySelector('#event').textContent.includes(s)",arg=s,timeout=30000)
def shot(p,n,sel=None):
 f=out/(n+".png");assert not f.exists(),n
 if sel:p.locator(sel).screenshot(path=f,scale="css")
 else:p.screenshot(path=f,full_page=True)
 with Image.open(f) as im:
  assert im.format=="PNG"
  std=ImageStat.Stat(im.convert("RGB")).stddev;v=dict(name=n,width=im.width,height=im.height,stddev=std,sha256=sha(f.read_bytes()));screens.append(v);save("screens.json",screens);assert im.width>250 and im.height>100 and max(std)>5,(n,im.size,std)
 return v
# Passive listeners retain actual browser File hashes, source/renderer identities, and actual
# original shared theme callback. Test-only raw mutations/paused callback are labeled.
INIT=r"""(()=>{
const K='bts.instrument.11-10.current.v1',area=localStorage,sessionArea=sessionStorage,get=Storage.prototype.getItem,set=Storage.prototype.setItem,clear=Storage.prototype.clear,remove=Storage.prototype.removeItem;
window.qaNativeLocal=area;window.qaNativeSession=sessionArea;window.qaDenyAccessor=DENY_ACCESSOR;window.qaDenialReads=0;window.qaDeniedAccessorStacks=[];
const ld=Object.getOwnPropertyDescriptor(window,'localStorage');Object.defineProperty(window,'localStorage',{configurable:true,get(){if(qaDenyAccessor){qaDenialReads++;const e=Error('test-only accessor denial');qaDeniedAccessorStacks.push(e.stack);throw e}return area}});
window.qaReads=0;window.qaWrites=0;window.qaAttempts=0;window.qaDeny=DENY;window.qaQuota=false;window.qaSuppress=false;window.qaStoreEvents=[];window.qaGL=[];window.qaBlobs=[];
window.qaPeek=k=>get.call(area,k);window.qaExternalSet=(k,v)=>set.call(area,k,v);window.qaExternalClear=()=>clear.call(area);window.qaExternalRemove=k=>remove.call(area,k);
Storage.prototype.getItem=function(k){if(this===area&&k===K){qaReads++;if(qaDeny)throw Error('test-only read denial')}return get.call(this,k)};
let typedSelect=null,typedOwnerSerial=0,typedEventSerial=0;const typedOwnerIds=new WeakMap();
Storage.prototype.setItem=function(k,v){if(this===area&&k===K){const p=typedSelect,c=p?.activeChange,w=p?{serial:c?.serial??null,trusted:c?.trusted??false,target:c?.target??false,current:c?.current??false,currentOwner:c?.currentOwner??false,sameArea:this===area,sameEvent:!!c&&c.event instanceof Event&&c.event.currentTarget===p.owner&&p.eventIds.get(c.event)===c.serial,key:k,value:typeof v==='string'?v:null,rawBefore:qaPeek(K),writesBefore:qaWrites,attemptsBefore:qaAttempts,documentURL:location.href,timeOrigin:performance.timeOrigin,issue:performance.now(),returned:null,success:false,error:null}:null;if(w)p.attempts.push(w);qaAttempts++;try{if(qaQuota)throw new DOMException('test-only quota','QuotaExceededError');const q=set.call(this,k,v);qaWrites++;if(w){w.success=true;w.rawAfter=qaPeek(K);w.writesAfter=qaWrites;w.attemptsAfter=qaAttempts;w.returned=performance.now()}return q}catch(e){if(w){w.error=e.name;w.rawAfter=qaPeek(K);w.writesAfter=qaWrites;w.attemptsAfter=qaAttempts;w.returned=performance.now()}throw e}}return set.call(this,k,v)};
window.addEventListener('storage',e=>{const relevant=e.isTrusted&&e.storageArea===area&&(e.key===K||e.key===null);qaStoreEvents.push({nativeTime:e.timeStamp,observedTime:performance.now(),key:e.key,trusted:e.isTrusted,relevant,targetWindow:e.target===window,currentWindow:e.currentTarget===window,area:e.storageArea===area?"local":e.storageArea===sessionArea?"session":"other",clear:e.newValue===null,suppressed:relevant&&qaSuppress,oldValue:e.oldValue===null?null:Array.from({length:e.oldValue.length},(_,i)=>e.oldValue.charCodeAt(i)),newValue:e.newValue===null?null:Array.from({length:e.newValue.length},(_,i)=>e.newValue.charCodeAt(i))});if(relevant&&qaSuppress)e.stopImmediatePropagation()},true);
for(const type of ['webglcontextlost','webglcontextrestored'])document.addEventListener(type,e=>{if(e.target.id==='instrument')qaGL.push({type,trusted:e.isTrusted,lost:e.target.getContext('webgl2').isContextLost()})},true);
const nativeCreate=URL.createObjectURL,nativeRevoke=URL.revokeObjectURL,nativeBlobBody=Blob.prototype.arrayBuffer,blobIds=new WeakMap();let nextBlobId=0;window.qaRevokes=[];window.qaAllBlobs=[];window.qaBlobRevokeRows=[];
const blobLocal=()=>({time:performance.now(),timeOrigin:performance.timeOrigin,documentURL:location.href,topDocument:window===top,stack:Error().stack});
URL.createObjectURL=function(...a){const b=a[0],row={...blobLocal(),receiver:this===URL,argCount:a.length,nativeBlob:b instanceof Blob,blobId:null,url:null,type:b?.type??null,bytes:b?.size??null,returnType:null,returnedAt:null,thrown:null};qaAllBlobs.push(row);try{const u=Reflect.apply(nativeCreate,this,a);row.returnedAt=performance.now();row.returnType=typeof u;row.url=u;if(row.nativeBlob){if(!blobIds.has(b))blobIds.set(b,++nextBlobId);row.blobId=blobIds.get(b)}if(row.type==='text/javascript'){row.sha256=null;row.bodySameObject=true;qaBlobs.push(row);Reflect.apply(nativeBlobBody,b,[]).then(v=>crypto.subtle.digest('SHA-256',v)).then(v=>{row.sha256=[...new Uint8Array(v)].map(n=>n.toString(16).padStart(2,'0')).join('');row.hashObservedAt=performance.now()})}return u}catch(e){row.thrown=String(e);throw e}};
URL.revokeObjectURL=function(...a){const row={...blobLocal(),receiver:this===URL,argCount:a.length,url:a[0],argumentType:typeof a[0],returnType:null,returnedAt:null,thrown:null};qaBlobRevokeRows.push(row);try{const result=Reflect.apply(nativeRevoke,this,a);row.returnType=typeof result;row.returnedAt=performance.now();qaRevokes.push(a[0]);return result}catch(e){row.thrown=String(e);throw e}};

let viewer;const observed=new WeakSet(),SOURCE='Original_MICROLED_CONCEPT_metric_source';
window.qaMotionTrack=false;window.qaMotionFrames=[];window.qaLowFps=false;window.qaFrame=null;window.qaRenderSeq=0;window.qaTrack=false;window.qaUnderlying=[];window.qaBoundary=[];window.qaCallback=[];window.qaCBID=0;window.qaActiveCB=null;window.qaOrderedCallbacks=0;window.qaRenderer=null;window.qaHoldShared=false;window.qaSharedResume=null;
const visible=o=>{if(!o)return false;for(;o;o=o.parent)if(!o.visible)return false;return true};
const originalNames=['proposed_fixture_anchor','nominal_baseplate','fixed_upper_bridge_shroud','sealed_central_cover','detached_display_glass','circuit_card_display_anchor','detached_card_select_badge'];
const poseModel=o=>o?{uuid:o.uuid,name:o.name,world:o.matrixWorld.toArray(),localMatrix:o.matrix.elements.slice(),quaternion:o.quaternion.toArray(),position:o.position.toArray(),scale:o.scale.toArray(),visible:visible(o)}:null;
function passive(scene,camera){const root=scene.getObjectByName(SOURCE),c=document.querySelector('#instrument'),id=x=>document.querySelector(x),history=scene.getObjectByName('Original_MICROLED_CONCEPT_Palace_dormant_comparator'),ref=scene.getObjectByName('Authored_unknown_title'),paper=scene.getObjectByName('Authored_detached_paper_texture');
 return {sceneUUID:scene.uuid,cameraUUID:camera.uuid,sourceUUID:root?.uuid??null,sourceRest:poseModel(root),original:Object.fromEntries(originalNames.map(n=>[n,poseModel(root?.getObjectByName(n))])),paper:poseModel(paper),sourceVisible:visible(root),reviewVisible:!visible(ref),historyVisible:visible(history),historyUUID:history.uuid,referenceLabelVisible:visible(ref),canvasVisible:getComputedStyle(c).visibility==='visible'&&c.dataset.unrecoveredGraphics!=='held',canvasHeld:c.dataset.unrecoveredGraphics==='held',identity:id('#fixture').textContent,custody:id('#position').textContent,mark:id('#mark').textContent,chart:id('#capture-status').textContent,chartHidden:id('#counter-diagram').hasAttribute('hidden'),chartChildren:id('#counter-diagram').childElementCount,chartDisplay:getComputedStyle(id('#counter-diagram')).display,chartBox:(()=>{const b=id('#counter-diagram').getBoundingClientRect();return[b.width,b.height]})(),chartText:[...id('#counter-diagram').querySelectorAll('text')].map(x=>x.textContent),reportRows:id('#capture-report').children.length,form:[{value:id('#card-mode').value,disabled:id('#card-mode').disabled}],rawExportDisabled:id('#export').disabled,resultExportDisabled:id('#export-diagnostic').disabled,journalRows:id('#journal').children.length}
}
window.qaCurrentNativeFrame=()=>{const f=qaFrame,c=f.camera,cn=document.querySelector('#instrument'),r=cn.getBoundingClientRect(),g=f.scene.getObjectByName(SOURCE);return {observedTime:performance.now(),documentURL:location.href,timeOrigin:performance.timeOrigin,topDocument:window===top,sceneUUID:f.scene.uuid,cameraUUID:c.uuid,sourceUUID:g.uuid,rendererUUIDOwner:qaRenderer.domElement===cn,sequence:f.sequence,camera:[c.position.toArray(),c.quaternion.toArray(),c.zoom,c.projectionMatrix.elements.slice()],rect:[r.x,r.y,r.width,r.height],backing:[cn.width,cn.height],viewport:[innerWidth,innerHeight]}};
window.qaPassive=()=>qaFrame?passive(qaFrame.scene,qaFrame.camera):null;// Passive current metric plaque identity at the existing underlying draw; no updateMatrixWorld/localToWorld.
window.qaStartTypedSelect=()=>{
 if(typedSelect!==null)throw Error('Previous select probe remains active');
 const o=document.getElementById('card-mode');if(!(o instanceof HTMLSelectElement)||!o.isConnected||o.ownerDocument!==document)throw Error('Exact original SELECT unavailable');
 if(!typedOwnerIds.has(o))typedOwnerIds.set(o,++typedOwnerSerial);
 const id=typedOwnerIds.get(o),rows=[],attempts=[],listeners=[],localIds=new WeakMap(),captured=new WeakMap();
 const owner=()=>({ownerId:id,currentOwner:document.getElementById('card-mode')===o,connected:o.isConnected,ownerDocument:o.ownerDocument===document,htmlSelect:o instanceof HTMLSelectElement,id:o.id,tag:o.tagName,disabled:o.disabled,value:o.value,options:[...o.options].map(x=>({value:x.value,label:x.textContent,disabled:x.disabled})),active:document.activeElement===o});
 const state=()=>({raw:qaPeek(K),writes:qaWrites,attempts:qaAttempts,reads:qaReads,authority:document.querySelector('#authority').textContent,documentURL:location.href,timeOrigin:performance.timeOrigin,at:performance.now(),owner:owner(),frame:qaCurrentNativeFrame()});
 const probe={owner:o,id,rows,attempts,activeChange:null,state,listeners,eventIds:localIds};
 for(const type of ['keydown','keyup','input','change']){
  const cap=e=>{if(!localIds.has(e))localIds.set(e,++typedEventSerial);const serial=localIds.get(e),r={...state(),serial,stage:'capture',type:e.type,trusted:e.isTrusted,target:e.target===o,current:e.currentTarget===o,phase:e.eventPhase,time:e.timeStamp,key:e instanceof KeyboardEvent?e.key:null,code:e instanceof KeyboardEvent?e.code:null,keyboard:e instanceof KeyboardEvent,sameEvent:true};captured.set(e,r);rows.push(r);if(type==='change')probe.activeChange={event:e,serial,target:r.target,current:r.current,trusted:r.trusted,currentOwner:r.owner.currentOwner}};
  const post=e=>{const old=captured.get(e);const serial=localIds.get(e)??null;rows.push({...state(),serial,stage:'after',type:e.type,trusted:e.isTrusted,target:e.target===o,current:e.currentTarget===o,phase:e.eventPhase,time:e.timeStamp,key:e instanceof KeyboardEvent?e.key:null,code:e instanceof KeyboardEvent?e.code:null,keyboard:e instanceof KeyboardEvent,sameEvent:!!old&&old.serial===serial});if(type==='change'&&probe.activeChange?.event===e)probe.activeChange=null};
  o.addEventListener(type,cap,{capture:true,passive:true});o.addEventListener(type,post,{passive:true});listeners.push([type,cap,post]);
 }
 typedSelect=probe;return state();
};
window.qaTypedSelectSnapshot=()=>{const q=typedSelect;if(!q)return null;return structuredClone({state:q.state(),rows:q.rows,writes:q.attempts,activeChange:q.activeChange?.serial??null})};
window.qaStopTypedSelect=()=>{const q=typedSelect;if(!q)return;for(const [t,c,p]of q.listeners){q.owner.removeEventListener(t,c,true);q.owner.removeEventListener(t,p)}typedSelect=null};
window.qaPlaqueFrameWitness=(scene,camera)=>{const canvas=document.querySelector('#instrument'),r=canvas.getBoundingClientRect();if(r.x!==120||r.y!==80||r.width!==1600||r.height!==1200||canvas.width!==1600||canvas.height!==1200)return null;const g=scene.getObjectByName(SOURCE),h=scene.getObjectByName('Original_MICROLED_CONCEPT_Palace_dormant_comparator'),title=scene.children.filter(o=>visible(o)&&o.name.startsWith('Authored_title_'));if(!g||!h||title.length!==1)return null;const pose=title[0].name.slice('Authored_title_'.length),nodes=[scene.getObjectByName('Authored_scale_'+pose+'_label'),title[0]],uvs=o=>Array.from(o.geometry.attributes.uv.array),project=(o,x,y)=>{const v=o.position.clone().set(x,y,0).applyMatrix4(o.matrixWorld).project(camera);return [r.x+(v.x+1)*r.width/2,r.y+(1-v.y)*r.height/2,v.z]},plaque=o=>{if(!o?.isMesh||!o.material.map?.image)return null;const b=o.geometry.parameters,m=o.material.map.image,x=m.getContext('2d');return {name:o.name,uuid:o.uuid,visible:visible(o),world:o.matrixWorld.elements.slice(),plane:[b.width,b.height],positions:Array.from(o.geometry.attributes.position.array),uv:uvs(o),texture:[m.width,m.height],font:x.font,outer:[project(o,-b.width/2,-b.height/2),project(o,b.width/2,-b.height/2),project(o,b.width/2,b.height/2),project(o,-b.width/2,b.height/2)],inner:[project(o,-b.width*.44,-b.height*.37),project(o,b.width*.44,-b.height*.37),project(o,b.width*.44,b.height*.37),project(o,-b.width*.44,b.height*.37)]}};return {pose,sceneUUID:scene.uuid,cameraUUID:camera.uuid,sourceUUID:g.uuid,historyUUID:h.uuid,sourceVisible:visible(g),historyVisible:visible(h),camera:[camera.position.toArray(),camera.quaternion.toArray(),camera.zoom,camera.projectionMatrix.elements.slice()],cameraWorld:camera.matrixWorld.elements.slice(),view:camera.matrixWorldInverse.elements.slice(),projection:camera.projectionMatrix.elements.slice(),rect:[r.x,r.y,r.width,r.height],backing:[canvas.width,canvas.height],canvasOwner:qaRenderer?.domElement===canvas,canvasVisible:getComputedStyle(canvas).visibility==='visible'&&canvas.dataset.unrecoveredGraphics!=='held',scroll:[scrollX,scrollY],dpr:devicePixelRatio,viewport:[innerWidth,innerHeight],theme:document.documentElement.dataset.theme,url:location.href,timeOrigin:performance.timeOrigin,plaques:nodes.map(plaque),detached:[]}};
const glObserved=new WeakMap();let glIdentity=0;
function observeOriginalDraw(renderer){
 const gl=renderer.getContext();if(glObserved.has(gl))return;const contextId=++glIdentity,raw=renderer.render,methods=['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'];let active=null,ordinal=0,rawOrdinal=0;glObserved.set(gl,contextId);
 for(const method of methods){const native=gl[method];gl[method]=function(...args){if(this===gl&&active){++ordinal;if(!active.first){const clear=gl.getParameter(gl.COLOR_CLEAR_VALUE);active.first={ordinal,method,args:args.slice(),nativeMethod:Function.prototype.toString.call(native),contextId,canvasOwner:gl.canvas===renderer.domElement,defaultFramebuffer:gl.getParameter(gl.FRAMEBUFFER_BINDING)===null,clear:Array.from(clear),clearType:Object.prototype.toString.call(clear),observedTime:performance.now(),lost:gl.isContextLost()}}}return Reflect.apply(native,this,args)}}
 renderer.render=function(...args){const [scene,camera]=args,pre={contextId,rawOrdinal:++rawOrdinal,ordinalBefore:ordinal,first:null,theme:document.documentElement.dataset.theme,sceneUUID:scene.uuid,cameraUUID:camera.uuid,sourceUUID:scene.getObjectByName(SOURCE)?.uuid??null,documentURL:location.href,timeOrigin:performance.timeOrigin,started:performance.now(),sequence:qaRenderSeq+1,receiver:this===renderer,argCount:args.length,canvasOwner:renderer.domElement===gl.canvas,raw:qaPeek(K),reads:qaReads,writes:qaWrites,attempts:qaAttempts};active=pre;try{const result=Reflect.apply(raw,this,args);pre.returned=true;return result}catch(error){pre.thrown=String(error);throw error}finally{active=null;pre.ordinalAfter=ordinal;pre.completed=performance.now();window.qaLastMatte=pre}};
}
window.qaLastMatte=null;window.qaCurrentContextID=()=>glObserved.get(qaRenderer.getContext());window.qaScrollIntrinsics=Object.freeze({method:window.scrollBy,then:Promise.prototype.then,promisePrototype:Promise.prototype,objectPrototype:Object.prototype,receiver:window});
Object.defineProperty(window,'BTSViewer',{configurable:true,get:()=>viewer,set(value){if(!value?.attach){viewer=value;return}viewer=Object.freeze({...value,attach(renderer){if(renderer.domElement?.id==="instrument")observeOriginalDraw(renderer);const r=value.attach(renderer);if(r.domElement?.id==='instrument'&&!observed.has(r)){observed.add(r);qaRenderer=r;const attached=r.render.bind(r);r.render=(scene,camera)=>{const pre=qaTrack?{callbackId:qaActiveCB,raw:get.call(area,K),reads:qaReads,writes:qaWrites,attempts:qaAttempts,sequenceBefore:qaRenderSeq,documentURL:location.href,timeOrigin:performance.timeOrigin,localStarted:performance.now(),authority:document.querySelector("#authority").textContent,contextId:glObserved.get(renderer.getContext()),...passive(scene,camera)}:null;const result=attached(scene,camera);qaFrame={scene,camera,sequence:++qaRenderSeq,matte:qaLastMatte,admittedPlaques:qaPlaqueFrameWitness(scene,camera)};if(qaMotionTrack){qaMotionFrames.push({seq:qaRenderSeq,time:performance.now(),...passive(scene,camera)})}if(pre)qaUnderlying.push({...pre,sequence:qaRenderSeq,localCompleted:performance.now(),matte:qaLastMatte});return result}}return r}})}});
window.qaInstallBoundary=()=>{const r=qaRenderer,f=qaFrame,station=r?.render;if(!r||!f||r.domElement!==document.querySelector('#instrument')||typeof station!=='function')throw Error('Actual attached renderer absent');const guard=Function.prototype.toString.call(station);if(!guard.includes('if(active)return false')||!guard.includes('permit()!==true')||!guard.includes('attached(...args)'))throw Error('Actual final station guard missing');
 const capture=(scene,camera)=>({sequence:qaRenderSeq,raw:get.call(area,K),reads:qaReads,writes:qaWrites,attempts:qaAttempts,sameScene:scene===qaFrame?.scene,sameCamera:camera===qaFrame?.camera,...passive(scene,camera)});
 r.render=function(scene,camera){if(!qaTrack)return station.call(this,scene,camera);const w={callbackId:qaActiveCB,receiver:this===r,before:capture(scene,camera),returned:null,thrown:null};try{const x=station.call(this,scene,camera);w.returned=x??null;return x}catch(e){w.thrown=String(e);throw e}finally{w.after=capture(scene,camera);qaBoundary.push(w)}};
 return {guard,attached:r.domElement.hasAttribute('data-bts-3d'),sequence:f.sequence,...passive(f.scene,f.camera)}
};
const nativeBitmap=createImageBitmap.bind(window);window.qaBitmaps=[];
window.createImageBitmap=function(...args){const input=args[0],q={nativeBlob:input instanceof Blob,bytes:input?.size??null,type:input?.type??null,options:args[1]??null,sha256:null,width:null,height:null};qaBitmaps.push(q);const native=nativeBitmap(...args);native.then(bitmap=>{q.width=bitmap.width;q.height=bitmap.height});if(input instanceof Blob)Blob.prototype.arrayBuffer.call(input).then(b=>crypto.subtle.digest('SHA-256',b)).then(v=>q.sha256=[...new Uint8Array(v)].map(n=>n.toString(16).padStart(2,'0')).join(''));return native};
const nativeFetch=fetch.bind(window),nativeResponseBody=Response.prototype.arrayBuffer,nativeDigest=crypto.subtle.digest;window.qaSourceAttempts=[];window.qaSourceWait=false;window.qaSourceResume=null;window.qaSourceFetches=0;window.qaSourceReceipts=[];window.qaSourceBody=null;
let heldResponse=null,heldBuffer=null,poisonBuffer=null,poisonRecord=null;
if(HOLD_SOURCE||POISON_FIRST||POISON_SECOND)Object.defineProperty(crypto.subtle,'digest',{configurable:true,writable:true,value:function(...a){if(heldBuffer!==null&&a[1]===heldBuffer){const q=qaSourceBody;q.appDigestCalls++;q.appDigestAlgorithm=a[0];q.appDigestSameBuffer=true;q.appDigestAfterRelease=q.releaseRequested&&q.returnedSameBuffer&&q.returned}
 const result=Reflect.apply(nativeDigest,this,a);
 if(poisonBuffer!==null&&a[1]===poisonBuffer){const q=poisonRecord;q.appDigestCalls++;q.appDigestSameBuffer=true;q.appDigestAlgorithm=a[0];result.then(v=>q.appDigestResult=[...new Uint8Array(v)].map(n=>n.toString(16).padStart(2,'0')).join(''),err=>{q.appDigestError=String(err)})}return result}});
const bytes64=b=>btoa(String.fromCharCode(...b)),hexDigest=async b=>[...new Uint8Array(await Reflect.apply(nativeDigest,crypto.subtle,['SHA-256',b]))].map(x=>x.toString(16).padStart(2,'0')).join('');
window.fetch=async(...a)=>{qaSourceAttempts.push({url:String(a[0]),reads:qaReads,writes:qaWrites});const r=await nativeFetch(...a);if(String(a[0]).endsWith('/equipment/11-10/solver.mjs')){qaSourceFetches++;const responseMeta=()=>({url:r.url,status:r.status,ok:r.ok,type:r.type,redirected:r.redirected,headers:[...r.headers.entries()],cache:r.headers.get("cache-control"),contentType:r.headers.get("content-type"),contentEncoding:r.headers.get("content-encoding"),contentLength:r.headers.get("content-length"),location:r.headers.get("location")});const q={...responseMeta(),ordinal:qaSourceFetches,poisoned:false};qaSourceReceipts.push(q);if(POISON_FIRST||POISON_SECOND){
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
 const run=t=>{const prior=qaActiveCB;if(w){w.ran=true;w.sequenceBefore=qaRenderSeq;w.rawBefore=get.call(area,K);w.documentURL=location.href;w.timeOrigin=performance.timeOrigin;w.started=performance.now();w.nativeRAFTime=t;w.beforeCounts={reads:qaReads,writes:qaWrites,attempts:qaAttempts};qaActiveCB=w.id}try{return fn(t)}finally{if(w){w.sequenceAfter=qaRenderSeq;w.rawAfter=get.call(area,K);w.completed=performance.now();w.afterCounts={reads:qaReads,writes:qaWrites,attempts:qaAttempts};qaActiveCB=prior}}};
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
def retain_native_script(kind,value,origin):
 if kind!="Debugger.scriptParsed":return True
 url=value.get("url","")
 return type(url) is str and (url.startswith("blob:") or url==origin+"/equipment-prototypes/11-10/current/session.mjs")
def observe_cdp(p,label):
 c=p.context.new_cdp_session(p);cdp_sessions[label]=c
 def keep(kind,value):
  if not retain_native_script(kind,value,base):return
  q=dict(page=label,event=kind,sequence=len(cdp_events)+1,observedNs=time.monotonic_ns(),record=value);cdp_events.append(q)
  with (out/"cdp-events.jsonl").open("a") as f:f.write(json.dumps(q,ensure_ascii=True,allow_nan=False)+"\n")
 for event in ("Network.requestWillBeSent","Network.responseReceived","Network.loadingFinished","Network.loadingFailed","Network.requestServedFromCache","Network.requestWillBeSentExtraInfo","Network.responseReceivedExtraInfo","Page.frameNavigated","Runtime.executionContextCreated","Runtime.executionContextDestroyed","Runtime.executionContextsCleared","Debugger.scriptParsed"):
  c.on(event,lambda value,event=event:keep(event,value))
 c.send("Page.enable");c.send("Runtime.enable");c.send("Debugger.enable");c.send("Network.enable",{"maxTotalBufferSize":50000000,"maxResourceBufferSize":5000000})
def cdp_frame_nodes(root):
 return [root["frame"]]+[f for n in root.get("childFrames",[]) for f in cdp_frame_nodes(n)]
def cdp_header(h,k):
 assert type(h) is dict and all(type(a) is str for a in h)
 values=[v for a,v in h.items() if a.casefold()==k]
 assert len(values)<=1 and all(type(v) is str for v in values),(k,values)
 return values[0] if values else None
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
 for mapping,keys in ((ev[0]["record"]["request"]["headers"],(*CONDITIONAL,"referer","sec-fetch-dest","sec-fetch-mode","sec-fetch-site")),(ev[1]["record"]["response"]["headers"],(*CDP_HEADERS,"content-range"))):
  for k in keys:cdp_header(mapping,k)
 assert cdp_header(ev[1]["record"]["response"]["headers"],"content-range") is None
 if flag:
  for k in ("referer","sec-fetch-dest","sec-fetch-mode","sec-fetch-site"):cdp_header(rq[0]["record"]["headers"],k)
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
  if any(cdp_header(req.get("headers",{}),k) is not None or sum(n.lower()==k for n in req.get("headers",{}))>1 for k in CONDITIONAL):raise AssertionError("CDP conditional native source request")
  raw_fields=typed_request_fields(req.get("headers",{}))
  actual_headers=[cdp_header(r.get("headers",{}),k) for k in CDP_HEADERS];pw_headers=[v["responseHeaders"].get(k) for k in CDP_HEADERS]
  if actual_headers!=pw_headers:raise AssertionError("CDP selected native response headers differ")
  rqextra=[x for x in rows if x["event"]=="Network.requestWillBeSentExtraInfo" and x["record"].get("requestId")==rid];assert len(rqextra)==1;native_fields=typed_request_fields(rqextra[0]["record"]["headers"]);assert native_fields==typed_request_fields(v["requestHeaders"]) and all(z is None or z==native_fields[k] for k,z in raw_fields.items())
  pairs.append(dict(rawRequestFields=raw_fields,nativeRequestFields=native_fields,url=u,type=q["type"],method=req["method"],status=r["status"],headers=actual_headers,cdpRequestId=rid,pwRequestId=v["requestId"],frameId=frame,loaderId=loader,documentURL=document,initiator=q.get("initiator"),events=[x["sequence"] for x in ev],timing=native_transport_timing(ev,urlsplit(document).scheme+"://"+urlsplit(document).netloc),extras=native_extras(rows,rid,ev,http=True),requestWallTime=q["wallTime"],responseWallTimeMs=r["responseTime"]))
 return sorted(pairs,key=lambda a:a["pwRequestId"])
def exact_import_operand(start,document):
 try:
  i=start["initiator"];f=i["stack"]["callFrames"][0];origin=urlsplit(document).scheme+"://"+urlsplit(document).netloc
  return i["type"]=="script" and f["url"]==origin+"/equipment-prototypes/11-10/current/session.mjs" and f["functionName"]=="importModule" and type(f["lineNumber"]) is int and f["lineNumber"]==20 and type(f["columnNumber"]) is int and f["columnNumber"]==78 and type(f["scriptId"]) is str and bool(f["scriptId"])
 except (KeyError,TypeError,IndexError):return False
def exact_operand_body(operand,pair,pw,compiled,published,pw_body,cdp_body,blob_start):
 try:
  n=pair["nativeBody"];want="71de21275d0b2d28f39e9a2a9d269453800cb38adda5f57f58b20aaf8d941917"
  # Named current source HTTP custody must predate its native execution.
  # The native source parse may be reported before source loadingFinished.
  events=pair["events"];parse=operand["scriptEvent"]
  if type(events) is not list or len(events)!=3 or not all(type(v) is int and v>0 for v in (*events,parse,blob_start)):return False
  request,response,finish=events
  if not (request<response<finish<blob_start and request<parse<blob_start and parse not in events):return False
  return operand["url"]==pair["url"]==pw["url"] and type(operand["pwRequestId"]) is int and operand["pwRequestId"]==pair["pwRequestId"]==pw["requestId"] and type(operand["cdpRequestId"]) is str and operand["cdpRequestId"]==pair["cdpRequestId"]==n["requestId"] and type(n["pwRequestId"]) is int and n["pwRequestId"]==pw["requestId"] and all(type(w) is int and w==10752 for w in (operand["sourceBytes"],pw["bytes"],n["bytes"])) and operand["sourceSHA"]==pw["sha256"]==n["sha256"]==want and pw["exact"] is True and pw["resourceType"]=="script" and n["representation"]=="exact" and type(compiled) is bytes and len(compiled)==10752 and sha(compiled)==want and compiled==published==pw_body==cdp_body
 except (KeyError,TypeError,ValueError):return False
def exact_operand_script(rows,start,context,nav,start_seq):
 try:
  f=start["initiator"]["stack"]["callFrames"][0];cc=context["record"]["context"];fr=nav["record"]["frame"]
  if not exact_import_operand(start,fr["url"]) or type(start_seq) is not int or type(cc["id"]) is not int or type(cc["uniqueId"]) is not str or not cc["uniqueId"] or cc["origin"]!=urlsplit(fr["url"]).scheme+"://"+urlsplit(fr["url"]).netloc or cc["auxData"]["isDefault"] is not True or cc["auxData"]["frameId"]!=fr["id"]:return False
  matches=[r for r in rows if r["event"]=="Debugger.scriptParsed" and r["record"].get("scriptId")==f["scriptId"]]
  if len(matches)!=1:return False
  item=matches[0];v=item["record"];aux=v["executionContextAuxData"]
  if not (all(type(i) is int for i in (nav["sequence"],context["sequence"],item["sequence"],v["executionContextId"],v["length"])) and nav["sequence"]<context["sequence"]<item["sequence"]<start_seq and v["url"]==f["url"] and v["executionContextId"]==cc["id"] and v["isModule"] is True and aux["isDefault"] is True and aux["type"]=="default" and aux["frameId"]==fr["id"] and v["length"]==10752 and v["hash"]=="71de21275d0b2d28f39e9a2a9d269453800cb38adda5f57f58b20aaf8d941917"):return False
  # Original source context must still be the same current document at operand.
  for r in rows:
   if not context["sequence"]<r["sequence"]<=start_seq:continue
   k=r["event"];q=r["record"]
   if k=="Runtime.executionContextsCleared" or (k=="Runtime.executionContextDestroyed" and (q.get("executionContextId")==cc["id"] or q.get("executionContextUniqueId")==cc["uniqueId"])) or (k=="Page.frameNavigated" and q["frame"].get("id")==fr["id"]):return False
  return True
 except (KeyError,TypeError,IndexError,ValueError):return False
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
  assert exact_import_operand(a,document),("Exact original import operand/lexical owner",a.get("initiator"))
  network=dict(initiator=a["initiator"],timing=native_transport_timing(events,urlsplit(document).scheme+"://"+urlsplit(document).netloc,blob=True),extras=native_extras(rows,rid,events,http=False),cdpRequestId=rid,events=[q["sequence"] for q in events],requestFrameId=a.get("frameId"),requestLoaderId=a.get("loaderId"),requestDocumentURL=a.get("documentURL"),responseFrameId=b.get("frameId"),responseLoaderId=b.get("loaderId"),status=r["status"],responseHeaders=r["headers"])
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
 if network is not None:
  assert exact_operand_script(rows,a,context,nav,starts[0]["sequence"]),"Missing exact native current session operand ScriptParsed"
  sid=a["initiator"]["stack"]["callFrames"][0]["scriptId"];parsed_source=next(r for r in rows if r["event"]=="Debugger.scriptParsed" and r["record"]["scriptId"]==sid)
  network["operandScript"]=dict(scriptId=sid,scriptEvent=parsed_source["sequence"],url=parsed_source["record"]["url"],executionContextId=ctx["id"],sourceBytes=10752,sourceSHA=parsed_source["record"]["hash"])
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
 expected=origin+"/equipment-prototypes/11-10/current/session.mjs"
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
   operand=module["network"]["operandScript"];session_pairs=[v for v in pairs if v["url"]==operand["url"]];assert len(session_pairs)==1
   sp=session_pairs[0];pw_source=next(v for v in q["bodies"] if v["requestId"]==sp["pwRequestId"])
   native_source=c.send("Debugger.getScriptSource",{"scriptId":operand["scriptId"]});session_bytes=native_source["scriptSource"].encode("utf-8")
   sf=out/(name.replace(".json","-operand-session.bin"));sf.write_bytes(session_bytes)
   operand.update(sourcePath=sf.name,pwRequestId=sp["pwRequestId"],cdpRequestId=sp["cdpRequestId"]);save(name,rec)
   assert exact_operand_body(operand,sp,pw_source,session_bytes,(dist/"equipment-prototypes/11-10/current/session.mjs").read_bytes(),(out/pw_source["bodyPath"]).read_bytes(),(out/sp["nativeBody"]["bodyPath"]).read_bytes(),module["network"]["events"][0])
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

# Exact named request contract for this immutable custom dry display source
# entry. Local script query strings are retained, not discarded for matching.
DEPARTURE_ROUTES={
 entry:"document", "/scripts/theme.js?v=3":"script", "/styles/viewer-theme.css":"stylesheet", "/scripts/viewer-theme.js":"script",
 "/equipment-prototypes/11-10/current/station.css":"stylesheet",
 "/equipment-prototypes/11-10/current/app.mjs?viewer-theme=1":"script",
 **{"/equipment-prototypes/11-10/current/"+n:"script" for n in ("state.mjs","session.mjs","rig.mjs","consent.mjs","diagram.mjs")},
 **{"/fonts/"+n:"font" for n in ("urw-base35/URWGothic-Demi.otf","bodoni/BodoniMT-Compressed.ttf","tex-gyre-schola/texgyreschola-regular.otf")},
 **{"/vendor/three/"+n:"script" for n in ("three.module.js","OrbitControls.js","three.core.js")},
 **{"/equipment/11-10/"+n:"fetch" for n in ("fixture-concept-static.glb","solver.mjs","reference-cases.json","card-example.json","verification.json","xr-manifest.json")},
 "/simulations/crystal-palace/working-models/11-10.glb.gz":"fetch",
 "/equipment/11-10/front.webp":"image","/equipment/11-10/detail.webp":"image",
}

assert len(DEPARTURE_ROUTES)==26
SOLVER_PATH="/equipment/11-10/solver.mjs"
SOLVER_SHA="6cd5b2bc09d047535895cc7666918e99f20bd10d1459a107ce5236928ff8072e"
SOLVER_BYTES=1642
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
   wait(p);p.evaluate("document.fonts.ready");p.wait_for_function("qaBlobs.length===1&&qaBlobs[0].sha256!==null&&qaRevokes.includes(qaBlobs[0].url)&&qaBitmaps.length===0");g=metric_data(p);assert g["webgl"].startswith("WebGL 2") and g["renderer"] and p.evaluate("!!qaRenderer&&document.querySelector('#instrument').hasAttribute('data-bts-3d')")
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
 p.evaluate("""([k,id])=>{window.qaFiles=[];for(const type of ['input','change'])document.addEventListener(type,function listener(e){if(e.target.id!==id)return;document.removeEventListener(type,listener,true);const f=[...(e.target.files??[])],s=qaPeek(k),q={type,trusted:e.isTrusted,target:e.target.id,targetNode:e.target.nodeName,currentDocument:e.currentTarget===document,nativeTime:e.timeStamp,observedTime:performance.now(),documentURL:location.href,timeOrigin:performance.timeOrigin,attempts:qaAttempts,authority:document.querySelector("#authority").textContent,codes:s===null?null:Array.from({length:s.length},(_,i)=>s.charCodeAt(i)),writes:qaWrites,files:f.map(x=>({name:x.name,size:x.size,type:x.type,sha256:null,error:null}))};qaFiles.push(q);f.forEach((x,i)=>Blob.prototype.arrayBuffer.call(x).then(v=>crypto.subtle.digest('SHA-256',v)).then(v=>q.files[i].sha256=[...new Uint8Array(v)].map(z=>z.toString(16).padStart(2,'0')).join(''),err=>q.files[i].error=String(err)))},true)}""",[key,id])
 with p.expect_file_chooser(timeout=15000) as chooser:p.locator(button).click()
 if synthetic:chooser.value.set_files(dict(name=path.name,mimeType="application/json",buffer=b))
 else:chooser.value.set_files(str(path))
 p.wait_for_function("qaFiles.length===2&&qaFiles.every(x=>x.files.every(f=>f.sha256||f.error))",timeout=15000);rows=p.evaluate("qaFiles");q=dict(name=n,uniquePath=str(path.relative_to(out)),kind=kind,synthetic=synthetic,events=rows,fileSHA=sha(b),bytes=len(b));files.append(q);save("native-files.json",files)
 assert [x["type"] for x in rows]==["input","change"] and all(x["trusted"]!=synthetic and x["target"]==id and x["writes"]==w and x["codes"]==prior and len(x["files"])==1 and x["files"][0]["name"]==path.name and x["files"][0]["size"]==len(b) and x["files"][0]["sha256"]==sha(b) and x["files"][0]["error"] is None for x in rows),q
 assert all(x["files"][0]["type"]=="application/json" for x in rows)
 if answer is not None:decide(p,answer)
 return q
def consent_case_valid(q,b,file_row,expected,nominal):
 try:
  cases={"duplicate":("fixture-nominal.json","Input refused: Duplicate session; existing record retained"),"cancel":("fixture-shifted.json","Replacement canceled; existing record retained."),"escape":("fixture-swapped.json","Replacement canceled; existing record retained."),"synthetic":("fixture-nominal.json",None)}
  name=q["name"];fixture,msg=cases[name];a=q["before"];c=q["afterChooser"];z=q["after"];dialog=q.get("openPhase");driver=q.get("afterDriver");ev=file_row["events"];raw=a["evidence"]["raw"];synthetic=name=="synthetic";decision=name in ("cancel","escape")
  if q["complete"] is not True or "failure" in q or "failureObservation" in q or q["file"]!=file_row or file_row["name"]!=fixture or file_row["kind"]!="json" or file_row["synthetic"] is not synthetic or type(file_row["bytes"]) is not int or file_row["bytes"]!=len(b) or file_row["fileSHA"]!=sha(b):return False
  # Named source fixtures are bound to the pinned reciprocal canonical seed,
  # not to merely self-consistent chooser metadata or a distinct raw record.
  pins={'fixture-nominal.json': (883, 'fb88c2cb1c3f4fdbe43b5d2fa59f50f341d278ee0f1c741c9bf2d87dc715dda0'), 'fixture-shifted.json': (956, 'b8c88c45f61bd3bad051a306c8267100e2f41a79e413f466e5b1fc30f50a313c'), 'fixture-swapped.json': (948, 'f6c600f9d45abb50bd2dbff3d6ce673a3948388a5a1a58da1bdf82d10d362a25')}
  if type(expected) is not bytes or type(nominal) is not bytes or type(b) is not bytes or (len(expected),sha(expected))!=pins[fixture] or (len(nominal),sha(nominal))!=pins["fixture-nominal.json"] or b!=expected or type(raw) is not str or raw.encode("utf-8")!=nominal or (b==nominal) is not (not decision):return False
  units=list(struct.unpack("<"+"H"*(len(raw.encode("utf-16-le"))//2),raw.encode("utf-16-le")));ph=[a,c]+([dialog,driver] if decision else [])+[z]
  if any(p is None for p in ph) or (not decision and (dialog is not None or driver is not None)):return False
  if [v["type"] for v in ev]!=["input","change"] or not native_event_times(ev):return False
  for v in ev:
   f=v["files"]
   if v["trusted"] is not (not synthetic) or v["target"]!="session-file" or v["targetNode"]!="INPUT" or v["currentDocument"] is not True or v["codes"]!=units or any(type(u) is not int for u in v["codes"]) or type(v["writes"]) is not int or v["writes"]!=a["evidence"]["writes"] or type(v["attempts"]) is not int or v["attempts"]!=a["evidence"]["attempts"] or v["authority"]!="Exclusive writer lease" or v["documentURL"]!=a["dom"]["documentURL"] or v["timeOrigin"]!=a["dom"]["timeOrigin"] or not a["dom"]["observedTime"]<=v["observedTime"]<=c["dom"]["observedTime"] or len(f)!=1 or f[0]["name"]!=file_row["uniquePath"].split("/")[-1] or type(f[0]["size"]) is not int or f[0]["size"]!=len(b) or f[0]["sha256"]!=sha(b) or f[0]["type"]!="application/json" or f[0]["error"] is not None:return False
  base=a["evidence"];doc=a["document"];d0=a["dom"];
  if type(doc["receiptCompletedMonotonicNs"]) is not int or doc["receiptCompletedMonotonicNs"]<0:return False
  keys=("sourceUUID","sceneUUID","cameraUUID","historyUUID","sourceRest","original","paper","sourceVisible","reviewVisible","historyVisible")
  if type(q["chooserPreparedMonotonicNs"]) is not int or type(q["chooserReturnedMonotonicNs"]) is not int or not a["observedMonotonicNs"]<=q["chooserPreparedMonotonicNs"]<=q["chooserReturnedMonotonicNs"]<=c["observedMonotonicNs"]:return False
  for p in ph:
   s,d=p["evidence"],p["dom"]
   if type(d["mutations"]) is not list or any(type(v["open"]) is not bool for v in d["mutations"]):return False
   if not exact_writer_bracket(a["evidence"],s) or p["document"]!=doc or type(p["observedMonotonicNs"]) is not int or p["observedMonotonicNs"]<doc["receiptCompletedMonotonicNs"] or not all(s[k]==base[k] for k in ("raw","writes","attempts")) or any(s["scene"][k]!=base["scene"][k] for k in keys) or not all(d[k]==base[k] for k in ("raw","writes","attempts","authority")) or any(type(d[k]) is not int for k in ("reads","writes","attempts")) or d["reads"]<s["reads"] or d["sourceUUID"]!=s["scene"]["sourceUUID"] or type(d["open"]) is not bool or type(p["visible"]) is not bool or p["visible"] is not d["open"] or d["hasOpenAttribute"] is not d["open"] or type(d["display"]) is not str or (d["display"]=="none") is d["open"] or type(d["observedTime"]) not in (int,float) or not math.isfinite(d["observedTime"]) or d["observedTime"]<0 or type(d["timeOrigin"]) not in (int,float) or not math.isfinite(d["timeOrigin"]) or d["timeOrigin"]!=d0["timeOrigin"] or d["documentURL"]!=d0["documentURL"] or d["documentURL"]!=doc["documentKey"][3]:return False
  for p,r in zip(ph,ph[1:]):
   if p["observedMonotonicNs"]>r["observedMonotonicNs"] or p["dom"]["observedTime"]>r["dom"]["observedTime"] or not exact_writer_bracket(p["evidence"],r["evidence"]):return False
   for k in ("mutations","native"):
    x,y=p["dom"][k],r["dom"][k]
    if type(x) is not list or type(y) is not list or len(x)>len(y) or y[:len(x)]!=x:return False
    if any(type(v["observedTime"]) not in (int,float) or not math.isfinite(v["observedTime"]) or not p["dom"]["observedTime"]<=v["observedTime"]<=r["dom"]["observedTime"] for v in y[len(x):]):return False
  if a["dom"]["open"] or z["dom"]["open"] or d0["mutations"]!=[] or d0["native"]!=[] or z["dom"]["event"]!=(msg if msg is not None else d0["event"]):return False
  mutations=z["dom"]["mutations"];native=z["dom"]["native"]
  if not decision:return (name!="duplicate" or d0["event"]!=msg) and q["answer"] is None and q["answerIssuedMonotonicNs"] is None and q["answerReturnedMonotonicNs"] is None and not c["dom"]["open"] and mutations==[] and native==[]
  if q["answer"]!=name or not all(type(q[k]) is int and q[k]>=0 for k in ("answerIssuedMonotonicNs","answerReturnedMonotonicNs")) or not dialog["observedMonotonicNs"]<=q["answerIssuedMonotonicNs"]<=q["answerReturnedMonotonicNs"]<=driver["observedMonotonicNs"] or dialog["dom"]["open"] is not True or dialog["dom"]["active"]!="replacement-cancel" or dialog["dom"]["title"]!="Replace current teaching session" or dialog["dom"]["message"]!="Replace the current teaching session with this validated portable input record?" or dialog["dom"]["confirm"]!="Replace saved session":return False
  if len(mutations)!=2 or any(type(v["open"]) is not bool for v in mutations) or [(v["oldValue"],v["open"]) for v in mutations]!=[(None,True),("",False)] or mutations[0]["observedTime"]>dialog["dom"]["observedTime"] or mutations[1]["observedTime"]<dialog["dom"]["observedTime"] or dialog["dom"]["mutations"]!=mutations[:1] or dialog["dom"]["native"]!=[]:return False
  if not native_event_times(native):return False
  if name=="cancel":
   if len(native)!=1 or (native[0]["type"],native[0]["target"],native[0]["current"],native[0]["key"])!=("click","replacement-cancel","document",None) or native[0]["targetNode"]!="BUTTON" or type(native[0]["button"]) is not int or native[0]["button"]!=0:return False
  else:
   if [(v["type"],v["target"],v["current"],v["key"]) for v in native]!=[("keydown","replacement-cancel","document","Escape"),("cancel","replacement-consent","dialog",None)] or [v["targetNode"] for v in native]!=["BUTTON","DIALOG"]:return False
  return all(v["trusted"] is True and v["open"] is True and v["documentURL"]==d0["documentURL"] and v["timeOrigin"]==d0["timeOrigin"] and v["raw"]==raw and type(v["writes"]) is int and v["writes"]==base["writes"] and type(v["attempts"]) is int and v["attempts"]==base["attempts"] and v["authority"]==base["authority"] and dialog["dom"]["observedTime"]<=v["observedTime"]<=mutations[1]["observedTime"]<=z["dom"]["observedTime"] for v in native) and all(v["raw"]==raw and v["writes"]==base["writes"] and type(v["writes"]) is int and v["attempts"]==base["attempts"] and type(v["attempts"]) is int and v["documentURL"]==d0["documentURL"] and type(v["timeOrigin"]) in (int,float) and math.isfinite(v["timeOrigin"]) and v["timeOrigin"]==d0["timeOrigin"] and v["authority"]==base["authority"] for v in mutations)
 except (KeyError,TypeError,IndexError,ValueError,AssertionError,UnicodeError):return False

consent_cases=[]
def consent_observer(p):
 p.evaluate("""k=>{if(window.qaConsentTraceStop)qaConsentTraceStop();const d=document.querySelector('#replacement-consent'),cancel=document.querySelector('#replacement-cancel'),ctl=new AbortController(),trace={mutations:[],native:[]};window.qaConsentTrace=trace;
 const base=()=>({raw:qaPeek(k),reads:qaReads,writes:qaWrites,attempts:qaAttempts,authority:document.querySelector('#authority').textContent,documentURL:location.href,timeOrigin:performance.timeOrigin,observedTime:performance.now(),open:d.open});
 const observer=new MutationObserver(rows=>{for(const r of rows)trace.mutations.push({...base(),oldValue:r.oldValue})});observer.observe(d,{attributes:true,attributeFilter:['open'],attributeOldValue:true});
 const take=(e,current)=>trace.native.push({...base(),type:e.type,trusted:e.isTrusted,target:e.target.id??null,targetNode:e.target.nodeName,current,nativeTime:e.timeStamp,key:e.key??null,button:e.button??null});
 document.addEventListener('click',e=>{if(e.target===cancel)take(e,e.currentTarget===document?'document':'other')},{capture:true,signal:ctl.signal});document.addEventListener('keydown',e=>{if(e.key==='Escape')take(e,e.currentTarget===document?'document':'other')},{capture:true,signal:ctl.signal});d.addEventListener('cancel',e=>take(e,e.currentTarget===d?'dialog':'other'),{capture:true,signal:ctl.signal});
 window.qaConsentTraceStop=()=>{observer.disconnect();ctl.abort()}}""",key)
def consent_case_receipt(p):
 e=early_state(p);doc=binding(p);d=p.evaluate("""k=>{const a=document.querySelector('#replacement-consent'),t=qaConsentTrace,sc=qaFrame.scene.getObjectByName('Original_MICROLED_CONCEPT_metric_source');return {raw:qaPeek(k),reads:qaReads,writes:qaWrites,attempts:qaAttempts,authority:document.querySelector('#authority').textContent,sourceUUID:sc.uuid,documentURL:location.href,timeOrigin:performance.timeOrigin,observedTime:performance.now(),open:a.open,hasOpenAttribute:a.hasAttribute('open'),display:getComputedStyle(a).display,active:document.activeElement?.id??null,event:document.querySelector('#event').textContent,title:document.querySelector('#replacement-consent-title').textContent,message:document.querySelector('#replacement-consent-message').textContent,confirm:document.querySelector('#replacement-confirm').textContent,mutations:t.mutations.slice(),native:t.native.slice()}}""",key)
 return dict(evidence=e,document=doc,dom=d,visible=p.locator("#replacement-consent").is_visible(),observedMonotonicNs=time.monotonic_ns())
def native_consent_case(p,name,fixture):
 consent_observer(p);a=consent_case_receipt(p);q=dict(name=name,complete=False,before=a,openPhase=None,afterDriver=None,answer=None,answerIssuedMonotonicNs=None,answerReturnedMonotonicNs=None);consent_cases.append(q)
 def retain():save("consent-cases.json",consent_cases)
 stage="chooser";retain()
 try:
  q["chooserPreparedMonotonicNs"]=time.monotonic_ns();f=upload(p,fixture,synthetic=name=="synthetic");q["chooserReturnedMonotonicNs"]=time.monotonic_ns();q["file"]=f;q["afterChooser"]=consent_case_receipt(p);retain()
  if name=="duplicate":
   stage="duplicate-source-refusal";message(p,"Input refused: Duplicate session; existing record retained")
  elif name in ("cancel","escape"):
   stage="real-consent-open";wait_consent(p);q["openPhase"]=consent_case_receipt(p);retain()
   stage="real-consent-negative";q["answer"]=name;q["answerIssuedMonotonicNs"]=time.monotonic_ns()
   if name=="cancel":p.locator("#replacement-cancel").click()
   else:p.keyboard.press("Escape")
   q["answerReturnedMonotonicNs"]=time.monotonic_ns();q["afterDriver"]=consent_case_receipt(p);retain()
   stage="real-consent-closed";p.locator("#replacement-consent").wait_for(state="hidden",timeout=30000);message(p,"Replacement canceled; existing record retained.")
  else:assert name=="synthetic"
  stage="passive-final";settle(p);q["after"]=consent_case_receipt(p);q["complete"]=True;retain();assert consent_case_valid(q,(out/f["uniquePath"]).read_bytes(),f,fixtures[fixture.removeprefix("fixture-").removesuffix(".json")]["raw"].encode(),fixtures["nominal"]["raw"].encode()),q
 except BaseException as e:
  q["complete"]=False;q["failure"]=repr(e);q["failedStage"]=stage
  try:q["failureObservation"]=consent_case_receipt(p)
  except BaseException as x:q["failureObservationError"]=repr(x)
  retain();raise
 finally:p.evaluate("qaConsentTraceStop()")
def probe(p):return p.evaluate("k=>qaNativeLockRequest(k,{ifAvailable:true,mode:'exclusive'},l=>!!l)",key)
def lease_free(p):p.wait_for_function("async k=>!(await navigator.locks.query()).held.some(l=>l.name===k)",arg=key)

fixture_names=["initial","nominal","closed","gap-inspected","shifted","repeated","swapped","cycled-select","reset","near-cap","cap","cap-inspected"]
rows=json.loads((out/"node22-canonical.json").read_text());assert len(rows)==len(fixture_names)==12 and (out/"node22-canonical.json").read_bytes()==(out/"node24-canonical.json").read_bytes() and sha((out/"node22-canonical.json").read_bytes())=="0c57c0eab4e13d27dbe2bc808ba5d1f04882bc8b8d66ac38affa9e2e9ff5e161"
assert [x["id"] for x in rows]==list(range(12));fixtures=dict(zip(fixture_names,rows))
for n,x in fixtures.items():(out/("fixture-"+n+".json")).write_bytes(x["raw"].encode())
def local_module_blob(q,x):
 try:
  import re
  rows=[r for r in q["all"] if r["url"]==x["url"]];revs=[r for r in q["revokeRows"] if r["url"]==x["url"]]
  if rows!=[x] or len(revs)!=1 or q["revokes"].count(x["url"])!=1:return False
  r=revs[0];origin=q["url"].split("/equipment-prototypes/")[0];source=origin+"/equipment-prototypes/11-10/current/session.mjs"
  def number(v):return type(v) in (int,float) and math.isfinite(v) and v>=0
  def common(v,line):
   return v["receiver"] is True and type(v["argCount"]) is int and v["argCount"]==1 and v["thrown"] is None and v["topDocument"] is q["topDocument"] is True and v["documentURL"]==q["documentURL"]==q["url"] and all(number(v[k]) for k in ("time","returnedAt","timeOrigin")) and number(q["timeOrigin"]) and v["timeOrigin"]==q["timeOrigin"] and v["time"]<=v["returnedAt"] and type(v["stack"]) is str and any(re.fullmatch(r"\s*at (?:async )?(?:Object\.)?verifiedModule \("+re.escape(source)+r":"+str(line)+r":\d+\)",f) for f in v["stack"].splitlines())
  return common(x,24) and common(r,25) and x["nativeBlob"] is True and x["bodySameObject"] is True and type(x["blobId"]) is int and x["blobId"]>0 and x["returnType"]=="string" and x["url"].startswith("blob:"+origin+"/") and x["type"]=="text/javascript" and type(x["bytes"]) is int and x["bytes"]==1642 and x["sha256"]==SOLVER_SHA and number(x["hashObservedAt"]) and x["returnedAt"]<=x["hashObservedAt"] and x["returnedAt"]<=r["time"] and r["argumentType"]=="string" and r["returnType"]=="undefined"
 except (KeyError,TypeError,ValueError,IndexError):return False
def capture_blobs(p,tag=None):
 p.wait_for_function("qaBlobs.every(x=>x.sha256!==null)&&qaAllBlobs.every(x=>qaRevokes.includes(x.url))&&qaBitmaps.every(x=>x.sha256!==null&&x.width!==null)")
 q=p.evaluate("()=>({module:qaBlobs,all:qaAllBlobs,revokes:qaRevokes,revokeRows:qaBlobRevokeRows,timeOrigin:performance.timeOrigin,documentURL:location.href,topDocument:window===top,source:qaSourceReceipts,fetches:qaSourceFetches,bitmaps:qaBitmaps})");q.update(page=page_labels[p],tag=tag,url=p.url,ordinal=max(x["documentOrdinal"] for x in requests if x["page"]==page_labels[p] and native_request_path(x["url"])==entry))
 blob_pages.append(q);save("blob-pages.json",blob_pages);assert all(local_module_blob(q,x) for x in q["module"]);return q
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

ROOT="Original_MICROLED_CONCEPT_metric_source";HISTORY="Original_MICROLED_CONCEPT_Palace_dormant_comparator"
REVIEW=("overview","front","shell","display","badge","plan")
POSES={'overview': ([0.6, 0.36, 0.78], [0.134, 0.083, 0], 0.76, 100), 'front': ([0.134, 0.21, 0.85], [0.134, 0.083, 0], 0.76, 100), 'shell': ([-0.29, 0.2, 0.43], [0, 0.057, 0], 0.4, 50), 'display': ([0.287, 0.12, 0.58], [0.287, 0.085, 0.01], 0.42, 50), 'badge': ([0.305, 0.2, 0.48], [0.287, 0.029, 0.055], 0.22, 25), 'plan': ([0.134, 0.85, 0.0001], [0.134, 0.055, 0], 0.76, 100), 'donorCommon': ([0.6, 0.36, 0.78], [0.134, 0.083, 0], 0.76, 100), 'historyCommon': ([0.6, 0.36, 0.78], [0.134, 0.083, 0], 0.76, 100), 'donorFront': ([0.134, 0.083, 0.85], [0.134, 0.083, 0], 0.76, 100), 'historyFront': ([0.134, 0.083, 0.85], [0.134, 0.083, 0], 0.76, 100)}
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
def plaque_frame_receipt(p):
 doc=binding(p)
 q=p.evaluate("""async k=>{const native=await navigator.locks.query(),f=qaFrame;return {sequence:f.sequence,renderSequence:qaRenderSeq,matte:f.matte,admitted:f.admittedPlaques,current:qaPlaqueFrameWitness(f.scene,f.camera),raw:qaPeek(k),reads:qaReads,writes:qaWrites,attempts:qaAttempts,authority:document.querySelector('#authority').textContent,nativeLease:{held:native.held.filter(x=>x.name===k),pending:native.pending.filter(x=>x.name===k)}}}""",key)
 return dict(q,document=doc)
def typed_current_frame(f):
 try:
  def vec(a,n):return type(a) is list and len(a)==n and all(type(v) in (int,float) and math.isfinite(v) for v in a)
  c=f["camera"];r=f["rect"];b=f["backing"];v=f["viewport"]
  return all(type(f[k]) is str and bool(f[k]) for k in ("documentURL","sceneUUID","cameraUUID","sourceUUID")) and f["topDocument"] is f["rendererUUIDOwner"] is True and type(f["timeOrigin"]) in (int,float) and math.isfinite(f["timeOrigin"]) and f["timeOrigin"]>0 and type(f["observedTime"]) in (int,float) and math.isfinite(f["observedTime"]) and f["observedTime"]>=0 and type(f["sequence"]) is int and f["sequence"]>0 and type(c) is list and len(c)==4 and vec(c[0],3) and vec(c[1],4) and vec([c[2]],1) and c[2]>0 and vec(c[3],16) and c[3][0]>0 and c[3][5]>0 and c[3][10]<0 and c[3][15]==1 and all(c[3][i]==0 for i in (1,2,3,4,6,7,8,9,11)) and abs(math.hypot(*c[1])-1)<=1e-8 and vec(r,4) and r[2]>0 and r[3]>0 and type(b) is list and type(v) is list and len(b)==len(v)==2 and all(type(x) is int and x>0 for x in b+v)
 except (KeyError,TypeError,ValueError,IndexError):return False
def shared_current_bound(u,cb,target,case):
 try:
  a,z=case["before"],case["evidence"];f,g=a["frame"],z["frame"];doc=case["documentBefore"];m=u["matte"];d=m["first"]
  def n(v):return type(v) in (int,float) and math.isfinite(v) and v>=0
  def ints(*v):return all(type(x) is int and x>=0 for x in v)
  if not typed_current_frame(f) or not typed_current_frame(g) or case["documentAfter"]!=doc or f["documentURL"]!=doc["documentKey"][3] or not ints(doc["receiptCompletedMonotonicNs"],case["issueNs"],case["observedNs"]) or not doc["receiptCompletedMonotonicNs"]<=case["issueNs"]<=case["observedNs"]:return False
  if not all(f[k]==g[k] for k in ("documentURL","timeOrigin","sceneUUID","cameraUUID","sourceUUID","viewport","rect","backing")) or not all(m[k]==u[k]==cb[k]==f[k] for k in ("documentURL","timeOrigin")) or not all(m[k]==u[k]==f[k]==g[k]==a["passive"][k]==z["passive"][k] for k in ("sceneUUID","cameraUUID","sourceUUID")):return False
  if not ints(a["sequence"],z["sequence"],f["sequence"],g["sequence"],u["sequenceBefore"],u["sequence"],m["sequence"],cb["sequenceBefore"],cb["sequenceAfter"],cb["id"],u["callbackId"],a["contextId"],z["contextId"],u["contextId"],m["contextId"],d["contextId"],m["rawOrdinal"],m["ordinalBefore"],m["ordinalAfter"],d["ordinal"],m["argCount"]) or not (a["contextId"]==z["contextId"]==u["contextId"]==m["contextId"]==d["contextId"]>0 and cb["id"]==u["callbackId"]>0 and f["sequence"]==a["sequence"]<=cb["sequenceBefore"]==u["sequenceBefore"]<cb["sequenceAfter"]==u["sequence"]==m["sequence"]<=g["sequence"]==z["sequence"] and m["rawOrdinal"]>0 and m["argCount"]==2):return False
  clocks=[f["observedTime"],cb["started"],u["localStarted"],m["started"],d["observedTime"],m["completed"],u["localCompleted"],cb["completed"],g["observedTime"]]
  if not all(n(v) for v in clocks+[cb["nativeRAFTime"]]) or clocks!=sorted(clocks) or cb["nativeRAFTime"]>cb["started"] or cb["ran"] is not True or m["returned"] is not True or "thrown" in m:return False
  if not all(a[k]==z[k]==u[k]==m[k]==cb["beforeCounts"][k]==cb["afterCounts"][k] for k in ("writes","attempts")) or not all(ints(a[k],z[k],u[k],m[k],cb["beforeCounts"][k],cb["afterCounts"][k]) for k in ("reads","writes","attempts")) or not a["reads"]<=cb["beforeCounts"]["reads"]<=u["reads"]==m["reads"]<=cb["afterCounts"]["reads"]<=z["reads"]:return False
  if not type(a["raw"]) is str or not a["raw"]==z["raw"]==u["raw"]==m["raw"]==cb["rawBefore"]==cb["rawAfter"]:return False
  bound=[v for v in z["boundary"] if v["callbackId"]==cb["id"]]
  if len(bound)!=1:return False
  w=bound[0];before,after=w["before"],w["after"]
  if type(w["callbackId"]) is not int or w["receiver"] is not True or w["returned"] is not True or w["thrown"] is not None or not all(v["raw"]==a["raw"] and all(v[k]==f[k] for k in ("sceneUUID","cameraUUID","sourceUUID")) for v in (before,after)) or not ints(before["sequence"],after["sequence"]) or before["sequence"]!=cb["sequenceBefore"] or after["sequence"]!=cb["sequenceAfter"]:return False
  if not all(ints(before[k],after[k]) and before[k]==cb["beforeCounts"][k] and after[k]==cb["afterCounts"][k]==u[k]==m[k] for k in ("reads","writes","attempts")) or before["reads"]+1!=after["reads"] or any(before[k]!=after[k] for k in ("writes","attempts")):return False
  lease=a["nativeLease"];h=lease["held"];auth="Another station tab owns the writer lease" if case["name"]=="healthy-read-only" else "Exclusive writer lease" if case["name"]=="healthy-writer" else None
  return auth is not None and a["authority"]==z["authority"]==u["authority"]==auth and lease==z["nativeLease"] and lease["pending"]==[] and len(h)==1 and h[0]["name"]=="bts.instrument.11-10.current.v1" and h[0]["mode"]=="exclusive" and type(h[0]["clientId"]) is str and bool(h[0]["clientId"]) and a["held"]==z["held"]==[h[0]["name"]] and m["theme"]==target and type(d["args"]) is list and all(type(v) is int and v>=0 for v in d["args"])
 except (KeyError,TypeError,ValueError,IndexError):return False
def shared_matte_bound(u,cb,target,case):
 try:
  m=u["matte"];d=m["first"];expected={"light":[0.9098052978515625,0.8745116591453552,0.8078458905220032,1.0],"dark":[0.18824100494384766,0.184319406747818,0.17647621035575867,1.0]}[target]
  return shared_current_bound(u,cb,target,case) and m["theme"]==target and m["raw"]==u["raw"]==cb["rawBefore"]==cb["rawAfter"] and m["sequence"]==u["sequence"]==cb["sequenceAfter"]==cb["sequenceBefore"]+1 and all(m[k]==u[k] for k in ("sceneUUID","cameraUUID","sourceUUID")) and m["returned"] is True and m["receiver"] is m["canvasOwner"] is d["canvasOwner"] is d["defaultFramebuffer"] is True and d["lost"] is False and d["clearType"]=="[object Float32Array]" and d["clear"]==expected and all(type(v) in (int,float) for v in d["clear"]) and type(m["contextId"]) is type(d["contextId"]) is int and m["contextId"]==d["contextId"]>0 and all(type(m[k]) is int and m[k]>=0 for k in ("rawOrdinal","ordinalBefore","ordinalAfter")) and type(d["ordinal"]) is int and d["ordinal"]==m["ordinalBefore"]+1<=m["ordinalAfter"] and all(type(v) in (float,int) and math.isfinite(v) and v>=0 for v in (m["started"],d["observedTime"],m["completed"])) and m["started"]<=d["observedTime"]<=m["completed"] and type(m["timeOrigin"]) in (int,float) and math.isfinite(m["timeOrigin"]) and m["timeOrigin"]>0 and d["method"] in ("drawArrays","drawElements","drawArraysInstanced","drawElementsInstanced") and "[native code]" in d["nativeMethod"]
 except (KeyError,TypeError,ValueError):return False
def exact_native_matte(a,b,theme):
 try:
  m=a["matte"];d=m["first"];expected={"light":[0.9098052978515625,0.8745116591453552,0.8078458905220032,1.0],"dark":[0.18824100494384766,0.184319406747818,0.17647621035575867,1.0]}[theme]
  return m==b["matte"] and m["returned"] is True and "thrown" not in m and m["receiver"] is m["canvasOwner"] is d["canvasOwner"] is d["defaultFramebuffer"] is True and d["lost"] is False and m["argCount"]==2 and d["clearType"]=="[object Float32Array]" and type(d["clear"]) is list and all(type(v) in (int,float) and math.isfinite(v) for v in d["clear"]) and d["clear"]==expected and m["theme"]==theme and m["documentURL"]==a["document"]["documentKey"][3] and all(m[k]==a["admitted"][k] for k in ("sceneUUID","cameraUUID","sourceUUID","timeOrigin")) and m["sequence"]==a["sequence"]==b["sequence"] and m["raw"]==a["raw"]==b["raw"] and all(type(m[k]) is int and 0<=m[k]<=a[k]<=b[k] for k in ("reads","writes","attempts")) and all(type(m[k]) is int and m[k]>=0 for k in ("contextId","rawOrdinal","ordinalBefore","ordinalAfter","sequence")) and type(d["contextId"]) is int and m["contextId"]==d["contextId"]>0 and m["rawOrdinal"]>0 and type(d["ordinal"]) is int and d["ordinal"]==m["ordinalBefore"]+1<=m["ordinalAfter"] and d["method"] in ("drawArrays","drawElements","drawArraysInstanced","drawElementsInstanced") and "[native code]" in d["nativeMethod"] and type(d["args"]) is list and all(type(v) is int and v>=0 for v in d["args"]) and all(type(v) in (int,float) and math.isfinite(v) and v>=0 for v in (m["started"],d["observedTime"],m["completed"])) and m["started"]<=d["observedTime"]<=m["completed"]
 except (KeyError,TypeError,ValueError):return False
def plaque_frame_bound(q,row,probe=False):
 # Bind the existing PNG and separate passive plaque probe to one accepted
 # native renderer frame; existing metric reads between the two brackets
 # may advance reads, but neither bracket can perform an app read or draw.
 try:
  if set(q)!=({"before","after","probeBefore","probeAfter"} if probe else {"before","after"}):return False
  phases=[q["before"],q["after"]]+([q["probeBefore"],q["probeAfter"]] if probe else []);a=phases[0];z=a["admitted"];g=row["metric"];cam=g["camera"];png=row["png"];rect=row["rect"];pose=row["name"];lease=a["nativeLease"];held=lease["held"]
  def vec(v,n):return type(v) is list and len(v)==n and all(type(x) in (int,float) and math.isfinite(x) for x in v)
  if not z or z["pose"]!=pose or z["sourceUUID"]!=g["sourceRoot"]["uuid"] or z["historyUUID"]!=g["historical"]["body"]["uuid"] or z["sourceVisible"] is not (not pose.startswith("history")) or z["historyVisible"] is not pose.startswith("history") or z["canvasOwner"] is not True or z["canvasVisible"] is not True or z["rect"]!=[rect[k] for k in ("x","y","width","height")] or z["rect"]!=[120,80,1600,1200] or z["backing"]!=[png["width"],png["height"]] or z["backing"]!=[1600,1200] or z["dpr"]!=1 or z["scroll"]!=[0,0] or z["viewport"]!=[1840,1360] or z["theme"]!=row["theme"] or type(z["timeOrigin"]) not in (int,float) or not math.isfinite(z["timeOrigin"]) or z["timeOrigin"]<=0:return False
  if g["known"] is not True or g["contextReady"] is not True or not vec(z["rect"],4) or not all(type(x) is int for x in z["backing"]+z["viewport"]) or not vec(z["scroll"],2) or type(z["dpr"]) not in (int,float) or type(z["camera"][2]) not in (int,float):return False
  if probe and row["sourceProjection"]!=dict(view=z["view"],projection=z["projection"]):return False
  eye,target,width,_=POSES[pose]
  if cam["pose"]!=pose or cam["width"]!=width or math.dist(cam["target"],target)>=1e-9 or cam["zoom"]!=1 or z["camera"][0]!=cam["position"] or z["camera"][2]!=cam["zoom"] or z["camera"][3]!=z["projection"] or not vec(z["camera"][0],3) or not vec(z["camera"][1],4) or not all(vec(z[k],16) for k in ("cameraWorld","view","projection")) or math.dist(cam["position"],eye)>=1e-7:return False
  if not all(type(z[k]) is str and z[k] for k in ("sceneUUID","cameraUUID","sourceUUID","historyUUID")) or len(set(z[k] for k in ("sceneUUID","cameraUUID","sourceUUID","historyUUID")))!=4:return False
  if a["authority"]!="Exclusive writer lease" or type(a["raw"]) is not str or lease["pending"]!=[] or len(held)!=1 or held[0]["name"]!="bts.instrument.11-10.current.v1" or held[0]["mode"]!="exclusive" or type(held[0]["clientId"]) is not str or not held[0]["clientId"]:return False
  shapes=[("Authored_scale_"+pose+"_label",width*.31*.96,width*.105*.55,116),("Authored_title_"+pose,width*.59,width*.065,118)]
  if type(z["plaques"]) is not list or len(z["plaques"])!=2:return False
  f32=lambda v:struct.unpack("<f",struct.pack("<f",v))[0]
  for m,(name,w,h,font) in zip(z["plaques"],shapes):
   if m["name"]!=name or type(m["uuid"]) is not str or not m["uuid"] or not vec(m["world"],16) or not vec(m["plane"],2) or m["plane"]!=[w,h] or type(m["texture"]) is not list or not all(type(x) is int for x in m["texture"]) or m["texture"]!=[768,184] or m["font"]!="bold "+str(font)+"px Arial" or not vec(m["uv"],8) or m["uv"]!=[0,1,1,1,0,0,1,0] or not vec(m["positions"],12) or m["positions"]!=[f32(v) for v in (-w/2,h/2,0,w/2,h/2,0,-w/2,-h/2,0,w/2,-h/2,0)] or type(m["visible"]) is not bool or not all(type(m[k]) is list and len(m[k])==4 and all(vec(v,3) for v in m[k]) for k in ("outer","inner")):return False
  if z["plaques"][0]["uuid"]==z["plaques"][1]["uuid"]:return False
  for v in phases:
   if v["admitted"]!=z or v["current"]!=z or type(v["sequence"]) is not int or v["sequence"]<1 or v["sequence"]!=a["sequence"] or type(v["renderSequence"]) is not int or v["renderSequence"]!=a["sequence"] or any(v[k]!=a[k] for k in ("raw","writes","attempts","authority","nativeLease","document")) or not all(type(v[k]) is int and v[k]>=0 for k in ("reads","writes","attempts")):return False
   d=v["document"];k=d["documentKey"];actual=d["actualPW"];cdp=d["cdpAnchor"]
   if type(k) is not list or len(k)!=4 or k[3]!=z["url"] or actual["key"]!=k or actual["frameURL"]!=z["url"] or actual["main"] is not True or actual["attached"] is not True or actual["sameActualPage"] is not True or cdp["url"]!=z["url"] or cdp["main"] is not True:return False
   root=d["frameTree"]["frameTree"]["frame"]
   if not all(type(cdp[k]) is str and cdp[k] for k in ("frameId","loaderId","url")) or root["id"]!=cdp["frameId"] or root["loaderId"]!=cdp["loaderId"] or root["url"]!=z["url"] or type(d["receipt"]) is not str or type(d["cdpReceipt"]) is not str:return False
  return phases[0]["reads"]==phases[1]["reads"] and (not probe or phases[1]["reads"]<=phases[2]["reads"]==phases[3]["reads"])
 except (KeyError,IndexError,TypeError,ValueError,OverflowError,struct.error):return False
def native_plaque(p,n,im,name,min_height,row):
 # Exact former approved plaque crop/ink algorithm. Passive current admitted
 # frame replaces the previous station's settled metric_data product getters.
 frame=dict(row["plaqueFrame"],probeBefore=plaque_frame_receipt(p));save(name+"-"+n+"-plaque-native-frame.json",frame);z=frame["before"]["admitted"]
 q=dict(next(m for m in z["plaques"] if m["name"]==n));assert min_height==14 and im.size==(1600,1200)
 pts=[(v[0]-120,v[1]-80) for v in q["outer"]];x0=math.floor(min(x for x,y in pts));x1=math.ceil(max(x for x,y in pts));y0=math.floor(min(y for x,y in pts));y1=math.ceil(max(y for x,y in pts));q["bounds"]=[x0,y0,x1,y1]
 bounds_ok=0<x0<x1<1600 and 0<y0<y1<1200;ink=[];height=0;cp=None
 if bounds_ok:
  crop=im.crop((x0,y0,x1,y1));cp=out/(name+"-"+n+"-plaque.png");crop.save(cp);mask=Image.new("1",crop.size);ImageDraw.Draw(mask).polygon([(v[0]-120-x0,v[1]-80-y0) for v in q["inner"]],fill=1);a=[pts[1][i]-pts[0][i] for i in (0,1)];l=math.hypot(*a);assert l>0
  normal=[-a[1]/l,a[0]/l]
  for y in range(crop.height):
   for x in range(crop.width):
    if mask.getpixel((x,y)) and max(abs(a-b) for a,b in zip(crop.getpixel((x,y)),[240,219,176]))<=18:ink.append((x,y))
  height=max((x*normal[0]+y*normal[1] for x,y in ink),default=0)-min((x*normal[0]+y*normal[1] for x,y in ink),default=0)+(1 if ink else 0)
  encoded=Image.open(cp);assert encoded.format=="PNG" and encoded.size==crop.size and encoded.convert("RGB").tobytes()==crop.tobytes()
 rays=p.evaluate("""n=>import('/equipment-prototypes/11-10/current/rig.mjs').then(({T})=>{const f=qaFrame,s=f.scene,c=f.camera,o=s.getObjectByName(n),b=o.geometry.parameters,r=document.querySelector('#instrument').getBoundingClientRect(),visible=x=>{for(;x;x=x.parent)if(!x.visible)return false;return true},rows=[];for(const i of [-.28,0,.28])for(const j of [-.25,0,.25]){const v=new T.Vector3(i*b.width,j*b.height,0).applyMatrix4(o.matrixWorld).project(c),px=Math.fround(r.x+(v.x+1)*r.width/2),py=Math.fround(r.y+(1-v.y)*r.height/2),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(px-r.x)/r.width-1,1-2*(py-r.y)/r.height),c);const h=ray.intersectObjects(s.children,true).find(z=>visible(z.object));rows.push({point:[px,py],owned:document.elementFromPoint(px,py)===document.querySelector('#instrument'),node:h?.object.name??null,uuid:h?.object.uuid??null,frameSequence:f.sequence,sceneUUID:s.uuid,cameraUUID:c.uuid,sourceUUID:s.getObjectByName('Original_MICROLED_CONCEPT_metric_source').uuid})}return rows})""",n)
 frame["probeAfter"]=plaque_frame_receipt(p);save(name+"-"+n+"-plaque-native-frame.json",frame);a,b=frame["probeBefore"],frame["probeAfter"];assert plaque_frame_bound(frame,row,True),frame
 q.update(fullPNG=name+".png",fullSHA=sha((out/(name+".png")).read_bytes()),crop=cp.name if cp else None,sha256=sha(cp.read_bytes()) if cp else None,inkCount=len(ink),perpendicularNativeInkHeightPx=height,minHeightPx=min_height,visibleRays=rays,rawBefore=a["raw"],rawAfter=b["raw"],writesBefore=a["writes"],writesAfter=b["writes"],nativeSequenceBefore=a["sequence"],nativeSequenceAfter=b["sequence"],sourceUUIDBefore=a["admitted"]["sourceUUID"],sourceUUIDAfter=b["admitted"]["sourceUUID"],cameraBefore=a["admitted"]["camera"],cameraAfter=b["admitted"]["camera"],nativeFrame=frame)
 assert q["fullSHA"]==row["png"]["sha256"]
 expected=[];outer=q["outer"]
 for i in (-.28,0,.28):
  for j in (-.25,0,.25):
   u=i+.5;v=j+.5;expected.append([struct.unpack("<f",struct.pack("<f",(1-u)*(1-v)*outer[0][k]+u*(1-v)*outer[1][k]+u*v*outer[2][k]+(1-u)*v*outer[3][k]))[0] for k in (0,1)])
 assert len(rays)==9 and all(type(r["owned"]) is bool and type(r["point"]) is list and len(r["point"])==2 and all(type(v) in (float,int) and math.isfinite(v) for v in r["point"]) and all(abs(x-y)<=.00015 for x,y in zip(r["point"],pt)) and type(r["frameSequence"]) is int and r["frameSequence"]==a["sequence"] and all(r[k]==z[k] for k in ("sceneUUID","cameraUUID","sourceUUID")) for r,pt in zip(rays,expected))
 predicates=dict(visible=q["visible"],inFrame=bounds_ok,ink=bool(ink),height=height>=min_height,nineOwnRays=len(rays)==9 and all(x["owned"] and x["node"]==n and x["uuid"]==q["uuid"] for x in rays))
 q["predicates"]=predicates;q["failedPredicates"]=[k for k,v in predicates.items() if not v];q["complete"]=True
 save(name+"-"+n+"-plaque.json",q)
 if q["failedPredicates"]:
  visual_failures.append(dict(metric=name,node=n,failed=q["failedPredicates"],receipt=name+"-"+n+"-plaque.json",fullPNG=q["fullPNG"],fullSHA=q["fullSHA"],crop=q["crop"]));save("visual-failures.json",visual_failures)
 return q
def native_event_times(rows):
 return bool(rows) and all(type(v[k]) in (int,float) and math.isfinite(v[k]) and v[k]>=0 for v in rows for k in ("nativeTime","observedTime")) and all(v["nativeTime"]<=v["observedTime"] for v in rows) and all(a["nativeTime"]<=b["nativeTime"] and a["observedTime"]<=b["observedTime"] for a,b in zip(rows,rows[1:]))
def exact_touch_stream_legacy(q,mixed):
 rows=q["rows"]
 if q["rawBefore"]!=q["rawAfter"] or q["writesBefore"]!=q["writesAfter"] or q["attemptsBefore"]!=q["attemptsAfter"] or "Authored local" in q["hitAfter"] or len(rows)!=(4 if mixed else 2) or not native_event_times(rows):return False
 if not all(v["trusted"] is True and v["type"]=="touch" and v["target"] in ("instrument",None) and type(v["id"]) is int and v["id"]>=0 and type(v["primary"]) is bool and type(v["button"]) is int and type(v["buttons"]) is int for v in rows):return False
 count=2 if mixed else 1;downs=rows[:count];ups=rows[count:]
 if not all(v["kind"]=="pointerdown" and v["button"]==0 and v["buttons"]==1 and v["ray"]["owned"] is True for v in downs) or len({v["id"] for v in downs})!=count or [v["primary"] for v in downs]!=([True,False] if mixed else [True]):return False
 if {v["id"] for v in ups}!={v["id"] for v in downs} or len({v["id"] for v in ups})!=count:return False
 before={v["id"]:v for v in downs}
 return all(v["kind"] in (("pointerup","pointercancel") if mixed else ("pointercancel",)) and v["buttons"]==0 and v["primary"] is before[v["id"]]["primary"] and (v["button"]==0 if v["kind"]=="pointerup" else v["button"] in (-1,0)) and before[v["id"]]["nativeTime"]<=v["nativeTime"] for v in ups)
def exact_touch_stream(q,mixed):
 try:
  if not exact_touch_stream_legacy(q,mixed):return False
  phases=q["phases"];a,b,c=phases;rows=q["rows"];roster=q["sourceRoster"];native=c["native"]
  if [x["name"] for x in phases]!=["before","down","terminal"] or a["native"]!=[] or b["native"]!=native[:len(b["native"])] or not native_event_times(native) or not native_phase_valid(a,b) or not native_phase_valid(b,c):return False
  if [v for v in native if v["kind"] in ("pointerdown","pointerup","pointercancel")]!=rows or [v["kind"] for v in b["native"] if v["kind"] not in ("gotpointercapture",)]!=["pointerdown"]*(2 if mixed else 1):return False
  if any(v["id"]!=v["pointerId"] or v["type"]!=v["pointerType"] for v in rows):return False
  if not pointer_phase_prefix(phases,roster) or not pointer_phase_host(q,phases) or not all(v["pointerType"]=="touch" for v in native):return False
  if not all(type(q[k+suffix]) is str if k=="raw" else type(q[k+suffix]) is int and q[k+suffix]>=0 for k in ("raw","writes","attempts") for suffix in ("Before","After")) or not all(q[k+suffix]==v["evidence"][k] for k in ("raw","writes","attempts") for suffix,v in (("Before",a),("After",c))):return False
  starts={v["pointerId"]:v for v in rows if v["kind"]=="pointerdown"};return all(v["pointerId"] in starts and v["primary"] is starts[v["pointerId"]]["primary"] for v in native) and all(v["ray"]["hit"]["sourceNode"]=="sealed_central_cover" and v["ray"]["hit"]["action"] is None for v in starts.values())
 except (KeyError,TypeError,IndexError,ValueError,AssertionError):return False

def actual_theme(p):
 return p.evaluate("""async k=>{const native=await navigator.locks.query(),held=native.held.filter(x=>x.name===k),pending=native.pending.filter(x=>x.name===k);return {callbacks:qaCallback,boundary:qaBoundary,underlying:qaUnderlying,sequence:qaRenderSeq,raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,reads:qaReads,passive:qaPassive(),held:held.map(x=>x.name),nativeLease:{held,pending},authority:document.querySelector('#authority').textContent,frame:qaCurrentNativeFrame(),contextId:qaCurrentContextID(),storage:qaStoreEvents}}""",key)
def theme_position_bound(case):
 # Native passive preposition and strict physical theme action are separate.
 try:
  p=case["preposition"];x,y=p["before"],p["after"];a,b=case["before"],case["evidence"];l,r=p["layoutBefore"],p["layoutAfter"];c,d=case["actionBefore"],case["actionAfter"];doc=case["documentBefore"]
  def finite(v):return type(v) in (int,float) and math.isfinite(v)
  def vec(v,n):return type(v) is list and len(v)==n and all(finite(z) for z in v)
  def absolute(rect,scroll):return [rect[0]+scroll[0],rect[1]+scroll[1],*rect[2:]]
  def own(l):
   q=l["button"];pt=q["point"];bb=q["rect"];v=l["viewport"]
   return q["owned"] is q["enabled"] is q["connected"] is True and q["tag"]=="BUTTON" and q["id"]=="theme" and 0<=bb[0]<bb[0]+bb[2]<=v[0] and 0<=bb[1]<bb[1]+bb[3]<=v[1] and pt==[math.floor(bb[0]+bb[2]/2),math.floor(bb[1]+bb[3]/2)]
  def layout(l,state):
   f=state["frame"];q=l["button"]
   return typed_current_frame(f) and l["documentURL"]==f["documentURL"]==doc["documentKey"][3] and l["timeOrigin"]==f["timeOrigin"] and l["topDocument"] is True and vec(l["scroll"],2) and l["scroll"]==l["rootScroll"] and vec(l["viewport"],2) and l["viewport"]==f["viewport"] and vec(l["visual"],5) and l["visual"][0:2]==[0,0] and l["visual"][4]==1 and q["id"]=="theme" and q["tag"]=="BUTTON" and q["connected"] is q["enabled"] is True and vec(q["rect"],4) and min(q["rect"][2:])>0 and type(q["owned"]) is bool and vec(q["point"],2) and all(type(z) is int for z in q["point"]) and finite(l["observedTime"]) and type(l["events"]) is list
  if p["method"]!="locator.scroll_into_view_if_needed" or p["selector"]!="#theme" or p["documentBefore"]!=p["documentAfter"] or p["documentAfter"]!=doc or case["documentAfter"]!=doc:return False
  if not all(layout(z,s) for z,s in ((l,x),(r,y),(c,a),(d,b))) or not own(r) or not own(c):return False
  if l["theme"]!=r["theme"] or r["theme"]!=c["theme"] or c["theme"]==case["target"] or d["theme"]!=case["target"] or {c["theme"],d["theme"]}!={"dark","light"}:return False
  frames=[z["frame"] for z in (x,y,a,b)]
  stable=("documentURL","timeOrigin","sceneUUID","cameraUUID","sourceUUID","topDocument","rendererUUIDOwner","camera","backing","viewport")
  if not all(all(f[k]==frames[0][k] for k in stable) for f in frames) or not all(z["contextId"]==x["contextId"] for z in (y,a,b)):return False
  if not all(all(z[k]==x[k] for k in ("raw","reads","writes","attempts","sequence","passive","nativeLease","held","authority","storage")) for z in (y,a)) or not all(b[k]==a[k] for k in ("raw","writes","attempts","nativeLease","held","authority","storage")):return False
  if not all(type(x[k]) is int and x[k]>=0 for k in ("reads","writes","attempts","sequence","contextId")) or not type(x["raw"]) is str or not all(f["sequence"]==s["sequence"] for f,s in zip(frames,(x,y,a,b))):return False
  lease=x["nativeLease"];h=lease["held"];auth="Another station tab owns the writer lease" if case["name"]=="healthy-read-only" else "Exclusive writer lease" if case["name"]=="healthy-writer" else None
  if auth is None or x["authority"]!=auth or lease["pending"]!=[] or len(h)!=1 or h[0]["name"]!="bts.instrument.11-10.current.v1" or h[0]["mode"]!="exclusive" or type(h[0]["clientId"]) is not str or not h[0]["clientId"] or x["held"]!=[h[0]["name"]]:return False
  if absolute(frames[0]["rect"],l["scroll"])!=absolute(frames[1]["rect"],r["scroll"]) or absolute(l["button"]["rect"],l["scroll"])!=absolute(r["button"]["rect"],r["scroll"]):return False
  if r["scroll"]!=c["scroll"] or c["scroll"]!=d["scroll"] or r["visual"]!=c["visual"] or c["visual"]!=d["visual"] or not frames[1]["rect"]==frames[2]["rect"]==frames[3]["rect"] or r["button"]!=c["button"]:return False
  times=[doc["receiptCompletedMonotonicNs"],p["issueNs"],p["returnedNs"],p["observedNs"],case["issueNs"],case["observedNs"]]
  if not all(type(z) is int and z>=0 for z in times) or times!=sorted(times):return False
  native=[frames[0]["observedTime"],l["observedTime"],frames[1]["observedTime"],r["observedTime"],frames[2]["observedTime"],c["observedTime"],frames[3]["observedTime"],d["observedTime"]]
  if not all(finite(z) for z in native) or native!=sorted(native):return False
  if l["events"]!=[] or r["events"]!=c["events"] or d["events"][:len(c["events"])]!=c["events"]:return False
  sc=r["events"];act=d["events"][len(sc):]
  def event(v):
   return v["trusted"] is v["topDocument"] is True and v["documentURL"]==l["documentURL"] and v["timeOrigin"]==l["timeOrigin"] and finite(v["nativeTime"]) and finite(v["observedTime"]) and 0<=v["nativeTime"]<=v["observedTime"] and vec(v["scroll"],2)
  if not all(event(v) for v in sc+act) or [v["observedTime"] for v in sc+act]!=sorted(v["observedTime"] for v in sc+act):return False
  if [v["nativeTime"] for v in sc+act]!=sorted(v["nativeTime"] for v in sc+act) or not all(l["observedTime"]<=v["nativeTime"] for v in sc) or not all(c["observedTime"]<=v["nativeTime"] for v in act):return False
  if l["scroll"]!=r["scroll"]:
   if not sc or sc[-1]["scroll"]!=r["scroll"]:return False
  elif sc:return False
  if not all(v["kind"]=="scroll" and v["root"] is True and l["observedTime"]<=v["observedTime"]<=r["observedTime"] for v in sc):return False
  point=c["button"]["point"]
  if case["actionPoint"]!=point or [v["kind"] for v in act]!=["pointerdown","pointerup","click"]:return False
  # Pinned Chromium 158 mouse click builds PointerEventInit with pointerId/type but not isPrimary.
  # The trusted down/up remain primary; the distinct native click has the default false.
  for v in act:
   if not (v["target"]=="theme" and v["tag"]=="BUTTON" and v["owner"] is True and v["root"] is False and v["scroll"]==c["scroll"] and v["point"]==point and v["button"]==0 and type(v["button"]) is int and v["pointerType"]=="mouse" and v["primary"] is (v["kind"]!="click") and c["observedTime"]<=v["observedTime"]<=d["observedTime"]):return False
  if [z["buttons"] for z in act]!=[1,0,0] or not all(type(z["buttons"]) is int and type(z["pointerId"]) is int and z["pointerId"]>0 for z in act) or len({z["pointerId"] for z in act})!=1:return False
  under=b["underlying"];cb=b["callbacks"];ids=[z["id"] for z in cb];roster=case["drawRoster"]
  if not under or not cb or len(set(ids))!=len(ids) or roster!=[dict(callbackId=z["callbackId"],before=z["sequenceBefore"],after=z["sequence"]) for z in under]:return False
  uids=[z["callbackId"] for z in under]
  if None not in uids or [v for v in uids if v is not None]!=ids or uids!=([None]*uids.count(None)+ids):return False
  if under[0]["sequenceBefore"]!=a["sequence"] or under[-1]["sequence"]!=b["sequence"]:return False
  for i,u in enumerate(under):
   if type(u["sequenceBefore"]) is not int or type(u["sequence"]) is not int or u["sequence"]!=u["sequenceBefore"]+1 or (i and u["sequenceBefore"]!=under[i-1]["sequence"]) or any(u[k]!=a[k] for k in ("raw","writes","attempts","authority","contextId")) or any(u[k]!=frames[2][k] for k in ("sceneUUID","cameraUUID","sourceUUID","documentURL","timeOrigin")):return False
   if not finite(u["localStarted"]) or not finite(u["localCompleted"]) or not act[-1]["observedTime"]<=u["localStarted"]<=u["localCompleted"]<=d["observedTime"]:return False
  return all(u["localCompleted"]<=cb[0]["started"] for u in under if u["callbackId"] is None)
 except (KeyError,TypeError,ValueError,IndexError,AssertionError):return False


# Native browser root scroll, then physical click at already-owned coordinates.
def theme_position_install(p):
 p.evaluate("""()=>{const b=document.querySelector('#theme');if(window.qaThemePositionHandler)throw Error('theme-position observer already installed');window.qaThemePositionEvents=[];const scroll=()=>[window.scrollX,window.scrollY];const fn=e=>{const z={kind:e.type,trusted:e.isTrusted,topDocument:window===top,documentURL:location.href,timeOrigin:performance.timeOrigin,nativeTime:e.timeStamp,observedTime:performance.now(),scroll:scroll(),root:e.target===document||e.target===window||e.target===document.scrollingElement};if(e.type!=='scroll'){const h=document.elementFromPoint(e.clientX,e.clientY);Object.assign(z,{target:e.target.id||'',tag:e.target.tagName||'',owner:e.target===b&&h===b,point:[e.clientX,e.clientY],button:e.button,buttons:e.buttons,pointerType:e.pointerType,primary:e.isPrimary,pointerId:e.pointerId})}qaThemePositionEvents.push(z)};window.qaThemePositionHandler=fn;for(const n of ['scroll','pointerdown','pointerup','click'])document.addEventListener(n,fn,true)}""")
def theme_position_layout(p):
 return p.evaluate("""()=>{const b=document.querySelector('#theme'),r=b.getBoundingClientRect(),v=visualViewport,root=document.scrollingElement,point=[Math.floor(r.x+r.width/2),Math.floor(r.y+r.height/2)],hit=document.elementFromPoint(...point);return {documentURL:location.href,timeOrigin:performance.timeOrigin,topDocument:window===top,scroll:[scrollX,scrollY],rootScroll:[root.scrollLeft,root.scrollTop],viewport:[innerWidth,innerHeight],visual:[v.offsetLeft,v.offsetTop,v.width,v.height,v.scale],theme:document.documentElement.dataset.theme,button:{id:b.id,tag:b.tagName,connected:b.isConnected,enabled:!b.disabled,rect:[r.x,r.y,r.width,r.height],point,owned:hit===b},events:qaThemePositionEvents,observedTime:performance.now()}}""")
def prepare_theme_position(p):
 theme_position_install(p);doc=binding(p);a=actual_theme(p);la=theme_position_layout(p)
 issued=time.monotonic_ns();p.locator("#theme").scroll_into_view_if_needed(timeout=10000);returned=time.monotonic_ns();settle(p)
 b=actual_theme(p);lb=theme_position_layout(p);end=binding(p);observed=time.monotonic_ns()
 z=dict(method="locator.scroll_into_view_if_needed",selector="#theme",before=a,after=b,layoutBefore=la,layoutAfter=lb,documentBefore=doc,documentAfter=end,issueNs=issued,returnedNs=returned,observedNs=observed)
 theme_positions.append(z);save("theme-position.json",theme_positions)
 assert lb["button"]["owned"] is lb["button"]["enabled"] is lb["button"]["connected"] is True
 return z

def theme_callback(p,target,read_only=False):
 pre=prepare_theme_position(p);p.evaluate("qaInstallBoundary()");p.evaluate("qaResetTheme()");old=raw(p);w=writes(p);doc=binding(p);before=actual_theme(p);la=theme_position_layout(p);point=la["button"]["point"];assert la["button"]["owned"] is True and la["theme"]!=target
 issue=time.monotonic_ns();p.mouse.click(*point);wait(p);assert p.locator("html").get_attribute("data-theme")==target;p.wait_for_function("qaCallback.some(x=>x.ran&&Number.isInteger(x.sequenceAfter))");settle(p);o=actual_theme(p);lb=theme_position_layout(p);observed=time.monotonic_ns();end=binding(p)
 case=dict(name="healthy-read-only" if read_only else "healthy-writer",target=target,evidence=o,before=before,documentBefore=doc,documentAfter=end,issueNs=issue,observedNs=observed,preposition=pre,actionBefore=la,actionAfter=lb,actionPoint=point,drawRoster=[dict(callbackId=z["callbackId"],before=z["sequenceBefore"],after=z["sequence"]) for z in o["underlying"]])
 theme_proofs.append(case);save("theme-proof.json",theme_proofs)
 assert theme_position_bound(case)
 assert p.evaluate("seriesCardInspection.writable()")!=read_only and o["callbacks"] and o["raw"]==old and o["writes"]==w and o["held"]==[key] and o["passive"]["canvasVisible"] and o["passive"]["reviewVisible"] and exact_svg_visibility(o["passive"],True)
 for cb in o["callbacks"]:
  b=[x for x in o["boundary"] if x["callbackId"]==cb["id"]];u=[x for x in o["underlying"] if x["callbackId"]==cb["id"]]
  assert len(b)==len(u)==1 and shared_matte_bound(u[0],cb,target,case) and b[0]["returned"] is True and b[0]["thrown"] is None and b[0]["before"]["reads"]+1==b[0]["after"]["reads"] and cb["sequenceAfter"]==cb["sequenceBefore"]+1 and cb["rawBefore"]==cb["rawAfter"]==old and exact_svg_visibility(b[0]["before"],True) and exact_svg_visibility(b[0]["after"],True) and exact_svg_visibility(u[0],True)
 p.evaluate("""()=>{for(const n of ['scroll','pointerdown','pointerup','click'])document.removeEventListener(n,qaThemePositionHandler,true);delete window.qaThemePositionHandler}""")
 step("actual original shared healthy callback")

def exact_svg_visibility(q,shown):
 try:
  texts=["DETACHED IDEAL PAPER CARD",None,"R1","R2","3.3 kΩ","6.8 kΩ","1 V","normalized paper reference","NO FIXTURE CONNECTION"]
  box=q["chartBox"];assert type(box) is list and len(box)==2 and all(type(x) in (int,float) and math.isfinite(x) for x in box)
  assert type(q["chartHidden"]) is bool and type(q["chartChildren"]) is int and type(q["chartText"]) is list
  if not shown:return q["chartHidden"] is True and q["chartDisplay"]=="none" and box==[0,0] and q["chartChildren"]==0 and q["chartText"]==[]
  t=q["chartText"];return q["chartHidden"] is False and q["chartDisplay"]=="block" and min(box)>0 and len(t)==9 and t[1] in ("CONTINUOUS SERIES","OPEN GAP") and t[:1]+[None]+t[2:]==texts and q["chartChildren"]==(20 if t[1]=="OPEN GAP" else 18)
 except (KeyError,TypeError,AssertionError):return False
def original_pose_same(a,b,visibility=True):
 try:
  roster=("proposed_fixture_anchor","nominal_baseplate","fixed_upper_bridge_shroud","sealed_central_cover","detached_display_glass","circuit_card_display_anchor","detached_card_select_badge")
  assert set(a["original"])==set(b["original"])==set(roster)
  for n in roster:
   x,y=a["original"][n],b["original"][n]
   assert type(x["uuid"]) is str and x["uuid"] and x["uuid"]==y["uuid"] and x["name"]==y["name"]==n and all(x[k]==y[k] and type(x[k]) is list and len(x[k])==l and all(type(v) in (int,float) and math.isfinite(v) for v in x[k]) for k,l in (("world",16),("localMatrix",16),("position",3),("quaternion",4),("scale",3))) and (not visibility or x["visible"] is y["visible"])
  return a["sceneUUID"]==b["sceneUUID"] and a["cameraUUID"]==b["cameraUUID"] and a["sourceUUID"]==b["sourceUUID"] and a["historyUUID"]==b["historyUUID"] and a["paper"]["uuid"]==b["paper"]["uuid"]
 except (KeyError,TypeError,AssertionError):return False
def stale_original_hidden(a,b):
 return original_pose_same(a,b,False) and b["sourceVisible"] is True and b["historyVisible"] is False and b["paper"]["visible"] is False and b["referenceLabelVisible"] is True and not b["reviewVisible"] and exact_svg_visibility(b,False)
def exact_bitmap(q):return q==[]
def stale_callback(p,other,external):
 old=raw(p);w=writes(p);p.evaluate("()=>{qaResetTheme();qaHoldShared=true;qaSuppress=true}");p.locator("#theme").click();p.wait_for_function("qaCallback.some(x=>x.held&&!x.ran)&&typeof qaSharedResume==='function'");settle(p);pre=actual_theme(p);raw_set(other,external,p);p.wait_for_function("qaStoreEvents.some(x=>x.suppressed&&x.relevant)");drift=actual_theme(p)
 release_gate(p,"original-shared","qaSharedResume()");p.wait_for_function("qaCallback.some(x=>x.ran&&Number.isInteger(x.sequenceAfter))");lease_free(p);o=actual_theme(p)
 row=dict(name="stale-controlled-actual-peer",pre=pre,drift=drift,evidence=o,firstPublicGetters=None);theme_proofs.append(row);save("theme-proof.json",theme_proofs);shot(p,"shared-stale-before-getter")
 assert drift["raw"]==external and drift["passive"]["reviewVisible"] and drift["passive"]["canvasVisible"] and drift["sequence"]==pre["sequence"] and o["raw"]==external and o["writes"]==w and o["held"]==[] and o["sequence"]==drift["sequence"] and len(o["callbacks"])==1 and not [x for x in o["underlying"] if x["callbackId"] is not None] and exact_svg_visibility(pre["passive"],True) and exact_svg_visibility(drift["passive"],True) and exact_svg_visibility(o["passive"],False),row
 cb=o["callbacks"][0];b=next(x for x in o["boundary"] if x["callbackId"]==cb["id"]);a=b["after"];assert b["returned"] is False and b["thrown"] is None and b["before"]["reads"]+1==a["reads"] and cb["rawBefore"]==cb["rawAfter"]==external and a["canvasHeld"] and not a["canvasVisible"] and not a["reviewVisible"] and a["paper"]["visible"] is False and stale_original_hidden(b["before"],a) and a["identity"]=="Unknown saved state" and "No recovered paper-card report." in a["chart"] and a["resultExportDisabled"] and a["rawExportDisabled"] and a["journalRows"]==0 and exact_svg_visibility(b["before"],True) and exact_svg_visibility(a,False) and a["reportRows"]==0
 row["firstPublicGetters"]=unknown(p);save("theme-proof.json",theme_proofs);step("actual original stale shared callback refused before getter")
def loss(p):
 p.evaluate("()=>{qaGL=[];window.qaLoss=document.querySelector('#instrument').getContext('webgl2').getExtension('WEBGL_lose_context');if(!qaLoss)throw Error('Native context-loss extension unavailable');qaLoss.loseContext()}");p.wait_for_function("document.querySelector('#instrument').getContext('webgl2').isContextLost()&&qaGL.some(e=>e.trusted&&e.type==='webglcontextlost'&&e.lost)");lease_free(p)
def restore(p,known=True):
 p.evaluate("qaLoss.restoreContext()");p.wait_for_function("!document.querySelector('#instrument').getContext('webgl2').isContextLost()&&qaGL.some(e=>e.trusted&&e.type==='webglcontextrestored'&&!e.lost)");settle(p);assert p.evaluate("qaGL")==[{"type":"webglcontextlost","trusted":True,"lost":True},{"type":"webglcontextrestored","trusted":True,"lost":False}]
 if known:p.wait_for_function("seriesCardInspection.writable()&&document.querySelector('#instrument').dataset.unrecoveredGraphics==='clear'")

def native_pointer_guard(p,point):
 # Actual Chromium JS-created events are untrusted; refuse before vendor
 # capture/authority access. Genuine native mouse down stays active through
 # direct document same-ID events, then genuine up is the planned single move.
 lease0=p.evaluate("async k=>(await navigator.locks.query()).held.filter(x=>x.name===k)",key);error0=len(errors);assert len(lease0)==1 and lease0[0]["mode"]=="exclusive"
 init=p.evaluate("""([x,y])=>{const c=document.querySelector('#instrument'),abort=new AbortController(),opts={signal:abort.signal},capture={...opts,capture:true},rows=[],bubble=[],unrelated=[];
 const entry=e=>({type:e.type,trusted:e.isTrusted,id:e.pointerId,primary:e.isPrimary,button:e.button,buttons:e.buttons,pointerType:e.pointerType,target:e.target===document?'document':e.target.id,current:e.currentTarget===document?'document':e.currentTarget.id,x:e.clientX,y:e.clientY});
 for(const t of ['pointerdown','pointermove','pointerup','pointercancel']){document.addEventListener(t,e=>{if(!e.isTrusted)rows.push(entry(e))},capture);c.addEventListener(t,e=>{if(!e.isTrusted)bubble.push(entry(e))},opts);document.addEventListener(t,e=>{if(!e.isTrusted)unrelated.push(entry(e))},opts)}
 const snap=id=>({id,hasCapture:c.hasPointerCapture(id),raw:qaPeek('bts.instrument.11-10.current.v1'),reads:qaReads,writes:qaWrites,attempts:qaAttempts,draws:qaRenderSeq,scene:qaPassive(),camera:{position:qaFrame.camera.position.toArray(),quaternion:qaFrame.camera.quaternion.toArray(),zoom:qaFrame.camera.zoom},authority:document.querySelector('#authority').textContent,hit:document.querySelector('#source-hit').textContent});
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
 p.evaluate("""async()=>{const {T,firstHit}=await import('/equipment-prototypes/11-10/current/rig.mjs');window.qaPointer=[];window.qaCaptureEvents=[];window.qaCaptureArmed=false;window.qaProjectedHit=(x,y)=>{const sc=qaFrame.scene,c=qaFrame.camera,cn=document.querySelector('#instrument'),r=cn.getBoundingClientRect(),g=sc.getObjectByName('Original_MICROLED_CONCEPT_metric_source'),h=sc.getObjectByName('Original_MICROLED_CONCEPT_Palace_dormant_comparator'),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(x-r.x)/r.width-1,1-2*(y-r.y)/r.height),c);let label=sc.children.find(o=>o.visible&&o.name.startsWith('Authored_title_'))?.name??'';let tag=label.replace('Authored_title_',''),review=['overview','front','shell','display','badge','plan'].includes(tag);const hit=firstHit(ray,{root:g},[h,...sc.children.filter(o=>o.name.startsWith('Authored_'))],review),o=hit?sc.getObjectByProperty('uuid',hit.uuid):null;let root=o;while(root&&root!==g&&root!==h)root=root.parent;const owner=o?.isMesh&&root?{uuid:o.uuid,index:o.userData.sourceNodeIndex,originalName:o.userData.originalNodeName,nodeName:o.name,rootUUID:root.uuid,world:o.matrixWorld.elements.slice()}:null;return {pose:tag,review,owned:document.elementFromPoint(x,y)===cn,hit,owner,sceneUUID:sc.uuid,cameraUUID:c.uuid,sourceUUID:g.uuid,historyUUID:h.uuid,frameSequence:qaFrame.sequence,rayOrigin:ray.ray.origin.toArray(),rayDirection:ray.ray.direction.toArray(),camera:[c.position.toArray(),c.quaternion.toArray(),c.zoom,c.projectionMatrix.elements.slice()],rect:[r.x,r.y,r.width,r.height]}};
 window.qaNativeFrame=qaCurrentNativeFrame;const take=e=>({kind:e.type,trusted:e.isTrusted,nativeTime:e.timeStamp,observedTime:performance.now(),x:e.clientX,y:e.clientY,target:e.target.id??null,pointerId:e.pointerId,primary:e.isPrimary,button:e.button,buttons:e.buttons,pointerType:e.pointerType,ray:e.target===document.querySelector('#instrument')?qaProjectedHit(e.clientX,e.clientY):null,frame:qaNativeFrame(),targetDocument:e.target===document,reads:qaReads,writes:qaWrites,attempts:qaAttempts,raw:qaPeek('bts.instrument.11-10.current.v1'),authority:document.querySelector('#authority').textContent,targetNode:e.target.nodeName,currentDocument:e.currentTarget===document,targetInstrument:e.target===document.querySelector('#instrument'),sourceUUID:qaFrame.scene.getObjectByName('Original_MICROLED_CONCEPT_metric_source')?.uuid??null,cameraUUID:qaFrame.camera.uuid,sceneUUID:qaFrame.scene.uuid});if(window.qaPointerStop)qaPointerStop.abort();const controller=new AbortController();window.qaPointerStop=controller;for(const kind of ['pointerdown','pointerup','pointermove','pointercancel','gotpointercapture','lostpointercapture'])document.addEventListener(kind,e=>{if(!e.isTrusted)return;const row=take(e);qaPointer.push(row);if(qaCaptureArmed)qaCaptureEvents.push({...row,targetNode:e.target.nodeName,currentDocument:e.currentTarget===document,targetInstrument:e.target===document.querySelector('#instrument'),sourceUUID:qaFrame.scene.getObjectByName('Original_MICROLED_CONCEPT_metric_source')?.uuid??null,cameraUUID:qaFrame.camera.uuid,sceneUUID:qaFrame.scene.uuid})},{capture:true,signal:controller.signal})}""")
def source_scene_roster(p):
 return p.evaluate("""()=>{const {scene,camera,sequence}=qaFrame,g=scene.getObjectByName('Original_MICROLED_CONCEPT_metric_source'),rows=[];g.traverse(o=>{if(o.isMesh&&Number.isInteger(o.userData.sourceNodeIndex))rows.push({uuid:o.uuid,index:o.userData.sourceNodeIndex,originalName:o.userData.originalNodeName,nodeName:o.name,rootUUID:g.uuid,world:o.matrixWorld.elements.slice()})});return {sceneUUID:scene.uuid,cameraUUID:camera.uuid,sourceUUID:g.uuid,frameSequence:sequence,meshes:rows.sort((a,b)=>a.index-b.index)}}""")
def mesh_owner_matches(ray,roster):
 try:
  h=ray["hit"];o=ray["owner"]
  def vec(a,n):return type(a) is list and len(a)==n and all(type(x) in (float,int) and math.isfinite(x) for x in a)
  if not h or not o or ray["sceneUUID"]!=roster["sceneUUID"] or ray["cameraUUID"]!=roster["cameraUUID"] or ray["sourceUUID"]!=roster["sourceUUID"] or type(ray["frameSequence"]) is not int or not vec(ray["rayOrigin"],3) or not vec(ray["rayDirection"],3) or not vec(h["point"],3) or not math.isclose(math.hypot(*ray["rayDirection"]),1,abs_tol=1e-9):return False
  if type(o["index"]) is not int or type(o["uuid"]) is not str or not o["uuid"] or not vec(o["world"],16) or o["rootUUID"]!=roster["sourceUUID"] or o["uuid"]!=h["uuid"] or o["originalName"]!=h["sourceNode"] or o["nodeName"]!=h["node"]:return False
  matches=[v for v in roster["meshes"] if v["index"]==o["index"]]
  return matches==[o] and math.dist([a+h["distance"]*b for a,b in zip(ray["rayOrigin"],ray["rayDirection"])],h["point"])<1e-6
 except (KeyError,TypeError,ValueError):return False
def pointer_canvas(p):
 old=p.locator("#instrument").get_attribute("style");vp=p.viewport_size
 p.evaluate("window.scrollTo(0,0)")
 p.locator("#instrument").evaluate("c=>c.style.cssText='position:fixed;left:120px;top:80px;width:800px;height:600px;aspect-ratio:auto;max-width:none;max-height:none;margin:0;padding:0;border:0;z-index:2147483000;box-sizing:border-box'")
 p.wait_for_function("(()=>{const c=document.querySelector('#instrument'),r=c.getBoundingClientRect();return r.width===800&&r.height===600&&c.width===800&&c.height===600})()");settle(p)
 return old,vp
def pointer_unfix(p,old):
 p.locator("#instrument").evaluate("(c,s)=>s===null?c.removeAttribute('style'):c.setAttribute('style',s)",old[0]);p.set_viewport_size(old[1]);settle(p)
def projected_target(p,name,local):
 return p.evaluate("""([n,l])=>{const c=qaFrame.camera,s=qaFrame.scene,cn=document.querySelector('#instrument'),r=cn.getBoundingClientRect(),o=s.getObjectByName(n),w=c.position.clone().set(...l).applyMatrix4(o.matrixWorld),v=w.clone().project(c),point=[r.x+(v.x+1)*r.width/2,r.y+(1-v.y)*r.height/2];return {name:n,local:l,sourceUUID:s.getObjectByName("Original_MICROLED_CONCEPT_metric_source").uuid,nodeUUID:o.uuid,worldMatrix:o.matrixWorld.elements.slice(),world:w.toArray(),viewMatrix:c.matrixWorldInverse.elements.slice(),projectionMatrix:c.projectionMatrix.elements.slice(),rect:[r.x,r.y,r.width,r.height],point,ndc:v.toArray(),rows:[-.5,0,.5].flatMap(dx=>[-.5,0,.5].map(dy=>{const q=[Math.fround(point[0]+dx),Math.fround(point[1]+dy)];return {point:q,...qaProjectedHit(...q)}}))}}""",[name,local])

def unknown(p,held=True,damaged=False):
 q=p.evaluate("""()=>({snapshot:seriesCardInspection.snapshot(),diagnostic:seriesCardInspection.diagnostic(),metrics:seriesCardInspection.metrics(),project:seriesCardInspection.project('detached_card_select_badge'),writable:seriesCardInspection.writable(),canExport:seriesCardInspection.canExport(),canRepair:seriesCardInspection.canRepair(),hit:seriesCardInspection.hit(),passive:qaPassive()})""")
 assert all(q[k] is None for k in ("snapshot","diagnostic","metrics","project","hit")) and q["writable"] is False and q["canExport"] is damaged and q["canRepair"] is damaged
 passive_unknown(q["passive"],held);return q
def passive_unknown(a,held=None):
 assert a["identity"]==a["custody"]==a["mark"]=="Unknown saved state" and a["reviewVisible"] is False and a["sourceVisible"] is True and a["paper"]["visible"] is False and a["historyVisible"] is False and a["referenceLabelVisible"] is True and exact_svg_visibility(a,False) and a["reportRows"]==a["journalRows"]==0 and a["form"]==[dict(value="",disabled=True)]
 if held is not None:assert a["canvasHeld"] is held and a["canvasVisible"] is (not held)
def native_touch_negative(p,point):
 # Actual Chromium input stream (CDP), not dispatchEvent or forged trust.
 cdp=p.context.new_cdp_session(p);x,y=point;roster=source_scene_roster(p)
 try:
  for mixed,name,points in ((True,"touch-multipointer",[{"x":x,"y":y,"id":11},{"x":x+3,"y":y,"id":12}]),(False,"touch-cancel",[{"x":x+3,"y":y,"id":21}])):
   p.evaluate("qaPointer=[]");a=dict(name="before",**native_phase(p,"qaPointer"));old=a["evidence"]["raw"];w=a["evidence"]["writes"];attempts=a["evidence"]["attempts"];hit0=p.locator("#source-hit").inner_text();proof=dict(name="actual-mixed-nonprimary-pair" if mixed else "actual-primary-cancel",phases=[a],sourceRoster=roster,issueMonotonicNs=time.monotonic_ns(),rawBefore=old,writesBefore=w,attemptsBefore=attempts,hitBefore=hit0);save(name+".json",proof)
   cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":points})
   b=dict(name="down",**native_phase(p,"qaPointer"));proof["phases"].append(b);save(name+".json",proof)
   cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd" if mixed else "touchCancel","touchPoints":[]});settle(p);c=dict(name="terminal",**native_phase(p,"qaPointer"));proof["phases"].append(c)
   rows=[dict(v,id=v["pointerId"],type=v["pointerType"]) for v in c["native"] if v["kind"] in ("pointerdown","pointerup","pointercancel")];c["native"]=[dict(v,id=v["pointerId"],type=v["pointerType"]) for v in c["native"]];b["native"]=[dict(v,id=v["pointerId"],type=v["pointerType"]) for v in b["native"]]
   proof.update(rows=rows,rawAfter=c["evidence"]["raw"],writesAfter=c["evidence"]["writes"],attemptsAfter=c["evidence"]["attempts"],hitAfter=p.locator("#source-hit").inner_text(),observedMonotonicNs=time.monotonic_ns());save(name+".json",proof);assert exact_touch_stream(proof,mixed),proof
 finally:cdp.detach()
 step("actual trusted mixed primary/nonprimary and canceled touch negative")
def early_state(p):
 return p.evaluate("""async k=>{const nativeLease=await navigator.locks.query();return {raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,reads:qaReads,draws:qaRenderSeq,controller:typeof seriesCardInspection,blobs:qaBlobs.length,sourceAttempts:qaSourceAttempts,sourceFetches:qaSourceFetches,body:qaSourceBody,events:qaStoreEvents,authority:document.querySelector('#authority').textContent,identity:document.querySelector('#fixture').textContent,canvas:document.querySelector('#instrument').dataset.unrecoveredGraphics,visible:getComputedStyle(document.querySelector('#instrument')).visibility==='visible',scene:qaPassive(),held:nativeLease.held.filter(l=>l.name===k).map(l=>({name:l.name,mode:l.mode})),nativeLease:{held:nativeLease.held.filter(l=>l.name===k),pending:nativeLease.pending.filter(l=>l.name===k)},lockEntered:qaLockEntered,lockPassed:qaLockPassed,fontWait:qaFontWait,fontReleased:qaFontReleased,fileWaiting:qaFileWaiting,sourceWait:qaSourceWait}}""",key)
def early(p,other,kind,gate):
 label=page_labels[p];old=raw(p);assert old==fixtures["nominal"]["raw"];p.wait_for_function("qaFontWait" if gate=="font" else "qaSourceWait")
 net=ensure_station_network(p,label,want_blob=gate=="font",gate="early-"+gate,receipt_name=label+"-network.json");before=early_state(p);save(label+"-before.json",before)
 assert before["writes"]==before["attempts"]==before["draws"]==0 and before["controller"]=="undefined" and not before["held"] and before["reads"]>=2 and len(before["sourceAttempts"])==7 and all(x["reads"]>=2 and x["writes"]==0 for x in before["sourceAttempts"]) and before["blobs"]==int(gate=="font"),before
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
 ready={"source":before["sourceWait"] and held_body_valid(before["body"],"held") and before["blobs"]==0 and before["controller"]=="undefined" and before["draws"]==0,"font":before["fontWait"] and not before["fontReleased"] and before["controller"]=="undefined" and before["draws"]==0,"lock":before["lockEntered"]==1 and before["lockPassed"]==0 and before["controller"]=="undefined","file":before["fileWaiting"]==1 and before["controller"]=="object" and before["scene"] is not None and exact_svg_visibility(before["scene"],True)}[gate]
 peerBefore=dict(raw=raw(other),writes=writes(other),available=probe(other),held=other.evaluate("async k=>(await navigator.locks.query()).held.filter(l=>l.name===k).map(l=>({name:l.name,mode:l.mode}))",key))
 row=dict(gate=gate,before=before,peerBefore=peerBefore,namedReady=ready,preNetwork=preNet["receiptName"],peerNetwork="departure-peer-"+gate+"-network.json",complete=False);departures.append(row);save("departures.json",departures)
 assert ready and old==fixtures["closed" if gate=="file" else "nominal"]["raw"] and before["reads"]>=2 and before["writes"]==before["attempts"]==peerBefore["writes"]==0 and peerBefore["raw"]==old and before["held"]==peerBefore["held"] and len(before["held"])==int(gate in ("lock","file")) and peerBefore["available"]==(gate in ("source","font")),row
 # Native actual pagehide: earlier explicitly retained passive pre-navigation
 # phase, capture/later currentTarget Window receipt; only same pending promise.
 p.evaluate("""([k,gate])=>{const take=e=>({trusted:e.isTrusted,correct:e.target===window||e.target===document,currentWindow:e.currentTarget===window,persisted:e.persisted,raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,reads:qaReads,draws:qaRenderSeq,controller:typeof seriesCardInspection,sourceWait:qaSourceWait,body:qaSourceBody,blobs:qaBlobs.length,fontWait:qaFontWait,lockEntered:qaLockEntered,lockPassed:qaLockPassed,fileWaiting:qaFileWaiting,canvas:document.querySelector('#instrument').dataset.unrecoveredGraphics,visible:getComputedStyle(document.querySelector('#instrument')).visibility==='visible',identity:document.querySelector('#fixture').textContent,authority:document.querySelector('#authority').textContent,scene:qaPassive(),journalRows:document.querySelector('#journal').children.length,chart:document.querySelector('#capture-status').textContent,chartHidden:document.querySelector('#counter-diagram').hasAttribute('hidden'),chartChildren:document.querySelector('#counter-diagram').childElementCount,chartDisplay:getComputedStyle(document.querySelector('#counter-diagram')).display,chartBox:(()=>{const b=document.querySelector('#counter-diagram').getBoundingClientRect();return[b.width,b.height]})(),chartText:[...document.querySelector('#counter-diagram').querySelectorAll('text')].map(x=>x.textContent),exportDisabled:document.querySelector('#export').disabled,resultDisabled:document.querySelector('#export-diagnostic').disabled});window.addEventListener('pagehide',e=>qaNativeSession.setItem('qa-depart-capture',JSON.stringify(take(e))),{capture:true,once:true});window.addEventListener('pagehide',e=>{qaNativeSession.setItem('qa-depart',JSON.stringify(take(e)));if(gate==='font')qaFontRelease();if(gate==='source')qaSourceResume();if(gate==='lock')qaLockResume();if(gate==='file')qaFileResume();queueMicrotask(()=>qaNativeSession.setItem('qa-depart-microtask',JSON.stringify(take(e))));},{once:true})}""",[key,gate])
 capture_blobs(p,"before-pagehide");nav_action=begin_action(p,"native-pagehide:"+gate,other);mark_issue(nav_action);p.goto(base+"/qa-peer.html",wait_until="domcontentloaded");end_action(nav_action,p,other,True)
 cap=p.evaluate("JSON.parse(qaNativeSession.getItem('qa-depart-capture'))");after=p.evaluate("JSON.parse(qaNativeSession.getItem('qa-depart'))");micro=p.evaluate("JSON.parse(qaNativeSession.getItem('qa-depart-microtask'))")
 row.update(nativeCapture=cap,nativeAfter=after,microtaskReceipt=micro,postRaw=raw(p),postWrites=writes(p));save("departures.json",departures)
 assert cap and after and all(x["trusted"] and x["correct"] and x["currentWindow"] and x["raw"]==old and x["writes"]==x["attempts"]==0 and x["draws"]==before["draws"] for x in (cap,after)) and after["canvas"]=="held" and not after["visible"] and after["identity"]=="Unknown saved state" and "Page departed" in after["authority"] and after["journalRows"]==0 and exact_svg_visibility(after,False) and "No recovered paper-card report." in after["chart"] and after["exportDisabled"] and after["resultDisabled"] and raw(p)==old,row
 if after["scene"]:passive_unknown(after["scene"],True)
 if gate=="source":assert held_body_valid(cap["body"],"held") and held_body_valid(after["body"],"held") and cap["blobs"]==after["blobs"]==0 and cap["controller"]==after["controller"]=="undefined"
 if micro:assert micro["raw"]==old and micro["writes"]==micro["attempts"]==0 and micro["canvas"]=="held" and micro["draws"]==after["draws"] and exact_svg_visibility(micro,False)
 post=collect_network(p,label,{"/qa-peer.html":"document"},label+"-post-network.json",gate,peer_only=True);nav_action["postNavigation"]=binding(p);nav_action["postNavigationMonotonicNs"]=time.monotonic_ns();save("native-preactions.json",action_receipts);lease_free(other);lease_free(p);peerAfter=dict(raw=raw(other),writes=writes(other),available=probe(other),navigationAvailable=probe(p));row.update(postNetwork=post["receiptName"],peerAfter=peerAfter,complete=True,lateContinuationClaim=False);save("departures.json",departures)
 assert peerAfter["raw"]==old and peerAfter["writes"]==0 and peerAfter["available"] and peerAfter["navigationAvailable"],row
 other.close();step("actual native pagehide "+gate)

def boot_ready_after_gate(p,label):
 wait(p);p.evaluate("document.fonts.ready");p.wait_for_function("qaBlobs.length===1&&qaBlobs[0].sha256!==null&&qaRevokes.includes(qaBlobs[0].url)&&qaBitmaps.length===0");g=metric_data(p);assert g["webgl"].startswith("WebGL 2") and g["renderer"];startup.append(dict(label=label,authority=p.locator("#authority").inner_text(),webgl=g["webgl"],renderer=g["renderer"],blobs=p.evaluate("qaBlobs"),revocations=p.evaluate("qaRevokes"),attached=True));save("startup.json",startup)
def check_source_start(p,n):
 q=early_state(p);assert len(q["sourceAttempts"])==7 and len({z["url"] for z in q["sourceAttempts"]})==7 and all(z["reads"]>=2 and z["writes"]==0 for z in q["sourceAttempts"]) and q["sourceFetches"]==1 and q["blobs"]==1;assert exact_bitmap(p.evaluate("qaBitmaps"));q["bitmap"]=p.evaluate("qaBitmaps");save(n+"-source-start.json",q)
def archive_download(p,n):
 old=raw(p);w=writes(p);f=n+"-archive.json";name=download(p,"#archive-original",f);actual=(out/f).read_bytes();expected=(dist/"equipment/11-10/card-example.json").read_bytes();assert actual==expected and raw(p)==old and writes(p)==w;exports.append(dict(name=n,kind="original exact archive",file=f,sha256=sha(actual),bytes=len(actual),suggested=name,rawBefore=old,rawAfter=raw(p)));save("exports.json",exports)

def native_source_headers(h):
 if not h:return False
 z=dict(h["headers"])
 return h["url"]==base+SOLVER_PATH and h["status"]==200 and h["ok"] is True and h["type"]=="basic" and h["redirected"] is False and h["cache"]=="no-store, max-age=0" and h["contentType"]==MIMES[SOLVER_PATH] and h["contentEncoding"] is None and h["contentLength"]==str(SOLVER_BYTES) and h["location"] is None and all(h[k]==z.get(v) for k,v in (("cache","cache-control"),("contentType","content-type"),("contentEncoding","content-encoding"),("contentLength","content-length"),("location","location")))
def held_body_valid(h,stage):
 if not h:return False
 common=(native_source_headers(h) and native_source_headers(h["afterNativeHeaders"]) and h["headers"]==h["afterNativeHeaders"]["headers"] and h["url"]==base+"/equipment/11-10/solver.mjs" and h["status"]==200 and h["cache"]=="no-store, max-age=0" and h["nativeResponse"] is True and h["nativeMethod"] is True and h["prototypeUnchanged"] is True and h["returnedSameResponse"] is True and h["invocations"]==1 and h["receiverSame"] is True and h["argsLength"]==0 and h["bodyUsedBefore"] is False and h["bodyUsedAfter"] is True and h["nativeCompleted"] is True and h["nativeArrayBuffer"] is True and h["bytes"]==1642 and h["sha256"]=="6cd5b2bc09d047535895cc7666918e99f20bd10d1459a107ce5236928ff8072e")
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


def diagnostic(p):return p.evaluate("seriesCardInspection.diagnostic()")
def exact_replay(d,s):
 assert d["schema"]=="bts.detached-series-card.runtime-diagnostic.v1" and d["reviewRevision"]==s["revision"] and d["inspectionRevision"]==s["inspectionRevision"] and d["reportRevision"]==s["reportRevision"] and d["mode"]==s["mode"] and d["archiveDefaultExact"] is True
 assert set(d["flags"])=={"actualInstrumentOperation","actualElectricalOutput","actualMeasurement","actualEmitter","light","thermal","opsin","specimen","wiring","calibration","downstreamHandoff"} and all(x is False for x in d["flags"].values())
 r=d["record"]
 if s["reportRevision"] is None:assert r is None;return
 closed=s["mode"]=="complete";i=1/10100 if closed else 0
 assert r["schema"]=="bts.detached-ideal-series-card.v1" and r["revision"]==s["reportRevision"] and r["cardId"]=="SYNTHETIC-PAPER-SERIES-01" and r["sourceRevision"]=="SERIES-DIAGRAM-A" and r["mode"]==s["mode"] and r["units"]==dict(potential="V",resistance="Ω",current="µA")
 assert r["state"]==("closed-series" if closed else "open-series") and r["equivalentOhm"]==(10100 if closed else None) and r["currentMicroamp"]==i*1e6 and r["gapDropV"]==(0 if closed else 1) and r["referenceV"]==1
 assert r["resistiveDrops"]==[dict(id="DRAWN-R1",ohm=3300,dropV=i*3300),dict(id="DRAWN-R2",ohm=6800,dropV=i*6800)]
def report_rows(d):
 r=d["record"]
 if r is None:items=[("Current derived report","Absent"),("Actual output","None")]
 else:items=[("Equivalent resistance (Ω)","Open · no finite equivalent" if r["equivalentOhm"] is None else str(r["equivalentOhm"])),("Calculated current (µA)",f'{r["currentMicroamp"]:.6f}'),("DRAWN-R1 drop (V)",f'{r["resistiveDrops"][0]["dropV"]:.6f}'),("DRAWN-R2 drop (V)",f'{r["resistiveDrops"][1]["dropV"]:.6f}'),("Gap difference (V)",str(r["gapDropV"])),("Normalized paper reference (V)",str(r["referenceV"])),("Actual measurement","None")]
 return [[k0,v0] for a,b in items for k0,v0 in (("DT",a),("DD",b))]
def body_ids(g):
 return {"root":g["sourceRoot"]["uuid"],"history":g["historical"]["body"]["uuid"],"groups":{k:v["uuid"] for k,v in g["source"]["groups"].items()},"paper":g["source"]["paper"]["uuid"]}
def record(p,n,fixture=None,expect_capture=None):
 e=snapshot(p);d=diagnostic(p);s=e["state"];saved=raw(p);canonical=json.dumps(e,separators=(",",":"),ensure_ascii=False);assert saved is None or saved==canonical
 if fixture:assert canonical==fixtures[fixture]["raw"] and d==json.loads(fixtures[fixture]["derived"])
 exact_replay(d,s);capture=d["record"] is not None
 if expect_capture is not None:assert capture==expect_capture
 rows=p.evaluate("()=>[...document.querySelector('#capture-report').children].map(e=>[e.tagName,e.textContent])");assert rows==report_rows(d)
 f=n+"-diagnostic.json";save(f,d);raw_rows.append(dict(name=n,raw=canonical,savedRaw=saved,state=s,capture=capture,diagnosticFile=f,table=rows));save("browser-raw-rows.json",raw_rows);step("actual original abstract paper report "+n);return d

def expected_append(value,kind,p=None):
 q=json.loads(value);st=q["state"];st["revision"]+=1
 if kind=="cycle":st["mode"]="gap" if st["mode"]=="complete" else "complete";st["reportRevision"]=None
 elif kind=="select":assert p in ("complete","gap");st["mode"]=p;st["reportRevision"]=None
 elif kind=="inspect":st["inspectionRevision"]+=1;st["reportRevision"]=st["inspectionRevision"]
 elif kind=="reset":st.update(mode="complete",inspectionRevision=0,reportRevision=None)
 else:raise AssertionError(kind)
 q["journal"].append(dict(seq=st["revision"],type=kind,p=p));return json.dumps(q,separators=(",",":"),ensure_ascii=False)
def gesture_action(pose,node):
 return "cycle" if pose in REVIEW and node=="detached_card_select_badge" else None
def exact_writer_bracket(a,b):
 try:
  def own(v):
   n=v["nativeLease"];h=n["held"];return v["authority"]=="Exclusive writer lease" and type(h) is list and len(h)==1 and n["pending"]==[] and h[0]["name"]=="bts.instrument.11-10.current.v1" and h[0]["mode"]=="exclusive" and type(h[0]["clientId"]) is str and bool(h[0]["clientId"]) and v["held"]==[dict(name=h[0]["name"],mode=h[0]["mode"])] and type(v["raw"]) is str and v["scene"]["reviewVisible"] is True and v["scene"]["canvasVisible"] is True and all(type(v[k]) is int and v[k]>=0 for k in ("reads","writes","attempts","draws"))
  return own(a) and own(b) and a["nativeLease"]==b["nativeLease"] and a["scene"]["sourceUUID"]==b["scene"]["sourceUUID"] and a["scene"]["sceneUUID"]==b["scene"]["sceneUUID"] and a["scene"]["cameraUUID"]==b["scene"]["cameraUUID"] and a["reads"]<=b["reads"] and a["writes"]<=b["writes"] and a["attempts"]<=b["attempts"]
 except (KeyError,IndexError,TypeError):return False
def resize_capture_rects(q):
 # Only the named resize-ABA genuine capture metadata may refer to the
 # actually observed intermediate 840x600 renderer frame. All down/up/
 # ordinary motion geometry remains the original fixed 800x600.
 try:
  a,b=q["before"],q["after"];rb,ra=q["sourceBefore"],q["sourceAfter"];rows=q["native"];scene=a["scene"]
  if q["name"]!="resize-ABA" or [v["kind"] for v in rows]!=["pointerdown","gotpointercapture","pointerup","lostpointercapture"]:return None
  d,g,u,l=rows;mid,returned=q["observedResizes"]
  if q["projection"]["rect"]!=[120,80,800,600] or len(q["observedResizes"])!=2 or not all(type(v["sequence"]) is int and v["sequence"]>=0 and type(v["css"]) is list and type(v["backing"]) is list and all(type(x) is int for x in v["backing"]) and all(type(x) in (int,float) and math.isfinite(x) for x in v["css"]) and type(v["projection"]) is list and len(v["projection"])==16 and all(type(x) in (int,float) and math.isfinite(x) for x in v["projection"]) for v in (mid,returned)):return None
  if mid["css"]!=mid["backing"] or returned["css"]!=returned["backing"] or mid["css"]!=[840,600] or returned["css"]!=[800,600] or mid["projection"]==returned["projection"]:return None
  first=rb["frameSequence"];last=ra["frameSequence"]
  if type(first) is not int or type(last) is not int or first!=a["draws"] or last!=b["draws"] or not first<mid["sequence"]<returned["sequence"]==last:return None
  if q["projection"]["projectionMatrix"]!=returned["projection"]:return None
  phases=[(first,[120,80,800,600],returned["projection"]),(mid["sequence"],[120,80,*mid["css"]],mid["projection"]),(last,[120,80,*returned["css"]],returned["projection"]),(last,[120,80,*returned["css"]],returned["projection"])]
  for event,(sequence,rect,proj) in zip(rows,phases):
   ray=event["ray"]
   if type(ray["frameSequence"]) is not int or ray["frameSequence"]!=sequence or ray["rect"]!=rect or ray["camera"][3]!=proj or not mesh_owner_matches(ray,rb) or ray["hit"]["sourceNode"]!="detached_card_select_badge" or ray["hit"]["uuid"]!=q["projection"]["nodeUUID"] or ray["hit"]["action"]!=dict(type="cycle",p=None):return None
  # Actual metadata coordinates/buttons remain native event observations,
  # not equated to motion coordinates. Existing event/authority/lease
  # gates verify the complete stream after these phase-specific receipts.
  if type(a["raw"]) is not str or a["raw"]!=fixtures["initial"]["raw"] or a["raw"]!=b["raw"] or any(type(v[k]) is not int or v[k]!=0 for v in (a,b,*rows) for k in ("writes","attempts")):return None
  return [v[1] for v in phases]
 except (KeyError,IndexError,TypeError,ValueError):return None
def exact_source_projection(pr,roster):
 try:
  assert pr["local"]==[0,0,0] and all(type(v) in (int,float) for v in pr["local"])
  v=[z for z in roster["meshes"] if z["uuid"]==pr["nodeUUID"] and z["originalName"]==pr["name"]];assert len(v)==1 and v[0]["world"]==pr["worldMatrix"] and roster["sourceUUID"]==pr["sourceUUID"]
  def point(m,v):
   assert len(m)==16 and len(v)==3 and all(type(x) in (int,float) and math.isfinite(x) for x in m+v)
   x,y,z=v;w=1/(m[3]*x+m[7]*y+m[11]*z+m[15]);return [(m[i]*x+m[i+4]*y+m[i+8]*z+m[i+12])*w for i in range(3)]
  r=pr["rows"][4];camera=r["camera"];pos,quat,zoom,proj=camera
  assert pr["rect"]==r["rect"]==[120,80,800,600] and pr["projectionMatrix"]==proj and all(v["camera"]==camera and v["rect"]==pr["rect"] and v["sourceUUID"]==roster["sourceUUID"] and v["sceneUUID"]==roster["sceneUUID"] and v["cameraUUID"]==roster["cameraUUID"] for v in pr["rows"])
  x,y,z,w=quat;xx=2*x*x;xy=2*x*y;xz=2*x*z;yy=2*y*y;yz=2*y*z;zz=2*z*z;wx=2*w*x;wy=2*w*y;wz=2*w*z
  rot=[1-yy-zz,xy+wz,xz-wy,xy-wz,1-xx-zz,yz+wx,xz+wy,yz-wx,1-xx-yy];view=[rot[0],rot[3],rot[6],0,rot[1],rot[4],rot[7],0,rot[2],rot[5],rot[8],0,0,0,0,1];view[12:15]=[-sum(view[i+4*j]*pos[j] for j in range(3)) for i in range(3)]
  def close(a,b):return len(a)==len(b) and all(type(z) in (float,int) and math.isfinite(z) for z in a+b) and math.dist(a,b)<=1e-8
  assert close(view,pr["viewMatrix"])
  world=point(pr["worldMatrix"],pr["local"]);ndc=point(proj,point(pr["viewMatrix"],world));p=[120+(ndc[0]+1)*400,80+(1-ndc[1])*300]
  return close(world,pr["world"]) and close(ndc,pr["ndc"]) and close(p,pr["point"])
 except (KeyError,TypeError,AssertionError,IndexError,ValueError,ZeroDivisionError):return False
def current_gesture_bound(q):
 try:
  a,z=q["nativeFrameBefore"],q["nativeFrameAfter"];doc=q["documentBefore"];rows=q["native"]
  if not typed_current_frame(a) or not typed_current_frame(z) or q["documentAfter"]!=doc or a["documentURL"]!=doc["documentKey"][3] or not rows:return False
  keys=("documentURL","timeOrigin","sourceUUID","sceneUUID","cameraUUID","viewport")
  if not all(a[k]==z[k] for k in keys) or a["rect"]!=z["rect"] or a["backing"]!=z["backing"] or a["rect"]!=[120,80,800,600] or a["backing"]!=[800,600] or not a["sequence"]<=z["sequence"]:return False
  prior=a["observedTime"];prior_seq=a["sequence"];resize=q.get("name")=="resize-ABA"
  for i,v in enumerate(rows):
   f=v["frame"];r=v["ray"]
   if not typed_current_frame(f) or not all(f[k]==a[k]==z[k] for k in keys) or not all(f[k]==v[k]==r[k] for k in ("sourceUUID","sceneUUID","cameraUUID")) or f["camera"]!=r["camera"] or f["rect"]!=r["rect"] or f["sequence"]!=r["frameSequence"]:return False
   if not all(type(v[k]) in (int,float) and math.isfinite(v[k]) and v[k]>=0 for k in ("nativeTime","observedTime")) or not prior<=v["observedTime"]<=f["observedTime"]<=z["observedTime"] or v["nativeTime"]>v["observedTime"] or not prior_seq<=f["sequence"]<=z["sequence"]:return False
   x,y,w,h=f["rect"];assert 0<=x and 0<=y and x+w<=f["viewport"][0] and y+h<=f["viewport"][1] and f["backing"]==[w,h]
   if resize and v["kind"]=="gotpointercapture":
    m=q["observedResizes"][0]
    if f["rect"]!=[120,80,840,600] or f["backing"]!=m["backing"] or f["sequence"]!=m["sequence"] or f["camera"][3]!=m["projection"]:return False
   elif f["rect"]!=a["rect"] or f["backing"]!=a["backing"]:return False
   prior=f["observedTime"];prior_seq=f["sequence"]
  return True
 except (KeyError,TypeError,ValueError,IndexError,AssertionError):return False
def exact_gesture_plan(q,ordinary):
 try:
  if not current_gesture_bound(q):return False
  p=q["projection"]["point"];name="ordinary" if ordinary else q["name"]
  if not (type(p) is list and len(p)==2 and all(type(v) in (int,float) and math.isfinite(v) for v in p)):return False
  shift=lambda x,y:[p[0]+x,p[1]+y]
  want=[("pointerdown","mouse",p)]
  if ordinary and q["tiny"]:want.append(("pointermove","mouse",shift(1,0)));end=shift(1,0)
  elif name=="drag-return":want.extend([("pointermove","mouse",shift(12,9)),("pointermove","mouse",p)]);end=p
  elif name=="lost-capture":want.extend([("pointermove","mouse",shift(1,0)),("pointermove","mouse",shift(2,0))]);end=shift(2,0)
  elif name=="mouse-pen":want.append(("pointerup","pen",p));end=p
  else:end=p
  want.append(("pointerup","mouse",end))
  actual=[v for v in q["native"] if v["kind"] in ("pointerdown","pointermove","pointerup")]
  if len(actual)!=len(want) or not all((v["kind"],v["pointerType"])==(k,t) and [v["x"],v["y"]]==list(struct.unpack("<2f",struct.pack("<2f",*xy))) for v,(k,t,xy) in zip(actual,want)):return False
  # Each actual native observation is independently joined to its sampled frame,
  # not to a synthetic plan capture event; camera may change on a real tiny move.
  for v in actual:
   f=v["frame"];r=v["ray"]
   if not all(type(v[k]) is int and v[k]>=0 for k in ("reads","writes","attempts")) or not all(type(f[k]) in (int,float) and math.isfinite(f[k]) and f[k]>=0 for k in ("observedTime","timeOrigin")):return False
   if f["topDocument"] is not True or f["rendererUUIDOwner"] is not True or f["documentURL"]!=q["documentBefore"]["documentKey"][3] or q["documentBefore"]!=q["documentAfter"] or f["rect"]!=r["rect"] or f["backing"]!=[r["rect"][2],r["rect"][3]] or f["sequence"]!=r["frameSequence"] or f["camera"]!=r["camera"] or not all(f[k]==r[k]==v[k] for k in ("sceneUUID","cameraUUID","sourceUUID")):return False
   if type(f["sequence"]) is not int or v["observedTime"]>f["observedTime"] or not all(type(x) is int and x>0 for x in f["backing"]+f["viewport"]):return False
  return type(q["driverIssueNs"]) is int and type(q["driverReturnNs"]) is int and q["documentBefore"]["receiptCompletedMonotonicNs"]<=q["driverIssueNs"]<=q["driverReturnNs"]<=q["driverObservedNs"] and type(q["driverObservedNs"]) is int
 except (KeyError,TypeError,IndexError,ValueError,struct.error,OverflowError):return False
def front_occlusion_hover_bound(a,q,old):
 try:
  if a["name"]!="front-occlusion-approach" or a["nativeBefore"]!=[] or not current_gesture_bound(a) or len(a["native"])!=1:return False
  e=a["native"][0];f=e["frame"];r=e["ray"];ready=a["ready"];g=ready["frame"];b=a["after"];projected=q["rows"][4]
  if [e["kind"],e["pointerType"]]!=["pointermove","mouse"] or e["trusted"] is not True or e["primary"] is not True or e["targetInstrument"] is not True or e["currentDocument"] is not True or e["targetDocument"] is not False or e["targetNode"]!="CANVAS" or e["target"]!="instrument" or type(e["pointerId"]) is not int or e["pointerId"]<0 or type(e["button"]) is not int or e["button"]!=-1 or type(e["buttons"]) is not int or e["buttons"]!=0:return False
  if [e["x"],e["y"]]!=list(struct.unpack("<2f",struct.pack("<2f",*q["point"]))) or not all(type(e[k]) in (int,float) and math.isfinite(e[k]) for k in ("x","y")):return False
  if r["owned"] is not True or r["hit"]["sourceNode"]!="empty_fixed_base_center_cowl" or r["hit"]["action"] is not None or r["hit"]["uuid"]!=projected["hit"]["uuid"] or r["owner"]!=projected["owner"] or r["sourceUUID"]!=q["sourceUUID"] or r["pose"]!="front" or r["review"] is not True:return False
  if not exact_writer_bracket(old,b) or not all(old[k]==b[k] for k in ("raw","writes","attempts")) or e["raw"]!=old["raw"] or e["authority"]!=old["authority"] or not all(type(e[k]) is int and old[k]<=e[k]<=b[k] for k in ("reads","writes","attempts")):return False
  if old["scene"]["sourceUUID"]!=q["sourceUUID"] or not all(f[k]==old["scene"][k]==b["scene"][k] for k in ("sceneUUID","cameraUUID","sourceUUID")):return False
  if not typed_current_frame(g) or json.dumps(ready["event"],sort_keys=True)!=json.dumps(e,sort_keys=True) or not all(g[k]==f[k]==a["nativeFrameAfter"][k] for k in ("documentURL","timeOrigin","sourceUUID","sceneUUID","cameraUUID","viewport","rect","backing")):return False
  if not f["sequence"]<=g["sequence"]<=a["nativeFrameAfter"]["sequence"] or (f["sequence"]==g["sequence"] and f["camera"]!=g["camera"]) or (g["sequence"]==a["nativeFrameAfter"]["sequence"] and g["camera"]!=a["nativeFrameAfter"]["camera"]):return False
  if not a["nativeFrameBefore"]["camera"]==f["camera"]==g["camera"]==a["nativeFrameAfter"]["camera"]:return False
  ts=[f["observedTime"],g["observedTime"],ready["localObservedTime"],a["nativeFrameAfter"]["observedTime"],a["localObservedTime"]]
  if any(type(x) not in (int,float) or not math.isfinite(x) or x<0 for x in ts) or ts!=sorted(ts):return False
  h=[a["documentBefore"]["receiptCompletedMonotonicNs"],a["driverIssueNs"],a["driverReturnNs"],a["readyObservedNs"],a["driverObservedNs"]]
  return all(type(x) is int and x>=0 for x in h) and h==sorted(h)
 except (KeyError,TypeError,ValueError,IndexError,AssertionError,struct.error,OverflowError):return False

def front_occlusion_driver_bound(q):
 try:
  a=q["approach"];clear=q["clear"];p=q["plan"];before=q["before"];after=q["after"];rows=q["events"];roster=q["source"];projection=q["projection"]
  if not front_occlusion_hover_bound(a,projection,before) or not exact_gesture_plan(p,True) or p["native"]!=rows or p["projection"]!=projection or p["name"]!="front-occlusion" or p["tiny"] is not False:return False
  e=a["native"][0]
  if not mesh_owner_matches(e["ray"],roster) or not exact_writer_bracket(a["after"],after) or not all(before[k]==a["after"][k]==after[k] for k in ("raw","writes","attempts")):return False
  if type(clear["before"]) is not list or json.dumps(clear["before"],sort_keys=True)!=json.dumps(a["native"],sort_keys=True) or clear["after"]!=[] or type(clear["after"]) is not list:return False
  f=clear["frame"];b=a["nativeFrameAfter"];z=p["nativeFrameBefore"]
  if not typed_current_frame(f) or not all(f[k]==b[k]==z[k] for k in ("documentURL","timeOrigin","sourceUUID","sceneUUID","cameraUUID","viewport","rect","backing","camera")) or not b["sequence"]<=f["sequence"]<=z["sequence"]:return False
  t=[a["localObservedTime"],f["observedTime"],clear["localObservedTime"],z["observedTime"]]
  if any(type(v) not in (int,float) or not math.isfinite(v) or v<0 for v in t) or t!=sorted(t):return False
  if not a["documentBefore"]==a["documentAfter"]==p["documentBefore"]==p["documentAfter"]:return False
  ds=q["clickDrivers"]
  if type(ds) is not list or len(ds)!=2 or [(d["method"],d["button"]) for d in ds]!=[("mouse.down","left"),("mouse.up","left")]:return False
  h=[a["driverObservedNs"],clear["issueNs"],clear["observedNs"],p["driverIssueNs"],ds[0]["issueNs"],ds[0]["returnNs"],ds[1]["issueNs"],ds[1]["returnNs"],p["driverReturnNs"],p["driverObservedNs"]]
  if any(type(v) is not int or v<0 for v in h) or h!=sorted(h) or p["driverIssueNs"]!=ds[0]["issueNs"] or p["driverReturnNs"]!=ds[1]["returnNs"]:return False
  motion=[v for v in rows if v["kind"] in ("pointerdown","pointerup")]
  if [v["kind"] for v in motion]!=["pointerdown","pointerup"] or not all(type(v["pointerId"]) is int and v["pointerId"]==e["pointerId"] for v in motion):return False
  return all(v["ray"]["hit"]["sourceNode"]=="empty_fixed_base_center_cowl" and v["ray"]["hit"]["uuid"]==e["ray"]["hit"]["uuid"] and v["ray"]["hit"]["action"] is None for v in motion)
 except (KeyError,TypeError,ValueError,IndexError,AssertionError,struct.error,OverflowError):return False

def exact_native_gesture(q,ordinary):
 # Complete ordered actual canvas event stream. Native capture coordinates
 # are metadata, not the motion coordinates. Actual source action and
 # authority are separate predicates; no synthetic positive or Bool IDs.
 try:
  if not exact_gesture_plan(q,ordinary):return False
  a,b=q["before"],q["after"];rows=q["native"];scene=a["scene"]
  if not exact_writer_bracket(a,b) or not native_event_times(rows) or q["projection"]["sourceUUID"]!=scene["sourceUUID"]:return False
  if ordinary:
   button=q["button"];code={"left":0,"middle":1,"right":2}[button];buttons={"left":1,"middle":4,"right":2}[button];action=gesture_action(q["pose"],q["node"]);delta=int(action is not None and button=="left")
   if q["action"]!=action:return False
   name="ordinary"
  else:code=0;buttons=1;name=q["name"];delta=0
  pose=q["pose"] if ordinary else "front" if name in ("passive-active","active-passive","mouse-pen") else "front"
  review=pose in REVIEW
  if any(v["ray"]["pose"]!=pose or v["ray"]["review"] is not review for v in rows) or (ordinary and any(v["pose"]!=pose or v["review"] is not review for v in q["projection"]["rows"])):return False
  if b["writes"]-a["writes"]!=delta or b["attempts"]-a["attempts"]!=delta or (delta==0 and a["raw"]!=b["raw"]):return False
  expected_rects=resize_capture_rects(q) if name=="resize-ABA" else [[120,80,800,600]]*len(rows)
  if expected_rects is None:return False
  if any(v["trusted"] is not True or v["primary"] is not True or type(v["pointerId"]) is not int or v["pointerId"]<0 or type(v["button"]) is not int or type(v["buttons"]) is not int or v["target"]!="instrument" or v["targetInstrument"] is not True or v["currentDocument"] is not True or v["targetNode"]!="CANVAS" or v["authority"]!=a["authority"] or not capture_event_shape(v,scene,rect) or not all(type(v[k]) is int and a[k]<=v[k]<=b[k] for k in ("reads","writes","attempts")) for v,rect in zip(rows,expected_rects)):return False
  d=rows[0];mouse=[v for v in rows if v["pointerType"]=="mouse"];pen=[v for v in rows if v["pointerType"]=="pen"]
  if d["kind"]!="pointerdown" or d["pointerType"]!="mouse" or d["button"]!=code or d["buttons"]!=buttons or not d["ray"]["owned"] or any(v["pointerId"]!=d["pointerId"] for v in mouse) or len(mouse)+len(pen)!=len(rows):return False
  if name=="mouse-pen":
   if len(pen)!=1 or pen[0]["kind"]!="pointerup" or pen[0]["pointerId"]==d["pointerId"] or pen[0]["button"]!=0 or pen[0]["buttons"]!=0 or not pen[0]["ray"]["owned"]:return False
  elif pen:return False
  kinds=[v["kind"] for v in mouse]
  if kinds.count("pointerdown")!=1 or kinds.count("pointerup")!=1 or "pointercancel" in kinds or any(k not in ("pointerdown","pointermove","pointerup","gotpointercapture","lostpointercapture") for k in kinds):return False
  ui=kinds.index("pointerup");u=mouse[ui]
  if u["button"]!=code or u["buttons"]!=0 or not u["ray"]["owned"] or any(v["kind"]=="pointermove" and (not v["ray"]["owned"] or v["button"]!=-1 or v["buttons"]!=buttons or i>=ui) for i,v in enumerate(mouse)):return False
  if kinds.count("gotpointercapture")!=kinds.count("lostpointercapture") or kinds.count("gotpointercapture")>1:return False
  if "gotpointercapture" in kinds:
   gi=kinds.index("gotpointercapture");li=kinds.index("lostpointercapture")
   if not 0<gi<ui or not gi<li or (li<ui and name not in ("lost-capture","mouse-pen")) or (name=="lost-capture" and li>=ui):return False
   if li>ui and li!=len(kinds)-1:return False
  elif name=="lost-capture":return False
  if name=="mouse-pen" and not rows.index(d)<rows.index(pen[0])<rows.index(u):return False
  if any(v["raw"]!=a["raw"] or v["attempts"]!=a["attempts"] or v["writes"]!=a["writes"] for v in rows[:rows.index(u)+1]):return False
  if any(v["raw"]!=b["raw"] or v["writes"]!=b["writes"] or v["attempts"]!=b["attempts"] for v in rows[rows.index(u)+1:]):return False
  if any(x["reads"]>y["reads"] for x,y in zip(rows,rows[1:])):return False
  rb,ra=q["sourceBefore"],q["sourceAfter"]
  assert rb["sourceUUID"]==ra["sourceUUID"]==scene["sourceUUID"] and rb["sceneUUID"]==ra["sceneUUID"]==scene["sceneUUID"] and rb["cameraUUID"]==ra["cameraUUID"]==scene["cameraUUID"] and rb["meshes"]==ra["meshes"] and type(rb["frameSequence"]) is int and type(ra["frameSequence"]) is int and rb["frameSequence"]<=ra["frameSequence"]
  if not exact_source_projection(q["projection"],rb):return False
  actual_motion=[v for v in rows if v["kind"] in ("pointerdown","pointerup","pointermove")]
  if any(not mesh_owner_matches(v["ray"],rb) or not rb["frameSequence"]<=v["ray"]["frameSequence"]<=ra["frameSequence"] for v in actual_motion):return False
  if ordinary and any(not mesh_owner_matches(z,rb) for z in q["projection"]["rows"]):return False
  moves=[v for v in mouse if v["kind"]=="pointermove"]
  if ordinary:
   if len(moves)!=int(q["tiny"]):return False
   all_motion=[d,*moves,u]
   if any(v["ray"]["hit"] is None or v["ray"]["hit"]["sourceNode"]!=q["node"] or v["ray"]["hit"]["uuid"]!=q["projection"]["nodeUUID"] or v["ray"]["hit"]["action"]!=(dict(type=action,p=None) if action else None) for v in all_motion):return False
  else:
   expected_moves={"passive-active":1,"active-passive":1,"drag-return":2,"resize-ABA":0,"view-reset":0,"lost-capture":2,"mouse-pen":0}
   if name not in expected_moves or len(moves)!=expected_moves[name]:return False
   pose="front" if name in ("passive-active","active-passive","mouse-pen") else "front"
   for v in [d,*moves,*pen,u]:
    h=v["ray"]["hit"]
    if not h or h["action"]!=(dict(type=gesture_action(pose,h["sourceNode"]),p=None) if gesture_action(pose,h["sourceNode"]) else None):return False
   expected_nodes={"mouse-pen":("sealed_central_cover","sealed_central_cover")}
   want=expected_nodes.get(name)
   if want is not None and (d["ray"]["hit"]["sourceNode"],u["ray"]["hit"]["sourceNode"])!=want:return False
   if want is None and d["ray"]["hit"]["sourceNode"]!="detached_card_select_badge":return False
   if name in ("lost-capture","resize-ABA","view-reset") and u["ray"]["hit"]["sourceNode"]!="detached_card_select_badge":return False
  return True
 except (KeyError,TypeError,ValueError,IndexError,AssertionError):return False
def source_pointer(p,pose_name,node,local,action=None,button="left",tiny=False,guard_probe=False):
 pose(p,pose_name);fix=pointer_canvas(p)
 try:
  actual_pointer_setup(p);projection=projected_target(p,node,local);point=projection["point"];assert exact_offset_points(projection["rows"],point,.5)
  assert all(v["hit"] and v["hit"]["sourceNode"]==node and v["hit"]["uuid"]==projection["nodeUUID"] and v["hit"]["action"]==(dict(type=action,p=None) if action else None) for v in projection["rows"])
  p.mouse.move(*point);settle(p);p.evaluate("qaPointer=[]");before=early_state(p);source_before=source_scene_roster(p);b=body_ids(metric_data(p));hit0=p.locator("#source-hit").inner_text()
  document_before=binding(p);native_before=p.evaluate("qaCurrentNativeFrame()");driver_issue=time.monotonic_ns()
  if guard_probe:native_pointer_guard(p,point)
  else:
   p.mouse.down(button=button)
   if tiny:p.mouse.move(point[0]+1,point[1])
   p.mouse.up(button=button)
  driver_return=time.monotonic_ns();settle(p);capture=p.evaluate("()=>({native:qaPointer,frame:qaCurrentNativeFrame()})");native=capture["native"];native_after=capture["frame"];driver_observed=time.monotonic_ns();document_after=binding(p);after=early_state(p);source_after=source_scene_roster(p);after_metric=metric_data(p);expected=expected_append(before["raw"],action) if action and button=="left" else before["raw"]
  q=dict(documentBefore=document_before,documentAfter=document_after,nativeFrameBefore=native_before,nativeFrameAfter=native_after,driverIssueNs=driver_issue,driverReturnNs=driver_return,driverObservedNs=driver_observed,name=pose_name+"-"+node+"-"+button+("-tiny" if tiny else ""),pose=pose_name,node=node,action=action,button=button,tiny=tiny,guardProbe=guard_probe,projection=projection,native=native,before=before,after=after,sourceBefore=source_before,sourceAfter=source_after,bodyBefore=b,bodyAfter=body_ids(after_metric),hitBefore=hit0,hitAfter=p.locator("#source-hit").inner_text(),currentHit=p.evaluate("seriesCardInspection.hit()"));pointers.append(q);save("pointers.json",pointers)
  assert exact_native_gesture(q,True) and q["bodyAfter"]==b and after["raw"]==expected and after["writes"]==before["writes"]+int(bool(action) and button=="left") and after["attempts"]==before["attempts"]+int(bool(action) and button=="left") and before["held"]==after["held"]
  down=next(e for e in native if e["kind"]=="pointerdown");up=next(e for e in native if e["kind"]=="pointerup");code={"left":0,"right":2,"middle":1}[button];buttons={"left":1,"right":2,"middle":4}[button]
  assert down["trusted"] is up["trusted"] is down["primary"] is up["primary"] is True and down["pointerId"]==up["pointerId"] and down["pointerType"]==up["pointerType"]=="mouse" and down["button"]==up["button"]==code and down["buttons"]==buttons and up["buttons"]==0 and down["target"]==up["target"]=="instrument"
  assert down["ray"]["owned"] and up["ray"]["owned"] and all(e["ray"]["hit"]["sourceNode"]==node and e["ray"]["hit"]["uuid"]==projection["nodeUUID"] for e in [down,up])
  if tiny:assert down["ray"]["camera"]!=up["ray"]["camera"] and down["ray"]["camera"][2:]==up["ray"]["camera"][2:] and math.dist([down["x"],down["y"]],[up["x"],up["y"]])==1
  if button=="left":assert q["currentHit"]["uuid"]==projection["nodeUUID"] and q["currentHit"]["sourceNode"]==node and q["currentHit"]["action"]==(dict(type=action,p=None) if action else None)
  else:assert q["hitBefore"]==q["hitAfter"] and after["writes"]==before["writes"]
  assert original_pose_same(before["scene"],after["scene"]) and before["scene"]["paper"]["world"]==after["scene"]["paper"]["world"]
  step("actual trusted original nearest "+q["name"])
 finally:pointer_unfix(p,fix)
def capture_phase(p,proof,name,id=None,point=None):
 v=p.evaluate("""async ([id,point,k])=>{const c=document.querySelector('#instrument'),r=c.getBoundingClientRect(),f=qaFrame;const observedTime=performance.now(),native=qaCaptureEvents.slice(),counts={reads:qaReads,writes:qaWrites,attempts:qaAttempts},raw=qaPeek(k),authority=document.querySelector('#authority').textContent,hit=document.querySelector('#source-hit').textContent,scene=qaPassive(),camera=[f.camera.position.toArray(),f.camera.quaternion.toArray(),f.camera.zoom,f.camera.projectionMatrix.elements.slice()],sequence=qaRenderSeq,hasCapture=id===null?null:c.hasPointerCapture(id),ray=point===null?null:qaProjectedHit(...point),held=(await navigator.locks.query()).held.filter(l=>l.name===k);return{observedTime,native,counts,raw,authority,hit,scene,camera,sequence,hasCapture,ray,held,point,rect:[r.x,r.y,r.width,r.height],backing:[c.width,c.height]}}""",[id,point,key])
 proof["phases"].append(dict(name=name,**v));save("native-capture-phases.json",proof);return v
def capture_event_shape(e,scene,expected_rect=None):
 def vec(a,n):return type(a) is list and len(a)==n and all(type(x) in (int,float) and math.isfinite(x) for x in a)
 try:
  r=e["ray"];c=r["camera"];h=r["hit"]
  return vec([e["x"],e["y"]],2) and e["targetNode"]=="CANVAS" and all(type(e[k]) is str and e[k] and e[k]==scene[k] for k in ("sourceUUID","cameraUUID","sceneUUID")) and type(r["owned"]) is bool and r["rect"]==([120,80,800,600] if expected_rect is None else expected_rect) and vec(r["rect"],4) and type(c) is list and len(c)==4 and vec(c[0],3) and vec(c[1],4) and vec([c[2]],1) and c[2]>0 and vec(c[3],16) and (h is None or all(type(h[k]) is str and h[k] for k in ("node","sourceNode","uuid")) and vec(h["point"],3) and vec([h["distance"]],1) and h["distance"]>=0 and h["action"] in (None,dict(type="cycle",p=None),dict(type="tags",p=None)))
 except (KeyError,TypeError,ValueError):return False
def exact_capture_phases(q):
 try:
  phases=q["phases"];names=["beforeDown","afterDown","afterMove1","beforeRelease","afterRelease","afterMove2","beforeUp","afterUp"]
  if q["complete"] is not True or [a["name"] for a in phases]!=names:return False
  actual=phases[-1]["native"];d,g,m1,l,m2,u=actual;pid=d["pointerId"];base=phases[0];scene=base["scene"];pr=q["projection"]
  if [v["kind"] for v in actual]!=["pointerdown","gotpointercapture","pointermove","lostpointercapture","pointermove","pointerup"] or not native_event_times(actual):return False
  if not all(type(v["pointerId"]) is int and pid>=0 and v["pointerId"]==pid and v["trusted"] is True and v["primary"] is True and v["pointerType"]=="mouse" and v["target"]=="instrument" and v["currentDocument"] is True and v["targetInstrument"] is True and type(v["button"]) is int and type(v["buttons"]) is int and capture_event_shape(v,scene) for v in actual):return False
  if [d["button"],d["buttons"],m1["buttons"],m2["buttons"],u["button"],u["buttons"]]!=[0,1,1,1,0,0]:return False
  start=q["start"];moves=[[start[0]+1,start[1]],[start[0]+2,start[1]]];f32=lambda x:struct.unpack("<f",struct.pack("<f",x))[0]
  if q["moves"]!=moves or [[v["x"],v["y"]] for v in (d,m1,m2,u)]!=[[f32(x),f32(y)] for x,y in [start,*moves,moves[-1]]]:return False
  if not all(v["ray"]["owned"] is True and v["ray"]["hit"]["sourceNode"]=="detached_card_select_badge" and v["ray"]["hit"]["uuid"]==pr["nodeUUID"] and v["ray"]["hit"]["action"]==dict(type="cycle",p=None) for v in (d,m1,m2,u)):return False
  if not g["observedTime"]<=phases[3]["observedTime"]<=phases[4]["observedTime"]<=l["observedTime"]<=phases[6]["observedTime"]<=u["observedTime"]:return False
  if any(type(v["hasCapture"]) is not bool for v in phases[1:]) or [v["point"] for v in phases]!=[start,start,moves[0],moves[0],moves[0],moves[1],moves[1],moves[1]] or [v["hasCapture"] for v in phases]!=[None,True,True,True,False,False,False,False] or [len(v["native"]) for v in phases]!=[0,1,3,3,3,5,5,6] or any(v["native"]!=actual[:len(v["native"])] for v in phases):return False
  if pr["sourceUUID"]!=scene["sourceUUID"] or pr["nodeUUID"]!=scene["original"]["detached_card_select_badge"]["uuid"] or not exact_offset_points(pr["rows"],start,.5):return False
  held=base["held"];assert len(held)==1 and held[0]["name"]==key and held[0]["mode"]=="exclusive" and type(held[0]["clientId"]) is str and held[0]["clientId"] and base["authority"]=="Exclusive writer lease"
  if not all(type(v["observedTime"]) in (int,float) and math.isfinite(v["observedTime"]) and v["observedTime"]>=0 and type(v["sequence"]) is int and type(v["counts"]["reads"]) is int and v["sequence"]>=0 and v["counts"]["reads"]>=0 and v["scene"]==scene and v["raw"]==base["raw"] and v["authority"]==base["authority"] and v["hit"]==base["hit"] and v["held"]==held and v["rect"]==[120,80,800,600] and v["backing"]==[800,600] and v["counts"]["writes"]==base["counts"]["writes"] and v["counts"]["attempts"]==base["counts"]["attempts"] and v["ray"]["camera"]==v["camera"] and v["ray"]["owned"] is True and v["ray"]["hit"]["uuid"]==pr["nodeUUID"] for v in phases):return False
  return all(a["observedTime"]<=b["observedTime"] and a["sequence"]<=b["sequence"] and a["counts"]["reads"]<=b["counts"]["reads"] for a,b in zip(phases,phases[1:])) and all(v["raw"]==base["raw"] and v["writes"]==base["counts"]["writes"] and v["attempts"]==base["counts"]["attempts"] for v in actual)
 except (KeyError,TypeError,ValueError,AssertionError,IndexError):return False
def negative_native_gestures(p):
 for case in ("drag-return","resize-ABA","view-reset","lost-capture","mouse-pen"):
  pose(p,"front");fix=pointer_canvas(p);proof=None;pid=None
  try:
   actual_pointer_setup(p);pr=projected_target(p,"sealed_central_cover" if case=="mouse-pen" else "detached_card_select_badge",[0,0,0]);start=pr["point"];end=start
   p.mouse.move(*start);settle(p);p.evaluate("qaPointer=[]");before=early_state(p);source_before=source_scene_roster(p);hit0=p.locator("#source-hit").inner_text();resizes=[];mismatch=None
   if case=="lost-capture":
    proof=dict(start=start,moves=[[start[0]+1,start[1]],[start[0]+2,start[1]]],projection=pr,phases=[],complete=False);p.evaluate("()=>{qaCaptureEvents=[];qaCaptureArmed=true}");capture_phase(p,proof,"beforeDown",point=start)
   document_before=binding(p);native_before=p.evaluate("qaCurrentNativeFrame()");driver_issue=time.monotonic_ns();p.mouse.down()
   if case=="drag-return":p.mouse.move(start[0]+12,start[1]+9);p.mouse.move(*start)
   elif case=="resize-ABA":
    for width in (840,800):
     p.locator("#instrument").evaluate("(c,w)=>c.style.width=w+'px'",width);p.wait_for_function("w=>document.querySelector('#instrument').width===w",arg=width);settle(p);resizes.append(p.evaluate("()=>{let c=document.querySelector('#instrument'),r=c.getBoundingClientRect();return {css:[r.width,r.height],backing:[c.width,c.height],projection:qaFrame.camera.projectionMatrix.elements.slice(),sequence:qaRenderSeq}}"))
   elif case=="view-reset":p.locator('[data-pose="front"]').focus();p.keyboard.press("Space");settle(p)
   elif case=="lost-capture":
    pid=p.evaluate("qaPointer.find(e=>e.kind==='pointerdown').pointerId");assert capture_phase(p,proof,"afterDown",pid,start)["hasCapture"] is True
    p.mouse.move(*proof["moves"][0]);capture_phase(p,proof,"afterMove1",pid,proof["moves"][0]);p.wait_for_function("id=>qaCaptureEvents.some(e=>e.kind==='gotpointercapture'&&e.pointerId===id&&e.trusted&&e.primary&&e.targetInstrument&&e.pointerType==='mouse')",arg=pid)
    assert capture_phase(p,proof,"beforeRelease",pid,proof["moves"][0])["hasCapture"] is True
    p.locator("#instrument").evaluate("(c,id)=>c.releasePointerCapture(id)",pid);assert capture_phase(p,proof,"afterRelease",pid,proof["moves"][0])["hasCapture"] is False
    p.mouse.move(*proof["moves"][1]);capture_phase(p,proof,"afterMove2",pid,proof["moves"][1]);p.wait_for_function("id=>qaCaptureEvents.some(e=>e.kind==='lostpointercapture'&&e.pointerId===id&&e.trusted&&e.primary&&e.targetInstrument&&e.pointerType==='mouse')",arg=pid);capture_phase(p,proof,"beforeUp",pid,proof["moves"][1])
   elif case=="mouse-pen":
    prior=early_state(p);cdp=p.context.new_cdp_session(p);cdp.send("Input.dispatchMouseEvent",dict(type="mouseReleased",x=start[0],y=start[1],button="left",buttons=0,clickCount=1,pointerType="pen"));cdp.detach();aft=early_state(p);mismatch=dict(before=prior,after=aft,native=p.evaluate("qaPointer"));assert prior["raw"]==aft["raw"] and prior["writes"]==aft["writes"] and prior["attempts"]==aft["attempts"] and (prior["draws"]!=aft["draws"] or prior["reads"]==aft["reads"])
   p.mouse.up();driver_return=time.monotonic_ns()
   if proof:
    capture_phase(p,proof,"afterUp",pid,proof["moves"][1]);proof["complete"]=True;save("native-capture-phases.json",proof);p.evaluate("qaCaptureArmed=false");assert exact_capture_phases(proof)
   after=early_state(p);source_after=source_scene_roster(p);capture=p.evaluate("()=>({native:qaPointer,frame:qaCurrentNativeFrame()})");native=capture["native"];native_after=capture["frame"];driver_observed=time.monotonic_ns();document_after=binding(p);q=dict(documentBefore=document_before,documentAfter=document_after,nativeFrameBefore=native_before,nativeFrameAfter=native_after,driverIssueNs=driver_issue,driverReturnNs=driver_return,driverObservedNs=driver_observed,name=case,before=before,after=after,sourceBefore=source_before,sourceAfter=source_after,native=native,point=[start,end],projection=pr,observedResizes=resizes,typeMismatch=mismatch,hitBefore=hit0,hitAfter=p.locator("#source-hit").inner_text());motions.append(q);save("motions.json",motions)
   assert exact_native_gesture(q,False) and before["raw"]==after["raw"] and before["writes"]==after["writes"] and before["attempts"]==after["attempts"] and before["held"]==after["held"] and before["scene"]["sourceUUID"]==after["scene"]["sourceUUID"]
   d=next(v for v in native if v["kind"]=="pointerdown");u=next(v for v in native if v["kind"]=="pointerup" and v["pointerType"]=="mouse")
   assert d["pointerId"]==u["pointerId"] and d["primary"] is u["primary"] is True
   if case=="resize-ABA":assert [v["css"] for v in resizes]==[[840,600],[800,600]] and [v["backing"] for v in resizes]==[[840,600],[800,600]] and resizes[0]["projection"]!=resizes[1]["projection"] and resizes[0]["sequence"]<resizes[1]["sequence"]
   if case=="drag-return":assert any(v["kind"]=="pointermove" and math.dist([v["x"],v["y"]],[d["x"],d["y"]])>5 for v in native)
   if case=="mouse-pen":assert any(v["kind"]=="pointerup" and v["pointerType"]=="pen" and v["pointerId"]!=d["pointerId"] for v in native)
   else:assert q["hitBefore"]==q["hitAfter"] or case=="view-reset" and q["hitAfter"]=="No current selection in this view."
   step("actual native negative "+case)
  except BaseException as exc:
   if proof:
    proof["complete"]=False;proof["failed"]=repr(exc);save("native-capture-phases.json",proof)
    try:capture_phase(p,proof,"failure",pid)
    except Exception as e:proof["failureReceiptError"]=repr(e);save("native-capture-phases.json",proof)
   raise
  finally:pointer_unfix(p,fix)
 pose(p,"front");fix=pointer_canvas(p)
 try:
  actual_pointer_setup(p);pp=projected_target(p,"sealed_central_cover",[0,0,0]);native_touch_negative(p,pp["point"]);p.evaluate("qaPointerStop.abort()")
 finally:pointer_unfix(p,fix)
def replacement_observer(p,success):
 p.evaluate("""([k,s])=>{window.qaReplacement=null;window.qaReplacementNext=null;const take=()=>({raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,sequence:qaRenderSeq,event:document.querySelector('#event').textContent,scene:qaPassive()});const observer=new MutationObserver(()=>{if(document.querySelector('#event').textContent.includes(s)){observer.disconnect();qaReplacement=take();requestAnimationFrame(()=>qaReplacementNext=take())}});observer.observe(document.querySelector('#event'),{childList:true,subtree:true,characterData:true})}""",[key,success])
def import_fixture(p,n,answer=True,kind="json",new=False):
 old=codes(p);w=writes(p);before=p.evaluate("qaPassive()");success="Damaged record repaired after explicit validation." if kind=="repair" else "New original paper-card review started." if new else "Exact original-input paper review restored after consent;"
 replacement_observer(p,success)
 if new:p.locator("#new-btn").click();decide(p,answer)
 else:upload(p,"fixture-"+n+".json",kind,answer)
 try:p.wait_for_function("qaReplacement!==null&&qaReplacementNext!==null")
 except Exception:
  save("replacement-timeout-"+n+".json",dict(event=p.locator("#event").inner_text(),counts=counts(p),codes=codes(p),observer=p.evaluate("()=>[qaReplacement,qaReplacementNext]")));raise
 now,later=p.evaluate("()=>[qaReplacement,qaReplacementNext]");expected=fixtures[n]["raw"];q=dict(name=n,kind=kind,new=new,priorCodes=old,writesBefore=w,before=before,immediate=now,nextRAF=later);replacements.append(q);save("replacements.json",replacements)
 assert now["raw"]==later["raw"]==raw(p)==expected and now["writes"]==later["writes"]==w+1 and now["attempts"]==later["attempts"] and original_pose_same(before,now["scene"],False) and original_pose_same(now["scene"],later["scene"]) and exact_svg_visibility(now["scene"],True) and exact_svg_visibility(later["scene"],True)
 record(p,"replacement-"+str(len(replacements)),n);step("actual explicit current input replacement "+n)
def paper_shape_pixels(mode,theme,chart,im,edges):
 back,ink,wire,panel,mark={"dark":("#28231e","#f2dfbb","#abd6ca","#344f4a","#e5b372"),"light":("#f4e9d4","#352b23","#315c59","#c6d8ca","#9c542b")}[theme]
 points=[("background",20,20,back),("R1 interior",160,184,panel),("R2 interior",420,184,panel),("circle stroke",81,293,ink),("original wire",107,228,wire),("gap marker" if mode=="gap" else "continuous wire",328 if mode=="gap" else 330,182 if mode=="gap" else 195,mark if mode=="gap" else wire)]
 a,b,c,d,x,y=chart["matrix"];sx,sy=chart["scroll"];result=[]
 for name,u,v,color in points:
  point=[math.floor(a*u+c*v+x+sx-edges[0]),math.floor(b*u+d*v+y+sy-edges[1])]
  if not (0<=point[0]<im.width and 0<=point[1]<im.height):return None
  rgb=list(im.getpixel(tuple(point)));expected=[int(color[i:i+2],16) for i in (1,3,5)]
  result.append(dict(name=name,source=[u,v],pixel=point,actual=rgb,expected=expected,passColor=max(abs(u-v) for u,v in zip(rgb,expected))<=30))
 return result
def exact_paper_elements(mode,theme,elements,text):
 try:
  back,ink,wire,panel,mark={"dark":("#28231e","#f2dfbb","#abd6ca","#344f4a","#e5b372"),"light":("#f4e9d4","#352b23","#315c59","#c6d8ca","#9c542b")}[theme]
  assert mode in ("complete","gap");rows=[]
  def el(tag,attrs,t=""):rows.append(dict(tag=tag,attributes={k:str(v) for k,v in attrs.items()},text=t))
  def rect(x,y,w,h,f,s,z):el("rect",dict(x=x,y=y,width=w,height=h,fill=f,stroke=s,**{"stroke-width":z}))
  def tx(t,x,y,z,a="middle",c=ink,b=False):el("text",dict(x=x,y=y,fill=c,**{"font-size":z,"text-anchor":a,"font-weight":"bold" if b else "normal"}),t)
  def path(points,c=wire):el("polyline",dict(points=points,fill="none",stroke=c,**{"stroke-width":5,"stroke-linejoin":"round","stroke-linecap":"round"}))
  rect(0,0,660,436,back,back,0);tx("DETACHED IDEAL PAPER CARD",330,43,32,b=True);tx("OPEN GAP" if mode=="gap" else "CONTINUOUS SERIES",330,87,32,c=mark,b=True)
  for pts in ("107,267 107,195 146,195","254,195 282,195","378,195 406,195","514,195 553,195 553,339 107,339 107,319"):path(pts)
  if mode=="gap":
   path("282,195 304,195");path("356,195 378,195");path("304,195 352,169",mark)
  else:path("282,195 378,195")
  rect(146,175,108,40,panel,ink,3);rect(406,175,108,40,panel,ink,3)
  tx("R1",200,205,26,b=True);tx("R2",460,205,26,b=True);tx("3.3 kΩ",200,151,31,b=True);tx("6.8 kΩ",460,151,31,b=True)
  el("circle",dict(cx=107,cy=293,r=26,fill="none",stroke=ink,**{"stroke-width":4}));tx("1 V",160,285,30,"start");tx("normalized paper reference",160,316,28,"start",b=True);tx("NO FIXTURE CONNECTION",330,397,29,b=True)
  if not type(elements) is list or elements!=rows:return False
  texts=[r for r in rows if r["tag"]=="text"]
  return len(text)==len(texts) and all(t["text"]==r["text"] and type(t["x"]) in (float,int) and type(t["y"]) in (float,int) and t["x"]==int(r["attributes"]["x"]) and t["y"]==int(r["attributes"]["y"]) and t["fontAttribute"]==r["attributes"]["font-size"] and t["font"]==r["attributes"]["font-size"]+"px" and t["weightAttribute"]==r["attributes"]["font-weight"] and t["weight"]==("700" if r["attributes"]["font-weight"]=="bold" else "400") and t["family"]=='"BTS Century", Georgia, serif' and t["anchorAttribute"]==t["anchor"]==r["attributes"]["text-anchor"] and t["fill"]=="rgb("+", ".join(str(int(r["attributes"]["fill"][n:n+2],16)) for n in (1,3,5))+")" for t,r in zip(text,texts))
 except (KeyError,TypeError,ValueError,AssertionError):return False
def exact_svg_mapping(q):
 try:
  r=q["rect"];v=q["view"];m=q["matrix"];css=q["svgLayout"]
  def num(x):return type(x) in (int,float) and math.isfinite(x)
  if not all(type(a) is list and len(a)==n and all(num(x) for x in a) for a,n in ((r,4),(v,4),(m,6))) or v!=[0,0,660,436] or r[2]<=0 or r[3]<=0:return False
  if css["viewBoxAttr"]!="0 0 660 436" or css["preserveAttr"] is not None or type(css["align"]) is not int or css["align"]!=6 or type(css["meet"]) is not int or css["meet"]!=1 or css["display"]!="block" or css["widthStyle"]!="" or css["heightStyle"]!="" or css["border"]!=["0px"]*4 or css["padding"]!=["0px"]*4:return False
  def px(s):
   if type(s) is not str or not s.endswith("px"):raise ValueError("native CSS pixel value")
   v=float(s[:-2]);assert math.isfinite(v) and v>0;return v
  if abs(px(css["computedWidth"])-r[2])>1/64 or abs(px(css["computedHeight"])-r[3])>1/64 or abs(r[3]-r[2]*436/660)>1/64:return False
  x,y,w,h=r;scale=min(w/660,h/436);tx=x+(w-660*scale)/2;ty=y+(h-436*scale)/2;a,b,c,d,e,f=m
  if a<=0 or d<=0 or b!=0 or c!=0 or a!=d:return False
  # Independently derive the source default xMidYMid meet mapped viewport
  # corners; compare absolute subpixel geometry, not a relative tolerance.
  for u,v in ((0,0),(660,0),(0,436),(660,436)):
   if abs(a*u+c*v+e-(scale*u+tx))>1/64 or abs(b*u+d*v+f-(scale*v+ty))>1/64:return False
  return True
 except (KeyError,TypeError,ValueError,AssertionError,IndexError):return False
def chart_clip(a,b):
 try:
  def num(x):return type(x) in (int,float) and math.isfinite(x)
  if a!=b or not all(num(a[k]) and a[k]==1 for k in ("dpr","visualScale")) or a["pageOffset"]!=a["scroll"]:return None
  r=a["rect"];scroll=a["scroll"];box=a["locator"];vp=a["viewport"]
  if len(r)!=4 or len(scroll)!=2 or len(vp)!=2 or any(not num(v) for v in r+scroll+a["pageOffset"]+vp) or any(type(v) is not int or v<=0 for v in vp) or set(box)!={"x","y","width","height"} or any(not num(v) for v in box.values()) or [box[k] for k in ("x","y","width","height")]!=r:return None
  x,y,w,h=r;sx,sy=scroll
  if w<=0 or h<=0 or min(x+sx,y+sy,sx,sy)<0 or x<0 or y<0 or x+w>vp[0] or y+h>vp[1]:return None
  return [math.floor(x+sx),math.floor(y+sy),math.ceil(x+sx+w),math.ceil(y+sy+h)]
 except (KeyError,TypeError,ValueError):return None
def check_image(path):
 with Image.open(path) as im:return im.convert("RGB")
FOOTER_TEXT=("Build the Simulation / Instrument 11-10","Documentary and synthetic mathematics only · No operational or physical validation")
def footer_source_font(q):
 # Exact new approved source size; this must come from each actual current
 # native computed span, not a reconstructed old actual footer receipt.
 return type(q["items"]) is list and len(q["items"])==2 and tuple(v["text"] for v in q["items"])==FOOTER_TEXT and all(type(v.get("fontSize")) is str and v["fontSize"]=="14px" and type(v.get("font")) is str and v["font"]=='"BTS Gothic", sans-serif' for v in q["items"])
def footer_pixels(q,full):
 # Complete exact original text roster and every actual non-space Range;
 # no OCR or claim of all font glyphs. Compare only these bound native
 # text pixel regions against actual source-family computed ink.
 def finite_box(r):return type(r) is list and len(r)==4 and all(type(v) in (int,float) and math.isfinite(v) for v in r)
 assert q["theme"] in ("dark","light") and type(q["client"]) is int and q["scroll"]==q["client"] and q["body"]<=q["client"] and q["viewport"][0] in (320,390) and q["viewport"][1]==844 and 0<q["client"]<=q["viewport"][0] and q["dpr"]==q["visualScale"]==1 and q["scrollX"]==0 and full.size==tuple(q["viewport"])
 assert finite_box(q["rect"]);x,y,w,h=q["rect"];bottom=y+h;assert 0<=x<x+w<=q["client"] and 0<=y<bottom and y<844
 assert len(q["items"])==2 and tuple(v["text"] for v in q["items"])==FOOTER_TEXT
 # Native integer scroll may leave strictly less than one CSS pixel of
 # trailing nontext footer padding past the viewport. No text/span/Range
 # may cross the native viewport, nor may an arbitrary viewport clip pass.
 trailing=max(0,bottom-844)
 if trailing:
  sy=q["scrollY"];assert 0<trailing<1 and type(sy) is int and sy>=0 and q["visualOffset"]==[0,0]
  body_rect=[0,-sy,q["client"],bottom+sy];body_client=[0,-sy,q["client"],844+sy];root_client=[0,0,q["client"],844]
  for item in q["items"]:
   span,footer,body,root=item["ancestors"]
   assert [a["node"] for a in (span,footer,body,root)]==["SPAN","FOOTER","BODY","HTML"] and span["rect"]==item["rect"] and footer["rect"]==q["rect"] and body["rect"]==root["rect"]==body_rect and body["clientRect"]==body_client and root["clientRect"]==root_client and root["scroll"]==[0,sy]
 # Keep the original exact rectangle for source and Range containment.
 # Clip only the final nontext raster edge to the actual existing PNG.
 for item in q["items"]:
  boxes=[item["rect"],item["contentRect"],*item["lineRects"],*[r["rect"] for r in item["rows"]]]
  assert all(finite_box(v) and 0<=v[0]<v[0]+v[2]<=q["client"] and 0<=v[1]<v[1]+v[3]<=844 for v in boxes)
 viewport_intersection=[x,y,x+w,min(bottom,844)];cp=[math.floor(x),math.floor(y),math.ceil(x+w),math.ceil(min(bottom,844))];crop=full.crop(cp)
 rows=[];failed=[];used=set();raster_used=set();prior_span=None;line_receipts=[]
 for item in q["items"]:
  assert item["display"]=="block" and type(item["font"]) is str and item["font"]=='"BTS Gothic", sans-serif' and item["visibility"]=="visible" and item["opacity"]=="1" and item["transform"]=="uppercase" and item["direction"]=="ltr" and item["writingMode"]=="horizontal-tb" and finite_box(item["rect"]) and finite_box(item["contentRect"])
  assert item["paddingBorder"]==[0,0,0,0,0,0,0,0] and item["contentRect"]==item["rect"]
  sx,sy,sw,sh=item["contentRect"];assert x<=sx<sx+sw<=x+w and y<=sy<sy+sh<=y+h
  # Exact original normal-flow display:block siblings occupy separate
  # ordered source spans of the same available measure.
  if prior_span:
   px,py,pw,ph=prior_span;assert sx==px and sw==pw and py+ph<=sy
  prior_span=item["contentRect"]
  text=item["text"];rr=item["rows"];want=[(i,c) for i,c in enumerate(text) if not c.isspace()]
  assert [(v["i"],v["char"]) for v in rr if not v["char"].isspace()]==want and all(type(v["i"]) is int and 0<=v["i"]<len(text) and v["char"]==text[v["i"]] and finite_box(v["rect"]) for v in rr) and [v["i"] for v in rr]==sorted(set(v["i"] for v in rr))
  # Native whole original text Range provides actual line rectangles.
  # Tie the complete ordered individual Range geometry to their extent.
  lines=item["lineRects"];assert type(lines) is list and lines and all(finite_box(v) for v in lines)
  byline=[[] for _ in lines];prior_line=None;perindex={}
  for line in lines:
   lx,ly,lw,lh=line;assert sx<=lx<lx+lw<=sx+sw and sy<=ly<ly+lh<=sy+sh
   if prior_line:assert prior_line[1]+prior_line[3]<=ly
   prior_line=line
  for v in rr:
   vx,vy,vw,vh=v["rect"];assert vw>0 and vh>0
   owners=[i for i,(lx,ly,lw,lh) in enumerate(lines) if lx<=vx and vx+vw<=lx+lw+1e-6 and ly<=vy and vy+vh<=ly+lh+1e-6]
   assert len(owners)==1;byline[owners[0]].append(v)
  assert [v["i"] for group in byline for v in group]==[v["i"] for v in rr]
  for li,(line,group) in enumerate(zip(lines,byline)):
   assert group and any(not v["char"].isspace() for v in group)
   lx,ly,lw,lh=line;rects=[v["rect"] for v in group];assert abs(min(v[0] for v in rects)-lx)<1e-6 and abs(max(v[0]+v[2] for v in rects)-(lx+lw))<1e-6
   centers=[v[0]+v[2]/2 for v in rects];assert all(a<b for a,b in zip(centers,centers[1:])) and all(a[0]<=b[0] for a,b in zip(rects,rects[1:]))
   line_receipts.append(dict(text=text,line=li,rect=line,indices=[v["i"] for v in group]))
   # Native per-character range overlap and kerning remain allowed.
   # Partition raster witness columns at neighboring measured centers.
   # A single pixel cannot witness more than one glyph on the same line.
   edges=[lx,*[(a+b)/2 for a,b in zip(centers,centers[1:])],lx+lw]
   for j,v in enumerate(group):perindex[v["i"]]=(li,edges[j],edges[j+1],ly,ly+lh)
  rgb=(196,181,157) if q["theme"]=="dark" else (105,88,65);background=(37,35,31) if q["theme"]=="dark" else (239,232,217);assert item["color"]=="rgb(%d, %d, %d)"%rgb and q["bodyBackground"]=="rgb(%d, %d, %d)"%background
  assert [v["node"] for v in item["ancestors"]]==["SPAN","FOOTER","BODY","HTML"] and all(finite_box(v["rect"]) and finite_box(v["clientRect"]) and type(v["scroll"]) is list and len(v["scroll"])==2 and all(type(a) in (int,float) and math.isfinite(a) for a in v["scroll"]) and type(v["viewportClip"]) is bool and v["viewportClip"] is (v["node"]=="HTML") and v["visibility"]=="visible" and v["display"]!="none" and v["opacity"]=="1" and v["clipPath"]=="none" and v["overflowX"] in ("visible","clip","hidden","scroll","auto") and v["overflowY"] in ("visible","clip","hidden","scroll","auto") for v in item["ancestors"])
  prior=None
  for v in rr:
   if v["char"].isspace():continue
   x0,y0,ww,hh=v["rect"];assert ww>0 and hh>0
   r0=tuple(v["rect"]);assert r0 not in used;used.add(r0)
   assert sx<=x0<x0+ww<=sx+sw and sy<=y0<y0+hh<=sy+sh
   # Native Range geometry is not a glyph ink bounding box. Adjacent
   # ranges may overlap at an edge; only ordinal line progression and
   # distinct region identity are required. A wrapped line advances Y.
   if prior:
    px,py,pw,ph=prior
    same_line=min(y0+hh,py+ph)>max(y0,py)
    if same_line:assert x0>=px and x0+ww/2>px+pw/2
    else:assert y0>=py+ph
   prior=r0
   box=[math.floor(x0),math.floor(y0),math.ceil(x0+ww),math.ceil(y0+hh)]
   assert tuple(box) not in raster_used;raster_used.add(tuple(box))
   li,left,right,top,bottom=perindex[v["i"]]
   owned_cols=[i for i in range(box[0],box[2]) if left<=i+.5<right and x0<=i+.5<x0+ww];owned_rows=[j for j in range(box[1],box[3]) if top<=j+.5<bottom and y0<=j+.5<y0+hh]
   valid=x<=x0<x0+ww<=x+w and y<=y0<y0+hh<=y+h and 0<=box[0]<box[2]<=full.width and 0<=box[1]<box[3]<=full.height
   for ancestor in item["ancestors"]:
    ax,ay,aw,ah=ancestor["clientRect"];assert not ancestor["viewportClip"] or (ax,ay,aw,ah)==(0,0,q["client"],q["viewport"][1])
    if ancestor["overflowX"]!="visible":valid=valid and ax<=x0<x0+ww<=ax+aw
    if ancestor["overflowY"]!="visible":valid=valid and ay<=y0<y0+hh<=ay+ah
   count=background_count=owned_ink=0
   if valid:
    im=full.crop(box);pixels=list(im.getdata());count=sum(max(abs(a-b) for a,b in zip(px,rgb))<=45 for px in pixels);background_count=sum(max(abs(a-b) for a,b in zip(px,background))<=12 for px in pixels)
    owned_ink=sum(max(abs(a-b) for a,b in zip(full.getpixel((i,j)),rgb))<=45 for i in owned_cols for j in owned_rows)
   rows.append(dict(text=text,index=v["i"],char=v["char"],line=li,box=box,visible=bool(valid),inkPixels=count,backgroundPixels=background_count,ownedColumns=owned_cols,ownedRows=owned_rows,ownedInkPixels=owned_ink))
   if not valid or count<1 or background_count<1 or owned_ink<1:failed.append([text,v["i"],"clipped or missing distinct source-color text pixels"])
 from PIL import ImageStat
 dev=ImageStat.Stat(crop).stddev
 if max(dev)<=5:failed.append(["footer variation"])
 return dict(cropBox=cp,viewportIntersection=viewport_intersection,trailingNontextClipCssPx=trailing,stddev=dev,textPixels=rows,lineReceipts=line_receipts,failed=failed,passed=not failed)
def footer_proof(p,n):
 p.locator("footer").scroll_into_view_if_needed();settle(p)
 get="""()=>{const f=document.querySelector('footer'),r=f.getBoundingClientRect(),root=document.documentElement,rect=b=>[b.x,b.y,b.width,b.height];return {client:root.clientWidth,scroll:root.scrollWidth,body:document.body.scrollWidth,bodyBackground:getComputedStyle(document.body).backgroundColor,rect:rect(r),theme:root.dataset.theme,viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,visualScale:visualViewport.scale,scrollX,scrollY,visualOffset:[visualViewport.offsetLeft,visualViewport.offsetTop],items:[...f.querySelectorAll('span')].map(e=>{const t=e.firstChild,rows=[];for(let i=0;i<t.length;i++){const r=document.createRange();r.setStart(t,i);r.setEnd(t,i+1);for(const b of r.getClientRects())if(b.width>0&&b.height>0)rows.push({i,char:t.textContent[i],rect:rect(b)})}const s=getComputedStyle(e),ancestors=[];for(let a=e;a;a=a.parentElement){const b=a.getBoundingClientRect(),z=getComputedStyle(a);ancestors.push({node:a.nodeName,rect:rect(b),clientRect:a===root?[0,0,root.clientWidth,root.clientHeight]:[b.x+a.clientLeft,b.y+a.clientTop,a.clientWidth,a.clientHeight],viewportClip:a===root,scroll:[a.scrollLeft,a.scrollTop],overflowX:z.overflowX,overflowY:z.overflowY,visibility:z.visibility,display:z.display,opacity:z.opacity,clipPath:z.clipPath})}const whole=document.createRange();whole.setStart(t,0);whole.setEnd(t,t.length);const lineRects=[...whole.getClientRects()].filter(b=>b.width>0&&b.height>0).map(rect);const er=e.getBoundingClientRect(),pt=parseFloat(s.paddingTop),pr=parseFloat(s.paddingRight),pb=parseFloat(s.paddingBottom),pl=parseFloat(s.paddingLeft),bt=parseFloat(s.borderTopWidth),br=parseFloat(s.borderRightWidth),bb=parseFloat(s.borderBottomWidth),bl=parseFloat(s.borderLeftWidth);return {text:t.textContent,rows,lineRects,rect:rect(er),contentRect:[er.x+pl+bl,er.y+pt+bt,er.width-pl-pr-bl-br,er.height-pt-pb-bt-bb],paddingBorder:[pt,pr,pb,pl,bt,br,bb,bl],font:s.fontFamily,fontSize:s.fontSize,display:s.display,visibility:s.visibility,opacity:s.opacity,color:s.color,transform:s.textTransform,direction:s.direction,writingMode:s.writingMode,ancestors}})}}"""
 before=early_state(p);q=p.evaluate(get);full=out/(n+"-footer-viewport.png");p.screenshot(path=full,scale="css");after_layout=p.evaluate(get);after=early_state(p);im=check_image(full)
 save(n+"-footer-native-before-validation.json",dict(name=n,layoutBefore=q,layoutAfter=after_layout,before=before,after=after,fullFile=full.name,fullSHA=sha(full.read_bytes())))
 assert q==after_layout and footer_source_font(q) and footer_source_font(after_layout) and q["visualOffset"]==[0,0] and exact_writer_bracket(before,after) and before["raw"]==after["raw"] and before["writes"]==after["writes"] and before["attempts"]==after["attempts"] and before["identity"]==after["identity"]=="SYNTHETIC-PAPER-SERIES-01 · review R"+str(json.loads(before["raw"])["state"]["revision"]) and q["theme"]==n.rsplit("-",1)[1] and q["viewport"][0]==(320 if "320" in n else 390)
 proof=footer_pixels(q,im);f=out/(n+"-footer.png");native_crop=im.crop(proof["cropBox"]);native_crop.save(f);encoded=Image.open(f);assert Image.open(full).format=="PNG" and Image.open(full).size==tuple(q["viewport"]) and encoded.format=="PNG" and encoded.size==native_crop.size and encoded.convert("RGB").tobytes()==native_crop.tobytes()
 q.update(name=n,file=f.name,sha256=sha(f.read_bytes()),image=list(native_crop.size),stddev=proof["stddev"],rawBefore=before["raw"],rawAfter=after["raw"],writesBefore=before["writes"],writesAfter=after["writes"],before=before,after=after,layoutAfter=after_layout,fullFile=full.name,fullSHA=sha(full.read_bytes()),textProof=proof);save(n+"-footer.json",q);screen_headings.append(q);save("footers.json",screen_headings)
 if not proof["passed"]:visual_failures.append(dict(metric=n,node="native footer",failed=proof["failed"],fullPNG=full.name,fullSHA=q["fullSHA"]))
def native_phase(p,events=None,companion=None):
 q=early_state(p);f=p.evaluate("qaNativeFrame()");doc=binding(p)
 assert q["draws"]==f["sequence"] and all(q["scene"][k]==f[k] for k in ("sceneUUID","cameraUUID","sourceUUID"))
 local=p.evaluate("([e,c])=>({native:e?window[e]:[],companion:c?window[c]:null,observedTime:performance.now()})",[events,companion]);r=dict(evidence=q,frame=f,document=doc,native=local["native"],localObservedTime=local["observedTime"],observedMonotonicNs=time.monotonic_ns());
 if companion is not None:r["companion"]=local["companion"]
 return r
def native_frame_valid(f):
 def vec(x,n):return type(x) is list and len(x)==n and all(type(v) in (int,float) and math.isfinite(v) for v in x)
 try:
  c=f["camera"];r=f["rect"];b=f["backing"];vp=f["viewport"]
  return all(type(f[k]) is str and bool(f[k]) for k in ("sourceUUID","cameraUUID","sceneUUID","documentURL")) and type(f["timeOrigin"]) in (float,int) and math.isfinite(f["timeOrigin"]) and f["timeOrigin"]>=0 and type(f["observedTime"]) in (int,float) and math.isfinite(f["observedTime"]) and f["observedTime"]>=0 and f["topDocument"] is f["rendererUUIDOwner"] is True and type(f["sequence"]) is int and f["sequence"]>=0 and type(c) is list and len(c)==4 and vec(c[0],3) and vec(c[1],4) and vec([c[2]],1) and c[2]>0 and vec(c[3],16) and vec(r,4) and r==[120,80,800,600] and b==[800,600] and all(type(v) is int for v in b) and len(vp)==2 and all(type(v) is int and v>0 for v in vp)
 except (KeyError,TypeError,IndexError,ValueError):return False
def native_phase_valid(a,b):
 try:
  x,y=a["evidence"],b["evidence"];f,g=a["frame"],b["frame"];doc=a["document"];h=doc["cdpAnchor"]
  return type(doc["receiptCompletedMonotonicNs"]) is int and doc["receiptCompletedMonotonicNs"]>=0 and exact_writer_bracket(x,y) and native_frame_valid(f) and native_frame_valid(g) and a["document"]==b["document"] and f["documentURL"]==g["documentURL"]==doc["documentKey"][3]==h["url"] and all(f[k]==g[k] for k in ("sceneUUID","cameraUUID","sourceUUID","timeOrigin","rect","backing","viewport")) and all(x["scene"][k]==f[k] and y["scene"][k]==g[k] for k in ("sceneUUID","cameraUUID","sourceUUID")) and x["draws"]==f["sequence"]<=g["sequence"]==y["draws"] and all(type(z["observedMonotonicNs"]) is int and z["observedMonotonicNs"]>=doc["receiptCompletedMonotonicNs"] for z in (a,b)) and a["observedMonotonicNs"]<=b["observedMonotonicNs"] and all(type(v["localObservedTime"]) in (int,float) and math.isfinite(v["localObservedTime"]) and v["frame"]["observedTime"]<=v["localObservedTime"] and all(type(e["observedTime"]) in (int,float) and math.isfinite(e["observedTime"]) and e["observedTime"]<=v["localObservedTime"] for e in v["native"]) for v in (a,b)) and a["localObservedTime"]<=b["localObservedTime"] and all(x[k]==y[k] for k in ("raw","writes","attempts"))
 except (KeyError,TypeError,IndexError,ValueError):return False
def native_phase_event(e,a,b,roster=None):
 try:
  f=e["frame"];x,y=a["evidence"],b["evidence"];kind=e["kind"];r=e["ray"];owner=e["targetInstrument"] is True and e["targetNode"]=="CANVAS" and e["target"]=="instrument" and e["targetDocument"] is False
  document=e["targetDocument"] is True and e["targetNode"]=="#document" and e["targetInstrument"] is False and e.get("target") is None
  if not native_phase_valid(a,b) or not native_frame_valid(f) or e["trusted"] is not True or e["currentDocument"] is not True or not (owner or (document and kind in ("pointerup","pointercancel","lostpointercapture"))) or type(e["primary"]) is not bool or e["pointerType"] not in ("mouse","pen","touch") or type(e["pointerId"]) is not int or e["pointerId"]<0 or type(e["button"]) is not int or type(e["buttons"]) is not int or e["buttons"]<0 or not all(type(e[k]) in (int,float) and math.isfinite(e[k]) for k in ("x","y")) or not native_event_times([e]):return False
  if not all(f[k]==a["frame"][k]==b["frame"][k] for k in ("sceneUUID","cameraUUID","sourceUUID","documentURL","timeOrigin","rect","backing","viewport")) or not a["frame"]["sequence"]<=f["sequence"]<=b["frame"]["sequence"] or not a["localObservedTime"]<=e["observedTime"]<=f["observedTime"]<=b["localObservedTime"] or not all(e[k]==f[k] for k in ("sceneUUID","cameraUUID","sourceUUID")) or e["raw"]!=x["raw"] or e["authority"]!=x["authority"] or not all(type(e[k]) is int and x[k]<=e[k]<=y[k] for k in ("reads","writes","attempts")):return False
  if document:return r is None
  if not isinstance(r,dict) or r["camera"]!=f["camera"] or r["rect"]!=f["rect"] or r["frameSequence"]!=f["sequence"] or not all(r[k]==f[k] for k in ("sceneUUID","cameraUUID","sourceUUID")):return False
  # Capture/terminal native coordinates remain metadata; no movement proof inferred.
  def vec(v):return type(v) is list and len(v)==3 and all(type(x) in (float,int) and math.isfinite(x) for x in v)
  if not vec(r["rayOrigin"]) or not vec(r["rayDirection"]) or not math.isclose(math.hypot(*r["rayDirection"]),1,abs_tol=1e-9):return False
  if kind not in ("pointerdown","pointermove"):
   h=r["hit"]
   return type(r["owned"]) is bool and (r["owner"] is None if h is None else all(type(h[k]) is str and h[k] for k in ("node","uuid")) and vec(h["point"]) and type(h["distance"]) in (int,float) and math.isfinite(h["distance"]) and h["distance"]>=0 and (r["owner"] is None or mesh_owner_matches(r,roster)))
  return roster is not None and r["owned"] is True and mesh_owner_matches(r,roster)
 except (KeyError,TypeError,IndexError,ValueError):return False
def pointer_phase_prefix(phases,roster):
 try:
  if type(phases) is not list or len(phases)<2 or phases[0]["native"]!=[]:return False
  complete=phases[-1]["native"]
  if not native_event_times(complete):return False
  for a,b in zip(phases,phases[1:]):
   x,y=a["native"],b["native"]
   if type(x) is not list or type(y) is not list or y[:len(x)]!=x or len(y)<len(x) or not native_phase_valid(a,b):return False
   if not all(native_phase_event(v,a,b,roster) for v in y[len(x):]):return False
  return all(v["frame"]["sequence"]<=w["frame"]["sequence"] and v["frame"]["observedTime"]<=w["frame"]["observedTime"] and all(v[k]<=w[k] for k in ("reads","writes","attempts")) for v,w in zip(complete,complete[1:]))
 except (KeyError,TypeError,IndexError,ValueError,AssertionError):return False
def pointer_phase_host(q,phases,preparatory=False):
 try:
  before,down=phases[:2];terminal=phases[-1];issue=q["issueMonotonicNs"];observed=q["observedMonotonicNs"];receipt=before["document"]["receiptCompletedMonotonicNs"]
  stamps=[receipt,issue,observed]+[p["observedMonotonicNs"] for p in phases]
  if not all(type(v) is int and v>=0 for v in stamps) or not receipt<=issue or not terminal["observedMonotonicNs"]<=observed or not all(a["observedMonotonicNs"]<=b["observedMonotonicNs"] for a,b in zip(phases,phases[1:])):return False
  if preparatory:return issue<=before["observedMonotonicNs"]<=down["observedMonotonicNs"]
  return before["observedMonotonicNs"]<=issue<=down["observedMonotonicNs"]
 except (KeyError,TypeError,IndexError,ValueError):return False
def wheel_native_binding(q):
 try:
  a,b=q["before"],q["after"];e=q["events"];pa,pb=a["phase"],b["phase"];fa,fb=pa["frame"],pb["frame"]
  if a["events"]!=pa["native"] or b["events"]!=pb["native"] or pb["native"]!=pa["native"]+e or not native_phase_valid(pa,pb) or a["document"]!=pa["document"] or b["document"]!=pb["document"] or a["camera"]!=fa["camera"] or b["camera"]!=fb["camera"] or a["scene"]!=pa["evidence"]["scene"] or b["scene"]!=pb["evidence"]["scene"]:return False
  if not all(type(q[k]) is int and q[k]>=0 for k in ("issueMonotonicNs","driverReturnedMonotonicNs","observedMonotonicNs")) or not pa["observedMonotonicNs"]<=q["issueMonotonicNs"]<=q["driverReturnedMonotonicNs"]<=pb["observedMonotonicNs"]<=q["observedMonotonicNs"]:return False
  if not all(r["raw"]==r["phase"]["evidence"]["raw"] and r["authority"]==r["phase"]["evidence"]["authority"] and r["lease"]==r["phase"]["evidence"]["nativeLease"]["held"] and r["reads"]==r["phase"]["evidence"]["reads"] and r["sequence"]==r["phase"]["frame"]["sequence"] and r["writes"]==r["phase"]["evidence"]["writes"] and r["attempts"]==r["phase"]["evidence"]["attempts"] for r in (a,b)):return False
  for v in e:
   f=v["frame"]
   if not native_frame_valid(f) or not all(f[k]==fa[k]==fb[k] for k in ("documentURL","timeOrigin","sceneUUID","cameraUUID","sourceUUID","rect","backing","viewport")) or not fa["sequence"]<=f["sequence"]<=fb["sequence"] or not pa["localObservedTime"]<=v["observedTime"]<=f["observedTime"]<=pb["localObservedTime"] or v["raw"]!=a["raw"] or v["authority"]!=a["authority"] or type(v["reads"]) is not int or not a["reads"]<=v["reads"]<=b["reads"] or not all(type(v[k]) is int and v[k]==a[k] for k in ("writes","attempts")):return False
   if v["kind"]=="wheel":
    if v["targetInstrument"] is not True or v["targetDocument"] is not False or v["targetNode"]!="CANVAS" or v["target"]!="instrument" or type(v["deltaMode"]) is not int or v["deltaMode"]!=0 or not all(type(v[k]) in (int,float) and math.isfinite(v[k]) for k in ("x","y","deltaX","deltaY")) or v["deltaY"]!=-100 or v["deltaX"]!=0 or not all(type(w) in (int,float) and math.isfinite(w) for w in q["point"]) or len(q["point"])!=2 or not (fa["rect"][0]<=v["x"]<fa["rect"][0]+fa["rect"][2] and fa["rect"][1]<=v["y"]<fa["rect"][1]+fa["rect"][3]) or not all(math.floor(w)<=v[k]<=math.ceil(w) for k,w in zip(("x","y"),q["point"])):return False
   else:
    if v["targetInstrument"] is not False or v["targetNode"] not in ("#document","BODY","BUTTON") or type(v["targetDocument"]) is not bool or v["targetDocument"] is not (v["targetNode"]=="#document") or any(v[k] is not None for k in ("x","y","deltaMode","deltaX","deltaY")):return False
  reset=q["reset"]
  if q["name"] in ("native-pinch","synthetic-control-down-then-native-pinch","genuine-control-down","native-pinch-after-control-up"):
   if reset is None:return False
   x,y=reset["before"],reset["after"];v=reset["event"]
   if not native_phase_valid(x,y) or y["frame"]["camera"]!=fa["camera"] or fa["camera"][2]!=1 or y["frame"]["sequence"]>fa["sequence"] or y["document"]!=pa["document"] or y["observedMonotonicNs"]>pa["observedMonotonicNs"] or y["localObservedTime"]>pa["localObservedTime"] or v["raw"]!=x["evidence"]["raw"] or v["authority"]!=x["evidence"]["authority"] or not all(type(v[k]) is int and x["evidence"][k]<=v[k]<=y["evidence"][k] for k in ("reads","writes","attempts")) or not all(v["frame"][k]==x["frame"][k]==y["frame"][k] for k in ("sourceUUID","sceneUUID","cameraUUID","rect","backing","viewport")) or v["kind"]!="click" or v["trusted"] is not True or v["targetNode"]!="BUTTON" or v["pose"]!="front" or v["current"]!="document" or v["frame"]["documentURL"]!=fa["documentURL"] or v["frame"]["timeOrigin"]!=fa["timeOrigin"] or not native_frame_valid(v["frame"]) or not x["frame"]["sequence"]<=v["frame"]["sequence"]<=y["frame"]["sequence"] or y["native"]!=x["native"]+[v] or not x["localObservedTime"]<=v["observedTime"]<=v["frame"]["observedTime"]<=y["localObservedTime"] or not native_event_times([v]):return False
  elif reset is not None:return False
  return True
 except (KeyError,TypeError,IndexError,ValueError):return False
def wheel_reset_keys(reset,prior,current):
 try:
  x,y=reset["before"],reset["after"];before=prior["after"]["phase"];after=current["before"]["phase"];a,b=x["companion"],y["companion"];click=reset["event"]
  if not native_phase_valid(before,x) or not native_phase_valid(x,y) or not native_phase_valid(y,after) or not prior["observedMonotonicNs"]<=x["observedMonotonicNs"] or a!=before["native"] or b!=after["native"] or b[:len(a)]!=a:return False
  extra=b[len(a):]
  if [(v["kind"],v["trusted"],v["key"]) for v in extra]!=[("keydown",True," "),("keyup",True," ")] or not native_event_times(extra+[click]):return False
  for v in extra:
   f=v["frame"]
   if v["trusted"] is not True or v["ctrl"] is not False or v["current"]!="document" or v["targetNode"]!="BUTTON" or v["targetInstrument"] is not False or v["targetDocument"] is not False or v["pose"]!="front" or any(v[k] is not None for k in ("x","y","deltaMode","deltaX","deltaY")) or not native_frame_valid(f) or not all(f[k]==x["frame"][k]==y["frame"][k] for k in ("sceneUUID","cameraUUID","sourceUUID","documentURL","timeOrigin","rect","backing","viewport")) or not x["frame"]["sequence"]<=f["sequence"]<=y["frame"]["sequence"] or not x["localObservedTime"]<=v["observedTime"]<=f["observedTime"]<=y["localObservedTime"] or v["raw"]!=x["evidence"]["raw"] or v["authority"]!=x["evidence"]["authority"] or not all(type(v[k]) is int and x["evidence"][k]<=v[k]<=y["evidence"][k] for k in ("reads","writes","attempts")):return False
  return click["targetInstrument"] is False and click["targetDocument"] is False and extra[0]["target"]==extra[1]["target"]==click["target"] and extra[0]["frame"]["observedTime"]<=extra[1]["frame"]["observedTime"]<=click["frame"]["observedTime"]
 except (KeyError,TypeError,IndexError,ValueError):return False
def wheel_observer_order(rows):
 try:
  if rows[0]["before"]["phase"]["native"]!=[]:return False
  reset_prefix=[]
  for prior,current in zip(rows,rows[1:]):
   a,b=prior["after"]["phase"],current["before"]["phase"]
   if not native_phase_valid(a,b) or prior["observedMonotonicNs"]>b["observedMonotonicNs"]:return False
   if current["reset"] is None:
    if a["native"]!=b["native"]:return False
   else:
    if not wheel_reset_keys(current["reset"],prior,current) or current["reset"]["before"]["native"]!=reset_prefix:return False
    reset_prefix=current["reset"]["after"]["native"]
  all_events=rows[-1]["after"]["phase"]["native"]
  return native_event_times(all_events) and all(a["frame"]["sequence"]<=b["frame"]["sequence"] and a["frame"]["observedTime"]<=b["frame"]["observedTime"] and all(a[k]<=b[k] for k in ("reads","writes","attempts")) for a,b in zip(all_events,all_events[1:]))
 except (KeyError,TypeError,IndexError,ValueError):return False
def exact_wheel_rows(rows):
 try:
  specs=[("synthetic-wheel",[("wheel",False,None)]),("ordinary-wheel",[("wheel",True,None)]),("native-pinch",[("wheel",True,None)]),("synthetic-control-down-then-native-pinch",[("keydown",False,"Control"),("wheel",True,None)]),("genuine-control-down",[("keydown",True,"Control")]),("synthetic-control-up-then-native-wheel",[("keyup",False,"Control"),("wheel",True,None)]),("genuine-control-up",[("keyup",True,"Control")]),("native-pinch-after-control-up",[("wheel",True,None)])]
  if [q["name"] for q in rows]!=[x[0] for x in specs] or not wheel_observer_order(rows):return False
  for q,(name,expected) in zip(rows,specs):
   a,b,e=q["before"],q["after"],q["events"]
   if not wheel_native_binding(q):return False
   if a["document"]!=b["document"] or a["raw"]!=b["raw"] or not isinstance(a["raw"],str) or a["lease"]!=b["lease"] or len(a["lease"])!=1 or a["lease"][0]["name"]!=key or a["lease"][0]["mode"]!="exclusive" or not isinstance(a["lease"][0]["clientId"],str) or not a["lease"][0]["clientId"] or a["authority"]!=b["authority"] or a["authority"]!="Exclusive writer lease" or a["scene"]["sourceUUID"]!=b["scene"]["sourceUUID"]:return False
   if any(type(x[k]) is not int or x[k]<0 for x in (a,b) for k in ("reads","writes","attempts","sequence")) or any(a[k]!=b[k] for k in ("writes","attempts")) or [(v["kind"],v["trusted"],v["key"]) for v in e]!=expected or b["events"][len(a["events"]):]!=e or not native_event_times(e):return False
   if any(type(v["trusted"]) is not bool or type(v["ctrl"]) is not bool or v["current"]!="document" for v in e):return False
   if name in ("synthetic-wheel","genuine-control-down","genuine-control-up"):
    if any(a[k]!=b[k] for k in ("camera","sequence","reads")):return False
   else:
    if b["sequence"]<=a["sequence"] or e[-1]["target"]!="instrument" or e[-1]["deltaY"]!=-100 or e[-1]["deltaMode"]!=0 or e[-1]["ctrl"] is not (name!="ordinary-wheel"):return False
  if any(v["before"]["camera"]!=rows[0]["before"]["camera"] for v in rows if v["reset"] is not None):return False
  ordinary=rows[1]["after"]["camera"][2];pinch=rows[2]["after"]["camera"][2]
  return type(ordinary) in (int,float) and type(pinch) in (int,float) and math.isfinite(ordinary) and math.isfinite(pinch) and pinch>ordinary>1 and rows[3]["after"]["camera"][2]==rows[7]["after"]["camera"][2]==pinch and rows[5]["after"]["camera"][2]==ordinary
 except (KeyError,TypeError,IndexError,ValueError):return False
# Exact pinned Playwright v1.57.0 upstream implementation from input.ts and
# chromium/crInput.ts. Hashes refer to those verified public source files;
# Playwright's actual emitted native events are observed separately.
UNHELD_TRANSPORT_SOURCE={"playwright":"1.57.0","input.ts":"927abf1b1cea880aae7c82117760d9782abe8026d17b0eb94bc55ecdf310cc5f","crInput.ts":"a062f16381a5369d2378ea656571cad6699f8bf149366bfeec7c48f52ff6b15c"}
def unheld_driver_specs(q):
 typ=q["pointerType"];start=q["start"];one=q["move1"];two=q["move2"];terminal=q["terminalPoint"]
 def packet(kind,p,button,buttons):
  v=dict(type=kind,x=p[0],y=p[1],button=button,buttons=buttons,modifiers=0,pointerType=typ)
  if kind!="mouseReleased":v["force"]=.5 if buttons else 0
  if kind!="mouseMoved":v["clickCount"]=1
  return dict(method="Input.dispatchMouseEvent",packet=v)
 if typ=="mouse":
  prepare=dict(method="playwright.mouse.move",point=start);down=dict(method="playwright.mouse.down",button="left");held=dict(method="playwright.mouse.move",point=one);up=dict(method="playwright.mouse.up",button="left",trackedTerminal=terminal)
 elif typ=="pen":
  prepare=packet("mouseMoved",start,"none",0);down=packet("mousePressed",start,"left",1);held=packet("mouseMoved",one,"left",1);up=packet("mouseReleased",terminal,"left",0)
 else:raise ValueError("Unexpected requested pointer type")
 return [prepare,down,held,dict(method="native.releasePointerCapture",pointerId=q.get("pointerId")),packet("mouseMoved",two,"none",0),up]
def unheld_exact_value(a,b):
 if type(a) is not type(b):return False
 if type(a) is dict:return a.keys()==b.keys() and all(unheld_exact_value(a[k],b[k]) for k in a)
 if type(a) is list:return len(a)==len(b) and all(unheld_exact_value(x,y) for x,y in zip(a,b))
 return a==b
def unheld_phase_join(a,b,roster):
 try:
  x,y=a["native"],b["native"]
  return a["observationErrors"]==b["observationErrors"]==[] and native_phase_valid(a,b) and type(x) is type(y) is list and len(x)<=len(y) and unheld_exact_value(y[:len(x)],x) and (not y or native_event_times(y)) and all(native_phase_event(v,a,b,roster) for v in y[len(x):])
 except (KeyError,TypeError,ValueError,IndexError,AssertionError):return False
def unheld_driver_receipts(q):
 try:
  if q["transportSource"]!=UNHELD_TRANSPORT_SOURCE or "failure" in q or "failureObservation" in q:return False
  rows=q["driverReceipts"];names=["prepare","down","held-move","release","unheld-move","terminal"];specs=unheld_driver_specs(q);before=q["initialPhase"];ph=q["phases"];roster=q["sourceRoster"];prep=q["preparationBefore"]
  if [r["name"] for r in rows]!=names or type(rows) is not list or not all(type(q[k]) is list and len(q[k])==2 and all(type(v) in (int,float) and math.isfinite(v) for v in q[k]) for k in ("start","move1","move2","terminalPoint")) or not unheld_exact_value(q["start"],q["projection"]["point"]) or q["move1"]!=[q["start"][0]+1,q["start"][1]] or q["move2"]!=[q["start"][0]+2,q["start"][1]] or not unheld_exact_value(q["terminalPoint"],q["move1"] if q["pointerType"]=="mouse" else q["move2"]):return False
  prior=[prep,before]+ph[:4];following=[None]+ph
  for i,(r,s,a,b) in enumerate(zip(rows,specs,prior,following)):
   x=r["after"]
   if not unheld_exact_value(r["spec"],s) or not unheld_exact_value(r["before"],a) or r["driverFailure"] is not None or r["stream"]!=("qaPointer" if i==0 else "qaCaptureEvents") or not unheld_phase_join(a,x,roster):return False
   times=[r[k] for k in ("preparedMonotonicNs","issueMonotonicNs","driverReturnedMonotonicNs")]+[x["observedMonotonicNs"]]
   if not all(type(v) is int and v>=0 for v in times) or not a["observedMonotonicNs"]<=times[0]<=times[1]<=times[2]<=times[3] or not a["document"]["receiptCompletedMonotonicNs"]<=times[1]:return False
   if i and (x["captured"] is not (i in (1,2)) or not unheld_exact_value(x["pointerIdObserved"],q["pointerId"])):return False
   if i==0:
    if not native_phase_valid(x,before) or before["native"]!=[] or before["captured"] is not None or before["pointerIdObserved"] is not None or prep["native"]!=[] or prep["captured"] is not None or prep["pointerIdObserved"] is not None or not len(x["native"])<=1:return False
    if any(v["kind"]!="pointermove" or v["pointerType"]!=q["pointerType"] or v["primary"] is not True or v["buttons"]!=0 for v in x["native"]):return False
    if x["native"]:
     v=x["native"][0]
     if x["captured"] is not False or not unheld_exact_value(x["pointerIdObserved"],v["pointerId"]):return False
    elif x["captured"] is not None or x["pointerIdObserved"] is not None:return False
   else:
    if b is None or not unheld_phase_join(x,b,roster) or b["captured"] is not x["captured"] or not unheld_exact_value(b["pointerIdObserved"],q["pointerId"]):return False
    if i in (1,3) and not unheld_exact_value(x,{k:v for k,v in b.items() if k!="name"}):return False
   if i and rows[i-1]["after"]["observedMonotonicNs"]>times[0]:return False
  return q["issueMonotonicNs"]<=rows[0]["issueMonotonicNs"] and rows[-1]["after"]["observedMonotonicNs"]<=q["observedMonotonicNs"]
 except (KeyError,TypeError,IndexError,ValueError,AssertionError):return False
def exact_unheld_receipt(q):
 try:
  if q["complete"] is not True or q["pointerType"] not in ("mouse","pen") or type(q["pointerId"]) is not int or q["pointerId"]<0 or q["documentBefore"]!=q["documentAfter"]:return False
  ph=q["phases"];a,g,l,m,z=ph;before=q["initialPhase"];roster=q["sourceRoster"]
  if [x["name"] for x in ph]!=["down","got","release","unheld","terminal"] or [v["captured"] for v in ph]!=[True,True,False,False,False] or any(type(v["captured"]) is not bool for v in ph):return False
  e=z["native"];expected=["pointerdown","gotpointercapture","pointermove","lostpointercapture","pointermove","pointerup"]
  if [v["kind"] for v in e]!=expected or [len(v["native"]) for v in ph]!=[1,3,3,5,6] or any(v["native"]!=e[:len(v["native"])] for v in ph) or before["native"]!=[] or not native_event_times(e):return False
  if not all(native_phase_valid(u,v) for u,v in zip([before]+ph,ph)) or before["document"]!=q["documentBefore"] or z["document"]!=q["documentAfter"] or q["before"]!=before["evidence"]:return False
  if not pointer_phase_prefix([before]+ph,roster) or not pointer_phase_host(q,[before]+ph,preparatory=True) or not unheld_driver_receipts(q):return False
  brackets=[(before,a),(a,g),(a,g),(l,m),(l,m),(m,z)]
  if not all(native_phase_event(v,u,w,roster) and v["primary"] is True and v["pointerId"]==q["pointerId"] and v["pointerType"]==q["pointerType"] for v,(u,w) in zip(e,brackets)):return False
  if [e[i]["buttons"] for i in (0,2,4,5)]!=[1,1,0,0] or e[0]["button"]!=0 or e[5]["button"]!=0:return False
  for i,pt in ((0,q["start"]),(2,q["move1"]),(4,q["move2"]),(5,q["terminalPoint"])):
   r=e[i]["ray"];h=r["hit"]
   if e[i]["targetInstrument"] is not True or r["owned"] is not True or [e[i]["x"],e[i]["y"]]!=list(struct.unpack("<2f",struct.pack("<2f",*pt))) or h["sourceNode"]!="sealed_central_cover" or h["uuid"]!=q["projection"]["nodeUUID"]:return False
  return [e[2]["x"]-e[0]["x"],e[2]["y"]-e[0]["y"],e[4]["x"]-e[0]["x"],e[4]["y"]-e[0]["y"]]==[1,0,2,0] and l["frame"]["camera"]==m["frame"]["camera"] and all(l["evidence"][k]==m["evidence"][k] for k in ("raw","reads","writes","attempts","draws")) and l["frame"]["sequence"]==m["frame"]["sequence"]
 except (KeyError,TypeError,IndexError,ValueError,AssertionError):return False
def native_wheel_key_guard(p):
 pose(p,"front");fix=pointer_canvas(p);rows=[];cdp=p.context.new_cdp_session(p)
 try:
  actual_pointer_setup(p);point=projected_target(p,"sealed_central_cover",[0,0,0])["point"];p.mouse.move(*point)
  p.evaluate("""()=>{window.qaWheelKeys=[];window.qaWheelResets=[];const q=e=>({kind:e.type,trusted:e.isTrusted,nativeTime:e.timeStamp,observedTime:performance.now(),target:e.target.id||e.target.nodeName,targetNode:e.target.nodeName,targetInstrument:e.target===document.querySelector('#instrument'),targetDocument:e.target===document,current:e.currentTarget===document?'document':'other',key:e.key??null,ctrl:e.ctrlKey,deltaX:e.deltaX??null,deltaY:e.deltaY??null,deltaMode:e.deltaMode??null,x:e.clientX??null,y:e.clientY??null,frame:qaNativeFrame(),raw:qaPeek('bts.instrument.11-10.current.v1'),reads:qaReads,writes:qaWrites,attempts:qaAttempts,authority:document.querySelector('#authority').textContent,pose:e.target.dataset?.pose??null});for(const k of ['wheel','keydown','keyup'])document.addEventListener(k,e=>qaWheelKeys.push(q(e)),true);document.addEventListener('click',e=>{if(e.target.matches?.('[data-pose]'))qaWheelResets.push(q(e))},true)}""")
  pending_reset=None
  def receipt():
   phase=native_phase(p,"qaWheelKeys");e=phase["evidence"];f=phase["frame"]
   return dict(phase=phase,camera=f["camera"],sequence=f["sequence"],raw=e["raw"],reads=e["reads"],writes=e["writes"],attempts=e["attempts"],authority=e["authority"],lease=e["nativeLease"]["held"],scene=e["scene"],events=phase["native"],document=phase["document"])
  def row(name,issue):
   nonlocal pending_reset
   a=receipt();prepared=time.monotonic_ns();issue();issued=time.monotonic_ns();settle(p);b=receipt();returned=time.monotonic_ns();e=b["events"][len(a["events"]):];q=dict(name=name,point=point,before=a,after=b,events=e,reset=pending_reset,issueMonotonicNs=prepared,driverReturnedMonotonicNs=issued,observedMonotonicNs=returned);pending_reset=None;rows.append(q);save("native-wheel-control.json",rows)
   assert a["raw"]==b["raw"]==fixtures["initial"]["raw"] and a["writes"]==b["writes"]==a["attempts"]==b["attempts"]==0 and a["lease"]==b["lease"] and len(a["lease"])==1 and a["lease"][0]["name"]==key and a["lease"][0]["mode"]=="exclusive" and a["lease"][0]["clientId"] and a["authority"]==b["authority"]=="Exclusive writer lease" and a["scene"]["sourceUUID"]==b["scene"]["sourceUUID"] and native_event_times(e)
   return q
  def wheel(mod):cdp.send("Input.dispatchMouseEvent",dict(type="mouseWheel",x=point[0],y=point[1],deltaX=0,deltaY=-100,modifiers=mod))
  def reset():
   # With fixed canvas covering page buttons, use actual focused keyboard press.
   nonlocal pending_reset
   a=native_phase(p,"qaWheelResets","qaWheelKeys");p.locator('[data-pose="front"]').focus();p.keyboard.press("Space");settle(p);b=native_phase(p,"qaWheelResets","qaWheelKeys");e=b["native"][len(a["native"]):];assert len(e)==1 and b["frame"]["camera"][2]==1;pending_reset=dict(before=a,after=b,event=e[0])
  q=row("synthetic-wheel",lambda:p.evaluate("([x,y])=>document.querySelector('#instrument').dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:-100,deltaMode:0,clientX:x,clientY:y}))",point));assert len(q["events"])==1 and q["events"][0]["kind"]=="wheel" and q["events"][0]["trusted"] is False and all(q["before"][k]==q["after"][k] for k in ("camera","sequence","reads"))
  q=row("ordinary-wheel",lambda:wheel(0));assert len(q["events"])==1 and q["events"][0]["kind"]=="wheel" and q["events"][0]["trusted"] is True and q["events"][0]["ctrl"] is False and q["events"][0]["deltaY"]==-100 and q["after"]["camera"][2]>1 and q["after"]["sequence"]>q["before"]["sequence"];ordinary=q["after"]["camera"][2]
  reset();q=row("native-pinch",lambda:wheel(2));assert len(q["events"])==1 and q["events"][0]["trusted"] is True and q["events"][0]["ctrl"] is True and q["after"]["camera"][2]>ordinary;pinch=q["after"]["camera"][2]
  reset();q=row("synthetic-control-down-then-native-pinch",lambda:(p.evaluate("()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'Control',bubbles:true,ctrlKey:true}))"),wheel(2)));assert [(v["kind"],v["trusted"]) for v in q["events"]]==[("keydown",False),("wheel",True)] and q["events"][0]["key"]=="Control" and q["events"][1]["ctrl"] is True and q["after"]["camera"][2]==pinch
  reset();q=row("genuine-control-down",lambda:p.keyboard.down("Control"));assert [(v["kind"],v["trusted"],v["key"]) for v in q["events"]]==[("keydown",True,"Control")] and all(q["before"][k]==q["after"][k] for k in ("camera","sequence","reads"))
  q=row("synthetic-control-up-then-native-wheel",lambda:(p.evaluate("()=>document.dispatchEvent(new KeyboardEvent('keyup',{key:'Control',bubbles:true}))"),wheel(2)));assert [(v["kind"],v["trusted"]) for v in q["events"]]==[("keyup",False),("wheel",True)] and q["events"][0]["key"]=="Control" and q["events"][1]["ctrl"] is True and q["after"]["camera"][2]==ordinary
  q=row("genuine-control-up",lambda:p.keyboard.up("Control"));assert [(v["kind"],v["trusted"],v["key"]) for v in q["events"]]==[("keyup",True,"Control")] and all(q["before"][k]==q["after"][k] for k in ("camera","sequence","reads"))
  reset();q=row("native-pinch-after-control-up",lambda:wheel(2));assert len(q["events"])==1 and q["events"][0]["trusted"] is True and q["events"][0]["ctrl"] is True and q["after"]["camera"][2]==pinch
  assert exact_wheel_rows(rows)
 finally:cdp.detach();pointer_unfix(p,fix)
 for typ in ("mouse","pen"):native_unheld_move(p,typ)
def unheld_observation(p,stream,pid=None,deriveDown=False,deriveMove=False):
 # Capture current native evidence passively before any wait/assert; even
 # partial failures retain all independently readable observations.
 r=dict(observationErrors=[])
 def take(name,fn):
  try:r[name]=fn()
  except BaseException as e:r["observationErrors"].append(dict(field=name,error=repr(e)))
 take("evidence",lambda:early_state(p));take("frame",lambda:p.evaluate("qaNativeFrame()"));take("document",lambda:binding(p))
 take("local",lambda:p.evaluate("e=>({native:window[e],observedTime:performance.now()})",stream))
 if "local" in r:
  local=r.pop("local")
  if type(local) is dict and type(local.get("native")) is list and "observedTime" in local:r["native"]=local["native"];r["localObservedTime"]=local["observedTime"]
  else:r["observationErrors"].append(dict(field="local",error="Native prefix or local clock unavailable",observed=local))
 if deriveDown or deriveMove:
  kind="pointerdown" if deriveDown else "pointermove";down=[v for v in r.get("native",[]) if isinstance(v,dict) and v.get("kind")==kind and v.get("trusted") is True]
  pid=down[0]["pointerId"] if len(down)==1 and type(down[0].get("pointerId")) is int else None
 r["pointerIdObserved"]=pid
 if pid is None:r["captured"]=None
 else:take("captured",lambda:p.locator("#instrument").evaluate("(c,id)=>c.hasPointerCapture(id)",pid))
 r["observedMonotonicNs"]=time.monotonic_ns();return r
def native_unheld_move(p,typ):
 pose(p,"front");fix=pointer_canvas(p);cdp=p.context.new_cdp_session(p);proof=dict(pointerType=typ,phases=[],driverReceipts=[],complete=False,transportSource=UNHELD_TRANSPORT_SOURCE)
 pid=None;stream="qaPointer";stage="setup"
 def saveproof():save("native-unheld-"+typ+".json",proof)
 def perform(spec):
  method=spec["method"]
  if method=="playwright.mouse.move":p.mouse.move(*spec["point"])
  elif method=="playwright.mouse.down":p.mouse.down(button=spec["button"])
  elif method=="playwright.mouse.up":p.mouse.up(button=spec["button"])
  elif method=="Input.dispatchMouseEvent":cdp.send(method,spec["packet"])
  elif method=="native.releasePointerCapture":p.locator("#instrument").evaluate("(c,id)=>c.releasePointerCapture(id)",spec["pointerId"])
  else:raise AssertionError("Unexpected authored test transport")
 def drive(name,index,prior,deriveDown=False):
  nonlocal pid,stage
  stage=name;spec=unheld_driver_specs(proof)[index];row=dict(name=name,spec=spec,before=prior,stream=stream,preparedMonotonicNs=time.monotonic_ns(),issueMonotonicNs=None,driverReturnedMonotonicNs=None,driverFailure=None);proof["driverReceipts"].append(row);saveproof()
  try:
   row["issueMonotonicNs"]=time.monotonic_ns();perform(spec);row["driverReturnedMonotonicNs"]=time.monotonic_ns()
  except BaseException as e:
   row["driverFailure"]=repr(e);row["after"]=unheld_observation(p,stream,pid,deriveDown,deriveMove=index==0);saveproof();raise
  after=unheld_observation(p,stream,pid,deriveDown,deriveMove=index==0);row["after"]=after
  if deriveDown:pid=after["pointerIdObserved"];proof["pointerId"]=pid
  saveproof();assert not after["observationErrors"],after["observationErrors"]
  return after
 def settle_phase(name):
  # Native capture callbacks legitimately settle after the immediate
  # observation; preserve both snapshots and their exact native prefixes.
  o=unheld_observation(p,stream,pid);proof["phases"].append(dict(name=name,**o));saveproof();assert not o["observationErrors"],o["observationErrors"];return proof["phases"][-1]
 try:
  actual_pointer_setup(p);pr=projected_target(p,"sealed_central_cover",[0,0,0]);start=pr["point"];one=[start[0]+1,start[1]];two=[start[0]+2,start[1]]
  # Mouse up uses the actual Playwright tracked +1 position and releases
  # internal held state. Raw deliberate zero move at +2 never updates that
  # Playwright tracker. Pen stays within one exact typed raw CDP transport.
  proof.update(projection=pr,sourceRoster=source_scene_roster(p),start=start,move1=one,move2=two,terminalPoint=one if typ=="mouse" else two,documentBefore=binding(p),issueMonotonicNs=time.monotonic_ns())
  prep=unheld_observation(p,stream);proof["preparationBefore"]=prep;saveproof();assert not prep["observationErrors"]
  drive("prepare",0,prep)
  p.evaluate("()=>{qaPointer=[];qaCaptureEvents=[];qaCaptureArmed=true}");stream="qaCaptureEvents";initial=unheld_observation(p,stream);proof["initialPhase"]=initial;saveproof();assert not initial["observationErrors"];proof["before"]=initial["evidence"];saveproof()
  down=drive("down",1,initial,True);proof["phases"].append(dict(name="down",**down));saveproof();assert type(pid) is int and down["captured"] is True
  drive("held-move",2,proof["phases"][-1]);stage="wait-got"
  p.wait_for_function("id=>qaCaptureEvents.some(e=>e.kind==='gotpointercapture'&&e.pointerId===id&&e.trusted&&e.primary&&e.targetInstrument)",arg=pid);settle(p);g=settle_phase("got");assert g["captured"] is True
  r=drive("release",3,g);release=dict(name="release",**r);proof["phases"].append(release);saveproof();assert r["captured"] is False
  drive("unheld-move",4,release);stage="wait-lost-and-zero-move"
  p.wait_for_function("id=>qaCaptureEvents.some(e=>e.kind==='lostpointercapture'&&e.pointerId===id&&e.trusted)&&qaCaptureEvents.some(e=>e.kind==='pointermove'&&e.pointerId===id&&e.trusted&&e.buttons===0)",arg=pid);settle(p);m=settle_phase("unheld")
  assert exact_writer_bracket(release["evidence"],m["evidence"]) and release["frame"]["camera"]==m["frame"]["camera"] and all(release["evidence"][k]==m["evidence"][k] for k in ("raw","reads","writes","attempts","draws"))
  drive("terminal",5,m);stage="settle-terminal";settle(p);z=settle_phase("terminal");proof["documentAfter"]=binding(p);proof["observedMonotonicNs"]=time.monotonic_ns();proof["complete"]=True;saveproof();assert exact_unheld_receipt(proof),proof
 except BaseException as e:
  proof["complete"]=False;proof["failure"]=repr(e);proof["failedStage"]=stage;proof["failureObservation"]=unheld_observation(p,stream,pid);proof["observedMonotonicNs"]=time.monotonic_ns();saveproof();raise
 finally:cdp.detach();pointer_unfix(p,fix)
def native_touch_motion_valid(q):
 try:
  phases=q["phases"];a,b,c,d=phases;native=q["events"];main=[v for v in native if v["kind"] in ("pointerdown","pointermove","pointerup")]
  if [v["name"] for v in phases]!=["before","down","move","terminal"] or not all(native_phase_valid(u,v) for u,v in zip(phases,phases[1:])) or a["native"]!=[] or d["native"]!=native or any(v["native"]!=native[:len(v["native"])] for v in phases) or not native_event_times(native) or [v["kind"] for v in main]!=["pointerdown","pointermove","pointerup"]:return False
  if any(v["kind"] not in ("pointerdown","pointermove","pointerup","gotpointercapture","lostpointercapture") for v in native) or [v["kind"] for v in b["native"] if v["kind"]!="gotpointercapture"]!=["pointerdown"] or [v["kind"] for v in c["native"] if v["kind"] not in ("gotpointercapture","lostpointercapture")]!=["pointerdown","pointermove"]:return False
  pid=main[0]["pointerId"];roster=q["sourceRoster"]
  if not pointer_phase_prefix(phases,roster) or not pointer_phase_host(q,phases) or not all(v["pointerId"]==pid and v["pointerType"]=="touch" and v["primary"] is True for v in native):return False
  if main[0]["button"]!=0 or main[0]["buttons"]!=1 or main[1]["button"]!=-1 or main[1]["buttons"] not in (0,1) or main[2]["button"]!=0 or main[2]["buttons"]!=0 or math.dist([main[0]["x"],main[0]["y"]],[main[1]["x"],main[1]["y"]])<=5:return False
  hit=main[0]["ray"]["hit"]
  return hit["sourceNode"]=="sealed_central_cover" and hit["uuid"]==q["projection"]["nodeUUID"] and hit["action"] is None and a["frame"]["camera"]==q["cameraBefore"] and c["frame"]["camera"]==q["cameraMoved"] and q["cameraBefore"]!=q["cameraMoved"] and c["frame"]["sequence"]>a["frame"]["sequence"] and a["document"]==q["documentBefore"] and d["document"]==q["documentAfter"] and [a["evidence"],c["evidence"],d["evidence"]]==[q["before"],q["moved"],q["after"]]
 except (KeyError,TypeError,IndexError,ValueError,AssertionError):return False
def native_touch_motion(p):
 pose(p,"front");fix=pointer_canvas(p);cdp=p.context.new_cdp_session(p)
 try:
  actual_pointer_setup(p);pr=projected_target(p,"sealed_central_cover",[0,0,0]);start=pr["point"];p.evaluate("qaPointer=[]");a=dict(name="before",**native_phase(p,"qaPointer"));before=a["evidence"];doc=a["document"];camera=a["frame"]["camera"];roster=source_scene_roster(p);issue=time.monotonic_ns();phases=[a];proof=dict(phases=phases,sourceRoster=roster,projection=pr,issueMonotonicNs=issue);save("native-touch-motion.json",proof)
  cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[dict(x=start[0],y=start[1],id=31)]});phases.append(dict(name="down",**native_phase(p,"qaPointer")));save("native-touch-motion.json",proof)
  cdp.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[dict(x=start[0]+14,y=start[1]+9,id=31)]});settle(p)
  c=dict(name="move",**native_phase(p,"qaPointer"));phases.append(c);save("native-touch-motion.json",proof);moved=c["evidence"];cam=c["frame"]["camera"]
  cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]});settle(p);d=dict(name="terminal",**native_phase(p,"qaPointer"));phases.append(d);after=d["evidence"];docAfter=d["document"];obs=time.monotonic_ns();events=d["native"]
  q=dict(proof,before=before,moved=moved,after=after,cameraBefore=camera,cameraMoved=cam,events=events,documentBefore=doc,documentAfter=docAfter,observedMonotonicNs=obs);save("native-touch-motion.json",q)
  assert native_touch_motion_valid(q),q
 finally:cdp.detach();pointer_unfix(p,fix)

# One passive observation of the actual admitted scene; source geometry read only,
# no app getter, camera update, generated transform, or extra render.
def original_geometry(p,n):
 q=p.evaluate("""()=>{const f=qaFrame,s=f.scene,c=f.camera,cn=document.querySelector('#instrument'),r=cn.getBoundingClientRect(),roots=[s.getObjectByName('Original_MICROLED_CONCEPT_metric_source'),s.getObjectByName('Original_MICROLED_CONCEPT_Palace_dormant_comparator')],visible=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};return {sequence:f.sequence,sourceUUID:roots[0].uuid,historyUUID:roots[1].uuid,sceneUUID:s.uuid,cameraUUID:c.uuid,cameraWorld:c.matrixWorld.elements.slice(),view:c.matrixWorldInverse.elements.slice(),projection:c.projectionMatrix.elements.slice(),rect:[r.x,r.y,r.width,r.height],backing:[cn.width,cn.height],roots:roots.map(root=>{const nodes=[];root.traverse(o=>{if(!Number.isInteger(o.userData.sourceNodeIndex))return;nodes.push({index:o.userData.sourceNodeIndex,uuid:o.uuid,name:o.name,originalName:o.userData.originalNodeName,parent:o.parent.name,parentUUID:o.parent.uuid,visible:visible(o),world:o.matrixWorld.elements.slice(),local:o.matrix.elements.slice(),matrixAutoUpdate:o.matrixAutoUpdate,positions:o.isMesh?Array.from(o.geometry.attributes.position.array):null,indices:o.isMesh&&o.geometry.index?Array.from(o.geometry.index.array):null})});return {uuid:root.uuid,name:root.name,world:root.matrixWorld.elements.slice(),local:root.matrix.elements.slice(),visible:visible(root),nodes:nodes.sort((a,b)=>a.index-b.index)}})}}""")
 save(n+"-original-geometry.json",q)
 assert len(q["roots"][0]["nodes"])==34 and len(q["roots"][1]["nodes"])==10
 return q
def texture_frame(p,n):
 q=p.evaluate("""()=>{const f=qaFrame,s=f.scene,c=f.camera,cn=document.querySelector('#instrument'),r=cn.getBoundingClientRect(),o=s.getObjectByName('Authored_detached_paper_texture'),g=s.getObjectByName('Original_MICROLED_CONCEPT_metric_source'),m=o.material.map.image;const project=(x,y)=>{const v=o.position.clone().set(x,y,0).applyMatrix4(o.matrixWorld).project(c);return[r.x+(v.x+1)*r.width/2,r.y+(1-v.y)*r.height/2,v.z]};return{sequence:f.sequence,sceneUUID:s.uuid,cameraUUID:c.uuid,sourceUUID:g.uuid,paperUUID:o.uuid,parent:o.parent.name,parentUUID:o.parent.uuid,visible:o.visible,width:o.geometry.parameters.width,height:o.geometry.parameters.height,world:o.matrixWorld.elements.slice(),texture:[m.width,m.height],mapColorSpace:o.material.map.colorSpace,toneMapped:o.material.toneMapped,url:location.href,timeOrigin:performance.timeOrigin,rect:[r.x,r.y,r.width,r.height],backing:[cn.width,cn.height],cameraWorld:c.matrixWorld.elements.slice(),view:c.matrixWorldInverse.elements.slice(),projection:c.projectionMatrix.elements.slice(),corners:[project(-.084,-.0555),project(.084,-.0555),project(.084,.0555),project(-.084,.0555)],texturePNG:m.toDataURL('image/png')}}""")
 b=base64.b64decode(q.pop("texturePNG").split(",",1)[1],validate=True);f=out/(n+"-paper-texture.png");f.write_bytes(b)
 q.update(textureFile=f.name,textureSHA=sha(b));assert Image.open(f).format=="PNG" and Image.open(f).size==(1320,872)
 return q
def metric(p,n,t):
 pose(p,n);p.set_viewport_size({"width":1840,"height":1360})
 old=p.locator("#instrument").get_attribute("style");p.evaluate("window.scrollTo(0,0)")
 p.locator("#instrument").evaluate("c=>c.style.cssText='position:fixed;left:120px;top:80px;width:1600px;height:1200px;aspect-ratio:auto;max-width:none;max-height:none;margin:0;padding:0;border:0;z-index:2147483000;box-sizing:content-box'")
 try:
  p.wait_for_function("(()=>{const c=document.querySelector('#instrument'),r=c.getBoundingClientRect();return r.x===120&&r.y===80&&r.width===1600&&r.height===1200&&c.width===1600&&c.height===1200})()");settle(p)
  name=t+"-metric-"+n;g=metric_data(p);a=plaque_frame_receipt(p);geo=original_geometry(p,name)
  tex=texture_frame(p,name) if n=="display" else None
  png=shot(p,name,"#instrument")
  b=plaque_frame_receipt(p)
  row=dict(name=n,theme=t,metric=g,card="nominal",png=png,rect=dict(zip(("x","y","width","height"),a["admitted"]["rect"])),sourceProjection=dict(view=geo["view"],projection=geo["projection"]),plaqueFrame=dict(before=a,after=b),geometryFile=name+"-original-geometry.json",geometry=geo,texture=tex)
  assert g["sourceTriangles"]==1008 and g["historicalTriangles"]==4933 and g["historical"]["translation"]==[.126,-.928,.705] and g["source"]["paper"]["parent"]=="circuit_card_display_anchor" and g["source"]["paper"]["visible"] is (n in REVIEW)
  assert exact_native_matte(a,b,t)
  assert plaque_frame_bound(row["plaqueFrame"],row,False) and geo["sequence"]==a["sequence"] and geo["sourceUUID"]==g["sourceRoot"]["uuid"]
  im=Image.open(out/(name+".png")).convert("RGB");assert im.size==(1600,1200)
  row["plaques"]=[native_plaque(p,"Authored_scale_"+n+"_label",im,name,14,row),native_plaque(p,"Authored_title_"+n,im,name,14,row)]
  # Fixed camera ruler endpoints and living source identity, distinct direct/historical
  # geometry, and native actual composed source region (not a full scene fit).
  q=p.evaluate("""async n=>{const {T}=await import('/equipment-prototypes/11-10/current/rig.mjs'),f=qaFrame,s=f.scene,c=f.camera,r=document.querySelector('#instrument').getBoundingClientRect(),o=s.getObjectByName('Authored_scale_'+n+'_bar'),w=o.geometry.parameters.width,project=x=>{const v=new T.Vector3(x,0,0).applyMatrix4(o.matrixWorld).project(c);return[r.x+(v.x+1)*r.width/2,r.y+(1-v.y)*r.height/2,v.z]};return {uuid:o.uuid,width:w,world:o.matrixWorld.elements.slice(),points:[project(-w/2),project(w/2)],sequence:f.sequence}}""",n)
  assert q["sequence"]==a["sequence"] and q["width"]==POSES[n][3]/1000 and math.isclose(math.dist(q["points"][0][:2],q["points"][1][:2]),1600*q["width"]/POSES[n][2],rel_tol=0,abs_tol=1e-6)
  row["ruler"]=q
  if tex:
   follow=texture_frame(p,name+"-after");assert tex=={**follow,"textureFile":tex["textureFile"]} and follow["textureSHA"]==tex["textureSHA"] and tex["sequence"]==a["sequence"] and tex["paperUUID"]==g["source"]["paper"]["uuid"] and tex["parent"]=="circuit_card_display_anchor" and tex["width"]==.168 and tex["height"]==.111 and tex["visible"] is True and tex["toneMapped"] is False and tex["texture"]==[1320,872]
   # Predeclared source graphic points, color checked only after actual projection and nearest original authored graphic.
   uv=[(.045,.96),(.95,.96),(.045,.04),(.95,.04),(.5,.67)]
   r=p.evaluate("""async uv=>{const {T,firstHit}=await import('/equipment-prototypes/11-10/current/rig.mjs'),f=qaFrame,s=f.scene,c=f.camera,r=document.querySelector('#instrument').getBoundingClientRect(),g=s.getObjectByName('Original_MICROLED_CONCEPT_metric_source'),o=s.getObjectByName('Authored_detached_paper_texture');return uv.map(([u,v])=>{const q=new T.Vector3((u-.5)*.168,(v-.5)*.111,0).applyMatrix4(o.matrixWorld).project(c),xy=[r.x+(q.x+1)*r.width/2,r.y+(1-q.y)*r.height/2],ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(xy[0]-r.x)/r.width-1,1-2*(xy[1]-r.y)/r.height),c);return {uv:[u,v],xy,hit:firstHit(ray,{root:g},s.children.filter(o=>o.name.startsWith('Authored_')),true),sequence:f.sequence}})}""",uv)
   texture=Image.open(out/tex["textureFile"]).convert("RGB")
   for v in r:
    u,z=v["uv"];x,y=v["xy"];v["nativePixel"]=[math.floor(x-120),math.floor(y-80)];v["texturePixel"]=[math.floor(u*1320),math.floor((1-z)*872)]
    assert v["sequence"]==a["sequence"] and v["hit"]["uuid"]==tex["paperUUID"] and v["hit"]["node"]=="Authored_detached_paper_texture" and v["hit"]["action"] is None
    v["nativeRGB"]=im.getpixel(tuple(v["nativePixel"]));v["textureRGB"]=texture.getpixel(tuple(v["texturePixel"]))
   row["textureProof"]=r;row["textureAfter"]=follow
   if any(math.dist(x["nativeRGB"],x["textureRGB"])>=45 for x in r):visual_failures.append(dict(metric=name,node="native paper graphic predeclared texture samples",failed=["native composed paper palette"],fullPNG=name+".png",fullSHA=png["sha256"]))
  metrics_rows.append(row);save("metrics.json",metrics_rows)
  step("actual fixed source geometry and native metric "+name)
 finally:
  p.locator("#instrument").evaluate("(c,s)=>s===null?c.removeAttribute('style'):c.setAttribute('style',s)",old);p.set_viewport_size({"width":1600,"height":1000});settle(p)
def exact_visibility_plan(q):
 try:
  v=q["measuredVisibility"];b=v["bbox"];vp=v["viewport"];c=q["captureBefore"]
  if type(v["dy"]) is not int or not all(type(vp[k]) is int and vp[k]>0 for k in ("w","h")) or type(b) is not dict or set(b)!={"x","y","width","height"} or not all(type(x) in (float,int) and math.isfinite(x) for x in b.values()):return False
  if not (0<=b["x"]<b["x"]+b["width"]<=vp["w"] and 0<b["height"]<=vp["h"] and vp["scroll"][0]==0 and c["viewport"]==[vp["w"],vp["h"]]):return False
  bottom=b["y"]+b["height"];want=math.ceil(bottom-vp["h"]) if bottom>vp["h"] else math.floor(b["y"]) if b["y"]<0 else 0
  if want!=v["dy"] or abs(want)>1 or q["measuredScroll"]!=v["file"]:return False
  if want==0:return v["file"] is None and c["locator"]==b and c["scroll"]==vp["scroll"]
  return v["file"]==q["name"]+"-measured-scroll.json"
 except (KeyError,TypeError,ValueError):return False
def chart_current_frames(q):
 try:
  a,z=q["nativeFrameBefore"],q["nativeFrameAfter"];x,y=q["before"],q["after"];doc=q["documentBefore"]
  if not typed_current_frame(a) or not typed_current_frame(z) or q["documentAfter"]!=doc or a["documentURL"]!=doc["documentKey"][3] or a["viewport"]!=q["captureBefore"]["viewport"] or z["viewport"]!=q["captureAfter"]["viewport"]:return False
  if not all(a[k]==z[k] for k in ("documentURL","timeOrigin","sourceUUID","sceneUUID","cameraUUID","camera","rect","backing","viewport")) or not a["observedTime"]<=z["observedTime"] or not a["sequence"]<=z["sequence"]:return False
  if not all(a[k]==x["scene"][k] and z[k]==y["scene"][k] for k in ("sourceUUID","sceneUUID","cameraUUID")) or type(x["draws"]) is not int or type(y["draws"]) is not int or not x["draws"]<=a["sequence"]<=z["sequence"]<=y["draws"]:return False
  return True
 except (KeyError,TypeError,ValueError,IndexError):return False
def scroll_native_frames(q,chart):
 try:
  a,z=q["actual"]["before"],q["actual"]["after"];f,g=a["nativeFrame"],z["nativeFrame"];x,y=chart["nativeFrameBefore"],chart["nativeFrameAfter"];dy=q["dy"]
  if not chart_current_frames(chart) or not typed_current_frame(f) or not typed_current_frame(g):return False
  # All passive frames same document/renderer/camera; document scroll only
  # translates actual DOM canvas rectangle, with real measured 1 CSSpx.
  fixed=("documentURL","timeOrigin","sourceUUID","sceneUUID","cameraUUID","camera","backing","viewport")
  if not all(f[k]==g[k]==x[k]==y[k] for k in fixed) or f["viewport"]!=[q["viewport"]["w"],q["viewport"]["h"]] or g["rect"]!=x["rect"] or g["rect"]!=[f["rect"][0],f["rect"][1]-dy,*f["rect"][2:]]:return False
  if not a["time"]<=f["observedTime"]<=q["actual"]["issue"] or not z["time"]<=g["observedTime"]<=x["observedTime"]<=y["observedTime"] or not f["sequence"]<=g["sequence"]<=x["sequence"]<=y["sequence"]:return False
  for h,w in ((a["frame"],f),(z["frame"],g)):
   if h["url"]!=w["documentURL"] or h["seq"]!=w["sequence"] or h["owner"] is not True or not all(h[k]==w[k] for k in ("timeOrigin","sourceUUID","sceneUUID","cameraUUID","camera","backing")) or type(h["seq"]) is not int or type(h["backing"]) is not list or any(type(v) is not int or v<=0 for v in h["backing"]):return False
  return True
 except (KeyError,TypeError,ValueError,IndexError):return False
def measured_scroll_bound(q,chart):
 try:
  def num(x):return type(x) in (int,float) and math.isfinite(x)
  def box(x):return set(x)=={"x","y","width","height"} and all(num(v) for v in x.values()) and x["width"]>0 and x["height"]>0
  assert scroll_native_frames(q,chart) and all(q[k]==chart["measuredVisibility"][k] for k in ("bbox","viewport","dy"))
  pre=q["bbox"];aft=q["after"];v=q["viewport"];dy=q["dy"];actual=q["actual"];a,c=actual["before"],actual["after"];r=actual["receipt"];rows=actual["events"]
  if not box(pre) or not box(aft) or type(dy) is not int or abs(dy)!=1 or not all(type(v[k]) is int and v[k]>0 for k in ("w","h")):return False
  bottom=pre["y"]+pre["height"];want=math.ceil(bottom-v["h"]) if bottom>v["h"] else math.floor(pre["y"]) if pre["y"]<0 else 0
  if dy!=want or not (0<=pre["x"]<pre["x"]+pre["width"]<=v["w"] and pre["height"]<=v["h"] and 0<=aft["x"]<aft["x"]+aft["width"]<=v["w"] and 0<=aft["y"]<aft["y"]+aft["height"]<=v["h"]):return False
  if [pre["x"],pre["y"]-dy,pre["width"],pre["height"]]!=[aft[k] for k in ("x","y","width","height")]:return False
  if not (a["scroll"]==v["scroll"] and c["scroll"]==[a["scroll"][0],a["scroll"][1]+dy] and a["scroll"][0]==0 and all(num(x) for x in a["scroll"]+c["scroll"])):return False
  if r!={"kind":"object","brand":"[object Promise]","sameRealm":True,"nativeMethod":"function scrollBy() { [native code] }","nativeThen":"function then() { [native code] }","sameIntrinsicThen":True,"receiver":True,"plainResult":True,"keys":["interrupted"],"ownData":True,"interrupted":False,"options":{"top":dy,"left":0,"behavior":"instant"}}:return False
  # Exact literal Booleans, not numeric equality in Python.
  if any(r[k] is not True for k in ("sameRealm","sameIntrinsicThen","receiver","plainResult","ownData")) or r["interrupted"] is not False:return False
  if len(rows)!=1:return False
  t=rows[0];f=a["frame"];g=c["frame"];doc=q["documentBefore"]
  if not (t["trusted"] is t["targetDocument"] is t["currentDocument"] is True and doc==q["documentAfter"]==chart["documentBefore"]==chart["documentAfter"] and doc["documentKey"][3]==f["url"]==g["url"]==t["url"] and f["timeOrigin"]==g["timeOrigin"]==t["timeOrigin"] and f["theme"]==g["theme"]==chart["captureBefore"]["theme"]):return False
  if not all(num(x) and x>=0 for x in (f["timeOrigin"],a["time"],actual["issue"],actual["returned"],t["time"],t["observed"],c["time"])) or not a["time"]<=actual["issue"]<=actual["returned"]<=c["time"] or not actual["issue"]<=t["time"]<=t["observed"]<=c["time"]:return False
  # Existing native frame may advance on ordinary RAF, but no app read/write,
  # geometry/authority or source change from our one measured scroll.
  if not all(f[k]==g[k] for k in ("sourceUUID","sceneUUID","cameraUUID","camera","backing","owner","url","timeOrigin","theme")) or f["owner"] is not True or not type(f["seq"]) is type(g["seq"]) is int or not 0<f["seq"]<=g["seq"]:return False
  if not all(type(a[k]) is type(c[k]) is int and a[k]==c[k]>=0 for k in ("reads","writes","attempts")) or not all(a[k]==c[k]==chart["before"][k] for k in ("raw","authority","reads","writes","attempts")) or a["raw"]!=chart["rawBefore"] or a["authority"]!="Exclusive writer lease":return False
  h=a["lease"];assert h==c["lease"]==chart["before"]["nativeLease"] and len(h["held"])==1 and h["pending"]==[] and h["held"][0]["name"]=="bts.instrument.11-10.current.v1" and h["held"][0]["mode"]=="exclusive" and type(h["held"][0]["clientId"]) is str and h["held"][0]["clientId"]
  if not all(f[k]==chart["before"]["scene"][k] for k in ("sourceUUID","sceneUUID","cameraUUID")) or chart["before"]["draws"]<g["seq"] or chart["captureBefore"]["locator"]!=aft or chart["captureBefore"]["scroll"]!=c["scroll"]:return False
  if not (type(q["issueHost"]) is type(q["returnHost"]) is type(chart["beforeHostMonotonicNs"]) is int and doc["receiptCompletedMonotonicNs"]<=q["issueHost"]<=q["returnHost"]<=chart["beforeHostMonotonicNs"]):return False
  return q["after"]==chart["captureBefore"]["locator"]
 except (KeyError,TypeError,ValueError,AssertionError,IndexError):return False
def ensure_chart_visible(p,loc,n):
 loc.scroll_into_view_if_needed();settle(p)
 bbox=loc.bounding_box();v=p.evaluate("()=>({w:innerWidth,h:innerHeight,scroll:[scrollX,scrollY]})")
 assert bbox is not None and bbox["width"]>0 and bbox["height"]>0 and bbox["x"]>=0 and bbox["x"]+bbox["width"]<=v["w"] and bbox["height"]<=v["h"] and v["scroll"][0]==0
 bottom=bbox["y"]+bbox["height"];dy=math.ceil(bottom-v["h"]) if bottom>v["h"] else math.floor(bbox["y"]) if bbox["y"]<0 else 0
 if not dy:return dict(file=None,bbox=bbox,viewport=v,dy=dy)
 # Only the actual measured smallest integral vertical adjustment; no
 # altered test viewport, crop tolerance, extra native source getter, or second scroll.
 assert abs(dy)<=1
 doc=binding(p);host=time.monotonic_ns()
 q=p.evaluate("""async ([dy,k])=>{const snap=async()=>{const n=await navigator.locks.query(),f=qaFrame,c=f.camera,cn=document.querySelector('#instrument'),g=f.scene.getObjectByName('Original_MICROLED_CONCEPT_metric_source');return{time:performance.now(),nativeFrame:qaCurrentNativeFrame(),scroll:[scrollX,scrollY],frame:{url:location.href,timeOrigin:performance.timeOrigin,theme:document.documentElement.dataset.theme,sourceUUID:g.uuid,sceneUUID:f.scene.uuid,cameraUUID:c.uuid,camera:[c.position.toArray(),c.quaternion.toArray(),c.zoom,c.projectionMatrix.elements.slice()],backing:[cn.width,cn.height],owner:qaRenderer.domElement===cn,seq:f.sequence},raw:qaPeek(k),reads:qaReads,writes:qaWrites,attempts:qaAttempts,authority:document.querySelector('#authority').textContent,lease:{held:n.held.filter(x=>x.name===k),pending:n.pending.filter(x=>x.name===k)}}};const before=await snap(),events=[],f=e=>events.push({trusted:e.isTrusted,targetDocument:e.target===document,currentDocument:e.currentTarget===document,time:e.timeStamp,observed:performance.now(),url:location.href,timeOrigin:performance.timeOrigin});document.addEventListener('scroll',f,true);const intrinsic=qaScrollIntrinsics,fn=intrinsic.method,then=intrinsic.then,options={top:dy,left:0,behavior:'instant'},issue=performance.now(),r=Reflect.apply(fn,window,[options]),returned=performance.now(),receipt={kind:typeof r,brand:Object.prototype.toString.call(r),sameRealm:!!r&&Object.getPrototypeOf(r)===intrinsic.promisePrototype,sameIntrinsicThen:!!r&&r.then===then&&then===Promise.prototype.then,nativeMethod:Function.prototype.toString.call(fn),nativeThen:Function.prototype.toString.call(then),receiver:intrinsic.receiver===window&&fn===window.scrollBy,options};try{if(receipt.sameRealm&&receipt.sameIntrinsicThen){const value=await new Promise((resolve,reject)=>Reflect.apply(then,r,[resolve,reject]));const d=value&&Object.getOwnPropertyDescriptor(value,'interrupted');Object.assign(receipt,{plainResult:!!value&&Object.getPrototypeOf(value)===intrinsic.objectPrototype,keys:value?Reflect.ownKeys(value):[],ownData:!!d&&Object.hasOwn(d,'value'),interrupted:d?.value??null})}await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));return{before,after:await snap(),events,receipt,issue,returned}}finally{document.removeEventListener('scroll',f,true)}}""",[dy,key])
 aft=loc.bounding_box();end=binding(p);result=dict(bbox=bbox,viewport=v,dy=dy,actual=q,after=aft,documentBefore=doc,documentAfter=end,issueHost=host,returnHost=time.monotonic_ns());save(n+"-measured-scroll.json",result)
 return dict(file=n+"-measured-scroll.json",bbox=bbox,viewport=v,dy=dy)
def diagram_proof(p,n):
 loc=p.locator("#counter-diagram");visibility=ensure_chart_visible(p,loc,n);scroll_receipt=visibility["file"];settle(p)
 get="""()=>{const s=document.querySelector('#counter-diagram'),r=s.getBoundingClientRect(),v=s.viewBox.baseVal,m=s.getScreenCTM(),css=getComputedStyle(s),pa=s.preserveAspectRatio.baseVal,rect=x=>[x.x,x.y,x.width,x.height];return{rect:rect(r),view:[v.x,v.y,v.width,v.height],matrix:[m.a,m.b,m.c,m.d,m.e,m.f],svgLayout:{viewBoxAttr:s.getAttribute('viewBox'),preserveAttr:s.getAttribute('preserveAspectRatio'),align:pa.align,meet:pa.meetOrSlice,display:css.display,widthStyle:s.style.width,heightStyle:s.style.height,border:[css.borderTopWidth,css.borderRightWidth,css.borderBottomWidth,css.borderLeftWidth],padding:[css.paddingTop,css.paddingRight,css.paddingBottom,css.paddingLeft],computedWidth:css.width,computedHeight:css.height},viewport:[innerWidth,innerHeight],theme:document.documentElement.dataset.theme,scroll:[scrollX,scrollY],pageOffset:[visualViewport.pageLeft,visualViewport.pageTop],visualScale:visualViewport.scale,dpr:devicePixelRatio,aria:s.getAttribute('aria-label'),text:[...s.querySelectorAll('text')].map(o=>{const b=o.getBBox(),q=o.getBoundingClientRect(),c=getComputedStyle(o);return{text:o.textContent,local:rect(b),screen:rect(q),fontAttribute:o.getAttribute('font-size'),font:c.fontSize,weightAttribute:o.getAttribute('font-weight'),weight:c.fontWeight,family:c.fontFamily,fill:c.fill,x:Number(o.getAttribute('x')),y:Number(o.getAttribute('y')),anchorAttribute:o.getAttribute('text-anchor'),anchor:c.textAnchor}}),elements:[...s.children].map(o=>({tag:o.tagName,attributes:Object.fromEntries([...o.attributes].map(a=>[a.name,a.value])),text:o.textContent}))}}"""
 a=early_state(p);doc=binding(p);before=dict(p.evaluate(get),locator=loc.bounding_box());frame_before=p.evaluate("qaCurrentNativeFrame()");beforeHost=time.monotonic_ns();png=shot(p,n+"-diagram","#counter-diagram");after=dict(p.evaluate(get),locator=loc.bounding_box());frame_after=p.evaluate("qaCurrentNativeFrame()");b=early_state(p);end=binding(p);afterHost=time.monotonic_ns()
 edges=chart_clip(before,after);q=dict(name=n,measuredVisibility=visibility,measuredScroll=scroll_receipt,before=a,after=b,nativeFrameBefore=frame_before,nativeFrameAfter=frame_after,documentBefore=doc,documentAfter=end,captureBefore=before,captureAfter=after,absoluteClipEdges=edges,png=png,rawBefore=a["raw"],rawAfter=b["raw"],beforeHostMonotonicNs=beforeHost,afterHostMonotonicNs=afterHost)
 charts.append(q);save("charts.json",charts)
 assert exact_visibility_plan(q) and exact_svg_mapping(before) and exact_svg_mapping(after) and chart_current_frames(q)
 if scroll_receipt:assert measured_scroll_bound(json.loads((out/scroll_receipt).read_text()),q)
 assert exact_writer_bracket(a,b) and a==b and doc==end and edges and [edges[2]-edges[0],edges[3]-edges[1]]==[png["width"],png["height"]] and before["view"]==[0,0,660,436]
 mode=json.loads(a["raw"])["state"]["mode"];assert exact_svg_visibility(a["scene"],True) and a["scene"]["chartText"]==[x["text"] for x in before["text"]]
 assert exact_paper_elements(mode,before["theme"],before["elements"],before["text"])
 assert before["aria"]=="Detached ideal paper circuit, normalized reference only, "+("open series gap" if mode=="gap" else "continuous series")
 failures=[];im=Image.open(out/(png["name"]+".png")).convert("RGB");sx,sy=before["scroll"];text=json.loads(json.dumps(before["text"]))
 q["shapePixels"]=paper_shape_pixels(mode,before["theme"],before,im,edges);assert q["shapePixels"] is not None
 failures.extend([[z["name"],"native source shape ink"] for z in q["shapePixels"] if not z["passColor"]])
 for v in text:
  x,y,w,h=v["screen"];box=[math.floor(x+sx-edges[0]),math.floor(y+sy-edges[1]),math.ceil(x+w+sx-edges[0]),math.ceil(y+h+sy-edges[1])];v["inkBox"]=box
  if not (0<=box[0]<box[2]<=im.width and 0<=box[1]<box[3]<=im.height and v["font"]==v["fontAttribute"]+"px" and v["family"]=='"BTS Century", Georgia, serif'):failures.append([v["text"],"native clip or exact source font"]);continue
  rgb=[int(x) for x in re.findall(r"\d+",v["fill"])[:3]];assert len(rgb)==3
  crop=im.crop(box);hits=[(i,j) for j in range(crop.height) for i in range(crop.width) if max(abs(x-y) for x,y in zip(crop.getpixel((i,j)),rgb))<=30]
  v["inkCount"]=len(hits);v["inkHeight"]=max((j for i,j in hits),default=-1)-min((j for i,j in hits),default=0)+1
  if v["inkHeight"]<7:failures.append([v["text"],"native ink"])
 for i,u in enumerate(text):
  x,y,w,h=u["screen"]
  for v in text[i+1:]:
   xx,yy,ww,hh=v["screen"]
   if min(x+w,xx+ww)>max(x,xx) and min(y+h,yy+hh)>max(y,yy):failures.append([u["text"],v["text"],"native overlap"])
 q["inkText"]=text;q["visualFailures"]=failures;save("charts.json",charts);save(n+"-diagram.json",q)
 if failures:visual_failures.append(dict(metric=n,node="native abstract paper diagram",failed=failures,fullPNG=png["name"]+".png",fullSHA=png["sha256"]))
 step("actual abstract paper diagram "+n)


def chord_driver_host(q,phases):
 try:
  if [v["name"] for v in q["drivers"]]!=[v["name"] for v in phases[1:]]:return False
  return all(v["before"]==x["name"] and type(v["description"]) is str and bool(v["description"]) and all(type(v[k]) is int and v[k]>=0 for k in ("issueMonotonicNs","returnedMonotonicNs","observedMonotonicNs")) and type(x["observedMonotonicNs"]) is type(y["observedMonotonicNs"]) is int and 0<=x["observedMonotonicNs"]<=v["issueMonotonicNs"]<=v["returnedMonotonicNs"]<=v["observedMonotonicNs"]==y["observedMonotonicNs"] for v,x,y in zip(q["drivers"],phases,phases[1:]))
 except (KeyError,TypeError,IndexError):return False
COHERENT_PINCH_SNAPSHOT="""async ([k,e])=>{const nativeLease=await navigator.locks.query();const evidence={raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,reads:qaReads,draws:qaRenderSeq,controller:typeof seriesCardInspection,blobs:qaBlobs.length,sourceAttempts:qaSourceAttempts,sourceFetches:qaSourceFetches,body:qaSourceBody,events:qaStoreEvents,authority:document.querySelector('#authority').textContent,identity:document.querySelector('#fixture').textContent,canvas:document.querySelector('#instrument').dataset.unrecoveredGraphics,visible:getComputedStyle(document.querySelector('#instrument')).visibility==='visible',scene:qaPassive(),held:nativeLease.held.filter(l=>l.name===k).map(l=>({name:l.name,mode:l.mode})),nativeLease:{held:nativeLease.held.filter(l=>l.name===k),pending:nativeLease.pending.filter(l=>l.name===k)},lockEntered:qaLockEntered,lockPassed:qaLockPassed,fontWait:qaFontWait,fontReleased:qaFontReleased,fileWaiting:qaFileWaiting,sourceWait:qaSourceWait};const frame=qaNativeFrame(),native=window[e],nativeDocument={documentURL:location.href,timeOrigin:performance.timeOrigin,topDocument:window===top,rendererUUIDOwner:qaRenderer.domElement===document.querySelector('#instrument')};return structuredClone({evidence,frame,native,nativeDocument,localObservedTime:performance.now()})}"""
def capture_coherent_pinch_phase(p,proof,name,retain):
 # Save each actually returned component BEFORE a possible strict failure;
 # the prior actual third RED lost both compound operands at this exact point.
 s=dict(name=name,issueMonotonicNs=time.monotonic_ns());proof["returnWait"]["samples"][name]=s;retain()
 raw=p.evaluate(COHERENT_PINCH_SNAPSHOT,[key,"qaPointer"])
 s.update(raw=raw,capturedMonotonicNs=time.monotonic_ns());retain()
 # Named CDP/PW host document receipt remains a separate host observation
 # after native sampling; actual native document is in the same-task raw.
 doc=binding(p);s.update(document=doc,documentObservedMonotonicNs=time.monotonic_ns());retain()
 q=raw["evidence"];f=raw["frame"];phase=dict(name=name,evidence=q,frame=f,document=doc,native=raw["native"],localObservedTime=raw["localObservedTime"],observedMonotonicNs=s["documentObservedMonotonicNs"])
 if name=="returned-immediate":proof["returnWait"]["immediate"]=phase
 elif name=="returned":proof["phases"].append(phase)
 else:raise AssertionError(name)
 retain()
 assert q["draws"]==f["sequence"] and all(q["scene"][k]==f[k] for k in ("sceneUUID","cameraUUID","sourceUUID"))
 assert coherent_pinch_sample_bound(s,phase),s
 return phase

def coherent_pinch_sample_bound(sample,phase):
 # The raw q/f/document/event operands were synchronously retained before
 # any compound validation. This is not a second observation of them.
 try:
  if type(sample) is not dict or set(sample)!={"name","issueMonotonicNs","capturedMonotonicNs","documentObservedMonotonicNs","raw","document"} or sample["name"]!=phase["name"] or sample["name"] not in ("returned-immediate","returned"):return False
  raw=sample["raw"];doc=sample["document"];q=raw["evidence"];f=raw["frame"];nd=raw["nativeDocument"];pw=doc["actualPW"];anchor=doc["cdpAnchor"]
  if type(raw) is not dict or set(raw)!={"evidence","frame","native","nativeDocument","localObservedTime"} or type(raw["native"]) is not list or not native_frame_valid(f):return False
  if type(q["draws"]) is not int or q["draws"]!=f["sequence"] or not all(type(q["scene"][k]) is str and bool(q["scene"][k]) and q["scene"][k]==f[k] for k in ("sceneUUID","cameraUUID","sourceUUID")):return False
  if type(nd) is not dict or set(nd)!={"documentURL","timeOrigin","topDocument","rendererUUIDOwner"} or type(nd["documentURL"]) is not str or type(nd["timeOrigin"]) not in (int,float) or not math.isfinite(nd["timeOrigin"]) or nd["timeOrigin"]<0 or nd["topDocument"] is not True or nd["rendererUUIDOwner"] is not True:return False
  if nd["documentURL"]!=f["documentURL"] or nd["timeOrigin"]!=f["timeOrigin"] or f["topDocument"] is not True or f["rendererUUIDOwner"] is not True:return False
  if nd["documentURL"]!=doc["documentKey"][3] or nd["documentURL"]!=anchor["url"] or anchor["main"] is not True or pw["key"]!=doc["documentKey"] or pw["frameURL"]!=nd["documentURL"] or pw["main"] is not True or pw["sameActualPage"] is not True or pw["attached"] is not True:return False
  # JSON equality preserves native boolean-vs-number and all nested operands.
  for k in ("evidence","frame","native","localObservedTime"):
   if json.dumps(raw[k],sort_keys=True)!=json.dumps(phase[k],sort_keys=True):return False
  if json.dumps(doc,sort_keys=True)!=json.dumps(phase["document"],sort_keys=True):return False
  if type(raw["localObservedTime"]) not in (int,float) or not math.isfinite(raw["localObservedTime"]) or not f["observedTime"]<=raw["localObservedTime"]:return False
  h=[doc["cdpCompletedMonotonicNs"],doc["receiptCompletedMonotonicNs"],sample["issueMonotonicNs"],sample["capturedMonotonicNs"],sample["documentObservedMonotonicNs"],phase["observedMonotonicNs"]]
  return all(type(v) is int and v>=0 for v in h) and h==sorted(h) and h[-2]==h[-1]
 except (KeyError,TypeError,IndexError,ValueError,AssertionError):return False

def pinch_return_bound(q):
 # The return driver and its immediate passive sample are not the completion
 # boundary. Require the observed, already-recorded native return move and
 # a subsequent admitted renderer frame before either native touch release.
 try:
  if q["kind"]!="pinch":return False
  ph=q["phases"];z,c,r=ph[0],ph[3],ph[4];w=q["returnWait"];i=w["immediate"];ready=w["ready"];f=ready["frame"];d=q["drivers"][3];roster=q["roster"]
  if d["name"]!="returned" or i["name"]!="returned-immediate" or r["name"]!="returned" or not pointer_phase_prefix([*ph[:4],i,r],roster):return False
  h=[c["observedMonotonicNs"],d["issueMonotonicNs"],d["returnedMonotonicNs"],i["observedMonotonicNs"],w["issueMonotonicNs"],w["observedMonotonicNs"],r["observedMonotonicNs"]]
  if any(type(v) is not int or v<0 for v in h) or h!=sorted(h):return False
  samples=w["samples"]
  if type(samples) is not dict or set(samples)!={"returned-immediate","returned"}:return False
  si,sr=samples["returned-immediate"],samples["returned"]
  if not coherent_pinch_sample_bound(si,i) or not coherent_pinch_sample_bound(sr,r):return False
  if not d["returnedMonotonicNs"]<=si["issueMonotonicNs"]<=i["observedMonotonicNs"]<=w["issueMonotonicNs"]<=w["observedMonotonicNs"]<=sr["issueMonotonicNs"]<=r["observedMonotonicNs"]:return False
  if len(ph)>5 and (d["observedMonotonicNs"]!=h[-1] or type(q["drivers"][4]["issueMonotonicNs"]) is not int or h[-1]>q["drivers"][4]["issueMonotonicNs"]):return False
  # The primary stays on the original badge. The only newly observed return
  # move is the same secondary native touch to its declared original point.
  downs=[v for v in c["native"] if v["kind"]=="pointerdown" and v["primary"] is False];moves=r["native"][len(c["native"]):]
  if len(downs)!=1 or len(moves)!=1:return False
  down,e=downs[0],moves[0];x,y=map(round,q["projection"]["point"])
  if e["kind"]!="pointermove" or e["primary"] is not False or e["pointerType"]!="touch" or type(e["pointerId"]) is not int or e["pointerId"]!=down["pointerId"] or e["x"]!=x+60 or e["y"]!=y or down["x"]!=x+60 or down["y"]!=y or type(e["button"]) is not int or e["button"]!=-1 or type(e["buttons"]) is not int or e["buttons"]!=1 or not native_phase_event(e,c,r,roster):return False
  if e["ray"]["hit"]["sourceNode"]!="detached_card_pedestal" or e["ray"]["hit"]["action"] is not None or e["ray"]["hit"]["uuid"]!=down["ray"]["hit"]["uuid"] or json.dumps(ready["event"],sort_keys=True)!=json.dumps(e,sort_keys=True):return False
  # Actual ready value was returned by a passive predicate observing existing
  # qaPointer and admitted renderer refs; no input or source getter/draw.
  if not native_frame_valid(f) or not all(f[k]==c["frame"][k]==r["frame"][k] for k in ("sceneUUID","cameraUUID","sourceUUID","documentURL","timeOrigin","rect","backing","viewport")):return False
  if not c["frame"]["sequence"]<f["sequence"]<=r["frame"]["sequence"] or not e["frame"]["sequence"]<f["sequence"] or not i["frame"]["sequence"]<=f["sequence"]:return False
  if not c["frame"]["camera"][2:]!=z["frame"]["camera"][2:]==f["camera"][2:]==r["frame"]["camera"][2:]:return False
  # Identical admitted sequence means identical full camera, not just zoom/projection.
  if f["sequence"]==r["frame"]["sequence"] and f["camera"]!=r["frame"]["camera"]:return False
  t=[i["localObservedTime"],f["observedTime"],ready["localObservedTime"],r["frame"]["observedTime"],r["localObservedTime"]]
  if any(type(v) not in (int,float) or not math.isfinite(v) or v<0 for v in t) or t!=sorted(t):return False
  return c["localObservedTime"]<=e["observedTime"]<=e["frame"]["observedTime"]<=f["observedTime"] and e["frame"]["observedTime"]<=r["frame"]["observedTime"]
 except (KeyError,TypeError,IndexError,ValueError,AssertionError):return False
def exact_chord_or_pinch(q):
 try:
  phases=q["phases"];assert q["complete"] is True and [v["name"] for v in phases]==q["plannedPhaseNames"] and all(type(v["observedMonotonicNs"]) is int and v["observedMonotonicNs"]>=0 for v in phases)
  a,b=phases[0],phases[-1];assert all(native_phase_valid(x,y) for x,y in zip(phases,phases[1:])) and pointer_phase_prefix(phases,q["roster"])
  actual=b["native"];assert all(p["native"]==actual[:len(p["native"])] for p in phases) and native_event_times(actual)
  assert chord_driver_host(q,phases)
  primary=[v for v in actual if v["primary"] is True];d=next(v for v in primary if v["kind"]=="pointerdown");u=next(v for v in primary if v["kind"]=="pointerup")
  assert type(d["pointerId"]) is int and d["pointerId"]==u["pointerId"] and d["ray"]["hit"]["sourceNode"]==u["ray"]["hit"]["sourceNode"]=="detached_card_select_badge" and d["ray"]["hit"]["uuid"]==u["ray"]["hit"]["uuid"]==q["projection"]["nodeUUID"] and d["ray"]["hit"]["action"]==u["ray"]["hit"]["action"]==dict(type="cycle",p=None)
  if q["kind"]=="chord":
   assert all(v["pointerType"]=="mouse" and v["pointerId"]==d["pointerId"] for v in actual)
   moves=[v for v in actual if v["kind"]=="pointermove"];assert any(v["buttons"]==3 for v in moves) and any(v["buttons"]==1 for v in moves) and d["buttons"]==1 and u["buttons"]==0
   assert next(i for i,v in enumerate(moves) if v["buttons"]==3)<max(i for i,v in enumerate(moves) if v["buttons"]==1)
  else:
   assert q["kind"]=="pinch" and all(v["pointerType"]=="touch" for v in actual) and pinch_return_bound(q) and original_pose_same(a["evidence"]["scene"],q["returnWait"]["immediate"]["evidence"]["scene"])
   downs=[v for v in actual if v["kind"]=="pointerdown"];ups=[v for v in actual if v["kind"]=="pointerup"]
   assert len(downs)==len(ups)==2 and len({v["pointerId"] for v in downs})==2 and {v["pointerId"] for v in downs}=={v["pointerId"] for v in ups} and {v["primary"] for v in downs}=={True,False}
   c=phases[3]["frame"]["camera"];r=phases[4]["frame"]["camera"];z=phases[0]["frame"]["camera"]
   assert c[2:]!=z[2:] and r[2:]==z[2:] and phases[3]["frame"]["sequence"]<phases[4]["frame"]["sequence"]
  return all(v["evidence"]["raw"]==a["evidence"]["raw"] and v["evidence"]["writes"]==a["evidence"]["writes"] and v["evidence"]["attempts"]==a["evidence"]["attempts"] and original_pose_same(a["evidence"]["scene"],v["evidence"]["scene"]) for v in phases)
 except (KeyError,IndexError,TypeError,AssertionError,StopIteration):return False
def native_chord_pinch(p,kind):
 pose(p,"front");fix=pointer_canvas(p);cdp=None;proof=dict(kind=kind,phases=[],complete=False)
 def retain():save("native-"+kind+"-ABA.json",proof)
 def phase(n):q=dict(name=n,**native_phase(p,"qaPointer"));proof["phases"].append(q);retain();return q
 def drive(n,description,fn):
  entry=dict(name=n,description=description,before=proof["phases"][-1]["name"],issueMonotonicNs=time.monotonic_ns());proof.setdefault("drivers",[]).append(entry);retain();fn();entry["returnedMonotonicNs"]=time.monotonic_ns();q=phase(n);entry["observedMonotonicNs"]=q["observedMonotonicNs"];retain();return q
 try:
  actual_pointer_setup(p);pr=projected_target(p,"detached_card_select_badge",[0,0,0]);point=pr["point"];proof.update(projection=pr,roster=source_scene_roster(p))
  assert exact_offset_points(pr["rows"],point,.5) and all(x["hit"]["uuid"]==pr["nodeUUID"] for x in pr["rows"])
  x,y=map(round,point)
  if kind=="chord":
   proof["plannedPhaseNames"]=["before","down","chord","restored","terminal"];p.mouse.move(x,y);p.evaluate("qaPointer=[]");phase("before");drive("down","Playwright native mouse left down",lambda:p.mouse.down(button="left"));drive("chord","Playwright native right down and bounded +1 move",lambda:(p.mouse.down(button="right"),p.mouse.move(x+1,y)));drive("restored","Playwright native right up and bounded +2 move",lambda:(p.mouse.up(button="right"),p.mouse.move(x+2,y)));drive("terminal","Playwright native left up",lambda:(p.mouse.up(button="left"),settle(p)))
  else:
   proof["plannedPhaseNames"]=["before","primary","compatible","pinch","returned","terminal"];cdp=p.context.new_cdp_session(p);p.evaluate("qaPointer=[]");phase("before")
   touch=lambda xx,id:dict(x=xx,y=y,id=id)
   drive("primary","CDP genuine touchStart with declared source-compatible positions",lambda:cdp.send("Input.dispatchTouchEvent",dict(type="touchStart",touchPoints=[touch(x,1)])))
   drive("compatible","CDP genuine touchStart with declared source-compatible positions",lambda:cdp.send("Input.dispatchTouchEvent",dict(type="touchStart",touchPoints=[touch(x,1),touch(x+60,2)])))
   drive("pinch","CDP genuine touchMove with declared source-compatible positions",lambda:cdp.send("Input.dispatchTouchEvent",dict(type="touchMove",touchPoints=[touch(x,1),touch(x+64,2)])))
   # The unchanged native return input is issued once. Preserve the immediate
   # post-driver sample even when it still refers to the pinched admitted frame.
   previous=proof["phases"][-1];start=proof["phases"][0]
   secondary=next(v for v in previous["native"] if v["kind"]=="pointerdown" and v["primary"] is False)
   entry=dict(name="returned",description="CDP genuine touchMove with declared source-compatible positions",before=previous["name"],issueMonotonicNs=time.monotonic_ns());proof["drivers"].append(entry);retain()
   cdp.send("Input.dispatchTouchEvent",dict(type="touchMove",touchPoints=[touch(x,1),touch(x+60,2)]));entry["returnedMonotonicNs"]=time.monotonic_ns();retain()
   proof["returnWait"]=dict(samples={});retain()
   immediate=capture_coherent_pinch_phase(p,proof,"returned-immediate",retain)
   proof["returnWait"]["issueMonotonicNs"]=time.monotonic_ns();retain()
   # Do not request a render or new input; poll only the existing native
   # recorder and existing admitted frame. The actual ready value is retained.
   observed=p.wait_for_function("""a=>{const rows=qaPointer.slice(a.count);if(rows.length!==1)return false;const e=rows[0],f=qaNativeFrame();if(e.kind!=='pointermove'||e.trusted!==true||e.primary!==false||e.pointerType!=='touch'||e.pointerId!==a.id||e.x!==a.x||e.y!==a.y||e.targetInstrument!==true||e.currentDocument!==true||e.targetNode!=='CANVAS'||e.buttons!==1||f.sequence<=a.seq||f.sequence<=e.frame.sequence||f.camera[2]!==a.zoom||JSON.stringify(f.camera[3])!==JSON.stringify(a.projection))return false;return {event:e,frame:f,localObservedTime:performance.now()}}""",arg=dict(count=len(previous["native"]),id=secondary["pointerId"],x=x+60,y=y,seq=previous["frame"]["sequence"],zoom=start["frame"]["camera"][2],projection=start["frame"]["camera"][3]))
   proof["returnWait"]["ready"]=observed.json_value();proof["returnWait"]["observedMonotonicNs"]=time.monotonic_ns();retain()
   q=capture_coherent_pinch_phase(p,proof,"returned",retain);entry["observedMonotonicNs"]=q["observedMonotonicNs"];retain()
   assert pinch_return_bound(proof) and original_pose_same(start["evidence"]["scene"],immediate["evidence"]["scene"]),proof
   drive("terminal","CDP genuine touchEnd all active points",lambda:(cdp.send("Input.dispatchTouchEvent",dict(type="touchEnd",touchPoints=[])),settle(p)))
  proof["complete"]=True;retain();assert exact_chord_or_pinch(proof),proof
 except BaseException as err:
  proof["complete"]=False;proof["failure"]=repr(err)
  try:proof["failureObservation"]=native_phase(p,"qaPointer")
  except BaseException as inner:proof["failureObservationError"]=repr(inner)
  retain();raise
 finally:
  if cdp:cdp.detach()
  pointer_unfix(p,fix)
def native_cancel_bound(q):
 try:
  assert q["complete"]is True and q["stage"]=="complete" and q["error"] is None and not any(k in q for k in ("failedStage","failureObservation","failureObservationError","cleanupError"))
  assert q["scope"]=="pinned Chrome renderer-native chooser cancel; OS modal suppressed, not physical" and q["dialog"]is False
  version=q["version"];assert version["playwrightBrowser"]=="158.0.8127.88" and version["runner"]=="Google Chrome 158.0.8127.88" and version["cdp"]["product"]=="Chrome/158.0.8127.88"
  a,b=q["before"],q["after"];doc=q["documentBefore"];assert doc==q["documentAfter"] and all(a[k]==b[k] for k in ("raw","writes","attempts","scene"))
  int0=lambda x:type(x)is int and x>=0
  num=lambda x:type(x)in (int,float) and math.isfinite(x) and x>=0
  assert type(a["raw"])is str and a["authority"]==b["authority"]=="Exclusive writer lease" and all(int0(a[k]) and int0(b[k]) and a[k]<=b[k] for k in ("reads","writes","attempts","draws"))
  lease=a["nativeLease"];assert lease==b["nativeLease"] and len(lease["held"])==1 and lease["pending"]==[]
  owner=lease["held"][0];assert owner["name"]=="bts.instrument.11-10.current.v1" and owner["mode"]=="exclusive" and type(owner["clientId"])is str and owner["clientId"]
  assert a["held"]==b["held"]==[dict(name=owner["name"],mode="exclusive")] and a["scene"]["reviewVisible"]is a["scene"]["canvasVisible"]is True
  scene=a["scene"];names=("proposed_fixture_anchor","nominal_baseplate","fixed_upper_bridge_shroud","sealed_central_cover","detached_display_glass","circuit_card_display_anchor","detached_card_select_badge")
  body=dict(root=scene["sourceUUID"],history=scene["historyUUID"],groups={k:scene["original"][n]["uuid"] for k,n in zip(("fixture","base","bridge","cover","screen","anchor","badge"),names)},paper=scene["paper"]["uuid"])
  ids=[body["root"],body["history"],*body["groups"].values(),body["paper"]];assert q["bodyBefore"]==q["bodyAfter"]==body and len(set(ids))==10 and all(type(x)is str and x for x in ids)
  key=doc["documentKey"];url=key[3];anchor=doc["cdpAnchor"];assert len(key)==4 and doc["actualPW"]["sameActualPage"]is doc["actualPW"]["attached"]is True and anchor["main"]is True and anchor["url"]==url
  assert all(type(anchor[k])is str and anchor[k] for k in ("frameId","loaderId")) and type(key[0])is str and key[0]
  h=q["host"];e,d=q["enable"],q["disable"]
  for x,bit in ((e,True),(d,False)):
   assert x["method"]=="Page.setInterceptFileChooserDialog" and set(x["params"])=={"enabled","cancel"} and x["params"]["enabled"]is x["params"]["cancel"]is bit and x["response"]=={} and "error"not in x
  host=[doc["receiptCompletedMonotonicNs"],h["preparedNs"],e["issueNs"],e["returnedNs"],h["clickIssueNs"],h["clickReturnNs"],h["observedNs"],h["afterObservedNs"],d["issueNs"],d["returnedNs"]]
  assert all(int0(x)for x in host)and host==sorted(host)
  def backend(w):
   root=w["root"]["root"];n=w["node"]["node"];live=w["live"]["node"];query=w["query"]["nodeId"];r=w["runtime"];obj=r["result"]
   assert w["frameTree"]==doc["frameTree"] and root["nodeType"]==9 and type(root["nodeType"])is int and root["nodeName"]=="#document" and root["documentURL"]==url and int0(root["nodeId"]) and root["nodeId"]>0
   assert int0(query)and query>0 and n["nodeId"]==query and type(n["nodeId"])is int and w["released"]=={} and "exceptionDetails"not in r
   assert obj["type"]=="object" and obj["subtype"]=="node" and obj["className"]=="HTMLInputElement" and type(obj["objectId"])is str and obj["objectId"]
   for node in (n,live):
    assert type(node["nodeType"])is int and node["nodeType"]==1 and node["nodeName"]=="INPUT" and node["localName"]=="input" and type(node["backendNodeId"])is int and node["backendNodeId"]>0
    attrs=node["attributes"];assert type(attrs)is list and len(attrs)%2==0 and all(type(v)is str for v in attrs) and len(set(attrs[::2]))==len(attrs)//2
    at=dict(zip(attrs[::2],attrs[1::2]));assert at["id"]=="session-file" and at["type"]=="file"
   assert n["backendNodeId"]==live["backendNodeId"] and n["attributes"]==live["attributes"]
   assert w["commands"]==[dict(method="DOM.getDocument",params={"depth":0,"pierce":False}),dict(method="DOM.querySelector",params={"nodeId":root["nodeId"],"selector":"#session-file"}),dict(method="DOM.describeNode",params={"nodeId":query}),dict(method="Runtime.evaluate",params={"expression":"document.getElementById('session-file')","returnByValue":False}),dict(method="DOM.describeNode",params={"objectId":obj["objectId"]}),dict(method="Runtime.releaseObject",params={"objectId":obj["objectId"]}),dict(method="Page.getFrameTree",params={})]
   assert type(w["commands"][0]["params"]["depth"])is int and w["commands"][0]["params"]["pierce"]is False and w["commands"][3]["params"]["returnByValue"]is False
   return n["backendNodeId"]
  bid=backend(q["nodeBefore"]);assert bid==backend(q["nodeAfter"])
  opened=q["opened"];assert type(opened)is list and len(opened)==1;op=opened[0];v=op["params"]
  assert op["page"]==key[0] and op["method"]=="Page.fileChooserOpened" and set(v)=={"frameId","backendNodeId","mode"} and v["frameId"]==anchor["frameId"] and type(v["backendNodeId"])is int and v["backendNodeId"]==bid and v["mode"]=="selectSingle" and int0(op["observedNs"]) and h["clickIssueNs"]<=op["observedNs"]<=h["afterObservedNs"]
  ini=q["initial"];p=q["probe"];assert ini["rows"]==ini["clicks"]==[] and ini["injected"]is False and p["injected"]is True
  rows=p["rows"];clicks=p["clicks"];assert type(rows)is type(clicks)is list and len(rows)==4 and len(clicks)==2 and q["events"]==[rows[0],rows[2]]
  first=ini["state"];final=p["state"];origin=first["timeOrigin"];assert num(origin)
  f0=first["frame"];framekeys=("sceneUUID","cameraUUID","sourceUUID","camera","backing","viewport")
  def snapshot(s,empty):
   assert all(s[k]==a[k] for k in ("raw","writes","attempts","authority")) and all(int0(s[k]) for k in ("writes","attempts","reads")) and a["reads"]<=s["reads"]<=b["reads"]
   assert s["sameInput"]is s["inputConnected"]is s["inputDocument"]is True and s["inputType"]=="file" and s["dialog"]is False and s["documentURL"]==url and s["timeOrigin"]==origin and num(s["at"])
   assert type(s["value"])is str and type(s["files"])is list
   if empty:assert s["value"]=="" and s["files"]==[]
   f=s["frame"];assert f["topDocument"]is f["rendererUUIDOwner"]is True and f["documentURL"]==url and f["timeOrigin"]==origin and num(f["observedTime"]) and s["at"]<=f["observedTime"] and int0(f["sequence"]) and a["draws"]<=f["sequence"]<=b["draws"] and all(f[k]==f0[k] for k in framekeys) and all(f[k]==scene[k] for k in ("sceneUUID","cameraUUID","sourceUUID"))
   vec=lambda x,n:type(x)is list and len(x)==n and all(type(t)in(int,float)and math.isfinite(t)for t in x)
   c=f["camera"];assert type(c)is list and len(c)==4 and vec(c[0],3) and vec(c[1],4) and num(c[2])and c[2]>0 and vec(c[3],16) and vec(f["rect"],4)and f["rect"][2:]==f0["rect"][2:] and all(v>0 for v in f["rect"][2:]) and all(type(x)is list and len(x)==2 and all(type(t)is int and t>0 for t in x)for x in (f["backing"],f["viewport"]))
  snapshots=[first,*clicks,*rows,final]
  for i,s in enumerate(snapshots):snapshot(s,i>=2)
  assert all(x["at"]<=y["at"] and x["reads"]<=y["reads"] and x["frame"]["sequence"]<=y["frame"]["sequence"] for x,y in zip(snapshots,snapshots[1:]))
  for i,c in enumerate(clicks):
   assert c["type"]=="click" and c["trusted"]is(i==0) and c["target"]is c["currentOwner"]is c["userActivation"]is True and c["node"]==("BUTTON" if i==0 else "INPUT") and c["id"]==("import-btn" if i==0 else "session-file") and type(c["phase"])is int and c["phase"]==2 and num(c["time"]) and c["time"]<=c["at"]
  for i,r in enumerate(rows):
   assert r["type"]=="cancel" and r["trusted"]is(i>=2) and r["stage"]==("capture" if i%2==0 else "after") and type(r["serial"])is int and r["serial"]==1+i//2 and r["sameEvent"]is r["owner"]is r["currentOwner"]is True and r["node"]=="INPUT" and type(r["phase"])is int and r["phase"]==2 and num(r["time"]) and r["time"]<=r["at"]
  assert rows[0]["time"]==rows[1]["time"] and rows[2]["time"]==rows[3]["time"] and clicks[0]["time"]<=clicks[1]["time"]<=rows[0]["time"]<=rows[2]["time"]
  return True
 except (KeyError,TypeError,IndexError,AssertionError,ValueError):return False

def cancel_followup_bound(q,cases):
 try:
  assert native_cancel_bound(q) and [c["name"]for c in cases]==["duplicate","cancel","escape","synthetic"]
  last=q["disable"]["returnedNs"];doc=q["documentAfter"];state=q["after"];origin=q["probe"]["state"]["timeOrigin"]
  bytepins={"duplicate":("fixture-nominal.json",883,"fb88c2cb1c3f4fdbe43b5d2fa59f50f341d278ee0f1c741c9bf2d87dc715dda0"),"cancel":("fixture-shifted.json",956,"b8c88c45f61bd3bad051a306c8267100e2f41a79e413f466e5b1fc30f50a313c"),"escape":("fixture-swapped.json",948,"f6c600f9d45abb50bd2dbff3d6ce673a3948388a5a1a58da1bdf82d10d362a25")}
  for c in cases[:3]:
   assert c["complete"]is True;v=c["before"];f=c["file"];name,n,sha0=bytepins[c["name"]]
   assert q["disable"]["returnedNs"]<=last<=v["observedMonotonicNs"]<=c["chooserPreparedMonotonicNs"]<=c["chooserReturnedMonotonicNs"]<=c["afterChooser"]["observedMonotonicNs"]
   assert all(type(x)is int for x in (v["observedMonotonicNs"],c["chooserPreparedMonotonicNs"],c["chooserReturnedMonotonicNs"],c["afterChooser"]["observedMonotonicNs"]))
   assert v["document"]==c["afterChooser"]["document"]==doc and all(v["evidence"][k]==state[k] for k in ("raw","writes","attempts","nativeLease")) and v["dom"]["sourceUUID"]==state["scene"]["sourceUUID"] and v["dom"]["timeOrigin"]==origin
   assert f["name"]==name and f["bytes"]==n and type(f["bytes"])is int and f["fileSHA"]==sha0 and f["synthetic"]is False and f["kind"]=="json" and type(f["uniquePath"])is str and f["uniquePath"].startswith("native-chooser/") and f["uniquePath"].endswith("-"+name)
   rows=f["events"];assert [e["type"]for e in rows]==["input","change"] and all(e["trusted"]is e["currentDocument"]is True and e["target"]=="session-file" and e["targetNode"]=="INPUT" and e["documentURL"]==doc["documentKey"][3] and e["timeOrigin"]==origin and e["writes"]==state["writes"] and len(e["files"])==1 and e["files"][0]["sha256"]==sha0 and e["files"][0]["size"]==n for e in rows)
   assert rows[0]["nativeTime"]<=rows[1]["nativeTime"] and q["probe"]["state"]["at"]<=rows[0]["observedTime"]<=rows[1]["observedTime"]
   last=c["afterChooser"]["observedMonotonicNs"]
  assert len({c["file"]["uniquePath"]for c in cases[:3]})==3
  return True
 except (KeyError,TypeError,IndexError,AssertionError,ValueError):return False

def chooser_current_backend(c,doc):
 commands=[]
 def call(method,params):
  commands.append(dict(method=method,params=params));return c.send(method,params)
 root=call("DOM.getDocument",{"depth":0,"pierce":False})
 query=call("DOM.querySelector",{"nodeId":root["root"]["nodeId"],"selector":"#session-file"})
 node=call("DOM.describeNode",{"nodeId":query["nodeId"]})
 runtime=call("Runtime.evaluate",{"expression":"document.getElementById('session-file')","returnByValue":False})
 oid=runtime["result"]["objectId"]
 try:live=call("DOM.describeNode",{"objectId":oid})
 finally:released=call("Runtime.releaseObject",{"objectId":oid})
 tree=call("Page.getFrameTree",{})
 return dict(root=root,query=query,node=node,runtime=runtime,live=live,released=released,frameTree=tree,commands=commands)

def native_chooser_cancel(p):
 # Pinned Chromium158 software-native cancel via renderer CDP, not an OS modal.
 # Synthetic negative is dispatched only inside original source-triggered INPUT
 # click, after source arms, before default chooser activation. No empty payload.
 q=dict(stage="before",complete=False,error=None,opened=[],host={},enable=None,disable=None,probe=None,scope="pinned Chrome renderer-native chooser cancel; OS modal suppressed, not physical")
 def retain():save("native-file-cancel.json",q)
 retain()
 c=cdp_sessions[page_labels[p]]
 def seen(params):
  q["opened"].append(dict(page=page_labels[p],method="Page.fileChooserOpened",params=params,observedNs=time.monotonic_ns()));retain()
 listener=False;primary=None
 try:
  q.update(before=early_state(p),documentBefore=binding(p),bodyBefore=body_ids(metric_data(p)));q["host"]["preparedNs"]=time.monotonic_ns();retain()
  c.on("Page.fileChooserOpened",seen);listener=True
  q["version"]=dict(playwrightBrowser=p.context.browser.version,cdp=c.send("Browser.getVersion"),runner=(out.parent/"chrome-version.txt").read_text().strip());retain()
  assert q["version"]["playwrightBrowser"]=="158.0.8127.88" and q["version"]["cdp"]["product"]=="Chrome/158.0.8127.88" and q["version"]["runner"]=="Google Chrome 158.0.8127.88"
  q["nodeBefore"]=chooser_current_backend(c,q["documentBefore"]);retain()
  q["initial"]=p.evaluate("""k=>{
   const input=document.querySelector('#session-file'),button=document.querySelector('#import-btn');
   const rows=[],clicks=[],ids=new WeakMap(),ctrl=new AbortController();let serial=0,injected=false;
   const snap=()=>({raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,reads:qaReads,authority:document.querySelector('#authority').textContent,documentURL:location.href,timeOrigin:performance.timeOrigin,at:performance.now(),sameInput:document.querySelector('#session-file')===input,inputConnected:input.isConnected,inputDocument:input.ownerDocument===document,inputType:input.type,value:input.value,files:[...input.files].map(f=>({name:f.name,size:f.size,type:f.type})),dialog:document.querySelector('#replacement-consent').open,frame:qaCurrentNativeFrame()});
   const clickRecord=(e,owner)=>({...snap(),type:e.type,trusted:e.isTrusted,target:e.target===owner,currentOwner:e.currentTarget===owner,node:owner.nodeName,id:owner.id,phase:e.eventPhase,time:e.timeStamp,userActivation:navigator.userActivation.isActive});
   button.addEventListener('click',e=>{clicks.push(clickRecord(e,button))},{capture:true,signal:ctrl.signal});
   for(const type of ['cancel','input','change']){
    input.addEventListener(type,e=>{const id=++serial;ids.set(e,id);rows.push({...snap(),serial:id,stage:'capture',type:e.type,trusted:e.isTrusted,owner:e.target===input,currentOwner:e.currentTarget===input,node:e.target.nodeName,phase:e.eventPhase,time:e.timeStamp,sameEvent:true})},{capture:true,signal:ctrl.signal});
    input.addEventListener(type,e=>{rows.push({...snap(),serial:ids.get(e)??null,stage:'after',type:e.type,trusted:e.isTrusted,owner:e.target===input,currentOwner:e.currentTarget===input,node:e.target.nodeName,phase:e.eventPhase,time:e.timeStamp,sameEvent:ids.has(e)})},{signal:ctrl.signal});
   }
   input.addEventListener('click',e=>{clicks.push(clickRecord(e,input));if(!injected&&e.target===input&&e.currentTarget===input&&input===document.querySelector('#session-file')){injected=true;input.dispatchEvent(new Event('cancel',{bubbles:true}))}},{capture:true,once:true,signal:ctrl.signal});
   window.qaChooserProbe={get:()=>structuredClone({rows,clicks,injected,state:snap()}),stop:()=>ctrl.abort()};return window.qaChooserProbe.get()
  }""",key);retain()
  q["stage"]="enable";q["enable"]=dict(method="Page.setInterceptFileChooserDialog",params={"enabled":True,"cancel":True},issueNs=time.monotonic_ns());retain()
  q["enable"]["response"]=c.send(q["enable"]["method"],q["enable"]["params"]);q["enable"]["returnedNs"]=time.monotonic_ns();retain();assert q["enable"]["response"]=={}
  q["stage"]="click";q["host"]["clickIssueNs"]=time.monotonic_ns();retain()
  p.locator("#import-btn").click(timeout=15000)
  q["host"]["clickReturnNs"]=time.monotonic_ns();retain()
  q["stage"]="native-cancel-observe";retain()
  p.wait_for_function("qaChooserProbe.get().rows.some(x=>x.type==='cancel'&&x.trusted===true)",timeout=10000)
  q["probe"]=p.evaluate("qaChooserProbe.get()");q["host"]["observedNs"]=time.monotonic_ns();retain()
  deadline=time.monotonic()+5
  while not q["opened"] and time.monotonic()<deadline:p.wait_for_timeout(50)
  q["documentAfter"]=binding(p);q["nodeAfter"]=chooser_current_backend(c,q["documentAfter"]);q["after"]=early_state(p);q["bodyAfter"]=body_ids(metric_data(p));q["dialog"]=p.locator("#replacement-consent").is_visible();q["host"]["afterObservedNs"]=time.monotonic_ns();retain()
 except BaseException as e:
  primary=e;q["error"]=repr(e);q["failedStage"]=q["stage"]
  try:q["failureObservation"]=dict(probe=p.evaluate("window.qaChooserProbe?.get()??null"),after=early_state(p),document=binding(p))
  except BaseException as x:q["failureObservationError"]=repr(x)
  retain()
 finally:
  if q["enable"] is not None:
   q["disable"]=dict(method="Page.setInterceptFileChooserDialog",params={"enabled":False,"cancel":False},issueNs=time.monotonic_ns());retain()
   try:q["disable"]["response"]=c.send(q["disable"]["method"],q["disable"]["params"]);q["disable"]["returnedNs"]=time.monotonic_ns()
   except BaseException as e:
    q["disable"]["error"]=repr(e)
    if primary is None:primary=e;q["error"]=repr(e);q["failedStage"]="disable"
   retain()
  try:
   if listener:c.remove_listener("Page.fileChooserOpened",seen)
   if "initial" in q:p.evaluate("window.qaChooserProbe?.stop()")
  except BaseException as e:
   q["cleanupError"]=repr(e)
   if primary is None:primary=e;q["error"]=repr(e);q["failedStage"]="cleanup"
  retain()
 if primary is not None:raise primary
 try:
  q["events"]=[r for r in q["probe"]["rows"] if r["stage"]=="capture"];q["complete"]=True;q["stage"]="complete";retain()
  assert native_cancel_bound(q) and exact_writer_bracket(q["before"],q["after"]) and original_pose_same(q["before"]["scene"],q["after"]["scene"]),q
 except BaseException as e:
  q["complete"]=False;q["error"]=repr(e);q["failedStage"]="qualification";retain();raise
 return q


def typed_select_append(value,payload,kind="select"):
 q=json.loads(value);s=q["state"];assert payload in ("gap","complete") if kind=="select" else payload is None and kind=="inspect"
 s["revision"]+=1
 if kind=="select":assert s["mode"]!=payload;s["mode"]=payload;s["reportRevision"]=None
 else:s["inspectionRevision"]+=1;s["reportRevision"]=s["inspectionRevision"]
 q["journal"].append(dict(seq=s["revision"],type=kind,p=payload));return json.dumps(q,separators=(",",":"),ensure_ascii=False)

def typed_select_bound(q):
 try:
  num=lambda x:type(x) in (int,float) and math.isfinite(x) and x>=0
  integer=lambda x:type(x) is int and x>=0
  a,b=q["before"],q["after"];p=q["payload"];old,new=a["raw"],b["raw"];mode=json.loads(old)["state"]["mode"]
  assert p in ("gap","complete") and mode in ("gap","complete") and mode!=p and q["key"]==("End" if p=="gap" else "ArrowUp") and new==typed_select_append(old,p)
  assert q["selector"]=="#card-mode" and q["complete"] is True and q["error"] is None
  dc,de=q["documentBefore"],q["documentAfter"];assert dc["documentKey"]==de["documentKey"] and dc["receipt"]==de["receipt"] and dc["cdpReceipt"]==de["cdpReceipt"] and dc["actualPW"]["sameActualPage"] is de["actualPW"]["sameActualPage"] is dc["actualPW"]["attached"] is de["actualPW"]["attached"] is True
  h=q["host"];keys=("preparedNs","focusIssueNs","focusReturnNs","focusObservedNs","keyIssueNs","keyReturnNs","tabIssueNs","tabReturnNs","observedNs");assert set(h)==set(keys)
  hs=[dc["receiptCompletedMonotonicNs"],*[h[k]for k in keys]];assert all(integer(v)for v in hs) and hs==sorted(hs) and integer(de["receiptCompletedMonotonicNs"]) and de["receiptCompletedMonotonicNs"]<=h["observedNs"]
  lease=a["nativeLease"];assert lease==b["nativeLease"] and len(lease["held"])==1 and lease["pending"]==[];v=lease["held"][0];assert v["name"]=="bts.instrument.11-10.current.v1" and v["mode"]=="exclusive" and type(v["clientId"])is str and v["clientId"]
  assert a["authority"]==b["authority"]=="Exclusive writer lease" and all(integer(a[k])and integer(b[k])and a[k]<=b[k]for k in ("reads","attempts","writes","draws"))and b["writes"]==a["writes"]+1 and b["attempts"]==a["attempts"]+1
  aliases={"fixture":"proposed_fixture_anchor","base":"nominal_baseplate","bridge":"fixed_upper_bridge_shroud","cover":"sealed_central_cover","screen":"detached_display_glass","anchor":"circuit_card_display_anchor","badge":"detached_card_select_badge"}
  def ids(scene):return dict(root=scene["sourceUUID"],history=scene["historyUUID"],groups={u:scene["original"][v]["uuid"]for u,v in aliases.items()},paper=scene["paper"]["uuid"])
  assert q["bodyBefore"]==ids(a["scene"])==q["bodyAfter"]==ids(b["scene"])
  assert len(set([q["bodyBefore"]["root"],q["bodyBefore"]["history"],*q["bodyBefore"]["groups"].values(),q["bodyBefore"]["paper"]]))==10
  init,focus,probe=q["initial"],q["focused"],q["probe"];final=probe["state"];assert probe["activeChange"] is None
  ownerId=init["owner"]["ownerId"];assert integer(ownerId)and ownerId>0
  docURL=dc["documentKey"][3];origin=init["timeOrigin"];assert num(origin)
  opts=[dict(value="",label="—",disabled=False),dict(value="complete",label="Continuous ideal series",disabled=False),dict(value="gap",label="Ideal open gap",disabled=False)]
  def owner(v):
   assert v["ownerId"]==ownerId and integer(v["ownerId"]) and v["currentOwner"] is v["connected"] is v["ownerDocument"] is v["htmlSelect"] is True and v["disabled"] is False and v["id"]=="card-mode"and v["tag"]=="SELECT" and v["options"]==opts and type(v["active"])is bool and v["value"]in (mode,p)
  frameKeys=("sceneUUID","cameraUUID","sourceUUID","camera","backing","viewport")
  firstFrame=init["frame"]
  def state(v):
   owner(v["owner"]);f=v["frame"]
   assert v["documentURL"]==f["documentURL"]==docURL and v["timeOrigin"]==f["timeOrigin"]==origin and v["authority"]=="Exclusive writer lease" and all(integer(v[k])for k in ("writes","attempts","reads")) and num(v["at"])and num(f["observedTime"]) and v["at"]<=f["observedTime"]
   assert f["topDocument"] is f["rendererUUIDOwner"] is True and all(f[k]==firstFrame[k]for k in frameKeys) and integer(f["sequence"])and f["sequence"]>=firstFrame["sequence"]>0
   assert all(f[k]==a["scene"][k]==b["scene"][k]for k in ("sceneUUID","cameraUUID","sourceUUID"))
   c=f["camera"];assert type(c)is list and len(c)==4 and all(type(v)is list and len(v)==n and all(type(x)in(int,float)and math.isfinite(x)for x in v)for v,n in [(c[0],3),(c[1],4),(c[3],16)]) and type(c[2])in(int,float)and math.isfinite(c[2])and c[2]>0
  for v in (init,focus,final):state(v)
  assert init["owner"]["value"]==focus["owner"]["value"]==mode and focus["owner"]["active"]is True and final["owner"]["active"]is False and final["owner"]["value"]==p
  assert init["at"]<=focus["at"]<=final["at"] and init["raw"]==focus["raw"]==old and final["raw"]==new
  for v in (init,focus):assert v["writes"]==a["writes"] and v["attempts"]==a["attempts"]
  assert final["writes"]==b["writes"]and final["attempts"]==b["attempts"]
  rows=probe["rows"];assert type(rows)is list and len(rows)in (10,12)
  assert [r["at"]for r in rows]==sorted(r["at"]for r in rows) and focus["at"]<=rows[0]["at"]<=rows[-1]["at"]<=final["at"]
  pairs=[];seen=set();by={}
  for v in rows:
   serial=v["serial"];assert integer(serial)and serial>0;by.setdefault(serial,[]).append(v)
  assert list(by)==sorted(by) and all(len(v)==2 for v in by.values())
  for c,d in by.values():
   for v in (c,d):state(v);assert v["trusted"]is v["target"]is v["current"]is v["sameEvent"] is True and type(v["phase"])is int and v["phase"]==2 and num(v["time"])and v["time"]<=v["at"] and integer(v["serial"])and v["serial"]>0
   assert c["stage"]=="capture" and d["stage"]=="after" and c["serial"]==d["serial"] and c["serial"] not in seen and c["at"]<=d["at"] and all(c[k]==d[k]for k in ("time","type","key","code","keyboard"))
   seen.add(c["serial"]);pairs.append((c,d))
  # Don't assume the exact keyboard event position relative to input/change beyond native causal order.
  assert [z[0]["serial"]for z in pairs]==sorted(seen)
  assert [z[0]["type"] for z in pairs if z[0]["type"] in ("input","change")]==["input","change"]
  keyboard=[z for z in pairs if z[0]["type"] in ("keydown","keyup")]
  want=[("keydown",q["key"]),("keyup",q["key"]),("keydown","Tab")]
  actual=[(v["type"],v["key"])for v,_ in keyboard];assert actual in (want,want+[("keyup","Tab")]) and all(v["keyboard"]is True and v["code"]==v["key"] for v,_ in keyboard)
  assert all(v["type"]in("keydown","keyup","input","change") for v,_ in pairs)
  inp,out=[z for z in pairs if z[0]["type"]in("input","change")];ic,ia=inp;cc,ca=out
  assert all(v["keyboard"]is False and v["key"]is v["code"]is None and v["owner"]["value"]==p for v in (ic,ia,cc,ca))
  assert keyboard[0][0]["at"]<=ic["at"]<=ia["at"]<=cc["at"]<=ca["at"]<=final["at"] and keyboard[2][0]["at"]<=final["at"]
  for v in (ic,ia,cc):assert v["raw"]==old and v["writes"]==a["writes"]and v["attempts"]==a["attempts"]
  assert ca["raw"]==new and ca["writes"]==b["writes"]and ca["attempts"]==b["attempts"]
  assert all(v["raw"]in (old,new)and v["writes"]in (a["writes"],b["writes"])and v["attempts"]in (a["attempts"],b["attempts"]) for v in rows)
  ws=probe["writes"];assert type(ws)is list and len(ws)==1;w=ws[0]
  assert w["serial"]==cc["serial"] and w["trusted"]is w["target"]is w["current"]is w["currentOwner"]is w["sameArea"]is w["sameEvent"]is True and w["key"]=="bts.instrument.11-10.current.v1"and w["documentURL"]==docURL and w["timeOrigin"]==origin
  assert w["rawBefore"]==old and w["value"]==w["rawAfter"]==new and w["writesBefore"]==a["writes"]and w["attemptsBefore"]==a["attempts"]and w["writesAfter"]==b["writes"]and w["attemptsAfter"]==b["attempts"]and w["success"]is True and w["error"] is None
  assert num(w["issue"])and num(w["returned"])and cc["at"]<=w["issue"]<=w["returned"]<=ca["at"]
  for v in rows:
   if v["at"]<w["issue"]:assert v["raw"]==old and v["writes"]==a["writes"]and v["attempts"]==a["attempts"]
   elif v["at"]>=w["returned"]:assert v["raw"]==new and v["writes"]==b["writes"]and v["attempts"]==b["attempts"]
  k=q["afterKey"];state(k["state"]);assert k["state"]["owner"]["active"]is True and focus["at"]<=k["state"]["at"]<=final["at"] and k["rows"]==rows[:len(k["rows"])] and k["writes"]==ws[:len(k["writes"])] and k["activeChange"]is None and all(v["type"]!="keydown"or v["key"]!="Tab"for v in k["rows"])
  assert [(v["type"],v["key"])for v in k["rows"]if v["stage"]=="capture"and v["keyboard"] is True]==[("keydown",q["key"]),("keyup",q["key"])]
  assert all(v["at"]<=k["state"]["at"]for v in k["rows"]) and k["state"]["raw"]==(new if k["writes"] else old) and k["state"]["writes"]==(b["writes"] if k["writes"] else a["writes"]) and k["state"]["attempts"]==(b["attempts"] if k["writes"]else a["attempts"])
  return True
 except (KeyError,TypeError,ValueError,AssertionError,IndexError):return False

def native_typed_select(p,selector,payload,a,ids):
 name="native-typed-select-"+payload+".json";doc=binding(p);q=dict(selector=selector,payload=payload,key="End" if payload=="gap"else"ArrowUp",before=a,bodyBefore=ids,documentBefore=doc,host=dict(preparedNs=time.monotonic_ns()),complete=False,error=None);save(name,q)
 def retain():save(name,q)
 def host(k):q["host"][k]=time.monotonic_ns();retain()
 try:
  q["initial"]=p.evaluate("()=>qaStartTypedSelect()");retain()
  host("focusIssueNs");p.locator(selector).focus();host("focusReturnNs");q["focused"]=p.evaluate("()=>qaTypedSelectSnapshot().state");host("focusObservedNs")
  assert q["focused"]["owner"]["active"] is True and q["focused"]["owner"]["value"]==q["initial"]["owner"]["value"]==json.loads(a["raw"])["state"]["mode"]!=payload
  host("keyIssueNs");p.keyboard.press(q["key"]);host("keyReturnNs");q["afterKey"]=p.evaluate("()=>qaTypedSelectSnapshot()");retain()
  host("tabIssueNs");p.keyboard.press("Tab");host("tabReturnNs");q["probe"]=p.evaluate("()=>qaTypedSelectSnapshot()");q["after"]=early_state(p);q["documentAfter"]=binding(p);q["bodyAfter"]=body_ids(metric_data(p));host("observedNs")
  q["complete"]=True;assert typed_select_bound(q) and exact_writer_bracket(a,q["after"]) and original_pose_same(a["scene"],q["after"]["scene"]);retain()
 except BaseException as e:
  q["complete"]=False;q["error"]=repr(e);retain()
  try:q["failureObservation"]=p.evaluate("()=>qaTypedSelectSnapshot()");q["failureAfter"]=early_state(p);retain()
  except BaseException as e2:q["failureObserverError"]=repr(e2);retain()
  raise
 finally:p.evaluate("()=>qaStopTypedSelect()")
 return q

def ui_action(p,selector,kind,payload=None):
 old=raw(p);w=writes(p);a=early_state(p);ids=body_ids(metric_data(p))
 if kind=="select":native_typed_select(p,selector,payload,a,ids)
 else:click(p,selector)
 b=early_state(p);assert raw(p)==expected_append(old,kind,payload) and writes(p)==w+1 and b["attempts"]==a["attempts"]+1 and body_ids(metric_data(p))==ids and original_pose_same(a["scene"],b["scene"])
 step("actual detached abstract paper action "+kind)
def observe_front_occlusion_approach(p,q,old,proof,retain):
 a=dict(name="front-occlusion-approach",documentBefore=binding(p),nativeFrameBefore=p.evaluate("qaCurrentNativeFrame()"),nativeBefore=p.evaluate("()=>structuredClone(qaPointer)"));proof["approach"]=a;retain()
 assert a["nativeBefore"]==[]
 a["driverIssueNs"]=time.monotonic_ns();retain()
 p.mouse.move(*q["point"]);a["driverReturnNs"]=time.monotonic_ns();retain()
 try:
  args=dict(x=q["point"][0],y=q["point"][1],source=q["sourceUUID"],hit=q["rows"][4]["hit"]["uuid"])
  native_ready=p.wait_for_function("""a=>{if(qaPointer.length!==1)return false;const e=qaPointer[0],r=e.ray;if(e.kind!=='pointermove'||e.trusted!==true||e.primary!==true||e.pointerType!=='mouse'||e.pointerId<0||!Number.isInteger(e.pointerId)||e.button!==-1||e.buttons!==0||e.targetInstrument!==true||e.currentDocument!==true||e.targetNode!=='CANVAS'||e.target!=='instrument'||e.x!==Math.fround(a.x)||e.y!==Math.fround(a.y)||r?.owned!==true||r.sourceUUID!==a.source||r.hit?.sourceNode!=='empty_fixed_base_center_cowl'||r.hit.uuid!==a.hit||r.hit.action!==null)return false;return structuredClone({event:e,frame:qaCurrentNativeFrame(),localObservedTime:performance.now()})}""",arg=args)
  a["ready"]=native_ready.json_value();a["readyObservedNs"]=time.monotonic_ns();retain()
  snap=p.evaluate("()=>structuredClone({native:qaPointer,frame:qaCurrentNativeFrame(),localObservedTime:performance.now()})");a.update(native=snap["native"],nativeFrameAfter=snap["frame"],localObservedTime=snap["localObservedTime"],driverObservedNs=time.monotonic_ns());retain()
  a["documentAfter"]=binding(p);a["after"]=early_state(p);retain()
  assert front_occlusion_hover_bound(a,q,old),a
 except BaseException as err:
  a["failure"]=repr(err)
  try:a["failureObservation"]=p.evaluate("()=>structuredClone({native:qaPointer,frame:qaCurrentNativeFrame(),localObservedTime:performance.now()})")
  except BaseException as inner:a["failureObservationError"]=repr(inner)
  retain();raise
 return a

def clear_front_occlusion_approach(p,proof,retain):
 c=dict(issueNs=time.monotonic_ns());proof["clear"]=c;retain()
 rec=p.evaluate("()=>{const before=structuredClone(qaPointer),frame=qaCurrentNativeFrame();qaPointer=[];return {before,after:structuredClone(qaPointer),frame,localObservedTime:performance.now()}}")
 c.update(rec,observedNs=time.monotonic_ns());retain()
 assert type(c["before"]) is list and json.dumps(c["before"],sort_keys=True)==json.dumps(proof["approach"]["native"],sort_keys=True) and type(c["after"]) is list and c["after"]==[],c

def drive_front_occlusion_pair(p,proof,retain):
 ds=[];proof["clickDrivers"]=ds
 for method,fn in (("mouse.down",p.mouse.down),("mouse.up",p.mouse.up)):
  e=dict(method=method,button="left",issueNs=time.monotonic_ns());ds.append(e);retain()
  fn(button="left");e["returnNs"]=time.monotonic_ns();retain()
 return ds[0]["issueNs"],ds[1]["returnNs"]

def source_occlusion(p):
 pose(p,"front");fix=pointer_canvas(p)
 proof={}
 def retain():save("native-front-occlusion.json",proof)
 try:
  actual_pointer_setup(p);a=early_state(p);q=projected_target(p,"opaque_external_contact_mark",[0,0,0]);proof.update(before=a,projection=q);retain();assert exact_offset_points(q["rows"],q["point"],.5)
  assert all(x["hit"]["sourceNode"]=="empty_fixed_base_center_cowl" and x["hit"]["action"] is None for x in q["rows"])
  observe_front_occlusion_approach(p,q,a,proof,retain);clear_front_occlusion_approach(p,proof,retain)
  doc=binding(p);native_before=p.evaluate("qaCurrentNativeFrame()");issue,returned=drive_front_occlusion_pair(p,proof,retain);settle(p);capture=p.evaluate("()=>({native:qaPointer,frame:qaCurrentNativeFrame()})");actual=capture["native"];native_after=capture["frame"];observed=time.monotonic_ns();end=binding(p);b=early_state(p)
  plan=dict(tiny=False,name="front-occlusion",projection=q,native=actual,documentBefore=doc,documentAfter=end,nativeFrameBefore=native_before,nativeFrameAfter=native_after,driverIssueNs=issue,driverReturnNs=returned,driverObservedNs=observed)
  roster=source_scene_roster(p);proof.update(after=b,events=actual,source=roster,plan=plan);retain();assert exact_gesture_plan(plan,True) and exact_source_projection(q,roster)
  assert front_occlusion_driver_bound(proof)
  motion=[e for e in actual if e["kind"] in ("pointerdown","pointerup")];assert [e["kind"] for e in motion]==["pointerdown","pointerup"] and type(motion[0]["pointerId"]) is int and motion[0]["pointerId"]==motion[1]["pointerId"] and [e["buttons"] for e in motion]==[1,0] and exact_writer_bracket(a,b) and all(a[k]==b[k] for k in ("raw","writes","attempts")) and all(e["trusted"] is e["primary"] is e["targetInstrument"] is True and e["targetNode"]=="CANVAS" and e["currentDocument"] is True and e["pointerType"]=="mouse" and e["ray"]["owned"] is True and e["ray"]["hit"]["sourceNode"]=="empty_fixed_base_center_cowl" and e["ray"]["hit"]["action"] is None for e in motion)
 except BaseException as err:
  proof["failure"]=repr(err);retain();raise
 finally:pointer_unfix(p,fix)
def run(browser):
 c=ctx(browser,touch=True,stored=fixtures["initial"]["raw"]);p=page_new(c,"desktop")
 check_source_start(p,"desktop");record(p,"initial","initial",False);archive_download(p,"initial");viewport(p,"desktop-initial")
 negative_native_gestures(p);native_wheel_key_guard(p);native_touch_motion(p);native_chord_pinch(p,"chord");native_chord_pinch(p,"pinch")
 source_pointer(p,"front","detached_card_select_badge",[0,0,0],"cycle",button="right")
 source_pointer(p,"front","detached_card_select_badge",[0,0,0],"cycle",button="middle")
 source_pointer(p,"front","sealed_central_cover",[0,0,0],guard_probe=True)
 source_occlusion(p);source_pointer(p,"shell","opaque_external_contact_mark",[0,0,0])
 source_pointer(p,"front","detached_card_select_badge",[0,0,0],"cycle",tiny=True);record(p,"gap","closed",False)
 ui_action(p,"#run-btn","inspect");record(p,"gap-inspected","gap-inspected",True)
 theme(p,"dark");diagram_proof(p,"gap-dark");theme(p,"light");diagram_proof(p,"gap-light")
 source_pointer(p,"display","detached_card_select_badge",[0,0,0],"cycle",tiny=True);record(p,"continuous-after-cycle",expect_capture=False)
 source_pointer(p,"donorCommon","detached_card_select_badge",[0,0,0])
 pose(p,"overview");ui_action(p,"#card-mode","select","gap");record(p,"typed-gap",expect_capture=False)
 ui_action(p,"#card-mode","select","complete");ui_action(p,"#run-btn","inspect");record(p,"typed-complete",expect_capture=True)
 ui_action(p,"#reset-btn","reset");record(p,"reset",expect_capture=False)
 import_fixture(p,"nominal")
 for t in ("dark","light"):
  theme(p,t);diagram_proof(p,"continuous-"+t)
  for n in POSES:metric(p,n,t)
 pose(p,"overview");settle(p)
 cancelProof=native_chooser_cancel(p)
 old=raw(p);w=writes(p);n="runtime-diagnostic.json";name=download(p,"#export-diagnostic",n);obj=json.loads((out/n).read_text());assert obj["schema"]=="bts.detached-series-card.runtime-diagnostic.v1" and obj["canonicalInput"]==old and obj["producer"]["userAgent"] and obj["record"]==diagnostic(p)["record"] and not any(obj["flags"].values());exports.append(dict(kind="runtime diagnostic",file=n,sha256=sha((out/n).read_bytes()),bytes=(out/n).stat().st_size,suggested=name,rawBefore=old,rawAfter=raw(p)))
 n="portable-input.json";name=download(p,"#export",n);assert (out/n).read_text()==old and raw(p)==old and writes(p)==w;exports.append(dict(kind="canonical input",file=n,sha256=sha((out/n).read_bytes()),suggested=name,rawBefore=old,rawAfter=raw(p)));save("exports.json",exports)
 remain=raw(p);w=writes(p)
 native_consent_case(p,"duplicate","fixture-nominal.json");assert raw(p)==remain and writes(p)==w
 native_consent_case(p,"cancel","fixture-shifted.json");assert raw(p)==remain and writes(p)==w
 native_consent_case(p,"escape","fixture-swapped.json");assert raw(p)==remain and writes(p)==w
 native_consent_case(p,"synthetic","fixture-nominal.json");assert not p.locator("#replacement-consent").is_visible() and writes(p)==w and raw(p)==remain
 assert cancel_followup_bound(cancelProof,consent_cases)
 for fn,b in (("invalid-extra.json",b'{"extra":true}'),("invalid-bom.json",b'\xef\xbb\xbf'+fixtures["nominal"]["raw"].encode())):
  (out/fn).write_bytes(b);upload(p,fn);message(p,"Input refused");assert raw(p)==remain and writes(p)==w and not p.locator("#replacement-consent").is_visible()
 import_fixture(p,"initial",new=True)
 for f in ("shifted","swapped","repeated","cap-inspected"):import_fixture(p,f,answer="keyboard" if f=="shifted" else True)
 import_fixture(p,"cap");assert p.locator("#run-btn").is_disabled() and p.locator("#cycle-btn").is_disabled() and p.locator("#reset-btn").is_disabled() and p.locator("#card-mode").is_disabled() and p.locator("#new-btn").is_enabled()
 import_fixture(p,"initial",new=True);import_fixture(p,"nominal")
 # Genuine browser reload, exact same saved canonical input, separate new document
 # source lifecycle and one original Blob in each actual document.
 old=raw(p);capture_blobs(p,"pre-reload");reload_action=begin_action(p,"native-reload");mark_issue(reload_action);p.reload(wait_until="domcontentloaded");end_action(reload_action,p,navigated=True);boot_ready_after_gate(p,"desktop-reload");collect_network(p,"desktop",DEPARTURE_ROUTES,"desktop-reload-network.json","real-reload",want_blob=True,ordinal=2);reload_action["postNavigation"]=binding(p);reload_action["postNavigationMonotonicNs"]=time.monotonic_ns();save("native-preactions.json",action_receipts);assert raw(p)==old and writes(p)==0;record(p,"actual-reload","nominal",True);capture_blobs(p,"post-reload")
 # Native shared actual writer + read-only theme callbacks, then actual peer
 # drift controlled after original callback queued and before own getter.
 theme_callback(p,"light" if p.locator("html").get_attribute("data-theme")=="dark" else "dark");reader_action=begin_action(p,"competing-reader-navigate");mark_issue(reader_action);reader=page_new(c,"reader");end_action(reader_action,p);reader_action["peerReturned"]=binding(reader);reader_action["peerReturnedRaw"]=codes(reader);reader_action["peerReturnedMonotonicNs"]=time.monotonic_ns();save("native-preactions.json",action_receipts);assert reader_action["peerReturnedRaw"]==reader_action["sourceAfter"] and not reader.evaluate("seriesCardInspection.writable()");record(reader,"reader","nominal",True);theme_callback(reader,"light" if reader.locator("html").get_attribute("data-theme")=="dark" else "dark",True);close_station(reader)
 other=peer(c,"shared-peer",p);stale_callback(p,other,fixtures["closed"]["raw"]);capture_blobs(p,"stale");other.close();p.close();c.close()
 # Native actual diagram and strict viewport in both themes, separate current document.
 c=ctx(browser,viewport={"width":390,"height":844},stored=fixtures["nominal"]["raw"]);p=page_new(c,"narrow");record(p,"narrow","nominal",True);viewport(p,"narrow-dark");diagram_proof(p,"narrow-dark");footer_proof(p,"narrow-dark");theme(p,"light");viewport(p,"narrow-light");diagram_proof(p,"narrow-light");footer_proof(p,"narrow-light");before320=(raw(p),writes(p),binding(p));p.set_viewport_size({"width":320,"height":844});theme(p,"dark");viewport(p,"narrow320-dark");diagram_proof(p,"narrow320-dark");footer_proof(p,"narrow320-dark");theme(p,"light");viewport(p,"narrow320-light");diagram_proof(p,"narrow320-light");footer_proof(p,"narrow320-light");after320=(raw(p),writes(p),binding(p));assert before320==after320;save("narrow320-same-document.json",dict(before=before320,after=after320));close_station(p);c.close()
 # Native context controlled genuine loss/restore, synthetic negatives, raw and
 # original mesh identity; then actual peer clear while graphics lost.
 c=ctx(browser,stored=fixtures["nominal"]["raw"]);p=page_new(c,"gl");other=peer(c,"gl-peer",p);before=metric_data(p);q=early_state(p)
 p.evaluate("""()=>{const c=document.querySelector('#instrument');for(const t of ['webglcontextlost','webglcontextrestored'])c.dispatchEvent(new Event(t,{bubbles:true,cancelable:true}))}""");settle(p);assert p.evaluate("seriesCardInspection.writable()") and raw(p)==q["raw"] and writes(p)==0
 loss(p);assert not p.evaluate("seriesCardInspection.writable()") and raw(p)==q["raw"];restore(p);assert body_ids(metric_data(p))==body_ids(before);record(p,"gl-restored","nominal",True);contexts.append(dict(name="native genuine loss/restore",before=q,after=early_state(p),events=p.evaluate("qaGL"),body=body_ids(before)));save("contexts.json",contexts);assert exact_svg_visibility(contexts[-1]["before"]["scene"],True) and exact_svg_visibility(contexts[-1]["after"]["scene"],True)
 loss(p);raw_clear(other,p);p.wait_for_function("qaStoreEvents.some(x=>x.relevant&&x.key===null&&x.trusted)");lease_free(p);a=early_state(p);passive_unknown(a["scene"],True);assert raw(p) is None and writes(p)==0;shot(p,"gl-clear-hidden-before-restore");z=unknown(p);restore(p,False);after=early_state(p);passive_unknown(after["scene"]);assert after["raw"] is None and after["writes"]==0 and not after["held"];contexts.append(dict(name="native loss plus peer clear",before=a,after=after,firstGetter=z,events=p.evaluate("qaGL")));save("contexts.json",contexts);close_station(p);other.close();c.close()
 # Native storage healthy explicit neutral refresh and stale consent refusal.
 c=ctx(browser,stored=fixtures["closed"]["raw"]);p=page_new(c,"stale-consent");other=peer(c,"stale-consent-peer",p);upload(p,"fixture-nominal.json");wait_consent(p);p.evaluate("qaSuppress=true");raw_set(other,fixtures["shifted"]["raw"],p);p.wait_for_function("qaStoreEvents.some(x=>x.suppressed&&x.relevant)");pre=early_state(p);action_call(p,"held-release:stale-consent",lambda:decide(p,True));lease_free(p);a=early_state(p);passive_unknown(a["scene"]);assert a["raw"]==fixtures["shifted"]["raw"] and a["writes"]==a["attempts"]==0 and not a["held"];assert a["draws"]==pre["draws"]+int(not a["scene"]["canvasHeld"]) and a["scene"]["sourceVisible"];shot(p,"stale-consent-before-getter");z=unknown(p,held=a["scene"]["canvasHeld"]);peers.append(dict(name="stale-consent",before=pre,after=a,firstGetter=z));save("peers.json",peers);close_station(p);other.close();c.close()
 # Exact live raw getter with actual delayed peer notification, and active read denial.
 c=ctx(browser,stored=fixtures["nominal"]["raw"]);p=page_new(c,"stale-getter");other=peer(c,"stale-getter-peer",p);p.evaluate("qaSuppress=true");pre=early_state(p);raw_set(other,fixtures["closed"]["raw"],p);p.wait_for_function("qaStoreEvents.some(x=>x.suppressed&&x.relevant)");drift=early_state(p);assert drift["scene"]["reviewVisible"] and drift["raw"]==fixtures["closed"]["raw"] and drift["draws"]==pre["draws"];retire_result,_=action_call(p,"retire:live-getter",lambda:p.evaluate("seriesCardInspection.metrics()"));assert retire_result is None;lease_free(p);a=early_state(p);passive_unknown(a["scene"],True);assert a["draws"]==drift["draws"] and a["writes"]==a["attempts"]==0 and a["raw"]==drift["raw"] and not a["held"];peers.append(dict(name="getter-before-notification",before=pre,drift=drift,after=a,firstGetter=unknown(p)));save("peers.json",peers);shot(p,"getter-stale-held");close_station(p);other.close();c.close()
 c=ctx(browser,stored=fixtures["nominal"]["raw"]);p=page_new(c,"active-denied");pre=early_state(p);p.evaluate("qaDeny=true");assert p.evaluate("seriesCardInspection.snapshot()") is None;lease_free(p);a=early_state(p);passive_unknown(a["scene"],True);assert a["raw"]==pre["raw"] and a["writes"]==a["attempts"]==0 and a["draws"]==pre["draws"];peers.append(dict(name="active-denied",before=pre,after=a,firstGetter=unknown(p)));save("peers.json",peers);close_station(p);c.close()
 # Captured native storage identity remains authoritative even if later global
 # accessor fails: trusted session-area and synthetic own events are inert;
 # genuine actual local-area event invalidates before public getter.
 c=ctx(browser,stored=fixtures["nominal"]["raw"]);p=page_new(c,"area-identities");other=peer(c,"area-identities-peer",p);_,iframe_action=action_call(p,"native-iframe-peer-insert",lambda:p.evaluate("()=>{let f=document.createElement('iframe');f.id='qa-frame';f.src='/qa-peer.html';document.body.append(f)}"));p.locator("#qa-frame").wait_for();p.wait_for_function("document.querySelector('#qa-frame').contentDocument?.title==='QA independent origin peer'");frame_receipt=collect_network(p,"area-identities",{"/qa-peer.html":"document"},"area-identities-frame-network.json","native-session-frame",peer_only=True);iframe_action["peerReturned"]=binding(p,frame_receipt["documentKey"]);iframe_action["peerReturnedRaw"]=codes(p);iframe_action["peerReturnedMonotonicNs"]=time.monotonic_ns();save("native-preactions.json",action_receipts)
 p.evaluate("qaDenyAccessor=true");before=early_state(p);denials=p.evaluate("qaDenialReads");action_call(p,"peer-session-area",lambda:p.frame_locator("#qa-frame").locator("body").evaluate("(_e,k)=>qaNativeSession.setItem(k,'session-only')",key),p,frame_receipt["documentKey"]);p.wait_for_function("qaStoreEvents.some(x=>x.trusted&&x.area==='session')");p.evaluate("k=>window.dispatchEvent(new StorageEvent('storage',{key:k,storageArea:qaNativeLocal,newValue:'synthetic'}))",key);settle(p);inert=early_state(p);assert inert["raw"]==before["raw"] and inert["scene"]["reviewVisible"] and inert["held"]==before["held"] and p.evaluate("qaDenialReads")==denials and not any(x["relevant"] for x in inert["events"])
 raw_set(other,fixtures["closed"]["raw"],p);p.wait_for_function("qaStoreEvents.some(x=>x.trusted&&x.relevant&&x.area==='local')");lease_free(p);a=early_state(p);passive_unknown(a["scene"]);assert a["raw"]==fixtures["closed"]["raw"] and a["writes"]==a["attempts"]==0 and not a["held"] and p.evaluate("qaDenialReads")==denials;assert a["draws"]==inert["draws"]+int(not a["scene"]["canvasHeld"]) and a["scene"]["sourceVisible"];shot(p,"captured-area-before-getter");peers.append(dict(name="captured-area",before=before,inert=inert,after=a,firstGetter=unknown(p,held=a["scene"]["canvasHeld"]),denials=denials));save("peers.json",peers);capture_blobs(p,"captured-area");other.close();p.close();c.close()
 # Native selected file read held while actual peer changes record. A stale
 # validated token never presents replacement consent or writes current bytes.
 c=ctx(browser,stored=fixtures["closed"]["raw"],file_hold=True);p=page_new(c,"stale-file");other=peer(c,"stale-file-peer",p);upload(p,"fixture-nominal.json");p.wait_for_function("qaFileWaiting===1&&typeof qaFileResume==='function'");p.evaluate("qaSuppress=true");before=early_state(p);raw_set(other,fixtures["shifted"]["raw"],p);p.wait_for_function("qaStoreEvents.some(x=>x.suppressed&&x.relevant)");release_gate(p,"file","qaFileResume()");lease_free(p);a=early_state(p);passive_unknown(a["scene"]);assert a["raw"]==fixtures["shifted"]["raw"] and a["writes"]==a["attempts"]==0 and not p.locator("#replacement-consent").is_visible();peers.append(dict(name="stale-file",before=before,after=a,firstGetter=unknown(p,held=a["scene"]["canvasHeld"])));save("peers.json",peers);close_station(p);other.close();c.close()
 # Quota failure cannot fabricate new input or source paint.
 c=ctx(browser,stored=fixtures["nominal"]["raw"]);p=page_new(c,"quota");p.evaluate("qaQuota=true");p.locator("#cycle-btn").click();lease_free(p);a=early_state(p);passive_unknown(a["scene"],True);assert a["raw"]==fixtures["nominal"]["raw"] and a["writes"]==0 and a["attempts"]==1;shot(p,"quota-before-getter");peers.append(dict(name="quota-refusal",after=a,firstGetter=unknown(p)));save("peers.json",peers);close_station(p);c.close()
 # Actual corrupt UTF16 exact code units without sending surrogate strings
 # through the driver; deliberate verified native chooser repair.
 c=ctx(browser);other=peer(c,"corrupt-seed");units=[98,97,100,0xd800,0,0xdc00,0xffff];_,seed_action=action_call(other,"peer-seed-malformed",lambda:other.evaluate("([k,u])=>qaExternalSet(k,String.fromCharCode(...u))",[key,units]));assert codes(other)==units and seed_action["sourceAfter"]==units
 p=page_new(c,"corrupt",ready=False);p.wait_for_function("typeof seriesCardInspection==='object'&&seriesCardInspection.canRepair()");p.evaluate("document.fonts.ready");ensure_station_network(p,"corrupt");assert codes(p)==units and p.evaluate("seriesCardInspection.canExport()");n="damaged.utf16le.bin";download(p,"#export",n);assert (out/n).read_bytes()==struct.pack("<"+"H"*len(units),*units);files.append(dict(name="malformed-numeric-units",units=units,file=n,bytes=(out/n).stat().st_size,sha256=sha((out/n).read_bytes())));save("native-files.json",files)
 import_fixture(p,"nominal",kind="repair");assert raw(p)==fixtures["nominal"]["raw"];close_station(p);other.close();c.close()
 # Exact initial native storage denial: source assets never requested, no
 # source digest/Blob/renderer/lease, even when a prior saved raw exists.
 noSource={k:v for k,v in DEPARTURE_ROUTES.items() if v!="fetch"}
 for label,options in (("denied-read",{"deny":True}),("denied-accessor",{"deny_accessor":True})):
  c=ctx(browser,stored=fixtures["nominal"]["raw"],**options);p=page_new(c,label,ready=False);p.wait_for_function("document.querySelector('#authority').textContent.includes('Storage read refused before startup')");p.evaluate("document.fonts.ready");ensure_station_network(p,label,expected=noSource,want_blob=False);a=early_state(p)
  assert a["raw"]==fixtures["nominal"]["raw"] and a["sourceAttempts"]==[] and a["sourceFetches"]==0 and a["blobs"]==a["draws"]==a["writes"]==a["attempts"]==0 and a["controller"]=="undefined" and not a["held"] and a["canvas"]=="held" and a["reads"]==(1 if label=="denied-read" else 0)
  stacks=p.evaluate("qaDeniedAccessorStacks");assert (any("/equipment-prototypes/11-10/current/app.mjs" in z for z in stacks) if label=="denied-accessor" else stacks==[]);a["deniedAccessorStacks"]=stacks;capture_blobs(p,"denied");peers.append(dict(name=label,after=a));save("peers.json",peers);shot(p,label);p.close();c.close()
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
 c=ctx(browser,stored=fixtures["nominal"]["raw"],source_hold=True);p=page_new(c,"early-no-notify",ready=False);p.wait_for_function("qaSourceWait");ensure_station_network(p,"early-no-notify",want_blob=False);other=peer(c,"early-no-notify-peer",p);before=early_state(p);p.evaluate("qaSuppress=true");raw_set(other,fixtures["closed"]["raw"],p);p.wait_for_function("qaStoreEvents.some(x=>x.suppressed&&x.relevant)");release_gate(p,"source","qaSourceResume()");p.wait_for_function("document.querySelector('#authority').textContent.includes('Exact saved paper-card input changed before startup')");p.wait_for_function("qaSourceBody.returned");a=early_state(p);assert held_body_valid(a["body"],"retired") and a["blobs"]==a["draws"]==a["writes"]==a["attempts"]==0 and a["controller"]=="undefined" and a["raw"]==fixtures["closed"]["raw"] and not a["held"];raw_set(other,fixtures["nominal"]["raw"],p);settle(p);z=early_state(p);assert z["controller"]=="undefined" and z["draws"]==z["writes"]==0 and z["raw"]==fixtures["nominal"]["raw"] and z["canvas"]=="held";peers.append(dict(name="early-no-notify",before=before,after=a,reverted=z));save("peers.json",peers);capture_blobs(p,"silent-drift");other.close();p.close();c.close()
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
   x,y=sorted(items,key=lambda z:z["completedMonotonicNs"]);assert not x["wantBlob"] and y["wantBlob"] and x["gate"]=="same-native-body-before-release" and y["gate"]=="same-native-body-complete" and len(x["requestIds"])==26 and len(y["requestIds"])==27 and set(x["requestIds"])<set(y["requestIds"])==actual and len(set(y["requestIds"])-set(x["requestIds"]))==1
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
 expected_raw=["initial","gap","gap-inspected","continuous-after-cycle","typed-gap","typed-complete","reset",*[f"replacement-{i}" for i in range(1,10)],"actual-reload","reader","narrow","gl-restored","replacement-10","poison-second","held-positive"]
 assert [v["name"] for v in raw_rows]==expected_raw
 assert [(v["name"],v["card"],v["theme"]) for v in metrics_rows]==[(n,"nominal",t) for t in ("dark","light") for n in POSES]
 expected=[("front","detached_card_select_badge","right"),("front","detached_card_select_badge","middle"),("front","sealed_central_cover","left"),("shell","opaque_external_contact_mark","left"),("front","detached_card_select_badge","left"),("display","detached_card_select_badge","left"),("donorCommon","detached_card_select_badge","left")]
 assert [(v["pose"],v["node"],v["button"]) for v in pointers]==expected
 assert [v["name"] for v in motions]==["drag-return","resize-ABA","view-reset","lost-capture","mouse-pen"]
 assert [x["name"] for x in replacements]==["nominal","initial","shifted","swapped","repeated","cap-inspected","cap","initial","nominal","nominal"]
 assert [x["name"] for x in charts]==["gap-dark","gap-light","continuous-dark","continuous-light","narrow-dark","narrow-light","narrow320-dark","narrow320-light"] and len(contexts)==2 and len(layouts)==5
 assert [v["name"] for v in screen_headings]==["narrow-dark","narrow-light","narrow320-dark","narrow320-light"]
 assert exact_capture_phases(json.loads((out/"native-capture-phases.json").read_text()))
 assert all(exact_chord_or_pinch(json.loads((out/("native-"+n+"-ABA.json")).read_text())) for n in ("chord","pinch"))
 names={"desktop-initial","shared-stale-before-getter","gl-clear-hidden-before-restore","stale-consent-before-getter","getter-stale-held","captured-area-before-getter","quota-before-getter","denied-read","denied-accessor","narrow-dark","narrow-light","narrow320-dark","narrow320-light",*["early-"+g+"-"+k for g in ("source","font") for k in ("B-A","clear-A","remove-A")],*[t+"-metric-"+n for t in ("dark","light") for n in POSES],*[q["name"]+"-diagram" for q in charts]}
 assert len(screens)==len(names)==47 and {v["name"] for v in screens}==names
 assert len(files)==18 and len({v["uniquePath"] for v in files if "uniquePath" in v})==17 and [v["name"] for v in consent_cases]==["duplicate","cancel","escape","synthetic"]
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
  q=[(v["page"],v["record"]["requestId"]) for v in cdp_events if v["event"]==event];actual_extra=set()
  for n in cdp_receipts:
   d=json.loads((out/n["name"]).read_text());m=d.get("module")
   if m and m.get("networkObserved"):
    net=m["network"];flag=net["extras"]["hasExtraInfo"];assert type(flag) is bool
    if flag:actual_extra.add((n["label"],net["cdpRequestId"]))
  assert len(q)==len(set(q)) and set(q)==expected_http|expected_icon|actual_extra
 claimed={v["serverReceipt"]["httpOrdinal"] for v in cdp_http_bodies.values()}|{v["serverReceipt"]["httpOrdinal"] for v in cdp_icons.values()}
 # Only exact direct native Orbit BOM raw counterpart requests, each explicitly
 # retained with a receipt; they are not fabricated browser lifecycle.
 extra=[v for v in http_rows if v["httpOrdinal"] not in claimed];assert all(v["url"]==base+ORBIT and v["qaCounterpart"]=="orbit-native-representation" and v["bodySHA"]==ORBIT_RAW[1] and v["contentLength"]==ORBIT_RAW[0] for v in extra),extra
 assert len(extra)==int(direct_orbit_cache is not None) and len(claimed)==len(expected_http)+len(expected_icon)
 save("native-final-roster.json",dict(http=sorted(expected_http),icons=sorted(expected_icon),blobNetwork=sorted(expected_blob),serverClaimed=sorted(claimed),serverExactOrbitCounterparts=extra,pwIDs=sorted(pw_body_cache),complete=True))
save("pageerror-source.json",dict(entry=entry,source={n:sha((dist/("equipment-prototypes/11-10/current/"+n)).read_bytes()) for n in ("index.html","app.mjs","session.mjs","rig.mjs","state.mjs","consent.mjs","diagram.mjs")},scope="exact standard-published candidate bytes; page errors separately passive"))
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
 assert all(x["complete"] for x in network_receipts) and all(x["complete"] for x in cdp_receipts) and len(cdp_receipts)==len(network_receipts)==52 and len(peers)==17 and len(theme_proofs)==3 and len(theme_positions)==2
 # Every actual browser request belongs to at least one retained exact native
 # response body receipt; pair-held original source receipts are not re-fetches.
 covered=set()
 for q in network_receipts:
  body=json.loads((out/q["name"]).read_text());assert body["complete"];covered.update(body["requestIds"])
 assert covered=={x["requestId"] for x in requests}==set(pw_body_cache)
 assert cdp_icon_roster(cdp_events,http_rows,cdp_icons,base)
 save("cdp-auto-icons.json",[dict(page=k[0],**v) for k,v in cdp_icons.items()])
 named=[json.loads((out/q["name"]).read_text()) for q in cdp_receipts];roster=cdp_module_roster(cdp_events,named,blob_pages);save("cdp-module-roster.json",roster);assert len(roster["actualScriptParsed"])==20
 assert all(len(q["bitmaps"])<=1 and (not q["bitmaps"] or exact_bitmap(q["bitmaps"])) for q in blob_pages)
 assert all(len(q["module"])<=1 for q in blob_pages) and all(x["sha256"]==SOLVER_SHA and x["bytes"]==SOLVER_BYTES and x["url"] in q["revokes"] for q in blob_pages for x in q["module"])
 final_transport_roster();material_complete=True;save("visual-failures.json",visual_failures);assert not visual_failures,("Strict final visual-only gate",visual_failures);passed=True
except Exception as error:
 save("failure.json",dict(type=type(error).__name__,message=str(error),traceback=traceback.format_exc(),lastRecordedStep=events[-1]["step"] if events else None));raise
finally:
 for n,v in (("events",events),("screens",screens),("errors",errors),("requests",requests),("console",console),("dialogs",dialogs),("metrics",metrics_rows),("pointers",pointers),("motions",motions),("browser-raw-rows",raw_rows),("native-files",files),("replacements",replacements),("contexts",contexts),("startup",startup),("peers",peers),("layouts",layouts),("charts",charts),("theme-proof",theme_proofs),("blob-pages",blob_pages),("visual-failures",visual_failures),("request-lifecycle",network_events),("departures",departures),("network-receipts",network_receipts),("cdp-receipts",cdp_receipts),("exports",exports),("footers",screen_headings),("native-documents",native_documents),("native-navigations",native_navigations),("native-preactions",action_receipts),("server-http",http_rows),("server-starts",http_starts),("server-fixtures",fixture_receipts),("server-fixture-epochs",fixture_epochs),("pw-native-once",list(pw_body_cache.values())),("cdp-http-bodies",[dict(page=k[0],**v) for k,v in cdp_http_bodies.items()]),("cdp-events",cdp_events)):save(n+".json",v)
 save("summary.json",dict(passQA=passed,materialComplete=material_complete,visualFailures=len(visual_failures),departureCases=sum(x["complete"] for x in departures),requestLifecycleEvents=len(network_events),pendingRequestIds=[r["requestId"] for r in requests if not any(x["kind"] in ("browser-requestfinished","browser-requestfailed") for x in request_group(r["requestId"]))],scope="Actual standard published nominal unbuilt enclosure and separate abstract paper illustration only; no actual specimen, fluid, physiological response, wiring, recording, measurement, physical clearance, device operation, Palace/Quest or formal integration.",events=len(events),screens=len(screens),metrics=len(metrics_rows),pointers=len(pointers),motions=len(motions),nativeFiles=len(files),replacements=len(replacements),contexts=len(contexts),peers=len(peers),layouts=len(layouts),charts=len(charts),rawRows=len(raw_rows),themeProofs=len(theme_proofs),blobPages=len(blob_pages),networkReceipts=len(network_receipts),cdpReceipts=len(cdp_receipts),cdpEventCount=len(cdp_events),autoFaviconReceipts=len(cdp_icons),errors=errors,dialogs=dialogs,consoleTypes=sorted({x["type"] for x in console}),consoleCount=len(console),browser=browser_version,flags=FLAGS));srv.shutdown()
