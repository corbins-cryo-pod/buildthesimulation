"""Axisymmetric, finite-volume unit-current lead fields for the implant comparison.

Distances in µm from the pixel axis and the array plane. Positive z toward
the vitreous. See README.md for the numerical experiment and its limitations.
"""
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve
from scipy.ndimage import map_coordinates

BASE = (.1, 1/40, 1/11, 1/34, 1/34, 1.5)
LITERATURE = (.1, .0147, .0571, .0126, .0126, 1.5)

def _interval(left, right, start, step, grow, refine):
    """Conform to exact edges. Grade symmetrically when a small edge step is given."""
    length = right-left
    if not length > 0:
        return np.empty(0)
    x, a, f = 0., [], start/refine
    # Fill the first half then mirror to prevent arbitrarily thin end cells.
    while x < length*.5:
        x += f
        a.append(x)
        f = min(f*(1+grow/refine), step/refine)
    x = np.r_[0., np.array(a)*(.5*length/x)]
    return left+np.r_[x[:-1],length-x[:0:-1]]

def _extend(left, right, start, grow, refine):
    count = int(np.ceil(np.log1p((right-left)*grow/start)/np.log1p(grow/refine)))
    t = np.linspace(0., 1., count+1)
    scale = np.log1p((right-left)*grow/start)
    return left+(right-left)*np.expm1(t*scale)/np.expm1(scale)

def _axes(a,b,c,h,D,refine,domain):
    # Main gradients occur at each current edge and the INL boundary.
    r = np.r_[_interval(0,a,.075,.25,.17,refine),
              _interval(a,b,.075,.36,.17,refine),
              _interval(b,c,.075,.22,.17,refine),
              _extend(c,domain,.075,.037,refine)]
    layers = D+np.array([0.,59.1,94.3,151.,162.1])
    # Meshing the physical interfaces exactly keeps currents conservative.
    z = np.r_[_interval(0,h,.065,.53,.18,refine),
              _interval(h,D,.065,.56,.18,refine),
              _interval(*layers[0:2],.16,1.32,.12,refine),
              _interval(*layers[1:3],.74,1.7,.14,refine),
              _interval(*layers[2:4],1.1,2.1,.17,refine),
              _interval(*layers[3:5],.8,1.56,.15,refine),
              _extend(layers[-1],domain,1.,.07,refine)]
    return r, z, layers

def _source(edges,inner,outer):
    """Control-volume weights for a uniform disk or annulus."""
    return np.diff(np.clip(edges,inner,outer)**2)/(outer**2-inner**2)

def _solve(r,z,layers,sigma,h,a,b,c,solid):
    nr,nz = r.size,z.size
    dr,dz = np.diff(r),np.diff(z)
    rm,zm = r[:-1]+.5*dr,z[:-1]+.5*dz
    edges = np.r_[0.,rm,r[-1]]
    # Geometric factors use µm throughout. One µA / (one S/m × one µm) = one V.
    material = np.asarray(sigma)[np.searchsorted(layers,zm)]
    if solid and h:
        mat = material[:,None]*~((zm[:,None]<h)&(rm[None,:]<a))
    else:
        mat = np.broadcast_to(material[:,None],(nz-1,nr-1))
    # Assign each element's two radial and two vertical face contributions.
    g_r = np.zeros((nz,nr-1))
    g_z = np.zeros((nz-1,nr))
    area_r = np.pi*rm/dr
    part = area_r[None,:]*(mat*dz[:,None])
    g_r[:-1,:] += part
    g_r[1:,:] += part
    g_z[:,:-1] = (mat/dz[:,None])*(np.pi*(rm**2-r[:-1]**2))[None,:]
    g_z[:,1:] += (mat/dz[:,None])*(np.pi*(r[1:]**2-rm**2))[None,:]
    diag = np.zeros((nz,nr))
    diag[:,:-1] += g_r
    diag[:,1:] += g_r
    diag[:-1,:] += g_z
    diag[1:,:] += g_z
    unknown = diag > 0
    unknown[:,-1] = unknown[-1,:] = False
    # Dirichlet at two distant faces. Solid interior points are absent.
    n = int(unknown.sum())
    index = np.full((nz,nr),-1,dtype=np.int32)
    seq = np.arange(n,dtype=np.int32)
    index[unknown] = seq
    I,J,V = [seq],[seq],[diag[unknown]]
    for left,right,g in ((index[:,:-1],index[:,1:],g_r),
                         (index[:-1,:],index[1:,:],g_z)):
        keep = (left>=0)&(right>=0)&(g>0)
        i,j,val = left[keep],right[keep],-g[keep]
        I.extend((i,j))
        J.extend((j,i))
        V.extend((val,val))
    matrix = coo_matrix((np.concatenate(V),(np.concatenate(I),np.concatenate(J))),shape=(n,n)).tocsc()
    ia,ih = int(np.searchsorted(r,a)),int(np.searchsorted(z,h))
    drive = np.zeros((nz,nr))
    drive[ih,:] = _source(edges,0.,a)
    drive[0,:] -= _source(edges,b,c)
    rhs = drive[unknown]
    v = np.zeros((nz,nr))
    v[unknown] = spsolve(matrix,rhs,permc_spec='MMD_AT_PLUS_A')
    err = matrix@v[unknown]-rhs
    check = dict(n=n, source_net_uA=float(rhs.sum()),
                 residual_L2=float(np.linalg.norm(err)/np.linalg.norm(rhs)),
                 power_uW=float(np.sum(g_r*np.diff(v,axis=1)**2)+np.sum(g_z*np.diff(v,axis=0)**2)))
    access = 1000*float(np.sum(drive*v))
    v *= 1000.
    if h and solid:
        # Continuous continuation for plotting/interpolation only. No physical
        # potential inside insulating columns. Mask r<a and z<h in displays.
        v[:ih,:ia] = v[:ih,ia,None]+v[ih,None,:ia]-v[ih,ia]
    return v,access,check

