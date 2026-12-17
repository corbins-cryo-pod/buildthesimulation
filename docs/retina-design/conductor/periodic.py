"""Neighbor stress test. Hexagonal array, every electrode pair at +1 µA.

A 30-degree wedge of a Wigner-Seitz cell has zero normal flux on its vertical
faces by symmetry. Solve two horizontal triangular meshes with vertical
separation of variables. This includes the exclusion of neighboring shafts.
There is no constant potential reference, only voltage differences.
"""
from dataclasses import dataclass
import numpy as np
from scipy.linalg import eigh,solve
from scipy.sparse import coo_matrix

@dataclass
class Modes:
    M: np.ndarray
    U: np.ndarray
    k: np.ndarray
    disk: np.ndarray
    ring: np.ndarray

def _section(x,y,T,tag):
    nc = len(x)
    X,Y = x[T],y[T]
    dx = X[:,[1,2,0]]-X[:,[2,0,1]]
    dy = Y[:,[1,2,0]]-Y[:,[2,0,1]]
    area = np.sum(X*dy,axis=1)/2.
    assert np.all(area>0.)
    def assemble(v):
        i = np.broadcast_to(T[:,:,None],v.shape)
        j = np.broadcast_to(T[:,None,:],v.shape)
        return coo_matrix((v.ravel(),(i.ravel(),j.ravel())),shape=(nc,nc)).toarray()
    M = assemble(area[:,None,None]*(np.eye(3)+1.)/12.)
    K = assemble((dx[:,:,None]*dx[:,None,:]+dy[:,:,None]*dy[:,None,:])/(4.*area[:,None,None]))
    def weight(label):
        selected = tag==label
        u = np.bincount(T[selected].ravel(),np.repeat(area[selected]/3.,3),minlength=nc)
        return u/(12.*u.sum()) if np.any(selected) else u
    vals,U = eigh(K,M,driver='gvd')
    assert vals[1]>0 and abs(vals[0])<vals[1]*1.e-6
    vals[0] = 0.
    return Modes(M,U,np.sqrt(vals),weight(0),weight(2))

def _modes(d,refine):
    a,b,c,p = (d[key] for key in ('r','inner','outer','pitch'))
    m = int(np.ceil(8*refine))+1
    theta = np.linspace(0.,np.pi/6,m)
    co,si = np.cos(theta),np.sin(theta)
    radii = [0.,a,b,c,p/(2*co)]
    xs,ys,tri,tag = [0.],[0.],[],[]
    prev = None
    for region,count in enumerate((13,18,10,6)):
        n = int(np.ceil(count*refine))
        lo,hi = radii[region:region+2]
        for i in range(1,n+1):
            u = i/n
            q = .28*u+.36*(1.-np.cos(np.pi*u))
            rad = lo+(hi-lo)*q
            row = len(xs)
            xs.extend(rad*co)
            ys.extend(rad*si)
            for j in range(m-1):
                b0,b1 = row+j,row+j+1
                if prev is None:
                    tri.append([0,b0,b1])
                    tag.append(region)
                else:
                    a0,a1 = prev+j,prev+j+1
                    if (i+j)%2:
                        tri.extend(([a0,b0,b1],[a0,b1,a1]))
                    else:
                        tri.extend(([a0,b0,a1],[b0,b1,a1]))
                    tag.extend([region,region])
            prev = row
        if region==0:
            cutoff = row
    x,y,T,tag = np.array(xs),np.array(ys),np.array(tri),np.array(tag)
    upper = _section(x,y,T,tag)
    lower = None
    if d['h']:
        keep = tag!=0
        lower = _section(x[cutoff:],y[cutoff:],T[keep]-cutoff,tag[keep])
    return upper,lower,cutoff,prev

def periodic(d,D,sigma,refine=1.,modes=None):
    """Self-consistent voltage drops under equal currents in the infinite lattice."""
    h = d['h']
    top,bot,cut,mid = _modes(d,refine) if modes is None else modes
    k,M,U = top.k,top.M,top.U
    # Surface admittance of each nonconstant horizontal mode at the active plane.
    thickness = [D-h,59.1,35.2,56.7,11.1]
    y = np.full_like(k,sigma[-1])
    coeff = []
    for i in range(4,-1,-1):
        sig = sigma[i]
        gamma = (sig-y)/(sig+y)
        coeff.insert(0,gamma)
        a = gamma*np.exp(-2*k*thickness[i])
        y = sig*(1.-a)/(1.+a)
    load = top.disk.copy()
    if h:
        # Lower annulus. Transfer the basal return-current boundary condition
        # to the seam and add its admittance in the shared nodal basis.
        kb = bot.k
        exp = np.exp(-kb*h)
        sech = 2.*exp/(1.+exp**2)
        f0 = bot.U.T@(-bot.ring)
        Yb = sigma[0]*kb*np.tanh(kb*h)
        T = bot.M@bot.U
        load[cut:] += T@(sech*f0)
        S = M@U
        A = (S*(k*y))@S.T
        A[cut:,cut:] += (T*Yb)@T.T
        # Gauge fixing sets the mean potential at the active height to 0.
        A += k[1]*y[1]*np.outer(S[:,0],S[:,0])
        assert abs(load.sum())<2.e-8
        vh = solve(A,load,assume_a='pos')
        bh = bot.U.T@(bot.M@vh[cut:])
        impedance = np.r_[h/sigma[0],np.tanh(kb[1:]*h)/(sigma[0]*kb[1:])]
        v0 = bot.U@(sech*bh+impedance*f0)
        drop = top.disk@vh-bot.ring@v0
        coeff_h = U.T@(M@vh)
    else:
        load -= top.ring
        coeff_h = np.r_[0.,(U[:,1:].T@load)/(k[1:]*y[1:])]
        vh = U@coeff_h
        drop = load@vh
    # Center minus nearest edge at each probe plane.
    def transfer(depth):
        w = coeff_h.copy()
        for gamma,L in zip(coeff,thickness):
            u = min(depth,L)
            w *= (np.exp(-k*u)+gamma*np.exp(-k*(2*L-u)))/(1+gamma*np.exp(-2*k*L))
            depth -= u
            if depth<=1.e-8:
                break
        return w
    a = transfer(D-h)
    b = transfer(D-h+70.)
    def ripple(w):
        return float((U[0]-U[mid])@w*1000.)
    return dict(nodes=len(k),access_kohm=float(12000.*drop),
                ripple_mV=ripple(a)-ripple(b),
                rms_mV=float(np.linalg.norm(a[1:]-b[1:])*1000./np.sqrt(M.sum())))

def isolated_sum(K,layers=40):
    """Approximate periodic response by superimposing the isolated pair."""
    p = K.design['pitch']
    if layers*p>K.r[-1]-p:
        raise ValueError('Requested extent exceeds kernel grid')
    side = int(np.ceil(layers*2/np.sqrt(3.)))
    i,j = np.mgrid[-side:side+1,-side:side+1]
    r2 = i*i+i*j+j*j
    keep = r2<=layers**2
    r = p*np.sqrt(r2[keep])
    # Cell edge along x at +pitch/2, with y=0.
    re = p*np.sqrt(r2[keep]-i[keep]-.5*j[keep]+.25)
    def contrast(x):
        return K.potential(x,K.D)-K.potential(x,K.D+70.)
    return dict(count=len(r),access_kohm=float(K.mutual(r).sum()),
                ripple_mV=float(np.sum(contrast(r)-contrast(re))))
