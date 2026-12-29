#!/usr/bin/env python3
"""QA-only independent exact receipts/metric/provenance validator.
No production, physical instrument, Quest or calibration acceptance.
"""
import argparse,hashlib,json,math,sys
from pathlib import Path
from urllib.parse import urlparse
from PIL import Image
SOLVER="52e530e2aa90ed2492187b9bee2b722ca35e47fe4209e6150ec7ebd12f47537c"
CORPUS="e74d718f886ce9ae615162f62075057c98644a09c1bd5ef4232515efe8217b1c"
KEY="bts.instrument.02-10.current.v1"
PATH="/equipment-prototypes/02-10/current/"
# id, canonical SHA, source SHA, recipe SHA, known id/output, actual runtime outputs
CASES={
 "checkerboard-default":("39f03d6a425514fdc0ad1e418f42541d745a0faaa9654a6db7382ff9e3379c86","11cc710ac3f0fcc216fba1851740a9a2d4c193d3b41dd67832b1ad790a945f8f","0e264e303a1b6eb6b1663ddae28f2c3d38d2328c89e980f8f0f1df3d75be2480","checkerboard-ideal-default","5e3dc01231cfbc873cd7b2143e9a9ad9903d4fc809e5833519066847734b5e5b"),
 "upstream-default":("1a7d44e1e3ab6a2dee3f5faaeb1420c1d2fe473ea18f0919dd283eb982c26292","1fef6314dbf4687410b1cc7b2495a7eff7f76fb1646a475a4d9ef59e138afea2","0e264e303a1b6eb6b1663ddae28f2c3d38d2328c89e980f8f0f1df3d75be2480","02-01-upstream-ideal-default","f2b193c30616e5b15b03c027ff8d07f869fbeb2ad1306ca16286a073f4aa4429"),
 "ladder-default":("e31691b1547e9c46715281db6c88d1e0fb204b538301ce4efd1125beaa68c686","e500d09b97211cb42360607acfec88b244fd70a97a2fd394fd03e558112a30eb","265c75236945c579113c22b4e6ec0411c256a7e5f04005646dd48b7bed60a714","ladder-mack-default","59cca3e9563d6039f20fcdf09f747506a080fa055dfb0f09e1deb3315e5c1dfe"),
 "arbitrary-mack":("42596e27c202b253a56df0fa5fb33ffd91f061a8f76061004dddd50292ef9773","e500d09b97211cb42360607acfec88b244fd70a97a2fd394fd03e558112a30eb","1a52c22102ff066ced53ffe055c81e7a1018086e2d6f1dac438d7108eb1838b6",None,None),
 "sensitive-mack":("3811cc9cebf62f30ce13411a5ec87eab8394b31f12046935eb771d3c9839db0b","e500d09b97211cb42360607acfec88b244fd70a97a2fd394fd03e558112a30eb","3096e670ba56dcb4377278456bdd0bec14399d5b18752f98e3b4e57bc80f2a14",None,None)}
DIVERGENT={
 "v22.15.0":{"arbitrary-mack":("23f67ec8895b16cba8effc9669a6f02c93905d63eb326c74a11160b4fa5fcf5a",24,606.8128556306339,0),"sensitive-mack":("d88006603d71d4243fe9798f8cb3d1ee52d52c06c435f1f395ae9b30dcb7f4a4",42,0,1)},
 "v24.24.0":{"arbitrary-mack":("17dec7cbc52a3c135dacf0fce3a000ac68b3ac41b0850c561e68387779764bb0",24,606.812855630634,0),"sensitive-mack":("2d3bb5d10f14dbbef7cc57407ececd3f2cea1b3b46213ce404c0671dca9d41e8",36,2.2737367544323206e-13,0)}}
LEGACY=[{"runtime":"22.15.0","sha256":"1f8f8103f2eb7cb97e9652bfed25dc0df324ee8092088b74a93365017f7e6083","refused":True},{"runtime":"24.24.0","sha256":"7212a4584de6ef1be987ddc5f5b561b8b584139372a742fc64afb7bf6efd0a38","refused":True}]
STAGES=["transfer-in","predict","rinse","dry","transfer-out"]
NORMAL_CAPS={"01-normal-entry.png","02-same-input-wafer.png","03-prediction-result.png","04-local-roi-metric-detail.png","05-reloaded-terminal.png","06-recovered-unchanged.png","07-recovered-from-export.png","actual-checkerboard-default.png","actual-ladder-default.png","actual-sensitive-mack.png"}
AUTH_CAPS={"authority-denied-startup.png","authority-corrupt.png","authority-repaired.png","authority-explicit-legacy-repair.png","authority-explicit-source-replacement.png","authority-peer-consent-refused-session.png","authority-peer-consent-refused-repair.png","authority-peer-consent-refused-source.png","authority-real-clear.png","authority-clear-peer.png","authority-live-export-denial.png","authority-native-quota.png","authority-ingress-restored-checkpoint.png","authority-context-lost.png","authority-context-restored.png","authority-quota-context-lost.png","authority-tampered-source.png"}
def digest(raw):return hashlib.sha256(raw).hexdigest()
def filehash(p):return digest(p.read_bytes())
def unique(pairs):
 out={}
 for k,v in pairs:
  if k in out:raise ValueError("duplicate JSON key "+k)
  out[k]=v
 return out
