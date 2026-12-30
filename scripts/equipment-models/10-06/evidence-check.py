"""Independent read-only verifier for actual P-1000 actual native evidence. No acceptance from anticipated data."""
from pathlib import Path
from PIL import Image,ImageDraw
import argparse,json,hashlib,math,base64,gzip,struct
from collections import Counter,defaultdict
from urllib.parse import urlsplit
P=argparse.ArgumentParser();P.add_argument("--out",required=True);P.add_argument("--published",required=True);a=P.parse_args();o=Path(a.out);dist=Path(a.published)
def load(n):return json.loads((o/n).read_text())
def sha(b):return hashlib.sha256(b).hexdigest()
def file(n):
 p=(o/n).resolve();assert p.is_relative_to(o.resolve()) and p.is_file(),n;return p
def content(n):return file(n).read_bytes()
def near(a,b,e=1e-9):return math.dist(a,b)<=e
def valid_css_point(a):
 return type(a) is list and len(a)==2 and all(type(x) in (int,float) and math.isfinite(x) for x in a)
def independently_ordered_roi(rays,box,rect,owner):
 expected=[[rect[0]+i+.5,rect[1]+j+.5] for j in range(box[1],box[3]) for i in range(box[0],box[2])]
 return len(expected)==len(rays)==25 and [v["point"] for v in rays]==expected and all(valid_css_point(v["point"]) and v["owned"] is True and v["node"]==owner for v in rays)
def independently_ordered_offsets(rows,xy,step):
 if not valid_css_point(xy):return False
 expected=[]
 for dx in (-step,0,step):
  for dy in (-step,0,step):expected.append(list(struct.unpack("<2f",struct.pack("<2f",xy[0]+dx,xy[1]+dy))))
 return len(rows)==9 and [x["point"] for x in rows]==expected and all(valid_css_point(x["point"]) and x["owned"] is True for x in rows)
def independent_event_times(rows):
 if not rows:return False
 native=[v["nativeTime"] for v in rows];seen=[v["observedTime"] for v in rows]
 return all(type(v) in (int,float) and math.isfinite(v) and v>=0 for v in native+seen) and native==sorted(native) and seen==sorted(seen) and all(a<=b for a,b in zip(native,seen))
def independently_typed_touch(q,mixed):
 if q["rawBefore"]!=q["rawAfter"] or q["writesBefore"]!=q["writesAfter"] or q["attemptsBefore"]!=q["attemptsAfter"] or "Authored virtual" in q["hitAfter"]:return False
 rows=q["rows"];total=2 if mixed else 1
 if len(rows)!=2*total or not independent_event_times(rows):return False
 if any(v["trusted"] is not True or v["target"]!="instrument" or v["type"]!="touch" or type(v["id"]) is not int or v["id"]<0 or type(v["primary"]) is not bool or type(v["button"]) is not int or type(v["buttons"]) is not int for v in rows):return False
 start={};end={}
 for i,v in enumerate(rows):
  pid=v["id"]
  if i<total:
   if v["kind"]!="pointerdown" or pid in start or v["primary"] is not (i==0) or v["button"]!=0 or v["buttons"]!=1 or v["ray"]["owned"] is not True:return False
   start[pid]=v
  else:
   if pid not in start or pid in end or v["primary"] is not start[pid]["primary"] or v["buttons"]!=0 or v["nativeTime"]<start[pid]["nativeTime"]:return False
   if v["kind"]=="pointercancel":
    if v["button"] not in (-1,0):return False
   elif not (mixed and v["kind"]=="pointerup" and v["button"]==0):return False
   end[pid]=v
 return len(start)==len(end)==total and start.keys()==end.keys()
def independent_capture_event(e,scene):
 # Independently check native capture metadata and truthful optional hit
 # shape; do not equate native got/lost coordinates or masks with motion.
 try:
  if e["targetNode"]!="CANVAS" or not valid_css_point([e["x"],e["y"]]):return False
  for k in ("sceneUUID","cameraUUID","sourceUUID"):
   if type(e[k]) is not str or not e[k] or scene[k]!=e[k]:return False
  r=e["ray"]
  if type(r["owned"]) is not bool or r["rect"]!=[120,80,800,600]:return False
  a,b,z,c=r["camera"]
  for v,n in ((a,3),(b,4),([z],1),(c,16)):
   if type(v) is not list or len(v)!=n or any(type(x) not in (int,float) or not math.isfinite(x) for x in v):return False
  if z<=0:return False
  h=r["hit"]
  if h is None:return True
  if any(type(h[k]) is not str or not h[k] for k in ("node","sourceNode")):return False
  point=h["point"];distance=h["distance"]
  return type(point) is list and len(point)==3 and all(type(x) in (int,float) and math.isfinite(x) for x in point) and type(distance) in (int,float) and math.isfinite(distance) and distance>=0 and (h["action"] is None or h["action"]==dict(type="cover",p=None) or h["action"]==dict(type="check",p=None))
 except (KeyError,TypeError,ValueError,AttributeError):return False

def independent_capture_proof(proof,case):
 # Independent reconstruction from the passive native stream and snapshots.
 try:
  names="beforeDown afterDown afterMove1 beforeRelease afterRelease afterMove2 beforeUp afterUp".split()
  snapshots=proof["phases"]
  if proof["complete"] is not True or [x["name"] for x in snapshots]!=names:return False
  first,last=snapshots[0],snapshots[-1];ev=last["native"]
  if [e["kind"] for e in ev]!="pointerdown gotpointercapture pointermove lostpointercapture pointermove pointerup".split() or not independent_event_times(ev):return False
  if any(type(e["pointerId"]) is not int or e["pointerId"]<0 or e["pointerId"]!=ev[0]["pointerId"] or e["pointerType"]!="mouse" or e["trusted"] is not True or e["primary"] is not True or e["targetInstrument"] is not True or e["currentDocument"] is not True or e["target"]!="instrument" or type(e["button"]) is not int or type(e["buttons"]) is not int for e in ev):return False
  d,g,a,l,b,u=ev
  if (d["button"],d["buttons"],a["buttons"],b["buttons"],u["button"],u["buttons"])!=(0,1,1,1,0,0):return False
  if not valid_css_point(proof["start"]) or case["point"]!=[proof["start"]]*2:return False
  x,y=proof["start"];moves=[[x+1,y],[x+2,y]]
  if proof["moves"]!=moves:return False
  for e,point in zip((d,a,b,u),[[x,y],*moves,moves[-1]]):
   if [e["x"],e["y"]]!=list(struct.unpack("<2f",struct.pack("<2f",*point))):return False
   if e["ray"]["owned"] is not True or e["ray"]["rect"]!=[120,80,800,600] or e["ray"]["hit"]["sourceNode"]!="Cover_handle" or e["ray"]["hit"]["action"]!=dict(type="cover",p=None):return False
  if not (g["observedTime"]<=snapshots[3]["observedTime"]<=snapshots[4]["observedTime"]<=l["observedTime"]<=snapshots[6]["observedTime"]<=u["observedTime"]):return False
  for row,n,captured in zip(snapshots,[0,1,3,3,3,5,5,6],[None,True,True,True,False,False,False,False]):
   if row["native"]!=ev[:n] or row["hasCapture"] is not captured:return False
   if n and row["native"][-1]["observedTime"]>row["observedTime"]:return False
   if row["rect"]!=[120,80,800,600] or row["backing"]!=[800,600] or row["ray"]["rect"]!=row["rect"] or row["ray"]["camera"]!=row["camera"] or row["ray"]["owned"] is not True or row["ray"]["hit"]["sourceNode"]!="Cover_handle" or row["ray"]["hit"]["action"]!=dict(type="cover",p=None):return False
   if row["scene"]!=first["scene"] or row["held"]!=first["held"] or row["raw"]!=case["rawBefore"] or row["authority"]!=first["authority"] or row["hit"]!=case["beforeHit"]:return False
   for k in ("writes","attempts"):
    if row["counts"][k]!=case["countsBefore"][k] or row["counts"][k]!=case["countsBeforeGetter"][k]:return False
   if type(row["observedTime"]) not in (int,float) or not math.isfinite(row["observedTime"]) or row["observedTime"]<0 or type(row["sequence"]) is not int or row["sequence"]<0 or type(row["counts"]["reads"]) is not int or row["counts"]["reads"]<0:return False
  if any(before["observedTime"]>after["observedTime"] or before["sequence"]>after["sequence"] or before["counts"]["reads"]>after["counts"]["reads"] for before,after in zip(snapshots,snapshots[1:])):return False
  if case["rawBefore"]!=case["rawAfter"] or case["beforeHit"]!=case["afterHit"]:return False
  if any(e["raw"]!=first["raw"] or e["writes"]!=first["counts"]["writes"] or e["attempts"]!=first["counts"]["attempts"] for e in ev):return False
  lock,=first["held"]
  if lock["mode"]!="exclusive" or lock["name"]!="bts.instrument.10-06.current.v1" or type(lock.get("clientId")) is not str or not lock["clientId"] or first["authority"]!="Exclusive writer lease":return False
  scene=first["scene"];pr=proof["projection"]
  if not all(independent_capture_event(e,scene) for e in ev):return False
  if scene["canvasVisible"] is not True or scene["canvasHeld"] is not False or scene["cover"]["angle"]!=0:return False
  if (case["body"]["root"],case["body"]["cover"],case["body"]["rod"])!=(scene["sourceUUID"],scene["cover"]["uuid"],scene["rod"]["uuid"]):return False
  if pr["name"]!="Cover_handle" or pr["sourceUUID"]!=scene["sourceUUID"] or pr["nodeUUID"]!=scene["coverParts"]["Cover_handle"]["uuid"] or pr["rect"]!=[120,80,800,600] or not independently_ordered_offsets(pr["rows"],proof["start"],.5):return False
  world=matrix_point(pr["worldMatrix"],pr["local"]);ndc=matrix_point(pr["projectionMatrix"],matrix_point(pr["viewMatrix"],world))
  if pr["world"]!=world or pr["ndc"]!=ndc or not all(abs(x)<1 for x in ndc) or pr["point"]!=proof["start"] or proof["start"]!=[120+(ndc[0]+1)*400,80+(1-ndc[1])*300]:return False
  strip=lambda e:{k:v for k,v in e.items() if k not in ("targetNode","currentDocument","targetInstrument","sourceUUID","cameraUUID","sceneUUID")}
  return [strip(e) for e in ev if e["kind"]!="gotpointercapture"]==case["native"] and case["lostCapture"]["id"]==d["pointerId"] and case["lostCapture"]["event"]==strip(l)
 except (KeyError,ValueError,TypeError,IndexError,AttributeError):return False
def independently_visible_svg(row,visible):
 # Reconstruct actual native SVG visibility from typed retained evidence.
 try:
  hidden,display,n,text,box=(row[k] for k in ("chartHidden","chartDisplay","chartChildren","chartText","chartBox"))
  if type(hidden) is not bool or type(display) is not str or not display or type(n) is not int or type(text) is not list:return False
  if not valid_css_point(box):return False
  w,h=box
  if visible:
   return not hidden and display=="block" and w>0 and h>0 and n==21 and text==["Dry interval geometry","mm","−80","−40","0","40","80","Solid drawing","Fictional bands","Interval overlap"]
  return hidden and display=="none" and w==h==0 and n==0 and text==[]
 except (KeyError,TypeError):return False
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
ENTRY="/equipment-prototypes/10-06/current/index.html"
SOLVER="/equipment/10-06/dry-gauges.mjs"
SOLVER_SHA="305b5493f9c0572dd385dce2d3a526b02a4eb1d9984ccb3ace0317cd1b1859fb"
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
 "/equipment-prototypes/10-06/current/station.css":("text/css; charset=utf-8","stylesheet"),
 "/equipment-prototypes/10-06/current/app.mjs?viewer-theme=1":("text/javascript; charset=utf-8","script"),
 **{"/equipment-prototypes/10-06/current/"+n:("text/javascript; charset=utf-8","script") for n in ("state.mjs","rig.mjs","session.mjs","consent.mjs","diagram.mjs")},
 **{"/vendor/three/"+n:("text/javascript; charset=utf-8","script") for n in ("three.module.js","three.core.js","OrbitControls.js")},
 SOLVER:("text/javascript; charset=utf-8","fetch"),
 "/equipment/10-06/example-fit.json":("application/json; charset=utf-8","fetch"),"/equipment/10-06/vr.json":("application/json; charset=utf-8","fetch"),
 "/equipment/10-06/p1000.glb":("model/gltf-binary","fetch"),"/simulations/crystal-palace/working-models/10-06.glb.gz":("application/gzip","fetch"),
 **{"/equipment/10-06/"+n:("image/webp","image") for n in ("station.webp","gauge.webp")},
 "/fonts/bodoni/BodoniMT-Compressed.ttf":("font/ttf","font"),"/fonts/tex-gyre-schola/texgyreschola-regular.otf":("font/otf","font"),"/fonts/urw-base35/URWGothic-Demi.otf":("font/otf","font")
}
assert len(MIMES)==25
first=load("requests.json")[0];parsed=urlsplit(first["url"]);base=parsed.scheme+"://"+parsed.netloc;assert base.startswith("http://127.0.0.1:") and first["url"]==base+ENTRY
def exact_icon_gesture(request,receipt):
 # Preserve the actual native Boolean. Both flags occurred on the otherwise
 # exact source-free browser icon transfer; neither implies user action here.
 return type(request.get("hasUserGesture")) is bool and type(receipt.get("hasUserGesture")) is bool and receipt["hasUserGesture"] is request["hasUserGesture"]
