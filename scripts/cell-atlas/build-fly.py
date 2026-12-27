#!/usr/bin/env python3
"""Import 42 body IDs from the CC BY 4.0 Male CNS v1.0 connectome.

Requires Python 3.10+ and pyarrow. Usage:
python3 build-fly.py [output.json] [cache-directory]
Source SWC coordinates and soma annotations are in units of 8 nm.
See https://male-cns.janelia.org/download/ (Skeletons, native EM volume).
"""
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import urlopen
import json
import math
import sys
import time

import pyarrow.feather as feather

SOURCE = "https://male-cns.janelia.org/download/"
BASE = "https://storage.googleapis.com/flyem-male-cns/v1.0/"
SKELS = BASE + "segmentation/skeletons-malecns/skeletons-swc/"
ANNOTATIONS = BASE + "connectome-data/flat-connectome/body-annotations-male-cns-v1.0-minconf-0.5.feather"
# One example per named type with source status Reviewed or Roughly traced.
IDS = [10119, 11139, 12383, 13421, 13882, 14326, 15479, 16185, 19596, 25360, 59394,
       152699, 158537, 365331, 800049, 800146, 800158, 800473, 801695, 803682,
       953362, 897061253, 10001, 10005, 10012, 10013, 10015, 10016, 10017, 10027,
       10047, 10069, 10075, 10397, 10461, 10513, 10539, 10758, 11327, 14292, 16128, 28434]
CLASSES = {"Kenyon_Cell":"Kenyon cell","DAN":"Dopaminergic neuron",
           "MBON":"Mushroom body output","CX":"Central complex",
           "ALLN":"Antennal lobe local","ALPN":"Antennal lobe projection",
           "ALON":"Antennal lobe output","ol_intrinsic":"Optic lobe intrinsic",
           "ol_sensory":"Visual sensory","visual_projection":"Visual projection",
           "visual_centrifugal":"Visual centrifugal","cb_intrinsic":"Central brain intrinsic",
           "cb_motor":"Motor neuron","cb_endocrine":"Neuroendocrine",
           "vnc_motor":"Motor neuron","vnc_endocrine":"Neuroendocrine",
           "vnc_intrinsic":"Ventral cord intrinsic","ascending_neuron":"Ascending neuron",
           "descending_neuron":"Descending neuron",
           "mechanosensory_proprioceptive":"Proprioceptive sensory"}
REGIONS = {"cb":"Central brain","vnc":"Ventral nerve cord","ol":"Optic lobe",
           "visual":"Visual system","ascending":"Brain and ventral nerve cord",
           "descending":"Brain and ventral nerve cord"}


def retrieve(url, f):
    if f.is_file():
        return f
    for attempt in range(3):
        try:
            with urlopen(url, timeout=90) as req:
                f.write_bytes(req.read())
            return f
        except OSError:
            if attempt == 2:
                raise
            time.sleep(2**attempt)


def xyz(values):
    coords = [round(float(x)*0.008, 8) for x in values]
    assert all(math.isfinite(x) for x in coords)
    return coords


def geometry(f):
    nodes, children, roots = {}, defaultdict(list), []
    for line in f.read_text().splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        idx, _, x, y, z, _, p = line.split()
        assert idx not in nodes
        nodes[idx] = xyz((x,y,z))
        if p == "-1":
            roots.append(idx)
        else:
            children[p].append(idx)
    # Preserve disconnected components without imaginary edges. SWC root
    # positions need not coincide with a soma. Use annotated somas separately.
    paths, visited = [], set()
    stack = [(k, [nodes[k]]) for k in roots]
    while stack:
        k, line = stack.pop()
        assert k not in visited
        visited.add(k)
        if len(children[k]) == 1:
            c = children[k][0]
            line.append(nodes[c])
            stack.append((c, line))
        else:
            if len(line) > 1:
                paths.append(line)
            for c in reversed(children[k]):
                stack.append((c, [nodes[k], nodes[c]]))
    assert paths and len(visited) == len(nodes)
    assert sum(len(p)-1 for p in paths) == len(nodes)-len(roots)
    return paths, len(roots)


def read_cell(record, cache):
    i = record["bodyId"]
    url = SKELS + f"{i}.swc"
    paths, components = geometry(retrieve(url, cache / f"{i}.swc"))
    assert record["status"] == "Traced" and record["statusLabel"] in ("Reviewed","Roughly traced")
    broad, subtype = record["superclass"], record["class"]
    region = REGIONS[broad.split("_")[0]]
    key = subtype or broad
    category = CLASSES.get(key, key.replace("_"," ").capitalize())
    row = dict(id=f"fly-{i}", label=f"{record['type']} · {i}", cellType=category,
               type=record["type"], bodyId=i, instance=record["instance"], region=region,
               superclass=broad, sourceClass=subtype, subclass=record["subclass"],
               tracingStatus=record["statusLabel"], vfbId=record["vfbId"],
               source=SOURCE, asset=url, components=components, paths=paths)
    if record["somaLocation"] is not None:
        row["soma"] = xyz(record["somaLocation"])
    return row


def main():
    out = Path(sys.argv[1] if len(sys.argv)>1 else "fly.json")
    cache = Path(sys.argv[2] if len(sys.argv)>2 else ".male-cns-1.0")
    cache.mkdir(parents=True, exist_ok=True)
    meta = feather.read_table(retrieve(ANNOTATIONS, cache/"neurons.feather"),
        columns=["bodyId","instance","type","class","superclass","subclass",
                 "statusLabel","status","somaLocation","vfbId"])
    rows = {r["bodyId"]:r for r in meta.take([i for i,n in enumerate(meta["bodyId"].to_pylist()) if n in IDS]).to_pylist()}
    with ThreadPoolExecutor(max_workers=5) as pool:
        cells = list(pool.map(lambda i:read_cell(rows[i],cache),IDS))
    assert len(cells) == len({c["type"] for c in cells}) == len({c["bodyId"] for c in cells}) == 42
    data = dict(dataset="FlyEM Male CNS v1.0", species="Drosophila melanogaster", units="µm",
                credit="Male CNS v1.0, FlyEM (HHMI Janelia), University of Cambridge, MRC Laboratory of Molecular Biology and Google Research. Berg et al., Cell (2026). Native EM centerlines converted from 8 nm SWC coordinates to µm. Tracing completeness varies by body.",
                source=SOURCE, provenance="https://doi.org/10.1016/j.cell.2026.08.015",
                annotations=ANNOTATIONS, license="CC BY 4.0",
                licenseUrl="https://creativecommons.org/licenses/by/4.0/", cells=cells)
    out.write_text(json.dumps(data, separators=(",",":"), ensure_ascii=False)+"\n", encoding="utf-8")
    print(len(cells), Counter(c["tracingStatus"] for c in cells), "edges", sum(len(p)-1 for c in cells for p in c["paths"]))


if __name__=="__main__":
    main()
