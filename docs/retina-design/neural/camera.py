"""Reconstruct a contiguous 75-frame voltage drive from all 2 mm array currents."""
from pathlib import Path
import sys
sys.dont_write_bytecode=True
from run import HERE, ASSETS, DESIGN, TICKS, SPEC, TAUS, X0, load_cable, project, integrate, dump
from conductor import Kernel
import time, tempfile, subprocess, csv, json, hashlib, argparse
import numpy as np
from scipy.interpolate import CubicSpline

D=47
nframes=75
candidates=('S28','P30','P40')
work=HERE/'work'
field=DESIGN/'pixel'/'work'
# The optional --motion stage operates on the dense reference temporal waveforms.
def geometry(d):
    work.mkdir(exist_ok=True)
    xy=np.load(field/(d['id']+'-xy.npy'))
    k=Kernel(d,D)
    cable=load_cable()
    out=np.lib.format.open_memmap(work/(d['id']+'-geometry.npy'),mode='w+',dtype='<f4',
                                  shape=(len(xy),len(cable['id']),16))
    start=time.monotonic()
    for n,(x,y) in enumerate(xy):
        # Positive y goes down on the camera canvas, up in retinal coordinates.
        out[n]=project(k,D,cable,x,-y)
        if (n+1)%512==0:
            print(d['id'],n+1,'/',len(xy),round(time.monotonic()-start,1),'s',flush=True)
            out.flush()
    out.flush()
    dump(work/(d['id']+'-geometry.json'),dict(n=len(xy),design=d,sha=hashlib.sha256(xy.tobytes()).hexdigest()))
    print(d['id'],'ready in',round(time.monotonic()-start,1),'s',flush=True)

def compress(w):
    # Shared temporal basis on a 40 ms frame. Retain all modes above the
    # specified residual budget. Preserve a separate sample at both edges.
    cov=np.zeros((82,82))
    for block in w:
        buf=block.astype(float)
        cov+=buf@buf.T
    values,u=np.linalg.eigh(cov)
    residual=np.sqrt(np.maximum(np.cumsum(values),0)/values.sum())
    rank=int(np.count_nonzero(residual>3e-7))
    basis=u[:,-rank:]
    weights=np.empty((nframes,rank,w.shape[-1]))
    err=peak=0.
    for i,block in enumerate(w):
        weights[i]=basis.T@block
        dv=basis@weights[i]-block
        err+=np.sum(dv**2)
        peak=max(peak,float(abs(dv).max()))
    meta=dict(rank=rank,maxResidual_uA=peak,relativeRMS=float(np.sqrt(err/np.trace(cov))))
    assert meta['relativeRMS']<4e-7
    print('basis',meta,flush=True)
    return basis,weights,meta

