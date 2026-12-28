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
parser.add_argument("--installed-owner",action="store_true",help="Run the full existing gate on the explicit installed owner Bond 4 route instead of the temporary route")
args=parser.parse_args()
origin=args.base.rstrip("/")
artifact=Path(args.artifacts);artifact.mkdir(parents=True,exist_ok=True)
route=origin+"/simulations/crystal-palace/?route=bond&stop=4&graphics=fast&wedgeQA=1"
if args.installed_owner:route+="&wedgePlacement=installed"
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
    if state.get("actualContextLost") is True or state["interrupted"] or state.get("losses",0)>0:
        raise PalaceContextLost("Actual Palace context loss on this document.")
    assert state.get("losses")==0,"Missing actual canvas context-loss telemetry"
    assert state["stageInert"] is False,"Healthy native route must not be inert"

def context_intact(page):
    state=page.evaluate("""()=>{const c=document.querySelector('.palace-stage > canvas'),gl=c?.getContext('webgl2');
      return {losses:window.wedgePalaceContextLost,actualContextLost:gl?.isContextLost()===true,
      interrupted:document.querySelector('.palace-status')?.textContent.includes('graphics context was interrupted')===true,
      stageInert:document.querySelector('.palace-stage')?.inert===true};}""")
    check_context(state)

def wait_ready(page,mode,installed=None):
    result=page.wait_for_function("""mode=>{
      if(window.wedgePalaceContextLost>0||document.querySelector('.palace-status')?.textContent.includes('graphics context was interrupted'))return 'contextlost';
      const e=document.querySelector('[data-wedge-audit]');if(!e)return false;
      const q=JSON.parse(e.dataset.wedgeAudit);return q?.ready&&q.custody?.mode===mode?'ready':false;}""",arg=mode,timeout=180_000).json_value()
    if result=="contextlost":
        raise PalaceContextLost("Actual Palace WebGL context lost before route readiness.")
    return validate_ready(page,audit(page),installed)

def validate_ready(page,q,installed=None):
    # The explicit placement barrier can supply its already verified current
    # sample; every existing placement, source and context assertion still
    # executes, without a second readiness wait or stale DOM reread.
    assert q["custody"]["modelSha256"]=="50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c"
    w=q["custody"]["placement"]["row"]
    installed=args.installed_owner if installed is None else installed
    if installed:
        assert q["custody"]["placement"]["mode"]=="installed-owner" and q["custody"]["placement"]["tableId"]=="custom:25"
        assert abs(w[0]-9.26)<1e-6 and abs(w[1]-2.0217)<1e-6 and abs(w[4]+.11921)<1e-6
        expect(page.locator(".culture-strip b")).to_contain_text("INSTALLED owner 4523D")
    else:
        assert abs(w[0]+5.591771887626027)<1e-6 and abs(w[1]+6.320887005019801)<1e-6
        assert q["custody"]["placement"].get("mode") is None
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

def fast_render_matches(state,mode,expected_installed=None):
    r=state.get("render");q=state.get("audit")
    require_installed=args.installed_owner if expected_installed is None else expected_installed
    if not isinstance(r,dict) or not ready_native(q,mode) or not ready_native(r.get("native"),mode):
        return False
    assets=r.get("assets")
    return r.get("profile")=="fast" and r.get("scenery")=="deferred" and \
        isinstance(assets,list) and len(assets)==2 and set(assets)=={"palace","machines"} and \
        r.get("lightingLoaded") is False and all(positive_integer(r.get(k)) for k in ("calls","triangles","geometries","textures","nearbyDetail")) and \
        all(positive_dimensions(r.get(k)) and positive_dimensions(state.get(k)) and r[k]==state[k] for k in ("drawingBuffer","viewport")) and \
        q["custody"]==r["native"]["custody"] and (not require_installed or q["custody"].get("placement",{}).get("mode")=="installed-owner")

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
            actualContextLost:!!root?.dataset.wedgeAudit&&c?.getContext('webgl2')?.isContextLost()===true,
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
        "currentNativePose":state["audit"]["pose"],
        "renderedTagView":state["render"]["native"].get("sourceTagView"),"currentTagView":state["audit"].get("sourceTagView"),
        "requests":sorted(set(paths))}
    (artifact/f"fast-{label}.json").write_text(json.dumps(result,indent=2))
    print("FAST RENDER OBSERVATION",label,json.dumps(r),flush=True)
    return result

def object_or_empty(v):
    return v if isinstance(v,dict) else {}

def expected_placement(custody,installed):
    p=object_or_empty(custody.get("placement"))
    row=p.get("row")
    # The actual certified rows in both prior rendered artifacts. Keep the
    # existing micrometre-level positional/rotary float tolerance; match the
    # full seven-value row and exact extent, while current/render equality
    # below requires literally the same custody/row from the actual frame.
    expected=([9.26,2.0217,.34,.35,-.11921,1.43,.9] if installed else
              [-5.591771887626027,-6.320887005019802,.34,.35,.71157,1.43,.9])
    return p.get("kind")=="native-phase-iii" and p.get("mode")==("installed-owner" if installed else None) and \
        p.get("tableId")==("custom:25" if installed else None) and isinstance(row,list) and len(row)==7 and \
        all(type(v) in (float,int) and abs(v-e)<1e-6 for v,e in zip(row,expected)) and row[2:4]==[.34,.35] and abs(row[5]-row[6]-.53)<1e-7

def placement_sample(page,capture=False):
    # A single browser task observes the route choice, actual graphics
    # context, current native audit, last rendered frame and exact raw
    # instrument envelope. Never call application controls or synthesize
    # a new claim in this read-only witness.
    return page.evaluate("""a=>{const root=document.querySelector('[data-wedge-render]'),c=document.querySelector('.palace-stage > canvas'),
      title=document.querySelector('.culture-strip b'),button=document.querySelector('.culture-strip [data-route="wedgePlacement"]'),
      u=new URL(location.href),gl=c?.getContext('webgl2'),rect=button?.getBoundingClientRect();
      if(a.capture)window.wedgePlacementQARenderer={canvas:c,context:gl};
      const original=window.wedgePlacementQARenderer;
      return {sameCanvas:!!c&&c===original?.canvas,sameContext:!!gl&&gl===original?.context,render:root?.dataset.wedgeRender?JSON.parse(root.dataset.wedgeRender):null,
        audit:root?.dataset.wedgeAudit?JSON.parse(root.dataset.wedgeAudit):null,
        drawingBuffer:c?[c.width,c.height]:null,viewport:[window.innerWidth,window.innerHeight],
        losses:window.wedgePalaceContextLost,actualContextLost:gl?gl.isContextLost():null,
        interrupted:document.querySelector('.palace-status')?.textContent.includes('graphics context was interrupted')===true,
        stageInert:document.querySelector('.palace-stage')?.inert===true,documentHidden:document.hidden,
        route:u.searchParams.get('route'),stop:u.searchParams.get('stop'),placementParam:u.searchParams.get('wedgePlacement'),
        title:title?.textContent??null,placementButton:button?.textContent??null,
        placementButtonVisible:!!button&&!button.hidden&&!!rect?.width&&!!rect?.height,
        iframeCount:document.querySelectorAll('iframe[data-instrument="08-02"]').length,
        raw:localStorage.getItem(a.key)};}""",arg={"key":PROGRAM_STORAGE_KEY,"capture":capture})

def placement_source_matches(q,installed,accepted):
    # The internal owner token is not serialised. The opt-in projected audit
    # exists only for the live operating handle and nearest actual control
    # rays. Observe that physical claim/source plus its exact typed receipt,
    # rather than manufacture a token or rely on a screenshot.
    c=q["custody"];p=q["pose"];program=object_or_empty(c.get("program"))
    memory=object_or_empty(program.get("memory"));screen=object_or_empty(program.get("screen"))
    slots=accepted["programBank"].get("slots")
    if not isinstance(slots,list):return False
    slot=next((v for v in slots if isinstance(v,dict) and v.get("slot")==memory.get("slot")),None)
    tag=object_or_empty(object_or_empty(p.get("visualSource")).get("identityPrint"))
    ray=object_or_empty(object_or_empty(q.get("worldRays")).get("power"))
    control=object_or_empty(q.get("controls")).get("power")
    def vector(v,n):
        return isinstance(v,list) and len(v)==n and all(type(x) in (int,float) and abs(x)<1e6 for x in v)
    return expected_placement(c,installed) and c.get("schema")=="bts.palace-native-wedge-custody.v1" and \
        c.get("stationId")=="08-02" and c.get("stationKey")=="palace.bench.v1.08-02" and c.get("isolatedFromPhaseIII") is True and \
        c.get("couponSession")==accepted.get("activeRun") and program.get("status")=="editor" and program.get("available") is True and \
        memory.get("revision")==accepted["programBank"].get("revision") and memory.get("count")==len(slots) and \
        slot is not None and memory.get("slot")==screen.get("slot") and memory.get("slotRevision")==slot.get("revision") and screen.get("dialog","missing") is None and \
        p.get("phase")=="reset" and p.get("holding","missing") is None and p.get("cycleOwner","missing") is None and p.get("headReady") is True and p.get("stageReady") is True and \
        tag.get("attachedToOriginal") is True and tag.get("sourceName")=="Enclosure • Muted porcelain enamel" and \
        ray.get("surface")=="Power_Rocker" and vector(ray.get("origin"),3) and vector(ray.get("direction"),3) and vector(control,2) and \
        all(0<=v<=1 for v in control) and (ray["origin"][0]-c["placement"]["row"][0])**2+(ray["origin"][2]-c["placement"]["row"][1])**2<9