def exact_icon_request_headers(raw,extra,document):
 def unique(h,k):return [str(v) for n,v in h.items() if n.lower()==k]
 return unique(raw,"referer")==[document] and unique(extra,"referer")==[document] and [unique(extra,k) for k in ("sec-fetch-dest","sec-fetch-mode","sec-fetch-site")]==[["image"],["no-cors"],["same-origin"]]
def source_headers(h):
 if not h:return False
 z=dict(h["headers"])
 return h["url"]==base+SOLVER and h["status"]==200 and h["ok"] is True and h["type"]=="basic" and h["redirected"] is False and h["cache"]=="no-store, max-age=0" and h["contentType"]==MIMES[SOLVER][0] and h["contentEncoding"] is None and h["contentLength"]=="1877" and h["location"] is None and all(h[k]==z.get(v) for k,v in (("cache","cache-control"),("contentType","content-type"),("contentEncoding","content-encoding"),("contentLength","content-length"),("location","location")))
def native_document(b,q):
 if not q["peerOnly"]:return b["mainFrame"] and b["documentOrdinal"]==q["ordinal"] and b["documentURL"]==base+ENTRY and b["navigationRequest"]==(b["path"]==ENTRY)
 if b["path"]!="/qa-peer.html" or b["resourceType"]!="document" or not b["navigationRequest"] or b["documentURL"]!=base+"/qa-peer.html":return False
 if q["label"]=="area-identities":return not b["mainFrame"] and b["documentOrdinal"]==1
 if q["label"].startswith("pagehide-"):return b["mainFrame"] and b["documentOrdinal"]==2
 return b["mainFrame"] and b["documentOrdinal"]==1

summary=load("summary.json");assert summary["passQA"] is summary["materialComplete"] is True and summary["visualFailures"]==0 and summary["errors"]==summary["dialogs"]==summary["pendingRequestIds"]==[] and summary["browser"]
assert summary["metrics"]==18 and summary["pointers"]==9 and summary["motions"]==2 and summary["contexts"]==2 and summary["departureCases"]==4 and summary["layouts"]==5 and summary["charts"]==8 and summary["rawRows"]==25 and summary["nativeFiles"]==17 and summary["replacements"]==12 and summary["peers"]==17 and summary["themeProofs"]==3
assert load("errors.json")==load("dialogs.json")==load("visual-failures.json")==[]
screens=load("screens.json");assert len(screens)==summary["screens"]==45 and len({x["name"] for x in screens})==len(screens);[check_png(x) for x in screens]
POSES={"overview":(1.48,100),"front":(1.48,100),"gauge":(.29,25),"rear":(1.48,100),"fascia":(.62,25),"donor":(1.48,100),"archivedFront":(1.48,100),"archivedThree":(1.48,100)}
COVER=["Cover_front_glazing","Cover_front_rail","Cover_handle","Cover_rear_rail","Cover_side_-253","Cover_side_253","Cover_smoked_main"]
ROOT="Original_P1000_metric_source";HISTORY="Original_P1000_Palace_dormant_closed_comparator"
def matrix_point(m,v):
 assert len(m)==16 and all(math.isfinite(x) for x in m+v)
 x,y,z=v;w=1/(m[3]*x+m[7]*y+m[11]*z+m[15])
 return [(m[i]*x+m[i+4]*y+m[i+8]*z+m[i+12])*w for i in range(3)]
def source_positions(binary,index,expected_original):
 n,magic=struct.unpack_from("<II",binary,12);assert magic==0x4e4f534a and struct.unpack_from("<I",binary,8)[0]==len(binary)
 j=json.loads(binary[20:20+n]);size,magic=struct.unpack_from("<II",binary,20+n);assert magic==0x004e4942
 assert type(index) is int and 0<=index<len(j["nodes"]);node=j["nodes"][index];assert node.get("name")==expected_original;pr=j["meshes"][node["mesh"]]["primitives"];assert len(pr)==1
 a=j["accessors"][pr[0]["attributes"]["POSITION"]];v=j["bufferViews"][a["bufferView"]];assert a["componentType"]==5126 and a["type"]=="VEC3" and v["buffer"]==0 and v.get("byteStride",12)==12 and not a.get("sparse") and not a.get("normalized")
 offset=28+n+v.get("byteOffset",0)+a.get("byteOffset",0);assert offset+a["count"]*12<=28+n+size
 return [list(struct.unpack_from("<3f",binary,offset+i*12)) for i in range(a["count"])]
def source_bounds_exact(binary,row,m):
 positions=source_positions(binary,row["sourceIndex"],row["originalName"]);assert len(positions)==row["count"]
 def project(v):
  w=matrix_point(row["worldMatrix"],v);p=matrix_point(m["projection"],matrix_point(m["view"],w));return [120+(p[0]+1)*800,80+(1-p[1])*600,p[2]]
 values=[project(v) for v in positions]
 return [min(v[k] for v in values) for k in range(3)],[max(v[k] for v in values) for k in range(3)]
direct=(dist/"equipment/10-06/p1000.glb").read_bytes();history=gzip.decompress((dist/"simulations/crystal-palace/working-models/10-06.glb.gz").read_bytes())
assert sha(direct)=="c569df3be9cfda50e5b62ac41eb6427d9babf3330b580a215873cee99d2f21ad" and sha(history)=="ac14a94e3e4561de4ea451e6a5f8b65fc9ad485763db64e55a58059cc58bc192"
metrics=load("metrics.json");by={(x["name"],x["card"],x["theme"]):x for x in metrics};assert len(by)==len(metrics)==18 and set(by)=={(n,"nominal",t) for n in POSES for t in ("dark","light")}|{("overview","closed",t) for t in ("dark","light")}
ink=[]
for (n,card,t),r in by.items():
 im=check_png(r["png"]);m=r["metric"];c=m["camera"];rect=r["rect"];width,amount=POSES[n]
 assert rect["x"]==120 and rect["y"]==80 and rect["width"]==rect["bufferWidth"]==im.width==1600 and rect["height"]==rect["bufferHeight"]==im.height==1200 and rect["dpr"]==1 and all(rect["ownership"]) and rect["scrollX"]==rect["scrollY"]==0 and rect["border"]==rect["padding"]==["0px"]*4 and c["pose"]==n and c["width"]==width and c["zoom"]==1 and c["backing"]==[1600,1200] and r["hiddenOtherRulers"] is True
 assert m["sourceTriangles"]==13235 and m["historicalTriangles"]==38671 and m["webgl"].startswith("WebGL 2") and m["renderer"]
 assert abs(math.dist(*[v[:2] for v in r["projectedTicks"]])-amount*.001*1600/width)<.002 and all(abs(a-b)<.002 for x,y in zip(r["actualDelta"],r["predictedDelta"]) for a,b in zip(x,y))
 roots={v["root"] for v in r["sourceMeshes"]};assert roots==({HISTORY} if n.startswith("archived") else {ROOT}) and sum(v["count"] for v in r["sourceMeshes"])==r["sourceVertices"]==(113187 if n.startswith("archived") else 19472)
 data=history if n.startswith("archived") else direct
 assert len({v["sourceIndex"] for v in r["sourceMeshes"]})==len(r["sourceMeshes"])==(37 if n.startswith("archived") else 81)
 for v in r["sourceMeshes"]:
  assert v["node"]==(f"Historical_{v['sourceIndex']}_{v['originalName'] or 'original_unnamed'}" if n.startswith("archived") else v["originalName"])
  lo,hi=source_bounds_exact(data,v,r["sourceProjection"]);assert lo==v["lo"] and hi==v["hi"]
 declared={"gauge":{"Dry_band_left","Dry_band_right","Dry_saddle_left","Dry_saddle_right"},"fascia":{"Inactive_touch_screen","Static_dial","Static_indicator_left","Static_indicator_right","Model_mark","Maker_mark"}}.get(n,set())
 assert set(r["macroLandmarks"])==declared;check=[v for v in r["sourceMeshes"] if not declared or v["node"] in declared]
 assert all(160<v["lo"][0]<v["hi"][0]<1680 and 110<v["lo"][1]<v["hi"][1]<1250 for v in check)
 assert r["sourceBounds"]==[[min(v["lo"][j] for v in r["sourceMeshes"]) for j in range(3)],[max(v["hi"][j] for v in r["sourceMeshes"]) for j in range(3)]]
 # Independently derive exact metric source/body scope from pinned original binary.
 assert m["source"]["groups"]["angle"]==(-1.35 if card=="nominal" and n in ("overview","front","gauge","rear") else 0)
 for q in r["barPixels"]:
  x,y=q["point"];px=[im.getpixel((i,j)) for i in range(x-1,x+2) for j in range(y-1,y+2)];assert [list(v) for v in px]==q["pixels"] and sum(max(abs(a-b) for a,b in zip(v,[240,219,176]))<=18 for v in px)==q["matches"]>=3
 assert len(r["barPixels"])==9
 for q in [r["scalePlaque"],*r["plaques"]]:ink.append(exact_ink(im,q))
 z=r["background"];roi=[28,28,33,33] if n in ("gauge","fascia") else [1528,28,1533,33];assert z["box"]==roi and sha(content(z["png"]))==z["sha256"];crop=im.crop(roi);assert Image.open(file(z["png"])).convert("RGB").tobytes()==crop.tobytes() and [list(crop.getpixel((x,y))) for y in range(5) for x in range(5)]==z["pixels"]
 assert z["scope"]==("fixed source-owned gauge macro" if n=="gauge" else "fixed source-free ambient") and independently_ordered_roi(z["rays"],roi,[rect["x"],rect["y"],rect["width"],rect["height"]],"Deck_plate" if n=="gauge" else None)
 if n=="gauge" and card=="nominal":
  q=r["rodNative"];x,y=q["pixelCenter"];world=m["source"]["groups"]["rod"]["world"];ndc=matrix_point(r["sourceProjection"]["projection"],matrix_point(r["sourceProjection"]["view"],world));expected=[120+(ndc[0]+1)*800,80+(1-ndc[1])*600];assert q["world"]==world and q["ndc"]==ndc and q["center"]==expected and q["rect"]==[120,80,1600,1200] and [x,y]==[round(expected[0]-120),round(expected[1]-80)] and 1<x<1599 and 1<y<1199 and q["uuid"]==m["source"]["groups"]["rod"]["uuid"] and m["source"]["groups"]["rod"]["visible"] and independently_ordered_offsets(q["rays"],expected,.25) and all(v["owned"] and v["node"]=="Authored_inert_solid_rod_P1000_INERT_GAUGE_01" for v in q["rays"]) and [list(im.getpixel((i,j))) for j in range(y-1,y+2) for i in range(x-1,x+2)]==q["pixels"]
assert len(ink)==36
pairs=load("theme-pairs.json");assert {x["pose"] for x in pairs}==set(POSES)
for p in pairs:
 a,b=by[p["pose"],"nominal","dark"],by[p["pose"],"nominal","light"];assert p["dark"]==a["png"]["name"] and p["light"]==b["png"]["name"] and p["distances"]==[math.dist(x,y) for x,y in zip(a["background"]["pixels"],b["background"]["pixels"])]
 if p["pose"]=="gauge":assert p["scope"]=="source-owned gauge; no ambient claim"
 else:assert p["scope"]=="source-free ambient" and min(p["distances"])>40
