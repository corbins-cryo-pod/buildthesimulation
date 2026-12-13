"""Generate the 2.5 um study mesh and compare against the 5 um audit mesh."""
from pathlib import Path
import sys, json
import numpy as np
from design import SHAPES, states, N, STATES
from field import run

def fine(root):
    out=root/'fine'
    out.mkdir(exist_ok=True)
    for key in SHAPES:
        d=out/key;d.mkdir(exist_ok=True)
        def link(path,target):
            if not path.exists():path.symlink_to(target.resolve())
        link(d/'points.bin',root/key/'points.bin')
        for s in states(key):
            p=d/s;p.mkdir(exist_ok=True)
            for f in ['points.bin','status.bin']:link(p/f,root/key/s/f)
    for key in SHAPES:
        for h in ([0] if key=='plate' else [20,0,50]):
            d=out/key
            f=d/f'field-{h}.json'
            stages=[s for s in states(key) if STATES[s][0]==h]
            if not all((d/s/'values.bin').exists() for s in stages):run(out,key,h,2.5)
            p=stages[0]
            def values(folder):return np.fromfile(folder/key/p/'values.bin','<f4').reshape(N,123).astype(float)
            a=values(root);b=values(out)
            mask=np.fromfile(d/p/'status.bin','u1')==0
            r=json.loads(f.read_text())
            r['coarse_rel_l2']=float(np.linalg.norm((a-b)[mask])/np.linalg.norm(b[mask]))
            r['coarse_max_node_delta_mV']=float(abs((a-b)[mask]).max())
            r['coarse_max_soma_delta_mV']=float(abs((a-b)[mask,10]).max())
            f.write_text(json.dumps(r,indent=2)+'\n')
if __name__=='__main__':fine(Path(sys.argv[1]))
