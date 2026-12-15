"""Reassign only onset slots in the frozen timing study."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'timing'))
from plans import command, seeds, np
def baseline(previous,n):
    src='extended' if n==5000 else 'guard'
    tag='guard_5000_5_100' if n==5000 else 'guard_1000_4_100'
    line,=[l for l in (previous/(src+'.txt')).read_text().splitlines() if l.startswith(tag+' ')]
    x=line.split()
    ids=np.array(x[4::3],int)-1;slot=np.array(x[5::3],int);amp=np.array(x[6::3],float)
    assert len(ids)==n and np.all(amp>=0) and np.array_equal(slot,np.arange(n)%int(x[1]))
    return ids,slot,amp
def save(path,rows):
    plan=''.join(rows)
    if path.exists() and path.read_text()==plan:return
    if path.exists() and list(path.parent.glob('mute*.csv')):raise ValueError('use a fresh work directory')
    path.write_text(plan)
def generate(src,work,seed):
    p=work/str(seed);p.mkdir(exist_ok=True,parents=True)
    dense=baseline(src/str(seed),5000)
    sparse=baseline(src/str(seed),1000)
    assert np.array_equal(dense[0][:1000],sparse[0])
    ids,slot,a=dense
    rows=[]
    for rot in range(1,5):
        rows.append(command(f'on{rot}',ids,(slot-rot)%5,a))
        rows.append(command(f'off{rot}',ids,(slot-rot)%5,a,100,False))
    save(p/'rotate.txt',rows)
    rows=[]
    for gap in (50,150):
        rows.append(command('gap'+str(gap),ids,slot,a,gap))
    save(p/'spacing.txt',rows)
    # Sampling is independent of event labels. Match the same five cells at both
    # loads, one per dense slot and at least one per four-group slot.
    rng=np.random.default_rng(seed+777)
    ranks=[int(rng.choice(np.arange(j,1000,20))) for j in range(5)]
    print(seed,[(len(aa),int((aa==0).sum())) for ii,ss,aa in (dense,sparse)],ranks,flush=True)
    assert len(set(ranks))==5 and all(aa[i]>0 for ii,ss,aa in (dense,sparse) for i in ranks)
    rows=[]
    for n,(ii,ss,aa) in [(1000,sparse),(5000,dense)]:
        for j,rank in enumerate(ranks):
            b=aa.copy();b[rank]=0
            rows.append(command(f'mute{n}_{j}',ii,ss,b))
    # Matched source removals with release disabled, including the same returns.
    disconnected=[]
    for line in rows:
        v=line.strip().split()
        v[0]='off'+v[0];v[3]='0'
        disconnected.append(' '.join(v)+'\n')
    save(p/'disconnect.txt',disconnected)
    # Hold the entire four-group prefix fixed. Only the fifth onset moves.
    rows.extend([command('last350',ids,np.array([0,2,4,6,7])[slot],a,50),
                 command('last500',ids,np.array([0,1,2,3,5])[slot],a,100)])
    save(p/'single.txt',rows)
if __name__=='__main__':
    for seed in seeds:generate(Path(sys.argv[1]),Path(sys.argv[2]),seed)
