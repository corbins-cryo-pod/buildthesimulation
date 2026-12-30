"""Independent retained actual evidence invariants: original dry VIOS geometry and independent archival data only."""
from pathlib import Path
import json,hashlib,sys,math
from urllib.parse import urlsplit
from PIL import Image,ImageDraw
root=Path(sys.argv[1]);dist=Path(sys.argv[2]);sha=lambda b:hashlib.sha256(b).hexdigest();load=lambda n:json.loads((root/(n+".json")).read_text())
s=load("summary");assert s["materialComplete"] is True and not s["errors"] and not s["dialogs"] and s["browser"],("Actual material evidence incomplete",s)
assert {k:s[k] for k in ("metrics","pointers","motions","nativeFiles","replacements","contexts","peers","layouts","charts","rawRows","themeProofs","blobPages","unknownCases")}==dict(metrics=34,pointers=5,motions=8,nativeFiles=10,replacements=3,contexts=2,peers=11,layouts=8,charts=8,rawRows=22,themeProofs=3,blobPages=25,unknownCases=4)
screens=load("screens");assert len(screens)==s["screens"] and len({x["name"] for x in screens})==len(screens)
for r in screens:
 p=root/(r["name"]+".png");assert sha(p.read_bytes())==r["sha256"] and Image.open(p).size==(r["width"],r["height"])
expected_closed={"overview","front","rear","side","three","grip","archivedFront","archivedThree"};expected_open={"overview","front","rear","side","three","chamber","openGrip","openLatch"};expected={(n,t,k) for t in ("dark","light") for k,ns in (("closed",expected_closed),("openA",expected_open),("openB",{"chamber"})) for n in ns};metric=load("metrics");assert {(r["name"],r["theme"],r["tag"]) for r in metric}==expected
plaque_count=0;derived_failures=[]
def check_plaque(x):
 global plaque_count
 assert x["complete"] and x["texture"]==[768,184] and x["font"]=="bold "+("96" if x["name"]=="Authored_source_title" else "128" if x["name"]=="Authored_staging_label" or x["name"] in ("VIOS-A_identity","VIOS-B_identity") else "68")+"px Arial" and x["rawBefore"]==x["rawAfter"] and x["writesBefore"]==x["writesAfter"] and x["nativeSequenceBefore"]==x["nativeSequenceAfter"] and x["sourceUUIDBefore"]==x["sourceUUIDAfter"] and x["cameraBefore"]==x["cameraAfter"]
 full=root/x["fullPNG"];assert sha(full.read_bytes())==x["fullSHA"];im=Image.open(full).convert("RGB");assert im.size==(1600,1340)
 pts=[(v[0]-120,v[1]-80) for v in x["outer"]];x0=math.floor(min(a for a,b in pts));x1=math.ceil(max(a for a,b in pts));y0=math.floor(min(b for a,b in pts));y1=math.ceil(max(b for a,b in pts));assert x["bounds"]==[x0,y0,x1,y1]
 in_frame=0<x0<x1<1600 and 0<y0<y1<1340;ink=[];height=0
 if in_frame:
  p=root/x["crop"];assert sha(p.read_bytes())==x["sha256"];crop=im.crop((x0,y0,x1,y1));assert Image.open(p).convert("RGB").tobytes()==crop.tobytes()
  mask=Image.new("1",crop.size);ImageDraw.Draw(mask).polygon([(v[0]-120-x0,v[1]-80-y0) for v in x["inner"]],fill=1)
  a=[pts[1][i]-pts[0][i] for i in (0,1)];l=math.hypot(*a);assert l>0;normal=[-a[1]/l,a[0]/l]
  for yy in range(crop.height):
   for xx in range(crop.width):
    if mask.getpixel((xx,yy)) and max(abs(a-b) for a,b in zip(crop.getpixel((xx,yy)),[240,219,176]))<=18:ink.append((xx,yy))
  height=max((a*normal[0]+b*normal[1] for a,b in ink),default=0)-min((a*normal[0]+b*normal[1] for a,b in ink),default=0)+(1 if ink else 0)
 else:assert x["crop"] is None and x["sha256"] is None
 assert len(ink)==x["inkCount"] and abs(height-x["perpendicularNativeInkHeightPx"])<1e-9
 pred=dict(visible=x["visible"],inFrame=in_frame,ink=bool(ink),height=height>=x["minHeightPx"],nineOwnRays=len(x["visibleRays"])==9 and all(y["owned"] and y["node"]==x["name"] for y in x["visibleRays"]))
 failed=[k for k,v in pred.items() if not v];assert pred==x["predicates"] and failed==x["failedPredicates"]
 if failed:
  name=x["fullPNG"][:-4];derived_failures.append(dict(metric=name,node=x["name"],failed=failed,receipt=name+"-"+x["name"]+"-plaque.json",fullPNG=x["fullPNG"],fullSHA=x["fullSHA"],crop=x["crop"]))
 plaque_count+=1
