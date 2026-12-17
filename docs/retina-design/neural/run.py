"""Emitter-to-axon study. Run from any directory with Python, SciPy, NumPy, Node.

python run.py [--ids F100 P40] [--gaps 47] [--out PATH]
python run.py --out work --resume   # include any IDs added after a partial run
python run.py --out work --export   # rebundle work/*.json without solving
"""
from pathlib import Path
import os
for name in ("OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS", "OMP_NUM_THREADS"):
    os.environ[name] = "1"
import argparse, csv, gzip, hashlib, json, math, subprocess, sys, tempfile
import numpy as np
from scipy.signal import lfilter

HERE = Path(__file__).resolve().parent
DESIGN = HERE.parent
sys.path.insert(0, str(DESIGN))
from pixel import Pixel

SPEC = json.loads((DESIGN/'spec.json').read_text())
ROOT = next(d for d in HERE.parents if (d/'public/assets/vision-lab/v1').exists()
            or (d/'site/public/assets/vision-lab/v1').exists())
ASSETS = (ROOT if (ROOT/'public').exists() else ROOT/'site')/'public/assets/vision-lab/v1'
TICKS = 80   # high-rate cable grid, steps per millisecond
TAUS = np.geomspace(.0018,14.,16)
X0 = 310.
ENSEMBLES = ('motion', 'disk', 'single')
STEPS = {'motion':[-100,-50,0,50,100], 'disk':[0], 'single':[0]}
R = 60.      # radius of the projected round spot, µm
assert SPEC["flash"] == 9.8 and SPEC['fps'] == 25 and SPEC['peak'] == 2.

def load_cable():
    manifest = json.loads((ASSETS/'data/manifest.json').read_text())['graph']
    g = b''.join((ASSETS/'data'/f"{manifest['file']}-{i}.bin").read_bytes()
                 for i in range(manifest['chunks']))
    assert len(g)==manifest['bytes'] and manifest['file'].endswith(hashlib.sha256(g).hexdigest()[:10])
    cells = json.loads(gzip.decompress(g))['cells']
    data = b''.join((ASSETS/'fields'/f'table.bin.{i}').read_bytes() for i in range(5))
    assert hashlib.sha256(data).hexdigest()=='3ff50636e0b46ed572d66ff50276bfeb8caa09dc70e0d0ed60b0c7c4690e808a'
    u = np.frombuffer(gzip.decompress(data),dtype=np.uint8).reshape(20,2,110922)
    w = u[:,0].astype(np.uint16)+u[:,1].astype(np.uint16)*256
    ids, idx, inv = np.unique(w[0],return_index=True,return_inverse=True)
    assert len(ids)==3166 and np.all(w[0][1:]>=w[0][:-1])
    # Site data are Float32 in the web solver. Compute all projections in Float64.
    p = (w[1:4].T * .01 + [-152,-240,-42]).astype(np.float32).astype(float)
    q = w[4:].view(np.int16)/16383.
    coeff = (q*np.abs(q)).astype(np.float32).astype(float)
    soma = np.array([[cells[i][k] for k in 'xyz'] for i in ids])
    assert np.isfinite(soma).all()
    return dict(n=len(cells),id=ids,pos=np.vstack([p,soma]),coef=coeff,idx=idx,inv=inv.ravel())

def project(K,gap,cable,x,y):
    """From mV/µA extracellular response to 16 passive projections per cell."""
    p=cable['pos']
    rad=np.hypot(p[:,0]-X0-x,p[:,1]-y)
    phi=np.asarray(K.potential(rad,gap+162.1-p[:,2]))
    n=len(cable['inv'])
    dv=phi[:n]-phi[n:][cable['inv']]
    out=np.add.reduceat(cable['coef']*dv,cable['idx'],axis=1).T
    if not np.isfinite(out).all():raise ArithmeticError('Nonfinite projected field')
    return out

def circle_area(a,b,d):
    if d>=a+b:return 0.
    if d<=abs(a-b):return math.pi*min(a,b)**2
    def segment(r,o):
        x=np.clip((r*r+d*d-o*o)/(2*r*d),-1.,1.)
        t=math.acos(x)
        return r*r*(t-.5*math.sin(2*t))
    return segment(a,b)+segment(b,a)

