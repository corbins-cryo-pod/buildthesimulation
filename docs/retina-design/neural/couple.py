"""Challenge independent-pixel assumption using a finite island coupled via tissue.

Run after run.py --export. Copies only the small summary CSV into the study.
Run with --ids S28 P40 for a subset and --guard 4 to extend dark surroundings.
"""
from pathlib import Path
import sys
sys.dont_write_bytecode=True
from run import (HERE, ASSETS, X0, R, SPEC, Pixel, TICKS, STEPS, integrate, knots, load_cable, project,
                 exposures, make_request)
from conductor import Kernel
from pixel.coupling import Cluster, island
import csv, json, argparse, math, tempfile, subprocess
import numpy as np
from scipy.integrate import solve_ivp
from scipy.spatial.distance import cdist

D=47
def patch(k,kind,guard):
    """Include every lit site and a dark border measured in center spacings."""
    d=k.design
    pitch=d['pitch']
    r=((R+d['inner']-1.) if kind!='single' else 0.)+guard*pitch
    out=math.ceil((100.+r)*2/(math.sqrt(3)*pitch))
    xy=island(pitch,out)
    m=100. if kind=='motion' else 0.
    dist=np.hypot(np.clip(xy[:,0],-m,m)-xy[:,0],xy[:,1])
    xy=xy[dist<=r+1.e-7]
    lit,arrays=exposures(d)
    weights=arrays[kind]
    active=weights.max(axis=1)>0
    ns=cdist(lit[active],xy)
    assert ns.min(axis=1).max()<1.e-6
    levels=np.zeros((len(xy),weights.shape[1]))
    levels[ns.argmin(axis=1),:]=weights[active]
    return xy,levels

class Capsule(Cluster):
    """Use Cluster's nonlinear equations on a region surrounding the spot."""
    def __init__(self,k,xy):
        self.pixel=Pixel(k.design,k.access)
        self.xy=xy
        self.n=len(xy)
        p=k.design['pitch']
        self.dist=np.sqrt(np.rint((cdist(xy,xy)/p)**2))*p
        self.M=k.mutual(self.dist)
        self.eig=np.linalg.eigvalsh(self.M)
        assert self.eig.min()>0
        self.G=np.linalg.inv(self.M)
        self.A=self.G+np.eye(self.n)/self.pixel.Rs
        self.max_residual_uA=0.
        self.iterations=0
        self.calls=0

def charge_rate(p,levels,end,speed):
    states=np.zeros((end*speed,p.n))
    x=np.zeros(p.n)
    offset=0
    for j,f in enumerate(levels.T):
        period=40 if j+1<levels.shape[1] else end-j*40
        for ms,illum in [(p.pixel.flash,f*SPEC['peak']), (period-p.pixel.flash,f*0.)]:
            photo=p.pixel.photo(illum)
            def rhs(t,state):
                return (1.e3/p.pixel.C)*p.solve(photo,state)[0]
            n=round(ms*speed)
            out=solve_ivp(rhs,(0.,ms),x,method='DOP853',t_eval=np.linspace(0.,ms,n+1),rtol=2.e-9,atol=1.e-9)
            if not out.success:raise ArithmeticError(out.message)
            x=out.y[:,-1].copy()
            states[offset:offset+n]=np.diff(out.y,axis=1).T*(p.pixel.C*.001*speed)
            del out
            offset+=n
    assert offset==len(states)
    return states

def trial(k,kind,guard,coef,cable,proc,path,speed=TICKS):
    coords,levels=patch(k,kind,guard)
    cl=Capsule(k,coords)
    cmd=knots(kind)
    co=[]
    for x,y in coords:
        key=(x,y)
        if key not in coef:coef[key]=project(k,D,cable,x,y)
        co.append(coef[key])
    # 12.5 µs mean electrode currents from the total charge transferred in each interval.
    state=charge_rate(cl,levels,cmd['end'],speed)
    ticks=np.array(cmd['ticks'])*(speed//TICKS)
    trace=np.zeros((len(ticks),len(cable['id'])))
    for j,u in enumerate(integrate((state,state),ticks,speed)):
        trace+=u@np.stack([obj[:,j] for obj in co])
    expanded=np.zeros((len(trace),cable['n']),dtype='<f4')
    expanded[:,cable['id']]=trace
    expanded.tofile(path)
    result=make_request(proc,dict(**cmd,path=str(path),paths=['all'],dt=.5))
    return cl,result

def compare(ids,guard,web,output):
    cable=load_cable()
    report=json.loads((web/'study.json').read_text())
    rows=[]
    with tempfile.TemporaryDirectory() as tmp:
        cmd=['node',str(HERE/'trial.cjs'),str(ASSETS)]
        proc=subprocess.Popen(cmd,text=True,stdin=subprocess.PIPE,stdout=subprocess.PIPE)
        assert json.loads(proc.stdout.readline())['axons']==report['axons']
        try:
            for d in SPEC['designs']:
                label=d['id']
                if ids and label not in ids:continue
                k=Kernel(d,D)
                base=json.loads((web/(label+'.json')).read_text())
                coef={}
                for kind in ('single','disk','motion'):
                    c,r=trial(k,kind,guard,coef,cable,proc,Path(tmp)/'trial.f32')
                    q=r['summary']['all']
                    key=f'{label}-{D}-{kind}'
                    ref=report['study'][key]['summary']['all']
                    def counts(events):
                        a=np.zeros(1448,int)
                        for row in events:a[row[0]]=len(row)-1
                        return a
                    changed=np.count_nonzero(counts(r['events']['all'])-counts(base[key]['all']))
                    row=[label,kind,D,guard,len(c.xy),ref['active'],q['active'],ref['spikes'],q['spikes'],
                         changed,ref['clipped'],q['clipped'],f'{c.max_residual_uA:.5g}', round(c.eig.min(),4)]
                    print(*row,flush=True)
                    rows.append(row)
                del coef
        finally:
            proc.stdin.close()
            if proc.wait()!=0:raise RuntimeError('Node exited early')
    with output.open('w',newline='') as fh:
        w=csv.writer(fh,lineterminator='\n')
        w.writerow(['id','input','debris_um','guard_pitches','sites','independent_active','coupled_active',
                    'independent_spikes','coupled_spikes','different_counts','independent_clipped','coupled_clipped',
                    'max_kcl_residual_uA','minimum_eigenvalue_kohm'])
        w.writerows(rows)

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--ids',nargs='+')
    cli.add_argument('--guard',type=float,default=2.)
    cli.add_argument('--web',type=Path,default=HERE/'web')
    cli.add_argument('--output',type=Path,default=HERE/'coupling.csv')
    a=cli.parse_args()
    compare(a.ids,a.guard,a.web,a.output)
