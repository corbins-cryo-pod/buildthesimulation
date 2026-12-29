"""Independent audit of retained actual raw browser evidence; not a hardware, DRC, or commercial solver qualification."""
import hashlib,json,sys,math
from pathlib import Path
from PIL import Image
out=Path(sys.argv[1]);public=Path(sys.argv[2])
def load(n):return json.loads((out/n).read_text())
def hash_file(n):return hashlib.sha256((out/n).read_bytes()).hexdigest()
def canonical(b):return json.loads(b)
summary=load("summary.json");expected=dict(events=125,screens=108,crops=40,metrics=38,pointers=15,motions=4,nativeFiles=19,replacements=9,maps=24,exports=6,science=7,rawRows=22,contexts=3,peers=2)
assert summary["passQA"] and all(summary[k]==v for k,v in expected.items()) and not summary["errors"] and not summary["dialogs"]
assert not load("errors.json") and not load("dialogs.json");events=load("events.json");assert len(events)==125
screens=load("screens.json");crops=load("crops.json");assert len({x["name"] for x in screens})==108 and len({x["name"] for x in crops})==40
for x in screens:
 n=x["name"]+".png";assert hash_file(n)==x["sha256"]
 with Image.open(out/n)as im:assert im.size==(x["width"],x["height"]);im.verify()
for x in crops:assert hash_file(x["name"])==x["sha256"] and x["glyphHeight"]>=14 and x["darkFraction"]>=.4
metrics=load("metrics.json");assert len(metrics)==38
assert {x["name"] for x in metrics}=={"overall","front","rear","side","plan","installation","main","reference","keys","switch","slab"}
for x in metrics:
 q=x["rect"];assert q["width"]==q["bufferWidth"]==q["canvasWidth"]==1600 and q["height"]==q["bufferHeight"]==q["canvasHeight"]==1340 and q["dpr"]==1 and q["scrollX"]==q["scrollY"]==0 and all(q["ownership"]) and q["border"]==q["padding"]==["0px"]*4
 assert x["png"]["width"]==1600 and x["png"]["height"]==1340 and all(abs(y-1600/x["widthM"])<.002 for y in x["projectedPixelsPerUnitXY"])
 if x["name"] in {"main","reference","keys","switch","slab"}:
  mm=20 if x["name"] in {"keys","switch"} else 50
  assert abs(x["tickPixels"]-mm/1000*x["scale"])<.002 and len(x["barPixels"])==9 and all(v["match"]>=3 for v in x["barPixels"])
  assert x["label"]["sourceLabel"]==f"Authored_scale_{x['name']}_{mm}mm_label"
  if x["name"] in {"main","reference"}:assert len(x["actualScreenPixels"])>=6 and sum(v["field"] for v in x["actualScreenPixels"])>=2 and all(v["match"]>=3 for v in x["actualScreenPixels"])
 else:assert x["sourceCorners"]==232 and x["widthM"]==2.24
# Physical composed reference pixels only: both old border rays are occluded
# by the original tower. All other old points and native canvas gates remain.
refmetrics=[x for x in metrics if x["name"]=="reference"];assert len(refmetrics)==12 and len({x["referenceOcclusion"]["sourceRoot"] for x in refmetrics})==1 and len({x["referenceOcclusion"]["screenUUID"] for x in refmetrics})==1
for x in refmetrics:
 q=x["referenceOcclusion"];assert q["oldOriginalCount"]==q["fixedVisibleCount"]==len(x["actualScreenPixels"]) and q["allOtherPointsUnchanged"] and q["visibleSubstitutes"]==[[950,100],[950,450]]
 assert [v["raster"] for v in q["oldHidden"]]==[[980,100],[980,450]]
 with Image.open(out/(x["screen"]+".png")) as raw_img:
  img=raw_img.convert("RGB")
  def actual_pixels(xy):
   xx,yy=map(round,xy);assert 2<xx<img.width-2 and 2<yy<img.height-2
   return [list(img.getpixel((i,j))) for i in range(xx-1,xx+2) for j in range(yy-1,yy+2)]
  for v in q["oldHidden"]:
   assert v["excludedFromTextureMatch"] and v["expectedFirstSource"]=="tower" and v["expectedMaterial"]=="enamel" and len(v["actualComposedPixels"])==9 and actual_pixels(v["pixel"])==v["actualComposedPixels"]
  for v in x["actualScreenPixels"]:
   if v["raster"] in ([950,100],[950,450]):
    actual=actual_pixels(v["pixel"]);assert actual==v["pixels"] and sum(max(abs(a-b) for a,b in zip(px,v["rgb"]))<=12 for px in actual)==v["match"] and v["match"]>=3
 assert not any(v["raster"] in ([980,100],[980,450]) for v in x["actualScreenPixels"])
 assert [v["raster"] for v in x["actualScreenPixels"] if v["raster"] in ([950,100],[950,450])]==[[950,100],[950,450]]