pointers=load("pointers.json");expect=[("Cover_handle","Cover_handle","right","cover"),("Cover_handle","Cover_handle","middle","cover"),("Dry_band_left","Cover_front_glazing","left",None),("Cover_handle","Cover_handle","left","cover"),("Dry_band_left","Dry_band_left","left","check"),("Dry_band_right","Dry_band_right","left","check"),("Cover_front_rail","Cover_front_rail","left","cover"),("Static_dial","Static_dial","left",None),("Cover_handle","Cover_handle","left",None)]
assert [(q["name"],q["expectedNode"],q["button"],q["operation"]["type"] if q["operation"] else None) for q in pointers]==expect
for q in pointers:
 execute=q["operation"] is not None and q["button"]=="left";assert q["before"]==q["after"] and (q["rawBefore"]!=q["rawAfter"])==execute and q["writesAfter"]==q["countsBefore"]["writes"]+int(execute)
 a,b=q["actual"];pr=q["projection"];w=matrix_point(pr["worldMatrix"],pr["local"]);ndc=matrix_point(pr["projectionMatrix"],matrix_point(pr["viewMatrix"],w));expected=[120+(ndc[0]+1)*400,80+(1-ndc[1])*300];source_ids={"Cover_handle":q["before"]["handle"],"Cover_front_rail":q["before"]["rail"],"Dry_band_left":q["before"]["bands"][0],"Dry_band_right":q["before"]["bands"][1]};assert pr["name"]==q["name"] and pr["local"]==q["local"] and pr["sourceUUID"]==q["before"]["root"] and isinstance(pr["nodeUUID"],str) and pr["nodeUUID"] and (pr["name"] not in source_ids or pr["nodeUUID"]==source_ids[pr["name"]]) and pr["rect"]==[120,80,800,600] and pr["world"]==w and pr["ndc"]==ndc and pr["point"]==expected and independently_ordered_offsets(pr["rows"],expected,.5) and all(abs(v)<1 for v in ndc)
 assert independent_event_times([a,b]) and [a["kind"],b["kind"]]==["pointerdown","pointerup"] and type(a["pointerId"]) is int and a["pointerId"]>=0 and type(b["pointerId"]) is int and a["pointerId"]==b["pointerId"] and a["pointerType"]==b["pointerType"]=="mouse" and all(type(v["button"]) is int and v["button"]=={"left":0,"middle":1,"right":2}[q["button"]] and type(v["buttons"]) is int and v["ray"]["rect"]==pr["rect"] and all(abs(x-y)<=1 for x,y in zip([v["x"],v["y"]],expected)) for v in (a,b)) and a["buttons"]=={"left":1,"middle":4,"right":2}[q["button"]] and b["buttons"]==0
 for row in q["projection"]["rows"]+[a["ray"],b["ray"]]:assert row["owned"] and row["hit"]["sourceNode"]==q["expectedNode"] and row["hit"]["action"]==q["operation"]
 assert len(q["projection"]["rows"])==9 and all(x["trusted"] is True and x["primary"] is True and x["target"]=="instrument" for x in (a,b))
 if q["button"]=="left":assert q["hit"]["sourceNode"]==q["expectedNode"] and q["hit"]["action"]==q["operation"]
 else:assert q["countsBefore"]==q["countsBeforeGetter"] and q["priorHit"]==q["afterHit"]
 if execute:
  p0,p1=map(json.loads,(q["rawBefore"],q["rawAfter"]));assert p1["journal"]==p0["journal"]+[dict(seq=p0["state"]["revision"]+1,type=q["operation"]["type"],p=None)]
invalid=load("native-invalid-input.json");assert [v["input"] for v in invalid]==["17","-17",""] and all(v["rawBefore"]==v["rawAfter"] and v["writesBefore"]==v["writesAfter"] and v["restored"]=="0" for v in invalid)
neg=load("native-gesture-negatives.json");assert [q["name"] for q in neg]==["passive-active","active-passive","drag-return","resize-ABA","view-reset","lost-capture","mouse-pen"]
for q in neg:
 assert q["rawBefore"]==q["rawAfter"] and q["countsBefore"]["writes"]==q["countsBeforeGetter"]["writes"] and [v["hit"]["sourceNode"] for v in q["preSemantic"]]==["Cover_smoked_main","Cover_handle"] and independent_event_times(q["native"]) and all(v["trusted"] is True for v in q["native"]) and any(v["kind"]=="pointerdown" and v["primary"] is True for v in q["native"])
 d=q["nativeDown"];u=q["nativeMouseUp"];assert d in q["native"] and d["kind"]=="pointerdown" and d["ray"]["owned"] and d["ray"]["hit"]["sourceNode"]==("Cover_smoked_main" if q["name"] in ("passive-active","mouse-pen") else "Cover_handle") and q["sameObservedCamera"]==bool(u and d["ray"]["camera"]==u["ray"]["camera"])
 if q["name"]!="mouse-pen":assert u in q["native"] and u["kind"]=="pointerup" and u["pointerId"]==d["pointerId"] and (q["preRelease"]["draws"]!=q["afterReleaseDraws"] or q["preRelease"]["counts"]["reads"]==q["countsBeforeGetter"]["reads"])
 if q["name"] in ("passive-active","active-passive") and q["sameObservedCamera"]:assert u["ray"]["hit"]["sourceNode"]==("Cover_handle" if q["name"]=="passive-active" else "Cover_smoked_main")
 if q["name"]=="resize-ABA":
  v=q["observedResizes"];assert [r["css"] for r in v]==[[840,600],[800,600]] and [r["backing"] for r in v]==[[840,600],[800,600]] and v[0]["projection"]!=v[1]["projection"] and v[0]["sequence"]<v[1]["sequence"]
 if q["name"]=="drag-return":assert any(e["kind"]=="pointermove" and math.dist([e["x"],e["y"]],[d["x"],d["y"]])>5 for e in q["native"])
 if q["name"]=="lost-capture":
  assert independent_capture_proof(load("native-capture-phases.json"),q)
  z=q["lostCapture"];assert z["beforeCaptured"] is True and z["afterCaptured"] is False and z["id"]==d["pointerId"] and z["event"] in q["native"] and z["event"]["kind"]=="lostpointercapture" and z["event"]["trusted"] is True and z["event"]["pointerType"]=="mouse" and z["event"]["target"]=="instrument" and z["event"]["primary"] is True and type(z["event"]["button"]) is int and type(z["event"]["buttons"]) is int and q["native"].index(z["event"])<q["native"].index(u)
 if q["name"]=="mouse-pen":
  z=q["typeMismatch"];a,b=z["before"],z["after"];assert a["raw"]==b["raw"] and a["hit"]==b["hit"] and a["counts"]["writes"]==b["counts"]["writes"] and (a["draws"]!=b["draws"] or a["counts"]["reads"]==b["counts"]["reads"]) and any(v["pointerType"]=="pen" and v["kind"]=="pointerup" for v in z["native"])
 else:assert q["beforeHit"]==q["afterHit"] or q["name"]=="view-reset" and q["afterHit"]=="No current source selection in this view."
for name,mixed in (("touch-multipointer.json",True),("touch-cancel.json",False)):
 q=load(name);assert q["name"]==("actual-mixed-nonprimary-pair" if mixed else "actual-primary-cancel") and independently_typed_touch(q,mixed)
motions=load("motions.json");assert len(motions)==2 and sum(q["controlled"] for q in motions)==1
for q in motions:
 r=q["receipt"];a=q["nativeDraws"];assert r["operation"]=="cover" and r["authoredVisualMotion"] is True and r["notPhysicalTiming"] is True and r["actualOperation"] is r["physicalClearance"] is False and q["before"]==q["after"] and r["path"] in ([0,-1.35],[-1.35,0])
 assert [v["phase"] for v in r["frames"]]==[0,1] and [v["parts"]["angle"] for v in r["frames"]]==r["path"] and len(q["matched"])==2 and all(abs(v["cover"]["angle"]-e)<1e-9 for v,e in zip(q["matched"],r["path"])) and any(-1.35<v["cover"]["angle"]<0 for v in a)
 assert q["gaps"]==[v["time"]-u["time"] for u,v in zip(a,a[1:])] and all(v["seq"]==u["seq"]+1 for u,v in zip(a,a[1:])) and all(v["cover"]["uuid"]==q["before"]["cover"] and v["rod"]["uuid"]==q["before"]["rod"] and v["passiveParts"]==a[0]["passiveParts"] and all(v["coverParts"][k]["uuid"]==a[0]["coverParts"][k]["uuid"] for k in COVER) for v in a)
 if q["controlled"]:assert max(q["gaps"])>=100
raws=load("browser-raw-rows.json");assert len(raws)==25 and len({v["name"] for v in raws})==25
for q in raws:
 e=json.loads(q["raw"]);s=e["state"];d=load(q["diagnosticFile"]);r=d["record"];assert e["id"]=="10-06.P1000.DRY.GEOMETRY" and s==q["state"] and (q["savedRaw"] is None or q["savedRaw"]==q["raw"]) and d["reviewRevision"]==s["revision"] and d["checkRequestRevision"]==s["checkRevision"] and d["settings"]==s["settings"] and not any(d["flags"].values()) and d["error"] is None and bool(r)==q["capture"]==(s["checkRevision"] is not None)
 if q["fixture"]:assert q["raw"]==content("fixture-"+q["fixture"]+".json").decode()
 if r:
  c=s["settings"];g=r["geometry"];ends=[c["centerMm"]-c["lengthMm"]/2,c["centerMm"]+c["lengthMm"]/2];bands=[[-55,-41],[41,55]];overlap=[max(0,min(b,ends[1])-max(a,ends[0])) for a,b in bands];margin=7-c["diameterMm"]
  assert r["schema"]=="bts.inert-gauge-fit.v1" and r["source"]=="simulated" and r["sampleId"]=="P1000-INERT-GAUGE-01" and r["instrumentId"]=="10-06" and r["state"]=="non-operational-visualization" and r["units"]=="mm" and r["revision"]==s["checkCount"]+1 and g==dict(rodLengthMm=c["lengthMm"],rodDiameterMm=c["diameterMm"],rodCenterMm=c["centerMm"],rodIntervalMm=ends,bandIntervalsMm=bands,overlapMm=overlap,minOverlapMm=8,gaugeDiameterMm=7,diametricalMarginMm=margin,fits=margin>=0 and all(o>=8 for o in overlap))
 assert q["geometry"]["rod"]["uuid"]==q["source"]["rod"]
assert next(v for v in raws if v["name"]=="cap-terminal")["state"]["revision"]==128
def exact_chart_clip(q):
 a,b=q["captureBefore"],q["captureAfter"]
 if a!=b or a["dpr"]!=1 or a["visualScale"]!=1 or a["pageOffset"]!=a["scroll"]:return False
 x,y,w,h=a["rect"];sx,sy=a["scroll"];
 if not all(math.isfinite(v) for v in (x,y,w,h,sx,sy)) or w<=0 or h<=0:return False
 edges=[math.floor(x+sx),math.floor(y+sy),math.ceil(x+sx+w),math.ceil(y+sy+h)]
 return q["rect"]==a["rect"] and q["absoluteClipEdges"]==edges and [edges[2]-edges[0],edges[3]-edges[1]]==[q["png"]["width"],q["png"]["height"]]
chart_rows=load("charts.json");assert {v["name"] for v in chart_rows}=={"nominal-dark","nominal-light","shifted-light","oversize-light","narrow-dark","narrow-light","narrow320-dark","narrow320-light"} and len(chart_rows)==8
for q in chart_rows:
 im=check_png(q["png"]);assert exact_chart_clip(q) and q["rawBefore"]==q["rawAfter"] and q["writesBefore"]==q["writesAfter"] and q["visualFailures"]==[] and q["view"][:2]==[0,0] and q["view"][3]==205 and "not physical contact" in q["aria"]
 g=q["geometry"];W=q["view"][2];x=lambda v:28+(v+90)/180*(W-46)
 a,b=g["rodIntervalMm"];rr=lambda l,h,y,t,c:dict(cls=c,x=x(l),width=x(h)-x(l),y=y,height=t)
 expected=[rr(a,b,49,22,"diagram-rod" if g["fits"] else "diagram-rod-fail")]+[rr(l,h,96,26,"diagram-band") for l,h in g["bandIntervalsMm"]]+[rr(max(l,a),min(h,b),145,23,"diagram-overlap") for l,h in g["bandIntervalsMm"] if min(h,b)>max(l,a)]
 assert len(q["rectangles"])==len(expected) and all(r["cls"]==s["cls"] and all(abs(r[k]-s[k])<1e-8 for k in ("x","y","width","height")) for r,s in zip(q["rectangles"],expected))
 rows=q["text"];assert [v["text"] for v in rows]==["Dry interval geometry","mm","−80","−40","0","40","80","Solid drawing","Fictional bands","Interval overlap"] and [v["x"] for v in rows[2:7]]==[x(i) for i in (-80,-40,0,40,80)]
 for idx,v in enumerate(rows):
  x0,y0,w,h=v["screen"];sx,sy=q["captureBefore"]["scroll"];edges=q["absoluteClipEdges"];box=[math.floor(x0+sx-edges[0]),math.floor(y0+sy-edges[1]),math.ceil(x0+w+sx-edges[0]),math.ceil(y0+h+sy-edges[1])]
  assert box==v["inkBox"] and 0<=box[0]<box[2]<=im.width and 0<=box[1]<box[3]<=im.height and v["font"]=="14px" and v["weight"]==("700" if 2<=idx<=6 else "400")
  crop=im.crop(box);rgb=[int(a) for a in __import__("re").findall(r"\d+",v["fill"])[:3]];hits=[(i,j) for j in range(crop.height) for i in range(crop.width) if max(abs(a-b) for a,b in zip(crop.getpixel((i,j)),rgb))<=30];assert len(hits)==v["inkCount"] and max(j for i,j in hits)-min(j for i,j in hits)+1==v["inkHeight"]>=7
 for seq in (rows[:2],rows[2:7]):assert all(a["screen"][0]+a["screen"][2]<b["screen"][0] for a,b in zip(seq,seq[1:]))

