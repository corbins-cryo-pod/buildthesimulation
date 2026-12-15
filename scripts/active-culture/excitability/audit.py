"""Post-fit sensitivity. Only patch a temporary copy of the gate lookup."""
from fit import out,exe,source,load,Path,json,subprocess,paramline,events,np
import tempfile,shutil,csv
here=Path(__file__).resolve().parent
result=source/'culture/excitability/results.json'
study=json.loads(result.read_text())
p=study['params'][study['chosen']]
def compile_alternate(root):
    (root/'network').mkdir()
    (root/'excitability').mkdir()
    for f in ('sources.hpp','cable.hpp','field-grid.hpp','excitability/clamp.cpp'):
        shutil.copyfile(here.parent/f,root/f)
    src=(here.parent/'network/tree.hpp').read_text()
    ref='const auto& g=rate[i][int(nearbyint(50*s.v))];'
    assert src.count(ref)==1
    alt="""const double u=50*s.v;
      const int lo=min(7499,int(floor(u)));
      const double frac=u-lo;
      const auto &a0=rate[i][lo],&a1=rate[i][lo+1];
      auto g=a0;
      g.m+=frac*(a1.m-a0.m); g.h+=frac*(a1.h-a0.h); g.n+=frac*(a1.n-a0.n);
      g.dm+=frac*(a1.dm-a0.dm); g.dh+=frac*(a1.dh-a0.dh); g.dn+=frac*(a1.dn-a0.dn);"""
    (root/'network/tree.hpp').write_text(src.replace(ref,alt))
    subprocess.run(['g++','-O3','-std=c++17','-march=native','-fopenmp',root/'excitability/clamp.cpp','-o',root/'linear'],check=True)
def simulate(program,dt,rows):
    lines=[paramline(d,p) for d in rows]
    out=subprocess.check_output([program,str(dt),'metrics','8'],input=str(len(rows))+'\n'+'\n'.join(lines)+'\n',text=True)
    res=[]
    for d,line in zip(rows,out.splitlines(),strict=True):
        early,base,peak,n,*tt=map(float,line.split('|')[0].split())
        assert early==0 and n==len(tt)
        res.append(dict(sweep=d['sweep'],bias=d['bias'],step_us=dt*1000,count=int(n),times=tt))
    return res
def save(name,array):
    with (out/(name+'.csv')).open('w') as f:
        writer=csv.DictWriter(f,list(array[0]));writer.writeheader()
        for r in array:writer.writerow({**r,'times':' '.join(map(str,r['times']))})
    study[name]=array
with tempfile.TemporaryDirectory() as td:
    root=Path(td);compile_alternate(root)
    checks=[]
    for mode,cmd in [('nearest',exe),('linear',root/'linear')]:
        for h in [.01,.005,.0025,.00125,.000625]:
            rows=simulate(cmd,h,[load(n) for n in (51,54,58,12,14,15,41,68)])
            checks.extend(dict(lookup=mode,**r) for r in rows)
            print(mode,h,[(r['sweep'],r['count'],r['times'][:1]) for r in rows],flush=True)
    save('convergence',checks)
    bias=[dict(load(51),bias=x) for x in sorted(set([load(51)['bias'],load(54)['bias']]+[i/4 for i in range(-12,13)]))]
    scans=[]
    for mode,cmd in [('nearest',exe),('linear',root/'linear')]:
        scans.extend(dict(lookup=mode,**r) for r in simulate(cmd,.01,bias))
    save('bias',scans)
    result.write_text(json.dumps(study,separators=(',',':'),allow_nan=False))
