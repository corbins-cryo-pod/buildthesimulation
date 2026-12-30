"""Independent read-only verifier for actual Countess native evidence. No acceptance from anticipated data."""
from pathlib import Path
from PIL import Image,ImageDraw
import argparse,json,hashlib,math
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
def center(card,i):
 x,y=([(8,6),(28,6),(8,19),(29,20)] if card=="isolated" else [(8,6),(13,6),(8,19),(29,20)])[i]
 return [.254+(x+2.5-24)*.003,.0618,.045+(y+2.5-16)*.003]
COLORS=[[38,35,30],[215,185,130],[108,166,157],[169,144,201],[211,136,115]]
def raster(card):
 ids=[1,2,3,4] if card=="isolated" else [1,1,2,3]
 centers=[(8,6),(28,6),(8,19),(29,20)] if card=="isolated" else [(8,6),(13,6),(8,19),(29,20)]
 q=[0]*1536
 for (x,y),v in zip(centers,ids):
  for dx in range(5):
   for dy in range(5):assert q[(y+dy)*48+x+dx]==0;q[(y+dy)*48+x+dx]=v
 return bytes(c for g in q for c in COLORS[g]+[255])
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
ENTRY="/equipment-prototypes/07-07/current/index.html"
SOLVER="/equipment/07-07/count-board.mjs"
SOLVER_SHA="c5591be58e36e1a237c82d7e2e5245c2bf5ad517a857972a45633c7c97609a97"
ORBIT="/vendor/three/OrbitControls.js"
ORBIT_RAW=(38797,"6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48")
ORBIT_STRIPPED=(38794,"a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991")
CONDITIONAL=("if-match","if-none-match","if-modified-since","if-unmodified-since","if-range","range")
MIMES={
 ENTRY:("text/html; charset=utf-8","document"),"/qa-peer.html":("text/html; charset=utf-8","document"),
 "/scripts/theme.js?v=3":("text/javascript; charset=utf-8","script"),"/scripts/viewer-theme.js":("text/javascript; charset=utf-8","script"),"/styles/viewer-theme.css":("text/css; charset=utf-8","stylesheet"),
 "/equipment-prototypes/07-07/current/station.css":("text/css; charset=utf-8","stylesheet"),
 "/equipment-prototypes/07-07/current/app.mjs?viewer-theme=1":("text/javascript; charset=utf-8","script"),
 **{"/equipment-prototypes/07-07/current/"+n:("text/javascript; charset=utf-8","script") for n in ("state.mjs","rig.mjs","session.mjs","consent.mjs")},
 **{"/vendor/three/"+n:("text/javascript; charset=utf-8","script") for n in ("three.module.js","three.core.js","OrbitControls.js")},
 SOLVER:("text/javascript; charset=utf-8","fetch"),
 "/equipment/07-07/example-count.json":("application/json; charset=utf-8","fetch"),"/equipment/07-07/vr.json":("application/json; charset=utf-8","fetch"),
 "/equipment/07-07/countess-3-fl.glb":("model/gltf-binary","fetch"),"/simulations/crystal-palace/working-models/07-07.glb.gz":("application/gzip","fetch"),
 "/equipment/07-07/station.webp":("image/webp","image"),"/equipment/07-07/rear.webp":("image/webp","image"),
 "/fonts/bodoni/BodoniMT-Compressed.ttf":("font/ttf","font"),"/fonts/tex-gyre-schola/texgyreschola-regular.otf":("font/otf","font"),"/fonts/urw-base35/URWGothic-Demi.otf":("font/otf","font")
}
assert len(MIMES)==24
first=load("requests.json")[0];parsed=urlsplit(first["url"]);base=parsed.scheme+"://"+parsed.netloc;assert base.startswith("http://127.0.0.1:") and first["url"]==base+ENTRY
def source_headers(h):
 if not h:return False
 z=dict(h["headers"])
 return h["url"]==base+SOLVER and h["status"]==200 and h["ok"] is True and h["type"]=="basic" and h["redirected"] is False and h["cache"]=="no-store, max-age=0" and h["contentType"]==MIMES[SOLVER][0] and h["contentEncoding"] is None and h["contentLength"]=="1903" and h["location"] is None and all(h[k]==z.get(v) for k,v in (("cache","cache-control"),("contentType","content-type"),("contentEncoding","content-encoding"),("contentLength","content-length"),("location","location")))
def native_document(b,q):
 if not q["peerOnly"]:return b["mainFrame"] and b["documentOrdinal"]==1 and b["documentURL"]==base+ENTRY and b["navigationRequest"]==(b["path"]==ENTRY)
 if b["path"]!="/qa-peer.html" or b["resourceType"]!="document" or not b["navigationRequest"] or b["documentURL"]!=base+"/qa-peer.html":return False
 if q["label"]=="area-identities":return not b["mainFrame"] and b["documentOrdinal"]==1
 if q["label"].startswith("pagehide-"):return b["mainFrame"] and b["documentOrdinal"]==2
 return b["mainFrame"] and b["documentOrdinal"]==1
def rel_luma(rgb):
 vals=[x/255 for x in rgb];vals=[x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in vals];return sum(w*x for w,x in zip((.2126,.7152,.0722),vals))
def contrast(a,b):
 x,y=rel_luma(a),rel_luma(b);return (max(x,y)+.05)/(min(x,y)+.05)
def clip(poly,index,edge,positive):
 if not poly:return []
 ans=[]
 for i,p in enumerate(poly):
  q=poly[(i+1)%len(poly)];p_in=p[index]>=edge if positive else p[index]<=edge;q_in=q[index]>=edge if positive else q[index]<=edge
  if p_in:ans.append(p)
  if p_in!=q_in:
   k=(edge-p[index])/(q[index]-p[index]);ans.append([p[j]+(q[j]-p[j])*k for j in (0,1)])
 return ans
def coverage(poly,x,y):
 for index,edge,sign in [(0,x,True),(0,x+1,False),(1,y,True),(1,y+1,False)]:poly=clip(poly,index,edge,sign)
 return abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(poly,poly[1:]+poly[:1])))/2 if len(poly)>2 else 0
def ranked_candidates(poly):
 pairs=[(coverage(poly,x,y),y,x) for y in range(math.floor(min(z[1] for z in poly)),math.ceil(max(z[1] for z in poly))) for x in range(math.floor(min(z[0] for z in poly)),math.ceil(max(z[0] for z in poly)))]
 return [{"point":[x,y],"coverage":v} for v,y,x in sorted(pairs,key=lambda k:(-round(k[0],12),k[1],k[2])) if v>=.20]

# Independently verify the separate actual native readback even if the unchanged
# composed-page criterion remains RED. No native ink result is a waiver.
def matrix_apply(m,v):
 return [sum(m[j*4+i]*v[j] for j in range(4)) for i in range(4)]
def float32(x):
 import struct
 return struct.unpack("f",struct.pack("f",x))[0]
