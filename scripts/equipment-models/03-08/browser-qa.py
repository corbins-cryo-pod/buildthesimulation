"""Actual standalone Labcoter 2 dry witness QA; source/geometry only, never process operation."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
import argparse, hashlib, json
from PIL import Image, ImageStat
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser()
parser.add_argument("--chrome",required=True);parser.add_argument("--public",default="public");parser.add_argument("--out",required=True)
args=parser.parse_args();out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(Path(args.public).resolve())))
Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}";url=base+"/equipment-prototypes/03-08/current/"
events=[];screens=[];unit_screens=[];metric_views=[];supplemental_views=[];metric_capture_geometry=[];errors=[];requests=[];answers=[];dialogs=[];actual_renderer={};narrow_observations={};label_observations={}
key="bts.instrument.03-08.current.v1"
def step(name,**facts):
    events.append(dict(step=name,**facts));print(name,json.dumps(facts,ensure_ascii=False),flush=True)
def snap(page):return page.evaluate("labcoterInspection.snapshot()")
def metrics(page):return page.evaluate("labcoterInspection.metrics()")
def raw(page):return page.evaluate("(k)=>localStorage.getItem(k)",key)
def wait(page):page.wait_for_function("window.labcoterInspection!==undefined&&!labcoterInspection.busy()",timeout=25000)
def init(page):
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("request",lambda r:requests.append(r.url))
    def consent(d):
        dialogs.append(d.message)
        if not answers:errors.append("Unexpected dialog: "+d.message);d.dismiss()
        elif answers.pop(0):d.accept()
        else:d.dismiss()
    page.on("dialog",consent);page.goto(url);wait(page);page.evaluate("document.fonts.ready")
def capture(page,name,canvas=False):
    p=out/(name+".png")
    if canvas:page.locator("#instrument").screenshot(path=p)
    else:page.screenshot(path=p,full_page=True)
    with Image.open(p) as im:
        rgb=im.convert("RGB");std=ImageStat.Stat(rgb).stddev
        assert rgb.width>300 and rgb.height>300 and max(std)>5,(name,rgb.size,std)
        screens.append(dict(name=name,width=rgb.width,height=rgb.height,stddev=std,sha256=hashlib.sha256(p.read_bytes()).hexdigest()))
def capture_units(page,name):
    # Preserve SI prefix case in actual rendered text and retain focused crops
    # independently of the unchanged complete-page screenshot thresholds.
    loc=page.locator(".face-wrap")
    header=loc.locator("th").evaluate_all("""cells=>cells.map(c=>({text:c.textContent,rendered:c.innerText,transform:getComputedStyle(c).textTransform}))""")
    labels=["Face","Expected (µm)","Actual (µm)","Tangent (µm)","Check"]
    assert [h["text"] for h in header]==labels
    assert [h["rendered"] for h in header]==labels and all(h["transform"]=="none" for h in header)
    assert loc.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    assert loc.locator("#faces tr").count()==3
    checks=loc.locator("#faces td:last-child").evaluate_all("cells=>cells.map(c=>({text:c.innerText,whiteSpace:getComputedStyle(c).whiteSpace}))")
    assert [c["text"] for c in checks]==["MATCH","MATCH","FLAG"] and all(c["whiteSpace"]=="nowrap" for c in checks)
    bound=loc.bounding_box();assert bound and bound["width"]>=260 and bound["height"]>=75
    p=out/(name+".png");loc.screenshot(path=p)
    with Image.open(p) as im:
        rgb=im.convert("RGB");std=ImageStat.Stat(rgb).stddev
        assert abs(rgb.width-bound["width"])<=2 and abs(rgb.height-bound["height"])<=2 and max(std)>5
        unit_screens.append(dict(name=name,width=rgb.width,height=rgb.height,stddev=std,sha256=hashlib.sha256(p.read_bytes()).hexdigest(),header=header,checks=checks,theme=page.evaluate("document.documentElement.dataset.theme")))
    step("SI micrometre typography "+name,header=header)
def pose(page,name):page.locator(f'[data-pose="{name}"]').click();wait(page)
def action(page,name):page.locator(f'[data-act="{name}"]').click();wait(page)
def exterior(page,variant):
    page.locator(f'[data-exterior="{variant}"]').click();wait(page)
    assert metrics(page)["exterior"]["variant"]==variant
    assert page.locator(f'[data-exterior="{variant}"]').get_attribute("aria-pressed")=="true"
def observe_renderer(browser,page):
    global actual_renderer
    # Existing real WebGL2 context only, not a synthetic context or injected hook.
    actual_renderer=page.evaluate("""()=>{const gl=document.querySelector('#instrument').getContext('webgl2');
      if(!gl)throw Error('Existing WebGL2 unavailable');const ext=gl.getExtension('WEBGL_debug_renderer_info');
      return {version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(gl.RENDERER),vendor:gl.getParameter(gl.VENDOR),
        debugExtensionAvailable:!!ext,unmaskedRenderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,unmaskedVendor:ext?gl.getParameter(ext.UNMASKED_VENDOR_WEBGL):null}}""")
    actual_renderer["browser"]=browser.version
    actual_renderer["requestedFlags"]=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]
    cdp=None
    try:
        cdp=browser.new_browser_cdp_session()
        actual_renderer["observedFlags"]=cdp.send("Browser.getBrowserCommandLine")["arguments"]
        actual_renderer["requiredFlagsObserved"]=all(f in actual_renderer["observedFlags"] for f in actual_renderer["requestedFlags"])
    except Exception as e:actual_renderer["commandLineUnavailable"]=str(e)
    finally:
        if cdp:
            try:cdp.detach()
            except Exception as e:actual_renderer["cdpDetachError"]=str(e)
    step("actual existing WebGL2 renderer and browser arguments",**actual_renderer)
    assert actual_renderer["version"].startswith("WebGL 2.0")

def observe_labels(page,name):
    data=page.locator("#floating-labels .floating-label:visible").evaluate_all("""es=>{
      const wrap=document.querySelector('#floating-labels').getBoundingClientRect();
      const labels=es.map(e=>{const b=e.getBoundingClientRect();return {text:e.textContent,size:parseFloat(getComputedStyle(e).fontSize),
        left:b.left,top:b.top,right:b.right,bottom:b.bottom,width:b.width,height:b.height}});
      const overlap=labels.flatMap((a,i)=>labels.slice(i+1).filter(b=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top).map(b=>[a.text,b.text]));
      const outside=labels.filter(a=>a.left<wrap.left-.5||a.right>wrap.right+.5||a.top<wrap.top-.5||a.bottom>wrap.bottom+.5).map(a=>a.text);
      return {labels,overlap,outside,pointerEvents:getComputedStyle(document.querySelector('#floating-labels')).pointerEvents,wrap:{width:wrap.width,height:wrap.height}}
    }""")
    label_observations[name]=data
    step("actual label geometry "+name,visible=len(data["labels"]),overlap=data["overlap"],outside=data["outside"],pointerEvents=data["pointerEvents"])
    assert data["labels"] and not data["overlap"] and not data["outside"] and data["pointerEvents"]=="none"
    assert all(x["size"]>=14 for x in data["labels"])
    return data["labels"]

def observe_narrow_before_assert(page):
    global narrow_observations
    narrow_observations=page.evaluate("""()=>{const r=document.documentElement,b=document.body,v=visualViewport;
      const offenders=[...b.querySelectorAll('*')].filter(e=>{const x=e.getBoundingClientRect();return x.width&&x.height&&(x.left<-.5||x.right>r.clientWidth+.5)&&getComputedStyle(e).visibility!=='hidden'}).slice(0,30).map(e=>{const x=e.getBoundingClientRect(),c=getComputedStyle(e);return {tag:e.tagName,id:e.id,className:String(e.className),left:x.left,right:x.right,width:x.width,overflowX:c.overflowX,minWidth:c.minWidth}});
      return {innerWidth,innerHeight,rootClient:r.clientWidth,rootScroll:r.scrollWidth,bodyClient:b.clientWidth,bodyScroll:b.scrollWidth,scrollX,scrollY,classicScrollbar:innerWidth-r.clientWidth,visualViewport:v?{width:v.width,height:v.height,scale:v.scale}:null,offenders}
    }""")
    # Capture before either the inherited or refined no-overflow assertion.
    step("actual narrow measurements before width assertions",**narrow_observations)
    capture(page,"narrow-before-width-assert")
    return narrow_observations

# The prescribed broad fixed camera is known clipped at 4:3. A single
# predeclared common pan (-42 CSS px vertically) was calculated from the
# union of actual Three source/prior/refined projected vertex bounds.
# Width 1.85m, DPR1, same orthographic orientation/zoom, never per-model fit.
COMMON_PAN_PX=-42
COMMON_PAN_DELTA=[.0079770497887615,-.04589586320324641,.013720525636669777]

def metric_measure(page):
    return page.evaluate("""()=>{
      const c=document.querySelector('#instrument'),w=c.parentElement,o=document.querySelector('.operator'),r=c.getBoundingClientRect(),wr=w.getBoundingClientRect(),op=o.getBoundingClientRect(),s=getComputedStyle(c);
      const rect=b=>({left:b.left,top:b.top,right:b.right,bottom:b.bottom,width:b.width,height:b.height});
      const samples=[];
      for(const fx of [.05,.5,.95])for(const fy of [.05,.5,.95]){
        const x=r.left+r.width*fx,y=r.top+r.height*fy,h=document.elementFromPoint(x,y);
        samples.push({x,y,canvas:h===c,hit:h?.id||h?.tagName||null});
      }
      return {rect:rect(r),documentRect:{left:r.left+scrollX,top:r.top+scrollY,right:r.right+scrollX,bottom:r.bottom+scrollY,width:r.width,height:r.height},
        wrapper:rect(wr),operator:rect(op),operatorOverlap:Math.max(0,Math.min(r.right,op.right)-Math.max(r.left,op.left))*Math.max(0,Math.min(r.bottom,op.bottom)-Math.max(r.top,op.top)),
        buffer:[c.width,c.height],client:[c.clientWidth,c.clientHeight],css:[s.width,s.height],dpr:devicePixelRatio,scroll:[scrollX,scrollY],viewport:[innerWidth,innerHeight],
        samples,camera:labcoterInspection.metrics().exterior};
    }""")

def metric_capture(page,name):
    # Actual browser screenshot of the whole real canvas. The old 1600×1201
    # locator screenshot enclosed fractional document bounds; do not crop it.
    # Align only document origin by <1 CSS px, preserving buffer, width,
    # orientation, camera and projection. The QA single-column fixture keeps
    # neighboring operator controls entirely outside this canvas.
    canvas=page.locator("#instrument");wrap=page.locator(".instrument-wrap")
    canvas.scroll_into_view_if_needed()
    before=metric_measure(page);entry={"name":name,"before":before}
    metric_capture_geometry.append(entry)
    old=wrap.get_attribute("style")
    def exact(m):
        assert m["buffer"]==[1600,1200] and m["client"]==[1600,1200] and m["css"]==["1600px","1200px"] and m["dpr"]==1,m
        assert m["rect"]["width"]==1600 and m["rect"]["height"]==1200,m
        assert m["operatorOverlap"]==0 and all(x["canvas"] for x in m["samples"]),m
        assert m["camera"]==before["camera"],m
    try:
        exact(before)
        d=before["documentRect"];dx=round(d["left"])-d["left"];dy=round(d["top"])-d["top"]
        assert abs(dx)<=.5 and abs(dy)<=.5
        entry["originAlignment"]=[dx,dy]
        wrap.evaluate("(e,d)=>{e.style.transformOrigin='0 0';e.style.transform='translate('+d[0]+'px,'+d[1]+'px)'}",[dx,dy])
        aligned=metric_measure(page);entry["aligned"]=aligned;exact(aligned)
        d=aligned["documentRect"]
        assert all(float(d[k]).is_integer() for k in ("left","top","right","bottom")),d
        assert d["right"]-d["left"]==1600 and d["bottom"]-d["top"]==1200,d
        capture(page,name,True)
        after=metric_measure(page);entry["after"]=after;exact(after)
        assert after["documentRect"]==aligned["documentRect"]
        assert (screens[-1]["width"],screens[-1]["height"])==(1600,1200)
    finally:
        wrap.evaluate("(e,style)=>{if(style===null)e.removeAttribute('style');else e.setAttribute('style',style)}",old)
        entry["restoredStyle"]=wrap.get_attribute("style")==old

def geometry_projection(page,variant):
    # Actual Three source decoder on a detached, non-rendered copy of the pinned
    # donor/compatible vents/refinement, using observed real camera metrics.
    # This is a geometric projection comparison, never an installed measurement
    # or substitute for the actual browser screenshots.
    return page.evaluate("""async variant=>{
      const {makeGeometry,T}=await import('/equipment-prototypes/03-08/current/rig.mjs');
      const {makeExterior}=await import('/equipment-prototypes/03-08/current/exterior.mjs');
      const [o,gz]=await Promise.all(['/equipment/03-08/labcoter2.glb','/simulations/crystal-palace/working-models/03-08.glb.gz'].map(async u=>{const r=await fetch(u);if(!r.ok)throw Error('Geometry source refused');return r.arrayBuffer()}));
      const native=await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      const g=makeGeometry(o,native),ex=makeExterior(g.root,g.get,g.extra);ex.setVariant(variant);
      const v=labcoterInspection.metrics().exterior,canvas=document.querySelector('#instrument'),ratio=canvas.clientWidth/canvas.clientHeight;
      const c=new T.OrthographicCamera(-v.width/2,v.width/2,v.width/(2*ratio),-v.width/(2*ratio),.0002,20);
      c.position.fromArray(v.position);c.lookAt(new T.Vector3(...v.target));c.zoom=v.zoom;c.updateProjectionMatrix();c.updateMatrixWorld(true);
      g.root.updateMatrixWorld(true);const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],whichMin=[],whichMax=[],a=new T.Vector3();
      g.root.traverseVisible(n=>{if(!n.isMesh)return;const p=n.geometry.attributes.position;for(let i=0;i<p.count;i++){
       const x=a.fromBufferAttribute(p,i).applyMatrix4(n.matrixWorld).project(c).toArray();for(let k=0;k<3;k++){
        if(x[k]<min[k]){min[k]=x[k];whichMin[k]=n.name}if(x[k]>max[k]){max[k]=x[k];whichMax[k]=n.name}
       }
      }});
      return {method:'detached exact geometry, observed real camera, derived matrix',variant,min,max,whichMin,whichMax,camera:{position:v.position,target:v.target,width:v.width,zoom:v.zoom,ratio},projectionMatrix:c.projectionMatrix.toArray(),viewMatrix:c.matrixWorldInverse.toArray(),cameraWorldMatrix:c.matrixWorld.toArray(),wholeBody:min[0]>=-1&&max[0]<=1&&min[1]>=-1&&max[1]<=1};
    }""",variant)

def common_broad(page,variant,initial):
    pose(page,"broad");canvas=page.locator("#instrument");canvas.scroll_into_view_if_needed()
    before=metrics(page)["exterior"];box=canvas.bounding_box()
    assert box and box["width"]==1600 and box["height"]==1200
    x=box["x"]+800;y=box["y"]+600
    # Trusted existing OrbitControls right-button screen-space pan; no private
    # state mutation, resize, zoom, or camera fitting.
    page.mouse.move(x,y);page.mouse.down(button="right")
    page.mouse.move(x,y+COMMON_PAN_PX,steps=1);page.mouse.up(button="right");wait(page)
    after=metrics(page)["exterior"]
    assert after["width"]==before["width"]==1.85 and after["zoom"]==before["zoom"]==1
    for k in range(3):
        for key_name in ("position","target"):
            assert abs((after[key_name][k]-before[key_name][k])-COMMON_PAN_DELTA[k])<2e-8,(variant,key_name,before,after)
        assert abs((after["position"][k]-after["target"][k])-(before["position"][k]-before["target"][k]))<2e-8
    bounds=geometry_projection(page,variant);assert bounds["wholeBody"],bounds
    assert snap(page)["journal"]==[] and raw(page) is None and metrics(page)["couponUUID"]==initial["couponUUID"]
    name="metric-"+variant+"-broad-common-pan";metric_capture(page,name)
    supplemental_views.append(dict(name=name,variant=variant,pose="broad-common-pan",projection="orthographic",position=after["position"],target=after["target"],width=1.85,zoom=1,dpr=1,pixels=[1600,1200],panCssPx=COMMON_PAN_PX,commonDelta=COMMON_PAN_DELTA,geometryProjection=bounds,sha256=screens[-1]["sha256"]))

def metric_compare(page,initial):
    # Dedicated metric inspection only: make the real canvas exactly 1600 ×
    # 1200 physical pixels at DPR1, with equal CSS length in every variant.
    # This is not a fitted box or a layout change to the product.
    initial_viewport=page.viewport_size
    canvas=page.locator("#instrument")
    elements={name:page.locator(selector) for name,selector in {"main":"main.wrap","workbench":".workbench","viewer":".viewer","wrap":".instrument-wrap","canvas":"#instrument"}.items()}
    old_styles={name:e.get_attribute("style") for name,e in elements.items()}
    assert raw(page) is None and len(snap(page)["journal"])==0
    positions={}
    expected={"broad":1.85,"front":1.85,"rear":1.85,"side":1.85,"fascia":.56,"fasciaOblique":.56,"viewport":.22}
    try:
        page.set_viewport_size({"width":2000,"height":1480})
        elements["main"].evaluate("e=>{e.style.width='1800px';e.style.maxWidth='none'}")
        elements["workbench"].evaluate("e=>{e.style.display='grid';e.style.gridTemplateColumns='minmax(0,1fr)'}")
        elements["wrap"].evaluate("e=>{e.style.width='1600px';e.style.maxWidth='none'}")
        canvas.evaluate("""e=>{e.style.width='1600px';e.style.height='1200px';e.style.maxWidth='none';e.style.border='0'}""")
        page.wait_for_function("document.querySelector('#instrument').width===1600 && document.querySelector('#instrument').height===1200")
        for variant in ("source","prior","refined"):
            exterior(page,variant)
            for camera_name,width in expected.items():
                pose(page,camera_name)
                actual=metrics(page)
                v=actual["exterior"]
                assert v["pose"]==camera_name and v["width"]==width and v["zoom"]==1
                descriptor={k:v[k] for k in ("position","target","width","zoom")}
                if camera_name in positions:assert descriptor==positions[camera_name],(variant,camera_name,descriptor)
                else:positions[camera_name]=descriptor
                assert actual["couponUUID"]==initial["couponUUID"] and actual["couponParent"]==initial["couponParent"] and actual["sleeveVisible"]
                assert snap(page)["journal"]==[] and raw(page) is None
                shot="metric-"+variant+"-"+camera_name
                projected=geometry_projection(page,variant) if camera_name in ("broad","front","rear","side") else None
                if camera_name=="broad":
                    assert projected and not projected["wholeBody"] and projected["min"][1]<-1
                elif projected:assert projected["wholeBody"],projected
                metric_capture(page,shot)
                assert (screens[-1]["width"],screens[-1]["height"])==(1600,1200)
                metric_views.append(dict(variant=variant,pose=camera_name,projection="orthographic",**descriptor,bounds=v["bounds"],geometryProjection=projected,frameNote="Prescribed original broad pose: lower body clipped at 4:3; see separately labeled common whole-body pan." if camera_name=="broad" else "Prescribed fixed metric view",pixels=[1600,1200],dpr=1,sha256=screens[-1]["sha256"],name=shot))
            common_broad(page,variant,initial)
            pose(page,"front")
            assert page.evaluate("labcoterInspection.firstHit('view_window',[.012,0,0])")=="view_window"
        assert len(metric_views)==21 and len(supplemental_views)==3
        step("actual common whole-body broad supplemental views",panCssPx=COMMON_PAN_PX,commonDelta=COMMON_PAN_DELTA,count=3,originalBroadClipped=True)
        by_variant={v:next(s["bounds"] for s in metric_views if s["variant"]==v) for v in ("source","prior","refined")}
        def eq(a,b,tol=1e-7):return abs(a-b)<tol
        source,prior,refined=[by_variant[v] for v in ("source","prior","refined")]
        assert source==prior and eq(source["size"][0],.495) and eq(source["size"][1],1.283) and eq(source["size"][2],.615)
        assert (eq(refined["size"][0],source["size"][0]) and eq(refined["size"][1],source["size"][1]) and eq(refined["min"][1],0)
            and eq(refined["max"][2]-source["max"][2],.020807348879154) and eq(source["min"][2]-refined["min"][2],.0040000138627365))
        step("actual three-variant matched orthographic metric views",count=len(metric_views),widths=expected,bounds=by_variant,pixels=[1600,1200],dpr=1)
        # A refined new physical mesh is the first hit, but a real click on it
        # cannot mutate or fall through to a hidden source action.
        for camera_name,part,local,first in [
            ("fascia","static-controller-furnace",[0,.007,.011],"furnace-blank-screen"),
            ("fascia","static-emergency-cap",[0,0,.0095],"emergency-cap-mushroom"),
            ("front","static-access-latch",[0,0,.01],"latch-grip")]:
            pose(page,camera_name);canvas.scroll_into_view_if_needed()
            observed=page.evaluate("([name,local])=>labcoterInspection.firstHit(name,local)",[part,local])
            assert observed==first,(part,observed)
            point=page.evaluate("([name,local])=>labcoterInspection.project(name,local)",[part,local])
            before=snap(page);before_input=page.evaluate("labcoterInspection.lastInput()");page.mouse.click(*point);wait(page)
            assert snap(page)==before and raw(page) is None and page.evaluate("labcoterInspection.lastInput()")==before_input and page.evaluate("labcoterInspection.writable()")
            step("actual static first hit refused mutation "+part,hit=observed,point=point)
        pose(page,"fascia");page.locator("#labels").click();assert metrics(page)["exterior"]["labelsOn"]
        font=observe_labels(page,"metric-desktop-fascia")
        assert len(font)==4 and all(f["size"]>=14 for f in font),font
        metric_capture(page,"metric-refined-fascia-labels")
        step("actual visible nonpickable controller labels",labels=font)
        page.locator("#labels").click();assert not metrics(page)["exterior"]["labelsOn"]
    finally:
        for name in ("canvas","wrap","workbench","viewer","main"):
            elements[name].evaluate("(e,style)=>{if(style===null)e.removeAttribute('style');else e.setAttribute('style',style)}",old_styles[name])
            assert elements[name].get_attribute("style")==old_styles[name]
        page.set_viewport_size(initial_viewport)
        wait(page)
    exterior(page,"refined")

def recover(page):
    s=snap(page)["state"]
    if s["held"]:action(page,"release");s=snap(page)["state"]
    if s["custody"]=="holder":
        if not s["cutaway"]:action(page,"cutaway")
        action(page,"retrieve")
    if snap(page)["state"]["cutaway"]:action(page,"cutaway")
    assert page.evaluate("labcoterInspection.canImport()")
def upload(page,name,answer=None,repair=False):
    if answer is not None:answers.append(answer)
    page.locator("#repair-file" if repair else "#import-file").set_input_files(str(out/name))
def deferred_upload(page,name):
    page.evaluate("""()=>{const original=File.prototype.text;File.prototype.text=function(){const f=this;return new Promise((resolve,reject)=>{window.releaseUpload=()=>{File.prototype.text=original;original.call(f).then(resolve,reject)}})}}""")
    upload(page,name);page.wait_for_function("typeof window.releaseUpload==='function'")
def model_click(page,name,expected,payload=None,local=None):
    page.locator("#instrument").scroll_into_view_if_needed()
    before=len(snap(page)["journal"])
    point=page.evaluate("([name,local])=>labcoterInspection.project(name,local)",[name,local or [0,0,0]])
    page.mouse.click(*point);wait(page)
    s=snap(page);assert len(s["journal"])==before+1,(name,point,page.locator("#event").inner_text(),s["journal"][-1:])
    event=s["journal"][-1];assert event["type"]==expected and event["payload"]==payload,(name,event)
    assert page.evaluate("labcoterInspection.lastInput()")=="model:"+name
    step("trusted source pointer "+name,point=point,event=event)
def download(page,selector,name):
    with page.expect_download() as d:page.locator(selector).click()
    d.value.save_as(out/name)
def result(page,which):
    s=snap(page)["state"];r=s["report"]["result"];flags=s["report"]["flags"]
    assert r["witnessId"]==("SCS-GEO-W01" if which=="masked" else "SCS-GEO-W02")
    assert [f["offsetUm"] for f in r["faces"]]==([2.5,2.5,0] if which=="masked" else [2.5,2.5,.5])
    assert [f["tangentUm"] for f in r["faces"]]==[0,0,0]
    assert r["passed"]==(which=="masked") and r["faces"][2]["contactOpen"]==(which=="masked")
    assert r["parentRevision"]==0 and r["revision"]==1 and s["specimen"]["materialRevision"]==0
    assert flags["authoredGeometryComparison"] and not any(flags[k] for k in ("actualDeposition","materialRevisionChanged","physicalCoatingPrediction","measuredMetrology","calibrated","operationQualified","hardwareControl"))
    step("authored read-only witness "+r["witnessId"],offsets=[f["offsetUm"] for f in r["faces"]],flags=flags,passed=r["passed"])
    return r
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chrome,headless=True,args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        step("actual browser",version=browser.version)
        ctx=browser.new_context(viewport={"width":1440,"height":1080},device_scale_factor=1,color_scheme="dark",accept_downloads=True)
        page=ctx.new_page();init(page)
        assert page.evaluate("labcoterInspection.writable()")
        m=metrics(page);assert m["couponParent"]=="authored_dry_transfer_tray" and m["sleeveVisible"] and len(m["details"])==32 and "WebGL 2" in m["webgl"]
        step("verified source donor initial geometry",**m)
        observe_renderer(browser,page)
        metric_compare(page,m)
        pose(page,"broad");capture(page,"01-overview-dark-page")
        for name in ["broad","front","rear","side"]:pose(page,name);capture(page,"02-metric-"+name,True)
        pose(page,"front");model_click(page,"view_window","cutaway",local=[.012,0,0])
        assert not metrics(page)["sleeveVisible"]
        pose(page,"tray");capture(page,"03-tray-witness",True)
        page.evaluate("""()=>{const real=window.requestAnimationFrame;window.staleDryRAF={count:0,restore:()=>{window.requestAnimationFrame=real}};window.requestAnimationFrame=function(cb){if(cb.name==="tick"&&Function.prototype.toString.call(cb).includes("motionProgress(time,begin,duration)")&&!window.staleDryRAF.count){window.staleDryRAF.count++;return real.call(window,()=>cb(-1))}return real.call(window,cb)}}""")
        model_click(page,"WITNESS_RECT","mount",local=[0,.00025,0])
        assert page.evaluate("staleDryRAF.count")==1;page.evaluate("staleDryRAF.restore()")
        assert metrics(page)["couponParent"]=="CHAMBER" and metrics(page)["couponUUID"]==m["couponUUID"]
        step("actual dry mount retained same-body donor with stale RAF")
        pose(page,"chamber");capture(page,"04-display-cutaway-holder",True)
        pose(page,"coupon");capture(page,"05-coupon-tags",True)
        model_click(page,"authored_tag_p1","face","P1")
        pose(page,"panel");capture(page,"06-teaching-panel-before",True)
        model_click(page,"authored_dry_teaching_panel","inspect",local=[.096,-.025,0])
        a=result(page,"masked");capture(page,"07-matched-report-dark")
        download(page,"#export-report","W01-report.json");assert json.loads((out/"W01-report.json").read_text())==a
        download(page,"#export","W01-session.json");saved=(out/"W01-session.json").read_text();assert raw(page)==saved
        mounted=snap(page);identity=metrics(page)["couponUUID"]
        for variant in ("source","prior","refined"):
            exterior(page,variant);assert snap(page)==mounted and raw(page)==saved and metrics(page)["couponUUID"]==identity and metrics(page)["couponParent"]=="CHAMBER" and not metrics(page)["sleeveVisible"]
            pose(page,"coupon");assert page.evaluate("labcoterInspection.firstHit('authored_tag_p1')")=="authored_tag_p1"
            pose(page,"panel");assert page.evaluate("labcoterInspection.firstHit('authored_dry_teaching_panel',[.096,-.025,0])")=="authored_dry_teaching_panel"
        step("actual visual switching preserves exact mounted report and same body",sha256=hashlib.sha256(saved.encode()).hexdigest())

        assert page.locator("#import-btn").is_disabled()
        upload(page,"W01-session.json");page.wait_for_function("document.querySelector('#event').textContent.includes('Import refused')")
        assert raw(page)==saved
        second=ctx.new_page();init(second);assert not second.evaluate("labcoterInspection.writable()");assert raw(second)==saved;second.close()
        page.reload();wait(page);assert page.evaluate("labcoterInspection.writable()") and raw(page)==saved
        step("same exact bytes reload and competing tab inspection-only",digest=hashlib.sha256(saved.encode()).hexdigest())
        page.evaluate("""()=>{const gl=document.querySelector('#instrument').getContext('webgl2');window.testLoss=gl.getExtension('WEBGL_lose_context');if(!testLoss)throw Error('extension unavailable');testLoss.loseContext()}""")
        page.wait_for_function("!labcoterInspection.writable()");assert raw(page)==saved
        page.evaluate("testLoss.restoreContext()");page.wait_for_function("labcoterInspection.writable()",timeout=20000);assert raw(page)==saved
        step("real same-canvas context loss and restoration exact stored bytes")
        recover(page);terminal_raw=raw(page)
        tamper=json.loads(saved);tamper["state"]["report"]["result"]["faces"][0]["offsetUm"]=9
        (out/"tamper.json").write_text(json.dumps(tamper));upload(page,"tamper.json")
        page.wait_for_function("document.querySelector('#event').textContent.includes('Import refused')");assert raw(page)==terminal_raw
        upload(page,"W01-session.json",False);page.wait_for_function("document.querySelector('#event').textContent.includes('Replacement canceled')");assert raw(page)==terminal_raw
        deferred_upload(page,"W01-session.json");action(page,"cutaway");action(page,"mount");newer=raw(page)
        page.evaluate("releaseUpload();delete window.releaseUpload")
        page.wait_for_function("document.querySelector('#event').textContent.includes('station changed')");assert raw(page)==newer
        step("async upload cannot replace newer holder custody");recover(page)
        terminal_raw=raw(page);deferred_upload(page,"W01-session.json")
        page.evaluate("()=>{window.testLoss=document.querySelector('#instrument').getContext('webgl2').getExtension('WEBGL_lose_context');testLoss.loseContext()}")
        page.wait_for_function("!labcoterInspection.writable()");page.evaluate("testLoss.restoreContext()");page.wait_for_function("labcoterInspection.writable()",timeout=20000)
        page.evaluate("releaseUpload();delete window.releaseUpload");page.wait_for_function("document.querySelector('#event').textContent.includes('station changed')");assert raw(page)==terminal_raw
        step("async upload invalidated through actual context change")
        # Trusted native select key changes authored ID only at terminal.
        page.locator("#which").press("ArrowDown")
        assert snap(page)["state"]["which"]=="contact-mark" and snap(page)["state"]["specimen"]["id"]=="SCS-GEO-W02"
        assert snap(page)["state"]["report"] is None
        pose(page,"panel");model_click(page,"authored_dry_teaching_panel","cutaway",local=[-.096,-.026,0])
        pose(page,"tray");model_click(page,"WITNESS_RECT","mount",local=[0,.00025,0])
        pose(page,"coupon");model_click(page,"authored_tag_p1","face","P1");capture(page,"08-fault-tag-focus",True)
        pose(page,"panel");model_click(page,"authored_dry_teaching_panel","inspect",local=[.096,-.025,0]);b=result(page,"contact-mark");capture(page,"09-fault-report-dark");capture_units(page,"unit-report-desktop-dark")
        download(page,"#export-report","W02-report.json");assert json.loads((out/"W02-report.json").read_text())==b
        download(page,"#export","W02-session.json");exported=(out/"W02-session.json").read_text();assert raw(page)==exported
        recover(page);upload(page,"W02-session.json",True);page.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')");assert raw(page)==exported
        pose(page,"broad");page.locator("#theme").click();capture(page,"10-overview-light");capture_units(page,"unit-report-desktop-light")
        mobile=browser.new_context(viewport={"width":390,"height":844},device_scale_factor=1,color_scheme="light",has_touch=True,is_mobile=True)
        narrow=mobile.new_page();init(narrow);upload(narrow,"W02-session.json",True);narrow.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')")
        narrow_layout=observe_narrow_before_assert(narrow)
        assert raw(narrow)==exported and narrow.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        assert narrow_layout["rootScroll"]==narrow_layout["rootClient"] and narrow_layout["bodyScroll"]<=narrow_layout["rootClient"] and narrow_layout["scrollX"]==0,narrow_layout
        step("exact narrow exterior layout no horizontal overflow",**narrow_layout)
        pose(narrow,"fascia");narrow.locator("#labels").click()
        labels=observe_labels(narrow,"narrow-fascia")
        assert labels and all(x["size"]>=14 for x in labels)
        capture(narrow,"narrow-exterior-fascia-labels",True)
        narrow.locator("#labels").click();pose(narrow,"broad")

        capture(narrow,"11-mobile-light");capture_units(narrow,"unit-report-mobile-light");narrow.locator("#theme").click();capture(narrow,"12-mobile-dark");capture_units(narrow,"unit-report-mobile-dark");step("fresh narrow imported W02 with theme control",width=390);mobile.close()
        forensic=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True)
        bad=forensic.new_page();init(bad)
        codes=bad.evaluate("(k)=>{const text='not JSON '+String.fromCharCode(0,0xd800,13,10);localStorage.setItem(k,text);return text.split('').map(c=>c.charCodeAt(0))}",key)
        bad.reload();wait(bad);assert bad.evaluate("labcoterInspection.corrupt()&&labcoterInspection.canRepair()&&!labcoterInspection.writable()")
        assert bad.locator("#custody").inner_text()=="Unknown saved state";capture(bad,"13-damaged-record")
        download(bad,"#export","damaged.utf16le.bin");assert (out/"damaged.utf16le.bin").read_bytes()==b"".join(x.to_bytes(2,"little") for x in codes)
        upload(bad,"tamper.json",repair=True);bad.wait_for_function("document.querySelector('#event').textContent.includes('Repair refused')")
        assert bad.evaluate("(k)=>localStorage.getItem(k).split('').map(c=>c.charCodeAt(0))",key)==codes
        upload(bad,"W02-session.json",False,True);bad.wait_for_function("document.querySelector('#event').textContent.includes('Replacement canceled')")
        assert bad.evaluate("(k)=>localStorage.getItem(k).split('').map(c=>c.charCodeAt(0))",key)==codes
        upload(bad,"W02-session.json",True,True);bad.wait_for_function("document.querySelector('#event').textContent.includes('Damaged record repaired')");assert raw(bad)==exported
        step("exact forensic UTF-16LE bytes and explicit validated repair",bytes=len(codes)*2);forensic.close()
        deniedctx=browser.new_context(viewport={"width":1100,"height":900})
        # Test instrumentation only: seed exact prior mounted W02 bytes using
        # native storage, then deny only the instrument's getItem calls.
        deniedctx.add_init_script("""(()=>{
            if(location.origin!==ORIGIN)return;
            const key=KEY,originalGet=Storage.prototype.getItem,originalSet=Storage.prototype.setItem;
            if(!sessionStorage.getItem('qa-denied-seeded')){
                originalSet.call(localStorage,key,EXPORTED);
                sessionStorage.setItem('qa-denied-seeded','yes');
            }
            if(sessionStorage.getItem('qa-denied-release'))return;
            window.qaDenied={reads:0,writes:0,readOriginal:()=>originalGet.call(localStorage,key)};
            Storage.prototype.getItem=function(k){if(this===localStorage&&k===key){qaDenied.reads++;throw new DOMException('Synthetic storage read denied','SecurityError')}return originalGet.call(this,k)};
            Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===key)qaDenied.writes++;return originalSet.call(this,k,v)};
        })()""".replace("EXPORTED",json.dumps(exported)).replace("ORIGIN",json.dumps(base)).replace("KEY",json.dumps(key)))
        denied=deniedctx.new_page();init(denied)
        assert denied.evaluate("!labcoterInspection.writable()&&!labcoterInspection.canExport()&&!labcoterInspection.canImport()&&!labcoterInspection.canRepair()&&!labcoterInspection.corrupt()")
        assert snap(denied) is None and denied.evaluate("qaDenied.reads>=2&&qaDenied.writes===0")
        assert denied.evaluate("qaDenied.readOriginal()")==exported
        assert denied.locator("#sample").inner_text()=="Unknown saved witness"
        for id in ["sleeve","custody","revision","inspection"]:assert denied.locator("#"+id).inner_text()=="Unknown saved state"
        for id in ["which","face"]:assert denied.locator("#"+id).input_value()=="" and denied.locator("#"+id).is_disabled()
        for id in ["export","import-btn","repair-btn","export-report"]:assert denied.locator("#"+id).is_disabled()
        assert denied.locator("#journal li").count()==0 and denied.locator("#faces tr").count()==0
        assert "No durable state recovered" in denied.locator("#outcome").inner_text()
        assert "no coordinates recovered" in denied.locator("#tag-readout").inner_text()
        assert "No durable state recovered" in denied.locator("#record-status").inner_text()
        dm=metrics(denied);assert dm["couponParent"] is None and dm["couponUUID"] is None and dm["sleeveVisible"] is None and not dm["witnessVisible"]
        pose(denied,"front");point=denied.evaluate("labcoterInspection.project('view_window',[.012,0,0])");denied.mouse.click(*point)
        assert denied.evaluate("qaDenied.readOriginal()")==exported and denied.evaluate("qaDenied.writes===0")
        capture(denied,"14-storage-read-denied")
        denied.evaluate("sessionStorage.setItem('qa-denied-release','yes')");denied.reload();wait(denied)
        assert denied.evaluate("labcoterInspection.writable()") and raw(denied)==exported
        assert snap(denied)["state"]["specimen"]["id"]=="SCS-GEO-W02" and metrics(denied)["couponParent"]=="CHAMBER" and metrics(denied)["witnessVisible"]
        step("actual denied storage read hides unknown state; restored exact mounted W02 on reload",priorSHA256=hashlib.sha256(exported.encode()).hexdigest())
        deniedctx.close()
        capctx=browser.new_context(viewport={"width":1100,"height":900});cap=capctx.new_page();init(cap)
        action(cap,"cutaway");action(cap,"mount")
        for _ in range(122):action(cap,"cutaway")
        assert len(snap(cap)["journal"])==124 and snap(cap)["state"]["cutaway"]
        action(cap,"hold");action(cap,"release");assert len(snap(cap)["journal"])==126
        action(cap,"cutaway");assert len(snap(cap)["journal"])==126 and "recovery reserve" in cap.locator("#event").inner_text()
        recover(cap);assert len(snap(cap)["journal"])==128;capture(cap,"15-terminal-cap")
        step("actual trusted controls recovered dry witness at journal cap",events=128)
        capctx.close();ctx.close();browser.close()
        assert not answers,answers;assert not errors,errors
        assert all(r.startswith(base) or r.startswith("blob:") for r in requests),requests
        step("no page errors or external asset requests",requests=len(requests))
finally:
    (out/"evidence.json").write_text(json.dumps(dict(events=events,screens=screens,unitScreens=unit_screens,metricViews=metric_views,supplementalViews=supplemental_views,metricCaptureGeometry=metric_capture_geometry,actualRenderer=actual_renderer,narrowObservations=narrow_observations,labelObservations=label_observations,errors=errors,requests=requests,dialogs=dialogs),indent=2))
    server.shutdown()
