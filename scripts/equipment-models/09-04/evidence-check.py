"""Independent read-only verifier for actual MSO64B actual native evidence. No acceptance from anticipated data."""
from pathlib import Path
from PIL import Image,ImageDraw
import argparse,json,hashlib,math,base64
from collections import Counter,defaultdict
from urllib.parse import urlsplit
P=argparse.ArgumentParser();P.add_argument("--out",required=True);P.add_argument("--published",required=True);a=P.parse_args();o=Path(a.out);dist=Path(a.published)
def load(n):return json.loads((o/n).read_text())
def sha(b):return hashlib.sha256(b).hexdigest()
def file(n):
 p=(o/n).resolve();assert p.is_relative_to(o.resolve()) and p.is_file(),n;return p
def content(n):return file(n).read_bytes()
def near(a,b,e=1e-9):return math.dist(a,b)<=e
def check_png(q):
 p=file(q["name"]+".png");assert sha(p.read_bytes())==q["sha256"]
 im=Image.open(p).convert("RGB");assert im.size==(q["width"],q["height"]);return im
def codes(s):return None if s is None else list(map(ord,s))
def exact_ink(im,q):
 x0,y0,x1,y1=q["bounds"];assert 0<x0<x1<1600 and 0<y0<y1<1200 and q["visible"]
 crop=im.crop((x0,y0,x1,y1));assert q["crop"] and sha(content(q["crop"]))==q["sha256"] and Image.open(file(q["crop"])).convert("RGB").tobytes()==crop.tobytes()
 pts=[(v[0]-120,v[1]-80) for v in q["outer"]];assert [math.floor(min(x for x,y in pts)),math.floor(min(y for x,y in pts)),math.ceil(max(x for x,y in pts)),math.ceil(max(y for x,y in pts))]==q["bounds"]
 mask=Image.new("1",crop.size);ImageDraw.Draw(mask).polygon([(v[0]-120-x0,v[1]-80-y0) for v in q["inner"]],fill=1)
 baseline=[pts[1][i]-pts[0][i] for i in (0,1)];l=math.hypot(*baseline);assert l>0;normal=[-baseline[1]/l,baseline[0]/l]
 ink=[(x,y) for y in range(crop.height) for x in range(crop.width) if mask.getpixel((x,y)) and max(abs(a-b) for a,b in zip(crop.getpixel((x,y)),[240,219,176]))<=18]
 vals=[x*normal[0]+y*normal[1] for x,y in ink];height=max(vals)-min(vals)+1
 assert len(ink)==q["inkCount"]>0 and abs(height-q["perpendicularNativeInkHeightPx"])<1e-8 and height>=q["minHeightPx"]==14
 assert q["predicates"]==dict(visible=True,inFrame=True,ink=True,height=True,nineOwnRays=True) and q["failedPredicates"]==[] and q["complete"] is True
 assert len(q["visibleRays"])==9 and all(x["owned"] and x["node"]==q["name"] for x in q["visibleRays"]) and q["rawBefore"]==q["rawAfter"] and q["writesBefore"]==q["writesAfter"] and q["sourceUUIDBefore"]==q["sourceUUIDAfter"] and q["cameraBefore"]==q["cameraAfter"] and q["nativeSequenceBefore"]==q["nativeSequenceAfter"]
 return height
# Independent fixed route/type contract, no generalized decoding or MIME exemptions.
ENTRY="/equipment-prototypes/09-04/current/index.html"
SOLVER="/equipment/09-04/solver.mjs"
SOLVER_SHA="b4041a4c96314cbd153846c75cc26f4eef76e4551ef4f0ed653bd14db5ab3816"
FAVICON="/favicon.ico"
FAVICON_MIME="image/vnd.microsoft.icon"
FAVICON_BYTES=2630
FAVICON_SHA="6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5"
ORBIT="/vendor/three/OrbitControls.js"
ORBIT_RAW=(38797,"6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48")
ORBIT_STRIPPED=(38794,"a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991")
CONDITIONAL=("if-match","if-none-match","if-modified-since","if-unmodified-since","if-range","range")
MIMES={
 ENTRY:("text/html; charset=utf-8","document"),"/qa-peer.html":("text/html; charset=utf-8","document"),
 "/scripts/theme.js?v=3":("text/javascript; charset=utf-8","script"),"/scripts/viewer-theme.js":("text/javascript; charset=utf-8","script"),"/styles/viewer-theme.css":("text/css; charset=utf-8","stylesheet"),
 "/equipment-prototypes/09-04/current/station.css":("text/css; charset=utf-8","stylesheet"),
 "/equipment-prototypes/09-04/current/app.mjs?viewer-theme=1":("text/javascript; charset=utf-8","script"),
 **{"/equipment-prototypes/09-04/current/"+n:("text/javascript; charset=utf-8","script") for n in ("state.mjs","rig.mjs","session.mjs","consent.mjs","plot.mjs")},
 **{"/vendor/three/"+n:("text/javascript; charset=utf-8","script") for n in ("three.module.js","three.core.js","OrbitControls.js")},
 SOLVER:("text/javascript; charset=utf-8","fetch"),
 "/equipment/09-04/example-capture.csv":("text/csv; charset=utf-8","fetch"),"/equipment/09-04/verification.json":("application/json; charset=utf-8","fetch"),"/equipment/09-04/vr-manifest.json":("application/json; charset=utf-8","fetch"),
 "/equipment/09-04/mso64b.glb":("model/gltf-binary","fetch"),"/simulations/crystal-palace/working-models/09-04.glb.gz":("application/gzip","fetch"),
 **{"/equipment/09-04/"+n:("image/png","image") for n in ("front.png","rear.png","controls.png","ports.png")},
 "/fonts/bodoni/BodoniMT-Compressed.ttf":("font/ttf","font"),"/fonts/tex-gyre-schola/texgyreschola-regular.otf":("font/otf","font"),"/fonts/urw-base35/URWGothic-Demi.otf":("font/otf","font")
}
assert len(MIMES)==28
first=load("requests.json")[0];parsed=urlsplit(first["url"]);base=parsed.scheme+"://"+parsed.netloc;assert base.startswith("http://127.0.0.1:") and first["url"]==base+ENTRY
def source_headers(h):
 if not h:return False
 z=dict(h["headers"])
 return h["url"]==base+SOLVER and h["status"]==200 and h["ok"] is True and h["type"]=="basic" and h["redirected"] is False and h["cache"]=="no-store, max-age=0" and h["contentType"]==MIMES[SOLVER][0] and h["contentEncoding"] is None and h["contentLength"]=="8550" and h["location"] is None and all(h[k]==z.get(v) for k,v in (("cache","cache-control"),("contentType","content-type"),("contentEncoding","content-encoding"),("contentLength","content-length"),("location","location")))
