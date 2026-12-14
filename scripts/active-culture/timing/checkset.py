"""Unchanged steering rule on 1,000 targets disjoint from the first 5,000."""
from optimize import *
import subprocess
def checkset(root,work,seed):
    f=root/str(seed)/'inward';out=work/str(seed)
    order,initial=fixed(f)
    x=np.fromfile(f/'points.bin','<f4').reshape(-1,123,3)[:,10:].reshape(-1,3).astype(float)
    centres=np.fromfile(f/'pose.bin','<f8').reshape(-1,4,3)
    tree=cKDTree(x);plans=[];records={}
    ids=order[5000:6000]
    for k in (1,4):
        slots=np.arange(1000)%k;label=f'1000_{k}_100'
        amp=np.zeros(1000);matched=np.zeros(1000);record=[]
        for slot in range(k):
            ix=slots==slot
            vals,stats=solve(x,tree,centres,ids[ix],initial[ids[ix]])
            amp[ix]=vals
            matched[ix]=initial[ids[ix]]*vals.sum()/initial[ids[ix]].sum()
            record.append(stats)
        records[str(k)]=record
        plans.extend([command('checkfixed_'+label,ids,slots,initial[ids]),command('checkjoint_'+label,ids,slots,amp)])
        if k==4:plans.append(command('checkscale_'+label,ids,slots,matched))
    (out/'check.txt').write_text(''.join(plans))
    (out/'check-objective.json').write_text(json.dumps(records,indent=1)+'\n')
    subprocess.run([work/'sim',f,out/'check.txt',out],check=True)
if __name__=='__main__':
    for seed in seeds:checkset(Path(sys.argv[1]),Path(sys.argv[2]),seed)
