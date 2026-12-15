"""Extract first events, successful IDs and all attempted commands for audit."""
from testbank import *
import io,csv,zipfile
dest=Path('public/models/cortex/validation/culture/fabrication')
def result(f,mode,tag,p):
    v=score(read(f/mode/(tag+'.csv')),p['targets'])
    contacts=[int(j)for j,a in p['w'] if a]
    assert len(set(contacts))==len(contacts)
    drivers=[sum(j//32==k for j in contacts)for k in range(8)]
    return dict(drivers=drivers,asked=p['targets'],hit=v['hits'],miss=v['miss'],extra=v['extra'],hidden=v['hidden'],exact=bool(v['ok']))
def assemble(root,seeds):
    out=[]
    for s in seeds:
        f=root/'film'/str(s);m=get(f/'levels.json')
        status=np.fromfile(f/'status.bin','u1')
        t=get(f/'counts.json');assert t['overlap']==int(status.sum())
        t['omitted']=(np.flatnonzero(status)+1).tolist()
        X=np.fromfile(f/'points.bin','<f4').reshape(10000,123,3)
        t['cases']={}
        for n in BUDGETS:
            z=m[str(n)]
            ids=z['ids']
            assert len(ids)==len(set(ids)) and set(z['stable'])<=set(ids)
            assert not set(ids)&set(t['omitted'])
            # The weak replay applies a nonzero factor to every winning command.
            # Its support is identical to the nominal setting.
            weak=get(f/'weak/plan.json')
            z['used']=sorted(set(j for i in ids for j,a in weak['c'+str(i)]['w']if a))
            assert all((j+1)%(256//n)==0 for j in z['used'])
            z['deep']=[i for i in ids if X[i-1,10,2]>=100]
            if n>=64:
                mode='challenge-'+str(n)
                plan=get(f/mode/'plan.json')
                samples={k:result(f,mode,k,p)for k,p in plan.items()}
                z['random']=[[int(k[1:]),len(v['miss']),len(v['extra'])]for k,v in samples.items() if k[0]=='m'and k not in ['m0','m255']]
                assert len(z['random'])==30 and samples['m0']['exact']
                z['together']=[v for k,v in samples.items() if k=='m255'or k[0]=='w']
            t['cases'][n]=z
            print(s,n,*[len(z[k])for k in ['ids','stable','deep']],sum(not(a+b)for _,a,b in z.get('random',[])),[(len(x['asked']),len(x['hit']),len(x['extra']))for x in z.get('together',[])])
        out.append(t)
    return dict(samples=out,layout=[p['xyz']for row in get(root/'layout.json')for p in row])
def write_csv(z,name,a):
    buf=io.StringIO();csv.writer(buf).writerows(a);z.writestr(name,buf.getvalue())
def archive(root,output):
    with zipfile.ZipFile(output,'w',zipfile.ZIP_DEFLATED,compresslevel=5)as z:
        events=[['seed','batch','command','lowest_budget','exact','requested','target_hits','misses','extras','no_soma','targets','hit_ids','extra_ids','weights_json']]
        summary=[['seed','contacts','individual','gain90','depth_100_or_more','random_8_exact','sixteen_requested_hits','sixteen_extra']]
        for t in get(dest/'results.json')['samples']:
            s=str(t['seed']);f=root/'film'/s
            for rule in ['counts.json','status.bin','points.bin','fit.json','library.txt','levels.json','shank-*/screen.csv']:
                for file in f.glob(rule):z.write(file,s+'/'+str(file.relative_to(f)))
            z.write(root/'tissue'/s/'rerouted.bin',s+'/rerouted.bin')
            for n,v in t['cases'].items():
                wide=next((r for r in v.get('together',[])if len(r['asked'])==16),None)
                summary.append([s,n,len(v['ids']),len(v['stable']),len(v['deep']),sum(not(a+b)for _,a,b in v['random'])if 'random'in v else '',
                                len(wide['hit'])if wide else '',len(wide['extra'])if wide else ''])
            for mode in ['first','retry','weak','challenge-64','challenge-128','challenge-256','reference']:
                src=f/mode
                if mode=='reference'and not src.exists():continue
                z.write(src/'plan.json',s+'/'+mode+'/plan.json')
                for tag,p in get(src/'plan.json').items():
                    row=result(f,mode,tag,p)
                    events.append([s,mode,tag,p.get('min',''),int(row['exact']),*[len(row[a])for a in ['asked','hit','miss','extra','hidden']],
                                   *['|'.join(map(str,row[a]))for a in ['asked','hit','extra']],json.dumps(p['w'])])
                    for ext in ('.csv','.txt'):z.write(src/(tag+ext),s+'/'+mode+'/'+tag+ext)
        write_csv(z,'commands.csv',events);write_csv(z,'summary.csv',summary)
        print('archived',len(events)-1)
        for entry in ['routes.json','results.json']:z.write(dest/entry,entry)
        for file in sorted((root/'flux').glob('*.json')):z.write(file,'flux/'+file.name)
        z.write('docs/cortex/PALACE_FABRICATION.md','README.md')
if __name__=='__main__':
    root=Path(sys.argv[1])
    if '--preview'in sys.argv:dump(root/'preview.json',assemble(root,SEEDS[:1]))
    else:
        dump(dest/'results.json',assemble(root,SEEDS))
        if len(sys.argv)>2:archive(root,sys.argv[2])
