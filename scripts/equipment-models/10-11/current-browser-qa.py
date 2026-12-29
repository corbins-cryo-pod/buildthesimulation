#!/usr/bin/env python3
"""Prospective raw standalone MaxOne actual browser evidence; no hardware/XR claim."""
import argparse,functools,hashlib,http.server,json,pathlib,threading,math,time
from playwright.sync_api import sync_playwright
from PIL import Image
KEY="bts.instrument.10-11.current.v1";PATH="/equipment-prototypes/10-11/current/";REF=16426;PAIR=[REF,REF+1]
KNOWN_WAVE="c78a2fc85284004db1e537699c3d2a9d6ee2f1747f416165038150f09135e7a5";KNOWN_MAP="351ec5f64c8daf4686f1b83a4a215ccc282397636764dd623727adcd2126ad10"
GROUPS={"broad":{"whole":.63,"front":.62,"rear":.62,"side":.50,"top":.64},"macros":{"hub":.32,"ports":.32,"recorder":.21,"ring":.039,"sensor":.012},"dark":{"whole":.63}}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def pixel_sha(p):
 with Image.open(p) as im:return hashlib.sha256(im.convert("RGBA").tobytes()).hexdigest()
def audit(p):
 return p.evaluate("""()=>{const x=window.maxoneInspection;let raw=null,readError=null;try{raw=localStorage.getItem('%s')}catch(e){readError=e.message}const d=x?.diagnostic()??null,q=d?.originalOutput;const summary=d?{schema:d.schema,authoritative:d.authoritative,handoffAllowed:d.handoffAllowed,physicalMeasurement:d.physicalMeasurement,request:d.request,routes:q.channels.map(c=>c.index),marker:q.mapV[16426],neighbor:q.mapV[16427],unacquired:q.mapV.filter(v=>v===null).length,zero:q.mapV.filter(v=>v===0).length,nonzero:q.mapV.filter(v=>v!==null&&v!==0).length,markerSample:q.channels.find(c=>c.index===16426)?.samplesV?.[80]??null,sampleCount:q.channels[0]?.samplesV.length??null,dtS:q.dtS}:null;const m=document.querySelector('#site-map');return {snapshot:x?.snapshot()??null,checkpoint:x?.checkpoint()??null,scene:x?.scene()??null,metrics:x?.metrics()??null,diagnostic:summary,knownArtifact:x?.knownArtifact()??null,knownChecked:x?.knownChecked()??false,writable:x?.writable()??false,lease:x?.leaseHeld()??false,unknown:x?.unknownSaved()??null,corrupt:x?.corrupt()??null,canRepair:x?.canRepair()??false,busy:x?.busy()??false,lastFrame:x?.lastFrame()??null,lastInput:x?.lastInput()??null,status:document.querySelector('#event')?.textContent,authority:document.querySelector('#authority')?.textContent,raw,readError,scroll:[scrollX,scrollY],viewport:[innerWidth,innerHeight],mapDisabled:m?.getAttribute('aria-disabled'),mapNonzero:m?[...m.getContext('2d').getImageData(0,0,220,120).data].some(v=>v!==0):null,canvasVisibility:getComputedStyle(document.querySelector('#instrument')).visibility,exportDisabled:document.querySelector('#export').disabled,outputDisabled:document.querySelector('#export-result').disabled}}"""%KEY)
def ready(p,writer=True):p.wait_for_function("w=>window.maxoneInspection&&(!w||maxoneInspection.writable())",arg=writer,timeout=30000);return audit(p)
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
def physical(p,target,want,records,index=None,expect=None):
 row={"kind":"source-ray","target":target,"index":index,"before":audit(p)};records.append(row)
 try:
  p.locator("#instrument").scroll_into_view_if_needed();t=p.evaluate("([n,i])=>maxoneInspection.project(n,i??16426)",[target,index]);row["projection"]=t;assert t and all(-1<=v<=1 for v in t["ndc"])
  o=p.evaluate("([x,y])=>({inside:x>=0&&x<innerWidth&&y>=0&&y<innerHeight,canvas:document.elementFromPoint(x,y)===document.querySelector('#instrument')})",[t["x"],t["y"]]);row["owner"]=o;assert o["inside"] and o["canvas"]
  h=p.evaluate("([x,y])=>maxoneInspection.firstHit(x,y)",[t["x"],t["y"]]);row["hit"]=h;assert h and h["action"]==want,(target,h)
  if want=="focus":assert h["name"]=="SENSING_AREA" and h["source"] and h["value"]==index
  if want=="mount":assert h["name"]=="PSM_RING" and h["source"]
  if want=="run":assert h["name"]=="DETAIL / authored replay plaque physical button" and h["authored"] and not h["source"]
  arm(p,"#instrument",["pointerdown","pointerup"]);p.mouse.click(t["x"],t["y"])
 finally:row["events"]=take(p);row["after"]=audit(p)
 assert [e["type"] for e in row["events"]]==["pointerdown","pointerup"] and all(e["trusted"] and e["target"] and e["primary"] and e["button"]==0 and e["pointerType"]=="mouse" and abs(e["x"]-t["x"])<=1 and abs(e["y"]-t["y"])<=1 for e in row["events"])
 if expect:
  one(row["before"],row["after"],expect);last=row["after"]["lastInput"];assert last["trusted"] and last["origin"]=="mouse" and last["hit"]["name"]==h["name"] and last["hit"]["action"]==h["action"]
  if want=="focus":assert last["hit"]["value"]==index and row["after"]["snapshot"]["state"]["focus"]==index
 if want is None:same(row["before"],row["after"])
 return row["after"]
def arm_frames(p,operation,delay=False):
 p.evaluate("""([kind,delay])=>{if(window.qaFrames)throw Error('observer exists');const initial=maxoneInspection.metrics(),baseline=maxoneInspection.lastFrame(),checkpoint=maxoneInspection.checkpoint();if(!initial||!checkpoint||maxoneInspection.busy())throw Error('observer requires idle known source');const q={active:true,frames:[],initial,baseline,baselineSequence:checkpoint.sequence,baselineMounted:checkpoint.mounted,operation:kind,expectedSequence:checkpoint.sequence+(kind==='run'?1:0),id:null,delay:null};function sample(t){if(!q.active)return;const m=maxoneInspection.metrics(),busy=maxoneInspection.busy(),last=maxoneInspection.lastFrame(),checkpoint=maxoneInspection.checkpoint();q.frames.push({timestamp:t,observed:performance.now(),busy,last,checkpoint,chip:m?.chipUUID??null,sensor:m?.sensorUUID??null,chipDelta:m?.chipDelta??null});const fresh=last?.kind===kind&&last.timestamp>(baseline?.timestamp??-1)&&checkpoint?.sequence===q.baselineSequence&&(kind==='run'?checkpoint.phase==='running':checkpoint.mounted!==q.baselineMounted)&&last.chipUUID===initial.chipUUID&&last.sensorUUID===initial.sensorUUID;if(delay&&!q.delay&&busy&&fresh&&last.fraction<1/3){const start=performance.now(),duration=kind==='handling'?1800:1125;q.delay={observerTimestamp:t,sourceTimestamp:last.timestamp,sourceFraction:last.fraction,observedBefore:start,observedAfter:null,targetMs:duration};while(performance.now()<start+duration){}q.delay.observedAfter=performance.now()}q.id=requestAnimationFrame(sample)}window.qaFrames=q;q.id=requestAnimationFrame(sample)}""",[operation,delay])
def await_current_terminal(p):
 p.wait_for_function("""()=>{const q=window.qaFrames,t=maxoneInspection.lastFrame(),c=maxoneInspection.checkpoint();return !!(q&&t&&c&&!maxoneInspection.busy()&&t.kind===q.operation&&t.timestamp>(q.baseline?.timestamp??-1)&&t.fraction===1&&c.sequence===q.expectedSequence&&(q.operation==='run'?c.phase==='complete':c.mounted!==q.baselineMounted)&&t.chipUUID===q.initial.chipUUID&&t.sensorUUID===q.initial.sensorUUID&&q.frames.some(x=>!x.busy&&x.timestamp>t.timestamp&&x.last?.timestamp===t.timestamp&&x.last?.kind===q.operation&&x.last.fraction===1&&x.checkpoint?.sequence===q.expectedSequence&&(q.operation==='run'?x.checkpoint.phase==='complete':x.checkpoint.mounted!==q.baselineMounted)&&x.chip===q.initial.chipUUID&&x.sensor===q.initial.sensorUUID))}""",timeout=30000)
