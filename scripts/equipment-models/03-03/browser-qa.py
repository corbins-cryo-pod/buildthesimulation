#!/usr/bin/env python3
"""Prospective actual Chromium capture. No simulated screenshots or browser success claims."""
import argparse, functools, hashlib, http.server, json, pathlib, threading, time
from playwright.sync_api import sync_playwright, expect, TimeoutError as PlaywrightTimeoutError

KEY = "bts.instrument.03-03.current.v1"
ROUTE = "/equipment/03-03/current/"
# Same explicit headful software-WebGL profile as the independently observed
# successful Ubuntu 24.04 / Chrome 158 BJD1800 V5 runner (run 52511204793).
# This is QA-only configuration, not a physical GPU or product capability claim.
CHROME_ARGS = ["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"]
parser = argparse.ArgumentParser()
parser.add_argument("--public", type=pathlib.Path, required=True)
parser.add_argument("--out", type=pathlib.Path, required=True)
parser.add_argument("--chrome", type=pathlib.Path, required=True)
parser.add_argument("--headful", action="store_true")
args = parser.parse_args()
args.out.mkdir(parents=True, exist_ok=True)
evidence = {"metricViews":[],"metricImages":[],"metricCaptureGeometry":[],"visualStaticHits":[],"labelObservations":{},"browser":None, "startupObserver":{"installed":False,"mode":"passive DOM, console, network and screenshots only; no injected Canvas observer"}, "checks":[], "captures":[], "rawRecords":[], "errors":[], "externalRequests":[], "localRequests":0, "pass":False, "startupCaptures":[], "startupSnapshots":[] }
diagnostics={"startupObserver":"intentionally absent; existing WebGL context queried after readiness only","console":[],"responses":[],"requestFailures":[],"startup":[],"captureErrors":[]}

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*_): pass

server = http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=str(args.public.resolve())))
threading.Thread(target=server.serve_forever,daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}{ROUTE}"

def record(bucket,value):
    target=diagnostics[bucket]
    if len(target)<2000: target.append(value)
    else: diagnostics[bucket+"Truncated"]=True

def flush_diagnostics():
    (args.out/"startup-diagnostics.json").write_text(json.dumps(diagnostics,indent=2,ensure_ascii=True)+"\n")
    (args.out/"evidence.json").write_text(json.dumps(evidence,indent=2)+"\n")

def monitor_context(browser,**options):
    ctx=browser.new_context(**options)
    def monitor_page(page):
        page.on("pageerror",lambda err:evidence["errors"].append(str(err)))
        page.on("console",lambda msg:record("console",{"time":time.monotonic(),"page":page.url,"type":msg.type,"text":msg.text,"location":msg.location}))
    ctx.on("page",monitor_page)
    def response_received(response):
        record("responses",{"time":time.monotonic(),"url":response.url,"status":response.status,"resourceType":response.request.resource_type,"contentType":response.headers.get("content-type")})
    ctx.on("response",response_received)
    ctx.on("requestfailed",lambda req:record("requestFailures",{"time":time.monotonic(),"url":req.url,"resourceType":req.resource_type,"failure":req.failure}))
    def track(request):
        if request.url.startswith(f"http://127.0.0.1:{server.server_port}/"):
            evidence["localRequests"]+=1
        elif request.url.startswith(("http://","https://")):
            evidence["externalRequests"].append(request.url)
    ctx.on("request",track)
    return ctx

def observe_browser_command_line(browser):
    evidence["requestedBrowserArguments"]=CHROME_ARGS
    cdp=None
    try:
        cdp=browser.new_browser_cdp_session()
        observed=cdp.send("Browser.getBrowserCommandLine")["arguments"]
        evidence["observedBrowserArguments"]=observed
        evidence["requiredFlagsObserved"]=all(flag in observed for flag in CHROME_ARGS)
    except Exception as e:
        evidence["observedBrowserArgumentsError"]=str(e)
    finally:
        if cdp:
            try: cdp.detach()
            except Exception as e: record("captureErrors",{"label":"browser-command-line-detach","error":str(e)})
    flush_diagnostics()

def observe_browser_gpu(browser,label):
    # After the readiness verdict only; do not create another context or change
    # the original station's startup path. Record actual CDP response, not assumed SwiftShader.
    cdp=None
    try:
        cdp=browser.new_browser_cdp_session()
        gpu=cdp.send("SystemInfo.getInfo").get("gpu",{})
        evidence["observedBrowserGPU"]={"label":label,"devices":gpu.get("devices"),"auxAttributes":gpu.get("auxAttributes"),"featureStatus":gpu.get("featureStatus")}
    except Exception as e:
        evidence["observedBrowserGPUError"]={"label":label,"error":str(e)}
    finally:
        if cdp:
            try: cdp.detach()
            except Exception as e: record("captureErrors",{"label":"browser-gpu-detach","error":str(e)})
    flush_diagnostics()

def check(name, condition):
    assert condition, name
    evidence["checks"].append(name)

def capture(page,name):
    out=args.out/(name+".png")
    page.screenshot(path=str(out),animations="disabled")
    evidence["captures"].append({"name":out.name,"sha256":hashlib.sha256(out.read_bytes()).hexdigest()})

def state(page):
    return page.evaluate("window.bts0303Diagnostics.state")

def raw(page):
    return page.evaluate("(key)=>localStorage.getItem(key)",KEY)

def retain_raw(page,name):
    text=raw(page)
    data=b"" if text is None else text.encode("utf-8","surrogatepass")
    out=args.out/(name+".json.raw")
    out.write_bytes(data)
    evidence["rawRecords"].append({"name":out.name,"present":text is not None,"bytes":len(data),"sha256":hashlib.sha256(data).hexdigest()})
    return text

def lose_graphics(page):
    page.evaluate("""()=>{const c=document.querySelector("#instrument"),gl=c.getContext("webgl2");
      if(!gl||!gl.getParameter(gl.VERSION).includes("WebGL 2.0"))throw Error("Actual WebGL2 unavailable");
      window.btsQALossEvents=0;c.addEventListener("webglcontextlost",()=>window.btsQALossEvents++,{once:true});
      window.btsQAExt=gl.getExtension("WEBGL_lose_context");if(!window.btsQAExt)throw Error("WEBGL_lose_context unavailable");
      window.btsQAExt.loseContext();if(!gl.isContextLost())throw Error("WebGL loss not observed synchronously")}""")
    page.wait_for_function("!bts0303Diagnostics.ready && window.btsQALossEvents===1")

def restore_graphics(page):
    page.wait_for_timeout(350);page.evaluate("btsQAExt.restoreContext()")
    page.wait_for_function("bts0303Diagnostics.ready")

def delay_read(page):
    page.evaluate("""()=>{const old=File.prototype.text;File.prototype.text=function(){
      return new Promise((resolve,reject)=>{window.btsQARead=()=>old.call(this).then(resolve,reject)})
    }}""")

def button(page,name):
    page.locator(f'[data-action="{name}"]').click()

def view(page,name):
    page.locator(f'[data-view="{name}"]').click()
    page.wait_for_timeout(600)

def settle(page):
    page.wait_for_function("window.bts0303Diagnostics && bts0303Diagnostics.ready")
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(850)

