"""Choose one radius on two reference masks, then freeze the evaluation schedule."""
from pathlib import Path
import csv
import sys

work = Path(sys.argv[1])
with (work/'s-dev.csv').open() as f:
    rows = [r for r in csv.DictReader(f) if r['method']=='steered' and r['test']=='nominal']
assert len(rows)==6
scores={}
for r in rows:
    radius=int(r['radius_um'])//10
    scores[radius]=scores.get(radius,0)+int(r['misses'])+int(r['off_warnings'])
selected=min(scores,key=lambda r:(scores[r],r))
print(scores, 'selected',selected*10,'um')
(work/'s-radius.txt').write_text(str(selected*10))
with (work/'s-original.cfg').open('w') as f:
    for seed in range(7121,7129):
        print('screened',seed,selected,1,1,file=f)
    for seed in range(8131,8135):
        print('all',seed,selected,1,1,file=f)
with (work/'s-spaced.cfg').open('w') as f:
    for seed in range(9131,9135):
        print('all',seed,selected,1,1,file=f)
