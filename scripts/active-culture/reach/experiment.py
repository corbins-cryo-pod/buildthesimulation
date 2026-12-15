"""Build a sparse command plan and record each post-pulse compartment."""
from pathlib import Path
import json,sys,subprocess
import numpy as np
from calibrate import seeds
def replay(folder,plan,name='fine',mesh='2.5',mode='connected'):
    dest=folder/name;dest.mkdir(exist_ok=True)
    path=dest/'commands.txt'
    commands=''.join(tag+' '+ ' '.join(f'{j} {a}'for j,a in r['w'])+'\n' for tag,r in plan.items())
    if path.exists() and path.read_text()!=commands:raise ValueError('existing plan differs')
    path.write_text(commands)
    (dest/'plan.json').write_text(json.dumps(plan)+'\n')
    if any(not (dest/f'{tag}.csv').exists() for tag in plan):
        subprocess.run([folder.parent/'recruit',folder,folder/f'fields-{mesh}',path,dest,mode],check=True)
def singles(folder):
    bank=json.loads((folder/'fit.json').read_text())['bank']
    return {'c'+str(r['id']):dict(r,targets=[r['id']])for r in bank}
if __name__=='__main__':
    root=Path(sys.argv[1])
    for mode,mesh in [('fine','2.5'),('coarse','5')]:
        for s in seeds:
            folder=root/str(s)
            replay(folder,singles(folder),mode,mesh)
def read(path):
    if path.read_bytes().count(b"\n")==1:return {}
    x=np.loadtxt(path,delimiter=',',skiprows=1,dtype=int,ndmin=2)
    return {int(v[0]):v[1:].tolist() for v in x}
def score(rows,targets):
    target=set(targets)
    hits=sorted(c for c,v in rows.items()if c in target and v[6])
    extra=sorted(c for c,v in rows.items()if c not in target and any(v[7:]))
    return dict(hits=hits,extra=extra,miss=sorted(target-set(hits)),ok=len(hits)==len(target) and not extra,
                branches=sum(any(v[94:])for c,v in rows.items()if c in hits),
                both=sum(all([any(v[94:110]),any(v[110:])])for c,v in rows.items()if c in hits),
                hidden=[c for c in extra if rows[c][0]<0],
                local=[c for c in extra if max(rows[c][0],*rows[c][2:5])<0],
                weak=[c for c,v in rows.items()if c not in target and not any(v[7:])])
def passed(folder,mode='fine'):
    return [r for tag,r in singles(folder).items()if score(read(folder/mode/(tag+'.csv')),r['targets'])['ok']]
