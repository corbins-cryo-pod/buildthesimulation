"""Independent read-only verifier for actual Open Ephys actual native evidence. No acceptance from anticipated data."""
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
def independent_texture_correspondence(image,vertices,rect,bitmap):
 # The original node is one affine planar quad. Use its actual projected
 # vertices and UVs, not image-derived alignment. Measure coarse luminance
 # structure/edge correlation, not exact shaded color or pixel equality.
 from PIL import ImageStat
 assert len(vertices)==4 and len(rect)==4 and all(type(v) in (int,float) and math.isfinite(v) for v in rect)
 x,y,w,h=rect;assert image.size==(w,h) and bitmap.size==(800,516)
 pix=[[v["pixel"][0]-x,v["pixel"][1]-y] for v in vertices];uv=[v["uv"] for v in vertices]
 assert all(len(v)==2 and all(type(z) in (int,float) and math.isfinite(z) for z in v) for v in pix+uv)
 a,b,c,d=pix;assert math.dist(d,[b[i]+c[i]-a[i] for i in (0,1)])<1e-7
 assert [v["pixel"][2] for v in vertices]==[vertices[0]["pixel"][2]]*4 or max(v["pixel"][2] for v in vertices)-min(v["pixel"][2] for v in vertices)<1e-12
 assert uv==[[0,1],[1,1],[0,0],[1,0]]
 assert abs(uv[3][0]-uv[1][0]-uv[2][0]+uv[0][0])<1e-12 and abs(uv[3][1]-uv[1][1]-uv[2][1]+uv[0][1])<1e-12
 # Fixed front-on original projection; the inward rounded crop has no background.
 assert abs(a[1]-b[1])<1e-7 and abs(c[1]-d[1])<1e-7 and abs(a[0]-c[0])<1e-7 and abs(b[0]-d[0])<1e-7 and b[0]>a[0] and c[1]>a[1]
 cp=[math.ceil(min(q[0] for q in pix)),math.ceil(min(q[1] for q in pix)),math.floor(max(q[0] for q in pix)),math.floor(max(q[1] for q in pix))]
 assert 0<=cp[0]<cp[2]<=w and 0<=cp[1]<cp[3]<=h
 crop=image.crop(cp);a,b,c,d=[[round(z,6) for z in q] for q in (a,b,c,d)];dx=b[0]-a[0];dy=c[1]-a[1]
 # Source bitmap top-to-bottom native unpack (actual flipY false); original
 # v=1 at geometric top is retained, not silently mirrored to match.
 proj=bitmap.convert("RGB").transform(crop.size,Image.Transform.AFFINE,(800/dx,0,800*(cp[0]-a[0])/dx,0,-516/dy,516*(1-(cp[1]-a[1])/dy)),resample=Image.Resampling.BILINEAR)
 W,H=32,20
 A=list(proj.convert("L").resize((W,H),Image.Resampling.BOX).getdata());B=list(crop.convert("L").resize((W,H),Image.Resampling.BOX).getdata())
 def stats(a,b):
  ma=sum(a)/len(a);mb=sum(b)/len(b);za=[v-ma for v in a];zb=[v-mb for v in b];aa=sum(v*v for v in za);bb=sum(v*v for v in zb)
  return (math.sqrt(aa/len(a)),math.sqrt(bb/len(b)),sum(x*y for x,y in zip(za,zb))/math.sqrt(aa*bb) if aa and bb else 0)
 def gradient(a):return [a[y*W+x+1]-a[y*W+x] for y in range(H) for x in range(W-1)]+[a[(y+1)*W+x]-a[y*W+x] for y in range(H-1) for x in range(W)]
 sa,sb,cor=stats(A,B);ga,gb,gcor=stats(gradient(A),gradient(B));rat=sb/sa if sa else 0;grat=gb/ga if ga else 0;dev=ImageStat.Stat(crop).stddev
 passed=bool(max(dev)>5 and sa>5 and ga>1 and .40<=rat<=2.0 and .40<=grat<=2.0 and cor>=.90 and gcor>=.75)
 return dict(cropBox=cp,stddev=dev,grid=[W,H],sourceLuma=A,nativeLuma=B,sourceSD=sa,nativeSD=sb,sourceGradientSD=ga,nativeGradientSD=gb,contrastRatio=rat,gradientContrastRatio=grat,correlation=cor,gradientCorrelation=gcor,passed=passed)
def exact_encoded_crop(raw,image):
 from io import BytesIO
 encoded=Image.open(BytesIO(raw));return encoded.format=="PNG" and encoded.size==image.size and encoded.convert("RGB").tobytes()==image.convert("RGB").tobytes()
def verify_texture_receipt(q,image,vertices,rect,bitmap,crop_bytes):
 from io import BytesIO
 proof=independent_texture_correspondence(image,vertices,rect,bitmap)
 cp=proof["cropBox"];crop=image.crop(tuple(cp))
 encoded=Image.open(BytesIO(crop_bytes))
 assert cp==q["cropBox"] and q["stddev"]==proof["stddev"] and sha(crop_bytes)==q["cropSHA"] and encoded.format=="PNG" and encoded.size==crop.size==(cp[2]-cp[0],cp[3]-cp[1]) and exact_encoded_crop(crop_bytes,crop) and proof["passed"] is True and q["correspondence"]==proof
 return proof
def independent_historical_frame_bound(q,png,rect,theme):
 try:
  rows=[q["before"],q["after"],q["later"]];a=rows[0];z=a["admitted"];r=[rect[k] for k in ("x","y","width","height")];lease=a["nativeLease"];held=lease["held"]
  def vec(v,n):return type(v) is list and len(v)==n and all(type(x) in (float,int) and math.isfinite(x) for x in v)
  if z is None or z["sourceVisible"] is not False or z["historyVisible"] is not True or z["meshVisible"] is not True or z["canvasOwner"] is not True or z["canvasVisible"] is not True or z["rect"]!=r or z["backing"]!=[png["width"],png["height"]] or z["backing"]!=[1600,1200] or z["dpr"]!=1 or z["scroll"]!=[0,0] or z["viewport"]!=[1840,1360] or z["theme"]!=theme or type(z["timeOrigin"]) not in (int,float) or not math.isfinite(z["timeOrigin"]) or z["timeOrigin"]<=0:return False
  if not all(type(z[k]) is str and z[k] for k in ("sceneUUID","cameraUUID","sourceUUID","historyUUID")) or z["mesh"]["rootUUID"]!=z["historyUUID"] or type(z["mesh"]["index"]) is not int or z["mesh"]["index"]!=142 or z["mesh"]["nodeName"]!="Historical_142_original_unnamed" or type(z["mesh"]["uuid"]) is not str or not z["mesh"]["uuid"] or not vec(z["mesh"]["world"],16) or not vec(z["cameraWorld"],16) or not vec(z["view"],16) or not vec(z["projection"],16) or z["camera"][3]!=z["projection"]:return False
  if a["authority"]!="Exclusive writer lease" or type(a["raw"]) is not str or lease["pending"]!=[] or len(held)!=1 or held[0]["name"]!="bts.instrument.10-10.current.v1" or held[0]["mode"]!="exclusive" or type(held[0]["clientId"]) is not str or not held[0]["clientId"]:return False
  for v in rows:
   if v["admitted"]!=z or v["current"]!=z or type(v["sequence"]) is not int or v["sequence"]!=a["sequence"] or v["renderSequence"]!=a["sequence"] or any(v[k]!=a[k] for k in ("raw","writes","attempts","authority","nativeLease","document")) or not all(type(v[k]) is int and v[k]>=0 for k in ("reads","writes","attempts")):return False
   d=v["document"];k=d["documentKey"];h=d["cdpAnchor"];actual=d["actualPW"]
   if type(k) is not list or len(k)!=4 or k[3]!=z["url"] or actual["key"]!=k or actual["frameURL"]!=z["url"] or actual["main"] is not True or actual["attached"] is not True or actual["sameActualPage"] is not True or h["url"]!=z["url"] or h["main"] is not True:return False
  return rows[1]["reads"]==a["reads"]<=rows[2]["reads"]
 except (KeyError,TypeError,ValueError,IndexError):return False
def independent_event_times(rows):
 if not rows:return False
 native=[v["nativeTime"] for v in rows];seen=[v["observedTime"] for v in rows]
 return all(type(v) in (int,float) and math.isfinite(v) and v>=0 for v in native+seen) and native==sorted(native) and seen==sorted(seen) and all(a<=b for a,b in zip(native,seen))
def independently_typed_touch(q,mixed):
 if q["rawBefore"]!=q["rawAfter"] or q["writesBefore"]!=q["writesAfter"] or q["attemptsBefore"]!=q["attemptsAfter"] or "Authored local" in q["hitAfter"]:return False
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
def independently_visible_svg(q,visible):
 try:
  b=q["chartBox"];assert type(q["chartHidden"]) is bool and type(q["chartChildren"]) is int and type(q["chartDisplay"]) is str and type(b) is list and len(b)==2 and all(type(v) in (int,float) and math.isfinite(v) for v in b)
  labels=[["Original counter replay","A · 0–15 mV","B · 100–115 mV",*t,"Original sample counter","Marker 1010 · 0.010 s"] for t in (["1000","1008","1015"],["1000","1004","1008","1012","1015"])]
  return (q["chartHidden"] is False and q["chartChildren"] in (47,49,51,53) and q["chartDisplay"]=="block" and all(v>0 for v in b) and q["chartText"] in labels) if visible else q["chartHidden"] is True and q["chartChildren"]==0 and q["chartDisplay"]=="none" and b==[0,0] and q["chartText"]==[]
 except (KeyError,TypeError,AssertionError):return False
def check_png(q):
 p=file(q["name"]+".png");assert sha(p.read_bytes())==q["sha256"]
 encoded=Image.open(p);assert encoded.format=="PNG";im=encoded.convert("RGB");assert im.size==(q["width"],q["height"]);return im
def codes(s):return None if s is None else list(map(ord,s))
def independent_plaque_frame_bound(q,row,probe=False):
 # Bind the existing PNG and separate passive plaque probe to one accepted
 # native renderer frame; existing metric reads between the two brackets
 # may advance reads, but neither bracket can perform an app read or draw.
 try:
  if set(q)!=({"before","after","probeBefore","probeAfter"} if probe else {"before","after"}):return False
  phases=[q["before"],q["after"]]+([q["probeBefore"],q["probeAfter"]] if probe else []);a=phases[0];z=a["admitted"];g=row["metric"];cam=g["camera"];png=row["png"];rect=row["rect"];pose=row["name"];lease=a["nativeLease"];held=lease["held"]
  def vec(v,n):return type(v) is list and len(v)==n and all(type(x) in (int,float) and math.isfinite(x) for x in v)
  if not z or z["pose"]!=pose or z["sourceUUID"]!=g["sourceRoot"]["uuid"] or z["historyUUID"]!=g["historical"]["body"]["uuid"] or z["sourceVisible"] is not (not pose.startswith("history")) or z["historyVisible"] is not pose.startswith("history") or z["canvasOwner"] is not True or z["canvasVisible"] is not True or z["rect"]!=[rect[k] for k in ("x","y","width","height")] or z["rect"]!=[120,80,1600,1200] or z["backing"]!=[png["width"],png["height"]] or z["backing"]!=[1600,1200] or z["dpr"]!=1 or z["scroll"]!=[0,0] or z["viewport"]!=[1840,1360] or z["theme"]!=row["theme"] or type(z["timeOrigin"]) not in (int,float) or not math.isfinite(z["timeOrigin"]) or z["timeOrigin"]<=0:return False
  if g["known"] is not True or g["contextReady"] is not True or not vec(z["rect"],4) or not all(type(x) is int for x in z["backing"]+z["viewport"]) or not vec(z["scroll"],2) or type(z["dpr"]) not in (int,float) or type(z["camera"][2]) not in (int,float):return False
  if probe and row["sourceProjection"]!=dict(view=z["view"],projection=z["projection"]):return False
  eye,target,width,_=POSES[pose]
  if cam["pose"]!=pose or cam["width"]!=width or math.dist(cam["target"],target)>=1e-9 or cam["zoom"]!=1 or z["camera"][0]!=cam["position"] or z["camera"][2]!=cam["zoom"] or z["camera"][3]!=z["projection"] or not vec(z["camera"][0],3) or not vec(z["camera"][1],4) or not all(vec(z[k],16) for k in ("cameraWorld","view","projection")) or math.dist(cam["position"],eye)>=1e-7:return False
  if not all(type(z[k]) is str and z[k] for k in ("sceneUUID","cameraUUID","sourceUUID","historyUUID")) or len(set(z[k] for k in ("sceneUUID","cameraUUID","sourceUUID","historyUUID")))!=4:return False
  if not closevec(z["cameraWorld"],trs(dict(translation=z["camera"][0],rotation=z["camera"][1])),1e-12) or not closevec(mul(z["view"],z["cameraWorld"]),[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],1e-12):return False
  if a["authority"]!="Exclusive writer lease" or type(a["raw"]) is not str or lease["pending"]!=[] or len(held)!=1 or held[0]["name"]!="bts.instrument.10-10.current.v1" or held[0]["mode"]!="exclusive" or type(held[0]["clientId"]) is not str or not held[0]["clientId"]:return False
  shapes=[("Authored_scale_"+pose+"_label",width*.31*.96,width*.105*.55,116),("Authored_title_"+pose,width*.59,width*.065,118)]
  if type(z["plaques"]) is not list or len(z["plaques"])!=2:return False
  f32=lambda v:struct.unpack("<f",struct.pack("<f",v))[0]
  for m,(name,w,h,font) in zip(z["plaques"],shapes):
   if m["name"]!=name or type(m["uuid"]) is not str or not m["uuid"] or not vec(m["world"],16) or not vec(m["plane"],2) or m["plane"]!=[w,h] or type(m["texture"]) is not list or not all(type(x) is int for x in m["texture"]) or m["texture"]!=[768,184] or m["font"]!="bold "+str(font)+"px Arial" or not vec(m["uv"],8) or m["uv"]!=[0,1,1,1,0,0,1,0] or not vec(m["positions"],12) or m["positions"]!=[f32(v) for v in (-w/2,h/2,0,w/2,h/2,0,-w/2,-h/2,0,w/2,-h/2,0)] or type(m["visible"]) is not bool or not all(type(m[k]) is list and len(m[k])==4 and all(vec(v,3) for v in m[k]) for k in ("outer","inner")):return False
   def project(x,y):
    a=matrix_point(m["world"],[x,y,0]);b=matrix_point(z["view"],a);p=matrix_point(z["projection"],b);return [120+(p[0]+1)*800,80+(1-p[1])*600,p[2]]
   outer=[project(x,y) for x,y in ((-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2))]
   inner=[project(x,y) for x,y in ((-w*.44,-h*.37),(w*.44,-h*.37),(w*.44,h*.37),(-w*.44,h*.37))]
   if not all(all(abs(a-b)<=1e-8 for a,b in zip(v,expected)) for k,points in (("outer",outer),("inner",inner)) for v,expected in zip(m[k],points)):return False
  if z["plaques"][0]["uuid"]==z["plaques"][1]["uuid"]:return False
  for v in phases:
   if v["admitted"]!=z or v["current"]!=z or type(v["sequence"]) is not int or v["sequence"]<1 or v["sequence"]!=a["sequence"] or type(v["renderSequence"]) is not int or v["renderSequence"]!=a["sequence"] or any(v[k]!=a[k] for k in ("raw","writes","attempts","authority","nativeLease","document")) or not all(type(v[k]) is int and v[k]>=0 for k in ("reads","writes","attempts")):return False
   d=v["document"];k=d["documentKey"];actual=d["actualPW"];cdp=d["cdpAnchor"]
   if type(k) is not list or len(k)!=4 or k[3]!=z["url"] or actual["key"]!=k or actual["frameURL"]!=z["url"] or actual["main"] is not True or actual["attached"] is not True or actual["sameActualPage"] is not True or cdp["url"]!=z["url"] or cdp["main"] is not True:return False
   root=d["frameTree"]["frameTree"]["frame"]
   if not all(type(cdp[k]) is str and cdp[k] for k in ("frameId","loaderId","url")) or root["id"]!=cdp["frameId"] or root["loaderId"]!=cdp["loaderId"] or root["url"]!=z["url"] or type(d["receipt"]) is not str or type(d["cdpReceipt"]) is not str:return False
  return phases[0]["reads"]==phases[1]["reads"] and (not probe or phases[1]["reads"]<=phases[2]["reads"]==phases[3]["reads"])
 except (KeyError,IndexError,TypeError,ValueError,OverflowError,ZeroDivisionError,AssertionError,struct.error):return False
