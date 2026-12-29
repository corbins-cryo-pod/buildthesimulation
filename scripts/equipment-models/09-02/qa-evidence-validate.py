#!/usr/bin/env python3
"""Independent current-run exhaustive validator. No browser or output synthesis."""
import argparse,hashlib,json,pathlib,re,math,shutil
from PIL import Image
GROUPS={"broad":{"whole":1.13,"front":.95,"rear":.95,"side":.91,"left":1.13},"control":{"console":.355,"panel":.29},"ports":{"rearModule":.29,"ports":.36},"fixture":{"fixture":.28,"pads":.137},"dark":{"whole":1.13}}
MODES=("source","prior","refined")
CASES=("normal","authority-raw","authority-consent","authority-gl",*GROUPS,"narrow")
BASE="ffd213e8f3e1cea69e0fb8f8de43c2d9a21f2ff2";PRODUCT_TREE="ec7485d4a8f29877d498177099843a33bb81428f";PRIOR_PRODUCT="3c83f1005cd4a3fa9f090ec4b4c47adbfced3861";REF="refs/heads/equipment/qa-09-02-current-v4-proximal-unplug"
CANONICAL_SHA="21f1b7809e393a6d2d001be13e4ba29c7fb0213705db346b6cc4d0cfdaeda7b1"
RAW_SHA={"IV":"e3b4d287deb5de459cb46f26c2075d6122a417265ac0ddb49ae2045bc8823776","CV":"adf0ba3299311a4fbb0fbe79d851341298f09b2349ceeb3310fd75f00df1955d","arbitrary":"d763018614a91471e9f476847b102c2f98e5a144d65ac7f50390e392a61ad79f"}
KNOWN={"IV":"73ad106bb9b9235e1dea6470b20e5c4dbaecfeffe4106102b15dbca73dc0fb6a","CV":"eaee3df2a8deee43b10541c91eec1a6ae980a4b5d6c72e35adaa9a82cb185815"}
PORTS={"IV":["force","common"],"CV":["lcur","lpot","hpot","hcur"]}
LEAD_NAMES={"force":"SMU Force","common":"SMU Common","lcur":"CMU LCUR","lpot":"CMU LPOT","hpot":"CMU HPOT","hcur":"CMU HCUR"}
COMMON_OLD_POINT=[.1244727677152466,.13256732297490958,-.3006565977261888]
UNPLUG_SHA={
 "force":("38dcb99cb453dbd1e45435e214f396a1d10c1dc72407ab0a37564f0f5213564f","ddd73d9523946ab44fafbde42bed2c3b8ff3ba8aef12a59bca8c4d404217c7f4"),
 "common":("ddd73d9523946ab44fafbde42bed2c3b8ff3ba8aef12a59bca8c4d404217c7f4","c3bf9c0d87b33a46077f7d1ef5fbb9e2e82a8b95e949f60fc933360b64efa7dd"),
 "lcur":("36f2dbd11d27a80e6ccecf265a5cf649b317dfe4b0b75105710c1b1bb2077efe","c4b8314cbd57713a8446a7e7192a77272cc3f7b7d75b1d3028de16c7fd266ed8"),
 "lpot":("c4b8314cbd57713a8446a7e7192a77272cc3f7b7d75b1d3028de16c7fd266ed8","c0e212afb45a3772335e10e66448fdc9cbfe0049859393ace0c589ed7fd8e91d"),
 "hpot":("c0e212afb45a3772335e10e66448fdc9cbfe0049859393ace0c589ed7fd8e91d","ab917be1778096166f74b9b9d333ee8a914f7fdbf5a1682ad00e7c60fdfecae8"),
 "hcur":("ab917be1778096166f74b9b9d333ee8a914f7fdbf5a1682ad00e7c60fdfecae8","a2980eba89d4692240607c403db9da7628b11a22757393921ca5cf6df7c3798a")}

EXPECTED_CAPTURES={
 "normal":{m+"-"+x+".png" for m in ("IV","CV") for x in ("entry","seated","diagnostic","returned","reloaded")}|{"arbitrary-no-known-handoff.png"},
 "authority-raw":{x+".png" for x in ("denied-startup","first-lease-peer-before-notification","corrupt-exact","explicit-repair","actual-clear","live-export-denial-observation","live-export-denial-trusted-click","actual-quota","tampered-source","tampered-solver-same-length")},
 "authority-consent":{x+".png" for x in ("valid-typed-fixture","peer-refusal-session","peer-refusal-fixture","peer-refusal-repair")},
 "authority-gl":{x+".png" for x in ("synthetic-healthy","interrupted-probe-restored","actual-gl-lost","explicit-gl-recovery","restore-peer-before-notification","actual-native-full-quota-gl","injected-quota-hold-gl","injected-quota-hold-restored-readonly")},
 "narrow":{"narrow-"+m+".png" for m in MODES}|{"narrow-operated.png"},
 **{g:{m+"-"+g+"-"+v+".png" for m in MODES for v in views} for g,views in GROUPS.items()}
}
def need(x,msg):
 if not x:raise AssertionError(msg)
