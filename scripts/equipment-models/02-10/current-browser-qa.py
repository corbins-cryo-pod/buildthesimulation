#!/usr/bin/env python3
"""Prospective real headful desktop/narrow/metric + authority evidence for 02-10.
No physical Quest, chemistry, calibration or clearance qualification claimed.
Run each suite once on an exact reviewed isolated revision, retain partial files.
"""
import argparse,functools,hashlib,http.server,json,pathlib,threading,math,time
from playwright.sync_api import sync_playwright
from PIL import Image
KEY="bts.instrument.02-10.current.v1"
PATH="/equipment-prototypes/02-10/current/"
MODES=["source","prior","refined"]
BROAD={"whole":2.30,"front":2.04,"left":2.30,"side":2.04,"rear":2.04}
CLOSED={"panel":.62,"console":.37,"fascia":.55,"rearService":.75,"service":1.23}
CUT={"bay":.92,"chuck":.42,"input":.32,"output":.32,"service":1.23}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def expected_seat(a,side):
 # Exact binary64 arithmetic of pinned motion.mjs seats(), no tolerance.
 return [-.248 if side=="input" else .248,.06+a["snapshot"]["state"]["source"]["sample"]["thicknessUm"]/2e6,.042]
AUDIT_JS="""()=>{const x=window.delta12Inspection;let raw=null,readError=null;try{raw=localStorage.getItem('bts.instrument.02-10.current.v1')}catch(e){readError=e.message}
 return {snapshot:x?.snapshot()??null,checkpoint:x?.checkpoint()??null,diagnostic:x?.diagnostic()??null,knownArtifact:x?.knownArtifact()??null,knownChecked:x?.knownChecked()??false,scene:x?.scene()??null,metrics:x?.metrics()??null,writable:x?.writable()??false,lease:x?.leaseHeld()??false,busy:x?.busy()??false,unknown:x?.unknownSaved()??null,corrupt:x?.corrupt()??null,canRepair:x?.canRepair()??false,lastInput:x?.lastInput()??null,raw,readError,status:document.querySelector('#event')?.textContent,authority:document.querySelector('#authority')?.textContent,scroll:[scrollX,scrollY],viewport:[innerWidth,innerHeight]}}"""
def audit(p):return p.evaluate(AUDIT_JS)
def ready(p,writer=True):
 p.wait_for_function("writer=>window.delta12Inspection&&(!writer||delta12Inspection.writable())",arg=writer,timeout=30000)
 return audit(p)
def same_raw(a,b):assert a["raw"]==b["raw"] and a["snapshot"]==b["snapshot"],(a["status"],b["status"])
def one(a,b,kind):
 x=a["snapshot"]["journal"];y=b["snapshot"]["journal"];assert y[:-1]==x and len(y)==len(x)+1 and y[-1]["type"]==kind and y[-1]["seq"]==len(y)
 assert json.loads(b["raw"])==b["snapshot"]
def arm(p,selector,events):
 p.evaluate("""([sel,types])=>{if(window.deltaQAInput)throw Error('passive input witness already armed');const el=document.querySelector(sel),records=[],controller=new AbortController();if(!el)throw Error(sel);for(const type of types)el.addEventListener(type,e=>records.push({type:e.type,trusted:e.isTrusted,target:e.target===el,primary:e.isPrimary??null,button:e.button??null,x:e.clientX??null,y:e.clientY??null,pointerType:e.pointerType??null}),{capture:true,passive:true,signal:controller.signal});window.deltaQAInput={records,controller}}""",[selector,events])
def take(p):
 return p.evaluate("""()=>{const q=window.deltaQAInput;if(!q)return [];q.controller.abort();delete window.deltaQAInput;return q.records}""")
def button(p,sel,records,*,expected=None):
 row={"kind":"button","selector":sel,"before":audit(p)};records.append(row)
 try:
  loc=p.locator(sel);assert loc.count()==1 and loc.is_visible() and loc.is_enabled(),sel;arm(p,sel,["click"]);loc.click()
 finally:row["events"]=take(p);row["after"]=audit(p)
 assert len(row["events"])==1 and row["events"][0]["trusted"] and row["events"][0]["target"],row
 if expected:one(row["before"],row["after"],expected)
 if expected in ("dockInput","dockOutput","load","unload"):p.wait_for_function("()=>!delta12Inspection.busy()",timeout=30000)
 return row["after"]
def setting(p,name,value,records):
 sel='[data-param="'+name+'"]';row={"kind":"trusted-setting","name":name,"value":value,"before":audit(p)};records.append(row)
 try:
  e=p.locator(sel);assert e.count()==1 and e.is_enabled();arm(p,sel,["change"])
  if name=="model":
   e.focus();assert value=="mack" and e.input_value()=="ideal";p.keyboard.press("ArrowDown");p.keyboard.press("Tab")
  else:
   e.click();p.keyboard.press("Control+a");p.keyboard.type(str(value));p.keyboard.press("Tab")
 finally:row["events"]=take(p);row["after"]=audit(p)
 assert len(row["events"])==1 and row["events"][0]["trusted"] and row["events"][0]["target"],row
 one(row["before"],row["after"],"parameter");assert row["after"]["snapshot"]["state"]["params"][name]==value,row
 return row["after"]
def view(p,name,records):
 a=button(p,'button[data-view="'+name+'"]',records);assert a["scene"]["view"]==name;return a
def select_mode(p,name,records):
 before=audit(p);a=button(p,'button[data-mode="'+name+'"]',records);same_raw(before,a);assert a["scene"]["mode"]==name;assert a["writable"]==(name=="refined" and not a["scene"]["cut"]);return a
def physical(p,name,local,want,records,*,monitor=False,expected=None):
 row={"kind":"source-ray","target":name,"before":audit(p)};records.append(row)
 try:
  p.locator("#instrument").scroll_into_view_if_needed()
  t=p.evaluate("(n)=>delta12Inspection.monitorPoint(n)",name) if monitor else p.evaluate("([n,l])=>delta12Inspection.project(n,l)",[name,local])
  row["projection"]=t;assert t and all(-1<=v<=1 for v in t["ndc"]),t
  owner=p.evaluate("([x,y])=>({inside:x>=0&&x<innerWidth&&y>=0&&y<innerHeight,canvas:document.elementFromPoint(x,y)===document.querySelector('#instrument')})",[t["x"],t["y"]]);row["owner"]=owner;assert owner["inside"] and owner["canvas"],owner
  h=p.evaluate("([x,y])=>delta12Inspection.firstHit(x,y)",[t["x"],t["y"]]);row["hit"]=h;assert h and h["action"]==want,(name,t,h)
  if not monitor:assert h["name"]==name,(name,h)
  if monitor:assert h["name"]=="source monitor teaching interface",h
  arm(p,"#instrument",["pointerdown","pointerup"]);p.mouse.click(t["x"],t["y"])
 finally:row["events"]=take(p);row["after"]=audit(p)
 assert [x["type"] for x in row["events"]]==["pointerdown","pointerup"] and all(x["trusted"] and x["primary"] and x["target"] and x["button"]==0 and x["pointerType"]=="mouse" and abs(x["x"]-t["x"])<=1 and abs(x["y"]-t["y"])<=1 for x in row["events"]),row
 if expected:one(row["before"],row["after"],expected)
 if expected in ("dockInput","dockOutput","load","unload"):p.wait_for_function("()=>!delta12Inspection.busy()",timeout=30000)
 if want is None:same_raw(row["before"],row["after"])
 return row["after"]
