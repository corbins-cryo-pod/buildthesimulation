"""Standalone Cobra source-motion and exact synthetic trench report, actual runner only."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
import argparse, hashlib, json, traceback, math, struct, subprocess
from PIL import Image, ImageStat
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser();parser.add_argument("--chrome",required=True);parser.add_argument("--public",default="public");parser.add_argument("--out",required=True)
args=parser.parse_args();out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(Path(args.public).resolve())))
Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}";url=base+"/equipment-prototypes/04-03/current/"
events=[];screens=[];errors=[];requests=[];console=[];dialogs=[];decisions=[];peer_evidence=[];restorations=[];layout=[];startup=[];metric_evidence=[];si_evidence=[]
key="bts.instrument.04-03.current.v1"
def step(name,**facts):
    events.append(dict(step=name,**facts));print(name,json.dumps(facts,ensure_ascii=False),flush=True)
def snap(p):return p.evaluate("cobraInspection.snapshot()")
def metrics(p):return p.evaluate("cobraInspection.metrics()")
def raw(p):return p.evaluate("(k)=>localStorage.getItem(k)",key)
def hashraw(s):return hashlib.sha256(s.encode()).hexdigest()
def wait(p):p.wait_for_function("window.cobraInspection!==undefined&&!cobraInspection.busy()",timeout=30000)
def capture(p,name,selector=None):
    path=out/(name+".png")
    if selector:p.locator(selector).screenshot(path=path)
    else:p.screenshot(path=path,full_page=True)
    with Image.open(path) as im:
        rgb=im.convert("RGB");std=ImageStat.Stat(rgb).stddev
        assert rgb.width>300 and rgb.height>300 and max(std)>5,(name,rgb.size,std)
        screens.append(dict(name=name,width=rgb.width,height=rgb.height,stddev=std,sha256=hashlib.sha256(path.read_bytes()).hexdigest()))
# The original 3.75 m metric view width is left intact. An integral
# evidence-only canvas stage uses the same actual renderer/pose, no fitting.
# 1600 x 1340 rather than a 4:3 crop gives the authored staging foot room
# in the broad view; the original donor alone is fully in frame at 4:3.
METRIC_W,METRIC_H=1600,1340
METRIC_VP={"width":1840,"height":1500}
METRIC_POSES={
 "broad":([3.6,2.6,3.8],[.18,.88,.04]),"front":([.18,.87,3.8],[.18,.87,.04]),
 "side":([-4.2,.87,.04],[.18,.87,.04]),"rear":([.18,.87,-4],[.18,.87,.04]),
 "photo":([-3,2.05,3.6],[.18,.88,.04])}
def source_corners():
    b=(Path(args.public)/"equipment/04-03/cobra.glb").read_bytes();n=struct.unpack_from("<I",b,12)[0];j=json.loads(b[20:20+n])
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
def section_si_evidence(p,screen,rect,vec):
    # Read the exact actual full metric screenshot. Rectified crops are
    # excerpts of its pixels, not alternate renders or synthesized labels.
    image=Image.open(out/(screen+".png")).convert("RGB")
    state=snap(p)["state"];saved=raw(p);theme=p.evaluate("document.documentElement.dataset.theme")
    evidence={"screen":screen,"case":state["which"],"theme":theme,"rawSHA256":hashraw(saved),"depthUm":state["result"]["depthUm"],"labels":[],"samples":[]}
    si_evidence.append(evidence)
    def project(n,points):
        values=p.evaluate("([n,pts])=>pts.map(v=>cobraInspection.project(n,v))",[n,points])
        return [[v[0]-rect["x"],v[1]-rect["y"]] for v in values]
    def quad(n,w,h):
        return project(n,[[-w/2,h/2,0],[w/2,h/2,0],[-w/2,-h/2,0],[w/2,-h/2,0]])
    def bounds(q):return [min(v[0] for v in q),min(v[1] for v in q),max(v[0] for v in q),max(v[1] for v in q)]
    def inside(b):return 1<b[0]<b[2]<image.width-1 and 1<b[1]<b[3]<image.height-1
    def bright(rgb):return rgb[0]>=175 and rgb[1]>=150 and rgb[2]>=115
    def dark(rgb):return max(rgb)<=80
    def sample(n,local):
        xy=project(n,[local])[0];x,y=[round(v) for v in xy]
        pix=[image.getpixel((a,b)) for a in range(max(0,x-1),min(image.width,x+2)) for b in range(max(0,y-1),min(image.height,y+2))]
        q={"node":n,"local":local,"xy":xy,"brightPixels":sum(bright(v) for v in pix),"pixels":pix};evidence["samples"].append(q);return q
    board=quad("Analytical_scale_backplate",16,8);evidence["boardBounds"]=bounds(board);evidence["boardQuad"]=board
    report=state["result"];extent=max(max(abs(v["leftXUm"]),abs(v["rightXUm"])) for v in report["wall"])+6
    section_box=project("Authored_exact_trench_section",[[x,y,z] for x in [-extent,extent] for y in [-(report["depthUm"]+3),report["remainingMaskUm"]] for z in [-10,10]])
    evidence["exactSectionEnvelopeBounds"]=bounds(section_box)
    ends=project("Analytical_scale_bar",[[-5,0,.05],[5,0,.05]])
    tickcentres=[project(n,[[0,0,.05]])[0] for n in ["Analytical_scale_tick_left","Analytical_scale_tick_right"]]
    expected=10*math.hypot(*vec[0]);distance=lambda a,b:math.dist(a,b)
    evidence.update({"barEndpoints":ends,"tickCentres":tickcentres,"barPixels":distance(*ends),"tickPixels":distance(*tickcentres),"expectedBarPixels":expected,"platformPlateVisible":metrics(p)["platformPlateVisible"]})
    for j in range(21):sample("Analytical_scale_bar",[-4.75+j*9.5/20,0,.051])
    for n in ["Analytical_scale_tick_left","Analytical_scale_tick_right"]:
        for y in [-.5,0,.5]:sample(n,[0,y,.051])
    for n,w,h,text in [("Analytical_x_label",6,3.8,"+x"),("Analytical_z_label",16,3.8,"+z into Si"),("Analytical_scale_label",13,3.8,"10 µm")]:
        q=quad(n,w,h);tl,tr,bl,br=q;pw=max(1,round(distance(tl,tr)));ph=max(1,round(distance(tl,bl)))
        # Orthographic screen projection is affine. This dewarps only the
        # actual projected label plane, at measured pixel dimensions.
        affine=((tr[0]-tl[0])/pw,(bl[0]-tl[0])/ph,tl[0],(tr[1]-tl[1])/pw,(bl[1]-tl[1])/ph,tl[1])
        crop=image.transform((pw,ph),Image.Transform.AFFINE,affine,resample=Image.Resampling.BILINEAR)
        filename=screen+"-"+n+"-actual-pixels.png";crop.save(out/filename)
        xy=[(x,y) for y in range(2,ph-2) for x in range(2,pw-2) if bright(crop.getpixel((x,y)))]
        n_dark=sum(dark(crop.getpixel((x,y))) for y in range(2,ph-2) for x in range(2,pw-2));area=max(1,(pw-4)*(ph-4))
        glyph=bounds(xy) if xy else None
        evidence["labels"].append({"name":n,"text":text,"bounds":bounds(q),"quad":q,"crop":filename,"cropSHA256":hashlib.sha256((out/filename).read_bytes()).hexdigest(),"projectedWidth":pw,"projectedHeight":ph,"glyphBounds":glyph,"glyphHeight":(glyph[3]-glyph[1]+1 if glyph else 0),"brightFraction":len(xy)/area,"darkFraction":n_dark/area})
    boardrect=evidence["boardBounds"];crop=image.crop(tuple([math.floor(v) if i<2 else math.ceil(v) for i,v in enumerate(boardrect)]));filename=screen+"-scale-board-actual-pixels.png";crop.save(out/filename);evidence["boardCrop"]={"path":filename,"sha256":hashlib.sha256((out/filename).read_bytes()).hexdigest()}
    # The actual axis arrows point along source +x and -section Y (= +z
    # into Si), not merely along text panel directions.
    xa=project("Analytical_x_axis",[[0,0,0],[0,8,0]]);za=project("Analytical_z_axis",[[0,0,0],[0,8,0]])
    evidence["axisEndpoints"]={"x":xa,"z":za}
    evidence["axisDeltas"]={"x":[xa[1][i]-xa[0][i] for i in (0,1)],"z":[za[1][i]-za[0][i] for i in (0,1)]}
    evidence["afterRawSHA256"]=hashraw(raw(p))
    print("actual scientific SI visibility",json.dumps(evidence,ensure_ascii=False),flush=True)
    assert inside(boardrect) and not evidence["platformPlateVisible"]
    assert abs(evidence["barPixels"]-expected)<.02 and abs(evidence["tickPixels"]-expected)<.02
    assert all(abs(ends[1][i]-ends[0][i]-10*vec[0][i])<.02 for i in (0,1)) and all(distance(a,b)<.02 for a,b in zip(ends,tickcentres))
    geom=evidence["exactSectionEnvelopeBounds"];assert inside(geom)
    assert evidence["boardBounds"][0]>geom[2]+1 and evidence["labels"][0]["bounds"][3]<geom[1]-1 and evidence["labels"][1]["bounds"][2]<geom[0]-1,evidence
    assert all(q["brightPixels"]>=3 for q in evidence["samples"]),evidence
    for label in evidence["labels"]:
        assert inside(label["bounds"]) and label["glyphHeight"]>=14 and label["brightFraction"]>=.025 and label["darkFraction"]>=.40,label
    for i,l in enumerate(evidence["labels"]):
        for other in evidence["labels"][i+1:]:
            a,b=l["bounds"],other["bounds"];assert a[2]<b[0] or b[2]<a[0] or a[3]<b[1] or b[3]<a[1],(l,other)
    assert all(abs(evidence["axisDeltas"]["x"][i]-8*vec[0][i])<.02 and abs(evidence["axisDeltas"]["z"][i]+8*vec[1][i])<.02 for i in (0,1)),evidence
    assert evidence["rawSHA256"]==evidence["afterRawSHA256"] and raw(p)==saved
    return evidence
def metric_capture(p,name,screen,section=False):
    canvas=p.locator("#instrument");original=p.viewport_size;style=canvas.get_attribute("style")
    try:
        p.set_viewport_size(METRIC_VP);p.evaluate("window.scrollTo(0,0)")
        canvas.evaluate("(c)=>{c.style.cssText='position:fixed;left:120px;top:80px;width:1600px;height:1340px;margin:0;padding:0;border:0;z-index:2147483000;box-sizing:border-box'}")
        p.wait_for_function("(()=>{const c=document.querySelector('#instrument'),r=c.getBoundingClientRect(),g=c.getContext('webgl2');return r.width===1600&&r.height===1340&&c.width===1600&&c.height===1340&&g.drawingBufferWidth===1600&&g.drawingBufferHeight===1340})()",timeout=15000)
        rect=canvas.evaluate("""c=>{const r=c.getBoundingClientRect(),g=c.getContext('webgl2'),s=getComputedStyle(c),xs=[r.left+.5,r.left+r.width/2,r.right-.5],ys=[r.top+.5,r.top+r.height/2,r.bottom-.5];return {x:r.x,y:r.y,width:r.width,height:r.height,bufferWidth:g.drawingBufferWidth,bufferHeight:g.drawingBufferHeight,canvasWidth:c.width,canvasHeight:c.height,dpr:devicePixelRatio,scrollX,scrollY,border:[s.borderLeftWidth,s.borderTopWidth,s.borderRightWidth,s.borderBottomWidth],padding:[s.paddingLeft,s.paddingTop,s.paddingRight,s.paddingBottom],ownership:xs.flatMap(x=>ys.map(y=>document.elementFromPoint(x,y)===c))}}""")
        target="Authored_exact_trench_section" if section else "process_module"
        points=p.evaluate("([n,pts])=>pts.map(v=>cobraInspection.project(n,v))",[target,[[0,0,0],[1,0,0],[0,1,0],[0,0,1]]])
        vec=[[points[i][j]-points[0][j] for j in (0,1)] for i in (1,2,3)]
        scale=[math.sqrt(sum(v[j]**2 for v in vec)) for j in (0,1)]
        expected=METRIC_W*(.003 if section else 1)/(.022 if name=="scallops" else .38 if section else 3.75)
        facts={"name":name,"screen":screen,"rect":rect,"projectedBasis":points,"projectedPixelsPerUnitXY":scale,"expectedPixelsPerUnit":expected,"units":"µm at separate 3000× section" if section else "m at source instrument","widthM":.022 if name=="scallops" else .38 if section else 3.75,"purpose":"intentional wall macro crop" if name=="scallops" else "magnified predicted section" if section else "common source-donor scale; authored non-OEM staging aid may touch edge"}
        if not section:
            corners=source_corners()
            values=p.evaluate("points=>points.map(([n,v])=>cobraInspection.project(n,v))",corners)
            facts["sourceBounds"]=[min(x[0] for x in values),min(x[1] for x in values),max(x[0] for x in values),max(x[1] for x in values)]
            facts["sourceCorners"]=len(values)
            pos,center=METRIC_POSES[name];f=normalize([center[i]-pos[i] for i in range(3)]);right=normalize(cross(f,[0,1,0]));up=cross(right,f)
            facts["expectedProjectedBasisDelta"]=[[expected*right[i],-expected*up[i]] for i in range(3)]
            facts["targetProjected"]=p.evaluate("v=>cobraInspection.project('process_module',v)",center)
        metric_evidence.append(facts)
        capture(p,screen,"#instrument");facts["png"]={k:screens[-1][k] for k in ("name","width","height","sha256")}
        print("integral metric evidence",json.dumps(facts,ensure_ascii=False),flush=True)
        assert rect["x"]==120 and rect["y"]==80 and rect["width"]==rect["bufferWidth"]==rect["canvasWidth"]==METRIC_W and rect["height"]==rect["bufferHeight"]==rect["canvasHeight"]==METRIC_H
        assert rect["dpr"]==1 and rect["scrollX"]==rect["scrollY"]==0 and all(rect["ownership"]) and rect["border"]==rect["padding"]==["0px"]*4
        assert facts["png"]["width"]==METRIC_W and facts["png"]["height"]==METRIC_H
        assert all(abs(v-expected)<.002 for v in scale),(name,scale,expected)
        assert abs(sum(v[0]*v[1] for v in vec))<.01
        if not section:
            x0,y0,x1,y1=facts["sourceBounds"];assert rect["x"]+1<x0<x1<rect["x"]+METRIC_W-1 and rect["y"]+1<y0<y1<rect["y"]+METRIC_H-1,facts
            assert all(abs(vec[i][j]-facts["expectedProjectedBasisDelta"][i][j])<.002 for i in range(3) for j in range(2)),facts
            assert abs(facts["targetProjected"][0]-(rect["x"]+METRIC_W/2))<.002 and abs(facts["targetProjected"][1]-(rect["y"]+METRIC_H/2))<.002,facts
        if name=="section":facts["siReference"]=section_si_evidence(p,screen,rect,vec)
        elif name=="scallops":assert not metrics(p)["platformPlateVisible"]
        elif name=="broad":assert metrics(p)["platformPlateVisible"]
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
    before=len(snap(p)["journal"]);point=p.evaluate("([n,l])=>cobraInspection.project(n,l)",[name,local])
    p.mouse.click(*point);wait(p);s=snap(p);assert len(s["journal"])==before+1,(name,point,p.locator("#event").inner_text(),s["journal"][-1:])
    e=s["journal"][-1];assert e["type"]==expected and e["payload"] is None,(name,e)
    assert p.evaluate("cobraInspection.lastInput()")=="model:"+name
    step("trusted named source pointer "+name,point=point,event=e)
def recover(p):
    s=snap(p)["state"]
    if s["held"]:action(p,"release");s=snap(p)["state"]
    if s["custody"]=="chamber":
        if not s["gate"]:action(p,"gate")
        action(p,"return");s=snap(p)["state"]
    if s["gate"]:action(p,"gate");s=snap(p)["state"]
    if s["custody"]=="loadlock":
        if not s["lid"]:action(p,"lid")
        action(p,"remove")
    if snap(p)["state"]["lid"]:action(p,"lid")
    assert p.evaluate("cobraInspection.canImport()") or len(snap(p)["journal"])==128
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
def assert_unknown(p,corrupt=False):
    assert snap(p) is None and not p.evaluate("cobraInspection.writable()") and not p.evaluate("cobraInspection.canImport()")
    assert p.evaluate("cobraInspection.corrupt()")==corrupt
    assert p.locator("#sample").inner_text()=="Unknown saved wafer"
    for n in ["lid","custody","gate","revision"]:assert p.locator("#"+n).inner_text()=="Unknown saved state"
    for n in ["export-result","export-receipt","export-csv","import-btn"]:assert p.locator("#"+n).is_disabled()
    assert p.locator("#faces tr").count()==0 and p.locator("#journal li").count()==0 and p.locator("#report dt").count()==0
    assert "No durable state recovered" in p.locator("#outcome").inner_text()
    g=metrics(p);assert all(g[k] is None for k in ("waferUUID","markerUUID","waferParent","carrierPosition","lidX","sectionScale","sectionDepthUm"))
    assert not any(g[k] for k in ("waferVisible","markerVisible","lidVisible","carrierVisible","gateVisible","sectionVisible")),g
    assert p.locator("#reference-only").is_visible() and "No position is asserted" in p.locator("#reference-only").inner_text()
    parts=["lid_pivot","lid_handle","carrier","wafer_150mm","pattern_marker","transfer_gate","Authored_tray_wafer_mount"]
    projected=p.evaluate("names=>names.map(n=>cobraInspection.project(n))",parts);assert projected==[None]*len(parts),projected
def assert_recovered_mounted(p,expected):
    assert raw(p)==expected and snap(p)["state"]["custody"]=="chamber" and p.evaluate("cobraInspection.writable()")
    g=metrics(p);assert g["waferParent"]=="carrier" and g["carrierPosition"]==[0,1.16,.02] and g["waferUUID"] and g["markerUUID"]
    assert all(g[k] for k in ("waferVisible","markerVisible","lidVisible","carrierVisible","gateVisible","sectionVisible"))
    assert not p.locator("#reference-only").is_visible()
    assert all(v is not None for v in p.evaluate("names=>names.map(n=>cobraInspection.project(n))",["lid_pivot","carrier","wafer_150mm","pattern_marker","transfer_gate"]))
def viewport(p,name,capture_name):
    d=p.evaluate("""()=>{const root=document.documentElement,body=document.body,v=visualViewport;return {clientWidth:root.clientWidth,scrollWidth:root.scrollWidth,innerWidth:innerWidth,scrollX:scrollX,bodyWidth:body.clientWidth,bodyScroll:body.scrollWidth,visualViewport:v.width,visualViewportOffsetLeft:v.offsetLeft,verticalScrollbar:innerWidth-root.clientWidth,offenders:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>root.clientWidth&&getComputedStyle(e).position!=='fixed').slice(0,30).map(e=>({tag:e.tagName,id:e.id,clipping:getComputedStyle(e).overflowX,right:e.getBoundingClientRect().right}))}}""")
    layout.append(dict(name=name,**d));print("layout before strict assertion",name,json.dumps(d),flush=True)
    capture(p,capture_name)
    assert d["scrollWidth"]==d["clientWidth"] and d["bodyScroll"]<=d["clientWidth"] and d["scrollX"]==0,d
    headers=p.locator(".face-table th").evaluate_all("cells=>cells.map(c=>({text:c.innerText,transform:getComputedStyle(c).textTransform}))")
    assert [x["text"] for x in headers]==["Cycle","Depth (µm)","Step (µm)","Mask (µm)"] and all(x["transform"]=="none" for x in headers)
    step("exact clientWidth and SI units "+name,layout=d,headers=headers)
def assert_report(s):
    r=s["result"];f=s["flags"]
    fixture=json.loads((Path(args.public)/"equipment/04-03/example.json").read_text())
    assert r==fixture and s["specimen"]["id"]==r["sampleId"]=="SI-DEMO-001" and r["revision"]==1 and r["parentRevision"]==s["specimen"]["physicalMaterialRevision"]==0
    assert r["depthUm"]==10 and r["remainingMaskUm"]==.9 and r["nominalBottomWidthUm"]==20 and r["scallopCount"]==20 and len(r["wall"])==321
    assert f["authoredAnalyticalModel"] and f["syntheticReportRevisionChanged"] and not any(f[k] for k in ("physicalMaterialRevisionChanged","actualEtching","actualPlasma","measuredCalibration","measuredMetrology","processQualified","hardwareControl","physicalCollisionQualified"))
    step("exact maintained analytical fixture, unchanged physical specimen",sample=r["sampleId"],reportRevision=1,physicalRevision=0,depthUm=r["depthUm"],maskUm=r["remainingMaskUm"],widthUm=r["nominalBottomWidthUm"],scallops=r["scallopCount"],wallVertices=len(r["wall"]),flags=f)
try:
    with sync_playwright() as pw:
        flags=["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"]
        browser=pw.chromium.launch(executable_path=args.chrome,headless=False,args=flags)
        bcdp=browser.new_browser_cdp_session();cmd=bcdp.send("Browser.getBrowserCommandLine")["arguments"];assert all(f in cmd for f in flags)
        step("actual browser and flags",version=browser.version,flags=flags)
        ctx=browser.new_context(viewport={"width":1440,"height":1080},device_scale_factor=1,color_scheme="dark",accept_downloads=True)
        p=ctx.new_page();init(p,"primary");assert p.evaluate("cobraInspection.writable()")
        m=metrics(p);assert m["waferParent"]=="Authored_tray_wafer_mount" and m["waferVisible"] and "WebGL 2" in m["webgl"] and m["renderer"] and "SwiftShader" in m["renderer"]
        gpu=bcdp.send("SystemInfo.getInfo")["gpu"];step("verified source startup actual WebGL2",gpu=gpu,**m)
        viewport(p,"desktop-dark","01-overview-dark")
        for name in ["broad","front","rear","side","photo"]:pose(p,name);metric_capture(p,name,"02-metric-"+name)
        pose(p,"loadlock");model_click(p,"lid_handle","lid",[0,0,.4]);assert abs(metrics(p)["lidX"]+3.141592653589793*.44)<1e-8
        capture(p,"03-open-source-lid","#instrument")
        pose(p,"tray");capture(p,"04-transfer-wafer","#instrument")
        p.evaluate("""()=>{const real=window.requestAnimationFrame;window.staleDryRAF={count:0,restore:()=>{window.requestAnimationFrame=real}};window.requestAnimationFrame=function(cb){if(cb.name==="tick"&&Function.prototype.toString.call(cb).includes("motionProgress(time,begin,duration)")&&!window.staleDryRAF.count){window.staleDryRAF.count++;return real.call(window,()=>cb(-1))}return real.call(window,cb)}}""")
        model_click(p,"wafer_150mm","load",[.35,.5,0]);assert p.evaluate("staleDryRAF.count")==1;p.evaluate("staleDryRAF.restore()")
        n=metrics(p);assert n["waferParent"]=="carrier" and n["waferUUID"]==m["waferUUID"] and n["markerUUID"]==m["markerUUID"] and n["carrierPosition"]==[0,1.066,.605]
        step("same wafer and marker transferred with actual injected stale RAF",uuid=n["waferUUID"],marker=n["markerUUID"],position=n["carrierPosition"])
        pose(p,"loadlock");capture(p,"05-source-loadlock-carrier","#instrument")
        pose(p,"panel");capture(p,"06-teaching-panel","#instrument")
        model_click(p,"Authored_teaching_panel","lid",[-.123,-.016,0]);assert abs(metrics(p)["lidX"])<1e-9
        model_click(p,"Authored_teaching_panel","gate",[.123,-.016,0]);assert not metrics(p)["gateVisible"]
        model_click(p,"Authored_teaching_panel","transfer",[-.123,-.048,0]);n=metrics(p);assert n["carrierPosition"]==[0,1.16,.02] and n["waferUUID"]==m["waferUUID"] and n["markerUUID"]==m["markerUUID"] and n["waferParent"]=="carrier"
        step("same source carrier and wafer at lower electrode",metrics=n)
        pose(p,"chamber");capture(p,"07-source-chamber","#instrument");pose(p,"chuck");capture(p,"08-lower-electrode","#instrument")
        pose(p,"panel");model_click(p,"Authored_teaching_panel","gate",[.123,-.016,0]);assert metrics(p)["gateVisible"]
        model_click(p,"Authored_teaching_panel","calculate",[0,-.048,0]);assert_report(snap(p)["state"])
        assert metrics(p)["waferUUID"]==m["waferUUID"] and p.locator("#export-result").is_disabled()
        pose(p,"section");assert metrics(p)["sectionVisible"] and metrics(p)["sectionScale"]==.003 and metrics(p)["sectionDepthUm"]==10;metric_capture(p,"section","09a-trench-section",True)
        pose(p,"scallops");metric_capture(p,"scallops","09b-scallop-macro",True)
        capture(p,"10-report-dark")
        download(p,"#export","mounted-session.json");mounted=(out/"mounted-session.json").read_text();assert raw(p)==mounted
        upload(p,"mounted-session.json");p.wait_for_function("document.querySelector('#event').textContent.includes('Import refused')");assert raw(p)==mounted
        second=ctx.new_page();init(second,"competing");assert not second.evaluate("cobraInspection.writable()") and raw(second)==mounted;second.close()
        p.reload();wait(p);assert p.evaluate("cobraInspection.writable()") and raw(p)==mounted
        step("exact mounted raw reload and competing tab",sha256=hashraw(mounted))
        p.evaluate("""()=>{const gl=document.querySelector('#instrument').getContext('webgl2');window.testLoss=gl.getExtension('WEBGL_lose_context');if(!testLoss)throw Error('extension unavailable');testLoss.loseContext()}""")
        p.wait_for_function("!cobraInspection.writable()");assert raw(p)==mounted
        p.evaluate("testLoss.restoreContext()");p.wait_for_function("cobraInspection.writable()",timeout=30000);assert raw(p)==mounted
        step("actual same-canvas context loss/reacquire exact raw",sha256=hashraw(mounted))
        recover(p);terminal_raw=raw(p);assert metrics(p)["waferParent"]=="Authored_tray_wafer_mount"
        download(p,"#export","terminal-session.json");assert (out/"terminal-session.json").read_text()==terminal_raw
        download(p,"#export-result","trench-report.json");download(p,"#export-csv","wall.csv");download(p,"#export-receipt","report-receipt.json")
        receipt=json.loads((out/"report-receipt.json").read_text());result=(out/"trench-report.json").read_bytes();csv=(out/"wall.csv").read_bytes()
        assert json.loads(result)==snap(p)["state"]["result"]
        lines=csv.decode().splitlines();assert lines[0]=="z_um,left_x_um,right_x_um" and len(lines)==322
        rows=[[float(v) for v in line.split(",")] for line in lines[1:]]
        assert rows==[[v[k] for k in ("zUm","leftXUm","rightXUm")] for v in json.loads(result)["wall"]]
        assert receipt["exactReportSHA256"]==hashlib.sha256(result).hexdigest() and receipt["exactWallCSVSHA256"]==hashlib.sha256(csv).hexdigest()
        assert receipt["sampleId"]=="SI-DEMO-001" and receipt["reportRevision"]==1 and receipt["physicalMaterialRevision"]==0 and receipt["originalResult"]==json.loads(result)
        step("terminal exact analytical report and typed provenance receipt",reportSHA=receipt["exactReportSHA256"],wallSHA=receipt["exactWallCSVSHA256"],rows=len(rows))
        upload(p,"terminal-session.json");p.wait_for_function("document.querySelector('#event').textContent.includes('Duplicate session')");assert raw(p)==terminal_raw
        tamper=json.loads(mounted);tamper["state"]["result"]["wall"][0]["leftXUm"]=9;(out/"tamper.json").write_text(json.dumps(tamper))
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
        p.wait_for_function("!cobraInspection.writable()");p.evaluate("testLoss.restoreContext()");p.wait_for_function("cobraInspection.writable()",timeout=30000)
        p.evaluate("releaseUpload();delete window.releaseUpload");p.wait_for_function("document.querySelector('#event').textContent.includes('station changed')");assert raw(p)==terminal_raw
        step("duplicate, tamper, consent cancel, stale upload and context races leave exact newer journal")
        upload(p,"mounted-session.json","keyboard");p.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')");assert raw(p)==mounted
        assert p.evaluate("document.activeElement===document.querySelector('#event')");step("actual trusted keyboard affirmative restores exact journal and focus")
        recover(p);pose(p,"broad");p.locator("#theme").click();viewport(p,"desktop-light","11-overview-light")
        pose(p,"section");metric_capture(p,"section","21-fixture-section-light",True);pose(p,"broad")
        mobile=browser.new_context(viewport={"width":390,"height":844},device_scale_factor=1,color_scheme="light",has_touch=True,is_mobile=True)
        narrow=mobile.new_page();init(narrow,"mobile");upload(narrow,"terminal-session.json",True);narrow.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')")
        viewport(narrow,"mobile-light","12-mobile-light");narrow.locator("#theme").click();viewport(narrow,"mobile-dark","13-mobile-dark")
        assert raw(narrow)==(out/"terminal-session.json").read_text();mobile.close()
        forensic=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True)
        bad=forensic.new_page();init(bad,"forensic")
        codes=bad.evaluate("(k)=>{const text='not JSON '+String.fromCharCode(0xd800,0,0xdc00,13,10);localStorage.setItem(k,text);return text.split('').map(c=>c.charCodeAt(0))}",key)
        bad.reload();wait(bad);assert_unknown(bad,True);assert bad.evaluate("cobraInspection.canRepair()&&cobraInspection.canExport()");capture(bad,"14-damaged-record")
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
        den=denctx.new_page();init(den,"denied");assert_unknown(den);assert not den.evaluate("cobraInspection.canExport()||cobraInspection.canRepair()")
        assert den.evaluate("qaDenied.read()")==mounted and den.evaluate("qaDenied.writes===0");capture(den,"15-initial-read-denied")
        den.evaluate("sessionStorage.setItem('qa-release','yes')");den.reload();wait(den);assert_recovered_mounted(den,mounted)
        step("initial denied read no identity/export and exact raw after reload");denctx.close()
        casctx=browser.new_context(viewport={"width":1100,"height":900});cas=casctx.new_page();init(cas,"cas");upload(cas,"terminal-session.json",True);cas.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')")
        before=raw(cas);deferred(cas,"mounted-session.json")
        cas.evaluate("""k=>{const g=Storage.prototype.getItem,s=Storage.prototype.setItem;window.qaCASWrites=0;window.qaPrior=()=>g.call(localStorage,k);window.qaOriginalGetRestored=()=>Storage.prototype.getItem===g;window.qaCASSetRestored=()=>Storage.prototype.setItem===s;window.qaRestore=()=>{Storage.prototype.getItem=g;Storage.prototype.setItem=s;return Storage.prototype.getItem===g&&Storage.prototype.setItem===s};Storage.prototype.getItem=function(x){if(this===localStorage&&x===k)throw new DOMException('Injected active CAS read denial','SecurityError');return g.call(this,x)};Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)qaCASWrites++;return s.call(this,x,v)}}""",key)
        cas.evaluate("releaseUpload();delete window.releaseUpload");cas.wait_for_function("document.querySelector('#event').textContent.includes('Storage hold')");assert_unknown(cas);assert cas.evaluate("qaPrior()")==before and cas.evaluate("qaCASWrites===0")
        successor=casctx.new_page();init(successor,"cas-successor");assert successor.evaluate("cobraInspection.writable()") and raw(successor)==before;successor.close()
        audit={"case":"active-read-denial","before":{"rawSHA256":hashraw(cas.evaluate("qaPrior()")),"writable":cas.evaluate("cobraInspection.writable()"),"nativeRestored":cas.evaluate("qaOriginalGetRestored()")}}
        restorations.append(audit);audit["writeAttempts"]=cas.evaluate("qaCASWrites");assert audit["writeAttempts"]==0 and not cas.evaluate("qaCASSetRestored()")
        assert audit["before"]=={"rawSHA256":hashraw(before),"writable":False,"nativeRestored":False}
        # Return a primitive boolean, not the native method. Playwright's
        # string evaluate auto-invokes a function-valued expression result.
        assert cas.evaluate("qaRestore()") is True
        audit["after"]={"rawSHA256":hashraw(raw(cas)),"writable":cas.evaluate("cobraInspection.writable()"),"nativeRestored":cas.evaluate("qaOriginalGetRestored()")}
        assert audit["after"]=={"rawSHA256":hashraw(before),"writable":False,"nativeRestored":True} and snap(cas) is None and cas.evaluate("qaCASSetRestored()") and cas.evaluate("qaCASWrites===0")
        cas.reload();wait(cas);assert raw(cas)==before and cas.evaluate("cobraInspection.writable()")
        audit["reload"]={"rawSHA256":hashraw(raw(cas)),"writable":cas.evaluate("cobraInspection.writable()")}
        print("exact storage method restoration",json.dumps(audit),flush=True)
        # Explicitly injected quota exception, not claimed as real quota saturation.
        cas.evaluate("""k=>{const s=Storage.prototype.setItem;window.qaQuotaAttempts=0;window.qaOriginalSetRestored=()=>Storage.prototype.setItem===s;window.qaQuotaRestore=()=>{Storage.prototype.setItem=s;return Storage.prototype.setItem===s};Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k){qaQuotaAttempts++;throw new DOMException('Injected quota refusal','QuotaExceededError')}return s.call(this,x,v)}}""",key)
        cas.locator('[data-act="lid"]').click();cas.wait_for_function("document.querySelector('#event').textContent.includes('Storage hold')");assert_unknown(cas);assert raw(cas)==before
        capture(cas,"16-injected-quota-held")
        audit={"case":"injected-quota","before":{"rawSHA256":hashraw(raw(cas)),"writable":cas.evaluate("cobraInspection.writable()"),"nativeRestored":cas.evaluate("qaOriginalSetRestored()")},"injectedAttempts":cas.evaluate("qaQuotaAttempts")}
        restorations.append(audit);assert audit["before"]=={"rawSHA256":hashraw(before),"writable":False,"nativeRestored":False} and audit["injectedAttempts"]==1
        assert cas.evaluate("qaQuotaRestore()") is True
        audit["after"]={"rawSHA256":hashraw(raw(cas)),"writable":cas.evaluate("cobraInspection.writable()"),"nativeRestored":cas.evaluate("qaOriginalSetRestored()")}
        assert audit["after"]=={"rawSHA256":hashraw(before),"writable":False,"nativeRestored":True} and snap(cas) is None
        cas.reload();wait(cas);assert raw(cas)==before and cas.evaluate("cobraInspection.writable()")
        audit["reload"]={"rawSHA256":hashraw(raw(cas)),"writable":cas.evaluate("cobraInspection.writable()")}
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
        assert raw(held)==mounted and held.evaluate("cobraInspection.writable()") and snap(held)["state"]["custody"]=="chamber"
        held.evaluate("""k=>{const s=Storage.prototype.setItem;window.qaClear={writes:0,events:[]};addEventListener('storage',e=>qaClear.events.push({key:e.key,trusted:e.isTrusted,local:e.storageArea===localStorage}));Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)qaClear.writes++;return s.call(this,x,v)}}""",key)
        other=clearctx.new_page();init(other,"clear-other");assert raw(other)==mounted and not other.evaluate("cobraInspection.writable()")
        other.evaluate("localStorage.clear()")
        held.wait_for_function("!cobraInspection.writable()&&cobraInspection.snapshot()===null&&qaClear.events.some(e=>e.key===null&&e.trusted&&e.local)")
        assert_unknown(held);assert not held.evaluate("cobraInspection.canExport()||cobraInspection.canRepair()")
        assert raw(held) is None and raw(other) is None and held.evaluate("qaClear.writes===0")
        assert other.evaluate("(k)=>navigator.locks.request(k,{ifAvailable:true},lock=>!!lock)",key)
        assert raw(held) is None and held.evaluate("qaClear.writes===0")
        capture(held,"16b-cross-tab-clear-held")
        step("actual other-tab localStorage.clear null key immediately holds mounted record and releases writer",priorSHA256=hashraw(mounted),events=held.evaluate("qaClear.events"),writes=held.evaluate("qaClear.writes"))
        clearctx.close()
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
                    row[who]={"rawFile":filename if value is not None else None,"rawSHA256":hashraw(value) if value is not None else None,"rawBytes":len(value.encode()) if value is not None else None,"writable":page.evaluate("cobraInspection.writable()"),"canExport":page.evaluate("cobraInspection.canExport()"),"custody":state["state"]["custody"] if state else None,"authority":page.locator("#authority").inner_text(),"dialogOpen":page.evaluate("document.querySelector('#replacement-consent').open")}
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
            writer.wait_for_function("document.querySelector('#replacement-consent').open&&!cobraInspection.writable()&&cobraInspection.snapshot()===null")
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
        for _ in range(114):action(cap,"lid")
        for command in ["lid","load","lid","gate","transfer","gate","hold"]:action(cap,command)
        assert len(snap(cap)["journal"])==121;action(cap,"release");cap.locator('[data-act="hold"]').click();wait(cap)
        assert len(snap(cap)["journal"])==122 and "recovery reserve" in cap.locator("#event").inner_text()
        recover(cap);assert len(snap(cap)["journal"])==128;capture(cap,"17-terminal-cap");step("actual ordered recovery reserve at cap",events=128);capctx.close()
        exact_cases=json.loads(subprocess.check_output(["node","--input-type=module","-e","import * as M from './src/lib/equipment/04-03/solver.mjs';console.log(JSON.stringify([M.simulate(M.defaults),M.simulate({...M.defaults,lag:.3})]))"],cwd=Path(args.public).resolve().parent,text=True))
        for case,label in [(1,"default"),(2,"lag")]:
            actx=browser.new_context(viewport={"width":1440,"height":1080},device_scale_factor=1,color_scheme="dark");ap=actx.new_page();init(ap,"analytical-"+label);uid=metrics(ap)["waferUUID"];mid=metrics(ap)["markerUUID"]
            for _ in range(case):ap.locator("#case").press("ArrowDown");wait(ap)
            assert snap(ap)["state"]["which"]==case
            for command in ["lid","load","lid","gate","transfer","gate","calculate"]:action(ap,command)
            r=snap(ap)["state"];assert r["result"]==exact_cases[case-1] and r["specimen"]["physicalMaterialRevision"]==0 and r["result"]["revision"]==1 and metrics(ap)["waferUUID"]==uid and metrics(ap)["markerUUID"]==mid
            assert r["flags"]["authoredAnalyticalModel"] and r["flags"]["syntheticReportRevisionChanged"] and not any(r["flags"][k] for k in ("physicalMaterialRevisionChanged","actualEtching","actualPlasma","measuredCalibration","measuredMetrology","processQualified","hardwareControl","physicalCollisionQualified"))
            raw_case=raw(ap);step("actual maintained analytical comparison "+label,which=case,depthUm=r["result"]["depthUm"],maskUm=r["result"]["remainingMaskUm"],scallops=r["result"]["scallopCount"],physicalRevision=0,reportRevision=1,rawSHA256=hashraw(raw_case))
            pose(ap,"section");metric_capture(ap,"section","22-"+label+"-section-dark",True)
            ap.locator("#theme").click();metric_capture(ap,"section","23-"+label+"-section-light",True)
            assert raw(ap)==raw_case
            (out/("analytical-"+label+"-mounted.json")).write_bytes(raw_case.encode());actx.close()
        ctx.close();browser.close();assert not dialogs,dialogs;assert not errors,errors;assert all(r.startswith(base) or r.startswith("blob:") for r in requests),requests
        step("no page errors or external asset requests",requests=len(requests))
except Exception:
    (out/"failure.txt").write_text(traceback.format_exc());raise
finally:
    (out/"evidence.json").write_text(json.dumps(dict(events=events,screens=screens,errors=errors,requests=requests,dialogs=dialogs,decisions=decisions,peerConsent=peer_evidence,restorations=restorations,console=console,layout=layout,startup=startup,metricEvidence=metric_evidence,siEvidence=si_evidence),indent=2));server.shutdown()