# Startup observations are passive DOM, console, actual HTTP responses and
# screenshots only. No injected script or Canvas getContext monkeypatch is installed.
# Actual WebGL metadata is queried from the existing context only after readiness.
STARTUP_STATE = r"""()=>{
 const c=document.querySelector("#instrument"),box=c?.getBoundingClientRect();
 const text=id=>document.getElementById(id)?.textContent||null;
 const bts=window.bts0303Diagnostics;
 let ready=null,authority=null,diagError=null,stored=null;
 try{if(bts){ready=bts.ready;authority=bts.authority}}catch(e){diagError=String(e)}
 try{const raw=localStorage.getItem("bts.instrument.03-03.current.v1");stored={present:raw!==null,codeUnits:raw?.length||0}}catch(e){stored={error:String(e)}}
 return {url:location.href,readyState:document.readyState,secureContext:isSecureContext,cryptoSubtle:!!globalThis.crypto?.subtle,
  locks:!!navigator.locks,fonts:document.fonts?.status||null,diagnosticsDefined:!!bts,ready,authority,diagError,stored,
  authorityText:text("authority"),eventText:text("event"),sequenceText:text("sequence"),selectedText:text("selected"),
  actionButtons:Array.from(document.querySelectorAll("[data-action]")).map(x=>({action:x.dataset.action,disabled:x.disabled,text:x.textContent})),
  viewport:[innerWidth,innerHeight,devicePixelRatio],
  canvas:c?{width:c.width,height:c.height,clientWidth:c.clientWidth,clientHeight:c.clientHeight,rect:box?{x:box.x,y:box.y,width:box.width,height:box.height}:null}:null,
  startupObserver:"intentionally absent; no injected script or Canvas API patch"
 };
}"""

def startup_snapshot(page,label,deadline,begin,screenshot=False):
    # One absolute readiness budget. No probe/capture can intentionally extend it.
    ms=max(0,int((deadline-time.monotonic())*1000))
    if ms<=100: return
    item={"label":label,"elapsedMs":round((time.monotonic()-begin)*1000)}
    try:
        item["dom"]=page.wait_for_function(STARTUP_STATE,timeout=min(ms,1200)).json_value()
    except Exception as e:
        item["domError"]=str(e)
    diagnostics["startup"].append(item)
    evidence["startupSnapshots"].append({"label":label,"elapsedMs":item["elapsedMs"],"domRecorded":"dom" in item})
    if screenshot:
        ms=max(0,int((deadline-time.monotonic())*1000))
        if ms>100:
            out=args.out/(label+".png")
            try:
                # Actual page image, before readiness deadline, no animation suppression.
                page.screenshot(path=str(out),timeout=min(ms,1500))
                complete=time.monotonic();evidence["startupCaptures"].append({"name":out.name,"sha256":hashlib.sha256(out.read_bytes()).hexdigest(),"elapsedMs":round((complete-begin)*1000),"withinDeadline":complete<=deadline})
            except Exception as e:
                record("captureErrors",{"label":label,"error":str(e)})
    flush_diagnostics()

def settle_initial(page):
    # Same predicate and original 30-second readiness window; collect observations
    # inside that wall-clock budget without choosing a different success condition.
    begin=time.monotonic();deadline=begin+30
    startup_snapshot(page,"startup-initial",deadline,begin,screenshot=True)
    predicate="window.bts0303Diagnostics && bts0303Diagnostics.ready"
    for boundary,label,shot in [(4,"startup-04s",False),(12,"startup-12s",False),(23,"startup-23s",True),(30,None,False)]:
        remaining=min(deadline,begin+boundary)-time.monotonic()
        if remaining>0:
            try:
                page.wait_for_function(predicate,timeout=max(1,int(remaining*1000)))
            except PlaywrightTimeoutError:
                pass
            else:
                startup_snapshot(page,"startup-ready",deadline,begin,screenshot=True)
                page.evaluate("document.fonts.ready")
                page.wait_for_timeout(850)
                return
        if label: startup_snapshot(page,label,deadline,begin,screenshot=shot)
    flush_diagnostics()
    raise PlaywrightTimeoutError("Original 30000ms startup readiness deadline elapsed; see actual startup-diagnostics.json and startup screenshots")

# Read-only measurement of the actual narrow page before the unchanged acceptance
# assertion. No CSS edits, scrollbar suppression, scrolling, or viewport changes.
NARROW_LAYOUT = r"""()=>{
 const root=document.documentElement,body=document.body,view=window.visualViewport;
 const rect=e=>{const r=e.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height}};
 const dims=e=>({clientWidth:e.clientWidth,scrollWidth:e.scrollWidth,offsetWidth:e.offsetWidth,rect:rect(e)});
 const path=e=>{
  if(e.id)return "#"+CSS.escape(e.id);
  let a=[],p=e;
  while(p&&p!==root&&a.length<12){
   let name=p.tagName.toLowerCase();const siblings=p.parentElement?Array.from(p.parentElement.children).filter(x=>x.tagName===p.tagName):[];
   if(siblings.length>1)name+=":nth-of-type("+(siblings.indexOf(p)+1)+")";
   a.unshift(name);if(p.parentElement?.id){a.unshift("#"+CSS.escape(p.parentElement.id));break;}p=p.parentElement;
  }return a.join(" > ")||"html";
 };
 const style=e=>{const c=getComputedStyle(e);return {
  display:c.display,position:c.position,visibility:c.visibility,width:c.width,minWidth:c.minWidth,maxWidth:c.maxWidth,
  boxSizing:c.boxSizing,overflowX:c.overflowX,overflowY:c.overflowY,overflowWrap:c.overflowWrap,whiteSpace:c.whiteSpace,
  flexWrap:c.flexWrap,flexBasis:c.flexBasis,flexShrink:c.flexShrink,gridTemplateColumns:c.gridTemplateColumns,
  marginLeft:c.marginLeft,marginRight:c.marginRight,paddingLeft:c.paddingLeft,paddingRight:c.paddingRight,
  transform:c.transform
 }};
 const boundary=root.clientWidth;
 const offenders=[];
 for(const e of document.querySelectorAll("*")){
  const r=rect(e),c=getComputedStyle(e);
  if(c.display==="none"||(!r.width&&!r.height))continue;
  const outsideLeft=r.left < -0.5, outsideRight=r.right > boundary+0.5;
  const internalOverflow=e.scrollWidth > e.clientWidth+1;
  if(!outsideLeft&&!outsideRight&&!internalOverflow)continue;
  const clippingAncestors=[];
  for(let a=e.parentElement;a&&a!==root;a=a.parentElement){
   const x=getComputedStyle(a).overflowX;if(["hidden","clip","auto","scroll"].includes(x))clippingAncestors.push({selector:path(a),overflowX:x,rect:rect(a)});
  }
  offenders.push({selector:path(e),tag:e.tagName,id:e.id||null,cls:typeof e.className==="string"?e.className:null,
   text:(e.textContent||"").trim().replace(/\s+/g," ").slice(0,100),rect:r,clientWidth:e.clientWidth,scrollWidth:e.scrollWidth,offsetWidth:e.offsetWidth,
   outsideLeft,outsideRight,internalOverflow,computed:style(e),clippingAncestors});
 }
 return {
  viewport:{innerWidth,innerHeight,devicePixelRatio,scrollX,scrollY,visualViewport:view?{width:view.width,height:view.height,offsetLeft:view.offsetLeft,offsetTop:view.offsetTop,scale:view.scale,pageLeft:view.pageLeft,pageTop:view.pageTop}:null},
  root:{...dims(root),computed:style(root)},body:{...dims(body),computed:style(body)},
  classicScrollbarWidth:innerWidth-root.clientWidth,
  originalEquality:root.scrollWidth===innerWidth,
  strictLayoutEquality:root.scrollWidth===root.clientWidth && body.scrollWidth<=root.clientWidth,
  rootHorizontalOverflow:root.scrollWidth>root.clientWidth,
  offendingElementCount:offenders.length,offenders
 };
}"""