def digest_bytes(x):return hashlib.sha256(x).hexdigest()
def digest(p):return digest_bytes(p.read_bytes())
def load(p):return json.loads(p.read_text())
def kv(p):return dict(x.split("=",1) for x in p.read_text().splitlines() if "=" in x)
def pixel(p):
 with Image.open(p) as im:return digest_bytes(im.convert("RGBA").tobytes())
def rowmap(rows,key):
 out={}
 for row in rows:
  k=key(row);need(k not in out,"duplicate "+str(k));out[k]=row
 return out
def expected_metric():return {(g,v,m) for g,views in GROUPS.items() for v in views for m in MODES}
def compare_camera(a,b):
 for k in ("view","zoom","left","right","top","bottom","drawingBuffer"):need(a[k]==b[k],"camera "+k)
 for k in ("position","target","projection","worldInverse"):
  need(len(a[k])==len(b[k]) and max(abs(x-y) for x,y in zip(a[k],b[k]))<=1e-12,"camera "+k)
def metric_union(rows):
 got=rowmap(rows,lambda x:(x["group"],x["view"],x["mode"]));need(set(got)==expected_metric(),"missing/extra metric")
 for g,v in {(g,v) for g,v,_ in got}:
  base=got[g,v,"source"]["camera"]
  for m in ("prior","refined"):compare_camera(base,got[g,v,m]["camera"])
 return 36,24
def validate_timing(w):
 f=w["frames"];need(len(f)>=2,"actual frame samples")
 src=[]
 for x in f:
  if x["last"] and x["last"]["kind"]=="run" and (not src or x["last"]["timestamp"]!=src[-1]["sourceTimestamp"]):src.append({"sourceTimestamp":x["last"]["timestamp"],"fraction":x["last"]["fraction"],"observerTimestamp":x["timestamp"],"observed":x["observed"]})
 delay=w["delay"];need(delay and delay["targetMs"]==1125 and delay["sourceFraction"]<1,"actual prearmed source delay")
 need(any(x["sourceTimestamp"]==delay["sourceTimestamp"] and x["observerTimestamp"]==delay["observerTimestamp"] and x["fraction"]==delay["sourceFraction"] for x in src),"delay actual source frame identity")
 need(len(src)>=2 and all(y["sourceTimestamp"]>x["sourceTimestamp"] for x,y in zip(src,src[1:])) and src[-1]["fraction"]==1,"actual source terminal motion frame")
 d={"sourceFrames":src,"maxObserverRAFGapMs":max(y["timestamp"]-x["timestamp"] for x,y in zip(f,f[1:])),"maxObservedWallGapMs":max(y["observed"]-x["observed"] for x,y in zip(f,f[1:])),"maxSourceRAFGapMs":max(y["sourceTimestamp"]-x["sourceTimestamp"] for x,y in zip(src,src[1:])),"artificialDelayObservedMs":delay["observedAfter"]-delay["observedBefore"]}
 need(d==w["timingReceipt"] and d["maxObserverRAFGapMs"]>=1000 and d["maxSourceRAFGapMs"]>=1000 and d["artificialDelayObservedMs"]>=1125,"exact real observer/source RAF thresholds, no wall substitute")
 return d
def expected_hold(before):
 x=json.loads(before);need(x["state"]["phase"]=="running" and x["state"]["receipt"] is None and x["state"]["pending"] is not None,"actual running prior")
 x["journal"].append({"seq":len(x["journal"])+1,"type":"hold","payload":None});x["state"]["pending"]=None;x["state"]["receipt"]=None;x["state"]["phase"]="held"
 return x
def validate_hold_record(g,injected):
 q=g["motion"];before=g["before"];after=g["after"];need(q["before"]==before and q["events"]==[{"type":"webglcontextlost","trusted":True,"lost":True}] and len(q["writes"])==1,"actual genuine GL hold attempt")
 wr=q["writes"][0];need(wr["before"]==before["raw"] and wr["attempt"]==q["expectedHold"] and json.loads(wr["attempt"])==expected_hold(before["raw"]) and len(wr["attempt"])<len(wr["before"]),"exact shrinking hold candidate")
 need(not after["writable"] and after["scene"] is None and after["snapshot"]["state"]["receipt"] is None,"no false receipt or writer")
 if injected:
  need(q["faultKind"]=="injected-hold" and q["fault"]=={"explicitInjection":True,"nativeQuotaNotFilled":True} and wr["injected"] and not wr["nativeCalled"] and wr["result"]=="refused" and wr["errorName"]=="QuotaExceededError","explicit simulated fault")
  need(wr["after"]==after["raw"]==before["raw"] and after["checkpoint"]["phase"]=="running","no fabricated durable hold")
 else:
  need(q["faultKind"]=="native-full" and q["fault"]["hi"]-q["fault"]["lo"]==1 and q["fault"]["rejected"] and q["fault"]["retainedLength"]==q["fault"]["lo"] and wr["nativeCalled"] and not wr["injected"],"actual saturated native quota")
  if wr["result"]=="success":need(wr["errorName"] is None and wr["after"]==after["raw"]==q["expectedHold"] and after["snapshot"]==expected_hold(before["raw"]) and after["checkpoint"]["phase"]=="held","native shrinking exact durable hold")
  else:need(wr["result"]=="refused" and wr["errorName"]=="QuotaExceededError" and wr["after"]==after["raw"]==before["raw"] and after["checkpoint"]["phase"]=="running","native refusal exact prior")
 return wr["result"]
