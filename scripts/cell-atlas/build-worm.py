#!/usr/bin/env python3
"""Extract the 302 Virtual Worm neuronal models in OpenWorm's c302 release.

Usage: python3 build-worm.py [output.json] [cache-directory]
No packages are required. First use reads one pinned c302 archive from GitHub.
The cache contains copies of the original NeuroML geometry files and MIT license.
"""
from collections import Counter, defaultdict
from pathlib import Path
import json
import math
import shutil
import sys
import tarfile
from urllib.request import urlopen
from xml.etree import ElementTree as ET

REV = "d542a44bf2662f79e0ad23342a959a181a920877"
ORIGINAL = "b36380a36d2a6dda0f03c946c433524b25ea2268"
BASE = "https://github.com/openworm/c302"
RAW = f"https://raw.githubusercontent.com/openworm/c302/{REV}/c302/NeuroML2/"
CATEGORIES = {"Motor Neuron":"Motor neuron","Interneuron":"Interneuron",
              "SensoryNeuron":"Sensory neuron","PolymodalNeuron":"Polymodal neuron",
              "NeurUnkFunc":"Unclassified neuron"}

def retrieve(cache):
    cache.mkdir(parents=True, exist_ok=True)
    if (cache/"LICENSE").exists() and len(list(cache.glob("*.cell.nml"))) == 303:
        return
    root = f"c302-{REV}/"
    with urlopen(f"https://codeload.github.com/openworm/c302/tar.gz/{REV}", timeout=120) as response:
        with tarfile.open(fileobj=response, mode="r|gz") as archive:
            for item in archive:
                if item.isfile() and (item.name == root+"LICENSE" or
                      (item.name.startswith(root+"c302/NeuroML2/") and item.name.endswith(".cell.nml"))):
                    with archive.extractfile(item) as src, (cache/Path(item.name).name).open("wb") as dest:
                        shutil.copyfileobj(src, dest)
                    if (cache/"LICENSE").exists() and len(list(cache.glob("*.cell.nml"))) == 303:
                        break

def xyz(point):
    coords = [float(point.get(axis)) for axis in "xyz"]
    assert all(math.isfinite(x) for x in coords)
    return coords

def read_cell(path):
    cell = ET.parse(path).find("{*}cell")
    name = cell.get("id")
    assert path.name == name+".cell.nml"
    description = CATEGORIES[cell.findtext("{*}notes").strip()]
    segs = cell.findall("{*}morphology/{*}segment")
    ends = {el.get("id"): xyz(el.find("{*}distal")) for el in segs}
    assert len(ends) == len(segs)
    starts, children, roots = {}, defaultdict(list), []
    for el in segs:
        key, parent, proximal = el.get("id"), el.find("{*}parent"), el.find("{*}proximal")
        if parent is None:
            roots.append(key)
            assert xyz(proximal) == ends[key] and "soma" in el.get("name")
            continue
        assert float(parent.get("fractionAlong", "1")) == 1
        pid = parent.get("segment")
        starts[key] = xyz(proximal) if proximal is not None else ends[pid]
        children[pid].append(key)
    assert len(roots) == 1
    root = roots[0]
    # Preserve every non-zero original edge and break the paths at branch points.
    # The one 0.001 µm proximal coordinate discrepancy in RMED stays explicit.
    seen, paths = {root}, []
    def trace(key):
        chain = [starts[key]]
        while True:
            assert key not in seen
            seen.add(key)
            if ends[key] != chain[-1]:
                chain.append(ends[key])
            nxt = children[key]
            if len(nxt) != 1 or starts[nxt[0]] != ends[key]:
                break
            key = nxt[0]
        if len(chain) > 1:
            paths.append(chain)
        for child in nxt:
            trace(child)
    for child in children[root]:
        trace(child)
    assert paths and len(seen) == len(segs)
    assert sum(len(p)-1 for p in paths) == sum(ends[k] != v for k,v in starts.items())
    return dict(id="worm-"+name.lower(), label=name, cellType=description, region="Nervous system",
                source=f"{BASE}/blob/{REV}/c302/NeuroML2/{path.name}", asset=RAW+path.name,
                soma=ends[root], paths=paths)

def main():
    out = Path(sys.argv[1] if len(sys.argv)>1 else "worm.json")
    cache = Path(sys.argv[2] if len(sys.argv)>2 else ".openworm-"+REV)
    retrieve(cache)
    # MDL08 is a body-wall muscle. Do not count it as a neuron.
    cells = [read_cell(f) for f in sorted(cache.glob("*.cell.nml")) if f.name!="MDL08.cell.nml"]
    assert len(cells) == len({json.dumps(c["paths"]) for c in cells}) == len({c["id"] for c in cells}) == 302
    data = dict(dataset="OpenWorm c302", species="Caenorhabditis elegans", units="µm",
                credit="Virtual Worm by Christian Grove and Paul Sternberg, WormBase / Caltech. NeuroML conversion by OpenWorm. XYZ centerlines extracted from c302. Anatomical models, not individual specimen tracings.",
                source=f"{BASE}/tree/{REV}/c302/NeuroML2",
                provenance=f"https://github.com/openworm/CElegansNeuroML/blob/{ORIGINAL}/README.md",
                licenseUrl=f"{BASE}/blob/{REV}/LICENSE", license=(cache/"LICENSE").read_text(encoding="utf-8"),
                cells=cells)
    out.write_text(json.dumps(data, separators=(",",":"), ensure_ascii=False)+"\n", encoding="utf-8")
    print(len(cells), Counter(c["cellType"] for c in cells), "edges", sum(len(p)-1 for c in cells for p in c["paths"]))

if __name__=="__main__":
    main()
