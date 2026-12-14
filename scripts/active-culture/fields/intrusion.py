"""Where would a hypothetical zero-volume patch pass through an intact soma?"""
from compare import *
def overlap(folder,key):
    _,layout=make_layout(key)
    X=np.fromfile(folder/'points.bin',dtype='<f4').reshape(10000,123,3)[:,10].astype(float)
    mask=np.fromfile(folder/'status.bin',dtype='u1')
    pads={}
    for j,q in enumerate(layout):
        extent=[2.5,4.5,0]if key=='plane'else ([0,2.5,4.5]if key in ('virtual','fixed') and j>=128 else[2.5,0,4.5])
        d2=np.sum(np.maximum(np.abs(X-q)-extent,0)**2,axis=1)
        ids=np.flatnonzero((d2<8**2)&(mask==0))+1
        if len(ids):pads[j]=ids.tolist()
    return pads
if __name__=='__main__':
    for k in sys.argv[2:]:
        for seed in seeds:
            f=Path(sys.argv[1])/k/str(seed)
            if not (f/'fine/plan.json').exists():continue
            pads=overlap(f,k);s=passed(f)
            print(k,seed,'pads',len(pads),'targets',len(s),'commands using any overlap',sum(any(j in pads for j,a in r['w'])for r in s),'target overlap',sum(any(r['id']in pads.get(j,[])for j,a in r['w'])for r in s))

def anatomy(folder,key,ids):
    """Soma depth and closest sampled axon approach to a driven patch. No initiation inference."""
    X=np.fromfile(folder/'points.bin',dtype='<f4').reshape(10000,123,3)
    _,pads=make_layout('virtual' if key=='shank' else key)
    plan={r['id']:r for r in singles(folder).values()}
    result=[]
    for c in ids:
        P=X[c-1].astype(float);dist=[]
        for j,w in plan[c]['w']:
            extent=[2.5,4.5,0]if key=='plane'else([0,2.5,4.5]if key in ('virtual','fixed','shank')and j>=128 else[2.5,0,4.5])
            dist.append(np.linalg.norm(np.maximum(np.abs(P-pads[j])-extent,0),axis=1))
        D=np.min(dist,axis=0);axon=int(np.argmin(D[11:])+11)
        result.append([c,round(P[10,2],2),round(D[10],2),round(D[axon],2),axon])
    return result