def verify_native_lease_bracket(q,selected,armed):
 left,right=q["leaseBefore"],q["leaseAfter"];held=[]
 for receipt in (left,right):
  prior,following=receipt["before"],receipt["after"]
  assert receipt["native"] is True and receipt["nativeQueryUnchanged"] is True and prior==following and prior["authority"]=="Exclusive writer lease" and prior["scene"]["canvasVisible"] and not prior["scene"]["canvasHeld"]
  matches=[v for v in receipt["held"] if v["name"]=="bts.instrument.07-07.current.v1"];assert len(matches)==1 and matches[0]["mode"]=="exclusive" and type(matches[0]["clientId"]) is str and len(matches[0]["clientId"])>0 and not any(v["name"]=="bts.instrument.07-07.current.v1" for v in receipt["pending"]);held.append(matches[0])
 assert held[0]==held[1] and left["origin"]==right["origin"] and left["url"]==right["url"]==left["origin"]+"/equipment-prototypes/07-07/current/index.html"
 prior,following=left["after"],right["before"];assert prior["sequence"]==armed["baseline"] and prior["nativeFrame"]==armed["nativeBaseline"] and following==q["afterRay"] and prior["sequence"]<following["sequence"] and prior["nativeFrame"]<following["nativeFrame"]
 for k in ("raw","authority","writes","attempts"):assert prior[k]==selected[k]==following[k]
 assert prior["reads"]<=selected["reads"]<=following["reads"]
 for k in ("sceneUUID","cameraUUID","sourceUUID"):assert prior["scene"][k]==selected["scene"][k]==following["scene"][k]
 for k in "ABCD":assert prior["scene"]["tiles"][k]["uuid"]==selected["scene"]["tiles"][k]["uuid"]==following["scene"]["tiles"][k]["uuid"]
def verify_framebuffer_diagnostics():
 rows=load("framebuffer-diagnostics.json");pages={x["name"]:x for x in load("contrast.json") if x["narrow"]}
 assert len(rows)==len(pages)==4 and {r["name"] for r in rows}==set(pages) and {(r["card"],r["theme"]) for r in rows}=={(c,t) for c in ("isolated","touching") for t in ("dark","light")}
 ink=[];page_red=[];comparison=[]
 for q in rows:
  page=pages[q["name"]];a=page["sourceAudit"];n=q["native"];armed=q["armed"];frames=n["frames"];rect=q["sourceRect"];X,Y,CW,CH=rect;W,H=q["backing"]
  assert q["complete"] and q["theme"]==page["theme"] and q["card"]==page["card"] and n["name"]==armed["name"]==q["name"] and n["baseline"]==armed["baseline"] and n["nativeBaseline"]==armed["nativeBaseline"] and not n["overflow"] and frames
  assert [f["acceptedSequence"] for f in frames]==list(range(armed["baseline"]+1,n["currentSequence"]+1)) and [f["nativeBefore"] for f in frames]==list(range(armed["nativeBaseline"],n["currentNativeFrame"]))
  for f in frames:
   t=f["before"];g=f["stateBefore"];ww,hh=g["dimensions"]
   assert f["readCalls"]==1 and f["error"] is None and f["webgl2"] is True and f["sameContext"] is True and f["after"]==t and f["stateAfter"]==g
   assert g["drawDefault"] and g["readDefault"] and g["framebufferDefault"] and g["readBuffer"]==g["back"]==1029 and g["pixelPackBufferNull"] and g["alignment"]==4 and g["rowLength"]==g["skipRows"]==g["skipPixels"]==0 and not g["lost"] and g["attributes"]["preserveDrawingBuffer"] is False and g["attributes"]["antialias"] is True and g["viewport"]==[0,0,math.floor(t["rect"][2]*t["dpr"]+.5),math.floor(t["rect"][3]*t["dpr"]+.5)] and [ww,hh]==[math.floor(t["rect"][2]*t["dpr"]),math.floor(t["rect"][3]*t["dpr"])]
   assert t["sequence"]==f["acceptedSequence"] and t["nativeFrame"]==f["nativeBefore"]+1 and t["sameAttached"] and t["sameFrameScene"] and t["sameFrameCamera"] and t["dpr"]==1 and t["canvas"]==[ww,hh] and t["authority"]=="Exclusive writer lease" and t["scene"]["canvasVisible"] and not t["scene"]["canvasHeld"] and t["scene"]["boardVisible"] and t["scene"]["outlinesVisible"] and f["format"]=={"format":6408,"type":5121,"origin":"lower-left","channels":4} and f["bytes"]==ww*hh*4
  f=frames[-1];actual=f["after"];VX,VY,VW,VH=q["viewport"];top=H-VY-VH;assert q["viewport"]==f["stateAfter"]["viewport"];before=q["beforePage"];after=q["afterPage"];assert n["selectedSequence"]==n["currentSequence"]==f["acceptedSequence"]==before["sequence"]==after["sequence"]==page["nativeSequenceBefore"]==page["nativeSequenceAfter"] and n["currentNativeFrame"]==actual["nativeFrame"]==before["nativeFrame"]==after["nativeFrame"]
  for k in ("scene","projection","world","worldInverse","canvas","sameAttached","sameFrameScene","sameFrameCamera","dpr","theme","raw","writes","attempts","authority"):assert actual[k]==before[k]==after[k],k
  assert q["beforeRay"]==q["afterRay"]==after and before["rect"]==after["rect"]==rect==a["rect"]==page["cameraBefore"]["rectangle"] and actual["rect"][2:]==rect[2:] and actual["canvas"]==[W,H]==page["cameraBefore"]["backing"]==f["stateAfter"]["dimensions"]
  assert X>=0 and Y>=0 and X+CW<=390 and Y+CH<=844 and CW>0 and CH>0 and W>0 and H>0 and actual["theme"]==q["theme"] and actual["scene"]["sceneUUID"]==a["scene"] and actual["scene"]["sourceUUID"]==a["source"]==page["bodyBefore"]["root"] and actual["raw"]==page["rawBefore"]==page["rawAfter"] and actual["writes"]==page["writesBefore"]==page["writesAfter"]
  verify_native_lease_bracket(q,actual,armed)
  # Native exact raw RGBA and independent row-order reconstruction.
  raw=content(q["rawFile"]);assert sha(raw)==q["rawSHA"] and len(raw)==q["rawBytes"]==f["bytes"]==W*H*4
  rgba=Image.open(file(q["nativePNG"])).convert("RGBA");assert sha(content(q["nativePNG"]))==q["nativePNGSHA"] and rgba.size==(W,H) and rgba.tobytes()==b"".join(raw[j*W*4:(j+1)*W*4] for j in reversed(range(H)))
  composed=Image.open(file(q["pagePNG"])).convert("RGB");assert composed.size==(390,844) and q["pagePNG"]==page["fullPNG"] and sha(content(q["pagePNG"]))==q["pageSHA"]==page["fullSHA"]
  assert set(q["groups"])==set(a["groups"])==set(page["groups"])==set("ABCD")
  for k,group in q["groups"].items():
   tile=a["tiles"][k];outline=a["groups"][k];world=actual["scene"]["outlines"][k]["world"];assert group["tileUUID"]==tile["uuid"]==actual["scene"]["tiles"][k]["uuid"]==page["bodyBefore"][k] and group["outlineUUID"]==outline["uuid"]==actual["scene"]["outlines"][k]["uuid"] and len(group["strips"])==len(outline["strips"])==len(page["groups"][k]["strips"])==4
   for d,s0,p0 in zip(group["strips"],outline["strips"],page["groups"][k]["strips"]):
    assert d["name"]==s0["name"]==p0["name"] and d["sourceNode"]==tile["name"] and s0["nonphysical"] and s0["sourceNode"] is None and s0["visible"] and s0["depthTest"] and not s0["depthWrite"] and not s0["toneMapped"] and s0["color"]=="392b1c"
    poly=[[VX+(v[0]-X)*VW/CW,top+(v[1]-Y)*VH/CH] for v in s0["quad"]];assert d["quad"]==poly
    # Reproject actual original scene sibling transforms and the authored
    # strip local geometry independently, in column-major Three matrices.
    ww,hh=s0["width"],s0["height"];hx=ww/4 if ww>hh else ww/2;hy=hh/4 if hh>ww else hh/2;pos=s0["localPosition"]
    projected=[]
    for u,v in [(-hx,-hy),(hx,-hy),(hx,hy),(-hx,hy)]:
     local=[pos[0]+u,pos[1]+v*math.cos(-math.pi/2),pos[2]+v*math.sin(-math.pi/2),1];world_v=matrix_apply(world,local);cam=matrix_apply(actual["worldInverse"],world_v);pro=matrix_apply(actual["projection"],cam);projected.append([VX+(pro[0]/pro[3]+1)*VW/2,top+(1-pro[1]/pro[3])*VH/2])
    assert all(near(x,y,1e-7) for x,y in zip(poly,projected))
    rank=[r for r in ranked_candidates(poly) if 0<=r["point"][0]<W and 0<=r["point"][1]<H];rays=d["candidateRays"];assert rank and rays and len(d["candidates"])==len(rank) and all(z["point"]==v["point"] and abs(z["coverage"]-v["coverage"])<1e-10 for z,v in zip(d["candidates"],rank)) and len(rays)<=len(rank)
    for expected,ray in zip(rank,rays):
     assert expected["point"]==ray["point"] and abs(expected["coverage"]-ray["coverage"])<1e-10 and ray["annotationRayCount"]==0
     u,v=ray["point"];source=[X+(u+.5-VX)*CW/VW,Y+(v+.5-top)*CH/VH];display=[X+(u+.5)*CW/W,Y+(v+.5)*CH/H];assert near(source,ray["sourceCSS"],1e-10) and near(display,ray["displayCSS"],1e-10) and ray["actualPoint"]==[float32(a) for a in source]
     eligible=ray["owned"] and ray["hit"] is not None and ray["hit"]["sourceNode"]==tile["name"] and ray["hit"]["action"] is None;assert bool(eligible)==ray["eligible"]
    assert all(not r["eligible"] for r in rays[:-1]) and rays[-1]["eligible"];last=rays[-1];u,v=last["point"];offset=((H-1-v)*W+u)*4
    assert d["selectedPixel"]==[u,v] and abs(d["coverage"]-last["coverage"])<1e-10 and d["rawOffset"]==offset and 1<=u<W-1 and 1<=v<H-1
    direct=list(raw[offset:offset+4]);patch=[list(raw[((H-1-j)*W+i)*4:((H-1-j)*W+i)*4+4]) for j in range(v-1,v+2) for i in range(u-1,u+2)]
    assert direct==d["nativeRGBA"]==list(rgba.getpixel((u,v))) and patch==d["nativePatch3x3"] and d["nativeNearInk"]==(max(abs(a-b) for a,b in zip(direct[:3],[57,43,28]))<=24)
    display=last["displayCSS"];at=[math.floor(z) for z in display];assert d["sourceCSS"]==last["sourceCSS"] and d["displayCSS"]==display and d["mappedPagePixel"]==at and d["mappedPageRGB"]==list(composed.getpixel(tuple(at))) and d["oldPageSelected"]==p0["selectedPixel"] and d["oldPageRGB"]==p0["rgb"]==list(composed.getpixel(tuple(p0["selectedPixel"]))) and d["oldPagePredicates"]==p0["predicates"]
    # Retain prior page near-ink predicate (not waived), with original page contrast thresholds.
    rgb=d["oldPageRGB"];fill=page["groups"][k]["fill"]["median"];plate=page["plate"]["median"];gid=page["groups"][k]["fill"]["group"];opaque=max(abs(a-b) for a,b in zip(rgb,[57,43,28]))<=24
    predicates=dict(coverage=p0["coverage"]>=.20,darkerThanFill=rel_luma(rgb)<rel_luma(fill),edgeFill=contrast(rgb,fill)>=1.10,edgePlate=contrast(rgb,plate)>=(3.0 if gid==1 else 1.5),opaqueInk=opaque if p0["coverage"]>=.80 else True)
    assert predicates==p0["predicates"] and p0["failed"]==[k for k,v in predicates.items() if not v]
    ink.append(d["nativeNearInk"]);page_red.append(not predicates["opaqueInk"]);comparison.append({"strips":d["name"],"case":q["name"],"nativeRGBA":direct,"mappedPageRGB":d["mappedPageRGB"],"priorPageRGB":rgb,"nativeCoverage":d["coverage"],"pageCoverage":p0["coverage"],"nativeNearInk":d["nativeNearInk"],"unchangedPageOpaqueInk":predicates["opaqueInk"]})
 assert len(ink)==len(page_red)==len(comparison)==64
 print(json.dumps({"diagnosticOnly":True,"cases":4,"verifiedNativeBackingStrips":64,"nativeNearInk":sum(ink),"nativeNearInkFailures":64-sum(ink),"unchangedNarrowPageOpaqueInkFailures":sum(page_red),"comparison":comparison},separators=(",",":")),flush=True)
