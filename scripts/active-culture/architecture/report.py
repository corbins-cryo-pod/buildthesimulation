"""Derive device metrics from the event files. Do not count a repeated target twice."""
from groups import *
from itertools import combinations
from functools import lru_cache
import csv,io,base64,zipfile
public=Path('public/models/cortex/validation/culture/architecture')
keys=['plane','shank','hybrid','twin']
@lru_cache(None)
def plan(d):return get(d/'plan.json')
def readout(d,tag):
    p=plan(d)[tag];rows=read(d/(tag+'.csv'))
    z=score(rows,p['targets'])
    tx=int((d/(tag+'.txt')).read_text().split()[2])
    starts={i:min(j for j in v[7:]if j)for i,v in rows.items()if any(v[7:])}
    return dict(asked=p['targets'],hit=z['hits'],extra=z['extra'],hidden=z['hidden'],miss=z['miss'],
                ok=z['ok'],at=starts,tx=tx,w=p['w'])
def bundles(root,folder,key,seed):
    first=folder/('pop' if key=='shank' else 'group')
    other=folder/'grid8';fast=root/'gain'/key/str(seed)/'group'
    names=list(plan(other))
    assert len(names)==32 and names[:2]==['m0','m255']
    out=[]
    for name in names:
        variants=[readout(d,name) for d in [first,other,fast]]
        assert all(v['asked']==variants[0]['asked']and v['w']==variants[0]['w']for v in variants)
        out.append([int(name[1:]),*map(lambda v:int(v['ok']),variants),
                    *[[len(v['miss']),len(v['extra']),len(v['hidden'])]for v in variants]])
    assert out[0][1:4]==[1]*3
    hits=[readout(d,'m255')for d in [first,other,fast]]
    large=first if key=='shank'else folder/'wide'
    by_n={len(p['targets']):tag for tag,p in plan(large).items()
          if (key=='shank'and(tag.startswith('step')or tag=='packed256'))or tag.startswith('w')}
    wide=[readout(large,by_n[n])for n in sorted(by_n)]
    assert hits[0]['asked']==wide[0]['asked'][:8]
    # Include actual 3D cable positions and per-node first crossings for the animation.
    P=np.fromfile(folder/'points.bin',dtype='<f4').reshape(-1,123,3)
    paths={}
    logs=read(first/'m255.csv')
    for i in hits[0]['asked']+hits[0]['extra']:
        xyz=np.rint(P[i-1]*100).astype('<u2')
        paths[i]=dict(xyz=base64.b64encode(xyz.tobytes()).decode(),events=logs.get(i,[0]*130)[7:])
    return dict(patterns=out,allOn=hits,wide=wide,paths=paths)
def rowsets(root,seed):
    acc=[dict(fine=set(),both=set(),best=set())for j in range(12)]
    for key in ['twin','hybrid']:
        f=root/key/str(seed)
        for d in ['rows','other']:
            for tag,r in plan(f/d).items():
                j=coords(r)+(4 if key=='hybrid'else 0)
                assert key=='twin'or j>=8
                b=acc[j]
                if readout(f/d,tag)['ok']:
                    b['best'].add(r['id'])
                    if d=='rows':
                        b['fine'].add(r['id'])
                        if readout(f/'coarse',tag)['ok']:b['both'].add(r['id'])
    return [{k:sorted(a)for k,a in v.items()}for v in acc]
def design(root,seed,kind,rows):
    f=root/kind/str(seed)
    first=[];both=[]
    for r in get(f/'fit.json')['bank']:
        v=rows[coords(r)+(4 if kind=='hybrid' and coords(r)>=4 else 0)]
        if r['id'] in v['fine']:first.append(r['id'])
        if r['id'] in v['both']:both.append(r['id'])
    arms=list(range(4))+list(range(4,8)if kind=='twin'else range(8,12))
    best=sorted({i for j in arms for i in rows[j]['best']})
    return dict(fine=first,both=both,best=best)
