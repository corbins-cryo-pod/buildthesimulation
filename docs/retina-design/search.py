"""Compare periodic grating transfer. Use one BLAS thread per process."""
import csv,itertools,json,math,os,sys,time
from pathlib import Path
from multiprocessing import Pool
import numpy as np
from scipy.special import j1
from pixel import Pixel
from conductor import Kernel, BASE
ROOT=Path(__file__).resolve().parent
SPEC=json.loads((ROOT/'spec.json').read_text())
OUT=ROOT/'results'
OUT.mkdir(exist_ok=True)
TRAIN=(37,47,57)
PERIODS=np.array([96.,144.,224.,352.])
ANGLES=np.deg2rad([0.,15.,30.])
FLOORS=np.array([.25,1.,3.])
LIMITS={'flash_density':2.,'carry':.10}
OPTICAL_SIGMA=7.5

def plausible():
    seen=set()
    for p,q,w in itertools.product([20,22,24,26,28,30,32,34,36,38,40,44,48,52,56,60,64,68,72],[.11,.14,.17,.20,.23,.26],[2,3]):
        a=round(2*p*q)*.5
        outer=p/2-2;inner=outer-w
        if not 4<=a<=11 or inner-a-2<3 or (p,a,w) in seen: continue
        seen.add((p,a,w))
        yield {'id':f'S{p}','pitch':p,'h':35,'r':a,'inner':inner,'outer':outer}

def shunts(d):
    for f in [.5,1.,1.5]:
        rs=round(900*(40/d['pitch'])**2*f/5)*5
        if 200<=rs<=4000: yield dict(d,shunt=rs)

def lattice(p,radius):
    side=math.ceil(1+radius*2/np.sqrt(3)/p)
    j,i=np.mgrid[-side:side+1,-side:side+1]
    x,y=(i+.5*(j%2))*p,j*p*np.sqrt(3)/2
    inside=np.hypot(x,y)<=radius
    return np.stack([x[inside],y[inside]],1)

def aperture(d,periods):
    k=2*np.pi/periods
    lo,hi=d['r']+1,d['inner']-1
    return 2*(hi*j1(k*hi)-lo*j1(k*lo))/k/(hi**2-lo**2)

def project(d,D,designs,*,size=9,refine=.36,radius=460.,harmonics=5,sigma=BASE,
            angles=ANGLES,periods=PERIODS,blur=OPTICAL_SIGMA,phases=40,wave=False):
    K=Kernel(d,D,refine=refine,sigma=sigma)
    p=d['pitch']
    # Uniform quadrature on the fundamental parallelogram.
    t=(np.arange(size)+.5)/size-.5
    y,x=np.meshgrid(t,t)
    test=np.stack([x.ravel()+.5*y.ravel(),y.ravel()*np.sqrt(3)/2],1)*p
    sites=lattice(p,radius)
    r=np.linalg.norm(test[:,None,:]-sites[None,:,:],axis=2)
    b=K.potential(r,D)-K.potential(r,D+70)
    n=K.potential(r,D+156.5)
    k=(2*np.pi/periods)[:,None,None]*np.stack([np.cos(angles),np.sin(angles)],1)[None,:,:]
    src=np.exp(1j*np.einsum('pd,wad->pwa',sites,k))
    tgt=np.exp(1j*np.einsum('pd,wad->pwa',test,k))
    h=np.arange(1,harmonics+1)
    em=(src[:,:,:,None]**h).reshape(len(sites),-1)
    tx=np.stack([b,n])
    P=(tx@em).reshape(2,len(test),len(periods),len(angles),harmonics)
    dcvar=np.var(tx.sum(axis=2),axis=1)
    amp=aperture(d,periods)*np.exp(-.5*(2*np.pi*blur/periods)**2)
    lux=amp[:,None]*np.cos(np.arange(phases)*(2*np.pi/phases))[None,:]+1.
    rows=[]
    for v in designs:
        pix=Pixel(v,K.access)
        lut=pix.lut(ne=97,nv=13,emax=2.)
        u=0.
        for _ in range(15):
            stats=pix.lookup(lut,lux,u)
            u=stats['next']
        coef=np.fft.rfft(stats['mean'],axis=1)/phases
        traj=P*coef[None,None,:,None,1:harmonics+1]
        # Variance over uniform translation and positions within a unit cell.
        var=(2*(np.abs(traj)**2).sum(axis=-1)).mean(axis=1)+dcvar[:,None,None]*np.abs(coef[None,:,0,None])**2
        gain=2*np.real(np.conj(tgt)*traj[0,:,:,:,0]).mean(axis=0)
        r2=np.maximum(gain[None],0.)**2/(2*(var[0]+FLOORS[:,None,None]**2))
        white=pix.step(2.)
        q=float(white['charge'])
        row=dict(D=D,access=K.access,C=pix.C,fill=pix.area/(.5*np.sqrt(3)*p*p),
            q=q,flash_density=100*q/min(pix.active_area,pix.return_area),
            carry=float(white['next']/white['top']),
            terminal=float(white['terminal']),mean=float(white['mean']),
            total_bc=float(np.sqrt(var[0].mean())),nfl=float(np.sqrt(var[1].mean())),
            gain=float(gain.mean()),score=float(r2[1].mean()),low=float(r2[0].mean()),high=float(r2[2].mean()))
        if wave: row.update(spectrum=r2[1].tolist(),gains=gain.tolist(),rms=np.sqrt(var[0]).tolist())
        rows.append(row)
    return rows

