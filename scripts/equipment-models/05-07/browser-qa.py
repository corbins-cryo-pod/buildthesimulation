"""Standalone Summit source motion, point alignment and exact passive report, actual runner only."""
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
base=f"http://127.0.0.1:{server.server_port}";url=base+"/equipment-prototypes/05-07/current/"
events=[];screens=[];errors=[];requests=[];console=[];dialogs=[];decisions=[];peer_evidence=[];restorations=[];layout=[];startup=[];metric_evidence=[];graph_evidence=[]
key="bts.instrument.05-07.current.v1"
def step(name,**facts):
    events.append(dict(step=name,**facts));print(name,json.dumps(facts,ensure_ascii=False),flush=True)
def snap(p):return p.evaluate("summitInspection.snapshot()")
def metrics(p):return p.evaluate("summitInspection.metrics()")
def raw(p):return p.evaluate("(k)=>localStorage.getItem(k)",key)
def hashraw(s):return hashlib.sha256(s.encode()).hexdigest()
def wait(p):p.wait_for_function("window.summitInspection!==undefined&&!summitInspection.busy()",timeout=30000)
def capture(p,name,selector=None):
    path=out/(name+".png")
    if selector:p.locator(selector).screenshot(path=path)
    else:p.screenshot(path=path,full_page=True)
    with Image.open(path) as im:
        rgb=im.convert("RGB");std=ImageStat.Stat(rgb).stddev
        assert rgb.width>300 and rgb.height>300 and max(std)>5,(name,rgb.size,std)
        screens.append(dict(name=name,width=rgb.width,height=rgb.height,stddev=std,sha256=hashlib.sha256(path.read_bytes()).hexdigest()))
# Common 1.75 m source views and .0048 m tip macro retain their declared
# orthographic widths. Integral evidence-only canvas stage uses the same
# actual renderer/pose, no fitting or source geometry mutation.
METRIC_W,METRIC_H=1600,1340
METRIC_VP={"width":1840,"height":1500}
METRIC_POSES={
 "broad":([1.35,1.05,1.65],[.09,.40,.04]),"front":([.09,.4,2],[.09,.4,.04]),
 "side":([1.9,.4,.04],[.09,.4,.04]),"rear":([.09,.4,-2],[.09,.4,.04]),
 "photo":([-1.35,1.05,1.65],[.09,.4,.04])}
def source_corners():
    b=(Path(args.public)/"equipment/05-07/summit-11000b.glb").read_bytes();n=struct.unpack_from("<I",b,12)[0];j=json.loads(b[20:20+n])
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
        target="Authored_100um_scale_group" if macro else "platform"
        points=p.evaluate("([n,pts])=>pts.map(v=>summitInspection.project(n,v))",[target,[[0,0,0],[1,0,0],[0,1,0],[0,0,1]]])
        vec=[[points[i][j]-points[0][j] for j in (0,1)] for i in (1,2,3)]
        scale=[math.sqrt(sum(v[j]**2 for v in vec)) for j in (0,1)]
        width=.0048 if macro else 1.75;expected=METRIC_W/width
        facts={"name":name,"screen":screen,"rect":rect,"projectedBasis":points,"projectedPixelsPerUnitXY":scale,"expectedPixelsPerUnit":expected,"units":"m at source instrument","widthM":width}
        if not macro:
            corners=source_corners();values=p.evaluate("points=>points.map(([n,v])=>summitInspection.project(n,v))",corners)
            facts["sourceBounds"]=[min(x[0] for x in values),min(x[1] for x in values),max(x[0] for x in values),max(x[1] for x in values)];facts["sourceCorners"]=len(values)
            pos,center=METRIC_POSES[name];f=normalize([center[i]-pos[i] for i in range(3)]);right=normalize(cross(f,[0,1,0]));up=cross(right,f)
            facts["expectedProjectedBasisDelta"]=[[expected*right[i],-expected*up[i]] for i in range(3)]
            facts["targetProjected"]=p.evaluate("v=>summitInspection.project('platform',v)",center)
        else:
            pts=p.evaluate("names=>names.map(n=>summitInspection.project(n))",["tip_HI","tip_LO"])
            ticks=p.evaluate("names=>names.map(n=>summitInspection.project(n))",["Authored_100um_tick_0","Authored_100um_tick_1"])
            edges=p.evaluate("names=>names.map(n=>[summitInspection.project(n,[-.00005,.000025,0]),summitInspection.project(n,[.00005,.000025,0])])",["Authored_pad_DUT-HI","Authored_pad_DUT-LO"])
            facts["tipPoints"]=pts;facts["tipDistancePixels"]=math.dist(*pts);facts["pitchTicks"]=ticks;facts["tickPixels"]=math.dist(*ticks);facts["padEdges"]=edges;facts["padWidthPixels"]=[math.dist(*v) for v in edges]
        metric_evidence.append(facts);capture(p,screen,"#instrument");facts["png"]={k:screens[-1][k] for k in ("name","width","height","sha256")}
        print("integral metric evidence",json.dumps(facts,ensure_ascii=False),flush=True)
        assert rect["x"]==120 and rect["y"]==80 and rect["width"]==rect["bufferWidth"]==rect["canvasWidth"]==METRIC_W and rect["height"]==rect["bufferHeight"]==rect["canvasHeight"]==METRIC_H
        assert rect["dpr"]==1 and rect["scrollX"]==rect["scrollY"]==0 and all(rect["ownership"]) and rect["border"]==rect["padding"]==["0px"]*4
        assert facts["png"]["width"]==METRIC_W and facts["png"]["height"]==METRIC_H
        assert all(abs(v-expected)<.002 for v in scale),(name,scale,expected)
        assert abs(sum(v[0]*v[1] for v in vec))<.01
        if not macro:
            x0,y0,x1,y1=facts["sourceBounds"];assert facts["sourceCorners"]==512 and rect["x"]+1<x0<x1<rect["x"]+METRIC_W-1 and rect["y"]+1<y0<y1<rect["y"]+METRIC_H-1,facts
            assert all(abs(vec[i][j]-facts["expectedProjectedBasisDelta"][i][j])<.002 for i in range(3) for j in range(2)),facts
            assert abs(facts["targetProjected"][0]-(rect["x"]+METRIC_W/2))<.002 and abs(facts["targetProjected"][1]-(rect["y"]+METRIC_H/2))<.002,facts
        else:
            assert all(abs(v-expected*.0001)<.002 for v in facts["padWidthPixels"]+[facts["tickPixels"]]) and abs(facts["tipDistancePixels"]-expected*.001)<.002
            assert metrics(p)["scaleVisible"]
            im=Image.open(out/(screen+".png")).convert("RGB")
            # Inspect actual labels and bar/ticks in the exact captured frame.
            labels=[]
            for n,w,h in [("Authored_100um_label",.00110,.000245),("Authored_HI_datum_label",.00042,.00020),("Authored_LO_datum_label",.00042,.00020)]:
                q=p.evaluate("([n,pts])=>pts.map(v=>summitInspection.project(n,v))",[n,[[-w/2,h/2,0],[w/2,h/2,0],[-w/2,-h/2,0],[w/2,-h/2,0]]])
                q=[[v[0]-rect["x"],v[1]-rect["y"]] for v in q];tl,tr,bl,br=q;b=[min(v[0] for v in q),min(v[1] for v in q),max(v[0] for v in q),max(v[1] for v in q)]
                pw=max(1,round(math.dist(tl,tr)));ph=max(1,round(math.dist(tl,bl)));affine=((tr[0]-tl[0])/pw,(bl[0]-tl[0])/ph,tl[0],(tr[1]-tl[1])/pw,(bl[1]-tl[1])/ph,tl[1]);crop=im.transform((pw,ph),Image.Transform.AFFINE,affine,resample=Image.Resampling.BILINEAR);filename=screen+"-"+n+"-actual-pixels.png";crop.save(out/filename)
                bright=lambda v:v[0]>=175 and v[1]>=150 and v[2]>=115;dark=lambda v:max(v)<=80
                xy=[(x,y) for y in range(2,ph-2) for x in range(2,pw-2) if bright(crop.getpixel((x,y)))];gc=(max(y for x,y in xy)-min(y for x,y in xy)+1) if xy else 0;darkfrac=sum(dark(crop.getpixel((x,y))) for y in range(2,ph-2) for x in range(2,pw-2))/max(1,(pw-4)*(ph-4))
                labels.append(dict(name=n,bounds=b,quad=q,crop=filename,cropSHA256=hashlib.sha256((out/filename).read_bytes()).hexdigest(),glyphHeight=gc,darkFraction=darkfrac))
            facts["datumLabels"]=labels
            samples=[]
            def sample(n,local):
                q=p.evaluate("([n,v])=>summitInspection.project(n,v)",[n,local]);xy=[q[0]-rect["x"],q[1]-rect["y"]];x,y=map(round,xy)
                rgb=[im.getpixel((a,b)) for a in range(x-1,x+2) for b in range(y-1,y+2)]
                samples.append({"name":n,"local":local,"xy":xy,"pixels":rgb,"bright":sum(v[0]>=175 and v[1]>=150 and v[2]>=115 for v in rgb)})
            for i in range(11):sample("Authored_100um_bar",[-.000045+i*.00009/10,0,.000001])
            for n in ["Authored_100um_tick_0","Authored_100um_tick_1"]:
                for y in [-.000012,0,.000012]:sample(n,[0,y,.000001])
            facts["barBrightSamples"]=samples;assert len(samples)==17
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
def model_click(p,name,expected,local,payload=None):
    p.locator("#instrument").scroll_into_view_if_needed()
    before=len(snap(p)["journal"]);point=p.evaluate("([n,l])=>summitInspection.project(n,l)",[name,local])
    p.mouse.click(*point);wait(p);s=snap(p)
    assert len(s["journal"])==before+1,(name,point,p.locator("#event").inner_text(),s["journal"][-1:])
    event=s["journal"][-1];assert event["type"]==expected and event["payload"]==payload,(name,event)
    assert p.evaluate("summitInspection.lastInput()")==name
    step("trusted named source pointer "+name,point=point,event=event)
