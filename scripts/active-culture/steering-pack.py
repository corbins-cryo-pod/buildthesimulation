"""Encode paired outcome maps and the first unrestricted pattern's physical electrode weights."""
from pathlib import Path
from array import array
import json, csv, sys

work = Path(sys.argv[1])
root = Path('public/models/cortex/validation/culture')
radius = int((work/'s-radius.txt').read_text())
abc = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'
def encode(ids):
    stream = ''
    last = -1
    for i in ids:
        gap = i-last-1
        assert gap>=0
        while gap>=32:
            stream += abc[32+(gap&31)]
            gap >>= 5
        stream += abc[gap]
        last = i
    return stream

def read(part):
    with (work/f's-{part}.csv').open() as csvfile:
        return list(csv.DictReader(csvfile))

def rows(sheet,seed):
    pool = 'screened' if seed<8000 else 'all'
    cohort = 'reference' if seed<7125 else 'selected' if seed<8000 else sheet
    data = [r for r in read(sheet) if int(r['seed'])==seed]
    base = f's-{sheet}-{pool}-{seed}-{radius}'
    result = dict(seed=seed,cohort=cohort,tests={})
    ids = None
    for method in ['distant','local','steered']:
        rr = [r for r in data if r['method']==method]
        row = next(r for r in rr if r['test']=='nominal')
        labels = (work/f'{base}-{method}.txt').read_text()
        assert len(labels)==10000 and set(labels)<=set('01234')
        wanted = [i for i,s in enumerate(labels) if s in '23']
        if ids is None:
            ids = wanted
            result['targets'] = encode(ids)
        assert ids==wanted and len(ids)==1000
        assert labels.count('3')==int(row['hits'])
        assert labels.count('1')==int(row['off_hits'])
        assert labels.count('1')+labels.count('4')==int(row['off_warnings'])
        rec = dict(misses=encode(i for i,s in enumerate(labels) if s=='2'),
                   extras=encode(i for i,s in enumerate(labels) if s=='1'),
                   warnings=encode(i for i,s in enumerate(labels) if s=='4'),
                   sites=int(row['sites']),total=round(float(row['positive_uA']),2),
                   step=int(row['step']),scores={})
        for r in rr:
            assert r['invalid']=='0'
            if method!='distant':
                assert abs(float(r['positive_uA'])-float(r['negative_uA']))<1e-6
                assert float(r['max_abs_uA'])<=1.2 and float(r['positive_uA'])<=900
            rec['scores'][r['test']] = [int(r[k]) for k in ('hits','off_hits','off_warnings','target_distal','off_distal')]
        if seed==8131:
            current=array('d')
            current.frombytes((work/f'{base}-{method}.bin').read_bytes())
            assert len(current)==80850 and sum(abs(v)>1e-12 for v in current)==rec['sites']
            live = [i for i,x in enumerate(current) if abs(x)>1e-12]
            signs = []
            for i in live:
                level = round(current[i]*1000)+2048
                assert 0<=level<4096
                signs.append(abc[level>>6]+abc[level&63])
            weights[method] = [encode(live),''.join(signs)]
        result['tests'][method] = rec
    return result

weights={}
runs=[rows('original',s) for s in [*range(7121,7129),*range(8131,8135)]]
runs.extend(rows('spaced',s) for s in range(9131,9135))
offsets=read('offset')
assert sorted(int(r['seed']) for r in offsets)==[*range(7125,7129),*range(8131,8135)]
for r in offsets:
    assert int(r['invalid'])==0 and float(r['shift_um'])==1 and r['method']=='grid'
    run=next(a for a in runs if a['seed']==int(r['seed']))
    run['shift']=[int(r[k]) for k in ('hits','off_hits','off_warnings')]
for part in ['direct','refinement']:
    row,=read(part)
    assert int(row['seed'])==runs[4]['seed']==7125 and float(row['shift_um'])==0
    assert (row['method'],int(row['refinement']))==(('direct',1) if part=='direct' else ('grid',2))
    assert int(row['invalid'])==0
    runs[4][part]=[int(row[k]) for k in ('hits','off_hits','off_warnings','changed_classes')]
dev=[[int(r[k]) for k in ('seed','radius_um','hits','off_hits','off_warnings')] for r in read('dev') if r['method']=='steered' and r['test']=='nominal']
assert len(dev)==6 and len(weights)==3
for name,doc in [('steering',dict(version=1,radius=radius,runs=runs,development=dev)),('steering-sites',weights)]:
    (root/f'{name}.json').write_text(json.dumps(doc,separators=(',',':'))+'\n')
