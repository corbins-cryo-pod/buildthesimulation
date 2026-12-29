#!/usr/bin/env python3
"""Raw-public exact connector bench QA; no electrical, production or physical XR claim."""
import argparse,functools,hashlib,http.server,json,pathlib,threading,math,time,struct,urllib.request
from playwright.sync_api import sync_playwright
from PIL import Image
KEY="bts.instrument.16-13.current.v1";PATH="/equipment-prototypes/16-13/current/"
KNOWN_EDGE="8fa0460b25ad6e9ba02f5e9f9d84bcc5d7ac52d8823ce3eeff47a464abdab204";KNOWN_WAVE="a4742518be0df623bc5efed8c7eacfec48d938e3f498029c20c96a40b0c50184"
GROUPS={"broad":{"whole":.43,"front":.37,"rear":.37,"side":.38,"top":.40},"macros":{"source":.096,"receiver":.081,"jacks":.207,"path":.19},"dark":{"whole":.43}}
CASES=["normal-source","normal-pulse","broad","macros","dark","narrow","authority-valid","authority-corrupt","authority-raw-consent","authority-gl","integrity"]
FIELDS=["leaseHeld","unknownSaved","corrupt","canRepair","busy"]
BAD_UNITS=[65,0,55296,66,56320,13,10]
FAVICON_SHA="6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5"
GLB_SHA="52837de1a5a54762f489111b462994219d827283a03494910a4b9abb11c8c8ed"
STALE_GL=("object does not belong to this context","deletevertexarray")
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def pixel_sha(p):
 with Image.open(p) as im:return hashlib.sha256(im.convert("RGBA").tobytes()).hexdigest()
def audit(p):
 return p.evaluate("""()=>{const x=window.connectorInspection;let raw=null,rawUnits=null,readError=null;try{raw=localStorage.getItem('%s');if(raw!==null){rawUnits=Array.from({length:raw.length},(_,i)=>raw.charCodeAt(i));if(rawUnits.some(n=>n>=0xd800&&n<=0xdfff))raw=null}}catch(e){readError=e.message}return {snapshot:x?.snapshot()??null,checkpoint:x?.checkpoint()??null,scene:x?.scene()??null,metrics:x?.metrics()??null,diagnostic:x?.diagnostic()??null,knownArchive:x?.knownArchive()??null,writable:x?.writable()??false,lease:x?.leaseHeld()??false,unknown:x?.unknownSaved()??null,corrupt:x?.corrupt()??false,canRepair:x?.canRepair()??false,busy:x?.busy()??false,lastFrame:x?.lastFrame()??null,lastInput:x?.lastInput()??null,status:document.querySelector('#event').textContent,authority:document.querySelector('#authority').textContent,raw,rawUnits,readError,scroll:[scrollX,scrollY],viewport:[innerWidth,innerHeight],canvasVisibility:getComputedStyle(document.querySelector('#instrument')).visibility,exportDisabled:document.querySelector('#export').disabled,outputDisabled:['export-edge','export-wave','export-result','export-known-edge','export-known-wave'].every(n=>document.getElementById(n).disabled),curveChildren:document.querySelector('#curve').children.length,routeChildren:document.querySelector('#route-table').children.length,leadState:document.querySelector('#lead-state').textContent,repairHidden:document.querySelector('#repair-btn').hidden}}"""%KEY)
def ready(p,writer=True):
 p.wait_for_function("w=>window.connectorInspection&&(!w||connectorInspection.writable())",arg=writer,timeout=30000);return audit(p)
def same(a,b):assert a["raw"]==b["raw"] and a["snapshot"]==b["snapshot"]
def one(a,b,t):
 x=a["snapshot"]["journal"];y=b["snapshot"]["journal"];assert y[:-1]==x and len(y)==len(x)+1 and y[-1]["type"]==t and y[-1]["seq"]==len(y);assert json.loads(b["raw"])==b["snapshot"]
def arm(p,sel,events):
 p.evaluate("""([sel,types])=>{if(window.qaInput)throw Error('input observer exists');const el=document.querySelector(sel),records=[],controller=new AbortController();if(!el)throw Error(sel);for(const type of types)el.addEventListener(type,e=>records.push({type:e.type,trusted:e.isTrusted,target:e.target===el,primary:e.isPrimary??null,button:e.button??null,x:e.clientX??null,y:e.clientY??null,pointerType:e.pointerType??null}),{capture:true,passive:true,signal:controller.signal});window.qaInput={records,controller}}""",[sel,events])
def take(p):return p.evaluate("()=>{const q=window.qaInput;if(!q)return [];q.controller.abort();delete window.qaInput;return q.records}")
def button(p,sel,records,expect=None):
 row={"kind":"button","selector":sel,"before":audit(p)};records.append(row)
 try:
  loc=p.locator(sel);row["dom"]={"count":loc.count(),"visible":loc.is_visible(),"enabled":loc.is_enabled()};assert row["dom"]=={"count":1,"visible":True,"enabled":True},row["dom"];arm(p,sel,["click"]);loc.click()
 finally:row["events"]=take(p);row["after"]=audit(p)
 assert len(row["events"])==1 and row["events"][0]["trusted"] and row["events"][0]["target"],row
 if expect:one(row["before"],row["after"],expect)
 return row["after"]
def physical(p,target,want,records,expect=None,value=None,port=None):
 row={"kind":"source-ray","target":target,"want":want,"value":value,"port":port,"expectedEvent":expect,"before":audit(p)};records.append(row)
 try:
  p.locator("#instrument").scroll_into_view_if_needed();t=p.evaluate("n=>connectorInspection.project(n)",target);row["projection"]=t;assert t and all(-1<=v<=1 for v in t["ndc"])
  # Exactly one passive native-cast ray search before one genuine pointer action.
  # A floating projected source ray must already identify the requested original
  # part. Only a native coordinate seam warrants bounded local visible probes.
  q=p.evaluate("""([t,target,want,value,port])=>{const c=document.querySelector('#instrument'),probe=(x,y)=>{const inside=x>=0&&x<innerWidth&&y>=0&&y<innerHeight,owner={inside,canvas:inside&&document.elementFromPoint(x,y)===c};return {x,y,owner,hit:connectorInspection.firstHit(x,y)}},cast=(x,y)=>probe(Math.fround(x),Math.fround(y)),ok=q=>q.owner.inside&&q.owner.canvas&&q.hit?.source===true&&q.hit.name===target&&q.hit.action===want&&q.hit.value===value&&q.hit.port===port;const floating=probe(t.x,t.y),native=cast(t.x,t.y),out={floating,native,candidates:[],choice:null};if(!ok(floating))return out;if(ok(native)){out.choice={dx:0,dy:0,point:native,probes:[]};return out}const offsets=[];for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++)if(dx||dy)offsets.push([dx,dy]);offsets.sort((a,b)=>a[0]**2+a[1]**2-b[0]**2-b[1]**2||a[1]-b[1]||a[0]-b[0]);for(const [dx,dy] of offsets){const point=cast(t.x+dx,t.y+dy),q={dx,dy,point,probes:[]};out.candidates.push(q);if(!ok(point))continue;for(const oy of [-.35,0,.35])for(const ox of [-.35,0,.35])q.probes.push(cast(point.x+ox,point.y+oy));if(q.probes.every(ok)){out.choice=q;break}}return out}""",[t,target,want,value,port]);row["nativeRay"]=q;row["owner"]=q["floating"]["owner"];row["hit"]=q["floating"]["hit"]
  def valid(z):
   h=z["hit"];return z["owner"]=={"inside":True,"canvas":True} and h and h["source"] and h["name"]==target and h["action"]==want and h["value"]==value and h["port"]==port
  assert valid(q["floating"]) and q["choice"] and valid(q["choice"]["point"]),q
  chosen=q["choice"];h=chosen["point"]["hit"];x,y=chosen["point"]["x"],chosen["point"]["y"]
  if chosen["dx"] or chosen["dy"]:assert not valid(q["native"]) and len(chosen["probes"])==9 and all(valid(z) for z in chosen["probes"])
  else:assert valid(q["native"]) and not q["candidates"]
  arm(p,"#instrument",["pointerdown","pointerup"]);p.mouse.click(x,y)
 finally:row["events"]=take(p);row["after"]=audit(p)
 assert [e["type"] for e in row["events"]]==["pointerdown","pointerup"] and all(e["trusted"] and e["target"] and e["primary"] and e["button"]==0 and e["pointerType"]=="mouse" and e["x"]==x and e["y"]==y for e in row["events"])
 if expect:one(row["before"],row["after"],expect)
 else:same(row["before"],row["after"])
 last=row["after"]["lastInput"];assert last["trusted"] and last["origin"]=="mouse" and all(last["hit"][k]==h[k] for k in ("name","source","primitive","faceIndex","action","value","port"))
 return row["after"]
def source_sample_vertices(path):
 b=path.read_bytes();assert len(b)==410600 and hashlib.sha256(b).hexdigest()==GLB_SHA
 n,tag=struct.unpack_from("<II",b,12);assert tag==0x4e4f534a and struct.unpack_from("<III",b,0)==(0x46546c67,2,len(b))
 j=json.loads(b[20:20+n]);bn,bt=struct.unpack_from("<II",b,20+n);start=28+n;assert bt==0x004e4942 and start+bn==len(b)
 result={}
 for view,part in (("sma","display_sma"),("usb","display_usb")):
  i,node=next((i,z) for i,z in enumerate(j["nodes"]) if z["name"]==part);assert i in j["scenes"][j.get("scene",0)]["nodes"] and not any(k in node for k in ("matrix","scale","rotation","children"))
  pos=[];trans=node["translation"]
  for m in j["meshes"][node["mesh"]]["primitives"]:
   acc=j["accessors"][m["attributes"]["POSITION"]];v=j["bufferViews"][acc["bufferView"]];assert acc["componentType"]==5126 and acc["type"]=="VEC3" and v["buffer"]==0 and not acc.get("sparse") and not acc.get("normalized")
   off=start+v.get("byteOffset",0)+acc.get("byteOffset",0);stride=v.get("byteStride",12)
   for k in range(acc["count"]):pos.append([x+y for x,y in zip(struct.unpack_from("<fff",b,off+k*stride),trans)])
  result[view]={"part":part,"positions":pos}
 return result
def project_vertices(positions,scene):
 def mul(m,v):return [sum(m[i+4*j]*v[j] for j in range(4)) for i in range(4)]
 pts=[]
 for p in positions:
  q=mul(scene["projection"],mul(scene["worldInverse"],[*p,1]));pts.append([v/q[3] for v in q[:3]])
 return {"min":[min(p[i] for p in pts) for i in range(3)],"max":[max(p[i] for p in pts) for i in range(3)]}
