"""One real headful Chromium run of standard-built dist; dormant NE-1000 source and separate dry geometry only."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread,Lock
from urllib.parse import urlsplit
import argparse,json,math,hashlib,traceback,struct,time
from PIL import Image,ImageStat,ImageDraw
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser();P.add_argument("--chrome",required=True);P.add_argument("--public",required=True);P.add_argument("--out",required=True);args=P.parse_args()
out=Path(args.out);out.mkdir(parents=True,exist_ok=True);dist=Path(args.public).resolve();key="bts.instrument.06-09.current.v1";entry="/equipment-prototypes/06-09/current/index.html";lock=Lock()
FLAGS=["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--force-device-scale-factor=1"]
def sha(b):return hashlib.sha256(b).hexdigest()
def hs(s):return sha(s.encode()) if s is not None else None
def save(n,o):(out/n).write_text(json.dumps(o,indent=2,ensure_ascii=True,allow_nan=False)+"\n")
def prov(o):
 with lock,(out/"responses.jsonl").open("a") as f:f.write(json.dumps(o,ensure_ascii=True,allow_nan=False)+"\n")
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  if self.path=="/qa-peer.html":
   b=b"<!doctype html><title>QA independent origin peer</title>";self.send_response(200);self.send_header("Content-Type","text/html");self.send_header("Content-Length",str(len(b)));self.end_headers();self.wfile.write(b);return
  return super().do_GET()
 def log_request(self,code="-",size="-"):prov(dict(kind="http",url="http://"+str(self.headers.get("Host"))+self.path,method=self.command,status=int(code) if str(code).isdigit() else str(code)))
srv=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(dist)));Thread(target=srv.serve_forever,daemon=True).start();base=f"http://127.0.0.1:{srv.server_port}";url=base+entry
blob_pages=[];page_labels={};events=[];screens=[];crops=[];errors=[];requests=[];console=[];dialogs=[];metrics_rows=[];pointers=[];motions=[];raw_rows=[];files=[];replacements=[];contexts=[];startup=[];peers=[];layouts=[];charts=[];exports=[];science=[];theme_proofs=[];screen_headings=[]
def step(title,**v):
 events.append(dict(step=title,**v));save("events.json",events);print(title,flush=True)
def snapshot(p):return p.evaluate("neInspection.snapshot()")
def state(p):return snapshot(p)["state"]
def raw(p):return p.evaluate("k=>qaPeek(k)",key)
def codes(p):return p.evaluate("k=>{const s=qaPeek(k);return s===null?null:Array.from({length:s.length},(_,i)=>s.charCodeAt(i))}",key)
def counts(p):return p.evaluate("()=>({reads:qaReads,writes:qaWrites,attempts:qaAttempts})")
def writes(p):return counts(p)["writes"]
def metric_data(p):return p.evaluate("neInspection.metrics()")
def wait(p):p.wait_for_function("window.neInspection!==undefined&&!neInspection.busy()",timeout=30000)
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
const K='bts.instrument.06-09.current.v1',area=localStorage,sessionArea=sessionStorage,get=Storage.prototype.getItem,set=Storage.prototype.setItem,clear=Storage.prototype.clear;
window.qaNativeLocal=area;window.qaNativeSession=sessionArea;window.qaDenyAccessor=false;window.qaDenialReads=0;
const ld=Object.getOwnPropertyDescriptor(window,'localStorage');Object.defineProperty(window,'localStorage',{configurable:true,get(){if(qaDenyAccessor){qaDenialReads++;throw Error('test-only accessor denial')}return area}});
window.qaReads=0;window.qaWrites=0;window.qaAttempts=0;window.qaDeny=DENY;window.qaQuota=false;window.qaSuppress=false;window.qaStoreEvents=[];window.qaGL=[];window.qaBlobs=[];
window.qaPeek=k=>get.call(area,k);window.qaExternalSet=(k,v)=>set.call(area,k,v);window.qaExternalClear=()=>clear.call(area);
Storage.prototype.getItem=function(k){if(this===area&&k===K){qaReads++;if(qaDeny)throw Error('test-only read denial')}return get.call(this,k)};
Storage.prototype.setItem=function(k,v){if(this===area&&k===K){qaAttempts++;if(qaQuota)throw new DOMException('test-only quota','QuotaExceededError');const q=set.call(this,k,v);qaWrites++;return q}return set.call(this,k,v)};
window.addEventListener('storage',e=>{const relevant=e.isTrusted&&e.storageArea===area&&(e.key===K||e.key===null);qaStoreEvents.push({key:e.key,trusted:e.isTrusted,relevant,area:e.storageArea===area?"local":e.storageArea===sessionArea?"session":"other",clear:e.newValue===null,suppressed:relevant&&qaSuppress,oldValue:e.oldValue,newValue:e.newValue});if(relevant&&qaSuppress)e.stopImmediatePropagation()},true);
for(const type of ['webglcontextlost','webglcontextrestored'])document.addEventListener(type,e=>{if(e.target.id==='instrument')qaGL.push({type,trusted:e.isTrusted,lost:e.target.getContext('webgl2').isContextLost()})},true);
const nativeCreate=URL.createObjectURL.bind(URL),nativeRevoke=URL.revokeObjectURL.bind(URL);window.qaRevokes=[];window.qaAllBlobs=[];URL.createObjectURL=blob=>{const u=nativeCreate(blob);qaAllBlobs.push({url:u,type:blob.type,bytes:blob.size});if(blob.type==='text/javascript'){const row={url:u,bytes:blob.size,type:blob.type,sha256:null};qaBlobs.push(row);blob.arrayBuffer().then(b=>crypto.subtle.digest('SHA-256',b)).then(v=>row.sha256=[...new Uint8Array(v)].map(n=>n.toString(16).padStart(2,'0')).join(''))}return u};URL.revokeObjectURL=u=>{qaRevokes.push(u);return nativeRevoke(u)};
let viewer;const observed=new WeakSet(),SOURCE='Original_NE1000_metric_source';
window.qaMotionTrack=false;window.qaMotionFrames=[];window.qaLowFps=false;window.qaFrame=null;window.qaRenderSeq=0;window.qaTrack=false;window.qaUnderlying=[];window.qaBoundary=[];window.qaCallback=[];window.qaCBID=0;window.qaActiveCB=null;window.qaRenderer=null;window.qaHoldShared=false;window.qaSharedResume=null;
const visible=o=>{if(!o)return false;for(;o;o=o.parent)if(!o.visible)return false;return true};
function passive(scene,camera){const root=scene.getObjectByName(SOURCE),math=scene.getObjectByName('Authored_detached_dry_volume_geometry'),c=document.querySelector('#instrument'),id=x=>document.querySelector(x);
 const disk=math?.getObjectByName('Authored_same_solid_datum_disk'),reader=root?.getObjectByName('DETACHED_DIMENSION_CARD'),body=root?.getObjectByName('NE1000_DORMANT_CHASSIS');
 const labels=scene.children.filter(x=>x.name.startsWith('Authored_')).map(x=>({name:x.name,uuid:x.uuid,visible:visible(x)}));
 return {sceneUUID:scene.uuid,cameraUUID:camera.uuid,sourceUUID:root?.uuid??null,mathUUID:math?.uuid??null,diskUUID:disk?.uuid??null,sourceVisible:visible(root),bodyVisible:visible(body),mathVisible:visible(math),diskVisible:visible(disk),readerVisible:visible(reader),labels,canvasVisible:getComputedStyle(c).visibility==='visible'&&c.dataset.unrecoveredGraphics!=='held',canvasHeld:c.dataset.unrecoveredGraphics==='held',identity:id('#fixture').textContent,custody:id('#position').textContent,card:id('#mark').textContent,geometry:id('#geometry-chart').textContent,cardChart:id('#card-chart').textContent,rawExportDisabled:id('#export').disabled,resultExportDisabled:id('#export-geometry').disabled,cardExportDisabled:id('#export-card').disabled,journalRows:id('#journal').children.length}
}
window.qaPassive=()=>qaFrame?passive(qaFrame.scene,qaFrame.camera):null;
Object.defineProperty(window,'BTSViewer',{configurable:true,get:()=>viewer,set(value){if(!value?.attach){viewer=value;return}viewer=Object.freeze({...value,attach(renderer){const r=value.attach(renderer);if(r.domElement?.id==='instrument'&&!observed.has(r)){observed.add(r);qaRenderer=r;const attached=r.render.bind(r);r.render=(scene,camera)=>{const pre=qaTrack?{callbackId:qaActiveCB,raw:get.call(area,K),...passive(scene,camera)}:null;const result=attached(scene,camera);qaFrame={scene,camera,sequence:++qaRenderSeq};if(qaMotionTrack){const pos=n=>scene.getObjectByName(n)?.position.toArray()??null;qaMotionFrames.push({seq:qaRenderSeq,time:performance.now(),disk:pos('Authored_same_solid_datum_disk'),key:pos('Authored_advance_geometry_key'),sourceKeys:Object.fromEntries(['A','B','C'].map(k=>[k,{key:pos('READ_'+k),tag:pos('TAG_READ_'+k)}]))})}if(pre)qaUnderlying.push({...pre,sequence:qaRenderSeq});return result}}return r}})}});
window.qaInstallBoundary=()=>{const r=qaRenderer,f=qaFrame,station=r?.render;if(!r||!f||r.domElement!==document.querySelector('#instrument')||typeof station!=='function')throw Error('Actual attached renderer absent');const guard=Function.prototype.toString.call(station);if(!guard.includes('if(active)return false')||!guard.includes('permit()!==true')||!guard.includes('attached(...args)'))throw Error('Actual final station guard missing');
 const capture=(scene,camera)=>({sequence:qaRenderSeq,raw:get.call(area,K),reads:qaReads,writes:qaWrites,sameScene:scene===qaFrame?.scene,sameCamera:camera===qaFrame?.camera,...passive(scene,camera)});
 r.render=function(scene,camera){if(!qaTrack)return station.call(this,scene,camera);const w={callbackId:qaActiveCB,receiver:this===r,before:capture(scene,camera),returned:null,thrown:null};try{const x=station.call(this,scene,camera);w.returned=x??null;return x}catch(e){w.thrown=String(e);throw e}finally{w.after=capture(scene,camera);qaBoundary.push(w)}};
 return {guard,attached:r.domElement.hasAttribute('data-bts-3d'),sequence:f.sequence,...passive(f.scene,f.camera)}
};
const nativeFetch=fetch.bind(window);window.qaSourceWait=false;window.qaSourceResume=null;window.qaSourceFetches=0;
if(HOLD_SOURCE||POISON)window.fetch=async(...a)=>{const r=await nativeFetch(...a);if(String(a[0]).endsWith('/equipment/06-09/card.mjs')){qaSourceFetches++;if(POISON)return new Response('throw Error("test-only returned source poison")',{status:200});qaSourceWait=true;await new Promise(resolve=>qaSourceResume=resolve)}return r};
const nativeFontGetter=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(document.fonts),"ready").get;window.qaFontWait=false;window.qaFontReleased=false;
if(HOLD_FONT){let done;const gate=new Promise(r=>done=r);Object.defineProperty(document.fonts,'ready',{configurable:true,get(){qaFontWait=true;return Promise.all([nativeFontGetter.call(document.fonts),gate]).then(x=>x[0])}});window.qaFontRelease=()=>{qaFontReleased=true;done()}}
const lockRequest=navigator.locks.request.bind(navigator.locks);window.qaNativeLockRequest=lockRequest;window.qaLockEntered=0;window.qaLockPassed=0;window.qaLockResume=null;
if(HOLD_LOCK)navigator.locks.request=(name,opts,fn)=>lockRequest(name,opts,async l=>{if(name===K){qaLockEntered++;await new Promise(r=>qaLockResume=r);qaLockPassed++}return fn(l)});
const nativeFile=File.prototype.arrayBuffer;window.qaFileWaiting=0;window.qaFileResume=null;
if(HOLD_FILE)File.prototype.arrayBuffer=function(){const bytes=nativeFile.call(this);qaFileWaiting++;return bytes.then(b=>new Promise(r=>qaFileResume=()=>r(b)))};
window.qaLife=[];window.addEventListener('pagehide',e=>{qaLife.push({type:'pagehide',trusted:e.isTrusted,correct:e.target===window||e.target===document,persisted:e.persisted})},true);
const nativeRAF=requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>{const source=Function.prototype.toString.call(fn);const shared=qaTrack&&source.includes('renderer.render(...last)')&&source.includes('canvas.isConnected')&&source.includes('getScissorTest'),w=shared?{id:++qaCBID,source,scheduledSequence:qaRenderSeq,ran:false,held:false}:null;if(w)qaCallback.push(w);
 const run=t=>{const prior=qaActiveCB;if(w){w.ran=true;w.sequenceBefore=qaRenderSeq;w.rawBefore=get.call(area,K);qaActiveCB=w.id}try{return fn(t)}finally{if(w){w.sequenceAfter=qaRenderSeq;w.rawAfter=get.call(area,K);qaActiveCB=prior}}};
 if(qaLowFps&&source.includes('function orderedTick'))return nativeRAF(t=>setTimeout(()=>nativeRAF(run),200));return nativeRAF(t=>{if(w&&qaHoldShared){w.held=true;w.heldTime=t;qaSharedResume=()=>{qaHoldShared=false;qaSharedResume=null;nativeRAF(run)};return}return run(t)})
};
window.qaResetTheme=()=>{qaTrack=true;qaUnderlying=[];qaBoundary=[];qaCallback=[];qaSharedResume=null};
})()"""
def ctx(browser,viewport=None,deny=False,stored=None,font=False,lock_hold=False,file_hold=False,source_hold=False,poison=False):
 opts={} if stored is None else {"storage_state":{"cookies":[],"origins":[{"origin":base,"localStorage":[{"name":key,"value":stored}]}]}}
 c=browser.new_context(viewport=viewport or {"width":1440,"height":1080},device_scale_factor=1,color_scheme="dark",accept_downloads=True,**opts)
 script=INIT.replace("DENY","true" if deny else "false").replace("HOLD_FONT","true" if font else "false").replace("HOLD_LOCK","true" if lock_hold else "false").replace("HOLD_FILE","true" if file_hold else "false").replace("HOLD_SOURCE","true" if source_hold else "false").replace("POISON","true" if poison else "false");c.add_init_script(script)
 return c
