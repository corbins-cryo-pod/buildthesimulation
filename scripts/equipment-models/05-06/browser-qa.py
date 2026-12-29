"""Standalone ResMap source-motion and exact synthetic sheet report, actual runner only."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
import argparse, hashlib, json, traceback, math, struct
from PIL import Image, ImageStat
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser();parser.add_argument("--chrome",required=True);parser.add_argument("--public",default="public");parser.add_argument("--out",required=True)
args=parser.parse_args();out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(Path(args.public).resolve())))
Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}";url=base+"/equipment-prototypes/05-06/current/"
events=[];screens=[];errors=[];requests=[];console=[];dialogs=[];decisions=[];peer_evidence=[];restorations=[];layout=[];startup=[];metric_evidence=[]
key="bts.instrument.05-06.current.v1"
def step(name,**facts):
    events.append(dict(step=name,**facts));print(name,json.dumps(facts,ensure_ascii=False),flush=True)
def snap(p):return p.evaluate("resmapInspection.snapshot()")
def metrics(p):return p.evaluate("resmapInspection.metrics()")
def raw(p):return p.evaluate("(k)=>localStorage.getItem(k)",key)
def hashraw(s):return hashlib.sha256(s.encode()).hexdigest()
def wait(p):p.wait_for_function("window.resmapInspection!==undefined&&!resmapInspection.busy()",timeout=30000)
def capture(p,name,selector=None):
    path=out/(name+".png")
    if selector:p.locator(selector).screenshot(path=path)
    else:p.screenshot(path=path,full_page=True)
    with Image.open(path) as im:
        rgb=im.convert("RGB");std=ImageStat.Stat(rgb).stddev
        assert rgb.width>300 and rgb.height>300 and max(std)>5,(name,rgb.size,std)
        screens.append(dict(name=name,width=rgb.width,height=rgb.height,stddev=std,sha256=hashlib.sha256(path.read_bytes()).hexdigest()))
# Common 1.43 m source views and .016 m tip macro retain their declared
# orthographic widths. Integral evidence-only canvas stage uses the same
# actual renderer/pose, no fitting or source geometry mutation.
METRIC_W,METRIC_H=1600,1340
METRIC_VP={"width":1840,"height":1500}
METRIC_POSES={
 "broad":([.94,.72,1.05],[.055,.19,.015]),"front":([.055,.19,1.4],[.055,.19,.015]),
 "side":([1.4,.19,.015],[.055,.19,.015]),"rear":([.055,.19,-1.4],[.055,.19,.015]),
 "photo":([-.84,.63,1.05],[.055,.19,.015])}
def source_corners():
    b=(Path(args.public)/"equipment/05-06/resmap-178.glb").read_bytes();n=struct.unpack_from("<I",b,12)[0];j=json.loads(b[20:20+n])
    corners=[]
    for node in j["nodes"]:
        if "mesh" not in node:continue
        for primitive in j["meshes"][node["mesh"]]["primitives"]:
            a=j["accessors"][primitive["attributes"]["POSITION"]]
            for x in [a["min"][0],a["max"][0]]:
                for y in [a["min"][1],a["max"][1]]:
                    for z in [a["min"][2],a["max"][2]]:corners.append([node["name"],[x,y,z]])
    return corners
def normalize(v):
    n=math.sqrt(sum(x*x for x in v));return [x/n for x in v]
def cross(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
def metric_capture(p,name,screen,macro=False):
    canvas=p.locator("#instrument");original=p.viewport_size;style=canvas.get_attribute("style")
    try:
        p.set_viewport_size(METRIC_VP);p.evaluate("window.scrollTo(0,0)")
        canvas.evaluate("(c)=>{c.style.cssText='position:fixed;left:120px;top:80px;width:1600px;height:1340px;margin:0;padding:0;border:0;z-index:2147483000;box-sizing:border-box'}")
        p.wait_for_function("(()=>{const c=document.querySelector('#instrument'),r=c.getBoundingClientRect(),g=c.getContext('webgl2');return r.width===1600&&r.height===1340&&c.width===1600&&c.height===1340&&g.drawingBufferWidth===1600&&g.drawingBufferHeight===1340})()",timeout=15000)
        rect=canvas.evaluate("""c=>{const r=c.getBoundingClientRect(),g=c.getContext('webgl2'),s=getComputedStyle(c),xs=[r.left+.5,r.left+r.width/2,r.right-.5],ys=[r.top+.5,r.top+r.height/2,r.bottom-.5];return {x:r.x,y:r.y,width:r.width,height:r.height,bufferWidth:g.drawingBufferWidth,bufferHeight:g.drawingBufferHeight,canvasWidth:c.width,canvasHeight:c.height,dpr:devicePixelRatio,scrollX,scrollY,border:[s.borderLeftWidth,s.borderTopWidth,s.borderRightWidth,s.borderBottomWidth],padding:[s.paddingLeft,s.paddingTop,s.paddingRight,s.paddingBottom],ownership:xs.flatMap(x=>ys.map(y=>document.elementFromPoint(x,y)===c))}}""")
        target="probe_yaw" if macro else "cabinet"
        points=p.evaluate("([n,pts])=>pts.map(v=>resmapInspection.project(n,v))",[target,[[0,0,0],[1,0,0],[0,1,0],[0,0,1]]])
        vec=[[points[i][j]-points[0][j] for j in (0,1)] for i in (1,2,3)]
        scale=[math.sqrt(sum(v[j]**2 for v in vec)) for j in (0,1)]
        width=.016 if macro else 1.43;expected=METRIC_W/width
        facts={"name":name,"screen":screen,"rect":rect,"projectedBasis":points,"projectedPixelsPerUnitXY":scale,"expectedPixelsPerUnit":expected,"units":"m at source instrument","widthM":width}
        if not macro:
            corners=source_corners();values=p.evaluate("points=>points.map(([n,v])=>resmapInspection.project(n,v))",corners)
            facts["sourceBounds"]=[min(x[0] for x in values),min(x[1] for x in values),max(x[0] for x in values),max(x[1] for x in values)];facts["sourceCorners"]=len(values)
            pos,center=METRIC_POSES[name];f=normalize([center[i]-pos[i] for i in range(3)]);right=normalize(cross(f,[0,1,0]));up=cross(right,f)
            facts["expectedProjectedBasisDelta"]=[[expected*right[i],-expected*up[i]] for i in range(3)]
            facts["targetProjected"]=p.evaluate("v=>resmapInspection.project('cabinet',v)",center)
        else:
            pts=p.evaluate("names=>names.map(n=>resmapInspection.project(n))",["P1","P2","P3","P4"])
            ticks=p.evaluate("names=>names.map(n=>resmapInspection.project(n))",["Authored_pitch_tick_0","Authored_pitch_tick_1"])
            facts["tipPoints"]=pts;facts["adjacentPixels"]=[math.dist(a,b) for a,b in zip(pts,pts[1:])];facts["outerPixels"]=math.dist(pts[0],pts[-1]);facts["pitchTicks"]=ticks;facts["tickPixels"]=math.dist(*ticks)
        metric_evidence.append(facts);capture(p,screen,"#instrument");facts["png"]={k:screens[-1][k] for k in ("name","width","height","sha256")}
        print("integral metric evidence",json.dumps(facts,ensure_ascii=False),flush=True)
        assert rect["x"]==120 and rect["y"]==80 and rect["width"]==rect["bufferWidth"]==rect["canvasWidth"]==METRIC_W and rect["height"]==rect["bufferHeight"]==rect["canvasHeight"]==METRIC_H
        assert rect["dpr"]==1 and rect["scrollX"]==rect["scrollY"]==0 and all(rect["ownership"]) and rect["border"]==rect["padding"]==["0px"]*4
        assert facts["png"]["width"]==METRIC_W and facts["png"]["height"]==METRIC_H
        assert all(abs(v-expected)<.002 for v in scale),(name,scale,expected)
        assert abs(sum(v[0]*v[1] for v in vec))<.01
        if not macro:
            x0,y0,x1,y1=facts["sourceBounds"];assert rect["x"]+1<x0<x1<rect["x"]+METRIC_W-1 and rect["y"]+1<y0<y1<rect["y"]+METRIC_H-1,facts
            assert all(abs(vec[i][j]-facts["expectedProjectedBasisDelta"][i][j])<.002 for i in range(3) for j in range(2)),facts
            assert abs(facts["targetProjected"][0]-(rect["x"]+METRIC_W/2))<.002 and abs(facts["targetProjected"][1]-(rect["y"]+METRIC_H/2))<.002,facts
        else:
            assert all(abs(v-100)<.002 for v in facts["adjacentPixels"]+[facts["tickPixels"]]) and abs(facts["outerPixels"]-300)<.002
            assert metrics(p)["tipsLabelsVisible"]
            im=Image.open(out/(screen+".png")).convert("RGB")
            # Inspect actual labels and bar/ticks in the exact captured frame.
            labels=[]
            for n,w,h in [("Authored_pitch_label",.0042,.00075)]+[("Authored_P"+str(i)+"_label",.0009,.00065) for i in range(1,5)]:
                q=p.evaluate("([n,pts])=>pts.map(v=>resmapInspection.project(n,v))",[n,[[-w/2,h/2,0],[w/2,h/2,0],[-w/2,-h/2,0],[w/2,-h/2,0]]])
                q=[[v[0]-rect["x"],v[1]-rect["y"]] for v in q];tl,tr,bl,br=q;b=[min(v[0] for v in q),min(v[1] for v in q),max(v[0] for v in q),max(v[1] for v in q)]
                pw=max(1,round(math.dist(tl,tr)));ph=max(1,round(math.dist(tl,bl)));affine=((tr[0]-tl[0])/pw,(bl[0]-tl[0])/ph,tl[0],(tr[1]-tl[1])/pw,(bl[1]-tl[1])/ph,tl[1]);crop=im.transform((pw,ph),Image.Transform.AFFINE,affine,resample=Image.Resampling.BILINEAR);filename=screen+"-"+n+"-actual-pixels.png";crop.save(out/filename)
                bright=lambda v:v[0]>=175 and v[1]>=150 and v[2]>=115;dark=lambda v:max(v)<=80
                xy=[(x,y) for y in range(2,ph-2) for x in range(2,pw-2) if bright(crop.getpixel((x,y)))];gc=(max(y for x,y in xy)-min(y for x,y in xy)+1) if xy else 0;darkfrac=sum(dark(crop.getpixel((x,y))) for y in range(2,ph-2) for x in range(2,pw-2))/max(1,(pw-4)*(ph-4))
                labels.append(dict(name=n,bounds=b,quad=q,crop=filename,cropSHA256=hashlib.sha256((out/filename).read_bytes()).hexdigest(),glyphHeight=gc,darkFraction=darkfrac))
            facts["pitchLabels"]=labels
            samples=[]
            def sample(n,local):
                q=p.evaluate("([n,v])=>resmapInspection.project(n,v)",[n,local]);xy=[q[0]-rect["x"],q[1]-rect["y"]];x,y=map(round,xy)
                rgb=[im.getpixel((a,b)) for a in range(x-1,x+2) for b in range(y-1,y+2)]
                samples.append({"name":n,"local":local,"xy":xy,"pixels":rgb,"bright":sum(v[0]>=175 and v[1]>=150 and v[2]>=115 for v in rgb)})
            for i in range(13):sample("Authored_1mm_pitch_bar",[-.00045+i*.00090/12,0,.000018])
            for n in ["Authored_pitch_tick_0","Authored_pitch_tick_1"]:
                for y in [-.00008,0,.00008]:sample(n,[0,y,.000018])
            facts["barBrightSamples"]=samples
            assert all(1<l["bounds"][0]<l["bounds"][2]<1599 and 1<l["bounds"][1]<l["bounds"][3]<1339 and l["glyphHeight"]>=14 and l["darkFraction"]>=.40 for l in labels),labels
            for i,l in enumerate(labels):
                for other in labels[i+1:]:
                    a,b=l["bounds"],other["bounds"];assert a[2]<b[0] or b[2]<a[0] or a[3]<b[1] or b[3]<a[1]
            assert all(v["bright"]>=3 for v in samples),samples
        step("integral fixed-scale actual canvas "+name,metric=facts)
    finally:
        canvas.evaluate("(c,old)=>old===null?c.removeAttribute('style'):c.setAttribute('style',old)",style);p.set_viewport_size(original);wait(p)
        assert canvas.get_attribute("style")==style
def init(p,label):
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.on("request",lambda r:requests.append(r.url))
    p.on("console",lambda m:console.append({"page":label,"type":m.type,"text":m.text}))
    def native_dialog(d):
        dialogs.append(d.message);errors.append("Unexpected native dialog: "+d.message);d.dismiss()
    p.on("dialog",native_dialog)
    # Passive startup: no app or timing API monkeypatch before actual readiness.
    try:
        p.goto(url,wait_until="domcontentloaded");wait(p);p.evaluate("document.fonts.ready")
        startup.append(dict(label=label,authority=p.locator("#authority").inner_text(),ready=True))
    except Exception:
        startup.append(dict(label=label,authority=p.locator("#authority").inner_text(timeout=2000),ready=False))
        p.screenshot(path=out/("startup-failed-"+label+".png"),full_page=True)
        (out/("startup-failed-"+label+".html")).write_text(p.content())
        raise
def pose(p,name):p.locator(f'[data-pose="{name}"]').click();wait(p)
def action(p,name):p.locator(f'[data-act="{name}"]').click();wait(p)
def model_click(p,name,expected,local):
    p.locator("#instrument").scroll_into_view_if_needed()
    before=len(snap(p)["journal"]);point=p.evaluate("([n,l])=>resmapInspection.project(n,l)",[name,local])
    p.mouse.click(*point);wait(p);s=snap(p);assert len(s["journal"])==before+1,(name,point,p.locator("#event").inner_text(),s["journal"][-1:])
    e=s["journal"][-1];assert e["type"]==expected and e["payload"] is None,(name,e)
    assert p.evaluate("resmapInspection.lastInput()")=="model:"+name
    step("trusted named source pointer "+name,point=point,event=e)
def recover(p):
    s=snap(p)["state"]
    if s["held"]:action(p,"release");s=snap(p)["state"]
    if s["headDown"]:action(p,"head");s=snap(p)["state"]
    if s["custody"]=="chuck":
        if s["site"]["xM"] or s["site"]["yM"] or s["angleRad"]:action(p,"park");s=snap(p)["state"]
        if not s["lidOpen"]:action(p,"lid")
        action(p,"remove")
    if snap(p)["state"]["lidOpen"]:action(p,"lid")
    assert p.evaluate("resmapInspection.canImport()") or len(snap(p)["journal"])==128
def wait_consent(p):
    p.locator("#replacement-consent").wait_for(state="visible",timeout=30000)
    assert p.evaluate("document.querySelector('#replacement-consent').open&&document.activeElement===document.querySelector('#replacement-cancel')")
def decide(p,answer):
    wait_consent(p)
    if answer=="escape":p.keyboard.press("Escape")
    elif answer=="keyboard":
        p.locator("#replacement-confirm").focus();p.keyboard.press("Space")
    elif answer is True:p.locator("#replacement-confirm").click()
    elif answer is False:p.locator("#replacement-cancel").click()
    else:raise AssertionError(answer)
    p.locator("#replacement-consent").wait_for(state="hidden",timeout=30000)
    decisions.append(str(answer))
def upload(p,name,answer=None,repair=False):
    p.locator("#repair-file" if repair else "#import-file").set_input_files(str(out/name))
    if answer is not None:decide(p,answer)
def deferred(p,name):
    p.evaluate("""()=>{const original=File.prototype.text;File.prototype.text=function(){const f=this;return new Promise((resolve,reject)=>{window.releaseUpload=()=>{File.prototype.text=original;original.call(f).then(resolve,reject)}})}}""")
    upload(p,name);p.wait_for_function("typeof window.releaseUpload==='function'")
def download(p,selector,name):
    with p.expect_download() as d:p.locator(selector).click()
    d.value.save_as(out/name)
def assert_unknown(p,corrupt=False,graphics_held=False):
    assert snap(p) is None and not p.evaluate("resmapInspection.writable()") and not p.evaluate("resmapInspection.canImport()")
    assert p.evaluate("resmapInspection.corrupt()")==corrupt and p.locator("#sample").inner_text()=="Unknown saved film"
    for n in ["lid","custody","head","revision"]:assert p.locator("#"+n).inner_text()=="Unknown saved state"
    for n in ["export-result","export-receipt","export-csv","import-btn","row"]:assert p.locator("#"+n).is_disabled()
    assert p.locator("#faces tr").count()==0 and p.locator("#journal li").count()==0 and p.locator("#report dt").count()==0
    assert "No durable state recovered" in p.locator("#outcome").inner_text()
    g=metrics(p);assert all(g[k] is None for k in ("filmUUID","filmParent","stagePosition","lidX","chuckY","yawY","liftY","tipWorld","filmWorld"))
    assert not any(g[k] for k in ("filmVisible","lidVisible","stageVisible","chuckVisible","liftVisible","yawVisible","tipsLabelsVisible")),g
    assert p.locator("#reference-only").is_visible() and "No position is asserted" in p.locator("#reference-only").inner_text()
    assert p.locator("#instrument").is_visible()==(not graphics_held) and p.locator("#graphics-held").is_visible()==graphics_held
    assert p.evaluate("document.querySelector('#instrument').inert") is graphics_held
    assert p.locator("#instrument").get_attribute("data-unrecovered-graphics")==("held" if graphics_held else "clear")

    parts=["shield_hinge","shield","film","stage_xz","chuck_rotor","probe_lift","probe_yaw","P1","P4"]
    assert p.evaluate("names=>names.map(n=>resmapInspection.project(n))",parts)==[None]*len(parts)
def assert_recovered_mounted(p,expected):
    assert raw(p)==expected and snap(p)["state"]["custody"]=="chuck" and p.evaluate("resmapInspection.writable()")
    g=metrics(p);assert g["filmParent"]=="chuck_rotor" and abs(g["stagePosition"][2]-.076)<1e-10 and g["filmUUID"]
    assert all(g[k] for k in ("filmVisible","lidVisible","stageVisible","chuckVisible","liftVisible","yawVisible"))
    assert not p.locator("#reference-only").is_visible()
    assert all(v is not None for v in p.evaluate("names=>names.map(n=>resmapInspection.project(n))",["shield_hinge","stage_xz","film","probe_lift","P1"]))
def viewport(p,name,capture_name):
    d=p.evaluate("""()=>{const root=document.documentElement,body=document.body,v=visualViewport;return {clientWidth:root.clientWidth,scrollWidth:root.scrollWidth,innerWidth:innerWidth,scrollX:scrollX,bodyWidth:body.clientWidth,bodyScroll:body.scrollWidth,visualViewport:v.width,visualViewportOffsetLeft:v.offsetLeft,verticalScrollbar:innerWidth-root.clientWidth,offenders:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>root.clientWidth&&getComputedStyle(e).position!=='fixed').slice(0,30).map(e=>({tag:e.tagName,id:e.id,clipping:getComputedStyle(e).overflowX,right:e.getBoundingClientRect().right}))}}""")
    layout.append(dict(name=name,**d));print("layout before strict assertion",name,json.dumps(d),flush=True)
    capture(p,capture_name)
    assert d["scrollWidth"]==d["clientWidth"] and d["bodyScroll"]<=d["clientWidth"] and d["scrollX"]==0,d
    headers=p.locator(".face-table th").evaluate_all("cells=>cells.map(c=>({text:c.innerText,transform:getComputedStyle(c).textTransform}))")
    assert [x["text"] for x in headers]==["Site","x / y (mm)","V (mV)","R (Ω/sq)"] and all(x["transform"]=="none" for x in headers)
    step("exact clientWidth and SI units "+name,layout=d,headers=headers)
def assert_report(s):
    r=s["result"];f=s["flags"];fixture=json.loads((Path(args.public)/"equipment/05-06/example-map.json").read_text())
    assert r==fixture and s["specimen"]["sampleId"]==r["sampleId"]=="FILM-100R" and r["revision"]==1 and r["parentRevision"]==s["physicalMaterialRevision"]==0
    assert len(r["rows"])==7 and all(abs(q["sheetOhmSq"]-100)<1e-9 and abs(q["estimatedOffsetV"]-.0005)<1e-12 for q in r["rows"])
    assert f["authoredAnalyticalModel"] and f["syntheticReportRevisionChanged"] and not any(f[k] for k in ("physicalMaterialRevisionChanged","measuredVoltage","measuredResistance","measuredCalibration","actualElectricalContact","actualCurrent","hardwareControl","processQualified","physicalCollisionQualified","patternedPVDConversion"))
    step("exact maintained analytical edge report, unchanged physical film",sample=r["sampleId"],reportRevision=1,physicalRevision=0,rows=len(r["rows"]),sheetOhmSq=[q["sheetOhmSq"] for q in r["rows"]],offsetV=[q["estimatedOffsetV"] for q in r["rows"]],flags=f)
try:
    with sync_playwright() as pw:
        flags=["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"]
        browser=pw.chromium.launch(executable_path=args.chrome,headless=False,args=flags)
        bcdp=browser.new_browser_cdp_session();cmd=bcdp.send("Browser.getBrowserCommandLine")["arguments"];assert all(f in cmd for f in flags)
        step("actual browser and flags",version=browser.version,flags=flags)
        ctx=browser.new_context(viewport={"width":1440,"height":1080},device_scale_factor=1,color_scheme="dark",accept_downloads=True)
        p=ctx.new_page();init(p,"primary");assert p.evaluate("resmapInspection.writable()")
        m=metrics(p);assert m["filmParent"]=="Authored_tray_film_mount" and m["filmVisible"] and "WebGL 2" in m["webgl"] and m["renderer"] and "SwiftShader" in m["renderer"]
        gpu=bcdp.send("SystemInfo.getInfo")["gpu"];step("verified source startup actual WebGL2",gpu=gpu,**m)
        viewport(p,"desktop-dark","01-overview-dark")
        for name in ["broad","front","rear","side","photo"]:pose(p,name);metric_capture(p,name,"02-metric-"+name)
        pose(p,"shield");model_click(p,"shield","lid",[0,-.01,.338]);assert abs(metrics(p)["lidX"]+1.7)<1e-9
        capture(p,"03-open-source-shield","#instrument")
        pose(p,"tray");capture(p,"04-transfer-film","#instrument")
        p.evaluate("""()=>{const real=window.requestAnimationFrame;window.staleDryRAF={count:0,restore:()=>{window.requestAnimationFrame=real}};window.requestAnimationFrame=function(cb){if(cb.name==="tick"&&Function.prototype.toString.call(cb).includes("motionProgress(time,begin,duration)")&&!window.staleDryRAF.count){window.staleDryRAF.count++;return real.call(window,()=>cb(-1))}return real.call(window,cb)}}""")
        model_click(p,"film","load",[.03,.2082,0]);assert p.evaluate("staleDryRAF.count")==1;p.evaluate("staleDryRAF.restore()")
        n=metrics(p);assert n["filmParent"]=="chuck_rotor" and n["filmUUID"]==m["filmUUID"] and n["stagePosition"]==[0,-.049,.029]
        step("same source film transferred with actual injected stale RAF",uuid=n["filmUUID"],stage=n["stagePosition"])
        pose(p,"chuck");capture(p,"05-source-chuck","#instrument")
        pose(p,"host");capture(p,"06-teaching-panel","#instrument")
        model_click(p,"Authored_resmap_teaching_display","lid",[-.106,-.0386,0]);assert abs(metrics(p)["lidX"])<1e-9
        # Observe the actual source stage/head motion, not just final reducer state.
        p.evaluate("""()=>{const real=window.requestAnimationFrame;window.qaScan={frames:[],restore:()=>{window.requestAnimationFrame=real}};window.requestAnimationFrame=function(cb){if(cb.name!=="orderedTick")return real.call(window,cb);return real.call(window,time=>{const before=resmapInspection.busy();cb(time);const after=resmapInspection.busy(),g=resmapInspection.metrics();if(before||after)qaScan.frames.push({time,z:g.stagePosition[2],lift:g.liftY,chuck:g.chuckY,yaw:g.yawY,uid:g.filmUUID,before,after})})}}""")
        try:
            model_click(p,"Authored_resmap_teaching_display","scan",[0,-.0774,0])
        finally:
            p.evaluate("qaScan.restore()");frames=p.evaluate("qaScan.frames");(out/"actual-edge-motion.json").write_text(json.dumps(frames,indent=2))
        assert_report(snap(p)["state"]);assert metrics(p)["filmUUID"]==m["filmUUID"] and p.locator("#export-result").is_disabled()
        positions=[.029,.029+.0125,.029+.025,.029+.034,.029+.0405,.029+.045,.029+.047]
        in_motion=[q for q in frames if all(abs(q["z"]-v)>1e-5 for v in positions)]
        assert len(frames)>15 and len(in_motion)>3 and all(abs(q["lift"]+.042)<1e-8 for q in in_motion) and min(q["lift"] for q in frames)<-.048 and max(q["lift"] for q in frames)>-.0421 and all(q["uid"]==m["filmUUID"] for q in frames)
        # Require actual after-callback render receipts for every exact site
        # raised / seated / raised endpoint in sequence, not a theoretical path.
        endpoints=[];cursor=0
        for row in snap(p)["state"]["result"]["rows"]:
            x,y=row["site"]["xM"],row["site"]["yM"];z=.029+math.hypot(x,y);alpha=0 if x==y==0 else math.pi/2-math.atan2(y,x)
            for phase,lift in [("raised",-.042),("seated",-.049),("retracted",-.042)]:
                match=next((i for i in range(cursor,len(frames)) if all(abs(frames[i][k]-v)<1e-10 for k,v in [("z",z),("chuck",alpha),("yaw",alpha+row["angleRad"]),("lift",lift)]) and frames[i]["before"] and frames[i]["after"]),None)
                assert match is not None,(row["siteId"],phase,cursor,frames)
                endpoints.append(dict(site=row["siteId"],phase=phase,frame=match,actual=frames[match],expected=dict(z=z,chuck=alpha,yaw=alpha+row["angleRad"],lift=lift)))
                cursor=match+1
        (out/"actual-edge-endpoints.json").write_text(json.dumps(endpoints,indent=2))
        assert len(endpoints)==21 and len({a["frame"] for a in endpoints})==21
        for a,b in zip(frames,frames[1:]):
            if any(abs(a[k]-b[k])>1e-10 for k in ("z","chuck","yaw")):assert abs(a["lift"]+.042)<1e-8 and abs(b["lift"]+.042)<1e-8,(a,b)
        n=metrics(p);assert abs(n["stagePosition"][2]-.076)<1e-10 and abs(n["liftY"]+.042)<1e-10
        step("actual ordered source edge motion with same film and raised travel",frames=len(frames),inMotion=len(in_motion),minLift=min(q["lift"] for q in frames),maxLift=max(q["lift"] for q in frames),exactEndpoints=endpoints,end=n)
        pose(p,"chuck");capture(p,"07-edge-chuck","#instrument");pose(p,"head");capture(p,"08-raised-source-head","#instrument")
        pose(p,"tips");metric_capture(p,"tips","09a-tip-pitch-dark",True)
        before=raw(p);p.locator("#row").press("End");assert raw(p)==before and p.locator("#row").input_value()=="6" and abs(metrics(p)["stagePosition"][2]-.076)<1e-10
        pose(p,"host");capture(p,"09b-report-host","#instrument")
        capture(p,"10-report-dark")
        download(p,"#export","mounted-session.json");mounted=(out/"mounted-session.json").read_text();assert raw(p)==mounted
        assert mounted==(out/"node22-fixture-mounted.json").read_text()==(out/"node24-fixture-mounted.json").read_text()
        upload(p,"mounted-session.json");p.wait_for_function("document.querySelector('#event').textContent.includes('Import refused')");assert raw(p)==mounted
        second=ctx.new_page();init(second,"competing");assert not second.evaluate("resmapInspection.writable()") and raw(second)==mounted;second.close()
        p.reload();wait(p);assert p.evaluate("resmapInspection.writable()") and raw(p)==mounted
        step("exact mounted raw reload and competing tab",sha256=hashraw(mounted))
        p.evaluate("""()=>{const gl=document.querySelector('#instrument').getContext('webgl2');window.testLoss=gl.getExtension('WEBGL_lose_context');if(!testLoss)throw Error('extension unavailable');testLoss.loseContext()}""")
        p.wait_for_function("!resmapInspection.writable()");assert raw(p)==mounted
        p.evaluate("testLoss.restoreContext()");p.wait_for_function("resmapInspection.writable()",timeout=30000);assert raw(p)==mounted
        step("actual same-canvas context loss/reacquire exact raw",sha256=hashraw(mounted))
        recover(p);terminal_raw=raw(p);assert metrics(p)["filmParent"]=="Authored_tray_film_mount"
        download(p,"#export","terminal-session.json");assert (out/"terminal-session.json").read_text()==terminal_raw
        assert terminal_raw==(out/"node22-fixture-terminal.json").read_text()==(out/"node24-fixture-terminal.json").read_text()
        download(p,"#export-result","sheet-report.json");download(p,"#export-csv","sheet.csv");download(p,"#export-receipt","report-receipt.json")
        receipt=json.loads((out/"report-receipt.json").read_text());result=(out/"sheet-report.json").read_bytes();csv=(out/"sheet.csv").read_bytes()
        assert json.loads(result)==snap(p)["state"]["result"] and csv==(Path(args.public)/"equipment/05-06/example-map.csv").read_bytes()
        assert receipt["exactReportSHA256"]==hashlib.sha256(result).hexdigest() and receipt["exactCSVSHA256"]==hashlib.sha256(csv).hexdigest()
        assert receipt["sampleId"]=="FILM-100R" and receipt["reportRevision"]==1 and receipt["physicalMaterialRevision"]==0 and receipt["originalResult"]==json.loads(result)
        step("terminal exact analytical sheet report, original CSV and typed provenance receipt",reportSHA=receipt["exactReportSHA256"],csvSHA=receipt["exactCSVSHA256"])
        upload(p,"terminal-session.json");p.wait_for_function("document.querySelector('#event').textContent.includes('Duplicate session')");assert raw(p)==terminal_raw
        tamper=json.loads(mounted);tamper["state"]["result"]["rows"][0]["voltageV"]=9;(out/"tamper.json").write_text(json.dumps(tamper))
        upload(p,"tamper.json");p.wait_for_function("document.querySelector('#event').textContent.includes('Import refused')");assert raw(p)==terminal_raw
        upload(p,"mounted-session.json",False);p.wait_for_function("document.querySelector('#event').textContent.includes('Replacement canceled')");assert raw(p)==terminal_raw
        # Real accessible modal, default negative focus, synthetic affirmation
        # inert, second file rejected while pending, real Escape cancels.
        upload(p,"mounted-session.json");wait_consent(p);capture(p,"18-consent-dialog")
        p.evaluate("document.querySelector('#replacement-confirm').click()");assert p.evaluate("document.querySelector('#replacement-consent').open") and raw(p)==terminal_raw
        upload(p,"terminal-session.json");p.wait_for_function("document.querySelector('#event').textContent.includes('Another import is pending')")
        assert p.evaluate("document.querySelector('#replacement-consent').open") and raw(p)==terminal_raw
        decide(p,"escape");p.wait_for_function("document.querySelector('#event').textContent.includes('Replacement canceled')");assert raw(p)==terminal_raw
        assert p.evaluate("document.activeElement===document.querySelector('#import-btn')")
        step("actual modal negative focus, synthetic affirmative and overlapping file refused, Escape canceled and focus restored")
        deferred(p,"mounted-session.json");action(p,"lid");newer=raw(p)
        p.evaluate("releaseUpload();delete window.releaseUpload");p.wait_for_function("document.querySelector('#event').textContent.includes('station changed')");assert raw(p)==newer;recover(p)
        terminal_raw=raw(p);deferred(p,"mounted-session.json");p.evaluate("()=>{window.testLoss=document.querySelector('#instrument').getContext('webgl2').getExtension('WEBGL_lose_context');testLoss.loseContext()}")
        p.wait_for_function("!resmapInspection.writable()");p.evaluate("testLoss.restoreContext()");p.wait_for_function("resmapInspection.writable()",timeout=30000)
        p.evaluate("releaseUpload();delete window.releaseUpload");p.wait_for_function("document.querySelector('#event').textContent.includes('station changed')");assert raw(p)==terminal_raw
        step("duplicate, tamper, consent cancel, stale upload and context races leave exact newer journal")
        upload(p,"mounted-session.json","keyboard");p.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')");assert raw(p)==mounted
        assert p.evaluate("document.activeElement===document.querySelector('#event')");step("actual trusted keyboard affirmative restores exact journal and focus")
        recover(p);pose(p,"broad");p.locator("#theme").click();viewport(p,"desktop-light","11-overview-light")
        mobile=browser.new_context(viewport={"width":390,"height":844},device_scale_factor=1,color_scheme="light",has_touch=True,is_mobile=True)
        narrow=mobile.new_page();init(narrow,"mobile");upload(narrow,"terminal-session.json",True);narrow.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')")
        viewport(narrow,"mobile-light","12-mobile-light");narrow.locator("#theme").click();viewport(narrow,"mobile-dark","13-mobile-dark")
        assert raw(narrow)==(out/"terminal-session.json").read_text();mobile.close()
        forensic=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True)
        bad=forensic.new_page();init(bad,"forensic")
        codes=bad.evaluate("(k)=>{const text='not JSON '+String.fromCharCode(0xd800,0,0xdc00,13,10);localStorage.setItem(k,text);return text.split('').map(c=>c.charCodeAt(0))}",key)
        bad.reload();wait(bad);assert_unknown(bad,True);assert bad.evaluate("resmapInspection.canRepair()&&resmapInspection.canExport()");capture(bad,"14-damaged-record")
        bad.evaluate("""k=>{const s=Storage.prototype.setItem;window.qaRepairWrites=0;Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)qaRepairWrites++;return s.call(this,x,v)}}""",key)
        download(bad,"#export","damaged.utf16le.bin");assert (out/"damaged.utf16le.bin").read_bytes()==b"".join(c.to_bytes(2,"little") for c in codes)
        upload(bad,"tamper.json",repair=True);bad.wait_for_function("document.querySelector('#event').textContent.includes('Repair refused')")
        upload(bad,"mounted-session.json",False,True);bad.wait_for_function("document.querySelector('#event').textContent.includes('Replacement canceled')")
        assert bad.evaluate("(k)=>localStorage.getItem(k).split('').map(c=>c.charCodeAt(0))",key)==codes and bad.evaluate("qaRepairWrites===0")
        upload(bad,"mounted-session.json",True,True);bad.wait_for_function("document.querySelector('#event').textContent.includes('Damaged record repaired')");assert_recovered_mounted(bad,mounted);assert bad.evaluate("qaRepairWrites===1")
        step("exact damaged forensic bytes and explicit replay repair",bytes=len(codes)*2,writesBeforeConsent=0,writesAfterConsent=1);forensic.close()
        # Explicit test instrumentation after a verified saved prior record:
        # deny initial read only, never fake app startup or overwrite raw.
        denctx=browser.new_context(viewport={"width":1100,"height":900})
        denctx.add_init_script("""(()=>{if(location.origin!==ORIGIN)return;const key=KEY,g=Storage.prototype.getItem,s=Storage.prototype.setItem;if(!sessionStorage.getItem('qa-seeded')){s.call(localStorage,key,PRIOR);sessionStorage.setItem('qa-seeded','yes')}if(sessionStorage.getItem('qa-release'))return;window.qaDenied={read:()=>g.call(localStorage,key),writes:0};Storage.prototype.getItem=function(k){if(this===localStorage&&k===key)throw new DOMException('Injected read denial','SecurityError');return g.call(this,k)};Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===key)qaDenied.writes++;return s.call(this,k,v)}})()""".replace("ORIGIN",json.dumps(base)).replace("KEY",json.dumps(key)).replace("PRIOR",json.dumps(mounted)))
        den=denctx.new_page();init(den,"denied");assert_unknown(den);assert not den.evaluate("resmapInspection.canExport()||resmapInspection.canRepair()")
        assert den.evaluate("qaDenied.read()")==mounted and den.evaluate("qaDenied.writes===0");capture(den,"15-initial-read-denied")
        den.evaluate("sessionStorage.setItem('qa-release','yes')");den.reload();wait(den);assert_recovered_mounted(den,mounted)
        step("initial denied read no identity/export and exact raw after reload");denctx.close()
        casctx=browser.new_context(viewport={"width":1100,"height":900});cas=casctx.new_page();init(cas,"cas");upload(cas,"terminal-session.json",True);cas.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')")
        before=raw(cas);deferred(cas,"mounted-session.json")
        cas.evaluate("""k=>{const g=Storage.prototype.getItem,s=Storage.prototype.setItem;window.qaCASWrites=0;window.qaPrior=()=>g.call(localStorage,k);window.qaOriginalGetRestored=()=>Storage.prototype.getItem===g;window.qaCASSetRestored=()=>Storage.prototype.setItem===s;window.qaRestore=()=>{Storage.prototype.getItem=g;Storage.prototype.setItem=s;return Storage.prototype.getItem===g&&Storage.prototype.setItem===s};Storage.prototype.getItem=function(x){if(this===localStorage&&x===k)throw new DOMException('Injected active CAS read denial','SecurityError');return g.call(this,x)};Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)qaCASWrites++;return s.call(this,x,v)}}""",key)
        cas.evaluate("releaseUpload();delete window.releaseUpload");cas.wait_for_function("document.querySelector('#event').textContent.includes('Storage hold')");assert_unknown(cas);assert cas.evaluate("qaPrior()")==before and cas.evaluate("qaCASWrites===0")
        successor=casctx.new_page();init(successor,"cas-successor");assert successor.evaluate("resmapInspection.writable()") and raw(successor)==before;successor.close()
        audit={"case":"active-read-denial","before":{"rawSHA256":hashraw(cas.evaluate("qaPrior()")),"writable":cas.evaluate("resmapInspection.writable()"),"nativeRestored":cas.evaluate("qaOriginalGetRestored()")}}
        restorations.append(audit);audit["writeAttempts"]=cas.evaluate("qaCASWrites");assert audit["writeAttempts"]==0 and not cas.evaluate("qaCASSetRestored()")
        assert audit["before"]=={"rawSHA256":hashraw(before),"writable":False,"nativeRestored":False}
        # Return a primitive boolean, not the native method. Playwright's
        # string evaluate auto-invokes a function-valued expression result.
        assert cas.evaluate("qaRestore()") is True
        audit["after"]={"rawSHA256":hashraw(raw(cas)),"writable":cas.evaluate("resmapInspection.writable()"),"nativeRestored":cas.evaluate("qaOriginalGetRestored()")}
        assert audit["after"]=={"rawSHA256":hashraw(before),"writable":False,"nativeRestored":True} and snap(cas) is None and cas.evaluate("qaCASSetRestored()") and cas.evaluate("qaCASWrites===0")
        cas.reload();wait(cas);assert raw(cas)==before and cas.evaluate("resmapInspection.writable()")
        audit["reload"]={"rawSHA256":hashraw(raw(cas)),"writable":cas.evaluate("resmapInspection.writable()")}
        print("exact storage method restoration",json.dumps(audit),flush=True)
        # Explicitly injected quota exception, not claimed as real quota saturation.
        cas.evaluate("""k=>{const s=Storage.prototype.setItem;window.qaQuotaAttempts=0;window.qaOriginalSetRestored=()=>Storage.prototype.setItem===s;window.qaQuotaRestore=()=>{Storage.prototype.setItem=s;return Storage.prototype.setItem===s};Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k){qaQuotaAttempts++;throw new DOMException('Injected quota refusal','QuotaExceededError')}return s.call(this,x,v)}}""",key)
        cas.locator('[data-act="lid"]').click();cas.wait_for_function("document.querySelector('#event').textContent.includes('Storage hold')");assert_unknown(cas);assert raw(cas)==before
        capture(cas,"16-injected-quota-held")
        audit={"case":"injected-quota","before":{"rawSHA256":hashraw(raw(cas)),"writable":cas.evaluate("resmapInspection.writable()"),"nativeRestored":cas.evaluate("qaOriginalSetRestored()")},"injectedAttempts":cas.evaluate("qaQuotaAttempts")}
        restorations.append(audit);assert audit["before"]=={"rawSHA256":hashraw(before),"writable":False,"nativeRestored":False} and audit["injectedAttempts"]==1
        assert cas.evaluate("qaQuotaRestore()") is True
        audit["after"]={"rawSHA256":hashraw(raw(cas)),"writable":cas.evaluate("resmapInspection.writable()"),"nativeRestored":cas.evaluate("qaOriginalSetRestored()")}
        assert audit["after"]=={"rawSHA256":hashraw(before),"writable":False,"nativeRestored":True} and snap(cas) is None
        cas.reload();wait(cas);assert raw(cas)==before and cas.evaluate("resmapInspection.writable()")
        audit["reload"]={"rawSHA256":hashraw(raw(cas)),"writable":cas.evaluate("resmapInspection.writable()")}
        print("exact storage method restoration",json.dumps(audit),flush=True)
        step("active CAS denied read releases lease; injected quota refusal retains exact prior raw",sha256=hashraw(before))
        drift="external test raw"
        cas.evaluate("([k,v])=>localStorage.setItem(k,v)",[key,drift]);downloads=[]
        cas.on("download",lambda d:downloads.append(d.suggested_filename))
        cas.locator("#export").click();cas.wait_for_function("document.querySelector('#event').textContent.includes('Storage hold')");assert_unknown(cas)
        assert raw(cas)==drift and not downloads
        step("same-tab external raw drift blocks stale export",raw=drift);casctx.close()
        # Actual trusted cross-document storage event: key null for clear().
        # Two pages share localStorage; no app action or automatic replacement
        # on the held page is permitted after the external deletion.
        clearctx=browser.new_context(viewport={"width":1100,"height":900})
        held=clearctx.new_page();init(held,"clear-held");upload(held,"mounted-session.json",True);held.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')")
        assert raw(held)==mounted and held.evaluate("resmapInspection.writable()") and snap(held)["state"]["custody"]=="chuck"
        held.evaluate("""k=>{const s=Storage.prototype.setItem;window.qaClear={writes:0,events:[]};addEventListener('storage',e=>qaClear.events.push({key:e.key,trusted:e.isTrusted,local:e.storageArea===localStorage}));Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)qaClear.writes++;return s.call(this,x,v)}}""",key)
        other=clearctx.new_page();init(other,"clear-other");assert raw(other)==mounted and not other.evaluate("resmapInspection.writable()")
        other.evaluate("localStorage.clear()")
        held.wait_for_function("!resmapInspection.writable()&&resmapInspection.snapshot()===null&&qaClear.events.some(e=>e.key===null&&e.trusted&&e.local)")
        assert_unknown(held);assert not held.evaluate("resmapInspection.canExport()||resmapInspection.canRepair()")
        assert raw(held) is None and raw(other) is None and held.evaluate("qaClear.writes===0")
        assert other.evaluate("(k)=>navigator.locks.request(k,{ifAvailable:true},lock=>!!lock)",key)
        assert raw(held) is None and held.evaluate("qaClear.writes===0")
        capture(held,"16b-cross-tab-clear-held")
        step("actual other-tab localStorage.clear null key immediately holds mounted record and releases writer",priorSHA256=hashraw(mounted),events=held.evaluate("qaClear.events"),writes=held.evaluate("qaClear.writes"))
        clearctx.close()
        # Distinguish trusted localStorage mutation from synthetic noise and
        # genuine same-top-level sessionStorage events. Then combine real
        # WebGL loss with an actual peer clear while the framebuffer is lost.
        combo=browser.new_context(viewport={"width":1100,"height":900})
        heldgl=combo.new_page();init(heldgl,"combined-held");upload(heldgl,"mounted-session.json",True);heldgl.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')")
        assert_recovered_mounted(heldgl,mounted)
        heldgl.evaluate("""k=>{const s=Storage.prototype.setItem;window.qaCombined={writes:0,events:[]};addEventListener('storage',e=>qaCombined.events.push({key:e.key,trusted:e.isTrusted,local:e.storageArea===localStorage,session:e.storageArea===sessionStorage}));Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)qaCombined.writes++;return s.call(this,x,v)}}""",key)
        heldgl.evaluate("""k=>{dispatchEvent(new StorageEvent('storage',{key:k,storageArea:localStorage}));const f=document.createElement('iframe');f.hidden=true;f.name='qa-session-area';document.body.append(f);f.contentWindow.sessionStorage.setItem(k,'qa unrelated session-only record')}""",key)
        heldgl.wait_for_function("qaCombined.events.some(e=>!e.trusted&&e.local)&&qaCombined.events.some(e=>e.trusted&&e.session&&!e.local)")
        assert raw(heldgl)==mounted and heldgl.evaluate("resmapInspection.writable()&&qaCombined.writes===0")
        noise=heldgl.evaluate("qaCombined.events");step("actual untrusted local and trusted sessionStorage noise ignored",events=noise,writes=0)
        peer0=combo.new_page();init(peer0,"combined-peer");assert raw(peer0)==mounted and not peer0.evaluate("resmapInspection.writable()")
        (out/"combined-prior-mounted.json").write_bytes(raw(heldgl).encode())
        heldgl.evaluate("""()=>{const gl=document.querySelector('#instrument').getContext('webgl2');window.qaCombinedLoss=gl.getExtension('WEBGL_lose_context');if(!qaCombinedLoss)throw Error('extension unavailable');qaCombinedLoss.loseContext()}""")
        heldgl.wait_for_function("!resmapInspection.writable()&&document.querySelector('#instrument').getContext('webgl2').isContextLost()")
        assert snap(heldgl)["state"]["custody"]=="chuck" and raw(heldgl)==raw(peer0)==mounted and heldgl.locator("#instrument").is_visible()
        peer0.evaluate("localStorage.clear()")
        heldgl.wait_for_function("!resmapInspection.writable()&&resmapInspection.snapshot()===null&&document.querySelector('#instrument').getContext('webgl2').isContextLost()&&document.querySelector('#instrument').dataset.unrecoveredGraphics==='held'&&qaCombined.events.some(e=>e.key===null&&e.trusted&&e.local)")
        assert_unknown(heldgl,graphics_held=True)
        assert raw(heldgl) is None and raw(peer0) is None and heldgl.evaluate("qaCombined.writes===0")
        capture(heldgl,"16c-combined-clear-GL-lost-canvas-hidden")
        status_before={"lost":heldgl.evaluate("document.querySelector('#instrument').getContext('webgl2').isContextLost()"),"canvasVisible":heldgl.locator("#instrument").is_visible(),"raw":raw(heldgl),"writes":heldgl.evaluate("qaCombined.writes"),"writable":heldgl.evaluate("resmapInspection.writable()")}
        assert status_before=={"lost":True,"canvasVisible":False,"raw":None,"writes":0,"writable":False}
        heldgl.evaluate("qaCombinedLoss.restoreContext()")
        heldgl.wait_for_function("!document.querySelector('#instrument').getContext('webgl2').isContextLost()&&document.querySelector('#instrument').dataset.unrecoveredGraphics==='clear'&&resmapInspection.snapshot()===null",timeout=30000)
        assert_unknown(heldgl)
        status_restored={"lost":heldgl.evaluate("document.querySelector('#instrument').getContext('webgl2').isContextLost()"),"canvasVisible":heldgl.locator("#instrument").is_visible(),"raw":raw(heldgl),"writes":heldgl.evaluate("qaCombined.writes"),"writable":heldgl.evaluate("resmapInspection.writable()")}
        assert status_restored=={"lost":False,"canvasVisible":True,"raw":None,"writes":0,"writable":False}
        capture(heldgl,"16d-combined-clear-neutral-restored")
        combined_events=heldgl.evaluate("qaCombined.events");assert any(e["trusted"] and e["key"] is None and e["local"] for e in combined_events)
        heldgl.reload();wait(heldgl);assert raw(heldgl) is None and heldgl.evaluate("resmapInspection.writable()") and len(snap(heldgl)["journal"])==0 and snap(heldgl)["state"]["custody"]=="tray"
        assert heldgl.locator("#instrument").is_visible() and not heldgl.locator("#graphics-held").is_visible()
        upload(heldgl,"mounted-session.json",True);heldgl.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')")
        assert_recovered_mounted(heldgl,mounted);(out/"combined-explicit-restored.json").write_bytes(raw(heldgl).encode())
        step("actual peer clear during GL loss conceals image until neutral draw; explicit fresh reload and exact consent recovery",priorSHA256=hashraw(mounted),restoredSHA256=hashraw(raw(heldgl)),beforeRestore=status_before,afterRestore=status_restored,events=combined_events)
        combo.close()
        # Actual hostile peer write during nonblocking consent. Both pages
        # retain exact raw observations on every phase and terminal failure.
        peerctx=browser.new_context(viewport={"width":1100,"height":900})
        writer=peerctx.new_page();init(writer,"consent-writer");upload(writer,"terminal-session.json",True)
        writer.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')")
        peer=peerctx.new_page();init(peer,"consent-peer")
        external=newer;prior_raw=(out/"terminal-session.json").read_text()
        def observe_peer(label):
            row={"phase":label}
            for who,page in (("writer",writer),("peer",peer)):
                try:
                    value=raw(page);filename="consent-"+label+"-"+who+".json"
                    if value is not None:(out/filename).write_bytes(value.encode())
                    state=snap(page)
                    row[who]={"rawFile":filename if value is not None else None,"rawSHA256":hashraw(value) if value is not None else None,"rawBytes":len(value.encode()) if value is not None else None,"writable":page.evaluate("resmapInspection.writable()"),"canExport":page.evaluate("resmapInspection.canExport()"),"custody":state["state"]["custody"] if state else None,"authority":page.locator("#authority").inner_text(),"dialogOpen":page.evaluate("document.querySelector('#replacement-consent').open")}
                except Exception as err:row[who]={"observationError":str(err)}
            peer_evidence.append(row);print("consent peer observation",json.dumps(row),flush=True)
            return row
        try:
            before=observe_peer("before");assert raw(writer)==prior_raw and raw(peer)==prior_raw and before["writer"]["writable"] and not before["peer"]["writable"]
            assert external!=prior_raw and external!=mounted
            upload(writer,"mounted-session.json");wait_consent(writer)
            writer.evaluate("""k=>{const s=Storage.prototype.setItem;window.qaConsentWrites=0;Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)window.qaConsentWrites++;return s.call(this,x,v)}}""",key)
            peer_echo=peer.evaluate("([k,v])=>{localStorage.setItem(k,v);return localStorage.getItem(k)}",[key,external])
            if peer_echo is not None:(out/"consent-immediate-peer-echo.json").write_bytes(peer_echo.encode())
            peer_write=observe_peer("peer-write-readback");assert peer_echo==external and peer_write["peer"]["rawSHA256"]==hashraw(external)
            writer.wait_for_function("document.querySelector('#replacement-consent').open&&!resmapInspection.writable()&&resmapInspection.snapshot()===null")
            observed=observe_peer("writer-observed-before-affirmative")
            assert observed["writer"]["rawSHA256"]==observed["peer"]["rawSHA256"]==hashraw(external)
            assert not observed["writer"]["writable"] and not observed["writer"]["canExport"] and observed["writer"]["dialogOpen"]
            assert writer.evaluate("qaConsentWrites===0");capture(writer,"19-peer-drift-before-consent")
            # Affirmative real input only after actual observed read-only drift.
            writer.locator("#replacement-confirm").click();writer.locator("#replacement-consent").wait_for(state="hidden")
            writer.wait_for_function("document.querySelector('#event').textContent.includes('Import canceled')")
            assert_unknown(writer);assert raw(writer)==raw(peer)==external and writer.evaluate("qaConsentWrites===0")
            after=observe_peer("after-refusal");assert not after["writer"]["dialogOpen"] and not after["writer"]["writable"]
            capture(writer,"20-peer-drift-after-refusal")
            step("actual peer write and observed read-only drift before trusted affirmative; no replacement or writer storage write",externalSHA256=hashraw(external),writerWrites=writer.evaluate("qaConsentWrites"))
        finally:
            observe_peer("terminal-or-failure")
        peerctx.close()
        capctx=browser.new_context(viewport={"width":1100,"height":900});cap=capctx.new_page();init(cap,"cap")
        cap.locator("#recipe").press("ArrowUp");wait(cap)
        for _ in range(114):action(cap,"lid")
        for command in ["lid","load","lid"]:action(cap,command)
        cap.locator("#move").press("ArrowDown");wait(cap);cap.locator("#angle").press("ArrowDown");wait(cap);action(cap,"head");action(cap,"hold")
        assert len(snap(cap)["journal"])==122;action(cap,"release");cap.locator('[data-act="hold"]').click();wait(cap)
        assert len(snap(cap)["journal"])==123 and "recovery reserve" in cap.locator("#event").inner_text()
        recover(cap);assert len(snap(cap)["journal"])==128;capture(cap,"17-terminal-cap");step("actual ordered recovery reserve at cap",events=128);capctx.close()
        spotctx=browser.new_context(viewport={"width":1440,"height":1080},device_scale_factor=1,color_scheme="light")
        spot=spotctx.new_page();init(spot,"spot");uid=metrics(spot)["filmUUID"]
        for sel in ["recipe","current","reverse"]:
            spot.locator("#"+sel).press("ArrowUp" if sel=="recipe" else "ArrowDown");wait(spot)
        for command in ["lid","load","lid"]:action(spot,command)
        spot.locator("#move").press("End");wait(spot);assert snap(spot)["state"]["site"]["xM"]==.049;before=raw(spot)
        spot.locator('[data-act="head"]').click();wait(spot);assert raw(spot)==before and "P4" in spot.locator("#event").inner_text() and not snap(spot)["state"]["headDown"];step("actual outside-contact guard no seating or stored mutation")
        spot.locator("#move").press("ArrowUp");wait(spot);spot.locator("#angle").press("ArrowDown");wait(spot)
        pose(spot,"head");model_click(spot,"probe_lift","head",[0,.238,.012]);assert abs(metrics(spot)["liftY"]+.049)<1e-10
        pose(spot,"tips");metric_capture(spot,"tips","21-tip-pitch-light",True)
        pose(spot,"switch");model_click(spot,"run_switch","run",[.001,0,0])
        ss=snap(spot)["state"];rr=ss["result"]["rows"][0]
        assert rr["currentA"]==-.001 and rr["reversedVoltageV"] is None and rr["estimatedOffsetV"] is None and rr["sheetOhmSq"]<100 and rr["voltageV"]<0 and ss["physicalMaterialRevision"]==0 and metrics(spot)["filmUUID"]==uid
        assert raw(spot)==(out/"node22-fixture-negative.json").read_text()==(out/"node24-fixture-negative.json").read_text();(out/"single-negative-spot-session.json").write_bytes(raw(spot).encode());step("actual negative signed unpaired spot with source probe and teaching hotspot",result=rr,physicalRevision=0);capture(spot,"22-negative-spot-report");recover(spot);spotctx.close()
        ringctx=browser.new_context(viewport={"width":1440,"height":1080},device_scale_factor=1,color_scheme="dark")
        ring=ringctx.new_page();init(ring,"ring");ring.locator("#recipe").press("ArrowDown");wait(ring);assert snap(ring)["state"]["recipe"]=="ring"
        for command in ["lid","load","lid","scan"]:action(ring,command)
        rs=snap(ring)["state"];assert len(rs["result"]["rows"])==9 and all(abs(q["sheetOhmSq"]-100)<1e-9 for q in rs["result"]["rows"]) and rs["physicalMaterialRevision"]==0
        assert raw(ring)==(out/"node22-fixture-ring.json").read_text()==(out/"node24-fixture-ring.json").read_text();(out/"ring-session.json").write_bytes(raw(ring).encode());step("actual source nine-site ring analytic report",rows=9,physicalRevision=0);capture(ring,"23-ring-report");recover(ring);ringctx.close()
        # Bidirectional exact runtime proof: each actual independently
        # generated Node fixture is deliberately imported into a fresh
        # browser writer with real consent and exported from the UI, not
        # seeded into localStorage or read from a mocked state.
        for version in ("node22","node24"):
            crossctx=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True)
            crosspage=crossctx.new_page();init(crosspage,version+"-fixture-browser")
            fixture_name=version+"-fixture-mounted.json";fixture=(out/fixture_name).read_text();assert fixture==mounted
            assert raw(crosspage) is None and crosspage.evaluate("resmapInspection.writable()")
            upload(crosspage,fixture_name,True);crosspage.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')")
            assert_recovered_mounted(crosspage,fixture)
            mounted_name=version+"-browser-roundtrip-mounted.json";download(crosspage,"#export",mounted_name)
            assert (out/mounted_name).read_text()==fixture==raw(crosspage)
            capture(crosspage,"24-"+version+"-actual-consent-roundtrip")
            recover(crosspage);expected=(out/(version+"-fixture-terminal.json")).read_text();assert raw(crosspage)==expected==(out/"terminal-session.json").read_text()
            terminal_name=version+"-browser-roundtrip-terminal.json";download(crosspage,"#export",terminal_name)
            assert (out/terminal_name).read_text()==expected
            step("actual "+version+" fixture consent, browser export and terminal exact replay",mountedSHA256=hashraw(fixture),terminalSHA256=hashraw(expected),mountedFile=mounted_name,terminalFile=terminal_name)
            crossctx.close()
        ctx.close();browser.close();assert not dialogs,dialogs;assert not errors,errors;assert all(r.startswith(base) or r.startswith("blob:") for r in requests),requests
        step("no page errors or external asset requests",requests=len(requests))
except Exception:
    (out/"failure.txt").write_text(traceback.format_exc());raise
finally:
    (out/"evidence.json").write_text(json.dumps(dict(events=events,screens=screens,errors=errors,requests=requests,dialogs=dialogs,decisions=decisions,peerConsent=peer_evidence,restorations=restorations,console=console,layout=layout,startup=startup,metricEvidence=metric_evidence),indent=2));server.shutdown()