for r in metric:
 m=r["metric"];a=r["rect"];q=m["scaleVisible"];assert m["contextReady"] and m["webgl"].startswith("WebGL 2") and m["renderer"] and a["dpr"]==1 and a["width"]==a["bufferWidth"]==1600 and a["height"]==a["bufferHeight"]==1340 and a["x"]==120 and a["y"]==80 and a["scrollX"]==a["scrollY"]==0 and all(a["ownership"])
 assert m["sourceTriangles"]==43768 and m["historicalTriangles"]==11918 and m["camera"]["zoom"]==1 and m["camera"]["pose"]==r["name"] and r["hiddenOtherRulers"]
 assert r["scalePlaque"]["minHeightPx"]==14;check_plaque(r["scalePlaque"])
 assert abs(math.dist(r["projectedTicks"][0][:2],r["projectedTicks"][1][:2])-1600/m["camera"]["width"]*q["sceneLengthM"])<.002
 assert len(r["barPixels"])==9 and all(b["matches"]>=3 for b in r["barPixels"])
 source=r["sourceMeshes"];assert sum(x["count"] for x in source)==r["sourceVertices"]==(22872 if r["name"].startswith("archived") else 55729)
 assert len(source)==(110 if r["name"].startswith("archived") else 102)
 assert all(abs(r["actualDelta"][i][j]-r["predictedDelta"][i][j])<.002 for i in range(3) for j in range(2))
 if r["name"] not in ("chamber","grip","openGrip","openLatch"):
  lo,hi=r["sourceBounds"];assert 200<lo[0]<hi[0]<1640 and 160<lo[1]<hi[1]<1340
 assert r["background"]["theme"]==r["theme"]
 if r["name"]=="overview":assert [x["name"] for x in r["plaques"]]==["Authored_source_title","Authored_staging_label"] and [x["minHeightPx"] for x in r["plaques"]]==[12,10]
 if r["name"]=="chamber":assert [x["name"] for x in r["plaques"]]==["VIOS-A_identity" if r["tag"]=="openA" else "VIOS-B_identity"] and r["plaques"][0]["minHeightPx"]==10
 for x in r["plaques"]:check_plaque(x)
assert plaque_count==46 # 34 rulers + eight overview title/stage + four chamber specimen tags
by={(r["name"],r["theme"],r["tag"]):r for r in metric}
pairs={(n,tag) for n,_,tag in expected};assert len(pairs)==17
def ambient_patch(r):
 a=r["background"]["openLatchAmbientPatch"];native=[1448,98,1453,103];assert a["nativeCenter"]==[1450,100] and a["nativeBounds"]==native and a["fullSHA"]==r["png"]["sha256"]
 name=r["png"]["name"];full=root/(name+".png");im=Image.open(full).convert("RGB");assert sha(full.read_bytes())==a["fullSHA"] and im.size==(1600,1340) and a["originalSourcePixel"]==r["background"]["nativePixel"]==list(im.getpixel((100,100)))
 crop=im.crop(tuple(native));f=root/(name+"-ambient-roi.png");assert a["png"]==f.name and sha(f.read_bytes())==a["sha256"] and Image.open(f).convert("RGB").tobytes()==crop.tobytes()
 assert a["pixels"]==[list(crop.getpixel((x,y))) for y in range(5) for x in range(5)] and len(a["nativeOwnership"])==25 and all(a["nativeOwnership"])
 source=r["sourceMeshes"];lo=[min(x["lo"][j] for x in source) for j in range(3)];hi=[max(x["hi"][j] for x in source) for j in range(3)];assert a["sourceBounds"]==r["sourceBounds"]==[lo,hi]
 ruler=a["rulerMeshes"];assert {x["node"] for x in ruler}=={"Authored_scale_openLatch_board","Authored_scale_openLatch_label","Authored_scale_openLatch_bar","Authored_scale_openLatch_tickL","Authored_scale_openLatch_tickR"} and len(ruler)==5 and all(x["count"]>0 for x in ruler)
 rlo=[min(x["lo"][i] for x in ruler) for i in (0,1)];rhi=[max(x["hi"][i] for x in ruler) for i in (0,1)];assert a["rulerBounds"]==[rlo,rhi]
 assert a["otherAuthoredVisible"]==[[n,True,False] for n in ("Authored_virtual_occupancy_indicators","Authored_source_title","Authored_history_title","Authored_unknown_reference_title")]
 left=r["rect"]["x"]+native[0];assert hi[0]<left and rhi[0]<left
 return a
for n,tag in pairs:
 a=by[n,"dark",tag];b=by[n,"light",tag];assert a["metric"]["camera"]==b["metric"]["camera"] and a["background"]["sceneColor"]!=b["background"]["sceneColor"]
 for r in (a,b):
  im=Image.open(root/(r["png"]["name"]+".png")).convert("RGB");assert list(im.getpixel((100,100)))==r["background"]["nativePixel"]
 if (n,tag)==("openLatch","openA"):
  assert a["background"]["nativePixel"]==b["background"]["nativePixel"] # unchanged source cabinet, no ambient assertion here
  x=ambient_patch(a);y=ambient_patch(b);assert a["rect"]==b["rect"] and x["sourceBounds"]==y["sourceBounds"] and x["rulerBounds"]==y["rulerBounds"] and all(math.dist(u,v)>40 for u,v in zip(x["pixels"],y["pixels"]))
 else:
  assert "openLatchAmbientPatch" not in a["background"] and "openLatchAmbientPatch" not in b["background"] and math.dist(a["background"]["nativePixel"],b["background"]["nativePixel"])>40
