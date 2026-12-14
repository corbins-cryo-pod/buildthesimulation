"""A uniform E field and a primary induction field in a large homogeneous medium.
No interior current source. No coil, bath boundaries or safety constraints inferred.
"""
from compare import *
from experiment import score,read
def generate(folder,dest):
    p=np.fromfile(folder/'points.bin',dtype='<f4').reshape(10000,123,3).astype(float)-250.
    # The voltage primitive along a tree is unique up to a constant. In a field
    # with nonzero curl it is different for each path, not a scalar bath potential.
    # E(r)=E_ref (e_axis cross r)/250 for induction. Along a straight edge,
    # integral(E dot dl) = E_ref * (parent cross child)[axis]/250.
    parent=np.arange(123)-1;parent[87]=38;parent[103]=59
    q=np.zeros_like(p)
    for j in range(1,123):
        k=parent[j]
        q[:,j]=q[:,k]-np.cross(p[:,k],p[:,j])/250.
    # V/m times micrometres gives 0.001 mV. Basis is 1000 V/m.
    plan={}
    for family,U in enumerate([-p,q]):
        label=['electric','induction'][family]
        for axis in range(3):
            j=3*family+axis
            U[:,:,axis].astype('<f4').tofile(dest/f'{j}.bin')
            for amp in [75,200,400]:
                for sign in [1,-1]:
                    tag=f'{label}{axis}_'+('pos'if sign==1 else'neg')+str(amp)
                    plan[tag]=dict(w=[[j,sign*amp/1000]],kind=label,axis=axis,level=sign*amp,targets=[])
    return plan
def remote(root,seed):
    folder=root/'virtual'/str(seed);dest=folder/'fields-remote';dest.mkdir(exist_ok=True)
    plan=generate(folder,dest)
    replay(folder,plan,'remote','remote')
    for tag,r in plan.items():
        rows=read(folder/'remote'/(tag+'.csv'))
        print(tag,sum(v[6] for v in rows.values()),sum(any(v[7:])for v in rows.values()))
    for f in dest.glob('*.bin'):f.unlink()
if __name__=='__main__':remote(Path(sys.argv[1]),seeds[0])
