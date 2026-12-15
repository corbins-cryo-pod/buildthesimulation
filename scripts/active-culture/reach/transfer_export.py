"""Export the matched, held-out combination comparison for the decision board."""
import csv
import hashlib
import io
import json
from pathlib import Path
import sys
import zipfile
from collections import Counter

from transfer import (INPUT, SEEDS, MASK_SEED, original, fitted, test_masks,
                      make_request, read, score, mass, feasible)

SITE=Path('public/simulations/neuron-selectivity/control')
CONDITIONS={'fine':('new24','adjust24'),'coarse':('grid24','grid-adjust24'),
            'off':('off24','off-adjust24')}

def extract(folder,mode,tag,p):
    case=folder/mode
    plan=json.loads((case/'plan.json').read_text())
    assert plan[tag]==p, (mode,tag)
    rows=read(case/(tag+'.csv'))
    z=score(rows,p['targets'])
    edges,inh,tx,full,anycells=map(int,(case/(tag+'.txt')).read_text().split())
    assert full==sum(v[6] for v in rows.values())
    assert all(len(v)==130 and all(51<=t<=1500 for t in v[7:] if t) for v in rows.values())
    assert (edges==0 and tx==0) if 'off' in mode else edges>0
    assert all(bool(v[6])==(v[0]>0 and v[1]>0 and v[2]>v[1]) for v in rows.values())
    status=(folder/'status.bin').read_bytes()
    assert not any(status[x-1] for x in rows)
    # For exact hits the complete detector first succeeds once both
    # the soma and the ordered tip events have been observed.
    times=[max(rows[x][0],rows[x][2]) if x in z['hits'] else 0 for x in p['targets']]
    first=[min(t for t in rows[x][7:] if t) for x in z['extra']]
    return dict(ok=z['ok'],miss=z['miss'],extra=z['extra'],hidden=z['hidden'],
                both=z['both'],tx=tx,complete=times,first=first)

def brief(z):
    return {k:z[k] for k in ('miss','extra','ok')}

def summary(rows):
    return dict(exact=sum(r['ok']for r in rows),miss=sum(len(r['miss'])for r in rows),
                extra=sum(len(r['extra'])for r in rows),hidden=sum(len(r['hidden'])for r in rows),
                both=sum(r['both']for r in rows),tx=sum(r['tx']for r in rows))

def witness(folder,c):
    meta=json.loads((folder/'witness.json').read_text())
    assert meta['index']==next(i for i,r in enumerate(c['trials'],1) if not r['fine'][1]['ok'])
    target=meta['cell']
    assert target in c['trials'][meta['index']-1]['fine'][1]['miss']
    for d,rec in meta['tests'].items():
        plan=json.loads((folder/d/'plan.json').read_text())
        rec['parts']=[]
        for k,r in plan.items():
            v=extract(folder,d,k,r)
            assert (target in v['miss'])==(k in rec['triggered'])
            rec['parts'].append(dict(tag=k,shanks=[int(s[1])+1 for s in r['parts']],
                                      targets=r['targets'],**brief(v)))
    if 'example' in meta:
        for d in ['reduced-off','reduced-grid']:
            plan=json.loads((folder/d/'plan.json').read_text())
            meta[d]=[brief(extract(folder,d,k,plan[k])) for k in (meta['own'],meta['example'])]
    return meta

def challenge(folder,z):
    from transfer_challenge import plans, CHALLENGE_SEED
    plan=plans(folder,z)
    records={}
    for mesh in ['2.5','5']:
        runs={}
        for part in range(3):
            case='check7-'+mesh+'-'+str(part)
            for k,p in json.loads((folder/case/'plan.json').read_text()).items():
                assert plan[k]==p and k not in runs
                runs[k]=extract(folder,case,k,p)
        assert set(runs)==set(plan)
        records[mesh]=runs
    cases=[]
    for k,p in plan.items():
        if k.startswith('r'):
            continue
        r='r'+k[1:]
        cases.append(dict(mask=int(k[1:]),targets=p['targets'],command=[p['w'],plan[r]['w']],
                          fine=[brief(records['2.5'][tag]) for tag in (k,r)],
                          coarse=[brief(records['5'][tag]) for tag in (k,r)]))
    print('Conditional test',len(cases),flush=True)
    for cond in ['fine','coarse']:
        for i in [0,1]:
            obs=[t[cond][i]for t in cases]
            print(cond,i,'exact',sum(x['ok']for x in obs),'4795',sum(4795 in x['extra']for x in obs),
                  'extras',sum(len(x['extra'])for x in obs),'misses',sum(len(x['miss'])for x in obs),
                  'local misses',sum(len(set(x['miss'])&{2753,5439})for x in obs))
    return dict(seed=CHALLENGE_SEED,culture='A',target=4795,rows=cases)


