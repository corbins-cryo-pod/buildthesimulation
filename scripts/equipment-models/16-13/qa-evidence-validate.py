#!/usr/bin/env python3
"""Independent actual current-run union; raw, motion, geometry, source and worker receipts."""
import argparse,copy,hashlib,json,pathlib,re,shutil,math,struct
from PIL import Image
CASES=("normal-source","normal-pulse","broad","macros","dark","narrow","authority-valid","authority-corrupt","authority-raw-consent","authority-gl","integrity")
REF="refs/heads/equipment/qa-16-13-current-v5-independent-icon-lineage";BASE="dc9ab8b509a8d1e2cf091f4706b20c2c059c3fdc";PRODUCT="c4d94cdf5397c1046036d9fc6e96c1cb53cbeed2";CANON="21d16d0b88d5b0a3e6c26fb11ec2c31be363ab28b12f496971db8a118530cf4d";EDGE="8fa0460b25ad6e9ba02f5e9f9d84bcc5d7ac52d8823ce3eeff47a464abdab204";WAVE="a4742518be0df623bc5efed8c7eacfec48d938e3f498029c20c96a40b0c50184"
PREV="41b5e5f467646e5abde27f5f726837388dbbcafe";OLDQA="6852499980ffe2af50eabf157b2e3fb9abd5aff4";V3TREE="3d3fe0c3a82b5148a669963cb59e6d7d1863d88b"
FAVICON="6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5";GLB="52837de1a5a54762f489111b462994219d827283a03494910a4b9abb11c8c8ed";VERTICES="db00fd1a8187046087402d61e1237c65b9e3ac0222729205337f8cb61d8ac0d8"
FAMILIES=("BNC","SMA","USB","FFC");FIELDS=("leaseHeld","unknownSaved","corrupt","canRepair","busy");BAD=[65,0,55296,66,56320,13,10]
BROAD={"whole":.43,"front":.37,"rear":.37,"side":.38,"top":.40};MACRO={"source":.096,"receiver":.081,"jacks":.207,"path":.19};EXTRA={"witnesses":.14,"sma":.070,"usb":.070,"ffc":.066,"history":.30}
def need(x,m):
 if not x:raise AssertionError(m)