def capture_narrow_before_assert(page):
    # Measurements occur before screenshot; no full-page capture or scroll.
    data=page.evaluate(NARROW_LAYOUT)
    (args.out/"narrow-layout-before-assert.json").write_text(json.dumps(data,indent=2,ensure_ascii=True)+"\n")
    evidence["narrowLayout"]={"viewport":data["viewport"],"root":data["root"],"body":data["body"],"classicScrollbarWidth":data["classicScrollbarWidth"],"originalEquality":data["originalEquality"],"strictLayoutEquality":data["strictLayoutEquality"],"rootHorizontalOverflow":data["rootHorizontalOverflow"],"offendingElementCount":data["offendingElementCount"]}
    out=args.out/"narrow-before-assert.png"
    try:
        page.screenshot(path=str(out),full_page=False,animations="allow",timeout=3000)
        evidence["narrowDiagnosticCapture"]={"name":out.name,"sha256":hashlib.sha256(out.read_bytes()).hexdigest()}
    except Exception as e:
        record("captureErrors",{"label":"narrow-before-assert","error":str(e)})
    # Observe post-capture widths/positions, never change the prior page state.
    evidence["narrowPostCapture"]=page.evaluate("""()=>({innerWidth,innerHeight,scrollX,scrollY,clientWidth:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth})""")
    flush_diagnostics()

def trusted_ray(page,name):
    page.locator("#instrument").scroll_into_view_if_needed()
    point=page.evaluate("(n)=>bts0303Diagnostics.point(n)",name)
    page.mouse.click(point["x"],point["y"])
    page.wait_for_timeout(500)
    expect(page.locator("#selected")).to_contain_text(name)

def import_file(page,name,encoded):
    page.locator("#"+name).set_input_files({"name":"session.json","mimeType":"application/json","buffer":encoded})
    page.wait_for_timeout(250)

def open_consent(page,name,encoded):
    import_file(page,name,encoded)
    expect(page.locator("#replacement-consent")).to_be_visible()
    expect(page.locator("#replacement-cancel")).to_be_focused()

def consent_cancel(page,escape=False):
    if escape: page.keyboard.press("Escape")
    else: page.locator("#replacement-cancel").click()
    expect(page.locator("#replacement-consent")).not_to_be_visible()

def consent_confirm(page,keyboard=False):
    if keyboard:
        page.locator("#replacement-confirm").focus()
        page.keyboard.press("Enter")
    else:
        page.locator("#replacement-confirm").click()
    expect(page.locator("#replacement-consent")).not_to_be_visible()

def consent_snapshot(page,label):
    # Read raw and authority together in one observed page task. Retain exact
    # bytes from that same snapshot rather than a second later storage read.
    observed=page.evaluate("""key=>({raw:localStorage.getItem(key),authority:bts0303Diagnostics.authority,
      ready:bts0303Diagnostics.ready,authorityText:document.querySelector("#authority").textContent,
      eventText:document.querySelector("#event").textContent,dialogOpen:document.querySelector("#replacement-consent").open,
      focused:document.activeElement?.id??null,state:bts0303Diagnostics.state,clock:performance.now()})""",KEY)
    text=observed.pop("raw");data=b"" if text is None else text.encode("utf-8","surrogatepass")
    out=args.out/(label+".json.raw");out.write_bytes(data)
    item={"name":out.name,"present":text is not None,"bytes":len(data),"sha256":hashlib.sha256(data).hexdigest()}
    evidence["rawRecords"].append(item)
    evidence.setdefault("consentSnapshots",[]).append({"label":label,"monotonic":time.monotonic(),**item,**observed})
    flush_diagnostics()
    return text,observed

# Separate actual visual pass, after every original functional/storage/consent
# operator case. These fixtures alter only the QA page layout, never the product,
# view matrices, source geometry, solver, storage or control authority.
METRIC_POSES = {
    "front": ([0,.9525,4],[0,.9525,0],2.30),
    "rear": ([0,.9525,-4],[0,.9525,0],2.30),
    "side": ([4,.9525,0],[0,.9525,0],2.30),
    "broad": ([2.65,2.12,3.75],[0,.9525,0],2.30),
    "console": ([.306,1.34,2],[.306,1.34,.48],.68),
    "viewport": ([-.294,1.205,2],[-.294,1.205,.49],.58),
    "rearPanel": ([.31,.48,-2],[.31,.48,-.445],.68)
}
WHOLE_POSES = ("front","rear","side","broad")
VARIANTS = ("source","prior","refined")

def visual_metrics(page):
    return page.evaluate("bts0303Diagnostics.exterior")

def visual_mode(page,name):
    page.locator(f'[data-exterior="{name}"]').click()
    page.wait_for_function("n=>bts0303Diagnostics.exterior.variant===n",arg=name)
    expect(page.locator(f'[data-exterior="{name}"]')).to_have_attribute("aria-pressed","true")
    page.wait_for_timeout(300)

def metric_view(page,name):
    if not page.locator(".metric-views").evaluate("e=>e.open"):
        page.locator(".metric-views summary").click()
    page.locator(f'[data-metric-view="{name}"]').click()
    page.wait_for_function("n=>bts0303Diagnostics.exterior.pose==='metric-'+n",arg=name)
    # The actual bundled CPU OrbitControls test shows the console position
    # requires four spherical roundtrips to reach stable binary64 values.
    # Wait eight observed frames, not an arbitrary render-success assertion.
    frames=page.evaluate("""()=>new Promise(resolve=>{let count=0,first=null;function tick(t){if(first===null)first=t;if(++count===8)resolve({count,elapsedMs:t-first});else requestAnimationFrame(t)}requestAnimationFrame(tick)})""")
    assert frames["count"]==8 and frames["elapsedMs"]>0
    return frames

def png_dimensions(path):
    # PNG's actual IHDR width/height, no crop, resampling or dependency.
    with path.open("rb") as file: header=file.read(24)
    assert header[:8]==b"\x89PNG\r\n\x1a\n" and header[12:16]==b"IHDR",path.name
    return [int.from_bytes(header[16:20],"big"),int.from_bytes(header[20:24],"big")]

def metric_measure(page):
    return page.evaluate("""()=>{
      const c=document.querySelector('#instrument'),w=c.parentElement,o=document.querySelector('.workbench article:nth-child(2)'),
        r=c.getBoundingClientRect(),wr=w.getBoundingClientRect(),op=o.getBoundingClientRect(),s=getComputedStyle(c);
      const rect=b=>({left:b.left,top:b.top,right:b.right,bottom:b.bottom,width:b.width,height:b.height});
      const samples=[];for(const fx of [.05,.5,.95])for(const fy of [.05,.5,.95]){
        const x=r.left+r.width*fx,y=r.top+r.height*fy,h=document.elementFromPoint(x,y);
        samples.push({x,y,canvas:h===c,hit:h?.id||h?.tagName||null});
      }
      return {rect:rect(r),documentRect:{left:r.left+scrollX,top:r.top+scrollY,right:r.right+scrollX,bottom:r.bottom+scrollY,width:r.width,height:r.height},
        wrapper:rect(wr),operator:rect(op),operatorOverlap:Math.max(0,Math.min(r.right,op.right)-Math.max(r.left,op.left))*Math.max(0,Math.min(r.bottom,op.bottom)-Math.max(r.top,op.top)),
        buffer:[c.width,c.height],client:[c.clientWidth,c.clientHeight],css:[s.width,s.height],dpr:devicePixelRatio,scroll:[scrollX,scrollY],viewport:[innerWidth,innerHeight],
        samples,camera:bts0303Diagnostics.exterior};
    }""")

