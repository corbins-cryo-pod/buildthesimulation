"""Resolve every still-undecided cell in the finite short-screen candidate library.
No claim is made about profiles excluded by screening or continuous current optima.
"""
from compare import *
from experiment import score,read
def exhaust(root,base,key):
    top=root/'menu';top.mkdir(exist_ok=True)
    if not (top/'interpolate.so').exists():(top/'interpolate.so').symlink_to((root/'interpolate.so').resolve())
    model=base if key=='shank'else root/key
    dest=top/key;dest.mkdir(exist_ok=True)
    if not (dest/'recruit').exists():(dest/'recruit').symlink_to((base/'recruit').resolve())
    plans={}
    for s in seeds:
        folder=model/str(s);f=dest/str(s);f.mkdir(exist_ok=True)
        for p in ['points.bin','status.bin']+(['fields-2.5'] if key=='shank'else []):
            if not (f/p).exists():(f/p).symlink_to((folder/p).resolve())
        successful={r['id']for r in passed(folder)}
        bank=json.loads((folder/'fit.json').read_text());first={r['id']:r['w']for r in bank['bank']}
        plans[s]={f'a{j}':dict(r,targets=[r['id']])for j,r in enumerate(bank['signals'])
              if r['id']not in successful and r['w']!=first[r['id']]}
    if key!='shank':
        keep={s:{j for r in pl.values()for j,v in r['w']}for s,pl in plans.items()}
        fields(top,base,key,seeds,2.5,keep)
    for s,plan in plans.items():
        f=dest/str(s)
        replay(f,plan,'alternatives')
        winners={}
        for tag,r in plan.items():
            if score(read(f/'alternatives'/(tag+'.csv')),r['targets'])['ok']:winners.setdefault(r['id'],tag)
        if key!='shank':
            for path in (f/'fields-2.5').glob('*.bin'):path.unlink()
        print('MENU',key,s,len(plan),len(winners),winners,flush=True)
        (f/'extra.json').write_text(json.dumps(winners)+'\n')
if __name__=='__main__':
    root,base=map(Path,sys.argv[1:3])
    for name in sys.argv[3:]:exhaust(root,base,name)
