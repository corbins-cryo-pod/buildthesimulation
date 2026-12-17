"""Analytic heat spreading comparison for a square source in a homogeneous medium.
This is a limiting calculation, not an ocular temperature or laser safety estimate.
"""
from search import write
from scipy.special import erfc
from scipy.integrate import quad
from numpy.polynomial.legendre import leggauss
import numpy as np
a=.001;period=.04;on=.0098;rho=1000.;cp=3848.;k=.56
alpha=k/(rho*cp)
def primitive(r,t):
    b=np.sqrt(4*alpha*np.maximum(t,1e-30))
    return r*erfc(r/b)+b/np.sqrt(np.pi)*(-np.expm1(-(r/b)**2))
def step(t):
    x,w=leggauss(24)
    r=a/np.cos((x+1)*np.pi/8)
    u=primitive(r,np.asarray(t)[...,None])
    return ((u@w)*np.pi)/(4*np.pi*k)
def assess():
    steady=8*a*np.arcsinh(1)/(4*np.pi*k)
    assert abs(step(1e12)/steady-1)<1e-5
    reference=quad(lambda theta:primitive(a/np.cos(theta),.45),0,np.pi/4)[0]*8/(4*np.pi*k)
    assert abs(step(.45)/reference-1)<1e-10
    n=2500
    t=np.arange(n)*period
    end=np.cumsum(step(t+on)-step(t))
    start=np.cumsum(step(t+period)-step(t+period-on))
    rows=[]
    for level in (1,2,3):
        for fraction in (.25,.50,.75,1.):
            q=1000*level*fraction
            for count in (1,25,75,250,2500):
                rows.append(dict(level_mW_mm2=level,absorbed=fraction,frames=count,seconds=period*count,
                    avg_power_mW=4*level*on/period,mean_steady_K=q*steady*on/period,
                    at_flash_end_K=q*end[count-1],at_frame_end_K=q*start[count-1]))
    write('heat.csv',rows)
    return rows
if __name__=='__main__':
    print(assess()[19])
