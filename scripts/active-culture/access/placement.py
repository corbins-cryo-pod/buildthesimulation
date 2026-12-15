"""Exploratory placement changes with the same cells, waveform and search.
Evaluate at most the first 1000 targets for each geometry comparison.
"""
from arrange import *
from scipy.spatial import cKDTree
import subprocess,csv
def positions(folder):
    x=np.fromfile(folder/'points.bin','<f4').reshape(10000,123,3).astype(float)
    pose=np.fromfile(folder/'pose.bin','<f8').reshape(-1,4,3)
    ids=np.loadtxt(folder/'order.txt',dtype=int)[:1000]-1
    active=pose[ids]; anchor=x[ids,18]
    axis=unit(x[ids,19]-anchor); normal=(active[:,0]-anchor)/5.
    side=np.cross(axis,normal)
    candidates=[]
    for theta in np.arange(8)*np.pi/4:
        v=normal*np.cos(theta)+side*np.sin(theta)
        candidates.append(active[:,:3]+(5*v-5*normal)[:,None,:])
    candidates[0]=active[:,:3]
    near=active[:,:3]-normal[:,None,:]*1.5
    all_sites=np.stack(candidates+[near])
    branches=x[:,11:].reshape(-1,3)
    tree=cKDTree(branches)
    # Rank against sampled axon locations on OTHER cells. No neural response is used.
    ds,j=tree.query(all_sites,k=16)
    avoid=np.where(j//112!=ids[None,:,None,None],ds,np.inf).min(axis=-1)
    for i,h,l in np.argwhere(~np.isfinite(avoid)):
        d,t=tree.query(all_sites[i,h,l],k=113)
        avoid[i,h,l]=min(d[t//112!=ids[h]])
    safe=avoid.min(axis=2)
    idx=safe[:8].argmax(axis=0);rotated=all_sites[idx,np.arange(len(ids))]
    assert np.all(safe[idx,np.arange(len(ids))]>=safe[0])
    soma=cKDTree(x[:,10]);dsoma=soma.query(all_sites)[0].min(axis=2)
    np.savetxt(folder/'clearance.csv',np.column_stack([ids+1,idx,safe[0],safe[idx,np.arange(len(ids))],safe[8],dsoma[0],dsoma[idx,np.arange(len(ids))],dsoma[8]]),delimiter=',',fmt=['%d','%d']+['%.6f']*6,comments='',header='id,rotation,axon_base,axon_rotated,axon_close,soma_base,soma_rotated,soma_close')
    for key,A in [('rotated',rotated),('close',near)]:
        dst=folder/key;dst.mkdir(exist_ok=True)
        new=pose.copy();new[ids,:3]=A
        new.astype('<f8').tofile(dst/'pose.bin')
        for fn in ['points.bin','order.txt','status.bin']:
            p=dst/fn
            if not p.exists():p.symlink_to('../'+fn)
        (dst/'plan.txt').write_text(''.join(f'a{i} local 0 0 1 on {q+1}\n' for i,q in enumerate(ids[:32]))+''.join(f'group{n} local 0 0 1 on '+ ' '.join(map(str,ids[:n]+1))+'\n'for n in [10,100,1000]))
        yield dst
if __name__=='__main__':
    root=Path(sys.argv[1])
    for seed in seeds:
        for dst in positions(root/str(seed)):
            if not (dst/'local-0.txt').exists():subprocess.run([root/'choose',dst,'1000','0'],check=True)
            subprocess.run([root/'replay',dst,dst/'plan.txt'],check=True)
