"""Build the compact replay and an auditable, event-level archive."""
from pathlib import Path
from collections import Counter
import itertools, hashlib, csv,sys,math,json,io,base64,zipfile
import numpy as np
w=Path(sys.argv[1]); out=Path(sys.argv[2])
preview='--preview' in sys.argv
src=Path('public/models/cortex/validation/culture')
catalog=json.loads((src/'volume/culture.json').read_text())
bank=json.loads((w/'narrow.json').read_text())
ids=[x['cell'] for x in bank['bank']]
assert hashlib.sha256((w/'narrow.plan').read_bytes()).hexdigest()==bank['sha256']
assert len(set(ids))==8
assert (w/'somas.bin').read_bytes()==base64.b64decode(catalog['xyz'])
def plans(name):
    return {x[0]:list(map(float,x[1:])) for r in (w/(name+'.plan')).read_text().splitlines() if (x:=r.split())}
baseline=plans('narrow');new=plans('repair')
def read(name,slug):
    path=w/name
    if preview and not (path/(slug+'.csv')).exists():return None
    links,inh,tx,full,any_event=map(int,(path/(slug+'.txt')).read_text().split())
    rows=[list(map(int,a))for a in list(csv.reader((path/(slug+'.csv')).open()))[1:]]
    assert len(rows)==len(set(r[0] for r in rows))
    assert all(r[7]==int(r[1]>0 and r[3]>r[2]>0)for r in rows)
    assert sum(r[7] for r in rows)==full
    assert sum(max(r[1],*r[3:6])>0 for r in rows)==any_event
    assert all(q==-1 or 51<=q<=1500 for r in rows for q in r[1:6])
    return dict(events=rows,tx=tx,links=links,inh=inh)
def target(mask):return [c for j,c in enumerate(ids)if mask>>j&1]
def score(rec,t):
    full={r[0] for r in rec['events'] if r[7]}
    anyev={r[0] for r in rec['events'] if max(r[1],*r[3:6])>0}
    miss=sorted(set(t)-full);extra=sorted(anyev-set(t))
    strict=(not (miss or extra) and all(a[0] in t and min(a[4],a[5])>0 and a[6]==1 for a in rec['events']))
    return dict(miss=miss,extra=extra,full=sorted(full),exact=not(miss or extra),strict=strict)
def packray(arr):return base64.b64encode(arr.tobytes()).decode()
def entropy(x):
    return -sum((k/len(x))*math.log2(k/len(x)) for k in Counter(x).values())
def summary(table):
    available={i:score(r,target(i))for i,r in enumerate(table) if r is not None}
    valid=[m for m in range(256) if all(i in available and available[i]['exact'] for i in range(256) if (i&m)==i)]
    size=max(m.bit_count() for m in valid)
    best=[m for m in valid if m.bit_count()==size]
    def group(cases):
        s=[available[i] for i in cases]
        return dict(n=len(s),exact=sum(x['exact'] for x in s),strict=sum(x['strict'] for x in s),
                    requests=sum(i.bit_count() for i in cases),misses=sum(len(x['miss']) for x in s),
                    extra=sum(len(x['extra']) for x in s),extraFull=sum(len(set(x['full'])&set(x['extra'])) for x in s))
    groups=[group([i for i in available if i.bit_count()==j])for j in range(9)]
    scores=dict(all=group(list(available)),held=group([i for i in available if i.bit_count()>1]),groups=groups,best=best,size=size)
    if len(available)==256:
        obs=[sum((1<<k)for k,c in enumerate(ids) if c in available[i]['full'])for i in range(256)]
        per=[]
        for k,c in enumerate(ids):
            hits=sum(c in available[i]['full'] for i in range(256)if i>>k&1)
            false=sum(c in available[i]['extra']for i in range(256)if not (i>>k&1))
            per.append(dict(hits=hits,false=false))
        joint=entropy(obs)
        total=sum(entropy([(i>>k)&1 for i in obs])for k in range(8))-joint
        toggle=[[sum(((obs[m]^obs[m|1<<i])>>j)&1 for m in range(256)if not (m>>i&1))for j in range(8)]for i in range(8)]
        scores.update(distinct=len(set(obs)),entropy=joint,dependence=total,per=per,toggle=toggle)
    return scores
table=[read('full','m'+str(i)) for i in range(256)]
reference=read('audit','reference')
prior=catalog['models']['narrow']['states']['sparse']
assert [r[:6]for r in reference['events']]==prior['events']
assert reference['tx']==prior['releases_delivered'] and reference['links']==prior['links']
tests={name:[read(name,('b'+str(c) if name=='nearest' else 'm'+str(1<<i)))for i,c in enumerate(ids)] for name in ['nearest','bare','thick','coarse','noloss']}
changed={int(k[1:]):dict(**read('adjusted',k),weights=vals) for k,vals in new.items() if baseline[k]!=vals}
pairs={i:changed.get(i,table[i]) for i in range(256) if i.bit_count()==2}
summary_data=summary(table)
summary_data['after']=sum(score(r,target(i))['exact'] for i,r in pairs.items())
summary_data['controls']={k:sum(score(r,[c])['exact'] for r,c in zip(rr,ids) if r)for k,rr in tests.items()}
coarse={i:read('paircoarse','m'+str(i))for i in pairs}
summary_data['coarsePairs']=sum(score(r,target(i))['exact'] for i,r in coarse.items() if r)
fit={}
subset={}
if not preview:
    subset_masks=[m for m in range(256)if not m&~summary_data['best'][0]]
    assert len(subset_masks)==32
    subset={label:{m:read(label,'m'+str(m))for m in subset_masks} for label in ['subcoarse','subthick','adapt']}
    for i,r in subset['adapt'].items():r['weights']=plans('adapt')['m'+str(i)]
    summary_data['subset']={key:sum(score(r,target(i))['exact'] for i,r in group.items()) for key,group in subset.items()}
    for h in [0,50]:
        name=f'fit{h}'
        mix=json.loads((w/(name+'.json')).read_text())['bank']
        for i,a in enumerate(mix):a.update(read(name,'m'+str(1<<i)))
        fit[name]=mix
        good=[a['cell']for a in mix if score(a,[a['cell']])['exact']]
        summary_data[name]=dict(candidates=len(mix),passed=len(good),matched=sorted(set(ids)&set(good)))
    broad=json.loads((w/'broad.json').read_text())['bank']
    wide=[read('wide','m'+str(1<<i))for i in range(len(broad))]
    for a,b in zip(broad,wide):a.update(b)
