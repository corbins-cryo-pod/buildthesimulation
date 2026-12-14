"""Paired comparison on the closest feasible drive locations on each culture."""
from experiment import *
from itertools import combinations,product
from collections import defaultdict
def combine(*commands):
    v=defaultdict(float)
    for r in commands:
        for j,a in r['w']:v[j]+=a
    return tuple((j,round(a,6))for j,a in sorted(v.items())if abs(a)>1.e-6)
def mass(w):return round(sum(abs(a)for j,a in w),6)
def feasible(w):return bool(w) and max(abs(a) for j,a in w)<=.500001
def address(r):return round(sum(j*abs(a)for j,a in r['w'])/mass(r['w']),6)
def shank(r):return r['w'][0][0]//32
def proposals(folder):
    bank=passed(folder)
    source=defaultdict(list)
    for r in json.loads((folder/'fit.json').read_text())['signals']:source[r['id']].append(r)
    def key(pair):
        r,q=pair
        return round(abs(address(r)-address(q)),5),r['id'],q['id']
    candidates=sorted([(r,q)for r,q in combinations(sorted(bank,key=lambda x:x['id']),2)
        if shank(r)==shank(q) and feasible(combine(r,q))],key=key)
    assert len(candidates)>=30
    job=[];pairs=[];rng=np.random.default_rng(144)
    for r,q in candidates[:30]:
        base=combine(r,q);x,y=r['id'],q['id'];unique={base:0}
        for a,b in product(source[x],source[y]):
            w=combine(a,b)
            if feasible(w) and mass(w)<=mass(base):unique.setdefault(w,1)
        variants=list(unique)[1:]
        if len(variants)>48:variants=[variants[k]for k in sorted(rng.choice(len(variants),48,replace=False))]
        start=len(job)
        for w in [base]+variants:job.append((x,y,w))
        pairs.append((start,len(job),x,y,key((r,q))[0]*10))
    task=folder/'jobs.txt';result=folder/'scores.txt'
    lines=''.join(f'{i} {x} {y} '+' '.join(f'{j} {a}'for j,a in w)+'\n' for i,(x,y,w)in enumerate(job))
    if not result.exists() or not task.exists() or task.read_text()!=lines:
        task.write_text(lines)
        subprocess.run([folder.parent/'shortlist',folder,folder/'fields-2.5',task,result.with_suffix('.tmp')],check=True)
        result.with_suffix('.tmp').replace(result)
    costs=np.loadtxt(result)
    assert len(costs)==len(job)
    def rank(i):
        idx,invalid,miss,extra,peak=costs[i];assert idx==i
        return invalid,miss,extra,peak,mass(job[i][2]),i
    plan={}
    for n,(start,end,x,y,gap)in enumerate(pairs):
        best=min(range(start,end),key=rank)
        # Preserve the original command when already exact in the screen.
        if not any(rank(start)[:3]):best=start
        assert not rank(best)[0]
        for kind,i in [('sum',start),('fit',best)]:
            plan[kind+str(n)]=dict(targets=[x,y],w=job[i][2],gap=round(gap,3),tried=end-start,
                screen=[int(z)for z in rank(i)[1:3]])
    print(folder,len(job),'screen',*[sum(1 for k,p in plan.items()if k.startswith(code)and not any(p['screen']))for code in ['sum','fit']],flush=True)
    return plan
if __name__=='__main__':
    root=Path(sys.argv[1])
    plans={root/str(s):proposals(root/str(s))for s in seeds}
    for name,grid,mode in [('pairs','2.5','connected'),('coarsepairs','5','connected'),('offpairs','2.5','off')]:
        for folder,plan in plans.items():replay(folder,plan,name,grid,mode)
