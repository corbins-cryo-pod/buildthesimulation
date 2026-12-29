"""Offline exact selected 64D short source GDS record inventory.
Strict flattened pinned 2017 reticle reader; not a generic GDS importer,
fabrication model, manufactured die, attachment or electrical qualification.
The historical route-only artwork stays byte-identical. This additive
sidecar carries the five source outline records, raw channel-fragment
identity, 31 unassigned marking polygons and exact opening record ids.
All topology and area assertions use integer 1 nm database coordinates.
"""
from pathlib import Path
from hashlib import sha256, sha1
from collections import Counter
from itertools import combinations
import argparse, gzip, json, math, struct, subprocess

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / "docs/equipment-development/08-02-source"
GDS = SOURCE / "masmanidis-reticle-2017.gds.gz"
HISTORICAL = ROOT / "public/simulations/foundry/cleanroom-64d-artwork.js"
OUTPUT = ROOT / "public/simulations/foundry/cleanroom-64d-die-artwork.js"
COMMIT = "4bb0c3a7a4114be53866ccf2aaddf6b134ccc897"
GDS_SHA = "6280f2dab658c92e365e71d5bc9341f1b327fbdbd8b4d559208b42638ec653cf"
GDS_BLOB = "c74affa5ae562fdd17892595aa89acd85d205c47"
GZIP_SHA = "c91c2bb63b096b4b47aea66326c3ddd85c3fbb6b2729bc9a77d6621aab8cd5da"
GZIP_BLOB = "95228d7f582959929b17408cfc647dd8549b69cd"
HIST_SHA = "8654bb1f5d9c5cadc1265d70ed0780773dc73efd7e5105a31a295535af2889a9"
LICENSE_SHA = "992965c9726422b130d7a58e7894dcfaef5f7e2aafc5141fc5512c6c3c64ee41"
ORIGIN = (7019182, 10975018)
OUTLINE_IDS = (32517, 32518, 32519, 32938, 32939)
MARK_IDS = tuple(range(32520, 32551))


def require(ok, message):
    if not ok:
        raise ValueError(message)


def dbu(ring):
    return [(round(x*1000), round(y*1000)) for x, y in ring]


def um(ring):
    return [[x/1000, y/1000] for x, y in ring]


def bbox(p):
    return min(x for x,y in p), min(y for x,y in p), max(x for x,y in p), max(y for x,y in p)


def edges(p):
    return zip(p, p[1:] + p[:1])


def area2(p):
    return abs(sum(x*d-c*y for (x,y),(c,d) in edges(p)))


def orient(a,b,c):
    return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])


def contains(poly, q, denominator=1):
    """Exact winding parity for integers or doubled integer midpoint."""
    x,y = q
    inside = False
    for (a,b),(c,d) in edges(poly):
        ax,ay,cx,cy = a*denominator,b*denominator,c*denominator,d*denominator
        cross = (c-a)*(y-ay)-(d-b)*(x-ax)
        if not cross and min(ax,cx)<=x<=max(ax,cx) and min(ay,cy)<=y<=max(ay,cy):
            return 0
        if (ay>y)!=(cy>y) and cross*(d-b)>0:
            inside = not inside
    return 1 if inside else -1


def on(a,b,p):
    return not orient(a,b,p) and min(a[0],b[0])<=p[0]<=max(a[0],b[0]) and min(a[1],b[1])<=p[1]<=max(a[1],b[1])


def crossing(a,b,c,d):
    return orient(a,b,c)*orient(a,b,d)<0 and orient(c,d,a)*orient(c,d,b)<0


def intersects(a,b,c,d):
    return crossing(a,b,c,d) or on(a,b,c) or on(a,b,d) or on(c,d,a) or on(c,d,b)


def midpoints(poly):
    return [(a[0]+b[0],a[1]+b[1]) for a,b in edges(poly)]