def placement_switch_matches(state,mode,installed,expected_raw):
    if not isinstance(state,dict) or state.get("raw")!=expected_raw or state.get("losses")!=0 or state.get("actualContextLost") is not False or \
        state.get("interrupted") is not False or state.get("stageInert") is not False or state.get("documentHidden") is not False or \
        state.get("sameCanvas") is not True or state.get("sameContext") is not True:
        return False
    if state.get("route")!="bond" or state.get("stop")!="4" or state.get("placementParam")!=("installed" if installed else None) or \
        state.get("placementButtonVisible") is not True or state.get("iframeCount")!=0 or \
        state.get("placementButton")!=("Explicit temporary metric visit" if installed else "Installed owner visit") or \
        ("INSTALLED owner 4523D / custom:25" if installed else "metric 4523D / temporary visit") not in (state.get("title") or ""):
        return False
    try:
        accepted=json.loads(expected_raw)
    except (TypeError,ValueError):
        return False
    if not isinstance(accepted,dict) or accepted.get("schema")!="bts.ks4523d.station.v1" or not isinstance(accepted.get("activeRun"),dict) or not isinstance(accepted.get("programBank"),dict):
        return False
    if not fast_render_matches(state,mode,expected_installed=installed):
        return False
    current=state["audit"];frame=state["render"]["native"]
    return placement_source_matches(current,installed,accepted) and placement_source_matches(frame,installed,accepted)

def check_switch_context(state):
    check_context(state)
    assert state.get("actualContextLost") is False and state.get("sameCanvas") is True and state.get("sameContext") is True,"Original live renderer no longer available"
    assert state.get("route")=="bond" and state.get("stop")=="4","The actual Bond 4 route changed during placement switch"

def wait_placement_switch(page,mode,installed,expected_raw,before,label):
    # The previous ready coupon may remain in both throttled QA attributes
    # after the real route command. Require the *new* current and rendered
    # placement (not solely coupon mode) in the original 180-second budget.
    # No retries, reloads, or screenshot-based acceptance.
    deadline=time.monotonic()+180
    proof={"expectedInstalled":installed,"before":before,"first":None,"last":None,"matched":None,"samples":0,"unmatched":0,"verified":False}
    out=artifact/f"placement-switch-{label}.json"
    last_summary=None
    try:
        check_switch_context(before)
        assert before["raw"]==expected_raw,"Station bytes changed before placement switch"
        assert placement_switch_matches(before,mode,not installed,expected_raw),"Prior actual rendered placement was not the opposite certified visit"
        while time.monotonic()<deadline:
            state=placement_sample(page)
            proof["samples"]+=1
            if proof["first"] is None:proof["first"]=state
            proof["last"]=state
            current=object_or_empty(state.get("audit"));frame=object_or_empty(object_or_empty(state.get("render")).get("native"))
            summary={"param":state.get("placementParam"),"title":state.get("title"),
                     "currentPlacement":object_or_empty(current.get("custody")).get("placement"),
                     "renderedPlacement":object_or_empty(frame.get("custody")).get("placement"),
                     "currentReady":current.get("ready"),"frameReady":frame.get("ready"),
                     "rawExact":state.get("raw")==expected_raw}
            if summary!=last_summary:
                print("ACTUAL PLACEMENT SWITCH SAMPLE",label,json.dumps(summary),flush=True);last_summary=summary
            check_switch_context(state)
            assert state["raw"]==expected_raw,"Station bytes changed while waiting for placement switch"
            if time.monotonic()<=deadline and placement_switch_matches(state,mode,installed,expected_raw):
                proof["matched"]=state
                q=validate_ready(page,state["audit"],installed)
                proof["verified"]=True
                return q
            proof["unmatched"]+=1
            if time.monotonic()<deadline:page.wait_for_timeout(250)
        raise AssertionError("Actual current and rendered placement switch not verified within 180s: "+label+" "+json.dumps(last_summary))
    finally:
        out.write_text(json.dumps(proof,indent=2))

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

def coupon(page):
    return audit(page)["custody"]["couponSession"]

def physical_drag_coords(page,start_key,target_key):
    page.wait_for_function("""a=>{const e=document.querySelector('[data-wedge-audit]');if(!e)return false;
      const q=JSON.parse(e.dataset.wedgeAudit);return !!q?.controls?.[a.start]&&!!q?.dragTargets?.[a.target];}""",
      arg={"start":start_key,"target":target_key},timeout=180_000)
    q=audit(page);box=stage(page).bounding_box();assert box
    def xy(point):
        return box["x"]+point[0]*box["width"],box["y"]+point[1]*box["height"]
    context_intact(page)
    return xy(q["controls"][start_key]),xy(q["dragTargets"][target_key])

def begin_actual_drag(page,start_key,target_key):
    start,target=physical_drag_coords(page,start_key,target_key)
    page.mouse.move(*start);page.mouse.down()
    pose(page,"headReady","reset","mouse")
    page.mouse.move(*target)
    return target

def gross_browser_exhibit(page):
    # The 15 mm nominal horizontal target is intentionally bigger than the
    # exact local 5 mm test to account for a desktop pixel's angular step.
    # Record the actual commanded offset; no screen-pixel OEM accuracy claim.
    before=len(coupon(page)["events"])
    target=begin_actual_drag(page,"gross","grossPlus15")
    page.wait_for_function("""n=>{const q=JSON.parse(document.querySelector('[data-wedge-audit]').dataset.wedgeAudit)?.custody?.couponSession;
      return q?.events.slice(n).some(e=>e.action==='grossJog'&&e.ok)&&Math.abs(q.setup.grossOffset[0]-15000)<=2200&&Math.abs(q.setup.grossOffset[1])<=1700;}""",
      arg=before,timeout=180_000)
    moved=coupon(page)["setup"]["grossOffset"]
    assert coupon(page)["setup"]["offset"]==[0,0],coupon(page)["setup"]
    # Actually lose native pointer capture while the coarse drag is still
    # reserved. Its already-durable accepted coarse displacement is retained.
    page.wait_for_function("""()=>document.querySelector('.palace-stage > canvas')?.hasPointerCapture(window.wedgePointerId)""")
    page.evaluate("""()=>document.querySelector('.palace-stage > canvas').releasePointerCapture(window.wedgePointerId)""")
    page.mouse.move(target[0]+1,target[1]+1)
    page.wait_for_function("()=>window.wedgeLostCapture===true")
    page.mouse.up();pose(page,"stageReady","reset")
    assert coupon(page)["setup"]["grossOffset"]==moved and coupon(page)["revision"]==0
    before=len(coupon(page)["events"])
    blocked_target=begin_actual_drag(page,"gross","grossSweepProbe35x21")
    page.wait_for_function("""n=>JSON.parse(document.querySelector('[data-wedge-audit]').dataset.wedgeAudit)?.custody?.couponSession?.events.slice(n)
      .some(e=>e.action==='grossJog'&&!e.ok&&e.notice.includes('captive table screw'))""",arg=before,timeout=180_000)
    blocked_events=len(coupon(page)["events"])
    # The same blocked demand remains physically held across at least two
    # fresh 300ms scene telemetry samples, not two RAF from one cached value.
    # MutationObserver receives the actual QA attribute update even when its
    # deliberately deduplicated serialized state remains byte-identical.
    page.evaluate("""()=>{const root=document.querySelector('[data-wedge-audit]');
      window.wedgeFreshAuditCount=0;window.wedgeFreshAuditObserver?.disconnect();
      window.wedgeFreshAuditObserver=new MutationObserver(records=>{
        window.wedgeFreshAuditCount+=records.filter(r=>r.attributeName==='data-wedge-audit').length;});
      window.wedgeFreshAuditObserver.observe(root,{attributes:true,attributeFilter:['data-wedge-audit']});}""")
    try:
        page.wait_for_function("""()=>{const c=document.querySelector('.palace-stage > canvas'),e=document.querySelector('[data-wedge-audit]');
          return window.wedgeFreshAuditCount>=2&&c?.hasPointerCapture(window.wedgePointerId)&&
            !!e&&JSON.parse(e.dataset.wedgeAudit)?.pose?.holding==='mouse';}""",polling=250,timeout=180_000)
    finally:
        page.evaluate("()=>window.wedgeFreshAuditObserver?.disconnect()")
    context_intact(page)
    assert len(coupon(page)["events"])==blocked_events and coupon(page)["setup"]["grossOffset"]==moved
    page.mouse.up();pose(page,"stageReady","reset")
    before=len(coupon(page)["events"])
    begin_actual_drag(page,"collar","collarPlus35")
    page.wait_for_function("""n=>{const q=JSON.parse(document.querySelector('[data-wedge-audit]').dataset.wedgeAudit)?.custody?.couponSession;
      return q?.events.slice(n).some(e=>e.action==='rotate'&&e.ok)&&Math.abs(q.setup.turnDeg-125)<=4;}""",arg=before,timeout=180_000)
    page.mouse.up();pose(page,"stageReady","reset")
    parked=save(page,"coupon");assert parked["couponSession"]["setup"]["grossOffset"]==moved
    assert parked["couponSession"]["setup"]["offset"]==[0,0] and parked["couponSession"]["revision"]==0
    (artifact/"gross-nonneutral-before-reload.json").write_text(json.dumps(parked,indent=2))
    context_intact(page);page.reload(wait_until="domcontentloaded");wait_ready(page,"coupon")
    fast_evidence(page,"gross-nonneutral-reload","coupon")
    pose(page,"stageReady","reset")
    restored=coupon(page)
    assert restored["setup"]==parked["couponSession"]["setup"],restored
    assert restored["sampleId"]==parked["couponSession"]["sampleId"] and restored["events"]==parked["couponSession"]["events"]
    (artifact/"gross-nonneutral-after-reload.json").write_text(json.dumps(restored,indent=2))
    # Return to the exact neutral registration through the same typed
    # coarse-home and rotary controls before aiming a bond. No snap or
    # direct assignment of a live motion, and the normal bond gate follows.
    panel(page,["Home coarse holder (if clear)"]);pose(page,"stageReady","reset")
    assert coupon(page)["setup"]["grossOffset"]==[0,0]
    panel(page,["Rotate coupon to 90°"]);pose(page,"stageReady","reset")
    assert coupon(page)["setup"]["turnDeg"]==90 and audit(page)["pose"]["neutralHolder"]
    context_intact(page)