def negative():
 cam={"view":"whole","zoom":1,"left":-.565,"right":.565,"top":.42375,"bottom":-.42375,"drawingBuffer":[1600,1200],"position":[0,1,2],"target":[0,0,0],"projection":[1]*16,"worldInverse":[2]*16}
 rows=[dict(group=g,view=v,mode=m,camera=dict(cam)) for g,v,m in sorted(expected_metric())]
 need(metric_union(rows)==(36,24),"reference")
 import copy
 cases=[rows[:-1],rows+[rows[0]],copy.deepcopy(rows),copy.deepcopy(rows),copy.deepcopy(rows)]
 cases[2][0]["mode"]="unknown";cases[3][0]["camera"]["position"]=[10,1,2];cases[4][0]["camera"]["zoom"]=2
 for i,case in enumerate(cases):
  try:metric_union(case)
  except AssertionError:continue
  raise AssertionError("negative accepted "+str(i))
 # Explicit independent negatives ensure the previous wall-only observation
 # cannot pass either actual timestamp requirement.
 good={"frames":[{"timestamp":0,"observed":1,"last":{"kind":"run","timestamp":0,"fraction":0}},{"timestamp":1200,"observed":1201,"last":{"kind":"run","timestamp":1200,"fraction":1}}],"delay":{"targetMs":1125,"observerTimestamp":0,"sourceTimestamp":0,"sourceFraction":0,"observedBefore":1,"observedAfter":1126}}
 good["timingReceipt"]={"sourceFrames":[{"sourceTimestamp":0,"fraction":0,"observerTimestamp":0,"observed":1},{"sourceTimestamp":1200,"fraction":1,"observerTimestamp":1200,"observed":1201}],"maxObserverRAFGapMs":1200,"maxObservedWallGapMs":1200,"maxSourceRAFGapMs":1200,"artificialDelayObservedMs":1125}
 validate_timing(good)
 # Keep receipts internally consistent: these must reject on thresholds, not
 # only on a stale report. An unrelated source timestamp also rejects.
 bad1=copy.deepcopy(good);bad1["frames"][1]["timestamp"]=650;bad1["timingReceipt"]["maxObserverRAFGapMs"]=650;bad1["timingReceipt"]["sourceFrames"][1]["observerTimestamp"]=650
 bad2=copy.deepcopy(good);bad2["frames"][1]["last"]["timestamp"]=650;bad2["timingReceipt"]["maxSourceRAFGapMs"]=650;bad2["timingReceipt"]["sourceFrames"][1]["sourceTimestamp"]=650
 bad3=copy.deepcopy(good);bad3["delay"]["sourceTimestamp"]=20
 for i,q in enumerate((bad1,bad2,bad3)):
  try:validate_timing(q)
  except AssertionError:continue
  raise AssertionError("timing negative accepted "+str(i))
 return len(cases)+3
def runtime(folder,complete=True):
 p=folder/"canonical-node22.json";q=folder/"canonical-node24.json";need(p.read_bytes()==q.read_bytes() and digest(p)==CANONICAL_SHA,"runtime canonical mismatch")
 rows=rowmap(load(p)["rows"],lambda r:r["id"]);need(set(rows)==set(RAW_SHA),"runtime cases")
 for k,v in rows.items():
  need(digest_bytes(v["raw"].encode())==v["rawSHA"]==RAW_SHA[k],"raw "+k);e=json.loads(v["raw"]);need(e["state"]["receipt"]==v["request"] and "points" not in v["request"] and "originalOutput" not in v["request"],"durable numerical output")
  d=v["diagnostic"];need(not d["authoritative"] and not d["handoffAllowed"] and not d["physicalMeasurement"] and d["request"]==v["request"],"diagnostic scope")
  if k=="arbitrary":need(v["known"] is None,"arbitrary known")
  else:need(v["known"]["outputSHA"]==v["outputSHA"]==KNOWN[k] and v["request"]["ports"]==PORTS[k],"known/typed root")
 for node in (22,24):
  log=(folder/f"node{node}-tests.log").read_text();need(all(re.search(r"(?m)^# "+k+r" "+v+r"$",log) for k,v in (("tests","77"),("pass","77"),("fail","0"))),"node test receipt")
  j=load(folder/f"runtime-node{node}.json");need(j["pass"] and j["runtime"]==("v22.15.0" if node==22 else "v24.24.0"),"node version")
  need(j["terminalDetachRows"]==[{"mode":mode,"port":port,"beforeSHA":UNPLUG_SHA[port][0],"afterSHA":UNPLUG_SHA[port][1]} for mode in ("IV","CV") for port in PORTS[mode]],"independent exact six terminal detach hashes")
 expected={"node22":"0","node24":"0","parity22":"0","parity24":"0"};need(kv(folder/("runtime-status.txt" if complete else "runtime-execution-status.txt"))==(dict(expected,independent="0") if complete else expected),"runtime statuses")
 return rows
