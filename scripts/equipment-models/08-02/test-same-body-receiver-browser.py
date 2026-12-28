"""Actual isolated Chrome fixture for the single accepted teaching body.
Only one true native Storage Remove after disposable seed; no v2 custody.
"""
import argparse
import collections
import hashlib
import http.server
import importlib.util
import json
import math
import mimetypes
import os
from pathlib import Path
import subprocess
import threading
import time
import traceback
from urllib.parse import urlsplit

ROOT=Path(__file__).resolve().parents[3]
FIXTURE="tests/browser-fixtures/08-02-12-01"
QA="/__qa-handoff__/"
HOME=QA+"home"
PEER=QA+"peer"
KEY="bts.instrument.08-02.session.v2"
ARCHIVE="tests/fixtures/equipment-08-02-stereo-source-envelope.json"
ARCHIVE_SHA="73d712a1d2a7ebaac6d621094f9a0d0ad3f08828619fae707cf1e053d8badc16"
MOUNTED_SHA="c2eedcf52c566162d8e60d5fb01f5ea846dd983cdd75658628c11ce6e7cc5d98"
REMOVED_SHA="4e23cc71d52cfc2d52bf7669cfa790cfeff980a1fdae48ec5d084c380188de50"
GEOMETRY_SHA="9427bd8903694a0f491b680296e5e4aa0d4176a2326cff9d41fc2ba7a2e6d4b1"
SOURCE_BASE="public/equipment-prototypes/08-02/current/"
SOURCE_V12="/equipment-revised/12-01/ZEISS-Discovery-V12-Interactive.html"
SOURCE_08="/equipment-prototypes/08-02/"
WORKING="/simulations/crystal-palace/working-models/12-01.glb.gz"
WORKING_SHA="30325c06e9ab44ef868d1bc4667421ef641675831f5703a8e676f0d8efdc8563"
V12_STOCK="tests/browser-fixtures/12-01/"
V12_PLACEMENT_SHA="fa0b55243a86aee98a32280808bb5952e7c1cfa11009ca23a23af55c8a44124d"
THREE={
 "node_modules/three/build/three.module.js":"d835eab0b3bca3fdfd51e2ce7d06911f4a089b08db73cc3cd70fe5e3005a623f",
 "node_modules/three/build/three.core.js":"283be43b2229e15f46dac84cd19354ede5f06cac7ffb185e765cfcfb2c1eec90",
 "node_modules/three/examples/jsm/loaders/GLTFLoader.js":"a2d45c28c56774cc789b99154e914c34db3197f9ea2b89fee27600cc2509b14f",
 "node_modules/three/examples/jsm/utils/BufferGeometryUtils.js":"fda7e946b8e0b5ab39b779206589e7a1079a22eb24efb89d7223e03fdfb1f751",
 "node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js":"c1b7c9bd2cddff2e3f3a0723f618a3d364a47450e3d25771d21faed88410bec8"}
# Baseline public modules MUST remain byte exact and are not the QA projection.
BASE_NATIVE_GIT="9fa2d9465f357ac36b834d562b371b136de8d349"
BASE_RECEIVER_GIT="2bd73d96aec48b2cf438b66a5f27301a334bfe6e"
def sha(b):return hashlib.sha256(b).hexdigest()
def git(b):return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
def u16(s):return sha(s.encode("utf-16-le"))
def save_json(path,value):path.write_text(json.dumps(value,ensure_ascii=False,allow_nan=False,indent=2))
def load_module(path,name):
    spec=importlib.util.spec_from_file_location(name,path);mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod);return mod
projector=load_module(ROOT/FIXTURE/"source_projection.py","exact_handoff_projection")
v12=load_module(ROOT/"scripts/equipment-models/12-01/test-native-mechanics.py","unchanged_v12_predicates")
def pinned():
    return json.loads((ROOT/FIXTURE/"inherited-source-pins.json").read_text())

def source_preflight(dist,mode,out):
    projected,pmanifest=projector.project(ROOT);allowed={}
    for path,data in projected.items():
        assert QA+path not in allowed
        allowed[QA+path]=data
    assert git((ROOT/(SOURCE_BASE+"native-rig.mjs")).read_bytes())==BASE_NATIVE_GIT
    assert git((ROOT/(SOURCE_BASE+"stereo-receiver-rig.mjs")).read_bytes())==BASE_RECEIVER_GIT
    for name in ("native-rig.mjs","stereo-receiver-rig.mjs"):
        assert (ROOT/(SOURCE_BASE+name)).read_bytes()==(dist/(SOURCE_BASE+name).removeprefix("public/")).read_bytes()
    assert not (ROOT/"public"/QA.strip("/")).exists() and not (dist/QA.strip("/")).exists()
    for path,h in pinned().items():
        source=(ROOT/path).read_bytes()
        assert sha(source)==h,path
        if path.startswith("public/"):
            delivered=(dist/path.removeprefix("public/")).read_bytes();assert delivered==source,path
        else:delivered=source
        assert QA+path not in allowed
        allowed[QA+path]=delivered
    for path,h in THREE.items():
        data=(ROOT/path).read_bytes();assert sha(data)==h,path
        if "/build/" in path:
            assert (ROOT/"public/vendor/three"/Path(path).name).read_bytes()==data
        allowed[QA+path]=data
    assert json.loads((ROOT/"node_modules/three/package.json").read_text())["version"]=="0.182.0"
    html=(ROOT/FIXTURE/"handoff.html").read_bytes()
    assert html.count(b'<meta name="bts-isolated-handoff"')==1
    marker=b'<meta name="bts-handoff-mode" content="'+(b"original-row" if mode=="original-row" else b"candidate")+b'">'
    allowed[HOME]=html.replace(b'<meta name="bts-isolated-handoff"',marker+b'<meta name="bts-isolated-handoff"',1)
    allowed[PEER]=b'<!doctype html><html><head><meta charset=utf-8><link rel=icon href="data:,"><title>Disposable independent lock probe</title></head><body>Disposable read-only peer; no source rig.</body></html>'
    for p in ("handoff.mjs","browser-authority.mjs"):
        allowed[QA+FIXTURE+"/"+p]=(ROOT/FIXTURE/p).read_bytes()
    b=(ROOT/V12_STOCK/"placement.mjs").read_bytes();assert sha(b)==V12_PLACEMENT_SHA
    allowed[QA+V12_STOCK+"placement.mjs"]=b
    ar=(ROOT/ARCHIVE).read_bytes();assert sha(ar)==ARCHIVE_SHA and u16(ar.decode("utf8"))==MOUNTED_SHA
    allowed[QA+ARCHIVE]=ar
    # Existing original and signed revised donor routes are served only
    # from this exact built site; the camera/source loaders verify their
    # embedded authenticated original donor bytes before parsing once.
    allowed[SOURCE_08]=(dist/SOURCE_08.lstrip("/")/"index.html").read_bytes()
    allowed[SOURCE_V12]=(dist/SOURCE_V12.lstrip("/")).read_bytes()
    allowed[WORKING]=(dist/WORKING.lstrip("/")).read_bytes();assert sha(allowed[WORKING])==WORKING_SHA
    manifest={p:{"bytes":len(b),"sha256":sha(b)} for p,b in allowed.items()}
    save_json(out/"projection-manifest.json",pmanifest);save_json(out/"actual-served-source-manifest.json",manifest)
    return allowed,manifest

