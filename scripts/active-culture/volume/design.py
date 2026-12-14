"""3D synthetic tissue and contact geometry. Distances in micrometres.
Axes x and y span the surface, z increases into tissue. No implant procedure."""
from pathlib import Path
from itertools import product
import numpy as np
from scipy.spatial import cKDTree

N, L, R = 10000, 500., 8.
SEED = 386721
BULK, CUFF = 1 / 3, 1 / 6  # S/m, model sensitivity cases
UA = 1.0  # identical numerical drive for each of four active source patches
SHAPES = dict(plate=(0, 0, []), narrow=(20, 10, [(250, 250)]),
              broad=(70, 20, [(250, 250)]), quad=(20, 10, list(product((165, 335), repeat=2))))
# First three values: cuff thickness, availability sensitivity, field file ID.
STATES = dict(clear=(0, False, 0), sheath=(20, False, 20),
              sparse=(20, True, 20), thick=(50, True, 50))
def states(key):
    return ['clear'] if key == 'plate' else list(STATES)

def contacts(key):
    # 32 exposed pads, 4 active in this replay. The 9 um side is parallel
    # to depth on the blades and to y on the plate.
    w,t,bodies = SHAPES[key]
    if not bodies:
        return [(85+10*j,250,0,int(j%8==3)) for j in range(32)]
    start=210 if key=='quad' else 85
    return [(x,y-t/2,start+10*j,int(j%8==3)) for x,y in bodies for j in range(32//len(bodies))]

def distance(key, x, y, z):
    """Exact Euclidean distance to union of extruded pentagonal bodies.
    Top of each body coincides with z=0. Only evaluate inside the culture."""
    width,t,bodies = SHAPES[key]
    best = np.inf
    h=width/2.
    for cx,cy in bodies:
        u=np.abs(x-cx)
        # In the symmetry-reduced xz section, project to the vertical edge
        # or the inclined edge and clamp to its finite endpoints.
        a=np.clip(((h-u)*h+(z-400)*50)/(h*h+2500),0,1)
        dsq=np.minimum((u-h)**2+np.maximum(z-400,0)**2, (u-h*(1-a))**2+(z-400-50*a)**2)
        du=np.where(u<=h*np.minimum(1.,(450-z)/50.),0.,dsq)
        best=np.minimum(best,du+np.maximum(0.,np.abs(y-cy)-t/2.)**2)
    return np.sqrt(best) if bodies else np.full(np.broadcast(x,y,z).shape,np.inf)

def pad_distance(key, xyz, active=False):
    d=np.full(len(xyz),np.inf)
    size=np.array([2.5,4.5,0.] if key=='plate' else [2.5,0.,4.5])
    for x,y,z,on in contacts(key):
        if on or not active:
            h=np.maximum(0,np.abs(xyz-[x,y,z])-size)
            d=np.minimum(d,np.linalg.norm(h,axis=1))
    return d

def tissue():
    """Random sequential packing with a strict 16 um soma separation."""
    rng=np.random.default_rng(SEED)
    bins={}; xyz=[]
    offsets=list(product([-1,0,1],repeat=3))
    attempts=0
    while len(xyz)<N:
        attempts+=1
        if attempts>1000000:raise RuntimeError('packing failed')
        p=rng.uniform(R,L-R,3)
        a,b,c=(p//(2*R)).astype(int).tolist()
        if any((p[0]-x)**2+(p[1]-y)**2+(p[2]-z)**2<(2*R+.001)**2
               for i,j,k in offsets for x,y,z in bins.get((a+i,b+j,c+k),())): continue
        xyz.append(p);bins.setdefault((a,b,c),[]).append(p)
    xyz=np.array(xyz)
    assert cKDTree(xyz).query(xyz,k=2)[0][:,1].min()>=16
    return xyz,rng.random(N)

def unit(d):
    return d/np.linalg.norm(d,axis=-1,keepdims=True)

def paths(xyz,rng):
    # Bound each straight modeled edge by its intended length. At a face
    # the next segment turns into the domain, at the last interior node.
    n=len(xyz)
    P=np.zeros((n,123,3));P[:,10]=xyz
    u=unit(rng.normal(size=xyz.shape))
    for branch,origin,first,count,stride in [(0,10,11,76,1),(1,10,9,10,-1),
                                             (2,38,87,16,1),(3,59,103,20,1)]:
        p=P[:,origin];d=u.copy() if branch==0 else -u if branch==1 else unit(rng.normal(size=xyz.shape))
        if branch==1:d=d.copy()
        for j in range(count):
            k=first+stride*j
            if branch==0:
                step=9.25 if j==0 else 2.5 if j<14 else 5 if j==14 else 7.5
            elif branch==1:
                step=58 if j==0 else 100
            else:
                step=3.75 if j==0 else 7.5
            if j>0 and (branch!=0 or j>14):
                d=unit(d+rng.normal(0,.28 if branch==1 else .06,d.shape))
            nextp=p+step*d
            d=np.where((nextp<3.) | (nextp>L-3.),-d,d)
            p=p+step*d;P[:,k]=p
    assert P.min()>=2.999 and P.max()<=L-2.999
    return P

def conflicts(key,pts,*,clip_tip=False):
    """Clip each segment against expanded half spaces of every solid.
    The conservative offset includes the process radii at corners."""
    w,t,bodies=SHAPES[key]
    bad=np.zeros(len(pts),bool)
    if not bodies:return bad
    child=np.r_[0:10,11:123];parent=np.r_[1:11,10:122]
    parent[child==87]=38;parent[child==103]=59
    rad=np.where(child<10,3.,.5)
    for cx,cy in bodies:
        # Cheap broad phase before testing individual segments.
        xx,yy,zz=pts.transpose(2,0,1)
        k=np.where((xx.min(1)<cx+w/2+3)&(xx.max(1)>cx-w/2-3)&
                   (yy.min(1)<cy+t/2+3)&(yy.max(1)>cy-t/2-3)&(zz.min(1)<453))[0]
        low=np.zeros((len(k),122));hi=np.ones_like(low)
        ax,ay,az=pts[k][:,parent].transpose(2,0,1)
        bx,by,bz=pts[k][:,child].transpose(2,0,1)
        def cut(a,b,m):
            da=b-a
            s=(m-a)/np.where(da==0,1,da)
            np.minimum(hi,np.where(da>0,s,np.where((da==0)&(a>m),-1,1)),out=hi)
            np.maximum(low,np.where(da<0,s,0),out=low)
        # A radius-expanded tip cannot extend deeper than 450 + radius.
        # Intersect this plane too when the inclined planes meet far below the tip.
        if clip_tip:cut(az,bz,450+rad)
        for sign in [-1,1]:
            cut(sign*(ax-cx),sign*(bx-cx),w/2+rad)
            cut(sign*(ay-cy),sign*(by-cy),t/2+rad)
            cut(100*sign*(ax-cx)+w*az,100*sign*(bx-cx)+w*bz,450*w+rad*np.hypot(100,w))
        bad[k]|=(low<=hi).any(axis=1)
    return bad

def prepare(out):
    out.mkdir(exist_ok=True,parents=True)
    xyz,drop=tissue()
    xyz=xyz.astype('<f4')
    xyz.tofile(out/'somas.bin')
    initial=paths(xyz.astype(float),np.random.default_rng(SEED+1))
    for key in SHAPES:
        root=out/key;root.mkdir(exist_ok=True)
        distance_um=distance(key,*xyz.astype(float).T)
        solid=distance_um<R
        P=initial.copy()
        # An intersecting process is a geometry warning. It is not evidence
        # that the soma is dead. Sample alternative paths, keeping soma IDs.
        bad=conflicts(key,P)&~solid
        original=bad.copy()
        rng=np.random.default_rng(SEED+2)
        for j in range(100):
            if not bad.any():break
            P[bad]=paths(xyz[bad].astype(float),rng)
            bad[bad]=conflicts(key,P[bad])
        if bad.any():raise RuntimeError(f'could not route {bad.sum()}')
        P=P.astype('<f4')
        assert not np.any(conflicts(key,P[~solid].astype(float)))
        P.tofile(root/'points.bin')
        original.astype('uint8').tofile(root/'redirected.bin')
        distance_um.astype('<f4').tofile(root/'distance.bin')
        for stage in states(key):
            h,loss,_=STATES[stage];case=root/stage;case.mkdir(exist_ok=True)
            flags=np.where(solid,1,np.where(loss & (distance_um<50) & (drop<.30),2,0))
            flags.astype('uint8').tofile(case/'status.bin')
            link=case/'points.bin'
            if not link.exists():link.symlink_to('../points.bin')
        print(key,'overlap',solid.sum(),'alternative paths',original.sum(),'within 50',((distance_um<50)&~solid).sum(),flush=True)
if __name__=='__main__':
    import sys
    prepare(Path(sys.argv[1]))