def image(p,row):
 need(p.is_file() and digest(p)==row["sha256"],"PNG bytes "+p.name)
 with Image.open(p) as im:need(im.format=="PNG" and im.width>0 and im.height>0,"PNG format")
def actual_folder(root,case,run,head,product,ref):
 folder=root/("equipment-09-02-v4-evidence-"+case);need(folder.is_dir(),"missing group "+case)
 inv=load(folder/"artifact-inventory.json");paths=rowmap(inv,lambda q:q["path"])
 for name,q in paths.items():
  p=pathlib.PurePosixPath(name);need(not p.is_absolute() and ".." not in p.parts,"inventory path")
  f=folder/name;need(f.is_file() and not f.is_symlink() and f.stat().st_size==q["bytes"] and digest(f)==q["sha256"],"inventory "+name)
 need(set(paths)=={str(x.relative_to(folder)) for x in folder.rglob("*") if x.is_file() and x.name!="artifact-inventory.json"},"inventory omitted bytes")
 f=kv(folder/"final-status.txt");s=kv(folder/"browser-status.txt");l=kv(folder/"lineage.txt");runner=kv(folder/"matrix-runner.txt")
 need(f=={"job_status":"success","run":run,"attempt":"1","sha":head,"ref":ref,"group":case},"final identity "+case)
 need(s["group"]==case and s["status"]=="0" and s["started"]<=s["finished"],"browser status "+case)
 need(l["head"]==head and l["base"]==BASE and l["product"]==product and l["product_tree"]==PRODUCT_TREE and l["prior_product"]==PRIOR_PRODUCT and l["prior_product_tree"]=="abb46b3627c651cdaa51980687be60ec737fc501" and l["prior_red"]=="1283ae66798fde29f1a551a89cb57110190b2e94" and l["prior_red_tree"]=="04356a2b40366521c8c9e006b63dc39dfefe0594" and l["ancestor_product"]=="b1006070168d1d448e504d98b081e3cb0d0a35a5" and l["ancestor_product_tree"]=="dddceef6f7cd06c84c0bab10a6907d37dd8c4fe6" and l["older_red"]=="74db775abf519cc2db162ed3161ef720f77830fe" and l["older_red_tree"]=="2a71f7d026dc018cccbd5b6f6724f93ac90e772f","lineage")
 need(load(folder/"event.json")=={"ref":ref,"before":"0"*40,"after":head,"created":True,"deleted":False,"forced":False},"event")
 need(runner["group"]==case and runner["run"]==run and runner["job"]=="qa" and runner["hostname"] and runner["runner_name"],"runner")
 rows=runtime(folder);plan=load(folder/"planned-metric.json");need(plan["pass"] and len(plan["rows"])==36,"plan")
 sub=folder/"browser";r=load(sub/"evidence.json")
 need(r["pass"] and r["revision"]==product and r["headfulRequested"] and r["scope"]=="raw-public-standalone-loopback-not-production","actual scope")
 need(not r["pageErrors"] and not r["browserFailures"] and all(x["expectedIntegrity"] and "Source digest mismatch" in x["text"] for x in r["consoleErrors"]),"actual errors")
 need(all(x["status"] in (200,304) for x in r["responses"]+r["browserResponses"]),"HTTP statuses")
 need(len(r["exactSourceRequests"])==len(r["pages"]) and all(all(n==x["entryCount"] for n in x["sourceRequestCounts"].values()) and len(x["sourceRequestCounts"])==8 for x in r["exactSourceRequests"]),"exact source requests")
 origin=r["entryURL"].split("/equipment-prototypes/")[0];need(origin.startswith("http://127.0.0.1:") and all(not x["url"].startswith(("http://","https://")) or x["url"].startswith(origin+"/") for x in r["browserRequests"]+r["browserResponses"]),"loopback")
 caps=rowmap(r["captures"],lambda x:x["file"]);need(set(caps)==EXPECTED_CAPTURES[case],"exact capture set "+case)
 for name,c in caps.items():
  image(sub/name,c);need(c["width"]>0 and c["height"]>0,"dimensions "+name)
 for a in r["actions"]:
  if a["kind"]=="source-ray":
   need(a["owner"]["inside"] and a["owner"]["canvas"] and [x["type"] for x in a["events"]]==["pointerdown","pointerup"] and all(x["trusted"] and x["target"] and x["primary"] for x in a["events"]),"actual source input")
  elif a["kind"]=="button":need(len(a["events"])==1 and a["events"][0]["trusted"] and a["events"][0]["target"],"actual accessible input")
  else:raise AssertionError("unknown action")
 return folder,sub,r,caps,rows,runner,plan
