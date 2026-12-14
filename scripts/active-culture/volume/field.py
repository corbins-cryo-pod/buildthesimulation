"""Cell-centred 3D finite volumes. Fixed flux on pad faces, insulating solid.
Bulk conductivity in S/m times grid spacing in um gives face conductance in uS.
Current in nA divided by uS gives mV. Z=0 is insulating except surface pads.
The other five faces are ideal, distributed returns held at zero potential.
"""
from pathlib import Path
from time import monotonic
import json, sys
import numpy as np
from scipy.fft import dstn,idstn,dct,idct
from scipy.ndimage import map_coordinates,distance_transform_edt
from scipy.sparse.linalg import cg,LinearOperator
from design import N,L,BULK,CUFF,UA,distance,contacts,SHAPES,STATES,states


def solve(key,cuff,h,*,single=None,mirror=False,body_distance=distance,pad_locations=contacts,pad_size=(5,9)):
    """A single zero-based pad may replace the four original sources.
    For centered shanks an optional X mirror cuts memory in half. The
    midplane has zero normal flux and the outer wall remains grounded."""
    if mirror and key not in ('narrow','broad'): raise ValueError(key)
    n=int(L/h)
    assert n*h==L
    nx=n//2 if mirror else n
    shape=(nx,n,n)
    grid=(np.arange(n)+.5)*h
    d=body_distance(key,grid[-nx:,None,None],grid[None,:,None],grid[None,None,:])
    mask=d==0
    shell=(d<=cuff)&~mask
    del d
    sigma=np.where(mask,0.,np.where(shell,CUFF,BULK))
    faces=[]
    for axis in range(3):
        left=tuple(slice(None,-1) if j==axis else slice(None) for j in range(3))
        right=tuple(slice(1,None) if j==axis else slice(None) for j in range(3))
        a,b=sigma[left],sigma[right]
        faces.append((left,right,h*2*a*b/np.maximum(a+b,1.e-20)))
    ground=[np.s_[-1,:,:],np.s_[:,0,:],np.s_[:,-1,:],np.s_[:,:,-1]]
    if not mirror:ground.insert(0,np.s_[0,:,:])
    # Connect a finite source to adjacent fluid voxels by exact face overlap.
    def overlap(c,span):
        return np.maximum(0,np.minimum(grid+h/2,c+span/2)-np.maximum(grid-h/2,c-span/2))/span
    b=np.zeros(shape)
    for pad,(x,y,z,on) in enumerate(pad_locations(key)):
        if not (on if single is None else single==pad):continue
        q=UA*1000
        if key=='plate':b[:,:,0]+=q*np.outer(overlap(x,pad_size[0]),overlap(y,pad_size[1]))
        else:
            j=round(y/h)-1
            assert abs(y-(j+1)*h)<1.e-8
            patch=q*np.outer(overlap(x,pad_size[0])[-nx:],overlap(z,pad_size[1]))
            assert np.all(mask[:,j+1,:][patch>0]) and not np.any(mask[:,j,:][patch>0])
            b[:,j,:]+=patch
    b=b.ravel()
    expected=UA*1000*(4 if single is None else 1)/ (2 if mirror else 1)
    assert abs(b.sum()-expected)<1.e-8
    # Diagonally decoupled unused solid variables enforce zero flux to solid.
    def action(v):
        x=v.reshape(shape)
        out=np.zeros_like(x)
        for left,right,weight in faces:
            flux=weight*(x[left]-x[right])
            out[left]+=flux
            out[right]-=flux
        for face in ground:out[face]+=2*h*sigma[face]*x[face]
        out[mask]=6*h*BULK*x[mask]
        return out.ravel()
    # The homogeneous finite-volume inverse is a preconditioner only.
    k=np.arange(n)
    a=4*np.sin(.5*np.pi*(k+1)/n)**2
    c=4*np.sin(.5*np.pi*(k+.5)/n)**2
    u=4*np.sin(.5*np.pi*(np.arange(nx)+.5)/nx)**2 if mirror else a
    inv=1/(h*BULK*(u[:,None,None]+a[None,:,None]+c[None,None,:]))
    def precondition(v):
        if mirror:
            tmp=dct(v.reshape(shape),type=4,axis=0,norm='ortho',workers=2)
            tmp=dstn(tmp,type=2,axes=(1,),norm='ortho',workers=2,overwrite_x=True)
        else:tmp=dstn(v.reshape(shape),type=2,axes=(0,1),norm='ortho',workers=2)
        tmp=dct(tmp,type=4,axis=2,norm='ortho',workers=2,overwrite_x=True)
        tmp*=inv
        tmp=idct(tmp,type=4,axis=2,norm='ortho',workers=2,overwrite_x=True)
        if mirror:
            tmp=idstn(tmp,type=2,axes=(1,),norm='ortho',workers=2,overwrite_x=True)
            x=idct(tmp,type=4,axis=0,norm='ortho',workers=2,overwrite_x=True)
        else:x=idstn(tmp,type=2,axes=(0,1),norm='ortho',workers=2,overwrite_x=True)
        x[mask]=0.
        return x.ravel()
    def op(f):return LinearOperator((b.size,b.size),matvec=f,dtype=np.float64)
    steps=[]
    v,info=cg(op(action),b,M=op(precondition),rtol=2.e-8,atol=0.,maxiter=180,callback=lambda x:steps.append(1))
    if info:raise RuntimeError(f'CG failed {info}')
    residual=np.linalg.norm(action(v)-b)/np.linalg.norm(b)
    ph=v.reshape(shape)
    back=sum(2*h*np.sum(sigma[f]*ph[f]) for f in ground)
    err=abs(back/b.sum()-1)
    assert residual<3.e-8 and err<2.e-6 and v.min()>-1.e-4
    if mirror:
        ph=np.concatenate([ph[::-1],ph])
        mask=np.concatenate([mask[::-1],mask])
        shell=np.concatenate([shell[::-1],shell])
        back*=2
    metrics=dict(mesh=h,iterations=len(steps),rel_residual=residual,return_uA=back/1000,
                 flux_error=err,peak_mV=v.max(),solid_um3=int(mask.sum())*h**3,
                 shell_um3=int(shell.sum())*h**3,source_uA=expected*(2 if mirror else 1)/1000)
    return ph,mask,metrics


