#!/usr/bin/env python3
"""Prospective actual Chromium capture. No simulated screenshots or browser success claims."""
import argparse, functools, hashlib, http.server, json, pathlib, threading
from playwright.sync_api import sync_playwright, expect

KEY = "bts.instrument.03-03.current.v1"
ROUTE = "/equipment/03-03/current/"
parser = argparse.ArgumentParser()
parser.add_argument("--public", type=pathlib.Path, required=True)
parser.add_argument("--out", type=pathlib.Path, required=True)
parser.add_argument("--chrome", type=pathlib.Path, required=True)
parser.add_argument("--headful", action="store_true")
args = parser.parse_args()
args.out.mkdir(parents=True, exist_ok=True)
evidence = {"browser":None, "checks":[], "captures":[], "rawRecords":[], "errors":[], "externalRequests":[], "localRequests":0, "pass":False}

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*_): pass

server = http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=str(args.public.resolve())))
threading.Thread(target=server.serve_forever,daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}{ROUTE}"

def monitor_context(browser,**options):
    ctx=browser.new_context(**options)
    ctx.on("page",lambda page:page.on("pageerror",lambda err:evidence["errors"].append(str(err))))
    def track(request):
        if request.url.startswith(f"http://127.0.0.1:{server.server_port}/"):
            evidence["localRequests"]+=1
        elif request.url.startswith(("http://","https://")):
            evidence["externalRequests"].append(request.url)
    ctx.on("request",track)
    return ctx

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

def trusted_ray(page,name):
    page.locator("#instrument").scroll_into_view_if_needed()
    point=page.evaluate("(n)=>bts0303Diagnostics.point(n)",name)
    page.mouse.click(point["x"],point["y"])
    page.wait_for_timeout(500)
    expect(page.locator("#selected")).to_contain_text(name)

def import_file(page,name,encoded):
    page.locator("#"+name).set_input_files({"name":"session.json","mimeType":"application/json","buffer":encoded})
    page.wait_for_timeout(250)

try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=str(args.chrome),headless=not args.headful)
        evidence["browser"]=browser.version
        context=monitor_context(browser,viewport={"width":1600,"height":1200},device_scale_factor=1,accept_downloads=True,color_scheme="dark")
        page=context.new_page()
        page.goto(url,wait_until="networkidle");settle(page)
        page.wait_for_function("bts0303Diagnostics.authority")
        evidence["webgl2"]=page.evaluate("""()=>{const g=document.querySelector("#instrument").getContext("webgl2");return {version:g.getParameter(g.VERSION),renderer:g.getParameter(g.RENDERER),vendor:g.getParameter(g.VENDOR)}}""")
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
        page.once("dialog",lambda d:d.dismiss());import_file(page,"import",saved.encode());check("replacement canceled preserved raw",raw(page)==changed)
        page.once("dialog",lambda d:d.accept());import_file(page,"import",saved.encode());check("validated replacement restores exact replay",raw(page)==saved)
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
        damaged.once("dialog",lambda d:d.accept());import_file(damaged,"repair",saved.encode())
        check("explicit confirmed repair restored exact validated raw",raw(damaged)==saved);damaged.close()
        narrow=context.new_page();narrow.set_viewport_size({"width":390,"height":844})
        narrow.goto(url,wait_until="networkidle");settle(narrow)
        check("narrow no horizontal overflow",narrow.evaluate("document.documentElement.scrollWidth===innerWidth"))
        capture(narrow,"narrow-top");narrow.locator('[data-action="transfer"]').scroll_into_view_if_needed();capture(narrow,"narrow-controls")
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
        # Actual dialog consent race. Adversarial peer writes a distinct valid replay
        # directly to same-origin storage solely to test compare-and-swap, not via operator controls.
        consent_peer=race_context.new_page();consent_peer.goto(url,wait_until="networkidle");settle(consent_peer)
        expect(consent_peer.locator("#authority")).to_contain_text("Another station tab")
        assert saved!=race_successor and cap_after!=saved
        dialogs=[]
        def during_consent(dialog):
            dialogs.append(dialog.message)
            consent_peer.evaluate("(a)=>localStorage.setItem(a[0],a[1])",[KEY,saved])
            dialog.accept()
        second.once("dialog",during_consent);import_file(second,"import",cap_after.encode())
        expect(second.locator("#event")).to_contain_text("Replacement refused")
        check("actual consent-time raw drift does not overwrite external valid replay",len(dialogs)==1 and raw(second)==saved and not second.evaluate("bts0303Diagnostics.authority"))
        retain_raw(second,"consent-after-drift-refusal");race_context.close()
        browser.close()
        check("actual HTTP traffic confined to localhost",evidence["localRequests"]>0 and not evidence["externalRequests"])
        check("no uncaught page errors",not evidence["errors"])
        evidence["pass"]=True
finally:
    server.shutdown()
    (args.out/"evidence.json").write_text(json.dumps(evidence,indent=2)+"\n")
