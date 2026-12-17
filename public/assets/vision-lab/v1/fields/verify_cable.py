"""Compare passive responses with independent full eigen-solutions on 25 trees.
When called by verify.cjs with --volume, check fields by finite volumes.

OPENBLAS_NUM_THREADS=1 python verify_cable.py ../app/data
"""
import argparse,subprocess,json,tempfile,sys
from pathlib import Path
import numpy as np
from reduce import prepare,fixture

def diagonalize(t):
    c=np.array(t['C']);m=1/np.sqrt(c)
    parent=np.array(t['parent']);g=np.array(t['axis'])
    L=np.zeros((len(c),len(c)))
    # Assemble the full Laplacian independently of the condensation solve.
    for i in range(1,len(c)):
        p=parent[i];u=g[i]
        L[i,i]+=u;L[p,p]+=u;L[i,p]-=u;L[p,i]-=u
    M=L+np.diag(t['leak'])
    q,U=np.linalg.eigh(m[:,None]*M*m[None,:])
    assert q.min()>0
    H=np.array(t['w'])*m@U
    return q,U,L,H,m

def exact(modes,phi,times,pulse):
    q,U,L,H,m=modes
    dc=-(U.T@((L@phi)*m))*H/q
    traces=np.zeros(len(times))
    for j,t in enumerate(times):
        for t0,t1,amplitude,decay in pulse:
            if t<=t0:continue
            d=min(t1,t)-t0
            # Integrate q*exp(-q(t-u)) against the applied waveform analytically.
            b=1/decay
            y=np.divide(q*(np.exp(-d*b)-np.exp(-d*q)),q-b,
                        out=d*q*np.exp(-d*q),where=abs(q-b)>1.e-9)
            traces[j]+=amplitude*(dc@(y*np.exp(-q*max(t-t1,0))))
    return dc.sum(),traces

def validate(tree,results):
    solutions={k:diagonalize(v) for k,v in tree.items()}
    rows=[]
    for r in results:
        o=r['options'];w=o['width'];c=r['circuit'];times=r['times']
        if o['mode']=='prima':
            stop,tau,fast=c['stop'],c['tau'],c['fast'];h=np.exp(-stop/tau)
            y=1-np.exp(-stop/tau)+(fast/tau)*h*(1-np.exp(-(w-stop)/fast))
            pulse=[(0,stop,1,tau),(stop,w,h,fast),(w,np.inf,-y,tau)]
        else:pulse=[(0,w,1,np.inf),(w,2*w,-1,np.inf)]
        errors=[];response=[];dcerr=[];worst=0;location=None
        for i,trial in r['items'].items():
            dc,v=exact(solutions[i],trial['voltage'],times,pulse)
            err=trial['estimated']-v
            if max(abs(err))>worst:worst=float(max(abs(err)));location=(int(i),times[np.argmax(abs(err))])
            errors.extend(err);response.extend(v);dcerr.append(abs(dc-trial['dc']))
        e=np.array(errors);v=np.array(response)
        rows.append(dict(mode=o['mode'],pattern=o['pattern'],gap=o['gap'],x=o['x'],y=o['y'],
            trees=len(tree),samples=len(e),peak_mV=float(np.max(abs(v))),
            rms_mV=float(np.sqrt(np.mean(e**2))),relative_rms=float(np.linalg.norm(e)/np.linalg.norm(v)),
            p95_mV=float(np.percentile(abs(e),95)),max_mV=worst,worst_cell_time=location,
            max_dc_error_mV=float(max(dcerr))))
        print(rows[-1],flush=True)
        assert np.all(np.isfinite(v)) and np.all(np.isfinite(e))
        assert rows[-1]['relative_rms']<.02 and worst<.5
        assert len(solutions)==len(r['items'])==25
    return rows

