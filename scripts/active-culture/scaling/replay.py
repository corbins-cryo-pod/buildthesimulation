"""Replay frozen settings for selected groups under changes to network and mesh."""
from pathlib import Path
import csv,json,sys,subprocess,hashlib
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'address'))
from freeze import weights
first=[(9081,1,1,13),(228,6,1,15),(2017,9,0,14),(9582,14,1,15),(2489,21,3,13),(1765,26,3,14)]
second=[(9081,1,0,15),*first[1:5],(1765,26,3,-14),(873,30,1,18)]
cases=[('mesh',second,'sheath',5),('refit',second,'sheath',2.5),('back',second,'sparse',2.5),
       ('original',first,'sparse',2.5),('restore',first,'sheath',2.5),('coarse',first,'sparse',5)]
def read(folder,slug):
    links,inh,tx,full,active=map(int,(folder/(slug+'.txt')).read_text().split())
    with (folder/(slug+'.csv')).open()as f:
        events=[list(map(int,r))for r in list(csv.reader(f))[1:]]
    assert full==sum(e[-1]for e in events)
    assert active==sum(max(e[1],*e[3:6])>0 for e in events)
    return dict(events=events,tx=tx,links=links,inh=inh)
def exact(r,want):
    complete={e[0]for e in r['events']if e[7]}
    active={e[0]for e in r['events']if max(e[1],*e[3:6])>0}
    return active==complete==set(want)
def encode(v):
    w=np.rint(v*640).astype('<i2')
    assert np.max(abs(w/640.-v))<1e-8
    return 'v'+hashlib.sha256(w.tobytes()).hexdigest()[:20]
def compute(root,t,key,stage,h,inputs,tag,reference=False):
    dest=t/f'{key}-{stage}-{h:g}'
    if reference:dest=dest/'ref'
    plan=t/(tag+'.plan')
    with plan.open('w')as f:
        for code,v in inputs.items():
            if not (dest/(code+'.csv')).exists():print(code,*[f'{x:.9f}' for x in v],file=f)
    if plan.stat().st_size:
        basis=root/key/f'basis-{0 if key=="plate" else 20}-{h:g}'
        subprocess.run([t/('reference'if reference else'network'),root/key/stage,basis,plan,dest],check=True)
    return {id:read(dest,id)for id in inputs}
def play(root,t,case,verify=False):
    key,templates,stage,h=case
    bank=[dict(cell=i,weights=(level*weights(j,f)/40).tolist()) for i,j,f,level in templates]
    v=[sum((np.array(r['weights'])for j,r in enumerate(bank)if q>>j&1),np.zeros(32))for q in range(1<<len(bank))]
    assert max(max(abs(x))for x in v)<=.5000001
    inputs={encode(x):x for x in v}
    out=compute(root,t,'quad',stage,h,inputs,key)
    success=[];records=[]
    for q,x in enumerate(v):
        r=out[encode(x)]
        ok=exact(r,[a['cell']for i,a in enumerate(bank)if q>>i&1])
        success.append(ok)
        records.append([int(ok),r['tx'],r['events']])
    valid=[q for q in range(len(v))if all(o for i,o in enumerate(success)if q&i==i)]
    print('RESULT',key,sum(success),len(v),max(m.bit_count()for m in valid),flush=True)
    data=dict(bank=bank,records=records,valid=valid,stage=stage,grid=h,links=r['links'],inh=r['inh'])
    (t/(key+'.json')).write_text(json.dumps(data,separators=(',',':'))+'\n')
    if verify:
        tests=[v[0],v[-1],next((x for x,ok in zip(v,success)if not ok),v[1])]
        check=compute(root,t,'quad',stage,h,{encode(x):x for x in tests},key+'-audit',True)
        assert all(r==out[id]for id,r in check.items())
        print('MATCH',key,len(check),flush=True)
if __name__=='__main__':
    root=Path(sys.argv[1]);t=Path(sys.argv[2])
    for c in cases:
        if len(sys.argv)==3 or c[0] in sys.argv[3:] or '--audit'in sys.argv:
            play(root,t,c,'--audit'in sys.argv)
