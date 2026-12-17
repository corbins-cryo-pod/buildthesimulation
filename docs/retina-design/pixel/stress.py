"""Optical shading, geometry and circuit uncertainty on the two leading designs."""
import os
for var in ('OPENBLAS_NUM_THREADS','MKL_NUM_THREADS','OMP_NUM_THREADS'):
    os.environ[var]='1'

from argparse import ArgumentParser
import csv
import math
import numpy as np
from scipy.special import j1

from . import Pixel
from .grating import bench, SPEC
from .verify import incident_fraction
from conductor import Kernel
import search


def pupil(pixel, k, tilt=0., azimuth=0., order=32):
    """Projected vertical cylinder shadows, integrated over the collecting annulus.

    A positive ray direction points from the pillar axis toward the shadow.
    Reference plane irradiance is held constant. Angles are inside the medium.
    """
    p=pixel
    radius=p.r
    a,b=radius+p.guard,p.inner-p.guard
    slope=math.tan(math.radians(tilt))
    shift=slope*p.design['h']
    if shift+radius+b >= p.design['pitch']:
        raise ValueError('Neighbor shadow projection would require another term')
    freq=np.linalg.norm(k,axis=1)
    full=2.*(b*j1(freq*b)-a*j1(freq*a))/(freq*(b*b-a*a))
    if shift<=p.guard:
        return 1.,full.astype(complex)
    phi=math.radians(azimuth)
    axes=np.array([[math.cos(phi),-math.sin(phi)],[math.sin(phi),math.cos(phi)]])
    kx,ky=(k@axes).T
    q,w=np.polynomial.legendre.leggauss(order)
    # y = r sin(t) removes a square-root endpoint at y = r.
    knots=[0.,np.pi/2.]
    for boundary in (a,b):
        c=(boundary**2-radius**2-shift**2)/(2*shift*radius)
        if 0.<c<1.:
            knots.append(math.acos(c))
    knots.sort()
    area=0.
    masked=np.zeros(len(k),complex)
    for start,stop in zip(knots[:-1],knots[1:]):
        theta=start+(stop-start)*.5*(q+1.)
        y=radius*np.sin(theta)
        left=np.sqrt(a*a-y*y)
        right=np.minimum(np.sqrt(b*b-y*y),shift+radius*np.cos(theta))
        width=np.maximum(right-left,0.)
        center=.5*(left+right)
        # Includes the symmetric negative y half of the shadow.
        da=(stop-start)*w*radius*np.cos(theta)*width/p.area
        area+=sum(da)
        masked+=(np.exp(1j*np.outer(kx,center))*np.cos(np.outer(ky,y))
                 *np.sinc(np.outer(kx,width)/(2*np.pi)))@da
    free=1.-area
    if abs(free-incident_fraction(p,p.design['h'],tilt))>1e-8:
        raise ArithmeticError('Aperture area check failed')
    return free, full-masked


def cone(pixel,k,half_angle):
    """Average over uniformly weighted area of a circular slope pupil."""
    # Split at each shadow threshold in radial slope.
    h=pixel.design['h']
    if h==0:
        return pupil(pixel,k)
    radius=math.tan(math.radians(half_angle))
    q,w=np.polynomial.legendre.leggauss(8)
    cuts=[0.,1.]
    for b in (pixel.r+pixel.guard,pixel.inner-pixel.guard):
        for length in (b-pixel.r,math.sqrt(b*b-pixel.r**2)):
            x=(length/(h*radius))**2
            if 0.<x<1.:
                cuts.append(x)
    cuts.sort()
    total=0.
    z=np.zeros(len(k),complex)
    for lo,hi in zip(cuts[:-1],cuts[1:]):
        nodes=lo+.5*(hi-lo)*(q+1.)
        for x,weight in zip(nodes,.5*(hi-lo)*w):
            tilt=math.degrees(math.atan(radius*math.sqrt(x)))
            for azi in np.arange(16)*22.5:
                area,amp=pupil(pixel,k,tilt,azi)
                z+=weight*amp/16.
                total+=weight*area/16.
    return total,z