def native_document(b,q):
 if not q["peerOnly"]:return b["mainFrame"] and b["documentOrdinal"]==q["ordinal"] and b["documentURL"]==base+ENTRY and b["navigationRequest"]==(b["path"]==ENTRY)
 if b["path"]!="/qa-peer.html" or b["resourceType"]!="document" or not b["navigationRequest"] or b["documentURL"]!=base+"/qa-peer.html":return False
 if q["label"]=="area-identities":return not b["mainFrame"] and b["documentOrdinal"]==1
 if q["label"].startswith("pagehide-"):return b["mainFrame"] and b["documentOrdinal"]==2
 return b["mainFrame"] and b["documentOrdinal"]==1

summary=load("summary.json");assert summary["passQA"] is summary["materialComplete"] is True and summary["visualFailures"]==0 and summary["errors"]==summary["dialogs"]==summary["pendingRequestIds"]==[] and summary["browser"]
assert summary["metrics"]==23 and summary["pointers"]==13 and summary["motions"]==12 and summary["contexts"]==2 and summary["departureCases"]==4 and summary["layouts"]==3 and summary["charts"]==6 and summary["rawRows"]==25 and summary["nativeFiles"]==12 and summary["replacements"]==8 and summary["peers"]==17 and summary["themeProofs"]==3
assert load("errors.json")==load("dialogs.json")==load("visual-failures.json")==[]
screens=load("screens.json");assert len(screens)==summary["screens"] and len({x["name"] for x in screens})==len(screens);[check_png(x) for x in screens]
POSES={"overview":(.90,100),"front":(.75,100),"three":(.84,100),"rear":(.88,100),"display":(.44,50),"controls":(.36,50),"port":(.34,50),"probe":(.70,100),"donor":(.90,100),"archivedFront":(.75,100),"archivedThree":(.84,100)}
PROBE=["Probe_CH1_TekVPI","Probe_CH1_lead","Probe_CH1_barrel","Probe_CH1_tip"];PARK=[.13,0,.09]
metrics=load("metrics.json");by={(x["name"],x["card"],x["theme"]):x for x in metrics};assert len(by)==len(metrics)==23 and set(by)=={(n,"nominal",t) for n in POSES for t in ("dark","light")}|{("front","parked","light")}
ink=[]
for (n,card,t),r in by.items():
 im=check_png(r["png"]);assert im.size==(1600,1200);x=r["rect"];m=r["metric"];cam=m["camera"];width,amount=POSES[n]
 assert x["x"]==120 and x["y"]==80 and x["width"]==x["bufferWidth"]==1600 and x["height"]==x["bufferHeight"]==1200 and x["dpr"]==1 and x["scrollX"]==x["scrollY"]==0 and x["border"]==x["padding"]==["0px"]*4 and len(x["ownership"])==9 and all(x["ownership"])
 assert cam["pose"]==n and cam["width"]==width and cam["zoom"]==1 and cam["backing"]==[1600,1200] and r["hiddenOtherRulers"] and abs(math.dist(*[z[:2] for z in r["projectedTicks"]])-1600*amount*.001/width)<.002
 assert m["sourceTriangles"]==26563 and m["historicalTriangles"]==27462 and m["webgl"].startswith("WebGL 2") and m["renderer"]
 assert all(abs((m["source"]["bareBounds"][1][i]-m["source"]["bareBounds"][0][i])-v)<1e-6 for i,v in enumerate([.454,.371,.2051]))
 assert len(r["barPixels"])==9
 for z in r["barPixels"]:
  xx,yy=z["point"];pixels=[im.getpixel((i,j)) for i in range(xx-1,xx+2) for j in range(yy-1,yy+2)];assert [list(p) for p in pixels]==z["pixels"] and sum(max(abs(a-b) for a,b in zip(q,[240,219,176]))<=18 for q in pixels)==z["matches"]>=3
 assert sum(z["count"] for z in r["sourceMeshes"])==r["sourceVertices"]==(42409 if n.startswith("archived") else 38272)
 lo=[min(z["lo"][j] for z in r["sourceMeshes"]) for j in range(3)];hi=[max(z["hi"][j] for z in r["sourceMeshes"]) for j in range(3)];assert [lo,hi]==r["sourceBounds"]
 expected={"display":["Display_active"],"controls":["Vertical_scale","Timebase_scale","Trigger_level","Run_key","Single_key"],"port":["Flex_1_barrel"],"probe":PROBE}.get(n)
 subset=[z for z in r["sourceMeshes"] if expected is None or z["node"] in expected];assert len(subset)==(len(r["sourceMeshes"]) if expected is None else len(expected)) and all(160<z["lo"][0]<z["hi"][0]<1680 and 110<z["lo"][1]<z["hi"][1]<1250 for z in subset)
 assert all(abs(r["actualDelta"][i][j]-r["predictedDelta"][i][j])<.002 for i in range(3) for j in (0,1))
 assert r["scalePlaque"]["name"]=="Authored_scale_"+n+"_label" and len(r["plaques"])==1
 for q in [r["scalePlaque"],*r["plaques"]]:assert q["fullSHA"]==r["png"]["sha256"];ink.append(exact_ink(im,q))
 bg=r["background"];roi=[28,28,33,33] if n=="port" else [1528,28,1533,33];assert bg["box"]==roi
 if n=="port":assert r["rect"]["x"]+roi[2]<lo[0]
 assert sha(content(bg["png"]))==bg["sha256"] and Image.open(file(bg["png"])).convert("RGB").tobytes()==im.crop(tuple(roi)).tobytes() and bg["pixels"]==[list(im.getpixel((x,y))) for y in range(roi[1],roi[3]) for x in range(roi[0],roi[2])] and len(bg["rays"])==25 and all(x["owned"] and x["node"] is None for x in bg["rays"])
 assert [z["point"] for z in bg["rays"]]==[[r["rect"]["x"]+x+.5,r["rect"]["y"]+y+.5] for y in range(roi[1],roi[3]) for x in range(roi[0],roi[2])]
 if t=="dark":
  l=by[n,card,"light"];assert r["rect"]==l["rect"] and cam==l["metric"]["camera"] and r["sourceMeshes"]==l["sourceMeshes"] and all(math.dist(a,b)>40 for a,b in zip(bg["pixels"],l["background"]["pixels"]))
 if n=="display":
  z=r["linkedScreen"];assert z["width"]==.34428 and z["height"]==.19366 and z["center"]==[-.036,.174,.0935] and z["sourceSize"]==[1600,900] and len(z["rows"])==12
  tex=Image.open(file(z["texturePNG"]["path"])).convert("RGBA");assert tex.size==(1600,900) and sha(content(z["texturePNG"]["path"]))==z["texturePNG"]["sha256"]
  for u in z["rows"]:
   xx,yy=u["actual"];pix=[im.getpixel((i,j)) for i in range(xx-1,xx+2) for j in range(yy-1,yy+2)];assert tuple(u["rgba"])==tex.getpixel(tuple(u["source"])) and [list(p) for p in pix]==u["pixels"] and sum(max(abs(a-b) for a,b in zip(p,u["rgba"][:3]))<=12 for p in pix)==u["matches"]>=3
