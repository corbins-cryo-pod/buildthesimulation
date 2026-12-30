"""One real headful Chromium run of standard-built dist; original dry AFM and analytical tip geometry only."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread,Lock
from urllib.parse import urlsplit
import argparse,json,math,hashlib,traceback,struct,time
from PIL import Image,ImageStat
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser();P.add_argument("--chrome",required=True);P.add_argument("--public",required=True);P.add_argument("--out",required=True);args=P.parse_args()
out=Path(args.out);out.mkdir(parents=True,exist_ok=True);dist=Path(args.public).resolve();key="bts.instrument.05-03.current.v1";entry="/equipment-prototypes/05-03/current/index.html";lock=Lock()
FLAGS=["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--force-device-scale-factor=1"]
def sha(b):return hashlib.sha256(b).hexdigest()
def hs(s):return sha(s.encode()) if s is not None else None
def save(n,o):(out/n).write_text(json.dumps(o,indent=2,ensure_ascii=True,allow_nan=False)+"\n")
def prov(o):
 with lock,(out/"responses.jsonl").open("a") as f:f.write(json.dumps(o,ensure_ascii=True,allow_nan=False)+"\n")
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def log_request(self,code="-",size="-"):prov(dict(kind="http",url="http://"+str(self.headers.get("Host"))+self.path,method=self.command,status=int(code) if str(code).isdigit() else str(code)))
srv=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(dist)));Thread(target=srv.serve_forever,daemon=True).start();base=f"http://127.0.0.1:{srv.server_port}";url=base+entry
events=[];screens=[];crops=[];errors=[];requests=[];console=[];dialogs=[];metrics_rows=[];pointers=[];motions=[];raw_rows=[];files=[];replacements=[];contexts=[];startup=[];peers=[];layouts=[];charts=[];exports=[];science=[];theme_proofs=[];screen_headings=[]
def step(title,**v):
 events.append(dict(step=title,**v));save("events.json",events);print(title,flush=True)
def snapshot(p):return p.evaluate("afmInspection.snapshot()")
def state(p):return snapshot(p)["state"]
def raw(p):return p.evaluate("k=>qaPeek(k)",key)
def codes(p):return p.evaluate("k=>{const s=qaPeek(k);return s===null?null:Array.from({length:s.length},(_,i)=>s.charCodeAt(i))}",key)
def counts(p):return p.evaluate("()=>({reads:qaReads,writes:qaWrites,attempts:qaAttempts})")
def writes(p):return counts(p)["writes"]
def metric_data(p):return p.evaluate("afmInspection.metrics()")
def wait(p):p.wait_for_function("window.afmInspection!==undefined&&!afmInspection.busy()",timeout=30000)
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
const K='bts.instrument.05-03.current.v1',area=localStorage,get=Storage.prototype.getItem,set=Storage.prototype.setItem,clear=Storage.prototype.clear;
window.qaReads=0;window.qaWrites=0;window.qaAttempts=0;window.qaDeny=DENY;window.qaQuota=false;window.qaSuppress=false;window.qaStoreEvents=[];window.qaGL=[];window.qaBlobs=[];
window.qaPeek=k=>get.call(area,k);window.qaExternalSet=(k,v)=>set.call(area,k,v);window.qaExternalClear=()=>clear.call(area);
Storage.prototype.getItem=function(k){if(this===area&&k===K){qaReads++;if(qaDeny)throw Error('test-only read denial')}return get.call(this,k)};
Storage.prototype.setItem=function(k,v){if(this===area&&k===K){qaAttempts++;if(qaQuota)throw new DOMException('test-only quota','QuotaExceededError');const q=set.call(this,k,v);qaWrites++;return q}return set.call(this,k,v)};
window.addEventListener('storage',e=>{const relevant=e.isTrusted&&e.storageArea===area&&(e.key===K||e.key===null);qaStoreEvents.push({key:e.key,trusted:e.isTrusted,relevant,clear:e.newValue===null,suppressed:relevant&&qaSuppress});if(relevant&&qaSuppress)e.stopImmediatePropagation()},true);
for(const type of ['webglcontextlost','webglcontextrestored'])document.addEventListener(type,e=>{if(e.target.id==='instrument')qaGL.push({type,trusted:e.isTrusted,lost:e.target.getContext('webgl2').isContextLost()})},true);
const nativeCreate=URL.createObjectURL.bind(URL),nativeRevoke=URL.revokeObjectURL.bind(URL);window.qaRevokes=[];URL.createObjectURL=blob=>{const u=nativeCreate(blob);if(blob.type==='text/javascript'){const row={url:u,bytes:blob.size,type:blob.type,sha256:null};qaBlobs.push(row);blob.arrayBuffer().then(b=>crypto.subtle.digest('SHA-256',b)).then(v=>row.sha256=[...new Uint8Array(v)].map(n=>n.toString(16).padStart(2,'0')).join(''))}return u};URL.revokeObjectURL=u=>{qaRevokes.push(u);return nativeRevoke(u)};
let viewer;const observed=new WeakSet(),SOURCE='Original_DimensionIcon_metric_source';
window.qaFrame=null;window.qaRenderSeq=0;window.qaTrack=false;window.qaUnderlying=[];window.qaBoundary=[];window.qaCallback=[];window.qaCBID=0;window.qaActiveCB=null;window.qaRenderer=null;window.qaHoldShared=false;window.qaSharedResume=null;
const visible=o=>{if(!o)return false;for(;o;o=o.parent)if(!o.visible)return false;return true};
function passive(scene,camera){const root=scene.getObjectByName(SOURCE),math=scene.getObjectByName('Authored_geometric_dilation_display'),c=document.querySelector('#instrument'),id=x=>document.querySelector(x);
 const labels=scene.children.filter(x=>x.name.startsWith('Authored_label_')||x.name.startsWith('Authored_scale_')).map(x=>({name:x.name,uuid:x.uuid,visible:visible(x)}));
 return {sceneUUID:scene.uuid,cameraUUID:camera.uuid,sourceUUID:root?.uuid??null,mathUUID:math?.uuid??null,sourceVisible:visible(root),mathVisible:visible(math),shellVisible:visible(root?.getObjectByName('AVH_SHELL')),couponUUID:root?.getObjectByName('silicon_coupon')?.uuid??null,couponVisible:visible(root?.getObjectByName('silicon_coupon')),headVisible:visible(root?.getObjectByName('ENGAGE_HEAD')),parkVisible:visible(scene.getObjectByName('Authored_dry_parking_shelf')),labels,canvasVisible:getComputedStyle(c).visibility==='visible'&&c.dataset.unrecoveredGraphics!=='held',canvasHeld:c.dataset.unrecoveredGraphics==='held',identity:id('#coupon-id').textContent,custody:id('#custody').textContent,sourceStatus:id('#source-status').textContent,resultStatus:id('#result-status').textContent,profile:id('#line-chart').textContent,rawExportDisabled:id('#export').disabled,resultExportDisabled:id('#export-result').disabled,gridExportDisabled:id('#export-grid').disabled,journalRows:id('#journal').children.length}
}
window.qaPassive=()=>qaFrame?passive(qaFrame.scene,qaFrame.camera):null;
Object.defineProperty(window,'BTSViewer',{configurable:true,get:()=>viewer,set(value){if(!value?.attach){viewer=value;return}viewer=Object.freeze({...value,attach(renderer){const r=value.attach(renderer);if(r.domElement?.id==='instrument'&&!observed.has(r)){observed.add(r);qaRenderer=r;const attached=r.render.bind(r);r.render=(scene,camera)=>{const pre=qaTrack?{callbackId:qaActiveCB,raw:get.call(area,K),...passive(scene,camera)}:null;const result=attached(scene,camera);qaFrame={scene,camera,sequence:++qaRenderSeq};if(pre)qaUnderlying.push({...pre,sequence:qaRenderSeq});return result}}return r}})}});
window.qaInstallBoundary=()=>{const r=qaRenderer,f=qaFrame,station=r?.render;if(!r||!f||r.domElement!==document.querySelector('#instrument')||typeof station!=='function')throw Error('Actual attached renderer absent');const guard=Function.prototype.toString.call(station);if(!guard.includes('if(active)return false')||!guard.includes('permit()!==true')||!guard.includes('attached(...args)'))throw Error('Actual final station guard missing');
 const capture=(scene,camera)=>({sequence:qaRenderSeq,raw:get.call(area,K),reads:qaReads,writes:qaWrites,sameScene:scene===qaFrame?.scene,sameCamera:camera===qaFrame?.camera,...passive(scene,camera)});
 r.render=function(scene,camera){if(!qaTrack)return station.call(this,scene,camera);const w={callbackId:qaActiveCB,receiver:this===r,before:capture(scene,camera),returned:null,thrown:null};try{const x=station.call(this,scene,camera);w.returned=x??null;return x}catch(e){w.thrown=String(e);throw e}finally{w.after=capture(scene,camera);qaBoundary.push(w)}};
 return {guard,attached:r.domElement.hasAttribute('data-bts-3d'),sequence:f.sequence,...passive(f.scene,f.camera)}
};
const nativeRAF=requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>{const source=Function.prototype.toString.call(fn);const shared=qaTrack&&source.includes('renderer.render(...last)')&&source.includes('canvas.isConnected')&&source.includes('getScissorTest'),w=shared?{id:++qaCBID,source,scheduledSequence:qaRenderSeq,ran:false,held:false}:null;if(w)qaCallback.push(w);
 const run=t=>{const prior=qaActiveCB;if(w){w.ran=true;w.sequenceBefore=qaRenderSeq;w.rawBefore=get.call(area,K);qaActiveCB=w.id}try{return fn(t)}finally{if(w){w.sequenceAfter=qaRenderSeq;w.rawAfter=get.call(area,K);qaActiveCB=prior}}};
 return nativeRAF(t=>{if(w&&qaHoldShared){w.held=true;w.heldTime=t;qaSharedResume=()=>{qaHoldShared=false;qaSharedResume=null;nativeRAF(run)};return}return run(t)})
};
window.qaResetTheme=()=>{qaTrack=true;qaUnderlying=[];qaBoundary=[];qaCallback=[];qaSharedResume=null};
})()"""
def ctx(browser,viewport=None,deny=False,stored=None):
 opts={} if stored is None else {"storage_state":{"cookies":[],"origins":[{"origin":base,"localStorage":[{"name":key,"value":stored}]}]}}
 c=browser.new_context(viewport=viewport or {"width":1440,"height":1080},device_scale_factor=1,color_scheme="dark",accept_downloads=True,**opts)
 c.add_init_script(INIT.replace("DENY","true" if deny else "false"))
 return c
def attach_native_blob_monitor(c,p,receipt):
 # This is a passive Chromium DevTools observer on the one intercepted page.
 # No evaluate/import/execute, breakpoint, pause, exception policy or route through CDP.
 monitor=c.new_cdp_session(p);rows=[];receipt.update(monitor=monitor,rows=rows,collecting=True)
 def retain(method,raw):
  if not receipt["collecting"]:return # Passive window ended after genuine scan and source query.
  if method.startswith("Debugger.") and not raw.get("url","").startswith("blob:"):return
  rows.append(dict(method=method,params=raw));save("verified-blob-cdp-events.json",rows)
 for method in ("Runtime.executionContextCreated","Runtime.executionContextDestroyed","Runtime.executionContextsCleared","Debugger.scriptParsed","Debugger.scriptFailedToParse"):
  monitor.on(method,lambda raw,method=method:retain(method,raw))
 save("verified-blob-cdp-events.json",rows)
 receipt["enable"]={"Runtime.enable":monitor.send("Runtime.enable"),"Debugger.enable":monitor.send("Debugger.enable")}
 save("verified-blob-cdp-enable.json",receipt["enable"])
