"""Collate image, motion and independent numerical tests. No browser-specific data."""
from search import *
import gzip,shutil
def get(name):
    return list(csv.DictReader((OUT/name).open()))
def compact():
    record_lookup={}
    summary=[]
    records=[]
    curves=[]
    manifest=json.loads((ROOT/'work/manifest.json').read_text())
    for d in SPEC['designs']:
        id=d['id']
        with gzip.open(OUT/('frames-'+id+'.csv.gz'),'rt') as fp:
            frames=list(csv.DictReader(fp))
        assert len(frames)==sum(i['frames'] for i in manifest)*4
        video={i['id'] for i in manifest if i['kind']=='video'}
        for D in SPEC['gaps']:
            pairs=[(r['score'],r['rms']) for r in frames if int(r['gap'])==D and r['stimulus'] in video]
            assert len(pairs)==1050
            record_lookup[(id,D)]=pairs
            rows=get(f'scenes-{id}-{D}.csv')
            assert len(rows)==50
            records.extend(rows)
            row=dict(id=id,D=D,clips={},movie=0.,photo=0.)
            for item in rows:
                q=float(item['score'])
                if item['kind']=='video':
                    row['clips'][item['stimulus']]=q
                    row['movie']+=q/14
                else:
                    row['photo']+=q/36
            summary.append(row)
    write('scenes.csv',records)
    rows=[]
    rng=np.random.default_rng(947)
    resample=rng.integers(0,14,size=(10000,14))
    for D in SPEC['gaps']:
        q=sorted([r for r in summary if r['D']==D],key=lambda r:-r['movie'])
        print(D,[(r['id'],round(r['movie'],4),round(r['photo'],3)) for r in q])
        for a,b in [(q[0],q[1]),(next(r for r in q if r['id']=='P30'),next(r for r in q if r['id']=='S28'))]:
            deltas=np.array([v-b['clips'][k] for k,v in a['clips'].items()])
            pct=np.percentile(deltas[resample].mean(axis=1),[2.5,97.5])
            rows.append(dict(gap=D,first=a['id'],other=b['id'],mean_diff=float(deltas.mean()),
                             positive=int((deltas>0).sum()),lower=pct[0],upper=pct[1]))
    write('paired.csv',rows)
    out=ROOT/'build'
    cases=json.loads((out/'data/index.json').read_text())['cases']
    np.asarray([record_lookup[m['id'],m['D']] for m in cases],dtype='<f4').tofile(out/'data/frame-scores.bin')
    (out/'results').mkdir(exist_ok=True,parents=True)
    drives=[r for d in SPEC['designs'] for r in get('drive-'+d['id']+'.csv')]
    assert len(drives)==98
    write('drive.csv',drives)
    stats=[]
    for d in SPEC['designs']:
        pairs=[r for r in drives if r['id']==d['id']]
        stats.append(dict(id=d['id'],wins=sum(float(r['score'])>float(r['raw']) for r in pairs),
             **{k:np.mean([float(r[k]) for r in pairs]) for k in ('score','raw','clipFraction','meanAbsoluteOpticalError')}))
    print('contrast',stats)
    for r in ['drive','search','comparison','scenes','tolerance','uncertainty-summary','finalists','field-video-check','gratings','heat','paired']:
        shutil.copyfile(OUT/(r+'.csv'),out/'results'/(r+'.csv'))
    tests=get('uncertainty-summary.csv')
    search=[[int(r['pitch']),float(r['robust']),r['passed']=='True',float(r['r']),int(float(r['outer'])-float(r['inner'])),int(r['shunt'])] for r in get('search.csv')]
    labels={it['id']:it['title'] for it in manifest if it['kind']=='video'}
    bundle=dict(drives=stats,media=summary,tests=tests,paired=rows,labels=labels,search=search,heat=get('heat.csv'))
    (out/'data/results.json').write_text(json.dumps(bundle,separators=(',',':'))+'\n')
if __name__=='__main__':compact()
