"""Synchronous population challenge. All choices use only fine singleton scores."""
from pairs import *
def pack(folder,n=256):
    # First maximize short-screen width. Break ties on margin and local cancellation.
    bank=sorted([r for r in passed(folder)if r['min']<=n],
        key=lambda r:(-r['span'],-r['margin'],abs(sum(a for j,a in r['w'])),mass(r['w']),r['id']))
    arrays=[[]for i in range(8)];used=set()
    for r in bank:
        pads={j for j,a in r['w']}
        if pads&used:continue
        used|=pads;arrays[shank(r)].append(r)
    return [row[i]for i in range(max(map(len,arrays)))for row in arrays if i<len(row)]
def ask(group):
    w=combine(*group)
    assert not group or feasible(w)
    return dict(targets=[r['id']for r in group],w=w)
def population(folder):
    plan={}
    for n in [64,128,256]:
        bank=pack(folder,n);plan[f'packed{n}']=ask(bank)
    assert len(set(shank(r) for r in bank[:8]))==8
    # Mask 255 is the all-on control. Uniform random masks without replacement
    # from 1..254 give 30 additional requests per culture.
    for k in [0,255,*np.random.default_rng(753).choice(np.arange(1,255),30,replace=False)]:
        plan[f'm{k}']=ask([r for j,r in enumerate(bank[:8])if k>>j&1])
    for k in (16,24,32,40,48):
        if k<len(bank):plan[f'step{k}']=ask(bank[:k])
    return plan
def remaining(folder):
    sample=population(folder);bank=pack(folder)[:8]
    return {f'm{k}':ask([r for j,r in enumerate(bank)if k>>j&1])for k in range(256)if f'm{k}'not in sample}
if __name__=='__main__':
    root=Path(sys.argv[1])
    for s in seeds:
        folder=root/str(s);plan=population(folder)
        print(s,[(key,len(r['targets']))for key,r in list(plan.items())[:5]],flush=True)
        replay(folder,plan,'pop')
    if '--complete' in sys.argv:
        folder=root/str(seeds[0]);replay(folder,remaining(folder),'remaining')
