"""Independent checks of special geometries. No production solver imports.

The spectral solution uses continuous three-dimensional current sheets and
the layered half-space. The finite element solution excludes the solid
insulator with a different mesh, discretization and source rule.
"""
import numpy as np
from scipy.special import j0,j1
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import splu

def half_space(d,z,sigma=.1):
    """Flat bipolar electrode, uniform half-space, on-axis analytic potential and axial field."""
    a,b,c = d['r'],d['inner'],d['outer']
    z = np.asarray(z,float)
    ar,br,cr = (np.hypot(z,q) for q in (a,b,c))
    v = ((ar-z)/a**2-(cr-br)/(c*c-b*b))/(np.pi*sigma)
    ez = ((1-z/ar)/a**2-z*(1/br-1/cr)/(c*c-b*b))/(np.pi*sigma)
    return 1.e3*v,1.e6*ez

def layered(d,D,sigma,r,z,scale=1):
    """Fourier-Bessel integral for a disk source at h and a base annular sink.

    For h>0, the source is embedded in debris, without the insulated shaft.
    Only evaluate from the INL boundary toward the vitreous. Independent of
    the finite volume boundaries, mesh, differentiation and transfer sampling.
    """
    z,r = np.atleast_1d(z),np.atleast_1d(r)
    if min(z)<D:
        raise ValueError("Reference probes must have z>=D")
    h,a,b,c = [d[k] for k in ('h','r','inner','outer')]
    max_k = (26.+2*scale)/(D-h)
    # Scale panel width to the largest Bessel argument and refine near k=0.
    pts,w = np.polynomial.legendre.leggauss(16)
    edges = [0.]
    while edges[-1]<max_k:
        k = edges[-1]
        edges.append(k+min(max_k-k, 14/(r.max()+c)/scale, (1.e-5+.85*k)/scale))
    dk = np.diff(edges)[:,None]/2.
    k = (np.array(edges[:-1])[:,None]+(1+pts)*dk).ravel()
    weight = (w*dk).ravel()/(2*np.pi)
    def disk(x):
        return 2*j1(k*x)/(k*x)
    src = disk(a)
    ret = (c*c*disk(c)-b*b*disk(b))/(c*c-b*b)
    # Recursively compute Y=I_normal/(k V) at interfaces.
    Y = sigma[-1]*np.ones_like(k)
    t = [h,D,D+59.1,D+94.3,D+151,D+162.1,np.inf]
    refl = [np.zeros_like(k) for _ in sigma]
    for i in range(4,-1,-1):
        s = sigma[i]
        refl[i] = (s-Y)/(s+Y)
        p = refl[i]*np.exp(-2*k*(t[i+1]-t[i]))
        Y = s*(1.-p)/(1.+p)
    v = (src-ret/np.cosh(k*h))/(Y+sigma[0]*np.tanh(k*h))
    J0,J1 = j0(r[:,None]*k),j1(r[:,None]*k)
    result = np.zeros((3,len(z),len(r)))
    for i,(lo,hi) in enumerate(zip(t[:-1],t[1:])):
        coeff = v/(1.+refl[i]*np.exp(-2*k*(hi-lo)))
        for j in np.flatnonzero((z>=lo)&(z<hi)):
            p = np.exp(-k*(z[j]-lo))
            q = refl[i]*np.exp(-k*(2*hi-z[j]-lo))
            vv = coeff*(p+q)*weight
            result[0,j] = 1000*(J0@vv)
            result[1,j] = 1.e6*(J1@(k*vv))
            result[2,j] = 1.e6*(J0@(k*coeff*(p-q)*weight))
        v = coeff*np.exp(-k*(hi-lo))*(1.+refl[i])
    return result