def validate_unplugs(r):
 rows=r["unplugWitnesses"];need([q["port"] for q in rows]==PORTS["IV"]+PORTS["CV"],"actual six ordered proximal disconnects")
 results=[]
 for q in rows:
  k=q["port"];module=q["module"];need(k in PORTS[module],"own typed module")
  before,after,a=q["before"],q["after"],q["rayAction"];s0=before["snapshot"];s1=after["snapshot"];x,y=s0["state"],s1["state"]
  need(before["raw"]==a["before"]["raw"] and after["raw"]==a["after"]["raw"] and json.loads(before["raw"])==s0 and json.loads(after["raw"])==s1,"actual canonical typed detach raw")
  need((digest_bytes(before["raw"].encode()),digest_bytes(after["raw"].encode()))==UNPLUG_SHA[k] and (q["beforeSHA"],q["afterSHA"])==UNPLUG_SHA[k],"exact independent terminal raw hashes")
  need(s1["journal"]==s0["journal"]+[{"seq":len(s0["journal"])+1,"type":"port","payload":k}] and s1["source"]==s0["source"] and y==dict(x,connected=[v for v in x["connected"] if v!=k]),"one own typed source event, no other change")
  h=a["hit"];last=after["lastInput"];need(a["target"]=="port_"+k and h["name"]==LEAD_NAMES[k] and h["action"]=="port:"+k and h["port"]==k and last["trusted"] and last["origin"]=="mouse" and last["hit"]["name"]==LEAD_NAMES[k] and last["hit"]["action"]=="port:"+k and last["hit"]["port"]==k and a["owner"]["inside"] and a["owner"]["canvas"],"actual first named source cable and trusted hit")
  need([p["type"] for p in a["events"]]==["pointerdown","pointerup"] and all(p["trusted"] and p["target"] and p["primary"] for p in a["events"]),"actual trusted proximal pointer")
  need(before["scene"]["view"]==after["scene"]["view"]=="ports" and before["scene"]["mode"]==after["scene"]["mode"]=="refined","same actual oblique view")
  need(x["mode"]==y["mode"]==module and x["phase"]==y["phase"]=="idle" and not x["power"] and not y["power"] and not x["probeDown"] and not y["probeDown"],"safe terminal reverse")
  m0,m1=before["metrics"],after["metrics"];need(m0["ports"][k]["visible"] and not m1["ports"][k]["visible"] and all(m0[key]==m1[key] for key in ("probeUUID","boardUUID","tipUUIDs","contactUUIDs","probeLocal","probeLiftM")),"same physical source fixture and lead")
  for port,old in m0["ports"].items():need(m1["ports"][port]==(dict(old,visible=False) if port==k else old),"only own source lead visibility")
  if k=="common":
   residual=max(abs(i-j) for i,j in zip(h["localPoint"],COMMON_OLD_POINT));need(residual==q["priorActualCommonResidualM"] and residual<1e-12,"exact old actual Common point without alternate target")
  results.append({"port":k,"module":module,"name":h["name"],"beforeSHA":q["beforeSHA"],"afterSHA":q["afterSHA"],"firstPhysicalPoint":h["localPoint"],"trustedPointerPoint":last["hit"]["localPoint"]})
 return results
