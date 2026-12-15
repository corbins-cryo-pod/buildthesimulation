"""One physical array, four routing budgets. Nested menus, connected tests from rest."""
from film import *
from calibrate import calibrate
from experiment import read,score,replay
from trial import folder_for,coords,exact,remove_fields
from groups import packet,testset,ask
BUDGETS=(32,64,128,256)
def test(root,base,seed):
    f=folder_for(root,base,'film',seed)
    if not (f/'fit.json').exists():
        sample(root,f,'twin',2.5)
        calibrate(f.parent,seed,BUDGETS)
    else:sample(root,f,'twin',2.5)
    fit=get(f/'fit.json')
    initial={f"c{r['id']}":dict(r,targets=[r['id']])for r in fit['bank']}
    replay(f,initial,'first')
    ok=exact(f,'first',initial);won={initial[k]['id']for k in ok}
    proposed={r['id']:r for r in initial.values()}
    others={f'a{i}':dict(r,targets=[r['id']]) for i,r in enumerate(fit['signals'])
            if r['id']not in won and r['w']!=proposed[r['id']]['w']}
    replay(f,others,'retry')
    recover=exact(f,'retry',others)
    winners={initial[k]['id']:initial[k]for k in ok}
    for k in recover:
        r=others[k];winners.setdefault(r['id'],r)
    nominal={f'c{i}':r for i,r in winners.items()}
    print('ALONE',seed,len(initial),len(won),len(others),len(winners),flush=True)
    # Retest every selected command without refitting at 90% of its original magnitude.
    # This is an imposed gain error, not a predicted drop from the metal leads.
    weak={k:dict(r,w=[[j,round(a*.90,6)]for j,a in r['w']])for k,r in nominal.items()}
    replay(f,weak,'weak');retained=exact(f,'weak',weak)
    print('RETAINED',seed,len(retained),flush=True)
    levels={}
    for n in BUDGETS:
        bank=[r for r in winners.values()if r['min']<=n]
        assert all((j+1)%(256//n)==0 for r in bank for j,a in r['w'])
        ids=[r['id']for r in bank]
        ranked=packet(bank) if len(bank)>=8 and n>=64 else []
        group=[r['id']for r in ranked]
        levels[n]=dict(ids=ids,stable=[i for i in ids if f'c{i}'in retained],group=group)
        print('BANKSIZE',seed,n,len(ids),len(levels[n]['stable']),len(group),flush=True)
        if n<64 or not ranked:continue
        plan=testset(ranked)
        for size in [16,24,32,40,48]:
            if size<=len(ranked):plan[f'w{size}']=ask(ranked[:size])
        replay(f,plan,f'challenge-{n}')
        print('MULTI',n,seed,len(exact(f,f'challenge-{n}',plan)),len(plan),flush=True)
    if seed==SEEDS[0]:
        name='challenge-256';p=get(f/name/'plan.json')
        replay(f,{'m255':p['m255']},'reference',mode='full')
        for ext in ['txt','csv']:assert (f/name/f'm255.{ext}').read_bytes()==(f/'reference'/f'm255.{ext}').read_bytes()
    dump(f/'levels.json',levels)
    remove_fields(f)
if __name__=='__main__':
    root,base=map(Path,sys.argv[1:3]);configure()
    assert get(root/'layout.json')==geom.layout('twin')
    for seed in SEEDS:test(root,base,seed)
