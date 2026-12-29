"""09-06 exact-source dry waveform generator actual headful evidence (prospective until CI)."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread,Lock
import argparse,json,math,hashlib,traceback,struct
from PIL import Image,ImageStat
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser();parser.add_argument("--chrome",required=True);parser.add_argument("--public",default="public");parser.add_argument("--out",required=True)
args=parser.parse_args();out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
lock=Lock()
def provenance(row):
    with lock,(out/"responses.jsonl").open("a",encoding="utf-8") as f:f.write(json.dumps(row,ensure_ascii=False)+"\n")
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
    def log_request(self,code="-",size="-"):provenance(dict(kind="http",url="http://"+str(self.headers.get("Host"))+self.path,method=self.command,status=int(code) if str(code).isdigit() else str(code)))
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(Path(args.public).resolve())));Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}";url=base+"/equipment-prototypes/09-06/current/";key="bts.instrument.09-06.current.v1"
events=[];screens=[];errors=[];requests=[];console=[];dialogs=[];decisions=[];startup=[];layout=[];metric_evidence=[];chart_evidence=[];replacement_evidence=[];context_evidence=[];peer_evidence=[];module_evidence=[];raw_restorations=[]
def sha(b):return hashlib.sha256(b).hexdigest()
def hs(s):return sha(s.encode()) if s is not None else None
def step(title,**facts):events.append(dict(step=title,**facts));print(title,json.dumps(facts,ensure_ascii=True),flush=True)
def snap(p):return p.evaluate("generatorInspection.snapshot()")
def st(p):return snap(p)["state"]
def raw(p):return p.evaluate("(k)=>localStorage.getItem(k)",key)
def metrics(p):return p.evaluate("generatorInspection.metrics()")
def wait(p):p.wait_for_function("window.generatorInspection!==undefined&&!generatorInspection.busy()",timeout=30000)
def capture(p,name,selector=None):
    f=out/(name+".png")
    if selector:p.locator(selector).screenshot(path=f,scale="css")
    else:p.screenshot(path=f,full_page=True)
    with Image.open(f) as im:
        rgb=im.convert("RGB");std=ImageStat.Stat(rgb).stddev;screens.append(dict(name=name,width=rgb.width,height=rgb.height,stddev=std,sha256=sha(f.read_bytes())))
        assert rgb.width>300 and rgb.height>100 and max(std)>5,(name,rgb.size,std)
def init(p,label):
    p.on("pageerror",lambda e:errors.append(str(e)));p.on("request",lambda r:requests.append(r.url))
    p.on("response",lambda r:provenance(dict(kind="browser-response",url=r.url,status=r.status,method=r.request.method,resourceType=r.request.resource_type,page=p.url)))
    p.on("requestfailed",lambda r:provenance(dict(kind="browser-requestfailed",url=r.url,failure=r.failure,resourceType=r.resource_type,page=p.url)))
    def log(msg):
        row=dict(kind="console",page=label,type=msg.type,text=msg.text,location=msg.location);console.append(row);provenance(row)
    p.on("console",log)
    def native(d):dialogs.append(d.message);errors.append("Unexpected native dialog: "+d.message);d.dismiss()
    p.on("dialog",native)
    try:
        p.goto(url,wait_until="domcontentloaded");wait(p);p.evaluate("document.fonts.ready");p.locator(".source-photo img").scroll_into_view_if_needed();p.wait_for_function("(()=>{const i=document.querySelector('.source-photo img');return i.complete&&i.naturalWidth>0})()")
        photo=p.locator(".source-photo img").evaluate("i=>({width:i.naturalWidth,height:i.naturalHeight,src:i.getAttribute('src')})");p.locator(".source-plates img").last.scroll_into_view_if_needed();p.wait_for_function("[...document.querySelectorAll('.source-plates img')].every(i=>i.complete&&i.naturalWidth>0)");p.evaluate("window.scrollTo(0,0)")
        startup.append(dict(label=label,ready=True,authority=p.locator("#authority").inner_text(),photo=photo,allRenders=p.locator(".source-plates img").count()))
    except Exception:
        startup.append(dict(label=label,ready=False,authority=p.locator("#authority").inner_text(timeout=2000)));p.screenshot(path=out/("startup-failed-"+label+".png"),full_page=True);(out/("startup-failed-"+label+".html")).write_text(p.content());raise
def pose(p,n):p.locator('[data-pose="'+n+'"]').click();wait(p)
def action(p,n):p.locator('[data-act="'+n+'"]').click();wait(p)
def choose(p,selector,value):
    loc=p.locator(selector);assert loc.is_enabled();wanted=str(value)
    options=loc.evaluate("s=>[...s.options].map(o=>o.value)");idx=options.index(wanted)
    # Native trusted keyboard input, not select_option's synthetic change.
    if loc.input_value()!=wanted:
        loc.focus();p.keyboard.press("Home");wait(p)
        for _ in range(idx):p.keyboard.press("ArrowDown");wait(p)
        assert loc.input_value()==wanted,(selector,wanted,loc.input_value(),options)
def download(p,selector,name):
    with p.expect_download() as d:p.locator(selector).click()
    d.value.save_as(out/name);return d.value.suggested_filename
def export(p,name):download(p,"#export",name);assert (out/name).read_bytes()==(raw(p) or json.dumps(snap(p),separators=(",",":"))).encode()
def fit_target(p,name,local):
    p.locator("#instrument").scroll_into_view_if_needed()
    q=p.evaluate("""([n,v])=>{const c=document.querySelector('#instrument'),point=generatorInspection.project(n,v),r=c.getBoundingClientRect(),[x,y]=point;return {point,canvas:{x:r.x,y:r.y,width:r.width,height:r.height},ndc:[2*(x-r.x)/r.width-1,1-2*(y-r.y)/r.height],inner:[innerWidth,innerHeight],owned:document.elementFromPoint(x,y)===c}}""",[name,local])
    assert q["owned"] and all(abs(v)<1 for v in q["ndc"]) and all(0<v<q["inner"][i] for i,v in enumerate(q["point"])),q;return q
def watch(p,control):
    p.evaluate("""n=>{const raf=window.requestAnimationFrame;window.qaMotion={frames:[],first:true,restore:()=>{window.requestAnimationFrame=raf}};window.requestAnimationFrame=function(cb){if(cb.name!=='orderedTick')return raf.call(window,cb);return raf.call(window,t=>{const before=generatorInspection.busy(),tx=qaMotion.first?-1:t;qaMotion.first=false;cb(tx);const g=generatorInspection.metrics();if(before||generatorInspection.busy())qaMotion.frames.push({time:tx,before,after:generatorInspection.busy(),body:g.sourceBodyUUID,control:g.controls[n]})})}}""",control)
def quatdiff(a,b):return min(math.dist(a,b),math.dist(a,[-x for x in b]))
def viewport(p,name,screen):
    q=p.evaluate("()=>{const r=document.documentElement,b=document.body;return {clientWidth:r.clientWidth,scrollWidth:r.scrollWidth,bodyScroll:b.scrollWidth,scrollX,innerWidth,visualWidth:visualViewport.width}}");layout.append(dict(name=name,**q));capture(p,screen);assert q["clientWidth"]==q["scrollWidth"] and q["bodyScroll"]<=q["clientWidth"] and q["scrollX"]==0;step("strict viewport "+name,layout=q)
def source_corners():
    b=(Path(args.public)/"equipment/09-06/33622a.glb").read_bytes();j=json.loads(b[20:20+struct.unpack_from("<I",b,12)[0]]);v=[]
    for n in j["nodes"]:
        if "mesh" not in n:continue
        for p in j["meshes"][n["mesh"]]["primitives"]:
            a=j["accessors"][p["attributes"]["POSITION"]];lo,hi=a["min"],a["max"]
            for x in (lo[0],hi[0]):
                for y in (lo[1],hi[1]):
                    for z in (lo[2],hi[2]):v.append([n["name"],[x,y,z]])
    return v
POSES={"overall":([.35,.24,.42],[0,.052,0]),"front":([0,.052,.55],[0,.052,0]),"rear":([0,.052,-.55],[0,.052,0]),"side":([.55,.052,0],[0,.052,0]),"installation":([-.35,.24,.42],[0,.052,0])}
def norm(v):q=math.sqrt(sum(x*x for x in v));return [x/q for x in v]
def cross(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
def preview(p):
    return p.evaluate("()=>{const x=generatorInspection.preview();return x?.ok?{ok:true,source:x.result.source,dtS:x.result.dtS,channels:x.result.channels.map(c=>({id:c.id,parameterSnapshot:c.parameterSnapshot,metrics:c.metrics,points:c.samples.length}))}:{ok:false,code:x?.code,message:x?.message}}")
def set_control(p,target,field,value):
    sel='[data-channel="'+target+'"][data-field="'+field+'"]';loc=p.locator(sel);wanted="null" if value is None else str(value)
    if loc.evaluate("e=>e.tagName")=="SELECT":
        # One trusted native keyboard selection from the closed control.
        # No synthetic change and no fallback sequence of intermediate writes.
        if loc.input_value()!=wanted:
            loc.focus();p.keyboard.press(wanted[0] if field=="function" else "End" if value is None else "Home");wait(p)
    elif loc.input_value()!=wanted:
        loc.click();p.keyboard.press("ControlOrMeta+A");p.keyboard.type(wanted);p.keyboard.press("Tab");wait(p)
    assert loc.input_value()==wanted,(target,field,wanted,loc.input_value())
def source_click(p,name,action_name,changed,local=None,target_node=None,motion=None):
    q=fit_target(p,target_node or name,local or [0,0,0]);before=raw(p);s0=snap(p);g0=metrics(p)
    if motion:watch(p,name)
    p.evaluate("""()=>{const c=document.querySelector('#instrument');window.qaPtr=[];for(const type of ['pointerdown','pointerup'])c.addEventListener(type,e=>qaPtr.push({type:e.type,trusted:e.isTrusted,target:e.target===c,owned:document.elementFromPoint(e.clientX,e.clientY)===c,pointerType:e.pointerType,point:[e.clientX,e.clientY]}),{capture:true,once:true})}""")
    p.mouse.click(*q["point"]);wait(p);after=raw(p);s1=snap(p);g1=metrics(p);ptr=p.evaluate("qaPtr");hit=p.evaluate("generatorInspection.lastHit()")
    facts=dict(name=name,source=hit,target=q,pointer=ptr,beforeSHA=hs(before),afterSHA=hs(after),journalBefore=len(s0["journal"]),journalAfter=len(s1["journal"]),body=g1["sourceBodyUUID"]);print("actual source pointer",json.dumps(facts),flush=True)
    assert hit["node"]==name and hit["action"]["action"]==action_name and hit["source"],facts
    assert [x["type"] for x in ptr]==["pointerdown","pointerup"] and all(x["trusted"] and x["target"] and x["owned"] and x["pointerType"]=="mouse" and math.dist(x["point"],q["point"])<=math.sqrt(2) for x in ptr)
    assert len(s1["journal"])==len(s0["journal"])+int(changed) and ((before!=after)==changed)
    assert g0["sourceBodyUUID"]==g1["sourceBodyUUID"] and g0["instrumentUUID"]==g1["instrumentUUID"] and g0["lcdSurfaceUUID"]==g1["lcdSurfaceUUID"]
    if motion:
        p.evaluate("qaMotion.restore()");frames=p.evaluate("qaMotion.frames");f=name+"-motion-"+str(len(events))+".json";(out/f).write_text(json.dumps(frames,indent=2));old,new=g0["controls"][name],g1["controls"][name]
        assert len(frames)>=4 and frames[0]["time"]==-1 and all(v["body"]==g1["sourceBodyUUID"] and v["control"]["uuid"]==new["uuid"] for v in frames)
        if motion=="press":
            z=old["position"][2];press=[i for i,v in enumerate(frames) if v["after"] and abs(v["control"]["position"][2]-(z-.0014))<1e-9];release=[i for i,v in enumerate(frames) if v["after"] and abs(v["control"]["position"][2]-z)<1e-9]
            assert math.dist(old["position"],new["position"])<1e-9 and press and any(i>press[0] for i in release)
            assert any(v["after"] and z-.0014+1e-8<v["control"]["position"][2]<z-1e-8 for v in frames)
            idx=press[0]
        else:
            assert math.dist(old["position"],new["position"])>1e-7 or quatdiff(old["quaternion"],new["quaternion"])>1e-6
            ep=[i for i,v in enumerate(frames) if v["after"] and math.dist(v["control"]["position"],new["position"])<1e-9 and quatdiff(v["control"]["quaternion"],new["quaternion"])<1e-8];assert ep and any(v["after"] and (math.dist(v["control"]["position"],old["position"])>1e-7 or quatdiff(v["control"]["quaternion"],old["quaternion"])>1e-6) and (math.dist(v["control"]["position"],new["position"])>1e-7 or quatdiff(v["control"]["quaternion"],new["quaternion"])>1e-6) for v in frames);idx=ep[0]
        facts["motion"]=dict(frames=len(frames),endpointIndex=idx,before=old,after=new,file=f,kind=motion)
    step("actual source hit "+name,**facts)
def metric(p,name,screen,lcd=False):
    canvas=p.locator("#instrument");old=p.viewport_size;style=canvas.get_attribute("style")
    try:
        p.set_viewport_size({"width":1840,"height":1500});p.evaluate("window.scrollTo(0,0)");canvas.evaluate("c=>{c.style.cssText='position:fixed;left:120px;top:80px;width:1600px;height:1340px;margin:0;padding:0;border:0;z-index:2147483000;box-sizing:border-box'}")
        p.wait_for_function("(()=>{const c=document.querySelector('#instrument'),r=c.getBoundingClientRect(),g=c.getContext('webgl2');return r.width===1600&&r.height===1340&&c.width===1600&&c.height===1340&&g.drawingBufferWidth===1600&&g.drawingBufferHeight===1340})()",timeout=15000)
        rect=canvas.evaluate("""c=>{const r=c.getBoundingClientRect(),g=c.getContext('webgl2'),s=getComputedStyle(c),xs=[r.left+.5,r.left+r.width/2,r.right-.5],ys=[r.top+.5,r.top+r.height/2,r.bottom-.5];return {x:r.x,y:r.y,width:r.width,height:r.height,bufferWidth:g.drawingBufferWidth,bufferHeight:g.drawingBufferHeight,canvasWidth:c.width,canvasHeight:c.height,dpr:devicePixelRatio,scrollX,scrollY,border:[s.borderLeftWidth,s.borderTopWidth,s.borderRightWidth,s.borderBottomWidth],padding:[s.paddingLeft,s.paddingTop,s.paddingRight,s.paddingBottom],ownership:xs.flatMap(x=>ys.map(y=>document.elementFromPoint(x,y)===c))}}""")
        w=.145 if lcd else .52;scale=1600/w;pts=p.evaluate("a=>a.map(v=>generatorInspection.project('Original_33622A_source',v))",[[0,0,0],[1,0,0],[0,1,0],[0,0,1]])
        vec=[[pts[i][k]-pts[0][k] for k in (0,1)] for i in (1,2,3)];xy=[math.sqrt(sum(v[k]**2 for v in vec)) for k in (0,1)]
        facts=dict(name=name,screen=screen,rect=rect,widthM=w,scale=scale,projectedBasis=pts,projectedPixelsPerUnitXY=xy)
        if not lcd:
            corners=source_corners();vals=p.evaluate("a=>a.map(([n,v])=>generatorInspection.project(n,v))",corners);facts["sourceCorners"]=len(vals);facts["sourceBounds"]=[min(v[0] for v in vals),min(v[1] for v in vals),max(v[0] for v in vals),max(v[1] for v in vals)];pos,target=POSES[name];f=norm([target[i]-pos[i] for i in range(3)]);right=norm(cross(f,[0,1,0]));up=cross(right,f);facts["expectedDelta"]=[[scale*right[i],-scale*up[i]] for i in range(3)]
        else:
            points=p.evaluate("a=>a.map(v=>generatorInspection.project('Authored_LCD_surface',v))",[[-.0495,0,0],[.0495,0,0],[0,-.0255,0],[0,.0255,0]])
            ticks=p.evaluate("a=>a.map(n=>generatorInspection.project(n))",["Authored_10mm_tick_0","Authored_10mm_tick_1"]);facts.update(lcdPoints=points,lcdWidthPx=math.dist(*points[:2]),lcdHeightPx=math.dist(*points[2:]),ticks=ticks,tickPixels=math.dist(*ticks))
        metric_evidence.append(facts);capture(p,screen,"#instrument");facts["png"]={k:screens[-1][k] for k in ("width","height","sha256")}
        assert rect["x"]==120 and rect["y"]==80 and rect["width"]==rect["bufferWidth"]==rect["canvasWidth"]==1600 and rect["height"]==rect["bufferHeight"]==rect["canvasHeight"]==1340 and rect["dpr"]==1 and rect["scrollX"]==rect["scrollY"]==0 and all(rect["ownership"]) and len(rect["ownership"])==9 and rect["border"]==rect["padding"]==["0px"]*4
        assert facts["png"]["width"]==1600 and facts["png"]["height"]==1340 and all(abs(v-scale)<.002 for v in xy)
        if not lcd:
            x0,y0,x1,y1=facts["sourceBounds"];assert facts["sourceCorners"]==152 and 121<x0<x1<1719 and 81<y0<y1<1419;assert all(abs(vec[i][k]-facts["expectedDelta"][i][k])<.002 for i in range(3) for k in range(2))
        else:
            assert abs(facts["lcdWidthPx"]-.099*scale)<.002 and abs(facts["lcdHeightPx"]-.051*scale)<.002 and abs(facts["tickPixels"]-.01*scale)<.002 and metrics(p)["scaleVisible"]
            im=Image.open(out/(screen+".png")).convert("RGB");q=p.evaluate("a=>a.map(v=>generatorInspection.project('Authored_10mm_label',v))",[[-.017,.00425,0],[.017,.00425,0],[-.017,-.00425,0],[.017,-.00425,0]]);q=[[v[0]-rect["x"],v[1]-rect["y"]] for v in q];tl,tr,bl,br=q;bounds=[min(x[0] for x in q),min(x[1] for x in q),max(x[0] for x in q),max(x[1] for x in q)];pw,ph=max(1,round(math.dist(tl,tr))),max(1,round(math.dist(tl,bl)))
            affine=((tr[0]-tl[0])/pw,(bl[0]-tl[0])/ph,tl[0],(tr[1]-tl[1])/pw,(bl[1]-tl[1])/ph,tl[1]);crop=im.transform((pw,ph),Image.Transform.AFFINE,affine,resample=Image.Resampling.BILINEAR);file=screen+"-SI-label.png";crop.save(out/file)
            bright=lambda v:v[0]>=175 and v[1]>=150 and v[2]>=115;dark=lambda v:max(v)<=80
            ink=[(x,y) for y in range(3,ph-3) for x in range(3,pw-3) if bright(crop.getpixel((x,y)))];gh=max(y for x,y in ink)-min(y for x,y in ink)+1 if ink else 0;dk=sum(dark(crop.getpixel((x,y))) for y in range(3,ph-3) for x in range(3,pw-3))/max(1,(pw-6)*(ph-6));facts["label"]={"bounds":bounds,"quad":q,"crop":file,"sha256":sha((out/file).read_bytes()),"glyphHeight":gh,"darkFraction":dk};assert 1<bounds[0]<bounds[2]<1599 and 1<bounds[1]<bounds[3]<1339 and gh>=14 and dk>=.4
            bar_samples=[]
            for i in range(9):
                v=p.evaluate("a=>generatorInspection.project('Authored_10mm_bar',a)",[-.004+i*.001,0,.00016]);xy2=[v[0]-rect["x"],v[1]-rect["y"]];a,b=map(round,xy2);px=[im.getpixel((x,y)) for x in range(a-1,a+2) for y in range(b-1,b+2)];bar_samples.append(dict(xy=xy2,pixels=px,bright=sum(bright(z) for z in px)))
            facts["barSamples"]=bar_samples;assert all(x["bright"]>=3 for x in bar_samples)
            # Exact current preview (not captured record), source texture coordinate
            # conversion with full sample indices and same original diagnostic bounds.
            actual=p.evaluate("generatorInspection.preview().result");fs=[c["metrics"]["nominalFrequencyHz"] for c in actual["channels"] if c["metrics"]["nominalFrequencyHz"] and c["metrics"]["nominalFrequencyHz"]>0];n=len(actual["channels"][0]["samples"]);end=min(n-1,max(1,round(2/min(fs)/actual["dtS"])) if fs else n-1)
            maxv=max(.1,*[abs(c["parameterSnapshot"]["offsetOC"]*(1 if c["parameterSnapshot"]["loadOhms"] is None else c["parameterSnapshot"]["loadOhms"]/(50+c["parameterSnapshot"]["loadOhms"])))+c["metrics"]["theoreticalVpp"]/2 for c in actual["channels"]]);bound=math.ceil(maxv*10-1e-10)/10;targets=[]
            for ch in actual["channels"]:
                for t in (.08,.19,.32,.43,.56,.68,.81,.91):
                    i=round(end*t);x=105+1056*i/end;y=357.5-146.5*ch["samples"][i]/bound
                    v=p.evaluate("a=>generatorInspection.project('Authored_LCD_surface',a)",[(x/1188-.5)*.099,(.5-y/612)*.051,0]);xy2=[v[0]-rect["x"],v[1]-rect["y"]];ix,iy=map(round,xy2);px=[im.getpixel((x,y)) for x in range(ix-5,ix+6) for y in range(iy-5,iy+6)];gold=lambda t:t[0]>175 and t[1]>115 and t[2]<125 and t[0]>t[2]*1.4;green=lambda t:t[1]>150 and t[1]>t[0]*1.15 and t[1]>t[2]*1.15;match=sum((gold if ch["id"]=="CH1" else green)(z) for z in px);targets.append(dict(id=ch["id"],index=i,xy=xy2,value=ch["samples"][i],match=match,pixels=px))
            facts["tracePixels"]=targets;assert all(x["match"]>=3 for x in targets),[(x["id"],x["index"],x["match"]) for x in targets]
        step("actual metric "+name,metric=facts)
    finally:
        canvas.evaluate("(c,old)=>old===null?c.removeAttribute('style'):c.setAttribute('style',old)",style);p.set_viewport_size(old);wait(p);assert canvas.get_attribute("style")==style
def chart(p,name):
    svg=p.locator("#trace");svg.scroll_into_view_if_needed();p.evaluate("document.fonts.ready");before=raw(p);q=svg.evaluate("""e=>{const box=r=>({x:r.x,y:r.y,width:r.width,height:r.height});return {svg:box(e.getBoundingClientRect()),theme:document.documentElement.dataset.theme,nodes:[...e.querySelectorAll('text')].map(t=>({text:t.textContent,box:box(t.getBBox()),screen:box(t.getBoundingClientRect())})),traces:[...e.querySelectorAll('polyline.trace')].map(x=>({class:x.getAttribute('class'),points:x.getAttribute('points')})),legend:document.querySelector('#trace-legend').innerText,fontReady:document.fonts.status==='loaded'}}""")
    f="trace-native-"+name+".png";svg.screenshot(path=out/f,scale="css")
    with Image.open(out/f) as im:png=dict(file=f,width=im.width,height=im.height,sha256=sha((out/f).read_bytes()))
    row=dict(name=name,rawBefore=hs(before),rawAfter=hs(raw(p)),png=png,**q);chart_evidence.append(row);(out/"chart-evidence.json").write_text(json.dumps(chart_evidence,indent=2))
    assert before==raw(p) and q["fontReady"] and len(q["traces"])==2 and ["trace ch1","trace ch2"]==[x["class"] for x in q["traces"]] and ["Recomputed source excerpt","Modeled load (V)","+0.5","0","−0.5","0","2","4","Time from start (ms)"]==[x["text"] for x in q["nodes"]]
    assert all(len(x["points"].split())>=3 for x in q["traces"]) and "CH1 · out-1" in q["legend"] and "CH2 · out-2" in q["legend"]
    if name.startswith("mobile"):assert all(x["screen"]["height"]>=10 for x in q["nodes"]),q["nodes"]
    def disjoint(a,b):return a["x"]+a["width"]<b["x"] or b["x"]+b["width"]<a["x"] or a["y"]+a["height"]<b["y"] or b["y"]+b["height"]<a["y"]
    for i,x in enumerate(q["nodes"]):
        b=x["box"];assert b["width"]>0 and b["height"]>0 and 0<=b["x"]<b["x"]+b["width"]<=800 and 0<=b["y"]<b["y"]+b["height"]<=430
        for z in q["nodes"][i+1:]:assert disjoint(b,z["box"]),(x,z)
    step("actual native chart "+name,receipt=row)
def check_ch2(p,expected=None):
    if expected is not None:assert raw(p)==expected
    s=st(p);g=metrics(p);assert s["powered"] and s["focus"]=="CH2" and not s["channels"]["CH1"]["enabled"] and s["channels"]["CH2"]["enabled"] and s["receipt"]["channelIds"]==["CH2"] and s["receipt"]["ports"]==[{"id":"CH2","port":"out-2"}]
    assert g["focusRingVisible"] and g["previewChannels"]==["CH2"] and g["instrumentUUID"] and g["sourceBodyUUID"]
def unknown(p,corrupt=False,held=False):
    assert snap(p) is None and not p.evaluate("generatorInspection.writable()") and p.evaluate("generatorInspection.canExport()")==corrupt
    assert p.evaluate("generatorInspection.project('front_dial')===null&&generatorInspection.project('port_ch2')===null&&generatorInspection.lastHit()===null&&generatorInspection.lastInput()===null&&generatorInspection.preview()===null&&generatorInspection.receipt()===null&&generatorInspection.report()===null&&generatorInspection.profile()===null")
    g=metrics(p);assert g["instrumentUUID"] is None and g["controls"] is None and g["focus"] is None and not g["focusRingVisible"] and g["previewChannels"]==[]
    assert "Unknown" in p.locator("#enabled-state").inner_text() and "No durable" in p.locator("#outcome").inner_text()
    assert p.evaluate("()=>[...document.querySelectorAll('[data-field],#clock,#duration')].every(e=>e.disabled&&e.value==='')")
    assert p.locator("#instrument").is_visible()!=held and p.locator("#graphics-held").is_visible()==held
def recover(p):
    s=st(p)
    for k in ("CH1","CH2"):
        if s["channels"][k]["enabled"]:action(p,"toggle-"+k)
    if st(p)["powered"]:action(p,"power")
    s=st(p);assert not s["powered"] and all(not c["enabled"] for c in s["channels"].values())
def wave_exports(p,prefix):
    prior=raw(p);profile=p.evaluate("generatorInspection.profile()");assert profile and profile["id"] in ("archived-startup-witness-exact","chrome158-observed-startup-witness-exact")
    assert p.locator("#export-csv").count()==p.locator("#export-receipt").count()==0 and "runtime diagnostic" in p.locator("#export-waveform").inner_text().lower()
    name=prefix+"-runtime-diagnostic.json";assert download(p,"#export-waveform",name)=="generator-runtime-diagnostic.json"
    wrapper=json.loads((out/name).read_bytes());assert wrapper["schema"]=="bts.generator.runtime-diagnostic.v1" and not wrapper["physicalOutput"] and not wrapper["downstreamCompatible"] and not wrapper["handoffValidated"] and not wrapper["pastCaptureRuntimeKnown"] and wrapper["recomputedFromCanonicalInputs"] and "channels" not in wrapper
    assert wrapper["producer"]["profile"]==profile and "startup witness only" in wrapper["producer"]["profileScope"] and wrapper["producer"]["declaredRuntime"]["userAgent"] and wrapper["producer"]["declaredRuntime"]["platform"] and wrapper["producer"]["sourceSolverSha256"]=="33691c5c9ff9cf53861cb832a40b127ec62c37483a7dc6f0d31719847a74f41d"
    q=wrapper["output"];jb=q["rawJson"].encode();cb=q["rawCsv"].encode();assert q["originalSchema"]=="bts.analog-waveform.v1" and q["jsonSha256"]==sha(jb) and q["csvSha256"]==sha(cb) and q["jsonBytes"]==len(jb) and q["csvBytes"]==len(cb)
    packet=json.loads(jb);receipt=wrapper["inputReceipt"];assert packet["schema"]=="bts.analog-waveform.v1" and packet["sampleId"]=="33622A-BENCH" and packet["kind"]=="simulated" and not receipt["physicalOutput"] and receipt["channelIds"]==[c["id"] for c in packet["channels"]] and receipt["ports"]==[{"id":c["id"],"port":"out-"+c["id"][-1]} for c in packet["channels"]] and packet["revision"]==receipt["revision"]
    assert wrapper["inputReceipt"]==st(p)["receipt"] and raw(p)==prior
    # Raw JSON/CSV are independently extracted evidence, not ordinary UI
    # downloads. Recompute the same saved input after a genuine fresh reload
    # on the same actual runtime and demand the entire diagnostic wrapper exact.
    (out/(prefix+"-runtime-raw.json")).write_bytes(jb);(out/(prefix+"-runtime-raw.csv")).write_bytes(cb)
    p.reload();wait(p);assert raw(p)==prior and p.evaluate("generatorInspection.profile()")==profile and "Recomputed" in p.locator("#outcome").inner_text()
    replay=prefix+"-runtime-replay.json";assert download(p,"#export-waveform",replay)=="generator-runtime-diagnostic.json" and (out/replay).read_bytes()==(out/name).read_bytes()
    step("actual named terminal runtime diagnostic "+prefix,channels=receipt["channelIds"],ports=receipt["ports"],samples=[len(c["samples"]) for c in packet["channels"]],sha256=q["jsonSha256"],csvSHA256=q["csvSha256"],runtimeProfile=profile,wrapperSHA=sha((out/name).read_bytes()),rawBefore=hs(prior),rawAfter=hs(raw(p)),sameRuntimeReplay=True,downstreamCompatible=False)
def exact(p,n):
    v=raw(p);assert v==(out/("node22-fixture-"+n+".json")).read_text()==(out/("node24-fixture-"+n+".json")).read_text(),n;return v
def wait_consent(p):
    p.locator("#replacement-consent").wait_for(state="visible",timeout=30000);assert p.evaluate("document.querySelector('#replacement-consent').open&&document.activeElement===document.querySelector('#replacement-cancel')")
def decide(p,answer):
    wait_consent(p)
    if answer=="escape":p.keyboard.press("Escape")
    elif answer=="keyboard":p.locator("#replacement-confirm").focus();p.keyboard.press("Space")
    elif answer is True:p.locator("#replacement-confirm").click()
    elif answer is False:p.locator("#replacement-cancel").click()
    else:raise AssertionError(answer)
    p.locator("#replacement-consent").wait_for(state="hidden",timeout=30000);decisions.append(str(answer))
def upload(p,n,answer=None,repair=False):
    p.locator("#repair-file" if repair else "#import-file").set_input_files(str(out/n))
    if answer is not None:decide(p,answer)
def deferred(p,n):
    p.evaluate("""()=>{const original=File.prototype.text;File.prototype.text=function(){const f=this;return new Promise((resolve,reject)=>{window.releaseUpload=()=>{File.prototype.text=original;original.call(f).then(resolve,reject)}})}}""");upload(p,n);p.wait_for_function("typeof window.releaseUpload==='function'")
def wait_message(p,t):p.wait_for_function("s=>document.querySelector('#event').textContent.includes(s)",arg=t,timeout=30000)
def probe(p):return p.evaluate("k=>navigator.locks.request(k,{ifAvailable:true,mode:'exclusive'},l=>!!l)",key)
def wait_lease_free(p):p.wait_for_function("async k=>!(await navigator.locks.query()).held.some(l=>l.name===k)",arg=key)
def watch_replacement(p,expected):
    p.evaluate("""([k,expected])=>{const raf=window.requestAnimationFrame,set=Storage.prototype.setItem,event=document.querySelector('#event'),button=document.querySelector('#replacement-confirm');const q={orderedRequests:0,orderedCallbacks:0,writes:0,confirm:null,immediate:null};window.qaReplace=q;q.read=()=>{const raw=localStorage.getItem(k);return {codes:raw===null?null:raw.split('').map(c=>c.charCodeAt(0)),snapshot:generatorInspection.snapshot(),metrics:generatorInspection.metrics(),busy:generatorInspection.busy(),writable:generatorInspection.writable(),focus:document.activeElement===event,actualLost:document.querySelector('#instrument').getContext('webgl2').isContextLost(),at:performance.now()}};q.before=q.read();window.requestAnimationFrame=function(cb){if(cb.name!=='orderedTick')return raf.call(window,cb);q.orderedRequests++;return raf.call(window,t=>{q.orderedCallbacks++;cb(t)})};Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)q.writes++;return set.call(this,x,v)};button.addEventListener('click',e=>{q.confirm={trusted:e.isTrusted,target:e.target===button,detail:e.detail,open:document.querySelector('#replacement-consent').open}},{capture:true,once:true});const observer=new MutationObserver(()=>{if(q.immediate===null&&event.textContent.includes(expected))q.immediate=q.read()});observer.observe(event,{childList:true,characterData:true,subtree:true});q.finish=()=>new Promise(resolve=>raf.call(window,t=>{const observed=q.read();observed.rafTime=t;observer.disconnect();window.requestAnimationFrame=raf;Storage.prototype.setItem=set;resolve({before:q.before,immediate:q.immediate,observed,confirm:q.confirm,writes:q.writes,orderedRequests:q.orderedRequests,orderedCallbacks:q.orderedCallbacks,restored:window.requestAnimationFrame===raf&&Storage.prototype.setItem===set})}))}""",[key,expected])
def replacement_receipt(p,name,prior,expected,keyboard=False,damaged=False):
    p.wait_for_function("qaReplace.immediate!==null",timeout=30000);row=p.evaluate("qaReplace.finish()");row["case"]=name
    for phase in ("before","immediate","observed"):
        q=row[phase];codes=q.pop("codes");assert codes is not None;data=b"".join(c.to_bytes(2,"little") for c in codes);is_damaged=damaged and phase=="before";b=data if is_damaged else data.decode("utf-16le","surrogatepass").encode("utf-8");f=name+"-"+phase+(".utf16le.bin" if is_damaged else ".json");(out/f).write_bytes(b);q.update(rawFile=f,rawSHA=sha(b),rawBytes=len(b))
    replacement_evidence.append(row);(out/"replacement-evidence.json").write_text(json.dumps(replacement_evidence,indent=2));print("canonical replacement",json.dumps(row),flush=True)
    a,b,c=row["before"],row["immediate"],row["observed"]
    assert row["confirm"]["trusted"] and row["confirm"]["target"] and row["confirm"]["open"] and (row["confirm"]["detail"]==0 if keyboard else row["confirm"]["detail"]>=1)
    assert row["orderedRequests"]==row["orderedCallbacks"]==0 and row["writes"]==1 and row["restored"]
    assert not a["busy"] and not a["actualLost"] and b["at"]<c["at"] and math.isfinite(c["rafTime"])
    assert (out/a["rawFile"]).read_bytes()==prior and (out/b["rawFile"]).read_bytes()==(out/c["rawFile"]).read_bytes()==expected.encode()
    assert b["snapshot"]==c["snapshot"]==json.loads(expected) and b["metrics"]==c["metrics"] and all(not x["busy"] and x["writable"] and x["focus"] and not x["actualLost"] for x in (b,c))
    assert b["metrics"]["sourceBodyUUID"] and b["metrics"]["lcdSurfaceUUID"] and b["metrics"]["sourceTriangles"]==26221
    if damaged:assert a["snapshot"] is None and a["metrics"]["sourceBodyUUID"] is None and not a["writable"]
    else:assert a["snapshot"]==json.loads(prior) and a["metrics"]["sourceBodyUUID"]==b["metrics"]["sourceBodyUUID"] and a["metrics"]["lcdSurfaceUUID"]==b["metrics"]["lcdSurfaceUUID"] and a["writable"]
    return row
try:
    with sync_playwright() as pw:
        flags=["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"];browser=pw.chromium.launch(executable_path=args.chrome,headless=False,args=flags);bcdp=browser.new_browser_cdp_session();step("actual browser and flags",version=browser.version,flags=flags,headless=False)
        ctx=browser.new_context(viewport={"width":1440,"height":1080},device_scale_factor=1,color_scheme="dark",accept_downloads=True);p=ctx.new_page();init(p,"primary")
        g=metrics(p);assert p.evaluate("generatorInspection.writable()") and raw(p) is None and g["sourceTriangles"]==26221 and len(g["derivedRegions"])==27 and all(x["triangles"]==188 for x in g["derivedRegions"]) and g["sourceBodyUUID"] and not g["previewChannels"] and "WebGL 2" in g["webgl"] and "SwiftShader" in g["renderer"]
        profile=p.evaluate("generatorInspection.profile()");assert profile and profile["id"] in ("archived-startup-witness-exact","chrome158-observed-startup-witness-exact") and profile["label"] in p.locator("#runtime-profile").inner_text();step("actual original source startup",gpu=bcdp.send("SystemInfo.getInfo")["gpu"],runtimeProfile=profile,**g);viewport(p,"desktop-dark","01-overview-dark")
        for n in ("overall","front","rear","side","installation"):pose(p,n);metric(p,n,"02-metric-"+n)
        pose(p,"lcd");source_click(p,"front_power","power",True,motion="press");assert st(p)["powered"];action(p,"reference");pose(p,"controls");source_click(p,"front_ch1","toggle",True,motion="state");source_click(p,"front_trigger","capture",True,motion="press");assert exact(p,"known")==raw(p);export(p,"manual-known.json")
        k=preview(p);assert [c["id"] for c in k["channels"]]==["CH1"] and k["channels"][0]["metrics"]["theoreticalVpp"]==1 and k["channels"][0]["points"]==8192
        capture(p,"03-known-source","#instrument");step("actual exact fixed CH1 source",preview=k,sha256=hs(raw(p)));recover(p);assert exact(p,"knownTerminal")==raw(p);export(p,"manual-known-terminal.json");wave_exports(p,"known");assert download(p,"#export-reference","archive-ch1.json")=="generator-archived-CH1-reference.json";assert download(p,"#export-reference-ch2","archive-ch2.json")=="generator-archived-CH2-reference.json"
        assert (out/"archive-ch1.json").read_bytes()==(Path(args.public)/"equipment/09-06/example-waveform.json").read_bytes() and (out/"archive-ch2.json").read_bytes()==(Path(args.public)/"equipment-prototypes/09-06/current/reference-ch2.json").read_bytes();assert sha((out/"archive-ch2.json").read_bytes())=="19507d4000ded94bfe11b0b084bfa4989b08d45cb373ed38bd782842d32ba680"
        current=(out/"known-runtime-raw.json").read_bytes();assert sha(current)==profile["startupOutputSha256"] and (current==(out/"archive-ch1.json").read_bytes())==(profile["id"]=="archived-startup-witness-exact");step("actual immutable separately named CH1 CH2 references",archiveCH1=sha((out/"archive-ch1.json").read_bytes()),archiveCH2=sha((out/"archive-ch2.json").read_bytes()),runtimeCH1=sha(current),profile=profile,notCurrentCapture=True)
        # Explicit CH2-only independently generated file, not positional alias.
        chctx=browser.new_context(viewport={"width":1440,"height":1080},device_scale_factor=1,color_scheme="dark",accept_downloads=True);pc=chctx.new_page();init(pc,"ch2-manual");action(pc,"power");action(pc,"focus-CH2");set_control(pc,"CH2","amplitudeVpp",1);pose(pc,"controls");source_click(pc,"front_ch2","toggle",True,motion="state");source_click(pc,"front_trigger","capture",True,motion="press");check_ch2(pc);assert exact(pc,"ch2")==raw(pc);export(pc,"manual-ch2.json");capture(pc,"04-explicit-CH2")
        recover(pc);assert exact(pc,"ch2Terminal")==raw(pc);export(pc,"manual-ch2-terminal.json");wave_exports(pc,"ch2");ch2_runtime=(out/"ch2-runtime-raw.json").read_bytes();packet=json.loads(ch2_runtime);assert [c["id"] for c in packet["channels"]]==["CH2"] and packet["channels"][0]["parameterSnapshot"]["index"]==1;step("actual CH2 runtime packet measured separately from archive",runtimeSHA=sha(ch2_runtime),archiveSHA=sha((out/"archive-ch2.json").read_bytes()),byteEqual=ch2_runtime==(out/"archive-ch2.json").read_bytes(),ordinaryDownload=False);chctx.close()
        # Exact existing known witness then genuine named settings, no implicit focus.
        dctx=browser.new_context(viewport={"width":1440,"height":1080},device_scale_factor=1,color_scheme="dark",accept_downloads=True);dp=dctx.new_page();init(dp,"dual-manual");upload(dp,"node22-fixture-known.json",True);wait_message(dp,"Session restored")
        set_control(dp,"CH2","function","triangle");set_control(dp,"CH2","frequencyHz",500);set_control(dp,"CH2","amplitudeVpp",.6);action(dp,"toggle-CH2");action(dp,"capture");assert exact(dp,"dual")==raw(dp);export(dp,"manual-dual.json");q=preview(dp);assert [x["id"] for x in q["channels"]]==["CH1","CH2"] and q["channels"][0]["metrics"]["theoreticalVpp"]==1 and q["channels"][1]["metrics"]["nominalFrequencyHz"]==500
        pose(dp,"lcd");metric(dp,"lcd","05-LCD-dual-dark",True);chart(dp,"desktop-dark");capture(dp,"06-dual-dark");dp.locator("#theme").click();pose(dp,"lcd");metric(dp,"lcd","07-LCD-dual-light",True);chart(dp,"desktop-light");pose(dp,"overall");viewport(dp,"desktop-light","08-dual-light")
        mobile=browser.new_context(viewport={"width":390,"height":844},device_scale_factor=1,color_scheme="light",has_touch=True,is_mobile=True,accept_downloads=True);narrow=mobile.new_page();init(narrow,"mobile");upload(narrow,"node24-fixture-dual.json",True);wait_message(narrow,"Session restored");assert exact(narrow,"dual")==raw(narrow);viewport(narrow,"mobile-light","09-mobile-light");chart(narrow,"mobile-light");narrow.locator("#theme").click();viewport(narrow,"mobile-dark","10-mobile-dark");chart(narrow,"mobile-dark");mobile.close()
        recover(dp);assert exact(dp,"dualTerminal")==raw(dp);export(dp,"manual-dual-terminal.json");wave_exports(dp,"dual");dctx.close()
        octx=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);op=octx.new_page();init(op,"open-model");upload(op,"node22-fixture-known.json",True);wait_message(op,"Session restored");set_control(op,"CH1","loadOhms",None);action(op,"capture");assert exact(op,"open")==raw(op) and preview(op)["channels"][0]["metrics"]["theoreticalVpp"]==2;recover(op);assert exact(op,"openTerminal")==raw(op);export(op,"manual-open-terminal.json");wave_exports(op,"open");capture(op,"11-open-model");octx.close()
        # Actual source controls and named ports independently inspect/select.
        sc=browser.new_context(viewport={"width":1440,"height":1080},device_scale_factor=1,accept_downloads=True);sp=sc.new_page();init(sp,"source-controls");action(sp,"power");pose(sp,"controls")
        source_click(sp,"Derived_key_0","inspect",False);source_click(sp,"Derived_cursor_0","inspect",False);source_click(sp,"Derived_fixed_1","inspect",False);source_click(sp,"front_dial","step",True,motion="state");assert st(sp)["channels"]["CH1"]["frequencyHz"]==1100
        pose(sp,"lcd");source_click(sp,"Derived_soft_1","waveform",True,motion="press");assert st(sp)["channels"]["CH1"]["function"]=="square";source_click(sp,"Derived_soft_2","waveform",True,motion="press");source_click(sp,"Derived_soft_3","waveform",True,motion="press");source_click(sp,"Derived_soft_0","waveform",True,motion="press");source_click(sp,"Derived_soft_5","focus",True,motion="press");source_click(sp,"Derived_soft_4","focus",True,motion="press");pose(sp,"controls");source_click(sp,"Derived_fixed_0","cycle-waveform",True,motion="press");capture(sp,"12-physical-keypad","#instrument")
        pose(sp,"ports");source_click(sp,"port_ch2","port",True);assert st(sp)["focus"]=="CH2";source_click(sp,"port_ch1","port",True);assert st(sp)["focus"]=="CH1";source_click(sp,"port_sync","inspect",False,target_node="Original_33622A_source",local=[.04,.018,.1465]);capture(sp,"13-named-BNCs","#instrument")
        pose(sp,"rearPorts");source_click(sp,"rear_ext_trigger","inspect",False,target_node="Original_33622A_source",local=[.071,.032,-.1465]);source_click(sp,"rear_ref_in","inspect",False,target_node="Original_33622A_source",local=[.091,.074,-.1465]);source_click(sp,"rear_ref_out","inspect",False,target_node="Original_33622A_source",local=[.071,.074,-.1465]);source_click(sp,"rear_mod_in","inspect",False,target_node="Original_33622A_source",local=[.091,.032,-.1465]);capture(sp,"14-rear-model","#instrument")
        # Invalid source bounded grid cannot produce a capture or alter receipt.
        action(sp,"toggle-CH1");before=raw(sp);sp.locator("#clock").fill("2000000");sp.locator("#duration").fill("2");sp.locator("#apply-clock").click();wait(sp);assert raw(sp)==before and "65,536" in sp.locator("#event").inner_text()
        assert not st(sp)["receipt"];sc.close();step("actual source motion and bounded grid",sourcePhysical=False)
        ch2=(out/"node22-fixture-ch2.json").read_text();ch2_terminal=(out/"node22-fixture-ch2Terminal.json").read_text();known_terminal=exact(p,"knownTerminal")
        tampered=json.loads(ch2);tampered["state"]["focus"]="CH1";(out/"tampered-session.json").write_text(json.dumps(tampered,separators=(",",":")))
        upload(p,"manual-known-terminal.json");wait_message(p,"Duplicate");assert raw(p)==known_terminal
        upload(p,"tampered-session.json");wait_message(p,"Import refused");assert raw(p)==known_terminal
        upload(p,"node22-fixture-ch2.json",False);wait_message(p,"Replacement canceled");assert raw(p)==known_terminal
        upload(p,"node22-fixture-ch2.json");wait_consent(p);capture(p,"15-consent");p.evaluate("document.querySelector('#replacement-confirm').click()");assert p.evaluate("document.querySelector('#replacement-consent').open") and raw(p)==known_terminal
        upload(p,"manual-known-terminal.json");wait_message(p,"Another import is pending");assert p.evaluate("document.querySelector('#replacement-consent').open");decide(p,"escape");assert raw(p)==known_terminal;step("actual duplicate, tampered, synthetic and overlapping consent refused")
        # Use a separate stale-read lane; retain the exact known-terminal primary
        # for the canonical keyboard replacement receipt.
        stale_ctx=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);stale=stale_ctx.new_page();init(stale,"stale-read");upload(stale,"node22-fixture-knownTerminal.json",True);wait_message(stale,"Session restored");deferred(stale,"node22-fixture-ch2.json");action(stale,"power");newer=raw(stale);stale.evaluate("releaseUpload();delete window.releaseUpload");wait_message(stale,"station changed");assert raw(stale)==newer;recover(stale)
        terminal_new=raw(stale);deferred(stale,"node22-fixture-ch2.json");stale.evaluate("()=>{window.qaLoss=document.querySelector('#instrument').getContext('webgl2').getExtension('WEBGL_lose_context');qaLoss.loseContext()}");stale.wait_for_function("!generatorInspection.writable()");stale.evaluate("qaLoss.restoreContext()");stale.wait_for_function("generatorInspection.writable()",timeout=30000);stale.evaluate("releaseUpload();delete window.releaseUpload");wait_message(stale,"station changed");assert raw(stale)==terminal_new;stale_ctx.close();step("actual stale async read and GL context epoch exact refusal")
        watch_replacement(p,"Session restored");upload(p,"node22-fixture-ch2.json","keyboard");wait_message(p,"Session restored");keyboard_record=replacement_receipt(p,"keyboard",known_terminal.encode(),ch2,keyboard=True);check_ch2(p,ch2);capture(p,"16-keyboard-canonical");step("actual trusted canonical keyboard replacement; no operation motion",receipt=keyboard_record)
        # Genuine active lease, synthetic context events, and actual real loss/recovery.
        before=raw(p);uid=metrics(p)["sourceBodyUUID"];synth=p.evaluate("""()=>{const c=document.querySelector('#instrument'),gl=c.getContext('webgl2'),a=[];for(const type of ['webglcontextrestored','webglcontextlost','webglcontextrestored']){const e=new WebGLContextEvent(type,{cancelable:true});a.push({type,trusted:e.isTrusted,dispatch:c.dispatchEvent(e),lost:gl.isContextLost(),writable:generatorInspection.writable()})}return a}""")
        assert all(not x["trusted"] and x["dispatch"] and not x["lost"] and x["writable"] for x in synth) and raw(p)==before and metrics(p)["sourceBodyUUID"]==uid
        proof=ctx.new_page();init(proof,"synthetic-lease-peer");assert not proof.evaluate("generatorInspection.writable()") and not probe(proof)
        p.evaluate("()=>{window.qaLoss=document.querySelector('#instrument').getContext('webgl2').getExtension('WEBGL_lose_context');qaLoss.loseContext()}");p.wait_for_function("!generatorInspection.writable()&&document.querySelector('#instrument').getContext('webgl2').isContextLost()");wait_lease_free(proof);assert probe(proof)
        p.evaluate("qaLoss.restoreContext()");p.wait_for_function("generatorInspection.writable()",timeout=30000);assert not probe(proof) and raw(p)==before and metrics(p)["sourceBodyUUID"]==uid;proof.close();context_evidence.append(dict(case="synthetic-then-real",events=synth,rawSHA=hs(before),bodyUID=uid,oldLeaseReleased=True,successorLeaseHeld=True));capture(p,"18-real-context-restored");step("actual synthetic context inert and real old lease released/restored",receipt=context_evidence[-1])
        # Exact damaged UTF16 and explicit canonical repair, including old unknown projections.
        fc=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);bad=fc.new_page();init(bad,"forensic")
        codes=bad.evaluate("(k)=>{const s='not JSON '+String.fromCharCode(0xd800,0,0xdc00,13,10);localStorage.setItem(k,s);return s.split('').map(c=>c.charCodeAt(0))}",key);bad.reload();wait(bad);unknown(bad,True);assert bad.evaluate("generatorInspection.canRepair()");capture(bad,"19-damaged")
        bad.evaluate("""k=>{const set=Storage.prototype.setItem;window.qaRepairWrites=0;Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)qaRepairWrites++;return set.call(this,x,v)}}""",key)
        download(bad,"#export","damaged.utf16le.bin");damaged_bytes=b"".join(c.to_bytes(2,"little") for c in codes);assert (out/"damaged.utf16le.bin").read_bytes()==damaged_bytes
        upload(bad,"tampered-session.json",repair=True);wait_message(bad,"Repair refused");upload(bad,"node22-fixture-ch2.json",False,True);assert bad.evaluate("qaRepairWrites===0")
        watch_replacement(bad,"Damaged record repaired");upload(bad,"node22-fixture-ch2.json",True,True);wait_message(bad,"Damaged record repaired");repair_record=replacement_receipt(bad,"repair",damaged_bytes,ch2,damaged=True);check_ch2(bad,ch2);assert bad.evaluate("qaRepairWrites===1");capture(bad,"20-repair-canonical");step("actual exact forensic UTF16 and explicit canonical repair",receipt=repair_record);fc.close()
        # Startup denial retains exact saved raw, no false identity.
        denctx=browser.new_context(viewport={"width":1100,"height":900});denctx.add_init_script("""(()=>{if(location.origin!==ORIGIN)return;const key=KEY,g=Storage.prototype.getItem,s=Storage.prototype.setItem;if(!sessionStorage.getItem('qa-seeded')){s.call(localStorage,key,PRIOR);sessionStorage.setItem('qa-seeded','yes')}if(sessionStorage.getItem('qa-release'))return;window.qaDenied={read:()=>g.call(localStorage,key),writes:0};Storage.prototype.getItem=function(k){if(this===localStorage&&k===key)throw new DOMException('Injected read denial','SecurityError');return g.call(this,k)};Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===key)qaDenied.writes++;return s.call(this,k,v)}})()""".replace("ORIGIN",json.dumps(base)).replace("KEY",json.dumps(key)).replace("PRIOR",json.dumps(ch2)))
        den=denctx.new_page();init(den,"denied");unknown(den);assert not den.evaluate("generatorInspection.canRepair()") and den.evaluate("qaDenied.read()")==ch2 and den.evaluate("qaDenied.writes===0");capture(den,"21-initial-denied")
        den.evaluate("sessionStorage.setItem('qa-release','yes')");den.reload();wait(den);check_ch2(den,ch2);step("actual initial denied storage unknown, fresh reload exact source state");denctx.close()
        casctx=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);cas=casctx.new_page();init(cas,"cas");upload(cas,"node22-fixture-ch2.json",True);wait_message(cas,"Session restored");check_ch2(cas,ch2)
        cas.evaluate("""k=>{const g=Storage.prototype.getItem,s=Storage.prototype.setItem;window.qaPrior=()=>g.call(localStorage,k);window.qaWrites=0;window.qaRestore=()=>{Storage.prototype.getItem=g;Storage.prototype.setItem=s;return Storage.prototype.getItem===g&&Storage.prototype.setItem===s};Storage.prototype.getItem=function(x){if(this===localStorage&&x===k)throw new DOMException('Injected CAS denial','SecurityError');return g.call(this,x)};Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)qaWrites++;return s.call(this,x,v)}}""",key)
        action(cas,"toggle-CH2");unknown(cas);assert cas.evaluate("qaPrior()")==ch2 and cas.evaluate("qaWrites===0")
        audit={"case":"active-read-denial","beforeSHA":hs(cas.evaluate("qaPrior()")),"writes":cas.evaluate("qaWrites")};raw_restorations.append(audit);assert cas.evaluate("qaRestore()") is True;assert raw(cas)==ch2 and not cas.evaluate("generatorInspection.writable()");audit["afterSHA"]=hs(raw(cas));cas.reload();wait(cas);check_ch2(cas,ch2);audit["reloadSHA"]=hs(raw(cas))
        cas.evaluate("""k=>{const s=Storage.prototype.setItem;window.qaQuota=0;window.qaRestoreSet=()=>{Storage.prototype.setItem=s;return Storage.prototype.setItem===s};Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k){qaQuota++;throw new DOMException('Injected quota','QuotaExceededError')}return s.call(this,x,v)}}""",key)
        action(cas,"toggle-CH2");unknown(cas);assert raw(cas)==ch2 and cas.evaluate("qaQuota===1");audit={"case":"quota","beforeSHA":hs(raw(cas)),"attempts":cas.evaluate("qaQuota")};raw_restorations.append(audit);capture(cas,"22-quota-held");assert cas.evaluate("qaRestoreSet()") is True;assert raw(cas)==ch2 and not cas.evaluate("generatorInspection.writable()");audit["afterSHA"]=hs(raw(cas));cas.reload();wait(cas);check_ch2(cas,ch2);audit["reloadSHA"]=hs(raw(cas));step("actual CAS denial and quota preserve bytes; native restorer exact identity",receipts=raw_restorations)
        cas.evaluate("([k,v])=>localStorage.setItem(k,v)",[key,ch2_terminal]);cas.locator("#export").click();unknown(cas);assert raw(cas)==ch2_terminal;step("actual same-tab raw drift refuses stale authority/export");casctx.close()
        # Trusted actual localStorage.clear while GL lost, unrelated events ignored.
        combo=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);held=combo.new_page();init(held,"combined-writer");upload(held,"node22-fixture-ch2.json",True);wait_message(held,"Session restored");check_ch2(held,ch2);peer0=combo.new_page();init(peer0,"combined-peer");(out/"combined-prior-ch2.json").write_bytes(raw(held).encode())
        held.evaluate("""k=>{window.qaCombined={events:[],writes:0};addEventListener('storage',e=>qaCombined.events.push({key:e.key,trusted:e.isTrusted,local:e.storageArea===localStorage,session:e.storageArea===sessionStorage}));const set=Storage.prototype.setItem;Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)qaCombined.writes++;return set.call(this,x,v)}}""",key)
        held.evaluate("k=>dispatchEvent(new StorageEvent('storage',{key:k,storageArea:localStorage}))",key);check_ch2(held,ch2)
        held.evaluate("""()=>{const f=document.createElement('iframe');f.srcdoc='<html></html>';f.id='qa-frame';document.body.append(f)}""");held.wait_for_function("document.querySelector('#qa-frame').contentDocument.readyState==='complete'");held.evaluate("k=>document.querySelector('#qa-frame').contentWindow.sessionStorage.setItem(k,'noise')",key);held.wait_for_function("qaCombined.events.some(e=>e.trusted&&e.session&&!e.local)");check_ch2(held,ch2)
        step("actual unrelated trusted sessionStorage and synthetic local events ignored",events=held.evaluate("qaCombined.events"))
        held.evaluate("()=>{window.qaLoss=document.querySelector('#instrument').getContext('webgl2').getExtension('WEBGL_lose_context');qaLoss.loseContext()}");held.wait_for_function("!generatorInspection.writable()&&document.querySelector('#instrument').getContext('webgl2').isContextLost()")
        peer0.evaluate("localStorage.clear()");held.wait_for_function("generatorInspection.snapshot()===null&&document.querySelector('#instrument').dataset.unrecoveredGraphics==='held'&&qaCombined.events.some(e=>e.key===null&&e.trusted&&e.local)");unknown(held,held=True);assert raw(held) is None and raw(peer0) is None and held.evaluate("qaCombined.writes===0");capture(held,"23-combined-clear-held")
        before={"canvas":held.locator("#instrument").is_visible(),"lost":held.evaluate("document.querySelector('#instrument').getContext('webgl2').isContextLost()"),"raw":raw(held),"writes":held.evaluate("qaCombined.writes"),"writable":held.evaluate("generatorInspection.writable()")}
        held.evaluate("qaLoss.restoreContext()");held.wait_for_function("!document.querySelector('#instrument').getContext('webgl2').isContextLost()&&document.querySelector('#instrument').dataset.unrecoveredGraphics==='clear'&&generatorInspection.snapshot()===null",timeout=30000);unknown(held)
        after={"canvas":held.locator("#instrument").is_visible(),"lost":held.evaluate("document.querySelector('#instrument').getContext('webgl2').isContextLost()"),"raw":raw(held),"writes":held.evaluate("qaCombined.writes"),"writable":held.evaluate("generatorInspection.writable()")}
        assert before=={"canvas":False,"lost":True,"raw":None,"writes":0,"writable":False} and after=={"canvas":True,"lost":False,"raw":None,"writes":0,"writable":False};capture(held,"24-combined-neutral")
        combined_events=held.evaluate("qaCombined.events");held.reload();wait(held);assert raw(held) is None and held.evaluate("generatorInspection.writable()");upload(held,"node22-fixture-ch2.json",True);wait_message(held,"Session restored");check_ch2(held,ch2);(out/"combined-explicit-restored.json").write_bytes(raw(held).encode());context_evidence.append(dict(case="clear-while-lost",before=before,after=after,events=combined_events,priorSHA=hs(ch2)));step("actual peer clear while GL loss conceals unknown and explicit recovery",receipt=context_evidence[-1]);combo.close()
        # Actual nonblocking consent: exact peer write/readback before trusted affirmative.
        peerctx=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);writer=peerctx.new_page();init(writer,"peer-writer");upload(writer,"node22-fixture-ch2Terminal.json",True);wait_message(writer,"Session restored");peer=peerctx.new_page();init(peer,"peer-other")
        def observe(phase):
            row={"phase":phase}
            for who,page in (("writer",writer),("peer",peer)):
                try:
                    v=raw(page);f="consent-"+phase+"-"+who+".json"
                    if v is not None:(out/f).write_bytes(v.encode())
                    q=snap(page);row[who]={"rawFile":f if v is not None else None,"rawSHA":hs(v),"rawBytes":len(v.encode()) if v is not None else None,"writable":page.evaluate("generatorInspection.writable()"),"canExport":page.evaluate("generatorInspection.canExport()"),"selected":q["state"]["focus"] if q else None,"dialog":page.evaluate("document.querySelector('#replacement-consent').open")}
                except Exception as e:row[who]={"observationError":str(e)}
            peer_evidence.append(row);print("peer observation",json.dumps(row),flush=True);return row
        try:
            prior=observe("before");assert raw(writer)==raw(peer)==ch2_terminal and prior["writer"]["writable"] and not prior["peer"]["writable"];upload(writer,"node22-fixture-known.json");wait_consent(writer)
            writer.evaluate("""k=>{const set=Storage.prototype.setItem;window.qaConsentWrites=0;Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)qaConsentWrites++;return set.call(this,x,v)}}""",key)
            echo=peer.evaluate("([k,v])=>{localStorage.setItem(k,v);return localStorage.getItem(k)}",[key,ch2]);(out/"consent-immediate-peer-echo.json").write_bytes(echo.encode());row=observe("peer-write-readback");assert echo==ch2 and row["peer"]["rawSHA"]==hs(ch2)
            writer.wait_for_function("document.querySelector('#replacement-consent').open&&!generatorInspection.writable()&&generatorInspection.snapshot()===null");seen=observe("writer-observed-before-affirmative");assert seen["writer"]["rawSHA"]==seen["peer"]["rawSHA"]==hs(ch2) and not seen["writer"]["canExport"];capture(writer,"25-peer-before")
            writer.locator("#replacement-confirm").click();writer.locator("#replacement-consent").wait_for(state="hidden");wait_message(writer,"Import canceled");unknown(writer);assert raw(writer)==raw(peer)==ch2 and writer.evaluate("qaConsentWrites===0");observe("after-refusal");capture(writer,"26-peer-after");step("actual observed peer write before trusted affirmative; no concealed mutation",sha256=hs(ch2),writes=0)
        finally:observe("terminal-or-failure")
        peerctx.close()
        # Real peer drift during context loss, deliberately hold notification
        # to prove the direct exact-raw reacquisition gate, not just event handling.
        driftctx=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);drifter=driftctx.new_page();drifter.add_init_script("""(()=>{window.qaHeld=[];window.addEventListener('storage',e=>{if(e.isTrusted&&e.key==='bts.instrument.09-06.current.v1'&&e.storageArea===localStorage){qaHeld.push({trusted:e.isTrusted,old:e.oldValue,new:e.newValue});e.stopImmediatePropagation()}},true)})()""")
        init(drifter,"gl-drift-writer");upload(drifter,"node22-fixture-ch2.json",True);wait_message(drifter,"Session restored");check_ch2(drifter,ch2);peerD=driftctx.new_page();init(peerD,"gl-drift-peer");(out/"gl-drift-prior.json").write_bytes(raw(drifter).encode())
        drifter.evaluate("""k=>{const set=Storage.prototype.setItem;window.qaDriftWrites=0;Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)qaDriftWrites++;return set.call(this,x,v)};window.qaLoss=document.querySelector('#instrument').getContext('webgl2').getExtension('WEBGL_lose_context');qaLoss.loseContext()}""",key);drifter.wait_for_function("!generatorInspection.writable()&&document.querySelector('#instrument').getContext('webgl2').isContextLost()");wait_lease_free(peerD);assert probe(peerD)
        echo=peerD.evaluate("([k,v])=>{localStorage.setItem(k,v);return localStorage.getItem(k)}",[key,ch2_terminal]);drifter.wait_for_function("qaHeld.length===1");assert echo==ch2_terminal and raw(drifter)==raw(peerD)==ch2_terminal;assert drifter.evaluate("qaHeld[0]")=={"trusted":True,"old":ch2,"new":ch2_terminal};(out/"gl-drift-peer-exact.json").write_bytes(echo.encode())
        # The first public geometry observation while native GL is still lost
        # independently compares live bytes, even with notification held.
        prior_observation=drifter.evaluate("""()=>{const c=document.querySelector('#instrument'),before={lost:c.getContext('webgl2').isContextLost(),label:document.querySelector('#focus-state').textContent};const metrics=generatorInspection.metrics();return {before,metrics,snapshot:generatorInspection.snapshot(),preview:generatorInspection.preview(),receipt:generatorInspection.receipt(),report:generatorInspection.report(),profile:generatorInspection.profile(),hit:generatorInspection.lastHit(),input:generatorInspection.lastInput(),project:generatorInspection.project('port_ch2'),canExport:generatorInspection.canExport(),canImport:generatorInspection.canImport(),canRepair:generatorInspection.canRepair(),writable:generatorInspection.writable(),busy:generatorInspection.busy(),corrupt:generatorInspection.corrupt(),after:{lost:c.getContext('webgl2').isContextLost(),graphics:c.dataset.unrecoveredGraphics,label:document.querySelector('#focus-state').textContent,sourceLabel:document.querySelector('#source-hit').textContent,event:document.querySelector('#event').textContent,writes:qaDriftWrites}}}""")
        (out/"gl-drift-before-restore-observation.json").write_text(json.dumps(prior_observation,indent=2));print("actual exact held-notification observation before native restore",json.dumps(prior_observation),flush=True)
        assert prior_observation["before"]["lost"] and prior_observation["after"]=={"lost":True,"graphics":"held","label":"Unknown saved state","sourceLabel":"No recovered control or named port selection","event":"Current saved state unavailable; no recovered outputs or waveform. Reload required.","writes":0}
        assert all(prior_observation[x] is None for x in ("snapshot","preview","receipt","report","profile","hit","input","project")) and not any(prior_observation[x] for x in ("canExport","canImport","canRepair","writable","busy","corrupt"))
        assert prior_observation["metrics"]["focus"] is None and prior_observation["metrics"]["sourceBodyUUID"] is None and prior_observation["metrics"]["controls"] is None
        unknown(drifter,held=True);assert raw(drifter)==raw(peerD)==ch2_terminal and probe(peerD);capture(drifter,"27a-GL-peer-unknown-before-restore")
        drifter.evaluate("qaLoss.restoreContext()");drifter.wait_for_function("!document.querySelector('#instrument').getContext('webgl2').isContextLost()&&document.querySelector('#instrument').dataset.unrecoveredGraphics==='clear'&&generatorInspection.snapshot()===null",timeout=30000);unknown(drifter);assert drifter.evaluate("qaDriftWrites===0") and raw(drifter)==raw(peerD)==ch2_terminal and probe(peerD);(out/"gl-drift-after-restore.json").write_bytes(raw(drifter).encode());capture(drifter,"27-GL-peer-unknown")
        drifter.reload();wait(drifter);assert exact(drifter,"ch2Terminal")==raw(drifter) and drifter.evaluate("generatorInspection.writable()");(out/"gl-drift-explicit-reload.json").write_bytes(raw(drifter).encode());capture(drifter,"28-GL-peer-fresh");context_evidence.append(dict(case="held-notification",priorSHA=hs(ch2),peerSHA=hs(echo),afterSHA=hs(ch2_terminal),trustedHeld=True,unknownBeforeRestore=prior_observation,unknown=True,writes=0,freshSHA=hs(raw(drifter))));step("actual raw drift during GL loss refuses silent adoption until fresh page",receipt=context_evidence[-1]);driftctx.close()
        # Actual source dial interruption: same-body canonical state, no fake waveform/record.
        mlctx=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);ml=mlctx.new_page();init(ml,"motion-loss");upload(ml,"node22-fixture-ch2.json",True);wait_message(ml,"Session restored");check_ch2(ml,ch2);pose(ml,"controls");target=fit_target(ml,"front_dial",[0,0,0]);body=metrics(ml)["sourceBodyUUID"]
        ml.evaluate("""()=>{const raf=window.requestAnimationFrame,gl=document.querySelector('#instrument').getContext('webgl2');window.qaML={count:0,ext:gl.getExtension('WEBGL_lose_context'),restore:()=>{window.requestAnimationFrame=raf}};window.requestAnimationFrame=function(cb){if(cb.name!=='orderedTick'||qaML.count)return raf.call(window,cb);return raf.call(window,t=>{cb(t);qaML.count++;qaML.ext.loseContext()})}}""");ml.mouse.click(*target["point"]);ml.wait_for_function("qaML.count===1&&!generatorInspection.writable()&&document.querySelector('#instrument').getContext('webgl2').isContextLost()");ml.evaluate("qaML.restore()");loss_raw=raw(ml);assert st(ml)["channels"]["CH2"]["frequencyHz"]==1100 and metrics(ml)["sourceBodyUUID"]==body;(out/"motion-loss-prior.json").write_bytes(loss_raw.encode())
        ml.evaluate("qaML.ext.restoreContext()");ml.wait_for_function("generatorInspection.writable()",timeout=30000);wait(ml);assert raw(ml)==loss_raw and metrics(ml)["sourceBodyUUID"]==body;g=metrics(ml)["controls"]["front_dial"];assert abs(g["pose"]["rotation"]-.12)<1e-9;download(ml,"#export","motion-loss-restored.json");assert (out/"motion-loss-restored.json").read_text()==loss_raw;capture(ml,"29-motion-loss-canonical");step("actual source dial interrupted, exact saved canonical pose recovered",sha256=hs(loss_raw),bodyUID=body,control=g);mlctx.close()
        capctx=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);cap=capctx.new_page();init(cap,"cap");upload(cap,"node22-fixture-cap.json",True);wait_message(cap,"Session restored");assert len(snap(cap)["journal"])==125;old=raw(cap);action(cap,"capture");assert raw(cap)==old and "recovery reserve" in cap.locator("#event").inner_text();recover(cap);assert exact(cap,"capTerminal")==raw(cap);download(cap,"#export","cap-terminal-session.json");capture(cap,"30-terminal-cap");step("actual journal cap recovery reserve both outputs and power off",events=128);capctx.close()
        recover(p);prior=raw(p);p.locator("#new-btn").click();wait_consent(p);decide(p,False);assert raw(p)==prior
        watch_replacement(p,"New dry generator record started");p.locator("#new-btn").click();wait_consent(p);decide(p,True);wait_message(p,"New dry generator record started");empty=exact(p,"empty");new_record=replacement_receipt(p,"new",prior.encode(),empty);download(p,"#export","new-generator-record.json");capture(p,"31-new-canonical");step("actual terminal new explicit cancel and canonical start",receipt=new_record)

        for version in ("node22","node24"):
            roundctx=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);rp=roundctx.new_page();init(rp,version+"-roundtrip");upload(rp,version+"-fixture-ch2.json",True);wait_message(rp,"Session restored");check_ch2(rp,ch2);download(rp,"#export",version+"-browser-roundtrip-ch2.json");capture(rp,"32-"+version+"-roundtrip");recover(rp);assert raw(rp)==ch2_terminal;download(rp,"#export",version+"-browser-roundtrip-ch2Terminal.json");step("actual "+version+" exact fixture and canonical roundtrip",activeSHA=hs(ch2),terminalSHA=hs(ch2_terminal));roundctx.close()
        # Byte-bound original solver: an exact first response with a poison
        # subsequent hypothetical response and a separate bad first response.
        original_solver=(Path(args.public)/"equipment-prototypes/09-06/current/solver.mjs").read_bytes();poison_prefix=b'throw new Error("Unverified second URL execution");';poison=poison_prefix+b' '*(len(original_solver)-len(poison_prefix));assert len(poison)==len(original_solver) and sha(poison)!=sha(original_solver)
        scm=browser.new_context(viewport={"width":1100,"height":900});good=scm.new_page();module_responses=[]
        def second_poison(route):
            body=original_solver if not module_responses else poison;module_responses.append(dict(url=route.request.url,sha256=sha(body),bytes=len(body)));route.fulfill(status=200,content_type="text/javascript",body=body)
        good.route("**/solver.mjs",second_poison);init(good,"source-byte-bound");assert good.evaluate("generatorInspection.writable()") and len(module_responses)==1 and raw(good) is None and module_responses[0]["sha256"]==sha(original_solver)
        module_evidence.append(dict(case="valid-first-poison-next",responses=module_responses,sourceSHA=sha(original_solver),poisonSHA=sha(poison),ready=True,writable=True));step("actual source solver executed exact verified Blob with one network response",receipt=module_evidence[-1]);scm.close()
        badctx=browser.new_context(viewport={"width":1100,"height":900});srcbad=badctx.new_page();negative_responses=[]
        def poison_first(route):negative_responses.append(dict(url=route.request.url,sha256=sha(poison),bytes=len(poison)));route.fulfill(status=200,content_type="text/javascript",body=poison)
        srcbad.route("**/solver.mjs",poison_first);srcbad.on("pageerror",lambda e:errors.append(str(e)));srcbad.on("request",lambda r:requests.append(r.url));srcbad.on("requestfailed",lambda r:provenance(dict(kind="browser-requestfailed",url=r.url,failure=r.failure,resourceType=r.resource_type,page=srcbad.url)));srcbad.on("console",lambda msg:provenance(dict(kind="console",page="poison-first",type=msg.type,text=msg.text,location=msg.location)));srcbad.on("response",lambda r:provenance(dict(kind="browser-response",url=r.url,status=r.status,method=r.request.method,resourceType=r.request.resource_type,page=srcbad.url)))
        srcbad.goto(url,wait_until="domcontentloaded");srcbad.wait_for_function("document.querySelector('#authority').textContent.includes('Source digest mismatch')");assert len(negative_responses)==1 and raw(srcbad) is None and srcbad.evaluate("typeof window.generatorInspection==='undefined'") and not srcbad.evaluate("async k=>(await navigator.locks.query()).held.some(l=>l.name===k)",key);assert srcbad.locator('[data-act="power"]').is_disabled() and srcbad.locator("#export").is_disabled();capture(srcbad,"33-source-digest-refused");module_evidence.append(dict(case="poison-first",responses=negative_responses,poisonSHA=sha(poison),ready=False,writable=False,raw=None,authority=srcbad.locator("#authority").inner_text()));step("actual incorrect solver response refused before writer",receipt=module_evidence[-1]);badctx.close()
        profilectx=browser.new_context(viewport={"width":1100,"height":900});badprofile=profilectx.new_page();profile_witness=(Path(args.public)/"equipment-prototypes/09-06/current/observed-runtime-chrome158.json").read_bytes();changed=bytearray(profile_witness);changed[947]^=1;changed=bytes(changed);assert len(changed)==len(profile_witness) and sha(changed)!=sha(profile_witness)
        profile_responses=[]
        def poison_profile(route):
            profile_responses.append(dict(url=route.request.url,sha256=sha(changed),bytes=len(changed)));route.fulfill(status=200,content_type="application/json",body=changed)
        badprofile.route("**/observed-runtime-chrome158.json",poison_profile);badprofile.on("pageerror",lambda e:errors.append(str(e)));badprofile.on("request",lambda r:requests.append(r.url));badprofile.on("requestfailed",lambda r:provenance(dict(kind="browser-requestfailed",url=r.url,failure=r.failure,resourceType=r.resource_type,page=badprofile.url)));badprofile.on("console",lambda msg:provenance(dict(kind="console",page="poison-profile",type=msg.type,text=msg.text,location=msg.location)));badprofile.on("response",lambda r:provenance(dict(kind="browser-response",url=r.url,status=r.status,method=r.request.method,resourceType=r.request.resource_type,page=badprofile.url)))
        badprofile.goto(url,wait_until="domcontentloaded");badprofile.wait_for_function("document.querySelector('#authority').textContent.includes('Source digest mismatch')");assert len(profile_responses)==1 and raw(badprofile) is None and badprofile.evaluate("typeof window.generatorInspection==='undefined'") and not badprofile.evaluate("async k=>(await navigator.locks.query()).held.some(l=>l.name===k)",key)
        for sel in ('[data-act="power"]','#export','#export-waveform','#export-reference','#export-reference-ch2'):assert badprofile.locator(sel).is_disabled()
        capture(badprofile,"34-profile-digest-refused");module_evidence.append(dict(case="poison-observed-runtime-profile",responses=profile_responses,sourceSHA=sha(profile_witness),poisonSHA=sha(changed),ready=False,writable=False,raw=None,authority=badprofile.locator("#authority").inner_text()));step("actual incorrect observed profile source bytes refused before writer",receipt=module_evidence[-1]);profilectx.close()
        # Exact asynchronous digest gate: a trusted runtime diagnostic export
        # potentially awaited two real digest promises when a peer replaced
        # the saved raw. The writer must observe lost authority before release.
        exportctx=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);ew=exportctx.new_page();init(ew,"export-stale-writer");upload(ew,"node22-fixture-ch2Terminal.json",True);wait_message(ew,"Session restored");assert exact(ew,"ch2Terminal")==raw(ew)
        ep=exportctx.new_page();init(ep,"export-stale-peer");prior_export=raw(ew);replacement_export=(out/"node22-fixture-knownTerminal.json").read_text();assert raw(ep)==prior_export and prior_export!=replacement_export and ew.evaluate("generatorInspection.writable()") and not ep.evaluate("generatorInspection.writable()") and not probe(ep)
        stale_downloads=[];ew.on("download",lambda d:stale_downloads.append(d.suggested_filename))
        (out/"export-stale-before.json").write_bytes(prior_export.encode())
        ew.evaluate("""k=>{const sub=crypto.subtle,digest=sub.digest,own=Object.getOwnPropertyDescriptor(sub,'digest'),set=Storage.prototype.setItem,button=document.querySelector('#export-waveform');const q={calls:[],releases:[],hashes:[],trusted:null,writes:0,released:false};window.qaStaleExport=q;
          Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)q.writes++;return set.call(this,x,v)};
          button.addEventListener('click',e=>{q.trusted={trusted:e.isTrusted,target:e.target===button,detail:e.detail}},{capture:true,once:true});
          Object.defineProperty(sub,'digest',{configurable:true,writable:true,value:function(alg,data){const b=ArrayBuffer.isView(data)?new Uint8Array(data.buffer,data.byteOffset,data.byteLength):new Uint8Array(data),prefix=new TextDecoder().decode(b.slice(0,80));if(!prefix.startsWith('{"schema":"bts.analog-waveform.v1"')&&!prefix.startsWith('time_s,CH2_V'))return digest.call(this,alg,data);if(q.calls.length>=2)throw Error('Unexpected additional export digest');const real=digest.call(this,alg,data),i=q.calls.length;q.calls.push({algorithm:alg,bytes:b.byteLength,prefix});return new Promise((resolve,reject)=>q.releases.push(()=>real.then(v=>{q.hashes[i]=Array.from(new Uint8Array(v),x=>x.toString(16).padStart(2,'0')).join('');resolve(v)},reject)))}});q.release=()=>{if(own)Object.defineProperty(sub,'digest',own);else delete sub.digest;const restored=sub.digest===digest;q.released=true;for(const f of q.releases)f();return restored}}""",key)
        ew.locator("#export-waveform").click();ew.wait_for_function("qaStaleExport.calls.length===2&&document.querySelector('#export-waveform').disabled")
        pending_export=ew.evaluate("()=>({trusted:qaStaleExport.trusted,calls:qaStaleExport.calls,writes:qaStaleExport.writes,owner:generatorInspection.writable(),profile:generatorInspection.profile(),disabled:document.querySelector('#export-waveform').disabled,released:qaStaleExport.released})")
        assert pending_export["trusted"]["trusted"] and pending_export["trusted"]["target"] and pending_export["trusted"]["detail"]>=1 and pending_export["owner"] and pending_export["profile"] and pending_export["disabled"] and not pending_export["released"] and pending_export["writes"]==0 and raw(ew)==prior_export
        assert [x["algorithm"] for x in pending_export["calls"]]==["SHA-256","SHA-256"] and pending_export["calls"][0]["prefix"].startswith('{"schema":"bts.analog-waveform.v1"') and pending_export["calls"][1]["prefix"].startswith("time_s,CH2_V")
        echoed=ep.evaluate("([k,v])=>{localStorage.setItem(k,v);return localStorage.getItem(k)}",[key,replacement_export]);assert echoed==replacement_export and raw(ep)==replacement_export
        (out/"export-stale-peer-exact.json").write_bytes(echoed.encode())
        ew.wait_for_function("!generatorInspection.writable()&&generatorInspection.snapshot()===null&&generatorInspection.profile()===null")
        unknown(ew);wait_lease_free(ep);assert probe(ep) and raw(ew)==raw(ep)==replacement_export and not stale_downloads and not ew.evaluate("qaStaleExport.released")
        saw_export=ew.evaluate("()=>({writable:generatorInspection.writable(),profile:generatorInspection.profile(),canExport:generatorInspection.canExport(),event:document.querySelector('#event').textContent,writes:qaStaleExport.writes,released:qaStaleExport.released})");capture(ew,"35-stale-export-before-release")
        assert ew.evaluate("qaStaleExport.release()") is True;ew.wait_for_function("qaStaleExport.hashes.filter(Boolean).length===2");wait_message(ew,"Stored record unavailable");ew.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(true)))")
        unknown(ew);assert not stale_downloads and raw(ew)==raw(ep)==replacement_export and ew.evaluate("qaStaleExport.writes===0")
        after_export=ew.evaluate("()=>({writable:generatorInspection.writable(),profile:generatorInspection.profile(),canExport:generatorInspection.canExport(),event:document.querySelector('#event').textContent,writes:qaStaleExport.writes,released:qaStaleExport.released,hashes:qaStaleExport.hashes})")
        assert after_export["hashes"][0] and after_export["hashes"][1] and all(len(x)==64 for x in after_export["hashes"]);capture(ew,"36-stale-export-after-refusal")
        (out/"export-stale-after-refusal.json").write_bytes(raw(ew).encode());ew.reload();wait(ew);assert exact(ew,"knownTerminal")==raw(ew) and ew.evaluate("generatorInspection.writable()") and not stale_downloads
        (out/"export-stale-fresh-reload.json").write_bytes(raw(ew).encode())
        stale_receipt=dict(priorSHA=hs(prior_export),peerSHA=hs(replacement_export),pending=pending_export,beforeDigestRelease=saw_export,afterDigestRelease=after_export,downloads=stale_downloads,writerAfterFreshReload=ew.evaluate("generatorInspection.writable()"),freshSHA=hs(raw(ew)),nativeDigestRestored=True)
        (out/"export-stale-receipt.json").write_text(json.dumps(stale_receipt,indent=2));step("actual stale asynchronous runtime diagnostic export refused after peer write and owner loss",receipt=stale_receipt);exportctx.close()
        ctx.close();browser.close();assert not errors and not dialogs,(errors,dialogs);assert all(x.startswith(base) or x.startswith("blob:") for x in requests),requests;step("no page errors or external asset requests",requests=len(requests))
except Exception:
    (out/"failure.txt").write_text(traceback.format_exc());raise
finally:
    (out/"evidence.json").write_text(json.dumps(dict(events=events,screens=screens,errors=errors,requests=requests,console=console,dialogs=dialogs,decisions=decisions,startup=startup,layout=layout,metricEvidence=metric_evidence,chartEvidence=chart_evidence,replacementEvidence=replacement_evidence,contextEvidence=context_evidence,peerEvidence=peer_evidence,moduleEvidence=module_evidence,rawRestorations=raw_restorations),indent=2));server.shutdown()