def metric_capture(page,name):
    # True entire canvas capture. After scroll, align only the fractional
    # document origin by <= .5 CSS px; do not crop or refit a projection.
    canvas=page.locator("#instrument");wrap=page.locator(".figure-wrap")
    canvas.scroll_into_view_if_needed()
    before=metric_measure(page);entry={"name":name,"before":before}
    evidence["metricCaptureGeometry"].append(entry);flush_diagnostics()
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
        aligned=metric_measure(page);entry["aligned"]=aligned;flush_diagnostics();exact(aligned)
        d=aligned["documentRect"]
        assert all(float(d[k]).is_integer() for k in ("left","top","right","bottom")),d
        assert d["right"]-d["left"]==1600 and d["bottom"]-d["top"]==1200,d
        out=args.out/(name+".png")
        canvas.screenshot(path=str(out),animations="allow")
        item={"name":out.name,"sha256":hashlib.sha256(out.read_bytes()).hexdigest(),"pixels":png_dimensions(out)}
        evidence["metricImages"].append(item);flush_diagnostics()
        after=metric_measure(page);entry["after"]=after;exact(after)
        assert after["documentRect"]==aligned["documentRect"]
        assert item["pixels"]==[1600,1200],item
        return item
    except BaseException:
        # Failure is retained as a real diagnostic viewport, never a metric pass.
        try: capture(page,"failed-metric-"+name)
        except Exception as error: record("captureErrors",{"label":"failed-metric-"+name,"error":str(error)})
        raise
    finally:
        wrap.evaluate("(e,style)=>{if(style===null)e.removeAttribute('style');else e.setAttribute('style',style)}",old)
        entry["restoredStyle"]=wrap.get_attribute("style")==old
        flush_diagnostics()

def observe_visual_labels(page,name):
    # Actual CSS label geometry includes selected label if visible. No hidden
    # label is counted as an observed visible label; no pointer occluders.
    data=page.evaluate("""()=>{
      const wrap=document.querySelector('.figure-wrap').getBoundingClientRect();
      const labels=[...document.querySelectorAll('#exterior-labels .exterior-label,#float-label')].filter(e=>e.getClientRects().length&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden').map(e=>{
        const b=e.getBoundingClientRect(),s=getComputedStyle(e);return {text:e.textContent,size:parseFloat(s.fontSize),pointerEvents:s.pointerEvents,left:b.left,top:b.top,right:b.right,bottom:b.bottom,width:b.width,height:b.height};
      });
      const overlap=labels.flatMap((a,i)=>labels.slice(i+1).filter(b=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top).map(b=>[a.text,b.text]));
      const outside=labels.filter(a=>a.left<wrap.left-.5||a.right>wrap.right+.5||a.top<wrap.top-.5||a.bottom>wrap.bottom+.5).map(a=>a.text);
      return {labels,overlap,outside,pointerEvents:getComputedStyle(document.querySelector('#exterior-labels')).pointerEvents,wrap:{width:wrap.width,height:wrap.height}};
    }""")
    evidence["labelObservations"][name]=data;flush_diagnostics()
    assert data["labels"] and not data["overlap"] and not data["outside"] and data["pointerEvents"]=="none",data
    assert all(x["size"]>=14 and x["pointerEvents"]=="none" for x in data["labels"]),data
    return data

def visual_static_hit(page,name,pose):
    view(page,pose);page.locator("#instrument").scroll_into_view_if_needed()
    before=state(page);before_raw=raw(page)
    hit=page.evaluate("n=>bts0303Diagnostics.firstHit(n)",name)
    point=page.evaluate("n=>bts0303Diagnostics.point(n)",name)
    item={"name":name,"pose":pose,"firstHit":hit,"point":point,"rawBefore":before_raw is not None}
    evidence["visualStaticHits"].append(item);flush_diagnostics()
    assert hit==name,(name,hit)
    page.mouse.click(point["x"],point["y"]);expect(page.locator("#selected")).to_contain_text(name)
    page.wait_for_timeout(200)
    item.update({"selected":page.locator("#selected").inner_text(),"authority":page.evaluate("bts0303Diagnostics.authority"),"sameState":state(page)==before,"sameRaw":raw(page)==before_raw})
    assert item["sameState"] and item["sameRaw"] and item["authority"],item
    capture(page,"passive-"+name);flush_diagnostics()