def validate_case(case,sub,r,caps,rows,plan):
 metric=[];details={}
 if case in GROUPS:
  need(r["suite"]=="visual" and r["visualGroup"]==case and r["authorityGroup"] is None,"visual partition")
  for name,c in caps.items():
   a=c["audit"]["scene"];m,g,v=name[:-4].split("-",2);need(g==case and m in MODES and v in GROUPS[case] and a["mode"]==m and a["view"]==v,"capture mode")
   need((c["width"],c["height"])==(1600,1200) and a["drawingBuffer"]==[1600,1200],"native pixel dimensions")
   w=GROUPS[g][v];need(abs(a["right"]-a["left"]-w)<1e-12 and abs(a["top"]-a["bottom"]-w*.75)<1e-12,"metric span")
   need(a["renderer"]["version"].startswith("WebGL 2") and bool(a["renderer"]["renderer"]),"observed renderer")
   for d in (c["layoutBefore"],c["layoutAfter"]):
    need(d["client"]==d["backing"]==[1600,1200] and d["dpr"]==1 and d["scroll"]==[0,0] and d["canvas"]==dict(left=0,top=0,right=1600,bottom=1200,width=1600,height=1200,docLeft=0,docTop=0,docRight=1600,docBottom=1200),"integer actual canvas")
    need(len(d["hits"])==9 and all(x["owned"] for x in d["hits"]) and not any(x["overlap"] for x in d["adjacent"]),"canvas ownership")
   if g=="dark":need(a["background"]=="262725","dark canvas")
   if m=="refined":
    for text in {"panel":["MEAS.*"],"fixture":["PASSIVE COUPON FIXTURE*"],"ports":["FORCE","COMMON","LCUR","LPOT","HPOT","HCUR"],"rearModule":["FORCE","LCUR","LPOT","HPOT","HCUR"]}.get(v,[]):
     q=[x for x in a["labels"] if x["legend"]==text];need(len(q)==1 and q[0]["visible"] and q[0]["inside"] and q[0]["inkHeightPx"]>=12,"actual projected label "+text)
    if v in ("ports","rearModule"):
     p=[x for x in plan["rows"] if x["group"]==g and x["view"]==v and x["mode"]==m];need(len(p)==1,"exact planned projected label source")
     p=p[0];z=p["rearLabels"];need(z["printedSourceTriangles"]>100 and z["authoredOverlapCount"]==0,"original and authored glyph intersections")
     for key in ("position","target","projection","worldInverse"):need(max(abs(x-y) for x,y in zip(a[key],p[key]))<=1e-12,"actual matched camera for glyph projection")
     for l in z["labels"]:
      q=[x for x in a["labels"] if x["legend"]==l["legend"]];need(len(q)==1 and q[0]["visible"] and max(abs(x-y) for x,y in zip(q[0]["ndc"],l["centerNDC"]))<=1e-12 and l["originalGlyphTriangleIntersections"]==0,"actual glyph anchor "+l["legend"])
      if l["legend"]=="COMMON":need(l["fullyInside"]==q[0]["inside"]==(v=="ports"),"Common real wide vs close macro bounds")
      elif l["legend"] in ("FORCE","LCUR","LPOT","HPOT","HCUR","SLOT 7 · B1517A TRIAX*","SLOT 9 · B1520A CMU*"):need(l["fullyInside"] and q[0]["inside"],"actual port/slot full projection")
   metric.append(dict(group=g,view=v,mode=m,camera=a,file=name,sha256=c["sha256"]))
  need(len(r["comparisons"])==2*len(GROUPS[case]) and all(max(x["residual"].values())<=1e-12 for x in r["comparisons"]),"actual comparator residual")
 elif case=="narrow":
  need(r["suite"]=="visual" and r["visualGroup"]=="narrow" and len(r["narrow"])==4,"narrow scope")
  for q in r["narrow"][:3]:
   d=q["layout"];need(d["viewport"]==[390,844] and d["root"]==d["rootScroll"] and d["bodyScroll"]<=d["root"] and d["x"]==0 and len(q["events"])==1 and q["events"][0]["trusted"] and q["before"]["raw"]==q["after"]["raw"],"narrow exact touch")
  need(r["narrow"][-1]["action"]=="power" and r["narrow"][-1]["events"][0]["trusted"],"actual narrow operation")
 elif case=="normal":
  need(r["suite"]=="normal" and r["visualGroup"] is None and r["authorityGroup"] is None,"normal scope")
  groups=rowmap(r["groups"],lambda q:q["name"])
  for k,node in rows.items():
   q=groups[k+" exact request and diagnostic"]["audit"];need(q["raw"]==node["raw"] and q["snapshot"]["state"]["receipt"]==node["request"] and not q["diagnostic"]["authoritative"] and not q["diagnostic"]["handoffAllowed"],"browser canonical "+k)
   if k in KNOWN:
    f=sub/(k+"-known.json");need(digest(f)==KNOWN[k] and load(f)==q["diagnostic"]["originalOutput"],"actual full numerical bytes "+k)
    need(load(sub/(k+"-request.json"))==node["request"] and load(sub/(k+"-diagnostic.json"))==q["diagnostic"],"actual exported request/diagnostic")
    need(all(x.startswith("true,") for x in (sub/(k+"-diagnostic.csv")).read_text().splitlines()[1:]),"diagnostic CSV")
    final=groups[k+" exact reload"]["audit"];need((sub/(k+"-session.json")).read_text()==final["raw"] and digest_bytes(final["raw"].encode())==UNPLUG_SHA["common" if k=="IV" else "hcur"][1] and not final["snapshot"]["state"]["probeDown"] and not final["snapshot"]["state"]["power"] and final["snapshot"]["state"]["connected"]==[],"exact terminal return")
   else:need(caps["arbitrary-no-known-handoff.png"]["audit"]["knownArtifact"] is None,"arbitrary handoff")
  bad=groups["invalid 999999 ohm rejected before mutation"]["audit"];need(bad["snapshot"]["state"]["fixture"]["revision"]==1 and bad["raw"] is None,"invalid mutation")
  ports={a["hit"]["port"] for a in r["actions"] if a["kind"]=="source-ray" and a["target"].startswith("port_")};need(ports==set(PORTS["IV"]+PORTS["CV"]),"all six actual typed ports")
  details["actualUnplugs"]=validate_unplugs(r)
  need(len(r["probeWitnesses"])==5 and len(r["runWitnesses"])==3,"motion witnesses")
  timing=[validate_timing(w) for w in r["runWitnesses"]];details["minSourceRAFGapMs"]=min(x["maxSourceRAFGapMs"] for x in timing);details["minObserverRAFGapMs"]=min(x["maxObserverRAFGapMs"] for x in timing)
  for w in r["probeWitnesses"]+r["runWitnesses"]:
   need(len(w["frames"])>=2 and all(a["probe"]==w["initial"]["probeUUID"] and a["board"]==w["initial"]["boardUUID"] for a in w["frames"]),"same source body")
  need(len(r["charts"])==3,"actual chart evidence")
  for q in r["charts"]:
   f=sub/q["file"];image(f,q);need(pixel(f)==q["pixelSHA256"] and len(q["paths"])==1 and len(q["points"])==q["rows"] and all(x["visible"] and x["rect"]["w"]>0 and x["rect"]["h"]>0 for x in q["labels"]),"actual chart labels and trace")
   units={x["text"] for x in q["labels"]};need("Commanded bias (V)" in units and ("Ideal capacitance (nF)" in units or "Ideal signed current (mA)" in units),"actual chart units")
 elif case.startswith("authority-"):
  need(r["suite"]=="authority" and r["authorityGroup"]==case.removeprefix("authority-") and r["visualGroup"] is None,"authority scope")
  mounted=(sub/"mounted.json").read_text();e=json.loads(mounted);need(e["state"]["probeDown"] and e["state"]["power"] and e["state"]["connected"]==PORTS["IV"],"actual mounted source")
  groups=rowmap(r["groups"],lambda q:q["name"])
  def unknown(a):return a["unknown"] and not a["writable"] and not a["lease"] and a["scene"] is None and a["snapshot"] is None and a["diagnostic"] is None
  if case=="authority-raw":
   q=groups["first native lease before queued peer notification"]["extra"];need(q["before"]["events"]==q["after"]["events"]==0 and q["before"]["raw"] is None and q["peer"]==q["after"]["raw"]==mounted and q["writes"]==[] and q["after"]["canvas"]=="hidden" and q["after"]["powerDisabled"] and q["after"]["exportDisabled"],"first lease actual peer")
   need(unknown(caps["first-lease-peer-before-notification.png"]["audit"]) and unknown(caps["denied-startup.png"]["audit"]) and unknown(caps["actual-clear.png"]["audit"]),"real unknown/denied")
   for path in ("observation","trusted-click"):
    q=groups["live export denial "+path]["extra"];need(q["rawBefore"]==q["rawAfter"]==mounted and q["writes"]==q["downloads"]==[] and q["activated"] and q["domDisabled"] and unknown(q["after"]) and unknown(caps["live-export-denial-"+path+".png"]["audit"]),"actual denied path "+path)
    need(q["events"]==([] if path=="observation" else [{"trusted":True,"target":True,"enabledBefore":True,"rawBefore":mounted}]),"trusted direct denied export vs proactive observation")
   g=groups["actual native growing quota refusal"]["extra"];w=g["native"];need(w["capacity"]["hi"]-w["capacity"]["lo"]==1 and w["capacity"]["rejected"] and len(w["writes"])==1,"actual growing native saturation");wr=w["writes"][0];need(wr["nativeCalled"] and wr["result"]=="refused" and wr["errorName"]=="QuotaExceededError" and wr["before"]==wr["after"]==g["before"]["raw"]==g["after"]["raw"] and len(wr["attempt"])>len(wr["before"]) and not g["after"]["writable"],"actual native growing write failure")
   need((sub/"corrupt.utf16le.bin").read_bytes()==b"".join(x.to_bytes(2,"little") for x in [65,0,0xD800,66,0xDC00,13,10]),"exact corrupt UTF16")
   need(caps["explicit-repair.png"]["audit"]["raw"]==mounted and caps["explicit-repair.png"]["audit"]["writable"],"repair explicit")
   need(groups["verified first solver fetch only"]["extra"]["sourceSHA"]=="5a84a9f0e0cd027924a11e28a5b3c2766e0ad9c8fc28a27efa79b40779817011" and len(groups["verified first solver fetch only"]["extra"]["requests"])==1,"verified solver only")
   need(groups["same-length solver tamper refuses"]["extra"]["originalSHA"]!=groups["same-length solver tamper refuses"]["extra"]["tamperedSHA"],"tampered solver source")
  elif case=="authority-consent":
   need("wrong schema rejected before consent" in groups and "delayed file read stale authority refused" in groups,"malformed/stale input")
   for k in ("session","fixture","repair"):
    g=groups["peer direct exact readback before "+k];need(unknown(g["audit"]) and g["audit"]["raw"]==mounted and any(e["trusted"] and e["newValue"]==mounted for e in g["extra"]),"trusted peer before consent "+k)
    a=caps["peer-refusal-"+k+".png"]["audit"];need(unknown(a) and a["raw"]==mounted,"post affirmative exact "+k)
   need(sum(a["kind"]=="button" and a["selector"]=="#consent-accept" and a["events"][0]["trusted"] for a in r["actions"])==4,"trusted affirmative set")
  else:
   syn=r["syntheticHealthy"];need(syn["ownWrites"]==[] and syn["before"]["raw"]==syn["afterLoss"]["raw"]==syn["afterRestore"]["raw"] and syn["afterLoss"]["lease"] and syn["afterRestore"]["lease"],"synthetic raw/authority")
   for key in ("beforePNG","afterLossPNG","genuineRearPNG","afterRestorePNG"):
    q=syn[key];image(sub/q["file"],q);need(pixel(sub/q["file"])==q["pixelSHA256"],"synthetic pixel receipt")
   need(syn["beforePNG"]["pixelSHA256"]==syn["afterLossPNG"]["pixelSHA256"]!=syn["genuineRearPNG"]["pixelSHA256"]==syn["afterRestorePNG"]["pixelSHA256"],"same-camera synthetic pixels / distinct real camera")
   q=groups["actual native restore peer write before queued notification"]["extra"]["peer"];need(q["before"]["events"]==q["after"]["events"]==0 and q["before"]["trusted"] and q["after"]["trusted"] and not q["after"]["nativeLost"] and q["peer"]==q["after"]["raw"]==mounted and q["writes"]==[q["before"]["raw"]] and q["after"]["canvas"]=="hidden" and q["after"]["powerDisabled"] and q["after"]["exportDisabled"],"native restore peer pre-event")
   need(unknown(caps["restore-peer-before-notification.png"]["audit"]),"restore peer unknown")
   g=groups["actual interrupted probe settles exact durable endpoint"]["extra"];need(g["motion"]["before"]["raw"]==g["lost"]["raw"]==g["restored"]["raw"] and g["restored"]["metrics"]["probeUUID"]==g["motion"]["before"]["metrics"]["probeUUID"] and g["restored"]["metrics"]["probeLiftM"]==0,"actual interrupted probe")
   g=groups["actual GL held and restored"]["extra"];need(g["lost"]["raw"]==g["restored"]["raw"] and g["restored"]["checkpoint"]["phase"]=="held" and g["motion"]["events"]==[{"type":"webglcontextlost","trusted":True,"lost":True},{"type":"webglcontextrestored","trusted":True,"lost":False}],"actual trusted GL hold")
   g=groups["actual native full quota shrinking hold"]["extra"];details["nativeShrinkingHoldOutcome"]=validate_hold_record(g,False)
   g=groups["simulated exact hold quota exception with actual GL"]["extra"];need(validate_hold_record(g,True)=="refused","simulated hold fault")
   h=groups["simulated hold fault restored read-only"]["extra"];need(h["before"]["raw"]==h["after"]["raw"]==h["restored"]["raw"]==g["before"]["raw"] and h["restored"]["checkpoint"]["phase"]=="running" and not h["restored"]["writable"] and not h["restored"]["busy"] and h["restored"]["snapshot"]["state"]["receipt"] is None and h["events"]==[{"type":"webglcontextlost","trusted":True,"lost":True},{"type":"webglcontextrestored","trusted":True,"lost":False}],"simulated fault real restore remains exact read-only")
 details.update(captureCount=len(caps),actions=len(r["actions"]),actualGroups=len(r["groups"]),browser=r["browserVersion"])
 return metric,details