assert len(ink)==46
for label in ("desktop","reload"):
 q=load(label+"-historical-texture.json");assert q["bitmap"]==[{"type":"image/png","bytes":34876,"sha256":"8f19ef06daba3184e27d6a59c09873dd56bee08624950df618dddbae358f5d54","width":1024,"height":576}] and q["index"]==238 and q["originalName"] is None and q["image"]==[1024,576] and q["flipY"] is False and q["colorSpace"]=="srgb" and q["sourceTexture"] is True

pointers=load("pointers.json");assert len(pointers)==summary["pointers"] and sum(q["button"] in ("right","middle") for q in pointers)==2
for q in pointers:
 changed=q["button"]=="left" and bool(q["operation"]);assert q["before"]==q["after"] and q["writesAfter"]==q["writesBefore"]+int(changed) and (q["rawAfter"]!=q["rawBefore"])==changed
 assert len(q["projection"]["rows"])==9 and all(v["owned"] and v["hit"]["sourceNode"] in q["allowed"] and v["hit"]["action"]==q["operation"] for v in q["projection"]["rows"])
 a,b=q["actual"];assert a["kind"]=="pointerdown" and b["kind"]=="pointerup" and a["pointerId"]==b["pointerId"] and all(x["trusted"] and x["primary"] and x["target"]=="instrument" and math.dist([x["x"],x["y"]],q["projection"]["point"])<=2 for x in (a,b))
 if q["button"]=="left":assert q["hit"]["sourceNode"] in q["allowed"] and q["hit"]["action"]==q["operation"]
 if changed:
  old=json.loads(q["rawBefore"]) if q["rawBefore"] is not None else json.loads(content("fixture-initial.json"));new=json.loads(q["rawAfter"]);assert new["journal"][:-1]==old["journal"] and new["journal"][-1]==dict(seq=len(old["journal"])+1,**q["operation"])
for name in ("touch-multipointer.json","touch-cancel.json"):
 q=load(name);assert q["rawBefore"]==q["rawAfter"] and q["writesBefore"]==q["writesAfter"] and all(x["trusted"] for x in q["rows"])
 if "multipointer" in name:assert len({x["id"] for x in q["rows"] if x["kind"]=="pointerdown"})==2 and any(not x["primary"] for x in q["rows"])
 else:assert any(x["kind"]=="pointercancel" for x in q["rows"])
motions=load("motions.json");assert len(motions)==summary["motions"] and sum(x["controlled"] for x in motions)==2
for q in motions:
 r=q["receipt"];actual=q["nativeDraws"];assert q["before"]==q["after"] and not r["physicalClearance"] and not r["actualOperation"] and r["notPhysicalTiming"] and len(q["matched"])==len(r["frames"]);assert [x["phase"] for x in r["frames"]]==list(range(len(r["frames"]))) and all(x in actual for x in q["matched"])
 assert [y["time"]-x["time"] for x,y in zip(actual,actual[1:])]==q["gaps"] and all(y["seq"]==x["seq"]+1 for x,y in zip(actual,actual[1:]))
 if q["controlled"]:assert max(q["gaps"])>=100
 for m in q["matched"]:assert m["probe"]["uuid"]==q["before"]["probe"] and all(m["probeParts"][n]["uuid"]==q["before"]["probeParts"][n] for n in PROBE)
 if r["operation"]=="connect":assert r["path"] in ([[0,0,0],[0,0,.06],PARK],[PARK,[0,0,.06],[0,0,0]]) and all(near(m["probe"]["position"],v) for m,v in zip(q["matched"],r["path"]))
 if r["operation"]=="single":assert near(r["path"][0],r["path"][2]) and abs(r["path"][1][2]-r["path"][0][2]+.0015)<1e-12
raws=load("browser-raw-rows.json");assert len(raws)==summary["rawRows"] and len({x["name"] for x in raws})==len(raws)
for row in raws:
 e=json.loads(row["raw"]);d=load(row["diagnosticFile"]);assert e["schema"]=="bts.mso64b.synthetic-input-journal.v1" and e["id"]=="09-04.MSO64B.CLOSED.IDEAL.CH1" and e["state"]==row["state"] and d["settings"]==e["state"]["settings"] and d["reviewRevision"]==e["state"]["revision"]==len(e["journal"]) and d["captureRequestRevision"]==e["state"]["captureRevision"] and all(x is False for x in d["flags"].values())
 assert row["savedRaw"] is None or row["savedRaw"]==row["raw"]
 if row["fixture"]:assert content("fixture-"+row["fixture"]+".json")==row["raw"].encode()
 r=d["record"];assert (r is not None)==row["capture"]==(e["state"]["captureRevision"] is not None)
 if r:
  a=r["sampling"];v=r["voltageV"];t=r["timeRelativeS"];z=r["measurements"];assert r["kind"]=="simulated" and r["contactId"]=="CH1" and r["sampleId"]=="bench-"+e["state"]["settings"]["source"] and len(t)==len(v)==a["n"] and t[a["triggerIndex"]]==0 and abs(max(v)-min(v)-z["peakToPeakV"])<1e-12 and abs(math.sqrt(sum(x*x for x in v)/len(v))-z["rmsV"])<1e-12 and abs(d["deltaS"]-abs(d["cursors"][1]-d["cursors"][0])*a["intervalS"])<1e-12
 for k in ("source","settings"):assert k in d
nominal=load("nominal-diagnostic.json")["record"];assert nominal["sampling"]["n"]==5001 and nominal["sampling"]["triggerIndex"]==1250 and nominal["sampling"]["triggerSourceTimeS"]==.002 and nominal["measurements"]["secondEdgeIndex"]==2250 and nominal["measurements"]["periodS"]==.001 and nominal["measurements"]["peakToPeakV"]==2.4993894993894994
def exact_chart_clip(q):
 a=q["captureBefore"];b=q["captureAfter"];x,y,w,h=q["rect"];sx,sy=a["scroll"]
 if a!=b or a["rect"]!=q["rect"] or a["dpr"]!=1 or a["visualScale"]!=1 or a["pageOffset"]!=a["scroll"] or w<=0 or h<=0 or not all(math.isfinite(z) for z in (x,y,w,h,sx,sy)):return False
 expected=[math.floor(x+sx),math.floor(y+sy),math.ceil(x+w+sx),math.ceil(y+h+sy)]
 return q["absoluteClipEdges"]==expected and [q["pagePNG"]["width"],q["pagePNG"]["height"]]==[expected[2]-expected[0],expected[3]-expected[1]]