else:broad=[]
pts=np.fromfile(w/'narrow/points.bin','<f4').reshape(10000,123,3)
signals=set(ids)
for group in subset.values():
    for r in group.values():signals.update(a[0] for a in r['events'])
for r in table+list(changed.values())+list(itertools.chain(*tests.values())):
    if r:signals.update(a[0] for a in r['events'])
order=sorted(signals)
trace=packray(np.rint(pts[np.array(order)-1]*100).astype('<u2'))
payload=dict(bank=bank['bank'],ids=ids,traceIds=order,traces=trace,results=table,revised=changed,
             tests=tests,subset=subset,summary=summary_data,broad=broad,fit=fit,fingerprint=bank['sha256'])
print('candidate IDs',ids,'others',sorted(signals-set(ids)))
print(json.dumps(summary_data,indent=1))
print('wide',[(a['cell'],score(a,[a['cell']])['exact'])for a in broad])
out.mkdir(exist_ok=True,parents=True)
(out/'study.json').write_text(json.dumps(payload,separators=(',',':'),allow_nan=False)+'\n')
if preview:sys.exit(0)
def csvstr(rows):
    f=io.StringIO();writer=csv.DictWriter(f,fieldnames=list(rows[0]));writer.writeheader();writer.writerows(rows);return f.getvalue()
def joined(s):return ' '.join(map(str,s))
trials=[];events=[];drives=[]
def archive(name,code,t,r,vec):
    a=score(r,t)
    if name=='replication':
        a.update(exact=0,strict=0,extra=[])
    trials.append(dict(study=name,command=code,targets=joined(t),full=joined(a['full']),misses=joined(a['miss']),extra=joined(a['extra']),
        exact='' if name=='replication' else int(a['exact']),strict='' if name=='replication' else int(a['strict']),links=r['links'],inhibitory=r['inh'],transmissions=r['tx']))
    drives.append(dict(study=name,command=code,**{f'pad_{i+1}':v for i,v in enumerate(vec)}))
    for e in r['events']:
        events.append(dict(study=name,command=code,**dict(zip(('cell','soma','shaft','main_tip','side_a','side_b','soma_count','full'),e))))
for i,r in enumerate(table): archive('frozen',i,target(i),r,baseline['m'+str(i)])
for i,r in pairs.items(): archive('pair_search',i,target(i),r,new['m'+str(i)])
for i,r in coarse.items(): archive('pair_coarse',i,target(i),r,new['m'+str(i)])
for label,group in subset.items():
    for m,r in group.items():archive(label,m,target(m),r,r.get('weights',baseline['m'+str(m)]))
for label,bank2 in fit.items():
    for j,c in enumerate(bank2):archive(label,1<<j,[c['cell']],c,c['weights'])
for k,rr in tests.items():
    for i,r in enumerate(rr):
        vec=plans('narrow-nearest')['b'+str(ids[i])] if k=='nearest' else baseline['m'+str(1<<i)]
        archive(k,1<<i,[ids[i]],r,vec)
for i,a in enumerate(broad): archive('broad',1<<i,[a['cell']],a,a['weights'])
archive('replication',0,[],reference,[.5 if i%8==3 else 0 for i in range(32)])
diagnostics=[json.loads(f.read_text()) for f in sorted(w.glob('*/basis-*/*.json'))]
assert len(diagnostics)==160
with zipfile.ZipFile(w/'Addressability-Data.zip','w',compression=zipfile.ZIP_DEFLATED)as z:
    for name,rows in [('trials',trials),('events',events),('drives',drives),('fields',diagnostics)]:
        z.writestr(name+'.csv',csvstr(rows))
    z.writestr('summary.json',json.dumps(summary_data,indent=2))
    for name in ['screen0.csv','screen50.csv','fit0.json','fit50.json','screen20.csv','screenBroad.csv','broad.json','narrow.json','narrow.plan','choices.log']:z.write(w/name,name)
    z.writestr('README.txt',Path(__file__).with_name('DATA.txt').read_text())
    for key in ['narrow','broad']:
        stat=np.fromfile(w/key/'sparse/status.bin','u1')
        cells=[dict(cell=i+1,x_um=x,y_um=y,z_um=depth,status=stat[i])for i,(x,y,depth)in enumerate(pts[:,10])]
        z.writestr(key+'-cells.csv',csvstr(cells))
