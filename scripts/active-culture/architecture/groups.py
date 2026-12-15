"""Choose one neuron per row before testing patterns. Preserve frozen screens."""
from trial import *
from pairs import mass
def source(root,folder,key,j):
    return root/'twin'/folder.name if key=='hybrid' and j<4 else folder
def rowfile(root,folder,key,r):
    j=coords(r);tag=f"r{j}c{r['id']}"
    f=source(root,folder,key,j)
    return f,tag
def isolate(root,folder,key):
    bank=[]
    for r in get(folder/'fit.json')['bank']:
        f,tag=rowfile(root,folder,key,r)
        v=get(f/'rows/plan.json')[tag]
        assert r['w']==v['w']
        if score(read(f/'rows'/(tag+'.csv')),[r['id']])['ok']:bank.append(r)
    return bank
def packet(bank):
    ranked=sorted(bank,key=lambda r:(-r['span'],-r['margin'],abs(sum(a for j,a in r['w'])),mass(r['w']),r['id']))
    rows=[[]for _ in range(8)];used=set()
    for r in ranked:
        pads={j for j,a in r['w']}
        if pads&used:continue
        used|=pads;rows[coords(r)].append(r)
    order=[row[i]for i in range(max(map(len,rows)))for row in rows if i<len(row)]
    assert len(order)>=8
    return order
def testset(order):
    return {f'm{k}':ask([r for j,r in enumerate(order[:8])if k>>j&1])
       for k in [0,255,*np.random.default_rng(753).choice(np.arange(1,255),30,replace=False)]}
def gain(root,folder,key,plan):
    out=root/'gain'/key/folder.name;out.mkdir(parents=True,exist_ok=True)
    link(out.parent/'recruit',root/'faster')
    for p in ['points.bin','status.bin','fields-2.5']:link(out/p,folder/p)
    replay(out,plan,'group')
    print('GAIN',key,folder.name,len(exact(out,'group',plan)),flush=True)
def challenge(root,folder,key):
    bank=isolate(root,folder,key)
    order=packet(bank);plan=testset(order)
    print('GROUP',key,folder.name,len(bank),len(order),[coords(r)for r in order[:8]],flush=True)
    keep={j for r in plan.values()for j,v in r['w']}
    if key in ('hybrid','twin'):sample(root,folder,key,5,keep)
    for name,mesh in [('group','2.5'),('grid8','5')]:
        replay(folder,plan,name,mesh)
        print('PATTERN',folder,name,len(exact(folder,name,plan)),flush=True)
    gain(root,folder,key,plan)
    wide={f'w{k}':ask(order[:k])for k in [16,24,32,40,48,len(order)]if k<=len(order)}
    replay(folder,wide,'wide')
    print('WIDE',folder,len(order),exact(folder,'wide',wide),flush=True)
    if key in ('twin','hybrid') and int(folder.name)==SEEDS[0]:
        replay(folder,{'m255':plan['m255']},'reference',mode='full')
        for ext in ('.txt','.csv'):
            assert (folder/'group'/('m255'+ext)).read_bytes()==(folder/'reference'/('m255'+ext)).read_bytes()
if __name__=='__main__':
    root,base=map(Path,sys.argv[1:3])
    for seed in SEEDS:
        f=base/str(seed);plan=testset(pack(f))
        assert json.loads(json.dumps(plan))==get(f/'grid8/plan.json')
        gain(root,f,'shank',plan)