def read_json_text(s):
 return json.loads(s,object_pairs_hook=unique,parse_constant=lambda x:(_ for _ in ()).throw(ValueError("nonfinite "+x)))
def read(p):return read_json_text(p.read_text(encoding="utf-8"))
def check(condition,msg): 
 if not condition:raise AssertionError(msg)
def expected_seat(a,side):
 # Derive with the exact pinned motion.mjs seats() binary64 expression, not a
 # decimal-rounded coordinate or tolerance; durable physical input supplies h.
 check(side in ("input","output"),"seat side")
 h=a["snapshot"]["state"]["source"]["sample"]["thicknessUm"]/2e6
 return [-.248 if side=="input" else .248,.06+h,.042]
def exact_raw(a):
 check(a["raw"] is not None and read_json_text(a["raw"])==a["snapshot"],"saved raw/snapshot mismatch")
def unknown(a):
 check(a["unknown"] and a["snapshot"] is None and a["scene"] is None and a["metrics"] is None and a["diagnostic"] is None and a["knownArtifact"] is None and not a["writable"] and not a["lease"],"state not fail-closed unknown")
def journal_one(before,after,kind):
 exact_raw(after)
 x=before["snapshot"]["journal"];y=after["snapshot"]["journal"]
 check(y[:-1]==x and len(y)==len(x)+1 and y[-1]["type"]==kind and y[-1]["seq"]==len(y),"wrong one event "+kind)
def receipt(r):
 check(r["schema"]=="bts.delta12aq.receipt.v2" and r["kind"]=="local-resist-diagnostic-request" and r["sourceSHA"]==SOLVER and r["materialRevision"]==r["parentRevision"] and not r["flags"]["diagnosticResultAuthoritative"] and not r["flags"]["materialRevisionChanged"],"noncanonical request flags")
 check(not any(k in r for k in ("prediction","grid","metrics","openPolygons","diagnosticCandidateRevision")),"runtime output in authority")
def diagnostic(d):
 check(d["schema"]=="bts.delta12aq.local-diagnostic.v2" and not d["authoritative"] and not d["handoffAllowed"] and d["runtimeDependent"] and d["sourceSHA"]==SOLVER and not d["materialRevisionChanged"] and not d["physicalHardware"],"incorrect diagnostic boundary")
def runtime(root):
 a=read(root/"runtime-node22.json");b=read(root/"runtime-node24.json")
 aa=root/"canonical-node22.json";bb=root/"canonical-node24.json"
 check(aa.read_bytes()==bb.read_bytes() and filehash(aa)==CORPUS,"five-case complete canonical raw bytes differ")
 canonical=read(aa);check(list(canonical)==list(CASES),"canonical inventory")
 for r,w in [(a,"v22.15.0"),(b,"v24.24.0")]:
  check(r["runtime"]==w and r["solver"]==SOLVER and r["legacy"]==LEGACY,"runtime/solver/legacy mismatch")
  check([x["id"] for x in r["cases"]]==list(CASES),"runtime inventory")
  for row in r["cases"]:
   name=row["id"];can,src,recipe_sha,known_id,out=CASES[name]
   check((row["canonicalSHA"],row["inputSHA"],row["recipeSHA"])==(can,src,recipe_sha),name+" source/request pins")
   raw=canonical[name];check(digest(raw.encode())==can,name+" exact canonical receipt hash")
   envelope=read_json_text(raw);s=envelope["state"];rr=s["receipt"];receipt(rr)
   check(envelope["schema"]=="bts.delta12aq.current.v2" and rr["input"]==s["source"] and rr["recipe"]==s["params"],name+" durable identity")
   if known_id:
    check(row["known"]=={"id":known_id,"output":out} and row["diagnosticSHA"]==out,name+" known exact")
   else:
    check(row["known"] is None and (row["diagnosticSHA"],row["openCells"],row["cell5ThicknessNm"],row["cell5Open"])==DIVERGENT[w][name],name+" actual divergent diagnostic")
 print("Two actual pinned Node runtimes, five exact canonical bytes, three exact known pins, two arbitrary denied, both legacy raws refused")
 return {"canonicalSHA":CORPUS,"runtimes":[a["runtime"],b["runtime"]],"cases":len(CASES)}
def safe_png(folder,name):
 check(isinstance(name,str) and Path(name).name==name and name.endswith(".png") and not name.startswith("."),"unsafe PNG name")
 p=folder/name;check(p.is_file() and not p.is_symlink(),"missing PNG "+name);return p
def verify_images(folder,result,expected):
 rows=result["captures"];names=[r["file"] for r in rows];check(len(names)==len(set(names)) and set(names)==expected,"actual PNG inventory mismatch "+folder.name)
 check({x.name for x in folder.glob("*.png")}==expected,"extraneous or missing actual image")
 for r in rows:
  p=safe_png(folder,r["file"]);check(filehash(p)==r["sha256"],"PNG byte hash mismatch "+p.name)
  with Image.open(p) as im:
   check(im.size==(r["width"],r["height"]) and im.format=="PNG","PNG dimensions/format "+p.name)
 return len(rows)
