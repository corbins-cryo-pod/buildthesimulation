"""Deterministically extract ONE exact 64-channel PCB design and author maps.
This is a strict reader for the pinned LinkCAD/Excellon export, not a general
Gerber parser or proof of fabricated connectivity. No network, CAD or execution
of the source MATLAB scripts. All calculations use original integer nm.
"""
from pathlib import Path
from hashlib import sha256, sha1
from decimal import Decimal
from collections import Counter
from zipfile import ZipFile
import argparse, json, re

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / "docs/equipment-development/08-02-source"
OUTPUT = ROOT / "public/simulations/foundry/cleanroom-64d-pcb-artwork.js"
STATION_ALIAS = ROOT / "public/equipment-prototypes/08-02/current/pcb64d-gerber-data.mjs"
ALIAS = b"// Compatibility alias: the Foundry and standalone read one exact source module.\nexport {pcb64D} from '../../../simulations/foundry/cleanroom-64d-pcb-artwork.js';\n"
COMMIT = "4bb0c3a7a4114be53866ccf2aaddf6b134ccc897"
REPO = "https://github.com/sotmasman/Silicon-microprobes"
PCB_SHA = "1c84020f2a96d9f899408ec499ba0124fa1215fe980ef4a6ef41212a6c4cd33f"
PCB_BLOB = "9eeb5ea9ea5452a422ff715c1d0249e939a5dc68"
MAP_SHA = "169ed58fc2859f4061dff158cd9b42da2acad9d0f5282e399d9e6c1ba45bb918"
MAP_BLOB = "66d6882441b41f6bee07de06916628fb3b24d608"
LICENSE_SHA = "992965c9726422b130d7a58e7894dcfaef5f7e2aafc5141fc5512c6c3c64ee41"


def require(ok, message):
    if not ok:
        raise ValueError(message)


def verify(path, digest, blob):
    b = path.read_bytes()
    require(sha256(b).hexdigest() == digest, f"Unexpected archive SHA256: {path.name}")
    require(sha1(b"blob " + str(len(b)).encode() + b"\0" + b).hexdigest() == blob, f"Unexpected Git blob: {path.name}")


def mm_to_nm(value):
    return int(Decimal(value) * 1_000_000)


def parse_gerber(raw):
    """Strict subset emitted by the pinned sources: absolute metric, modal XY,
    circular/rectangle apertures, linear region outlines and D03 flashes."""
    aps, flashes, regions = {}, [], []
    xy = [None, None]
    d = None
    region = None
    fmt = metric = False
    for item in raw.decode("ascii").split("*"):
        token = item.strip().replace("%", "").strip()
        if not token or token.startswith("G04") or token == "M02":
            continue
        if token == "FSLAX36Y36":
            fmt = True
            continue
        if token == "MOMM":
            metric = True
            continue
        aperture = re.fullmatch(r"ADD(\d+)([RC]),([0-9.]+)(?:X([0-9.]+))?", token)
        if aperture:
            idx, shape, w, h = aperture.groups()
            aps[int(idx)] = (shape, mm_to_nm(w), mm_to_nm(h or w))
            continue
        select = re.fullmatch(r"G54D(\d+)", token)
        if select:
            d = int(select[1])
            require(d in aps, "Undefined aperture")
            continue
        if token == "G36":
            require(region is None, "Nested Gerber region")
            region = []
            continue
        if token == "G37":
            require(region is not None and len(region) >= 4 and region[0] == region[-1], "Nonclosed or empty region")
            regions.append(region)
            region = None
            continue
        coord = re.fullmatch(r"(?:G01)?(?:X(-?\d+))?(?:Y(-?\d+))?D(01|02|03)", token)
        require(coord and fmt and metric, f"Unsupported Gerber token: {token[:80]}")
        for k, v in enumerate(coord.groups()[:2]):
            if v is not None:
                xy[k] = int(v)
        require(all(v is not None for v in xy), "Missing modal coordinate")
        op = coord[3]
        if op == "03":
            require(region is None and d in aps, "Unexpected flash")
            flashes.append((d, tuple(xy)))
        else:
            require(region is not None and d in aps, "Unexpected stroke outside linear region")
            require((op == "02") == (len(region) == 0), "Unexpected region path")
            region.append(tuple(xy))
    require(region is None and fmt and metric, "Incomplete or unsupported Gerber")
    return aps, flashes, regions