def take_frames(p):return p.evaluate("()=>{const q=window.qaFrames;if(!q)return null;q.active=false;cancelAnimationFrame(q.id);delete window.qaFrames;return {initial:q.initial,baseline:q.baseline,baselineSequence:q.baselineSequence,baselineMounted:q.baselineMounted,operation:q.operation,expectedSequence:q.expectedSequence,frames:q.frames,delay:q.delay}}")
def current_frames(w,kind):
 a,b=w["before"],w["terminal"];base=w["baseline"];threshold=base["timestamp"] if base else -1;expected=a["checkpoint"]["sequence"]+(1 if kind=="run" else 0);assert w["baselineMounted"]==a["checkpoint"]["mounted"] and w["operation"]==kind and w["baselineSequence"]==a["checkpoint"]["sequence"] and w["expectedSequence"]==expected and base==a["lastFrame"]
 t=b["lastFrame"];assert t and t["kind"]==kind and t["timestamp"]>threshold and t["fraction"]==1 and b["checkpoint"]["sequence"]==expected and not b["busy"]
 if kind=="run":assert b["checkpoint"]["phase"]=="complete"
 else:assert b["checkpoint"]["mounted"]!=a["checkpoint"]["mounted"]
 frames=[x for x in w["frames"] if x["last"] and x["last"]["kind"]==kind and x["last"]["timestamp"]>threshold and x["checkpoint"] and ((x["checkpoint"]["phase"]=="running" and x["checkpoint"]["sequence"]==a["checkpoint"]["sequence"] or x["checkpoint"]["phase"]=="complete" and x["checkpoint"]["sequence"]==expected) if kind=="run" else x["checkpoint"]["sequence"]==expected and x["checkpoint"]["mounted"]!=a["checkpoint"]["mounted"])]
 assert any(not x["busy"] and x["timestamp"]>t["timestamp"] and x["last"]==t and x["checkpoint"]==b["checkpoint"] and x["chip"]==b["metrics"]["chipUUID"] and x["sensor"]==b["metrics"]["sensorUUID"] for x in frames)
 # Keep every passive callback. Equal timestamps are admissible only for
 # two identical idle prearm observations before the actual new source epoch.
 seen_current=False
 for x,y in zip(w["frames"],w["frames"][1:]):
  seen_current=seen_current or x in frames
  assert y["timestamp"]>=x["timestamp"] and y["observed"]>=x["observed"]
  if y["timestamp"]==x["timestamp"]:
   assert not seen_current and y not in frames and not x["busy"] and not y["busy"] and x["checkpoint"]==y["checkpoint"]==a["checkpoint"] and x["last"]==y["last"]==base and x["chip"]==y["chip"]==a["metrics"]["chipUUID"] and x["sensor"]==y["sensor"]==a["metrics"]["sensorUUID"] and x["chipDelta"]==y["chipDelta"]==a["metrics"]["chipDelta"]
 assert all(y["timestamp"]>x["timestamp"] and y["observed"]>x["observed"] for x,y in zip(frames,frames[1:]))
 src=[]
 for x in frames:
  y=x["last"];assert x["chip"]==a["metrics"]["chipUUID"] and x["sensor"]==a["metrics"]["sensorUUID"] and y["chipUUID"]==x["chip"] and y["sensorUUID"]==x["sensor"]
  if not src or src[-1]["timestamp"]!=y["timestamp"]:src.append(y)
 assert src[-1]==t
 if w["delay"]:assert any(y["timestamp"]==w["delay"]["sourceTimestamp"] and y["fraction"]==w["delay"]["sourceFraction"] for y in src)
 return src,frames
