"""One real headful Chromium run of standard-built dist; documentary dry gauge and hypothetical film only."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread,Lock
from urllib.parse import urlsplit
import argparse,json,math,hashlib,traceback,struct
from PIL import Image,ImageStat
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser();P.add_argument("--chrome",required=True);P.add_argument("--public",required=True);P.add_argument("--out",required=True);args=P.parse_args()
out=Path(args.out);out.mkdir(parents=True,exist_ok=True);dist=Path(args.public).resolve();key="bts.instrument.03-09.current.v1";entry="/equipment-prototypes/03-09/current/index.html";lock=Lock()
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
events=[];screens=[];crops=[];errors=[];requests=[];console=[];dialogs=[];metrics_rows=[];pointers=[];motions=[];raw_rows=[];files=[];replacements=[];contexts=[];startup=[];peers=[];layouts=[];charts=[];exports=[];science=[];theme_proofs=[]
def step(title,**v):
 events.append(dict(step=title,**v));save("events.json",events);print(title,flush=True)
def snapshot(p):return p.evaluate("furnaceInspection.snapshot()")
def state(p):return snapshot(p)["state"]
def raw(p):return p.evaluate("k=>qaPeek(k)",key)
def codes(p):return p.evaluate("k=>{const s=qaPeek(k);return s===null?null:Array.from({length:s.length},(_,i)=>s.charCodeAt(i))}",key)
def counts(p):return p.evaluate("()=>({reads:qaReads,writes:qaWrites,attempts:qaAttempts})")
def writes(p):return counts(p)["writes"]
def metric_data(p):return p.evaluate("furnaceInspection.metrics()")
def wait(p):p.wait_for_function("window.furnaceInspection!==undefined&&!furnaceInspection.busy()",timeout=30000)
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
const K='bts.instrument.03-09.current.v1',area=localStorage,get=Storage.prototype.getItem,set=Storage.prototype.setItem,clear=Storage.prototype.clear;
window.qaReads=0;window.qaWrites=0;window.qaAttempts=0;window.qaDeny=DENY;window.qaQuota=false;window.qaSuppress=false;window.qaStoreEvents=[];window.qaGL=[];window.qaBlobs=[];
window.qaPeek=k=>get.call(area,k);window.qaExternalSet=(k,v)=>set.call(area,k,v);window.qaExternalClear=()=>clear.call(area);
Storage.prototype.getItem=function(k){if(this===area&&k===K){qaReads++;if(qaDeny)throw Error('test-only read denial')}return get.call(this,k)};
Storage.prototype.setItem=function(k,v){if(this===area&&k===K){qaAttempts++;if(qaQuota)throw new DOMException('test-only quota','QuotaExceededError');const q=set.call(this,k,v);qaWrites++;return q}return set.call(this,k,v)};
window.addEventListener('storage',e=>{const relevant=e.isTrusted&&e.storageArea===area&&(e.key===K||e.key===null);qaStoreEvents.push({key:e.key,trusted:e.isTrusted,relevant,clear:e.newValue===null,suppressed:relevant&&qaSuppress});if(relevant&&qaSuppress)e.stopImmediatePropagation()},true);
for(const type of ['webglcontextlost','webglcontextrestored'])document.addEventListener(type,e=>{if(e.target.id==='instrument')qaGL.push({type,trusted:e.isTrusted,lost:e.target.getContext('webgl2').isContextLost()})},true);
const nativeCreate=URL.createObjectURL.bind(URL);URL.createObjectURL=blob=>{const u=nativeCreate(blob);if(blob.type==='text/javascript'){const row={url:u,bytes:blob.size,type:blob.type,sha256:null};qaBlobs.push(row);blob.arrayBuffer().then(b=>crypto.subtle.digest('SHA-256',b)).then(v=>row.sha256=[...new Uint8Array(v)].map(n=>n.toString(16).padStart(2,'0')).join(''))}return u};
let viewer;const observed=new WeakSet(),SOURCE='Original_MiniMite_documentary_source';
window.qaFrame=null;window.qaRenderSeq=0;window.qaTrack=false;window.qaUnderlying=[];window.qaBoundary=[];window.qaCallback=[];window.qaCBID=0;window.qaActiveCB=null;window.qaRenderer=null;window.qaHoldShared=false;window.qaSharedResume=null;
const visible=o=>{if(!o)return false;for(;o;o=o.parent)if(!o.visible)return false;return true};
function passive(scene,camera){const root=scene.getObjectByName(SOURCE),film=scene.getObjectByName('Authored_independent_film_teaching'),c=document.querySelector('#instrument'),id=x=>document.querySelector(x);
 const labels=scene.children.filter(x=>x.name.startsWith('Authored_label_')||x.name.startsWith('Authored_scale_')).map(x=>({name:x.name,uuid:x.uuid,visible:visible(x)}));
 return {sceneUUID:scene.uuid,cameraUUID:camera.uuid,sourceUUID:root?.uuid??null,filmUUID:film?.uuid??null,sourceVisible:visible(root),filmVisible:visible(film),lidVisible:visible(root?.getObjectByName('Documentary_upper_shell')),carrierIDs:['small','touch','large'].map(k=>root?.getObjectByName('Carrier_'+k+'_pose')?.uuid??null),carriersVisible:['small','touch','large'].map(k=>visible(root?.getObjectByName('Carrier_'+k+'_pose'))),labels,canvasVisible:getComputedStyle(c).visibility==='visible'&&c.dataset.unrecoveredGraphics!=='held',canvasHeld:c.dataset.unrecoveredGraphics==='held',identity:id('#carrier-id').textContent,custody:id('#custody').textContent,fitStatus:id('#fit-status').textContent,filmStatus:id('#film-status').textContent,fitChart:id('#gauge-chart').textContent,thermalChart:id('#thermal-chart').textContent,rawExportDisabled:id('#export').disabled,fitExportDisabled:id('#export-fit').disabled,filmExportDisabled:id('#export-film').disabled,journalRows:id('#journal').children.length}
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
def page_new(c,label,ready=True,route=None):
 p=c.new_page()
 p.on("pageerror",lambda e:errors.append(dict(page=label,text=str(e))));p.on("request",lambda r:requests.append(dict(page=label,url=r.url,resourceType=r.resource_type)))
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
   wait(p);p.evaluate("document.fonts.ready");p.wait_for_function("qaBlobs.length===1&&qaBlobs[0].sha256!==null");g=metric_data(p);assert g["webgl"].startswith("WebGL 2") and g["renderer"] and p.evaluate("!!qaRenderer&&document.querySelector('#instrument').hasAttribute('data-bts-3d')")
   startup.append(dict(label=label,authority=p.locator("#authority").inner_text(),webgl=g["webgl"],renderer=g["renderer"],blobs=p.evaluate("qaBlobs"),attached=True))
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
 p.locator("#instrument").scroll_into_view_if_needed();q=p.evaluate("""([n,v])=>{const c=document.querySelector('#instrument'),point=furnaceInspection.project(n,v),r=c.getBoundingClientRect(),[x,y]=point;return {point:[x,y],depth:point[2],ndc:[2*(x-r.x)/r.width-1,1-2*(y-r.y)/r.height],inner:[innerWidth,innerHeight],owned:document.elementFromPoint(x,y)===c}}""",[n,v]);assert q["owned"] and all(abs(v)<1 for v in q["ndc"]) and abs(q["depth"])<1 and all(0<v<q["inner"][i] for i,v in enumerate(q["point"])),q;return q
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
 path=(out/n).resolve();b=path.read_bytes();w=writes(p);id={"json":"import-file","repair":"repair-file"}[kind];button={"json":"#import-btn","repair":"#repair-btn"}[kind];prior=codes(p)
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
def body_identity(g):
 return {k:{q:{f:v[f] for f in ("name","uuid","parent","quaternion")} for q,v in row.items()} for k,row in g["bodies"].items()}
def record(p,n,expected=None):
 v=raw(p);assert isinstance(v,str) and snapshot(p)==json.loads(v);r=p.evaluate("()=>({fit:furnaceInspection.fit(),film:furnaceInspection.film()})")
 if expected:
  x=fixtures[expected];assert v==x["raw"] and r["film"]==x["film"]
  a,b=r["fit"],x["fit"]
  if a and b:assert a["result"]["outcome"]==b["result"]["outcome"] and a["result"]["carrierId"]==b["result"]["carrierId"] and a["inspectionRevision"]==b["inspectionRevision"] and abs(a["result"]["radialGapMm"]-b["result"]["radialGapMm"])<=1e-8 and abs(a["result"]["diagonalMm"]-b["result"]["diagonalMm"])<=1e-8
  else:assert a==b
 q=dict(name=n,raw=v,film=r["film"],fit=r["fit"]);raw_rows.append(q);save("browser-raw-rows.json",raw_rows);(out/("browser-"+n+".json")).write_bytes(v.encode());return q
def fit_science(p,n,carrier,outcome,revision):
 q=p.evaluate("furnaceInspection.fit()");s=state(p);dims={"small":[16,10],"touch":[17.6,13.2],"large":[20,12]}[carrier];d=math.hypot(*dims);gap=(22-d)/2 if abs(22-d)>1e-9 else 0
 r=q["result"];assert q["schema"]=="buildthesimulation.inert-envelope-check.v1" and q["fixtureId"]=="BLUEM-MINI-MITE-DOCUMENTARY" and q["gauge"]["diameterMm"]==22 and q["inspectionRevision"]==revision and r["outcome"]==outcome and r["carrierId"]=={"small":"demo-small-16x10","touch":"demo-touch-17p6x13p2","large":"demo-large-20x12"}[carrier] and [r["widthMm"],r["heightMm"]]==dims and abs(r["diagonalMm"]-d)<=1e-8 and abs(r["radialGapMm"]-gap)<=1e-8 and s["custody"]=="inspection-marker"
 v=dict(name=n,kind="original centered non-OEM dry gauge",rawSHA=hs(raw(p)),report=q,independent=dict(diagonalMm=d,radialGapMm=gap,dimensionsMm=dims,outcome=outcome),noPhysicalFit=True);science.append(v);save("science.json",science);step("original dry geometry mathematical "+n,**v)
def film_science(p,n):
 s=state(p);c=s["filmConfig"];r=p.evaluate("furnaceInspection.film()");d=c["stimulusMilliC"]*(c["riseMs"]+2*c["holdMs"]+c["fallMs"]);duration=c["riseMs"]+c["holdMs"]+c["fallMs"];a=min(1000000-c["initialProxyPpm"],d//40);loss=c["initialNm"]*c["assumedFullShrinkPpm"]*a//1000000000000
 assert r["schema"]=="bts.furnace.hypothetical-film-report.v1" and r["filmId"]=="BTS-hypothetical-film-01" and r["durationMs"]==duration and r["doseTwiceMilliCMs"]==d and r["doseCSeconds"]==d/2000000 and r["proxyAddedPpm"]==a and r["finalProxyPpm"]==c["initialProxyPpm"]+a and r["assumedLossNm"]==loss and r["hypotheticalFinalNm"]==c["initialNm"]-loss and r["configRevision"]==s["filmRevision"] and r["replayRevision"]==s["replayRevision"] and r["independentMeasuredThicknessNm"] is None and r["measurementComparison"] is None and not r["qualified"] and not r["physicalProcess"]
 trace=[dict(ms=0,milliC=0)] if duration==0 else [dict(ms=0,milliC=0),dict(ms=c["riseMs"],milliC=c["stimulusMilliC"]),dict(ms=c["riseMs"]+c["holdMs"],milliC=c["stimulusMilliC"]),dict(ms=duration,milliC=0)];assert r["trace"]==trace
 g=metric_data(p)["film"];assert g["id"]==r["filmId"] and g["yExaggeration"]==100 and g["lengthM"]==.020 and g["widthM"]==.016 and g["thicknessNm"]==r["hypotheticalFinalNm"] and abs(g["displayThicknessM"]-r["hypotheticalFinalNm"]/1e9*100)<1e-12
 bounds=g["layer"]["bounds"];assert abs(bounds[1][1]-bounds[0][1]-g["displayThicknessM"])<1e-9 and abs(bounds[0][1]-.012)<1e-9 and abs(bounds[1][0]-bounds[0][0]-.020)<1e-9 and abs(bounds[1][2]-bounds[0][2]-.016)<1e-9
 if duration==0:assert a==loss==0 and r["hypotheticalFinalNm"]==c["initialNm"] and r["finalProxyPpm"]==c["initialProxyPpm"]
 v=dict(name=n,kind="authored hypothetical film arithmetic only",rawSHA=hs(raw(p)),input=c,report=r,independent=dict(doseTwiceMilliCMs=d,addedProxyPpm=a,assumedLossNm=loss,durationMs=duration),geometry=g);science.append(v);save("science.json",science);step("independent hypothetical arithmetic "+n,**v)
def report_download(p,n,which):
 prior=raw(p);w=writes(p);r=p.evaluate("furnaceInspection."+which+"()");f=n+"-report.json";download(p,"#export-"+which,f);b=(out/f).read_bytes();assert json.loads(b)==r and raw(p)==prior and writes(p)==w;exports.append(dict(name=n,kind=which,file=f,sha256=sha(b),rawSHA=hs(prior),bytes=len(b)));save("exports.json",exports);step("actual native report "+n,file=f,sha=sha(b))
def watch_motion(p,perturb=False):
 p.evaluate("""perturb=>{const raf=window.requestAnimationFrame;window.qaMotion={frames:[],first:true,restore:()=>{window.requestAnimationFrame=raf;return window.requestAnimationFrame===raf}};window.requestAnimationFrame=function(cb){if(cb.name!=='orderedTick')return raf.call(window,cb);return raf.call(window,t=>{const before=furnaceInspection.busy(),used=perturb?(qaMotion.first?-1:t+1000):t;qaMotion.first=false;cb(used);const g=furnaceInspection.metrics();if(before||furnaceInspection.busy())qaMotion.frames.push({nativeTime:t,usedTime:used,before,after:furnaceInspection.busy(),bodies:g.bodies,source:g.sourceRoot,film:g.film,epochs:furnaceInspection.frames()?.map(x=>x.phase)})})}}""",perturb)
def verify_motion(p,n,k,g0,g1,perturb=False,tag=None):
 r=p.evaluate("furnaceInspection.receipt()");seen=p.evaluate("qaMotion.frames");assert p.evaluate("qaMotion.restore()") is True and r["operation"]==n and r["carrier"]==k and r["authoredDry"] and [x["phase"] for x in r["frames"]]==list(range(5)) and len(seen)>=8
 rest={"small":[.246,.027,.127],"touch":[.289,.027,.127],"large":[.332,.027,.127]}[k];marker=[.285,.072,.088 if k=="small" else .114]
 path=[rest,[rest[0],.072,.127],[rest[0],.072,.160],[.285,.072,.160],marker]
 if n=="return":path=list(reversed(path))
 assert r["path"]==path and [x["position"] for x in r["frames"]]==path and g0["sourceRoot"]==g1["sourceRoot"] and body_identity(g0)==body_identity(g1) and g0["film"]==g1["film"]
 assert seen[0]["usedTime"]==-1 if perturb else all(x["nativeTime"]==x["usedTime"] for x in seen)
 indices=[];at=0
 for epoch in r["frames"][1:]:
  j=next((i for i in range(at,len(seen)) if epoch["phase"] in (seen[i]["epochs"] or []) and seen[i]["bodies"]==epoch["bodies"]),None);assert j is not None,(n,k,epoch);indices.append(j);at=j+1
 def midpoint(v):return all(math.dist(v,q)>1e-6 for q in path)
 assert any(midpoint(x["bodies"][k]["pose"]["local"]) for x in seen)
 for x in seen:
  assert x["source"]==g0["sourceRoot"] and body_identity(x)==body_identity(g0) and x["film"]==g0["film"] and all(x["bodies"][a]==g0["bodies"][a] for a in g0["bodies"] if a!=k)
 for a in g1["bodies"]:
  if a==k:assert g1["bodies"][a]["pose"]["local"]==path[-1]
  else:assert g1["bodies"][a]==g0["bodies"][a]
 v=dict(name=n+"-"+k,receipt=r,observer=seen,matchedIndices=indices,deliberatelyPerturbedTimestamp=perturb);f="motion-"+(tag or n+"-"+k)+".json";assert not (out/f).exists();save(f,v);motions.append(dict(operation=n,carrier=k,file=f,observed=len(seen),deliberatelyPerturbedTimestamp=perturb));save("motions.json",motions);step("actual 3D authored ordered motion "+n+" "+k,receipt=f,frames=len(seen))
def source_click(p,n,local,expected_node,material,action,changed,motion=None,perturb=False):
 q=fit_point(p,n,local);old=raw(p);s0=snapshot(p);g0=metric_data(p);w=writes(p)
 if motion:watch_motion(p,perturb)
 p.evaluate("""()=>{const c=document.querySelector('#instrument');window.qaPtr=[];for(const type of ['pointerdown','pointerup'])c.addEventListener(type,e=>qaPtr.push({type:e.type,trusted:e.isTrusted,target:e.target===c,owned:document.elementFromPoint(e.clientX,e.clientY)===c,pointerType:e.pointerType,point:[e.clientX,e.clientY]}),{capture:true,once:true})}""");p.mouse.click(*q["point"]);wait(p)
 hit=p.evaluate("furnaceInspection.lastHit()");pr=p.evaluate("qaPtr");g1=metric_data(p);a=raw(p);s1=snapshot(p);f=dict(name=n,hit=hit,local=local,target=q,pointer=pr,beforeSHA=hs(old),afterSHA=hs(a),writesBefore=w,writesAfter=writes(p),journalBefore=len(s0["journal"]),journalAfter=len(s1["journal"]));pointers.append(f);save("pointers.json",pointers)
 if n=="Carrier_small" and local==[.375,0,.5]:
  f.update(sourceRootBefore=g0["sourceRoot"],sourceRootAfter=g1["sourceRoot"],bodyIdentityBefore=body_identity(g0),bodyIdentityAfter=body_identity(g1));save("pointers.json",pointers)
  assert hit["blocked"] is True and f["sourceRootBefore"]==f["sourceRootAfter"] and f["bodyIdentityBefore"]==f["bodyIdentityAfter"],f
 assert hit["node"]==expected_node and hit["material"]==material and hit["action"]==action,f
 assert [x["type"] for x in pr]==["pointerdown","pointerup"] and all(x["trusted"] and x["target"] and x["owned"] and x["pointerType"]=="mouse" and math.dist(x["point"],q["point"])<=math.sqrt(2) for x in pr)
 assert len(s1["journal"])==len(s0["journal"])+int(changed) and (old!=a)==changed and writes(p)==w+int(changed) and g0["sourceRoot"]==g1["sourceRoot"] and body_identity(g0)==body_identity(g1)
 if motion:verify_motion(p,"check",motion,g0,g1,perturb)
 step("actual nearest source "+n,**f)
def return_carrier(p,k,perturb=False):
 g0=metric_data(p);old=raw(p);w=writes(p);watch_motion(p,perturb);click(p,"#return");g1=metric_data(p);assert raw(p)!=old and writes(p)==w+1 and state(p)["custody"]=="parked";verify_motion(p,"return",k,g0,g1,perturb)
def action(p,sel,change=True):
 old=raw(p);w=writes(p);click(p,sel);assert (raw(p)!=old)==change and writes(p)==w+int(change),(sel,old,raw(p));step("trusted accessible operator "+sel,changed=change,rawSHA=hs(raw(p)))
def apply_film(p,c):
 old=raw(p);g=metric_data(p)
 for k,v in c.items():type_field(p,k,v)
 assert raw(p)==old and metric_data(p)["film"]==g["film"];action(p,"#apply");assert state(p)["filmConfig"]==c and p.evaluate("furnaceInspection.film()") is None
def source_corners():
 b=(dist/"equipment/03-09/mini-mite-display.glb").read_bytes();j=json.loads(b[20:20+struct.unpack_from("<I",b,12)[0]]);corners=[]
 for n in j["nodes"]:
  if "mesh" not in n:continue
  for v in j["meshes"][n["mesh"]]["primitives"]:
   a=j["accessors"][v["attributes"]["POSITION"]]
   for x in (a["min"][0],a["max"][0]):
    for y in (a["min"][1],a["max"][1]):
     for z in (a["min"][2],a["max"][2]):corners.append([n["name"],[x,y,z]])
 return corners
POSES={"overall":([.92,.72,1.2],[.07,.18,.025]),"front":([.07,.18,1.2],[.07,.18,.025]),"rear":([.07,.18,-1.2],[.07,.18,.025]),"side":([1.2,.18,.025],[.07,.18,.025]),"plan":([.07,1.5,.02501],[.07,.18,.025]),"cabinet":([.48,.62,.76],[0,.19,0]),"controller":([0,.08,.72],[.012,.08,.139]),"gauge":([.43,.24,.66],[.285,.065,.11]),"film":([-.35,.28,.60],[-.32,.045,.115])}
WIDTHS=dict(overall=.92,front=.92,rear=.92,side=.92,plan=.92,cabinet=.62,controller=.29,gauge=.22,film=.16)
SCALES={"cabinet":(100,.145),"controller":(50,.104),"gauge":(20,.072),"film":(20,.052)}
TITLES={"cabinet":("DOCUMENTARY / UNPOWERED",.18,.038),"controller":("INACTIVE / LAYERS SPACED",.17,.033),"gauge":("NON-OEM Ø22 mm",.085,.022),"film":("HYPOTHETICAL FILM ×100 Y",.075,.023)}
def norm(v):q=math.sqrt(sum(x*x for x in v));return [x/q for x in v]
def cross(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
def label_crop(p,im,rect,n,obj,w,h):
 q=p.evaluate("([n,a])=>a.map(v=>furnaceInspection.project(n,v))",[obj,[[-w/2,h/2,0],[w/2,h/2,0],[-w/2,-h/2,0],[w/2,-h/2,0]]]);q=[[v[0]-rect["x"],v[1]-rect["y"]] for v in q];a,b,c,d=q;bounds=[min(x[0] for x in q),min(x[1] for x in q),max(x[0] for x in q),max(x[1] for x in q)];pw,ph=round(math.dist(a,b)),round(math.dist(a,c));assert 1<bounds[0]<bounds[2]<1599 and 1<bounds[1]<bounds[3]<1339 and pw>40 and ph>25,(n,bounds,pw,ph)
 af=((b[0]-a[0])/pw,(c[0]-a[0])/ph,a[0],(b[1]-a[1])/pw,(c[1]-a[1])/ph,a[1]);tile=im.transform((pw,ph),Image.Transform.AFFINE,af,resample=Image.Resampling.BILINEAR);f=n+".png";tile.save(out/f)
 bright=lambda x:x[0]>=175 and x[1]>=150 and x[2]>=115;dark=lambda x:max(x)<=80
 mx=max(6,round(pw*.06));my=max(6,round(ph*.08));pts=[(x,y) for y in range(my,ph-my) for x in range(mx,pw-mx) if bright(tile.getpixel((x,y)))];gh=max(y for x,y in pts)-min(y for x,y in pts)+1 if pts else 0;dk=sum(dark(tile.getpixel((x,y))) for y in range(my,ph-my) for x in range(mx,pw-mx))/max(1,(pw-2*mx)*(ph-2*my));v=dict(name=f,sha256=sha((out/f).read_bytes()),glyphHeight=gh,darkFraction=dk,bounds=bounds,sourceLabel=obj,projectedWidth=pw,projectedHeight=ph);crops.append(v);save("crops.json",crops);assert gh>=14 and dk>=.4,v;return v
def metric(p,n,screen):
 canvas=p.locator("#instrument");old=p.viewport_size;style=canvas.get_attribute("style");width=WIDTHS[n];scale=1600/width
 try:
  p.set_viewport_size({"width":1840,"height":1500});p.evaluate("window.scrollTo(0,0)");canvas.evaluate("c=>{c.style.cssText='position:fixed;left:120px;top:80px;width:1600px;height:1340px;margin:0;padding:0;border:0;z-index:2147483000;box-sizing:border-box'}")
  p.wait_for_function("(()=>{const c=document.querySelector('#instrument'),r=c.getBoundingClientRect(),g=c.getContext('webgl2');return r.width===1600&&r.height===1340&&c.width===1600&&c.height===1340&&g.drawingBufferWidth===1600&&g.drawingBufferHeight===1340})()")
  rect=canvas.evaluate("""c=>{const r=c.getBoundingClientRect(),g=c.getContext('webgl2'),s=getComputedStyle(c),xs=[r.left+.5,r.left+r.width/2,r.right-.5],ys=[r.top+.5,r.top+r.height/2,r.bottom-.5];return {x:r.x,y:r.y,width:r.width,height:r.height,bufferWidth:g.drawingBufferWidth,bufferHeight:g.drawingBufferHeight,canvasWidth:c.width,canvasHeight:c.height,dpr:devicePixelRatio,scrollX,scrollY,border:[s.borderLeftWidth,s.borderRightWidth,s.borderTopWidth,s.borderBottomWidth],padding:[s.paddingLeft,s.paddingRight,s.paddingTop,s.paddingBottom],ownership:xs.flatMap(x=>ys.map(y=>document.elementFromPoint(x,y)===c))}}""")
  g=metric_data(p);assert g["camera"]["pose"]==n and g["camera"]["width"]==width and g["camera"]["zoom"]==1 and g["contextReady"]
  basis=p.evaluate("a=>a.map(v=>furnaceInspection.project('Original_MiniMite_documentary_source',v))",[[0,0,0],[1,0,0],[0,1,0],[0,0,1]]);vec=[[basis[i][k]-basis[0][k] for k in (0,1)] for i in (1,2,3)]
  f=dict(name=n,screen=screen,rect=rect,widthM=width,scale=scale,projectedBasis=basis,projectedVectors=vec,camera=g["camera"],sourceRoot=g["sourceRoot"],actualPanelLayers=g["panelDisplayLayers"]);metrics_rows.append(f);f["png"]=shot(p,screen,"#instrument");save("metrics.json",metrics_rows)
  assert rect["x"]==120 and rect["y"]==80 and rect["width"]==rect["canvasWidth"]==rect["bufferWidth"]==1600 and rect["height"]==rect["canvasHeight"]==rect["bufferHeight"]==1340 and rect["dpr"]==1 and rect["scrollX"]==rect["scrollY"]==0 and all(rect["ownership"]) and rect["border"]==rect["padding"]==["0px"]*4 and f["png"]["width"]==1600 and f["png"]["height"]==1340
  pos,target=POSES[n];cam=g["camera"];assert math.dist(cam["position"],pos)<.0001 and math.dist(cam["target"],target)<1e-9
  forward=norm([cam["target"][i]-cam["position"][i] for i in range(3)]);right=norm(cross(forward,[0,1,0]));up=cross(right,forward);f["expectedDelta"]=[[scale*right[i],-scale*up[i]] for i in range(3)]
  assert all(abs(vec[i][k]-f["expectedDelta"][i][k])<.002 for i in range(3) for k in range(2))
  if n not in SCALES:
   corners=source_corners();vals=p.evaluate("a=>a.map(([n,v])=>furnaceInspection.project(n,v))",corners);f["sourceCorners"]=len(vals);f["sourceBounds"]=[min(v[0] for v in vals),min(v[1] for v in vals),max(v[0] for v in vals),max(v[1] for v in vals)];x0,y0,x1,y1=f["sourceBounds"];assert len(vals)==416 and 121<x0<x1<1719 and 81<y0<y1<1419
  else:
   mm,w=SCALES[n];h=w*.37;prefix=f"Authored_scale_{n}_{mm}mm_";assert g["scaleVisible"]==mm;ticks=p.evaluate("a=>a.map(n=>furnaceInspection.project(n))",[prefix+"tick_left",prefix+"tick_right"]);f["tickPixels"]=math.dist(ticks[0][:2],ticks[1][:2]);assert abs(f["tickPixels"]-mm/1000*scale)<.002
   hidden=[f"Authored_scale_{k}_{v[0]}mm_label" for k,v in SCALES.items() if k!=n];assert p.evaluate("a=>a.every(n=>furnaceInspection.project(n)===null)",hidden)
   im=Image.open(out/(screen+".png")).convert("RGB");f["label"]=label_crop(p,im,rect,screen+"-SI",prefix+"label",w*.92,h*.40);t,tw,th=TITLES[n];f["title"]=label_crop(p,im,rect,screen+"-LABEL","Authored_label_"+t,tw,th)
   bar=[]
   for i in range(9):
    v=p.evaluate("([n,a])=>furnaceInspection.project(n,a)",[prefix+"bar",[-mm/1000*.4+i*(mm/1000*.1),0,.00022]]);x,y=map(round,[v[0]-rect["x"],v[1]-rect["y"]]);assert 2<x<1598 and 2<y<1338
    pix=[im.getpixel((a,b))[:3] for a in range(x-1,x+2) for b in range(y-1,y+2)];match=sum(max(abs(c-d) for c,d in zip(q,[240,217,173]))<=12 for q in pix);bar.append(dict(pixel=[x,y],pixels=pix,match=match));assert match>=3,(screen,bar)
   f["barPixels"]=bar
  save("metrics.json",metrics_rows);step("actual integral metric "+screen,metric=f)
 finally:
  canvas.evaluate("(c,s)=>s===null?c.removeAttribute('style'):c.setAttribute('style',s)",style);p.set_viewport_size(old);wait(p);assert canvas.get_attribute("style")==style
def graph_views(p,n):
 for k in ("gauge","thermal"):
  sel="#"+k+"-chart";f=shot(p,n+"-"+k,sel)
  v=p.locator(sel).evaluate("""s=>({width:s.getBoundingClientRect().width,height:s.getBoundingClientRect().height,viewBox:s.viewBox.baseVal.width===600?[600,s.viewBox.baseVal.height]:null,texts:[...s.querySelectorAll('text')].map(t=>{const b=t.getBBox(),r=t.getBoundingClientRect();return {text:t.textContent,bounds:[b.x,b.y,b.width,b.height],client:[r.x,r.y,r.width,r.height],font:getComputedStyle(t).fontSize}}),paths:[...s.querySelectorAll('polyline')].map(t=>t.getAttribute('points')),textContent:s.textContent})""");assert v["viewBox"] and len(v["texts"])>=3
  boxes=[t["bounds"] for t in v["texts"]]
  def overlap(a,b):return min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0])>1 and min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1])>1
  assert all(0<=a[0]<a[0]+a[2]<=600 and 0<=a[1]<a[1]+a[3]<=v["viewBox"][1] for a in boxes) and all(not overlap(a,b) for i,a in enumerate(boxes) for b in boxes[:i]),(n,k,v)
  assert all(t["client"][3]>=10 for t in v["texts"]),(n,k,v)
  assert ("Mock Ø22" in v["textContent"] and "mm" in v["textContent"] if k=="gauge" else "°C" in v["textContent"] and "Time (s)" in v["textContent"])
  charts.append(dict(name=n,chart=k,png=f,actual=v));save("charts.json",charts);step("actual native SI chart "+n+" "+k)
def theme_observation(p):
 # No public station getter in this passive receipt; raw from original Storage get.
 return p.evaluate("""async k=>({callbacks:qaCallback,boundary:qaBoundary,underlying:qaUnderlying,sequence:qaRenderSeq,raw:qaPeek(k),writes:qaWrites,reads:qaReads,passive:qaPassive(),held:(await navigator.locks.query()).held.filter(x=>x.name===k).map(x=>x.name),storage:qaStoreEvents})""",key)
def same_identity(a,b):return all(a[k]==b[k] for k in ("sceneUUID","cameraUUID","sourceUUID","filmUUID","carrierIDs"))
def exact_callback(c):return c["ran"] and all(x in c["source"] for x in ("renderer.render(...last)","canvas.isConnected","getScissorTest"))
def healthy_theme(p,target,ident):
 old=raw(p);w=writes(p);p.evaluate("qaResetTheme()");theme(p,target)
 p.wait_for_function("qaCallback.some(x=>x.ran&&Number.isInteger(x.sequenceAfter))");p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
 o=theme_observation(p);assert o["callbacks"] and o["raw"]==old and o["writes"]==w and o["held"]==[key] and o["passive"]["sourceVisible"] and o["passive"]["canvasVisible"] and same_identity(o["passive"],ident)
 for cb in o["callbacks"]:
  assert exact_callback(cb) and cb["rawBefore"]==cb["rawAfter"]==old and cb["sequenceAfter"]==cb["sequenceBefore"]+1
  bs=[x for x in o["boundary"] if x["callbackId"]==cb["id"]];u=[x for x in o["underlying"] if x["callbackId"]==cb["id"]];assert len(bs)==len(u)==1
  b=bs[0];before,after=b["before"],b["after"];assert b["receiver"] and b["returned"] is True and b["thrown"] is None and before["sameScene"] and before["sameCamera"] and after["sameScene"] and after["sameCamera"] and before["reads"]+1==after["reads"] and before["writes"]==after["writes"]==w and before["raw"]==after["raw"]==u[0]["raw"]==old and before["sequence"]==cb["sequenceBefore"] and after["sequence"]==u[0]["sequence"]==cb["sequenceAfter"]
  assert all(same_identity(x,ident) and x["sourceVisible"] and x["filmVisible"] and x["canvasVisible"] for x in (before,after,u[0]))
 theme_proofs.append(dict(name="healthy-"+target,evidence=o));save("theme-proof.json",theme_proofs);step("actual original attached healthy callback "+target)
def stale_theme(p,peer,ident,external):
 old=raw(p);w=writes(p);p.evaluate("()=>{qaResetTheme();qaHoldShared=true;qaSuppress=true}")
 target="light" if p.locator("html").get_attribute("data-theme")=="dark" else "dark"
 # Deliberate controlled interleaving. Genuine trusted control changes theme;
 # the existing original shared callback is scheduled but held by the test
 # wrapper until a different actual page writes and reads B.
 p.locator("#theme").click()
 p.wait_for_function("qaCallback.some(x=>x.held&&!x.ran)&&typeof qaSharedResume==='function'");p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");pre=theme_observation(p);assert pre["raw"]==old and pre["held"]==[key] and pre["passive"]["sourceVisible"] and pre["passive"]["filmVisible"] and pre["passive"]["canvasVisible"] and same_identity(pre["passive"],ident)
 peer.evaluate("([k,v])=>qaExternalSet(k,v)",[key,external]);assert raw(peer)==external
 p.wait_for_function("qaStoreEvents.some(x=>x.suppressed&&x.relevant)")
 drift=theme_observation(p);assert drift["raw"]==external and drift["passive"]["sourceVisible"] and drift["passive"]["canvasVisible"] and drift["writes"]==w and drift["held"]==[key] and drift["sequence"]==pre["sequence"]
 p.evaluate("qaSharedResume()");p.wait_for_function("qaCallback.some(x=>x.ran&&Number.isInteger(x.sequenceAfter))")
 lease_free(p);o=theme_observation(p);assert o["raw"]==external and o["writes"]==w and o["held"]==[] and o["sequence"]==drift["sequence"]
 assert len(o["callbacks"])==1 and len([x for x in o["boundary"] if x["callbackId"] is not None])==1 and not [x for x in o["underlying"] if x["callbackId"] is not None]
 cb=o["callbacks"][0];b=next(x for x in o["boundary"] if x["callbackId"]==cb["id"]);before,after=b["before"],b["after"]
 assert exact_callback(cb) and cb["held"] and cb["rawBefore"]==cb["rawAfter"]==external and cb["sequenceBefore"]==cb["sequenceAfter"]==drift["sequence"] and cb["scheduledSequence"]<=drift["sequence"] and b["returned"] is False and b["thrown"] is None and b["receiver"] and before["sameScene"] and before["sameCamera"] and after["sameScene"] and after["sameCamera"] and before["reads"]+1==after["reads"] and before["writes"]==after["writes"]==w and before["raw"]==after["raw"]==external and before["sourceVisible"] and before["filmVisible"] and before["canvasVisible"]
 assert same_identity(before,ident) and same_identity(after,ident) and same_identity(o["passive"],ident)
 for a in (after,o["passive"]):
  assert not a["sourceVisible"] and not a["filmVisible"] and not a["lidVisible"] and a["carriersVisible"]==[False]*3 and all(not q["visible"] for q in a["labels"]) and a["canvasHeld"] and not a["canvasVisible"] and a["identity"]==a["custody"]=="Unknown saved state" and "No recovered carrier" in a["fitChart"] and "No recovered teaching trace" in a["thermalChart"] and a["rawExportDisabled"] and a["fitExportDisabled"] and a["filmExportDisabled"] and a["journalRows"]==0
 # First own getter only AFTER passive DOM/actual scene and lease evidence.
 diag=p.evaluate("()=>({snapshot:furnaceInspection.snapshot(),metrics:furnaceInspection.metrics(),receipt:furnaceInspection.receipt(),frames:furnaceInspection.frames(),fit:furnaceInspection.fit(),film:furnaceInspection.film(),projection:furnaceInspection.project('Carrier_small'),writable:furnaceInspection.writable(),canExport:furnaceInspection.canExport()})")
 assert diag["snapshot"] is None and diag["receipt"] is None and diag["frames"] is None and diag["fit"] is None and diag["film"] is None and diag["projection"] is None and not diag["writable"] and not diag["canExport"] and not diag["metrics"]["known"] and diag["metrics"]["sourceRoot"] is None
 theme_proofs.append(dict(name="stale-peer-before-callback",deliberateInterleaving=True,pre=pre,drift=drift,evidence=o,firstSubsequentPublicGetters=diag,peerExactRaw=raw(peer)));save("theme-proof.json",theme_proofs);shot(p,"shared-stale-unknown");step("actual original attached deferred stale refusal before getter",sequence=o["sequence"],oldSHA=hs(old),peerSHA=hs(external),writes=w)
def watch_replace(p,expected):
 p.evaluate("""([k,expected])=>{const raf=window.requestAnimationFrame,event=document.querySelector('#event'),button=document.querySelector('#replacement-confirm');const q={orderedRequests:0,orderedCallbacks:0,confirm:null,immediate:null};window.qaReplace=q;q.read=()=>{const raw=qaPeek(k);return {codes:raw===null?null:Array.from({length:raw.length},(_,i)=>raw.charCodeAt(i)),snapshot:furnaceInspection.snapshot(),metrics:furnaceInspection.metrics(),busy:furnaceInspection.busy(),writable:furnaceInspection.writable(),focus:document.activeElement===event,writes:qaWrites,actualLost:document.querySelector('#instrument').getContext('webgl2').isContextLost(),at:performance.now()}};q.before=q.read();window.requestAnimationFrame=function(cb){if(cb.name!=='orderedTick')return raf.call(window,cb);q.orderedRequests++;return raf.call(window,t=>{q.orderedCallbacks++;cb(t)})};button.addEventListener('click',e=>{q.confirm={trusted:e.isTrusted,target:e.target===button,detail:e.detail,open:document.querySelector('#replacement-consent').open}},{capture:true,once:true});const observer=new MutationObserver(()=>{if(q.immediate===null&&event.textContent.includes(expected))q.immediate=q.read()});observer.observe(event,{childList:true,characterData:true,subtree:true});q.finish=()=>new Promise(resolve=>raf.call(window,t=>{const observed=q.read();observed.rafTime=t;observer.disconnect();window.requestAnimationFrame=raf;resolve({before:q.before,immediate:q.immediate,observed,confirm:q.confirm,orderedRequests:q.orderedRequests,orderedCallbacks:q.orderedCallbacks,restored:window.requestAnimationFrame===raf})}))}""",[key,expected])
def replacement(p,n,prior,current,keyboard=False,damaged=False):
 p.wait_for_function("qaReplace.immediate!==null",timeout=30000);r=p.evaluate("qaReplace.finish()");r["case"]=n
 for phase in ("before","immediate","observed"):
  q=r[phase];cs=q.pop("codes");d=None if cs is None else b"".join(c.to_bytes(2,"little") for c in cs);bad=damaged and phase=="before";b=d if bad or d is None else d.decode("utf-16le","surrogatepass").encode();f=n+"-"+phase+(".utf16le.bin" if bad else ".json")
  if b is not None:(out/f).write_bytes(b)
  q.update(rawFile=f if b is not None else None,rawSHA=sha(b) if b is not None else None,rawBytes=len(b) if b is not None else None)
 replacements.append(r);save("replacements.json",replacements);a,b,c=r["before"],r["immediate"],r["observed"]
 assert r["confirm"]["trusted"] and r["confirm"]["target"] and r["confirm"]["open"] and (r["confirm"]["detail"]==0 if keyboard else r["confirm"]["detail"]>=1) and r["orderedRequests"]==r["orderedCallbacks"]==0 and b["writes"]==c["writes"]==a["writes"]+1 and r["restored"]
 assert (a["rawFile"] is None if prior is None else (out/a["rawFile"]).read_bytes()==prior) and (out/b["rawFile"]).read_bytes()==(out/c["rawFile"]).read_bytes()==current.encode()
 assert b["snapshot"]==c["snapshot"]==json.loads(current) and b["metrics"]["bodies"]==c["metrics"]["bodies"] and b["metrics"]["film"]==c["metrics"]["film"] and b["at"]<c["at"] and all(not z["busy"] and z["writable"] and z["focus"] and not z["actualLost"] for z in (b,c))
 if damaged:assert a["snapshot"] is None and a["metrics"]["sourceRoot"] is None
 else:assert a["metrics"]["sourceRoot"]==b["metrics"]["sourceRoot"] and body_identity(a["metrics"])==body_identity(b["metrics"]) and a["metrics"]["film"]["substrate"]["uuid"]==b["metrics"]["film"]["substrate"]["uuid"] and a["metrics"]["film"]["layer"]["uuid"]==b["metrics"]["film"]["layer"]["uuid"]
 step("actual canonical replacement "+n,receipt=r)
def import_fixture(p,name,n,keyboard=False):
 prior=raw(p);watch_replace(p,"Session restored after explicit consent");upload(p,"fixture-"+name+".json",answer="keyboard" if keyboard else True);v=fixture_current(p,name);replacement(p,n,prior.encode() if prior is not None else None,v,keyboard=keyboard)
def new_record(p,n):
 prior=raw(p);watch_replace(p,"New original witness started");p.locator("#new-btn").click();decide(p,True);v=fixture_current(p,"initial");replacement(p,n,prior.encode() if prior is not None else None,v)
def unknown(p,damaged=False,held=False):
 q=p.evaluate("""()=>({snapshot:furnaceInspection.snapshot(),metrics:furnaceInspection.metrics(),project:furnaceInspection.project('Carrier_small'),receipt:furnaceInspection.receipt(),frames:furnaceInspection.frames(),fit:furnaceInspection.fit(),film:furnaceInspection.film(),writable:furnaceInspection.writable(),canExport:furnaceInspection.canExport(),canRepair:furnaceInspection.canRepair(),identity:document.querySelector('#carrier-id').textContent,filmStatus:document.querySelector('#film-status').textContent,fitChart:document.querySelector('#gauge-chart').textContent,held:document.querySelector('#instrument').dataset.unrecoveredGraphics})""")
 assert q["snapshot"] is None and not q["metrics"]["known"] and q["metrics"]["sourceRoot"] is None and q["metrics"]["bodies"] is None and q["metrics"]["film"] is None and q["metrics"]["lid"] is None and q["project"] is None and q["receipt"] is None and q["frames"] is None and q["fit"] is None and q["film"] is None and not q["writable"] and q["canExport"]==damaged and q["identity"]=="Unknown saved state" and "No durable state recovered" in q["filmStatus"] and "No recovered carrier" in q["fitChart"] and (q["held"]=="held" if held else True),q
 return q
def loss(p):
 p.evaluate("()=>{qaGL=[];const c=document.querySelector('#instrument');window.qaLoss=c.getContext('webgl2').getExtension('WEBGL_lose_context');if(!qaLoss)throw Error('actual loss extension unavailable');qaLoss.loseContext()}");p.wait_for_function("document.querySelector('#instrument').getContext('webgl2').isContextLost()&&qaGL.some(x=>x.trusted&&x.lost)");lease_free(p)
def restore(p,known=True):
 p.evaluate("qaLoss.restoreContext()");p.wait_for_function("!document.querySelector('#instrument').getContext('webgl2').isContextLost()&&document.querySelector('#instrument').dataset.unrecoveredGraphics==='clear'"+("&&furnaceInspection.writable()" if known else "&&furnaceInspection.snapshot()===null"),timeout=30000);ev=p.evaluate("qaGL");assert ev==[dict(type="webglcontextlost",trusted=True,lost=True),dict(type="webglcontextrestored",trusted=True,lost=False)];return ev
def run(browser):
 # Ordinary build, positive original source path and signed dry checks.
 c=ctx(browser);p=page_new(c,"operator");assert p.evaluate("furnaceInspection.writable()") and raw(p) is None and snapshot(p)==json.loads(fixtures["initial"]["raw"]) and writes(p)==0
 assert download(p,"#archive-fit","original-clearance.json")=="original-mini-mite-dry-fit.json";b=(out/"original-clearance.json").read_bytes();assert b==(dist/"equipment/03-09/example-clearance.json").read_bytes() and sha(b)=="084ff14b10656b4d7a44071bc1265d376cff979906add93640156b9b0f7be5e0";step("exact original native archived fit",bytes=len(b),sha256=sha(b))
 theme(p,"dark");pose(p,"overall");viewport(p,"desktop-dark")
 for n in ("overall","front","rear","side","plan"):pose(p,n);metric(p,n,"metric-"+n)
 for t in ("dark","light"):
  theme(p,t)
  for n in ("cabinet","controller","gauge","film"):pose(p,n);metric(p,n,t+"-"+n)
  p.set_viewport_size({"width":390,"height":844});pose(p,"overall");viewport(p,"mobile-"+t);graph_views(p,"initial-mobile-"+t);p.set_viewport_size({"width":1440,"height":1080});wait(p)
 # Actual original buried front plate cannot be invoked through outer cover.
 theme(p,"dark");pose(p,"rear");source_click(p,"Cover_406x279",[.19685,.03977,-.5],"Cover_406x279","ivory",None,False)
 pose(p,"front");source_click(p,"Cover_406x279",[.19685,.03977,.5],"Cover_406x279","ivory","cutaway",True);assert state(p)["cutaway"] and not metric_data(p)["lid"]["visible"];shot(p,"documentary-cutaway","#instrument")
 action(p,"#cutaway");assert not state(p)["cutaway"] and metric_data(p)["lid"]["visible"]
 old=raw(p);w=writes(p);g0=metric_data(p);pose(p,"controller");layers=metric_data(p)["panelDisplayLayers"];assert len(layers)==5 and all(x["current"][:2]==x["original"][:2] and x["current"][2]==x["original"][2]+x["authoredOffsetM"] and x["authoredOffsetM"] in (.0005,.001,.0015) for x in layers)
 for n,mat in (("Inactive_upper_screen","base"),("Inactive_lower_screen","base"),("Decorative_blank_switch","paper")):source_click(p,n,[0,0,.5],n,mat,None,False)
 pose(p,"front");assert raw(p)==old and writes(p)==w and metric_data(p)["panelDisplayLayers"]==g0["panelDisplayLayers"];step("actual inactive panel layer offsets and exact ordinary restoration",layers=layers)
 # Same original bodies and six genuine ordered motions.
 coords={"small":(.375,"fit"),"touch":(.34,"touch"),"large":(.4,"reject")}
 for i,(k,outcome) in enumerate((("small","clear"),("touch","touch"),("large","blocked")),1):
  pose(p,"front");x,mat=coords[k]
  if k=="small":
   # Prior actual center lies at the real facing plate lower edge. Retain exact
   # trusted passive blocked receipt, then use the lower visible body strip.
   source_click(p,"Carrier_small",[.375,0,.5],"Gauge_facing_plate","paper",None,False)
  source_click(p,"Carrier_"+k,[x,-.25,.5],"Carrier_"+k,mat,"select",k!="small")
  if k=="small":
   # Original gauge facing plate occludes the fixed upper cap. Actual lower exposed
   # quarter is a separately fixed genuine passive first hit.
   source_click(p,"Carrier_small_cap",[0,.35,.5],"Gauge_facing_plate","paper",None,False);source_click(p,"Carrier_small_cap",[0,-.25,.5],"Carrier_small_cap","paper",None,False)
  source_click(p,"Blind_gauge_rim",[.40625,.5,0],"Blind_gauge_rim","stainless","check",True,motion=k,perturb=k=="touch")
  assert state(p)["selected"]==k and not p.locator("#import-btn").is_enabled() and not p.locator("#new-btn").is_enabled() and not p.locator("[data-carrier=large]").is_enabled()
  fit_science(p,k,k,outcome,i);record(p,"checked-"+k);report_download(p,"checked-"+k,"fit");pose(p,"gauge");shot(p,"marker-"+k,"#instrument");graph_views(p,"marker-"+k)
  return_carrier(p,k,perturb=k=="large");record(p,"returned-"+k)
 # Separate authored film. Source body and film UUIDs stable through arithmetic.
 pose(p,"film");old_film=metric_data(p)["film"];action(p,"#replay-film");film_science(p,"default");record(p,"default-film");report_download(p,"default-film","film");assert metric_data(p)["film"]["layer"]["uuid"]==old_film["layer"]["uuid"];metric(p,"film","default-film-metric")
 for t in ("dark","light"):
  theme(p,t);graph_views(p,"default-desktop-"+t);p.set_viewport_size({"width":390,"height":844});viewport(p,"film-mobile-"+t);graph_views(p,"default-mobile-"+t);p.set_viewport_size({"width":1440,"height":1080});wait(p)
 cases={"zero":dict(riseMs=0,holdMs=0,fallMs=0,stimulusMilliC=2000,initialNm=50000,initialProxyPpm=12345,assumedFullShrinkPpm=250000),"zero-stimulus":dict(riseMs=2000,holdMs=2000,fallMs=2000,stimulusMilliC=0,initialNm=50000,initialProxyPpm=0,assumedFullShrinkPpm=250000),"saturated":dict(riseMs=60000,holdMs=60000,fallMs=60000,stimulusMilliC=10000,initialNm=100000,initialProxyPpm=0,assumedFullShrinkPpm=500000)}
 for n,v in cases.items():
  g0=metric_data(p);apply_film(p,v);record(p,n+"-invalidated");action(p,"#replay-film");film_science(p,n);assert metric_data(p)["film"]["layer"]["uuid"]==g0["film"]["layer"]["uuid"] and body_identity(metric_data(p))==body_identity(g0);record(p,n+"-film");report_download(p,n+"-film","film");graph_views(p,n+"-desktop")
 # Native trusted path, consent cancellation, explicit restore, no operation RAF.
 old=raw(p);w=writes(p);upload(p,"fixture-small.json",synthetic=True);assert raw(p)==old and writes(p)==w and not p.locator("#replacement-consent").is_visible();step("synthetic file events refused")
 upload(p,"fixture-small.json",answer="escape");assert raw(p)==old and writes(p)==w;step("trusted file and Escape canceled without write")
 import_fixture(p,"small","import-active-small",keyboard=True);record(p,"import-active-small","small");assert not p.locator("#import-btn").is_enabled() and not p.locator("#new-btn").is_enabled()
 # Return imported mounted checkpoint via actual normal source-authored operation (distinct evidence).
 g0=metric_data(p);old=raw(p);w=writes(p);watch_motion(p);click(p,"#return");g1=metric_data(p);assert raw(p)==fixtures["returned"]["raw"] and writes(p)==w+1;verify_motion(p,"return","small",g0,g1,tag="imported-return");record(p,"imported-returned","returned")
 import_fixture(p,"zero","import-zero");record(p,"import-zero","zero");film_science(p,"import-zero")
 import_fixture(p,"cap","import-cap");record(p,"import-cap","cap");assert len(snapshot(p)["journal"])==96 and state(p)["custody"]=="parked" and not p.locator("#check").is_enabled() and p.locator("#new-btn").is_enabled();shot(p,"cap-terminal");new_record(p,"new-after-cap");record(p,"new-after-cap","initial")
 old=raw(p);w=writes(p);f="tampered.json";bad=json.loads(fixtures["small"]["raw"]);bad["source"]["fit"]="bad";(out/f).write_text(json.dumps(bad,separators=(",",":")));upload(p,f);message(p,"Import refused");assert raw(p)==old and writes(p)==w and not p.locator("#replacement-consent").is_visible();step("actual tampered canonical file refused")
 # Hold actual original shared callback; B is a real second page in same origin.
 action(p,"#replay-film");record(p,"theme-old","film");theme(p,"dark");p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");ident=p.evaluate("qaInstallBoundary()");assert ident["attached"]
 healthy_theme(p,"light",ident);healthy_theme(p,"dark",ident)
 peer=page_new(c,"theme-peer");assert not peer.evaluate("furnaceInspection.writable()") and raw(peer)==raw(p)
 stale_theme(p,peer,ident,fixtures["cutaway"]["raw"]);peers.append(dict(name="shared-theme",peerSHA=hs(raw(peer)),noOwnWrites=True));save("peers.json",peers);peer.close();p.close();c.close()
 # Real native GL historical state and existing lease; synthetic events cannot revoke it.
 c=ctx(browser);p=page_new(c,"gl");assert p.evaluate("furnaceInspection.writable()");action(p,"#replay-film");before=raw(p);w=writes(p)
 p.evaluate("()=>{const c=document.querySelector('#instrument');c.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));c.dispatchEvent(new Event('webglcontextrestored'))}");assert p.evaluate("furnaceInspection.writable()") and not probe(p) and raw(p)==before and writes(p)==w;synthetic=p.evaluate("qaGL");assert len(synthetic)==2 and all(not x["trusted"] and not x["lost"] for x in synthetic)
 g=metric_data(p);loss(p);assert not p.evaluate("furnaceInspection.writable()") and raw(p)==before;shot(p,"actual-gl-lost");ev=restore(p);assert snapshot(p)==json.loads(before) and raw(p)==before and writes(p)==w and body_identity(metric_data(p))==body_identity(g);contexts.append(dict(name="actual-gl",synthetic=synthetic,native=ev,rawSHA=hs(before)));save("contexts.json",contexts);shot(p,"actual-gl-restored");step("actual native GL restore unchanged raw and lease")
 peer=page_new(c,"gl-peer");assert not peer.evaluate("furnaceInspection.writable()")
 p.evaluate("()=>qaSuppress=true");loss(p);external=fixtures["large"]["raw"];peer.evaluate("([k,v])=>qaExternalSet(k,v)",[key,external]);assert raw(peer)==external;p.wait_for_function("qaStoreEvents.some(x=>x.suppressed&&x.relevant)")
 q=unknown(p,held=True);assert raw(p)==external and writes(p)==w;shot(p,"gl-peer-lost-unknown");ev=restore(p,known=False);q2=unknown(p);assert raw(p)==external and writes(p)==w;contexts.append(dict(name="gl-held-peer",native=ev,lost=q,restored=q2,peerSHA=hs(external)));save("contexts.json",contexts);step("actual lost-context peer drift unknown before true restore")
 peer.close();p.close();p=page_new(c,"gl-fresh");assert p.evaluate("furnaceInspection.writable()") and raw(p)==external;record(p,"gl-fresh","large")
 peer=page_new(c,"clear-peer");assert not peer.evaluate("furnaceInspection.writable()");loss(p);peer.evaluate("qaExternalClear()");p.wait_for_function("qaStoreEvents.some(x=>x.relevant&&x.key===null&&x.trusted)")
 q=unknown(p,held=True);assert raw(p) is None and writes(p)==0;shot(p,"gl-clear-lost");ev=restore(p,known=False);unknown(p);contexts.append(dict(name="gl-clear",native=ev,unknown=q,events=p.evaluate("qaStoreEvents")));save("contexts.json",contexts);step("actual peer localStorage clear while lost")
 peer.close();p.close();c.close()
 # Validated pending nonblocking consent; peer change before affirmative leaves exact B.
 c=ctx(browser);p=page_new(c,"consent-stale");action(p,"#replay-film");old=raw(p);w=writes(p);peer=page_new(c,"consent-peer");p.evaluate("()=>qaSuppress=true");upload(p,"fixture-small.json");wait_consent(p);external=fixtures["cutaway"]["raw"];peer.evaluate("([k,v])=>qaExternalSet(k,v)",[key,external]);assert raw(peer)==external;p.wait_for_function("qaStoreEvents.some(x=>x.relevant&&x.suppressed)");assert p.locator("#replacement-consent").is_visible();decide(p,True);lease_free(p);q=unknown(p);assert raw(p)==external and writes(p)==w;peers.append(dict(name="stale-consent",beforeSHA=hs(old),peerSHA=hs(external),unknown=q,ownWrites=w));save("peers.json",peers);step("actual confirmed stale file replacement refused after peer B")
 peer.close();p.close();c.close()
 # Startup denied, active denied, quota and exact malformed numeric forensic.
 c=ctx(browser,deny=True,stored=fixtures["small"]["raw"]);p=page_new(c,"startup-denied");q=unknown(p);assert raw(p)==fixtures["small"]["raw"] and writes(p)==0;shot(p,"startup-denied");step("actual startup read denial no default identity")
 p.close();c.close();c=ctx(browser,stored=fixtures["small"]["raw"]);p=page_new(c,"active-denied");assert p.evaluate("furnaceInspection.writable()");p.evaluate("()=>qaDeny=true");q=unknown(p);assert raw(p)==fixtures["small"]["raw"] and writes(p)==0;shot(p,"active-denied");step("actual active read denial no cached authority");p.close()
 p=page_new(c,"quota");assert p.evaluate("furnaceInspection.writable()") and state(p)["custody"]=="inspection-marker";p.evaluate("()=>qaQuota=true");p.locator("#return").click();wait(p);q=unknown(p);assert raw(p)==fixtures["small"]["raw"] and writes(p)==0 and counts(p)["attempts"]==1;shot(p,"quota-unknown");step("actual quota failure preserves prior exact bytes")
 p.close();p=page_new(c,"seed-malformed");malformed=[120,0,55296,13,10];p.evaluate("([k,cs])=>qaExternalSet(k,String.fromCharCode(...cs))",[key,malformed]);p.close();p=page_new(c,"damaged");q=unknown(p,damaged=True);assert codes(p)==malformed and q["canRepair"]
 assert download(p,"#export","damaged.utf16le.bin")=="furnace-damaged.utf16le.bin";binary=b"".join(x.to_bytes(2,"little") for x in malformed);assert (out/"damaged.utf16le.bin").read_bytes()==binary and codes(p)==malformed and writes(p)==0;shot(p,"damaged-forensic");step("actual exact numeric malformed UTF16 forensic",units=malformed,sha256=sha(binary))
 watch_replace(p,"Damaged record repaired");upload(p,"fixture-zero.json",kind="repair",answer=True);v=fixture_current(p,"zero");replacement(p,"repair-zero",binary,v,damaged=True);record(p,"repair-zero","zero");p.close();c.close()
 # Actual original executable fetched once then verified Blob; poisoned second unused.
 c=ctx(browser);hits=[]
 def second(p):
  def handler(route):
   hits.append(route.request.url)
   if len(hits)==1:route.continue_()
   else:route.fulfill(status=200,content_type="text/javascript",body="throw Error('poison second')")
  p.route("**/equipment-prototypes/03-09/current/fit.mjs*",handler)
 p=page_new(c,"verified-blob",route=second);assert len(hits)==1 and p.evaluate("qaBlobs")[0]["sha256"]=="122ab85a6c07e1f38b506439c15cc0f6b9a25d9bce01bdc35ec9c347bcdd0c91";g0=metric_data(p);watch_motion(p);action(p,"#check");verify_motion(p,"check","small",g0,metric_data(p),tag="verified-blob-check");record(p,"verified-blob","small");step("actual verified original Blob, poisoned second never requested",hits=hits,blobs=p.evaluate("qaBlobs"));p.close();c.close()
 c=ctx(browser);hits=[]
 def poison(p):
  def handler(route):hits.append(route.request.url);route.fulfill(status=200,content_type="text/javascript",body="throw Error('poison first')")
  p.route("**/equipment-prototypes/03-09/current/fit.mjs*",handler)
 p=page_new(c,"poison-first",ready=False,route=poison);p.wait_for_function("document.querySelector('#authority').textContent.includes('Source digest mismatch')");assert len(hits)==1 and p.evaluate("typeof furnaceInspection==='undefined'&&qaBlobs.length===0&&qaWrites===0") and raw(p) is None;shot(p,"poison-first-refusal");step("actual poisoned first executable rejected before controller",hits=hits);p.close();c.close()

passed=False;browser_version=None
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=args.chrome,headless=False,args=FLAGS);browser_version=browser.version;run(browser);browser.close()
 # Exact actual positive build identity; no broad warning-free claim.
 assert not errors and not dialogs,(errors,dialogs)
 assert all(x["url"].startswith((base+"/","blob:"+base+"/","data:")) for x in requests),[x for x in requests if not x["url"].startswith((base+"/","blob:"+base+"/","data:"))]
 expected={"events":115,"screens":58,"crops":18,"metrics":14,"pointers":14,"motions":8,"nativeFiles":8,"replacements":5,"contexts":3,"peers":2,"layouts":5,"charts":24,"exports":7,"science":8,"rawRows":22,"themeProofs":3}
 actual=dict(events=len(events),screens=len(screens),crops=len(crops),metrics=len(metrics_rows),pointers=len(pointers),motions=len(motions),nativeFiles=len(files),replacements=len(replacements),contexts=len(contexts),peers=len(peers),layouts=len(layouts),charts=len(charts),exports=len(exports),science=len(science),rawRows=len(raw_rows),themeProofs=len(theme_proofs))
 assert actual==expected,(actual,expected)
 passed=True
finally:
 for n,v in (("events",events),("screens",screens),("crops",crops),("errors",errors),("requests",requests),("console",console),("dialogs",dialogs),("metrics",metrics_rows),("pointers",pointers),("motions",motions),("browser-raw-rows",raw_rows),("native-files",files),("replacements",replacements),("contexts",contexts),("startup",startup),("peers",peers),("layouts",layouts),("charts",charts),("exports",exports),("science",science),("theme-proof",theme_proofs)):save(n+".json",v)
 summary=dict(passQA=passed,scope="Actual standard built dist documentary gauge and independent hypothetical film only; no physical/calibrated/OEM/native/Quest or production deployment",events=len(events),screens=len(screens),crops=len(crops),metrics=len(metrics_rows),pointers=len(pointers),motions=len(motions),nativeFiles=len(files),replacements=len(replacements),contexts=len(contexts),peers=len(peers),layouts=len(layouts),charts=len(charts),exports=len(exports),science=len(science),rawRows=len(raw_rows),themeProofs=len(theme_proofs),errors=errors,dialogs=dialogs,consoleTypes=sorted({x["type"] for x in console}),consoleCount=len(console),browser=browser_version,flags=FLAGS)
 save("summary.json",summary);print(("PASS " if passed else "FAILED ")+json.dumps(summary,ensure_ascii=True),flush=True);srv.shutdown()
