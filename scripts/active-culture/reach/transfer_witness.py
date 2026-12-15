"""Post hoc reduction of the first failed adjusted pattern in each culture.
Keep the missed cell's local command fixed. Try adding each other active
shank separately and, only if necessary, each pair of other shanks.
"""
from itertools import combinations
from transfer import *

def reduce_case(folder,z):
    ids,t,old=original(z,folder.name)
    table=fitted(folder,t)
    before,after=trialplans(folder,z)
    index=0
    for index,(k,r) in enumerate(after.items(),1):
        d='new24' if r==before[k] else 'adjust24'
        obs=outcome(folder,d,k,r)
        if not obs['ok']:
            break
    else:
        return
    if not obs['miss']:
        raise ValueError('First failure does not have a miss')
    target=obs['miss'][0]
    j=ids.index(target)%8
    own=next(p for p in r['parts'] if int(p[1])==j)
    others=[p for p in r['parts'] if p!=own]
    assert target in table[own]['targets']
    choices=json.loads((folder/'choices.json').read_text())
    assert outcome(folder,'local-finalists' if own in choices else 'local24',choices.get(own,own),table[own])['ok']
    summary=dict(index=index,tag=k,cell=target,own=own,others=others,tests={})
    for depth in (1,2):
        plan={}
        for subset in combinations(others,depth):
            req={x for q in [own,*subset] for x in table[q]['targets']}
            m=sum(1<<i for i,x in enumerate(ids)if x in req)
            plan['r'+str(m)]=make_request(ids,table,m)
        case=f'add{depth}'
        replay(folder,plan,case)
        triggered=[k for k,p in plan.items()if target in outcome(folder,case,k,p)['miss']]
        summary['tests'][case]=dict(checked=len(plan),triggered=triggered)
        if triggered:
            example=triggered[0]
            challenge={example:plan[example],own:table[own]}
            replay(folder,challenge,'reduced-off','2.5','off')
            replay(folder,challenge,'reduced-grid','5')
            summary['example']=example
            break
    (folder/'witness.json').write_text(json.dumps(summary)+'\n')
    print(summary)

if __name__=='__main__':
    root,archive,seed=sys.argv[1:4]
    with zipfile.ZipFile(archive)as z:
        reduce_case(Path(root)/seed,z)