def wait_idle(p):p.wait_for_function("()=>!maxoneInspection.busy()",timeout=30000)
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
 ap=argparse.ArgumentParser();ap.add_argument("--public",type=pathlib.Path,required=True);ap.add_argument("--out",type=pathlib.Path,required=True);ap.add_argument("--chrome",required=True);ap.add_argument("--revision",required=True);ap.add_argument("--suite",choices=["normal","visual","authority"],required=True);ap.add_argument("--visual-group",choices=list(GROUPS)+["narrow"]);ap.add_argument("--authority-group",choices=["raw","consent","gl"]);ap.add_argument("--headful",action="store_true");a=ap.parse_args();assert (a.suite=="visual")==bool(a.visual_group) and (a.suite=="authority")==bool(a.authority_group);a.out.mkdir(parents=True,exist_ok=True)
 r={"revision":a.revision,"suite":a.suite,"visualGroup":a.visual_group,"authorityGroup":a.authority_group,"headfulRequested":a.headful,"chromePath":a.chrome,"scope":"raw-public-standalone-loopback-not-production","pass":False,"captures":[],"actions":[],"groups":[],"comparisons":[],"pageErrors":[],"consoleErrors":[],"responses":[],"browserRequests":[],"browserResponses":[],"browserFailures":[],"navigations":[],"pageNavigations":[],"pages":[],"console":[]};start=time.monotonic()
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
 def ray(p,n,w,index=None,expect=None):
  try:return physical(p,n,w,r["actions"],index,expect)
  finally:persist()
 def download(p,sel,name):
  with p.expect_download() as d:b(p,sel)
  f=a.out/name;d.value.save_as(str(f));return f
 def chooser(p,sel,f):
  with p.expect_file_chooser() as c:b(p,sel)
  c.value.set_files(str(f))
 def stage(p):b(p,'button[data-act="pair"]',"routes")
 def setroutes(p,values,valid=True):
  pre=audit(p);p.locator("#route-input").fill(",".join(map(str,values)));q=b(p,"#apply-routes","routes" if valid else None)
  if valid:assert q["snapshot"]["state"]["routes"]==values
  else:same(pre,q);assert "Refused" in q["status"]
 def move(p,ring=True,delay=True):
  seated=audit(p)["checkpoint"]["mounted"];view(p,"ring" if seated else "tray");before=audit(p);arm_frames(p,"handling",delay)
  try:
   if ring:ray(p,"chip","mount",expect="mount")
   else:act(p,"mount")
   await_current_terminal(p)
  finally:
   w=take_frames(p);w.update(before=before,terminal=audit(p),direction="park" if seated else "seat");r.setdefault("transferWitnesses",[]).append(w);persist()
  end=w["terminal"];one(before,end,"mount");assert end["checkpoint"]["mounted"] is not seated and end["metrics"]["chipUUID"]==before["metrics"]["chipUUID"] and end["metrics"]["sensorUUID"]==before["metrics"]["sensorUUID"]
  src,f=current_frames(w,"handling")
  assert len(src)>=4 and all(any(y["fraction"]==v for y in src) for v in [0,1/3,2/3,1]) and all(y["timestamp"]>x["timestamp"] for x,y in zip(src,src[1:]))
  assert all(x["chipUUID"]==before["metrics"]["chipUUID"] and x["sensorUUID"]==before["metrics"]["sensorUUID"] for x in src)
  target=[.103,-.021,.017] if seated else [0,0,0];assert max(abs(x-y) for x,y in zip(end["metrics"]["chipDelta"],target))<1e-12
  if delay:assert w["delay"] and w["delay"]["observedAfter"]-w["delay"]["observedBefore"]>=1800 and max(y["timestamp"]-x["timestamp"] for x,y in zip(src,src[1:]))>=1000 and max(y["timestamp"]-x["timestamp"] for x,y in zip(f,f[1:]))>=1000
  return end
 def complete(p,name,plaque=True,delay=False):
  view(p,"top");pre=audit(p);arm_frames(p,"run",delay)
  try:
   if plaque:ray(p,"replay","run",expect="run")
   else:act(p,"run")
   await_current_terminal(p)
  finally:
   w=take_frames(p);w.update(name=name,before=pre,terminal=audit(p));r.setdefault("runWitnesses",[]).append(w);persist()
  end=w["terminal"];src,f=current_frames(w,"run")
  j=pre["snapshot"]["journal"];k=end["snapshot"]["journal"];assert k[:-2]==j and [x["type"] for x in k[-2:]]==["run","complete"] and [x["seq"] for x in k[-2:]]==[len(j)+1,len(j)+2] and json.loads(end["raw"])==end["snapshot"]
  assert len(src)>=2 and src[-1]["fraction"]==1 and all(y["timestamp"]>x["timestamp"] for x,y in zip(src,src[1:])) and all(x["chipUUID"]==w["initial"]["chipUUID"] and x["sensorUUID"]==w["initial"]["sensorUUID"] for x in src)
  if delay:assert w["delay"] and w["delay"]["observedAfter"]-w["delay"]["observedBefore"]>=1125 and max(y["timestamp"]-x["timestamp"] for x,y in zip(src,src[1:]))>=1000 and max(y["timestamp"]-x["timestamp"] for x,y in zip(f,f[1:]))>=1000
  assert end["snapshot"]["journal"][-1]["type"]=="complete" and end["diagnostic"]["authoritative"] is False and end["diagnostic"]["handoffAllowed"] is False and end["diagnostic"]["physicalMeasurement"] is False
  return end
 def interrupt(p,kind):
  assert kind in ("stop","hold");run_sel='button[data-act="run"]';end_sel=f'button[data-act="{kind}"]'
  p.locator(run_sel).scroll_into_view_if_needed();p.locator(end_sel).scroll_into_view_if_needed()
  pre=audit(p);assert pre["checkpoint"]["phase"]=="idle" and not pre["busy"] and pre["writable"] and pre["lease"]
  row={"kind":kind,"before":pre};r.setdefault("interruptWitnesses",[]).append(row);persist()
  # Both real buttons and their viewport points are fixed before the first pointer.
  q=p.evaluate("""([selectors,key])=>{if(window.qaInterrupt)throw Error('observer exists');const controller=new AbortController(),points={},events=[];const sample=()=>{const a=maxoneInspection;return {raw:localStorage.getItem(key),snapshot:a.snapshot(),checkpoint:a.checkpoint(),lastFrame:a.lastFrame(),busy:a.busy(),writable:a.writable(),lease:a.leaseHeld(),status:document.querySelector('#event').textContent}};for(const sel of selectors){const el=document.querySelector(sel),b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;points[sel]={x,y,owner:document.elementFromPoint(x,y)===el,disabled:el.disabled,inside:x>=0&&x<innerWidth&&y>=0&&y<innerHeight};for(const type of ['pointerdown','pointerup','click'])el.addEventListener(type,e=>{const row={selector:sel,type:e.type,trusted:e.isTrusted,target:e.target===el,primary:e.isPrimary??null,button:e.button??null,x:e.clientX??null,y:e.clientY??null,pointerType:e.pointerType??null,disabled:el.disabled,observed:performance.now()};if(type==='click')row.before=sample();events.push(row)},{capture:true,passive:true,signal:controller.signal})}window.qaInterrupt={controller,points,events,initial:sample(),sourceWitness:null};return {points,initial:window.qaInterrupt.initial}}""",[[run_sel,end_sel],KEY]);row.update(q);persist()
  try:
   for point in q["points"].values():assert point["inside"] and point["owner"]
   assert not q["points"][run_sel]["disabled"] and q["points"][end_sel]["disabled"]
   same(pre,q["initial"])
   p.mouse.click(q["points"][run_sel]["x"],q["points"][run_sel]["y"])
   # Wait only for an actual first fresh source animation and enabled real control.
   # No artificial RAF, clock/DOM changes, full audit or scroll between input events.
   p.wait_for_function("""([sel,key])=>{const q=window.qaInterrupt,a=maxoneInspection,t=a.lastFrame(),c=a.checkpoint(),el=document.querySelector(sel),pt=q.points[sel];if(!(a.busy()&&c?.phase==='running'&&c.sequence===q.initial.checkpoint.sequence&&t?.kind==='run'&&t.timestamp>(q.initial.lastFrame?.timestamp??-1)&&t.fraction<1&&!el.disabled&&document.elementFromPoint(pt.x,pt.y)===el))return false;q.sourceWitness={raw:localStorage.getItem(key),snapshot:a.snapshot(),checkpoint:c,lastFrame:t,busy:a.busy(),writable:a.writable(),lease:a.leaseHeld(),status:document.querySelector('#event').textContent,observed:performance.now(),owner:true,enabled:true};return true}""",arg=[end_sel,KEY],timeout=30000)
   p.mouse.click(q["points"][end_sel]["x"],q["points"][end_sel]["y"])
  finally:
   z=p.evaluate("()=>{const q=window.qaInterrupt;q.controller.abort();delete window.qaInterrupt;return {events:q.events,sourceWitness:q.sourceWitness}}");row.update(z,after=audit(p));persist()
  ends={"stop":"stopped","hold":"held"};by={sel:[e for e in row["events"] if e["selector"]==sel] for sel in (run_sel,end_sel)}
  for sel,ev in by.items():
   point=q["points"][sel];assert [e["type"] for e in ev]==["pointerdown","pointerup","click"] and all(e["trusted"] and e["target"] and e["button"]==0 and e["pointerType"]=="mouse" and abs(e["x"]-point["x"])<=1 and abs(e["y"]-point["y"])<=1 and not e["disabled"] for e in ev) and all(e["primary"] for e in ev[:2])
  first=by[run_sel][-1]["before"];second=by[end_sel][-1]["before"];source=row["sourceWitness"];post=row["after"];same(pre,first);one(first,source,"run");same(source,second);one(second,post,kind)
  assert source["checkpoint"]["phase"]==second["checkpoint"]["phase"]=="running" and source["busy"] and second["busy"] and source["writable"] and second["writable"] and source["lease"] and second["lease"] and source["enabled"] and source["owner"]
  assert source["lastFrame"]["kind"]==second["lastFrame"]["kind"]=="run" and source["lastFrame"]["timestamp"]<=second["lastFrame"]["timestamp"] and second["lastFrame"]["fraction"]<1 and source["observed"]<=by[end_sel][-1]["observed"]
  assert all(z["lastFrame"]["chipUUID"]==pre["metrics"]["chipUUID"] and z["lastFrame"]["sensorUUID"]==pre["metrics"]["sensorUUID"] for z in (source,second)) and post["metrics"]["chipUUID"]==pre["metrics"]["chipUUID"] and post["metrics"]["sensorUUID"]==pre["metrics"]["sensorUUID"]
  assert post["checkpoint"]["phase"]==ends[kind] and post["checkpoint"]["sequence"]==pre["checkpoint"]["sequence"] and not post["busy"] and post["writable"] and post["lease"] and post["lastFrame"] is None
  r["actions"].extend([{"kind":"button","selector":run_sel,"before":pre,"after":source,"events":[by[run_sel][-1]],"pointerEvents":by[run_sel][:2],"prearmed":True},{"kind":"button","selector":end_sel,"before":second,"after":post,"events":[by[end_sel][-1]],"pointerEvents":by[end_sel][:2],"prearmed":True}]);persist();return post
 def late_disabled(p):
  pre=audit(p);q=p.evaluate("""()=>{const events=[],controller=new AbortController(),states={};for(const k of ['stop','hold']){const e=document.querySelector('button[data-act="'+k+'"]');states[k]={disabled:e.disabled};for(const t of ['pointerdown','pointerup','click'])e.addEventListener(t,x=>events.push({type:x.type,trusted:x.isTrusted}),{capture:true,passive:true,signal:controller.signal})}window.qaLate={events,controller};return states}""");after=audit(p);events=p.evaluate("()=>{const q=window.qaLate;q.controller.abort();delete window.qaLate;return q.events}");r["lateDisabled"]={"before":pre,"after":after,"dom":q,"events":events,"attemptedClick":False};persist();same(pre,after);assert pre["checkpoint"]["phase"]=="complete" and q=={"stop":{"disabled":True},"hold":{"disabled":True}} and events==[]
 def chart(p,name):
  p.locator("#curve").scroll_into_view_if_needed();p.evaluate("document.fonts.ready")
  q=p.evaluate("""()=>{const svg=document.querySelector('#curve'),rect=e=>{const b=e.getBoundingClientRect();return {left:b.left,right:b.right,top:b.top,bottom:b.bottom,w:b.width,h:b.height}};const c=document.createElement('canvas').getContext('2d');const labels=[...svg.querySelectorAll('text')].map(e=>{const st=getComputedStyle(e),m=e.getScreenCTM();c.font=st.font;const a=c.measureText(e.textContent);return {text:e.textContent,rect:rect(e),font:st.font,visible:st.visibility==='visible',inkCSS:(a.actualBoundingBoxAscent+a.actualBoundingBoxDescent)*Math.hypot(m.c,m.d),matrix:[m.a,m.b,m.c,m.d,m.e,m.f]}});const d=maxoneInspection.diagnostic(),s=maxoneInspection.snapshot().state,presentation=svg.dataset.chartPresentation,actualWidth=rect(svg).w,n=presentation==='compact',L=n?{left:62,right:344,top:62,bottom:278}:{left:74,right:678,top:62,bottom:278};const ch=d.originalOutput.channels.slice(0,4),extra=d.originalOutput.channels.find(x=>x.index===s.focus);if(extra&&!ch.some(x=>x.index===extra.index))ch.push(extra);const hi=Math.max(120,...ch.flatMap(c=>c.samplesV.map(v=>v*1e6))),X=t=>L.left+t/8*(L.right-L.left),Y=v=>L.bottom-v/hi*(L.bottom-L.top);return {rect:rect(svg),viewBox:svg.getAttribute('viewBox'),narrow:n,presentation,actualWidth,domain:{timeMs:[0,8],voltageUv:[0,hi],left:L.left,right:L.right,top:L.top,bottom:L.bottom},lines:[...svg.querySelectorAll('line')].map(e=>['x1','y1','x2','y2'].map(k=>Number(e.getAttribute(k)))),sourceTraces:ch.map(q=>({index:q.index,samplesV:q.samplesV,dtS:d.originalOutput.dtS,expectedPath:q.samplesV.map((v,i)=>(i?'L':'M')+X(i*d.originalOutput.dtS*1000).toFixed(3)+' '+Y(v*1e6).toFixed(3)).join(' ')})),labels,paths:[...svg.querySelectorAll('path')].map(e=>e.getAttribute('d')),table:[...document.querySelectorAll('#result-table th')].map(e=>e.textContent),rows:document.querySelectorAll('#result-table tbody tr').length,legend:[...document.querySelectorAll('#chart-key span')].map(e=>e.textContent),fonts:[...document.fonts].map(f=>({family:f.family,status:f.status})),background:maxoneInspection.scene().background}}""")
  f=a.out/(name+"-chart.png");p.locator("#curve").screenshot(path=str(f));q.update(file=f.name,sha256=sha(f),pixelSHA256=pixel_sha(f),audit=audit(p),minimumInkCSS=9);r.setdefault("charts",[]).append(q);persist()
  try:
   text=[x["text"] for x in q["labels"]];assert text.count("Synthetic voltage (µV)")==text.count("Time (ms)")==1 and "20 kS/s · exact source samples" in text
   assert all(x["visible"] and x["rect"]["w"]>0 and x["rect"]["h"]>0 for x in q["labels"])
   for i,x in enumerate(q["labels"]):
    v=x["rect"];assert q["rect"]["left"]-1<=v["left"]<=v["right"]<=q["rect"]["right"]+1 and q["rect"]["top"]-1<=v["top"]<=v["bottom"]<=q["rect"]["bottom"]+1
    for y in q["labels"][i+1:]:
     z=y["rect"];assert not (min(v["right"],z["right"])-max(v["left"],z["left"])>1 and min(v["bottom"],z["bottom"])-max(v["top"],z["top"])>1)
   assert len(q["paths"])==len(q["legend"]) and q["table"]==["Route","Site","X / Y (µm)","Peak (µV)"] and any(x["family"].strip("\"'")=="BTS Gothic" and x["status"]=="loaded" for x in q["fonts"])
   assert min(x["inkCSS"] for x in q["labels"])>=9,[(x["text"],x["inkCSS"]) for x in q["labels"]]
   assert q["viewBox"]==("0 0 360 330" if q["narrow"] else "0 0 720 330") and len(q["lines"])==10 and len(text)==13
   assert text[:10]==[v for i in range(5) for v in [str(round(q["domain"]["voltageUv"][1]*i/4)),str(2*i)]]
   assert q["paths"]==[x["expectedPath"] for x in q["sourceTraces"]] and all(len(x["samplesV"])==161 and x["dtS"]==.00005 for x in q["sourceTraces"])
   expected="compact" if q["rect"]["w"]<=540 else "intermediate" if q["rect"]["w"]<=720 else "wide";font={"compact":"15px","intermediate":"17px","wide":"11px"}[expected]
   assert q["presentation"]==expected and q["actualWidth"]==q["rect"]["w"] and q["narrow"]==(expected=="compact") and all(font in x["font"] and "BTS Gothic" in x["font"] for x in q["labels"])

  except AssertionError as e:r.setdefault("chartFailures",[]).append({"name":name,"error":repr(e)});persist()
 def known_bytes(p,prefix):
  p.wait_for_function("()=>maxoneInspection.knownChecked()");actual=p.evaluate("()=>{const d=maxoneInspection.diagnostic();return {map:JSON.stringify(d.originalOutput),wave:JSON.stringify(d.waveform)+'\\n'}}")
  mf=a.out/(prefix+"-map-compact.json");wf=a.out/(prefix+"-wave-actual.json");mf.write_bytes(actual["map"].encode("utf-8"));wf.write_bytes(actual["wave"].encode("utf-8"));mh=sha(mf);wh=sha(wf);q=audit(p);key="knownActual" if prefix=="known" else "narrowKnownActual"
  z={"mapFile":mf.name,"waveFile":wf.name,"mapSHA":mh,"waveSHA":wh,"mapBytes":mf.stat().st_size,"waveBytes":wf.stat().st_size,"artifact":q["knownArtifact"],"exportEnabled":p.locator("#export-known").is_enabled(),"knownChecked":q["knownChecked"],"audit":q,"browser":r["browserVersion"],"scope":"local original diagnostic; not physical acquisition or handoff"};r[key]=z;persist()
  assert q["knownChecked"] and q["diagnostic"]["routes"]==PAIR
  if mh==KNOWN_MAP and wh==KNOWN_WAVE:assert z["exportEnabled"] and z["artifact"]["outputSHA"]==KNOWN_WAVE
  else:assert not z["exportEnabled"] and z["artifact"] is None
  return actual,q
 def unknown(p,repair=False):
  p.wait_for_function("r=>window.maxoneInspection&&maxoneInspection.unknownSaved()&&(!r||maxoneInspection.canRepair())",arg=repair,timeout=30000);q=audit(p)
  assert q["snapshot"] is None and q["scene"] is None and q["metrics"] is None and q["diagnostic"] is None and q["knownArtifact"] is None and not q["writable"] and q["canvasVisibility"]=="hidden" and q["outputDisabled"] and q["mapDisabled"]=="true" and not q["mapNonzero"];return q
 def arm_genuine_loss(p,key,kind,fault=None):
  p.evaluate("""([key,kind,fault,keyName])=>{const c=document.querySelector('#instrument'),gl=c.getContext('webgl2');const q={events:[],before:null,fault:null,frame:null,writes:[],expectedHold:null,faultKind:fault};window[key]=q;for(const type of ['webglcontextlost','webglcontextrestored'])c.addEventListener(type,e=>q.events.push({type:e.type,trusted:e.isTrusted,lost:gl.isContextLost()}));window.qaLoss=gl.getExtension('WEBGL_lose_context');if(!qaLoss)throw Error('context extension absent');const snap=()=>({raw:localStorage.getItem(keyName),snapshot:maxoneInspection.snapshot(),checkpoint:maxoneInspection.checkpoint(),metrics:maxoneInspection.metrics(),writable:maxoneInspection.writable(),lease:maxoneInspection.leaseHeld(),last:maxoneInspection.lastFrame()});function f(t){const last=maxoneInspection.lastFrame();if(!maxoneInspection.busy()||last?.kind!==kind){requestAnimationFrame(f);return}q.before=snap();q.frame={timestamp:t,observed:performance.now()};const get=Storage.prototype.getItem,set=Storage.prototype.setItem;if(fault){const expected=JSON.parse(q.before.raw);expected.journal.push({seq:expected.journal.length+1,type:'hold',payload:null});expected.state.pending=null;expected.state.receipt=null;expected.state.phase='held';q.expectedHold=JSON.stringify(expected);if(fault==='native-full'){let lo=0,hi=6000000;while(lo+1<hi){const m=(lo+hi)>>1;try{set.call(localStorage,'qa-quota','q'.repeat(m));lo=m}catch(e){if(e.name!=='QuotaExceededError')throw e;hi=m}}set.call(localStorage,'qa-quota','q'.repeat(lo));let rejected=false;try{set.call(localStorage,'qa-quota','q'.repeat(hi))}catch(e){if(e.name!=='QuotaExceededError')throw e;rejected=true}q.fault={lo,hi,rejected,retainedLength:get.call(localStorage,'qa-quota').length};}else if(fault==='injected-hold'){q.fault={explicitInjection:true,nativeQuotaNotFilled:true}}else throw Error('unknown QA fault');Storage.prototype.setItem=function(k,value){if(this!==localStorage||k!==keyName)return set.call(this,k,value);const row={attempt:value,before:get.call(this,k),nativeCalled:false,injected:false,result:null,errorName:null,after:null};q.writes.push(row);try{if(fault==='injected-hold'&&JSON.parse(value).journal.at(-1).type==='hold'){row.injected=true;throw new DOMException('QA injected exact hold write failure','QuotaExceededError')}row.nativeCalled=true;set.call(this,k,value);row.result='success'}catch(e){row.result='refused';row.errorName=e.name;throw e}finally{row.after=get.call(this,k)}}}qaLoss.loseContext()}requestAnimationFrame(f)}""",[key,kind,fault,KEY])
 def await_loss(p,key):
  p.wait_for_function("k=>window[k]?.before!==null&&window[k]?.events.some(x=>x.type==='webglcontextlost')&&!maxoneInspection.writable()&&maxoneInspection.scene()===null",arg=key,timeout=30000)
  return p.evaluate("k=>window[k]",key)

 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(executable_path=a.chrome,headless=not a.headful,args=["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"]);r["browserVersion"]=browser.version
   def context(**kw):return browser.new_context(viewport={"width":1440,"height":1000},device_scale_factor=1,color_scheme="light",accept_downloads=True,**kw)
   if a.suite=="normal":
    ctx=context();p=page(ctx);q=ready(p);assert q["raw"] is None and q["checkpoint"]["mounted"] and q["snapshot"]["state"]["routes"]==[REF-1,REF+1];capture(p,"entry")
    move(p);capture(p,"parked");assert p.locator('button[data-act="run"]').is_disabled();move(p);capture(p,"seated")
    view(p,"array")
    for i in [0,219,26180,26399,REF,REF+1]:ray(p,"sensor","focus",i,expect="focus")
    view(p,"side");p.locator("#instrument").scroll_into_view_if_needed();pt=p.evaluate("()=>maxoneInspection.project('sensor',16426)");hit=p.evaluate("([x,y])=>maxoneInspection.firstHit(x,y)",[pt["x"],pt["y"]]);log("actual oblique source obstruction",p,{"projection":pt,"hit":hit});assert hit and hit["action"]!="focus"
    view(p,"hub");ray(p,"HUB_STATUS",None);log("OEM status passive",p)
    d=complete(p,"marker-not-acquired",delay=True)["diagnostic"];assert d["marker"] is None and d["neighbor"]==0 and d["unacquired"]==26398 and d["zero"]==2 and d["nonzero"]==0
    p.wait_for_function("()=>maxoneInspection.knownChecked()");assert p.locator("#export-known").is_disabled();capture(p,"not-acquired");chart(p,"not-acquired")
    act(p,"ack");setroutes(p,[REF,REF],False);setroutes(p,[26400],False)
    q=act(p,"budget",1020);assert len(q["snapshot"]["state"]["routes"])==1020 and len(set(q["snapshot"]["state"]["routes"]))==1020
    pre=audit(p);post=act(p,"budget",1021,False);same(pre,post);assert "1020" in post["status"];log("1021 refused exact no mutation",p)
    d=complete(p,"full-budget",plaque=False)["diagnostic"];assert len(d["routes"])==1020 and d["unacquired"]==25380 and d["zero"]==1019 and d["nonzero"]==1;p.wait_for_function("()=>maxoneInspection.knownChecked()");assert audit(p)["knownArtifact"] is None and p.locator("#export-known").is_disabled();capture(p,"full-budget")
    act(p,"ack");stage(p);d=complete(p,"known-pair",delay=True)["diagnostic"];assert d["routes"]==PAIR and d["marker"]==d["markerSample"]==.00012 and d["neighbor"]==0 and d["sampleCount"]==161 and d["dtS"]==.00005 and d["unacquired"]==26398 and d["zero"]==1 and d["nonzero"]==1
    actual,q=known_bytes(p,"known");mh=r["knownActual"]["mapSHA"];wh=r["knownActual"]["waveSHA"]
    if mh==KNOWN_MAP and wh==KNOWN_WAVE:
     assert q["knownArtifact"]["outputSHA"]==KNOWN_WAVE and r["knownActual"]["exportEnabled"];f=download(p,"#export-known","known-published-waveform.json");assert sha(f)==KNOWN_WAVE
    else:assert q["knownArtifact"] is None and not r["knownActual"]["exportEnabled"]
    f=download(p,"#export-result","known-diagnostic.json");j=json.loads(f.read_text());assert j["request"]==q["snapshot"]["state"]["receipt"] and j["originalOutput"]==json.loads(actual["map"]) and j["waveform"]==json.loads(actual["wave"]) and not j["authoritative"] and not j["handoffAllowed"]
    f=download(p,"#export-receipt","known-request.json");assert json.loads(f.read_text())==q["snapshot"]["state"]["receipt"];f=download(p,"#export-csv","known-diagnostic.csv");assert len(f.read_text().splitlines())==323 and all(x.startswith("true,") for x in f.read_text().splitlines()[1:])
    capture(p,"known-pair");chart(p,"known-pair");late_disabled(p);act(p,"ack");view(p,"array");ray(p,"sensor","focus",REF+1,expect="focus");assert audit(p)["diagnostic"]["neighbor"]==0;act(p,"toggle");assert audit(p)["diagnostic"] is None
    interrupt(p,"stop");act(p,"ack");interrupt(p,"hold");act(p,"recover");move(p);capture(p,"returned")
    f=download(p,"#export","terminal-session.json");saved=f.read_text();assert saved==audit(p)["raw"];p.reload(wait_until="networkidle");q=ready(p);assert q["raw"]==saved and not q["checkpoint"]["mounted"] and not q["busy"] and max(abs(x-y) for x,y in zip(q["metrics"]["chipDelta"],[.103,-.021,.017]))<1e-12;capture(p,"reloaded-parked");log("exact terminal reload",p)
    chooser(p,"#import-btn",a.out/"terminal-session.json");p.locator("#consent-dialog[open]").wait_for();b(p,"#consent-accept");p.wait_for_function("()=>document.querySelector('#event').textContent.includes('Explicit validated')");same(q,audit(p));assert not audit(p)["busy"];capture(p,"reimported-parked");ctx.close()
   elif a.suite=="visual":
    g=a.visual_group
    if g!="narrow":
     ctx=browser.new_context(viewport={"width":1920,"height":1440},device_scale_factor=1,color_scheme="light");p=page(ctx);r["baseline"]=ready(p)
     if g=="dark":
      pre=audit(p);b(p,"#theme");post=audit(p);same(pre,post);assert post["scene"]["background"]=="262725";r["themeWitness"]={"before":pre,"after":post}
     style=metric_fixture(p);caps={}
     for m in ("source","prior","refined"):
      mode(p,m);caps[m]={}
      for v,w in GROUPS[g].items():view(p,v);caps[m][v]=capture(p,m+"-"+g+"-"+v,w)
     for v in GROUPS[g]:
      for m in ("prior","refined"):
       delta=compare(caps["source"][v]["audit"]["scene"],caps[m][v]["audit"]["scene"]);assert max(delta.values())<=1e-12;r["comparisons"].append({"group":g,"view":v,"mode":m,"residual":delta})
     if g=="macros":
      view(p,"array");capture(p,"refined-grid-close",.0046);style.evaluate("e=>e.remove()");move(p,delay=False);view(p,"tray");style=metric_fixture(p);capture(p,"refined-park-tray",.09)
     style.evaluate("e=>e.remove()");persist();ctx.close()
    else:
     ctx=browser.new_context(viewport={"width":390,"height":844},device_scale_factor=1,color_scheme="light",has_touch=True,is_mobile=True,accept_downloads=True);p=page(ctx);ready(p);r["narrow"]=[]
     for m in ("source","prior","refined"):
      sel=f'button[data-mode="{m}"]';before=audit(p);arm(p,sel,["click"]);p.locator(sel).tap();events=take(p);after=audit(p);same(before,after);assert len(events)==1 and events[0]["trusted"] and events[0]["target"] and after["scene"]["mode"]==m
      d=p.evaluate("()=>({viewport:[innerWidth,innerHeight],root:document.documentElement.clientWidth,rootScroll:document.documentElement.scrollWidth,bodyScroll:document.body.scrollWidth,x:scrollX})");assert d["viewport"]==[390,844] and d["root"]==d["rootScroll"] and d["bodyScroll"]<=d["root"] and d["x"]==0;r["narrow"].append({"mode":m,"layout":d,"events":events,"before":before,"after":after});capture(p,"narrow-"+m)
     p.locator("#site-map").scroll_into_view_if_needed();pt=p.evaluate("()=>{const r=document.querySelector('#site-map').getBoundingClientRect();return [r.left+146.5*r.width/220,r.top+45.5*r.height/120]}");pre=audit(p);arm(p,"#site-map",["click"]);p.touchscreen.tap(*pt);ev=take(p);post=audit(p);one(pre,post,"focus");assert post["snapshot"]["state"]["focus"]==REF and len(ev)==1 and ev[0]["trusted"] and ev[0]["target"];r["narrow"].append({"action":"actual site map touch","point":pt,"events":ev,"before":pre,"after":post});capture(p,"narrow-operated")
     stage(p);complete(p,"narrow-known",plaque=False);known_bytes(p,"narrow-known");capture(p,"narrow-diagnostic");chart(p,"narrow-known")
     # The split-column widths are fixed outer viewport poses, not adapted to
     # achieve desired results. Measure actual SVG widths and exact classes.
     p.evaluate("""key=>{const native=Storage.prototype.setItem;window.qaResizeWrites=[];Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===key)qaResizeWrites.push(v);return native.call(this,k,v)}}""",KEY)
     steps=[]
     def resized(theme):
      pre=audit(p)
      for width,presentation in [(940,"compact"),(980,"intermediate"),(1000,"intermediate"),(1240,"intermediate"),(1290,"wide"),(1440,"wide"),(390,"compact")]:
       box="0 0 360 330" if presentation=="compact" else "0 0 720 330";name=f"live-{theme}-{width}"
       p.set_viewport_size({"width":width,"height":844});p.wait_for_function("([box,presentation])=>{const e=document.querySelector('#curve');return e.getAttribute('viewBox')===box&&e.dataset.chartPresentation===presentation}",arg=[box,presentation]);chart(p,name);post=audit(p);same(pre,post);assert pre["metrics"]==post["metrics"] and pre["diagnostic"]==post["diagnostic"] and pre["knownArtifact"]==post["knownArtifact"] and post["viewport"]==[width,844] and pre["scene"]["view"]==post["scene"]["view"] and pre["scene"]["mode"]==post["scene"]["mode"]
       ch=r["charts"][-1];layout=p.evaluate("()=>({root:document.documentElement.clientWidth,rootScroll:document.documentElement.scrollWidth,bodyScroll:document.body.scrollWidth,x:scrollX})");assert layout["root"]==layout["rootScroll"] and layout["bodyScroll"]<=layout["root"] and layout["x"]==0
       steps.append({"theme":theme,"before":pre,"after":post,"viewBox":box,"presentation":presentation,"chart":ch["file"],"actualWidth":ch["actualWidth"],"layout":layout,"writes":p.evaluate("qaResizeWrites.slice()")});assert steps[-1]["writes"]==[] and ch["presentation"]==presentation;r["liveResponsiveResize"]=steps;persist()
     resized("light")
     pre=audit(p);b(p,"#theme");post=audit(p);same(pre,post);assert post["scene"]["background"]=="262725";capture(p,"narrow-dark-diagnostic");chart(p,"narrow-dark-known")
     resized("dark")
     d=p.evaluate("()=>({viewport:[innerWidth,innerHeight],root:document.documentElement.clientWidth,rootScroll:document.documentElement.scrollWidth,bodyScroll:document.body.scrollWidth,x:scrollX})");assert d["root"]==d["rootScroll"] and d["bodyScroll"]<=d["root"] and d["x"]==0;r["narrow"].append({"action":"dark result layout","layout":d})
     ctx.close()
   else:
    ctx=context();p=page(ctx);ready(p);stage(p);mounted=audit(p)["raw"];(a.out/"mounted.json").write_text(mounted);move(p,ring=False,delay=False);parked=audit(p)["raw"];(a.out/"parked.json").write_text(parked);ctx.close()
    if a.authority_group =="raw":
     # Read denial hides prior mounted geometry, no writer or repair/export.
     ctx=context();p=page(ctx,False);p.add_init_script("""(()=>{const key=%s,raw=%s;localStorage.setItem(key,raw);const old=Storage.prototype.getItem;window.qaExact=()=>old.call(localStorage,key);Storage.prototype.getItem=function(k){if(k===key)throw new DOMException('QA denied','SecurityError');return old.call(this,k)}})()"""%(json.dumps(KEY),json.dumps(mounted)));p.goto(url,wait_until="networkidle");ready(p,False);unknown(p);assert not audit(p)["lease"] and p.locator("#export").is_disabled() and p.locator("#repair-btn").is_hidden() and p.evaluate("qaExact()")==mounted;log("denied startup exact raw",p);capture(p,"denied-startup");ctx.close()
     # Native lock first-acquisition race: an actual same-origin child document
     # writes/reads back the peer record synchronously inside the genuine lock
     # callback, before the queued trusted storage notification can run. The
     # product's synchronous callback must refuse before any inspection getter.
     ctx=context();p=page(ctx,False)
     p.add_init_script("""(([key,peerRaw])=>{if(window!==top)return;const q=window.qaFirst={events:[],writes:[],before:null,after:null},storageSet=Storage.prototype.setItem,request=navigator.locks.request.bind(navigator.locks);Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===key)q.writes.push(v);return storageSet.call(this,k,v)};addEventListener('storage',e=>q.events.push({key:e.key,newValue:e.newValue,trusted:e.isTrusted}),true);navigator.locks.request=(name,options,cb)=>request(name,options,async lock=>{if(name!==key||!lock)return cb(lock);const child=document.createElement('iframe');child.hidden=true;const loaded=new Promise(r=>child.addEventListener('load',r,{once:true}));child.srcdoc='<html><body>peer</body></html>';document.body.append(child);await loaded;q.before={raw:localStorage.getItem(key),events:q.events.length,lock:lock.name};q.peer=child.contentWindow.eval('localStorage.setItem('+JSON.stringify(key)+','+JSON.stringify(peerRaw)+');localStorage.getItem('+JSON.stringify(key)+')');const out=cb(lock);q.after={raw:localStorage.getItem(key),events:q.events.length,canvas:getComputedStyle(document.querySelector('#instrument')).visibility,authority:document.querySelector('#authority').textContent,mountDisabled:document.querySelector('button[data-act="mount"]').disabled,exportDisabled:document.querySelector('#export').disabled};return out})})(%s)"""%json.dumps([KEY,mounted]))
     p.goto(url,wait_until="networkidle");ready(p,False);q=p.evaluate("qaFirst");log("first native lease before queued peer notification",p,q);assert q["before"]["raw"] is None and q["before"]["events"]==q["after"]["events"]==0 and q["before"]["lock"]==KEY and q["peer"]==q["after"]["raw"]==mounted and q["writes"]==[];assert q["after"]["canvas"]=="hidden" and q["after"]["mountDisabled"] and q["after"]["exportDisabled"] and "Storage changed outside lease" in q["after"]["authority"];first=unknown(p);assert not first["lease"];p.wait_for_function("k=>qaFirst.events.some(e=>e.key===k&&e.trusted)",arg=KEY);assert p.evaluate("qaFirst.writes")==[];capture(p,"first-lease-peer-before-notification");ctx.close()
     # Readable corrupt exact code units, explicit repair only.
     units=[65,0,0xD800,66,0xDC00,13,10];ctx=context();p=page(ctx,False);p.add_init_script("localStorage.setItem("+json.dumps(KEY)+",String.fromCharCode(..."+json.dumps(units)+"))");p.goto(url,wait_until="networkidle");ready(p,False);unknown(p,True);f=download(p,"#export","corrupt.utf16le.bin");assert f.read_bytes()==b"".join(x.to_bytes(2,"little") for x in units);capture(p,"corrupt-exact");chooser(p,"#repair-btn",a.out/"mounted.json");p.locator("#consent-dialog[open]").wait_for();b(p,"#consent-accept");assert audit(p)["raw"]==mounted and audit(p)["writable"];capture(p,"explicit-repair");ctx.close()
     # True same-origin clear and live export denial.
     ctx=context();p=page(ctx);ready(p);act(p,"ref");peer=page(ctx,False);peer.goto(url.split(PATH)[0]+"/favicon.ico");peer.evaluate("localStorage.clear()");unknown(p);assert audit(p)["raw"] is None and p.locator("#export").is_disabled();capture(p,"actual-clear");ctx.close()
     # Separate proactive audit denial and true click-time denial before the
     # app handler. No interim audit after the trusted capture switches fault.
     for path in ("observation","trusted-click"):
      ctx=context();p=page(ctx,False);p.add_init_script("localStorage.setItem("+json.dumps(KEY)+","+json.dumps(mounted)+")");p.goto(url,wait_until="networkidle");ready(p);before=audit(p);assert before["raw"]==mounted and before["writable"] and p.locator("#export").is_enabled()
      downloads=[];p.on("download",lambda x:downloads.append(x.suggested_filename))
      p.evaluate("""([key,path])=>{const nativeGet=Storage.prototype.getItem,nativeSet=Storage.prototype.setItem;const q=window.qaReadDenial={path,events:[],writes:[],rawBefore:nativeGet.call(localStorage,key),activated:false};window.qaExact=()=>nativeGet.call(localStorage,key);Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===key)q.writes.push(v);return nativeSet.call(this,k,v)};const deny=()=>{q.activated=true;Storage.prototype.getItem=function(k){if(this===localStorage&&k===key)throw new DOMException('QA read denied','SecurityError');return nativeGet.call(this,k)}};if(path==='observation')deny();else document.querySelector('#export').addEventListener('click',e=>{q.events.push({trusted:e.isTrusted,target:e.target===document.querySelector('#export'),enabledBefore:!document.querySelector('#export').disabled,rawBefore:qaExact()});if(e.isTrusted)deny()},{capture:true,once:true})}""",[KEY,path])
      r.setdefault("denialPreconditions",[]).append({"path":path,"before":before});persist()
      try:
       if path=="trusted-click":b(p,"#export")
       else:after=audit(p);assert after["unknown"] and p.locator("#export").is_disabled()
       after=unknown(p)
      finally:
       p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");p.wait_for_timeout(250);q=p.evaluate("qaReadDenial");after=audit(p);q.update(rawAfter=p.evaluate("qaExact()"),downloads=downloads,domDisabled=p.locator("#export").is_disabled(),before=before,after=after);log("live export denial "+path,p,q)
      assert q["activated"] and q["rawBefore"]==q["rawAfter"]==mounted and q["writes"]==[] and q["downloads"]==[] and q["domDisabled"] and not after["lease"]
      assert q["events"]==([] if path=="observation" else [{"trusted":True,"target":True,"enabledBefore":True,"rawBefore":mounted}]);capture(p,"live-export-denial-"+path);ctx.close()
     # Actual native browser quota rejects a growing journal write; capture
     # native result, exception and exact prior raw, not simulated failure.
     ctx=context();p=page(ctx);ready(p);act(p,"ref");before=audit(p)
     q=p.evaluate("""key=>{const get=Storage.prototype.getItem,set=Storage.prototype.setItem,q=window.qaNativeQuota={writes:[]};let lo=0,hi=6000000;while(lo+1<hi){const m=(lo+hi)>>1;try{set.call(localStorage,'qa-quota','q'.repeat(m));lo=m}catch(e){if(e.name!=='QuotaExceededError')throw e;hi=m}}set.call(localStorage,'qa-quota','q'.repeat(lo));let rejected=false;try{set.call(localStorage,'qa-quota','q'.repeat(hi))}catch(e){if(e.name!=='QuotaExceededError')throw e;rejected=true}q.capacity={lo,hi,rejected,retainedLength:get.call(localStorage,'qa-quota').length};Storage.prototype.setItem=function(k,v){if(k!==key||this!==localStorage)return set.call(this,k,v);const row={before:get.call(this,k),attempt:v,nativeCalled:true,result:null,errorName:null,after:null};q.writes.push(row);try{set.call(this,k,v);row.result='success'}catch(e){row.result='refused';row.errorName=e.name;throw e}finally{row.after=get.call(this,k)}};return q.capacity}""",KEY)
     r.setdefault("nativeQuotaPrecondition",{}).update(before=before,capacity=q);persist()
     try:act(p,"ref",expect=False)
     finally:
      after=audit(p);w=p.evaluate("qaNativeQuota");log("actual native growing quota refusal",p,{"before":before,"after":after,"native":w})
     same(before,after);assert not after["writable"] and not after["unknown"] and q["hi"]-q["lo"]==1 and q["rejected"] and q["retainedLength"]==q["lo"] and len(w["writes"])==1;wr=w["writes"][0];assert wr["nativeCalled"] and wr["result"]=="refused" and wr["errorName"]=="QuotaExceededError" and wr["before"]==wr["after"]==before["raw"] and len(wr["attempt"])>len(wr["before"]);capture(p,"actual-quota");ctx.close()
     # Tampered verified original must refuse startup and preserve exact seeded raw.
     ctx=context();p=page(ctx,False,True);p.add_init_script("localStorage.setItem("+json.dumps(KEY)+","+json.dumps(mounted)+")");p.route("**/equipment/10-11/maxone.glb",lambda route:route.fulfill(status=200,body=b"tampered",content_type="application/octet-stream"));p.goto(url,wait_until="networkidle");p.wait_for_function("()=>document.querySelector('#authority').textContent.includes('Source digest mismatch')");assert p.evaluate("typeof window.maxoneInspection")== "undefined" and p.evaluate("k=>localStorage.getItem(k)",KEY)==mounted;capture(p,"tampered-source");ctx.close()
     # Real verified source execution: first real fetch only; if a second
     # unchecked fetch were attempted, serve distinct inert poison bytes.
     ctx=context();p=page(ctx,False);seen=[];solver_path=a.public/"equipment/10-11/array.mjs";source=solver_path.read_bytes()
     def poison(route):
      seen.append(route.request.url)
      if len(seen)==1:route.continue_()
      else:route.fulfill(status=200,body=b"globalThis.qaUncheckedSecondSolver=true;",content_type="text/javascript")
     p.route("**/equipment/10-11/array.mjs",poison);p.goto(url,wait_until="networkidle");q=ready(p);assert seen==[url.split(PATH)[0]+"/equipment/10-11/array.mjs"] and p.evaluate("typeof qaUncheckedSecondSolver")=="undefined" and q["raw"] is None and q["lease"];log("verified first solver fetch only",p,{"requests":seen,"sourceSHA":hashlib.sha256(source).hexdigest()});ctx.close()
     # Same-length source tamper, exact old stored raw untouched, no writer.
     ctx=context();p=page(ctx,False,True);p.add_init_script("localStorage.setItem("+json.dumps(KEY)+","+json.dumps(mounted)+")");bad=bytearray(source);bad[0]^=1;assert len(bad)==len(source) and bytes(bad)!=source;p.route("**/equipment/10-11/array.mjs",lambda route:route.fulfill(status=200,body=bytes(bad),content_type="text/javascript"));p.goto(url,wait_until="networkidle");p.wait_for_function("()=>document.querySelector('#authority').textContent.includes('Source digest mismatch')");assert p.evaluate("typeof window.maxoneInspection")=="undefined" and p.evaluate("k=>localStorage.getItem(k)",KEY)==mounted;log("same-length solver tamper refuses",p,{"originalSHA":hashlib.sha256(source).hexdigest(),"tamperedSHA":hashlib.sha256(bad).hexdigest(),"bytes":len(source)});capture(p,"tampered-solver-same-length");ctx.close()
     for label,badraw in [("whitespace"," "+mounted+"\r\n"),("duplicate-schema","{\"schema\":\"old-shadow\","+mounted[1:])]:
      ctx=context();p=page(ctx,False);p.add_init_script("localStorage.setItem("+json.dumps(KEY)+","+json.dumps(badraw)+")");p.goto(url,wait_until="networkidle");ready(p,False);q=unknown(p,True);assert q["raw"]==badraw and q["canRepair"] and not q["writable"] and p.locator("#import-btn").is_disabled()
      p.evaluate("k=>{const old=Storage.prototype.setItem;window.qaOwn=[];Storage.prototype.setItem=function(key,value){if(this===localStorage&&key===k)qaOwn.push(value);return old.call(this,key,value)}}",KEY);f=download(p,"#export",label+"-forensic.utf16le.bin");assert f.read_bytes()==badraw.encode("utf-16le");capture(p,label+"-repair-only")
      bad=a.out/(label+"-bad.json");bad.write_text(badraw);chooser(p,"#repair-btn",bad);p.wait_for_function("()=>document.querySelector('#event').textContent.includes('Import refused')");assert not p.locator("#consent-dialog[open]").count() and audit(p)["raw"]==badraw and p.evaluate("qaOwn")==[]
      chooser(p,"#repair-btn",a.out/"mounted.json");p.locator("#consent-dialog[open]").wait_for();b(p,"#consent-accept");p.wait_for_function("()=>maxoneInspection.writable()");assert audit(p)["raw"]==mounted and p.evaluate("qaOwn")==[mounted];log("exact noncanonical forensic explicit repair "+label,p,{"raw":badraw,"forensicSHA":sha(f),"writes":p.evaluate("qaOwn")});ctx.close()
    if a.authority_group=="consent":
     ctx=context();p=page(ctx);ready(p);move(p,ring=False,delay=False);pre=audit(p)
     for label,bad in [("wrong-schema",'{"schema":"wrong"}'),("whitespace"," "+mounted),("duplicate-schema",'{"schema":"shadow",'+mounted[1:])]:
      f=a.out/(label+"-session.json");f.write_text(bad);chooser(p,"#import-btn",f);p.wait_for_function("()=>document.querySelector('#event').textContent.includes('Import refused')");assert not p.locator("#consent-dialog[open]").count();same(pre,audit(p));log("normal malformed before consent "+label,p)
     chooser(p,"#import-btn",a.out/"mounted.json");p.locator("#consent-dialog[open]").wait_for();b(p,"#consent-accept");p.wait_for_function("()=>maxoneInspection.snapshot()?.state.mounted===true");assert audit(p)["raw"]==mounted and not audit(p)["busy"];capture(p,"valid-session-replacement");ctx.close()
     ctx=context();p=page(ctx);ready(p);move(p,ring=False,delay=False);p.evaluate("""()=>{const old=File.prototype.text;let release;window.qaFileBegin=false;window.qaFileWaiting=false;window.qaRelease=()=>release?.();File.prototype.text=async function(){window.qaFileBegin=true;const t=await old.call(this);await new Promise(r=>{release=r;qaFileWaiting=true});return t}}""");chooser(p,"#import-btn",a.out/"mounted.json");p.wait_for_function("()=>qaFileBegin&&qaFileWaiting");act(p,"mount");wait_idle(p);newer=audit(p);p.evaluate("qaRelease()");p.wait_for_function("()=>document.querySelector('#event').textContent.includes('Import refused')");same(newer,audit(p));assert not p.locator("#consent-dialog[open]").count();log("delayed file read stale authority refused",p);ctx.close()
     for kind,sel in [("session","#import-btn"),("repair","#repair-btn")]:
      ctx=context();p=page(ctx,False)
      if kind=="repair":p.add_init_script("localStorage.setItem("+json.dumps(KEY)+",'damaged')")
      p.goto(url,wait_until="networkidle");ready(p,kind!="repair")
      if kind=="repair":unknown(p,True)
      else:move(p,ring=False,delay=False)
      chooser(p,sel,a.out/"mounted.json");p.locator("#consent-dialog[open]").wait_for();p.evaluate("document.querySelector('#consent-accept').click()");assert p.locator("#consent-dialog[open]").is_visible()
      p.evaluate("k=>{window.qaPeer=[];window.qaOwn=[];const set=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(this===localStorage&&key===k)qaOwn.push(value);return set.call(this,key,value)};addEventListener('storage',e=>qaPeer.push({key:e.key,newValue:e.newValue,trusted:e.isTrusted}))}",KEY);peer=page(ctx,False);peer.goto(url.split(PATH)[0]+"/favicon.ico");peer.evaluate("([k,v])=>localStorage.setItem(k,v)",[KEY,mounted]);assert peer.evaluate("k=>localStorage.getItem(k)",KEY)==mounted
      before=unknown(p);assert not before["lease"] and before["raw"]==mounted;events=p.evaluate("qaPeer");assert any(e["key"]==KEY and e["newValue"]==mounted and e["trusted"] for e in events);assert p.evaluate("qaOwn")==[];log("peer direct exact readback before "+kind,p,events);b(p,"#consent-accept");after=unknown(p);assert after["raw"]==mounted and not after["lease"] and p.evaluate("qaOwn")==[];log("peer actual affirmative no own writes "+kind,p,{"writes":p.evaluate("qaOwn"),"raw":after["raw"]});capture(p,"peer-refusal-"+kind);ctx.close()
    if a.authority_group =="gl":
     # Synthetic context events must not reach or mutate Three renderer internals.
     # Actual native GL stays healthy; a real source view change after synthetic
     # loss must render different pixels before any synthetic restore is sent.
     ctx=context();p=page(ctx);ready(p);p.evaluate("""k=>{const original=Storage.prototype.setItem;window.qaSyntheticWrites=[];Storage.prototype.setItem=function(key,value){if(this===localStorage&&key===k)qaSyntheticWrites.push(value);return original.call(this,key,value)}}""",KEY);pre=audit(p);r["syntheticHealthy"]={"before":pre};p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");f1=a.out/"synthetic-healthy-before-canvas.png";p.locator("#instrument").screenshot(path=str(f1));injected=p.evaluate("""()=>{const c=document.querySelector('#instrument'),gl=c.getContext('webgl2'),before=gl.isContextLost(),e=new WebGLContextEvent('webglcontextlost',{cancelable:true});const returned=c.dispatchEvent(e);return {before,after:gl.isContextLost(),trusted:e.isTrusted,returned,prevented:e.defaultPrevented}}""");post=audit(p);r["syntheticHealthy"].update(loss=injected,afterLoss=post,ownWrites=p.evaluate("qaSyntheticWrites"));persist();same(pre,post);assert injected=={"before":False,"after":False,"trusted":False,"returned":True,"prevented":False} and post["writable"] and post["lease"] and p.evaluate("qaSyntheticWrites")==[];p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");fSame=a.out/"synthetic-healthy-same-view-after-loss.png";p.locator("#instrument").screenshot(path=str(fSame));r["syntheticHealthy"].update(beforePNG={"file":f1.name,"sha256":sha(f1),"pixelSHA256":pixel_sha(f1)},afterLossPNG={"file":fSame.name,"sha256":sha(fSame),"pixelSHA256":pixel_sha(fSame)});persist();assert pixel_sha(fSame)==pixel_sha(f1);view(p,"rear");p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");f2=a.out/"synthetic-healthy-moved-canvas.png";p.locator("#instrument").screenshot(path=str(f2));r["syntheticHealthy"]["genuineRearPNG"]={"file":f2.name,"sha256":sha(f2),"pixelSHA256":pixel_sha(f2)};persist();assert pixel_sha(f1)!=pixel_sha(f2);injected2=p.evaluate("""()=>{const c=document.querySelector('#instrument'),gl=c.getContext('webgl2'),e=new WebGLContextEvent('webglcontextrestored',{cancelable:true});const returned=c.dispatchEvent(e);return {lost:gl.isContextLost(),trusted:e.isTrusted,returned,prevented:e.defaultPrevented}}""");post=audit(p);r["syntheticHealthy"].update(restore=injected2,afterRestore=post,ownWrites=p.evaluate("qaSyntheticWrites"));persist();assert injected2=={"lost":False,"trusted":False,"returned":True,"prevented":False};same(pre,post);assert post["writable"] and post["lease"] and post["scene"]["view"]=="rear" and p.evaluate("qaSyntheticWrites")==[];p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");fRestore=a.out/"synthetic-healthy-same-rear-after-restore.png";p.locator("#instrument").screenshot(path=str(fRestore));r["syntheticHealthy"]["afterRestorePNG"]={"file":fRestore.name,"sha256":sha(fRestore),"pixelSHA256":pixel_sha(fRestore)};persist();assert pixel_sha(fRestore)==pixel_sha(f2);r.setdefault("extraImages",[]).extend([{"file":f.name,"sha256":sha(f),"pixelSHA256":pixel_sha(f)} for f in [f1,fSame,f2,fRestore]]);log("synthetic healthy GL events inert before Three",p,{"loss":injected,"restore":injected2,"sameFrontPixels":pixel_sha(fSame),"intentionalRearPixels":pixel_sha(f2),"sameRearPixels":pixel_sha(fRestore)});capture(p,"synthetic-healthy");ctx.close()
     ctx=context();p=page(ctx);ready(p);view(p,"parked");arm_genuine_loss(p,"qaMotion","handling");act(p,"mount",expect=False);motion=await_loss(p,"qaMotion");one(r["actions"][-1]["before"],motion["before"],"mount");lost=audit(p);assert not motion["before"]["checkpoint"]["mounted"] and lost["raw"]==motion["before"]["raw"] and lost["scene"] is None and lost["metrics"] is None
     p.evaluate("qaLoss.restoreContext()");p.wait_for_function("()=>maxoneInspection.writable()&&maxoneInspection.scene()!==null",timeout=30000);restored=audit(p);m=p.evaluate("qaMotion");log("actual interrupted chip settles exact durable endpoint",p,{"motion":m,"lost":lost,"restored":restored});same(lost,restored);assert not restored["busy"] and max(abs(x-y) for x,y in zip(restored["metrics"]["chipDelta"],[.103,-.021,.017]))<1e-12 and restored["metrics"]["chipUUID"]==motion["before"]["metrics"]["chipUUID"] and restored["metrics"]["sensorUUID"]==motion["before"]["metrics"]["sensorUUID"];assert m["events"]==[{"type":"webglcontextlost","trusted":True,"lost":True},{"type":"webglcontextrestored","trusted":True,"lost":False}];capture(p,"interrupted-chip-restored");ctx.close()
     # True GL loss with active numerical request and explicit recovery.
     ctx=context();p=page(ctx);ready(p);stage(p);arm_genuine_loss(p,"qaGL","run");act(p,"run",expect=False);motion=await_loss(p,"qaGL");before=motion["before"];one(r["actions"][-1]["before"],before,"run");lost=audit(p);one(before,lost,"hold");assert before["checkpoint"]["phase"]=="running" and lost["snapshot"]["state"]["receipt"] is None and not lost["writable"] and lost["scene"] is None;capture(p,"actual-gl-lost");synthetic=p.evaluate("""()=>{const c=document.querySelector('#instrument'),gl=c.getContext('webgl2'),e=new WebGLContextEvent('webglcontextrestored',{cancelable:true});return {returned:c.dispatchEvent(e),trusted:e.isTrusted,lost:gl.isContextLost(),prevented:e.defaultPrevented}}""");assert synthetic=={"returned":True,"trusted":False,"lost":True,"prevented":False};same(lost,audit(p));assert not audit(p)["writable"] and audit(p)["scene"] is None;log("synthetic premature restoration refused during actual loss",p,synthetic)
     p.evaluate("qaLoss.restoreContext()");p.wait_for_function("()=>maxoneInspection.writable()&&maxoneInspection.scene()!==null",timeout=30000);restored=audit(p);same(lost,restored);assert restored["checkpoint"]["phase"]=="held" and not restored["busy"];w=p.evaluate("qaGL");assert w["events"]==[{"type":"webglcontextlost","trusted":True,"lost":True},{"type":"webglcontextrestored","trusted":True,"lost":False}];log("actual GL held and restored",p,{"motion":w,"lost":lost,"restored":restored});act(p,"recover");wait_idle(p);capture(p,"explicit-gl-recovery");ctx.close()
     # Actual native restore dispatch: a genuine peer iframe write/readback
     # executes synchronously in a pre-product capture listener. No queued
     # storage notification can be delivered until the full event finishes.
     # A post-product listener records DOM refusal before any audit getter.
     ctx=context();p=page(ctx,False);p.add_init_script("""(([key,peerRaw])=>{if(window!==top)return;const q=window.qaRestorePeer={events:[],writes:[],before:null,after:null,peer:null};const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===key)q.writes.push(v);return set.call(this,k,v)};addEventListener('storage',e=>q.events.push({key:e.key,newValue:e.newValue,trusted:e.isTrusted}),true);document.addEventListener('DOMContentLoaded',()=>{const child=document.createElement('iframe');child.hidden=true;child.addEventListener('load',()=>{q.childReady=true},{once:true});child.srcdoc='<html><body>peer</body></html>';document.body.append(child);const c=document.querySelector('#instrument');c.addEventListener('webglcontextrestored',e=>{if(!e.isTrusted||c.getContext('webgl2').isContextLost()||!q.armed)return;q.before={raw:localStorage.getItem(key),events:q.events.length,trusted:e.isTrusted,nativeLost:c.getContext('webgl2').isContextLost()};q.peer=child.contentWindow.eval('localStorage.setItem('+JSON.stringify(key)+','+JSON.stringify(peerRaw)+');localStorage.getItem('+JSON.stringify(key)+')')},{capture:true})},{once:true})})(%s)"""%json.dumps([KEY,mounted]));p.goto(url,wait_until="networkidle");ready(p);p.wait_for_function("()=>qaRestorePeer.childReady");act(p,"ref");pre=audit(p);p.evaluate("""()=>{const c=document.querySelector('#instrument'),gl=c.getContext('webgl2'),q=qaRestorePeer;q.armed=true;c.addEventListener('webglcontextrestored',e=>{q.after={raw:localStorage.getItem('%s'),events:q.events.length,trusted:e.isTrusted,nativeLost:gl.isContextLost(),canvas:getComputedStyle(c).visibility,authority:document.querySelector('#authority').textContent,mountDisabled:document.querySelector('button[data-act="mount"]').disabled,exportDisabled:document.querySelector('#export').disabled}},{once:true});window.qaLoss=gl.getExtension('WEBGL_lose_context');qaLoss.loseContext()}"""%KEY);p.wait_for_function("()=>!maxoneInspection.writable()&&maxoneInspection.scene()===null");lost=audit(p);same(pre,lost);assert lost["lease"];p.evaluate("qaLoss.restoreContext()");p.wait_for_function("()=>qaRestorePeer.after!==null");q=p.evaluate("qaRestorePeer");log("actual native restore peer write before queued notification",p,{"prior":pre,"lost":lost,"peer":q});assert q["before"]=={"raw":pre["raw"],"events":0,"trusted":True,"nativeLost":False} and q["peer"]==q["after"]["raw"]==mounted and q["after"]["events"]==0 and q["after"]["trusted"] and not q["after"]["nativeLost"];assert q["after"]["canvas"]=="hidden" and q["after"]["mountDisabled"] and q["after"]["exportDisabled"] and "Storage changed outside lease" in q["after"]["authority"];assert q["writes"]==[pre["raw"]];u=unknown(p);assert not u["lease"] and u["raw"]==mounted;p.wait_for_function("k=>qaRestorePeer.events.some(e=>e.key===k&&e.trusted)",arg=KEY);capture(p,"restore-peer-before-notification");ctx.close()
     # Actual native full storage + actual GL: hold shrinks running raw.
     # Record actual accepted exact hold OR native refusal preserving old raw.
     ctx=context();p=page(ctx);ready(p);stage(p);arm_genuine_loss(p,"qaNativeFull","run","native-full")
     try:act(p,"run",expect=False);await_loss(p,"qaNativeFull")
     finally:
      motion=p.evaluate("qaNativeFull");before=motion["before"];after=audit(p);log("actual native full quota shrinking hold",p,{"motion":motion,"before":before,"after":after})
     one(r["actions"][-1]["before"],before,"run")
     assert motion["faultKind"]=="native-full" and motion["fault"]["hi"]-motion["fault"]["lo"]==1 and motion["fault"]["rejected"] and motion["fault"]["retainedLength"]==motion["fault"]["lo"] and motion["events"]==[{"type":"webglcontextlost","trusted":True,"lost":True}] and len(motion["writes"])==1
     wr=motion["writes"][0];assert wr["before"]==before["raw"] and wr["attempt"]==motion["expectedHold"] and len(wr["attempt"])<len(wr["before"]) and wr["nativeCalled"] and not wr["injected"] and not after["writable"] and after["scene"] is None and after["snapshot"]["state"]["receipt"] is None
     if wr["result"]=="success":one(before,after,"hold");assert wr["after"]==after["raw"]==motion["expectedHold"] and after["checkpoint"]["phase"]=="held" and wr["errorName"] is None
     else:assert wr["result"]=="refused" and wr["errorName"]=="QuotaExceededError";same(before,after);assert wr["after"]==before["raw"] and after["checkpoint"]["phase"]=="running"
     capture(p,"actual-native-full-quota-gl");ctx.close()
     # Separate explicitly SIMULATED targeted hold write failure with genuine
     # native GL loss; do not call the injected exception actual native quota.
     ctx=context();p=page(ctx);ready(p);stage(p);arm_genuine_loss(p,"qaInjectedHold","run","injected-hold")
     try:act(p,"run",expect=False);await_loss(p,"qaInjectedHold")
     finally:
      motion=p.evaluate("qaInjectedHold");before=motion["before"];after=audit(p);log("simulated exact hold quota exception with actual GL",p,{"motion":motion,"before":before,"after":after})
     one(r["actions"][-1]["before"],before,"run");same(before,after);assert motion["faultKind"]=="injected-hold" and motion["fault"]=={"explicitInjection":True,"nativeQuotaNotFilled":True} and motion["events"]==[{"type":"webglcontextlost","trusted":True,"lost":True}] and len(motion["writes"])==1
     wr=motion["writes"][0];assert wr["injected"] and not wr["nativeCalled"] and wr["result"]=="refused" and wr["errorName"]=="QuotaExceededError" and wr["before"]==wr["after"]==after["raw"]==before["raw"] and wr["attempt"]==motion["expectedHold"];assert after["checkpoint"]["phase"]=="running" and after["snapshot"]["state"]["receipt"] is None and not after["writable"] and after["scene"] is None;capture(p,"injected-quota-hold-gl")
     p.evaluate("qaLoss.restoreContext()");p.wait_for_function("()=>maxoneInspection.scene()!==null&&!maxoneInspection.writable()",timeout=30000);restored=audit(p);same(before,restored);assert restored["checkpoint"]["phase"]=="running" and not restored["busy"] and restored["snapshot"]["state"]["receipt"] is None;events=p.evaluate("qaInjectedHold.events");assert events==[{"type":"webglcontextlost","trusted":True,"lost":True},{"type":"webglcontextrestored","trusted":True,"lost":False}];log("simulated hold fault restored read-only",p,{"before":before,"after":after,"restored":restored,"events":events});capture(p,"injected-quota-hold-restored-readonly");ctx.close()
   browser.close()
  assert not r["pageErrors"] and not r["browserFailures"];assert all(x["expectedIntegrity"] and "Source digest mismatch" in x["text"] for x in r["consoleErrors"]);assert all(x["status"] in (200,304) for x in r["responses"]+r["browserResponses"]);origin=url.split(PATH)[0]
  assert all(not x["url"].startswith(("http://","https://")) or x["url"].startswith(origin+"/") for x in r["browserRequests"]+r["browserResponses"]);assert any(x["path"]=="/favicon.ico" and x["status"]==200 for x in r["responses"])
  exact_sources=["/equipment/10-11/"+x for x in ["maxone.glb","array.mjs","example-waveform.json","xr.json"]]+["/simulations/crystal-palace/working-models/10-11.glb.gz"]
  receipts=[]
  for row in r["pages"]:
   pid=row["pageId"];entries=sum(x["pageId"]==pid and x["url"]==url for x in r["pageNavigations"]);counts={path:sum(x["pageId"]==pid and x["url"]==origin+path for x in r["browserRequests"]) for path in exact_sources};receipts.append({"pageId":pid,"entryCount":entries,"sourceRequestCounts":counts});assert all(n==entries for n in counts.values()),receipts[-1]
  r["exactSourceRequests"]=receipts;persist();assert not r.get("chartFailures"),r.get("chartFailures");r["pass"]=True
 finally:persist();srv.shutdown()
if __name__=="__main__":main()