def page_new(c,label,ready=True,route=None,native_blob=None):
 p=c.new_page();page_labels[p]=label
 def page_error(e):
  # Passive Playwright error receipt: no browser evaluation, no product getter,
  # no event suppression. Retain absent stack/name as null rather than inventing.
  q=dict(page=label,text=str(e),name=getattr(e,"name",None),message=getattr(e,"message",None),stack=getattr(e,"stack",None),url=p.url,receivedUnixNs=time.time_ns(),receivedMonotonicNs=time.monotonic_ns(),lastRecordedStep=events[-1]["step"] if events else None,sourceReceipt="pageerror-source.json")
  errors.append(q);save("errors.json",errors);prov(dict(kind="pageerror",**q))
 p.on("pageerror",page_error);p.on("request",lambda r:requests.append(dict(page=label,url=r.url,resourceType=r.resource_type)))
 p.on("response",lambda r:prov(dict(kind="browser-response",page=label,url=r.url,status=r.status,method=r.request.method,resourceType=r.request.resource_type)))
 p.on("requestfailed",lambda r:prov(dict(kind="browser-requestfailed",page=label,url=r.url,failure=r.failure,resourceType=r.resource_type)))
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
 p.locator("#instrument").scroll_into_view_if_needed();q=p.evaluate("""([n,v])=>{const c=document.querySelector('#instrument'),point=neInspection.project(n,v),r=c.getBoundingClientRect(),[x,y]=point;return {point:[x,y],depth:point[2],ndc:[2*(x-r.x)/r.width-1,1-2*(y-r.y)/r.height],inner:[innerWidth,innerHeight],owned:document.elementFromPoint(x,y)===c}}""",[n,v]);assert q["owned"] and all(abs(v)<1 for v in q["ndc"]) and abs(q["depth"])<1 and all(0<v<q["inner"][i] for i,v in enumerate(q["point"])),q;return q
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
 path=(out/n).resolve();b=path.read_bytes();w=writes(p);id="session-file";button={"json":"#import-btn","repair":"#repair-btn"}[kind];prior=codes(p)
 p.evaluate("""([k,id])=>{window.qaFiles=[];for(const type of ['input','change'])document.addEventListener(type,function listener(e){if(e.target.id!==id)return;document.removeEventListener(type,listener,true);const f=[...(e.target.files??[])],s=qaPeek(k),q={type,trusted:e.isTrusted,target:e.target.id,codes:s===null?null:Array.from({length:s.length},(_,i)=>s.charCodeAt(i)),writes:qaWrites,files:f.map(x=>({name:x.name,size:x.size,type:x.type,sha256:null,error:null}))};qaFiles.push(q);f.forEach((x,i)=>Blob.prototype.arrayBuffer.call(x).then(v=>crypto.subtle.digest('SHA-256',v)).then(v=>q.files[i].sha256=[...new Uint8Array(v)].map(z=>z.toString(16).padStart(2,'0')).join(''),err=>q.files[i].error=String(err)))},true)}""",[key,id])
 with p.expect_file_chooser(timeout=15000) as chooser:p.locator(button).click()
 if synthetic:chooser.value.set_files(dict(name=path.name,mimeType="application/json",buffer=b))
 else:chooser.value.set_files(str(path))
 p.wait_for_function("qaFiles.length===2&&qaFiles.every(x=>x.files.every(f=>f.sha256||f.error))",timeout=15000);rows=p.evaluate("qaFiles");q=dict(name=n,kind=kind,synthetic=synthetic,events=rows,fileSHA=sha(b),bytes=len(b));files.append(q);save("native-files.json",files)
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
 q=p.evaluate("()=>({module:qaBlobs,all:qaAllBlobs,revokes:qaRevokes})");q.update(page=page_labels[p],tag=tag,url=p.url)
 blob_pages.append(q);save("blob-pages.json",blob_pages)
def close_page(p):
 if p in page_labels and p.url==url:capture_blobs(p,"close")
 p.close()
def peer(c):
 p=c.new_page();p.goto(base+"/qa-peer.html");return p
def raw_set(p,v):p.evaluate("([k,v])=>{qaExternalSet(k,v)}",[key,v]);assert raw(p)==v
def settle(p):p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
def record(p,n,fixture=None):
 e=snapshot(p);r=raw(p);actual=p.evaluate("()=>({card:neInspection.card(),geometry:neInspection.geometry()})")
 assert e is not None and r is not None and e==json.loads(r)
 row=dict(name=n,raw=r,derived=actual)
 if fixture:assert r==fixtures[fixture]["raw"] and actual==fixtures[fixture]["derived"],row
 g=actual["geometry"];s=e["state"];d=s["boreUm"];l=s["lengthUm"];t=s["travelUm"]
 for k,v in (("initial",d*d*l),("swept",d*d*t),("remaining",d*d*(l-t))):
  q=g[k];assert q["numerator"]==str(v) and q["denominator"]=="4000000000" and math.isclose(q["mm3"],v*math.pi/4000000000,rel_tol=2e-15,abs_tol=1e-12)
 assert int(g["swept"]["numerator"])+int(g["remaining"]["numerator"])==int(g["initial"]["numerator"]) and g["travelUm"]==t and g["remainingUm"]==l-t
 assert all(g["flags"][k] is False for k in ("actualPumpOperation","actualFluid","delivery","calibration","medical","realPressure","realFlow","deviceCompatibility","physicalContact","qualified","crossStation"))
 raw_rows.append(row);save("browser-raw-rows.json",raw_rows);step("canonical actual "+n,rawSHA=hs(r),travelUm=t)
 return row
def source_click(p,n,v,expected,changed,op=None):
 b=metric_data(p);old=raw(p);w=writes(p);q=fit_point(p,n,v)
 p.evaluate("""()=>{window.qaPointer=[];for(const kind of ['pointerdown','pointerup'])document.addEventListener(kind,function h(e){document.removeEventListener(kind,h,true);qaPointer.push({kind,trusted:e.isTrusted,x:e.clientX,y:e.clientY,target:e.target.id})},true)}""")
 p.evaluate("()=>{qaMotionFrames=[];qaMotionTrack=true}");p.mouse.click(*q["point"]);wait(p);settle(p)
 hit=p.evaluate("neInspection.hit()");actual=p.evaluate("qaPointer");a=metric_data(p)
 rr=dict(name=n,expected=expected,projected=q,actual=actual,hit=hit,rawBefore=old,rawAfter=raw(p),writesBefore=w,writesAfter=writes(p),diskUUIDBefore=b["witness"]["disk"]["uuid"],diskUUIDAfter=a["witness"]["disk"]["uuid"]);pointers.append(rr);save("pointers.json",pointers)
 assert len(actual)==2 and all(k["trusted"] and k["target"]=="instrument" and math.dist([k["x"],k["y"]],q["point"])<=2 for k in actual)
 assert hit and hit["node"]==expected and rr["diskUUIDBefore"]==rr["diskUUIDAfter"] and ((raw(p)!=old)==changed) and writes(p)==w+int(changed),rr
 if op:motion(p,op,b,a)
 else:assert not hit["action"] and hit["blocked"]
 p.evaluate("qaMotionTrack=false");step("trusted visible source "+expected,changed=changed)