def inspect_positioner(p,name,index,frame,number,audit):
    # Source-local point on a physically visible front face at the existing
    # tip camera; no through-hit, no hidden geometry, no source action injection.
    local=[-.0384 if index else .0384,.369,.051]
    pose(p,frame);p.locator("#instrument").scroll_into_view_if_needed()
    target=p.evaluate("""([name,local])=>{const c=document.querySelector('#instrument'),point=summitInspection.project(name,local),r=c.getBoundingClientRect(),[x,y]=point;return {point,canvas:{left:r.left,top:r.top,width:r.width,height:r.height},ndc:[2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height],inner:[innerWidth,innerHeight],owns:document.elementFromPoint(x,y)===c}}""",[name,local])
    row=dict(name=name,index=index,frame=frame,local=local,target=target,selectedBefore=p.locator("#selected-tip").input_value(),lastInputBefore=p.evaluate("summitInspection.lastInput()"))
    audit.append(row)
    before=raw(p);before_file="positioner-"+str(number)+"-before.json";(out/before_file).write_bytes(before.encode());row["beforeRawFile"]=before_file;row["beforeSHA256"]=hashraw(before)
    (out/"positioner-selection-audit.json").write_text(json.dumps(audit,indent=2))
    x,y=target["point"];r=target["canvas"];assert target["owns"] and 0<x<target["inner"][0] and 0<y<target["inner"][1] and r["left"]<x<r["left"]+r["width"] and r["top"]<y<r["top"]+r["height"] and all(abs(z)<1 for z in target["ndc"]),target
    assert row["selectedBefore"]==str(1-index)
    p.evaluate("""()=>{const c=document.querySelector('#instrument');window.qaPositioner={events:[]};for(const type of ['pointerdown','pointerup'])c.addEventListener(type,e=>qaPositioner.events.push({type:e.type,trusted:e.isTrusted,pointerType:e.pointerType,target:e.target===c,owned:document.elementFromPoint(e.clientX,e.clientY)===c,point:[e.clientX,e.clientY]}),{capture:true,once:true})}""")
    p.mouse.click(x,y)
    # Gather each observed quantity independently BEFORE any assertion, so a
    # real hit/selection failure cannot conceal the exact prior/current raw.
    row["pointerEvents"]=p.evaluate("qaPositioner.events")
    row["selectedAfter"]=p.locator("#selected-tip").input_value();row["lastInputAfter"]=p.evaluate("summitInspection.lastInput()")
    after=raw(p);after_file="positioner-"+str(number)+"-after.json";(out/after_file).write_bytes(after.encode());row["afterRawFile"]=after_file;row["afterSHA256"]=hashraw(after)
    (out/"positioner-selection-audit.json").write_text(json.dumps(audit,indent=2));print("actual source positioner receipt",json.dumps(row),flush=True)
    pointer_events=row["pointerEvents"];assert [e["type"] for e in pointer_events]==["pointerdown","pointerup"] and all(e["trusted"] and e["target"] and e["owned"] and e["pointerType"]=="mouse" and math.dist(e["point"],target["point"])<=math.sqrt(2) for e in pointer_events),row
    assert row["selectedAfter"]==str(index),row
    assert before==after and row["lastInputBefore"]==row["lastInputAfter"],row
    return row
def recover(p,physical_return=False):
    s=snap(p)["state"];q=s["mechanical"]
    if s["held"]:action(p,"release")
    for i,t in enumerate(q["tips"]):
        if t["gapM"]<=5e-8:action(p,"land-hi" if i==0 else "land-lo")
    if any(q["stage"].values()):action(p,"park")
    if q["connected"]:action(p,"connect")
    s=snap(p)["state"];q=s["mechanical"]
    if s["custody"]=="chuck":
        if not q["shieldOpen"]:action(p,"shield")
        if not q["drawerOpen"]:action(p,"drawer")
        if physical_return:
            pose(p,"load-coupon");capture(p,"11b-load-under-platen","#instrument");model_click(p,"Authored_coupon_body","return",[0,-.00003,0])
        else:action(p,"return")
        action(p,"drawer");action(p,"shield")
    else:
        if q["drawerOpen"]:action(p,"drawer")
        if snap(p)["state"]["mechanical"]["shieldOpen"]:action(p,"shield")
    assert p.evaluate("summitInspection.canImport()") or len(snap(p)["journal"])==128
