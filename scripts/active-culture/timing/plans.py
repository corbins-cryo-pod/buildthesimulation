from pathlib import Path
import sys,numpy as np
seeds=[386721,410317,527119]
def fixed(f):
    return np.loadtxt(f/'order.txt',int)-1,np.loadtxt(f/'local-0.txt',int)[:,1]*.05
def command(tag,ids,slots,amps,spacing=100,syn=True):
    assert len(ids)==len(np.unique(ids))==len(amps)==len(slots)
    return f'{tag} {max(slots,default=0)+1} {spacing} {int(syn)} '+ ' '.join(f'{i+1} {p} {float(a):.17g}'for i,p,a in zip(ids,slots,amps))+'\n'
def designs(n):
    return [(1,100),(2,100),(4,100),(4,200),(8,100)]if n==1000 else [(1,100),(5,100)]
def make(root,work):
    for seed in seeds:
        f=root/str(seed)/'inward';p=work/str(seed);p.mkdir(exist_ok=True,parents=True)
        order,amp=fixed(f)
        cases=[command('quiet',[],[],[])]
        for n in (1000,5000):
            ids=order[:n]
            for k,gap in designs(n):
                slot=np.arange(n)%k
                base=f'{n}_{k}_{gap}';cases.append(command('fixed_'+base,ids,slot,amp[ids],gap))
                if (k,gap) in [(1,100),(4,100)]:cases.append(command('off_'+base,ids,slot,amp[ids],gap,False))
        (p/'fixed.txt').write_text(''.join(cases))
if __name__=='__main__':make(*map(Path,sys.argv[1:3]))
