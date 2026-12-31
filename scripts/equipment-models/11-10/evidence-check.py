"""Independent read-only verifier for actual custom dry fixture actual native evidence. No acceptance from anticipated data."""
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
def exact_import_operand(start,document):
 try:
  i=start["initiator"];f=i["stack"]["callFrames"][0];origin=urlsplit(document).scheme+"://"+urlsplit(document).netloc
  return i["type"]=="script" and f["url"]==origin+"/equipment-prototypes/11-10/current/session.mjs" and f["functionName"]=="importModule" and type(f["lineNumber"]) is int and f["lineNumber"]==20 and type(f["columnNumber"]) is int and f["columnNumber"]==78 and type(f["scriptId"]) is str and bool(f["scriptId"])
 except (KeyError,TypeError,IndexError):return False
def exact_operand_body(operand,pair,pw,compiled,published,pw_body,cdp_body,blob_start):
 try:
  n=pair["nativeBody"];want="71de21275d0b2d28f39e9a2a9d269453800cb38adda5f57f58b20aaf8d941917"
  # Named current source HTTP custody must predate its native execution.
  # The native source parse may be reported before source loadingFinished.
  events=pair["events"];parse=operand["scriptEvent"]
  if type(events) is not list or len(events)!=3 or not all(type(v) is int and v>0 for v in (*events,parse,blob_start)):return False
  request,response,finish=events
  if not (request<response<finish<blob_start and request<parse<blob_start and parse not in events):return False
  return operand["url"]==pair["url"]==pw["url"] and type(operand["pwRequestId"]) is int and operand["pwRequestId"]==pair["pwRequestId"]==pw["requestId"] and type(operand["cdpRequestId"]) is str and operand["cdpRequestId"]==pair["cdpRequestId"]==n["requestId"] and type(n["pwRequestId"]) is int and n["pwRequestId"]==pw["requestId"] and all(type(w) is int and w==10752 for w in (operand["sourceBytes"],pw["bytes"],n["bytes"])) and operand["sourceSHA"]==pw["sha256"]==n["sha256"]==want and pw["exact"] is True and pw["resourceType"]=="script" and n["representation"]=="exact" and type(compiled) is bytes and len(compiled)==10752 and sha(compiled)==want and compiled==published==pw_body==cdp_body
 except (KeyError,TypeError,ValueError):return False
def exact_operand_script(rows,start,context,nav,start_seq):
 try:
  f=start["initiator"]["stack"]["callFrames"][0];cc=context["record"]["context"];fr=nav["record"]["frame"]
  if not exact_import_operand(start,fr["url"]) or type(start_seq) is not int or type(cc["id"]) is not int or type(cc["uniqueId"]) is not str or not cc["uniqueId"] or cc["origin"]!=urlsplit(fr["url"]).scheme+"://"+urlsplit(fr["url"]).netloc or cc["auxData"]["isDefault"] is not True or cc["auxData"]["frameId"]!=fr["id"]:return False
  matches=[r for r in rows if r["event"]=="Debugger.scriptParsed" and r["record"].get("scriptId")==f["scriptId"]]
  if len(matches)!=1:return False
  item=matches[0];v=item["record"];aux=v["executionContextAuxData"]
  if not (all(type(i) is int for i in (nav["sequence"],context["sequence"],item["sequence"],v["executionContextId"],v["length"])) and nav["sequence"]<context["sequence"]<item["sequence"]<start_seq and v["url"]==f["url"] and v["executionContextId"]==cc["id"] and v["isModule"] is True and aux["isDefault"] is True and aux["type"]=="default" and aux["frameId"]==fr["id"] and v["length"]==10752 and v["hash"]=="71de21275d0b2d28f39e9a2a9d269453800cb38adda5f57f58b20aaf8d941917"):return False
  # Original source context must still be the same current document at operand.
  for r in rows:
   if not context["sequence"]<r["sequence"]<=start_seq:continue
   k=r["event"];q=r["record"]
   if k=="Runtime.executionContextsCleared" or (k=="Runtime.executionContextDestroyed" and (q.get("executionContextId")==cc["id"] or q.get("executionContextUniqueId")==cc["uniqueId"])) or (k=="Page.frameNavigated" and q["frame"].get("id")==fr["id"]):return False
  return True
 except (KeyError,TypeError,IndexError,ValueError):return False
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
def independently_typed_touch_legacy(q,mixed):
 if q["rawBefore"]!=q["rawAfter"] or q["writesBefore"]!=q["writesAfter"] or q["attemptsBefore"]!=q["attemptsAfter"] or "Authored local" in q["hitAfter"]:return False
 rows=q["rows"];total=2 if mixed else 1
 if len(rows)!=2*total or not independent_event_times(rows):return False
 if any(v["trusted"] is not True or v["target"] not in ("instrument",None) or v["type"]!="touch" or type(v["id"]) is not int or v["id"]<0 or type(v["primary"]) is not bool or type(v["button"]) is not int or type(v["buttons"]) is not int for v in rows):return False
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
def independently_typed_touch(q,mixed):
 try:
  if not independently_typed_touch_legacy(q,mixed):return False
  phases=q["phases"];a,b,c=phases;rows=q["rows"];roster=q["sourceRoster"];native=c["native"]
  if [x["name"] for x in phases]!=["before","down","terminal"] or a["native"]!=[] or b["native"]!=native[:len(b["native"])] or not independent_event_times(native) or not native_phase_valid(a,b) or not native_phase_valid(b,c):return False
  if [v for v in native if v["kind"] in ("pointerdown","pointerup","pointercancel")]!=rows or [v["kind"] for v in b["native"] if v["kind"] not in ("gotpointercapture",)]!=["pointerdown"]*(2 if mixed else 1):return False
  if any(v["id"]!=v["pointerId"] or v["type"]!=v["pointerType"] for v in rows):return False
  if not pointer_phase_prefix(phases,roster) or not pointer_phase_host(q,phases) or not all(v["pointerType"]=="touch" for v in native):return False
  if not all(type(q[k+suffix]) is str if k=="raw" else type(q[k+suffix]) is int and q[k+suffix]>=0 for k in ("raw","writes","attempts") for suffix in ("Before","After")) or not all(q[k+suffix]==v["evidence"][k] for k in ("raw","writes","attempts") for suffix,v in (("Before",a),("After",c))):return False
  starts={v["pointerId"]:v for v in rows if v["kind"]=="pointerdown"};return all(v["pointerId"] in starts and v["primary"] is starts[v["pointerId"]]["primary"] for v in native) and all(v["ray"]["hit"]["sourceNode"]=="sealed_central_cover" and v["ray"]["hit"]["action"] is None for v in starts.values())
 except (KeyError,TypeError,IndexError,ValueError,AssertionError):return False

def independently_visible_svg(q,visible):
 try:
  box=q["chartBox"];assert type(box) is list and len(box)==2 and all(type(v) in (int,float) and math.isfinite(v) for v in box)
  if type(q["chartHidden"]) is not bool or type(q["chartChildren"]) is not int or type(q["chartDisplay"]) is not str or type(q["chartText"]) is not list:return False
  if not visible:return q["chartHidden"] is True and q["chartDisplay"]=="none" and box==[0,0] and q["chartChildren"]==0 and q["chartText"]==[]
  text=q["chartText"];expected=["DETACHED IDEAL PAPER CARD",None,"R1","R2","3.3 kΩ","6.8 kΩ","1 V","normalized paper reference","NO FIXTURE CONNECTION"]
  return q["chartHidden"] is False and q["chartDisplay"]=="block" and min(box)>0 and len(text)==9 and text[1] in ("CONTINUOUS SERIES","OPEN GAP") and text[:1]+[None]+text[2:]==expected and q["chartChildren"]==(20 if text[1]=="OPEN GAP" else 18)
 except (KeyError,TypeError,AssertionError):return False
def check_png(q):
 p=file(q["name"]+".png");assert sha(p.read_bytes())==q["sha256"]
 encoded=Image.open(p);assert encoded.format=="PNG";im=encoded.convert("RGB");assert im.size==(q["width"],q["height"]);return im
def codes(s):return None if s is None else list(map(ord,s))
def typed_current_frame(f):
 try:
  def vec(a,n):return type(a) is list and len(a)==n and all(type(v) in (int,float) and math.isfinite(v) for v in a)
  c=f["camera"];r=f["rect"];b=f["backing"];v=f["viewport"]
  return all(type(f[k]) is str and bool(f[k]) for k in ("documentURL","sceneUUID","cameraUUID","sourceUUID")) and f["topDocument"] is f["rendererUUIDOwner"] is True and type(f["timeOrigin"]) in (int,float) and math.isfinite(f["timeOrigin"]) and f["timeOrigin"]>0 and type(f["observedTime"]) in (int,float) and math.isfinite(f["observedTime"]) and f["observedTime"]>=0 and type(f["sequence"]) is int and f["sequence"]>0 and type(c) is list and len(c)==4 and vec(c[0],3) and vec(c[1],4) and vec([c[2]],1) and c[2]>0 and vec(c[3],16) and c[3][0]>0 and c[3][5]>0 and c[3][10]<0 and c[3][15]==1 and all(c[3][i]==0 for i in (1,2,3,4,6,7,8,9,11)) and abs(math.hypot(*c[1])-1)<=1e-8 and vec(r,4) and r[2]>0 and r[3]>0 and type(b) is list and type(v) is list and len(b)==len(v)==2 and all(type(x) is int and x>0 for x in b+v)
 except (KeyError,TypeError,ValueError,IndexError):return False
def shared_current_bound(u,cb,target,case):
 try:
  a,z=case["before"],case["evidence"];f,g=a["frame"],z["frame"];doc=case["documentBefore"];m=u["matte"];d=m["first"]
  def n(v):return type(v) in (int,float) and math.isfinite(v) and v>=0
  def ints(*v):return all(type(x) is int and x>=0 for x in v)
  if not typed_current_frame(f) or not typed_current_frame(g) or case["documentAfter"]!=doc or f["documentURL"]!=doc["documentKey"][3] or not ints(doc["receiptCompletedMonotonicNs"],case["issueNs"],case["observedNs"]) or not doc["receiptCompletedMonotonicNs"]<=case["issueNs"]<=case["observedNs"]:return False
  if not all(f[k]==g[k] for k in ("documentURL","timeOrigin","sceneUUID","cameraUUID","sourceUUID","viewport","rect","backing")) or not all(m[k]==u[k]==cb[k]==f[k] for k in ("documentURL","timeOrigin")) or not all(m[k]==u[k]==f[k]==g[k]==a["passive"][k]==z["passive"][k] for k in ("sceneUUID","cameraUUID","sourceUUID")):return False
  if not ints(a["sequence"],z["sequence"],f["sequence"],g["sequence"],u["sequenceBefore"],u["sequence"],m["sequence"],cb["sequenceBefore"],cb["sequenceAfter"],cb["id"],u["callbackId"],a["contextId"],z["contextId"],u["contextId"],m["contextId"],d["contextId"],m["rawOrdinal"],m["ordinalBefore"],m["ordinalAfter"],d["ordinal"],m["argCount"]) or not (a["contextId"]==z["contextId"]==u["contextId"]==m["contextId"]==d["contextId"]>0 and cb["id"]==u["callbackId"]>0 and f["sequence"]==a["sequence"]<=cb["sequenceBefore"]==u["sequenceBefore"]<cb["sequenceAfter"]==u["sequence"]==m["sequence"]<=g["sequence"]==z["sequence"] and m["rawOrdinal"]>0 and m["argCount"]==2):return False
  clocks=[f["observedTime"],cb["started"],u["localStarted"],m["started"],d["observedTime"],m["completed"],u["localCompleted"],cb["completed"],g["observedTime"]]
  if not all(n(v) for v in clocks+[cb["nativeRAFTime"]]) or clocks!=sorted(clocks) or cb["nativeRAFTime"]>cb["started"] or cb["ran"] is not True or m["returned"] is not True or "thrown" in m:return False
  if not all(a[k]==z[k]==u[k]==m[k]==cb["beforeCounts"][k]==cb["afterCounts"][k] for k in ("writes","attempts")) or not all(ints(a[k],z[k],u[k],m[k],cb["beforeCounts"][k],cb["afterCounts"][k]) for k in ("reads","writes","attempts")) or not a["reads"]<=cb["beforeCounts"]["reads"]<=u["reads"]==m["reads"]<=cb["afterCounts"]["reads"]<=z["reads"]:return False
  if not type(a["raw"]) is str or not a["raw"]==z["raw"]==u["raw"]==m["raw"]==cb["rawBefore"]==cb["rawAfter"]:return False
  bound=[v for v in z["boundary"] if v["callbackId"]==cb["id"]]
  if len(bound)!=1:return False
  w=bound[0];before,after=w["before"],w["after"]
  if type(w["callbackId"]) is not int or w["receiver"] is not True or w["returned"] is not True or w["thrown"] is not None or not all(v["raw"]==a["raw"] and all(v[k]==f[k] for k in ("sceneUUID","cameraUUID","sourceUUID")) for v in (before,after)) or not ints(before["sequence"],after["sequence"]) or before["sequence"]!=cb["sequenceBefore"] or after["sequence"]!=cb["sequenceAfter"]:return False
  if not all(ints(before[k],after[k]) and before[k]==cb["beforeCounts"][k] and after[k]==cb["afterCounts"][k]==u[k]==m[k] for k in ("reads","writes","attempts")) or before["reads"]+1!=after["reads"] or any(before[k]!=after[k] for k in ("writes","attempts")):return False
  lease=a["nativeLease"];h=lease["held"];auth="Another station tab owns the writer lease" if case["name"]=="healthy-read-only" else "Exclusive writer lease" if case["name"]=="healthy-writer" else None
  return auth is not None and a["authority"]==z["authority"]==u["authority"]==auth and lease==z["nativeLease"] and lease["pending"]==[] and len(h)==1 and h[0]["name"]=="bts.instrument.11-10.current.v1" and h[0]["mode"]=="exclusive" and type(h[0]["clientId"]) is str and bool(h[0]["clientId"]) and a["held"]==z["held"]==[h[0]["name"]] and m["theme"]==target and type(d["args"]) is list and all(type(v) is int and v>=0 for v in d["args"])
 except (KeyError,TypeError,ValueError,IndexError):return False
def shared_matte_bound(u,cb,target,case):
 try:
  m=u["matte"];d=m["first"];expected={"light":[0.9098052978515625,0.8745116591453552,0.8078458905220032,1.0],"dark":[0.18824100494384766,0.184319406747818,0.17647621035575867,1.0]}[target]
  return shared_current_bound(u,cb,target,case) and m["theme"]==target and m["raw"]==u["raw"]==cb["rawBefore"]==cb["rawAfter"] and m["sequence"]==u["sequence"]==cb["sequenceAfter"]==cb["sequenceBefore"]+1 and all(m[k]==u[k] for k in ("sceneUUID","cameraUUID","sourceUUID")) and m["returned"] is True and m["receiver"] is m["canvasOwner"] is d["canvasOwner"] is d["defaultFramebuffer"] is True and d["lost"] is False and d["clearType"]=="[object Float32Array]" and d["clear"]==expected and all(type(v) in (int,float) for v in d["clear"]) and type(m["contextId"]) is type(d["contextId"]) is int and m["contextId"]==d["contextId"]>0 and all(type(m[k]) is int and m[k]>=0 for k in ("rawOrdinal","ordinalBefore","ordinalAfter")) and type(d["ordinal"]) is int and d["ordinal"]==m["ordinalBefore"]+1<=m["ordinalAfter"] and all(type(v) in (float,int) and math.isfinite(v) and v>=0 for v in (m["started"],d["observedTime"],m["completed"])) and m["started"]<=d["observedTime"]<=m["completed"] and type(m["timeOrigin"]) in (int,float) and math.isfinite(m["timeOrigin"]) and m["timeOrigin"]>0 and d["method"] in ("drawArrays","drawElements","drawArraysInstanced","drawElementsInstanced") and "[native code]" in d["nativeMethod"]
 except (KeyError,TypeError,ValueError):return False
def exact_native_matte(a,b,theme):
 try:
  m=a["matte"];d=m["first"];expected={"light":[0.9098052978515625,0.8745116591453552,0.8078458905220032,1.0],"dark":[0.18824100494384766,0.184319406747818,0.17647621035575867,1.0]}[theme]
  return m==b["matte"] and m["returned"] is True and "thrown" not in m and m["receiver"] is m["canvasOwner"] is d["canvasOwner"] is d["defaultFramebuffer"] is True and d["lost"] is False and m["argCount"]==2 and d["clearType"]=="[object Float32Array]" and type(d["clear"]) is list and all(type(v) in (int,float) and math.isfinite(v) for v in d["clear"]) and d["clear"]==expected and m["theme"]==theme and m["documentURL"]==a["document"]["documentKey"][3] and all(m[k]==a["admitted"][k] for k in ("sceneUUID","cameraUUID","sourceUUID","timeOrigin")) and m["sequence"]==a["sequence"]==b["sequence"] and m["raw"]==a["raw"]==b["raw"] and all(type(m[k]) is int and 0<=m[k]<=a[k]<=b[k] for k in ("reads","writes","attempts")) and all(type(m[k]) is int and m[k]>=0 for k in ("contextId","rawOrdinal","ordinalBefore","ordinalAfter","sequence")) and type(d["contextId"]) is int and m["contextId"]==d["contextId"]>0 and m["rawOrdinal"]>0 and type(d["ordinal"]) is int and d["ordinal"]==m["ordinalBefore"]+1<=m["ordinalAfter"] and d["method"] in ("drawArrays","drawElements","drawArraysInstanced","drawElementsInstanced") and "[native code]" in d["nativeMethod"] and type(d["args"]) is list and all(type(v) is int and v>=0 for v in d["args"]) and all(type(v) in (int,float) and math.isfinite(v) and v>=0 for v in (m["started"],d["observedTime"],m["completed"])) and m["started"]<=d["observedTime"]<=m["completed"]
 except (KeyError,TypeError,ValueError):return False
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
  if a["authority"]!="Exclusive writer lease" or type(a["raw"]) is not str or lease["pending"]!=[] or len(held)!=1 or held[0]["name"]!="bts.instrument.11-10.current.v1" or held[0]["mode"]!="exclusive" or type(held[0]["clientId"]) is not str or not held[0]["clientId"]:return False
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
ENTRY="/equipment-prototypes/11-10/current/index.html"
SOLVER="/equipment/11-10/solver.mjs"
SOLVER_SHA="6cd5b2bc09d047535895cc7666918e99f20bd10d1459a107ce5236928ff8072e"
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
 "/equipment-prototypes/11-10/current/station.css":("text/css; charset=utf-8","stylesheet"),
 "/equipment-prototypes/11-10/current/app.mjs?viewer-theme=1":("text/javascript; charset=utf-8","script"),
 **{"/equipment-prototypes/11-10/current/"+n:("text/javascript; charset=utf-8","script") for n in ("state.mjs","rig.mjs","session.mjs","consent.mjs","diagram.mjs")},
 **{"/vendor/three/"+n:("text/javascript; charset=utf-8","script") for n in ("three.module.js","three.core.js","OrbitControls.js")},
 SOLVER:("text/javascript; charset=utf-8","fetch"),
 "/equipment/11-10/reference-cases.json":("application/json; charset=utf-8","fetch"),"/equipment/11-10/card-example.json":("application/json; charset=utf-8","fetch"),"/equipment/11-10/verification.json":("application/json; charset=utf-8","fetch"),"/equipment/11-10/xr-manifest.json":("application/json; charset=utf-8","fetch"),
 "/equipment/11-10/fixture-concept-static.glb":("model/gltf-binary","fetch"),"/simulations/crystal-palace/working-models/11-10.glb.gz":("application/gzip","fetch"),
 "/fonts/bodoni/BodoniMT-Compressed.ttf":("font/ttf","font"),"/fonts/tex-gyre-schola/texgyreschola-regular.otf":("font/otf","font"),"/fonts/urw-base35/URWGothic-Demi.otf":("font/otf","font"),
 "/equipment/11-10/front.webp":("image/webp","image"),"/equipment/11-10/detail.webp":("image/webp","image")
}

assert len(MIMES)==27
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
 return h["url"]==base+SOLVER and h["status"]==200 and h["ok"] is True and h["type"]=="basic" and h["redirected"] is False and h["cache"]=="no-store, max-age=0" and h["contentType"]==MIMES[SOLVER][0] and h["contentEncoding"] is None and h["contentLength"]=="1642" and h["location"] is None and all(h[k]==z.get(v) for k,v in (("cache","cache-control"),("contentType","content-type"),("contentEncoding","content-encoding"),("contentLength","content-length"),("location","location")))
def native_document(b,q):
 if not q["peerOnly"]:return b["mainFrame"] and b["documentOrdinal"]==q["ordinal"] and b["documentURL"]==base+ENTRY and b["navigationRequest"]==(b["path"]==ENTRY)
 if b["path"]!="/qa-peer.html" or b["resourceType"]!="document" or not b["navigationRequest"] or b["documentURL"]!=base+"/qa-peer.html":return False
 if q["label"]=="area-identities":return not b["mainFrame"] and b["documentOrdinal"]==1
 if q["label"].startswith("pagehide-"):return b["mainFrame"] and b["documentOrdinal"]==2
 return b["mainFrame"] and b["documentOrdinal"]==1

summary=load("summary.json");assert summary["passQA"] is summary["materialComplete"] is True and summary["visualFailures"]==0 and summary["errors"]==summary["dialogs"]==summary["pendingRequestIds"]==[] and summary["browser"]
assert summary["metrics"]==20 and summary["pointers"]==7 and summary["motions"]==5 and summary["contexts"]==2 and summary["departureCases"]==4 and summary["layouts"]==5 and summary["charts"]==8 and summary["replacements"]==10 and summary["peers"]==17 and summary["themeProofs"]==3
assert load("errors.json")==load("dialogs.json")==load("visual-failures.json")==[]
screens=load("screens.json");assert len(screens)==summary["screens"]==47 and len({x["name"] for x in screens})==len(screens);[check_png(x) for x in screens]

ROOT="Original_MICROLED_CONCEPT_metric_source";HISTORY="Original_MICROLED_CONCEPT_Palace_dormant_comparator";K="bts.instrument.11-10.current.v1"
REVIEW=("overview","front","shell","display","badge","plan")
POSES={'overview': ([0.6, 0.36, 0.78], [0.134, 0.083, 0], 0.76, 100), 'front': ([0.134, 0.21, 0.85], [0.134, 0.083, 0], 0.76, 100), 'shell': ([-0.29, 0.2, 0.43], [0, 0.057, 0], 0.4, 50), 'display': ([0.287, 0.12, 0.58], [0.287, 0.085, 0.01], 0.42, 50), 'badge': ([0.305, 0.2, 0.48], [0.287, 0.029, 0.055], 0.22, 25), 'plan': ([0.134, 0.85, 0.0001], [0.134, 0.055, 0], 0.76, 100), 'donorCommon': ([0.6, 0.36, 0.78], [0.134, 0.083, 0], 0.76, 100), 'historyCommon': ([0.6, 0.36, 0.78], [0.134, 0.083, 0], 0.76, 100), 'donorFront': ([0.134, 0.083, 0.85], [0.134, 0.083, 0], 0.76, 100), 'historyFront': ([0.134, 0.083, 0.85], [0.134, 0.083, 0], 0.76, 100)}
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
direct=(dist/"equipment/11-10/fixture-concept-static.glb").read_bytes();history=gzip.decompress((dist/"simulations/crystal-palace/working-models/11-10.glb.gz").read_bytes())
assert sha(direct)=="ae3e76958cc1d0a1f15469c84c928ccbf3ac9869499aa5db73cd2c45edcadc73" and sha(history)=="ec9ba8a38adef862e9aedee9895824e23a6e4388d62c47b744c1f7c2be766e44"
def gltf(b):
 n=struct.unpack_from("<I",b,12)[0];return json.loads(b[20:20+n]),b[28+n:]
D,DB=gltf(direct);H,HB=gltf(history);assert len(D["nodes"])==34 and len(H["nodes"])==10
def bitmap_valid(rows):return rows==[]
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
DW=worlds(D,[0,0,0]);HW=worlds(H,[.126,-.928,.705]);assert len(DW)==34 and len(HW)==10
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
    a0,a1,a2=[pts[indices[k+x]] for x in range(3)];result.append((i,n.get("name"),"inert_block" in ancestry,double,a0,[a1[t]-a0[t] for t in range(3)],[a2[t]-a0[t] for t in range(3)]))
 return result