def optical_coords(page,key):
    destination=key+"Plus4"
    page.wait_for_function("""a=>{const e=document.querySelector('[data-wedge-audit]');if(!e)return false;
      const q=JSON.parse(e.dataset.wedgeAudit);return q?.pose?.accessoryReady&&!!q.controls?.[a.key]&&!!q.opticalDragTargets?.[a.destination];}""",
      arg={"key":key,"destination":destination},polling=250,timeout=180_000)
    q=audit(page);box=stage(page).bounding_box();assert box
    def xy(p):return box["x"]+p[0]*box["width"],box["y"]+p[1]*box["height"]
    context_intact(page)
    return xy(q["controls"][key]),xy(q["opticalDragTargets"][destination])

def begin_optical_drag(page,key):
    start,target=optical_coords(page,key)
    page.mouse.move(*start);page.mouse.down()
    pose(page,"accessoryReady","reset","mouse")
    page.wait_for_function("()=>document.querySelector('.palace-stage > canvas')?.hasPointerCapture(window.wedgePointerId)",polling=250)
    page.mouse.move(*target)
    return target

def verify_rendered_optics(page):
    # Read actual source-node transforms sampled by the scene, not solely
    # desired reducer settings. These are authored model ticks.
    q=audit(page);settings=q["custody"]["accessories"]["settings"];r=q["pose"]["renderedAccessories"]
    assert abs(r["focusCarriageMm"]-settings["focusTick"]*.5)<.002,r
    assert all(abs(r["knobTurnDeg"][k]-abs(settings["focusTick"])*15)<.05 for k in ("focusLeft","focusRight")),r
    assert all(abs(r["knobTurnDeg"][k]-settings["zoomTick"]*13.5)<.05 for k in ("zoomLeft","zoomRight")),r
    assert abs(r["pitchDeg"]-settings["pitchDeg"])<.01 and abs(r["yawDeg"]-settings["yawDeg"])<.01,r
    return r

def wait_tool_state(page,protected):
    page.wait_for_function("""want=>{const q=JSON.parse(document.querySelector('[data-wedge-audit]').dataset.wedgeAudit),p=q?.pose,r=p?.renderedAccessories;
      return p?.holding===null&&p.accessoryReady&&p.toolProtected===want&&q.custody.accessories.toolProtected===want&&
        !!r&&Math.abs(r.lifterLeverTurnDeg-(want?12:0))<.06&&
        (want?Math.abs(r.headHeightMm-15)<.02:Math.abs(r.headHeightMm-6.6)<.02);}""",arg=protected,polling=250,timeout=180_000)
    context_intact(page)
    return verify_rendered_optics(page)

# One strict matcher for the actual optical telemetry. A dry observation
# requires an explicit null journal index; a coupon observation must point to
# an accepted scopeSet event after the caller's captured event count.
OPTICAL_SETTING_MATCHER = """(q,a)=>{
  const c=q?.custody,p=q?.pose;
  const value=c?.accessories?.settings?.[a.field],integerTick=Number.isInteger(value);
  const delta=integerTick&&Number.isInteger(a.start)?value-a.start:null;
  const eventMatch=a.mode==='coupon'&&Number.isInteger(a.before)&&a.before>=0&&
    Array.isArray(c?.couponSession?.events)&&c.couponSession.events.slice(a.before).some(e=>
      e.action==='scopeSet'&&e.ok===true&&e.payload?.field===a.field&&e.payload?.value===value);
  const dryGate=a.mode==='phase-dry'&&a.before===null;
  const matches=p?.holding==='mouse'&&c?.mode===a.mode&&integerTick&&delta!==null&&delta>=2&&delta<=6&&
    (dryGate||eventMatch);
  return {matches,expected:a,observed:{mode:c?.mode??null,holding:p?.holding??null,value:value??null,
    integerTick,delta,eventMatch,dryGate,eventCount:c?.couponSession?.events?.length??null,
    rendered:p?.renderedAccessories??null}};
}"""

def check_optical_matcher_contract():
    # Deterministic unit checks of the *test predicate*, not browser motion
    # evidence. Real movement/geometry is still mandatory below.
    contract=r"""
import assert from 'node:assert/strict';
const match = (MATCHER);
const dry={custody:{mode:'phase-dry',accessories:{settings:{focusTick:4}}},
  pose:{holding:'mouse'}},request={field:'focusTick',start:0,mode:'phase-dry',before:null};
const edit=(q,f)=>{q=structuredClone(q);f(q);return q;};
const result=(q=dry,a=request)=>match(q,a).matches;
assert.equal(result(),true);
for(const before of [undefined,0,-1,'0'])assert.equal(result(dry,{...request,before}),false);
for(const mode of ['coupon','legacy',null])assert.equal(result(dry,{...request,mode}),false);
for(const holding of [null,'foreign',false,undefined])
  assert.equal(result(edit(dry,q=>q.pose.holding=holding)),false);
for(const value of [1,7,4.5,'4',true,null])
  assert.equal(result(edit(dry,q=>q.custody.accessories.settings.focusTick=value)),false);
const e={action:'scopeSet',ok:true,payload:{field:'focusTick',value:4}};
const coupon=edit(dry,q=>{q.custody.mode='coupon';q.custody.couponSession={events:[e]};});
const a={...request,mode:'coupon',before:0};
assert.equal(result(coupon,a),true);
for(const before of [null,undefined,1,-1,'0'])assert.equal(result(coupon,{...a,before}),false);
for(const f of [e=>e.action='cancel',e=>e.ok=false,e=>e.ok='true',e=>e.payload.field='zoomTick',
               e=>e.payload.value=5])
  assert.equal(result(edit(coupon,q=>f(q.custody.couponSession.events[0])),a),false);
assert.equal(result(edit(coupon,q=>delete q.custody.couponSession),a),false);
console.log('Optical telemetry matcher unit contract passed; actual browser geometry remains required.');
"""
    subprocess.run(["node","--input-type=module","-e",contract.replace("MATCHER",OPTICAL_SETTING_MATCHER)],check=True)

check_optical_matcher_contract()

def wait_optical_setting(page,field,start,mode,before=None):
    # Local scene tests verify exact four ticks on the source angular ray.
    # The headful browser uses actual screen pixels and records the realized
    # tick within a small bounded range, never claiming OEM optical accuracy.
    # Sample the same strict gate through read-only evaluation; keep explicit
    # JSON null for the dry path. Prior actual telemetry held focus=4 while
    # Playwright's injected wait_for_function timed out (cause not proven).
    wanted={"field":field,"start":start,"mode":mode,"before":before}
    deadline=time.monotonic()+180
    state=None;last=None
    script="""raw=>{const a=JSON.parse(raw),node=document.querySelector('[data-wedge-audit]'),
      q=node?JSON.parse(node.dataset.wedgeAudit):null,c=document.querySelector('.palace-stage > canvas');
      const sample=("""+OPTICAL_SETTING_MATCHER+""")(q,a);
      return {...sample,losses:window.wedgePalaceContextLost,
        actualContextLost:!!q?.ready&&c?.getContext('webgl2')?.isContextLost()===true,
        interrupted:document.querySelector('.palace-status')?.textContent.includes('graphics context was interrupted')===true,
        stageInert:document.querySelector('.palace-stage')?.inert===true,
        pointerCapture:{trustedPointerId:window.wedgePointerId??null,lost:window.wedgeLostCapture??null,
          captured:!!c&&Number.isInteger(window.wedgePointerId)&&c.hasPointerCapture(window.wedgePointerId)}};
    }"""
    while time.monotonic()<deadline:
        state=page.evaluate(script,json.dumps(wanted))
        check_context(state)
        summary={key:state[key] for key in ("matches","expected","observed","pointerCapture")}
        if summary!=last:
            last=summary
            print("ACTUAL OPTICAL SAMPLE",json.dumps(summary),flush=True)
        if time.monotonic()<=deadline and state["matches"] is True:
            break
        if time.monotonic()<deadline:page.wait_for_timeout(250)
    else:
        raise AssertionError("Actual held optical setting timed out after 180s: "+json.dumps({"expected":wanted,"lastObserved":state},sort_keys=True))
    context_intact(page);verify_rendered_optics(page)
    return audit(page)["custody"]["accessories"]["settings"][field]

