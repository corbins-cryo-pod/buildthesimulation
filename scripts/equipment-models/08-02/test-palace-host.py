"""Opt-in browser test of the *actual* Crystal Palace 08-02 route.

Serve the complete production build before running:
  CHROME_BIN=/usr/bin/google-chrome python scripts/equipment-models/08-02/test-palace-host.py --base http://127.0.0.1:4321
Requires Playwright/system Chromium; BTS_HEADFUL=1 uses a real Chrome window.
These are desktop real pointer/DOM tests;
no claim of physical Quest or optical hand tracking.
"""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
from playwright.sync_api import sync_playwright, expect

parser=argparse.ArgumentParser()
parser.add_argument("--base",default="http://127.0.0.1:4321")
parser.add_argument("--artifacts",default="/tmp/bts-native-wedge-palace-qa")
args=parser.parse_args()
origin=args.base.rstrip("/")
artifact=Path(args.artifacts);artifact.mkdir(parents=True,exist_ok=True)
route=origin+"/simulations/crystal-palace/?route=bond&stop=4&wedgeQA=1"
chrome=os.environ.get("CHROME_BIN") or shutil.which("google-chrome") or shutil.which("google-chrome-stable") or shutil.which("chromium")
if not chrome:
    raise RuntimeError("System Chrome is required for this production-browser gate.")
expect.set_options(timeout=180_000)
# Build a replay-valid canonical Phase III run via the actual state machine.
# This is not a forged storage object, and does not claim browser execution of prior stops.
seed_script=r"""
import assert from 'node:assert/strict';
import {createBench,restore} from './src/lib/crystal-palace/foundry/model.js';
import {initAssembly,place,operate,tick} from './src/lib/crystal-palace/assembly/state.js';
const s=initAssembly(createBench());s.route='bond';
const ok=r=>assert.ok(r.ok,r.message),control=id=>ok(operate(s,id,1,[])),seat=(id,location)=>ok(place(s,id,location));
seat('trainer','04-07');control('door:04-07');control('run:04-07');tick(s,2);
control('door:04-07');seat('pkg','08-04');seat('die','chip04');
control('run:08-04');tick(s,2);seat('pkg','08-02');
assert.ok(restore(JSON.parse(JSON.stringify(s))));console.log(JSON.stringify(s));
"""
seed=subprocess.check_output(["node","--input-type=module","-e",seed_script],text=True).strip()
parent=json.loads(seed)["assembly"]

def wait_ready(page,mode):
    page.wait_for_function("""mode=>{const e=document.querySelector('[data-wedge-audit]');if(!e)return false;
      const q=JSON.parse(e.dataset.wedgeAudit);return q?.ready&&q.custody?.mode===mode;}""",arg=mode,timeout=180_000)
    q=audit(page)
    assert q["custody"]["modelSha256"]=="50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c"
    w=q["custody"]["placement"]["row"]; assert abs(w[0]+5.591771887626027)<1e-6 and abs(w[1]+6.320887005019801)<1e-6
    assert w[2:4]==[.34,.35] and abs(w[5]-w[6]-.53)<1e-7
    assert page.locator('iframe[data-instrument="08-02"]').count()==0
    return q

def audit(page):
    return page.locator("[data-wedge-audit]").evaluate("e=>JSON.parse(e.dataset.wedgeAudit)")
def stage(page): return page.locator(".palace-stage > canvas").first
def point(page,key):
    page.wait_for_function("""key=>{const e=document.querySelector('[data-wedge-audit]');if(!e)return false;return !!JSON.parse(e.dataset.wedgeAudit)?.controls?.[key]}""",arg=key)
    pos=audit(page)["controls"][key]
    box=stage(page).bounding_box(); assert box
    return box["x"]+pos[0]*box["width"],box["y"]+pos[1]*box["height"]
def physical(page,key,hold=0):
    x,y=point(page,key);page.mouse.move(x,y);page.mouse.down()
    if hold:page.wait_for_timeout(hold)
    page.mouse.up()
def phase(page,value):
    page.wait_for_function("""value=>{const e=document.querySelector('[data-wedge-audit]');return !!e&&JSON.parse(e.dataset.wedgeAudit)?.custody?.couponSession?.setup?.phase===value}""",arg=value)
def revision(page,value):
    page.wait_for_function("""value=>{const e=document.querySelector('[data-wedge-audit]');return !!e&&JSON.parse(e.dataset.wedgeAudit)?.custody?.couponSession?.revision===value}""",arg=value)
def panel(page,actions):
    page.locator('.culture-strip [data-route="controls"]').click()
    for name in actions:page.get_by_role("button",name=name,exact=True).click()
    page.get_by_role("button",name="Close instrument controls",exact=True).click()
