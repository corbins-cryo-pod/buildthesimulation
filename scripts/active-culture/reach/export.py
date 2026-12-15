"""Build the exact online replay and an auditable data archive from solver logs."""
from population import *
import csv,base64,zipfile,io
dest=Path('public/models/cortex/validation/culture/reach/study.json')
def encoded(a):
    return base64.b64encode(np.rint(a*100).astype('<u2').tobytes()).decode('ascii')
def stage(v):
    return min(((t,j)for j,t in enumerate(v[7:])if t),default=(0,-1))
def log(folder,mode,tag):
    root=folder/mode
    r=json.loads((root/'plan.json').read_text())[tag]
    rows=read(root/(tag+'.csv'))
    z=score(rows,r['targets'])
    edges,inh,tx,full,any_cells=map(int,(root/(tag+'.txt')).read_text().split())
    assert full==sum(v[6]for v in rows.values())
    assert all((v[0],v[2],v[3],v[4])==tuple(v[7+i]or -1 for i in (10,86,102,122))for v in rows.values())
    assert all(51<=t<=1500 for v in rows.values()for t in v[7:]if t)
    return r,rows,dict(**z,targets=r['targets'],current=mass(r['w']),tx=tx,edges=edges)
def compact(z):
    return [len(z[k])for k in ['hits','extra','hidden','miss']]
def trials(folder,mode):
    d=folder/mode
    if not (d/'plan.json').exists():return {}
    return {tag:log(folder,mode,tag) for tag in json.loads((d/'plan.json').read_text()) if (d/(tag+'.csv')).exists()}
def response(folder,mode,tag):
    r,rows,z=log(folder,mode,tag)
    return dict(**z,weights=r['w'],at={c:max(v[0],v[2])if c in z['hits']else stage(v)[0] for c,v in rows.items()})
def branch_case(folder,X,pop):
    _,rows,z=pop['packed256'];_,after,za=log(folder,'protected','tuned')
    def priority(c):
        t,j=stage(rows[c])
        return (c in za['extra'],j<87,t==51,c)
    c=min(z['hidden'] or z['extra'],key=priority)
    return dict(id=c,xyz=encoded(X[c-1]),before=rows[c],after=after.get(c,[]))
def vignette(folder,X,pairs):
    for n in range(30):
        r,rows,z=pairs['sum'+str(n)];a,after,za=pairs['fit'+str(n)]
        if z['extra'] and za['ok']:break
    else:raise ValueError('no paired example')
    return dict(ids=r['targets'],n=n+1,xyz={c:encoded(X[c-1])for c in r['targets']+z['extra']},
                before=rows,after=after,original=r['w'],tuned=a['w'])
def build(folder,partial):
    s=int(folder.name)
    X=np.fromfile(folder/'points.bin',dtype='<f4').reshape(-1,123,3)
    mask=np.fromfile(folder/'status.bin',dtype='u1')
    available=10000-int(mask.sum())
    fine=trials(folder,'fine');coarse=trials(folder,'coarse')
    single=[[r['id'],r['min'],int(z['ok']),int(coarse[tag][2]['ok']),z['both']] for tag,(r,rows,z) in fine.items()]
    assert len(single)==len(singles(folder)) and all(z[4]==1 for z in single)
    pairs=trials(folder,'pairs');pop=trials(folder,'pop')
    out=dict(**json.loads((folder/'counts.json').read_text()),omitted=(np.flatnonzero(mask)+1).tolist(),
             xyz=encoded(X[:,10]),single=single,edges=next(iter(fine.values()))[2]['edges'],
             pair=vignette(folder,X,pairs),scores={},wide={},masks={},dense={})
    assert available==out['available']
    for d in ('pairs','coarsepairs','offpairs'):
        group=trials(folder,d)
        if not partial:assert len(group)==60
        if len(group)==60:
            out['scores'][d]=[[compact(group[k+str(i)][2])for k in ('sum','fit')]for i in range(30)]
    for d1,t1,d2,t2,k in [('pop','packed256','protected','tuned','fine'),('widecheck','packed256','widecheck','tuned','coarse'),('wideoff','packed256','wideoff','tuned','off')]:
        if partial and not all((folder/d/(tag+'.csv')).exists() for d,tag in [(d1,t1),(d2,t2)]):continue
        base=response(folder,d1,t1);tuned=response(folder,d2,t2)
        assert base['targets']==tuned['targets'] and base['current']>=tuned['current']
        out['wide'][k]=[base,tuned]
    if 'fine'in out['wide']:out['branch']=branch_case(folder,X,pop)
    for tag,(r,rows,z)in {**pop,**trials(folder,'remaining')}.items():
        if tag.startswith('m'):out['masks'][int(tag[1:])]=compact(z)
        else:out['dense'][tag]=compact(z)
    out['group']=pop.get('m255',[{},None,None])[0].get('targets',[])
    for name,size in [('stretch',30),('grid8',32)]:
        out[name]={tag:compact(z)for tag,(r,rows,z)in trials(folder,name).items()}
        if not partial:assert len(out[name])==size
    if not partial:
        assert len(out['masks'])==(256 if s==seeds[0]else 32) and len(out['group'])==8
    print(s,[(n,sum(v[1]<=n and v[2]for v in single),sum(v[1]<=n and v[2] and v[3]for v in single))for n in (64,128,256)],
          'masks',sum(x==[x[0],0,0,0]for x in out['masks'].values()),len(out['masks']),
          'pair',out['pair']['n'],'hidden',out.get('branch',{}).get('id'))
    for k,(q,r)in out['wide'].items():print(k,compact(q),compact(r),q['current'],r['current'])
    return out
def archive(root,filename):
    buf=io.StringIO();wr=csv.writer(buf);wr.writerow(['seed','mode','command','requested','full_requested','missed','extra','extra_no_soma','extra_no_soma_or_tips','target_both_branches','exact','sum_abs_model_uA','synaptic_transmissions','target_ids','hit_ids','extra_ids','extra_no_soma_ids'])
    with zipfile.ZipFile(filename,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6)as z:
        for s in seeds:
            folder=root/str(s)
            for d in sorted(folder.iterdir()):
                if not (d/'plan.json').exists():continue
                for tag,(r,rows,m)in trials(folder,d.name).items():
                    wr.writerow([s,d.name,tag,*[len(m[k])for k in ['targets','hits','miss','extra','hidden','local']],m['both'],int(m['ok']),m['current'],m['tx'],*[' '.join(map(str,m[k]))for k in ['targets','hits','extra','hidden']]])
                for file in sorted(d.iterdir()):
                    if file.suffix in ['.csv','.json','.txt']:z.write(file,str(file.relative_to(root)))
            for filename in ['counts.json','fit.json','status.bin','points.bin','wide.txt','wide-scores.txt','jobs.txt','scores.txt']:
                z.write(folder/filename,f'{s}/{filename}')
        z.writestr('trials.csv',buf.getvalue());z.write(root/'layout.json','layout.json')
        z.write('docs/cortex/PALACE_REACH.md','README.md')
        for mesh in ['5','2.5']:
            for f in sorted((root/('grid-'+mesh)).glob('*.json')):z.write(f,str(f.relative_to(root)))
if __name__=='__main__':
    root=Path(sys.argv[1]);partial='--partial'in sys.argv
    data=dict(layout=json.loads((root/'layout.json').read_text()),cultures=[build(root/str(s),partial)for s in seeds])
    dest.write_text(json.dumps(data,separators=(',',':'))+'\n')
    if not partial and len(sys.argv)>2:archive(root,sys.argv[2])
