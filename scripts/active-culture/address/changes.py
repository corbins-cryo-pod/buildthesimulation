"""Identical input rows reuse their original deterministic network events."""
from pathlib import Path
import sys
root=Path(sys.argv[1])
def read(name):
    return {v[0]:list(map(float,v[1:]))for line in (root/(name+'.plan')).read_text().splitlines() if (v:=line.split())}
orig=read('narrow');new=read('repair')
def cost(v):return sum(abs(x) for x in v),sum(x*x for x in v)
assert len(new)==28
lines=[]
for k,v in new.items():
    assert int(k[1:]).bit_count()==2 and len(v)==32 and max(map(abs,v))<=.5
    assert all(a<=b+1e-9 for a,b in zip(cost(v),cost(orig[k])))
    if v!=orig[k]:lines.append(k+' '+' '.join(map(str,v))+'\n')
(root/'changed.plan').write_text(''.join(lines))