def save(page,mode):
    with page.expect_download(timeout=180_000) as event:
        page.locator('.culture-strip [data-route="wedgeExport"]').click()
    data=json.loads(event.value.path().read_text())
    assert data["schema"]=="bts.palace-native-wedge-custody.v1" and data["mode"]==mode
    (artifact/f"{mode}-custody.json").write_text(json.dumps(data,indent=2))
    return data

# Keep failures observable even when the first readiness gate throws before
# any success screenshot or final page-error assertion can execute.
diagnostic_events=[]
def watch(page):
    page.on("pageerror",lambda err:diagnostic_events.append({"kind":"pageerror","message":str(err)}))
    page.on("console",lambda msg:diagnostic_events.append({"kind":"console","level":msg.type,"message":msg.text}))
    page.on("requestfailed",lambda req:diagnostic_events.append({"kind":"requestfailed","url":req.url,"message":str(req.failure)}))
    page.on("response",lambda res:diagnostic_events.append({"kind":"http","url":res.url,"status":res.status}) if res.status>=400 else None)

def dump_failure(page):
    import traceback
    evidence={"events":diagnostic_events,"exception":traceback.format_exc()}
    # Write basic failures first, even if the renderer is too sick to report
    # state or produce a screenshot after the readiness timeout.
    (artifact/"failure-state.json").write_text(json.dumps(evidence,indent=2))
    print("NATIVE PALACE FAILURE EVENTS",json.dumps(evidence["events"][-100:],indent=2),flush=True)
    if page is not None and not page.is_closed():
        try:
            evidence["page"]=page.evaluate("""()=>{const node=s=>document.querySelector(s);
              const state=s=>{const e=node(s);if(!e)return null;const r=e.getBoundingClientRect();
                return {hidden:e.hidden,visible:!!r.width&&!!r.height&&getComputedStyle(e).visibility!=='hidden',
                  className:e.className,text:e.innerText?.slice(0,5000)};};
              const c=node('.palace-stage > canvas');
              return {url:location.href,ready:document.readyState,documentHidden:document.hidden,title:document.title,
                audit:node('[data-wedge-audit]')?.dataset.wedgeAudit??null,status:state('.palace-status'),
                shared:state('[data-world-status]'),loading:state('.palace-loading'),route:state('.culture-strip'),
                routeTitle:state('.culture-strip b'),routeSubtitle:state('.culture-strip span'),
                construction:state('.palace-construction-enter'),target:node('.palace-target select')?.value,
                stage:state('.palace-stage'),canvas:c?{width:c.width,height:c.height,clientWidth:c.clientWidth,clientHeight:c.clientHeight}:null};}""")
        except Exception as err:
            evidence["pageDiagnosticError"]=str(err)
        try:
            (artifact/"failure.html").write_text(page.content())
        except Exception as err:
            evidence["domCaptureError"]=str(err)
        try:
            page.screenshot(path=str(artifact/"failure.png"),timeout=20_000)
        except Exception as err:
            evidence["screenshotError"]=str(err)
    (artifact/"failure-state.json").write_text(json.dumps(evidence,indent=2))
    print("NATIVE PALACE FAILURE STATE",json.dumps(evidence,indent=2),flush=True)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=chrome,headless=os.environ.get("BTS_HEADFUL")!="1",
        args=["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
    page=None
    try:
        desktop=browser.new_context(viewport={"width":1440,"height":1000},reduced_motion="reduce",accept_downloads=True)
        page=desktop.new_page();watch(page);page.set_default_timeout(180_000)
        errors=[];page.on("pageerror",lambda err:errors.append(str(err)))
        page.add_init_script("""window.addEventListener('pointerdown', e=>{if(e.isTrusted&&e.target.matches('.palace-stage > canvas')){window.wedgePointerId=e.pointerId;window.wedgeLostCapture=false;}},true);
        window.addEventListener('lostpointercapture', e=>{if(e.isTrusted&&e.target.matches('.palace-stage > canvas')&&e.pointerId===window.wedgePointerId)window.wedgeLostCapture=true;},true);""")
        page.goto(route,wait_until="domcontentloaded");wait_ready(page,"coupon");stage(page).scroll_into_view_if_needed()
        page.screenshot(path=str(artifact/"metric-seat.png"))
        physical(page,"power")
        page.wait_for_function("""()=>JSON.parse(document.querySelector('[data-wedge-audit]').dataset.wedgeAudit)?.custody?.couponSession?.setup?.power===true""")
        panel(page,["Seat inert coupon","Align first coupon pad"])
        page.wait_for_timeout(1200)
        # Actual trusted pointer capture is interrupted, not an artificial
        # positive release. The geometry must remain at revision zero.
        x,y=point(page,"semi");page.mouse.move(x,y);page.mouse.down();phase(page,"search1")
        page.wait_for_function("""()=>{const c=document.querySelector('.palace-stage > canvas');return c?.hasPointerCapture(window.wedgePointerId)}""")
        page.evaluate("""()=>document.querySelector('.palace-stage > canvas').releasePointerCapture(window.wedgePointerId)""")
        page.mouse.move(x+1,y+1);page.wait_for_function("()=>window.wedgeLostCapture===true")
        phase(page,"reset");page.mouse.up();revision(page,0);page.wait_for_timeout(1000)
        panel(page,["Align first coupon pad"]);page.wait_for_timeout(1200)
        physical(page,"semi",hold=1600);phase(page,"loop");revision(page,0)
        panel(page,["Align second coupon pad"]);page.wait_for_timeout(1300)
        physical(page,"semi",hold=1600);phase(page,"reset");revision(page,1)
        data=save(page,"coupon");assert data["isolatedFromPhaseIII"] and len(data["couponSession"]["operations"])==1
        page.screenshot(path=str(artifact/"inert-coupon-accepted.png"))
        page.locator('.culture-strip [data-route="next"]').click()
        page.wait_for_function("()=>new URL(location.href).searchParams.get('stop')==='5'")
        page.wait_for_function("""()=>{const e=document.querySelector('[data-wedge-audit]');return !e||JSON.parse(e.dataset.wedgeAudit)===null}""")
        page.locator('.culture-strip [data-route="back"]').click();wait_ready(page,"coupon");revision(page,1)
        page.reload(wait_until="domcontentloaded");wait_ready(page,"coupon");revision(page,1)
        assert not errors,errors
        desktop.close()

        dry=browser.new_context(viewport={"width":1440,"height":1000},reduced_motion="reduce",accept_downloads=True)
        dry.add_init_script(script="if(location.origin==="+json.dumps(origin)+"&&!localStorage.getItem('palace.foundry.1'))localStorage.setItem('palace.foundry.1',"+json.dumps(seed)+");")
        page=dry.new_page();watch(page);page.set_default_timeout(180_000);errors=[];page.on("pageerror",lambda err:errors.append(str(err)))
        page.goto(route,wait_until="domcontentloaded");q=wait_ready(page,"phase-dry")
        assert q["custody"]["dryWitness"]["parent"]["serial"]==parent["serial"]
        assert q["custody"]["dryWitness"]["parent"]["revision"]==parent["rev"]
        stage(page).scroll_into_view_if_needed()
        panel(page,["Select modeled die P1","Select package N1"])
        page.wait_for_function("""()=>JSON.parse(document.querySelector('[data-wedge-audit]').dataset.wedgeAudit)?.custody?.dryWitness?.terminal==='N1'""")
        physical(page,"semi",hold=1200)
        data=save(page,"phase-dry");w=data["dryWitness"]
        assert w["selectedPad"]=="P1" and w["terminal"]=="N1" and w["orientationIndependentFailure"]
        assert w["openingUm"]==[70,70] and w["footprintUm"]==[150,127] and not w["operationQualified"]
        assert not w["bondCreated"] and w["conductiveEdge"] is None
        page.screenshot(path=str(artifact/"actual-carrier-refused.png"))
        # Compare the actual replayed package, not ancillary visit/clock metadata.
        state=lambda:page.evaluate("JSON.parse(localStorage.getItem('palace.foundry.1')).assembly")
        before=state();assert before["serial"]==parent["serial"] and before["rev"]==parent["rev"] and before["bonds"]==parent["bonds"]
        page.locator('.culture-strip [data-route="wedgeComparator"]').click()
        page.wait_for_function("()=>new URL(location.href).searchParams.get('wedge')==='legacy'")
        expect(page.locator(".culture-strip b")).to_contain_text("LEGACY TEACHING / isolated run")
        page.wait_for_function("""()=>{const e=document.querySelector('[data-wedge-audit]');return !e||JSON.parse(e.dataset.wedgeAudit)===null}""")
        page.wait_for_function("()=>!!localStorage.getItem('palace.foundry.wedge-legacy.1')")
        assert state()==before
        page.screenshot(path=str(artifact/"legacy-isolated-comparator.png"))
        page.locator('.culture-strip [data-route="wedgeComparator"]').click();wait_ready(page,"phase-dry")
        assert state()==before
        page.set_viewport_size({"width":390,"height":844});wait_ready(page,"phase-dry")
        expect(stage(page)).to_be_visible()
        expect(page.locator('.culture-strip [data-route="wedgeComparator"]')).to_be_visible()
        page.screenshot(path=str(artifact/"metric-narrow.png"))
        assert not errors,errors
        dry.close();browser.close()
    except Exception:
        dump_failure(page)
        raise

print("Production Palace native 08-02 physical ray, custody, dry refusal, route travel, reload and isolated comparator passed (desktop/narrow).")
