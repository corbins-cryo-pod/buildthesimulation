"""Follow-up for the one recurring extra. New conditional commands only."""
from transfer import *

N=16
CHALLENGE_SEED=512191
CASE='386721'
S=6

def plans(folder,z):
    ids,t,old=original(z,CASE)
    table=fitted(folder,t)
    assert table['s6b5']['targets']==[2753,5439] and table['s6b5']==t['s6b5']
    rng=np.random.default_rng(CHALLENGE_SEED)
    used=set(old+test_masks(old))
    states=[]
    while len(states)<N:
        m=int(rng.integers(0,1<<24))
        m=(m|(1<<S)|(1<<(S+16)))&~(1<<(S+8))
        if m in used:
            continue
        used.add(m)
        states.append(m)
    result={}
    for m in states:
        base=make_request(ids,table,m)
        assert 's6b5' in base['parts']
        result[f'b{m}']=base
        result[f'r{m}']=dict(base,w=[[p,round(a*.95,8) if p//32==S else a]for p,a in base['w']])
    return result

if __name__=='__main__':
    root,archive,mesh,part,count=sys.argv[1:6]
    f=Path(root)/CASE
    with zipfile.ZipFile(archive)as z:
        plan=plans(f,z)
    group=dict(list(plan.items())[int(part)::int(count)])
    replay(f,group,'check7-'+mesh+'-'+part,mesh)