def motion(p,op,b,a):
 r=p.evaluate("neInspection.receipt()");assert r and r["operation"]==op and r["authoredDry"] and r["notPhysicalTiming"];fs=r["frames"];assert [f["phase"] for f in fs]==list(range(len(r["path"])))
 uuid=b["witness"]["disk"]["uuid"];assert a["witness"]["disk"]["uuid"]==uuid and all(f["disk"]["uuid"]==uuid for f in fs)
 if op=="read":
  k=state(p)["mark"];rest=b["sourceKeys"][k];assert r["path"]==[0,.002,0]
  for i,f in enumerate(fs):
   for part in ("key","tag"):assert math.isclose(rest[part]["local"][2]-f["sourceKeys"][k][part]["local"][2],r["path"][i],abs_tol=1e-9)
 else:
  path=r["path"];assert len(path)==4 and path[0][0]==path[1][0] and path[2][0]==path[3][0] and [x[1] for x in path]==[0,.002,.002,0] and path[-1][0]==state(p)["travelUm"]
  for i,f in enumerate(fs):
   assert math.isclose(f["geometry"]["sceneTravelM"],path[i][0]*4e-6,abs_tol=1e-10) and math.isclose(f["disk"]["local"][0],-f["geometry"]["sceneLengthM"]/2+path[i][0]*4e-6,abs_tol=1e-10) and math.isclose(fs[0]["key"]["local"][2]-f["key"]["local"][2],path[i][1],abs_tol=1e-10)
 actual=p.evaluate("qaMotionFrames");index=-1;ordered=[]
 for f in fs:
  for i in range(index+1,len(actual)):
   row=actual[i]
   if op=="read":
    k=state(p)["mark"];matches=all(math.dist(row["sourceKeys"][k][part],f["sourceKeys"][k][part]["local"])<1e-9 for part in ("key","tag"))
   else:matches=math.dist(row["disk"],f["disk"]["local"])<1e-9 and math.dist(row["key"],f["key"]["local"])<1e-9
   if matches:index=i;ordered.append(row);break
  else:raise AssertionError(("missing real underlying endpoint",op,f,actual))
 assert len(ordered)==len(fs) and all(ordered[i]["seq"]<ordered[i+1]["seq"] for i in range(len(ordered)-1))
 controlled=p.evaluate("qaLowFps")
 gaps=[dict(beforeSequence=x["seq"],afterSequence=y["seq"],beforeTimeMs=x["time"],afterTimeMs=y["time"],gapMs=y["time"]-x["time"]) for x,y in zip(actual,actual[1:])]
 slow=max(gaps,key=lambda x:x["gapMs"],default=None)
 # Real underlying native draw timestamps are captured after the attached renderer returns;
 # the controlled wrapper only delays a native callback, and never forces a render.
 row=dict(operation=op,receipt=r,body=uuid,nativeDraws=actual,matchedOrderedDraws=ordered,controlledLowFps=controlled,nativeDrawGaps=gaps,maxNativeDrawGap=slow)
 motions.append(row);save("motions.json",motions)
 assert all(x["afterSequence"]==x["beforeSequence"]+1 and math.isfinite(x["gapMs"]) and x["gapMs"]>=0 for x in gaps),row
 if controlled:assert slow is not None and slow["gapMs"]>=100,row
def act(p,sel,op=None):
 old=raw(p);w=writes(p);b=metric_data(p);p.evaluate("()=>{qaMotionTrack=true;qaMotionFrames=[]}");click(p,sel);settle(p);a=metric_data(p)
 assert raw(p)!=old and writes(p)==w+1 and a["witness"]["disk"]["uuid"]==b["witness"]["disk"]["uuid"]
 if op:motion(p,op,b,a)
 p.evaluate("qaMotionTrack=false");step("trusted "+sel)
POSES={"overall":.94,"front":.34,"rear":.34,"side":.34,"plan":.34,"three":.34,"historical":.34,"historicalFront":.34,"card":.28,"witness":.36}
def secondary_plaque(p,name,im):
 # Actual existing rendered scene and camera. The already-loaded rig module
 # provides its original exact nearest-hit helper; this is a passive query,
 # not an imported replacement, fake click, hidden source or additional render.
 settle(p);old=raw(p);wr=writes(p);seq=p.evaluate("qaRenderSeq")
 q=p.evaluate("""async()=>{const {T,firstHit}=await import('/equipment-prototypes/06-09/current/rig.mjs'),scene=qaFrame.scene,c=qaFrame.camera,rect=document.querySelector('#instrument').getBoundingClientRect(),o=scene.getObjectByName('Authored_section_display_label'),title=scene.getObjectByName('Authored_volume_witness_label'),root=scene.getObjectByName('Authored_detached_dry_volume_geometry'),g=scene.getObjectByName('Original_NE1000_metric_source'),width=.16,height=.024;
 const visible=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};
 const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
 function hull(pts){let a=pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]),lo=[],hi=[];for(const v of a){while(lo.length>=2&&cross(lo.at(-2),lo.at(-1),v)<=1e-12)lo.pop();lo.push(v)}for(const v of a.slice().reverse()){while(hi.length>=2&&cross(hi.at(-2),hi.at(-1),v)<=1e-12)hi.pop();hi.push(v)}return lo.slice(0,-1).concat(hi.slice(0,-1))}
 function sep(a,b){for(const poly of [a,b])for(let i=0;i<poly.length;i++){const x=poly[i],y=poly[(i+1)%poly.length],axis=[-(y[1]-x[1]),y[0]-x[0]],d=x=>x[0]*axis[0]+x[1]*axis[1],u=a.map(d),v=b.map(d);if(Math.max(...u)<Math.min(...v)-1e-12||Math.max(...v)<Math.min(...u)-1e-12)return true}return false}
 function hullMesh(o){const a=o.geometry.attributes.position,pts=[];for(let i=0;i<a.count;i++){const p=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c);pts.push([p.x,p.y])}return hull(pts)}
 const xy=(x,y)=>{const v=o.localToWorld(new T.Vector3(x,y,0)).project(c);return [rect.x+(v.x+1)*rect.width/2,rect.y+(1-v.y)*rect.height/2,v.z]};
 scene.updateMatrixWorld(true);const quad=hullMesh(o),hulls=[];for(const r of [root,g])r.traverse(m=>{if(m===o||!m.isMesh||!visible(m))return;const h=hullMesh(m);if(h.length>=3)hulls.push({name:m.name,hull:h,separate:sep(quad,h)})});
 const all=[];for(const x of [-.4,0,.4])for(const y of [-.4,0,.4]){const v=xy(x*width,y*height),px=Math.fround(v[0]),py=Math.fround(v[1]),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((px-rect.x)*2/rect.width-1,1-(py-rect.y)*2/rect.height),c);const hit=firstHit(ray,{root:g},root,scene.children.filter(x=>x.name.startsWith('Authored_scale_')||['Authored_dormant_case_label','Authored_reader_label','Authored_historical_label'].includes(x.name)));all.push({projected:[px,py],hit})}
 const tex=o.material.map.image,x=tex.getContext('2d'),m=x.measureText('4× DISPLAY · NO FLUID');return {local:o.position.toArray(),titleLocal:title.position.toArray(),uuid:o.uuid,visible:visible(o),geometry:[o.geometry.parameters.width,o.geometry.parameters.height],quad,hulls,ownRays:all,outer:[xy(-.08,-.012),xy(.08,-.012),xy(.08,.012),xy(-.08,.012)],inner:[xy(-.076,-.0108),xy(.076,-.0108),xy(.076,.0108),xy(-.076,.0108)],texture:{dimensions:[tex.width,tex.height],font:x.font,text:'4× DISPLAY · NO FLUID',ascent:m.actualBoundingBoxAscent,descent:m.actualBoundingBoxDescent,width:m.width},sceneBodyUUID:root.getObjectByName('Authored_same_solid_datum_disk').uuid}}""")
 points=[(a[0]-120,a[1]-80) for a in q["outer"]];x0=math.floor(min(x for x,y in points));x1=math.ceil(max(x for x,y in points));y0=math.floor(min(y for x,y in points));y1=math.ceil(max(y for x,y in points))
 assert 0<x0<x1<1600 and 0<y0<y1<1340
 crop=im.crop((x0,y0,x1,y1));cp=out/(name+"-no-fluid-plaque.png");crop.save(cp);mask=Image.new("1",crop.size);ImageDraw.Draw(mask).polygon([(x-120-x0,y-80-y0) for x,y,z in q["inner"]],fill=1)
 slope=[points[1][i]-points[0][i] for i in (0,1)];m=math.hypot(*slope);normal=[-slope[1]/m,slope[0]/m];ink=[]
 for y in range(crop.height):
  for x in range(crop.width):
   if mask.getpixel((x,y)) and max(abs(a-b) for a,b in zip(crop.getpixel((x,y)),[240,219,176]))<=18:ink.append((x,y))
 span=max((x*normal[0]+y*normal[1] for x,y in ink),default=0)-min((x*normal[0]+y*normal[1] for x,y in ink),default=0)+ (1 if ink else 0)
 q.update(crop={"file":cp.name,"sha256":sha(cp.read_bytes()),"bounds":[x0,y0,x1,y1],"inkCount":len(ink),"perpendicularNativeInkHeightPx":span},rawBefore=old,rawAfter=raw(p),writesBefore=wr,writesAfter=writes(p),nativeSequenceBefore=seq,nativeSequenceAfter=p.evaluate("qaRenderSeq"))
 save(name+"-no-fluid-plaque.json",q)
 assert q["visible"] and q["local"]==[0,.156,-.026] and q["titleLocal"]==[0,.119,-.013] and q["geometry"]==[.16,.024] and q["hulls"] and all(x["separate"] for x in q["hulls"]) and len(q["ownRays"])==9 and all(x["hit"] and x["hit"]["node"]=="Authored_section_display_label" and x["hit"]["action"] is None for x in q["ownRays"]),q
 assert q["rawBefore"]==q["rawAfter"] and q["writesBefore"]==q["writesAfter"] and q["nativeSequenceBefore"]==q["nativeSequenceAfter"] and q["texture"]["dimensions"]==[768,184] and q["texture"]["text"]=="4× DISPLAY · NO FLUID" and q["texture"]["font"]=="bold 68px Arial" and q["texture"]["ascent"]>0 and len(ink)>0 and span>=10,q
 return q