def drives(item,d,mode='',folder=field,*,scene='approach',digest='e0106538172decf8f88ec79387d72878c55d7ca8078466b9b77f51bee3740c93'):
    source=folder/mode
    xy=np.load(source/(item+'-xy.npy'))
    wave=np.load(source/(item+'-motion.npy'),mmap_mode='r')
    assert wave.shape==(nframes,82,len(xy))
    desc=json.loads((work/(item+'-geometry.json')).read_text())
    assert d==desc['design'] and desc['sha']==hashlib.sha256(xy.tobytes()).hexdigest()
    geo=np.load(work/(item+'-geometry.npy'),mmap_mode='r')
    assert geo.shape==(len(xy),3166,16)
    t0=time.monotonic()
    basis,weights,meta=compress(wave)
    rank=basis.shape[1]
    M=weights.reshape((nframes*rank,len(xy)))
    projected=np.zeros((nframes*rank,3166*16))
    # Tiling bounds temporary storage. Multiplications and sums in double.
    for lo in range(0,len(xy),128):
        hi=min(len(xy),lo+128)
        chunk=np.asarray(geo[lo:hi]).reshape(hi-lo,-1).astype(float)
        projected+=M[:,lo:hi]@chunk
    projected=projected.reshape((nframes,rank,3166,16))
    print('potential',round(time.monotonic()-t0,1),'s',flush=True)
    # Cross-check selected cell-mode samples against uncompressed currents.
    sample=geo[:,::89,:].reshape(len(xy),-1).astype(float)
    errs=norm=0.
    for f in [0,17,37,59,74]:
        ref=wave[f]@sample
        test=basis@projected[f,:,::89,:].reshape(rank,-1)
        errs+=np.sum((test-ref)**2)
        norm+=np.sum(ref**2)
    meta['sampleProjectedRelativeRMS']=float(np.sqrt(errs/norm))
    del geo,wave,M,weights,sample,chunk
    assert meta['sampleProjectedRelativeRMS']<1e-5
    from run import knots
    # One frame including endpoint. 80 steps/ms, cubics restricted to
    # individual phases, so no interpolation crosses a switch.
    steps=40*TICKS
    ticks=np.array([k for k in knots('single')['ticks'] if k<=steps])
    t=np.arange(steps+1)/TICKS
    k=round(9.8*TICKS)
    a=CubicSpline(np.linspace(0,9.8,21),basis[:21])(t[:k+1])
    b=CubicSpline(np.linspace(9.8,40,61),basis[21:])(t[k:])
    states=np.vstack([a[:-1],b[:-1]]),np.vstack([a[1:],b[1:]])
    filt=np.stack(list(integrate(states,ticks,TICKS)),axis=2)
    left=filt.transpose(0,2,1).reshape(len(ticks),16*rank)
    decay=np.exp(-ticks[:,None]/TICKS/TAUS[None,:])
    carry=np.zeros((16,3166))
    at=[]
    item=item+('-'+mode if mode else '')
    path=work/(item+'-drives.f32')
    peak=0.
    with path.open('wb') as out:
        for f,frame in enumerate(projected):
            response=left@frame.transpose(2,0,1).reshape(16*rank,3166)+decay@carry
            carry=decay[-1,:,None]*carry+np.einsum('rk,rnk->kn',filt[-1],frame)
            assert np.max(abs(response[-1]-carry.sum(axis=0)))<1e-9
            take=-1 if f<nframes-1 else None
            response[:take].astype('<f4').tofile(out)
            peak=max(peak,float(abs(response).max()))
            at.extend((ticks[:take]+steps*f).tolist())
    meta['projectedPeak_mV']=peak
    meta['sites']=len(xy)
    meta['clipSHA256']=hashlib.sha256((DESIGN/'work'/(scene+'.rgb')).read_bytes()).hexdigest()
    assert meta['clipSHA256']==digest
    dump(work/(item+'-movie.json'),dict(file=str(path),id=item,ids=load_cable()['id'].tolist(),
                breaks=[40*j+e for j in range(75) for e in (0.,9.8)],ticks=at,dt=.5,meta=meta))
    print('drive',item,len(at),meta,round(time.monotonic()-t0,1),'s',flush=True)

def neural(item,refine,web,reuse=False):
    cmd=json.loads((work/(item+'-movie.json')).read_text())
    def run(dt):
        f=work/(item+'-trial.json')
        out=work/(item+'-events.json')
        dump(f,{**cmd,'dt':dt})
        subprocess.run(['node',str(HERE/'movie.cjs'),str(ASSETS),str(f),str(out)],check=True)
        return json.loads(out.read_text())
    if reuse:
        original=json.loads((web/(item+'-film.json')).read_text())
        assert original['meta']==cmd['meta'] and original['dt']==.5
    else:
        original=run(.5)
        original['meta']=cmd['meta']
    if refine:
        fine=run(.25)
        def counts(m):
            v=np.zeros((1448,75),dtype=int)
            for i,*times in m['events']:
                v[i]=np.bincount(np.array(times)//4000,minlength=75)
            return v
        a,b=counts(original),counts(fine)
        original['refine']={k:fine[k] for k in ['dt','spikes','active']}
        original['refine'].update(changedCells=int(np.count_nonzero((a-b).sum(axis=1))),
                         changedBins=int(np.count_nonzero(a-b)),sumAbs=int(abs(a-b).sum()))
    dump(web/(item+'-film.json'),original)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--ids',nargs='+',default=list(candidates))
    parser.add_argument('--geometry',action='store_true')
    parser.add_argument('--motion',action='store_true')
    parser.add_argument('--rerun',action='store_true')
    parser.add_argument('--refine',action='store_true')
    parser.add_argument('--check-step',action='store_true')
    encoder=parser.add_mutually_exclusive_group()
    encoder.add_argument('--binary',dest='mode',action='store_const',const='binary',default='')
    encoder.add_argument('--matched',dest='mode',action='store_const',const='matched')
    parser.add_argument('--web',type=Path,default=HERE/'web')
    args=parser.parse_args()
    args.web.mkdir(exist_ok=True,parents=True)
    for item in args.ids:
        d=next(q for q in SPEC['designs'] if q['id']==item)
        if args.geometry:geometry(d)
        if args.motion:drives(item,d,args.mode)
        if args.motion or args.rerun or args.check_step:
            neural(item+('-'+args.mode if args.mode else ''),args.refine or args.check_step,args.web,args.check_step)
