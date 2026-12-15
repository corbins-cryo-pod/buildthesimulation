"""Virtual, non-displacing current sources on the intact 3D culture.
One fixed normal offset per neuron. Order and displacement vectors are
drawn before any model response is consulted. Coordinates are in µm.
"""
import sys, json
from pathlib import Path
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'volume'))
import design
seeds=(386721,410317,527119)
def unit(x):return x / np.linalg.norm(x,axis=1)[:,None]
def prepare(root,seed):
    f=root/str(seed);f.mkdir(exist_ok=True,parents=True)
    design.SEED=seed
    xyz=design.tissue()[0].astype('<f4')
    X=design.paths(xyz.astype(float),np.random.default_rng(seed+1)).astype('<f4')
    X.tofile(f/'points.bin');np.zeros(10000,dtype='u1').tofile(f/'status.bin')
    Y=X.astype(float);rng=np.random.default_rng(seed+592)
    # Use the tangent on the distal side of the anchor to define a frame.
    t=unit(Y[:,19]-Y[:,18]);n=unit(np.cross(t,rng.normal(size=(10000,3))))
    assert np.max(abs(np.sum(t*n,axis=1)))<1.e-12
    centre=Y[:,18]+5*n
    delta=unit(rng.normal(size=(10000,3)))
    pose=np.column_stack([centre,centre-15*t,centre+15*t,delta])
    pose.astype('<f8').tofile(f/'pose.bin')
    # The first 32 match the earlier ideal focus comparison.
    head=np.random.default_rng(seed+505).choice(10000,32,replace=False)
    ids=np.r_[head,rng.permutation(np.setdiff1d(np.arange(10000),head))]
    assert np.array_equal(np.sort(ids),np.arange(10000))
    np.savetxt(f/'order.txt',ids+1,fmt='%d')
    print(seed,len(pose),flush=True)
if __name__=='__main__':
    for seed in seeds:prepare(Path(sys.argv[1]),seed)
