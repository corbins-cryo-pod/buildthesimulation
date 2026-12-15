"""Preselect the first maximum-size exact subset by numeric mask.
Use the fine-grid bank to choose it before replaying other conditions."""
from pathlib import Path
import sys,csv,json
w=Path(sys.argv[1])
ids=[v['cell'] for v in json.loads((w/'narrow.json').read_text())['bank']]
def passes(m):
    want={id for i,id in enumerate(ids)if (m>>i)&1}
    rows=list(csv.DictReader((w/'full'/f'm{m}.csv').open()))
    return {int(r['cell'])for r in rows if int(r['full'])}==want and not any(
        int(r['cell']) not in want and max(int(r[f]) for f in ('soma','tip','sideA','sideB'))>0 for r in rows)
bad=[m for m in range(256) if not passes(m)]
best=max((m for m in range(256) if all(i&~m for i in bad)),key=int.bit_count)
print('Testing group',best,flush=True)
with (w/'subset.plan').open('w') as f:
    for line in (w/'narrow.plan').read_text().splitlines():
        if not int(line.split()[0][1:])&~best:print(line,file=f)