for q in load("charts.json"):
 assert q["visualFailures"]==[] and q["rawBefore"]==q["rawAfter"] and q["writesBefore"]==q["writesAfter"] and q["screenSize"]==[1600,900] and exact_chart_clip(q);check_png(q["pagePNG"])
 before=load(q["name"]+"-chart-capture.json");assert all(before[k]==q[k] for k in ("rect","captureBefore","captureAfter","absoluteClipEdges","rawBefore","rawAfter","writesBefore","writesAfter","pagePNG","screenSize"))
 for k in ("chart","screen"):
  b=q[k+"PNG"];im=Image.open(file(b["path"])).convert("RGB");assert sha(content(b["path"]))==b["sha256"] and im.size==tuple(q[k][0]["canvas"])
  texts=[v["text"] for v in q[k]];assert texts[0].startswith("CH1") and "V" in texts and "ms · trigger-relative" in texts
  for x in q[k]:
   crop=im.crop(tuple(x["inkBox"]));rgb=[int(x["fill"][i:i+2],16) for i in (1,3,5)];hit=[(a,b) for b in range(crop.height) for a in range(crop.width) if max(abs(v-w) for v,w in zip(crop.getpixel((a,b)),rgb))<=30];assert len(hit)==x["inkCount"]>0 and max(b for a,b in hit)-min(b for a,b in hit)+1==x["nativeInkHeight"]>=7
for q in load("layouts.json"):assert q["scroll"]==q["client"] and q["body"]<=q["client"] and q["x"]==0 and q["fonts"]=="loaded"
files=load("native-files.json");actual=[x for x in files if "uniquePath" in x];assert len({x["uniquePath"] for x in actual})==len(actual) and sum(x["synthetic"] for x in actual)==1
for q in actual:
 b=content(q["uniquePath"]);assert len(b)==q["bytes"] and sha(b)==q["fileSHA"] and [x["type"] for x in q["events"]]==["input","change"] and all(x["trusted"]!=q["synthetic"] and x["target"]=="session-file" and len(x["files"])==1 and x["files"][0]["size"]==len(b) and x["files"][0]["sha256"]==q["fileSHA"] and (x["codes"] is None or all(isinstance(v,int) and 0<=v<=65535 for v in x["codes"])) for x in q["events"])
bad=next(x for x in files if x["name"]=="malformed-numeric-units");assert bad["units"]==[98,97,100,0xd800,0,0xdc00,0xffff] and content(bad["file"])==b"".join(x.to_bytes(2,"little") for x in bad["units"])
for q in load("replacements.json"):
 a,b=q["immediate"],q["nextRAF"];assert a["raw"]==b["raw"]==content("fixture-"+q["name"]+".json").decode() and a["writes"]==b["writes"]==q["writesBefore"]+1 and a["ordered"]==b["ordered"]==q["orderedBefore"] and a["passive"]["sourceUUID"]==b["passive"]["sourceUUID"]==q["before"]["sourceUUID"]
 for k in PROBE:assert a["passive"]["probeParts"][k]["uuid"]==b["passive"]["probeParts"][k]["uuid"]==q["before"]["probeParts"][k]["uuid"]
for q in load("exports.json"):
 assert sha(content(q["file"]))==q["sha256"]
 if q["kind"]=="original exact archive":assert content(q["file"])==(dist/"equipment/09-04/example-capture.csv").read_bytes()
 else:assert json.loads(content(q["file"]))["schema"]=="bts.mso64b.runtime-synthetic-diagnostic.v1"
theme=load("theme-proof.json");assert len(theme)==3
for q in theme[:2]:
 e=q["evidence"];assert e["callbacks"] and e["held"] and e["passive"]["probeVisible"]
 for cb in e["callbacks"]:
  b=[x for x in e["boundary"] if x["callbackId"]==cb["id"]];u=[x for x in e["underlying"] if x["callbackId"]==cb["id"]];assert len(b)==len(u)==1 and b[0]["returned"] is True and cb["sequenceAfter"]==cb["sequenceBefore"]+1 and b[0]["after"]["reads"]==b[0]["before"]["reads"]+1
q=theme[2];d=q["drift"];e=q["evidence"];assert q["name"]=="stale-controlled-actual-peer" and d["sequence"]==e["sequence"] and e["held"]==[] and not [x for x in e["underlying"] if x["callbackId"] is not None] and d["passive"]["probeVisible"] and e["passive"]["canvasHeld"] and not e["passive"]["probeVisible"] and q["firstPublicGetters"]["snapshot"] is None
peers=load("peers.json");names={q["name"] for q in peers};assert {"stale-consent","getter-before-notification","active-denied","captured-area","stale-file","quota-refusal","denied-read","denied-accessor","poison-first","same-native-buffer-positive","early-no-notify",*["early-"+g+"-"+k for g in ("source","font") for k in ("B-A","clear-A","remove-A")]}<=names
for q in peers:
 if q["name"] in ("denied-read","denied-accessor"):a=q["after"];assert a["sourceAttempts"]==[] and a["sourceFetches"]==a["blobs"]==a["draws"]==a["writes"]==a["attempts"]==0 and not a["held"] and a["controller"]=="undefined"
 if q["name"].startswith("early-"):
  a=q["after"];assert not a["held"] and a["canvas"]=="held" and a["controller"]=="undefined" and a["draws"]==a["writes"]==a["attempts"]==0
  if q["name"].startswith("early-source-") or q["name"]=="early-no-notify":assert a["body"]["returnedSameBuffer"] and a["body"]["appDigestCalls"]==0 and a["body"]["sha256"]==SOLVER_SHA
 if q["name"]=="same-native-buffer-positive":assert q["before"]["body"]["nativeCompleted"] and not q["before"]["body"]["returned"] and q["after"]["body"]["returnedSameBuffer"] and q["after"]["body"]["appDigestCalls"]==1
