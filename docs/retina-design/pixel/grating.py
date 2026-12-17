"""Optional simultaneous current calculation for periodic grating illumination.

A grating shifted across a large regular lattice gives each site a copy of
one current function at a shifted phase. The mutual pair voltage is then a
convolution in phase. This leaves one small dense circuit per spatial frequency
and orientation. No electrode is welded to a common return in this analysis.
"""
from pathlib import Path
import os
for var in ('OPENBLAS_NUM_THREADS','MKL_NUM_THREADS','OMP_NUM_THREADS'):
    os.environ[var]='1'

from argparse import ArgumentParser
import csv
import json
import math
import numpy as np
from scipy.integrate import solve_ivp
from scipy.linalg import circulant

from . import Pixel
from conductor import Kernel
import search

HERE=Path(__file__).resolve().parent
SPEC=json.loads((HERE.parent/'spec.json').read_text())


def spectrum(kernel,sites,k,phases):
    """Eigenvalues of the phase operator in kΩ over the discrete real harmonics."""
    # Multiples of one shell should use one value from the quadrature.
    pitch = kernel.design['pitch']
    shells = np.sqrt(np.rint((sites**2).sum(axis=1)/(pitch*pitch)))*pitch
    mutual = kernel.mutual(shells)
    harmonic = np.arange(phases//2+1)
    shifted = (k @ sites.T)[:,None,:]*harmonic[None,:,None]
    lam = np.cos(shifted) @ mutual
    if np.any(lam<=0.):
        raise ArithmeticError('Non-passive phase operator')
    return lam


def cycle(p, lam, e, *, atol=2e-6, max_frames=30):
    """Solve the light and dark equations in steady periodic operation."""
    modes, n=e.shape
    old=np.zeros_like(e)
    G=np.stack([circulant(x) for x in np.fft.irfft(1./lam,n=n,axis=1)])
    A=G+np.eye(n)[None,:,:]/p.Rs
    eye=np.arange(n)
    j=p.photo(e)
    def apply(M, x):
        return (M@x[...,None])[...,0]
    def ode(t, y, light):
        v=y.reshape(modes,n)
        rhs=light+apply(G,v)
        u=p._voltage(light+v/p.Re,p.G)
        for _ in range(24):
            d=p.Is*np.exp(u/p.a)
            err=rhs-apply(A,u)-(d-p.Is)
            if np.max(abs(err)) < 1e-10:
                return ((1000./p.C)*apply(G,u-v)).ravel()
            J=A.copy()
            J[:,eye,eye]+=d/p.a
            du=np.linalg.solve(J,err[...,None])[...,0]
            u+=np.minimum(du,3.*p.a)
        raise ArithmeticError('KCL residual')
    def phase(v, duration, light):
        s=solve_ivp(ode,(0.,duration),v.ravel(),args=(light,),method='DOP853',
                    atol=2e-9,rtol=2e-8)
        if not s.success:
            raise ArithmeticError(s.message)
        return s.y[:,-1].reshape(modes,n)
    for count in range(max_frames):
        end=phase(old,p.flash,j)
        new=phase(end,p.period-p.flash,0.)
        residual=np.max(abs(new-old))
        if residual <= atol:
            return (end-old)*(.001*p.C/p.flash), count+1, residual
        old=new
    raise ArithmeticError('Periodic state failed')


def bench(kernel, size=17, radius=830., n=40, harmonics=9):
    """Use the same stimulus amplitudes, spatial samples and score as search.py."""
    d=kernel.design
    gap=kernel.D
    L=search.PERIODS
    t=np.arange(size)/size+.5/size-.5
    y,x=np.meshgrid(t,t)
    test=d['pitch']*np.stack([x.ravel()+.5*y.ravel(),y.ravel()*np.sqrt(.75)],1)
    sites=search.lattice(d['pitch'],radius)
    wave=np.stack([np.cos(search.ANGLES),np.sin(search.ANGLES)],1)
    k=((2.*np.pi/L)[:,None,None]*wave[None,:,:]).reshape(-1,2)
    amp=search.aperture(d,L)*np.exp(-.5*(2*np.pi*search.OPTICAL_SIGMA/L)**2)
    light=np.repeat(amp,len(search.ANGLES))[:,None]*np.cos(2*np.pi*np.arange(n)/n)[None,:]+1.
    lam=spectrum(kernel,sites,k,n)
    b=np.empty((len(test),len(sites)))
    for j in range(0,len(test),32):
        r=np.linalg.norm(test[j:j+32,None,:]-sites[None,:,:],axis=2)
        b[j:j+32]=kernel.potential(r,gap)-kernel.potential(r,gap+70)
    source=np.exp(1j*(sites@k.T))
    target=np.exp(1j*(test@k.T))
    H=np.stack([b@(source**h) for h in range(1,harmonics+1)],axis=2)
    vdc=float(np.var(b.sum(axis=1)))

    def score(centers):
        coef=np.fft.rfft(centers,axis=1)/n
        harmonic=H*coef[None,:,1:harmonics+1]
        gain=2.*np.real(target.conj()*harmonic[:,:,0]).mean(axis=0)
        variance=2.*(abs(harmonic)**2).sum(axis=2).mean(axis=0)+vdc*abs(coef[:,0])**2
        value=np.maximum(gain,0.)**2/(2.*(variance+1.))
        return float(np.mean(value)),float(np.mean(gain))

    return k, lam, light, score, len(sites)


def frame(kernel, size=17, radius=830., n=40, harmonics=9):
    d=kernel.design
    p=Pixel(d,kernel.access)
    gap=kernel.D
    k,lam,light,score,n_sites=bench(kernel,size,radius,n,harmonics)
    coupled,nframes,residual=cycle(p,lam,light)
    self_R=np.full_like(lam,p.Re)
    independent,_,_=cycle(p,self_R,light)
    table=p.lut(ne=97,nv=13,emax=2.)
    v=0.
    for _ in range(15):
        fast=p.lookup(table,light,v)
        v=fast['next']
    diag=p.step(light)
    for _ in range(nframes+5):
        diag=p.step(light,diag['next'])
    direct=max(abs(independent-diag['mean']).ravel())
    if direct>1e-6:
        raise ArithmeticError(f'Diagonal mismatch {direct}')
    base,g0=score(fast['mean'])
    reference,g1=score(independent)
    corrected,g2=score(coupled)
    return dict(id=d['id'],pitch=d['pitch'],r=d['r'],inner=d['inner'],outer=d['outer'],
                shunt=d['shunt'],D=gap,phases=n,sites=n_sites,radius_um=radius,
                lam_min_kohm=lam.min(),lam_max_kohm=lam.max(),
                nframes=nframes,residual_mV=residual,diagonal_error_uA=direct,
                search_score=base,direct_score=reference,coupled_score=corrected,
                search_gain_mV=g0,direct_gain_mV=g1,coupled_gain_mV=g2)


def main():
    ap=ArgumentParser()
    ap.add_argument('--out',type=Path)
    ap.add_argument('--ids',nargs='+')
    ap.add_argument('--gaps',nargs='+',type=int)
    ap.add_argument('--refine',type=float,default=1.)
    ap.add_argument('--phases',type=int,default=40)
    ap.add_argument('--size',type=int,default=17)
    ap.add_argument('--harmonics',type=int,default=9)
    ap.add_argument('--radius',type=float,default=830.)
    args=ap.parse_args()
    rows=[]
    for d in SPEC['designs']:
        if args.ids and d['id'] not in args.ids:
            continue
        for gap in (args.gaps or SPEC['gaps']):
            k=Kernel(d,gap,refine=args.refine)
            row=frame(k,size=args.size,radius=args.radius,n=args.phases,harmonics=args.harmonics)
            print(d['id'],gap,*(round(row[j],8) for j in ('search_score','direct_score','coupled_score')),
                  round(row['residual_mV'],9),flush=True)
            rows.append(row)
    if args.out:
        with args.out.open('w',newline='') as fp:
            w=csv.DictWriter(fp,fieldnames=list(rows[0]),lineterminator='\n')
            w.writeheader()
            for row in rows:
                w.writerow({k:f'{v:.10g}' if isinstance(v,(float,np.floating)) else v for k,v in row.items()})


if __name__=='__main__':
    main()