def fresh_native_samples(page):
    # Actual telemetry updates are observable even if the typed state does
    # not change. A cached attribute cannot establish absence of a late event.
    page.evaluate("""()=>{const root=document.querySelector('[data-wedge-audit]');
      window.wedgeFreshAuditCount=0;window.wedgeFreshAuditObserver?.disconnect();
      window.wedgeFreshAuditObserver=new MutationObserver(records=>{
        window.wedgeFreshAuditCount+=records.filter(r=>r.attributeName==='data-wedge-audit').length;});
      window.wedgeFreshAuditObserver.observe(root,{attributes:true,attributeFilter:['data-wedge-audit']});}""")
    try:
        page.wait_for_function("()=>window.wedgeFreshAuditCount>=2",polling=250,timeout=180_000)
    finally:
        page.evaluate("()=>window.wedgeFreshAuditObserver?.disconnect()")
    context_intact(page)

def wait_objective_observation(page,mode,protected=False,obstructed=False):
    page.wait_for_function("""a=>{const q=JSON.parse(document.querySelector('[data-wedge-audit]').dataset.wedgeAudit),c=q?.custody,o=c?.accessories?.observation;
      return c?.mode===a.mode&&!!o&&o.toolProtected===a.protected&&Number.isFinite(o.axialDistanceMm)&&
        Number.isFinite(o.focusErrorMm)&&o.fieldDiameterMm>0&&(!a.obstructed||o.viewObstructed===true&&!!o.firstOpaqueSurface);}""",
      arg={"mode":mode,"protected":protected,"obstructed":obstructed},polling=250,timeout=180_000)
    context_intact(page);verify_rendered_optics(page)
    return audit(page)["custody"]["accessories"]["observation"]

def actual_optical_lease_roundtrip(page,parked):
    # Use one full renderer and one lightweight same-origin real Web Locks
    # peer. Never create a second heavy Palace renderer just to test custody.
    # Exercise actual pagehide release, read-only inspection, competing
    # editor withdrawal and explicit writable reload.
    key="bts.instrument.08-02.session.v2";blank=origin+"/robots.txt"
    original=page.evaluate("key=>localStorage.getItem(key)",key)
    context_intact(page)
    peer=page.context.new_page()
    try:
        peer.goto(blank,wait_until="domcontentloaded")
        assert peer.evaluate("key=>navigator.locks.request(key,{mode:'exclusive',ifAvailable:true},lock=>!!lock)",key) is False
        page.bring_to_front();context_intact(page)
        page.goto(blank,wait_until="domcontentloaded")
        peer.wait_for_function("async key=>!(await navigator.locks.query()).held.some(x=>x.name===key)",arg=key,polling=250,timeout=180_000)
        acquired=peer.evaluate("""key=>new Promise(resolve=>{
          navigator.locks.request(key,{mode:'exclusive',ifAvailable:true},lock=>{
            if(!lock){resolve(false);return;}
            const held=new Promise(done=>{window.wedgeQALeaseRelease=done;});resolve(true);return held;
          }).catch(()=>resolve(false));
        })""",key)
        assert acquired is True
        page.bring_to_front();page.goto(route,wait_until="domcontentloaded")
        page.wait_for_function("""()=>{const e=document.querySelector('[data-wedge-audit]');if(!e)return false;
          const q=JSON.parse(e.dataset.wedgeAudit);
          return q?.ready&&q.custody?.mode==='coupon'&&q.pose?.visible===true&&q.pose.readonly===true;}""",polling=250,timeout=180_000)
        context_intact(page);wait_tool_state(page,True)
        assert coupon(page)==parked["couponSession"] and page.evaluate("key=>localStorage.getItem(key)",key)==original
        physical(page,"ocularLeft")
        observation=wait_objective_observation(page,"coupon",protected=True)
        readonly=save(page,"coupon")
        assert readonly["couponSession"]==parked["couponSession"] and readonly["accessories"]["observation"]==observation
        physical(page,"toolLifter")
        page.wait_for_function("""()=>JSON.parse(document.querySelector('[data-wedge-audit]').dataset.wedgeAudit)?.pose?.notice.includes('Another editor owns this station')""",polling=250)
        assert audit(page)["pose"]["readonly"] and audit(page)["pose"]["toolProtected"]
        assert page.evaluate("key=>localStorage.getItem(key)",key)==original
        (artifact/"optical-competing-editor-readonly.json").write_text(json.dumps(readonly,indent=2))
        page.screenshot(path=str(artifact/"optical-readonly-inspection.png"))
        peer.evaluate("()=>window.wedgeQALeaseRelease?.()")
        peer.wait_for_function("async key=>!(await navigator.locks.query()).held.some(x=>x.name===key)",arg=key,polling=250,timeout=180_000)
        fresh_native_samples(page)
        assert audit(page)["pose"]["readonly"],"Competing editor release must not silently promote the parked inspector"
    finally:
        if not peer.is_closed():
            peer.evaluate("()=>window.wedgeQALeaseRelease?.()")
            peer.close()
    page.bring_to_front();context_intact(page)
    page.reload(wait_until="domcontentloaded");wait_ready(page,"coupon")
    fast_evidence(page,"optical-protected-reload","coupon");wait_tool_state(page,True)
    assert page.evaluate("key=>localStorage.getItem(key)",key)==original

def optical_browser_exhibit(page):
    # Real physical focus drag and a deliberate camera zoom while captured.
    # A changed camera must cancel before it can reinterpret the same
    # screen-space pressure/knob demand. Accepted earlier movement remains.
    pose(page,"accessoryReady","reset")
    c=coupon(page);before=len(c["events"]);start=c["setup"]["optics"]["focusTick"]
    target=begin_optical_drag(page,"focusLeft")
    focus=wait_optical_setting(page,"focusTick",start,"coupon",before)
    accepted=coupon(page);power_ray=audit(page)["controls"]["power"]
    page.mouse.wheel(0,-120)
    pose(page,"headReady","reset")
    page.wait_for_function("""p=>{const q=JSON.parse(document.querySelector('[data-wedge-audit]').dataset.wedgeAudit);
      const a=q?.controls?.power;return !!a&&Math.hypot(a[0]-p[0],a[1]-p[1])>.001;}""",
      arg=power_ray,polling=250,timeout=180_000)
    page.mouse.move(target[0]+8,target[1]+8);fresh_native_samples(page)
    assert coupon(page)==accepted and audit(page)["pose"]["holding"] is None
    page.mouse.up();page.mouse.wheel(0,120);fresh_native_samples(page)
    assert coupon(page)["setup"]["optics"]["focusTick"]==focus
    # Actual capture at its current pose, then a changed full CSS viewport
    # and drawing buffer. The old pointer path must be invalid.
    before=coupon(page);start,stale_target=optical_coords(page,"focusLeft")
    page.mouse.move(*start);page.mouse.down();pose(page,"accessoryReady","reset","mouse")
    page.wait_for_function("()=>document.querySelector('.palace-stage > canvas')?.hasPointerCapture(window.wedgePointerId)",polling=250)
    page.set_viewport_size({"width":1080,"height":780});pose(page,"headReady","reset")
    page.mouse.move(*stale_target);fresh_native_samples(page);page.mouse.up()
    assert coupon(page)==before and audit(page)["pose"]["holding"] is None
    page.set_viewport_size(DESKTOP_VIEWPORT);fast_evidence(page,"optical-viewport-recovery","coupon")

    # Use the actual exposed zoom knob and trusted capture loss; the last
    # accepted optical tick is durable, and later mouse motion is ignored.
    before=len(coupon(page)["events"]);start=coupon(page)["setup"]["optics"]["zoomTick"]
    target=begin_optical_drag(page,"zoomLeft")
    zoom=wait_optical_setting(page,"zoomTick",start,"coupon",before)
    accepted=coupon(page)
    page.evaluate("()=>document.querySelector('.palace-stage > canvas').releasePointerCapture(window.wedgePointerId)")
    page.mouse.move(target[0]+1,target[1]+1)
    page.wait_for_function("()=>window.wedgeLostCapture===true",polling=250)
    pose(page,"headReady","reset");page.mouse.up();fresh_native_samples(page)
    assert coupon(page)==accepted and coupon(page)["setup"]["optics"]["zoomTick"]==zoom

    # Typed pivot controls, actual locked refusal and neutral direct-axis
    # source observation. No through-objective image is manufactured.
    panel(page,["Toggle microscope pivot lock","Microscope pitch (virtual degree) increase",
                "Microscope yaw (virtual degree) decrease","Toggle microscope pivot lock"])
    page.wait_for_function("""()=>{const p=JSON.parse(document.querySelector('[data-wedge-audit]').dataset.wedgeAudit)?.pose?.optics;
       return p?.pitchDeg===1&&p.yawDeg===-1&&p.pivotLocked===true;}""",polling=250)
    verify_rendered_optics(page)
    before=len(coupon(page)["events"])
    panel(page,["Microscope pitch (virtual degree) increase"])
    page.wait_for_function("""n=>JSON.parse(document.querySelector('[data-wedge-audit]').dataset.wedgeAudit)?.custody?.couponSession?.events.slice(n)
       .some(e=>e.action==='scopeSet'&&!e.ok&&e.payload.field==='pitchDeg'&&e.notice.includes('pivot lock'))""",arg=before,polling=250)
    assert coupon(page)["setup"]["optics"]["pitchDeg"]==1
    panel(page,["Toggle microscope pivot lock","Microscope pitch (virtual degree) decrease",
                "Microscope yaw (virtual degree) increase","Toggle microscope pivot lock"])
    page.wait_for_function("""()=>{const p=JSON.parse(document.querySelector('[data-wedge-audit]').dataset.wedgeAudit)?.pose?.optics;
       return p?.pitchDeg===0&&p.yawDeg===0&&p.pivotLocked===true;}""",polling=250)
    before=coupon(page);physical(page,"ocularLeft")
    observation=wait_objective_observation(page,"coupon",obstructed=True)
    expect(page.locator(".culture-strip span")).to_contain_text("central ray obstructed by")
    assert "no calibrated optical image" in observation["model"] and coupon(page)==before
    output=save(page,"coupon")
    (artifact/"optical-coupon-observation.json").write_text(json.dumps(output,indent=2))
    page.screenshot(path=str(artifact/"optical-coupon-observation.png"))

    # Actual manual mechanical lever protects the head; neither physical
    # bond input may commit while raised, regardless of power or mode.
    physical(page,"toolLifter")
    wait_tool_state(page,True)
    assert audit(page)["pose"]["toolProtected"] and coupon(page)["setup"]["toolLifted"]
    assert audit(page)["custody"]["accessories"]["observation"] is None
    before=len(coupon(page)["events"])
    physical(page,"semi")
    page.wait_for_function("""n=>JSON.parse(document.querySelector('[data-wedge-audit]').dataset.wedgeAudit)?.custody?.couponSession?.events.slice(n)
       .some(e=>e.action==='press'&&!e.ok&&e.notice.includes('Lower the manual Tool Lifter'))""",arg=before,polling=250)
    physical(page,"mode")
    page.wait_for_function("""()=>JSON.parse(document.querySelector('[data-wedge-audit]').dataset.wedgeAudit)?.custody?.couponSession?.setup?.panel?.mode==='manual'""",polling=250)
    before=len(coupon(page)["events"])
    physical(page,"manual")
    page.wait_for_function("""n=>JSON.parse(document.querySelector('[data-wedge-audit]').dataset.wedgeAudit)?.custody?.couponSession?.events.slice(n)
       .some(e=>e.action==='manualStart'&&!e.ok&&e.notice.includes('Lower the manual Tool Lifter'))""",arg=before,polling=250)
    physical(page,"mode")
    page.wait_for_function("""()=>JSON.parse(document.querySelector('[data-wedge-audit]').dataset.wedgeAudit)?.custody?.couponSession?.setup?.panel?.mode==='semi'""",polling=250)
    parked=save(page,"coupon")
    assert parked["couponSession"]["revision"]==0 and parked["couponSession"]["operations"]==[]
    assert parked["couponSession"]["setup"]["toolLifted"] and parked["accessories"]["settings"]["focusTick"]==focus
    (artifact/"optical-protected-before-reload.json").write_text(json.dumps(parked,indent=2))
    page.screenshot(path=str(artifact/"optical-protected-lever.png"))
    actual_optical_lease_roundtrip(page,parked)
    restored=coupon(page)
    assert restored==parked["couponSession"] and audit(page)["pose"]["toolProtected"]
    assert audit(page)["custody"]["accessories"]["observation"] is None
    (artifact/"optical-protected-after-reload.json").write_text(json.dumps(restored,indent=2))
    physical(page,"toolLifter")
    wait_tool_state(page,False)
    assert not audit(page)["pose"]["toolProtected"] and coupon(page)["setup"]["optics"]==parked["couponSession"]["setup"]["optics"]
    context_intact(page)

