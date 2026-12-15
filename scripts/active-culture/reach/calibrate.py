"""Select 3D templates before consulting the connected network. Arrays are nested."""
import json,sys,subprocess,csv,itertools
from pathlib import Path
import numpy as np
seeds=[386721,410317,527119]
def menu(budgets=(64,128,256)):
    library={}
    for budget in budgets:
        gap=256//budget
        for j in range(gap-1,32,gap):
            options=[{j:1.}]
            if j+gap<32:
                options+=[{j:1.,j+gap:1.},{j:1.,j+gap:-1.}]
                if j>=gap:options+=[{j-gap:-.5,j:1.,j+gap:-.5}]
            for option in options:
                w=tuple(option.get(i,0.)for i in range(32))
                library.setdefault(w,budget)
    return list(library.items())
def calibrate(root,seed,budgets=(64,128,256)):
    folder=root/str(seed);lib=menu(budgets)
    plan=folder/'library.txt'
    plan.write_text(''.join(f'{j} 0 '+ ' '.join(map(str,w))+'\n' for j,(w,_)in enumerate(lib)))
    signals=[]
    for s in range(8):
        path=folder/f'shank-{s}';path.mkdir(exist_ok=True)
        for j in range(32):
            ln=path/f'pad-{j+1:02}.bin'
            if not ln.exists():ln.symlink_to(f'../fields-2.5/{s*32+j}.bin')
        file=path/'screen.csv'
        if not file.exists():
            subprocess.run([root/'screen',folder,path,path/'screen.tmp',plan],check=True)
            (path/'screen.tmp').replace(file)
        with file.open()as f:rows=list(csv.DictReader(f))
        for (j,sign,c),group in itertools.groupby(rows,key=lambda r:(int(r['pattern']),int(r['level'])>0,int(r['single']))):
            if not c:continue
            levels=[int(x['level']) for x in group]
            assert abs(levels[-1])-abs(levels[0])==2*(len(levels)-1)
            v,minimum=lib[j]
            for i,level in enumerate(levels):
                w=[[s*32+p,round(x*level/40.,6)] for p,x in enumerate(v)if x]
                signals.append(dict(id=c,w=w,min=minimum,span=len(levels),margin=min(i,len(levels)-1-i)))
        print('SHANK',seed,s,len(rows),len(signals),flush=True)
    # Lowest driver count first. Once accepted in calibration a cell keeps
    # its template as additional pads become available.
    signals.sort(key=lambda r:(r['min'],-r['span'],-r['margin'],len(r['w']),round(sum(v*v for j,v in r['w']),7)))
    bank={}
    for r in signals:bank.setdefault(r['id'],r)
    out=dict(bank=list(bank.values()),signals=signals)
    print('BANK',seed,[sum(r['min']<=n for r in bank.values())for n in budgets],flush=True)
    (folder/'fit.tmp').write_text(json.dumps(out,separators=(',',':'))+'\n')
    (folder/'fit.tmp').replace(folder/'fit.json')
if __name__=='__main__':
    for seed in seeds:calibrate(Path(sys.argv[1]),seed)