def independent_plaque_receipt(q,row,im):
 frame=q["nativeFrame"];assert independent_plaque_frame_bound(frame,row,True) and {k:frame[k] for k in ("before","after")}==row["plaqueFrame"]
 z=frame["before"]["admitted"];a,b=frame["probeBefore"],frame["probeAfter"]
 d=a["document"];pw=load(d["receipt"]);cdp=load(d["cdpReceipt"]);assert pw["documentKey"]==d["documentKey"] and pw["requestIds"]==d["pwRequestIds"] and pw["complete"] is True and cdp["complete"] is True and cdp["anchor"]==d["cdpAnchor"] and [v["cdpRequestId"] for v in cdp["pairs"]]==d["cdpRequestIds"]
 m=next(m for m in z["plaques"] if m["name"]==q["name"]);assert all(q[k]==v for k,v in m.items())
 assert q["fullPNG"]==row["png"]["name"]+".png" and q["fullSHA"]==row["png"]["sha256"]==sha(content(q["fullPNG"]))
 assert q["rawBefore"]==a["raw"] and q["rawAfter"]==b["raw"] and q["writesBefore"]==a["writes"] and q["writesAfter"]==b["writes"] and q["nativeSequenceBefore"]==a["sequence"] and q["nativeSequenceAfter"]==b["sequence"] and q["sourceUUIDBefore"]==a["admitted"]["sourceUUID"] and q["sourceUUIDAfter"]==b["admitted"]["sourceUUID"] and q["cameraBefore"]==a["admitted"]["camera"] and q["cameraAfter"]==b["admitted"]["camera"]
 rays=q["visibleRays"];outer=m["outer"];expected=[]
 for s in (-.28,0,.28):
  for t in (-.25,0,.25):
   u=s+.5;v=t+.5;expected.append([f32((1-u)*(1-v)*outer[0][k]+u*(1-v)*outer[1][k]+u*v*outer[2][k]+(1-u)*v*outer[3][k]) for k in (0,1)])
 assert len(rays)==9 and all(valid_css_point(r["point"]) and closevec(r["point"],pt,.00015) and r["owned"] is True and r["node"]==m["name"] and r["uuid"]==m["uuid"] and type(r["frameSequence"]) is int and r["frameSequence"]==a["sequence"] and all(r[k]==z[k] for k in ("sceneUUID","cameraUUID","sourceUUID")) for r,pt in zip(rays,expected))
 assert type(q["bounds"]) is list and len(q["bounds"])==4 and all(type(v) is int for v in q["bounds"]) and q["crop"]==row["png"]["name"]+"-"+q["name"]+"-plaque.png"
 expected_crop=im.crop(tuple(q["bounds"]));encoded=Image.open(file(q["crop"]));assert encoded.format=="PNG" and encoded.size==expected_crop.size and encoded.convert("RGB").tobytes()==expected_crop.tobytes()
 return exact_ink(im,q)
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
ENTRY="/equipment-prototypes/10-10/current/index.html"
SOLVER="/equipment/10-10/replay.mjs"
SOLVER_SHA="8ee59f0631dfc68e7f79bbf7525f2f63498cb044feb572d4418e3650733f58e2"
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
 "/equipment-prototypes/10-10/current/station.css":("text/css; charset=utf-8","stylesheet"),
 "/equipment-prototypes/10-10/current/app.mjs?viewer-theme=1":("text/javascript; charset=utf-8","script"),
 **{"/equipment-prototypes/10-10/current/"+n:("text/javascript; charset=utf-8","script") for n in ("state.mjs","rig.mjs","session.mjs","consent.mjs","diagram.mjs")},
 **{"/vendor/three/"+n:("text/javascript; charset=utf-8","script") for n in ("three.module.js","three.core.js","OrbitControls.js")},
 SOLVER:("text/javascript; charset=utf-8","fetch"),
 "/equipment/10-10/example-input.json":("application/json; charset=utf-8","fetch"),"/equipment/10-10/example-replay.json":("application/json; charset=utf-8","fetch"),"/equipment/10-10/example-replay.csv":("text/csv; charset=utf-8","fetch"),"/equipment/10-10/vr-station.json":("application/json; charset=utf-8","fetch"),
 "/equipment/10-10/open-ephys-gen3-display.glb":("model/gltf-binary","fetch"),"/simulations/crystal-palace/working-models/10-10.glb.gz":("application/gzip","fetch"),
 "/fonts/bodoni/BodoniMT-Compressed.ttf":("font/ttf","font"),"/fonts/tex-gyre-schola/texgyreschola-regular.otf":("font/otf","font"),"/fonts/urw-base35/URWGothic-Demi.otf":("font/otf","font")
}
assert len(MIMES)==25
first=load("requests.json")[0];parsed=urlsplit(first["url"]);base=parsed.scheme+"://"+parsed.netloc;assert base.startswith("http://127.0.0.1:") and first["url"]==base+ENTRY
def exact_icon_gesture(request,receipt):
 # Preserve the actual native Boolean. Both flags occurred on the otherwise
 # exact source-free browser icon transfer; neither implies user action here.
 return type(request.get("hasUserGesture")) is bool and type(receipt.get("hasUserGesture")) is bool and receipt["hasUserGesture"] is request["hasUserGesture"]
def exact_icon_request_headers(raw,extra,document):
 def unique(h,k):return [v for n,v in h.items() if n.casefold()==k and type(v) is str] if sum(n.casefold()==k for n in h)==1 else []
 return unique(raw,"referer")==[document] and unique(extra,"referer")==[document] and [unique(extra,k) for k in ("sec-fetch-dest","sec-fetch-mode","sec-fetch-site")]==[["image"],["no-cors"],["same-origin"]]
def source_headers(h):
 if not h:return False
 z=dict(h["headers"])
 return h["url"]==base+SOLVER and h["status"]==200 and h["ok"] is True and h["type"]=="basic" and h["redirected"] is False and h["cache"]=="no-store, max-age=0" and h["contentType"]==MIMES[SOLVER][0] and h["contentEncoding"] is None and h["contentLength"]=="5429" and h["location"] is None and all(h[k]==z.get(v) for k,v in (("cache","cache-control"),("contentType","content-type"),("contentEncoding","content-encoding"),("contentLength","content-length"),("location","location")))
def native_document(b,q):
 if not q["peerOnly"]:return b["mainFrame"] and b["documentOrdinal"]==q["ordinal"] and b["documentURL"]==base+ENTRY and b["navigationRequest"]==(b["path"]==ENTRY)
 if b["path"]!="/qa-peer.html" or b["resourceType"]!="document" or not b["navigationRequest"] or b["documentURL"]!=base+"/qa-peer.html":return False
 if q["label"]=="area-identities":return not b["mainFrame"] and b["documentOrdinal"]==1
 if q["label"].startswith("pagehide-"):return b["mainFrame"] and b["documentOrdinal"]==2
 return b["mainFrame"] and b["documentOrdinal"]==1

summary=load("summary.json");assert summary["passQA"] is summary["materialComplete"] is True and summary["visualFailures"]==0 and summary["errors"]==summary["dialogs"]==summary["pendingRequestIds"]==[] and summary["browser"]
assert summary["metrics"]==22 and summary["pointers"]==18 and summary["motions"]==7 and summary["contexts"]==2 and summary["departureCases"]==4 and summary["layouts"]==5 and summary["charts"]==8 and summary["rawRows"]==22 and summary["replacements"]==9 and summary["peers"]==17 and summary["themeProofs"]==3
assert load("errors.json")==load("dialogs.json")==load("visual-failures.json")==[]
screens=load("screens.json");assert len(screens)==summary["screens"] and len({x["name"] for x in screens})==len(screens);[check_png(x) for x in screens]
ROOT="Original_OEPS9029_metric_source";HISTORY="Original_OEPS9029_Palace_dormant_comparator";K="bts.instrument.10-10.current.v1"
REVIEW=("overview","front","rear","board","tag")
POSES={"overview":([.32,.24,.43],[.037,.015,0],.48,50),"front":([0,.045,.40],[0,.014,.081],.25,25),"rear":([0,.046,-.40],[0,.014,-.081],.25,25),"board":([.05,.32,.13],[0,.008,0],.45,25),"tag":([.19,.16,.22],[.127,.005,.066],.16,10),"donorCommon":([.47,.36,.61],[.145,.065,.012],.82,100),"historyCommon":([.47,.36,.61],[.145,.065,.012],.82,100),"donorFront":([.145,.065,.75],[.145,.065,.012],.82,100),"historyFront":([.145,.065,.75],[.145,.065,.012],.82,100),"historyDisplay":([.253,.093,.45],[.253,.093,-.0801],.34,25)}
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
direct=(dist/"equipment/10-10/open-ephys-gen3-display.glb").read_bytes();history=gzip.decompress((dist/"simulations/crystal-palace/working-models/10-10.glb.gz").read_bytes())
assert sha(direct)=="96eb918611d8d8e05edd6b9201cf4407f08e42c8d5da3cde5fc6dc047f15a5d5" and sha(history)=="9dc9ec73423f8814700527894ef5a4cbd014966d7bd1e3bc01e7cba6d7428514"
def gltf(b):
 n=struct.unpack_from("<I",b,12)[0];return json.loads(b[20:20+n]),b[28+n:]
D,DB=gltf(direct);H,HB=gltf(history);assert len(D["nodes"])==103 and len(H["nodes"])==143
im=H["images"][0];v=H["bufferViews"][im["bufferView"]];embedded=HB[v.get("byteOffset",0):v.get("byteOffset",0)+v["byteLength"]];assert len(embedded)==54816 and sha(embedded)=="0e0e82d3793567d6bbfcbf50244b9b8087aed15ee9fc91ccb1479f3c6cd335df"
def bitmap_valid(rows):return rows==[dict(nativeBlob=True,bytes=54816,type="image/png",options=dict(premultiplyAlpha="none",colorSpaceConversion="none",imageOrientation="none"),sha256=sha(embedded),width=800,height=516)]
def mul(a,b):return [sum(a[r+4*k]*b[k+4*c] for k in range(4)) for c in range(4) for r in range(4)]
def trs(n):
 if "matrix" in n:return n["matrix"]
 x,y,z,w=n.get("rotation",[0,0,0,1]);sx,sy,sz=n.get("scale",[1,1,1]);tx,ty,tz=n.get("translation",[0,0,0]);xx=2*x*x;xy=2*x*y;xz=2*x*z;yy=2*y*y;yz=2*y*z;zz=2*z*z;wx=2*w*x;wy=2*w*y;wz=2*w*z
 return [(1-yy-zz)*sx,(xy+wz)*sx,(xz-wy)*sx,0,(xy-wz)*sy,(1-xx-zz)*sy,(yz+wx)*sy,0,(xz+wy)*sz,(yz-wx)*sz,(1-xx-yy)*sz,0,tx,ty,tz,1]