layout_rows=load("layouts.json");assert len(layout_rows)==5 and {q["name"] for q in layout_rows}=={"desktop-initial","narrow-dark","narrow-light","narrow320-dark","narrow320-light"}
for q in layout_rows:
 assert q["scroll"]==q["client"] and q["body"]<=q["client"] and q["x"]==0 and q["fonts"]=="loaded"
 if q["name"].startswith("narrow320"):assert q["inner"]==320 and 0<q["client"]==q["visual"]<=320 and q["theme"]==q["name"].split("-")[-1]
q=load("narrow320-same-document.json");assert q["before"]==q["after"] and q["before"][2]["documentKey"][0]=="narrow"
for v in chart_rows:
 if v["name"].startswith("narrow"):assert v["rawBefore"]==v["rawAfter"]==q["before"][0] and v["writesBefore"]==v["writesAfter"]==q["before"][1]
files=load("native-files.json");actual=[x for x in files if "uniquePath" in x];assert len({x["uniquePath"] for x in actual})==len(actual) and sum(x["synthetic"] for x in actual)==1
for q in actual:
 b=content(q["uniquePath"]);assert len(b)==q["bytes"] and sha(b)==q["fileSHA"] and [x["type"] for x in q["events"]]==["input","change"] and all(x["trusted"]!=q["synthetic"] and x["target"]=="session-file" and len(x["files"])==1 and x["files"][0]["size"]==len(b) and x["files"][0]["sha256"]==q["fileSHA"] and (x["codes"] is None or all(isinstance(v,int) and 0<=v<=65535 for v in x["codes"])) for x in q["events"])
bad=next(x for x in files if x["name"]=="malformed-numeric-units");assert bad["units"]==[98,97,100,0xd800,0,0xdc00,0xffff] and content(bad["file"])==b"".join(x.to_bytes(2,"little") for x in bad["units"])
for q in load("replacements.json"):
 a,b=q["immediate"],q["nextRAF"];assert a["raw"]==b["raw"]==content("fixture-"+q["name"]+".json").decode() and a["writes"]==b["writes"]==q["writesBefore"]+1 and a["ordered"]==b["ordered"]==q["orderedBefore"] and a["passive"]["sourceUUID"]==b["passive"]["sourceUUID"]==q["before"]["sourceUUID"]
 for k in COVER:assert a["passive"]["coverParts"][k]["uuid"]==b["passive"]["coverParts"][k]["uuid"]==q["before"]["coverParts"][k]["uuid"]
 for k in ("cover","rod"):assert a["passive"][k]["uuid"]==b["passive"][k]["uuid"]==q["before"][k]["uuid"]
 state=json.loads(a["raw"])["state"];assert a["passive"]["cover"]["angle"]==b["passive"]["cover"]["angle"]==(-1.35 if state["settings"]["coverOpen"] else 0) and a["passive"]["rodVisible"]==b["passive"]["rodVisible"]==(state["checkRevision"] is not None)
for q in load("exports.json"):
 assert sha(content(q["file"]))==q["sha256"]
 if q["kind"]=="original exact archive":assert content(q["file"])==(dist/"equipment/10-06/example-fit.json").read_bytes()
 elif q["kind"]=="runtime diagnostic":assert json.loads(content(q["file"]))["schema"]=="bts.p1000.runtime-dry-geometry.v1"
 else:assert q["kind"]=="canonical input" and content(q["file"])==content("fixture-nominal.json")
theme=load("theme-proof.json");assert len(theme)==3
for q in theme[:2]:
 e=q["evidence"];assert e["callbacks"] and e["held"] and e["passive"]["rodVisible"] and independently_visible_svg(e["passive"],True)
 for cb in e["callbacks"]:
  b=[x for x in e["boundary"] if x["callbackId"]==cb["id"]];u=[x for x in e["underlying"] if x["callbackId"]==cb["id"]];assert len(b)==len(u)==1 and b[0]["returned"] is True and cb["sequenceAfter"]==cb["sequenceBefore"]+1 and b[0]["after"]["reads"]==b[0]["before"]["reads"]+1 and independently_visible_svg(b[0]["before"],True) and independently_visible_svg(b[0]["after"],True) and independently_visible_svg(u[0],True)
q=theme[2];d=q["drift"];e=q["evidence"];assert q["name"]=="stale-controlled-actual-peer" and d["sequence"]==e["sequence"] and e["held"]==[] and not [x for x in e["underlying"] if x["callbackId"] is not None] and d["passive"]["rodVisible"] and e["passive"]["canvasHeld"] and not e["passive"]["rodVisible"] and q["firstPublicGetters"]["snapshot"] is None and independently_visible_svg(q["pre"]["passive"],True) and independently_visible_svg(d["passive"],True) and independently_visible_svg(e["passive"],False) and independently_visible_svg(q["firstPublicGetters"]["passive"],False)
cb=e["callbacks"][0];b=next(x for x in e["boundary"] if x["callbackId"]==cb["id"]);assert independently_visible_svg(b["before"],True) and independently_visible_svg(b["after"],False)
peers=load("peers.json");names={q["name"] for q in peers};assert {"stale-consent","getter-before-notification","active-denied","captured-area","stale-file","quota-refusal","denied-read","denied-accessor","poison-first","same-native-buffer-positive","early-no-notify",*["early-"+g+"-"+k for g in ("source","font") for k in ("B-A","clear-A","remove-A")]}<=names
for q in peers:
 if q["name"] in ("denied-read","denied-accessor"):a=q["after"];assert a["sourceAttempts"]==[] and a["sourceFetches"]==a["blobs"]==a["draws"]==a["writes"]==a["attempts"]==0 and not a["held"] and a["controller"]=="undefined"
 if q["name"].startswith("early-"):
  if q["name"]!="early-no-notify":
   ev=[v for v in q["after"]["events"] if v["trusted"] and v["relevant"]];assert len(ev)==2 and all(type(v[k]) in (int,float) and math.isfinite(v[k]) and v[k]>=0 for v in ev for k in ("nativeTime","observedTime")) and all(v["nativeTime"]<=v["observedTime"] for v in ev) and ev[0]["observedTime"]<=ev[1]["observedTime"]
  a=q["after"];assert not a["held"] and a["canvas"]=="held" and a["controller"]=="undefined" and a["draws"]==a["writes"]==a["attempts"]==0
  if q["name"].startswith("early-source-") or q["name"]=="early-no-notify":assert a["body"]["returnedSameBuffer"] and a["body"]["appDigestCalls"]==0 and a["body"]["sha256"]==SOLVER_SHA
 if q["name"]=="same-native-buffer-positive":assert q["before"]["body"]["nativeCompleted"] and not q["before"]["body"]["returned"] and q["after"]["body"]["returnedSameBuffer"] and q["after"]["body"]["appDigestCalls"]==1
poison=next(q for q in peers if q["name"]=="poison-first");assert len(poison["source"])==1
q=poison["source"][0];v=q["native"];initial=content("poison-first-original.bin");modified=content("poison-first-mutated.bin");a=poison["after"]
assert initial==(dist/SOLVER.lstrip("/")).read_bytes() and modified==base64.b64decode(v["base64"],validate=True)==bytes([initial[0]^1])+initial[1:] and len(initial)==len(modified)==1877 and sha(initial)==SOLVER_SHA and sha(modified)==v["sha256"]==q["appDigestResult"]
assert source_headers(q) and q["ordinal"]==1 and q["poisoned"] and all(v[k] is True for k in ("nativeResponse","nativeMethod","receiverSame","bodyUsedAfter","nativeArrayBuffer","returnedSameBuffer")) and v["bodyUsedBefore"] is False and v["invocations"]==1 and v["argsLength"]==0 and q["appDigestCalls"]==1 and q["appDigestSameBuffer"] and q["appDigestAlgorithm"]=="SHA-256" and a["blobs"]==a["draws"]==a["writes"]==a["attempts"]==0 and a["controller"]=="undefined" and a["raw"]==content("fixture-nominal.json").decode() and not a["held"]
fixtures_server=load("server-fixtures.json");fixture_epochs=load("server-fixture-epochs.json");assert [(x["label"],x["ordinal"],x["observed"],x["issued"]) for x in fixtures_server]==[("poison-first",1,1,1),("poison-second",2,1,0)]
departures=load("departures.json");assert {q["gate"] for q in departures}=={"source","font","lock","file"} and all(q["complete"] and q["lateContinuationClaim"] is False for q in departures)
for q in departures:
 a=q["nativeAfter"];assert a["trusted"] and a["correct"] and a["currentWindow"] and a["canvas"]=="held" and not a["visible"] and a["writes"]==a["attempts"]==0 and q["peerAfter"]["available"] and q["peerAfter"]["navigationAvailable"] and q["peerAfter"]["raw"]==q["before"]["raw"] and a["identity"]=="Unknown saved state" and a["journalRows"]==0 and independently_visible_svg(a,False) and a["exportDisabled"] and a["resultDisabled"]
 # Exact native phase observation; no destroyed-document late continuation asserted.
 assert q["nativeCapture"]["trusted"] and q["nativeCapture"]["raw"]==a["raw"] and a["draws"]==q["before"]["draws"]
 if a["scene"] is not None:assert independently_visible_svg(a["scene"],False)
 if q["microtaskReceipt"] is not None:assert independently_visible_svg(q["microtaskReceipt"],False)
for q in load("contexts.json"):
 assert [e["type"] for e in q["events"]]==["webglcontextlost","webglcontextrestored"] and all(e["trusted"] for e in q["events"]) and q["events"][0]["lost"] and not q["events"][1]["lost"]
 if q["name"]=="native genuine loss/restore":assert independently_visible_svg(q["before"]["scene"],True) and independently_visible_svg(q["after"]["scene"],True)
 elif q["name"]=="native loss plus peer clear":assert independently_visible_svg(q["before"]["scene"],False) and independently_visible_svg(q["after"]["scene"],False) and independently_visible_svg(q["firstGetter"]["passive"],False)
for q in peers:
 if q["name"] in ("stale-consent","captured-area","stale-file","quota-refusal","active-denied","getter-before-notification"):
  a=q["after"];z=a["scene"];assert not a["held"] and a["writes"]==0 and a["attempts"]==int(q["name"]=="quota-refusal") and z["identity"]==z["mark"]==z["custody"]=="Unknown saved state" and not z["rodVisible"] and z["cover"]["angle"]==0 and not z["historyVisible"] and independently_visible_svg(z,False) and z["reportRows"]==z["journalRows"]==0
  if q["name"] in ("stale-consent","captured-area"):
   pre=q["before"] if q["name"]=="stale-consent" else q["inert"];assert a["draws"]==pre["draws"]+int(not z["canvasHeld"]) and z["sourceVisible"]
  if q["name"] in ("quota-refusal","active-denied","getter-before-notification"):assert z["canvasHeld"] and not z["canvasVisible"]
docs=load("native-documents.json");nav=load("native-navigations.json")
def all_native_phases(b,e,docs):
 matches=[d for d in docs if (d["page"],d["frameId"],d["ordinal"],d["url"])==(e[0]["page"],b["frameId"],b["documentOrdinal"],b["documentURL"])]
 assert len(matches)==1 and len(matches[0]["commits"])==1
 d=matches[0];commit=d["commits"][0];assert commit in nav and commit["frameURL"]==d["url"] and commit["sameActualPage"] and commit["attached"]
 phases=[x["ownership"] for x in e]+[b["metadataBefore"],b["metadataAfter"]]
 assert len(phases)==5 and all(type(x["observedNs"]) is int and x["observedNs"]>=0 for x in phases) and [x["observedNs"] for x in phases]==sorted(x["observedNs"] for x in phases)
 for i,z in enumerate(phases):
  assert all(z[k] is True for k in ("sameActualPage","sameActualRequest","sameActualFrame","sameActualParent","attached")) and z["frameId"]==d["frameId"] and z["documentOrdinal"]==d["ordinal"] and z["documentURL"]==d["url"] and z["parentFrameId"]==d["parentFrameId"]
  assert z["sameActualResponse"] is (None if i==0 else True)
  if z["observedNs"]<commit["observedNs"]:assert z["committedOrdinal"]==d["previousCommittedOrdinal"] and z["committedURL"]==d["previousCommittedURL"] and z["frameURL"] in (d["frameURLAtStart"],d["url"])
  else:assert z["committedOrdinal"]==d["ordinal"] and z["committedURL"]==z["frameURL"]==d["url"]
 assert phases[-1]["committedOrdinal"]==d["ordinal"]
 assert not any(h["name"].lower() in CONDITIONAL for h in b["requestHeaderList"])
 for k in ("referer","sec-fetch-dest","sec-fetch-mode","sec-fetch-site"):assert [h["value"] for h in b["requestHeaderList"] if h["name"].lower()==k]==([b["requestHeaders"][k]] if k in b["requestHeaders"] else [])
 for k in ("content-type","content-length","content-encoding","cache-control","location","content-range"):
  assert [h["value"] for h in b["responseHeaderList"] if h["name"].lower()==k]==([b["responseHeaders"][k]] if k in b["responseHeaders"] else [])
 return True
