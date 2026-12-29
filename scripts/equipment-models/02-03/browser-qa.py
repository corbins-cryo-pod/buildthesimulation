"""Actual Chrome standalone station QA. No fabricated screenshots or production changes."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
import argparse, hashlib, json, sys
from PIL import Image, ImageStat
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser()
parser.add_argument("--chrome",required=True)
parser.add_argument("--public",default="public")
parser.add_argument("--out",required=True)
args=parser.parse_args()
out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
public=Path(args.public).resolve()
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(public)))
Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/equipment-prototypes/02-03/current/"
events=[];screens=[];errors=[];requests=[];dialog_answers=[];dialogs=[]
key="bts.instrument.02-03.current.v1"
def step(name,**facts):
    events.append(dict(step=name,**facts));print(name,json.dumps(facts,ensure_ascii=False),flush=True)
def snap(page): return page.evaluate("mla150Inspection.snapshot()")
def metrics(page): return page.evaluate("mla150Inspection.metrics()")
def raw(page): return page.evaluate("(key)=>localStorage.getItem(key)",key)
def wait(page):
    page.wait_for_function("window.mla150Inspection!==undefined&&!mla150Inspection.busy()",timeout=25000)
def init(page):
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("request",lambda req:requests.append(req.url))
    def consent_dialog(dialog):
        dialogs.append(dialog.message)
        if not dialog_answers:
            errors.append("Unexpected dialog: "+dialog.message);dialog.dismiss();return
        if dialog_answers.pop(0):dialog.accept()
        else:dialog.dismiss()
    page.on("dialog",consent_dialog)
    page.goto(url);wait(page)
    page.evaluate("document.fonts.ready")
def capture(page,name,canvas=False):
    path=out/(name+".png")
    if canvas: page.locator("#instrument").screenshot(path=path)
    else: page.screenshot(path=path,full_page=True)
    im=Image.open(path).convert("RGB")
    std=ImageStat.Stat(im).stddev
    assert im.width>300 and im.height>300 and max(std)>5,(name,im.size,std)
    screens.append(dict(name=name,width=im.width,height=im.height,stddev=std,sha256=hashlib.sha256(path.read_bytes()).hexdigest()))
def pose(page,name): page.locator(f'[data-pose="{name}"]').click();wait(page)
def action(page,name):
    page.locator(f'[data-act="{name}"]').click();wait(page)
def recover(page):
    s=snap(page)["state"]
    if s["stopped"]:action(page,"reset");s=snap(page)["state"]
    if s["custody"]=="chuck":
        if not s["window"]:action(page,"window")
        s=snap(page)["state"]
        if s["aid"]:
            if not s["vacuum"]:action(page,"vacuum")
            action(page,"aid")
        if snap(page)["state"]["vacuum"]:action(page,"vacuum")
        action(page,"retrieve")
    if snap(page)["state"]["window"]:action(page,"window")
    assert page.evaluate("mla150Inspection.canImport()")
def upload(page,name,answer=None,repair=False):
    if answer is not None:dialog_answers.append(answer)
    page.locator("#repair-file" if repair else "#import-file").set_input_files(str(out/name))
def deferred_upload(page,name):
    page.evaluate("""()=>{const original=File.prototype.text;File.prototype.text=function(){const f=this;return new Promise((resolve,reject)=>{window.releaseUpload=()=>{File.prototype.text=original;original.call(f).then(resolve,reject)}})}}""")
    upload(page,name)
    page.wait_for_function("typeof window.releaseUpload==='function'")
def model_click(page,name,expected,local=None):
    page.locator("#instrument").scroll_into_view_if_needed()
    before=len(snap(page)["journal"])
    point=page.evaluate("([name,local])=>mla150Inspection.project(name,local)",[name,local or [0,0,0]])
    page.mouse.click(*point);wait(page)
    s=snap(page)
    assert len(s["journal"])==before+1,(name,point,page.locator("#event").inner_text(),s["journal"][-1:] )
    assert s["journal"][-1]["type"]==expected,(name,s["journal"][-1])
    assert page.evaluate("mla150Inspection.lastInput()")=="model:"+name
    step("trusted source-model pointer "+name,point=point,event=s["journal"][-1])
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chrome,headless=True,args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        step("browser",version=browser.version)
        context=browser.new_context(viewport={"width":1440,"height":1080},device_scale_factor=1,color_scheme="dark",accept_downloads=True)
        page=context.new_page()
        init(page)
        assert page.evaluate("mla150Inspection.writable()")
        start=metrics(page);assert len(start["details"])==20, start
        assert "WebGL 2" in start["webgl"]
        step("verified initial geometry",**start)
        capture(page,"01-overview-dark-page")
        for name in ["broad","front","rear","side"]:pose(page,name);capture(page,"02-metric-"+name,True)
        pose(page,"panel");capture(page,"03-front-panel",True);model_click(page,"window_button","window",[0,.01,0])
        assert abs(metrics(page)["windowY"]+.72)<1e-8 and abs(metrics(page)["stageZ"]-.195)<1e-8
        pose(page,"tray");capture(page,"04-tray-coupon",True)
        # Actual trusted mount with a deliberately stale animation-frame timestamp:
        # intercept only the exact rig motion callback, not other browser RAF users.
        page.evaluate("""()=>{const real=window.requestAnimationFrame;window.staleMotionRAF={count:0,restore:()=>{window.requestAnimationFrame=real}};window.requestAnimationFrame=function(cb){if(cb.name==="tick"&&Function.prototype.toString.call(cb).includes("motionProgress(time,begin,duration)")&&window.staleMotionRAF.count===0){window.staleMotionRAF.count++;return real.call(window,()=>cb(-1))}return real.call(window,cb)}}""")
        model_click(page,"coupon_surface","mount",[0,.5,0])
        assert page.evaluate("staleMotionRAF.count") == 1
        page.evaluate("staleMotionRAF.restore()")
        step("actual trusted mount recovered stale RAF start",injectedTimestamp=-1)
        assert metrics(page)["couponParent"]=="stage" and metrics(page)["couponUUID"]==start["couponUUID"]
        pose(page,"stage");capture(page,"05-open-stage",True);model_click(page,"vacuum_push","vacuum",[0,.5,0])
        # The named aid is a physical source mesh; accessibility equivalent remains visible.
        pose(page,"coupon");capture(page,"06-coupon-with-aid",True);model_click(page,"aid_handle","aid",[0,.5,0])
        capture(page,"07-coupon-held",True);pose(page,"panel");model_click(page,"window_button","window",[0,.01,0])
        page.locator("#dose").fill("40");page.locator("#dose").press("Tab")
        page.locator("#offset").fill("4");page.locator("#offset").press("Tab")
        page.locator("#overlay").fill("3");page.locator("#overlay").press("Tab")
        assert snap(page)["state"]["job"]["dose_mJ_cm2"]==40
        pose(page,"console");capture(page,"08-console-before",True)
        model_click(page,"authored_job_screen","register",[-.14,-.07,0])
        model_click(page,"authored_job_screen","calculate",[.14,-.07,0])
        s=snap(page)["state"];prediction=s["result"]["prediction"]
        assert prediction["metrics"]["peakDose_mJ_cm2"]==40
        assert prediction["metrics"]["seamDelta_um"]==4
        assert s["job"]["parentRevision"]==0 and not s["result"]["flags"]["materialRevisionChanged"]
        assert len(prediction["grid"]["dose"])==20000
        capture(page,"09-computed-dark-page");capture(page,"10-console-result",True)
        step("authored prediction",metrics=prediction["metrics"],flags=s["result"]["flags"])
        with page.expect_download() as dl:page.locator("#export-dose").click()
        dl.value.save_as(out/"solver-result.json")
        assert json.loads((out/"solver-result.json").read_text())==prediction
        with page.expect_download() as dl:page.locator("#export").click()
        dl.value.save_as(out/"session.json")
        exported=(out/"session.json").read_text()
        assert raw(page)==exported
        # Same-browser second tab is read-only while first has exclusive lease.
        second=context.new_page();init(second);assert not second.evaluate("mla150Inspection.writable()")
        assert raw(second)==exported
        second.close()
        page.reload();wait(page);assert page.evaluate("mla150Inspection.writable()")
        assert raw(page)==exported and snap(page)["state"]["result"]["prediction"]==prediction
        step("reload and second-tab read-only verified",digest=hashlib.sha256(exported.encode()).hexdigest())
        # Mount custody cannot be overwritten even by direct file-input selection.
        assert page.locator("#import-btn").is_disabled()
        upload(page,"session.json")
        page.wait_for_function("document.querySelector('#event').textContent.includes('Import refused')")
        assert raw(page)==exported
        # Real same canvas WebGL context loss, trusted user operation blocked; restore exact bytes.
        page.evaluate("()=>{const gl=document.querySelector('#instrument').getContext('webgl2');window.testLoss=gl.getExtension('WEBGL_lose_context');if(!testLoss)throw Error('extension unavailable');testLoss.loseContext()}")
        page.wait_for_function("!mla150Inspection.writable()")
        assert page.locator('[data-act="calculate"]').is_disabled()
        assert raw(page)==exported
        page.evaluate("testLoss.restoreContext()")
        page.wait_for_function("mla150Inspection.writable()",timeout=20000)
        assert raw(page)==exported
        step("real context loss/restore persisted exact bytes")
        recover(page);terminal_raw=raw(page)
        tamper=json.loads(exported);tamper["state"]["result"]["prediction"]["grid"]["dose"][0]+=1
        (out/"tamper.json").write_text(json.dumps(tamper))
        upload(page,"tamper.json")
        page.wait_for_function("document.querySelector('#event').textContent.includes('Import refused')")
        assert raw(page)==terminal_raw
        upload(page,"session.json",False)
        page.wait_for_function("document.querySelector('#event').textContent.includes('Replacement canceled')")
        assert raw(page)==terminal_raw
        # Delay a genuine upload read, let trusted controls mount a new coupon, then
        # release old bytes. Validation rejects the stale token before any dialog/write.
        deferred_upload(page,"session.json")
        action(page,"window");action(page,"mount");newer=raw(page);assert snap(page)["state"]["custody"]=="chuck"
        page.evaluate("releaseUpload();delete window.releaseUpload")
        page.wait_for_function("document.querySelector('#event').textContent.includes('station changed')")
        assert raw(page)==newer
        step("async upload cannot replace newer mounted workpiece")
        recover(page);terminal_raw=raw(page)
        deferred_upload(page,"session.json")
        page.evaluate("()=>{window.testLoss=document.querySelector('#instrument').getContext('webgl2').getExtension('WEBGL_lose_context');testLoss.loseContext()}");page.wait_for_function("!mla150Inspection.writable()")
        page.evaluate("testLoss.restoreContext()");page.wait_for_function("mla150Inspection.writable()",timeout=20000)
        page.evaluate("releaseUpload();delete window.releaseUpload")
        page.wait_for_function("document.querySelector('#event').textContent.includes('station changed')")
        assert raw(page)==terminal_raw
        step("async upload invalidated through actual context loss and restoration")
        upload(page,"session.json",True)
        page.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')")
        assert raw(page)==exported and snap(page)["state"]["custody"]=="chuck"
        pose(page,"broad");page.locator("#theme").click();capture(page,"11-overview-light-page")
        # Export recovery in a separate mobile browser context with no prior storage.
        mobile=browser.new_context(viewport={"width":390,"height":844},device_scale_factor=1,color_scheme="light",has_touch=True,is_mobile=True)
        narrow=mobile.new_page();init(narrow)
        assert narrow.evaluate("mla150Inspection.writable()")
        upload(narrow,"session.json",True)
        narrow.wait_for_function("document.querySelector('#event').textContent.includes('Session restored')")
        assert raw(narrow)==exported
        assert narrow.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        capture(narrow,"12-mobile-light-page");narrow.locator("#theme").click();capture(narrow,"13-mobile-dark-page")
        step("fresh mobile context import + no horizontal scroll",width=390)
        mobile.close()
        # Exact corrupt record retention/download, confirmed repair only.
        forensic=browser.new_context(viewport={"width":1100,"height":900},accept_downloads=True)
        damaged=forensic.new_page();init(damaged)
        expected_codes=damaged.evaluate("(k)=>{const text='not JSON '+String.fromCharCode(0,0xd800,13,10);localStorage.setItem(k,text);return text.split('').map(c=>c.charCodeAt(0))}",key)
        damaged.reload();wait(damaged)
        assert damaged.evaluate("mla150Inspection.corrupt()&&mla150Inspection.canRepair()&&!mla150Inspection.writable()")
        assert damaged.locator("#custody").inner_text()=="Unknown saved state"
        capture(damaged,"14-damaged-record-page")
        with damaged.expect_download() as dl:damaged.locator("#export").click()
        dl.value.save_as(out/"damaged-exact.utf16le.bin")
        assert (out/"damaged-exact.utf16le.bin").read_bytes()==b"".join(c.to_bytes(2,"little") for c in expected_codes)
        upload(damaged,"tamper.json",repair=True)
        damaged.wait_for_function("document.querySelector('#event').textContent.includes('Repair refused')")
        assert damaged.evaluate("(k)=>localStorage.getItem(k).split('').map(c=>c.charCodeAt(0))",key)==expected_codes
        upload(damaged,"session.json",False,True)
        damaged.wait_for_function("document.querySelector('#event').textContent.includes('Replacement canceled')")
        assert damaged.evaluate("(k)=>localStorage.getItem(k).split('').map(c=>c.charCodeAt(0))",key)==expected_codes
        upload(damaged,"session.json",True,True)
        damaged.wait_for_function("document.querySelector('#event').textContent.includes('Damaged record repaired')")
        assert raw(damaged)==exported
        step("corrupt storage forensic UTF-16LE byte equality and deliberate repair",bytes=len(expected_codes)*2)
        forensic.close()
        # Fill journal using trusted controls, reject non-recovery at reserve, then
        # finish exact cap via reset/hold/aid/release/return/close.
        cap_context=browser.new_context(viewport={"width":1100,"height":900})
        cap=cap_context.new_page();init(cap)
        action(cap,"window");action(cap,"mount")
        for _ in range(119):action(cap,"light")
        assert len(snap(cap)["journal"])==121
        action(cap,"stop");action(cap,"reset")
        assert len(snap(cap)["journal"])==123
        action(cap,"light")
        assert len(snap(cap)["journal"])==123 and "recovery reserve" in cap.locator("#event").inner_text()
        recover(cap);assert len(snap(cap)["journal"])==128
        assert cap.evaluate("mla150Inspection.canImport()")
        capture(cap,"15-terminal-journal-cap")
        step("trusted controls reserve full recovery at journal cap",events=128)
        cap_context.close();context.close();browser.close()
        assert not dialog_answers,dialog_answers
        assert not errors,errors
        assert all(r.startswith(url.split("/equipment-prototypes")[0]) or r.startswith("blob:") for r in requests),requests
        step("no page errors or external asset requests",requests=len(requests))
finally:
    (out/"evidence.json").write_text(json.dumps(dict(events=events,screens=screens,errors=errors,requests=requests,dialogs=dialogs),indent=2))
    server.shutdown()
