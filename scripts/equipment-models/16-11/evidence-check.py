"""Independent retained artifact consistency checks; native screenshot review remains separate."""
import hashlib,json,math,sys
from pathlib import Path
from PIL import Image
root=Path(sys.argv[1]);public=Path(sys.argv[2])
raw=lambda n:(root/n).read_bytes()
j=lambda n:json.loads(raw(n))
sha=lambda b:hashlib.sha256(b).hexdigest()
summary=j("summary.json")
assert summary["passQA"] is True and (summary["events"],summary["screens"],summary["crops"],summary["metrics"],summary["pointers"],summary["motions"],summary["nativeFiles"],summary["replacements"],summary["rawRows"])==(63,46,30,16,16,13,15,4,27)
assert not j("errors.json") and not j("dialogs.json")
events=j("events.json");screens=j("screens.json");crops=j("crops.json");assert len(events)==63 and len(screens)==46 and len(crops)==30
assert len({x["name"] for x in screens})==46 and len({x["name"] for x in crops})==30
for x in screens:
    f=x["name"]+".png";assert sha(raw(f))==x["sha256"]
    with Image.open(root/f) as im:assert im.size==(x["width"],x["height"])
for x in crops:
    assert sha(raw(x["name"]))==x["sha256"]
    with Image.open(root/x["name"]) as im:assert im.width>20 and im.height>20
assert len(list(root.glob("*.png")))==76
metrics=j("metric.json");assert len(metrics)==16
assert [x["name"] for x in metrics[:6]]==["overall","front","rear","side","plan","installation"]
assert all(x["widthM"]==.92 and x["sourceCorners"]==metrics[0]["sourceCorners"] for x in metrics[:6])
assert all(abs(x["tickPixels"]-.02*x["scale"])<.002 and x["label"]["glyphHeight"]>=14 and x["label"]["darkFraction"]>=.4 and len(x["barSamples"])==9 and all(v["bright"]>=3 for v in x["barSamples"]) for x in metrics[6:])
for x in metrics:
    assert x["rect"]["width"]==x["rect"]["canvasWidth"]==x["rect"]["bufferWidth"]==1600 and x["rect"]["height"]==x["rect"]["canvasHeight"]==x["rect"]["bufferHeight"]==1340 and x["rect"]["dpr"]==1 and all(x["rect"]["ownership"]) and x["camera"]["zoom"]==1
for x in (metrics[1],metrics[4]):
    assert len(x["sourceWaferProjectedDimensions"])==2 and all(abs(v["pixels"]-v["expected"])<.002 for v in x["sourceWaferProjectedDimensions"])
pointers=j("pointers.json");assert len(pointers)==16 and {v["hit"]["node"] for v in pointers}>={"Slot_"+k+"_handle" for k in ("A01","A02","A03","B01","B02","B03")}|{"W100_01","W150_01","Wand_click","Carrier_75_tab","Staging_100_base"}
assert pointers[0]["name"]=="W100_01" and pointers[0]["target"]["owned"] and pointers[0]["journalBefore"]==pointers[0]["journalAfter"]==0 and pointers[0]["beforeSHA"] is None and pointers[0]["afterSHA"] is None
for x in pointers:
    assert x["hit"]["source"]==x["name"] and all(v["trusted"] and v["owned"] and v["target"] and v["pointerType"]=="mouse" for v in x["pointer"])
    diff=x["journalAfter"]-x["journalBefore"];assert diff in (0,1) and x["writesAfter"]-x["writesBefore"]==diff and (x["afterSHA"]!=x["beforeSHA"])==bool(diff)
motions=j("motions.json");assert len(motions)==13 and sum(x["heldLiftScreenshot"] for x in motions)==1
for x in motions:
    v=j(x["file"]);r=v["receipt"];obs=v["observer"];match=v["matchedEndpoints"];assert len(r["frames"])==x["endpoints"] and len(obs)==x["observed"] and len(match)==len(r["frames"])-1 and obs[0]["usedTime"]==-1
    assert [m["label"] for m in match]==[f["label"] for f in r["frames"][1:]] and len({m["observedIndex"] for m in match})==len(match)
    assert all(f["uuid"]==x["sameBody"] for f in r["frames"]) and any(f["wafer"][1]==.12 for f in r["frames"])
fixtures=j("node22-canonical.json");assert len(fixtures)==11 and raw("node22-canonical.json")==raw("node24-canonical.json")
assert sha(raw("node22-canonical.json"))=="4e8de55b94d26d7b063c6929ab529539ab3234217668a5992f0f73245cfeca0c"
fixture={v["name"]:v for v in fixtures}
rows=j("browser-raw-rows.json");assert len(rows)==27 and len({v["name"] for v in rows})==27
for v in rows:
    b=raw(v["file"]);assert b==v["raw"].encode() and sha(b)==v["sha256"]
    r=json.loads(b);assert r["schema"]=="bts.wafer-handling.dry-current.v1" and r["station"]=="16-11" and r["flags"]["authoredDryTeaching"] is True and sum(r["flags"].values())==1
    assert len(r["state"]["wafers"])==2 and [(w["id"],w["diameterMm"],w["thicknessMm"],w["orientationDeg"],w["face"]) for w in r["state"]["wafers"]]==[("W100-01",100,.525,30,"top"),("W150-01",150,.675,0,"top")]
    assert len({w["siteId"] for w in r["state"]["wafers"]})==2 and len(r["state"]["transfers"])==r["state"]["ledgerRevision"]
    assert len(r["journal"])+int(any(w["siteId"]=="wand" for w in r["state"]["wafers"]))<=128