def metric_layout(p):
 return p.evaluate("""()=>{const c=document.querySelector('#instrument'),r=c.getBoundingClientRect();const rect=e=>{const a=e.getBoundingClientRect();return {left:a.left,top:a.top,right:a.right,bottom:a.bottom,width:a.width,height:a.height,docLeft:a.left+scrollX,docTop:a.top+scrollY,docRight:a.right+scrollX,docBottom:a.bottom+scrollY}};const adjacent=[];for(const sel of ['.mast','.intro','.notice','.workbench>article:first-child>.rail','.model-comparison','#model-caption','.views','.readouts','.workbench>article:nth-child(2)','.outputs','.history','footer']){const e=document.querySelector(sel);if(!e)continue;const a=e.getBoundingClientRect();adjacent.push({selector:sel,rect:rect(e),overlap:a.width>0&&a.height>0&&a.left<r.right&&a.right>r.left&&a.top<r.bottom&&a.bottom>r.top})}const hits=[];for(const y of [.02,.5,.98])for(const x of [.02,.5,.98]){const px=r.left+x*r.width,py=r.top+y*r.height;hits.push({x:px,y:py,owned:document.elementFromPoint(px,py)===c})}return {canvas:rect(c),client:[c.clientWidth,c.clientHeight],backing:[c.width,c.height],css:[getComputedStyle(c).width,getComputedStyle(c).height],dpr:devicePixelRatio,scroll:[scrollX,scrollY],viewport:[innerWidth,innerHeight],adjacent,hits}}""")
def metric_require(d):
 assert d["canvas"]==dict(left=0,top=0,right=1600,bottom=1200,width=1600,height=1200,docLeft=0,docTop=0,docRight=1600,docBottom=1200),d
 assert d["client"]==d["backing"]==[1600,1200] and d["css"]==["1600px","1200px"] and d["dpr"]==1 and d["scroll"]==[0,0],d
 assert len(d["hits"])==9 and all(x["owned"] for x in d["hits"]) and not any(x["overlap"] for x in d["adjacent"]),d
def metric_scroll(p):p.locator("#instrument").scroll_into_view_if_needed();p.evaluate("window.scrollTo(0,0)");metric_require(metric_layout(p))
def metric_fixture(p):
 css="""html,body{margin:0!important;padding:0!important;min-width:0!important}.mast,.intro,.notice{display:none!important}main.wrap{width:1600px!important;max-width:none!important;padding:0!important;margin:0!important}.workbench{display:block!important;width:1600px!important;margin:0!important;padding:0!important;gap:0!important}.workbench>article:first-child{display:flex!important;flex-direction:column!important;width:1600px!important;max-width:none!important;border:0!important;margin:0!important;padding:0!important}#instrument{order:-1!important;width:1600px!important;height:1200px!important;max-width:none!important;flex:none!important;border:0!important;margin:0!important;padding:0!important}"""
 style=p.add_style_tag(content=css);p.wait_for_function("()=>{const c=document.querySelector('#instrument');return c.clientWidth===1600&&c.clientHeight===1200&&c.width===1600&&c.height===1200}");metric_scroll(p);return style
def compare(a,b):
 for k in ["view","zoom","left","right","top","bottom","drawingBuffer"]:assert a[k]==b[k],k
 return {k:max(abs(x-y) for x,y in zip(a[k],b[k])) for k in ["position","target","projection","worldInverse"]}
