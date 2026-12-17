"""Optional full finite-array mutual impedance test on one moving scene."""
import os
for var in ('OPENBLAS_NUM_THREADS','MKL_NUM_THREADS','OMP_NUM_THREADS'):
    os.environ[var]='1'

from argparse import ArgumentParser
from pathlib import Path
import csv
import json
import subprocess
import time
import numpy as np
from scipy.fft import irfft2, rfft2, next_fast_len
from scipy.integrate import solve_ivp

from . import Pixel
from conductor import Kernel
from search import lattice

HERE=Path(__file__).resolve().parent
SPEC=json.loads((HERE.parent/'spec.json').read_text())


class PairMap:
    """Exact non-circular summation of the projected off-diagonal pair terms."""
    def __init__(self,kernel,xy):
        p=kernel.design['pitch']
        self.kernel=kernel
        self.xy=xy
        # Primitive hexagonal lattice coordinates. No interpolation off-grid.
        j=np.rint(xy[:,1]/(p*np.sqrt(.75))).astype(int)
        i=np.rint(xy[:,0]/p-j*.5).astype(int)
        i-=i.min()
        j-=j.min()
        w,h=i.max()+1,j.max()+1
        self.shape=(next_fast_len(2*h-1,real=True),next_fast_len(2*w-1,real=True))
        self.src=np.zeros(self.shape)
        self.indices=j,i
        t=np.zeros(self.shape)
        b,a=np.mgrid[1-h:h,1-w:w]
        r=p*np.sqrt(a*a+a*b+b*b)
        pair=kernel.mutual(r)
        pair[r==0]=0.
        t[b,a]=pair
        self.kernel_fft=rfft2(t)
        # A sufficient condition for the damped circuit iteration.
        self.src[self.indices]=1.
        self.abs_bound=float(np.max(irfft2(rfft2(abs(t))*rfft2(self.src),s=self.shape)[self.indices])/kernel.access)

    def apply(self,amps):
        self.src[self.indices]=amps
        return irfft2(rfft2(self.src)*self.kernel_fft,s=self.shape)[self.indices]

    def check(self):
        v=np.random.default_rng(20261217).normal(size=len(self.xy))
        y=self.apply(v)
        picks=[0,len(self.xy)//5,len(self.xy)//2,-1]
        delta=[]
        for i in picks:
            r=np.linalg.norm(self.xy-self.xy[i],axis=1)
            c=self.kernel.mutual(r)
            c[i]=0.
            delta.append(abs(y[i]-c@v))
        return float(max(delta))


def dense_current(p,solution,intervals):
    """Differentiate SciPy's DOP853 dense polynomial inside each smooth phase."""
    ts=np.linspace(0.,solution.t[-1],intervals+1)
    index=np.minimum(np.searchsorted(solution.t[1:],ts),len(solution.t)-2)
    values=np.empty((len(ts),solution.y.shape[0]))
    for sel in np.unique(index):
        interp=solution.sol.interpolants[sel]
        slot=index==sel
        x=(ts[slot,None]-interp.t_old)/interp.h
        y=0.
        derivative=0.
        for k,f in enumerate(interp.F[::-1]):
            y=y+f
            if k%2==0:
                derivative=derivative*x+y
                y=y*x
            else:
                derivative=derivative*(1.-x)-y
                y=y*(1.-x)
        values[slot]=derivative*(p.C*.001/interp.h)
    return values


def cycle(p,M,drive,rtol=1e-7,*,waves=None):
    """Solve with signed current from all illuminated and unilluminated sites."""
    residual=0.
    def slope(t,v,j):
        nonlocal residual
        currents=p._i(v,j)
        # Hold remote interfacial voltages fixed during each scalar diode solve.
        for _ in range(40):
            phi=M.apply(currents)
            future=p._i(v+phi,j)
            err=np.max(abs(future-currents))
            if err<1e-9:
                residual=max(residual,float(err))
                return (1000./p.C)*future
            currents=future
        raise ArithmeticError('Coupled current iteration failed')
    def phase(v,j,dt,count,begin):
        out=solve_ivp(slope,(0.,dt),v,args=(j,),method='DOP853',atol=1e-7,rtol=rtol,dense_output=waves is not None)
        if not out.success:
            raise ArithmeticError(out.message)
        if waves is not None:
            waves[frame,begin:begin+count+1]=dense_current(p,out,count)
        return out.y[:,-1]
    v=np.zeros(drive.shape[1])
    output=[]
    tic=time.monotonic()
    for frame,e in enumerate(drive):
        top=phase(v,p.photo(e),p.flash,20,0)
        output.append((.001*p.C/p.flash)*(top-v))
        v=phase(top,0.,p.period-p.flash,60,21)
        if frame%10==0:
            print(p.design['id'],frame,round(time.monotonic()-tic,2),'s',flush=True)
    return np.stack(output),residual


def match_levels(original, binary, cap):
    """One peak per frame. Flag a shortfall if even the capped level is dim."""
    if original.shape != binary.shape or original.ndim != 2 or not original.size:
        raise ValueError('Supply aligned arrays with dimensions frames by sites')
    a=original.sum(axis=1,dtype=float)
    b=binary.sum(axis=1,dtype=float)
    ratio=np.divide(a,b,out=np.ones_like(a),where=b>0)
    return cap*np.minimum(ratio,1.), b<a, cap*a/original.shape[1]


def run(d,name,D,n,wave_dir,binary=False,matched=False):
    k=Kernel(d,D)
    p=Pixel(d,k.access)
    z=lattice(d['pitch'],SPEC['width'])
    a=SPEC['width']/2-SPEC['edge']
    cond=(np.abs(z[:,0])+d['pitch']/2<=a)&(np.abs(z[:,1])+d['pitch']/np.sqrt(3)<=a)
    xy=z[cond]
    M=PairMap(k,xy)
    if M.abs_bound>=1.:
        raise ValueError('Insufficient contraction guarantee')
    err=M.check()
    assert err<1e-7
    print(d['id'],len(xy),'field error',err,'row bound',M.abs_bound,flush=True)
    cmd=['node',str(HERE/'clip.mjs'),d['id'],name,str(D)]
    binary=binary or matched
    encoder='binary' if binary else 'linear'
    def sample(mode):
        buf=subprocess.check_output(cmd+['sample',str(n),mode])
        return np.frombuffer(buf,dtype='<f4').reshape((-1,len(xy)))
    g=sample(encoder)
    peak=np.full(len(g),SPEC['peak'],dtype=float)
    if matched:
        # Set the thresholded peak independently for each frame and design.
        peak,clipped,target=match_levels(sample('linear'),g,SPEC['peak'])
    E=peak[:,None]*g
    levels=','.join(map(str,peak))
    waves=None
    if wave_dir:
        wave_dir.mkdir(parents=True,exist_ok=True)
        np.save(wave_dir/(d['id']+'-xy.npy'),xy)
        np.save(wave_dir/(d['id']+'-irradiance.npy'),E)
        waves=np.empty((len(E),82,len(xy)),dtype='<f4')
    currents,tol=cycle(p,M,E,waves=waves)
    if waves is not None:
        from scipy.integrate import simpson
        approx=simpson(waves[:,:21].astype(float),dx=1./20.,axis=1)
        mean_error=float(np.max(abs(approx-currents)))
        print('Simpson phase-mean error',mean_error,flush=True)
        if mean_error>1e-6:
            raise ArithmeticError('Dense current check failed')
        path=wave_dir/(d['id']+'-motion.npy')
        stage=wave_dir/(d['id']+'-motion-stage.npy')
        np.save(stage,waves)
        stage.replace(path)
        print('Saved',path,flush=True)
    response=subprocess.check_output(cmd+['contrasts',str(n),encoder,levels],input=currents.astype('<f4').tobytes())
    rows=json.loads(response)
    for r in rows:
        if matched:
            t=r['frame']
            r.update(peak_mW_mm2=peak[t], clipped=int(clipped[t]),
                     mean_input_mW_mm2=E[t].mean(),
                     linear_input_mW_mm2=target[t])
        r.update(n=len(xy),coupling_norm=M.abs_bound,kernel_error_mV=err,iter_error_uA=tol)
    print(d['id'],len(rows),*[np.mean([r[x] for r in rows]) for x in
          ('web_score','coupled_score','current_delta_L2','field_delta_L2')],flush=True)
    return rows


def main():
    ap=ArgumentParser()
    ap.add_argument('--ids',nargs='+',default=['P30','S28'])
    ap.add_argument('--clip',default='approach')
    ap.add_argument('--frames',type=int,default=75)
    ap.add_argument('--gap',type=int,default=47)
    ap.add_argument('--out',type=Path)
    ap.add_argument('--waves',type=Path)
    ap.add_argument('--binary', action='store_true',help='Threshold linear luminance at one third before optical blur')
    ap.add_argument('--matched', action='store_true',
                    help='Scale each binary frame to match linear aperture input up to the peak cap')
    args=ap.parse_args()
    if args.frames<1 or set(args.ids)-{d['id'] for d in SPEC['designs']}:
        ap.error('Use a positive frame count and known design IDs')

    rows=[]
    for d in SPEC['designs']:
        if d['id'] in args.ids:
            rows.extend(run(d,args.clip,args.gap,args.frames,args.waves,args.binary,args.matched))
    if args.out:
        with args.out.open('w',newline='') as fp:
            w=csv.DictWriter(fp,fieldnames=list(rows[0]),lineterminator='\n')
            w.writeheader()
            for row in rows:
                w.writerow({k:f'{v:.10g}' if isinstance(v,(float,np.floating)) else v for k,v in row.items()})


if __name__=='__main__':
    main()