def metric(p,n,t):
 pose(p,n);canvas=p.locator("#instrument");old=p.viewport_size;style=canvas.get_attribute("style");name=t+"-metric-"+n
 try:
  p.set_viewport_size({"width":1840,"height":1500});p.evaluate("window.scrollTo(0,0)")
  canvas.evaluate("c=>{c.style.cssText='position:fixed;left:120px;top:80px;width:1600px;height:1340px;margin:0;padding:0;border:0;z-index:2147483000;box-sizing:border-box'}")
  p.wait_for_function("(()=>{const c=document.querySelector('#instrument'),r=c.getBoundingClientRect(),g=c.getContext('webgl2');return r.width===1600&&r.height===1340&&c.width===1600&&c.height===1340&&g.drawingBufferWidth===1600&&g.drawingBufferHeight===1340})()")
  g=metric_data(p);cam=g["camera"];s=g["scaleVisible"];scale=1600/POSES[n];prefix="Authored_scale_"+n
  rect=canvas.evaluate("""c=>{const r=c.getBoundingClientRect(),g=c.getContext('webgl2'),s=getComputedStyle(c),xs=[r.left+.5,r.left+r.width/2,r.right-.5],ys=[r.top+.5,r.top+r.height/2,r.bottom-.5];return {x:r.x,y:r.y,width:r.width,height:r.height,bufferWidth:g.drawingBufferWidth,bufferHeight:g.drawingBufferHeight,dpr:devicePixelRatio,scrollX,scrollY,border:[s.borderLeftWidth,s.borderRightWidth,s.borderTopWidth,s.borderBottomWidth],padding:[s.paddingLeft,s.paddingRight,s.paddingTop,s.paddingBottom],ownership:xs.flatMap(x=>ys.map(y=>document.elementFromPoint(x,y)===c))}}""")
  ticks=p.evaluate("a=>a.map(n=>neInspection.project(n))",[prefix+"_tickL",prefix+"_tickR"])
  hidden=p.evaluate("a=>a.every(n=>neInspection.project(n)===null)",["Authored_scale_"+x+"_label" for x in POSES if x!=n])
  f=shot(p,name,"#instrument");im=Image.open(out/(name+".png")).convert("RGB")
  # Exact true scale endpoints and actual native high-contrast glyph/ink.
  w=POSES[n]*(.18 if n=="card" else .30)*.96;h=POSES[n]*(.08 if n=="card" else .105)*.55
  corners=p.evaluate("([n,w,h])=>[[-w/2,-h/2,0],[w/2,h/2,0],[-w/2,h/2,0],[w/2,-h/2,0]].map(a=>neInspection.project(n,a))",[prefix+"_label",w,h])
  x0=math.floor(min(x[0] for x in corners)-120);x1=math.ceil(max(x[0] for x in corners)-120);y0=math.floor(min(x[1] for x in corners)-80);y1=math.ceil(max(x[1] for x in corners)-80);assert 0<x0<x1<1600 and 0<y0<y1<1340
  crop=im.crop((x0,y0,x1,y1));cp=out/(name+"-scale-label.png");crop.save(cp);ink=[]
  for y in range(5,crop.height-5):
   for x in range(5,crop.width-5):
    rgb=crop.getpixel((x,y))
    if max(abs(a-b) for a,b in zip(rgb,[240,219,176]))<=18:ink.append((x,y))
  ink_height=max(y for x,y in ink)-min(y for x,y in ink)+1 if ink else 0
  row=dict(name=n,theme=t,rect=rect,metric=g,projectedTicks=ticks,hiddenOtherRulers=hidden,png=f,scaleCropped=dict(file=cp.name,sha256=sha(cp.read_bytes()),bounds=[x0,y0,x1,y1],inkHeight=ink_height,inkCount=len(ink)),barPixels=[])
  metrics_rows.append(row);save("metrics.json",metrics_rows)
  # Native camera-depth receipt, unchanged projected XY against original
  # fixed metric layout. No hidden geometry or forced render.
  depth=p.evaluate("""n=>{const c=qaFrame.camera,r=document.querySelector('#instrument').getBoundingClientRect(),dir=c.getWorldDirection(c.position.clone()),names=[n,n+'_label',n+'_bar',n+'_tickL',n+'_tickR'];return names.map(name=>{const o=qaFrame.scene.getObjectByName(name),p=o.getWorldPosition(c.position.clone()),d=p.clone().sub(c.position).dot(dir),v=p.clone().project(c);return {name,depthM:d,world:p.toArray(),ndc:v.toArray(),pixel:[r.x+(v.x+1)*r.width/2,r.y+(1-v.y)*r.height/2,v.z]}})}""",prefix)
  row["cameraFacingScale"]=depth;save("metrics.json",metrics_rows)
  xf=.395 if n=="card" else -.31;hf=.08 if n=="card" else .105;expectedXY=[2*xf,-.78];labelY=-.78+2*hf*.28*1600/1340;barY=-.78-2*hf*.16*1600/1340
  assert len(depth)==5 and abs(depth[0]["depthM"]-.05)<1e-9 and abs(depth[1]["depthM"]-.048)<1e-9 and all(abs(x["depthM"]-.0474)<1e-9 for x in depth[2:]) and math.dist(depth[0]["ndc"][:2],expectedXY)<1e-9 and math.dist(depth[1]["ndc"][:2],[2*xf,labelY])<1e-9 and math.dist(depth[2]["ndc"][:2],[2*xf,barY])<1e-9 and all(abs(x["ndc"][2])<1 for x in depth),row
  assert cam["pose"]==n and cam["width"]==POSES[n] and cam["zoom"]==1 and cam["backing"]==[1600,1340] and rect["x"]==120 and rect["y"]==80 and rect["width"]==rect["bufferWidth"]==f["width"]==1600 and rect["height"]==rect["bufferHeight"]==f["height"]==1340 and rect["dpr"]==1 and rect["scrollX"]==rect["scrollY"]==0 and all(rect["ownership"]) and rect["border"]==rect["padding"]==["0px"]*4
  assert hidden and abs(math.dist(ticks[0][:2],ticks[1][:2])-s["sceneLengthM"]*scale)<.002 and ink and ink_height>=14,row
  for i in range(9):
   v=p.evaluate("([n,a])=>neInspection.project(n,a)",[prefix+"_bar",[-s["sceneLengthM"]*.4+i*s["sceneLengthM"]*.1,0,.00031]])
   x,y=map(round,[v[0]-120,v[1]-80]);assert 2<x<1598 and 2<y<1338
   pixels=[im.getpixel((xx,yy)) for xx in range(x-1,x+2) for yy in range(y-1,y+2)];matches=sum(max(abs(a-b) for a,b in zip(q,[240,219,176]))<=18 for q in pixels);row["barPixels"].append(dict(point=[x,y],pixels=pixels,matches=matches));assert matches>=3,row
  # All actual visible donor mesh conservative corners; no fit/scale adaptation.
  source=p.evaluate("""()=>{const rect=document.querySelector('#instrument').getBoundingClientRect(),c=qaFrame.camera,roots=['Original_NE1000_metric_source','Original_Palace_dormant_comparator'];let a=[];for(const name of roots)qaFrame.scene.getObjectByName(name).traverse(o=>{if(!o.isMesh||!o.userData.sourceNode)return;for(let p=o;p;p=p.parent)if(!p.visible)return;const b=o.geometry.boundingBox;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const v=c.position.clone().set(x,y,z);o.localToWorld(v);v.project(c);a.push({root:name,node:o.name,point:[rect.x+(v.x+1)*rect.width/2,rect.y+(1-v.y)*rect.height/2,v.z]})}});return a}""")
  if n!="witness":
   assert source;points=[v["point"] for v in source];row["sourceBounds"]=[min(v[0] for v in points),min(v[1] for v in points),max(v[0] for v in points),max(v[1] for v in points)];row["sourceCorners"]=len(source);row["sourceCornerReceipts"]=source
   assert 121<row["sourceBounds"][0]<row["sourceBounds"][2]<1719 and 81<row["sourceBounds"][1]<row["sourceBounds"][3]<1419,row
   assert {x["root"] for x in source}==({"Original_Palace_dormant_comparator"} if n.startswith("historical") else {"Original_NE1000_metric_source"})
  expected={"overall":([.55,.36,.92],[.23,.08,.03]),"front":([0,.04,.65],[0,.04,0]),"rear":([0,.04,-.65],[0,.04,0]),"side":([.65,.04,0],[0,.04,0]),"plan":([0,.65,.00001],[0,.04,0]),"three":([.33,.23,.53],[0,.04,0]),"historical":([.33,.23,.53],[0,.04,0]),"historicalFront":([0,.04,.65],[0,.04,0]),"card":([.221,.119,.63],[.221,.097,.042]),"witness":([.46,.145,.65],[.46,.067,.02])}[n]
  assert math.dist(cam["position"],expected[0])<1e-7 and math.dist(cam["target"],expected[1])<1e-9
  def norm(v):m=math.sqrt(sum(x*x for x in v));return [x/m for x in v]
  def cross(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  fwd=norm([b-a for a,b in zip(*expected)]);right=norm(cross(fwd,[0,1,0]));up=cross(right,fwd);basis=p.evaluate("""t=>{const c=qaFrame.camera,r=document.querySelector('#instrument').getBoundingClientRect();return [[0,0,0],[.001,0,0],[0,.001,0],[0,0,.001]].map(v=>{const q=c.position.clone().set(...v.map((x,i)=>x+t[i])).project(c);return [r.x+(q.x+1)*r.width/2,r.y+(1-q.y)*r.height/2,q.z]})}""",expected[1])
  delta=[[basis[i+1][j]-basis[0][j] for j in (0,1)] for i in range(3)];predicted=[[scale*right[i]*.001,-scale*up[i]*.001] for i in range(3)];row.update(actualBasis=basis,actualDelta=delta,predictedDelta=predicted)
  assert all(abs(delta[i][j]-predicted[i][j])<.002 for i in range(3) for j in (0,1))
  if n in ("overall","witness"):row["secondaryPlaque"]=secondary_plaque(p,name,im)
  save("metrics.json",metrics_rows);step("integral actual "+name,inkHeight=ink_height)
 finally:
  canvas.evaluate("(c,s)=>s===null?c.removeAttribute('style'):c.setAttribute('style',s)",style);p.set_viewport_size(old);wait(p)
def chart_views(p,n):
 for id in ("card-chart","geometry-chart"):
  img=shot(p,n+"-"+id,"#"+id)
  v=p.locator("#"+id).evaluate("""s=>({viewBox:[s.viewBox.baseVal.width,s.viewBox.baseVal.height],texts:[...s.querySelectorAll('text')].map(t=>{const b=t.getBBox(),r=t.getBoundingClientRect();return {text:t.textContent,bounds:[b.x,b.y,b.width,b.height],client:[r.x,r.y,r.width,r.height],font:getComputedStyle(t).fontSize}}),markers:[...s.querySelectorAll('circle')].map(t=>({id:t.id,x:+t.getAttribute('cx'),y:+t.getAttribute('cy')})),content:s.textContent})""")
  boxes=[x["bounds"] for x in v["texts"]]
  def overlap(a,b):return min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0])>1 and min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1])>1
  q=dict(name=n,id=id,png=img,chart=v);charts.append(q);save("charts.json",charts)
  assert v["viewBox"]==[640,360] and all(0<=a[0]<a[0]+a[2]<=640 and 0<=a[1]<a[1]+a[3]<=360 for a in boxes) and all(not overlap(a,b) for i,a in enumerate(boxes) for b in boxes[:i]) and all(x["client"][3]>=10 for x in v["texts"]),q
  if id=="geometry-chart":
   g=p.evaluate("neInspection.geometry()");assert "mm³" in v["content"] and "Virtual displacement (mm)" in v["content"] and len(v["markers"])==2
   x=116+484*g["travelUm"]/g["lengthUm"];assert all(abs(m["x"]-x)<1e-9 and abs(m["y"]-(286-214*g[m["id"].split("-")[1]]["mm3"]/g["initial"]["mm3"]))<1e-9 for m in v["markers"])
  else:assert "mm" in v["content"] and p.evaluate("neInspection.card().status") in v["content"]
  step("actual native chart "+n+" "+id)
