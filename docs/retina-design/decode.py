"""Blocked, within-film reconstruction from spikes only. No tuning on test frames."""
from pathlib import Path
import csv, json
import numpy as np
ROOT=Path(__file__).resolve().parent
WEB=ROOT/'neural/web'
if not WEB.exists():WEB=ROOT.parents[1]/'public/assets/retina-design/v1/neural'
OUT=ROOT/'build'
OUT.mkdir(exist_ok=True)
def load(f):
    return json.loads((WEB/f).read_text())

def reference(scene='approach'):
    # Central 30 x 18 camera samples lie within the 270 x 160 µm neural patch.
    # Each output sample is the mean of a 3 x 3 neighborhood, 25 µm on each side.
    rgb=np.fromfile(ROOT/'work'/(scene+'.rgb'),np.uint8).reshape(75,240,240,3)[:,111:129,105:135].astype(float)/255
    l=np.where(rgb<=.04045,rgb/12.92,((rgb+.055)/1.055)**2.4)@np.array([.2126,.7152,.0722])
    return l.reshape(75,6,3,10,3).mean(axis=(2,4)).reshape(75,60)

def axons(item):
    a=np.zeros((75,1448))
    for i,*ts in load(item+'-film.json')['events']:
        np.add.at(a[:,i],np.array(ts,dtype=int)//4000,1)
    return a

def infer(raw,y):
    """Ridge regression in the sample space, one prediction per withheld frame."""
    t=np.arange(75)
    pred=np.zeros_like(y)
    null=np.zeros_like(y)
    for j in range(0,75,15):
        held=(j<=t)&(t<j+15)
        train=(t<j-5)|(t>=j+20)
        assert not np.any(train&held)
        x=raw-raw[train].mean(axis=0)
        z=x[train]
        base=y[train].mean(axis=0)
        null[held]=base
        pred[held]=base
        g=z@z.T
        alpha=np.trace(g)/len(g)
        if alpha>1e-12:
            pred[held]+=x[held]@z.T@np.linalg.solve(g+np.eye(len(g))*alpha,y[train]-base)
    return pred,null
def score(p,n,y):
    # Remove each frame's scalar mean to measure spatial structure separately.
    ac=lambda x:x-x.mean(axis=1,keepdims=True)
    mse=lambda x:np.mean(x**2)
    return 1-mse(p-y)/mse(n-y),1-mse(ac(p-y))/mse(ac(n-y))
def pack(x):
    # Keep unclipped predictions for all scores.
    return np.rint(x*10000).astype(int).tolist()
def run():
    y=reference()
    rows=[]
    film={'reference':pack(y),'cases':[]}
    for m in load('film.json')['movies']:
        a=axons(m['id'])
        assert a.sum()==m['spikes']
        p,base=infer(a,y)
        q,_=infer(a.sum(axis=1,keepdims=True),y)
        whole,spatial=score(p,base,y)
        rate,rateSpatial=score(q,base,y)
        # Fixed offsets are stress controls for temporal alignment, not a p-value.
        controls=[]
        for k in [15,25,35,45,55]:
            off,_=infer(np.roll(a,k,axis=0),y)
            controls.append(score(off,base,y)[1])
        row=dict(id=m['id'],axons=m['active'],spikes=m['spikes'],r2=whole,spatial=spatial,rate=rate,rateSpatial=rateSpatial,shiftSpatial=float(np.median(controls)))
        rows.append(row)
        film['cases'].append(dict(**row,frames=pack(p)))
        print(m['id'],m['active'],*[round(x,4) for x in (whole,spatial,rateSpatial,row['shiftSpatial'])])
    film['baseline']=pack(base)
    for dest in [ROOT/'results',OUT/'results']:
        dest.mkdir(parents=True,exist_ok=True)
        with (dest/'decoder.csv').open('w') as f:
            w=csv.DictWriter(f,fieldnames=list(rows[0]),lineterminator='\n')
            w.writeheader()
            w.writerows(rows)
    (OUT/'data').mkdir(exist_ok=True)
    (OUT/'data/decoder.json').write_text(json.dumps(film,separators=(',',':'))+'\n')

if __name__=='__main__':run()