class Kernel:
    """Response to +1 µA exiting disk and −1 µA at annulus.

    Use an individual Kernel for each design and debris thickness.
    Optional keyword arguments control numerical checks and conductivity.
    """
    def __init__(self, design, D, *, sigma=BASE, refine=1., domain=7400., solid=True):
        self.design = dict(design)
        self.D = D = float(D)
        self.h,self.a,self.b,self.c = h,a,b,c = [float(design[k]) for k in ('h','r','inner','outer')]
        if not (0<=h<D and 0<a<b<c<domain and D+162.1<domain and .25<=refine<=4):
            raise ValueError('Invalid pixel dimensions or mesh')
        self.sigma = np.asarray(sigma,float)
        if self.sigma.shape != (6,) or not np.all(np.isfinite(self.sigma)&(self.sigma>0)):
            raise ValueError('Six positive conductivities required')
        self.solid = bool(solid)
        self.r,self.z,self.layers = _axes(a,b,c,h,D,refine,domain)
        self.v,self.access,self.check = _solve(self.r,self.z,self.layers,self.sigma,h,a,b,c,self.solid)
        self._xi = np.arange(self.r.size,dtype=float)
        self._yi = np.arange(self.z.size,dtype=float)
        self._gradients = None

    def _sample(self, r, z, what):
        r,z = np.broadcast_arrays(np.asarray(r,float),np.asarray(z,float))
        shape = r.shape
        rr,zz = r.ravel(),z.ravel()
        if rr.size and not (0<=rr.min() and rr.max()<=self.r[-1] and 0<=zz.min() and zz.max()<=self.z[-1]):
            raise ValueError('Samples must be inside the nonnegative (r,z) domain')
        xy = (np.interp(zz,self.z,self._yi),np.interp(rr,self.r,self._xi))
        result = tuple(map_coordinates(f,xy,order=1,mode='nearest',prefilter=False).reshape(shape) for f in what)
        return tuple(float(a) for a in result) if not shape else result

    def potential(self,r,z):
        """Extracellular potential in mV/µA. Broadcast nonnegative r and z."""
        return self._sample(r,z,(self.v,))[0]

    def field(self,r,z):
        """Signed (radial, axial) electric field in (V/m)/µA.

        Axial current is interpolated before dividing by local conductivity.
        Material interfaces use the side toward positive z.
        """
        if self._gradients is None:
            er = -1000*np.gradient(self.v,self.r,axis=1,edge_order=2)
            er[:,0] = 0.
            if self.solid and self.h:
                er[:np.searchsorted(self.z,self.h),np.searchsorted(self.r,self.a)] = 0.
            jz = np.zeros_like(self.v)
            cuts = np.r_[np.searchsorted(self.z,np.r_[0.,self.layers]),self.z.size-1]
            for start,stop,sig in zip(cuts[:-1],cuts[1:],self.sigma):
                sl = slice(start,stop+1)
                jz[sl] = -1000*sig*np.gradient(self.v[sl],self.z[sl],axis=0,edge_order=2)
            if self.h:
                j = np.searchsorted(self.z,self.h)
                jz[j] = -1000*self.sigma[0]*np.gradient(self.v[j:j+3],self.z[j:j+3],axis=0,edge_order=2)[0]
            self._gradients = er,jz
        er,jz = self._sample(r,z,self._gradients)
        return er,jz/self.sigma[np.searchsorted(self.layers,z,side='right')]

    def grid(self,r,z):
        """(mV, Er, Ez) planes per µA with z rows and r columns."""
        rr,zz = np.atleast_1d(r)[None,:],np.atleast_1d(z)[:,None]
        return (self.potential(rr,zz),*self.field(rr,zz))

    def mutual(self,r,order=10):
        """Approximate transfer impedance in kΩ for identical nonoverlapping pairs."""
        r = np.asarray(r,float)
        if np.any((r!=0.) & (r<2*self.c)):
            raise ValueError('Projected contact pairs may not overlap')
        flat,inv = np.unique(r.ravel(),return_inverse=True)
        out = np.zeros_like(flat)
        nonzero = flat!=0.
        out[~nonzero] = self.access
        if nonzero.any():
            q,w = np.polynomial.legendre.leggauss(order)
            u = (q+1.)/2
            cs = np.cos(np.pi*(np.arange(3*order)+.5)/(3*order))
            x = flat[nonzero,None,None]
            for ri,ro,z,s in ((0.,self.a,self.h,1.),(self.b,self.c,0.,-1.)):
                y = np.sqrt(ri**2 + (ro**2-ri**2)*u)[None,:,None]
                d = np.sqrt(x*x+y*y+2*x*y*cs)
                out[nonzero] += s*((self.potential(d,z).mean(axis=2)*w[None,:]).sum(axis=1)*.5)
        return float(out[0]) if r.ndim==0 else out[inv].reshape(r.shape)