def card_texture(p,k):
 q=p.evaluate("""()=>{const o=qaFrame.scene.getObjectByName('Authored_card_screen_readout'),c=o.material.map.image,x=c.getContext('2d'),r=neInspection.card(),v=[384-r.sectionMm[0]*13.5/2,236-r.sectionMm[1]*13.5/2],pixels=[];for(const [a,b] of [[384,v[1]],[v[0],236],[384,236+r.sectionMm[1]*13.5/2],[384+r.sectionMm[0]*13.5/2,236]]){const xx=Math.round(a),yy=Math.round(b);pixels.push({at:[xx,yy],data:[...x.getImageData(xx-1,yy-1,3,3).data]})}return {uuid:o.uuid,dimensions:[c.width,c.height],pixels}}""")
 expected=[240,154,131] if k=="C" else [125,196,194]
 for v in q["pixels"]:
  a=v["data"];assert sum(max(abs(a[i+j]-expected[j]) for j in range(3))<=12 for i in range(0,len(a),4))>=3,q
 assert q["dimensions"]==[768,448];save("card-texture-"+k+".json",q);step("actual source-anchored card texture "+k)
def unknown(p,held=True,damaged=False):
 q=p.evaluate("""()=>({snapshot:neInspection?.snapshot(),geometry:neInspection?.geometry(),card:neInspection?.card(),metrics:neInspection?.metrics(),project:neInspection?.project('Authored_same_solid_datum_disk'),receipt:neInspection?.receipt(),frames:neInspection?.frames(),writable:neInspection?.writable(),canExport:neInspection?.canExport(),canRepair:neInspection?.canRepair(),passive:qaPassive()})""")
 assert all(q[k] is None for k in ("snapshot","geometry","card","metrics","project","receipt")) and q["frames"]==[] and not q["writable"] and q["canExport"]==damaged and q["canRepair"]==damaged,q
 a=q["passive"];assert a["identity"]==a["custody"]==a["card"]=="Unknown saved state" and not a["mathVisible"] and not a["diskVisible"] and not a["readerVisible"] and a["resultExportDisabled"] and a["cardExportDisabled"] and a["journalRows"]==0
 if held:assert a["canvasHeld"] and not a["canvasVisible"]
 return q
def neutral_passive(p):
 # Capture the actual attached renderer / DOM / lock / original Storage
 # bytes without calling ANY public station getter after a peer change.
 return p.evaluate("""async k=>{const c=document.querySelector('#instrument'),scene=qaFrame?.scene,visible=o=>{if(!o)return false;for(;o;o=o.parent)if(!o.visible)return false;return true},stateNodes=['DETACHED_DIMENSION_CARD','Authored_card_screen_readout','Authored_reader_label','Authored_detached_dry_volume_geometry','Authored_same_solid_datum_disk','Authored_volume_witness_label','Authored_section_display_label','Authored_advance_geometry_key','Authored_advance_key_label','Original_Palace_dormant_comparator','Authored_historical_label'];const root=scene?.getObjectByName('Original_NE1000_metric_source'),body=root?.getObjectByName('NE1000_DORMANT_CHASSIS'),model=o=>o?{uuid:o.uuid,matrix:o.matrixWorld.toArray(),children:o.children.length}:null;return {sourceRest:{root:model(root),body:model(body)},denialReads:qaDenialReads,raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,reads:qaReads,sequence:qaRenderSeq,nativeLost:c.getContext('webgl2').isContextLost(),canvasHeld:c.dataset.unrecoveredGraphics,canvasInert:c.inert,canvasAriaHidden:c.getAttribute('aria-hidden'),computedVisibility:getComputedStyle(c).visibility,passive:qaPassive(),stateNodes:Object.fromEntries(stateNodes.map(n=>[n,visible(scene?.getObjectByName(n))])),identity:document.querySelector('#fixture').textContent,cardResult:document.querySelector('#card-result').textContent,geometryStatus:document.querySelector('#geometry-status').textContent,sourceHit:document.querySelector('#source-hit').textContent,authority:document.querySelector('#authority').textContent,recordStatus:document.querySelector('#record-status').textContent,referenceOnly:!document.querySelector('#reference-only').hidden,geometryRows:document.querySelector('#geometry-report').children.length,controls:[...document.querySelectorAll('#boreUm,#lengthUm,#requestedUm,#shape,#discard,#advance,#finish,#read-A,#read-B,#read-C,#export-card,#export-geometry,#export,#import-btn,#new-btn,#repair-btn')].map(o=>({id:o.id,disabled:o.disabled})),views:[...document.querySelectorAll('[data-pose]')].map(o=>({pose:o.dataset.pose,disabled:o.disabled})),held:(await navigator.locks.query()).held.filter(l=>l.name===k).map(l=>l.name),storage:qaStoreEvents,boundary:qaBoundary,underlying:qaUnderlying,confirm:window.qaNeutralConfirm??null}}""",key)
def neutral_explicit(p,name,before,drift,external):
 # Only a known healthy explicit refresh path may use this stricter neutral
 # receipt. Stale shared callbacks, lost contexts and current getter paths
 # continue to require hidden canvas through their original unknown() gate.
 assert name in ("stale-consent","captured-area-denied-accessor")
 captured=name=="captured-area-denied-accessor";assert (drift is None)==captured
 anchor=before if captured else drift
 initialAfterTrigger=neutral_passive(p)
 evidence=dict(name=name,before=before,drift=drift,initialAfterTrigger=initialAfterTrigger,explicitHealthyRefresh=True,trigger="native-captured-area" if captured else "trusted-stale-consent",firstPublicGetter=None);save(name+"-neutral-receipt.json",evidence)
 lease_free(p);after=neutral_passive(p);evidence["after"]=after;save(name+"-neutral-receipt.json",evidence)
 # Native screenshot occurs before the first public station getter. Even if
 # an assertion fails, retain the complete passive receipts and actual image.
 image=shot(p,name+"-neutral-desktop")
 evidence["screenshot"]=image;current=neutral_passive(p);evidence["afterScreenshotBeforeGetter"]=current;save(name+"-neutral-receipt.json",evidence)
 a=after["passive"];assert a and before["raw"]!=external and initialAfterTrigger["raw"]==after["raw"]==current["raw"]==external and all(z["writes"]==z["attempts"]==0 for z in (before,anchor,initialAfterTrigger,after,current))
 assert before["held"]==anchor["held"]==[key] and after["held"]==current["held"]==[] and not before["nativeLost"] and not anchor["nativeLost"]
 assert all(z["passive"]["diskVisible"] and z["passive"]["readerVisible"] and z["passive"]["canvasVisible"] for z in (before,anchor))
 if captured:
  assert before["denialReads"]==initialAfterTrigger["denialReads"]==after["denialReads"]==current["denialReads"]==0 and before["confirm"] is None and after["confirm"] is None
  assert any(x["trusted"] and not x["relevant"] and x["area"]=="session" and x["key"]==key for x in before["storage"])
  assert any(not x["trusted"] and not x["relevant"] and x["area"]=="local" and x["key"]==key for x in before["storage"])
  assert not any(x["relevant"] for x in before["storage"])
  event=[x for x in initialAfterTrigger["storage"] if x["trusted"] and x["relevant"] and not x["suppressed"] and x["area"]=="local" and x["key"]==key];assert len(event)==1 and event[0]["oldValue"]==before["raw"] and event[0]["newValue"]==external
 else:
  assert drift["raw"]==external
  confirmed=after["confirm"];assert confirmed and confirmed["trusted"] and confirmed["target"]=="replacement-confirm" and confirmed["raw"]==external and confirmed["writes"]==confirmed["attempts"]==0
  assert any(x["trusted"] and x["relevant"] and x["suppressed"] and x["oldValue"]==before["raw"] and x["newValue"]==external for x in drift["storage"])
 assert before["sourceRest"]["root"] and before["sourceRest"]["body"]
 for z in (initialAfterTrigger,after,current):
  d=z["passive"];assert d["identity"]==d["custody"]==d["card"]=="Unknown saved state" and d["sourceVisible"] and d["bodyVisible"] and not d["mathVisible"] and not d["diskVisible"] and not d["readerVisible"] and all(not v for v in z["stateNodes"].values()) and d["rawExportDisabled"] and d["resultExportDisabled"] and d["cardExportDisabled"] and d["journalRows"]==0 and z["geometryRows"]==0
  assert z["identity"]=="Unknown saved state" and z["referenceOnly"] and "No recovered geometric witness" in z["geometryStatus"] and "No recovered card selection" in z["cardResult"] and "No recovered source selection" in z["sourceHit"] and "Storage hold:" in z["authority"] and "No recovered geometry" in d["geometry"] and "No recovered selection" in d["cardChart"] and "No durable state recovered" in z["recordStatus"] and len(z["controls"])==16 and all(x["disabled"] for x in z["controls"]) and all(x["disabled"] for x in z["views"] if x["pose"] in ("card","witness"))
  assert d["sourceUUID"]==before["passive"]["sourceUUID"] and d["diskUUID"]==before["passive"]["diskUUID"] and z["sourceRest"]==before["sourceRest"]
 # Every accepted native draw after the explicit trigger must be neutral;
 # visible canvas is legal only following an actual accepted native draw.
 draws=[x for x in after["underlying"] if x["sequence"]>anchor["sequence"]]
 for d in draws:assert d["raw"]==external and d["sourceVisible"] and d["bodyVisible"] and not d["mathVisible"] and not d["diskVisible"] and not d["readerVisible"] and d["identity"]==d["custody"]=="Unknown saved state"
 if a["canvasVisible"]:
  assert not after["nativeLost"] and after["canvasHeld"]=="clear" and not after["canvasInert"] and after["canvasAriaHidden"] is None and after["computedVisibility"]=="visible" and after["sequence"]>anchor["sequence"] and draws and draws[-1]["sequence"]==after["sequence"],evidence
  accepted=[x for x in after["boundary"] if x["returned"] is True and x["after"]["sequence"] in {d["sequence"] for d in draws}];assert accepted and accepted[-1]["after"]["sequence"]==draws[-1]["sequence"] and any(x["before"]["canvasHeld"] and not x["before"]["canvasVisible"] for x in accepted),evidence
  evidence["outcome"]="actual successful visible neutral draw"
  evidence["canvasScreenshot"]=shot(p,name+"-neutral-canvas","#instrument")
 else:
  assert a["canvasHeld"] and after["canvasHeld"]=="held" and after["canvasInert"] and after["canvasAriaHidden"]=="true" and after["computedVisibility"]=="hidden",evidence
  if after["nativeLost"]:assert not draws and after["sequence"]==anchor["sequence"],evidence
  evidence["outcome"]="honest held graphics; no visible recovered scene"
 final=neutral_passive(p);evidence["afterAllScreensBeforeGetter"]=final;save(name+"-neutral-receipt.json",evidence)
 assert final["raw"]==external and final["writes"]==final["attempts"]==0 and final["held"]==[] and final["sourceRest"]==before["sourceRest"] and not any(final["stateNodes"].values()) and final["passive"]["canvasVisible"]==a["canvasVisible"] and final["passive"]["canvasHeld"]==a["canvasHeld"]
 assert all(d["raw"]==external and d["sourceVisible"] and d["bodyVisible"] and not d["mathVisible"] and not d["diskVisible"] and not d["readerVisible"] and d["identity"]==d["custody"]=="Unknown saved state" for d in final["underlying"] if d["sequence"]>anchor["sequence"])
 if captured:assert final["denialReads"]==0
 # The two named explicit refresh cases only, AFTER strict passive proof.
 # All other held paths remain unchanged and actual lost stays strict.
 q=unknown(p,held=not a["canvasVisible"])
 evidence["firstPublicGetter"]=q;evidence["afterGetter"]=neutral_passive(p);save(name+"-neutral-receipt.json",evidence)
 assert evidence["afterGetter"]["raw"]==external and evidence["afterGetter"]["writes"]==0 and evidence["afterGetter"]["attempts"]==0 and evidence["afterGetter"]["held"]==[]
 return evidence
