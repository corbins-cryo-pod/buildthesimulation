"""Independent retained actual evidence consistency; native picture quality still separately inspected."""
import json,hashlib,sys
from pathlib import Path
from PIL import Image
root=Path(sys.argv[1]);public=Path(sys.argv[2]);parser=Path(sys.argv[3])
raw=lambda n:(root/n).read_bytes();j=lambda n:json.loads(raw(n));sha=lambda b:hashlib.sha256(b).hexdigest()
s=j("summary.json");assert s["passQA"] and (s["events"],s["screens"],s["crops"],s["metrics"],s["pointers"],s["motions"],s["nativeFiles"],s["replacements"],s["maps"],s["gdsExports"],s["rawRows"])==(87,54,16,16,7,6,20,5,16,8,34)
assert not s["errors"] and not s["dialogs"] and not j("errors.json") and not j("dialogs.json")
events=j("events.json");screens=j("screens.json");crops=j("crops.json");assert len(events)==87 and len(screens)==54 and len(crops)==16 and len(list(root.glob("*.png")))==70
assert len({x["name"] for x in screens})==54 and len({x["name"] for x in crops})==16
for x in screens:
 f=x["name"]+".png";assert sha(raw(f))==x["sha256"]
 with Image.open(root/f) as im:assert im.size==(x["width"],x["height"])
for x in crops:
 assert sha(raw(x["name"]))==x["sha256"] and x["glyphHeight"]>=14 and x["darkFraction"]>=.4
 with Image.open(root/x["name"]) as im:assert im.width>40 and im.height>25
m=j("metrics.json");assert [x["name"] for x in m[:6]]==["overall","front","rear","side","plan","installation"] and len(m)==16
assert all(x["widthM"]==2.05 and x["sourceCorners"]==m[0]["sourceCorners"] for x in m[:6])
for x in m:
 q=x["rect"];assert q["width"]==q["canvasWidth"]==q["bufferWidth"]==1600 and q["height"]==q["canvasHeight"]==q["bufferHeight"]==1340 and q["dpr"]==1 and all(q["ownership"]) and x["camera"]["zoom"]==1 and all(abs(a-x["scale"])<.002 for a in x["projectedPixelsPerUnitXY"])
 if x["name"] in ("crt","keys"):
  assert abs(x["tickPixels"]-(.05 if x["name"]=="crt" else .02)*x["scale"])<.002 and len(x["barPixels"])==9 and all(v["match"]>=3 for v in x["barPixels"]) and x["label"]["glyphHeight"]>=14
 if x["name"]=="keys":assert len(x["keyLabels"])==3
 if x["name"]=="crt":
  assert len(x["actualCRTMapPixels"])==3 and all(z["match"]>=3 for z in x["actualCRTMapPixels"])
  for k in ("CRT_GLASS","Authored_CRT_inner_display"):assert all(abs(a-b)<.002 for a,b in zip(x[k]["pixels"],x[k]["expected"]))
pointers=j("pointers.json");assert [x["name"] for x in pointers]==["LAYER_PADS","LAYER_PADS_legend","LAYER_TRACES","LAYER_TRACES_legend","RUN_CHECK","CRT_GLASS","RUN_CHECK_legend"]
for x in pointers:
 assert x["hit"]["node"]==x["hit"]["source"]==x["name"] and all(v["trusted"] and v["target"] and v["owned"] and v["pointerType"]=="mouse" for v in x["pointer"])
 diff=x["journalAfter"]-x["journalBefore"];assert diff==int(x["name"]!="CRT_GLASS") and x["writesAfter"]-x["writesBefore"]==diff and (x["beforeSHA"]!=x["afterSHA"])==bool(diff)
motions=j("motions.json");assert len(motions)==6 and sum(x["perturbedTimestamp"] for x in motions)==1 and sum(x["heldScreenshot"] for x in motions)==1
for x in motions:
 v=j(x["file"]);r=v["receipt"];assert r["key"]==x["key"] and r["depthM"]==.002 and [a["phase"] for a in r["frames"]]==["rest","pressed","released"] and len(set(v["matchedIndices"]))==2
 before=r["frames"][0]["parts"];pressed=r["frames"][1]["parts"];released=r["frames"][2]["parts"];assert before==released and len(before)==2 and all(a["uuid"]==b["uuid"] and a["parent"]==b["parent"] and abs(a["world"][1]-b["world"][1]-.002)<1e-9 for a,b in zip(before,pressed))
 assert (v["observer"][0]["usedTime"]==-1 if x["perturbedTimestamp"] else all(q["usedTime"]==q["nativeTime"] for q in v["observer"]))
