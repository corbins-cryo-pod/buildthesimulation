"""Exact source RIE dry-state actual browser evidence. No live process operation."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread,Lock
import argparse,json,math,hashlib,traceback,struct
from PIL import Image,ImageStat
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser();parser.add_argument("--chrome",required=True);parser.add_argument("--public",default="public");parser.add_argument("--out",required=True)
args=parser.parse_args();out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
response_lock=Lock()
def provenance(row):
    with response_lock,(out/"responses.jsonl").open("a",encoding="utf-8") as f:f.write(json.dumps(row,ensure_ascii=False)+"\n")
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
    def log_request(self,code="-",size="-"):
        provenance(dict(kind="http",url="http://"+str(self.headers.get("Host"))+self.path,method=self.command,status=int(code) if str(code).isdigit() else str(code)))
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(Path(args.public).resolve())));Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}";url=base+"/equipment-prototypes/04-01/current/";key="bts.instrument.04-01.current.v1"
events=[];screens=[];errors=[];requests=[];console=[];dialogs=[];decisions=[];peer_evidence=[];restorations=[];layout=[];startup=[];metric_evidence=[];chart_evidence=[];context_authority=[];module_evidence=[];replacement_evidence=[]
def sha(b):return hashlib.sha256(b).hexdigest()
def hashraw(s):return sha(s.encode()) if s is not None else None
def step(title,**facts):events.append(dict(step=title,**facts));print(title,json.dumps(facts,ensure_ascii=False),flush=True)
def snap(p):return p.evaluate("rieInspection.snapshot()")
def metrics(p):return p.evaluate("rieInspection.metrics()")
def raw(p):return p.evaluate("(k)=>localStorage.getItem(k)",key)
def wait(p):p.wait_for_function("window.rieInspection!==undefined&&!rieInspection.busy()",timeout=30000)
def capture(p,name,selector=None):
    path=out/(name+".png")
    if selector:p.locator(selector).screenshot(path=path)
    else:p.screenshot(path=path,full_page=True)
    with Image.open(path) as im:
        rgb=im.convert("RGB");std=ImageStat.Stat(rgb).stddev
        screens.append(dict(name=name,width=rgb.width,height=rgb.height,stddev=std,sha256=sha(path.read_bytes())))
        assert rgb.width>300 and rgb.height>300 and max(std)>5,(name,rgb.size,std)
def init(p,label):
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.on("request",lambda r:requests.append(r.url))
    p.on("response",lambda r:provenance(dict(kind="browser-response",url=r.url,status=r.status,method=r.request.method,resourceType=r.request.resource_type,page=p.url)))
    p.on("requestfailed",lambda r:provenance(dict(kind="browser-requestfailed",url=r.url,failure=r.failure,resourceType=r.resource_type,page=p.url)))
    def log(m):
        row=dict(kind="console",page=label,type=m.type,text=m.text,location=m.location);console.append(row);provenance(row)
    p.on("console",log)
    def native(d):dialogs.append(d.message);errors.append("Unexpected native dialog: "+d.message);d.dismiss()
    p.on("dialog",native)
    try:
        p.goto(url,wait_until="domcontentloaded");wait(p);p.evaluate("document.fonts.ready");p.locator(".source-photo img").scroll_into_view_if_needed();p.wait_for_function("(()=>{const i=document.querySelector('.source-photo img');return i.complete&&i.naturalWidth>0&&i.naturalHeight>0})()");photo=p.locator(".source-photo img").evaluate("i=>({width:i.naturalWidth,height:i.naturalHeight,src:i.getAttribute('src')})");p.evaluate("window.scrollTo(0,0)");startup.append(dict(label=label,ready=True,authority=p.locator("#authority").inner_text(),photo=photo))
    except Exception:
        startup.append(dict(label=label,ready=False,authority=p.locator("#authority").inner_text(timeout=2000)));p.screenshot(path=out/("startup-failed-"+label+".png"),full_page=True);(out/("startup-failed-"+label+".html")).write_text(p.content());raise
def pose(p,n):p.locator(f'[data-pose="{n}"]').click();wait(p)
def action(p,n):p.locator(f'[data-act="{n}"]').click();wait(p)
def state(p):return snap(p)["state"]
def exact(p,n):
    v=raw(p);assert v==(out/("node22-fixture-"+n+".json")).read_text()==(out/("node24-fixture-"+n+".json")).read_text(),n
    return v
def download(p,selector,n):
    with p.expect_download() as d:p.locator(selector).click()
    d.value.save_as(out/n)
def hover_target(p,n,local):
    p.locator("#instrument").scroll_into_view_if_needed()
    target=p.evaluate("""([n,local])=>{const c=document.querySelector('#instrument'),point=rieInspection.project(n,local),r=c.getBoundingClientRect(),[x,y]=point;return {point,canvas:{x:r.x,y:r.y,width:r.width,height:r.height},ndc:[2*(x-r.x)/r.width-1,1-2*(y-r.y)/r.height],inner:[innerWidth,innerHeight],owns:document.elementFromPoint(x,y)===c}}""",[n,local])
    x,y=target["point"];assert target["owns"] and all(abs(v)<1 for v in target["ndc"]) and 0<x<target["inner"][0] and 0<y<target["inner"][1],target;return target
def model_click(p,name,local,expected=None,payload=None,pending_side=None):
    target=hover_target(p,name,local);before=raw(p);prev=snap(p);before_count=len(prev["journal"])
    p.evaluate("""()=>{const c=document.querySelector('#instrument');window.qaPointer=[];for(const type of ['pointerdown','pointerup'])c.addEventListener(type,e=>qaPointer.push({type:e.type,trusted:e.isTrusted,target:e.target===c,owned:document.elementFromPoint(e.clientX,e.clientY)===c,pointerType:e.pointerType,point:[e.clientX,e.clientY]}),{capture:true,once:true})}""")
    p.mouse.click(*target["point"]);wait(p);after=raw(p);cur=snap(p);ptr=p.evaluate("qaPointer")
    facts=dict(name=name,local=local,target=target,pointer=ptr,beforeSHA256=hashraw(before),afterSHA256=hashraw(after),paired=p.evaluate("rieInspection.paired()"),journalBefore=before_count,journalAfter=len(cur["journal"]),lastInput=p.evaluate("rieInspection.lastInput()"))
    print("actual source pointer receipt",json.dumps(facts),flush=True)
    assert [e["type"] for e in ptr]==["pointerdown","pointerup"] and all(e["trusted"] and e["target"] and e["owned"] and e["pointerType"]=="mouse" and math.dist(e["point"],target["point"])<=math.sqrt(2) for e in ptr),facts
    if expected is None:assert before==after and cur==prev and facts["paired"]==pending_side,facts
    else:
        assert len(cur["journal"])==before_count+1 and cur["journal"][-1]["type"]==expected and cur["journal"][-1]["payload"]==payload,facts
        assert facts["paired"] is None and name in facts["lastInput"]
    step("trusted source pointer "+name,**facts)
def pairing(p,order=("a","b")):
    for side in order:action(p,"pair-"+side)
def recover(p):
    s=state(p)
    if s["held"]:action(p,"release")
    s=state(p)
    if s["custody"]=="stage":
        if not s["hoistOpen"]:pairing(p)
        action(p,"return");pairing(p)
    elif s["hoistOpen"]:pairing(p)
    s=state(p);assert s["custody"]=="tray" and not s["hoistOpen"] and not s["held"]
def watch(p):
    p.evaluate("""()=>{const real=window.requestAnimationFrame;window.qaMotion={frames:[],injected:false,restore:()=>{window.requestAnimationFrame=real}};window.requestAnimationFrame=function(cb){if(cb.name!=='orderedTick')return real.call(window,cb);return real.call(window,time=>{const before=rieInspection.busy(),tx=qaMotion.injected?time:-1;qaMotion.injected=true;cb(tx);const after=rieInspection.busy(),g=rieInspection.metrics();if(before||after)qaMotion.frames.push({time:tx,before,after,uid:g.waferUUID,world:g.waferWorld,hoistY:g.hoistY,hoistAngle:g.hoistAngle})})}}""")
def motion_receipt(p,name,what,expected,uid):
    p.evaluate("qaMotion.restore()");frames=p.evaluate("qaMotion.frames");(out/(name+"-frames.json")).write_text(json.dumps(frames,indent=2));assert frames and frames[0]["time"]==-1 and all(f["uid"]==uid for f in frames)
    assert len(frames)>=2*len(expected)+1
    def motion_values(f):return [f["hoistY"],f["hoistAngle"]] if what=="hoist" else f["world"]
    exacts=[];cursor=0
    for dest in expected:
        n=next((i for i in range(cursor,len(frames)) if frames[i]["after"] and math.dist(motion_values(frames[i]),dest)<1e-9),None);assert n is not None,(name,dest,frames)
        exacts.append({"index":n,"expected":dest,"actual":frames[n]});cursor=n+1
    (out/(name+"-endpoints.json")).write_text(json.dumps(exacts,indent=2));step("actual ordered motion "+name,kind=what,frames=len(frames),endpoints=exacts,uid=uid)
def viewport(p,name,screen):
    q=p.evaluate("""()=>{const r=document.documentElement,b=document.body;return {clientWidth:r.clientWidth,scrollWidth:r.scrollWidth,bodyScroll:b.scrollWidth,scrollX,innerWidth,visualWidth:visualViewport.width}}""");layout.append(dict(name=name,**q));capture(p,screen);assert q["clientWidth"]==q["scrollWidth"] and q["bodyScroll"]<=q["clientWidth"] and q["scrollX"]==0,q;step("strict actual viewport "+name,layout=q)
def source_corners():
    g=json.loads((Path(args.public)/"equipment-assets/04-01/instrument.gltf").read_text());v=[]
    for n in g["nodes"]:
        if "mesh" not in n:continue
        for p in g["meshes"][n["mesh"]]["primitives"]:
            a=g["accessors"][p["attributes"]["POSITION"]];lo,hi=a["min"],a["max"]
            for x in [lo[0],hi[0]]:
                for y in [lo[1],hi[1]]:
                    for z in [lo[2],hi[2]]:v.append([n["name"],[x,y,z]])
    for x in [-.125,.125]:
        for y in [0,1.031]:
            for z in [-.115,.115]:v.append(["Authored_staging_support",[x,y,z]])
    return v
METRIC_W,METRIC_H=1600,1340
METRIC_POSES={"overall":([2.2,1.79,2.7],[.11,.9,.10]),"front":([.11,.9,3.8],[.11,.9,.10]),"rear":([.11,.9,-3.8],[.11,.9,.10]),"side":([3.8,.9,.10],[.11,.9,.10]),"installation":([-2.1,1.71,2.65],[.11,.9,.10])}
def norm(v):q=math.sqrt(sum(t*t for t in v));return [t/q for t in v]
def cross(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
def metric(p,name,screen,macro=False):
    canvas=p.locator("#instrument");old=p.viewport_size;style=canvas.get_attribute("style")
    try:
        p.set_viewport_size({"width":1840,"height":1500});p.evaluate("window.scrollTo(0,0)")
        canvas.evaluate("c=>{c.style.cssText='position:fixed;left:120px;top:80px;width:1600px;height:1340px;margin:0;padding:0;border:0;z-index:2147483000;box-sizing:border-box'}")
        p.wait_for_function("(()=>{const c=document.querySelector('#instrument'),r=c.getBoundingClientRect(),g=c.getContext('webgl2');return r.width===1600&&r.height===1340&&c.width===1600&&c.height===1340&&g.drawingBufferWidth===1600&&g.drawingBufferHeight===1340})()",timeout=15000)
        rect=canvas.evaluate("""c=>{const r=c.getBoundingClientRect(),g=c.getContext('webgl2'),s=getComputedStyle(c),xs=[r.left+.5,r.left+r.width/2,r.right-.5],ys=[r.top+.5,r.top+r.height/2,r.bottom-.5];return {x:r.x,y:r.y,width:r.width,height:r.height,bufferWidth:g.drawingBufferWidth,bufferHeight:g.drawingBufferHeight,canvasWidth:c.width,canvasHeight:c.height,dpr:devicePixelRatio,scrollX,scrollY,border:[s.borderLeftWidth,s.borderTopWidth,s.borderRightWidth,s.borderBottomWidth],padding:[s.paddingLeft,s.paddingTop,s.paddingRight,s.paddingBottom],ownership:xs.flatMap(x=>ys.map(y=>document.elementFromPoint(x,y)===c))}}""")
        base_node="Authored_100mm_scale_group" if macro else "Authored_source_wafer_datum";points=p.evaluate("([n,pts])=>pts.map(v=>rieInspection.project(n,v))",[base_node,[[0,0,0],[1,0,0],[0,1,0],[0,0,1]]]);vec=[[points[i][k]-points[0][k] for k in (0,1)] for i in (1,2,3)];scale=[math.sqrt(sum(v[k]**2 for v in vec)) for k in (0,1)];width=.54 if macro else 2.9;expected=METRIC_W/width
        facts={"name":name,"screen":screen,"rect":rect,"widthM":width,"expectedPixelsPerUnit":expected,"projectedBasis":points,"projectedPixelsPerUnitXY":scale}
        if not macro:
            corners=source_corners();vals=p.evaluate("a=>a.map(([n,v])=>rieInspection.project(n,v))",corners);facts["sourceCorners"]=len(vals);facts["sourceBounds"]=[min(v[0] for v in vals),min(v[1] for v in vals),max(v[0] for v in vals),max(v[1] for v in vals)]
            pos,center=METRIC_POSES[name];f=norm([center[i]-pos[i] for i in range(3)]);right=norm(cross(f,[0,1,0]));up=cross(right,f);facts["expectedDelta"]=[[expected*right[i],-expected*up[i]] for i in range(3)]
        else:
            ticks=p.evaluate("a=>a.map(n=>rieInspection.project(n))",["Authored_100mm_tick_0","Authored_100mm_tick_1"]);facts["ticks"]=ticks;facts["tickPixels"]=math.dist(*ticks);facts["waferScale"]=metrics(p)["waferScale"]
        metric_evidence.append(facts);capture(p,screen,"#instrument");facts["png"]={k:screens[-1][k] for k in ("width","height","sha256")}
        assert rect["x"]==120 and rect["y"]==80 and rect["width"]==rect["bufferWidth"]==rect["canvasWidth"]==1600 and rect["height"]==rect["bufferHeight"]==rect["canvasHeight"]==1340 and rect["dpr"]==1 and rect["scrollX"]==rect["scrollY"]==0 and len(rect["ownership"])==9 and all(rect["ownership"]) and rect["border"]==rect["padding"]==["0px"]*4
        assert facts["png"]["width"]==1600 and facts["png"]["height"]==1340 and all(abs(v-expected)<.002 for v in scale)
        if not macro:
            x0,y0,x1,y1=facts["sourceBounds"];assert facts["sourceCorners"]==632 and 121<x0<x1<1719 and 81<y0<y1<1419,facts
            assert all(abs(vec[i][k]-facts["expectedDelta"][i][k])<.002 for i in range(3) for k in range(2)),facts
        else:
            assert facts["waferScale"]==[.1,.001,.1] and abs(facts["tickPixels"]-expected*.1)<.002 and metrics(p)["scaleVisible"]
            im=Image.open(out/(screen+".png")).convert("RGB");name2="Authored_100mm_label";w,h=.13,.027
            q=p.evaluate("([n,pts])=>pts.map(v=>rieInspection.project(n,v))",[name2,[[-w/2,h/2,0],[w/2,h/2,0],[-w/2,-h/2,0],[w/2,-h/2,0]]]);q=[[v[0]-rect["x"],v[1]-rect["y"]] for v in q];tl,tr,bl,br=q;bounds=[min(v[0] for v in q),min(v[1] for v in q),max(v[0] for v in q),max(v[1] for v in q)]
            pw=max(1,round(math.dist(tl,tr)));ph=max(1,round(math.dist(tl,bl)));affine=((tr[0]-tl[0])/pw,(bl[0]-tl[0])/ph,tl[0],(tr[1]-tl[1])/pw,(bl[1]-tl[1])/ph,tl[1]);crop=im.transform((pw,ph),Image.Transform.AFFINE,affine,resample=Image.Resampling.BILINEAR);file=screen+"-100mm-label-actual.png";crop.save(out/file)
            bright=lambda v:v[0]>=175 and v[1]>=150 and v[2]>=115;dark=lambda v:max(v)<=80
            xy=[(x,y) for y in range(2,ph-2) for x in range(2,pw-2) if bright(crop.getpixel((x,y)))];gh=(max(y for x,y in xy)-min(y for x,y in xy)+1) if xy else 0;dk=sum(dark(crop.getpixel((x,y))) for y in range(2,ph-2) for x in range(2,pw-2))/max(1,(pw-4)*(ph-4))
            facts["label"]={"bounds":bounds,"quad":q,"crop":file,"sha256":sha((out/file).read_bytes()),"glyphHeight":gh,"darkFraction":dk}
            samples=[]
            def sample(n,local):
                q=p.evaluate("([n,v])=>rieInspection.project(n,v)",[n,local]);xy=[q[0]-rect["x"],q[1]-rect["y"]];ix,iy=map(round,xy);pixels=[im.getpixel((a,b)) for a in range(ix-1,ix+2) for b in range(iy-1,iy+2)];samples.append(dict(name=n,local=local,xy=xy,pixels=pixels,bright=sum(bright(v) for v in pixels)))
            for i in range(11):sample("Authored_100mm_bar",[-.045+i*.009,0,.00005])
            for n in ["Authored_100mm_tick_0","Authored_100mm_tick_1"]:
                for y in [-.003,0,.003]:sample(n,[0,y,.00005])
            facts["barSamples"]=samples;assert len(samples)==17 and all(v["bright"]>=3 for v in samples),samples
            assert 1<bounds[0]<bounds[2]<1599 and 1<bounds[1]<bounds[3]<1339 and gh>=14 and dk>=.4,facts
        step("actual fixed-scale metric "+name,metric=facts)
    finally:
        canvas.evaluate("(c,old)=>old===null?c.removeAttribute('style'):c.setAttribute('style',old)",style);p.set_viewport_size(old);wait(p);assert canvas.get_attribute("style")==style
def chart(p,name):
    svg=p.locator("#section");svg.scroll_into_view_if_needed();p.evaluate("document.fonts.ready");before=raw(p)
    q=svg.evaluate("""e=>{const rec=r=>({x:r.x,y:r.y,width:r.width,height:r.height});return {svg:rec(e.getBoundingClientRect()),view:rec(e.viewBox.baseVal),theme:document.documentElement.dataset.theme,nodes:[...e.querySelectorAll('text')].map(t=>({text:t.textContent,box:rec(t.getBBox()),screen:rec(t.getBoundingClientRect())})),points:e.querySelector('polyline.trace')?.getAttribute('points'),fontReady:document.fonts.status==='loaded'}}""")
    f="strip-native-"+name+".png";svg.screenshot(path=out/f,scale="css");with_image=Image.open(out/f);row=dict(name=name,rawBefore=hashraw(before),rawAfter=hashraw(raw(p)),png={"file":f,"width":with_image.width,"height":with_image.height,"sha256":sha((out/f).read_bytes())},**q);chart_evidence.append(row);(out/"chart-evidence.json").write_text(json.dumps(chart_evidence,indent=2))
    assert before==raw(p) and q["fontReady"] and q["theme"] in ("dark","light")
    assert [v["text"] for v in q["nodes"]]==["Local strip · center row","Depth (nm)","0","50","−50","0","+50","Local x (µm) · not wafer-scale"]
    assert len(q["points"].split())==101
    def disjoint(a,b):return a["x"]+a["width"]<b["x"] or b["x"]+b["width"]<a["x"] or a["y"]+a["height"]<b["y"] or b["y"]+b["height"]<a["y"]
    for i,n in enumerate(q["nodes"]):
        b=n["box"];assert b["width"]>0 and b["height"]>0 and 0<=b["x"]<b["x"]+b["width"]<=800 and 0<=b["y"]<b["y"]+b["height"]<=390
        for other in q["nodes"][i+1:]:assert disjoint(b,other["box"]),(n,other)
    step("actual numerical local strip chart "+name,receipt=row)
def assert_unknown(p,corrupt=False,held=False):
    assert snap(p) is None and not p.evaluate("rieInspection.writable()") and p.evaluate("rieInspection.canExport()")==corrupt
    assert p.evaluate("rieInspection.project('wafer')===null&&rieInspection.project('hoist-pivot')===null")
    g=metrics(p);assert not g["waferVisible"] and not g["hoistVisible"] and g["waferUUID"] is None and g["waferWorld"] is None and g["hoistY"] is None
    assert "Unknown" in p.locator("#sample").inner_text() and "No durable" in p.locator("#outcome").inner_text()
    assert p.locator("#instrument").is_visible()!=held and p.locator("#graphics-held").is_visible()==held
    assert p.locator('[data-act="pair-a"]').is_disabled() and p.locator('[data-act="checkpoint"]').is_disabled()
def assert_mounted(p,expected):
    assert raw(p)==expected and state(p)["custody"]=="stage" and not state(p)["hoistOpen"] and state(p)["physicalMaterialRevision"]=="r0" and state(p)["receipt"]["sourceResultRevision"]=="r0-rie1"
    g=metrics(p);assert g["waferVisible"] and g["waferParent"]=="Authored_source_wafer_datum" and math.dist(g["waferWorld"],[0,1.122,-.03])<1e-9 and g["waferScale"]==[.1,.001,.1]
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
def watch_replacement(p,expected):
    # Capture in the microtask that observes the actual success text, not
    # after arbitrary animation settling. The real next RAF is separate.
    p.evaluate("""([k,expected])=>{const raf=window.requestAnimationFrame,set=Storage.prototype.setItem,event=document.querySelector('#event'),button=document.querySelector('#replacement-confirm');const q={orderedRequests:0,orderedCallbacks:0,writes:0,confirm:null,immediate:null};window.qaRecordReplace=q;q.read=()=>{const raw=localStorage.getItem(k);return {codes:raw===null?null:raw.split('').map(c=>c.charCodeAt(0)),snapshot:rieInspection.snapshot(),metrics:rieInspection.metrics(),busy:rieInspection.busy(),writable:rieInspection.writable(),focus:document.activeElement===event,actualLost:document.querySelector('#instrument').getContext('webgl2').isContextLost(),at:performance.now()}};q.before=q.read();window.requestAnimationFrame=function(cb){if(cb.name!=='orderedTick')return raf.call(window,cb);q.orderedRequests++;return raf.call(window,t=>{q.orderedCallbacks++;cb(t)})};Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)q.writes++;return set.call(this,x,v)};button.addEventListener('click',e=>{q.confirm={trusted:e.isTrusted,target:e.target===button,detail:e.detail,open:document.querySelector('#replacement-consent').open}},{capture:true,once:true});const observer=new MutationObserver(()=>{if(q.immediate===null&&event.textContent.includes(expected))q.immediate=q.read()});observer.observe(event,{childList:true,characterData:true,subtree:true});q.finish=()=>new Promise(resolve=>raf.call(window,t=>{const observed=q.read();observed.rafTime=t;observer.disconnect();window.requestAnimationFrame=raf;Storage.prototype.setItem=set;resolve({before:q.before,immediate:q.immediate,observed,confirm:q.confirm,orderedRequests:q.orderedRequests,orderedCallbacks:q.orderedCallbacks,writes:q.writes,restored:window.requestAnimationFrame===raf&&Storage.prototype.setItem===set})}))}""",[key,expected])
def replacement_receipt(p,name,prior,expected,keyboard=False,damaged=False):
    p.wait_for_function("qaRecordReplace.immediate!==null",timeout=30000);row=p.evaluate("qaRecordReplace.finish()");row["case"]=name
    for phase in ("before","immediate","observed"):
        q=row[phase];codes=q.pop("codes");assert codes is not None
        data=b"".join(c.to_bytes(2,"little") for c in codes);text=data.decode("utf-16le","surrogatepass")
        is_damaged=damaged and phase=="before";b=data if is_damaged else text.encode("utf-8");file="replacement-"+name+"-"+phase+(".utf16le.bin" if is_damaged else ".json")
        (out/file).write_bytes(b);q["rawFile"]=file;q["rawSHA256"]=sha(b);q["rawBytes"]=len(b)
    replacement_evidence.append(row);(out/"replacement-evidence.json").write_text(json.dumps(replacement_evidence,indent=2));print("actual canonical replacement",json.dumps(row,ensure_ascii=True),flush=True)
    old,now,later=row["before"],row["immediate"],row["observed"];assert row["confirm"]["trusted"] and row["confirm"]["target"] and row["confirm"]["open"] and (row["confirm"]["detail"]==0 if keyboard else row["confirm"]["detail"]>=1)
    assert row["orderedRequests"]==row["orderedCallbacks"]==0 and row["writes"]==1 and row["restored"]
    assert not old["busy"] and not old["actualLost"] and now["at"]<later["at"] and math.isfinite(later["rafTime"])
    assert (out/old["rawFile"]).read_bytes()==prior
    expected_bytes=expected.encode("utf-8");target=json.loads(expected);assert (out/now["rawFile"]).read_bytes()==(out/later["rawFile"]).read_bytes()==expected_bytes
    sm=target["state"];custody=sm["custody"];assert not sm["hoistOpen"]
    for q in (now,later):
        g=q["metrics"];assert q["snapshot"]==target and not q["busy"] and not q["actualLost"] and q["writable"] and q["focus"]
        assert g["waferVisible"] and g["hoistVisible"] and g["waferUUID"] and g["waferScale"]==[.1,.001,.1] and g["hoistY"]==1.13 and g["hoistAngle"]==0
        assert g["waferParent"]==("Authored_source_wafer_datum" if custody=="stage" else "Authored_wafer_tray_mount") and math.dist(g["waferWorld"],[0,1.122,-.03] if custody=="stage" else [-.73,1.0305,.76])<1e-9
    assert now["metrics"]["waferUUID"]==later["metrics"]["waferUUID"]
    g0=old["metrics"]
    if damaged:assert old["snapshot"] is None and g0["waferUUID"] is None and g0["waferParent"] is None and g0["waferWorld"] is None and g0["hoistY"] is None and not g0["waferVisible"] and not g0["hoistVisible"] and not old["writable"]
    else:
        old_state=json.loads(prior);assert old["snapshot"]==old_state and old_state["state"]["custody"]=="tray" and not old_state["state"]["hoistOpen"]
        assert g0["waferUUID"]==now["metrics"]["waferUUID"] and g0["waferVisible"] and g0["hoistVisible"] and old["writable"] and g0["hoistY"]==1.13 and g0["hoistAngle"]==0
        assert g0["waferScale"]==[.1,.001,.1] and g0["waferParent"]=="Authored_wafer_tray_mount" and math.dist(g0["waferWorld"],[-.73,1.0305,.76])<1e-9
    return row
try:
    with sync_playwright() as pw:
        flags=["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"]
        browser=pw.chromium.launch(executable_path=args.chrome,headless=False,args=flags);bcdp=browser.new_browser_cdp_session()
        step("actual browser and flags",version=browser.version,flags=flags,headless=False)
        ctx=browser.new_context(viewport={"width":1440,"height":1080},device_scale_factor=1,color_scheme="dark",accept_downloads=True);p=ctx.new_page();init(p,"primary")
        g=metrics(p);assert p.evaluate("rieInspection.writable()") and raw(p) is None and g["waferParent"]=="Authored_wafer_tray_mount" and g["waferVisible"] and g["waferScale"]==[.1,.001,.1] and "WebGL 2" in g["webgl"] and "SwiftShader" in g["renderer"]
        assert math.dist(g["waferWorld"],[-.73,1.0305,.76])<1e-9;uid=g["waferUUID"];gpu=bcdp.send("SystemInfo.getInfo")["gpu"];step("verified actual source startup WebGL2",gpu=gpu,**g)
        viewport(p,"desktop-dark","01-overview-dark")
        for n in ("overall","front","rear","side","installation"):pose(p,n);metric(p,n,"02-metric-"+n)
        # A single control cannot move or write. The duplicate and unrelated
        # physical source control still cannot generate a durable event.
        pose(p,"console");model_click(p,"control-0",[0,.5,0],pending_side="a");model_click(p,"control-0",[0,.5,0],pending_side="a")
        model_click(p,"control-2",[0,.5,0]);assert raw(p) is None;capture(p,"03-dry-pair-controls","#instrument")
        pose(p,"monitor");model_click(p,"screen",[0,0,.5]);assert raw(p) is None
        pose(p,"console");model_click(p,"control-0",[0,.5,0],pending_side="a");watch(p);model_click(p,"control-4",[0,.5,0],"hoist",["a","b"])
        motion_receipt(p,"hoist-open","hoist",[[1.29,0],[1.29,-math.pi/2]],uid);assert exact(p,"opened")==raw(p);download(p,"#export","opened-session.json")
        pose(p,"hoist");capture(p,"04-open-hoist","#instrument");pose(p,"overall");metric(p,"overall","04b-open-metric")
        pose(p,"tray");capture(p,"05-staged-wafer","#instrument");watch(p);model_click(p,"wafer",[0,.5,0],"load")
        path=[[-.73,1.0305,.76],[-.73,1.21,.76],[0,1.21,.76],[0,1.21,-.03],[0,1.122,-.03]]
        motion_receipt(p,"wafer-load","wafer",path[1:],uid);assert exact(p,"loaded")==raw(p);download(p,"#export","loaded-session.json")
        assert metrics(p)["waferUUID"]==uid and metrics(p)["waferParent"]=="Authored_source_wafer_datum"
        pose(p,"stage");metric(p,"stage","06-stage-100mm-dark",True);p.locator("#theme").click();metric(p,"stage","06b-stage-100mm-light",True);p.locator("#theme").click()
        # Refused checkpoint while open, and no action by direct lid inspection.
        pose(p,"monitor");model_click(p,"screen",[0,0,.5]);assert exact(p,"loaded")==raw(p)
        pose(p,"console");model_click(p,"control-4",[0,.5,0],pending_side="b");watch(p);model_click(p,"control-0",[0,.5,0],"hoist",["b","a"])
        motion_receipt(p,"hoist-close","hoist",[[1.29,0],[1.13,0]],uid);pose(p,"hoist");capture(p,"07-closed-wafer","#instrument")
        model_click(p,"chamber-lid",[0,0,.5]);pose(p,"monitor");model_click(p,"screen",[0,0,.5],"checkpoint")
        mounted=exact(p,"mounted");download(p,"#export","mounted-session.json");capture(p,"08-pinned-receipt-dark");chart(p,"desktop-dark")
        assert p.locator("#export-result").is_disabled() and state(p)["receipt"]["sourceOutputSHA256"]==sha((Path(args.public)/"equipment-assets/04-01/example-result.json").read_bytes())
        model_click(p,"screen",[0,0,.5]);assert raw(p)==mounted
        competing=ctx.new_page();init(competing,"competing");assert not competing.evaluate("rieInspection.writable()") and raw(competing)==mounted;competing.close()
        p.reload();wait(p);assert_mounted(p,mounted);step("exact mounted raw reload and competing writer",sha256=hashraw(mounted))
        # A pending pair is in-memory only; context loss invalidates it and
        # reacquisition restores the exact durable specimen without adoption.
        action(p,"pair-a");assert p.evaluate("rieInspection.paired()")=="a" and raw(p)==mounted
        # Synthetic events must not even reach the renderer's less defensive
        # native listeners, nor replace the original exclusive lease closure.
        old_uid=metrics(p)["waferUUID"];before=raw(p)
        synth=p.evaluate("""()=>{const c=document.querySelector('#instrument'),gl=c.getContext('webgl2'),events=[];for(const type of ['webglcontextrestored','webglcontextlost','webglcontextrestored']){const e=new WebGLContextEvent(type,{cancelable:true});events.push({type,trusted:e.isTrusted,dispatch:c.dispatchEvent(e),lost:gl.isContextLost(),writable:rieInspection.writable(),pair:rieInspection.paired()})}return events}""")
        assert all(not e["trusted"] and e["dispatch"] and not e["lost"] and e["writable"] and e["pair"]=="a" for e in synth),synth
        assert raw(p)==before and metrics(p)["waferUUID"]==old_uid;proofpeer=ctx.new_page();init(proofpeer,"synthetic-lease-peer");assert not proofpeer.evaluate("rieInspection.writable()")
        def probe(page):return page.evaluate("""k=>navigator.locks.request(k,{ifAvailable:true,mode:'exclusive'},lock=>!!lock)""",key)
        assert not probe(proofpeer);context_authority.append(dict(case="healthy-synthetic",events=synth,rawSHA256=hashraw(before),oldLeaseHeld=True,UID=old_uid));capture(p,"24-healthy-synthetic-lease")
        step("actual synthetic context events preserve pair and old exclusive lease",receipt=context_authority[-1])
        p.evaluate("""()=>{const gl=document.querySelector('#instrument').getContext('webgl2');window.qaLoss=gl.getExtension('WEBGL_lose_context');if(!qaLoss)throw Error('extension unavailable');qaLoss.loseContext()}""")
        p.wait_for_function("!rieInspection.writable()&&rieInspection.paired()===null");assert raw(p)==mounted
        proofpeer.wait_for_function("async k=>!(await navigator.locks.query()).held.some(l=>l.name===k)",arg=key);assert probe(proofpeer)
        p.evaluate("qaLoss.restoreContext()");p.wait_for_function("rieInspection.writable()",timeout=30000);assert_mounted(p,mounted);assert not probe(proofpeer);proofpeer.close()
        assert p.evaluate("rieInspection.paired()") is None;context_authority.append(dict(case="real-loss-after-fakes",rawSHA256=hashraw(mounted),oldLeaseReleased=True,successorLeaseHeld=True));step("actual same-canvas GL loss clears pending pair and restores exact raw",sha256=hashraw(mounted),leaseReceipt=context_authority[-1])
        uid=metrics(p)["waferUUID"];pose(p,"console");model_click(p,"control-0",[0,.5,0],pending_side="a");watch(p);model_click(p,"control-4",[0,.5,0],"hoist",["a","b"])
        motion_receipt(p,"hoist-reopen","hoist",[[1.29,0],[1.29,-math.pi/2]],uid);pose(p,"stage");capture(p,"09-return-sightline","#instrument");watch(p);model_click(p,"wafer",[0,.5,0],"return")
        motion_receipt(p,"wafer-return","wafer",list(reversed(path))[1:],uid);pose(p,"console");model_click(p,"control-0",[0,.5,0],pending_side="a");watch(p);model_click(p,"control-4",[0,.5,0],"hoist",["a","b"])
        motion_receipt(p,"hoist-final-close","hoist",[[1.29,0],[1.13,0]],uid);terminal=exact(p,"terminal");download(p,"#export","terminal-session.json");download(p,"#export-result","original-local-strip.json");download(p,"#export-receipt","dry-receipt.json")
        original=(Path(args.public)/"equipment-assets/04-01/example-result.json").read_bytes();assert (out/"original-local-strip.json").read_bytes()==original
        receipt=json.loads((out/"dry-receipt.json").read_text());assert receipt["sourceOutputSHA256"]==sha(original) and receipt["physicalRevision"]=="r0" and receipt["sourceResultRevision"]=="r0-rie1" and not receipt["physicalOutput"] and all(not v for k,v in receipt["flags"].items() if k!="authoredDryTeaching")
        step("exact terminal source output bytes and synthetic receipt",sourceSHA256=sha(original),receipt=receipt,terminalSHA256=hashraw(terminal))
        # Reject duplicate and tampered record; negative and synthetic consent cannot replace.
        upload(p,"terminal-session.json");p.wait_for_function("document.querySelector('#event').textContent.includes('Duplicate')");assert raw(p)==terminal
        altered=json.loads(mounted);altered["state"]["physicalMaterialRevision"]="r1";(out/"tampered-session.json").write_text(json.dumps(altered));upload(p,"tampered-session.json");p.wait_for_function("document.querySelector('#event').textContent.includes('Import refused')");assert raw(p)==terminal
        upload(p,"mounted-session.json",False);p.wait_for_function("document.querySelector('#event').textContent.includes('Replacement canceled')");assert raw(p)==terminal
        upload(p,"mounted-session.json");wait_consent(p);capture(p,"10-explicit-consent");p.evaluate("document.querySelector('#replacement-confirm').click()");assert p.evaluate("document.querySelector('#replacement-consent').open") and raw(p)==terminal
        upload(p,"terminal-session.json");p.wait_for_function("document.querySelector('#event').textContent.includes('Another import is pending')");assert raw(p)==terminal and p.evaluate("document.querySelector('#replacement-consent').open")
        decide(p,"escape");assert raw(p)==terminal;step("duplicate tamper negative synthetic and overlapping consent refused")
        deferred(p,"mounted-session.json");pairing(p);newer=raw(p);p.evaluate("releaseUpload();delete window.releaseUpload");p.wait_for_function("document.querySelector('#event').textContent.includes('station changed')");assert raw(p)==newer
        recover(p);terminal_new=raw(p);deferred(p,"mounted-session.json");p.evaluate("()=>{window.qaLoss=document.querySelector('#instrument').getContext('webgl2').getExtension('WEBGL_lose_context');qaLoss.loseContext()}");p.wait_for_function("!rieInspection.writable()");p.evaluate("qaLoss.restoreContext()");p.wait_for_function("rieInspection.writable()",timeout=30000);p.evaluate("releaseUpload();delete window.releaseUpload");p.wait_for_function("document.querySelector('#event').textContent.includes('station changed')");assert raw(p)==terminal_new
        step("stale file and context transition leave exact newer journal")
        watch_replacement(p,"Session restored");upload(p,"mounted-session.json","keyboard");p.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')");keyboard_record=replacement_receipt(p,"keyboard",terminal_new.encode(),mounted,keyboard=True);assert_mounted(p,mounted);assert p.evaluate("document.activeElement===document.querySelector('#event')");capture(p,"28-keyboard-canonical");step("actual keyboard consent restores exact mounted raw",replacement=keyboard_record)
        recover(p);assert raw(p)==terminal;pose(p,"overall");p.locator("#theme").click();viewport(p,"desktop-light","11-overview-light");chart(p,"desktop-light")
        mobile=browser.new_context(viewport={"width":390,"height":844},device_scale_factor=1,color_scheme="light",has_touch=True,is_mobile=True,accept_downloads=True);narrow=mobile.new_page();init(narrow,"mobile");upload(narrow,"terminal-session.json",True);narrow.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')");viewport(narrow,"mobile-light","12-mobile-light");chart(narrow,"mobile-light");narrow.locator("#theme").click();viewport(narrow,"mobile-dark","13-mobile-dark");chart(narrow,"mobile-dark");assert raw(narrow)==terminal;mobile.close()
        # Exact original damaged UTF16 text, explicit repair only.
        fc=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);bad=fc.new_page();init(bad,"forensic")
        codes=bad.evaluate("(k)=>{const s='not JSON '+String.fromCharCode(0xd800,0,0xdc00,13,10);localStorage.setItem(k,s);return s.split('').map(c=>c.charCodeAt(0))}",key);bad.reload();wait(bad);assert_unknown(bad,True);assert bad.evaluate("rieInspection.canRepair()");capture(bad,"14-damaged")
        bad.evaluate("""k=>{const set=Storage.prototype.setItem;window.qaRepairWrites=0;Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)qaRepairWrites++;return set.call(this,x,v)}}""",key)
        download(bad,"#export","damaged.utf16le.bin");assert (out/"damaged.utf16le.bin").read_bytes()==b"".join(c.to_bytes(2,"little") for c in codes)
        upload(bad,"tampered-session.json",repair=True);bad.wait_for_function("document.querySelector('#event').textContent.includes('Repair refused')")
        upload(bad,"mounted-session.json",False,True);assert bad.evaluate("(k)=>localStorage.getItem(k).split('').map(c=>c.charCodeAt(0))",key)==codes and bad.evaluate("qaRepairWrites===0")
        watch_replacement(bad,"Damaged record repaired");upload(bad,"mounted-session.json",True,True);bad.wait_for_function("document.querySelector('#event').textContent.includes('Damaged record repaired')");repaired_record=replacement_receipt(bad,"repair",b"".join(c.to_bytes(2,"little") for c in codes),mounted,damaged=True);assert_mounted(bad,mounted);assert bad.evaluate("qaRepairWrites===1");capture(bad,"29-repair-canonical");step("exact forensic UTF16 and explicit repair once",bytes=len(codes)*2,writesBefore=0,writesAfter=1,replacement=repaired_record);fc.close()
        # Actual initial denied read keeps exact preexisting record, no fake custody.
        denctx=browser.new_context(viewport={"width":1100,"height":900});denctx.add_init_script("""(()=>{if(location.origin!==ORIGIN)return;const key=KEY,g=Storage.prototype.getItem,s=Storage.prototype.setItem;if(!sessionStorage.getItem('qa-seeded')){s.call(localStorage,key,PRIOR);sessionStorage.setItem('qa-seeded','yes')}if(sessionStorage.getItem('qa-release'))return;window.qaDenied={read:()=>g.call(localStorage,key),writes:0};Storage.prototype.getItem=function(k){if(this===localStorage&&k===key)throw new DOMException('Injected read denial','SecurityError');return g.call(this,k)};Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===key)qaDenied.writes++;return s.call(this,k,v)}})()""".replace("ORIGIN",json.dumps(base)).replace("KEY",json.dumps(key)).replace("PRIOR",json.dumps(mounted)))
        den=denctx.new_page();init(den,"denied");assert_unknown(den);assert not den.evaluate("rieInspection.canRepair()");assert den.evaluate("qaDenied.read()")==mounted and den.evaluate("qaDenied.writes===0");capture(den,"15-initial-read-denied")
        den.evaluate("sessionStorage.setItem('qa-release','yes')");den.reload();wait(den);assert_mounted(den,mounted);step("initial denied read unknown and exact prior raw recovered");denctx.close()
        # Active denied CAS and quota: restore the native functions with primitive exact identity returns.
        casctx=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);cas=casctx.new_page();init(cas,"cas");upload(cas,"mounted-session.json",True);cas.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')");assert_mounted(cas,mounted)
        cas.evaluate("""k=>{const g=Storage.prototype.getItem,s=Storage.prototype.setItem;window.qaPrior=()=>g.call(localStorage,k);window.qaCASWrites=0;window.qaRestore=()=>{Storage.prototype.getItem=g;Storage.prototype.setItem=s;return Storage.prototype.getItem===g&&Storage.prototype.setItem===s};Storage.prototype.getItem=function(x){if(this===localStorage&&x===k)throw new DOMException('Injected CAS denial','SecurityError');return g.call(this,x)};Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)qaCASWrites++;return s.call(this,x,v)}}""",key)
        action(cas,"pair-a");assert_unknown(cas);assert cas.evaluate("qaPrior()")==mounted and cas.evaluate("qaCASWrites===0")
        audit={"case":"active-read-denial","before":hashraw(cas.evaluate("qaPrior()")),"writes":cas.evaluate("qaCASWrites")};restorations.append(audit);assert cas.evaluate("qaRestore()") is True;assert raw(cas)==mounted and not cas.evaluate("rieInspection.writable()");audit["after"]=hashraw(raw(cas));cas.reload();wait(cas);assert_mounted(cas,mounted);audit["reload"]=hashraw(raw(cas))
        cas.evaluate("""k=>{const s=Storage.prototype.setItem;window.qaQuotaAttempts=0;window.qaRestoreSet=()=>{Storage.prototype.setItem=s;return Storage.prototype.setItem===s};Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k){qaQuotaAttempts++;throw new DOMException('Injected quota','QuotaExceededError')}return s.call(this,x,v)}}""",key)
        pairing(cas);assert_unknown(cas);audit={"case":"quota","before":hashraw(raw(cas)),"attempts":cas.evaluate("qaQuotaAttempts")};restorations.append(audit);assert raw(cas)==mounted and audit["attempts"]==1;capture(cas,"16-quota-held");assert cas.evaluate("qaRestoreSet()") is True;assert raw(cas)==mounted and not cas.evaluate("rieInspection.writable()");audit["after"]=hashraw(raw(cas));cas.reload();wait(cas);assert_mounted(cas,mounted);audit["reload"]=hashraw(raw(cas));step("active CAS and quota preserve exact raw and native restorer identity",restorations=restorations)
        cas.evaluate("([k,v])=>localStorage.setItem(k,v)",[key,terminal]);cas.locator("#export").click();assert_unknown(cas);assert raw(cas)==terminal;step("same-tab drift refuses stale export");casctx.close()
        # Other-tab key-null clear while GL lost, then neutral redraw, no own writes.
        combo=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);held=combo.new_page();init(held,"combined-writer");upload(held,"mounted-session.json",True);held.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')");peer0=combo.new_page();init(peer0,"combined-peer");assert_mounted(held,mounted);assert raw(peer0)==mounted
        (out/"combined-prior-mounted.json").write_bytes(mounted.encode())
        held.evaluate("""k=>{window.qaCombined={events:[],writes:0};addEventListener('storage',e=>qaCombined.events.push({key:e.key,trusted:e.isTrusted,local:e.storageArea===localStorage,session:e.storageArea===sessionStorage}));const set=Storage.prototype.setItem;Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)qaCombined.writes++;return set.call(this,x,v)}}""",key)
        held.evaluate("k=>dispatchEvent(new StorageEvent('storage',{key:k,storageArea:localStorage}))",key);assert_mounted(held,mounted)
        # Include actual unrelated sessionStorage event using same-origin iframe.
        held.evaluate("""()=>{const f=document.createElement('iframe');f.srcdoc='<html></html>';f.id='qa-frame';document.body.append(f)}""");held.wait_for_function("document.querySelector('#qa-frame').contentDocument.readyState==='complete'");held.evaluate("k=>document.querySelector('#qa-frame').contentWindow.sessionStorage.setItem(k,'noise')",key);held.wait_for_function("qaCombined.events.some(e=>e.trusted&&e.session&&!e.local)");assert_mounted(held,mounted);step("actual untrusted local and unrelated trusted session storage ignored",events=held.evaluate("qaCombined.events"))
        held.evaluate("()=>{window.qaCombinedLoss=document.querySelector('#instrument').getContext('webgl2').getExtension('WEBGL_lose_context');qaCombinedLoss.loseContext()}");held.wait_for_function("!rieInspection.writable()&&document.querySelector('#instrument').getContext('webgl2').isContextLost()")
        peer0.evaluate("localStorage.clear()");held.wait_for_function("rieInspection.snapshot()===null&&document.querySelector('#instrument').dataset.unrecoveredGraphics==='held'&&qaCombined.events.some(e=>e.key===null&&e.trusted&&e.local)")
        assert_unknown(held,held=True);assert raw(held) is None and raw(peer0) is None and held.evaluate("qaCombined.writes===0");capture(held,"17-combined-clear-GL-held")
        before={"canvas":held.locator("#instrument").is_visible(),"lost":held.evaluate("document.querySelector('#instrument').getContext('webgl2').isContextLost()"),"raw":raw(held),"writes":held.evaluate("qaCombined.writes"),"writable":held.evaluate("rieInspection.writable()")}
        held.evaluate("qaCombinedLoss.restoreContext()");held.wait_for_function("!document.querySelector('#instrument').getContext('webgl2').isContextLost()&&document.querySelector('#instrument').dataset.unrecoveredGraphics==='clear'&&rieInspection.snapshot()===null",timeout=30000);assert_unknown(held)
        after={"canvas":held.locator("#instrument").is_visible(),"lost":held.evaluate("document.querySelector('#instrument').getContext('webgl2').isContextLost()"),"raw":raw(held),"writes":held.evaluate("qaCombined.writes"),"writable":held.evaluate("rieInspection.writable()")}
        assert before=={"canvas":False,"lost":True,"raw":None,"writes":0,"writable":False} and after=={"canvas":True,"lost":False,"raw":None,"writes":0,"writable":False};capture(held,"18-combined-neutral")
        combined_events=held.evaluate("qaCombined.events");held.reload();wait(held);assert raw(held) is None and held.evaluate("rieInspection.writable()") and state(held)["custody"]=="tray"
        upload(held,"mounted-session.json",True);held.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')");assert_mounted(held,mounted);(out/"combined-explicit-restored.json").write_bytes(raw(held).encode())
        step("actual other-tab clear during GL loss hides unknown scene and exact explicit restoration",before=before,after=after,events=combined_events,sha256=hashraw(mounted));combo.close()
        # Genuine nonblocking consent peer write: independent receipts before and after explicit trusted affirmative.
        peerctx=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);writer=peerctx.new_page();init(writer,"peer-writer");upload(writer,"terminal-session.json",True);writer.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')");peer=peerctx.new_page();init(peer,"peer-other")
        external=newer
        def observe(label):
            row={"phase":label}
            for who,page in (("writer",writer),("peer",peer)):
                try:
                    value=raw(page);file="consent-"+label+"-"+who+".json"
                    if value is not None:(out/file).write_bytes(value.encode())
                    q=snap(page);row[who]={"rawFile":file if value is not None else None,"rawSHA256":hashraw(value),"rawBytes":len(value.encode()) if value is not None else None,"writable":page.evaluate("rieInspection.writable()"),"canExport":page.evaluate("rieInspection.canExport()"),"custody":q["state"]["custody"] if q else None,"dialogOpen":page.evaluate("document.querySelector('#replacement-consent').open")}
                except Exception as err:row[who]={"observationError":str(err)}
            peer_evidence.append(row);print("peer observation",json.dumps(row),flush=True);return row
        try:
            prior=observe("before");assert raw(writer)==raw(peer)==terminal and prior["writer"]["writable"] and not prior["peer"]["writable"]
            upload(writer,"mounted-session.json");wait_consent(writer)
            writer.evaluate("""k=>{const set=Storage.prototype.setItem;window.qaConsentWrites=0;Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)qaConsentWrites++;return set.call(this,x,v)}}""",key)
            echo=peer.evaluate("([k,v])=>{localStorage.setItem(k,v);return localStorage.getItem(k)}",[key,external]);(out/"consent-immediate-peer-echo.json").write_bytes(echo.encode())
            change=observe("peer-write-readback");assert echo==external and change["peer"]["rawSHA256"]==hashraw(external)
            writer.wait_for_function("document.querySelector('#replacement-consent').open&&!rieInspection.writable()&&rieInspection.snapshot()===null")
            seen=observe("writer-observed-before-affirmative");assert seen["writer"]["rawSHA256"]==seen["peer"]["rawSHA256"]==hashraw(external) and not seen["writer"]["canExport"];capture(writer,"19-peer-before")
            writer.locator("#replacement-confirm").click();writer.locator("#replacement-consent").wait_for(state="hidden");writer.wait_for_function("document.querySelector('#event').textContent.includes('Import canceled')");assert_unknown(writer)
            assert raw(writer)==raw(peer)==external and writer.evaluate("qaConsentWrites===0");last=observe("after-refusal");assert not last["writer"]["writable"];capture(writer,"20-peer-after");step("actual observed peer drift before trusted affirmative and no writer mutation",sha256=hashraw(external),writes=0)
        finally:observe("terminal-or-failure")
        peerctx.close()
        # Actual mid-transfer GL loss after one source frame: committed dry custody, no fake motion proof.
        mlctx=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);ml=mlctx.new_page();init(ml,"motion-loss");pairing(ml);assert exact(ml,"opened")==raw(ml);loss_uid=metrics(ml)["waferUUID"]
        ml.evaluate("""()=>{const real=window.requestAnimationFrame,gl=document.querySelector('#instrument').getContext('webgl2');window.qaMotionLoss={count:0,ext:gl.getExtension('WEBGL_lose_context'),restore:()=>{window.requestAnimationFrame=real}};if(!qaMotionLoss.ext)throw Error('extension unavailable');window.requestAnimationFrame=function(cb){if(cb.name!=='orderedTick'||qaMotionLoss.count)return real.call(window,cb);return real.call(window,t=>{cb(t);qaMotionLoss.count++;qaMotionLoss.ext.loseContext()})}}""")
        ml.locator('[data-act="load"]').click();ml.wait_for_function("qaMotionLoss.count===1&&!rieInspection.writable()&&document.querySelector('#instrument').getContext('webgl2').isContextLost()")
        ml.evaluate("qaMotionLoss.restore()");loss_raw=exact(ml,"loaded");(out/"motion-loss-prior.json").write_bytes(loss_raw.encode());ml.evaluate("qaMotionLoss.ext.restoreContext()");ml.wait_for_function("rieInspection.writable()",timeout=30000);wait(ml);assert raw(ml)==loss_raw and metrics(ml)["waferUUID"]==loss_uid and metrics(ml)["waferParent"]=="Authored_source_wafer_datum" and math.dist(metrics(ml)["waferWorld"],[0,1.122,-.03])<1e-9
        download(ml,"#export","motion-loss-restored.json");assert (out/"motion-loss-restored.json").read_text()==loss_raw;capture(ml,"21-motion-loss-canonical");step("actual mid-transfer GL recovery exact saved body",uid=loss_uid,sha256=hashraw(loss_raw));mlctx.close()
        # Genuine peer writes before renderer recovery while its StorageEvent
        # notification is intentionally held back by the test. Exact reread,
        # not the event listener alone, must reject silent adoption.
        driftctx=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);drifter=driftctx.new_page()
        drifter.add_init_script("""(()=>{window.qaDriftHeld=[];window.addEventListener('storage',e=>{if(e.isTrusted&&e.key==='bts.instrument.04-01.current.v1'&&e.storageArea===localStorage){qaDriftHeld.push({key:e.key,trusted:e.isTrusted,old:e.oldValue,new:e.newValue});e.stopImmediatePropagation()}},true)})()""")
        init(drifter,"gl-drift-writer");upload(drifter,"mounted-session.json",True);drifter.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')");assert_mounted(drifter,mounted)
        driftpeer=driftctx.new_page();init(driftpeer,"gl-drift-peer");assert not driftpeer.evaluate("rieInspection.writable()");(out/"gl-drift-prior.json").write_bytes(raw(drifter).encode())
        drifter.evaluate("""k=>{const set=Storage.prototype.setItem;window.qaDriftWrites=0;Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)qaDriftWrites++;return set.call(this,x,v)};window.qaDriftLoss=document.querySelector('#instrument').getContext('webgl2').getExtension('WEBGL_lose_context');qaDriftLoss.loseContext()}""",key)
        drifter.wait_for_function("!rieInspection.writable()&&document.querySelector('#instrument').getContext('webgl2').isContextLost()")
        driftpeer.wait_for_function("async k=>!(await navigator.locks.query()).held.some(l=>l.name===k)",arg=key)
        assert probe(driftpeer);peer_echo=driftpeer.evaluate("([k,v])=>{localStorage.setItem(k,v);return localStorage.getItem(k)}",[key,terminal]);assert peer_echo==terminal
        drifter.wait_for_function("qaDriftHeld.length===1");assert raw(drifter)==raw(driftpeer)==terminal and snap(drifter)["state"]["custody"]=="stage" and not drifter.evaluate("rieInspection.writable()")
        (out/"gl-drift-peer-exact.json").write_bytes(peer_echo.encode());held_event=drifter.evaluate("qaDriftHeld[0]");assert held_event=={"key":key,"trusted":True,"old":mounted,"new":terminal}
        drifter.evaluate("qaDriftLoss.restoreContext()");drifter.wait_for_function("!document.querySelector('#instrument').getContext('webgl2').isContextLost()&&document.querySelector('#instrument').dataset.unrecoveredGraphics==='clear'&&rieInspection.snapshot()===null",timeout=30000);assert_unknown(drifter)
        assert not drifter.evaluate("rieInspection.canExport()") and raw(drifter)==raw(driftpeer)==terminal and drifter.evaluate("qaDriftWrites===0") and probe(driftpeer)
        (out/"gl-drift-after-restore.json").write_bytes(raw(drifter).encode());capture(drifter,"25-drift-unknown-after-restore");context_authority.append(dict(case="real-peer-drift-during-loss-notification-held",beforeSHA256=hashraw(mounted),peerSHA256=hashraw(peer_echo),afterSHA256=hashraw(raw(drifter)),trustedEventHeld=True,priorVisibleCustody="stage",afterSnapshot=None,writable=False,canExport=False,writes=0,leaseReleased=True))
        drifter.reload();wait(drifter);assert raw(drifter)==terminal and snap(drifter)["state"]["custody"]=="tray" and drifter.evaluate("rieInspection.writable()");(out/"gl-drift-explicit-reload.json").write_bytes(raw(drifter).encode())
        capture(drifter,"26-drift-explicit-fresh-reload");context_authority[-1]["freshReloadSHA256"]=hashraw(raw(drifter));step("actual peer raw drift before GL restore refused until fresh page",receipt=context_authority[-1]);driftctx.close()
        capctx=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);cap=capctx.new_page();init(cap,"cap");upload(cap,"node22-fixture-cap.json",True);cap.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')");assert len(snap(cap)["journal"])==124;action(cap,"release");old=raw(cap);cap.locator('[data-act="hold"]').click();wait(cap);assert raw(cap)==old and "recovery reserve" in cap.locator("#event").inner_text();recover(cap);assert len(snap(cap)["journal"])==128 and exact(cap,"capTerminal")==raw(cap);download(cap,"#export","cap-terminal-session.json");capture(cap,"22-terminal-cap");step("actual ordered recovery reserve at cap",events=128);capctx.close()
        assert p.evaluate("rieInspection.canImport()");prior_raw=raw(p);p.locator("#new-btn").click();wait_consent(p);assert "Start new dry witness" in p.locator("#replacement-consent-title").inner_text();decide(p,False);assert raw(p)==prior_raw
        watch_replacement(p,"New dry witness started");p.locator("#new-btn").click();wait_consent(p);decide(p,True);p.wait_for_function("document.querySelector('#event').textContent.includes('New dry witness started')");new_raw=exact(p,"empty");new_record=replacement_receipt(p,"new",prior_raw.encode(),new_raw);download(p,"#export","new-witness.json");capture(p,"30-new-canonical");step("actual terminal new witness cancel then explicit start",replacement=new_record)
        for version in ("node22","node24"):
            rc=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);rp=rc.new_page();init(rp,version+"-roundtrip");upload(rp,version+"-fixture-mounted.json",True);rp.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')");assert_mounted(rp,mounted)
            download(rp,"#export",version+"-browser-roundtrip-mounted.json");capture(rp,"23-"+version+"-roundtrip");recover(rp);assert raw(rp)==terminal;download(rp,"#export",version+"-browser-roundtrip-terminal.json");step("actual "+version+" exact fixture import and browser roundtrip",mountedSHA=hashraw(mounted),terminalSHA=hashraw(terminal));rc.close()
        # Original verified self-contained module must execute from its exact
        # bytes even if a subsequent URL response would have been poisoned.
        exact_solver=(Path(args.public)/"equipment-prototypes/04-01/current/solver.mjs").read_bytes()
        poison=b'throw new Error("Unverified second URL execution");'
        scm=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);source_page=scm.new_page();module_responses=[]
        def second_poison(route):
            body=exact_solver if not module_responses else poison;module_responses.append(dict(url=route.request.url,sha256=sha(body),bytes=len(body)));route.fulfill(status=200,content_type="text/javascript",body=body)
        source_page.route("**/solver.mjs",second_poison);init(source_page,"source-byte-bound");assert source_page.evaluate("rieInspection.writable()") and len(module_responses)==1 and raw(source_page) is None
        assert module_responses[0]["sha256"]==sha(exact_solver);module_evidence.append(dict(case="valid-first-poison-next",responses=module_responses,sourceSHA256=sha(exact_solver),poisonSHA256=sha(poison),ready=True,writable=True));step("actual verified source bytes execute without second network URL",receipt=module_evidence[-1]);scm.close()
        badctx=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True);badsource=badctx.new_page();negative_responses=[]
        def bad_first(route):
            negative_responses.append(dict(url=route.request.url,sha256=sha(poison),bytes=len(poison)));route.fulfill(status=200,content_type="text/javascript",body=poison)
        badsource.route("**/solver.mjs",bad_first);badsource.on("pageerror",lambda e:errors.append(str(e)));badsource.on("request",lambda r:requests.append(r.url));badsource.on("response",lambda r:provenance(dict(kind="browser-response",url=r.url,status=r.status,method=r.request.method,resourceType=r.request.resource_type,page=badsource.url)))
        badsource.goto(url,wait_until="domcontentloaded");badsource.wait_for_function("document.querySelector('#authority').textContent.includes('Source digest mismatch')")
        assert len(negative_responses)==1 and raw(badsource) is None and badsource.evaluate("typeof window.rieInspection==='undefined'") and not badsource.evaluate("async k=>(await navigator.locks.query()).held.some(l=>l.name===k)",key)
        assert badsource.locator('[data-act="pair-a"]').is_disabled() and badsource.locator("#export").is_disabled();capture(badsource,"27-source-digest-refused")
        module_evidence.append(dict(case="poison-first",responses=negative_responses,poisonSHA256=sha(poison),ready=False,writable=False,raw=None,authority=badsource.locator("#authority").inner_text()));step("actual incorrect source bytes refuse execution and writer",receipt=module_evidence[-1]);badctx.close()
        ctx.close();browser.close();assert not errors and not dialogs,(errors,dialogs);assert all(x.startswith(base) or x.startswith("blob:") for x in requests),requests;step("no page errors or external asset requests",requests=len(requests))
except Exception:
    (out/"failure.txt").write_text(traceback.format_exc());raise
finally:
    (out/"evidence.json").write_text(json.dumps(dict(events=events,screens=screens,errors=errors,requests=requests,console=console,dialogs=dialogs,decisions=decisions,peerConsent=peer_evidence,restorations=restorations,layout=layout,startup=startup,metricEvidence=metric_evidence,chartEvidence=chart_evidence,contextAuthority=context_authority,moduleEvidence=module_evidence,replacementEvidence=replacement_evidence),indent=2));server.shutdown()