def renderer(a):
 v=a["scene"]["renderer"];check("WebGL 2" in v["version"] and isinstance(v["unmaskedRenderer"],str) and bool(v["unmaskedRenderer"]) and v["renderer"],"actual renderer not observed");return v
def browser_provenance(r,product,suite):
 check(r["pass"] and r["revision"]==product and r["suite"]==suite and r["scope"]=="raw-public-standalone-loopback-not-production" and r["headfulRequested"] and r["browserVersion"],"actual suite/revision/scope")
 u=urlparse(r["entryURL"]);check(u.scheme=="http" and u.hostname=="127.0.0.1" and u.port and u.path==PATH and not u.query and not u.fragment,"raw loopback entry URL")
 origin=f"http://127.0.0.1:{u.port}"
 check(r["browserRequests"] and r["browserResponses"] and r["navigations"] and not r["browserFailures"],"browser request provenance missing/failure")
 for row in r["browserRequests"]+r["browserResponses"]:
  a=urlparse(row["url"])
  if a.scheme in ("http","https"):check(a.scheme=="http" and a.netloc==u.netloc and row["method"]=="GET","external/non-GET actual URL")
  elif a.scheme=="blob":check(row["url"].startswith("blob:"+origin+"/"),"foreign blob origin")
  else:check(a.scheme in ("data","about"),"unexpected browser URL scheme")
 check(all(x["status"] in (200,304) for x in r["browserResponses"]) and all(x["status"] in (200,304) for x in r["responses"]),"actual HTTP response error")
 check(any(x["url"]==r["entryURL"] and x["status"]==200 for x in r["browserResponses"]) and any(x["url"]==r["entryURL"] for x in r["navigations"]),"actual entry response/navigation not observed")
 check(any(x["path"]=="/favicon.ico" and x["status"]==200 for x in r["responses"]),"actual server favicon response missing")
 # Chromium may issue favicon outside the page request event stream; the
 # actual loopback server path/status is authoritative for that resource.
 check(all(x["status"] in (200,304) for x in r["browserResponses"] if x["url"]==origin+"/favicon.ico"),"actual browser favicon response error")
 critical=[PATH+"app.mjs",PATH+"state.mjs",PATH+"session.mjs",PATH+"rig.mjs",PATH+"motion.mjs",PATH+"diagnostic.mjs",PATH+"historical-dry.glb","/equipment/02-10/delta12aq.glb","/equipment/02-10/solver.mjs","/equipment/02-01/example-result.json"]
 for name in critical:check(any(x["url"]==origin+name and x["status"]==200 for x in r["browserResponses"]),"missing actual source response "+name)
 check(not r["pageErrors"],"actual page errors")
 errors=r["consoleErrors"]
 if suite=="authority":check(len(errors)==1 and errors[0]["expectedIntegrity"] and "Source digest mismatch" in errors[0]["text"] and "/equipment/02-10/delta12aq.glb" in errors[0]["text"],"unexpected deliberate error receipt")
 else:check(not errors,"unexpected actual console errors")
 return {"entry":r["entryURL"],"requests":len(r["browserRequests"]),"responses":len(r["browserResponses"]),"serverResponses":len(r["responses"])}
def group(r,name):
 rows=[x for x in r["groups"] if x["name"]==name];check(len(rows)==1,"missing or duplicate actual group "+name);return rows[0]
def trusted_actions(r):
 count=0
 for row in r["actions"]:
  events=row["events"]
  if row["kind"]=="source-ray":
   check([x["type"] for x in events]==["pointerdown","pointerup"] and all(x["trusted"] and x["target"] and x["primary"] and x["button"]==0 and x["pointerType"]=="mouse" for x in events) and row["owner"]["inside"] and row["owner"]["canvas"],"untrusted source ray")
   check(all(abs(x["x"]-row["projection"]["x"])<=1 and abs(x["y"]-row["projection"]["y"])<=1 for x in events),"actual projected ray coordinate mismatch")
   if row["hit"]["action"] is None:check(row["before"]["raw"]==row["after"]["raw"],"passive ray changed state")
   count+=1
  elif row["kind"] in ("button","trusted-setting"):
   check(len(events)==1 and events[0]["target"] and events[0]["trusted"] and events[0]["type"]==("click" if row["kind"]=="button" else "change"),"untrusted actual operator event")
  else:raise AssertionError("unknown input witness")
 return count
def frames(w):
 f=w["frames"];check(len(f)>=2 and all(x["timestamp"]<y["timestamp"] and x["observed"]<=y["observed"] for x,y in zip(f,f[1:])),"actual passive frame chronology")
 return f
def known_bytes(folder,name,case,a):
 c=CASES[case];k=a["knownArtifact"];check(k=={"id":c[3],"input":c[1],"recipe":c[2],"output":c[4],"solver":SOLVER},"actual known full-byte receipt")
 p=folder/name;check(filehash(p)==c[4] and read(p)["schema"]=="bts.lithography.developed-resist.v1","actual exact known artifact")
