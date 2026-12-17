"""Translate the projected C relative to the fixed array and cell geometry.

The 14 µm displacement is half the S28 pitch and is constant for all designs.
Run after letters.py for a verification of the centered, equal-light pair.
"""
from pathlib import Path
import sys
sys.dont_write_bytecode=True
from run import HERE, ASSETS, SPEC, Pixel, polarize, knots, load_cable, project, make_request
from conductor import Kernel
from letters import STROKE, BLUR, mask
from scipy.ndimage import map_coordinates
from itertools import product
import argparse, csv, json, math, tempfile, subprocess
import numpy as np

D=47
RADIUS=14.
OFFSETS=[(0.,0.)]+[(RADIUS*math.cos(t*math.pi/3),RADIUS*math.sin(t*math.pi/3)) for t in range(6)]

def projected(d,scale=.5,order=20):
    p=d['pitch']
    a,b=d['r']+1,d['inner']-1
    m=mask(scale)
    uv,w=np.polynomial.legendre.leggauss(order)
    r=np.sqrt(a*a+(b*b-a*a)*.5*(uv+1))
    angle=np.arange(8*order)*(np.pi/(4*order))
    dx=r[:,None]*np.cos(angle)
    dy=r[:,None]*np.sin(angle)
    limit=STROKE*2.5+BLUR*6+b+RADIUS
    n=math.ceil(1.+limit*2/(p*math.sqrt(3)))
    xy=[];light=[]
    for i,j in product(range(-n,n+1),repeat=2):
        x,y=(i+.5*(j%2))*p,j*math.sqrt(3)/2*p
        if math.hypot(x,y)>limit:continue
        v=[]
        for tx,ty in OFFSETS:
            pair=[]
            for sign in (1,-1):
                yy=(y-ty)*sign
                xx=(x-tx)*sign
                q=map_coordinates(m,((yy+dy)/scale+len(m)/2-.5,
                                     (xx+dx)/scale+len(m)/2-.5),order=1,mode='constant',cval=0.)
                pair.append(round(float(.5*w@q.mean(axis=1)),10))
            v.append(pair)
        xy.append([x,y]);light.append(v)
    return np.array(xy),np.array(light)

def simulate(d,record,cable,proc,tmp):
    xy,light=projected(d)
    k=Kernel(d,D)
    pixel=Pixel(d,k.access)
    coeff=np.stack([project(k,D,cable,x,y) for x,y in xy])
    cmd=knots('disk')
    rows=[]
    for i,(tx,ty) in enumerate(OFFSETS):
        counts=[];clips=[];areas=[]
        for j,name in enumerate(('right','left')):
            f=light[:,i,j]
            v=polarize(pixel,coeff,f[:,None],cmd)
            expanded=np.zeros((len(v),cable['n']),dtype='<f4')
            expanded[:,cable['id']]=v
            expanded.tofile(tmp)
            r=make_request(proc,dict(**cmd,path=str(tmp),paths=['all'],dt=.5))
            a=np.zeros(1448,int)
            for row in r['events']['all']:
                a[row[0]]=len(row)-1
            if i==0:
                expected=np.zeros(1448,int)
                for ix,v in record[name]['rows']:expected[ix]=v
                assert np.array_equal(expected,a)
            counts.append(a); clips.append(r['summary']['all']['clipped'])
            areas.append(round(float(f.sum()*pixel.area),4))
        a,b=counts
        n=np.count_nonzero(a+b)
        overlap=np.count_nonzero(a*b)
        row=[d['id'],D,round(tx,6),round(ty,6),*areas,*clips,int(a.sum()),int(b.sum()),
             np.count_nonzero(a),np.count_nonzero(b),n,overlap,np.count_nonzero(a-b)]
        rows.append(row)
        print(*row,flush=True)
    return rows

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--web',type=Path,default=HERE/'web')
    args=cli.parse_args()
    reports=json.loads((args.web/'letters.json').read_text())
    cable=load_cable()
    with tempfile.TemporaryDirectory() as tmp:
        cmd=['node',str(HERE/'trial.cjs'),str(ASSETS)]
        proc=subprocess.Popen(cmd,text=True,stdin=subprocess.PIPE,stdout=subprocess.PIPE)
        assert len(json.loads(proc.stdout.readline())['axons'])==1448
        try:
            with (HERE/'alignment.csv').open('w',newline='') as f:
                writer=csv.writer(f,lineterminator='\n')
                writer.writerow(['id','base_to_inl_um','dx_um','dy_um','exposed_right_um2','exposed_left_um2',
                                 'clipped_right','clipped_left','spikes_right','spikes_left','active_right',
                                 'active_left','active_union','active_intersection','axons_with_different_counts'])
                for d in sorted(SPEC['designs'],key=lambda x:x['id']!='S28'):
                    ref=reports['cases'][d['id']+'-'+str(D)]
                    writer.writerows(simulate(d,ref,cable,proc,Path(tmp)/'v.bin'))
                    f.flush()
        finally:
            proc.stdin.close()
            if proc.wait()!=0:raise RuntimeError('Node simulation failed')