def bounds(points):
    return (min(x for x, y in points), min(y for x, y in points),
            max(x for x, y in points), max(y for x, y in points))


def in_box(p, box):
    return box[0] <= p[0] <= box[2] and box[1] <= p[1] <= box[3]


def rectangle(center, size):
    x, y = center
    w, h = size
    return (x-w/2, y-h/2, x+w/2, y+h/2)


def boxes_overlap(a, b):
    return a[0] <= b[2] and b[0] <= a[2] and a[1] <= b[3] and b[1] <= a[3]


def overlap_edges(poly, box):
    """Closed-polygon/rectangle intersection, including exact edge contact."""
    if not boxes_overlap(bounds(poly), box):
        return False
    if any(in_box(p, box) for p in poly):
        return True
    corners = [(box[0], box[1]), (box[2], box[1]), (box[2], box[3]), (box[0], box[3])]
    def cross(a, b, c):
        return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    def hit(a, b, c, d):
        return (boxes_overlap(bounds([a,b]), bounds([c,d])) and
                cross(a,b,c)*cross(a,b,d) <= 0 and cross(c,d,a)*cross(c,d,b) <= 0)
    for a, b in zip(poly, poly[1:]):
        if any(hit(a,b,c,d) for c,d in zip(corners,corners[1:]+corners[:1])):
            return True
    # Handles a flash entirely within a simple source region.
    x, y = corners[0]
    return sum((a[1] > y) != (b[1] > y) and x < a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1])
               for a,b in zip(poly,poly[1:])) % 2 == 1


def drill_source(raw, board):
    sizes, holes, ordinals = {}, [], {}
    tool = None
    coordinate_ordinal=0
    for line in raw.decode("ascii").splitlines():
        if line in ("M48", "INCH,LZ", "%", "G05", "M30", ""):
            continue
        match = re.fullmatch(r"T(\d+)C([0-9.]+)", line)
        if match:
            sizes[int(match[1])] = int(Decimal(match[2])*25_400_000)
            continue
        match = re.fullmatch(r"T(\d+)", line)
        if match:
            tool = int(match[1])
            require(tool == 0 or tool in sizes, "Undefined drill tool")
            continue
        match = re.fullmatch(r"X(-?\d+)Y(-?\d+)", line)
        require(match is not None and tool in sizes, f"Unsupported drill record: {line}")
        # Pinned export's 2.4 inch format omits right-hand trailing zeros.
        # Its physical interpretation is independently checked by via matches.
        def coord(s):
            n = s.lstrip("-")
            require(len(n) <= 6, "Unsupported Excellon coordinate")
            return (-1 if s.startswith("-") else 1) * int(n.ljust(6, "0")) * 2540
        p = tuple(coord(v) for v in match.groups())
        coordinate_ordinal+=1
        if in_box(p, board):
            holes.append((tool, p))
            ordinals[(tool,p)]=coordinate_ordinal
    require(sizes == {1:152400, 2:203200}, "Unexpected source drill tools")
    return sizes, holes, ordinals


def source_mapping(z):
    pre = "microprobe wiring/"
    def read(name):
        return z.read(pre + name).decode("ascii")
    # Extract numeric arrays only. Never execute MATLAB source.
    def table(name, ident, cols):
        body = re.search(ident + r"=\[\s*(.*?)\];", read(name), re.S)
        require(body is not None, f"Missing {ident}")
        rows = [list(map(int, line.split())) for line in body[1].splitlines() if line.strip()]
        require(all(len(row) == cols for row in rows), f"Bad source table {name}")
        return rows
    base = "headstage and pcb wiring/"
    pcb = table(base+"wiring_64chPCB.m","pcbwiring",3)
    amp = table(base+"Intan_128ch_headstage.m","headstagewiring",2)
    require(len(pcb)==64 and len(amp)==128 and [r[0] for r in pcb]==list(range(1,65)) and
            [r[0] for r in amp]==list(range(1,129)), "Incomplete source map")
    require(all(t==65-ch and b==ch for ch,t,b in pcb), "Unexpected source face convention")
    require("ch. 1 is at top left of PCB" in read("probe_64D.m") and
            "counter-clockwise" in read("probe_64D.m") and "s.channels=s.channels-1" in read("probe_64D.m") and
            "connector_position='top'" in read("probe_64D.m") and
            "connector_position='bottom'" in read("probe_64D_bottom.m"), "Source convention differs")
    return [{"channel":ch,"authorConnector":{"top":t,"bottom":b},
             "intanZero":{"top":amp[t-1][1]-1,"bottom":amp[b-1][1]-1}}
            for ch,t,b in pcb]


