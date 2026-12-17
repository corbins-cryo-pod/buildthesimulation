"""Challenge the local network with reflected and rotated Landolt C stimuli.

python letters.py --resume
Uses the same electrode and retinal solvers as run.py. A projected C differs
from the matched-disk test by its mask and a 7.5 µm Gaussian blur.
"""
from pathlib import Path
import sys
sys.dont_write_bytecode=True
from run import (HERE, ASSETS, SPEC, Pixel, TICKS, polarize, knots, load_cable, project, make_request, dump)
from conductor import Kernel
import argparse, csv, json, math, tempfile, subprocess
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from itertools import combinations

STROKE=24.
BLUR=7.5
DIRECTIONS=('right','up','left','down')

def mask(scale):
    # The image grid has a corner at the origin, so the gap edges at ±12 µm
    # fall exactly on grid lines at either resolution. Average over drive area.
    n=int(240/scale)
    q=(np.arange(n)+.5-n/2)*scale
    x,y=np.meshgrid(q,q)
    r=x*x+y*y
    stroke=(r<=(2.5*STROKE)**2)&(r>=(1.5*STROKE)**2)&((x<=0)|(abs(y)>=.5*STROKE))
    return gaussian_filter(stroke.astype(float),sigma=BLUR/scale,mode='constant',truncate=6.)

def optics(d,scale=.5,order=20):
    p=d['pitch']
    a,b=d['r']+1,d['inner']-1
    m=mask(scale)
    # Gauss integration in r², periodic quadrature in azimuth.
    uv,w=np.polynomial.legendre.leggauss(order)
    r=np.sqrt(a*a+(b*b-a*a)*.5*(uv+1))
    angle=np.arange(8*order)*(np.pi/(4*order))
    dx=r[:,None]*np.cos(angle)
    dy=r[:,None]*np.sin(angle)
    limit=STROKE*2.5+BLUR*6+b
    n=math.ceil(1.+limit*2/(p*math.sqrt(3)))
    xy=[];light=[]
    for j in range(-n,n+1):
        for i in range(-n,n+1):
            x,y=(i+.5*(j%2))*p,j*math.sqrt(3)/2*p
            if math.hypot(x,y)>limit:continue
            v=[]
            for xx,yy in ((x,y),(y,-x),(-x,-y),(-y,x)):
                q=map_coordinates(m,((abs(yy)+dy)/scale+len(m)/2-.5,
                                     (xx+dx)/scale+len(m)/2-.5),
                                  order=1,mode='constant',cval=0.)
                v.append(round(float(.5*w@q.mean(axis=1)),10))
            xy.append([x,y]);light.append(v)
    xy=np.array(xy);light=np.array(light)
    if abs(light[:,0].sum()-light[:,2].sum())>1.e-7 or abs(light[:,1].sum()-light[:,3].sum())>1.e-7:
        raise AssertionError('Reflected-aperture asymmetry')
    return xy,light

def solve(cable,d,g,xy,levels,proc,tmp):
    k=Kernel(d,g)
    p=Pixel(d,k.access)
    coeff=np.stack([project(k,g,cable,x,y) for x,y in xy])
    cmd=knots('disk')
    result={}
    for j,name in enumerate(DIRECTIONS):
        v=polarize(p,coeff,levels[:,j:j+1],cmd)
        out=np.zeros((len(v),cable['n']),dtype='<f4')
        out[:,cable['id']]=v
        out.tofile(tmp)
        trial=make_request(proc,dict(**cmd,path=str(tmp),paths=['all'],dt=.5))
        counts=np.zeros(1448,np.int32)
        for row in trial['events']['all']:counts[row[0]]=len(row)-1
        points=np.flatnonzero(counts)
        q=trial['summary']['all']
        result[name]=dict(active=q['active'],spikes=q['spikes'],clipped=q['clipped'],peak=trial['peak'],
                          area=round(p.area*levels[:,j].sum(),4),rows=[[int(i),int(counts[i])] for i in points])
    print(d['id'],g,*[r['active'] for r in result.values()],flush=True)
    return result

def collect(args):
    cache=args.out
    cache.mkdir(parents=True,exist_ok=True)
    cable=load_cable()
    with tempfile.TemporaryDirectory() as tmp:
        proc=subprocess.Popen(['node',str(HERE/'trial.cjs'),str(ASSETS)],text=True,stdin=subprocess.PIPE,stdout=subprocess.PIPE)
        assert len(json.loads(proc.stdout.readline())['axons'])==1448
        try:
            for d in SPEC['designs']:
                label=d['id']
                if args.ids and label not in args.ids:continue
                xy,light=optics(d)
                x1,l1=optics(d,scale=.25,order=32)
                assert np.allclose(xy,x1)
                error=float(np.max(abs(light-l1)))
                for g in (args.gaps or [47,37,57,70]):
                    path=cache/f'{label}-{g}.json'
                    if args.resume and path.exists() and json.loads(path.read_text())['design']==d:continue
                    trial=solve(cable,d,g,xy,light,proc,Path(tmp)/'trial.bin')
                    dump(path,dict(design=d,gap=g,data=trial,maximumApertureDifference=error))
        finally:
            proc.stdin.close()
            if proc.wait()!=0:raise RuntimeError('Node simulation failed')

def output(args):
    result={'stroke':STROKE,'blur':BLUR,'cases':{},'opticalRefinement':{}}
    rows=[['id','base_to_inl_um','a','b','exposed_um2_a','exposed_um2_b','spikes_a','spikes_b',
           'clipped_a','clipped_b','active_a','active_b','union','intersection','jaccard','different_counts']]
    for d in SPEC['designs']:
        for gap in SPEC['gaps']:
            key=f"{d['id']}-{gap}"
            record=json.loads((args.out/(key+'.json')).read_text())
            assert record['design']==d and record['gap']==gap
            result['opticalRefinement'][d['id']]=record['maximumApertureDifference']
            c=record['data']
            result['cases'][key]=c
            for a,b in combinations(DIRECTIONS,2):
                left,right=c[a],c[b]
                A,B=dict(left['rows']),dict(right['rows'])
                union=A.keys()|B.keys()
                overlap=A.keys()&B.keys()
                changed=sum(A.get(i,0)!=B.get(i,0) for i in union)
                rows.append([d['id'],gap,a,b,left['area'],right['area'],left['spikes'],right['spikes'],
                             left['clipped'],right['clipped'],len(A),len(B),len(union),len(overlap),
                             round(len(overlap)/len(union),6) if union else '',changed])
    dump(args.web/'letters.json',result)
    with (args.web/'letters.csv').open('w',newline='') as f:
        csv.writer(f,lineterminator='\n').writerows(rows)

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--ids',nargs='+')
    cli.add_argument('--gaps',nargs='+',type=int)
    cli.add_argument('--out',type=Path,default=HERE/'work/letters')
    cli.add_argument('--web',type=Path,default=HERE/'web')
    cli.add_argument('--resume',action='store_true')
    cli.add_argument('--export',action='store_true')
    args=cli.parse_args()
    if not args.export:collect(args)
    if not args.ids and not args.gaps:output(args)
