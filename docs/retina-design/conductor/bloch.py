"""Independent, laterally periodic 3-D stress test with all neighboring shafts.

Each array site R receives a prescribed current exp(i q·R) µA. Taking its real
part corresponds to the modulation of a grating, before photodiode dynamics.
No finite-array edges or clinical predictions enter the comparison.
"""
from pathlib import Path
import json
import csv
import numpy as np
from scipy.linalg import eigh,solve
from scipy.sparse import coo_matrix
from . import Kernel,BASE
from .periodic import Modes

def _polygon(d,q,factor):
    p,a,b,c = (d[k] for k in ('pitch','r','inner','outer'))
    n = int(np.ceil(6*factor))
    theta = -np.pi/6.+np.arange(6*n)*np.pi/(3*n)
    sector = np.tile(theta[:n],6)
    unit = np.column_stack([np.cos(theta),np.sin(theta)])
    radii = [0.,a,b,c,p/(2*np.cos(sector))]
    x,tri,tag = [[0.,0.]],[],[]
    prev = None
    for region,count in enumerate((4,7,4,3)):
        L = int(np.ceil(count*factor))
        lo,hi = radii[region:region+2]
        for i in range(1,L+1):
            t = i/L
            u = .42*t+.29*(1.-np.cos(np.pi*t))
            r = lo+(hi-lo)*u
            row = len(x)
            x.extend(np.asarray(r)[...,None]*unit)
            for j in range(6*n):
                j1 = (j+1)%(6*n)
                b0,b1 = row+j,row+j1
                if prev is None:
                    tri.append([0,b0,b1])
                    tag.append(region)
                else:
                    a0,a1 = prev+j,prev+j1
                    if (i+j)%2:
                        tri.extend(([a0,b0,b1],[a0,b1,a1]))
                    else:
                        tri.extend(([a0,b0,a1],[b0,b1,a1]))
                    tag.extend([region,region])
            prev = row
        if region==0:
            cut = row
    x = np.array(x)
    # Pair opposite boundary nodes by translation in lattice coordinates.
    basis = np.array([[1.,0.],[.5,np.sqrt(.75)]])*p
    uv = x[row:]@np.linalg.inv(basis)
    phase_key = np.round(uv*1.e9).astype(np.int64)%10**9
    _,first,groups = np.unique(phase_key,axis=0,return_index=True,return_inverse=True)
    ids = np.r_[np.arange(row),row+groups]
    representatives = np.r_[np.arange(row),row+first]
    xr = x[representatives]
    delta = x-xr[ids]
    phase = np.exp(1j*(delta@q))
    assert len(xr)==row+3*n-1
    return x,np.array(tri),np.array(tag),cut,ids,phase,xr

def _eigen(x,tri,tag,ids,phase):
    X,Y = x[tri].transpose(2,0,1)
    dx = X[:,[1,2,0]]-X[:,[2,0,1]]
    dy = Y[:,[1,2,0]]-Y[:,[2,0,1]]
    area = (X*dy).sum(axis=1)/2.
    assert np.all(area>0)
    n = np.max(ids)+1
    indices = ids[tri]
    pp = phase[tri]
    def project(values):
        v = values*pp[:,:,None].conj()*pp[:,None,:]
        rows = np.broadcast_to(indices[:,:,None],v.shape)
        cols = np.broadcast_to(indices[:,None,:],v.shape)
        return coo_matrix((v.ravel(),(rows.ravel(),cols.ravel())),shape=(n,n)).toarray()
    M = project(area[:,None,None]*(np.eye(3)+1.)/12.)
    K = project((dx[:,:,None]*dx[:,None,:]+dy[:,:,None]*dy[:,None,:])/(4.*area[:,None,None]))
    def contact(lbl):
        m = tag==lbl
        assert np.all(pp[m]==1.)
        w = np.bincount(indices[m].ravel(),np.repeat(area[m]/3.,3),minlength=n)
        return w/w.sum() if np.any(m) else w
    ev,U = eigh(K,M,driver='gvd')
    if ev[0]<1.e-10:
        raise ValueError('Use the direct periodic solver for uniform mode')
    return Modes(M,U,np.sqrt(ev),contact(0),contact(2))