pointers=load("pointers");assert [x["expected"] for x in pointers]==["OuterDoorPanel","OuterDoorGrip","GlassLatchHandle","GlassLatchHandle","OuterDoorGrip"]
for i,x in enumerate(pointers):
 assert len(x["actual"])==2 and all(v["trusted"] and v["target"]=="instrument" and math.dist([v["x"],v["y"]],x["projected"]["point"])<=2 for v in x["actual"]) and len(x["passiveNine"])==9 and all(y["owned"] and y["hit"]["sourceNode"]==x["expected"] for y in x["passiveNine"])
 assert x["bodyBefore"]==x["bodyAfter"] and x["writesAfter"]-x["writesBefore"]==(0 if i==0 else 1) and (x["rawAfter"]!=x["rawBefore"])==(i!=0)
 if i==0:assert x["hit"]["action"] is None and x["node"]=="GlassLatchHandle"
 else:
  before=json.loads(x["rawBefore"]);after=json.loads(x["rawAfter"]);op=x["hit"]["action"];assert after["journal"]==before["journal"]+[{"seq":len(before["journal"])+1,"type":op,"p":None}] and before["state"][op]!=after["state"][op]
motions=load("motions");assert len(motions)==8 and sum(x["controlledLowFps"] for x in motions)==1
for x in motions:
 r=x["receipt"];assert r["authoredDry"] and r["notPhysicalTiming"] and x["bodyBefore"]==x["bodyAfter"] and [y["phase"] for y in r["frames"]]==[0,1] and len(x["matchedOrderedDraws"])==2 and x["matchedOrderedDraws"][0]["seq"]<x["matchedOrderedDraws"][1]["seq"]
 assert all(y["afterSequence"]==y["beforeSequence"]+1 and y["gapMs"]>=0 and math.isfinite(y["gapMs"]) for y in x["gaps"])
 if x["controlledLowFps"]:assert x["maxNativeDrawGap"]["gapMs"]>=100
layout=load("layouts");assert len(layout)==8 and all(r["scroll"]==r["client"] and r["body"]<=r["client"] and r["x"]==0 and r["fonts"]=="loaded" for r in layout)
rows=load("browser-raw-rows");byraw={x["name"]:x for x in rows};assert len(byraw)==22 and set(byraw)=={"original","dry-outer","dry-both","open-A-cursor","open-B-cursor","dry-recovered","pre-edge","edge-start","edge-end","A-departs","B-enters","B-departs","same-shelf-edge","temperature-trough","reload","import-open","import-recovered","new-review","cap-terminal","gl-restored","repaired","verified-single-fetch"}
orig=byraw["original"]["derived"];assert orig["traceAnalysis"]==json.loads((dist/"equipment/07-02/example-result.json").read_text()) and orig["traceAnalysis"]==byraw["dry-both"]["derived"]["traceAnalysis"]
assert byraw["pre-edge"]["derived"]["inferredGlassInterval"] is False and byraw["edge-start"]["derived"]["inferredGlassInterval"] is True and byraw["edge-end"]["derived"]["inferredGlassInterval"] is False
for name,presence in (("A-departs",[False,False]),("B-enters",[False,True]),("B-departs",[False,False]),("same-shelf-edge",[False,True])):assert [x["present"] for x in byraw[name]["derived"]["occupancy"]]==presence
assert byraw["temperature-trough"]["derived"]["reading"]=={"time_s":369,"temp_C":28.21,"co2_pct":None}
for x in rows:
 s0=json.loads(x["raw"])["state"];d=x["derived"];k="co2_pct" if s0["kind"]=="tc" else "temp_C";unused="temp_C" if k=="co2_pct" else "co2_pct"
 assert d["reading"][unused] is None and all(r[unused] is None for r in d["traceAnalysis"]["chamber"]) and d["reviewRevision"]==s0["revision"] and d["cursorS"]==s0["cursorS"]
 assert all(d["flags"][k] is False for k in ("actualEquipmentOperation","liveGasControl","culture","growth","sterility","specimenTemperature","measuredCurrentExperiment","calibration","physicalFit","crossStationTransfer"))
 for q in d["traceAnalysis"]["samples"]:assert q["statistics"][unused] is None
