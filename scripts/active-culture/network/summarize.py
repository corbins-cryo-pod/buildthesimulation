"""Validate the raw voltage detectors and aggregate the two distinct study sets."""
import csv
import json
import sys
from pathlib import Path

work = Path(sys.argv[1])
partition = '--partition' in sys.argv
root = Path('public/models/cortex/validation/culture')
seeds = [*range(8131,8135), *range(9131,9135)]
coverage = [9131,*range(9202,9211)]
methods = dict(straight=0, branches=0, fragile=0, ais=0, weak=.5, network=1, strong=2)
alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'
records, runs, more, panels = [], [], [], {}
metrics = ('soma', 'full', 'tip', 'side_a', 'side_b', 'all', 'any')

def code(t):
    assert 0 <= t <= 1500
    return alphabet[t//64] + alphabet[t%64]

def read(seed, method, mask):
    events, repeat = [], 0
    with (work/f'net-{seed}-{method}.csv').open() as f:
        lines = csv.reader(f)
        next(lines)
        for i,row in enumerate(lines):
            assert int(row[0]) == i+1 and int(row[1]) == (mask[i] in '23')
            assert int(row[2]) == (mask[i] in '13')
            s,shaft,t,a,b,n,f5,fend = map(int,row[6:])
            assert all(x == -1 or 51 <= x <= 1500 for x in (s,shaft,t,a,b))
            full = max(s,t) if s>0 and t>shaft>0 else -1
            assert (0<full<=500) == f5 and (full>0) == fend
            all_tips = max(full,a,b) if min(full,a,b)>0 else -1
            first = min((x for x in (s,t,a,b) if x>0),default=-1)
            events.append(tuple(max(0,x) for x in (s,full,t,a,b,all_tips,first)))
            repeat += int(n>1)
    assert len(events)==10000
    return events, repeat

def count(v, idx, end):
    return {i for i,r in enumerate(v) if 0<r[idx]<=end}

def totals(events, wanted, end):
    counts = {}
    for j,key in enumerate(metrics):
        found = count(events,j,end)
        counts[key+'_hits'] = len(found & wanted)
        counts[key+'_extras'] = len(found - wanted)
    return counts

def study(seed):
    sheet = 'spaced' if seed>=9000 else 'original'
    mask=(work/f's-{sheet}-all-{seed}-40-steered.txt').read_text().strip()
    assert len(mask)==10000 and set(mask)<=set('01234')
    wanted={i for i,x in enumerate(mask) if x in '23'}
    assert len(wanted)==1000
    previous={i for i,x in enumerate(mask) if x in '13'}
    arms = list(methods) if seed in seeds else ['ais','network']
    raw = {m:read(seed,m,mask) for m in arms}
    trials = {}
    for method,(events,repeat) in raw.items():
        summary = {}
        end = 500 if method in ('straight','branches','fragile') else 1500
        for cutoff in sorted({500,end}):
            stats=totals(events,wanted,cutoff)
            if method in ('weak','network','strong'):
                for j in (0,1):
                    isolated = count(raw['ais'][0],j,cutoff)
                    coupled = count(events,j,cutoff)
                    for label,delta in [('gained',coupled-isolated),('lost',isolated-coupled)]:
                        stats[metrics[j]+'_'+label+'_extras'] = len(delta-wanted)
                        stats[metrics[j]+'_'+label+'_hits'] = len(delta&wanted)
            stats['different_from_prior_full_at_5ms'] = len(count(events,1,500)^previous) if cutoff==500 else None
            summary[str(cutoff)] = stats
            records.append(dict(sheet=sheet,pattern_id=seed,paired_study=int(seed in seeds),
                coverage_group=coverage.index(seed)+1 if seed in coverage and partition else '',
                method=method,synapse_gain=methods[method],cutoff_ms=cutoff//100,requested=1000,
                **stats,repeat_somas=repeat if cutoff==end else None))
        trials[method]=summary
    # Sparse fixed-width records. A missing cell is unrequested and silent at
    # the five reported probes. 0 is the absent-event sentinel, never a time.
    stream=[]
    off,on=raw['ais'][0],raw['network'][0]
    for i,(u,v) in enumerate(zip(off,on)):
        if i in wanted or u[6] or v[6]:
            stream.append(alphabet[i//4096]+alphabet[i//64%64]+alphabet[i%64])
            stream.append('1' if i in wanted else '0')
            stream.extend(code(t) for t in u[:5]+v[:5])
    if seed in coverage:
        panels[seed]=(wanted,off,on,previous)
    return dict(seed=seed,summary=trials,events=''.join(stream))

def save(name,data):
    (root/f'{name}.json').write_text(json.dumps(data,separators=(',',':'))+'\n')

for seed in seeds:
    runs.append(study(seed))
save('network',runs)
if partition:
    for seed in coverage[1:]:
        more.append(study(seed))
    assert len(set.union(*(x[0] for x in panels.values()))) == 10000
    save('network-coverage',more)
    # Cell-level score. A cell must respond in its single assigned pattern
    # and avoid responding in the other nine. 'strict' uses different probes
    # for hit and veto. A shaft-only depolarization is never scored as a spike.
    output = [dict(cell_id=i+1) for i in range(10000)]
    for k,label in [(1,'off'),(2,'on'),(3,'prior')]:
        for cutoff in ([500] if k==3 else [500,1500]):
            for key,j in ([('full',1)] if k==3 else [('soma',0),('full',1),('strict',5)]):
                hit=set()
                errors=[0]*10000
                for rank,seed in enumerate(coverage,1):
                    vals=panels[seed]
                    wanted=vals[0]
                    found=vals[k] if k==3 else count(vals[k],j,cutoff)
                    hit.update(found&wanted)
                    veto=count(vals[k],6,cutoff) if key=='strict' else found
                    for i in veto-wanted:
                        errors[i]+=1
                    for i in wanted:
                        output[i].update(group=rank,pattern_id=seed)
                prefix=f'{label}_{cutoff//100}ms_{key}'
                for i,row in enumerate(output):
                    row[prefix+'_hit']=int(i in hit)
                    row[prefix+'_extras']=errors[i]
                    row[prefix+'_pass']=int(i in hit and not errors[i])
                print(prefix,len(hit),sum(errors),sum(e>0 for e in errors),sum(errors[i]==0 for i in hit))
    with (work/'Network-Coverage.csv').open('w',newline='') as f:
        cols=['cell_id','group','pattern_id']+[k for k in output[0] if k not in ['cell_id','group','pattern_id']]
        writer=csv.DictWriter(f,fieldnames=cols)
        writer.writeheader()
        writer.writerows(output)
with (work/'Network-Trials.csv').open('w',newline='') as f:
    writer=csv.DictWriter(f,fieldnames=list(dict.fromkeys(key for r in records for key in r)))
    writer.writeheader()
    writer.writerows(records)
for arm in methods:
    for end in (5,15):
        rows=[r for r in records if r['paired_study'] and r['method']==arm and r['cutoff_ms']==end]
        if rows:
            print(arm,end,*[sum(r[key] or 0 for r in rows) for key in
                  ['full_hits','full_extras','soma_hits','soma_extras','all_hits','any_extras','different_from_prior_full_at_5ms']])
