"""Impossible focal-potential diagnostic and a frozen registration stress test."""
import subprocess
from compare import *
from experiment import read,score
def focus(root,seed):
    folder=root/'virtual'/str(seed)
    rng=np.random.default_rng(505+seed)
    cells=rng.choice(np.arange(1,10001),32,replace=False)
    ids=folder/'targets.txt';np.savetxt(ids,cells,fmt='%d')
    path=folder/'focus.txt'
    subprocess.run([root/'focus',folder,ids,path],check=True)
    X=np.fromfile(folder/'points.bin',dtype='<f4').reshape(-1,3).astype(float)
    basis=folder/'fields-spot';basis.mkdir(exist_ok=True)
    plan={};shifts=rng.normal(size=(len(cells),3));shifts*=10/np.linalg.norm(shifts,axis=1)[:,None]
    # Cutting the field at eight sigma removes less than 1.3e-14 of peak voltage.
    from scipy.spatial import cKDTree
    tree=cKDTree(X)
    for i,(cell,sigma,amplitude) in enumerate(np.loadtxt(path,dtype=int).tolist()):
        for offset in ([0,10]if sigma==6 else [0]):
            center=X[(cell-1)*123+18]+(shifts[i//4]if offset else 0.)
            tag=f'g{sigma}_{offset}_{cell}';j=len(plan)
            file=basis/f'{j}.bin'
            if amplitude and not (folder/'focus'/(tag+'.csv')).exists():
                sel=tree.query_ball_point(center,8*sigma)
                v=np.zeros(len(X),'<f4')
                v[sel]=200*np.exp(-np.sum((X[sel]-center)**2,axis=1)/(2*sigma*sigma))
                v.tofile(file)
            plan[tag]=dict(targets=[cell],w=[[j,amplitude/200]]if amplitude else [],mv=amplitude,sigma=sigma,offset=offset,center=center.tolist())
    replay(folder,plan,'focus','spot')
    for path in basis.glob('*.bin'):path.unlink()
    for sigma,offset in [(6,0),(6,10),(15,0),(30,0),(60,0)]:
        p=[(key,v) for key,v in plan.items()if v['sigma']==sigma and v['offset']==offset]
        results=[score(read(folder/'focus'/(key+'.csv')),r['targets'])for key,r in p]
        print(seed,sigma,offset,'settings',sum(r['mv']!=0 for key,r in p),'hit',sum(len(z['hits'])for z in results),'clean',sum(z['ok']for z in results),'extra',sum(len(z['extra'])for z in results),flush=True)
if __name__=='__main__':
    for seed in seeds:focus(Path(sys.argv[1]),seed)