assert len(json.loads(byraw["cap-terminal"]["raw"])["journal"])==128 and not json.loads(byraw["cap-terminal"]["raw"])["state"]["outer"] and not json.loads(byraw["cap-terminal"]["raw"])["state"]["glass"]
charts=load("charts");assert len(charts)==8
for r in charts:
 q=r["chart"];d=byraw["original" if r["kind"]=="tc" else "temperature-trough"]["derived"];k="co2_pct" if r["kind"]=="tc" else "temp_C";assert q["viewBox"]==[640,420] and len(q["paths"])==len(q["markers"])==1 and len(q["bands"])==2
 boxes=[x["bounds"] for x in q["texts"]];assert all(0<=x[0]<x[0]+x[2]<=640 and 0<=x[1]<x[1]+x[3]<=420 for x in boxes) and all(x["client"][3]>=10 for x in q["texts"])
 def overlap(a,b):return min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0])>1 and min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1])>1
 assert all(not overlap(a,b) for i,a in enumerate(boxes) for b in boxes[:i]);assert q["paths"][0]["source"]==d["traceAnalysis"]["provenance"]["sourceFile"]
 trace=d["traceAnalysis"]["chamber"];pts=[list(map(float,v.split(","))) for v in q["paths"][0]["points"].split()];vals=[x[k] for x in trace];lo=min(vals);hi=max(vals);span=hi-lo or 1;ymin=math.floor((lo-span*.08)*10)/10;ymax=math.ceil((hi+span*.08)*10)/10
 assert len(pts)==len(trace) and all(abs(p[0]-(94+516*x["time_s"]/1800))<1e-8 and abs(p[1]-(263-211*(x[k]-ymin)/(ymax-ymin)))<1e-8 for p,x in zip(pts,trace))
for x in load("native-files"):
 p=root/x["uniquePath"];assert p.stat().st_size==x["bytes"] and sha(p.read_bytes())==x["fileSHA"] and [y["type"] for y in x["events"]]==["input","change"] and all(y["trusted"]!=x["synthetic"] and y["codes"]==x["events"][0]["codes"] and len(y["files"])==1 and y["files"][0]["sha256"]==x["fileSHA"] and y["files"][0]["name"]==p.name for y in x["events"])
assert len({x["uniquePath"] for x in load("native-files")})==10 and sum(x["synthetic"] for x in load("native-files"))==1
assert (root/"forensic.bin").read_bytes()==b"".join(x.to_bytes(2,"little") for x in [120,0,55296,13,10,56320])
unknowns={x["name"]:x for x in load("unknown-cases")};assert set(unknowns)=={"active-denied","quota-denied","startup-denied","malformed-forensic"}
for n,x in unknowns.items():
 assert x["counts"]["writes"]==0 and x["counts"]["attempts"]==(1 if n=="quota-denied" else 0) and x["unknown"]["snapshot"] is None and x["unknown"]["archive"] is None and x["unknown"]["metrics"] is None and not x["unknown"]["writable"]
 if n=="malformed-forensic":assert x["codes"]==[120,0,55296,13,10,56320] and x["sha256"]==sha((root/"forensic.bin").read_bytes()) and x["unknown"]["canRepair"] and x["unknown"]["canExport"]
 else:assert x["raw"]==next(q["raw"] for q in load("node22-canonical") if q["name"]=="A-departs") and not x["unknown"]["canExport"] and not x["unknown"]["canRepair"]
 if n in ("active-denied","quota-denied"):assert x["unknown"]["passive"]["canvasHeld"] and not x["unknown"]["passive"]["canvasVisible"]
for x in load("replacements"):
 a=x["immediate"];b=x["nextRAF"];assert a["codes"]==b["codes"]==list(map(ord,x["current"])) and a["writes"]==b["writes"]==x["writesBefore"]+1 and a["ordered"]==b["ordered"]==x["orderedBefore"] and a["passive"]["sourceUUID"]==b["passive"]["sourceUUID"]==x["before"]["sourceUUID"] and all(a["passive"]["samples"][k]["uuid"]==b["passive"]["samples"][k]["uuid"]==x["before"]["samples"][k]["uuid"] for k in ("A","B"))
theme=load("theme-proof");assert {x["name"] for x in theme}=={"healthy-writer","healthy-read-only","stale-controlled-actual-peer"}
for x in theme:
 o=x["evidence"]
 if x["name"].startswith("healthy"):
  for cb in o["callbacks"]:assert cb["sequenceAfter"]==cb["sequenceBefore"]+1 and len([b for b in o["boundary"] if b["callbackId"]==cb["id"] and b["returned"] is True])==1 and len([v for v in o["underlying"] if v["callbackId"]==cb["id"]])==1
 else:assert o["sequence"]==x["drift"]["sequence"] and o["held"]==[] and not o["passive"]["canvasVisible"] and not o["passive"]["indicatorsVisible"] and x["firstPublicGetters"]["snapshot"] is None