def aggregate(v,rows):
    out=dict(v)
    for k in ['score','low','high','gain','nfl','total_bc']:
        vals=[r[k] for r in rows]
        out[k]=np.mean(vals)
        if k=='score':
            out['worst']=min(vals)
            out['robust']=.5*(out['score']+out['worst'])
            for row in rows: out[f"D{row['D']}"]=row[k]
    for k in ['flash_density','carry','terminal']: out[k]=max(r[k] for r in rows)
    out.update(fill=rows[0]['fill'],passed=all(out[k]<=val for k,val in LIMITS.items()))
    return out

def screen(d):
    designs=list(shunts(d))
    rows=[project(d,D,designs) for D in TRAIN]
    return [aggregate(v,s) for v,s in zip(designs,zip(*rows))]

def check(v):
    return aggregate(v,[project(v,D,[v],size=17,refine=1.,radius=830.,harmonics=9)[0] for D in TRAIN])

def write(name,rows):
    with (OUT/name).open('w') as fp:
        w=csv.DictWriter(fp,fieldnames=list(rows[0]),lineterminator='\n')
        w.writeheader()
        for row in rows: w.writerow({k:f'{v:.8g}' if isinstance(v,(float,np.floating)) else v for k,v in row.items()})

def design(row):
    return {k:row[k] for k in ['id','pitch','h','r','inner','outer','shunt']}

if __name__=='__main__':
    t=time.monotonic()
    with Pool(int(os.getenv('WORKERS',2))) as pool:
        rows=sum(pool.map(screen,list(plausible()),chunksize=1),[])
        rows.sort(key=lambda x:-x['robust'])
        write('search.csv',rows)
        candidates=[design(r) for r in rows if r['passed']][:10]
        print('coarse',len(rows),len([r for r in rows if r['passed']]),time.monotonic()-t,flush=True)
        for c in candidates: print(c,flush=True)
        refined=pool.map(check,candidates,chunksize=1)
        refined.sort(key=lambda x:-x['robust'])
        write('finalists.csv',refined)
        win=next(r for r in refined if r['passed'])
        print('verified',win,time.monotonic()-t,flush=True)
        (OUT/'selection.json').write_text(json.dumps(design(win),indent=2)+'\n')
