"""Independent retained actual evidence consistency gate; not experimental or physical validation."""
import json,math,hashlib,sys
from pathlib import Path
from urllib.parse import urlsplit
from PIL import Image,ImageStat
out=Path(sys.argv[1]);dist=Path(sys.argv[2]);load=lambda n:json.loads((out/n).read_text());sha=lambda b:hashlib.sha256(b).hexdigest()
summary=load("summary.json");expected={"events":115,"screens":58,"crops":18,"metrics":14,"pointers":14,"motions":8,"nativeFiles":8,"replacements":5,"contexts":3,"peers":2,"layouts":5,"charts":24,"exports":7,"science":8,"rawRows":22,"themeProofs":3}
assert summary["passQA"] and all(summary[k]==v for k,v in expected.items()) and not summary["errors"] and not summary["dialogs"] and summary["browser"]
for filename,n in [("events",115),("screens",58),("crops",18),("metrics",14),("pointers",14),("motions",8),("native-files",8),("replacements",5),("contexts",3),("peers",2),("layouts",5),("charts",24),("exports",7),("science",8),("browser-raw-rows",22),("theme-proof",3)]:assert len(load(filename+".json"))==n,filename
screens=load("screens.json");crops=load("crops.json");assert len({x["name"] for x in screens})==58 and len({x["name"] for x in crops})==18
for row in screens:
 f=out/(row["name"]+".png");assert sha(f.read_bytes())==row["sha256"]
 with Image.open(f) as im:assert im.size==(row["width"],row["height"]) and min(im.size)>100 and max(ImageStat.Stat(im.convert("RGB")).stddev)>5
for row in crops:
 f=out/row["name"];assert sha(f.read_bytes())==row["sha256"] and row["glyphHeight"]>=14 and row["darkFraction"]>=.4
 with Image.open(f) as im:assert im.size==(row["projectedWidth"],row["projectedHeight"])
metrics=load("metrics.json");assert {x["screen"] for x in metrics}=={"metric-"+k for k in ("overall","front","rear","side","plan")}|{t+"-"+k for t in ("dark","light") for k in ("cabinet","controller","gauge","film")}|{"default-film-metric"}
scales={"cabinet":100,"controller":50,"gauge":20,"film":20}
for m in metrics:
 r=m["rect"];assert r["width"]==r["canvasWidth"]==r["bufferWidth"]==1600 and r["height"]==r["canvasHeight"]==r["bufferHeight"]==1340 and r["dpr"]==1 and r["scrollX"]==r["scrollY"]==0 and all(r["ownership"]) and r["border"]==r["padding"]==["0px"]*4 and m["png"]["width"]==1600 and m["png"]["height"]==1340
 assert m["camera"]["zoom"]==1 and all(abs(a-b)<.002 for v,w in zip(m["projectedVectors"],m["expectedDelta"]) for a,b in zip(v,w))
 if m["name"] in scales:
  assert abs(m["tickPixels"]-scales[m["name"]]/1000*m["scale"])<.002 and len(m["barPixels"])==9
  with Image.open(out/(m["screen"]+".png")) as im:
   im=im.convert("RGB")
   for b in m["barPixels"]:
    x,y=b["pixel"];p=[list(im.getpixel((i,j))) for i in range(x-1,x+2) for j in range(y-1,y+2)];assert p==b["pixels"] and sum(max(abs(a-z) for a,z in zip(v,[240,217,173]))<=12 for v in p)==b["match"]>=3
 else:assert m["sourceCorners"]==416