def local_server(allowed,observed):
    class Handler(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            b=allowed.get(self.path);observed.append({"method":"GET","path":self.path,"allowed":b is not None})
            if b is None:self.send_error(404);return
            suffix=Path(self.path).suffix
            mime="text/html; charset=utf-8" if self.path in (HOME,PEER,SOURCE_08,SOURCE_V12) else                 "text/javascript; charset=utf-8" if suffix in (".js",".mjs") else                 "application/json; charset=utf-8" if suffix==".json" else "application/octet-stream"
            self.send_response(200);self.send_header("Content-Type",mime);self.send_header("Content-Length",str(len(b)))
            self.send_header("Cache-Control","no-store")
            if self.path in (HOME,PEER):
                self.send_header("Content-Security-Policy","default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data: blob:; frame-src 'none'; object-src 'none'; base-uri 'none'")
            self.end_headers();self.wfile.write(b)
        def do_POST(self):observed.append({"method":"POST","path":self.path,"allowed":False});self.send_error(405)
        def do_PUT(self):observed.append({"method":"PUT","path":self.path,"allowed":False});self.send_error(405)
        def do_DELETE(self):observed.append({"method":"DELETE","path":self.path,"allowed":False});self.send_error(405)
        def do_PATCH(self):observed.append({"method":"PATCH","path":self.path,"allowed":False});self.send_error(405)
        def do_HEAD(self):observed.append({"method":"HEAD","path":self.path,"allowed":False});self.send_error(405)
        def log_message(self,*args):pass
    server=http.server.ThreadingHTTPServer(("127.0.0.1",0),Handler);server.qa_thread=threading.Thread(target=server.serve_forever,daemon=True);server.qa_thread.start();return server

def storage_events_valid(events,origin,mounted,removed,mode):
    # Retain all actual CDP events. Seed and actual source Remove are the
    # only admitted writes; stale negative has one explicit noncooperator
    # peer write, deliberately not called an accepted custody event.
    expected=[("domStorageItemAdded",None,mounted)]
    if mode!="original-row":expected.append(("domStorageItemUpdated",mounted,removed))
    if mode=="stale":expected.append(("domStorageItemUpdated",removed,removed+" "))
    if len(events)!=len(expected):return False
    for e,(kind,old,new) in zip(events,expected):
        q=e.get("event",{});owner=q.get("storageId",{})
        if e.get("kind")!=kind or owner.get("isLocalStorage") is not True or owner.get("securityOrigin")!=origin or q.get("key")!=KEY or q.get("oldValue")!=old or q.get("newValue")!=new:return False
    return True
def immutable_run(mounted,removed):
    if type(removed) is not str or len(removed)!=22055 or u16(removed)!=REMOVED_SHA:return False
    a,b=json.loads(mounted),json.loads(removed);old,new=a["activeRun"],b["activeRun"]
    return (b["schema"]=="bts.ks4523d.station.v1" and set(b)=={"schema","activeRun","programBank"} and 
       all(old[k]==new[k] for k in ("sampleId","revision","padMap","operations","orientationWitnesses","programWitnesses")) and
       old["revision"]==1 and len(old["operations"])==1 and old["events"]==new["events"][:-1] and new["events"][-1]["index"]==58 and
       old["setup"]["mounted"] is True and new["setup"]["mounted"] is False and a["programBank"]==b["programBank"] and b["programBank"]["revision"]==1)
# Independent numerical baseline: exact existing repaired-seat Node
# fixture: carrier-candidate Git f07ec68aea4c89c82555ae15baa755dd11837441,
# carrier-visual Git afcf9779c5daf8b1c857955c78ec3909f967c4f3,
# original local repaired-seat test Git 0bf7776fb56c594ed2b6455087c9d51ef080ad07,
# archived source envelope above. Recorded before actual carrier motion
# in the prior actual Node witness bcc25e70dbeab1d0b0a51f3d496c1fee53663aad9b4dc1448b33e4b5ca667dcb;
# no browser-reported positions, endpoints, or phase lengths are inputs.
# The independent trajectory below expands the pinned source waypoints
# and rigid transforms. Bounds are numerical/model tolerances, not hardware.
PATH_REFERENCE=json.loads(r'''
{
  "sourceFrame": [
    0.9929023852438993,
    0,
    0.1189323406362693,
    0,
    0,
    1,
    0,
    0,
    -0.1189323406362693,
    0,
    0.9929023852438993,
    0,
    9.260004373968329,
    0.9000000175928438,
    2.0216993045829197,
    1
  ],
  "receiverFrame": [
    -0.68352866,
    0,
    -0.72992367,
    0,
    0,
    1,
    0,
    0,
    0.72992367,
    0,
    -0.68352866,
    0,
    -9.81360615814711,
    0.89999998,
    8.614056763147746,
    1
  ],
  "initialMountedLocal": [
    2.220446049250313e-16,
    0,
    -1,
    0,
    0,
    1,
    0,
    0,
    1,
    0,
    2.220446049250313e-16,
    0,
    0,
    0.1550000011920929,
    0.16425000452995253,
    1
  ],
  "initialSourceLocalWaypoints": [
    [
      0,
      0.1550000011920929,
      0.16425000452995253
    ],
    [
      0,
      0.1590000011920929,
      0.16425000452995253
    ],
    [
      0,
      0.1590000011920929,
      0.37
    ],
    [
      0,
      0.008,
      0.37
    ]
  ],
  "carryWorldWaypoints": [
    [
      9.215999407932909,
      0.8999999761581421,
      2.3890731871231625
    ],
    [
      9.215999407932909,
      1.2,
      2.3890731871231625
    ],
    [
      9.131557920712657,
      1.2,
      3.094035130576418
    ],
    [
      7.8,
      1.2,
      3
    ],
    [
      -8.65,
      1.2,
      4.4
    ],
    [
      -9.280785908577922,
      1.2,
      8.1150440330854
    ],
    [
      -9.689544074835629,
      1.2,
      8.497819112626424
    ],
    [
      -9.689544074835629,
      0.8999999761581421,
      8.497819112626424
    ]
  ],
  "seatReceiverLocalWaypoints": [
    [
      4.462289830464705e-05,
      -3.841857831865525e-09,
      0.17000761783950047
    ],
    [
      4.462289830464705e-05,
      0.07000000413507224,
      0.17000761783950047
    ],
    [
      0,
      0.07000000413507224,
      0.17000761783950047
    ],
    [
      0,
      0.07000000413507224,
      0.149
    ],
    [
      0,
      0.07000000413507224,
      0.01800011843442917
    ],
    [
      0,
      0.06500010413507223,
      0.01800011843442917
    ],
    [
      0,
      0.06500000413507223,
      0.01800011843442917
    ]
  ],
  "carrier": 0.008,
  "carrierWidthM": 0.018,
  "carrierDepthM": 0.014,
  "supportHeightM": 0.00777,
  "repairedOwnerRowM": [
    -9.8428,
    8.6414,
    0.2245,
    0.173,
    2.32338,
    1.4340000000000002,
    0.9
  ],
  "segmentCounts": {
    "extract": [
      5,
      206,
      152
    ],
    "carry": [
      16,
      36,
      67,
      826,
      189,
      28,
      16
    ],
    "receiver-seat": [
      11,
      71,
      1,
      22,
      131,
      5,
      1
    ]
  }
}
''')
POSE_TOL=2e-8    # original Node source test near() numerical tolerance
DATUM_TOL=1e-9  # original final receiver world-datum check
TERMINAL_PHASE={"extract":"source-home","carry":"receiver-landing","receiver-seat":"receiver-seated"}
def finite_vector(a,n):
    return type(a) is list and len(a)==n and all(type(x) in (int,float) and math.isfinite(x) for x in a)
def numeric_close(a,b,tol=POSE_TOL):
    return finite_vector(a,len(b)) and all(abs(x-y)<=tol for x,y in zip(a,b))
def matrix_product(a,b):
    # Three Matrix4 column-major coefficients.
    return [sum(a[k*4+i]*b[j*4+k] for k in range(4)) for j in range(4) for i in range(4)]
def positioned(m,p):
    return m[:12]+list(p)+m[15:]
def translation(p):
    return positioned([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],p)
def basis(m):return positioned(m,[0,0,0])
def yaw_matrix(t):
    c,s=math.cos(t),math.sin(t)
    return [c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1]
def mat_point(m,p):
    return matrix_product(m,translation(p))[12:15]
def close_rows(actual,expected):
    return type(actual) is list and len(actual)==len(expected) and all(numeric_close(a,b) for a,b in zip(actual,expected))
def source_path_receipt_valid(receipt):
    try:
        e=receipt["evidence"];i=e["installation"];c=i["repairedCandidate"];k=e["carrier"];r=PATH_REFERENCE
        return (numeric_close(i["sourceFrame"],r["sourceFrame"]) and numeric_close(i["receiverFrame"],r["receiverFrame"]) and
          numeric_close(e["body"]["originalMountedPoseSourceLocal"],r["initialMountedLocal"]) and
          close_rows(e["source"]["waypointsM"],r["initialSourceLocalWaypoints"]) and
          close_rows(receipt["endpoint"]["waypointsM"],r["carryWorldWaypoints"]) and
          close_rows(c["sourcePathLocalM"],r["seatReceiverLocalWaypoints"]) and
          numeric_close(c["candidateOwnerRowM"],r["repairedOwnerRowM"]) and
          all(type(k[q]) in (int,float) and k[q]==r[z] for q,z in (
             ("padAboveSupportBaseM","carrier"),("widthM","carrierWidthM"),("depthM","carrierDepthM"),("supportHeightM","supportHeightM"))) and
          c["nominalSeatCandidate"] is True and c["actualInstalledSeatAdmitted"] is False and c["userLayoutChanged"] is False and
          receipt["endpoint"]["allKnownEnvelopeClear"] is True and receipt["endpoint"]["fullSceneClearanceVerified"] is False)
    except (KeyError,TypeError,ValueError):return False
def independent_path():
    r=PATH_REFERENCE;src=r["sourceFrame"];rec=r["receiverFrame"];off=r["carrier"]
    initial=matrix_product(src,r["initialMountedLocal"]);home=r["carryWorldWaypoints"][0];land=r["carryWorldWaypoints"][-1]
    base=positioned(matrix_product(src,yaw_matrix(math.pi/2)),home)
    # Reconstruct source body's exact initial rotation relative to the
    # known source carrier basis, independently of browser matrices.
    # Exact authored float bases contain scale roundoff, so do not
    # substitute a unit transpose for the actual inverse of the XZ block.
    br=basis(base);a,b,c,d=br[0],br[8],br[2],br[10];det=a*d-b*c
    assert det>0 and br[5]>0 and all(br[k]==0 for k in (1,3,4,6,7,9,11))
    inverse=[d/det,0,-c/det,0,0,1/br[5],0,0,-b/det,0,a/det,0,0,0,0,1]
    body_local=positioned(matrix_product(inverse,basis(initial)),[0,off,0])
    extraction=[mat_point(src,x) for x in r["initialSourceLocalWaypoints"]]
    extraction[-1]=[home[0],home[1]+off,home[2]]  # actual measured source cap datum
    expected=[];counts={}
    def append(phase,limit,carrier,pad,rotation=None):
        expected.append({"phase":phase,"nextPhase":phase,"maxSampleM":limit,"carrierWorldM":carrier[12:15],"padWorldM":pad[12:15],
                         "carrierMatrix":carrier,"padMatrix":pad,"supportMatrix":matrix_product(carrier,translation([0,r["supportHeightM"]/2,0])),
                         "rotationArcM":rotation})
    def line_samples(a,b,limit):
        length=math.dist(a,b);assert length>0
        partial=0.;n=0
        while partial<length:
            partial=min(length,partial+limit);n+=1
            f=partial/length
            yield [x+(y-x)*f for x,y in zip(a,b)]
    for phase,path,limit in (("extract",extraction,.001),("carry",r["carryWorldWaypoints"],.02)):
        counts[phase]=[]
        for a,b in zip(path,path[1:]):
            begin=len(expected)
            for p in line_samples(a,b,limit):
                carrier=base if phase=="extract" else positioned(base,p)
                pad=positioned(initial,p) if phase=="extract" else matrix_product(carrier,body_local)
                append(phase,limit,carrier,pad)
            counts[phase].append(len(expected)-begin)
        expected[-1]["nextPhase"]=TERMINAL_PHASE[phase]
    phase="receiver-seat";counts[phase]=[];begin=len(expected);limit=.001
    turn=math.atan2(math.sin(math.atan2(rec[8],rec[0])-math.atan2(base[8],base[0])),
                    math.cos(math.atan2(rec[8],rec[0])-math.atan2(base[8],base[0])))
    arc=abs(turn)*(math.hypot(r["carrierWidthM"]/2,r["carrierDepthM"]/2)+.0005)
    partial=0.
    while partial<arc:
        partial=min(arc,partial+limit);f=partial/arc
        carrier=positioned(rec,land) if f==1 else positioned(matrix_product(base,yaw_matrix(turn*f)),land)
        # The proven source field is a positive per-step *upper bound*
        # in this rotation segment, not the exact last residual arc.
        append(phase,limit,carrier,matrix_product(carrier,body_local),min(limit,arc))
    counts[phase].append(len(expected)-begin)
    for a,b in zip(r["seatReceiverLocalWaypoints"],r["seatReceiverLocalWaypoints"][1:]):
        begin=len(expected)
        for p in line_samples(a,b,limit):
            carrier=matrix_product(rec,translation(p))
            append(phase,limit,carrier,matrix_product(carrier,body_local))
        counts[phase].append(len(expected)-begin)
    expected[-1]["nextPhase"]=TERMINAL_PHASE[phase]
    assert counts==r["segmentCounts"] and len(expected)==1783
    return initial[12:15],expected
def step_trace_valid(rows,initial,ids,carrier,support,receipt=None,body=None):
    if type(rows) is not list or len(rows)!=1783 or type(ids) is not dict or len(ids)!=7 or not source_path_receipt_valid(receipt):return False
    start,expected=independent_path()
    if not numeric_close(initial,start,DATUM_TOL):return False
    # The current genuine body group, transfer group, inferred support
    # mesh, seven original Mesh objects, seven geometries and three
    # shared materials are different actual resource roles. Do not accept
    # a superficially coherent trace that aliases their identity strings.
    names=(body,carrier,support)
    if any(type(x) is not str or not x for x in names) or len(set(names))!=3:return False
    if any(type(m) is not str or not m or type(v) is not list or len(v)!=2 or any(type(x) is not str or not x for x in v) for m,v in ids.items()):return False
    geos={v[0] for v in ids.values()};mats={v[1] for v in ids.values()}
    if len(geos)!=7 or len(mats)!=3 or len(set(names)|set(ids)|geos|mats)!=20:return False
    body_refs=[{"mesh":m,"geometry":g,"material":a} for m,(g,a) in ids.items()]
    prior=initial;last_frame=0;last_t=-1
    for index,(r,w) in enumerate(zip(rows,expected),1):
        if type(r) is not dict:return False
        phase=w["phase"];limit=w["maxSampleM"];p=r.get("padWorldM");c=r.get("carrierWorldM")
        if (r.get("phase")!=phase or r.get("nextPhase")!=w["nextPhase"] or r.get("maxSampleM")!=limit or
            type(r.get("ordinal")) is not int or r["ordinal"]!=index or type(r.get("frame")) is not int or r["frame"]<=last_frame or
            type(r.get("rafTime")) not in (int,float) or not math.isfinite(r["rafTime"]) or r["rafTime"]<=last_t):return False
        # Known exact end-of-phase datums use the original stricter
        # final pose tolerance; every sample uses independently predicted
        # absolute pad/carrier/support matrices, not only relative travel.
        tol=DATUM_TOL if w["nextPhase"]!=phase else POSE_TOL
        if not numeric_close(p,w["padWorldM"],tol) or not numeric_close(c,w["carrierWorldM"],tol):return False
        for name in ("padMatrix","carrierMatrix","supportMatrix"):
            if not numeric_close(r.get(name),w[name],tol):return False
        if not numeric_close(r["padMatrix"][12:15],p,tol) or not numeric_close(r["carrierMatrix"][12:15],c,tol):return False
        if "rotationArcM" not in r:return False
        arc=r["rotationArcM"]
        if w["rotationArcM"] is None:
            if arc is not None:return False
        elif type(arc) not in (int,float) or not math.isfinite(arc) or not 0<arc<=limit or abs(arc-w["rotationArcM"])>DATUM_TOL:return False
        if (math.dist(prior,p)>limit+2e-7 or r.get("meshSame") is not True or r.get("rawSame") is not True or
            type(r.get("sourceWriteCount")) is not int or r["sourceWriteCount"]!=1 or r.get("carrierUuid")!=carrier or
            r.get("supportUuid")!=support or r.get("nominalOnly") is not True or r.get("operationQualified") is not False or
            r.get("bodyMeshRefs")!=body_refs):return False
        # Actual full body census is separate from actual per-frame draw
        # submission. Not all 7 meshes need be submitted at every angle.
        ds=r.get("meshDraws")
        if not isinstance(ds,list) or not ds or any(type(d) is not dict or d.get("mesh") not in ids or [d.get("geometry"),d.get("material")]!=ids[d["mesh"]] or type(d.get("count")) is not int or d["count"]<=0 or type(d.get("indices")) is not list or d["count"]!=len(d["indices"]) or any(type(n) is not int or n<=0 for n in d["indices"]) for d in ds):return False
        prior=p;last_frame=r["frame"];last_t=r["rafTime"]
    return True
def example_pinned_receipt():
    # Pure source-shaped receipt used only for negative predicate tests.
    # Actual browser receives its independently admitted private receipt.
    r=PATH_REFERENCE
    return {"evidence":{"installation":{"sourceFrame":r["sourceFrame"],"receiverFrame":r["receiverFrame"],
              "repairedCandidate":{"sourcePathLocalM":r["seatReceiverLocalWaypoints"],"candidateOwnerRowM":r["repairedOwnerRowM"],
                                    "nominalSeatCandidate":True,"actualInstalledSeatAdmitted":False,"userLayoutChanged":False}},
             "body":{"originalMountedPoseSourceLocal":r["initialMountedLocal"]},"source":{"waypointsM":r["initialSourceLocalWaypoints"]},
             "carrier":{"padAboveSupportBaseM":r["carrier"],"widthM":r["carrierWidthM"],"depthM":r["carrierDepthM"],"supportHeightM":r["supportHeightM"]}},
            "endpoint":{"waypointsM":r["carryWorldWaypoints"],"allKnownEnvelopeClear":True,"fullSceneClearanceVerified":False}}

def original_row_refusal_valid(a,mounted):
    # A generic failure is not evidence of the unsupported original metric
    # owner. Exact prior Node notice and actual current original frame must
    # disagree with the independently pinned repaired target.
    try:
        q=a["candidateReceipt"];r=a["rootEvidence"];c=a["sourceCounts"];b=a["binding"];v=a["receiverState"]
        original=[-10.1202,8.9011,.2245,.173,2.32338,1.4969999999999999,.963]
        repaired=PATH_REFERENCE["repairedOwnerRowM"];target=PATH_REFERENCE["receiverFrame"]
        original_frame=target[:];original_frame[12]+=original[0]-repaired[0];original_frame[13]+=original[6]-repaired[6];original_frame[14]+=original[1]-repaired[1]
        return (a["phase"]=="preflight-refused" and a["fatal"] is None and a["raw"]==mounted and type(a["sourceWrites"]) is int and a["sourceWrites"]==0 and
            type(a["steps"]) is int and a["steps"]==0 and a["receiverSettled"] is True and v["reticle"]=="parked" and v["focusMm"]==9 and v["stageXmm"]==v["stageYmm"]==0 and
            q["ok"] is False and q["code"]=="LOCAL_CANDIDATE_CARRIER_PREPARATION_REFUSED" and q["notice"]=="Actual fixture owner transforms do not match pinned installed metric station frames." and q["fixtureOnly"] is True and
            all(q[k] is False for k in ("durable","productionMutationAvailable","actualInputVerified","operationQualified","sceneApplied","actualPlacementVerified")) and type(q["storageWrites"]) is int and q["storageWrites"]==0 and
            r["mode"]=="original-row" and r["ownerMapChanged"] is False and numeric_close(r["originalOwnerRow"],original,DATUM_TOL) and numeric_close(r["candidateOwnerRow"],repaired,DATUM_TOL) and
            numeric_close(r["sourceFrame"],PATH_REFERENCE["sourceFrame"]) and numeric_close(r["receiverFrame"],original_frame) and not numeric_close(r["receiverFrame"],target) and
            c["sourcePayload"]==c["bodyCount"]==7 and c["sameMeshRefs"] is True and c["carrierUuid"] is None and c["supportUuid"] is None and c["attachedToReceiver"] is False and
            b["leaseObservedActive"] is True and b["seedWrites"]==1 and b["removalAttempts"]==b["removalWrites"]==0)
    except (KeyError,TypeError,ValueError):return False
def pure_tests():
    v12.final_self_test();v12.selector_self_test()
    p,m=projector.project(ROOT);assert len(p)==10
    for path,b in p.items():
        r=subprocess.run(["node","--input-type=module","--check"],input=b,capture_output=True)
        assert r.returncode==0,(path,r.stderr.decode())
        if path in projector.FROZEN:
            orig=(ROOT/FIXTURE/"frozen"/path).read_bytes()
            assert sha(orig)==projector.FROZEN[path][1]
            if m[path]["kind"].startswith("append-"):assert b.startswith(orig)
    # Exercise the exact projected byte-window/copy/compare functions, not
    # a global Buffer polyfill or a browser claim. Offset, length, mutation
    # and restored bytes must behave exactly like the frozen Node adapter.
    visual=p["tests/helpers/workpiece-carrier-visual.mjs"].decode()
    assert m["tests/helpers/workpiece-carrier-visual.mjs"]["inverseExact"] is True
    view=visual[visual.index("function arrayView("):visual.index("const attributeProtos=")]
    equal=visual[visual.index("function equalCarrierBytes("):visual.index("function attrCurrent(")]
    stamp=visual[visual.index("function attributeStamp(a)"):visual.index("function equalCarrierBytes(")]
    code="""const need=(p,m)=>{if(!p)throw Error(m);};
"""+view+equal+stamp+"""
const attributeStampWithoutCopy=a=>({arr:a});
const backing=new Uint8Array([1,2,3,4,5,6,7,8]),word=new Uint16Array(backing.buffer,2,2);
const bytes=arrayView(word),snapshot=attributeStamp(word).bytes;
need(bytes.buffer===backing.buffer&&bytes.byteOffset===2&&bytes.byteLength===4,'wrong shared window');
need(snapshot.buffer!==backing.buffer&&snapshot.byteOffset===0&&equalCarrierBytes(bytes,snapshot),'wrong independent copy');
backing[0]=99;need(equalCarrierBytes(bytes,snapshot),'outside view changed equality');
backing[3]=17;need(bytes[1]===17&&snapshot[1]===4&&!equalCarrierBytes(bytes,snapshot),'in-window mutation not caught');
backing[3]=4;need(equalCarrierBytes(bytes,snapshot)&&!equalCarrierBytes(bytes,new Uint8Array([3,4,5])),'restore/length equality wrong');
const reject=(fn,label)=>{let refused=false;try{fn();}catch(e){refused=true;}need(refused,label);};
reject(()=>arrayView(new Uint8Array(new SharedArrayBuffer(4))),'shared source accepted');
// A forged ArrayBuffer prototype on a genuine shared backing still fails
// the actual intrinsic ArrayBuffer byteLength brand. No globals changed.
const shared=new SharedArrayBuffer(4),sharedView=new Uint8Array(shared);Object.setPrototypeOf(shared,ArrayBuffer.prototype);
reject(()=>arrayView(sharedView),'spoofed shared backing accepted');
const foreign=new ArrayBuffer(4),foreignView=new Uint8Array(foreign);Object.setPrototypeOf(foreign,{});
reject(()=>arrayView(foreignView),'foreign backing accepted');
const override=new Uint8Array(4);Object.defineProperty(override,'buffer',{value:new ArrayBuffer(4)});
reject(()=>arrayView(override),'own buffer substitution accepted');
const detached=new ArrayBuffer(4),detachedView=new Uint8Array(detached);structuredClone(detached,{transfer:[detached]});
reject(()=>arrayView(detachedView),'detached backing accepted');
const data=new DataView(backing.buffer,2,4);need(equalCarrierBytes(arrayView(data),snapshot),'stock DataView byte window differs');
"""
    test=subprocess.run(["node","--input-type=module"],input=code.encode(),capture_output=True);assert test.returncode==0,test.stderr.decode()
    # Pure lexical browser-like absence: no global assignment, Node shim,
    # actual browser claim, or altered source module. The projected code
    # has no shared-constructor reference, and works with that name absent.
    assert "SharedArrayBuffer" not in view
    absent="""const need=(p,m)=>{if(!p)throw Error(m);};
(function(SharedArrayBuffer){
"""+view+"""
need(typeof SharedArrayBuffer==='undefined','fixture constructor is present');const a=new Uint16Array([7,8,9]),v=arrayView(a);need(v.buffer===a.buffer&&v.byteLength===6,'actual ordinary backing refused');
})(undefined);
"""
    test=subprocess.run(["node","--input-type=module"],input=absent.encode(),capture_output=True);assert test.returncode==0,test.stderr.decode()
    for rel in ("browser-authority.mjs","handoff.mjs"):
        r=subprocess.run(["node","--input-type=module","--check"],input=(ROOT/FIXTURE/rel).read_bytes(),capture_output=True);assert r.returncode==0,r.stderr
    # Test the exact fixture environment generator using the installed
    # stock Three r182 DataTexture. This is source-only, not a GL render.
    # The exact vendor build is also pinned to the installed npm build
    # by source_preflight; use it here instead of reimplementing Three.
    for name in ("three.module.js","three.core.js"):
        assert sha((ROOT/"public/vendor/three"/name).read_bytes())==THREE["node_modules/three/build/"+name]
    stock=(ROOT/"public/vendor/three/three.module.js").read_text()
    assert "const LOD_MIN = 4;" in stock and "this._setSize( texture.image.width / 4 );" in stock
    assert "#define cubeUV_minMipLevel 4.0" in stock and "#define cubeUV_minTileSize 16.0" in stock
    handoff=(ROOT/FIXTURE/"handoff.mjs").read_text()
    env=handoff[handoff.index("function createEnvironment(){"):handoff.index("function installDrawObserver(){")]
    env_test="""import * as T from './public/vendor/three/three.module.js';
import assert from 'node:assert/strict';
let tracked=[];
const track=(o,k)=>tracked.push([o,k]);
"""+env+"""
const tex=createEnvironment(),{data,width,height}=tex.image;
const cubeFace=w=>2**Math.floor(Math.log2(w/4));
assert.equal(T.REVISION,'182');
assert.equal(cubeFace(32),8);assert.ok(cubeFace(32)<16);
assert.equal(cubeFace(width),32);assert.ok(cubeFace(width)>=16);
assert.deepEqual([width,height,data.length],[128,64,128*64*4]);
assert.ok(data instanceof Uint8Array && tex.isDataTexture);
assert.equal(tex.type,T.UnsignedByteType);assert.equal(tex.format,T.RGBAFormat);
assert.equal(tex.mapping,T.EquirectangularReflectionMapping);assert.equal(tex.colorSpace,T.SRGBColorSpace);
assert.equal(tex.version,1);assert.deepEqual(tracked,[[tex,'fixture-illumination']]);
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
 // Independently evaluate the original authored gradient in normalized
 // coordinates at every new texel; no color/intensity/material alteration.
 const theta=Math.PI*((y+.5)/height),phi=2*Math.PI*(x/width);
 const v=Math.round(95+135*Math.sin(theta)+20*Math.cos(phi));
 assert.deepEqual([...data.subarray((y*width+x)*4,(y*width+x+1)*4)],
                  [v,Math.min(255,v+3),Math.min(255,v+7),255]);
}
tex.dispose();
"""
    test=subprocess.run(["node","--input-type=module"],cwd=ROOT,input=env_test.encode(),capture_output=True)
    assert test.returncode==0,test.stderr.decode()
    assert "scene.environment=environment;scene.environmentIntensity=1.5;" in handoff
    # Pure stock Three geometry fixture, using independently reconstructed
    # actual mid-route ordinal 863 and the exact authored support size.
    # Neither this projection test nor a computed sample is a GL screenshot.
    _,path=independent_path();mid=path[862];assert mid["phase"]=="carry"
    fit=handoff[handoff.index("function fitCarryInspectionCamera("):handoff.index("function cameraFor(){")]
    fit_test="""import * as T from './public/vendor/three/three.module.js';
import assert from 'node:assert/strict';
const need=(ok,msg)=>{if(!ok)throw Error(msg);};
"""+fit+"\nconst mid="+json.dumps(mid)+";\nconst reference="+json.dumps(PATH_REFERENCE)+""";
const scene=new T.Scene(),material=new T.MeshBasicMaterial();
const support=new T.Mesh(new T.BoxGeometry(reference.carrierWidthM,reference.supportHeightM,reference.carrierDepthM),material);
// A conservative body envelope matching the admitted coupon scale, not
// the actual seven-mesh render; the live fit reads all seven real meshes.
const body=new T.Mesh(new T.BoxGeometry(.0045,.0005,.0045),material);
support.matrixAutoUpdate=body.matrixAutoUpdate=false;
support.matrix.fromArray(mid.supportMatrix);body.matrix.fromArray(mid.padMatrix);
scene.add(support,body);scene.updateMatrixWorld(true);
const target=new T.Vector3(...mid.padWorldM),oldOffset=new T.Vector3(.072,.061,.09);
const corners=()=>{const b=new T.Box3().setFromObject(support,true).union(new T.Box3().setFromObject(body,true)),p=[];for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])p.push(new T.Vector3(x,y,z));return p;};
for(const aspect of [774/558,1,3/4,2]){
 const c=new T.PerspectiveCamera(42,aspect,.0005,100);c.position.copy(target).add(oldOffset);c.lookAt(target);c.updateMatrixWorld(true);
 const before=support.matrix.toArray(),bodyBefore=body.matrix.toArray(),proj=c.projectionMatrix.toArray();
 fitCarryInspectionCamera(c,target,body,support);
 assert.deepEqual(support.matrix.toArray(),before);assert.deepEqual(body.matrix.toArray(),bodyBefore);
 assert.deepEqual(c.projectionMatrix.toArray(),proj);
 const delta=c.position.clone().sub(target);
 assert.ok(delta.length()<oldOffset.length()&&delta.normalize().distanceTo(oldOffset.clone().normalize())<1e-12);
 assert.ok(target.clone().project(c).length()>0&&Math.abs(target.clone().project(c).x)<1e-10&&Math.abs(target.clone().project(c).y)<1e-10);
 const p=corners().map(x=>x.project(c));assert.ok(p.every(q=>Math.abs(q.x)<=.880000001&&Math.abs(q.y)<=.880000001&&q.z>=-1&&q.z<=1));
 assert.ok(p.some(q=>Math.abs(Math.abs(q.x)-.88)<1e-9||Math.abs(Math.abs(q.y)-.88)<1e-9));
 if(aspect===774/558)assert.ok(c.position.distanceTo(target)>.044&&c.position.distanceTo(target)<.048);
}
const c=new T.PerspectiveCamera(42,774/558,.0005,100);c.position.copy(target).add(oldOffset);c.lookAt(target);
assert.throws(()=>fitCarryInspectionCamera(c,target,new T.Group(),new T.Group()),/bounds unavailable/);
const bad=new T.Mesh(new T.BoxGeometry(1,1,1),material);bad.position.x=NaN;
assert.throws(()=>fitCarryInspectionCamera(c,target,body,bad),/bounds unavailable/);
bad.geometry.dispose();support.geometry.dispose();body.geometry.dispose();material.dispose();
"""
    test=subprocess.run(["node","--input-type=module"],cwd=ROOT,input=fit_test.encode(),capture_output=True)
    assert test.returncode==0,test.stderr.decode()
    orig=(ROOT/ARCHIVE).read_bytes();assert sha(orig)==ARCHIVE_SHA and u16(orig.decode())==MOUNTED_SHA
    # Verify the exact current QA source/receiver original modules remain
    # public baseline (guard not removed) and projection contains the
    # distinct browser lexical entrance after original source.
    for n,g in (("native-rig.mjs",BASE_NATIVE_GIT),("stereo-receiver-rig.mjs",BASE_RECEIVER_GIT)):
        assert git((ROOT/(SOURCE_BASE+n)).read_bytes())==g
        q=p[SOURCE_BASE+n]
        assert b"globalThis.process?.env?.NODE_TEST_CONTEXT" in q
        assert b"BrowserFixture" in q
    original=[-10.1202,8.9011,.2245,.173,2.32338,1.4969999999999999,.963];repaired=PATH_REFERENCE["repairedOwnerRowM"];frame=PATH_REFERENCE["receiverFrame"][:]
    frame[12]+=original[0]-repaired[0];frame[13]+=original[6]-repaired[6];frame[14]+=original[1]-repaired[1]
    q={"ok":False,"code":"LOCAL_CANDIDATE_CARRIER_PREPARATION_REFUSED","notice":"Actual fixture owner transforms do not match pinned installed metric station frames.","fixtureOnly":True,"storageWrites":0,**{k:False for k in ("durable","productionMutationAvailable","actualInputVerified","operationQualified","sceneApplied","actualPlacementVerified")}}
    original_fixture={"phase":"preflight-refused","fatal":None,"raw":"exact mounted fixture","sourceWrites":0,"steps":0,"receiverSettled":True,"receiverState":{"reticle":"parked","focusMm":9,"stageXmm":0,"stageYmm":0},"candidateReceipt":q,"rootEvidence":{"mode":"original-row","ownerMapChanged":False,"originalOwnerRow":original,"candidateOwnerRow":repaired,"sourceFrame":PATH_REFERENCE["sourceFrame"],"receiverFrame":frame},"sourceCounts":{"sourcePayload":7,"bodyCount":7,"sameMeshRefs":True,"carrierUuid":None,"supportUuid":None,"attachedToReceiver":False},"binding":{"leaseObservedActive":True,"seedWrites":1,"removalAttempts":0,"removalWrites":0}}
    assert original_row_refusal_valid(original_fixture,"exact mounted fixture")
    for k,v in (("notice","Buffer is not defined"),("notice","Actual fixture owner transforms"),("code","OTHER"),("storageWrites",True),("ok",True)):
        assert not original_row_refusal_valid({**original_fixture,"candidateReceipt":{**q,k:v}},"exact mounted fixture")
    assert not original_row_refusal_valid({**original_fixture,"rootEvidence":{**original_fixture["rootEvidence"],"receiverFrame":PATH_REFERENCE["receiverFrame"]}},"exact mounted fixture")
    assert not original_row_refusal_valid({**original_fixture,"sourceWrites":1},"exact mounted fixture")
    # The independent CDP validator is strict, including duplicate, order,
    # wrong origin/area/key, unexpected writes, stale and incorrect literals.
    origin="http://127.0.0.1:12345"
    def ev(kind,old,new):
        event={"storageId":{"isLocalStorage":True,"securityOrigin":origin},"key":KEY,"newValue":new}
        if old is not None:event["oldValue"]=old
        return {"kind":kind,"event":event}
    seed=ev("domStorageItemAdded",None,"m");remove=ev("domStorageItemUpdated","m","r");stale=ev("domStorageItemUpdated","r","r ")
    assert storage_events_valid([seed,remove],origin,"m","r","candidate")
    assert storage_events_valid([seed],origin,"m",None,"original-row")
    assert storage_events_valid([seed,remove,stale],origin,"m","r","stale")
    for bad in ([seed,seed,remove],[remove,seed],[seed],[seed,stale],[seed,remove,stale],[seed,{"kind":remove["kind"],"event":{**remove["event"],"key":"wrong"}}],
                [seed,{"kind":remove["kind"],"event":{**remove["event"],"storageId":{"isLocalStorage":False,"securityOrigin":origin}}}]):
        assert not storage_events_valid(bad,origin,"m","r","candidate")
    assert not step_trace_valid([], [0,0,0],{},None,None)
    # Pure constructed browser-shaped side of an independently
    # reconstructed source path. Never an actual event/draw/lease result.
    ids={str(i):["g"+str(i),"m"+str(i%3)] for i in range(7)};rows=[]
    initial,path=independent_path();receipt=example_pinned_receipt()
    refs=[{"mesh":m,"geometry":g,"material":a} for m,(g,a) in ids.items()]
    for i,w in enumerate(path,1):
        rows.append({**w,"ordinal":i,"frame":i,"rafTime":i*16.7,"bodyMeshRefs":refs,
                      "meshDraws":[{"mesh":"0","geometry":"g0","material":"m0","count":1,"indices":[36]}],
                      "meshSame":True,"rawSame":True,"sourceWriteCount":1,"carrierUuid":"carrier","supportUuid":"support","nominalOnly":True,"operationQualified":False})
    assert step_trace_valid(rows,initial,ids,"carrier","support",receipt,"body")
    # Actual draw observer increments count and appends one index count
    # atomically per call: the independent evidence must agree.
    for draw in ({"mesh":"0","geometry":"g0","material":"m0","count":99,"indices":[36]},
                 {"mesh":"0","geometry":"g0","material":"m0","count":1,"indices":[36,36]},
                 {"mesh":"0","geometry":"g0","material":"m0","count":True,"indices":[36]}):
        copy=rows[:];copy[10]={**rows[10],"meshDraws":[draw]}
        assert not step_trace_valid(copy,initial,ids,"carrier","support",receipt,"body")
    # Coherent substitutions in every row (not merely mismatched
    # expected argument) independently reject each actual-role alias.
    for alias in ("0","g0","m0","body","support"):
        copy=[{**q,"carrierUuid":alias} for q in rows]
        assert not step_trace_valid(copy,initial,ids,alias,"support",receipt,"body")
    for alias in ("0","g0","m0","body","carrier"):
        copy=[{**q,"supportUuid":alias} for q in rows]
        assert not step_trace_valid(copy,initial,ids,"carrier",alias,receipt,"body")
    for alias in ("0","g0","m0","carrier","support",None):
        assert not step_trace_valid(rows,initial,ids,"carrier","support",receipt,alias)
    # Seven distinct geometry IDs within their role are insufficient if
    # an ID aliases an original Mesh or shared material across roles.
    for alias in ("0","m0","carrier","support","body"):
        changed={**ids,"1":[alias,"m1"]}
        changed_refs=[{"mesh":m,"geometry":g,"material":a} for m,(g,a) in changed.items()]
        assert not step_trace_valid([{**q,"bodyMeshRefs":changed_refs} for q in rows],initial,changed,"carrier","support",receipt,"body")
    for k,value in (("ordinal",9),("frame",1),("rawSame",False),("sourceWriteCount",2),("sourceWriteCount",True),
                    ("carrierUuid","other"),("supportUuid","other"),("padWorldM",[2,2,2]),("carrierWorldM",[900,100,200]),
                    ("meshDraws",[]),("bodyMeshRefs",refs[:1]),("meshSame",False),("operationQualified",True),("nextPhase","source-home"),
                    ("padMatrix",translation([0,0,0])),("carrierMatrix",translation([9,1,2])),("supportMatrix",translation([9,1,2])),
                    ("rotationArcM",.001),("rafTime",True)):
        copy=rows[:];copy[10]={**rows[10],k:value}
        assert not step_trace_valid(copy,initial,ids,"carrier","support",receipt,"body"),k
    for k,v in (("rotationArcM",None),("rotationArcM",False),("rotationArcM",.0011),("rotationArcM",float("nan")),
                ("carrierMatrix",translation(rows[1541]["carrierWorldM"]))):
        copy=rows[:];copy[1541]={**rows[1541],k:v}
        assert not step_trace_valid(copy,initial,ids,"carrier","support",receipt,"body"),k
    copy=rows[:];copy[1552]={**rows[1552],"rotationArcM":.001}
    assert not step_trace_valid(copy,initial,ids,"carrier","support",receipt,"body")
    # Reviewer exact original static + unrelated carrier + bool write +
    # false phase split and one submitted mesh adversary, and those defects
    # independently atop otherwise valid source witnesses.
    static=[]
    for i in range(1,1784):
        phase="extract" if i<=100 else "carry" if i<=1700 else "receiver-seat"
        static.append({"ordinal":i,"phase":phase,"nextPhase":{100:"source-home",1700:"receiver-landing",1783:"receiver-seated"}.get(i,phase),
          "maxSampleM":.02 if phase=="carry" else .001,"padWorldM":[9,1,2],"carrierWorldM":[900,100,200],"frame":i,"rafTime":i*16.7,
          "meshDraws":[{"mesh":"0","geometry":"g0","material":"m0","count":1,"indices":[36]}],"meshSame":True,"rawSame":True,
          "sourceWriteCount":True,"carrierUuid":"carrier","supportUuid":"support","nominalOnly":True,"operationQualified":False})
    assert not step_trace_valid(static,[9,1,2],ids,"carrier","support",receipt,"body")
    static_current=[{**q,"padWorldM":initial,"padMatrix":translation(initial)} for q in rows]
    assert not step_trace_valid(static_current,initial,ids,"carrier","support",receipt,"body")
    for index in (362,1540,1782):
        copy=rows[:];copy[index]={**rows[index],"padWorldM":[*rows[index]["padWorldM"][:2],rows[index]["padWorldM"][2]+.000001]}
        assert not step_trace_valid(copy,initial,ids,"carrier","support",receipt,"body")
    copy=rows[:];copy[99]={**rows[99],"nextPhase":"source-home"}
    assert not step_trace_valid(copy,initial,ids,"carrier","support",receipt,"body")
    corrupt=json.loads(json.dumps(receipt))
    corrupt["endpoint"]["waypointsM"][1][0]+=.01
    assert not step_trace_valid(rows,initial,ids,"carrier","support",corrupt,"body")
    corrupt=json.loads(json.dumps(receipt));corrupt["evidence"]["installation"]["receiverFrame"][12]+=.001
    assert not step_trace_valid(rows,initial,ids,"carrier","support",corrupt,"body")
    print("Exact frozen/projection inverse, original Node gates, JS/Python syntax and strict diagnostics/storage predicates PASS. No actual browser claim.")

def test_browser(args):
    from playwright.sync_api import sync_playwright
    out=Path(args.artifacts);out.mkdir(parents=True,exist_ok=True);dist=Path(args.dist)
    rec={"mode":args.mode,"verified":False,"scope":"Actual disposable same-scene source Remove and nominal visual carrier only; no durable receiver custody, physical, optical, live Palace or XR qualification.","screenshots":[],"actions":[]}
    errors=[];warnings=[];console_errors=[];requests=[];responses=[];failed=[];blocked=[];storage_events=[];server_rows=[];cleanup_errors=[]
    closure={k:False for k in v12.CLOSURE_KEYS};server=None;browser=None;context=None;page=None;peer=None;cdp=None;failure=None;exercised=False
    mounted=(ROOT/ARCHIVE).read_bytes().decode("utf8");removed=None;origin=None;started=time.monotonic();deadline=started+args.stage_seconds
    def remaining():return max(0,int((deadline-time.monotonic())*1000))
    def bounded(limit):assert remaining()>0,"Actual fixture deadline";return min(limit,remaining())
    def diag_clean():
        return not any((errors,warnings,console_errors,failed,blocked,cleanup_errors)) and all(not r["credentialsPresent"] for r in requests) and all(r["status"]==200 for r in responses) and all(r["allowed"] for r in server_rows)
    def save():
        rec.update({"elapsedSeconds":time.monotonic()-started,"closure":closure,"cleanupErrors":cleanup_errors,
                    "exercisedAllFixtureChecks":exercised,"diagnosticsClean":diag_clean()})
        save_json(out/"result.json",rec);save_json(out/"errors.json",{"page":errors,"console":console_errors,"warnings":warnings,"cleanup":cleanup_errors})
        save_json(out/"network.json",{"requests":requests,"responses":responses,"failed":failed,"blocked":blocked,"server":server_rows})
        save_json(out/"actual-storage-events.json",storage_events)
    save()
    try:
        allowed,manifest=source_preflight(dist,args.mode,out);server=local_server(allowed,server_rows);origin=f"http://127.0.0.1:{server.server_address[1]}";rec["origin"]=origin;rec["sourceManifest"]=manifest;save()
        cap,nonblank,capture_geometry=v12.capture_functions()
        with sync_playwright() as p:
            try:
                browser=p.chromium.launch(executable_path=os.environ["CHROME_BIN"],headless=False,args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage","--no-first-run"])
                assert browser.version.startswith("159."),browser.version
                rec["browserVersion"]=browser.version
                browser.on("disconnected",lambda _b:closure.__setitem__("browserDisconnectObserved",True))
                context=browser.new_context(viewport={"width":1100,"height":800},device_scale_factor=1)
                context.on("close",lambda _c:closure.__setitem__("contextCloseObserved",True))
                context.on("request",lambda q:requests.append({"url":q.url,"method":q.method,"credentialsPresent":any(k.lower() in ("cookie","authorization") for k in q.headers)}))
                context.on("response",lambda q:responses.append({"url":q.url,"status":q.status}))
                context.on("requestfailed",lambda q:failed.append({"url":q.url,"error":q.failure}))
                def route(r):
                    q=r.request;u=urlsplit(q.url);ok=f"{u.scheme}://{u.netloc}"==origin and not u.query and q.method=="GET" and u.path in allowed
                    if not ok:blocked.append({"url":q.url,"method":q.method});r.abort()
                    else:r.continue_()
                context.route("**/*",route)
                def observe_page(pg):
                    pg.on("pageerror",lambda e:errors.append(str(e)))
                    def console(m):
                        if m.type=="error":console_errors.append(m.text)
                        elif m.type=="warning":warnings.append(m.text)
                    pg.on("console",console)
                peer=context.new_page();observe_page(peer);peer.goto(origin+PEER,wait_until="domcontentloaded",timeout=bounded(30000))
                assert peer.evaluate("()=>({local:localStorage.length,session:sessionStorage.length})")=={"local":0,"session":0}
                assert peer.evaluate("async()=>await navigator.locks.query()")=={"held":[],"pending":[]}
                page=context.new_page();observe_page(page);page.bring_to_front()
                cdp=context.new_cdp_session(page);cdp.send("DOMStorage.enable")
                for kind in ("domStorageItemAdded","domStorageItemUpdated","domStorageItemRemoved","domStorageItemsCleared"):
                    cdp.on("DOMStorage."+kind,lambda q,kind=kind:storage_events.append({"kind":kind,"event":q,"observed":time.monotonic()}))
                page.goto(origin+HOME,wait_until="domcontentloaded",timeout=bounded(90000))
                def audit(full=False):
                    return page.evaluate("()=>window.handoffQA?.full()??null" if full else "()=>window.handoffQA?.audit()??null")
                def healthy(a):return (a and a["ready"] is True and a["fatal"] is None and a["inert"] is False and a["disposed"] is False and a["visible"] is True and a["contextHealthy"] is True and a["sameCanvas"] is True and a["sameContext"] is True and a["canvasCount"]==1 and a["iframeCount"]==0 and a["latest"] and a["latest"]["contextHealthy"] is True and a["latest"]["serial"]==a["frame"] and a["latest"]["totalCalls"]>0 and a["latest"]["totalTriangles"]>0)
                def wait(label,predicate,after=0,local_cap=120,allow_closed=False):
                    end=min(deadline,time.monotonic()+local_cap);last=None
                    while time.monotonic()<end:
                        last=audit()
                        if last:
                            if last["fatal"] is not None:raise AssertionError((label,last["fatal"]))
                            if not allow_closed:assert not last["inert"] and not last["disposed"],(label,last["phase"])
                            if predicate(last) and (allow_closed or healthy(last) and not last["busy"] and last["frame"]>=after+2 and last["latest"]["phase"]==last["phase"] and last["latest"]["epoch"]==last["epoch"]):return last
                        time.sleep(.12)
                    raise AssertionError((label,"actual deadline",None if last is None else {k:last.get(k) for k in ("phase","busy","frame","steps","fatal","contextHealthy","receiverState")}))
                def click(id,expected=None,local_cap=150):
                    before=audit();assert healthy(before) and not before["busy"],(id,before)
                    loc=page.locator("#"+id);assert loc.count()==1 and loc.is_enabled(),id
                    t=time.monotonic();loc.click(timeout=bounded(30000))
                    q=wait(id,expected or (lambda a:True),before["frame"],local_cap)
                    rec["actions"].append({"id":id,"seconds":time.monotonic()-t,"frameBefore":before["frame"],"frameAfter":q["frame"],"phase":q["phase"]});save();return q
                def view(key):
                    a=audit();page.locator(v12.exact_data_selector("view",key)).click(timeout=bounded(30000))
                    return wait("actual "+key+" view",lambda q:q["view"]==key,a["frame"])
                def receiver_coarse(n):
                    a=audit();assert a["receiverState"]["focusMm"]==n-2 and a["receiverSettled"] is True
                    if args.mode=="original-row":return click("panel-coarse",lambda q:q["receiverSettled"] is True and q["receiverState"]["focusMm"]==n)
                    assert a["view"]=="coarse"
                    target=page.evaluate('()=>handoffQA.project("coarse")')
                    assert target and target["horizontalM"]<=.6 and target["control"]=="V12_CoarseFocus",target
                    assert page.evaluate("(q)=>document.elementFromPoint(q.x,q.y)===document.querySelector('#stage canvas')",target)
                    page.keyboard.down("Shift")
                    try:page.mouse.click(target["x"],target["y"])
                    finally:page.keyboard.up("Shift")
                    q=wait("actual trusted coarse source",lambda q:q["receiverSettled"] is True and q["receiverState"]["focusMm"]==n,a["frame"])
                    rec["actions"].append({"id":"real-coarse-source-ray","target":target,"frameBefore":a["frame"],"frameAfter":q["frame"]});save();return q
                def capture(label,require='body'):
                    a=audit();page.locator("#stage canvas").scroll_into_view_if_needed(timeout=bounded(15000))
                    a=wait("actual current capture "+label,lambda q:q["phase"]==a["phase"],a["frame"])
                    g=capture_geometry(a);assert g,("Actual canvas capture bounds",label,a["captureBounds"])
                    b=page.screenshot(path=str(out/(label+".png")),timeout=bounded(30000))
                    q=wait("actual current after capture "+label,lambda q:q["phase"]==a["phase"],a["frame"])
                    assert g==capture_geometry(q) and a["raw"]==q["raw"] and a["sourceCounts"]==q["sourceCounts"] and a["receiverState"]==q["receiverState"] and a["steps"]==q["steps"] and a["latest"]["cameraMatrix"]==q["latest"]["cameraMatrix"] and a["latest"]["projection"]==q["latest"]["projection"],label
                    pixels=cap(b,a["viewport"],g["points"]);assert nonblank(pixels),pixels
                    if require=="body":assert a["latest"]["bodyDraws"],("No genuine source body submission for capture",label)
                    elif require=="reticle":assert a["latest"]["reticleDraws"]>0,("No genuine original reticle submission for capture",label)
                    else:raise AssertionError("Unknown actual capture evidence kind")
                    rec["screenshots"].append({"label":label,"pngSha256":sha(b),"pixelEvidence":pixels,"beforeFrame":a["frame"],"afterFrame":q["frame"],"bodyDraws":a["latest"]["bodyDraws"],"reticleDraws":a["latest"]["reticleDraws"],"requiredEvidence":require,"phase":a["phase"],"steps":a["steps"]});save();return q

                a=wait("exact actual neutral source/receiver fixture",lambda q:q["phase"]=="ready",local_cap=180)
                assert a["raw"] is None and a["storageKeys"]==[] and a["sessionKeys"]==[] and a["rootEvidence"]["sourceParses"]==a["rootEvidence"]["receiverParses"]==1 and a["rootEvidence"]["receiverMeshCount"]==170 and a["rootEvidence"]["receiverReticleMeshCount"]==33 and a["rootEvidence"]["ownerMapChanged"] is False
                assert a["rootEvidence"]["candidateOwnerRow"]==[-9.8428,8.6414,.2245,.173,2.32338,1.4340000000000002,.9]
                rec["initial"]=a
                a=click("open-fixture",lambda q:q["phase"]=="mounted" and q["binding"]["seedWrites"]==1,180)
                assert a["raw"]==mounted and a["sourceCounts"]["sourcePayload"]==7 and a["sourceCounts"]["sameMeshRefs"] is True and a["sourceWrites"]==0 and a["binding"]["actualLockName"]==KEY and a["binding"]["actualLockMode"]=="exclusive"
                # Independent actual same-context peer; never brings its page
                # forward or impersonates source ownership.
                lock_probe=peer.evaluate("""async k=>{const before=await navigator.locks.query();let got=null;await navigator.locks.request(k,{mode:'exclusive',ifAvailable:true},lock=>{got=lock!==null});return {before,got,raw:localStorage.getItem(k)};}""",KEY)
                assert lock_probe["got"] is False and lock_probe["raw"]==mounted and len(lock_probe["before"]["held"])==1 and not lock_probe["before"]["pending"] and lock_probe["before"]["held"][0]["name"]==KEY and lock_probe["before"]["held"][0]["mode"]=="exclusive"
                rec["competingPeer"]=lock_probe;capture("01-mounted-source")
                if args.mode!="original-row":view("coarse")
                for n in (5,7,9):receiver_coarse(n)
                if args.mode!="original-row":view("marker")
                a=click("park-grid",lambda q:q["receiverSettled"] is True and q["receiverState"]["reticle"]=="parked")
                assert a["receiverState"]["focusMm"]==9 and a["receiverState"]["stageXmm"]==a["receiverState"]["stageYmm"]==0
                if args.mode!="original-row":capture("02-original-receiver-reticle-parked",require="reticle")
                a=click("prepare-carrier",lambda q:q["phase"] in ("prepared","preflight-refused"),420)
                if args.mode=="original-row":
                    assert a["phase"]=="preflight-refused" and a["raw"]==mounted and a["sourceWrites"]==0 and a["sourceCounts"]["sourcePayload"]==7
                    rec["originalRefusal"]=audit(True);save();assert original_row_refusal_valid(rec["originalRefusal"],mounted),"Actual original row must refuse at the exact known owner-transform comparison, not an unrelated runtime error."
                    page.locator("#close-fixture").click(timeout=bounded(30000));closed=wait("actual explicit fixture close",lambda q:q["disposed"] is True,allow_closed=True)
                else:
                    assert a["phase"]=="prepared" and a["sourceWrites"]==0 and a["raw"]==mounted
                    a=click("remove-coupon",lambda q:q["phase"]=="extraction-ready",180);removed=a["raw"]
                    assert immutable_run(mounted,removed) and a["sourceWrites"]==1 and a["binding"]["removalWrites"]==1 and a["binding"]["exactReadback"] is True and a["sourceCounts"]["sourcePayload"]==0 and a["sourceCounts"]["sameMeshRefs"] is True
                    rec["afterActualRemove"]=a;capture("03-same-body-detached")
                    if args.mode=="stale":
                        # Explicit actual non-cooperating peer in this
                        # disposable origin only, not a source fixture write.
                        q=peer.evaluate("""x=>{const old=localStorage.getItem(x.key);if(old!==x.raw)throw new Error('Wrong stale fixture raw');Storage.prototype.setItem.call(localStorage,x.key,old+' ');return localStorage.getItem(x.key)}""",{"key":KEY,"raw":removed})
                        assert q==removed+" "
                        rec["explicitNoncooperatingPeerLiteral"]=q
                        closed=wait("actual stale raw retirement",lambda q:q["disposed"] is True,allow_closed=True)
                        assert closed["raw"]==q and closed["steps"]==0 and closed["cleanup"]["reason"]=="actual-storage-literal-changed"
                    else:
                        # Start real trusted illustration action. Exactly
                        # one bounded step per natural renderer callback.
                        page.locator("#extract-body").click(timeout=bounded(30000))
                        if args.mode=="loss":
                            a=wait("actual moving source carrier before deliberate graphics loss",lambda q:q["phase"]=="extract" and q["steps"]>=2,local_cap=100)
                            loss=page.evaluate("""()=>{const c=document.querySelector('#stage canvas'),g=c.getContext('webgl2'),e=g.getExtension('WEBGL_lose_context');if(!e)return {available:false};e.loseContext();return {available:true,lost:g.isContextLost()}}""")
                            assert loss=={"available":True,"lost":True};rec["actualRequestedGraphicsLoss"]=loss
                            closed=wait("actual trusted loss retirement",lambda q:q["disposed"] is True and len(q["losses"])==1,allow_closed=True)
                            assert closed["losses"][0]["trusted"] is True and closed["losses"][0]["actualLost"] is True and closed["raw"]==removed and closed["sourceWrites"]==1
                        else:
                            a=wait("actual bounded source extraction",lambda q:q["phase"]=="source-home",local_cap=420)
                            capture("04-source-home-same-support")
                            a=click("settle-source",lambda q:q["phase"]=="source-ready-to-carry",420)
                            page.locator("#carry-body").click(timeout=bounded(30000))
                            a=wait("actual bounded carry inspection pause",lambda q:q["phase"]=="carry-inspection",local_cap=720)
                            assert a["carryCount"]==500 and a["midPaused"] is True
                            capture("05-mid-route-same-body")
                            page.locator("#resume-carrier").click(timeout=bounded(30000))
                            a=wait("actual bounded receiver landing",lambda q:q["phase"]=="receiver-landing",local_cap=720)
                            capture("06-receiver-landing")
                            page.locator("#seat-body").click(timeout=bounded(30000))
                            a=wait("actual bounded candidate seat",lambda q:q["phase"]=="receiver-seated" and q["steps"]==1783,local_cap=420)
                            capture("07-receiver-nominal-seat")
                            full=audit(True);rec["seated"]=full
                            assert full["initialFingerprint"]==full["finalFingerprint"] and len(full["initialFingerprint"])==7
                            ids={q["mesh"]:[q["geometry"],q["material"]] for q in full["initialFingerprint"]}
                            assert len(set(q["geometry"] for q in full["initialFingerprint"]))==7 and len(set(q["material"] for q in full["initialFingerprint"]))==3
                            # Exact initial pad world from the genuine
                            # carrier/metric source approval receipt.
                            original=full["candidateReceipt"]["carrier"]["receipt"]["evidence"]["body"]["originalMountedPoseSourceLocal"]
                            frame=full["candidateReceipt"]["carrier"]["receipt"]["evidence"]["installation"]["sourceFrame"]
                            p0=[frame[0]*original[12]+frame[4]*original[13]+frame[8]*original[14]+frame[12],frame[1]*original[12]+frame[5]*original[13]+frame[9]*original[14]+frame[13],frame[2]*original[12]+frame[6]*original[13]+frame[10]*original[14]+frame[14]]
                            assert step_trace_valid(full["stepTrace"],p0,ids,full["sourceCounts"]["carrierUuid"],full["sourceCounts"]["supportUuid"],full["candidateReceipt"]["carrier"]["receipt"],full["sourceCounts"]["bodyUuid"])
                            assert full["sourceCounts"]["sourcePayload"]==0 and full["sourceCounts"]["attachedToReceiver"] is True and full["sourceCounts"]["sameMeshRefs"] is True
                            assert full["resetReceipt"]["actualUnchangedAdvanceCalls"]==16
                            assert full["commitReceipt"]["geometrySha256"]==GEOMETRY_SHA and full["commitReceipt"]["actualFixtureWriteCount"]==1
                            assert full["raw"]==removed and full["sourceWrites"]==1 and full["binding"]["removalWrites"]==1 and full["binding"]["leaseObservedActive"] is True
                            assert full["rootEvidence"]["ownerMapChanged"] is False and full["durableReceiverCustody"] is False and full["actualPhysicalInsertionVerified"] is False and full["operationQualified"] is False
                            assert all(x["trusted"] is True for x in full["events"] if x["kind"] in ("trusted-action","reticle-transfer","actual-source-coarse"))
                            assert len([x for x in full["events"] if x["kind"]=="actual-source-coarse"])==3
                            park=[x for x in full["mechanics"] if x["state"]["reticle"]=="moving"];assert len(park)>=2 and all(x["reticleDraws"]>0 and 0<x["dt"]<=.25 for x in park) and all(x["rafTime"]<y["rafTime"] for x,y in zip(park,park[1:]))
                            assert all(x["view"]=="marker" and x["cameraMatrix"]==park[0]["cameraMatrix"] and x["projection"]==park[0]["projection"] for x in park)
                            page.locator("#close-fixture").click(timeout=bounded(30000));closed=wait("actual explicit fixture close",lambda q:q["disposed"] is True,allow_closed=True)
                rec["closed"]=closed;rec["terminalAudit"]=audit(True)
                r=closed["cleanup"];assert r and r["errors"]==[] and r["sourceRootDetached"] is True and r["receiverRootDetached"] is True and r["canvasDetached"] is True and r["travelerDetached"] is True and r["supportRetired"] is True
                assert r["originalBodySceneChildren"]==0 and r["originalBodyMeshesDetached"] is True
                want=mounted if args.mode=="original-row" else removed+" " if args.mode=="stale" else removed
                assert r["rawAfterClose"]==want and r["rawBeforeClose"]==want and r["seedWrites"]==1 and r["removalWrites"]==(0 if args.mode=="original-row" else 1)
                if args.mode in ("candidate","original-row"):assert r["trusted"] is True
                owned=r["resources"];assert len({q["uuid"] for q in owned})==len(owned)
                accepted=[q for q in owned if q["kind"].startswith("accepted-body-")]
                assert collections.Counter(q["kind"] for q in accepted)=={"accepted-body-geometry":7,"accepted-body-material":3} and all(q["count"]==1 for q in accepted)
                support=[q for q in owned if q["kind"].startswith("inferred-support-")]
                if args.mode=="original-row":assert support==[]
                else:assert collections.Counter(q["kind"] for q in support)=={"inferred-support-geometry":1,"inferred-support-material":1} and all(q["count"]==1 for q in support)
                assert all(q["count"]==1 for q in owned),owned
                # Explicit actual same-origin peer lease reacquisition after
                # close. No write, no automatic source rearm.
                end=min(deadline,time.monotonic()+30);query=None
                while time.monotonic()<end:
                    query=peer.evaluate("async()=>await navigator.locks.query()")
                    if query=={"held":[],"pending":[]}:break
                    time.sleep(.1)
                assert query=={"held":[],"pending":[]}
                reacquired=peer.evaluate("""async k=>{let got=null;await navigator.locks.request(k,{mode:'exclusive',ifAvailable:true},lock=>{got=lock&&{name:lock.name,mode:lock.mode}});return {got,raw:localStorage.getItem(k),query:await navigator.locks.query()};}""",KEY)
                assert reacquired=={"got":{"name":KEY,"mode":"exclusive"},"raw":want,"query":{"held":[],"pending":[]}}
                rec["peerAfterClose"]=reacquired
                assert await_storage_events(storage_events,origin,mounted,removed,args.mode,deadline)
                assert context.cookies()==[] and peer.evaluate("async()=>await indexedDB.databases()")==[]
                assert peer.evaluate("()=>({local:Object.keys(localStorage),session:Object.keys(sessionStorage)})")=={"local":[KEY],"session":[]}
                exercised=True;save()
            except Exception:
                rec["failure"]=traceback.format_exc()
                if page is not None:
                    try:rec["partial"]=page.evaluate("()=>window.handoffQA?.full()??null")
                    except Exception as e:rec["partialError"]=str(e)
                    try:page.screenshot(path=str(out/"failure.png"),timeout=10000)
                    except Exception as e:rec["failureScreenshotError"]=str(e)
                save();raise
            finally:
                if context is not None:v12.attempt_close("contextClosed",context.close,closure,cleanup_errors)
                if browser is not None:
                    def close_browser():
                        browser.close();assert not browser.is_connected()
                    v12.attempt_close("browserClosed",close_browser,closure,cleanup_errors)
                save()
        closure["playwrightExited"]=True
    except BaseException as e:
        failure=e;rec.setdefault("failure",traceback.format_exc())
    finally:
        if server is not None:
            v12.attempt_close("serverShutdown",server.shutdown,closure,cleanup_errors)
            v12.attempt_close("serverSocketClosed",server.server_close,closure,cleanup_errors)
            def stop_thread():
                server.qa_thread.join(timeout=5);assert not server.qa_thread.is_alive()
            v12.attempt_close("serverThreadStopped",stop_thread,closure,cleanup_errors)
        rec["verified"]=(exercised is True and failure is None and all(closure[k] is True for k in v12.CLOSURE_KEYS) and diag_clean() and origin is not None and storage_events_valid(storage_events,origin,mounted,removed,args.mode))
        if not rec["verified"] and failure is None:rec["failure"]="Actual terminal diagnostics/closure/storage receipt refused"
        save()
    if failure is not None:raise failure
    assert rec["verified"] is True,(rec.get("failure"),closure,cleanup_errors)
def await_storage_events(events,origin,mounted,removed,mode,deadline):
    # CDP event callbacks require a subsequent ordinary Playwright event
    # poll. The caller has already observed the actual peer lock closure.
    # No synthetic events, filtering or duplicate elimination.
    return storage_events_valid(events,origin,mounted,removed,mode)

if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--self-test",action="store_true")
    p.add_argument("--dist",default=str(ROOT/"dist"));p.add_argument("--artifacts")
    p.add_argument("--mode",choices=("candidate","original-row","stale","loss"))
    p.add_argument("--stage-seconds",type=int,choices=(1200,),default=1200)
    a=p.parse_args()
    if a.self_test:pure_tests()
    else:
        if not a.artifacts or not a.mode:p.error("Actual fixture requires --artifacts and --mode")
        test_browser(a)
