"""Audit the frozen-group replays. Missing rows or any drift invalidate the export."""
import csv
import hashlib
import io
import json
from pathlib import Path
import sys
import zipfile

from control import INPUT, GRIDS, GAINS, commands, label, read, score

BASE = Path('public/models/cortex/validation/culture/reach/study.json')
PUBLIC = Path('public/simulations/neuron-selectivity/control')
COLUMNS = ['hits','extras','hidden','branches','both','shaftOnly','transmissions','tipTicks']

def largest(bad):
    """An eligible group must be exact for each of its submasks, including zero."""
    good = [m not in bad for m in range(256)]
    for i in range(8):
        for m in range(256):
            if m & (1 << i):
                good[m] &= good[m ^ (1 << i)]
    n = max((m.bit_count() for m in range(256) if good[m]), default=-1)
    return [m for m in range(256) if good[m] and m.bit_count() == n]

def summarize(results):
    bad = {m for rows in results for m, r in enumerate(rows) if r[0] != m or r[1]}
    return dict(exact=256-len(bad),best=largest(bad),
                minimal=[m for m in sorted(bad) if not any(k != m and k & m == k for k in bad)])

def pack(rows, plan, ids, meta, omitted):
    z = score(rows, plan['targets'])
    assert not omitted.intersection(rows)
    assert all(len(v) == 130 and all(51 <= t <= 1500 for t in v[7:] if t) for v in rows.values())
    assert all((v[0], v[2], v[3], v[4]) == tuple(v[7+i] or -1 for i in (10,86,102,122))
               for v in rows.values())
    assert meta[3] == sum(v[6] for v in rows.values())
    def bits(cells):
        return sum(1 << ids.index(c) for c in cells)
    first = bits(c for c in z['hits'] if any(rows[c][94:110]))
    second = bits(c for c in z['hits'] if any(rows[c][110:]))
    record = [bits(z['hits']), z['extra'], z['hidden'], first|second, first&second, z['weak'], meta[2],
              [rows[x][2] if x in z['hits'] else 0 for x in ids]]
    assert record[4].bit_count() == z['both'] and record[3].bit_count() == z['branches']
    return z, record

def build(root, archive=None):
    previous = json.loads(BASE.read_text())
    out = dict(columns=COLUMNS, cultures=[], matched=0, replays=0)
    csvout = io.StringIO()
    table = csv.writer(csvout,lineterminator='\n')
    table.writerow(['culture','seed','mesh_um','gain_percent','mask','previously_tested','exact',
                    'requested_ids','full_ids','missed_ids','extra_ids','extras_without_soma_ids',
                    'both_branches_ids','shaft_only_nontarget_ids','synaptic_transmissions','main_tip_ticks_in_group_order'])
    def ids_of(a):
        return ' '.join(map(str,a))
    for letter,c in zip('ABC',previous['cultures'],strict=True):
        seed = str(c['seed'])
        group = INPUT['groups'][seed]
        ids = [r['id'] for r in group]
        assert ids == c['group'] and len(set(ids)) == 8 and not set(ids).intersection(c['omitted'])
        folder = root/seed
        status = (folder/'status.bin').read_bytes()
        assert len(status) == 10000 and [i+1 for i,v in enumerate(status) if v] == c['omitted']
        if archive:
            for f in ['status.bin','points.bin']:
                assert (folder/f).read_bytes() == archive.read(seed+'/'+f)
            assert archive.read(seed+'/pop/plan.json')
        rec = dict(name=letter,seed=c['seed'],available=c['available'],ids=ids,tests=[])
        out['cultures'].append(rec)
        for gain in GAINS:
            plan = commands(group, gain)
            for mesh in GRIDS:
                dest = folder/label(mesh,gain)
                assert json.loads((dest/'plan.json').read_text()) == plan
                known = {f'm{key}':v for key,v in c['masks'].items()} if mesh=='2.5' else c['grid8']
                test = dict(mesh=mesh,gain=gain,rows=[])
                rec['tests'].append(test)
                for m in range(256):
                    tag = f'm{m}'
                    rows = read(dest/(tag+'.csv'))
                    meta = list(map(int,(dest/(tag+'.txt')).read_text().split()))
                    assert len(meta) == 5 and meta[0] == c['edges']
                    z, record = pack(rows,plan[tag],ids,meta,set(c['omitted']))
                    seen = gain == 100 and tag in known
                    if seen:
                        assert [len(z[k]) for k in ('hits','extra','hidden','miss')] == known[tag]
                        if archive:
                            mode = 'grid8' if mesh=='5' else ('pop' if tag in c['grid8'] else 'remaining')
                            old = seed+'/'+mode+'/'
                            assert json.loads(archive.read(old+'plan.json'))[tag] == plan[tag]
                            for ext in ['.csv','.txt']:
                                assert archive.read(old+tag+ext) == (dest/(tag+ext)).read_bytes(),(seed,mesh,tag,ext)
                        out['matched'] += 1
                    out['replays'] += 1
                    test['rows'].append(record)
                    both = [x for i,x in enumerate(ids) if record[4] >> i & 1]
                    table.writerow([letter,seed,mesh,gain,m,int(seen),int(z['ok']),ids_of(plan[tag]['targets']),
                                    ids_of(z['hits']),ids_of(z['miss']),ids_of(z['extra']),ids_of(z['hidden']),
                                    ids_of(both),ids_of(z['weak']),meta[2],ids_of(record[7])])
                test['exact'] = summarize([test['rows']])['exact']
                print(letter, gain, mesh, test['exact'], flush=True)
        for k,n in [('nominal',2),('all',6)]:
            rec[k] = summarize([x['rows'] for x in rec['tests'][:n]])
            print(letter,k,rec[k])
    assert out['matched']==416 and out['replays']==4608
    PUBLIC.mkdir(exist_ok=True)
    source = Path("src/lib/crystal-palace/validation/command-study.js")
    (PUBLIC/"command-study.js").write_bytes(source.read_bytes())
    (PUBLIC/'trials.csv').write_text(csvout.getvalue())
    (PUBLIC/'results.json').write_text(json.dumps(out,separators=(',',':'))+'\n')

if __name__ == '__main__':
    if len(sys.argv)==3:
        path = Path(sys.argv[2])
        assert hashlib.sha256(path.read_bytes()).hexdigest() == INPUT['sha256']
        with zipfile.ZipFile(path) as z:
            build(Path(sys.argv[1]),z)
    else:
        build(Path(sys.argv[1]))
