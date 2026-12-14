"""Derive frozen single-cell calibrations. Search all binary groups without
assuming success or failure of unmeasured individual requests."""
import sys,json,itertools,csv,subprocess
from pathlib import Path
from collections import defaultdict
import numpy as np
from replay import compute,weights,exact,encode
order=['plate','narrow','broad','quad']
def profiles(key):
    configs=[];table={}
    for mode,n in [('spaced',i)for i in [4,8,16,32]]+[('shared',i)for i in [4,8,16]]:
        gap=32//n;row=n//4 if key=='quad' else n
        W=np.zeros((n,32))
        for i in range(n):
            if mode=='spaced':W[i,i*gap+(3 if n==4 else gap-1)]=1.
            else:W[i,i*gap:(i+1)*gap]=1/gap
        assert np.all(W.sum(1)==1) and np.linalg.matrix_rank(W)==n
        patterns=[]
        for j in range(n):
            for k in [0]+([1,2] if j%row<row-1 else [])+([3,4,5]if 0<j%row<row-1 else []):
                sig=tuple(weights(j+1,k)[:n]@W)
                idx=table.setdefault(sig,len(table))
                patterns.append([idx,j+1,k])
        configs.append(dict(mode=mode,n=n,patterns=patterns,drivers=W.tolist()))
    return list(table),configs
def calibrate(root,t,key,refit):
    p=t/('refit' if refit else key);p.mkdir(exist_ok=True)
    stage='clear' if key=='plate' else 'sheath' if refit else 'sparse'
    library,configs=profiles(key)
    with (p/'library.txt').open('w')as f:
        for i,v in enumerate(library):print(i,0,*v,file=f)
    if not (p/'screen.csv').exists():
        subprocess.run([t/'screen',root/key/stage,root/key/('basis-0-2.5'if key=='plate' else 'basis-20-2.5'),p/'screen.tmp',p/'library.txt'],check=True)
        (p/'screen.tmp').replace(p/'screen.csv')
    rows=defaultdict(list)
    with (p/'screen.csv').open()as f:
        for r in csv.DictReader(f):rows[int(r['pattern'])].append((int(r['level']),int(r['single'])))
    assert len(rows)==len(library)
    if refit:configs=[configs[3]]
    for a in configs:
        choices={}
        for idx,j,k in a['patterns']:
            for (c,_),pairs in itertools.groupby(rows[idx],key=lambda z:(z[1],z[0]>0)):
                if not c:continue
                levels=[x for x,_ in pairs];span=len(levels)
                assert abs(levels[-1])-abs(levels[0])+1==span
                level=levels[(span-1)//2]
                w=np.array(library[idx])*level/40.
                score=(span,-int(np.count_nonzero(w)),-float(w@w))
                entry=dict(cell=c,driver=j,kind=k,span=span,level=level,weights=w.tolist())
                if c not in choices or score>choices[c][0]:choices[c]=score,entry
        bank=sorted((v for _,v in choices.values()),key=lambda x:(x['driver'],x['cell']))
        a.update(bank=bank,valid=[],limited=[],scores={})
    return p,stage,configs
def earlier(key):
    if key not in ('narrow','broad'):return {}
    old=json.load(open('public/models/cortex/validation/culture/address/study.json'))
    out={}
    for i,r in enumerate(old['results']if key=='narrow' else old['broad']):
        v=vector(old['bank'],i)if key=='narrow' else np.array(r['weights'])
        out[encode(v)]=dict(weights=v.tolist(),**{k:r[k]for k in ['events','tx','links','inh']})
    return out
def vector(bank,m):
    return sum((np.array(r['weights'])for i,r in enumerate(bank)if m>>i&1),np.zeros(32))
def parents(mask):
    part=mask
    while part:
        bit=part&-part
        yield mask^bit
        part-=bit
def run(root,t,key,refit=False):
    p,stage,configs=calibrate(root,t,key,refit)
    prev=earlier(key);results={}
    for size in range(1+max(len(a['bank']) for a in configs)):
        todo=[];inputs={}
        for a in configs:
            b=a['bank']
            for m in range(1<<len(b)):
                if m.bit_count()!=size or any(q not in a['valid']for q in parents(m)):continue
                v=vector(b,m)
                if abs(v).max()*(32/a['n']if a['mode']=='shared' else 1)>.50000001:
                    a['limited'].append(m);continue
                code=encode(v);inputs[code]=v
                todo.append((a,m,code,[r['cell']for i,r in enumerate(b)if m>>i&1]))
        if not todo:break
        jobs={k:v for k,v in inputs.items() if k not in prev and k not in results}
        raw=compute(root,t,key,stage,2.5,jobs,p.name+'-wave'+str(size))
        for a,m,id,want in todo:
            if id not in results:
                r=prev[id]if id in prev else dict(**raw[id],weights=inputs[id].tolist())
                results[id]=dict(**r,prior=id in prev)
            assert np.max(np.abs(inputs[id]-results[id]['weights']))<1.e-8
            a['scores'][m]=id
            if exact(results[id],want):a['valid'].append(m)
        print('PASS',key,size,*[sum(m.bit_count()==size for m in a['valid'])for a in configs],flush=True)
    (p/'done.json').write_text(json.dumps(dict(key=key,stage=stage,configs=configs,events=results),separators=(',',':'))+'\n')
    print('DONE',key,len(results))
if __name__=='__main__':
    root,t=map(Path,sys.argv[1:3])
    for name in sys.argv[3:]:run(root,t,'quad' if name=='refit' else name,name=='refit')
