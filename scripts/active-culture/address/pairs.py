"""Pair-specific second pass. It uses only singleton screen candidates.
No joint network output is read by this proposal generator."""
from freeze import weights,line
import numpy as np
from pathlib import Path
import json,csv,sys,itertools
root=Path(sys.argv[1])
bank=json.loads((root/'narrow.json').read_text())['bank']
rows=list(csv.DictReader((root/'screen20.csv').open()))
sets=[]
for entry in bank:
    choices=[np.array(entry['weights'])]
    for row in rows:
        if int(row['single'])!=entry['cell']:continue
        choices.append(weights(int(row['pad']),int(row['kind']))*int(row['level'])/40)
    sets.append(choices)
with (root/'proposals.txt').open('w') as f:
    for i,j in itertools.combinations(range(8),2):
        base=sets[i][0]+sets[j][0]
        proposals={}
        rng=np.random.default_rng(712+i*8+j)
        for a in sets[i]:
            for b in sets[j]:
                v=a+b
                if max(abs(v))>.500001 or v@v>base@base+1e-9 or sum(abs(v))>sum(abs(base))+1e-9:continue
                k=tuple(np.round(v,6))
                if k not in proposals:
                    proposals[k]=(float((v-base)@(v-base)),rng.random())
        # Keep the unmodified proposal first. Then try nearby corrections
        # interleaved with more distant changes, including polarity swaps.
        near=sorted(proposals,key=lambda x:proposals[x][0])
        far=sorted(proposals,key=lambda x:proposals[x][1])
        order=list(dict.fromkeys(x for ab in zip(near,far) for x in ab))[:120]
        # Fallback for pairs whose two isolated templates cannot combine.
        # Jitter local pad weights including two flanking sites. Reproject
        # onto all three original drive budgets before the direct screen.
        support=np.flatnonzero(base)
        if np.ptp(support)<=8:
            active=np.arange(max(0,min(support)-2),min(32,max(support)+3))
            trial=np.tile(base,(2500,1))
            trial[:,active]+=rng.normal(size=(len(trial),len(active)))*rng.uniform(.025,.22,(len(trial),1))
            flip=rng.integers(0,2,len(trial)).astype(bool)
            trial[flip]*=-1
            scale=np.maximum.reduce([np.max(abs(trial),axis=1)/.5,
                abs(trial).sum(1)/abs(base).sum(),np.linalg.norm(trial,axis=1)/np.linalg.norm(base),np.ones(len(trial))])
            trial=trial/scale[:,None]
            order.extend(np.trunc(trial*1e6)/1e6)
        assert np.allclose(order[0],base)
        print((1<<i)+(1<<j),bank[i]['cell'],bank[j]['cell'],len(order),file=f)
        for v in order:print(*v,file=f)