maps=j("maps.json");assert len(maps)==16 and sum(x["mobile"] for x in maps)==8
statuses={"connected":("CHECK / CONNECTED",True,[]),"open":("CHECK / SEPARATED · OPEN",False,["OPEN"]),"separated":("CHECK / SEPARATED",False,[]),"width":("CHECK / CONNECTED · WIDTH",True,["WIDTH"])}
for x in maps:
 case=x["name"].split("-")[0];status,connected,findings=statuses[case];assert x["expectedStatus"]==status and x["report"]["connected"]==connected and [v.split(":")[0] for v in x["report"]["findings"]]==findings and x["report"]["spacingDbu"]==40000 and x["report"]["spacingUm"]==40
 assert all(v["match"]>=3 for v in x["pixels"]) and [v["text"] for v in x["draw"]["native"]["texts"]]==[v["text"] for v in x["draw"]["crt"]["texts"]]
 if x["mobile"]:assert x["compact"] and all(v>=10 for v in x["nativeProjectedFontCssPx"])
for n in ("pads-hidden-native","route-hidden-native"):
 q=j(n+"-receipt.json");assert all(x["match"]>=3 for x in q["pixels"]) and q["draw"]["native"]["texts"] and q["draw"]["crt"]["texts"]
assert j("pads-hidden-native-receipt.json")["layer"]["pads"] is False and j("route-hidden-native-receipt.json")["layer"]["traces"] is False
fixtures=j("node22-canonical.json");assert len(fixtures)==13 and raw("node22-canonical.json")==raw("node24-canonical.json") and sha(raw("node22-canonical.json"))=="c5d58a7e60cfaf93f2a64c06be6e873524f9ee24532373dc444f3346ed101e06"
rows=j("browser-raw-rows.json");assert len(rows)==34 and len({x["name"] for x in rows})==34
for x in rows:
 b=raw(x["file"]);assert b==x["raw"].encode() and sha(b)==x["sha256"];r=json.loads(b);assert r["schema"]=="bts.mask-console.dry-current.v1" and r["station"]=="01-01" and r["flags"]["authoredDryTeaching"] and sum(r["flags"].values())==1 and "spacingDbu" not in x["raw"] and "findings" not in x["raw"]
 assert len(r["journal"])<=128 and [p["id"] for p in r["state"]["layout"]["pads"]]==["P1","P2"] and len(r["state"]["layout"]["traces"])<=12
 if "gdsFile" in x:assert sha(raw(x["gdsFile"]))==x["gdsSha256"] and len(raw(x["gdsFile"]))==x["gdsBytes"]
g=j("gds-exports.json");assert [x["name"] for x in g]==["hidden-route","intact","opened","added-route","separated","width","short-width","diagonal"]
for x in g:
 b=raw(x["file"]);assert sha(b)==x["sha256"] and len(b)==x["bytes"] and any(r.get("gdsFile")==x["file"] and r["gdsSha256"]==x["sha256"] and r["sha256"]==x["canonicalSHA"] for r in rows)
 if x["exactArchive"]:assert b==(public/"equipment/01-01"/("example-"+x["exactArchive"]+".gds")).read_bytes()
assert raw("original-example-intact.gds")== (public/"equipment/01-01/example-intact.gds").read_bytes() and raw("original-example-open.gds")== (public/"equipment/01-01/example-open.gds").read_bytes() and raw("original-example-report.json")== (public/"equipment/01-01/example-report.json").read_bytes()
assert raw("cap-export.json")==next(raw(x["file"]) for x in rows if x["name"]=="cap")
files=j("native-files.json");assert len(files)==20 and sum(x["synthetic"] for x in files)==1
for x in files:
 assert len(x["events"])==2 and [e["type"] for e in x["events"]]==["input","change"] and all(e["trusted"]!=x["synthetic"] and len(e["files"])==1 and e["files"][0]["sha256"]==x["fileSHA"] and e["files"][0]["size"]==x["bytes"] and e["files"][0]["name"]==x["name"] and e["files"][0]["error"] is None for e in x["events"])
 assert sha(raw(x["name"]))==x["fileSHA"] and len(raw(x["name"]))==x["bytes"]
