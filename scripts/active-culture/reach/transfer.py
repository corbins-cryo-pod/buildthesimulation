"""Test whether per-shank combination calibration transfers to new 24-bit requests.

The input archive supplies singleton candidates and target identities. No 24-cell
response is read when selecting settings. Run in a fresh Reach work directory.
"""
from pathlib import Path
from itertools import product
from collections import defaultdict
import hashlib, json, subprocess, sys, zipfile
import numpy as np

from experiment import replay, read, score
from pairs import combine, feasible, mass, shank
from control import INPUT

SEEDS = tuple(INPUT['groups'])
# Uniform masks with replacement rejected for silence, all-on, the earlier list
# and duplicates. One common sequence for all cultures, fixed before any scores.
MASK_SEED = 20261215
N_TEST = 30
LIMIT = 96

def test_masks(old):
    rng = np.random.default_rng(MASK_SEED)
    out = []
    while len(out) < N_TEST:
        m = int(rng.integers(1, (1 << 24)-1))
        if m not in old and m not in out:
            out.append(m)
    return out

def original(z,seed):
    def get(name):
        return json.loads(z.read(seed+'/'+name))
    ids = get('pop/plan.json')['step24']['targets']
    assert len(ids) == len(set(ids)) == 24
    assert ids[:8] == [q['id'] for q in INPUT['groups'][seed]]
    src = get('fine/plan.json')
    bank = [src['c'+str(i)] for i in ids]
    assert all(shank(x)==i%8 for i,x in enumerate(bank))
    assert len({p for x in bank for p,v in x['w']})==sum(len(x['w']) for x in bank)
    old = [int(k[1:]) for k in get('stretch/plan.json')]
    assert len(old)==len(set(old))==30
    table={}
    for s in range(8):
        for bits in range(1,8):
            req=[x for i,x in enumerate(bank[s::8]) if bits>>i&1]
            table[f's{s}b{bits}']=dict(targets=[x['id'] for x in req],w=[list(pair) for pair in combine(*req)])
    return ids,table,old

def make_request(ids,table,m):
    local=[sum(((m>>(s+8*i))&1)<<i for i in range(3)) for s in range(8)]
    keys=[f's{s}b{bits}' for s,bits in enumerate(local) if bits]
    w=[list(pair) for pair in combine(*(table[k] for k in keys))]
    targets=[x for i,x in enumerate(ids) if m>>i&1]
    assert feasible(w) and set(targets)=={i for k in keys for i in table[k]['targets']}
    return dict(targets=targets,w=w,parts=keys)

def baseline(folder,z):
    ids,table,old=original(z,folder.name)
    # Repeat all singleton, pair and triple patterns for all eight shanks.
    replay(folder,table,'local24')
    masks=test_masks(old)
    calls={f'x{m}':make_request(ids,table,m) for m in masks}
    replay(folder,calls,'new24')

def outcome(folder,mode,k,r):
    return score(read(folder/mode/(k+'.csv')),r['targets'])