pw_requests=load("requests.json");lifecycle=load("request-lifecycle.json");assert len(lifecycle)==3*len(pw_requests)==summary["requestLifecycleEvents"] and [x["requestId"] for x in pw_requests]==list(range(1,len(pw_requests)+1))
ids=defaultdict(list)
for e in lifecycle:ids[e["requestId"]].append(e)
traffic=[json.loads(x) for x in content("responses.jsonl").decode().splitlines()];assert not [q for q in traffic if q["kind"]=="browser-requestfailed"] and all(q["status"]==200 for q in traffic if q["kind"] in ("http","browser-response"))
native=load("network-receipts.json");assert len(native)==summary["networkReceipts"] ;seen=[];solvers={};blobbody={};orbit_count=0;duplicates={};body_by_id={}
for n in native:
 q=load(n["name"]);assert q["complete"] and q["completedMonotonicNs"]==n["completedMonotonicNs"] and q["documentKey"]==n["documentKey"] and not q["pendingIds"] and len(q["bodies"])==len(q["requestIds"])==n["requests"]
 expected_contract={"/qa-peer.html":"document"} if q["peerOnly"] else {path:kind for path,(_,kind) in MIMES.items() if path!="/qa-peer.html"}
 if q["label"] in ("denied-read","denied-accessor"):expected_contract={p:k for p,k in expected_contract.items() if k!="fetch"}
 assert q["expected"]==expected_contract and sorted((x["path"],x["resourceType"]) for x in q["bodies"] if not x["path"].startswith("blob:"))==sorted(expected_contract.items()) and sum(x["path"].startswith("blob:") for x in q["bodies"])==int(q["wantBlob"])
 seen+=q["requestIds"];doc_id=None
 for b in q["bodies"]:
  rid=b["requestId"];events=ids[rid];assert [x["kind"] for x in events]==["browser-request","browser-response","browser-requestfinished"] and all(x["url"]==b["url"] and x["page"]==q["label"] and x["resourceType"]==b["resourceType"] for x in events)
  identity=("frameId","mainFrame","documentOrdinal","documentURL","navigationRequest","frameURLAtRequest","frameName")
  assert all(all(e[k]==b[k] for k in identity) for e in events) and all(pw_requests[rid-1][k]==b[k] for k in (*identity,"url","resourceType","method")) and pw_requests[rid-1]["requestId"]==rid and pw_requests[rid-1]["page"]==q["label"] and native_document(b,q)
  current=(q["label"],b["frameId"],b["documentOrdinal"],b["documentURL"]);assert doc_id is None or doc_id==current;doc_id=current
  assert all_native_phases(b,events,docs) and b["metadataAfter"]["observedNs"]<=q["completedMonotonicNs"] and q["documentKey"]==list(current)
  assert events[0]["ifNoneMatch"] is None and events[0]["ifModifiedSince"] is None and events[0]["requestCacheControl"]==pw_requests[rid-1]["requestCacheControl"] and events[0]["requestPragma"]==pw_requests[rid-1]["requestPragma"]
  r=events[1];assert r["status"]==b["status"]==200 and r["method"]==events[0]["method"]==b["method"]=="GET" and b["postData"] is None and not r["fromServiceWorker"] and not b["fromServiceWorker"] and r["responseUrl"]==r["url"]==b["responseURL"]==b["url"]
  assert b["conditional"]==dict.fromkeys(CONDITIONAL) and b["redirectedFrom"]==b["redirectedTo"]==[] and all(b["requestHeaders"].get(k) is None for k in CONDITIONAL)
  assert all(r[k]==b[k] for k in ("contentType","contentLength","contentEncoding","cacheControl","location")) and b["location"] is None and b["contentEncoding"] is None and b["responseHeaders"].get("content-range") is None
  for k,header in (("contentType","content-type"),("contentLength","content-length"),("contentEncoding","content-encoding"),("cacheControl","cache-control"),("location","location")):assert b[k]==b["responseHeaders"].get(header)
  raw=content(b["bodyPath"]);assert len(raw)==b["bytes"] and sha(raw)==b["sha256"]
  core={k:v for k,v in b.items() if k!="orbitRawCounterpart"}
  if rid in body_by_id:assert q["label"]=="held-positive" and body_by_id[rid]==core
  else:body_by_id[rid]=core
  if b["path"].startswith("blob:"):
   assert b["url"]==b["path"] and b["url"].startswith("blob:"+base+"/") and b["resourceType"]=="script" and len(raw)==1877 and sha(raw)==SOLVER_SHA and b["contentType"]=="text/javascript" and b["contentLength"] in (None,"1877") and b["exact"] and b["representation"]=="exact" and "orbitRawCounterpart" not in b
   assert b["url"] not in blobbody;blobbody[b["url"]]=(current,b);expected=(dist/"equipment/10-06/dry-gauges.mjs").read_bytes()
  else:
   path=b["path"];assert b["url"]==base+path and path in MIMES and (b["contentType"],b["resourceType"])==MIMES[path] and b["cacheControl"]=="no-store, max-age=0"
   expected=b"<!doctype html><title>QA independent origin peer</title>" if path=="/qa-peer.html" else (dist/urlsplit(path).path.lstrip("/")).read_bytes()
   if q["label"]=="poison-first" and path==SOLVER:expected=bytes([expected[0]^1])+expected[1:]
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
freq=Counter(seen);assert sorted(freq)==list(range(1,len(pw_requests)+1)) and all(n in (1,2) for n in freq.values());dup={rid for rid,n in freq.items() if n==2};assert len(dup)==24 and all(pw_requests[rid-1]["page"]=="held-positive" for rid in dup)
server=[x for x in traffic if x["kind"]=="http"]
starts=[{k:v for k,v in x.items() if k!="kind"} for x in traffic if x["kind"]=="http-start"];assert starts==load("server-starts.json") and [x["httpOrdinal"] for x in starts]==list(range(1,len(starts)+1)) and len(starts)==len(server)>0
assert [x["receivedMonotonicNs"] for x in starts]==sorted(x["receivedMonotonicNs"] for x in starts) and [x["completedMonotonicNs"] for x in server]==sorted(x["completedMonotonicNs"] for x in server)
def stream_ok(x):
 return x["status"]==200 and x["headersEnded"] is True and x["flushed"] is True and x["streamComplete"] is True and x["streamError"] is None and type(x["writtenBytes"]) is int and x["writtenBytes"]==x["contentLength"] and x["responseHeaders"]=={"content-type":x["contentType"],"content-length":str(x["contentLength"]),"cache-control":"no-store, max-age=0"} and x["receivedMonotonicNs"]<=x["completedMonotonicNs"] and x["receivedUnixNs"]<=x["completedUnixNs"]
assert len({x["httpOrdinal"] for x in server})==len(starts) and {x["httpOrdinal"] for x in server}==set(range(1,len(starts)+1))
for q in server:
 assert stream_ok(q) and all(q[k]==v for k,v in starts[q["httpOrdinal"]-1].items()) and q["host"]==urlsplit(q["url"]).netloc and q["path"]==q["url"][len(base):] and q["method"]=="GET"
 assert q["path"] in MIMES or q["path"]==FAVICON
 expected=b"<!doctype html><title>QA independent origin peer</title>" if q["path"]=="/qa-peer.html" else (dist/urlsplit(q["path"]).path.lstrip("/")).read_bytes()
 assert q["originalSHA"]==sha(expected)
 if q["fixture"]=="poison-first":expected=bytes([expected[0]^1])+expected[1:]
 else:assert q["fixture"] is None
 assert q["bodySHA"]==sha(expected) and q["contentLength"]==len(expected) and q["contentType"]==(FAVICON_MIME if q["path"]==FAVICON else MIMES[q["path"]][0])
assert [{k:v for k,v in q.items() if k!="kind"} for q in traffic if q["kind"]=="fixture-arm"]==fixture_epochs and [{k:v for k,v in q.items() if k!="kind"} for q in traffic if q["kind"]=="fixture-disarm"]==fixtures_server
assert len(fixtures_server)==len(fixture_epochs)==2
for i,(q,epoch) in enumerate(zip(fixtures_server,fixture_epochs),1):
 assert q["epoch"]==i and all(q[k]==v for k,v in epoch.items()) and q["ordinal"]==i and q["reserved"]==q["completed"] and len(q["reserved"])==1
 matched=[x for x in server if x["fixtureEpoch"]==i];assert len(matched)==1;v=matched[0];assert v["fixtureOrdinal"]==1 and v["fixtureScopeAccepted"] is True and v["httpOrdinal"]==q["reserved"][0] and v["path"]==SOLVER and v["referer"]==base+ENTRY and v["qaCounterpart"] is None and v["fixture"]==("poison-first" if i==1 else None)
 assert q["armedMonotonicNs"]<=v["receivedMonotonicNs"]<=v["completedMonotonicNs"]<=q["disarmedMonotonicNs"]
 if i==2:assert fixtures_server[0]["disarmedMonotonicNs"]<=q["armedMonotonicNs"]
assert all((q["fixtureEpoch"] in (1,2) and q["path"]==SOLVER and q["fixtureOrdinal"]==1 and q["fixtureScopeAccepted"] is True) or q["fixtureEpoch"] is q["fixtureOrdinal"] is q["fixture"] is q["fixtureScopeAccepted"] is None for q in server)
assert sum(x["qaCounterpart"]=="orbit-native-representation" for x in server)<=1 and all(x["qaCounterpart"] in (None,"orbit-native-representation") and x["conditional"]==dict.fromkeys(CONDITIONAL) for x in server)

once=load("pw-native-once.json");assert len(once)==len(body_by_id) and {v["requestId"] for v in once}==set(body_by_id) and all({k:w for k,w in v.items() if k!="orbitRawCounterpart"}==body_by_id[v["requestId"]] for v in once)
cdp_bodies={}
def check_native_cdp_body(pair,pw,label):
 b=pair["nativeBody"];k=(label,pair["cdpRequestId"]);assert b["requestId"]==k[1] and b["pwRequestId"]==pw["requestId"] and type(b["base64Encoded"]) is bool
 original=content(pw["bodyPath"]);native=content(b["bodyPath"]);assert b["bytes"]==len(native) and b["sha256"]==sha(native) and b["expectedBytes"]==pw["expectedBytes"] and b["expectedSHA"]==pw["expectedSHA"]
 if b["representation"]=="exact":assert b["rawCounterpart"] is None and sha(native)==pw["expectedSHA"] and len(native)==pw["expectedBytes"]
 else:
  assert b["representation"]=="pinned-native-BOM-stripped" and pw["path"]==ORBIT and (len(native),sha(native))==ORBIT_STRIPPED and (pw["expectedBytes"],pw["expectedSHA"])==ORBIT_RAW
  cr=b["rawCounterpart"];raw=content(cr["bodyPath"]);assert (len(raw),sha(raw))==ORBIT_RAW and raw[:3]==b"\xef\xbb\xbf" and raw[3:]==native and cr["status"]==200 and cr["url"]==cr["requestedURL"]==base+ORBIT and cr["contentType"]==MIMES[ORBIT][0] and cr["contentLength"]==str(ORBIT_RAW[0]) and cr["cacheControl"]=="no-store, max-age=0" and cr["conditional"]==dict.fromkeys(CONDITIONAL) and cr["location"] is None and cr["contentEncoding"] is None
 low=pair["requestWallTime"]*1e9-1e6;high=pair["responseWallTimeMs"]*1e6+1e6
 fields={k:hdr(pw["requestHeaders"],v) for k,v in (("referer","referer"),("fetchDest","sec-fetch-dest"),("fetchMode","sec-fetch-mode"),("fetchSite","sec-fetch-site"))};assert pair["nativeRequestFields"]==fields
 is_solver=pw["path"]==SOLVER;source_sha=SOLVER_SHA if is_solver else pw["expectedSHA"];variant="poison-first" if is_solver and pw["expectedSHA"]!=SOLVER_SHA else None
 matches=[r for r in server if stream_ok(r) and r["url"]==pair["url"] and r["path"]==pw["path"] and r["host"]==urlsplit(pair["url"]).netloc and all(r[k]==v for k,v in fields.items()) and r["method"]=="GET" and r["status"]==200 and r["qaCounterpart"] is None and r["conditional"]==dict.fromkeys(CONDITIONAL) and r["bodySHA"]==pw["expectedSHA"] and r["originalSHA"]==source_sha and r["fixture"]==variant and r["contentLength"]==pw["expectedBytes"] and r["contentType"]==pw["contentType"] and low<=r["receivedUnixNs"]<=high]
 assert len(matches)==1 and matches[0]==b["serverReceipt"] and (k not in cdp_bodies or cdp_bodies[k]==b);cdp_bodies[k]=b
