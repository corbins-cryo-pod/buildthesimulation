"""Independent numerical checks of the cable reduction and spike replay.

python validate.py                  # checks files emitted by run.py --export
python validate.py --full           # also repeats tree and voltage checks
"""
import sys
from pathlib import Path
sys.dont_write_bytecode=True
from run import (HERE, ASSETS, X0, STEPS, R, SPEC, Pixel, TICKS, currents, integrate, knots, load_cable,
                 project, polarize, exposures, circle_area, TAUS)
from conductor import Kernel
import json, argparse, hashlib, tempfile
import numpy as np
from scipy.integrate import quad
from scipy.signal import fftconvolve
sys.path.insert(0,str(ASSETS/'fields'))
from reduce import prepare, fixture
from verify_cable import diagonalize

def basic():
    # An arbitrary offset in extracellular potential must cancel.
    class Uniform:
        def potential(self,r,z):
            return np.full_like(r,72.534)
    assert np.all(project(Uniform(),47,load_cable(),2.,1.) == 0.)
    # Independent x quadrature of an annular projected aperture.
    for d in SPEC['designs']:
        xy,patterns=exposures(d)
        w=patterns['motion']
        assert np.allclose(w.sum(axis=0),w.sum(axis=0)[::-1],rtol=1e-12)
        assert np.allclose(patterns['disk'].ravel(),w[:,2])
        a,b=d['r']+1,d['inner']-1
        for delta in np.linspace(R-b-1,R+b+1,11):
            def length(x):
                hi=(max(0.,b**2-x**2))**.5
                lo=(max(0.,a**2-x**2))**.5
                spot=(max(0.,R**2-(x-delta)**2))**.5
                return 2*max(0.,min(hi,spot)-lo)
            breaks=[-a,a,delta-R,*[(delta**2+v**2-R**2)/(2*delta) for v in (a,b)]]
            value=quad(length,-b,b,points=[x for x in breaks if -b<x<b],epsabs=1e-7,limit=160)[0]
            expected=circle_area(b,R,delta)-circle_area(a,R,delta)
            assert abs(value-expected)<5e-5
    # A first-order passive membrane driven by a linear ramp has closed form.
    t=np.arange(TICKS*10+1)/TICKS
    u=(t[:,None]*.1)*np.array([[1.,-.3]])
    for tau,got in zip(TAUS,integrate((u[:-1],u[1:]),np.arange(len(t)),TICKS)):
        answer=.1*(t+tau*np.expm1(-t/tau))[:,None]*np.array([[1.,-.3]])
        assert abs(got-answer).max()<1e-11

def replay(web):
    meta=json.loads((web/'study.json').read_text())
    assert len(meta['axons'])==len(set(x[0] for x in meta['axons']))==1448
    assert meta['steps']==STEPS and meta['radius']==R
    assert set(meta['study'])=={f"{d['id']}-{g}-{kind}" for d in SPEC['designs']
                                 for g in SPEC['gaps'] for kind in STEPS}
    for trial in meta['dark'].values():
        assert trial['spikes']==trial['active']==trial['clipped']==0
    n=total=0
    for d in SPEC['designs']:
        events=json.loads((web/(d['id']+'.json')).read_text())
        for g in SPEC['gaps']:
            for kind in STEPS:
                key=f"{d['id']}-{g}-{kind}"
                s=meta['study'][key]
                rows={}
                n+=1
                assert set(s['summary'])==set(events[key])=={'all','direct','network'}
                for path,trial in s['summary'].items():
                    raw=events[key][path]
                    assert len(raw)==trial['active']==len(set(row[0] for row in raw))
                    counts=np.zeros(1448,int)
                    classes=dict.fromkeys(['onG','onP','offG','offP'],0)
                    for i,*times in raw:
                        assert len(times) and 0<=i<1448
                        assert all(0<=v<=108000 and type(v)==int for v in times)
                        assert all(b-a>=199 for a,b in zip(times,times[1:]))
                        counts[i]=len(times)
                        classes[meta['axons'][i][3]]+=len(times)
                    assert counts.sum()==trial['spikes'] and trial['byType']==classes
                    total+=trial['spikes']
                    rows[path]=counts
                assert s['nonadditive']==np.count_nonzero(rows['all']-rows['direct']-rows['network'])
                assert s['withoutDirect']==np.count_nonzero(rows['all']-rows['network'])
                if g==SPEC['gap']:assert s['sampling']['relativeRMS']<1e-4
    print('Verified',n,'stimulus cases,',total,'spikes in three pathways, three dark references.')

