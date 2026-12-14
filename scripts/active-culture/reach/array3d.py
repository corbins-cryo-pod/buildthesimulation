"""Eight shanks, 32 sites per shank. Spatial symmetry applies only to the conductor."""
from itertools import product
from pathlib import Path
import json,sys,time
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'volume'))
import design as d
from field import solve
SEEDS=[386721,410317,527119]
d.SHAPES['quartet']=(20,10,list(product([100,400],[180,320])))
def transform(x,y,i):
    if i&1:x=500-x
    if i&2:y=500-y
    return (y,x) if i&4 else (x,y)
def devices():
    return [dict(center=transform(100,180,i),face=transform(100,175,i),swapped=bool(i&4),
                 pads=[[*transform(100,175,i),85+10*j] for j in range(32)])for i in range(8)]
def pads(_):return [(100,175,85+10*j,0)for j in range(32)]
def gap(_,x,y,z):
    return np.minimum(d.distance('quartet',x,y,z),d.distance('quartet',y,x,z))
def crosses(P):
    return d.conflicts('quartet',P,clip_tip=True)|d.conflicts('quartet',P[:,:,[1,0,2]],clip_tip=True)
def tissue(root,seed):
    folder=root/str(seed);folder.mkdir(exist_ok=True)
    d.SEED=seed
    xyz,draw=d.tissue();xyz=xyz.astype('<f4')
    dist=gap('eight',*xyz.astype(float).T)
    solid=dist<8
    lost=(~solid)&(dist<50)&(draw<.30)
    P=d.paths(xyz.astype(float),np.random.default_rng(seed+1))
    bad=crosses(P)&~solid; diverted=bad.copy()
    rng=np.random.default_rng(seed+2)
    for _ in range(120):
        if not bad.any():break
        P[bad]=d.paths(xyz[bad].astype(float),rng)
        bad[bad]=crosses(P[bad])
    P=P.astype('<f4')
    print(seed,"unrouted",bad.sum(),"rounded",crosses(P[~solid].astype(float)).sum(),xyz[bad][:3],flush=True)
    assert not bad.any() and not crosses(P[~solid].astype(float)).any()
    P.tofile(folder/'points.bin')
    solid.astype('u1').tofile(folder/'status.bin')
    (solid.astype('u1')+2*lost.astype('u1')).tofile(folder/'loss.bin')
    meta=dict(seed=seed,overlap=int(solid.sum()),loss=int(lost.sum()),rerouted=int(diverted.sum()),
              sheath=int(((dist<=20)&~solid).sum()),available=int((~solid).sum()))
    (folder/'counts.json').write_text(json.dumps(meta)+'\n')
    print(meta,flush=True)
def grid(root,h,part,n):
    path=root/f'grid-{h:g}';path.mkdir(exist_ok=True)
    for j in range(part,32,n):
        dest=path/f'{j}.bin'
        if dest.exists():continue
        tic=time.monotonic()
        phi,mask,info=solve('eight',20,h,single=j,body_distance=gap,pad_locations=pads)
        assert np.array_equal(mask,mask[::-1]) and np.array_equal(mask,mask[:,::-1]) and np.array_equal(mask,mask.swapaxes(0,1))
        if j==0:mask.astype('u1').tofile(path/'mask.bin')
        dest.with_suffix('.json').write_text(json.dumps(info)+'\n')
        phi.astype('<f8').tofile(dest.with_suffix('.part'))
        dest.with_suffix('.part').replace(dest)
        print(h,j,info['rel_residual'],round(time.monotonic()-tic,2),flush=True)
if __name__=='__main__':
    out=Path(sys.argv[1]);out.mkdir(exist_ok=True,parents=True)
    if sys.argv[2]=='tissue':
        (out/'layout.json').write_text(json.dumps(devices())+'\n')
        for s in SEEDS:tissue(out,s)
    else:grid(out,float(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]))