def check_cdp_transport(events,rows,rid,receipt,blob):
 a,b,c=[x["record"] for x in events];r=b["response"];ts=[v["timestamp"] for v in (a,b,c)];obs=[v["observedNs"] for v in events]
 assert a["requestId"]==b["requestId"]==c["requestId"]==rid and all(type(x) in (int,float) and math.isfinite(x) and x>=0 for x in ts) and ts[0]<=ts[1] and ts[0]<=ts[2] and all(type(x) is int and x>=0 for x in obs) and obs==sorted(obs)
 t=receipt["timing"];assert (t["nativeStart"],t["responseEvent"],t["nativeFinish"],t["observedNs"],t["responseEventAfterFinish"])==(ts[0],ts[1],ts[2],obs,ts[1]>ts[2])
 if blob:assert "timing" not in r and t["nativeResourceTimingAbsent"] and t["kind"]=="native-Script-Blob-timing-absent"
 else:
  assert all(type(v) in (int,float) and math.isfinite(v) and v>=0 for v in (a["wallTime"],r["responseTime"]))
  m=r["timing"];start=m["requestTime"];h0=m["receiveHeadersStart"];h1=m["receiveHeadersEnd"];hs=start+h0/1000;he=start+h1/1000
  assert all(type(x) in (int,float) and math.isfinite(x) and x>=0 for x in (start,h0,h1)) and ts[0]<=start<=hs<=he<=ts[2] and he<=ts[1] and t["kind"]=="actual-native-HTTP-ResourceTiming" and (t["requestTime"],t["receiveHeadersStartMs"],t["receiveHeadersEndMs"],t["headerStart"],t["headerEnd"])==(start,h0,h1,hs,he)
 req=[x for x in rows if x["event"]=="Network.requestWillBeSentExtraInfo" and x["record"].get("requestId")==rid];res=[x for x in rows if x["event"]=="Network.responseReceivedExtraInfo" and x["record"].get("requestId")==rid];flag=b["hasExtraInfo"]
 assert type(flag) is bool and len(req)==len(res)==int(flag) and (blob or flag)
 assert receipt["extras"]==dict(hasExtraInfo=flag,requestExtraEvent=req[0]["sequence"] if req else None,responseExtraEvent=res[0]["sequence"] if res else None)
 if flag:
  for mapping,keys in ((req[0]["record"]["headers"],CONDITIONAL),(res[0]["record"]["headers"],(*headers,"content-range")),(r["headers"],(*headers,"content-range"))):assert all(sum(n.lower()==k for n in mapping)<=1 for k in keys)
  assert hdr(res[0]["record"]["headers"],"content-range") is None and hdr(r["headers"],"content-range") is None
  assert res[0]["record"]["statusCode"]==r["status"] and all(hdr(req[0]["record"]["headers"],k) is None for k in CONDITIONAL) and [hdr(res[0]["record"]["headers"],k) for k in headers]==[hdr(r["headers"],k) for k in headers]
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
 z=load(item["name"]);pw=load(z["pwReceipt"]);assert item["complete"] and z["complete"] and item["completedMonotonicNs"]==z["completedMonotonicNs"]<=pw["completedMonotonicNs"] and all(v["nativeBody"]["serverReceipt"]["completedMonotonicNs"]<=z["completedMonotonicNs"] and max(v["timing"]["observedNs"])<=z["completedMonotonicNs"] for v in z["pairs"]) and (not z["autoIcon"] or z["autoIcon"]["serverReceipt"]["completedMonotonicNs"]<=z["completedMonotonicNs"]) and pw["cdpReceipt"]==item["name"] and item["label"]==pw["label"]==z["label"]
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
  assert exact_icon_request_headers(req["headers"],x,anchor["url"])
  assert a["type"]=="Other" and a["initiator"]["type"]=="other" and a["documentURL"]==anchor["url"] and exact_icon_gesture(a,icon) and a.get("redirectResponse") is None and req["method"]=="GET" and hdr(req["headers"],"referer")==hdr(x,"referer")==anchor["url"] and [hdr(x,k) for k in ("sec-fetch-dest","sec-fetch-mode","sec-fetch-site")]==["image","no-cors","same-origin"] and all(hdr(h,k) is None for h in (req["headers"],x) for k in CONDITIONAL)
  assert b["frameId"]==anchor["frameId"] and b["loaderId"]==anchor["loaderId"] and b["type"]=="Other" and r["status"]==y["statusCode"]==200 and r["url"]==base+FAVICON and not any(r.get(k,False) for k in ("fromDiskCache","fromServiceWorker","fromPrefetchCache")) and f.get("encodedBodyLength") in (None,FAVICON_BYTES)
  expected_headers=[FAVICON_MIME,str(FAVICON_BYTES),None,"no-store, max-age=0",None];assert [hdr(r["headers"],k) for k in headers]==[hdr(y["headers"],k) for k in headers]==expected_headers
  exact=dict(url=base+FAVICON,cdpRequestId=rid,frameId=anchor["frameId"],loaderId=anchor["loaderId"],documentURL=anchor["url"],events=[x["sequence"] for x in ev],requestExtraEvent=ex[0]["sequence"],responseExtraEvent=exr[0]["sequence"],requestWallTime=a["wallTime"],responseWallTimeMs=r["responseTime"],type="Other",initiator="other",hasUserGesture=a["hasUserGesture"],responseHeaders=r["headers"],scope="actual browser automatic CDP-only favicon; no Playwright request attributed")
  check_cdp_transport(ev,rows,rid,icon,False);assert all(icon[k]==v for k,v in exact.items()) and icon["bytes"]==FAVICON_BYTES and icon["sha256"]==FAVICON_SHA and isinstance(icon["base64Encoded"],bool) and content(icon["bodyPath"])==(dist/FAVICON.lstrip("/")).read_bytes() and sha(content(icon["bodyPath"]))==FAVICON_SHA
  srv=icon["serverReceipt"];lower=a["wallTime"]*1e9-1e6;upper=r["responseTime"]*1e6+1e6
  matches=[v for v in server if stream_ok(v) and v["url"]==base+FAVICON and v["path"]==FAVICON and v["host"]==urlsplit(base).netloc and v["method"]=="GET" and v["status"]==200 and v["referer"]==anchor["url"] and (v["fetchDest"],v["fetchMode"],v["fetchSite"])==("image","no-cors","same-origin") and v["qaCounterpart"] is None and v["conditional"]==dict.fromkeys(CONDITIONAL) and v["contentLength"]==2630 and v["bodySHA"]==FAVICON_SHA and v["contentType"]==FAVICON_MIME and lower<=v["receivedUnixNs"]<=upper]
  assert len(matches)==1 and matches[0]==srv
  key=(z["label"],rid)
  if key in icons:assert icons[key]==icon
  else:assert srv["httpOrdinal"] not in {v["serverReceipt"]["httpOrdinal"] for v in icons.values()};icons[key]=icon
  sources=[v for v in sources if v["record"]["requestId"]!=rid]
 expected={b["url"]:b for b in pw["bodies"] if not b["path"].startswith("blob:")}
 assert len(sources)==len(expected)==len(z["pairs"]) and {v["record"]["request"]["url"] for v in sources}==set(expected)
 for a in sources:
  cdp_request=a["record"];u=cdp_request["request"]["url"];v=expected[u];rid=cdp_request["requestId"]
  events=[q for q in rows if q["record"].get("requestId")==rid and q["event"] in ("Network.requestWillBeSent","Network.responseReceived","Network.loadingFinished","Network.loadingFailed","Network.requestServedFromCache")]
  assert [q["event"] for q in events]==["Network.requestWillBeSent","Network.responseReceived","Network.loadingFinished"] and events[0]==a
  rr=events[1]["record"];r=rr["response"];req=cdp_request["request"]
  assert cdp_request["documentURL"]==anchor["url"] and cdp_request.get("redirectResponse") is None and req["method"]==v["method"]=="GET" and cdp_request["type"].lower()==rr["type"].lower()==v["resourceType"] and rr["loaderId"]==anchor["loaderId"] and rr["frameId"]==anchor["frameId"] and r["url"]==u and r["status"]==v["status"]==200
  assert not any(r.get(k,False) for k in ("fromDiskCache","fromServiceWorker","fromPrefetchCache")) and all(hdr(req.get("headers",{}),k) is None for k in CONDITIONAL)
  observed=[hdr(r["headers"],k) for k in headers];assert observed==[v["responseHeaders"].get(k) for k in headers]
  candidate=[x for x in z["pairs"] if x["pwRequestId"]==v["requestId"]];assert len(candidate)==1
  rq=[q for q in rows if q["event"]=="Network.requestWillBeSentExtraInfo" and q["record"].get("requestId")==rid];assert len(rq)==1 and all(sum(n.lower()==k for n in rq[0]["record"]["headers"])<=1 for k in ("referer","sec-fetch-dest","sec-fetch-mode","sec-fetch-site"));fields={k:hdr(rq[0]["record"]["headers"],v0) for k,v0 in (("referer","referer"),("fetchDest","sec-fetch-dest"),("fetchMode","sec-fetch-mode"),("fetchSite","sec-fetch-site"))};assert fields=={k:hdr(v["requestHeaders"],v0) for k,v0 in (("referer","referer"),("fetchDest","sec-fetch-dest"),("fetchMode","sec-fetch-mode"),("fetchSite","sec-fetch-site"))}
  exact=dict(nativeRequestFields=fields,requestWallTime=cdp_request["wallTime"],responseWallTimeMs=r["responseTime"],url=u,type=cdp_request["type"],method="GET",status=200,headers=observed,cdpRequestId=rid,pwRequestId=v["requestId"],frameId=anchor["frameId"],loaderId=anchor["loaderId"],documentURL=anchor["url"],initiator=cdp_request.get("initiator"),events=[x["sequence"] for x in events]);assert all(candidate[0][k]==w for k,w in exact.items());check_cdp_transport(events,rows,rid,candidate[0],False);check_native_cdp_body(candidate[0],v,z["label"])
  paired.add(v["requestId"])
  if u==base+SOLVER:
   s=z["solver"];assert s["requestId"]==rid and s["pwRequestId"]==v["requestId"] and s["initiator"]==cdp_request.get("initiator") and s["body"]==candidate[0]["nativeBody"]
   stack=s["initiator"].get("stack") if isinstance(s["initiator"],dict) else None;found=[]
   while isinstance(stack,dict):
    found.extend(f for f in stack.get("callFrames",[]) if f.get("url")==base+"/equipment-prototypes/10-06/current/session.mjs" and f.get("functionName")=="verified");stack=stack.get("parent")
   assert found and s["verifiedInitiatorFrame"]==found[0]
   assert s["body"]["expectedSHA"]==v["expectedSHA"];solver_docs.add((z["label"],anchor["frameId"],anchor["loaderId"]))
 if base+SOLVER not in expected:assert z["solver"] is None
 blobs_pw=[v for v in pw["bodies"] if v["path"].startswith("blob:")];assert len(blobs_pw)==int(pw["wantBlob"])
 if not blobs_pw:assert z["module"] is None;continue
 v=blobs_pw[0];m=z["module"];url=v["url"];assert m["url"]==url and m["pwRequestId"]==v["requestId"] and m["frameId"]==anchor["frameId"] and m["loaderId"]==anchor["loaderId"] and m["documentURL"]==anchor["url"] and m["sourceBytes"]==1877 and m["sourceSHA"]==SOLVER_SHA and content(m["sourcePath"])==content(v["bodyPath"])==(dist/SOLVER.lstrip("/")).read_bytes()
 parsed=[x for x in rows if x["event"]=="Debugger.scriptParsed" and x["record"].get("url")==url];assert len(parsed)==1 and parsed[0]["sequence"]==m["scriptEvent"] and parsed[0]["record"]["isModule"] is True and parsed[0]["record"]["scriptId"]==m["scriptId"] and parsed[0]["record"]["executionContextId"]==m["executionContextId"]
 module_nav=[x for x in rows if x["event"]=="Page.frameNavigated" and x["record"]["frame"].get("id")==anchor["frameId"] and x["sequence"]<m["scriptEvent"]]
 assert module_nav and module_nav[-1]["sequence"]==m["navigationEvent"] and module_nav[-1]["record"]["frame"]["loaderId"]==anchor["loaderId"] and module_nav[-1]["record"]["frame"]["url"]==anchor["url"]
 ctx=[x for x in rows if x["event"]=="Runtime.executionContextCreated" and x["record"]["context"]["id"]==m["executionContextId"] and m["navigationEvent"]<x["sequence"]<m["scriptEvent"]]
 assert len(ctx)==1 and ctx[0]["sequence"]==m["contextEvent"];cc=ctx[0]["record"]["context"];uid=cc["uniqueId"];assert isinstance(uid,str) and uid and uid==m["executionContextUniqueId"] and cc["origin"]==base==m["contextOrigin"] and cc["auxData"]["isDefault"] is True and cc["auxData"]["frameId"]==anchor["frameId"]
 for x in rows:
  if not m["contextEvent"]<x["sequence"]<m["scriptEvent"]:continue
  k=x["event"];v=x["record"];assert k!="Runtime.executionContextsCleared" and not(k=="Runtime.executionContextDestroyed" and (v.get("executionContextId")==cc["id"] or v.get("executionContextUniqueId")==uid)) and not(k=="Page.frameNavigated" and v["frame"].get("id")==anchor["frameId"])
 expected_parsed.append((z["label"],url,m["scriptId"],m["executionContextId"],m["scriptEvent"]))
 requests_cdp=[x for x in rows if x["event"]=="Network.requestWillBeSent" and x["record"]["request"]["url"]==url];responses_cdp=[x for x in rows if x["event"]=="Network.responseReceived" and x["record"]["response"]["url"]==url]
 if requests_cdp or responses_cdp:
  assert m["networkObserved"] and m["network"] and len(requests_cdp)==len(responses_cdp)==1;start=requests_cdp[0]["record"];response=responses_cdp[0]["record"];rid=start["requestId"];ev=[x for x in rows if x["record"].get("requestId")==rid and x["event"] in ("Network.requestWillBeSent","Network.responseReceived","Network.loadingFinished","Network.loadingFailed","Network.requestServedFromCache")]
  assert [x["event"] for x in ev]==["Network.requestWillBeSent","Network.responseReceived","Network.loadingFinished"] and response["requestId"]==rid and start["request"]["method"]=="GET" and start["type"].lower()==response["type"].lower()=="script" and response["response"]["url"]==url and response["response"]["status"]==200 and all(q.get("frameId") in (None,"",anchor["frameId"]) and q.get("loaderId") in (None,"",anchor["loaderId"]) for q in (start,response)) and start.get("documentURL") in (None,"",anchor["url"]) and hdr(response["response"]["headers"],"content-type")=="text/javascript" and hdr(response["response"]["headers"],"content-length") in (None,"1877") and all(hdr(response["response"]["headers"],k) is None for k in ("content-encoding","location")) and not any(response["response"].get(k,False) for k in ("fromDiskCache","fromServiceWorker","fromPrefetchCache"))
  assert all(m["network"][kk]==vv for kk,vv in dict(cdpRequestId=rid,events=[x["sequence"] for x in ev],requestFrameId=start.get("frameId"),requestLoaderId=start.get("loaderId"),requestDocumentURL=start.get("documentURL"),responseFrameId=response.get("frameId"),responseLoaderId=response.get("loaderId"),status=200,responseHeaders=response["response"]["headers"]).items());check_cdp_transport(ev,rows,rid,m["network"],True);nb=m["nativeNetworkBody"];assert content(nb["path"])==content(m["sourcePath"]) and nb["bytes"]==1877 and nb["sha256"]==SOLVER_SHA;expected_script_network.extend([(z["label"],url,"Network.requestWillBeSent",rid,ev[0]["sequence"]),(z["label"],url,"Network.responseReceived",rid,ev[1]["sequence"])])
 else:
  assert m["networkObserved"] is False and m["network"] is None and m["nativeNetworkBody"] is None;absent_modules.add(url)
 modules.add(url)
