#!/usr/bin/env python3
"""Independently rederive exact current-run actual partition receipts."""
import argparse,hashlib,json,pathlib,re,shutil,copy
from PIL import Image
CASES=("normal","authority-raw","authority-consent","authority-gl","broad","macros","dark","narrow");MODES=("source","prior","refined")
GROUPS={"broad":{"whole":.63,"front":.62,"rear":.62,"side":.50,"top":.64},"macros":{"hub":.32,"ports":.32,"recorder":.21,"ring":.039,"sensor":.012},"dark":{"whole":.63}}
BASE="8a9b130c6aa51914ef54037f74a316015ccd165a";PRODUCT="a064018f3c1d55d5b4b924ffd9de57e962471530";REF="refs/heads/equipment/qa-10-11-current-v2-exact-route-source";CANON="d7fa8336b2a1277bc4a47a87c64056f78a39b44799b307287717ea5f4b2e8467";MAP="351ec5f64c8daf4686f1b83a4a215ccc282397636764dd623727adcd2126ad10";WAVE="c78a2fc85284004db1e537699c3d2a9d6ee2f1747f416165038150f09135e7a5";PAIR=[16426,16427]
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
  need(all(re.search(r"(?m)^# "+a+r" "+b+r"$",(f/f"node{n}-tests.log").read_text()) for a,b in [("tests","46"),("pass","46"),("fail","0")]),"dual tests")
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
 return len(bad)
def layout(q,w):
 for x in (q["layoutBefore"],q["layoutAfter"]):
  need(x["canvas"]==dict(left=0,top=0,right=1600,bottom=1200,width=1600,height=1200,docLeft=0,docTop=0,docRight=1600,docBottom=1200),"integral canvas")
  need(x["client"]==x["backing"]==[1600,1200] and x["dpr"]==1 and x["scroll"]==[0,0] and len(x["hits"])==9 and all(z["owned"] for z in x["hits"]) and not any(z["overlap"] for z in x["adjacent"]),"actual ownership")
 s=q["audit"]["scene"];need(q["width"]==1600 and q["height"]==1200 and s["drawingBuffer"]==[1600,1200] and abs(s["right"]-s["left"]-w)<1e-12 and abs(s["top"]-s["bottom"]-.75*w)<1e-12,"actual common metric")
def transfer(w):
 a,b=w["before"],w["terminal"];one(a,b,"mount");src=[];frames=w["frames"]
 for f in frames:
  x=f["last"]
  if x and x["kind"]=="handling" and (not src or src[-1]["timestamp"]!=x["timestamp"]):src.append(x)
 need(len(src)>=4 and all(any(q["fraction"]==f for q in src) for f in [0,1/3,2/3,1]) and all(y["timestamp"]>x["timestamp"] for x,y in zip(src,src[1:])),"source milestones")
 need(all(x["chipUUID"]==a["metrics"]["chipUUID"] and x["sensorUUID"]==a["metrics"]["sensorUUID"] for x in src) and b["metrics"]["chipUUID"]==a["metrics"]["chipUUID"] and a["checkpoint"]["mounted"]!=b["checkpoint"]["mounted"],"same chip")
 t=[0,0,0] if b["checkpoint"]["mounted"] else [.103,-.021,.017];need(max(abs(x-y) for x,y in zip(b["metrics"]["chipDelta"],t))<1e-12,"endpoint")
 if w["delay"]:need(w["delay"]["observedAfter"]-w["delay"]["observedBefore"]>=1800 and max(y["timestamp"]-x["timestamp"] for x,y in zip(src,src[1:]))>=1000 and max(y["timestamp"]-x["timestamp"] for x,y in zip(frames,frames[1:]))>=1000,"real RAF")
def chart(f,q):
 image(f/q["file"],q);texts=[x["text"] for x in q["labels"]];need(texts.count("Synthetic voltage (µV)")==texts.count("Time (ms)")==1 and "20 kS/s · exact source samples" in texts,"units")
 need(q["minimumInkCSS"]==9 and min(x["inkCSS"] for x in q["labels"])>=9 and all(x["visible"] for x in q["labels"]),"actual glyph legibility")
 need(len(q["paths"])==len(q["legend"]) and q["table"]==["Route","Site","X / Y (µm)","Peak (µV)"],"chart geometry")