def normal(root,product):
 folder=root/"normal-browser";r=read(folder/"evidence.json");p=browser_provenance(r,product,"normal")
 check(verify_images(folder,r,NORMAL_CAPS)==10,"normal actual screenshots")
 check(trusted_actions(r)==12,"missing or extra actual source rays")
 expected_rays=[("power","power"),("door_grip","door"),("dockInput","dockInput"),("dockOutput","dockOutput"),("input_tray","load"),("door_grip","door"),("programPredict","programPredict"),("start_button","start"),("ack","ack"),("door_grip","door"),("wafer_substrate","wafer"),("door_grip","door")]
 check([(x["target"],x["hit"]["action"]) for x in r["actions"] if x["kind"]=="source-ray"]==expected_rays,"actual source ray sequence")
 w=r["motionWitness"];f=frames(w);uid=w["initial"]["waferUUID"];t=w["terminal"];exact_raw(t)
 check(all(x["uuid"]==uid and x["position"] is not None for x in f) and t["metrics"]["waferUUID"]==uid and t["metrics"]["waferLocal"]==expected_seat(t,"output") and not t["busy"],"same wafer actual terminal")
 observed=list(dict.fromkeys(x["last"]["phase"] for x in f if x["last"] and x["last"]["kind"]=="stage"))
 check(observed==w["observedStages"]==STAGES and [e["payload"]["from"] for e in t["snapshot"]["journal"] if e["type"]=="advance"]==STAGES,"actual stage sequence")
 gap=max(y["timestamp"]-x["timestamp"] for x,y in zip(f,f[1:]));check(gap==w["maxActualFrameGapMs"] and gap>=1000,"actual low-frame gap")
 check(any(x["busy"] and math.dist(x["position"],f[0]["position"])>.002 for x in f),"actual wafer movement absent")
 s=t["snapshot"]["state"];rr=s["receipt"];receipt(rr);diagnostic(t["diagnostic"])
 check(rr["sampleId"]=="WAFER-MA6-001" and rr["materialRevision"]==2 and t["diagnostic"]["diagnosticCandidateRevision"]==3 and t["diagnostic"]["metrics"]["openCells"]==695 and len(t["diagnostic"]["grid"]["dose"])==6400 and rr["input"]==s["source"] and rr["recipe"]==s["params"],"upstream exact local numerical request")
 check(t["diagnostic"]["grid"]["dose"]==rr["input"]["grid"]["values"] and t["diagnostic"]["input"]["mask"]==rr["input"]["mask"],"upstream exact ROI/mask")
 check(read(folder/"portable-request.json")==rr and read(folder/"current-runtime-diagnostic.json")==t["diagnostic"],"portable request or diagnostic download mismatch")
 csv=(folder/"local-grid.csv").read_text().splitlines();check(len(csv)==6401 and csv[0]=="diagnostic_only,x_mm,y_mm,dose_mJ_cm2,remaining_nm,open" and all(x.startswith("true,") for x in csv[1:]),"diagnostic CSV scope")
 for w,label in zip(r["dockWitnesses"],["cassetteInput","cassetteOutput"],strict=True):
  f=frames(w);check(w["target"]==label and w["terminal"]["metrics"][label+"UUID"]==w["initial"][label+"UUID"] and w["terminal"]["metrics"][label+"Local"][2]==.042 and any(x["busy"] and x["last"] and x["last"]["kind"]=="handling" and x["last"][label+"Local"][2]>.05 for x in f),"actual cassette same-node motion "+label)
 for name,visible in [("ingressWitness",True),("egressWitness",False)]:
  w=r[name];f=frames(w);t=w["terminal"];check(t["metrics"]["waferUUID"]==w["initial"]["waferUUID"]==uid and t["metrics"]["waferVisible"]==visible and any(x["busy"] and x["last"] and x["last"]["kind"]=="handling" and x["position"][2]>.05 for x in f),"actual same-wafer "+name)
  check(t["snapshot"]["journal"][-1]["type"]==("load" if visible else "unload"),"wrong durable handling event")
 for case,name,gn in [("upstream-default","pinned-upstream-dry-numerical.json","exact pinned upstream runtime full-byte proof"),("checkerboard-default","pinned-checkerboard-default.json","exact full-byte known case checkerboard-default"),("ladder-default","pinned-ladder-default.json","exact full-byte known case ladder-default")]:
  known_bytes(folder,name,case,group(r,gn)["audit"])
 a=group(r,"arbitrary sensitive live diagnostic, no known handoff")["audit"];receipt(a["snapshot"]["state"]["receipt"]);diagnostic(a["diagnostic"])
 check(a["knownChecked"] and a["knownArtifact"] is None and read(folder/"sensitive-mack-current-runtime-diagnostic.json")==a["diagnostic"],"arbitrary browser diagnostic incorrectly qualified")
 dry=read(folder/"dry-returned-session.json");check(dry["state"]["receipt"] is None and dry["state"]["returned"]["revision"]==2,"dry hold/recovery changed material")
 q=group(r,"explicit exact full session restore")["audit"];check((folder/"terminal-session.json").read_text()==q["raw"],"actual exported session restore mismatch")
 p.update(renderer=renderer(r["captures"][0]["audit"]),screens=10,actualMaxFrameGapMs=gap,browserSensitive={"openCells":a["diagnostic"]["metrics"]["openCells"],"cell5ThicknessNm":a["diagnostic"]["grid"]["thicknessNm"][5],"cell5Open":a["diagnostic"]["grid"]["open"][5]})
 print("Actual normal: exact upstream, 3 known full-byte dry numerical outputs, arbitrary no handoff, genuine same-source motion and low-frame stages, exact restore")
 return p
