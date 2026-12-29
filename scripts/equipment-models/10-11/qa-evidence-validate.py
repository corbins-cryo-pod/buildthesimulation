#!/usr/bin/env python3
"""Independently rederive exact current-run actual partition receipts."""
import argparse,hashlib,json,pathlib,re,shutil,copy
from PIL import Image
CASES=("normal","authority-raw","authority-consent","authority-gl","broad","macros","dark","narrow");MODES=("source","prior","refined")
GROUPS={"broad":{"whole":.63,"front":.62,"rear":.62,"side":.50,"top":.64},"macros":{"hub":.32,"ports":.32,"recorder":.21,"ring":.039,"sensor":.012},"dark":{"whole":.63}}
BASE="8a9b130c6aa51914ef54037f74a316015ccd165a";PREVIOUS="55c35d369e0f478042bf46cc9a39f30c8bf86e05";ANCESTOR="879c0b239944f7a245bca6125c4b86c6b8588cfb";PRODUCT="078a30ce55f29f4b73cae697377529d8d7e86a1f";REF="refs/heads/equipment/qa-10-11-current-v4-container-interrupt";CANON="d7fa8336b2a1277bc4a47a87c64056f78a39b44799b307287717ea5f4b2e8467";MAP="351ec5f64c8daf4686f1b83a4a215ccc282397636764dd623727adcd2126ad10";WAVE="c78a2fc85284004db1e537699c3d2a9d6ee2f1747f416165038150f09135e7a5";PAIR=[16426,16427]
RAW={"known":"76e39e946a8c45f78213a839aa3371b48370da64f497eda4947105f0c504ea5a","null":"7c1d1c0f16d18aa3314a0b3bd231634b85613d13b26d7c99c9fa637ec2b61026","budget":"7601d4be4841d3192b46eadb85a1ec51ec424301678e2d9418eafb50e230c280","parked":"e6e834eb21659bc81f7ff2c0df720c8a14d822660bd70385e9ae3da3275e16b9","held-recovered":"e62f668113aa7564adda16bac5579edf9f9aa915337b22f9412e204e118fe8d6"}
EXPECTED={"normal":set("entry parked seated not-acquired full-budget known-pair returned reloaded-parked reimported-parked".split()),"authority-raw":set("denied-startup first-lease-peer-before-notification corrupt-exact explicit-repair actual-clear live-export-denial-observation live-export-denial-trusted-click actual-quota tampered-source tampered-solver-same-length whitespace-repair-only duplicate-schema-repair-only".split()),"authority-consent":set("valid-session-replacement peer-refusal-session peer-refusal-repair".split()),"authority-gl":set("synthetic-healthy interrupted-chip-restored actual-gl-lost explicit-gl-recovery restore-peer-before-notification actual-native-full-quota-gl injected-quota-hold-gl injected-quota-hold-restored-readonly".split()),"narrow":set("narrow-source narrow-prior narrow-refined narrow-operated narrow-diagnostic narrow-dark-diagnostic".split())}
for g,views in GROUPS.items():EXPECTED[g]={f"{m}-{g}-{v}" for m in MODES for v in views}
EXPECTED["macros"]|={"refined-grid-close","refined-park-tray"}
def need(x,m):
 if not x:raise AssertionError(m)
def load(p):return json.loads(p.read_text())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def kv(p):return dict(x.split("=",1) for x in p.read_text().splitlines() if "=" in x)
def rowmap(rows,key):
 d={}
 for x in rows:
  k=key(x);need(k not in d,"duplicate "+str(k));d[k]=x
 return d
def same(a,b):need(a["raw"]==b["raw"] and a["snapshot"]==b["snapshot"],"exact raw/state changed")
def one(a,b,t):
 x=a["snapshot"]["journal"];y=b["snapshot"]["journal"];need(y[:-1]==x and len(y)==len(x)+1 and y[-1]["type"]==t and y[-1]["seq"]==len(y) and json.loads(b["raw"])==b["snapshot"],"one exact event "+t)
def runtime(f):
 p=f/"canonical-node22.json";q=f/"canonical-node24.json";need(p.read_bytes()==q.read_bytes() and sha(p)==CANON,"dual canonical")
 rows=rowmap(load(p)["rows"],lambda r:r["id"]);need(set(rows)==set(RAW),"five source cases")
 for k,x in rows.items():
  need(hashlib.sha256(x["raw"].encode()).hexdigest()==x["rawSHA"]==RAW[k] and all(t not in x["raw"] for t in ["originalOutput","mapV","samplesV"]),"exact request-only raw "+k)
  if k=="known":need(x["diagnosticSHA"]==MAP and x["waveformSHA"]==WAVE and x["known"]["outputSHA"]==WAVE and json.loads(x["raw"])["state"]["receipt"]["routes"]==PAIR,"known pair")
  else:need(x["known"] is None,"arbitrary gate")
  if x["diagnosticSHA"]:need(x["authoritative"] is False and x["physicalMeasurement"] is False and x["handoffAllowed"] is False,"diagnostic scope")
 for n in [22,24]:
  need(all(re.search(r"(?m)^# "+a+r" "+b+r"$",(f/f"node{n}-tests.log").read_text()) for a,b in [("tests","49"),("pass","49"),("fail","0")]),"dual tests")
  need(load(f/f"BTS_NODE{n}-versions.json")["node"]==({22:"22.15.0",24:"24.24.0"}[n]),"runtime version")
 return rows
