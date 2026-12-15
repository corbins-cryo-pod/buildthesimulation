"""Prespecified one-factor comparisons and signal-matched controls."""
import json,sys
from pathlib import Path
seeds=(386721,410317,527119)
conditions=[]
def add(tag,**opts):
    cfg=dict(tag=tag,inputs=100,inhibitory=20,e=1.,i=1.,prob=1.,stream=0,site=0,
             background=0,drive=1,blank=0,branches=0,rotation=0)
    assert opts.keys()<=cfg.keys()
    conditions.append({**cfg,**opts})
add('base')
add('off',e=0,i=0)
add('exc',i=0)
add('inh',e=0)
for n in [10,25,50,250,500]:add('n'+str(n),inputs=n)
for n in [10,30]:add('i'+str(n),inhibitory=n)
for n in [.25,.5,2]:add('g'+str(int(n*100)),e=n,i=n)
for j in range(3):
    for p in [10,30,50]:add('p%d_%d'%(p,j),prob=p/100,stream=j)
for n in [10,25,50,250,500]:add('m'+str(n),inputs=n,e=100/n,i=100/n)
add('dend',site=1)
add('mixed',site=2)
add('mainOnly',branches=1)
add('sidesOnly',branches=2)
add('mask',blank=1)
add('maskOff',blank=1,e=0,i=0)
add('open',blank=2)
add('openOff',blank=2,e=0,i=0)
for b,name in [(1,'async'),(2,'sync')]:
    add(name,background=b)
    add(name+'Sham',background=b,drive=0)
for r in range(1,5):
    for k,kw in [('exc',dict(i=0)),('inh',dict(e=0)),('half',dict(e=.5,i=.5)),('mixed',dict(site=2))]:
        add(k+str(r),rotation=r,**kw)
# Exploratory refinement added after the initial culture A strength sweep.
initial=len(conditions)
for n in [75,90,110,125]:add('g'+str(n),e=n/100,i=n/100)
def lines(rows):
    return ''.join(' '.join(map(str,r.values()))+'\n'for r in rows)
if __name__=='__main__':
    old,work=map(Path,sys.argv[1:3])
    work.mkdir(parents=True,exist_ok=True)
    (work/'protocol.json').write_text(json.dumps(conditions,indent=1))
    (work/'conditions.txt').write_text(lines(conditions[:initial]))
    (work/'followup.txt').write_text(lines(conditions[initial:]))
    for seed in seeds:
        out=work/str(seed);out.mkdir(exist_ok=True)
        line,=[r for r in (old/str(seed)/'extended.txt').read_text().splitlines() if r.startswith('guard_5000_5_100 ')]
        (out/'command.txt').write_text(line+'\n')