def metric_layout(d):
 check(d["canvas"]==dict(left=0,top=0,right=1600,bottom=1200,width=1600,height=1200,docLeft=0,docTop=0,docRight=1600,docBottom=1200),"actual canvas rect")
 check(d["client"]==d["backing"]==[1600,1200] and d["css"]==["1600px","1200px"] and d["dpr"]==1 and d["scroll"]==[0,0],"actual metric pixels")
 check(len(d["hits"])==9 and all(x["owned"] for x in d["hits"]) and not any(x["overlap"] for x in d["adjacent"]),"actual canvas ownership/overlay")
def residual(a,b):
 keys=["position","target","projection","worldInverse"]
 return {k:max(abs(x-y) for x,y in zip(a[k],b[k],strict=True)) for k in keys}
VISUAL_GROUPS=("broad","closed-macro","cutaway-macro","dark","narrow")
NARROW_CAPS={"narrow-source.png","narrow-prior.png","narrow-refined.png","narrow-operated.png"}
def partition_inventory(planned,records):
 check(set(records)==set(VISUAL_GROUPS) and len(records)==5,"missing or extra visual partition")
 expected={g:{name for name,q in planned.items() if q["set"]==g} if g!="narrow" else NARROW_CAPS for g in VISUAL_GROUPS}
 check([len(expected[g]) for g in VISUAL_GROUPS]==[15,15,15,3,4],"planned visual coverage")
 all_names=[];all_pairs=[]
 for g in VISUAL_GROUPS:
  x=records[g];names=[r["file"] for r in x["captures"]];pairs=[(r["set"],r["view"],r["mode"]) for r in x["cameraComparisons"]]
  check(x["visualGroup"]==g and len(names)==len(set(names)) and set(names)==expected[g],"missing, duplicate or foreign visual capture "+g)
  wanted={(q["set"],q["view"],q["mode"]) for q in planned.values() if q["set"]==g and q["mode"] in ("prior","refined")}
  check(len(pairs)==len(set(pairs)) and set(pairs)==wanted,"missing, duplicate or foreign matched pair "+g)
  all_names+=names;all_pairs+=pairs
 check(len(all_names)==len(set(all_names))==52 and set(all_names)==set(planned)|NARROW_CAPS,"visual exhaustive unique coverage")
 check(len(all_pairs)==len(set(all_pairs))==32,"visual exhaustive unique matched pairs")
 return expected
def partition_negative_tests(planned):
 # Pure structural fixture only; no screenshots, evidence or browser assertions
 # are manufactured. Actual visual() separately checks every real image/pose.
 import copy
 good={g:{"visualGroup":g,"captures":[{"file":name} for name,q in planned.items() if q["set"]==g] if g!="narrow" else [{"file":name} for name in sorted(NARROW_CAPS)],"cameraComparisons":[{"set":q["set"],"view":q["view"],"mode":q["mode"]} for q in planned.values() if q["set"]==g and q["mode"] in ("prior","refined")]} for g in VISUAL_GROUPS}
 partition_inventory(planned,good)
 mutations=[("missing group",lambda x:x.pop("dark")),("missing capture",lambda x:x["broad"]["captures"].pop()),("duplicate capture",lambda x:x["broad"]["captures"].append(x["broad"]["captures"][0])),("foreign capture",lambda x:x["dark"]["captures"].__setitem__(0,x["broad"]["captures"][0])),("nonmatched pair",lambda x:x["closed-macro"]["cameraComparisons"][0].__setitem__("view","wrong-view")),("duplicate pair",lambda x:x["broad"]["cameraComparisons"].append(x["broad"]["cameraComparisons"][0])),("misdeclared group",lambda x:x["dark"].__setitem__("visualGroup","broad"))]
 for name,mutate in mutations:
  x=copy.deepcopy(good);mutate(x)
  try:partition_inventory(planned,x)
  except AssertionError:continue
  raise AssertionError("partition negative test unexpectedly accepted "+name)
 print("Pure visual exhaustive partition inventory: 7 negative missing/duplicate/foreign cases rejected")
 return len(mutations)
def timing_check(folder,r,g):
 records=[read_json_text(x) for x in (folder/"stage-timing.jsonl").read_text().splitlines()]
 check(records and records[0]["operation"]==g and records[0]["stage"]=="suite-start" and records[-1]["operation"]==g and records[-1]["stage"]=="suite-checks-complete","missing actual timing boundary "+g)
 times=[x["elapsedSeconds"] for x in records]
 check(all(math.isfinite(x) and x>=0 for x in times) and all(a<=b for a,b in zip(times,times[1:])) and times[-1]<=900,"invalid actual elapsed timing "+g)
 for row in r["captures"]:
  name=row["file"].removesuffix(".png");actual=[x["stage"] for x in records if x["operation"]==name]
  check(actual==["start","layout-ready","two-real-frames","before-png","png-written","checks-complete"],"missing actual per-capture timings "+name)
 return times[-1]
