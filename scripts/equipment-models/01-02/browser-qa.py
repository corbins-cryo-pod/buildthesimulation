"""Actual raw standalone 01-02 validation; uniform inert slab, no physical or native Palace claim."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread,Lock
import argparse,json,math,hashlib,traceback,struct
from PIL import Image,ImageStat
from playwright.sync_api import sync_playwright
p0=argparse.ArgumentParser();p0.add_argument("--chrome",required=True);p0.add_argument("--public",default="public");p0.add_argument("--out",required=True);args=p0.parse_args();out=Path(args.out);out.mkdir(parents=True,exist_ok=True);key="bts.instrument.01-02.current.v1";lock=Lock()
def sha(b):return hashlib.sha256(b).hexdigest()
def hs(s):return sha(s.encode()) if s is not None else None
def save(n,o):(out/n).write_text(json.dumps(o,indent=2,ensure_ascii=True)+"\n")
def prov(o):
 with lock,(out/"responses.jsonl").open("a") as f:f.write(json.dumps(o,ensure_ascii=True)+"\n")
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def log_request(self,code="-",size="-"):prov(dict(kind="http",url="http://"+str(self.headers.get("Host"))+self.path,method=self.command,status=int(code) if str(code).isdigit() else str(code)))
srv=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(Path(args.public).resolve())));Thread(target=srv.serve_forever,daemon=True).start();base=f"http://127.0.0.1:{srv.server_port}";url=base+"/equipment-prototypes/01-02/current/"
events=[];screens=[];crops=[];errors=[];requests=[];console=[];dialogs=[];metrics_rows=[];pointers=[];motions=[];raw_rows=[];files=[];replacements=[];contexts=[];startup=[];peers=[];layouts=[];maps=[];exports=[];science=[]
def step(title,**v):events.append(dict(step=title,**v));save("events.json",events);print(title,json.dumps(v,ensure_ascii=True),flush=True)
def snapshot(p):return p.evaluate("fieldInspection.snapshot()")
def state(p):return snapshot(p)["state"]
def raw(p):return p.evaluate("k=>localStorage.getItem(k)",key)
def metric_data(p):return p.evaluate("fieldInspection.metrics()")
def report(p):return p.evaluate("fieldInspection.report()")
def wait(p):p.wait_for_function("window.fieldInspection!==undefined&&!fieldInspection.busy()",timeout=30000)
def message(p,s):p.wait_for_function("s=>document.querySelector('#event').textContent.includes(s)",arg=s,timeout=30000)
def shot(p,n,sel=None):
 f=out/(n+".png")
 if sel:p.locator(sel).screenshot(path=f,scale="css")
 else:p.screenshot(path=f,full_page=True)
 with Image.open(f) as im:
  std=ImageStat.Stat(im.convert("RGB")).stddev;v=dict(name=n,width=im.width,height=im.height,stddev=std,sha256=sha(f.read_bytes()));screens.append(v);save("screens.json",screens);assert im.width>250 and im.height>100 and max(std)>5,(n,im.size,std)
 return v
DRAW_OBSERVER="""(()=>{const C=CanvasRenderingContext2D.prototype,fr=C.fillRect,ft=C.fillText,a=C.arc;let seq=0;const records=new WeakMap();window.qaDraw={};window.qaCanvas={};const is=c=>c.canvas.width===1000&&c.canvas.height===570;function rec(c){return records.get(c.canvas)};C.fillRect=function(x,y,w,h){if(is(this)){if(x===0&&y===0&&w===1000&&h===570)records.set(this.canvas,{sequence:++seq,rects:[],texts:[],arcs:[]});const r=rec(this);if(r)r.rects.push({xy:[x,y,w,h],color:this.fillStyle})}return fr.apply(this,arguments)};C.fillText=function(t,x,y,max){if(is(this)){const r=rec(this),s=String(t);if(r){if(r.texts.length===0){const k=this.canvas.id==='potential-map'?'nativePotential':this.canvas.id==='boundary-map'?'nativeBoundary':s.startsWith('POTENTIAL')?'screenPotential':'screenBoundary';qaDraw[k]=r;qaCanvas[k]=this.canvas}const z=this.measureText(s);r.texts.push({text:s,x,y,max:max??null,font:this.font,color:this.fillStyle,width:z.width,ascent:z.actualBoundingBoxAscent,descent:z.actualBoundingBoxDescent})}}return ft.apply(this,arguments)};C.arc=function(x,y,radius,...rest){const r=rec(this);if(r)r.arcs.push([x,y,radius]);return a.call(this,x,y,radius,...rest)}})()"""
def init(p,label,ready=True):
 p.add_init_script(DRAW_OBSERVER);p.on("pageerror",lambda e:errors.append(str(e)));p.on("request",lambda r:requests.append(r.url));p.on("response",lambda r:prov(dict(kind="browser-response",url=r.url,status=r.status,method=r.request.method,resourceType=r.request.resource_type,page=label)));p.on("requestfailed",lambda r:prov(dict(kind="browser-requestfailed",url=r.url,failure=r.failure,resourceType=r.resource_type,page=label)))
 def log(m):
  q=dict(kind="console",page=label,type=m.type,text=m.text,location=m.location);console.append(q);prov(q)
 p.on("console",log)
 def native(d):dialogs.append(d.message);errors.append("Unexpected native dialog: "+d.message);d.dismiss()
 p.on("dialog",native);p.goto(url,wait_until="domcontentloaded")
 if not ready:return
 try:
  wait(p);p.evaluate("document.fonts.ready");p.wait_for_function("['nativePotential','nativeBoundary','screenPotential','screenBoundary'].every(k=>qaDraw[k]?.texts.length>2)");startup.append(dict(label=label,authority=p.locator("#authority").inner_text(),draw=p.evaluate("Object.fromEntries(Object.entries(qaDraw).map(([k,v])=>[k,v.sequence]))")))
 except Exception:
  startup.append(dict(label=label,ready=False,authority=p.locator("#authority").inner_text(timeout=2000)));p.screenshot(path=out/("startup-failed-"+label+".png"),full_page=True);(out/("startup-failed-"+label+".html")).write_text(p.content());raise
def pose(p,n):p.locator('[data-pose="'+n+'"]').click();wait(p)
def click(p,s):p.locator(s).click();wait(p)
def theme(p,v):
 if p.locator("html").get_attribute("data-theme")!=v:click(p,"#theme")
 assert p.locator("html").get_attribute("data-theme")==v
def download(p,sel,n):
 with p.expect_download(timeout=15000) as d:p.locator(sel).click()
 d.value.save_as(out/n);return d.value.suggested_filename
def writes_init(p):p.evaluate("""k=>{const orig=Storage.prototype.setItem;window.qaWrites=0;window.qaAttempts=0;Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k){qaAttempts++;const q=orig.call(this,x,v);qaWrites++;return q}return orig.call(this,x,v)}}""",key)
def writes(p):return p.evaluate("qaWrites")
def choose(p,s,v):
 loc=p.locator(s);opts=loc.evaluate("s=>[...s.options].map(o=>o.value)")
 if loc.input_value()!=v:
  loc.focus();p.keyboard.press("Home")
  for _ in range(opts.index(v)):p.keyboard.press("ArrowDown")
 assert loc.input_value()==v
def type_field(p,s,v):
 loc=p.locator(s);loc.click();p.keyboard.press("ControlOrMeta+A");p.keyboard.type(str(v));p.keyboard.press("Tab");assert float(loc.input_value())==float(v),(s,loc.input_value(),v)
def fit(p,n,v):
 p.locator("#instrument").scroll_into_view_if_needed();q=p.evaluate("""([n,v])=>{const c=document.querySelector('#instrument'),point=fieldInspection.project(n,v),r=c.getBoundingClientRect(),[x,y]=point;return {point:point.slice(0,2),depth:point[2],ndc:[2*(x-r.x)/r.width-1,1-2*(y-r.y)/r.height],inner:[innerWidth,innerHeight],owned:document.elementFromPoint(x,y)===c}}""",[n,v]);assert q["owned"] and all(abs(v)<1 for v in q["ndc"]) and abs(q["depth"])<1 and all(0<v<q["inner"][i] for i,v in enumerate(q["point"])),q;return q
def viewport(p,n):
 q=p.evaluate("()=>{const r=document.documentElement,b=document.body;return {clientWidth:r.clientWidth,scrollWidth:r.scrollWidth,bodyScroll:b.scrollWidth,scrollX,innerWidth,visualWidth:visualViewport.width,theme:r.dataset.theme,fonts:document.fonts.status,tableStyle:getComputedStyle(document.querySelector('.study-table th')).textTransform}}");layouts.append(dict(name=n,**q));shot(p,n);assert q["scrollWidth"]==q["clientWidth"] and q["bodyScroll"]<=q["clientWidth"] and q["scrollX"]==0 and q["fonts"]=="loaded" and q["tableStyle"]=="none";step("strict actual viewport "+n,layout=q)
def source_corners():
 b=(Path(args.public)/"equipment/01-02/workstation.glb").read_bytes();j=json.loads(b[20:20+struct.unpack_from("<I",b,12)[0]]);outp=[]
 for n in j["nodes"]:
  if "mesh" not in n:continue
  for r in j["meshes"][n["mesh"]]["primitives"]:
   a=j["accessors"][r["attributes"]["POSITION"]]
   for x in (a["min"][0],a["max"][0]):
    for y in (a["min"][1],a["max"][1]):
     for z in (a["min"][2],a["max"][2]):outp.append([n["name"],[x,y,z]])
 return outp
POSES={"overall":([1.8,1.7,2.4],[0,.66,0]),"front":([0,.66,2.4],[0,.66,0]),"rear":([0,.66,-2.4],[0,.66,0]),"side":([2.4,.66,0],[0,.66,0]),"plan":([0,2.7,.00002],[0,.6,0]),"installation":([-1.8,1.7,2.4],[0,.66,0])}
def norm(v):q=math.sqrt(sum(x*x for x in v));return [x/q for x in v]
def cross(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
def label_crop(p,im,rect,n,obj,w,h):
 q=p.evaluate("([n,a])=>a.map(v=>fieldInspection.project(n,v))",[obj,[[-w/2,h/2,0],[w/2,h/2,0],[-w/2,-h/2,0],[w/2,-h/2,0]]]);q=[[v[0]-rect["x"],v[1]-rect["y"]] for v in q];a,b,c,d=q;bounds=[min(x[0] for x in q),min(x[1] for x in q),max(x[0] for x in q),max(x[1] for x in q)];pw,ph=round(math.dist(a,b)),round(math.dist(a,c));assert 1<bounds[0]<bounds[2]<1599 and 1<bounds[1]<bounds[3]<1339 and pw>40 and ph>25
 af=((b[0]-a[0])/pw,(c[0]-a[0])/ph,a[0],(b[1]-a[1])/pw,(c[1]-a[1])/ph,a[1]);tile=im.transform((pw,ph),Image.Transform.AFFINE,af,resample=Image.Resampling.BILINEAR);f=n+".png";tile.save(out/f)
 bright=lambda x:x[0]>=175 and x[1]>=150 and x[2]>=115;dark=lambda x:max(x)<=80
 pts=[(x,y) for y in range(6,ph-6) for x in range(6,pw-6) if bright(tile.getpixel((x,y)))];gh=max(y for x,y in pts)-min(y for x,y in pts)+1 if pts else 0;dk=sum(dark(tile.getpixel((x,y))) for y in range(6,ph-6) for x in range(6,pw-6))/max(1,(pw-12)*(ph-12));v=dict(name=f,sha256=sha((out/f).read_bytes()),glyphHeight=gh,darkFraction=dk,bounds=bounds,sourceLabel=obj);crops.append(v);save("crops.json",crops);assert gh>=14 and dk>=.4,v;return v
def sample_pixels(im,points):
 outp=[]
 for r in points:
  x,y=map(round,r["pixel"]);assert 2<x<im.width-2 and 2<y<im.height-2,r;pix=[im.getpixel((i,j))[:3] for i in range(x-1,x+2) for j in range(y-1,y+2)];wanted=r["rgb"];match=sum(max(abs(c-d) for c,d in zip(v,wanted))<=12 for v in pix);outp.append(dict(**r,pixels=pix,match=match));assert match>=3,(r,pix)
 return outp
def wait_consent(p):p.locator("#replacement-consent").wait_for(state="visible",timeout=30000);assert p.evaluate("document.querySelector('#replacement-consent').open&&document.activeElement===document.querySelector('#replacement-cancel')")
def decide(p,v):
 wait_consent(p)
 if v=="escape":p.keyboard.press("Escape")
 elif v=="keyboard":p.locator("#replacement-confirm").focus();p.keyboard.press("Space")
 elif v is True:p.locator("#replacement-confirm").click()
 else:p.locator("#replacement-cancel").click()
 p.locator("#replacement-consent").wait_for(state="hidden",timeout=30000)
def upload(p,n,kind="json",answer=None,synthetic=False):
 path=(out/n).resolve();b=path.read_bytes();w=writes(p);id={"json":"import-file","repair":"repair-file"}[kind];button={"json":"#import-btn","repair":"#repair-btn"}[kind]
 prior=p.evaluate("k=>{const s=localStorage.getItem(k);return s===null?null:Array.from({length:s.length},(_,i)=>s.charCodeAt(i))}",key)
 p.evaluate("""([k,id])=>{window.qaFiles=[];for(const type of ['input','change'])document.addEventListener(type,function listener(e){if(e.target.id!==id)return;document.removeEventListener(type,listener,true);const f=[...(e.target.files??[])],s=localStorage.getItem(k),q={type,trusted:e.isTrusted,target:e.target.id,codes:s===null?null:Array.from({length:s.length},(_,i)=>s.charCodeAt(i)),writes:qaWrites,files:f.map(x=>({name:x.name,size:x.size,type:x.type,sha256:null,error:null}))};qaFiles.push(q);f.forEach((x,i)=>Blob.prototype.arrayBuffer.call(x).then(v=>crypto.subtle.digest('SHA-256',v)).then(v=>q.files[i].sha256=Array.from(new Uint8Array(v),z=>z.toString(16).padStart(2,'0')).join(''),err=>q.files[i].error=String(err)))},true)}""",[key,id])
 with p.expect_file_chooser(timeout=15000) as chooser:p.locator(button).click()
 if synthetic:chooser.value.set_files(dict(name=path.name,mimeType="application/json",buffer=b))
 else:chooser.value.set_files(str(path))
 p.wait_for_function("qaFiles.length===2&&qaFiles.every(x=>x.files.every(f=>f.sha256||f.error))",timeout=15000);rows=p.evaluate("qaFiles");q=dict(name=n,kind=kind,synthetic=synthetic,events=rows,fileSHA=sha(b),bytes=len(b));files.append(q);save("native-files.json",files)
 assert [x["type"] for x in rows]==["input","change"] and all(x["trusted"]!=synthetic and x["target"]==id and x["writes"]==w and x["codes"]==prior and len(x["files"])==1 and x["files"][0]["name"]==path.name and x["files"][0]["size"]==len(b) and x["files"][0]["sha256"]==sha(b) and x["files"][0]["error"] is None for x in rows),q
 assert all(x["files"][0]["type"]=="application/json" for x in rows)
 if answer is not None:decide(p,answer)
def watch_replace(p,expected):
 p.evaluate("""([k,expected])=>{const raf=window.requestAnimationFrame,set=Storage.prototype.setItem,event=document.querySelector('#event'),button=document.querySelector('#replacement-confirm');const q={orderedRequests:0,orderedCallbacks:0,writes:0,confirm:null,immediate:null};window.qaReplace=q;q.read=()=>{const raw=localStorage.getItem(k);return {codes:raw===null?null:Array.from({length:raw.length},(_,i)=>raw.charCodeAt(i)),snapshot:fieldInspection.snapshot(),metrics:fieldInspection.metrics(),busy:fieldInspection.busy(),writable:fieldInspection.writable(),focus:document.activeElement===event,actualLost:document.querySelector('#instrument').getContext('webgl2').isContextLost(),at:performance.now()}};q.before=q.read();window.requestAnimationFrame=function(cb){if(cb.name!=='orderedTick')return raf.call(window,cb);q.orderedRequests++;return raf.call(window,t=>{q.orderedCallbacks++;cb(t)})};Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)q.writes++;return set.call(this,x,v)};button.addEventListener('click',e=>{q.confirm={trusted:e.isTrusted,target:e.target===button,detail:e.detail,open:document.querySelector('#replacement-consent').open}},{capture:true,once:true});const observer=new MutationObserver(()=>{if(q.immediate===null&&event.textContent.includes(expected))q.immediate=q.read()});observer.observe(event,{childList:true,characterData:true,subtree:true});q.finish=()=>new Promise(resolve=>raf.call(window,t=>{const observed=q.read();observed.rafTime=t;observer.disconnect();window.requestAnimationFrame=raf;Storage.prototype.setItem=set;resolve({before:q.before,immediate:q.immediate,observed,confirm:q.confirm,writes:q.writes,orderedRequests:q.orderedRequests,orderedCallbacks:q.orderedCallbacks,restored:window.requestAnimationFrame===raf&&Storage.prototype.setItem===set})}))}""",[key,expected])
def replacement(p,n,prior,current,keyboard=False,damaged=False):
 p.wait_for_function("qaReplace.immediate!==null",timeout=30000);r=p.evaluate("qaReplace.finish()");r["case"]=n
 for phase in ("before","immediate","observed"):
  q=r[phase];codes=q.pop("codes");d=None if codes is None else b"".join(c.to_bytes(2,"little") for c in codes);bad=damaged and phase=="before";b=d if bad or d is None else d.decode("utf-16le","surrogatepass").encode();f=n+"-"+phase+(".utf16le.bin" if bad else ".json")
  if b is not None:(out/f).write_bytes(b)
  q.update(rawFile=f if b is not None else None,rawSHA=sha(b) if b is not None else None,rawBytes=len(b) if b is not None else None)
 replacements.append(r);save("replacements.json",replacements);a,b,c=r["before"],r["immediate"],r["observed"]
 assert r["confirm"]["trusted"] and r["confirm"]["target"] and r["confirm"]["open"] and (r["confirm"]["detail"]==0 if keyboard else r["confirm"]["detail"]>=1) and r["orderedRequests"]==r["orderedCallbacks"]==0 and r["writes"]==1 and r["restored"]
 assert (a["rawFile"] is None if prior is None else (out/a["rawFile"]).read_bytes()==prior) and (out/b["rawFile"]).read_bytes()==(out/c["rawFile"]).read_bytes()==current.encode()
 assert b["snapshot"]==c["snapshot"]==json.loads(current) and b["metrics"]["controls"]==c["metrics"]["controls"] and b["metrics"]["screens"]==c["metrics"]["screens"] and b["metrics"]["specimen"]==c["metrics"]["specimen"] and b["at"]<c["at"] and all(not z["busy"] and z["writable"] and z["focus"] and not z["actualLost"] for z in (b,c))
 if damaged:assert a["snapshot"] is None and a["metrics"]["sourceRoot"] is None
 else:assert a["metrics"]["sourceRoot"]==b["metrics"]["sourceRoot"] and a["metrics"]["screens"]==b["metrics"]["screens"] and a["metrics"]["controls"]==b["metrics"]["controls"] and all(a["metrics"]["specimen"][k]["uuid"]==b["metrics"]["specimen"][k]["uuid"] for k in ("slab","electrodes"))
 step("actual canonical replacement "+n,receipt=r)
def check_fixture(p,n):
 v=fixtures[n]["raw"];assert raw(p)==v and snapshot(p)==json.loads(v);return v
def probe(p):return p.evaluate("k=>navigator.locks.request(k,{ifAvailable:true,mode:'exclusive'},l=>!!l)",key)
def lease_free(p):p.wait_for_function("async k=>!(await navigator.locks.query()).held.some(l=>l.name===k)",arg=key)
def loss(p):
 p.evaluate("()=>{window.qaGL=[];const c=document.querySelector('#instrument');for(const type of ['webglcontextlost','webglcontextrestored'])c.addEventListener(type,e=>qaGL.push({type,trusted:e.isTrusted,lost:c.getContext('webgl2').isContextLost()}));window.qaLoss=c.getContext('webgl2').getExtension('WEBGL_lose_context');qaLoss.loseContext()}");p.wait_for_function("!fieldInspection.writable()&&document.querySelector('#instrument').getContext('webgl2').isContextLost()")
def restore(p,known=True):
 p.evaluate("qaLoss.restoreContext()");p.wait_for_function("!document.querySelector('#instrument').getContext('webgl2').isContextLost()&&document.querySelector('#instrument').dataset.unrecoveredGraphics==='clear'"+("&&fieldInspection.writable()" if known else "&&fieldInspection.snapshot()===null"),timeout=30000);ev=p.evaluate("qaGL");assert ev==[dict(type="webglcontextlost",trusted=True,lost=True),dict(type="webglcontextrestored",trusted=True,lost=False)];return ev
def refusal(p,s,needle,n):
 old=raw(p);w=writes(p);click(p,s);message(p,needle);assert raw(p)==old and writes(p)==w;step("actual refusal "+n,sha=hs(old),writes=0)
fixtures={x["name"]:x for x in json.loads((out/"node22-canonical.json").read_text())};assert len(fixtures)==12 and (out/"node22-canonical.json").read_bytes()==(out/"node24-canonical.json").read_bytes()
for n,x in fixtures.items():assert hs(x["raw"])==x["rawSha256"];(out/("fixture-"+n+".json")).write_bytes(x["raw"].encode())
def decode_report(p):
 # Actual public browser report serialization; CSV independently reconstructed in JS and matched against real native downloads below.
 return p.evaluate(r"""async k=>{const raw=localStorage.getItem(k),s=fieldInspection.snapshot()?.state,r=fieldInspection.report();const digest=async x=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x)))].map(v=>v.toString(16).padStart(2,'0')).join('');const json=r?JSON.stringify(r):null;let csv=null;if(r){const quote=x=>'"'+String(x).replace(/"/g,'""')+'"',keys=Object.keys(r.points[0]);csv=['sampleId,revision,kind,'+keys.join(','),...r.points.map(p=>[quote(r.sampleId),r.revision,r.kind,...keys.map(k=>p[k])].join(','))].join('\n')+'\n'}const result={raw,rawSha256:await digest(raw),resultSha256:json===null?null:await digest(json),csvSha256:csv===null?null:await digest(csv),resultBytes:json===null?0:new TextEncoder().encode(json).length,csvBytes:csv===null?0:new TextEncoder().encode(csv).length,currentA:r?.total.currentA??null,centerV:r?.total.centerV??null,configRevision:s.configRevision,solverRevision:s.solverRevision,json,csv};if(raw!==localStorage.getItem(k)||!fieldInspection.snapshot())throw Error('Current record changed during browser evidence capture');return result}""",key)
def record(p,n,expected=None):
 q=decode_report(p);v=q["raw"];assert isinstance(v,str) and snapshot(p)==json.loads(v)
 f="browser-"+n+".json";(out/f).write_bytes(v.encode());j=q.pop("json");csv=q.pop("csv")
 if j is not None:
  jf="derived-"+n+".json";cf="derived-"+n+".csv";(out/jf).write_bytes(j.encode());(out/cf).write_bytes(csv.encode());assert q["resultSha256"]==sha(j.encode()) and q["csvSha256"]==sha(csv.encode());q.update(resultFile=jf,csvFile=cf)
 if expected:
  ex=fixtures[expected];assert all(q[k]==ex[k] for k in ("raw","rawSha256","resultSha256","csvSha256","resultBytes","csvBytes","currentA","centerV","configRevision","solverRevision")),(n,expected)
 r=dict(name=n,file=f,**q);raw_rows.append(r);save("browser-raw-rows.json",raw_rows);return r
def analytic_check(p,n):
 s=state(p);c=s["config"];r=report(p);assert r and r["schema"]=="bts.neutral-slab-ohmic.v1" and r["deviceId"]=="01-02" and r["kind"]=="simulated" and not r["provenance"]["measuredHardware"] and r["configuration"]==c and r["revision"]==s["solverRevision"] and r["inputRevision"]==s["inputRevision"]
 L,H,D=[c[k]/1000 for k in ("lengthMm","heightMm","depthMm")];sig=c["sigmaSm"];dv=c["leftV"]-c["rightV"];I=sig*H*D*dv/L;E=dv/L;J=sig*E;V=(c["leftV"]+c["rightV"])/2;t=r["total"];m=r["mesh"]
 checks=dict(currentError=abs(t["currentA"]-I),centerError=abs(t["centerV"]-V),potentialMax=max(abs(q["potentialV"]-(c["leftV"]-dv*q["xM"]/L)) for q in r["points"]),electricMax=max(abs(q["electricXVm"]-E) for q in r["points"]),densityMax=max(abs(q["currentDensityAm2"]-J) for q in r["points"]))
 assert checks["currentError"]<1e-7 and checks["centerError"]<1e-7 and checks["potentialMax"]<1e-7 and checks["electricMax"]<1e-6 and checks["densityMax"]<1e-6 and abs(t["exactCurrentA"]-I)<1e-12
 assert m["nx"]==c["nx"] and m["ny"]==min(32,max(4,math.floor(c["nx"]*H/L+.5))) and abs(m["dxM"]-L/m["nx"])<1e-12 and abs(m["dyM"]-H/m["ny"])<1e-12 and abs(m["uniformDepthM"]-D)<1e-12 and abs(m["areaM2"]-H*D)<1e-12 and len(r["points"])==(m["nx"]+1)*m["ny"]
 assert [x["nx"] for x in r["study"]]==[8,16,32] and all(x["currentErrorA"]<1e-7 and x["maxPotentialErrorV"]<1e-7 and x["relativeResidual"]<2e-9 for x in r["study"]) and r["solver"]["relativeResidual"]<2e-9 and r["boundary"]==dict(left="fixed potential",right="fixed potential",sides="zero normal current",positiveCurrent="+X")
 v=dict(name=n,rawSHA=hs(raw(p)),independentAnalytic=dict(currentA=I,centerV=V,electricXVm=E,currentDensityAm2=J,lengthM=L,areaM2=H*D),checks=checks,report=r,roundoffNotConvergenceOrder=True);science.append(v);save("science.json",science);step("actual independent analytic slab "+n,rawSHA=v["rawSHA"],checks=checks,analytic=v["independentAnalytic"])
def export_result(p,n):
 old=raw(p);w=writes(p);q=decode_report(p);s=state(p);f=n+"-report.json";csv=n+"-report.csv";stem="uniform-slab-01-configR"+str(s["configRevision"])+"-solverR"+str(s["solverRevision"])+"-synthetic"
 assert download(p,"#export-result",f)==stem+".json" and download(p,"#export-csv",csv)==stem+".csv" and raw(p)==old and writes(p)==w
 j=json.loads((out/f).read_bytes());assert j["schema"]=="bts.uniform-slab.runtime-diagnostic.v1" and j["sourceSolverSha256"]=="43b5e962ea2f80b8f9fca20b79f6ffcc0da9df21604799ee71a274588a61a949" and j["configRevision"]==s["configRevision"] and j["producer"]["recomputedFromCurrentInput"] and not j["producer"]["physical"] and j["result"]==report(p)
 assert (out/csv).read_bytes()==q["csv"].encode()
 v=dict(name=n,jsonFile=f,jsonSHA=sha((out/f).read_bytes()),csvFile=csv,csvSHA=sha((out/csv).read_bytes()),actualResultSHA=q["resultSha256"],rawSHA=hs(old));exports.append(v);save("exports.json",exports);step("actual synthetic native downloads "+n,receipt=v)
def watch(p,perturb=False,hold=False):
 p.evaluate("""([perturb,hold])=>{const raf=window.requestAnimationFrame;window.qaMotion={frames:[],first:true,hold,held:false,resume:null,restore:()=>{window.requestAnimationFrame=raf;return window.requestAnimationFrame===raf}};window.requestAnimationFrame=function(cb){if(cb.name!=='orderedTick')return raf.call(window,cb);return raf.call(window,t=>{if(qaMotion.held&&qaMotion.resume===null){qaMotion.resume=()=>{qaMotion.held=false;raf.call(window,run)};return}run(t);function run(time){const before=fieldInspection.busy(),tx=perturb?(qaMotion.first?-1:time+1000):time;qaMotion.first=false;cb(tx);const g=fieldInspection.metrics();if(before||fieldInspection.busy())qaMotion.frames.push({nativeTime:time,usedTime:tx,before,after:fieldInspection.busy(),controls:g.controls,source:g.sourceRoot,screens:g.screens,specimen:g.specimen,epochs:fieldInspection.frames()?.map(x=>x.phase)});if(qaMotion.hold&&!qaMotion.held&&!qaMotion.resume&&fieldInspection.busy()&&fieldInspection.frames()?.at(-1)?.phase==='actuated'){qaMotion.held=true}}})}}""",[perturb,hold])
def quat_angle(a,b):return 2*math.acos(max(-1,min(1,abs(sum(x*y for x,y in zip(a,b))))))
def verify_motion(p,n,g0,g1,perturb=False,hold=False):
 r=p.evaluate("fieldInspection.receipt()");seen=p.evaluate("qaMotion.frames");assert p.evaluate("qaMotion.restore()") is True and r["control"]==n and [x["phase"] for x in r["frames"]]==["rest","actuated","released"] and len(seen)>=4
 assert (seen[0]["usedTime"]==-1 if perturb else all(x["nativeTime"]==x["usedTime"] for x in seen));old=g0["controls"][n];assert g0["sourceRoot"]==g1["sourceRoot"] and g0["screens"]==g1["screens"] and g0["controls"]==g1["controls"] and g0["specimen"]==g1["specimen"]
 actuated=r["frames"][1]["parts"];assert len(old)==(1 if n=="grid" else 2) and len(old)==len(actuated)
 if n=="grid":assert r["depthM"]==.002 and r["turnRad"] is None and abs(old[0]["world"][1]-actuated[0]["world"][1]-.002)<1e-9 and abs(old[0]["local"][1]-actuated[0]["local"][1]-.002)<1e-9
 else:assert abs(r["turnRad"]-math.pi/6)<1e-12 and r["depthM"] is None and all(abs(quat_angle(a["quaternion"],b["quaternion"])-math.pi/6)<1e-8 and a["local"]==b["local"] and a["world"]==b["world"] for a,b in zip(old,actuated))
 at=0;indices=[]
 for phase in r["frames"][1:]:
  j=next((i for i in range(at,len(seen)) if phase["phase"] in (seen[i]["epochs"] or []) and seen[i]["controls"][n]==phase["parts"]),None);assert j is not None,(n,phase,seen);indices.append(j);at=j+1
 def extent(x):return old[0]["world"][1]-x["controls"][n][0]["world"][1] if n=="grid" else quat_angle(old[0]["quaternion"],x["controls"][n][0]["quaternion"])
 end=.002 if n=="grid" else math.pi/6
 for x in seen:
  assert x["source"]==g0["sourceRoot"] and x["screens"]==g0["screens"] and x["specimen"]==g0["specimen"] and all(x["controls"][k]==g0["controls"][k] for k in g0["controls"] if k!=n)
  assert all(a["uuid"]==b["uuid"] and a["parent"]==b["parent"] for a,b in zip(old,x["controls"][n])) and -1e-8<=extent(x)<=end+1e-8
 assert any(1e-7<extent(x)<end-1e-7 for x in seen)
 f="motion-"+n+"-"+str(len(motions))+".json";save(f,dict(receipt=r,observer=seen,matchedIndices=indices,perturbedTimestamp=perturb,heldScreenshot=hold));motions.append(dict(control=n,file=f,observed=len(seen),perturbedTimestamp=perturb,heldScreenshot=hold));save("motions.json",motions)
def source_click(p,n,local,expected_node,material,action,changed,motion=False,perturb=False,hold=False):
 q=fit(p,n,local);old=raw(p);s0=snapshot(p);g0=metric_data(p);w=writes(p)
 if motion:watch(p,perturb,hold)
 p.evaluate("""()=>{const c=document.querySelector('#instrument');window.qaPtr=[];for(const type of ['pointerdown','pointerup'])c.addEventListener(type,e=>qaPtr.push({type:e.type,trusted:e.isTrusted,target:e.target===c,owned:document.elementFromPoint(e.clientX,e.clientY)===c,pointerType:e.pointerType,point:[e.clientX,e.clientY]}),{capture:true,once:true})}""");p.mouse.click(*q["point"])
 if hold:
  p.wait_for_function("qaMotion.held&&typeof qaMotion.resume==='function'");assert p.evaluate("fieldInspection.busy()&&fieldInspection.frames().at(-1).phase==='actuated'");shot(p,"source-actuated-"+action,"#instrument");p.evaluate("qaMotion.resume()")
 wait(p);hit=p.evaluate("fieldInspection.lastHit()");pr=p.evaluate("qaPtr");g1=metric_data(p);a=raw(p);s1=snapshot(p);f=dict(name=n,hit=hit,local=local,target=q,pointer=pr,beforeSHA=hs(old),afterSHA=hs(a),writesBefore=w,writesAfter=writes(p),journalBefore=len(s0["journal"]),journalAfter=len(s1["journal"]));pointers.append(f);save("pointers.json",pointers)
 assert hit["node"]==expected_node and hit["material"]==material and hit["action"]==action,f
 assert [x["type"] for x in pr]==["pointerdown","pointerup"] and all(x["trusted"] and x["target"] and x["owned"] and x["pointerType"]=="mouse" and math.dist(x["point"],q["point"])<=math.sqrt(2) for x in pr)
 assert len(s1["journal"])==len(s0["journal"])+int(changed) and (old!=a)==changed and writes(p)==w+int(changed) and g0["sourceRoot"]==g1["sourceRoot"] and g0["screens"]==g1["screens"]
 if motion:verify_motion(p,action,g0,g1,perturb,hold)
 step("actual source "+n,**f)
def color(v):
 if v.startswith("#"):return list(bytes.fromhex(v[1:]))
 assert v.startswith("rgb("),v
 return [int(x) for x in v[4:-1].split(",")]
def expected_color(lo,hi,equal,v,minV,maxV):
 if minV==maxV:return color(equal)
 a,b=color(lo),color(hi);u=min(1,max(0,(v-minV)/(maxV-minV)));return [math.floor(x+(y-x)*u+.5) for x,y in zip(a,b)]
def map_receipt(p,case,theme_name,mobile):
 s=state(p);r=report(p);c=s["config"];assert r and str(s["configRevision"]) in p.locator("#outcome").inner_text()
 q=p.evaluate("qaDraw");gm=p.evaluate("fieldInspection.map()");assert gm["boundaryV"]==[c["leftV"],c["rightV"]] and gm["currentA"]==r["total"]["currentA"] and len(gm["points"])==r["mesh"]["nx"]+1 and len(gm["field"]["points"])==len(r["points"])
 nx=r["mesh"]["nx"];ny=r["mesh"]["ny"];lo,hi=gm["potentialV"];L=c["lengthMm"];mid=r["points"][(nx+1)*(ny//2):(nx+1)*(ny//2+1)];expected_arcs=[[135+805*(v["xM"]*1000)/L,423-292*(v["potentialV"]-lo)/(hi-lo),4]for v in mid]
 for k in ("nativePotential","screenPotential"):
  z=q[k];assert len(z["arcs"])==len(expected_arcs) and all(abs(a-b)<1e-7 for v,w in zip(z["arcs"],expected_arcs) for a,b in zip(v,w));txt=[x["text"]for x in z["texts"]];assert "POTENTIAL / MID-ROW" in txt and "V (volts)" in txt and "Analytic line" in txt and "Computed mid-row" in txt and len([t for t in txt if t.startswith("I (+X):")])==1
 loC,hiC,eqC=("#39595f","#d4ab64","#7e968c") if theme_name=="dark" else ("#45636d","#b2863e","#718c84")
 expected_cells=[];minV,maxV=sorted([c["leftV"],c["rightV"]])
 for j in range(ny):
  for i in range(nx+1):
   a=max(0,(i-.5)/nx);b=min(1,(i+.5)/nx);v=r["points"][j*(nx+1)+i]["potentialV"];expected_cells.append(dict(xy=[132+736*a,370-227*(j+1)/ny,736*(b-a)+.6,227/ny+.6],rgb=expected_color(loC,hiC,eqC,v,minV,maxV)))
 for k in ("nativeBoundary","screenBoundary"):
  z=q[k];actual=z["rects"][2:2+len(expected_cells)];assert len(actual)==len(expected_cells)
  assert all(all(abs(x-y)<1e-7 for x,y in zip(a["xy"],b["xy"])) and color(a["color"])==b["rgb"] for a,b in zip(actual,expected_cells))
  txt=[x["text"] for x in z["texts"]];assert "BOUNDARY / FIELD" in txt and "+X →" in txt and "Insulated sides · section axes independently scaled" in txt and len([t for t in txt if t.startswith("E exact ") and "V/m" in t and "A/m²" in t])==1
 for native,source in (("nativePotential","screenPotential"),("nativeBoundary","screenBoundary")):assert [v["text"] for v in q[native]["texts"]]==[v["text"]for v in q[source]["texts"]]
 return dict(name=case,theme=theme_name,mobile=mobile,rawSHA=hs(raw(p)),report=r,draw=q,expectedArcs=expected_arcs,expectedCells=expected_cells)
def stable_samples(p,k,radius=3,physical_reference=False):
 assert not physical_reference or (k=="screenBoundary" and radius==1)
 # Real pixel neighborhoods, including interior field samples where raster
 # density supports them. At high Nx/ny the mobile grid is sub-pixel, so
 # exact per-cell draw gates and native visual remain distinct from pixels.
 return p.evaluate("""([k,r,physicalReference])=>{const c=qaCanvas[k],ctx=c.getContext('2d'),edge=physicalReference?950:980,pts=[[18,100,false],[80,350,false],[940,490,false],[15,550,false],[edge,100,false],[edge,450,false],[25,430,false]],out=[];for(let y=155;y<=350;y+=13)for(let x=170;x<=850;x+=23)pts.push([x,y,true]);let inside=0;for(const [x,y,field]of pts){if(field&&inside>=4)continue;const n=2*r+1,a=ctx.getImageData(x-r,y-r,n,n).data,b=ctx.getImageData(x,y,1,1).data,rgb=[b[0],b[1],b[2]];if(Array.from({length:n*n},(_,i)=>[a[i*4],a[i*4+1],a[i*4+2]]).every(v=>v.every((n,j)=>n===rgb[j]))){out.push({name:k+'-'+x+'-'+y,raster:[x,y],rgb,field});if(field)inside++}}return out}""",[k,radius,physical_reference])
def native_maps(p,n,theme_name,mobile=False):
 v=map_receipt(p,n,theme_name,mobile)
 for k,id in (("nativePotential","potential-map"),("nativeBoundary","boundary-map")):
  loc=p.locator("#"+id);size=loc.evaluate("e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {width:r.width,height:r.height,clientWidth:e.clientWidth,clientHeight:e.clientHeight,border:[parseFloat(s.borderLeftWidth),parseFloat(s.borderTopWidth)]}}");screen=shot(p,n+"-"+id,"#"+id);im=Image.open(out/(n+"-"+id+".png")).convert("RGB");points=stable_samples(p,k);assert len(points)>=4
  for a in points:a["pixel"]=[size["border"][i]+a["raster"][i]*size[("clientWidth","clientHeight")[i]]/(1000,570)[i] for i in range(2)]
  fonts=[dict(text=t["text"],nominalCssPx=float(t["font"].split("px")[0].split()[-1])*size["clientWidth"]/1000,inkCssPx=(t["ascent"]+t["descent"])*size["clientWidth"]/1000)for t in v["draw"][k]["texts"] if t["text"] in ("V (volts)","+X →") or t["text"].startswith(("I (+X):","E exact "))]
  assert len(fonts)==2 and (not mobile or all(t["nominalCssPx"]>=10 for t in fonts));v[k]=dict(screen=screen,rect=size,pixels=sample_pixels(im,points),fontMeasures=fonts)
 assert p.evaluate("document.fonts.status==='loaded'&&document.fonts.check('32px \"BTS Century\"')&&document.fonts.check('37px \"BTS Gothic\"')")
 maps.append(v);save("maps.json",maps);step("actual synchronized native field maps "+n,sha=v["rawSHA"],theme=theme_name,mobile=mobile)
WIDTHS={**{n:2.24 for n in POSES},"main":.72,"reference":.61,"keys":.28,"switch":.26,"slab":.36}
SCALES={"main":50,"reference":50,"keys":20,"switch":20,"slab":50}
def metric(p,n,screen,case=None):
 canvas=p.locator("#instrument");old=p.viewport_size;style=canvas.get_attribute("style");width=WIDTHS[n];scale=1600/width
 try:
  p.set_viewport_size({"width":1840,"height":1500});p.evaluate("window.scrollTo(0,0)");canvas.evaluate("c=>{c.style.cssText='position:fixed;left:120px;top:80px;width:1600px;height:1340px;margin:0;padding:0;border:0;z-index:2147483000;box-sizing:border-box'}")
  p.wait_for_function("(()=>{const c=document.querySelector('#instrument'),r=c.getBoundingClientRect(),g=c.getContext('webgl2');return r.width===1600&&r.height===1340&&c.width===1600&&c.height===1340&&g.drawingBufferWidth===1600&&g.drawingBufferHeight===1340})()")
  rect=canvas.evaluate("""c=>{const r=c.getBoundingClientRect(),g=c.getContext('webgl2'),s=getComputedStyle(c),xs=[r.left+.5,r.left+r.width/2,r.right-.5],ys=[r.top+.5,r.top+r.height/2,r.bottom-.5];return {x:r.x,y:r.y,width:r.width,height:r.height,bufferWidth:g.drawingBufferWidth,bufferHeight:g.drawingBufferHeight,canvasWidth:c.width,canvasHeight:c.height,dpr:devicePixelRatio,scrollX,scrollY,border:[s.borderLeftWidth,s.borderTopWidth,s.borderRightWidth,s.borderBottomWidth],padding:[s.paddingLeft,s.paddingTop,s.paddingRight,s.paddingBottom],ownership:xs.flatMap(x=>ys.map(y=>document.elementFromPoint(x,y)===c))}}""")
  g=metric_data(p);assert g["camera"]["pose"]==n and g["camera"]["width"]==width and g["camera"]["zoom"]==1 and g["contextReady"]
  basis=p.evaluate("a=>a.map(v=>fieldInspection.project('Original_BTS_MULTIPHYSICS_source',v))",[[0,0,0],[1,0,0],[0,1,0],[0,0,1]]);vec=[[basis[i][k]-basis[0][k] for k in (0,1)] for i in (1,2,3)];xy=[math.sqrt(sum(v[k]**2 for v in vec)) for k in (0,1)];f=dict(name=n,screen=screen,rect=rect,widthM=width,scale=scale,projectedBasis=basis,projectedPixelsPerUnitXY=xy,camera=g["camera"]);metrics_rows.append(f);f["png"]=shot(p,screen,"#instrument")
  assert rect["x"]==120 and rect["y"]==80 and rect["width"]==rect["canvasWidth"]==rect["bufferWidth"]==1600 and rect["height"]==rect["canvasHeight"]==rect["bufferHeight"]==1340 and rect["dpr"]==1 and rect["scrollX"]==rect["scrollY"]==0 and all(rect["ownership"]) and rect["border"]==rect["padding"]==["0px"]*4 and f["png"]["width"]==1600 and f["png"]["height"]==1340 and all(abs(v-scale)<.002 for v in xy)
  if n in POSES:
   corners=source_corners();vals=p.evaluate("a=>a.map(([n,v])=>fieldInspection.project(n,v))",corners);f["sourceCorners"]=len(vals);f["sourceBounds"]=[min(v[0] for v in vals),min(v[1] for v in vals),max(v[0] for v in vals),max(v[1] for v in vals)];pos,target=POSES[n];forward=norm([target[i]-pos[i] for i in range(3)]);right=norm(cross(forward,[0,1,0]));up=cross(right,forward);f["expectedDelta"]=[[scale*right[i],-scale*up[i]] for i in range(3)];x0,y0,x1,y1=f["sourceBounds"];assert len(vals)==232 and 121<x0<x1<1719 and 81<y0<y1<1419 and all(abs(vec[i][k]-f["expectedDelta"][i][k])<.002 for i in range(3) for k in range(2))
  else:
   mm=SCALES[n];prefix=f"Authored_scale_{n}_{mm}mm_";assert g["scaleVisible"]==mm;ticks=p.evaluate("a=>a.map(n=>fieldInspection.project(n))",[prefix+"tick_left",prefix+"tick_right"]);f["tickPixels"]=math.dist(ticks[0][:2],ticks[1][:2]);assert abs(f["tickPixels"]-mm/1000*scale)<.002
   hidden=[f"Authored_scale_{k}_{v}mm_label" for k,v in SCALES.items() if k!=n];assert p.evaluate("a=>a.every(n=>fieldInspection.project(n)===null)",hidden)
   im=Image.open(out/(screen+".png")).convert("RGB");f["label"]=label_crop(p,im,rect,screen+"-SI",prefix+"label",.132,.021)
   pp=[]
   for i in range(9):
    v=p.evaluate("([n,a])=>fieldInspection.project(n,a)",[prefix+"bar",[-mm/1000*.4+i*(mm/1000*.1),0,.00022]]);pp.append(dict(name=str(i),pixel=[v[0]-rect["x"],v[1]-rect["y"]],rgb=[240,217,173]))
   f["barPixels"]=sample_pixels(im,pp)
   if n in ("keys","switch","slab"):
    names={"keys":("GRID / CENTER KEY",.117,.024),"switch":("REVERSE / MOMENTARY",.131,.024),"slab":("SYNTHETIC SLAB / +X →",.145,.026)};t,w,h=names[n];f["sourceLabel"]=label_crop(p,im,rect,screen+"-LABEL","Authored_label_"+t,w,h)
   if n in ("main","reference"):
    assert case is not None;theme_name,name=case;v=map_receipt(p,name,theme_name,False);k="screenPotential" if n=="main" else "screenBoundary";obj="Authored_"+n+"_inset";w,h=(.515,.292) if n=="main" else (.417,.242)
    points=p.evaluate("([n,a])=>a.map(v=>fieldInspection.project(n,v))",[obj,[[-w/2,0,0],[w/2,0,0],[0,-h/2,0],[0,h/2,0]]]);px=[math.dist(*[q[:2] for q in points[:2]]),math.dist(*[q[:2] for q in points[2:]])];assert abs(px[0]-w*scale)<.002 and abs(px[1]-h*scale)<.002;f["display"]=dict(projected=points,pixels=px,expected=[w*scale,h*scale],sourceScreenUUID=g["screens"][n],observedDrawSequence=v["draw"][k]["sequence"])
    def local_point(raster):return [(raster[0]/1000-.5)*w,(.5-raster[1]/570)*h,0]
    def pixel_point(raster):
     q=p.evaluate("([n,v])=>fieldInspection.project(n,v)",[obj,local_point(raster)]);return [q[0]-rect["x"],q[1]-rect["y"]]
    original_targets=stable_samples(p,k,1)
    targets=original_targets
    if n=="reference":
     # A fixed source tower really occludes the two old x980 border rays.
     # Select their predetermined visible x950 counterparts before reading any
     # color. Preserve every other original trial and the exact sample count.
     old_points=[v for v in original_targets if v["raster"] in ([980,100],[980,450])]
     assert [v["raster"] for v in old_points]==[[980,100],[980,450]]
     targets=stable_samples(p,k,1,True)
     expected_points=[[950,v["raster"][1]] if v["raster"] in ([980,100],[980,450]) else v["raster"] for v in original_targets]
     assert [v["raster"] for v in targets]==expected_points and len(targets)==len(original_targets) and all(old==new for old,new in zip(original_targets,targets) if old["raster"] not in ([980,100],[980,450]))
     hidden=[]
     for v in old_points:
      xy=pixel_point(v["raster"]);x,y=map(round,xy);assert 2<x<im.width-2 and 2<y<im.height-2
      pix=[im.getpixel((i,j))[:3] for i in range(x-1,x+2) for j in range(y-1,y+2)]
      hidden.append(dict(raster=v["raster"],pixel=xy,offscreenRGB=v["rgb"],actualComposedPixels=pix,excludedFromTextureMatch=True,expectedFirstSource="tower",expectedMaterial="enamel"))
     f["referenceOcclusion"]=dict(sourceRoot=g["sourceRoot"],screenUUID=g["screens"]["reference"]["uuid"],oldOriginalCount=len(original_targets),fixedVisibleCount=len(targets),oldHidden=hidden,visibleSubstitutes=[[950,100],[950,450]],allOtherPointsUnchanged=True)
     # Four genuine passive browser rays in the same fixed integral stage,
     # independently proving both original hidden and new visible locations.
     if name=="default" and theme_name=="dark":
      before=metric_data(p);raw_before=raw(p);write_before=writes(p);proof=[]
      for yy in (100,450):
       for xx,node,material in ((980,"tower","enamel"),(950,"reference_screen","blue")):
        source_click(p,obj,local_point([xx,yy]),node,material,None,False)
        proof.append(dict(raster=[xx,yy],pointer=pointers[-1]))
      after=metric_data(p);assert raw(p)==raw_before and writes(p)==write_before and all(after[k]==before[k] for k in ("sourceRoot","screens","controls","specimen"))
      f["referenceOcclusion"]["genuinePassiveProof"]=proof
    assert len(targets)>=6 and sum(x["field"] for x in targets)>=2
    for a in targets:a["pixel"]=pixel_point(a["raster"])
    f["actualScreenPixels"]=sample_pixels(im,targets)
  save("metrics.json",metrics_rows);step("actual metric "+screen,metric=f)
 finally:
  canvas.evaluate("(c,s)=>s===null?c.removeAttribute('style'):c.setAttribute('style',s)",style);p.set_viewport_size(old);wait(p);assert canvas.get_attribute("style")==style
def case_views(p,n):
 for th in ("dark","light"):
  theme(p,th);native_maps(p,n+"-"+th+"-desktop",th)
  for pose_name in ("main","reference"):
   pose(p,pose_name);metric(p,pose_name,n+"-"+th+"-"+pose_name,(th,n))
  p.set_viewport_size({"width":390,"height":844});p.wait_for_function("qaDraw.nativePotential.texts.some(t=>t.text==='V (volts)'&&t.font.includes('32px'))");native_maps(p,n+"-"+th+"-mobile",th,True)
  q=p.evaluate("()=>{const r=document.documentElement;return {client:r.clientWidth,scroll:r.scrollWidth,body:document.body.scrollWidth,x:scrollX}}");assert q["client"]==q["scroll"] and q["body"]<=q["client"] and q["x"]==0;layouts.append(dict(name=n+"-"+th+"-map-mobile",**q));p.set_viewport_size({"width":1440,"height":1080});wait(p)
def specimen(p,previous=None):
 g=metric_data(p);s=state(p)["config"];d=g["specimen"];x=.443;y=.85;z=.192;L=s["lengthMm"]/1000;H=s["heightMm"]/1000;D=s["depthMm"]/1000
 expected={"slab":[[x-L/2,y,z-D/2],[x+L/2,y+H,z+D/2]],"left":[[x-L/2-.004,y-.001,z-D/2-.002],[x-L/2,y+H+.001,z+D/2+.002]],"right":[[x+L/2,y-.001,z-D/2-.002],[x+L/2+.004,y+H+.001,z+D/2+.002]]}
 for actual,exp in ((d["slab"]["bounds"],expected["slab"]),(d["electrodes"]["left"],expected["left"]),(d["electrodes"]["right"],expected["right"])):assert all(abs(a-b)<1e-7 for p1,p2 in zip(actual,exp) for a,b in zip(p1,p2)),(actual,exp)
 assert d["slab"]["vertices"]==24 and d["slab"]["indices"]==36 and d["electrodes"]["vertices"]==48 and d["electrodes"]["indices"]==72
 if previous:assert all(d[k]["uuid"]==previous[k]["uuid"] and d[k]["parent"]==previous[k]["parent"] and d[k]["vertices"]==previous[k]["vertices"] and d[k]["indices"]==previous[k]["indices"] for k in ("slab","electrodes"))
 return d
def unknown(p,damaged=False,held=False):
 assert snapshot(p) is None and not p.evaluate("fieldInspection.writable()") and p.evaluate("fieldInspection.canExport()")==damaged
 assert p.evaluate("fieldInspection.project('slab')===null&&fieldInspection.lastHit()===null&&fieldInspection.lastInput()===null&&fieldInspection.receipt()===null&&fieldInspection.frames()===null&&fieldInspection.report()===null&&fieldInspection.map()===null")
 g=metric_data(p);assert not g["known"] and g["sourceRoot"] is None and g["screens"] is None and g["controls"] is None and g["specimen"] is None and not g["solved"] and g["configRevision"] is None and not g["scaleVisible"]
 assert "Unknown" in p.locator("#sample-id").inner_text() and "No durable" in p.locator("#outcome").inner_text() and p.locator("#study tr").count()==0 and p.locator("#journal li").count()==0
 assert p.evaluate("()=>[...document.querySelectorAll('#lengthMm,#heightMm,#depthMm,#sigmaSm,#leftV,#rightV,#nx')].every(e=>e.value==='')")
 assert p.locator("#instrument").is_visible()!=held and p.locator("#graphics-held").is_visible()==held
 assert p.evaluate("Object.values(qaDraw).every(f=>f.texts.some(x=>x.text==='CURRENT SAVED STATE UNAVAILABLE')&&!f.texts.some(x=>x.text.startsWith('I (+X):')||x.text.startsWith('E exact ')))")
def new_record(p,n):
 old=raw(p);p.locator("#new-btn").click();watch_replace(p,"New original witness");decide(p,True);message(p,"New original witness");v=check_fixture(p,"initial");replacement(p,n,old.encode() if old else None,v);return v
def import_fixture(p,name,n,answer=True):
 old=raw(p);upload(p,"fixture-"+name+".json");watch_replace(p,"Session restored");decide(p,answer);message(p,"Session restored");v=check_fixture(p,name);replacement(p,n,old.encode() if old else None,v,keyboard=answer=="keyboard");return v
def apply_settings(p,patch,base_body):
 old=raw(p);w=writes(p);s0=state(p)
 for k,v in patch.items():
  if k=="nx":choose(p,"#nx",str(v))
  else:type_field(p,"#"+k,v)
 assert raw(p)==old and writes(p)==w and p.locator("#run").is_disabled() and "Uncommitted" in p.locator("#draft-note").inner_text()
 click(p,"#apply");s=state(p);assert s["configRevision"]==s0["configRevision"]+1 and s["solverRevision"]==s0["solverRevision"] and s["solvedConfigRevision"] is None and report(p) is None and writes(p)==w+1 and all(s["config"][k]==v for k,v in patch.items())
 b=specimen(p,base_body);assert p.evaluate("Object.values(qaDraw).every(z=>!z.texts.some(t=>t.text.startsWith('I (+X):')||t.text.startsWith('E exact ')))");step("actual typed slab geometry and invalidation",config=s["config"],specimen=b,rawSHA=hs(raw(p)))
 return b
try:
 with sync_playwright() as pw:
  flags=["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"];browser=pw.chromium.launch(executable_path=args.chrome,headless=False,args=flags);step("actual browser",version=browser.version,flags=flags,headless=False)
  ctx=browser.new_context(viewport={"width":1440,"height":1080},device_scale_factor=1,color_scheme="dark",accept_downloads=True);p=ctx.new_page();init(p,"operator");writes_init(p);g=metric_data(p);assert p.evaluate("fieldInspection.writable()") and raw(p) is None and g["sourceTriangles"]==1588 and g["screens"]["main"]["uuid"] and g["screens"]["reference"]["uuid"] and "WebGL 2" in g["webgl"] and "SwiftShader" in g["renderer"] and snapshot(p)==json.loads(fixtures["initial"]["raw"]) and not report(p)
  body=specimen(p);assert "Verified exact original archive" in p.locator("#archive-status").inner_text();step("exact source startup and actual renderer",geometry=g)
  shot(p,"overview-dark")
  for n in POSES:pose(p,n);metric(p,n,"metric-"+n)
  pose(p,"main");source_click(p,"main_screen_blue",[0,0,.04],"main_screen","blue","run",True);record(p,"default","default");analytic_check(p,"default");export_result(p,"default")
  old=raw(p);w=writes(p);f="original-archive.json";assert download(p,"#archive-result",f)=="original-uniform-slab-result.json" and (out/f).read_bytes()==(Path(args.public)/"equipment/01-02/example-result.json").read_bytes() and raw(p)==old and writes(p)==w;step("actual exact separate archive download",sha256=sha((out/f).read_bytes()),bytes=(out/f).stat().st_size)
  case_views(p,"default")
  for th in ("dark","light"):
   theme(p,th)
   for n in ("keys","switch","slab"):pose(p,n);metric(p,n,n+"-"+th)
  theme(p,"light");pose(p,"overall");shot(p,"overview-light")
  for th in ("dark","light"):
   p.set_viewport_size({"width":390,"height":844});theme(p,th);viewport(p,"mobile-"+th);p.set_viewport_size({"width":1440,"height":1080});wait(p)
  theme(p,"dark");pose(p,"reference");source_click(p,"reference_screen_blue",[.305,1.105,-.172],"reference_screen","blue",None,False)
  pose(p,"keys");source_click(p,"keypad_mesh_silver",[-.024,.023,-.033],"keypad_mesh","silver",None,False)
  source_click(p,"Authored_scale_keys_20mm_label",[0,0,0],"Authored_scale_keys_20mm_label",None,None,False)
  source_click(p,"keypad_mesh_lamp",[0,.023,-.003],"keypad_mesh","lamp","grid",True,motion=True,hold=True);assert report(p) is None;record(p,"grid-invalidated","grid-invalidated")
  pose(p,"main");source_click(p,"main_screen_blue",[0,0,.04],"main_screen","blue","run",True);record(p,"grid32","grid32");analytic_check(p,"grid32")
  pose(p,"keys");source_click(p,"keypad_mesh_lamp",[0,.023,-.003],"keypad_mesh","lamp","grid",True,motion=True,perturb=True);assert state(p)["config"]["nx"]==64 and report(p) is None;record(p,"grid64-invalidated")
  import_fixture(p,"default","restore-default");specimen(p,body)
  pose(p,"switch");source_click(p,"terminal_switch_silver",[0,.0485,0],"terminal_switch","silver","reverse",True,motion=True,hold=True);assert report(p) is None
  pose(p,"main");source_click(p,"main_screen_blue",[0,0,.04],"main_screen","blue","run",True);record(p,"reverse","reverse");analytic_check(p,"reverse");export_result(p,"reverse");case_views(p,"reverse")
  theme(p,"dark");pose(p,"switch");source_click(p,"terminal_switch_red",[.016,.0455,0],"terminal_switch","red","reverse",True,motion=True,perturb=True);assert state(p)["config"]["leftV"]==5 and state(p)["config"]["rightV"]==0 and report(p) is None;record(p,"reverse-return")
  new_record(p,"new-equal");apply_settings(p,{"rightV":5},body);click(p,"#run");record(p,"equal","equal");analytic_check(p,"equal");export_result(p,"equal");case_views(p,"equal")
  new_record(p,"new-negative");apply_settings(p,{"leftV":-5},body);click(p,"#run");record(p,"negative","negative");analytic_check(p,"negative");export_result(p,"negative");case_views(p,"negative")
  new_record(p,"new-custom");theme(p,"dark");old=raw(p);w=writes(p);type_field(p,"#lengthMm",60);assert raw(p)==old and writes(p)==w and specimen(p,body)==body
  pose(p,"main");source_click(p,"main_screen_blue",[0,0,.04],"main_screen","blue","run",False);message(p,"Apply or discard");assert raw(p)==old and writes(p)==w
  custom=apply_settings(p,{"lengthMm":60,"heightMm":25,"depthMm":15,"sigmaSm":1.5,"leftV":-2,"rightV":3,"nx":32},body);assert custom["slab"]["bounds"]!=body["slab"]["bounds"];pose(p,"slab");metric(p,"slab","custom-slab-dark");theme(p,"light");metric(p,"slab","custom-slab-light")
  click(p,"#run");record(p,"custom","custom");analytic_check(p,"custom");export_result(p,"custom");case_views(p,"custom")
  type_field(p,"#lengthMm",0);refusal(p,"#apply","positive slab dimensions","invalid-geometry");assert report(p) is not None;click(p,"#restore-edit");assert p.locator("#lengthMm").input_value()=="60";step("actual invalid draft discarded, prior solved geometry retained",rawSHA=hs(raw(p)))
  new_record(p,"new-grid64");assert specimen(p,body)==body;apply_settings(p,{"nx":64},body);click(p,"#run");record(p,"grid64","grid64");analytic_check(p,"grid64");export_result(p,"grid64");case_views(p,"grid64")
  old=raw(p);w=writes(p);upload(p,"fixture-default.json",answer=False);message(p,"Replacement canceled");assert raw(p)==old and writes(p)==w;upload(p,"fixture-default.json",answer="escape");assert raw(p)==old and writes(p)==w;step("actual native negative consent and Escape",sha=hs(old),writes=0)
  upload(p,"fixture-default.json",synthetic=True);assert not p.locator("#replacement-consent").is_visible() and raw(p)==old and writes(p)==w;step("actual synthetic file input refused",sha=hs(old),writes=0)
  import_fixture(p,"default","keyboard-default","keyboard");record(p,"keyboard-default","default");old=raw(p);w=writes(p);upload(p,"fixture-default.json");message(p,"Duplicate session");assert raw(p)==old and writes(p)==w;step("actual duplicate exact record refused")
  p.evaluate("""()=>{const orig=File.prototype.text,own=Object.hasOwn(File.prototype,'text');File.prototype.text=function(){const f=this;return new Promise((resolve,reject)=>{window.qaReleaseFile=()=>{if(own)File.prototype.text=orig;else delete File.prototype.text;orig.call(f).then(resolve,reject);return File.prototype.text===orig}})}}""")
  upload(p,"fixture-reverse.json");p.wait_for_function("typeof qaReleaseFile==='function'");old=raw(p);click(p,"#grid");changed=raw(p);w=writes(p);assert changed!=old and p.evaluate("qaReleaseFile()") is True;message(p,"Import refused");assert raw(p)==changed and writes(p)==w and not p.locator("#replacement-consent").is_visible();record(p,"stale-file");step("actual stale deferred native read refused",sha=hs(changed),writes=0)
  import_fixture(p,"cap","cap-import");refusal(p,"#grid","Journal full","journal cap");v=check_fixture(p,"cap");record(p,"cap","cap");assert download(p,"#export","cap-export.json")=="slab-session.json" and (out/"cap-export.json").read_bytes()==v.encode();shot(p,"cap")
  old=raw(p);p.reload();wait(p);assert raw(p)==old and snapshot(p)==json.loads(old);writes_init(p);record(p,"reload-cap","cap");step("actual exact fresh record reload")
  sid=metric_data(p)["sourceRoot"];synth=p.evaluate("""()=>{const c=document.querySelector('#instrument'),gl=c.getContext('webgl2'),a=[];for(const type of ['webglcontextrestored','webglcontextlost','webglcontextrestored']){const e=new WebGLContextEvent(type,{cancelable:true});a.push({type,trusted:e.isTrusted,dispatch:c.dispatchEvent(e),lost:gl.isContextLost(),writable:fieldInspection.writable()})}return a}""");assert all(not x["trusted"] and x["dispatch"] and not x["lost"] and x["writable"] for x in synth) and raw(p)==old
  peer=ctx.new_page();init(peer,"lease-peer");assert not peer.evaluate("fieldInspection.writable()") and not probe(peer);loss(p);lease_free(peer);assert probe(peer) and not p.locator("#instrument").is_visible();ev=restore(p);assert not probe(peer) and raw(p)==old and metric_data(p)["sourceRoot"]==sid and writes(p)==0;peer.close();contexts.append(dict(case="native-synthetic",native=ev,synthetic=synth,sha=hs(old),writes=0));shot(p,"context-restored");step("actual native lease release/reacquire and synthetic context ignored");new_record(p,"cap-recovered");record(p,"cap-recovered","initial");shot(p,"cap-recovered");ctx.close()
  # Exact malformed-only UTF-16 code unit receipt, native repair.
  fc=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);bad=fc.new_page();init(bad,"forensic")
  codes=bad.evaluate("(k)=>{const s='not JSON '+String.fromCharCode(0xd800,0,0xdc00,13,10);localStorage.setItem(k,s);return Array.from({length:s.length},(_,i)=>s.charCodeAt(i))}",key);bad.reload();wait(bad);writes_init(bad);unknown(bad,True);assert bad.evaluate("fieldInspection.canRepair()");shot(bad,"damaged")
  damaged=b"".join(c.to_bytes(2,"little") for c in codes);assert download(bad,"#export","damaged.utf16le.bin")=="slab-damaged.utf16le.bin" and (out/"damaged.utf16le.bin").read_bytes()==damaged
  tampered=json.loads(fixtures["default"]["raw"]);tampered["state"]["config"]["lengthMm"]-=1;(out/"tampered.json").write_text(json.dumps(tampered,separators=(",",":")))
  upload(bad,"tampered.json","repair");message(bad,"Repair refused");assert writes(bad)==0;upload(bad,"fixture-default.json","repair",False);assert writes(bad)==0
  upload(bad,"fixture-default.json","repair");watch_replace(bad,"Damaged record repaired");decide(bad,True);message(bad,"Damaged record repaired");v=check_fixture(bad,"default");replacement(bad,"repair-current",damaged,v,damaged=True);record(bad,"repair-current","default");shot(bad,"repaired");fc.close()
  denctx=browser.new_context(viewport={"width":1100,"height":900});denctx.add_init_script("""(()=>{if(location.origin!==ORIGIN)return;const key=KEY,g=Storage.prototype.getItem,s=Storage.prototype.setItem;if(!sessionStorage.getItem('qa-seeded')){s.call(localStorage,key,PRIOR);sessionStorage.setItem('qa-seeded','yes')}if(sessionStorage.getItem('qa-release'))return;window.qaDenied={read:()=>g.call(localStorage,key),writes:0};Storage.prototype.getItem=function(k){if(this===localStorage&&k===key)throw new DOMException('Injected read denial','SecurityError');return g.call(this,k)};Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===key)qaDenied.writes++;return s.call(this,k,v)}})()""".replace("ORIGIN",json.dumps(base)).replace("KEY",json.dumps(key)).replace("PRIOR",json.dumps(fixtures["default"]["raw"])))
  den=denctx.new_page();init(den,"denied");unknown(den);assert den.evaluate("qaDenied.read()")==fixtures["default"]["raw"] and den.evaluate("qaDenied.writes") ==0 and not den.evaluate("fieldInspection.canRepair()");shot(den,"initial-denied");den.evaluate("sessionStorage.setItem('qa-release','yes')");den.reload();wait(den);check_fixture(den,"default");record(den,"denied-fresh","default");step("actual denied storage read no fake slab, fresh exact visible source");denctx.close()
  casctx=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);cas=casctx.new_page();init(cas,"cas");writes_init(cas);upload(cas,"fixture-default.json",answer=True);message(cas,"Session restored");old=check_fixture(cas,"default")
  cas.evaluate("""k=>{const g=Storage.prototype.getItem,s=Storage.prototype.setItem;window.qaPrior=()=>g.call(localStorage,k);window.qaCASWrites=0;window.qaRestore=()=>{Storage.prototype.getItem=g;Storage.prototype.setItem=s;return Storage.prototype.getItem===g&&Storage.prototype.setItem===s};Storage.prototype.getItem=function(x){if(this===localStorage&&x===k)throw new DOMException('Injected CAS denial','SecurityError');return g.call(this,x)};Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)qaCASWrites++;return s.call(this,x,v)}}""",key)
  click(cas,'#grid');unknown(cas);assert cas.evaluate("qaPrior()")==old and cas.evaluate("qaCASWrites===0") and cas.evaluate("qaRestore()") is True and raw(cas)==old;shot(cas,"active-denied");cas.reload();wait(cas);check_fixture(cas,"default");record(cas,"cas-fresh","default");writes_init(cas)
  cas.evaluate("""k=>{const s=Storage.prototype.setItem;window.qaQuota=0;window.qaRestoreSet=()=>{Storage.prototype.setItem=s;return Storage.prototype.setItem===s};Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k){qaQuota++;throw new DOMException('Injected quota','QuotaExceededError')}return s.call(this,x,v)}}""",key)
  click(cas,'#grid');unknown(cas);assert raw(cas)==old and cas.evaluate("qaQuota===1") and cas.evaluate("qaRestoreSet()") is True;shot(cas,"quota");cas.reload();wait(cas);check_fixture(cas,"default");record(cas,"quota-fresh","default");step("actual active denial and quota preserve exact prior raw and restore methods");casctx.close()
  combo=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);cp=combo.new_page();init(cp,"clear-writer");writes_init(cp);upload(cp,"fixture-default.json",answer=True);message(cp,"Session restored");old=check_fixture(cp,"default");peer0=combo.new_page();init(peer0,"clear-peer");w=writes(cp)
  cp.evaluate("""()=>{window.qaStorage=[];addEventListener('storage',e=>qaStorage.push({key:e.key,trusted:e.isTrusted,local:e.storageArea===localStorage,session:e.storageArea===sessionStorage}))}""");cp.evaluate("k=>dispatchEvent(new StorageEvent('storage',{key:k,storageArea:localStorage}))",key);check_fixture(cp,"default")
  cp.evaluate("()=>{const f=document.createElement('iframe');f.srcdoc='<html></html>';f.id='qa-frame';document.body.append(f)}");cp.wait_for_function("document.querySelector('#qa-frame').contentDocument.readyState==='complete'");cp.evaluate("k=>document.querySelector('#qa-frame').contentWindow.sessionStorage.setItem(k,'noise')",key);cp.wait_for_function("qaStorage.some(e=>e.trusted&&e.session&&!e.local)");check_fixture(cp,"default");step("actual synthetic and unrelated session storage events inert")
  loss(cp);lease_free(peer0);assert probe(peer0);peer0.evaluate("localStorage.clear()");cp.wait_for_function("fieldInspection.snapshot()===null&&qaStorage.some(e=>e.key===null&&e.trusted&&e.local)");unknown(cp,held=True);assert raw(cp) is None and raw(peer0) is None and writes(cp)==w;shot(cp,"clear-lost");ev=restore(cp,False);unknown(cp);assert raw(cp) is None and writes(cp)==w;shot(cp,"clear-neutral");contexts.append(dict(case="clear",native=ev,storage=cp.evaluate("qaStorage"),sha=hs(old),writes=0));cp.reload();wait(cp);assert raw(cp) is None and cp.evaluate("fieldInspection.writable()");writes_init(cp);upload(cp,"fixture-default.json",answer=True);message(cp,"Session restored");check_fixture(cp,"default");record(cp,"clear-fresh","default");step("actual peer clear while lost neutralizes prior slab, explicit reload");combo.close()
  # Peer drift while actual consent is open. Hold genuine notification only in
  # this adversarial test to exercise the actual final current-raw check after
  # a real affirmative; independent live getter drift is tested while GL lost.
  pc=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);writer=pc.new_page();writer.add_init_script("""(()=>{window.qaHeld=[];window.addEventListener('storage',e=>{if(e.isTrusted&&e.key==='bts.instrument.01-02.current.v1'&&e.storageArea===localStorage){qaHeld.push({trusted:e.isTrusted,old:e.oldValue,new:e.newValue});e.stopImmediatePropagation()}},true)})()""");init(writer,"consent-writer");writes_init(writer);upload(writer,"fixture-default.json",answer=True);message(writer,"Session restored");old=check_fixture(writer,"default");peerp=pc.new_page();init(peerp,"consent-peer");assert not peerp.evaluate("fieldInspection.writable()")
  upload(writer,"fixture-reverse.json");wait_consent(writer);shot(writer,"peer-before","#replacement-consent");w=writes(writer);altered=fixtures["custom"]["raw"];echo=peerp.evaluate("([k,v])=>{localStorage.setItem(k,v);return localStorage.getItem(k)}",[key,altered]);writer.wait_for_function("qaHeld.length===1");assert echo==altered and raw(writer)==raw(peerp)==altered and writer.evaluate("qaHeld[0]")=={"trusted":True,"old":old,"new":altered};(out/"peer-immediate-echo.json").write_bytes(echo.encode());assert writer.evaluate("document.querySelector('#replacement-consent').open")
  writer.evaluate("()=>{window.qaAffirm=null;document.querySelector('#replacement-confirm').addEventListener('click',e=>qaAffirm={trusted:e.isTrusted,target:e.target.id,open:document.querySelector('#replacement-consent').open},{capture:true,once:true})}");writer.locator("#replacement-confirm").click();writer.locator("#replacement-consent").wait_for(state="hidden");unknown(writer);assert writer.evaluate("qaAffirm")=={"trusted":True,"target":"replacement-confirm","open":True} and raw(writer)==raw(peerp)==altered and writes(writer)==w
  peers.append(dict(case="held-consent",priorSHA=hs(old),peerSHA=hs(echo),held=writer.evaluate("qaHeld"),affirm=writer.evaluate("qaAffirm"),writes=0,writable=False,canExport=False));shot(writer,"peer-after");step("actual held notification consent CAS refused after real affirmative",receipt=peers[-1]);pc.close()
  # Delivered genuine peer change during consent closes the dialog without a
  # synthetic affirmative, no writer mutation or adoption.
  ac=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);aw=ac.new_page();init(aw,"delivered-consent-writer");writes_init(aw);upload(aw,"fixture-default.json",answer=True);message(aw,"Session restored");old=check_fixture(aw,"default");ap=ac.new_page();init(ap,"delivered-consent-peer");upload(aw,"fixture-reverse.json");wait_consent(aw);w=writes(aw)
  echo=ap.evaluate("([k,v])=>{localStorage.setItem(k,v);return localStorage.getItem(k)}",[key,altered]);aw.locator("#replacement-consent").wait_for(state="hidden");unknown(aw);assert echo==altered and raw(aw)==raw(ap)==altered and writes(aw)==w;peers.append(dict(case="delivered-consent",priorSHA=hs(old),peerSHA=hs(echo),writes=0,writable=False,canExport=False));step("actual delivered peer event cancels open consent",receipt=peers[-1]);ac.close()
  dc=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);drifter=dc.new_page();drifter.add_init_script("""(()=>{window.qaHeld=[];window.addEventListener('storage',e=>{if(e.isTrusted&&e.key==='bts.instrument.01-02.current.v1'&&e.storageArea===localStorage){qaHeld.push({trusted:e.isTrusted,old:e.oldValue,new:e.newValue});e.stopImmediatePropagation()}},true)})()""")
  init(drifter,"gl-drift-writer");writes_init(drifter);upload(drifter,"fixture-default.json",answer=True);message(drifter,"Session restored");old=check_fixture(drifter,"default");peerD=dc.new_page();init(peerD,"gl-drift-peer");w=writes(drifter);loss(drifter);lease_free(peerD);assert probe(peerD)
  altered=fixtures["reverse"]["raw"];echo=peerD.evaluate("([k,v])=>{localStorage.setItem(k,v);return localStorage.getItem(k)}",[key,altered]);drifter.wait_for_function("qaHeld.length===1");assert echo==altered and raw(drifter)==raw(peerD)==altered and drifter.evaluate("qaHeld[0]")=={"trusted":True,"old":old,"new":altered};(out/"gl-peer-exact.json").write_bytes(echo.encode())
  obs=drifter.evaluate("""()=>{const c=document.querySelector('#instrument'),before={lost:c.getContext('webgl2').isContextLost(),label:document.querySelector('#sample-id').textContent};const metrics=fieldInspection.metrics();return {before,metrics,snapshot:fieldInspection.snapshot(),receipt:fieldInspection.receipt(),frames:fieldInspection.frames(),report:fieldInspection.report(),map:fieldInspection.map(),hit:fieldInspection.lastHit(),input:fieldInspection.lastInput(),project:fieldInspection.project('slab'),canExport:fieldInspection.canExport(),canImport:fieldInspection.canImport(),canRepair:fieldInspection.canRepair(),writable:fieldInspection.writable(),busy:fieldInspection.busy(),corrupt:fieldInspection.corrupt(),after:{lost:c.getContext('webgl2').isContextLost(),graphics:c.dataset.unrecoveredGraphics,label:document.querySelector('#sample-id').textContent,event:document.querySelector('#event').textContent,writes:qaWrites}}}""");save("gl-drift-pre-restore.json",obs)
  assert obs["before"]=={"lost":True,"label":"uniform-slab-01"} and obs["after"]=={"lost":True,"graphics":"held","label":"Unknown saved state","event":"Current saved state unavailable; no recovered slab. Reload required.","writes":w} and all(obs[x] is None for x in ("snapshot","receipt","frames","report","map","hit","input","project")) and not any(obs[x] for x in ("canExport","canImport","canRepair","writable","busy","corrupt")) and obs["metrics"]["sourceRoot"] is None and obs["metrics"]["controls"] is None
  unknown(drifter,held=True);assert raw(drifter)==raw(peerD)==altered and writes(drifter)==w and probe(peerD);shot(drifter,"gl-drift-held");ev=restore(drifter,False);unknown(drifter);assert raw(drifter)==raw(peerD)==altered and writes(drifter)==w;shot(drifter,"gl-drift-neutral");drifter.reload();wait(drifter);check_fixture(drifter,"reverse");record(drifter,"gl-drift-fresh","reverse");shot(drifter,"gl-drift-fresh");contexts.append(dict(case="held-notification",native=ev,priorSHA=hs(old),peerSHA=hs(echo),unknownBeforeRestore=obs,writes=0));step("actual peer drift detected by live getter before restoration with notification held");dc.close()
  # Exact verified original bytes execute once; poisoned first response inert.
  goodctx=browser.new_context(viewport={"width":1100,"height":900});good=goodctx.new_page();calls=[];exact=(Path(args.public)/"equipment/01-02/solver.mjs").read_bytes();solver=url+"solver.mjs"
  def poison_second(route):
   calls.append(route.request.url)
   route.fulfill(status=200,content_type="text/javascript",body=exact if len(calls)==1 else b"throw Error('Unexpected second source response');")
  good.route(solver,poison_second);init(good,"verified-original-once");writes_init(good);click(good,"#run");check_fixture(good,"default");record(good,"verified-Blob","default");assert calls==[solver];goodctx.close()
  poisonctx=browser.new_context(viewport={"width":1100,"height":900});poison=poisonctx.new_page();pcalls=[]
  def poison_first(route):pcalls.append(route.request.url);route.fulfill(status=200,content_type="text/javascript",body=b"throw Error('Unverified poison');")
  poison.route(solver,poison_first);init(poison,"poison-first",False);poison.wait_for_function("document.querySelector('#authority').textContent.includes('Source digest mismatch')");assert pcalls==[solver] and poison.evaluate("window.fieldInspection===undefined") and raw(poison) is None and poison.locator("#run").is_disabled() and not poison.locator("#instrument").is_visible();shot(poison,"poison-first");step("actual exact verified Blob original, first poison failclosed",sourceSHA=sha(exact),goodRequests=calls,poisonRequests=pcalls);poisonctx.close()
  assert not errors and not dialogs and all(x.startswith(base) or x.startswith("blob:"+base) or x.startswith("data:") for x in requests),(errors,dialogs,requests)
  result=dict(passQA=True,scope="Raw standalone original uniform inert slab, no commercial solver, physical output, biological model, native Palace or XR",events=len(events),screens=len(screens),crops=len(crops),metrics=len(metrics_rows),pointers=len(pointers),motions=len(motions),nativeFiles=len(files),replacements=len(replacements),maps=len(maps),exports=len(exports),science=len(science),rawRows=len(raw_rows),contexts=len(contexts),peers=len(peers),errors=errors,dialogs=dialogs,consoleTypes=sorted(set(x["type"] for x in console)),consoleCount=len(console),browser=browser.version,flags=flags)
  assert (len(events),len(screens),len(crops),len(metrics_rows),len(pointers),len(motions),len(files),len(replacements),len(maps),len(exports),len(science),len(raw_rows),len(contexts),len(peers),len(layouts))==(125,108,40,38,15,4,19,9,24,6,7,22,3,2,14),result
  save("summary.json",result);print("PASS",json.dumps(result),flush=True);browser.close()
except BaseException as exc:
 save("failure.json",dict(error=str(exc),traceback=traceback.format_exc(),events=len(events),screens=len(screens),pointers=len(pointers),motions=len(motions),rawRows=len(raw_rows)));raise
finally:
 for n,o in [("events.json",events),("screens.json",screens),("crops.json",crops),("metrics.json",metrics_rows),("pointers.json",pointers),("motions.json",motions),("native-files.json",files),("replacements.json",replacements),("browser-raw-rows.json",raw_rows),("context.json",contexts),("startup.json",startup),("peers.json",peers),("layouts.json",layouts),("maps.json",maps),("exports.json",exports),("science.json",science),("console.json",console),("requests.json",requests),("errors.json",errors),("dialogs.json",dialogs)]:save(n,o)
 srv.shutdown()