PROGRAM_STORAGE_KEY="bts.instrument.08-02.session.v2"

def program_storage(page):
    return page.evaluate("key=>localStorage.getItem(key)",PROGRAM_STORAGE_KEY)

def wait_program(page,label,predicate):
    # Actual current rig/physical LCD telemetry. Avoid an injected polling
    # predicate in this heavy renderer; no retries or synthesized state.
    deadline=time.monotonic()+180
    state=None;last=None
    while time.monotonic()<deadline:
        state=page.evaluate("""()=>{const root=document.querySelector('[data-wedge-audit]'),canvas=document.querySelector('.palace-stage > canvas'),
          q=root?JSON.parse(root.dataset.wedgeAudit):null;
          return {q,losses:window.wedgePalaceContextLost,actualContextLost:!!q?.ready&&canvas?.getContext('webgl2')?.isContextLost()===true,
            interrupted:document.querySelector('.palace-status')?.textContent.includes('graphics context was interrupted')===true,
            stageInert:document.querySelector('.palace-stage')?.inert===true};}""")
        check_context(state)
        q=state["q"] or {};c=q.get("custody") or {};p=c.get("program") or {};screen=p.get("screen") or {}
        summary={"mode":c.get("mode"),"status":p.get("status"),"dialog":screen.get("dialog"),
            "cursor":screen.get("cursor"),"memory":p.get("memory"),"lcdRows":p.get("lcdRows"),
            "notice":(q.get("pose") or {}).get("notice")}
        if summary!=last:
            last=summary;print("ACTUAL NATIVE PROGRAMME",label,json.dumps(summary),flush=True)
        pose=q.get("pose") or {}
        correct_scope=c.get("mode")=="coupon" and p.get("status")=="editor" or c.get("mode")=="phase-dry" and p.get("status")=="dry-no-memory"
        if time.monotonic()<=deadline and q.get("ready") is True and pose.get("visible") is True and pose.get("readonly") is False and correct_scope and predicate(q,c,p,screen):
            context_intact(page);return q
        if time.monotonic()<deadline:page.wait_for_timeout(250)
    raise AssertionError("Actual native programme witness timed out after 180s: "+json.dumps({"label":label,"lastObserved":state},sort_keys=True))

def program_power(screen,index,value):
    wires=screen.get("config",{}).get("wires",[])
    channels=wires[0].get("channels",[]) if wires else []
    if index>=len(channels) or "powerHundredth" not in channels[index]:return False
    actual=channels[index]["powerHundredth"]
    return actual is None if value is None else type(actual) is int and actual==value

def program_physical(page,key,predicate):
    physical(page,key)
    return wait_program(page,key,predicate)

def program_bank_download(page):
    expect(page.locator('.culture-strip [data-route="wedgeProgramExport"]')).to_be_visible()
    before=program_storage(page)
    with page.expect_download(timeout=180_000) as event:
        page.locator('.culture-strip [data-route="wedgeProgramExport"]').click()
    bank=json.loads(event.value.path().read_text())
    assert bank["schema"]=="bts.ks4523d.program-bank.v1" and program_storage(page)==before
    context_intact(page)
    return bank

def standalone_program_state(page,label,predicate):
    # Handoff uses the actual other instrument entry on the same origin,
    # never two heavyweight renderers side by side. Its verified final-paint
    # and lease evidence is separate from Palace's own canvas telemetry.
    deadline=time.monotonic()+180;last=None
    while time.monotonic()<deadline:
        state=page.evaluate("""()=>({q:typeof window.wedgeAudit==='function'?window.wedgeAudit():null,
          loading:document.querySelector('#loading')?.textContent??null})""")
        q=state["q"] or {};scene=q.get("scene") or {};render=scene.get("render") or {}
        if q.get("graphicsLost") or render.get("graphicsLost"):
            raise AssertionError("Actual standalone graphics interrupted during native handoff")
        if "Machine view unavailable" in (state.get("loading") or ""):
            raise AssertionError(state["loading"])
        summary={"leaseOwner":q.get("leaseOwner"),"blocked":q.get("storageBlocked"),"phase":q.get("phase"),
            "memory":q.get("programMemory"),"program":q.get("program"),"lcdRows":scene.get("lcdRows"),
            "finalPainted":render.get("finalPainted"),"loading":state.get("loading")}
        if summary!=last:
            last=summary;print("ACTUAL STANDALONE HANDOFF",label,json.dumps(summary),flush=True)
        if time.monotonic()<=deadline and q.get("leaseOwner") is True and q.get("storageBlocked") is False and q.get("graphicsLost") is False and \
            q.get("phase")=="reset" and scene.get("cyclePoseReady") is True and render.get("finalPainted") is True and q.get("now",0)>=q.get("readyAt",float("inf")) and predicate(q):
            return q
        if time.monotonic()<deadline:page.wait_for_timeout(250)
    raise AssertionError("Actual standalone handoff witness timed out: "+json.dumps({"label":label,"lastObserved":last},sort_keys=True))

def standalone_program_key(page,key,predicate):
    page.locator('#scene canvas').scroll_into_view_if_needed()
    standalone_program_state(page,"ready for "+key,lambda q:True)
    pt=page.evaluate("key=>window.wedgeControlPoint(key)",key)
    assert pt and page.evaluate("p=>document.elementFromPoint(p.x,p.y)?.tagName==='CANVAS'",pt),key
    page.mouse.click(pt["x"],pt["y"])
    return standalone_program_state(page,key,predicate)