def finish_native_blob_monitor(receipt,st):
 monitor=receipt["monitor"];rows=receipt["rows"];b=st["blobs"][0];u=b["url"]
 frame=monitor.send("Page.getFrameTree")
 # Strict actual native script parse: exactly one actual Blob module; no failed/foreign/extra.
 parses=[x for x in rows if x["method"].startswith("Debugger.")]
 partial=dict(page=st["label"],entry=url,blob=b,revocations=st["revocations"],enable=receipt["enable"],frameTree=frame,events=list(rows))
 save("verified-blob-cdp-source.json",partial)
 assert len(parses)==1 and parses[0]["method"]=="Debugger.scriptParsed" and parses[0]["params"]["url"]==u,parses
 parse=parses[0]["params"];assert parse.get("isModule") is True and parse.get("scriptId") and isinstance(parse.get("executionContextId"),int),parse
 # Native debugger retains the compiled script text, retrieved once by the actual scriptId.
 source_command={"method":"Debugger.getScriptSource","params":{"scriptId":parse["scriptId"]}}
 source=monitor.send(source_command["method"],source_command["params"])
 raw=source["scriptSource"].encode("utf-8");(out/"verified-blob-native-source.mjs").write_bytes(raw)
 partial.update(sourceCommand=source_command,sourceResult=source,sourceFile="verified-blob-native-source.mjs",sourceBytes=len(raw),sourceSHA=sha(raw),events=list(rows))
 save("verified-blob-cdp-source.json",partial)
 assert len(raw)==6611 and sha(raw)=="76dede75967dc808bfb4fe68ce44b16bc028725208f5c43bfa9ee54474ca682a" and raw==(dist/"equipment-prototypes/05-03/current/solver.mjs").read_bytes()
 # Reconstruct the native execution-context lifecycle at parse time, not a guessed frame.
 active={};at_parse=None
 for row in rows:
  method,params=row["method"],row["params"]
  if method=="Runtime.executionContextCreated":active[params["context"]["id"]]=params["context"]
  elif method=="Runtime.executionContextDestroyed":active.pop(params["executionContextId"],None)
  elif method=="Runtime.executionContextsCleared":active.clear()
  elif row is parses[0]:at_parse=active.get(parse["executionContextId"])
 main=frame["frameTree"]["frame"];assert main["url"]==url and main.get("parentId") is None and main["id"] and at_parse is not None and active.get(parse["executionContextId"])==at_parse
 aux=at_parse.get("auxData",{});assert at_parse["origin"]==base and aux.get("isDefault") is True and aux.get("type")=="default" and aux.get("frameId")==main["id"]
 assert len([x for x in rows if x["method"].startswith("Debugger.")])==1
 receipt["collecting"]=False
 partial.update(contextAtParse=at_parse,mainFrame=main,events=list(rows),captureWindow="Before navigation through completed trusted scan and native source query; passive observer ends before page close.");save("verified-blob-cdp-source.json",partial)
 monitor.detach()
 # No claim of network request/response here. The original Playwright receipts remain separate.
def page_new(c,label,ready=True,route=None,native_blob=None):
 p=c.new_page()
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
 if native_blob is not None:
  assert label=="verified-blob" and ready and route is not None;attach_native_blob_monitor(c,p,native_blob)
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
 p.locator("#instrument").scroll_into_view_if_needed();q=p.evaluate("""([n,v])=>{const c=document.querySelector('#instrument'),point=afmInspection.project(n,v),r=c.getBoundingClientRect(),[x,y]=point;return {point:[x,y],depth:point[2],ndc:[2*(x-r.x)/r.width-1,1-2*(y-r.y)/r.height],inner:[innerWidth,innerHeight],owned:document.elementFromPoint(x,y)===c}}""",[n,v]);assert q["owned"] and all(abs(v)<1 for v in q["ndc"]) and abs(q["depth"])<1 and all(0<v<q["inner"][i] for i,v in enumerate(q["point"])),q;return q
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
 path=(out/n).resolve();b=path.read_bytes();w=writes(p);id={"json":"import-file","repair":"repair-file","grid":"grid-file"}[kind];button={"json":"#import-btn","repair":"#repair-btn","grid":"#assign-grid"}[kind];prior=codes(p)
 p.evaluate("""([k,id])=>{window.qaFiles=[];for(const type of ['input','change'])document.addEventListener(type,function listener(e){if(e.target.id!==id)return;document.removeEventListener(type,listener,true);const f=[...(e.target.files??[])],s=qaPeek(k),q={type,trusted:e.isTrusted,target:e.target.id,codes:s===null?null:Array.from({length:s.length},(_,i)=>s.charCodeAt(i)),writes:qaWrites,files:f.map(x=>({name:x.name,size:x.size,type:x.type,sha256:null,error:null}))};qaFiles.push(q);f.forEach((x,i)=>Blob.prototype.arrayBuffer.call(x).then(v=>crypto.subtle.digest('SHA-256',v)).then(v=>q.files[i].sha256=[...new Uint8Array(v)].map(z=>z.toString(16).padStart(2,'0')).join(''),err=>q.files[i].error=String(err)))},true)}""",[key,id])
 with p.expect_file_chooser(timeout=15000) as chooser:p.locator(button).click()
 if synthetic:chooser.value.set_files(dict(name=path.name,mimeType="application/json",buffer=b))
 else:chooser.value.set_files(str(path))
 p.wait_for_function("qaFiles.length===2&&qaFiles.every(x=>x.files.every(f=>f.sha256||f.error))",timeout=15000);rows=p.evaluate("qaFiles");q=dict(name=n,kind=kind,synthetic=synthetic,events=rows,fileSHA=sha(b),bytes=len(b));files.append(q);save("native-files.json",files)
 assert [x["type"] for x in rows]==["input","change"] and all(x["trusted"]!=synthetic and x["target"]==id and x["writes"]==w and x["codes"]==prior and len(x["files"])==1 and x["files"][0]["name"]==path.name and x["files"][0]["size"]==len(b) and x["files"][0]["sha256"]==sha(b) and x["files"][0]["error"] is None for x in rows),q
 assert all(x["files"][0]["type"]=="application/json" for x in rows)
 if answer is not None:decide(p,answer)
def probe(p):return p.evaluate("k=>navigator.locks.request(k,{ifAvailable:true,mode:'exclusive'},l=>!!l)",key)
def lease_free(p):p.wait_for_function("async k=>!(await navigator.locks.query()).held.some(l=>l.name===k)",arg=key)
fixtures={x["name"]:x for x in json.loads((out/"node22-canonical.json").read_text())}
assert len(fixtures)==12 and (out/"node22-canonical.json").read_bytes()==(out/"node24-canonical.json").read_bytes()
for n,x in fixtures.items():(out/("fixture-"+n+".json")).write_bytes(x["raw"].encode())
def fixture_current(p,n):assert raw(p)==fixtures[n]["raw"] and snapshot(p)==json.loads(fixtures[n]["raw"]);return raw(p)
def theme_observation(p):
 # No public station getter in this passive receipt; raw from original Storage get.
 return p.evaluate("""async k=>({callbacks:qaCallback,boundary:qaBoundary,underlying:qaUnderlying,sequence:qaRenderSeq,raw:qaPeek(k),writes:qaWrites,reads:qaReads,passive:qaPassive(),held:(await navigator.locks.query()).held.filter(x=>x.name===k).map(x=>x.name),storage:qaStoreEvents})""",key)
def same_identity(a,b):return all(a[k]==b[k] for k in ("sceneUUID","cameraUUID","sourceUUID","mathUUID","couponUUID"))
def exact_callback(c):return c["ran"] and all(x in c["source"] for x in ("renderer.render(...last)","canvas.isConnected","getScissorTest"))
def healthy_theme(p,target,ident,read_only=False):
 old=raw(p);w=writes(p);p.evaluate("qaResetTheme()");theme(p,target)
 p.wait_for_function("qaCallback.some(x=>x.ran&&Number.isInteger(x.sequenceAfter))");p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
 o=theme_observation(p);assert o["callbacks"] and o["raw"]==old and o["writes"]==w and o["held"]==[key] and o["passive"]["sourceVisible"] and o["passive"]["canvasVisible"] and same_identity(o["passive"],ident)
 for cb in o["callbacks"]:
  assert exact_callback(cb) and cb["rawBefore"]==cb["rawAfter"]==old and cb["sequenceAfter"]==cb["sequenceBefore"]+1
  bs=[x for x in o["boundary"] if x["callbackId"]==cb["id"]];u=[x for x in o["underlying"] if x["callbackId"]==cb["id"]];assert len(bs)==len(u)==1
  b=bs[0];before,after=b["before"],b["after"];assert b["receiver"] and b["returned"] is True and b["thrown"] is None and before["sameScene"] and before["sameCamera"] and after["sameScene"] and after["sameCamera"] and before["reads"]+1==after["reads"] and before["writes"]==after["writes"]==w and before["raw"]==after["raw"]==u[0]["raw"]==old and before["sequence"]==cb["sequenceBefore"] and after["sequence"]==u[0]["sequence"]==cb["sequenceAfter"]
  assert all(same_identity(x,ident) and x["sourceVisible"] and x["couponVisible"] and x["canvasVisible"] for x in (before,after,u[0]))
 theme_proofs.append(dict(name=("read-only-" if read_only else "healthy-")+target,evidence=o));save("theme-proof.json",theme_proofs);step("actual original attached healthy callback "+target)
def stale_theme(p,peer,ident,external):
 old=raw(p);w=writes(p);p.evaluate("()=>{qaResetTheme();qaHoldShared=true;qaSuppress=true}")
 target="light" if p.locator("html").get_attribute("data-theme")=="dark" else "dark"
 # Deliberate controlled interleaving. Genuine trusted control changes theme;
 # the existing original shared callback is scheduled but held by the test
 # wrapper until a different actual page writes and reads B.
 p.locator("#theme").click()
 p.wait_for_function("qaCallback.some(x=>x.held&&!x.ran)&&typeof qaSharedResume==='function'");p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");pre=theme_observation(p);assert pre["raw"]==old and pre["held"]==[key] and pre["passive"]["sourceVisible"] and pre["passive"]["couponVisible"] and pre["passive"]["canvasVisible"] and same_identity(pre["passive"],ident)
 peer.evaluate("([k,v])=>qaExternalSet(k,v)",[key,external]);assert raw(peer)==external
 p.wait_for_function("qaStoreEvents.some(x=>x.suppressed&&x.relevant)")
 drift=theme_observation(p);assert drift["raw"]==external and drift["passive"]["sourceVisible"] and drift["passive"]["canvasVisible"] and drift["writes"]==w and drift["held"]==[key] and drift["sequence"]==pre["sequence"]
 p.evaluate("qaSharedResume()");p.wait_for_function("qaCallback.some(x=>x.ran&&Number.isInteger(x.sequenceAfter))")
 lease_free(p);o=theme_observation(p);assert o["raw"]==external and o["writes"]==w and o["held"]==[] and o["sequence"]==drift["sequence"]
 assert len(o["callbacks"])==1 and len([x for x in o["boundary"] if x["callbackId"] is not None])==1 and not [x for x in o["underlying"] if x["callbackId"] is not None]
 cb=o["callbacks"][0];b=next(x for x in o["boundary"] if x["callbackId"]==cb["id"]);before,after=b["before"],b["after"]
 assert exact_callback(cb) and cb["held"] and cb["rawBefore"]==cb["rawAfter"]==external and cb["sequenceBefore"]==cb["sequenceAfter"]==drift["sequence"] and cb["scheduledSequence"]<=drift["sequence"] and b["returned"] is False and b["thrown"] is None and b["receiver"] and before["sameScene"] and before["sameCamera"] and after["sameScene"] and after["sameCamera"] and before["reads"]+1==after["reads"] and before["writes"]==after["writes"]==w and before["raw"]==after["raw"]==external and before["sourceVisible"] and before["couponVisible"] and before["canvasVisible"]
 assert same_identity(before,ident) and same_identity(after,ident) and same_identity(o["passive"],ident)
 for a in (after,o["passive"]):
  assert not a["sourceVisible"] and not a["mathVisible"] and not a["shellVisible"] and not a["couponVisible"] and not a["headVisible"] and not a["parkVisible"] and all(not q["visible"] for q in a["labels"]) and a["canvasHeld"] and not a["canvasVisible"] and a["identity"]==a["custody"]=="Unknown saved state" and "No durable state recovered" in a["sourceStatus"] and "No durable state recovered" in a["resultStatus"] and "No current ideal acquisition" in a["profile"] and a["rawExportDisabled"] and a["resultExportDisabled"] and a["gridExportDisabled"] and a["journalRows"]==0
 # First own getter only AFTER passive DOM/actual scene and lease evidence.
 diag=p.evaluate("()=>({snapshot:afmInspection.snapshot(),metrics:afmInspection.metrics(),receipt:afmInspection.receipt(),frames:afmInspection.frames(),sample:afmInspection.sample(),result:afmInspection.result(),projection:afmInspection.project('silicon_coupon'),writable:afmInspection.writable(),canExport:afmInspection.canExport()})")
 assert diag["snapshot"] is None and diag["receipt"] is None and diag["frames"] is None and diag["sample"] is None and diag["result"] is None and diag["projection"] is None and not diag["writable"] and not diag["canExport"] and not diag["metrics"]["known"] and diag["metrics"]["sourceRoot"] is None
 theme_proofs.append(dict(name="stale-peer-before-callback",deliberateInterleaving=True,pre=pre,drift=drift,evidence=o,firstSubsequentPublicGetters=diag,peerExactRaw=raw(peer)));save("theme-proof.json",theme_proofs);shot(p,"shared-stale-unknown");step("actual original attached deferred stale refusal before getter",sequence=o["sequence"],oldSHA=hs(old),peerSHA=hs(external),writes=w)