def bbox_intersects(p,q,positive=False):
    a,b,c,d = bbox(p); x,y,z,w = bbox(q)
    dx,dy=min(c,z)-max(a,x),min(d,w)-max(b,y)
    return dx>0 and dy>0 if positive else dx>=0 and dy>=0


def enclosed(p,q):
    return (all(contains(p,x)>=0 for x in q) and all(contains(p,x,2)>=0 for x in midpoints(q))
            and not any(crossing(a,b,c,d) for a,b in edges(p) for c,d in edges(q)))


def canonical(p):
    variants=[]
    for q in (p,list(reversed(p))):
        k=min(range(len(q)),key=lambda i:q[i])
        variants.append(tuple(q[k:]+q[:k]))
    return min(variants)


def interacts(p,q):
    return bbox_intersects(p,q) and (
        any(contains(p,x)>=0 for x in q) or any(contains(q,x)>=0 for x in p)
        or any(intersects(a,b,c,d) for a,b in edges(p) for c,d in edges(q)))


def interior_overlap(p,q):
    return bbox_intersects(p,q,True) and (
        canonical(p)==canonical(q) or any(contains(p,x)>0 for x in q) or any(contains(q,x)>0 for x in p)
        or any(contains(p,x,2)>0 for x in midpoints(q)) or any(contains(q,x,2)>0 for x in midpoints(p))
        or any(crossing(a,b,c,d) for a,b in edges(p) for c,d in edges(q)))