DT=triangles(D,DB,DW);HT=triangles(H,HB,HW);assert len(DT)==1008 and len(HT)==4933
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
 best=ray_nearest(r["camera"],r["rect"],xy,opened,historical);assert best is not None and (best[2]==node),(node,best,xy)
 h=r["hit"];owner=r["owner"];matched=[v for v in roster["meshes"] if v["index"]==best[1]]
 assert matched==[owner] and len(matched)==1 and owner["uuid"]==h["uuid"] and owner["nodeName"]==h["node"] and h["sourceNode"]==(owner["originalName"] if owner["originalName"] is not None else owner["nodeName"]) and owner["rootUUID"]==roster["sourceUUID"] and r["sceneUUID"]==roster["sceneUUID"] and r["cameraUUID"]==roster["cameraUUID"] and (r["historyUUID"] if historical else r["sourceUUID"])==roster["sourceUUID"] and type(r["frameSequence"]) is int
 assert all(type(a) in (int,float) and math.isfinite(a) for a in h["point"]+r["rayOrigin"]+r["rayDirection"]) and len(h["point"])==len(r["rayOrigin"])==len(r["rayDirection"])==3 and type(h["distance"]) in (int,float) and abs(best[0]-h["distance"])<1e-6 and closevec(best[3],h["point"],1e-6) and closevec(best[4],r["rayOrigin"],1e-6) and closevec(best[5],r["rayDirection"],1e-6),(node,best,h);return best
def exact_encoded_crop(raw,image):
 from io import BytesIO
 encoded=Image.open(BytesIO(raw));return encoded.format=="PNG" and encoded.size==image.size and encoded.convert("RGB").tobytes()==image.convert("RGB").tobytes()
def independent_gesture_shape(e,scene,expected_rect=None):
 def finite(a,n):return type(a) is list and len(a)==n and all(type(x) in (int,float) and math.isfinite(x) for x in a)
 try:
  r=e["ray"];c=r["camera"];h=r["hit"]
  return finite([e["x"],e["y"]],2) and all(type(e[k]) is str and e[k] and e[k]==scene[k] for k in ("sourceUUID","cameraUUID","sceneUUID")) and type(r["owned"]) is bool and r["rect"]==([120,80,800,600] if expected_rect is None else expected_rect) and finite(r["rect"],4) and type(c) is list and len(c)==4 and finite(c[0],3) and finite(c[1],4) and finite([c[2]],1) and c[2]>0 and finite(c[3],16) and (h is None or all(type(h[k]) is str and h[k] for k in ("node","sourceNode","uuid")) and finite(h["point"],3) and finite([h["distance"]],1) and h["distance"]>=0 and h["action"] in (None,dict(type="cycle",p=None),dict(type="tags",p=None)))
 except (KeyError,TypeError,ValueError):return False
def independent_gesture_action(pose,node):
 return "cycle" if node=="detached_card_select_badge" and pose in REVIEW else None
def independent_writer_bracket(a,b):
 try:
  def own(v):
   n=v["nativeLease"];h=n["held"];return v["authority"]=="Exclusive writer lease" and type(h) is list and len(h)==1 and n["pending"]==[] and h[0]["name"]=="bts.instrument.11-10.current.v1" and h[0]["mode"]=="exclusive" and type(h[0]["clientId"]) is str and bool(h[0]["clientId"]) and v["held"]==[dict(name=h[0]["name"],mode=h[0]["mode"])] and type(v["raw"]) is str and v["scene"]["reviewVisible"] is True and v["scene"]["canvasVisible"] is True and all(type(v[k]) is int and v[k]>=0 for k in ("reads","writes","attempts","draws"))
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
   if type(ray["frameSequence"]) is not int or ray["frameSequence"]!=sequence or ray["rect"]!=rect or ray["camera"][3]!=proj or not independent_mesh_owner_matches(ray,rb) or ray["hit"]["sourceNode"]!="detached_card_select_badge" or ray["hit"]["uuid"]!=q["projection"]["nodeUUID"] or ray["hit"]["action"]!=dict(type="cycle",p=None):return None
  # Actual metadata coordinates/buttons remain native event observations,
  # not equated to motion coordinates. Existing event/authority/lease
  # gates verify the complete stream after these phase-specific receipts.
  if type(a["raw"]) is not str or a["raw"]!=content("fixture-initial.json").decode() or a["raw"]!=b["raw"] or any(type(v[k]) is not int or v[k]!=0 for v in (a,b,*rows) for k in ("writes","attempts")):return None
  return [v[1] for v in phases]
 except (KeyError,IndexError,TypeError,ValueError):return None
def exact_source_projection(pr,roster):
 try:
  assert pr["local"]==[0,0,0] and all(type(v) in (int,float) for v in pr["local"])
  v=[z for z in roster["meshes"] if z["uuid"]==pr["nodeUUID"] and z["originalName"]==pr["name"]];assert len(v)==1 and v[0]["world"]==pr["worldMatrix"] and roster["sourceUUID"]==pr["sourceUUID"]
  def point(m,v):
   assert len(m)==16 and len(v)==3 and all(type(x) in (int,float) and math.isfinite(x) for x in m+v)
   x,y,z=v;w=1/(m[3]*x+m[7]*y+m[11]*z+m[15]);return [(m[i]*x+m[i+4]*y+m[i+8]*z+m[i+12])*w for i in range(3)]
  r=pr["rows"][4];camera=r["camera"];pos,quat,zoom,proj=camera
  assert pr["rect"]==r["rect"]==[120,80,800,600] and pr["projectionMatrix"]==proj and all(v["camera"]==camera and v["rect"]==pr["rect"] and v["sourceUUID"]==roster["sourceUUID"] and v["sceneUUID"]==roster["sceneUUID"] and v["cameraUUID"]==roster["cameraUUID"] for v in pr["rows"])
  x,y,z,w=quat;xx=2*x*x;xy=2*x*y;xz=2*x*z;yy=2*y*y;yz=2*y*z;zz=2*z*z;wx=2*w*x;wy=2*w*y;wz=2*w*z
  rot=[1-yy-zz,xy+wz,xz-wy,xy-wz,1-xx-zz,yz+wx,xz+wy,yz-wx,1-xx-yy];view=[rot[0],rot[3],rot[6],0,rot[1],rot[4],rot[7],0,rot[2],rot[5],rot[8],0,0,0,0,1];view[12:15]=[-sum(view[i+4*j]*pos[j] for j in range(3)) for i in range(3)]
  def close(a,b):return len(a)==len(b) and all(type(z) in (float,int) and math.isfinite(z) for z in a+b) and math.dist(a,b)<=1e-8
  assert close(view,pr["viewMatrix"])
  world=point(pr["worldMatrix"],pr["local"]);ndc=point(proj,point(pr["viewMatrix"],world));p=[120+(ndc[0]+1)*400,80+(1-ndc[1])*300]
  return close(world,pr["world"]) and close(ndc,pr["ndc"]) and close(p,pr["point"])
 except (KeyError,TypeError,AssertionError,IndexError,ValueError,ZeroDivisionError):return False
def current_gesture_bound(q):
 try:
  a,z=q["nativeFrameBefore"],q["nativeFrameAfter"];doc=q["documentBefore"];rows=q["native"]
  if not typed_current_frame(a) or not typed_current_frame(z) or q["documentAfter"]!=doc or a["documentURL"]!=doc["documentKey"][3] or not rows:return False
  keys=("documentURL","timeOrigin","sourceUUID","sceneUUID","cameraUUID","viewport")
  if not all(a[k]==z[k] for k in keys) or a["rect"]!=z["rect"] or a["backing"]!=z["backing"] or a["rect"]!=[120,80,800,600] or a["backing"]!=[800,600] or not a["sequence"]<=z["sequence"]:return False
  prior=a["observedTime"];prior_seq=a["sequence"];resize=q.get("name")=="resize-ABA"
  for i,v in enumerate(rows):
   f=v["frame"];r=v["ray"]
   if not typed_current_frame(f) or not all(f[k]==a[k]==z[k] for k in keys) or not all(f[k]==v[k]==r[k] for k in ("sourceUUID","sceneUUID","cameraUUID")) or f["camera"]!=r["camera"] or f["rect"]!=r["rect"] or f["sequence"]!=r["frameSequence"]:return False
   if not all(type(v[k]) in (int,float) and math.isfinite(v[k]) and v[k]>=0 for k in ("nativeTime","observedTime")) or not prior<=v["observedTime"]<=f["observedTime"]<=z["observedTime"] or v["nativeTime"]>v["observedTime"] or not prior_seq<=f["sequence"]<=z["sequence"]:return False
   x,y,w,h=f["rect"];assert 0<=x and 0<=y and x+w<=f["viewport"][0] and y+h<=f["viewport"][1] and f["backing"]==[w,h]
   if resize and v["kind"]=="gotpointercapture":
    m=q["observedResizes"][0]
    if f["rect"]!=[120,80,840,600] or f["backing"]!=m["backing"] or f["sequence"]!=m["sequence"] or f["camera"][3]!=m["projection"]:return False
   elif f["rect"]!=a["rect"] or f["backing"]!=a["backing"]:return False
   prior=f["observedTime"];prior_seq=f["sequence"]
  return True
 except (KeyError,TypeError,ValueError,IndexError,AssertionError):return False
def exact_gesture_plan(q,ordinary):
 try:
  if not current_gesture_bound(q):return False
  p=q["projection"]["point"];name="ordinary" if ordinary else q["name"]
  if not (type(p) is list and len(p)==2 and all(type(v) in (int,float) and math.isfinite(v) for v in p)):return False
  shift=lambda x,y:[p[0]+x,p[1]+y]
  want=[("pointerdown","mouse",p)]
  if ordinary and q["tiny"]:want.append(("pointermove","mouse",shift(1,0)));end=shift(1,0)
  elif name=="drag-return":want.extend([("pointermove","mouse",shift(12,9)),("pointermove","mouse",p)]);end=p
  elif name=="lost-capture":want.extend([("pointermove","mouse",shift(1,0)),("pointermove","mouse",shift(2,0))]);end=shift(2,0)
  elif name=="mouse-pen":want.append(("pointerup","pen",p));end=p
  else:end=p
  want.append(("pointerup","mouse",end))
  actual=[v for v in q["native"] if v["kind"] in ("pointerdown","pointermove","pointerup")]
  if len(actual)!=len(want) or not all((v["kind"],v["pointerType"])==(k,t) and [v["x"],v["y"]]==list(struct.unpack("<2f",struct.pack("<2f",*xy))) for v,(k,t,xy) in zip(actual,want)):return False
  # Each actual native observation is independently joined to its sampled frame,
  # not to a synthetic plan capture event; camera may change on a real tiny move.
  for v in actual:
   f=v["frame"];r=v["ray"]
   if not all(type(v[k]) is int and v[k]>=0 for k in ("reads","writes","attempts")) or not all(type(f[k]) in (int,float) and math.isfinite(f[k]) and f[k]>=0 for k in ("observedTime","timeOrigin")):return False
   if f["topDocument"] is not True or f["rendererUUIDOwner"] is not True or f["documentURL"]!=q["documentBefore"]["documentKey"][3] or q["documentBefore"]!=q["documentAfter"] or f["rect"]!=r["rect"] or f["backing"]!=[r["rect"][2],r["rect"][3]] or f["sequence"]!=r["frameSequence"] or f["camera"]!=r["camera"] or not all(f[k]==r[k]==v[k] for k in ("sceneUUID","cameraUUID","sourceUUID")):return False
   if type(f["sequence"]) is not int or v["observedTime"]>f["observedTime"] or not all(type(x) is int and x>0 for x in f["backing"]+f["viewport"]):return False
  return type(q["driverIssueNs"]) is int and type(q["driverReturnNs"]) is int and q["documentBefore"]["receiptCompletedMonotonicNs"]<=q["driverIssueNs"]<=q["driverReturnNs"]<=q["driverObservedNs"] and type(q["driverObservedNs"]) is int
 except (KeyError,TypeError,IndexError,ValueError,struct.error,OverflowError):return False
def front_occlusion_hover_bound(a,q,old):
 try:
  if a["name"]!="front-occlusion-approach" or a["nativeBefore"]!=[] or not current_gesture_bound(a) or len(a["native"])!=1:return False
  e=a["native"][0];f=e["frame"];r=e["ray"];ready=a["ready"];g=ready["frame"];b=a["after"];projected=q["rows"][4]
  if [e["kind"],e["pointerType"]]!=["pointermove","mouse"] or e["trusted"] is not True or e["primary"] is not True or e["targetInstrument"] is not True or e["currentDocument"] is not True or e["targetDocument"] is not False or e["targetNode"]!="CANVAS" or e["target"]!="instrument" or type(e["pointerId"]) is not int or e["pointerId"]<0 or type(e["button"]) is not int or e["button"]!=-1 or type(e["buttons"]) is not int or e["buttons"]!=0:return False
  if [e["x"],e["y"]]!=list(struct.unpack("<2f",struct.pack("<2f",*q["point"]))) or not all(type(e[k]) in (int,float) and math.isfinite(e[k]) for k in ("x","y")):return False
  if r["owned"] is not True or r["hit"]["sourceNode"]!="empty_fixed_base_center_cowl" or r["hit"]["action"] is not None or r["hit"]["uuid"]!=projected["hit"]["uuid"] or r["owner"]!=projected["owner"] or r["sourceUUID"]!=q["sourceUUID"] or r["pose"]!="front" or r["review"] is not True:return False
  if not independent_writer_bracket(old,b) or not all(old[k]==b[k] for k in ("raw","writes","attempts")) or e["raw"]!=old["raw"] or e["authority"]!=old["authority"] or not all(type(e[k]) is int and old[k]<=e[k]<=b[k] for k in ("reads","writes","attempts")):return False
  if old["scene"]["sourceUUID"]!=q["sourceUUID"] or not all(f[k]==old["scene"][k]==b["scene"][k] for k in ("sceneUUID","cameraUUID","sourceUUID")):return False
  if not typed_current_frame(g) or json.dumps(ready["event"],sort_keys=True)!=json.dumps(e,sort_keys=True) or not all(g[k]==f[k]==a["nativeFrameAfter"][k] for k in ("documentURL","timeOrigin","sourceUUID","sceneUUID","cameraUUID","viewport","rect","backing")):return False
  if not f["sequence"]<=g["sequence"]<=a["nativeFrameAfter"]["sequence"] or (f["sequence"]==g["sequence"] and f["camera"]!=g["camera"]) or (g["sequence"]==a["nativeFrameAfter"]["sequence"] and g["camera"]!=a["nativeFrameAfter"]["camera"]):return False
  if not a["nativeFrameBefore"]["camera"]==f["camera"]==g["camera"]==a["nativeFrameAfter"]["camera"]:return False
  ts=[f["observedTime"],g["observedTime"],ready["localObservedTime"],a["nativeFrameAfter"]["observedTime"],a["localObservedTime"]]
  if any(type(x) not in (int,float) or not math.isfinite(x) or x<0 for x in ts) or ts!=sorted(ts):return False
  h=[a["documentBefore"]["receiptCompletedMonotonicNs"],a["driverIssueNs"],a["driverReturnNs"],a["readyObservedNs"],a["driverObservedNs"]]
  return all(type(x) is int and x>=0 for x in h) and h==sorted(h)
 except (KeyError,TypeError,ValueError,IndexError,AssertionError,struct.error,OverflowError):return False

def front_occlusion_driver_bound(q):
 try:
  a=q["approach"];clear=q["clear"];p=q["plan"];before=q["before"];after=q["after"];rows=q["events"];roster=q["source"];projection=q["projection"]
  if not front_occlusion_hover_bound(a,projection,before) or not exact_gesture_plan(p,True) or p["native"]!=rows or p["projection"]!=projection or p["name"]!="front-occlusion" or p["tiny"] is not False:return False
  e=a["native"][0]
  if not independent_mesh_owner_matches(e["ray"],roster) or not independent_writer_bracket(a["after"],after) or not all(before[k]==a["after"][k]==after[k] for k in ("raw","writes","attempts")):return False
  if type(clear["before"]) is not list or json.dumps(clear["before"],sort_keys=True)!=json.dumps(a["native"],sort_keys=True) or clear["after"]!=[] or type(clear["after"]) is not list:return False
  f=clear["frame"];b=a["nativeFrameAfter"];z=p["nativeFrameBefore"]
  if not typed_current_frame(f) or not all(f[k]==b[k]==z[k] for k in ("documentURL","timeOrigin","sourceUUID","sceneUUID","cameraUUID","viewport","rect","backing","camera")) or not b["sequence"]<=f["sequence"]<=z["sequence"]:return False
  t=[a["localObservedTime"],f["observedTime"],clear["localObservedTime"],z["observedTime"]]
  if any(type(v) not in (int,float) or not math.isfinite(v) or v<0 for v in t) or t!=sorted(t):return False
  if not a["documentBefore"]==a["documentAfter"]==p["documentBefore"]==p["documentAfter"]:return False
  ds=q["clickDrivers"]
  if type(ds) is not list or len(ds)!=2 or [(d["method"],d["button"]) for d in ds]!=[("mouse.down","left"),("mouse.up","left")]:return False
  h=[a["driverObservedNs"],clear["issueNs"],clear["observedNs"],p["driverIssueNs"],ds[0]["issueNs"],ds[0]["returnNs"],ds[1]["issueNs"],ds[1]["returnNs"],p["driverReturnNs"],p["driverObservedNs"]]
  if any(type(v) is not int or v<0 for v in h) or h!=sorted(h) or p["driverIssueNs"]!=ds[0]["issueNs"] or p["driverReturnNs"]!=ds[1]["returnNs"]:return False
  motion=[v for v in rows if v["kind"] in ("pointerdown","pointerup")]
  if [v["kind"] for v in motion]!=["pointerdown","pointerup"] or not all(type(v["pointerId"]) is int and v["pointerId"]==e["pointerId"] for v in motion):return False
  return all(v["ray"]["hit"]["sourceNode"]=="empty_fixed_base_center_cowl" and v["ray"]["hit"]["uuid"]==e["ray"]["hit"]["uuid"] and v["ray"]["hit"]["action"] is None for v in motion)
 except (KeyError,TypeError,ValueError,IndexError,AssertionError,struct.error,OverflowError):return False

def independent_native_gesture(q,ordinary):
 # Complete ordered actual canvas event stream. Native capture coordinates
 # are metadata, not the motion coordinates. Actual source action and
 # authority are separate predicates; no synthetic positive or Bool IDs.
 try:
  if not exact_gesture_plan(q,ordinary):return False
  a,b=q["before"],q["after"];rows=q["native"];scene=a["scene"]
  if not independent_writer_bracket(a,b) or not independent_event_times(rows) or q["projection"]["sourceUUID"]!=scene["sourceUUID"]:return False
  if ordinary:
   button=q["button"];code={"left":0,"middle":1,"right":2}[button];buttons={"left":1,"middle":4,"right":2}[button];action=independent_gesture_action(q["pose"],q["node"]);delta=int(action is not None and button=="left")
   if q["action"]!=action:return False
   name="ordinary"
  else:code=0;buttons=1;name=q["name"];delta=0
  pose=q["pose"] if ordinary else "front" if name in ("passive-active","active-passive","mouse-pen") else "front"
  review=pose in REVIEW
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
  if not exact_source_projection(q["projection"],rb):return False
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
   pose="front" if name in ("passive-active","active-passive","mouse-pen") else "front"
   for v in [d,*moves,*pen,u]:
    h=v["ray"]["hit"]
    if not h or h["action"]!=(dict(type=independent_gesture_action(pose,h["sourceNode"]),p=None) if independent_gesture_action(pose,h["sourceNode"]) else None):return False
   expected_nodes={"mouse-pen":("sealed_central_cover","sealed_central_cover")}
   want=expected_nodes.get(name)
   if want is not None and (d["ray"]["hit"]["sourceNode"],u["ray"]["hit"]["sourceNode"])!=want:return False
   if want is None and d["ray"]["hit"]["sourceNode"]!="detached_card_select_badge":return False
   if name in ("lost-capture","resize-ABA","view-reset") and u["ray"]["hit"]["sourceNode"]!="detached_card_select_badge":return False
  return True
 except (KeyError,TypeError,ValueError,IndexError,AssertionError):return False
def native_frame_valid(f):
 def vec(x,n):return type(x) is list and len(x)==n and all(type(v) in (int,float) and math.isfinite(v) for v in x)
 try:
  c=f["camera"];r=f["rect"];b=f["backing"];vp=f["viewport"]
  return all(type(f[k]) is str and bool(f[k]) for k in ("sourceUUID","cameraUUID","sceneUUID","documentURL")) and type(f["timeOrigin"]) in (float,int) and math.isfinite(f["timeOrigin"]) and f["timeOrigin"]>=0 and type(f["observedTime"]) in (int,float) and math.isfinite(f["observedTime"]) and f["observedTime"]>=0 and f["topDocument"] is f["rendererUUIDOwner"] is True and type(f["sequence"]) is int and f["sequence"]>=0 and type(c) is list and len(c)==4 and vec(c[0],3) and vec(c[1],4) and vec([c[2]],1) and c[2]>0 and vec(c[3],16) and vec(r,4) and r==[120,80,800,600] and b==[800,600] and all(type(v) is int for v in b) and len(vp)==2 and all(type(v) is int and v>0 for v in vp)
 except (KeyError,TypeError,IndexError,ValueError):return False
def native_phase_valid(a,b):
 try:
  x,y=a["evidence"],b["evidence"];f,g=a["frame"],b["frame"];doc=a["document"];h=doc["cdpAnchor"]
  return type(doc["receiptCompletedMonotonicNs"]) is int and doc["receiptCompletedMonotonicNs"]>=0 and independent_writer_bracket(x,y) and native_frame_valid(f) and native_frame_valid(g) and a["document"]==b["document"] and f["documentURL"]==g["documentURL"]==doc["documentKey"][3]==h["url"] and all(f[k]==g[k] for k in ("sceneUUID","cameraUUID","sourceUUID","timeOrigin","rect","backing","viewport")) and all(x["scene"][k]==f[k] and y["scene"][k]==g[k] for k in ("sceneUUID","cameraUUID","sourceUUID")) and x["draws"]==f["sequence"]<=g["sequence"]==y["draws"] and all(type(z["observedMonotonicNs"]) is int and z["observedMonotonicNs"]>=doc["receiptCompletedMonotonicNs"] for z in (a,b)) and a["observedMonotonicNs"]<=b["observedMonotonicNs"] and all(type(v["localObservedTime"]) in (int,float) and math.isfinite(v["localObservedTime"]) and v["frame"]["observedTime"]<=v["localObservedTime"] and all(type(e["observedTime"]) in (int,float) and math.isfinite(e["observedTime"]) and e["observedTime"]<=v["localObservedTime"] for e in v["native"]) for v in (a,b)) and a["localObservedTime"]<=b["localObservedTime"] and all(x[k]==y[k] for k in ("raw","writes","attempts"))
 except (KeyError,TypeError,IndexError,ValueError):return False
