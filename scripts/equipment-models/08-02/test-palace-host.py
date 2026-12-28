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
import time
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

parser=argparse.ArgumentParser()
parser.add_argument("--base",default="http://127.0.0.1:4321")
parser.add_argument("--artifacts",default="/tmp/bts-native-wedge-palace-qa")
parser.add_argument("--restore-observation",action="store_true",help="Separate post-core observation of explicit scenery restoration")
args=parser.parse_args()
origin=args.base.rstrip("/")
artifact=Path(args.artifacts);artifact.mkdir(parents=True,exist_ok=True)
route=origin+"/simulations/crystal-palace/?route=bond&stop=4&graphics=fast&wedgeQA=1"
chrome=os.environ.get("CHROME_BIN") or shutil.which("google-chrome") or shutil.which("google-chrome-stable") or shutil.which("chromium")
if not chrome:
    raise RuntimeError("System Chrome is required for this production-browser gate.")
expect.set_options(timeout=180_000)
DESKTOP_VIEWPORT={"width":1100,"height":800}
context_recoveries=0
class PalaceContextLost(RuntimeError):
    pass
print("Native Palace explicit public Fast Bond route; desktop viewport",DESKTOP_VIEWPORT,
      "; separate narrow-screen continuation at 390×844. Balanced software rendering not claimed.",flush=True)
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

def check_context(state):
    if state["interrupted"] or state.get("losses",0)>0:
        raise PalaceContextLost("Actual Palace context loss on this document.")
    assert state.get("losses")==0,"Missing actual canvas context-loss telemetry"
    assert state["stageInert"] is False,"Healthy native route must not be inert"

def context_intact(page):
    state=page.evaluate("""()=>({losses:window.wedgePalaceContextLost,
      interrupted:document.querySelector('.palace-status')?.textContent.includes('graphics context was interrupted')===true,
      stageInert:document.querySelector('.palace-stage')?.inert===true})""")
    check_context(state)

def wait_ready(page,mode):
    result=page.wait_for_function("""mode=>{
      if(window.wedgePalaceContextLost>0||document.querySelector('.palace-status')?.textContent.includes('graphics context was interrupted'))return 'contextlost';
      const e=document.querySelector('[data-wedge-audit]');if(!e)return false;
      const q=JSON.parse(e.dataset.wedgeAudit);return q?.ready&&q.custody?.mode===mode?'ready':false;}""",arg=mode,timeout=180_000).json_value()
    if result=="contextlost":
        raise PalaceContextLost("Actual Palace WebGL context lost before route readiness.")
    q=audit(page)
    assert q["custody"]["modelSha256"]=="50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c"
    w=q["custody"]["placement"]["row"]; assert abs(w[0]+5.591771887626027)<1e-6 and abs(w[1]+6.320887005019801)<1e-6
    assert w[2:4]==[.34,.35] and abs(w[5]-w[6]-.53)<1e-7
    assert page.locator('iframe[data-instrument="08-02"]').count()==0
    assert q["pose"]["visible"] and not q["pose"]["readonly"],q["pose"]
    context_intact(page)
    return q

def audit(page):
    return page.locator("[data-wedge-audit]").evaluate("e=>JSON.parse(e.dataset.wedgeAudit)")
def stage(page): return page.locator(".palace-stage > canvas").first
def render_observation(page):
    return page.locator("[data-wedge-render]").evaluate("e=>JSON.parse(e.dataset.wedgeRender)")

def ready_native(value,mode):
    pose=value.get("pose") if isinstance(value,dict) else None
    custody=value.get("custody") if isinstance(value,dict) else None
    return isinstance(pose,dict) and isinstance(custody,dict) and value.get("ready") is True and \
        pose.get("visible") is True and pose.get("readonly") is False and custody.get("mode")==mode and \
        custody.get("modelSha256")=="50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c"

def positive_integer(value):
    return type(value) is int and value>0

def positive_dimensions(value):
    return isinstance(value,list) and len(value)==2 and all(positive_integer(n) for n in value)

