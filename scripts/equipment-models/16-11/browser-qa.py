"""16-11 raw standalone actual-browser QA. No real specimen, hardware or XR claim."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread,Lock
import argparse,json,math,hashlib,traceback,struct
from PIL import Image,ImageStat
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser();parser.add_argument("--chrome",required=True);parser.add_argument("--public",default="public");parser.add_argument("--out",required=True)
args=parser.parse_args();out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
lock=Lock();key="bts.instrument.16-11.current.v1"
def sha(b):return hashlib.sha256(b).hexdigest()
def hs(s):return sha(s.encode()) if s is not None else None
def save(name,obj):(out/name).write_text(json.dumps(obj,indent=2,ensure_ascii=True)+"\n")
def provenance(row):
    with lock,(out/"responses.jsonl").open("a",encoding="utf-8") as f:f.write(json.dumps(row,ensure_ascii=True)+"\n")
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
    def log_request(self,code="-",size="-"):provenance(dict(kind="http",url="http://"+str(self.headers.get("Host"))+self.path,method=self.command,status=int(code) if str(code).isdigit() else str(code)))
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(Path(args.public).resolve())));Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}";url=base+"/equipment-prototypes/16-11/current/"
events=[];screens=[];crops=[];errors=[];requests=[];console=[];dialogs=[];metric_rows=[];pointer_rows=[];motion_rows=[];raw_rows=[];file_rows=[];replacement_rows=[];context_rows=[];startup=[];peer_rows=[];layout_rows=[]
def step(title,**facts):
    events.append(dict(step=title,**facts));save("events.json",events);print(title,json.dumps(facts,ensure_ascii=True),flush=True)
def snap(p):return p.evaluate("handlingInspection.snapshot()")
def st(p):return snap(p)["state"]
def raw(p):return p.evaluate("(k)=>localStorage.getItem(k)",key)
def metrics(p):return p.evaluate("handlingInspection.metrics()")
def wait(p):p.wait_for_function("window.handlingInspection!==undefined&&!handlingInspection.busy()",timeout=30000)
def wait_message(p,m):p.wait_for_function("s=>document.querySelector('#event').textContent.includes(s)",arg=m,timeout=30000)
def capture(p,name,selector=None):
    f=out/(name+".png")
    if selector:p.locator(selector).screenshot(path=f,scale="css")
    else:p.screenshot(path=f,full_page=True)
    with Image.open(f) as im:
        std=ImageStat.Stat(im.convert("RGB")).stddev;row=dict(name=name,width=im.width,height=im.height,stddev=std,sha256=sha(f.read_bytes()));screens.append(row);save("screens.json",screens)
        assert im.width>250 and im.height>100 and max(std)>5,(name,im.size,std)
    return row
def init(p,label,ready=True):
    p.on("pageerror",lambda e:errors.append(str(e)));p.on("request",lambda r:requests.append(r.url))
    p.on("response",lambda r:provenance(dict(kind="browser-response",url=r.url,status=r.status,method=r.request.method,resourceType=r.request.resource_type,page=label)))
    p.on("requestfailed",lambda r:provenance(dict(kind="browser-requestfailed",url=r.url,failure=r.failure,resourceType=r.resource_type,page=label)))
    def log(msg):
        row=dict(kind="console",page=label,type=msg.type,text=msg.text,location=msg.location);console.append(row);provenance(row)
    p.on("console",log)
    def native(d):dialogs.append(d.message);errors.append("Unexpected native dialog: "+d.message);d.dismiss()
    p.on("dialog",native)
    p.goto(url,wait_until="domcontentloaded")
    if not ready:return
    try:
        wait(p);p.evaluate("document.fonts.ready");p.wait_for_function("(()=>{const i=document.querySelector('#source-layout');return i.complete&&i.naturalWidth>0})()")
        photo=p.locator("#source-layout").evaluate("i=>({width:i.naturalWidth,height:i.naturalHeight,src:i.getAttribute('src')})")
        startup.append(dict(label=label,ready=True,authority=p.locator("#authority").inner_text(),layout=photo));assert photo["src"].startswith("blob:")
    except Exception:
        startup.append(dict(label=label,ready=False,authority=p.locator("#authority").inner_text(timeout=2000)));p.screenshot(path=out/("startup-failed-"+label+".png"),full_page=True);(out/("startup-failed-"+label+".html")).write_text(p.content());raise
def pose(p,n):p.locator('[data-pose="'+n+'"]').click();wait(p)
def click(p,s):p.locator(s).click();wait(p)
def theme(p,v):
    if p.locator("html").get_attribute("data-theme")!=v:click(p,"#theme")
    assert p.locator("html").get_attribute("data-theme")==v
def download(p,selector,name):
    with p.expect_download(timeout=15000) as d:p.locator(selector).click()
    d.value.save_as(out/name);return d.value.suggested_filename
fixtures={r["name"]:r for r in json.loads((out/"node22-canonical.json").read_text())}
assert (out/"node22-canonical.json").read_bytes()==(out/"node24-canonical.json").read_bytes()
for n,r in fixtures.items():
    assert hs(r["raw"])==r["sha256"]
    (out/("fixture-"+n+".json")).write_bytes(r["raw"].encode())
def record(p,n,expected=None):
    v=raw(p);assert isinstance(v,str);assert snap(p)==json.loads(v)
    if expected:assert v==fixtures[expected]["raw"],n
    f="browser-"+n+".json";(out/f).write_bytes(v.encode());row=dict(name=n,raw=v,sha256=hs(v),file=f);raw_rows.append(row);save("browser-raw-rows.json",raw_rows);return v
def exact_export(p,n):
    v=record(p,n);assert download(p,"#export",n+"-export.json")=="handling-session.json" and (out/(n+"-export.json")).read_bytes()==v.encode()
def writes_observer(p):
    p.evaluate("""k=>{const original=Storage.prototype.setItem;window.qaWrites=0;window.qaAttempts=0;window.qaOriginal=original;Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k){qaAttempts++;const result=original.call(this,x,v);qaWrites++;return result}return original.call(this,x,v)}}""",key)
def writes(p):return p.evaluate("qaWrites")
def choose(p,selector,value):
    loc=p.locator(selector);options=loc.evaluate("s=>[...s.options].map(o=>o.value)");idx=options.index(value)
    if loc.input_value()!=value:
        loc.focus();p.keyboard.press("Home")
        for _ in range(idx):p.keyboard.press("ArrowDown")
    assert loc.input_value()==value
def fit_target(p,n,local):
    p.locator("#instrument").scroll_into_view_if_needed()
    q=p.evaluate("""([n,v])=>{const c=document.querySelector('#instrument'),point=handlingInspection.project(n,v),r=c.getBoundingClientRect(),[x,y]=point;return {point:point.slice(0,2),depth:point[2],canvas:{x:r.x,y:r.y,width:r.width,height:r.height},ndc:[2*(x-r.x)/r.width-1,1-2*(y-r.y)/r.height],inner:[innerWidth,innerHeight],owned:document.elementFromPoint(x,y)===c}}""",[n,local])
    assert q["owned"] and all(abs(v)<1 for v in q["ndc"]) and abs(q["depth"])<1 and all(0<v<q["inner"][i] for i,v in enumerate(q["point"])),q
    return q
def bodyid(g):return {k:(v["uuid"],v["parent"],v["rotation"]) for k,v in g["bodies"].items()}
def quatdiff(a,b):return min(math.dist(a,b),math.dist(a,[-x for x in b]))
def watch(p,hold=False):
    # Passive observation around actual ordered RAF callbacks; one deliberately
    # older timestamp and a low-rate overrun exercise source clamp/endpoint
    # code, not synthetic successes. The optional screenshot hold defers only
    # the next callback after a real drawn lift endpoint, never changes a pose.
    p.evaluate("""hold=>{const raf=window.requestAnimationFrame;window.qaMotion={frames:[],first:true,hold,held:false,resume:null,restore:()=>{window.requestAnimationFrame=raf;return window.requestAnimationFrame===raf}};window.requestAnimationFrame=function(cb){if(cb.name!=='orderedTick')return raf.call(window,cb);return raf.call(window,t=>{if(qaMotion.held&&qaMotion.resume===null){qaMotion.resume=()=>{qaMotion.held=false;raf.call(window,run)};return}run(t);function run(time){const before=handlingInspection.busy(),tx=qaMotion.first?-1:time+1000;qaMotion.first=false;cb(tx);const g=handlingInspection.metrics();if(before||handlingInspection.busy())qaMotion.frames.push({nativeTime:time,usedTime:tx,before,after:handlingInspection.busy(),bodies:g.bodies,wand:g.wand,source:g.sourceRoot,epochs:handlingInspection.frames()?.map(x=>x.label)});if(qaMotion.hold&&!qaMotion.held&&!qaMotion.resume&&handlingInspection.busy()&&handlingInspection.frames()?.at(-1)?.label==='lift above bench'){qaMotion.held=true}}})}}""",hold)
def check_motion(p,name,before,after,hold=False):
    r=p.evaluate("handlingInspection.receipt()");observed=p.evaluate("qaMotion.frames");assert p.evaluate("qaMotion.restore()") is True
    assert r and len(r["frames"])>=6 and observed and observed[0]["usedTime"]==-1
    assert bodyid(before)==bodyid(after) and before["sourceRoot"]==after["sourceRoot"] and before["wand"]["uuid"]==after["wand"]["uuid"]
    n="Pose_"+r["id"].replace("-","_");assert n in before["bodies"];other=next(x for x in before["bodies"] if x!=n);uid=before["bodies"][n]["uuid"];rot=before["bodies"][n]["rotation"]
    at=0;records=[]
    for i,f in enumerate(r["frames"][1:],1):
        j=next((k for k in range(at,len(observed)) if observed[k]["epochs"] and len(observed[k]["epochs"])>=i+1 and observed[k]["epochs"][i]==f["label"] and math.dist(observed[k]["bodies"][n]["position"],f["wafer"])<1e-8 and math.dist(observed[k]["wand"]["position"],f["wand"])<1e-8),None);assert j is not None,(name,i,f,observed)
        records.append(dict(label=f["label"],observedIndex=j,wafer=f["wafer"],wand=f["wand"],sourceBody=f["uuid"]));at=j+1
    for x in observed:
        assert x["source"]==before["sourceRoot"] and x["bodies"][n]["uuid"]==uid and x["bodies"][other]==before["bodies"][other] and x["wand"]["uuid"]==before["wand"]["uuid"] and quatdiff(x["bodies"][n]["rotation"],rot)<1e-9
    assert any(x["after"] and abs(x["bodies"][n]["position"][1]-.12)<1e-9 for x in observed)
    assert math.dist(r["frames"][-1]["wafer"],after["bodies"][n]["position"])<1e-9 and math.dist(r["frames"][-1]["wand"],after["wand"]["position"])<1e-9
    for a,b in zip(r["frames"],r["frames"][1:]):
        if math.dist(a["wafer"],b["wafer"])>1e-6:
            assert any(math.dist(x["bodies"][n]["position"],a["wafer"])>1e-7 and math.dist(x["bodies"][n]["position"],b["wafer"])>1e-7 and abs(math.dist(a["wafer"],x["bodies"][n]["position"])+math.dist(x["bodies"][n]["position"],b["wafer"])-math.dist(a["wafer"],b["wafer"]))<1e-8 for x in observed),(name,a,b)
    f="motion-"+name+".json";save(f,dict(receipt=r,observer=observed,matchedEndpoints=records,hold=hold));motion_rows.append(dict(name=name,file=f,endpoints=len(r["frames"]),observed=len(observed),sameBody=uid,heldLiftScreenshot=hold));save("motions.json",motion_rows)
def source_click(p,name,action,changed,local=None,target=None,motion=False,hold=False,screen=None):
    q=fit_target(p,target or name,local or [0,0,0]);prior=raw(p);s0=snap(p);g0=metrics(p);w0=writes(p)
    if motion:watch(p,hold)
    p.evaluate("""()=>{const c=document.querySelector('#instrument');window.qaPtr=[];for(const type of ['pointerdown','pointerup'])c.addEventListener(type,e=>qaPtr.push({type:e.type,trusted:e.isTrusted,target:e.target===c,owned:document.elementFromPoint(e.clientX,e.clientY)===c,pointerType:e.pointerType,point:[e.clientX,e.clientY]}),{capture:true,once:true})}""")
    p.mouse.click(*q["point"])
    if hold:
        p.wait_for_function("qaMotion.held&&typeof qaMotion.resume==='function'",timeout=30000)
        assert p.evaluate("handlingInspection.busy()&&handlingInspection.frames().at(-1).label==='lift above bench'")
        capture(p,screen,"#instrument");p.evaluate("qaMotion.resume()")
    wait(p);after=raw(p);s1=snap(p);g1=metrics(p);ptr=p.evaluate("qaPtr");hit=p.evaluate("handlingInspection.lastHit()")
    facts=dict(name=name,hit=hit,target=q,pointer=ptr,beforeSHA=hs(prior),afterSHA=hs(after),writesBefore=w0,writesAfter=writes(p),journalBefore=len(s0["journal"]),journalAfter=len(s1["journal"]));pointer_rows.append(facts);save("pointers.json",pointer_rows)
    assert hit["node"]==name and hit["source"]==name and hit["action"]==action,(name,facts)
    assert [x["type"] for x in ptr]==["pointerdown","pointerup"] and all(x["trusted"] and x["target"] and x["owned"] and x["pointerType"]=="mouse" and math.dist(x["point"],q["point"])<=math.sqrt(2) for x in ptr)
    assert len(s1["journal"])==len(s0["journal"])+int(changed) and (prior!=after)==changed and writes(p)==w0+int(changed)
    assert bodyid(g0)==bodyid(g1) and g0["sourceRoot"]==g1["sourceRoot"] and g0["wand"]["uuid"]==g1["wand"]["uuid"]
    if motion:check_motion(p,name+"-"+str(len(pointer_rows)),g0,g1,hold)
    step("actual source "+name,**facts)
def refused(p,selector,needle,name):
    prior=raw(p);w=writes(p);q=snap(p);click(p,selector);wait_message(p,needle);assert raw(p)==prior and writes(p)==w and snap(p)==q;step("actual refused "+name,sha=hs(prior),writes=0,event=p.locator("#event").inner_text())
def viewport(p,name):
    q=p.evaluate("()=>{const r=document.documentElement,b=document.body;return {clientWidth:r.clientWidth,scrollWidth:r.scrollWidth,bodyScroll:b.scrollWidth,scrollX,innerWidth,visualWidth:visualViewport.width,theme:r.dataset.theme,fonts:document.fonts.status,tableStyle:getComputedStyle(document.querySelector('.wafer-table th')).textTransform}}")
    layout_rows.append(dict(name=name,**q));capture(p,name);assert q["clientWidth"]==q["scrollWidth"] and q["bodyScroll"]<=q["clientWidth"] and q["scrollX"]==0 and q["fonts"]=="loaded" and q["tableStyle"]=="none";step("actual viewport "+name,layout=q)
def native_tables(p,name):
    for sel,expected in [(".wafer-table",["Specimen","Diameter × thickness (mm)","Datum (deg)","Current site"]),(".custody-table",["Site","Nominal opening (mm)","Occupant"])]:
        q=p.locator(sel).evaluate("e=>({headers:[...e.querySelectorAll('th')].map(t=>({text:t.textContent,case:getComputedStyle(t).textTransform,w:t.getBoundingClientRect().width,h:t.getBoundingClientRect().height,font:getComputedStyle(t).fontSize})),rect:{width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height},text:e.innerText})")
        assert [v["text"] for v in q["headers"]]==expected and all(v["case"]=="none" and float(v["font"][:-2])>=11 and v["w"]>0 and v["h"]>0 for v in q["headers"])
        if sel==".wafer-table":assert "100 × 0.525" in q["text"] and "150 × 0.675" in q["text"]
        f=name+sel+"-native.png";p.locator(sel).screenshot(path=out/f,scale="css");crops.append(dict(name=f,sha256=sha((out/f).read_bytes()),receipt=q));save("crops.json",crops)
    step("actual native tables "+name)
def source_corners():
    b=(Path(args.public)/"equipment/16-11/handling-station.glb").read_bytes();j=json.loads(b[20:20+struct.unpack_from("<I",b,12)[0]]);v=[]
    for n in j["nodes"]:
        if "mesh" not in n:continue
        for p in j["meshes"][n["mesh"]]["primitives"]:
            a=j["accessors"][p["attributes"]["POSITION"]];lo,hi=a["min"],a["max"]
            for x in (lo[0],hi[0]):
                for y in (lo[1],hi[1]):
                    for z in (lo[2],hi[2]):v.append([n["name"],[x,y,z]])
    return v
POSES={"overall":([.64,.64,.74],[0,.04,0]),"front":([0,.09,.85],[0,.09,0]),"rear":([0,.09,-.85],[0,.09,0]),"side":([.85,.09,0],[0,.09,0]),"plan":([0,.85,.00001],[0,0,0]),"installation":([-.64,.64,.74],[0,.04,0])}
WIDTHS={"cassetteA":.225,"cassetteB":.27,"tray":.23,"tool":.23,"carrier":.24}
def norm(v):q=math.sqrt(sum(x*x for x in v));return [x/q for x in v]
def cross(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
def metric(p,n,name):
    canvas=p.locator("#instrument");old=p.viewport_size;style=canvas.get_attribute("style");width=WIDTHS.get(n,.92);scale=1600/width
    try:
        p.set_viewport_size({"width":1840,"height":1500});p.evaluate("window.scrollTo(0,0)");canvas.evaluate("c=>{c.style.cssText='position:fixed;left:120px;top:80px;width:1600px;height:1340px;margin:0;padding:0;border:0;z-index:2147483000;box-sizing:border-box'}")
        p.wait_for_function("(()=>{const c=document.querySelector('#instrument'),r=c.getBoundingClientRect(),g=c.getContext('webgl2');return r.width===1600&&r.height===1340&&c.width===1600&&c.height===1340&&g.drawingBufferWidth===1600&&g.drawingBufferHeight===1340})()",timeout=15000)
        rect=canvas.evaluate("""c=>{const r=c.getBoundingClientRect(),g=c.getContext('webgl2'),s=getComputedStyle(c),xs=[r.left+.5,r.left+r.width/2,r.right-.5],ys=[r.top+.5,r.top+r.height/2,r.bottom-.5];return {x:r.x,y:r.y,width:r.width,height:r.height,bufferWidth:g.drawingBufferWidth,bufferHeight:g.drawingBufferHeight,canvasWidth:c.width,canvasHeight:c.height,dpr:devicePixelRatio,scrollX,scrollY,border:[s.borderLeftWidth,s.borderTopWidth,s.borderRightWidth,s.borderBottomWidth],padding:[s.paddingLeft,s.paddingTop,s.paddingRight,s.paddingBottom],ownership:xs.flatMap(x=>ys.map(y=>document.elementFromPoint(x,y)===c))}}""")
        g=metrics(p);assert g["camera"]["pose"]==n and g["camera"]["width"]==width and g["camera"]["zoom"]==1
        pts=p.evaluate("a=>a.map(v=>handlingInspection.project('Original_BTS_HANDLING_Mk_I_source',v))",[[0,0,0],[1,0,0],[0,1,0],[0,0,1]])
        vec=[[pts[i][k]-pts[0][k] for k in (0,1)] for i in (1,2,3)];xy=[math.sqrt(sum(v[k]**2 for v in vec)) for k in (0,1)]
        facts=dict(name=n,screen=name,rect=rect,widthM=width,scale=scale,projectedBasis=pts,projectedPixelsPerUnitXY=xy,camera=g["camera"])
        if n in POSES:
            corners=source_corners();values=p.evaluate("a=>a.map(([n,v])=>handlingInspection.project(n,v))",corners);facts["sourceCorners"]=len(values);facts["sourceBounds"]=[min(v[0] for v in values),min(v[1] for v in values),max(v[0] for v in values),max(v[1] for v in values)]
            pos,target=POSES[n];forward=norm([target[i]-pos[i] for i in range(3)]);right=norm(cross(forward,[0,1,0]));up=cross(right,forward);facts["expectedDelta"]=[[scale*right[i],-scale*up[i]] for i in range(3)]
            if n in ("plan","front"):
                dims=[]
                for body,diam,th in [("W100_01",.1,.000525),("W150_01",.15,.000675)]:
                    axis=[[-.5,0,0],[.5,0,0]] if n=="plan" else [[0,-.5,0],[0,.5,0]];coords=p.evaluate("([n,a])=>a.map(v=>handlingInspection.project(n,v))",[body,axis]);pixels=math.dist(coords[0][:2],coords[1][:2]);expected=(diam if n=="plan" else th)*scale;dims.append(dict(body=body,kind="projected nominal diameter" if n=="plan" else "projected nominal thickness (not physical or pixel-resolved thickness)",axis=axis,coordinates=coords,pixels=pixels,expected=expected));assert abs(pixels-expected)<.002
                facts["sourceWaferProjectedDimensions"]=dims
        else:
            points=p.evaluate("a=>a.map(n=>handlingInspection.project(n))",["Authored_tick_left","Authored_tick_right"]);facts["ticks"]=points;facts["tickPixels"]=math.dist(points[0][:2],points[1][:2])
        metric_rows.append(facts);facts["png"]=capture(p,name,"#instrument");save("metric.json",metric_rows)
        assert rect["x"]==120 and rect["y"]==80 and rect["width"]==rect["bufferWidth"]==rect["canvasWidth"]==1600 and rect["height"]==rect["bufferHeight"]==rect["canvasHeight"]==1340 and rect["dpr"]==1 and rect["scrollX"]==rect["scrollY"]==0 and all(rect["ownership"]) and len(rect["ownership"])==9 and rect["border"]==rect["padding"]==["0px"]*4
        assert facts["png"]["width"]==1600 and facts["png"]["height"]==1340 and all(abs(v-scale)<.002 for v in xy)
        if n in POSES:
            x0,y0,x1,y1=facts["sourceBounds"];assert facts["sourceCorners"]==len(source_corners()) and 121<x0<x1<1719 and 81<y0<y1<1419;assert all(abs(vec[i][k]-facts["expectedDelta"][i][k])<.002 for i in range(3) for k in range(2))
        else:
            assert abs(facts["tickPixels"]-.02*scale)<.002 and g["scaleVisible"]
            im=Image.open(out/(name+".png")).convert("RGB");q=p.evaluate("a=>a.map(v=>handlingInspection.project('Authored_label_20 mm',v))",[[-.025,.006,0],[.025,.006,0],[-.025,-.006,0],[.025,-.006,0]]);q=[[v[0]-rect["x"],v[1]-rect["y"]] for v in q];tl,tr,bl,br=q;bounds=[min(x[0] for x in q),min(x[1] for x in q),max(x[0] for x in q),max(x[1] for x in q)];pw,ph=max(1,round(math.dist(tl,tr))),max(1,round(math.dist(tl,bl)))
            affine=((tr[0]-tl[0])/pw,(bl[0]-tl[0])/ph,tl[0],(tr[1]-tl[1])/pw,(bl[1]-tl[1])/ph,tl[1]);crop=im.transform((pw,ph),Image.Transform.AFFINE,affine,resample=Image.Resampling.BILINEAR);file=name+"-SI-label.png";crop.save(out/file)
            bright=lambda v:v[0]>=175 and v[1]>=150 and v[2]>=115;dark=lambda v:max(v)<=80
            ink=[(x,y) for y in range(6,ph-6) for x in range(6,pw-6) if bright(crop.getpixel((x,y)))];gh=max(y for x,y in ink)-min(y for x,y in ink)+1 if ink else 0;dk=sum(dark(crop.getpixel((x,y))) for y in range(6,ph-6) for x in range(6,pw-6))/max(1,(pw-12)*(ph-12));facts["label"]={"bounds":bounds,"quad":q,"crop":file,"sha256":sha((out/file).read_bytes()),"glyphHeight":gh,"darkFraction":dk};crops.append(dict(name=file,sha256=facts["label"]["sha256"],receipt=facts["label"]));save("crops.json",crops);assert 1<bounds[0]<bounds[2]<1599 and 1<bounds[1]<bounds[3]<1339 and gh>=14 and dk>=.4
            samples=[]
            for i in range(9):
                v=p.evaluate("a=>handlingInspection.project('Authored_20mm_bar',a)",[-.008+i*.002,0,.00016]);pt=[v[0]-rect["x"],v[1]-rect["y"]];a,b=map(round,pt);px=[im.getpixel((x,y)) for x in range(a-1,a+2) for y in range(b-1,b+2)];samples.append(dict(xy=pt,pixels=px,bright=sum(bright(z) for z in px)))
            facts["barSamples"]=samples;assert all(x["bright"]>=3 for x in samples)
            if n in ("cassetteA","cassetteB"):
                for idx in range(1,4):
                    k=n[-1]+f"0{idx}";pos=p.evaluate("([n,a])=>a.map(v=>handlingInspection.project(n,v))",["Authored_label_"+k,[[-.013,.0045,0],[.013,.0045,0],[-.013,-.0045,0],[.013,-.0045,0]]]);q2=[[v[0]-rect["x"],v[1]-rect["y"]] for v in pos];a,b,c,d=q2;bx=[min(x[0] for x in q2),min(x[1] for x in q2),max(x[0] for x in q2),max(x[1] for x in q2)];w2,h2=round(math.dist(a,b)),round(math.dist(a,c));assert 1<bx[0]<bx[2]<1599 and 1<bx[1]<bx[3]<1339 and w2>40 and h2>25
                    af=((b[0]-a[0])/w2,(c[0]-a[0])/h2,a[0],(b[1]-a[1])/w2,(c[1]-a[1])/h2,a[1]);tile=im.transform((w2,h2),Image.Transform.AFFINE,af,resample=Image.Resampling.BILINEAR);f=name+"-label-"+k+".png";tile.save(out/f);ok=[(x,y) for y in range(6,h2-6) for x in range(6,w2-6) if bright(tile.getpixel((x,y)))];height=max(y for x,y in ok)-min(y for x,y in ok)+1 if ok else 0;dark_ratio=sum(dark(tile.getpixel((x,y))) for y in range(6,h2-6) for x in range(6,w2-6))/max(1,(w2-12)*(h2-12));receipt=dict(name=f,sha256=sha((out/f).read_bytes()),label=k,bounds=bx,glyphHeight=height,darkFraction=dark_ratio);crops.append(receipt);save("crops.json",crops);assert height>=14 and dark_ratio>=.4,receipt
        step("actual metric "+name,metric=facts)
    finally:
        canvas.evaluate("(c,old)=>old===null?c.removeAttribute('style'):c.setAttribute('style',old)",style);p.set_viewport_size(old);wait(p);assert canvas.get_attribute("style")==style
def wait_consent(p):
    p.locator("#replacement-consent").wait_for(state="visible",timeout=30000);assert p.evaluate("document.querySelector('#replacement-consent').open&&document.activeElement===document.querySelector('#replacement-cancel')")
def decide(p,v):
    wait_consent(p)
    if v=="escape":p.keyboard.press("Escape")
    elif v=="keyboard":p.locator("#replacement-confirm").focus();p.keyboard.press("Space")
    elif v is True:p.locator("#replacement-confirm").click()
    elif v is False:p.locator("#replacement-cancel").click()
    else:raise AssertionError(v)
    p.locator("#replacement-consent").wait_for(state="hidden",timeout=30000)
def upload(p,fixture,repair=False,answer=None):
    path=(out/fixture).resolve();b=path.read_bytes();prior=raw(p) if not repair else None;w0=writes(p)
    p.evaluate("""([k,id])=>{window.qaFiles=[];for(const type of ['input','change'])document.addEventListener(type,function listener(e){if(e.target.id!==id)return;document.removeEventListener(type,listener,true);const files=[...(e.target.files??[])],s=localStorage.getItem(k),row={type,trusted:e.isTrusted,target:e.target.id,codes:s===null?null:Array.from({length:s.length},(_,i)=>s.charCodeAt(i)),writes:qaWrites,files:files.map(f=>({name:f.name,size:f.size,type:f.type,sha256:null,error:null}))};qaFiles.push(row);files.forEach((f,i)=>f.arrayBuffer().then(x=>crypto.subtle.digest('SHA-256',x)).then(x=>row.files[i].sha256=Array.from(new Uint8Array(x),v=>v.toString(16).padStart(2,'0')).join(''),err=>row.files[i].error=String(err)))},true)}""",[key,"repair-file" if repair else "import-file"])
    with p.expect_file_chooser(timeout=15000) as chooser:p.locator("#repair-btn" if repair else "#import-btn").click()
    chooser.value.set_files(str(path))
    p.wait_for_function("qaFiles.length===2&&qaFiles.every(x=>x.files.every(f=>f.sha256||f.error))",timeout=15000)
    records=p.evaluate("qaFiles");want=dict(name=path.name,size=len(b),type="application/json",sha256=sha(b),error=None);r=dict(name=fixture,repair=repair,events=records,fileSHA=sha(b),bytes=len(b));file_rows.append(r);save("native-files.json",file_rows)
    assert [x["type"] for x in records]==["input","change"] and all(x["trusted"] and x["target"]==("repair-file" if repair else "import-file") and x["writes"]==w0 and x["files"]==[want] for x in records),r
    if not repair:assert all(x["codes"]==(None if prior is None else [ord(v) for v in prior]) for x in records)
    if answer is not None:decide(p,answer)
def probe(p):return p.evaluate("k=>navigator.locks.request(k,{ifAvailable:true,mode:'exclusive'},l=>!!l)",key)
def wait_lease_free(p):p.wait_for_function("async k=>!(await navigator.locks.query()).held.some(l=>l.name===k)",arg=key)
def unknown(p,corrupt=False,held=False):
    assert snap(p) is None and not p.evaluate("handlingInspection.writable()") and p.evaluate("handlingInspection.canExport()")==corrupt
    assert p.evaluate("handlingInspection.project('Pose_W100_01')===null&&handlingInspection.project('Vacuum_wand')===null&&handlingInspection.lastHit()===null&&handlingInspection.lastInput()===null&&handlingInspection.receipt()===null&&handlingInspection.frames()===null&&handlingInspection.report()===null")
    g=metrics(p);assert not g["known"] and g["sourceRoot"] is None and g["bodies"] is None and g["wand"] is None and g["selected"] is None and not g["scaleVisible"]
    assert "Unknown" in p.locator("#selection").inner_text() and "Unknown" in p.locator("#held").inner_text() and "No durable" in p.locator("#outcome").inner_text()
    assert p.locator("#wafer-rows tr").count()==p.locator("#site-rows tr").count()==p.locator("#transfers tr").count()==0 and p.locator("#journal li").count()==0
    assert p.evaluate("()=>[...document.querySelectorAll('[data-select],[data-dest],#transfer-from,#park,#import-btn,#new-btn,#export-custody')].every(e=>e.disabled)")
    assert p.locator("#instrument").is_visible()!=held and p.locator("#graphics-held").is_visible()==held
def check_record(p,n):
    r=fixtures[n]["raw"];assert raw(p)==r and snap(p)==json.loads(r);g=metrics(p);assert g["known"] and g["bodies"] and g["wand"]["visible"]
    for w in st(p)["wafers"]:
        b=g["bodies"][w["node"]];site=next(x for x in fixtures[n]["report"]["slots"] if x["slotId"]==w["siteId"]);assert math.dist(b["position"],[x/1000 for x in site["sampleCenterMm"]])<1e-9 and b["visible"]
        angle=w["orientationDeg"]*math.pi/180;assert quatdiff(b["rotation"],[0,math.sin(angle/2),0,math.cos(angle/2)])<1e-9
    held=next((w for w in st(p)["wafers"] if w["siteId"]=="wand"),None)
    if held:
        center=[-.002,.0125,.064];assert math.dist(g["wand"]["position"],[center[0],center[1]+held["thicknessMm"]/2000+.0015,center[2]+.054])<1e-9
    else:assert math.dist(g["wand"]["position"],[-.002,.014,.118])<1e-9
    return r
def watch_replace(p,expected):
    p.evaluate("""([k,expected])=>{const raf=window.requestAnimationFrame,set=Storage.prototype.setItem,event=document.querySelector('#event'),button=document.querySelector('#replacement-confirm');const q={orderedRequests:0,orderedCallbacks:0,writes:0,confirm:null,immediate:null};window.qaReplace=q;q.read=()=>{const raw=localStorage.getItem(k);return {codes:raw===null?null:Array.from({length:raw.length},(_,i)=>raw.charCodeAt(i)),snapshot:handlingInspection.snapshot(),metrics:handlingInspection.metrics(),busy:handlingInspection.busy(),writable:handlingInspection.writable(),focus:document.activeElement===event,actualLost:document.querySelector('#instrument').getContext('webgl2').isContextLost(),at:performance.now()}};q.before=q.read();window.requestAnimationFrame=function(cb){if(cb.name!=='orderedTick')return raf.call(window,cb);q.orderedRequests++;return raf.call(window,t=>{q.orderedCallbacks++;cb(t)})};Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)q.writes++;return set.call(this,x,v)};button.addEventListener('click',e=>{q.confirm={trusted:e.isTrusted,target:e.target===button,detail:e.detail,open:document.querySelector('#replacement-consent').open}},{capture:true,once:true});const observer=new MutationObserver(()=>{if(q.immediate===null&&event.textContent.includes(expected))q.immediate=q.read()});observer.observe(event,{childList:true,characterData:true,subtree:true});q.finish=()=>new Promise(resolve=>raf.call(window,t=>{const observed=q.read();observed.rafTime=t;observer.disconnect();window.requestAnimationFrame=raf;Storage.prototype.setItem=set;resolve({before:q.before,immediate:q.immediate,observed,confirm:q.confirm,writes:q.writes,orderedRequests:q.orderedRequests,orderedCallbacks:q.orderedCallbacks,restored:window.requestAnimationFrame===raf&&Storage.prototype.setItem===set})}))}""",[key,expected])
def replacement_receipt(p,name,prior,expected,keyboard=False,damaged=False):
    p.wait_for_function("qaReplace.immediate!==null",timeout=30000);row=p.evaluate("qaReplace.finish()");row["case"]=name
    for phase in ("before","immediate","observed"):
        q=row[phase];codes=q.pop("codes");data=None if codes is None else b"".join(c.to_bytes(2,"little") for c in codes);isdam=damaged and phase=="before";b=data if isdam or data is None else data.decode("utf-16le","surrogatepass").encode("utf-8");fname=name+"-"+phase+(".utf16le.bin" if isdam else ".json")
        if b is not None:(out/fname).write_bytes(b)
        q.update(rawFile=fname if b is not None else None,rawSHA=sha(b) if b is not None else None,rawBytes=len(b) if b is not None else None)
    replacement_rows.append(row);save("replacements.json",replacement_rows)
    a,b,c=row["before"],row["immediate"],row["observed"];assert row["confirm"]["trusted"] and row["confirm"]["target"] and row["confirm"]["open"] and (row["confirm"]["detail"]==0 if keyboard else row["confirm"]["detail"]>=1)
    assert row["orderedRequests"]==row["orderedCallbacks"]==0 and row["writes"]==1 and row["restored"]
    assert not a["busy"] and not a["actualLost"] and b["at"]<c["at"] and math.isfinite(c["rafTime"])
    assert (a["rawFile"] is None if prior is None else (out/a["rawFile"]).read_bytes()==prior) and (out/b["rawFile"]).read_bytes()==(out/c["rawFile"]).read_bytes()==expected.encode()
    assert b["snapshot"]==c["snapshot"]==json.loads(expected) and b["metrics"]["bodies"]==c["metrics"]["bodies"] and b["metrics"]["wand"]==c["metrics"]["wand"] and all(not x["busy"] and x["writable"] and x["focus"] and not x["actualLost"] for x in (b,c))
    assert b["metrics"]["sourceTriangles"]==5176 and b["metrics"]["sourceRoot"]
    if damaged:assert a["snapshot"] is None and a["metrics"]["sourceRoot"] is None and not a["writable"]
    else:assert a["metrics"]["sourceRoot"]==b["metrics"]["sourceRoot"] and all(a["metrics"]["bodies"][n]["uuid"]==v["uuid"] for n,v in b["metrics"]["bodies"].items()) and a["metrics"]["wand"]["uuid"]==b["metrics"]["wand"]["uuid"] and a["writable"]
    step("actual canonical replacement "+name,receipt=row)
def real_loss(p):
    p.evaluate("()=>{window.qaGLEvents=[];const c=document.querySelector('#instrument');for(const type of ['webglcontextlost','webglcontextrestored'])c.addEventListener(type,e=>qaGLEvents.push({type,trusted:e.isTrusted,lost:c.getContext('webgl2').isContextLost()}));window.qaLoss=c.getContext('webgl2').getExtension('WEBGL_lose_context');qaLoss.loseContext()}")
    p.wait_for_function("!handlingInspection.writable()&&document.querySelector('#instrument').getContext('webgl2').isContextLost()")
def restore(p,known=True):
    p.evaluate("qaLoss.restoreContext()")
    p.wait_for_function("!document.querySelector('#instrument').getContext('webgl2').isContextLost()&&document.querySelector('#instrument').dataset.unrecoveredGraphics==='clear'"+("&&handlingInspection.writable()" if known else "&&handlingInspection.snapshot()===null"),timeout=30000)
    ev=p.evaluate("qaGLEvents");assert ev==[dict(type="webglcontextlost",trusted=True,lost=True),dict(type="webglcontextrestored",trusted=True,lost=False)],ev
    return ev
try:
    with sync_playwright() as pw:
        flags=["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"];browser=pw.chromium.launch(executable_path=args.chrome,headless=False,args=flags);bcdp=browser.new_browser_cdp_session();step("actual browser and flags",version=browser.version,flags=flags,headless=False)
        ctx=browser.new_context(viewport={"width":1440,"height":1080},device_scale_factor=1,color_scheme="dark",accept_downloads=True)
        p=ctx.new_page();init(p,"primary");writes_observer(p)
        g=metrics(p);assert p.evaluate("handlingInspection.writable()") and raw(p) is None and g["sourceTriangles"]==5176 and len(g["bodies"])==2 and g["sourceRoot"] and "WebGL 2" in g["webgl"] and "SwiftShader" in g["renderer"]
        assert snap(p)==json.loads(fixtures["initial"]["raw"]) and p.locator("#verification tr").count()==11 and p.locator("#references li").count()==3;step("actual original fixture startup",gpu=bcdp.send("SystemInfo.getInfo")["gpu"],metrics=g);viewport(p,"01-overview-dark")
        for n in ("overall","front","rear","side","plan","installation"):pose(p,n);metric(p,n,"02-metric-"+n)
        for n in ("cassetteA","cassetteB","tray","tool","carrier"):pose(p,n);metric(p,n,"03-macro-"+n+"-dark")
        theme(p,"light");viewport(p,"04-overview-light")
        for n in ("cassetteA","cassetteB","tray","tool","carrier"):pose(p,n);metric(p,n,"05-macro-"+n+"-light")
        native_tables(p,"desktop-light");theme(p,"dark");native_tables(p,"desktop-dark")
        p.set_viewport_size({"width":390,"height":844});pose(p,"overall");viewport(p,"06-mobile-dark");native_tables(p,"mobile-dark");theme(p,"light");viewport(p,"07-mobile-light");native_tables(p,"mobile-light");p.set_viewport_size({"width":1440,"height":1080});theme(p,"dark")
        # Actual source base at its center must hit the visible current wafer,
        # not penetrate it; source exposed outer edge is tested after transfer.
        pose(p,"tray");source_click(p,"W100_01",["select","W100-01"],False,target="Staging_100_base");assert "different known wafer" in p.locator("#event").inner_text()
        pose(p,"cassetteA");source_click(p,"Slot_A02_handle",["transfer","cassette-100-A02"],True,motion=True,hold=True,screen="08-actual-lift");record(p,"a02","a02");check_record(p,"a02");capture(p,"09-A02-seated")
        source_click(p,"Slot_A03_handle",["transfer","cassette-100-A03"],True,motion=True);record(p,"a03");capture(p,"10-A03-seated")
        source_click(p,"Slot_A01_handle",["transfer","cassette-100-A01"],True,motion=True);record(p,"a01")
        pose(p,"tray");source_click(p,"Staging_100_base",["transfer","staging-100"],True,motion=True);record(p,"staging");capture(p,"11-staging-restored")
        pose(p,"carrier");source_click(p,"Carrier_75_tab",["transfer","small-carrier"],False);assert "25 mm wider" in p.locator("#event").inner_text();capture(p,"12-undersize-refusal")
        pose(p,"plan");source_click(p,"W150_01",["select","W150-01"],True);record(p,"choose150")
        pose(p,"cassetteB");source_click(p,"Slot_B02_handle",["transfer","cassette-150-B02"],True,motion=True);record(p,"b02-source");capture(p,"13-B02-seated")
        source_click(p,"Slot_B03_handle",["transfer","cassette-150-B03"],True,motion=True);record(p,"b03-source")
        source_click(p,"Slot_B01_handle",["transfer","cassette-150-B01"],True,motion=True);record(p,"b01-source")
        pose(p,"tool");source_click(p,"Wand_click",["transfer","wand"],True,motion=True);record(p,"held150-source");capture(p,"14-150-held")
        pose(p,"plan");source_click(p,"W100_01",["select","W100-01"],True);record(p,"selected100-other-held")
        pose(p,"cassetteA");source_click(p,"Slot_A02_handle",["transfer","cassette-100-A02"],False);assert "already holds W150-01" in p.locator("#event").inner_text();capture(p,"15-one-wand-refusal")
        pose(p,"tool");source_click(p,"Wand_click",["transfer","wand"],False);assert "already occupied by W150-01" in p.locator("#event").inner_text()
        refused(p,'[data-dest="staging-100"]',"already occupies","same site");choose(p,"#from-site","cassette-100-A03");choose(p,"#to-site","staging-100");refused(p,"#transfer-from","source is empty","empty source")
        prior=raw(p);old=metrics(p);watch(p);click(p,"#park");check_motion(p,"park150",old,metrics(p));assert st(p)["selectedId"]=="W100-01" and st(p)["wafers"][1]["siteId"]=="cassette-150-B01" and raw(p)!=prior;record(p,"park150-source")
        pose(p,"tool");source_click(p,"Wand_click",["transfer","wand"],True,motion=True);record(p,"held100-source");capture(p,"16-100-held")
        assert p.locator("#import-btn").is_disabled() and p.locator("#new-btn").is_disabled();step("actual held state cannot replace",sha=hs(raw(p)))
        pose(p,"cassetteA");source_click(p,"Slot_A02_handle",["transfer","cassette-100-A02"],True,motion=True);record(p,"park100-source");exact_export(p,"parked-export")
        assert download(p,"#export-custody","current-typed-report.json")=="handling-synthetic-custody.json" and json.loads((out/"current-typed-report.json").read_bytes())==p.evaluate("handlingInspection.report()")
        assert download(p,"#export-archive","immutable-original-report.json")=="handling-immutable-example-custody.json" and (out/"immutable-original-report.json").read_bytes()==(Path(args.public)/"equipment/16-11/example-custody.json").read_bytes();step("actual current exact typed custody and immutable archival rejection separate")
        # Exact native file bytes/trust + explicit cancellation, keyboard and
        # same-body canonical adoption. No invented operation animation.
        prior=raw(p);w=writes(p);upload(p,"fixture-held100.json",answer=False);assert raw(p)==prior and writes(p)==w;upload(p,"fixture-held100.json",answer="escape");assert raw(p)==prior and writes(p)==w;step("actual file consent cancel and Escape preserve raw")
        upload(p,"fixture-held100.json");watch_replace(p,"Session restored");decide(p,"keyboard");wait_message(p,"Session restored");replacement_receipt(p,"keyboard-held",prior.encode(),fixtures["held100"]["raw"],keyboard=True);check_record(p,"held100");record(p,"native-held100","held100");capture(p,"17-import-held")
        assert p.locator("#new-btn").is_disabled();watch(p);g0=metrics(p);click(p,"#park");check_motion(p,"park100-import",g0,metrics(p));record(p,"native-park100")
        # Reserve boundary real UI refusal and park; imported held record was
        # created from exact independently matching 127-event journal.
        upload(p,"fixture-reserve.json");watch_replace(p,"Session restored");prior=raw(p);decide(p,True);wait_message(p,"Session restored");replacement_receipt(p,"reserve-held",prior.encode(),fixtures["reserve"]["raw"]);check_record(p,"reserve")
        selected=st(p)["selectedId"];other="W150-01" if selected=="W100-01" else "W100-01";refused(p,'[data-select="'+other+'"]',"reserve","terminal reserve")
        watch(p);g0=metrics(p);click(p,"#park");check_motion(p,"reserve-park",g0,metrics(p));check_record(p,"recovered");record(p,"reserve-recovered","recovered");capture(p,"18-cap-recovered");step("actual cap 128 terminal recovery exact",revision=st(p)["ledgerRevision"],events=len(snap(p)["journal"]))
        prior=raw(p);p.locator("#new-btn").click();wait_consent(p);watch_replace(p,"New dry handling record");decide(p,True);wait_message(p,"New dry handling record");replacement_receipt(p,"new-parked",prior.encode(),fixtures["initial"]["raw"]);check_record(p,"initial");record(p,"native-new","initial");capture(p,"19-new-record")
        # Sequential file read stale tokens, exact raw and one trusted action.
        upload(p,"fixture-a02.json",answer=True);wait_message(p,"Session restored");check_record(p,"a02")
        p.evaluate("""()=>{const orig=File.prototype.text;File.prototype.text=function(){const f=this;return new Promise((resolve,reject)=>{window.qaReleaseFile=()=>{File.prototype.text=orig;orig.call(f).then(resolve,reject)}})}}""")
        upload(p,"fixture-b02.json");p.wait_for_function("typeof window.qaReleaseFile==='function'");click(p,'[data-select="W150-01"]');changed=raw(p);q=writes(p);p.evaluate("qaReleaseFile()");wait_message(p,"Import refused");assert raw(p)==changed and writes(p)==q and not p.locator("#replacement-consent").is_visible();record(p,"stale-async-file");step("actual stale asynchronous file read denied",sha=hs(changed),writes=0)
        # Exact reload permits known source state; browser runtime replay rows
        # retained independent of screenshots.
        prior=raw(p);p.reload();wait(p);assert raw(p)==prior and snap(p)==json.loads(prior);writes_observer(p);record(p,"reload-known");step("actual fresh reload exact canonical")
        # Synthetic context events cannot revoke the old lease; actual native
        # loss releases it and exact restoration reacquires it.
        before=raw(p);uid=metrics(p)["sourceRoot"];synth=p.evaluate("""()=>{const c=document.querySelector('#instrument'),gl=c.getContext('webgl2'),a=[];for(const type of ['webglcontextrestored','webglcontextlost','webglcontextrestored']){const e=new WebGLContextEvent(type,{cancelable:true});a.push({type,trusted:e.isTrusted,dispatch:c.dispatchEvent(e),lost:gl.isContextLost(),writable:handlingInspection.writable()})}return a}""");assert all(not x["trusted"] and x["dispatch"] and not x["lost"] and x["writable"] for x in synth) and raw(p)==before
        peer=ctx.new_page();init(peer,"old-lease-peer");assert not peer.evaluate("handlingInspection.writable()") and not probe(peer)
        real_loss(p);wait_lease_free(peer);assert probe(peer) and not p.locator("#instrument").is_visible();ev=restore(p);assert not probe(peer) and raw(p)==before and metrics(p)["sourceRoot"]==uid;peer.close();context_rows.append(dict(case="synthetic-and-native",synthetic=synth,native=ev,rawSHA=hs(before),sourceUUID=uid,writes=writes(p)));capture(p,"20-context-restored");step("actual synthetic event guard and true native lease recovery",receipt=context_rows[-1]);ctx.close()
        # Exact damaged code-unit forensic export; deliberate canonical repair.
        fc=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);bad=fc.new_page();init(bad,"forensic")
        codes=bad.evaluate("(k)=>{const s='not JSON '+String.fromCharCode(0xd800,0,0xdc00,13,10);localStorage.setItem(k,s);return Array.from({length:s.length},(_,i)=>s.charCodeAt(i))}",key);bad.reload();wait(bad);writes_observer(bad);unknown(bad,True);assert bad.evaluate("handlingInspection.canRepair()");capture(bad,"21-damaged")
        damaged_bytes=b"".join(c.to_bytes(2,"little") for c in codes);assert download(bad,"#export","damaged.utf16le.bin")=="handling-damaged.utf16le.bin" and (out/"damaged.utf16le.bin").read_bytes()==damaged_bytes
        tampered=json.loads(fixtures["held100"]["raw"]);tampered["state"]["wafers"][0]["orientationDeg"]=0;(out/"tampered.json").write_text(json.dumps(tampered,separators=(",",":")))
        upload(bad,"tampered.json",True);wait_message(bad,"Repair refused");assert writes(bad)==0
        upload(bad,"fixture-held100.json",True,False);assert writes(bad)==0
        upload(bad,"fixture-held100.json",True);watch_replace(bad,"Damaged record repaired");decide(bad,True);wait_message(bad,"Damaged record repaired");replacement_receipt(bad,"repair-held",damaged_bytes,fixtures["held100"]["raw"],damaged=True);check_record(bad,"held100");record(bad,"repair-held","held100");capture(bad,"22-repair");fc.close()
        # Startup denied access and active CAS read/quotas must preserve exact
        # previous raw, show no synthetic fallback, and release authority.
        denctx=browser.new_context(viewport={"width":1100,"height":900});denctx.add_init_script("""(()=>{if(location.origin!==ORIGIN)return;const key=KEY,g=Storage.prototype.getItem,s=Storage.prototype.setItem;if(!sessionStorage.getItem('qa-seeded')){s.call(localStorage,key,PRIOR);sessionStorage.setItem('qa-seeded','yes')}if(sessionStorage.getItem('qa-release'))return;window.qaDenied={read:()=>g.call(localStorage,key),writes:0};Storage.prototype.getItem=function(k){if(this===localStorage&&k===key)throw new DOMException('Injected read denial','SecurityError');return g.call(this,k)};Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===key)qaDenied.writes++;return s.call(this,k,v)}})()""".replace("ORIGIN",json.dumps(base)).replace("KEY",json.dumps(key)).replace("PRIOR",json.dumps(fixtures["held100"]["raw"])))
        den=denctx.new_page();init(den,"denied");unknown(den);assert not den.evaluate("handlingInspection.canRepair()") and den.evaluate("qaDenied.read()")==fixtures["held100"]["raw"] and den.evaluate("qaDenied.writes===0");capture(den,"23-initial-denied");den.evaluate("sessionStorage.setItem('qa-release','yes')");den.reload();wait(den);check_record(den,"held100");record(den,"denied-fresh","held100");step("actual denied initial read unknown and exact fresh reload");denctx.close()
        casctx=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);cas=casctx.new_page();init(cas,"cas");writes_observer(cas);upload(cas,"fixture-held100.json",answer=True);wait_message(cas,"Session restored");prior=check_record(cas,"held100")
        cas.evaluate("""k=>{const g=Storage.prototype.getItem,s=Storage.prototype.setItem;window.qaPrior=()=>g.call(localStorage,k);window.qaCASWrites=0;window.qaRestore=()=>{Storage.prototype.getItem=g;Storage.prototype.setItem=s;return Storage.prototype.getItem===g&&Storage.prototype.setItem===s};Storage.prototype.getItem=function(x){if(this===localStorage&&x===k)throw new DOMException('Injected CAS denial','SecurityError');return g.call(this,x)};Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)qaCASWrites++;return s.call(this,x,v)}}""",key)
        click(cas,"#park");unknown(cas);assert cas.evaluate("qaPrior()")==prior and cas.evaluate("qaCASWrites===0");assert cas.evaluate("qaRestore()") is True and raw(cas)==prior;capture(cas,"24-active-denied");cas.reload();wait(cas);check_record(cas,"held100");record(cas,"cas-fresh","held100");writes_observer(cas)
        cas.evaluate("""k=>{const s=Storage.prototype.setItem;window.qaQuota=0;window.qaRestoreSet=()=>{Storage.prototype.setItem=s;return Storage.prototype.setItem===s};Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k){qaQuota++;throw new DOMException('Injected quota','QuotaExceededError')}return s.call(this,x,v)}}""",key)
        click(cas,"#park");unknown(cas);assert raw(cas)==prior and cas.evaluate("qaQuota===1") and cas.evaluate("qaRestoreSet()") is True;capture(cas,"25-quota");cas.reload();wait(cas);check_record(cas,"held100");record(cas,"quota-fresh","held100");step("actual active CAS denial and quota preserve prior bytes and exact native restorers");casctx.close()
        # Native peer clear with actual context loss and trusted localStorage
        # event. Unrelated session storage and synthetic events cannot revoke.
        combo=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);held_page=combo.new_page();init(held_page,"clear-writer");writes_observer(held_page);upload(held_page,"fixture-held100.json",answer=True);wait_message(held_page,"Session restored");prior=check_record(held_page,"held100");peer0=combo.new_page();init(peer0,"clear-peer");w0=writes(held_page)
        held_page.evaluate("""()=>{window.qaCombinedEvents=[];addEventListener('storage',e=>qaCombinedEvents.push({key:e.key,trusted:e.isTrusted,local:e.storageArea===localStorage,session:e.storageArea===sessionStorage}))}""")
        held_page.evaluate("k=>dispatchEvent(new StorageEvent('storage',{key:k,storageArea:localStorage}))",key);check_record(held_page,"held100")
        held_page.evaluate("""()=>{const f=document.createElement('iframe');f.srcdoc='<html></html>';f.id='qa-frame';document.body.append(f)}""");held_page.wait_for_function("document.querySelector('#qa-frame').contentDocument.readyState==='complete'");held_page.evaluate("k=>document.querySelector('#qa-frame').contentWindow.sessionStorage.setItem(k,'noise')",key);held_page.wait_for_function("qaCombinedEvents.some(e=>e.trusted&&e.session&&!e.local)");check_record(held_page,"held100");step("actual unrelated sessionStorage and synthetic local event inert",observed=held_page.evaluate("qaCombinedEvents"))
        real_loss(held_page);wait_lease_free(peer0);assert probe(peer0);peer0.evaluate("localStorage.clear()");held_page.wait_for_function("handlingInspection.snapshot()===null&&document.querySelector('#instrument').dataset.unrecoveredGraphics==='held'&&qaCombinedEvents.some(e=>e.key===null&&e.trusted&&e.local)");unknown(held_page,held=True);assert raw(held_page) is None and raw(peer0) is None and writes(held_page)==w0
        capture(held_page,"26-combined-clear-held");ev=restore(held_page,False);unknown(held_page);assert raw(held_page) is None and writes(held_page)==w0;capture(held_page,"27-combined-neutral");context_rows.append(dict(case="clear-during-loss",priorSHA=hs(prior),events=held_page.evaluate("qaCombinedEvents"),native=ev,writes=0))
        held_page.reload();wait(held_page);assert raw(held_page) is None and held_page.evaluate("handlingInspection.writable()");writes_observer(held_page);upload(held_page,"fixture-held100.json",answer=True);wait_message(held_page,"Session restored");check_record(held_page,"held100");record(held_page,"clear-explicit-reload","held100");step("actual peer clear while lost and explicit fresh record",receipt=context_rows[-1]);combo.close()
        # Nonblocking station-owned consent: real peer write and readback,
        # observed refusal/unknown before trusted affirmative; no own writes.
        peerctx=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);writer=peerctx.new_page();init(writer,"consent-writer");writes_observer(writer);upload(writer,"fixture-a02.json",answer=True);wait_message(writer,"Session restored");prior=check_record(writer,"a02");peerp=peerctx.new_page();init(peerp,"consent-peer")
        def observe(label):
            row={"phase":label}
            for who,page in (("writer",writer),("peer",peerp)):
                try:
                    v=raw(page);f="consent-"+label+"-"+who+".json"
                    if v is not None:(out/f).write_bytes(v.encode())
                    q=snap(page);row[who]={"rawFile":f if v is not None else None,"rawSHA":hs(v),"rawBytes":len(v.encode()) if v is not None else None,"writable":page.evaluate("handlingInspection.writable()"),"canExport":page.evaluate("handlingInspection.canExport()"),"selected":q["state"]["selectedId"] if q else None,"dialog":page.evaluate("document.querySelector('#replacement-consent').open")}
                except Exception as e:row[who]={"observationError":str(e)}
            peer_rows.append(row);save("peer.json",peer_rows);return row
        try:
            bef=observe("before");assert raw(writer)==raw(peerp)==prior and bef["writer"]["writable"] and not bef["peer"]["writable"];upload(writer,"fixture-park150.json");wait_consent(writer);w0=writes(writer)
            altered=fixtures["held150"]["raw"];echo=peerp.evaluate("([k,v])=>{localStorage.setItem(k,v);return localStorage.getItem(k)}",[key,altered]);(out/"consent-immediate-peer-echo.json").write_bytes(echo.encode());row=observe("peer-write-readback");assert echo==altered and row["peer"]["rawSHA"]==hs(altered)
            writer.wait_for_function("document.querySelector('#replacement-consent').open&&!handlingInspection.writable()&&handlingInspection.snapshot()===null");seen=observe("writer-observed-before-affirmative");assert seen["writer"]["rawSHA"]==seen["peer"]["rawSHA"]==hs(altered) and not seen["writer"]["canExport"];capture(writer,"28-peer-before")
            writer.evaluate("""()=>{window.qaAffirm=null;document.querySelector('#replacement-confirm').addEventListener('click',e=>qaAffirm={trusted:e.isTrusted,target:e.target.id,open:document.querySelector('#replacement-consent').open},{capture:true,once:true})}""");writer.locator("#replacement-confirm").click();writer.locator("#replacement-consent").wait_for(state="hidden");unknown(writer);assert writer.evaluate("qaAffirm")=={"trusted":True,"target":"replacement-confirm","open":True} and raw(writer)==raw(peerp)==altered and writes(writer)==w0;observe("after-refusal");capture(writer,"29-peer-after");step("actual peer drift before real affirmative, no own mutation",sha=hs(altered),writes=0)
        finally:observe("terminal-or-failure")
        peerctx.close()
        # Hold actual trusted peer notification during genuine native context
        # loss. A live public getter must observe exact raw itself before
        # restore, neutralize all current identity and not copy peer bytes.
        driftctx=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);drifter=driftctx.new_page();drifter.add_init_script("""(()=>{window.qaHeld=[];window.addEventListener('storage',e=>{if(e.isTrusted&&e.key==='bts.instrument.16-11.current.v1'&&e.storageArea===localStorage){qaHeld.push({trusted:e.isTrusted,old:e.oldValue,new:e.newValue});e.stopImmediatePropagation()}},true)})()""")
        init(drifter,"gl-drift-writer");writes_observer(drifter);upload(drifter,"fixture-held100.json",answer=True);wait_message(drifter,"Session restored");prior=check_record(drifter,"held100");peerD=driftctx.new_page();init(peerD,"gl-drift-peer");w0=writes(drifter)
        real_loss(drifter);wait_lease_free(peerD);assert probe(peerD)
        altered=fixtures["park150"]["raw"];echo=peerD.evaluate("([k,v])=>{localStorage.setItem(k,v);return localStorage.getItem(k)}",[key,altered]);drifter.wait_for_function("qaHeld.length===1");assert echo==altered and raw(drifter)==raw(peerD)==altered and drifter.evaluate("qaHeld[0]")=={"trusted":True,"old":prior,"new":altered};(out/"gl-drift-peer-exact.json").write_bytes(echo.encode())
        before_obs=drifter.evaluate("""()=>{const c=document.querySelector('#instrument'),before={lost:c.getContext('webgl2').isContextLost(),label:document.querySelector('#held').textContent};const metrics=handlingInspection.metrics();return {before,metrics,snapshot:handlingInspection.snapshot(),receipt:handlingInspection.receipt(),frames:handlingInspection.frames(),report:handlingInspection.report(),hit:handlingInspection.lastHit(),input:handlingInspection.lastInput(),project:handlingInspection.project('Vacuum_wand'),canExport:handlingInspection.canExport(),canImport:handlingInspection.canImport(),canRepair:handlingInspection.canRepair(),writable:handlingInspection.writable(),busy:handlingInspection.busy(),corrupt:handlingInspection.corrupt(),after:{lost:c.getContext('webgl2').isContextLost(),graphics:c.dataset.unrecoveredGraphics,label:document.querySelector('#held').textContent,sourceLabel:document.querySelector('#source-hit').textContent,event:document.querySelector('#event').textContent,writes:qaWrites}}}""");save("gl-drift-before-restore.json",before_obs)
        assert before_obs["before"]=={"lost":True,"label":"W100-01"} and before_obs["after"]=={"lost":True,"graphics":"held","label":"Unknown saved state","sourceLabel":"No recovered source selection","event":"Current saved state unavailable; no recovered custody. Reload required.","writes":w0}
        assert all(before_obs[x] is None for x in ("snapshot","receipt","frames","report","hit","input","project")) and not any(before_obs[x] for x in ("canExport","canImport","canRepair","writable","busy","corrupt")) and before_obs["metrics"]["sourceRoot"] is None and before_obs["metrics"]["bodies"] is None and before_obs["metrics"]["wand"] is None
        unknown(drifter,held=True);assert raw(drifter)==raw(peerD)==altered and writes(drifter)==w0 and probe(peerD);capture(drifter,"30-GL-drift-held")
        ev=restore(drifter,False);unknown(drifter);assert raw(drifter)==raw(peerD)==altered and writes(drifter)==w0 and probe(peerD);capture(drifter,"31-GL-drift-neutral")
        drifter.reload();wait(drifter);check_record(drifter,"park150");record(drifter,"gl-drift-fresh","park150");capture(drifter,"32-GL-drift-fresh");context_rows.append(dict(case="held-notification",priorSHA=hs(prior),peerSHA=hs(echo),native=ev,unknownBeforeRestore=before_obs,writes=0,freshSHA=hs(raw(drifter))));step("actual peer drift detected before restoration even with notification held",receipt=context_rows[-1]);driftctx.close()
        # Actual verified executable source request exactly once; a second
        # poisoned response would be denied, first-poison page remains inert.
        goodctx=browser.new_context(viewport={"width":1100,"height":900});good=goodctx.new_page();calls=[];exact_solver=(Path(args.public)/"equipment/16-11/handling.mjs").read_bytes();solver_url=url+"handling.mjs"
        def poison_second(route):
            calls.append(route.request.url)
            if len(calls)==1:route.fulfill(status=200,content_type="text/javascript",body=exact_solver)
            else:route.fulfill(status=200,content_type="text/javascript",body=b"throw Error('Unexpected second response');")
        good.route(solver_url,poison_second);init(good,"verified-source-once");writes_observer(good);click(good,'[data-dest="cassette-100-A02"]');check_record(good,"a02");record(good,"verified-blob","a02");assert calls==[solver_url];goodctx.close()
        poisonctx=browser.new_context(viewport={"width":1100,"height":900});poison=poisonctx.new_page();poison_calls=[]
        def poison_first(route):
            poison_calls.append(route.request.url);route.fulfill(status=200,content_type="text/javascript",body=b"throw Error('Unverified poison');")
        poison.route(solver_url,poison_first);init(poison,"poison-first",False);poison.wait_for_function("document.querySelector('#authority').textContent.includes('Source digest mismatch')",timeout=30000)
        assert poison_calls==[solver_url] and poison.evaluate("window.handlingInspection===undefined") and raw(poison) is None and poison.locator("#park").is_disabled() and not poison.locator("#instrument").is_visible();capture(poison,"33-poison-first");step("actual exact verified Blob original, first poison failclosed",verifiedSourceSHA=sha(exact_solver),goodCalls=calls,poisonCalls=poison_calls,poisonRaw=None);poisonctx.close()
        assert not errors and not dialogs and all(x.startswith(base) or x.startswith("blob:"+base) or x.startswith("data:") for x in requests),(errors,dialogs,requests)
        # No fake physical claim; all source/canonical action evidence retained.
        result=dict(passQA=True,scope="Raw standalone dry authored virtual geometry; no main/deployment/native/XR/physical clearance/vacuum/contact/handling or actual hardware.",events=len(events),screens=len(screens),crops=len(crops),metrics=len(metric_rows),pointers=len(pointer_rows),motions=len(motion_rows),nativeFiles=len(file_rows),replacements=len(replacement_rows),rawRows=len(raw_rows),errors=errors,dialogs=dialogs,consoleTypes=sorted(set(x["type"] for x in console)),consoleCount=len(console),browser=browser.version,flags=flags)
        assert (len(events),len(screens),len(crops),len(metric_rows),len(pointer_rows),len(motion_rows),len(file_rows),len(replacement_rows),len(raw_rows))==(63,46,30,16,16,13,15,4,27),result
        save("summary.json",result);print("PASS",json.dumps(result),flush=True);browser.close()
except BaseException as exc:
    save("failure.json",dict(error=str(exc),traceback=traceback.format_exc(),events=len(events),screens=len(screens),pointers=len(pointer_rows),motions=len(motion_rows),rawRows=len(raw_rows)));raise
finally:
    for name,data in [("events.json",events),("screens.json",screens),("crops.json",crops),("metric.json",metric_rows),("pointers.json",pointer_rows),("motions.json",motion_rows),("native-files.json",file_rows),("replacements.json",replacement_rows),("browser-raw-rows.json",raw_rows),("context.json",context_rows),("startup.json",startup),("peer.json",peer_rows),("layout.json",layout_rows),("console.json",console),("requests.json",requests),("errors.json",errors),("dialogs.json",dialogs)]:save(name,data)
    server.shutdown()