def native_phase_event(e,a,b,roster=None):
 try:
  f=e["frame"];x,y=a["evidence"],b["evidence"];kind=e["kind"];r=e["ray"];owner=e["targetInstrument"] is True and e["targetNode"]=="CANVAS" and e["target"]=="instrument" and e["targetDocument"] is False
  document=e["targetDocument"] is True and e["targetNode"]=="#document" and e["targetInstrument"] is False and e.get("target") is None
  if not native_phase_valid(a,b) or not native_frame_valid(f) or e["trusted"] is not True or e["currentDocument"] is not True or not (owner or (document and kind in ("pointerup","pointercancel","lostpointercapture"))) or type(e["primary"]) is not bool or e["pointerType"] not in ("mouse","pen","touch") or type(e["pointerId"]) is not int or e["pointerId"]<0 or type(e["button"]) is not int or type(e["buttons"]) is not int or e["buttons"]<0 or not all(type(e[k]) in (int,float) and math.isfinite(e[k]) for k in ("x","y")) or not independent_event_times([e]):return False
  if not all(f[k]==a["frame"][k]==b["frame"][k] for k in ("sceneUUID","cameraUUID","sourceUUID","documentURL","timeOrigin","rect","backing","viewport")) or not a["frame"]["sequence"]<=f["sequence"]<=b["frame"]["sequence"] or not a["localObservedTime"]<=e["observedTime"]<=f["observedTime"]<=b["localObservedTime"] or not all(e[k]==f[k] for k in ("sceneUUID","cameraUUID","sourceUUID")) or e["raw"]!=x["raw"] or e["authority"]!=x["authority"] or not all(type(e[k]) is int and x[k]<=e[k]<=y[k] for k in ("reads","writes","attempts")):return False
  if document:return r is None
  if not isinstance(r,dict) or r["camera"]!=f["camera"] or r["rect"]!=f["rect"] or r["frameSequence"]!=f["sequence"] or not all(r[k]==f[k] for k in ("sceneUUID","cameraUUID","sourceUUID")):return False
  # Capture/terminal native coordinates remain metadata; no movement proof inferred.
  def vec(v):return type(v) is list and len(v)==3 and all(type(x) in (float,int) and math.isfinite(x) for x in v)
  if not vec(r["rayOrigin"]) or not vec(r["rayDirection"]) or not math.isclose(math.hypot(*r["rayDirection"]),1,abs_tol=1e-9):return False
  if kind not in ("pointerdown","pointermove"):
   h=r["hit"]
   return type(r["owned"]) is bool and (r["owner"] is None if h is None else all(type(h[k]) is str and h[k] for k in ("node","uuid")) and vec(h["point"]) and type(h["distance"]) in (int,float) and math.isfinite(h["distance"]) and h["distance"]>=0 and (r["owner"] is None or independent_mesh_owner_matches(r,roster)))
  return roster is not None and r["owned"] is True and independent_mesh_owner_matches(r,roster)
 except (KeyError,TypeError,IndexError,ValueError):return False
def pointer_phase_prefix(phases,roster):
 try:
  if type(phases) is not list or len(phases)<2 or phases[0]["native"]!=[]:return False
  complete=phases[-1]["native"]
  if not independent_event_times(complete):return False
  for a,b in zip(phases,phases[1:]):
   x,y=a["native"],b["native"]
   if type(x) is not list or type(y) is not list or y[:len(x)]!=x or len(y)<len(x) or not native_phase_valid(a,b):return False
   if not all(native_phase_event(v,a,b,roster) for v in y[len(x):]):return False
  return all(v["frame"]["sequence"]<=w["frame"]["sequence"] and v["frame"]["observedTime"]<=w["frame"]["observedTime"] and all(v[k]<=w[k] for k in ("reads","writes","attempts")) for v,w in zip(complete,complete[1:]))
 except (KeyError,TypeError,IndexError,ValueError,AssertionError):return False
def pointer_phase_host(q,phases,preparatory=False):
 try:
  before,down=phases[:2];terminal=phases[-1];issue=q["issueMonotonicNs"];observed=q["observedMonotonicNs"];receipt=before["document"]["receiptCompletedMonotonicNs"]
  stamps=[receipt,issue,observed]+[p["observedMonotonicNs"] for p in phases]
  if not all(type(v) is int and v>=0 for v in stamps) or not receipt<=issue or not terminal["observedMonotonicNs"]<=observed or not all(a["observedMonotonicNs"]<=b["observedMonotonicNs"] for a,b in zip(phases,phases[1:])):return False
  if preparatory:return issue<=before["observedMonotonicNs"]<=down["observedMonotonicNs"]
  return before["observedMonotonicNs"]<=issue<=down["observedMonotonicNs"]
 except (KeyError,TypeError,IndexError,ValueError):return False
for name,mixed in (("touch-multipointer.json",True),("touch-cancel.json",False)):assert independently_typed_touch(load(name),mixed)
cap=load("native-capture-phases.json");ph=cap["phases"];assert cap["complete"] and [v["name"] for v in ph]==["beforeDown","afterDown","afterMove1","beforeRelease","afterRelease","afterMove2","beforeUp","afterUp"]
native=ph[-1]["native"];assert [v["kind"] for v in native]==["pointerdown","gotpointercapture","pointermove","lostpointercapture","pointermove","pointerup"] and independent_event_times(native)
pid=native[0]["pointerId"];assert type(pid) is int and all(v["trusted"] is True and v["pointerId"]==pid and v["pointerType"]=="mouse" and v["targetInstrument"] and independent_gesture_shape(v,ph[0]["scene"]) for v in native)
assert [v["hasCapture"] for v in ph]==[None,True,True,True,False,False,False,False] and [len(v["native"]) for v in ph]==[0,1,3,3,3,5,5,6] and all(v["native"]==native[:len(v["native"])] and v["raw"]==ph[0]["raw"] and v["held"]==ph[0]["held"] and v["authority"]==ph[0]["authority"]=="Exclusive writer lease" for v in ph)
assert ph[0]["held"][0]["mode"]=="exclusive" and ph[0]["held"][0]["name"]==K and ph[0]["held"][0]["clientId"] and native[1]["observedTime"]<=ph[3]["observedTime"]<=ph[4]["observedTime"]<=native[3]["observedTime"]<=ph[6]["observedTime"]<=native[-1]["observedTime"]
def wheel_native_binding(q):
 try:
  a,b=q["before"],q["after"];e=q["events"];pa,pb=a["phase"],b["phase"];fa,fb=pa["frame"],pb["frame"]
  if a["events"]!=pa["native"] or b["events"]!=pb["native"] or pb["native"]!=pa["native"]+e or not native_phase_valid(pa,pb) or a["document"]!=pa["document"] or b["document"]!=pb["document"] or a["camera"]!=fa["camera"] or b["camera"]!=fb["camera"] or a["scene"]!=pa["evidence"]["scene"] or b["scene"]!=pb["evidence"]["scene"]:return False
  if not all(type(q[k]) is int and q[k]>=0 for k in ("issueMonotonicNs","driverReturnedMonotonicNs","observedMonotonicNs")) or not pa["observedMonotonicNs"]<=q["issueMonotonicNs"]<=q["driverReturnedMonotonicNs"]<=pb["observedMonotonicNs"]<=q["observedMonotonicNs"]:return False
  if not all(r["raw"]==r["phase"]["evidence"]["raw"] and r["authority"]==r["phase"]["evidence"]["authority"] and r["lease"]==r["phase"]["evidence"]["nativeLease"]["held"] and r["reads"]==r["phase"]["evidence"]["reads"] and r["sequence"]==r["phase"]["frame"]["sequence"] and r["writes"]==r["phase"]["evidence"]["writes"] and r["attempts"]==r["phase"]["evidence"]["attempts"] for r in (a,b)):return False
  for v in e:
   f=v["frame"]
   if not native_frame_valid(f) or not all(f[k]==fa[k]==fb[k] for k in ("documentURL","timeOrigin","sceneUUID","cameraUUID","sourceUUID","rect","backing","viewport")) or not fa["sequence"]<=f["sequence"]<=fb["sequence"] or not pa["localObservedTime"]<=v["observedTime"]<=f["observedTime"]<=pb["localObservedTime"] or v["raw"]!=a["raw"] or v["authority"]!=a["authority"] or type(v["reads"]) is not int or not a["reads"]<=v["reads"]<=b["reads"] or not all(type(v[k]) is int and v[k]==a[k] for k in ("writes","attempts")):return False
   if v["kind"]=="wheel":
    if v["targetInstrument"] is not True or v["targetDocument"] is not False or v["targetNode"]!="CANVAS" or v["target"]!="instrument" or type(v["deltaMode"]) is not int or v["deltaMode"]!=0 or not all(type(v[k]) in (int,float) and math.isfinite(v[k]) for k in ("x","y","deltaX","deltaY")) or v["deltaY"]!=-100 or v["deltaX"]!=0 or not all(type(w) in (int,float) and math.isfinite(w) for w in q["point"]) or len(q["point"])!=2 or not (fa["rect"][0]<=v["x"]<fa["rect"][0]+fa["rect"][2] and fa["rect"][1]<=v["y"]<fa["rect"][1]+fa["rect"][3]) or not all(math.floor(w)<=v[k]<=math.ceil(w) for k,w in zip(("x","y"),q["point"])):return False
   else:
    if v["targetInstrument"] is not False or v["targetNode"] not in ("#document","BODY","BUTTON") or type(v["targetDocument"]) is not bool or v["targetDocument"] is not (v["targetNode"]=="#document") or any(v[k] is not None for k in ("x","y","deltaMode","deltaX","deltaY")):return False
  reset=q["reset"]
  if q["name"] in ("native-pinch","synthetic-control-down-then-native-pinch","genuine-control-down","native-pinch-after-control-up"):
   if reset is None:return False
   x,y=reset["before"],reset["after"];v=reset["event"]
   if not native_phase_valid(x,y) or y["frame"]["camera"]!=fa["camera"] or fa["camera"][2]!=1 or y["frame"]["sequence"]>fa["sequence"] or y["document"]!=pa["document"] or y["observedMonotonicNs"]>pa["observedMonotonicNs"] or y["localObservedTime"]>pa["localObservedTime"] or v["raw"]!=x["evidence"]["raw"] or v["authority"]!=x["evidence"]["authority"] or not all(type(v[k]) is int and x["evidence"][k]<=v[k]<=y["evidence"][k] for k in ("reads","writes","attempts")) or not all(v["frame"][k]==x["frame"][k]==y["frame"][k] for k in ("sourceUUID","sceneUUID","cameraUUID","rect","backing","viewport")) or v["kind"]!="click" or v["trusted"] is not True or v["targetNode"]!="BUTTON" or v["pose"]!="front" or v["current"]!="document" or v["frame"]["documentURL"]!=fa["documentURL"] or v["frame"]["timeOrigin"]!=fa["timeOrigin"] or not native_frame_valid(v["frame"]) or not x["frame"]["sequence"]<=v["frame"]["sequence"]<=y["frame"]["sequence"] or y["native"]!=x["native"]+[v] or not x["localObservedTime"]<=v["observedTime"]<=v["frame"]["observedTime"]<=y["localObservedTime"] or not independent_event_times([v]):return False
  elif reset is not None:return False
  return True
 except (KeyError,TypeError,IndexError,ValueError):return False
def wheel_reset_keys(reset,prior,current):
 try:
  x,y=reset["before"],reset["after"];before=prior["after"]["phase"];after=current["before"]["phase"];a,b=x["companion"],y["companion"];click=reset["event"]
  if not native_phase_valid(before,x) or not native_phase_valid(x,y) or not native_phase_valid(y,after) or not prior["observedMonotonicNs"]<=x["observedMonotonicNs"] or a!=before["native"] or b!=after["native"] or b[:len(a)]!=a:return False
  extra=b[len(a):]
  if [(v["kind"],v["trusted"],v["key"]) for v in extra]!=[("keydown",True," "),("keyup",True," ")] or not independent_event_times(extra+[click]):return False
  for v in extra:
   f=v["frame"]
   if v["trusted"] is not True or v["ctrl"] is not False or v["current"]!="document" or v["targetNode"]!="BUTTON" or v["targetInstrument"] is not False or v["targetDocument"] is not False or v["pose"]!="front" or any(v[k] is not None for k in ("x","y","deltaMode","deltaX","deltaY")) or not native_frame_valid(f) or not all(f[k]==x["frame"][k]==y["frame"][k] for k in ("sceneUUID","cameraUUID","sourceUUID","documentURL","timeOrigin","rect","backing","viewport")) or not x["frame"]["sequence"]<=f["sequence"]<=y["frame"]["sequence"] or not x["localObservedTime"]<=v["observedTime"]<=f["observedTime"]<=y["localObservedTime"] or v["raw"]!=x["evidence"]["raw"] or v["authority"]!=x["evidence"]["authority"] or not all(type(v[k]) is int and x["evidence"][k]<=v[k]<=y["evidence"][k] for k in ("reads","writes","attempts")):return False
  return click["targetInstrument"] is False and click["targetDocument"] is False and extra[0]["target"]==extra[1]["target"]==click["target"] and extra[0]["frame"]["observedTime"]<=extra[1]["frame"]["observedTime"]<=click["frame"]["observedTime"]
 except (KeyError,TypeError,IndexError,ValueError):return False
def wheel_observer_order(rows):
 try:
  if rows[0]["before"]["phase"]["native"]!=[]:return False
  reset_prefix=[]
  for prior,current in zip(rows,rows[1:]):
   a,b=prior["after"]["phase"],current["before"]["phase"]
   if not native_phase_valid(a,b) or prior["observedMonotonicNs"]>b["observedMonotonicNs"]:return False
   if current["reset"] is None:
    if a["native"]!=b["native"]:return False
   else:
    if not wheel_reset_keys(current["reset"],prior,current) or current["reset"]["before"]["native"]!=reset_prefix:return False
    reset_prefix=current["reset"]["after"]["native"]
  all_events=rows[-1]["after"]["phase"]["native"]
  return independent_event_times(all_events) and all(a["frame"]["sequence"]<=b["frame"]["sequence"] and a["frame"]["observedTime"]<=b["frame"]["observedTime"] and all(a[k]<=b[k] for k in ("reads","writes","attempts")) for a,b in zip(all_events,all_events[1:]))
 except (KeyError,TypeError,IndexError,ValueError):return False
def independent_wheel_rows(q):
 try:
  names=["synthetic-wheel","ordinary-wheel","native-pinch","synthetic-control-down-then-native-pinch","genuine-control-down","synthetic-control-up-then-native-wheel","genuine-control-up","native-pinch-after-control-up"];patterns=[[("wheel",False,None)],[("wheel",True,None)],[("wheel",True,None)],[("keydown",False,"Control"),("wheel",True,None)],[("keydown",True,"Control")],[("keyup",False,"Control"),("wheel",True,None)],[("keyup",True,"Control")],[("wheel",True,None)]]
  if [x["name"] for x in q]!=names or not wheel_observer_order(q):return False
  for i,r in enumerate(q):
   a,b,e=r["before"],r["after"],r["events"];lease=a["lease"]
   if not wheel_native_binding(r):return False
   if a["document"]!=b["document"] or type(a["raw"]) is not str or a["raw"]!=b["raw"] or lease!=b["lease"] or len(lease)!=1 or (lease[0]["name"],lease[0]["mode"])!=(K,"exclusive") or type(lease[0]["clientId"]) is not str or not lease[0]["clientId"] or a["authority"]!=b["authority"] or a["authority"]!="Exclusive writer lease" or a["scene"]["sourceUUID"]!=b["scene"]["sourceUUID"]:return False
   if not all(type(x[k]) is int and x[k]>=0 for x in (a,b) for k in ("reads","writes","attempts","sequence")) or a["writes"]!=b["writes"] or a["attempts"]!=b["attempts"]:return False
   if [(v["kind"],v["trusted"],v["key"]) for v in e]!=patterns[i] or b["events"][len(a["events"]):]!=e or not independent_event_times(e) or not all(type(v["trusted"]) is bool and type(v["ctrl"]) is bool and v["current"]=="document" for v in e):return False
   if i in (0,4,6):
    if any(a[k]!=b[k] for k in ("camera","sequence","reads")):return False
   elif b["sequence"]<=a["sequence"] or e[-1]["target"]!="instrument" or e[-1]["deltaY"]!=-100 or e[-1]["deltaMode"]!=0 or e[-1]["ctrl"] is not (i!=1):return False
  if any(v["before"]["camera"]!=q[0]["before"]["camera"] for v in q if v["reset"] is not None):return False
  ordinary,pinch=q[1]["after"]["camera"][2],q[2]["after"]["camera"][2]
  return all(type(x) in (int,float) and math.isfinite(x) for x in (ordinary,pinch)) and 1<ordinary<pinch and q[3]["after"]["camera"][2]==q[7]["after"]["camera"][2]==pinch and q[5]["after"]["camera"][2]==ordinary
 except (KeyError,TypeError,IndexError,ValueError):return False
# Exact pinned Playwright v1.57.0 upstream implementation from input.ts and
# chromium/crInput.ts. Hashes refer to those verified public source files;
# Playwright's actual emitted native events are observed separately.
UNHELD_TRANSPORT_SOURCE={"playwright":"1.57.0","input.ts":"927abf1b1cea880aae7c82117760d9782abe8026d17b0eb94bc55ecdf310cc5f","crInput.ts":"a062f16381a5369d2378ea656571cad6699f8bf149366bfeec7c48f52ff6b15c"}
def unheld_driver_specs(q):
 typ=q["pointerType"];start=q["start"];one=q["move1"];two=q["move2"];terminal=q["terminalPoint"]
 def packet(kind,p,button,buttons):
  v=dict(type=kind,x=p[0],y=p[1],button=button,buttons=buttons,modifiers=0,pointerType=typ)
  if kind!="mouseReleased":v["force"]=.5 if buttons else 0
  if kind!="mouseMoved":v["clickCount"]=1
  return dict(method="Input.dispatchMouseEvent",packet=v)
 if typ=="mouse":
  prepare=dict(method="playwright.mouse.move",point=start);down=dict(method="playwright.mouse.down",button="left");held=dict(method="playwright.mouse.move",point=one);up=dict(method="playwright.mouse.up",button="left",trackedTerminal=terminal)
 elif typ=="pen":
  prepare=packet("mouseMoved",start,"none",0);down=packet("mousePressed",start,"left",1);held=packet("mouseMoved",one,"left",1);up=packet("mouseReleased",terminal,"left",0)
 else:raise ValueError("Unexpected requested pointer type")
 return [prepare,down,held,dict(method="native.releasePointerCapture",pointerId=q.get("pointerId")),packet("mouseMoved",two,"none",0),up]
def unheld_exact_value(a,b):
 if type(a) is not type(b):return False
 if type(a) is dict:return a.keys()==b.keys() and all(unheld_exact_value(a[k],b[k]) for k in a)
 if type(a) is list:return len(a)==len(b) and all(unheld_exact_value(x,y) for x,y in zip(a,b))
 return a==b
def unheld_phase_join(a,b,roster):
 try:
  x,y=a["native"],b["native"]
  return a["observationErrors"]==b["observationErrors"]==[] and native_phase_valid(a,b) and type(x) is type(y) is list and len(x)<=len(y) and unheld_exact_value(y[:len(x)],x) and (not y or independent_event_times(y)) and all(native_phase_event(v,a,b,roster) for v in y[len(x):])
 except (KeyError,TypeError,ValueError,IndexError,AssertionError):return False
def unheld_driver_receipts(q):
 try:
  if q["transportSource"]!=UNHELD_TRANSPORT_SOURCE or "failure" in q or "failureObservation" in q:return False
  rows=q["driverReceipts"];names=["prepare","down","held-move","release","unheld-move","terminal"];specs=unheld_driver_specs(q);before=q["initialPhase"];ph=q["phases"];roster=q["sourceRoster"];prep=q["preparationBefore"]
  if [r["name"] for r in rows]!=names or type(rows) is not list or not all(type(q[k]) is list and len(q[k])==2 and all(type(v) in (int,float) and math.isfinite(v) for v in q[k]) for k in ("start","move1","move2","terminalPoint")) or not unheld_exact_value(q["start"],q["projection"]["point"]) or q["move1"]!=[q["start"][0]+1,q["start"][1]] or q["move2"]!=[q["start"][0]+2,q["start"][1]] or not unheld_exact_value(q["terminalPoint"],q["move1"] if q["pointerType"]=="mouse" else q["move2"]):return False
  prior=[prep,before]+ph[:4];following=[None]+ph
  for i,(r,s,a,b) in enumerate(zip(rows,specs,prior,following)):
   x=r["after"]
   if not unheld_exact_value(r["spec"],s) or not unheld_exact_value(r["before"],a) or r["driverFailure"] is not None or r["stream"]!=("qaPointer" if i==0 else "qaCaptureEvents") or not unheld_phase_join(a,x,roster):return False
   times=[r[k] for k in ("preparedMonotonicNs","issueMonotonicNs","driverReturnedMonotonicNs")]+[x["observedMonotonicNs"]]
   if not all(type(v) is int and v>=0 for v in times) or not a["observedMonotonicNs"]<=times[0]<=times[1]<=times[2]<=times[3] or not a["document"]["receiptCompletedMonotonicNs"]<=times[1]:return False
   if i and (x["captured"] is not (i in (1,2)) or not unheld_exact_value(x["pointerIdObserved"],q["pointerId"])):return False
   if i==0:
    if not native_phase_valid(x,before) or before["native"]!=[] or before["captured"] is not None or before["pointerIdObserved"] is not None or prep["native"]!=[] or prep["captured"] is not None or prep["pointerIdObserved"] is not None or not len(x["native"])<=1:return False
    if any(v["kind"]!="pointermove" or v["pointerType"]!=q["pointerType"] or v["primary"] is not True or v["buttons"]!=0 for v in x["native"]):return False
    if x["native"]:
     v=x["native"][0]
     if x["captured"] is not False or not unheld_exact_value(x["pointerIdObserved"],v["pointerId"]):return False
    elif x["captured"] is not None or x["pointerIdObserved"] is not None:return False
   else:
    if b is None or not unheld_phase_join(x,b,roster) or b["captured"] is not x["captured"] or not unheld_exact_value(b["pointerIdObserved"],q["pointerId"]):return False
    if i in (1,3) and not unheld_exact_value(x,{k:v for k,v in b.items() if k!="name"}):return False
   if i and rows[i-1]["after"]["observedMonotonicNs"]>times[0]:return False
  return q["issueMonotonicNs"]<=rows[0]["issueMonotonicNs"] and rows[-1]["after"]["observedMonotonicNs"]<=q["observedMonotonicNs"]
 except (KeyError,TypeError,IndexError,ValueError,AssertionError):return False
def independent_unheld_receipt(q):
 try:
  if q["complete"] is not True or q["pointerType"] not in ("mouse","pen") or type(q["pointerId"]) is not int or q["pointerId"]<0 or q["documentBefore"]!=q["documentAfter"]:return False
  ph=q["phases"];a,g,l,m,z=ph;before=q["initialPhase"];roster=q["sourceRoster"]
  if [x["name"] for x in ph]!=["down","got","release","unheld","terminal"] or [v["captured"] for v in ph]!=[True,True,False,False,False] or any(type(v["captured"]) is not bool for v in ph):return False
  e=z["native"];expected=["pointerdown","gotpointercapture","pointermove","lostpointercapture","pointermove","pointerup"]
  if [v["kind"] for v in e]!=expected or [len(v["native"]) for v in ph]!=[1,3,3,5,6] or any(v["native"]!=e[:len(v["native"])] for v in ph) or before["native"]!=[] or not independent_event_times(e):return False
  if not all(native_phase_valid(u,v) for u,v in zip([before]+ph,ph)) or before["document"]!=q["documentBefore"] or z["document"]!=q["documentAfter"] or q["before"]!=before["evidence"]:return False
  if not pointer_phase_prefix([before]+ph,roster) or not pointer_phase_host(q,[before]+ph,preparatory=True) or not unheld_driver_receipts(q):return False
  brackets=[(before,a),(a,g),(a,g),(l,m),(l,m),(m,z)]
  if not all(native_phase_event(v,u,w,roster) and v["primary"] is True and v["pointerId"]==q["pointerId"] and v["pointerType"]==q["pointerType"] for v,(u,w) in zip(e,brackets)):return False
  if [e[i]["buttons"] for i in (0,2,4,5)]!=[1,1,0,0] or e[0]["button"]!=0 or e[5]["button"]!=0:return False
  for i,pt in ((0,q["start"]),(2,q["move1"]),(4,q["move2"]),(5,q["terminalPoint"])):
   r=e[i]["ray"];h=r["hit"]
   if e[i]["targetInstrument"] is not True or r["owned"] is not True or [e[i]["x"],e[i]["y"]]!=list(struct.unpack("<2f",struct.pack("<2f",*pt))) or h["sourceNode"]!="sealed_central_cover" or h["uuid"]!=q["projection"]["nodeUUID"]:return False
  return [e[2]["x"]-e[0]["x"],e[2]["y"]-e[0]["y"],e[4]["x"]-e[0]["x"],e[4]["y"]-e[0]["y"]]==[1,0,2,0] and l["frame"]["camera"]==m["frame"]["camera"] and all(l["evidence"][k]==m["evidence"][k] for k in ("raw","reads","writes","attempts","draws")) and l["frame"]["sequence"]==m["frame"]["sequence"]
 except (KeyError,TypeError,IndexError,ValueError,AssertionError):return False