def width(p):
 d=p.evaluate("()=>({viewport:[innerWidth,innerHeight],root:document.documentElement.clientWidth,rootScroll:document.documentElement.scrollWidth,bodyScroll:document.body.scrollWidth,x:scrollX})")
 assert d["root"]==d["rootScroll"] and d["bodyScroll"]<=d["root"] and d["x"]==0,d;return d
def metric_layout(p):
 return p.evaluate("""()=>{const c=document.querySelector('#instrument'),r=c.getBoundingClientRect();const rect=e=>{const a=e.getBoundingClientRect();return {left:a.left,top:a.top,right:a.right,bottom:a.bottom,width:a.width,height:a.height,docLeft:a.left+scrollX,docTop:a.top+scrollY,docRight:a.right+scrollX,docBottom:a.bottom+scrollY}};
 const adjacent=[];for(const sel of ['.mast','.intro','.notice','.workbench>article:first-child>.rail','.model-comparison','#model-caption','.views','.readouts','.workbench>article:nth-child(2)','.outputs','.history','footer']){const e=document.querySelector(sel);if(!e)continue;const a=e.getBoundingClientRect();adjacent.push({selector:sel,rect:rect(e),overlap:a.width>0&&a.height>0&&a.left<r.right&&a.right>r.left&&a.top<r.bottom&&a.bottom>r.top})}
 const hits=[];for(const y of [.02,.5,.98])for(const x of [.02,.5,.98]){const px=r.left+x*r.width,py=r.top+y*r.height;hits.push({x:px,y:py,owned:document.elementFromPoint(px,py)===c})}
 return {canvas:rect(c),client:[c.clientWidth,c.clientHeight],backing:[c.width,c.height],css:[getComputedStyle(c).width,getComputedStyle(c).height],dpr:devicePixelRatio,scroll:[scrollX,scrollY],viewport:[innerWidth,innerHeight],adjacent,hits}}""")
def metric_require(d):
 assert d["canvas"]==dict(left=0,top=0,right=1600,bottom=1200,width=1600,height=1200,docLeft=0,docTop=0,docRight=1600,docBottom=1200),d
 assert d["client"]==d["backing"]==[1600,1200] and d["css"]==["1600px","1200px"] and d["dpr"]==1 and d["scroll"]==[0,0],d
 assert len(d["hits"])==9 and all(x["owned"] for x in d["hits"]) and not any(x["overlap"] for x in d["adjacent"]),d
def metric_scroll(p):
 p.locator("#instrument").scroll_into_view_if_needed();p.evaluate("window.scrollTo(0,0)");metric_require(metric_layout(p))
def metric_fixture(p):
 css="""html,body{margin:0!important;padding:0!important;min-width:0!important}.mast,.intro,.notice{display:none!important}main.wrap{width:1600px!important;max-width:none!important;padding:0!important;margin:0!important}.workbench{display:block!important;width:1600px!important;margin:0!important;padding:0!important;gap:0!important}.workbench>article:first-child{display:flex!important;flex-direction:column!important;width:1600px!important;max-width:none!important;border:0!important;margin:0!important;padding:0!important}#instrument{order:-1!important;width:1600px!important;height:1200px!important;max-width:none!important;flex:none!important;border:0!important;margin:0!important;padding:0!important}"""
 style=p.add_style_tag(content=css);p.wait_for_function("()=>{const c=document.querySelector('#instrument');return c.clientWidth===1600&&c.clientHeight===1200&&c.width===1600&&c.height===1200}");metric_scroll(p);return style
def camera_delta(a,b):
 for k in ["view","zoom","left","right","top","bottom","drawingBuffer"]:assert a[k]==b[k],k
 return {k:max(abs(x-y) for x,y in zip(a[k],b[k])) for k in ["position","target","projection","worldInverse"]}
def arm_frames(p):
 p.evaluate("""()=>{if(window.deltaMotionQA)throw Error('motion observer exists');const x=window.delta12Inspection,q={initial:x.metrics(),frames:[],active:true,id:null};function sample(t){if(!q.active)return;const m=x.metrics();q.frames.push({timestamp:t,observed:performance.now(),busy:x.busy(),checkpoint:x.checkpoint(),last:x.lastFrame(),uuid:m?.waferUUID??null,position:m?.waferLocal??null});if(q.active)q.id=requestAnimationFrame(sample)}window.deltaMotionQA=q;q.id=requestAnimationFrame(sample)}""")
def take_frames(p):
 return p.evaluate("""()=>{const q=window.deltaMotionQA;if(!q)return null;q.active=false;cancelAnimationFrame(q.id);delete window.deltaMotionQA;return {initial:q.initial,frames:q.frames}}""")