def assert_unknown(p,corrupt=False,graphics_held=False):
    assert snap(p) is None and not p.evaluate("summitInspection.writable()") and not p.evaluate("summitInspection.canImport()")
    assert p.evaluate("summitInspection.corrupt()")==corrupt and p.locator("#sample").inner_text()=="Unknown saved coupon"
    for n in ["lid","drawer-state","custody","revision"]:assert p.locator("#"+n).inner_text()=="Unknown saved state"
    for n in ["export-result","export-receipt","export-csv","export-wave","import-btn","new-btn"]:assert p.locator("#"+n).is_disabled()
    assert p.locator("#rows tr").count()==0 and p.locator("#journal li").count()==0 and p.locator("#report dt").count()==0 and p.locator("#contacts tr").count()==0
    assert "No durable state recovered" in p.locator("#outcome").inner_text()
    g=metrics(p);assert all(g[k] is None for k in ("couponUUID","couponParent","drawerPosition","stagePosition","doorY","theta","tipWorld","padWorld","couponWorld"))
    assert not any(g[k] for k in ("couponVisible","doorVisible","drawerVisible","hiVisible","loVisible","leadVisible","scaleVisible")),g
    assert p.locator("#reference-only").is_visible() and "No recovered coupon" in p.locator("#reference-only").inner_text()
    assert p.locator("#instrument").is_visible()==(not graphics_held) and p.locator("#graphics-held").is_visible()==graphics_held
    assert p.evaluate("document.querySelector('#instrument').inert") is graphics_held
    assert p.locator("#instrument").get_attribute("data-unrecovered-graphics")==("held" if graphics_held else "clear")
    names=["door_pivot","drawer","stage_xy","rotor","coupon","tip_HI","tip_LO","Authored_coupon_body"]
    assert p.evaluate("names=>names.map(n=>summitInspection.project(n))",names)==[None]*len(names)
def assert_recovered_mounted(p,expected):
    assert raw(p)==expected and snap(p)["state"]["custody"]=="chuck" and p.evaluate("summitInspection.writable()")
    g=metrics(p);assert g["couponParent"]=="coupon" and g["couponUUID"] and g["stagePosition"]==[0,0,0] and all(abs(v[1]-.3054)<1e-10 for v in g["tipWorld"])
    assert all(g[k] for k in ("couponVisible","doorVisible","drawerVisible","hiVisible","loVisible","leadVisible"))
    assert not p.locator("#reference-only").is_visible()
    assert all(v is not None for v in p.evaluate("names=>names.map(n=>summitInspection.project(n))",["door_pivot","stage_xy","coupon","tip_HI","tip_LO"]))
def inputs(p,ids,values):
    for n,v in zip(ids,values):p.locator("#"+n).fill(str(v))
def base_ready(p):
    for k in ["shield","drawer","load","drawer","shield","connect"]:action(p,k)
def land(p):
    action(p,"land-hi");action(p,"land-lo")
def exact_fixture(p,name):
    expected=(out/("node22-fixture-"+name+".json")).read_text()
    assert raw(p)==expected==(out/("node24-fixture-"+name+".json")).read_text(),name
    return expected
def assert_report(s,source_file=None):
    r=s["report"];f=s["flags"];assert s["specimen"]["sampleId"]==r["sampleId"]=="coupon-1k-01" and r["revision"]==1 and r["parentRevision"]==s["physicalMaterialRevision"]==0
    assert f["authoredAnalyticalModel"] and f["syntheticReportRevisionChanged"] and all(not v for k,v in f.items() if k not in ("authoredAnalyticalModel","syntheticReportRevisionChanged"))
    if source_file:assert r==json.loads((Path(args.public)/"equipment/05-07"/source_file).read_text())
    return r
def transfer_watch(p):
    p.evaluate("""()=>{const real=window.requestAnimationFrame;window.qaTransfer={frames:[],injected:false,restore:()=>{window.requestAnimationFrame=real}};window.requestAnimationFrame=function(cb){if(cb.name!=="orderedTick")return real.call(window,cb);return real.call(window,time=>{const before=summitInspection.busy();const tx=qaTransfer.injected?time:-1;qaTransfer.injected=true;cb(tx);const after=summitInspection.busy(),g=summitInspection.metrics();if(before||after)qaTransfer.frames.push({time:tx,world:g.couponWorld,uid:g.couponUUID,before,after})})}}""")
def transfer_receipts(p,name,uid,expected):
    p.evaluate("qaTransfer.restore()");frames=p.evaluate("qaTransfer.frames");(out/(name+".json")).write_text(json.dumps(frames,indent=2))
    assert p.evaluate("qaTransfer.injected") and frames[0]["time"]==-1
    assert len(frames)>=11 and all(v["uid"]==uid for v in frames)
    cursor=0;exact=[]
    for v in expected:
        n=next((i for i in range(cursor,len(frames)) if frames[i]["after"] and math.dist(frames[i]["world"],v)<1e-9),None)
        assert n is not None,(name,v,frames)
        exact.append(dict(index=n,actual=frames[n],expected=v));cursor=n+1
    (out/(name+"-endpoints.json")).write_text(json.dumps(exact,indent=2))
    step("actual "+name+" same-body ordered path and stale RAF",frames=len(frames),endpoints=exact,uid=uid)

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
def viewport(p,name,capture_name):
    d=p.evaluate("""()=>{const root=document.documentElement,body=document.body,v=visualViewport;return {clientWidth:root.clientWidth,scrollWidth:root.scrollWidth,innerWidth:innerWidth,scrollX:scrollX,bodyWidth:body.clientWidth,bodyScroll:body.scrollWidth,visualViewport:v.width,visualViewportOffsetLeft:v.offsetLeft,verticalScrollbar:innerWidth-root.clientWidth,offenders:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>root.clientWidth&&getComputedStyle(e).position!=='fixed').slice(0,30).map(e=>({tag:e.tagName,id:e.id,clipping:getComputedStyle(e).overflowX,right:e.getBoundingClientRect().right}))}}""")
    layout.append(dict(name=name,**d));print("layout before strict assertion",name,json.dumps(d),flush=True)
    capture(p,capture_name)
    assert d["scrollWidth"]==d["clientWidth"] and d["bodyScroll"]<=d["clientWidth"] and d["scrollX"]==0,d
    headers=p.locator("table thead th").evaluate_all("cells=>cells.map(c=>({text:c.innerText,transform:getComputedStyle(c).textTransform}))")
    assert [x["text"] for x in headers]==["Probe","Station x / y (µm)","Gap (µm)","Modeled status","t (s)","Requested (V)","Terminal (V)","I (mA)","Limit"] and all(x["transform"]=="none" for x in headers)
    step("exact clientWidth and SI units "+name,layout=d,headers=headers)