def visual(root,product):
 plan=read(root/"planned-metric.json")
 check(plan["pass"] and len(plan["planned"])==48 and not plan["errors"] and plan["details"]==78,"pure projection preflight")
 planned={x["file"]:x for x in plan["planned"]}
 check(len(planned)==48,"duplicate planned visual pose")
 negatives=partition_negative_tests(planned)
 records={g:read(root/("visual-browser-"+g)/"evidence.json") for g in VISUAL_GROUPS}
 check({x.name for x in root.glob("visual-browser-*") if x.is_dir()}=={"visual-browser-"+g for g in VISUAL_GROUPS},"unexpected visual partition folder")
 expected=partition_inventory(planned,records)
 actual={};rows={};owners={};provenance={};elapsed={};baselines={}
 for g,r in records.items():
  folder=root/("visual-browser-"+g);provenance[g]=browser_provenance(r,product,"visual");elapsed[g]=timing_check(folder,r,g)
  check(verify_images(folder,r,expected[g])==len(expected[g]),"actual visual image count "+g)
  check(trusted_actions(r)==(1 if g=="cutaway-macro" else 0),"actual passive fascia ray partition "+g)
  if g!="narrow":
   b=r["metricBaseline"];exact_raw(b);check(b["checkpoint"]=={"phase":"idle","custody":"outside","sequence":5,"receipt":False} and b["writable"] and b["lease"] and not b["busy"],"visual baseline authority")
   check([e["type"] for e in b["snapshot"]["journal"]]==["power","door","dockInput","dockOutput","door"],"visual baseline operations")
   baselines[g]=b
   for c in r["captures"]:
    a=c["audit"];check(a["raw"]==b["raw"] and a["snapshot"]==b["snapshot"] and a["metrics"]["waferUUID"]==b["metrics"]["waferUUID"] and a["metrics"]["cassetteInputUUID"]==b["metrics"]["cassetteInputUUID"] and a["metrics"]["cassetteOutputUUID"]==b["metrics"]["cassetteOutputUUID"],"visual within-partition custody changed "+c["file"])
  for c in r["captures"]:rows[c["file"]]=c;owners[c["file"]]=g
 check(len(rows)==52 and len({b["raw"] for b in baselines.values()})==1,"partitions differ in exact durable fixture")
 for name,q in planned.items():
  row=rows[name];v=row["audit"]["scene"];check(row["width"]==1600 and row["height"]==1200,"metric PNG dimensions")
  metric_layout(row["layoutBefore"]);metric_layout(row["layoutAfter"])
  check(v["view"]==q["view"] and v["mode"]==q["mode"] and v["cut"]==q["cut"] and v["zoom"]==1 and v["drawingBuffer"]==[1600,1200],"actual metric fixed pose")
  check(row["audit"]["writable"]==(q["mode"]=="refined" and not q["cut"]),"actual comparator operation authority")
  check(all(abs(v[k]-q["camera"][k])<=1e-12 for k in ("left","right","top","bottom")) and max(residual(v,q["camera"]).values())<=1e-12,"actual vs planned matrix")
  check(v["background"]==("262725" if q["set"]=="dark" else "e7e0d4"),"actual theme background")
  renderer(row["audit"]);key=(q["set"],q["view"],q["mode"]);actual[key]=v
  check(owners[name]==q["set"],"matched pair mixed separate browser partition")
  if q["mode"]=="refined":
   for label in {"fascia":["12 AQ   /   SUSS MicroTec"],"panel":["HOLD*","START*","STOP*"],"rearService":["SERVICE PANEL*"]}.get(q["view"],[]):
    labs=[x for x in v["labels"] if x["legend"]==label];check(len(labs)==1 and labs[0]["inside"] and labs[0]["inkHeightPx"]>=14,"actual relevant label projection "+label)
 seen=set()
 for g,r in records.items():
  for x in r["cameraComparisons"]:
   k=(x["set"],x["view"],x["mode"]);check(k not in seen and k in actual and k[0]==g and k[2] in ("prior","refined"),"actual comparator pair")
   seen.add(k);v=residual(actual[(k[0],k[1],"source")],actual[k]);check(v==x["residuals"] and max(v.values())<=1e-12,"actual matched matrix residual")
 check(len(seen)==32,"missing actual comparator pair")
 cut=records["cutaway-macro"];ray=[x for x in cut["actions"] if x["kind"]=="source-ray"];check(len(ray)==1 and ray[0]["target"]=="DETAIL / plain family identity" and ray[0]["hit"]["name"]==ray[0]["target"] and ray[0]["hit"]["action"] is None,"actual passive authored fascia target")
 group(cut,"passive authored fascia ray refuses action")
 dark=records["dark"];t=dark["themeWitness"];check(t["before"]["raw"]==t["after"]["raw"]==baselines["dark"]["raw"] and t["before"]["scene"]["background"]=="e7e0d4" and t["after"]["scene"]["background"]=="262725","actual trusted dark witness")
 for mode in ("source","prior","refined"):
  a=group(dark,"normal restored "+mode)["audit"];check(a["scene"]["mode"]==mode and a["raw"]==baselines["dark"]["raw"],"normal layout restore")
 r=records["narrow"]
 check(len(r["touchWitnesses"])==5,"actual trusted narrow touch witness inventory")
 for x in r["touchWitnesses"]:
  check(len(x["events"])==1 and x["events"][0]["trusted"] and x["events"][0]["target"] and x["events"][0]["type"]=="click","untrusted narrow touch")
  if x["kind"]=="mode":check(x["before"]["raw"]==x["after"]["raw"] and x["after"]["scene"]["mode"]==x["name"],"narrow comparison touch mutation")
  else:journal_one(x["before"],x["after"],x["name"])
 for name in ["390px source","390px prior","390px refined","390px trusted touch controls"]:
  d=group(r,name)["layout"];check(d["viewport"]==[390,844] and d["root"]==d["rootScroll"] and d["bodyScroll"]<=d["root"] and d["x"]==0,"actual narrow overflow")
 print("Actual visual: all 48 fixed integral metric PNG and 32 independently rederived actual pairs, 4 genuine narrow captures across five strict partitions")
 return {"partitions":provenance,"elapsedSeconds":elapsed,"partitionNegativeTests":negatives,"renderer":renderer(rows["refined-broad-whole.png"]["audit"]),"screens":52,"metric":48,"narrow":4,"pairs":32}