def visual_source_evidence(page,label,wanted=""):
    # The actual current and post-render frame must describe the same
    # original printed face and physical LCD texture. No generated tag
    # billboard, detached decal or inferred text from the programme JSON.
    proof=fast_evidence(page,label,"coupon")
    rendered=proof["renderedNativePose"]["visualSource"];current=proof["currentNativePose"]["visualSource"]
    assert current==rendered and rendered["identityPrint"]["attachedToOriginal"] is True
    tag=rendered["identityPrint"]
    assert tag["sourceName"]=="Enclosure • Muted porcelain enamel" and tag["indexedTriangles"]==2448 and tag["printedTriangles"]==2
    assert tag["textureSize"]==[1024,324] and tag["groups"]==[{"start":0,"count":624,"materialIndex":0},
        {"start":624,"count":6,"materialIndex":1},{"start":630,"count":6714,"materialIndex":0}]
    for view in (proof["renderedTagView"],proof["currentTagView"]):
        assert view["sampled"]==9 and view["visible"]==9 and all(sample["visible"] for sample in view["samples"]),view
    lcd=rendered["lcd"]
    assert lcd["physicalDisplay"] and len(lcd["rows"])==4 and all(len(row)==20 for row in lcd["rows"])
    expected={"+":["00000","00100","00100","11111","00100","00100","00000"],
              "/":["00001","00001","00010","00100","01000","10000","10000"]}
    for char in wanted:assert any(g["char"]==char for g in lcd["glyphs"]),lcd
    for glyph in lcd["glyphs"]:
        assert glyph["bitmap"]==expected[glyph["char"]],glyph
        assert lcd["rows"][glyph["row"]][glyph["column"]]==glyph["char"]
    (artifact/("visual-"+label+".json")).write_text(json.dumps({"actualFrame":proof["render"],"identity":tag,
        "renderedTagView":proof["renderedTagView"],"currentTagView":proof["currentTagView"],"lcd":lcd},indent=2))
    context_intact(page)

def programme_browser_exhibit(page):
    q=wait_program(page,"initial known empty bank",lambda q,c,p,s:
        c.get("mode")=="coupon" and p.get("status")=="editor" and p.get("memory",{}).get("count")==0 and
        s.get("cursor")=={"screen":"channel","wire":0,"channel":0,"field":"powerHundredth"} and program_power(s,0,None))
    assert q["custody"]["couponSession"]["revision"]==0
    # Real source-shaped cap rays edit independent raw B1/B2 settings.
    for value in (1,2):
        program_physical(page,"keyPlus",lambda q,c,p,s,v=value:program_power(s,0,v))
    for channel,field in ((0,"timeTenth"),(0,"forceTenth"),(1,"powerHundredth")):
        program_physical(page,"keyDown",lambda q,c,p,s,ch=channel,f=field:s.get("cursor",{}).get("channel")==ch and s["cursor"]["field"]==f)
    for value in (1,2,3):
        program_physical(page,"keyPlus",lambda q,c,p,s,v=value:program_power(s,1,v))
    program_physical(page,"searchPlus",lambda q,c,p,s:s["config"]["wires"][0]["channels"][1]["searchUm"]==95)
    assert coupon(page)["events"][-1]["payload"]["poseReady"] is True
    program_physical(page,"searchMinus",lambda q,c,p,s:s["config"]["wires"][0]["channels"][1]["searchUm"]==90)
    program_physical(page,"loopPlus",lambda q,c,p,s:s["config"]["wires"][0]["loopUm"]==170)
    program_physical(page,"loopMinus",lambda q,c,p,s:s["config"]["wires"][0]["loopUm"]==160)
    program_physical(page,"keySave",lambda q,c,p,s:s.get("dialog")=="save" and "SAVE" in p["lcdRows"][0] and "EMPTY SLOT" in p["lcdRows"][2])
    program_physical(page,"keyPlus",lambda q,c,p,s:s.get("slot")==2 and "SLOT 002" in p["lcdRows"][1])
    assert json.loads(program_storage(page))["schema"]=="bts.ks4523d-session.v2"
    visual_source_evidence(page,"source-save-lcd","+/")
    page.screenshot(path=str(artifact/"native-programme-save-lcd.png"))
    program_physical(page,"enter",lambda q,c,p,s:s.get("sourceSlot")=={"slot":2,"revision":1} and p.get("memory",{}).get("revision")==1)
    first=json.loads(program_storage(page));bank=program_bank_download(page)
    assert first["schema"]=="bts.ks4523d.station.v1" and first["activeRun"]==coupon(page)
    assert first["programBank"]==bank and bank["revision"]==1 and bank["slots"][0]["slot"]==2
    assert bank["slots"][0]["program"]["wires"][0]["channels"][0]["powerHundredth"]==2
    assert bank["slots"][0]["program"]["wires"][0]["channels"][1]["powerHundredth"]==3
    portable=save(page,"coupon")
    assert portable["couponSession"]==first["activeRun"] and "programBank" not in portable["couponSession"]
    (artifact/"programme-native-saved.json").write_text(json.dumps(portable,indent=2))
    (artifact/"programme-instrument-bank.json").write_text(json.dumps(bank,indent=2))
    program_physical(page,"keyPlus",lambda q,c,p,s:program_power(s,1,4) and s.get("sourceSlot") is None)
    program_physical(page,"keyLoad",lambda q,c,p,s:s.get("dialog")=="load" and "OCCUPIED R1" in p["lcdRows"][2])
    visual_source_evidence(page,"source-load-lcd","+/")
    page.screenshot(path=str(artifact/"native-programme-load-lcd.png"))
    program_physical(page,"enter",lambda q,c,p,s:program_power(s,1,3) and s.get("sourceSlot")=={"slot":2,"revision":1})
    assert json.loads(program_storage(page))["programBank"]==bank
    # Legitimate physical prompt to visible accessible ENTER keeps the
    # same parked programme owner, unlike a real window/route interruption.
    program_physical(page,"keyLoad",lambda q,c,p,s:s.get("dialog")=="load")
    panel(page,["Program · ENTER · confirm screen"])
    wait_program(page,"visible setup confirmation",lambda q,c,p,s:s.get("dialog") is None and s.get("sourceSlot")=={"slot":2,"revision":1} and c["couponSession"]["events"][-1]["action"]=="programLoad")
    assert json.loads(program_storage(page))["programBank"]==bank
    # Real same-origin standalone route adopts the exact existing native
    # lease, bank and current coupon. Use its real physical keypad and then
    # return the actual active workpiece to Palace, never an imported copy.
    native_before=program_storage(page);context_intact(page)
    page.goto(origin+"/equipment-prototypes/08-02/current/",wait_until="domcontentloaded")
    standalone=standalone_program_state(page,"adopt native Save",lambda q:
        q.get("programMemory",{}).get("revision")==1 and q.get("sampleId")==first["activeRun"]["sampleId"] and
        q.get("program",{}).get("sourceSlot")=={"slot":2,"revision":1})
    assert program_storage(page)==native_before and standalone["revision"]==0
    (artifact/"programme-standalone-initial.json").write_text(json.dumps(standalone,indent=2))
    page.locator('[data-view="controls"]').click()
    standalone_program_state(page,"physical controls",lambda q:q["scene"]["viewName"]=="controls")
    standalone_program_key(page,"keyPlus",lambda q:program_power(q["program"],0,3) and q["program"]["sourceSlot"] is None)
    standalone_program_key(page,"keyLoad",lambda q:q["program"]["dialog"]=="load" and "OCCUPIED R1" in q["scene"]["lcdRows"][2])
    standalone=standalone_program_key(page,"enter",lambda q:program_power(q["program"],0,2) and q["program"]["sourceSlot"]=={"slot":2,"revision":1})
    standalone_raw=program_storage(page);standalone_envelope=json.loads(standalone_raw)
    assert standalone_envelope["programBank"]==bank and standalone_envelope["activeRun"]["sampleId"]==first["activeRun"]["sampleId"]
    assert standalone_envelope["activeRun"]["events"][-1]["action"]=="programLoad"
    (artifact/"programme-standalone-return.json").write_text(json.dumps(standalone_envelope,indent=2))
    page.screenshot(path=str(artifact/"programme-standalone-physical-controls.png"))
    standalone_program_state(page,"intact before transfer",lambda q:True)
    page.goto(route,wait_until="domcontentloaded");wait_ready(page,"coupon")
    fast_evidence(page,"programme-handoff","coupon")
    wait_program(page,"native re-adopts exact standalone workpiece",lambda q,c,p,s:
        p.get("status")=="editor" and p.get("memory",{}).get("revision")==1 and c.get("couponSession")==standalone_envelope["activeRun"])
    assert program_storage(page)==standalone_raw and program_bank_download(page)==bank
    (artifact/"programme-native-return.json").write_text(json.dumps(audit(page)["custody"],indent=2))
    context_intact(page)
    return bank

def dry_programme_refusals(page,typed_raw):
    q=wait_program(page,"dry bank isolation",lambda q,c,p,s:
        c.get("mode")=="phase-dry" and p.get("status")=="dry-no-memory" and p.get("available") is False)
    assert q["custody"]["program"]["memory"] is None and q["custody"]["program"]["screen"] is None
    expect(page.locator('.culture-strip [data-route="wedgeProgramExport"]')).to_be_hidden()
    physical(page,"power")
    program_physical(page,"loopPlus",lambda q,c,p,s:"170" in p["lcdRows"][2] and p.get("memory") is None)
    program_physical(page,"loopMinus",lambda q,c,p,s:"160" in p["lcdRows"][2] and p.get("memory") is None)
    assert audit(page)["pose"]["dryProgramRefusal"] is None and program_storage(page)==typed_raw
    for count,(key,name,delta) in enumerate((("keySave","save",None),("keyLoad","load",None),("enter","enter",None),("searchPlus","search",1)),1):
        program_physical(page,key,lambda q,c,p,s,n=count,k=name,d=delta:"dry geometric witness" in q["pose"]["notice"] and
            p.get("memory") is None and q["pose"].get("dryProgramRefusal")=={"count":n,"key":k,"delta":d})
        assert program_storage(page)==typed_raw
    data=audit(page)
    (artifact/"programme-dry-refused.json").write_text(json.dumps({"custody":data["custody"],"dryProgramRefusal":data["pose"]["dryProgramRefusal"]},indent=2))
    page.screenshot(path=str(artifact/"programme-dry-refused.png"))