def _target_projection(x,T,ids,phase,q):
    """Integrate e^{-i q·x} times P1 shape using degree-five quadrature."""
    tri = x[T]
    a,b,c = tri.transpose(1,0,2)
    area = ((b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(c[:,0]-a[:,0])*(b[:,1]-a[:,1]))/2.
    bary=[[1/3]*3]
    weights=[.225]
    for u,v in ((.470142064105115,.132394152788506),(.101286507323456,.125939180544827)):
        bary.extend([[1-2*u,u,u],[u,1-2*u,u],[u,u,1-2*u]])
        weights.extend([v]*3)
    bary = np.array(bary)
    exps = np.exp(-1j*((tri@q)@bary.T))
    w = (area[:,None]*((exps*weights)@bary))*phase[T]
    out = np.zeros(np.max(ids)+1,dtype=complex)
    np.add.at(out,ids[T].ravel(),w.ravel())
    return out/area.sum(),area.sum()

def three_d(d,D,q,sigma=BASE,refine=1.):
    """Hexagonal Bloch problem with exact vertical transfer for the lateral P1 basis."""
    x,T,tag,cut,ids,phase,xr = _polygon(d,q,refine)
    top = _eigen(x,T,tag,ids,phase)
    m = tag!=0
    k,M,U = top.k,top.M,top.U
    h = d['h']
    # Layer transfer of k-scaled normal admittance.
    dz = [D-h,59.1,35.2,56.7,11.1]
    y = np.full_like(k,sigma[-1])
    coeff = []
    for L,s in reversed(list(zip(dz,sigma))):
        rho = (s-y)/(s+y)
        coeff.insert(0,rho)
        b = rho*np.exp(-2*k*L)
        y = s*(1.-b)/(1.+b)
    if h:
        bot = _eigen(x[cut:],T[m]-cut,tag[m],ids[cut:]-cut,phase[cut:])
        kb = bot.k
        exp = np.exp(-kb*h)
        sech = 2.*exp/(1.+exp**2)
        f0 = bot.U.conj().T@(-bot.ring)
        load = top.disk.astype(complex)
        S = M@U
        B = bot.M@bot.U
        load[cut:] += B@(sech*f0)
        matrix = (S*(k*y))@S.conj().T
        matrix[cut:,cut:] += (B*(sigma[0]*kb*np.tanh(kb*h)))@B.conj().T
        v = solve(matrix,load,assume_a='pos')
        bh = B.conj().T@v[cut:]
        v0 = bot.U@(sech*bh+np.tanh(kb*h)/(sigma[0]*kb)*f0)
        ac = top.disk@v-bot.ring@v0
        a = S.conj().T@v
    else:
        source = top.disk-top.ring
        a = (U.conj().T@source)/(k*y)
        ac = source@(U@a)
    def transfer(depth):
        w = a.copy()
        for rho,L in zip(coeff,dz):
            u = min(depth,L)
            w *= (np.exp(-k*u)+rho*np.exp(-k*(2*L-u)))/(1.+rho*np.exp(-2*k*L))
            depth -= u
            if depth<=1.e-8:
                break
        return (U@w)*1000.
    delta = transfer(D-h)-transfer(D-h+70.)
    nfl = transfer(D-h+156.5)
    target,area = _target_projection(x,T,ids,phase,q)
    assert np.isclose(area,d['pitch']**2*np.sqrt(.75)) and abs(ac.imag)<1.e-6
    return {'load':float(ac.real*1000.), 'gain':float((target@delta).real),
            'phase':float((target@delta).imag), 'rms':float(np.sqrt((delta.conj()@M@delta).real/area)),
            'nfl':float((target@nfl).real), 'nodes':len(k)}

def summed(K,q,radius=830.,n=17):
    """Recreate unit-current transfer with the study's radial additive approximation."""
    p = K.design['pitch']
    D = K.D
    width = int(np.ceil(radius/(p*np.sqrt(.75))))+1
    j,i = np.mgrid[-width:width+1,-width:width+1]
    x,y = (i+.5*(j%2))*p,j*p*np.sqrt(.75)
    good = np.hypot(x,y)<=radius
    cells = np.column_stack([x[good],y[good]])
    phase = np.exp(1j*(cells@q))
    t = (np.arange(n)+.5)/n-.5
    a,b = np.meshgrid(t,t)
    probes = p*np.column_stack([(a+.5*b).ravel(),(np.sqrt(.75)*b).ravel()])
    target = np.exp(-1j*(probes@q))
    shells = p*np.sqrt(np.rint((cells**2).sum(axis=1)/p**2))
    ac = K.mutual(shells)@phase
    db,dn = [],[]
    for block in np.array_split(probes,int(np.ceil(len(probes)/24))):
        r = np.linalg.norm(block[:,None,:]-cells[None,:,:],axis=2)
        db.extend((K.potential(r,D)-K.potential(r,D+70.))@phase)
        dn.extend(K.potential(r,D+156.5)@phase)
    return {'load':float(ac.real), 'gain':float((target@db).real/len(target)),
            'phase':float((target@db).imag/len(target)), 'rms':float(np.linalg.norm(db)/n),
            'nfl':float((target@dn).real/len(target)), 'sites':len(cells)}

def run():
    here = Path(__file__).resolve().parent
    spec = json.loads((here.parent/'spec.json').read_text())
    # Same nominal frequencies and angles as search.py. Repeat shortlisted
    # candidate away from nominal spacing. Recompute endpoint gratings on a
    # denser mesh to expose discretization sensitivity of the cross-check.
    ordered = sorted(spec['designs'],key=lambda d: d['id']!='S28')
    with (here/'bloch.csv').open('w',newline='') as f:
        writer = None
        for d in ordered:
            for D in ([spec['gap']]+[g for g in spec['gaps'] if g!=spec['gap']] if d['id']=='S28' else [spec['gap']]):
                K = Kernel(d,D)
                for period in (96,144,224,352):
                    for angle in (0,15,30):
                        vector = 2*np.pi/period*np.array([np.cos(np.deg2rad(angle)),np.sin(np.deg2rad(angle))])
                        a = summed(K,vector)
                        for refine in ((1.,1.25) if (period,angle) in ((96,0),(352,30)) else (1.,)):
                            b = three_d(d,D,vector,refine=refine)
                            row = dict(id=d['id'],D=D,period_um=period,wave_angle_deg=angle,
                                       sum_sites=a['sites'],bloch_nodes=b['nodes'])
                            for key in ('load','gain','rms','nfl','phase'):
                                row['sum_'+key] = a[key]
                                row['bloch_'+key] = b[key]
                            if writer is None:
                                writer=csv.DictWriter(f,fieldnames=list(row),lineterminator='\n')
                                writer.writeheader()
                            writer.writerow({k:('%.9g'%v if isinstance(v,float) else v) for k,v in row.items()})
                            f.flush()
                            print(d['id'],D,period,angle,b['nodes'],b['gain'],flush=True)

if __name__=='__main__':
    run()