def evidence(f,case,run,head,product,ref):
 need(kv(f/"final-status.txt")=={"job_status":"success","run":run,"attempt":"1","sha":head,"ref":ref,"group":case},"actual job status")
 need(kv(f/"lineage.txt")=={"head":head,"product":product,"product_tree":PRODUCT,"base":BASE},"exact lineage")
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
  if case=="macros":layout(caps["refined-grid-close"],.0046);layout(caps["refined-park-tray"],.045)
  for label,cap in ({"macros":[("PSM*","refined-macros-ring"),("DRY PARK*","refined-park-tray")],"broad":[("MAXONE  /  HUB","refined-broad-top")]}.get(case,[])):
   q=[x for x in caps[cap]["audit"]["scene"]["labels"] if x["legend"]==label];need(len(q)==1 and q[0]["visible"] and q[0]["inside"] and q[0]["inkHeightPx"]>=12,"macro glyph "+label)
  if case=="dark":same(r["themeWitness"]["before"],r["themeWitness"]["after"]);need(r["themeWitness"]["after"]["scene"]["background"]=="262725","dark actual")
 elif case=="normal":
  need(len(r["transferWitnesses"])==3 and all(w["delay"] for w in r["transferWitnesses"]),"3 delayed transfers");need(groups["actual oblique source obstruction"]["extra"]["hit"]["action"]!="focus" and groups["OEM status passive"]["audit"]["lastInput"]["hit"]["action"] is None,"source obstruction/LED passive");need(caps["full-budget"]["audit"]["knownArtifact"] is None and caps["not-acquired"]["audit"]["knownArtifact"] is None,"arbitrary known gate")
  focus=[x for x in r["actions"] if x["kind"]=="source-ray" and x["hit"]["action"]=="focus"];need([x["index"] for x in focus]==[0,219,26180,26399,16426,16427,16427],"exact source focus")
  for x in focus:one(x["before"],x["after"],"focus");need(x["after"]["lastInput"]["hit"]["name"]=="SENSING_AREA" and x["after"]["lastInput"]["hit"]["value"]==x["index"] and x["after"]["lastInput"]["trusted"],"source face")
  runs=rowmap(r["runWitnesses"],lambda x:x["name"]);need(set(runs)=={"marker-not-acquired","full-budget","known-pair"},"actual runs")
  for k,x in runs.items():
   q=x["terminal"]["diagnostic"];need(q["authoritative"] is False and q["handoffAllowed"] is False and q["physicalMeasurement"] is False and x["terminal"]["snapshot"]["journal"][-1]["type"]=="complete","actual request")
   if k=="marker-not-acquired":need(q["marker"] is None and q["zero"]==2 and q["unacquired"]==26398,"null vs zero")
   if k=="full-budget":need(len(q["routes"])==1020 and q["zero"]==1019 and q["unacquired"]==25380,"actual budget")
   if k=="known-pair":need(q["routes"]==PAIR and q["marker"]==q["markerSample"]==.00012 and q["neighbor"]==0 and q["sampleCount"]==161 and q["dtS"]==.00005 and q["unacquired"]==26398,"marker")
  q=r["knownActual"];need(sha(sub/"known-map-compact.json")==q["mapSHA"] and sha(sub/"known-wave-actual.json")==q["waveSHA"],"actual runtime bytes")
  if q["mapSHA"]==MAP and q["waveSHA"]==WAVE:need(q["exportEnabled"] and q["artifact"]["outputSHA"]==WAVE and sha(sub/"known-published-waveform.json")==WAVE,"exact known actual")
  else:need(not q["exportEnabled"] and q["artifact"] is None and not (sub/"known-published-waveform.json").exists(),"exact mismatch fail closed")
  j=load(sub/"known-diagnostic.json");need(j["originalOutput"]==load(sub/"known-map-compact.json") and j["waveform"]==load(sub/"known-wave-actual.json") and not j["authoritative"] and not j["handoffAllowed"] and j["request"]==load(sub/"known-request.json"),"actual exports")
  need(len((sub/"known-diagnostic.csv").read_text().splitlines())==323 and (sub/"terminal-session.json").read_text()==caps["reloaded-parked"]["audit"]["raw"]==caps["reimported-parked"]["audit"]["raw"],"exact reload/import/CSV");need(len(r["charts"])==2,"native charts")
 elif case=="narrow":
  need(len(r["narrow"])==5 and len(r["charts"])==2 and r["narrow"][3]["after"]["snapshot"]["state"]["focus"]==16426,"actual narrow touch and charts")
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
   actual={p.name for p in a.input.iterdir() if p.is_dir()};expect={"equipment-10-11-v2-evidence-"+k for k in CASES}
   if actual!=expect:report["errors"].append({"missing":sorted(expect-actual),"extra":sorted(actual-expect)})
   for k in CASES:
    f=a.input/("equipment-10-11-v2-evidence-"+k)
    if f.is_dir():shutil.copytree(f,a.out/k);cases[k]=f
    try:m,d=evidence(f,k,a.run,a.head,a.product,a.ref);rows.extend(m);report["results"][k]=d
    except Exception as e:report["errors"].append({"case":k,"error":repr(e)})
   need(a.matrix=="success","matrix did not pass");i,c=metric_union(rows);report["results"]["metric"]={"images":i,"comparisons":c,"negative":neg()};report["results"]["officialWorkers"]=worker_identity(load(a.jobs),a.logs,cases,a.run);need(not report["errors"],"case errors")
  report["pass"]=True
 except Exception as e:report["errors"].append({"error":repr(e)})
 finally:(a.out/(a.phase+"-independent-validation.json")).write_text(json.dumps(report,indent=2,allow_nan=False)+"\n")
 print(json.dumps(report,indent=2));raise SystemExit(0 if report["pass"] else 1)
if __name__=="__main__":main()
