"""Isolated Stage B actual browser draft. Never installs public code.
The exact Stage A runner is transformed only at explicit custody/reopen
boundaries. Existing geometry, source ray, crop, diagnostics and deadline
predicates are retained. No actual browser result is claimed by self-test.
"""
import argparse
import collections
import hashlib
import importlib.util
import json
import math
import os
from pathlib import Path
import subprocess
import time
import traceback

ROOT=Path(__file__).resolve().parents[3]
FIXTURE="tests/browser-fixtures/08-02-12-01"
STAGE_A=Path(__file__).with_name("test-same-body-receiver-browser.py")
STAGE_A_SHA="56e0153486c57cb0595f20905ecce99260353469e8400103870ad27be4ad58dc"
QA="/__qa-handoff__/";REOPEN=QA+"reopen.html";PAD_KEY="__qa_stage_b_quota_padding__"
MODES=("candidate","original-row","stale","loss","quota-dispatch","quota-seat")
def load(p,n):
    spec=importlib.util.spec_from_file_location(n,p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
a=load(STAGE_A,"exact_stage_a");projection=load(ROOT/FIXTURE/"stage_b_browser_projection.py","isolated_stage_b_projection")
def sha(b):return hashlib.sha256(b).hexdigest()
assert sha(STAGE_A.read_bytes())==STAGE_A_SHA
KEY=a.KEY
def u16(s):return a.u16(s)
def strict_same(a,b):return json.dumps(a,ensure_ascii=False,separators=(",",":"),allow_nan=False)==json.dumps(b,ensure_ascii=False,separators=(",",":"),allow_nan=False)
def v2_record(raw,removed,sequence):
    # Independent parsed receipt, never a source writer or acceptance token.
    # Exact original v1 text is retained separately, not reserialized.
    try:
        if type(raw) is not str or type(sequence) is not int or sequence not in (1,2):return False
        d=json.loads(raw);s=json.loads(removed);c=d["custody"]
        if set(d)!={"schema","activeRun","programBank","custody"} or d["schema"]!="bts.ks4523d.station.v2" or not strict_same(d["activeRun"],s["activeRun"]) or not strict_same(d["programBank"],s["programBank"]):return False
        source_sha=u16(removed);model="50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c"
        sample="package-fanout-01";geo=a.GEOMETRY_SHA;scope="cooperating-local-virtual-custody-v1"
        events=[]
        for i,(action,actor,old,new,owner0,owner1) in enumerate((("dispatch","08-02","08-02:home-tray","12-01:transfer-tray","08-02","virtual-transfer-tray"),("seat","12-01","12-01:transfer-tray","img-12-01","virtual-transfer-tray","12-01"))[:sequence],1):
            events.append({"sequence":i,"action":action,"actor":actor,"from":old,"to":new,"ownerBefore":owner0,"ownerAfter":owner1,"sampleId":sample,"sourceRevision":1,"sourceModelSha256":model,"sourceRawSha256":source_sha,"geometrySha256":geo,"scope":scope,"virtualRecordOnly":True,"actualInputVerified":False,"operationQualified":False})
        expected={"schema":"bts.08-02-12-01-live-custody-journal.v1","scope":scope,"sourceRaw":removed,"sourceRawSha256":source_sha,"geometrySha256":geo,"sourceModelSha256":model,"sampleId":sample,"sourceRevision":1,
          "sequence":sequence,"seat":events[-1]["to"],"owner":events[-1]["ownerAfter"],"complete":False,"events":events,
          "receiver":{"stationId":"12-01","seatedInRecord":sequence==2,"inspectionSequence":None,"actualFitVerified":False,"actualInputVerified":False,"opticalImage":None,"actualRetentionVerified":False,"operationQualified":False}}
        return strict_same(c,expected)
    except (TypeError,ValueError,KeyError):return False
def chain_valid(events,origin,mounted,removed,dispatch,seat,mode):
    if mode not in MODES:return False
    expected=[("domStorageItemAdded",None,mounted)]
    if mode!="original-row":expected.append(("domStorageItemUpdated",mounted,removed))
    if mode not in ("original-row","quota-dispatch"):
        if not v2_record(dispatch,removed,1):return False
        expected.append(("domStorageItemUpdated",removed,dispatch))
    if mode=="candidate":
        if not v2_record(seat,removed,2):return False
        expected.append(("domStorageItemUpdated",dispatch,seat))
    if mode=="stale":expected.append(("domStorageItemUpdated",dispatch,dispatch+" "))
    actual=[];padding=[];padding_started=False
    for e in events:
        q=e.get("event",{});o=q.get("storageId",{})
        if o.get("isLocalStorage") is not True or o.get("securityOrigin")!=origin:return False
        if q.get("key")==KEY:
            if padding_started:return False
            actual.append((e.get("kind"),q.get("oldValue"),q.get("newValue")))
        elif q.get("key")==PAD_KEY and mode.startswith("quota-"):
            # Every actual CDP event remains recorded. Only the explicit
            # opaque quota setup key is compressed to exact hash/length.
            padding_started=True;padding.append(e)
        else:return False
    if actual!=expected:return False
    if mode.startswith("quota-"):
        if not padding or len(padding)>26 or padding[0]["kind"]!="domStorageItemAdded" or padding[-1]["kind"]!="domStorageItemRemoved":return False
        prior=None
        for i,row in enumerate(padding):
            q=row["event"];old=q.get("oldValue");new=q.get("newValue");kind=row["kind"]
            if kind!=("domStorageItemAdded" if i==0 else "domStorageItemRemoved" if i==len(padding)-1 else "domStorageItemUpdated"):return False
            # CDP DOMStorageItemRemoved carries key/storageId, not old/new.
            if kind=="domStorageItemRemoved":
                if prior is None or new is not None or ("oldValue" in q and old!=prior):return False
                prior=None;continue
            if old!=prior or new is None:return False
            if new is not None:
                if type(new) is not dict or type(new.get("length")) is not int or not 0<new["length"]<=8*1024*1024 or new.get("opaque") is not True:return False
                if new.get("sha256")!=u16("X"*new["length"]):return False
            prior=new
        if prior is not None:return False
    return True
def terminal_prefix(events,origin,mounted,removed,dispatch,seat,mode,quota=None):
    """Classify actual observed prefix; never invent or remove an event."""
    if mode not in MODES:return "invalid"
    expected=[("domStorageItemAdded",None,mounted)]
    if mode!="original-row":expected.append(("domStorageItemUpdated",mounted,removed))
    if mode not in ("original-row","quota-dispatch"):
        if not v2_record(dispatch,removed,1):return "invalid"
        expected.append(("domStorageItemUpdated",removed,dispatch))
    if mode=="candidate":
        if not v2_record(seat,removed,2):return "invalid"
        expected.append(("domStorageItemUpdated",dispatch,seat))
    if mode=="stale":expected.append(("domStorageItemUpdated",dispatch,dispatch+" "))
    padded=mode.startswith("quota-")
    try:
        writes=0
        if padded:
            attempts=quota["attempts"];failures=quota["quotaFailures"];length=quota["length"]
            if any(type(x) is not int for x in (attempts,failures,length)) or not (0<failures<attempts<=25 and 0<length<=8*1024*1024):return "invalid"
            writes=attempts-failures
        terminal_count=len(expected)+(writes+1 if padded else 0)
        if type(events) is not list or len(events)>terminal_count:return "invalid"
        prior=None;previous_time=None
        for i,row in enumerate(events):
            q=row["event"];o=q["storageId"];kind=row["kind"];t=row["observed"]
            if type(t) not in (int,float) or not math.isfinite(t) or (previous_time is not None and t<previous_time):return "invalid"
            previous_time=t
            if o.get("isLocalStorage") is not True or o.get("securityOrigin")!=origin or o.get("storageKey")!=origin+"/":return "invalid"
            if i<len(expected):
                if q.get("key")!=KEY or (kind,q.get("oldValue"),q.get("newValue"))!=expected[i]:return "invalid"
                continue
            if not padded or q.get("key")!=PAD_KEY:return "invalid"
            n=i-len(expected);old=q.get("oldValue");new=q.get("newValue")
            if n==writes:
                if kind!="domStorageItemRemoved" or prior is None or prior["length"]!=length or new is not None or ("oldValue" in q and old!=prior):return "invalid"
                continue
            if kind!=("domStorageItemAdded" if n==0 else "domStorageItemUpdated") or old!=prior:return "invalid"
            if type(new) is not dict or type(new.get("length")) is not int or not 0<new["length"]<=length or new.get("opaque") is not True:return "invalid"
            if prior is not None and new["length"]<=prior["length"]:return "invalid"
            if new.get("sha256")!=u16("X"*new["length"]):return "invalid"
            if n==writes-1 and new["length"]!=length:return "invalid"
            prior=new
        if len(events)!=terminal_count:return "waiting"
        return "complete" if chain_valid(events,origin,mounted,removed,dispatch,seat,mode) else "invalid"
    except (KeyError,TypeError,ValueError,OverflowError):return "invalid"

def terminal_observer_barrier(events,cdp,peer,origin,want,mounted,removed,dispatch,seat,mode,deadline,rec,save):
    # Actual read-only protocol round trips pump Playwright's native CDP
    # callbacks; no storage/source retry, fake event, or timing relaxation.
    import copy
    start=time.monotonic();end=min(deadline,start+30);quota=rec.get("quotaSetup")
    evidence={"started":start,"deadline":end,"observations":[],"verified":False}
    rec["terminalStorageObserver"]=evidence
    def snapshot(label):
        now=time.monotonic();rows=copy.deepcopy(events);state=terminal_prefix(rows,origin,mounted,removed,dispatch,seat,mode,quota)
        evidence["observations"].append({"phase":label,"observed":now,"status":state,"events":rows})
        save()
        assert now<=end and time.monotonic()<=end and state!="invalid",(label,state)
        return state,rows
    def roundtrip(label):
        assert time.monotonic()<end
        t=time.monotonic()
        # The actual top-level disposable peer emitted this precise key in
        # each archived CDP receipt. Never query another storage partition.
        storage_id={"securityOrigin":origin,"storageKey":origin+"/","isLocalStorage":True}
        current=cdp.send("DOMStorage.getDOMStorageItems",{"storageId":storage_id})
        assert current=={"entries":[[KEY,want]]},current
        assert time.monotonic()<=end
        native=peer.evaluate("""async k=>({raw:Storage.prototype.getItem.call(localStorage,k),keys:Object.keys(localStorage),locks:await navigator.locks.query()})""",KEY)
        assert native=={"raw":want,"keys":[KEY],"locks":{"held":[],"pending":[]}},native
        evidence["observations"].append({"phase":label,"issued":t,"returned":time.monotonic(),"storageId":storage_id,"cdp":current,"native":native})
        return snapshot(label+"-callbacks")
    try:
        state,rows=snapshot("entry")
        while state=="waiting":
            state,rows=roundtrip("await-exact-prefix")
            if state=="waiting":time.sleep(min(.05,max(0,end-time.monotonic())))
        assert state=="complete"
        for i in range(2):
            state,after=roundtrip("terminal-readonly-"+str(i+1))
            assert state=="complete" and strict_same(after,rows)
        state,after=snapshot("at-assert")
        assert state=="complete" and strict_same(after,rows)
        assert time.monotonic()<=end
        evidence["verified"]=True
        return True
    except BaseException:
        evidence["verified"]=False
        raise
    finally:
        evidence["ended"]=time.monotonic();save()

def record_event(events,q,kind):
    # Keep exact source literals. Compression of large QA quota values is
    # lossless by construction (known repeated X + exact length + SHA).
    q=dict(q)
    if q.get("key")==PAD_KEY:
        for f in ("oldValue","newValue"):
            v=q.get(f)
            if type(v) is str:q[f]={"length":len(v),"sha256":u16(v),"opaque":not v.strip("X")}
    events.append({"kind":kind,"event":q,"observed":time.monotonic()})
def quota_fill(peer,prior):
    # Actual native Storage capacity, no prototype override or fake throw.
    # Bounded setup writes only the distinct disposable QA padding key.
    return peer.evaluate("""x=>{const ls=localStorage,get=Storage.prototype.getItem,set=Storage.prototype.setItem;
      if(get.call(ls,x.key)!==x.prior||ls.length!==1||get.call(ls,x.pad)!==null)throw Error('Wrong isolated quota setup');
      let lo=0,hi=8*1024*1024,attempts=0,quotaFailures=0;
      function test(n){attempts++;try{set.call(ls,x.pad,'X'.repeat(n));return true;}catch(e){if(e.name!=='QuotaExceededError')throw e;quotaFailures++;return false;}}
      if(test(hi))throw Error('Native quota not bounded by fixture cap');
      while(hi-lo>1){const n=Math.floor((lo+hi)/2);if(test(n))lo=n;else hi=n;}
      if(lo<=0||attempts>25||!quotaFailures||get.call(ls,x.key)!==x.prior||get.call(ls,x.pad)?.length!==lo)throw Error('Native quota setup not witnessed');
      return {length:lo,attempts,quotaFailures,prior:get.call(ls,x.key),keys:Object.keys(ls)};}""",{"key":KEY,"pad":PAD_KEY,"prior":prior})
def stageb_preflight(dist,mode,out):
    allowed,manifest=a.source_preflight(dist,"original-row" if mode=="original-row" else "candidate",out)
    overlays,pmanifest=projection.project(ROOT)
    for path,data in overlays.items():
        url=QA+path;assert url in allowed;allowed[url]=data
    old=allowed[a.HOME]
    assert old.count(b'content="disposable-stage-a"')==1 and old.count(b'<button id="close-fixture" disabled>')==1
    allowed[a.HOME]=old.replace(b'content="disposable-stage-a"',b'content="disposable-stage-b"').replace(
        b'One archived accepted teaching coupon, one source Remove, one inferred support and a proposed receiver row. The owner map, production laboratory, durable receiver custody, hardware, hand retention and optical measurements are not qualified.',
        b'One accepted teaching coupon and one source Remove; two separate typed local custody records. Proposed receiver geometry and inferred support only; no production, hardware retention or optics.').replace(
        b'<button id="carry-body" disabled>Carry same inferred support</button>',b'<button id="carry-body" disabled>Commit logical dispatch and carry same inferred support</button>').replace(
        b'<button id="close-fixture" disabled>',b'<button id="commit-seat" disabled>Commit nominal receiver logical record</button><button id="close-fixture" disabled>')
    for name in ("stage-b-browser-authority.mjs","stage-b-reopen.mjs"):
        allowed[QA+FIXTURE+"/"+name]=(ROOT/FIXTURE/name).read_bytes()
    allowed[REOPEN]=(ROOT/FIXTURE/"stage-b-reopen.html").read_bytes()
    a.save_json(out/"stage-b-projection-manifest.json",pmanifest)
    manifest={p:{"bytes":len(b),"sha256":sha(b)} for p,b in allowed.items()}
    a.save_json(out/"actual-served-source-manifest.json",manifest)
    return allowed,manifest

# Exact archived same-body index buffers (six boxes and one accepted ribbon).
# Reopened UUIDs must be new, but each normal draw must use these current rows.
BODY_INDEX_COUNTS={"7d2c65fffb490f18b89d5d949a36ac6fe37f052789bdc3ad49759abb3ecd0898":36,
                   "c32cc50fe9f8d09e31b66f0da1f445023887b5a3d7a2d10c8d91e61263d2921c":2460}
def reopen_draw_current(q,want,sequence,old_fingerprint):
    try:
        record=json.loads(want)["custody"];source=record["sourceRaw"]
        if not v2_record(want,source,sequence):return False
        if not (q["raw"]==want and q["rawSha256"]==u16(want) and
          q["sourceRawSha256"]==record["sourceRawSha256"]==u16(source) and
          q["geometrySha256"]==record["geometrySha256"]==a.GEOMETRY_SHA and
          type(q["sequence"]) is int and q["sequence"]==sequence and q["owner"]==record["owner"] and
          q["seat"]==record["seat"] and q["readOnly"] is True and q["logicalRecordOnly"] is True and
          q["actualPhysicalPlacement"] is False and q["actualSceneSeatVerified"] is False and
          q["operationQualified"] is False and q["actualLock"]=={"name":KEY,"mode":"exclusive"}):return False
        rows=q["fingerprint"];latest=q["latest"];draws=latest["bodyDraws"]
        if type(rows) is not list or type(draws) is not list or len(rows)!=7 or len(draws)!=7 or len(old_fingerprint)!=7:return False
        ids=("mesh","geometry","material")
        strip=lambda r:{k:v for k,v in r.items() if k not in ids}
        if not strict_same([strip(r) for r in rows],[strip(r) for r in old_fingerprint]):return False
        if any(type(r[k]) is not str or not r[k] for r in rows for k in ids):return False
        if len({r["mesh"] for r in rows})!=7 or len({r["geometry"] for r in rows})!=7 or len({r["material"] for r in rows})!=3:return False
        if not set(r["mesh"] for r in rows).isdisjoint(r["mesh"] for r in old_fingerprint):return False
        expected={tuple(r[k] for k in ids):BODY_INDEX_COUNTS[r["index"]] for r in rows}
        actual=set()
        for d in draws:
            k=tuple(d[k] for k in ids)
            if k not in expected or k in actual or type(d["count"]) is not int or d["count"]!=1:return False
            if type(d["indices"]) is not list or len(d["indices"])!=1 or type(d["indices"][0]) is not int or d["indices"][0]!=expected[k]:return False
            actual.add(k)
        return (actual==set(expected) and type(latest["totalCalls"]) is int and latest["totalCalls"]==7 and
                type(latest["totalTriangles"]) is int and latest["totalTriangles"]==sum(expected.values())//3)
    except (TypeError,ValueError,KeyError):return False

def fresh_readonly_reopen(context,peer,observe_page,origin,want,sequence,old_fingerprint,cap,nonblank,capture_geometry,out,deadline,save,rec,expect_refused=False):
    # Truly fresh page, same isolated browser context/origin/native
    # Storage. No raw supplied to the page, no seed or second writer.
    def timeout(n):return min(n,max(1,int((deadline-time.monotonic())*1000)))
    pg=context.new_page();observe_page(pg);pg.bring_to_front();pg.goto(origin+REOPEN,wait_until="domcontentloaded",timeout=timeout(30000))
    assert pg.evaluate("()=>localStorage.getItem("+json.dumps(KEY)+")")==want
    pg.locator("#open-record").click(timeout=timeout(30000))
    def read():return pg.evaluate("()=>window.stageBReopenQA?.audit()??null")
    def release_observed():
        end=min(deadline,time.monotonic()+30)
        while time.monotonic()<end:
            q=peer.evaluate("async()=>await navigator.locks.query()")
            if q=={"held":[],"pending":[]}:break
            time.sleep(.1)
        assert q=={"held":[],"pending":[]}
        actual=peer.evaluate("""async k=>{let got=null;await navigator.locks.request(k,{mode:'exclusive',ifAvailable:true},l=>{got=l&&{name:l.name,mode:l.mode}});return {got,raw:localStorage.getItem(k),query:await navigator.locks.query()}}""",KEY)
        assert actual=={"got":{"name":KEY,"mode":"exclusive"},"raw":want,"query":{"held":[],"pending":[]}}
        rec["peerAfterReopenClose"]=actual;save()

    def wait(p,after=0):
        end=min(deadline,time.monotonic()+180)
        while time.monotonic()<end:
            q=read()
            if q and p(q):return q
            time.sleep(.12)
        raise AssertionError(("Actual read-only reopen deadline",read()))
    if expect_refused:
        q=wait(lambda q:q["closed"] and q["refused"])
        assert q["opened"] is False and q["canvasCount"]==0 and q["bodyChildren"]==0 and q["raw"]==want and q["errors"]==[] and q["leaseObservedActive"] is False
        rec["reopenRefused"]=q;pg.close();assert pg.is_closed();release_observed();save();return
    def healthy(q):return q["ready"] and not q["busy"] and q["leaseObservedActive"] and q["contextHealthy"] and q["sameCanvas"] and q["sameContext"] and q["canvasCount"]==1 and q["iframeCount"]==0 and q["visible"] and q["sceneChildren"]==1 and q["bodyChildren"]==7 and q["latest"] and q["latest"]["serial"]==q["frame"] and len(q["latest"]["bodyDraws"])==7 and q["errors"]==[] and reopen_draw_current(q,want,sequence,old_fingerprint)
    q=wait(lambda q:healthy(q) and q["frame"]>=3)
    assert q["raw"]==want and q["rawSha256"]==u16(want) and q["sequence"]==sequence and q["seat"]==("12-01:transfer-tray" if sequence==1 else "img-12-01") and q["actualLock"]=={"name":KEY,"mode":"exclusive"}
    assert q["readOnly"] is True and q["logicalRecordOnly"] is True and q["actualPhysicalPlacement"] is False and q["actualSceneSeatVerified"] is False and q["operationQualified"] is False
    rows=q["fingerprint"];assert len(rows)==len(old_fingerprint)==7
    strip=lambda r:{k:v for k,v in r.items() if k not in ("mesh","geometry","material")}
    assert [strip(r) for r in rows]==[strip(r) for r in old_fingerprint]
    assert len({r["mesh"] for r in rows})==len({r["geometry"] for r in rows})==7 and len({r["material"] for r in rows})==3
    assert set(r["mesh"] for r in rows).isdisjoint(r["mesh"] for r in old_fingerprint)
    deny=peer.evaluate("""async k=>{let got=null;await navigator.locks.request(k,{mode:'exclusive',ifAvailable:true},l=>{got=!!l});return {got,raw:localStorage.getItem(k)}}""",KEY)
    assert deny=={"got":False,"raw":want}
    pg.locator("#stage canvas").scroll_into_view_if_needed(timeout=timeout(15000))
    q=wait(lambda x:healthy(x) and x["frame"]>=q["frame"]+2);g=capture_geometry(q);assert g
    png=pg.screenshot(path=str(out/"08-fresh-read-only-record.png"),timeout=timeout(30000))
    after=wait(lambda x:healthy(x) and x["frame"]>=q["frame"]+2)
    assert capture_geometry(after)==g and after["raw"]==q["raw"] and after["fingerprint"]==rows and after["latest"]["cameraMatrix"]==q["latest"]["cameraMatrix"] and after["latest"]["projection"]==q["latest"]["projection"]
    pix=cap(png,q["viewport"],g["points"]);assert nonblank(pix),pix
    rec["reopen"]={"before":q,"after":after,"peerDenied":deny,"pngSha256":sha(png),"pixelEvidence":pix};save()
    pg.locator("#close-record").click(timeout=timeout(30000))
    closed=wait(lambda q:q["closed"])
    c=closed["closeReceipt"];assert closed["raw"]==want and c["reason"]=="trusted-explicit-close" and c["bodyDetached"] and c["meshesDetached"] and c["canvasDetached"] and c["sceneChildren"]==0 and c["errors"]==[]
    assert collections.Counter(r["kind"] for r in c["resources"])=={"accepted-body-geometry":7,"accepted-body-material":3,"neutral-illumination":1} and all(r["count"]==1 for r in c["resources"])
    rec["reopenClosed"]=closed;pg.close();assert pg.is_closed();release_observed();save()

# Exact Stage A runner source reused without modifying that file. Every
# replaced span is explicit; source inspection and pure checks see both.
def build_runner():
    old=STAGE_A.read_text();s=old[old.index("def test_browser(args):"):old.index("def await_storage_events(")];original=s;rows=[]
    def rep(x,y):
        nonlocal s
        s=projection.stage_a.replace(s,x,y,rows)
    rep("mounted=(ROOT/ARCHIVE).read_bytes().decode(\"utf8\");removed=None;origin", "mounted=(ROOT/ARCHIVE).read_bytes().decode(\"utf8\");removed=None;dispatch=None;seat=None;origin")
    rep('source_preflight(dist,args.mode,out)','stageb_preflight(dist,args.mode,out)')
    rep('cdp=context.new_cdp_session(page);cdp.send("DOMStorage.enable")','cdp=context.new_cdp_session(peer);cdp.send("DOMStorage.enable")')
    rep('lambda q,kind=kind:storage_events.append({"kind":kind,"event":q,"observed":time.monotonic()})','lambda q,kind=kind:record_event(storage_events,q,kind)')
    rep('Actual disposable same-scene source Remove and nominal visual carrier only; no durable receiver custody, physical, optical, live Palace or XR qualification.','Actual local native Storage logical dispatch and nominal seat records; no physical placement, optics, live Palace or XR qualification.')
    start=s.index('                    if args.mode=="stale":\n')
    end=s.index('                rec["closed"]=closed;',start)
    segment=s[start:end]
    # Preserve exact established full path/fingerprint/physical-limit
    # assertions, before typed "seat" record commit even if it quota-fails.
    check=segment[segment.index('                            full=audit(True);'):segment.index('                            page.locator("#close-fixture")')]
    check=check.replace('rec["seated"]=full','rec["nominalPreview"]=full').replace('full["raw"]==removed','full["raw"]==dispatch')
    check="\n".join(line[4:] for line in check.splitlines())+"\n"
    new='''                    page.locator("#extract-body").click(timeout=bounded(30000))
                    a=wait("actual bounded source extraction",lambda q:q["phase"]=="source-home",local_cap=420)
                    capture("04-source-home-same-support")
                    a=click("settle-source",lambda q:q["phase"]=="source-ready-to-carry",420)
                    if args.mode=="quota-dispatch":
                        rec["quotaSetup"]=quota_fill(peer,removed);save()
                        page.locator("#carry-body").click(timeout=bounded(30000))
                        closed=wait("actual native dispatch quota refusal",lambda q:q["disposed"] is True,allow_closed=True)
                        assert closed["raw"]==removed and closed["steps"]==363 and closed["binding"]["custodyAttempts"]==1 and closed["binding"]["custodyWrites"]==0 and closed["binding"]["custodyFailure"]["name"]=="QuotaExceededError"
                        assert closed["custodyReceipts"][-1]["nativeErrorName"]=="QuotaExceededError" and closed["custodyReceipts"][-1]["unknownCommit"] is False
                    else:
                        page.locator("#carry-body").click(timeout=bounded(30000))
                        a=wait("actual typed dispatch and natural carry",lambda q:q["binding"]["custodyConfirmed"]==1 and q["phase"] in ("carry","carry-inspection"),local_cap=180)
                        dispatch=a["raw"];assert v2_record(dispatch,removed,1) and a["binding"]["custodyAttempts"]==1 and a["binding"]["custodyWrites"]==1 and a["sourceWrites"]==1
                        assert a["custodyReceipts"][-1]["nativeStorageReadback"] is True;rec["actualDispatch"]=a;save()
                        if args.mode=="loss":
                            a=wait("actual moving carrier after logical dispatch",lambda q:q["phase"]=="carry" and q["steps"]>=365,local_cap=100)
                            loss=page.evaluate("""()=>{const c=document.querySelector('#stage canvas'),g=c.getContext('webgl2'),e=g.getExtension('WEBGL_lose_context');if(!e)return {available:false};e.loseContext();return {available:true,lost:g.isContextLost()}}""")
                            assert loss=={"available":True,"lost":True};rec["actualRequestedGraphicsLoss"]=loss
                            closed=wait("actual trusted loss retirement",lambda q:q["disposed"] is True and len(q["losses"])==1,allow_closed=True)
                            assert closed["losses"][0]["trusted"] is True and closed["losses"][0]["actualLost"] is True and closed["raw"]==dispatch and closed["sourceWrites"]==1 and closed["binding"]["custodyWrites"]==1
                        else:
                            a=wait("actual bounded carry inspection pause",lambda q:q["phase"]=="carry-inspection",local_cap=720)
                            assert a["carryCount"]==500 and a["midPaused"] is True
                            capture("05-mid-route-same-body")
                            if args.mode=="stale":
                                q=peer.evaluate("""x=>{const old=localStorage.getItem(x.key);if(old!==x.raw)throw new Error('Wrong stale fixture raw');Storage.prototype.setItem.call(localStorage,x.key,old+' ');return localStorage.getItem(x.key)}""",{"key":KEY,"raw":dispatch})
                                assert q==dispatch+" ";rec["explicitNoncooperatingPeerLiteral"]=q
                                closed=wait("actual stale tray retirement",lambda q:q["disposed"] is True,allow_closed=True)
                                assert closed["raw"]==q and closed["steps"]==863 and closed["cleanup"]["reason"]=="actual-storage-literal-changed" and closed["binding"]["custodyWrites"]==1
                            else:
                                page.locator("#resume-carrier").click(timeout=bounded(30000))
                                a=wait("actual bounded receiver landing",lambda q:q["phase"]=="receiver-landing",local_cap=720)
                                capture("06-receiver-landing")
                                page.locator("#seat-body").click(timeout=bounded(30000))
                                a=wait("actual bounded candidate nominal preview",lambda q:q["phase"]=="receiver-preview" and q["steps"]==1783,local_cap=420)
                                capture("07-receiver-nominal-preview")
'''
    # check was originally indented 28 spaces, new path requires 32.
    new+="\n".join("        "+line for line in check.splitlines())+"\n"
    new+='''                                assert full["binding"]["custodyConfirmed"]==1 and full["binding"]["custodyWrites"]==1 and full["phase"]=="receiver-preview"
                                assert all(q["custodySequence"]==(0 if i<363 else 1) and q["custodyWrites"]==(0 if i<363 else 1) and q["custodyRawSha256"]==u16(removed if i<363 else dispatch) for i,q in enumerate(full["stepTrace"]))
                                if args.mode=="quota-seat":
                                    rec["quotaSetup"]=quota_fill(peer,dispatch);save()
                                    page.locator("#commit-seat").click(timeout=bounded(30000))
                                    closed=wait("actual native seat quota refusal",lambda q:q["disposed"] is True,allow_closed=True)
                                    assert closed["raw"]==dispatch and closed["steps"]==1783 and closed["binding"]["custodyAttempts"]==2 and closed["binding"]["custodyWrites"]==1 and closed["binding"]["custodyFailure"]["name"]=="QuotaExceededError"
                                    assert closed["custodyReceipts"][-1]["nativeErrorName"]=="QuotaExceededError" and closed["custodyReceipts"][-1]["unknownCommit"] is False
                                else:
                                    a=click("commit-seat",lambda q:q["phase"]=="receiver-seated" and q["binding"]["custodyConfirmed"]==2,180);seat=a["raw"]
                                    assert v2_record(seat,removed,2) and a["binding"]["custodyAttempts"]==2 and a["binding"]["custodyWrites"]==2 and a["binding"]["actualLogicalSeatRecord"] is True
                                    assert a["sourceCounts"]==full["sourceCounts"] and a["steps"]==1783 and a["sourceWrites"]==1 and a["custodyReceipts"][-1]["nativeStorageReadback"] is True
                                    capture("07b-logical-receiver-record");rec["actualSeat"]=audit(True);save()
                                    page.locator("#close-fixture").click(timeout=bounded(30000));closed=wait("actual explicit fixture close",lambda q:q["disposed"] is True,allow_closed=True)
'''
    rep(segment,new)
    rep('want=mounted if args.mode=="original-row" else removed+" " if args.mode=="stale" else removed',
        'want=mounted if args.mode=="original-row" else removed if args.mode=="quota-dispatch" else dispatch+" " if args.mode=="stale" else seat if args.mode=="candidate" else dispatch')
    rep('rec["peerAfterClose"]=reacquired\n                assert await_storage_events(storage_events,origin,mounted,removed,args.mode,deadline)',
        '''rec["peerAfterClose"]=reacquired
                if args.mode.startswith("quota-"):
                    assert peer.evaluate("""x=>{if(localStorage.getItem(x.key)!==x.want||localStorage.getItem(x.pad)===null)throw Error('Quota raw drift');Storage.prototype.removeItem.call(localStorage,x.pad);return localStorage.getItem(x.key)}""",{"key":KEY,"pad":PAD_KEY,"want":want})==want
                # Close the actual original source page before any fresh
                # read-only visual. Stable peer CDP remains attached.
                old_fp=rec["terminalAudit"]["initialFingerprint"]
                page.close();assert page.is_closed();rec["originalPageClosed"]=True
                if args.mode in ("candidate","loss","quota-seat","stale"):
                    fresh_readonly_reopen(context,peer,observe_page,origin,want,2 if args.mode=="candidate" else 1,old_fp,cap,nonblank,capture_geometry,out,deadline,save,rec,expect_refused=args.mode=="stale")
                assert terminal_observer_barrier(storage_events,cdp,peer,origin,want,mounted,removed,dispatch,seat,args.mode,deadline,rec,save)
                assert chain_valid(storage_events,origin,mounted,removed,dispatch,seat,args.mode)''')
    rep('storage_events_valid(storage_events,origin,mounted,removed,args.mode))','chain_valid(storage_events,origin,mounted,removed,dispatch,seat,args.mode))')
    projection.inverse(s,original,rows)
    compile(s,"<exact-stage-b-runner>","exec")
    return s,rows

def local_server(allowed,observed):
    # Exact Stage A HTTP server; add only reopened HTML MIME/CSP route.
    old=STAGE_A.read_text();s=old[old.index("def local_server(allowed,observed):"):old.index("def storage_events_valid(")];original=s
    rows=[];s=projection.stage_a.replace(s,"(HOME,PEER,SOURCE_08,SOURCE_V12)","(HOME,PEER,REOPEN,SOURCE_08,SOURCE_V12)",rows)
    s=projection.stage_a.replace(s,"(HOME,PEER)","(HOME,PEER,REOPEN)",rows);projection.inverse(s,original,rows)
    ns=dict(vars(a));ns["REOPEN"]=REOPEN;exec(compile(s,"<exact-stage-b-http>","exec"),ns);return ns["local_server"](allowed,observed)

def pure_custody_receipts():
    # Actual archived source literal and existing authoritative reducer +
    # frozen typed codec. Only resolve its three import specifiers to
    # local exact public source URIs; this is structural replay, no writer.
    import base64
    codec=projection.stage_a.read_inputs(ROOT)[projection.BASE+"station-custody-live-codec.mjs"];resolved=codec
    for name in ("coupon-inspection-handoff.mjs","session.mjs","program.mjs"):
        old="from './"+name+"'";new="from '"+(ROOT/projection.BASE/name).as_uri()+"'"
        assert resolved.count(old)==1;resolved=resolved.replace(old,new)
    data_url="data:text/javascript;base64,"+base64.b64encode(resolved.encode()).decode()
    code="""import {readFileSync} from 'node:fs';
import {restoreSession,advanceSession,snapshotSession,STATION_SAVE_SCHEMA} from './public/equipment-prototypes/08-02/current/session.mjs';
import {restoreBank} from './public/equipment-prototypes/08-02/current/program.mjs';
import {exactRawSha256} from './public/equipment-prototypes/08-02/current/coupon-inspection-handoff.mjs';
const {openLiveCustodyEnvelope,proposeLiveCustodyTransition}=await import("""+json.dumps(data_url)+""");
const mounted=readFileSync("""+json.dumps(str(ROOT/a.ARCHIVE))+""",'utf8'),e=JSON.parse(mounted),live=restoreSession(e.activeRun),r=advanceSession(live,{type:'mount',now:10000001});
if(!r.ok)throw Error('Exact original reducer refused');
const removed=JSON.stringify({schema:STATION_SAVE_SCHEMA,activeRun:snapshotSession(r.session),programBank:restoreBank(e.programBank)});
let state=await openLiveCustodyEnvelope(removed,await exactRawSha256(removed)),out={mounted,removed};
for(const action of ['dispatch','seat']){
 const plan=state.source,q={action,actor:action==='dispatch'?'08-02':'12-01',expectedRaw:state.raw,expectedRawSha256:state.rawSha256,expectedSequence:state.sequence,expectedOwner:state.owner,
 sampleId:plan.source.sampleId,sourceRevision:plan.source.revision,sourceRawSha256:plan.sourceRawSha256,geometrySha256:plan.geometrySha256,sourceModelSha256:plan.source.modelSha256};
 const next=await proposeLiveCustodyTransition(state,q);if(!next.ok||next.durable||next.storageWrites!==0)throw Error(next.message??'Structural codec refused');
 state=next.state;out[action]=state.raw;
}
console.log(JSON.stringify(out));
"""
    r=subprocess.run(["node","--input-type=module"],cwd=ROOT,input=code.encode(),capture_output=True);assert r.returncode==0,r.stderr.decode()
    out=json.loads(r.stdout);mounted,removed,dispatch,seat=(out[k] for k in ("mounted","removed","dispatch","seat"))
    assert a.immutable_run(mounted,removed) and v2_record(dispatch,removed,1) and v2_record(seat,removed,2)
    for mutate in (
      lambda d:d["custody"].__setitem__("sequence",True),
      lambda d:d["custody"].__setitem__("sourceRaw",removed+" "),
      lambda d:d["custody"].__setitem__("geometrySha256","0"*64),
      lambda d:d["custody"]["events"][0].__setitem__("actualInputVerified",True),
      lambda d:d["custody"]["events"][0].__setitem__("actor","12-01"),
      lambda d:d["custody"]["receiver"].__setitem__("actualFitVerified",True),
      lambda d:d["programBank"].__setitem__("revision",2),
      lambda d:d["activeRun"].__setitem__("revision",2)):
        d=json.loads(dispatch);mutate(d);assert not v2_record(json.dumps(d),removed,1)
    origin="http://127.0.0.1:54321"
    def event(kind,old,new,key=KEY):
        q={"storageId":{"isLocalStorage":True,"securityOrigin":origin,"storageKey":origin+"/"},"key":key}
        if old is not None:q["oldValue"]=old
        if new is not None:q["newValue"]=new
        ls=[];record_event(ls,q,kind);return ls[0]
    se=[event("domStorageItemAdded",None,mounted)];rm=se+[event("domStorageItemUpdated",mounted,removed)]
    ds=rm+[event("domStorageItemUpdated",removed,dispatch)];st=ds+[event("domStorageItemUpdated",dispatch,seat)]
    padding=[event("domStorageItemAdded",None,"X"*7,PAD_KEY),event("domStorageItemUpdated","X"*7,"X"*11,PAD_KEY),event("domStorageItemRemoved",None,None,PAD_KEY)]
    for mode,rows in (("candidate",st),("original-row",se),("loss",ds),("stale",ds+[event("domStorageItemUpdated",dispatch,dispatch+" ")]),("quota-dispatch",rm+padding),("quota-seat",ds+padding)):
        assert chain_valid(rows,origin,mounted,removed,dispatch,seat,mode),mode
        assert not chain_valid(rows+[event("domStorageItemUpdated",dispatch,seat)],origin,mounted,removed,dispatch,seat,mode)
    assert not chain_valid(st[:2]+st[3:],origin,mounted,removed,dispatch,seat,"candidate")
    bad=json.loads(json.dumps(padding));bad[0]["event"]["newValue"]["sha256"]="0"*64
    assert not chain_valid(rm+bad,origin,mounted,removed,dispatch,seat,"quota-dispatch")
    assert not chain_valid(rm+padding[:-1],origin,mounted,removed,dispatch,seat,"quota-dispatch")
    assert not chain_valid(se+padding+rm[1:],origin,mounted,removed,dispatch,seat,"quota-dispatch")
    assert not chain_valid(rm+padding+padding,origin,mounted,removed,dispatch,seat,"quota-dispatch")
    assert not chain_valid(rm+padding,origin,mounted,removed,dispatch,seat,"loss")
    # Synthetic audit fields around genuine archived index count/hash census,
    # paired with the actual native Node codec results above (not browser evidence).
    import copy
    old_rows=[{"mesh":f"old-{i}","geometry":f"old-g-{i}","material":f"old-m-{i%3}",
               "index":list(BODY_INDEX_COUNTS)[int(i==4)]} for i in range(7)]
    rows=[dict(r,mesh=f"new-{i}",geometry=f"new-g-{i}",material=f"new-m-{i%3}") for i,r in enumerate(old_rows)]
    draws=[dict(mesh=r["mesh"],geometry=r["geometry"],material=r["material"],count=1,indices=[BODY_INDEX_COUNTS[r["index"]]]) for r in rows]
    for seq,want in ((1,dispatch),(2,seat)):
        c=json.loads(want)["custody"]
        q={**{k:c[k] for k in ("owner","seat","sourceRawSha256","geometrySha256","sequence")},
           "raw":want,"rawSha256":u16(want),"readOnly":True,"logicalRecordOnly":True,"actualPhysicalPlacement":False,
           "actualSceneSeatVerified":False,"operationQualified":False,"actualLock":{"name":KEY,"mode":"exclusive"},
           "fingerprint":rows,"latest":{"bodyDraws":draws,"totalCalls":7,"totalTriangles":sum(d["indices"][0] for d in draws)//3}}
        assert reopen_draw_current(q,want,seq,old_rows)
        for mutate in (
          lambda x:x["latest"].__setitem__("bodyDraws",[x["latest"]["bodyDraws"][0]]*7),
          lambda x:x["latest"]["bodyDraws"][1].__setitem__("geometry","wrong"),
          lambda x:x["latest"]["bodyDraws"][1].__setitem__("material","wrong"),
          lambda x:x["latest"]["bodyDraws"][1].__setitem__("count",True),
          lambda x:x["latest"]["bodyDraws"][1].__setitem__("count",2),
          lambda x:x["latest"]["bodyDraws"][1].__setitem__("indices",[3]),
          lambda x:x["latest"].__setitem__("totalCalls",8),
          lambda x:x["latest"].__setitem__("totalTriangles",9000),
          lambda x:x.__setitem__("owner","08-02"),
          lambda x:x.__setitem__("sourceRawSha256","0"*64),
          lambda x:x.__setitem__("geometrySha256","0"*64),
          lambda x:x.__setitem__("rawSha256","0"*64),
          lambda x:x.__setitem__("raw",want+" "),
          lambda x:x.__setitem__("sequence",True),
          lambda x:x["fingerprint"][1].__setitem__("geometry",x["fingerprint"][0]["geometry"])):
            bad=copy.deepcopy(q);mutate(bad);assert not reopen_draw_current(bad,want,seq,old_rows)
    # Delayed event delivery only: synthetic transport, exact native
    # readback-shaped receipts and original codec-generated raw.
    quota={"length":11,"attempts":3,"quotaFailures":1}
    good=rm+padding
    for i in range(len(good)):
        assert terminal_prefix(good[:i],origin,mounted,removed,None,None,"quota-dispatch",quota)=="waiting"
    assert terminal_prefix(good,origin,mounted,removed,None,None,"quota-dispatch",quota)=="complete"
    for i in range(len(good)):
        bad=copy.deepcopy(good);bad[i]["event"]["storageId"]["storageKey"]="https://foreign-partition.invalid/"
        assert terminal_prefix(bad[:i+1],origin,mounted,removed,None,None,"quota-dispatch",quota)=="invalid"
        assert terminal_prefix(bad,origin,mounted,removed,None,None,"quota-dispatch",quota)=="invalid"
    for bad in (good+[good[-1]],good[:2]+good[3:],good[:1]+good[2:],good[:3]+[good[2]],good[:2]+[good[-1]],se+padding+rm[1:]):
        assert terminal_prefix(bad,origin,mounted,removed,None,None,"quota-dispatch",quota)=="invalid"
    for mode,actual in (("candidate",st),("original-row",se),("loss",ds),("stale",ds+[event("domStorageItemUpdated",dispatch,dispatch+" ")]),("quota-seat",ds+padding)):
        actual_quota=quota if mode=="quota-seat" else None
        assert terminal_prefix(actual,origin,mounted,removed,dispatch,seat,mode,actual_quota)=="complete"
        assert terminal_prefix(actual[:-1],origin,mounted,removed,dispatch,seat,mode,actual_quota)=="waiting"
        for i in range(len(actual)):
            for foreign in ("https://foreign-partition.invalid/",None,origin):
                bad=copy.deepcopy(actual);o=bad[i]["event"]["storageId"]
                if foreign is None:del o["storageKey"]
                else:o["storageKey"]=foreign
                assert terminal_prefix(bad[:i+1],origin,mounted,removed,dispatch,seat,mode,actual_quota)=="invalid"
                assert terminal_prefix(bad,origin,mounted,removed,dispatch,seat,mode,actual_quota)=="invalid"
    # Test actual barrier function protocol ordering with synthetic transport
    # only. Missing event is supplied once during first native read-only call.
    import types
    pending=copy.deepcopy(good[:-1]);rec={"quotaSetup":quota};calls=[]
    def cdpsend(method,args):
        calls.append("cdp");assert method=="DOMStorage.getDOMStorageItems" and args=={"storageId":{"securityOrigin":origin,"storageKey":origin+"/","isLocalStorage":True}}
        if len(calls)==1:pending.append(copy.deepcopy(good[-1]))
        return {"entries":[[KEY,removed]]}
    def native(query,key):
        calls.append("peer");assert key==KEY
        return {"raw":removed,"keys":[KEY],"locks":{"held":[],"pending":[]}}
    assert terminal_observer_barrier(pending,types.SimpleNamespace(send=cdpsend),types.SimpleNamespace(evaluate=native),origin,removed,mounted,removed,None,None,"quota-dispatch",time.monotonic()+30,rec,lambda:None)
    assert calls==["cdp","peer"]*3 and rec["terminalStorageObserver"]["verified"]
    assert rec["terminalStorageObserver"]["observations"][0]["status"]=="waiting" and rec["terminalStorageObserver"]["observations"][-1]["status"]=="complete"
    # Late extra event on second terminal read-only round trip is refused.
    calls.clear();pending=copy.deepcopy(good);rec={"quotaSetup":quota}
    def extra(query,key):
        r=native(query,key)
        if len(calls)==4:pending.append(copy.deepcopy(good[-1]))
        return r
    try:
        terminal_observer_barrier(pending,types.SimpleNamespace(send=cdpsend),types.SimpleNamespace(evaluate=extra),origin,removed,mounted,removed,None,None,"quota-dispatch",time.monotonic()+30,rec,lambda:None)
        assert False,"Extra event incorrectly admitted"
    except AssertionError:assert not rec["terminalStorageObserver"]["verified"]
    print("Exact terminal prefix, synthetic transport callback completion/extra-event refusal PASS (not browser evidence).")
    print("Exact typed structural source-v2 replay, six actual-event-shaped chain predicates and tamper/quota negatives PASS (pure; no browser events).")

def self_test():
    a.pure_tests()
    pure_custody_receipts()
    projected,manifest=projection.project(ROOT)
    for p,b in projected.items():
        r=subprocess.run(["node","--input-type=module","--check"],input=b,capture_output=True);assert r.returncode==0,(p,r.stderr)
    for n in ("stage-b-browser-authority.mjs","stage-b-reopen.mjs"):
        r=subprocess.run(["node","--input-type=module","--check"],input=(ROOT/FIXTURE/n).read_bytes(),capture_output=True);assert r.returncode==0,r.stderr
    # Execute the exact projected private JS matcher with synthetic reference
    # handles and old actual source census (not browser draw evidence).
    h=projected[projection.FIXTURE+"/handoff.mjs"].decode()
    guard=h[h.index(" function custodyBodyDrawsCurrent("):h.index(" function custodyDrawCurrent(")]
    probe=guard+"""
const refs=Array.from({length:7},(_,i)=>{
 const g={uuid:'g'+i,index:{count:i===4?2460:36}},a={uuid:'a'+(i%3)};
 return [{uuid:'m'+i,geometry:g,material:a},g,a];
});
const rows=refs.map(([m,g,a])=>({mesh:m.uuid,geometry:g.uuid,material:a.uuid,count:1,indices:[g.index.count]}));
const need=v=>{if(!v)throw Error('Exact draw matcher failed');};
need(custodyBodyDrawsCurrent(rows,refs));
for(const mutate of [r=>r.fill(r[0]),r=>r[1].geometry='wrong',r=>r[1].material='wrong',
 r=>r[1].count=true,r=>r[1].count=2,r=>r[1].indices=[3],r=>r[1].indices=[36,36],
 r=>r[1].indices=['36']]){
 const bad=structuredClone(rows);mutate(bad);need(!custodyBodyDrawsCurrent(bad,refs));
}
"""
    r=subprocess.run(["node","--input-type=module"],input=probe.encode(),capture_output=True);assert r.returncode==0,r.stderr
    runner,rows=build_runner();assert rows and "step_trace_valid(full[" in runner
    print("Exact Stage B pure syntax/projection/Stage A regressions PASS; no actual browser claim.")
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--self-test",action="store_true");p.add_argument("--dist",default=str(ROOT/"dist"));p.add_argument("--artifacts");p.add_argument("--mode",choices=MODES);p.add_argument("--stage-seconds",type=int,choices=(1200,),default=1200)
    q=p.parse_args()
    if q.self_test:self_test()
    else:
        if not q.artifacts or not q.mode:p.error("Actual isolated Stage B requires --artifacts and --mode")
        runner,_=build_runner();ns=dict(vars(a));ns.update(globals());exec(compile(runner,"<exact-stage-b-runner>","exec"),ns);ns["test_browser"](q)
