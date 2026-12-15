"""Temporal transfer to previously routed arrays. Keep currents and IDs fixed."""
from pathlib import Path
import sys,json,subprocess
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'fabrication'))
from film import configure,sample,SEEDS,geom,get
def separated(dist,seed):
    # Minimize the sum of inverse squared minimum contact distances for
    # pairs in the same group. Never look at recorded response labels.
    n=len(dist);rng=np.random.default_rng(seed+901)
    sets=np.stack([rng.permutation(np.arange(n)%4)for _ in range(4096)])
    ix,iy=np.triu_indices(n,1)
    score=(sets[:,ix]==sets[:,iy])@(1./(1+dist[ix,iy]**2))
    return sets[int(np.argmin(score))].tolist()
def commands(root,seed):
    x=root/'film'/str(seed);weak=get(x/'weak/plan.json')
    layout=get(root/'layout.json');assert layout==geom.layout('twin')
    xyz=np.array([p['xyz']for row in layout for p in row])
    for budget,n in [(64,16),(128,16),(128,32)]:
        orig=get(x/f'challenge-{budget}/plan.json')['w'+str(n)]
        ids=orig['targets'];drive=dict(orig['w']);ownership={}
        pads=[]
        for i,id in enumerate(ids):
            pp=[]
            for pad,a in weak['c'+str(id)]['w']:
                assert pad in drive and pad not in ownership and abs(.9*drive[pad]-a)<1e-7
                assert (pad+1)%(256//budget)==0
                pp.append(pad);ownership[pad]=i
            pads.append(pp)
        assert set(ownership)==set(drive)
        dist=np.array([[np.linalg.norm(xyz[u,None,:]-xyz[v][None,:,:],axis=2).min()for v in pads]for u in pads])
        schedules=[('all',[0]*n),('cycle',[i%4 for i in range(n)]),('apart',separated(dist,seed+n+budget))]
        # Exploratory check against a fresh stream of balanced schedules.
        if budget==128 and n==32:
            rng=np.random.default_rng(seed+43039)
            schedules.extend((f'shuffle{j:02}',rng.permutation(np.arange(n)%4).tolist())for j in range(12))
        for label,slot in schedules:
            k=max(slot)+1
            assert np.all(np.bincount(slot)==n//k)
            tag=f'r{budget}_{n}_{label}'
            w=[(j,slot[ownership[j]],a)for j,a in sorted(drive.items())]
            line=f'{tag} {k} {n} '+' '.join(f'{i} {s}'for i,s in zip(ids,slot))+' '+' '.join(f'{j} {s} {a}'for j,s,a in w)+'\n'
            yield tag,line,dict(ids=ids,pads=pads,slot=slot,w=w,budget=budget,n=n,method=label)
def main(root,work,check):
    configure()
    for seed in SEEDS:
        folder=work/str(seed);folder.mkdir(exist_ok=True,parents=True)
        lines=[];table={};used=set()
        for tag,line,info in commands(root,seed):
            lines.append(line);table[tag]=info;used.update(w[0]for w in info['w'])
        (folder/'ribbon.txt').write_text(''.join(lines))
        (folder/'ribbon.json').write_text(json.dumps(table))
        print('pads',seed,len(used),flush=True)
        if check:continue
        for filename in ['points.bin','status.bin']:
            dest=folder/filename;src=(root/'film'/str(seed)/filename).resolve()
            if not dest.exists():dest.symlink_to(src)
            assert dest.resolve()==src
        sample(root,folder,'twin',2.5,used)
        basis=folder/'fields-2.5'
        subprocess.run([work/'ribbon',folder,basis,folder/'ribbon.txt',folder],check=True)
        for pad in used:(basis/f'{pad}.bin').unlink()
if __name__=='__main__':main(Path(sys.argv[1]),Path(sys.argv[2]),'--check'in sys.argv)
