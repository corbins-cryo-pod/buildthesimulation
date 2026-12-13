"""Solve the same five commands using NEURON's NMODL and extracellular layer.
Use the same four exposed masks and independently compute the field in Python.
"""
from importlib.machinery import SourceFileLoader
from pathlib import Path
import sys, subprocess, math, json, gzip
import numpy as np
from neuron import h, __version__

root=Path(__file__).resolve().parents[1]
arbor=SourceFileLoader('palace_arbor',str(root/'scripts/palace-axon-native.py')).load_module()
assert __version__=='9.0.1'
arbor.geometry.load_mechanisms()
sites=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {release} from './src/lib/crystal-palace/validation/device.js';
import {DEFAULT_CONFIG} from './src/lib/microfabrication/model.js';
console.log(JSON.stringify(release({config:DEFAULT_CONFIG,schema:'microfabrication-1',stage:9}).sites));
"""],cwd=root))

def compare(sid):
    dt=.005
    m,segs=arbor.load(sid,20)
    nodes=m['nodes']
    which=arbor.IDS.index(sid)
    z0=min(p[2]-d/2 for n in nodes if n['areaUm2'] for p,d in zip(n['pathUm'],n['pathDiameterUm']))
    center=sites[which+1]
    pos=np.array([n['centerUm'] for n in nodes])+[center['xUm'],center['siteYUm'],10-z0]
    def unit(s):
        xy=np.array(s['points'])
        delta=pos[:,None,:]-np.column_stack([xy,np.zeros(len(xy))])[None,:,:]
        return (1/np.linalg.norm(delta,axis=2)).mean(axis=1)*1000/(4*math.pi*.3)
    pads=[unit(s) for s in sites[1:3]]
    # Probe labels are geometry inputs only. The reference does not consume
    # any web voltages until all five native integrations have finished.
    children={n['parent'] for n in nodes}
    dist={}
    for i,n in enumerate(nodes):
        if n['sectionType']=='axon':
            dist[i]=dist.get(n['parent'],0)+n['lengthUm']
    tip=max((i for i in dist if i not in children),key=dist.get)
    path=[]
    i=tip
    while i in dist:
        if nodes[i]['areaUm2']>0:path.append(i)
        i=nodes[i]['parent']
    probes=[0]+[min(path[::-1],key=lambda i:abs(dist[i]-nodes[i]['lengthUm']/2-f*dist[tip])) for f in (.1,.5,.9)]
    h.nlayer_extracellular(1)
    for sec in h.allsec():
        sec.insert('extracellular')
        for seg in sec:
            seg.xg[0]=1e9
            seg.xc[0]=0
            seg.xraxial[0]=1e9
    h.CVode().active(0)
    h.secondorder=0
    h.dt=dt
    h.steps_per_ms=1/dt
    clamp=h.IClamp(segs[0])
    clamp.delay=0
    clamp.dur=1e9
    clamp.amp=0
    h.finitialize(-80)
    for _ in range(round(100/dt)):h.fadvance()
    physical=[i for i,n in enumerate(nodes) if n['areaUm2']]
    reference={}
    snap=h.SaveState()
    snap.save()
    for code in ['00','10','01','11','soma']:
        snap.restore()
        traces=[[segs[i].v] for i in probes]
        drive=np.zeros(len(segs)) if code=='soma' else -20*(int(code[0])*pads[0]+int(code[1])*pads[1])
        for k in range(round(24/dt)):
            t=k*dt
            clamp.amp=2 if code=='soma' and 1<=t<4 else 0
            if k in (200,240,260,300):
                sign=1 if k==200 else -1 if k==260 else 0
                for i in physical:segs[i].e_extracellular=sign*drive[i]
            h.fadvance()
            if (k+1)%4==0:
                for line,i in zip(traces,probes):line.append(segs[i].v)
        reference[code]=np.array(traces)
        print(sid,code,'peak mV',reference[code].max(axis=1),flush=True)
    web=json.loads(gzip.decompress((arbor.OUT/f'replay-{sid}-20-0.005.json.gz').read_bytes()))
    assert web['probes']==probes[1:] and web['durationMs']==24
    results=[]
    for row in web['cases']:
        code=row['command']
        a=reference[code]
        b=np.array(row['traces'])
        assert a.shape==b.shape==(4,1201)
        def counts(tr):return np.sum((tr[:,:-1]<-25)&(tr[:,1:]>=-25),axis=1).tolist()
        results.append(dict(command=code,rmsMv=np.sqrt(((a-b)**2).mean(axis=1)).tolist(),
                            maxAbsMv=np.abs(a-b).max(axis=1).tolist(),nativeCounts=counts(a),webCounts=counts(b)))
    doc=dict(specimenId=sid,neuron=__version__,meshUm=20,dtMs=dt,stepMs=.02,sources=m['sources'],
             probes=probes,cases=results)
    (arbor.OUT/f'check-{sid}.json').write_text(json.dumps(doc,indent=2,allow_nan=False)+'\n')
    print(sid,'largest difference', max(max(r['maxAbsMv']) for r in results),flush=True)

for sid in list(map(int,sys.argv[1:])) or arbor.IDS:
    compare(sid)