REPLACEMENT_TEXT={"grid":"Exact input grid assigned by explicit consent; same dry fixture, no measured acquisition.","repair":"Damaged record repaired after explicit validation.","new":"New original ideal witness started.","session":"Session restored after explicit consent and exact input replay."}
def validate_replacement_text():
 source=(dist/"equipment-prototypes/05-03/current/app.mjs").read_text()
 expected="show(grid?"+json.dumps(REPLACEMENT_TEXT["grid"])+":repair?"+json.dumps(REPLACEMENT_TEXT["repair"])+":newWitness?"+json.dumps(REPLACEMENT_TEXT["new"])+":"+json.dumps(REPLACEMENT_TEXT["session"])+");"
 assert source.count(expected)==1 and all(source.count(json.dumps(v))==1 for v in REPLACEMENT_TEXT.values())
 save("replacement-source-contract.json",dict(sourceSHA=sha(source.encode()),strings=REPLACEMENT_TEXT,exactExpression=expected))
def watch_replace(p,expected):
 p.evaluate("""([k,expected])=>{const raf=window.requestAnimationFrame,event=document.querySelector('#event'),button=document.querySelector('#replacement-confirm');const q={expected,orderedRequests:0,orderedCallbacks:0,confirm:null,immediate:null};window.qaReplace=q;q.read=()=>{const raw=qaPeek(k);return {codes:raw===null?null:Array.from({length:raw.length},(_,i)=>raw.charCodeAt(i)),snapshot:afmInspection.snapshot(),metrics:afmInspection.metrics(),busy:afmInspection.busy(),writable:afmInspection.writable(),focus:document.activeElement===event,eventText:event.textContent,writes:qaWrites,actualLost:document.querySelector('#instrument').getContext('webgl2').isContextLost(),at:performance.now()}};q.before=q.read();window.requestAnimationFrame=function(cb){if(cb.name!=='orderedTick')return raf.call(window,cb);q.orderedRequests++;return raf.call(window,t=>{q.orderedCallbacks++;cb(t)})};button.addEventListener('click',e=>{q.confirm={trusted:e.isTrusted,target:e.target===button,detail:e.detail,open:document.querySelector('#replacement-consent').open}},{capture:true,once:true});const observer=new MutationObserver(()=>{if(q.immediate===null&&event.textContent===expected)q.immediate=q.read()});observer.observe(event,{childList:true,characterData:true,subtree:true});q.finish=()=>new Promise(resolve=>raf.call(window,t=>{const observed=q.read();observed.rafTime=t;observer.disconnect();window.requestAnimationFrame=raf;resolve({expected:q.expected,before:q.before,immediate:q.immediate,observed,confirm:q.confirm,orderedRequests:q.orderedRequests,orderedCallbacks:q.orderedCallbacks,restored:window.requestAnimationFrame===raf})}))}""",[key,expected])
def replacement(p,n,prior,current,keyboard=False,damaged=False):
 try:p.wait_for_function("qaReplace.immediate!==null",timeout=30000)
 except Exception as error:
  # Passive failure evidence before rethrow. Never construct an immediate or
  # call the station's live public getters in place of the missed observer.
  passive=p.evaluate("""k=>{const q=window.qaReplace,c=document.querySelector('#instrument'),f=qaFrame,raw=qaPeek(k),scene=f?.scene,pose=[];for(const n of ['Original_DimensionIcon_metric_source','SPECIMEN_COUPON','silicon_coupon','ENGAGE_HEAD','ACCESS_HATCH','AVH_SHELL','Authored_geometric_dilation_display']){const o=scene?.getObjectByName(n);pose.push(o?{name:n,uuid:o.uuid,parent:o.parent?.name??null,local:o.position.toArray(),quaternion:o.quaternion.toArray(),world:o.getWorldPosition(o.position.clone()).toArray(),visible:o.visible}:null)}return {expected:q?.expected??null,observerImmediate:q?.immediate??null,confirm:q?.confirm??null,orderedRequests:q?.orderedRequests??null,orderedCallbacks:q?.orderedCallbacks??null,eventText:document.querySelector('#event').textContent,authorityText:document.querySelector('#authority').textContent,custody:document.querySelector('#custody').textContent,sourceStatus:document.querySelector('#source-status').textContent,activeElement:document.activeElement?.id,dialogOpen:document.querySelector('#replacement-consent').open,rawCodes:raw===null?null:Array.from({length:raw.length},(_,i)=>raw.charCodeAt(i)),reads:qaReads,writes:qaWrites,renderSequence:qaRenderSeq,actualLost:c.getContext('webgl2').isContextLost(),canvasHeld:c.dataset.unrecoveredGraphics,passiveScene:qaPassive(),pose,camera:f?{uuid:f.camera.uuid,position:f.camera.position.toArray(),quaternion:f.camera.quaternion.toArray(),zoom:f.camera.zoom}:null}}""",key)
  save(n+"-replacement-timeout.json",dict(case=n,error=str(error),passive=passive))
  (out/(n+"-replacement-timeout.html")).write_text(p.content());p.screenshot(path=out/(n+"-replacement-timeout.png"),full_page=True)
  raise
 r=p.evaluate("qaReplace.finish()");r["case"]=n
 for phase in ("before","immediate","observed"):
  q=r[phase];cs=q.pop("codes");d=None if cs is None else b"".join(c.to_bytes(2,"little") for c in cs);bad=damaged and phase=="before";b=d if bad or d is None else d.decode("utf-16le","surrogatepass").encode();f=n+"-"+phase+(".utf16le.bin" if bad else ".json")
  if b is not None:(out/f).write_bytes(b)
  q.update(rawFile=f if b is not None else None,rawSHA=sha(b) if b is not None else None,rawBytes=len(b) if b is not None else None)
 replacements.append(r);save("replacements.json",replacements);a,b,c=r["before"],r["immediate"],r["observed"]
 assert r["confirm"]["trusted"] and r["confirm"]["target"] and r["confirm"]["open"] and (r["confirm"]["detail"]==0 if keyboard else r["confirm"]["detail"]>=1) and r["orderedRequests"]==r["orderedCallbacks"]==0 and b["writes"]==c["writes"]==a["writes"]+1 and r["restored"] and r["expected"] in REPLACEMENT_TEXT.values() and b["eventText"]==c["eventText"]==r["expected"]
 assert (a["rawFile"] is None if prior is None else (out/a["rawFile"]).read_bytes()==prior) and (out/b["rawFile"]).read_bytes()==(out/c["rawFile"]).read_bytes()==current.encode()
 assert b["snapshot"]==c["snapshot"]==json.loads(current) and all(b["metrics"][k]==c["metrics"][k] for k in ("body","coupon","head","hatch","math")) and b["at"]<c["at"] and all(not z["busy"] and z["writable"] and z["focus"] and not z["actualLost"] for z in (b,c))
 if damaged:assert a["snapshot"] is None and a["metrics"]["sourceRoot"] is None
 else:assert a["metrics"]["sourceRoot"]==b["metrics"]["sourceRoot"] and body_identity(a["metrics"])==body_identity(b["metrics"])
 step("actual canonical replacement "+n,receipt=r)
def import_fixture(p,name,n,keyboard=False):
 prior=raw(p);watch_replace(p,REPLACEMENT_TEXT["session"]);upload(p,"fixture-"+name+".json",answer="keyboard" if keyboard else True);v=fixture_current(p,name);replacement(p,n,prior.encode() if prior is not None else None,v,keyboard=keyboard)
def new_record(p,n):
 prior=raw(p);watch_replace(p,REPLACEMENT_TEXT["new"]);p.locator("#new-btn").click();decide(p,True);v=fixture_current(p,"initial");replacement(p,n,prior.encode() if prior is not None else None,v)
def loss(p):
 p.evaluate("()=>{qaGL=[];const c=document.querySelector('#instrument');window.qaLoss=c.getContext('webgl2').getExtension('WEBGL_lose_context');if(!qaLoss)throw Error('actual loss extension unavailable');qaLoss.loseContext()}");p.wait_for_function("document.querySelector('#instrument').getContext('webgl2').isContextLost()&&qaGL.some(x=>x.trusted&&x.lost)");lease_free(p)
def passive_graphics(p):
 # Only native context, existing inert DOM and test-only readback; no afmInspection calls.
 return p.evaluate("""k=>{const c=document.querySelector('#instrument');return {raw:qaPeek(k),writes:qaWrites,attempts:qaAttempts,actualLost:c.getContext('webgl2').isContextLost(),canvasHeld:c.dataset.unrecoveredGraphics,inert:c.inert,hidden:c.getAttribute('aria-hidden'),cursorDisabled:document.querySelector('#cursor').disabled,sequence:qaRenderSeq,body:qaPassive(),at:performance.now()}}""",key)
def held_graphics_receipt(p,name,before):
 held=passive_graphics(p)
 result=dict(name=name,before=before,held=held)
 save(name+"-held-graphics.json",result)
 assert held["actualLost"] and held["canvasHeld"]=="held" and held["inert"] and held["hidden"]=="true" and held["cursorDisabled"] is True and held["body"]["canvasVisible"] is False
 assert not before["actualLost"] and before["canvasHeld"]=="clear" and before["raw"]==held["raw"] and before["writes"]==held["writes"] and before["attempts"]==held["attempts"] and before["at"]<held["at"]
 assert before["body"]["sourceUUID"]==held["body"]["sourceUUID"] and before["body"]["couponUUID"]==held["body"]["couponUUID"]
 return result
def restore(p,known=True):
 p.evaluate("qaLoss.restoreContext()");p.wait_for_function("!document.querySelector('#instrument').getContext('webgl2').isContextLost()&&document.querySelector('#instrument').dataset.unrecoveredGraphics==='clear'"+("&&afmInspection.writable()" if known else "&&afmInspection.snapshot()===null"),timeout=30000);ev=p.evaluate("qaGL");assert ev==[dict(type="webglcontextlost",trusted=True,lost=True),dict(type="webglcontextrestored",trusted=True,lost=False)];return ev