assert raw("damaged.utf16le.bin")=="not JSON ".encode("utf-16le")+b"\x00\xd8\x00\x00\x00\xdc\r\x00\n\x00"
repl=j("replacements.json");assert [x["case"] for x in repl]==["bare-open-native","bare-custom-native","new-original","cap-import","repair-current"]
for x in repl:
 assert x["confirm"]["trusted"] and x["confirm"]["target"] and x["writes"]==1 and x["orderedRequests"]==x["orderedCallbacks"]==0 and x["restored"]
 a,b,c=x["before"],x["immediate"],x["observed"];assert b["snapshot"]==c["snapshot"] and b["metrics"]["controls"]==c["metrics"]["controls"] and b["at"]<c["at"]
 for q in (a,b,c):assert sha(raw(q["rawFile"]))==q["rawSHA"] and len(raw(q["rawFile"]))==q["rawBytes"]
 if x["case"].startswith("bare-"):assert b["snapshot"]["state"]["layout"]["revision"]==0 and b["snapshot"]["state"]["origin"]["kind"]=="bare-gds"
 if x["case"]=="repair-current":assert a["snapshot"] is None and raw(a["rawFile"])==raw("damaged.utf16le.bin")
 else:assert a["metrics"]["sourceRoot"]==b["metrics"]["sourceRoot"] and a["metrics"]["screenUUID"]==b["metrics"]["screenUUID"]
context=j("context.json");assert [x["case"] for x in context]==["native-synthetic","clear","held-notification"] and all(x["writes"]==0 and x["native"]==[dict(type="webglcontextlost",trusted=True,lost=True),dict(type="webglcontextrestored",trusted=True,lost=False)] for x in context)
assert any(x["key"] is None and x["trusted"] and x["local"] for x in context[1]["storage"]);pre=context[2]["unknownBeforeRestore"];assert pre["before"]["lost"] and pre["after"]["graphics"]=="held" and all(pre[x] is None for x in ("snapshot","receipt","frames","report","map","hit","input","project"))
peer=j("peers.json");assert [x["phase"] for x in peer]==["before","peer-readback","before-affirmative","after-refusal","terminal"]
for x in peer:
 for who in ("writer","peer"):assert sha(raw(x[who]["rawFile"]))==x[who]["sha"]
assert peer[0]["writer"]["writable"] and not peer[0]["peer"]["writable"] and all(x["writer"]["sha"]==x["peer"]["sha"]==sha(raw("peer-immediate-echo.json")) and not x["writer"]["writable"] and not x["writer"]["canExport"] for x in peer[2:])
assert peer[2]["writer"]["dialog"] and not peer[3]["writer"]["dialog"]
layout=j("layouts.json");assert len(layout)==4 and all(v["clientWidth"]==v["scrollWidth"] and v["bodyScroll"]<=v["clientWidth"] and v["scrollX"]==0 for v in layout)
r=json.loads(parser.read_bytes());assert r["gdstk"]=="0.9.61" and r["numpy"]=="1.26.4" and len(r["rows"])==10 and not any(x["independentConnectivityClaim"] for x in r["rows"])
assert [x["name"] for x in r["rows"][2:]]==[x["name"] for x in g] and all(x["sha256"]==y["sha256"] and abs(x["spacingUm"]-x["expectedSpacingUm"])<=x["toleranceUm"] for x,y in zip(r["rows"][2:],g))
assert r["thirdPartyWheelSources"][0]["sha256"]=="8738ac63bbe29dcb5abae6a19d207c4e0857f9dc1bd405c85af8a87f0dcfb348" and r["thirdPartyWheelSources"][1]["sha256"]=="675d61ffbfa78604709862923189bad94014bef562cc35cf61d3a07bba02a7ed"
http=[json.loads(x) for x in raw("responses.jsonl").decode().splitlines()]
for path in ("/equipment-prototypes/01-01/current/","/equipment/01-01/mask-console.glb","/equipment-prototypes/01-01/current/layout.mjs"):assert any(x["kind"]=="browser-response" and x["status"]==200 and x["url"].endswith(path) for x in http)
print("Actual retained evidence exact: 87 groups, 54 PNGs, 16 SI/physical key crops, 16 integral metrics, 7 trusted source pointers, 6 paired ordered motions, 20 file receipts (one synthetic refusal), 5 canonical replacements, 16 synchronized native map checks, 8 browser GDS exports, 34 raw records, 10 independent gdstk geometry parses. Native picture review still required; no physical/full CAD/DRC claim.")