def image(p,q):
 need(p.is_file() and sha(p)==q["sha256"],"PNG "+p.name)
 with Image.open(p) as im:
  need(im.format=="PNG" and im.width>0 and im.height>0,"PNG format")
  if "width" in q:need((im.width,im.height)==(q["width"],q["height"]),"PNG dims")
  if "pixelSHA256" in q:need(hashlib.sha256(im.convert("RGBA").tobytes()).hexdigest()==q["pixelSHA256"],"pixel receipt")
def unknown(a):return a["unknown"] and a["snapshot"] is None and a["scene"] is None and a["metrics"] is None and a["diagnostic"] is None and a["knownArtifact"] is None and not a["writable"] and a["canvasVisibility"]=="hidden" and a["mapDisabled"]=="true" and not a["mapNonzero"] and a["outputDisabled"]
def compare(a,b):
 for k in ["view","zoom","left","right","top","bottom","drawingBuffer"]:need(a[k]==b[k],"camera "+k)
 for k in ["position","target","projection","worldInverse"]:need(max(abs(x-y) for x,y in zip(a[k],b[k]))<=1e-12,"camera "+k)
def metric_union(rows):
 d=rowmap(rows,lambda x:(x["group"],x["view"],x["mode"]));need(set(d)=={(g,v,m) for g,vs in GROUPS.items() for v in vs for m in MODES},"exact metric set")
 c=0
 for g,vs in GROUPS.items():
  for v in vs:
   for m in ("prior","refined"):compare(d[g,v,"source"]["scene"],d[g,v,m]["scene"]);c+=1
 return len(d),c
def neg():
 q={"view":"x","zoom":1,"left":0,"right":1,"top":.3,"bottom":-.3,"drawingBuffer":[1600,1200],"position":[0,0,0],"target":[0,0,0],"projection":[1]*16,"worldInverse":[1]*16}
 r=[dict(group=g,view=v,mode=m,scene={**q,"view":v}) for g,vv in GROUPS.items() for v in vv for m in MODES];need(metric_union(r)==(33,22),"positive")
 bad=[r[:-1],r+[r[0]],copy.deepcopy(r),copy.deepcopy(r)];bad[2][1]["scene"]["right"]=2;bad[3][1]["scene"]["position"]=[1,0,0]
 for x in bad:
  try:metric_union(x)
  except AssertionError:continue
  raise AssertionError("negative accepted")
 return len(bad)+frame_negative()+interruption_negative()
def layout(q,w):
 for x in (q["layoutBefore"],q["layoutAfter"]):
  need(x["canvas"]==dict(left=0,top=0,right=1600,bottom=1200,width=1600,height=1200,docLeft=0,docTop=0,docRight=1600,docBottom=1200),"integral canvas")
  need(x["client"]==x["backing"]==[1600,1200] and x["dpr"]==1 and x["scroll"]==[0,0] and len(x["hits"])==9 and all(z["owned"] for z in x["hits"]) and not any(z["overlap"] for z in x["adjacent"]),"actual ownership")
 s=q["audit"]["scene"];need(q["width"]==1600 and q["height"]==1200 and s["drawingBuffer"]==[1600,1200] and abs(s["right"]-s["left"]-w)<1e-12 and abs(s["top"]-s["bottom"]-.75*w)<1e-12,"actual common metric")
def current_frames(w,kind):
 a,b=w["before"],w["terminal"];base=a["lastFrame"];threshold=base["timestamp"] if base else -1;start=a["checkpoint"]["sequence"];expected=start+(1 if kind=="run" else 0)
 need(w["baseline"]==base and w["baselineMounted"]==a["checkpoint"]["mounted"] and w["baselineSequence"]==start and w["operation"]==kind and w["expectedSequence"]==expected,"observer exact initial epoch")
 t=b["lastFrame"];need(t and t["kind"]==kind and t["timestamp"]>threshold and t["fraction"]==1 and b["checkpoint"]["sequence"]==expected and not b["busy"],"new source terminal")
 if kind=="run":need(b["checkpoint"]["phase"]=="complete","complete checkpoint")
 else:need(b["checkpoint"]["mounted"]!=a["checkpoint"]["mounted"],"mount checkpoint changed")
 ids=[a["metrics"]["chipUUID"],a["metrics"]["sensorUUID"]];need(ids==[b["metrics"]["chipUUID"],b["metrics"]["sensorUUID"]]==[w["initial"]["chipUUID"],w["initial"]["sensorUUID"]],"same source identities")
 frames=[x for x in w["frames"] if x["last"] and x["last"]["kind"]==kind and x["last"]["timestamp"]>threshold and x["checkpoint"] and ((x["checkpoint"]["phase"]=="running" and x["checkpoint"]["sequence"]==start or x["checkpoint"]["phase"]=="complete" and x["checkpoint"]["sequence"]==expected) if kind=="run" else x["checkpoint"]["sequence"]==expected and x["checkpoint"]["mounted"]!=a["checkpoint"]["mounted"])]
 need(any(not x["busy"] and x["timestamp"]>t["timestamp"] and x["last"]==t and x["checkpoint"]==b["checkpoint"] and [x["chip"],x["sensor"]]==ids for x in frames),"subsequent real RAF observed exact new terminal")
 active_seen=False
 for x,y in zip(w["frames"],w["frames"][1:]):
  active_seen=active_seen or x in frames
  need(y["timestamp"]>=x["timestamp"] and y["observed"]>=x["observed"],"observer timestamp regression")
  if y["timestamp"]==x["timestamp"]:
   need(not active_seen and y not in frames and not x["busy"] and not y["busy"] and x["checkpoint"]==y["checkpoint"]==a["checkpoint"] and x["last"]==y["last"]==base and [x["chip"],x["sensor"]]==[y["chip"],y["sensor"]]==ids and x["chipDelta"]==y["chipDelta"]==a["metrics"]["chipDelta"],"only identical idle prearm duplicate")
 need(all(y["timestamp"]>x["timestamp"] and y["observed"]>x["observed"] for x,y in zip(frames,frames[1:])),"strict actual current observer timestamps")
 src=[]
 for x in frames:
  y=x["last"];need([x["chip"],x["sensor"]]==[y["chipUUID"],y["sensorUUID"]]==ids,"same frame identity")
  if not src or src[-1]["timestamp"]!=y["timestamp"]:src.append(y)
 need(src[-1]==t and all(y["timestamp"]>x["timestamp"] for x,y in zip(src,src[1:])),"actual ordered current source frames")
 if w["delay"]:need(any(y["timestamp"]==w["delay"]["sourceTimestamp"] and y["fraction"]==w["delay"]["sourceFraction"] for y in src),"delay current source only")
 return src,frames