def main():
 ap=argparse.ArgumentParser();ap.add_argument("--phase",choices=["runtime","negative","union"],required=True);ap.add_argument("--out",type=pathlib.Path,required=True);ap.add_argument("--input",type=pathlib.Path);ap.add_argument("--run");ap.add_argument("--head");ap.add_argument("--product");ap.add_argument("--ref");ap.add_argument("--matrix");a=ap.parse_args();a.out.mkdir(parents=True,exist_ok=True);report={"phase":a.phase,"pass":False,"errors":[],"results":{}}
 try:
  if a.phase=="runtime":
   # Runtime step writes status after this check; build a zero status receipt
   # only by reading actual successful test/parity exit statuses in workflow.
   rows=runtime(a.out,complete=False);report["results"]["rawSHA"]={k:v["rawSHA"] for k,v in rows.items()}
  elif a.phase=="negative":report["results"]["negativeTests"]=negative()
  else:
   need(a.input and a.run and a.head and a.product and a.ref==REF and a.matrix,"union args");allrows=[];runner_names=[];hostnames=[]
   actual={x.name for x in a.input.iterdir() if x.is_dir()};expected={"equipment-09-02-v4-evidence-"+x for x in CASES};
   if actual!=expected:report["errors"].append({"missing":sorted(expected-actual),"extra":sorted(actual-expected)})
   for case in CASES:
    try:
     f,sub,r,caps,rows,runner,plan=actual_folder(a.input,case,a.run,a.head,a.product,a.ref);m,d=validate_case(case,sub,r,caps,rows,plan);allrows.extend(m);runner_names.append(runner["runner_name"]);hostnames.append(runner["hostname"]);report["results"][case]=d;shutil.copytree(f,a.out/case)
    except Exception as e:
     report["errors"].append({"case":case,"error":repr(e)})
     # Keep every existing original partial case in the union, even if red.
     f=a.input/("equipment-09-02-v4-evidence-"+case)
     if f.is_dir() and not (a.out/case).exists():shutil.copytree(f,a.out/case)
   need(a.matrix=="success","matrix did not pass");need(len(runner_names)==len(CASES) and len(set(hostnames))==len(CASES),"distinct hosted runner hosts")
   n,comparisons=metric_union(allrows);report["results"]["metric"]={"images":n,"comparisons":comparisons,"narrow":4,"negativeTests":negative()};need(not report["errors"],"group hold")
  report["pass"]=True
 except Exception as e:report["errors"].append({"error":repr(e)})
 finally:(a.out/(a.phase+"-independent-validation.json")).write_text(json.dumps(report,indent=2,allow_nan=False)+"\n")
 print(json.dumps(report,indent=2));raise SystemExit(0 if report["pass"] else 1)
if __name__=="__main__":main()
