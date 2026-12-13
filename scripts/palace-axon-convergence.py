"""Spatial sensitivity of the first cell's 2 nA soma check in native NEURON."""
import sys,json
from pathlib import Path
from importlib.machinery import SourceFileLoader
import numpy as np
from neuron import h, __version__
A=SourceFileLoader('propagation_geometry',str(Path(__file__).with_name('palace-axon-native.py'))).load_module()
A.geometry.load_mechanisms()

def run(dx):
    m,segs=A.load(A.IDS[0],dx)
    nodes=m['nodes']
    dist={}
    for i,n in enumerate(nodes):
        if n['sectionType']=='axon':
            dist[i]=dist.get(n['parent'],0)+n['lengthUm']
    tip=max(dist,key=dist.get)
    path=[]
    i=tip
    while i in dist:
        if nodes[i]['areaUm2']>0:path.append(i)
        i=nodes[i]['parent']
    arc=lambda i:dist[i]-nodes[i]['lengthUm']/2
    probes=[min(path[::-1],key=lambda i:abs(arc(i)-f*dist[tip])) for f in (.1,.5,.9)]
    h.CVode().active(0)
    h.secondorder=0
    dt=.005
    h.dt=dt
    h.steps_per_ms=1/dt
    clamp=h.IClamp(segs[0])
    clamp.delay=101
    clamp.dur=3
    clamp.amp=2
    vectors=[h.Vector().record(segs[i]._ref_v) for i in [0,*probes]]
    h.finitialize(-80)
    h.continuerun(124)
    times=[]
    for vec in vectors:
        v=np.array(vec)[20000:]
        k,=np.flatnonzero((v[:-1]<-25)&(v[1:]>=-25))
        t=dt*(k+(-25-v[k])/(v[k+1]-v[k]))
        assert t>=1 and max(v[k:k+601])>=0 and v[-1]<-40
        times.append(t)
    distance=list(map(arc,probes))
    speed=(distance[-1]-distance[0])/(times[-1]-times[1])/1000
    result=dict(specimen=m['specimenId'],dxUm=dx,dtMs=dt,neuron=__version__,distanceUm=distance,
                crossingsMs=times,probeSpeedMps=speed,nodes=len(nodes))
    print(result,flush=True)
    (A.OUT/f'spatial-{dx:g}.json').write_text(json.dumps(result,indent=2)+'\n')

for dx in list(map(float,sys.argv[1:])) or [20,10,5,2.5]:
    run(dx)
