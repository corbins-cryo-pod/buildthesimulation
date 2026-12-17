"""Export full arrays' unit-current radial data, electrical transients and checks."""
from search import *
from conductor import LITERATURE
from scipy.integrate import simpson
import hashlib
PUBLIC=ROOT/'build'
DATA=PUBLIC/'data'
DATA.mkdir(parents=True,exist_ok=True)
def sites(d):
    a=SPEC['width']/2-SPEC['edge']
    p=d['pitch']
    x,y=lattice(p,a*1.42).T
    m=(np.abs(x)+p/2<=a)&(np.abs(y)+p/np.sqrt(3)<=a)
    return np.c_[x[m],y[m]]
def dump(f,blocks):
    with open(f,'wb') as out:
        for b in blocks:
            assert np.isfinite(b).all()
            out.write(np.asarray(b,dtype='<f4').tobytes())
    return hashlib.sha256(f.read_bytes()).hexdigest()
def run(pair):
    d,D=pair
    Q=Kernel(d,D)
    pix=Pixel(d,Q.access)
    s=d['id']+'-'+str(D)
    t=pix.lut()
    # 10 samples per µm through the near field, then graded support.
    r=np.r_[np.arange(1200)*.1,np.arange(120,400,.5),np.arange(400,1200,2),np.arange(1200,3010,10)]
    b=Q.potential(r,D)-Q.potential(r,D+70)
    nfl=Q.potential(r,D+156.5)
    # Radial sections are separate, lazy-loaded in the single contact inspector.
    z=np.arange(0,D+171,1.);x=np.arange(0,100.5,.5)
    S=Q.grid(x,z)
    signature=dump(DATA/(s+'.bin'),[t['mean'],t['next'],r,b,nfl])
    # Symmetric asinh coding keeps the cross sections compact from far field through contact edges.
    scales=np.array([.001,.01,.01])[:,None,None]
    compact=np.arcsinh(np.asarray(S,dtype=np.float32)/scales)*1500
    assert np.isfinite(compact).all() and np.abs(compact).max()<32767
    section=DATA/(s+'-section.bin')
    np.rint(compact).astype('<i2').tofile(section)
    sigsection=hashlib.sha256(section.read_bytes()).hexdigest()
    out=project(d,D,[d],refine=1.,size=17,radius=830.,harmonics=9,wave=True)[0]
    ticks=np.round(np.arange(0,40.01,.1),2)
    t0=np.nextafter(9.8,0.)
    ticks=np.r_[ticks[:98],t0,ticks[98:]]
    sweeps=[]
    for level in [1.,2.,3.]:
        history=[]
        residual=0.
        for i in range(18):
            stat=pix.step(level,residual)
            item={k:float(v) for k,v in stat.items()}
            item['initial']=float(residual)
            item['density']=item['charge']*100/min(pix.active_area,pix.return_area)
            if i in [0,1,17]:
                item['index']=i+1
                trace=pix.trace(level,residual,ticks,details=True)
                for k in ['current','stored','terminal']:
                    item[k+'Trace']=np.round(trace[k],7).tolist()
                item['onAxis']=float(b[0]*stat['mean'])
                history.append(item)
            residual=stat['next']
        sweeps.append(history)
    (DATA/(s+'-trace.json')).write_text(json.dumps(sweeps,separators=(',',':'))+'\n')
    extra={
        'id':d['id'],'n':len(sites(d)),'z':len(z),'x':len(x),'nr':len(r),'ne':t['ne'],'nv':t['nv'],
        'vmax':t['vmax'],'emax':t['emax'],'area':pix.area,'Ca':pix.Ca,'Cr':pix.Cr,'nodes':Q.check['n'],
        'kcl':Q.check['residual_L2'],'digest':signature,'section':sigsection,
        'peak_drop':float(b[0]*pix.step(2)['peak']),'average_drop':float(b[0]*pix.step(2)['mean']),
        'response':float(b[0]),'mutual':float(Q.mutual(d['pitch'])/Q.access),
        'near':float(b[np.where(r==d['pitch'])[0][0]]/b[0])
    }
    print(s,round(out['score'],4),round(extra['average_drop'],2),flush=True)
    return {**extra,**out}

if __name__=='__main__':
    with Pool(int(os.getenv('WORKERS',2))) as pool:
        rows=pool.map(run,itertools.product(SPEC['designs'],SPEC['gaps']),chunksize=1)
    summary=[]
    for d in SPEC['designs']:
        rec=[v for v in rows if v['id']==d['id'] and v['D'] in TRAIN]
        item=aggregate(d,rec)
        item['n']=rec[0]['n']
        item['clearance']=d['pitch']*.5-.85-d['outer']
        summary.append(item)
    summary.sort(key=lambda x:-x['robust'])
    (DATA/'index.json').write_text(json.dumps(dict(spec=SPEC,cases=rows,summary=summary),separators=(',',':'))+'\n')
    write('comparison.csv',summary)
    write('gratings.csv',[{k:v for k,v in r.items() if not isinstance(v,list)} for r in rows])
    print('Saved',len(rows),'full-resolution cases.')