def norm(v):q=math.sqrt(sum(x*x for x in v));return [x/q for x in v]
def cross(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
def label_crop(p,im,rect,n,obj,w,h):
 q=p.evaluate("([n,a])=>a.map(v=>afmInspection.project(n,v))",[obj,[[-w/2,h/2,0],[w/2,h/2,0],[-w/2,-h/2,0],[w/2,-h/2,0]]]);q=[[v[0]-rect["x"],v[1]-rect["y"]] for v in q];a,b,c,d=q;bounds=[min(x[0] for x in q),min(x[1] for x in q),max(x[0] for x in q),max(x[1] for x in q)];pw,ph=round(math.dist(a,b)),round(math.dist(a,c));assert 1<bounds[0]<bounds[2]<1599 and 1<bounds[1]<bounds[3]<1339 and pw>40 and ph>25,(n,bounds,pw,ph)
 af=((b[0]-a[0])/pw,(c[0]-a[0])/ph,a[0],(b[1]-a[1])/pw,(c[1]-a[1])/ph,a[1]);tile=im.transform((pw,ph),Image.Transform.AFFINE,af,resample=Image.Resampling.BILINEAR);f=n+".png";tile.save(out/f)
 bright=lambda x:x[0]>=175 and x[1]>=150 and x[2]>=115;dark=lambda x:max(x)<=80
 mx=max(6,round(pw*.06));my=max(6,round(ph*.08));pts=[(x,y) for y in range(my,ph-my) for x in range(mx,pw-mx) if bright(tile.getpixel((x,y)))];gh=max(y for x,y in pts)-min(y for x,y in pts)+1 if pts else 0;dk=sum(dark(tile.getpixel((x,y))) for y in range(my,ph-my) for x in range(mx,pw-mx))/max(1,(pw-2*mx)*(ph-2*my));v=dict(name=f,sha256=sha((out/f).read_bytes()),glyphHeight=gh,darkFraction=dk,bounds=bounds,sourceLabel=obj,projectedWidth=pw,projectedHeight=ph);crops.append(v);save("crops.json",crops);assert gh>=14 and dk>=.4,v;return v

def body_identity(g):
 return {k:{f:g[k][f] for f in ("name","uuid","parent")} for k in ("body","coupon","head","hatch","beam","tip","chuck","screen")}
def record(p,n,expected=None):
 v=raw(p);assert isinstance(v,str) and snapshot(p)==json.loads(v)
 d=p.evaluate(r"""async()=>{const s=afmInspection.sample(),r=afmInspection.result(),e=afmInspection.snapshot(),hash=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('');let grid=null,csv=null;if(r){grid={schema:'bts.topography-grid.v1',sampleId:r.sampleId,revision:r.revision,units:'nm',frame:r.frame,pitchNm:r.pitchNm,heightsNm:r.apparentHeightsNm,validIndex:r.validIndex,provenance:'AFM 05-03 APPARENT surface (already tip-dilated). Not ground truth.'};const y=Math.floor((r.coordinatesNm.length-1)/2);csv=['sample_id,revision,x_nm,y_nm,input_nm,apparent_nm,valid',...r.coordinatesNm.map((x,i)=>['"'+r.sampleId.replaceAll('"','""')+'"',r.revision,x,r.coordinatesNm[y],r.inputHeightsNm[y][i],r.apparentHeightsNm[y][i],Number(i>=r.validIndex.first&&i<=r.validIndex.last&&y>=r.validIndex.first&&y<=r.validIndex.last)].join(','))].join('\n')+'\n'}return {sampleSHA:await hash(JSON.stringify(s)),resultSHA:r?await hash(JSON.stringify(r)):null,apparentGridSHA:grid?await hash(JSON.stringify(grid)):null,profileCsvSHA:csv?await hash(csv):null,metrics:r?.metrics??null,flags:e.flags}}""")
 if expected:assert v==fixtures[expected]["raw"] and d==fixtures[expected]["derived"],(n,d,fixtures[expected]["derived"])
 q=dict(name=n,raw=v,derived=d);raw_rows.append(q);save("browser-raw-rows.json",raw_rows);(out/("browser-"+n+".json")).write_bytes(v.encode());return q
def science_check(p,n,width=None,peak=None):
 r=p.evaluate("afmInspection.result()");s=p.evaluate("afmInspection.sample()");g=metric_data(p);e=snapshot(p);R=r["tip"]["radiusNm"];z=s["heightsNm"];N=len(z);dx=s["pitchNm"];m=math.ceil(R/dx-1e-12)
 assert r["units"]=="nm" and r["sampleId"]==s["sampleId"] and r["parentRevision"]==s["revision"] and r["revision"]==s["revision"]+1 and r["validIndex"]==dict(first=m,last=N-1-m) and r["inputHeightsNm"]==z and r["metrics"]["validPixels"]==(N-2*m)**2 and not r["calibration"]["validatedHardware"] and not e["flags"]["physicalMeasurement"]
 cap=[(a,b,(a*a+b*b)*dx*dx/(R+math.sqrt(max(0,R*R-(a*a+b*b)*dx*dx))) if R else 0) for a in range(-math.floor(R/dx+1e-12),math.floor(R/dx+1e-12)+1) for b in range(-math.floor(R/dx+1e-12),math.floor(R/dx+1e-12)+1) if (a*a+b*b)*dx*dx<=R*R+1e-12]
 probes=[]
 for x,y in [(x,N//2) for x in range(N)]+[(0,0),(N-1,N-1),(m,m),(N-1-m,N-1-m)]:
  a=max(z[y][x],max(z[y+b][x+a]-h for a,b,h in cap if 0<=x+a<N and 0<=y+b<N));b=r["apparentHeightsNm"][y][x];assert abs(a-b)<=1e-10;probes.append([x,y,a,b])
 vals=[v for row in r["apparentHeightsNm"][m:N-m] for v in row[m:N-m]];mean=sum(vals)/len(vals);metrics=r["metrics"]
 assert abs(metrics["arealMeanNm"]-mean)<1e-10 and abs(metrics["SaNm"]-sum(abs(v-mean) for v in vals)/len(vals))<1e-10 and abs(metrics["SqNm"]-math.sqrt(sum((v-mean)**2 for v in vals)/len(vals)))<1e-10
 if width is not None:assert metrics["centerPositiveSpanNm"]==width
 if peak is not None:assert metrics["peakToValleyNm"]==peak
 expected_scale=.35/max((N-1)*dx,max(map(max,z))-min(map(min,z)))
 assert abs(g["math"]["scaleMPerNm"]-expected_scale)<1e-12 and g["math"]["vertexCount"]==N*N
 if width and e["state"]["settings"]["source"]=="ridge":
  w=e["state"]["settings"]["widthNm"];h=e["state"]["settings"]["heightNm"];continuous=w+2*math.sqrt(max(0,2*R*h-h*h)) if R else w
  assert abs(width-continuous)<=2*dx+1e-6
 else:continuous=None
 v=dict(name=n,R=R,N=N,dx=dx,margin=m,metrics=metrics,probes=probes,continuousWidthNm=continuous,scale=expected_scale,rawSHA=hs(raw(p)),flags=e["flags"]);science.append(v);save("science.json",science);step("actual independent ideal envelope "+n,R=R,width=metrics["centerPositiveSpanNm"],peak=metrics["peakToValleyNm"])
def exports_current(p,n,row):
 prior=raw(p);w=writes(p);r=p.evaluate("afmInspection.result()")
 for k,suffix,field in (("result",".json","resultSHA"),("grid",".json","apparentGridSHA"),("csv",".csv","profileCsvSHA")):
  f=n+"-"+k+suffix;download(p,"#export-"+k,f);b=(out/f).read_bytes();assert sha(b)==row["derived"][field] and raw(p)==prior and writes(p)==w
  if k=="result":assert json.loads(b)==r
  if k=="grid":assert json.loads(b)["provenance"].startswith("AFM 05-03 APPARENT surface") and json.loads(b)["validIndex"]==r["validIndex"]
  exports.append(dict(name=n,kind=k,file=f,sha256=sha(b),rawSHA=hs(prior),bytes=len(b)))
 save("exports.json",exports);step("actual exact native acquisition/grid/CSV "+n)
def watch_motion(p,perturb=False):
 p.evaluate("""perturb=>{const raf=window.requestAnimationFrame;window.qaMotion={frames:[],first:true,restore:()=>{window.requestAnimationFrame=raf;return window.requestAnimationFrame===raf}};window.requestAnimationFrame=function(cb){if(cb.name!=='orderedTick')return raf.call(window,cb);return raf.call(window,t=>{const before=afmInspection.busy(),used=perturb?(qaMotion.first?-1:t+1000):t,renderBefore=qaRenderSeq;qaMotion.first=false;cb(used);const g=afmInspection.metrics();if(before||afmInspection.busy())qaMotion.frames.push({nativeTime:t,usedTime:used,before,after:afmInspection.busy(),renderBefore,renderAfter:qaRenderSeq,source:g.sourceRoot,body:g.body,coupon:g.coupon,head:g.head,hatch:g.hatch,cursor:g.cursor,epochs:afmInspection.frames()?.map(x=>x.phase)})})}}""",perturb)
def verify_motion(p,n,label,g0,g1,perturb=False):
 r=p.evaluate("afmInspection.receipt()");seen=p.evaluate("qaMotion.frames");assert p.evaluate("qaMotion.restore()") is True
 assert r["operation"]==n and r["authoredDry"] and r["notPhysicalTiming"] and [x["phase"] for x in r["frames"]]==list(range(len(r["path"]))) and len(seen)>=2 and g0["sourceRoot"]==g1["sourceRoot"] and body_identity(g0)==body_identity(g1)
 part=r["part"];assert part==dict(load="coupon",engage="head",door="hatch",scan="cursor")[n]
 assert seen[0]["usedTime"]==-1 if perturb else all(x["nativeTime"]==x["usedTime"] for x in seen)
 if n=="load":
  a=g0["coupon"]["local"] if not state(p)["loaded"] else g1["coupon"]["local"];x,y,z=a;path=[a,[x,y+.003,z],[x,y+.003,.45],[x,y+.003,.53],[x,y,.53]]
  if state(p)["loaded"]:path=path[::-1]
  assert r["path"]==path and [v["coupon"]["local"] for v in r["frames"]]==path and g1["coupon"]["local"]==path[-1]
 if n=="door":assert all(abs(abs(x)-80*math.pi/180)<1e-12 or x==0 for x in r["path"]) and abs(r["path"][0]-r["path"][1])>1
 if n=="engage":assert .009999<math.dist(*r["path"])<.010001
 if n=="scan":
  N=len(p.evaluate("afmInspection.result().coordinatesNm"));assert r["path"]==[0,N-1,N,2*N-1,N*N-1] and [x["cursor"] for x in r["frames"]]==r["path"] and g1["cursor"]==N*N-1
 at=0;indices=[]
 for epoch in r["frames"][1:]:
  fields=("body","coupon","head","hatch","cursor") if n=="scan" else ("body","coupon","head","hatch")
  j=next((i for i in range(at,len(seen)) if epoch["phase"] in (seen[i]["epochs"] or []) and all(seen[i][k]==epoch[k] for k in fields)),None);assert j is not None,(label,epoch);indices.append(j);at=j+1;assert seen[j]["renderAfter"]>seen[j]["renderBefore"]
 for v in seen:assert v["source"]==g0["sourceRoot"] and v["body"]["uuid"]==g0["body"]["uuid"] and v["body"]["parent"]==g0["body"]["parent"] and v["body"]["quaternion"]==g0["body"]["quaternion"]
 if n=="load":assert any(all(math.dist(v["coupon"]["local"],q)>1e-6 for q in r["path"]) for v in seen)
 if n=="door":assert any(v["hatch"]["quaternion"] not in [r["frames"][0]["hatch"]["quaternion"],r["frames"][-1]["hatch"]["quaternion"]] for v in seen)
 if n=="engage":assert any(all(math.dist(v["head"]["local"],q)>1e-6 for q in r["path"]) for v in seen)
 if n=="scan":assert any(v["cursor"] not in r["path"] for v in seen)
 f="motion-"+label+".json";save(f,dict(receipt=r,observer=seen,matchedIndices=indices,deliberatelyPerturbedTimestamp=perturb));motions.append(dict(name=label,operation=n,file=f,frames=len(seen),deliberatelyPerturbedTimestamp=perturb));save("motions.json",motions);step("actual rendered ordered dry "+label,frames=len(seen),operation=n)
def act(p,sel,change=True,motion=None,label=None,perturb=False):
 old=raw(p);w=writes(p);g0=metric_data(p)
 if motion:watch_motion(p,perturb)
 click(p,sel);assert (raw(p)!=old)==change and writes(p)==w+int(change),(sel,old,raw(p))
 if motion:verify_motion(p,motion,label,g0,metric_data(p),perturb)
 step("trusted accessible "+(label or sel),change=change,rawSHA=hs(raw(p)))
def source_click(p,n,local,node,material,action,changed,label,motion=None,perturb=False,inspection_only=False):
 q=fit_point(p,n,local);old=raw(p);s0=snapshot(p);g0=metric_data(p);w=writes(p);prior=p.evaluate("afmInspection.lastHit()")
 if motion:watch_motion(p,perturb)
 p.evaluate("""()=>{const c=document.querySelector('#instrument');window.qaPtr=[];for(const type of ['pointerdown','pointerup'])c.addEventListener(type,e=>qaPtr.push({type:e.type,trusted:e.isTrusted,target:e.target===c,owned:document.elementFromPoint(e.clientX,e.clientY)===c,pointerType:e.pointerType,point:[e.clientX,e.clientY]}),{capture:true,once:true})}""");p.mouse.click(*q["point"]);wait(p);hit=p.evaluate("afmInspection.lastHit()");pr=p.evaluate("qaPtr");g1=metric_data(p);a=raw(p);s1=snapshot(p)
 f=dict(name=label,targetNode=n,hit=hit,local=local,target=q,pointer=pr,beforeSHA=hs(old),afterSHA=hs(a),writesBefore=w,writesAfter=writes(p),journalBefore=len(s0["journal"]),journalAfter=len(s1["journal"]),sourceBefore=g0["sourceRoot"],sourceAfter=g1["sourceRoot"]);pointers.append(f);save("pointers.json",pointers)
 if inspection_only:assert hit==prior and not changed
 else:assert hit["node"]==node and hit["visibleNode"]==n and hit["material"]==material and hit["action"]==action,f
 assert [x["type"] for x in pr]==["pointerdown","pointerup"] and all(x["trusted"] and x["target"] and x["owned"] and x["pointerType"]=="mouse" and math.dist(x["point"],q["point"])<=math.sqrt(2) for x in pr)
 assert len(s1["journal"])==len(s0["journal"])+int(changed) and (old!=a)==changed and writes(p)==w+int(changed) and g0["sourceRoot"]==g1["sourceRoot"] and body_identity(g0)==body_identity(g1)
 if motion:verify_motion(p,motion,label,g0,g1,perturb)
 step("actual source pointer "+label,receipt=f)
def edit(p,c):
 old=raw(p);g=metric_data(p);s0=state(p)["settings"]
 for k,v in c.items():
  if k=="source":p.locator("#source").select_option(v)
  else:type_field(p,k,v)
 assert raw(p)==old and metric_data(p)["body"]==g["body"]
 act(p,"#apply");assert state(p)["settings"]==dict(s0,**c) and p.evaluate("afmInspection.result()") is None


POSES={"overall":([1.4455533534673917,1.6436073944063985,2.839820486863368],[.23555335346739176,.8736073944063982,.06982048686336796],2.30),"front":([.24,.83,3],[.24,.83,.08],2.30),"rear":([.24,.83,-2.8],[.24,.83,.08],2.30),"side":([2.9,.83,.08],[.24,.83,.08],2.30),"plan":([.24,3.5,.08001],[.24,.83,.08],2.30),"hatch":([.55,1.26,1.55],[0,1.05,.42],.78),"bay":([.42,1.34,1.18],[-.022,.99,.05],.67),"probe":([.13,1.06,.36],[-.022,.923,.064],.16),"chuck":([.36,1.28,.54],[-.022,.903,.064],.30),"park":([.35,1.24,.80],[-.022,.905,.53],.25),"cantilever":([-.0214,.90355,.0646],[-.022,.903213,.06394],.00025),"screen":([.71,1,.78],[.71,.98,-.0838],.55),"math":([.50,.43,.65],[0,.025,0],.64)}
TITLES={"hatch":"AUTHORED HATCH / DRY","bay":"SOURCE MICROSCOPE","probe":"SOURCE HEAD / NOT FEEDBACK","chuck":"SOURCE 200 mm CHUCK","park":"AUTHORED DRY PARK","cantilever":"ORIGINAL SCHEMATIC PROBE","screen":"VIRTUAL SOURCE SCREEN","math":"IDEAL nm GEOMETRY / SCALED"}

def screen_heading(p,screen,rect,im):
 # Actual native texture, actual Chromium font metrics, original visible donor
 # vertices and composed native WebGL pixels. No donor suppression or fit.
 before=raw(p);w=writes(p);g0=metric_data(p)
 q=p.evaluate("""()=>{const scene=qaFrame.scene,o=scene.getObjectByName('Authored_source_screen_readout'),h=scene.getObjectByName('display_heading'),c=o.material.map.image,x=c.getContext('2d'),label='IDEAL / BTS';const visible=a=>{for(;a;a=a.parent)if(!a.visible)return false;return true};x.save();x.font='bold 28px Arial';const m=x.measureText(label),font=x.font,bounds=[24-m.actualBoundingBoxLeft,44-m.actualBoundingBoxAscent,24+m.actualBoundingBoxRight,44+m.actualBoundingBoxDescent],width=m.width;x.restore();const image=x.getImageData(0,0,c.width,64),pts=[];for(let y=0;y<64;y++)for(let i=0;i<c.width;i++){const k=(y*c.width+i)*4,v=[...image.data.slice(k,k+3)];if(v.every((n,j)=>Math.abs(n-[240,217,173][j])<=12))pts.push([i,y])}const ink=[Math.min(...pts.map(v=>v[0])),Math.min(...pts.map(v=>v[1])),Math.max(...pts.map(v=>v[0]))+1,Math.max(...pts.map(v=>v[1]))+1],project=b=>[[b[0],b[1]],[b[2],b[1]],[b[0],b[3]],[b[2],b[3]]].map(([i,j])=>afmInspection.project(o.name,[(i/c.width-.5)*.416,(.5-j/c.height)*.237,0])),a=h.geometry.attributes.position,donor=[];for(let i=0;i<a.count;i++)donor.push(afmInspection.project(h.name,[a.getX(i),a.getY(i),a.getZ(i)]));return {label,font,fontsReady:document.fonts.status,canvasSize:[c.width,c.height],nativeMeasure:{width,bounds},nativeInk:{bounds:ink,count:pts.length},nativeMeasureProjection:project(bounds),nativeInkProjection:project(ink),donorProjection:donor,donor:{name:h.name,uuid:h.uuid,parent:h.parent.name,material:h.material.name,visible:visible(h),vertices:a.count},overlay:{name:o.name,uuid:o.uuid,parent:o.parent.name,material:o.material.name,visible:visible(o),local:o.position.toArray(),plane:[o.geometry.parameters.width,o.geometry.parameters.height]}}}""")
 assert q["label"]=="IDEAL / BTS" and q["font"]=="bold 28px Arial" and q["fontsReady"]=="loaded" and q["canvasSize"]==[768,440] and q["nativeMeasure"]["width"]<=200 and q["nativeInk"]["count"]>100
 assert q["donor"]["name"]=="display_heading" and q["donor"]["parent"]=="NSV_RACK" and q["donor"]["material"]=="Screen lettering" and q["donor"]["visible"] and q["donor"]["vertices"]==len(q["donorProjection"])==159
 assert q["overlay"]["parent"]=="SCREEN" and q["overlay"]["material"]=="Authored teaching readout" and q["overlay"]["visible"] and q["overlay"]["local"]==[0,0,.0017] and q["overlay"]["plane"]==[.416,.237]
 nb,ib=q["nativeMeasure"]["bounds"],q["nativeInk"]["bounds"];assert nb[0]-2<=ib[0]<ib[2]<=nb[2]+2 and nb[1]-2<=ib[1]<ib[3]<=nb[3]+2,(nb,ib)
 def box(points):
  assert all(abs(v[2])<1 for v in points)
  return [min(v[0] for v in points)-rect["x"],min(v[1] for v in points)-rect["y"],max(v[0] for v in points)-rect["x"],max(v[1] for v in points)-rect["y"]]
 a=box(q["nativeMeasureProjection"]);b=box(q["nativeInkProjection"]);d=box(q["donorProjection"])
 assert all(2<v<1598 for v in (a[0],a[2],b[0],b[2],d[0],d[2])) and all(2<v<1338 for v in (a[1],a[3],b[1],b[3],d[1],d[3]))
 gap=d[0]-max(a[2],b[2]);assert gap>100,(a,b,d)
 region=[math.floor(min(a[0],b[0],d[0]))-4,math.floor(min(a[1],b[1],d[1]))-4,math.ceil(max(a[2],b[2],d[2]))+4,math.ceil(max(a[3],b[3],d[3]))+4]
 assert 0<=region[0]<region[2]<=1600 and 0<=region[1]<region[3]<=1340
 pts={"authored":[],"donor":[]}
 for y in range(region[1],region[3]):
  for x in range(region[0],region[2]):
   v=im.getpixel((x,y))
   for k,color in (("authored",(240,217,173)),("donor",(193,196,191))):
    if max(abs(j-z) for j,z in zip(v,color))<=12:pts[k].append((x,y))
 info={}
 for k,v in pts.items():
  assert len(v)>100,(screen,k,len(v));bx=[min(i[0] for i in v),min(i[1] for i in v),max(i[0] for i in v)+1,max(i[1] for i in v)+1]
  assert bx[3]-bx[1]>=14 and bx[2]-bx[0]>=100,(screen,k,bx)
  target=b if k=="authored" else d
  assert target[0]-3<=bx[0]<bx[2]<=target[2]+3 and target[1]-3<=bx[1]<bx[3]<=target[3]+3,(k,bx,target)
  info[k]={"bounds":bx,"count":len(v)}
 pixel_gap=info["donor"]["bounds"][0]-info["authored"]["bounds"][2];assert pixel_gap>100
 crop=screen+"-composed-heading.png";im.crop(tuple(region)).save(out/crop)
 assert raw(p)==before and writes(p)==w and body_identity(metric_data(p))==body_identity(g0)
 f=dict(name=screen,actual=q,projectedAuthoredText=a,projectedAuthoredInk=b,projectedDonor=d,projectedGapPx=gap,pixelGapPx=pixel_gap,pixels=info,crop=crop,cropSHA=sha((out/crop).read_bytes()),region=region,rawSHA=hs(before),writes=w,sourceRoot=g0["sourceRoot"])
 screen_headings.append(f);save("screen-headings.json",screen_headings);return f


def metric(p,n,screen):
 canvas=p.locator("#instrument");old=p.viewport_size;style=canvas.get_attribute("style");pos,target,width=POSES[n];scale=1600/width
 try:
  p.set_viewport_size({"width":1840,"height":1500});p.evaluate("window.scrollTo(0,0)");canvas.evaluate("c=>{c.style.cssText='position:fixed;left:120px;top:80px;width:1600px;height:1340px;margin:0;padding:0;border:0;z-index:2147483000;box-sizing:border-box'}")
  p.wait_for_function("(()=>{const c=document.querySelector('#instrument'),r=c.getBoundingClientRect(),g=c.getContext('webgl2');return r.width===1600&&r.height===1340&&c.width===1600&&c.height===1340&&g.drawingBufferWidth===1600&&g.drawingBufferHeight===1340})()")
  rect=canvas.evaluate("""c=>{const r=c.getBoundingClientRect(),g=c.getContext('webgl2'),s=getComputedStyle(c),xs=[r.left+.5,r.left+r.width/2,r.right-.5],ys=[r.top+.5,r.top+r.height/2,r.bottom-.5];return {x:r.x,y:r.y,width:r.width,height:r.height,bufferWidth:g.drawingBufferWidth,bufferHeight:g.drawingBufferHeight,canvasWidth:c.width,canvasHeight:c.height,dpr:devicePixelRatio,scrollX,scrollY,border:[s.borderLeftWidth,s.borderRightWidth,s.borderTopWidth,s.borderBottomWidth],padding:[s.paddingLeft,s.paddingRight,s.paddingTop,s.paddingBottom],ownership:xs.flatMap(x=>ys.map(y=>document.elementFromPoint(x,y)===c))}}""")
  g=metric_data(p);cam=g["camera"];assert cam["pose"]==n and cam["width"]==width and cam["zoom"]==1 and g["contextReady"];root="Authored_geometric_dilation_display" if n=="math" else "Original_DimensionIcon_metric_source"
  delta=1e-5 if n=="cantilever" else 1
  basis=p.evaluate("([root,d,t])=>[[0,0,0],[d,0,0],[0,d,0],[0,0,d]].map(v=>afmInspection.project(root,v.map((x,i)=>x+t[i])))",[root,delta,target]);vec=[[basis[i][k]-basis[0][k] for k in (0,1)] for i in (1,2,3)]
  f=dict(name=n,screen=screen,rect=rect,widthM=width,scale=scale,projectedBasis=basis,basisStepM=delta,projectedVectors=vec,camera=cam,sourceRoot=g["sourceRoot"],body=g["body"],png=shot(p,screen,"#instrument"));metrics_rows.append(f);save("metrics.json",metrics_rows)
  assert rect["x"]==120 and rect["y"]==80 and rect["width"]==rect["canvasWidth"]==rect["bufferWidth"]==1600 and rect["height"]==rect["canvasHeight"]==rect["bufferHeight"]==1340 and rect["dpr"]==1 and rect["scrollX"]==rect["scrollY"]==0 and all(rect["ownership"]) and rect["border"]==rect["padding"]==["0px"]*4 and f["png"]["width"]==1600 and f["png"]["height"]==1340
  assert math.dist(cam["position"],pos)<1e-7 and math.dist(cam["target"],target)<1e-9
  forward=norm([cam["target"][i]-cam["position"][i] for i in range(3)]);right=norm(cross(forward,[0,1,0]));up=cross(right,forward);f["expectedDelta"]=[[scale*right[i]*delta,-scale*up[i]*delta] for i in range(3)]
  assert all(abs(vec[i][k]-f["expectedDelta"][i][k])<.002 for i in range(3) for k in range(2))
  if n=="overall":
   old_eye=[1.45,1.60,2.85];old_target=[.24,.83,.08];old_f=norm([old_target[i]-old_eye[i] for i in range(3)]);old_right=norm(cross(old_f,[0,1,0]));old_up=cross(old_right,old_f);eye_shift=[cam["position"][i]-old_eye[i] for i in range(3)];target_shift=[cam["target"][i]-old_target[i] for i in range(3)];expected_shift=[.045*v for v in old_up]
   assert width==2.30 and cam["zoom"]==1 and math.dist(forward,old_f)<1e-7 and math.dist(eye_shift,expected_shift)<1e-7 and math.dist(target_shift,expected_shift)<1e-9
   f["overallCameraCorrection"]={"priorEye":old_eye,"priorTarget":old_target,"actualEyeShiftM":eye_shift,"actualTargetShiftM":target_shift,"expectedShiftM":expected_shift,"priorDirection":old_f,"actualDirection":forward,"fixedWidthM":width,"projectedUpShiftPx":.045*scale}
  if n not in TITLES:
   actual=p.evaluate("""()=>{const root=qaFrame.scene.getObjectByName('Original_DimensionIcon_metric_source'),a=[];root.traverse(o=>{if(!o.isMesh||!o.userData.sourceNode)return;for(let p=o;p;p=p.parent)if(!p.visible)return;o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])a.push(afmInspection.project(o.name,[x,y,z]))});return a}""")
   f["sourceCorners"]=len(actual);f["sourceBounds"]=[min(v[0] for v in actual),min(v[1] for v in actual),max(v[0] for v in actual),max(v[1] for v in actual)];x0,y0,x1,y1=f["sourceBounds"];assert len(actual)>1000 and 121<x0<x1<1719 and 81<y0<y1<1419,f
   if n=="overall":assert len(actual)==1712 and 102<y0<y1<1399,f
  else:
   amount=g["scaleVisible"];unit=g["scaleUnit"];physical=amount*(g["math"]["scaleMPerNm"] if unit=="nm" else 1e-6 if unit=="µm" else .001);assert unit==("nm" if n=="math" else "µm" if n=="cantilever" else "mm")
   expected={"hatch":100,"bay":100,"probe":20,"chuck":50,"park":50,"screen":100,"cantilever":50}
   if n!="math":assert amount==expected[n]
   else:
    sample=p.evaluate("afmInspection.sample()");assert amount==max(1,math.floor((len(sample["heightsNm"])-1)*sample["pitchNm"]/4))
   w=max(physical*1.55,width*.30);h=w*.36;prefix=f"Authored_scale_{n}_{amount}{unit}_";ticks=p.evaluate("a=>a.map(n=>afmInspection.project(n))",[prefix+"tick_left",prefix+"tick_right"]);f.update(unit=unit,amount=amount,physicalM=physical,tickPixels=math.dist(ticks[0][:2],ticks[1][:2]));assert abs(f["tickPixels"]-physical*scale)<.002
   hidden=[f"Authored_scale_{k}_{v}{'µm' if k=='cantilever' else 'mm'}_label" for k,v in expected.items() if k!=n];assert p.evaluate("a=>a.every(n=>afmInspection.project(n)===null)",hidden)
   im=Image.open(out/(screen+".png")).convert("RGB");f["label"]=label_crop(p,im,rect,screen+"-SI",prefix+"label",w*.92,h*.40);f["title"]=label_crop(p,im,rect,screen+"-LABEL","Authored_label_"+TITLES[n],width*.62,width*.11)
   bar=[];depth=h*.015/2 if unit=="µm" else .0002
   for i in range(9):
    v=p.evaluate("([n,a])=>afmInspection.project(n,a)",[prefix+"bar",[-physical*.4+i*physical*.1,0,depth]]);x,y=map(round,[v[0]-rect["x"],v[1]-rect["y"]]);assert 2<x<1598 and 2<y<1338
    pix=[im.getpixel((a,b))[:3] for a in range(x-1,x+2) for b in range(y-1,y+2)];match=sum(max(abs(c-d) for c,d in zip(q,[240,217,173]))<=12 for q in pix);bar.append(dict(pixel=[x,y],pixels=pix,match=match));assert match>=3,(screen,bar)
   f["barPixels"]=bar
   if n=="cantilever":assert g["beam"]["visible"] and g["tip"]["visible"] and g["scaleUnit"]=="µm"
   if n=="screen":f["composedHeading"]=screen_heading(p,screen,rect,im)
  save("metrics.json",metrics_rows);step("actual integral metric "+screen)
 finally:
  canvas.evaluate("(c,s)=>s===null?c.removeAttribute('style'):c.setAttribute('style',s)",style);p.set_viewport_size(old);wait(p);assert canvas.get_attribute("style")==style
def chart_views(p,n):
 f=shot(p,n+"-profile","#line-chart");v=p.locator("#line-chart").evaluate("""s=>({width:s.getBoundingClientRect().width,height:s.getBoundingClientRect().height,viewBox:[s.viewBox.baseVal.width,s.viewBox.baseVal.height],texts:[...s.querySelectorAll('text')].map(t=>{const b=t.getBBox(),r=t.getBoundingClientRect();return {text:t.textContent,bounds:[b.x,b.y,b.width,b.height],client:[r.x,r.y,r.width,r.height],font:getComputedStyle(t).fontSize}}),paths:[...s.querySelectorAll('polyline')].map(t=>t.getAttribute('points')),textContent:s.textContent})""");assert v["viewBox"]==[480,340]
 boxes=[t["bounds"] for t in v["texts"]]
 def overlap(a,b):return min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0])>1 and min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1])>1
 assert all(0<=a[0]<a[0]+a[2]<=480 and 0<=a[1]<a[1]+a[3]<=340 for a in boxes) and all(not overlap(a,b) for i,a in enumerate(boxes) for b in boxes[:i]),(n,v)
 assert all(t["client"][3]>=10 for t in v["texts"]) and "z (nm)" in v["textContent"]
 r=p.evaluate("afmInspection.result()")
 if r:assert len(v["paths"])==2 and "x (nm)" in v["textContent"]
 else:assert not v["paths"] and "No current ideal acquisition" in v["textContent"]
 sample_map=shot(p,n+"-maps",".map-pair");q=p.evaluate("""()=>{const s=afmInspection.sample(),r=afmInspection.result(),N=s.heightsNm.length,all=s.heightsNm.flat().concat(r?r.apparentHeightsNm.flat():[]),lo=Math.min(...all),hi=Math.max(...all),rows=[];for(const id of ['input-map','output-map']){const c=document.getElementById(id),x=c.getContext('2d'),grid=id==='input-map'?s.heightsNm:r?.apparentHeightsNm;if(!grid)continue;for(const [i,j] of [[0,1],[Math.floor(N/2),Math.floor(N/2)],[Math.floor(N/4),Math.floor(N/4)],[N-3,N-3]]){const ix=Math.floor((i+.5)*c.width/N),iy=Math.floor((N-1-j+.5)*c.height/N),a=hi>lo?(grid[j][i]-lo)/(hi-lo):0,m=r?.validIndex,fac=id==='input-map'||i>=m.first&&i<=m.last&&j>=m.first&&j<=m.last?1:.43;rows.push({id,i,j,ix,iy,actual:[...x.getImageData(ix,iy,1,1).data],expect:[Math.round((57+171*a)*fac),Math.round((91+87*a)*fac),Math.round((112+5*a)*fac),255]})}}return rows}""")
 assert all(x["actual"]==x["expect"] for x in q),(n,q)
 charts.append(dict(name=n,png=f,mapPNG=sample_map,actual=v,pixels=q));save("charts.json",charts);step("actual native profile and common scale map "+n)
