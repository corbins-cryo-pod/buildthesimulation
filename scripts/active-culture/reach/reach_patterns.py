"""Reanalyze paired and 24-cell archived commands. Python 3.10+, standard library.

Run `python reach_patterns.py Neuron-Reach-Data.zip output_dir`.
No simulation, fitting or inference of independent trials is performed.
"""
import csv, hashlib, io, json, math, struct, sys, zipfile
from itertools import combinations
from pathlib import Path

ARCHIVE_SHA = 'f594aedce7088bbf88b3939f8255a99e3f3dc13a2d198aa06d425364011945b2'
SEEDS = dict(A='386721', B='410317', C='527119')

def ids(values):
    return ' '.join(map(str,values))

def cells(row,key):
    return set(map(int,row[key+'_ids'].split()))

def errors(row):
    return cells(row,'target')-cells(row,'hit'), cells(row,'extra')

def table(path,rows):
    with path.open('w',newline='') as f:
        wr=csv.DictWriter(f,fieldnames=list(rows[0]),lineterminator='\n')
        wr.writeheader()
        wr.writerows(rows)

def analyze(z):
    raw=csv.DictReader(io.StringIO(z.read('trials.csv').decode()))
    log={(r['seed'],r['mode'],r['command']):r for r in raw}
    masks,pairs=[],[]
    for letter,seed in SEEDS.items():
        def get(mode):
            return json.loads(z.read(seed+'/'+mode+'/plan.json'))
        bank,pop,close,stretch=map(get,('fine','pop','pairs','stretch'))
        xyz=z.read(seed+'/points.bin')
        group=pop['step24']['targets']
        assert len(set(group))==24 and group[:8]==pop['m255']['targets']
        assert all(log[seed,'fine','c'+str(i)]['exact']=='1' for i in group)
        w={i:bank['c'+str(i)]['w'] for i in group}
        positions={i:struct.unpack_from('<fff',xyz,12*(123*(i-1)+10)) for i in group}
        center={i:10*sum((p%32)*abs(a)for p,a in w[i])/sum(abs(a)for _,a in w[i])for i in group}
        support={i:j%8 for j,i in enumerate(group)}
        assert all(p//32==support[i] for i in group for p,_ in w[i])
        assert len(set(p for i in group for p,_ in w[i]))==sum(map(len,w.values()))
        checks=[]
        for k in range(30):
            key='sum'+str(k)
            pair=set(close[key]['targets'])
            if not pair<=set(group):continue
            miss,extra=errors(log[seed,'pairs',key])
            fit='fit'+str(k)
            assert sorted(v for i in pair for v in w[i])==close[key]['w']
            assert set(close[fit]['targets'])==pair
            assert not {p for p,_ in close[fit]['w']}&{p for i in group if i not in pair for p,_ in w[i]}
            checks.append((pair,miss,extra))
            pairs.append(dict(culture=letter,seed=seed,pair_id=k,targets=ids(sorted(pair)),
                soma_um=round(math.dist(*(positions[i] for i in pair)),3),drive_um=close[key]['gap'],
                pair_missed=ids(sorted(miss)),pair_extras=ids(sorted(extra)),
                fitted_exact=int(log[seed,'pairs',fit]['exact']),
                appearances=0,failed_masks=0,matching_signatures=0))
        for tag,plan in stretch.items():
            mask=int(tag[1:])
            targets=[n for j,n in enumerate(group) if mask>>j&1]
            assert targets==plan['targets'] and sorted(v for n in targets for v in w[n])==plan['w']
            row=log[seed,'stretch',tag]
            missed,extras=errors(row)
            assert int(row['exact'])==int(not missed and not extras)
            occupancy=[sum(support[i]==j for i in targets) for j in range(8)]
            assert max(occupancy)>1
            gap,drive_pair=min((round(abs(center[i]-center[j]),3),(i,j)) for i,j in combinations(targets,2)
                               if support[i]==support[j])
            soma,soma_pair=min((math.dist(positions[i],positions[j]),(i,j)) for i,j in combinations(targets,2))
            pm,pe,active=set(),set(),[]
            for (pair,m,e),item in zip(checks,pairs[-len(checks):]):
                if not pair<=set(targets):continue
                item['appearances']+=1
                item['failed_masks']+=1-int(row['exact'])
                if m or e:
                    item['matching_signatures']+=int(m<=missed and e<=extras)
                    pm.update(m)
                    pe.update(e)
                    active.append(item['pair_id'])
            masks.append(dict(culture=letter,seed=seed,mask=mask,requested=len(targets),
                hits=int(row['full_requested']),misses=len(missed),extras=len(extras),exact=int(row['exact']),
                occupancy=ids(occupancy),shared_shanks=sum(j>=2 for j in occupancy),
                tripled_shanks=occupancy.count(3),closest_soma_um=round(soma,3),
                closest_soma_ids=ids(soma_pair),closest_drive_um=gap,closest_drive_ids=ids(drive_pair),
                known_bad_pair_ids=ids(active),pair_miss_ids=ids(sorted(pm)),pair_extra_ids=ids(sorted(pe)),
                target_ids=ids(targets),missed_ids=ids(sorted(missed)),extra_ids=ids(sorted(extras))))
    assert len(masks)==90 and len(pairs)==5
    for m in {r['mask'] for r in masks}:
        assert len({r['occupancy'] for r in masks if r['mask']==m})==1
    return masks,pairs

def summarize(rows):
    count=lambda subset:[sum(x['exact']for x in subset),len(subset)]
    bad=[x for x in rows if x['known_bad_pair_ids']]
    comparisons=[(a,b) for a in rows for b in rows if a['culture']==b['culture'] and not a['exact'] and b['exact']]
    stats={}
    for key,sign in [('closest_soma_um',-1),('closest_drive_um',-1),('requested',1),('tripled_shanks',1)]:
        diffs=[sign*(a[key]-b[key]) for a,b in comparisons]
        stats[key]={'concordant':sum(d>0 for d in diffs),'ties':diffs.count(0),'comparisons':len(diffs)}
    return dict(exact_of_total=count(rows),requested=sum(x['requested'] for x in rows),hits=sum(x['hits']for x in rows),
        extras=sum(x['extras']for x in rows),misses=sum(x['misses']for x in rows),
        misses_only=sum(x['misses']>0 and not x['extras']for x in rows),
        extras_only=sum(x['extras']>0 and not x['misses']for x in rows),
        both=sum(x['extras']>0 and x['misses']>0 for x in rows),
        with_failed_pairs=count(bad),
        pair_misses_repeated=sum(len(cells(r,'pair_miss')&cells(r,'missed')) for r in bad),
        pair_extras_repeated=sum(len(cells(r,'pair_extra')&cells(r,'extra')) for r in bad),
        no_other_errors=sum(cells(r,'pair_miss')==cells(r,'missed') and cells(r,'pair_extra')==cells(r,'extra') for r in bad),
        exploratory_split_50um={key:dict(le=count([x for x in rows if x[key]<=50]),gt=count([x for x in rows if x[key]>50]))
                                for key in ['closest_soma_um','closest_drive_um']},concordance=stats)

def main(archive,destination):
    if hashlib.sha256(archive.read_bytes()).hexdigest()!=ARCHIVE_SHA:
        raise ValueError('Expected the original Reach data archive')
    with zipfile.ZipFile(archive) as z:
        masks,pairs=analyze(z)
    destination.mkdir(parents=True,exist_ok=True)
    table(destination/'mixed-masks.csv',masks)
    table(destination/'matched-pairs.csv',pairs)
    result={label:summarize([r for r in masks if r['culture'] in group]) for label,group in [('all','ABC'),('A','A'),('B','B'),('C','C')]}
    (destination/'mask-summary.json').write_text(json.dumps(result,indent=2)+'\n')
    print(result['all'])

if __name__=='__main__':
    main(Path(sys.argv[1]),Path(sys.argv[2]))