peers={x["name"]:x for x in load("peers")}
for n in ("stale-consent","captured-area-denied-accessor"):
 z=load(n+"-neutral-receipt");a=z["after"];b=z["before"];f=z["afterAllScreensBeforeGetter"];i=z["initialAfterTrigger"];assert z["name"]==n and a["raw"]==i["raw"]==f["raw"]==peers[n]["peerExactRaw"]!=b["raw"] and a["held"]==f["held"]==[] and all(y["writes"]==y["attempts"]==0 for y in (a,b,f,i)) and z["firstPublicGetter"]["snapshot"] is None
 if n=="stale-consent":assert a["confirm"]["trusted"] and a["confirm"]["target"]=="replacement-confirm" and z["drift"]["raw"]==a["raw"];anchor=z["drift"]
 else:
  assert z["drift"] is None and all(y["denialReads"]==0 for y in (a,b,f,i)) and any(y["trusted"] and not y["relevant"] and y["area"]=="session" for y in b["storage"]) and any(not y["trusted"] and y["area"]=="local" and not y["relevant"] for y in b["storage"]) and any(y["trusted"] and y["relevant"] and not y["suppressed"] and y["oldValue"]==b["raw"] and y["newValue"]==a["raw"] for y in i["storage"]);anchor=b
 assert all(y["passive"]["sourceRest"]==b["passive"]["sourceRest"] and y["passive"]["referenceLabelVisible"] and not y["passive"]["indicatorsVisible"] and all(x["disabled"] for x in y["controls"]) and y["geometryRows"]==0 for y in (a,i,f))
 if z["outcome"]=="actual successful visible neutral reference draw":assert a["canvasHeld"]=="clear" and a["passive"]["canvasVisible"] and a["sequence"]>anchor["sequence"] and any(x["returned"] is True and x["before"]["canvasHeld"] and not x["before"]["canvasVisible"] and x["after"]["sequence"]>anchor["sequence"] for x in a["boundary"]) and sha((root/(z["canvasScreenshot"]["name"]+".png")).read_bytes())==z["canvasScreenshot"]["sha256"]
 else:assert z["outcome"]=="honest held graphics; no current visible scene" and a["canvasHeld"]=="held" and not a["passive"]["canvasVisible"]
for gate in ("source","font"):
 for mode in ("B-A","clear-A"):
  q=peers["early-"+gate+"-"+mode]["receipt"];assert q["controller"]=="undefined" and q["draws"]==q["writes"]==0 and q["reads"]==(1 if gate=="font" else 0) and q["canvas"]=="held" and not q["held"] and sum(x["trusted"] and x["relevant"] for x in q["events"])>=2
for gate in ("source","font","lock","file"):
 q=peers["genuine-native-pagehide-"+gate];assert q["receipt"]["trusted"] and q["receipt"]["correct"] and q["receipt"]["canvas"]=="held" and not q["lateContinuationClaim"]
contexts=load("contexts");assert len(contexts)==2 and all(all(e["trusted"] for e in x["events"]) and x["unknown"]["snapshot"] is None for x in contexts) and all(not e["trusted"] for e in contexts[0]["synthetic"])
# Actual HTTP request/response/flags from ordinary no-store local server.
req=load("requests");http=[json.loads(x) for x in (root/"responses.jsonl").read_text().splitlines()];resps=[x for x in http if x["kind"]=="browser-response"];server=[x for x in http if x["kind"]=="http"]
assert not [x for x in http if x["kind"]=="browser-requestfailed"] and server and all(x["status"]==200 for x in server)
assert all(x["status"]==200 for x in resps) and all(x["cacheControl"]=="no-store, max-age=0" and not x["fromServiceWorker"] for x in resps if x["url"].startswith("http://127.0.0.1:"))
assert all(x["url"].startswith(("http://127.0.0.1:","blob:http://127.0.0.1:","data:")) for x in req)
utf8_markdown={"/equipment/07-02/geometry/model-notes.md","/equipment/07-02/records/evidence.md"}
for path in utf8_markdown:
 expected=(dist/path.lstrip("/")).read_bytes();assert expected.decode("utf-8").encode("utf-8")==expected
 matches=[x for x in resps if x["url"].startswith("http://127.0.0.1:") and urlsplit(x["url"]).path==path and not urlsplit(x["url"]).query]
 assert len(matches)==25 and all(x["resourceType"]=="fetch" and x["contentType"]=="text/markdown; charset=utf-8" and x["contentEncoding"] is None and x["contentLength"]==str(len(expected)) for x in matches)
# Independent native Request-event identity and body audit. No URL-only
# counting, no inference from an unobserved requestfinished/body, no global
# idle predicate during intentionally held source/font/lock/file promises.
life=load("request-lifecycle")
assert life==[x for x in http if x["kind"] in ("browser-request","browser-response","browser-requestfinished","browser-requestfailed")]
assert [x["sequence"] for x in life]==list(range(1,len(life)+1)) and [x["monotonicNs"] for x in life]==sorted(x["monotonicNs"] for x in life)
assert [x["requestId"] for x in req]==list(range(1,len(req)+1)) and len(life)==3*len(req)==s["requestLifecycleEvents"] and s["pendingRequestIds"]==[]
byid={x["requestId"]:x for x in req}
assert len(byid)==len(req)
def verify_lifecycle(rid):
 r=byid[rid];q=[x for x in life if x["requestId"]==rid]
 assert [x["kind"] for x in q]==["browser-request","browser-response","browser-requestfinished"]
 assert all((x["page"],x["url"],x["resourceType"])==(r["page"],r["url"],r["resourceType"]) for x in q)
 assert q[1]["responseUrl"]==r["url"] and q[1]["status"]==200 and q[1]["method"]=="GET" and not q[1]["fromServiceWorker"]
 if r["url"].startswith("http://127.0.0.1:"):assert q[1]["cacheControl"]=="no-store, max-age=0"
 return q