def read_flat_gds():
    compressed=GDS.read_bytes()
    require(len(compressed)==2203676 and sha256(compressed).hexdigest()==GZIP_SHA,"Unexpected lossless GDS archive hash/size")
    require(sha1(b"blob "+str(len(compressed)).encode()+b"\0"+compressed).hexdigest()==GZIP_BLOB,"Unexpected compressed Git blob")
    data=gzip.decompress(compressed)
    require(len(data)==5861376 and sha256(data).hexdigest()==GDS_SHA,"Unexpected GDS size/hash")
    require(sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()==GDS_BLOB,"Unexpected GDS Git blob")
    require(sha256((SOURCE/"MASMANIDIS-LICENSE.txt").read_bytes()).hexdigest()==LICENSE_SHA,"Unexpected MIT license")
    require(sha256(HISTORICAL.read_bytes()).hexdigest()==HIST_SHA,"Historical artwork changed")
    p=0; record_count=0; records=[]; current=None; types=Counter(); units=None; structure=None
    while p<len(data):
        if data[p:p+4]==b"\0"*4:
            require(len(data)-p==42 and not any(data[p:]),"Unexpected GDS padding")
            break
        n,t,kind=struct.unpack_from(">HBB",data,p)
        require(n>=4 and n%2==0 and p+n<=len(data),"Invalid GDS record framing")
        payload=data[p+4:p+n]; types[t]+=1
        if t==3:
            require(kind==5 and len(payload)==16,"Invalid GDS units")
            def real8(b):
                return (-1 if b[0]&128 else 1)*16**((b[0]&127)-64)*int.from_bytes(b[1:],"big")/2**56
            units=(real8(payload[:8]),real8(payload[8:]))
            require(math.isclose(units[0],1.0,rel_tol=1e-14) and math.isclose(units[1],1e-9,rel_tol=1e-14),"Unexpected DBU")
        elif t==6:
            structure=payload.rstrip(b"\0").decode("ascii")
            require(structure=="NeuroNex_reticle_2017","Unexpected GDS structure")
        elif t==8:
            require(current is None and kind==0 and not payload,"Unexpected BOUNDARY")
            current={"ordinal":len(records),"sequence":[]}
        elif t in (13,14,16,17):
            require(current is not None,"Element record outside boundary")
            current["sequence"].append(t)
            if t==13:
                require(kind==2 and len(payload)==2,"Invalid layer")
                current["layer"]=struct.unpack(">h",payload)[0]
            elif t==14:
                require(kind==2 and payload==b"\0\0","Unexpected datatype")
            elif t==16:
                require(kind==3 and len(payload)%8==0 and len(payload)>=32,"Invalid XY boundary")
                values=struct.unpack(">"+"i"*(len(payload)//4),payload)
                points=[(values[i]-ORIGIN[0],values[i+1]-ORIGIN[1]) for i in range(0,len(values),2)]
                require(points[0]==points[-1],"Unclosed boundary")
                current["poly"]=points[:-1]
            elif t==17:
                require(kind==0 and not payload and current.pop("sequence")==[13,14,16,17],"Unexpected boundary record order")
                require(current.get("layer") in (1,2,3,5),"Unexpected GDS layer")
                records.append(current); current=None
        else:
            require(t in (0,1,2,4,5,7),"Nonflattened/unsupported record")
        p+=n;record_count+=1
    require(current is None and record_count==253998 and len(records)==50798 and structure is not None and units is not None,"Unexpected flattened record count")
    require(Counter(r["layer"] for r in records)==Counter({1:41190,3:9216,2:391,5:1}),"Unexpected source layers")
    require(types==Counter({8:50798,13:50798,14:50798,16:50798,17:50798,0:1,1:1,2:1,3:1,5:1,6:1,7:1,4:1}),"Unexpected GDS structure")
    return records


def historical_data():
    code="import {artwork64D,source64D,channelMapping64D} from './public/simulations/foundry/cleanroom-64d-artwork.js';console.log(JSON.stringify({artwork64D,source64D,channels:Array.from({length:64},(_,i)=>channelMapping64D(i+1))}));"
    result=json.loads(subprocess.check_output(["node","--input-type=module","-e",code],cwd=ROOT,text=True))
    require(tuple(result["source64D"]["originDb"])==ORIGIN and result["source64D"]["reticleSha256"]==GDS_SHA and result["source64D"]["upstreamCommit"]==COMMIT,"Historical reticle provenance mismatch")
    return result


def extract():
    records=read_flat_gds();old=historical_data();A=old["artwork64D"];mapping=old["channels"]
    historical=dbu(A["outlineUm"][:-1])
    require(len(historical)==21,"Historical outline vertex count changed")
    # The two genuine nonzero-area shoulder records have a repeated
    # zero-area backtrack. Preserve original raw rings in the sidecar;
    # replace the old corner's perimeter by the two outer vertices.
    require(records[32517]["poly"]==[(-25000,-2365000),(-25000,-2345000),(-25000,-2365000),(-45000,-2365000),(-25000,-2345000)],"Left source shoulder changed")
    require(records[32518]["poly"]==[(65000,-2365000),(65000,-2345000),(65000,-2365000),(85000,-2365000),(65000,-2345000)],"Right source shoulder changed")
    outline=historical[:]
    i=outline.index((-25000,-2365000)); outline[i:i+1]=[(-45000,-2365000),(-25000,-2345000)]
    i=outline.index((65000,-2365000)); outline[i:i+1]=[(65000,-2345000),(85000,-2365000)]
    require(len(outline)==23 and area2(outline)==5549322064070 and area2(outline)-area2(historical)==800000000,"Unexpected exact corrected outline")
    selected=[r for r in records if r["layer"] in (1,2,3) and bbox_intersects(outline,r["poly"]) and interacts(outline,r["poly"])]
    layer2=[r for r in selected if r["layer"]==2]
    require(tuple(r["ordinal"] for r in layer2)==OUTLINE_IDS,"Source outline is not exactly five connected records")
    require(all(enclosed(outline,r["poly"]) for r in layer2),"Outline component crosses perimeter")
    # Raw shoulder components are nonzero triangles despite repeated path
    # vertices. Their interiors and the other three components are disjoint.
    # Normalize only for overlap testing, never change retained raw records.
    def simple_component(r):
        p=r["poly"]
        return list(dict.fromkeys(p)) if r["ordinal"] in (32517,32518) else p
    require(not any(interior_overlap(simple_component(a),simple_component(b)) for a,b in combinations(layer2,2)),"Outline components overlap interiors")
    require(sum(area2(r["poly"]) for r in layer2)==area2(outline),"Raw outline area mismatch")
    M=list(map(dbu,A["metalPolysUm"]));B=list(map(dbu,A["bondOpeningPolysUm"]))
    S=[dbu([(x-5,z-5),(x+5,z-5),(x+5,z+5),(x-5,z+5)]) for x,z in A["sitesUm"]]
    require(len(M)==len(B)==len(S)==len(mapping)==64 and A["siteOpeningUm"]==[10,10],"Historical channel/opening changed")
    layer3=[r for r in selected if r["layer"]==3]
    claimed_openings=[]
    for i,m in enumerate(mapping):
        require(m["channel"]==i+1,"Historical channel ordering changed")
        a,b=records[m["siteRecord"]],records[m["bondRecord"]]
        require(a["layer"]==b["layer"]==3 and canonical(a["poly"])==canonical(S[i]) and canonical(b["poly"])==canonical(B[i]),"Raw opening does not match historical channel")
        require(enclosed(M[i],S[i]) and enclosed(M[i],B[i]),"Source opening crosses own metal")
        require(enclosed(outline,M[i]),"Exported signal polygon crosses source silicon perimeter")
        claimed_openings += [a["ordinal"],b["ordinal"]]
    require(len(set(claimed_openings))==128 and sorted(claimed_openings)==[r["ordinal"] for r in layer3],"Layer3 has unmapped or duplicate openings")
    layer1=[r for r in selected if r["layer"]==1]
    require(len(layer1)==610 and all(enclosed(outline,r["poly"]) for r in layer1),"Layer1 crosses selected source perimeter")
    channel_fragments=[[] for _ in range(64)];marks=[]
    for raw in layer1:
        p=raw["poly"]; hits=[i for i,q in enumerate(M) if bbox_intersects(q,p) and enclosed(q,p)]
        require(len(hits)<=1,"Source fragment mapped to multiple channels")
        if hits:channel_fragments[hits[0]].append(raw)
        else:marks.append(raw)
    require(len(marks)==31 and tuple(r["ordinal"] for r in marks)==MARK_IDS,"Unexpected unassigned source marks")
    require(sum(map(len,channel_fragments))==579 and all(8<=len(v)<=11 for v in channel_fragments),"Unexpected signal source fragment count")
    for i,frags in enumerate(channel_fragments):
        require(sum(area2(r["poly"]) for r in frags)==area2(M[i]),f"Channel {i+1}: raw area/union mismatch")
        require(not any(interior_overlap(a["poly"],b["poly"]) for a,b in combinations(frags,2)),f"Channel {i+1}: overlapping interiors")
    require(not any(interacts(a,b) for a,b in combinations(M,2)),"Distinct nominal signal polygons touch")
    require(not any(interior_overlap(a["poly"],b["poly"]) for a,b in combinations(marks,2)),"Source marking interiors overlap")
    require(not any(interacts(r["poly"],q) for r in marks for q in M),"Source mark touches neural route")
    return {
        "schema":"bts.masmanidis.64d.nominal-reticle-die.v1",
        "units":"um","source":{"repository":"https://github.com/sotmasman/Silicon-microprobes","commit":COMMIT,"file":"reticle 2017 GDS.gds","sha256":GDS_SHA,"gitBlob":GDS_BLOB,"bytes":5861376,
        "archive":{"file":GDS.name,"bytes":2203676,"sha256":GZIP_SHA,"gitBlob":GZIP_BLOB,"encoding":"gzip -n -9, exact lossless original bytes after decompression"},
        "license":"MIT (pinned MASMANIDIS-LICENSE.txt)","dbuUm":.001,"originDb":list(ORIGIN),"recordIdentity":"zero-based flattened BOUNDARY ordinal","layerRoles":{"1":"metal pattern","2":"silicon profile","3":"insulation openings"},
        "historicalArtworkSha256":HIST_SHA,"selection":"Source-marked 64D short, not a wafer/device serial or manufactured instance."},
        "outline":{"recordIds":list(OUTLINE_IDS),"polygonUm":um(outline),"boundsUm":[v/1000 for v in bbox(outline)],"areaUm2":area2(outline)/2e6,"historicalAreaUm2":area2(historical)/2e6,
        "rawComponents":[{"recordId":r["ordinal"],"polygonUm":um(r["poly"]),"areaUm2":area2(r["poly"])/2e6} for r in layer2]},
        "channels":[{"channel":i+1,"siteOpeningRecordId":m["siteRecord"],"bondOpeningRecordId":m["bondRecord"],"metalFragmentRecordIds":[r["ordinal"] for r in channel_fragments[i]],
        "metalAreaTwiceDbu2":area2(M[i]),"siteOpeningAreaTwiceDbu2":area2(S[i]),"bondOpeningAreaTwiceDbu2":area2(B[i])} for i,m in enumerate(mapping)],
        "unassignedMarks":[{"recordId":r["ordinal"],"polygonUm":um(r["poly"]),"areaUm2":area2(r["poly"])/2e6,"channel":None} for r in marks],
        "sourceMarkText":"Direct visual reading of original marking polygons: Ucla (script), NeuroNex, 64D short (twice). Source design identity only, not a serial or observed fabricated mark.",
        "coverage":{"selectedSourceLayer1Records":610,"neuralFragmentRecords":579,"unassignedMarkRecords":31,"selectedSourceLayer2Records":5,"selectedSourceLayer3Records":128,"signalPolygons":64,
        "allSourceRecordMembershipVerified":True,"signalFragmentAreaAndNoPositiveInteriorOverlap":True,"unassignedMarksHaveNoSignalAssignment":True},
        "publishedNominal":{"siliconDeviceLayerUm":21,"metalStackUm":{"TiBottom":.010,"Au":.100,"TiTop":.010,"total":.120},"insulationLayerApproxUm":.4,
         "source":"Yang et al. J Neural Eng 17:016036 (2020), §2.2 and Fig.3","sourceUrl":"https://doi.org/10.1088/1741-2552/ab581a",
         "scope":"Published SOI device and material nominal values, not measured finish, top/under film registration or mounted stack."},
        "actualFabricatedDie":None,"actualRegisteredPose":None,"actualEndpointDeltaZUm":None,"actualAdhesiveThicknessUm":None,"actualMetalHeightUm":None,"actualInsulationGeometry":None,"operationQualified":False,"measuredElectricalContinuity":False,"bondCreated":False,"conductiveEdge":None,
    }


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    mode=ap.add_mutually_exclusive_group(required=True);mode.add_argument("--write",action="store_true");mode.add_argument("--check",action="store_true")
    args=ap.parse_args();data=extract()
    notice=(SOURCE/"MASMANIDIS-LICENSE.txt").read_bytes().decode("utf-8")
    require(notice.endswith("\n") and "*/" not in notice,"Invalid source license notice")
    output=("// Generated by scripts/equipment-models/08-02/extract-64d-die.py from the pinned MIT 2017 GDS.\n"
            "/* Original source copyright and permission notice:\n"+notice+"*/\n"
            "// Additive selected source die evidence; historical route-only artwork remains unchanged.\n"
            "const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};\n"
            "export const sourceDie64D=freeze("+json.dumps(data,ensure_ascii=False,separators=(",",":"),sort_keys=True)+" );\n").encode()
    if args.write:OUTPUT.write_bytes(output)
    else:require(OUTPUT.read_bytes()==output,"Generated source die evidence differs; run --write only in a reviewed source lane")
    print("64D short die: exact 5 outline / 579 neural fragments / 31 unassigned marks / 128 openings; no actual mount or bond qualification.")


if __name__=="__main__":
    main()