def unknown(p,damaged=False,held=False):
 q=p.evaluate("""()=>({snapshot:afmInspection.snapshot(),metrics:afmInspection.metrics(),project:afmInspection.project('silicon_coupon'),receipt:afmInspection.receipt(),frames:afmInspection.frames(),sample:afmInspection.sample(),result:afmInspection.result(),writable:afmInspection.writable(),canExport:afmInspection.canExport(),canRepair:afmInspection.canRepair(),identity:document.querySelector('#coupon-id').textContent,sourceStatus:document.querySelector('#source-status').textContent,resultStatus:document.querySelector('#result-status').textContent,chart:document.querySelector('#line-chart').textContent,held:document.querySelector('#instrument').dataset.unrecoveredGraphics})""")
 assert q["snapshot"] is None and not q["metrics"]["known"] and all(q["metrics"][k] is None for k in ("sourceRoot","body","coupon","head","hatch","math")) and all(q[k] is None for k in ("project","receipt","frames","sample","result")) and not q["writable"] and q["canExport"]==damaged and q["identity"]=="Unknown saved state" and "No durable state recovered" in q["sourceStatus"] and "No durable state recovered" in q["resultStatus"] and "No current ideal acquisition" in q["chart"] and (q["held"]=="held" if held else True),q
 return q