assert all(m["sourceRoot"]==metrics[0]["sourceRoot"] for m in metrics)
ptr=load("pointers.json");assert all([x["type"] for x in r["pointer"]]==["pointerdown","pointerup"] and all(x["trusted"] and x["owned"] and x["target"] for x in r["pointer"]) for r in ptr)
assert [q["hit"]["node"] for q in ptr]==["Cover_406x279","Cover_406x279","Inactive_upper_screen","Inactive_lower_screen","Decorative_blank_switch","Gauge_facing_plate","Carrier_small","Gauge_facing_plate","Carrier_small_cap","Blind_gauge_rim","Carrier_touch","Blind_gauge_rim","Carrier_large","Blind_gauge_rim"]
assert ptr[0]["hit"]["action"] is None and ptr[1]["hit"]["action"]=="cutaway" and all(ptr[i]["hit"]["action"] is None and ptr[i]["beforeSHA"]==ptr[i]["afterSHA"] and ptr[i]["writesBefore"]==ptr[i]["writesAfter"] for i in [2,3,4,5,7,8])
old=ptr[5];assert old["name"]=="Carrier_small" and old["local"]==[.375,0,.5] and old["hit"]["node"]=="Gauge_facing_plate" and old["hit"]["material"]=="paper" and old["hit"]["blocked"] is True and old["journalBefore"]==old["journalAfter"] and old["sourceRootBefore"]==old["sourceRootAfter"] and old["bodyIdentityBefore"]==old["bodyIdentityAfter"]
for i,n,local in ((6,"Carrier_small",[.375,-.25,.5]),(10,"Carrier_touch",[.34,-.25,.5]),(12,"Carrier_large",[.4,-.25,.5])):assert ptr[i]["name"]==ptr[i]["hit"]["node"]==n and ptr[i]["local"]==local and ptr[i]["hit"]["action"]=="select"
motions=load("motions.json");assert {x["file"] for x in motions}=={"motion-"+a+"-"+b+".json" for a in ("check","return") for b in ("small","touch","large")}|{"motion-imported-return.json","motion-verified-blob-check.json"}
for row in motions:
 r=load(row["file"]);q=r["receipt"];assert [x["phase"] for x in q["frames"]]==list(range(5)) and [x["position"] for x in q["frames"]]==q["path"] and len(r["matchedIndices"])==4 and sorted(set(r["matchedIndices"]))==r["matchedIndices"]
 assert r["deliberatelyPerturbedTimestamp"]==(row["file"] in ("motion-check-touch.json","motion-return-large.json"))
 for i,index in enumerate(r["matchedIndices"],1):assert r["observer"][index]["bodies"]==q["frames"][i]["bodies"] and i in r["observer"][index]["epochs"]