def sample(ph,mask,P,h):
    # Interpolate only on the fluid side, with weights renormalized at faces.
    # For a voxelized corner completely enclosing a valid neural point use the
    # nearest adjacent conducting voxel, and report how often this occurs.
    pts=(P.astype(float).reshape(-1,3)/h-.5).T
    def get(a,x):return map_coordinates(a,x,order=1,mode='nearest',prefilter=False)
    fluid=get((~mask).astype(float),pts)
    out=get(ph,pts)/np.maximum(fluid,1.e-9)
    bad=fluid<1.e-8
    if bad.any():
        idx=distance_transform_edt(mask,return_indices=True,return_distances=False)
        fixed=tuple(idx[:,*np.rint(pts[:,bad]).astype(int)])
        out[bad]=ph[fixed]
    return out.reshape(N,123),bad.reshape(N,123)


def run(out,key,cuff,h,save=True):
    start=monotonic()
    path=out/key
    phi,mask,m=solve(key,cuff,h)
    P=np.fromfile(path/'points.bin','<f4').reshape(N,123,3)
    vals,bad=sample(phi,mask,P,h)
    allowed=np.fromfile(path/'clear/status.bin','u1')==0
    m.update(near_solid_fallbacks=int(bad[allowed].sum()),peak_node_mV=float(vals[allowed].max()))
    dest=path/f'field-{cuff}'
    if save:
        phi[mask]=np.nan
        np.save(str(dest)+'.npy',phi.astype('<f4'))
        dest.with_suffix('.json').write_text(json.dumps(m,indent=2)+'\n')
        for state in states(key):
            if STATES[state][2]!=cuff:continue
            tmp=path/state/'values.tmp'
            vals.astype('<f4').tofile(tmp)
            tmp.rename(path/state/'values.bin')
    else:
        prior=np.fromfile(path/next(s for s in states(key) if STATES[s][2]==cuff)/'values.bin','<f4').reshape(N,123)
        near=(prior.max(1)>5)&allowed
        for group,keep in [('included',allowed),('near',near)]:
            a=prior[keep].astype(float);b=vals[keep]
            m[group]=dict(cells=int(keep.sum()),rel_l2=float(np.linalg.norm(a-b)/np.linalg.norm(b)),
                          median_soma_mV=float(np.median(abs(a[:,10]-b[:,10]))),
                          max_node_error_mV=float(abs(a-b).max()))
        dest.with_suffix('.check.json').write_text(json.dumps(m,indent=2)+'\n')
        extra=path/f'check-{cuff}';extra.mkdir(exist_ok=True)
        vals.astype('<f4').tofile(extra/'values.bin')
        for link,target in [('points.bin','../points.bin'),('status.bin','../'+(next(s for s in states(key) if STATES[s][2]==cuff))+'/status.bin')]:
            f=extra/link
            if not f.exists():f.symlink_to(target)
    print(key,cuff,round(monotonic()-start,2),'sec',m,flush=True)
if __name__=='__main__':
    root=Path(sys.argv[1])
    if len(sys.argv)==2:
        for key in SHAPES:
            for cuff in ([0] if key=='plate' else [0,20,50]):run(root,key,cuff,5.)
    else:run(root,sys.argv[2],int(sys.argv[3]),2.5,False)
