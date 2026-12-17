"""Explore the dependence of the fixed decoder result on blocks, time and shrinkage.

Uses only the distributed predictions and event addresses for the inputs other
than the local linear camera reference reconstructed by clips.py.
"""
import csv, itertools
from collections import Counter
import numpy as np
from decode import ROOT, load, reference, axons, infer, score

def split(n,width,margin):
    # A different fold construction than the vector masks used by infer().
    for start in range(0,n,width):
        held=np.arange(start,min(n,start+width))
        left=np.arange(max(0,start-margin))
        right=np.arange(min(n,start+width+margin),n)
        train=np.r_[left,right]
        assert len(train)>0 and np.min(abs(train[:,None]-held))>margin
        yield train,held

def predict(x,y,width,margin,scale):
    # Cross-check the sample-space inverse via the SVD of the spike matrix.
    p=np.zeros_like(y)
    b=np.zeros_like(y)
    count=np.zeros(len(y),int)
    for train,held in split(len(y),width,margin):
        mu=x[train].mean(axis=0)
        z=x[train]-mu
        b[held]=y[train].mean(axis=0)
        p[held]=b[held]
        count[held]+=1
        if not np.any(z):continue
        active=np.any(z!=0,axis=0)
        u,s,vt=np.linalg.svd(z[:,active],full_matrices=False)
        reg=scale*(s@s)/len(train)
        proj=(x[held]-mu)[:,active]@vt.T
        p[held]+=(proj*(s/(s*s+reg)))@u.T@(y[train]-b[held[0]])
    assert np.all(count==1)
    return p,b

def main():
    m=load('film.json')['movies']
    allinputs={v['id']:axons(v['id']) for v in m}
    y=reference()
    rows=[]
    positions=Counter()
    agreement=0.
    for width,margin,scale in itertools.product([5,15,25],[0,5,10],[.1,1.,10.]):
        group=[]
        for name,x in allinputs.items():
            p,b=predict(x,y,width,margin,scale)
            if (width,margin,scale)==(15,5,1):
                pp,bb=infer(x,y)
                agreement=max(agreement,np.max(abs(p-pp)),np.max(abs(b-bb)))
                assert agreement<1e-10
            brightness,detail=score(p,b,y)
            group.append(dict(block_frames=width,margin_frames=margin,penalty_scale=scale,
                              trial=name,full=brightness,detail=detail))
        peak=max(row['detail'] for row in group)
        for r in group:
            r['first']=int(r['detail']==peak)
            if r['first']:positions[r['trial']]+=1
        rows.extend(group)
    with (ROOT/'results/decoder-sensitivity.csv').open('w') as f:
        out=csv.DictWriter(f,fieldnames=list(rows[0]),lineterminator='\n')
        out.writeheader()
        out.writerows(rows)
    print('Maximum reference disagreement',agreement)
    print('First by spatial score, including ties',positions)
    for name in allinputs:
        v=[r['detail'] for r in rows if r['trial']==name]
        print(name, 'positive',sum(q>0 for q in v),'range',min(v),np.median(v),max(v))

if __name__=='__main__':main()