poison=next(q for q in peers if q["name"]=="poison-first");assert len(poison["source"])==1
q=poison["source"][0];a=poison["after"];v=q["replacement"];n=q["nativeOriginal"];original=content("poison-first-original.bin");mutated=content("poison-first-mutated.bin")
assert original==(dist/SOLVER.lstrip("/")).read_bytes()==base64.b64decode(q["originalBase64"],validate=True) and mutated==base64.b64decode(q["returnedBase64"],validate=True)==base64.b64decode(v["base64"],validate=True) and mutated==bytes([original[0]^1])+original[1:] and len(original)==len(mutated)==8550
assert sha(original)==q["originalSHA"]==SOLVER_SHA and sha(mutated)==q["returnedSHA"]==q["appDigestResult"]=="6c1d9a8ead6526b61235c88a1c02f715fadea9f93e49a808d4fa36e2d5dfcd88" and q["originalLength"]==q["returnedLength"]==v["bytes"]==8550 and q["originalFirst"]==original[0] and q["returnedFirst"]==mutated[0] and q["poisoned"] and q["ordinal"]==1
assert n==dict(nativeResponse=True,nativeMethod=True,bodyUsedBefore=False,invocations=1,bodyUsedAfter=True) and all(v[k] is True for k in ("nativeResponse","nativeMethod","receiverSame","bodyUsedAfter","nativeArrayBuffer","returnedSameBuffer")) and v["bodyUsedBefore"] is False and v["invocations"]==1 and v["argsLength"]==0 and q["appDigestCalls"]==1 and q["appDigestSameBuffer"] and q["appDigestAlgorithm"]=="SHA-256"
assert source_headers(q) and a["blobs"]==a["draws"]==a["writes"]==a["attempts"]==0 and a["controller"]=="undefined" and a["raw"]==content("fixture-pulse.json").decode() and not a["held"] and a["canvas"]=="held" and a["scene"] is None
departures=load("departures.json");assert {q["gate"] for q in departures}=={"source","font","lock","file"} and all(q["complete"] and q["namedReady"] and not q["lateContinuationClaim"] for q in departures)
for q in departures:
 a=q["nativeAfter"];assert a["trusted"] and a["correct"] and a["currentWindow"] and a["canvas"]=="held" and not a["visible"] and a["writes"]==a["attempts"]==0 and q["peerAfter"]["available"] and q["peerAfter"]["navigationAvailable"] and q["peerAfter"]["raw"]==q["before"]["raw"]
request=load("requests.json");lifecycle=load("request-lifecycle.json");assert len(lifecycle)==3*len(request)==summary["requestLifecycleEvents"] and [x["requestId"] for x in request]==list(range(1,len(request)+1))
ids=defaultdict(list)
for e in lifecycle:ids[e["requestId"]].append(e)
traffic=[json.loads(x) for x in content("responses.jsonl").decode().splitlines()];assert not [q for q in traffic if q["kind"]=="browser-requestfailed"] and all(q["status"]==200 for q in traffic if q["kind"] in ("http","browser-response"))
native=load("network-receipts.json");assert len(native)==summary["networkReceipts"]==52 and len(request)==787;seen=[];solvers={};blobbody={};orbit_count=0;duplicates={};body_by_id={}
for n in native:
 q=load(n["name"]);assert q["complete"] and not q["pendingIds"] and len(q["bodies"])==len(q["requestIds"])==n["requests"]
 expected_contract={"/qa-peer.html":"document"} if q["peerOnly"] else {path:kind for path,(_,kind) in MIMES.items() if path!="/qa-peer.html"}
 if q["label"] in ("denied-read","denied-accessor"):expected_contract={p:k for p,k in expected_contract.items() if k!="fetch"}
 assert q["expected"]==expected_contract and sorted((x["path"],x["resourceType"]) for x in q["bodies"] if not x["path"].startswith("blob:"))==sorted(expected_contract.items()) and sum(x["path"].startswith("blob:") for x in q["bodies"])==int(q["wantBlob"])
 seen+=q["requestIds"];doc_id=None
 for b in q["bodies"]:
  rid=b["requestId"];events=ids[rid];assert [x["kind"] for x in events]==["browser-request","browser-response","browser-requestfinished"] and all(x["url"]==b["url"] and x["page"]==q["label"] and x["resourceType"]==b["resourceType"] for x in events)
  identity=("frameId","mainFrame","documentOrdinal","documentURL","navigationRequest","frameURLAtRequest","frameName")
  assert all(all(e[k]==b[k] for k in identity) for e in events) and all(request[rid-1][k]==b[k] for k in (*identity,"url","resourceType","method")) and request[rid-1]["requestId"]==rid and request[rid-1]["page"]==q["label"] and native_document(b,q)
  current=(q["label"],b["frameId"],b["documentOrdinal"],b["documentURL"]);assert doc_id is None or doc_id==current;doc_id=current
  assert events[0]["ifNoneMatch"] is None and events[0]["ifModifiedSince"] is None and events[0]["requestCacheControl"]==request[rid-1]["requestCacheControl"] and events[0]["requestPragma"]==request[rid-1]["requestPragma"]
  r=events[1];assert r["status"]==b["status"]==200 and r["method"]==events[0]["method"]==b["method"]=="GET" and b["postData"] is None and not r["fromServiceWorker"] and not b["fromServiceWorker"] and r["responseUrl"]==r["url"]==b["responseURL"]==b["url"]
  assert b["conditional"]==dict.fromkeys(CONDITIONAL) and b["redirectedFrom"]==b["redirectedTo"]==[] and all(b["requestHeaders"].get(k) is None for k in CONDITIONAL)
  assert all(r[k]==b[k] for k in ("contentType","contentLength","contentEncoding","cacheControl","location")) and b["location"] is None and b["contentEncoding"] is None
  for k,header in (("contentType","content-type"),("contentLength","content-length"),("contentEncoding","content-encoding"),("cacheControl","cache-control"),("location","location")):assert b[k]==b["responseHeaders"].get(header)
  raw=content(b["bodyPath"]);assert len(raw)==b["bytes"] and sha(raw)==b["sha256"]
  core={k:v for k,v in b.items() if k!="orbitRawCounterpart"}
  if rid in body_by_id:assert q["label"]=="held-positive" and body_by_id[rid]==core
  else:body_by_id[rid]=core
  if b["path"].startswith("blob:"):
   assert b["url"]==b["path"] and b["url"].startswith("blob:"+base+"/") and b["resourceType"]=="script" and len(raw)==8550 and sha(raw)==SOLVER_SHA and b["contentType"]=="text/javascript" and b["contentLength"] in (None,"8550") and b["exact"] and b["representation"]=="exact" and "orbitRawCounterpart" not in b
   assert b["url"] not in blobbody;blobbody[b["url"]]=(current,b);expected=(dist/"equipment/09-04/solver.mjs").read_bytes()
  else:
   path=b["path"];assert b["url"]==base+path and path in MIMES and (b["contentType"],b["resourceType"])==MIMES[path] and b["cacheControl"]=="no-store, max-age=0"
   expected=b"<!doctype html><title>QA independent origin peer</title>" if path=="/qa-peer.html" else (dist/urlsplit(path).path.lstrip("/")).read_bytes()
   assert b["contentLength"]==str(len(expected)) and b["expectedBytes"]==len(expected) and b["expectedSHA"]==sha(expected)
   if MIMES[path][0].endswith("; charset=utf-8"):assert expected.decode("utf-8","strict").encode("utf-8")==expected
   if path==SOLVER:
    if current in solvers:assert q["label"]=="held-positive" and solvers[current]["requestId"]==rid
    else:solvers[current]=b
  if raw==expected:
   assert b["exact"] and b["representation"]=="exact" and b["expectedSHA"]==sha(expected) and b["expectedBytes"]==len(expected) and "orbitRawCounterpart" not in b
  else:
   assert b["path"]==ORBIT and not b["exact"] and b["representation"]=="pinned-native-BOM-stripped" and (len(expected),sha(expected))==ORBIT_RAW and expected[:3]==bytes([239,187,191]) and raw==expected[3:] and (len(raw),sha(raw))==ORBIT_STRIPPED
   z=b["orbitRawCounterpart"];assert z["url"]==z["requestedURL"]==base+ORBIT and z["status"]==200 and z["contentType"]==MIMES[ORBIT][0] and z["contentLength"]==str(ORBIT_RAW[0]) and z["contentEncoding"] is None and z["location"] is None and z["cacheControl"]=="no-store, max-age=0" and z["conditional"]==dict.fromkeys(CONDITIONAL) and (z["bytes"],z["sha256"])==ORBIT_RAW and z["leadingBytes"]==[239,187,191] and content(z["bodyPath"])==expected and z["scope"].startswith("Independent direct same-loopback raw counterpart")
   assert all(z[k]==z["headers"].get(v) for k,v in (("contentType","content-type"),("contentLength","content-length"),("contentEncoding","content-encoding"),("cacheControl","cache-control"),("location","location")));orbit_count+=1