def generate():
    pcb_path = SOURCE/"masmanidis-64ch-pcb.zip"
    map_path = SOURCE/"masmanidis-electrode-maps.zip"
    verify(pcb_path, PCB_SHA, PCB_BLOB)
    verify(map_path, MAP_SHA, MAP_BLOB)
    license_text = (SOURCE/"MASMANIDIS-LICENSE.txt").read_text(encoding="utf-8")
    require(sha256((SOURCE/"MASMANIDIS-LICENSE.txt").read_bytes()).hexdigest()==LICENSE_SHA,"Unexpected MIT license bytes")
    with ZipFile(pcb_path) as z, ZipFile(map_path) as mz:
        require(z.testzip() is None and mz.testzip() is None, "Archive CRC failure")
        require(set(z.namelist())=={"board_outline.gbr","top_copper.gbr","bottom_copper.gbr",
                 "top_solder_mask.gbr","bottom_solder_mask.gbr","drill.drl","readme.txt"}, "Unexpected archive members")
        require("soldermasks are negative" in z.read("readme.txt").decode("ascii"), "Unknown mask polarity")
        ap, _, outlines = parse_gerber(z.read("board_outline.gbr"))
        board = bounds(outlines[0])
        width, height = board[2]-board[0], board[3]-board[1]
        require(len(outlines)==396 and width==9380400 and height==20000002, "Unexpected source panel")
        midpoint = (board[0]+board[2])/2
        top = board[3]
        outline_dims = Counter((b[2]-b[0],b[3]-b[1]) for b in map(bounds,outlines))
        require(outline_dims=={(9380400,20000002):374,(9380400,20000003):22},"Unexpected panel outline variants")
        def local(p):
            return [(p[0]-midpoint)/1000, (p[1]-top)/1000]
        def size(d):
            return list(ap[d][1:])
        def um(s):
            return [v/1000 for v in s]
        boundary, layer_records = {}, {}
        def select(name):
            apertures, f, r = parse_gerber(z.read(name))
            require(apertures==ap, f"Source aperture mismatch {name}")
            chosen_f, chosen_r, flash_ordinals = [], [], []
            for ordinal,(d,p) in enumerate(f,1):
                box=rectangle(p,apertures[d][1:])
                if in_box(p,board):
                    require(in_box(box[:2],board) and in_box(box[2:],board), f"Selected flash overhangs board: {name}")
                    chosen_f.append((d,p))
                    flash_ordinals.append(ordinal)
                else:
                    require(not boxes_overlap(box,board), f"External flash crosses chosen board: {name}")
            for i,poly in enumerate(r):
                if all(in_box(q,board) for q in poly):
                    chosen_r.append((i+1,poly))
                else:
                    require(not boxes_overlap(bounds(poly),board), f"External region bbox crosses chosen board: {name}")
            boundary[name]={"selectedFlashes":len(chosen_f),"selectedRegions":len(chosen_r),
                            "selectedFlashOverhang":0,"externalFlashOverlap":0,"externalRegionBoundsOverlap":0}
            layer_records[name]={"flashes":[(i,d,p) for i,(d,p) in zip(flash_ordinals,chosen_f)],"regions":chosen_r}
            return chosen_f, chosen_r
        tf, tr = select("top_copper.gbr")
        bf, br = select("bottom_copper.gbr")
        tm, _ = select("top_solder_mask.gbr")
        bm, _ = select("bottom_solder_mask.gbr")
        def d03(f, d): return [p for k,p in f if k==d]
        fingers, terminals, vias = [d03(tf,d) for d in (17,11,12)]
        masks = d03(tm,18)
        require(len(tr)==len(fingers)==len(terminals)==len(vias)==64 and len(masks)==1, "Unexpected selected board copper")
        require(not d03(bf,17) and not d03(bm,18) and len(br)==2, "Unexpected backside geometry")
        require(sorted(d03(bf,11))==sorted(terminals) and sorted(d03(bf,12))==sorted(vias), "Top/bottom pad mismatch")
        require(sorted(d03(tm,11))==sorted(terminals)==sorted(d03(bm,11)), "Terminal mask mismatch")
        require(ap[17]==("R",203200,50800) and ap[18]==("R",1797000,3770229) and
                ap[11]==("R",660000,220000) and ap[12]==("R",304800,304800),"Unexpected source aperture size")
        mask = rectangle(masks[0],size(18))
        # Central mask-open floor evidence: inspect every top-copper flash
        # and filled trace whose Y extent intersects the exposed mask strip.
        in_mask_y = [(d,p) for d,p in tf if rectangle(p,size(d))[1]<=mask[3] and rectangle(p,size(d))[3]>=mask[1]]
        require(len(in_mask_y)==64 and all(d==17 for d,p in in_mask_y),"Unexpected central strip flashes")
        flash_clearance=min(abs(p[0]-midpoint)-size(d)[0]/2 for d,p in in_mask_y)
        trace_clearance=[]
        for _,poly in tr:
            lo,yl,hi,yh=bounds(poly)
            if yl<=mask[3] and yh>=mask[1]:
                require(hi<midpoint or lo>midpoint,"Trace crosses central mask-open strip")
                trace_clearance.append(min(abs(lo-midpoint),abs(hi-midpoint)))
        require(flash_clearance==495300 and min(trace_clearance)==698500,"Unexpected central strip copper clearance")
        rects=[rectangle(p,size(17)) for p in fingers]
        mask_margins=[min(r[0] for r in rects)-mask[0],mask[2]-max(r[2] for r in rects),
                      min(r[1] for r in rects)-mask[1],mask[3]-max(r[3] for r in rects)]
        dsize, holes, drill_ordinals = drill_source(z.read("drill.drl"),board)
        via_holes = [p for k,p in holes if k==1]
        require(len(via_holes)==64 and len([p for k,p in holes if k==2])==1, "Unexpected drill count")
        def side_rows(ps):
            return {label:sorted((p for p in ps if (p[0]<midpoint)==(label=="L")),key=lambda p:-p[1])
                    for label in ("L","R")}
        fside, tside, vside = map(side_rows,(fingers,terminals,vias))
        rows, used_tr, used_t, used_v, used_h = [],set(),set(),set(),set()
        for side in ("L","R"):
            require(len(fside[side])==len(tside[side])==len(vside[side])==32,"Unexpected row count")
            for i, p in enumerate(fside[side]):
                pbox = rectangle(p,size(17))
                require(in_box(pbox[:2],mask) and in_box(pbox[2:],mask),"Finger not fully exposed in source mask")
                candidates=[j for j,(_,poly) in enumerate(tr) if overlap_edges(poly,pbox)]
                require(len(candidates)==1 and candidates[0] not in used_tr, "Nonunique trace at bond finger")
                j=candidates[0];used_tr.add(j)
                end=[q for q in terminals if overlap_edges(tr[j][1],rectangle(q,size(11)))]
                require(len(end)==1 and end[0] not in used_t,"Nonunique connector target")
                end=end[0];used_t.add(end)
                require(end==tside[side][31-i],"Incorrect same-side reverse terminal row")
                # The plated-via design path is geometric. Both D12 lands overlap
                # the same D11 edge and one drill is registered on their centre.
                v=[q for q in vias if boxes_overlap(rectangle(q,size(12)),rectangle(end,size(11)))]
                require(len(v)==1 and v[0] not in used_v and v[0]==vside[side][31-i],"Nonunique via land")
                v=v[0];used_v.add(v)
                h=[q for q in via_holes if (v[0]-q[0])**2+(v[1]-q[1])**2<=2000**2]
                require(len(h)==1 and h[0] not in used_h,"Drill is unregistered or nonunique")
                h=h[0];used_h.add(h)
                rows.append({"id":f"PCB-{side}{i+1:02}","side":side,"row":i+1,"centerUm":local(p),
                            "sourcePanelCenterMm":[v/1_000_000 for v in p],
                            "tracePolygonUm":[local(q) for q in tr[j][1]],"traceSourceRegion":tr[j][0],
                            "connectorRow":32-i,"connectorCenterUm":local(end),
                            "viaCenterUm":local(v),"drillCenterUm":local(h),
                            "drillOffsetUm":round((((h[0]-v[0])**2+(h[1]-v[1])**2)**.5)/1000,9)})
        require(all(len(s)==64 for s in (used_tr,used_t,used_v,used_h)),"Incomplete topology coverage")
        # Represent all authored selected layer records, including the other
        # copper flashes and broad bottom regions, and every source mask
        # opening. Source drills cut the FR4 and the specific copper flashes;
        # neither the mask file nor a drill establishes fabricated plating.
        drills=[{"id":f"T{k:02}@{drill_ordinals[(k,p)]}","tool":f"T{k:02}","sourceCoordinateOrdinal":drill_ordinals[(k,p)],
                 "centerUm":local(p),"diameterUm":dsize[k]/1000,"sourcePanelCenterMm":[v/1_000_000 for v in p]}
                for k,p in sorted(holes,key=lambda kp:drill_ordinals[kp])]
        require(len(drills)==65 and len({d["id"] for d in drills})==65,"Unexpected drill record identity")
        drill_id={(k,p):f"T{k:02}@{drill_ordinals[(k,p)]}" for k,p in holes}
        layers={}
        for name,records in layer_records.items():
            mask_layer="solder_mask" in name
            flashes_data=[]
            for ordinal,d,p in records["flashes"]:
                shape,w,h=ap[d]
                require(shape=="R","Selected source flash is not rectangular")
                flash_box=rectangle(p,(w,h))
                cuts=[]
                for k,drill_center in holes:
                    drill_box=rectangle(drill_center,(dsize[k],dsize[k]))
                    if not boxes_overlap(flash_box,drill_box):
                        continue
                    # This source has only fully contained hole footprints in
                    # its copper flashes/openings--never clip an unknown edge.
                    require(in_box(drill_box[:2],flash_box) and in_box(drill_box[2:],flash_box),
                            f"Partial drill/flash intersection: {name} D{d}")
                    cuts.append(drill_id[(k,drill_center)])
                item={"sourceFlashOrdinal":ordinal,"apertureId":f"D{d}","centerUm":local(p),
                      "sourcePanelCenterMm":[v/1_000_000 for v in p],
                      ("sourceDrillsWithinOpening" if mask_layer else "drillCutIds"):cuts}
                flashes_data.append(item)
            regions_data=[]
            for ordinal,polygon in records["regions"]:
                require(all(not overlap_edges(polygon,rectangle(p,(dsize[k],dsize[k]))) for k,p in holes),
                        f"Source drill crosses filled region: {name}")
                regions_data.append({"sourceRegion":ordinal,"polygonUm":[local(p) for p in polygon],"drillCutIds":[]})
            if mask_layer:
                opens=[rectangle(p,size(d)) for _,d,p in records["flashes"]]
                require(not any(boxes_overlap(a,b) for i,a in enumerate(opens) for b in opens[i+1:]),
                        f"Overlapping source negative mask openings: {name}")
            layers[name]={"face":"top" if name.startswith("top") else "bottom",
                          "polarity":"negative openings" if mask_layer else "positive copper artwork",
                          "flashes":flashes_data,"regions":regions_data,
                          **({"openingOverlap":False,"physicalMaskThicknessUm":None,"viaTentingKnown":False} if mask_layer
                             else {"actualCopperFinishHeightUm":None,"electricalIsolationMeasured":False})}
        for name,d in (("top_copper.gbr","D16"),("bottom_copper.gbr","D14")):
            cuts=[(f["apertureId"],cut) for f in layers[name]["flashes"] for cut in f["drillCutIds"]]
            require(len(cuts)==65 and sum(a=="D12" and cut.startswith("T01@") for a,cut in cuts)==64 and
                    sum(a==d and cut.startswith("T02@") for a,cut in cuts)==1,"Unexpected copper drill cut set")
        source = {"repository":REPO,"commit":COMMIT,
                  "pcbArchive":REPO+"/blob/"+COMMIT+"/Gerber%2064ch%20PCB.zip",
                  "pcbSha256":PCB_SHA,"pcbGitBlob":PCB_BLOB,
                  "electrodeMapsArchive":REPO+"/blob/"+COMMIT+"/Electrode%20maps.zip",
                  "electrodeMapsSha256":MAP_SHA,"electrodeMapsGitBlob":MAP_BLOB,
                  "license":"MIT / Copyright (c) 2024 Sotiris Masmanidis",
                  "members":{n:{"sha256":sha256(z.read(n)).hexdigest(),"crc32":f"{z.getinfo(n).CRC:08x}"}
                             for n in sorted(z.namelist())}}
        data = {"schema":"bts.masmanidis.64d.nominal-pcb.v1","source":source,
                "units":"um","panelOutlineCount":len(outlines),
                "panelOriginMm":[midpoint/1_000_000,top/1_000_000],
                "panelOutlineSizeVariantsUm":[{"sizeUm":um(d),"count":n} for d,n in sorted(outline_dims.items())],
                "coordinateFrame":"component-side PCB view, x from outline midpoint; y from probe-facing edge, toward connector is negative",
                "outlineUm":[local(p) for p in outlines[0]],
                "boardSizeUm":um([width,height]),
                "chosenBoardBoundaryWitness":boundary,
                "sourceGeometry":{"coverage":"all selected nominal four-layer artwork and source drill records for first board; no fabricated metrology",
                                  "apertures":{f"D{d}":{"shape":"rectangle" if t=="R" else "circle","sizeUm":um([w,h])} for d,(t,w,h) in sorted(ap.items())},
                                  "layers":layers,"drills":drills},
                "fingerAperture":{"id":"D17","sizeUm":um(size(17))},
                "maskOpening":{"id":"D18","polarity":"negative soldermask; filled area exposed", "centerUm":local(masks[0]),"sizeUm":um(size(18)),
                               "allFingerEdgeMarginsUm":{"left":mask_margins[0]/1000,"right":mask_margins[1]/1000,"bottom":mask_margins[2]/1000,"top":mask_margins[3]/1000},
                               "centralCopperFreeHalfWidthUm":flash_clearance/1000,"nearestTraceHalfWidthUm":min(trace_clearance)/1000},
                "connectorAperture":{"id":"D11","sizeUm":um(size(11)),"bottomMatchesTop":True},
                "viaAperture":{"id":"D12","sizeUm":um(size(12)),"bottomMatchesTop":True,
                               "drillTool":"T01","drillDiameterUm":dsize[1]/1000,"platingMeasured":False},
                "otherDrill":{"tool":"T02","diameterUm":dsize[2]/1000,"centerUm":local(next(p for k,p in holes if k==2))},
                "landings":rows,"authorMap":source_mapping(mz)}
    return ("// Generated by extract-64d-pcb.py from pinned source archives. Nominal design only.\n"+
            "/*\n"+license_text.replace("*/","* /")+"*/\n"+
            "const freeze=o=>{if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};\n"+
            "export const pcb64D=freeze("+json.dumps(data,separators=(",",":"),ensure_ascii=True,allow_nan=False)+");\n")


def main():
    parser=argparse.ArgumentParser()
    mode=parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--check", action="store_true")
    args=parser.parse_args()
    generated=generate()
    if args.write:
        OUTPUT.write_bytes(generated.encode("utf-8"))
        STATION_ALIAS.write_bytes(ALIAS)
    else:
        require(OUTPUT.read_bytes()==generated.encode("utf-8"),"Generated source geometry does not match exact archives")
        require(STATION_ALIAS.read_bytes()==ALIAS,"Station must re-export the single common source")
    print("64D PCB: exact donor archives and CRCs; 64 unique fingers, traces, terminal rows, via lands and drills; unqualified nominal design.")
if __name__=="__main__":
    main()