def metric_compare(page,initial):
    # A single isolated metric layout fixture, restored before ordinary page
    # operator/custody/mobile tests. Adjacent article cannot overlay the canvas.
    initial_viewport=page.viewport_size
    selectors={"main":"main.wrap","workbench":".workbench","viewer":".workbench article:first-child","wrap":".figure-wrap","canvas":"#instrument"}
    elements={n:page.locator(s) for n,s in selectors.items()}
    old_styles={n:e.get_attribute("style") for n,e in elements.items()}
    positions={};expected_state=state(page);assert raw(page) is None and expected_state["journal"]==[]
    try:
        page.set_viewport_size({"width":2000,"height":1480})
        elements["main"].evaluate("e=>{e.style.width='1800px';e.style.maxWidth='none'}")
        elements["workbench"].evaluate("e=>{e.style.display='grid';e.style.gridTemplateColumns='minmax(0,1fr)'}")
        elements["wrap"].evaluate("e=>{e.style.width='1600px';e.style.maxWidth='none'}")
        elements["canvas"].evaluate("e=>{e.style.width='1600px';e.style.height='1200px';e.style.maxWidth='none';e.style.border='0'}")
        page.wait_for_function("document.querySelector('#instrument').width===1600 && document.querySelector('#instrument').height===1200")
        for variant in VARIANTS:
            visual_mode(page,variant)
            for pose,(nominal_position,nominal_target,height) in METRIC_POSES.items():
                frames=metric_view(page,pose);v=visual_metrics(page)
                descriptor={k:v[k] for k in ("position","target","projection","view","zoom","width","height")}
                # OrbitControls spherical roundtrip may introduce subpicometre
                # nominal position noise; exact cross-mode matrices required.
                assert all(abs(a-b)<=2e-12 for a,b in zip(v["position"],nominal_position)),v
                assert all(abs(a-b)<=2e-12 for a,b in zip(v["target"],nominal_target)),v
                import math
                nominal_width=height*1600/1200
                assert v["zoom"]==1 and abs(v["height"]-height)<=math.ulp(height) and abs(v["width"]-nominal_width)<=math.ulp(nominal_width),v
                if pose in positions:assert descriptor==positions[pose],(variant,pose,descriptor,positions[pose])
                else:positions[pose]=descriptor
                assert v["couponUUID"]==initial["couponUUID"] and v["couponParent"]==initial["couponParent"] and state(page)==expected_state and raw(page) is None
                p=v["projectedBounds"];whole=pose in WHOLE_POSES
                # Product diagnostics inspect actual visible instrument vertices,
                # excluding the separate authored rack and its staged witness.
                if whole:assert all(-1<=p["min"][k]<=p["max"][k]<=1 for k in range(2)),(variant,pose,p)
                image=metric_capture(page,"metric-"+variant+"-"+pose)
                evidence["metricViews"].append({"name":image["name"],"sha256":image["sha256"],"variant":variant,"pose":pose,"projectionType":"orthographic",**descriptor,
                    "instrumentBounds":v["bounds"],"instrumentProjectedBounds":p,"wholeBody":whole,"pixels":[1600,1200],"dpr":1,"actualFrameWait":frames,
                    "scope":"Instrument-only bounds exclude shared separate witness rack and staged body. Whole canvas unmodified; macro poses intentionally inspect details."})
                flush_diagnostics()
        assert len(evidence["metricViews"])==21
        assert sum(x["wholeBody"] for x in evidence["metricViews"])==12
        by_variant={v:next(x["instrumentBounds"] for x in evidence["metricViews"] if x["variant"]==v) for v in VARIANTS}
        a,b,c=[by_variant[n] for n in VARIANTS]
        assert a==b
        # Compare actual bounds against precisely observed local Three fixture.
        # 1e-7 metre numeric bound is not an engineering/installed tolerance.
        expected_a=[1.194,1.905,1.054];expected_c=[1.1980000000949949,1.905,1.0570000001899897]
        assert all(abs(a["size"][i]-expected_a[i])<=1e-7 and abs(c["size"][i]-expected_c[i])<=1e-7 for i in range(3))
        assert a["min"][1]==c["min"][1]==0 and a["max"][1]==c["max"][1] and a["min"][2]==c["min"][2]
        evidence["visualBodyBounds"]=by_variant
        check("actual 12 matched whole-body and 9 macro fixed-metric source/prior/refined views",True)
        check("actual common camera matrices identical across modes and whole instrument vertex bounds fit",True)
        check("actual three appearance modes preserve one source witness and exact empty raw",state(page)==expected_state and raw(page) is None)
        metric_view(page,"front");page.locator("#exterior-label-toggle").click()
        assert visual_metrics(page)["labelsOn"]
        labels=observe_visual_labels(page,"metric-front")
        assert len(labels["labels"])>=2,labels
        metric_capture(page,"metric-refined-front-labels")
        metric_view(page,"console");observe_visual_labels(page,"metric-console")
        metric_capture(page,"metric-refined-console-labels")
        page.locator("#exterior-label-toggle").click()
        check("actual metric exterior labels visible 14px and nonoverlapping nonpickable",not visual_metrics(page)["labelsOn"])
    except BaseException:
        try: capture(page,"metric-fixture-failure")
        except Exception as error: record("captureErrors",{"label":"metric-fixture-failure","error":str(error)})
        raise
    finally:
        restored={}
        for n in ("canvas","wrap","workbench","viewer","main"):
            elements[n].evaluate("(e,style)=>{if(style===null)e.removeAttribute('style');else e.setAttribute('style',style)}",old_styles[n])
            restored[n]=elements[n].get_attribute("style")==old_styles[n]
        page.set_viewport_size(initial_viewport)
        evidence["metricFixtureRestored"]={"styles":restored,"viewport":page.viewport_size,"expectedViewport":initial_viewport}
        flush_diagnostics()
    check("actual metric fixture styles and viewport restored before ordinary operators",all(restored.values()) and page.viewport_size==initial_viewport)
    visual_mode(page,"refined")

def visual_pass(browser):
    context=monitor_context(browser,viewport={"width":1600,"height":1200},device_scale_factor=1,accept_downloads=True,color_scheme="dark")
    page=context.new_page()
    try:
        page.goto(url,wait_until="networkidle");settle(page)
        page.wait_for_function("bts0303Diagnostics.authority")
        initial=visual_metrics(page);assert initial["variant"]=="refined" and initial["couponParent"]=="authored-inert-rack"
        evidence["visualInitial"]={"metrics":initial,"state":state(page)};flush_diagnostics()
        check("actual refined startup has original source witness and no raw write",raw(page) is None and state(page)["journal"]==[])
        # Record actual existing context driver on the visual page, not inferred.
        evidence["visualRenderer"]=page.evaluate("""()=>{const g=document.querySelector('#instrument').getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info');return {version:g.getParameter(g.VERSION),renderer:g.getParameter(g.RENDERER),unmaskedRenderer:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):null,debugExtensionAvailable:!!e}}""")
        assert evidence["visualRenderer"]["version"].startswith("WebGL 2.0")
        metric_compare(page,initial)
        # Trusted passive geometry clicks cannot fall through to source authority.
        for name,pose in [("refined_pocket_front","front"),("refined_left_lower_pull","front"),("refined_plain_model_identity","front"),("refined_rear_louver_2","rear")]:
            visual_static_hit(page,name,pose)
        check("actual four refined static nearest-ray clicks refuse mutation",len(evidence["visualStaticHits"])==4 and raw(page) is None)
        view(page,"rack");capture(page,"visual-original-shared-witness-tray")
        view(page,"front");assert page.evaluate("bts0303Diagnostics.firstHit('door_handle')")=="door_handle"
        trusted_ray(page,"door_handle");assert state(page)["state"]["door"]
        page.wait_for_function("Math.abs(bts0303Diagnostics.exterior.doorAngle+1.9)<1e-6")
        view(page,"chamber");capture(page,"visual-refined-open-chamber")
        button(page,"shutter");page.wait_for_function("Math.abs(bts0303Diagnostics.exterior.shutterAngle+1.45)<1e-6")
        capture(page,"visual-refined-shutter-inspection")
        button(page,"shutter");page.wait_for_function("Math.abs(bts0303Diagnostics.exterior.shutterAngle)<1e-6")
        view(page,"rack");trusted_ray(page,"sample_wafer")
        assert visual_metrics(page)["couponUUID"]==initial["couponUUID"] and visual_metrics(page)["couponParent"]=="stage_pivot"
        view(page,"chamber");button(page,"rotate");page.wait_for_function("Math.abs(bts0303Diagnostics.exterior.stageAngle-Math.PI/2)<1e-6")
        mounted=retain_raw(page,"visual-mounted-quarter-turn");mounted_state=state(page)
        for mode in VARIANTS:
            visual_mode(page,mode);capture(page,"visual-"+mode+"-mounted-source-body")
            v=visual_metrics(page);assert v["couponUUID"]==initial["couponUUID"] and v["couponParent"]=="stage_pivot" and state(page)==mounted_state and raw(page)==mounted
        check("actual door shutter original named witness motion and appearance toggles preserve mounted same-body raw",True)
        button(page,"door");page.wait_for_function("Math.abs(bts0303Diagnostics.exterior.doorAngle)<1e-6")
        view(page,"console");assert page.evaluate("bts0303Diagnostics.firstHit('dry-teaching-console')")=="dry-teaching-console"
        trusted_ray(page,"dry-teaching-console")
        s=state(page)["state"]
        assert s["result"]["short"]["center_nm"]==60 and s["result"]["long"]["center_nm"]==120 and s["result"]["centerRatio"]==2 and s["materialRevision"]==0 and not s["result"]["flags"]["physicalDeposition"]
        compare_raw=retain_raw(page,"visual-compare-exact")
        with page.expect_download() as d:page.locator("#export-result").click()
        out=args.out/"visual-predicted-grid.json";out.write_bytes(d.value.path().read_bytes());grid=json.loads(out.read_text())
        evidence["visualGrid"]={"sha256":hashlib.sha256(out.read_bytes()).hexdigest(),"bytes":out.stat().st_size}
        check("actual named teaching console and exact exported original solver 60 120 nm R0",grid["nonphysical"] and not grid["materialRevisionChanged"] and grid["body"]=="WITNESS-001" and grid["map"]["caseA"]["center_nm"]==60 and grid["map"]["case2A"]["center_nm"]==120 and raw(page)==compare_raw)
        button(page,"recover");terminal_raw=retain_raw(page,"visual-recovered-terminal");v=visual_metrics(page)
        assert v["couponUUID"]==initial["couponUUID"] and v["couponParent"]=="authored-inert-rack"
        assert state(page)["state"]["materialRevision"]==0 and state(page)["state"]["custody"]=="rack"
        page.locator("#theme").click();view(page,"oblique");capture(page,"visual-refined-light-recovered")
        check("actual recovered light-theme same body and exact terminal raw",raw(page)==terminal_raw)
        # Normal product narrow layout; never apply the metric fixture here.
        page.set_viewport_size({"width":390,"height":844});visual_mode(page,"refined");view(page,"front")
        observe=NARROW_LAYOUT;data=page.evaluate(observe);evidence["visualNarrowLayout"]=data
        capture(page,"visual-narrow-before-width-assert");flush_diagnostics()
        assert data["strictLayoutEquality"] and not data["rootHorizontalOverflow"],data
        page.locator("#exterior-label-toggle").click();page.locator("#instrument").scroll_into_view_if_needed();page.wait_for_timeout(350);observe_visual_labels(page,"narrow-front")
        capture(page,"visual-narrow-labels")
        check("actual 390px light exterior labels readable zero overflow and exact raw",raw(page)==terminal_raw)
        page.locator("#exterior-label-toggle").click()
    except BaseException:
        try: capture(page,"visual-pass-failure")
        except Exception as error: record("captureErrors",{"label":"visual-pass-failure","error":str(error)})
        raise
    finally:
        flush_diagnostics()
        context.close()