def actual_theme(p):
 return p.evaluate("""async k=>({callbacks:qaCallback,boundary:qaBoundary,underlying:qaUnderlying,sequence:qaRenderSeq,raw:qaPeek(k),writes:qaWrites,reads:qaReads,passive:qaPassive(),held:(await navigator.locks.query()).held.filter(x=>x.name===k).map(x=>x.name),storage:qaStoreEvents})""",key)
def theme_callback(p,target,read_only=False):
 p.evaluate("qaInstallBoundary()");p.evaluate("qaResetTheme()");old=raw(p);w=writes(p);theme(p,target)
 p.wait_for_function("qaCallback.some(x=>x.ran&&Number.isInteger(x.sequenceAfter))");settle(p);o=actual_theme(p)
 assert o["callbacks"] and o["raw"]==old and o["writes"]==w and o["held"]==[key] and o["passive"]["canvasVisible"]
 for cb in o["callbacks"]:
  b=[x for x in o["boundary"] if x["callbackId"]==cb["id"]];u=[x for x in o["underlying"] if x["callbackId"]==cb["id"]]
  assert len(b)==len(u)==1 and b[0]["returned"] is True and b[0]["thrown"] is None and b[0]["before"]["reads"]+1==b[0]["after"]["reads"] and cb["sequenceAfter"]==cb["sequenceBefore"]+1 and cb["rawBefore"]==cb["rawAfter"]==old
 theme_proofs.append(dict(name="healthy-read-only" if read_only else "healthy-writer",evidence=o));save("theme-proof.json",theme_proofs);step("real original shared healthy callback")
def stale_callback(p,peerpage,external):
 old=raw(p);w=writes(p);p.evaluate("()=>{qaResetTheme();qaHoldShared=true;qaSuppress=true}");p.locator("#theme").click()
 p.wait_for_function("qaCallback.some(x=>x.held&&!x.ran)&&typeof qaSharedResume==='function'");settle(p);pre=actual_theme(p);raw_set(peerpage,external);p.wait_for_function("qaStoreEvents.some(x=>x.suppressed&&x.relevant)");drift=actual_theme(p);assert drift["raw"]==external and drift["passive"]["diskVisible"] and drift["passive"]["canvasVisible"] and drift["sequence"]==pre["sequence"]
 p.evaluate("qaSharedResume()");p.wait_for_function("qaCallback.some(x=>x.ran&&Number.isInteger(x.sequenceAfter))");lease_free(p);o=actual_theme(p)
 assert o["raw"]==external and o["writes"]==w and o["held"]==[] and o["sequence"]==drift["sequence"] and len(o["callbacks"])==1 and not [x for x in o["underlying"] if x["callbackId"] is not None]
 cb=o["callbacks"][0];b=next(x for x in o["boundary"] if x["callbackId"]==cb["id"]);a=b["after"]
 assert b["returned"] is False and b["thrown"] is None and b["before"]["reads"]+1==a["reads"] and cb["rawBefore"]==cb["rawAfter"]==external and a["canvasHeld"] and not a["canvasVisible"] and not a["diskVisible"] and not a["readerVisible"] and a["identity"]=="Unknown saved state" and "No recovered geometry" in a["geometry"] and a["resultExportDisabled"] and a["cardExportDisabled"] and a["journalRows"]==0
 shot(p,"shared-stale-before-getter");q=unknown(p);theme_proofs.append(dict(name="stale-controlled-actual-peer",pre=pre,drift=drift,evidence=o,firstPublicGetters=q));save("theme-proof.json",theme_proofs);step("actual original stale shared callback refused before getter")
def import_fixture(p,n,answer=True,kind="json"):
 old=raw(p);w=writes(p);before=metric_data(p);upload(p,"fixture-"+n+".json",kind=kind,answer=answer);message(p,"Damaged record repaired" if kind=="repair" else "Exact original-input session restored");wait(p);settle(p)
 assert raw(p)==fixtures[n]["raw"] and writes(p)==w+1 and p.evaluate("neInspection.receipt()") is None
 if before:assert before["witness"]["disk"]["uuid"]==metric_data(p)["witness"]["disk"]["uuid"]
 replacements.append(dict(fixture=n,prior=old,current=raw(p),writesBefore=w,writesAfter=writes(p),motion=None));save("replacements.json",replacements);step("trusted exact replacement "+n)
def loss(p):
 p.evaluate("()=>{qaGL=[];window.qaLoss=document.querySelector('#instrument').getContext('webgl2').getExtension('WEBGL_lose_context');if(!qaLoss)throw Error('Native context-loss extension unavailable');qaLoss.loseContext()}");p.wait_for_function("document.querySelector('#instrument').getContext('webgl2').isContextLost()&&qaGL.some(e=>e.trusted&&e.type==='webglcontextlost'&&e.lost)");lease_free(p)
def restore(p,known=True):
 p.evaluate("qaLoss.restoreContext()");p.wait_for_function("!document.querySelector('#instrument').getContext('webgl2').isContextLost()&&qaGL.some(e=>e.trusted&&e.type==='webglcontextrestored'&&!e.lost)");settle(p);assert p.evaluate("qaGL")==[{"type":"webglcontextlost","trusted":True,"lost":True},{"type":"webglcontextrestored","trusted":True,"lost":False}]
 if known:p.wait_for_function("neInspection.writable()&&document.querySelector('#instrument').dataset.unrecoveredGraphics==='clear'")
def early(p,peerpage,kind,gate):
 old=raw(p);assert old==fixtures["cardB"]["raw"];p.wait_for_function("qaFontWait" if gate=="font" else "qaSourceWait")
 if kind=="B-A":raw_set(peerpage,fixtures["cardC"]["raw"]);p.wait_for_function("qaStoreEvents.some(e=>e.relevant&&e.newValue!==null)");raw_set(peerpage,old)
 else:peerpage.evaluate("qaExternalClear()");p.wait_for_function("qaStoreEvents.some(e=>e.relevant&&e.key===null)");raw_set(peerpage,old)
 p.wait_for_function("qaStoreEvents.filter(e=>e.relevant).length>=2");p.evaluate("qaFontRelease()" if gate=="font" else "qaSourceResume()")
 p.wait_for_function("document.querySelector('#authority').textContent.includes('Startup interrupted')")
 receipt=p.evaluate("""async k=>({raw:qaPeek(k),writes:qaWrites,reads:qaReads,events:qaStoreEvents,draws:qaRenderSeq,controller:typeof neInspection,canvas:document.querySelector('#instrument').dataset.unrecoveredGraphics,identity:document.querySelector('#fixture').textContent,held:(await navigator.locks.query()).held.filter(l=>l.name===k)})""",key)
 assert receipt["raw"]==old and receipt["writes"]==0 and receipt["draws"]==0 and receipt["controller"]=="undefined" and receipt["canvas"]=="held" and receipt["identity"]=="Unknown saved state" and not receipt["held"] and len([e for e in receipt["events"] if e["relevant"] and e["trusted"]])>=2 and receipt["reads"]==(1 if gate=="font" else 0),receipt
 peers.append(dict(name="early-"+gate+"-"+kind,receipt=receipt));save("peers.json",peers);shot(p,"early-"+gate+"-"+kind);step("real early captured native storage "+gate+" "+kind)
def depart(p,gate):
 # Native navigation triggers genuine pagehide, not dispatchEvent. The passive
 # same-origin session receipt is captured after product listener, then a real
 # pending promise is returned. A destroyed page cannot prove resumption.
 p.evaluate("""([k,gate])=>{window.addEventListener('pagehide',e=>{const take=()=>({trusted:e.isTrusted,correct:e.target===window||e.target===document,persisted:e.persisted,gate,raw:qaPeek(k),writes:qaWrites,reads:qaReads,draws:qaRenderSeq,controller:typeof neInspection,sourceWait:qaSourceWait,fontWait:qaFontWait,lockEntered:qaLockEntered,lockPassed:qaLockPassed,fileWaiting:qaFileWaiting,canvas:document.querySelector('#instrument').dataset.unrecoveredGraphics,authority:document.querySelector('#authority').textContent,identity:document.querySelector('#fixture').textContent});qaNativeSession.setItem('qa-depart',JSON.stringify(take()));if(gate==='font')qaFontRelease();if(gate==='source')qaSourceResume();if(gate==='lock')qaLockResume();if(gate==='file')qaFileResume();queueMicrotask(()=>qaNativeSession.setItem('qa-depart-microtask',JSON.stringify(take())));},{once:true})}""",[key,gate])
 old=raw(p);w=writes(p);capture_blobs(p,"before-pagehide");p.goto(base+"/qa-peer.html",wait_until="domcontentloaded");r=p.evaluate("JSON.parse(qaNativeSession.getItem('qa-depart'))");micro=p.evaluate("JSON.parse(qaNativeSession.getItem('qa-depart-microtask'))")
 assert r and r["trusted"] and r["correct"] and r["raw"]==old and r["writes"]==w and r["canvas"]=="held" and r["identity"]=="Unknown saved state" and "Page departed" in r["authority"] and raw(p)==old
 assert {"source":r["sourceWait"],"font":r["fontWait"],"lock":r["lockEntered"]==1 and r["lockPassed"]==0,"file":r["fileWaiting"]==1}[gate]
 if micro:assert micro["raw"]==old and micro["writes"]==w and micro["canvas"]=="held" and micro["draws"]==r["draws"]
 lease_free(p);assert probe(p)
 peers.append(dict(name="genuine-native-pagehide-"+gate,receipt=r,microtask=micro,lateContinuationClaim=False,explanation="Actual pending callback released at native pagehide. Destroyed document cannot establish later resumed execution; separate exact dual-runtime extracted app test proves late return guard."));save("peers.json",peers);step("native pagehide "+gate)
