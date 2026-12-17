"""Test a fixed P40 decoder trained on one clip against three other scenes."""
from camera import DESIGN, SPEC, D, drives, neural
from decode import reference, axons, score, infer
import argparse, csv, json
import numpy as np

ROOT=DESIGN/'results/transfer'
ROOT.mkdir(exist_ok=True,parents=True)
SCENES={
    'clockwork':'270fa294c3ae9e9db1d7509e3a90f5777ab01198f1cbde851842fc26ea2dee9f',
    'kitten':'e853004627ff9c54c9c9a6e9c649cb282216565b4a22807f4d45a0af50bdd211',
    'rush-hour':'6bed3408ed8990c26b7a7ee5ab5297691af59c07c0baea2de890c9654a96d000'
}

def run(scene):
    design=next(d for d in SPEC['designs'] if d['id']=='P40')
    drives('P40',design,scene,scene=scene,digest=SCENES[scene])
    neural('P40-'+scene,True,ROOT)

def fixed(x,y):
    # Only fish frames contribute to the parameters and to the intercept.
    mu=x.mean(axis=0)
    z=x-mu
    base=y.mean(axis=0)
    g=z@z.T
    beta=z.T@np.linalg.solve(g+np.eye(len(g))*np.trace(g)/len(g),y-base)
    return lambda a:base+(a-mu)@beta

def report():
    training=reference()
    spikes=axons('P40-matched')
    model=fixed(spikes,training)
    pooled=fixed(spikes.sum(axis=1,keepdims=True),training)
    base=np.broadcast_to(training.mean(axis=0),training.shape)
    rows=[]
    for scene,sha in SCENES.items():
        trial=json.loads((ROOT/('P40-'+scene+'-film.json')).read_text())
        assert sha==trial['meta']['clipSHA256']
        x=np.zeros_like(spikes)
        for i,*ts in trial['events']:
            np.add.at(x[:,i],np.array(ts,dtype=int)//4000,1)
        assert x.sum()==trial['spikes']
        field=list(csv.DictReader((ROOT/(scene+'-field.csv')).open()))
        assert len(field)==75 and all(v['clip']==scene and v['id']=='P40' for v in field)
        y=reference(scene)
        z=model(x)
        a,b=score(z,base,y)
        c,d=score(pooled(x.sum(axis=1,keepdims=True)),base,y)
        q,r=score(*infer(x,y),y)
        rows.append(dict(scene=scene,spikes=trial['spikes'],active=trial['active'],
                         cells_at_bound=trial['clipped'],shortfall_frames=sum(int(v['clipped']) for v in field),
                         test_full=a,test_detail=b,pooled_full=c,pooled_detail=d,refit_full=q,refit_detail=r))
        print(rows[-1])
    data=DESIGN/'build/data'
    data.mkdir(parents=True,exist_ok=True)
    (data/'transfer.json').write_text(json.dumps(rows,separators=(',',':'))+'\n')
    with (ROOT/'transfer.csv').open('w') as f:
        out=csv.DictWriter(f,fieldnames=list(rows[0]),lineterminator='\n')
        out.writeheader()
        out.writerows(rows)

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--run',choices=list(SCENES))
    args=p.parse_args()
    if args.run:run(args.run)
    else:report()
