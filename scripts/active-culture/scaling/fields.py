"""Solve pad fields in a symmetric conductor. Sample the asymmetric culture afterwards."""
import sys,json,time
from pathlib import Path
import numpy as np
base=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(base/'volume'),str(base/'address')]
from design import contacts,N,L,distance
from basis import build
from field import solve,sample

def run(root,key,h,part=0,parts=1):
    shell=0 if key=='plate' else 20
    if key in ['narrow','broad']:
        for p in range(1+part,33,parts):build(root,key,shell,h,p)
        return
    case=root/key
    folder=case/f'basis-{shell}-{h:g}'
    folder.mkdir(exist_ok=True)
    points=np.fromfile(case/'points.bin','<f4').reshape(N,123,3)
    ok=np.fromfile(case/'clear/status.bin','u1')==0
    sites=[p[:3] for p in contacts(key)]
    jobs=[]
    for i,(x,y,z) in enumerate(sites):
        pair=(L-x,y,z)
        ids=sorted(set([i,sites.index(pair) if pair in sites else i]))
        if i==ids[0]:jobs.append(ids)
    for ids in jobs[part::parts]:
        if all((folder/f'pad-{j+1:02}.bin').exists() for j in ids):continue
        start=time.monotonic()
        phi,mask,meta=solve(key,shell,h,single=ids[0])
        assert np.array_equal(mask,mask[::-1])
        for j in ids:
            f=folder/f'pad-{j+1:02}.bin'
            v,bad=sample(phi if j==ids[0] else phi[::-1],mask,points,h)
            assert bad[ok].sum()==0
            f.with_suffix('.json').write_text(json.dumps(dict(meta,geometry=key,pad=j+1,source_pad=ids[0]+1,cuff=shell,fallbacks=0))+'\n')
            v.astype('<f4').tofile(f.with_suffix('.tmp'))
            f.with_suffix('.tmp').replace(f)
        print(key,h,ids,round(time.monotonic()-start,2),flush=True)
if __name__=='__main__':run(Path(sys.argv[1]),sys.argv[2],float(sys.argv[3]),*map(int,sys.argv[4:]))