proof=[x for x in refmetrics if "genuinePassiveProof" in x["referenceOcclusion"]];assert len(proof)==1 and proof[0]["screen"]=="default-dark-reference"
proof=proof[0]["referenceOcclusion"]["genuinePassiveProof"];assert [v["raster"] for v in proof]==[[980,100],[950,100],[980,450],[950,450]]
for v in proof:
 p=v["pointer"];assert p["name"]=="Authored_reference_inset" and p["hit"]["node"]==("tower" if v["raster"][0]==980 else "reference_screen") and p["hit"]["material"]==("enamel" if v["raster"][0]==980 else "blue") and p["hit"]["action"] is None and p["hit"]["blocked"] and p["writesBefore"]==p["writesAfter"] and p["beforeSHA"]==p["afterSHA"] and p["journalBefore"]==p["journalAfter"]
 assert [e["type"] for e in p["pointer"]]==["pointerdown","pointerup"] and all(e["trusted"] and e["target"] and e["owned"] for e in p["pointer"])
maps=load("maps.json");assert len(maps)==24 and sum(x["mobile"] for x in maps)==12
assert {x["name"].split("-")[0] for x in maps}=={"default","reverse","equal","negative","custom","grid64"}
for x in maps:
 r=x["report"];assert len(x["expectedArcs"])==r["mesh"]["nx"]+1 and len(x["expectedCells"])==len(r["points"])
 for k in ("nativePotential","screenPotential"):assert len(x["draw"][k]["arcs"])==len(x["expectedArcs"])
 for k in ("nativePotential","nativeBoundary"):
  q=x[k];assert all(v["match"]>=3 for v in q["pixels"]) and len(q["fontMeasures"])==2
  if x["mobile"]:assert all(v["nominalCssPx"]>=10 for v in q["fontMeasures"])
 assert [v["text"] for v in x["draw"]["nativePotential"]["texts"]]==[v["text"] for v in x["draw"]["screenPotential"]["texts"]]
 assert [v["text"] for v in x["draw"]["nativeBoundary"]["texts"]]==[v["text"] for v in x["draw"]["screenBoundary"]["texts"]]
science=load("science.json");assert {x["name"] for x in science}=={"default","grid32","reverse","equal","negative","custom","grid64"}
for x in science:
 r=x["report"];c=r["configuration"];L,H,D=[c[k]/1000 for k in ("lengthMm","heightMm","depthMm")];dv=c["leftV"]-c["rightV"];sigma=c["sigmaSm"];calc=sigma*H*D*dv/L;center=(c["leftV"]+c["rightV"])/2
 assert abs(r["total"]["currentA"]-calc)<1e-7 and abs(r["total"]["centerV"]-center)<1e-7 and all(abs(v["potentialV"]-(c["leftV"]-dv*v["xM"]/L))<1e-7 and abs(v["electricXVm"]-dv/L)<1e-6 and abs(v["currentDensityAm2"]-sigma*dv/L)<1e-6 for v in r["points"])
 assert [v["nx"] for v in r["study"]]==[8,16,32] and all(v["currentErrorA"]<1e-7 and v["maxPotentialErrorV"]<1e-7 for v in r["study"]) and not r["provenance"]["measuredHardware"] and x["roundoffNotConvergenceOrder"]
raws=load("browser-raw-rows.json");assert len(raws)==22 and len({x["name"] for x in raws})==22;lookup={x["name"]:x for x in raws}
for x in raws:
 assert (out/x["file"]).read_bytes()==x["raw"].encode() and hash_file(x["file"])==x["rawSha256"]
 q=json.loads(x["raw"]);s=q["state"];assert q["schema"]=="bts.multiphysics.dry-current.v1" and s["configRevision"]==x["configRevision"] and s["solverRevision"]==x["solverRevision"] and not q["flags"]["measuredHardware"] and "result" not in s
 if x["resultSha256"] is not None:
  assert hash_file(x["resultFile"])==x["resultSha256"] and hash_file(x["csvFile"])==x["csvSha256"] and (out/x["resultFile"]).stat().st_size==x["resultBytes"] and (out/x["csvFile"]).stat().st_size==x["csvBytes"]
  r=load(x["resultFile"]);assert r["configuration"]==s["config"] and r["revision"]==s["solverRevision"] and r["inputRevision"]==s["inputRevision"] and r["total"]["currentA"]==x["currentA"] and r["total"]["centerV"]==x["centerV"]
 else:assert x["csvSha256"] is None and x["resultBytes"]==x["csvBytes"]==0 and s["solvedConfigRevision"] is None
for x in load("exports.json"):
 q=lookup[x["name"]];assert hash_file(x["jsonFile"])==x["jsonSHA"] and hash_file(x["csvFile"])==x["csvSHA"]==q["csvSha256"] and q["resultSha256"]==x["actualResultSHA"] and x["rawSHA"]==q["rawSha256"];v=load(x["jsonFile"]);assert v["result"]==load(q["resultFile"]) and v["producer"]["physical"] is False