def fast_render_matches(state,mode):
    r=state.get("render");q=state.get("audit")
    if not isinstance(r,dict) or not ready_native(q,mode) or not ready_native(r.get("native"),mode):
        return False
    assets=r.get("assets")
    return r.get("profile")=="fast" and r.get("scenery")=="deferred" and \
        isinstance(assets,list) and len(assets)==2 and set(assets)=={"palace","machines"} and \
        r.get("lightingLoaded") is False and all(positive_integer(r.get(k)) for k in ("calls","triangles","geometries","textures","nearbyDetail")) and \
        all(positive_dimensions(r.get(k)) and positive_dimensions(state.get(k)) and r[k]==state[k] for k in ("drawingBuffer","viewport")) and \
        q["custody"]==r["native"]["custody"]

def fast_evidence(page,label,mode):
    # Both current native readiness and the witness from the actual rendered
    # frame must describe the same visible, editable, exact donor/receipt.
    # A transient remount or a blank seat is never successful render evidence.
    deadline=time.monotonic()+180
    state=None;last=None
    while time.monotonic()<deadline:
        state=page.evaluate("""()=>{const root=document.querySelector('[data-wedge-render]'),c=document.querySelector('.palace-stage > canvas');
          return {render:root?JSON.parse(root.dataset.wedgeRender):null,
            audit:root?.dataset.wedgeAudit?JSON.parse(root.dataset.wedgeAudit):null,
            drawingBuffer:c?[c.width,c.height]:null,viewport:[window.innerWidth,window.innerHeight],losses:window.wedgePalaceContextLost,
            interrupted:document.querySelector('.palace-status')?.textContent.includes('graphics context was interrupted')===true,
            stageInert:document.querySelector('.palace-stage')?.inert===true};}""")
        check_context(state)
        render=state["render"] or {};current=state["audit"] or {};witness=render.get("native") or {}
        summary={"currentReady":current.get("ready"),"currentMode":(current.get("custody") or {}).get("mode"),
            "frameReady":witness.get("ready"),"frameMode":(witness.get("custody") or {}).get("mode"),
            "calls":render.get("calls"),"nearbyDetail":render.get("nearbyDetail"),
            "drawingBuffer":render.get("drawingBuffer"),"canvas":state.get("drawingBuffer"),
            "frameViewport":render.get("viewport"),"viewport":state.get("viewport")}
        if summary!=last:
            last=summary;print("ACTUAL FAST FRAME SAMPLE",label,json.dumps(summary),flush=True)
        if time.monotonic()<=deadline and fast_render_matches(state,mode):
            break
        if time.monotonic()<deadline:page.wait_for_timeout(250)
    else:
        raise AssertionError("Actual native Fast rendered witness timed out after 180s: "+json.dumps({"label":label,"mode":mode,"lastObserved":state},sort_keys=True))
    r={key:value for key,value in state["render"].items() if key!="native"}
    n=state["render"]["native"]["custody"]
    paths=page_requests[id(page)]
    assert set(r["assets"])=={"palace","machines"} and r["lightingLoaded"] is False,r
    assert r["geometries"]>0 and r["nearbyDetail"]>0,r
    assert any(p.endswith("/palace-detail.glb") for p in paths),paths
    assert any(p.endswith("/machines-grab.glb") for p in paths),paths
    assert any(p.endswith("/equipment-prototypes/08-02/current/native-rig.mjs") for p in paths),paths
    assert any(p=="/equipment-prototypes/08-02/" for p in paths),paths
    assert not any(p.endswith("/forest-detail.glb") or p.endswith("/hall-reflections.hdr") or "jungle-canopy." in p for p in paths),paths
    expect(page.locator(".palace-scenery")).to_be_visible()
    expect(page.locator(".palace-scenery")).to_contain_text("Load garden and reflections")
    context_intact(page)
    result={"render":r,"native":n,"renderedNativePose":state["render"]["native"]["pose"],
        "currentNativePose":state["audit"]["pose"],"requests":sorted(set(paths))}
    (artifact/f"fast-{label}.json").write_text(json.dumps(result,indent=2))
    print("FAST RENDER OBSERVATION",label,json.dumps(r),flush=True)
    return result

def point(page,key):
    page.wait_for_function("""key=>{const e=document.querySelector('[data-wedge-audit]');if(!e)return false;return !!JSON.parse(e.dataset.wedgeAudit)?.controls?.[key]}""",arg=key)
    pos=audit(page)["controls"][key]
    box=stage(page).bounding_box(); assert box
    context_intact(page)
    return box["x"]+pos[0]*box["width"],box["y"]+pos[1]*box["height"]
