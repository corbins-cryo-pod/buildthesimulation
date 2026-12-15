"""A four-support conductor shared by a two-face device and a hybrid device.
Solve one representative for each of the 48 distinct Green functions.
"""
from pathlib import Path
import sys,json,time
import numpy as np
S=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(S/'reach'),str(S/'volume'),str(S/'fields')]
from array3d import SEEDS,transform
import design as d
from field import solve
d.SHAPES['axis']=(20,10,[(125,250),(375,250)])
def gap(key,x,y,z):
    return np.minimum(d.distance('axis',x,y,z),d.distance('axis',y,x,z))
def crosses(P):
    return d.conflicts('axis',P,clip_tip=True)|d.conflicts('axis',P[:,:,[1,0,2]],clip_tip=True)
def placements(key):
    if key=='plate':return [(40,95+j*10,0,0)for j in range(16)]
    return [(125,245,85+10*j,0)for j in range(32)]
def layout(kind):
    rows=[]
    for r in range(8):
        sym=[0,1,4,5][r%4]
        surface=r>=4 and kind=='hybrid'
        if not surface and r>=4:sym+=2
        row=[]
        for j in range(32):
            if surface:
                k=32+min(j,31-j)
                m=sym+(2 if j>=16 else 0)
                x,y,z,_=placements('plate')[k-32]
            else:
                k=j;m=sym;x,y,z,_=placements('axis')[j]
            row.append(dict(basis=k,sym=m,xyz=[*transform(x,y,m),z]))
        rows.append(row)
    assert len(set(tuple(p['xyz'])for r in rows for p in r))==256
    return rows
def grid(root,h,i,n):
    path=root/f'grid-{h:g}';path.mkdir(exist_ok=True,parents=True)
    for k in range(i,48,n):
        dest=path/f'{k}.bin'
        if dest.exists():continue
        start=time.monotonic()
        phi,mask,info=solve('plate'if k>=32 else 'axis',20,h,single=k%32,body_distance=gap,pad_locations=placements)
        assert all(np.array_equal(mask,v)for v in [mask[::-1],mask[:,::-1],mask.swapaxes(0,1)])
        if k==0:mask.astype('u1').tofile(path/'mask.bin')
        dest.with_suffix('.json').write_text(json.dumps(info)+'\n')
        phi.astype('<f8').tofile(dest.with_suffix('.part'));dest.with_suffix('.part').replace(dest)
        print('GRID',h,k,info['rel_residual'],round(time.monotonic()-start,2),flush=True)
if __name__=='__main__' and sys.argv[2]!='tissue':
    grid(Path(sys.argv[1]),float(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]))
def tissue(root,seed):
    folder=root/'tissue'/str(seed);folder.mkdir(exist_ok=True,parents=True)
    d.SEED=seed;xyz,_=d.tissue();xyz=xyz.astype('<f4')
    dist=gap('axis',*xyz.astype(float).T)
    solid=dist<8
    P=d.paths(xyz.astype(float),np.random.default_rng(seed+1))
    bad=crosses(P)&~solid;diverted=bad.copy()
    rng=np.random.default_rng(seed+2)
    for _ in range(120):
        if not bad.any():break
        P[bad]=d.paths(xyz[bad].astype(float),rng)
        bad[bad]=crosses(P[bad])
    P=P.astype('<f4')
    assert not bad.any() and not crosses(P[~solid].astype(float)).any()
    P.tofile(folder/'points.bin');solid.astype('u1').tofile(folder/'status.bin')
    diverted.astype('u1').tofile(folder/'rerouted.bin')
    meta=dict(seed=seed,overlap=int(solid.sum()),rerouted=int(diverted.sum()),
              sheath=int(((dist<=20)&~solid).sum()),available=int((~solid).sum()))
    (folder/'counts.json').write_text(json.dumps(meta)+'\n')
    print(meta,flush=True)
if __name__=='__main__'and sys.argv[2]=='tissue':
    root=Path(sys.argv[1])
    for seed in SEEDS:tissue(root,seed)
    for name in ['twin','hybrid']:
        (root/(name+'.json')).write_text(json.dumps(layout(name))+'\n')