def graph_layout(p,name,extent,screen,native=True):
    # Native CSS size, no zoom/reflow/fake crop: retained exact chart ink and
    # actual SVG user units + screen bounds. Scientific result remains frozen.
    chart=p.locator("#iv");chart.scroll_into_view_if_needed();p.evaluate("document.fonts.ready")
    before=raw(p);report=snap(p)["state"]["report"];assert report and abs(max(abs(x["currentA"]) for x in report["rows"])*1000-float(extent))<1e-9
    q=chart.evaluate("""svg=>{const rect=r=>({x:r.x,y:r.y,width:r.width,height:r.height}),roles=['iv-title','iv-unit','iv-y-positive','iv-y-zero','iv-y-negative'],nodes=roles.map(role=>{const t=svg.querySelector('[data-role="'+role+'"]');if(!t)throw Error('Missing graph label '+role);return {role,text:t.textContent,bbox:rect(t.getBBox()),screen:rect(t.getBoundingClientRect()),x:Number(t.getAttribute('x')),y:Number(t.getAttribute('y')),anchor:t.getAttribute('text-anchor'),font:getComputedStyle(t).font,fontSize:getComputedStyle(t).fontSize}});return {theme:document.documentElement.dataset.theme,svg:rect(svg.getBoundingClientRect()),viewBox:rect(svg.viewBox.baseVal),dpr:devicePixelRatio,clientWidth:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,inner:[innerWidth,innerHeight],scroll:[scrollX,scrollY],fontReady:document.fonts.status==='loaded',nodes,axes:[...svg.querySelectorAll('line.axis')].map(l=>['x1','y1','x2','y2'].map(k=>Number(l.getAttribute(k))))}}""")
    row=dict(name=name,expectedExtent=extent,fullScreen=screen,rawSHA256Before=hashraw(before),reportRevision=report["revision"],physicalRevision=snap(p)["state"]["physicalMaterialRevision"],**q);graph_evidence.append(row)
    if native:
        file="iv-native-"+name+".png";chart.screenshot(path=out/file,scale="css")
        with Image.open(out/file) as im:
            std=ImageStat.Stat(im.convert("RGB")).stddev;row["png"]={"file":file,"width":im.width,"height":im.height,"sha256":hashlib.sha256((out/file).read_bytes()).hexdigest(),"stddev":std}
    after=raw(p);row["rawSHA256After"]=hashraw(after)
    (out/"graph-layout-evidence.json").write_text(json.dumps(graph_evidence,indent=2));print("actual graph typography receipt",json.dumps(row,ensure_ascii=False),flush=True)
    assert before==after and snap(p)["state"]["report"]==report and row["reportRevision"]==1 and row["physicalRevision"]==0
    assert q["fontReady"] and q["dpr"]==1 and q["scroll"][0]==0 and q["clientWidth"]==q["scrollWidth"] and q["viewBox"]=={"x":0,"y":0,"width":800,"height":460}
    assert q["axes"]==[[110,226,730,226],[420,70,420,382],[110,70,730,70],[110,382,730,382]]
    assert q["theme"]==("light" if "light" in name else "dark")
    assert [n["text"] for n in q["nodes"]]==["Modeled terminal I–V","I (mA)","+"+extent,"0","−"+extent]
    assert [[n["x"],n["y"]] for n in q["nodes"]]==[[22,35],[730,35],[105,77],[105,233],[105,389]]
    assert all(n["anchor"]=="end" for n in q["nodes"][1:])
    def inside(a,b):return a["width"]>0 and a["height"]>0 and b["x"]<=a["x"]<a["x"]+a["width"]<=b["x"]+b["width"] and b["y"]<=a["y"]<a["y"]+a["height"]<=b["y"]+b["height"]
    def disjoint(a,b):return a["x"]+a["width"]<b["x"] or b["x"]+b["width"]<a["x"] or a["y"]+a["height"]<b["y"] or b["y"]+b["height"]<a["y"]
    for i,n in enumerate(q["nodes"]):
        assert inside(n["bbox"],q["viewBox"]) and inside(n["screen"],q["svg"]),n
        for other in q["nodes"][i+1:]:assert disjoint(n["bbox"],other["bbox"]) and disjoint(n["screen"],other["screen"]),(n,other)
    for n,y in zip(q["nodes"][2:],[70,226,382]):
        b=n["bbox"];assert n["y"]-y==7 and abs(b["y"]+b["height"]/2-y)<=4,(n,y)
    assert q["svg"]["x"]>=0 and q["svg"]["x"]+q["svg"]["width"]<=q["clientWidth"] and q["svg"]["y"]>=0 and q["svg"]["y"]+q["svg"]["height"]<=q["inner"][1],q
    if native:
        png=row["png"];assert png["width"]>300 and png["height"]>170 and max(png["stddev"])>5 and abs(png["width"]-q["svg"]["width"])<=1.1 and abs(png["height"]-q["svg"]["height"])<=1.1,png