def exposures(design):
    """Coordinates and fraction of illuminated annular collector by frame."""
    p=design['pitch']
    a=design['r']+SPEC['guard']
    b=design['inner']-SPEC['guard']
    sites,weights=[],[]
    n=math.ceil(2*(R+100+b)/p)
    for j in range(-n,n+1):
        for i in range(-n,n+1):
            x=p*(i+.5*(j%2))
            y=p*math.sqrt(3)/2*j
            def lit(xx):
                d=math.hypot(x-xx,y)
                area=circle_area(b,R,d)-circle_area(a,R,d)
                return round(min(1.,max(0.,area/(math.pi*(b*b-a*a)))),12)
            w=[lit(xx) for xx in STEPS['motion']]
            if max(w)>0:
                sites.append([x,y])
                weights.append(w)
    xy=np.array(sites)
    m=np.array(weights)
    single=np.all(xy==0,axis=1).astype(float)[:,None]
    assert single.sum()==1 and m[:,2].max()==1
    return xy,dict(motion=m,disk=m[:,2:3],single=single)

def knots(kind):
    end=300 if kind=='motion' else 200
    shifts=[0.,.0125,.025,.05,.075,.1,.15,.2,.25,.3,.4,.5,.6,.75,.875,1,1.25,1.5,2]
    edges=[40*k+e for k in range(len(STEPS[kind])) for e in (0.,SPEC['flash'])]
    t=set(range(0,1+end*TICKS,TICKS))
    for u in edges:
        for d in shifts:t.add(round((u+d)*TICKS))
    assert len(t)<=500
    return dict(centers=STEPS[kind],end=end,breaks=edges,ticks=sorted(t))

def currents(pixel,fractions,end,speed=TICKS):
    """Return I(t+) and I((t+h)-) for each linear interval including dark recovery."""
    v=np.zeros(fractions.shape[0]);starts=[];stops=[]
    for j,f in enumerate(fractions.T):
        irradiance=f*SPEC['peak']
        n=speed*(40 if j+1<fractions.shape[1] else end-j*40)
        timer=np.arange(n+1)/speed
        k=round(SPEC['flash']*speed)
        left=np.nextafter(SPEC['flash'],0.)
        values=pixel.trace(irradiance,v,np.insert(timer,k,left))
        # First column on each side of the discontinuity is kept once.
        starts.append(np.delete(values[:-1],k,axis=0))
        stops.append(np.delete(values[1:],k,axis=0))
        if j+1<fractions.shape[1]:
            v=pixel.step(irradiance,v)['next']
            assert v.min()>-1e-8
            v=np.maximum(v,0.)
    return np.concatenate(starts),np.concatenate(stops)

def integrate(states,ticks,speed):
    """Exact first-order response to a linear input on each fixed substep."""
    start,stop=states
    for tau in TAUS:
        h=1./(speed*tau)
        a=np.exp(-h)
        slope=-np.expm1(-h)/h
        step=(slope-a)*start+(1-slope)*stop
        v=lfilter([1.],[1.,-a],step,axis=0)
        yield np.vstack((np.zeros((1,start.shape[1])), v[ticks[1:]-1]))