verify_framebuffer_diagnostics()
summary=load("summary.json");assert summary["passQA"] is summary["materialComplete"] is True and summary["visualFailures"]==0 and summary["errors"]==summary["dialogs"]==summary["pendingRequestIds"]==[] and summary["browser"]
assert summary["metrics"]==28 and summary["contrastCases"]==16 and summary["pointers"]==10 and summary["motions"]==7 and summary["nativeFiles"]==10 and summary["replacements"]==4 and summary["contexts"]==2 and summary["peers"]==13 and summary["layouts"]==summary["charts"]==8 and summary["rawRows"]==15 and summary["themeProofs"]==17 and summary["unknownCases"]==4 and summary["departureCases"]==4
assert load("visual-failures.json")==load("errors.json")==load("dialogs.json")==[]
screens=load("screens.json");assert len(screens)==summary["screens"] and len({x["name"] for x in screens})==len(screens);[check_png(x) for x in screens]
POSES={"overview":(.76,100),"front":(.52,100),"three":(.56,100),"rear":(.54,100),"display":(.34,50),"slot":(.28,50),"board":(.32,50),"boardTop":(.34,50),"donor":(.76,100),"archivedFront":(.52,100),"archivedThree":(.56,100)}
LABELS={"overview":["source_title","board_title"],"front":["source_title"],"three":["source_title"],"rear":["rear_title"],"display":["display_title"],"slot":["slot_title"],"board":["board_title"],"boardTop":["board_title"],"donor":["original_title"],"archivedFront":["archive_title"],"archivedThree":["archive_title"]}
metrics=load("metrics.json");by={(x["name"],x["card"],x["theme"]):x for x in metrics};assert len(by)==len(metrics)==28 and set(by)=={(n,"isolated",t) for n in POSES for t in ("dark","light")}|{(n,"touching",t) for n in ("overview","board","boardTop") for t in ("dark","light")}
ink=[];pair_count=0
def verify_stroke_geometry(tile,outline):
 low,high=tile["localBounds"];mid=[(a+b)/2 for a,b in zip(low,high)];mid[1]=high[1]+.00008
 locations={"front":(2,high[2]-.0015),"rear":(2,low[2]+.0015),"left":(0,low[0]+.0015),"right":(0,high[0]-.0015)}
 assert len(outline["strips"])==4 and {v["name"] for v in outline["strips"]}=={outline["name"]+"_"+k for k in locations}
 for strip in outline["strips"]:
  side=strip["name"].rsplit("_",1)[-1];axis,pos=locations[side];expected=mid[:];expected[axis]=pos;length_axis=2-axis
  assert near(strip["localPosition"],expected,1e-12) and abs(min(strip["width"],strip["height"])-.002)<1e-12 and abs(max(strip["width"],strip["height"])-.012)<1e-8
  assert abs((strip["width"] if axis==2 else strip["height"])-(high[length_axis]-low[length_axis]-.003))<1e-12