def export(root,archive,geo,public):
    assert hashlib.sha256(archive.read_bytes()).hexdigest()==INPUT['sha256']
    data={'schema':'shank-transfer/1','seed':MASK_SEED,'cultures':[]}
    geometry=json.loads((geo/'geometry.json').read_text())
    data['geometry']=geometry['pooled']
    distances=list(csv.DictReader((geo/'geometry-targets.csv').read_text().splitlines()))
    buf=io.StringIO()
    wr=csv.writer(buf,lineterminator='\n')
    wr.writerow(['culture','seed','request','mask','condition','setting','requested','hits','misses',
                 'extras','extras_without_soma','both_collaterals','exact','sum_abs_model_uA','transmissions',
                 'target_ids','missed_ids','extra_ids','unavailable_under_optional_loss','changed_shanks'])
    def items(seq):
        return ' '.join(map(str,seq))
    with zipfile.ZipFile(archive) as old:
        for name,seed,anatomy in zip('ABC',SEEDS,geometry['cultures'],strict=True):
            f=root/seed
            assert (f/'points.bin').read_bytes()==old.read(seed+'/points.bin')
            assert (f/'status.bin').read_bytes()==old.read(seed+'/status.bin')
            ids,table,earlier=original(old,seed)
            updated=fitted(f,table)
            choices=json.loads((f/'choices.json').read_text())
            masks=test_masks(earlier)
            assert set(masks).isdisjoint(earlier)
            if 'masks' in data:
                assert masks==data['masks']
            data['masks']=masks
            points=[r for r in distances if r['culture']==name]
            assert [int(r['cell_id']) for r in points]==ids
            assert anatomy['seed']==int(seed)
            c=dict(name=name,seed=int(seed),ids=ids,lost=anatomy['groups']['twentyFour']['lostIDs'],
                   distance=[round(float(r['soma_center_to_shank_um']),3) for r in points],
                   local={},trials=[],allOn={})
            data['cultures'].append(c)
            for k,p in table.items():
                o=extract(f,'local24',k,p)
                a=extract(f,'local-finalists',choices[k],updated[k]) if k in choices else o
                assert not o['ok'] or k not in choices
                assert p['targets']==updated[k]['targets']
                assert mass(updated[k]['w'])<=mass(p['w'])
                c['local'][k]=dict(ids=p['targets'],before=brief(o),after=brief(a),
                                   weights=[p['w'],updated[k]['w']])
            for i,m in enumerate(masks,1):
                tag=f'x{m}'
                base,adj=[make_request(ids,t,m)for t in (table,updated)]
                assert base['targets']==adj['targets'] and mass(adj['w'])<=mass(base['w'])
                targets=base['targets']
                assert all(feasible(q['w']) for q in (base,adj))
                changed=[int(k[1])+1 for k in base['parts'] if k in choices]
                rec=dict(mask=m,parts=base['parts'],targets=targets,changed=changed,
                         drive=[mass(base['w']),mass(adj['w'])],lost=sorted(set(targets)&set(c['lost'])))
                for cond,(d1,d2) in CONDITIONS.items():
                    raw=extract(f,d1,tag,base)
                    fit=extract(f,d2,tag,adj) if base!=adj else raw
                    rec[cond]=[raw,fit]
                    for j,r in enumerate([raw,fit]):
                        wr.writerow([name,seed,i,m,cond,['sum','local'][j],len(targets),len(targets)-len(r['miss']),
                                     len(r['miss']),len(r['extra']),len(r['hidden']),r['both'],int(r['ok']),
                                     rec['drive'][j],r['tx'],items(targets),items(r['miss']),items(r['extra']),
                                     items(rec['lost']),items(changed)])
                c['trials'].append(rec)
            for mesh in ['2.5','5']:
                cases=[make_request(ids,q,2**24-1)for q in (table,updated)]
                c['allOn'][mesh]=[extract(f,'all24-'+mesh,k,r)
                                   for k,r in zip(['base','adjusted'],cases,strict=True)]
            assert old.read(seed+'/pop/step24.csv')==(f/'all24-2.5/base.csv').read_bytes()
            c['witness']=witness(f,c)
        data['challenge']=challenge(root/SEEDS[0],old)
    for label in ['A','B','C','all']:
        trials=[t for c in data['cultures'] if c['name']==label or label=='all'for t in c['trials']]
        for cond in CONDITIONS:
            s=[summary([t[cond][i]for t in trials])for i in range(2)]
            print(label,cond,s,'rescued',sum(not t[cond][0]['ok'] and t[cond][1]['ok']for t in trials),
                  'lost',sum(t[cond][0]['ok'] and not t[cond][1]['ok']for t in trials))
        print(label,'total drive',[round(sum(r['drive'][i]for r in trials),4) for i in range(2)],
              'anatomically blocked',sum(bool(t['lost'])for t in trials))
    public.mkdir(exist_ok=True,parents=True)
    (public/'transfer.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
    (public/'transfer.csv').write_text(buf.getvalue())

if __name__=='__main__':
    export(Path(sys.argv[1]),Path(sys.argv[2]),Path(sys.argv[3]),
           Path(sys.argv[4]) if len(sys.argv)>4 else SITE)
