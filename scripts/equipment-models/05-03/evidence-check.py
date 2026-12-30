"""Independent exact retained raw/derived, native browser and screenshot consistency gates."""
import json,hashlib,sys,math
from pathlib import Path
from urllib.parse import urlsplit
from PIL import Image
out=Path(sys.argv[1]);dist=Path(sys.argv[2])
def j(n):return json.loads((out/n).read_text())
def sha(b):return hashlib.sha256(b).hexdigest()
def filecheck(n,h,sz=None):
 b=(out/n).read_bytes();assert sha(b)==h and (sz is None or len(b)==sz),(n,len(b),h);return b
expected={"events":131,"screens":58,"crops":38,"metrics":25,"pointers":5,"motions":21,"nativeFiles":13,"replacements":10,"contexts":3,"peers":2,"layouts":4,"charts":7,"exports":18,"science":7,"rawRows":19,"themeProofs":3}
s=j("summary.json");assert s["passQA"] is True and all(s[k]==v for k,v in expected.items()) and s["browser"] and not s["errors"] and not s["dialogs"]
screens=j("screens.json");assert len({x["name"] for x in screens})==58
for q in screens:
 b=filecheck(q["name"]+".png",q["sha256"])
 with Image.open(out/(q["name"]+".png")) as im:assert im.size==(q["width"],q["height"]);im.verify()
for x in j("crops.json"):
 filecheck(x["name"],x["sha256"]);assert x["glyphHeight"]>=14 and x["darkFraction"]>=.4
metric=j("metrics.json");assert {v["name"] for v in metric}=={"overall","front","rear","side","plan","hatch","bay","probe","chuck","park","cantilever","screen","math"}
for v in metric:
 assert v["camera"]["backing"]==[1600,1340] and v["png"]["width"]==1600 and v["png"]["height"]==1340 and all(v["rect"]["ownership"])
 assert all(abs(v["projectedVectors"][i][k]-v["expectedDelta"][i][k])<.002 for i in range(3) for k in range(2))
 if "unit" in v:assert abs(v["tickPixels"]-v["physicalM"]*v["scale"])<.002 and len(v["barPixels"])==9 and all(x["match"]>=3 for x in v["barPixels"])
 if v["name"]=="overall":
  q=v["overallCameraCorrection"];assert q["fixedWidthM"]==2.30 and v["camera"]["zoom"]==1 and abs(math.dist(q["actualEyeShiftM"],[0,0,0])-.045)<1e-7 and math.dist(q["actualEyeShiftM"],q["expectedShiftM"])<1e-7 and math.dist(q["actualTargetShiftM"],q["expectedShiftM"])<1e-9 and math.dist(q["priorDirection"],q["actualDirection"])<1e-7
  assert v["sourceCorners"]==1712 and 102<v["sourceBounds"][1]<v["sourceBounds"][3]<1399 and abs(q["projectedUpShiftPx"]-.045*1600/2.3)<1e-10
for v in j("motions.json"):
 q=j(v["file"]);r=q["receipt"];assert r["authoredDry"] and r["notPhysicalTiming"] and len(q["matchedIndices"])==len(r["path"])-1 and q["matchedIndices"]==sorted(set(q["matchedIndices"]))
 assert all(q["observer"][i]["renderAfter"]>q["observer"][i]["renderBefore"] for i in q["matchedIndices"])
rawrows={x["name"]:x for x in j("browser-raw-rows.json")};assert len(rawrows)==19
for n,r in rawrows.items():assert (out/("browser-"+n+".json")).read_bytes()==r["raw"].encode() and json.loads(r["raw"])["flags"]==r["derived"]["flags"]
for r in j("exports.json"):
 assert filecheck(r["file"],r["sha256"],r["bytes"]) and r["sha256"]==rawrows[r["name"]]["derived"][{"result":"resultSHA","grid":"apparentGridSHA","csv":"profileCsvSHA"}[r["kind"]]] and r["rawSHA"]==sha(rawrows[r["name"]]["raw"].encode())
for r in j("native-files.json"):
 filecheck(r["name"],r["fileSHA"],r["bytes"]);assert len(r["events"])==2 and all(x["trusted"]!=r["synthetic"] and x["files"][0]["sha256"]==r["fileSHA"] for x in r["events"])
for x in j("replacements.json"):
 assert x["confirm"]["trusted"] and x["orderedRequests"]==x["orderedCallbacks"]==0 and x["immediate"]["rawSHA"]==x["observed"]["rawSHA"] and x["immediate"]["writes"]==x["before"]["writes"]+1
 for phase in ("before","immediate","observed"):
  f=x[phase]
  if f["rawFile"]:filecheck(f["rawFile"],f["rawSHA"],f["rawBytes"])
for c in j("charts.json"):assert all(q["actual"]==q["expect"] for q in c["pixels"]) and all(x["client"][3]>=10 for x in c["actual"]["texts"])
for n in ("ridge8","archive-scan"):
 r=j(n+"-screen-texture.json");assert all(x["actual"]==x["expect"] for x in r["texture"]["rows"])
for f in j("layouts.json"):assert f["client"]==f["scroll"] and f["body"]<=f["client"] and f["x"]==0
theta={x["name"]:x for x in j("theme-proof.json")};t=theta["stale-peer-before-callback"];assert t["deliberateInterleaving"] and t["pre"]["raw"]!=t["drift"]["raw"]==t["peerExactRaw"]==t["evidence"]["raw"] and t["evidence"]["sequence"]==t["drift"]["sequence"] and not t["evidence"]["held"] and not t["evidence"]["passive"]["sourceVisible"] and not t["evidence"]["passive"]["canvasVisible"]
for n in ("healthy-light","read-only-light"):assert all(x["sequenceAfter"]==x["sequenceBefore"]+1 for x in theta[n]["evidence"]["callbacks"])
for r in j("startup.json"):
 assert not r.get("failed") and len(r["blobs"])==1 and r["blobs"][0]["sha256"]=="76dede75967dc808bfb4fe68ce44b16bc028725208f5c43bfa9ee54474ca682a" and r["blobs"][0]["bytes"]==6611 and r["blobs"][0]["url"] in r["revocations"] and r["webgl"].startswith("WebGL 2") and r["renderer"] and r["attached"]
response=[json.loads(l) for l in (out/"responses.jsonl").read_text().splitlines()]
path="/equipment-prototypes/05-03/current/solver.mjs";reqs=j("requests.json")
for name in ("operator","verified-blob","poison-first"):
 q=[x for x in reqs if x["page"]==name and urlsplit(x["url"]).path==path];assert len(q)==1 and q[0]["resourceType"]=="fetch",(name,q)
 z=[x for x in response if x.get("kind")=="browser-response" and x.get("page")==name and urlsplit(x["url"]).path==path];assert len(z)==1 and z[0]["status"]==200 and z[0]["resourceType"]=="fetch",(name,z)
for r in j("startup.json"):
 u=r["blobs"][0]["url"];assert u.startswith("blob:http://127.0.0.1:") and any(x["page"]==r["label"] and x["url"]==u and x["resourceType"]=="script" for x in reqs),(r["label"],u)
assert (out/"original-mesa.json").read_bytes()==(dist/"equipment/05-03/reference-grid.json").read_bytes()
assert (out/"damaged.utf16le.bin").read_bytes()==b"".join(x.to_bytes(2,"little") for x in (120,0,55296,13,10))
print("Retained exact actual screenshots/crops, original native source/Blob, canonical and native exports, ordered frames, source authority and analytical AFM evidence consistency verified.")

