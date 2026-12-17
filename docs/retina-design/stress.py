"""Paired scenario tests of sensitivity to tolerances and shifted grating frequencies."""
from search import *
from scipy.stats import qmc
from conductor import LITERATURE
def run(v):
    order,d,q=v
    z=dict(d)
    if d['h']:z['h']+=q[0]
    z['shunt']*=1+.20*q[1]
    z['r']+=.15*q[2]
    z['inner']-=.10*q[3]
    z['outer']+=.10*q[3]
    scale=np.array([1+.2*q[5],1+.2*q[6],1+.2*q[7],1+.2*q[8],1+.2*q[8],1])
    alternate=order%2  # shared across designs in a block
    sigma=np.asarray(LITERATURE if alternate else BASE)*scale
    cfg=dict(size=13,refine=.49,radius=600.,harmonics=7,
         sigma=sigma,angles=np.deg2rad([5.,20.,27.5]),periods=np.array([84.,128.,192.,288.]),blur=9.5+5.5*q[4])
    rows=[project(z,D,[z],**cfg)[0] for D in TRAIN]
    a=aggregate(z,rows)
    return dict(scenario=order,profile='B' if alternate else 'A',blur_um=cfg['blur'],
        debris=sigma[0],inl=sigma[1],ipl=sigma[2],gcl=sigma[3],**a)

def save(rows):
    write('tolerance.csv',rows)
    out=[]
    for d in SPEC['designs']:
        cases=[r for r in rows if r['id']==d['id']]
        scores=np.array([r['robust'] for r in cases])
        wins=sum(r['robust']==max(z['robust'] for z in rows if z['scenario']==r['scenario']) for r in cases)
        out.append(dict(id=d['id'],first=wins,low=scores.min(),median=np.median(scores),high=scores.max(),
                  passed=sum(r['passed'] for r in cases)))
    write('uncertainty-summary.csv',out)
    print(json.dumps(out,default=int))
if __name__=='__main__':
    # Identical dimension changes and tissue conditions for each matched set of seven.
    q=qmc.LatinHypercube(9,seed=1921).random(n=32)*2-1
    with Pool(int(os.getenv('WORKERS',2))) as pool:
        rows=pool.map(run,[(i,d,row) for i,row in enumerate(q) for d in SPEC['designs']],chunksize=1)
    save(rows)