def authority(root,product,repo):
 folder=root/"authority-browser";r=read(folder/"evidence.json");p=browser_provenance(r,product,"authority")
 check(verify_images(folder,r,AUTH_CAPS)==17,"actual authority image inventory");trusted_actions(r)
 mounted=(folder/"mounted-exact.json").read_text();m=read_json_text(mounted);rows={x["file"]:x["audit"] for x in r["captures"]}
 for name in ["authority-denied-startup.png","authority-real-clear.png","authority-clear-peer.png","authority-live-export-denial.png"]:unknown(rows[name])
 check(group(r,"denied startup exact prior raw")["extra"]["actualPriorReadback"]==mounted and group(r,"live export denial exact prior raw")["extra"]["actualPriorReadback"]==mounted,"denied exact prior storage proof")
 q=group(r,"actual exact corrupt UTF16 forensic")["extra"];raw=b"".join(x.to_bytes(2,"little") for x in q["units"]);check((folder/"corrupt-exact.utf16le.bin").read_bytes()==raw and len(raw)==q["bytes"] and digest(raw)==q["sha256"],"exact corrupt code units")
 legacy=read(repo/"tests/fixtures/equipment-02-10-legacy-v1-runtime-edge.json")["cases"][0]
 q=group(r,"actual exact legacy V1 forensic")["extra"];raw=legacy["raw"].encode("utf-16le",errors="surrogatepass")
 check(q["legacySHA"]==LEGACY[0]["sha256"] and digest(legacy["raw"].encode())==q["legacySHA"] and (folder/"legacy-v1-exact.utf16le.bin").read_bytes()==raw and len(raw)==q["bytes"] and digest(raw)==q["sha256"],"exact actual legacy UTF16")
 for name in ["authority-repaired.png","authority-explicit-legacy-repair.png"]:check(rows[name]["raw"]==mounted and rows[name]["snapshot"]==m and rows[name]["writable"],"explicit repair exact V2")
 for field,value in [("schema","bts.lithography.developed-resist.v1"),("sampleId","   ")]:
  g=group(r,"malformed optical input refused before consent "+field);b=g["extra"]["before"];a=g["audit"]
  check(g["extra"]["malformedField"]==field and g["extra"]["malformedValue"]==value and not g["extra"]["consentOpen"] and b["raw"]==a["raw"] and b["snapshot"]==a["snapshot"] and a["writable"],"malformed source mutation/consent")
 for kind in ("session","repair","source"):
  before=group(r,"peer exact readback / observed read-only before affirmative "+kind);a=before["audit"];unknown(a);x=before["extra"]
  check(x["peerRaw"]==a["raw"]==mounted and any(e["key"]==KEY and e["trusted"] and e["newValue"]==mounted for e in x["events"]),"actual peer readback/storage event")
  check(len(x["syntheticAffirmative"])==1 and not x["syntheticAffirmative"][0]["trusted"],"synthetic consent acceptance not refused")
  after=group(r,"trusted affirmative refused after peer drift "+kind);unknown(after["audit"]);x=after["extra"];affirm=x["affirmative"]
  check(x["peerRaw"]==after["audit"]["raw"]==mounted and affirm["before"]["unknown"] and not affirm["before"]["lease"] and affirm["after"]["raw"]==mounted and len(affirm["events"])==1 and affirm["events"][0]["trusted"] and affirm["events"][0]["target"] and affirm["selector"]=="#consent-accept","actual post-peer trusted affirmative changed raw")
 # Actual native quota and context event receipts, not synthetic authority.
 quota=group(r,"native quota old state exact");check(quota["extra"]["hi"]==quota["extra"]["lo"]+1 and not quota["audit"]["writable"] and not quota["audit"]["unknown"],"actual quota witness")
 qr=[x for x in r["actions"] if x["kind"]=="button" and x["selector"]=='button[data-act="door"]' and "quota" in x["after"]["status"].lower()]
 check(len(qr)==1 and qr[0]["before"]["raw"]==qr[0]["after"]["raw"],"quota raw changed")
 g=group(r,"actual interrupted ingress exact durable checkpoint");x=g["extra"];a=g["audit"]
 witness=r["interruptedIngress"];before=witness["before"];lost=witness["lost"];restored=witness["restored"];load=witness["load"]
 journal_one(load["before"],load["after"],"load")
 check(len(load["events"])==1 and load["events"][0]["trusted"] and load["events"][0]["target"] and load["events"][0]["type"]=="click","interrupted ingress trusted load")
 check(x["before"]==before and x["lost"]==lost and witness["events"]==x["events"]==[{"type":"webglcontextlost","trusted":True,"lost":True},{"type":"webglcontextrestored","trusted":True,"lost":False}] and witness["lostEvents"]==x["events"][:1],"interrupted ingress actual event receipts")
 check(before["raw"]==lost["raw"]==restored["raw"]==a["raw"]==load["after"]["raw"] and before["snapshot"]==lost["snapshot"]==restored["snapshot"]==a["snapshot"] and all(q["snapshot"]["journal"][-1]["type"]=="load" for q in (before,lost,restored,a)),"interrupted ingress exact raw checkpoint")
 check(before["writable"] and before["lease"] and before["busy"] and before["scene"] is not None and not lost["writable"] and lost["lease"] and lost["scene"] is None and lost["metrics"] is None and not lost["busy"] and restored["writable"] and restored["lease"] and not restored["busy"] and restored["scene"] is not None and a["writable"] and a["lease"] and not a["busy"],"interrupted ingress real lease and context")
 expected=expected_seat(before,"input");check(witness["expectedLocal"]==x["expectedLocal"]==expected and restored["metrics"]["waferUUID"]==a["metrics"]["waferUUID"]==before["metrics"]["waferUUID"] and restored["metrics"]["waferLocal"]==a["metrics"]["waferLocal"]==expected and restored["metrics"]["waferVisible"] and a["metrics"]["waferVisible"],"interrupted ingress exact seat / visibility")
 g=group(r,"actual context loss hold and restore");x=g["extra"];a=g["audit"]
 check(x["events"]==[{"type":"webglcontextlost","trusted":False,"lost":False},{"type":"webglcontextlost","trusted":True,"lost":True},{"type":"webglcontextrestored","trusted":True,"lost":False}],"actual GL event trust")
 journal_one(x["before"],x["lost"],"hold");check(a["raw"]==x["lost"]["raw"] and a["scene"] is not None and a["writable"],"actual context restoration receipt")
 g=group(r,"actual quota + GL failed durable hold exact prior");x=g["extra"];a=g["audit"]
 check(x["events"]==[{"trusted":True,"lost":True}] and x["before"]["raw"]==a["raw"] and x["before"]["snapshot"]==a["snapshot"] and a["snapshot"]["journal"][-1]["type"]=="start" and not a["writable"] and a["scene"] is None,"false quota hold or stale context")
 g=group(r,"stale async source import refused");check(g["extra"]["exactRawBeforeAsyncRelease"]==g["audit"]["raw"],"stale async source overwrote")
 g=group(r,"tampered verified source no writer or overwrite");check(g["extra"]["exactSeed"]==g["audit"]["raw"]==mounted and g["audit"]["snapshot"] is None and not g["audit"]["lease"],"tampered source acquired authority")
 p.update(screens=17,peerConsentCases=3,legacySHA=LEGACY[0]["sha256"],renderer=renderer(rows["authority-repaired.png"]))
 print("Actual authority: exact V1/corrupt bytes, malformed source pre-consent, three peer drift trusted affirmative refusals, genuine context/quota/ingress preservation")
 return p
def main():
 ap=argparse.ArgumentParser();ap.add_argument("--out",type=Path,required=True);ap.add_argument("--repo",type=Path,required=True);ap.add_argument("--product",required=True);ap.add_argument("--phase",choices=["runtime","browser","partition"],required=True);args=ap.parse_args()
 root=args.out;errors=[];results={}
 tasks={"runtime":lambda:runtime(root)} if args.phase=="runtime" else ({"partition":lambda:{"negativeTests":partition_negative_tests({x["file"]:x for x in read(root/"planned-metric.json")["planned"]})}} if args.phase=="partition" else {"normal":lambda:normal(root,args.product),"visual":lambda:visual(root,args.product),"authority":lambda:authority(root,args.product,args.repo)})
 for name,fn in tasks.items():
  try:results[name]=fn()
  except Exception as e:errors.append({"suite":name,"error":repr(e)});print(name,repr(e),file=sys.stderr)
 result={"pass":not errors,"phase":args.phase,"product":args.product,"results":results,"errors":errors}
 (root/(args.phase+"-independent-validation.json")).write_text(json.dumps(result,indent=2,allow_nan=False)+"\n")
 if errors:raise SystemExit(1)
if __name__=="__main__":main()