def dry_optical_browser_exhibit(page):
    # Dry accessories operate the same physical rig, but are local-only
    # settings. Neither accepted coupon state nor canonical carrier changes.
    original=page.evaluate("""()=>({assembly:JSON.parse(localStorage.getItem('palace.foundry.1')).assembly,journal:localStorage.getItem('bts.instrument.08-02.session.v2')})""")
    start=audit(page)["custody"]["accessories"]["settings"]["focusTick"]
    begin_optical_drag(page,"focusRight")
    focus=wait_optical_setting(page,"focusTick",start,"phase-dry")
    page.mouse.up();pose(page,"accessoryReady","reset")
    panel(page,["Optical field zoom (virtual tick) increase"])
    physical(page,"toolLifter");wait_tool_state(page,True)
    assert audit(page)["pose"]["toolProtected"] and audit(page)["pose"]["neutralHolder"]
    physical(page,"ocularRight")
    observation=wait_objective_observation(page,"phase-dry",protected=True)
    output=save(page,"phase-dry")
    assert output["accessories"]["settings"]["focusTick"]==focus and output["accessories"]["observation"]==observation
    assert "Local dry inspection settings only" in output["accessories"]["custody"]
    assert output["dryWitness"]["parent"]["serial"]==parent["serial"] and not output["dryWitness"]["bondCreated"]
    assert page.evaluate("""()=>({assembly:JSON.parse(localStorage.getItem('palace.foundry.1')).assembly,journal:localStorage.getItem('bts.instrument.08-02.session.v2')})""")==original
    (artifact/"optical-dry-local-observation.json").write_text(json.dumps(output,indent=2))
    page.screenshot(path=str(artifact/"optical-dry-inspection.png"))
    context_intact(page)

def native_programme_loss_exhibit(browser,typed_raw):
    # Deliberate software WebGL loss in a separate context. The stored
    # fixture is the preceding real accepted native envelope. The attempted
    # synthetic DOM click is adversarial AFTER true context loss, never a
    # synthetic successful physical operation or programme SAVE.
    context=browser.new_context(viewport=DESKTOP_VIEWPORT,reduced_motion="reduce",accept_downloads=True)
    context.add_init_script(script="if(location.origin==="+json.dumps(origin)+"&&!localStorage.getItem("+json.dumps(PROGRAM_STORAGE_KEY)+"))localStorage.setItem("+json.dumps(PROGRAM_STORAGE_KEY)+","+json.dumps(typed_raw)+");")
    page=context.new_page();watch(page);page.set_default_timeout(180_000)
    try:
        page.goto(route,wait_until="domcontentloaded");wait_ready(page,"coupon")
        assert program_storage(page)==typed_raw
        program_physical(page,"keySave",lambda q,c,p,s:s.get("dialog")=="save" and "OCCUPIED R1" in p["lcdRows"][2])
        page.locator('.culture-strip [data-route="controls"]').click()
        expect(page.get_by_role("button",name="Program · ENTER · confirm screen",exact=True)).to_be_visible()
        wait_program(page,"pending programme before actual context loss",lambda q,c,p,s:s.get("dialog")=="save")
        before_raw=program_storage(page);before=json.loads(before_raw);context_intact(page)
        proof=page.evaluate("""key=>{const canvas=document.querySelector('.palace-stage > canvas'),
          gl=canvas.getContext('webgl2'),ext=gl.getExtension('WEBGL_lose_context'),
          button=document.querySelector('.palace-workflow-panel button[aria-label="Program · ENTER · confirm screen"]');
          if(!ext||!button)throw Error('Actual loss extension and visible confirm button required');
          window.nativeProgrammeLoss={lostTrusted:false,restoredTrusted:false,actualBefore:false,attempted:false};
          window.nativeLossGL=gl;window.nativeLossExt=ext;
          canvas.addEventListener('webglcontextlost',e=>{window.nativeProgrammeLoss.lostTrusted=e.isTrusted;}, {once:true});
          canvas.addEventListener('webglcontextrestored',e=>{window.nativeProgrammeLoss.restoredTrusted=e.isTrusted;}, {once:true});
          ext.loseContext();const w=window.nativeProgrammeLoss;
          w.actualBefore=gl.isContextLost()&&!w.lostTrusted;
          if(!w.actualBefore)throw Error('Expected actual context loss before queued event');
          w.attempted=true;button.click();
          w.immediateRaw=localStorage.getItem(key);
          w.stageInert=document.querySelector('.palace-stage')?.inert===true;
          w.staleAuditWithdrawn=!document.querySelector('[data-wedge-audit]')&&!document.querySelector('[data-wedge-render]');
          return {...w};}""",PROGRAM_STORAGE_KEY)
        after=json.loads(proof["immediateRaw"])
        assert proof["actualBefore"] and proof["attempted"] and proof["stageInert"] and proof["staleAuditWithdrawn"],proof
        assert after["programBank"]==before["programBank"] and after["activeRun"]["revision"]==before["activeRun"]["revision"]==1
        assert after["activeRun"]["operations"]==before["activeRun"]["operations"] and after["activeRun"]["programWitnesses"]==before["activeRun"]["programWitnesses"]
        assert after["activeRun"]["events"][:-1]==before["activeRun"]["events"]
        assert after["activeRun"]["events"][-1]["action"]=="programKey" and after["activeRun"]["events"][-1]["payload"]["key"]=="escape"
        assert after["activeRun"]["setup"]["program"]["dialog"] is None
        page.wait_for_function("()=>window.nativeProgrammeLoss.lostTrusted===true&&window.wedgePalaceContextLost===1",polling=250,timeout=180_000)
        assert program_storage(page)==proof["immediateRaw"]
        page.screenshot(path=str(artifact/"native-programme-actual-context-loss.png"))
        # Actual restoration may restore the GPU, not the interrupted
        # document. It must not remount the rig, regain the editor or
        # publish a stale tag/LCD/physical contact witness.
        page.evaluate("()=>window.nativeLossExt.restoreContext()")
        page.wait_for_function("()=>window.nativeProgrammeLoss.restoredTrusted===true&&!window.nativeLossGL.isContextLost()",polling=250,timeout=180_000)
        assert page.evaluate("()=>document.querySelector('.palace-stage')?.inert===true&&!document.querySelector('[data-wedge-audit]')&&!document.querySelector('[data-wedge-render]')")
        assert program_storage(page)==proof["immediateRaw"]
        # Another same-origin station editor can acquire the actual
        # released lease even with the interrupted page still open.
        peer=context.new_page();peer.goto(origin+"/robots.txt",wait_until="domcontentloaded")
        peer.wait_for_function("async key=>!(await navigator.locks.query()).held.some(x=>x.name===key)",arg=PROGRAM_STORAGE_KEY,polling=250,timeout=180_000)
        assert peer.evaluate("key=>navigator.locks.request(key,{mode:'exclusive',ifAvailable:true},lock=>!!lock)",PROGRAM_STORAGE_KEY) is True
        peer.close();page.bring_to_front()
        assert program_storage(page)==proof["immediateRaw"]
        final_loss=page.evaluate("()=>({...window.nativeProgrammeLoss})")
        assert final_loss["lostTrusted"] and final_loss["restoredTrusted"]
        (artifact/"native-programme-context-loss.json").write_text(json.dumps({"proof":final_loss,"before":before,"after":after,
            "deliberateSoftwareContextLoss":True,"successorAcquiredActualLease":True},indent=2))
        page.close()
        # The next healthy live route reads the exact retained accepted run;
        # the prior interrupted document never resumes it itself.
        page=context.new_page();watch(page);page.set_default_timeout(180_000)
        page.goto(route,wait_until="domcontentloaded");wait_ready(page,"coupon")
        wait_program(page,"successor after actual context loss",lambda q,c,p,s:p.get("status")=="editor" and c.get("couponSession")==after["activeRun"])
        assert program_storage(page)==proof["immediateRaw"]
        fast_evidence(page,"loss-successor","coupon")
        context_intact(page)
        print("Actual native context loss before queued event: only ESC parking persisted; bank/revision exact, stale witness withdrawn, real successor acquired.",flush=True)
    except Exception:
        dump_failure(page,"native-programme-loss-failure");raise
    finally:
        context.close()