def worlds(j,trans):
 result={}
 def visit(i,p,ancestry):
  n=j["nodes"][i];q=mul(p,trs(n));result[i]=(q,ancestry+[n.get("name")])
  for c in n.get("children",[]):visit(c,q,ancestry+[n.get("name")])
 for n in j["scenes"][j.get("scene",0)]["nodes"]:visit(n,trs(dict(translation=trans)),[])
 return result
DW=worlds(D,[0,0,0]);HW=worlds(H,[0,-.928,.565]);assert len(DW)==103 and len(HW)==143
def closevec(a,b,e=1e-8):return len(a)==len(b) and all(abs(x-y)<=e for x,y in zip(a,b))
def acc(j,b,i):
 a=j["accessors"][i];v=j["bufferViews"][a["bufferView"]];fmt={5126:"f",5123:"H"}[a["componentType"]];count={"VEC3":3,"VEC2":2,"SCALAR":1}[a["type"]];size=struct.calcsize("<"+fmt*count);start=v.get("byteOffset",0)+a.get("byteOffset",0);stride=v.get("byteStride",size);return [struct.unpack_from("<"+fmt*count,b,start+i*stride) for i in range(a["count"])]
def triangles(j,b,w):
 result=[]
 for i,n in enumerate(j["nodes"]):
  if "mesh" not in n:continue
  world,ancestry=w[i]
  for p in j["meshes"][n["mesh"]]["primitives"]:
   pts=[matrix_point(world,list(v)) for v in acc(j,b,p["attributes"]["POSITION"])];indices=[x[0] for x in acc(j,b,p["indices"])] if "indices" in p else list(range(len(pts)));double=j["materials"][p["material"]].get("doubleSided",False)
   for k in range(0,len(indices),3):
    a0,a1,a2=[pts[indices[k+x]] for x in range(3)];result.append((i,n.get("name"),"Display_lid" in ancestry,double,a0,[a1[t]-a0[t] for t in range(3)],[a2[t]-a0[t] for t in range(3)]))
 return result
