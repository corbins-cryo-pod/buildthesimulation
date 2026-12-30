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
expected={"events":131,"screens":58,"crops":38,"metrics":25,"pointers":5,"motions":21,"nativeFiles":13,"replacements":10,"contexts":3,"peers":2,"layouts":4,"charts":7,"exports":18,"science":7,"rawRows":19,"themeProofs":3,"screenHeadingProofs":2}
s=j("summary.json");assert s["passQA"] is True and all(s[k]==v for k,v in expected.items()) and s["browser"] and not s["errors"] and not s["dialogs"]
# Retained strict zero-pageerror independently crosschecked with the exact
# standard published source context, including the append-only provenance.
assert j("errors.json")==s["errors"]==[]
pr=j("pageerror-source.json");assert set(pr["source"])=={"app","rig","sharedViewer"}
for q in pr["source"].values():
 b=(dist/q["path"]).read_bytes();assert len(b)==q["bytes"] and sha(b)==q["sha256"]
assert pr["source"]["app"]["sha256"]=="56b5a7247c4f0211b1791796f9c00b7868177c5de97ca45193422f5f936a2c11"
assert pr["source"]["rig"]["sha256"]=="1471216bcf7e18d5e24b02c8222abc93dc1ba1801e25e34aa122c15adb6c87f6"
assert pr["source"]["sharedViewer"]["sha256"]=="abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6"
assert not any(json.loads(l).get("kind")=="pageerror" for l in (out/"responses.jsonl").read_text().splitlines())
contexts=j("contexts.json")
rawrows_held={x["name"]:x for x in j("browser-raw-rows.json")}
for context,name,row in (("actual-gl","loaded-loss","ridge8"),("gl-clear","parked-loss","gl-fresh")):
 ref=next(x for x in contexts if x["name"]==context);assert ref["heldGraphics"]==name+"-held-graphics.json"
 q=j(ref["heldGraphics"]);assert q["name"]==name
 a,b=q["before"],q["held"]
 assert a["raw"]==b["raw"]==rawrows_held[row]["raw"] and a["writes"]==b["writes"] and a["attempts"]==b["attempts"] and a["at"]<b["at"]
 assert not a["actualLost"] and a["canvasHeld"]=="clear" and b["actualLost"] and b["canvasHeld"]=="held" and b["hidden"]=="true" and b["cursorDisabled"] and b["inert"] and not b["body"]["canvasVisible"]
 assert a["body"]["sourceUUID"]==b["body"]["sourceUUID"] and a["body"]["couponUUID"]==b["body"]["couponUUID"]
 if name=="loaded-loss":
  c=q["restored"];assert c["raw"]==a["raw"] and c["writes"]==a["writes"] and c["attempts"]==a["attempts"] and c["cursorDisabled"]==a["cursorDisabled"] and c["body"]["couponUUID"]==a["body"]["couponUUID"] and not c["actualLost"] and c["canvasHeld"]=="clear" and b["at"]<c["at"]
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
# Independently re-read both actual composed native WebGL screenshot crops and
# derive the two ink boxes from pixels, not from a guessed string width.
heads=j("screen-headings.json");assert {x["name"] for x in heads}=={"dark-screen","light-screen"} and len(heads)==2
for h in heads:
 m=next(x for x in metric if x["screen"]==h["name"]);assert m["composedHeading"]==h and m["name"]=="screen"
 q=h["actual"];assert q["label"]=="IDEAL / BTS" and q["font"]=="bold 28px Arial" and q["fontsReady"]=="loaded" and q["nativeMeasure"]["width"]<=200 and q["nativeInk"]["count"]>100 and q["canvasSize"]==[768,440]
 assert q["donor"]["name"]=="display_heading" and q["donor"]["visible"] and q["donor"]["vertices"]==len(q["donorProjection"])==159 and q["donor"]["parent"]=="NSV_RACK" and q["donor"]["material"]=="Screen lettering"
 assert q["overlay"]["visible"] and q["overlay"]["parent"]=="SCREEN" and q["overlay"]["local"]==[0,0,.0017] and q["overlay"]["plane"]==[.416,.237]
 bx=m["rect"]["x"];by=m["rect"]["y"]
 def box(points):return [min(v[0] for v in points)-bx,min(v[1] for v in points)-by,max(v[0] for v in points)-bx,max(v[1] for v in points)-by]
 a,b,d=box(q["nativeMeasureProjection"]),box(q["nativeInkProjection"]),box(q["donorProjection"])
 assert [a,b,d]==[h["projectedAuthoredText"],h["projectedAuthoredInk"],h["projectedDonor"]] and d[0]-max(a[2],b[2])==h["projectedGapPx"]>100
 im=Image.open(out/(h["name"]+".png")).convert("RGB");region=h["region"];filecheck(h["crop"],h["cropSHA"])
 with Image.open(out/h["crop"]) as crop:assert crop.convert("RGB").tobytes()==im.crop(tuple(region)).tobytes()
 results={}
 for k,color,t in (("authored",(240,217,173),b),("donor",(193,196,191),d)):
  pts=[(x,y) for y in range(region[1],region[3]) for x in range(region[0],region[2]) if max(abs(j-z) for j,z in zip(im.getpixel((x,y)),color))<=12];assert len(pts)>100
  z=[min(x[0] for x in pts),min(x[1] for x in pts),max(x[0] for x in pts)+1,max(x[1] for x in pts)+1];assert z[3]-z[1]>=14 and z[2]-z[0]>=100 and t[0]-3<=z[0]<z[2]<=t[2]+3 and t[1]-3<=z[1]<z[3]<=t[3]+3
  results[k]={"bounds":z,"count":len(pts)}
 assert results==h["pixels"] and results["donor"]["bounds"][0]-results["authored"]["bounds"][2]==h["pixelGapPx"]>100