def main():
 ap=argparse.ArgumentParser();ap.add_argument("--public",type=pathlib.Path,required=True);ap.add_argument("--out",type=pathlib.Path,required=True);ap.add_argument("--chrome",required=True);ap.add_argument("--revision",required=True);ap.add_argument("--case",choices=CASES,required=True);ap.add_argument("--corpus",type=pathlib.Path,required=True);ap.add_argument("--headful",action="store_true");a=ap.parse_args();a.out.mkdir(parents=True,exist_ok=True);corpus={x["id"]:x for x in json.loads(a.corpus.read_text())["rows"]}

 r={"revision":a.revision,"case":a.case,"headfulRequested":a.headful,"chromePath":a.chrome,"scope":"raw-public-standalone-loopback-not-production","pass":False,"captures":[],"actions":[],"groups":[],"comparisons":[],"pageErrors":[],"consoleErrors":[],"responses":[],"browserRequests":[],"browserResponses":[],"browserFailures":[],"navigations":[],"pageNavigations":[],"pages":[],"console":[]};start=time.monotonic()
 def persist():
  t=a.out/"evidence.tmp.json";t.write_text(json.dumps(r,indent=2,allow_nan=False));t.replace(a.out/"evidence.json")
 def timing(operation,stage):
  with (a.out/"timing.jsonl").open("a") as x:x.write(json.dumps({"elapsedSeconds":time.monotonic()-start,"operation":operation,"stage":stage})+"\n")
 class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*x):pass
  def send_response(self,code,message=None):r["responses"].append({"path":self.path,"status":code});super().send_response(code,message)
 srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(H,directory=str(a.public.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start();url=f"http://127.0.0.1:{srv.server_port}{PATH}";r["entryURL"]=url
 def page(ctx,go=True,integrity=False):
  p=ctx.new_page();pid=len(r["pages"])+1;r["pages"].append({"pageId":pid,"expectedIntegrity":integrity})
  p.on("request",lambda q:r["browserRequests"].append({"pageId":pid,"url":q.url,"method":q.method,"resourceType":q.resource_type}))
  p.on("response",lambda q:r["browserResponses"].append({"pageId":pid,"url":q.url,"status":q.status,"resourceType":q.request.resource_type}))
  p.on("requestfailed",lambda q:r["browserFailures"].append({"pageId":pid,"url":q.url,"failure":q.failure}))
  def nav(f):
   if f==p.main_frame:r["navigations"].append(f.url);r["pageNavigations"].append({"pageId":pid,"url":f.url})
  def console(m):
   row={"pageId":pid,"type":m.type,"text":m.text,"location":m.location,"expectedIntegrity":integrity};r["console"].append(row)
   if m.type=="error":r["consoleErrors"].append(row)
  p.on("framenavigated",nav);p.on("pageerror",lambda e:r["pageErrors"].append({"pageId":pid,"message":str(e)}));p.on("console",console)
  if go:p.goto(url,wait_until="networkidle");p.evaluate("document.fonts.ready")
  return p
 def capture(p,name,width=None):
  timing(name,"start")
  if width is not None:metric_scroll(p)
  p.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))");row={"file":name+".png","audit":audit(p),"layoutBefore":metric_layout(p) if width is not None else None};r["captures"].append(row);persist();f=a.out/row["file"]
  if width is None:p.screenshot(path=str(f),full_page=True,animations="disabled")
  else:p.locator("#instrument").screenshot(path=str(f),animations="disabled")
  with Image.open(f) as im:row.update(width=im.width,height=im.height,sha256=sha(f));assert len(im.convert("RGB").resize((80,80)).getcolors(6400) or [])>20
  if width is not None:
   row["layoutAfter"]=metric_layout(p);metric_require(row["layoutAfter"]);v=row["audit"]["scene"];assert (row["width"],row["height"])==(1600,1200) and v["drawingBuffer"]==[1600,1200] and abs(v["right"]-v["left"]-width)<1e-12 and abs(v["top"]-v["bottom"]-width*.75)<1e-12;assert max(compare(v,audit(p)["scene"]).values())<=1e-12
  timing(name,"complete");persist();return row
 def log(name,p,extra=None):r["groups"].append({"name":name,"audit":audit(p),"extra":extra});persist()
 def b(p,sel,expect=None):
  try:return button(p,sel,r["actions"],expect)
  finally:persist()
 def act(p,t,v=None,expect=True):
  sel=f'button[data-act="{t}"]'+(f'[data-value="{v}"]' if v else "");return b(p,sel,t if expect else None)
 def view(p,n):
  q=b(p,f'button[data-view="{n}"]');assert q["scene"]["view"]==n;return q
 def mode(p,n):
  pre=audit(p);q=b(p,f'button[data-mode="{n}"]');same(pre,q);assert q["scene"]["mode"]==n and q["writable"]==(n=="refined");return q
 def ray(p,n,w,expect=None,value=None,port=None):
  try:return physical(p,n,w,r["actions"],expect,value,port)
  finally:persist()
 def download(p,sel,name):
  with p.expect_download() as d:b(p,sel)
  f=a.out/name;d.value.save_as(str(f));return f
 def chooser(p,sel,f):
  row={"selector":sel,"localFile":f.name,"localSHA":sha(f),"localBytes":f.stat().st_size};r.setdefault("fileReceipts",[]).append(row);persist()
  p.evaluate("""()=>{window.qaFile=null;document.querySelector('#file-session').addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f){qaFile={trusted:e.isTrusted,missing:true};return}const q={trusted:e.isTrusted,name:f.name,bytes:f.size,sha256:null};qaFile=q;q.sha256=[...new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('')},{capture:true,once:true,passive:true})}""")
  try:
   with p.expect_file_chooser() as c:b(p,sel)
   c.value.set_files(str(f));p.wait_for_function("()=>qaFile?.sha256!==null&&qaFile?.sha256!==undefined",timeout=30000)
  finally:row["actual"]=p.evaluate("qaFile");persist()
  assert row["actual"]=={"trusted":True,"name":f.name,"bytes":row["localBytes"],"sha256":row["localSHA"]},row
 def uid(m):return [m[k] for k in ("plugUUID","leadUUID","sourcePlugUUID","sourceJackUUID","sinkJackUUID")]
 def stationary(a,b):assert uid(a["metrics"])==uid(b["metrics"]) and a["metrics"]["sourceCableExit"]==b["metrics"]["sourceCableExit"]
 def seed(ctx,raw):
  ctx.add_init_script("(([k,v])=>{if(window===top&&location.pathname==='/equipment-prototypes/16-13/current/'&&!sessionStorage.getItem('qa-seeded')){localStorage.setItem(k,Array.isArray(v)?String.fromCharCode(...v):v);sessionStorage.setItem('qa-seeded','1')}})("+json.dumps([KEY,raw])+")")
 def raw_units(p):return p.evaluate("k=>{const v=localStorage.getItem(k);return v===null?null:Array.from({length:v.length},(_,i)=>v.charCodeAt(i))}",KEY)
 def unknown(q,repair=False):
  assert q["unknown"] and all(q[k] is None for k in ("snapshot","checkpoint","scene","metrics","diagnostic","knownArchive","lastFrame","lastInput"))
  assert not q["writable"] and not q["busy"] and q["canvasVisibility"]=="hidden" and q["outputDisabled"] and q["curveChildren"]==q["routeChildren"]==0 and q["leadState"]=="Unavailable"
  assert q["corrupt"]==q["canRepair"]==q["lease"]==repair and q["exportDisabled"]==q["repairHidden"]==(not repair)
 def journal(q):return q["snapshot"]["journal"]
 def two(a,b,x,y):assert journal(b)[:-2]==journal(a) and [v["type"] for v in journal(b)[-2:]]==[x,y] and [v["seq"] for v in journal(b)[-2:]]==[len(journal(a))+1,len(journal(a))+2] and json.loads(b["raw"])==b["snapshot"]
 def motion(p,kind,action,delay=False):
  pre=audit(p);w={"before":pre,"kind":kind,"expectDelay":delay};r.setdefault("motionWitnesses",[]).append(w);persist()
  p.evaluate("""([kind,delay])=>{const a=connectorInspection,initial=a.metrics(),baseline=a.lastFrame(),checkpoint=a.checkpoint(),sequence=a.snapshot().journal.length;if(a.busy()||!initial||!checkpoint)throw Error('not idle');const q=window.qaFrames={active:true,initial,baseline,checkpoint,sequence,kind,delay:null,frames:[],id:null};function sample(t){if(!q.active)return;const a=connectorInspection,last=a.lastFrame(),busy=a.busy(),cp=a.checkpoint(),seq=a.snapshot()?.journal.length??null;const fresh=last?.kind===kind&&last.timestamp>(baseline?.timestamp??-1)&&last.plugUUID===initial.plugUUID&&last.leadUUID===initial.leadUUID&&last.sourcePlugUUID===initial.sourcePlugUUID&&seq>=sequence+1;q.frames.push({timestamp:t,observed:performance.now(),busy,last,checkpoint:cp,sequence:seq});if(delay&&!q.delay&&busy&&fresh&&last.fraction<.5){const start=performance.now();q.delay={sourceTimestamp:last.timestamp,sourceFraction:last.fraction,observerTimestamp:t,observedBefore:start,targetMs:1800,observedAfter:null};while(performance.now()<start+1800){}q.delay.observedAfter=performance.now()}q.id=requestAnimationFrame(sample)}q.id=requestAnimationFrame(sample)}""",[kind,delay])
  try:
   action()
   p.wait_for_function("""()=>{const q=qaFrames,a=connectorInspection,t=a.lastFrame(),c=a.checkpoint(),seq=a.snapshot()?.journal.length,n=q.sequence+(q.kind==='pulse'?2:1);return !!(t&&c&&!a.busy()&&t.kind===q.kind&&t.timestamp>(q.baseline?.timestamp??-1)&&t.fraction===1&&seq===n&&(q.kind==='pulse'?c.phase==='complete':c.linked!==q.checkpoint.linked)&&q.frames.some(x=>!x.busy&&x.timestamp>t.timestamp&&x.last?.timestamp===t.timestamp&&x.last.fraction===1&&x.sequence===n))}""",timeout=30000)
  finally:
   q=p.evaluate("()=>{const q=qaFrames;q.active=false;cancelAnimationFrame(q.id);delete window.qaFrames;return q}");q.pop("id",None);w.update(observer=q,terminal=audit(p));persist()
  end=w["terminal"];stationary(pre,end);assert end["lastFrame"]["fraction"]==1 and not end["busy"];threshold=pre["lastFrame"]["timestamp"] if pre["lastFrame"] else -1;n=len(journal(end));src=[];eligible=[]
  for x in q["frames"]:
   f=x["last"]
   if f and f["kind"]==kind and f["timestamp"]>threshold and x["sequence"] in ([n-1,n] if kind=="pulse" else [n]) and (x["checkpoint"]["phase"] in ("running","complete") if kind=="pulse" else x["checkpoint"]["linked"]!=pre["checkpoint"]["linked"]):
    eligible.append(x);assert [f[z] for z in ("plugUUID","leadUUID","sourcePlugUUID")]==uid(pre["metrics"])[:3]
    if not src or src[-1]["timestamp"]!=f["timestamp"]:src.append(f)
  assert len(src)>=2 and src[-1]==end["lastFrame"] and any(x["timestamp"]>src[-1]["timestamp"] and x["last"]==src[-1] and not x["busy"] and x["sequence"]==n for x in eligible)
  seen=False
  for x,y in zip(q["frames"],q["frames"][1:]):
   seen=seen or x in eligible;assert y["timestamp"]>=x["timestamp"] and y["observed"]>=x["observed"]
   if y["timestamp"]==x["timestamp"]:assert not seen and y not in eligible and not x["busy"] and not y["busy"] and x["checkpoint"]==y["checkpoint"]==pre["checkpoint"] and x["last"]==y["last"]==pre["lastFrame"] and x["sequence"]==y["sequence"]==len(journal(pre))
  assert all(y["timestamp"]>x["timestamp"] and y["fraction"]>=x["fraction"] for x,y in zip(src,src[1:])) and all(y["timestamp"]>x["timestamp"] and y["observed"]>x["observed"] for x,y in zip(eligible,eligible[1:]))
  if kind=="handling":
   one(pre,end,"mate" if end["checkpoint"]["linked"] else "unmate");assert any(f["fraction"]==.5 for f in src);target=.030 if end["checkpoint"]["linked"] else .048
   assert abs(end["metrics"]["plugLocal"][2]-target)<1e-12 and abs(abs(pre["metrics"]["plugLocal"][2]-target)-.018)<1e-12
   for f in src:assert abs(f["plugLocal"][2]-(pre["metrics"]["plugLocal"][2]+(target-pre["metrics"]["plugLocal"][2])*f["fraction"]))<1e-12 and abs(f["receiverCableExit"][2]-(f["plugLocal"][2]+.029))<1e-12
  else:two(pre,end,"pulse","complete");assert end["checkpoint"]["phase"]=="complete" and end["diagnostic"]["modeledScopeHandoffAllowed"] and not end["diagnostic"]["authoritative"] and not end["diagnostic"]["physicalMeasurement"] and not end["metrics"]["pulseMarkerVisible"];assert all(f["pulseMarkerWorld"] is not None for f in src)
  if delay:assert q["delay"] and q["delay"]["observedAfter"]-q["delay"]["observedBefore"]>=1800 and max(y["timestamp"]-x["timestamp"] for x,y in zip(src,src[1:]))>=1000 and max(y["timestamp"]-x["timestamp"] for x,y in zip(eligible,eligible[1:]))>=1000
  w["sourceFrames"]=src;w["eligibleFrames"]=eligible;persist();return end
 def interrupt(p,kind):
  sels=['button[data-act="pulse"]',f'button[data-act="{kind}"]'];p.locator(sels[0]).scroll_into_view_if_needed();p.locator(sels[1]).scroll_into_view_if_needed();pre=audit(p);w={"kind":kind,"before":pre};r.setdefault("interruptWitnesses",[]).append(w);persist()
  q=p.evaluate("""([sels,key])=>{const a=connectorInspection,controller=new AbortController(),points={},events=[];const sample=()=>({raw:localStorage.getItem(key),snapshot:a.snapshot(),checkpoint:a.checkpoint(),lastFrame:a.lastFrame(),busy:a.busy(),writable:a.writable(),lease:a.leaseHeld()});for(const sel of sels){const el=document.querySelector(sel),b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;points[sel]={x,y,owner:document.elementFromPoint(x,y)===el,disabled:el.disabled,inside:x>=0&&x<innerWidth&&y>=0&&y<innerHeight};for(const type of ['pointerdown','pointerup','click'])el.addEventListener(type,e=>{const z={selector:sel,type,trusted:e.isTrusted,target:e.target===el,primary:e.isPrimary??null,button:e.button,pointerType:e.pointerType,x:e.clientX,y:e.clientY,disabled:el.disabled,observed:performance.now()};if(type==='click')z.before=sample();events.push(z)},{capture:true,passive:true,signal:controller.signal})}window.qaInterrupt={controller,points,events,initial:sample(),source:null};return {points,initial:qaInterrupt.initial}}""",[sels,KEY]);w.update(q);persist()
  try:
   assert all(x["inside"] and x["owner"] for x in q["points"].values()) and not q["points"][sels[0]]["disabled"] and q["points"][sels[1]]["disabled"];same(pre,q["initial"])
   p.mouse.click(q["points"][sels[0]]["x"],q["points"][sels[0]]["y"])
   p.wait_for_function("""([sel,key])=>{const q=qaInterrupt,a=connectorInspection,t=a.lastFrame(),c=a.checkpoint(),el=document.querySelector(sel),pt=q.points[sel];if(!(a.busy()&&c?.phase==='running'&&a.snapshot().journal.length===q.initial.snapshot.journal.length+1&&t?.kind==='pulse'&&t.timestamp>(q.initial.lastFrame?.timestamp??-1)&&t.fraction<1&&!el.disabled&&document.elementFromPoint(pt.x,pt.y)===el))return false;q.source={raw:localStorage.getItem(key),snapshot:a.snapshot(),checkpoint:c,lastFrame:t,busy:a.busy(),writable:a.writable(),lease:a.leaseHeld(),observed:performance.now()};return true}""",arg=[sels[1],KEY],timeout=30000)
   p.mouse.click(q["points"][sels[1]]["x"],q["points"][sels[1]]["y"])
  finally:
   z=p.evaluate("()=>{const q=qaInterrupt;q.controller.abort();delete window.qaInterrupt;return {events:q.events,source:q.source}}");w.update(z,after=audit(p));persist()
  for s in sels:
   ev=[e for e in w["events"] if e["selector"]==s];pt=q["points"][s];assert [e["type"] for e in ev]==["pointerdown","pointerup","click"] and all(e["trusted"] and e["target"] and not e["disabled"] and e["button"]==0 and e["pointerType"]=="mouse" and abs(e["x"]-pt["x"])<=1 and abs(e["y"]-pt["y"])<=1 for e in ev) and all(e["primary"] for e in ev[:2])
  clicks=[e for e in w["events"] if e["type"]=="click"];same(pre,clicks[0]["before"]);one(pre,w["source"],"pulse");same(w["source"],clicks[1]["before"]);one(clicks[1]["before"],w["after"],kind)
  assert clicks[1]["before"]["busy"] and clicks[1]["before"]["checkpoint"]["phase"]=="running" and clicks[1]["before"]["lastFrame"]["fraction"]<1 and w["source"]["observed"]<=clicks[1]["observed"];assert w["after"]["checkpoint"]["phase"]=={"stop":"stopped","hold":"held"}[kind] and not w["after"]["busy"] and w["after"]["lastFrame"] is None and w["after"]["diagnostic"]["waveform"] is None;stationary(pre,w["after"]);return w["after"]
 def chart(p,name):
  p.locator("#curve").scroll_into_view_if_needed();p.evaluate("document.fonts.ready")
  q=p.evaluate("""()=>{const svg=document.querySelector('#curve'),rect=e=>{const b=e.getBoundingClientRect();return {left:b.left,right:b.right,top:b.top,bottom:b.bottom,w:b.width,h:b.height}};const c=document.createElement('canvas').getContext('2d');const labels=[...svg.querySelectorAll('text')].map(e=>{const st=getComputedStyle(e),m=e.getScreenCTM();c.font=st.font;const a=c.measureText(e.textContent);return {text:e.textContent,rect:rect(e),font:st.font,visible:st.visibility==='visible',inkCSS:(a.actualBoundingBoxAscent+a.actualBoundingBoxDescent)*Math.hypot(m.c,m.d),matrix:[m.a,m.b,m.c,m.d,m.e,m.f]}});const d=connectorInspection.diagnostic(),w=d.waveform,presentation=svg.dataset.chartPresentation,n=presentation==='compact',L=n?{left:59,right:340,top:60,bottom:278}:{left:74,right:678,top:60,bottom:278},X=t=>L.left+t/5*(L.right-L.left),Y=v=>L.bottom-v/1.5*(L.bottom-L.top),values=w.channels[0].samples,pts=values.flatMap((v,i)=>i?[[X(i*w.dtS*1000),Y(values[i-1])],[X(i*w.dtS*1000),Y(v)]]:[[X(0),Y(v)]]);return {rect:rect(svg),viewBox:svg.getAttribute('viewBox'),presentation,domain:{timeMs:[0,5],voltageV:[0,1.5],...L},lines:[...svg.querySelectorAll('line')].map(e=>['x1','y1','x2','y2'].map(k=>Number(e.getAttribute(k)))),source:{id:w.channels[0].id,samples:values,dtS:w.dtS},expectedPath:pts.map(([x,y],i)=>(i?'L':'M')+x.toFixed(3)+' '+y.toFixed(3)).join(' '),labels,paths:[...svg.querySelectorAll('path')].map(e=>e.getAttribute('d')),table:[...document.querySelectorAll('#route-table th')].map(e=>e.textContent),rows:[...document.querySelectorAll('#route-table tbody tr')].map(e=>[...e.cells].map(x=>x.textContent)),legend:[...document.querySelectorAll('#chart-key span')].map(e=>e.textContent),fonts:[...document.fonts].map(f=>({family:f.family,status:f.status})),background:connectorInspection.scene().background}}""")
  f=a.out/(name+"-chart.png");p.locator("#curve").screenshot(path=str(f));q.update(file=f.name,sha256=sha(f),pixelSHA256=pixel_sha(f),audit=audit(p),minimumInkCSS=9);r.setdefault("charts",[]).append(q);persist()
  assert [x["text"] for x in q["labels"]]==["0","0.5","1","1.5","0","1","2","3","4","5","Time (ms)","Ideal voltage (V)","51 source samples · 0.1 ms"]
  expected="compact" if q["rect"]["w"]<=540 else "intermediate" if q["rect"]["w"]<=720 else "wide";font={"compact":"15px","intermediate":"17px","wide":"11px"}[expected];assert q["presentation"]==expected and q["viewBox"]==("0 0 360 330" if expected=="compact" else "0 0 720 330") and len(q["lines"])==10
  assert q["source"]["id"]=="PANEL-BNC-IN-01" and q["source"]["samples"]==[1.25 if 12<=i<22 else 0 for i in range(51)] and q["source"]["dtS"]==.0001 and q["paths"]==[q["expectedPath"]] and q["paths"][0].count("L")==100
  assert q["table"]==["Typed virtual source","Typed virtual receiver"] and q["rows"]==[["PANEL-BNC-OUT-01:center","PANEL-BNC-IN-01:center"],["PANEL-BNC-OUT-01:shield","PANEL-BNC-IN-01:shield"]] and q["legend"]==["PANEL-BNC-IN-01 · simulated identity transfer"]
  assert any(x["family"].strip("\"'")=="BTS Gothic" and x["status"]=="loaded" for x in q["fonts"])
  for i,x in enumerate(q["labels"]):
   v=x["rect"];assert x["visible"] and v["w"]>0 and v["h"]>0 and x["inkCSS"]>=9 and font in x["font"] and "BTS Gothic" in x["font"],x
   assert q["rect"]["left"]-1<=v["left"]<=v["right"]<=q["rect"]["right"]+1 and q["rect"]["top"]-1<=v["top"]<=v["bottom"]<=q["rect"]["bottom"]+1
   for y in q["labels"][i+1:]:
    z=y["rect"];assert not(min(v["right"],z["right"])-max(v["left"],z["left"])>1 and min(v["bottom"],z["bottom"])-max(v["top"],z["top"])>1),(x,y)
  return q
 def actual_bytes(p,prefix,expect_edge,expect_wave,archive=True):
  q=audit(p);d=q["diagnostic"];assert d and d["waveform"] and d["modeledScopeHandoffAllowed"] and d["authoritative"] is False and d["physicalMeasurement"] is False and d["hardware"] is False and d["calibrated"] is False
  actual=p.evaluate("()=>{const d=connectorInspection.diagnostic();return {edge:JSON.stringify(d.connection,null,2)+'\\n',wave:JSON.stringify(d.waveform,null,2)+'\\n'}}")
  row={"prefix":prefix,"audit":q,"files":{}}
  for k,text in actual.items():
   f=a.out/(prefix+"-native-"+k+".json");f.write_bytes(text.encode("utf-8"));row["files"][k]={"file":f.name,"sha256":sha(f),"bytes":f.stat().st_size}
  r.setdefault("outputs",[]).append(row);persist();assert row["files"]["edge"]["sha256"]==expect_edge and row["files"]["wave"]["sha256"]==expect_wave and q["knownArchive"]=={"edge":expect_edge==KNOWN_EDGE,"waveform":expect_wave==KNOWN_WAVE}
  if archive:
   for k,sel,n in [("edge","#export-edge",expect_edge),("wave","#export-wave",expect_wave)]:
    f=download(p,sel,prefix+"-download-"+k+".json");assert sha(f)==n and f.read_bytes()==(a.out/row["files"][k]["file"]).read_bytes();row["files"][k]["download"]=f.name
   for k,sel,hash0,n in [("edge","#export-known-edge",KNOWN_EDGE,expect_edge),("wave","#export-known-wave",KNOWN_WAVE,expect_wave)]:
    if n==hash0:
     f=download(p,sel,prefix+"-archived-"+k+".json");assert sha(f)==hash0;row["files"][k]["archive"]=f.name
    else:assert p.locator(sel).is_disabled()
   f=download(p,"#export-result",prefix+"-download-diagnostic.json");assert json.loads(f.read_text())==d;row["diagnosticFile"]=f.name;persist()
  return row
 def match(p,views,modes,prefix):
  for v,w in views.items():
   rows={}
   for m in modes:mode(p,m);view(p,v);rows[m]=capture(p,prefix+"-"+v+"-"+m,w)
   for m in modes[1:]:
    q=compare(rows[modes[0]]["audit"]["scene"],rows[m]["audit"]["scene"]);assert max(q.values())<=1e-12;r["comparisons"].append({"view":v,"modes":[modes[0],m],"widthM":w,"residual":q,"files":[rows[modes[0]]["file"],rows[m]["file"]]})
   persist()
 def authority_first(p,first,alter,target,active=False):
  p.evaluate("""()=>new Promise(resolve=>{const f=document.createElement('iframe');f.hidden=true;f.onload=()=>resolve();f.srcdoc='<html><body>Separate same-origin storage peer</body></html>';f.id='qa-storage-peer';document.body.append(f)})""")
  # The only authoritative first public observation after direct peer write/readback is the nominated getter.
  p.evaluate("""([key,first,alter,target,active])=>{const a=connectorInspection,f=document.querySelector('#qa-storage-peer').contentWindow,get=Storage.prototype.getItem,set=Storage.prototype.setItem,events=[],writes=[];let denied=false;const units=v=>v===null?null:Array.from({length:v.length},(_,i)=>v.charCodeAt(i));Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===key)writes.push(units(v));return set.call(this,k,v)};Storage.prototype.getItem=function(k){if(this===localStorage&&k===key&&denied)throw new DOMException('QA targeted read denial','SecurityError');return get.call(this,k)};addEventListener('storage',e=>{if(e.key===key||e.key===null)events.push({key:e.key,trusted:e.isTrusted,newUnits:units(e.newValue)})},true);const baseline={lease:a.leaseHeld(),unknown:a.unknownSaved(),corrupt:a.corrupt(),canRepair:a.canRepair(),busy:a.busy(),beforeUnits:units(get.call(localStorage,key)),seq:a.snapshot()?.journal.length??null};const q=window.qaFirst={baseline,events,writes,first,alter,observation:null};function run(){const before={events:events.length,writes:writes.length,units:units(get.call(localStorage,key)),busy:a.busy(),lastFrame:a.lastFrame(),checkpoint:a.checkpoint(),seq:a.snapshot()?.journal.length??null};let peerUnits=null;if(alter==='denied'){denied=true}else{const cmd=alter==='cleared'?'localStorage.clear()':'localStorage.setItem('+JSON.stringify(key)+','+(Array.isArray(target)?'String.fromCharCode(...'+JSON.stringify(target)+')':JSON.stringify(target))+')';f.eval(cmd);peerUnits=f.eval('(()=>{const v=localStorage.getItem('+JSON.stringify(key)+');return v===null?null:Array.from({length:v.length},(_,i)=>v.charCodeAt(i))})()')};const appointed=a[first]();const afterFirst={events:events.length,writes:writes.length,visibility:getComputedStyle(document.querySelector('#instrument')).visibility,exportDisabled:document.querySelector('#export').disabled,repairHidden:document.querySelector('#repair-btn').hidden,leadState:document.querySelector('#lead-state').textContent};q.observation={before,peerUnits,appointed,afterFirst,actualUnits:units(get.call(localStorage,key)),all:Object.fromEntries(['leaseHeld','unknownSaved','corrupt','canRepair','busy'].map(n=>[n,a[n]()])),scene:a.scene(),snapshot:a.snapshot(),diagnostic:a.diagnostic(),metrics:a.metrics(),lastFrame:a.lastFrame()};}if(active){function frame(){if(a.busy()&&a.lastFrame()?.kind==='pulse'){run();return}requestAnimationFrame(frame)}requestAnimationFrame(frame)}else run()}""",[KEY,first,alter,target,active])
 def finish_first(p,first,alter,pre,target,active=False):
  p.wait_for_function("()=>qaFirst.observation!==null",timeout=30000);q=p.evaluate("qaFirst");u=q["observation"];expected={"leaseHeld":False,"unknownSaved":True,"corrupt":False,"canRepair":False,"busy":False};row={"first":first,"alter":alter,"active":active,"before":pre,"evidence":q,"after":audit(p)};r.setdefault("firstGetters",[]).append(row);persist()
  if active:assert u["before"]["busy"] and u["before"]["lastFrame"]["kind"]=="pulse" and u["before"]["checkpoint"]["phase"]=="running"
  assert u["before"]["events"]==u["afterFirst"]["events"]==0 and u["before"]["writes"]==u["afterFirst"]["writes"] and u["appointed"]==expected[first] and u["all"]==expected
  assert u["afterFirst"]=={"events":0,"writes":u["before"]["writes"],"visibility":"hidden","exportDisabled":True,"repairHidden":True,"leadState":"Unavailable"} and all(u[k] is None for k in ("scene","snapshot","diagnostic","metrics","lastFrame"))
  units=None if alter=="cleared" else u["before"]["units"] if alter=="denied" else target if isinstance(target,list) else [ord(x) for x in target];assert u["actualUnits"]==units and (alter=="denied" or u["peerUnits"]==units)
  if alter!="denied":p.wait_for_function("()=>qaFirst.events.some(e=>e.trusted)",timeout=30000)
  row["final"]=p.evaluate("qaFirst");assert len(row["final"]["writes"])==u["before"]["writes"];unknown(row["after"]);persist()
 def arm_loss(p,kind,fault=None):
  p.evaluate("""([kind,fault,key])=>{const a=connectorInspection,c=document.querySelector('#instrument'),gl=c.getContext('webgl2'),q=window.qaGL={events:[],before:null,writes:[],fault:null,expectedHold:null};window.qaLoss=gl.getExtension('WEBGL_lose_context');if(!qaLoss)throw Error('native loss extension absent');for(const type of ['webglcontextlost','webglcontextrestored'])c.addEventListener(type,e=>q.events.push({type,trusted:e.isTrusted,lost:gl.isContextLost()}));const get=Storage.prototype.getItem,set=Storage.prototype.setItem;function frame(t){const f=a.lastFrame();if(!a.busy()||f?.kind!==kind){requestAnimationFrame(frame);return}q.before={raw:localStorage.getItem(key),snapshot:a.snapshot(),checkpoint:a.checkpoint(),metrics:a.metrics(),lastFrame:f,t};if(fault){const ex=JSON.parse(q.before.raw);ex.journal.push({seq:ex.journal.length+1,type:'hold',payload:null});ex.state.pending=null;ex.state.receipt=null;ex.state.phase='held';q.expectedHold=JSON.stringify(ex);if(fault==='native-full'){let lo=0,hi=6000000;while(lo+1<hi){const m=(lo+hi)>>1;try{set.call(localStorage,'qa-quota','q'.repeat(m));lo=m}catch(e){if(e.name!=='QuotaExceededError')throw e;hi=m}}set.call(localStorage,'qa-quota','q'.repeat(lo));let rejected=false;try{set.call(localStorage,'qa-quota','q'.repeat(hi))}catch(e){if(e.name!=='QuotaExceededError')throw e;rejected=true}q.fault={kind,mode:fault,lo,hi,rejected,retained:get.call(localStorage,'qa-quota').length}}else if(fault==='injected-hold')q.fault={kind,mode:fault,explicitInjection:true,nativeQuotaNotFilled:true};Storage.prototype.setItem=function(k,v){if(this!==localStorage||k!==key)return set.call(this,k,v);const row={attempt:v,before:get.call(this,k),nativeCalled:false,injected:false,result:null,errorName:null,after:null};q.writes.push(row);try{if(fault==='injected-hold'&&JSON.parse(v).journal.at(-1).type==='hold'){row.injected=true;throw new DOMException('QA injected exact hold write failure','QuotaExceededError')}row.nativeCalled=true;set.call(this,k,v);row.result='success'}catch(e){row.result='refused';row.errorName=e.name;throw e}finally{row.after=get.call(this,k)}}}qaLoss.loseContext()}requestAnimationFrame(frame)}""",[kind,fault,KEY])
 def loss(p,kind,fault=None):
  before=audit(p);arm_loss(p,kind,fault);sel="#mate" if kind=="handling" else 'button[data-act="pulse"]';row={"kind":kind,"fault":fault,"before":before};r.setdefault("glWitnesses",[]).append(row);persist()
  try:
   b(p,sel);p.wait_for_function("()=>qaGL.before!==null&&qaGL.events.some(e=>e.type==='webglcontextlost')&&!connectorInspection.writable()&&connectorInspection.scene()===null",timeout=30000)
  finally:row.update(native=p.evaluate("qaGL"),lost=audit(p));persist()
  n=row["native"];pre=n["before"];lost=row["lost"];one(before,pre,"mate" if kind=="handling" else "pulse");assert n["events"]==[{"type":"webglcontextlost","trusted":True,"lost":True}] and not lost["writable"] and lost["scene"] is None and lost["metrics"] is None and lost["diagnostic"] is None and lost["canvasVisibility"]=="hidden"
  if kind=="handling":same(pre,lost);assert lost["checkpoint"]["linked"]
  elif not fault:one(pre,lost,"hold");assert lost["checkpoint"]["phase"]=="held"
  else:
   assert len(n["writes"])==1;wr=n["writes"][0];assert wr["before"]==pre["raw"] and wr["attempt"]==n["expectedHold"] and len(wr["attempt"])<len(wr["before"])
   if fault=="native-full":
    z=n["fault"];assert z["hi"]-z["lo"]==1 and z["rejected"] and z["retained"]==z["lo"] and wr["nativeCalled"] and not wr["injected"]
    if wr["result"]=="success":one(pre,lost,"hold");assert lost["raw"]==wr["after"]==n["expectedHold"]
    else:assert wr["result"]=="refused" and wr["errorName"]=="QuotaExceededError";same(pre,lost);assert wr["after"]==pre["raw"]
   else:assert n["fault"]["explicitInjection"] and n["fault"]["nativeQuotaNotFilled"] and wr["injected"] and not wr["nativeCalled"] and wr["result"]=="refused" and wr["errorName"]=="QuotaExceededError";same(pre,lost);assert wr["after"]==pre["raw"]
  capture(p,"gl-"+kind+"-"+str(fault)+"-lost");p.evaluate("qaLoss.restoreContext()");p.wait_for_function("()=>qaGL.events.some(x=>x.type==='webglcontextrestored')&&connectorInspection.scene()!==null",timeout=30000);after=audit(p);row.update(restored=after,nativeAfter=p.evaluate("qaGL"));persist();same(lost,after);assert not after["busy"] and row["nativeAfter"]["events"]==[{"type":"webglcontextlost","trusted":True,"lost":True},{"type":"webglcontextrestored","trusted":True,"lost":False}];stationary(pre,after)
  if fault=="injected-hold":assert not after["writable"] and after["checkpoint"]["phase"]=="running" and after["diagnostic"]["waveform"] is None
  else:assert after["checkpoint"]["phase"]==lost["checkpoint"]["phase"] and after["writable"]==(not fault or row["native"]["writes"][0]["result"]=="success")
  if kind=="handling":assert abs(after["metrics"]["plugLocal"][2]-.030)<1e-12
  capture(p,"gl-"+kind+"-"+str(fault)+"-restored");return after
 def check_provenance():
  r["staleGLWarnings"]=[x for x in r["console"] if any(k in x["text"].lower() for k in STALE_GL)];persist();assert not r["staleGLWarnings"],r["staleGLWarnings"]
  assert not r["pageErrors"] and not r["browserFailures"];assert all(x["expectedIntegrity"] and "Source digest mismatch" in x["text"] for x in r["consoleErrors"]);assert all(x["status"] in (200,304) for x in r["responses"]+r["browserResponses"]);origin=url.split(PATH)[0]
  assert all(not x["url"].startswith(("http://","https://")) or x["url"].startswith(origin+"/") for x in r["browserRequests"]+r["browserResponses"]);assert any(x["path"]=="/favicon.ico" and x["status"]==200 for x in r["responses"])
  sources=["/equipment/16-13/"+x for x in ["connector-bench.glb","solver.mjs","example-connection.json","example-waveform.json","interactions.json"]]+["/simulations/crystal-palace/working-models/16-13.glb.gz"];r["exactSourceRequests"]=[]
  for row in r["pages"]:
   pid=row["pageId"];entries=sum(x["pageId"]==pid and x["url"]==url for x in r["pageNavigations"]);counts={path:sum(x["pageId"]==pid and x["url"]==origin+path for x in r["browserRequests"]) for path in sources};r["exactSourceRequests"].append({"pageId":pid,"entryCount":entries,"sourceRequestCounts":counts});assert all(n==entries for n in counts.values()),r["exactSourceRequests"][-1]
  persist()
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(executable_path=a.chrome,headless=not a.headful,args=["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"]);r["browserVersion"]=browser.version
   def context(width=1440,height=1000,touch=False):return browser.new_context(viewport={"width":width,"height":height},device_scale_factor=1,color_scheme="light",accept_downloads=True,has_touch=touch)
   def open_page(setting=None,writer=True,width=1440,height=1000,touch=False):
    ctx=context(width,height,touch)
    if setting is not None:seed(ctx,setting)
    p=page(ctx);ready(p,writer);return ctx,p
   def pick(p,t,v):
    if audit(p)["snapshot"]["state"]["configuration"][t]!=v:act(p,t,v)
   def front(p):view(p,"front")
   if a.case=="normal-source":
    ctx,p=open_page();startq=audit(p);assert startq["raw"] is None and startq["checkpoint"]=={"phase":"idle","linked":False,"revision":0,"receipt":False};capture(p,"normal-entry");front(p)
    for n in ("source_plug","source_jack","bnc_lead"):ray(p,n,None)
    for family,node in [("SMA","display_sma"),("USB","display_usb"),("FFC","display_ffc")]:ray(p,node,"plug",expect="plug",value=family)
    for family,node,port in [("SMA","sink_sma","PANEL-SMA-WITNESS"),("USB","sink_usb","PANEL-USB-A-WITNESS"),("FFC","sink_ffc","PANEL-FFC-WITNESS"),("BNC","sink_bnc","PANEL-BNC-IN-01")]:ray(p,node,"sink",expect="sink",value=family,port=port)
    pre=audit(p);ref=ray(p,"receive_plug_bnc","toggle",port="PANEL-BNC-IN-01");same(pre,ref);assert "Refused" in ref["status"]
    view(p,"rear");p.locator("#instrument").scroll_into_view_if_needed();pt=p.evaluate("()=>connectorInspection.project('receive_plug_bnc')");hit=p.evaluate("([x,y])=>connectorInspection.firstHit(x,y)",[pt["x"],pt["y"]]);assert hit and hit["action"]!="toggle";log("rear nearest source obstruction",p,{"projection":pt,"hit":hit})
    front(p);pick(p,"plug","BNC");m=motion(p,"handling",lambda:ray(p,"receive_plug_bnc","toggle",expect="mate",port="PANEL-BNC-IN-01"),True);assert m["metrics"]["guideRadiusMm"]==30
    disabled=p.evaluate("()=>[...document.querySelectorAll('[data-act=plug],[data-act=sink],#radius,#radius-apply')].map(x=>x.disabled)");assert len(disabled)==10 and all(disabled);pre=audit(p);ray(p,"display_sma","plug",value="SMA");same(pre,audit(p));assert "Refused" in audit(p)["status"];log("linked explicit unmate before selection or guide",p,disabled)
    motion(p,"handling",lambda:ray(p,"receive_plug_bnc","toggle",expect="unmate",port="PANEL-BNC-IN-01"));assert p.locator('button[data-act="pulse"]').is_disabled()
    r["familyMatrix"]=[]
    for plug in ("BNC","SMA","USB","FFC"):
     for sink in ("BNC","SMA","USB","FFC"):
      pick(p,"plug",plug);pick(p,"sink",sink);pre=audit(p);row={"plug":plug,"sink":sink,"before":pre};r["familyMatrix"].append(row);persist()
      if plug==sink=="BNC":
       q=motion(p,"handling",lambda:b(p,"#mate","mate"));assert q["diagnostic"]["connection"]["receivingChannel"]=="PANEL-BNC-IN-01";row["after"]=q;motion(p,"handling",lambda:b(p,"#mate","unmate"))
      else:
       q=b(p,"#mate");same(pre,q);assert q["diagnostic"] is None and not q["checkpoint"]["linked"] and ("no adapter" in q["status"] if plug!=sink else "Witness geometry only" in q["status"]);row["after"]=q
      persist()
    pick(p,"plug","BNC");pick(p,"sink","BNC");pre=audit(p);p.locator("#radius").fill("7");q=b(p,"#radius-apply");same(pre,q);assert "Refused" in q["status"];p.locator("#radius").fill("12");q=b(p,"#radius-apply","radius");assert q["metrics"]["guideRadiusMm"]==12
    motion(p,"handling",lambda:b(p,"#mate","mate"));q=audit(p);assert q["diagnostic"]["connection"]["bend"]=={"centerlineRadiusMm":12,"demoMinimumMm":20,"warning":True,"actualCableRatingKnown":False};capture(p,"authored-guide-warning");log("exact constrained family and guide behavior",p);ctx.close()
   elif a.case=="normal-pulse":
    ctx,p=open_page();front(p);motion(p,"handling",lambda:ray(p,"receive_plug_bnc","toggle",expect="mate",port="PANEL-BNC-IN-01"));q=motion(p,"pulse",lambda:ray(p,"pulse_button","pulse",expect="pulse"));assert q["raw"]==corpus["default"]["raw"];actual_bytes(p,"default",KNOWN_EDGE,KNOWN_WAVE);chart(p,"default");capture(p,"default-pulse")
    assert p.locator('button[data-act="stop"]').is_disabled() and p.locator('button[data-act="hold"]').is_disabled();log("late disabled stop hold no click",p)
    f=download(p,"#export","default-session.json");assert f.read_bytes()==q["raw"].encode();p.reload(wait_until="networkidle");same(q,ready(p));log("default reload exact bytes",p)
    act(p,"ack");q=motion(p,"pulse",lambda:act(p,"pulse"));assert q["raw"]==corpus["repeat"]["raw"];actual_bytes(p,"repeat",corpus["repeat"]["edgeSHA"],corpus["repeat"]["waveSHA"]);act(p,"ack");interrupt(p,"stop");act(p,"ack");interrupt(p,"hold");act(p,"recover");motion(p,"handling",lambda:b(p,"#mate","unmate"));assert not audit(p)["checkpoint"]["linked"];capture(p,"explicit-unmate-after-stop-hold");ctx.close()
    ctx,p=open_page();p.locator("#radius").fill("12");b(p,"#radius-apply","radius");motion(p,"handling",lambda:b(p,"#mate","mate"));q=motion(p,"pulse",lambda:act(p,"pulse"));assert q["raw"]==corpus["bend12"]["raw"];actual_bytes(p,"bend12",corpus["bend12"]["edgeSHA"],corpus["bend12"]["waveSHA"]);capture(p,"bend12-pulse");ctx.close()
   elif a.case in ("broad","macros","dark"):
    ctx,p=open_page(width=2000,height=1480)
    if a.case=="dark":pre=audit(p);q=b(p,"#theme");same(pre,q);assert q["scene"]["background"]=="262725"
    style=metric_fixture(p)
    if a.case=="broad":
     base=audit(p);match(p,GROUPS[a.case],["source","prior","refined"],"light");assert base["metrics"]["sourceBox"]!=base["metrics"]["historicalBox"];log("distinct historical footprint same scale no graft",p,{"source":base["metrics"]["sourceBox"],"prior":base["metrics"]["historicalBox"]})
    elif a.case=="dark":match(p,GROUPS[a.case],["source","prior","refined"],"dark")
    else:
     match(p,GROUPS[a.case],["source","refined"],"macro");wanted={"source":"BNC OUT","receiver":"BNC IN","jacks":"USB-A*","path":"PASSIVE CONNECTOR BENCH*"}
     for v,n in wanted.items():
      row=next(x for x in r["captures"] if x["file"]=="macro-"+v+"-refined.png");l=next(x for x in row["audit"]["scene"]["labels"] if x["legend"]==n);assert l["visible"] and l["inside"] and l["inkHeightPx"]>=12
     verts=source_sample_vertices(a.public/"equipment/16-13/connector-bench.glb");vfile=a.out/"exact-original-sample-vertices.json";vfile.write_text(json.dumps(verts,separators=(",",":")));r["sampleVertexSource"]={"file":vfile.name,"sha256":sha(vfile),"sourceGLBSHA":GLB_SHA}
     r["sampleProjections"]=[]
     for v,w in {"witnesses":.14,"sma":.070,"usb":.070,"ffc":.066}.items():
      mode(p,"refined");pre=audit(p);q=view(p,v);same(pre,q);row=capture(p,"detail-"+v,w)
      if v in verts:
       s=row["audit"]["scene"];known={"sma":([-.045,.078,.18405],[-.027,.031,.09105],"SMA"),"usb":([.032,.074,.192],[.012,.031,.093],"USB-A")}[v];ndc=project_vertices(verts[v]["positions"],s);text=p.locator(f'button[data-view="{v}"]').inner_text();r["sampleProjections"].append({"view":v,"part":verts[v]["part"],"count":len(verts[v]["positions"]),"ndc":ndc,"buttonText":text,"capture":row["file"],"camera":s});persist()
       assert text==known[2] and max(abs(x-y) for x,y in zip(s["position"],known[0]))<1e-12 and max(abs(x-y) for x,y in zip(s["target"],known[1]))<1e-12 and all(abs(ndc[k][i])<.40 for k in ("min","max") for i in (0,1)) and -1<=ndc["min"][2]<=ndc["max"][2]<=1
       same(pre,row["audit"])
     mode(p,"prior");view(p,"history");capture(p,"historical-native-distinct",.30)
    style.evaluate("e=>e.remove()");ctx.close()
   elif a.case=="narrow":
    ctx,p=open_page(corpus["default"]["raw"],width=390,height=844,touch=True);baseline=audit(p);assert baseline["raw"]==corpus["default"]["raw"];widepath=None;r["resizes"]=[]
    for theme in ("light","dark"):
     if theme=="dark":q=b(p,"#theme");same(baseline,q);assert q["scene"]["background"]=="262725"
     else:assert baseline["scene"]["background"]=="e7e0d4"
     for width in (390,940,980,1000,1240,1290,1440,390):
      p.set_viewport_size({"width":width,"height":844});p.wait_for_function("""()=>{const e=document.querySelector('#curve'),w=e.getBoundingClientRect().width;return e.dataset.chartPresentation===(w<=540?'compact':w<=720?'intermediate':'wide')}""");q=chart(p,f"{theme}-{width}-{len(r['resizes'])}");z=p.evaluate("()=>({inner:innerWidth,root:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,body:document.body.scrollWidth,viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,touch:navigator.maxTouchPoints})");assert z["scroll"]==z["root"] and z["body"]<=z["root"] and z["touch"]>=1 and z["dpr"]==1;same(baseline,q["audit"])
      if q["presentation"]!="compact":
       widepath=widepath or q["paths"];assert q["paths"]==widepath
      r["resizes"].append({"theme":theme,"width":width,"layout":z,"raw":q["audit"]["raw"],"file":q["file"],"presentation":q["presentation"]});persist()
     capture(p,"narrow-"+theme);front(p);capture(p,"narrow-front-"+theme)
    assert set(x["presentation"] for x in r["resizes"])=={"compact","intermediate","wide"};sel='button[data-view="whole"]';arm(p,sel,["pointerdown","pointerup","click"]);p.locator(sel).tap();ev=take(p);assert [x["type"] for x in ev]==["pointerdown","pointerup","click"] and all(x["trusted"] and x["target"] for x in ev) and all(x["pointerType"]=="touch" for x in ev[:2]);same(baseline,audit(p));log("actual narrow touch view no write",p,ev);actual_bytes(p,"narrow-default",KNOWN_EDGE,KNOWN_WAVE,archive=False);ctx.close()
   elif a.case in ("authority-valid","authority-corrupt"):
    bad=a.case=="authority-corrupt";seed_value=BAD_UNITS if bad else corpus["default"]["raw"];changes=["changed-valid","changed-corrupt","cleared","denied"] if bad else ["changed","cleared","denied"]
    for change in changes:
     for first in FIELDS:
      ctx,p=open_page(seed_value,writer=not bad)
      if bad:p.wait_for_function("()=>connectorInspection.canRepair()")
      pre=audit(p)
      if bad:unknown(pre,True);assert raw_units(p)==BAD_UNITS
      else:assert pre["lease"] and pre["writable"] and pre["raw"]==seed_value
      target=BAD_UNITS+[33] if change=="changed-corrupt" else corpus["parked"]["raw"];active=not bad and first=="busy"
      if active:act(p,"ack");pre=audit(p)
      authority_first(p,first,change,target,active)
      if active:
       sel='button[data-act="pulse"]';arm(p,sel,["click"]);p.locator(sel).click();events=take(p);assert len(events)==1 and events[0]["trusted"];r.setdefault("activeFirstInputs",[]).append(events);persist()
      finish_first(p,first,change,pre,target,active)
      if first=="busy":capture(p,a.case+"-"+change)
      ctx.close()
   elif a.case=="authority-raw-consent":
    ctx,p=open_page(BAD_UNITS,writer=False);p.wait_for_function("()=>connectorInspection.canRepair()");unknown(audit(p),True);assert raw_units(p)==BAD_UNITS;f=download(p,"#export","numeric-damaged-record.bin");assert f.read_bytes()==b"".join(x.to_bytes(2,"little") for x in BAD_UNITS);log("actual numeric UTF16 forensic",p,{"units":BAD_UNITS,"file":f.name,"sha256":sha(f)})
    good=a.out/"valid-parked.json";good.write_text(corpus["parked"]["raw"]);chooser(p,"#repair-btn",good);p.locator("#consent-dialog[open]").wait_for();b(p,"#consent-cancel");assert raw_units(p)==BAD_UNITS;chooser(p,"#repair-btn",good);p.locator("#consent-dialog[open]").wait_for();b(p,"#consent-accept");p.wait_for_function("()=>connectorInspection.writable()");assert audit(p)["raw"]==corpus["parked"]["raw"];log("actual explicit damaged repair",p);ctx.close()
    for name,text in [("whitespace"," "+corpus["default"]["raw"]),("duplicate",'{"schema":"shadow",'+corpus["default"]["raw"][1:]),("old-edge",(a.public/"equipment/16-13/example-connection.json").read_text()),("old-wave",(a.public/"equipment/16-13/example-waveform.json").read_text())]:
     ctx,p=open_page(corpus["parked"]["raw"]);pre=audit(p);f=a.out/(name+".json");f.write_text(text);chooser(p,"#import-btn",f);p.wait_for_function("()=>document.querySelector('#event').textContent.startsWith('Import refused')");same(pre,audit(p));assert not p.locator("#consent-dialog").is_visible();log("malformed before consent "+name,p,{"sha256":sha(f)});ctx.close()
    for label,initial in [("valid",corpus["parked"]["raw"]),("repair",BAD_UNITS)]:
     ctx,p=open_page(initial,writer=label=="valid")
     if label=="repair":p.wait_for_function("()=>connectorInspection.canRepair()")
     file=a.out/("consent-"+label+".json");file.write_text(corpus["default"]["raw"]);chooser(p,"#import-btn" if label=="valid" else "#repair-btn",file);p.locator("#consent-dialog[open]").wait_for()
     p.evaluate("""k=>{window.qaPeer=[];window.qaOwn=[];const set=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(this===localStorage&&key===k)qaOwn.push(value);return set.call(this,key,value)};addEventListener('storage',e=>qaPeer.push({key:e.key,newValue:e.newValue,trusted:e.isTrusted}))}""",KEY);peer=page(ctx,False);peer.goto(url.split(PATH)[0]+"/favicon.ico");peer.evaluate("([k,v])=>localStorage.setItem(k,v)",[KEY,corpus["held"]["raw"]]);assert peer.evaluate("k=>localStorage.getItem(k)",KEY)==corpus["held"]["raw"];p.wait_for_function("()=>qaPeer.some(e=>e.trusted)&&connectorInspection.unknownSaved()");q=audit(p);unknown(q);assert q["raw"]==corpus["held"]["raw"] and p.evaluate("qaOwn")==[];log("actual peer direct readback before "+label,p,p.evaluate("qaPeer"));b(p,"#consent-accept");q=audit(p);unknown(q);assert q["raw"]==corpus["held"]["raw"] and p.evaluate("qaOwn")==[];log("actual affirmative no mutation "+label,p,{"writes":[]});capture(p,"consent-peer-"+label);ctx.close()
    ctx,p=open_page(corpus["parked"]["raw"]);pre=audit(p);file=a.out/"replace-valid.json";file.write_text(corpus["default"]["raw"]);chooser(p,"#import-btn",file);p.locator("#consent-dialog[open]").wait_for();b(p,"#consent-cancel");same(pre,audit(p));chooser(p,"#import-btn",file);p.locator("#consent-dialog[open]").wait_for();b(p,"#consent-accept");p.wait_for_function("()=>connectorInspection.checkpoint()?.phase==='complete'");assert audit(p)["raw"]==corpus["default"]["raw"];log("actual trusted whole replacement",p,{"fileSHA":sha(file)});ctx.close()
    # Explicit QA delay of the real native File.text promise, not a fabricated user input.
    ctx,p=open_page(corpus["parked"]["raw"]);pre=audit(p);file=a.out/"delayed-file.json";file.write_text(corpus["default"]["raw"])
    p.evaluate("""k=>{const original=File.prototype.text,set=Storage.prototype.setItem;let resolve;const gate=new Promise(r=>resolve=r);window.qaDelayed={reading:false,resolve,writes:[],events:[]};File.prototype.text=async function(){qaDelayed.reading=true;await gate;return original.call(this)};Storage.prototype.setItem=function(key,value){if(this===localStorage&&key===k)qaDelayed.writes.push(value);return set.call(this,key,value)};addEventListener('storage',e=>qaDelayed.events.push({key:e.key,newValue:e.newValue,trusted:e.isTrusted}))}""",KEY);chooser(p,"#import-btn",file);p.wait_for_function("()=>qaDelayed.reading");assert not p.locator("#consent-dialog").is_visible();peer=page(ctx,False);peer.goto(url.split(PATH)[0]+"/favicon.ico");peer.evaluate("([k,v])=>localStorage.setItem(k,v)",[KEY,corpus["held"]["raw"]]);assert peer.evaluate("k=>localStorage.getItem(k)",KEY)==corpus["held"]["raw"];p.wait_for_function("()=>qaDelayed.events.some(x=>x.trusted)&&connectorInspection.unknownSaved()");q=audit(p);unknown(q);assert q["raw"]==corpus["held"]["raw"];p.evaluate("qaDelayed.resolve()");p.wait_for_function("()=>document.querySelector('#event').textContent.startsWith('Import refused')");assert not p.locator("#consent-dialog").is_visible();q=audit(p);unknown(q);assert q["raw"]==corpus["held"]["raw"] and p.evaluate("qaDelayed.writes")==[];log("explicit delayed real native file stale peer refusal",p,{"prior":pre["raw"],"peer":q["raw"],"writes":[],"events":p.evaluate("qaDelayed.events")});ctx.close()
    for name,badtext in [("whitespace"," "+corpus["default"]["raw"]),("duplicate",'{"schema":"shadow",'+corpus["default"]["raw"][1:])]:
     ctx,p=open_page([ord(x) for x in badtext],writer=False);p.wait_for_function("()=>connectorInspection.canRepair()");unknown(audit(p),True);f=download(p,"#export",name+"-forensic.bin");assert f.read_bytes()==badtext.encode("utf-16le") and raw_units(p)==[ord(x) for x in badtext];log("exact noncanonical forensic "+name,p,{"file":f.name,"sha256":sha(f)});ctx.close()
    # Genuine first native Web Lock callback; real peer direct write and readback before queued storage notification and before any public getter.
    ctx=context();p=page(ctx,False);p.add_init_script("""(([key,peerRaw])=>{if(window!==top)return;const q=window.qaFirstLease={events:[],writes:[],before:null,after:null},storageSet=Storage.prototype.setItem,request=navigator.locks.request.bind(navigator.locks);Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===key)q.writes.push(v);return storageSet.call(this,k,v)};addEventListener('storage',e=>q.events.push({key:e.key,newValue:e.newValue,trusted:e.isTrusted}),true);navigator.locks.request=(name,options,cb)=>request(name,options,async lock=>{if(name!==key||!lock)return cb(lock);const child=document.createElement('iframe');child.hidden=true;const loaded=new Promise(r=>child.addEventListener('load',r,{once:true}));child.srcdoc='<html><body>peer</body></html>';document.body.append(child);await loaded;q.before={raw:localStorage.getItem(key),events:q.events.length,lock:lock.name};q.peer=child.contentWindow.eval('localStorage.setItem('+JSON.stringify(key)+','+JSON.stringify(peerRaw)+');localStorage.getItem('+JSON.stringify(key)+')');const out=cb(lock);q.after={raw:localStorage.getItem(key),events:q.events.length,visibility:getComputedStyle(document.querySelector('#instrument')).visibility,authority:document.querySelector('#authority').textContent,mateDisabled:document.querySelector('#mate').disabled,exportDisabled:document.querySelector('#export').disabled};return out})})(%s)"""%json.dumps([KEY,corpus["default"]["raw"]]));p.goto(url,wait_until="networkidle");ready(p,False);q=p.evaluate("qaFirstLease");assert q["before"]=={"raw":None,"events":0,"lock":KEY} and q["after"]["events"]==0 and q["peer"]==q["after"]["raw"]==corpus["default"]["raw"] and q["after"]["visibility"]=="hidden" and q["after"]["mateDisabled"] and q["after"]["exportDisabled"] and "Storage changed outside lease" in q["after"]["authority"] and q["writes"]==[];unknown(audit(p));p.wait_for_function("k=>qaFirstLease.events.some(e=>e.key===k&&e.trusted)",arg=KEY);log("native first lease peer before notification",p,q);capture(p,"first-lease-peer");ctx.close()
    # Explicitly injected startup read refusal, exact prior native bytes retained.
    ctx=context();p=page(ctx,False);p.add_init_script("""(([k,v])=>{if(window!==top)return;const get=Storage.prototype.getItem,set=Storage.prototype.setItem;set.call(localStorage,k,v);window.qaDeniedStartup={raw:()=>get.call(localStorage,k),writes:[]};Storage.prototype.getItem=function(key){if(this===localStorage&&key===k)throw new DOMException('QA startup targeted read denial','SecurityError');return get.call(this,key)};Storage.prototype.setItem=function(key,value){if(this===localStorage&&key===k)qaDeniedStartup.writes.push(value);return set.call(this,key,value)}})(%s)"""%json.dumps([KEY,corpus["default"]["raw"]]));p.goto(url,wait_until="networkidle");ready(p,False);q=audit(p);unknown(q);assert p.evaluate("qaDeniedStartup.raw()")==corpus["default"]["raw"] and p.evaluate("qaDeniedStartup.writes")==[];log("injected startup denial exact prior raw",p,{"priorRaw":corpus["default"]["raw"],"writes":[]});capture(p,"startup-read-denied");ctx.close()
    ctx,p=open_page(corpus["default"]["raw"]);q=audit(p);other=page(ctx);ready(other,False);obs=audit(other);assert not obs["writable"] and not obs["lease"] and obs["raw"]==q["raw"] and obs["snapshot"]==q["snapshot"];p.close();other.close();p=page(ctx);q2=ready(p);same(q,q2);log("actual exclusive lease and explicit fresh successor",p);ctx.close()
    for direct in (False,True):
     ctx,p=open_page(corpus["default"]["raw"]);pre=audit(p)
     p.evaluate("""([key,direct])=>{const get=Storage.prototype.getItem,set=Storage.prototype.setItem;let deny=!direct;const q=window.qaDenied={writes:[],click:null,raw:()=>get.call(localStorage,key)};Storage.prototype.getItem=function(k){if(this===localStorage&&k===key&&deny)throw new DOMException('QA targeted denied-read fixture','SecurityError');return get.call(this,k)};Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===key)q.writes.push(v);return set.call(this,k,v)};if(direct)document.querySelector('#export').addEventListener('click',e=>{if(e.isTrusted){q.click={trusted:e.isTrusted,disabled:e.target.disabled};deny=true}},{capture:true,once:true})}""",[KEY,direct])
     files=[];p.on("download",lambda d:files.append(d.suggested_filename))
     if direct:p.locator("#export").click();assert p.evaluate("qaDenied.click")=={"trusted":True,"disabled":False}
     else:assert p.evaluate("()=>connectorInspection.unknownSaved()")
     q=audit(p);unknown(q);assert p.evaluate("qaDenied.raw()")==pre["raw"] and p.evaluate("qaDenied.writes")==[] and files==[];log("targeted denied export "+("trusted click" if direct else "prior observation"),p,{"raw":pre["raw"],"files":files,"writes":[]});ctx.close()
   elif a.case=="authority-gl":
    ctx,p=open_page();pre=audit(p);p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");f=a.out/"synthetic-before.png";p.locator("#instrument").screenshot(path=str(f));ev=p.evaluate("""()=>{const c=document.querySelector('#instrument'),gl=c.getContext('webgl2');return ['webglcontextlost','webglcontextrestored'].map(type=>{const e=new WebGLContextEvent(type,{cancelable:true});return {type,returned:c.dispatchEvent(e),trusted:e.isTrusted,lost:gl.isContextLost(),prevented:e.defaultPrevented}})}""");post=audit(p);same(pre,post);assert ev==[{"type":x,"returned":True,"trusted":False,"lost":False,"prevented":False} for x in ("webglcontextlost","webglcontextrestored")] and post["writable"] and post["lease"] and pre["scene"]==post["scene"];f2=a.out/"synthetic-after.png";p.locator("#instrument").screenshot(path=str(f2));assert pixel_sha(f)==pixel_sha(f2);log("synthetic GL healthy exact pixels",p,{"events":ev,"pixelSHA":pixel_sha(f),"files":[f.name,f2.name]});view(p,"front");p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");f3=a.out/"genuine-camera.png";p.locator("#instrument").screenshot(path=str(f3));assert pixel_sha(f3)!=pixel_sha(f2);same(pre,audit(p));log("genuine separate camera pixels",p,{"pixelSHA":pixel_sha(f3),"file":f3.name})
    q0=loss(p,"handling");q1=loss(p,"pulse");stationary(q0,q1);assert q0["metrics"]["plugLocal"]==q1["metrics"]["plugLocal"] and q0["metrics"]["receiverCableExit"]==q1["metrics"]["receiverCableExit"] and q1["checkpoint"]["phase"]=="held";q2=act(p,"recover");one(q1,q2,"recover");stationary(q1,q2);q3=motion(p,"handling",lambda:b(p,"#mate","unmate"));stationary(q2,q3);assert q3["metrics"]["plugLocal"][2]==.048 and q3["metrics"]["receiverCableExit"][2]==.077 and not q3["checkpoint"]["linked"] and q3["writable"];log("same source repeated native restore then explicit path change",p,{"handlingRestored":q0,"pulseRestored":q1,"recovered":q2,"unmated":q3});ctx.close()
    for fault in ("native-full","injected-hold"):
     ctx,p=open_page(corpus["held"]["raw"]);act(p,"recover");loss(p,"pulse",fault);ctx.close()
    # Native restoration pre-capture listener from the actual distinct peer document.
    ctx=context();p=page(ctx,False);seed(ctx,corpus["parked"]["raw"]);p.add_init_script("""(([key,peerRaw])=>{if(window!==top)return;const q=window.qaRestorePeer={events:[],writes:[],before:null,after:null,peer:null};const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===key&&sessionStorage.getItem('qa-seeded'))q.writes.push(v);return set.call(this,k,v)};addEventListener('storage',e=>q.events.push({key:e.key,newValue:e.newValue,trusted:e.isTrusted}),true);document.addEventListener('DOMContentLoaded',()=>{const child=document.createElement('iframe');child.hidden=true;child.addEventListener('load',()=>q.childReady=true,{once:true});child.srcdoc='<html><body>restore peer</body></html>';document.body.append(child);const c=document.querySelector('#instrument');c.addEventListener('webglcontextrestored',e=>{if(!e.isTrusted||c.getContext('webgl2').isContextLost()||!q.armed)return;q.before={raw:localStorage.getItem(key),events:q.events.length,trusted:e.isTrusted,nativeLost:c.getContext('webgl2').isContextLost()};q.peer=child.contentWindow.eval('localStorage.setItem('+JSON.stringify(key)+','+JSON.stringify(peerRaw)+');localStorage.getItem('+JSON.stringify(key)+')')},{capture:true})},{once:true})})(%s)"""%json.dumps([KEY,corpus["default"]["raw"]]));p.goto(url,wait_until="networkidle");ready(p);p.wait_for_function("()=>qaRestorePeer.childReady");pre=audit(p)
    p.evaluate("""()=>{const c=document.querySelector('#instrument'),gl=c.getContext('webgl2'),q=qaRestorePeer;q.armed=true;c.addEventListener('webglcontextrestored',e=>{q.after={raw:localStorage.getItem('%s'),events:q.events.length,trusted:e.isTrusted,nativeLost:gl.isContextLost(),visibility:getComputedStyle(c).visibility,authority:document.querySelector('#authority').textContent,exportDisabled:document.querySelector('#export').disabled}},{once:true});window.qaLoss=gl.getExtension('WEBGL_lose_context');qaLoss.loseContext()}"""%KEY);p.wait_for_function("()=>!connectorInspection.writable()&&connectorInspection.scene()===null");lost=audit(p);same(pre,lost);assert lost["lease"]
    ev=p.evaluate("""()=>{const c=document.querySelector('#instrument'),gl=c.getContext('webgl2'),e=new WebGLContextEvent('webglcontextrestored',{cancelable:true});return {returned:c.dispatchEvent(e),trusted:e.isTrusted,lost:gl.isContextLost(),prevented:e.defaultPrevented}}""");assert ev=={"returned":True,"trusted":False,"lost":True,"prevented":False};same(lost,audit(p));log("synthetic premature restore refused",p,ev)
    p.evaluate("qaLoss.restoreContext()");p.wait_for_function("()=>qaRestorePeer.after!==null");q=p.evaluate("qaRestorePeer");log("actual restore peer before queued notification",p,{"prior":pre,"lost":lost,"peer":q});assert q["before"]=={"raw":pre["raw"],"events":0,"trusted":True,"nativeLost":False} and q["peer"]==q["after"]["raw"]==corpus["default"]["raw"] and q["after"]["events"]==0 and q["after"]["trusted"] and not q["after"]["nativeLost"] and q["after"]["visibility"]=="hidden" and q["after"]["exportDisabled"] and "Storage changed outside lease" in q["after"]["authority"] and q["writes"]==[]
    unknown(audit(p));p.wait_for_function("k=>qaRestorePeer.events.some(e=>e.key===k&&e.trusted)",arg=KEY);capture(p,"restore-peer-before-notification");ctx.close()
    ctx,p=open_page(corpus["parked"]["raw"]);pre=audit(p);quota=p.evaluate("""()=>{let lo=0,hi=6000000;while(lo+1<hi){const m=(lo+hi)>>1;try{localStorage.setItem('qa-quota','q'.repeat(m));lo=m}catch(e){if(e.name!=='QuotaExceededError')throw e;hi=m}}localStorage.setItem('qa-quota','q'.repeat(lo));let refused=false;try{localStorage.setItem('qa-quota','q'.repeat(hi))}catch(e){if(e.name!=='QuotaExceededError')throw e;refused=true}return {lo,hi,refused,length:localStorage.getItem('qa-quota').length}}""");q=b(p,"#mate");same(pre,q);assert quota["hi"]-quota["lo"]==1 and quota["refused"] and quota["length"]==quota["lo"] and not q["writable"] and "Storage hold" in q["authority"];log("native growing quota original raw intact",p,quota);ctx.close()
   elif a.case=="integrity":
    for filename in ("connector-bench.glb","solver.mjs"):
     ctx=context();seed(ctx,corpus["default"]["raw"]);p=page(ctx,False,integrity=True)
     p.route("**/equipment/16-13/"+filename,lambda route:route.fulfill(status=200,content_type="application/octet-stream",body=b"QA intentionally wrong source bytes"))
     p.add_init_script("window.qaIntegrityWrites=[];window.qaUnhandled=[];addEventListener('unhandledrejection',e=>qaUnhandled.push(String(e.reason)));const qaSet=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==="+json.dumps(KEY)+"&&sessionStorage.getItem('qa-seeded'))qaIntegrityWrites.push(v);return qaSet.call(this,k,v)}")
     p.goto(url,wait_until="networkidle");p.wait_for_function("()=>document.querySelector('#event').textContent.includes('No writer or substitute')");q=audit(p);assert q["snapshot"] is None and q["raw"]==corpus["default"]["raw"] and q["canvasVisibility"]=="hidden" and q["exportDisabled"] and p.evaluate("qaIntegrityWrites")==[] and p.evaluate("qaUnhandled")==[];probe=url.split(PATH)[0]+"/favicon.ico";pageId=r["pages"][-1]["pageId"];serverStart=len(r["responses"]);pageIconBefore=sum(x["pageId"]==pageId and x["url"]==probe for x in r["browserRequests"]);row={"filename":filename,"pageId":pageId,"mode":"independent-localhost-http-not-browser-page-or-automatic","method":"GET","before":q,"actual":None};r.setdefault("explicitFavicon",[]).append(row);persist()
     # Playwright 1.57 marks exact /favicon.ico URLs as favicon even for
     # JS fetch; active route interception intentionally aborts them before
     # reporting. This separate real loopback GET measures only the server
     # asset, not a browser page/automatic favicon request.
     opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
     with opener.open(urllib.request.Request(probe,method="GET",headers={"Cache-Control":"no-cache"}),timeout=10) as response:
      data=response.read();icon={"url":response.geturl(),"status":response.status,"bytes":len(data),"sha256":hashlib.sha256(data).hexdigest()}
     row.update(actual=icon,serverResponses=r["responses"][serverStart:],pageIconRequestsBefore=pageIconBefore,pageIconRequestsAfter=sum(x["pageId"]==pageId and x["url"]==probe for x in r["browserRequests"]),after=audit(p),writes=p.evaluate("qaIntegrityWrites"),unhandled=p.evaluate("qaUnhandled"));persist()
     assert icon=={"url":probe,"status":200,"bytes":2630,"sha256":FAVICON_SHA} and row["writes"]==row["unhandled"]==[] and row["serverResponses"].count({"path":"/favicon.ico","status":200})==1 and row["pageIconRequestsAfter"]==pageIconBefore;same(q,row["after"]);log("actual source digest refusal "+filename,p,{"noUnhandled":True,"noWrites":True});capture(p,"tamper-"+filename);ctx.close()
   browser.close()
  check_provenance();r["pass"]=True
 finally:
  r["staleGLWarnings"]=[x for x in r["console"] if any(k in x["text"].lower() for k in STALE_GL)];persist();srv.shutdown()
if __name__=="__main__":main()
