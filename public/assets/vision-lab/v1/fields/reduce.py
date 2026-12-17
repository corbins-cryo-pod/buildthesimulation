"""Condense passive membrane responses of the packed retinal trees.

Usage: OPENBLAS_NUM_THREADS=1 python reduce.py ../app/data --out table.bin
A Vision Pathways Kit vision/models directory is also accepted.
"""
from pathlib import Path
import argparse,hashlib,gzip,json
import numpy as np
from scipy.spatial import cKDTree

RG={'onG','offG','onP','offP'}
BC={'onB','offB','rodB'}
TAU={'onG':128/15,'offG':128/15,'onP':100/15,'offP':100/15,'onB':9.5,'offB':7,'rodB':14}
ORIGIN=np.array([152,240,42])
B=162.1

def read(path,key):
    meta=json.loads((path/'manifest.json').read_text())[key]
    blob=b''.join((path/(meta['file']+'-'+str(i)+'.bin')).read_bytes() for i in range(meta['chunks']))
    assert len(blob)==meta['bytes']
    return gzip.decompress(blob)

def load(path):
    if (path/'manifest.json').exists():
        G=json.loads(read(path,'graph'))
        # Same reconstruction as the loader in the viewer.
        raw=np.frombuffer(read(path,'mesh'),np.uint8).reshape(10,2,-1)
        packed=np.cumsum(raw[:,0].astype(np.uint16)+(raw[:,1].astype(np.uint16)<<8),axis=1,dtype=np.uint16).T.copy()
    else:
        G=json.loads((path/'graph.json').read_text())
        t=np.load(path/'tissue.npz')
        P,L=t['P'],t['L']
        w=np.empty((len(P)+len(L),10),'f')
        w[:len(P),:5]=P[:,:5];w[:len(P),1]+=32
        w[:len(P),5]=P[:,5:].max(1);w[:len(P),6:9]=P[:,5:];w[:len(P),9]=0
        w[len(P):]=L
        w[:,2:5]=(w[:,2:5]+ORIGIN)*100
        w[:,5]*=1000;w[:len(P),6:9]*=1000
        w[len(P):,6:9]=(w[len(P):,6:9]+ORIGIN)*100;w[:,9]*=1000
        packed=np.round(w).astype('<u2')
        packed=packed[packed[:,0].argsort(kind='stable')]
    return G,packed

def key(ids,xyz):
    v=ids.astype(np.uint64)
    for col in xyz.T:v=(v<<16)+col
    return v

