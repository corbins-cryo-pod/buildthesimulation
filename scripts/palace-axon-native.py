"""Retain type-2 SWC sections for the experimental propagation screen.
Use the stock adapter for the NEURON tree. Never change the frozen Cortex fit.
"""
from pathlib import Path
from importlib.machinery import SourceFileLoader
import json, math, gzip
import numpy as np
from neuron import h, __version__

ROOT = Path(__file__).resolve().parents[1]
geometry = SourceFileLoader('adapter', str(ROOT/'scripts/cortex-active-model.py')).load_module()
ASSETS = ROOT/'public/models/cortex/human-eap'
OUT = ROOT/'public/models/cortex/propagation'
IDS = [571654895, 601927090, 508378649]
OUT.mkdir(parents=True, exist_ok=True)

def load(sid, dx):
    h.load_file('stdrun.hoc')
    h.load_file('import3d.hoc')
    for sec in list(h.allsec()):
        h.delete_section(sec=sec)
    file = ASSETS/f'{sid}.swc'
    params = ASSETS/f'optim_param_{sid}.json'
    fit = json.loads(params.read_text())
    reader = h.Import3d_SWC_read()
    reader.input(str(file))
    h.Import3d_GUI(reader, 0).instantiate(None)
    h.define_shape()
    tree = list(h.allsec())
    soma = next(s for s in tree if s.name().startswith('soma'))
    for sec in tree:
        kind=sec.name().split('[')[0]
        sec.nseg = 1 if kind=='soma' else math.ceil(sec.L / dx) | 1
        sec.Ra = fit['passive'][0]['ra']
        sec.insert('pas')
        for p in fit['genome']:
            if p['section']==kind:
                if p['mechanism']:
                    sec.insert(p['mechanism'])
                setattr(sec,p['name'],float(p['value']))
        if h.ismembrane('na_ion',sec=sec):
            sec.ena=53
        if h.ismembrane('k_ion',sec=sec):
            sec.ek=-107
    h.celsius=34
    nodes,segs=geometry.discretize(tree,soma,geometry.location(soma,.5))
    assert len(nodes)==sum(s.nseg+1 for s in tree)
    axons = [s for s in tree if s.name().startswith('axon')]
    roots = [s for s in axons if not s.parentseg().sec.name().startswith('axon')]
    assert len(roots)==1
    sources = {p.name:geometry.sha(p) for p in (file,params)}
    meta = dict(schema='palace-arbor/1', specimenId=sid, dx=dx, solver=__version__, sources=sources,
                attachment=roots[0].parentseg().sec.name(),axonLengthUm=sum(s.L for s in axons),
                axonSections=len(axons), terminals=sum(not s.children() for s in axons),
                type2Points=sum(line.split()[1]=='2' for line in file.read_text().splitlines() if line.strip() and not line.startswith('#')))
    print(sid, dx,len(nodes), meta['attachment'],meta['axonSections'],meta['terminals'],meta['axonLengthUm'],flush=True)
    return {**meta, 'fit':fit, 'nodes':nodes}, segs

def write(model):
    # Traced polyline coordinates are used for rendering and clearance.
    # Keep the native compartment centers, areas and axial conductances.
    for n in model['nodes']:
        for key in ['sectionX','kind','startUm','endUm']:
            del n[key]
        n['pathUm']=[[round(x,6) for x in pt] for pt in n['pathUm']]
        n['pathDiameterUm']=[round(d,6) for d in n.get('pathDiameterUm',[])]
    target=OUT/f"arbor-{model['specimenId']}-{model['dx']}.json.gz"
    target.write_bytes(gzip.compress(json.dumps(model,separators=(',',':'),allow_nan=False).encode(),mtime=0))

if __name__=='__main__':
    assert __version__=='9.0.1'
    geometry.load_mechanisms()
    for sid in IDS:
        for dx in (20,10):
            model, segs=load(sid,dx)
            write(model)