def cases(d):
    # Applied individually. Dimensions that move field boundaries remain fixed.
    return {
        'baseline':{},
        'shunt_80pct':dict(shunt=d['shunt']*.8),
        'shunt_120pct':dict(shunt=d['shunt']*1.2),
        'aperture_guard_0.75_um':dict(guard=.75),
        'aperture_guard_1.25_um':dict(guard=1.25),
        'SIROF_4.5_mF_cm2':dict(c_mF_cm2=4.5),
        'SIROF_6.5_mF_cm2':dict(c_mF_cm2=6.5),
        'responsivity_0.48_A_W':dict(responsivity=.48),
        'responsivity_0.54_A_W':dict(responsivity=.54),
        'ray_5deg':dict(tilt=5.),
        'ray_10deg':dict(tilt=10.),
        'ray_14deg':dict(tilt=14.),
        'cone_7deg':dict(pupil_angle=7.),
    }


def probe(d):
    waves={}
    for D in search.TRAIN:
        kernel=Kernel(d,D)
        k,_,_,score,_=bench(kernel)
        phase=np.exp(1j*2*np.pi*np.arange(40)/40)
        blur=np.exp(-.5*(np.linalg.norm(k,axis=1)*search.OPTICAL_SIGMA)**2)
        for name,cfg in cases(d).items():
            tilt=cfg.pop('tilt',0.)
            angle=cfg.pop('pupil_angle',0.)
            p=Pixel(d,kernel.access,**cfg)
            if name not in waves:
                clear,amp=cone(p,k,angle) if angle else pupil(p,k,tilt)
                e=clear+np.real((amp*blur)[:,None]*phase[None,:])
                if e.min() < -1e-8 or e.max()>2.+1e-8:
                    raise AssertionError('Aperture intensity outside bounds')
                waves[name]=(np.clip(e,0.,2.),clear)
            e,clear=waves[name]
            lut=p.lut(ne=97,nv=13,emax=2.)
            v=0.
            for _ in range(15):
                s=p.lookup(lut,e,v)
                v=s['next']
            value,gain=score(s['mean'])
            white=p.step(clear*2.)
            unit=100.*white['charge']/min(p.active_area,p.return_area)
            yield dict(id=d['id'],D=D,case=name,clear_fraction=clear,area_um2=p.area,
                       density_mC_cm2=unit,retained_fraction=white['next']/white['top'],
                       score=value,gain_mV=gain)


def main():
    ap=ArgumentParser()
    ap.add_argument('--out')
    args=ap.parse_args()
    rows=[]
    for d in SPEC['designs']:
        if d['id'] not in ['P30','S28']:
            continue
        records=list(probe(d))
        for name in cases(d):
            rr=[a for a in records if a['case']==name]
            scores=[a['score'] for a in rr]
            result=dict(id=d['id'],case=name,
                        clear_fraction=rr[0]['clear_fraction'],
                        area_um2=rr[0]['area_um2'],
                        density_mC_cm2=max(a['density_mC_cm2'] for a in rr),
                        retention=max(a['retained_fraction'] for a in rr),
                        mean=np.mean(scores),worst=min(scores),
                        robust=.5*(np.mean(scores)+min(scores)))
            result.update({f"D{a['D']}":a['score'] for a in rr})
            result['screen']=bool(result['density_mC_cm2']<=search.LIMITS['flash_density']
                                  and result['retention']<=search.LIMITS['carry'])
            print(d['id'],name,round(result['robust'],7),result['screen'],flush=True)
            rows.append(result)
    if args.out:
        with open(args.out,'w',newline='') as fp:
            w=csv.DictWriter(fp,fieldnames=list(rows[0]),lineterminator='\n')
            w.writeheader()
            for row in rows:
                w.writerow({k:f'{float(v):.10g}' if k not in ('id','case','screen') else v
                            for k,v in row.items()})


if __name__=='__main__':
    main()