def transfer(w):
 a,b=w["before"],w["terminal"];one(a,b,"mount");src,frames=current_frames(w,"handling")
 need(len(src)>=4 and all(any(q["fraction"]==f for q in src) for f in [0,1/3,2/3,1]),"source milestones")
 need(a["checkpoint"]["mounted"]!=b["checkpoint"]["mounted"],"same chip mounted change")
 t=[0,0,0] if b["checkpoint"]["mounted"] else [.103,-.021,.017];need(max(abs(x-y) for x,y in zip(b["metrics"]["chipDelta"],t))<1e-12,"endpoint")
 if w["delay"]:need(w["delay"]["observedAfter"]-w["delay"]["observedBefore"]>=1800 and max(y["timestamp"]-x["timestamp"] for x,y in zip(src,src[1:]))>=1000 and max(y["timestamp"]-x["timestamp"] for x,y in zip(frames,frames[1:]))>=1000,"real RAF")
def replay(w):
 a,b=w["before"],w["terminal"];src,frames=current_frames(w,"run");j=a["snapshot"]["journal"];k=b["snapshot"]["journal"]
 need(k[:-2]==j and [x["type"] for x in k[-2:]]==["run","complete"] and [x["seq"] for x in k[-2:]]==[len(j)+1,len(j)+2] and json.loads(b["raw"])==b["snapshot"],"exact run/complete events")
 need(len(src)>=2,"real replay source samples")
 if w["delay"]:need(w["delay"]["observedAfter"]-w["delay"]["observedBefore"]>=1125 and max(y["timestamp"]-x["timestamp"] for x,y in zip(src,src[1:]))>=1000 and max(y["timestamp"]-x["timestamp"] for x,y in zip(frames,frames[1:]))>=1000,"real replay RAF")
def frame_negative():
 ids={"chipUUID":"chip","sensorUUID":"sensor"};metrics={**ids,"chipDelta":[0,0,0]};old={"timestamp":10,"kind":"run","fraction":1,**ids};mid={"timestamp":20,"kind":"run","fraction":.2,**ids};terminal={"timestamp":30,"kind":"run","fraction":1,**ids};start={"sequence":4,"phase":"idle","mounted":True};running={"sequence":4,"phase":"running","mounted":True};done={"sequence":5,"phase":"complete","mounted":True}
 def row(ts,last,checkpoint,busy):return {"timestamp":ts,"observed":ts+.2,"last":copy.deepcopy(last),"checkpoint":copy.deepcopy(checkpoint),"busy":busy,"chip":"chip","sensor":"sensor","chipDelta":[0,0,0]}
 w={"before":{"lastFrame":old,"checkpoint":start,"metrics":metrics},"terminal":{"lastFrame":terminal,"checkpoint":done,"metrics":metrics,"busy":False},"initial":ids,"baseline":old,"baselineSequence":4,"baselineMounted":True,"expectedSequence":5,"operation":"run","frames":[row(11,old,start,False),{**row(11,old,start,False),"observed":11.3},row(21,mid,running,True),row(31,terminal,done,False)],"delay":None}
 need(len(current_frames(w,"run")[0])==2,"positive exact new epoch");bad=[]
 for mode in ["stale-only","same-frame","wrong-sequence","wrong-chip","wrong-source-timestamp","different-idle-repeat","current-repeat","regression","observed-regression"]:
  x=copy.deepcopy(w)
  if mode=="stale-only":x["frames"]=x["frames"][:-1]
  if mode=="same-frame":x["frames"][-1]["timestamp"]=30
  if mode=="wrong-sequence":x["frames"][-1]["checkpoint"]["sequence"]=4
  if mode=="wrong-chip":x["frames"][-1]["chip"]="other"
  if mode=="wrong-source-timestamp":x["frames"][-1]["last"]["timestamp"]=29
  if mode=="different-idle-repeat":x["frames"][1]["chipDelta"]=[1,0,0]
  if mode=="current-repeat":x["frames"].insert(-1,copy.deepcopy(x["frames"][-2]))
  if mode=="regression":x["frames"][1]["timestamp"]=10
  if mode=="observed-regression":x["frames"][1]["observed"]=10
  bad.append(x)
 for x in bad:
  try:current_frames(x,"run")
  except AssertionError:continue
  raise AssertionError("stale epoch negative accepted")
 return len(bad)