try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=str(args.chrome),headless=not args.headful,args=CHROME_ARGS)
        observe_browser_command_line(browser)
        evidence["browser"]=browser.version
        context=monitor_context(browser,viewport={"width":1600,"height":1200},device_scale_factor=1,accept_downloads=True,color_scheme="dark")
        page=context.new_page()
        # A fresh, ordinary Playwright page: no instrumented Canvas API and
        # therefore no injected observer to restore. Preserve the same deadline.
        try:
            page.goto(url,wait_until="networkidle");settle_initial(page)
        except BaseException:
            observe_browser_gpu(browser,"startup-failure")
            raise
        else:
            observe_browser_gpu(browser,"startup-ready")
        page.wait_for_function("bts0303Diagnostics.authority")
        evidence["webgl2"]=page.evaluate("""()=>{const g=document.querySelector("#instrument").getContext("webgl2");return {version:g.getParameter(g.VERSION),renderer:g.getParameter(g.RENDERER),vendor:g.getParameter(g.VENDOR)}}""")
        evidence["actualWebglDriver"]=page.evaluate("""()=>{const g=document.querySelector("#instrument").getContext("webgl2");
          const ext=g.getExtension("WEBGL_debug_renderer_info");
          return {debugExtensionAvailable:!!ext,unmaskedRenderer:ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,unmaskedVendor:ext?g.getParameter(ext.UNMASKED_VENDOR_WEBGL):null,version:g.getParameter(g.VERSION),renderer:g.getParameter(g.RENDERER),vendor:g.getParameter(g.VENDOR)}
        }""")
        check("actual WebGL2 renderer",evidence["webgl2"]["version"].startswith("WebGL 2.0"))
        check("initial exact same-body witness rack and no write on load",state(page)["state"]["custody"]=="rack" and raw(page) is None and page.evaluate("bts0303Diagnostics.couponParent")=="authored-inert-rack")
        for pose in ["front","rear","side","oblique","console"]:
            view(page,pose);capture(page,"dark-"+pose)
        view(page,"front");trusted_ray(page,"door_handle")
        check("actual trusted named door ray committed",state(page)["state"]["door"] is True)
        view(page,"chamber");capture(page,"open-chamber")
        button(page,"shutter");check("dry shutter moved",state(page)["state"]["shutter"] is True);capture(page,"shutter-inspection");button(page,"shutter")
        view(page,"rack");trusted_ray(page,"sample_wafer")
        check("same source wafer attached to stage",state(page)["state"]["custody"]=="stage" and page.evaluate("bts0303Diagnostics.couponParent")=="stage_pivot")
        view(page,"chamber");button(page,"rotate");capture(page,"loaded-quarter-turn")
        button(page,"door");button(page,"compare")
        check("solver and nonphysical flags",state(page)["state"]["result"]["centerRatio"]==2 and state(page)["state"]["materialRevision"]==0 and not state(page)["state"]["result"]["flags"]["physicalDeposition"])
        page.locator("#map-a").scroll_into_view_if_needed();capture(page,"paired-predicted-grids")
        button(page,"recover");saved=retain_raw(page,"baseline-terminal");check("terminal exact body retained",state(page)["state"]["custody"]=="rack")
        with page.expect_download() as d:
            page.locator("#export").click()
        check("download matches exact current raw",d.value.path().read_text()==saved)
        page.reload(wait_until="networkidle");settle(page);page.wait_for_function("bts0303Diagnostics.authority")
        check("reload retained exact bytes",raw(page)==saved and state(page)["state"]["result"]["centerRatio"]==2)
        peer=context.new_page();peer.goto(url,wait_until="networkidle");settle(peer)
        expect(peer.locator("#authority")).to_contain_text("Another station tab")
        check("peer inspection-only",not peer.evaluate("bts0303Diagnostics.authority"));peer.close()
        button(page,"map");button(page,"door");button(page,"transfer");button(page,"door");missing_before=raw(page);button(page,"compare")
        check("missing map rejects without journal write",raw(page)==missing_before and "Missing matching rate" in page.locator("#event").inner_text())
        button(page,"recover")
        # Actual async file ingestion race with deliberate delayed File.text. 
        page.evaluate("""()=>{const old=File.prototype.text;File.prototype.text=function(){return new Promise(resolve=>setTimeout(()=>old.call(this).then(resolve),850))}}""")
        import_file(page,"import",saved.encode());button(page,"door");button(page,"recover");changed=raw(page)
        page.wait_for_timeout(950);check("async import race did not replace current state",raw(page)==changed and "Import canceled" in page.locator("#event").inner_text())
        page.reload(wait_until="networkidle");settle(page);page.wait_for_function("bts0303Diagnostics.authority")
        open_consent(page,"import",saved.encode())
        check("nonblocking explicit dialog disables concurrent imports",page.locator("#import").is_disabled() and page.locator("#repair").is_disabled())
        capture(page,"replacement-dark")
        consent_cancel(page)
        expect(page.locator("#event")).to_contain_text("Replacement canceled")
        check("replacement canceled preserved raw",raw(page)==changed)
        open_consent(page,"import",saved.encode());consent_cancel(page,escape=True)
        expect(page.locator("#event")).to_contain_text("Replacement canceled")
        check("actual Escape cancellation preserves raw and restores focus",raw(page)==changed and page.locator("#import").evaluate("(e)=>document.activeElement===e"))
        open_consent(page,"import",saved.encode());consent_confirm(page,keyboard=True)
        expect(page.locator("#event")).to_contain_text("Validated replay restored")
        check("validated replacement restores exact replay",raw(page)==saved)
        # Real same-canvas WebGL loss, not an artificial custom event.
        page.evaluate("""()=>{const gl=document.querySelector("#instrument").getContext("webgl2");window.btsQAExt=gl.getExtension("WEBGL_lose_context");if(!window.btsQAExt)throw Error("WEBGL_lose_context unavailable");window.btsQAExt.loseContext()}""")
        page.wait_for_function("!bts0303Diagnostics.ready");check("loss withdraws mutation authority",not page.evaluate("bts0303Diagnostics.authority") and raw(page)==saved)
        page.wait_for_timeout(300)
        page.evaluate("btsQAExt.restoreContext()");page.wait_for_function("bts0303Diagnostics.authority")
        check("context recovery reacquires lease and exact persisted bytes",raw(page)==saved)
        page.locator("#theme").click();view(page,"oblique");capture(page,"light-oblique")
        page.close()
        # Corrupt record: seed localStorage before opening station, retaining lone surrogate.
        seed=context.new_page();seed.goto(url);settle(seed);seed.evaluate("(key)=>localStorage.setItem(key,'broken'+String.fromCharCode(0xD800)+'\\r\\n')",KEY);seed.close()
        damaged=context.new_page();damaged.goto(url,wait_until="networkidle");settle(damaged)
        expect(damaged.locator("#authority")).to_contain_text("Stored record refused")
        with damaged.expect_download() as d:
            damaged.locator("#forensic").click()
        corrupt_bytes=d.value.path().read_bytes();(args.out/"corrupt-exact-utf16le.bin").write_bytes(corrupt_bytes)
        check("exact corrupt UTF16LE code units preserved",corrupt_bytes==b"b\x00r\x00o\x00k\x00e\x00n\x00\x00\xd8\r\x00\n\x00")
        open_consent(damaged,"repair",saved.encode())
        expect(damaged.locator("#replacement-consent-title")).to_have_text("Repair damaged session")
        capture(damaged,"repair-consent")
        consent_confirm(damaged)
        expect(damaged.locator("#event")).to_contain_text("Damaged record explicitly repaired")
        check("explicit confirmed repair restored exact validated raw",raw(damaged)==saved);damaged.close()
        narrow=context.new_page();narrow.set_viewport_size({"width":390,"height":844})
        narrow.goto(url,wait_until="networkidle");settle(narrow)
        capture_narrow_before_assert(narrow)
        check("narrow no horizontal overflow",narrow.evaluate("document.documentElement.scrollWidth===document.documentElement.clientWidth && document.body.scrollWidth<=document.documentElement.clientWidth"))
        capture(narrow,"narrow-top");narrow.locator('[data-action="transfer"]').scroll_into_view_if_needed();capture(narrow,"narrow-controls")
        narrow.wait_for_function("bts0303Diagnostics.authority")
        narrow.locator("#theme").click()
        open_consent(narrow,"import",saved.encode())
        check("narrow actual light dialog within viewport",narrow.locator("#replacement-consent").evaluate("""d=>{
          const b=d.getBoundingClientRect(),r=document.documentElement;return b.left>=0&&b.top>=0&&b.right<=r.clientWidth&&b.bottom<=r.clientHeight&&d.scrollWidth<=d.clientWidth}"""))
        capture(narrow,"replacement-narrow-light");consent_cancel(narrow)
        expect(narrow.locator("#event")).to_contain_text("Replacement canceled")
        narrow.close()
        # Tampered actual HTTP source, separate browser context and no writes.
        tamper=monitor_context(browser);bad=tamper.new_page();bad.route("**/demo-rate-map.json",lambda route:route.fulfill(status=200,body="{}"))
        bad.goto(url);expect(bad.locator("#authority")).to_contain_text("Source digest mismatch")
        check("tampered map refused before writer creation",raw(bad) is None and bad.locator('[data-action="door"]').is_disabled())
        tamper.close();context.close()
        # Valid deterministic near-cap seed, then actual operator actions.
        cap_context=monitor_context(browser,viewport={"width":1600,"height":1200},device_scale_factor=1,color_scheme="dark")
        seed=cap_context.new_page();seed.goto(url.replace(ROUTE,"/equipment/03-03/demo-rate-map.json"))
        seed.evaluate("""async key=>{
          const {makeStation}=await import("/equipment/03-03/current/state.mjs"),solver=await import("/equipment/03-03/current/solver.mjs");
          const map=await (await fetch("/equipment/03-03/demo-rate-map.json")).json(),m=makeStation(solver,map);
          let e=m.make();for(let i=0;i<62;i++){e=m.append(e,"stop");e=m.append(e,"recover")}
          e=m.append(e,"door");e=m.append(e,"transfer");e=m.append(e,"stop");
          if(e.journal.length!==127||!e.state.held||e.state.custody!=="stage")throw Error("Invalid cap seed");
          localStorage.setItem(key,JSON.stringify(e));
        }""",KEY);seed.close()
        cap=cap_context.new_page();cap.goto(url,wait_until="networkidle");settle(cap);cap.wait_for_function("bts0303Diagnostics.authority")
        cap_before=retain_raw(cap,"cap127-mounted-held")
        check("actual cap127 mounted held",len(state(cap)["journal"])==127 and state(cap)["state"]["held"] and state(cap)["state"]["custody"]=="stage")
        button(cap,"recover");cap_after=retain_raw(cap,"cap128-recovered")
        check("actual Recover last event terminal exact body",len(state(cap)["journal"])==128 and state(cap)["state"]["bodyId"]=="WITNESS-001" and state(cap)["state"]["custody"]=="rack" and not state(cap)["state"]["held"] and not state(cap)["state"]["door"] and not state(cap)["state"]["shutter"] and cap_after!=cap_before)
        check("hard cap DOM controls disabled",cap.locator('[data-action="stop"]').is_disabled() and cap.locator('[data-action="recover"]').is_disabled())
        view(cap,"front");cap.locator("#instrument").scroll_into_view_if_needed();point=cap.evaluate("bts0303Diagnostics.point('emergency_stop')");cap.mouse.click(point["x"],point["y"])
        expect(cap.locator("#selected")).to_contain_text("emergency_stop")
        expect(cap.locator("#event")).to_contain_text("Journal limit")
        check("actual next named hold ray refused exact cap128 bytes unchanged",raw(cap)==cap_after and not state(cap)["state"]["held"])
        retain_raw(cap,"cap128-after-refusal");capture(cap,"cap128-terminal");cap_context.close()

        # Real browser origin quota, no patched Storage.setItem.
        quota_context=monitor_context(browser,viewport={"width":1600,"height":1200},device_scale_factor=1,color_scheme="dark")
        quota=quota_context.new_page();quota.goto(url,wait_until="networkidle");settle(quota);quota.wait_for_function("bts0303Diagnostics.authority")
        button(quota,"door");button(quota,"transfer");button(quota,"door")
        prior=retain_raw(quota,"quota-prior-mounted")
        quota_info=quota.evaluate("""()=>{const key="bts.qa.03-03.quota";let low=0,high=16*1024*1024,denials=0;
          while(low<high){const mid=Math.ceil((low+high)/2);try{localStorage.setItem(key,"x".repeat(mid));low=mid}
          catch(e){if(e.name!=="QuotaExceededError")throw e;denials++;high=mid-1}}
          localStorage.setItem(key,"x".repeat(low));
          let verified=false;try{localStorage.setItem(key,"x".repeat(low+1))}
          catch(e){if(e.name!=="QuotaExceededError")throw e;verified=true}
          return {codeUnits:low,denials,verified,actualKeyLength:localStorage.getItem(key).length};
        }""")
        evidence["actualQuota"]=quota_info
        check("actual origin quota verified",quota_info["verified"] and quota_info["denials"]>0 and quota_info["actualKeyLength"]==quota_info["codeUnits"])
        button(quota,"stop");expect(quota.locator("#authority")).to_contain_text("Storage hold")
        check("actual quota denies durable hold exact prior raw",raw(quota)==prior and not state(quota)["state"]["held"] and not quota.evaluate("bts0303Diagnostics.authority"))
        retain_raw(quota,"quota-post-denial");lose_graphics(quota)
        check("combined genuine context loss and storage failure fail closed",raw(quota)==prior and not quota.evaluate("bts0303Diagnostics.authority") and not state(quota)["state"]["held"])
        retain_raw(quota,"quota-post-gl-loss")
        successor=quota_context.new_page();successor.goto(url,wait_until="networkidle");settle(successor);successor.wait_for_function("bts0303Diagnostics.authority")
        check("successor exclusive exact mounted recovery no false hold",raw(successor)==prior and state(successor)["state"]["custody"]=="stage" and not state(successor)["state"]["held"])
        successor.evaluate("localStorage.removeItem('bts.qa.03-03.quota')");button(successor,"recover");post=retain_raw(successor,"quota-successor-recovered")
        check("successor exact terminal journal after recovery",post!=prior and state(successor)["state"]["custody"]=="rack" and not state(successor)["state"]["door"] and state(successor)["journal"][-1]["type"]=="recover")
        restore_graphics(quota);quota.wait_for_timeout(450)
        check("restored predecessor read-only and successor exact exclusive",not quota.evaluate("bts0303Diagnostics.authority") and successor.evaluate("bts0303Diagnostics.authority") and raw(quota)==post)
        capture(successor,"quota-successor-terminal");quota_context.close()

        # Deferred real file selection crosses actual GL loss and successor lease.
        race_context=monitor_context(browser,viewport={"width":1600,"height":1200},device_scale_factor=1,color_scheme="dark")
        first=race_context.new_page();first.goto(url,wait_until="networkidle");settle(first);first.wait_for_function("bts0303Diagnostics.authority")
        button(first,"door");button(first,"recover");race_before=retain_raw(first,"deferred-gl-before")
        delay_read(first);import_file(first,"import",saved.encode());first.wait_for_function("typeof window.btsQARead==='function'")
        lose_graphics(first)
        second=race_context.new_page();second.goto(url,wait_until="networkidle");settle(second);second.wait_for_function("bts0303Diagnostics.authority")
        check("deferred import predecessor actual GL loss successor exact exclusive lease",raw(second)==race_before and not first.evaluate("bts0303Diagnostics.authority"))
        button(second,"map");race_successor=retain_raw(second,"deferred-gl-successor")
        restore_graphics(first);first.wait_for_timeout(450);first.evaluate("window.btsQARead()")
        expect(first.locator("#event")).to_contain_text("Import canceled")
        check("deferred File.text completion after real loss/peer acquisition refused",raw(second)==race_successor and raw(first)==race_successor and not first.evaluate("bts0303Diagnostics.authority"))
        retain_raw(first,"deferred-gl-after-refusal");first.close()
        # Actual nonblocking dialog consent race. A deliberately noncooperating
        # peer writes a distinct valid replay directly into same-origin storage.
        # This tests an observed completed change before consent, not atomic CAS
        # against arbitrary concurrent rogue storage writers.
        consent_peer=race_context.new_page();consent_peer.goto(url,wait_until="networkidle");settle(consent_peer)
        expect(consent_peer.locator("#authority")).to_contain_text("Another station tab")
        assert saved!=race_successor and cap_after!=saved and cap_after!=race_successor
        try:
            w,bw=consent_snapshot(second,"consent-writer-baseline")
            p,bp=consent_snapshot(consent_peer,"consent-peer-baseline")
            check("consent baseline both exact raw with exclusive writer",w==p==race_successor and bw["authority"] and not bp["authority"])
            open_consent(second,"import",cap_after.encode())
            w,sw=consent_snapshot(second,"consent-writer-before-peer-write")
            check("prepared replacement visible with unchanged writer raw",w==race_successor and sw["authority"] and sw["dialogOpen"])
            capture(second,"consent-before-peer-write")
            # Direct real storage mutation and immediate readback in the peer.
            drift=consent_peer.evaluate("""a=>{const before=localStorage.getItem(a[0]);localStorage.setItem(a[0],a[1]);
              return {before,after:localStorage.getItem(a[0]),clock:performance.now()}}""",[KEY,saved])
            evidence["consentPeerWrite"]={"beforeSha256":hashlib.sha256(drift["before"].encode()).hexdigest(),
              "afterSha256":hashlib.sha256(drift["after"].encode()).hexdigest(),"clock":drift["clock"],"monotonic":time.monotonic()}
            flush_diagnostics()
            check("actual peer direct write immediately read back exact external replay",drift["before"]==race_successor and drift["after"]==saved)
            p,sp=consent_snapshot(consent_peer,"consent-peer-after-write")
            check("peer external bytes retained before consent",p==saved and not sp["authority"])
            second.wait_for_function("a=>localStorage.getItem(a[0])===a[1]&&!bts0303Diagnostics.authority",arg=[KEY,saved])
            w,sw=consent_snapshot(second,"consent-writer-observed-before-affirmative")
            p,sp=consent_snapshot(consent_peer,"consent-peer-before-affirmative")
            check("writer observed completed peer raw and withdrawn authority before affirmative",w==p==saved and not sw["authority"] and not sp["authority"] and sw["dialogOpen"])
            capture(second,"consent-stale-visible")
            # A real user click after the witness above, not a synthetic event.
            consent_confirm(second)
            expect(second.locator("#event")).to_contain_text("Replacement refused")
            w,sw=consent_snapshot(second,"consent-writer-after-affirmative")
            p,sp=consent_snapshot(consent_peer,"consent-peer-after-affirmative")
            check("actual consent-time raw drift does not overwrite external valid replay",w==p==saved and not sw["authority"] and not sp["authority"] and not sw["dialogOpen"] and "Replacement refused" in sw["eventText"])
        finally:
            # Retain evidence even if any expectation fails; never mask the original error.
            for actor,tab in [("writer",second),("peer",consent_peer)]:
                try: consent_snapshot(tab,"consent-final-"+actor)
                except Exception as exc: record("captureErrors",{"label":"consent-final-"+actor,"error":str(exc)})
            try: capture(second,"consent-final")
            except Exception as exc: record("captureErrors",{"label":"consent-final","error":str(exc)})
            flush_diagnostics()
        retain_raw(second,"consent-after-drift-refusal");race_context.close()
        visual_pass(browser)
        browser.close()
        check("actual HTTP traffic confined to localhost",evidence["localRequests"]>0 and not evidence["externalRequests"])
        check("no uncaught page errors",not evidence["errors"])
        evidence["pass"]=True
finally:
    server.shutdown()
    flush_diagnostics()