for rid in byid:verify_lifecycle(rid)
assert {x["requestId"] for x in life}==set(byid)
required={
 "/equipment-prototypes/07-02/current/index.html":"document","/scripts/theme.js?v=3":"script","/styles/viewer-theme.css":"stylesheet","/scripts/viewer-theme.js":"script",
 "/equipment-prototypes/07-02/current/station.css":"stylesheet","/equipment/07-02/geometry/front.webp":"image","/equipment/07-02/geometry/chamber.webp":"image","/equipment-prototypes/07-02/current/app.mjs?viewer-theme=1":"script",
 **{"/equipment-prototypes/07-02/current/"+n:"script" for n in ("state.mjs","session.mjs","rig.mjs","charts.mjs","consent.mjs")},
 **{"/fonts/"+n:"font" for n in ("urw-base35/URWGothic-Demi.otf","bodoni/BodoniMT-Compressed.ttf","tex-gyre-schola/texgyreschola-regular.otf")},
 **{"/vendor/three/"+n:"script" for n in ("three.module.js","OrbitControls.js","three.core.js")},
 **{"/equipment/07-02/"+n:"fetch" for n in ("geometry/heracell-vios-160i.glb","solver.mjs","records/tc180-co2.csv","records/center-temperature.csv","example-result.json","example-samples.json","verification.json","geometry/model-notes.md","records/evidence.md")},
 "/simulations/crystal-palace/working-models/07-02.glb.gz":"fetch"}
assert len(required)==29
def relurl(u,origin):
 if u.startswith(origin+"/"):return u[len(origin):]
 assert u.startswith("blob:"+origin+"/")
 return u
def audit_departure_network(f,gate,label,origin,expected,blob=False,peerOnly=False):
 q=json.loads((root/f).read_text());assert q["complete"] and q["gate"]==gate and q["label"]==label and q["expected"]==expected and q["wantBlob"]==blob and q["peerOnly"]==peerOnly and not q["pendingIds"]
 rows=[byid[r] for r in q["requestIds"]];assert len({r["requestId"] for r in rows})==len(rows)==len(expected)+int(blob)
 assert all(r["page"]==label for r in rows)
 assert q["events"]==[x for x in life if x["requestId"] in q["requestIds"]]
 assert all(verify_lifecycle(r["requestId"]) for r in rows)
 # Page-scope pre snapshot must preserve exact event prefix through native
 # finish; later one real peer navigation is checked separately by ID.
 page_life=[x for x in life if x["page"]==label]
 assert q["allPageEvents"]==page_life[:len(q["allPageEvents"])] and all(x in q["allPageEvents"] for x in q["events"])
 relatives=[(relurl(r["url"],origin),r["resourceType"]) for r in rows]
 assert sorted(x for x in relatives if not x[0].startswith("blob:"))==sorted(expected.items()) and len([x for x in relatives if x[0].startswith("blob:") and x[1]=="script"])==int(blob)
 body_ids={r["requestId"] for r in rows if r["resourceType"]=="fetch" or relurl(r["url"],origin) in ("/qa-peer.html","/equipment-prototypes/07-02/current/index.html","/equipment-prototypes/07-02/current/app.mjs?viewer-theme=1","/equipment-prototypes/07-02/current/rig.mjs","/scripts/viewer-theme.js","/vendor/three/three.module.js")}
 assert len(body_ids)==(1 if peerOnly else 15) and len(q["bodyRequiredIds"])==len(q["bodies"])==len(body_ids) and set(q["bodyRequiredIds"])=={b["requestId"] for b in q["bodies"]}==body_ids
 for b in q["bodies"]:
  r=byid[b["requestId"]];relative=relurl(r["url"],origin)
  original=b"<!doctype html><title>QA independent origin peer</title>" if relative=="/qa-peer.html" else (dist/urlsplit(relative).path.lstrip("/")).read_bytes()
  assert b["bodyPath"]=="departure-native-bodies/"+gate+"/"+label+"/"+str(b["requestId"])+".bin"
  actual=(root/b["bodyPath"]).read_bytes()
  assert b["url"]==r["url"] and b["resourceType"]==r["resourceType"] and b["bytes"]==len(actual)==len(original) and b["sha256"]==b["expectedSHA"]==sha(actual)==sha(original) and b["exact"] is True and actual==original
  response=verify_lifecycle(b["requestId"])[1];assert all(b[k]==response[k] for k in ("contentType","contentEncoding","contentLength"))
  if relative in utf8_markdown:assert b["contentType"]=="text/markdown; charset=utf-8" and b["contentEncoding"] is None and b["contentLength"]==str(len(original))
 return set(q["requestIds"])