try:
    with sync_playwright() as pw:
        flags=["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"]
        browser=pw.chromium.launch(executable_path=args.chrome,headless=False,args=flags);bcdp=browser.new_browser_cdp_session()
        step("actual browser and flags",version=browser.version,flags=flags,headless=False)
        ctx=browser.new_context(viewport={"width":1440,"height":1080},device_scale_factor=1,color_scheme="dark",accept_downloads=True)
        p=ctx.new_page();init(p,"primary");assert p.evaluate("summitInspection.writable()")
        m=metrics(p);assert m["couponParent"]=="Authored_coupon_tray_mount" and m["couponVisible"] and "WebGL 2" in m["webgl"] and "SwiftShader" in m["renderer"]
        gpu=bcdp.send("SystemInfo.getInfo")["gpu"];step("verified source startup actual WebGL2",gpu=gpu,**m);uid=m["couponUUID"]
        viewport(p,"desktop-dark","01-overview-dark")
        for name in ["broad","front","rear","side","photo"]:pose(p,name);metric_capture(p,name,"02-metric-"+name)
        pose(p,"shield");model_click(p,"door","shield",[.348,.003,.021]);assert abs(metrics(p)["doorY"]+1.55)<1e-10;capture(p,"03-open-shield","#instrument")
        pose(p,"drawer");model_click(p,"drawer","drawer",[0,.112,.402]);assert metrics(p)["drawerPosition"]==[.054,-.018,.2565];capture(p,"04-extended-rollout","#instrument")
        pose(p,"tray");capture(p,"05-staged-coupon","#instrument");transfer_watch(p);model_click(p,"Authored_coupon_body","load",[0,-.00003,0])
        tray=[-.62,.1416,.29];chuck=[.054,.2874,.2565];waypoints=[[-.62,.2516,.29],[-.30,.34,.55],[.054,.293,.52],[.054,.293,.2565],chuck]
        transfer_receipts(p,"load-motion",uid,waypoints);g=metrics(p);assert g["couponParent"]=="coupon" and math.dist(g["couponWorld"],chuck)<1e-9
        pose(p,"load-coupon");capture(p,"06-loaded-coupon-under-platen","#instrument")
        pose(p,"drawer");model_click(p,"drawer","drawer",[0,.112,.402]);assert math.dist(metrics(p)["couponWorld"],[.054,.3054,.0215])<1e-9
        pose(p,"shield");model_click(p,"door","shield",[.348,.003,.021]);assert metrics(p)["doorY"]==0
        pose(p,"smu");model_click(p,"smu","connect",[.062,.133,.155]);assert metrics(p)["leadVisible"];capture(p,"07-ideal-source","#instrument")
        positioner_audit=[]
        for number,(name,index,frame) in enumerate([("positioner_LO",1,"lo"),("positioner_HI",0,"hi"),("positioner_LO",1,"lo")],1):
            inspect_positioner(p,name,index,frame,number,positioner_audit)
        step("trusted source positioner selects LO without journal mutation",point=positioner_audit[-1]["target"]["point"],selections=positioner_audit)
        pose(p,"hi");model_click(p,"tip_HI","land",[-.002,.004,.0006],0);assert abs(metrics(p)["tipWorld"][0][1]-.3054)<1e-10
        pose(p,"lo");model_click(p,"tip_LO","land",[.002,.004,.0006],1);assert abs(metrics(p)["tipWorld"][1][1]-.3054)<1e-10
        pose(p,"contacts");metric_capture(p,"contacts","08-contact-macro-dark",True)
        pose(p,"console");model_click(p,"console","run",[.022,.043,.043]);r=assert_report(snap(p)["state"],"contact-example.json");assert r["terminalOhm"]==1000 and r["rows"][0]["currentA"]==-.001 and r["rows"][-1]["currentA"]==.001
        capture(p,"09-report-dark");graph_layout(p,"desktop-dark","1.000","09-report-dark");step("exact maintained conducting report and unchanged physical coupon",report=r,flags=snap(p)["state"]["flags"])
        download(p,"#export","mounted-session.json");mounted=exact_fixture(p,"mounted");assert (out/"mounted-session.json").read_text()==mounted
        upload(p,"mounted-session.json");p.wait_for_function("document.querySelector('#event').textContent.includes('Import refused')");assert raw(p)==mounted
        competing=ctx.new_page();init(competing,"competing");assert not competing.evaluate("summitInspection.writable()") and raw(competing)==mounted;competing.close()
        p.reload();wait(p);assert_recovered_mounted(p,mounted);step("exact mounted raw reload and competing tab",sha256=hashraw(mounted))
        p.evaluate("""()=>{const gl=document.querySelector('#instrument').getContext('webgl2');window.testLoss=gl.getExtension('WEBGL_lose_context');if(!testLoss)throw Error('extension unavailable');testLoss.loseContext()}""")
        p.wait_for_function("!summitInspection.writable()");assert raw(p)==mounted
        p.evaluate("testLoss.restoreContext()");p.wait_for_function("summitInspection.writable()",timeout=30000);assert raw(p)==mounted
        step("actual same-canvas context loss/reacquire exact raw",sha256=hashraw(mounted))
        restored_uid=metrics(p)["couponUUID"]
        for k in ["land-hi","land-lo","connect","shield","drawer"]:action(p,k)
        pose(p,"load-coupon");capture(p,"10-loaded-return-sightline","#instrument");transfer_watch(p);model_click(p,"Authored_coupon_body","return",[0,-.00003,0])
        transfer_receipts(p,"return-motion",restored_uid,[waypoints[3],waypoints[2],waypoints[1],waypoints[0],tray]);assert metrics(p)["couponUUID"]==restored_uid and metrics(p)["couponParent"]=="Authored_coupon_tray_mount"
        action(p,"drawer");action(p,"shield");terminal_raw=exact_fixture(p,"terminal");assert p.evaluate("summitInspection.canImport()")
        download(p,"#export","terminal-session.json");assert (out/"terminal-session.json").read_text()==terminal_raw
        download(p,"#export-result","contact-report.json");download(p,"#export-csv","contact.csv");download(p,"#export-wave","maintained-settled-volts.json");download(p,"#export-receipt","report-receipt.json")
        receipt=json.loads((out/"report-receipt.json").read_text());result=(out/"contact-report.json").read_bytes();data=(out/"contact.csv").read_bytes();wave=(out/"maintained-settled-volts.json").read_bytes()
        assert json.loads(result)==r and data==(Path(args.public)/"equipment/05-07/contact-example.csv").read_bytes()
        assert receipt["exactReportSHA256"]==hashlib.sha256(result).hexdigest() and receipt["exactCSVSHA256"]==hashlib.sha256(data).hexdigest() and receipt["exactWaveformSHA256"]==hashlib.sha256(wave).hexdigest()
        assert receipt["sampleId"]=="coupon-1k-01" and receipt["reportRevision"]==1 and receipt["physicalMaterialRevision"]==0 and receipt["originalResult"]==r
        step("terminal exact original report, CSV, settled voltage and typed receipt",reportSHA=receipt["exactReportSHA256"],csvSHA=receipt["exactCSVSHA256"],waveSHA=receipt["exactWaveformSHA256"])
        upload(p,"terminal-session.json");p.wait_for_function("document.querySelector('#event').textContent.includes('Duplicate session')");assert raw(p)==terminal_raw
        tamper=json.loads(mounted);tamper["state"]["report"]["rows"][0]["currentA"]=9;(out/"tamper.json").write_text(json.dumps(tamper))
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
        deferred(p,"mounted-session.json");action(p,"shield");newer=raw(p)
        p.evaluate("releaseUpload();delete window.releaseUpload");p.wait_for_function("document.querySelector('#event').textContent.includes('station changed')");assert raw(p)==newer;recover(p)
        terminal_raw=raw(p);deferred(p,"mounted-session.json");p.evaluate("()=>{window.testLoss=document.querySelector('#instrument').getContext('webgl2').getExtension('WEBGL_lose_context');testLoss.loseContext()}")
        p.wait_for_function("!summitInspection.writable()");p.evaluate("testLoss.restoreContext()");p.wait_for_function("summitInspection.writable()",timeout=30000)
        p.evaluate("releaseUpload();delete window.releaseUpload");p.wait_for_function("document.querySelector('#event').textContent.includes('station changed')");assert raw(p)==terminal_raw
        step("duplicate, tamper, consent cancel, stale upload and context races leave exact newer journal")
        upload(p,"mounted-session.json","keyboard");p.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')");assert raw(p)==mounted
        assert p.evaluate("document.activeElement===document.querySelector('#event')");step("actual trusted keyboard affirmative restores exact journal and focus")
        recover(p);pose(p,"broad");p.locator("#theme").click();viewport(p,"desktop-light","11-overview-light");graph_layout(p,"desktop-light","1.000","11-overview-light")
        mobile=browser.new_context(viewport={"width":390,"height":844},device_scale_factor=1,color_scheme="light",has_touch=True,is_mobile=True)
        narrow=mobile.new_page();init(narrow,"mobile");upload(narrow,"terminal-session.json",True);narrow.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')")
        viewport(narrow,"mobile-light","12-mobile-light");graph_layout(narrow,"mobile-light","1.000","12-mobile-light");narrow.locator("#theme").click();viewport(narrow,"mobile-dark","13-mobile-dark");graph_layout(narrow,"mobile-dark","1.000","13-mobile-dark")
        assert raw(narrow)==(out/"terminal-session.json").read_text();mobile.close()
        forensic=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True)
        bad=forensic.new_page();init(bad,"forensic")
        codes=bad.evaluate("(k)=>{const text='not JSON '+String.fromCharCode(0xd800,0,0xdc00,13,10);localStorage.setItem(k,text);return text.split('').map(c=>c.charCodeAt(0))}",key)
        bad.reload();wait(bad);assert_unknown(bad,True);assert bad.evaluate("summitInspection.canRepair()&&summitInspection.canExport()");capture(bad,"14-damaged-record")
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
        den=denctx.new_page();init(den,"denied");assert_unknown(den);assert not den.evaluate("summitInspection.canExport()||summitInspection.canRepair()")
        assert den.evaluate("qaDenied.read()")==mounted and den.evaluate("qaDenied.writes===0");capture(den,"15-initial-read-denied")
        den.evaluate("sessionStorage.setItem('qa-release','yes')");den.reload();wait(den);assert_recovered_mounted(den,mounted)
        step("initial denied read no identity/export and exact raw after reload");denctx.close()
        casctx=browser.new_context(viewport={"width":1100,"height":900});cas=casctx.new_page();init(cas,"cas");upload(cas,"terminal-session.json",True);cas.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')")
        before=raw(cas);deferred(cas,"mounted-session.json")
        cas.evaluate("""k=>{const g=Storage.prototype.getItem,s=Storage.prototype.setItem;window.qaCASWrites=0;window.qaPrior=()=>g.call(localStorage,k);window.qaOriginalGetRestored=()=>Storage.prototype.getItem===g;window.qaCASSetRestored=()=>Storage.prototype.setItem===s;window.qaRestore=()=>{Storage.prototype.getItem=g;Storage.prototype.setItem=s;return Storage.prototype.getItem===g&&Storage.prototype.setItem===s};Storage.prototype.getItem=function(x){if(this===localStorage&&x===k)throw new DOMException('Injected active CAS read denial','SecurityError');return g.call(this,x)};Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)qaCASWrites++;return s.call(this,x,v)}}""",key)
        cas.evaluate("releaseUpload();delete window.releaseUpload");cas.wait_for_function("document.querySelector('#event').textContent.includes('Storage hold')");assert_unknown(cas);assert cas.evaluate("qaPrior()")==before and cas.evaluate("qaCASWrites===0")
        successor=casctx.new_page();init(successor,"cas-successor");assert successor.evaluate("summitInspection.writable()") and raw(successor)==before;successor.close()
        audit={"case":"active-read-denial","before":{"rawSHA256":hashraw(cas.evaluate("qaPrior()")),"writable":cas.evaluate("summitInspection.writable()"),"nativeRestored":cas.evaluate("qaOriginalGetRestored()")}}
        restorations.append(audit);audit["writeAttempts"]=cas.evaluate("qaCASWrites");assert audit["writeAttempts"]==0 and not cas.evaluate("qaCASSetRestored()")
        assert audit["before"]=={"rawSHA256":hashraw(before),"writable":False,"nativeRestored":False}
        # Return a primitive boolean, not the native method. Playwright's
        # string evaluate auto-invokes a function-valued expression result.
        assert cas.evaluate("qaRestore()") is True
        audit["after"]={"rawSHA256":hashraw(raw(cas)),"writable":cas.evaluate("summitInspection.writable()"),"nativeRestored":cas.evaluate("qaOriginalGetRestored()")}
        assert audit["after"]=={"rawSHA256":hashraw(before),"writable":False,"nativeRestored":True} and snap(cas) is None and cas.evaluate("qaCASSetRestored()") and cas.evaluate("qaCASWrites===0")
        cas.reload();wait(cas);assert raw(cas)==before and cas.evaluate("summitInspection.writable()")
        audit["reload"]={"rawSHA256":hashraw(raw(cas)),"writable":cas.evaluate("summitInspection.writable()")}
        print("exact storage method restoration",json.dumps(audit),flush=True)
        # Explicitly injected quota exception, not claimed as real quota saturation.
        cas.evaluate("""k=>{const s=Storage.prototype.setItem;window.qaQuotaAttempts=0;window.qaOriginalSetRestored=()=>Storage.prototype.setItem===s;window.qaQuotaRestore=()=>{Storage.prototype.setItem=s;return Storage.prototype.setItem===s};Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k){qaQuotaAttempts++;throw new DOMException('Injected quota refusal','QuotaExceededError')}return s.call(this,x,v)}}""",key)
        cas.locator('[data-act="shield"]').click();cas.wait_for_function("document.querySelector('#event').textContent.includes('Storage hold')");assert_unknown(cas);assert raw(cas)==before
        capture(cas,"16-injected-quota-held")
        audit={"case":"injected-quota","before":{"rawSHA256":hashraw(raw(cas)),"writable":cas.evaluate("summitInspection.writable()"),"nativeRestored":cas.evaluate("qaOriginalSetRestored()")},"injectedAttempts":cas.evaluate("qaQuotaAttempts")}
        restorations.append(audit);assert audit["before"]=={"rawSHA256":hashraw(before),"writable":False,"nativeRestored":False} and audit["injectedAttempts"]==1
        assert cas.evaluate("qaQuotaRestore()") is True
        audit["after"]={"rawSHA256":hashraw(raw(cas)),"writable":cas.evaluate("summitInspection.writable()"),"nativeRestored":cas.evaluate("qaOriginalSetRestored()")}
        assert audit["after"]=={"rawSHA256":hashraw(before),"writable":False,"nativeRestored":True} and snap(cas) is None
        cas.reload();wait(cas);assert raw(cas)==before and cas.evaluate("summitInspection.writable()")
        audit["reload"]={"rawSHA256":hashraw(raw(cas)),"writable":cas.evaluate("summitInspection.writable()")}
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
        assert raw(held)==mounted and held.evaluate("summitInspection.writable()") and snap(held)["state"]["custody"]=="chuck"
        held.evaluate("""k=>{const s=Storage.prototype.setItem;window.qaClear={writes:0,events:[]};addEventListener('storage',e=>qaClear.events.push({key:e.key,trusted:e.isTrusted,local:e.storageArea===localStorage}));Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)qaClear.writes++;return s.call(this,x,v)}}""",key)
        other=clearctx.new_page();init(other,"clear-other");assert raw(other)==mounted and not other.evaluate("summitInspection.writable()")
        other.evaluate("localStorage.clear()")
        held.wait_for_function("!summitInspection.writable()&&summitInspection.snapshot()===null&&qaClear.events.some(e=>e.key===null&&e.trusted&&e.local)")
        assert_unknown(held);assert not held.evaluate("summitInspection.canExport()||summitInspection.canRepair()")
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
        assert raw(heldgl)==mounted and heldgl.evaluate("summitInspection.writable()&&qaCombined.writes===0")
        noise=heldgl.evaluate("qaCombined.events");step("actual untrusted local and trusted sessionStorage noise ignored",events=noise,writes=0)
        peer0=combo.new_page();init(peer0,"combined-peer");assert raw(peer0)==mounted and not peer0.evaluate("summitInspection.writable()")
        (out/"combined-prior-mounted.json").write_bytes(raw(heldgl).encode())
        heldgl.evaluate("""()=>{const gl=document.querySelector('#instrument').getContext('webgl2');window.qaCombinedLoss=gl.getExtension('WEBGL_lose_context');if(!qaCombinedLoss)throw Error('extension unavailable');qaCombinedLoss.loseContext()}""")
        heldgl.wait_for_function("!summitInspection.writable()&&document.querySelector('#instrument').getContext('webgl2').isContextLost()")
        assert snap(heldgl)["state"]["custody"]=="chuck" and raw(heldgl)==raw(peer0)==mounted and heldgl.locator("#instrument").is_visible()
        peer0.evaluate("localStorage.clear()")
        heldgl.wait_for_function("!summitInspection.writable()&&summitInspection.snapshot()===null&&document.querySelector('#instrument').getContext('webgl2').isContextLost()&&document.querySelector('#instrument').dataset.unrecoveredGraphics==='held'&&qaCombined.events.some(e=>e.key===null&&e.trusted&&e.local)")
        assert_unknown(heldgl,graphics_held=True)
        assert raw(heldgl) is None and raw(peer0) is None and heldgl.evaluate("qaCombined.writes===0")
        capture(heldgl,"16c-combined-clear-GL-lost-canvas-hidden")
        status_before={"lost":heldgl.evaluate("document.querySelector('#instrument').getContext('webgl2').isContextLost()"),"canvasVisible":heldgl.locator("#instrument").is_visible(),"raw":raw(heldgl),"writes":heldgl.evaluate("qaCombined.writes"),"writable":heldgl.evaluate("summitInspection.writable()")}
        assert status_before=={"lost":True,"canvasVisible":False,"raw":None,"writes":0,"writable":False}
        heldgl.evaluate("qaCombinedLoss.restoreContext()")
        heldgl.wait_for_function("!document.querySelector('#instrument').getContext('webgl2').isContextLost()&&document.querySelector('#instrument').dataset.unrecoveredGraphics==='clear'&&summitInspection.snapshot()===null",timeout=30000)
        assert_unknown(heldgl)
        status_restored={"lost":heldgl.evaluate("document.querySelector('#instrument').getContext('webgl2').isContextLost()"),"canvasVisible":heldgl.locator("#instrument").is_visible(),"raw":raw(heldgl),"writes":heldgl.evaluate("qaCombined.writes"),"writable":heldgl.evaluate("summitInspection.writable()")}
        assert status_restored=={"lost":False,"canvasVisible":True,"raw":None,"writes":0,"writable":False}
        capture(heldgl,"16d-combined-clear-neutral-restored")
        combined_events=heldgl.evaluate("qaCombined.events");assert any(e["trusted"] and e["key"] is None and e["local"] for e in combined_events)
        heldgl.reload();wait(heldgl);assert raw(heldgl) is None and heldgl.evaluate("summitInspection.writable()") and len(snap(heldgl)["journal"])==0 and snap(heldgl)["state"]["custody"]=="tray"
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
                    row[who]={"rawFile":filename if value is not None else None,"rawSHA256":hashraw(value) if value is not None else None,"rawBytes":len(value.encode()) if value is not None else None,"writable":page.evaluate("summitInspection.writable()"),"canExport":page.evaluate("summitInspection.canExport()"),"custody":state["state"]["custody"] if state else None,"authority":page.locator("#authority").inner_text(),"dialogOpen":page.evaluate("document.querySelector('#replacement-consent').open")}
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
            writer.wait_for_function("document.querySelector('#replacement-consent').open&&!summitInspection.writable()&&summitInspection.snapshot()===null")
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
        # Lose real WebGL immediately after an actual ordered transfer callback.
        # The already committed dry action is retained; animation cannot invent
        # durable state, and the restored renderer recovers the canonical body.
        mlctx=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);ml=mlctx.new_page();init(ml,"motion-loss")
        action(ml,"shield");action(ml,"drawer");loss_uid=metrics(ml)["couponUUID"]
        ml.evaluate("""()=>{const real=window.requestAnimationFrame,gl=document.querySelector('#instrument').getContext('webgl2');window.qaMotionLoss={count:0,ext:gl.getExtension('WEBGL_lose_context'),restore:()=>{window.requestAnimationFrame=real}};if(!qaMotionLoss.ext)throw Error('extension unavailable');window.requestAnimationFrame=function(cb){if(cb.name!=="orderedTick"||qaMotionLoss.count)return real.call(window,cb);return real.call(window,t=>{cb(t);qaMotionLoss.count++;qaMotionLoss.ext.loseContext()})}}""")
        ml.locator('[data-act="load"]').click()
        ml.wait_for_function("qaMotionLoss.count===1&&!summitInspection.writable()&&document.querySelector('#instrument').getContext('webgl2').isContextLost()")
        ml.evaluate("qaMotionLoss.restore()");loss_raw=raw(ml);assert snap(ml)["journal"][-1]["type"]=="load" and snap(ml)["state"]["custody"]=="chuck" and snap(ml)["state"]["physicalMaterialRevision"]==0
        (out/"motion-loss-prior.json").write_bytes(loss_raw.encode());ml.evaluate("qaMotionLoss.ext.restoreContext()");ml.wait_for_function("summitInspection.writable()",timeout=30000);wait(ml)
        assert raw(ml)==loss_raw and metrics(ml)["couponUUID"]==loss_uid and metrics(ml)["couponParent"]=="coupon" and math.dist(metrics(ml)["couponWorld"],[.054,.2874,.2565])<1e-9
        download(ml,"#export","motion-loss-restored.json");assert (out/"motion-loss-restored.json").read_text()==loss_raw;capture(ml,"16e-motion-loss-canonical");step("actual mid-transfer GL loss and exact saved body recovery",sha256=hashraw(loss_raw),uid=loss_uid)
        recover(ml);mlctx.close()
        # Bounded journal reserve: actual validated import of exact canonical
        # adversarial near-cap fixture, real release, refusal and safe return.
        capctx=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);cap=capctx.new_page();init(cap,"cap")
        capraw=(out/"node22-fixture-cap.json").read_text();assert capraw==(out/"node24-fixture-cap.json").read_text()
        upload(cap,"node22-fixture-cap.json",True);cap.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')");assert raw(cap)==capraw and len(snap(cap)["journal"])==118
        action(cap,"release");before=raw(cap);cap.locator('[data-act="hold"]').click();wait(cap);assert raw(cap)==before and "recovery reserve" in cap.locator("#event").inner_text()
        recover(cap);assert len(snap(cap)["journal"])==128;assert exact_fixture(cap,"capTerminal")==raw(cap)
        download(cap,"#export","cap-terminal-session.json");capture(cap,"17-terminal-cap");step("actual ordered recovery reserve at cap",events=128,sha256=hashraw(raw(cap)));capctx.close()
        # Explicit terminal new witness, no deletion before trusted consent.
        assert p.evaluate("summitInspection.canImport()");before=raw(p);p.locator("#new-btn").click();wait_consent(p);assert "Start new dry witness" in p.locator("#replacement-consent-title").inner_text();decide(p,False);assert raw(p)==before
        p.locator("#new-btn").click();wait_consent(p);assert "Start new dry witness" in p.locator("#replacement-consent-title").inner_text();decide(p,True);p.wait_for_function("document.querySelector('#event').textContent.includes('New dry witness started')");assert len(snap(p)["journal"])==0 and snap(p)["state"]["custody"]=="tray"
        download(p,"#export","newly-started-session.json");assert raw(p)==(out/"newly-started-session.json").read_text();step("actual terminal new witness explicit cancel and confirm")
        def alternate(name,color="dark"):
            c=browser.new_context(viewport={"width":1440,"height":1080},device_scale_factor=1,color_scheme=color,accept_downloads=True)
            page=c.new_page();init(page,name);base_ready(page);return c,page
        opctx,op=alternate("open");inputs(op,["tip-gap"],[1]);action(op,"tip");action(op,"land-lo");action(op,"run")
        rr=assert_report(snap(op)["state"],"open-example.json");assert rr["topology"]=="open-contact" and rr["contacts"][0]["status"]=="raised-tip" and all(x["currentA"]==0 for x in rr["rows"])
        exact_fixture(op,"open");download(op,"#export","open-session.json");capture(op,"21-open-report");step("actual exact original raised-tip open",report=rr);recover(op);opctx.close()
        misctx,mis=alternate("miss");action(mis,"miss");land(mis);action(mis,"run");rr=assert_report(snap(mis)["state"])
        assert rr["topology"]=="open-contact" and rr["contacts"][0]["status"]=="missed-pad" and all(x["currentA"]==0 for x in rr["rows"])
        exact_fixture(mis,"miss");download(mis,"#export","miss-session.json");capture(mis,"22-missed-pad-report");step("actual 55 micrometer offset distinct modeled open",report=rr);recover(mis);misctx.close()
        cmpctx,cmp=alternate("compliance","light");land(cmp);cmp.locator("#source-mode").press("ArrowDown");wait(cmp);assert snap(cmp)["state"]["sourceMode"]==1
        pose(cmp,"contacts");metric_capture(cmp,"contacts","23-contact-macro-light",True);action(cmp,"run");rr=assert_report(snap(cmp)["state"])
        assert rr["rows"][-1]["terminalV"]==.5 and rr["rows"][-1]["currentA"]==.0005 and rr["rows"][-1]["compliance"]
        exact_fixture(cmp,"compliance");download(cmp,"#export","compliance-session.json");capture(cmp,"24-compliance-report");graph_layout(cmp,"compliance-light","0.500","24-compliance-report",False);step("actual source current-limit compliance",report=rr);recover(cmp);cmpctx.close()
        typctx,typ=alternate("typed");land(typ);typ.locator("#source-mode").press("End");wait(typ);assert snap(typ)["state"]["sourceMode"]==2;action(typ,"run")
        rr=assert_report(snap(typ)["state"]);assert rr["provenance"]["upstream"]["deviceId"]=="09-03" and rr["provenance"]["upstream"]["revision"]==1
        exact_fixture(typ,"typed");download(typ,"#export","typed-session.json");capture(typ,"25-typed-request-report");recover(typ);download(typ,"#export-wave","typed-settled-volts.json")
        assert json.loads((out/"typed-settled-volts.json").read_text())==json.loads((Path(args.public)/"equipment/05-07/settled-volts.json").read_text());step("actual exact typed 09-03 requests and original settled volts handoff",upstream=rr["provenance"]["upstream"],rows=len(rr["rows"]));typctx.close()
        rotctx,rot=alternate("rotated")
        rot.locator("#scope").scroll_into_view_if_needed();before=len(snap(rot)["journal"]);pt=rot.evaluate("""()=>{const s=document.querySelector('#scope'),p=s.createSVGPoint();p.x=290;p.y=255;const v=p.matrixTransform(s.getScreenCTM());return [v.x,v.y]}""");rot.mouse.click(*pt);wait(rot)
        ev=snap(rot)["journal"][-1];assert len(snap(rot)["journal"])==before+1 and ev["type"]=="tip" and ev["payload"]["index"]==0 and abs(ev["payload"]["xM"]+.0005)<.00001 and abs(ev["payload"]["yM"])<.00001 and rot.evaluate("summitInspection.lastInput()")=="reticle";step("actual trusted reticle alignment",event=ev,point=pt)
        inputs(rot,["stage-x","stage-y","stage-angle"],[1,-2,5]);action(rot,"stage");rot.locator("#selected-tip").press("Home");assert rot.locator("#selected-tip").input_value()=="0";action(rot,"aim")
        rot.locator("#selected-tip").press("End");assert rot.locator("#selected-tip").input_value()=="1";action(rot,"aim");land(rot)
        g=metrics(rot);assert math.dist(g["tipWorld"][0],g["padWorld"][0])<1e-9 and math.dist(g["tipWorld"][1],g["padWorld"][1])<1e-9
        assert rot.locator('[data-act="stage"]').is_disabled() and rot.locator('[data-act="park"]').is_disabled()
        action(rot,"run");rr=assert_report(snap(rot)["state"]);assert rr["topology"]=="conducting" and rr["terminalOhm"]==1000 and [x["padId"] for x in rr["contacts"]]==["DUT-HI","DUT-LO"]
        download(rot,"#export","rotated-session.json");capture(rot,"26-rotated-report");step("actual rotated stage point alignment and seated stage lock",stage=rr["stage"],report=rr,tipWorld=g["tipWorld"],padWorld=g["padWorld"]);recover(rot);rotctx.close()

        # Bidirectional exact runtime proof: each actual independently
        # generated Node fixture is deliberately imported into a fresh
        # browser writer with real consent and exported from the UI, not
        # seeded into localStorage or read from a mocked state.
        for version in ("node22","node24"):
            crossctx=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True)
            crosspage=crossctx.new_page();init(crosspage,version+"-fixture-browser")
            fixture_name=version+"-fixture-mounted.json";fixture=(out/fixture_name).read_text();assert fixture==mounted
            assert raw(crosspage) is None and crosspage.evaluate("summitInspection.writable()")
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
    (out/"evidence.json").write_text(json.dumps(dict(events=events,screens=screens,errors=errors,requests=requests,dialogs=dialogs,decisions=decisions,peerConsent=peer_evidence,restorations=restorations,console=console,layout=layout,startup=startup,metricEvidence=metric_evidence,graphEvidence=graph_evidence),indent=2));server.shutdown()