def _mesh(d,D,factor):
    """A separately graded mesh, with deterministic perturbation off landmarks."""
    a,b,c,h = (d[key] for key in ('r','inner','outer','h'))
    def interval(x,y,spacing):
        # Cosine blend increases resolution near both edges.
        n = max(8, int(np.ceil((y-x)/spacing*factor)))
        t = np.linspace(0.,1.,n+1)[:-1]
        return x+(y-x)*(.21*t+.395*(1.-np.cos(np.pi*t)))
    def far(x,spacing):
        n = int(170*factor)
        return x+np.geomspace(spacing*170,8800.-x+spacing*170,n+1)-spacing*170
    rv = np.r_[interval(0,a,.19),interval(a,b,.26),interval(b,c,.16),
               interval(c,c+30.,.42),far(c+30.,1.2)]
    zb = np.r_[0.,h,D,D+14.,D+59.1,D+70.,D+94.3,D+151.,D+156.5,D+162.1]
    dz = (.42,.32,.47,.98,1.,1.5,2.1,1.25,1.25)
    zv = np.r_[np.concatenate([interval(x,y,s) for x,y,s in zip(zb[:-1],zb[1:],dz) if y>x]),
               far(zb[-1],2.)]
    r,z = np.meshgrid(rv,zv)
    # Keep the material interfaces, source edges and query planes fixed.
    rng = np.random.default_rng(572)
    for arr,axis,hold in ((r,rv,[0.,a,b,c,rv[-1]]),(z,zv,[*zb,zv[-1]])):
        dd = np.diff(axis)
        local = np.r_[0.,np.minimum(dd[:-1],dd[1:]),0.]
        if arr is z:
            local = local[:,None]
        unmoved = np.isin(arr,hold)
        local = np.minimum(local,np.minimum(np.min(np.stack([np.gradient(r,axis=1),np.gradient(z,axis=0)]),axis=0),1.))
        arr += local*rng.uniform(-.088,.088,size=arr.shape)*(~unmoved)
    # Alternate diagonals to avoid privileging one orientation.
    ids = np.arange(r.size).reshape(r.shape)
    i = ids[:-1,:-1].ravel()
    j,k,l = i+1,i+len(rv),i+len(rv)+1
    alt = rng.integers(0,2,size=len(i),dtype=np.int8)
    triangles = np.vstack([np.column_stack([i,j,np.where(alt,k,l)]),
                           np.column_stack([l,k,np.where(alt,j,i)])])
    rf,zf = r.ravel(),z.ravel()
    solid = (rf[triangles].mean(axis=1)<a)&(zf[triangles].mean(axis=1)<h)
    return r,z,rv,zv,triangles[~solid]

def elements(d,D,sigma,rq,factor=1.,ports=False):
    """P1 Galerkin solution with exact line-source integration.

    Return disk minus annulus access kΩ and three reference planes, mV/µA.
    """
    r,z,rv,zv,T = _mesh(d,D,factor)
    x,y = r.ravel()[T],z.ravel()[T]
    dx = x[:,[1,2,0]]-x[:,[2,0,1]]
    dy = y[:,[1,2,0]]-y[:,[2,0,1]]
    twiceArea = np.sum(x*dy,axis=1)
    assert np.min(twiceArea)>0
    layer = np.searchsorted([D,D+59.1,D+94.3,D+151.,D+162.1],y.mean(axis=1))
    c = np.pi*np.asarray(sigma)[layer]*x.mean(axis=1)/twiceArea
    # Element matrix 2π r_centroid area σ ∇N_i · ∇N_j.
    kel = c[:,None,None]*(dx[:,:,None]*dx[:,None,:]+dy[:,:,None]*dy[:,None,:])
    rows = np.broadcast_to(T[:,:,None],kel.shape)
    cols = np.broadcast_to(T[:,None,:],kel.shape)
    mat = coo_matrix((kel.ravel(),(rows.ravel(),cols.ravel())),shape=(r.size,r.size)).tocsc()
    del kel,rows,cols,x,y,dx,dy,T
    load = np.zeros_like(r)
    for lo,hi,height,sign in ((0.,d['r'],d['h'],1.),(d['inner'],d['outer'],0.,-1.)):
        k = np.searchsorted(zv,height)
        start,end = np.searchsorted(rv,[lo,hi])
        x0,x1 = r[k,start:end],r[k,start+1:end+1]
        m = sign*(x1-x0)/(3*(hi**2-lo**2))
        load[k,start:end] += (2*x0+x1)*m
        load[k,start+1:end+1] += (x0+2*x1)*m
    assert abs(load.sum())<1.e-11
    unknown = mat.diagonal()>0
    unknown = unknown.reshape(r.shape)
    unknown[-1,:] = unknown[:,-1] = False
    sol = np.zeros_like(r)
    system = mat[unknown.ravel(),:][:,unknown.ravel()]
    factorization = splu(system,permc_spec='MMD_AT_PLUS_A',diag_pivot_thresh=0., options={'SymmetricMode':True})
    if ports:
        # Optional projection for the distributed charging test. Only columns
        # at contact nodes are needed. Reuse one factorization for all sources.
        idx = np.zeros(r.shape,dtype=int)
        idx[unknown] = np.arange(int(unknown.sum()))
        i = np.flatnonzero(load[unknown])
        source = np.zeros(int(unknown.sum()))
        electrodes = np.zeros((len(i),len(i)))
        probes = np.zeros((3,len(i)))
        axis = idx[np.searchsorted(zv,[D,D+70.,D+156.5]),0]
        for j,k in enumerate(i):
            source[k] = 1.
            u = factorization.solve(source)
            electrodes[:,j] = u[i]*1000.
            probes[:,j] = u[axis]*1000.
            source[k] = 0.
        return electrodes,probes,load[unknown][i],r[unknown][i]
    sol[unknown] = factorization.solve(load[unknown])
    samples = [np.interp(rq,r[i],sol[i]) for i in np.searchsorted(zv,[D,D+70,D+156.5])]
    return 1000*float(np.sum(sol*load)),1000*np.array(samples),int(unknown.sum())
