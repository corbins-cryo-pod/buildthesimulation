"""Reproduce the conductor checks from docs/retina-design with python -m conductor.verify."""
import csv
import json
from pathlib import Path
import sys
import platform
import numpy as np
import scipy
from . import Kernel,BASE,LITERATURE
from .reference import half_space,layered,elements
from .periodic import _modes,periodic,isolated_sum

HERE = Path(__file__).resolve().parent
SPEC = json.loads((HERE.parent/'spec.json').read_text())
R = np.array([0.,2.,4.,6.,8.,10.,12.,15.,18.,20.,25.,30.,40.,50.,60.,80.,100.,125.,150.,200.,300.,450.])
UNIFORM = (.1,)*5+(1.5,)

def norm(x,y):
    """RMS error divided by RMS reference. Use an array norm to avoid division at zeros."""
    return float(np.linalg.norm(np.asarray(x)-y)/np.linalg.norm(y))

def plane_errors(a,b):
    out = {'vertical_drop':norm(a[0]-a[1],b[0]-b[1]),'NFL':norm(a[2],b[2])}
    return out

def compare(K,Q):
    """Compare primary transfer functions, access resistance, vector field."""
    z = K.D+np.array([0.,70.,156.5])
    a,b = np.array(K.grid(R,z)),np.array(Q.grid(R,z))
    return dict(access=abs(K.access/Q.access-1.),**plane_errors(a[0],b[0]),E=norm(a[1:],b[1:]))

def basic(d):
    z = np.array([.5,1.,2.,4.,8.,12.,20.,30.,47.,75.,105.,155.,210.])
    K = Kernel(d,47,sigma=(.1,)*6)
    v,e = half_space(d,z)
    return dict(id=d['id'],voltage=norm(K.potential(0,z),v),Ez=norm(K.field(0,z)[1],e))

def integral(K):
    z = K.D+np.array([0.,70.,156.5])
    a = np.array(K.grid(R,z))
    b = layered(K.design,K.D,K.sigma,R,z)
    c = layered(K.design,K.D,K.sigma,R,z,scale=2)
    return dict(id=K.design['id'],D=K.D,shaft='removed' if K.h else 'flat',
                **plane_errors(a[0],b[0]),E=norm(a[1:],b[1:]),quadrature=norm(b,c))

def fem(K):
    z = K.D+np.array([0.,70.,156.5])
    a = K.potential(R[None,:],z[:,None])
    r,b,n = elements(K.design,K.D,K.sigma,R,.92)
    return dict(id=K.design['id'],D=K.D,n=n,access=abs(K.access/r-1.),**plane_errors(a,b))

def summarize(K):
    return {'R_kohm':K.access,'dV_mV_uA':K.potential(0,K.D)-K.potential(0,K.D+70.),
            'NFL_mV_uA':K.potential(0,K.D+156.5),
            'axial_INL_Vm_uA':float(K.field(0,K.D)[1])}

def check(K):
    d,D = K.design,K.D
    fine = Kernel(d,D,refine=1.35)
    fc = compare(K,fine)
    del fine
    reduced = compare(Kernel(d,D,refine=.36),K)
    expanded = compare(K,Kernel(d,D,domain=14800.))
    circuit = K.check.copy()
    circuit['power_relative_error'] = abs(circuit['power_uW']*1000/K.access-1.)
    return dict(id=d['id'],D=D,**summarize(K),**circuit,
                mesh=fc,fast_vs_full=reduced,larger_domain=expanded)

def iso_rows(K,modes):
    tested = periodic(K.design,K.D,K.sigma,modes=modes)
    approx = isolated_sum(K)
    scale = summarize(K)['dV_mV_uA']
    return dict(id=K.design['id'],D=K.D,isolated_kohm=K.access,
                sum_kohm=approx['access_kohm'],periodic_kohm=tested['access_kohm'],
                sum_ripple_mV=approx['ripple_mV'],periodic_ripple_mV=tested['ripple_mV'],
                extra_obstruction=tested['access_kohm']/approx['access_kohm']-1.,
                extra_total=tested['access_kohm']/K.access-1.,
                ripple_delta_over_single=(tested['ripple_mV']-approx['ripple_mV'])/scale)

