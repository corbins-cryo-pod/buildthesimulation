"""Synthetic counterfactuals at fixed contact count. Run after reach/run.sh."""
import json,sys,os,ctypes
from pathlib import Path
from collections import defaultdict
import numpy as np
from scipy.fft import dst,dct,idstn,idct
S=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(S/'reach'),str(S/'volume')]
from experiment import seeds,replay,singles,passed
from calibrate import calibrate
from array3d import devices
import design
def make_layout(key):
    # Canonical pad orientation: 5 along x, 9 along z (along y on the plane).
    # Eight logical rows preserve the same template library for each architecture.
    groups=defaultdict(list)
    if key in ['virtual','fixed']:
        for i in range(8):
            for j in range(32):groups[100.,175.,85.+10*j].append((32*i+j,i))
    elif key=='plane':
        for i in range(8):
            for j in range(32):
                x,y=40+60*i,95+10*j
                groups[min(x,500-x),min(y,500-y),0].append((32*i+j,int(x>250)+2*int(y>250)))
    elif key=='lattice':
        for i in range(8):
            for j in range(32):
                level=j//8
                x,y,z=(i+.5)*62.5,((7-j%8 if level%2 else j%8)+.5)*62.5,(level+.5)*125
                groups[min(x,500-x),min(y,500-y),z].append((32*i+j,int(x>250)+2*int(y>250)))
    else:raise ValueError(key)
    layout=[None]*256
    for (x,y,z),seq in groups.items():
        for pad,sym in seq:
            u,v=500-x if sym&1 else x,500-y if sym&2 else y
            layout[pad]=[v,u,z] if sym&4 else [u,v,z]
    assert len(set(map(tuple,layout)))==256
    if key in ['virtual','fixed']:assert layout==sum([d['pads']for d in devices()],[])
    return groups,layout
def setup(folder,base,seed,fixed):
    folder.mkdir(exist_ok=True,parents=True)
    if not (folder/'points.bin').exists():
        X=np.fromfile(base/str(seed)/'points.bin',dtype='<f4').reshape(10000,123,3)
        flags=np.fromfile(base/str(seed)/'status.bin',dtype='u1')
        if not fixed:
            X=design.paths(X[:,10].astype(float),np.random.default_rng(seed+1)).astype('<f4')
            flags[:]=0
        assert X.min()>=2.99 and X.max()<=497.01
        flags.tofile(folder/'status.bin');X.tofile(folder/'points.bin')
    return np.fromfile(folder/'points.bin',dtype='<f4')
class Box:
    def __init__(self,h):
        n=int(500/h);self.n=n;self.h=h;self.g=(np.arange(n)+.5)*h
        k=np.arange(n)
        a=4*np.sin(.5*np.pi*(k+1)/n)**2
        c=4*np.sin(.5*np.pi*(k+.5)/n)**2
        self.inv=1/(h*design.BULK*(a[:,None,None]+a[None,:,None]+c[None,None,:]))
    def solve(self,x,y,z):
        h,g=self.h,self.g
        def area(c,w):return np.maximum(0,np.minimum(g+h/2,c+w/2)-np.maximum(g-h/2,c-w/2))/w
        # A two-sided mathematical sheet splits current across adjacent voxels.
        # The plane is the insulating upper surface, injecting into tissue below.
        u=area(x,5)
        v=area(y,9) if not z else np.maximum(0,1-abs(g-y)/h)
        w=area(z,9) if z else (np.arange(self.n)==0).astype(float)
        assert abs(u.sum()*v.sum()*w.sum()-1)<1e-9
        a,b=dst(u,type=2,norm='ortho'),dst(v,type=2,norm='ortho')
        c=dct(w,type=4,norm='ortho')
        tmp=self.inv*(1000*np.outer(a,b))[:,:,None]*c
        tmp=idct(tmp,type=4,axis=2,norm='ortho',workers=4,overwrite_x=True)
        p=np.ascontiguousarray(idstn(tmp,type=2,axes=(0,1),norm='ortho',workers=4,overwrite_x=True))
        flux=2*h*design.BULK*sum(side.sum()for side in [p[0],p[-1],p[:,0],p[:,-1],p[:,:,-1]])
        assert abs(flux/1000-1)<1.e-8 and p.min()>-1e-6
        return p,dict(return_uA=flux/1000,peak_mV=p.max())
def fields(root,base,key,group,h=2.5,keep=None):
    lib=ctypes.CDLL(str((root/'interpolate.so').resolve()))
    sample=lib.sample
    sample.argtypes=[ctypes.c_void_p]*3+[ctypes.c_int]*3;sample.restype=None
    dest=root/key;dest.mkdir(exist_ok=True)
    for exe in ['screen','recruit']:
        if not (dest/exe).exists():(dest/exe).symlink_to((base/exe).resolve())
    sets,layout=make_layout(key)
    (dest/'layout.json').write_text(json.dumps(layout)+'\n')
    points={s:setup(dest/str(s),base,s,key=='fixed')for s in group}
    paths={s:dest/str(s)/f'fields-{h:g}' for s in group}
    for path in paths.values():path.mkdir(exist_ok=True)
    solver=Box(h);v=np.empty(1230000,dtype='<f4')
    for idx,(pos,refs) in enumerate(sets.items()):
        todo=[(s,j,sym)for s in group for j,sym in refs if (keep is None or j in keep[s])and not (paths[s]/f'{j}.bin').exists()]
        if not todo:continue
        p,info=solver.solve(*pos)
        for s,j,sym in todo:
            sample(p.ctypes.data,points[s].ctypes.data,v.ctypes.data,len(v),solver.n,sym)
            path=paths[s]/f'{j}.bin'
            v.tofile(path.with_suffix('.part'));path.with_suffix('.part').replace(path)
        (dest/f'grid-{h:g}-{idx}.json').write_text(json.dumps(dict(**info,pad=pos))+'\n')
        del p
        if idx%10==0:print('GRID',key,group,idx,len(sets),flush=True)
def run(root,base,key):
    dest=root/key
    group=seeds if key!='fixed' else seeds[:1]
    fields(root,base,key,group)
    for s in group:
        folder=dest/str(s)
        if not (folder/'fit.json').exists():calibrate(dest,s)
        plan=singles(folder)
        replay(folder,plan)
        print('EXACT',key,s,len(plan),len(passed(folder)),flush=True)
        # Cached fields are fully regenerable. Keep plans, events, CSV screens and geometry.
        for j in range(256):(folder/'fields-2.5'/f'{j}.bin').unlink()
    keep={s:{j for r in singles(dest/str(s)).values()for j,a in r['w']}for s in group}
    fields(root,base,key,group,5,keep)
    for s in group:
        folder=dest/str(s);replay(folder,singles(folder),'coarse','5')
        z=set(r['id']for r in passed(folder))&set(r['id']for r in passed(folder,'coarse'))
        print('SHARED',key,s,len(z),flush=True)
        for j in keep[s]:(folder/'fields-5'/f'{j}.bin').unlink()
if __name__=='__main__':
    root,base=map(Path,sys.argv[1:3])
    for key in sys.argv[3:]:run(root,base,key)
