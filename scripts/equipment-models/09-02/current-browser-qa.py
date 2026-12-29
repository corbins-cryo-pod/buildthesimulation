#!/usr/bin/env python3
"""Prospective exact standalone 09-02 headful browser evidence; no hardware or physical XR claim."""
import argparse,functools,hashlib,http.server,json,pathlib,threading,math,time
from playwright.sync_api import sync_playwright
from PIL import Image
KEY="bts.instrument.09-02.current.v1";PATH="/equipment-prototypes/09-02/current/"
# Exact V3 actual failed Common pre-ray/raw and independent immutable reducer
# raw expectations for all six ordered detach events. Keep the same camera,
# no alternate target, and require actual trusted lastInput hit own lead.
LEAD_NAMES={"force":"SMU Force","common":"SMU Common","lcur":"CMU LCUR","lpot":"CMU LPOT","hpot":"CMU HPOT","hcur":"CMU HCUR"}
COMMON_OLD_POINT=[.1244727677152466,.13256732297490958,-.3006565977261888]
UNPLUG_SHA={
 "force":("38dcb99cb453dbd1e45435e214f396a1d10c1dc72407ab0a37564f0f5213564f","ddd73d9523946ab44fafbde42bed2c3b8ff3ba8aef12a59bca8c4d404217c7f4"),
 "common":("ddd73d9523946ab44fafbde42bed2c3b8ff3ba8aef12a59bca8c4d404217c7f4","c3bf9c0d87b33a46077f7d1ef5fbb9e2e82a8b95e949f60fc933360b64efa7dd"),
 "lcur":("36f2dbd11d27a80e6ccecf265a5cf649b317dfe4b0b75105710c1b1bb2077efe","c4b8314cbd57713a8446a7e7192a77272cc3f7b7d75b1d3028de16c7fd266ed8"),
 "lpot":("c4b8314cbd57713a8446a7e7192a77272cc3f7b7d75b1d3028de16c7fd266ed8","c0e212afb45a3772335e10e66448fdc9cbfe0049859393ace0c589ed7fd8e91d"),
 "hpot":("c0e212afb45a3772335e10e66448fdc9cbfe0049859393ace0c589ed7fd8e91d","ab917be1778096166f74b9b9d333ee8a914f7fdbf5a1682ad00e7c60fdfecae8"),
 "hcur":("ab917be1778096166f74b9b9d333ee8a914f7fdbf5a1682ad00e7c60fdfecae8","a2980eba89d4692240607c403db9da7628b11a22757393921ca5cf6df7c3798a")}

GROUPS={"broad":{"whole":1.13,"front":.95,"rear":.95,"side":.91,"left":1.13},"control":{"console":.355,"panel":.29},"ports":{"rearModule":.29,"ports":.36},"fixture":{"fixture":.28,"pads":.137},"dark":{"whole":1.13}}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def pixel_sha(p):
 with Image.open(p) as im:return hashlib.sha256(im.convert("RGBA").tobytes()).hexdigest()
def audit(p):
 return p.evaluate("""()=>{const x=window.b1500Inspection;let raw=null,readError=null;try{raw=localStorage.getItem('%s')}catch(e){readError=e.message}return {snapshot:x?.snapshot()??null,checkpoint:x?.checkpoint()??null,scene:x?.scene()??null,metrics:x?.metrics()??null,diagnostic:x?.diagnostic()??null,knownArtifact:x?.knownArtifact()??null,knownChecked:x?.knownChecked()??false,writable:x?.writable()??false,lease:x?.leaseHeld()??false,unknown:x?.unknownSaved()??null,corrupt:x?.corrupt()??null,canRepair:x?.canRepair()??false,busy:x?.busy()??false,lastFrame:x?.lastFrame()??null,lastInput:x?.lastInput()??null,status:document.querySelector('#event')?.textContent,authority:document.querySelector('#authority')?.textContent,raw,readError,scroll:[scrollX,scrollY],viewport:[innerWidth,innerHeight]}}"""%KEY)
def ready(p,writer=True):p.wait_for_function("w=>window.b1500Inspection&&(!w||b1500Inspection.writable())",arg=writer,timeout=30000);return audit(p)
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
def physical(p,target,want,records,*,screen=False,expect=None):
 row={"kind":"source-ray","target":target,"before":audit(p)};records.append(row)
 try:
  p.locator("#instrument").scroll_into_view_if_needed();t=p.evaluate("n=>b1500Inspection.screenPoint(n)" if screen else "n=>b1500Inspection.project(n,[0,0,0])",target);row["projection"]=t;assert t and all(-1<=v<=1 for v in t["ndc"]),t
  o=p.evaluate("([x,y])=>({inside:x>=0&&x<innerWidth&&y>=0&&y<innerHeight,canvas:document.elementFromPoint(x,y)===document.querySelector('#instrument')})",[t["x"],t["y"]]);row["owner"]=o;assert o["inside"] and o["canvas"],o
  h=p.evaluate("([x,y])=>b1500Inspection.firstHit(x,y)",[t["x"],t["y"]]);row["hit"]=h;assert h and h["action"]==want,(target,h)
  if screen:assert h["name"]=="DETAIL / authored virtual touchscreen"
  if target.startswith("port_") and want:assert h["port"]==target.removeprefix("port_")
  arm(p,"#instrument",["pointerdown","pointerup"]);p.mouse.click(t["x"],t["y"])
 finally:row["events"]=take(p);row["after"]=audit(p)
 assert [e["type"] for e in row["events"]]==["pointerdown","pointerup"] and all(e["trusted"] and e["target"] and e["primary"] and e["button"]==0 and e["pointerType"]=="mouse" and abs(e["x"]-t["x"])<=1 and abs(e["y"]-t["y"])<=1 for e in row["events"]),row
 if expect:one(row["before"],row["after"],expect)
 if want is None:same(row["before"],row["after"])
 return row["after"]
def arm_frames(p,delay_run=False):
 p.evaluate("""delay=>{if(window.qaFrames)throw Error('observer exists');const q={active:true,frames:[],initial:b1500Inspection.metrics(),id:null,delay:null};function sample(t){if(!q.active)return;const m=b1500Inspection.metrics(),busy=b1500Inspection.busy(),last=b1500Inspection.lastFrame(),checkpoint=b1500Inspection.checkpoint();q.frames.push({timestamp:t,observed:performance.now(),busy,last,checkpoint,probe:m?.probeUUID??null,board:m?.boardUUID??null,lift:m?.probeLiftM??null,ports:m?.ports??null});if(delay&&!q.delay&&busy&&last?.kind==='run'&&last.fraction<1){const before=performance.now();q.delay={observerTimestamp:t,sourceTimestamp:last.timestamp,sourceFraction:last.fraction,observedBefore:before,observedAfter:null,targetMs:1125};const end=before+1125;while(performance.now()<end){}q.delay.observedAfter=performance.now()}q.id=requestAnimationFrame(sample)}window.qaFrames=q;q.id=requestAnimationFrame(sample)}""",delay_run)