raw_rows=load("browser-raw-rows.json");assert len({x["name"] for x in raw_rows})==22
for row in raw_rows:assert (out/("browser-"+row["name"]+".json")).read_bytes()==row["raw"].encode()
for row in load("science.json"):
 q=row["report"];a=row["independent"]
 if "hypothetical" in row["kind"]:
  c=row["input"];d=c["stimulusMilliC"]*(c["riseMs"]+2*c["holdMs"]+c["fallMs"]);added=min(1000000-c["initialProxyPpm"],d//40);loss=c["initialNm"]*c["assumedFullShrinkPpm"]*added//1000000000000
  assert a["doseTwiceMilliCMs"]==d==q["doseTwiceMilliCMs"] and a["addedProxyPpm"]==added==q["proxyAddedPpm"] and a["assumedLossNm"]==loss==q["assumedLossNm"] and q["hypotheticalFinalNm"]==c["initialNm"]-loss and q["independentMeasuredThicknessNm"] is None and not q["physicalProcess"] and not q["qualified"]
  if row["name"] in ("zero","import-zero","zero-stimulus"):assert loss==added==0 and q["hypotheticalFinalNm"]==c["initialNm"]
 else:
  r=q["result"];d=math.hypot(*a["dimensionsMm"]);assert abs(r["diagonalMm"]-d)<=1e-8 and abs(r["radialGapMm"]-(22-d)/2)<=1e-8 and row["noPhysicalFit"]
native=load("native-files.json");assert sum(r["synthetic"] for r in native)==1
for r in native:
 b=(out/r["name"]).read_bytes();assert len(b)==r["bytes"] and sha(b)==r["fileSHA"]
 assert [e["type"] for e in r["events"]]==["input","change"] and all(e["trusted"]!=r["synthetic"] and e["files"][0]["sha256"]==r["fileSHA"] and e["files"][0]["size"]==len(b) for e in r["events"])
for r in load("replacements.json"):
 assert r["confirm"]["trusted"] and r["orderedRequests"]==r["orderedCallbacks"]==0 and r["immediate"]["writes"]==r["observed"]["writes"]==r["before"]["writes"]+1
 for q in (r["before"],r["immediate"],r["observed"]):
  if q["rawFile"]:assert sha((out/q["rawFile"]).read_bytes())==q["rawSHA"]
 assert r["immediate"]["rawSHA"]==r["observed"]["rawSHA"] and not r["immediate"]["busy"] and not r["observed"]["busy"]
assert (out/"damaged.utf16le.bin").read_bytes()==bytes.fromhex("7800000000d80d000a00")
for row in load("exports.json"):assert sha((out/row["file"]).read_bytes())==row["sha256"] and len((out/row["file"]).read_bytes())==row["bytes"]
assert (out/"original-clearance.json").read_bytes()==(dist/"equipment/03-09/example-clearance.json").read_bytes()
for r in load("layouts.json"):assert r["scroll"]==r["client"] and r["body"]<=r["client"] and r["x"]==0 and r["fonts"]=="loaded"
for row in load("charts.json"):assert all(x["client"][3]>=10 for x in row["actual"]["texts"]) and row["actual"]["viewBox"][0]==600
theme=load("theme-proof.json");assert [x["name"] for x in theme]==["healthy-light","healthy-dark","stale-peer-before-callback"]
for h in theme[:2]:
 e=h["evidence"];assert e["callbacks"] and len([b for b in e["boundary"] if b["callbackId"] is not None])==len(e["callbacks"])
 for cb in e["callbacks"]:
  b=next(x for x in e["boundary"] if x["callbackId"]==cb["id"]);u=[x for x in e["underlying"] if x["callbackId"]==cb["id"]];assert len(u)==1 and cb["ran"] and cb["sequenceAfter"]==cb["sequenceBefore"]+1 and b["returned"] is True and b["after"]["reads"]==b["before"]["reads"]+1 and b["after"]["writes"]==b["before"]["writes"]
s=theme[2];e=s["evidence"];b=next(x for x in e["boundary"] if x["callbackId"] is not None);assert s["deliberateInterleaving"] and e["callbacks"][0]["ran"] and e["callbacks"][0]["held"] and not [u for u in e["underlying"] if u["callbackId"] is not None] and e["sequence"]==s["drift"]["sequence"] and b["returned"] is False and b["after"]["reads"]==b["before"]["reads"]+1 and b["before"]["writes"]==b["after"]["writes"]==e["writes"] and e["raw"]==s["peerExactRaw"] and e["held"]==[]
assert b["before"]["sourceVisible"] and b["before"]["filmVisible"] and b["before"]["canvasVisible"] and not e["passive"]["sourceVisible"] and not e["passive"]["filmVisible"] and e["passive"]["canvasHeld"] and not e["passive"]["canvasVisible"] and not e["passive"]["lidVisible"] and e["passive"]["carriersVisible"]==[False]*3 and all(not q["visible"] for q in e["passive"]["labels"]) and "No recovered teaching trace" in e["passive"]["thermalChart"] and e["passive"]["journalRows"]==0 and not s["firstSubsequentPublicGetters"]["canExport"] and s["firstSubsequentPublicGetters"]["receipt"] is None
responses=[json.loads(x) for x in (out/"responses.jsonl").read_text().splitlines()]
http=[x for x in responses if x.get("kind")=="browser-response"]
for page in ("operator","verified-blob","poison-first"):
 found=[x for x in http if x.get("page")==page and urlsplit(x["url"]).path=="/equipment-prototypes/03-09/current/fit.mjs"];assert len(found)==1 and found[0]["status"]==200 and found[0]["resourceType"]=="fetch",(page,found)
for page in ("operator","verified-blob"):
 for path in ("/scripts/viewer-theme.js","/styles/viewer-theme.css","/vendor/three/three.module.js","/equipment-prototypes/03-09/current/app.mjs","/equipment-prototypes/03-09/current/rig.mjs","/equipment/03-09/mini-mite-display.glb"):
  assert any(x["page"]==page and x["status"]==200 and urlsplit(x["url"]).path==path for x in http),(page,path)
startup=load("startup.json");assert startup and all(x["attached"] and x["webgl"].startswith("WebGL 2") and x["renderer"] and len(x["blobs"])==1 and x["blobs"][0]["sha256"]=="122ab85a6c07e1f38b506439c15cc0f6b9a25d9bce01bdc35ec9c347bcdd0c91" for x in startup)
console=load("console.json");report={**expected,"exactRetainedEvidence":True,"scope":"actual standard-built documentary gauge and hypothetical film; no measured material or physical/native qualification","consoleCounts":{k:sum(x["type"]==k for x in console) for k in sorted({x["type"] for x in console})},"actualWarnings":[dict(page=x["page"],type=x["type"],text=x["text"]) for x in console if x["type"] in ("warning","error")],"actualSourceResponses":True}
(out/"evidence-consistency.json").write_text(json.dumps(report,indent=2,ensure_ascii=True)+"\n");print(json.dumps(report,ensure_ascii=True))