freq=Counter(seen);assert sorted(freq)==list(range(1,len(request)+1)) and all(n in (1,2) for n in freq.values());dup={rid for rid,n in freq.items() if n==2};assert len(dup)==27 and all(request[rid-1]["page"]=="held-positive" for rid in dup)
server=[x for x in traffic if x["kind"]=="http"];assert sum(x["qaCounterpart"]=="orbit-native-representation" for x in server)==orbit_count and all(x["qaCounterpart"] in (None,"orbit-native-representation") and x["conditional"]==dict.fromkeys(CONDITIONAL) for x in server)

# Independent actual raw CDP event replay. CDP identities must never be
# inferred from Playwright's ordinal IDs. Match exact named source tuples
# with the actual same-frame+loader anchor and retain legitimate local Blob
# protocol absence as absence, not a manufactured Network response.
cdp=[json.loads(x) for x in content("cdp-events.jsonl").decode().splitlines()];assert [x["sequence"] for x in cdp]==list(range(1,len(cdp)+1)) and len(cdp)==summary["cdpEventCount"]
crecs=load("cdp-receipts.json");assert len(crecs)==summary["cdpReceipts"]==52 and {x["pwReceipt"] for x in crecs}=={x["name"] for x in native}
headers=("content-type","content-length","content-encoding","cache-control","location")
def hdr(d,k):return {a.lower():str(v) for a,v in d.items()}.get(k)
def frames(n):return [n["frame"]]+[f for child in n.get("childFrames",[]) for f in frames(child)]
paired=set();modules=set();absent_modules=set();solver_docs=set();expected_parsed=[];expected_script_network=[];icons={}
for item in crecs:
 z=load(item["name"]);pw=load(z["pwReceipt"]);assert item["complete"] and z["complete"] and pw["cdpReceipt"]==item["name"] and item["label"]==pw["label"]==z["label"]
 anchor=z["anchor"];actual_frames=frames(z["frameTree"]["frameTree"]);main=actual_frames[0];same=[f for f in actual_frames if f["id"]==anchor["frameId"] and f["loaderId"]==anchor["loaderId"] and f["url"]==anchor["url"]];assert len(same)==1 and bool(anchor["main"])==(main["id"]==anchor["frameId"])
 target=base+("/qa-peer.html" if pw["peerOnly"] else ENTRY);assert anchor["url"]==target and anchor["loaderId"] and anchor["main"]==(not(pw["peerOnly"] and pw["label"]=="area-identities"))
 rows=[v for v in cdp if v["page"]==z["label"]]
 sources=[v for v in rows if v["event"]=="Network.requestWillBeSent" and v["record"].get("frameId")==anchor["frameId"] and v["record"].get("loaderId")==anchor["loaderId"] and v["record"]["request"]["url"].startswith(base+"/")]
 # Independent exact CDP-only browser icon proof from actual event stream,
 # current document anchor, native CDP bytes and one real server receipt.
 iconstarts=[x for x in sources if x["record"]["request"]["url"]==base+FAVICON];assert len(iconstarts)<=1
 icon=z["autoIcon"]
 if not iconstarts:assert icon is None
 else:
  assert icon is not None and not any(b["url"]==base+FAVICON for b in pw["bodies"])
  start=iconstarts[0];a=start["record"];rid=a["requestId"];req=a["request"];evs=[x for x in rows if x["record"].get("requestId")==rid]
  ev=[x for x in evs if x["event"] in ("Network.requestWillBeSent","Network.responseReceived","Network.loadingFinished","Network.loadingFailed","Network.requestServedFromCache")];assert [x["event"] for x in ev]==["Network.requestWillBeSent","Network.responseReceived","Network.loadingFinished"]
  b=ev[1]["record"];r=b["response"];f=ev[2]["record"];ex=[x for x in evs if x["event"]=="Network.requestWillBeSentExtraInfo"];exr=[x for x in evs if x["event"]=="Network.responseReceivedExtraInfo"];assert len(ex)==len(exr)==1
  x=ex[0]["record"]["headers"];y=exr[0]["record"]
  assert a["type"]=="Other" and a["initiator"]["type"]=="other" and a["documentURL"]==anchor["url"] and a["hasUserGesture"] is False and a.get("redirectResponse") is None and req["method"]=="GET" and hdr(req["headers"],"referer")==hdr(x,"referer")==anchor["url"] and [hdr(x,k) for k in ("sec-fetch-dest","sec-fetch-mode","sec-fetch-site")]==["image","no-cors","same-origin"] and all(hdr(h,k) is None for h in (req["headers"],x) for k in CONDITIONAL)
  assert b["frameId"]==anchor["frameId"] and b["loaderId"]==anchor["loaderId"] and b["type"]=="Other" and r["status"]==y["statusCode"]==200 and r["url"]==base+FAVICON and not any(r.get(k,False) for k in ("fromDiskCache","fromServiceWorker","fromPrefetchCache")) and f.get("encodedBodyLength") in (None,FAVICON_BYTES)
  expected_headers=[FAVICON_MIME,str(FAVICON_BYTES),None,"no-store, max-age=0",None];assert [hdr(r["headers"],k) for k in headers]==[hdr(y["headers"],k) for k in headers]==expected_headers
  exact=dict(url=base+FAVICON,cdpRequestId=rid,frameId=anchor["frameId"],loaderId=anchor["loaderId"],documentURL=anchor["url"],events=[x["sequence"] for x in ev],requestExtraEvent=ex[0]["sequence"],responseExtraEvent=exr[0]["sequence"],requestWallTime=a["wallTime"],responseWallTimeMs=r["responseTime"],type="Other",initiator="other",responseHeaders=r["headers"],scope="actual browser automatic CDP-only favicon; no Playwright request attributed")
  assert all(icon[k]==v for k,v in exact.items()) and icon["bytes"]==FAVICON_BYTES and icon["sha256"]==FAVICON_SHA and isinstance(icon["base64Encoded"],bool) and content(icon["bodyPath"])==(dist/FAVICON.lstrip("/")).read_bytes() and sha(content(icon["bodyPath"]))==FAVICON_SHA
  srv=icon["serverReceipt"];lower=a["wallTime"]*1e9-1e6;upper=r["responseTime"]*1e6+1e6
  matches=[v for v in server if v["url"]==base+FAVICON and v["method"]=="GET" and v["status"]==200 and v["referer"]==anchor["url"] and (v["fetchDest"],v["fetchMode"],v["fetchSite"])==("image","no-cors","same-origin") and v["qaCounterpart"] is None and v["conditional"]==dict.fromkeys(CONDITIONAL) and lower<=v["receivedUnixNs"]<=upper]
  assert len(matches)==1 and matches[0]==srv
  key=(z["label"],rid)
  if key in icons:assert icons[key]==icon
  else:assert srv["httpOrdinal"] not in {v["serverReceipt"]["httpOrdinal"] for v in icons.values()};icons[key]=icon
  sources=[v for v in sources if v["record"]["requestId"]!=rid]
 expected={b["url"]:b for b in pw["bodies"] if not b["path"].startswith("blob:")}
 assert len(sources)==len(expected)==len(z["pairs"]) and {v["record"]["request"]["url"] for v in sources}==set(expected)
 for a in sources:
  request=a["record"];u=request["request"]["url"];v=expected[u];rid=request["requestId"]
  events=[q for q in rows if q["record"].get("requestId")==rid and q["event"] in ("Network.requestWillBeSent","Network.responseReceived","Network.loadingFinished","Network.loadingFailed","Network.requestServedFromCache")]
  assert [q["event"] for q in events]==["Network.requestWillBeSent","Network.responseReceived","Network.loadingFinished"] and events[0]==a
  rr=events[1]["record"];r=rr["response"];req=request["request"]
  assert request["documentURL"]==anchor["url"] and request.get("redirectResponse") is None and req["method"]==v["method"]=="GET" and request["type"].lower()==rr["type"].lower()==v["resourceType"] and rr["loaderId"]==anchor["loaderId"] and r["url"]==u and r["status"]==v["status"]==200
  assert not any(r.get(k,False) for k in ("fromDiskCache","fromServiceWorker","fromPrefetchCache")) and all(hdr(req.get("headers",{}),k) is None for k in CONDITIONAL)
  observed=[hdr(r["headers"],k) for k in headers];assert observed==[v["responseHeaders"].get(k) for k in headers]
  candidate=[x for x in z["pairs"] if x["pwRequestId"]==v["requestId"]];assert len(candidate)==1
  exact=dict(url=u,type=request["type"],method="GET",status=200,headers=observed,cdpRequestId=rid,pwRequestId=v["requestId"],frameId=anchor["frameId"],loaderId=anchor["loaderId"],documentURL=anchor["url"],initiator=request.get("initiator"),events=[x["sequence"] for x in events]);assert candidate[0]==exact
  paired.add(v["requestId"])
  if u==base+SOLVER:
   s=z["solver"];assert s["requestId"]==rid and s["pwRequestId"]==v["requestId"] and s["initiator"]==request.get("initiator") and s["bytes"]==8550 and s["sha256"]==SOLVER_SHA and isinstance(s["base64Encoded"],bool)
   stack=s["initiator"].get("stack") if isinstance(s["initiator"],dict) else None;found=[]
   while isinstance(stack,dict):
    found.extend(f for f in stack.get("callFrames",[]) if f.get("url")==base+"/equipment-prototypes/09-04/current/session.mjs" and f.get("functionName")=="verified");stack=stack.get("parent")
   assert found and s["verifiedInitiatorFrame"]==found[0]
   assert content(s["path"])==content(v["bodyPath"])==(dist/SOLVER.lstrip("/")).read_bytes();solver_docs.add((z["label"],anchor["frameId"],anchor["loaderId"]))
 if base+SOLVER not in expected:assert z["solver"] is None
 blobs_pw=[v for v in pw["bodies"] if v["path"].startswith("blob:")];assert len(blobs_pw)==int(pw["wantBlob"])
 if not blobs_pw:assert z["module"] is None;continue
 v=blobs_pw[0];m=z["module"];url=v["url"];assert m["url"]==url and m["pwRequestId"]==v["requestId"] and m["frameId"]==anchor["frameId"] and m["loaderId"]==anchor["loaderId"] and m["documentURL"]==anchor["url"] and m["sourceBytes"]==8550 and m["sourceSHA"]==SOLVER_SHA and content(m["sourcePath"])==content(v["bodyPath"])==(dist/SOLVER.lstrip("/")).read_bytes()
 parsed=[x for x in rows if x["event"]=="Debugger.scriptParsed" and x["record"].get("url")==url];assert len(parsed)==1 and parsed[0]["sequence"]==m["scriptEvent"] and parsed[0]["record"]["isModule"] is True and parsed[0]["record"]["scriptId"]==m["scriptId"] and parsed[0]["record"]["executionContextId"]==m["executionContextId"]
 nav=[x for x in rows if x["event"]=="Page.frameNavigated" and x["record"]["frame"].get("id")==anchor["frameId"] and x["sequence"]<m["scriptEvent"]]
 assert nav and nav[-1]["sequence"]==m["navigationEvent"] and nav[-1]["record"]["frame"]["loaderId"]==anchor["loaderId"] and nav[-1]["record"]["frame"]["url"]==anchor["url"]
 ctx=[x for x in rows if x["event"]=="Runtime.executionContextCreated" and x["record"]["context"]["id"]==m["executionContextId"] and m["navigationEvent"]<x["sequence"]<m["scriptEvent"]]
 assert len(ctx)==1 and ctx[0]["sequence"]==m["contextEvent"];cc=ctx[0]["record"]["context"];uid=cc["uniqueId"];assert isinstance(uid,str) and uid and uid==m["executionContextUniqueId"] and cc["origin"]==base==m["contextOrigin"] and cc["auxData"]["isDefault"] is True and cc["auxData"]["frameId"]==anchor["frameId"]
 for x in rows:
  if not m["contextEvent"]<x["sequence"]<m["scriptEvent"]:continue
  k=x["event"];v=x["record"];assert k!="Runtime.executionContextsCleared" and not(k=="Runtime.executionContextDestroyed" and (v.get("executionContextId")==cc["id"] or v.get("executionContextUniqueId")==uid)) and not(k=="Page.frameNavigated" and v["frame"].get("id")==anchor["frameId"])
 expected_parsed.append((z["label"],url,m["scriptId"],m["executionContextId"],m["scriptEvent"]))
 requests_cdp=[x for x in rows if x["event"]=="Network.requestWillBeSent" and x["record"]["request"]["url"]==url];responses_cdp=[x for x in rows if x["event"]=="Network.responseReceived" and x["record"]["response"]["url"]==url]
 if requests_cdp or responses_cdp:
  assert m["networkObserved"] and m["network"] and len(requests_cdp)==len(responses_cdp)==1;start=requests_cdp[0]["record"];response=responses_cdp[0]["record"];rid=start["requestId"];ev=[x for x in rows if x["record"].get("requestId")==rid and x["event"] in ("Network.requestWillBeSent","Network.responseReceived","Network.loadingFinished","Network.loadingFailed","Network.requestServedFromCache")]
  assert [x["event"] for x in ev]==["Network.requestWillBeSent","Network.responseReceived","Network.loadingFinished"] and response["requestId"]==rid and start["request"]["method"]=="GET" and start["type"].lower()==response["type"].lower()=="script" and response["response"]["url"]==url and response["response"]["status"]==200 and all(q.get("frameId") in (None,"",anchor["frameId"]) and q.get("loaderId") in (None,"",anchor["loaderId"]) for q in (start,response)) and start.get("documentURL") in (None,"",anchor["url"]) and hdr(response["response"]["headers"],"content-type")=="text/javascript" and hdr(response["response"]["headers"],"content-length") in (None,"8550") and all(hdr(response["response"]["headers"],k) is None for k in ("content-encoding","location")) and not any(response["response"].get(k,False) for k in ("fromDiskCache","fromServiceWorker","fromPrefetchCache"))
  assert m["network"]==dict(cdpRequestId=rid,events=[x["sequence"] for x in ev],requestFrameId=start.get("frameId"),requestLoaderId=start.get("loaderId"),requestDocumentURL=start.get("documentURL"),responseFrameId=response.get("frameId"),responseLoaderId=response.get("loaderId"),status=200,responseHeaders=response["response"]["headers"]);expected_script_network.extend([(z["label"],url,"Network.requestWillBeSent",rid,ev[0]["sequence"]),(z["label"],url,"Network.responseReceived",rid,ev[1]["sequence"])])
 else:
  assert m["networkObserved"] is False and m["network"] is None;absent_modules.add(url)
 modules.add(url)