def volume(case,fine):
    """Independent axisymmetric finite-volume solve with a distant zero wall."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.linalg import spsolve
    from scipy.stats import ncx2
    from scipy.interpolate import RegularGridInterpolator
    sign=case['sign']
    g=case['g'];layers=case['layers'][::sign];z=case['z']
    eps=g['blur'];a=g['r'];b=g['inner'];c=g['outer']
    far=1000000.
    def append(xs,end,step):
        n=max(1,int(np.ceil((end-xs[-1])/step)))
        xs.extend(np.linspace(xs[-1],end,n+1)[1:])
    def stretch(xs,step):
        while xs[-1]<far:
            xs.append(min(xs[-1]+step,far))
            step*=1+.12/fine
    radial=[0.]
    width=.85*eps/fine
    append(radial,max(a,c)+8*eps,width)
    stretch(radial,width)
    normal=[0.];index=[]
    for i,layer in enumerate(layers):
        start=len(normal)-1
        if i==len(layers)-1:stretch(normal,2/fine)
        else:
            end=sign*(layer['z1' if sign>0 else 'z0']-z)
            if i==0:append(normal,end,min(5.,1.05*eps)/fine)
            else:append(normal,end,2/fine)
        index.extend([i]*(len(normal)-start-1))
    # Cell-centred potentials. Faces coincide with each conductivity jump.
    sigma=np.array([l['sigma'] for l in layers])[index]
    r,d=np.array(radial),np.array(normal)
    dr,dd=np.diff(r),np.diff(d)
    rc,dc=r[:-1]+.5*dr,d[:-1]+.5*dd
    area=np.pi*np.diff(r**2)
    # Gaussian convolution of an ideal disk at a given radius is a noncentral
    # chi-square CDF. Integrate that profile over each patch of the top face.
    u,w=np.polynomial.legendre.leggauss(10)
    rho=rc[:,None]+dr[:,None]*.5*u
    def current(radius):
        q=np.clip((rho-radius)/eps,-10,10)
        den=np.zeros_like(rho)
        den[q<=-10]=1
        mid=np.abs(q)<10
        den[mid]=ncx2.cdf((radius/eps)**2,2,(rho[mid]/eps)**2)
        return ((rho*den)@w)*dr
    injection=current(a)/a**2
    if c:injection-=(current(c)-current(b))/(c**2-b**2)
    assert abs(injection.sum()-(0 if c else 1))<1e-7
    # Face conductances in µS. Surface drive is normalized to 1 µA.
    horiz=2*np.pi*(dd*sigma)[:,None]*(r[1:-1]/np.diff(rc))
    h=.5*dd/sigma
    vert=area[None,:]/(h[1:]+h[:-1])[:,None]
    N=len(rc)*len(dc)
    p=np.arange(N).reshape(len(dc),len(rc))
    diag=np.zeros_like(p,dtype=float)
    diag[:,1:]+=horiz;diag[:,:-1]+=horiz
    diag[1:]+=vert;diag[:-1]+=vert
    diag[:,-1]+=2*np.pi*far*dd*sigma/(dr[-1]/2)
    diag[-1]+=area/h[-1]
    i=np.r_[p[:,:-1].ravel(),p[:-1].ravel()];j=np.r_[p[:,1:].ravel(),p[1:].ravel()]
    k=np.r_[horiz.ravel(),vert.ravel()]
    L=coo_matrix((np.r_[diag.ravel(),-k,-k],(np.r_[p.ravel(),i,j],np.r_[p.ravel(),j,i])),shape=(N,N)).tocsc()
    rhs=np.zeros(N);rhs[:len(rc)]=injection
    phi=spsolve(L,rhs).reshape(p.shape)
    source=case['current']
    probes=np.array(case['points'])
    query=probes[:,[1,0]]
    fields=[phi,-np.gradient(phi,rc,axis=1)]
    ez=np.zeros_like(phi)
    for i in range(len(layers)):
        ids=np.nonzero(np.array(index)==i)[0]
        ez[ids]=-sign*np.gradient(phi[ids],dc[ids],axis=0)
    fields.append(ez)
    data=np.column_stack([RegularGridInterpolator((dc,rc),v)(query) for v in fields])
    data*=source*np.array([1e3,1e6,1e6])
    expected=probes[:,2:]
    err=data-expected
    return dict(cells=N,probes=len(expected),potentialRmsRatio=float(np.linalg.norm(err[:,0])/np.linalg.norm(expected[:,0])),
                fieldRmsRatio=float(np.linalg.norm(err[:,1:])/np.linalg.norm(expected[:,1:])),
                maxMv=float(np.abs(err[:,0]).max()),maxVm=float(np.linalg.norm(err[:,1:],axis=1).max()))

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('data',type=Path,nargs='?')
    p.add_argument('--volume',action='store_true',help='Read unit-test geometries and probes from standard input')
    p.add_argument('--json',type=Path);p.add_argument('--fixture',type=Path)
    a=p.parse_args()
    if a.volume:
        cases=json.load(sys.stdin)
        results={mode:[volume(case,fine) for fine in (1,2)] for mode,case in cases.items()}
        print(json.dumps(results))
        sys.exit(0)
    if not a.data:p.error('Provide a data directory to check full passive cables')
    with tempfile.TemporaryDirectory()as tmp:
        source=a.fixture or Path(tmp)/'trees.json'
        out=Path(tmp)/'potentials.json'
        if not a.fixture:fixture(prepare(a.data),source)
        subprocess.run(['node',str(Path(__file__).with_name('reference.cjs')),str(a.data),str(source),str(out)],check=True)
        report=validate(json.loads(source.read_text()),json.loads(out.read_text()))
    if a.json:a.json.write_text(json.dumps(report,indent=2)+'\n')