def trees(web):
    with tempfile.TemporaryDirectory() as temp:
        t=Path(temp)/'trees.json'
        fixture(prepare(ASSETS/'data'),t)
        raw=json.loads(t.read_text())
    profiles={int(i):(np.asarray(tree['x']),diagonalize(tree)) for i,tree in raw.items()}
    assert len(profiles)==25
    cable=load_cable()
    cmd=knots('single')
    speed=TICKS*2
    # Compare all 12.5 µs-rate output knots through the first 40 ms of the local trial.
    # Full eigenmodes use a 6.25 µs input grid and an FFT convolution.
    t=np.array([q for q in cmd['ticks'] if q<=40*TICKS],dtype=int)
    xs=np.vstack([p for p,_ in profiles.values()])
    rows=[]
    for g in (37,47):
        for d in SPEC['designs']:
            K=Kernel(d,g)
            pixel=Pixel(d,K.access)
            phi=K.potential(np.hypot(xs[:,0]-X0,xs[:,1]),162.1+g-xs[:,2])
            coeff=project(K,g,cable,0.,0.)
            v=polarize(pixel,coeff[None,:,:],np.ones((1,1)),cmd)[:len(t)]
            v=v[:,np.searchsorted(cable['id'],list(profiles))]
            start,end=currents(pixel,np.ones((1,1)),40,speed)
            rows.append((d['id'],g,phi,v,start[:,0],end[:,0]))
    location=np.asarray([x[2] for x in rows]).T
    start=np.asarray([x[4] for x in rows]).T
    end=np.asarray([x[5] for x in rows]).T
    true=np.zeros((len(t),len(profiles),len(rows)))
    first=0
    time_idx=np.arange(len(start))
    for i,(p,(q,U,L,H,m)) in enumerate(profiles.values()):
        # Solve each full tree analytically. In the eigenbasis, each mode is
        # driven by an independent RC response with its own eigenvalue q.
        a=location[first:first+len(p)]
        dc=-(U.T@((L@a)*m[:,None]))*(H/q)[:,None]
        first+=len(p)
        h=q/speed
        decay=np.exp(-time_idx[:,None]*h[None,:])
        b=-np.expm1(-h)/h
        # Full eigenmode convolution kernels for piecewise linear boundary data.
        A=decay@((b-np.exp(-h))[:,None]*dc)
        B=decay@((1-b)[:,None]*dc)
        response=fftconvolve(A,start,axes=0)+fftconvolve(B,end,axes=0)
        true[1:,i,:]=response[t[1:]*2-1,:]
    records=[]
    for j,(variant,g,_,v,*_) in enumerate(rows):
        err=v-true[:,:,j]
        peak=float(np.abs(true[:,:,j]).max())
        rel=float(np.linalg.norm(err)/np.linalg.norm(true[:,:,j]))
        maximum=float(np.abs(err).max())
        records.append(dict(id=variant,D=g,relativeRMS=rel,maxAbsolute_mV=maximum,peakTrue_mV=peak))
        print(variant,g,'RMS ratio',round(rel,5),'Max mV',round(maximum,6),flush=True)
    out=dict(cells=list(profiles),samples_ms=(t/TICKS).tolist(),columns=int(location.shape[0]),rows=records)
    (HERE/'cable-check.json').write_text(json.dumps(out,indent=2)+'\n')

def letters(web):
    import csv
    study=json.loads((web/'letters.json').read_text())
    assert study['stroke']==24 and study['blur']==7.5
    assert len(study['cases'])==len(SPEC['designs'])*len(SPEC['gaps'])
    combos={}
    for key,directions in study['cases'].items():
        assert set(directions)=={'right','left','up','down'}
        for name,d in directions.items():
            c=dict(d['rows'])
            assert len(c)==len(d['rows'])==d['active'] and sum(c.values())==d['spikes']
            assert all(0<=i<1448 and n>0 for i,n in c.items())
            combos[key,name]=c
    n=0
    with (web/'letters.csv').open() as f:
        for row in csv.DictReader(f):
            key=row['id']+'-'+row['base_to_inl_um']
            x=combos[key,row['a']]
            y=combos[key,row['b']]
            assert len(x.keys()|y.keys())==int(row['union'])
            assert len(x.keys()&y.keys())==int(row['intersection'])
            assert sum(x.get(i,0)!=y.get(i,0) for i in x.keys()|y.keys())==int(row['different_counts'])
            n+=1
    assert n==len(study['cases'])*6
    print('Verified',len(combos),'letter flashes and',n,'opening comparisons.')