def interruption(w):
 k=w["kind"];need(k in ("stop","hold"),"interruption kind");a,b=w["before"],w["after"];source=w["sourceWitness"];run='button[data-act="run"]';end=f'button[data-act="{k}"]';rows=rowmap([{"selector":x,"events":[e for e in w["events"] if e["selector"]==x]} for x in (run,end)],lambda x:x["selector"])
 for sel in (run,end):
  pt=w["points"][sel];ev=rows[sel]["events"];need(pt["inside"] and pt["owner"] and [e["type"] for e in ev]==["pointerdown","pointerup","click"] and all(e["trusted"] and e["target"] and e["button"]==0 and e["pointerType"]=="mouse" and not e["disabled"] and abs(e["x"]-pt["x"])<=1 and abs(e["y"]-pt["y"])<=1 for e in ev) and all(e["primary"] for e in ev[:2]),"genuine prearmed pointer "+sel)
 first=rows[run]["events"][-1]["before"];second=rows[end]["events"][-1]["before"];same(a,w["initial"]);same(a,first);one(first,source,"run");same(source,second);one(second,b,k)
 need(not w["points"][run]["disabled"] and w["points"][end]["disabled"] and source["owner"] and source["enabled"],"original real button availability")
 need(a["checkpoint"]["phase"]=="idle" and not a["busy"] and source["busy"] and second["busy"] and source["checkpoint"]["phase"]==second["checkpoint"]["phase"]=="running" and source["checkpoint"]["sequence"]==second["checkpoint"]["sequence"]==a["checkpoint"]["sequence"],"current real active checkpoint")
 need(all(z["lease"] and z["writable"] for z in (a,source,second,b)) and source["snapshot"]["state"]["pending"]["sequence"]==a["checkpoint"]["sequence"]+1 and source["snapshot"]["state"]["pending"]["routes"]==a["snapshot"]["state"]["routes"],"exact source pending request and authority")
 t,u=source["lastFrame"],second["lastFrame"];threshold=a["lastFrame"]["timestamp"] if a["lastFrame"] else -1;ids=[a["metrics"]["chipUUID"],a["metrics"]["sensorUUID"]]
 need(t["kind"]==u["kind"]=="run" and threshold<t["timestamp"]<=u["timestamp"] and 0<=t["fraction"]<=u["fraction"]<1 and [t["chipUUID"],t["sensorUUID"]]==[u["chipUUID"],u["sensorUUID"]]==ids==[b["metrics"]["chipUUID"],b["metrics"]["sensorUUID"]],"fresh same-body real source frame")
 need(rows[run]["events"][-1]["observed"]<=source["observed"]<=rows[end]["events"][-1]["observed"],"real action/source order")
 need(b["checkpoint"]["phase"]==({"stop":"stopped","hold":"held"}[k]) and b["checkpoint"]["sequence"]==a["checkpoint"]["sequence"] and not b["busy"] and b["lastFrame"] is None and not b["checkpoint"]["receipt"],"exact interrupted terminal no completion")
def interruption_negative():
 # Synthetic unit validation only, never an actual browser or instrument receipt.
 ids={"chipUUID":"chip","sensorUUID":"sensor"};metrics={**ids,"chipDelta":[0,0,0]};base={"timestamp":10,"kind":"run","fraction":1,**ids};t={"timestamp":20,"kind":"run","fraction":.1,**ids};u={"timestamp":21,"kind":"run","fraction":.2,**ids}
 start={"phase":"idle","sequence":3,"mounted":True,"receipt":False};active={"phase":"running","sequence":3,"mounted":True,"receipt":False};done={"phase":"stopped","sequence":3,"mounted":True,"receipt":False}
 js=[];req={"sequence":4,"routes":[16426]}
 def snap(j,phase,last,busy,pending=None):
  e={"journal":j,"state":{"routes":[16426],"phase":phase["phase"],"pending":pending}};return {"snapshot":e,"raw":json.dumps(e,separators=(",",":")),"checkpoint":phase,"lastFrame":last,"busy":busy,"writable":True,"lease":True,"metrics":metrics}
 a=snap(js,start,base,False);runj=[{"seq":1,"type":"run","payload":None}];src=snap(runj,active,t,True,req);src.update(owner=True,enabled=True,observed=20.1);second=snap(runj,active,u,True,req);b=snap(runj+[{"seq":2,"type":"stop","payload":None}],done,None,False)
 run='button[data-act="run"]';end='button[data-act="stop"]';points={run:{"x":11,"y":12,"inside":True,"owner":True,"disabled":False},end:{"x":13,"y":12,"inside":True,"owner":True,"disabled":True}}
 def events(sel,before,obs):
  return [dict(selector=sel,type=k,trusted=True,target=True,primary=k!="click",button=0,pointerType="mouse",x=points[sel]["x"],y=points[sel]["y"],disabled=False,observed=obs+i,**({"before":copy.deepcopy(before)} if k=="click" else {})) for i,k in enumerate(["pointerdown","pointerup","click"])]
 w={"kind":"stop","before":a,"initial":copy.deepcopy(a),"after":b,"sourceWitness":src,"points":points,"events":events(run,a,11)+events(end,second,21)}
 interruption(w);bad=[]
 for mode in ["untrusted","no-click","stale-source","wrong-source-body","pending-sequence","not-active","extra-complete"]:
  x=copy.deepcopy(w)
  if mode=="untrusted":x["events"][-1]["trusted"]=False
  if mode=="no-click":x["events"].pop()
  if mode=="stale-source":x["sourceWitness"]["lastFrame"]["timestamp"]=10
  if mode=="wrong-source-body":x["events"][-1]["before"]["lastFrame"]["chipUUID"]="other"
  if mode=="pending-sequence":x["sourceWitness"]["snapshot"]["state"]["pending"]["sequence"]=5
  if mode=="not-active":x["events"][-1]["before"]["busy"]=False
  if mode=="extra-complete":x["after"]["checkpoint"]["phase"]="complete"
  bad.append(x)
 for x in bad:
  try:interruption(x)
  except AssertionError:continue
  raise AssertionError("synthetic interruption negative accepted")
 return len(bad)
