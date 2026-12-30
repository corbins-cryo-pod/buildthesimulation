"""Independent retained evidence invariants; no substitute for actual browser and human visual inspection."""
import hashlib,json,sys,math
from pathlib import Path
from PIL import Image
root=Path(sys.argv[1]);dist=Path(sys.argv[2]);sha=lambda b:hashlib.sha256(b).hexdigest();load=lambda n:json.loads((root/(n+".json")).read_text())
s=load("summary");assert s["passQA"] is True and not s["errors"] and not s["dialogs"] and s["browser"]
assert s["metrics"]==20 and s["pointers"]==6 and s["motions"]==8 and s["nativeFiles"]==10 and s["replacements"]==2 and s["contexts"]==1 and s["peers"]==11 and s["layouts"]==4 and s["charts"]==10 and s["rawRows"]==15 and s["themeProofs"]==3
screens=load("screens");assert len(screens)==s["screens"] and len({x["name"] for x in screens})==len(screens)
for r in screens:
 p=root/(r["name"]+".png");assert sha(p.read_bytes())==r["sha256"] and Image.open(p).size==(r["width"],r["height"])
poses={"overall","front","rear","side","plan","three","historical","historicalFront","card","witness"};metric=load("metrics")
assert {(r["name"],r["theme"]) for r in metric}=={(p,t) for p in poses for t in ("dark","light")}
for r in metric:
 m=r["metric"];a=r["rect"];q=m["scaleVisible"];assert m["contextReady"] and m["webgl"].startswith("WebGL 2") and m["renderer"] and a["dpr"]==1 and a["width"]==a["bufferWidth"]==1600 and a["height"]==a["bufferHeight"]==1340 and all(a["ownership"])
 assert abs(math.dist(r["projectedTicks"][0][:2],r["projectedTicks"][1][:2])-1600/m["camera"]["width"]*q["sceneLengthM"])<.002 and r["hiddenOtherRulers"] and len(r["barPixels"])==9 and all(b["matches"]>=3 for b in r["barPixels"])
 label=r["scaleCropped"];assert label["inkHeight"]>=14 and sha((root/label["file"]).read_bytes())==label["sha256"] and all(abs(r["actualDelta"][i][j]-r["predictedDelta"][i][j])<.002 for i in range(3) for j in range(2))
 z=r["cameraFacingScale"];assert len(z)==5 and abs(z[0]["depthM"]-.05)<1e-9 and abs(z[1]["depthM"]-.048)<1e-9 and all(abs(a["depthM"]-.0474)<1e-9 for a in z[2:])
 if r["name"] in ("overall","witness"):
  plaque=r["secondaryPlaque"];assert plaque["local"]==[0,.156,-.026] and plaque["titleLocal"]==[0,.119,-.013] and plaque["visible"] and all(x["separate"] for x in plaque["hulls"]) and len(plaque["ownRays"])==9 and all(x["hit"]["node"]=="Authored_section_display_label" and x["hit"]["action"] is None for x in plaque["ownRays"])
  assert plaque["rawBefore"]==plaque["rawAfter"] and plaque["writesBefore"]==plaque["writesAfter"] and plaque["nativeSequenceBefore"]==plaque["nativeSequenceAfter"] and plaque["texture"]["font"]=="bold 68px Arial" and plaque["texture"]["text"]=="4× DISPLAY · NO FLUID" and plaque["texture"]["dimensions"]==[768,184] and plaque["crop"]["perpendicularNativeInkHeightPx"]>=10 and sha((root/plaque["crop"]["file"]).read_bytes())==plaque["crop"]["sha256"]
 if r["name"]!="witness":assert len(r["sourceCornerReceipts"])==r["sourceCorners"]>0
for t in ("dark","light"):
 rows={r["name"]:r["metric"]["camera"] for r in metric if r["theme"]==t}
 for a,b in (("front","historicalFront"),("three","historical")):assert all(rows[a][k]==rows[b][k] for k in ("position","target","width","zoom","backing"))