def movies(web):
    import csv, subprocess
    manifest=json.loads((web/'film.json').read_text())
    meta=json.loads((web/'study.json').read_text())
    ids={v[0] for v in manifest['terminal']}
    assert len(ids)==1718 and ids.isdisjoint(a[0] for a in meta['axons'])
    with (web/'contacts.csv').open() as f:
        contacts=list(csv.DictReader(f))
    assert len(contacts)==5100
    terminals={a[0]:i for i,a in enumerate(manifest['terminal'])}
    axons={a[0]:i for i,a in enumerate(meta['axons'])}
    links=[[] for _ in range(1448)]
    for row in contacts:
        links[axons[int(row['axon_id'])]].append(terminals[int(row['bipolar_id'])])
    assert manifest['wiring']==links
    assert {(d['mode'],d['design']) for d in manifest['movies']}=={
            (m,i) for m in ['linear','binary','matched'] for i in ['S28','P30','P40']}
    with (web/'film.csv').open() as f:
        rows={(r['design'],r['encoding'],int(r['frame'])):r for r in csv.DictReader(f)}
    assert len(rows)==75*len(manifest['movies'])
    total=0
    for desc in manifest['movies']:
        item,mode,design=desc['id'],desc['mode'],desc['design']
        run=json.loads((web/(item+'-film.json')).read_text())
        volts=np.fromfile(web/(item+'-voltage.bin'),dtype='<i2').reshape(75,1718)/1000.
        assert run['active']==len(run['events'])==len(set(r[0] for r in run['events']))
        assert run['refine']['dt']==.25 and run['dt']==.5
        assert run['knots']==5552 and run['omitted']>=0 and run['clipped']==desc['clipped']
        assert run['meta']['relativeRMS']<4e-7 and run['meta']['sampleProjectedRelativeRMS']<1e-5
        assert abs(np.max(volts)-desc['upper'])<=.00051 and abs(np.min(volts)-desc['lower'])<=.00051
        seg=np.zeros((75,3),int)
        for i,*times in run['events']:
            assert len(times) and 0<=i<1448 and all(0<=t<300000 for t in times)
            assert all(b-a>=199 for a,b in zip(times,times[1:]))
            counts=np.bincount(np.array(times)//4000,minlength=75)
            seg[:,0 if meta['axons'][i][3].startswith('on') else 1]+=counts
            seg[:,2]+=counts>0
        assert np.array_equal(seg,run['segments']) and seg[:,:2].sum()==desc['spikes']==run['spikes']
        dose=[]
        for j,(a,b,n) in enumerate(seg):
            row=rows[design,mode,j+1]
            assert (a,b,n)==tuple(int(row[k]) for k in ('on_spikes','off_spikes','active_axons'))
            assert int(row['start_ms'])==j*40
            dose.append(float(row['mean_aperture_mW_mm2']))
            if mode=='matched':
                assert abs(dose[-1]-float(rows[design,'linear',j+1]['mean_aperture_mW_mm2']))<1e-6
            assert abs(volts[j].min()-float(row['min_BC_peak_mV']))<=.00051
            assert abs(volts[j].max()-float(row['max_BC_peak_mV']))<=.00051
            assert abs(abs(volts[j]).mean()-float(row['mean_abs_BC_peak_mV']))<=.00051
        total+=desc['spikes']
        assert abs(np.mean(dose)-desc['dose'])<1e-7
        path=web/(item+'-approach.mp4')
        info=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries',
                    'stream=codec_name,width,height,nb_frames,duration','-of','json',str(path)]))['streams'][0]
        assert info['codec_name']=='h264' and int(info['nb_frames'])==75 and float(info['duration'])==3.
        assert (info['width'],info['height'])==(1280,720) and path.stat().st_size<2_000_000
    print('Verified',len(manifest['movies']),'camera cases,',len(rows),'video frames,',total,'spikes.')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--full',action='store_true')
    parser.add_argument('--web',type=Path,default=HERE/'web')
    args=parser.parse_args()
    basic()
    replay(args.web)
    if (args.web/'letters.json').exists():letters(args.web)
    if (args.web/'film.json').exists():movies(args.web)
    if args.full:trees(args.web)