def polarize(pixel,coeff,fractions,cmd,speed=TICKS):
    """Reuse equal time series, summing their spatial coefficients before convolution."""
    use=fractions.max(axis=1)>0.
    profiles,which=np.unique(fractions[use],axis=0,return_inverse=True)
    groups=np.zeros((len(profiles),*coeff.shape[1:]))
    np.add.at(groups,which.ravel(),coeff[use])
    states=currents(pixel,profiles,cmd['end'],speed)
    t=np.array(cmd['ticks'])*(speed//TICKS)
    assert speed%TICKS==0 and len(states[0])==t[-1]
    out=np.zeros((len(t),groups.shape[1]))
    for k,response in enumerate(integrate(states,t,speed)):
        out += response@groups[:,:,k]
    assert np.isfinite(out).all()
    return out

def make_request(proc,req):
    print(json.dumps(req,allow_nan=False),file=proc.stdin,flush=True)
    return json.loads(proc.stdout.readline())

def solve(design,gap,cable,proc,tmp,dt=.5,refine=False):
    from conductor import Kernel
    k=Kernel(design,gap)
    px=Pixel(design,k.access)
    xy,frames=exposures(design)
    coeff=np.stack([project(k,gap,cable,x,y) for x,y in xy])
    result={}
    for kind in ENSEMBLES:
        cmd=knots(kind)
        fractions=frames[kind]
        v=polarize(px,coeff,fractions,cmd)
        error=None
        if refine:
            refined=polarize(px,coeff,fractions,cmd,speed=2*TICKS)
            err=refined-v
            error=dict(max_mV=round(float(abs(err).max()),9),
                       relativeRMS=round(float(np.linalg.norm(err)/max(np.linalg.norm(refined),1e-12)),10))
        expanded=np.zeros((len(v),cable['n']),dtype='<f4')
        expanded[:,cable['id']]=v
        expanded.tofile(tmp)
        trial=make_request(proc,dict(**cmd,path=str(tmp),paths=['all','network','direct'],dt=dt,refine=refine))
        trial['sampling']=error
        trial['sources']=[[round(x,5),round(y,5),*[round(a,5) for a in wf]]
                          for (x,y),wf in zip(xy,fractions) if wf.max()>0]
        trial['area']=[round(px.area*f.sum(),3) for f in fractions.T]
        result[kind]=trial
        q=trial['summary']
        print(design['id'],gap,kind,len(trial['sources']),trial['peak'],
              q['all']['clipped'],*[q[p]['spikes'] for p in q],flush=True)
    return result

def dump(fname,data):
    fname.write_text(json.dumps(data,separators=(',',':'),allow_nan=False)+'\n')

def collect(args):
    work=args.out
    work.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory() as temp:
        proc=subprocess.Popen(['node',str(HERE/'trial.cjs'),str(ASSETS)],text=True,stdin=subprocess.PIPE,stdout=subprocess.PIPE)
        try:
            meta=json.loads(proc.stdout.readline())
            assert len(meta['axons'])==1448
            cable=load_cable()
            dark={kind:make_request(proc,dict(**knots(kind),paths=['all'],dt=.5))['summary']['all']
                  for kind in ENSEMBLES}
            assert all(d['spikes']==0 and d['clipped']==0 for d in dark.values())
            dump(work/'baseline.json',dict(**meta,dark=dark,steps=STEPS,radius=R))
            for design in SPEC['designs']:
                label=design['id']
                if args.ids and label not in args.ids:continue
                for D in (args.gaps or SPEC['gaps']):
                    path=work/f'{label}-{D}.json'
                    if args.resume and path.is_file():
                        data=json.loads(path.read_text())
                        if design==data['design']:continue
                    result=solve(design,D,cable,proc,Path(temp)/'v.f32',refine=(D==SPEC['gap']))
                    dump(path,dict(design=design,D=D,results=result))
        finally:
            proc.stdin.close()
            if proc.wait()!=0:raise RuntimeError('Node simulation exited with an error')

def export(args):
    w=args.out
    web=args.web
    web.mkdir(exist_ok=True,parents=True)
    meta=json.loads((w/'baseline.json').read_text())
    meta['study']={}
    islands={}
    if (HERE/'coupling.csv').is_file():
        with (HERE/'coupling.csv').open() as f:
            for item in csv.DictReader(f):
                key=f"{item['id']}-{item['debris_um']}-{item['input']}"
                islands[key]=dict(sites=int(item['sites']),active=int(item['coupled_active']),
                                  spikes=int(item['coupled_spikes']),changed=int(item['different_counts']))
    rows=[['design','debris_um','stimulus','pathway','peak_abs_before_guard_both_mV','clipped',
           'recruited','spikes','on_midget','off_midget','on_parasol','off_parasol','first_ms',
           'last_ms','spikes_in_frame_windows','rms_soma_offset_um','mean_x_offset_um','mean_y_offset_um',
           'different_counts_vs_bc_only','nonadditive_counts','cells_total']]
    for design in SPEC['designs']:
        label=design['id']
        data={}
        for gap in SPEC['gaps']:
            report=json.loads((w/f'{label}-{gap}.json').read_text())
            assert report['design']==design and report['D']==gap
            for kind,r in report['results'].items():
                key=f'{label}-{gap}-{kind}'
                if key in islands:r['island']=islands[key]
                data[key]=r.pop('events')
                meta['study'][key]=r
                for p,q in {**r['summary'],'sham':meta['dark'][kind]}.items():
                    rows.append([label,gap,kind,p,r['peak'] if p!='sham' else 0,q['clipped'],q['active'],
                                 q['spikes'],*[q['byType'][t] for t in ('onG','offG','onP','offP')],
                                 q['first'],q['last'],q['inWindow'],q['rmsOffset'],q['meanX'],q['meanY'],
                                 r['withoutDirect'] if p=='all' else '',r['nonadditive'] if p=='all' else '',1448])
        dump(web/f'{label}.json',data)
    dump(web/'study.json',meta)
    with (web/'recruitment.csv').open('w',newline='') as f:
        csv.writer(f,lineterminator='\n').writerows(rows)

if __name__=='__main__':
    cli=argparse.ArgumentParser(description='Replay local photovoltaic flashes through VisionPhys')
    cli.add_argument('--ids',nargs='+')
    cli.add_argument('--gaps',nargs='+',type=int)
    cli.add_argument('--out',type=Path,default=HERE/'work')
    cli.add_argument('--web',type=Path,default=HERE/'web')
    cli.add_argument('--resume',action='store_true')
    cli.add_argument('--export',action='store_true')
    args=cli.parse_args()
    if args.export: export(args)
    else: collect(args)