def screen_texture(p,n):
 # The actually attached original source screen texture, not a DOM proxy.
 old=raw(p);w=writes(p);cur=metric_data(p)["camera"]["pose"];pose(p,"screen")
 q=p.evaluate("""()=>{const o=qaFrame.scene.getObjectByName('Authored_source_screen_readout'),c=o.material.map.image,x=c.getContext('2d'),r=afmInspection.result(),n=r.coordinatesNm.length,all=r.inputHeightsNm.flat().concat(r.apparentHeightsNm.flat()),lo=Math.min(...all),hi=Math.max(...all),span=Math.max(hi-lo,1e-12),rows=[];for(const [i,j] of [[1,1],[Math.floor(n/2),Math.floor(n/2)],[Math.floor(n/4),Math.floor(n/4)],[n-3,n-3]]){const px=Math.floor(22+(i+.5)*320/n),py=Math.floor(72+(n-j-.5)*320/n),v=(r.apparentHeightsNm[j][i]-lo)/span,fac=i>=r.validIndex.first&&i<=r.validIndex.last&&j>=r.validIndex.first&&j<=r.validIndex.last?1:.4;const want=Array.from(new Uint8ClampedArray([(58+168*v)*fac,(92+84*v)*fac,(108+1*v)*fac,255]));rows.push({i,j,px,py,actual:[...x.getImageData(px,py,1,1).data],expect:want})}return {source:o.parent.name,material:o.material.name,width:c.width,height:c.height,rows}}""")
 assert q["source"]=="SCREEN" and q["material"]=="Authored teaching readout" and [q["width"],q["height"]]==[768,440] and all(v["actual"]==v["expect"] for v in q["rows"]),(n,q)
 f=shot(p,n+"-source-screen","#instrument");save(n+"-screen-texture.json",dict(texture=q,png=f));assert raw(p)==old and writes(p)==w;pose(p,cur);step("actual original screen authored texture "+n)