wheel=load("native-wheel-control.json");assert independent_wheel_rows(wheel);names=["synthetic-wheel","ordinary-wheel","native-pinch","synthetic-control-down-then-native-pinch","genuine-control-down","synthetic-control-up-then-native-wheel","genuine-control-up","native-pinch-after-control-up"];assert [q["name"] for q in wheel]==names
expected=[[("wheel",False,None)],[("wheel",True,None)],[("wheel",True,None)],[("keydown",False,"Control"),("wheel",True,None)],[("keydown",True,"Control")],[("keyup",False,"Control"),("wheel",True,None)],[("keyup",True,"Control")],[("wheel",True,None)]]
for q,events in zip(wheel,expected):
 a,b=q["before"],q["after"];assert a["raw"]==b["raw"]==content("fixture-initial.json").decode() and a["writes"]==b["writes"]==a["attempts"]==b["attempts"]==0 and a["lease"]==b["lease"] and len(a["lease"])==1 and a["lease"][0]["name"]==K and a["lease"][0]["mode"]=="exclusive" and a["lease"][0]["clientId"] and a["authority"]==b["authority"]=="Exclusive writer lease" and a["scene"]["sourceUUID"]==b["scene"]["sourceUUID"]
 ev=q["events"];assert b["events"][len(a["events"]):]==ev and [(v["kind"],v["trusted"],v["key"]) for v in ev]==events and all(type(v["trusted"]) is bool and v["current"]=="document" and type(v["ctrl"]) is bool for v in ev) and independent_event_times(ev)
 if q["name"] in ("synthetic-wheel","genuine-control-down","genuine-control-up"):assert all(a[k]==b[k] for k in ("camera","sequence","reads"))
 else:assert b["sequence"]>a["sequence"] and ev[-1]["target"]=="instrument" and ev[-1]["deltaY"]==-100 and ev[-1]["deltaMode"]==0 and ev[-1]["ctrl"] is (q["name"]!="ordinary-wheel")
normal=wheel[1]["after"]["camera"][2];pinch=wheel[2]["after"]["camera"][2];assert pinch>normal>1 and wheel[3]["after"]["camera"][2]==wheel[7]["after"]["camera"][2]==pinch and wheel[5]["after"]["camera"][2]==normal
for typ in ("mouse","pen"):
 q=load("native-unheld-"+typ+".json");assert independent_unheld_receipt(q);assert q["complete"] is True and q["pointerType"]==typ and type(q["pointerId"]) is int and [v["name"] for v in q["phases"]]==["down","got","release","unheld","terminal"]
 down,got,release,unheld,terminal=q["phases"];assert down["captured"] is got["captured"] is True
 events=unheld["native"];assert independent_event_times(events);g=next(v for v in events if v["kind"]=="gotpointercapture");l=next(v for v in events if v["kind"]=="lostpointercapture");m=[v for v in events if v["kind"]=="pointermove" and v["buttons"]==0];assert len(m)==1;m=m[0]
 assert g["observedTime"]<=l["observedTime"]<=m["observedTime"] and all(v["trusted"] is True and v["primary"] is True and v["pointerId"]==q["pointerId"] and v["pointerType"]==typ and v["targetInstrument"] is True for v in (g,l,m))
 a,b=release["evidence"],unheld["evidence"];assert independent_writer_bracket(a,b) and release["frame"]["camera"]==unheld["frame"]["camera"] and all(a[k]==b[k] for k in ("raw","reads","writes","attempts","draws")) and a["raw"]==q["before"]["raw"];exact_source_roster(q["sourceRoster"]);
 for v in terminal["native"]:
  if v["kind"] in ("pointerdown","pointermove","pointerup"):verify_native_ray(v["ray"],[v["x"],v["y"]],"sealed_central_cover",False,False,q["sourceRoster"])
 assert terminal["evidence"]["raw"]==q["before"]["raw"] and terminal["evidence"]["writes"]==q["before"]["writes"] and terminal["evidence"]["attempts"]==q["before"]["attempts"]
def native_touch_motion_valid(q):
 try:
  phases=q["phases"];a,b,c,d=phases;native=q["events"];main=[v for v in native if v["kind"] in ("pointerdown","pointermove","pointerup")]
  if [v["name"] for v in phases]!=["before","down","move","terminal"] or not all(native_phase_valid(u,v) for u,v in zip(phases,phases[1:])) or a["native"]!=[] or d["native"]!=native or any(v["native"]!=native[:len(v["native"])] for v in phases) or not independent_event_times(native) or [v["kind"] for v in main]!=["pointerdown","pointermove","pointerup"]:return False
  if any(v["kind"] not in ("pointerdown","pointermove","pointerup","gotpointercapture","lostpointercapture") for v in native) or [v["kind"] for v in b["native"] if v["kind"]!="gotpointercapture"]!=["pointerdown"] or [v["kind"] for v in c["native"] if v["kind"] not in ("gotpointercapture","lostpointercapture")]!=["pointerdown","pointermove"]:return False
  pid=main[0]["pointerId"];roster=q["sourceRoster"]
  if not pointer_phase_prefix(phases,roster) or not pointer_phase_host(q,phases) or not all(v["pointerId"]==pid and v["pointerType"]=="touch" and v["primary"] is True for v in native):return False
  if main[0]["button"]!=0 or main[0]["buttons"]!=1 or main[1]["button"]!=-1 or main[1]["buttons"] not in (0,1) or main[2]["button"]!=0 or main[2]["buttons"]!=0 or math.dist([main[0]["x"],main[0]["y"]],[main[1]["x"],main[1]["y"]])<=5:return False
  hit=main[0]["ray"]["hit"]
  return hit["sourceNode"]=="sealed_central_cover" and hit["uuid"]==q["projection"]["nodeUUID"] and hit["action"] is None and a["frame"]["camera"]==q["cameraBefore"] and c["frame"]["camera"]==q["cameraMoved"] and q["cameraBefore"]!=q["cameraMoved"] and c["frame"]["sequence"]>a["frame"]["sequence"] and a["document"]==q["documentBefore"] and d["document"]==q["documentAfter"] and [a["evidence"],c["evidence"],d["evidence"]]==[q["before"],q["moved"],q["after"]]
 except (KeyError,TypeError,IndexError,ValueError,AssertionError):return False
touch=load("native-touch-motion.json");assert native_touch_motion_valid(touch)
for tr in (touch,load("touch-multipointer.json"),load("touch-cancel.json")):
 roster=tr["sourceRoster"];exact_source_roster(roster)
 for v in tr["phases"][-1]["native"]:
  if v["kind"] in ("pointerdown","pointermove"):verify_native_ray(v["ray"],[v["x"],v["y"]],v["ray"]["hit"]["sourceNode"],False,False,roster)

def paper_shape_pixels(mode,theme,chart,im,edges):
 back,ink,wire,panel,mark={"dark":("#28231e","#f2dfbb","#abd6ca","#344f4a","#e5b372"),"light":("#f4e9d4","#352b23","#315c59","#c6d8ca","#9c542b")}[theme]
 points=[("background",20,20,back),("R1 interior",160,184,panel),("R2 interior",420,184,panel),("circle stroke",81,293,ink),("original wire",107,228,wire),("gap marker" if mode=="gap" else "continuous wire",328 if mode=="gap" else 330,182 if mode=="gap" else 195,mark if mode=="gap" else wire)]
 a,b,c,d,x,y=chart["matrix"];sx,sy=chart["scroll"];result=[]
 for name,u,v,color in points:
  point=[math.floor(a*u+c*v+x+sx-edges[0]),math.floor(b*u+d*v+y+sy-edges[1])]
  if not (0<=point[0]<im.width and 0<=point[1]<im.height):return None
  rgb=list(im.getpixel(tuple(point)));expected=[int(color[i:i+2],16) for i in (1,3,5)]
  result.append(dict(name=name,source=[u,v],pixel=point,actual=rgb,expected=expected,passColor=max(abs(u-v) for u,v in zip(rgb,expected))<=30))
 return result
def exact_paper_elements(mode,theme,elements,text):
 try:
  back,ink,wire,panel,mark={"dark":("#28231e","#f2dfbb","#abd6ca","#344f4a","#e5b372"),"light":("#f4e9d4","#352b23","#315c59","#c6d8ca","#9c542b")}[theme]
  assert mode in ("complete","gap");rows=[]
  def el(tag,attrs,t=""):rows.append(dict(tag=tag,attributes={k:str(v) for k,v in attrs.items()},text=t))
  def rect(x,y,w,h,f,s,z):el("rect",dict(x=x,y=y,width=w,height=h,fill=f,stroke=s,**{"stroke-width":z}))
  def tx(t,x,y,z,a="middle",c=ink,b=False):el("text",dict(x=x,y=y,fill=c,**{"font-size":z,"text-anchor":a,"font-weight":"bold" if b else "normal"}),t)
  def path(points,c=wire):el("polyline",dict(points=points,fill="none",stroke=c,**{"stroke-width":5,"stroke-linejoin":"round","stroke-linecap":"round"}))
  rect(0,0,660,436,back,back,0);tx("DETACHED IDEAL PAPER CARD",330,43,32,b=True);tx("OPEN GAP" if mode=="gap" else "CONTINUOUS SERIES",330,87,32,c=mark,b=True)
  for pts in ("107,267 107,195 146,195","254,195 282,195","378,195 406,195","514,195 553,195 553,339 107,339 107,319"):path(pts)
  if mode=="gap":
   path("282,195 304,195");path("356,195 378,195");path("304,195 352,169",mark)
  else:path("282,195 378,195")
  rect(146,175,108,40,panel,ink,3);rect(406,175,108,40,panel,ink,3)
  tx("R1",200,205,26,b=True);tx("R2",460,205,26,b=True);tx("3.3 kΩ",200,151,31,b=True);tx("6.8 kΩ",460,151,31,b=True)
  el("circle",dict(cx=107,cy=293,r=26,fill="none",stroke=ink,**{"stroke-width":4}));tx("1 V",160,285,30,"start");tx("normalized paper reference",160,316,28,"start",b=True);tx("NO FIXTURE CONNECTION",330,397,29,b=True)
  if not type(elements) is list or elements!=rows:return False
  texts=[r for r in rows if r["tag"]=="text"]
  return len(text)==len(texts) and all(t["text"]==r["text"] and type(t["x"]) in (float,int) and type(t["y"]) in (float,int) and t["x"]==int(r["attributes"]["x"]) and t["y"]==int(r["attributes"]["y"]) and t["fontAttribute"]==r["attributes"]["font-size"] and t["font"]==r["attributes"]["font-size"]+"px" and t["weightAttribute"]==r["attributes"]["font-weight"] and t["weight"]==("700" if r["attributes"]["font-weight"]=="bold" else "400") and t["family"]=='"BTS Century", Georgia, serif' and t["anchorAttribute"]==t["anchor"]==r["attributes"]["text-anchor"] and t["fill"]=="rgb("+", ".join(str(int(r["attributes"]["fill"][n:n+2],16)) for n in (1,3,5))+")" for t,r in zip(text,texts))
 except (KeyError,TypeError,ValueError,AssertionError):return False
def exact_visibility_plan(q):
 try:
  v=q["measuredVisibility"];b=v["bbox"];vp=v["viewport"];c=q["captureBefore"]
  if type(v["dy"]) is not int or not all(type(vp[k]) is int and vp[k]>0 for k in ("w","h")) or type(b) is not dict or set(b)!={"x","y","width","height"} or not all(type(x) in (float,int) and math.isfinite(x) for x in b.values()):return False
  if not (0<=b["x"]<b["x"]+b["width"]<=vp["w"] and 0<b["height"]<=vp["h"] and vp["scroll"][0]==0 and c["viewport"]==[vp["w"],vp["h"]]):return False
  bottom=b["y"]+b["height"];want=math.ceil(bottom-vp["h"]) if bottom>vp["h"] else math.floor(b["y"]) if b["y"]<0 else 0
  if want!=v["dy"] or abs(want)>1 or q["measuredScroll"]!=v["file"]:return False
  if want==0:return v["file"] is None and c["locator"]==b and c["scroll"]==vp["scroll"]
  return v["file"]==q["name"]+"-measured-scroll.json"
 except (KeyError,TypeError,ValueError):return False
def chart_current_frames(q):
 try:
  a,z=q["nativeFrameBefore"],q["nativeFrameAfter"];x,y=q["before"],q["after"];doc=q["documentBefore"]
  if not typed_current_frame(a) or not typed_current_frame(z) or q["documentAfter"]!=doc or a["documentURL"]!=doc["documentKey"][3] or a["viewport"]!=q["captureBefore"]["viewport"] or z["viewport"]!=q["captureAfter"]["viewport"]:return False
  if not all(a[k]==z[k] for k in ("documentURL","timeOrigin","sourceUUID","sceneUUID","cameraUUID","camera","rect","backing","viewport")) or not a["observedTime"]<=z["observedTime"] or not a["sequence"]<=z["sequence"]:return False
  if not all(a[k]==x["scene"][k] and z[k]==y["scene"][k] for k in ("sourceUUID","sceneUUID","cameraUUID")) or type(x["draws"]) is not int or type(y["draws"]) is not int or not x["draws"]<=a["sequence"]<=z["sequence"]<=y["draws"]:return False
  return True
 except (KeyError,TypeError,ValueError,IndexError):return False
def scroll_native_frames(q,chart):
 try:
  a,z=q["actual"]["before"],q["actual"]["after"];f,g=a["nativeFrame"],z["nativeFrame"];x,y=chart["nativeFrameBefore"],chart["nativeFrameAfter"];dy=q["dy"]
  if not chart_current_frames(chart) or not typed_current_frame(f) or not typed_current_frame(g):return False
  # All passive frames same document/renderer/camera; document scroll only
  # translates actual DOM canvas rectangle, with real measured 1 CSSpx.
  fixed=("documentURL","timeOrigin","sourceUUID","sceneUUID","cameraUUID","camera","backing","viewport")
  if not all(f[k]==g[k]==x[k]==y[k] for k in fixed) or f["viewport"]!=[q["viewport"]["w"],q["viewport"]["h"]] or g["rect"]!=x["rect"] or g["rect"]!=[f["rect"][0],f["rect"][1]-dy,*f["rect"][2:]]:return False
  if not a["time"]<=f["observedTime"]<=q["actual"]["issue"] or not z["time"]<=g["observedTime"]<=x["observedTime"]<=y["observedTime"] or not f["sequence"]<=g["sequence"]<=x["sequence"]<=y["sequence"]:return False
  for h,w in ((a["frame"],f),(z["frame"],g)):
   if h["url"]!=w["documentURL"] or h["seq"]!=w["sequence"] or h["owner"] is not True or not all(h[k]==w[k] for k in ("timeOrigin","sourceUUID","sceneUUID","cameraUUID","camera","backing")) or type(h["seq"]) is not int or type(h["backing"]) is not list or any(type(v) is not int or v<=0 for v in h["backing"]):return False
  return True
 except (KeyError,TypeError,ValueError,IndexError):return False
def measured_scroll_bound(q,chart):
 try:
  def num(x):return type(x) in (int,float) and math.isfinite(x)
  def box(x):return set(x)=={"x","y","width","height"} and all(num(v) for v in x.values()) and x["width"]>0 and x["height"]>0
  assert scroll_native_frames(q,chart) and all(q[k]==chart["measuredVisibility"][k] for k in ("bbox","viewport","dy"))
  pre=q["bbox"];aft=q["after"];v=q["viewport"];dy=q["dy"];actual=q["actual"];a,c=actual["before"],actual["after"];r=actual["receipt"];rows=actual["events"]
  if not box(pre) or not box(aft) or type(dy) is not int or abs(dy)!=1 or not all(type(v[k]) is int and v[k]>0 for k in ("w","h")):return False
  bottom=pre["y"]+pre["height"];want=math.ceil(bottom-v["h"]) if bottom>v["h"] else math.floor(pre["y"]) if pre["y"]<0 else 0
  if dy!=want or not (0<=pre["x"]<pre["x"]+pre["width"]<=v["w"] and pre["height"]<=v["h"] and 0<=aft["x"]<aft["x"]+aft["width"]<=v["w"] and 0<=aft["y"]<aft["y"]+aft["height"]<=v["h"]):return False
  if [pre["x"],pre["y"]-dy,pre["width"],pre["height"]]!=[aft[k] for k in ("x","y","width","height")]:return False
  if not (a["scroll"]==v["scroll"] and c["scroll"]==[a["scroll"][0],a["scroll"][1]+dy] and a["scroll"][0]==0 and all(num(x) for x in a["scroll"]+c["scroll"])):return False
  if r!={"kind":"object","brand":"[object Promise]","sameRealm":True,"nativeMethod":"function scrollBy() { [native code] }","nativeThen":"function then() { [native code] }","sameIntrinsicThen":True,"receiver":True,"plainResult":True,"keys":["interrupted"],"ownData":True,"interrupted":False,"options":{"top":dy,"left":0,"behavior":"instant"}}:return False
  # Exact literal Booleans, not numeric equality in Python.
  if any(r[k] is not True for k in ("sameRealm","sameIntrinsicThen","receiver","plainResult","ownData")) or r["interrupted"] is not False:return False
  if len(rows)!=1:return False
  t=rows[0];f=a["frame"];g=c["frame"];doc=q["documentBefore"]
  if not (t["trusted"] is t["targetDocument"] is t["currentDocument"] is True and doc==q["documentAfter"]==chart["documentBefore"]==chart["documentAfter"] and doc["documentKey"][3]==f["url"]==g["url"]==t["url"] and f["timeOrigin"]==g["timeOrigin"]==t["timeOrigin"] and f["theme"]==g["theme"]==chart["captureBefore"]["theme"]):return False
  if not all(num(x) and x>=0 for x in (f["timeOrigin"],a["time"],actual["issue"],actual["returned"],t["time"],t["observed"],c["time"])) or not a["time"]<=actual["issue"]<=actual["returned"]<=c["time"] or not actual["issue"]<=t["time"]<=t["observed"]<=c["time"]:return False
  # Existing native frame may advance on ordinary RAF, but no app read/write,
  # geometry/authority or source change from our one measured scroll.
  if not all(f[k]==g[k] for k in ("sourceUUID","sceneUUID","cameraUUID","camera","backing","owner","url","timeOrigin","theme")) or f["owner"] is not True or not type(f["seq"]) is type(g["seq"]) is int or not 0<f["seq"]<=g["seq"]:return False
  if not all(type(a[k]) is type(c[k]) is int and a[k]==c[k]>=0 for k in ("reads","writes","attempts")) or not all(a[k]==c[k]==chart["before"][k] for k in ("raw","authority","reads","writes","attempts")) or a["raw"]!=chart["rawBefore"] or a["authority"]!="Exclusive writer lease":return False
  h=a["lease"];assert h==c["lease"]==chart["before"]["nativeLease"] and len(h["held"])==1 and h["pending"]==[] and h["held"][0]["name"]=="bts.instrument.11-10.current.v1" and h["held"][0]["mode"]=="exclusive" and type(h["held"][0]["clientId"]) is str and h["held"][0]["clientId"]
  if not all(f[k]==chart["before"]["scene"][k] for k in ("sourceUUID","sceneUUID","cameraUUID")) or chart["before"]["draws"]<g["seq"] or chart["captureBefore"]["locator"]!=aft or chart["captureBefore"]["scroll"]!=c["scroll"]:return False
  if not (type(q["issueHost"]) is type(q["returnHost"]) is type(chart["beforeHostMonotonicNs"]) is int and doc["receiptCompletedMonotonicNs"]<=q["issueHost"]<=q["returnHost"]<=chart["beforeHostMonotonicNs"]):return False
  return q["after"]==chart["captureBefore"]["locator"]
 except (KeyError,TypeError,ValueError,AssertionError,IndexError):return False
def exact_svg_mapping(q):
 try:
  r=q["rect"];v=q["view"];m=q["matrix"];css=q["svgLayout"]
  def num(x):return type(x) in (int,float) and math.isfinite(x)
  if not all(type(a) is list and len(a)==n and all(num(x) for x in a) for a,n in ((r,4),(v,4),(m,6))) or v!=[0,0,660,436] or r[2]<=0 or r[3]<=0:return False
  if css["viewBoxAttr"]!="0 0 660 436" or css["preserveAttr"] is not None or type(css["align"]) is not int or css["align"]!=6 or type(css["meet"]) is not int or css["meet"]!=1 or css["display"]!="block" or css["widthStyle"]!="" or css["heightStyle"]!="" or css["border"]!=["0px"]*4 or css["padding"]!=["0px"]*4:return False
  def px(s):
   if type(s) is not str or not s.endswith("px"):raise ValueError("native CSS pixel value")
   v=float(s[:-2]);assert math.isfinite(v) and v>0;return v
  if abs(px(css["computedWidth"])-r[2])>1/64 or abs(px(css["computedHeight"])-r[3])>1/64 or abs(r[3]-r[2]*436/660)>1/64:return False
  x,y,w,h=r;scale=min(w/660,h/436);tx=x+(w-660*scale)/2;ty=y+(h-436*scale)/2;a,b,c,d,e,f=m
  if a<=0 or d<=0 or b!=0 or c!=0 or a!=d:return False
  # Independently derive the source default xMidYMid meet mapped viewport
  # corners; compare absolute subpixel geometry, not a relative tolerance.
  for u,v in ((0,0),(660,0),(0,436),(660,436)):
   if abs(a*u+c*v+e-(scale*u+tx))>1/64 or abs(b*u+d*v+f-(scale*v+ty))>1/64:return False
  return True
 except (KeyError,TypeError,ValueError,AssertionError,IndexError):return False
def chart_clip(a,b):
 try:
  def num(x):return type(x) in (int,float) and math.isfinite(x)
  if a!=b or not all(num(a[k]) and a[k]==1 for k in ("dpr","visualScale")) or a["pageOffset"]!=a["scroll"]:return None
  r=a["rect"];scroll=a["scroll"];box=a["locator"];vp=a["viewport"]
  if len(r)!=4 or len(scroll)!=2 or len(vp)!=2 or any(not num(v) for v in r+scroll+a["pageOffset"]+vp) or any(type(v) is not int or v<=0 for v in vp) or set(box)!={"x","y","width","height"} or any(not num(v) for v in box.values()) or [box[k] for k in ("x","y","width","height")]!=r:return None
  x,y,w,h=r;sx,sy=scroll
  if w<=0 or h<=0 or min(x+sx,y+sy,sx,sy)<0 or x<0 or y<0 or x+w>vp[0] or y+h>vp[1]:return None
  return [math.floor(x+sx),math.floor(y+sy),math.ceil(x+sx+w),math.ceil(y+sy+h)]
 except (KeyError,TypeError,ValueError):return None
FOOTER_TEXT=("Build the Simulation / Instrument 11-10","Documentary and synthetic mathematics only · No operational or physical validation")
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
 a,b=q["before"],q["after"];n=q["name"];assert independent_writer_bracket(a,b) and q["rawBefore"]==q["rawAfter"]==a["raw"]==b["raw"] and q["writesBefore"]==q["writesAfter"]==a["writes"]==b["writes"] and a["attempts"]==b["attempts"] and a["identity"]==b["identity"]=="SYNTHETIC-PAPER-SERIES-01 · review R"+str(json.loads(a["raw"])["state"]["revision"]) and q["theme"]==n.rsplit("-",1)[1] and q["viewport"][0]==(320 if "320" in n else 390) and q["visualOffset"]==[0,0]
 receipt=load(n+"-footer-native-before-validation.json");assert receipt["before"]==a and receipt["after"]==b and receipt["fullFile"]==q["fullFile"] and receipt["fullSHA"]==q["fullSHA"] and receipt["layoutBefore"]==receipt["layoutAfter"]==q["layoutAfter"]
 after=q["layoutAfter"];assert independent_footer_source_font(q) and independent_footer_source_font(after) and set(after)=={"client","scroll","body","bodyBackground","rect","theme","viewport","dpr","visualScale","scrollX","scrollY","visualOffset","items"} and all(q[k]==v for k,v in after.items())
 assert q["fullFile"]==n+"-footer-viewport.png" and q["file"]==n+"-footer.png" and sha(content(q["fullFile"]))==q["fullSHA"] and sha(content(q["file"]))==q["sha256"]
 full_encoded=Image.open(file(q["fullFile"]));assert full_encoded.format=="PNG" and full_encoded.size==tuple(q["viewport"]);full=full_encoded.convert("RGB");proof=independent_footer_pixels(q,full);crop=full.crop(proof["cropBox"]);encoded=Image.open(file(q["file"]))
 assert proof["passed"] is True and proof==q["textProof"] and list(crop.size)==q["image"] and encoded.format=="PNG" and encoded.size==crop.size and q["stddev"]==proof["stddev"] and exact_encoded_crop(content(q["file"]),crop)