def rows_csv(name,rows):
    with (HERE/name).open('w',newline='') as f:
        w=csv.DictWriter(f,fieldnames=list(rows[0]),lineterminator='\n')
        w.writeheader()
        for row in rows:
            w.writerow({k:('%.9g'%v if isinstance(v,float) else v) for k,v in row.items()})

def run():
    report = {'versions':{'python':platform.python_version(),'numpy':np.__version__,'scipy':scipy.__version__},
              'spec':SPEC,'probe_r_um':R.tolist(),'half_space':[],'spectral':[],'fem':[],
              'cases':[],'periodic_convergence':[]}
    profiles,uniform = [],[]
    for d in SPEC['designs']:
        if not d['h']:
            report['half_space'].append(basic(d))
        modes = _modes(d,1.4)
        for D in SPEC['gaps']:
            print(d['id'],D,flush=True)
            K=Kernel(d,D)
            report['cases'].append(check(K))
            uniform.append(iso_rows(K,modes))
            if not d['h']:
                report['spectral'].append(integral(K))
            if D==SPEC['gap'] or (D==37 and d['id']=='P20') or (D==70 and d['id']=='F100'):
                report['fem'].append(fem(K))
            if D!=SPEC['gap']:
                continue
            coarse = periodic(d,D,BASE)
            fine = uniform[-1]
            report['periodic_convergence'].append(dict(id=d['id'],
                coarse_nodes=coarse['nodes'],fine_nodes=len(modes[0].k),
                R_relative=abs(coarse['access_kohm']/fine['periodic_kohm']-1.),
                ripple_relative=abs(coarse['ripple_mV']/fine['periodic_ripple_mV']-1.)))
            for name,Q in (('primary',K),('alternative',Kernel(d,D,sigma=LITERATURE)),
                           ('uniform retina',Kernel(d,D,sigma=UNIFORM))):
                profiles.append(dict(id=d['id'],D=D,profile=name,**summarize(Q)))
            if d['h']:
                Q=Kernel(d,D,solid=False)
                profiles.append(dict(id=d['id'],D=D,profile='transparent shaft',**summarize(Q)))
                report['spectral'].append(integral(Q))
    def worst(records,fields):
        return {k:max([r[k] for r in records]) for k in fields}
    summary={tag:worst([r[tag] for r in report['cases']],['access','vertical_drop','NFL','E'])
             for tag in ('mesh','fast_vs_full','larger_domain')}
    summary['half_space']=worst(report['half_space'],['voltage','Ez'])
    summary['spectral']=worst(report['spectral'],['vertical_drop','NFL','E','quadrature'])
    summary['fem']=worst(report['fem'],['access','vertical_drop','NFL'])
    summary['periodic']=worst(report['periodic_convergence'],['R_relative','ripple_relative'])
    summary['checks']=worst(report['cases'],['residual_L2','power_relative_error'])
    summary['checks']['net_uA']=max(abs(r['source_net_uA']) for r in report['cases'])
    report['max_relative_errors']=summary
    print(json.dumps(summary,indent=2))
    rows_csv('profiles.csv',profiles)
    rows_csv('periodic.csv',uniform)
    (HERE/'verification.json').write_text(json.dumps(report,indent=2,allow_nan=False)+'\n')
    # Regression thresholds, not biological tolerances.
    for tag in ('mesh','larger_domain','half_space','spectral','fem'):
        assert max(summary[tag].values()) < .012,tag
    assert max(summary['checks'].values()) < 1.e-8
    assert max(summary['periodic'].values())<.02
    assert max(summary['fast_vs_full'].values())<.05

if __name__=='__main__':
    run()