def variants(cultures,limited=False,all_used=False):
    options=[]
    for subset in combinations(range(12),8):
        if all_used and len({i%4 for i in subset if i<8})<4:continue
        sums={m:[len(set().union(*(c['rows'][j][m]for j in subset)))for c in cultures]for m in ('fine','both','best')}
        doubles=sum(i in subset and i+4 in subset for i in range(4))
        if not limited or doubles==0:options.append(dict(rows=list(subset),dual=doubles,**sums))
    folds=[]
    for hold in range(len(cultures)):
        def rank(o):
            values=[n for i,n in enumerate(o['both'])if i!=hold]
            return -sum(values),-min(values),o['dual'],o['rows']
        folds.append(min(options,key=rank))
    return options,folds
def assemble(root,base,study,count,partial):
    old=get(public.parent/'fields/results.json');reach=get(public.parent/'reach/study.json')
    cultures=[]
    for i,s in enumerate(SEEDS[:count]):
        src=reach['cultures'][i];previous=old['cultures'][i]
        assert s==src['seed']==previous['seed']
        geom=root/'tissue'/str(s)
        P=np.fromfile(geom/'points.bin',dtype='<f4').reshape(-1,123,3)
        assert np.array_equal(np.rint(P[:,10]*100).astype('<u2'),np.frombuffer(base64.b64decode(src['xyz']),'<u2').reshape(-1,3))
        rows=rowsets(root,s)
        c=dict(seed=s,rows=rows,designs={},omitted=(np.flatnonzero(np.fromfile(geom/'status.bin',dtype='u1'))+1).tolist())
        for k in keys:
            if k in ['plane','shank']:
                oldk=previous['designs'][k]
                z=dict(fine=oldk['fine'],both=oldk['shared'],best=sorted(oldk['fine']+oldk['added']))
            else:z=design(root,s,k,rows)
            footprint={'overlap':0,'rerouted':0,'sheath':0} if k=='plane' else get(((base/str(s))if k=='shank'else geom)/'counts.json')
            z.update({key:footprint[key]for key in ['overlap','rerouted','sheath']})
            if k!='plane'and not partial:
                z.update(bundles(root,(base if k=='shank'else root/k)/str(s),k,s))
            c['designs'][k]=z
            depth=P[np.array(z['best'])-1,10,2]
            print(s,k,'first / both / best / at least 100 / middle 100',*[len(z[a])for a in ['fine','both','best']],sum(depth>=100),sum((depth>=200)&(depth<300)))
            if 'patterns'in z:
                print('exact',*[sum(a[j]for a in z['patterns'][2:])for j in [1,2,3]],'wide',[(len(a['asked']),len(a['hit']),len(a['extra']))for a in z['wide']])
        cultures.append(c)
    options,folds=variants(cultures) if count>1 else ([],[])
    print('folds',folds)
    if options:
        print('held total',sum(x['both'][i]for i,x in enumerate(folds)),'best pooled',max(sum(o['both'])for o in options))
    sites=[r for r in layout('twin')]+layout('hybrid')[4:]
    tight,limited=variants(cultures,True) if count>1 else ([],[])
    use,engaged=variants(cultures,all_used=True) if count>1 else ([],[])
    if use:assert len(use)==321
    if tight:
        assert len(tight)==16
        print('32 leads per shank',limited,'total',sum(x['both'][i]for i,x in enumerate(limited)))
    return dict(cultures=cultures,choices=folds,limited=limited,engaged=engaged,pads=[[p['xyz']for p in r]for r in sites])
if __name__=='__main__':
    root,base,study=map(Path,sys.argv[1:4])
    partial='--preview'in sys.argv
    result=assemble(root,base,study,int(sys.argv[-1])if partial else 3,partial)
    if partial:dump(root/'preview.json',result)
    else:
        public.mkdir(exist_ok=True)
        dump(public/'study.json',result)
        if len(sys.argv)>4:
            from archive import write
            write(root,base,study,result,sys.argv[4])