actual_icon_starts={(x["page"],x["record"]["requestId"]) for x in cdp if x["event"]=="Network.requestWillBeSent" and x["record"]["request"]["url"]==base+FAVICON};actual_icon_responses={(x["page"],x["record"]["requestId"]) for x in cdp if x["event"]=="Network.responseReceived" and x["record"]["response"]["url"]==base+FAVICON}
assert actual_icon_starts==actual_icon_responses==set(icons) and {x["httpOrdinal"] for x in server if x["url"]==base+FAVICON}=={x["serverReceipt"]["httpOrdinal"] for x in icons.values()} and len(icons)==summary["autoFaviconReceipts"]
assert load("cdp-auto-icons.json")==[dict(page=k[0],**v) for k,v in icons.items()]
assert paired=={b["requestId"] for b in request if not b["url"].startswith("blob:")} and len(solver_docs)==26 and len(modules)==20
blobs=load("blob-pages.json");doc_ids=set();urls=set()
for q in blobs:
 assert q["url"]==base+ENTRY and len(q["module"])<=1 and q["fetches"]==len(q["source"])
 keys=[k for k in solvers if k[0]==q["page"] and k[2]==q["ordinal"]]
 if q["page"] in ("denied-read","denied-accessor"):assert q["fetches"]==0 and not keys and not q["module"];continue
 assert q["fetches"]==1 and len(keys)==1 and source_headers(q["source"][0]);k=keys[0];doc_ids.add(k);src=solvers[k];h=q["source"][0]
 assert src["url"]==h["url"] and src["status"]==h["status"] and src["contentType"]==h["contentType"] and src["contentLength"]==h["contentLength"] and src["cacheControl"]==h["cache"] and src["contentEncoding"]==h["contentEncoding"] and src["location"]==h["location"]
 assert set(x["url"] for x in q["all"])==set(q["revokes"])
 for x in q["module"]:
  assert x["bytes"]==8550 and x["sha256"]==SOLVER_SHA and x["url"] in q["revokes"] and x["url"] in blobbody and blobbody[x["url"]][0]==k;urls.add(x["url"])