def main():
 ap=argparse.ArgumentParser();ap.add_argument("--public",required=True,type=pathlib.Path);ap.add_argument("--out",required=True,type=pathlib.Path);ap.add_argument("--chrome",required=True);ap.add_argument("--revision",required=True);ap.add_argument("--suite",choices=["normal","visual","authority"],required=True);ap.add_argument("--headful",action="store_true");ap.add_argument("--visual-group",choices=["broad","closed-macro","cutaway-macro","dark","narrow"]);a=ap.parse_args();assert (a.suite=="visual")==bool(a.visual_group);a.out.mkdir(parents=True,exist_ok=True)
 result={"revision":a.revision,"suite":a.suite,"headfulRequested":a.headful,"chromePath":a.chrome,"scope":"raw-public-standalone-loopback-not-production","pass":False,"captures":[],"actions":[],"cameraComparisons":[],"pageErrors":[],"consoleErrors":[],"responses":[],"browserRequests":[],"browserResponses":[],"browserFailures":[],"navigations":[],"groups":[]}
 if a.visual_group:result["visualGroup"]=a.visual_group
 start_wall=time.monotonic()
 def persist():
  tmp=a.out/"evidence.tmp.json";tmp.write_text(json.dumps(result,indent=2,allow_nan=False));tmp.replace(a.out/"evidence.json")
 def timing(operation,stage,**extra):
  if not a.visual_group:return
  with (a.out/"stage-timing.jsonl").open("a",encoding="utf-8") as f:
   f.write(json.dumps({"elapsedSeconds":time.monotonic()-start_wall,"operation":operation,"stage":stage,**extra},allow_nan=False)+"\n");f.flush()
 class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*x):pass
  def send_response(self,code,message=None):result["responses"].append({"path":self.path,"status":code});super().send_response(code,message)
 srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(H,directory=str(a.public.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start();url=f"http://127.0.0.1:{srv.server_port}{PATH}";result["entryURL"]=url
 page_count=0
 def page(ctx,go=True,expected_integrity=False):
  nonlocal page_count
  p=ctx.new_page();page_count+=1;pid=page_count
  p.on("request",lambda r:result["browserRequests"].append({"page":pid,"url":r.url,"method":r.method,"resourceType":r.resource_type,"navigation":r.is_navigation_request()}))
  p.on("response",lambda r:result["browserResponses"].append({"page":pid,"url":r.url,"status":r.status,"method":r.request.method,"resourceType":r.request.resource_type}))
  p.on("requestfailed",lambda r:result["browserFailures"].append({"page":pid,"url":r.url,"method":r.method,"failure":r.failure}))
  p.on("framenavigated",lambda f:result["navigations"].append({"page":pid,"url":f.url}) if f==p.main_frame else None)
  p.on("pageerror",lambda e:result["pageErrors"].append(str(e)))
  p.on("console",lambda m:result["consoleErrors"].append({"text":m.text,"expectedIntegrity":expected_integrity}) if m.type=="error" else None)
  if go:p.goto(url,wait_until="networkidle");p.evaluate("document.fonts.ready")
  return p
 def capture(p,name,metric=None):
  timing(name,"start")
  if metric is not None:metric_scroll(p)
  timing(name,"layout-ready")
  p.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
  timing(name,"two-real-frames")
  before=audit(p);row={"file":name+".png","audit":before,"layoutBefore":metric_layout(p) if metric is not None else None};result["captures"].append(row)
  if a.visual_group:persist()
  timing(name,"before-png")
  f=a.out/row["file"]
  if metric is None:p.screenshot(path=str(f),full_page=True,animations="disabled")
  else:p.locator("#instrument").screenshot(path=str(f),animations="disabled")
  timing(name,"png-written")
  with Image.open(f) as im:row.update(width=im.width,height=im.height,sha256=sha(f));assert len(im.convert("RGB").resize((80,80)).getcolors(6400) or [])>20
  if metric is not None:
   row["layoutAfter"]=metric_layout(p);metric_require(row["layoutAfter"]);assert (row["width"],row["height"])==(1600,1200)
   v=before["scene"];assert v["drawingBuffer"]==[1600,1200] and abs(v["right"]-v["left"]-metric)<1e-10 and abs(v["top"]-v["bottom"]-metric*.75)<1e-10;assert max(camera_delta(v,audit(p)["scene"]).values())<=1e-12
  timing(name,"checks-complete")
  if a.visual_group:persist()
  return row
 def log(name,p,extra=None):
  result["groups"].append({"name":name,"audit":audit(p),"extra":extra})
  if a.visual_group:persist()
 def act(p,t):return button(p,'button[data-act="'+t+'"]',result["actions"],expected={"programDry":"program","programPredict":"program"}.get(t,t))
 def run_setup(p,program="programPredict",source="fixture"):
  act(p,"power")
  if source!="fixture":button(p,'button[data-source="'+source+'"]',result["actions"],expected="source")
  for t in ["door","dockInput","dockOutput","load","door",program]:act(p,t)
 def unknown_assert(p,repair=False):
  p.wait_for_function("repair=>delta12Inspection.unknownSaved()&&(!repair||delta12Inspection.canRepair())",arg=repair,timeout=30000)
  q=audit(p);assert q["snapshot"] is None and q["scene"] is None and q["metrics"] is None and q["diagnostic"] is None and q["knownArtifact"] is None and not q["writable"];assert p.locator("#maps").is_hidden() and p.locator("#curve-wrap").is_hidden();assert p.locator("#instrument").evaluate("e=>getComputedStyle(e).visibility")=="hidden";assert p.locator("#export-result").is_disabled()
  return q
 try:
  with sync_playwright() as pw:
   b=pw.chromium.launch(executable_path=a.chrome,headless=not a.headful,args=["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"]);result["browserVersion"]=b.version
   if a.suite=="normal":
    ctx=b.new_context(viewport={"width":1440,"height":1000},device_scale_factor=1,color_scheme="light",accept_downloads=True);p=page(ctx);q=ready(p);assert q["raw"] is None;assert "WebGL 2" in q["scene"]["renderer"]["version"];capture(p,"01-normal-entry")
    view(p,"console",result["actions"]);physical(p,"power",None,"power",result["actions"],monitor=True,expected="power")
    button(p,'button[data-source="upstream"]',result["actions"],expected="source")
    view(p,"bay",result["actions"]);physical(p,"door_grip",[0,0,.5],"door",result["actions"],expected="door")
    view(p,"console",result["actions"])
    result["dockWitnesses"]=[]
    for n in ["dockInput","dockOutput"]:
     arm_frames(p)
     try:physical(p,n,None,n,result["actions"],monitor=True,expected=n)
     finally:w=take_frames(p);result["dockWitnesses"].append(w)
     label="cassetteInput" if n=="dockInput" else "cassetteOutput";w["target"]=label;w["terminal"]=audit(p)
     assert any(x["busy"] and x["last"] and x["last"]["kind"]=="handling" and x["last"][label+"Local"][2]>.05 for x in w["frames"]);assert audit(p)["metrics"][label+"Local"][2]==.042 and audit(p)["metrics"][label+"UUID"]==w["initial"][label+"UUID"]
    view(p,"input",result["actions"]);arm_frames(p)
    try:physical(p,"input_tray",[0,.5,.3],"load",result["actions"],expected="load")
    finally:result["ingressWitness"]=take_frames(p)
    w=result["ingressWitness"];w["terminal"]=audit(p);assert any(x["busy"] and x["last"] and x["last"]["kind"]=="handling" and x["position"][2]>.05 for x in w["frames"]);assert audit(p)["metrics"]["waferLocal"][2]==.042 and audit(p)["metrics"]["waferUUID"]==w["initial"]["waferUUID"]
    capture(p,"02-same-input-wafer")
    view(p,"bay",result["actions"]);physical(p,"door_grip",[0,0,.5],"door",result["actions"],expected="door")
    view(p,"console",result["actions"]);physical(p,"programPredict",None,"programPredict",result["actions"],monitor=True,expected="program")
    view(p,"panel",result["actions"]);arm_frames(p)
    try:
     physical(p,"start_button",[0,.5,0],"start",result["actions"],expected="start")
     # Actual long main-thread frame gap, not a synthetic timestamp or clock.
     p.wait_for_function("()=>delta12Inspection.busy()")
     p.evaluate("()=>{const start=performance.now();while(performance.now()-start<2200){};return performance.now()-start}")
     p.wait_for_function("()=>!delta12Inspection.busy()&&delta12Inspection.checkpoint().phase==='complete'",timeout=65000)
    finally:result["motionWitness"]=take_frames(p)
    q=audit(p);result["motionWitness"]["terminal"]=q;receipt=q["snapshot"]["state"]["receipt"];r=q["diagnostic"];f=result["motionWitness"]["frames"];uid=result["motionWitness"]["initial"]["waferUUID"]
    assert all(x["uuid"]==uid for x in f) and q["metrics"]["waferUUID"]==uid
    seen=list(dict.fromkeys(x["last"]["phase"] for x in f if x["last"] and x["last"]["kind"]=="stage"));assert seen==["transfer-in","predict","rinse","dry","transfer-out"],seen
    gap=max(y["timestamp"]-x["timestamp"] for x,y in zip(f,f[1:]));result["motionWitness"]["maxActualFrameGapMs"]=gap;result["motionWitness"]["observedStages"]=seen;assert gap>=1000
    assert any(x["busy"] and math.dist(x["position"],f[0]["position"])>.002 for x in f)
    assert [x["payload"]["from"] for x in q["snapshot"]["journal"] if x["type"]=="advance"]==seen
    assert q["snapshot"]["schema"]=="bts.delta12aq.current.v2" and receipt["schema"]=="bts.delta12aq.receipt.v2" and "prediction" not in receipt and "metrics" not in receipt and "grid" not in receipt
    assert r["schema"]=="bts.delta12aq.local-diagnostic.v2" and not r["authoritative"] and not r["handoffAllowed"] and r["sampleId"]=="WAFER-MA6-001" and r["materialRevision"]==2 and r["diagnosticCandidateRevision"]==3 and r["metrics"]["openCells"]==695 and len(r["grid"]["dose"])==6400 and receipt["materialRevision"]==2
    assert r["grid"]["dose"]==q["snapshot"]["state"]["source"]["grid"]["values"] and r["input"]["mask"]==q["snapshot"]["state"]["source"]["mask"] and receipt["input"]==q["snapshot"]["state"]["source"] and receipt["recipe"]==q["snapshot"]["state"]["params"]
    log("actual ordered prediction / long frame / same uuid",p);capture(p,"03-prediction-result")
    button(p,"#roi-view",result["actions"]);capture(p,"04-local-roi-metric-detail");assert p.locator("#roi-toggle").is_enabled()
    with p.expect_download() as download:button(p,"#export-result",result["actions"])
    f=a.out/"current-runtime-diagnostic.json";download.value.save_as(str(f));assert json.loads(f.read_text())==r
    p.wait_for_function("()=>delta12Inspection.knownArtifact()?.id==='02-01-upstream-ideal-default'",timeout=30000)
    known=audit(p)["knownArtifact"];assert known=={"id":"02-01-upstream-ideal-default","input":"1fef6314dbf4687410b1cc7b2495a7eff7f76fb1646a475a4d9ef59e138afea2","recipe":"0e264e303a1b6eb6b1663ddae28f2c3d38d2328c89e980f8f0f1df3d75be2480","output":"f2b193c30616e5b15b03c027ff8d07f869fbeb2ad1306ca16286a073f4aa4429","solver":"52e530e2aa90ed2492187b9bee2b722ca35e47fe4209e6150ec7ebd12f47537c"}
    with p.expect_download() as download:button(p,"#export-known",result["actions"])
    f=a.out/"pinned-upstream-dry-numerical.json";download.value.save_as(str(f));assert sha(f)==known["output"] and json.loads(f.read_text())["schema"]=="bts.lithography.developed-resist.v1";log("exact pinned upstream runtime full-byte proof",p,known)
    with p.expect_download() as download:button(p,"#export-csv",result["actions"])
    f=a.out/"local-grid.csv";download.value.save_as(str(f));assert len(f.read_text().splitlines())==6401 and f.read_text().splitlines()[0].startswith("diagnostic_only,")
    with p.expect_download() as download:button(p,"#export-receipt",result["actions"])
    f=a.out/"portable-request.json";download.value.save_as(str(f));assert json.loads(f.read_text())==receipt and "prediction" not in json.loads(f.read_text())
    view(p,"console",result["actions"]);physical(p,"ack",None,"ack",result["actions"],monitor=True,expected="ack")
    view(p,"bay",result["actions"]);physical(p,"door_grip",[0,0,.5],"door",result["actions"],expected="door")
    view(p,"output",result["actions"]);arm_frames(p)
    try:physical(p,"wafer_substrate",[.3,.5,0],"wafer",result["actions"],expected="unload")
    finally:result["egressWitness"]=take_frames(p)
    w=result["egressWitness"];w["terminal"]=audit(p);assert any(x["busy"] and x["last"] and x["last"]["kind"]=="handling" and x["position"][2]>.05 for x in w["frames"]);assert not audit(p)["metrics"]["waferVisible"] and audit(p)["metrics"]["waferUUID"]==w["initial"]["waferUUID"]
    view(p,"bay",result["actions"]);physical(p,"door_grip",[0,0,.5],"door",result["actions"],expected="door");log("same wafer returned to output",p)
    raw=audit(p)["raw"];p.reload(wait_until="networkidle");ready(p);assert audit(p)["raw"]==raw
    with p.expect_download() as down:button(p,"#export",result["actions"])
    f=a.out/"terminal-session.json";down.value.save_as(str(f));assert f.read_text()==raw
    capture(p,"05-reloaded-terminal")
    # Fresh dry transfer and real hold/recovery branch, no film result.
    p.close();ctx.close();ctx=b.new_context(viewport={"width":1100,"height":800},device_scale_factor=1,color_scheme="dark");p=page(ctx);ready(p);run_setup(p,"programDry","upstream");act(p,"start");
    p.wait_for_function("()=>delta12Inspection.busy()&&delta12Inspection.lastFrame()?.fraction>0.08");act(p,"hold");assert audit(p)["snapshot"]["state"]["receipt"] is None;act(p,"recover");p.wait_for_function("()=>!delta12Inspection.busy()&&delta12Inspection.checkpoint().phase==='aborted'",timeout=30000)
    for t in ["ack","door","unload","door"]:act(p,t)
    assert audit(p)["snapshot"]["state"]["returned"]["revision"]==2 and audit(p)["snapshot"]["state"]["receipt"] is None;capture(p,"06-recovered-unchanged");log("true hold and return",p)
    (a.out/"dry-returned-session.json").write_text(audit(p)["raw"])
    with p.expect_file_chooser() as chooser:button(p,"#import-btn",result["actions"])
    chooser.value.set_files(str(a.out/"terminal-session.json"));p.locator("#consent-dialog[open]").wait_for();button(p,"#consent-accept",result["actions"]);p.wait_for_function("()=>delta12Inspection.snapshot()?.state?.receipt?.sampleId==='WAFER-MA6-001'",timeout=30000)
    assert audit(p)["raw"]==(a.out/"terminal-session.json").read_text();capture(p,"07-recovered-from-export");log("explicit exact full session restore",p)
    p.close();ctx.close()
    # Other exact known full-byte pins and arbitrary runtime-sensitive case.
    # Actual trusted controls, not receipt fixture insertion.
    for case,source,params,expected in [
     ("checkerboard-default","fixture",[],"5e3dc01231cfbc873cd7b2143e9a9ad9903d4fc809e5833519066847734b5e5b"),
     ("ladder-default","ladder",[("model","mack")],"59cca3e9563d6039f20fcdf09f747506a080fa055dfb0f09e1deb3315e5c1dfe"),
     ("sensitive-mack","ladder",[("model","mack"),("C",.0123),("n",3.3),("mTh",.51),("timeS",76.29954445259668)],None)]:
     ctx=b.new_context(viewport={"width":1100,"height":800},device_scale_factor=1,color_scheme="light",accept_downloads=True);p=page(ctx);ready(p);act(p,"power")
     if source!="fixture":button(p,'button[data-source="'+source+'"]',result["actions"],expected="source")
     for name,value in params:setting(p,name,value,result["actions"])
     for t in ["door","dockInput","dockOutput","load","door","programPredict","start"]:act(p,t)
     p.wait_for_function("()=>!delta12Inspection.busy()&&delta12Inspection.checkpoint().phase==='complete'",timeout=65000)
     q=audit(p);receipt=q["snapshot"]["state"]["receipt"];diag=q["diagnostic"];assert receipt["kind"]=="local-resist-diagnostic-request" and "prediction" not in receipt and "grid" not in receipt and "metrics" not in receipt and diag["schema"]=="bts.delta12aq.local-diagnostic.v2"
     if expected:
      p.wait_for_function("(s)=>delta12Inspection.knownArtifact()?.output===s",arg=expected,timeout=30000)
      k=audit(p)["knownArtifact"];pins={"checkerboard-default":("checkerboard-ideal-default","11cc710ac3f0fcc216fba1851740a9a2d4c193d3b41dd67832b1ad790a945f8f","0e264e303a1b6eb6b1663ddae28f2c3d38d2328c89e980f8f0f1df3d75be2480"),"ladder-default":("ladder-mack-default","e500d09b97211cb42360607acfec88b244fd70a97a2fd394fd03e558112a30eb","265c75236945c579113c22b4e6ec0411c256a7e5f04005646dd48b7bed60a714")}[case];assert (k["id"],k["input"],k["recipe"],k["solver"])==(*pins,"52e530e2aa90ed2492187b9bee2b722ca35e47fe4209e6150ec7ebd12f47537c")
      with p.expect_download() as down:button(p,"#export-known",result["actions"])
      out=a.out/("pinned-"+case+".json");down.value.save_as(str(out));assert sha(out)==expected and json.loads(out.read_text())["schema"]=="bts.lithography.developed-resist.v1"
      log("exact full-byte known case "+case,p)
     else:
      p.wait_for_function("()=>delta12Inspection.knownChecked()");assert audit(p)["knownArtifact"] is None and p.locator("#export-known").is_disabled()
      assert receipt["recipe"]["timeS"]==76.29954445259668 and receipt["recipe"]["C"]==.0123 and receipt["recipe"]["n"]==3.3 and receipt["recipe"]["mTh"]==.51
      with p.expect_download() as down:button(p,"#export-result",result["actions"])
      out=a.out/"sensitive-mack-current-runtime-diagnostic.json";down.value.save_as(str(out));assert json.loads(out.read_text())==diag and not diag["handoffAllowed"] and not diag["authoritative"]
      log("arbitrary sensitive live diagnostic, no known handoff",p,{"cell5ThicknessNm":diag["grid"]["thicknessNm"][5],"cell5Open":diag["grid"]["open"][5],"openCells":diag["metrics"]["openCells"]})
     capture(p,"actual-"+case);ctx.close()
   elif a.suite=="visual":
    group=a.visual_group
    persist();timing(group,"suite-start")
    if group!="narrow":
     ctx=b.new_context(viewport={"width":1920,"height":1440},device_scale_factor=1,color_scheme="light");p=page(ctx);ready(p)
     for t in ["power","door","dockInput","dockOutput","door"]:act(p,t)
     result["metricBaseline"]=audit(p);persist()
     assert result["metricBaseline"]["checkpoint"]=={"phase":"idle","custody":"outside","sequence":5,"receipt":False}
     timing(group,"setup-complete")
     def compare_set(name,views):
      allcaps={}
      for mode in MODES:
       timing(name,"before-mode",mode=mode);select_mode(p,mode,result["actions"]);allcaps[mode]={};timing(name,"mode-set",mode=mode)
       for v,w in views.items():
        timing(name,"before-view",mode=mode,view=v);view(p,v,result["actions"]);timing(name,"view-set",mode=mode,view=v)
        c=capture(p,mode+"-"+name+"-"+v,w);allcaps[mode][v]=c
        if mode=="refined":
         required={"fascia":["12 AQ   /   SUSS MicroTec"],"panel":["HOLD*","START*","STOP*"],"rearService":["SERVICE PANEL*"]}.get(v,[])
         for label in required:
          labs=[x for x in c["audit"]["scene"]["labels"] if x["legend"]==label];assert len(labs)==1 and labs[0]["inside"] and labs[0]["inkHeightPx"]>=14,(label,labs)
        timing(name,"view-verified",mode=mode,view=v);persist()
      for v in views:
       for mode in ["prior","refined"]:
        delta=camera_delta(allcaps["source"][v]["audit"]["scene"],allcaps[mode][v]["audit"]["scene"]);assert max(delta.values())<=1e-12;result["cameraComparisons"].append({"set":name,"view":v,"mode":mode,"residuals":delta});persist()
      timing(name,"pairs-complete")
     if group=="dark":
      before=audit(p);button(p,"#theme",result["actions"]);after=audit(p);same_raw(before,after);assert after["scene"]["background"]=="262725";result["themeWitness"]={"before":before,"after":after};persist()
      style=metric_fixture(p);compare_set("dark",{"whole":2.30});style.evaluate("e=>e.remove()")
      for mode in MODES:
       select_mode(p,mode,result["actions"]);view(p,"whole",result["actions"]);log("normal restored "+mode,p)
     else:
      style=metric_fixture(p)
      if group=="broad":compare_set("broad",BROAD)
      elif group=="closed-macro":compare_set("closed-macro",CLOSED)
      else:
       select_mode(p,"refined",result["actions"]);view(p,"fascia",result["actions"]);metric_scroll(p);physical(p,"DETAIL / plain family identity",[0,0,0],None,result["actions"]);log("passive authored fascia ray refuses action",p)
       select_mode(p,"refined",result["actions"]);button(p,"#cut",result["actions"]);compare_set("cutaway-macro",CUT)
       select_mode(p,"refined",result["actions"]);button(p,"#cut",result["actions"])
      style.evaluate("e=>e.remove()")
     p.close();ctx.close()
    else:
     # Genuine narrow touch-capable context, normal DOM not fixture.
     ctx=b.new_context(viewport={"width":390,"height":844},device_scale_factor=1,color_scheme="light",has_touch=True,is_mobile=True);p=page(ctx);ready(p)
     result["touchWitnesses"]=[]
     for mode in MODES:
      sel='button[data-mode="'+mode+'"]';before=audit(p);loc=p.locator(sel);arm(p,sel,["click"]);loc.tap();events=take(p);after=audit(p);assert len(events)==1 and events[0]["trusted"] and events[0]["target"] and after["scene"]["mode"]==mode;same_raw(before,after);result["touchWitnesses"].append({"kind":"mode","name":mode,"events":events,"before":before,"after":after});result["groups"].append({"name":"390px "+mode,"layout":width(p)});capture(p,"narrow-"+mode)
     for t in ["power","door"]:
      before=audit(p);loc=p.locator('button[data-act="'+t+'"]');arm(p,'button[data-act="'+t+'"]',["click"]);loc.tap();events=take(p);assert len(events)==1 and events[0]["trusted"] and events[0]["target"];after=audit(p);one(before,after,t);result["touchWitnesses"].append({"kind":"action","name":t,"events":events,"before":before,"after":after})
     result["groups"].append({"name":"390px trusted touch controls","layout":width(p)});capture(p,"narrow-operated")
     ctx.close()
    timing(group,"suite-checks-complete");persist()
   else:
    # Establish a real saved mounted input through trusted controls.
    ctx=b.new_context(viewport={"width":1425,"height":1000},device_scale_factor=1,accept_downloads=True);p=page(ctx);ready(p)
    for t in ["power","door","dockInput","dockOutput","load"]:act(p,t)
    raw=audit(p)["raw"];(a.out/"mounted-exact.json").write_text(raw);p.close();ctx.close()
    # Deliberate denied read before source startup, no cached DEFAULT custody.
    ctx=b.new_context(viewport={"width":1425,"height":1000},device_scale_factor=1);p=page(ctx,False)
    p.add_init_script("""(()=>{const key=%s,raw=%s;localStorage.setItem(key,raw);const old=Storage.prototype.getItem;window.qaExactRead=()=>old.call(localStorage,key);Storage.prototype.getItem=function(k){if(k===key)throw new DOMException('QA denied read','SecurityError');return old.call(this,k)}})()"""%(json.dumps(KEY),json.dumps(raw)))
    p.goto(url,wait_until="networkidle");ready(p,False);unknown_assert(p);assert p.locator("#export").is_disabled() and p.locator("#repair-btn").is_hidden() and p.evaluate("qaExactRead()")==raw;log("denied startup exact prior raw",p,{"actualPriorReadback":p.evaluate("qaExactRead()")});capture(p,"authority-denied-startup");ctx.close()
    # Exact corrupt code units via numeric transport, not Unicode normalization.
    units=[65,0,0xD800,66,0xDC00,13,10];ctx=b.new_context(viewport={"width":1425,"height":1000},device_scale_factor=1,accept_downloads=True);p=page(ctx,False)
    p.add_init_script("localStorage.setItem("+json.dumps(KEY)+",String.fromCharCode(..."+json.dumps(units)+"))");p.goto(url,wait_until="networkidle");ready(p,False);unknown_assert(p,True)
    assert p.evaluate("(k)=>{const x=localStorage.getItem(k);return Array.from({length:x.length},(_,i)=>x.charCodeAt(i))}",KEY)==units
    with p.expect_download() as down:button(p,"#export",result["actions"])
    f=a.out/"corrupt-exact.utf16le.bin";down.value.save_as(str(f));assert f.read_bytes()==b"".join(x.to_bytes(2,"little") for x in units);log("actual exact corrupt UTF16 forensic",p,{"units":units,"bytes":f.stat().st_size,"sha256":sha(f)});capture(p,"authority-corrupt")
    with p.expect_file_chooser() as chooser:button(p,"#repair-btn",result["actions"])
    chooser.value.set_files(str(a.out/"mounted-exact.json"));p.locator("#consent-dialog[open]").wait_for();button(p,"#consent-accept",result["actions"]);p.wait_for_function("()=>!delta12Inspection.unknownSaved()&&delta12Inspection.writable()");assert audit(p)["raw"]==raw;capture(p,"authority-repaired");ctx.close()
    # Authentic frozen V1 raw from both divergent actual Node runtimes.
    legacy=json.loads((a.public.parent/"tests/fixtures/equipment-02-10-legacy-v1-runtime-edge.json").read_text())
    for c in legacy["cases"]:
     assert hashlib.sha256(c["raw"].encode()).hexdigest()==c["sha256"]
    v1=legacy["cases"][0]["raw"]
    ctx=b.new_context(viewport={"width":1425,"height":1000},device_scale_factor=1,accept_downloads=True);p=page(ctx,False)
    p.add_init_script("localStorage.setItem("+json.dumps(KEY)+","+json.dumps(v1)+")");p.goto(url,wait_until="networkidle");ready(p,False);unknown_assert(p,True)
    assert audit(p)["raw"]==v1 and audit(p)["corrupt"]
    with p.expect_download() as down:button(p,"#export",result["actions"])
    f=a.out/"legacy-v1-exact.utf16le.bin";down.value.save_as(str(f));assert f.read_bytes()==v1.encode("utf-16le",errors="surrogatepass");log("actual exact legacy V1 forensic",p,{"legacySHA":legacy["cases"][0]["sha256"],"bytes":f.stat().st_size,"sha256":sha(f)})
    with p.expect_file_chooser() as chooser:button(p,"#repair-btn",result["actions"])
    chooser.value.set_files(str(a.out/"mounted-exact.json"));p.locator("#consent-dialog[open]").wait_for();button(p,"#consent-accept",result["actions"]);p.wait_for_function("()=>!delta12Inspection.unknownSaved()&&delta12Inspection.writable()");assert audit(p)["raw"]==raw;capture(p,"authority-explicit-legacy-repair");ctx.close()
    # Positive optical import through native file chooser and station consent.
    sourcefile=a.out/"exact-optical-source.json";sourcefile.write_bytes((a.public/"equipment/02-10/example-input.json").read_bytes())
    ctx=b.new_context(viewport={"width":1425,"height":1000},device_scale_factor=1);p=page(ctx);ready(p);act(p,"power")
    # Correct optical schema and nonblank sample ID are mandatory before
    # any consent: native file chooser, exact prior raw/no mutation retained.
    for field,value,reason in [("schema","bts.lithography.developed-resist.v1","optical source schema"),("sampleId","   ","sample identity")]:
     malformed=json.loads(sourcefile.read_text());malformed[field]=value;badfile=a.out/("malformed-"+field+".json");badfile.write_text(json.dumps(malformed));before=audit(p)
     with p.expect_file_chooser() as chooser:button(p,"#import-source",result["actions"])
     chooser.value.set_files(str(badfile));p.wait_for_function("reason=>document.querySelector('#event').textContent.includes('Input refused')&&document.querySelector('#event').textContent.includes(reason)",arg=reason)
     after=audit(p);same_raw(before,after);assert after["writable"] and not p.locator("#consent-dialog[open]").is_visible();log("malformed optical input refused before consent "+field,p,{"before":before,"malformedField":field,"malformedValue":value,"consentOpen":False})
    with p.expect_file_chooser() as chooser:button(p,"#import-source",result["actions"])
    chooser.value.set_files(str(sourcefile));p.locator("#consent-dialog[open]").wait_for();before=audit(p);button(p,"#consent-accept",result["actions"]);p.wait_for_function("()=>delta12Inspection.snapshot()?.state?.sourceLabel==='import'");q=audit(p);one(before,q,"source");assert q["snapshot"]["state"]["source"]==json.loads(sourcefile.read_text());capture(p,"authority-explicit-source-replacement");ctx.close()
    # Direct peer exact write/readback while each station-owned dialog is open.
    # The main window must become read-only before the truly trusted affirmative.
    for kind in ["session","repair","source"]:
     ctx=b.new_context(viewport={"width":1425,"height":1000},device_scale_factor=1);p=page(ctx,False)
     if kind=="repair":p.add_init_script("localStorage.setItem("+json.dumps(KEY)+","+json.dumps(v1)+")")
     p.goto(url,wait_until="networkidle");ready(p,kind!="repair")
     if kind=="repair":unknown_assert(p,True)
     else:act(p,"power")
     sel={"session":"#import-btn","repair":"#repair-btn","source":"#import-source"}[kind]
     with p.expect_file_chooser() as chooser:button(p,sel,result["actions"])
     chooser.value.set_files(str(sourcefile if kind=="source" else a.out/"mounted-exact.json"));p.locator("#consent-dialog[open]").wait_for()
     pre=audit(p);old=pre["raw"];assert pre["lease"] and p.locator("#consent-dialog").get_attribute("data-kind")==kind
     # Untrusted synthetic click must not accept, close or change raw.
     arm(p,"#consent-accept",["click"]);p.evaluate("document.querySelector('#consent-accept').click()");synthetic=take(p);assert len(synthetic)==1 and not synthetic[0]["trusted"] and synthetic[0]["target"];assert p.locator("#consent-dialog[open]").is_visible() and audit(p)["raw"]==old
     p.evaluate("""()=>{window.qaPeerEvents=[];addEventListener('storage',e=>qaPeerEvents.push({key:e.key,trusted:e.isTrusted,newValue:e.newValue}))}""")
     peer=page(ctx,False);peer.goto(url.split(PATH)[0]+"/favicon.ico")
     foreign=raw
     assert peer.evaluate("([k,v])=>{localStorage.setItem(k,v);return localStorage.getItem(k)}",[KEY,foreign])==foreign
     q=unknown_assert(p);assert not q["lease"] and not q["writable"] and q["raw"]==foreign and p.locator("#consent-dialog[open]").is_visible()
     events=p.evaluate("qaPeerEvents");assert any(x["key"]==KEY and x["trusted"] and x["newValue"]==foreign for x in events)
     log("peer exact readback / observed read-only before affirmative "+kind,p,{"peerRaw":foreign,"events":events,"syntheticAffirmative":synthetic})
     button(p,"#consent-accept",result["actions"]);p.wait_for_function("()=>!document.querySelector('#consent-dialog').open&&document.querySelector('#event').textContent.includes('refused')")
     q=audit(p);assert q["raw"]==foreign and q["snapshot"] is None and q["unknown"] and not q["writable"] and not q["lease"] and peer.evaluate("(k)=>localStorage.getItem(k)",KEY)==foreign
     log("trusted affirmative refused after peer drift "+kind,p,{"peerRaw":peer.evaluate("(k)=>localStorage.getItem(k)",KEY),"affirmative":result["actions"][-1]});capture(p,"authority-peer-consent-refused-"+kind);ctx.close()
    # Known live raw changes are not adopted. A real same-origin clear event
    # is not a synthetic StorageEvent or sessionStorage clear.
    ctx=b.new_context(viewport={"width":1425,"height":1000},device_scale_factor=1);p=page(ctx);ready(p);act(p,"power");peer=page(ctx);ready(peer,False);assert not audit(peer)["writable"]
    third=page(ctx,False);third.goto(url.split(PATH)[0]+"/favicon.ico");third.evaluate("localStorage.clear()");unknown_assert(p);unknown_assert(peer);assert audit(p)["raw"] is None and p.locator("#export").is_disabled() and peer.locator("#export").is_disabled();log("actual localStorage null clear writer and peer",p,{"peer":audit(peer)});capture(p,"authority-real-clear");capture(peer,"authority-clear-peer");ctx.close()
    # Live export denial from known mounted input must hide old cached state.
    ctx=b.new_context(viewport={"width":1425,"height":1000},device_scale_factor=1);p=page(ctx,False);p.add_init_script("localStorage.setItem("+json.dumps(KEY)+","+json.dumps(raw)+")");p.goto(url,wait_until="networkidle");ready(p);p.evaluate("""k=>{const old=Storage.prototype.getItem;window.qaExactRead=()=>old.call(localStorage,k);Storage.prototype.getItem=function(x){if(x===k)throw new DOMException('QA active read denied','SecurityError');return old.call(this,x)}}""",KEY);button(p,"#export",result["actions"]);unknown_assert(p);assert p.evaluate("qaExactRead()")==raw;log("live export denial exact prior raw",p,{"actualPriorReadback":p.evaluate("qaExactRead()")});capture(p,"authority-live-export-denial");ctx.close()
    # Actual storage quota, exact old raw, no false durable hold.
    ctx=b.new_context(viewport={"width":1425,"height":1000},device_scale_factor=1);p=page(ctx);ready(p);act(p,"power");old=audit(p)["raw"]
    quota=p.evaluate("""()=>{let lo=0,hi=6000000;while(lo+1<hi){const m=Math.floor((lo+hi)/2);try{localStorage.setItem('qa-native-quota','q'.repeat(m));lo=m}catch(e){if(e.name!=='QuotaExceededError')throw e;hi=m}}localStorage.setItem('qa-native-quota','q'.repeat(lo));return {lo,hi}}""");button(p,'button[data-act="door"]',result["actions"]);q=audit(p);assert q["raw"]==old and not q["writable"] and not q["unknown"] and "quota" in q["status"].lower();log("native quota old state exact",p,quota);capture(p,"authority-native-quota");ctx.close()
    # Interrupt an actual authored ingress. Its one load event is already
    # durable; context loss must not invent an active process hold.
    ctx=b.new_context(viewport={"width":1425,"height":1000},device_scale_factor=1);p=page(ctx);ready(p)
    for t in ["power","door","dockInput","dockOutput"]:act(p,t)
    # Real trusted load (no wait-to-settle). Arm passive click and then
    # observe one actual active handling frame, retaining a synchronous audit
    # before the deliberate genuine GL loss in that very same JS evaluation.
    loc=p.locator('button[data-act="load"]');load_before=audit(p);arm(p,'button[data-act="load"]',["click"]);loc.click()
    trigger="""()=>{const x=delta12Inspection;if(!x.busy()||x.lastFrame()?.kind!=='handling')return false;
     const q=window.deltaQAInput,records=q.records.slice();q.controller.abort();delete window.deltaQAInput;
     const before=(%s)(),c=document.querySelector('#instrument'),gl=c.getContext('webgl2');
     window.qaIngressEvents=[];for(const type of ['webglcontextlost','webglcontextrestored'])c.addEventListener(type,e=>qaIngressEvents.push({type:e.type,trusted:e.isTrusted,lost:gl.isContextLost()}));
     window.qaLoss=gl.getExtension('WEBGL_lose_context');if(!qaLoss)throw Error('context extension absent');qaLoss.loseContext();return {before,events:records}}"""%AUDIT_JS
    captured=p.wait_for_function(trigger,timeout=30000).json_value();before=captured["before"];load_events=captured["events"];uid=before["metrics"]["waferUUID"]
    result["actions"].append({"kind":"button","selector":'button[data-act="load"]',"before":load_before,"after":before,"events":load_events})
    result["interruptedIngress"]={"load":{"before":load_before,"after":before,"events":load_events},"before":before};persist()
    assert len(load_events)==1 and load_events[0]["trusted"] and load_events[0]["target"] and load_events[0]["type"]=="click";one(load_before,before,"load")
    p.wait_for_function("()=>delta12Inspection.scene()===null&&!delta12Inspection.writable()");after=audit(p)
    result["interruptedIngress"].update(lost=after,lostEvents=p.evaluate("qaIngressEvents"));persist()
    same_raw(before,after);assert after["snapshot"]["journal"][-1]["type"]=="load"
    p.evaluate("qaLoss.restoreContext()")
    try:p.wait_for_function("()=>delta12Inspection.writable()&&delta12Inspection.scene()!==null",timeout=30000)
    finally:
     q=audit(p);events=p.evaluate("qaIngressEvents");expected=expected_seat(before,"input")
     result["interruptedIngress"].update(restored=q,events=events,expectedLocal=expected);persist()
    assert q["raw"]==before["raw"],"restore raw mismatch"
    assert q["snapshot"]==before["snapshot"],"restore snapshot mismatch"
    assert q["metrics"]["waferUUID"]==uid,"restore UUID mismatch"
    assert q["metrics"]["waferLocal"]==expected,("restore exact source seat mismatch",q["metrics"]["waferLocal"],expected)
    assert q["metrics"]["waferVisible"],"restore visibility mismatch"
    assert before["writable"] and before["lease"] and before["busy"] and before["scene"] is not None and not after["writable"] and after["lease"] and after["scene"] is None and after["metrics"] is None and not after["busy"] and q["writable"] and q["lease"] and not q["busy"] and q["scene"] is not None,"restore context/lease/custody mismatch"
    assert events==[{"type":"webglcontextlost","trusted":True,"lost":True},{"type":"webglcontextrestored","trusted":True,"lost":False}],"restore trusted events mismatch"
    log("actual interrupted ingress exact durable checkpoint",p,{"before":before,"lost":after,"events":events,"expectedLocal":expected});capture(p,"authority-ingress-restored-checkpoint");ctx.close()
    # Genuine WebGL lost/restore while busy; actual hold or exact prior raw.
    ctx=b.new_context(viewport={"width":1425,"height":1000},device_scale_factor=1);p=page(ctx);ready(p);run_setup(p);act(p,"start");before=audit(p)
    p.evaluate("""()=>{const c=document.querySelector('#instrument'),gl=c.getContext('webgl2');window.qaContextEvents=[];for(const type of ['webglcontextlost','webglcontextrestored'])c.addEventListener(type,e=>qaContextEvents.push({type:e.type,trusted:e.isTrusted,lost:gl.isContextLost()}));c.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));window.qaLoss=gl.getExtension('WEBGL_lose_context');if(!qaLoss)throw Error('context extension absent')}""")
    assert audit(p)["raw"]==before["raw"] and audit(p)["writable"]
    p.evaluate("qaLoss.loseContext()")
    p.wait_for_function("()=>!delta12Inspection.writable()&&delta12Inspection.scene()===null");q=audit(p);assert q["snapshot"]["state"]["phase"]=="held" and q["snapshot"]["journal"][:-1]==before["snapshot"]["journal"];assert q["snapshot"]["journal"][-1]["type"]=="hold";capture(p,"authority-context-lost")
    p.evaluate("qaLoss.restoreContext()");p.wait_for_function("()=>delta12Inspection.writable()&&delta12Inspection.scene()!==null",timeout=30000);assert audit(p)["raw"]==q["raw"];events=p.evaluate("qaContextEvents");assert events==[{"type":"webglcontextlost","trusted":False,"lost":False},{"type":"webglcontextlost","trusted":True,"lost":True},{"type":"webglcontextrestored","trusted":True,"lost":False}];log("actual context loss hold and restore",p,{"before":before,"lost":q,"events":events});capture(p,"authority-context-restored");ctx.close()
    # Stale asynchronous source chooser: actual user selects file, another
    # trusted action changes the terminal state before the read completes.
    ctx=b.new_context(viewport={"width":1425,"height":1000},device_scale_factor=1);p=page(ctx);ready(p);act(p,"power")
    p.evaluate("""()=>{const old=File.prototype.text;File.prototype.text=function(){if(this.name==='stale-source.json')return new Promise(resolve=>{window.qaSourceRelease=()=>old.call(this).then(resolve)});return old.call(this)}}""")
    f=a.out/"stale-source.json";f.write_bytes((a.public/"equipment/02-10/example-input.json").read_bytes())
    with p.expect_file_chooser() as chooser:button(p,"#import-source",result["actions"])
    chooser.value.set_files(str(f));p.wait_for_function("()=>typeof qaSourceRelease==='function'");act(p,"door");after=audit(p)["raw"];p.evaluate("qaSourceRelease()");p.wait_for_function("()=>document.querySelector('#event').textContent.includes('Station changed')");assert audit(p)["raw"]==after;log("stale async source import refused",p,{"exactRawBeforeAsyncRelease":after});ctx.close()
    # Native quota + genuine context loss: source attempts the durable hold
    # but exact prior raw must remain, no fabricated hold or successor writer.
    ctx=b.new_context(viewport={"width":1425,"height":1000},device_scale_factor=1);p=page(ctx);ready(p);run_setup(p);act(p,"start");before=audit(p)
    q=p.evaluate("""()=>{let lo=0,hi=6000000;while(lo+1<hi){const m=Math.floor((lo+hi)/2);try{localStorage.setItem('qa-native-quota','q'.repeat(m));lo=m}catch(e){if(e.name!=='QuotaExceededError')throw e;hi=m}}localStorage.setItem('qa-native-quota','q'.repeat(lo));const c=document.querySelector('#instrument'),gl=c.getContext('webgl2');window.qaCombinedEvents=[];c.addEventListener('webglcontextlost',e=>qaCombinedEvents.push({trusted:e.isTrusted,lost:gl.isContextLost()}));window.qaLoss=gl.getExtension('WEBGL_lose_context');qaLoss.loseContext();return {lo,hi}}""")
    p.wait_for_function("()=>!delta12Inspection.writable()&&delta12Inspection.scene()===null");after=audit(p);assert after["raw"]==before["raw"] and after["snapshot"]==before["snapshot"] and after["snapshot"]["journal"][-1]["type"]=="start";events=p.evaluate("qaCombinedEvents");assert events==[{"trusted":True,"lost":True}];log("actual quota + GL failed durable hold exact prior",p,{"quota":q,"before":before,"events":events});capture(p,"authority-quota-context-lost");ctx.close()
    # Tampered source fetch must never acquire writer / overwrite seeded raw.
    ctx=b.new_context(viewport={"width":1425,"height":1000},device_scale_factor=1);p=page(ctx,False,True);p.add_init_script("localStorage.setItem("+json.dumps(KEY)+","+json.dumps(raw)+")")
    p.route("**/equipment/02-10/delta12aq.glb",lambda route:route.fulfill(status=200,body=b"tampered verified-source fixture",content_type="application/octet-stream"));p.goto(url,wait_until="networkidle")
    p.wait_for_function("()=>document.querySelector('#authority').textContent.includes('Source digest mismatch')");assert p.evaluate("(k)=>localStorage.getItem(k)",KEY)==raw and p.evaluate("typeof window.delta12Inspection")== "undefined";log("tampered verified source no writer or overwrite",p,{"exactSeed":raw});capture(p,"authority-tampered-source");ctx.close()
   b.close()
  assert not result["pageErrors"],result["pageErrors"]
  unexpected=[x for x in result["consoleErrors"] if not x["expectedIntegrity"]];assert not unexpected,unexpected
  if a.suite=="authority":assert any("Source digest mismatch" in x["text"] for x in result["consoleErrors"] if x["expectedIntegrity"])
  assert result["responses"] and all(x["status"] in (200,304) for x in result["responses"]),result["responses"]
  origin=url.split(PATH)[0];assert result["browserRequests"] and result["browserResponses"] and any(x["url"]==url for x in result["browserResponses"]);assert not result["browserFailures"],result["browserFailures"]
  for x in result["browserRequests"]+result["browserResponses"]:
   if x["url"].startswith(("http://","https://")):assert x["url"].startswith(origin+"/"),x
  assert all(x["status"] in (200,304) for x in result["browserResponses"]),result["browserResponses"]
  assert any(x["path"]=="/favicon.ico" and x["status"]==200 for x in result["responses"])
  result["pass"]=True
 finally:
  try:
   persist()
  except Exception as e:
   result["pass"]=False;(a.out/"serialization-failure.txt").write_text(repr(e));(a.out/"evidence-best-effort.json").write_text(json.dumps(result,indent=2,default=repr));raise
  finally:srv.shutdown()
if __name__=="__main__":main()