def initial_route(page,mode,expected_existing_raw=None):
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
        raw=program_storage(page);saved=json.loads(raw) if raw else None
        if expected_existing_raw is None:
            if saved and saved.get("schema")=="bts.ks4523d.station.v1":saved=saved["activeRun"]
            assert saved is None or (saved["revision"]==0 and not saved["events"])
        else:
            # The separate dry context is seeded with an *actual* prior
            # accepted browser envelope, not a blank or fabricated bank.
            assert mode=="phase-dry" and raw==expected_existing_raw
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
    # Every real route page can now hold a native optical control, including
    # the independently seeded dry carrier. Use the same trusted capture
    # observer on every document, never a guessed/default pointer ID.
    page.add_init_script("""window.wedgePointerId=null;window.wedgeLostCapture=false;
      window.addEventListener('pointerdown', e=>{if(e.isTrusted&&e.target.matches('.palace-stage > canvas')){window.wedgePointerId=e.pointerId;window.wedgeLostCapture=false;}},true);
      window.addEventListener('lostpointercapture', e=>{if(e.isTrusted&&e.target.matches('.palace-stage > canvas')&&e.pointerId===window.wedgePointerId)window.wedgeLostCapture=true;},true);""")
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
                actualContextLost:c?.getContext('webgl2')?.isContextLost()??null,
                pointerCapture:{trustedPointerId:window.wedgePointerId??null,lost:window.wedgeLostCapture??null,
                  captured:!!c&&Number.isInteger(window.wedgePointerId)&&c.hasPointerCapture(window.wedgePointerId)},
                statusOutsideStage:node('.palace-stage')&&node('.palace-status')?!node('.palace-stage').contains(node('.palace-status')):null,
                audit:node('[data-wedge-audit]')?.dataset.wedgeAudit??null,
                standaloneAudit:typeof window.wedgeAudit==='function'?window.wedgeAudit():null,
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
            initial_route(page,"coupon");stage(page).scroll_into_view_if_needed()
            point(page,"power")
            page.evaluate("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))")
            page.screenshot(path=str(artifact/"metric-seat.png"))
            fast_evidence(page,"desktop-entry","coupon")
            visual_source_evidence(page,"source-inventory-tag")
            page.screenshot(path=str(artifact/"native-source-inventory-tag.png"))
            physical(page,"power")
            page.wait_for_function("""()=>JSON.parse(document.querySelector('[data-wedge-audit]').dataset.wedgeAudit)?.custody?.couponSession?.setup?.power===true""")
            panel(page,["Seat inert coupon"])
            pose(page,"headReady","reset")
            gross_browser_exhibit(page)
            optical_browser_exhibit(page)
            bank=programme_browser_exhibit(page)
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
            # Real released-loop Search edits only the second contact.
            program_physical(page,"searchPlus",lambda q,c,p,s:s["config"]["wires"][0]["channels"][1]["searchUm"]==95)
            assert coupon(page)["events"][-1]["payload"]["poseReady"] is True
            # The real route controls receive DOM focus to align the second pad.
            # Preserve its released mouse owner, verify this accepted aim, and
            # wait for the real search2 mechanism while the actual pointer is held.
            aim(page,1,"loop")
            assert audit(page)["pose"]["cycleOwner"]=="mouse"
            actual_release(page,"search2","reset",1)
            data=save(page,"coupon");assert data["isolatedFromPhaseIII"] and len(data["couponSession"]["operations"])==1
            receipt=data["couponSession"]["programWitnesses"][0]
            assert receipt["first"]["powerHundredth"]==2 and receipt["second"]["powerHundredth"]==3
            assert receipt["first"]["searchUm"]==90 and receipt["second"]["searchUm"]==95
            assert receipt["first"]["sourceSlot"]=={"slot":2,"revision":1} and receipt["second"]["sourceSlot"] is None
            assert not receipt["first"]["calibrated"] and not receipt["second"]["calibrated"]
            assert all(e["payload"]["recordProgram"] is True for e in data["couponSession"]["events"] if e["action"]=="release" and e["ok"])
            assert json.loads(program_storage(page))["programBank"]==bank
            (artifact/"programme-contact-witness.json").write_text(json.dumps(receipt,indent=2))
            page.screenshot(path=str(artifact/"inert-coupon-accepted.png"))
            page.locator('.culture-strip [data-route="next"]').click()
            page.wait_for_function("()=>new URL(location.href).searchParams.get('stop')==='5'")
            page.wait_for_function("""()=>{const e=document.querySelector('[data-wedge-audit]');return !e||JSON.parse(e.dataset.wedgeAudit)===null}""")
            page.locator('.culture-strip [data-route="back"]').click();wait_ready(page,"coupon");revision(page,1)
            context_intact(page)
            page.reload(wait_until="domcontentloaded");wait_ready(page,"coupon");revision(page,1)
            fast_evidence(page,"desktop-reload","coupon")
            typed_raw=program_storage(page);accepted_envelope=json.loads(typed_raw)
            assert accepted_envelope["programBank"]==bank and accepted_envelope["activeRun"]==coupon(page)
            if args.installed_owner:
                # Genuine explicit physical route selection, not a second
                # instrument or a storage rewrite. The prior accepted bank
                # and coupon envelope must survive both mount preparations.
                before=placement_sample(page,capture=True)
                page.locator('.culture-strip [data-route="wedgePlacement"]').click()
                temp=wait_placement_switch(page,"coupon",False,typed_raw,before,"to-temporary")
                assert temp["custody"]["placement"].get("mode") is None
                assert program_storage(page)==typed_raw
                page.screenshot(path=str(artifact/"explicit-temporary-alternative.png"))
                before=placement_sample(page)
                page.locator('.culture-strip [data-route="wedgePlacement"]').click()
                selected=wait_placement_switch(page,"coupon",True,typed_raw,before,"to-installed")
                assert selected["custody"]["placement"]["mode"]=="installed-owner"
                assert program_storage(page)==typed_raw
                fast_evidence(page,"installed-return-after-explicit-choice","coupon")
                page.screenshot(path=str(artifact/"installed-owner-return.png"))
            (artifact/"programme-accepted-envelope.json").write_text(json.dumps(accepted_envelope,indent=2))
            assert not errors,errors
            context_intact(page)
            desktop.close()

            dry=browser.new_context(viewport=DESKTOP_VIEWPORT,reduced_motion="reduce",accept_downloads=True)
            dry.add_init_script(script="if(location.origin==="+json.dumps(origin)+"&&!localStorage.getItem('palace.foundry.1'))localStorage.setItem('palace.foundry.1',"+json.dumps(seed)+");")
            # The actual preceding accepted desktop instrument envelope is
            # copied into this independent dry test context, never forged.
            dry.add_init_script(script="if(location.origin==="+json.dumps(origin)+"&&!localStorage.getItem("+json.dumps(PROGRAM_STORAGE_KEY)+"))localStorage.setItem("+json.dumps(PROGRAM_STORAGE_KEY)+","+json.dumps(typed_raw)+");")
            page=dry.new_page();watch(page);page.set_default_timeout(180_000);errors=[];page.on("pageerror",lambda err:errors.append(str(err)))
            q=initial_route(page,"phase-dry",typed_raw)
            assert q["custody"]["dryWitness"]["parent"]["serial"]==parent["serial"]
            assert q["custody"]["dryWitness"]["parent"]["revision"]==parent["rev"]
            stage(page).scroll_into_view_if_needed()
            fast_evidence(page,"dry-entry","phase-dry")
            assert program_storage(page)==typed_raw
            dry_programme_refusals(page,typed_raw)
            assert q.get("dragTargets",{})=={} and q["pose"]["neutralHolder"]
            for count,key in enumerate(["gross","collar"],1):
                physical(page,key)
                page.wait_for_function("""a=>{const q=JSON.parse(document.querySelector('[data-wedge-audit]').dataset.wedgeAudit);
                  return q?.pose?.notice.includes('Gross and rotary motion are not qualified')&&q.pose.neutralHolder&&
                    q.pose.dryMotionRefusal?.count===a.count&&q.pose.dryMotionRefusal?.action===a.action&&q.custody.dryWitness.parent!==null;}""",
                    arg={"count":count,"action":"grossDrag" if key=="gross" else "rotateDrag"})
                assert audit(page)["custody"]["dryWitness"]["parent"]["serial"]==parent["serial"]
            dry_optical_browser_exhibit(page)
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
            assert program_storage(page)==typed_raw
            page.screenshot(path=str(artifact/"legacy-isolated-comparator.png"))
            page.locator('.culture-strip [data-route="wedgeComparator"]').click();wait_ready(page,"phase-dry")
            assert state()==before
            returned=audit(page)["custody"]["accessories"]
            assert returned["settings"]=={"focusTick":0,"zoomTick":0,"pitchDeg":0,"yawDeg":0,"pivotLocked":True} and not returned["toolProtected"] and returned["observation"] is None
            page.set_viewport_size({"width":390,"height":844});wait_ready(page,"phase-dry")
            expect(stage(page)).to_be_visible()
            expect(page.locator('.culture-strip [data-route="wedgeComparator"]')).to_be_visible()
            fast_evidence(page,"narrow","phase-dry")
            assert program_storage(page)==typed_raw and audit(page)["custody"]["program"]["status"]=="dry-no-memory"
            expect(page.locator('.culture-strip [data-route="wedgeProgramExport"]')).to_be_hidden()
            page.screenshot(path=str(artifact/"metric-narrow.png"))
            assert not errors,errors
            context_intact(page)
            dry.close()
            native_programme_loss_exhibit(browser,typed_raw)
            browser.close()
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
        "reportedStartupContextRecoveries":context_recoveries,"headful":os.environ.get("BTS_HEADFUL")=="1",
        "intentionalNativeWebGLLossVerified":True,"explicitInstalledOwner":args.installed_owner},indent=2))
    print("Production Palace native 08-02 Fast route physical coarse/collar and optical knobs/lever, held loss/view cancellation, blocked sweep, parked reload, bond/custody, dry inspection/refusal, route travel and isolated comparator passed (desktop/narrow); reported startup context recoveries:",context_recoveries)
else:
    print("Separate actual explicit scenery restoration verified in this software-rendered context.")