for v in j("motions.json"):
 q=j(v["file"]);r=q["receipt"];assert r["authoredDry"] and r["notPhysicalTiming"] and len(q["matchedIndices"])==len(r["path"])-1 and q["matchedIndices"]==sorted(set(q["matchedIndices"]))
 assert all(q["observer"][i]["renderAfter"]>q["observer"][i]["renderBefore"] for i in q["matchedIndices"])
rawrows={x["name"]:x for x in j("browser-raw-rows.json")};assert len(rawrows)==19
for n,r in rawrows.items():assert (out/("browser-"+n+".json")).read_bytes()==r["raw"].encode() and json.loads(r["raw"])["flags"]==r["derived"]["flags"]
for r in j("exports.json"):
 assert filecheck(r["file"],r["sha256"],r["bytes"]) and r["sha256"]==rawrows[r["name"]]["derived"][{"result":"resultSHA","grid":"apparentGridSHA","csv":"profileCsvSHA"}[r["kind"]]] and r["rawSHA"]==sha(rawrows[r["name"]]["raw"].encode())
for r in j("native-files.json"):
 filecheck(r["name"],r["fileSHA"],r["bytes"]);assert len(r["events"])==2 and all(x["trusted"]!=r["synthetic"] and x["files"][0]["sha256"]==r["fileSHA"] for x in r["events"])
contract=j("replacement-source-contract.json");source=(dist/"equipment-prototypes/05-03/current/app.mjs").read_text();assert sha(source.encode())==contract["sourceSHA"] and source.count(contract["exactExpression"])==1
expected_replacement={"grid":"Exact input grid assigned by explicit consent; same dry fixture, no measured acquisition.","repair":"Damaged record repaired after explicit validation.","new":"New original ideal witness started.","session":"Session restored after explicit consent and exact input replay."}
assert contract["strings"]==expected_replacement and {x["expected"] for x in j("replacements.json")}==set(expected_replacement.values()) and all(source.count(json.dumps(v))==1 for v in expected_replacement.values())
for x in j("replacements.json"):
 assert x["confirm"]["trusted"] and x["orderedRequests"]==x["orderedCallbacks"]==0 and x["immediate"]["rawSHA"]==x["observed"]["rawSHA"] and x["immediate"]["writes"]==x["before"]["writes"]+1 and x["immediate"]["eventText"]==x["observed"]["eventText"]==x["expected"]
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