def prepare(data):
    G,mesh=load(data);cells=G['cells']
    typ=[c['type'] for c in cells]
    eligible=np.array([t in RG|BC for t in typ])
    mesh=mesh[eligible[mesh[:,0]]]
    roots=mesh[mesh[:,1]==32]
    L=mesh[mesh[:,1]<32]
    assert np.array_equal(roots[:,0],np.where(eligible)[0])
    nr=len(roots)
    ids=np.r_[roots[:,0],L[:,0]].astype(int)
    xyz=np.vstack((roots[:,2:5],L[:,6:9]))
    keys=key(ids,xyz)
    start=key(L[:,0],L[:,2:5])
    ix=keys.argsort();q=keys[ix]
    assert np.all(q[1:]!=q[:-1])
    parent=np.r_[np.arange(nr),ix[np.searchsorted(q,start)]]
    assert np.array_equal(keys[parent[nr:]],start)
    p=xyz.astype(float)/100-ORIGIN
    assert np.all(p[:nr,2] < B)
    depth=np.r_[np.zeros(nr,int),np.ones(len(L),int)]
    walk=parent.copy()
    for _ in range(13):
        depth+=depth[walk]
        walk=walk[walk]
        if np.all(walk<nr):break
    assert np.all(walk<nr)
    # Remove the photoreceptor-facing tree beyond the outer INL boundary.
    keep=p[parent,2]<B
    walk=parent.copy()
    for _ in range(13):
        keep&=keep[walk]
        walk=walk[walk]
        if np.all(walk<nr):break
    ratio=np.ones(len(ids))
    hit=(p[:,2]>B)&keep
    delta=p[hit]-p[parent[hit]]
    ratio[hit]=(B-p[parent[hit],2])/delta[:,2]
    p[hit]=p[parent[hit]]+delta*ratio[hit,None]
    assert np.all(p[keep,2]<=B+1e-6)
    assert np.all(keep[parent[keep]])
    par=np.cumsum(keep)[parent[keep]]-1
    root=walk[keep]
    x=p[keep];owner=ids[keep];level=depth[keep]
    r0=L[:,5].astype(float)*.001
    r1=(r0+(L[:,9].astype(float)*.001-r0)*ratio[nr:])[keep[nr:]]
    r0=r0[keep[nr:]]
    length=np.linalg.norm(x[nr:]-x[par[nr:]],axis=1)
    assert np.all(length>0)
    # Specific axial resistivity 150 ohm cm, capacitance 1 uF/cm².
    ax=np.r_[np.zeros(nr),1000*np.pi*r0*r1/(1.5*length)]  # nS
    k=1.6075
    a,b,c=roots[:,6:9].astype(float).T*.001
    area0=4*np.pi*(((a*b)**k+(b*c)**k+(a*c)**k)/3)**(1/k)
    area=np.zeros(len(x))
    area[:nr]=area0
    span=np.pi*(r0+r1)*np.sqrt(length**2+(r0-r1)**2)
    area[nr:]+=.5*span
    np.add.at(area,par[nr:],.5*span)
    C=area*.01 # pF
    leak=C/np.array([TAU.get(t,1.) for t in typ])[owner]
    # The observation averages all modeled output sites of each bipolar cell.
    edges=[e for e in G['edges'] if typ[e['pre']]in BC]
    target=np.array([[e['pre']*1e3,e['x'],e['y'],e['z']]for e in edges])
    pts=np.column_stack((owner*1e3,x))
    err,hits=cKDTree(pts).query(target)
    assert err.max()<.02,err.max()
    w=np.bincount(hits,minlength=len(x)).astype(float)
    w[:nr]=np.array([typ[i]in RG for i in owner[:nr]],float)
    sums=np.bincount(root,weights=w)
    assert sums.min()>0
    w/=sums[root]
    kinds=np.r_[np.zeros(nr),L[keep[nr:],1]]
    print('Cells',nr,'segments',len(L),'retained',len(ax)-nr,'depth',int(level.max()),'mean site count',round(sums.mean(),2),'max anchor error',err.max(),flush=True)
    return dict(x=x,owner=owner,axis=ax,parent=par,level=level,root=root,C=C,leak=leak,w=w,kinds=kinds)

def projection():
    # Fixed stable modes for fast arbitrary-time readout. Fit elementary
    # exponential decays over 5 µs..100 ms, holding the DC value exactly.
    tau=np.geomspace(.0018,14.,16)
    s=np.r_[0.,np.geomspace(.055,750.,15)]
    t=np.geomspace(.005,100,500)
    T=np.r_[1e-10,np.geomspace(1e-6,14,500)]
    V=1/(1+T[:,None]*s)
    W=np.exp(-t/tau[:,None])
    E=np.exp(-t/T[:,None])
    p=np.linalg.pinv(V)@(E-W[0])@np.linalg.pinv(W[1:]-W[0])
    M=np.column_stack((-p.sum(axis=1),p));M[0,0]+=1
    z=np.max(np.abs(E-V@M@W),axis=0)
    print('Worst unit mode error from 5, 20 and 100 µs',*[float(z[t>=d].max()) for d in [.005,.02,.1]],flush=True)
    assert np.allclose(M.sum(axis=1),np.arange(len(s))==0)
    return s,M,tau

def transfer(G,s):
    # Adjoint solve in the real Laplace domain. Eliminate branches in reverse
    # depth order using series admittances, avoiding poorly conditioned subtraction.
    a=G['axis'][:,None];p=G['parent'];w=G['w'][:,None];depth=G['level']
    D=G['C'][:,None]*s+G['leak'][:,None]
    Y=D.copy()
    v=np.broadcast_to(w,D.shape).copy()
    layers=np.split(np.argsort(depth,kind='stable'),np.cumsum(np.bincount(depth))[:-1])
    for i in reversed(layers[1:]):
        j=p[i]
        ratio=a[i]/(Y[i]+a[i])
        np.add.at(Y,j,Y[i]*ratio)
        np.add.at(v,j,v[i]*ratio)
    i=layers[0]
    v[i]/=Y[i]
    for i in layers[1:]:
        v[i]=(v[i]+a[i]*v[p[i]])/(Y[i]+a[i])
    v*=D
    sums=np.zeros((len(layers[0]),len(s)))
    np.add.at(sums,G['root'],v)
    print('Maximum common-mode residual',np.max(abs(sums-1)),flush=True)
    assert abs(sums-1).max()<1e-10
    return v