def run(browser):
 c=ctx(browser);p=page_new(c,"operator");assert p.evaluate("neInspection.writable()") and raw(p) is None
 g=metric_data(p);dims=[g["chassis"]["bounds"][1][i]-g["chassis"]["bounds"][0][i] for i in range(3)];assert g["sourceTriangles"]==2074 and g["historicalTriangles"]==2485 and all(abs(a-b)<.00005 for a,b in zip(dims,[.22225,.073152,.145796]))
 ref=p.locator("#original-preview").evaluate("i=>({complete:i.complete,width:i.naturalWidth,height:i.naturalHeight,src:i.src,caption:i.nextElementSibling.textContent})");assert ref["complete"] and ref["width"]>0 and ref["height"]>0 and ref["src"].startswith("blob:"+base+"/") and "not a manufacturer photograph" in ref["caption"];save("source-preview.json",ref)
 assert download(p,"#archive-card","archive-A.json")=="original-card-A.json" and (out/"archive-A.json").read_bytes()==(dist/"equipment/06-09/example-card.json").read_bytes()
 pose(p,"front");source_click(p,"CHASSIS_SKIN_DATUM",[-.09,.045,.073],"CHASSIS_SKIN_DATUM",False);source_click(p,"UNPOWERED_LCD_BLANK",[0,0,0],"UNPOWERED_LCD_BLANK",False)
 pose(p,"card")
 for k,n in (("B","cardB"),("C","cardC"),("A",None)):
  source_click(p,"READ_"+k,[.011,0,.0024],"READ_"+k,True,"read");record(p,"source-"+k,n if k in ("B","C") else None)
  result=p.evaluate("neInspection.card()");assert result["clearancePerSideMm"]=={"A":[2,1],"B":[0,0],"C":[-.5,.5]}[k] and result["status"]=={"A":"clear","B":"boundary","C":"interference"}[k]
  assert download(p,"#export-card","card-"+k+".json")=="original-card-comparison.json" and json.loads((out/("card-"+k+".json")).read_text())==result
  card_texture(p,k);shot(p,"card-"+k)
 # Actual foreground authored label is a declared advance control; avoid the
 # prior half-width edge whose genuine closest hit was the foreground label.
 pose(p,"witness");source_click(p,"Authored_advance_key_label",[0,0,0],"Authored_advance_key_label",True,"advance");dry=pointers[-1];before=json.loads(dry["rawBefore"]);after=json.loads(dry["rawAfter"])
 assert dry["hit"]["action"]=={"type":"advance"} and dry["writesBefore"]==3 and dry["writesAfter"]==4 and dry["diskUUIDBefore"]==dry["diskUUIDAfter"] and after["journal"]==before["journal"]+[{"seq":4,"type":"advance","p":{"requestedUm":10000}}] and before["state"]["travelUm"]==0 and after["state"]["travelUm"]==10000 and after["state"]["revision"]==before["state"]["revision"]+1 and after["state"]["last"]=={"requestedUm":10000,"appliedUm":10000,"limited":False},dry
 r=record(p,"dry-first");assert r["derived"]["geometry"]["swept"]["numerator"]=="1440000000000"
 assert not p.locator("#new-btn").is_enabled() and not p.locator("#import-btn").is_enabled() and not p.locator("#boreUm").is_enabled()
 for t in ("dark","light"):
  theme(p,t);pose(p,"overall");viewport(p,t+"-desktop");chart_views(p,t+"-desktop")
  for n in POSES:metric(p,n,t)
  p.set_viewport_size({"width":390,"height":844});pose(p,"overall");viewport(p,t+"-narrow");chart_views(p,t+"-narrow");p.set_viewport_size({"width":1440,"height":1080});wait(p)
 type_field(p,"requestedUm",50000);act(p,"#advance","advance");r=record(p,"dry-clamped");assert r["derived"]["geometry"]["exhausted"] and r["derived"]["geometry"]["last"]=={"requestedUm":50000,"appliedUm":30000,"limited":True} and not p.locator("#advance").is_enabled()
 assert download(p,"#export-geometry","derived-end.json")=="dry-cylinder-geometry.json" and json.loads((out/"derived-end.json").read_text())==r["derived"]["geometry"]
 assert download(p,"#export","portable-end.json")=="ne0609-input-session.json" and (out/"portable-end.json").read_bytes()==raw(p).encode()
 prior=raw(p);capture_blobs(p,"before-reload");p.reload(wait_until="domcontentloaded");wait(p);assert raw(p)==prior and p.evaluate("neInspection.writable()");record(p,"reload-end")
 upload(p,"fixture-shape.json",answer="escape");assert raw(p)==prior and writes(p)==0
 upload(p,"fixture-shape.json",synthetic=True);assert raw(p)==prior and writes(p)==0 and not p.locator("#replacement-consent").is_visible()
 (out/"bom.json").write_bytes(b"\xef\xbb\xbf"+fixtures["shape"]["raw"].encode());upload(p,"bom.json");message(p,"Input refused");assert raw(p)==prior and writes(p)==0
 (out/"invalid-utf8.json").write_bytes(b"\xff\xfe");last=p.locator("#event").inner_text();upload(p,"invalid-utf8.json");p.wait_for_function("v=>document.querySelector('#event').textContent!==v&&document.querySelector('#event').textContent.includes('Input refused')",arg=last);assert raw(p)==prior and writes(p)==0 and not p.locator("#replacement-consent").is_visible()
 bad=json.loads(fixtures["shape"]["raw"]);bad["state"]["travelUm"]=99999;(out/"tampered.json").write_text(json.dumps(bad,separators=(",",":")));last=p.locator("#event").inner_text();upload(p,"tampered.json");p.wait_for_function("v=>document.querySelector('#event').textContent!==v&&document.querySelector('#event').textContent.includes('Input refused')",arg=last);assert raw(p)==prior and writes(p)==0 and not p.locator("#replacement-consent").is_visible()
 import_fixture(p,"shape",answer="keyboard");record(p,"import-shape","shape")
 type_field(p,"boreUm",16000);type_field(p,"lengthUm",50000);act(p,"#shape");record(p,"max-shape");chart_views(p,"max-shape")
 type_field(p,"requestedUm",1);p.evaluate("qaLowFps=true");act(p,"#advance","advance");p.evaluate("qaLowFps=false");record(p,"max-partial")
 act(p,"#finish","advance");record(p,"max-end")
 import_fixture(p,"capReserved");record(p,"cap-preserved","capReserved");assert not p.locator("#read-B").is_enabled() and not p.locator("#new-btn").is_enabled() and p.locator("#finish").is_enabled()
 act(p,"#finish","advance");record(p,"cap-end");assert len(snapshot(p)["journal"])==96 and p.locator("#new-btn").is_enabled() and not p.locator("#advance").is_enabled()
 p.locator("#new-btn").click();decide(p,True);message(p,"New detached dry geometry started");record(p,"new-after-cap","initial")
 pose(p,"overall");theme(p,"dark");settle(p);theme_callback(p,"light");other=page_new(c,"read-only");assert not other.evaluate("neInspection.writable()");theme_callback(other,"light",True);close_page(other)
 peerpage=peer(c);stale_callback(p,peerpage,fixtures["cardB"]["raw"]);peerpage.close();close_page(p);c.close()
 # Native loss, synthetic event exclusion, exact restore, real peer clear while unavailable.
 c=ctx(browser,stored=fixtures["partialDefault"]["raw"]);p=page_new(c,"gl");old=raw(p);disk=metric_data(p)["witness"]["disk"]["uuid"]
 p.evaluate("()=>{let c=document.querySelector('#instrument');c.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));c.dispatchEvent(new Event('webglcontextrestored'))}");assert p.evaluate("neInspection.writable()") and not probe(p) and writes(p)==0 and raw(p)==old
 synthetic=p.evaluate("qaGL");assert len(synthetic)==2 and all(not x["trusted"] and not x["lost"] for x in synthetic);loss(p);q=p.evaluate("qaPassive()");assert q["canvasHeld"] and not q["canvasVisible"] and not p.evaluate("neInspection.writable()") and raw(p)==old and writes(p)==0;shot(p,"native-gl-held")
 restore(p);assert metric_data(p)["witness"]["disk"]["uuid"]==disk and raw(p)==old and writes(p)==0;record(p,"gl-restored","partialDefault")
 peerpage=peer(c);loss(p);peerpage.evaluate("qaExternalClear()");p.wait_for_function("qaStoreEvents.some(e=>e.trusted&&e.relevant&&e.key===null)");q=unknown(p);assert raw(p) is None and writes(p)==0;shot(p,"native-gl-clear-unknown");restore(p,False);unknown(p,held=False);contexts.append(dict(name="native-loss-restore-clear",synthetic=synthetic,events=p.evaluate("qaGL"),unknown=q));save("contexts.json",contexts);peerpage.close();close_page(p);c.close()
 # Held consent then actual peer raw changed (suppressed notification is explicit):
 c=ctx(browser,stored=fixtures["cardB"]["raw"]);p=page_new(c,"consent-stale");peerpage=peer(c);settle(p);p.evaluate("qaInstallBoundary()");p.evaluate("qaResetTheme()");before=neutral_passive(p);p.evaluate("qaSuppress=true");upload(p,"fixture-shape.json");wait_consent(p)
 external=fixtures["cardC"]["raw"];raw_set(peerpage,external);p.wait_for_function("qaStoreEvents.some(e=>e.suppressed&&e.relevant)");drift=neutral_passive(p);save("stale-consent-neutral-pre.json",dict(before=before,drift=drift,peerExactRaw=raw(peerpage)));assert p.locator("#replacement-consent").is_visible()
 p.evaluate("""k=>{window.qaNeutralConfirm=null;document.addEventListener('click',function h(e){if(e.target.id!=='replacement-confirm')return;document.removeEventListener('click',h,true);qaNeutralConfirm={trusted:e.isTrusted,target:e.target.id,raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,sequence:qaRenderSeq}},true)}""",key)
 decide(p,True);evidence=neutral_explicit(p,"stale-consent",before,drift,external)
 confirmed=evidence["after"]["confirm"];assert confirmed and confirmed["trusted"] and confirmed["target"]=="replacement-confirm" and confirmed["raw"]==external and confirmed["writes"]==confirmed["attempts"]==0 and raw(peerpage)==external
 peers.append(dict(name="stale-consent",unknown=evidence["firstPublicGetter"],raw=raw(p),neutralReceipt="stale-consent-neutral-receipt.json",peerExactRaw=raw(peerpage)));save("peers.json",peers);peerpage.close();close_page(p);c.close()
 # Exact active read denial, quota denial, and native current public-getter drift before notification.
 c=ctx(browser,stored=fixtures["cardB"]["raw"]);p=page_new(c,"active-denied");p.evaluate("qaDeny=true");q=unknown(p);assert raw(p)==fixtures["cardB"]["raw"] and writes(p)==0;lease_free(p);shot(p,"active-denied");close_page(p)
 p=page_new(c,"quota");p.evaluate("qaQuota=true");p.locator("#read-C").click();wait(p);q=unknown(p);assert raw(p)==fixtures["cardB"]["raw"] and writes(p)==0 and counts(p)["attempts"]==1;lease_free(p);shot(p,"quota-denied");close_page(p)
 p=page_new(c,"held-notify");other=peer(c);p.evaluate("qaSuppress=true");raw_set(other,fixtures["cardC"]["raw"]);p.wait_for_function("qaStoreEvents.some(e=>e.suppressed&&e.relevant)");pre=p.evaluate("qaPassive()");assert pre["diskVisible"] and pre["canvasVisible"];q=unknown(p);lease_free(p);assert raw(p)==fixtures["cardC"]["raw"] and writes(p)==0;peers.append(dict(name="getter-before-notification",before=pre,unknown=q));save("peers.json",peers);shot(p,"held-notify-unknown");other.close();close_page(p);c.close()
 # Read-denial and numeric-only exact malformed UTF16; never pass unpaired surrogate through driver.
 c=ctx(browser,deny=True,stored=fixtures["cardB"]["raw"]);p=page_new(c,"startup-denied",False);p.wait_for_function("typeof neInspection!=='undefined'");unknown(p,held=False);assert raw(p)==fixtures["cardB"]["raw"] and writes(p)==0;shot(p,"startup-denied");close_page(p);c.close()
 c=ctx(browser,stored=fixtures["cardB"]["raw"]);p=page_new(c,"seed-malformed");malformed=[120,0,55296,13,10];p.evaluate("([k,cs])=>qaExternalSet(k,String.fromCharCode(...cs))",[key,malformed]);close_page(p);p=page_new(c,"malformed",False);p.wait_for_function("typeof neInspection!=='undefined'");assert codes(p)==malformed and p.evaluate("neInspection.canRepair()");unknown(p,held=False,damaged=True)
 assert download(p,"#export","forensic.bin")=="ne0609-damaged.utf16le.bin" and (out/"forensic.bin").read_bytes()==b"".join(x.to_bytes(2,"little") for x in malformed) and codes(p)==malformed and writes(p)==0;shot(p,"forensic");upload(p,"fixture-cardC.json",kind="repair",answer=True);message(p,"Damaged record repaired");assert writes(p)==1;record(p,"repaired","cardC");close_page(p);c.close()
 # Native early events while controlled actual asynchronous font/source completes.
 for gate in ("font","source"):
  for kind in ("B-A","clear-A"):
   c=ctx(browser,stored=fixtures["cardB"]["raw"],font=gate=="font",source_hold=gate=="source");p=page_new(c,"early-"+gate+"-"+kind,False);peerpage=peer(c);early(p,peerpage,kind,gate);peerpage.close();close_page(p);c.close()
 # Actual native session-area event from same-origin iframe with local accessor denied; captured local remains authoritative until true local transition.
 c=ctx(browser,stored=fixtures["cardB"]["raw"],font=True);p=page_new(c,"area-identities",False);p.wait_for_function("qaFontWait");p.evaluate("""()=>{qaDenyAccessor=true;const f=document.createElement('iframe');f.src='/qa-peer.html';f.id='native-peer-frame';document.body.append(f)}""");p.locator("#native-peer-frame").wait_for()
 p.wait_for_function("document.querySelector('#native-peer-frame').contentDocument?.readyState==='complete'");p.evaluate("k=>document.querySelector('#native-peer-frame').contentWindow.sessionStorage.setItem(k,'foreign session test')",key)
 p.wait_for_function("qaStoreEvents.some(e=>e.trusted&&e.area==='session'&&e.key=== '"+key+"')")
 p.evaluate("""k=>{window.dispatchEvent(new StorageEvent('storage',{key:k,storageArea:qaNativeLocal,newValue:'synthetic'}));document.querySelector('main').dispatchEvent(new Event('pagehide',{bubbles:true}));qaFontRelease()}""",key)
 wait(p);assert p.evaluate("neInspection.writable()") and raw(p)==fixtures["cardB"]["raw"] and writes(p)==0 and p.evaluate("qaDenialReads")==0
 other=peer(c);settle(p);p.evaluate("qaInstallBoundary()");p.evaluate("qaResetTheme()");before=neutral_passive(p);external=fixtures["cardC"]["raw"];raw_set(other,external);peerExact=raw(other);assert peerExact==external
 p.wait_for_function("qaStoreEvents.some(e=>e.trusted&&e.relevant&&!e.suppressed)");save("captured-area-denied-accessor-neutral-pre.json",dict(before=before,peerExactRaw=peerExact));evidence=neutral_explicit(p,"captured-area-denied-accessor",before,None,external)
 q=evidence["firstPublicGetter"];assert raw(p)==raw(other)==external and writes(p)==0 and p.evaluate("qaDenialReads")==0
 peers.append(dict(name="captured-area-denied-accessor",events=p.evaluate("qaStoreEvents"),unknown=q,neutralReceipt="captured-area-denied-accessor-neutral-receipt.json",peerExactRaw=peerExact));save("peers.json",peers);close_page(other);close_page(p);c.close()
 # Genuine native page departure during actual pending source/font/lock/file; no synthetic positive.
 for gate in ("source","font","lock","file"):
  c=ctx(browser,stored=fixtures["cardB"]["raw"],source_hold=gate=="source",font=gate=="font",lock_hold=gate=="lock",file_hold=gate=="file");p=page_new(c,"pagehide-"+gate,ready=gate=="file")
  if gate=="file":upload(p,"fixture-shape.json");p.wait_for_function("qaFileWaiting===1&&typeof qaFileResume==='function'")
  else:p.wait_for_function({"source":"qaSourceWait","font":"qaFontWait","lock":"qaLockEntered===1&&typeof qaLockResume==='function'"}[gate])
  depart(p,gate);close_page(p);c.close()
 # Actual original HTTP fetch but controlled returned bytes poison before digest; no second import request.
 c=ctx(browser,poison=True);p=page_new(c,"returned-source-poison",False);p.wait_for_function("document.querySelector('#authority').textContent.includes('Source digest mismatch')");assert p.evaluate("typeof neInspection==='undefined'&&qaSourceFetches===1&&qaBlobs.length===0&&qaWrites===0") and raw(p) is None;shot(p,"returned-source-poison");step("controlled returned bytes poisoned before exact verified import");close_page(p);c.close()