def physical(page,key,hold=0):
    x,y=point(page,key);page.mouse.move(x,y);page.mouse.down()
    if hold:page.wait_for_timeout(hold)
    context_intact(page)
    page.mouse.up()
    context_intact(page)
def phase(page,value):
    page.wait_for_function("""value=>{const e=document.querySelector('[data-wedge-audit]');return !!e&&JSON.parse(e.dataset.wedgeAudit)?.custody?.couponSession?.setup?.phase===value}""",arg=value)
    context_intact(page)
def revision(page,value):
    page.wait_for_function("""value=>{const e=document.querySelector('[data-wedge-audit]');return !!e&&JSON.parse(e.dataset.wedgeAudit)?.custody?.couponSession?.revision===value}""",arg=value)
    context_intact(page)
def pose_matches(p,key,phase_name,holding):
    # Exact prior JavaScript predicate: phase equality, an explicit null
    # (not absent) or the requested owner, and boolean true for readiness.
    return isinstance(p,dict) and p.get("phase")==phase_name and "holding" in p and p["holding"]==holding and p.get(key) is True

def pose(page,key,phase_name,holding=None):
    # Poll the actual scene's read-only DOM telemetry directly. Unlike an
    # injected RAF wait, this remains observable under slow software
    # rendering and reports the exact last sampled pose. No state/clock
    # is changed, the same strict witness and 180-second bound apply.
    expected={"key":key,"phase":phase_name,"holding":holding}
    deadline=time.monotonic()+180
    last=None;observed=None
    while time.monotonic()<deadline:
        state=page.evaluate("""()=>{const e=document.querySelector('[data-wedge-audit]');
          return {pose:e?JSON.parse(e.dataset.wedgeAudit)?.pose??null:null,losses:window.wedgePalaceContextLost,
            interrupted:document.querySelector('.palace-status')?.textContent.includes('graphics context was interrupted')===true,
            stageInert:document.querySelector('.palace-stage')?.inert===true};}""")
        check_context(state);p=state["pose"]
        observed=p
        changed=json.dumps(p,sort_keys=True)
        if changed!=last:
            last=changed
            print("ACTUAL POSE SAMPLE",json.dumps({"expected":expected,"observed":p}),flush=True)
        if time.monotonic()<=deadline and pose_matches(p,key,phase_name,holding):
            context_intact(page)
            return
        if time.monotonic()<deadline:page.wait_for_timeout(250)
    raise AssertionError("Actual pose witness timed out after 180s: "+json.dumps({"expected":expected,"lastObserved":observed},sort_keys=True))

def aim(page,index,phase_name):
    before=len(audit(page)["custody"]["couponSession"]["events"])
    panel(page,["Align first coupon pad" if index==0 else "Align second coupon pad"])
    page.wait_for_function("""a=>{const e=document.querySelector('[data-wedge-audit]');if(!e)return false;
      const q=JSON.parse(e.dataset.wedgeAudit)?.custody?.couponSession;
      return q?.setup?.phase===a.phase&&q.events.slice(a.before).some(v=>v.action==='aim'&&v.payload?.index===a.index&&v.ok===true);}""",
      arg={"index":index,"before":before,"phase":phase_name},timeout=180_000)
    pose(page,"cycleReady",phase_name)

def actual_release(page,search,after,value):
    x,y=point(page,"semi");page.mouse.move(x,y);page.mouse.down()
    phase(page,search)
    pose(page,"releaseReady",search,"mouse")
    page.mouse.up()
    phase(page,after);revision(page,value)

def initial_route(page,mode):
    global context_recoveries
    page.goto(route,wait_until="domcontentloaded")
    try:
        return wait_ready(page,mode)
    except PalaceContextLost:
        # Only the observed startup graphics failure may have one explicit
        # recovery, before any physical pointer or setup command. No silent
        # retry of a failed contact, readiness timeout, or later lost context.
        if context_recoveries:
            raise
        context_recoveries+=1
        dump_failure(page,"startup-context-loss")
        lock=page.evaluate("""()=>{const s=document.querySelector('.palace-stage'),p=document.querySelector('.palace-status');return {inert:s?.inert===true,statusOutside:s&&p?!s.contains(p):false};}""")
        assert lock["inert"] and lock["statusOutside"],lock
        print("Observed startup context loss; one reported reload of the same full route from clean state.",flush=True)
        saved=page.evaluate("JSON.parse(localStorage.getItem('bts.instrument.08-02.session.v2')||'null')")
        assert saved is None or (saved["revision"]==0 and not saved["events"])
        if mode=="phase-dry":
            current=page.evaluate("JSON.parse(localStorage.getItem('palace.foundry.1')).assembly")
            assert current["serial"]==parent["serial"] and current["rev"]==parent["rev"] and current["bonds"]==parent["bonds"]
        page.reload(wait_until="domcontentloaded")
        return wait_ready(page,mode)