same=load("narrow320-same-document.json");assert same["before"]==same["after"]
def consent_case_valid(q,b,file_row,expected,nominal):
 try:
  cases={"duplicate":("fixture-nominal.json","Input refused: Duplicate session; existing record retained"),"cancel":("fixture-shifted.json","Replacement canceled; existing record retained."),"escape":("fixture-swapped.json","Replacement canceled; existing record retained."),"synthetic":("fixture-nominal.json",None)}
  name=q["name"];fixture,msg=cases[name];a=q["before"];c=q["afterChooser"];z=q["after"];dialog=q.get("openPhase");driver=q.get("afterDriver");ev=file_row["events"];raw=a["evidence"]["raw"];synthetic=name=="synthetic";decision=name in ("cancel","escape")
  if q["complete"] is not True or "failure" in q or "failureObservation" in q or q["file"]!=file_row or file_row["name"]!=fixture or file_row["kind"]!="json" or file_row["synthetic"] is not synthetic or type(file_row["bytes"]) is not int or file_row["bytes"]!=len(b) or file_row["fileSHA"]!=sha(b):return False
  # Named source fixtures are bound to the pinned reciprocal canonical seed,
  # not to merely self-consistent chooser metadata or a distinct raw record.
  pins={'fixture-nominal.json': (883, 'fb88c2cb1c3f4fdbe43b5d2fa59f50f341d278ee0f1c741c9bf2d87dc715dda0'), 'fixture-shifted.json': (956, 'b8c88c45f61bd3bad051a306c8267100e2f41a79e413f466e5b1fc30f50a313c'), 'fixture-swapped.json': (948, 'f6c600f9d45abb50bd2dbff3d6ce673a3948388a5a1a58da1bdf82d10d362a25')}
  if type(expected) is not bytes or type(nominal) is not bytes or type(b) is not bytes or (len(expected),sha(expected))!=pins[fixture] or (len(nominal),sha(nominal))!=pins["fixture-nominal.json"] or b!=expected or type(raw) is not str or raw.encode("utf-8")!=nominal or (b==nominal) is not (not decision):return False
  units=list(struct.unpack("<"+"H"*(len(raw.encode("utf-16-le"))//2),raw.encode("utf-16-le")));ph=[a,c]+([dialog,driver] if decision else [])+[z]
  if any(p is None for p in ph) or (not decision and (dialog is not None or driver is not None)):return False
  if [v["type"] for v in ev]!=["input","change"] or not independent_event_times(ev):return False
  for v in ev:
   f=v["files"]
   if v["trusted"] is not (not synthetic) or v["target"]!="session-file" or v["targetNode"]!="INPUT" or v["currentDocument"] is not True or v["codes"]!=units or any(type(u) is not int for u in v["codes"]) or type(v["writes"]) is not int or v["writes"]!=a["evidence"]["writes"] or type(v["attempts"]) is not int or v["attempts"]!=a["evidence"]["attempts"] or v["authority"]!="Exclusive writer lease" or v["documentURL"]!=a["dom"]["documentURL"] or v["timeOrigin"]!=a["dom"]["timeOrigin"] or not a["dom"]["observedTime"]<=v["observedTime"]<=c["dom"]["observedTime"] or len(f)!=1 or f[0]["name"]!=file_row["uniquePath"].split("/")[-1] or type(f[0]["size"]) is not int or f[0]["size"]!=len(b) or f[0]["sha256"]!=sha(b) or f[0]["type"]!="application/json" or f[0]["error"] is not None:return False
  base=a["evidence"];doc=a["document"];d0=a["dom"];
  if type(doc["receiptCompletedMonotonicNs"]) is not int or doc["receiptCompletedMonotonicNs"]<0:return False
  keys=("sourceUUID","sceneUUID","cameraUUID","historyUUID","sourceRest","original","paper","sourceVisible","reviewVisible","historyVisible")
  if type(q["chooserPreparedMonotonicNs"]) is not int or type(q["chooserReturnedMonotonicNs"]) is not int or not a["observedMonotonicNs"]<=q["chooserPreparedMonotonicNs"]<=q["chooserReturnedMonotonicNs"]<=c["observedMonotonicNs"]:return False
  for p in ph:
   s,d=p["evidence"],p["dom"]
   if type(d["mutations"]) is not list or any(type(v["open"]) is not bool for v in d["mutations"]):return False
   if not independent_writer_bracket(a["evidence"],s) or p["document"]!=doc or type(p["observedMonotonicNs"]) is not int or p["observedMonotonicNs"]<doc["receiptCompletedMonotonicNs"] or not all(s[k]==base[k] for k in ("raw","writes","attempts")) or any(s["scene"][k]!=base["scene"][k] for k in keys) or not all(d[k]==base[k] for k in ("raw","writes","attempts","authority")) or any(type(d[k]) is not int for k in ("reads","writes","attempts")) or d["reads"]<s["reads"] or d["sourceUUID"]!=s["scene"]["sourceUUID"] or type(d["open"]) is not bool or type(p["visible"]) is not bool or p["visible"] is not d["open"] or d["hasOpenAttribute"] is not d["open"] or type(d["display"]) is not str or (d["display"]=="none") is d["open"] or type(d["observedTime"]) not in (int,float) or not math.isfinite(d["observedTime"]) or d["observedTime"]<0 or type(d["timeOrigin"]) not in (int,float) or not math.isfinite(d["timeOrigin"]) or d["timeOrigin"]!=d0["timeOrigin"] or d["documentURL"]!=d0["documentURL"] or d["documentURL"]!=doc["documentKey"][3]:return False
  for p,r in zip(ph,ph[1:]):
   if p["observedMonotonicNs"]>r["observedMonotonicNs"] or p["dom"]["observedTime"]>r["dom"]["observedTime"] or not independent_writer_bracket(p["evidence"],r["evidence"]):return False
   for k in ("mutations","native"):
    x,y=p["dom"][k],r["dom"][k]
    if type(x) is not list or type(y) is not list or len(x)>len(y) or y[:len(x)]!=x:return False
    if any(type(v["observedTime"]) not in (int,float) or not math.isfinite(v["observedTime"]) or not p["dom"]["observedTime"]<=v["observedTime"]<=r["dom"]["observedTime"] for v in y[len(x):]):return False
  if a["dom"]["open"] or z["dom"]["open"] or d0["mutations"]!=[] or d0["native"]!=[] or z["dom"]["event"]!=(msg if msg is not None else d0["event"]):return False
  mutations=z["dom"]["mutations"];native=z["dom"]["native"]
  if not decision:return (name!="duplicate" or d0["event"]!=msg) and q["answer"] is None and q["answerIssuedMonotonicNs"] is None and q["answerReturnedMonotonicNs"] is None and not c["dom"]["open"] and mutations==[] and native==[]
  if q["answer"]!=name or not all(type(q[k]) is int and q[k]>=0 for k in ("answerIssuedMonotonicNs","answerReturnedMonotonicNs")) or not dialog["observedMonotonicNs"]<=q["answerIssuedMonotonicNs"]<=q["answerReturnedMonotonicNs"]<=driver["observedMonotonicNs"] or dialog["dom"]["open"] is not True or dialog["dom"]["active"]!="replacement-cancel" or dialog["dom"]["title"]!="Replace current teaching session" or dialog["dom"]["message"]!="Replace the current teaching session with this validated portable input record?" or dialog["dom"]["confirm"]!="Replace saved session":return False
  if len(mutations)!=2 or any(type(v["open"]) is not bool for v in mutations) or [(v["oldValue"],v["open"]) for v in mutations]!=[(None,True),("",False)] or mutations[0]["observedTime"]>dialog["dom"]["observedTime"] or mutations[1]["observedTime"]<dialog["dom"]["observedTime"] or dialog["dom"]["mutations"]!=mutations[:1] or dialog["dom"]["native"]!=[]:return False
  if not independent_event_times(native):return False
  if name=="cancel":
   if len(native)!=1 or (native[0]["type"],native[0]["target"],native[0]["current"],native[0]["key"])!=("click","replacement-cancel","document",None) or native[0]["targetNode"]!="BUTTON" or type(native[0]["button"]) is not int or native[0]["button"]!=0:return False
  else:
   if [(v["type"],v["target"],v["current"],v["key"]) for v in native]!=[("keydown","replacement-cancel","document","Escape"),("cancel","replacement-consent","dialog",None)] or [v["targetNode"] for v in native]!=["BUTTON","DIALOG"]:return False
  return all(v["trusted"] is True and v["open"] is True and v["documentURL"]==d0["documentURL"] and v["timeOrigin"]==d0["timeOrigin"] and v["raw"]==raw and type(v["writes"]) is int and v["writes"]==base["writes"] and type(v["attempts"]) is int and v["attempts"]==base["attempts"] and v["authority"]==base["authority"] and dialog["dom"]["observedTime"]<=v["observedTime"]<=mutations[1]["observedTime"]<=z["dom"]["observedTime"] for v in native) and all(v["raw"]==raw and v["writes"]==base["writes"] and type(v["writes"]) is int and v["attempts"]==base["attempts"] and type(v["attempts"]) is int and v["documentURL"]==d0["documentURL"] and type(v["timeOrigin"]) in (int,float) and math.isfinite(v["timeOrigin"]) and v["timeOrigin"]==d0["timeOrigin"] and v["authority"]==base["authority"] for v in mutations)
 except (KeyError,TypeError,IndexError,ValueError,AssertionError,UnicodeError):return False
files=load("native-files.json");actual=[q for q in files if "uniquePath" in q];assert [q["name"] for q in actual]==["fixture-nominal.json","fixture-nominal.json","fixture-shifted.json","fixture-swapped.json","fixture-nominal.json"]+["invalid-extra.json","invalid-bom.json","fixture-shifted.json","fixture-swapped.json","fixture-repeated.json","fixture-cap-inspected.json","fixture-cap.json"]+["fixture-nominal.json"]*5
assert len({q["uniquePath"] for q in actual})==len(actual)==17 and len(files)==18
for q in actual:
 b=content(q["uniquePath"]);assert len(b)==q["bytes"] and sha(b)==q["fileSHA"] and [v["type"] for v in q["events"]]==["input","change"] and all(v["trusted"]!=q["synthetic"] and v["target"]=="session-file" and len(v["files"])==1 and v["files"][0]["size"]==len(b) and v["files"][0]["sha256"]==q["fileSHA"] and (v["codes"] is None or all(type(u) is int and 0<=u<=65535 for u in v["codes"])) for v in q["events"]) and q["events"][0]["codes"]==q["events"][1]["codes"] and q["events"][0]["writes"]==q["events"][1]["writes"]
consent_cases=load("consent-cases.json");assert [v["name"] for v in consent_cases]==["duplicate","cancel","escape","synthetic"]
consent_seed=content("node22-canonical.json");assert consent_seed==content("node24-canonical.json") and sha(consent_seed)=="0c57c0eab4e13d27dbe2bc808ba5d1f04882bc8b8d66ac38affa9e2e9ff5e161"
consent_rows=json.loads(consent_seed);assert len(consent_rows)==12 and [v["id"] for v in consent_rows]==list(range(12))
consent_names={"fixture-nominal.json":1,"fixture-shifted.json":4,"fixture-swapped.json":6}
consent_bytes={n:consent_rows[i]["raw"].encode() for n,i in consent_names.items()};assert all(content(n)==b for n,b in consent_bytes.items())
for k,v in enumerate(consent_cases,1):
 f=actual[k];assert consent_case_valid(v,content(f["uniquePath"]),f,consent_bytes[f["name"]],consent_bytes["fixture-nominal.json"])
bad=next(q for q in files if q["name"]=="malformed-numeric-units");assert bad["units"]==[98,97,100,0xd800,0,0xdc00,0xffff] and content(bad["file"])==b"".join(x.to_bytes(2,"little") for x in bad["units"])
reps=load("replacements.json");assert [q["name"] for q in reps]==["nominal","initial","shifted","swapped","repeated","cap-inspected","cap","initial","nominal","nominal"]
for q in reps:
 a,b=q["immediate"],q["nextRAF"];expected=content("fixture-"+q["name"]+".json").decode();assert a["raw"]==b["raw"]==expected and a["writes"]==b["writes"]==q["writesBefore"]+1 and a["attempts"]==b["attempts"] and a["scene"]["sourceUUID"]==b["scene"]["sourceUUID"]==q["before"]["sourceUUID"] and a["scene"]["historyUUID"]==b["scene"]["historyUUID"]==q["before"]["historyUUID"]
for q in load("exports.json"):
 b=content(q["file"]);assert sha(b)==q["sha256"] and q["rawBefore"]==q["rawAfter"]
 if q["kind"]=="original exact archive":assert b==(dist/"equipment/11-10/card-example.json").read_bytes()
 elif q["kind"]=="runtime diagnostic":assert json.loads(b)["schema"]=="bts.detached-series-card.runtime-diagnostic.v1" and json.loads(b)["canonicalInput"]==q["rawBefore"] and not any(json.loads(b)["flags"].values())
 else:assert q["kind"]=="canonical input" and b.decode()==q["rawBefore"]

def independent_static_original(a,b,visibility=True):
 roster={D["nodes"][i]["name"]:i for i in (0,2,3,27,31,32,33)}
 # Bind exact named original passive parts by source names; no inferred geometry.
 roster={n["name"]:i for i,n in enumerate(D["nodes"]) if n.get("name") in ("proposed_fixture_anchor","nominal_baseplate","fixed_upper_bridge_shroud","sealed_central_cover","detached_display_glass","circuit_card_display_anchor","detached_card_select_badge")}
 try:
  assert len(roster)==7 and set(a["original"])==set(b["original"])==set(roster)
  uuids=[]
  for n,i in roster.items():
   x,y=a["original"][n],b["original"][n]
   assert x["name"]==y["name"]==n and type(x["uuid"]) is str and x["uuid"] and x["uuid"]==y["uuid"] and x["world"]==y["world"] and closevec(x["world"],DW[i][0],1e-12) and x["localMatrix"]==y["localMatrix"] and closevec(x["localMatrix"],trs(D["nodes"][i]),1e-12)
   assert all(type(v) in (int,float) and math.isfinite(v) for v in x["world"]+x["localMatrix"]) and (not visibility or x["visible"] is y["visible"]);uuids.append(x["uuid"])
  return len(set(uuids))==7 and all(type(a[k]) is str and a[k] and a[k]==b[k] for k in ("sceneUUID","cameraUUID","sourceUUID","historyUUID")) and type(a["paper"]["uuid"]) is str and a["paper"]["uuid"]==b["paper"]["uuid"] and a["paper"]["world"]==b["paper"]["world"] and closevec(a["paper"]["world"],DW[32][0],1e-12)
 except (KeyError,IndexError,TypeError,AssertionError):return False
def verify_geometry(q,g):
 assert q["sourceUUID"]==g["sourceRoot"]["uuid"] and q["historyUUID"]==g["historical"]["body"]["uuid"] and len(q["roots"])==2
 all_uuids=[]
 for index,(root,j,b,w,tag,trans) in enumerate(zip(q["roots"],(D,H),(DB,HB),(DW,HW),(ROOT,HISTORY),([0,0,0],[.126,-.928,.705]))):
  nodelist=root["nodes"];assert root["name"]==tag and root["uuid"]==[q["sourceUUID"],q["historyUUID"]][index] and root["local"]==root["world"]==trs(dict(translation=trans)) and [n["index"] for n in nodelist]==list(range(len(j["nodes"])))
  parents={c:i for i,n in enumerate(j["nodes"]) for c in n.get("children",[])}
  for actual,n in zip(nodelist,j["nodes"]):
   i=actual["index"];assert type(i) is int and type(actual["uuid"]) is str and actual["uuid"] and actual["originalName"]==n.get("name") and actual["name"]==("Historical_"+str(i)+"_"+(n.get("name") or "original_unnamed") if index else n["name"]) and closevec(actual["world"],w[i][0],1e-12) and all(type(v) in (int,float) and math.isfinite(v) for v in actual["world"]+actual["local"])
   if i in parents:assert actual["parent"]==nodelist[parents[i]]["name"] and actual["parentUUID"]==nodelist[parents[i]]["uuid"]
   else:assert actual["parent"]==root["name"] and actual["parentUUID"]==root["uuid"]
   if index:assert actual["matrixAutoUpdate"] is False and actual["local"]==n["matrix"]
   else:assert actual["matrixAutoUpdate"] is True and closevec(actual["local"],trs(n),1e-12)
   if "mesh" in n:
    primitive=j["meshes"][n["mesh"]]["primitives"];assert len(primitive)==1;v=primitive[0];expected=[x for row in acc(j,b,v["attributes"]["POSITION"]) for x in row]
    assert actual["positions"]==expected and all(type(x) in (int,float) and math.isfinite(x) for x in actual["positions"])
    if "indices" in v:assert actual["indices"]==[x[0] for x in acc(j,b,v["indices"])] and all(type(x) is int for x in actual["indices"])
    else:assert actual["indices"] is None
   else:assert actual["positions"] is actual["indices"] is None
   all_uuids.append(actual["uuid"])
 assert len(all_uuids)==len(set(all_uuids))==44
def check_metric(row):
 n=row["name"];g=row["metric"];geo=load(row["geometryFile"]);assert geo==row["geometry"]
 assert g["known"] is True and g["contextReady"] is True and g["sourceTriangles"]==1008 and g["historicalTriangles"]==4933 and g["historical"]["translation"]==[.126,-.928,.705] and g["webgl"].startswith("WebGL 2") and g["renderer"] and g["source"]["paper"]["parent"]=="circuit_card_display_anchor" and g["source"]["paper"]["visible"] is (n in REVIEW)
 assert g["source"]["fixtureBounds"]==[[-.11999999731779099,0,-.09000000357627869],[.11999999731779099,.11500000022351742,.09000000357627869]] or all(closevec(g["source"]["fixtureBounds"][i],z,1e-12) for i,z in enumerate([[-.11999999731779099,0,-.09000000357627869],[.11999999731779099,.11500000022351742,.09000000357627869]]))
 verify_geometry(geo,g)
 png=row["png"];im=Image.open(file(png["name"]+".png"));assert im.format=="PNG" and im.size==(1600,1200) and sha(content(png["name"]+".png"))==png["sha256"];im=im.convert("RGB")
 f=row["plaqueFrame"];assert exact_native_matte(f["before"],f["after"],row["theme"]);assert independent_plaque_frame_bound(f,row,False) and geo["sequence"]==f["before"]["sequence"] and geo["view"]==f["before"]["admitted"]["view"] and geo["projection"]==f["before"]["admitted"]["projection"]
 # Actual native full view: only named scoped source vertices in macro, no automatic fit.
 j,b,w=(H,HB,HW) if n.startswith("history") else (D,DB,DW)
 ix=[i for i,q in enumerate(j["nodes"]) if "mesh" in q and (n!="shell" or "proposed_fixture_anchor" in w[i][1]) and (n!="display" or i>=28) and (n!="badge" or i==33)]
 allpt=[]
 for i in ix:
  z=j["nodes"][i];v=j["meshes"][z["mesh"]]["primitives"][0];allpt+= [project_point(w[i][0],geo["view"],geo["projection"],list(s),geo["rect"]) for s in acc(j,b,v["attributes"]["POSITION"])]
 assert allpt and all(120+1600*.075<=x<=120+1600*.925 and 80+1200*.075<=y<=80+1200*.925 and -1<=z<=1 for x,y,z in allpt)
 assert len(row["plaques"])==2
 for q in row["plaques"]:
  assert independent_plaque_receipt(q,row,im)
  exact_ink(im,q)
  assert not q["failedPredicates"] and q["perpendicularNativeInkHeightPx"]>=14
 r=row["ruler"];assert r["sequence"]==geo["sequence"] and r["width"]==POSES[n][3]/1000 and math.isclose(math.dist(r["points"][0][:2],r["points"][1][:2]),1600*r["width"]/POSES[n][2],rel_tol=0,abs_tol=1e-6)
 assert all(closevec(z,project_point(r["world"],geo["view"],geo["projection"],[sign*r["width"]/2,0,0],geo["rect"]),1e-6) for z,sign in zip(r["points"],(-1,1)))
 if n=="display":
  tex=row["texture"];after=row["textureAfter"];assert tex=={**after,"textureFile":tex["textureFile"]} and tex["textureSHA"]==sha(content(tex["textureFile"]))==sha(content(after["textureFile"])) and tex["sequence"]==geo["sequence"] and tex["paperUUID"]==g["source"]["paper"]["uuid"] and tex["parentUUID"]==g["source"]["groups"]["anchor"]["uuid"] and tex["texture"]==[1320,872] and tex["width"]==.168 and tex["height"]==.111 and tex["visible"] is True and tex["toneMapped"] is False and tex["mapColorSpace"]=="srgb"
  t=Image.open(file(tex["textureFile"]));assert t.format=="PNG" and t.size==(1320,872);t=t.convert("RGB")
  assert [v["uv"] for v in row["textureProof"]]==[[.045,.96],[.95,.96],[.045,.04],[.95,.04],[.5,.67]]
  for q in row["textureProof"]:
   u,v=q["uv"];xy=project_point(tex["world"],tex["view"],tex["projection"],[(u-.5)*.168,(v-.5)*.111,0],tex["rect"]);assert closevec(q["xy"],xy[:2],1e-6) and q["nativePixel"]==[math.floor(xy[0]-120),math.floor(xy[1]-80)] and q["texturePixel"]==[math.floor(u*1320),math.floor((1-v)*872)] and q["sequence"]==geo["sequence"] and q["hit"]["node"]=="Authored_detached_paper_texture" and q["hit"]["uuid"]==tex["paperUUID"] and q["hit"]["action"] is None and list(im.getpixel(tuple(q["nativePixel"])))==q["nativeRGB"] and list(t.getpixel(tuple(q["texturePixel"])))==q["textureRGB"]
   # Both same native original monitor geometry and actual native rendered pixels,
   # no claim of pixel-identical shading. Predeclared inert interior colors distinguish card.
   assert math.dist(q["nativeRGB"],q["textureRGB"])<45
metrics=load("metrics.json");assert [(q["name"],q["theme"]) for q in metrics]==[(n,t) for t in ("dark","light") for n in POSES]
for q in metrics:check_metric(q)
# All actual direct source nearest-ray pointer endpoints and nine predeclared source projections.
ptr=load("pointers.json");assert [(q["pose"],q["node"],q["button"]) for q in ptr]==[("front","detached_card_select_badge","right"),("front","detached_card_select_badge","middle"),("front","sealed_central_cover","left"),("shell","opaque_external_contact_mark","left"),("front","detached_card_select_badge","left"),("display","detached_card_select_badge","left"),("donorCommon","detached_card_select_badge","left")]
motions=load("motions.json");assert [q["name"] for q in motions]==["drag-return","resize-ABA","view-reset","lost-capture","mouse-pen"]
for q in ptr+motions:
 ordinary=q in ptr;assert independent_native_gesture(q,ordinary)
 r=q["sourceBefore"];exact_source_roster(r);assert q["sourceAfter"]["meshes"]==r["meshes"] and independent_static_original(q["before"]["scene"],q["after"]["scene"])
 point=q["projection"]["point"];assert independently_ordered_offsets(q["projection"]["rows"],point,.5)
 for x in q["projection"]["rows"]:verify_native_ray(x,x["point"],x["hit"]["sourceNode"],False,False,r)
 for e in q["native"]:
  if e["kind"] in ("pointerdown","pointermove","pointerup") and e["ray"] and e["ray"]["hit"]:verify_native_ray(e["ray"],[e["x"],e["y"]],e["ray"]["hit"]["sourceNode"],False,False,r)
occlusion=load("native-front-occlusion.json");assert occlusion["plan"]["native"]==occlusion["events"] and occlusion["plan"]["projection"]==occlusion["projection"] and exact_gesture_plan(occlusion["plan"],True);assert independent_writer_bracket(occlusion["before"],occlusion["after"]) and all(occlusion["before"][k]==occlusion["after"][k] for k in ("raw","writes","attempts"));r=occlusion["source"];exact_source_roster(r);assert exact_source_projection(occlusion["projection"],r)
assert front_occlusion_driver_bound(occlusion)
hover=occlusion["approach"]["native"][0];verify_native_ray(hover["ray"],[hover["x"],hover["y"]],"empty_fixed_base_center_cowl",False,False,r)
for q in occlusion["projection"]["rows"]:verify_native_ray(q,q["point"],"empty_fixed_base_center_cowl",False,False,r)
moved=[e for e in occlusion["events"] if e["kind"] in ("pointerdown","pointerup")];assert [e["kind"] for e in moved]==["pointerdown","pointerup"] and type(moved[0]["pointerId"]) is int and moved[0]["pointerId"]==moved[1]["pointerId"] and [e["buttons"] for e in moved]==[1,0]
for e in moved:assert e["trusted"] is e["primary"] is e["targetInstrument"] is e["currentDocument"] is True and e["pointerType"]=="mouse" and e["targetNode"]=="CANVAS" and e["ray"]["hit"]["action"] is None;verify_native_ray(e["ray"],[e["x"],e["y"]],"empty_fixed_base_center_cowl",False,False,r)
def independent_paper_math(d,s):
 assert d["schema"]=="bts.detached-series-card.runtime-diagnostic.v1" and d["reviewRevision"]==s["revision"] and d["inspectionRevision"]==s["inspectionRevision"] and d["reportRevision"]==s["reportRevision"] and d["mode"]==s["mode"] and d["archiveDefaultExact"] is True and all(x is False for x in d["flags"].values()) and set(d["flags"])=={"actualInstrumentOperation","actualElectricalOutput","actualMeasurement","actualEmitter","light","thermal","opsin","specimen","wiring","calibration","downstreamHandoff"}
 r=d["record"]
 if s["reportRevision"] is None:assert r is None;return
 c=s["mode"]=="complete";i=1/10100 if c else 0
 assert r["revision"]==s["reportRevision"] and r["cardId"]=="SYNTHETIC-PAPER-SERIES-01" and r["sourceRevision"]=="SERIES-DIAGRAM-A" and r["schema"]=="bts.detached-ideal-series-card.v1" and r["mode"]==s["mode"] and r["state"]==("closed-series" if c else "open-series") and r["referenceV"]==1 and r["equivalentOhm"]==(10100 if c else None) and r["currentMicroamp"]==i*1e6 and r["gapDropV"]==(0 if c else 1) and r["resistiveDrops"]==[{"id":"DRAWN-R1","ohm":3300,"dropV":i*3300},{"id":"DRAWN-R2","ohm":6800,"dropV":i*6800}]
raws=load("browser-raw-rows.json");assert [q["name"] for q in raws]==["initial","gap","gap-inspected","continuous-after-cycle","typed-gap","typed-complete","reset",*[f"replacement-{i}" for i in range(1,10)],"actual-reload","reader","narrow","gl-restored","replacement-10","poison-second","held-positive"]
for q in raws:
 e=json.loads(q["raw"]);d=load(q["diagnosticFile"]);assert e["state"]==q["state"] and q["raw"]==q["savedRaw"] and q["capture"] is (d["record"] is not None);independent_paper_math(d,q["state"])
 # Exact named report DOM values, independent original arithmetic.
 r=d["record"]
 if r is None:want=[["DT","Current derived report"],["DD","Absent"],["DT","Actual output"],["DD","None"]]
 else:
  pairs=[("Equivalent resistance (Ω)","Open · no finite equivalent" if r["equivalentOhm"] is None else str(r["equivalentOhm"])),("Calculated current (µA)",f'{r["currentMicroamp"]:.6f}'),("DRAWN-R1 drop (V)",f'{r["resistiveDrops"][0]["dropV"]:.6f}'),("DRAWN-R2 drop (V)",f'{r["resistiveDrops"][1]["dropV"]:.6f}'),("Gap difference (V)",str(r["gapDropV"])),("Normalized paper reference (V)",str(r["referenceV"])),("Actual measurement","None")]
  want=[v for a,b in pairs for v in (["DT",a],["DD",b])]
 assert q["table"]==want


def stale_original_hidden(before,after):
 return independent_static_original(before,after,False) and after["sourceVisible"] is True and after["historyVisible"] is False and after["paper"]["visible"] is False and after["referenceLabelVisible"] is True and after["reviewVisible"] is False and independently_visible_svg(after,False)
def independent_theme_position_bound(row):
 # Rebuild passive scroll -> strict action join from the native receipts.
 try:
  q=row["preposition"];pre,post=q["before"],q["after"];start,stop=row["before"],row["evidence"];obs=[q["layoutBefore"],q["layoutAfter"],row["actionBefore"],row["actionAfter"]];states=[pre,post,start,stop];frames=[z["frame"] for z in states]
  doc=row["documentBefore"]
  assert q["selector"]=="#theme" and q["method"]=="locator.scroll_into_view_if_needed" and q["documentBefore"]==q["documentAfter"]==doc==row["documentAfter"]
  def num(x):return type(x) in (int,float) and math.isfinite(x)
  def vec(x,n):return type(x) is list and len(x)==n and all(num(v) for v in x)
  def absrect(rect,sc):return [rect[0]+sc[0],rect[1]+sc[1],rect[2],rect[3]]
  for o,f,s in zip(obs,frames,states):
   assert typed_current_frame(f) and o["topDocument"] is True and o["documentURL"]==f["documentURL"]==doc["documentKey"][3] and o["timeOrigin"]==f["timeOrigin"] and vec(o["scroll"],2) and o["scroll"]==o["rootScroll"] and o["viewport"]==f["viewport"] and vec(o["viewport"],2)
   assert vec(o["visual"],5) and o["visual"][:2]==[0,0] and o["visual"][4]==1 and num(o["observedTime"]) and type(o["events"]) is list
   b=o["button"];assert b["id"]=="theme" and b["tag"]=="BUTTON" and b["connected"] is b["enabled"] is True and type(b["owned"]) is bool and vec(b["rect"],4) and min(b["rect"][2:])>0 and vec(b["point"],2) and all(type(v) is int for v in b["point"])
   assert s["sequence"]==f["sequence"]
  for o in obs[1:3]:
   b=o["button"];x,y,w,h=b["rect"];assert b["owned"] is True and 0<=x<x+w<=o["viewport"][0] and 0<=y<y+h<=o["viewport"][1] and b["point"]==[math.floor(x+w/2),math.floor(y+h/2)]
  l,m,n,z=obs;assert l["theme"]==m["theme"]==n["theme"] and z["theme"]==row["target"] and {n["theme"],z["theme"]}=={"dark","light"}
  const=("documentURL","timeOrigin","sceneUUID","cameraUUID","sourceUUID","topDocument","rendererUUIDOwner","camera","backing","viewport")
  assert all(tuple(f[k] for k in const)==tuple(frames[0][k] for k in const) for f in frames)
  assert all(v["contextId"]==pre["contextId"] for v in states) and all(type(pre[k]) is int and pre[k]>=0 for k in ("reads","writes","attempts","sequence","contextId")) and type(pre["raw"]) is str
  same=("raw","reads","writes","attempts","sequence","passive","nativeLease","held","authority","storage")
  assert all(tuple(s[k] for k in same)==tuple(pre[k] for k in same) for s in states[1:3])
  assert all(stop[k]==start[k] for k in ("raw","writes","attempts","nativeLease","held","authority","storage"))
  lease=pre["nativeLease"];h=lease["held"]
  assert row["name"] in ("healthy-writer","healthy-read-only") and pre["authority"]==({"healthy-writer":"Exclusive writer lease","healthy-read-only":"Another station tab owns the writer lease"}[row["name"]])
  assert len(h)==1 and h[0]["name"]=="bts.instrument.11-10.current.v1" and h[0]["mode"]=="exclusive" and type(h[0]["clientId"]) is str and h[0]["clientId"] and lease["pending"]==[] and pre["held"]==[h[0]["name"]]
  assert absrect(frames[0]["rect"],l["scroll"])==absrect(frames[1]["rect"],m["scroll"])
  assert absrect(l["button"]["rect"],l["scroll"])==absrect(m["button"]["rect"],m["scroll"])
  assert m["scroll"]==n["scroll"]==z["scroll"] and m["visual"]==n["visual"]==z["visual"] and m["button"]==n["button"] and frames[1]["rect"]==frames[2]["rect"]==frames[3]["rect"]
  host=[doc["receiptCompletedMonotonicNs"],q["issueNs"],q["returnedNs"],q["observedNs"],row["issueNs"],row["observedNs"]];assert all(type(v) is int and v>=0 for v in host) and host==sorted(host)
  native=[v for f,o in zip(frames,obs) for v in (f["observedTime"],o["observedTime"])];assert all(num(v) for v in native) and native==sorted(native)
  scroll=m["events"];assert l["events"]==[] and n["events"]==scroll and z["events"][:len(scroll)]==scroll
  clicks=z["events"][len(scroll):]
  for v in scroll+clicks:
   assert v["trusted"] is v["topDocument"] is True and v["documentURL"]==l["documentURL"] and v["timeOrigin"]==l["timeOrigin"] and num(v["nativeTime"]) and num(v["observedTime"]) and 0<=v["nativeTime"]<=v["observedTime"] and vec(v["scroll"],2)
  assert [v["observedTime"] for v in scroll+clicks]==sorted(v["observedTime"] for v in scroll+clicks)
  assert [v["nativeTime"] for v in scroll+clicks]==sorted(v["nativeTime"] for v in scroll+clicks) and all(l["observedTime"]<=v["nativeTime"] for v in scroll) and all(n["observedTime"]<=v["nativeTime"] for v in clicks)
  assert bool(scroll)==(l["scroll"]!=m["scroll"])
  if scroll:assert scroll[-1]["scroll"]==m["scroll"]
  assert all(v["kind"]=="scroll" and v["root"] is True and l["observedTime"]<=v["observedTime"]<=m["observedTime"] for v in scroll)
  pt=n["button"]["point"];assert row["actionPoint"]==pt and [v["kind"] for v in clicks]==["pointerdown","pointerup","click"]
  # Pinned Chromium 158 click event lacks the explicit isPrimary initializer; down/up have it.
  assert all(v["target"]=="theme" and v["tag"]=="BUTTON" and v["owner"] is True and v["root"] is False and v["scroll"]==n["scroll"] and v["point"]==pt and type(v["button"]) is int and v["button"]==0 and v["pointerType"]=="mouse" and v["primary"] is (v["kind"]!="click") and n["observedTime"]<=v["observedTime"]<=z["observedTime"] for v in clicks)
  assert [v["buttons"] for v in clicks]==[1,0,0] and all(type(v["buttons"]) is int and type(v["pointerId"]) is int and v["pointerId"]>0 for v in clicks) and len({v["pointerId"] for v in clicks})==1
  draws=stop["underlying"];callbacks=stop["callbacks"];ids=[v["id"] for v in callbacks];ordinaries=[v for v in draws if v["callbackId"] is None];actual=[v["callbackId"] for v in draws if v["callbackId"] is not None]
  assert draws and callbacks and ordinaries and len(ids)==len(set(ids)) and actual==ids and draws[:len(ordinaries)]==ordinaries
  assert row["drawRoster"]==[{"callbackId":v["callbackId"],"before":v["sequenceBefore"],"after":v["sequence"]} for v in draws]
  seq=start["sequence"]
  for u in draws:
   assert type(u["sequenceBefore"]) is type(u["sequence"]) is int and u["sequenceBefore"]==seq and u["sequence"]==seq+1;seq=u["sequence"]
   assert all(u[k]==start[k] for k in ("raw","writes","attempts","authority","contextId")) and all(u[k]==frames[2][k] for k in ("sceneUUID","cameraUUID","sourceUUID","documentURL","timeOrigin"))
   assert num(u["localStarted"]) and num(u["localCompleted"]) and clicks[-1]["observedTime"]<=u["localStarted"]<=u["localCompleted"]<=z["observedTime"]
  assert seq==stop["sequence"] and all(v["localCompleted"]<=callbacks[0]["started"] for v in ordinaries)
  return True
 except (KeyError,TypeError,ValueError,IndexError,AssertionError):return False

theme=load("theme-proof.json");assert len(theme)==3
positions=load("theme-position.json");assert len(positions)==2 and [q["preposition"] for q in theme[:2]]==positions
for q in theme[:2]:assert independent_theme_position_bound(q)
for q in theme[:2]:
 for cb in q["evidence"]["callbacks"]:
  u=[v for v in q["evidence"]["underlying"] if v["callbackId"]==cb["id"]];assert len(u)==1 and shared_matte_bound(u[0],cb,q["target"],q)
for q in theme[:2]:
 e=q["evidence"];assert e["callbacks"] and e["held"] and e["passive"]["reviewVisible"] and independently_visible_svg(e["passive"],True)
 for cb in e["callbacks"]:
  b=[x for x in e["boundary"] if x["callbackId"]==cb["id"]];u=[x for x in e["underlying"] if x["callbackId"]==cb["id"]];assert len(b)==len(u)==1 and b[0]["returned"] is True and cb["sequenceAfter"]==cb["sequenceBefore"]+1 and b[0]["after"]["reads"]==b[0]["before"]["reads"]+1 and independently_visible_svg(b[0]["before"],True) and independently_visible_svg(b[0]["after"],True) and independently_visible_svg(u[0],True)
q=theme[2];d=q["drift"];e=q["evidence"];assert q["name"]=="stale-controlled-actual-peer" and d["sequence"]==e["sequence"] and e["held"]==[] and not [x for x in e["underlying"] if x["callbackId"] is not None] and d["passive"]["reviewVisible"] and e["passive"]["canvasHeld"] and not e["passive"]["reviewVisible"] and q["firstPublicGetters"]["snapshot"] is None and independently_visible_svg(q["pre"]["passive"],True) and independently_visible_svg(d["passive"],True) and independently_visible_svg(e["passive"],False) and independently_visible_svg(q["firstPublicGetters"]["passive"],False)
cb=e["callbacks"][0];b=next(x for x in e["boundary"] if x["callbackId"]==cb["id"]);assert independently_visible_svg(b["before"],True) and independently_visible_svg(b["after"],False) and stale_original_hidden(b["before"],b["after"]) and stale_original_hidden(d["passive"],e["passive"])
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
assert initial==(dist/SOLVER.lstrip("/")).read_bytes() and modified==base64.b64decode(v["base64"],validate=True)==bytes([initial[0]^1])+initial[1:] and len(initial)==len(modified)==1642 and sha(initial)==SOLVER_SHA and sha(modified)==v["sha256"]==q["appDigestResult"]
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
  a=q["after"];z=a["scene"];assert not a["held"] and a["writes"]==0 and a["attempts"]==int(q["name"]=="quota-refusal") and z["identity"]==z["mark"]==z["custody"]=="Unknown saved state" and not z["reviewVisible"] and z["paper"]["visible"] is False and not z["historyVisible"] and independently_visible_svg(z,False) and z["reportRows"]==z["journalRows"]==0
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
   assert b["url"]==b["path"] and b["url"].startswith("blob:"+base+"/") and b["resourceType"]=="script" and len(raw)==1642 and sha(raw)==SOLVER_SHA and b["contentType"]=="text/javascript" and b["contentLength"] in (None,"1642") and b["exact"] and b["representation"]=="exact" and "orbitRawCounterpart" not in b
   assert b["url"] not in blobbody;blobbody[b["url"]]=(current,b);expected=(dist/"equipment/11-10/solver.mjs").read_bytes()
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
freq=Counter(seen);assert sorted(freq)==list(range(1,len(pw_requests)+1)) and all(n in (1,2) for n in freq.values());dup={rid for rid,n in freq.items() if n==2};assert len(dup)==26 and all(pw_requests[rid-1]["page"]=="held-positive" for rid in dup)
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
    found.extend(f for f in stack.get("callFrames",[]) if f.get("url")==base+"/equipment-prototypes/11-10/current/session.mjs" and f.get("functionName")=="verified");stack=stack.get("parent")
   assert found and s["verifiedInitiatorFrame"]==found[0]
   assert s["body"]["expectedSHA"]==v["expectedSHA"];solver_docs.add((z["label"],anchor["frameId"],anchor["loaderId"]))
 if base+SOLVER not in expected:assert z["solver"] is None
 blobs_pw=[v for v in pw["bodies"] if v["path"].startswith("blob:")];assert len(blobs_pw)==int(pw["wantBlob"])
 if not blobs_pw:assert z["module"] is None;continue
 v=blobs_pw[0];m=z["module"];url=v["url"];assert m["url"]==url and m["pwRequestId"]==v["requestId"] and m["frameId"]==anchor["frameId"] and m["loaderId"]==anchor["loaderId"] and m["documentURL"]==anchor["url"] and m["sourceBytes"]==1642 and m["sourceSHA"]==SOLVER_SHA and content(m["sourcePath"])==content(v["bodyPath"])==(dist/SOLVER.lstrip("/")).read_bytes()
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
  assert [x["event"] for x in ev]==["Network.requestWillBeSent","Network.responseReceived","Network.loadingFinished"] and response["requestId"]==rid and start["request"]["method"]=="GET" and start["type"].lower()==response["type"].lower()=="script" and response["response"]["url"]==url and response["response"]["status"]==200 and all(q.get("frameId") in (None,"",anchor["frameId"]) and q.get("loaderId") in (None,"",anchor["loaderId"]) for q in (start,response)) and start.get("documentURL") in (None,"",anchor["url"]) and hdr(response["response"]["headers"],"content-type")=="text/javascript" and hdr(response["response"]["headers"],"content-length") in (None,"1642") and all(hdr(response["response"]["headers"],k) is None for k in ("content-encoding","location")) and not any(response["response"].get(k,False) for k in ("fromDiskCache","fromServiceWorker","fromPrefetchCache"))
  assert exact_import_operand(start,anchor["url"]) and m["network"]["initiator"]==start["initiator"] and exact_operand_script(rows,start,ctx[0],module_nav[-1],requests_cdp[0]["sequence"])
  operand=m["network"]["operandScript"];sid=start["initiator"]["stack"]["callFrames"][0]["scriptId"];sp=[x for x in z["pairs"] if x["url"]==base+"/equipment-prototypes/11-10/current/session.mjs"];assert len(sp)==1;sp=sp[0];pw_source=next(w for w in pw["bodies"] if w["requestId"]==sp["pwRequestId"])
  pp=[x for x in rows if x["event"]=="Debugger.scriptParsed" and x["record"]["scriptId"]==sid];assert len(pp)==1
  assert operand["scriptId"]==sid and operand["scriptEvent"]==pp[0]["sequence"] and operand["executionContextId"]==cc["id"] and operand["url"]==sp["url"]==pw_source["url"] and operand["pwRequestId"]==sp["pwRequestId"] and operand["cdpRequestId"]==sp["cdpRequestId"]
  sb=content(operand["sourcePath"]);assert exact_operand_body(operand,sp,pw_source,sb,(dist/"equipment-prototypes/11-10/current/session.mjs").read_bytes(),content(pw_source["bodyPath"]),content(sp["nativeBody"]["bodyPath"]),requests_cdp[0]["sequence"])
  assert all(m["network"][kk]==vv for kk,vv in dict(cdpRequestId=rid,events=[x["sequence"] for x in ev],requestFrameId=start.get("frameId"),requestLoaderId=start.get("loaderId"),requestDocumentURL=start.get("documentURL"),responseFrameId=response.get("frameId"),responseLoaderId=response.get("loaderId"),status=200,responseHeaders=response["response"]["headers"]).items());check_cdp_transport(ev,rows,rid,m["network"],True);nb=m["nativeNetworkBody"];assert content(nb["path"])==content(m["sourcePath"]) and nb["bytes"]==1642 and nb["sha256"]==SOLVER_SHA;expected_script_network.extend([(z["label"],url,"Network.requestWillBeSent",rid,ev[0]["sequence"]),(z["label"],url,"Network.responseReceived",rid,ev[1]["sequence"])])
 else:
  assert m["networkObserved"] is False and m["network"] is None and m["nativeNetworkBody"] is None;absent_modules.add(url)
 modules.add(url)
actual_icon_starts={(x["page"],x["record"]["requestId"]) for x in cdp if x["event"]=="Network.requestWillBeSent" and x["record"]["request"]["url"]==base+FAVICON};actual_icon_responses={(x["page"],x["record"]["requestId"]) for x in cdp if x["event"]=="Network.responseReceived" and x["record"]["response"]["url"]==base+FAVICON}
assert actual_icon_starts==actual_icon_responses==set(icons) and {x["httpOrdinal"] for x in server if x["url"]==base+FAVICON}=={x["serverReceipt"]["httpOrdinal"] for x in icons.values()} and len(icons)==summary["autoFaviconReceipts"]
assert load("cdp-auto-icons.json")==[dict(page=k[0],**v) for k,v in icons.items()]
assert paired=={b["requestId"] for b in pw_requests if not b["url"].startswith("blob:")} and len(solver_docs)==len(solvers) and len(modules)==20
def local_module_blob(q,x):
 try:
  import re
  rows=[r for r in q["all"] if r["url"]==x["url"]];revs=[r for r in q["revokeRows"] if r["url"]==x["url"]]
  if rows!=[x] or len(revs)!=1 or q["revokes"].count(x["url"])!=1:return False
  r=revs[0];origin=q["url"].split("/equipment-prototypes/")[0];source=origin+"/equipment-prototypes/11-10/current/session.mjs"
  def number(v):return type(v) in (int,float) and math.isfinite(v) and v>=0
  def common(v,line):
   return v["receiver"] is True and type(v["argCount"]) is int and v["argCount"]==1 and v["thrown"] is None and v["topDocument"] is q["topDocument"] is True and v["documentURL"]==q["documentURL"]==q["url"] and all(number(v[k]) for k in ("time","returnedAt","timeOrigin")) and number(q["timeOrigin"]) and v["timeOrigin"]==q["timeOrigin"] and v["time"]<=v["returnedAt"] and type(v["stack"]) is str and any(re.fullmatch(r"\s*at (?:async )?(?:Object\.)?verifiedModule \("+re.escape(source)+r":"+str(line)+r":\d+\)",f) for f in v["stack"].splitlines())
  return common(x,24) and common(r,25) and x["nativeBlob"] is True and x["bodySameObject"] is True and type(x["blobId"]) is int and x["blobId"]>0 and x["returnType"]=="string" and x["url"].startswith("blob:"+origin+"/") and x["type"]=="text/javascript" and type(x["bytes"]) is int and x["bytes"]==1642 and x["sha256"]==SOLVER_SHA and number(x["hashObservedAt"]) and x["returnedAt"]<=x["hashObservedAt"] and x["returnedAt"]<=r["time"] and r["argumentType"]=="string" and r["returnType"]=="undefined"
 except (KeyError,TypeError,ValueError,IndexError):return False
blobs=load("blob-pages.json");doc_ids=set();urls=set()
for q in blobs:
 assert (not q["bitmaps"] or bitmap_valid(q["bitmaps"])) and q["url"]==base+ENTRY and len(q["module"])<=1 and q["fetches"]==len(q["source"])
 keys=[k for k in solvers if k[0]==q["page"] and k[2]==q["ordinal"]]
 if q["page"] in ("denied-read","denied-accessor"):assert q["fetches"]==0 and not keys and not q["module"];continue
 assert q["fetches"]==1 and len(keys)==1 and source_headers(q["source"][0]);k=keys[0];doc_ids.add(k);src=solvers[k];h=q["source"][0]
 assert src["url"]==h["url"] and src["status"]==h["status"] and src["contentType"]==h["contentType"] and src["contentLength"]==h["contentLength"] and src["cacheControl"]==h["cache"] and src["contentEncoding"]==h["contentEncoding"] and src["location"]==h["location"]
 assert set(x["url"] for x in q["all"])==set(q["revokes"])
 for x in q["module"]:
  assert local_module_blob(q,x) and x["bytes"]==1642 and x["sha256"]==SOLVER_SHA and x["url"] in q["revokes"] and x["url"] in blobbody and blobbody[x["url"]][0]==k;urls.add(x["url"])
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
  pre,post=sorted(rows,key=lambda v:v["completedMonotonicNs"]);assert (pre["gate"],post["gate"])==("same-native-body-before-release","same-native-body-complete") and pre["wantBlob"] is False and post["wantBlob"] is True and len(pre["requestIds"])==26 and len(post["requestIds"])==27 and set(pre["requestIds"])<set(post["requestIds"])==actual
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
def typed_select_append(value,payload,kind="select"):
 q=json.loads(value);s=q["state"];assert payload in ("gap","complete") if kind=="select" else payload is None and kind=="inspect"
 s["revision"]+=1
 if kind=="select":assert s["mode"]!=payload;s["mode"]=payload;s["reportRevision"]=None
 else:s["inspectionRevision"]+=1;s["reportRevision"]=s["inspectionRevision"]
 q["journal"].append(dict(seq=s["revision"],type=kind,p=payload));return json.dumps(q,separators=(",",":"),ensure_ascii=False)

def typed_select_bound(q):
 try:
  num=lambda x:type(x) in (int,float) and math.isfinite(x) and x>=0
  integer=lambda x:type(x) is int and x>=0
  a,b=q["before"],q["after"];p=q["payload"];old,new=a["raw"],b["raw"];mode=json.loads(old)["state"]["mode"]
  assert p in ("gap","complete") and mode in ("gap","complete") and mode!=p and q["key"]==("End" if p=="gap" else "ArrowUp") and new==typed_select_append(old,p)
  assert q["selector"]=="#card-mode" and q["complete"] is True and q["error"] is None
  dc,de=q["documentBefore"],q["documentAfter"];assert dc["documentKey"]==de["documentKey"] and dc["receipt"]==de["receipt"] and dc["cdpReceipt"]==de["cdpReceipt"] and dc["actualPW"]["sameActualPage"] is de["actualPW"]["sameActualPage"] is dc["actualPW"]["attached"] is de["actualPW"]["attached"] is True
  h=q["host"];keys=("preparedNs","focusIssueNs","focusReturnNs","focusObservedNs","keyIssueNs","keyReturnNs","tabIssueNs","tabReturnNs","observedNs");assert set(h)==set(keys)
  hs=[dc["receiptCompletedMonotonicNs"],*[h[k]for k in keys]];assert all(integer(v)for v in hs) and hs==sorted(hs) and integer(de["receiptCompletedMonotonicNs"]) and de["receiptCompletedMonotonicNs"]<=h["observedNs"]
  lease=a["nativeLease"];assert lease==b["nativeLease"] and len(lease["held"])==1 and lease["pending"]==[];v=lease["held"][0];assert v["name"]=="bts.instrument.11-10.current.v1" and v["mode"]=="exclusive" and type(v["clientId"])is str and v["clientId"]
  assert a["authority"]==b["authority"]=="Exclusive writer lease" and all(integer(a[k])and integer(b[k])and a[k]<=b[k]for k in ("reads","attempts","writes","draws"))and b["writes"]==a["writes"]+1 and b["attempts"]==a["attempts"]+1
  aliases={"fixture":"proposed_fixture_anchor","base":"nominal_baseplate","bridge":"fixed_upper_bridge_shroud","cover":"sealed_central_cover","screen":"detached_display_glass","anchor":"circuit_card_display_anchor","badge":"detached_card_select_badge"}
  def ids(scene):return dict(root=scene["sourceUUID"],history=scene["historyUUID"],groups={u:scene["original"][v]["uuid"]for u,v in aliases.items()},paper=scene["paper"]["uuid"])
  assert q["bodyBefore"]==ids(a["scene"])==q["bodyAfter"]==ids(b["scene"])
  assert len(set([q["bodyBefore"]["root"],q["bodyBefore"]["history"],*q["bodyBefore"]["groups"].values(),q["bodyBefore"]["paper"]]))==10
  init,focus,probe=q["initial"],q["focused"],q["probe"];final=probe["state"];assert probe["activeChange"] is None
  ownerId=init["owner"]["ownerId"];assert integer(ownerId)and ownerId>0
  docURL=dc["documentKey"][3];origin=init["timeOrigin"];assert num(origin)
  opts=[dict(value="",label="—",disabled=False),dict(value="complete",label="Continuous ideal series",disabled=False),dict(value="gap",label="Ideal open gap",disabled=False)]
  def owner(v):
   assert v["ownerId"]==ownerId and integer(v["ownerId"]) and v["currentOwner"] is v["connected"] is v["ownerDocument"] is v["htmlSelect"] is True and v["disabled"] is False and v["id"]=="card-mode"and v["tag"]=="SELECT" and v["options"]==opts and type(v["active"])is bool and v["value"]in (mode,p)
  frameKeys=("sceneUUID","cameraUUID","sourceUUID","camera","backing","viewport")
  firstFrame=init["frame"]
  def state(v):
   owner(v["owner"]);f=v["frame"]
   assert v["documentURL"]==f["documentURL"]==docURL and v["timeOrigin"]==f["timeOrigin"]==origin and v["authority"]=="Exclusive writer lease" and all(integer(v[k])for k in ("writes","attempts","reads")) and num(v["at"])and num(f["observedTime"]) and v["at"]<=f["observedTime"]
   assert f["topDocument"] is f["rendererUUIDOwner"] is True and all(f[k]==firstFrame[k]for k in frameKeys) and integer(f["sequence"])and f["sequence"]>=firstFrame["sequence"]>0
   assert all(f[k]==a["scene"][k]==b["scene"][k]for k in ("sceneUUID","cameraUUID","sourceUUID"))
   c=f["camera"];assert type(c)is list and len(c)==4 and all(type(v)is list and len(v)==n and all(type(x)in(int,float)and math.isfinite(x)for x in v)for v,n in [(c[0],3),(c[1],4),(c[3],16)]) and type(c[2])in(int,float)and math.isfinite(c[2])and c[2]>0
  for v in (init,focus,final):state(v)
  assert init["owner"]["value"]==focus["owner"]["value"]==mode and focus["owner"]["active"]is True and final["owner"]["active"]is False and final["owner"]["value"]==p
  assert init["at"]<=focus["at"]<=final["at"] and init["raw"]==focus["raw"]==old and final["raw"]==new
  for v in (init,focus):assert v["writes"]==a["writes"] and v["attempts"]==a["attempts"]
  assert final["writes"]==b["writes"]and final["attempts"]==b["attempts"]
  rows=probe["rows"];assert type(rows)is list and len(rows)in (10,12)
  assert [r["at"]for r in rows]==sorted(r["at"]for r in rows) and focus["at"]<=rows[0]["at"]<=rows[-1]["at"]<=final["at"]
  pairs=[];seen=set();by={}
  for v in rows:
   serial=v["serial"];assert integer(serial)and serial>0;by.setdefault(serial,[]).append(v)
  assert list(by)==sorted(by) and all(len(v)==2 for v in by.values())
  for c,d in by.values():
   for v in (c,d):state(v);assert v["trusted"]is v["target"]is v["current"]is v["sameEvent"] is True and type(v["phase"])is int and v["phase"]==2 and num(v["time"])and v["time"]<=v["at"] and integer(v["serial"])and v["serial"]>0
   assert c["stage"]=="capture" and d["stage"]=="after" and c["serial"]==d["serial"] and c["serial"] not in seen and c["at"]<=d["at"] and all(c[k]==d[k]for k in ("time","type","key","code","keyboard"))
   seen.add(c["serial"]);pairs.append((c,d))
  # Don't assume the exact keyboard event position relative to input/change beyond native causal order.
  assert [z[0]["serial"]for z in pairs]==sorted(seen)
  assert [z[0]["type"] for z in pairs if z[0]["type"] in ("input","change")]==["input","change"]
  keyboard=[z for z in pairs if z[0]["type"] in ("keydown","keyup")]
  want=[("keydown",q["key"]),("keyup",q["key"]),("keydown","Tab")]
  actual=[(v["type"],v["key"])for v,_ in keyboard];assert actual in (want,want+[("keyup","Tab")]) and all(v["keyboard"]is True and v["code"]==v["key"] for v,_ in keyboard)
  assert all(v["type"]in("keydown","keyup","input","change") for v,_ in pairs)
  inp,out=[z for z in pairs if z[0]["type"]in("input","change")];ic,ia=inp;cc,ca=out
  assert all(v["keyboard"]is False and v["key"]is v["code"]is None and v["owner"]["value"]==p for v in (ic,ia,cc,ca))
  assert keyboard[0][0]["at"]<=ic["at"]<=ia["at"]<=cc["at"]<=ca["at"]<=final["at"] and keyboard[2][0]["at"]<=final["at"]
  for v in (ic,ia,cc):assert v["raw"]==old and v["writes"]==a["writes"]and v["attempts"]==a["attempts"]
  assert ca["raw"]==new and ca["writes"]==b["writes"]and ca["attempts"]==b["attempts"]
  assert all(v["raw"]in (old,new)and v["writes"]in (a["writes"],b["writes"])and v["attempts"]in (a["attempts"],b["attempts"]) for v in rows)
  ws=probe["writes"];assert type(ws)is list and len(ws)==1;w=ws[0]
  assert w["serial"]==cc["serial"] and w["trusted"]is w["target"]is w["current"]is w["currentOwner"]is w["sameArea"]is w["sameEvent"]is True and w["key"]=="bts.instrument.11-10.current.v1"and w["documentURL"]==docURL and w["timeOrigin"]==origin
  assert w["rawBefore"]==old and w["value"]==w["rawAfter"]==new and w["writesBefore"]==a["writes"]and w["attemptsBefore"]==a["attempts"]and w["writesAfter"]==b["writes"]and w["attemptsAfter"]==b["attempts"]and w["success"]is True and w["error"] is None
  assert num(w["issue"])and num(w["returned"])and cc["at"]<=w["issue"]<=w["returned"]<=ca["at"]
  for v in rows:
   if v["at"]<w["issue"]:assert v["raw"]==old and v["writes"]==a["writes"]and v["attempts"]==a["attempts"]
   elif v["at"]>=w["returned"]:assert v["raw"]==new and v["writes"]==b["writes"]and v["attempts"]==b["attempts"]
  k=q["afterKey"];state(k["state"]);assert k["state"]["owner"]["active"]is True and focus["at"]<=k["state"]["at"]<=final["at"] and k["rows"]==rows[:len(k["rows"])] and k["writes"]==ws[:len(k["writes"])] and k["activeChange"]is None and all(v["type"]!="keydown"or v["key"]!="Tab"for v in k["rows"])
  assert [(v["type"],v["key"])for v in k["rows"]if v["stage"]=="capture"and v["keyboard"] is True]==[("keydown",q["key"]),("keyup",q["key"])]
  assert all(v["at"]<=k["state"]["at"]for v in k["rows"]) and k["state"]["raw"]==(new if k["writes"] else old) and k["state"]["writes"]==(b["writes"] if k["writes"] else a["writes"]) and k["state"]["attempts"]==(b["attempts"] if k["writes"]else a["attempts"])
  return True
 except (KeyError,TypeError,ValueError,AssertionError,IndexError):return False

def exact_host_ns(v):
 if isinstance(v,list):return all(exact_host_ns(x) for x in v)
 if isinstance(v,dict):
  return all(type(x) is int and x>=0 if k.endswith("Ns") else exact_host_ns(x) for k,x in v.items())
 return True
assert sorted(v.name for v in o.glob("native-typed-select-*.json"))==["native-typed-select-complete.json","native-typed-select-gap.json"]
selects=[load("native-typed-select-"+v+".json")for v in ("gap","complete")]
rows_by_name={r["name"]:r["raw"]for r in raws}
for q0 in selects:
 assert typed_select_bound(q0) and independent_writer_bracket(q0["before"],q0["after"]) and independent_static_original(q0["before"]["scene"],q0["after"]["scene"])
 assert verify_action_binding(q0["documentBefore"],q0["host"]["focusIssueNs"])==verify_action_binding(q0["documentAfter"],q0["host"]["observedNs"])
gap,comp=selects;assert gap["payload"]=="gap"and comp["payload"]=="complete"and gap["initial"]["owner"]["ownerId"]==comp["initial"]["owner"]["ownerId"] and gap["documentBefore"]["documentKey"]==comp["documentBefore"]["documentKey"] and gap["host"]["observedNs"]<=comp["host"]["preparedNs"]
assert gap["before"]["raw"]==rows_by_name["continuous-after-cycle"] and gap["after"]["raw"]==comp["before"]["raw"]==rows_by_name["typed-gap"] and typed_select_append(comp["after"]["raw"],None,"inspect")==rows_by_name["typed-complete"]
actions=load("native-preactions.json")
assert all(exact_host_ns(v) for v in (actions,lifecycle,cdp,server,starts,fixtures_server,fixture_epochs,docs,nav,native,crecs))

expected=[("desktop","native-reload"),("desktop","competing-reader-navigate"),("desktop","peer-navigate:shared-peer"),("desktop","peer-set:shared-peer"),("desktop","held-release:original-shared"),("gl","peer-navigate:gl-peer"),("gl","peer-clear:gl-peer"),("stale-consent","peer-navigate:stale-consent-peer"),("stale-consent","peer-set:stale-consent-peer"),("stale-consent","held-release:stale-consent"),("stale-getter","peer-navigate:stale-getter-peer"),("stale-getter","peer-set:stale-getter-peer"),("stale-getter","retire:live-getter"),("area-identities","peer-navigate:area-identities-peer"),("area-identities","native-iframe-peer-insert"),("area-identities","peer-session-area"),("area-identities","peer-set:area-identities-peer"),("stale-file","peer-navigate:stale-file-peer"),("stale-file","peer-set:stale-file-peer"),("stale-file","held-release:file"),("corrupt-seed","peer-seed-malformed"),("held-positive","held-release:source"),("early-no-notify","peer-navigate:early-no-notify-peer"),("early-no-notify","peer-set:early-no-notify-peer"),("early-no-notify","held-release:source"),("early-no-notify","peer-set:early-no-notify-peer")]
for gate in ("source","font"):
 for kind,first in (("B-A","set"),("clear-A","clear"),("remove-A","remove")):
  label="early-"+gate+"-"+kind;peerlabel=label+"-peer";expected.extend([(label,"peer-navigate:"+peerlabel),(label,"peer-"+first+":"+peerlabel),(label,"peer-set:"+peerlabel),(label,"held-release:"+gate)])
for gate in ("source","font","lock","file"):expected.extend([("pagehide-"+gate,"peer-navigate:departure-peer-"+gate),("pagehide-"+gate,"native-pagehide:"+gate)])
for v in load("native-wheel-control.json"):
 for r in (v["before"]["phase"],v["after"]["phase"]):verify_action_binding(r["document"],r["observedMonotonicNs"])
 if v["reset"]:
  for r in (v["reset"]["before"],v["reset"]["after"]):verify_action_binding(r["document"],r["observedMonotonicNs"])
for n in ("native-unheld-mouse.json","native-unheld-pen.json","native-touch-motion.json","touch-multipointer.json","touch-cancel.json"):
 v=load(n)
 for r in ([v["initialPhase"]] if n.startswith("native-unheld") else [])+v["phases"]:verify_action_binding(r["document"],r["observedMonotonicNs"])
 if n.startswith("native-unheld"):
  for r in [v["preparationBefore"]]+[a["after"] for a in v["driverReceipts"]]:verify_action_binding(r["document"],r["observedMonotonicNs"])
for c0 in load("consent-cases.json"):
 for k in ("before","afterChooser","openPhase","afterDriver","after"):
  if c0[k] is not None:verify_action_binding(c0[k]["document"],c0[k]["observedMonotonicNs"])
for v in load("theme-proof.json")[:2]:
 assert verify_action_binding(v["documentBefore"],v["issueNs"])==verify_action_binding(v["documentAfter"],v["observedNs"])
 p=v["preposition"];assert verify_action_binding(p["documentBefore"],p["issueNs"])==verify_action_binding(p["documentAfter"],p["observedNs"])==verify_action_binding(v["documentBefore"],v["issueNs"])
for v in load("pointers.json")+load("motions.json")+[load("native-front-occlusion.json")["plan"],load("native-front-occlusion.json")["approach"]]:
 assert verify_action_binding(v["documentBefore"],v["driverIssueNs"])==verify_action_binding(v["documentAfter"],v["driverObservedNs"])
for v in load("charts.json"):
 assert all(type(v[k]) is int and v[k]>=0 for k in ("beforeHostMonotonicNs","afterHostMonotonicNs")) and v["beforeHostMonotonicNs"]<=v["afterHostMonotonicNs"]
 verify_action_binding(v["documentBefore"],v["beforeHostMonotonicNs"]);verify_action_binding(v["documentAfter"],v["afterHostMonotonicNs"])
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
# Cross-bind the new native control receipts to actual named PW+CDP source document,
# after complete independent global navigation/transport reconstruction.
for q in wheel:
 assert exact_host_ns(q) and q["issueMonotonicNs"]<=q["driverReturnedMonotonicNs"]<=q["observedMonotonicNs"]
 assert verify_action_binding(q["before"]["document"],q["issueMonotonicNs"])==verify_action_binding(q["after"]["document"],q["observedMonotonicNs"])
for q in [load("native-unheld-mouse.json"),load("native-unheld-pen.json"),touch]:
 assert exact_host_ns(q) and q["issueMonotonicNs"]<=q["observedMonotonicNs"] and verify_action_binding(q["documentBefore"],q["issueMonotonicNs"])==verify_action_binding(q["documentAfter"],q["observedMonotonicNs"])

for q in load("replacements.json"):
 a,b=q["immediate"],q["nextRAF"]
 assert independent_static_original(q["before"],a["scene"],False) and independent_static_original(a["scene"],b["scene"]) and independently_visible_svg(a["scene"],True) and independently_visible_svg(b["scene"],True)
def independent_native_cancel_bound(q):
 try:
  assert q["complete"]is True and q["stage"]=="complete" and q["error"] is None and not any(k in q for k in ("failedStage","failureObservation","failureObservationError","cleanupError"))
  assert q["scope"]=="pinned Chrome renderer-native chooser cancel; OS modal suppressed, not physical" and q["dialog"]is False
  version=q["version"];assert version["playwrightBrowser"]=="158.0.8127.88" and version["runner"]=="Google Chrome 158.0.8127.88" and version["cdp"]["product"]=="Chrome/158.0.8127.88"
  a,b=q["before"],q["after"];doc=q["documentBefore"];assert doc==q["documentAfter"] and all(a[k]==b[k] for k in ("raw","writes","attempts","scene"))
  int0=lambda x:type(x)is int and x>=0
  num=lambda x:type(x)in (int,float) and math.isfinite(x) and x>=0
  assert type(a["raw"])is str and a["authority"]==b["authority"]=="Exclusive writer lease" and all(int0(a[k]) and int0(b[k]) and a[k]<=b[k] for k in ("reads","writes","attempts","draws"))
  lease=a["nativeLease"];assert lease==b["nativeLease"] and len(lease["held"])==1 and lease["pending"]==[]
  owner=lease["held"][0];assert owner["name"]=="bts.instrument.11-10.current.v1" and owner["mode"]=="exclusive" and type(owner["clientId"])is str and owner["clientId"]
  assert a["held"]==b["held"]==[dict(name=owner["name"],mode="exclusive")] and a["scene"]["reviewVisible"]is a["scene"]["canvasVisible"]is True
  scene=a["scene"];names=("proposed_fixture_anchor","nominal_baseplate","fixed_upper_bridge_shroud","sealed_central_cover","detached_display_glass","circuit_card_display_anchor","detached_card_select_badge")
  body=dict(root=scene["sourceUUID"],history=scene["historyUUID"],groups={k:scene["original"][n]["uuid"] for k,n in zip(("fixture","base","bridge","cover","screen","anchor","badge"),names)},paper=scene["paper"]["uuid"])
  ids=[body["root"],body["history"],*body["groups"].values(),body["paper"]];assert len(set(ids))==10 and all(type(x)is str and x for x in ids)
  for row in (q["bodyBefore"],q["bodyAfter"]):
   assert set(row)=={"root","history","groups","paper"} and row["root"]==scene["sourceUUID"] and row["history"]==scene["historyUUID"] and row["paper"]==scene["paper"]["uuid"] and row["groups"]==body["groups"]
  key=doc["documentKey"];url=key[3];anchor=doc["cdpAnchor"];assert len(key)==4 and doc["actualPW"]["sameActualPage"]is doc["actualPW"]["attached"]is True and anchor["main"]is True and anchor["url"]==url
  assert all(type(anchor[k])is str and anchor[k] for k in ("frameId","loaderId")) and type(key[0])is str and key[0]
  h=q["host"];e,d=q["enable"],q["disable"]
  for x,bit in ((e,True),(d,False)):
   assert x["method"]=="Page.setInterceptFileChooserDialog" and set(x["params"])=={"enabled","cancel"} and x["params"]["enabled"]is x["params"]["cancel"]is bit and x["response"]=={} and "error"not in x
  host=[doc["receiptCompletedMonotonicNs"],h["preparedNs"],e["issueNs"],e["returnedNs"],h["clickIssueNs"],h["clickReturnNs"],h["observedNs"],h["afterObservedNs"],d["issueNs"],d["returnedNs"]]
  assert all(int0(x)for x in host)and host==sorted(host)
  def backend(w):
   root=w["root"]["root"];n=w["node"]["node"];live=w["live"]["node"];query=w["query"]["nodeId"];r=w["runtime"];obj=r["result"]
   assert w["frameTree"]==doc["frameTree"] and root["nodeType"]==9 and type(root["nodeType"])is int and root["nodeName"]=="#document" and root["documentURL"]==url and int0(root["nodeId"]) and root["nodeId"]>0
   assert int0(query)and query>0 and n["nodeId"]==query and type(n["nodeId"])is int and w["released"]=={} and "exceptionDetails"not in r
   assert obj["type"]=="object" and obj["subtype"]=="node" and obj["className"]=="HTMLInputElement" and type(obj["objectId"])is str and obj["objectId"]
   for node in (n,live):
    assert type(node["nodeType"])is int and node["nodeType"]==1 and node["nodeName"]=="INPUT" and node["localName"]=="input" and type(node["backendNodeId"])is int and node["backendNodeId"]>0
    attrs=node["attributes"];assert type(attrs)is list and len(attrs)%2==0 and all(type(v)is str for v in attrs) and len(set(attrs[::2]))==len(attrs)//2
    at=dict(zip(attrs[::2],attrs[1::2]));assert at["id"]=="session-file" and at["type"]=="file"
   assert n["backendNodeId"]==live["backendNodeId"] and n["attributes"]==live["attributes"]
   assert w["commands"]==[dict(method="DOM.getDocument",params={"depth":0,"pierce":False}),dict(method="DOM.querySelector",params={"nodeId":root["nodeId"],"selector":"#session-file"}),dict(method="DOM.describeNode",params={"nodeId":query}),dict(method="Runtime.evaluate",params={"expression":"document.getElementById('session-file')","returnByValue":False}),dict(method="DOM.describeNode",params={"objectId":obj["objectId"]}),dict(method="Runtime.releaseObject",params={"objectId":obj["objectId"]}),dict(method="Page.getFrameTree",params={})]
   assert type(w["commands"][0]["params"]["depth"])is int and w["commands"][0]["params"]["pierce"]is False and w["commands"][3]["params"]["returnByValue"]is False
   return n["backendNodeId"]
  bid=backend(q["nodeBefore"]);assert bid==backend(q["nodeAfter"])
  opened=q["opened"];assert type(opened)is list and len(opened)==1;op=opened[0];v=op["params"]
  assert op["page"]==key[0] and op["method"]=="Page.fileChooserOpened" and set(v)=={"frameId","backendNodeId","mode"} and v["frameId"]==anchor["frameId"] and type(v["backendNodeId"])is int and v["backendNodeId"]==bid and v["mode"]=="selectSingle" and int0(op["observedNs"]) and h["clickIssueNs"]<=op["observedNs"]<=h["afterObservedNs"]
  ini=q["initial"];p=q["probe"];assert ini["rows"]==ini["clicks"]==[] and ini["injected"]is False and p["injected"]is True
  rows=p["rows"];clicks=p["clicks"];assert type(rows)is type(clicks)is list and len(rows)==4 and len(clicks)==2 and q["events"]==[rows[0],rows[2]]
  first=ini["state"];final=p["state"];origin=first["timeOrigin"];assert num(origin)
  f0=first["frame"];framekeys=("sceneUUID","cameraUUID","sourceUUID","camera","backing","viewport")
  def snapshot(s,empty):
   assert all(s[k]==a[k] for k in ("raw","writes","attempts","authority")) and all(int0(s[k]) for k in ("writes","attempts","reads")) and a["reads"]<=s["reads"]<=b["reads"]
   assert s["sameInput"]is s["inputConnected"]is s["inputDocument"]is True and s["inputType"]=="file" and s["dialog"]is False and s["documentURL"]==url and s["timeOrigin"]==origin and num(s["at"])
   assert type(s["value"])is str and type(s["files"])is list
   if empty:assert s["value"]=="" and s["files"]==[]
   f=s["frame"];assert f["topDocument"]is f["rendererUUIDOwner"]is True and f["documentURL"]==url and f["timeOrigin"]==origin and num(f["observedTime"]) and s["at"]<=f["observedTime"] and int0(f["sequence"]) and a["draws"]<=f["sequence"]<=b["draws"] and all(f[k]==f0[k] for k in framekeys) and all(f[k]==scene[k] for k in ("sceneUUID","cameraUUID","sourceUUID"))
   vec=lambda x,n:type(x)is list and len(x)==n and all(type(t)in(int,float)and math.isfinite(t)for t in x)
   c=f["camera"];assert type(c)is list and len(c)==4 and vec(c[0],3) and vec(c[1],4) and num(c[2])and c[2]>0 and vec(c[3],16) and vec(f["rect"],4)and f["rect"][2:]==f0["rect"][2:] and all(v>0 for v in f["rect"][2:]) and all(type(x)is list and len(x)==2 and all(type(t)is int and t>0 for t in x)for x in (f["backing"],f["viewport"]))
  snapshots=[first,*clicks,*rows,final]
  for i,s in enumerate(snapshots):snapshot(s,i>=2)
  assert all(x["at"]<=y["at"] and x["reads"]<=y["reads"] and x["frame"]["sequence"]<=y["frame"]["sequence"] for x,y in zip(snapshots,snapshots[1:]))
  for i,c in enumerate(clicks):
   assert c["type"]=="click" and c["trusted"]is(i==0) and c["target"]is c["currentOwner"]is c["userActivation"]is True and c["node"]==("BUTTON" if i==0 else "INPUT") and c["id"]==("import-btn" if i==0 else "session-file") and type(c["phase"])is int and c["phase"]==2 and num(c["time"]) and c["time"]<=c["at"]
  for i,r in enumerate(rows):
   assert r["type"]=="cancel" and r["trusted"]is(i>=2) and r["stage"]==("capture" if i%2==0 else "after") and type(r["serial"])is int and r["serial"]==1+i//2 and r["sameEvent"]is r["owner"]is r["currentOwner"]is True and r["node"]=="INPUT" and type(r["phase"])is int and r["phase"]==2 and num(r["time"]) and r["time"]<=r["at"]
  for cap,post in zip(rows[::2],rows[1::2]):assert cap["serial"]==post["serial"] and cap["trusted"]is post["trusted"] and cap["time"]==post["time"] and cap["at"]<=post["at"]
  assert clicks[0]["time"]<=clicks[1]["time"]<=rows[0]["time"]<=rows[2]["time"]
  return True
 except (KeyError,TypeError,IndexError,AssertionError,ValueError):return False

def independent_cancel_followup_bound(q,cases):
 try:
  assert independent_native_cancel_bound(q) and [c["name"]for c in cases]==["duplicate","cancel","escape","synthetic"]
  last=q["disable"]["returnedNs"];doc=q["documentAfter"];state=q["after"];origin=q["probe"]["state"]["timeOrigin"]
  bytepins={"duplicate":("fixture-nominal.json",883,"fb88c2cb1c3f4fdbe43b5d2fa59f50f341d278ee0f1c741c9bf2d87dc715dda0"),"cancel":("fixture-shifted.json",956,"b8c88c45f61bd3bad051a306c8267100e2f41a79e413f466e5b1fc30f50a313c"),"escape":("fixture-swapped.json",948,"f6c600f9d45abb50bd2dbff3d6ce673a3948388a5a1a58da1bdf82d10d362a25")}
  for c in cases[:3]:
   assert c["complete"]is True;v=c["before"];f=c["file"];name,n,sha0=bytepins[c["name"]]
   assert q["disable"]["returnedNs"]<=last<=v["observedMonotonicNs"]<=c["chooserPreparedMonotonicNs"]<=c["chooserReturnedMonotonicNs"]<=c["afterChooser"]["observedMonotonicNs"]
   assert all(type(x)is int for x in (v["observedMonotonicNs"],c["chooserPreparedMonotonicNs"],c["chooserReturnedMonotonicNs"],c["afterChooser"]["observedMonotonicNs"]))
   assert v["document"]==c["afterChooser"]["document"]==doc and all(v["evidence"][k]==state[k] for k in ("raw","writes","attempts","nativeLease")) and v["dom"]["sourceUUID"]==state["scene"]["sourceUUID"] and v["dom"]["timeOrigin"]==origin
   assert f["name"]==name and f["bytes"]==n and type(f["bytes"])is int and f["fileSHA"]==sha0 and f["synthetic"]is False and f["kind"]=="json" and type(f["uniquePath"])is str and f["uniquePath"].startswith("native-chooser/") and f["uniquePath"].endswith("-"+name)
   rows=f["events"];assert [e["type"]for e in rows]==["input","change"] and all(e["trusted"]is e["currentDocument"]is True and e["target"]=="session-file" and e["targetNode"]=="INPUT" and e["documentURL"]==doc["documentKey"][3] and e["timeOrigin"]==origin and e["writes"]==state["writes"] and len(e["files"])==1 and e["files"][0]["sha256"]==sha0 and e["files"][0]["size"]==n for e in rows)
   assert rows[0]["nativeTime"]<=rows[1]["nativeTime"] and q["probe"]["state"]["at"]<=rows[0]["observedTime"]<=rows[1]["observedTime"]
   last=c["afterChooser"]["observedMonotonicNs"]
  assert len({c["file"]["uniquePath"]for c in cases[:3]})==3
  return True
 except (KeyError,TypeError,IndexError,AssertionError,ValueError):return False

cancel=load("native-file-cancel.json")
assert (o.parent/"chrome-version.txt").read_text().strip()==cancel["version"]["runner"]
assert independent_native_cancel_bound(cancel) and independent_writer_bracket(cancel["before"],cancel["after"]) and independent_static_original(cancel["before"]["scene"],cancel["after"]["scene"])
assert verify_action_binding(cancel["documentBefore"],cancel["enable"]["issueNs"])==verify_action_binding(cancel["documentAfter"],cancel["host"]["afterObservedNs"])
assert independent_cancel_followup_bound(cancel,consent_cases)
def independent_chord_driver_host(q,phases):
 try:
  expected=[p["name"] for p in phases]
  if type(q["drivers"]) is not list or len(q["drivers"])!=len(expected)-1:return False
  for i,d in enumerate(q["drivers"]):
   before,after=phases[i:i+2]
   if d["before"]!=expected[i] or d["name"]!=expected[i+1] or type(d["description"]) is not str or not d["description"]:return False
   h=[before["observedMonotonicNs"],d["issueMonotonicNs"],d["returnedMonotonicNs"],d["observedMonotonicNs"],after["observedMonotonicNs"]]
   if any(type(v) is not int or v<0 for v in h) or h!=sorted(h) or h[-2]!=h[-1]:return False
  return True
 except (KeyError,TypeError,IndexError):return False
def coherent_pinch_sample_bound(sample,phase):
 # The raw q/f/document/event operands were synchronously retained before
 # any compound validation. This is not a second observation of them.
 try:
  if type(sample) is not dict or set(sample)!={"name","issueMonotonicNs","capturedMonotonicNs","documentObservedMonotonicNs","raw","document"} or sample["name"]!=phase["name"] or sample["name"] not in ("returned-immediate","returned"):return False
  raw=sample["raw"];doc=sample["document"];q=raw["evidence"];f=raw["frame"];nd=raw["nativeDocument"];pw=doc["actualPW"];anchor=doc["cdpAnchor"]
  if type(raw) is not dict or set(raw)!={"evidence","frame","native","nativeDocument","localObservedTime"} or type(raw["native"]) is not list or not native_frame_valid(f):return False
  if type(q["draws"]) is not int or q["draws"]!=f["sequence"] or not all(type(q["scene"][k]) is str and bool(q["scene"][k]) and q["scene"][k]==f[k] for k in ("sceneUUID","cameraUUID","sourceUUID")):return False
  if type(nd) is not dict or set(nd)!={"documentURL","timeOrigin","topDocument","rendererUUIDOwner"} or type(nd["documentURL"]) is not str or type(nd["timeOrigin"]) not in (int,float) or not math.isfinite(nd["timeOrigin"]) or nd["timeOrigin"]<0 or nd["topDocument"] is not True or nd["rendererUUIDOwner"] is not True:return False
  if nd["documentURL"]!=f["documentURL"] or nd["timeOrigin"]!=f["timeOrigin"] or f["topDocument"] is not True or f["rendererUUIDOwner"] is not True:return False
  if nd["documentURL"]!=doc["documentKey"][3] or nd["documentURL"]!=anchor["url"] or anchor["main"] is not True or pw["key"]!=doc["documentKey"] or pw["frameURL"]!=nd["documentURL"] or pw["main"] is not True or pw["sameActualPage"] is not True or pw["attached"] is not True:return False
  # JSON equality preserves native boolean-vs-number and all nested operands.
  for k in ("evidence","frame","native","localObservedTime"):
   if json.dumps(raw[k],sort_keys=True)!=json.dumps(phase[k],sort_keys=True):return False
  if json.dumps(doc,sort_keys=True)!=json.dumps(phase["document"],sort_keys=True):return False
  if type(raw["localObservedTime"]) not in (int,float) or not math.isfinite(raw["localObservedTime"]) or not f["observedTime"]<=raw["localObservedTime"]:return False
  h=[doc["cdpCompletedMonotonicNs"],doc["receiptCompletedMonotonicNs"],sample["issueMonotonicNs"],sample["capturedMonotonicNs"],sample["documentObservedMonotonicNs"],phase["observedMonotonicNs"]]
  return all(type(v) is int and v>=0 for v in h) and h==sorted(h) and h[-2]==h[-1]
 except (KeyError,TypeError,IndexError,ValueError,AssertionError):return False

def pinch_return_bound(q):
 # The return driver and its immediate passive sample are not the completion
 # boundary. Require the observed, already-recorded native return move and
 # a subsequent admitted renderer frame before either native touch release.
 try:
  if q["kind"]!="pinch":return False
  ph=q["phases"];z,c,r=ph[0],ph[3],ph[4];w=q["returnWait"];i=w["immediate"];ready=w["ready"];f=ready["frame"];d=q["drivers"][3];roster=q["roster"]
  if d["name"]!="returned" or i["name"]!="returned-immediate" or r["name"]!="returned" or not pointer_phase_prefix([*ph[:4],i,r],roster):return False
  h=[c["observedMonotonicNs"],d["issueMonotonicNs"],d["returnedMonotonicNs"],i["observedMonotonicNs"],w["issueMonotonicNs"],w["observedMonotonicNs"],r["observedMonotonicNs"]]
  if any(type(v) is not int or v<0 for v in h) or h!=sorted(h):return False
  samples=w["samples"]
  if type(samples) is not dict or set(samples)!={"returned-immediate","returned"}:return False
  si,sr=samples["returned-immediate"],samples["returned"]
  if not coherent_pinch_sample_bound(si,i) or not coherent_pinch_sample_bound(sr,r):return False
  if not d["returnedMonotonicNs"]<=si["issueMonotonicNs"]<=i["observedMonotonicNs"]<=w["issueMonotonicNs"]<=w["observedMonotonicNs"]<=sr["issueMonotonicNs"]<=r["observedMonotonicNs"]:return False
  if len(ph)>5 and (d["observedMonotonicNs"]!=h[-1] or type(q["drivers"][4]["issueMonotonicNs"]) is not int or h[-1]>q["drivers"][4]["issueMonotonicNs"]):return False
  # The primary stays on the original badge. The only newly observed return
  # move is the same secondary native touch to its declared original point.
  downs=[v for v in c["native"] if v["kind"]=="pointerdown" and v["primary"] is False];moves=r["native"][len(c["native"]):]
  if len(downs)!=1 or len(moves)!=1:return False
  down,e=downs[0],moves[0];x,y=map(round,q["projection"]["point"])
  if e["kind"]!="pointermove" or e["primary"] is not False or e["pointerType"]!="touch" or type(e["pointerId"]) is not int or e["pointerId"]!=down["pointerId"] or e["x"]!=x+60 or e["y"]!=y or down["x"]!=x+60 or down["y"]!=y or type(e["button"]) is not int or e["button"]!=-1 or type(e["buttons"]) is not int or e["buttons"]!=1 or not native_phase_event(e,c,r,roster):return False
  if e["ray"]["hit"]["sourceNode"]!="detached_card_pedestal" or e["ray"]["hit"]["action"] is not None or e["ray"]["hit"]["uuid"]!=down["ray"]["hit"]["uuid"] or json.dumps(ready["event"],sort_keys=True)!=json.dumps(e,sort_keys=True):return False
  # Actual ready value was returned by a passive predicate observing existing
  # qaPointer and admitted renderer refs; no input or source getter/draw.
  if not native_frame_valid(f) or not all(f[k]==c["frame"][k]==r["frame"][k] for k in ("sceneUUID","cameraUUID","sourceUUID","documentURL","timeOrigin","rect","backing","viewport")):return False
  if not c["frame"]["sequence"]<f["sequence"]<=r["frame"]["sequence"] or not e["frame"]["sequence"]<f["sequence"] or not i["frame"]["sequence"]<=f["sequence"]:return False
  if not c["frame"]["camera"][2:]!=z["frame"]["camera"][2:]==f["camera"][2:]==r["frame"]["camera"][2:]:return False
  # Identical admitted sequence means identical full camera, not just zoom/projection.
  if f["sequence"]==r["frame"]["sequence"] and f["camera"]!=r["frame"]["camera"]:return False
  t=[i["localObservedTime"],f["observedTime"],ready["localObservedTime"],r["frame"]["observedTime"],r["localObservedTime"]]
  if any(type(v) not in (int,float) or not math.isfinite(v) or v<0 for v in t) or t!=sorted(t):return False
  return c["localObservedTime"]<=e["observedTime"]<=e["frame"]["observedTime"]<=f["observedTime"] and e["frame"]["observedTime"]<=r["frame"]["observedTime"]
 except (KeyError,TypeError,IndexError,ValueError,AssertionError):return False
for kind in ("chord","pinch"):
 q=load("native-"+kind+"-ABA.json");ph=q["phases"];a,b=ph[0],ph[-1];r=q["roster"];exact_source_roster(r)
 assert q["complete"] is True and q["kind"]==kind and q["plannedPhaseNames"]==([ "before","down","chord","restored","terminal"] if kind=="chord" else ["before","primary","compatible","pinch","returned","terminal"]) and [v["name"] for v in ph]==q["plannedPhaseNames"] and pointer_phase_prefix(ph,r)
 for v in ph:
  verify_action_binding(v["document"],v["observedMonotonicNs"]);assert independent_static_original(a["evidence"]["scene"],v["evidence"]["scene"]) and all(v["evidence"][k]==a["evidence"][k] for k in ("raw","writes","attempts"))
 assert independent_chord_driver_host(q,ph)
 actual=b["native"];d=next(v for v in actual if v["kind"]=="pointerdown" and v["primary"] is True);u=next(v for v in actual if v["kind"]=="pointerup" and v["primary"] is True)
 assert type(d["pointerId"]) is int and d["pointerId"]==u["pointerId"] and d["ray"]["hit"]["uuid"]==u["ray"]["hit"]["uuid"]==q["projection"]["nodeUUID"] and d["ray"]["hit"]["action"]==u["ray"]["hit"]["action"]==dict(type="cycle",p=None)
 for v in (d,u):verify_native_ray(v["ray"],[v["x"],v["y"]],"detached_card_select_badge",False,False,r)
 for v in actual:
  if v["kind"] in ("pointerdown","pointermove"):
   assert v["ray"]["hit"] is not None;verify_native_ray(v["ray"],[v["x"],v["y"]],v["ray"]["hit"]["sourceNode"],False,False,r)
 if kind=="chord":
  assert all(v["pointerType"]=="mouse" and v["pointerId"]==d["pointerId"] for v in actual);moves=[v for v in actual if v["kind"]=="pointermove"];assert any(v["buttons"]==3 for v in moves) and any(v["buttons"]==1 for v in moves) and next(i for i,v in enumerate(moves) if v["buttons"]==3)<max(i for i,v in enumerate(moves) if v["buttons"]==1)
 else:
  assert all(v["pointerType"]=="touch" for v in actual);downs=[v for v in actual if v["kind"]=="pointerdown"];ups=[v for v in actual if v["kind"]=="pointerup"];assert len(downs)==len(ups)==2 and {v["pointerId"] for v in downs}=={v["pointerId"] for v in ups} and len({v["pointerId"] for v in downs})==2 and {v["primary"] for v in downs}=={True,False}
  assert ph[3]["frame"]["camera"][2:]!=ph[0]["frame"]["camera"][2:]==ph[4]["frame"]["camera"][2:] and ph[3]["frame"]["sequence"]<ph[4]["frame"]["sequence"]
  assert pinch_return_bound(q)
  immediate=q["returnWait"]["immediate"];assert independent_static_original(a["evidence"]["scene"],immediate["evidence"]["scene"]);verify_action_binding(immediate["document"],immediate["observedMonotonicNs"])
charts=load("charts.json");assert [q["name"] for q in charts]==["gap-dark","gap-light","continuous-dark","continuous-light","narrow-dark","narrow-light","narrow320-dark","narrow320-light"]
assert sorted(v.name for v in o.glob("*-measured-scroll.json"))==sorted(q["measuredScroll"] for q in charts if q["measuredScroll"] is not None)
for q in charts:
 assert chart_current_frames(q) and exact_svg_mapping(q["captureBefore"]) and exact_svg_mapping(q["captureAfter"]) and exact_visibility_plan(q) and (q["measuredScroll"] is None or q["measuredScroll"]==q["name"]+"-measured-scroll.json" and measured_scroll_bound(load(q["measuredScroll"]),q))
 a,b=q["before"],q["after"];first,second=q["captureBefore"],q["captureAfter"];edges=chart_clip(first,second);assert edges==q["absoluteClipEdges"] and edges and a==b and independent_writer_bracket(a,b) and q["documentBefore"]==q["documentAfter"] and q["rawBefore"]==q["rawAfter"]==a["raw"]
 assert first["view"]==[0,0,660,436] and first["theme"]==q["name"].rsplit("-",1)[-1] and len(first["matrix"])==6 and first["matrix"][0]==first["matrix"][3]>0 and first["matrix"][1]==first["matrix"][2]==0
 mode=json.loads(a["raw"])["state"]["mode"];assert independently_visible_svg(a["scene"],True) and first["aria"]=="Detached ideal paper circuit, normalized reference only, "+("open series gap" if mode=="gap" else "continuous series")
 expected=[("DETACHED IDEAL PAPER CARD",330,43,"32","middle"),("OPEN GAP" if mode=="gap" else "CONTINUOUS SERIES",330,87,"32","middle"),("R1",200,205,"26","middle"),("R2",460,205,"26","middle"),("3.3 kΩ",200,151,"31","middle"),("6.8 kΩ",460,151,"31","middle"),("1 V",160,285,"30","start"),("normalized paper reference",160,316,"28","start"),("NO FIXTURE CONNECTION",330,397,"29","middle")]
 assert [(x["text"],x["x"],x["y"],x["fontAttribute"],x["anchorAttribute"]) for x in first["text"]]==expected and len(first["elements"])==(20 if mode=="gap" else 18)
 assert exact_paper_elements(mode,first["theme"],first["elements"],first["text"])
 # Reconstruct exact original paper path topology, independent from native summary.
 paths=[v["attributes"]["points"] for v in first["elements"] if v["tag"]=="polyline"];assert paths[:4]==["107,267 107,195 146,195","254,195 282,195","378,195 406,195","514,195 553,195 553,339 107,339 107,319"] and paths[4:]==(["282,195 304,195","356,195 378,195","304,195 352,169"] if mode=="gap" else ["282,195 378,195"])
 ink=q["inkText"];assert len(ink)==len(first["text"])==9
 im=Image.open(file(q["png"]["name"]+".png"));assert im.format=="PNG" and im.size==(edges[2]-edges[0],edges[3]-edges[1]) and sha(content(q["png"]["name"]+".png"))==q["png"]["sha256"];im=im.convert("RGB");sx,sy=first["scroll"]
 shapes=paper_shape_pixels(mode,first["theme"],first,im,edges);assert shapes==q["shapePixels"] and all(z["passColor"] is True for z in shapes)
 for base,actual in zip(first["text"],ink):
  assert all(actual[k]==v for k,v in base.items()) and base["font"]==base["fontAttribute"]+"px" and base["family"]=='"BTS Century", Georgia, serif' and base["anchor"]==base["anchorAttribute"];x,y,w,h=base["screen"];box=[math.floor(x+sx-edges[0]),math.floor(y+sy-edges[1]),math.ceil(x+w+sx-edges[0]),math.ceil(y+h+sy-edges[1])]
  u,v,ww,hh=base["local"];a0,_,_,d0,tx,ty=first["matrix"];local_box=[math.floor(a0*u+tx+sx-edges[0]),math.floor(d0*v+ty+sy-edges[1]),math.ceil(a0*(u+ww)+tx+sx-edges[0]),math.ceil(d0*(v+hh)+ty+sy-edges[1])]
  assert box==local_box==actual["inkBox"] and 0<=box[0]<box[2]<=im.width and 0<=box[1]<box[3]<=im.height
  rgb=[int(x) for x in __import__("re").findall(r"\d+",base["fill"])[:3]];crop=im.crop(box);hits=[(i,j) for j in range(crop.height) for i in range(crop.width) if max(abs(x-y) for x,y in zip(crop.getpixel((i,j)),rgb))<=30]
  height=max(j for i,j in hits)-min(j for i,j in hits)+1;assert len(hits)==actual["inkCount"] and height==actual["inkHeight"]>=7
 for i,v in enumerate(ink):
  x,y,w,h=v["screen"]
  for k in ink[i+1:]:
   xx,yy,ww,hh=k["screen"];assert min(x+w,xx+ww)<=max(x,xx) or min(y+h,yy+hh)<=max(y,yy)
 assert q["visualFailures"]==[]
guard=load("native-pointer-guard.json");idle=guard["idle"];active=guard["active"];assert guard["complete"] and idle["before"]==idle["after"] and active["before"]==active["after"] and not idle["before"]["hasCapture"] and active["before"]["hasCapture"] and guard["leaseBefore"]==guard["leaseAfter"] and guard["errorsBefore"]==guard["errorsAfter"]
assert [q["type"] for q in idle["rows"]]==["pointerdown","pointermove","pointerup","pointercancel"] and all(q["trusted"] is False and q["id"]==123 and q["target"]=="instrument" and q["current"]=="document" for q in idle["rows"]) and idle["bubble"]==idle["unrelated"]==[]
assert [v["type"] for v in active["rows"]]==["pointerdown","pointermove","pointerup","pointercancel","pointermove","pointerup"] and [v["target"] for v in active["rows"]]==["instrument"]*4+["document"]*2 and all(v["trusted"] is False and v["id"]==active["nativeDown"]["pointerId"] for v in active["rows"]) and active["unrelated"]==active["rows"][-2:] and not active["bubble"]
print(json.dumps(dict(independentActualEvidence=True,nativeHTTP=len(expected_http),nativeBlobModules=len(modules),nativeAutomaticIcons=len(icons),actualCanonicalRows=len(raws),actualNativeDocuments=len(docmap),actualHostPreactions=len(actions),originalHistoricalMatrices=10,metricPairs=20,nativeSourcePointers=7,qualifiedMeasurement=False,physicalOperation=False)))
