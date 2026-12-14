"""A two-sided 25 × 5 µm ribbon with four nested subsets of 5 × 7 µm openings."""
from pathlib import Path
import sys,json,time
import numpy as np
S=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(S/'architecture'))
import geometry as geom
from geometry import SEEDS,solve
from trial import sample,link,get,dump
WIDTH=25;THICK=5;WINDOW=(5,7)
def configure():
    geom.d.SHAPES['axis']=(WIDTH,THICK,[(125,250),(375,250)])
    geom.placements=lambda key:[(125,250-THICK/2,85+10*j,0)for j in range(32)]
def grid(root,part,n):
    configure()
    dest=root/'grid-2.5';dest.mkdir(parents=True,exist_ok=True)
    logs=root/'flux';logs.mkdir(exist_ok=True)
    for j in range(part,32,n):
        file=dest/f'{j}.bin'
        if file.exists():continue
        start=time.monotonic()
        phi,mask,info=solve('axis',20,2.5,single=j,body_distance=geom.gap,pad_locations=geom.placements,pad_size=WINDOW)
        assert all(np.array_equal(mask,m)for m in (mask[::-1],mask[:,::-1],mask.swapaxes(0,1)))
        if j==0:mask.astype('u1').tofile(dest/'mask.bin')
        dump(logs/f'{j}.json',info)
        phi.astype('<f8').tofile(file.with_suffix('.part'));file.with_suffix('.part').rename(file)
        print('BASIS',j,info['flux_error'],round(time.monotonic()-start,2),flush=True)
def tissue(root):
    configure()
    for s in SEEDS:geom.tissue(root,s)
    dump(root/'layout.json',geom.layout('twin'))
if __name__=='__main__':
    root=Path(sys.argv[1])
    if sys.argv[2]=='tissue':tissue(root)
    else:grid(root,int(sys.argv[2]),int(sys.argv[3]))