def selected_weights(support, r, key, sources, originals, pairs, rng):
    """Fixed candidate budget. Original first, then local pair transfers, gain
    changes and re-combinations from the old singleton screen."""
    ids = r['targets']
    base = tuple(map(tuple,r['w']))
    cap = mass(base)
    pool = {base:None}
    def offer(w):
        if (len(pool)<LIMIT and feasible(w) and mass(w)<=cap
                and all(j//32==support for j,a in w)):
            pool.setdefault(w,None)
    for tag,fit in pairs.items():
        if tag.startswith('fit') and set(fit['targets']) <= set(ids):
            rest=[originals[x] for x in ids if x not in fit['targets']]
            offer(combine(fit,*rest))
    for rate in (.95,.90,.80,.70):
        for only in [None]+ids:
            options=[dict(w=[[j,a*(rate if only is None or x==only else 1)]
                             for j,a in originals[x]['w']]) for x in ids]
            offer(combine(*options))
    for _ in range(3000):
        if len(pool)>=LIMIT:
            break
        n=int(rng.integers(1,len(ids)+1))
        change=set(rng.choice(len(ids),n,replace=False))
        pick=[]
        for i,x in enumerate(ids):
            bank=sources[(support,x)]
            pick.append(bank[int(rng.integers(len(bank)))] if i in change else originals[x])
        offer(combine(*pick))
    return list(pool)

def train(folder,z):
    seed=folder.name
    ids,table,_=original(z,seed)
    assert json.loads((folder/'local24/plan.json').read_text())==table
    # Only local three-bit responses can trigger recalibration.
    failures=[k for k,r in table.items() if not outcome(folder,'local24',k,r)['ok']]
    sources=defaultdict(list)
    for rec in json.loads(z.read(seed+'/fit.json'))['signals']:
        sources[shank(rec),rec['id']].append(rec)
    raw=json.loads(z.read(seed+'/fine/plan.json'))
    originals={x:raw[f'c{x}'] for x in ids}
    pairs=json.loads(z.read(seed+'/pairs/plan.json'))
    rng=np.random.default_rng(875124+int(seed))
    jobs=[]
    for k in failures:
        r=table[k]
        for w in selected_weights(int(k[1]),r,k,sources,originals,pairs,rng):
            jobs.append((k,r['targets'],[list(pair)for pair in w]))
    print(seed,'local failures',failures,'screen',len(jobs),flush=True)
    if not jobs:
        (folder/'choices.json').write_text('{}\n')
        return
    path=folder/'local-screen.txt'
    lines=''.join(f'{i} -1 {len(xs)} '+' '.join(map(str,xs))+' '+
                  ' '.join(f'{p} {v}'for p,v in w)+'\n' for i,(_,xs,w) in enumerate(jobs))
    path.write_text(lines)
    counts=folder/'local-scores.txt'
    subprocess.run([folder.parent/'shortlist',folder,folder/'fields-2.5',path,counts],check=True)
    scores=np.loadtxt(counts,ndmin=2)
    assert len(scores)==len(jobs)
    def rank(i):
        idx,invalid,miss,extra,peak=scores[i]
        assert idx==i
        return invalid,miss+extra,extra,peak,mass(jobs[i][2]),i
    finalists={}
    for k in failures:
        options=sorted((i for i,(tag,_,w) in enumerate(jobs)
                        if tag==k and not scores[i,1] and w!=table[k]['w']),key=rank)
        for j,i in enumerate(options[:3]):
            finalists[f'{k}a{j}']=dict(targets=jobs[i][1],w=jobs[i][2],job=i)
    replay(folder,finalists,'local-finalists')
    choices={}
    for k in failures:
        def cost(r):
            name='local24' if r==k else 'local-finalists'
            rec=table[k] if r==k else finalists[r]
            obs=outcome(folder,name,r,rec)
            return len(obs['extra'])+len(obs['miss']),len(obs['extra']),r!=k,mass(rec['w']),r
        winner=min([k]+[f for f in finalists if f.startswith(k+'a')],key=cost)
        if winner!=k:
            choices[k]=winner
    (folder/'choices.json').write_text(json.dumps(choices,sort_keys=True)+'\n')
    print('choices',choices,flush=True)

def fitted(folder,table):
    revised=table.copy()
    choices=json.loads((folder/'choices.json').read_text())
    if choices:
        variants=json.loads((folder/'local-finalists/plan.json').read_text())
        for k,alt in choices.items():
            revised[k]=variants[alt]
            assert revised[k]['targets']==table[k]['targets']
            assert mass(revised[k]['w'])<=mass(table[k]['w'])
            assert all(j//32==int(k[1]) for j,a in revised[k]['w'])
    return revised

def trialplans(folder,z):
    ids,table,old=original(z,folder.name)
    better=fitted(folder,table)
    new=test_masks(old)
    raw={f'x{m}':make_request(ids,table,m) for m in new}
    alt={f'x{m}':make_request(ids,better,m) for m in new}
    return raw,alt

def verify(folder,z,stage):
    raw,alt=trialplans(folder,z)
    assert json.loads((folder/'new24/plan.json').read_text())==raw
    different={k:r for k,r in alt.items()if r!=raw[k]}
    if stage=='test':
        replay(folder,different,'adjust24')
    elif stage=='grid':
        replay(folder,raw,'grid24','5')
        replay(folder,different,'grid-adjust24','5')
    elif stage=='off':
        replay(folder,raw,'off24','2.5','off')
        replay(folder,different,'off-adjust24','2.5','off')
    elif stage=='all':
        ids,table,_=original(z,folder.name)
        plan={tag:make_request(ids,t,(1<<24)-1)
              for tag,t in [('base',table),('adjusted',fitted(folder,table))]}
        for mesh in ['2.5','5']:
            replay(folder,plan,'all24-'+mesh,mesh)
    else:
        raise ValueError(stage)

if __name__=='__main__':
    root,archive,seed,stage=sys.argv[1:5]
    folder=Path(root)/seed
    assert hashlib.sha256(Path(archive).read_bytes()).hexdigest()==INPUT['sha256']
    with zipfile.ZipFile(archive) as z:
        if stage=='baseline':
            baseline(folder,z)
        elif stage=='train':
            train(folder,z)
        else:
            verify(folder,z,stage)