def take_frames(p):return p.evaluate("()=>{const q=window.qaFrames;if(!q)return null;q.active=false;cancelAnimationFrame(q.id);delete window.qaFrames;return {initial:q.initial,frames:q.frames,delay:q.delay}}")
def wait_idle(p):p.wait_for_function("()=>!b1500Inspection.busy()",timeout=30000)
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
 ap=argparse.ArgumentParser();ap.add_argument("--public",type=pathlib.Path,required=True);ap.add_argument("--out",type=pathlib.Path,required=True);ap.add_argument("--chrome",required=True);ap.add_argument("--revision",required=True);ap.add_argument("--suite",choices=["normal","visual","authority"],required=True);ap.add_argument("--visual-group",choices=list(GROUPS)+["narrow"]);ap.add_argument("--authority-group",choices=["raw","consent","gl","all"]);ap.add_argument("--headful",action="store_true");a=ap.parse_args();assert (a.suite=="visual")==bool(a.visual_group) and (a.suite=="authority")==bool(a.authority_group);a.out.mkdir(parents=True,exist_ok=True)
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
 def ray(p,n,w,screen=False,expect=None):
  try:return physical(p,n,w,r["actions"],screen=screen,expect=expect)
  finally:persist()
 def values(p,d):
  for k,v in d.items():
   el=p.locator(f'[data-param="{k}"]');assert el.is_enabled();el.click();p.keyboard.press("Control+a");p.keyboard.type(str(v));p.keyboard.press("Tab");assert float(el.input_value())==v
 def download(p,sel,name):
  with p.expect_download() as d:b(p,sel)
  f=a.out/name;d.value.save_as(str(f));return f
 def chooser(p,sel,f):
  with p.expect_file_chooser() as c:b(p,sel)
  c.value.set_files(str(f))
 def ports(p,module):
  view(p,"ports");ps=["force","common"] if module=="IV" else ["lcur","lpot","hpot","hcur"]
  for n in ps:
   prior=audit(p);detach=n in prior["snapshot"]["state"]["connected"]
   if not detach:ray(p,"port_"+n,"port:"+n,expect="port");continue
   # The actual physical named lead must be first at the unchanged source
   # anchor in the unchanged oblique view. Record the real pre-ray and
   # actual trusted pointer's own hit separately, before any compound gate.
   after=None
   try:after=ray(p,"port_"+n,"port:"+n,expect="port")
   finally:
    a=r["actions"][-1];q={"module":module,"port":n,"before":prior,"rayAction":a,"after":after if after is not None else audit(p)};r.setdefault("unplugWitnesses",[]).append(q);persist()
   same(prior,a["before"]);same(after,a["after"]);one(prior,after,"port");hit=a["hit"];clicked=after["lastInput"];assert hit["name"]==LEAD_NAMES[n] and hit["action"]=="port:"+n and hit["port"]==n and clicked["trusted"] and clicked["origin"]=="mouse" and clicked["hit"]["name"]==LEAD_NAMES[n] and clicked["hit"]["action"]=="port:"+n and clicked["hit"]["port"]==n
   x=prior["snapshot"]["state"];y=after["snapshot"]["state"];assert x["mode"]==y["mode"]==module and x["phase"]==y["phase"]=="idle" and not x["power"] and not y["power"] and not x["probeDown"] and not y["probeDown"];assert y=={**x,"connected":[k for k in x["connected"] if k!=n]};assert prior["snapshot"]["source"]==after["snapshot"]["source"] and prior["scene"]["view"]==after["scene"]["view"]=="ports"
   assert prior["metrics"]["ports"][n]["visible"] and not after["metrics"]["ports"][n]["visible"]
   for key in ("probeUUID","boardUUID","tipUUIDs","contactUUIDs","probeLocal","probeLiftM"):assert prior["metrics"][key]==after["metrics"][key],key
   for k,p0 in prior["metrics"]["ports"].items():
    p1=after["metrics"]["ports"][k];assert p1==({**p0,"visible":False} if k==n else p0)
   q["beforeSHA"]=hashlib.sha256(prior["raw"].encode()).hexdigest();q["afterSHA"]=hashlib.sha256(after["raw"].encode()).hexdigest();persist();assert (q["beforeSHA"],q["afterSHA"])==UNPLUG_SHA[n]
   if n=="common":
    q["priorActualCommonResidualM"]=max(abs(x-y) for x,y in zip(hit["localPoint"],COMMON_OLD_POINT));persist();assert q["priorActualCommonResidualM"]<1e-12
 def probe(p):
  view(p,"fixture");arm_frames(p)
  try:ray(p,"probe_housing_0","seat",expect="seat");wait_idle(p)
  finally:w=take_frames(p)
  w["terminal"]=audit(p);r.setdefault("probeWitnesses",[]).append(w);persist();assert len(w["frames"])>=2 and all(x["probe"]==w["initial"]["probeUUID"] and x["board"]==w["initial"]["boardUUID"] for x in w["frames"]);assert any(x["busy"] and x["last"] and x["last"]["kind"]=="handling" for x in w["frames"]);assert w["terminal"]["metrics"]["probeUUID"]==w["initial"]["probeUUID"]
 def power(p):view(p,"front");ray(p,"front_standby","power",expect="power")
 def complete(p,case):
  # Block inside an already armed passive observer after a true source run frame.
  # Schedule the next observation only after delay; require real source + RAF
  # timestamps, never substitute wall clock for either timestamp.
  view(p,"console");arm_frames(p,True)
  try:
   ray(p,"run","run",screen=True,expect="run")
   p.wait_for_function("()=>{const q=window.qaFrames;return q?.delay?.observedAfter!==null&&q?.delay?.observedAfter!==undefined&&!b1500Inspection.busy()&&b1500Inspection.checkpoint().phase==='complete'&&q.frames.some(x=>x.last?.kind==='run'&&x.last.fraction===1&&x.checkpoint?.phase==='complete')}",timeout=30000)
  finally:
   w=take_frames(p);w["terminal"]=audit(p);r.setdefault("runWitnesses",[]).append(w);persist()
  f=w["frames"];assert len(f)>=2 and all(x["probe"]==w["initial"]["probeUUID"] and x["board"]==w["initial"]["boardUUID"] for x in f)
  src=[]
  for x in f:
   if x["last"] and x["last"]["kind"]=="run":
    if not src or x["last"]["timestamp"]!=src[-1]["sourceTimestamp"]:src.append({"sourceTimestamp":x["last"]["timestamp"],"fraction":x["last"]["fraction"],"observerTimestamp":x["timestamp"],"observed":x["observed"]})
  delay=w["delay"];timingReceipt={"sourceFrames":src,"maxObserverRAFGapMs":max(y["timestamp"]-x["timestamp"] for x,y in zip(f,f[1:])),"maxObservedWallGapMs":max(y["observed"]-x["observed"] for x,y in zip(f,f[1:])),"maxSourceRAFGapMs":max((y["sourceTimestamp"]-x["sourceTimestamp"] for x,y in zip(src,src[1:])),default=0),"artificialDelayObservedMs":delay["observedAfter"]-delay["observedBefore"]};w["timingReceipt"]=timingReceipt;persist()
  assert len(src)>=2 and all(y["sourceTimestamp"]>x["sourceTimestamp"] for x,y in zip(src,src[1:])) and src[-1]["fraction"]==1 and timingReceipt["maxObserverRAFGapMs"]>=1000 and timingReceipt["maxSourceRAFGapMs"]>=1000 and timingReceipt["artificialDelayObservedMs"]>=1125
  assert w["terminal"]["snapshot"]["journal"][-1]["type"]=="complete";d=w["terminal"]["diagnostic"];assert not d["authoritative"] and not d["handoffAllowed"] and not d["physicalMeasurement"];assert "points" not in w["terminal"]["snapshot"]["state"]["receipt"];log(case+" exact request and diagnostic",p)
 def chart(p,module):
  p.locator("#curve").scroll_into_view_if_needed();p.evaluate("document.fonts.ready")
  q=p.evaluate("""()=>{const svg=document.querySelector('#curve'),view=svg.getBoundingClientRect(),rect=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,left:b.left,right:b.right,top:b.top,bottom:b.bottom}};const labels=[...svg.querySelectorAll('text')].map(e=>({text:e.textContent,rect:rect(e),font:getComputedStyle(e).font,fontSize:getComputedStyle(e).fontSize,visible:getComputedStyle(e).visibility==='visible'}));return {rect:rect(svg),labels,paths:[...svg.querySelectorAll('path')].map(e=>e.getAttribute('d')),points:[...svg.querySelectorAll('circle')].map(e=>({x:Number(e.getAttribute('cx')),y:Number(e.getAttribute('cy')),r:Number(e.getAttribute('r')),fill:e.getAttribute('fill')})),table:[...document.querySelectorAll('#result-table th')].map(e=>e.textContent),rows:document.querySelectorAll('#result-table tbody tr').length,fonts:[...document.fonts].map(f=>({family:f.family,status:f.status})),canvasBackground:b1500Inspection.scene().background}}""")
  f=a.out/(module+"-chart.png");p.locator("#curve").screenshot(path=str(f));q["file"]=f.name;q["sha256"]=sha(f);q["pixelSHA256"]=pixel_sha(f);q["audit"]=audit(p);r.setdefault("charts",[]).append(q);persist()
  units="Ideal signed current (mA)" if module in ("IV","arbitrary") else "Ideal capacitance (nF)";text=[x["text"] for x in q["labels"]];assert text.count(units)==text.count("Commanded bias (V)")==1 and len(q["paths"])==1 and q["paths"][0].startswith("M") and len(q["points"])==q["rows"]==len(q["audit"]["diagnostic"]["originalOutput"]["points"])
  assert all(x["visible"] and x["rect"]["w"]>0 and x["rect"]["h"]>0 for x in q["labels"]);assert all(q["rect"]["left"]-1<=x["rect"]["left"]<=x["rect"]["right"]<=q["rect"]["right"]+1 and q["rect"]["top"]-1<=x["rect"]["top"]<=x["rect"]["bottom"]<=q["rect"]["bottom"]+1 for x in q["labels"])
  assert q["table"]==["Command (V)","Terminal (V)","Current (mA)" if module in ("IV","arbitrary") else "C (nF)","Flag"];assert any("BTS Gothic"==x["family"].strip("\"'") and x["status"]=="loaded" for x in q["fonts"])
 def unknown(p,repair=False):
  p.wait_for_function("r=>b1500Inspection.unknownSaved()&&(!r||b1500Inspection.canRepair())",arg=repair,timeout=30000);q=audit(p);assert q["snapshot"] is None and q["scene"] is None and q["metrics"] is None and q["diagnostic"] is None and q["knownArtifact"] is None and not q["writable"];assert p.locator("#instrument").evaluate("e=>getComputedStyle(e).visibility")=="hidden" and p.locator("#export-result").is_disabled();return q
 def stage(p,module="IV"):
  if module=="CV":
   view(p,"console");ray(p,"mode-CV","mode-CV",screen=True,expect="mode");act(p,"swap","capacitor");values(p,{"startV":-1,"stopV":1,"points":5});b(p,"#apply-settings","settings")
  ports(p,module);power(p);probe(p)
 def arm_genuine_loss(p,key,kind,fault=None):
  p.evaluate("""([key,kind,fault,keyName])=>{const c=document.querySelector('#instrument'),gl=c.getContext('webgl2');const q={events:[],before:null,fault:null,frame:null,writes:[],expectedHold:null,faultKind:fault};window[key]=q;for(const type of ['webglcontextlost','webglcontextrestored'])c.addEventListener(type,e=>q.events.push({type:e.type,trusted:e.isTrusted,lost:gl.isContextLost()}));window.qaLoss=gl.getExtension('WEBGL_lose_context');if(!qaLoss)throw Error('context extension absent');const snap=()=>({raw:localStorage.getItem(keyName),snapshot:b1500Inspection.snapshot(),checkpoint:b1500Inspection.checkpoint(),metrics:b1500Inspection.metrics(),writable:b1500Inspection.writable(),lease:b1500Inspection.leaseHeld(),last:b1500Inspection.lastFrame()});function f(t){const last=b1500Inspection.lastFrame();if(!b1500Inspection.busy()||last?.kind!==kind){requestAnimationFrame(f);return}q.before=snap();q.frame={timestamp:t,observed:performance.now()};const get=Storage.prototype.getItem,set=Storage.prototype.setItem;if(fault){const expected=JSON.parse(q.before.raw);expected.journal.push({seq:expected.journal.length+1,type:'hold',payload:null});expected.state.pending=null;expected.state.receipt=null;expected.state.phase='held';q.expectedHold=JSON.stringify(expected);if(fault==='native-full'){let lo=0,hi=6000000;while(lo+1<hi){const m=(lo+hi)>>1;try{set.call(localStorage,'qa-quota','q'.repeat(m));lo=m}catch(e){if(e.name!=='QuotaExceededError')throw e;hi=m}}set.call(localStorage,'qa-quota','q'.repeat(lo));let rejected=false;try{set.call(localStorage,'qa-quota','q'.repeat(hi))}catch(e){if(e.name!=='QuotaExceededError')throw e;rejected=true}q.fault={lo,hi,rejected,retainedLength:get.call(localStorage,'qa-quota').length};}else if(fault==='injected-hold'){q.fault={explicitInjection:true,nativeQuotaNotFilled:true}}else throw Error('unknown QA fault');Storage.prototype.setItem=function(k,value){if(this!==localStorage||k!==keyName)return set.call(this,k,value);const row={attempt:value,before:get.call(this,k),nativeCalled:false,injected:false,result:null,errorName:null,after:null};q.writes.push(row);try{if(fault==='injected-hold'&&JSON.parse(value).journal.at(-1).type==='hold'){row.injected=true;throw new DOMException('QA injected exact hold write failure','QuotaExceededError')}row.nativeCalled=true;set.call(this,k,value);row.result='success'}catch(e){row.result='refused';row.errorName=e.name;throw e}finally{row.after=get.call(this,k)}}}qaLoss.loseContext()}requestAnimationFrame(f)}""",[key,kind,fault,KEY])
 def await_loss(p,key):
  p.wait_for_function("k=>window[k]?.before!==null&&window[k]?.events.some(x=>x.type==='webglcontextlost')&&!b1500Inspection.writable()&&b1500Inspection.scene()===null",arg=key,timeout=30000)
  return p.evaluate("k=>window[k]",key)

 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(executable_path=a.chrome,headless=not a.headful,args=["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"]);r["browserVersion"]=browser.version
   def context(**kw):return browser.new_context(viewport={"width":1440,"height":1000},device_scale_factor=1,color_scheme="light",accept_downloads=True,**kw)
   if a.suite=="normal":
    for module,output_hash in [("IV","73ad106bb9b9235e1dea6470b20e5c4dbaecfeffe4106102b15dbca73dc0fb6a"),("CV","eaee3df2a8deee43b10541c91eec1a6ae980a4b5d6c72e35adaa9a82cb185815")]:
     ctx=context();p=page(ctx);q=ready(p);assert q["raw"] is None and not q["snapshot"]["state"]["power"];capture(p,module+"-entry")
     if module=="IV":
      values(p,{"value":999999});pre=audit(p);b(p,"#apply-settings");post=audit(p);same(pre,post);assert "Resistor" in post["status"] and post["snapshot"]["state"]["fixture"]["revision"]==1;log("invalid 999999 ohm rejected before mutation",p);values(p,{"value":1000})
     stage(p,module);capture(p,module+"-seated")
     complete(p,module);capture(p,module+"-diagnostic");chart(p,module)
     p.wait_for_function("()=>b1500Inspection.knownArtifact()!==null",timeout=30000)
     assert audit(p)["knownArtifact"]["outputSHA"]==output_hash;f=download(p,"#export-known",module+"-known.json");assert sha(f)==output_hash
     f=download(p,"#export-result",module+"-diagnostic.json");assert json.loads(f.read_text())==audit(p)["diagnostic"];f=download(p,"#export-receipt",module+"-request.json");assert json.loads(f.read_text())==audit(p)["snapshot"]["state"]["receipt"];f=download(p,"#export-csv",module+"-diagnostic.csv");assert all(x.startswith("true,") for x in f.read_text().splitlines()[1:])
     act(p,"ack");probe(p);power(p);ports(p,module);assert audit(p)["snapshot"]["state"]["connected"]==[] and not audit(p)["snapshot"]["state"]["probeDown"];capture(p,module+"-returned")
     f=download(p,"#export",module+"-session.json");saved=f.read_text();terminalSHA=hashlib.sha256(saved.encode()).hexdigest();assert saved==audit(p)["raw"] and terminalSHA==UNPLUG_SHA["common" if module=="IV" else "hcur"][1];p.reload(wait_until="networkidle");q=ready(p);assert q["raw"]==saved;log(module+" exact reload",p);capture(p,module+"-reloaded");ctx.close()
    ctx=context();p=page(ctx);ready(p);values(p,{"value":2200,"stopV":.63});b(p,"#apply-settings","settings");stage(p);complete(p,"arbitrary");chart(p,"arbitrary");p.wait_for_function("()=>b1500Inspection.knownChecked()");assert audit(p)["knownArtifact"] is None and p.locator("#export-known").is_disabled();capture(p,"arbitrary-no-known-handoff");ctx.close()
   elif a.suite=="visual":
    g=a.visual_group
    if g!="narrow":
     ctx=browser.new_context(viewport={"width":1920,"height":1440},device_scale_factor=1,color_scheme="light");p=page(ctx);q=ready(p);r["baseline"]=q
     if g=="dark":
      pre=audit(p);b(p,"#theme");post=audit(p);same(pre,post);assert post["scene"]["background"]=="262725";r["themeWitness"]={"before":pre,"after":post}
     style=metric_fixture(p);caps={}
     for m in ["source","prior","refined"]:
      mode(p,m);caps[m]={}
      for v,w in GROUPS[g].items():
       view(p,v);c=capture(p,m+"-"+g+"-"+v,w);caps[m][v]=c
       if m=="refined":
        for label in {"panel":["MEAS.*"],"fixture":["PASSIVE COUPON FIXTURE*"],"ports":["FORCE","COMMON","LCUR","LPOT","HPOT","HCUR"],"rearModule":["FORCE","LCUR","LPOT","HPOT","HCUR"]}.get(v,[]):
         found=[x for x in c["audit"]["scene"]["labels"] if x["legend"]==label];assert len(found)==1 and found[0]["visible"] and found[0]["inside"] and found[0]["inkHeightPx"]>=12,(label,found)
        if v in ("rearModule","ports"):
         labels={x["legend"]:x for x in c["audit"]["scene"]["labels"]};assert len([x for x in labels if x.startswith("SLOT ")])==2 and all(labels[x]["visible"] and labels[x]["inside"] for x in ("SLOT 7 · B1517A TRIAX*","SLOT 9 · B1520A CMU*"));assert labels["COMMON"]["inside"]==(v=="ports")
     for v in GROUPS[g]:
      for m in ["prior","refined"]:
       delta=compare(caps["source"][v]["audit"]["scene"],caps[m][v]["audit"]["scene"]);assert max(delta.values())<=1e-12;r["comparisons"].append({"group":g,"view":v,"mode":m,"residual":delta})
     if g=="control":
      view(p,"panel");metric_scroll(p);ray(p,"front_measure",None);log("fictional donor measure is passive refined status indicator",p)
     style.evaluate("e=>e.remove()");persist();ctx.close()
    else:
     ctx=browser.new_context(viewport={"width":390,"height":844},device_scale_factor=1,color_scheme="light",has_touch=True,is_mobile=True);p=page(ctx);ready(p);r["narrow"]=[]
     for m in ["source","prior","refined"]:
      sel=f'button[data-mode="{m}"]';before=audit(p);arm(p,sel,["click"]);p.locator(sel).tap();events=take(p);after=audit(p);same(before,after);assert len(events)==1 and events[0]["trusted"] and events[0]["target"] and after["scene"]["mode"]==m
      d=p.evaluate("()=>({viewport:[innerWidth,innerHeight],root:document.documentElement.clientWidth,rootScroll:document.documentElement.scrollWidth,bodyScroll:document.body.scrollWidth,x:scrollX})");assert d["viewport"]==[390,844] and d["root"]==d["rootScroll"] and d["bodyScroll"]<=d["root"] and d["x"]==0;r["narrow"].append({"mode":m,"layout":d,"events":events,"before":before,"after":after});capture(p,"narrow-"+m)
     sel='button[data-act="power"]';pre=audit(p);arm(p,sel,["click"]);p.locator(sel).tap();ev=take(p);post=audit(p);assert len(ev)==1 and ev[0]["trusted"] and ev[0]["target"];one(pre,post,"power");r["narrow"].append({"action":"power","events":ev,"before":pre,"after":post});capture(p,"narrow-operated");ctx.close()
   else:
    # True mounted, active source session from trusted inputs, never fabricated.
    ctx=context();p=page(ctx);ready(p);stage(p);mounted=audit(p)["raw"];(a.out/"mounted.json").write_text(mounted);ctx.close()
    if a.authority_group in ("raw","all"):
     # Read denial hides prior mounted geometry, no writer or repair/export.
     ctx=context();p=page(ctx,False);p.add_init_script("""(()=>{const key=%s,raw=%s;localStorage.setItem(key,raw);const old=Storage.prototype.getItem;window.qaExact=()=>old.call(localStorage,key);Storage.prototype.getItem=function(k){if(k===key)throw new DOMException('QA denied','SecurityError');return old.call(this,k)}})()"""%(json.dumps(KEY),json.dumps(mounted)));p.goto(url,wait_until="networkidle");ready(p,False);unknown(p);assert p.locator("#export").is_disabled() and p.locator("#repair-btn").is_hidden() and p.evaluate("qaExact()")==mounted;log("denied startup exact raw",p);capture(p,"denied-startup");ctx.close()
     # Native lock first-acquisition race: an actual same-origin child document
     # writes/reads back the peer record synchronously inside the genuine lock
     # callback, before the queued trusted storage notification can run. The
     # product's synchronous callback must refuse before any inspection getter.
     ctx=context();p=page(ctx,False)
     p.add_init_script("""(([key,peerRaw])=>{if(window!==top)return;const q=window.qaFirst={events:[],writes:[],before:null,after:null},storageSet=Storage.prototype.setItem,request=navigator.locks.request.bind(navigator.locks);Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===key)q.writes.push(v);return storageSet.call(this,k,v)};addEventListener('storage',e=>q.events.push({key:e.key,newValue:e.newValue,trusted:e.isTrusted}),true);navigator.locks.request=(name,options,cb)=>request(name,options,async lock=>{if(name!==key||!lock)return cb(lock);const child=document.createElement('iframe');child.hidden=true;const loaded=new Promise(r=>child.addEventListener('load',r,{once:true}));child.srcdoc='<html><body>peer</body></html>';document.body.append(child);await loaded;q.before={raw:localStorage.getItem(key),events:q.events.length,lock:lock.name};q.peer=child.contentWindow.eval('localStorage.setItem('+JSON.stringify(key)+','+JSON.stringify(peerRaw)+');localStorage.getItem('+JSON.stringify(key)+')');const out=cb(lock);q.after={raw:localStorage.getItem(key),events:q.events.length,canvas:getComputedStyle(document.querySelector('#instrument')).visibility,authority:document.querySelector('#authority').textContent,powerDisabled:document.querySelector('button[data-act="power"]').disabled,exportDisabled:document.querySelector('#export').disabled};return out})})(%s)"""%json.dumps([KEY,mounted]))
     p.goto(url,wait_until="networkidle");ready(p,False);q=p.evaluate("qaFirst");log("first native lease before queued peer notification",p,q);assert q["before"]["raw"] is None and q["before"]["events"]==q["after"]["events"]==0 and q["before"]["lock"]==KEY and q["peer"]==q["after"]["raw"]==mounted and q["writes"]==[];assert q["after"]["canvas"]=="hidden" and q["after"]["powerDisabled"] and q["after"]["exportDisabled"] and "Storage changed outside lease" in q["after"]["authority"];first=unknown(p);assert not first["lease"];p.wait_for_function("k=>qaFirst.events.some(e=>e.key===k&&e.trusted)",arg=KEY);assert p.evaluate("qaFirst.writes")==[];capture(p,"first-lease-peer-before-notification");ctx.close()
     # Readable corrupt exact code units, explicit repair only.
     units=[65,0,0xD800,66,0xDC00,13,10];ctx=context();p=page(ctx,False);p.add_init_script("localStorage.setItem("+json.dumps(KEY)+",String.fromCharCode(..."+json.dumps(units)+"))");p.goto(url,wait_until="networkidle");ready(p,False);unknown(p,True);f=download(p,"#export","corrupt.utf16le.bin");assert f.read_bytes()==b"".join(x.to_bytes(2,"little") for x in units);capture(p,"corrupt-exact");chooser(p,"#repair-btn",a.out/"mounted.json");p.locator("#consent-dialog[open]").wait_for();b(p,"#consent-accept");assert audit(p)["raw"]==mounted and audit(p)["writable"];capture(p,"explicit-repair");ctx.close()
     # True same-origin clear and live export denial.
     ctx=context();p=page(ctx);ready(p);act(p,"power");peer=page(ctx,False);peer.goto(url.split(PATH)[0]+"/favicon.ico");peer.evaluate("localStorage.clear()");unknown(p);assert audit(p)["raw"] is None and p.locator("#export").is_disabled();capture(p,"actual-clear");ctx.close()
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
     ctx=context();p=page(ctx);ready(p);act(p,"power");before=audit(p)
     q=p.evaluate("""key=>{const get=Storage.prototype.getItem,set=Storage.prototype.setItem,q=window.qaNativeQuota={writes:[]};let lo=0,hi=6000000;while(lo+1<hi){const m=(lo+hi)>>1;try{set.call(localStorage,'qa-quota','q'.repeat(m));lo=m}catch(e){if(e.name!=='QuotaExceededError')throw e;hi=m}}set.call(localStorage,'qa-quota','q'.repeat(lo));let rejected=false;try{set.call(localStorage,'qa-quota','q'.repeat(hi))}catch(e){if(e.name!=='QuotaExceededError')throw e;rejected=true}q.capacity={lo,hi,rejected,retainedLength:get.call(localStorage,'qa-quota').length};Storage.prototype.setItem=function(k,v){if(k!==key||this!==localStorage)return set.call(this,k,v);const row={before:get.call(this,k),attempt:v,nativeCalled:true,result:null,errorName:null,after:null};q.writes.push(row);try{set.call(this,k,v);row.result='success'}catch(e){row.result='refused';row.errorName=e.name;throw e}finally{row.after=get.call(this,k)}};return q.capacity}""",KEY)
     r.setdefault("nativeQuotaPrecondition",{}).update(before=before,capacity=q);persist()
     try:act(p,"power",expect=False)
     finally:
      after=audit(p);w=p.evaluate("qaNativeQuota");log("actual native growing quota refusal",p,{"before":before,"after":after,"native":w})
     same(before,after);assert not after["writable"] and not after["unknown"] and q["hi"]-q["lo"]==1 and q["rejected"] and q["retainedLength"]==q["lo"] and len(w["writes"])==1;wr=w["writes"][0];assert wr["nativeCalled"] and wr["result"]=="refused" and wr["errorName"]=="QuotaExceededError" and wr["before"]==wr["after"]==before["raw"] and len(wr["attempt"])>len(wr["before"]);capture(p,"actual-quota");ctx.close()
     # Tampered verified original must refuse startup and preserve exact seeded raw.
     ctx=context();p=page(ctx,False,True);p.add_init_script("localStorage.setItem("+json.dumps(KEY)+","+json.dumps(mounted)+")");p.route("**/equipment/09-02/b1500a.glb",lambda route:route.fulfill(status=200,body=b"tampered",content_type="application/octet-stream"));p.goto(url,wait_until="networkidle");p.wait_for_function("()=>document.querySelector('#authority').textContent.includes('Source digest mismatch')");assert p.evaluate("typeof window.b1500Inspection")== "undefined" and p.evaluate("k=>localStorage.getItem(k)",KEY)==mounted;capture(p,"tampered-source");ctx.close()
     # Real verified source execution: first real fetch only; if a second
     # unchecked fetch were attempted, serve distinct inert poison bytes.
     ctx=context();p=page(ctx,False);seen=[];solver_path=a.public/"equipment/09-02/solver.mjs";source=solver_path.read_bytes()
     def poison(route):
      seen.append(route.request.url)
      if len(seen)==1:route.continue_()
      else:route.fulfill(status=200,body=b"globalThis.qaUncheckedSecondSolver=true;",content_type="text/javascript")
     p.route("**/equipment/09-02/solver.mjs",poison);p.goto(url,wait_until="networkidle");q=ready(p);assert seen==[url.split(PATH)[0]+"/equipment/09-02/solver.mjs"] and p.evaluate("typeof qaUncheckedSecondSolver")=="undefined" and q["raw"] is None and q["lease"];log("verified first solver fetch only",p,{"requests":seen,"sourceSHA":hashlib.sha256(source).hexdigest()});ctx.close()
     # Same-length source tamper, exact old stored raw untouched, no writer.
     ctx=context();p=page(ctx,False,True);p.add_init_script("localStorage.setItem("+json.dumps(KEY)+","+json.dumps(mounted)+")");bad=bytearray(source);bad[0]^=1;assert len(bad)==len(source) and bytes(bad)!=source;p.route("**/equipment/09-02/solver.mjs",lambda route:route.fulfill(status=200,body=bytes(bad),content_type="text/javascript"));p.goto(url,wait_until="networkidle");p.wait_for_function("()=>document.querySelector('#authority').textContent.includes('Source digest mismatch')");assert p.evaluate("typeof window.b1500Inspection")=="undefined" and p.evaluate("k=>localStorage.getItem(k)",KEY)==mounted;log("same-length solver tamper refuses",p,{"originalSHA":hashlib.sha256(source).hexdigest(),"tamperedSHA":hashlib.sha256(bad).hexdigest(),"bytes":len(source)});capture(p,"tampered-solver-same-length");ctx.close()
    if a.authority_group in ("consent","all"):
     # Exact peer readback before genuine affirmative for session, coupon, repair.
     fixture=a.out/"valid-fixture.json";fixture.write_text(json.dumps({"schema":"bts.two-terminal-fixture.v1","kind":"resistor","sampleId":"AUTH-R","revision":1,"contacts":[{"id":"A","role":"HI"},{"id":"B","role":"LO"}],"value":1000,"unit":"ohm","provenance":"QA ideal reference"}))
     bad=a.out/"invalid-fixture.json";bad.write_text(json.dumps({**json.loads(fixture.read_text()),"schema":"bts.parametric-sweep.v1"}))
     ctx=context();p=page(ctx);ready(p);pre=audit(p);chooser(p,"#import-fixture",bad);p.wait_for_function("()=>document.querySelector('#event').textContent.includes('Import refused')");assert not p.locator("#consent-dialog[open]").count();same(pre,audit(p));log("wrong schema rejected before consent",p)
     chooser(p,"#import-fixture",fixture);p.locator("#consent-dialog[open]").wait_for();b(p,"#consent-accept");p.wait_for_function("()=>b1500Inspection.snapshot().state.fixture.sampleId==='AUTH-R'");post=audit(p);one(pre,post,"import");assert post["snapshot"]["state"]["fixture"]["contacts"]==json.loads(fixture.read_text())["contacts"];capture(p,"valid-typed-fixture");ctx.close()
     ctx=context();p=page(ctx);ready(p);p.evaluate("""()=>{const old=File.prototype.text;let release;window.qaFileBegin=false;window.qaFileWaiting=false;window.qaRelease=()=>release?.();File.prototype.text=async function(){window.qaFileBegin=true;const t=await old.call(this);await new Promise(r=>{release=r;qaFileWaiting=true});return t}}""");chooser(p,"#import-fixture",fixture);p.wait_for_function("()=>qaFileBegin&&qaFileWaiting");act(p,"power");newer=audit(p);p.evaluate("qaRelease()");p.wait_for_function("()=>document.querySelector('#event').textContent.includes('Import refused')");same(newer,audit(p));assert not p.locator("#consent-dialog[open]").count();log("delayed file read stale authority refused",p);ctx.close()
     for kind,sel,file in [("session","#import-btn",a.out/"mounted.json"),("fixture","#import-fixture",fixture),("repair","#repair-btn",a.out/"mounted.json")]:
      ctx=context();p=page(ctx,False)
      if kind=="repair":p.add_init_script("localStorage.setItem("+json.dumps(KEY)+",'damaged')")
      p.goto(url,wait_until="networkidle");ready(p,kind!="repair");
      if kind=="repair":unknown(p,True)
      chooser(p,sel,file);p.locator("#consent-dialog[open]").wait_for();p.evaluate("document.querySelector('#consent-accept').click()");assert p.locator("#consent-dialog[open]").is_visible()
      p.evaluate("()=>{window.qaPeer=[];addEventListener('storage',e=>qaPeer.push({key:e.key,newValue:e.newValue,trusted:e.isTrusted}))}");peer=page(ctx,False);peer.goto(url.split(PATH)[0]+"/favicon.ico");peer.evaluate("([k,v])=>localStorage.setItem(k,v)",[KEY,mounted]);assert peer.evaluate("k=>localStorage.getItem(k)",KEY)==mounted
      before=unknown(p);assert not before["lease"] and before["raw"]==mounted;events=p.evaluate("qaPeer");assert any(e["key"]==KEY and e["newValue"]==mounted and e["trusted"] for e in events);log("peer direct exact readback before "+kind,p,events);b(p,"#consent-accept");after=unknown(p);assert after["raw"]==mounted and not after["lease"];capture(p,"peer-refusal-"+kind);ctx.close()
    if a.authority_group in ("gl","all"):
     # Synthetic context events must not reach or mutate Three renderer internals.
     # Actual native GL stays healthy; a real source view change after synthetic
     # loss must render different pixels before any synthetic restore is sent.
     ctx=context();p=page(ctx);ready(p);p.evaluate("""k=>{const original=Storage.prototype.setItem;window.qaSyntheticWrites=[];Storage.prototype.setItem=function(key,value){if(this===localStorage&&key===k)qaSyntheticWrites.push(value);return original.call(this,key,value)}}""",KEY);pre=audit(p);r["syntheticHealthy"]={"before":pre};p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");f1=a.out/"synthetic-healthy-before-canvas.png";p.locator("#instrument").screenshot(path=str(f1));injected=p.evaluate("""()=>{const c=document.querySelector('#instrument'),gl=c.getContext('webgl2'),before=gl.isContextLost(),e=new WebGLContextEvent('webglcontextlost',{cancelable:true});const returned=c.dispatchEvent(e);return {before,after:gl.isContextLost(),trusted:e.isTrusted,returned,prevented:e.defaultPrevented}}""");post=audit(p);r["syntheticHealthy"].update(loss=injected,afterLoss=post,ownWrites=p.evaluate("qaSyntheticWrites"));persist();same(pre,post);assert injected=={"before":False,"after":False,"trusted":False,"returned":True,"prevented":False} and post["writable"] and post["lease"] and p.evaluate("qaSyntheticWrites")==[];p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");fSame=a.out/"synthetic-healthy-same-view-after-loss.png";p.locator("#instrument").screenshot(path=str(fSame));r["syntheticHealthy"].update(beforePNG={"file":f1.name,"sha256":sha(f1),"pixelSHA256":pixel_sha(f1)},afterLossPNG={"file":fSame.name,"sha256":sha(fSame),"pixelSHA256":pixel_sha(fSame)});persist();assert pixel_sha(fSame)==pixel_sha(f1);view(p,"rear");p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");f2=a.out/"synthetic-healthy-moved-canvas.png";p.locator("#instrument").screenshot(path=str(f2));r["syntheticHealthy"]["genuineRearPNG"]={"file":f2.name,"sha256":sha(f2),"pixelSHA256":pixel_sha(f2)};persist();assert pixel_sha(f1)!=pixel_sha(f2);injected2=p.evaluate("""()=>{const c=document.querySelector('#instrument'),gl=c.getContext('webgl2'),e=new WebGLContextEvent('webglcontextrestored',{cancelable:true});const returned=c.dispatchEvent(e);return {lost:gl.isContextLost(),trusted:e.isTrusted,returned,prevented:e.defaultPrevented}}""");post=audit(p);r["syntheticHealthy"].update(restore=injected2,afterRestore=post,ownWrites=p.evaluate("qaSyntheticWrites"));persist();assert injected2=={"lost":False,"trusted":False,"returned":True,"prevented":False};same(pre,post);assert post["writable"] and post["lease"] and post["scene"]["view"]=="rear" and p.evaluate("qaSyntheticWrites")==[];p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");fRestore=a.out/"synthetic-healthy-same-rear-after-restore.png";p.locator("#instrument").screenshot(path=str(fRestore));r["syntheticHealthy"]["afterRestorePNG"]={"file":fRestore.name,"sha256":sha(fRestore),"pixelSHA256":pixel_sha(fRestore)};persist();assert pixel_sha(fRestore)==pixel_sha(f2);r.setdefault("extraImages",[]).extend([{"file":f.name,"sha256":sha(f),"pixelSHA256":pixel_sha(f)} for f in [f1,fSame,f2,fRestore]]);log("synthetic healthy GL events inert before Three",p,{"loss":injected,"restore":injected2,"sameFrontPixels":pixel_sha(fSame),"intentionalRearPixels":pixel_sha(f2),"sameRearPixels":pixel_sha(fRestore)});capture(p,"synthetic-healthy");ctx.close()
     # Real interrupted motion uses prearmed passive fault witness, exact
     # persisted endpoint and same source body, never interpolated fake custody.
     ctx=context();p=page(ctx);ready(p);ports(p,"IV");power(p);view(p,"fixture")
     arm_genuine_loss(p,"qaMotion","handling");act(p,"seat",expect=False);motion=await_loss(p,"qaMotion");one(r["actions"][-1]["before"],motion["before"],"seat");lost=audit(p);assert motion["before"]["checkpoint"]["probeDown"] and lost["raw"]==motion["before"]["raw"] and lost["scene"] is None and lost["metrics"] is None
     p.evaluate("qaLoss.restoreContext()");p.wait_for_function("()=>b1500Inspection.writable()&&b1500Inspection.scene()!==null",timeout=30000);restored=audit(p);same(lost,restored);assert not restored["busy"] and restored["metrics"]["probeLiftM"]==0 and restored["metrics"]["probeUUID"]==motion["before"]["metrics"]["probeUUID"] and restored["metrics"]["boardUUID"]==motion["before"]["metrics"]["boardUUID"];m=p.evaluate("qaMotion");assert m["events"]==[{"type":"webglcontextlost","trusted":True,"lost":True},{"type":"webglcontextrestored","trusted":True,"lost":False}];log("actual interrupted probe settles exact durable endpoint",p,{"motion":m,"lost":lost,"restored":restored});capture(p,"interrupted-probe-restored");ctx.close()
     # True GL loss with active numerical request and explicit recovery.
     ctx=context();p=page(ctx);ready(p);stage(p);arm_genuine_loss(p,"qaGL","run");act(p,"run",expect=False);motion=await_loss(p,"qaGL");before=motion["before"];one(r["actions"][-1]["before"],before,"run");lost=audit(p);one(before,lost,"hold");assert before["checkpoint"]["phase"]=="running" and lost["snapshot"]["state"]["receipt"] is None and not lost["writable"] and lost["scene"] is None;capture(p,"actual-gl-lost");synthetic=p.evaluate("""()=>{const c=document.querySelector('#instrument'),gl=c.getContext('webgl2'),e=new WebGLContextEvent('webglcontextrestored',{cancelable:true});return {returned:c.dispatchEvent(e),trusted:e.isTrusted,lost:gl.isContextLost(),prevented:e.defaultPrevented}}""");assert synthetic=={"returned":True,"trusted":False,"lost":True,"prevented":False};same(lost,audit(p));assert not audit(p)["writable"] and audit(p)["scene"] is None;log("synthetic premature restoration refused during actual loss",p,synthetic)
     p.evaluate("qaLoss.restoreContext()");p.wait_for_function("()=>b1500Inspection.writable()&&b1500Inspection.scene()!==null",timeout=30000);restored=audit(p);same(lost,restored);assert restored["checkpoint"]["phase"]=="held" and not restored["busy"];w=p.evaluate("qaGL");assert w["events"]==[{"type":"webglcontextlost","trusted":True,"lost":True},{"type":"webglcontextrestored","trusted":True,"lost":False}];log("actual GL held and restored",p,{"motion":w,"lost":lost,"restored":restored});act(p,"recover");wait_idle(p);capture(p,"explicit-gl-recovery");ctx.close()
     # Actual native restore dispatch: a genuine peer iframe write/readback
     # executes synchronously in a pre-product capture listener. No queued
     # storage notification can be delivered until the full event finishes.
     # A post-product listener records DOM refusal before any audit getter.
     ctx=context();p=page(ctx,False);p.add_init_script("""(([key,peerRaw])=>{if(window!==top)return;const q=window.qaRestorePeer={events:[],writes:[],before:null,after:null,peer:null};const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===key)q.writes.push(v);return set.call(this,k,v)};addEventListener('storage',e=>q.events.push({key:e.key,newValue:e.newValue,trusted:e.isTrusted}),true);document.addEventListener('DOMContentLoaded',()=>{const child=document.createElement('iframe');child.hidden=true;child.addEventListener('load',()=>{q.childReady=true},{once:true});child.srcdoc='<html><body>peer</body></html>';document.body.append(child);const c=document.querySelector('#instrument');c.addEventListener('webglcontextrestored',e=>{if(!e.isTrusted||c.getContext('webgl2').isContextLost()||!q.armed)return;q.before={raw:localStorage.getItem(key),events:q.events.length,trusted:e.isTrusted,nativeLost:c.getContext('webgl2').isContextLost()};q.peer=child.contentWindow.eval('localStorage.setItem('+JSON.stringify(key)+','+JSON.stringify(peerRaw)+');localStorage.getItem('+JSON.stringify(key)+')')},{capture:true})},{once:true})})(%s)"""%json.dumps([KEY,mounted]));p.goto(url,wait_until="networkidle");ready(p);p.wait_for_function("()=>qaRestorePeer.childReady");act(p,"power");pre=audit(p);p.evaluate("""()=>{const c=document.querySelector('#instrument'),gl=c.getContext('webgl2'),q=qaRestorePeer;q.armed=true;c.addEventListener('webglcontextrestored',e=>{q.after={raw:localStorage.getItem('%s'),events:q.events.length,trusted:e.isTrusted,nativeLost:gl.isContextLost(),canvas:getComputedStyle(c).visibility,authority:document.querySelector('#authority').textContent,powerDisabled:document.querySelector('button[data-act="power"]').disabled,exportDisabled:document.querySelector('#export').disabled}},{once:true});window.qaLoss=gl.getExtension('WEBGL_lose_context');qaLoss.loseContext()}"""%KEY);p.wait_for_function("()=>!b1500Inspection.writable()&&b1500Inspection.scene()===null");lost=audit(p);same(pre,lost);assert lost["lease"];p.evaluate("qaLoss.restoreContext()");p.wait_for_function("()=>qaRestorePeer.after!==null");q=p.evaluate("qaRestorePeer");log("actual native restore peer write before queued notification",p,{"prior":pre,"lost":lost,"peer":q});assert q["before"]=={"raw":pre["raw"],"events":0,"trusted":True,"nativeLost":False} and q["peer"]==q["after"]["raw"]==mounted and q["after"]["events"]==0 and q["after"]["trusted"] and not q["after"]["nativeLost"];assert q["after"]["canvas"]=="hidden" and q["after"]["powerDisabled"] and q["after"]["exportDisabled"] and "Storage changed outside lease" in q["after"]["authority"];assert q["writes"]==[pre["raw"]];u=unknown(p);assert not u["lease"] and u["raw"]==mounted;p.wait_for_function("k=>qaRestorePeer.events.some(e=>e.key===k&&e.trusted)",arg=KEY);capture(p,"restore-peer-before-notification");ctx.close()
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
     p.evaluate("qaLoss.restoreContext()");p.wait_for_function("()=>b1500Inspection.scene()!==null&&!b1500Inspection.writable()",timeout=30000);restored=audit(p);same(before,restored);assert restored["checkpoint"]["phase"]=="running" and not restored["busy"] and restored["snapshot"]["state"]["receipt"] is None;events=p.evaluate("qaInjectedHold.events");assert events==[{"type":"webglcontextlost","trusted":True,"lost":True},{"type":"webglcontextrestored","trusted":True,"lost":False}];log("simulated hold fault restored read-only",p,{"before":before,"after":after,"restored":restored,"events":events});capture(p,"injected-quota-hold-restored-readonly");ctx.close()
   browser.close()
  assert not r["pageErrors"] and not r["browserFailures"];assert all(x["expectedIntegrity"] and "Source digest mismatch" in x["text"] for x in r["consoleErrors"]);assert all(x["status"] in (200,304) for x in r["responses"]+r["browserResponses"]);origin=url.split(PATH)[0]
  assert all(not x["url"].startswith(("http://","https://")) or x["url"].startswith(origin+"/") for x in r["browserRequests"]+r["browserResponses"]);assert any(x["path"]=="/favicon.ico" and x["status"]==200 for x in r["responses"])
  exact_sources=["/equipment/09-02/"+x for x in ["b1500a.glb","solver.mjs","resistor-coupon.json","capacitor-coupon.json","example-iv.json","example-cv.json","contract.json"]]+["/simulations/crystal-palace/working-models/09-02.glb.gz"]
  receipts=[]
  for row in r["pages"]:
   pid=row["pageId"];entries=sum(x["pageId"]==pid and x["url"]==url for x in r["pageNavigations"]);counts={path:sum(x["pageId"]==pid and x["url"]==origin+path for x in r["browserRequests"]) for path in exact_sources};receipts.append({"pageId":pid,"entryCount":entries,"sourceRequestCounts":counts});assert all(n==entries for n in counts.values()),receipts[-1]
  r["exactSourceRequests"]=receipts;r["pass"]=True
 finally:
  persist();srv.shutdown()
if __name__=="__main__":main()