byname={x["name"]:x for x in rows};assert byname["a02"]["raw"]==fixture["a02"]["raw"] and byname["reserve-recovered"]["raw"]==fixture["recovered"]["raw"] and byname["native-new"]["raw"]==fixture["initial"]["raw"]
assert raw("parked-export-export.json")==raw(byname["parked-export"]["file"])
assert raw("immutable-original-report.json")== (public/"equipment/16-11/example-custody.json").read_bytes()
typed=j("current-typed-report.json");assert typed["schema"]=="buildthesimulation.wafer-custody.v1" and typed["provenance"]=="synthetic inert silicon geometry; no real handling records" and typed["ledgerRevision"]==json.loads(byname["parked-export"]["raw"])["state"]["ledgerRevision"]
files=j("native-files.json");assert len(files)==15
for x in files:
    assert len(x["events"])==2 and [v["type"] for v in x["events"]]==["input","change"] and all(v["trusted"] and v["files"]==[dict(name=x["name"],size=x["bytes"],type="application/json",sha256=x["fileSHA"],error=None)] for v in x["events"])
    assert sha(raw(x["name"]))==x["fileSHA"] and len(raw(x["name"]))==x["bytes"]
assert raw("damaged.utf16le.bin")=="not JSON ".encode("utf-16le")+b"\x00\xd8\x00\x00\x00\xdc\r\x00\n\x00"
replacements=j("replacements.json");assert [x["case"] for x in replacements]==["keyboard-held","reserve-held","new-parked","repair-held"]
for r in replacements:
    assert r["confirm"]["trusted"] and r["confirm"]["target"] and r["writes"]==1 and r["orderedRequests"]==r["orderedCallbacks"]==0 and r["restored"]
    a,b,c=r["before"],r["immediate"],r["observed"];assert b["snapshot"]==c["snapshot"] and b["metrics"]["bodies"]==c["metrics"]["bodies"] and b["metrics"]["wand"]==c["metrics"]["wand"] and b["at"]<c["at"]
    for q in (a,b,c):
        assert sha(raw(q["rawFile"]))==q["rawSHA"] and len(raw(q["rawFile"]))==q["rawBytes"]
    if r["case"]=="repair-held":assert a["snapshot"] is None and raw(a["rawFile"])==raw("damaged.utf16le.bin")
    else:assert a["metrics"]["sourceRoot"]==b["metrics"]["sourceRoot"] and all(a["metrics"]["bodies"][n]["uuid"]==v["uuid"] for n,v in b["metrics"]["bodies"].items())
context=j("context.json");assert [x["case"] for x in context]==["synthetic-and-native","clear-during-loss","held-notification"]
for x in context:
    assert x["native"]==[dict(type="webglcontextlost",trusted=True,lost=True),dict(type="webglcontextrestored",trusted=True,lost=False)] and x["writes"]==0
assert any(v["key"] is None and v["trusted"] and v["local"] for v in context[1]["events"])
pre=context[2]["unknownBeforeRestore"];assert all(pre[k] is None for k in ("snapshot","receipt","frames","report","hit","input","project")) and not any(pre[k] for k in ("canExport","canImport","canRepair","writable","busy","corrupt")) and pre["before"]["lost"] and pre["after"]["graphics"]=="held"
peer=j("peer.json");assert [x["phase"] for x in peer]==["before","peer-write-readback","writer-observed-before-affirmative","after-refusal","terminal-or-failure"]
for x in peer:
    for k in ("writer","peer"):
        v=x[k];assert sha(raw(v["rawFile"]))==v["rawSHA"] and len(raw(v["rawFile"]))==v["rawBytes"]
assert peer[0]["writer"]["writable"] and not peer[0]["peer"]["writable"]
for x in peer[2:]:assert x["writer"]["rawSHA"]==x["peer"]["rawSHA"]==sha(raw("consent-immediate-peer-echo.json")) and not x["writer"]["writable"] and not x["writer"]["canExport"] and x["writer"]["selected"] is None
assert peer[2]["writer"]["dialog"] and not peer[3]["writer"]["dialog"]
layout=j("layout.json");assert len(layout)==4 and all(v["clientWidth"]==v["scrollWidth"] and v["bodyScroll"]<=v["clientWidth"] and v["scrollX"]==0 and v["fonts"]=="loaded" for v in layout)
http=[json.loads(x) for x in raw("responses.jsonl").decode().splitlines()];assert any(x["kind"]=="browser-response" and x["status"]==200 and x["url"].endswith("/equipment-prototypes/16-11/current/") for x in http)
assert any(x["kind"]=="browser-response" and x["status"]==200 and x["url"].endswith("/equipment/16-11/handling-station.glb") for x in http)
assert any(x["kind"]=="browser-response" and x["status"]==200 and x["url"].endswith("/equipment-prototypes/16-11/current/handling.mjs") for x in http)
print("Exact retained actual raw-source evidence consistency: 63 groups, 46 full PNGs, 30 crops, 16 metric/pointers, 13 motions, 15 trusted native file receipts, 4 canonical replacements, 27 browser records. Visual review still required. No physical/native claims.")
