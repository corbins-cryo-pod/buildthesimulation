from compare import *
import subprocess
from experiment import read
from external import generate
def onset(root):
    f=root/'virtual'/str(seeds[0]);basis=f/'fields-near';basis.mkdir(exist_ok=True)
    generate(f,basis)
    path=root/'near.txt'
    if not path.exists() or len(path.read_text().splitlines())!=24:
        subprocess.run([root/'onset',basis,path],check=True)
    plan={}
    for j in [0,5]:
        data=np.loadtxt(path);level=float(data[data[:,0]==j,-1][-1])
        for n,factor in enumerate([.99,1.,1.01]):
            plan[f'q{j}_{n}']=dict(kind='electric'if j==0 else'induction',level=level*factor,w=[[j,level*factor/1000]],targets=[],axis=0 if j==0 else 2)
    replay(f,plan,'near','near')
    for tag,r in plan.items():
        v=read(f/'near'/(tag+'.csv'));print(tag,r['level'],sum(q[6]for q in v.values()),sum(any(q[7:])for q in v.values()))
    for path in basis.glob('*.bin'):path.unlink()
if __name__=='__main__':onset(Path(sys.argv[1]))
