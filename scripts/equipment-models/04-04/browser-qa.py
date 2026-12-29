"""Standalone Nanoquest source-motion and synthetic same-map handoff, actual runner only."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
import argparse, hashlib, json, traceback
from PIL import Image, ImageStat
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser();parser.add_argument("--chrome",required=True);parser.add_argument("--public",default="public");parser.add_argument("--out",required=True)
args=parser.parse_args();out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(Path(args.public).resolve())))
Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}";url=base+"/equipment-prototypes/04-04/current/"
events=[];screens=[];errors=[];requests=[];console=[];dialogs=[];decisions=[];peer_evidence=[];restorations=[];layout=[];startup=[]
key="bts.instrument.04-04.current.v1"
def step(name,**facts):
    events.append(dict(step=name,**facts));print(name,json.dumps(facts,ensure_ascii=False),flush=True)
def snap(p):return p.evaluate("nanoquestInspection.snapshot()")
def metrics(p):return p.evaluate("nanoquestInspection.metrics()")
def raw(p):return p.evaluate("(k)=>localStorage.getItem(k)",key)
def hashraw(s):return hashlib.sha256(s.encode()).hexdigest()
def wait(p):p.wait_for_function("window.nanoquestInspection!==undefined&&!nanoquestInspection.busy()",timeout=30000)
def capture(p,name,selector=None):
    path=out/(name+".png")
    if selector:p.locator(selector).screenshot(path=path)
    else:p.screenshot(path=path,full_page=True)
    with Image.open(path) as im:
        rgb=im.convert("RGB");std=ImageStat.Stat(rgb).stddev
        assert rgb.width>300 and rgb.height>300 and max(std)>5,(name,rgb.size,std)
        screens.append(dict(name=name,width=rgb.width,height=rgb.height,stddev=std,sha256=hashlib.sha256(path.read_bytes()).hexdigest()))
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
    before=len(snap(p)["journal"]);point=p.evaluate("([n,l])=>nanoquestInspection.project(n,l)",[name,local])
    p.mouse.click(*point);wait(p);s=snap(p);assert len(s["journal"])==before+1,(name,point,p.locator("#event").inner_text(),s["journal"][-1:])
    e=s["journal"][-1];assert e["type"]==expected and e["payload"] is None,(name,e)
    assert p.evaluate("nanoquestInspection.lastInput()")=="model:"+name
    step("trusted named source pointer "+name,point=point,event=e)
def recover(p):
    s=snap(p)["state"]
    if s["held"]:action(p,"release");s=snap(p)["state"]
    if s["shutter"]:action(p,"shutter");s=snap(p)["state"]
    if s["angle"] or s["azimuth"]:action(p,"park");s=snap(p)["state"]
    if s["custody"]=="stage":
        if not s["door"]:action(p,"door")
        action(p,"retrieve")
    if snap(p)["state"]["door"]:action(p,"door")
    assert p.evaluate("nanoquestInspection.canImport()") or len(snap(p)["journal"])==128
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
    assert snap(p) is None and not p.evaluate("nanoquestInspection.writable()") and not p.evaluate("nanoquestInspection.canImport()")
    assert p.evaluate("nanoquestInspection.corrupt()")==corrupt
    assert p.locator("#sample").inner_text()=="Unknown saved coupon"
    for n in ["door","custody","shutter","revision"]:assert p.locator("#"+n).inner_text()=="Unknown saved state"
    for n in ["export-result","export-handoff","export-scan","import-btn"]:assert p.locator("#"+n).is_disabled()
    assert p.locator("#faces tr").count()==0 and p.locator("#journal li").count()==0 and p.locator("#handoff dt").count()==0
    assert "No durable state recovered" in p.locator("#outcome").inner_text()
    g=metrics(p);assert g["couponUUID"] is None and g["couponParent"] is None and g["doorY"] is None and not g["couponVisible"] and not g["overlayVisible"]
def viewport(p,name,capture_name):
    d=p.evaluate("""()=>{const root=document.documentElement,body=document.body,v=visualViewport;return {clientWidth:root.clientWidth,scrollWidth:root.scrollWidth,innerWidth:innerWidth,scrollX:scrollX,bodyWidth:body.clientWidth,bodyScroll:body.scrollWidth,visualViewport:v.width,visualViewportOffsetLeft:v.offsetLeft,verticalScrollbar:innerWidth-root.clientWidth,offenders:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>root.clientWidth&&getComputedStyle(e).position!=='fixed').slice(0,30).map(e=>({tag:e.tagName,id:e.id,clipping:getComputedStyle(e).overflowX,right:e.getBoundingClientRect().right}))}}""")
    layout.append(dict(name=name,**d));print("layout before strict assertion",name,json.dumps(d),flush=True)
    capture(p,capture_name)
    assert d["scrollWidth"]==d["clientWidth"] and d["bodyScroll"]<=d["clientWidth"] and d["scrollX"]==0,d
    headers=p.locator(".face-table th").evaluate_all("cells=>cells.map(c=>({text:c.innerText,transform:getComputedStyle(c).textTransform}))")
    assert [x["text"] for x in headers]==["Direction","Signed step (µm)","Classification"] and all(x["transform"]=="none" for x in headers)
    step("exact clientWidth and SI units "+name,layout=d,headers=headers)
def assert_map(s):
    r=s["result"];h=s["handoff"];f=s["flags"]
    assert r["sample"]["sampleId"]==s["sample"]["sampleId"]=="AU-COUPON-001" and r["sample"]["revision"]==s["sample"]["revision"]==1 and r["parentRevision"]==s["physicalMaterialRevision"]==0
    assert r["sample"]["thicknessNm"].count(200)==2048 and r["sample"]["thicknessNm"].count(140)==2048 and r["meanRemovedNm"]==30
    assert h["sampleId"]==r["sample"]["sampleId"] and h["sampleRevision"]==1 and h["row"]==32 and h["target"]=="05-01"
    assert h["result"]["classification"]=="simulated" and all(abs(q["signedStepUm"]+.06)<1e-10 for q in h["result"]["runs"])
    assert f["authoredNominalModel"] and f["syntheticMapRevisionChanged"] and not any(f[k] for k in ("physicalMaterialRevisionChanged","actualIonMilling","measuredMaterialCalibration","measuredMetrology","operationQualified","hardwareControl"))
    step("same exact result map and original receiving scan",sample=r["sample"]["sampleId"],modelRevision=1,physicalRevision=0,meanRemovedNm=r["meanRemovedNm"],row=h["row"],stepsUm=[q["signedStepUm"] for q in h["result"]["runs"]],flags=f)
try:
    with sync_playwright() as pw:
        flags=["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"]
        browser=pw.chromium.launch(executable_path=args.chrome,headless=False,args=flags)
        bcdp=browser.new_browser_cdp_session();cmd=bcdp.send("Browser.getBrowserCommandLine")["arguments"];assert all(f in cmd for f in flags)
        step("actual browser and flags",version=browser.version,flags=flags)
        ctx=browser.new_context(viewport={"width":1440,"height":1080},device_scale_factor=1,color_scheme="dark",accept_downloads=True)
        p=ctx.new_page();init(p,"primary");assert p.evaluate("nanoquestInspection.writable()")
        m=metrics(p);assert m["couponParent"]=="Authored_tray_coupon_mount" and m["couponVisible"] and "WebGL 2" in m["webgl"] and m["renderer"] and "SwiftShader" in m["renderer"]
        gpu=bcdp.send("SystemInfo.getInfo")["gpu"];step("verified source startup actual WebGL2",gpu=gpu,**m)
        viewport(p,"desktop-dark","01-overview-dark")
        for name in ["broad","front","rear","side"]:pose(p,name);capture(p,"02-metric-"+name,"#instrument")
        pose(p,"front");model_click(p,"Front_black_cap","door",[0,0,.5]);assert metrics(p)["doorY"]< -2
        pose(p,"broad");capture(p,"03-open-source-door","#instrument")
        pose(p,"tray");capture(p,"04-transfer-coupon","#instrument")
        p.evaluate("""()=>{const real=window.requestAnimationFrame;window.staleDryRAF={count:0,restore:()=>{window.requestAnimationFrame=real}};window.requestAnimationFrame=function(cb){if(cb.name==="tick"&&Function.prototype.toString.call(cb).includes("motionProgress(time,begin,duration)")&&!window.staleDryRAF.count){window.staleDryRAF.count++;return real.call(window,()=>cb(-1))}return real.call(window,cb)}}""")
        model_click(p,"Coupon","load",[0,0,-.5]);assert p.evaluate("staleDryRAF.count")==1;p.evaluate("staleDryRAF.restore()")
        assert metrics(p)["couponParent"]=="Stage_spin" and metrics(p)["couponUUID"]==m["couponUUID"]
        step("same body transferred with actual injected stale RAF",uuid=metrics(p)["couponUUID"])
        pose(p,"stage");capture(p,"05-door-mounted-stage","#instrument")
        pose(p,"panel");capture(p,"06-teaching-panel","#instrument")
        model_click(p,"Authored_teaching_panel","door",[-.116,-.035,0]);assert abs(metrics(p)["doorY"])<1e-9
        p.locator("#pose").press("ArrowDown");wait(p);assert abs(metrics(p)["tiltY"]-.7853981633974483)<1e-8 and abs(metrics(p)["spinZ"]+3.141592653589793)<1e-8
        pose(p,"chamber");capture(p,"07-source-tilt-spin","#instrument")
        action(p,"park");assert abs(metrics(p)["tiltY"])<1e-8 and abs(metrics(p)["spinZ"])<1e-8
        pose(p,"panel");model_click(p,"Authored_teaching_panel","shutter",[.039,-.035,0]);assert abs(metrics(p)["shutterX"]+.41)<1e-8
        pose(p,"chamber");capture(p,"08-retracted-display-shutter","#instrument")
        pose(p,"panel");model_click(p,"Authored_teaching_panel","calculate",[.116,-.035,0]);assert_map(snap(p)["state"])
        assert metrics(p)["couponUUID"]==m["couponUUID"] and p.locator("#export-result").is_disabled()
        pose(p,"coupon");assert metrics(p)["overlayVisible"];capture(p,"09-same-coupon-map","#instrument")
        capture(p,"10-map-and-handoff-dark")
        download(p,"#export","mounted-session.json");mounted=(out/"mounted-session.json").read_text();assert raw(p)==mounted
        upload(p,"mounted-session.json");p.wait_for_function("document.querySelector('#event').textContent.includes('Import refused')");assert raw(p)==mounted
        second=ctx.new_page();init(second,"competing");assert not second.evaluate("nanoquestInspection.writable()") and raw(second)==mounted;second.close()
        p.reload();wait(p);assert p.evaluate("nanoquestInspection.writable()") and raw(p)==mounted
        step("exact mounted raw reload and competing tab",sha256=hashraw(mounted))
        p.evaluate("""()=>{const gl=document.querySelector('#instrument').getContext('webgl2');window.testLoss=gl.getExtension('WEBGL_lose_context');if(!testLoss)throw Error('extension unavailable');testLoss.loseContext()}""")
        p.wait_for_function("!nanoquestInspection.writable()");assert raw(p)==mounted
        p.evaluate("testLoss.restoreContext()");p.wait_for_function("nanoquestInspection.writable()",timeout=30000);assert raw(p)==mounted
        step("actual same-canvas context loss/reacquire exact raw",sha256=hashraw(mounted))
        recover(p);terminal_raw=raw(p);assert metrics(p)["couponParent"]=="Authored_tray_coupon_mount"
        download(p,"#export","terminal-session.json");assert (out/"terminal-session.json").read_text()==terminal_raw
        download(p,"#export-result","outgoing-map.json");download(p,"#export-scan","receiving-scan.json");download(p,"#export-handoff","handoff-receipt.json")
        receipt=json.loads((out/"handoff-receipt.json").read_text());result=(out/"outgoing-map.json").read_bytes();scan=(out/"receiving-scan.json").read_bytes()
        assert json.loads(result)==snap(p)["state"]["result"] and json.loads(scan)==snap(p)["state"]["handoff"]["result"]
        assert receipt["exactOutgoingMapSHA256"]==hashlib.sha256(result).hexdigest() and receipt["exactDownstreamScanSHA256"]==hashlib.sha256(scan).hexdigest()
        assert receipt["sampleId"]=="AU-COUPON-001" and receipt["modelRevision"]==1 and receipt["physicalMaterialRevision"]==0 and receipt["sourceResult"]==json.loads(result)
        step("terminal exact outgoing map and typed downstream receipt",mapSHA=receipt["exactOutgoingMapSHA256"],scanSHA=receipt["exactDownstreamScanSHA256"])
        upload(p,"terminal-session.json");p.wait_for_function("document.querySelector('#event').textContent.includes('Duplicate session')");assert raw(p)==terminal_raw
        tamper=json.loads(mounted);tamper["state"]["result"]["sample"]["thicknessNm"][0]=9;(out/"tamper.json").write_text(json.dumps(tamper))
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
        deferred(p,"mounted-session.json");action(p,"door");newer=raw(p)
        p.evaluate("releaseUpload();delete window.releaseUpload");p.wait_for_function("document.querySelector('#event').textContent.includes('station changed')");assert raw(p)==newer;recover(p)
        terminal_raw=raw(p);deferred(p,"mounted-session.json");p.evaluate("()=>{window.testLoss=document.querySelector('#instrument').getContext('webgl2').getExtension('WEBGL_lose_context');testLoss.loseContext()}")
        p.wait_for_function("!nanoquestInspection.writable()");p.evaluate("testLoss.restoreContext()");p.wait_for_function("nanoquestInspection.writable()",timeout=30000)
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
        bad.reload();wait(bad);assert_unknown(bad,True);assert bad.evaluate("nanoquestInspection.canRepair()&&nanoquestInspection.canExport()");capture(bad,"14-damaged-record")
        download(bad,"#export","damaged.utf16le.bin");assert (out/"damaged.utf16le.bin").read_bytes()==b"".join(c.to_bytes(2,"little") for c in codes)
        upload(bad,"tamper.json",repair=True);bad.wait_for_function("document.querySelector('#event').textContent.includes('Repair refused')")
        upload(bad,"mounted-session.json",False,True);bad.wait_for_function("document.querySelector('#event').textContent.includes('Replacement canceled')")
        assert bad.evaluate("(k)=>localStorage.getItem(k).split('').map(c=>c.charCodeAt(0))",key)==codes
        upload(bad,"mounted-session.json",True,True);bad.wait_for_function("document.querySelector('#event').textContent.includes('Damaged record repaired')");assert raw(bad)==mounted
        step("exact damaged forensic bytes and explicit replay repair",bytes=len(codes)*2);forensic.close()
        # Explicit test instrumentation after a verified saved prior record:
        # deny initial read only, never fake app startup or overwrite raw.
        denctx=browser.new_context(viewport={"width":1100,"height":900})
        denctx.add_init_script("""(()=>{if(location.origin!==ORIGIN)return;const key=KEY,g=Storage.prototype.getItem,s=Storage.prototype.setItem;if(!sessionStorage.getItem('qa-seeded')){s.call(localStorage,key,PRIOR);sessionStorage.setItem('qa-seeded','yes')}if(sessionStorage.getItem('qa-release'))return;window.qaDenied={read:()=>g.call(localStorage,key),writes:0};Storage.prototype.getItem=function(k){if(this===localStorage&&k===key)throw new DOMException('Injected read denial','SecurityError');return g.call(this,k)};Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===key)qaDenied.writes++;return s.call(this,k,v)}})()""".replace("ORIGIN",json.dumps(base)).replace("KEY",json.dumps(key)).replace("PRIOR",json.dumps(mounted)))
        den=denctx.new_page();init(den,"denied");assert_unknown(den);assert not den.evaluate("nanoquestInspection.canExport()||nanoquestInspection.canRepair()")
        assert den.evaluate("qaDenied.read()")==mounted and den.evaluate("qaDenied.writes===0");capture(den,"15-initial-read-denied")
        den.evaluate("sessionStorage.setItem('qa-release','yes')");den.reload();wait(den);assert den.evaluate("nanoquestInspection.writable()") and raw(den)==mounted
        step("initial denied read no identity/export and exact raw after reload");denctx.close()
        casctx=browser.new_context(viewport={"width":1100,"height":900});cas=casctx.new_page();init(cas,"cas");upload(cas,"terminal-session.json",True);cas.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')")
        before=raw(cas);deferred(cas,"mounted-session.json")
        cas.evaluate("""k=>{const g=Storage.prototype.getItem;window.qaPrior=()=>g.call(localStorage,k);window.qaOriginalGetRestored=()=>Storage.prototype.getItem===g;window.qaRestore=()=>{Storage.prototype.getItem=g;return Storage.prototype.getItem===g};Storage.prototype.getItem=function(x){if(this===localStorage&&x===k)throw new DOMException('Injected active CAS read denial','SecurityError');return g.call(this,x)}}""",key)
        cas.evaluate("releaseUpload();delete window.releaseUpload");cas.wait_for_function("document.querySelector('#event').textContent.includes('Storage hold')");assert_unknown(cas);assert cas.evaluate("qaPrior()")==before
        successor=casctx.new_page();init(successor,"cas-successor");assert successor.evaluate("nanoquestInspection.writable()") and raw(successor)==before;successor.close()
        audit={"case":"active-read-denial","before":{"rawSHA256":hashraw(cas.evaluate("qaPrior()")),"writable":cas.evaluate("nanoquestInspection.writable()"),"nativeRestored":cas.evaluate("qaOriginalGetRestored()")}}
        restorations.append(audit)
        assert audit["before"]=={"rawSHA256":hashraw(before),"writable":False,"nativeRestored":False}
        # Return a primitive boolean, not the native method. Playwright's
        # string evaluate auto-invokes a function-valued expression result.
        assert cas.evaluate("qaRestore()") is True
        audit["after"]={"rawSHA256":hashraw(raw(cas)),"writable":cas.evaluate("nanoquestInspection.writable()"),"nativeRestored":cas.evaluate("qaOriginalGetRestored()")}
        assert audit["after"]=={"rawSHA256":hashraw(before),"writable":False,"nativeRestored":True} and snap(cas) is None
        cas.reload();wait(cas);assert raw(cas)==before and cas.evaluate("nanoquestInspection.writable()")
        audit["reload"]={"rawSHA256":hashraw(raw(cas)),"writable":cas.evaluate("nanoquestInspection.writable()")}
        print("exact storage method restoration",json.dumps(audit),flush=True)
        # Explicitly injected quota exception, not claimed as real quota saturation.
        cas.evaluate("""k=>{const s=Storage.prototype.setItem;window.qaQuotaAttempts=0;window.qaOriginalSetRestored=()=>Storage.prototype.setItem===s;window.qaQuotaRestore=()=>{Storage.prototype.setItem=s;return Storage.prototype.setItem===s};Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k){qaQuotaAttempts++;throw new DOMException('Injected quota refusal','QuotaExceededError')}return s.call(this,x,v)}}""",key)
        cas.locator('[data-act="door"]').click();cas.wait_for_function("document.querySelector('#event').textContent.includes('Storage hold')");assert_unknown(cas);assert raw(cas)==before
        capture(cas,"16-injected-quota-held")
        audit={"case":"injected-quota","before":{"rawSHA256":hashraw(raw(cas)),"writable":cas.evaluate("nanoquestInspection.writable()"),"nativeRestored":cas.evaluate("qaOriginalSetRestored()")},"injectedAttempts":cas.evaluate("qaQuotaAttempts")}
        restorations.append(audit);assert audit["before"]=={"rawSHA256":hashraw(before),"writable":False,"nativeRestored":False} and audit["injectedAttempts"]==1
        assert cas.evaluate("qaQuotaRestore()") is True
        audit["after"]={"rawSHA256":hashraw(raw(cas)),"writable":cas.evaluate("nanoquestInspection.writable()"),"nativeRestored":cas.evaluate("qaOriginalSetRestored()")}
        assert audit["after"]=={"rawSHA256":hashraw(before),"writable":False,"nativeRestored":True} and snap(cas) is None
        cas.reload();wait(cas);assert raw(cas)==before and cas.evaluate("nanoquestInspection.writable()")
        audit["reload"]={"rawSHA256":hashraw(raw(cas)),"writable":cas.evaluate("nanoquestInspection.writable()")}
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
        assert raw(held)==mounted and held.evaluate("nanoquestInspection.writable()") and snap(held)["state"]["custody"]=="stage"
        held.evaluate("""k=>{const s=Storage.prototype.setItem;window.qaClear={writes:0,events:[]};addEventListener('storage',e=>qaClear.events.push({key:e.key,trusted:e.isTrusted,local:e.storageArea===localStorage}));Storage.prototype.setItem=function(x,v){if(this===localStorage&&x===k)qaClear.writes++;return s.call(this,x,v)}}""",key)
        other=clearctx.new_page();init(other,"clear-other");assert raw(other)==mounted and not other.evaluate("nanoquestInspection.writable()")
        other.evaluate("localStorage.clear()")
        held.wait_for_function("!nanoquestInspection.writable()&&nanoquestInspection.snapshot()===null&&qaClear.events.some(e=>e.key===null&&e.trusted&&e.local)")
        assert_unknown(held);assert not held.evaluate("nanoquestInspection.canExport()||nanoquestInspection.canRepair()")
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
                    row[who]={"rawFile":filename if value is not None else None,"rawSHA256":hashraw(value) if value is not None else None,"rawBytes":len(value.encode()) if value is not None else None,"writable":page.evaluate("nanoquestInspection.writable()"),"canExport":page.evaluate("nanoquestInspection.canExport()"),"custody":state["state"]["custody"] if state else None,"authority":page.locator("#authority").inner_text(),"dialogOpen":page.evaluate("document.querySelector('#replacement-consent').open")}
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
            writer.wait_for_function("document.querySelector('#replacement-consent').open&&!nanoquestInspection.writable()&&nanoquestInspection.snapshot()===null")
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
        for _ in range(116):action(cap,"door")
        action(cap,"door");action(cap,"load");action(cap,"door");cap.locator("#pose").press("ArrowDown");wait(cap);action(cap,"shutter");action(cap,"hold")
        assert len(snap(cap)["journal"])==122;action(cap,"release");cap.locator('[data-act="hold"]').click();wait(cap)
        assert len(snap(cap)["journal"])==123 and "recovery reserve" in cap.locator("#event").inner_text()
        recover(cap);assert len(snap(cap)["journal"])==128;capture(cap,"17-terminal-cap");step("actual ordered recovery reserve at cap",events=128);capctx.close()
        ctx.close();browser.close();assert not dialogs,dialogs;assert not errors,errors;assert all(r.startswith(base) or r.startswith("blob:") for r in requests),requests
        step("no page errors or external asset requests",requests=len(requests))
except Exception:
    (out/"failure.txt").write_text(traceback.format_exc());raise
finally:
    (out/"evidence.json").write_text(json.dumps(dict(events=events,screens=screens,errors=errors,requests=requests,dialogs=dialogs,decisions=decisions,peerConsent=peer_evidence,restorations=restorations,console=console,layout=layout,startup=startup),indent=2));server.shutdown()