def source_references(p):
 q=p.evaluate("""()=>[...document.querySelectorAll('.source-plates img')].map(x=>({path:new URL(x.src).pathname,width:x.naturalWidth,height:x.naturalHeight,complete:x.complete,caption:x.parentElement.querySelector('figcaption').textContent}))""")
 assert {x["path"] for x in q}=={"/equipment/05-03/"+n+".jpg" for n in ("hood","spm","scanner","rear")} and all(x["complete"] and x["width"]>0 and x["height"]>0 and "Original" in x["caption"] for x in q)
 assert "not manufacturer photographs" in p.locator("body").inner_text() and p.locator(".source-links a").count()==12
 cells=p.evaluate("()=>[...document.querySelectorAll('table td')].filter(x=>x.textContent.includes('µm')).map(x=>({text:x.textContent,transform:getComputedStyle(x).textTransform}))");assert len(cells)==2 and all(x["transform"]=="none" for x in cells);f=shot(p,"native-source-plates",".source-plates");save("native-source-references.json",dict(plates=q,png=f,units=cells,manualLinkOnly=True));step("actual native original authored source plates")


def run(browser):
 validate_replacement_text()
 c=ctx(browser);p=page_new(c,"operator");assert p.evaluate("afmInspection.writable()") and raw(p) is None and snapshot(p)==json.loads(fixtures["initial"]["raw"]) and writes(p)==0
 g=metric_data(p);bd=g["body"]["bounds"];beam=g["beam"]["bounds"];tip=g["tip"]["bounds"];dims=[bd[1][i]-bd[0][i] for i in range(3)];beam_dims=[beam[1][i]-beam[0][i] for i in range(3)];gap=(tip[0][1]-bd[1][1])*1e9
 assert g["sourceTriangles"]==20317 and all(abs(a-b)<1e-8 for a,b in zip(dims,[.018,.0005,.012])) and all(abs(a-b)<1e-10 for a,b in zip(beam_dims,[40e-6,3.4e-6,125e-6])) and abs(tip[1][1]-tip[0][1]-15e-6)<1e-10 and abs(gap-51.6583896)<.01
 save("source-original-geometry.json",dict(metric=g,bodyDimsM=dims,beamDimsM=beam_dims,originalSchematicGapNm=gap,physicalContact=False,calibrated=False))
 assert download(p,"#archive-grid","original-mesa.json")=="original-MESA-20-CONTROL-r3.json";b=(out/"original-mesa.json").read_bytes();assert b==(dist/"equipment/05-03/reference-grid.json").read_bytes() and sha(b)=="f0b3f6a1846247bbc8aa96aeb33d2a18db4697d4cbf28b2f5e4c5f29a1660f2a";step("original exact control mesa",sha256=sha(b))
 pose(p,"screen");source_click(p,"Authored_source_screen_readout",[0,0,0],"SCREEN","Authored teaching readout","scan",True,"first-screen-scan",motion="scan")
 r=record(p,"ridge8","ridge8");science_check(p,"ridge8",32,4);exports_current(p,"ridge8",r);metric(p,"screen","dark-screen")
 # Mathematical display is separate from source schematic hardware. Real cursor via keyboard.
 pose(p,"math");old=raw(p);w=writes(p);p.locator("#cursor").focus();p.keyboard.press("Home");p.keyboard.press("ArrowRight");assert p.evaluate("afmInspection.cursor()")==1 and raw(p)==old and writes(p)==w
 g=metric_data(p);assert g["math"]["tip"]["valid"] is False and g["math"]["tip"]["radiusM"]==8*g["math"]["scaleMPerNm"] and not g["body"]["visible"];metric(p,"math","dark-math")
 p.locator("#cursor").focus();p.keyboard.press("End");assert p.evaluate("afmInspection.cursor()")==129**2-1;screen_texture(p,"ridge8")
 chart_views(p,"ridge8-dark");pose(p,"cantilever");metric(p,"cantilever","dark-cantilever");source_click(p,"RTESP300_TIP",[0,0,0],None,None,None,False,"cantilever-inspection-only",inspection_only=True)
 for n in ("bay","probe","chuck","park"):
  pose(p,n);metric(p,n,"dark-"+n)
 edit(p,{"radiusNm":20});record(p,"ridge20-invalidated");act(p,"#scan",motion="scan",label="ridge20");r=record(p,"ridge20","ridge20");science_check(p,"ridge20",42,4);exports_current(p,"ridge20",r)
 edit(p,{"radiusNm":0});act(p,"#scan",motion="scan",label="point");r=record(p,"ridge0","ridge0");science_check(p,"ridge0",20,4);exports_current(p,"ridge0",r)
 pose(p,"math");assert metric_data(p)["math"]["tip"]["radiusM"]==0 and metric_data(p)["math"]["tipMesh"] is None;metric(p,"math","point-math")
 # Source shell/cutaway are explicit, no hidden through-input or state mutation.
 act(p,"#cutaway");assert not state(p)["cutaway"] and metric_data(p)["camera"]["pose"]=="math";pose(p,"hatch");old=raw(p);w=writes(p);pose(p,"probe");assert metric_data(p)["camera"]["pose"]=="hatch" and raw(p)==old and writes(p)==w;step("closed enclosure forbids fixed inner camera")
 theme(p,"dark");viewport(p,"desktop-dark");source_references(p);metric(p,"hatch","dark-hatch")
 for n in ("overall","front","rear","side","plan"):
  pose(p,n);metric(p,n,"dark-"+n)
 theme(p,"light");pose(p,"overall");viewport(p,"desktop-light");metric(p,"overall","light-overall");pose(p,"hatch");metric(p,"hatch","light-hatch")
 # Hatch movement requires head withdrawn. Open via trusted visible source part, then explicit cutaway.
 assert not p.locator("#door").is_enabled();act(p,"#cutaway");pose(p,"bay");source_click(p,"scanner_housing",[0,0,.0305],"scanner_housing","Enamel / warm instrument silver","engage",True,"withdraw-source",motion="engage")
 assert not state(p)["engaged"];act(p,"#cutaway");pose(p,"hatch");source_click(p,"hatch_latch",[0,0,.005],"hatch_latch","Turned aluminium","door",True,"hatch-open",motion="door")
 assert state(p)["doorOpen"];act(p,"#cutaway");pose(p,"chuck");source_click(p,"CHUCK_200",[0,0,.085],"CHUCK_200","Turned aluminium","load",True,"park-source",motion="load",perturb=True)
 assert not state(p)["loaded"] and not p.locator("#import-btn").is_enabled() and not p.locator("#engage").is_enabled();record(p,"parked");pose(p,"park");metric(p,"park","light-parked");shot(p,"parked")
 act(p,"#load",motion="load",label="return-same-coupon");assert state(p)["loaded"];act(p,"#cutaway");act(p,"#door",motion="door",label="close-hatch");record(p,"terminal")
 # Native file buffer negative, real file cancellation and explicit canonical replacement.
 old=raw(p);w=writes(p);upload(p,"fixture-parked.json",synthetic=True);assert raw(p)==old and writes(p)==w and not p.locator("#replacement-consent").is_visible();step("actual synthetic buffer rejected")
 upload(p,"fixture-parked.json",answer="escape");assert raw(p)==old and writes(p)==w;step("actual native path and Escape canceled")
 import_fixture(p,"parked","import-parked",keyboard=True);record(p,"import-parked","parked");assert not p.locator("#new-btn").is_enabled()
 act(p,"#load",motion="load",label="imported-return");act(p,"#door",motion="door",label="imported-close")
 import_fixture(p,"mesa","import-mesa");r=record(p,"mesa","mesa");science_check(p,"mesa",peak=4);exports_current(p,"mesa",r);pose(p,"math");metric(p,"math","light-mesa");chart_views(p,"mesa-light");pose(p,"cantilever");metric(p,"cantilever","light-cantilever");pose(p,"screen");metric(p,"screen","light-screen");pose(p,"bay");metric(p,"bay","light-bay");pose(p,"probe");metric(p,"probe","light-probe");pose(p,"chuck");metric(p,"chuck","light-chuck")
 act(p,"#engage",motion="engage",label="mesa-withdraw");import_fixture(p,"flat","import-flat");r=record(p,"flat","flat");science_check(p,"flat",peak=0);chart_views(p,"flat-light")
 act(p,"#engage",motion="engage",label="flat-withdraw");import_fixture(p,"withdraw","archive-base");record(p,"archive-base","withdraw")
 # Explicit original archive assignment, source text and digest unchanged.
 prior=raw(p);watch_replace(p,REPLACEMENT_TEXT["grid"]);p.locator("#assign-archive").click();decide(p,True);v=fixture_current(p,"archive-assigned");replacement(p,"assign-original-archive",prior.encode(),v);record(p,"archive-assigned","archive-assigned");assert state(p)["inputReceipt"]["sourceKind"]=="original project archive" and not state(p)["inputReceipt"]["alreadyDilated"]
 act(p,"#engage",motion="engage",label="archive-engage");act(p,"#scan",motion="scan",label="archive-scan");r=record(p,"archive-scan","archive-scan");science_check(p,"archive-scan",peak=4);exports_current(p,"archive-scan",r);screen_texture(p,"archive-scan")
 act(p,"#engage",motion="engage",label="archive-withdraw");import_fixture(p,"ridge8","ridge8-for-derived")
 act(p,"#engage",motion="engage",label="ridge8-withdraw");old=raw(p);w=writes(p);upload(p,"ridge8-grid.json",kind="grid",synthetic=True);assert raw(p)==old and writes(p)==w and not p.locator("#replacement-consent").is_visible();step("actual synthetic derived-grid buffer refused")
 prior=raw(p);watch_replace(p,REPLACEMENT_TEXT["grid"]);upload(p,"ridge8-grid.json",kind="grid",answer=True);v=raw(p);replacement(p,"assign-derived-grid",prior.encode(),v);receipt=state(p)["inputReceipt"];assert receipt["alreadyDilated"] and receipt["trimmedMargin"]==8 and receipt["usableSourcePoints"]==113 and receipt["sha256"]==sha((out/"ridge8-grid.json").read_bytes());record(p,"derived-assigned")
 act(p,"#engage",motion="engage",label="derived-engage");act(p,"#scan",motion="scan",label="second-pass");r=record(p,"second-pass","second-pass");science_check(p,"second-pass",peak=4);exports_current(p,"second-pass",r)
 for t in ("dark","light"):
  theme(p,t);pose(p,"math");chart_views(p,"second-pass-"+t);metric(p,"math",t+"-second-pass")
  p.set_viewport_size({"width":390,"height":844});pose(p,"overall");viewport(p,"narrow-"+t);chart_views(p,"narrow-"+t);p.set_viewport_size({"width":1440,"height":1080});wait(p)
 act(p,"#engage",motion="engage",label="derived-withdraw");import_fixture(p,"cap-terminal","import-cap");record(p,"cap-terminal","cap-terminal");assert len(snapshot(p)["journal"])==96 and not p.locator("#engage").is_enabled() and p.locator("#new-btn").is_enabled();shot(p,"cap-terminal")
 new_record(p,"new-after-cap");record(p,"new-after-cap","initial");act(p,"#engage",motion="engage",label="new-withdraw")
 old=raw(p);w=writes(p);bad=json.loads(fixtures["parked"]["raw"]);bad["source"]["model"]="bad";(out/"tampered.json").write_text(json.dumps(bad,separators=(",",":")));upload(p,"tampered.json");message(p,"Input refused");assert raw(p)==old and writes(p)==w and not p.locator("#replacement-consent").is_visible();step("actual tampered record rejected")
 # Strict actual shared original callback healthy writer and read-only, then delayed actual B.
 pose(p,"overall");theme(p,"dark");p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");ident=p.evaluate("qaInstallBoundary()");assert ident["attached"];healthy_theme(p,"light",ident)
 peer=page_new(c,"theme-peer");assert not peer.evaluate("afmInspection.writable()") and raw(peer)==raw(p);peer.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");ident2=peer.evaluate("qaInstallBoundary()");healthy_theme(peer,"light",ident2,read_only=True);assert not peer.evaluate("afmInspection.writable()")
 stale_theme(p,peer,ident,fixtures["parked"]["raw"]);peers.append(dict(name="shared-theme",peerSHA=hs(raw(peer)),noOwnWrites=True));save("peers.json",peers);peer.close();p.close();c.close()
 # Real native GL and held-notification genuine peer.
 c=ctx(browser,stored=fixtures["ridge8"]["raw"]);p=page_new(c,"gl");before=raw(p);w=writes(p);p.evaluate("()=>{const c=document.querySelector('#instrument');c.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));c.dispatchEvent(new Event('webglcontextrestored'))}");assert p.evaluate("afmInspection.writable()") and not probe(p) and raw(p)==before and writes(p)==w;synthetic=p.evaluate("qaGL");assert len(synthetic)==2 and all(not x["trusted"] and not x["lost"] for x in synthetic)
 g=metric_data(p);prior=passive_graphics(p);loss(p);receipt=held_graphics_receipt(p,"loaded-loss",prior);assert not p.evaluate("afmInspection.writable()") and raw(p)==before;shot(p,"gl-lost");ev=restore(p);receipt["restored"]=passive_graphics(p);save("loaded-loss-held-graphics.json",receipt);assert receipt["restored"]["raw"]==prior["raw"] and receipt["restored"]["writes"]==prior["writes"] and receipt["restored"]["attempts"]==prior["attempts"] and receipt["restored"]["cursorDisabled"]==prior["cursorDisabled"] and receipt["restored"]["body"]["couponUUID"]==prior["body"]["couponUUID"] and not receipt["restored"]["actualLost"] and receipt["restored"]["canvasHeld"]=="clear";assert raw(p)==before and writes(p)==w and body_identity(metric_data(p))==body_identity(g);contexts.append(dict(name="actual-gl",synthetic=synthetic,native=ev,rawSHA=hs(before),heldGraphics="loaded-loss-held-graphics.json"));save("contexts.json",contexts);shot(p,"gl-restored");step("real native GL restore exact raw and lease")
 peer=page_new(c,"gl-peer");assert not peer.evaluate("afmInspection.writable()");p.evaluate("()=>qaSuppress=true");loss(p);external=fixtures["parked"]["raw"];peer.evaluate("([k,v])=>qaExternalSet(k,v)",[key,external]);assert raw(peer)==external;p.wait_for_function("qaStoreEvents.some(x=>x.suppressed&&x.relevant)");q=unknown(p,held=True);assert raw(p)==external and writes(p)==w;shot(p,"gl-peer-unknown");ev=restore(p,known=False);q2=unknown(p);assert raw(p)==external and writes(p)==w;contexts.append(dict(name="gl-held-peer",native=ev,lost=q,restored=q2,peerSHA=hs(external)));save("contexts.json",contexts);step("actual lost-context peer drift unknown before restore")
 peer.close();p.close();p=page_new(c,"gl-fresh");assert p.evaluate("afmInspection.writable()") and raw(p)==external;record(p,"gl-fresh","parked")
 peer=page_new(c,"clear-peer");prior=passive_graphics(p);loss(p);receipt=held_graphics_receipt(p,"parked-loss",prior);peer.evaluate("qaExternalClear()");p.wait_for_function("qaStoreEvents.some(x=>x.relevant&&x.key===null&&x.trusted)");q=unknown(p,held=True);assert raw(p) is None and writes(p)==0;shot(p,"gl-clear-lost");ev=restore(p,known=False);unknown(p);contexts.append(dict(name="gl-clear",native=ev,unknown=q,events=p.evaluate("qaStoreEvents"),heldGraphics="parked-loss-held-graphics.json"));save("contexts.json",contexts);step("actual peer clear while GL lost");peer.close();p.close();c.close()
 c=ctx(browser,stored=fixtures["withdraw"]["raw"]);p=page_new(c,"consent-stale");old=raw(p);w=writes(p);peer=page_new(c,"consent-peer");p.evaluate("()=>qaSuppress=true");upload(p,"fixture-mesa.json");wait_consent(p);external=fixtures["parked"]["raw"];peer.evaluate("([k,v])=>qaExternalSet(k,v)",[key,external]);assert raw(peer)==external;p.wait_for_function("qaStoreEvents.some(x=>x.relevant&&x.suppressed)");assert p.locator("#replacement-consent").is_visible();decide(p,True);lease_free(p);q=unknown(p);assert raw(p)==external and writes(p)==w;peers.append(dict(name="stale-consent",beforeSHA=hs(old),peerSHA=hs(external),unknown=q,ownWrites=w));save("peers.json",peers);step("actual stale confirmed native file refused");peer.close();p.close();c.close()
 c=ctx(browser,deny=True,stored=fixtures["parked"]["raw"]);p=page_new(c,"startup-denied");unknown(p);assert raw(p)==fixtures["parked"]["raw"] and writes(p)==0;shot(p,"startup-denied");step("actual startup read denial without fake identity");p.close();c.close()
 c=ctx(browser,stored=fixtures["parked"]["raw"]);p=page_new(c,"active-denied");assert p.evaluate("afmInspection.writable()");p.evaluate("()=>qaDeny=true");unknown(p);assert raw(p)==fixtures["parked"]["raw"] and writes(p)==0;shot(p,"active-denied");step("actual active denied read");p.close()
 p=page_new(c,"quota");assert p.evaluate("afmInspection.writable()") and not state(p)["loaded"];p.evaluate("()=>qaQuota=true");p.locator("#load").click();wait(p);unknown(p);assert raw(p)==fixtures["parked"]["raw"] and writes(p)==0 and counts(p)["attempts"]==1;shot(p,"quota-unknown");step("actual quota refusal exact prior record");p.close()
 p=page_new(c,"seed-malformed");malformed=[120,0,55296,13,10];p.evaluate("([k,cs])=>qaExternalSet(k,String.fromCharCode(...cs))",[key,malformed]);p.close();p=page_new(c,"damaged");q=unknown(p,damaged=True);assert codes(p)==malformed and q["canRepair"]
 assert download(p,"#export","damaged.utf16le.bin")=="afm-damaged.utf16le.bin";binary=b"".join(x.to_bytes(2,"little") for x in malformed);assert (out/"damaged.utf16le.bin").read_bytes()==binary and codes(p)==malformed and writes(p)==0;shot(p,"damaged-forensic");step("numeric exact damaged UTF16 forensic",units=malformed,sha256=sha(binary))
 watch_replace(p,REPLACEMENT_TEXT["repair"]);upload(p,"fixture-ridge20.json",kind="repair",answer=True);v=fixture_current(p,"ridge20");replacement(p,"repair-ridge20",binary,v,damaged=True);record(p,"repair-ridge20","ridge20");p.close();c.close()
 c=ctx(browser);hits=[]
 def second(p):
  def handler(route):
   hits.append(route.request.url)
   if len(hits)==1:route.continue_()
   else:route.fulfill(status=200,content_type="text/javascript",body="throw Error('poison second')")
  p.route("**/equipment-prototypes/05-03/current/solver.mjs*",handler)
 native_blob={};p=page_new(c,"verified-blob",route=second,native_blob=native_blob);assert len(hits)==1 and p.evaluate("qaBlobs")[0]["sha256"]=="76dede75967dc808bfb4fe68ce44b16bc028725208f5c43bfa9ee54474ca682a";act(p,"#scan",motion="scan",label="verified-blob-scan");record(p,"verified-blob","ridge8");step("actual original Blob executed, second response unused",hits=hits,blobs=p.evaluate("qaBlobs"),revocations=p.evaluate("qaRevokes"));finish_native_blob_monitor(native_blob,startup[-1]);p.close();c.close()
 c=ctx(browser);hits=[]
 def poison(p):
  def handler(route):hits.append(route.request.url);route.fulfill(status=200,content_type="text/javascript",body="throw Error('poison first')")
  p.route("**/equipment-prototypes/05-03/current/solver.mjs*",handler)
 p=page_new(c,"poison-first",ready=False,route=poison);p.wait_for_function("document.querySelector('#authority').textContent.includes('Source digest mismatch')");assert len(hits)==1 and p.evaluate("typeof afmInspection==='undefined'&&qaBlobs.length===0&&qaWrites===0") and raw(p) is None;shot(p,"poison-first-refusal");step("actual poisoned original source refused",hits=hits);p.close();c.close()


