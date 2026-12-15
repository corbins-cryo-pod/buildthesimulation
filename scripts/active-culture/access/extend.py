"""Follow-up after seeing A. Keep intact geometry and move all centers inward by 1.5 µm."""
from arrange import *
import subprocess
def expand(root,seed):
    f=root/str(seed);g=f/'inward';g.mkdir(exist_ok=True)
    order=np.loadtxt(f/'order.txt',dtype=int)
    v=np.fromfile(f/'pose.bin','<f8').reshape(-1,4,3)
    x=np.fromfile(f/'points.bin','<f4').reshape(-1,123,3).astype(float)
    n=(v[:,0]-x[:,18])/5.
    v[:,:3]-=1.5*n[:,None,:]
    for fn in ['points.bin','order.txt','status.bin']:
        p=g/fn
        if not p.exists():p.symlink_to('../'+fn)
    v.astype('<f8').tofile(g/'pose.bin')
    (g/'plan.txt').write_text(''.join(f'{mode}{size} local 0 0 1 '+('on'if mode=='group'else'off')+' '+' '.join(map(str,order[:size]))+'\n'for mode,size in [('group',5000),('group',10000),('off',1000)]))
    subprocess.run([root/'fitlocal',g,'10000','0'],check=True)
    subprocess.run([root/'replay',g,g/'plan.txt'],check=True)
if __name__=='__main__':
    for s in seeds:expand(Path(sys.argv[1]),s)