for (n,card,t),r in by.items():
 im=check_png(r["png"]);assert im.size==(1600,1200);x=r["rect"];m=r["metric"];cam=m["camera"];width,amount=POSES[n]
 assert x["x"]==120 and x["y"]==80 and x["width"]==x["bufferWidth"]==1600 and x["height"]==x["bufferHeight"]==1200 and x["dpr"]==1 and x["scrollX"]==x["scrollY"]==0 and x["border"]==x["padding"]==["0px"]*4 and len(x["ownership"])==9 and all(x["ownership"])
 assert cam["pose"]==n and cam["width"]==width and cam["zoom"]==1 and cam["backing"]==[1600,1200] and r["hiddenOtherRulers"] and len(r["projectedTicks"])==2 and abs(math.dist(*[z[:2] for z in r["projectedTicks"]])-1600*amount*.001/width)<.002
 assert m["sourceTriangles"]==5246 and m["historicalTriangles"]==7227 and m["webgl"].startswith("WebGL 2") and m["renderer"]
 assert len(r["barPixels"])==9
 for v in r["barPixels"]:
  x,y=v["point"];pixels=[im.getpixel((xx,yy)) for xx in range(x-1,x+2) for yy in range(y-1,y+2)];assert [list(p) for p in pixels]==v["pixels"] and sum(max(abs(a-b) for a,b in zip(q,[240,219,176]))<=18 for q in pixels)==v["matches"]>=3
 expected=18472 if n.startswith("archived") else 7365 if n in ("overview","donor") else 1895 if n in ("board","boardTop") else 5470
 assert sum(x["count"] for x in r["sourceMeshes"])==r["sourceVertices"]==expected;lo=[min(x["lo"][j] for x in r["sourceMeshes"]) for j in range(3)];hi=[max(x["hi"][j] for x in r["sourceMeshes"]) for j in range(3)];assert [lo,hi]==r["sourceBounds"]
 if n not in ("display","slot"):assert 160<lo[0]<hi[0]<1680 and 110<lo[1]<hi[1]<1250
 else:
  name="Countess_blank_display" if n=="display" else "Countess_sealed_slot_impression";q=r["macroLandmark"];assert q in r["sourceMeshes"] and q["node"]==name and 160<q["lo"][0]<q["hi"][0]<1680 and 110<q["lo"][1]<q["hi"][1]<1250
 assert all(abs(r["actualDelta"][i][j]-r["predictedDelta"][i][j])<.002 for i in range(3) for j in (0,1))
 audit=r["outlineAudit"];review=n in ("overview","board","boardTop");assert audit["root"]["parentType"]=="Scene" and audit["root"]["nonphysical"] and audit["root"]["sourceNode"] is None and audit["root"]["visible"]==review
 for i,k in enumerate("ABCD"):
  tile=audit["tiles"][k];outline=audit["groups"][k];assert outline["uuid"]!=tile["uuid"] and outline["parent"]=="Authored_badge_outlines_nonphysical" and outline["visible"]==review and outline["nonphysical"] and near(tile["world"],outline["world"],1e-10) and tile["quaternion"]==outline["quaternion"] and len(outline["strips"])==4
  assert tile["uuid"]==m["source"]["tiles"][k]["uuid"] and near(tile["world"],m["source"]["tiles"][k]["world"],1e-10)
  for x0 in outline["strips"]:assert x0["sourceNode"] is None and x0["nonphysical"] and x0["visible"]==review and x0["depthTest"] and not x0["depthWrite"] and not x0["toneMapped"] and x0["renderOrder"]==10 and x0["color"]=="392b1c"
  verify_stroke_geometry(tile,outline)
  if n=="donor":assert near(tile["color"],[.7200000286102295,.7699999809265137,.7099999785423279]) and abs(tile["roughness"]-.3799999952316284)<1e-9 and tile["metalness"]==0
 assert r["scalePlaque"]["name"]=="Authored_scale_"+n+"_label" and [x["name"] for x in r["plaques"]]==["Authored_"+v for v in LABELS[n]]
 for q in [r["scalePlaque"],*r["plaques"]]:assert q["fullSHA"]==r["png"]["sha256"];ink.append(exact_ink(im,q))
 bg=r["background"];assert bg["box"]==[1528,28,1533,33] and sha(content(bg["png"]))==bg["sha256"] and Image.open(file(bg["png"])).convert("RGB").tobytes()==im.crop(tuple(bg["box"])).tobytes()
 assert bg["pixels"]==[list(im.getpixel((x,y))) for y in range(28,33) for x in range(1528,1533)] and len(bg["rays"])==25 and all(x["owned"] and x["node"] is None for x in bg["rays"])
 if t=="dark":
  l=by[n,card,"light"];assert r["rect"]==l["rect"] and cam==l["metric"]["camera"] and r["sourceMeshes"]==l["sourceMeshes"] and r["outlineAudit"]["root"]==l["outlineAudit"]["root"] and r["outlineAudit"]["tiles"]==l["outlineAudit"]["tiles"] and r["outlineAudit"]["groups"]==l["outlineAudit"]["groups"] and all(math.dist(a,b)>40 for a,b in zip(bg["pixels"],l["background"]["pixels"]));pair_count+=1