def verify_held_body(h,origin,stage):
 assert h["url"]==origin+"/equipment/07-02/solver.mjs" and h["status"]==200 and h["cache"]=="no-store, max-age=0" and all(h[k] is True for k in ("nativeResponse","nativeMethod","prototypeUnchanged","returnedSameResponse","receiverSame","bodyUsedAfter","nativeCompleted","nativeArrayBuffer")) and h["invocations"]==1 and h["argsLength"]==0 and h["bodyUsedBefore"] is False
 assert h["bytes"]==10576 and h["sha256"]==sha((dist/"equipment/07-02/solver.mjs").read_bytes())=="9873bffd05cf66f05e9edcabe97532ad042b465d97f5f7583fbc4e5c81070c85"
 held=(all(h[k] is False for k in ("releaseRequested","returned","returnedSameBuffer","appDigestSameBuffer","appDigestAfterRelease")) and h["appDigestCalls"]==0 and h["appDigestAlgorithm"] is None)
 released=(all(h[k] is True for k in ("releaseRequested","returned","returnedSameBuffer","appDigestSameBuffer","appDigestAfterRelease")) and h["appDigestCalls"]==1 and h["appDigestAlgorithm"]=="SHA-256")
 optional=(h["releaseRequested"] is True and h["returnedSameBuffer"]==h["returned"] and (released or h["appDigestCalls"]==0 and h["appDigestSameBuffer"] is False and h["appDigestAfterRelease"] is False and h["appDigestAlgorithm"] is None))
 assert {"held":held,"released":released,"optional":optional}[stage]
departures=load("departures");assert [x["gate"] for x in departures]==["source","font","lock","file"] and s["departureCases"]==4
original_raw=next(x["raw"] for x in load("node22-canonical") if x["name"]=="A-departs")
departure_ids=set()
for d in departures:
 gate=d["gate"];b=d["before"];p=d["peerBefore"];n=d["nativeBefore"];a=d["nativeAfter"];m=d["microtask"];z=d["peerAfter"];origin=b["origin"]
 assert origin.startswith("http://127.0.0.1:") and b["url"]==origin+"/equipment-prototypes/07-02/current/index.html" and d["namedReady"] is True and d["complete"] is True
 assert b["raw"]==p["raw"]==n["raw"]==a["raw"]==d["postRaw"]==z["raw"]==original_raw and b["writes"]==b["attempts"]==p["writes"]==n["writes"]==n["attempts"]==a["writes"]==a["attempts"]==d["postWrites"]==z["writes"]==0
 assert p["origin"]==z["origin"]==origin and b["held"]==p["held"] and len(b["held"])==int(gate in ("lock","file")) and p["available"]==(gate in ("source","font")) and z["available"] and z["navigationAvailable"]
 assert all(x["name"]=="bts.instrument.07-02.current.v1" and x["mode"]=="exclusive" for x in b["held"])
 assert b["canvas"]==n["canvas"]==("clear" if gate=="file" else "held")
 if gate=="source":
  assert b["sourceWait"] and b["sourceResume"]=="function" and b["controller"]=="undefined" and b["reads"]==b["draws"]==b["moduleBlobs"]==0 and b["scene"] is None and a["sourceWait"]
  for h in (b,n,a):verify_held_body(h["heldSourceBody"],origin,"held");assert h["moduleBlobs"]==0 and h["reads"]==0 and h["controller"]=="undefined"
  if m is not None:verify_held_body(m["heldSourceBody"],origin,"optional");assert m["moduleBlobs"]==m["reads"]==0 and m["controller"]=="undefined"
 elif gate=="font":assert b["fontWait"] and not b["fontReleased"] and b["controller"]=="undefined" and b["reads"]==1 and b["draws"]==0 and b["scene"] is None and a["fontWait"]
 elif gate=="lock":assert b["lockEntered"]==a["lockEntered"]==1 and b["lockPassed"]==a["lockPassed"]==0 and b["lockResume"]=="function" and b["controller"]=="undefined"
 else:assert b["fileWaiting"]==a["fileWaiting"]==1 and b["fileResume"]=="function" and b["controller"]=="object" and b["scene"]["sourceVisible"] and b["scene"]["indicatorsVisible"]
 assert n["trusted"] and n["correct"] and a["trusted"] and a["correct"] and n["gate"]==a["gate"]==gate and n["draws"]==a["draws"] and a["canvas"]=="held" and not a["visible"] and a["identity"]=="Unknown saved state" and "Page departed" in a["authority"] and a["journalRows"]==0 and "No recovered archive selection" in a["chart"] and a["exportDisabled"] and a["resultDisabled"]
 if a["scene"] is not None:assert not a["scene"]["indicatorsVisible"] and not a["scene"]["canvasVisible"] and a["scene"]["sourceUUID"]==n["scene"]["sourceUUID"]
 if m is not None:assert m["raw"]==original_raw and m["writes"]==m["attempts"]==0 and m["canvas"]=="held" and m["draws"]==a["draws"]
 station=audit_departure_network(d["preNetwork"],gate,"pagehide-"+gate,origin,required,blob=gate!="source")
 prepeer=audit_departure_network(d["peerNetwork"],gate,"departure-peer-"+gate,origin,{"/qa-peer.html":"document"},peerOnly=True)
 postpeer=audit_departure_network(d["postNetwork"],gate,"pagehide-"+gate,origin,{"/qa-peer.html":"document"},peerOnly=True)
 assert not station&prepeer and not station&postpeer and not prepeer&postpeer and max(station)<min(postpeer) and not departure_ids&(station|prepeer|postpeer)
 departure_ids|=station|prepeer|postpeer
 assert peers["genuine-native-pagehide-"+gate]["receipt"]==a and peers["genuine-native-pagehide-"+gate]["microtask"]==m
