"""Audit selection and upper bounds under Reach's original hypothetical loss mask.

From the repository root use python scripts/active-culture/reach/geometry_audit.py WORK [--out DIR].
WORK is the output of array3d.py WORK tissue. No new electrical simulations are performed.
"""
import argparse
import csv
import json
from pathlib import Path
import numpy as np

from array3d import d, gap

STUDY = Path('public/models/cortex/validation/culture/reach/study.json')
BINS = ((8,20),(20,50),(50,None))
COUNTS = ('n','under20','under50','lost','kept')

def summarize(ids, dist, lost, pattern=False):
    idx = np.asarray(ids, dtype=int)-1
    removed = [int(k) for k in ids if lost[k-1]]
    n = len(ids)
    rec = dict(n=n, under20=int((dist[idx]<20).sum()), under50=int((dist[idx]<50).sum()),
               lost=len(removed), kept=n-len(removed))
    if n <= 500:
        rec['lostIDs'] = removed
    if pattern:
        rec.update(maskCount=2**n, maskCeiling=2**rec['kept'],
                   lostBits=sum(1<<i for i,k in enumerate(ids) if lost[k-1]))
    return rec

def culture(work, name, c, output):
    seed = c['seed']
    folder = work/str(seed)
    x = np.fromfile(folder/'points.bin',dtype='<f4').reshape(10000,123,3)[:,10].astype(float)
    status = np.fromfile(folder/'status.bin',dtype=np.uint8)
    loss = np.fromfile(folder/'loss.bin',dtype=np.uint8)
    dist = gap(None,*x.T)
    # Confirm the mask is the original seeded draw, not a post hoc threshold on successes.
    d.SEED = seed
    original, draw = d.tissue()
    assert np.array_equal(x, original.astype('<f4'))
    assert np.array_equal(status, dist<8)
    lost = (status==0)&(dist<50)&(draw<.30)
    assert np.array_equal(loss, status+2*lost)
    assert (int(status.sum()),int(lost.sum())) == (c['overlap'],c['loss'])
    assert (np.flatnonzero(status)+1).tolist() == c['omitted']
    # The original population study used prefixes of this round-robin packing.
    target = c['wide']['fine'][0]['targets'][:24]
    assert target[:8]==c['group'] and len(set(target))==24
    avail = (np.flatnonzero(status==0)+1).tolist()
    proposed = sorted(r[0] for r in c['single'])
    fine = sorted(r[0] for r in c['single'] if r[2])
    both = sorted(r[0] for r in c['single'] if r[2] and r[3])
    assert set(target)<=set(fine)<=set(proposed)<=set(avail)
    sets = dict(available=avail, proposals=proposed, fine=fine, bothGrids=both,
                eight=target[:8], twentyFour=target)
    groups = {k:summarize(ids,dist,lost,k in ('eight','twentyFour')) for k,ids in sets.items()}
    bins = []
    for lo,hi in BINS:
        row = dict(lower=lo, upper=hi)
        for k,ids in sets.items():
            idx = np.array(ids)-1
            near = (dist[idx]>=lo) & ((dist[idx]<hi) if hi else True)
            row[k] = int(near.sum())
            row[k+'Lost'] = int(lost[idx][near].sum())
        bins.append(row)
    failed,blocked,blocked_exact = [],[],[]
    for tag,(hit,extra,hidden,miss) in c['stretch'].items():
        m = int(tag[1:])
        assert hit+miss==m.bit_count() and m<2**24
        if extra or miss:
            failed.append(m)
        if m & groups['twentyFour']['lostBits']:
            blocked.append(m)
            if not extra and not miss:
                blocked_exact.append(m)
    n=len(c['stretch'])
    stretch = dict(tested=n,exact=n-len(failed),blocked=len(blocked),ceiling=n-len(blocked),
                   previouslyExactBlocked=len(blocked_exact),failedMasks=failed,
                   blockedMasks=blocked,previouslyExactBlockedMasks=blocked_exact)
    for i,k in enumerate(target):
        output.writerow([name,seed,i,k,int(i<8),f'{dist[k-1]:.6f}',int(k in both),
                         int(lost[k-1]),int(not lost[k-1])])
    return dict(name=name,seed=seed,original=len(x),overlap=c['overlap'],groups=groups,bins=bins,stretch=stretch)

def pooled(cases):
    first=cases[0]
    groups = {}
    for k,r in first['groups'].items():
        cols=COUNTS+(('maskCount','maskCeiling') if 'maskCeiling' in r else ())
        groups[k]={col:sum(c['groups'][k][col] for c in cases) for col in cols}
    bins=[]
    for i,(lo,hi) in enumerate(BINS):
        row=dict(lower=lo,upper=hi)
        row.update({k:sum(c['bins'][i][k] for c in cases) for k in first['bins'][i] if k not in row})
        bins.append(row)
    stretch={k:sum(c['stretch'][k] for c in cases) for k,v in first['stretch'].items() if isinstance(v,int)}
    return dict(original=sum(c['original'] for c in cases),overlap=sum(c['overlap'] for c in cases),
                groups=groups,bins=bins,stretch=stretch)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('work',type=Path)
    parser.add_argument('--out',type=Path)
    args=parser.parse_args()
    out=args.out or args.work/'geometry'
    out.mkdir(parents=True,exist_ok=True)
    data=json.loads(STUDY.read_text())
    with (out/'geometry-targets.csv').open('w',newline='') as f:
        w=csv.writer(f,lineterminator='\n')
        w.writerow(['culture','seed','switch_bit','cell_id','in_first_eight','soma_center_to_shank_um',
                    'isolated_on_both_grids','hypothetical_loss','retained_under_mask'])
        cases=[culture(args.work,name,c,w) for name,c in zip('ABC',data['cultures'],strict=True)]
    result=dict(schema='reach-geometry/1',
                notes=['Distances are soma center to nearest shank solid in µm. Bins include their lower bound only.',
                       'Fine and bothGrids count original singleton successes. Proposals also include failed settings.',
                       'The optional original mask removes an extra seeded 30% in expectation for distances under 50 µm.',
                       'Kept means retained anatomically. No remaining commands were rescored.',
                       'Mask ceilings include silence and count fixed requests without unavailable targets. Pooled counts sum across cultures.',
                       'Failed masks refer to the original electrical test. Blocked masks request a newly lost cell.'],
                cultures=cases,pooled=pooled(cases))
    (out/'geometry.json').write_text(json.dumps(result,separators=(',',':'))+'\n')

if __name__=='__main__':
    main()