actual_icon_starts={(x["page"],x["record"]["requestId"]) for x in cdp if x["event"]=="Network.requestWillBeSent" and x["record"]["request"]["url"]==base+FAVICON};actual_icon_responses={(x["page"],x["record"]["requestId"]) for x in cdp if x["event"]=="Network.responseReceived" and x["record"]["response"]["url"]==base+FAVICON}
assert actual_icon_starts==actual_icon_responses==set(icons) and {x["httpOrdinal"] for x in server if x["url"]==base+FAVICON}=={x["serverReceipt"]["httpOrdinal"] for x in icons.values()} and len(icons)==summary["autoFaviconReceipts"]
assert load("cdp-auto-icons.json")==[dict(page=k[0],**v) for k,v in icons.items()]
assert paired=={b["requestId"] for b in pw_requests if not b["url"].startswith("blob:")} and len(solver_docs)==len(solvers) and len(modules)==20
blobs=load("blob-pages.json");doc_ids=set();urls=set()
for q in blobs:
 assert q["url"]==base+ENTRY and len(q["module"])<=1 and q["fetches"]==len(q["source"])
 keys=[k for k in solvers if k[0]==q["page"] and k[2]==q["ordinal"]]
 if q["page"] in ("denied-read","denied-accessor"):assert q["fetches"]==0 and not keys and not q["module"];continue
 assert q["fetches"]==1 and len(keys)==1 and source_headers(q["source"][0]);k=keys[0];doc_ids.add(k);src=solvers[k];h=q["source"][0]
 assert src["url"]==h["url"] and src["status"]==h["status"] and src["contentType"]==h["contentType"] and src["contentLength"]==h["contentLength"] and src["cacheControl"]==h["cache"] and src["contentEncoding"]==h["contentEncoding"] and src["location"]==h["location"]
 assert set(x["url"] for x in q["all"])==set(q["revokes"])
 for x in q["module"]:
  assert x["bytes"]==1877 and x["sha256"]==SOLVER_SHA and x["url"] in q["revokes"] and x["url"] in blobbody and blobbody[x["url"]][0]==k;urls.add(x["url"])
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
# Independently reconstruct complete global CDP native ordinary/Script/automatic icon lifecycle union.
native_list=load("cdp-http-bodies.json");actual_bodies={(x["page"],x["requestId"]):{k:v for k,v in x.items() if k!="page"} for x in native_list};assert len(native_list)==len(actual_bodies) and actual_bodies==cdp_bodies
expected_http=set(cdp_bodies);expected_icon=set(icons);expected_blob={(q[0],q[3]) for q in expected_script_network}
for event in ("Network.requestWillBeSent","Network.responseReceived","Network.loadingFinished"):
 records=[(x["page"],x["record"]["requestId"]) for x in cdp if x["event"]==event];assert len(records)==len(set(records)) and set(records)==expected_http|expected_icon|expected_blob
for event in ("Network.requestWillBeSentExtraInfo","Network.responseReceivedExtraInfo"):
 records=[(x["page"],x["record"]["requestId"]) for x in cdp if x["event"]==event];assert len(records)==len(set(records)) and expected_http|expected_icon<=set(records)<=expected_http|expected_icon|expected_blob
assert not [x for x in cdp if x["event"] in ("Network.loadingFailed","Network.requestServedFromCache")]
claimed={x["serverReceipt"]["httpOrdinal"] for x in cdp_bodies.values()}|{x["serverReceipt"]["httpOrdinal"] for x in icons.values()};assert len(claimed)==len(expected_http)+len(expected_icon)
ex=[x for x in server if x["httpOrdinal"] not in claimed];assert len(ex)<=1 and all(x["url"]==base+ORBIT and x["qaCounterpart"]=="orbit-native-representation" and x["bodySHA"]==ORBIT_RAW[1] and x["contentLength"]==ORBIT_RAW[0] for x in ex)
assert load("server-http.json")==server
assert load("native-final-roster.json")==dict(http=[list(x) for x in sorted(expected_http)],icons=[list(x) for x in sorted(expected_icon)],blobNetwork=[list(x) for x in sorted(expected_blob)],serverClaimed=sorted(claimed),serverExactOrbitCounterparts=ex,pwIDs=sorted(body_by_id),complete=True)
# Source raw exact transport multiset: every stream matches one native
# ordinary/automatic icon pair or the sole direct exact Orbit counterpart.
assert len(ex)==int(orbit_count>0 or any(x["representation"]=="pinned-native-BOM-stripped" for x in cdp_bodies.values()))
if ex:
 counterpart=[v["rawCounterpart"] for v in cdp_bodies.values() if v["rawCounterpart"] is not None]+[v["orbitRawCounterpart"] for v in once if "orbitRawCounterpart" in v]
 assert counterpart and all(v["serverReceipt"]==ex[0] and stream_ok(v["serverReceipt"]) for v in counterpart)
# Native document/request/commit/PW+CDP named reciprocal set.
navkeys=lambda v:(v["page"],v["frameId"],v["documentOrdinal"],v["documentURL"])
docmap={(v["page"],v["frameId"],v["ordinal"],v["url"]):v for v in docs};assert len(docmap)==len(docs)==51
navreqs=[v for v in pw_requests if v["navigationRequest"]];navmap={navkeys(v):v for v in navreqs};assert len(navmap)==len(navreqs) and set(navmap)==set(docmap)=={navkeys(v) for v in pw_requests} and all(v["resourceType"]=="document" and v["url"]==v["documentURL"] for v in navreqs)
commits=[]
for k,d in docmap.items():
 r=navmap[k];assert r["requestId"]==d["navigationRequestId"] and d["requestedMonotonicNs"]==ids[r["requestId"]][0]["monotonicNs"] and len(d["commits"])==1
 c=d["commits"][0];assert (c["page"],c["frameId"],c["currentOrdinal"],c["currentURL"])==k and c["frameURL"]==k[3] and c["parentFrameId"]==d["parentFrameId"] and c["sameActualPage"] and c["attached"] and c["observedNs"]>=d["requestedMonotonicNs"] and c["previousCommittedOrdinal"]==d["previousCommittedOrdinal"] and nav.count(c)==1
 previous=next((v for p,v in docmap.items() if p[:2]==k[:2] and p[2]==k[2]-1),None)
 if k[2]==1:assert previous is None and d["previousCommittedOrdinal"] is d["previousCommittedURL"] is None
 else:assert previous is not None and d["previousCommittedOrdinal"]==previous["ordinal"] and d["previousCommittedURL"]==previous["url"] and previous["commits"][0]["observedNs"]<=d["requestedMonotonicNs"]
 commits.append(c)
blanks=[v for v in nav if v not in commits];assert len(blanks)+len(commits)==len(nav) and len({(v["page"],v["frameId"]) for v in blanks})==len(blanks)
for b in blanks:
 d=[v for k,v in docmap.items() if k[:2]==(b["page"],b["frameId"]) and k[2]==1];assert len(d)==1 and b["frameURL"] in ("","about:blank") and b["previousCommittedOrdinal"] is None and b["sameActualPage"] and b["attached"] and b["observedNs"]<=d[0]["commits"][0]["observedNs"] and (b["currentOrdinal"],b["currentURL"]) in ((None,None),(1,d[0]["url"]))
byreceipt={x["name"]:load(x["name"]) for x in native};docs_receipts=defaultdict(list)
for n,q in byreceipt.items():
 k=tuple(q["documentKey"]);assert k in docmap and q["completedMonotonicNs"]>=docmap[k]["commits"][0]["observedNs"];docs_receipts[k].append(q)
assert set(docs_receipts)==set(docmap)
for k,rows in docs_receipts.items():
 actual={v["requestId"] for v in pw_requests if navkeys(v)==k}
 if len(rows)==1:assert set(rows[0]["requestIds"])==actual
 else:
  assert k[0]=="held-positive" and len(rows)==2
  pre,post=sorted(rows,key=lambda v:v["completedMonotonicNs"]);assert (pre["gate"],post["gate"])==("same-native-body-before-release","same-native-body-complete") and pre["wantBlob"] is False and post["wantBlob"] is True and len(pre["requestIds"])==24 and len(post["requestIds"])==25 and set(pre["requestIds"])<set(post["requestIds"])==actual
  added=set(post["requestIds"])-set(pre["requestIds"]);assert len(added)==1;req=pw_requests[next(iter(added))-1];assert req["resourceType"]=="script" and req["url"].startswith("blob:")