assert len(departure_ids)==4*29+3+8
# Earlier actual B→A/clear→A source startup cases hold the same native
# ArrayBuffer pre-product-digest and release it into the surviving page.
early_body_ids=set()
for mode in ("B-A","clear-A"):
 label="early-source-"+mode;q=peers[label];before=q["heldBodyBefore"];after=q["heldBodyAfter"];h=before["body"];origin=h["url"].removesuffix("/equipment/07-02/solver.mjs")
 verify_held_body(h,origin,"held");verify_held_body(q["heldBodyBeforeRelease"],origin,"held");verify_held_body(after["body"],origin,"released")
 assert before["raw"]==q["receipt"]["raw"]==original_raw and before["writes"]==before["attempts"]==before["reads"]==before["draws"]==before["blobs"]==0 and before["controller"]=="undefined" and not before["held"] and after["blobs"]==0 and after["fetches"]==1
 assert load(label+"-held-body-before")==before and load(label+"-held-body-before-release")==q["heldBodyBeforeRelease"] and load(label+"-held-body-after")==after
 ids=audit_departure_network(q["heldBodyNetwork"],label,label,origin,required)
 assert not ids&departure_ids and not ids&early_body_ids;early_body_ids|=ids
assert len(early_body_ids)==58
modules=[];blobs=load("blob-pages");all_urls={b["url"] for p in blobs for b in p["all"]}
for label in ("early-source-B-A","early-source-clear-A","pagehide-source"):
 p=next(x for x in blobs if x["page"]==label);assert len(p["source"])==1 and not p["module"] and p["fetches"]==1
 h=p["source"][0]["heldBody"];origin=h["url"].removesuffix("/equipment/07-02/solver.mjs")
 if label=="pagehide-source":verify_held_body(h,origin,"held");assert h==departures[0]["before"]["heldSourceBody"]
 else:verify_held_body(h,origin,"released");assert h==peers[label]["heldBodyAfter"]["body"]
original=dist/"equipment/07-02/solver.mjs";h=sha(original.read_bytes());assert original.stat().st_size==10576 and h=="9873bffd05cf66f05e9edcabe97532ad042b465d97f5f7583fbc4e5c81070c85"
for p in blobs:
 assert p["fetches"]==len(p["source"])==1 and p["source"][0]["status"]==200 and p["source"][0]["cache"]=="no-store, max-age=0"
 for b in p["module"]:
  modules.append(b["url"]);assert b["type"]=="text/javascript" and b["bytes"]==10576 and b["sha256"]==h and b["url"] in p["revokes"]
  a=[x for x in req if x["url"]==b["url"]];r=[x for x in resps if x["url"]==b["url"]];assert len(a)==len(r)==1 and a[0]["resourceType"]==r[0]["resourceType"]=="script" and r[0]["status"]==200 and a[0]["page"]==r[0]["page"]==p["page"]
assert len(set(modules))==len(modules)==21 and all(x["url"] in all_urls for x in req if x["url"].startswith("blob:"))
src=[x for x in req if x["url"].endswith("/equipment/07-02/solver.mjs")];sr=[x for x in resps if x["url"].endswith("/equipment/07-02/solver.mjs")]
assert len(src)==len(sr)==len(blobs) and all(x["resourceType"]=="fetch" for x in src+sr) and sum(x["page"]=="operator" for x in src)==2
poison=next(x for x in blobs if x["page"]=="returned-source-poison");q=poison["source"][0];assert not poison["module"] and q["poisoned"] and q["originalLength"]==q["returnedLength"]==10576 and q["originalSHA"]==h and q["returnedSHA"]!=h
positive=next(x for x in blobs if x["page"]=="verified-first-no-second");assert len(positive["module"])==1 and not positive["source"][0]["poisoned"]
assert not load("errors") and not load("dialogs")
assert derived_failures==load("visual-failures") and len(derived_failures)==s["visualFailures"] and s["passQA"]==(not derived_failures)
print("Independent actual material evidence and native visual predicates rederived; visual failures:",len(derived_failures))
assert not derived_failures,("Strict actual visual-only final hold",derived_failures)
print("Independent actual standard dist source/geometry/authority/native chart/artifact evidence and 22 exact browser rows verified; human native pixel inspection still required.")
