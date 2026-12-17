"""Distributed interface sensitivity, using one isolated nonlinear photovoltaic pixel.

Each boundary node has a separate blocking capacitor and shares an equipotential
metal with all nodes of its pole. The electrolyte potential varies along a pole.
The test isolates current-density redistribution from changes in fabrication,
drive, circuit parameters or mesh between the two electrode assumptions.
"""
import csv
import json
from pathlib import Path
import numpy as np
from scipy.integrate import solve_ivp
from scipy.linalg import solve
from . import BASE
from .reference import elements
from pixel import Pixel

HERE=Path(__file__).resolve().parent
SPEC=json.loads((HERE.parent/'spec.json').read_text())

def projected(d,D,refine=.75):
    A,z,weights,r = elements(d,D,BASE,None,factor=refine,ports=True)
    assert np.max(abs(A-A.T))<1.e-8
    H = solve(A,np.eye(len(A)),assume_a='pos')
    L = np.stack([weights>0.,weights<0.],axis=1).astype(float)
    s = np.array([1.,-1.])
    assert np.allclose(L.T@weights,s)
    P = solve(L.T@H@L,np.eye(2),assume_a='pos')
    w = H@L@P@s
    Q = H-H@L@P@L.T@H
    assert np.allclose(L.T@w,s) and np.allclose(Q@L,0.)
    ru = float(weights@A@weights)
    re = float(s@P@s)
    assert 0.<re<=ru
    return A,z[0]-z[1],weights,r,L,s,w,Q,ru,re

def run_case(d,D,refine=.75):
    A,probe,u,r,L,s,w,Q,ru,re = projected(d,D,refine)
    p = Pixel(d,re)
    ref = Pixel(d,ru)
    area = abs(u)*(L@np.array([p.active_area,p.return_area]))
    capacitance = abs(u)*(L@np.array([p.Ca,p.Cr]))
    rate = 1000./capacitance
    active = u>0.
    level=SPEC['peak']
    def state(x,irradiance):
        I = float(p.current(irradiance,w@x))
        return I,w*I-Q@x
    def f(t,x,irradiance):
        return rate*state(x,irradiance)[1]
    def jac(t,x,irradiance):
        I = float(p.current(irradiance,w@x))
        U = w@x+I*re
        d = (1./(re*(p.G+p.Is*np.exp(U/p.a)/p.a))-1.)/re
        return rate[:,None]*(d*np.outer(w,w)-Q)
    def advance(x,ms,irradiance):
        result=solve_ivp(f,(0.,ms),x,args=(irradiance,),jac=jac,method='Radau',
                         atol=2.e-9,rtol=1.e-8,dense_output=True)
        if not result.success:
            raise ArithmeticError(result.message)
        return result
    pulse=advance(np.zeros_like(u),p.flash,level)
    X=pulse.y[:,-1]
    Y=advance(X,p.period-p.flash,0.).y[:,-1]
    charge=capacitance*X*.001
    recovery=capacitance*Y*.001
    q=float(charge[active].sum())
    assert abs(charge.sum())<2.e-8 and abs(recovery.sum())<2.e-8
    res = 0.
    for t in [0.,.01,.1,1.,4.,p.flash]:
        x=pulse.sol(t)
        I,i=state(x,level)
        metal=A@i+x
        assert np.allclose(L.T@i,s*I,atol=1.e-8)
        for mask in (active,~active):
            res=max(res,float(np.ptp(metal[mask])))
    assert res<1.e-6
    b=ref.step(level)
    def moment(i):
        return np.sum(i[active]*(r[active]/d['r'])**2)/np.sum(i[active])
    return dict(id=d['id'],D=D,mesh=refine,nodes=len(w),uniform_R=ru,initial_R=re,
                uniform_peak=float(b['peak']),onset_peak=state(np.zeros_like(w),level)[0],
                uniform_charge=float(b['charge']),integrated_charge=q,
                uniform_mean_drop=float(b['mean'])*(probe@u),distributed_mean_drop=probe@charge/p.flash,
                uniform_onset_drop=float(b['peak'])*(probe@u),distributed_onset_drop=probe@state(np.zeros_like(u),level)[1],
                uniform_r2=moment(u),initial_r2=moment(w),integrated_r2=moment(charge),
                mean_active_density=100*q/p.active_area,max_nodal_density=100*np.max(abs(charge)/area),
                recovery_fraction=recovery[active].sum()/q,metal_residual_mV=res)

def run():
    writer=None
    with (HERE/'charging.csv').open('w',newline='') as f:
        for d in SPEC['designs']:
            multi=d['id'] in ('S28','P30')
            for D in (SPEC['gaps'] if multi else [SPEC['gap']]):
                for refine in ((.65,.9) if multi else (.65,)):
                    row=run_case(d,D,refine)
                    if writer is None:
                        writer=csv.DictWriter(f,fieldnames=list(row),lineterminator='\n')
                        writer.writeheader()
                    writer.writerow({k:('%.9g'%v if isinstance(v,float) else v) for k,v in row.items()})
                    f.flush()
                    print(d['id'],D,refine,row['distributed_mean_drop'],flush=True)

if __name__=='__main__':
    run()