assert load("native-document-roster.json")==dict(keys=[list(k) for k in sorted(docmap)],blankNavigationReceipts=blanks,navigationRequestIds=sorted(v["requestId"] for v in navreqs),documentCount=len(docmap),complete=True)
# Host action receipts independently anchor to exact same actual current
# frame+loader source proof. An action never retroactively claims a proof.
def verify_action_binding(b,t):
 q=byreceipt[b["receipt"]];c=load(b["cdpReceipt"]);k=tuple(b["documentKey"]);d=docmap[k];p=b["actualPW"];anchor=c["anchor"]
 assert q["documentKey"]==b["documentKey"] and q["cdpReceipt"]==b["cdpReceipt"] and q["requestIds"]==b["pwRequestIds"] and q["completedMonotonicNs"]==b["receiptCompletedMonotonicNs"] and c["completedMonotonicNs"]==b["cdpCompletedMonotonicNs"]<=q["completedMonotonicNs"]<=t
 assert [v["cdpRequestId"] for v in c["pairs"]]==b["cdpRequestIds"] and anchor==b["cdpAnchor"] and p["key"]==b["documentKey"] and p["main"]==anchor["main"] and p["frameURL"]==anchor["url"]==k[3] and p["sameActualPage"] is p["attached"] is True
 match=[v for v in frames(b["frameTree"]["frameTree"]) if (v["id"],v["loaderId"],v["url"])==(anchor["frameId"],anchor["loaderId"],anchor["url"])];assert len(match)==1
 assert d["commits"][0]["observedNs"]<=t and not any(other[:2]==k[:2] and other[2]>k[2] and row["commits"][0]["observedNs"]<=t for other,row in docmap.items())
 # Native actual source phases and complete stream/Script parse before proof.
 rr=[ids[rid] for rid in q["requestIds"]];assert all(v[-1]["monotonicNs"]<=q["completedMonotonicNs"] for v in rr)
 cp=c["completedMonotonicNs"];seqs=[i for v in c["pairs"] for i in v["events"]+[v["extras"]["requestExtraEvent"],v["extras"]["responseExtraEvent"]]]
 if c["autoIcon"]:v=c["autoIcon"];seqs+=v["events"]+[v["extras"]["requestExtraEvent"],v["extras"]["responseExtraEvent"]]
 if c["module"]:
  m=c["module"];seqs.extend([m["scriptEvent"],m["contextEvent"],m["navigationEvent"]])
  if m["networkObserved"]:seqs+=m["network"]["events"]+[v for v in m["network"]["extras"].values() if type(v) is int]
 assert all(cdp[i-1]["observedNs"]<=cp for i in seqs if i is not None)
 return k
def exact_host_ns(v):
 if isinstance(v,list):return all(exact_host_ns(x) for x in v)
 if isinstance(v,dict):
  return all(type(x) is int and x>=0 if k.endswith("Ns") else exact_host_ns(x) for k,x in v.items())
 return True
actions=load("native-preactions.json")
assert all(exact_host_ns(v) for v in (actions,lifecycle,cdp,server,starts,fixtures_server,fixture_epochs,docs,nav,native,crecs))

expected=[("desktop","native-reload"),("desktop","competing-reader-navigate"),("desktop","peer-navigate:shared-peer"),("desktop","peer-set:shared-peer"),("desktop","held-release:original-shared"),("gl","peer-navigate:gl-peer"),("gl","peer-clear:gl-peer"),("stale-consent","peer-navigate:stale-consent-peer"),("stale-consent","peer-set:stale-consent-peer"),("stale-consent","held-release:stale-consent"),("stale-getter","peer-navigate:stale-getter-peer"),("stale-getter","peer-set:stale-getter-peer"),("stale-getter","retire:live-getter"),("area-identities","peer-navigate:area-identities-peer"),("area-identities","native-iframe-peer-insert"),("area-identities","peer-session-area"),("area-identities","peer-set:area-identities-peer"),("stale-file","peer-navigate:stale-file-peer"),("stale-file","peer-set:stale-file-peer"),("stale-file","held-release:file"),("corrupt-seed","peer-seed-malformed"),("held-positive","held-release:source"),("early-no-notify","peer-navigate:early-no-notify-peer"),("early-no-notify","peer-set:early-no-notify-peer"),("early-no-notify","held-release:source"),("early-no-notify","peer-set:early-no-notify-peer")]
for gate in ("source","font"):
 for kind,first in (("B-A","set"),("clear-A","clear"),("remove-A","remove")):
  label="early-"+gate+"-"+kind;peerlabel=label+"-peer";expected.extend([(label,"peer-navigate:"+peerlabel),(label,"peer-"+first+":"+peerlabel),(label,"peer-set:"+peerlabel),(label,"held-release:"+gate)])
for gate in ("source","font","lock","file"):expected.extend([("pagehide-"+gate,"peer-navigate:departure-peer-"+gate),("pagehide-"+gate,"native-pagehide:"+gate)])
assert len(actions)==len(expected)==58 and [x["id"] for x in actions]==list(range(1,59)) and [(x["subject"]["documentKey"][0],x["kind"]) for x in actions]==expected
last=0;mutations=defaultdict(int);nominal=codes(content("fixture-nominal.json").decode());parked=codes(content("fixture-closed.json").decode());vc=codes(content("fixture-shifted.json").decode())
for q in actions:
 assert q["complete"] is True and last<=q["preparedMonotonicNs"]<=q["issueMonotonicNs"]<=q["driverReturnedMonotonicNs"]<=q["readbackMonotonicNs"];subject=verify_action_binding(q["subject"],q["issueMonotonicNs"]);kind=q["kind"];label=subject[0]
 for field in ("sourceBefore","sourceAfter","actorBefore","actorAfter"):
  assert q[field] is None or all(type(i) is int and 0<=i<=65535 for i in q[field])
 if q["actor"]:
  actor=verify_action_binding(q["actor"],q["issueMonotonicNs"]);assert list(actor) in q["actorAfterKeys"]
 else:assert q["actorBefore"] is q["actorAfter"] is q["actorAfterKeys"] is None
 if kind.startswith(("peer-set:","peer-clear:","peer-remove:")):
  assert q["actor"] and q["sourceBefore"]==q["actorBefore"] and q["sourceAfter"]==q["actorAfter"]
  mutations[label]+=1;count=mutations[label]
  if kind.startswith(("peer-clear:","peer-remove:")):assert q["sourceBefore"]==nominal and q["sourceAfter"] is None
  elif label in ("stale-consent","stale-file"):assert count==1 and q["sourceAfter"]==vc and q["sourceBefore"]==parked
  elif label.startswith("early-") and count==2:assert q["sourceAfter"]==nominal
  elif label in ("desktop","stale-getter","area-identities","early-no-notify") or label.endswith("-B-A"):assert count==1 and q["sourceBefore"]==nominal and q["sourceAfter"]==parked
  else:raise AssertionError(("unexpected peer mutation raw",q))
 elif kind=="peer-seed-malformed":assert label=="corrupt-seed" and q["sourceBefore"] is None and q["sourceAfter"]==[98,97,100,0xd800,0,0xdc00,0xffff]
 else:assert q["sourceBefore"]==q["sourceAfter"]
 if kind=="peer-session-area":assert q["actor"] and q["actor"]["actualPW"]["main"] is False and q["actorBefore"]==q["actorAfter"]==q["sourceBefore"]==q["sourceAfter"]
 if kind.startswith("peer-navigate:") or kind in ("competing-reader-navigate","native-iframe-peer-insert"):
  returned=verify_action_binding(q["peerReturned"],q["peerReturnedMonotonicNs"]);assert q["peerReturnedRaw"]==q["sourceAfter"] and q["driverReturnedMonotonicNs"]<=q["peerReturnedMonotonicNs"] and docmap[returned]["requestedMonotonicNs"]>=q["issueMonotonicNs"]
  if kind.startswith("peer-navigate:"):assert returned[0]==kind.split(":",1)[1] and returned[3]==base+"/qa-peer.html"
  if kind=="competing-reader-navigate":assert returned[0]=="reader" and returned[3]==base+ENTRY
  if kind=="native-iframe-peer-insert":assert returned[0]=="area-identities" and returned[1]!=subject[1] and not q["peerReturned"]["actualPW"]["main"]
 if kind.startswith("native-pagehide:") or kind=="native-reload":
  newkey=verify_action_binding(q["postNavigation"],q["postNavigationMonotonicNs"]);assert q["navigated"] and newkey[:2]==subject[:2] and newkey[2]==subject[2]+1 and docmap[newkey]["requestedMonotonicNs"]>=q["issueMonotonicNs"] and docmap[newkey]["commits"][0]["observedNs"]<=q["driverReturnedMonotonicNs"] and q["driverReturnedMonotonicNs"]<=q["postNavigationMonotonicNs"] and list(newkey) in q["subjectAfterKeys"]
  if kind.startswith("native-pagehide:"):
   case=next(v for v in departures if v["gate"]==kind.split(":",1)[1]);assert case["preNetwork"]==q["subject"]["receipt"] and case["peerNetwork"]==q["actor"]["receipt"] and case["postNetwork"]==q["postNavigation"]["receipt"] and newkey[3]==base+"/qa-peer.html"
  else:assert newkey[3]==base+ENTRY
 else:assert not q["navigated"] and list(subject) in q["subjectAfterKeys"]
 if kind.startswith("held-release:"):
  gate=kind.split(":",1)[1];proof=byreceipt[q["subject"]["receipt"]]
  if gate=="source":assert proof["wantBlob"] is False
  if gate=="font":assert proof["wantBlob"] is True
 last=max(q["readbackMonotonicNs"],q.get("peerReturnedMonotonicNs",0),q.get("postNavigationMonotonicNs",0))
# Actual generated untrusted DOM event vs real native trusted sequence on
# instrument. Preserve same source, authority, capture and active document ID.
g=load("native-pointer-guard.json");idle,active,positive=g["idle"],g["active"],g["positive"];assert g["complete"] and g["errorsBefore"]==g["errorsAfter"]==0 and len(g["leaseBefore"])==1 and g["leaseBefore"]==g["leaseAfter"] and g["leaseBefore"][0]["mode"]=="exclusive" and g["leaseBefore"][0]["name"]=="bts.instrument.10-06.current.v1"
assert idle["before"]==idle["after"] and idle["before"]["hasCapture"] is False and idle["before"]["id"]==123 and not idle["bubble"] and not idle["unrelated"] and [x["type"] for x in idle["rows"]]==["pointerdown","pointermove","pointerup","pointercancel"] and all(x["trusted"] is False and x["id"]==123 and x["target"]=="instrument" and x["current"]=="document" for x in idle["rows"])
native_down=active["nativeDown"];pid=native_down["pointerId"];assert native_down["trusted"] and native_down["primary"] and native_down["target"]=="instrument" and native_down["kind"]=="pointerdown" and native_down["button"]==0 and native_down["buttons"]==1 and native_down["pointerType"]=="mouse"
assert active["before"]==active["after"] and active["before"]["hasCapture"] is True and active["before"]["id"]==pid and active["before"]["raw"]==idle["before"]["raw"]==positive["rawBefore"] and not active["bubble"]
assert [x["type"] for x in active["rows"]]==["pointerdown","pointermove","pointerup","pointercancel","pointermove","pointerup"] and [x["target"] for x in active["rows"]]==["instrument"]*4+["document"]*2 and all(x["trusted"] is False and x["id"]==pid and x["current"]=="document" for x in active["rows"]) and active["unrelated"]==active["rows"][-2:]
assert positive["captureReleased"] and positive["writesAfter"]==positive["writesBefore"]+1 and positive["bodyBefore"]==positive["bodyAfter"] and positive["pointer"][0]==native_down and positive["pointer"][1]["kind"]=="pointerup" and positive["pointer"][1]["trusted"] and positive["pointer"][1]["pointerId"]==pid
matched=[q for q in pointers if q["actual"]==positive["pointer"]];assert len(matched)==1 and matched[0]["rawBefore"]==positive["rawBefore"] and matched[0]["rawAfter"]==positive["rawAfter"] and matched[0]["operation"]=={"type":"cover","p":None} and matched[0]["before"]==positive["bodyBefore"] and matched[0]["after"]==positive["bodyAfter"]
past=json.loads(positive["rawBefore"]);now=json.loads(positive["rawAfter"]);assert now["journal"]==past["journal"]+[dict(seq=past["state"]["revision"]+1,type="cover",p=None)] and past["state"]["settings"]["coverOpen"] is False and now["state"]["settings"]["coverOpen"] is True
print(json.dumps({"independentActualEvidence":True,"nativeHTTP":len(expected_http),"nativeBlobModules":len(modules),"nativeAutomaticIcons":len(icons),"actualCanonicalRows":len(raws),"actualNativeDocuments":len(docmap),"actualHostPreactions":len(actions),"qualifiedMeasurements":0,"scope":"standalone inert mathematical teaching only"}))