def load(p):return json.loads(p.read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def hs(x):return hashlib.sha256(x.encode()).hexdigest()
def kv(p):return dict(x.split("=",1) for x in p.read_text().splitlines() if "=" in x)
def rowmap(rows,key):
 out={}
 for x in rows:
  k=key(x);need(k not in out,"duplicate "+str(k));out[k]=x
 return out
def same(a,b):need(a["raw"]==b["raw"] and a["snapshot"]==b["snapshot"],"exact raw changed")
def journal(a):return a["snapshot"]["journal"]
def events(a,b,*types):
 j=journal(a);k=journal(b);need(k[:-len(types)]==j and [x["type"] for x in k[-len(types):]]==list(types) and [x["seq"] for x in k[-len(types):]]==list(range(len(j)+1,len(k)+1)) and json.loads(b["raw"])==b["snapshot"],"exact durable event "+str(types))
def runtime(f):
 p=f/"canonical-node22.json";q=f/"canonical-node24.json";need(p.read_bytes()==q.read_bytes() and len(p.read_bytes())==14477 and sha(p)==CANON,"dual 8 canonical exact")
 rows=rowmap(load(p)["rows"],lambda x:x["id"]);need(set(rows)=={"default","bend12","repeat","parked","held","recovered","wrong-pair","witness-match"},"exact 8 canonical records")
 for k,x in rows.items():
  need(hs(x["raw"])==x["rawSHA"] and '"samples"' not in x["raw"] and '"pinMap"' not in x["raw"] and json.loads(x["raw"])["deviceId"]=="16-13","durable source only")
  if k in ("default","bend12","repeat"):
   need(x["simulatedScopeHandoff"] and x["authority"] is False and x["measured"] is False and x["scope"]["contactId"]=="PANEL-BNC-IN-01" and x["scope"]["clipCount"]==0 and x["scope"]["inputKind"]=="simulated" and x["scope"]["revision"]==json.loads(x["raw"])["state"]["revision"]+1 and x["scope"]["triggerSourceTimeS"]==.001171875,"typed old simulated scope")
  else:need(not x["simulatedScopeHandoff"] and x["scope"] is None,"no absent waveform handoff")
 need(rows["default"]["edgeSHA"]==EDGE and rows["default"]["waveSHA"]==rows["bend12"]["waveSHA"]==WAVE and rows["bend12"]["edgeSHA"]!=EDGE and rows["repeat"]["waveSHA"]!=WAVE,"default vs current exact output")
 for n,v in ((22,"22.15.0"),(24,"24.24.0")):
  t=(f/f"node{n}-tests.log").read_text();need(all(re.search(r"(?m)^# "+a+" "+b+"$",t) for a,b in [("tests","53"),("pass","53"),("fail","0")]),"dual tests 53");need(load(f/f"BTS_NODE{n}-versions.json")["node"]==v,"exact runtime version")
 return rows
def image(p,q):
 need(p.is_file() and sha(p)==q["sha256"],"PNG SHA "+p.name)
 with Image.open(p) as i:
  need(i.format=="PNG" and i.width>0 and i.height>0,"native PNG")
  if "width" in q:need((i.width,i.height)==(q["width"],q["height"]),"actual PNG dimensions")
  if "pixelSHA256" in q:need(hashlib.sha256(i.convert("RGBA").tobytes()).hexdigest()==q["pixelSHA256"],"actual pixels")
def unknown(a,repair=False):
 return a["unknown"] and all(a[k] is None for k in ("snapshot","checkpoint","scene","metrics","diagnostic","knownArchive","lastFrame","lastInput")) and not a["writable"] and not a["busy"] and a["canvasVisibility"]=="hidden" and a["outputDisabled"] and a["curveChildren"]==a["routeChildren"]==0 and a["leadState"]=="Unavailable" and a["lease"]==a["corrupt"]==a["canRepair"]==repair and a["exportDisabled"]==a["repairHidden"]==(not repair)
def compare(a,b):
 for k in ("view","zoom","left","right","top","bottom","drawingBuffer"):need(a[k]==b[k],"camera "+k)
 for k in ("position","target","projection","worldInverse"):need(len(a[k])==len(b[k]) and max(abs(x-y) for x,y in zip(a[k],b[k]))<=1e-12,"actual camera "+k)
def expected_metric():
 out={}
 for group,views,modes in [("broad",BROAD,("source","prior","refined")),("macros",MACRO,("source","refined")),("dark",{"whole":.43},("source","prior","refined"))]:
  for v,w in views.items():
   for m in modes:out[group,v,m]=w
 for v,w in EXTRA.items():out["macros",v,"prior" if v=="history" else "refined"]=w
 return out
def metric_union(rows):
 d=rowmap(rows,lambda x:(x["group"],x["view"],x["mode"]));need(set(d)==set(expected_metric()),"exact complete metric group union")
 n=0
 for group,views,modes in [("broad",BROAD,("prior","refined")),("macros",MACRO,("refined",)),("dark",{"whole":.43},("prior","refined"))]:
  for view in views:
   for m in modes:compare(d[group,view,"source"]["scene"],d[group,view,m]["scene"]);n+=1
 return len(d),n
def layout(q,w):
 for x in (q["layoutBefore"],q["layoutAfter"]):
  need(x["canvas"]==dict(left=0,top=0,right=1600,bottom=1200,width=1600,height=1200,docLeft=0,docTop=0,docRight=1600,docBottom=1200),"integral full canvas")
  need(x["client"]==x["backing"]==[1600,1200] and x["css"]==["1600px","1200px"] and x["dpr"]==1 and x["scroll"]==[0,0] and len(x["hits"])==9 and all(z["owned"] for z in x["hits"]) and not any(z["overlap"] for z in x["adjacent"]),"actual canvas ownership")
 s=q["audit"]["scene"];need(q["width"]==1600 and q["height"]==1200 and s["drawingBuffer"]==[1600,1200] and abs(s["right"]-s["left"]-w)<1e-12 and abs(s["top"]-s["bottom"]-.75*w)<1e-12 and s["renderer"]["version"].startswith("WebGL 2"),"actual physical metric with renderer")
def uid(m):return [m[k] for k in ("plugUUID","leadUUID","sourcePlugUUID","sourceJackUUID","sinkJackUUID")]
def witness(w):
 a,b=w["before"],w["terminal"];kind=w["kind"];q=w["observer"];baseline=a["lastFrame"];threshold=baseline["timestamp"] if baseline else -1;n=len(journal(b));need(q["initial"]==a["metrics"] and q["baseline"]==baseline and q["checkpoint"]==a["checkpoint"] and q["sequence"]==len(journal(a)) and q["kind"]==kind,"current observer prearm")
 need(uid(a["metrics"])==uid(b["metrics"]) and a["metrics"]["sourceCableExit"]==b["metrics"]["sourceCableExit"],"same source connector body and lead")
 eligible=[x for x in q["frames"] if x["last"] and x["last"]["kind"]==kind and x["last"]["timestamp"]>threshold and x["sequence"] in ([n-1,n] if kind=="pulse" else [n]) and (x["checkpoint"]["phase"] in ("running","complete") if kind=="pulse" else x["checkpoint"]["linked"]!=a["checkpoint"]["linked"])]
 src=[];seen=False
 for x,y in zip(q["frames"],q["frames"][1:]):
  seen=seen or x in eligible;need(y["timestamp"]>=x["timestamp"] and y["observed"]>=x["observed"],"observer time regression")
  if x["timestamp"]==y["timestamp"]:need(not seen and y not in eligible and not x["busy"] and not y["busy"] and x["checkpoint"]==y["checkpoint"]==a["checkpoint"] and x["last"]==y["last"]==baseline and x["sequence"]==y["sequence"]==len(journal(a)),"only identical idle prearm")
 for x in eligible:
  f=x["last"];need([f[z] for z in ("plugUUID","leadUUID","sourcePlugUUID")]==uid(a["metrics"])[:3],"actual source frame identity")
  if not src or src[-1]["timestamp"]!=f["timestamp"]:src.append(f)
 need(len(src)>=2 and src==w["sourceFrames"] and eligible==w["eligibleFrames"] and src[-1]==b["lastFrame"] and src[-1]["fraction"]==1 and not b["busy"] and any(x["timestamp"]>src[-1]["timestamp"] and x["last"]==src[-1] and not x["busy"] and x["sequence"]==n for x in eligible),"new terminal subsequently observed")
 need(all(y["timestamp"]>x["timestamp"] and y["fraction"]>=x["fraction"] for x,y in zip(src,src[1:])) and all(y["timestamp"]>x["timestamp"] and y["observed"]>x["observed"] for x,y in zip(eligible,eligible[1:])),"strict current real source/observer times")
 if kind=="handling":
  events(a,b,"mate" if b["checkpoint"]["linked"] else "unmate");z=.030 if b["checkpoint"]["linked"] else .048;old=a["metrics"]["plugLocal"][2]
  need(abs(abs(old-z)-.018)<1e-12 and abs(b["metrics"]["plugLocal"][2]-z)<1e-12 and any(f["fraction"]==.5 for f in src),"18mm exact same part interior")
  for f in src:need(abs(f["plugLocal"][2]-(old+(z-old)*f["fraction"]))<1e-12 and abs(f["receiverCableExit"][2]-f["plugLocal"][2]-.029)<1e-12,"same moving lead endpoint")
 else:
  events(a,b,"pulse","complete");need(b["checkpoint"]["phase"]=="complete" and all(f["pulseMarkerWorld"] is not None for f in src) and not b["metrics"]["pulseMarkerVisible"] and b["diagnostic"]["modeledScopeHandoffAllowed"] and not b["diagnostic"]["authoritative"] and not b["diagnostic"]["physicalMeasurement"],"dry source pulse")
 if w["expectDelay"]:need(q["delay"] and q["delay"]["observedAfter"]-q["delay"]["observedBefore"]>=1800 and any(f["timestamp"]==q["delay"]["sourceTimestamp"] and f["fraction"]==q["delay"]["sourceFraction"] for f in src) and max(y["timestamp"]-x["timestamp"] for x,y in zip(src,src[1:]))>=1000 and max(y["timestamp"]-x["timestamp"] for x,y in zip(eligible,eligible[1:]))>=1000,"actual source RAF not wall clock")
def first_gate(w):
 n=w["first"];q=w["evidence"];u=q["observation"];x=u["before"];y=u["afterFirst"];expected={"leaseHeld":False,"unknownSaved":True,"corrupt":False,"canRepair":False,"busy":False}
 need(q["first"]==n and q["alter"]==w["alter"] and x["events"]==y["events"]==0 and x["writes"]==y["writes"]==len(w["final"]["writes"]) and u["appointed"]==expected[n] and u["all"]==expected,"first getter independently guards raw")
 need(y["visibility"]=="hidden" and y["exportDisabled"] and y["repairHidden"] and y["leadState"]=="Unavailable" and all(u[k] is None for k in ("scene","snapshot","diagnostic","metrics","lastFrame")) and unknown(w["after"]),"neutral unknown immediately")
 need(w["alter"]=="denied" and u["actualUnits"]==x["units"] or w["alter"]!="denied" and u["actualUnits"]==u["peerUnits"] and any(e["trusted"] for e in w["final"]["events"]),"peer exact numeric readback before queued actual event")
 if w["alter"]=="cleared":need(u["actualUnits"] is None and any(e["key"] is None and e["trusted"] for e in w["final"]["events"]),"actual clear")
 if w["alter"]=="changed-corrupt":need(u["actualUnits"]==BAD+[33],"numeric raw corrupted")
 if w["active"]:
  need(x["busy"] and x["checkpoint"]["phase"]=="running" and x["lastFrame"]["kind"]=="pulse" and x["writes"]==1,"actual running before first gate")
  native=json.loads("".join(chr(v) for v in x["units"]));need(native["journal"][:-1]==w["before"]["snapshot"]["journal"] and native["journal"][-1]["type"]=="pulse" and len(native["journal"])==x["seq"] and w["final"]["writes"]==[x["units"]],"actual one pulse before peer no later write")
 else:need(x["writes"]==0,"no prior own writes in idle/corrupt first observer")

def chart(sub,q):
 image(sub/q["file"],q);w=q["rect"]["w"];mode="compact" if w<=540 else "intermediate" if w<=720 else "wide";font={"compact":"15px","intermediate":"17px","wide":"11px"}[mode]
 need(q["presentation"]==mode and q["viewBox"]==("0 0 360 330" if mode=="compact" else "0 0 720 330") and len(q["lines"])==10 and q["source"]["id"]=="PANEL-BNC-IN-01" and q["source"]["dtS"]==.0001 and q["source"]["samples"]==[1.25 if 12<=i<22 else 0 for i in range(51)] and q["paths"]==[q["expectedPath"]] and q["paths"][0].count("L")==100,"original native chart values/grid/path")
 need([x["text"] for x in q["labels"]]==["0","0.5","1","1.5","0","1","2","3","4","5","Time (ms)","Ideal voltage (V)","51 source samples · 0.1 ms"],"exact ticks/domain")
 for i,x in enumerate(q["labels"]):
  v=x["rect"];need(x["visible"] and x["inkCSS"]>=9 and font in x["font"] and "BTS Gothic" in x["font"] and v["w"]>0 and v["h"]>0 and q["rect"]["left"]-1<=v["left"]<=v["right"]<=q["rect"]["right"]+1 and q["rect"]["top"]-1<=v["top"]<=v["bottom"]<=q["rect"]["bottom"]+1,"chart actual glyph")
  for y in q["labels"][i+1:]:
   z=y["rect"];need(not(min(v["right"],z["right"])-max(v["left"],z["left"])>1 and min(v["bottom"],z["bottom"])-max(v["top"],z["top"])>1),"no chart label overlap")
 # Recompute step coordinates independently in Python from immutable samples
 # and the exact documented responsive axis mapping, not the supplied expectedPath.
 L=(59,340) if mode=="compact" else (74,678);points=[]
 for i,v in enumerate(q["source"]["samples"]):
  x=L[0]+i*.1/5*(L[1]-L[0]);y=278-v/1.5*218
  if i:points.append((x,278-q["source"]["samples"][i-1]/1.5*218))
  points.append((x,y))
 expect=" ".join(("M" if i==0 else "L")+f"{x:.3f} {y:.3f}" for i,(x,y) in enumerate(points));need(q["paths"]==[expect],"independent exact source step polygon")
 need(q["table"]==["Typed virtual source","Typed virtual receiver"] and q["rows"]==[["PANEL-BNC-OUT-01:center","PANEL-BNC-IN-01:center"],["PANEL-BNC-OUT-01:shield","PANEL-BNC-IN-01:shield"]],"exact typed source return map")
def outputs(sub,q,corpus):
 key=q["prefix"].replace("narrow-default","default");r=corpus[key];need(q["audit"]["raw"]==r["raw"] and q["audit"]["diagnostic"]["modeledScopeHandoffAllowed"] and not q["audit"]["diagnostic"]["physicalMeasurement"] and not q["audit"]["diagnostic"]["authoritative"] and not q["audit"]["diagnostic"]["hardware"] and not q["audit"]["diagnostic"]["calibrated"],"exact native canonical virtual output")
 for k,expected,known in [("edge",r["edgeSHA"],EDGE),("wave",r["waveSHA"],WAVE)]:
  f=q["files"][k];p=sub/f["file"];need(sha(p)==f["sha256"]==expected and p.stat().st_size==f["bytes"],"actual native exact "+k)
  if q["prefix"]!="narrow-default":
   need((sub/f["download"]).read_bytes()==p.read_bytes(),"actual native user download")
   if expected==known:need(sha(sub/f["archive"])==known,"actual exact archived download")
   else:need("archive" not in f,"no false archive")
 need(q["audit"]["knownArchive"]=={"edge":r["edgeSHA"]==EDGE,"waveform":r["waveSHA"]==WAVE},"archive gate separate current output")
def f32(x):return struct.unpack("<f",struct.pack("<f",x))[0]
def native_ray(x):
 r=x["nativeRay"];t=x["projection"];choice=r["choice"]
 def valid(z):
  h=z["hit"];return z["owner"]=={"inside":True,"canvas":True} and h and h["source"] and all(h[k]==v for k,v in (("name",x["target"]),("action",x["want"]),("value",x["value"]),("port",x["port"])))
 def point(z,a,b):need((z["x"],z["y"])==(a,b),"exact passive ray coordinates")
 def cand(q,offset):
  dx,dy=offset;need((q["dx"],q["dy"])==(dx,dy),"deterministic bounded order");c=q["point"];point(c,f32(t["x"]+dx),f32(t["y"]+dy))
  if not valid(c):need(q["probes"]==[],"no invented centerhit probes");return False
  need(len(q["probes"])==9,"all nine visible neighborhood rays")
  for e,(ox,oy) in zip(q["probes"],[(ox,oy) for oy in (-.35,0,.35) for ox in (-.35,0,.35)]):point(e,f32(c["x"]+ox),f32(c["y"]+oy))
  return all(valid(e) for e in q["probes"])
 point(r["floating"],t["x"],t["y"]);point(r["native"],f32(t["x"]),f32(t["y"]));need(x["hit"]==r["floating"]["hit"] and x["owner"]==r["floating"]["owner"] and valid(r["floating"]) and choice is not None and valid(choice["point"]),"original authored projection and chosen source")
 if valid(r["native"]):need(choice=={"dx":0,"dy":0,"point":r["native"],"probes":[]} and r["candidates"]==[],"no unnecessary alternate target")
 else:
  offsets=sorted([(dx,dy) for dy in range(-4,5) for dx in range(-4,5) if dx or dy],key=lambda a:(a[0]**2+a[1]**2,a[1],a[0]))
  rows=r["candidates"];need(1<=len(rows)<=len(offsets) and rows[-1]==choice,"first robust chosen candidate")
  verdict=[cand(q,offset) for q,offset in zip(rows,offsets)];need(verdict==[False]*(len(rows)-1)+[True],"nearest robust actual native neighborhood")
 c=choice["point"];e=x["events"];need([z["type"] for z in e]==["pointerdown","pointerup"] and all(z["trusted"] and z["target"] and z["primary"] and z["button"]==0 and z["pointerType"]=="mouse" and (z["x"],z["y"])==(c["x"],c["y"]) for z in e),"one actual exact native pointer pair")
 last=x["after"]["lastInput"];need(last["trusted"] and last["origin"]=="mouse" and all(last["hit"][k]==c["hit"][k] for k in ("name","source","primitive","faceIndex","action","value","port")),"actual same first source mesh")
 if x["expectedEvent"]:events(x["before"],x["after"],x["expectedEvent"])
 else:same(x["before"],x["after"])
def sample_projection(sub,r,caps):
 meta=r["sampleVertexSource"];path=sub/meta["file"];need(meta["sourceGLBSHA"]==GLB and meta["sha256"]==sha(path)==VERTICES and path.stat().st_size==68359,"exact original sample vertices")
 verts=load(path);rows=rowmap(r["sampleProjections"],lambda x:x["view"]);need(set(rows)==set(verts)=={"sma","usb"},"exact two source sample macros")
 known={"sma":([-.045,.078,.18405],[-.027,.031,.09105],"SMA","display_sma",916),"usb":([.032,.074,.192],[.012,.031,.093],"USB-A","display_usb",264)}
 for v,x in rows.items():
  p,t,text,part,count=known[v];cap=caps["detail-"+v+".png"];s=cap["audit"]["scene"];need(x["camera"]==s and x["capture"]==cap["file"] and x["buttonText"]==text and x["part"]==verts[v]["part"]==part and x["count"]==len(verts[v]["positions"])==count,"actual named exactly retained sample pose")
  need(max(abs(a-b) for a,b in zip(p,s["position"]))<1e-12 and max(abs(a-b) for a,b in zip(t,s["target"]))<1e-12 and abs(s["right"]-s["left"]-.070)<1e-12,"fixed actual camera no refit")
  # Recompute all source vertices against the actual retained camera matrices.
  def mul(m,v):return [math.fsum(m[i+j*4]*v[j] for j in range(4)) for i in range(4)]
  ndc=[]
  for y in verts[v]["positions"]:
   z=mul(s["projection"],mul(s["worldInverse"],[*y,1]));ndc.append([a/z[3] for a in z[:3]])
  bounds={"min":[min(z[i] for z in ndc) for i in range(3)],"max":[max(z[i] for z in ndc) for i in range(3)]}
  need(all(abs(bounds[k][i]-x["ndc"][k][i])<1e-12 for k in ("min","max") for i in range(3)) and all(abs(bounds[k][i])<.40 for k in ("min","max") for i in (0,1)) and -1<=bounds["min"][2]<=bounds["max"][2]<=1,"actual full sample in fixed native macro")
  buttons=[z for z in r["actions"] if z["kind"]=="button" and z["selector"]==f'button[data-view="{v}"]'];need(len(buttons)==1 and buttons[0]["after"]["scene"]["view"]==v,"genuine named view selection");same(buttons[0]["before"],buttons[0]["after"]);same(buttons[0]["before"],cap["audit"])
def favicon_receipts(r,origin,corpus):
 rows=rowmap(r["explicitFavicon"],lambda x:x["filename"]);need(set(rows)=={"connector-bench.glb","solver.mjs"} and len({x["pageId"] for x in rows.values()})==2,"both independent explicit favicon requests")
 for z in rows.values():
  pid=z["pageId"];need(any(p["pageId"]==pid and p["expectedIntegrity"] for p in r["pages"]) and sum(q["pageId"]==pid and ("/equipment/16-13/"+z["filename"]) in q["text"] and q["expectedIntegrity"] for q in r["consoleErrors"])==1,"exact tampered page attribution");need(z["mode"]=="independent-localhost-http-not-browser-page-or-automatic" and z["method"]=="GET" and z["actual"]=={"url":origin+"/favicon.ico","status":200,"bytes":2630,"sha256":FAVICON} and z["writes"]==z["unhandled"]==[],"exact actual favicon bytes and no fallback")
  same(z["before"],z["after"]);need(z["after"]["raw"]==corpus["default"]["raw"] and z["after"]["snapshot"] is None and z["after"]["exportDisabled"],"original integrity raw unchanged")
  req=sum(q["pageId"]==pid and q["url"]==origin+"/favicon.ico" for q in r["browserRequests"]);need(z["serverResponses"].count({"path":"/favicon.ico","status":200})==1 and z["pageIconRequestsBefore"]==z["pageIconRequestsAfter"]==req,"one real independent server HTTP receipt, no attributed page fetch")
 need(sum(q["path"]=="/favicon.ico" and q["status"]==200 for q in r["responses"])>=2,"actual server favicon responses")
def evidence(f,case,run,head,product,ref):
 final=kv(f/"final-status.txt");need(final=={"job_status":"success","run":run,"attempt":"1","sha":head,"ref":ref,"group":case},"exact current natural case")
 inventory=rowmap(load(f/"artifact-inventory.json"),lambda x:x["path"]);real={str(x.relative_to(f)) for x in f.rglob("*") if x.is_file() and x.name!="artifact-inventory.json"};need(set(inventory)==real,"exact artifact inventory")
 for k,x in inventory.items():p=f/k;need(p.stat().st_size==x["bytes"] and sha(p)==x["sha256"],"exact file "+k)
 l=kv(f/"lineage.txt");need(l["product"]==product and l["product_tree"]==PRODUCT and l["base"]==BASE and l["head"]==head and l["v2"]==PREV and l["v3_tree"]==V3TREE and l["v3"]!=product and l["prior_qa"]==OLDQA,"current lineage")
 need(load(f/"event.json")=={"ref":REF,"before":"0"*40,"after":head,"created":True,"deleted":False,"forced":False},"strict natural event")
 need(kv(f/"browser-status.txt")["status"]=="0" and kv(f/"browser-scope.txt")["scope"]=="raw-public-standalone-loopback-not-production","actual raw scope")
 corpus=runtime(f);sub=f/"browser";r=load(sub/"evidence.json");need(r["pass"] and r["case"]==case and r["revision"]==product and r["headfulRequested"] and r["scope"]=="raw-public-standalone-loopback-not-production" and r["browserVersion"],"actual browser case")
 need(r["staleGLWarnings"]==[] and not any("object does not belong to this context" in q["text"].lower() or "deletevertexarray" in q["text"].lower() for q in r["console"]),"zero actual invalid legacy GL deletes")
 need(not r["pageErrors"] and not r["browserFailures"] and all(x["expectedIntegrity"] and "Source digest mismatch" in x["text"] for x in r["consoleErrors"]) and all(x["status"] in (200,304) for x in r["responses"]+r["browserResponses"]),"actual clean source request/error")
 origin=r["entryURL"].split("/equipment-prototypes/")[0];need(origin.startswith("http://127.0.0.1:") and all(not x["url"].startswith(("http://","https://")) or x["url"].startswith(origin+"/") for x in r["browserRequests"]+r["browserResponses"]),"loopback only")
 sourcepaths=["/equipment/16-13/"+x for x in ["connector-bench.glb","solver.mjs","example-connection.json","example-waveform.json","interactions.json"]]+["/simulations/crystal-palace/working-models/16-13.glb.gz"];requests=rowmap(r["exactSourceRequests"],lambda x:x["pageId"]);need(set(requests)=={p["pageId"] for p in r["pages"]},"exact source request pages")
 for pid,q in requests.items():
  count=sum(x["pageId"]==pid and x["url"]==r["entryURL"] for x in r["pageNavigations"]);actual={path:sum(x["pageId"]==pid and x["url"]==origin+path for x in r["browserRequests"]) for path in sourcepaths};need(q["entryCount"]==count and q["sourceRequestCounts"]==actual and all(v==count for v in actual.values()),"exact source request counts")
 caps=rowmap(r["captures"],lambda x:x["file"]);groups=rowmap(r["groups"],lambda x:x["name"]);metric=[]
 for k,q in caps.items():image(sub/k,q)
 for x in r["actions"]:
  if x["kind"]=="source-ray":
   native_ray(x)
  else:need(len(x["events"])==1 and x["events"][0]["trusted"] and x["events"][0]["target"],"actual trusted button")
 for x in r.get("motionWitnesses",[]):witness(x)
 for x in r.get("charts",[]):chart(sub,x)
 for x in r.get("outputs",[]):outputs(sub,x,corpus)
 if case in ("broad","macros","dark"):
  expected={k:w for k,w in expected_metric().items() if k[0]==case}
  for q in caps.values():
   s=q["audit"]["scene"];key=(case,s["view"],s["mode"]);need(key in expected,"unexpected metric");layout(q,expected[key]);need(s["background"]==("262725" if case=="dark" else "e7e0d4"),"native theme");metric.append({"group":case,"view":s["view"],"mode":s["mode"],"scene":s})
  need(set(rowmap(metric,lambda x:(x["group"],x["view"],x["mode"])))==set(expected),"complete metric partition")
  if case=="macros":
   for view,legend in {"source":"BNC OUT","receiver":"BNC IN","jacks":"USB-A*","path":"PASSIVE CONNECTOR BENCH*"}.items():
    q=caps[f"macro-{view}-refined.png"];label=next(x for x in q["audit"]["scene"]["labels"] if x["legend"]==legend);need(label["visible"] and label["inside"] and label["inkHeightPx"]>=12,"actual macro label "+legend)
   sample_projection(sub,r,caps)
 elif case=="normal-source":
  rows=rowmap(r["familyMatrix"],lambda x:(x["plug"],x["sink"]));need(set(rows)=={(x,y) for x in FAMILIES for y in FAMILIES},"all 16 actual family pairs")
  for pair,x in rows.items():
   if pair==("BNC","BNC"):events(x["before"],x["after"],"mate");need(x["after"]["diagnostic"]["connection"]["receivingChannel"]=="PANEL-BNC-IN-01","sole BNC edge")
   else:same(x["before"],x["after"]);need(not x["after"]["checkpoint"]["linked"] and x["after"]["diagnostic"] is None,"unsupported family no edge")
  source={x["target"] for x in r["actions"] if x["kind"]=="source-ray"};need({"receive_plug_bnc","sink_bnc","sink_sma","sink_usb","sink_ffc","display_sma","display_usb","display_ffc","source_plug","source_jack","bnc_lead"}<=source,"original source handle types and passive")
  need(groups["rear nearest source obstruction"]["extra"]["hit"]["action"]!="toggle" and all(groups["linked explicit unmate before selection or guide"]["extra"]) and any(x["expectDelay"] for x in r["motionWitnesses"]),"rear/no selection/real source interior")
  need(groups["exact constrained family and guide behavior"]["audit"]["diagnostic"]["connection"]["bend"]["warning"],"guide warning")
 elif case=="normal-pulse":
  need(set(rowmap(r["outputs"],lambda x:x["prefix"]))=={"default","repeat","bend12"} and any(x["kind"]=="source-ray" and x["target"]=="pulse_button" for x in r["actions"]),"actual source pulse and exact outputs")
  need(groups["default reload exact bytes"]["audit"]["raw"]==corpus["default"]["raw"] and (sub/"default-session.json").read_bytes()==corpus["default"]["raw"].encode(),"actual saved reload export")
  ints=rowmap(r["interruptWitnesses"],lambda x:x["kind"]);need(set(ints)=={"stop","hold"},"actual active interrupts")
  for k,x in ints.items():
   clicks=[e for e in x["events"] if e["type"]=="click"];need(len(x["events"])==6 and len(clicks)==2 and all(e["trusted"] and e["target"] and not e["disabled"] for e in x["events"]) and x["source"]["busy"] and clicks[1]["before"]["busy"] and clicks[1]["before"]["lastFrame"]["fraction"]<1,"active real interruption")
   same(x["before"],clicks[0]["before"]);events(x["before"],x["source"],"pulse");same(x["source"],clicks[1]["before"]);events(clicks[1]["before"],x["after"],k);need(x["after"]["checkpoint"]["phase"]=={"stop":"stopped","hold":"held"}[k] and x["after"]["diagnostic"]["waveform"] is None,"interruption no fake receipt")
 elif case=="narrow":
  need(len(r["charts"])==len(r["resizes"])==16 and set(x["presentation"] for x in r["resizes"])=={"compact","intermediate","wide"},"actual native chart sizes")
  need(set((x["theme"],x["width"]) for x in r["resizes"])=={(t,w) for t in ("light","dark") for w in (390,940,980,1000,1240,1290,1440)},"exact resize union")
  for x in r["resizes"]:z=x["layout"];need(z["root"]==z["scroll"] and z["body"]<=z["root"] and z["touch"]>=1 and x["raw"]==corpus["default"]["raw"],"native no overflow or write")
  need(len({tuple(x["paths"]) for x in r["charts"] if x["presentation"]!="compact"})==1 and all(x["audit"]["raw"]==corpus["default"]["raw"] for x in r["charts"]),"same wide/intermediate science")
  need([x["type"] for x in groups["actual narrow touch view no write"]["extra"]]==["pointerdown","pointerup","click"] and all(x["trusted"] for x in groups["actual narrow touch view no write"]["extra"]),"real touch")
 elif case in ("authority-valid","authority-corrupt"):
  alts=("changed","cleared","denied") if case=="authority-valid" else ("changed-valid","changed-corrupt","cleared","denied");rows=rowmap(r["firstGetters"],lambda x:(x["first"],x["alter"]));need(set(rows)=={(n,z) for n in FIELDS for z in alts},"exact first-observer matrix")
  for x in rows.values():
   first_gate(x);need(x["evidence"]["baseline"]["corrupt"]==(case=="authority-corrupt"),"actual source type baseline")
   if case=="authority-corrupt":need(x["evidence"]["baseline"]["beforeUnits"]==BAD,"exact initial malformed units")
   if x["alter"] in ("changed","changed-valid"):need(x["evidence"]["observation"]["actualUnits"]==[ord(c) for c in corpus["parked"]["raw"]],"exact independent peer target")

  if case=="authority-valid":need(len(r["activeFirstInputs"])==3 and all(x[0]["trusted"] for x in r["activeFirstInputs"]) and sum(x["active"] for x in rows.values())==3,"real active first getter cases")
 elif case=="authority-raw-consent":
  need((sub/"numeric-damaged-record.bin").read_bytes()==b"".join(x.to_bytes(2,"little") for x in BAD),"exact actual binary forensic numeric units");need(groups["actual explicit damaged repair"]["audit"]["raw"]==corpus["parked"]["raw"] and groups["actual trusted whole replacement"]["audit"]["raw"]==corpus["default"]["raw"],"explicit repair/replace")
  for k in ("whitespace","duplicate","old-edge","old-wave"):need(groups["malformed before consent "+k]["audit"]["raw"]==corpus["parked"]["raw"],"malformed no mutation")
  for k in ("whitespace","duplicate"):
   q=groups["exact noncanonical forensic "+k];need(unknown(q["audit"],True) and (sub/q["extra"]["file"]).read_bytes()==q["audit"]["raw"].encode("utf-16le"),"exact noncanonical forensic")
  for k in ("valid","repair"):need(unknown(groups["actual peer direct readback before "+k]["audit"]) and unknown(groups["actual affirmative no mutation "+k]["audit"]) and groups["actual affirmative no mutation "+k]["extra"]["writes"]==[] and groups["actual affirmative no mutation "+k]["audit"]["raw"]==corpus["held"]["raw"] and any(e["trusted"] for e in groups["actual peer direct readback before "+k]["extra"]),"actual peer consent no adoption")
  for k in ("trusted click","prior observation"):need(unknown(groups["targeted denied export "+k]["audit"]) and groups["targeted denied export "+k]["extra"]["files"]==groups["targeted denied export "+k]["extra"]["writes"]==[],"targeted denial no file/writes")
  need(len(r["fileReceipts"])==11,"all actual native local file receipts")
  for z in r["fileReceipts"]:
   file=sub/z["localFile"];need(sha(file)==z["localSHA"] and file.stat().st_size==z["localBytes"] and z["actual"]=={"trusted":True,"name":file.name,"bytes":z["localBytes"],"sha256":z["localSHA"]},"actual trusted file bytes")
  q=groups["explicit delayed real native file stale peer refusal"];need(unknown(q["audit"]) and q["extra"]["peer"]==corpus["held"]["raw"] and q["extra"]["prior"]==corpus["parked"]["raw"] and q["extra"]["writes"]==[] and any(e["trusted"] for e in q["extra"]["events"]),"actual delayed file refusal")
  need(unknown(groups["injected startup denial exact prior raw"]["audit"]) and groups["actual exclusive lease and explicit fresh successor"]["audit"]["lease"],"denied startup and actual writer lease")
  q=groups["native first lease peer before notification"]["extra"];need(q["before"]["events"]==q["after"]["events"]==0 and q["before"]["raw"] is None and q["after"]["raw"]==q["peer"]==corpus["default"]["raw"] and q["after"]["visibility"]=="hidden" and q["after"]["mateDisabled"] and q["after"]["exportDisabled"] and q["writes"]==[],"native first lease rejection")
 elif case=="authority-gl":
  rows=rowmap(r["glWitnesses"],lambda x:(x["kind"],x["fault"]));need(set(rows)=={("handling",None),("pulse",None),("pulse","native-full"),("pulse","injected-hold")},"exact real GL matrix")
  for (kind,fault),x in rows.items():
   n=x["native"];need(n["events"]==[{"type":"webglcontextlost","trusted":True,"lost":True}] and x["nativeAfter"]["events"]==[{"type":"webglcontextlost","trusted":True,"lost":True},{"type":"webglcontextrestored","trusted":True,"lost":False}] and x["lost"]["scene"] is None and not x["lost"]["writable"],"real native context")
   same(x["lost"],x["restored"]);need(uid(n["before"]["metrics"])==uid(x["restored"]["metrics"]),"same source after GL")
   if fault:
    z=n["writes"][0];need(len(n["writes"])==1 and z["attempt"]==n["expectedHold"] and z["before"]==n["before"]["raw"] and z["injected"]==(fault=="injected-hold") and z["nativeCalled"]==(fault=="native-full"),"exact real vs injected fault")
    if fault=="injected-hold" or z["result"]=="refused":need(z["before"]==z["after"]==x["lost"]["raw"] and z["errorName"]=="QuotaExceededError" and not x["restored"]["writable"],"no fabricated hold")
  q=groups["same source repeated native restore then explicit path change"]["extra"];a,b,c,d=[q[k] for k in ("handlingRestored","pulseRestored","recovered","unmated")];need(a==rows[("handling",None)]["restored"] and b==rows[("pulse",None)]["restored"] and all(uid(z["metrics"])==uid(a["metrics"]) and z["metrics"]["sourceCableExit"]==a["metrics"]["sourceCableExit"] for z in (b,c,d)) and a["metrics"]["plugLocal"]==b["metrics"]["plugLocal"] and a["metrics"]["receiverCableExit"]==b["metrics"]["receiverCableExit"] and b["checkpoint"]["phase"]=="held" and d["metrics"]["plugLocal"][2]==.048 and d["metrics"]["receiverCableExit"][2]==.077 and not d["checkpoint"]["linked"] and d["writable"],"actual unchanged source after two native restores and explicit route change");events(b,c,"recover");events(c,d,"unmate")
  q=groups["actual restore peer before queued notification"]["extra"]["peer"];need(q["before"]["events"]==q["after"]["events"]==0 and q["peer"]==q["after"]["raw"] and q["after"]["visibility"]=="hidden" and q["after"]["exportDisabled"] and q["writes"]==[],"exact restore gate")
  with Image.open(sub/"synthetic-before.png") as i,Image.open(sub/"synthetic-after.png") as j,Image.open(sub/"genuine-camera.png") as k:need(i.convert("RGBA").tobytes()==j.convert("RGBA").tobytes()!=k.convert("RGBA").tobytes(),"synthetic exact pixels genuine independent camera")
  need(groups["native growing quota original raw intact"]["extra"]["refused"] and not groups["native growing quota original raw intact"]["audit"]["writable"],"actual growing quota")
 elif case=="integrity":
  need(len(r["consoleErrors"])==2 and len(groups)==2 and all(x["audit"]["raw"]==corpus["default"]["raw"] and x["audit"]["snapshot"] is None and x["audit"]["exportDisabled"] and x["extra"]=={"noUnhandled":True,"noWrites":True} for x in groups.values()),"both actual integrity failures no adoption");favicon_receipts(r,origin,corpus)
 return metric,{"captures":len(caps),"actions":len(r["actions"]),"groups":len(groups),"browser":r["browserVersion"],"motion":len(r.get("motionWitnesses",[])),"firstGetters":len(r.get("firstGetters",[]))}
def neg():
 s={"view":"x","zoom":1,"left":0,"right":1,"top":.3,"bottom":-.3,"drawingBuffer":[1600,1200],"position":[0,0,0],"target":[0,0,0],"projection":[1]*16,"worldInverse":[1]*16}
 rows=[{"group":g,"view":v,"mode":m,"scene":{**s,"view":v}} for g,v,m in expected_metric()];need(metric_union(rows)==(31,16),"positive exact metric set")
 bad=[rows[:-1],rows+[rows[0]],copy.deepcopy(rows),copy.deepcopy(rows)];bad[2][1]["scene"]["right"]=2;bad[3][1]["scene"]["position"]=[1,0,0]
 for x in bad:
  try:metric_union(x)
  except AssertionError:continue
  raise AssertionError("negative metric accepted")
 neutral={"unknown":True,"snapshot":None,"checkpoint":None,"scene":None,"metrics":None,"diagnostic":None,"knownArchive":None,"lastFrame":None,"lastInput":None,"writable":False,"busy":False,"canvasVisibility":"hidden","outputDisabled":True,"curveChildren":0,"routeChildren":0,"leadState":"Unavailable","lease":False,"corrupt":False,"canRepair":False,"exportDisabled":True,"repairHidden":True}
 flags={"leaseHeld":False,"unknownSaved":True,"corrupt":False,"canRepair":False,"busy":False}
 w={"first":"leaseHeld","alter":"changed-corrupt","active":False,"before":{},"evidence":{"first":"leaseHeld","alter":"changed-corrupt","observation":{"before":{"events":0,"writes":0,"units":BAD},"afterFirst":{"events":0,"writes":0,"visibility":"hidden","exportDisabled":True,"repairHidden":True,"leadState":"Unavailable"},"appointed":False,"all":flags,"actualUnits":BAD+[33],"peerUnits":BAD+[33],"scene":None,"snapshot":None,"diagnostic":None,"metrics":None,"lastFrame":None}},"final":{"writes":[],"events":[{"trusted":True,"key":"key"}]},"after":neutral}
 first_gate(w)
 more=[]
 for mode in ("stale-lease","queued-notify","own-write","normalized-units","false-repair","visible"):
  z=copy.deepcopy(w);u=z["evidence"]["observation"]
  if mode=="stale-lease":u["appointed"]=True
  if mode=="queued-notify":u["afterFirst"]["events"]=1
  if mode=="own-write":z["final"]["writes"]=[BAD]
  if mode=="normalized-units":u["actualUnits"]=[65,0,65533,66,65533,13,10,33]
  if mode=="false-repair":u["all"]["canRepair"]=True
  if mode=="visible":z["after"]["canvasVisibility"]="visible"
  more.append(z)
 for z in more:
  try:first_gate(z)
  except AssertionError:continue
  raise AssertionError("negative first-observer accepted")
 # Unit fixtures exercise only the independent validator, not a real pointer.
 h={"source":True,"name":"sink_usb","action":"sink","value":"USB","port":"PANEL-USB-A-WITNESS","primitive":1,"faceIndex":2}
 def pr(x,y,hit=h):return {"x":x,"y":y,"owner":{"inside":True,"canvas":True},"hit":hit}
 t={"x":497.6522297297,"y":625.9447671141};fl=pr(t["x"],t["y"]);miss=pr(f32(t["x"]),f32(t["y"]),{**h,"name":"panel","action":None})
 offsets=sorted([(dx,dy) for dy in range(-4,5) for dx in range(-4,5) if dx or dy],key=lambda a:(a[0]**2+a[1]**2,a[1],a[0]));candidates=[]
 for dx,dy in offsets:
  pt=pr(f32(t["x"]+dx),f32(t["y"]+dy),h if (dx,dy)==(-1,1) else miss["hit"]);probes=[pr(f32(pt["x"]+ox),f32(pt["y"]+oy)) for oy in (-.35,0,.35) for ox in (-.35,0,.35)] if (dx,dy)==(-1,1) else [];candidates.append({"dx":dx,"dy":dy,"point":pt,"probes":probes})
  if probes:break
 choice=candidates[-1];base={"raw":None,"snapshot":None};w={"projection":t,"nativeRay":{"floating":fl,"native":miss,"candidates":candidates,"choice":choice},"owner":fl["owner"],"hit":h,"target":h["name"],"want":h["action"],"value":h["value"],"port":h["port"],"expectedEvent":None,"before":base,"after":{**base,"lastInput":{"trusted":True,"origin":"mouse","hit":h}},"events":[{"type":v,"trusted":True,"target":True,"primary":True,"button":0,"pointerType":"mouse","x":pt["x"],"y":pt["y"]} for v in ("pointerdown","pointerup")]}
 native_ray(w)
 direct=json.loads(json.dumps(w));nr=direct["nativeRay"];native=pr(f32(t["x"]),f32(t["y"]));nr["native"]=native;nr["choice"]={"dx":0,"dy":0,"point":native,"probes":[]};nr["candidates"]=[]
 for e in direct["events"]:e["x"],e["y"]=native["x"],native["y"]
 native_ray(direct);negatives=[]
 extra=json.loads(json.dumps(direct));extra["nativeRay"]["candidates"]=[choice];negatives.append(extra)
 for k in ("wrong-port","canvas-occluded","hidden-action","neighbor-miss","outside","untrusted","duplicate-pointer","wrong-first-mesh"):
  z=json.loads(json.dumps(w));q=z["nativeRay"]["choice"]
  if k=="wrong-port":q["point"]["hit"]["port"]="another"
  if k=="canvas-occluded":q["point"]["owner"]["canvas"]=False
  if k=="hidden-action":q["point"]["hit"]["action"]=None
  if k=="neighbor-miss":q["probes"][0]["hit"]=miss["hit"]
  if k=="outside":q["dx"]=5
  if k=="untrusted":z["events"][0]["trusted"]=False
  if k=="duplicate-pointer":z["events"].append(z["events"][0])
  if k=="wrong-first-mesh":z["after"]["lastInput"]["hit"]["faceIndex"]=99
  z["nativeRay"]["candidates"][-1]=copy.deepcopy(q)
  negatives.append(z)
 for z in negatives:
  try:native_ray(z)
  except AssertionError:continue
  raise AssertionError("negative actual pointer witness accepted")
 # Independent HTTP receipt contract: fixtures test the validator only.
 origin="http://127.0.0.1:12345";raw="canonical-prior";audit={"raw":raw,"snapshot":None,"exportDisabled":True};receipt={"mode":"independent-localhost-http-not-browser-page-or-automatic","method":"GET","actual":{"url":origin+"/favicon.ico","status":200,"bytes":2630,"sha256":FAVICON},"before":audit,"after":audit,"writes":[],"unhandled":[],"serverResponses":[{"path":"/favicon.ico","status":200}],"pageIconRequestsBefore":0,"pageIconRequestsAfter":0}
 rf={"explicitFavicon":[{**receipt,"filename":f,"pageId":i} for i,f in enumerate(("connector-bench.glb","solver.mjs"),1)],"pages":[{"pageId":1,"expectedIntegrity":True},{"pageId":2,"expectedIntegrity":True}],"consoleErrors":[{"pageId":i,"expectedIntegrity":True,"text":"Source digest mismatch: /equipment/16-13/"+f} for i,f in enumerate(("connector-bench.glb","solver.mjs"),1)],"browserRequests":[],"responses":[{"path":"/favicon.ico","status":200}]*2};corpus={"default":{"raw":raw}};favicon_receipts(rf,origin,corpus);badicons=[]
 for k in ("digest","status","page-claim","server-missing","raw-drift","browser-attribution","wrong-tamper-page"):
  z=json.loads(json.dumps(rf));q=z["explicitFavicon"][0]
  if k=="digest":q["actual"]["sha256"]="0"*64
  if k=="status":q["actual"]["status"]=404
  if k=="page-claim":q["mode"]="browser-page-fetch"
  if k=="server-missing":q["serverResponses"]=[]
  if k=="raw-drift":q["after"]["raw"]="other"
  if k=="browser-attribution":q["pageIconRequestsAfter"]=1
  if k=="wrong-tamper-page":q["pageId"]=2
  badicons.append(z)
 for z in badicons:
  try:favicon_receipts(z,origin,corpus)
  except AssertionError:continue
  raise AssertionError("negative independent favicon evidence accepted")
 return len(bad)+len(more)+len(negatives)+len(badicons)
def worker_identity(jobs,logdir,cases,run):
 rows=rowmap([x for x in jobs["jobs"] if x["name"].startswith("Exact isolated headful evidence (")],lambda x:x["name"].split("(")[-1].rstrip(")"));need(set(rows)==set(CASES),"official job set");ids=[];workers=[];detail=[]
 for k,x in rows.items():
  q=kv(cases[k]/"matrix-runner.txt");need(x["status"]=="completed" and x["conclusion"]=="success" and x["run_id"]==int(run) and x["runner_name"]==q["runner_name"] and q["group"]==k and q["run"]==run,"official job/runner identity")
  ids.append(x["runner_id"]);t=(logdir/(str(x["id"])+".log")).read_text();m=re.findall(r"Worker ID: \{([0-9a-f-]{36})\}",t,re.I);need(len(set(m))==1,"official worker "+k);workers.append(m[0]);detail.append({"group":k,"job":x["id"],"runnerId":x["runner_id"],"runnerName":x["runner_name"],"worker":m[0],"hostname":q["hostname"],"region":re.findall(r"Region: ([A-Za-z0-9-]+)",t),"started":x["started_at"],"completed":x["completed_at"]})
 need(len(set(ids))==len(CASES) and len(set(workers))==len(CASES),"distinct official hosted workers");return detail
def main():
 p=argparse.ArgumentParser();p.add_argument("--phase",choices=["runtime","negative","union"],required=True);p.add_argument("--out",type=pathlib.Path,required=True);p.add_argument("--input",type=pathlib.Path);p.add_argument("--jobs",type=pathlib.Path);p.add_argument("--logs",type=pathlib.Path);p.add_argument("--run");p.add_argument("--head");p.add_argument("--product");p.add_argument("--ref");p.add_argument("--matrix");a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True);report={"phase":a.phase,"pass":False,"errors":[],"results":{}}
 try:
  if a.phase=="runtime":report["results"]["rawSHA"]={k:v["rawSHA"] for k,v in runtime(a.out).items()}
  elif a.phase=="negative":report["results"]["negativeTests"]=neg()
  else:
   need(a.ref==REF and a.run and a.head and a.product and a.input and a.jobs and a.logs,"union identity");rows=[];cases={}
   actual={p.name for p in a.input.iterdir() if p.is_dir()};expect={"equipment-16-13-v5-evidence-"+k for k in CASES}
   if actual!=expect:report["errors"].append({"missing":sorted(expect-actual),"extra":sorted(actual-expect)})
   for k in CASES:
    f=a.input/("equipment-16-13-v5-evidence-"+k)
    if f.is_dir():shutil.copytree(f,a.out/k);cases[k]=f
    try:m,d=evidence(f,k,a.run,a.head,a.product,a.ref);rows.extend(m);report["results"][k]=d
    except Exception as e:report["errors"].append({"case":k,"error":repr(e)})
   need(a.matrix=="success","matrix did not pass");i,c=metric_union(rows);report["results"]["metric"]={"images":i,"comparisons":c,"negative":neg()};report["results"]["officialWorkers"]=worker_identity(load(a.jobs),a.logs,cases,a.run);need(not report["errors"],"case errors")
  report["pass"]=True
 except Exception as e:report["errors"].append({"error":repr(e)})
 finally:(a.out/(a.phase+"-independent-validation.json")).write_text(json.dumps(report,indent=2,allow_nan=False)+"\n")
 print(json.dumps(report,indent=2));raise SystemExit(0 if report["pass"] else 1)
if __name__=="__main__":main()
