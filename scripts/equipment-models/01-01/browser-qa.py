"""Actual raw standalone 01-01 validation; no physical fabrication, full CAD, or native Palace claim."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread,Lock
import argparse,json,math,hashlib,traceback,struct
from PIL import Image,ImageStat
from playwright.sync_api import sync_playwright
p0=argparse.ArgumentParser();p0.add_argument("--chrome",required=True);p0.add_argument("--public",default="public");p0.add_argument("--out",required=True);args=p0.parse_args();out=Path(args.out);out.mkdir(parents=True,exist_ok=True);key="bts.instrument.01-01.current.v1";lock=Lock()
def sha(b):return hashlib.sha256(b).hexdigest()
def hs(s):return sha(s.encode()) if s is not None else None
def save(n,o):(out/n).write_text(json.dumps(o,indent=2,ensure_ascii=True)+"\n")
def prov(o):
 with lock,(out/"responses.jsonl").open("a") as f:f.write(json.dumps(o,ensure_ascii=True)+"\n")
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def log_request(self,code="-",size="-"):prov(dict(kind="http",url="http://"+str(self.headers.get("Host"))+self.path,method=self.command,status=int(code) if str(code).isdigit() else str(code)))
srv=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(Path(args.public).resolve())));Thread(target=srv.serve_forever,daemon=True).start();base=f"http://127.0.0.1:{srv.server_port}";url=base+"/equipment-prototypes/01-01/current/"
events=[];screens=[];crops=[];errors=[];requests=[];console=[];dialogs=[];metrics_rows=[];pointers=[];motions=[];raw_rows=[];files=[];replacements=[];contexts=[];startup=[];peers=[];layouts=[];maps=[];gds_exports=[]
def step(title,**v):events.append(dict(step=title,**v));save("events.json",events);print(title,json.dumps(v,ensure_ascii=True),flush=True)
def snapshot(p):return p.evaluate("maskInspection.snapshot()")
def state(p):return snapshot(p)["state"]
def raw(p):return p.evaluate("k=>localStorage.getItem(k)",key)
def metric_data(p):return p.evaluate("maskInspection.metrics()")
def report(p):return p.evaluate("maskInspection.report()")
def wait(p):p.wait_for_function("window.maskInspection!==undefined&&!maskInspection.busy()",timeout=30000)
def message(p,s):p.wait_for_function("s=>document.querySelector('#event').textContent.includes(s)",arg=s,timeout=30000)
def shot(p,n,sel=None):
 f=out/(n+".png")
 if sel:p.locator(sel).screenshot(path=f,scale="css")
 else:p.screenshot(path=f,full_page=True)
 with Image.open(f) as im:
  std=ImageStat.Stat(im.convert("RGB")).stddev;v=dict(name=n,width=im.width,height=im.height,stddev=std,sha256=sha(f.read_bytes()));screens.append(v);save("screens.json",screens);assert im.width>250 and im.height>100 and max(std)>5,(n,im.size,std)
 return v
DRAW_OBSERVER="""(()=>{const C=CanvasRenderingContext2D.prototype,fr=C.fillRect,sr=C.strokeRect,ft=C.fillText;let seq=0;window.qaDraw={native:null,crt:null};const which=c=>c.canvas.width===1002&&c.canvas.height===609?(c.canvas.id==='layout-map'?'native':'crt'):null;C.fillRect=function(x,y,w,h){const k=which(this);if(k){if(x===0&&y===0&&w===1002&&h===609)qaDraw[k]={sequence:++seq,rects:[],strokes:[],texts:[]};if(qaDraw[k])qaDraw[k].rects.push({xy:[x,y,w,h],color:this.fillStyle})}return fr.apply(this,arguments)};C.strokeRect=function(x,y,w,h){const k=which(this);if(k&&qaDraw[k])qaDraw[k].strokes.push({xy:[x,y,w,h],color:this.strokeStyle});return sr.apply(this,arguments)};C.fillText=function(t,x,y,max){const k=which(this);if(k&&qaDraw[k]){const m=this.measureText(t);qaDraw[k].texts.push({text:String(t),x,y,max:max??null,font:this.font,color:this.fillStyle,width:m.width,ascent:m.actualBoundingBoxAscent,descent:m.actualBoundingBoxDescent})}return ft.apply(this,arguments)}})()"""
def init(p,label,ready=True):
 p.add_init_script(DRAW_OBSERVER);p.on("pageerror",lambda e:errors.append(str(e)));p.on("request",lambda r:requests.append(r.url));p.on("response",lambda r:prov(dict(kind="browser-response",url=r.url,status=r.status,method=r.request.method,resourceType=r.request.resource_type,page=label)));p.on("requestfailed",lambda r:prov(dict(kind="browser-requestfailed",url=r.url,failure=r.failure,resourceType=r.resource_type,page=label)))
 def log(m):
  q=dict(kind="console",page=label,type=m.type,text=m.text,location=m.location);console.append(q);prov(q)
 p.on("console",log)
 def native(d):dialogs.append(d.message);errors.append("Unexpected native dialog: "+d.message);d.dismiss()
 p.on("dialog",native);p.goto(url,wait_until="domcontentloaded")
 if not ready:return
 try:
  wait(p);p.evaluate("document.fonts.ready");p.wait_for_function("qaDraw.native!==null&&qaDraw.crt!==null");startup.append(dict(label=label,authority=p.locator("#authority").inner_text(),draw=p.evaluate("({native:qaDraw.native.sequence,crt:qaDraw.crt.sequence})")))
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
fixtures={x["name"]:x for x in json.loads((out/"node22-canonical.json").read_text())};assert len(fixtures)==13 and (out/"node22-canonical.json").read_bytes()==(out/"node24-canonical.json").read_bytes()
for n,x in fixtures.items():assert hs(x["raw"])==x["sha256"];(out/("fixture-"+n+".json")).write_bytes(x["raw"].encode())
def record(p,n,expected=None,gds=None):
 v=raw(p);assert isinstance(v,str) and snapshot(p)==json.loads(v)
 if expected:assert v==fixtures[expected]["raw"],n
 f="browser-"+n+".json";(out/f).write_bytes(v.encode());r=dict(name=n,raw=v,sha256=hs(v),file=f)
 if gds:
  b=(out/gds).read_bytes();r.update(gdsSha256=sha(b),gdsBytes=len(b),gdsFile=gds)
 raw_rows.append(r);save("browser-raw-rows.json",raw_rows);return v
def export_gds(p,n,archive=None):
 old=raw(p);s=state(p);f=n+".gds";assert download(p,"#export-gds",f)==s["layout"]["sampleId"]+"-R"+str(s["layout"]["revision"])+".gds" and raw(p)==old;b=(out/f).read_bytes()
 if archive:assert b==(Path(args.public)/"equipment/01-01"/("example-"+archive+".gds")).read_bytes()
 r=dict(name=n,file=f,bytes=len(b),sha256=sha(b),layout=s["layout"],check=report(p),canonicalSHA=hs(old),exactArchive=archive);gds_exports.append(r);save("gds-exports.json",gds_exports);record(p,n+"-gds",gds=f);step("actual GDS export "+n,receipt=r);return f
def export_report(p,n):
 s=state(p);old=raw(p);f=n+"-report.json";assert download(p,"#export-report",f)==s["layout"]["sampleId"]+"-R"+str(s["layout"]["revision"])+"-check.json";r=json.loads((out/f).read_bytes());assert r["layout"]==s["layout"] and r["check"]==report(p) and r["producer"]["recomputedFromCurrentDesign"] and not r["producer"]["physical"] and raw(p)==old;step("actual checked report "+n,report=r["check"],sha256=sha((out/f).read_bytes()))
def writes_init(p):p.evaluate("""k=>{const orig=Storage.prototype.setItem;window.qaWrites=0;window.qaAttempts=0;Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k){qaAttempts++;const q=orig.call(this,x,v);qaWrites++;return q}return orig.call(this,x,v)}}""",key)
def writes(p):return p.evaluate("qaWrites")
def choose(p,s,v):
 loc=p.locator(s);opts=loc.evaluate("s=>[...s.options].map(o=>o.value)")
 if loc.input_value()!=v:
  loc.focus();p.keyboard.press("Home")
  for _ in range(opts.index(v)):p.keyboard.press("ArrowDown")
 assert loc.input_value()==v
def type_field(p,s,v):
 loc=p.locator(s);loc.click();p.keyboard.press("ControlOrMeta+A");p.keyboard.type(str(v));p.keyboard.press("Tab");assert loc.input_value()==str(v),(s,loc.input_value(),v)
def rectangle(p,n,net,bounds,add=False):
 choose(p,"#shape","new" if add else n);assert p.locator("#shape-id").input_value()==n;type_field(p,"#net",net)
 for s,v in zip(["#x0","#y0","#x1","#y1"],bounds):type_field(p,s,v)
 old=state(p)["layout"]["revision"];w=writes(p);click(p,"#apply-shape");q=state(p);assert q["layout"]["revision"]==old+1 and q["checkedRevision"] is None and writes(p)==w+1 and next(x for x in q["layout"]["pads"]+q["layout"]["traces"] if x["id"]==n)==dict(id=n,net=net,bounds=bounds);step("actual native integer rectangle "+n,revision=q["layout"]["revision"],rect=dict(id=n,net=net,bounds=bounds))
def remove(p,n):
 choose(p,"#shape",n);old=state(p)["layout"]["revision"];w=writes(p);click(p,"#remove-trace");q=state(p);assert q["layout"]["revision"]==old+1 and q["checkedRevision"] is None and all(x["id"]!=n for x in q["layout"]["traces"]) and writes(p)==w+1;step("actual remove trace "+n,revision=q["layout"]["revision"])
def fit(p,n,v):
 p.locator("#instrument").scroll_into_view_if_needed();q=p.evaluate("""([n,v])=>{const c=document.querySelector('#instrument'),point=maskInspection.project(n,v),r=c.getBoundingClientRect(),[x,y]=point;return {point:point.slice(0,2),depth:point[2],ndc:[2*(x-r.x)/r.width-1,1-2*(y-r.y)/r.height],inner:[innerWidth,innerHeight],owned:document.elementFromPoint(x,y)===c}}""",[n,v]);assert q["owned"] and all(abs(v)<1 for v in q["ndc"]) and abs(q["depth"])<1 and all(0<v<q["inner"][i] for i,v in enumerate(q["point"])),q;return q
LEGEND={"LAYER_PADS_legend":[.0006457970763380852,0,-.0016525558425228436],"LAYER_TRACES_legend":[.007449797216126673,0,-.0016525560435267943],"RUN_CHECK_legend":[-.0020247861905001202,0,-.0004990713628756562]}
def zoom_keys(p):
 pose(p,"keys");p.locator("#instrument").scroll_into_view_if_needed();r=p.locator("#instrument").bounding_box();p.mouse.move(r["x"]+r["width"]/2,r["y"]+r["height"]/2)
 for _ in range(5):
  p.mouse.wheel(0,-280);p.wait_for_timeout(100)
  if metric_data(p)["camera"]["zoom"]>=1.6:break
 assert metric_data(p)["camera"]["zoom"]>=1.6
def watch(p,perturb=False,hold=False):
 p.evaluate("""([perturb,hold])=>{const raf=window.requestAnimationFrame;window.qaMotion={frames:[],first:true,hold,held:false,resume:null,restore:()=>{window.requestAnimationFrame=raf;return window.requestAnimationFrame===raf}};window.requestAnimationFrame=function(cb){if(cb.name!=='orderedTick')return raf.call(window,cb);return raf.call(window,t=>{if(qaMotion.held&&qaMotion.resume===null){qaMotion.resume=()=>{qaMotion.held=false;raf.call(window,run)};return}run(t);function run(time){const before=maskInspection.busy(),tx=perturb?(qaMotion.first?-1:time+1000):time;qaMotion.first=false;cb(tx);const g=maskInspection.metrics();if(before||maskInspection.busy())qaMotion.frames.push({nativeTime:time,usedTime:tx,before,after:maskInspection.busy(),controls:g.controls,source:g.sourceRoot,screen:g.screenUUID,glass:g.glassUUID,epochs:maskInspection.frames()?.map(x=>x.phase)});if(qaMotion.hold&&!qaMotion.held&&!qaMotion.resume&&maskInspection.busy()&&maskInspection.frames()?.at(-1)?.phase==='pressed'){qaMotion.held=true}}})}}""",[perturb,hold])
def verify_motion(p,n,g0,g1,perturb=False,hold=False):
 r=p.evaluate("maskInspection.receipt()");seen=p.evaluate("qaMotion.frames");assert p.evaluate("qaMotion.restore()") is True and r["key"]==n and r["depthM"]==.002 and [x["phase"] for x in r["frames"]]==["rest","pressed","released"] and len(seen)>=4
 assert (seen[0]["usedTime"]==-1 if perturb else all(x["nativeTime"]==x["usedTime"] for x in seen));old=g0["controls"][n];assert g0["sourceRoot"]==g1["sourceRoot"] and g0["screenUUID"]==g1["screenUUID"] and g0["glassUUID"]==g1["glassUUID"] and g0["controls"]==g1["controls"]
 press=r["frames"][1]["parts"];assert len(old)==2 and all(a["uuid"]==b["uuid"] and a["parent"]==b["parent"] and abs(a["world"][1]-b["world"][1]-.002)<1e-9 and abs(a["local"][1]-b["local"][1]-.002)<1e-9 for a,b in zip(old,press))
 at=0;indices=[]
 for phase in r["frames"][1:]:
  j=next((i for i in range(at,len(seen)) if phase["phase"] in (seen[i]["epochs"] or []) and seen[i]["controls"][n]==phase["parts"]),None);assert j is not None,(n,phase,seen);indices.append(j);at=j+1
 for x in seen:
  assert x["source"]==g0["sourceRoot"] and x["screen"]==g0["screenUUID"] and x["glass"]==g0["glassUUID"] and all(x["controls"][k]==g0["controls"][k] for k in g0["controls"] if k!=n)
  assert all(a["uuid"]==b["uuid"] and a["parent"]==b["parent"] and -1e-9<=a["world"][1]-b["world"][1]<=.002000001 for a,b in zip(old,x["controls"][n]))
 assert any(1e-7<old[0]["world"][1]-x["controls"][n][0]["world"][1]<.002-1e-7 for x in seen)
 f="motion-"+n+"-"+str(len(motions))+".json";save(f,dict(receipt=r,observer=seen,matchedIndices=indices,perturbedTimestamp=perturb,heldScreenshot=hold));motions.append(dict(key=n,file=f,observed=len(seen),perturbedTimestamp=perturb,heldScreenshot=hold));save("motions.json",motions)
def source_click(p,n,action,changed,motion=False,perturb=False,hold=False):
 k=n.replace("_legend","");v=LEGEND.get(n,[-.015,.003,0] if k in ["LAYER_PADS","LAYER_TRACES","RUN_CHECK"] else [0,0,0]);q=fit(p,n,v);old=raw(p);s0=snapshot(p);g0=metric_data(p);w=writes(p)
 if motion:watch(p,perturb,hold)
 p.evaluate("""()=>{const c=document.querySelector('#instrument');window.qaPtr=[];for(const type of ['pointerdown','pointerup'])c.addEventListener(type,e=>qaPtr.push({type:e.type,trusted:e.isTrusted,target:e.target===c,owned:document.elementFromPoint(e.clientX,e.clientY)===c,pointerType:e.pointerType,point:[e.clientX,e.clientY]}),{capture:true,once:true})}""");p.mouse.click(*q["point"])
 if hold:
  p.wait_for_function("qaMotion.held&&typeof qaMotion.resume==='function'");assert p.evaluate("maskInspection.busy()&&maskInspection.frames().at(-1).phase==='pressed'");shot(p,"source-pressed-key","#instrument");p.evaluate("qaMotion.resume()")
 wait(p);hit=p.evaluate("maskInspection.lastHit()");pr=p.evaluate("qaPtr");g1=metric_data(p);a=raw(p);s1=snapshot(p);f=dict(name=n,hit=hit,local=v,target=q,pointer=pr,beforeSHA=hs(old),afterSHA=hs(a),writesBefore=w,writesAfter=writes(p),journalBefore=len(s0["journal"]),journalAfter=len(s1["journal"]));pointers.append(f);save("pointers.json",pointers)
 assert hit["node"]==n and hit["source"]==n and hit["action"]==action,f
 assert [x["type"] for x in pr]==["pointerdown","pointerup"] and all(x["trusted"] and x["target"] and x["owned"] and x["pointerType"]=="mouse" and math.dist(x["point"],q["point"])<=math.sqrt(2) for x in pr)
 assert len(s1["journal"])==len(s0["journal"])+int(changed) and (old!=a)==changed and writes(p)==w+int(changed) and g0["sourceRoot"]==g1["sourceRoot"] and g0["screenUUID"]==g1["screenUUID"]
 if motion:verify_motion(p,k,g0,g1,perturb,hold)
 step("actual source "+n,**f)
def viewport(p,n):
 q=p.evaluate("()=>{const r=document.documentElement,b=document.body;return {clientWidth:r.clientWidth,scrollWidth:r.scrollWidth,bodyScroll:b.scrollWidth,scrollX,innerWidth,visualWidth:visualViewport.width,theme:r.dataset.theme,fonts:document.fonts.status,tableStyle:getComputedStyle(document.querySelector('.rectangle-table th')).textTransform}}");layouts.append(dict(name=n,**q));shot(p,n);assert q["scrollWidth"]==q["clientWidth"] and q["bodyScroll"]<=q["clientWidth"] and q["scrollX"]==0 and q["fonts"]=="loaded" and q["tableStyle"]=="none";step("strict actual viewport "+n,layout=q)
def source_corners():
 b=(Path(args.public)/"equipment/01-01/mask-console.glb").read_bytes();j=json.loads(b[20:20+struct.unpack_from("<I",b,12)[0]]);outp=[]
 for n in j["nodes"]:
  if "mesh" not in n:continue
  for r in j["meshes"][n["mesh"]]["primitives"]:
   a=j["accessors"][r["attributes"]["POSITION"]]
   for x in (a["min"][0],a["max"][0]):
    for y in (a["min"][1],a["max"][1]):
     for z in (a["min"][2],a["max"][2]):outp.append([n["name"],[x,y,z]])
 return outp
POSES={"overall":([1.7,1.55,2.2],[0,.57,0]),"front":([0,.575,2.2],[0,.575,0]),"rear":([0,.575,-2.2],[0,.575,0]),"side":([2.2,.575,0],[0,.575,0]),"plan":([0,2.55,.00002],[0,.5,0]),"installation":([-1.7,1.55,2.2],[0,.57,0])}
def norm(v):q=math.sqrt(sum(x*x for x in v));return [x/q for x in v]
def cross(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
def label_crop(p,im,rect,n,obj,w,h):
 q=p.evaluate("([n,a])=>a.map(v=>maskInspection.project(n,v))",[obj,[[-w/2,h/2,0],[w/2,h/2,0],[-w/2,-h/2,0],[w/2,-h/2,0]]]);q=[[v[0]-rect["x"],v[1]-rect["y"]] for v in q];a,b,c,d=q;bounds=[min(x[0] for x in q),min(x[1] for x in q),max(x[0] for x in q),max(x[1] for x in q)];pw,ph=round(math.dist(a,b)),round(math.dist(a,c));assert 1<bounds[0]<bounds[2]<1599 and 1<bounds[1]<bounds[3]<1339 and pw>40 and ph>25
 af=((b[0]-a[0])/pw,(c[0]-a[0])/ph,a[0],(b[1]-a[1])/pw,(c[1]-a[1])/ph,a[1]);tile=im.transform((pw,ph),Image.Transform.AFFINE,af,resample=Image.Resampling.BILINEAR);f=n+".png";tile.save(out/f)
 bright=lambda x:x[0]>=175 and x[1]>=150 and x[2]>=115;dark=lambda x:max(x)<=80
 pts=[(x,y) for y in range(6,ph-6) for x in range(6,pw-6) if bright(tile.getpixel((x,y)))];gh=max(y for x,y in pts)-min(y for x,y in pts)+1 if pts else 0;dk=sum(dark(tile.getpixel((x,y))) for y in range(6,ph-6) for x in range(6,pw-6))/max(1,(pw-12)*(ph-12));v=dict(name=f,sha256=sha((out/f).read_bytes()),glyphHeight=gh,darkFraction=dk,bounds=bounds,sourceLabel=obj);crops.append(v);save("crops.json",crops);assert gh>=14 and dk>=.4,v;return v
def sample_pixels(im,points):
 outp=[]
 for r in points:
  x,y=map(round,r["pixel"]);assert 2<x<im.width-2 and 2<y<im.height-2,r;pix=[im.getpixel((i,j))[:3] for i in range(x-1,x+2) for j in range(y-1,y+2)];wanted=r["rgb"];match=sum(max(abs(c-d) for c,d in zip(v,wanted))<=12 for v in pix);outp.append(dict(**r,pixels=pix,match=match));assert match>=3,(r,pix)
 return outp
def geometry_map(s):
 p=s["layout"];x0,y0,x1,y1=p["outline"];k=min(858/(x1-x0),339/(y1-y0));X=lambda x:501+(x-(x0+x1)/2)*k;Y=lambda y:287.5-(y-(y0+y1)/2)*k;rect=lambda a:[X(a[0]),Y(a[3]),(a[2]-a[0])*k,(a[3]-a[1])*k];return k,X,Y,rect
COLORS={"dark":{"pad":"#d9b576","trace":"#a9b9b1","plot":"#2e2a24"},"light":{"pad":"#98703a","trace":"#637f82","plot":"#e4d8bf"}}
def map_points(s,theme_name):
 p=s["layout"];k,X,Y,rect=geometry_map(s);color=COLORS[theme_name];points=[]
 def add(n,x,y,kind):points.append(dict(name=n,raster=[X(x),Y(y)],rgb=list(bytes.fromhex(color[kind][1:]))))
 for a in p["pads"]:
  x0,y0,x1,y1=a["bounds"];add(a["id"],x0+(x1-x0)*.22,y0+(y1-y0)*.22,"pad" if s["layer"]["pads"] else "plot")
 # Original named test cases all retain the central sample away from pad
 # labels and the original grid lines; target exact conductor or bare region.
 x,y=300,250;touch=any(t["bounds"][0]<x<t["bounds"][2] and t["bounds"][1]<y<t["bounds"][3] for t in p["traces"]);add("centre-region",x,y,"trace" if touch and s["layer"]["traces"] else "plot")
 return points
def map_draw_receipt(p,n,theme_name,status,outcome):
 s=state(p);r=report(p);assert r and p.locator("#outcome").inner_text()==outcome;q=p.evaluate("qaDraw");k,X,Y,rect=geometry_map(s);expected=[dict(xy=rect(t["bounds"]),color=COLORS[theme_name]["trace"]) for t in s["layout"]["traces"] if s["layer"]["traces"]]+[dict(xy=rect(t["bounds"]),color=COLORS[theme_name]["pad"]) for t in s["layout"]["pads"] if s["layer"]["pads"]]
 for kind in ("native","crt"):
  z=q[kind];assert [v["text"] for v in z["texts"] if v["text"].startswith("CHECK / ")]==[status],(kind,z["texts"])
  got=[v for v in z["rects"] if v["color"] in (COLORS[theme_name]["trace"],COLORS[theme_name]["pad"])];assert len(got)==len(expected)
  for a,b in zip(got,expected):assert a["color"]==b["color"] and all(abs(c-d)<1e-7 for c,d in zip(a["xy"],b["xy"]))
  assert any(v["text"]=="10000 DBU / 10 µm" for v in z["texts"])
 assert [v["text"] for v in q["native"]["texts"]]==[v["text"] for v in q["crt"]["texts"]]
 assert p.evaluate("(()=>{const e=document.querySelector('#layout-map');return e.width===1002&&e.height===609})()")
 v=dict(name=n,theme=theme_name,report=r,rawSHA=hs(raw(p)),draw=q,expectedRects=expected,pixelsPerDbu=k,expectedStatus=status,outcome=outcome);return v
def native_map(p,n,theme_name,status,outcome,mobile=False):
 compact=p.locator("#layout-map").evaluate("e=>e.getBoundingClientRect().width<470");assert compact or not mobile
 p.wait_for_function("compact=>qaDraw.native.texts.some(t=>t.text.startsWith('CHECK / ')&&t.font.includes(compact?'34px':'26px'))",arg=compact,timeout=10000)
 v=map_draw_receipt(p,n,theme_name,status,outcome);screen=shot(p,n,"#layout-map");im=Image.open(out/(n+".png")).convert("RGB");pnts=map_points(state(p),theme_name)
 for a in pnts:a["pixel"]=[a["raster"][0]*im.width/1002,a["raster"][1]*im.height/609]
 v["pixels"]=sample_pixels(im,pnts);v["screen"]=screen;v["mobile"]=mobile;v["compact"]=compact
 if mobile:
  import re
  font=[float(re.search(r"([0-9.]+)px",x["font"]).group(1))*im.width/1002 for x in v["draw"]["native"]["texts"] if x["text"].startswith("CHECK / ") or "DBU /" in x["text"]];v["nativeProjectedFontCssPx"]=font;assert len(font)==2 and all(x>=10 for x in font),font
 maps.append(v);save("maps.json",maps);step("actual native synchronized map "+n,sha=v["rawSHA"],status=status,theme=theme_name,mobile=mobile)
def hidden_layer(p,n):
 s=state(p);assert s["layout"]==json.loads(fixtures["initial"]["raw"])["state"]["layout"] and report(p) is None
 q=p.evaluate("qaDraw");colors=COLORS["dark"];k,X,Y,rect=geometry_map(s);expected=[dict(xy=rect(t["bounds"]),color=colors["trace"]) for t in s["layout"]["traces"] if s["layer"]["traces"]]+[dict(xy=rect(t["bounds"]),color=colors["pad"]) for t in s["layout"]["pads"] if s["layer"]["pads"]]
 for kind in ("native","crt"):
  v=q[kind];got=[x for x in v["rects"] if x["color"] in (colors["pad"],colors["trace"])];assert len(got)==len(expected) and any(x["text"]=="CHECK / NOT RUN" for x in v["texts"])
  for a,b in zip(got,expected):assert a["color"]==b["color"] and all(abs(x-y)<1e-7 for x,y in zip(a["xy"],b["xy"]))
 shot(p,n,"#layout-map");im=Image.open(out/(n+".png")).convert("RGB");targets=map_points(s,"dark")
 for a in targets:a["pixel"]=[a["raster"][0]*im.width/1002,a["raster"][1]*im.height/609]
 receipt=dict(name=n,theme="dark",layer=s["layer"],sourceLayout=s["layout"],draw=q,expectedRects=expected,pixels=sample_pixels(im,targets),rawSHA=hs(raw(p)));save(n+"-receipt.json",receipt);step("actual native and CRT layer visibility "+n,layer=s["layer"],sha=receipt["rawSHA"])
def metric(p,n,screen,case=None):
 canvas=p.locator("#instrument");old=p.viewport_size;style=canvas.get_attribute("style");width=.52 if n=="crt" else .34 if n=="keys" else 2.05;scale=1600/width
 try:
  p.set_viewport_size({"width":1840,"height":1500});p.evaluate("window.scrollTo(0,0)");canvas.evaluate("c=>{c.style.cssText='position:fixed;left:120px;top:80px;width:1600px;height:1340px;margin:0;padding:0;border:0;z-index:2147483000;box-sizing:border-box'}")
  p.wait_for_function("(()=>{const c=document.querySelector('#instrument'),r=c.getBoundingClientRect(),g=c.getContext('webgl2');return r.width===1600&&r.height===1340&&c.width===1600&&c.height===1340&&g.drawingBufferWidth===1600&&g.drawingBufferHeight===1340})()")
  rect=canvas.evaluate("""c=>{const r=c.getBoundingClientRect(),g=c.getContext('webgl2'),s=getComputedStyle(c),xs=[r.left+.5,r.left+r.width/2,r.right-.5],ys=[r.top+.5,r.top+r.height/2,r.bottom-.5];return {x:r.x,y:r.y,width:r.width,height:r.height,bufferWidth:g.drawingBufferWidth,bufferHeight:g.drawingBufferHeight,canvasWidth:c.width,canvasHeight:c.height,dpr:devicePixelRatio,scrollX,scrollY,border:[s.borderLeftWidth,s.borderTopWidth,s.borderRightWidth,s.borderBottomWidth],padding:[s.paddingLeft,s.paddingTop,s.paddingRight,s.paddingBottom],ownership:xs.flatMap(x=>ys.map(y=>document.elementFromPoint(x,y)===c))}}""")
  g=metric_data(p);assert g["camera"]["pose"]==n and g["camera"]["width"]==width and g["camera"]["zoom"]==1
  basis=p.evaluate("a=>a.map(v=>maskInspection.project('Original_BTS_MASK_CONSOLE_Mk_I_source',v))",[[0,0,0],[1,0,0],[0,1,0],[0,0,1]]);vec=[[basis[i][k]-basis[0][k] for k in (0,1)] for i in (1,2,3)];xy=[math.sqrt(sum(v[k]**2 for v in vec)) for k in (0,1)];f=dict(name=n,screen=screen,rect=rect,widthM=width,scale=scale,projectedBasis=basis,projectedPixelsPerUnitXY=xy,camera=g["camera"]);metrics_rows.append(f);f["png"]=shot(p,screen,"#instrument")
  assert rect["x"]==120 and rect["y"]==80 and rect["width"]==rect["canvasWidth"]==rect["bufferWidth"]==1600 and rect["height"]==rect["canvasHeight"]==rect["bufferHeight"]==1340 and rect["dpr"]==1 and rect["scrollX"]==rect["scrollY"]==0 and all(rect["ownership"]) and rect["border"]==rect["padding"]==["0px"]*4 and f["png"]["width"]==1600 and f["png"]["height"]==1340 and all(abs(v-scale)<.002 for v in xy)
  if n in POSES:
   corners=source_corners();vals=p.evaluate("a=>a.map(([n,v])=>maskInspection.project(n,v))",corners);f["sourceCorners"]=len(vals);f["sourceBounds"]=[min(v[0] for v in vals),min(v[1] for v in vals),max(v[0] for v in vals),max(v[1] for v in vals)];pos,target=POSES[n];forward=norm([target[i]-pos[i] for i in range(3)]);right=norm(cross(forward,[0,1,0]));up=cross(right,forward);f["expectedDelta"]=[[scale*right[i],-scale*up[i]] for i in range(3)];x0,y0,x1,y1=f["sourceBounds"];assert 121<x0<x1<1719 and 81<y0<y1<1419 and all(abs(vec[i][k]-f["expectedDelta"][i][k])<.002 for i in range(3) for k in range(2))
  else:
   mm=50 if n=="crt" else 20;assert g["scaleVisible"]==mm;ticks=p.evaluate("a=>a.map(n=>maskInspection.project(n))",[f"Authored_{mm}mm_tick_left",f"Authored_{mm}mm_tick_right"]);f["tickPixels"]=math.dist(ticks[0][:2],ticks[1][:2]);assert abs(f["tickPixels"]-mm/1000*scale)<.002
   im=Image.open(out/(screen+".png")).convert("RGB");f["label"]=label_crop(p,im,rect,screen+"-SI",f"Authored_label_{mm} mm / console",.124,.021)
   pp=[]
   for i in range(9):
    v=p.evaluate("([n,a])=>maskInspection.project(n,a)",[f"Authored_{mm}mm_bar",[-mm/1000*.4+i*(mm/1000*.1),0,.00022]]);pp.append(dict(name=str(i),pixel=[v[0]-rect["x"],v[1]-rect["y"]],rgb=[240,217,173]))
   f["barPixels"]=sample_pixels(im,pp)
   if n=="keys":f["keyLabels"]=[label_crop(p,im,rect,screen+"-"+k,"Authored_label_"+k,.046,.016) for k in ("PADS","ROUTE","CHECK")]
   if n=="crt":
    assert case is not None;theme_name,status,outcome=case;v=map_draw_receipt(p,screen,theme_name,status,outcome);f["mapDraw"]=v
    for obj,w,h in [("CRT_GLASS",.35,.219),("Authored_CRT_inner_display",.334,.203)]:
     points=p.evaluate("([n,a])=>a.map(v=>maskInspection.project(n,v))",[obj,[[-w/2,0,0],[w/2,0,0],[0,-h/2,0],[0,h/2,0]]]);px=[math.dist(*[q[:2] for q in points[:2]]),math.dist(*[q[:2] for q in points[2:]])];assert abs(px[0]-w*scale)<.002 and abs(px[1]-h*scale)<.002;f[obj]=dict(projected=points,pixels=px,expected=[w*scale,h*scale])
    targets=map_points(state(p),theme_name)
    for a in targets:
     x,y=a["raster"];q=p.evaluate("v=>maskInspection.project('Authored_CRT_inner_display',v)",[(x/1002-.5)*.334,(.5-y/609)*.203,0]);a["pixel"]=[q[0]-rect["x"],q[1]-rect["y"]]
    f["actualCRTMapPixels"]=sample_pixels(im,targets)
  save("metrics.json",metrics_rows);step("actual metric "+screen,metric=f)
 finally:
  canvas.evaluate("(c,s)=>s===null?c.removeAttribute('style'):c.setAttribute('style',s)",style);p.set_viewport_size(old);wait(p);assert canvas.get_attribute("style")==style
def case_views(p,n,status,outcome):
 for th in ("dark","light"):
  theme(p,th);pose(p,"crt");native_map(p,n+"-"+th+"-desktop",th,status,outcome);metric(p,"crt",n+"-"+th+"-CRT",(th,status,outcome))
  p.set_viewport_size({"width":390,"height":844});native_map(p,n+"-"+th+"-mobile",th,status,outcome,True);q=p.evaluate("()=>{const r=document.documentElement;return {client:r.clientWidth,scroll:r.scrollWidth,body:document.body.scrollWidth,x:scrollX}}");assert q["client"]==q["scroll"] and q["body"]<=q["client"] and q["x"]==0;p.set_viewport_size({"width":1440,"height":1080});wait(p)
def wait_consent(p):p.locator("#replacement-consent").wait_for(state="visible",timeout=30000);assert p.evaluate("document.querySelector('#replacement-consent').open&&document.activeElement===document.querySelector('#replacement-cancel')")
def decide(p,v):
 wait_consent(p)
 if v=="escape":p.keyboard.press("Escape")
 elif v=="keyboard":p.locator("#replacement-confirm").focus();p.keyboard.press("Space")
 elif v is True:p.locator("#replacement-confirm").click()
 else:p.locator("#replacement-cancel").click()
 p.locator("#replacement-consent").wait_for(state="hidden",timeout=30000)
def upload(p,n,kind="json",answer=None,synthetic=False):
 path=(out/n).resolve();b=path.read_bytes();w=writes(p);id={"json":"import-file","gds":"gds-file","repair":"repair-file"}[kind];button={"json":"#import-btn","gds":"#import-gds","repair":"#repair-btn"}[kind]
 prior=p.evaluate("k=>{const s=localStorage.getItem(k);return s===null?null:Array.from({length:s.length},(_,i)=>s.charCodeAt(i))}",key)
 p.evaluate("""([k,id])=>{window.qaFiles=[];for(const type of ['input','change'])document.addEventListener(type,function listener(e){if(e.target.id!==id)return;document.removeEventListener(type,listener,true);const f=[...(e.target.files??[])],s=localStorage.getItem(k),q={type,trusted:e.isTrusted,target:e.target.id,codes:s===null?null:Array.from({length:s.length},(_,i)=>s.charCodeAt(i)),writes:qaWrites,files:f.map(x=>({name:x.name,size:x.size,type:x.type,sha256:null,error:null}))};qaFiles.push(q);f.forEach((x,i)=>Blob.prototype.arrayBuffer.call(x).then(v=>crypto.subtle.digest('SHA-256',v)).then(v=>q.files[i].sha256=Array.from(new Uint8Array(v),z=>z.toString(16).padStart(2,'0')).join(''),err=>q.files[i].error=String(err)))},true)}""",[key,id])
 with p.expect_file_chooser(timeout=15000) as chooser:p.locator(button).click()
 if synthetic:chooser.value.set_files(dict(name=path.name,mimeType="application/octet-stream" if kind=="gds" else "application/json",buffer=b))
 else:chooser.value.set_files(str(path))
 p.wait_for_function("qaFiles.length===2&&qaFiles.every(x=>x.files.every(f=>f.sha256||f.error))",timeout=15000);rows=p.evaluate("qaFiles");q=dict(name=n,kind=kind,synthetic=synthetic,events=rows,fileSHA=sha(b),bytes=len(b));files.append(q);save("native-files.json",files)
 assert [x["type"] for x in rows]==["input","change"] and all(x["trusted"]!=synthetic and x["target"]==id and x["writes"]==w and x["codes"]==prior and len(x["files"])==1 and x["files"][0]["name"]==path.name and x["files"][0]["size"]==len(b) and x["files"][0]["sha256"]==sha(b) and x["files"][0]["error"] is None for x in rows),q
 if kind!="gds":assert all(x["files"][0]["type"]=="application/json" for x in rows)
 if answer is not None:decide(p,answer)
def watch_replace(p,expected):
 p.evaluate("""([k,expected])=>{const raf=window.requestAnimationFrame,set=Storage.prototype.setItem,event=document.querySelector('#event'),button=document.querySelector('#replacement-confirm');const q={orderedRequests:0,orderedCallbacks:0,writes:0,confirm:null,immediate:null};window.qaReplace=q;q.read=()=>{const raw=localStorage.getItem(k);return {codes:raw===null?null:Array.from({length:raw.length},(_,i)=>raw.charCodeAt(i)),snapshot:maskInspection.snapshot(),metrics:maskInspection.metrics(),busy:maskInspection.busy(),writable:maskInspection.writable(),focus:document.activeElement===event,actualLost:document.querySelector('#instrument').getContext('webgl2').isContextLost(),at:performance.now()}};q.before=q.read();window.requestAnimationFrame=function(cb){if(cb.name!=='orderedTick')return raf.call(window,cb);q.orderedRequests++;return raf.call(window,t=>{q.orderedCallbacks++;cb(t)})};Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)q.writes++;return set.call(this,x,v)};button.addEventListener('click',e=>{q.confirm={trusted:e.isTrusted,target:e.target===button,detail:e.detail,open:document.querySelector('#replacement-consent').open}},{capture:true,once:true});const observer=new MutationObserver(()=>{if(q.immediate===null&&event.textContent.includes(expected))q.immediate=q.read()});observer.observe(event,{childList:true,characterData:true,subtree:true});q.finish=()=>new Promise(resolve=>raf.call(window,t=>{const observed=q.read();observed.rafTime=t;observer.disconnect();window.requestAnimationFrame=raf;Storage.prototype.setItem=set;resolve({before:q.before,immediate:q.immediate,observed,confirm:q.confirm,writes:q.writes,orderedRequests:q.orderedRequests,orderedCallbacks:q.orderedCallbacks,restored:window.requestAnimationFrame===raf&&Storage.prototype.setItem===set})}))}""",[key,expected])
def replacement(p,n,prior,current,keyboard=False,damaged=False):
 p.wait_for_function("qaReplace.immediate!==null",timeout=30000);r=p.evaluate("qaReplace.finish()");r["case"]=n
 for phase in ("before","immediate","observed"):
  q=r[phase];codes=q.pop("codes");d=None if codes is None else b"".join(c.to_bytes(2,"little") for c in codes);bad=damaged and phase=="before";b=d if bad or d is None else d.decode("utf-16le","surrogatepass").encode();f=n+"-"+phase+(".utf16le.bin" if bad else ".json")
  if b is not None:(out/f).write_bytes(b)
  q.update(rawFile=f if b is not None else None,rawSHA=sha(b) if b is not None else None,rawBytes=len(b) if b is not None else None)
 replacements.append(r);save("replacements.json",replacements);a,b,c=r["before"],r["immediate"],r["observed"]
 assert r["confirm"]["trusted"] and r["confirm"]["target"] and r["confirm"]["open"] and (r["confirm"]["detail"]==0 if keyboard else r["confirm"]["detail"]>=1) and r["orderedRequests"]==r["orderedCallbacks"]==0 and r["writes"]==1 and r["restored"]
 assert (a["rawFile"] is None if prior is None else (out/a["rawFile"]).read_bytes()==prior) and (out/b["rawFile"]).read_bytes()==(out/c["rawFile"]).read_bytes()==current.encode()
 assert b["snapshot"]==c["snapshot"]==json.loads(current) and b["metrics"]["controls"]==c["metrics"]["controls"] and b["metrics"]["screenUUID"]==c["metrics"]["screenUUID"] and b["at"]<c["at"] and all(not z["busy"] and z["writable"] and z["focus"] and not z["actualLost"] for z in (b,c))
 if damaged:assert a["snapshot"] is None and a["metrics"]["sourceRoot"] is None
 else:assert a["metrics"]["sourceRoot"]==b["metrics"]["sourceRoot"] and a["metrics"]["screenUUID"]==b["metrics"]["screenUUID"] and a["metrics"]["controls"]==b["metrics"]["controls"]
 step("actual canonical replacement "+n,receipt=r)
def check_fixture(p,n):
 v=fixtures[n]["raw"];assert raw(p)==v and snapshot(p)==json.loads(v);return v
def unknown(p,damaged=False,held=False):
 assert snapshot(p) is None and not p.evaluate("maskInspection.writable()") and p.evaluate("maskInspection.canExport()")==damaged
 assert p.evaluate("maskInspection.project('CRT_GLASS')===null&&maskInspection.lastHit()===null&&maskInspection.lastInput()===null&&maskInspection.receipt()===null&&maskInspection.frames()===null&&maskInspection.report()===null&&maskInspection.map()===null")
 g=metric_data(p);assert not g["known"] and g["sourceRoot"] is None and g["screenUUID"] is None and g["controls"] is None and not g["checked"] and g["layer"] is None and not g["scaleVisible"]
 assert "Unknown" in p.locator("#layout-id").inner_text() and "No durable" in p.locator("#outcome").inner_text() and p.locator("#rectangles tr").count()==0 and p.locator("#shape option").count()==0 and p.locator("#journal li").count()==0
 assert p.evaluate("()=>[...document.querySelectorAll('#net,#shape-id,#x0,#y0,#x1,#y1')].every(e=>e.value==='')")
 assert p.locator("#instrument").is_visible()!=held and p.locator("#graphics-held").is_visible()==held
 assert p.evaluate("[qaDraw.native,qaDraw.crt].every(f=>f.texts.some(x=>x.text==='NO RECOVERED LAYOUT')&&!f.texts.some(x=>x.text==='P1'||x.text.startsWith('CHECK / ')))")
def probe(p):return p.evaluate("k=>navigator.locks.request(k,{ifAvailable:true,mode:'exclusive'},l=>!!l)",key)
def lease_free(p):p.wait_for_function("async k=>!(await navigator.locks.query()).held.some(l=>l.name===k)",arg=key)
def loss(p):
 p.evaluate("()=>{window.qaGL=[];const c=document.querySelector('#instrument');for(const type of ['webglcontextlost','webglcontextrestored'])c.addEventListener(type,e=>qaGL.push({type,trusted:e.isTrusted,lost:c.getContext('webgl2').isContextLost()}));window.qaLoss=c.getContext('webgl2').getExtension('WEBGL_lose_context');qaLoss.loseContext()}");p.wait_for_function("!maskInspection.writable()&&document.querySelector('#instrument').getContext('webgl2').isContextLost()")
def restore(p,known=True):
 p.evaluate("qaLoss.restoreContext()");p.wait_for_function("!document.querySelector('#instrument').getContext('webgl2').isContextLost()&&document.querySelector('#instrument').dataset.unrecoveredGraphics==='clear'"+("&&maskInspection.writable()" if known else "&&maskInspection.snapshot()===null"),timeout=30000);ev=p.evaluate("qaGL");assert ev==[dict(type="webglcontextlost",trusted=True,lost=True),dict(type="webglcontextrestored",trusted=True,lost=False)];return ev
def refusal(p,s,needle,n):
 old=raw(p);w=writes(p);click(p,s);message(p,needle);assert raw(p)==old and writes(p)==w;step("actual refusal "+n,sha=hs(old),writes=0)
try:
 with sync_playwright() as pw:
  flags=["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"];browser=pw.chromium.launch(executable_path=args.chrome,headless=False,args=flags);bcdp=browser.new_browser_cdp_session();step("actual browser",version=browser.version,flags=flags,headless=False)
  ctx=browser.new_context(viewport={"width":1440,"height":1080},device_scale_factor=1,color_scheme="dark",accept_downloads=True);p=ctx.new_page();init(p,"operator");writes_init(p);g=metric_data(p);assert p.evaluate("maskInspection.writable()") and raw(p) is None and g["sourceTriangles"]==13662 and g["glassUUID"] and g["screenUUID"] and "WebGL 2" in g["webgl"] and "SwiftShader" in g["renderer"] and snapshot(p)==json.loads(fixtures["initial"]["raw"]);assert p.locator("#archived-checks tr").count()==2;step("actual verified original console startup",gpu=bcdp.send("SystemInfo.getInfo")["gpu"],metrics=g);viewport(p,"overview-dark")
  for n in ("overall","front","rear","side","plan","installation"):pose(p,n);metric(p,n,"metric-"+n)
  for th in ("dark","light"):theme(p,th);pose(p,"keys");metric(p,"keys","keys-"+th)
  theme(p,"light");viewport(p,"overview-light");p.set_viewport_size({"width":390,"height":844});pose(p,"overall");viewport(p,"mobile-light");theme(p,"dark");viewport(p,"mobile-dark");p.set_viewport_size({"width":1440,"height":1080});wait(p);pose(p,"keys")
  source_click(p,"LAYER_PADS",["layer","pads"],True,True,True);assert not state(p)["layer"]["pads"];record(p,"pads-hidden");hidden_layer(p,"pads-hidden-native")
  zoom_keys(p);source_click(p,"LAYER_PADS_legend",["layer","pads"],True,True);assert state(p)["layer"]["pads"];record(p,"pads-shown")
  pose(p,"keys");source_click(p,"LAYER_TRACES",["layer","traces"],True,True);assert not state(p)["layer"]["traces"];record(p,"route-hidden");hidden_layer(p,"route-hidden-native");export_gds(p,"hidden-route","intact")
  zoom_keys(p);source_click(p,"LAYER_TRACES_legend",["layer","traces"],True,True);assert state(p)["layer"]["traces"];record(p,"route-shown")
  pose(p,"keys");source_click(p,"RUN_CHECK",["check",None],True,True,False,True);assert report(p)==json.loads((Path(args.public)/"equipment/01-01/example-report.json").read_bytes());record(p,"intact-checked")
  pose(p,"crt");source_click(p,"CRT_GLASS",["inspect","Original CRT glass; live authored DBU map, not vendor software"],False);assert "CRT_GLASS" in p.locator("#source-hit").inner_text()
  intact=export_gds(p,"intact","intact");export_report(p,"intact");case_views(p,"connected","CHECK / CONNECTED","Connected · no findings in the restricted original evaluator")
  for id,f,old in [("#archive-intact","original-example-intact.gds","example-intact.gds"),("#archive-open","original-example-open.gds","example-open.gds"),("#archive-report","original-example-report.json","example-report.json")]:
   assert download(p,id,f)==f and (out/f).read_bytes()==(Path(args.public)/"equipment/01-01"/old).read_bytes()
  step("actual immutable archived source downloads exact")
  click(p,"#bridge");assert state(p)["layout"]["revision"]==1 and report(p) is None and p.locator("#export-report").is_disabled();zoom_keys(p);source_click(p,"RUN_CHECK_legend",["check",None],True,True);r=report(p);assert not r["connected"] and r["spacingDbu"]==40000 and r["spacingUm"]==40 and r["findings"][0].startswith("OPEN");record(p,"open-checked");opengds=export_gds(p,"opened","open");export_report(p,"opened");case_views(p,"open","CHECK / SEPARATED · OPEN","Separated · Findings: OPEN")
  # Actual bare binary reimport, exact original open bytes, new independent R0.
  old=raw(p);w=writes(p);upload(p,opengds,"gds",False);assert raw(p)==old and writes(p)==w;upload(p,opengds,"gds","escape");assert raw(p)==old and writes(p)==w;step("actual bare GDS cancel and Escape preserve exact current record")
  upload(p,opengds,"gds");watch_replace(p,"Bare GDSII restored");decide(p,"keyboard");message(p,"Bare GDSII restored");v=check_fixture(p,"bare-open");replacement(p,"bare-open-native",old.encode(),v,keyboard=True);record(p,"bare-open-native","bare-open");assert state(p)["origin"]["fileHex"]==(out/opengds).read_bytes().hex()
  rectangle(p,"T3","N1",[-1000,-1000,1000,1000],True);click(p,"#check");assert report(p)["connected"];record(p,"added-checked","new-route-checked");customgds=export_gds(p,"added-route");assert p.locator("#bridge").is_disabled();export_report(p,"added-route")
  remove(p,"T3");click(p,"#check");assert not report(p)["connected"];record(p,"removed-route")
  upload(p,customgds,"gds");old=raw(p);watch_replace(p,"Bare GDSII restored");decide(p,True);message(p,"Bare GDSII restored");actual=raw(p);replacement(p,"bare-custom-native",old.encode(),actual);assert state(p)["layout"]["revision"]==0 and state(p)["origin"]["fileHex"]==(out/customgds).read_bytes().hex() and len(state(p)["layout"]["traces"])==3;record(p,"bare-custom")
  upload(p,intact,"gds",True);message(p,"Bare GDSII restored");assert state(p)["layout"]["revision"]==0;record(p,"bare-intact")
  remove(p,"T1");rectangle(p,"P2","N2",[16000,-4000,24000,4000]);click(p,"#check");r=report(p);assert not r["connected"] and r["findings"]==[] and r["spacingDbu"]==40000;record(p,"deliberate-separation");export_gds(p,"separated");export_report(p,"separated");case_views(p,"separated","CHECK / SEPARATED","Separated · no findings in the restricted original evaluator")
  old=raw(p);p.locator("#new-btn").click();wait_consent(p);watch_replace(p,"New original witness");decide(p,True);message(p,"New original witness");v=check_fixture(p,"initial");replacement(p,"new-original",old.encode(),v);record(p,"new-original","initial")
  rectangle(p,"T1","N1",[-16500,0,16500,500]);click(p,"#check");r=report(p);assert r["connected"] and len(r["findings"])==1 and r["findings"][0].startswith("WIDTH");record(p,"width-checked");export_gds(p,"width");export_report(p,"width");case_views(p,"width","CHECK / CONNECTED · WIDTH","Connected · Findings: WIDTH")
  rectangle(p,"P2","N2",[16000,-4000,24000,4000]);click(p,"#check");assert any(x.startswith("SHORT") for x in report(p)["findings"]);record(p,"short-checked-custom");export_gds(p,"short-width")
  choose(p,"#shape","P2");type_field(p,"#x0","16000.5");refusal(p,"#apply-shape","integer","fractional DBU");assert p.locator("#x0").input_value()=="16000.5"
  upload(p,"fixture-diagonal-checked.json",answer=True);message(p,"Session restored");check_fixture(p,"diagonal-checked");record(p,"diagonal","diagonal-checked");export_gds(p,"diagonal")
  # Actual synthetic file buffer deliberately negative; exact trusted local
  # file path tested above and below. No inferred native trust.
  old=raw(p);w=writes(p);(out/"synthetic-intact.gds").write_bytes((out/intact).read_bytes());upload(p,"synthetic-intact.gds","gds",synthetic=True);assert not p.locator("#replacement-consent").is_visible() and raw(p)==old and writes(p)==w;step("actual synthetic file input refused",sha=hs(old),writes=0)
  # Deliberately deferred native binary read; current exact raw mutation
  # invalidates the pre-await token, no replacement dialog or write.
  p.evaluate("""()=>{const orig=File.prototype.arrayBuffer,own=Object.hasOwn(File.prototype,'arrayBuffer');File.prototype.arrayBuffer=function(){const f=this;return new Promise((resolve,reject)=>{window.qaReleaseFile=()=>{if(own)File.prototype.arrayBuffer=orig;else delete File.prototype.arrayBuffer;orig.call(f).then(resolve,reject);return File.prototype.arrayBuffer===orig}})}}""")
  upload(p,intact,"gds");p.wait_for_function("typeof qaReleaseFile==='function'");old=raw(p);click(p,'[data-layer="outline"]');changed=raw(p);w=writes(p);assert changed!=old and p.evaluate("qaReleaseFile()") is True;message(p,"Import refused");assert raw(p)==changed and writes(p)==w and not p.locator("#replacement-consent").is_visible();record(p,"stale-binary");step("actual stale deferred native binary read refused",sha=hs(changed),writes=0)
  upload(p,"fixture-cap.json");old=raw(p);watch_replace(p,"Session restored");decide(p,True);message(p,"Session restored");v=check_fixture(p,"cap");replacement(p,"cap-import",old.encode(),v);refusal(p,'[data-layer="pads"]',"Journal full","journal cap");record(p,"cap","cap");assert download(p,"#export","cap-export.json")=="mask-session.json" and (out/"cap-export.json").read_bytes()==v.encode();shot(p,"cap")
  old=raw(p);p.reload();wait(p);assert raw(p)==old and snapshot(p)==json.loads(old);writes_init(p);record(p,"reload-cap","cap");step("actual exact fresh record reload")
  # Genuine native context/lease round trip, synthetic events inert.
  sid=metric_data(p)["sourceRoot"];synth=p.evaluate("""()=>{const c=document.querySelector('#instrument'),gl=c.getContext('webgl2'),a=[];for(const type of ['webglcontextrestored','webglcontextlost','webglcontextrestored']){const e=new WebGLContextEvent(type,{cancelable:true});a.push({type,trusted:e.isTrusted,dispatch:c.dispatchEvent(e),lost:gl.isContextLost(),writable:maskInspection.writable()})}return a}""");assert all(not x["trusted"] and x["dispatch"] and not x["lost"] and x["writable"] for x in synth) and raw(p)==old
  peer=ctx.new_page();init(peer,"lease-peer");assert not peer.evaluate("maskInspection.writable()") and not probe(peer);loss(p);lease_free(peer);assert probe(peer) and not p.locator("#instrument").is_visible();ev=restore(p);assert not probe(peer) and raw(p)==old and metric_data(p)["sourceRoot"]==sid and writes(p)==0;peer.close();contexts.append(dict(case="native-synthetic",native=ev,synthetic=synth,sha=hs(old),writes=0));shot(p,"context-restored");step("actual native lease release and reacquire, synthetic context ignored");ctx.close()
  # Exact malformed-only UTF-16 code unit receipt, native repair.
  fc=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);bad=fc.new_page();init(bad,"forensic")
  codes=bad.evaluate("(k)=>{const s='not JSON '+String.fromCharCode(0xd800,0,0xdc00,13,10);localStorage.setItem(k,s);return Array.from({length:s.length},(_,i)=>s.charCodeAt(i))}",key);bad.reload();wait(bad);writes_init(bad);unknown(bad,True);assert bad.evaluate("maskInspection.canRepair()");shot(bad,"damaged")
  damaged=b"".join(c.to_bytes(2,"little") for c in codes);assert download(bad,"#export","damaged.utf16le.bin")=="mask-damaged.utf16le.bin" and (out/"damaged.utf16le.bin").read_bytes()==damaged
  tampered=json.loads(fixtures["checked"]["raw"]);tampered["state"]["layout"]["pads"][0]["bounds"][0]-=1;(out/"tampered.json").write_text(json.dumps(tampered,separators=(",",":")))
  upload(bad,"tampered.json","repair");message(bad,"Repair refused");assert writes(bad)==0;upload(bad,"fixture-checked.json","repair",False);assert writes(bad)==0
  upload(bad,"fixture-checked.json","repair");watch_replace(bad,"Damaged record repaired");decide(bad,True);message(bad,"Damaged record repaired");v=check_fixture(bad,"checked");replacement(bad,"repair-current",damaged,v,damaged=True);record(bad,"repair-current","checked");shot(bad,"repaired");fc.close()
  # A malformed but geometrically parseable wrong property record must be
  # rejected on real native GDS file path, with exact current saved bytes.
  malformed=bytearray((out/intact).read_bytes());off=0
  while off<len(malformed):
   n=int.from_bytes(malformed[off:off+2],"big")
   if malformed[off+2]==43:malformed[off+4:off+6]=b"\x00\x02";break
   off+=n
  (out/"wrong-property.gds").write_bytes(malformed)
  mc=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);mp=mc.new_page();init(mp,"malformed-GDS");writes_init(mp);upload(mp,"fixture-checked.json",answer=True);message(mp,"Session restored");old=check_fixture(mp,"checked");w=writes(mp);upload(mp,"wrong-property.gds","gds");message(mp,"property 1");assert raw(mp)==old and writes(mp)==w and not mp.locator("#replacement-consent").is_visible();step("actual malformed GDS property 2 rejected",rawSHA=hs(old),writes=0);mc.close()
  denctx=browser.new_context(viewport={"width":1100,"height":900});denctx.add_init_script("""(()=>{if(location.origin!==ORIGIN)return;const key=KEY,g=Storage.prototype.getItem,s=Storage.prototype.setItem;if(!sessionStorage.getItem('qa-seeded')){s.call(localStorage,key,PRIOR);sessionStorage.setItem('qa-seeded','yes')}if(sessionStorage.getItem('qa-release'))return;window.qaDenied={read:()=>g.call(localStorage,key),writes:0};Storage.prototype.getItem=function(k){if(this===localStorage&&k===key)throw new DOMException('Injected read denial','SecurityError');return g.call(this,k)};Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===key)qaDenied.writes++;return s.call(this,k,v)}})()""".replace("ORIGIN",json.dumps(base)).replace("KEY",json.dumps(key)).replace("PRIOR",json.dumps(fixtures["checked"]["raw"])))
  den=denctx.new_page();init(den,"denied");unknown(den);assert den.evaluate("qaDenied.read()")==fixtures["checked"]["raw"] and den.evaluate("qaDenied.writes") ==0 and not den.evaluate("maskInspection.canRepair()");shot(den,"initial-denied");den.evaluate("sessionStorage.setItem('qa-release','yes')");den.reload();wait(den);check_fixture(den,"checked");record(den,"denied-fresh","checked");step("actual denied storage read no fake design, fresh exact visible source");denctx.close()
  casctx=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);cas=casctx.new_page();init(cas,"cas");writes_init(cas);upload(cas,"fixture-checked.json",answer=True);message(cas,"Session restored");old=check_fixture(cas,"checked")
  cas.evaluate("""k=>{const g=Storage.prototype.getItem,s=Storage.prototype.setItem;window.qaPrior=()=>g.call(localStorage,k);window.qaCASWrites=0;window.qaRestore=()=>{Storage.prototype.getItem=g;Storage.prototype.setItem=s;return Storage.prototype.getItem===g&&Storage.prototype.setItem===s};Storage.prototype.getItem=function(x){if(this===localStorage&&x===k)throw new DOMException('Injected CAS denial','SecurityError');return g.call(this,x)};Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)qaCASWrites++;return s.call(this,x,v)}}""",key)
  click(cas,'[data-layer="pads"]');unknown(cas);assert cas.evaluate("qaPrior()")==old and cas.evaluate("qaCASWrites===0") and cas.evaluate("qaRestore()") is True and raw(cas)==old;shot(cas,"active-denied");cas.reload();wait(cas);check_fixture(cas,"checked");record(cas,"cas-fresh","checked");writes_init(cas)
  cas.evaluate("""k=>{const s=Storage.prototype.setItem;window.qaQuota=0;window.qaRestoreSet=()=>{Storage.prototype.setItem=s;return Storage.prototype.setItem===s};Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k){qaQuota++;throw new DOMException('Injected quota','QuotaExceededError')}return s.call(this,x,v)}}""",key)
  click(cas,'[data-layer="pads"]');unknown(cas);assert raw(cas)==old and cas.evaluate("qaQuota===1") and cas.evaluate("qaRestoreSet()") is True;shot(cas,"quota");cas.reload();wait(cas);check_fixture(cas,"checked");record(cas,"quota-fresh","checked");step("actual active denial and quota preserve exact prior raw and restore methods");casctx.close()
  combo=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);cp=combo.new_page();init(cp,"clear-writer");writes_init(cp);upload(cp,"fixture-checked.json",answer=True);message(cp,"Session restored");old=check_fixture(cp,"checked");peer0=combo.new_page();init(peer0,"clear-peer");w=writes(cp)
  cp.evaluate("""()=>{window.qaStorage=[];addEventListener('storage',e=>qaStorage.push({key:e.key,trusted:e.isTrusted,local:e.storageArea===localStorage,session:e.storageArea===sessionStorage}))}""");cp.evaluate("k=>dispatchEvent(new StorageEvent('storage',{key:k,storageArea:localStorage}))",key);check_fixture(cp,"checked")
  cp.evaluate("()=>{const f=document.createElement('iframe');f.srcdoc='<html></html>';f.id='qa-frame';document.body.append(f)}");cp.wait_for_function("document.querySelector('#qa-frame').contentDocument.readyState==='complete'");cp.evaluate("k=>document.querySelector('#qa-frame').contentWindow.sessionStorage.setItem(k,'noise')",key);cp.wait_for_function("qaStorage.some(e=>e.trusted&&e.session&&!e.local)");check_fixture(cp,"checked");step("actual synthetic and unrelated session storage events inert")
  loss(cp);lease_free(peer0);assert probe(peer0);peer0.evaluate("localStorage.clear()");cp.wait_for_function("maskInspection.snapshot()===null&&qaStorage.some(e=>e.key===null&&e.trusted&&e.local)");unknown(cp,held=True);assert raw(cp) is None and raw(peer0) is None and writes(cp)==w;shot(cp,"clear-lost");ev=restore(cp,False);unknown(cp);assert raw(cp) is None and writes(cp)==w;shot(cp,"clear-neutral");contexts.append(dict(case="clear",native=ev,storage=cp.evaluate("qaStorage"),sha=hs(old),writes=0));cp.reload();wait(cp);assert raw(cp) is None and cp.evaluate("maskInspection.writable()");writes_init(cp);upload(cp,"fixture-checked.json",answer=True);message(cp,"Session restored");check_fixture(cp,"checked");record(cp,"clear-fresh","checked");step("actual peer clear while lost neutralizes prior design, explicit reload");combo.close()
  pc=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);writer=pc.new_page();init(writer,"consent-writer");writes_init(writer);upload(writer,"fixture-checked.json",answer=True);message(writer,"Session restored");old=check_fixture(writer,"checked");peerp=pc.new_page();init(peerp,"consent-peer")
  def observe(phase):
   q={"phase":phase}
   for who,page in (("writer",writer),("peer",peerp)):
    v=raw(page);f="peer-"+phase+"-"+who+".json";(out/f).write_bytes(v.encode());e=snapshot(page);q[who]=dict(rawFile=f,sha=hs(v),writable=page.evaluate("maskInspection.writable()"),canExport=page.evaluate("maskInspection.canExport()"),layout=e["state"]["layout"]["sampleId"] if e else None,dialog=page.evaluate("document.querySelector('#replacement-consent').open"))
   peers.append(q);save("peers.json",peers);return q
  try:
   before=observe("before");assert before["writer"]["writable"] and not before["peer"]["writable"];upload(writer,"fixture-open-checked.json");wait_consent(writer);w=writes(writer)
   altered=fixtures["short-checked"]["raw"];echo=peerp.evaluate("([k,v])=>{localStorage.setItem(k,v);return localStorage.getItem(k)}",[key,altered]);(out/"peer-immediate-echo.json").write_bytes(echo.encode());seen=observe("peer-readback");assert echo==altered and seen["peer"]["sha"]==hs(altered);writer.wait_for_function("document.querySelector('#replacement-consent').open&&!maskInspection.writable()&&maskInspection.snapshot()===null");before_yes=observe("before-affirmative");assert not before_yes["writer"]["canExport"] and before_yes["writer"]["sha"]==before_yes["peer"]["sha"]==hs(altered);shot(writer,"peer-before")
   writer.evaluate("()=>{window.qaAffirm=null;document.querySelector('#replacement-confirm').addEventListener('click',e=>qaAffirm={trusted:e.isTrusted,target:e.target.id,open:document.querySelector('#replacement-consent').open},{capture:true,once:true})}");writer.locator("#replacement-confirm").click();writer.locator("#replacement-consent").wait_for(state="hidden");unknown(writer);assert writer.evaluate("qaAffirm")=={"trusted":True,"target":"replacement-confirm","open":True} and raw(writer)==raw(peerp)==altered and writes(writer)==w;observe("after-refusal");shot(writer,"peer-after");step("actual peer drift observed before real affirmative, zero own writes")
  finally:observe("terminal")
  pc.close()
  dc=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);drifter=dc.new_page();drifter.add_init_script("""(()=>{window.qaHeld=[];window.addEventListener('storage',e=>{if(e.isTrusted&&e.key==='bts.instrument.01-01.current.v1'&&e.storageArea===localStorage){qaHeld.push({trusted:e.isTrusted,old:e.oldValue,new:e.newValue});e.stopImmediatePropagation()}},true)})()""")
  init(drifter,"gl-drift-writer");writes_init(drifter);upload(drifter,"fixture-checked.json",answer=True);message(drifter,"Session restored");old=check_fixture(drifter,"checked");peerD=dc.new_page();init(peerD,"gl-drift-peer");w=writes(drifter);loss(drifter);lease_free(peerD);assert probe(peerD)
  altered=fixtures["open-checked"]["raw"];echo=peerD.evaluate("([k,v])=>{localStorage.setItem(k,v);return localStorage.getItem(k)}",[key,altered]);drifter.wait_for_function("qaHeld.length===1");assert echo==altered and raw(drifter)==raw(peerD)==altered and drifter.evaluate("qaHeld[0]")=={"trusted":True,"old":old,"new":altered};(out/"gl-peer-exact.json").write_bytes(echo.encode())
  obs=drifter.evaluate("""()=>{const c=document.querySelector('#instrument'),before={lost:c.getContext('webgl2').isContextLost(),label:document.querySelector('#layout-id').textContent};const metrics=maskInspection.metrics();return {before,metrics,snapshot:maskInspection.snapshot(),receipt:maskInspection.receipt(),frames:maskInspection.frames(),report:maskInspection.report(),map:maskInspection.map(),hit:maskInspection.lastHit(),input:maskInspection.lastInput(),project:maskInspection.project('CRT_GLASS'),canExport:maskInspection.canExport(),canImport:maskInspection.canImport(),canRepair:maskInspection.canRepair(),writable:maskInspection.writable(),busy:maskInspection.busy(),corrupt:maskInspection.corrupt(),after:{lost:c.getContext('webgl2').isContextLost(),graphics:c.dataset.unrecoveredGraphics,label:document.querySelector('#layout-id').textContent,event:document.querySelector('#event').textContent,writes:qaWrites}}}""");save("gl-drift-pre-restore.json",obs)
  assert obs["before"]=={"lost":True,"label":"RECT_PAIR"} and obs["after"]=={"lost":True,"graphics":"held","label":"Unknown saved state","event":"Current saved state unavailable; no recovered layout. Reload required.","writes":w} and all(obs[x] is None for x in ("snapshot","receipt","frames","report","map","hit","input","project")) and not any(obs[x] for x in ("canExport","canImport","canRepair","writable","busy","corrupt")) and obs["metrics"]["sourceRoot"] is None and obs["metrics"]["controls"] is None
  unknown(drifter,held=True);assert raw(drifter)==raw(peerD)==altered and writes(drifter)==w and probe(peerD);shot(drifter,"gl-drift-held");ev=restore(drifter,False);unknown(drifter);assert raw(drifter)==raw(peerD)==altered and writes(drifter)==w;shot(drifter,"gl-drift-neutral");drifter.reload();wait(drifter);check_fixture(drifter,"open-checked");record(drifter,"gl-drift-fresh","open-checked");shot(drifter,"gl-drift-fresh");contexts.append(dict(case="held-notification",native=ev,priorSHA=hs(old),peerSHA=hs(echo),unknownBeforeRestore=obs,writes=0));step("actual peer drift detected by live getter before restoration with notification held");dc.close()
  # Exact verified original bytes execute once; poisoned first response inert.
  goodctx=browser.new_context(viewport={"width":1100,"height":900});good=goodctx.new_page();calls=[];exact=(Path(args.public)/"equipment/01-01/layout.mjs").read_bytes();solver=url+"layout.mjs"
  def poison_second(route):
   calls.append(route.request.url)
   route.fulfill(status=200,content_type="text/javascript",body=exact if len(calls)==1 else b"throw Error('Unexpected second source response');")
  good.route(solver,poison_second);init(good,"verified-original-once");writes_init(good);click(good,"#check");check_fixture(good,"checked");record(good,"verified-Blob","checked");assert calls==[solver];goodctx.close()
  poisonctx=browser.new_context(viewport={"width":1100,"height":900});poison=poisonctx.new_page();pcalls=[]
  def poison_first(route):pcalls.append(route.request.url);route.fulfill(status=200,content_type="text/javascript",body=b"throw Error('Unverified poison');")
  poison.route(solver,poison_first);init(poison,"poison-first",False);poison.wait_for_function("document.querySelector('#authority').textContent.includes('Source digest mismatch')");assert pcalls==[solver] and poison.evaluate("window.maskInspection===undefined") and raw(poison) is None and poison.locator("#check").is_disabled() and not poison.locator("#instrument").is_visible();shot(poison,"poison-first");step("actual exact verified Blob original, first poison failclosed",sourceSHA=sha(exact),goodRequests=calls,poisonRequests=pcalls);poisonctx.close()
  assert not errors and not dialogs and all(x.startswith(base) or x.startswith("blob:"+base) or x.startswith("data:") for x in requests),(errors,dialogs,requests)
  result=dict(passQA=True,scope="Raw standalone original dry restricted GDS witness, not full CAD, vendor software, production fabrication, electrical measurement, native Palace or XR",events=len(events),screens=len(screens),crops=len(crops),metrics=len(metrics_rows),pointers=len(pointers),motions=len(motions),nativeFiles=len(files),replacements=len(replacements),maps=len(maps),gdsExports=len(gds_exports),rawRows=len(raw_rows),errors=errors,dialogs=dialogs,consoleTypes=sorted(set(x["type"] for x in console)),consoleCount=len(console),browser=browser.version,flags=flags)
  assert (len(events),len(screens),len(crops),len(metrics_rows),len(pointers),len(motions),len(files),len(replacements),len(maps),len(gds_exports),len(raw_rows),len(contexts))==(87,54,16,16,7,6,20,5,16,8,34,3),result
  save("summary.json",result);print("PASS",json.dumps(result),flush=True);browser.close()
except BaseException as exc:
 save("failure.json",dict(error=str(exc),traceback=traceback.format_exc(),events=len(events),screens=len(screens),pointers=len(pointers),motions=len(motions),rawRows=len(raw_rows)));raise
finally:
 for n,o in [("events.json",events),("screens.json",screens),("crops.json",crops),("metrics.json",metrics_rows),("pointers.json",pointers),("motions.json",motions),("native-files.json",files),("replacements.json",replacements),("browser-raw-rows.json",raw_rows),("context.json",contexts),("startup.json",startup),("peers.json",peers),("layouts.json",layouts),("maps.json",maps),("gds-exports.json",gds_exports),("console.json",console),("requests.json",requests),("errors.json",errors),("dialogs.json",dialogs)]:save(n,o)
 srv.shutdown()
