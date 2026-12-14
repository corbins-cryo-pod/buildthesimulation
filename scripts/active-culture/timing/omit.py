"""Counterfactual test. Keep the clocks, all other sources and the connected network."""
from plans import *
import subprocess
def omit(root,work):
    for seed in seeds:
        folder=work/str(seed);rows=[]
        for src,k in [('guard',4),('extended',5)]:
            n=1000 if k==4 else 5000
            tag=f'guard_{n}_{k}_100'
            line,=[l for l in (folder/(src+'.txt')).read_text().splitlines() if l.startswith(tag+' ')]
            x=line.split()
            ids=np.array(x[4::3],int)-1;slot=np.array(x[5::3],int);amp=np.array(x[6::3],float)
            for j in range(k):
                rows.append(command(f'mute{j}_{n}_{k}_100',ids,slot,np.where(slot==j,0.,amp)))
        p=folder/'omit.txt';p.write_text(''.join(rows))
        subprocess.run([work/'sim',root/str(seed)/'inward',p,folder],check=True)
if __name__=='__main__':omit(*map(Path,sys.argv[1:3]))