def compress(G,V,M):
    # Use the soma as a gauge. Sum the DC-weighted positive adjoint field
    # within small spatial voxels. Keep the target-site subtraction separate.
    x=G['x'];owner=G['owner'];w=G['w']
    voxel=np.where(x[:,2]<25.,5.,np.where(x[:,2]>126,5.,13.))
    zstep=np.where(x[:,2]<25.,4.,np.where(x[:,2]>126,3.,6.5))
    bins=np.floor((x+ORIGIN)/np.column_stack((voxel,voxel,zstep))).astype(np.uint16)
    groups=key(owner,bins)
    keep=G['level']>0
    _,i,j=np.unique(groups[keep],return_index=True,return_inverse=True)
    i=np.where(keep)[0][i];n=len(i)
    # This mesh has disjoint voxel indices across the three sampling scales.
    assert np.all(zstep[i][j]==zstep[keep])
    mass=np.bincount(j,V[keep,0])
    pos=np.column_stack([np.bincount(j,x[keep,d]*V[keep,0])/np.maximum(1e-100,mass)for d in range(3)])
    assert np.isfinite(pos).all()
    vals=np.column_stack([np.bincount(j,V[keep,d]) for d in range(len(M))])
    terminal=(w>0)&keep
    newids=np.r_[owner[i],owner[terminal]]
    P=np.vstack((pos,x[terminal]))
    signal=np.vstack((vals,-np.broadcast_to(w[terminal,None],(terminal.sum(),len(M)))))
    amps=signal@M
    ix=np.argsort(newids,kind='stable')
    z=np.round((P[ix]+ORIGIN)*100)
    # Per-coefficient square-root encoding. Enforce exact common-mode rejection
    # at run time by referencing fields to the relevant soma before applying weights.
    scale=16383
    coeff=amps[ix]
    q=np.sign(coeff)*np.round(np.sqrt(abs(coeff))*scale)
    assert np.max(abs(q))<=32767
    assert z.min()>=0 and z.max()<65536
    binary=np.column_stack((newids[ix],z,q.astype('<i2').view('<u2'))).astype('<u2')
    print('entries',len(binary),'bytes',binary.nbytes,'worst coefficient',max(abs(coeff.min()),coeff.max()),flush=True)
    return binary

def fixture(G,out):
    # A reproducible selection spanning central, peripheral, dendritic and axonal sites.
    ids=[3768,3769,3770,3771,3856,3857,4052,4053,4660,4661,5232,5233,5234,5235,6100,6101,7060,7097,7381,8113,8133,8170,8605,8615,8670]
    d={}
    for i in ids:
        ix=np.where(G['owner']==i)[0]
        if not len(ix):continue
        a={k:G[k][ix].tolist()for k in ['x','axis','C','leak','w']}
        a['parent']=np.searchsorted(ix,G['parent'][ix]).tolist()
        d[i]=a
    out.write_text(json.dumps(d,separators=(',',':')))

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('data',type=Path)
    ap.add_argument('--out',type=Path,default=Path('table.bin'))
    ap.add_argument('--fixture',type=Path)
    args=ap.parse_args()
    G=prepare(args.data)
    if args.fixture:fixture(G,args.fixture)
    s,M,tau=projection()
    V=transfer(G,s)
    table=compress(G,V,M)
    packed=np.stack((table.T&255,table.T>>8),axis=1).astype('u1')
    args.out.write_bytes(gzip.compress(packed.tobytes(),compresslevel=6,mtime=0))
    print('Row-major uint16 table SHA-256',hashlib.sha256(table.tobytes()).hexdigest(),flush=True)
    print('Gzip file SHA-256',hashlib.sha256(args.out.read_bytes()).hexdigest(),flush=True)