actual_parsed=[(x["page"],x["record"]["url"],x["record"]["scriptId"],x["record"]["executionContextId"],x["sequence"]) for x in cdp if x["event"]=="Debugger.scriptParsed" and x["record"].get("url","").startswith("blob:")]
assert len(actual_parsed)==len(set(actual_parsed))==len(expected_parsed)==20 and sorted(actual_parsed)==sorted(expected_parsed) and len({(x[0],x[1]) for x in actual_parsed})==20
actual_script_network=[];other_blob=[]
for x in cdp:
 k=x["event"];v=x["record"]
 if k not in ("Network.requestWillBeSent","Network.responseReceived"):continue
 url=(v["request"] if k=="Network.requestWillBeSent" else v["response"])["url"]
 if not url.startswith("blob:"):continue
 if v.get("type","").lower()=="script":actual_script_network.append((x["page"],url,k,v["requestId"],x["sequence"]))
 else:other_blob.append(dict(page=x["page"],url=url,event=k,requestId=v["requestId"],sequence=x["sequence"],resourceType=v.get("type")))
downloads={(q["page"],x["url"]) for q in blobs for x in q["all"] if x["type"]!="text/javascript"}
assert sorted(actual_script_network)==sorted(expected_script_network) and len(expected_script_network)==len(set(expected_script_network)) and all((x["page"],x["url"]) in downloads for x in other_blob)
roster=load("cdp-module-roster.json");assert roster==dict(actualScriptParsed=[list(x) for x in actual_parsed],expectedScriptParsed=[list(x) for x in expected_parsed],actualScriptNetwork=[list(x) for x in actual_script_network],expectedScriptNetwork=[list(x) for x in expected_script_network],nonScriptDownloadEvents=other_blob)
assert doc_ids==set(solvers) and len(solvers)==26 and urls==set(blobbody)==modules and len(urls)==20
print(json.dumps({"pass":True,"actualPNGs":len(screens),"metrics":len(metrics),"nativePlaques":len(ink),"minInkPx":min(ink),"sourcePointers":len(pointers),"motions":len(motions),"rawRows":len(raws),"nativeRequestBodies":len(set(seen)),"nativeModuleBodies":len(blobbody),"actualCDPDocumentReceipts":len(crecs),"actualCDPModuleNetworkAbsent":len(absent_modules),"actualAutomaticCDPOnlyFavicons":len(icons),"scope":"standalone documentary source and ideal single-channel generated mathematical record only"},indent=2))