DT=triangles(D,DB,DW);HT=triangles(H,HB,HW);assert len(DT)==6744 and len(HT)==86670
def cross(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def sub(a,b):return [x-y for x,y in zip(a,b)]
def ray_nearest(camera,rect,xy,open_lid=False,historical=False):
 pos,quat,zoom,proj=camera;x,y,w,h=rect;ndc=[2*(xy[0]-x)/w-1,1-2*(xy[1]-y)/h];local=[(ndc[0]-proj[12])/proj[0],(ndc[1]-proj[13])/proj[5],0];rotation=trs(dict(rotation=quat));o=matrix_point(trs(dict(translation=pos,rotation=quat)),local);dire=matrix_point(rotation,[0,0,-1]);best=None
 for i,n,lid,double,a,e1,e2 in (HT if historical else DT):
  if open_lid and lid:continue
  hv=cross(dire,e2);det=dot(e1,hv)
  if (abs(det)<1e-14 if double else det<=1e-14):continue
  inv=1/det;v=sub(o,a);u=dot(v,hv)*inv
  if u<0 or u>1:continue
  cv=cross(v,e1);s=dot(dire,cv)*inv
  if s<0 or u+s>1:continue
  distance=dot(e2,cv)*inv
  if distance<0:continue
  if best is None or distance<best[0]:best=(distance,i,n,[o[k]+distance*dire[k] for k in range(3)],o,dire)
 return best
def project_point(world,view,projection,loc,rect):
 p=matrix_point(projection,matrix_point(view,matrix_point(world,loc)));return [rect[0]+(p[0]+1)*rect[2]/2,rect[1]+(1-p[1])*rect[3]/2,p[2]]
def f32(v):return struct.unpack("<f",struct.pack("<f",v))[0]
def exact_source_roster(roster,historical=False):
 j,w=(H,HW) if historical else (D,DW)
 rows=roster["meshes"];expected=[i for i,n in enumerate(j["nodes"]) if "mesh" in n]
 assert [v["index"] for v in rows]==expected and len({v["uuid"] for v in rows})==len(rows)
 for v in rows:
  i=v["index"];n=j["nodes"][i];assert type(i) is int and type(v["uuid"]) is str and v["uuid"] and v["rootUUID"]==roster["sourceUUID"] and v["originalName"]==n.get("name") and v["nodeName"]==("Historical_"+str(i)+"_"+(n.get("name") or "original_unnamed") if historical else n["name"]) and len(v["world"])==16 and all(type(x) in (int,float) and math.isfinite(x) for x in v["world"]) and closevec(v["world"],w[i][0],1e-12)
 return rows
def independent_mesh_owner_matches(ray,roster):
 try:
  h=ray["hit"];o=ray["owner"]
  def vec(a,n):return type(a) is list and len(a)==n and all(type(x) in (float,int) and math.isfinite(x) for x in a)
  if not h or not o or ray["sceneUUID"]!=roster["sceneUUID"] or ray["cameraUUID"]!=roster["cameraUUID"] or ray["sourceUUID"]!=roster["sourceUUID"] or type(ray["frameSequence"]) is not int or not vec(ray["rayOrigin"],3) or not vec(ray["rayDirection"],3) or not vec(h["point"],3) or not math.isclose(math.hypot(*ray["rayDirection"]),1,abs_tol=1e-9):return False
  if type(o["index"]) is not int or type(o["uuid"]) is not str or not o["uuid"] or not vec(o["world"],16) or o["rootUUID"]!=roster["sourceUUID"] or o["uuid"]!=h["uuid"] or o["originalName"]!=h["sourceNode"] or o["nodeName"]!=h["node"]:return False
  matches=[v for v in roster["meshes"] if v["index"]==o["index"]]
  return matches==[o] and math.dist([a+h["distance"]*b for a,b in zip(ray["rayOrigin"],ray["rayDirection"])],h["point"])<1e-6
 except (KeyError,TypeError,ValueError):return False
def verify_native_ray(r,xy,node,opened=False,historical=False,roster=None):
 assert r["owned"] is True and r["hit"] and r["rect"] and len(r["camera"])==4 and roster is not None
 best=ray_nearest(r["camera"],r["rect"],xy,opened,historical);assert best is not None and (best[1]==142 if historical else best[2]==node),(node,best,xy)
 h=r["hit"];owner=r["owner"];matched=[v for v in roster["meshes"] if v["index"]==best[1]]
 assert matched==[owner] and len(matched)==1 and owner["uuid"]==h["uuid"] and owner["nodeName"]==h["node"] and h["sourceNode"]==(owner["nodeName"] if historical else owner["originalName"]) and owner["rootUUID"]==roster["sourceUUID"] and r["sceneUUID"]==roster["sceneUUID"] and r["cameraUUID"]==roster["cameraUUID"] and (r["historyUUID"] if historical else r["sourceUUID"])==roster["sourceUUID"] and type(r["frameSequence"]) is int
 assert all(type(a) in (int,float) and math.isfinite(a) for a in h["point"]+r["rayOrigin"]+r["rayDirection"]) and len(h["point"])==len(r["rayOrigin"])==len(r["rayDirection"])==3 and type(h["distance"]) in (int,float) and abs(best[0]-h["distance"])<1e-6 and closevec(best[3],h["point"],1e-6) and closevec(best[4],r["rayOrigin"],1e-6) and closevec(best[5],r["rayDirection"],1e-6),(node,best,h);return best
metrics=load("metrics.json");by={(q["name"],q["card"],q["theme"]):q for q in metrics};assert len(by)==len(metrics)==22 and set(by)=={(n,"open",t) for n in POSES for t in ("dark","light")}|{("overview","closed",t) for t in ("dark","light")}
ink=[];source_counts=[];actual_screen=[]
for (n,card,t),r in by.items():
 eye,target,width,amount=POSES[n];cam=r["metric"]["camera"];rect=r["rect"];g=r["metric"];old=n.startswith("history");expected=138772 if old else 3442 if card=="open" and n in REVIEW else 3540
 assert cam["pose"]==n and cam["width"]==width and cam["zoom"]==1 and near(cam["position"],eye,1e-7) and near(cam["target"],target) and cam["backing"]==[1600,1200] and rect["x"]==120 and rect["y"]==80 and rect["width"]==rect["bufferWidth"]==1600 and rect["height"]==rect["bufferHeight"]==1200 and rect["dpr"]==1 and rect["scrollX"]==rect["scrollY"]==0 and rect["border"]==rect["padding"]==["0px"]*4 and all(rect["ownership"])
 assert g["sourceTriangles"]==6744 and g["historicalTriangles"]==86670 and g["webgl"].startswith("WebGL 2") and g["renderer"] and g["historical"]["translation"]==[0,-.928,.565]
 image=check_png(r["png"]);assert image.size==(1600,1200) and r["hiddenOtherRulers"] and abs(math.dist(*[v[:2] for v in r["projectedTicks"]])-amount*.001*1600/width)<.002
 assert len(r["historicalMatrices"])==143 and [v["index"] for v in r["historicalMatrices"]]==list(range(143))
 for q in r["historicalMatrices"]:
  i=q["index"];assert type(i) is int and len(q["matrix"])==len(q["world"])==16 and all(type(v) in (int,float) and math.isfinite(v) for v in q["matrix"]+q["world"]) and q["matrix"]==H["nodes"][i]["matrix"] and q["auto"] is False and closevec(q["world"],HW[i][0],1e-12) and type(q["uuid"]) is str and q["uuid"]
 assert len({x["uuid"] for x in r["historicalMatrices"]})==143
 meshes=r["sourceMeshes"];assert sum(q["count"] for q in meshes)==r["sourceVertices"]==expected and len({q["sourceIndex"] for q in meshes})==len(meshes) and {q["root"] for q in meshes}==({HISTORY} if old else {ROOT})
 j,source,worlds0=(H,history,HW) if old else (D,direct,DW)
 expected_indices=[i for i,v in enumerate(j["nodes"]) if "mesh" in v and not (not old and card=="open" and n in REVIEW and "Display_lid" in DW[i][1])]
 assert sorted(v["sourceIndex"] for v in meshes)==expected_indices
 for q in meshes:
  assert closevec(q["worldMatrix"],worlds0[q["sourceIndex"]][0],1e-12)
  lo,hi=source_bounds_exact(source,q,r["sourceProjection"]);assert closevec(lo,q["lo"],1e-7) and closevec(hi,q["hi"],1e-7)
 if n=="historyDisplay":scope=[q for q in meshes if q["sourceIndex"]==142]
 elif n=="tag":scope=[q for q in meshes if q["node"]=="Synthetic_demo_tag"]
 elif n in ("front","rear","board"):scope=[q for q in meshes if not q["node"].startswith("Accessory") and q["node"]!="Synthetic_demo_tag"]
 else:scope=meshes
 assert r["scopeMeshes"]==[v["node"] for v in scope] and r["scopeVertices"]==sum(v["count"] for v in scope)
 lo=[min(q["lo"][k] for q in scope) for k in range(3)];hi=[max(q["hi"][k] for q in scope) for k in range(3)];assert r["sourceBounds"]==[lo,hi] and 160<lo[0]<hi[0]<1680 and 110<lo[1]<hi[1]<1250;source_counts.append(r["scopeVertices"])
 assert len(r["barPixels"])==9
 for v in r["barPixels"]:
  x,y=v["point"];pixels=[list(image.getpixel((xx,yy))) for xx in range(x-1,x+2) for yy in range(y-1,y+2)];assert pixels==v["pixels"] and v["matches"]==sum(max(abs(a-b) for a,b in zip(p,[240,219,176]))<=18 for p in pixels) and v["matches"]>=3
 assert independent_plaque_frame_bound(r["plaqueFrame"],r) and r["plaqueFrame"]==load(r["png"]["name"]+"-plaque-frame.json")
 assert r["scalePlaque"]["name"]=="Authored_scale_"+n+"_label" and [q["name"] for q in r["plaques"]]==["Authored_title_"+n]
 for q in [r["scalePlaque"],*r["plaques"]]:
  assert q==load(r["png"]["name"]+"-"+q["name"]+"-plaque.json") and q["nativeFrame"]==load(r["png"]["name"]+"-"+q["name"]+"-plaque-native-frame.json")
  assert q["texture"]==[768,184] and q["font"]==("bold 116px Arial" if q["name"].startswith("Authored_scale_") else "bold 118px Arial")
  ink.append(independent_plaque_receipt(q,r,image))
 bg=r["background"];assert bg["box"]==[1528,28,1533,33] and bg["scope"]=="fixed source-free ambient" and independently_ordered_roi(bg["rays"],bg["box"],[120,80,1600,1200],None)
 crop=image.crop(tuple(bg["box"]));assert sha(content(bg["png"]))==bg["sha256"] and Image.open(file(bg["png"])).convert("RGB").tobytes()==crop.tobytes() and bg["pixels"]==[list(crop.getpixel((x,y))) for y in range(5) for x in range(5)]
 if n=="historyDisplay":
  frame=r["historicalFrame"];assert frame==load(r["png"]["name"]+"-historical-frame.json") and independent_historical_frame_bound(frame,r["png"],rect,t)
  z=frame["before"]["admitted"];a0=frame["before"];doc=a0["document"];pw=load(doc["receipt"]);cdp0=load(doc["cdpReceipt"]);assert pw["documentKey"]==doc["documentKey"] and pw["requestIds"]==doc["pwRequestIds"] and pw["complete"] is True and cdp0["complete"] is True and cdp0["anchor"]==doc["cdpAnchor"] and [v["cdpRequestId"] for v in cdp0["pairs"]]==doc["cdpRequestIds"] and r["sourceProjection"]==dict(view=z["view"],projection=z["projection"])
  history_roster=dict(sceneUUID=z["sceneUUID"],cameraUUID=z["cameraUUID"],sourceUUID=z["historyUUID"],meshes=sorted([dict(uuid=v["uuid"],index=v["sourceIndex"],originalName=v["originalName"],nodeName=v["node"],rootUUID=z["historyUUID"],world=v["worldMatrix"]) for v in meshes],key=lambda v:v["index"]))
  exact_source_roster(history_roster,True);assert next(v for v in history_roster["meshes"] if v["index"]==142)==z["mesh"] and closevec(z["mesh"]["world"],HW[142][0],1e-12)
  assert closevec(z["camera"][0],eye,1e-7) and z["camera"][2]==1 and closevec(z["cameraWorld"],trs(dict(translation=z["camera"][0],rotation=z["camera"][1])),1e-12) and closevec(mul(z["view"],z["cameraWorld"]),[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],1e-12)
  q=r["historicalScreen"];assert q["uuid"]==z["mesh"]["uuid"];assert q["uuid"]==next(v["uuid"] for v in meshes if v["sourceIndex"]==142) and q["isBasic"] is True and q["unlitPinned"] is True and q["toneMapped"] is False and q["textureMatrix"]==[1,0,0,0,1,0,0,0,1] and bitmap_valid(q["bitmap"]) and q["texture"]["flipY"] is False and q["texture"]["mip"] is True and q["texture"]==dict(width=800,height=516,flipY=False,colorSpace="srgb",wrapS=1001,wrapT=1001,min=1008,mag=1006,mip=True)
  p=H["meshes"][H["nodes"][142]["mesh"]]["primitives"][0];positions=acc(H,HB,p["attributes"]["POSITION"]);uv=acc(H,HB,p["attributes"]["TEXCOORD_0"])
  for i,vertex in enumerate(q["vertices"]):assert len(vertex["world"])==len(vertex["pixel"])==3 and len(vertex["uv"])==2 and all(type(v) in (int,float) and math.isfinite(v) for v in vertex["world"]+vertex["pixel"]+vertex["uv"]) and closevec(vertex["world"],matrix_point(HW[142][0],list(positions[i])),1e-12) and vertex["uv"]==list(uv[i]) and closevec(vertex["pixel"],project_point(HW[142][0],r["sourceProjection"]["view"],r["sourceProjection"]["projection"],list(positions[i]),[120,80,1600,1200]),1e-7)
  from io import BytesIO
  assert len(positions)==len(uv)==len(q["vertices"])==4
  # Independently derive the same source plane through original raw matrices,
  # raw positions and raw UVs, not the receipt's crop or declared variance.
  corners=[dict(pixel=project_point(HW[142][0],r["sourceProjection"]["view"],r["sourceProjection"]["projection"],list(pos),[rect["x"],rect["y"],rect["width"],rect["height"]]),uv=list(uv[i]),world=matrix_point(HW[142][0],list(pos))) for i,pos in enumerate(positions)]
  # Every actual sampled luminance cell and independently recomputed
  # spatial metric must match the predetermined source-relative grid.
  proof=verify_texture_receipt(q,image,corners,[rect["x"],rect["y"],rect["width"],rect["height"]],Image.open(BytesIO(embedded)),content(q["crop"]));cp=proof["cropBox"]
  expected_pts=[[120+cp[0]+(cp[2]-cp[0])*u,80+cp[1]+(cp[3]-cp[1])*v] for u in (.2,.5,.8) for v in (.2,.5,.8)];assert len(q["rays"])==9
  for ray,point in zip(q["rays"],expected_pts):
   assert closevec(ray["point"],point) and ray["hit"]["uuid"]==q["uuid"] and ray["frameSequence"]==a0["sequence"] and ray["sceneUUID"]==z["sceneUUID"] and ray["cameraUUID"]==z["cameraUUID"] and ray["historyUUID"]==z["historyUUID"] and ray["sourceUUID"]==z["sourceUUID"] and ray["camera"]==z["camera"] and ray["rect"]==z["rect"] and ray["owner"]==z["mesh"]
   verify_native_ray(ray,point,None,historical=True,roster=history_roster)
  actual_screen.append(q)
 assert len(r["actualBasis"])==4 and all(abs(r["actualDelta"][i][j]-r["predictedDelta"][i][j])<.002 for i in range(3) for j in range(2))
 assert r["metric"]["scaleVisible"]==dict(pose=n,amountMm=amount,sceneLengthM=amount/1000)
assert len(ink)==44 and len(actual_screen)==2
expected_screens={"desktop-initial","shared-stale-before-getter","gl-clear-hidden-before-restore","stale-consent-before-getter","getter-stale-held","captured-area-before-getter","quota-before-getter","denied-read","denied-accessor","narrow-dark","narrow-light","narrow320-dark","narrow320-light",*["early-"+g+"-"+k for g in ("source","font") for k in ("B-A","clear-A","remove-A")],*[t+"-metric-open-"+n for t in ("dark","light") for n in POSES],*[t+"-metric-closed-overview" for t in ("dark","light")],*[q+"-diagram" for q in ("missing-dark","missing-light","full-dark","full-light","narrow-dark","narrow-light","narrow320-dark","narrow320-light")]}
assert len(screens)==len(expected_screens)==49 and {v["name"] for v in screens}==expected_screens
pairs=load("theme-pairs.json");assert [v["pose"] for v in pairs]==list(POSES)
for v in pairs:
 a,b=(by[(v["pose"],"open",t)] for t in ("dark","light"));assert v["dark"]==a["png"]["name"] and v["light"]==b["png"]["name"] and v["distances"]==[math.dist(x,y) for x,y in zip(a["background"]["pixels"],b["background"]["pixels"])] and min(v["distances"])>40
pointers=load("pointers.json");expected_pointer=[("overview","Top_shell_overlay","right"),("overview","Top_shell_overlay","middle")]+[("front",f"Aux_{i}_rim","left") for i in range(1,5)]+[("front",f"Small_connector_{i}","left") for i in range(1,5)]+[("rear",v,"left") for v in ("Rear_inactive_power_jack","Rear_USB_shell","Rear_clock_port","Rear_small_round_jack")]+[("overview","Run_marker","left"),("overview","Top_shell_overlay","left"),("tag","Synthetic_demo_tag","left"),("donorCommon","Top_shell_overlay","left")]
assert [(q["pose"],q["node"],q["button"]) for q in pointers]==expected_pointer
def append_input(raw,kind):
 e=json.loads(raw);s=e["state"];s["revision"]+=1
 if kind=="cutaway":s["settings"]["cutaway"]=not s["settings"]["cutaway"]
 elif kind=="toggleGap":s["settings"]["missing"]=not s["settings"]["missing"];s["replayRevision"]=None
 else:raise AssertionError(kind)
 e["journal"].append(dict(seq=s["revision"],type=kind,p=None));return json.dumps(e,separators=(",",":"),ensure_ascii=False)
def independent_gesture_shape(e,scene,expected_rect=None):
 def finite(a,n):return type(a) is list and len(a)==n and all(type(x) in (int,float) and math.isfinite(x) for x in a)
 try:
  r=e["ray"];c=r["camera"];h=r["hit"]
  return finite([e["x"],e["y"]],2) and all(type(e[k]) is str and e[k] and e[k]==scene[k] for k in ("sourceUUID","cameraUUID","sceneUUID")) and type(r["owned"]) is bool and r["rect"]==([120,80,800,600] if expected_rect is None else expected_rect) and finite(r["rect"],4) and type(c) is list and len(c)==4 and finite(c[0],3) and finite(c[1],4) and finite([c[2]],1) and c[2]>0 and finite(c[3],16) and (h is None or all(type(h[k]) is str and h[k] for k in ("node","sourceNode","uuid")) and finite(h["point"],3) and finite([h["distance"]],1) and h["distance"]>=0 and h["action"] in (None,dict(type="cutaway",p=None),dict(type="toggleGap",p=None)))
 except (KeyError,TypeError,ValueError):return False
def independent_gesture_action(pose,node):
 return ("cutaway" if node=="Top_shell_overlay" else "toggleGap" if node=="Synthetic_demo_tag" else None) if pose in ("overview","front","rear","board","tag") else None
def independent_writer_bracket(a,b):
 try:
  def own(v):
   n=v["nativeLease"];h=n["held"];return v["authority"]=="Exclusive writer lease" and type(h) is list and len(h)==1 and n["pending"]==[] and h[0]["name"]=="bts.instrument.10-10.current.v1" and h[0]["mode"]=="exclusive" and type(h[0]["clientId"]) is str and bool(h[0]["clientId"]) and v["held"]==[dict(name=h[0]["name"],mode=h[0]["mode"])] and type(v["raw"]) is str and v["scene"]["reviewVisible"] is True and v["scene"]["canvasVisible"] is True and all(type(v[k]) is int and v[k]>=0 for k in ("reads","writes","attempts","draws"))
  return own(a) and own(b) and a["nativeLease"]==b["nativeLease"] and a["scene"]["sourceUUID"]==b["scene"]["sourceUUID"] and a["scene"]["sceneUUID"]==b["scene"]["sceneUUID"] and a["scene"]["cameraUUID"]==b["scene"]["cameraUUID"] and a["reads"]<=b["reads"] and a["writes"]<=b["writes"] and a["attempts"]<=b["attempts"]
 except (KeyError,IndexError,TypeError):return False
def independent_resize_capture_rects(q):
 # Only the named resize-ABA genuine capture metadata may refer to the
 # actually observed intermediate 840x600 renderer frame. All down/up/
 # ordinary motion geometry remains the original fixed 800x600.
 try:
  a,b=q["before"],q["after"];rb,ra=q["sourceBefore"],q["sourceAfter"];rows=q["native"];scene=a["scene"]
  if q["name"]!="resize-ABA" or [v["kind"] for v in rows]!=["pointerdown","gotpointercapture","pointerup","lostpointercapture"]:return None
  d,g,u,l=rows;mid,returned=q["observedResizes"]
  if q["projection"]["rect"]!=[120,80,800,600] or len(q["observedResizes"])!=2 or not all(type(v["sequence"]) is int and v["sequence"]>=0 and type(v["css"]) is list and type(v["backing"]) is list and all(type(x) is int for x in v["backing"]) and all(type(x) in (int,float) and math.isfinite(x) for x in v["css"]) and type(v["projection"]) is list and len(v["projection"])==16 and all(type(x) in (int,float) and math.isfinite(x) for x in v["projection"]) for v in (mid,returned)):return None
  if mid["css"]!=mid["backing"] or returned["css"]!=returned["backing"] or mid["css"]!=[840,600] or returned["css"]!=[800,600] or mid["projection"]==returned["projection"]:return None
  first=rb["frameSequence"];last=ra["frameSequence"]
  if type(first) is not int or type(last) is not int or first!=a["draws"] or last!=b["draws"] or not first<mid["sequence"]<returned["sequence"]==last:return None
  if q["projection"]["projectionMatrix"]!=returned["projection"]:return None
  phases=[(first,[120,80,800,600],returned["projection"]),(mid["sequence"],[120,80,*mid["css"]],mid["projection"]),(last,[120,80,*returned["css"]],returned["projection"]),(last,[120,80,*returned["css"]],returned["projection"])]
  for event,(sequence,rect,proj) in zip(rows,phases):
   ray=event["ray"]
   if type(ray["frameSequence"]) is not int or ray["frameSequence"]!=sequence or ray["rect"]!=rect or ray["camera"][3]!=proj or not independent_mesh_owner_matches(ray,rb) or ray["hit"]["sourceNode"]!="Top_shell_overlay" or ray["hit"]["uuid"]!=q["projection"]["nodeUUID"] or ray["hit"]["action"]!=dict(type="cutaway",p=None):return None
  # Actual metadata coordinates/buttons remain native event observations,
  # not equated to motion coordinates. Existing event/authority/lease
  # gates verify the complete stream after these phase-specific receipts.
  if type(a["raw"]) is not str or len(a["raw"].encode())!=921 or sha(a["raw"].encode())!="c7f8836bfc17055213fbeeefa40779be949b18dfb12e9d87ad60e3124109cacf" or a["raw"]!=b["raw"] or any(type(v[k]) is not int or v[k]!=0 for v in (a,b,*rows) for k in ("writes","attempts")):return None
  return [v[1] for v in phases]
 except (KeyError,IndexError,TypeError,ValueError):return None
def independent_native_gesture(q,ordinary):
 # Complete ordered actual canvas event stream. Native capture coordinates
 # are metadata, not the motion coordinates. Actual source action and
 # authority are separate predicates; no synthetic positive or Bool IDs.
 try:
  a,b=q["before"],q["after"];rows=q["native"];scene=a["scene"]
  if not independent_writer_bracket(a,b) or not independent_event_times(rows) or q["projection"]["sourceUUID"]!=scene["sourceUUID"]:return False
  if ordinary:
   button=q["button"];code={"left":0,"middle":1,"right":2}[button];buttons={"left":1,"middle":4,"right":2}[button];action=independent_gesture_action(q["pose"],q["node"]);delta=int(action is not None and button=="left")
   if q["action"]!=action:return False
   name="ordinary"
  else:code=0;buttons=1;name=q["name"];delta=0
  pose=q["pose"] if ordinary else "front" if name in ("passive-active","active-passive","mouse-pen") else "overview"
  review=pose in ("overview","front","rear","board","tag")
  if any(v["ray"]["pose"]!=pose or v["ray"]["review"] is not review for v in rows) or (ordinary and any(v["pose"]!=pose or v["review"] is not review for v in q["projection"]["rows"])):return False
  if b["writes"]-a["writes"]!=delta or b["attempts"]-a["attempts"]!=delta or (delta==0 and a["raw"]!=b["raw"]):return False
  expected_rects=independent_resize_capture_rects(q) if name=="resize-ABA" else [[120,80,800,600]]*len(rows)
  if expected_rects is None:return False
  if any(v["trusted"] is not True or v["primary"] is not True or type(v["pointerId"]) is not int or v["pointerId"]<0 or type(v["button"]) is not int or type(v["buttons"]) is not int or v["target"]!="instrument" or v["targetInstrument"] is not True or v["currentDocument"] is not True or v["targetNode"]!="CANVAS" or v["authority"]!=a["authority"] or not independent_gesture_shape(v,scene,rect) or not all(type(v[k]) is int and a[k]<=v[k]<=b[k] for k in ("reads","writes","attempts")) for v,rect in zip(rows,expected_rects)):return False
  d=rows[0];mouse=[v for v in rows if v["pointerType"]=="mouse"];pen=[v for v in rows if v["pointerType"]=="pen"]
  if d["kind"]!="pointerdown" or d["pointerType"]!="mouse" or d["button"]!=code or d["buttons"]!=buttons or not d["ray"]["owned"] or any(v["pointerId"]!=d["pointerId"] for v in mouse) or len(mouse)+len(pen)!=len(rows):return False
  if name=="mouse-pen":
   if len(pen)!=1 or pen[0]["kind"]!="pointerup" or pen[0]["pointerId"]==d["pointerId"] or pen[0]["button"]!=0 or pen[0]["buttons"]!=0 or not pen[0]["ray"]["owned"]:return False
  elif pen:return False
  kinds=[v["kind"] for v in mouse]
  if kinds.count("pointerdown")!=1 or kinds.count("pointerup")!=1 or "pointercancel" in kinds or any(k not in ("pointerdown","pointermove","pointerup","gotpointercapture","lostpointercapture") for k in kinds):return False
  ui=kinds.index("pointerup");u=mouse[ui]
  if u["button"]!=code or u["buttons"]!=0 or not u["ray"]["owned"] or any(v["kind"]=="pointermove" and (not v["ray"]["owned"] or v["button"]!=-1 or v["buttons"]!=buttons or i>=ui) for i,v in enumerate(mouse)):return False
  if kinds.count("gotpointercapture")!=kinds.count("lostpointercapture") or kinds.count("gotpointercapture")>1:return False
  if "gotpointercapture" in kinds:
   gi=kinds.index("gotpointercapture");li=kinds.index("lostpointercapture")
   if not 0<gi<ui or not gi<li or (li<ui and name not in ("lost-capture","mouse-pen")) or (name=="lost-capture" and li>=ui):return False
   if li>ui and li!=len(kinds)-1:return False
  elif name=="lost-capture":return False
  if name=="mouse-pen" and not rows.index(d)<rows.index(pen[0])<rows.index(u):return False
  if any(v["raw"]!=a["raw"] or v["attempts"]!=a["attempts"] or v["writes"]!=a["writes"] for v in rows[:rows.index(u)+1]):return False
  if any(v["raw"]!=b["raw"] or v["writes"]!=b["writes"] or v["attempts"]!=b["attempts"] for v in rows[rows.index(u)+1:]):return False
  if any(x["reads"]>y["reads"] for x,y in zip(rows,rows[1:])):return False
  rb,ra=q["sourceBefore"],q["sourceAfter"]
  assert rb["sourceUUID"]==ra["sourceUUID"]==scene["sourceUUID"] and rb["sceneUUID"]==ra["sceneUUID"]==scene["sceneUUID"] and rb["cameraUUID"]==ra["cameraUUID"]==scene["cameraUUID"] and rb["meshes"]==ra["meshes"] and type(rb["frameSequence"]) is int and type(ra["frameSequence"]) is int and rb["frameSequence"]<=ra["frameSequence"]
  actual_motion=[v for v in rows if v["kind"] in ("pointerdown","pointerup","pointermove")]
  if any(not independent_mesh_owner_matches(v["ray"],rb) or not rb["frameSequence"]<=v["ray"]["frameSequence"]<=ra["frameSequence"] for v in actual_motion):return False
  if ordinary and any(not independent_mesh_owner_matches(z,rb) for z in q["projection"]["rows"]):return False
  moves=[v for v in mouse if v["kind"]=="pointermove"]
  if ordinary:
   if len(moves)!=int(q["tiny"]):return False
   all_motion=[d,*moves,u]
   if any(v["ray"]["hit"] is None or v["ray"]["hit"]["sourceNode"]!=q["node"] or v["ray"]["hit"]["uuid"]!=q["projection"]["nodeUUID"] or v["ray"]["hit"]["action"]!=(dict(type=action,p=None) if action else None) for v in all_motion):return False
  else:
   expected_moves={"passive-active":1,"active-passive":1,"drag-return":2,"resize-ABA":0,"view-reset":0,"lost-capture":2,"mouse-pen":0}
   if name not in expected_moves or len(moves)!=expected_moves[name]:return False
   pose="front" if name in ("passive-active","active-passive","mouse-pen") else "overview"
   for v in [d,*moves,*pen,u]:
    h=v["ray"]["hit"]
    if not h or h["action"]!=(dict(type=independent_gesture_action(pose,h["sourceNode"]),p=None) if independent_gesture_action(pose,h["sourceNode"]) else None):return False
   expected_nodes={"passive-active":("Front_upper_panel","Top_shell_overlay"),"active-passive":("Top_shell_overlay","Front_upper_panel"),"mouse-pen":("Front_upper_panel","Front_upper_panel")}
   want=expected_nodes.get(name)
   if want is not None and (d["ray"]["hit"]["sourceNode"],u["ray"]["hit"]["sourceNode"])!=want:return False
   if want is None and d["ray"]["hit"]["sourceNode"]!="Top_shell_overlay":return False
   if name in ("lost-capture","resize-ABA","view-reset") and u["ray"]["hit"]["sourceNode"]!="Top_shell_overlay":return False
  return True
 except (KeyError,TypeError,ValueError,IndexError,AssertionError):return False
for q in pointers:
 assert independent_native_gesture(q,True)
 exact_source_roster(q["sourceBefore"]);exact_source_roster(q["sourceAfter"])
 p=q["projection"];before=q["before"];after=q["after"];node=q["node"];button=q["button"];action=q["action"];n=q["pose"];opened=json.loads(before["raw"])["state"]["settings"]["cutaway"] and n in REVIEW;world=next(DW[i][0] for i,v in enumerate(D["nodes"]) if v.get("name")==node)
 assert closevec(p["worldMatrix"],world,1e-12) and closevec(p["world"],matrix_point(world,p["local"]),1e-12) and closevec(p["point"],project_point(world,p["viewMatrix"],p["projectionMatrix"],p["local"],p["rect"])[:2],1e-7) and independently_ordered_offsets(p["rows"],p["point"],.5)
 for z in p["rows"]:assert z["hit"]["uuid"]==p["nodeUUID"] and z["hit"]["sourceNode"]==node and z["hit"]["action"]==(dict(type=independent_gesture_action(n,node),p=None) if independent_gesture_action(n,node) else None);verify_native_ray(z,z["point"],node,opened,roster=q["sourceBefore"])
 gesture_events=q["native"];assert independent_event_times(gesture_events);d=next(v for v in gesture_events if v["kind"]=="pointerdown");u=next(v for v in gesture_events if v["kind"]=="pointerup");code={"left":0,"right":2,"middle":1}[button];buttons={"left":1,"right":2,"middle":4}[button]
 assert d["trusted"] is u["trusted"] is d["primary"] is u["primary"] is True and d["pointerId"]==u["pointerId"] and d["pointerType"]==u["pointerType"]=="mouse" and d["button"]==u["button"]==code and d["buttons"]==buttons and u["buttons"]==0 and d["target"]==u["target"]=="instrument"
 for v in [d,*[z for z in gesture_events if z["kind"]=="pointermove"],u]:assert v["ray"]["hit"]["uuid"]==p["nodeUUID"] and v["ray"]["hit"]["sourceNode"]==node and v["ray"]["hit"]["action"]==(dict(type=action,p=None) if action else None);verify_native_ray(v["ray"],[v["x"],v["y"]],node,opened,roster=q["sourceBefore"])
 if q["tiny"]:assert n in ("overview","tag") and button=="left" and action in ("cutaway","toggleGap") and d["ray"]["camera"]!=u["ray"]["camera"] and d["ray"]["camera"][2:]==u["ray"]["camera"][2:] and math.dist([d["x"],d["y"]],[u["x"],u["y"]])==1
 delta=int(action is not None and button=="left");assert after["raw"]==(append_input(before["raw"],action) if delta else before["raw"]) and after["writes"]==before["writes"]+delta and after["attempts"]==before["attempts"]+delta and before["held"]==after["held"] and q["bodyBefore"]==q["bodyAfter"]
 if button=="left":assert q["currentHit"]["uuid"]==p["nodeUUID"] and q["currentHit"]["action"]==(dict(type=action,p=None) if action else None)
 else:assert q["hitBefore"]==q["hitAfter"]
 assert before["scene"]["cover"]["uuid"]==after["scene"]["cover"]["uuid"] and before["scene"]["cover"]["world"]==after["scene"]["cover"]["world"] and before["scene"]["tag"]==after["scene"]["tag"]
 if action=="cutaway" and delta:assert before["scene"]["cover"]["visible"]!=after["scene"]["cover"]["visible"]
assert [q["node"] for q in pointers if q["tiny"]]==["Top_shell_overlay","Synthetic_demo_tag"]
motions=load("motions.json");assert [v["name"] for v in motions]==["passive-active","active-passive","drag-return","resize-ABA","view-reset","lost-capture","mouse-pen"]
for q in motions:
 assert independent_native_gesture(q,False)
 exact_source_roster(q["sourceBefore"]);exact_source_roster(q["sourceAfter"])
 a,b=q["before"],q["after"];gesture_events=q["native"];name=q["name"];assert a["raw"]==b["raw"] and a["writes"]==b["writes"] and a["attempts"]==b["attempts"] and a["held"]==b["held"] and a["scene"]["sourceUUID"]==b["scene"]["sourceUUID"] and independent_event_times(gesture_events)
 d=next(v for v in gesture_events if v["kind"]=="pointerdown");u=next(v for v in gesture_events if v["kind"]=="pointerup" and v["pointerType"]=="mouse");assert d["pointerId"]==u["pointerId"] and d["primary"] is u["primary"] is True and d["trusted"] is u["trusted"] is True
 opened=json.loads(a["raw"])["state"]["settings"]["cutaway"]
 for v in gesture_events:
  if v["kind"] in ("pointerdown","pointermove","pointerup") or (name=="resize-ABA" and v["kind"] in ("gotpointercapture","lostpointercapture")):
   h=v["ray"]["hit"];assert h and h["sourceNode"] in {x.get("name") for x in D["nodes"]};verify_native_ray(v["ray"],[v["x"],v["y"]],h["sourceNode"],opened,roster=q["sourceBefore"])
 if name in ("passive-active","active-passive"):
  assert d["ray"]["hit"]["sourceNode"]!=u["ray"]["hit"]["sourceNode"] and bool(d["ray"]["hit"]["action"])!=bool(u["ray"]["hit"]["action"])
  for v in (d,u):verify_native_ray(v["ray"],[v["x"],v["y"]],v["ray"]["hit"]["sourceNode"],roster=q["sourceBefore"])
 if name=="resize-ABA":
  z=q["observedResizes"];assert [v["css"] for v in z]==[[840,600],[800,600]] and [v["backing"] for v in z]==[[840,600],[800,600]] and z[0]["projection"]!=z[1]["projection"] and z[0]["sequence"]<z[1]["sequence"]
 if name=="drag-return":assert any(v["kind"]=="pointermove" and math.dist([v["x"],v["y"]],[d["x"],d["y"]])>5 for v in gesture_events)
 if name=="mouse-pen":
  mismatch=q["typeMismatch"];assert mismatch["before"]["raw"]==mismatch["after"]["raw"] and mismatch["before"]["writes"]==mismatch["after"]["writes"] and mismatch["before"]["attempts"]==mismatch["after"]["attempts"] and any(v["kind"]=="pointerup" and v["pointerType"]=="pen" and v["pointerId"]!=d["pointerId"] for v in gesture_events)
 else:assert q["hitBefore"]==q["hitAfter"] or name=="view-reset" and q["hitAfter"]=="No current selection in this view."
capture=load("native-capture-phases.json");ph=capture["phases"];assert capture["complete"] is True and [q["name"] for q in ph]==["beforeDown","afterDown","afterMove1","beforeRelease","afterRelease","afterMove2","beforeUp","afterUp"]
gesture_events=ph[-1]["native"];d,g,m1,l,m2,u=gesture_events;pid=d["pointerId"];base_cap=ph[0];scene=base_cap["scene"];pr=capture["projection"];start=capture["start"];moves=[[start[0]+1,start[1]],[start[0]+2,start[1]]]
assert capture["moves"]==moves and [v["kind"] for v in gesture_events]==["pointerdown","gotpointercapture","pointermove","lostpointercapture","pointermove","pointerup"] and independent_event_times(gesture_events)
assert all(type(v["hasCapture"]) is bool for v in ph[1:]) and [v["point"] for v in ph]==[start,start,moves[0],moves[0],moves[0],moves[1],moves[1],moves[1]] and [v["hasCapture"] for v in ph]==[None,True,True,True,False,False,False,False] and [len(v["native"]) for v in ph]==[0,1,3,3,3,5,5,6] and all(v["native"]==gesture_events[:len(v["native"])] for v in ph)
assert [[v["x"],v["y"]] for v in (d,m1,m2,u)]==[[f32(x),f32(y)] for x,y in [start,*moves,moves[-1]]] and g["observedTime"]<=ph[3]["observedTime"]<=ph[4]["observedTime"]<=l["observedTime"]<=ph[6]["observedTime"]<=u["observedTime"]
assert [d["button"],d["buttons"],m1["buttons"],m2["buttons"],u["button"],u["buttons"]]==[0,1,1,1,0,0]
assert pr["sourceUUID"]==scene["sourceUUID"] and pr["nodeUUID"]==scene["coverParts"]["Top_shell_overlay"]["uuid"] and independently_ordered_offsets(pr["rows"],start,.5)
for z in gesture_events:
 assert type(z["pointerId"]) is int and pid>=0 and z["pointerId"]==pid and z["trusted"] is z["primary"] is z["currentDocument"] is z["targetInstrument"] is True and z["pointerType"]=="mouse" and z["target"]=="instrument" and z["targetNode"]=="CANVAS" and type(z["button"]) is int and type(z["buttons"]) is int and valid_css_point([z["x"],z["y"]]) and all(type(z[k]) is str and z[k] and z[k]==scene[k] for k in ("sourceUUID","cameraUUID","sceneUUID")) and z["raw"]==base_cap["raw"] and z["writes"]==base_cap["counts"]["writes"] and z["attempts"]==base_cap["counts"]["attempts"]
 ray=z["ray"];assert type(ray["owned"]) is bool and ray["rect"]==[120,80,800,600] and len(ray["camera"])==4 and valid_css_point(ray["rect"][:2]) and all(type(a) in (int,float) and math.isfinite(a) for a in [*ray["camera"][0],*ray["camera"][1],ray["camera"][2],*ray["camera"][3]])
 if ray["hit"] is not None:assert all(type(ray["hit"][k]) is str and ray["hit"][k] for k in ("node","sourceNode","uuid")) and len(ray["hit"]["point"])==3 and all(type(a) in (int,float) and math.isfinite(a) for a in [*ray["hit"]["point"],ray["hit"]["distance"]]) and ray["hit"]["distance"]>=0
for z in (d,m1,m2,u):assert z["ray"]["hit"]["uuid"]==pr["nodeUUID"] and z["ray"]["hit"]["action"]==dict(type="cutaway",p=None);verify_native_ray(z["ray"],[z["x"],z["y"]],"Top_shell_overlay",roster=next(v["sourceBefore"] for v in motions if v["name"]=="lost-capture"))
held=base_cap["held"];assert len(held)==1 and held[0]["name"]==K and held[0]["mode"]=="exclusive" and type(held[0]["clientId"]) is str and held[0]["clientId"] and base_cap["authority"]=="Exclusive writer lease"
for z in ph:
 assert z["scene"]==scene and z["raw"]==base_cap["raw"] and z["authority"]==base_cap["authority"] and z["hit"]==base_cap["hit"] and z["held"]==held and z["counts"]["writes"]==base_cap["counts"]["writes"] and z["counts"]["attempts"]==base_cap["counts"]["attempts"] and z["ray"]["owned"] is True and z["ray"]["camera"]==z["camera"] and z["ray"]["hit"]["uuid"]==pr["nodeUUID"] and z["rect"]==[120,80,800,600] and z["backing"]==[800,600] and type(z["sequence"]) is int and z["sequence"]>=0
assert all(a["observedTime"]<=b["observedTime"] and a["sequence"]<=b["sequence"] and a["counts"]["reads"]<=b["counts"]["reads"] for a,b in zip(ph,ph[1:]))
for name,mixed in (("touch-multipointer.json",True),("touch-cancel.json",False)):assert independently_typed_touch(load(name),mixed)
g=load("native-pointer-guard.json");idle,active=g["idle"],g["active"];assert g["complete"] and g["errorsBefore"]==g["errorsAfter"]==0 and g["leaseBefore"]==g["leaseAfter"] and g["leaseBefore"][0]["name"]==K
assert idle["before"]==idle["after"] and idle["before"]["hasCapture"] is False and idle["before"]["id"]==123 and not idle["bubble"] and not idle["unrelated"] and [v["type"] for v in idle["rows"]]==["pointerdown","pointermove","pointerup","pointercancel"] and all(v["trusted"] is False and v["id"]==123 and v["target"]=="instrument" and v["current"]=="document" for v in idle["rows"])
native_down=active["nativeDown"];assert native_down["trusted"] and native_down["primary"] and active["before"]==active["after"] and active["before"]["hasCapture"] is True and active["before"]["id"]==native_down["pointerId"] and not active["bubble"] and active["unrelated"]==active["rows"][-2:] and [v["target"] for v in active["rows"]]==["instrument"]*4+["document"]*2 and all(v["trusted"] is False and v["id"]==native_down["pointerId"] for v in active["rows"])
guarded=[v for v in pointers if v["guardProbe"]];assert len(guarded)==1 and guarded[0]["node"]=="Run_marker" and guarded[0]["native"][0]==native_down and guarded[0]["before"]["raw"]==guarded[0]["after"]["raw"]==idle["before"]["raw"] and guarded[0]["bodyBefore"]==guarded[0]["bodyAfter"]
raws=load("browser-raw-rows.json");expected_raw=["initial","missing","missing-open","full-unrun","full-open","full-closed",*[f"replacement-{i}" for i in range(1,7)],"cap-terminal","replacement-7","replacement-8","actual-reload","reader","narrow","gl-restored","replacement-9","poison-second","held-positive"]
assert [v["name"] for v in raws]==expected_raw
def original_science(r,s):
 assert r["schema"]=="bts.openephys.gen3.synthetic-runtime-diagnostic.v1" and r["reviewRevision"]==s["revision"] and r["replayRequestRevision"]==s["replayRevision"] and r["replayCount"]==s["replayCount"] and r["settings"]==s["settings"] and r["archiveDefaultExact"] is True and not any(r["flags"].values()) and r["error"] is None
 if s["replayRevision"] is None:assert r["record"] is None and r["csv"] is None;return []
 d=r["record"];m=s["settings"]["missing"];assert d["receivedBlocks"]==["blk-"+str(x) for x in ([2,0,3] if m else [2,0,3,1])] and d["channelIds"]==["A","B"] and d["gapSampleCount"]==(4 if m else 0) and d["markers"]==[dict(id="edge-01",line="M1",edge="rising",counter=1010,zeroBasedSample=10,timeS=.01,inGap=False)] and len(d["samples"])==16
 for i,z in enumerate(d["samples"]):
  gap=m and 4<=i<8;assert z==dict(counter=1000+i,timeS=i/1000,blockId=None if gap else "blk-"+str(i//4),valuesMv=None if gap else [i,100+i])
 assert d["clock"]==dict(firstCounter=1000,lastCounter=1015,indexOrigin="firstCounter",relativeTimeUnit="s") and d["gaps"]==([dict(counterStart=1004,counterEnd=1007,timeStartS=.004,missingSampleCount=4)] if m else [])
 if m:assert d==json.loads((dist/"equipment/10-10/example-replay.json").read_text()) and r["csv"]==(dist/"equipment/10-10/example-replay.csv").read_text()
 assert "1010,0.01,10,110,0,edge-01\n" in r["csv"] and ("1004,0.004,,,1,\n" if m else "1004,0.004,4,104,0,\n") in r["csv"]
 return [[str(v["counter"]),format(v["timeS"],".3f"),*[str(x) for x in (v["valuesMv"] if v["valuesMv"] is not None else ["—","—"])]] for v in d["samples"]]
for q in raws:
 s=json.loads(q["raw"]);assert s["state"]==q["state"] and (q["savedRaw"] is None or q["savedRaw"]==q["raw"]) and len(s["journal"])==s["state"]["revision"] and "record" not in s
 d=load(q["diagnosticFile"]);assert q["capture"]==(d["record"] is not None) and q["table"]==original_science(d,s["state"])
assert next(q for q in raws if q["name"]=="cap-terminal")["raw"]==content("fixture-cap-terminal.json").decode()
chart_rows=load("charts.json");assert [q["name"] for q in chart_rows]==["missing-dark","missing-light","full-dark","full-light","narrow-dark","narrow-light","narrow320-dark","narrow320-light"]
for q in chart_rows:
 a,b=q["captureBefore"],q["captureAfter"];assert a==b and a["dpr"]==a["visualScale"]==1 and a["scroll"]==a["pageOffset"];x,y,w,h=a["rect"];sx,sy=a["scroll"];edges=[math.floor(x+sx),math.floor(y+sy),math.ceil(x+sx+w),math.ceil(y+sy+h)]
 image=check_png(q["png"]);assert edges==q["absoluteClipEdges"] and image.size==(edges[2]-edges[0],edges[3]-edges[1]) and q["rawBefore"]==q["rawAfter"] and q["writesBefore"]==q["writesAfter"] and q["view"][:2]==[0,0] and q["view"][3]==280 and q["visualFailures"]==[]
 W=q["view"][2];cell=(W-52)/16;xc=lambda k:28+(k+.5)*cell;state=json.loads(q["rawBefore"])["state"];gap=state["settings"]["missing"];r=q["record"];assert r["gapSampleCount"]==(4 if gap else 0) and q["revision"]==state["replayRevision"] and len(r["samples"])==16
 expected_ticks=[0,8,15] if W<300 else [0,4,8,12,15];texts=q["text"];assert [v["text"] for v in texts]==["Original counter replay","A · 0–15 mV","B · 100–115 mV",*[str(1000+k) for k in expected_ticks],"Original sample counter","Marker 1010 · 0.010 s"] and [v["x"] for v in texts[3:-2]]==[xc(k) for k in expected_ticks]
 dots=[];curves=[];rects=[];lines=[]
 for k,top,bottom in [(0,44,104),(1,145,205)]:
  ch="AB"[k];chunks=([range(4),range(8,16)] if gap else [range(16)])
  if gap:rects.append(dict(cls="gap-zone",x=28+4*cell,y=top,width=4*cell,height=60))
  for f in (0,.5,1):lines.append(dict(cls="plot-grid",x1=28,x2=W-24,y1=top+60*f,y2=top+60*f))
  lines.append(dict(cls="marker-line",x1=xc(10),x2=xc(10),y1=top,y2=bottom))
  for chunk in chunks:
   points=[[xc(i),bottom-i/15*60] for i in chunk];curves.append(dict(cls="channel-"+ch,points=points));dots.extend(dict(cls="dot-"+ch,x=x0,y=y0,r=2.4) for x0,y0 in points)
 lines.append(dict(cls="plot-axis",x1=28,x2=W-24,y1=211,y2=211))
 def same(a,b,tol=1e-8):
  if type(a) in (int,float):return type(b) in (int,float) and abs(a-b)<=tol
  if type(a) is list:return type(b) is list and len(a)==len(b) and all(same(x,y,tol) for x,y in zip(a,b))
  if type(a) is dict:return a.keys()==b.keys() and all(same(v,b[k],tol) for k,v in a.items())
  return a==b
 assert same(dots,q["dots"]) and same(lines,q["lines"]) and same(rects,q["rectangles"]) and same(curves,q["curves"],.0001)
 for i,v in enumerate(texts):
  x,y,w,h=v["screen"];box=[math.floor(x+sx-edges[0]),math.floor(y+sy-edges[1]),math.ceil(x+w+sx-edges[0]),math.ceil(y+h+sy-edges[1])]
  assert box==v["inkBox"] and 0<=box[0]<box[2]<=image.width and 0<=box[1]<box[3]<=image.height and v["font"]==("17px" if i==0 else "14px") and v["weight"]==("700" if 3<=i<len(texts)-2 else "400")
  crop=image.crop(box);rgb=[int(a) for a in __import__("re").findall(r"\d+",v["fill"])[:3]];hits=[(x,y) for y in range(crop.height) for x in range(crop.width) if max(abs(a-b) for a,b in zip(crop.getpixel((x,y)),rgb))<=30];assert len(hits)==v["inkCount"] and max(y for _,y in hits)-min(y for _,y in hits)+1==v["inkHeight"]>=7
 for i,a in enumerate(texts):
  ax,ay,aw,ah=a["screen"]
  for b in texts[i+1:]:
   bx,by,bw,bh=b["screen"];assert min(ax+aw,bx+bw)<=max(ax,bx) or min(ay+ah,by+bh)<=max(ay,by)
layouts=load("layouts.json");assert [v["name"] for v in layouts]==["desktop-initial","narrow-dark","narrow-light","narrow320-dark","narrow320-light"] and all(v["client"]==v["scroll"] and v["body"]<=v["client"] and v["x"]==0 and v["fonts"]=="loaded" for v in layouts)
FOOTER_TEXT=("Build the Simulation / Instrument 10-10","Documentary and synthetic mathematics only · No operational or physical validation")
def independent_footer_source_font(q):
 # Exact new approved source size; this must come from each actual current
 # native computed span, not a reconstructed old actual footer receipt.
 return type(q["items"]) is list and len(q["items"])==2 and tuple(v["text"] for v in q["items"])==FOOTER_TEXT and all(type(v.get("fontSize")) is str and v["fontSize"]=="14px" and type(v.get("font")) is str and v["font"]=='"BTS Gothic", sans-serif' for v in q["items"])
def independent_footer_pixels(q,full):
 # Complete exact original text roster and every actual non-space Range;
 # no OCR or claim of all font glyphs. Compare only these bound native
 # text pixel regions against actual source-family computed ink.
 def finite_box(r):return type(r) is list and len(r)==4 and all(type(v) in (int,float) and math.isfinite(v) for v in r)
 assert q["theme"] in ("dark","light") and type(q["client"]) is int and q["scroll"]==q["client"] and q["body"]<=q["client"] and q["viewport"][0] in (320,390) and q["viewport"][1]==844 and 0<q["client"]<=q["viewport"][0] and q["dpr"]==q["visualScale"]==1 and q["scrollX"]==0 and full.size==tuple(q["viewport"])
 assert finite_box(q["rect"]);x,y,w,h=q["rect"];bottom=y+h;assert 0<=x<x+w<=q["client"] and 0<=y<bottom and y<844
 assert len(q["items"])==2 and tuple(v["text"] for v in q["items"])==FOOTER_TEXT
 # Native integer scroll may leave strictly less than one CSS pixel of
 # trailing nontext footer padding past the viewport. No text/span/Range
 # may cross the native viewport, nor may an arbitrary viewport clip pass.
 trailing=max(0,bottom-844)
 if trailing:
  sy=q["scrollY"];assert 0<trailing<1 and type(sy) is int and sy>=0 and q["visualOffset"]==[0,0]
  body_rect=[0,-sy,q["client"],bottom+sy];body_client=[0,-sy,q["client"],844+sy];root_client=[0,0,q["client"],844]
  for item in q["items"]:
   span,footer,body,root=item["ancestors"]
   assert [a["node"] for a in (span,footer,body,root)]==["SPAN","FOOTER","BODY","HTML"] and span["rect"]==item["rect"] and footer["rect"]==q["rect"] and body["rect"]==root["rect"]==body_rect and body["clientRect"]==body_client and root["clientRect"]==root_client and root["scroll"]==[0,sy]
 # Keep the original exact rectangle for source and Range containment.
 # Clip only the final nontext raster edge to the actual existing PNG.
 for item in q["items"]:
  boxes=[item["rect"],item["contentRect"],*item["lineRects"],*[r["rect"] for r in item["rows"]]]
  assert all(finite_box(v) and 0<=v[0]<v[0]+v[2]<=q["client"] and 0<=v[1]<v[1]+v[3]<=844 for v in boxes)
 viewport_intersection=[x,y,x+w,min(bottom,844)];cp=[math.floor(x),math.floor(y),math.ceil(x+w),math.ceil(min(bottom,844))];crop=full.crop(cp)
 rows=[];failed=[];used=set();raster_used=set();prior_span=None;line_receipts=[]
 for item in q["items"]:
  assert item["display"]=="block" and type(item["font"]) is str and item["font"]=='"BTS Gothic", sans-serif' and item["visibility"]=="visible" and item["opacity"]=="1" and item["transform"]=="uppercase" and item["direction"]=="ltr" and item["writingMode"]=="horizontal-tb" and finite_box(item["rect"]) and finite_box(item["contentRect"])
  assert item["paddingBorder"]==[0,0,0,0,0,0,0,0] and item["contentRect"]==item["rect"]
  sx,sy,sw,sh=item["contentRect"];assert x<=sx<sx+sw<=x+w and y<=sy<sy+sh<=y+h
  # Exact original normal-flow display:block siblings occupy separate
  # ordered source spans of the same available measure.
  if prior_span:
   px,py,pw,ph=prior_span;assert sx==px and sw==pw and py+ph<=sy
  prior_span=item["contentRect"]
  text=item["text"];rr=item["rows"];want=[(i,c) for i,c in enumerate(text) if not c.isspace()]
  assert [(v["i"],v["char"]) for v in rr if not v["char"].isspace()]==want and all(type(v["i"]) is int and 0<=v["i"]<len(text) and v["char"]==text[v["i"]] and finite_box(v["rect"]) for v in rr) and [v["i"] for v in rr]==sorted(set(v["i"] for v in rr))
  # Native whole original text Range provides actual line rectangles.
  # Tie the complete ordered individual Range geometry to their extent.
  lines=item["lineRects"];assert type(lines) is list and lines and all(finite_box(v) for v in lines)
  byline=[[] for _ in lines];prior_line=None;perindex={}
  for line in lines:
   lx,ly,lw,lh=line;assert sx<=lx<lx+lw<=sx+sw and sy<=ly<ly+lh<=sy+sh
   if prior_line:assert prior_line[1]+prior_line[3]<=ly
   prior_line=line
  for v in rr:
   vx,vy,vw,vh=v["rect"];assert vw>0 and vh>0
   owners=[i for i,(lx,ly,lw,lh) in enumerate(lines) if lx<=vx and vx+vw<=lx+lw+1e-6 and ly<=vy and vy+vh<=ly+lh+1e-6]
   assert len(owners)==1;byline[owners[0]].append(v)
  assert [v["i"] for group in byline for v in group]==[v["i"] for v in rr]
  for li,(line,group) in enumerate(zip(lines,byline)):
   assert group and any(not v["char"].isspace() for v in group)
   lx,ly,lw,lh=line;rects=[v["rect"] for v in group];assert abs(min(v[0] for v in rects)-lx)<1e-6 and abs(max(v[0]+v[2] for v in rects)-(lx+lw))<1e-6
   centers=[v[0]+v[2]/2 for v in rects];assert all(a<b for a,b in zip(centers,centers[1:])) and all(a[0]<=b[0] for a,b in zip(rects,rects[1:]))
   line_receipts.append(dict(text=text,line=li,rect=line,indices=[v["i"] for v in group]))
   # Native per-character range overlap and kerning remain allowed.
   # Partition raster witness columns at neighboring measured centers.
   # A single pixel cannot witness more than one glyph on the same line.
   edges=[lx,*[(a+b)/2 for a,b in zip(centers,centers[1:])],lx+lw]
   for j,v in enumerate(group):perindex[v["i"]]=(li,edges[j],edges[j+1],ly,ly+lh)
  rgb=(196,181,157) if q["theme"]=="dark" else (105,88,65);background=(37,35,31) if q["theme"]=="dark" else (239,232,217);assert item["color"]=="rgb(%d, %d, %d)"%rgb and q["bodyBackground"]=="rgb(%d, %d, %d)"%background
  assert [v["node"] for v in item["ancestors"]]==["SPAN","FOOTER","BODY","HTML"] and all(finite_box(v["rect"]) and finite_box(v["clientRect"]) and type(v["scroll"]) is list and len(v["scroll"])==2 and all(type(a) in (int,float) and math.isfinite(a) for a in v["scroll"]) and type(v["viewportClip"]) is bool and v["viewportClip"] is (v["node"]=="HTML") and v["visibility"]=="visible" and v["display"]!="none" and v["opacity"]=="1" and v["clipPath"]=="none" and v["overflowX"] in ("visible","clip","hidden","scroll","auto") and v["overflowY"] in ("visible","clip","hidden","scroll","auto") for v in item["ancestors"])
  prior=None
  for v in rr:
   if v["char"].isspace():continue
   x0,y0,ww,hh=v["rect"];assert ww>0 and hh>0
   r0=tuple(v["rect"]);assert r0 not in used;used.add(r0)
   assert sx<=x0<x0+ww<=sx+sw and sy<=y0<y0+hh<=sy+sh
   # Native Range geometry is not a glyph ink bounding box. Adjacent
   # ranges may overlap at an edge; only ordinal line progression and
   # distinct region identity are required. A wrapped line advances Y.
   if prior:
    px,py,pw,ph=prior
    same_line=min(y0+hh,py+ph)>max(y0,py)
    if same_line:assert x0>=px and x0+ww/2>px+pw/2
    else:assert y0>=py+ph
   prior=r0
   box=[math.floor(x0),math.floor(y0),math.ceil(x0+ww),math.ceil(y0+hh)]
   assert tuple(box) not in raster_used;raster_used.add(tuple(box))
   li,left,right,top,bottom=perindex[v["i"]]
   owned_cols=[i for i in range(box[0],box[2]) if left<=i+.5<right and x0<=i+.5<x0+ww];owned_rows=[j for j in range(box[1],box[3]) if top<=j+.5<bottom and y0<=j+.5<y0+hh]
   valid=x<=x0<x0+ww<=x+w and y<=y0<y0+hh<=y+h and 0<=box[0]<box[2]<=full.width and 0<=box[1]<box[3]<=full.height
   for ancestor in item["ancestors"]:
    ax,ay,aw,ah=ancestor["clientRect"];assert not ancestor["viewportClip"] or (ax,ay,aw,ah)==(0,0,q["client"],q["viewport"][1])
    if ancestor["overflowX"]!="visible":valid=valid and ax<=x0<x0+ww<=ax+aw
    if ancestor["overflowY"]!="visible":valid=valid and ay<=y0<y0+hh<=ay+ah
   count=background_count=owned_ink=0
   if valid:
    im=full.crop(box);pixels=list(im.getdata());count=sum(max(abs(a-b) for a,b in zip(px,rgb))<=45 for px in pixels);background_count=sum(max(abs(a-b) for a,b in zip(px,background))<=12 for px in pixels)
    owned_ink=sum(max(abs(a-b) for a,b in zip(full.getpixel((i,j)),rgb))<=45 for i in owned_cols for j in owned_rows)
   rows.append(dict(text=text,index=v["i"],char=v["char"],line=li,box=box,visible=bool(valid),inkPixels=count,backgroundPixels=background_count,ownedColumns=owned_cols,ownedRows=owned_rows,ownedInkPixels=owned_ink))
   if not valid or count<1 or background_count<1 or owned_ink<1:failed.append([text,v["i"],"clipped or missing distinct source-color text pixels"])
 from PIL import ImageStat
 dev=ImageStat.Stat(crop).stddev
 if max(dev)<=5:failed.append(["footer variation"])
 return dict(cropBox=cp,viewportIntersection=viewport_intersection,trailingNontextClipCssPx=trailing,stddev=dev,textPixels=rows,lineReceipts=line_receipts,failed=failed,passed=not failed)
footers=load("footers.json");assert [v["name"] for v in footers]==["narrow-dark","narrow-light","narrow320-dark","narrow320-light"]
for q in footers:
 a,b=q["before"],q["after"];n=q["name"];assert independent_writer_bracket(a,b) and q["rawBefore"]==q["rawAfter"]==a["raw"]==b["raw"] and q["writesBefore"]==q["writesAfter"]==a["writes"]==b["writes"] and a["attempts"]==b["attempts"] and a["identity"]==b["identity"]=="OEPS-9029 · synthetic review R"+str(json.loads(a["raw"])["state"]["revision"]) and q["theme"]==n.rsplit("-",1)[1] and q["viewport"][0]==(320 if "320" in n else 390) and q["visualOffset"]==[0,0]
 receipt=load(n+"-footer-native-before-validation.json");assert receipt["before"]==a and receipt["after"]==b and receipt["fullFile"]==q["fullFile"] and receipt["fullSHA"]==q["fullSHA"] and receipt["layoutBefore"]==receipt["layoutAfter"]==q["layoutAfter"]
 after=q["layoutAfter"];assert independent_footer_source_font(q) and independent_footer_source_font(after) and set(after)=={"client","scroll","body","bodyBackground","rect","theme","viewport","dpr","visualScale","scrollX","scrollY","visualOffset","items"} and all(q[k]==v for k,v in after.items())
 assert q["fullFile"]==n+"-footer-viewport.png" and q["file"]==n+"-footer.png" and sha(content(q["fullFile"]))==q["fullSHA"] and sha(content(q["file"]))==q["sha256"]
 full_encoded=Image.open(file(q["fullFile"]));assert full_encoded.format=="PNG" and full_encoded.size==tuple(q["viewport"]);full=full_encoded.convert("RGB");proof=independent_footer_pixels(q,full);crop=full.crop(proof["cropBox"]);encoded=Image.open(file(q["file"]))
 assert proof["passed"] is True and proof==q["textProof"] and list(crop.size)==q["image"] and encoded.format=="PNG" and encoded.size==crop.size and q["stddev"]==proof["stddev"] and exact_encoded_crop(content(q["file"]),crop)
same=load("narrow320-same-document.json");assert same["before"]==same["after"]
files=load("native-files.json");actual=[q for q in files if "uniquePath" in q];assert [q["name"] for q in actual]==["fixture-nominal.json"]*3+["invalid-extra.json","invalid-bom.json","fixture-shifted.json","fixture-repeated.json","fixture-twice.json","fixture-cap-closed.json","fixture-cap.json","fixture-nominal.json","fixture-nominal.json","fixture-nominal.json","fixture-nominal.json","fixture-nominal.json"]
assert len({q["uniquePath"] for q in actual})==len(actual)==15 and len(files)==16
for q in actual:
 b=content(q["uniquePath"]);assert len(b)==q["bytes"] and sha(b)==q["fileSHA"] and [v["type"] for v in q["events"]]==["input","change"] and all(v["trusted"]!=q["synthetic"] and v["target"]=="session-file" and len(v["files"])==1 and v["files"][0]["size"]==len(b) and v["files"][0]["sha256"]==q["fileSHA"] and (v["codes"] is None or all(type(u) is int and 0<=u<=65535 for u in v["codes"])) for v in q["events"]) and q["events"][0]["codes"]==q["events"][1]["codes"] and q["events"][0]["writes"]==q["events"][1]["writes"]
bad=next(q for q in files if q["name"]=="malformed-numeric-units");assert bad["units"]==[98,97,100,0xd800,0,0xdc00,0xffff] and content(bad["file"])==b"".join(x.to_bytes(2,"little") for x in bad["units"])
reps=load("replacements.json");assert [q["name"] for q in reps]==["initial","shifted","repeated","twice","cap-closed","cap","initial","nominal","nominal"]
for q in reps:
 a,b=q["immediate"],q["nextRAF"];expected=content("fixture-"+q["name"]+".json").decode();assert a["raw"]==b["raw"]==expected and a["writes"]==b["writes"]==q["writesBefore"]+1 and a["attempts"]==b["attempts"] and a["scene"]["sourceUUID"]==b["scene"]["sourceUUID"]==q["before"]["sourceUUID"] and a["scene"]["historyUUID"]==b["scene"]["historyUUID"]==q["before"]["historyUUID"]
 for n in ("cover","tag"):assert a["scene"][n]["uuid"]==b["scene"][n]["uuid"]==q["before"][n]["uuid"] and a["scene"][n]["world"]==b["scene"][n]["world"]==q["before"][n]["world"]
 assert a["scene"]["cover"]["visible"]==b["scene"]["cover"]["visible"]==(not json.loads(expected)["state"]["settings"]["cutaway"])
for q in load("exports.json"):
 b=content(q["file"]);assert sha(b)==q["sha256"] and q["rawBefore"]==q["rawAfter"]
 if q["kind"]=="original exact archive":assert b==(dist/"equipment/10-10/example-replay.json").read_bytes()
 elif q["kind"]=="runtime diagnostic":assert json.loads(b)["schema"]=="bts.openephys.gen3.synthetic-runtime-diagnostic.v1" and json.loads(b)["canonicalInput"]==q["rawBefore"] and not any(json.loads(b)["flags"].values())
 elif q["kind"]=="current synthetic CSV":assert b.decode()==load("full-closed-diagnostic.json")["csv"]
 else:assert q["kind"]=="canonical input" and b.decode()==q["rawBefore"]
theme=load("theme-proof.json");assert len(theme)==3
for q in theme[:2]:
 e=q["evidence"];assert e["callbacks"] and e["held"] and e["passive"]["reviewVisible"] and independently_visible_svg(e["passive"],True)
 for cb in e["callbacks"]:
  b=[x for x in e["boundary"] if x["callbackId"]==cb["id"]];u=[x for x in e["underlying"] if x["callbackId"]==cb["id"]];assert len(b)==len(u)==1 and b[0]["returned"] is True and cb["sequenceAfter"]==cb["sequenceBefore"]+1 and b[0]["after"]["reads"]==b[0]["before"]["reads"]+1 and independently_visible_svg(b[0]["before"],True) and independently_visible_svg(b[0]["after"],True) and independently_visible_svg(u[0],True)
q=theme[2];d=q["drift"];e=q["evidence"];assert q["name"]=="stale-controlled-actual-peer" and d["sequence"]==e["sequence"] and e["held"]==[] and not [x for x in e["underlying"] if x["callbackId"] is not None] and d["passive"]["reviewVisible"] and e["passive"]["canvasHeld"] and not e["passive"]["reviewVisible"] and q["firstPublicGetters"]["snapshot"] is None and independently_visible_svg(q["pre"]["passive"],True) and independently_visible_svg(d["passive"],True) and independently_visible_svg(e["passive"],False) and independently_visible_svg(q["firstPublicGetters"]["passive"],False)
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
assert initial==(dist/SOLVER.lstrip("/")).read_bytes() and modified==base64.b64decode(v["base64"],validate=True)==bytes([initial[0]^1])+initial[1:] and len(initial)==len(modified)==5429 and sha(initial)==SOLVER_SHA and sha(modified)==v["sha256"]==q["appDigestResult"]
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
  a=q["after"];z=a["scene"];assert not a["held"] and a["writes"]==0 and a["attempts"]==int(q["name"]=="quota-refusal") and z["identity"]==z["mark"]==z["custody"]=="Unknown saved state" and not z["reviewVisible"] and z["cover"]["visible"] is True and not z["historyVisible"] and independently_visible_svg(z,False) and z["reportRows"]==z["journalRows"]==0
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
   assert b["url"]==b["path"] and b["url"].startswith("blob:"+base+"/") and b["resourceType"]=="script" and len(raw)==5429 and sha(raw)==SOLVER_SHA and b["contentType"]=="text/javascript" and b["contentLength"] in (None,"5429") and b["exact"] and b["representation"]=="exact" and "orbitRawCounterpart" not in b
   assert b["url"] not in blobbody;blobbody[b["url"]]=(current,b);expected=(dist/"equipment/10-10/replay.mjs").read_bytes()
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
 for mapping,keys in ((a["request"]["headers"],(*CONDITIONAL,"referer","sec-fetch-dest","sec-fetch-mode","sec-fetch-site")),(r["headers"],(*headers,"content-range"))):
  for k in keys:hdr(mapping,k)
 assert hdr(r["headers"],"content-range") is None
 if flag:
  for k in ("referer","sec-fetch-dest","sec-fetch-mode","sec-fetch-site"):hdr(req[0]["record"]["headers"],k)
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
def hdr(d,k):
 assert type(d) is dict and all(type(a) is str for a in d)
 selected=[v for a,v in d.items() if a.casefold()==k]
 assert len(selected)<=1 and all(type(v) is str for v in selected),(k,selected)
 return selected[0] if selected else None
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
  raw_fields={k:hdr(req["headers"],h) for k,h in (("referer","referer"),("fetchDest","sec-fetch-dest"),("fetchMode","sec-fetch-mode"),("fetchSite","sec-fetch-site"))};assert all(sum(v.lower()==h for v in req["headers"])<=1 for h in (*CONDITIONAL,"referer","sec-fetch-dest","sec-fetch-mode","sec-fetch-site")) and all(v is None or v==fields[k] for k,v in raw_fields.items())
  exact=dict(rawRequestFields=raw_fields,nativeRequestFields=fields,requestWallTime=cdp_request["wallTime"],responseWallTimeMs=r["responseTime"],url=u,type=cdp_request["type"],method="GET",status=200,headers=observed,cdpRequestId=rid,pwRequestId=v["requestId"],frameId=anchor["frameId"],loaderId=anchor["loaderId"],documentURL=anchor["url"],initiator=cdp_request.get("initiator"),events=[x["sequence"] for x in events]);assert all(candidate[0][k]==w for k,w in exact.items());check_cdp_transport(events,rows,rid,candidate[0],False);check_native_cdp_body(candidate[0],v,z["label"])
  paired.add(v["requestId"])
  if u==base+SOLVER:
   s=z["solver"];assert s["requestId"]==rid and s["pwRequestId"]==v["requestId"] and s["initiator"]==cdp_request.get("initiator") and s["body"]==candidate[0]["nativeBody"]
   stack=s["initiator"].get("stack") if isinstance(s["initiator"],dict) else None;found=[]
   while isinstance(stack,dict):
    found.extend(f for f in stack.get("callFrames",[]) if f.get("url")==base+"/equipment-prototypes/10-10/current/session.mjs" and f.get("functionName")=="verified");stack=stack.get("parent")
   assert found and s["verifiedInitiatorFrame"]==found[0]
   assert s["body"]["expectedSHA"]==v["expectedSHA"];solver_docs.add((z["label"],anchor["frameId"],anchor["loaderId"]))
 if base+SOLVER not in expected:assert z["solver"] is None
 blobs_pw=[v for v in pw["bodies"] if v["path"].startswith("blob:")];assert len(blobs_pw)==int(pw["wantBlob"])
 if not blobs_pw:assert z["module"] is None;continue
 v=blobs_pw[0];m=z["module"];url=v["url"];assert m["url"]==url and m["pwRequestId"]==v["requestId"] and m["frameId"]==anchor["frameId"] and m["loaderId"]==anchor["loaderId"] and m["documentURL"]==anchor["url"] and m["sourceBytes"]==5429 and m["sourceSHA"]==SOLVER_SHA and content(m["sourcePath"])==content(v["bodyPath"])==(dist/SOLVER.lstrip("/")).read_bytes()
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
  assert [x["event"] for x in ev]==["Network.requestWillBeSent","Network.responseReceived","Network.loadingFinished"] and response["requestId"]==rid and start["request"]["method"]=="GET" and start["type"].lower()==response["type"].lower()=="script" and response["response"]["url"]==url and response["response"]["status"]==200 and all(q.get("frameId") in (None,"",anchor["frameId"]) and q.get("loaderId") in (None,"",anchor["loaderId"]) for q in (start,response)) and start.get("documentURL") in (None,"",anchor["url"]) and hdr(response["response"]["headers"],"content-type")=="text/javascript" and hdr(response["response"]["headers"],"content-length") in (None,"5429") and all(hdr(response["response"]["headers"],k) is None for k in ("content-encoding","location")) and not any(response["response"].get(k,False) for k in ("fromDiskCache","fromServiceWorker","fromPrefetchCache"))
  assert all(m["network"][kk]==vv for kk,vv in dict(cdpRequestId=rid,events=[x["sequence"] for x in ev],requestFrameId=start.get("frameId"),requestLoaderId=start.get("loaderId"),requestDocumentURL=start.get("documentURL"),responseFrameId=response.get("frameId"),responseLoaderId=response.get("loaderId"),status=200,responseHeaders=response["response"]["headers"]).items());check_cdp_transport(ev,rows,rid,m["network"],True);nb=m["nativeNetworkBody"];assert content(nb["path"])==content(m["sourcePath"]) and nb["bytes"]==5429 and nb["sha256"]==SOLVER_SHA;expected_script_network.extend([(z["label"],url,"Network.requestWillBeSent",rid,ev[0]["sequence"]),(z["label"],url,"Network.responseReceived",rid,ev[1]["sequence"])])
 else:
  assert m["networkObserved"] is False and m["network"] is None and m["nativeNetworkBody"] is None;absent_modules.add(url)
 modules.add(url)
actual_icon_starts={(x["page"],x["record"]["requestId"]) for x in cdp if x["event"]=="Network.requestWillBeSent" and x["record"]["request"]["url"]==base+FAVICON};actual_icon_responses={(x["page"],x["record"]["requestId"]) for x in cdp if x["event"]=="Network.responseReceived" and x["record"]["response"]["url"]==base+FAVICON}
assert actual_icon_starts==actual_icon_responses==set(icons) and {x["httpOrdinal"] for x in server if x["url"]==base+FAVICON}=={x["serverReceipt"]["httpOrdinal"] for x in icons.values()} and len(icons)==summary["autoFaviconReceipts"]
assert load("cdp-auto-icons.json")==[dict(page=k[0],**v) for k,v in icons.items()]
assert paired=={b["requestId"] for b in pw_requests if not b["url"].startswith("blob:")} and len(solver_docs)==len(solvers) and len(modules)==20
blobs=load("blob-pages.json");doc_ids=set();urls=set()
for q in blobs:
 assert (not q["bitmaps"] or bitmap_valid(q["bitmaps"])) and q["url"]==base+ENTRY and len(q["module"])<=1 and q["fetches"]==len(q["source"])
 keys=[k for k in solvers if k[0]==q["page"] and k[2]==q["ordinal"]]
 if q["page"] in ("denied-read","denied-accessor"):assert q["fetches"]==0 and not keys and not q["module"];continue
 assert q["fetches"]==1 and len(keys)==1 and source_headers(q["source"][0]);k=keys[0];doc_ids.add(k);src=solvers[k];h=q["source"][0]
 assert src["url"]==h["url"] and src["status"]==h["status"] and src["contentType"]==h["contentType"] and src["contentLength"]==h["contentLength"] and src["cacheControl"]==h["cache"] and src["contentEncoding"]==h["contentEncoding"] and src["location"]==h["location"]
 assert set(x["url"] for x in q["all"])==set(q["revokes"])
 for x in q["module"]:
  assert x["bytes"]==5429 and x["sha256"]==SOLVER_SHA and x["url"] in q["revokes"] and x["url"] in blobbody and blobbody[x["url"]][0]==k;urls.add(x["url"])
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
 records=[(x["page"],x["record"]["requestId"]) for x in cdp if x["event"]==event];extra_flags=set()
 for z in (load(q["name"]) for q in crecs):
  m=z.get("module")
  if m and m["networkObserved"]:
   net=m["network"];assert type(net["extras"]["hasExtraInfo"]) is bool
   if net["extras"]["hasExtraInfo"]:extra_flags.add((z["label"],net["cdpRequestId"]))
 assert len(records)==len(set(records)) and set(records)==expected_http|expected_icon|extra_flags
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
print(json.dumps({"independentActualEvidence":True,"nativeHTTP":len(expected_http),"nativeBlobModules":len(modules),"nativeAutomaticIcons":len(icons),"actualCanonicalRows":len(raws),"actualNativeDocuments":len(docmap),"actualHostPreactions":len(actions),"originalHistoricalMatrices":143,"metricPairs":22,"nativeSourcePointers":18,"qualifiedMeasurements":0,"scope":"standalone inert synthetic counter replay only"}))