def panel(page,actions):
    context_intact(page)
    page.locator('.culture-strip [data-route="controls"]').click()
    for name in actions:page.get_by_role("button",name=name,exact=True).click()
    page.get_by_role("button",name="Close instrument controls",exact=True).click()
    context_intact(page)
def save(page,mode):
    with page.expect_download(timeout=180_000) as event:
        page.locator('.culture-strip [data-route="wedgeExport"]').click()
    data=json.loads(event.value.path().read_text())
    assert data["schema"]=="bts.palace-native-wedge-custody.v1" and data["mode"]==mode
    (artifact/f"{mode}-custody.json").write_text(json.dumps(data,indent=2))
    context_intact(page)
    return data

# Keep failures observable even when the first readiness gate throws before
# any success screenshot or final page-error assertion can execute.
diagnostic_events=[]
page_requests={}
def watch(page):
    page_requests[id(page)]=[]
    page.on("request",lambda req:page_requests[id(page)].append(urlsplit(req.url).path))
    page.add_init_script("""window.wedgePalaceContextLost=0;
      window.addEventListener('webglcontextlost',e=>{if(e.target.matches?.('.palace-stage > canvas'))window.wedgePalaceContextLost++;},true);""")
    page.on("pageerror",lambda err:diagnostic_events.append({"kind":"pageerror","message":str(err)}))
    page.on("console",lambda msg:diagnostic_events.append({"kind":"console","level":msg.type,"message":msg.text}))
    page.on("requestfailed",lambda req:diagnostic_events.append({"kind":"requestfailed","url":req.url,"message":str(req.failure)}))
    page.on("response",lambda res:diagnostic_events.append({"kind":"http","url":res.url,"status":res.status}) if res.status>=400 else None)

