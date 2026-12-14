"""Retrospective interference with simple solid-sphere proxies.
These distances are deliberately not used by the electrical solver.
"""
from arrange import *
from scipy.spatial import cKDTree
def geometry(f):
    x=np.fromfile(f/'points.bin','<f4').reshape(-1,123,3).astype(float)
    somas=cKDTree(x[:,10])
    end=np.arange(11,123);start=end-1
    start[end==87]=38;start[end==103]=59
    p=x[:,start].reshape(-1,3);q=x[:,end].reshape(-1,3)
    mid=(q+p)/2;vec=q-p;length2=(vec**2).sum(1)
    assert length2.min()>0 and length2.max()<9.251**2
    tree=cKDTree(mid)
    pose=np.fromfile(f/'pose.bin','<f8').reshape(-1,4,3)
    report={}
    for key,inset in [('base',0),('close',1.5)]:
        sites=(pose[:,:3]-inset*((pose[:,0]-x[:,18])/5)[:,None,:]).reshape(-1,3)
        bad=np.zeros((10000,3),bool)
        # Half a segment and the exclusion radius bound the distance to its midpoint.
        pairs=tree.sparse_distance_matrix(cKDTree(sites),8.13,output_type='ndarray')
        a=pairs['i'];b=pairs['j']
        frac=np.clip(((sites[b]-p[a])*vec[a]).sum(axis=1)/length2[a],0,1)
        r2=np.sum((p[a]+frac[:,None]*vec[a]-sites[b])**2,axis=1)
        hit=b[(r2<3.5**2)&(a//112!=b//3)]
        bad.reshape(-1)[hit]=True
        body=(somas.query(sites)[0]<11).reshape(-1,3)
        crossing=((sites<3)|(sites>497)).any(1).reshape(-1,3)
        pairs=cKDTree(sites).query_pairs(6-1e-8,output_type='ndarray')
        overlap=np.zeros(30000,bool);overlap[pairs.ravel()]=True
        both=body|bad
        any_overlap=both|overlap.reshape(-1,3)|crossing
        report[key]=dict(soma=int(body.any(1).sum()),axon=int(bad.any(1).sum()),tissue=int(both.any(1).sum()),central=int(both[:,0].sum()),
            outside=int(crossing.any(1).sum()),other=int(overlap.reshape(-1,3).any(1).sum()),any=int(any_overlap.any(1).sum()))
        np.savetxt(f/('overlap-'+key+'.csv'),np.column_stack([np.arange(1,10001),body.any(1),bad.any(1),both[:,0],overlap.reshape(-1,3).any(1),crossing.any(1)]),fmt='%d',delimiter=',',header='id,soma,foreign_axon,central_tissue,other_source,outside',comments='')
    print(f,report,flush=True)
    (f/'overlap.json').write_text(json.dumps(report)+'\n')
if __name__=='__main__':
    for seed in seeds:geometry(Path(sys.argv[1])/str(seed))