def late_disabled(w):
 same(w["before"],w["after"]);need(w["before"]["checkpoint"]["phase"]=="complete" and w["dom"]=={"stop":{"disabled":True},"hold":{"disabled":True}} and w["events"]==[] and w["attemptedClick"] is False,"actual late controls disabled no fabricated click")
def known_bytes(f,q,r,prefix):
 mp=f/(prefix+"-map-compact.json");wp=f/(prefix+"-wave-actual.json");need(q["mapFile"]==mp.name and q["waveFile"]==wp.name and sha(mp)==q["mapSHA"] and sha(wp)==q["waveSHA"] and mp.stat().st_size==q["mapBytes"] and wp.stat().st_size==q["waveBytes"],"exact Chrome map/wave bytes")
 x=load(mp);z=load(wp);a=q["audit"];need(q["knownChecked"] and a["knownChecked"] and q["artifact"]==a["knownArtifact"] and a["diagnostic"]["routes"]==PAIR and [c["index"] for c in x["channels"]]==PAIR and x["dtS"]==.00005 and x["mapV"][16426]==.00012 and x["mapV"][16427]==0 and x["mapV"].count(None)==26398 and len(x["mapV"])==26400 and all(len(c["samplesV"])==161 for c in x["channels"]), "exact original local known input/output")
 need(q["scope"]=="local original diagnostic; not physical acquisition or handoff" and q["browser"]==r["browserVersion"] and a["diagnostic"]["authoritative"] is False and a["diagnostic"]["handoffAllowed"] is False,"actual diagnostic provenance")
 if q["mapSHA"]==MAP and q["waveSHA"]==WAVE:need(q["exportEnabled"] and q["artifact"]["outputSHA"]==WAVE,"known exact bytes eligible")
 else:need(not q["exportEnabled"] and q["artifact"] is None,"known exact mismatch refused")
 return x,z
def chart(f,q):
 image(f/q["file"],q);texts=[x["text"] for x in q["labels"]];need(texts.count("Synthetic voltage (µV)")==texts.count("Time (ms)")==1 and "20 kS/s · exact source samples" in texts,"units")
 need(q["minimumInkCSS"]==9 and min(x["inkCSS"] for x in q["labels"])>=9 and all(x["visible"] for x in q["labels"]),"actual glyph legibility")
 need(len(q["paths"])==len(q["legend"]) and q["table"]==["Route","Site","X / Y (µm)","Peak (µV)"],"chart geometry")
 expected="compact" if q["rect"]["w"]<=540 else "intermediate" if q["rect"]["w"]<=720 else "wide";font={"compact":"15px","intermediate":"17px","wide":"11px"}[expected];need(q["presentation"]==expected and q["actualWidth"]==q["rect"]["w"] and q["narrow"]==(expected=="compact") and q["viewBox"]==("0 0 360 330" if q["narrow"] else "0 0 720 330") and all(font in x["font"] and "BTS Gothic" in x["font"] for x in q["labels"]),"responsive native container glyph")
 d=q["domain"];hi=max(120,*[v*1e6 for x in q["sourceTraces"] for v in x["samplesV"]]);need(d["voltageUv"]==[0,hi] and d["timeMs"]==[0,8] and len(q["lines"])==10 and len(texts)==13 and texts[:10]==[v for i in range(5) for v in (str(round(hi*i/4)),str(2*i))],"original five tick pairs/domain")
 need([d[k] for k in ["left","right","top","bottom"]]==([62,344,62,278] if q["narrow"] else [74,678,62,278]),"exact chart bounds")
 for i,x in enumerate(q["labels"]):
  v=x["rect"];r=q["rect"];need(r["left"]-1<=v["left"]<=v["right"]<=r["right"]+1 and r["top"]-1<=v["top"]<=v["bottom"]<=r["bottom"]+1,"glyph contained")
  for y in q["labels"][i+1:]:
   z=y["rect"];need(not (min(v["right"],z["right"])-max(v["left"],z["left"])>1 and min(v["bottom"],z["bottom"])-max(v["top"],z["top"])>1),"glyph nonoverlap")
 for i,x in enumerate(q["sourceTraces"]):
  need(len(x["samplesV"])==161 and x["dtS"]==.00005 and q["paths"][i]==x["expectedPath"],"all native source samples")
  coords=re.findall(r"([ML])(-?\d+\.\d+) (-?\d+\.\d+)",q["paths"][i]);need(len(coords)==161,"native SVG points")
  for j,(m,px,py) in enumerate(coords):
   # Only SVG's declared 3-decimal-coordinate representation, not numerical solver tolerance.
   expectX=d["left"]+j*x["dtS"]*1000/8*(d["right"]-d["left"]);expectY=d["bottom"]-x["samplesV"][j]*1e6/hi*(d["bottom"]-d["top"])
   need(m==("M" if j==0 else "L") and abs(float(px)-expectX)<=.000500001 and abs(float(py)-expectY)<=.000500001,"native rounded chart coordinate")
def plaque(s):
 def mul(m,v):return [sum(m[c*4+i]*v[c] for c in range(4)) for i in range(4)]
 # Frozen actual authored tray box and planar 38x5mm plaque geometry, no per-model fit.
 q=[]
 for x in [.227-.038/2,.227+.038/2]:
  for z in [.082-.005/2,.082+.005/2]:
   v=mul(s["projection"],mul(s["worldInverse"],[x,.0041,z,1]));q.append([x/v[3] for x in v[:3]])
 need(all(-1<=v<=1 for x in q for v in x),"actual complete dry tray plaque bounds")
 return q