assert load("source-preview")["complete"] is True and load("source-preview")["width"]>0 and "not a manufacturer photograph" in load("source-preview")["caption"]
for r in load("layouts"):assert r["scroll"]==r["client"] and r["body"]<=r["client"] and r["x"]==0 and r["fonts"]=="loaded"
for r in load("charts"):
 assert r["chart"]["viewBox"]==[640,360] and all(t["client"][3]>=10 for t in r["chart"]["texts"])
 assert sha((root/(r["png"]["name"]+".png")).read_bytes())==r["png"]["sha256"]
pointers=load("pointers");assert {r["expected"] for r in pointers}=={"CHASSIS_SKIN_DATUM","UNPOWERED_LCD_BLANK","READ_A","READ_B","READ_C","Authored_advance_key_label"}
for r in pointers:
 assert len(r["actual"])==2 and all(x["trusted"] and x["target"]=="instrument" for x in r["actual"]) and r["hit"]["node"]==r["expected"] and r["diskUUIDBefore"]==r["diskUUIDAfter"]
 if r["expected"] in ("CHASSIS_SKIN_DATUM","UNPOWERED_LCD_BLANK"):assert r["hit"]["action"] is None and r["hit"]["blocked"] and r["rawAfter"]==r["rawBefore"] and r["writesBefore"]==r["writesAfter"]
 else:assert r["hit"]["action"] and r["writesAfter"]==r["writesBefore"]+1
 if r["expected"]=="Authored_advance_key_label":
  before=json.loads(r["rawBefore"]);after=json.loads(r["rawAfter"])
  assert r["name"]==r["hit"]["visibleNode"]==r["hit"]["node"]=="Authored_advance_key_label" and r["hit"]["action"]=={"type":"advance"} and r["writesBefore"]==3 and r["writesAfter"]==4 and not r["hit"]["blocked"] and after["journal"]==before["journal"]+[{"seq":4,"type":"advance","p":{"requestedUm":10000}}] and before["state"]["travelUm"]==0 and after["state"]["travelUm"]==10000 and after["state"]["revision"]==before["state"]["revision"]+1 and after["state"]["last"]=={"requestedUm":10000,"appliedUm":10000,"limited":False}
motions=load("motions");assert len(motions)==8 and sum(r["controlledLowFps"] for r in motions)==1
for r in motions:
 a=r["matchedOrderedDraws"];assert len(a)==len(r["receipt"]["path"]) and all(a[i]["seq"]<a[i+1]["seq"] for i in range(len(a)-1)) and r["receipt"]["authoredDry"] and r["receipt"]["notPhysicalTiming"]
rows=load("browser-raw-rows");assert len(rows)==15 and len({r["name"] for r in rows})==15
for r in rows:
 e=json.loads(r["raw"]);g=r["derived"]["geometry"];a=e["state"];d=a["boreUm"]**2;l=a["lengthUm"];t=a["travelUm"]
 assert g["initial"]["numerator"]==str(d*l) and g["swept"]["numerator"]==str(d*t) and g["remaining"]["numerator"]==str(d*(l-t))
 assert all(g[k]["denominator"]=="4000000000" for k in ("initial","swept","remaining")) and not any(g["flags"][k] for k in ("actualPumpOperation","actualFluid","delivery","medical","calibration","physicalContact","qualified"))
res={r["name"]:r for r in rows};assert res["dry-clamped"]["derived"]["geometry"]["last"]=={"requestedUm":50000,"appliedUm":30000,"limited":True} and len(json.loads(res["cap-end"]["raw"])["journal"])==96
assert (root/"archive-A.json").read_bytes()==(dist/"equipment/06-09/example-card.json").read_bytes()
assert (root/"forensic.bin").read_bytes()==bytes.fromhex("7800000000d80d000a00")
for k in ("A","B","C"):
 q=load("card-texture-"+k);assert q["dimensions"]==[768,448] and len(q["pixels"])==4
 c=json.loads((root/("card-"+k+".json")).read_text());assert c["status"]=={"A":"clear","B":"boundary","C":"interference"}[k] and c["clearancePerSideMm"]=={"A":[2,1],"B":[0,0],"C":[-.5,.5]}[k]
