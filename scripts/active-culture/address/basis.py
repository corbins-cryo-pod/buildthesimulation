"""Build independent lead fields in the same volume as the four-pad study."""
from pathlib import Path
import sys,json,time
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'volume'))
from field import solve,sample
from design import N
def build(root,key,cuff,h,pad):
    target=root/key/f'basis-{cuff}-{h:g}'
    target.mkdir(exist_ok=True)
    f=target/f'pad-{pad:02}.bin'
    if f.exists():return
    t=time.monotonic()
    phi,mask,stats=solve(key,cuff,h,single=pad-1,mirror=key in ('narrow','broad'))
    P=np.fromfile(root/key/'points.bin','<f4').reshape(N,123,3)
    ok=np.fromfile(root/key/'clear/status.bin','u1')==0
    v,bad=sample(phi,mask,P,h)
    stats.update(pad=pad,geometry=key,cuff=cuff,fallbacks=int(bad[ok].sum()))
    assert stats['fallbacks']==0
    f.with_suffix('.json').write_text(json.dumps(stats,indent=2)+'\n')
    v.astype('<f4').tofile(f.with_suffix('.tmp'))
    f.with_suffix('.tmp').rename(f)
    print(key,cuff,h,pad,round(time.monotonic()-t,2),stats['flux_error'],flush=True)
if __name__=='__main__':
    root,key,cuff,h,*pads=sys.argv[1:]
    for pad in pads:build(Path(root),key,int(cuff),float(h),int(pad))