passed=False;browser_version=None
pageerror_paths={"app":"equipment-prototypes/06-09/current/app.mjs","rig":"equipment-prototypes/06-09/current/rig.mjs","sharedViewer":"scripts/viewer-theme.js"}
source_receipt={k:dict(path=v,bytes=len((dist/v).read_bytes()),sha256=sha((dist/v).read_bytes())) for k,v in pageerror_paths.items()}
save("pageerror-source.json",dict(entry=url,source=source_receipt,clock="Host receipt Unix/monotonic nanoseconds; not native exception time.",stack="Actual Playwright exception stack if available; no causal attribution."))
save("errors.json",errors)
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=args.chrome,headless=False,args=FLAGS);browser_version=browser.version;run(browser);browser.close()
 assert not errors and not dialogs,(errors,dialogs)
 assert all(x["url"].startswith((base+"/","blob:"+base+"/","data:")) for x in requests),requests
 assert len(metrics_rows)==20 and {(x["name"],x["theme"]) for x in metrics_rows}=={(n,t) for n in POSES for t in ("dark","light")}
 assert {(x["name"],x["theme"]) for x in metrics_rows if "secondaryPlaque" in x}=={(n,t) for n in ("overall","witness") for t in ("dark","light")}
 assert len(pointers)==6 and {x["expected"] for x in pointers}=={"CHASSIS_SKIN_DATUM","UNPOWERED_LCD_BLANK","READ_A","READ_B","READ_C","Authored_advance_key_label"}
 assert len(motions)==8 and sum(m["controlledLowFps"] for m in motions)==1 and len(raw_rows)==15 and len({x["name"] for x in raw_rows})==15
 assert len(layouts)==4 and len(charts)==10 and len(theme_proofs)==3 and len(contexts)==1 and len(peers)==11
 assert {x["name"] for x in peers}=={"stale-consent","getter-before-notification","captured-area-denied-accessor",*["early-"+g+"-"+k for g in ("source","font") for k in ("B-A","clear-A")],*["genuine-native-pagehide-"+g for g in ("source","font","lock","file")]}
 passed=True
finally:
 for n,v in (("events",events),("screens",screens),("errors",errors),("requests",requests),("console",console),("dialogs",dialogs),("metrics",metrics_rows),("pointers",pointers),("motions",motions),("browser-raw-rows",raw_rows),("native-files",files),("replacements",replacements),("contexts",contexts),("startup",startup),("peers",peers),("layouts",layouts),("charts",charts),("theme-proof",theme_proofs),("blob-pages",blob_pages)):save(n+".json",v)
 summary=dict(passQA=passed,scope="Actual standard dist dormant NE-1000 original source/rectangle only and separate dry mathematical geometry; no actual pump/delivery/medical/control, physical/native XR or release.",events=len(events),screens=len(screens),metrics=len(metrics_rows),pointers=len(pointers),motions=len(motions),nativeFiles=len(files),replacements=len(replacements),contexts=len(contexts),peers=len(peers),layouts=len(layouts),charts=len(charts),rawRows=len(raw_rows),themeProofs=len(theme_proofs),blobPages=len(blob_pages),errors=errors,dialogs=dialogs,consoleTypes=sorted({x["type"] for x in console}),consoleCount=len(console),browser=browser_version,flags=FLAGS)
 save("summary.json",summary);print(("PASS " if passed else "FAILED ")+json.dumps(summary,ensure_ascii=True),flush=True);srv.shutdown()
