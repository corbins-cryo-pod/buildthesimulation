"""Run in the repository root with the compiled clamp executable and an output directory."""
import json,sys,time,subprocess
from pathlib import Path
import numpy as np
exe,out=sys.argv[1],Path(sys.argv[2])
out.mkdir(exist_ok=True,parents=True)
source=Path('public/models/cortex/validation')
def load(i):
    return json.loads((source/f'sweep-{i}.json').read_text())
# Training only. Optimize on two silent responses, a sustained and a brief response.
train=[68,41,51,15]
cases=[load(i) for i in train]
samples=[1,3,10,20,50,100,150,200,250,300,350,400,450,500,550,600,650,700,750,800,850,900,950,990]
def events(v,d):
    dt=d['sampleMs']
    times=[]
    for i in np.flatnonzero((v[:-1]<-25)&(v[1:]>=-25)):
        t=(i+(-25-v[i])/(v[i+1]-v[i]))*dt-d['start']
        if 0<=t<d['duration']+10 and (not times or t-times[-1]>=2): times.append(float(t))
    return times
def features(d):
    x=np.array(d['raw'])+d['offset'];ds=d['sampleMs'];a=round(d['start']/ds)
    return x[a-round(20/ds):a].mean(), x[a:].max(),events(x,d),[x[a+round(t/ds)] for t in samples if t<=d['duration']]
target=[features(d) for d in cases]
def paramline(d,p,quick=False):
    width=min(300,d['duration']) if quick and d['sweep'] in [41,68] else d['duration']
    return ' '.join(map(str,[d['bias'],d['amp'],d['start'],width,10 if quick else d['tail'],*p,*([0] if len(p)==11 else [])]))
def score(s,i):
    if 'INVALID' in s:return 1e6
    l,r=s.split('|')
    early,base,peak,n,*tt=map(float,l.split());v=np.fromstring(r,sep=' ')
    b,pk,ts,y=target[i]
    err=500*early+((base-b)/1.4)**2
    err+=min(250,28*abs(n-len(ts)))
    # Voltage before the first recorded spike. Clip large spike-phase residuals.
    m=[10,10,11,2][i]
    w=np.minimum(abs(v[:m]-y[:m]),12)
    err+=np.mean(w*w)*[.5,.7,.55,1.5][i]
    if ts and tt:
        scale=55 if i==2 else .20
        err+=min(60,((ts[0]-tt[0])/scale)**2)
        err+=sum(min(12,((x-y)/90)**2) for x,y in zip(ts[1:],tt[1:]))
        err+=min(24,((peak-pk)/5)**2)
    if ts and not tt:
        err+=min(25,max(0,-57-peak)**2*.4)
    return err
def evaluate(worker,P,quick=True):
    lines=[paramline(d,p,quick) for p in P for d in cases]
    worker.stdin.write(str(len(lines))+'\n'+'\n'.join(lines)+'\n')
    worker.stdin.flush()
    L=[worker.stdout.readline() for _ in lines]
    return np.array([score(s,i%4) for i,s in enumerate(L)]).reshape(-1,4).sum(axis=1),L
def worker(h,shift=8,trace=False):
    return subprocess.Popen([exe,str(h),'trace' if trace else 'metrics',str(shift)],text=True,stdin=subprocess.PIPE,stdout=subprocess.PIPE)
def close(w):
    w.stdin.close();assert w.wait()==0
def fit():
    seed=np.random.default_rng(571654895)
    # E_L, dendritic area, axial coupling, C_m, g_L, dendritic Na,
    # somatodendritic K, AIS Na, somatic Na, post-spike K (nS), decay (ms)
    limits=np.array([[-93,-87],[.4,1.05],[.7,2.3],[.8,1.55],[.31,.95],[.2,2.5],[.45,2.3],[.7,2.7],[.7,5.0],[.1,6],[35,240]])
    x0=np.array([-90,.7,1.45,1.2,.58,1.15,1.,1.55,2.4,2.2,110])
    delayed='--delayed' in sys.argv
    if delayed:
        limits=np.vstack([limits,[0.,4.]])
        x0=np.r_[x0,1.45]
    lo,hi=limits.T
    def bound(x):return np.clip(x,lo,hi)
    P=bound(x0+seed.normal(size=(72,len(lo)))*(hi-lo)*.15)
    if delayed:
        terminal=json.loads((out.parent/'ensemble.json').read_text())
        P[:40]=[np.r_[t['p'],seed.uniform(.4,2.4)] for t in terminal[:40]]
    start=time.monotonic()
    for h,generations,scale in ([(.025,38,.75),(.01,14,.18)] if delayed else [(.04,32,1),(.01,10,.25)]):
        w=worker(h)
        V,L=evaluate(w,P)
        for g in range(generations):
            best=V.argsort()[:16]
            A,B,C=P[seed.choice(best,(3,32))]
            F=seed.uniform(.05,1.,(32,1))
            X=bound(A+F*(B-C)+seed.normal(size=A.shape)*(hi-lo)*scale*seed.uniform(.002,.08,(32,1)))
            X=np.where(seed.random(X.shape)<seed.uniform(.1,1.,(32,1)),X,A)
            X=np.unique(X,axis=0)
            E,T=evaluate(w,X)
            # Keep unique candidates.
            E=np.r_[V,E];T=L+T;X=np.vstack([P,X])
            _,idx=np.unique(np.round(E,7),return_index=True)
            idx=idx[E[idx].argsort()[:40]]
            P,V,L=X[idx],E[idx],[T[k*4+j] for k in idx for j in range(4)]
            best=P[0]
            rec={'h':h,'g':g,'loss':float(V[0]),'p':best.tolist(),'training':L[:4]}
            (out/'training.json').write_text(json.dumps(rec,indent=1))
            print(round(time.monotonic()-start,1),h,g,round(V[0],3),np.round(best,4),[np.round(np.fromstring(q.split('|')[0],sep=' ')[:7],2).tolist() for q in L[:4]],flush=True)
        close(w)
    (out/'frozen.json').write_text(json.dumps(rec,indent=1))
    (out/'ensemble.json').write_text(json.dumps([dict(score=float(v),p=p.tolist()) for p,v in zip(P,V)],indent=1))
if __name__=='__main__': fit()