def dump_failure(page,label="failure"):
    import traceback
    evidence={"events":diagnostic_events,"exception":traceback.format_exc(),
        "requests":sorted(set(page_requests.get(id(page),[])))}
    # Write basic failures first, even if the renderer is too sick to report
    # state or produce a screenshot after the readiness timeout.
    (artifact/f"{label}-state.json").write_text(json.dumps(evidence,indent=2))
    print("NATIVE PALACE FAILURE EVENTS",json.dumps(evidence["events"][-100:],indent=2),flush=True)
    if page is not None and not page.is_closed():
        try:
            evidence["page"]=page.evaluate("""()=>{const node=s=>document.querySelector(s);
              const state=s=>{const e=node(s);if(!e)return null;const r=e.getBoundingClientRect();
                return {hidden:e.hidden,visible:!!r.width&&!!r.height&&getComputedStyle(e).visibility!=='hidden',
                  className:e.className,text:e.innerText?.slice(0,5000)};};
              const c=node('.palace-stage > canvas');
              return {url:location.href,ready:document.readyState,documentHidden:document.hidden,title:document.title,
                contextLosses:window.wedgePalaceContextLost??null,stageInert:node('.palace-stage')?.inert??null,
                statusOutsideStage:node('.palace-stage')&&node('.palace-status')?!node('.palace-stage').contains(node('.palace-status')):null,
                audit:node('[data-wedge-audit]')?.dataset.wedgeAudit??null,
                render:node('[data-wedge-render]')?.dataset.wedgeRender??null,status:state('.palace-status'),
                shared:state('[data-world-status]'),loading:state('.palace-loading'),route:state('.culture-strip'),
                routeTitle:state('.culture-strip b'),routeSubtitle:state('.culture-strip span'),
                construction:state('.palace-construction-enter'),target:node('.palace-target select')?.value,
                stage:state('.palace-stage'),canvas:c?{width:c.width,height:c.height,clientWidth:c.clientWidth,clientHeight:c.clientHeight}:null};}""")
        except Exception as err:
            evidence["pageDiagnosticError"]=str(err)
        try:
            (artifact/f"{label}.html").write_text(page.content())
        except Exception as err:
            evidence["domCaptureError"]=str(err)
        try:
            page.screenshot(path=str(artifact/f"{label}.png"),timeout=20_000)
        except Exception as err:
            evidence["screenshotError"]=str(err)
    (artifact/f"{label}-state.json").write_text(json.dumps(evidence,indent=2))
    print("NATIVE PALACE FAILURE STATE",json.dumps(evidence,indent=2),flush=True)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=chrome,headless=os.environ.get("BTS_HEADFUL")!="1",
        args=["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
    page=None
    try:
        if args.restore_observation:
            # Separate fresh context, no coupon/Phase III mutations. This
            # observation runs only after the required core gate has saved
            # its evidence. Actual software graphics interruption is an
            # explicit non-verification, never an inferred restored garden.
            observation=browser.new_context(viewport=DESKTOP_VIEWPORT,reduced_motion="reduce")
            page=observation.new_page();watch(page);page.set_default_timeout(180_000)
            initial_route(page,"coupon")
            fast_evidence(page,"before-restoration","coupon")
            page.locator(".palace-scenery").click()
            state=page.wait_for_function("""()=>{const r=document.querySelector('[data-wedge-render]')?.dataset.wedgeRender;
              if(window.wedgePalaceContextLost>0||document.querySelector('.palace-status')?.textContent.includes('graphics context was interrupted'))return 'contextlost';
              if(!r)return false;const q=JSON.parse(r);
              if(q.scenery==='failed')return 'failed';
              return q.scenery==='loaded'&&q.assets.includes('forest')&&q.lightingLoaded?'restored':false;}""",timeout=180_000).json_value()
            paths=page_requests[id(page)]
            status={"outcome":state,"verified":False,"requests":sorted(set(paths)),
                "hdrRequested":any(p.endswith("/hall-reflections.hdr") for p in paths),
                "forestRequested":any(p.endswith("/forest-detail.glb") for p in paths),
                "lastRender":page.locator("[data-wedge-render]").evaluate("e=>JSON.parse(e.dataset.wedgeRender)") if page.locator("[data-wedge-render]").count() else None}
            (artifact/"restoration-status.json").write_text(json.dumps(status,indent=2))
            print("SEPARATE SCENERY RESTORATION OBSERVATION",json.dumps(status),flush=True)
            if state!="restored":
                raise RuntimeError("Full scenery restoration not verified: "+state)
            assert status["hdrRequested"] and status["forestRequested"],status
            context_intact(page)
            page.screenshot(path=str(artifact/"explicit-restoration.png"))
            context_intact(page)
            status["verified"]=True
            (artifact/"restoration-status.json").write_text(json.dumps(status,indent=2))
            observation.close();browser.close()
        else:
            desktop=browser.new_context(viewport=DESKTOP_VIEWPORT,reduced_motion="reduce",accept_downloads=True)
            page=desktop.new_page();watch(page);page.set_default_timeout(180_000)
            errors=[];page.on("pageerror",lambda err:errors.append(str(err)))
            page.add_init_script("""window.addEventListener('pointerdown', e=>{if(e.isTrusted&&e.target.matches('.palace-stage > canvas')){window.wedgePointerId=e.pointerId;window.wedgeLostCapture=false;}},true);
            window.addEventListener('lostpointercapture', e=>{if(e.isTrusted&&e.target.matches('.palace-stage > canvas')&&e.pointerId===window.wedgePointerId)window.wedgeLostCapture=true;},true);""")
            initial_route(page,"coupon");stage(page).scroll_into_view_if_needed()
            point(page,"power")
            page.evaluate("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))")
            page.screenshot(path=str(artifact/"metric-seat.png"))
            fast_evidence(page,"desktop-entry","coupon")
            physical(page,"power")
            page.wait_for_function("""()=>JSON.parse(document.querySelector('[data-wedge-audit]').dataset.wedgeAudit)?.custody?.couponSession?.setup?.power===true""")
            panel(page,["Seat inert coupon"])
            pose(page,"headReady","reset")
            aim(page,0,"reset")
            # Actual trusted pointer capture is interrupted, not an artificial
            # positive release. The geometry must remain at revision zero.
            x,y=point(page,"semi");page.mouse.move(x,y);page.mouse.down();phase(page,"search1")
            page.wait_for_function("""()=>{const c=document.querySelector('.palace-stage > canvas');return c?.hasPointerCapture(window.wedgePointerId)}""")
            page.evaluate("""()=>document.querySelector('.palace-stage > canvas').releasePointerCapture(window.wedgePointerId)""")
            page.mouse.move(x+1,y+1);page.wait_for_function("()=>window.wedgeLostCapture===true")
            phase(page,"reset");page.mouse.up();revision(page,0)
            pose(page,"headReady","reset")
            aim(page,0,"reset")
            actual_release(page,"search1","loop",0)
            pose(page,"headReady","loop")
            # The real route controls receive DOM focus to align the second pad.
            # Preserve its released mouse owner, verify this accepted aim, and
            # wait for the real search2 mechanism while the actual pointer is held.
            aim(page,1,"loop")
            assert audit(page)["pose"]["cycleOwner"]=="mouse"
            actual_release(page,"search2","reset",1)
            data=save(page,"coupon");assert data["isolatedFromPhaseIII"] and len(data["couponSession"]["operations"])==1
            page.screenshot(path=str(artifact/"inert-coupon-accepted.png"))
            page.locator('.culture-strip [data-route="next"]').click()
            page.wait_for_function("()=>new URL(location.href).searchParams.get('stop')==='5'")
            page.wait_for_function("""()=>{const e=document.querySelector('[data-wedge-audit]');return !e||JSON.parse(e.dataset.wedgeAudit)===null}""")
            page.locator('.culture-strip [data-route="back"]').click();wait_ready(page,"coupon");revision(page,1)
            context_intact(page)
            page.reload(wait_until="domcontentloaded");wait_ready(page,"coupon");revision(page,1)
            fast_evidence(page,"desktop-reload","coupon")
            assert not errors,errors
            context_intact(page)
            desktop.close()

            dry=browser.new_context(viewport=DESKTOP_VIEWPORT,reduced_motion="reduce",accept_downloads=True)
            dry.add_init_script(script="if(location.origin==="+json.dumps(origin)+"&&!localStorage.getItem('palace.foundry.1'))localStorage.setItem('palace.foundry.1',"+json.dumps(seed)+");")
            page=dry.new_page();watch(page);page.set_default_timeout(180_000);errors=[];page.on("pageerror",lambda err:errors.append(str(err)))
            q=initial_route(page,"phase-dry")
            assert q["custody"]["dryWitness"]["parent"]["serial"]==parent["serial"]
            assert q["custody"]["dryWitness"]["parent"]["revision"]==parent["rev"]
            stage(page).scroll_into_view_if_needed()
            fast_evidence(page,"dry-entry","phase-dry")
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
            fast_evidence(page,"narrow","phase-dry")
            page.screenshot(path=str(artifact/"metric-narrow.png"))
            assert not errors,errors
            context_intact(page)
            dry.close();browser.close()
    except Exception as err:
        if args.restore_observation:
            path=artifact/"restoration-status.json"
            status=json.loads(path.read_text()) if path.exists() else {"outcome":"not-verified"}
            if status.get("outcome")=="restored":
                status["outcome"]="restoration-observed-but-not-verified-stable"
            status.update({"verified":False,"error":str(err),
                "requests":sorted(set(page_requests.get(id(page),[])))})
            path.write_text(json.dumps(status,indent=2))
        dump_failure(page)
        raise

if not args.restore_observation:
    (artifact/"run-summary.json").write_text(json.dumps({"profile":"public Fast Bond & seal; balanced software explicitly unverified",
        "desktopViewport":DESKTOP_VIEWPORT,"narrowViewport":{"width":390,"height":844},
        "reportedStartupContextRecoveries":context_recoveries,"headful":os.environ.get("BTS_HEADFUL")=="1"},indent=2))
    print("Production Palace native 08-02 Fast route physical ray, custody, dry refusal, route travel, reload and isolated comparator passed (desktop/narrow); reported startup context recoveries:",context_recoveries)
else:
    print("Separate actual explicit scenery restoration verified in this software-rendered context.")