EXPECTED={
 "events":131,"screens":58,"crops":38,"metrics":25,"pointers":5,"motions":21,"nativeFiles":13,"replacements":10,"contexts":3,"peers":2,"layouts":4,"charts":7,"exports":18,"science":7,"rawRows":19,"themeProofs":3,"screenHeadingProofs":2}
passed=False;browser_version=None
# Exact built source context associated with any unhandled browser exception;
# this pins the served bytes, not a claim that a source caused an error.
pageerror_paths={"app":"equipment-prototypes/05-03/current/app.mjs","rig":"equipment-prototypes/05-03/current/rig.mjs","sharedViewer":"scripts/viewer-theme.js"}
source_receipt={k:dict(path=v,bytes=len((dist/v).read_bytes()),sha256=sha((dist/v).read_bytes())) for k,v in pageerror_paths.items()}
save("pageerror-source.json",dict(entry=url,source=source_receipt,clock="Host receipt Unix/monotonic nanoseconds; not native exception time.",stack="Playwright pageerror exact available stack or null; no causal attribution."))
save("errors.json",errors)
try:
 assert source_receipt["app"]["sha256"]=="56b5a7247c4f0211b1791796f9c00b7868177c5de97ca45193422f5f936a2c11" and source_receipt["rig"]["sha256"]=="1471216bcf7e18d5e24b02c8222abc93dc1ba1801e25e34aa122c15adb6c87f6" and source_receipt["sharedViewer"]["sha256"]=="abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6"
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=args.chrome,headless=False,args=FLAGS);browser_version=browser.version;run(browser);browser.close()
 assert not errors and not dialogs,(errors,dialogs)
 assert all(x["url"].startswith((base+"/","blob:"+base+"/","data:")) for x in requests),[x for x in requests if not x["url"].startswith((base+"/","blob:"+base+"/","data:"))]
 actual=dict(events=len(events),screens=len(screens),crops=len(crops),metrics=len(metrics_rows),pointers=len(pointers),motions=len(motions),nativeFiles=len(files),replacements=len(replacements),contexts=len(contexts),peers=len(peers),layouts=len(layouts),charts=len(charts),exports=len(exports),science=len(science),rawRows=len(raw_rows),themeProofs=len(theme_proofs),screenHeadingProofs=len(screen_headings))
 assert actual==EXPECTED,(actual,EXPECTED)
 assert {x["name"] for x in metrics_rows}==set(POSES) and len({x["screen"] for x in metrics_rows})==len(metrics_rows)
 assert {x["name"] for x in science}=={"ridge8","ridge20","ridge0","mesa","flat","archive-scan","second-pass"}
 assert {x["name"] for x in pointers}=={"first-screen-scan","cantilever-inspection-only","withdraw-source","hatch-open","park-source"}
 assert {x["name"] for x in raw_rows}=={"ridge8","ridge20-invalidated","ridge20","ridge0","parked","terminal","import-parked","mesa","flat","archive-base","archive-assigned","archive-scan","derived-assigned","second-pass","cap-terminal","new-after-cap","gl-fresh","repair-ridge20","verified-blob"}
 assert {x["name"] for x in theme_proofs}=={"healthy-light","read-only-light","stale-peer-before-callback"}
 assert {x["name"] for x in screen_headings}=={"dark-screen","light-screen"}
 passed=True
finally:
 for n,v in (("events",events),("screens",screens),("crops",crops),("errors",errors),("requests",requests),("console",console),("dialogs",dialogs),("metrics",metrics_rows),("pointers",pointers),("motions",motions),("browser-raw-rows",raw_rows),("native-files",files),("replacements",replacements),("contexts",contexts),("startup",startup),("peers",peers),("layouts",layouts),("charts",charts),("exports",exports),("science",science),("theme-proof",theme_proofs),("screen-headings",screen_headings)):save(n+".json",v)
 summary=dict(passQA=passed,scope="Actual standard built dist dry source AFM and original analytical ideal geometry only; no physical measurement, calibration, dynamics, OEM motion, native Quest or deployment qualification",events=len(events),screens=len(screens),crops=len(crops),metrics=len(metrics_rows),pointers=len(pointers),motions=len(motions),nativeFiles=len(files),replacements=len(replacements),contexts=len(contexts),peers=len(peers),layouts=len(layouts),charts=len(charts),exports=len(exports),science=len(science),rawRows=len(raw_rows),themeProofs=len(theme_proofs),screenHeadingProofs=len(screen_headings),errors=errors,dialogs=dialogs,consoleTypes=sorted({x["type"] for x in console}),consoleCount=len(console),browser=browser_version,flags=FLAGS)
 save("summary.json",summary);print(("PASS " if passed else "FAILED ")+json.dumps(summary,ensure_ascii=True),flush=True);srv.shutdown()

