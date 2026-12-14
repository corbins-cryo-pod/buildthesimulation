"""Re-fit simultaneous groups independently on each support with a fixed target list."""
from population import *
def optimize(folder):
    bank=pack(folder);sources=defaultdict(list)
    for r in json.loads((folder/'fit.json').read_text())['signals']:sources[r['id']].append(r)
    rng=np.random.default_rng(207)
    jobs=[];groups=[]
    for j in range(8):
        original=[r for r in bank if shank(r)==j]
        ids=[r['id']for r in original];base=combine(*original);cap=mass(base)
        unique={base:0}
        alternatives=[[a for a in sources[r['id']]if shank(a)==j]for r in original]
        for attempt in range(3000):
            options=list(original);count=int(rng.integers(1,len(ids)+1))
            for k in rng.choice(len(ids),count,replace=False):
                a=alternatives[k];options[k]=a[rng.integers(len(a))]
            w=combine(*options)
            if feasible(w) and mass(w)<=cap:unique.setdefault(w,1)
            if len(unique)>=100:break
        start=len(jobs)
        for w in unique:jobs.append((ids,w))
        groups.append((start,len(jobs)))
    task=folder/'wide.txt';result=folder/'wide-scores.txt'
    lines=''.join(f'{i} -1 {len(ids)} '+' '.join(map(str,ids))+' '+' '.join(f'{j} {a}'for j,a in w)+'\n' for i,(ids,w)in enumerate(jobs))
    if not result.exists() or not task.exists() or task.read_text()!=lines:
        task.write_text(lines)
        subprocess.run([folder.parent/'shortlist',folder,folder/'fields-2.5',task,result.with_suffix('.tmp')],check=True)
        result.with_suffix('.tmp').replace(result)
    data=np.loadtxt(result)
    def cost(i):
        idx,invalid,miss,extra,peak=data[i];assert idx==i
        return invalid,miss+extra,extra,mass(jobs[i][1]),i
    best=[min(range(start,end),key=cost)for start,end in groups]
    assert not any(cost(i)[0]for i in best)
    tuned=combine(*[dict(w=jobs[i][1])for i in best])
    assert feasible(tuned) and mass(tuned)<=mass(combine(*bank))
    print(folder,len(jobs),[cost(i)[1:3]for i in best],flush=True)
    return dict(tuned=dict(targets=ask(bank)['targets'],w=tuned,tried=len(jobs)))
if __name__=='__main__':
    root=Path(sys.argv[1])
    for s in seeds:
        folder=root/str(s);plan=optimize(folder)
        replay(folder,plan,'protected')
        plan.update(packed256=ask(pack(folder)))
        replay(folder,plan,'widecheck','5')
        replay(folder,plan,'wideoff','2.5','off')