assert (out/"original-archive.json").read_bytes()==(public/"equipment/01-02/example-result.json").read_bytes()
pointers=load("pointers.json");assert len(pointers)==15 and all([v["type"] for v in x["pointer"]]==["pointerdown","pointerup"] and all(v["trusted"] and v["target"] and v["owned"] for v in x["pointer"]) for x in pointers)
assert sum(x["writesAfter"]-x["writesBefore"] for x in pointers)==7 and all(v["pointer"] in pointers for v in proof)
for x in load("motions.json"):
 q=load(x["file"]);assert [z["phase"] for z in q["receipt"]["frames"]]==["rest","actuated","released"] and len(q["matchedIndices"])==2 and q["perturbedTimestamp"]==x["perturbedTimestamp"] and q["heldScreenshot"]==x["heldScreenshot"]
 assert q["receipt"]["frames"][0]["specimen"]==q["receipt"]["frames"][1]["specimen"]==q["receipt"]["frames"][2]["specimen"]
assert sum(x["perturbedTimestamp"] for x in load("motions.json"))==2
native=load("native-files.json");assert len(native)==19 and sum(x["synthetic"] for x in native)==1
for x in native:assert [e["type"] for e in x["events"]]==["input","change"] and all(e["trusted"]!=x["synthetic"] and e["files"][0]["sha256"]==x["fileSHA"] for e in x["events"]) and hash_file(x["name"])==x["fileSHA"]
repl=load("replacements.json");assert len(repl)==9
for x in repl:
 assert x["confirm"]["trusted"] and x["writes"]==1 and x["orderedRequests"]==x["orderedCallbacks"]==0 and x["restored"]
 for k in ("before","immediate","observed"):
  p=x[k]
  if p["rawFile"]:assert hash_file(p["rawFile"])==p["rawSHA"]
 assert x["immediate"]["rawSHA"]==x["observed"]["rawSHA"] and x["immediate"]["metrics"]["specimen"]==x["observed"]["metrics"]["specimen"] and not x["immediate"]["busy"] and not x["observed"]["busy"]
assert len(load("context.json"))==3 and len(load("peers.json"))==2 and all(x["writes"]==0 and not x["writable"] and not x["canExport"] for x in load("peers.json"))
assert load("gl-drift-pre-restore.json")["after"]["graphics"]=="held" and load("gl-drift-pre-restore.json")["metrics"]["specimen"] is None
assert len(load("layouts.json"))==14
requests=load("requests.json");assert requests and all(x.startswith(("http://127.0.0.1:","blob:http://127.0.0.1:","data:")) for x in requests)
# The original self-contained module is acquired with fetch, then executed
# from the verified Blob. A script-type HTTP response is not expected.
response=[json.loads(x) for x in (out/"responses.jsonl").read_text().splitlines()]
proof=[x for x in events if x["step"]=="actual exact verified Blob original, first poison failclosed"];assert len(proof)==1
proof=proof[0];exact=(public/"equipment/01-02/solver.mjs").read_bytes();assert hashlib.sha256(exact).hexdigest()==proof["sourceSHA"]=="43b5e962ea2f80b8f9fca20b79f6ffcc0da9df21604799ee71a274588a61a949"
assert len(proof["goodRequests"])==len(proof["poisonRequests"])==1 and proof["goodRequests"]==proof["poisonRequests"]
source=proof["goodRequests"][0];assert source.startswith("http://127.0.0.1:") and source.endswith("/equipment-prototypes/01-02/current/solver.mjs")
for page in ("verified-original-once","poison-first"):
 hits=[r for r in response if r.get("page")==page and r.get("kind")=="browser-response" and r.get("url")==source]
 assert len(hits)==1 and hits[0].get("resourceType")=="fetch" and hits[0].get("method")=="GET" and hits[0].get("status")==200,(page,hits)
# Positive execution is independently demonstrated by the actual canonical
# record and original numerical report after the genuine source action. The
# poisoned first response is separately asserted fail-closed by the harness.
observed=lookup["verified-Blob"];ref=lookup["default"]
assert all(observed[k]==ref[k] for k in ("raw","rawSha256","resultSha256","csvSha256","resultBytes","csvBytes","currentA","centerV","configRevision","solverRevision")) and observed["resultSha256"] is not None
assert not [r for r in response if r.get("page") in ("verified-original-once","poison-first") and r.get("kind")=="browser-requestfailed" and r.get("url")==source]
console=load("console.json");readbackWarnings=[v for v in console if v["type"]=="warning" and v["text"].startswith("Canvas2D: Multiple readback operations using getImageData are faster")];otherConsole=[v["type"] for v in console if v not in readbackWarnings]
print(json.dumps({"exactRetainedEvidence":True,**expected,"independentAnalyticCases":len(science),"qaReadbackPerformanceWarnings":len(readbackWarnings),"otherConsoleTypes":sorted(set(otherConsole)),"scope":"Actual bounded uniform-slab arithmetic and rendering, no physical or biological qualification"}))
