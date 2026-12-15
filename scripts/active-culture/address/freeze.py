"""Select isolated responses without consulting any joint network tests."""
from pathlib import Path
import numpy as np
import csv, json, sys, itertools, hashlib
def weights(pad,kind):
    w=np.zeros(32)
    for dx,a in [[(0,1)],[(0,1),(1,1)],[(0,1),(1,-1)],[(-1,.5),(0,1),(1,.5)],[(-1,-.5),(0,1),(1,-.5)],[(-1,1),(1,-1)]][kind]:
        w[pad-1+dx]=a
    return w
def commands(path):
    rows=list(csv.DictReader(path.open()))
    candidates={}
    for (_,sign),group in itertools.groupby(rows,lambda r:(r['pattern'],np.sign(int(r['level'])))):
        for cell,seq in itertools.groupby(group,lambda r:int(r['single'])):
            rr=list(seq)
            if not cell:continue
            low,high=abs(int(rr[0]['level'])),abs(int(rr[-1]['level']))
            assert high-low+1==len(rr)
            r=rr[(len(rr)-1)//2]
            k,p,level=int(r['kind']),int(r['pad']),int(r['level'])
            w=weights(p,k)*level/40.
            # Prefer a long tested interval, fewer active pads, then less
            # squared drive. Stable iteration order resolves exact ties.
            score=(len(rr),-int(np.count_nonzero(w)),-float(w@w))
            info=dict(cell=cell,pad=p,kind=k,level=level,lo=low,hi=high,weights=w.tolist())
            if cell not in candidates or score>candidates[cell][0]:candidates[cell]=(score,info)
    return sorted([b for a,b in candidates.values()],key=lambda c:(c['pad'],c['cell']))
def line(name,values):
    if abs(values).max()>.500001:raise ValueError('shared-pad limit '+name)
    return name+' '+' '.join(f'{a:.6f}' for a in values)+'\n'
def make(root,key,source,stem,all_masks):
    bank=commands(root/source)
    n=len(bank);print(stem,n,flush=True)
    assert n>0
    for r in bank: print({k:v for k,v in r.items() if k!='weights'},flush=True)
    table=np.array([x['weights'] for x in bank])
    masks=[0]+[2**i for i in range(n)]
    if all_masks:
        if n!=8:raise ValueError("unexpected size for the frozen study")
        masks+=sorted([i for i in range(1<<n) if i.bit_count()>=2],key=lambda i:(i.bit_count(),i))
    plan=[];nearest=[];xyz=np.fromfile(root/'somas.bin','<f4').reshape(-1,3)
    for cmd in bank:
        z=xyz[cmd['cell']-1,2]
        cmd['nearest']=int(np.argmin(np.abs(85+10*np.arange(32)-z)))+1
        peak=np.zeros(32);peak[cmd['nearest']-1]=.5
        nearest.append(line('b'+str(cmd['cell']),peak))
    for m in masks:
        mask=np.array([bool((m>>j)&1) for j in range(n)])
        v=mask@table
        plan.append(line('m'+str(m),v))
    data=''.join(plan)
    j=dict(key=key,bank=bank,masks=masks,screen=source,sha256=hashlib.sha256(data.encode()).hexdigest())
    (root/(stem+'.json')).write_text(json.dumps(j,indent=2)+'\n')
    (root/(stem+'.plan')).write_text(data)
    (root/(stem+'-single.plan')).write_text(''.join(plan[1:1+n]))
    (root/(stem+'-nearest.plan')).write_text(''.join(nearest))
if __name__=='__main__':
    root=Path(sys.argv[1])
    if len(sys.argv)==2:make(root,'narrow','screen20.csv','narrow',True)
    else:make(root,sys.argv[2],sys.argv[3],sys.argv[4],False)