def evidence(f,case,run,head,product,ref):
 need(kv(f/"final-status.txt")=={"job_status":"success","run":run,"attempt":"1","sha":head,"ref":ref,"group":case},"actual job status")
 need(kv(f/"lineage.txt")=={"head":head,"product":product,"product_tree":PRODUCT,"previous_product":PREVIOUS,"ancestor_product":ANCESTOR,"base":BASE},"exact lineage")
 need(load(f/"event.json")=={"ref":ref,"before":"0"*40,"after":head,"created":True,"deleted":False,"forced":False},"natural event");runtime(f)
 inv=rowmap(load(f/"artifact-inventory.json"),lambda q:q["path"]);need(set(inv)=={str(x.relative_to(f)) for x in f.rglob("*") if x.is_file() and x.name!="artifact-inventory.json"},"complete inventory")
 for k,q in inv.items():
  p=pathlib.PurePosixPath(k);need(not p.is_absolute() and ".." not in p.parts and (f/k).stat().st_size==q["bytes"] and sha(f/k)==q["sha256"],"inventory "+k)
 sub=f/"browser";r=load(sub/"evidence.json");need(r["pass"] and r["revision"]==product and r["headfulRequested"] and r["scope"]=="raw-public-standalone-loopback-not-production","actual scope")
 need(not r["pageErrors"] and not r["browserFailures"] and all(q["expectedIntegrity"] and "Source digest mismatch" in q["text"] for q in r["consoleErrors"]) and all(q["status"] in [200,304] for q in r["responses"]+r["browserResponses"]),"actual resources")
 origin=r["entryURL"].split("/equipment-prototypes/")[0];need(origin.startswith("http://127.0.0.1:") and all(not x["url"].startswith(("http://","https://")) or x["url"].startswith(origin+"/") for x in r["browserRequests"]+r["browserResponses"]),"loopback")
 need(len(r["exactSourceRequests"])==len(r["pages"]) and all(len(q["sourceRequestCounts"])==5 and all(n==q["entryCount"] for n in q["sourceRequestCounts"].values()) for q in r["exactSourceRequests"]),"source once")
 caps=rowmap(r["captures"],lambda q:q["file"].removesuffix(".png"));need(set(caps)==EXPECTED[case],"complete capture set "+case)
 for q in caps.values():image(sub/q["file"],q)
 for x in r["actions"]:
  ev=x["events"]
  if x["kind"]=="source-ray":need(x["owner"]["inside"] and x["owner"]["canvas"] and [z["type"] for z in ev]==["pointerdown","pointerup"] and all(z["trusted"] and z["primary"] and z["target"] for z in ev),"actual source ray")
  else:need(x["kind"]=="button" and len(ev)==1 and ev[0]["trusted"] and ev[0]["target"],"trusted accessible")
 groups=rowmap(r["groups"],lambda q:q["name"]);metric=[]
 for w in r.get("transferWitnesses",[]):transfer(w)
 if case in GROUPS:
  for v,w in GROUPS[case].items():
   for m in MODES:
    q=caps[f"{m}-{case}-{v}"];layout(q,w);metric.append(dict(group=case,view=v,mode=m,scene=q["audit"]["scene"]))
  need(len(r["comparisons"])==2*len(GROUPS[case]),"matched receipts")
  if case=="macros":layout(caps["refined-grid-close"],.0046);layout(caps["refined-park-tray"],.09);plaque(caps["refined-park-tray"]["audit"]["scene"])
  for label,cap in ({"macros":[("PSM*","refined-macros-ring"),("DRY PARK*","refined-park-tray")],"broad":[("MAXONE  /  HUB","refined-broad-top")]}.get(case,[])):
   q=[x for x in caps[cap]["audit"]["scene"]["labels"] if x["legend"]==label];need(len(q)==1 and q[0]["visible"] and q[0]["inside"] and q[0]["inkHeightPx"]>=12,"macro glyph "+label)
  if case=="dark":same(r["themeWitness"]["before"],r["themeWitness"]["after"]);need(r["themeWitness"]["after"]["scene"]["background"]=="262725","dark actual")
 elif case=="normal":
  need(len(r["transferWitnesses"])==3 and all(w["delay"] for w in r["transferWitnesses"]),"3 delayed transfers");need(groups["actual oblique source obstruction"]["extra"]["hit"]["action"]!="focus" and groups["OEM status passive"]["audit"]["lastInput"]["hit"]["action"] is None,"source obstruction/LED passive");need(caps["full-budget"]["audit"]["knownArtifact"] is None and caps["not-acquired"]["audit"]["knownArtifact"] is None,"arbitrary known gate")
  focus=[x for x in r["actions"] if x["kind"]=="source-ray" and x["hit"]["action"]=="focus"];need([x["index"] for x in focus]==[0,219,26180,26399,16426,16427,16427],"exact source focus")
  for x in focus:one(x["before"],x["after"],"focus");need(x["after"]["lastInput"]["hit"]["name"]=="SENSING_AREA" and x["after"]["lastInput"]["hit"]["value"]==x["index"] and x["after"]["lastInput"]["trusted"],"source face")
  runs=rowmap(r["runWitnesses"],lambda x:x["name"]);need(set(runs)=={"marker-not-acquired","full-budget","known-pair"},"actual runs")
  for k,x in runs.items():
   replay(x);q=x["terminal"]["diagnostic"];need(q["authoritative"] is False and q["handoffAllowed"] is False and q["physicalMeasurement"] is False and x["terminal"]["snapshot"]["journal"][-1]["type"]=="complete","actual request")
   if k=="marker-not-acquired":need(q["marker"] is None and q["zero"]==2 and q["unacquired"]==26398,"null vs zero")
   if k=="full-budget":need(len(q["routes"])==1020 and q["zero"]==1019 and q["unacquired"]==25380,"actual budget")
   if k=="known-pair":need(q["routes"]==PAIR and q["marker"]==q["markerSample"]==.00012 and q["neighbor"]==0 and q["sampleCount"]==161 and q["dtS"]==.00005 and q["unacquired"]==26398,"marker")
  need([w["kind"] for w in r["interruptWitnesses"]]==["stop","hold"],"actual normal both prearmed controls");[interruption(w) for w in r["interruptWitnesses"]];late_disabled(r["lateDisabled"])
  q=r["knownActual"];known_bytes(sub,q,r,"known")
  if q["mapSHA"]==MAP and q["waveSHA"]==WAVE:need(q["exportEnabled"] and q["artifact"]["outputSHA"]==WAVE and sha(sub/"known-published-waveform.json")==WAVE,"exact known actual")
  else:need(not q["exportEnabled"] and q["artifact"] is None and not (sub/"known-published-waveform.json").exists(),"exact mismatch fail closed")
  j=load(sub/"known-diagnostic.json");need(j["originalOutput"]==load(sub/"known-map-compact.json") and j["waveform"]==load(sub/"known-wave-actual.json") and not j["authoritative"] and not j["handoffAllowed"] and j["request"]==load(sub/"known-request.json"),"actual exports")
  need(len((sub/"known-diagnostic.csv").read_text().splitlines())==323 and (sub/"terminal-session.json").read_text()==caps["reloaded-parked"]["audit"]["raw"]==caps["reimported-parked"]["audit"]["raw"],"exact reload/import/CSV");need(len(r["charts"])==2,"native charts")
 elif case=="narrow":
  need(len(r["narrow"])==5 and len(r["charts"])==16 and r["narrow"][3]["after"]["snapshot"]["state"]["focus"]==16426,"actual narrow touch and charts")
  narrow_run=r["runWitnesses"];need(len(narrow_run)==1 and narrow_run[0]["name"]=="narrow-known","one narrow current replay");replay(narrow_run[0]);native,_=known_bytes(sub,r["narrowKnownActual"],r,"narrow-known")
  need(not (sub/"known-published-waveform.json").exists(),"narrow evidence not a handoff")
  steps=r["liveResponsiveResize"];need(len(steps)==14,"genuine container boundary resize both themes")
  chart_rows=rowmap(r["charts"],lambda q:q["file"])
  targets=[(940,"compact"),(980,"intermediate"),(1000,"intermediate"),(1240,"intermediate"),(1290,"wide"),(1440,"wide"),(390,"compact")]
  for i,(theme,bg) in enumerate([("light","e7e0d4"),("dark","262725")]):
   part=steps[i*7:(i+1)*7]
   for x,(width,presentation) in zip(part,targets):
    box="0 0 360 330" if presentation=="compact" else "0 0 720 330";same(x["before"],x["after"]);need(x["theme"]==theme and x["writes"]==[] and x["viewBox"]==box and x["presentation"]==presentation and x["after"]["viewport"]==[width,844] and x["before"]["metrics"]==x["after"]["metrics"] and x["before"]["diagnostic"]==x["after"]["diagnostic"] and x["before"]["knownArtifact"]==x["after"]["knownArtifact"],"live responsive exact no writes/body")
    q=chart_rows[x["chart"]];need(q["file"]==f"live-{theme}-{width}-chart.png" and q["viewBox"]==box and q["presentation"]==presentation and q["actualWidth"]==x["actualWidth"] and q["background"]==bg and q["audit"]["raw"]==x["after"]["raw"] and x["layout"]["root"]==x["layout"]["rootScroll"] and x["layout"]["bodyScroll"]<=x["layout"]["root"] and x["layout"]["x"]==0,"actual resized native chart and no overflow")
   widths=[x["actualWidth"] for x in part];need(widths[0]<=540<widths[1] and widths[3]<=720<widths[4] and widths[1]<=widths[2]<=widths[3] and widths[4]<=widths[5] and max(540-widths[0],widths[1]-540,720-widths[3],widths[4]-720)<40,"actual near both container boundaries")
   wide=[chart_rows[x["chart"]]["paths"] for x in part if x["presentation"]!="compact"];need(all(x==wide[0] for x in wide),"exact original wide/intermediate curve path")
  expected=["narrow-known-chart.png"]+[f"live-light-{w}-chart.png" for w,_ in targets]+["narrow-dark-known-chart.png"]+[f"live-dark-{w}-chart.png" for w,_ in targets];need([q["file"] for q in r["charts"]]==expected,"native responsive chart sequence")
  for q in r["charts"]:
   need(all(x["samplesV"]==next(c["samplesV"] for c in native["channels"] if c["index"]==x["index"]) for x in q["sourceTraces"]),"all actual native narrow source samples")
  for x in r["narrow"]:
   if "layout" in x:need(x["layout"]["root"]==x["layout"]["rootScroll"] and x["layout"]["bodyScroll"]<=x["layout"]["root"] and x["layout"]["x"]==0,"narrow no overflow")
 elif case=="authority-raw":
  need(all(unknown(caps[k]["audit"]) for k in ["denied-startup","first-lease-peer-before-notification","actual-clear"]),"denied/peer/clear")
  for p in ["whitespace","duplicate-schema"]:
   g=groups["exact noncanonical forensic explicit repair "+p]["extra"];need(unknown(caps[p+"-repair-only"]["audit"]) and (sub/(p+"-forensic.utf16le.bin")).read_bytes()==g["raw"].encode("utf-16le") and g["writes"]==[(sub/"mounted.json").read_text()],"noncanonical exact forensic")
  need((sub/"corrupt.utf16le.bin").read_bytes()==b"".join(x.to_bytes(2,"little") for x in [65,0,0xd800,66,0xdc00,13,10]),"exact UTF16LE")
  for p in ("observation","trusted-click"):
   g=groups["live export denial "+p]["extra"];need(g["rawBefore"]==g["rawAfter"] and g["writes"]==g["downloads"]==[] and g["activated"] and g["domDisabled"] and unknown(g["after"]),"export denial")
  g=groups["actual native growing quota refusal"]["extra"];w=g["native"]["writes"][0];need(w["nativeCalled"] and w["result"]=="refused" and w["errorName"]=="QuotaExceededError" and w["before"]==w["after"]==g["before"]["raw"]==g["after"]["raw"],"native quota")
  need(groups["verified first solver fetch only"]["extra"]["sourceSHA"]=="1fa4c091801e99f8b25312ed75fd6dc9c38082c0ba0b4dbbd26c97a5aa7cd4fc" and len(groups["verified first solver fetch only"]["extra"]["requests"])==1,"verified original")
 elif case=="authority-consent":
  need("delayed file read stale authority refused" in groups and all("normal malformed before consent "+k in groups for k in ["wrong-schema","whitespace","duplicate-schema"]),"malformed/stale")
  for p in ["session","repair"]:need(unknown(groups["peer direct exact readback before "+p]["audit"]) and unknown(caps["peer-refusal-"+p]["audit"]) and any(e["trusted"] for e in groups["peer direct exact readback before "+p]["extra"]) and groups["peer actual affirmative no own writes "+p]["extra"]["writes"]==[],"peer consent")
 elif case=="authority-gl":
  s=r["syntheticHealthy"];need(s["ownWrites"]==[] and s["before"]["raw"]==s["afterLoss"]["raw"]==s["afterRestore"]["raw"],"synthetic raw")
  for k in ["beforePNG","afterLossPNG","genuineRearPNG","afterRestorePNG"]:image(sub/s[k]["file"],s[k])
  need(s["beforePNG"]["pixelSHA256"]==s["afterLossPNG"]["pixelSHA256"]!=s["genuineRearPNG"]["pixelSHA256"]==s["afterRestorePNG"]["pixelSHA256"],"actual healthy pixels")
  g=groups["actual interrupted chip settles exact durable endpoint"]["extra"];need(g["motion"]["before"]["raw"]==g["lost"]["raw"]==g["restored"]["raw"] and g["motion"]["before"]["metrics"]["chipUUID"]==g["restored"]["metrics"]["chipUUID"],"same interrupted chip")
  g=groups["actual GL held and restored"]["extra"];need(g["lost"]["raw"]==g["restored"]["raw"] and g["restored"]["checkpoint"]["phase"]=="held","actual hold")
  q=groups["actual native restore peer write before queued notification"]["extra"]["peer"];need(q["before"]["events"]==q["after"]["events"]==0 and q["peer"]==q["after"]["raw"] and q["after"]["canvas"]=="hidden" and q["after"]["mountDisabled"] and q["after"]["exportDisabled"],"restore peer")
  for label,injected in [("actual native full quota shrinking hold",False),("simulated exact hold quota exception with actual GL",True)]:
   g=groups[label]["extra"];w=g["motion"]["writes"][0];need(w["injected"]==injected and w["nativeCalled"]!=injected and w["attempt"]==g["motion"]["expectedHold"] and not g["after"]["writable"],"exact hold")
   if injected:need(w["before"]==w["after"]==g["after"]["raw"] and w["result"]=="refused","injected no write")
 for q in r.get("charts",[]):chart(sub,q)
 return metric,{"captures":len(caps),"actions":len(r["actions"]),"groups":len(groups),"browser":r["browserVersion"]}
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
   actual={p.name for p in a.input.iterdir() if p.is_dir()};expect={"equipment-10-11-v4-evidence-"+k for k in CASES}
   if actual!=expect:report["errors"].append({"missing":sorted(expect-actual),"extra":sorted(actual-expect)})
   for k in CASES:
    f=a.input/("equipment-10-11-v4-evidence-"+k)
    if f.is_dir():shutil.copytree(f,a.out/k);cases[k]=f
    try:m,d=evidence(f,k,a.run,a.head,a.product,a.ref);rows.extend(m);report["results"][k]=d
    except Exception as e:report["errors"].append({"case":k,"error":repr(e)})
   need(a.matrix=="success","matrix did not pass");i,c=metric_union(rows);report["results"]["metric"]={"images":i,"comparisons":c,"negative":neg()};report["results"]["officialWorkers"]=worker_identity(load(a.jobs),a.logs,cases,a.run);need(not report["errors"],"case errors")
  report["pass"]=True
 except Exception as e:report["errors"].append({"error":repr(e)})
 finally:(a.out/(a.phase+"-independent-validation.json")).write_text(json.dumps(report,indent=2,allow_nan=False)+"\n")
 print(json.dumps(report,indent=2));raise SystemExit(0 if report["pass"] else 1)
if __name__=="__main__":main()
