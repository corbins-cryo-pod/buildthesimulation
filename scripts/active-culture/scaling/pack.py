"""Write browser archive. Re-derive all group maxima and both current criteria."""
from pathlib import Path
import sys,json,csv
import numpy as np
from sweep import order,parents,vector
from replay import cases,exact,encode
base=Path('public/models/cortex/validation/culture')
def winning(scores,costs,limit):
    group=[m for m in scores if costs[m]<=limit+1e-9]
    size=max(m.bit_count()for m in group)
    best=sorted([m for m in group if m.bit_count()==size],key=lambda m:(round(costs[m],8),m))
    return dict(size=size,masks=best,peak=round(costs[best[0]],8))
def compact(root,t,name,keep):
    d=json.load((t/name/'done.json').open());key=d['key']
    basis=root/key/('basis-0-2.5' if key=='plate' else 'basis-20-2.5')
    sols=sorted(basis.glob('pad-*.bin'));assert len(sols)==32
    stats=[json.loads(f.with_suffix('.json').read_text()) for f in sols]
    assert all(m['fallbacks']==0 and max(m['rel_residual'],m['flux_error'])<2.e-8 for m in stats)
    B=np.stack([np.fromfile(f,'<f4').reshape(10000,123)[keep,10] for f in sols],axis=1).astype('f8')
    B-=B.mean(0)
    table={};raw=d['events'];ids={id:i for i,id in enumerate(raw)}
    for cfg in d['configs']:
        n=cfg['n'];mode=cfg['mode'];bank=cfg['bank']
        U=B@np.array(cfg['drivers']).T
        U/=np.linalg.norm(U,axis=0)
        G=U.T@U
        dim=round(float(np.trace(G)**2/(G**2).sum()),5)
        valid=set();cost={};scores={};limited=set()
        for m in range(1<<len(bank)):
            if any(p not in valid for p in parents(m)):continue
            v=vector(bank,m)
            if max(abs(v))*(32/n if mode=='shared' else 1)>.50000001:
                limited.add(m);continue
            id=encode(v)
            assert id==cfg['scores'][str(m)]
            scores[m]=ids[id]
            if exact(raw[id],[e['cell']for j,e in enumerate(bank) if m>>j&1]):
                valid.add(m)
                cost[m]=max([sum(abs(v)),*(cost[q]for q in parents(m))])
        assert valid==set(cfg['valid']) and len(scores)==len(cfg['scores']) and limited==set(cfg['limited'])
        table[mode+str(n)]=dict(n=n,mode=mode,bank=bank,valid=sorted(valid),scores=scores,limited=sorted(limited),
            singles=[r['cell']for j,r in enumerate(bank) if 1<<j in valid],dimension=dim,best=winning(valid,cost,32),
            capped=winning(valid,cost,2))
    return dict(stage=d['stage'],configs=table,records=[[r['tx'],r['events']]for r in raw.values()],
                previous=sum(r['prior']for r in raw.values()),links=next(iter(raw.values()))['links'])
def main(root,t):
    keep=np.logical_and.reduce([np.fromfile(root/k/('clear'if k=='plate'else'sparse')/'status.bin','u1')==0 for k in order])
    data=dict(common=int(keep.sum()),models={k:compact(root,t,k,keep)for k in order},refit=compact(root,t,'refit',keep))
    data['tests']={c[0]:json.loads((t/(c[0]+'.json')).read_text()) for c in cases}
    for label,case in data['tests'].items():
        model=data['refit']if len(case['bank'])==7 else data['models']['quad']
        a=model['configs']['spaced32']
        best=a['best']['masks'][0]
        assert [(e['cell'],e['weights'])for e in case['bank']]==[(e['cell'],e['weights'])for j,e in enumerate(a['bank'])if best>>j&1]
    data['groups']=json.load((t/'transfer.json').open())
    print('common cells',keep.sum(),'total trials',sum(len(d['records'])for d in data['models'].values()))
    with (t/'summary.csv').open('w')as f:
        w=csv.writer(f);w.writerow('layout wiring drivers singletons best current_capped peak_absolute_total field_dimension ties preferred_cells'.split())
        for k,d in [*data['models'].items(),('recalibrated',data['refit'])]:
            for name,c in d['configs'].items():
                b=c['best'];m=b['masks'][0]
                values=[k,c['mode'],c['n'],len(c['singles']),b['size'],c['capped']['size'],b['peak'],c['dimension'],len(b['masks']),' '.join(str(r['cell']) for i,r in enumerate(c['bank']) if m>>i&1)]
                w.writerow(values);print(*values)
    (base/'scaling/study.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
if __name__=='__main__':main(Path(sys.argv[1]),Path(sys.argv[2]))
