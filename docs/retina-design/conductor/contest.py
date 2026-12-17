"""Optional grating re-evaluation including all insulating pillars.

All computations here concern modulated periodic stimulation. The web video
uses independent circuit lookups and unit-current lead fields.
"""
import csv
from pathlib import Path
from argparse import ArgumentParser
import numpy as np
from scipy.linalg import solve
from scipy.sparse import csr_matrix
from . import BASE
from .periodic import _modes,periodic
from .bloch import _polygon,_eigen,_target_projection
from pixel.grating import cycle
from pixel import Pixel
from search import PERIODS,ANGLES,OPTICAL_SIGMA,aperture,SPEC

HERE = Path(__file__).resolve().parent
PITCH_CASES = ('S28','P30')
GAPS = np.array(SPEC['gaps'])
SHAPE = (len(PERIODS),len(ANGLES))

def lead(d,q,refine):
    """Full 3D Bloch solver, many clearances on a common horizontal basis.

    Project the annular solution onto the full cross-section to solve the
    seam in modal coordinates. The propagation to the three upper probes
    then consists of diagonal transfers only. Orthogonality in the mass
    metric provides the integrated square of the vertical voltage drop.
    """
    h = d['h']
    if not h:
        raise ValueError('The matched finalist test uses pillar designs')
    x,T,tag,cut,ids,phase,_ = _polygon(d,q,refine)
    up = _eigen(x,T,tag,ids,phase)
    m = tag!=0
    down = _eigen(x[cut:],T[m]-cut,tag[m],ids[cut:]-cut,phase[cut:])
    k,b = up.k,down.k
    P = down.U.conj().T@(csr_matrix(down.M)@up.U[cut:])
    f1 = up.U.conj().T@up.disk
    f0 = down.U.conj().T@(-down.ring)
    tr = np.exp(-b*h)
    sech = 2.*tr/(1.+tr*tr)
    Yb = BASE[0]*b*np.tanh(b*h)
    load = f1+P.conj().T@(sech*f0)
    A0 = P.conj().T@(Yb[:,None]*P)
    target,area = _target_projection(x,T,ids,phase,q)
    proj = target@up.U
    y = np.full_like(k,BASE[-1])
    j = np.ones_like(k)
    for L,s in reversed(list(zip([59.1,35.2,56.7,11.1],BASE[1:]))):
        rho = (s-y)/(s+y)
        # Carry the D to D+70 transfer through INL + 10.9 µm of IPL.
        if L in (59.1,35.2):
            u = L if L==59.1 else 10.9
            j *= (np.exp(-k*u)+rho*np.exp(-k*(2*L-u)))/(1.+rho*np.exp(-2*k*L))
        gamma = rho*np.exp(-2*k*L)
        y = s*(1.-gamma)/(1.+gamma)
    rho = (BASE[0]-y)/(BASE[0]+y)
    out = []
    for D in GAPS:
        exp = np.exp(-k*(D-h))
        gamma = rho*exp**2
        A = A0.copy()
        A[np.diag_indices_from(A)] += k*BASE[0]*(1.-gamma)/(1.+gamma)
        ah = solve(A,load,assume_a='pos')
        b0 = sech*(P@ah)+np.tanh(b*h)/(BASE[0]*b)*f0
        ac = f1.conj()@ah+f0.conj()@b0
        delta = ah*exp*(1.+rho)/(1.+gamma)*(1.-j)*1000.
        out.append([ac.real*1000., (proj@delta).real, np.linalg.norm(delta)/np.sqrt(area)])
    return np.asarray(out),len(k)

def modal_cases(d,refine,phases,harmonics):
    n = phases//2
    low = _modes(d,1.4)
    storage = np.zeros((len(GAPS),*SHAPE,n+1,3))
    for i,D in enumerate(GAPS):
        dc = periodic(d,D,BASE,modes=low)
        storage[i,:,:,0,:] = [dc['access_kohm'],0.,dc['rms_mV']]
    cache = {}
    lattice = d['pitch']*np.array([[1.,0.],[.5,np.sqrt(.75)]])
    for h in range(1,n+1):
        for j,period in enumerate(PERIODS):
            for k,theta in enumerate(ANGLES):
                q = np.array([np.cos(theta),np.sin(theta)])*2.*np.pi*h/period
                uv = lattice@q/(2.*np.pi)
                # Outside the retained readout harmonics only electrical load
                # matters. Equal sampled phase at every site means DC load.
                if np.max(abs(uv-np.rint(uv))) < 1.e-9:
                    assert h>harmonics
                    storage[:,j,k,h] = storage[:,j,k,0]
                    continue
                key = (round(h/period,10),k)
                if key not in cache:
                    result,nodes=lead(d,q,refine)
                    cache[key]=result
                storage[:,j,k,h] = cache[key]
        print(d['id'],refine,h,len(cache),flush=True)
    return storage.reshape(len(GAPS),-1,n+1,3),nodes

def evaluate(d,transfers,phases,harmonics):
    if harmonics>=phases//2:
        raise ValueError('Exclude the Nyquist bin from the metric')
    amp = aperture(d,PERIODS)*np.exp(-.5*(2*np.pi*OPTICAL_SIGMA/PERIODS)**2)
    light = 1.+np.repeat(amp,len(ANGLES))[:,None]*np.cos(2*np.pi*np.arange(phases)/phases)
    impedance,gain,rms = transfers.transpose(2,0,1)
    p = Pixel(d,impedance[0,0])
    mean,n,residual = cycle(p,impedance,light)
    coef=np.fft.rfft(mean,axis=1)/phases
    target=2.*gain[:,1]*coef[:,1].real
    power=(rms*abs(coef))**2
    var=power[:,0]+2.*power[:,1:harmonics+1].sum(axis=1)
    score=np.maximum(target,0.)**2/(2.*(var+1.))
    return dict(score=float(score.mean()),gain_mV=float(target.mean()),frames=int(n),residual_mV=float(residual),
                load_DC_kohm=float(impedance[0,0]),ripple_DC_mV_uA=float(rms[0,0]))

def run():
    ap=ArgumentParser()
    ap.add_argument('--refine',type=float,default=1.)
    ap.add_argument('--phases',type=int,default=40)
    ap.add_argument('--harmonics',type=int,default=9)
    ap.add_argument('--prefix',default='contest')
    args=ap.parse_args()
    if args.phases%2:
        raise ValueError('Even phase count required')
    with (HERE/(args.prefix+'.csv')).open('w',newline='') as f:
        writer = None
        for name in PITCH_CASES:
            d=next(item for item in SPEC['designs'] if item['id']==name)
            fields,nodes=modal_cases(d,args.refine,args.phases,args.harmonics)
            levels=[(args.phases,args.harmonics)]
            if args.phases==40 and args.harmonics==9:
                levels=[(12,5),(20,9),(40,9)]
            for nphase,nh in levels:
                metrics=[evaluate(d,v[:,:nphase//2+1],nphase,nh) for v in fields]
                train=np.array([row['score'] for row in metrics[:3]])
                robust=.5*(train.mean()+train.min())
                for D,metric in zip(GAPS,metrics):
                    row=dict(id=name,D=D,nodes=nodes,phases=nphase,harmonics=nh,
                             robust_D37to57=robust,**metric)
                    if writer is None:
                        writer=csv.DictWriter(f,fieldnames=list(row),lineterminator='\n')
                        writer.writeheader()
                    writer.writerow({k:('%.9g'%v if isinstance(v,float) else v) for k,v in row.items()})
                    print(row,flush=True)
                    f.flush()

if __name__=='__main__':
    run()