assert len(ink)==60 and pair_count==14
# Independent exact native screenshot geometric coverage and contrast reanalysis.
def verify_patch(im,q,point,r):
 assert q["point"]==point and q["radius"]==r;x,y=point;assert r<=x<im.width-r and r<=y<im.height-r
 px=[list(im.getpixel((i,j))) for j in range(y-r,y+r+1) for i in range(x-r,x+r+1)];v=[sorted(z[k] for z in px)[len(px)//2] for k in range(3)];assert px==q["pixels"] and v==q["median"];return v
contrast_rows=load("contrast.json");assert len(contrast_rows)==16
expected_contrast={(n,c,t,False) for n in ("overview","board","boardTop") for c in ("isolated","touching") for t in ("dark","light")}|{("boardTop",c,t,True) for c in ("isolated","touching") for t in ("dark","light")}
assert {(x["pose"],x["card"],x["theme"],x["narrow"]) for x in contrast_rows}==expected_contrast
fill_ratios=[];edge_ratios=[];contrast_strips=0
for q in contrast_rows:
 assert q["complete"] and not q["failedPredicates"] and q["rawBefore"]==q["rawAfter"] and q["writesBefore"]==q["writesAfter"] and q["nativeSequenceBefore"]==q["nativeSequenceAfter"] and q["bodyBefore"]==q["bodyAfter"] and q["cameraBefore"]==q["cameraAfter"] and q["actualRasterCard"]==q["card"]
 origin=q["origin"];a=q["sourceAudit"];assert a["root"]["visible"] and a["root"]["nonphysical"] and a["root"]["sourceNode"] is None and a["root"]["parentType"]=="Scene" and a["dpr"]==1
 if not q["narrow"]:
  r=by[q["pose"],q["card"],q["theme"]];assert r["outlineAudit"]==a and r["png"]["sha256"]==q["fullSHA"] and origin==[120,80]
 else:assert origin==[0,0] and a["rect"][0]>=0 and a["rect"][1]>=0 and a["rect"][0]+a["rect"][2]<=390 and a["rect"][1]+a["rect"][3]<=844
 im=Image.open(file(q["fullPNG"])).convert("RGB");assert sha(content(q["fullPNG"]))==q["fullSHA"] and im.size==((390,844) if q["narrow"] else (1600,1200))
 def pt(v):return [math.floor(v[0]-origin[0]),math.floor(v[1]-origin[1])]
 radius=1 if q["narrow"] else 2;plate=verify_patch(im,q["plate"],pt(a["platePoint"]),radius);assert q["plate"]["world"]==[.254,.0615,.045]
 groups=[1,2,3,4] if q["card"]=="isolated" else [1,1,2,3];probe_points={"plate":q["plate"]["point"]};allpoints=[q["plate"]["point"]]
 for i,k in enumerate("ABCD"):
  v=q["groups"][k];tile=a["tiles"][k];group=a["groups"][k]
  assert v["tileUUID"]==tile["uuid"]==q["bodyBefore"][k] and v["outlineUUID"]==group["uuid"] and group["visible"] and group["nonphysical"] and group["parent"]=="Authored_badge_outlines_nonphysical" and near(tile["world"],group["world"],1e-10) and tile["quaternion"]==group["quaternion"]
  verify_stroke_geometry(tile,group)
  fill=verify_patch(im,v["fill"],pt(tile["fillPoint"]),radius);assert v["fill"]["group"]==groups[i] and abs(v["fill"]["ratioToPlate"]-contrast(fill,plate))<1e-12 and v["fill"]["world"]==tile["fillWorld"]
  if groups[i]==1:assert contrast(fill,plate)>=3.0;fill_ratios.append(contrast(fill,plate))
  probe_points[k+"-fill"]=v["fill"]["point"];allpoints.append(v["fill"]["point"]);assert len(v["strips"])==len(group["strips"])==4
  for strip,source in zip(v["strips"],group["strips"]):
   assert strip["name"]==source["name"] and source["nonphysical"] and source["sourceNode"] is None and source["visible"] and source["depthTest"] and not source["depthWrite"] and not source["toneMapped"] and source["renderOrder"]==10 and source["color"]=="392b1c"
   poly=[[z[0]-origin[0],z[1]-origin[1]] for z in source["quad"]];assert strip["quad"]==poly
   ranked=ranked_candidates(poly);rays=strip["candidateRays"];assert ranked and rays and len(rays)<=len(ranked)
   for candidate,ray in zip(ranked,rays):
    assert candidate["point"]==ray["point"] and abs(candidate["coverage"]-ray["coverage"])<1e-10 and ray["actualPoint"]==[ray["point"][0]+origin[0]+.5,ray["point"][1]+origin[1]+.5] and ray["annotationRayCount"]==0
    eligible=ray["owned"] and ray["hit"] is not None and ray["hit"]["sourceNode"]==tile["name"] and ray["hit"]["action"] is None;assert bool(eligible)==ray["eligible"]
   assert not any(z["eligible"] for z in rays[:-1]) and rays[-1]["eligible"]
   point=rays[-1]["point"];cov=rays[-1]["coverage"];assert point==strip["selectedPixel"] and abs(cov-strip["coverage"])<1e-10 and 0<=point[0]<im.width and 0<=point[1]<im.height
   rgb=list(im.getpixel(tuple(point)));assert rgb==strip["rgb"];p0=contrast(rgb,plate);f0=contrast(rgb,fill);ink=max(abs(a0-b0) for a0,b0 in zip(rgb,[57,43,28]))<=24
   derived=dict(coverage=cov>=.20,darkerThanFill=rel_luma(rgb)<rel_luma(fill),edgeFill=f0>=1.10,edgePlate=p0>=(3.0 if groups[i]==1 else 1.5),opaqueInk=ink if cov>=.80 else True)
   assert all(derived.values()) and strip["predicates"]==derived and strip["failed"]==[] and strip["nearCharcoal"]==ink and abs(strip["ratioToPlate"]-p0)<1e-12 and abs(strip["ratioToFill"]-f0)<1e-12
   probe_points[strip["name"]]=point;allpoints.append(point);contrast_strips+=1;edge_ratios.append(p0)
 assert len(q["rays"])==len(probe_points)==21
 for ray in q["rays"]:
  point=probe_points[ray["name"]];assert ray["point"]==[point[0]+origin[0]+.5,point[1]+origin[1]+.5] and ray["owned"] and ray["hit"]["sourceNode"]==ray["sourceNode"] and ray["hit"]["action"]==ray["action"] and ray["annotationRayCount"]==0
 box=[max(0,min(x[0] for x in allpoints)-6),max(0,min(x[1] for x in allpoints)-6),min(im.width,max(x[0] for x in allpoints)+7),min(im.height,max(x[1] for x in allpoints)+7)]
 assert box==q["cropBox"] and sha(content(q["crop"]))==q["cropSHA"] and Image.open(file(q["crop"])).convert("RGB").tobytes()==im.crop(tuple(box)).tobytes()
 assert q["priorActualContrast"]=={"artifact":18225734051,"aRGB":[229,213,171],"plateRGB":[233,215,157],"ratio":1.016236343882418}
assert len(fill_ratios)==24 and contrast_strips==256
pointers=load("pointers.json");assert len(pointers)==10
assert [p["expected"] for p in pointers]==["Countess_closed_outer_case","Countess_blank_display","Countess_sealed_slot_impression","Countess_rear_static_detail.004","Offline_badge_tile_square.001","Offline_badge_tile_square.001","Offline_count_plate","Offline_badge_tile_square.001","Offline_badge_tile_square.001","Offline_count_plate"]
for q in pointers:
 changed=q["operation"]=="next";assert q["before"]==q["after"] and q["writesAfter"]==q["writesBefore"]+int(changed) and (q["rawAfter"]!=q["rawBefore"])==changed and q["hit"]["sourceNode"]==q["expected"] and q["hit"]["action"]==q["operation"]
 assert [x["kind"] for x in q["actual"]]==["pointerdown","pointerup"] and all(x["trusted"] and x["target"]=="instrument" and math.dist([x["x"],x["y"]],q["projection"]["point"])<=2 for x in q["actual"])
 assert len(q["projection"]["rows"])==9 and all(x["owned"] and x["hit"]["sourceNode"]==q["expected"] and x["hit"]["action"]==q["operation"] for x in q["projection"]["rows"])
 if changed:
  a,b=map(json.loads,[q["rawBefore"],q["rawAfter"]]);assert b["journal"][:-1]==a["journal"] and b["journal"][-1]==dict(seq=len(a["journal"])+1,type="next",p=None)
for i,card in [(5,"isolated"),(8,"touching")]:
 q=load("pointer-pre-"+str(i)+".json");c=center(card,0);assert near(q["world"],[c[0],.06238,c[2]+.00685],1e-9) and q["expected"]=="Offline_badge_tile_square.001" and q["operation"] is None
motions=load("motions.json");assert len(motions)==7 and sum(x["controlled"] for x in motions)==1
for q in motions:
 r=q["receipt"];start=center(r["from"],1);end=center(r["to"],1);expected=[start,[start[0],start[1]+.018,start[2]],[end[0],end[1]+.018,end[2]],end]
 assert r["operation"]=="card" and r["tile"]=="B" and r["notPhysicalTiming"] and r["physicalClearance"] is False and q["before"]==q["after"] and all(near(a,b) for a,b in zip(r["path"],expected)) and [x["phase"] for x in r["frames"]]==[0,1,2,3] and len(q["matched"])==4
 seqs=[x["seq"] for x in q["matched"]];assert seqs==sorted(set(seqs)) and all(x in q["nativeDraws"] for x in q["matched"])
 for i,(x,f,v) in enumerate(zip(q["matched"],r["frames"],expected)):
  assert near(x["tiles"]["B"]["position"],v) and near(f["tiles"]["B"]["local"],v) and all(x["tiles"][k]["uuid"]==f["tiles"][k]["uuid"]==q["before"][k] for k in "ABCD")
  assert all(near(x["tiles"][k]["world"],f["tiles"][k]["world"]) and x["tiles"][k]["quaternion"]==f["tiles"][k]["quaternion"] for k in "ABCD")
  assert all(x["outlines"][k]["uuid"]==q["outlineUUIDs"][k] and x["outlines"][k]["visible"] and near(x["outlines"][k]["world"],x["tiles"][k]["world"],1e-10) and x["outlines"][k]["quaternion"]==x["tiles"][k]["quaternion"] for k in "ABCD")
  for j,k in enumerate("ABCD"):
   if k!="B":assert near(x["tiles"][k]["position"],center(r["from"],j))
 assert all(x["outlines"][k]["uuid"]==q["outlineUUIDs"][k] and x["outlines"][k]["visible"] and near(x["outlines"][k]["world"],x["tiles"][k]["world"],1e-10) and x["outlines"][k]["quaternion"]==x["tiles"][k]["quaternion"] for x in q["nativeDraws"] for k in "ABCD")
 gaps=[dict(before=x["seq"],after=y["seq"],gapMs=y["time"]-x["time"]) for x,y in zip(q["nativeDraws"],q["nativeDraws"][1:])];assert gaps==q["gaps"] and all(x["after"]==x["before"]+1 and x["gapMs"]>=0 for x in gaps)
 if q["controlled"]:assert max(x["gapMs"] for x in gaps)>=100 and q["maxGap"]["gapMs"]==max(x["gapMs"] for x in gaps)
raws=load("browser-raw-rows.json");assert len(raws)==15 and len({x["name"] for x in raws})==15
for row in raws:
 e=json.loads(row["raw"]);d=json.loads(row["derived"]);c=e["state"]["card"];r=d["originalReport"];assert r["groupPixels"]==([25]*4 if c=="isolated" else [50,25,25]) and r["foregroundPixels"]==100 and r["deviceConnection"] is False and all(v is False for v in d["flags"].values()) and d["reviewRevision"]==e["state"]["revision"]==len(e["journal"]) and bytes(row["raster"]["rgba"])==raster(c)
 assert [x["id"] for x in d["tiles"]]==list("ABCD") and all(near(x["centerM"],center(c,i)) for i,x in enumerate(d["tiles"]))
for q in load("charts.json"):
 im=check_png(q["png"]);check_png(q["table"]);expected=raster(q["card"]);assert len(q["samples"])==1536 and q["exact"]
 for i,v in enumerate(q["samples"]):assert v["expected"]==list(expected[4*i:4*i+3]) and v["actual"]==v["expected"]==list(im.getpixel(tuple(v["point"])))
 assert all(float(x["font"].removesuffix("px"))>=11 and x["scroll"]<=x["client"] for x in q["dom"]["cells"])
for q in load("layouts.json"):assert q["scroll"]==q["client"] and q["body"]<=q["client"] and q["x"]==0 and q["fonts"]=="loaded" and q["theme"] in ("dark","light")
files=load("native-files.json");assert len(files)==10 and len({x["uniquePath"] for x in files})==10 and sum(x["synthetic"] for x in files)==1
for q in files:
 b=content(q["uniquePath"]);assert len(b)==q["bytes"] and sha(b)==q["fileSHA"] and [x["type"] for x in q["events"]]==["input","change"]
 assert all(x["trusted"]!=q["synthetic"] and x["target"]=="session-file" and len(x["files"])==1 and x["files"][0]["size"]==len(b) and x["files"][0]["sha256"]==q["fileSHA"] and x["files"][0]["error"] is None and (x["codes"] is None or all(isinstance(v,int) and 0<=v<=65535 for v in x["codes"])) for x in q["events"])
 assert q["events"][0]["codes"]==q["events"][1]["codes"] and q["events"][0]["writes"]==q["events"][1]["writes"]
for q in load("replacements.json"):
 a,b=q["immediate"],q["nextRAF"];assert a["codes"]==b["codes"]==codes(q["current"]) and a["writes"]==b["writes"]==q["writesBefore"]+1 and a["ordered"]==b["ordered"]==q["orderedBefore"]
 for i,k in enumerate("ABCD"):
  assert a["passive"]["tiles"][k]["uuid"]==b["passive"]["tiles"][k]["uuid"]==q["before"]["tiles"][k]["uuid"] and near(a["passive"]["tiles"][k]["position"],center(json.loads(q["current"])["state"]["card"],i)) and a["passive"]["tiles"][k]["position"]==b["passive"]["tiles"][k]["position"]
  assert a["passive"]["outlines"][k]["uuid"]==b["passive"]["outlines"][k]["uuid"]==q["before"]["outlines"][k]["uuid"] and a["passive"]["outlines"][k]["visible"] and b["passive"]["outlines"][k]["visible"] and a["passive"]["outlines"][k]["position"]==a["passive"]["tiles"][k]["position"] and b["passive"]["outlines"][k]["position"]==b["passive"]["tiles"][k]["position"]
cases=load("unknown-cases.json");assert {x["name"] for x in cases}=={"active-denied","quota-denied","startup-denied","malformed-forensic"}
for v in cases:
 q=v["unknown"];assert all(q[k] is None for k in ("snapshot","diagnostic","metrics","project","receipt","hit")) and q["frames"]==[] and not q["writable"] and not q["passive"]["boardVisible"] and not q["passive"]["outlinesVisible"] and all(not x["visible"] for x in q["passive"]["outlines"].values()) and q["passive"]["patternHidden"] and q["passive"]["groupRows"]==0
 if v["name"]=="malformed-forensic":assert q["canExport"] and q["canRepair"] and content("forensic.bin")==b"".join(x.to_bytes(2,"little") for x in v["codes"]) and v["codes"]==[120,0,55296,13,10,56320] and sha(content("forensic.bin"))==v["sha256"]
 else:assert not q["canExport"] and not q["canRepair"] and v["counts"]["writes"]==0
assert content("original-archive.json")==content("actual-response-bodies/"+sha(content("original-archive.json"))+".bin")== (dist/"equipment/07-07/example-count.json").read_bytes()
v=load("exports.json")[0];assert content("current-session.json")==v["raw"].encode() and content("current-diagnostic.json")==v["diagnostic"].encode() and sha(content("current-session.json"))==v["inputSHA"] and sha(content("current-diagnostic.json"))==v["diagSHA"] and content("fresh-empty-initial.json")==content("fixture-initial.json")
theme=load("theme-proof.json");assert len(theme)==17
for q in theme[:2]:
 e=q["evidence"];assert e["callbacks"] and e["held"] and e["passive"]["boardVisible"]
 for cb in e["callbacks"]:
  b=[x for x in e["boundary"] if x["callbackId"]==cb["id"]];u=[x for x in e["underlying"] if x["callbackId"]==cb["id"]];assert len(b)==len(u)==1 and b[0]["returned"] is True and b[0]["thrown"] is None and cb["sequenceAfter"]==cb["sequenceBefore"]+1 and b[0]["after"]["reads"]==b[0]["before"]["reads"]+1
q=theme[2];assert q["name"]=="stale-controlled-actual-peer";d=q["drift"];e=q["evidence"];assert d["sequence"]==e["sequence"] and e["held"]==[] and not [x for x in e["underlying"] if x["callbackId"] is not None] and d["passive"]["boardVisible"] and e["passive"]["canvasHeld"] and not e["passive"]["boardVisible"] and not e["passive"]["outlinesVisible"] and all(not x["visible"] for x in e["passive"]["outlines"].values()) and e["writes"]==q["pre"]["writes"] and q["firstPublicGetters"]["snapshot"] is None
peers=load("peers.json");assert len(peers)==13 and {x["name"] for x in peers}=={"stale-consent","getter-before-notification","captured-area-denied-accessor",*["early-"+g+"-"+k for g in ("source","font") for k in ("B-A","clear-A","remove-A")],*["genuine-native-pagehide-"+g for g in ("source","font","lock","file")]}
def held(h):
 return h and source_headers(h) and source_headers(h["afterNativeHeaders"]) and h["headers"]==h["afterNativeHeaders"]["headers"] and h["status"]==200 and h["nativeResponse"] and h["nativeMethod"] and h["prototypeUnchanged"] and h["returnedSameResponse"] and h["invocations"]==1 and h["receiverSame"] and h["argsLength"]==0 and not h["bodyUsedBefore"] and h["bodyUsedAfter"] and h["nativeCompleted"] and h["nativeArrayBuffer"] and h["bytes"]==1903 and h["sha256"]=="c5591be58e36e1a237c82d7e2e5245c2bf5ad517a857972a45633c7c97609a97" and not h["releaseRequested"] and not h["returned"] and not h["returnedSameBuffer"] and h["appDigestCalls"]==0
for v in peers:
 n=v["name"]
 if n.startswith("early-"):
  q=v["receipt"];assert q["draws"]==q["writes"]==0 and q["controller"]=="undefined" and q["canvas"]=="held" and q["identity"]=="Unknown saved state" and not q["held"] and q["reads"]==(0 if n.startswith("early-source") else 1)
  events=[e for e in q["events"] if e["trusted"] and e["relevant"]];assert len(events)==2 and events[1]["newValue"]==codes(q["raw"])
  if n.startswith("early-source"):
   assert held(v["heldBodyBefore"]["body"]) and held(v["heldBodyBeforeRelease"]);h=v["heldBodyAfter"];assert h["blobs"]==0 and h["fetches"]==1 and h["body"]["returnedSameBuffer"] and h["body"]["appDigestCalls"]==1 and h["body"]["appDigestSameBuffer"] and h["body"]["appDigestAfterRelease"]
 if n in ("stale-consent","captured-area-denied-accessor"):
  q=load(v["neutralReceipt"]);a=q["afterAllScreensBeforeGetter"];assert a["held"]==[] and a["writes"]==a["attempts"]==0 and a["passive"]["referenceLabelVisible"] and not a["passive"]["boardVisible"] and not a["passive"]["outlinesVisible"] and all(not x["visible"] for x in a["passive"]["outlines"].values()) and a["passive"]["patternHidden"] and a["passive"]["groupRows"]==0 and all(x["disabled"] for x in a["controls"]) and q["firstPublicGetter"]["snapshot"] is None
  if a["passive"]["canvasVisible"]:assert q["canvas"] and q["outcome"]=="successful visible neutral static reference only" and any(x["returned"] is True for x in a["boundary"])
  else:assert a["canvasHeld"]=="held" and a["computed"]=="hidden"
departures=load("departures.json");assert [x["gate"] for x in departures]==["source","font","lock","file"]
for q in departures:
 a=q["before"];b=q["nativeBefore"];d=q["nativeAfter"];assert q["complete"] and q["namedReady"] and b["trusted"] and b["correct"] and d["trusted"] and d["correct"] and a["raw"]==b["raw"]==d["raw"]==q["peerAfter"]["raw"] and a["writes"]==b["writes"]==d["writes"]==q["peerAfter"]["writes"]==0 and d["canvas"]=="held" and not d["visible"] and d["identity"]=="Unknown saved state" and "Page departed" in d["authority"] and d["draws"]==b["draws"] and q["peerAfter"]["available"] and q["peerAfter"]["navigationAvailable"]
 if d["scene"] is not None:assert not d["scene"]["outlinesVisible"] and all(not x["visible"] for x in d["scene"]["outlines"].values())
 assert a["canvas"]==("clear" if q["gate"]=="file" else "held") # capture-phase nativeBefore may already be held; do not relabel that phase.
 if q["gate"]=="source":assert held(a["heldSourceBody"]) and held(b["heldSourceBody"]) and held(d["heldSourceBody"]) and a["reads"]==b["reads"]==d["reads"]==0
 # actual earlier named, current-document native bytes and later post-navigation peer.
 for n in ("preNetwork","peerNetwork","postNetwork"):assert load(q[n])["complete"]
 assert next(v for v in peers if v["name"]=="genuine-native-pagehide-"+q["gate"])["lateContinuationClaim"] is False
contexts=load("contexts.json");assert len(contexts)==2 and contexts[0]["synthetic"] and all(not x["trusted"] and not x["lost"] for x in contexts[0]["synthetic"])
for c in contexts:assert c["unknown"]["snapshot"] is None and c["after"]["snapshot"] is None and not c["unknown"]["writable"] and not c["after"]["writable"]
request=load("requests.json");lifecycle=load("request-lifecycle.json");assert len(lifecycle)==3*len(request)==summary["requestLifecycleEvents"] and len(request)==736 and [x["requestId"] for x in request]==list(range(1,len(request)+1))
ids=defaultdict(list)
for e in lifecycle:ids[e["requestId"]].append(e)
traffic=[json.loads(x) for x in content("responses.jsonl").decode().splitlines()];assert not [q for q in traffic if q["kind"]=="browser-requestfailed"] and all(q["status"]==200 for q in traffic if q["kind"] in ("http","browser-response"))
native=load("network-receipts.json");assert len(native)==summary["networkReceipts"]==51;seen=[];solvers={};blobbody={};orbit_count=0
for n in native:
 q=load(n["name"]);assert q["complete"] and not q["pendingIds"] and len(q["bodies"])==len(q["requestIds"])==n["requests"]
 expected_contract={"/qa-peer.html":"document"} if q["peerOnly"] else {path:kind for path,(_,kind) in MIMES.items() if path!="/qa-peer.html"}
 assert q["expected"]==expected_contract and sorted((x["path"],x["resourceType"]) for x in q["bodies"] if not x["path"].startswith("blob:"))==sorted(expected_contract.items()) and sum(x["path"].startswith("blob:") for x in q["bodies"])==int(q["wantBlob"])
 seen+=q["requestIds"];doc_id=None
 for b in q["bodies"]:
  rid=b["requestId"];events=ids[rid];assert [x["kind"] for x in events]==["browser-request","browser-response","browser-requestfinished"] and all(x["url"]==b["url"] and x["page"]==q["label"] and x["resourceType"]==b["resourceType"] for x in events)
  identity=("frameId","mainFrame","documentOrdinal","documentURL","navigationRequest","frameURLAtRequest","frameName")
  assert all(all(e[k]==b[k] for k in identity) for e in events) and all(request[rid-1][k]==b[k] for k in identity) and native_document(b,q)
  current=(q["label"],b["frameId"],b["documentOrdinal"],b["documentURL"]);assert doc_id is None or doc_id==current;doc_id=current
  assert events[0]["ifNoneMatch"] is None and events[0]["ifModifiedSince"] is None and events[0]["requestCacheControl"]==request[rid-1]["requestCacheControl"] and events[0]["requestPragma"]==request[rid-1]["requestPragma"]
  r=events[1];assert r["status"]==b["status"]==200 and r["method"]==events[0]["method"]==b["method"]=="GET" and b["postData"] is None and not r["fromServiceWorker"] and not b["fromServiceWorker"] and r["responseUrl"]==r["url"]==b["responseURL"]==b["url"]
  assert b["conditional"]==dict.fromkeys(CONDITIONAL) and b["redirectedFrom"]==b["redirectedTo"]==[] and all(b["requestHeaders"].get(k) is None for k in CONDITIONAL)
  assert all(r[k]==b[k] for k in ("contentType","contentLength","contentEncoding","cacheControl","location")) and b["location"] is None and b["contentEncoding"] is None
  for k,header in (("contentType","content-type"),("contentLength","content-length"),("contentEncoding","content-encoding"),("cacheControl","cache-control"),("location","location")):assert b[k]==b["responseHeaders"].get(header)
  raw=content(b["bodyPath"]);assert len(raw)==b["bytes"] and sha(raw)==b["sha256"]
  if b["path"].startswith("blob:"):
   assert b["url"]==b["path"] and b["url"].startswith("blob:"+base+"/") and b["resourceType"]=="script" and len(raw)==1903 and sha(raw)==SOLVER_SHA and b["contentType"]=="text/javascript" and b["contentLength"] in (None,"1903") and b["exact"] and b["representation"]=="exact" and "orbitRawCounterpart" not in b
   assert b["url"] not in blobbody;blobbody[b["url"]]=(current,b);expected=(dist/"equipment/07-07/count-board.mjs").read_bytes()
  else:
   path=b["path"];assert b["url"]==base+path and path in MIMES and (b["contentType"],b["resourceType"])==MIMES[path] and b["cacheControl"]=="no-store, max-age=0"
   expected=b"<!doctype html><title>QA independent origin peer</title>" if path=="/qa-peer.html" else (dist/urlsplit(path).path.lstrip("/")).read_bytes()
   assert b["contentLength"]==str(len(expected)) and b["expectedBytes"]==len(expected) and b["expectedSHA"]==sha(expected)
   if MIMES[path][0].endswith("; charset=utf-8"):assert expected.decode("utf-8","strict").encode("utf-8")==expected
   if path==SOLVER:assert current not in solvers;solvers[current]=b
  if raw==expected:
   assert b["exact"] and b["representation"]=="exact" and b["expectedSHA"]==sha(expected) and b["expectedBytes"]==len(expected) and "orbitRawCounterpart" not in b
  else:
   assert b["path"]==ORBIT and not b["exact"] and b["representation"]=="pinned-native-BOM-stripped" and (len(expected),sha(expected))==ORBIT_RAW and expected[:3]==bytes([239,187,191]) and raw==expected[3:] and (len(raw),sha(raw))==ORBIT_STRIPPED
   z=b["orbitRawCounterpart"];assert z["url"]==z["requestedURL"]==base+ORBIT and z["status"]==200 and z["contentType"]==MIMES[ORBIT][0] and z["contentLength"]==str(ORBIT_RAW[0]) and z["contentEncoding"] is None and z["location"] is None and z["cacheControl"]=="no-store, max-age=0" and z["conditional"]==dict.fromkeys(CONDITIONAL) and (z["bytes"],z["sha256"])==ORBIT_RAW and z["leadingBytes"]==[239,187,191] and content(z["bodyPath"])==expected and z["scope"].startswith("Independent direct same-loopback raw counterpart")
   assert all(z[k]==z["headers"].get(v) for k,v in (("contentType","content-type"),("contentLength","content-length"),("contentEncoding","content-encoding"),("cacheControl","cache-control"),("location","location")));orbit_count+=1
assert sorted(seen)==list(range(1,len(request)+1))
server=[x for x in traffic if x["kind"]=="http"];assert sum(x["qaCounterpart"]=="orbit-native-representation" for x in server)==orbit_count and all(x["qaCounterpart"] in (None,"orbit-native-representation") and x["conditional"]==dict.fromkeys(CONDITIONAL) for x in server)
blobs=load("blob-pages.json");urls=[];doc_ids=set()
for q in blobs:
 assert q["fetches"]==len(q["source"])==1 and source_headers(q["source"][0]) and len(q["module"])<=1 and q["url"]==base+ENTRY
 keys=[k for k in solvers if k[0]==q["page"]];assert len(keys)==1;k=keys[0];assert k not in doc_ids;doc_ids.add(k);src=solvers[k];h=q["source"][0]
 assert src["url"]==h["url"] and src["status"]==h["status"] and src["contentType"]==h["contentType"] and src["contentLength"]==h["contentLength"] and src["cacheControl"]==h["cache"] and src["contentEncoding"]==h["contentEncoding"] and src["location"]==h["location"]
 assert len(q["all"])==len(q["revokes"]) and set(x["url"] for x in q["all"])==set(q["revokes"])
 for x in q["module"]:
  assert x["bytes"]==1903 and x["sha256"]==SOLVER_SHA and x["url"].startswith("blob:"+base+"/") and x["url"] in q["revokes"] and x["url"] in blobbody and blobbody[x["url"]][0]==k;urls.append(x["url"])
assert len(blobs)==summary["blobPages"]==len(solvers)==30 and doc_ids==set(solvers) and sorted(urls)==sorted(blobbody) and len(urls)==len(set(urls))==25
print(json.dumps({"pass":True,"actualFullPNGs":len(screens),"metrics":len(metrics),"nativePlaques":len(ink),"minInkPx":min(ink),"nativeContrastCases":len(contrast_rows),"group1FillMinRatio":min(fill_ratios),"outlineStripPixelProofs":contrast_strips,"outlineMinPlateRatio":min(edge_ratios),"themePairs":pair_count,"sourcePointers":len(pointers),"motions":len(motions),"rawRows":len(raws),"nativeFiles":len(files),"nativeRequestBodies":len(seen),"nativeModuleBodies":len(blobbody),"pinnedOrbitRawCounterparts":orbit_count,"departure":4,"scope":"standalone documentary source and exact offline geometric badges only"},indent=2))