files=load("native-files");assert len(files)==10 and sum(r["synthetic"] for r in files)==1
for r in files:assert sha((root/r["name"]).read_bytes())==r["fileSHA"] and [e["type"] for e in r["events"]]==["input","change"] and all(e["trusted"]!=r["synthetic"] and e["files"][0]["sha256"]==r["fileSHA"] for e in r["events"])
themes=load("theme-proof");assert {r["name"] for r in themes}=={"healthy-writer","healthy-read-only","stale-controlled-actual-peer"}
stale=next(r for r in themes if r["name"]=="stale-controlled-actual-peer");assert stale["drift"]["sequence"]==stale["evidence"]["sequence"] and stale["evidence"]["held"]==[] and not stale["evidence"]["passive"]["canvasVisible"] and stale["firstPublicGetters"]["snapshot"] is None
peers={r["name"]:r for r in load("peers")}
for k in ("font","source"):
 for mode in ("B-A","clear-A"):
  q=peers["early-"+k+"-"+mode]["receipt"];assert q["controller"]=="undefined" and q["draws"]==q["writes"]==0 and q["reads"]==(1 if k=="font" else 0) and q["canvas"]=="held" and not q["held"] and sum(x["trusted"] and x["relevant"] for x in q["events"])>=2
for k in ("source","font","lock","file"):
 q=peers["genuine-native-pagehide-"+k];assert q["receipt"]["trusted"] and q["receipt"]["correct"] and q["receipt"]["canvas"]=="held" and not q["lateContinuationClaim"]
assert all(x["trusted"] for x in load("contexts")[0]["events"]) and all(not x["trusted"] for x in load("contexts")[0]["synthetic"])
# No intercepted native request exception. Original module fetch is one per entry navigation.
req=load("requests");http=[json.loads(x) for x in (root/"responses.jsonl").read_text().splitlines()]
resps=[x for x in http if x.get("kind")=="browser-response"]
blobs=load("blob-pages");all_urls={b["url"] for p in blobs for b in p["all"]};modules=[(p,b) for p in blobs for b in p["module"]]
assert modules and len({b["url"] for p,b in modules})==len(modules)
orig=dist/"equipment/06-09/card.mjs";h=sha(orig.read_bytes());assert orig.stat().st_size==1057 and h=="37eaa3b08ff8afc7c633574672c2ff26da87c5c20f0911e4fb457d6b5132e2ef"
for p,b in modules:
 u=b["url"];assert b["type"]=="text/javascript" and b["bytes"]==1057 and b["sha256"]==h and u in p["revokes"]
 a=[r for r in req if r["url"]==u];z=[r for r in resps if r["url"]==u]
 assert len(a)==len(z)==1 and a[0]["resourceType"]=="script" and z[0]["page"]==a[0]["page"]==p["page"] and z[0]["status"]==200 and z[0]["resourceType"]=="script",(p,b,a,z)
for r in req:
 if r["url"].startswith("blob:"):assert r["url"] in all_urls,r
src=[r for r in req if r["url"].endswith("/equipment/06-09/card.mjs")];srcres=[r for r in resps if r["url"].endswith("/equipment/06-09/card.mjs")]
assert len(src)==len(srcres)==len(blobs) and all(r["resourceType"]=="fetch" for r in src) and all(r["resourceType"]=="fetch" and r["status"]==200 for r in srcres),(len(src),len(srcres),len(blobs))
assert sum(r["page"]=="operator" for r in src)==2 and len([r for r in src if r["page"]=="returned-source-poison"])==1
poison=next(r for r in blobs if r["page"]=="returned-source-poison");assert not poison["module"]
assert not load("errors") and not load("dialogs")
print("Independent retained actual evidence, original HTTP and Blob provenance, 15 exact browser rows and native lifecycle reviewed; human pixel/visual review still required.")
