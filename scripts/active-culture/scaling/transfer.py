"""Freeze all maximum six-cell groups and reintroduce locally omitted cells."""
from replay import compute,exact
import sys,json
from pathlib import Path
import numpy as np
def transfer(root,t):
    d=json.load((t/'quad/done.json').open());a=d['configs'][3]
    size=max(m.bit_count()for m in a['valid'])
    winners=[m for m in a['valid']if m.bit_count()==size]
    codes={m:a['scores'][str(m)]for m in a['valid'] if any(m&w==m for w in winners)}
    trials=compute(root,t,'quad','sheath',2.5,{id:np.array(d['events'][id]['weights'])for id in codes.values()},'restoreAll')
    records={}
    for m,id in codes.items():
        r=trials[id];want=[x['cell']for j,x in enumerate(a['bank']) if m>>j&1]
        records[m]=[int(exact(r,want)),r['tx'],r['events']]
    score={w:sum(r[0]for m,r in records.items()if m&w==m)for w in winners}
    print(score);(t/'transfer.json').write_text(json.dumps(dict(records=records,exact=score))+'\n')
if __name__=='__main__':transfer(Path(sys.argv[1]),Path(sys.argv[2]))
