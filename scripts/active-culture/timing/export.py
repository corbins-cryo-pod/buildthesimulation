"""Audit the recorded commands, preserve per-cell event times, and build replays."""
from plans import *
import csv,io,base64,zipfile,json

dest=Path('public/models/cortex/validation/culture/timing')
def encode(a):return base64.b64encode(np.asarray(a,'<u2').tobytes()).decode()
def raw(path):return list(csv.DictReader(path.open()))
def schedules(folder,names=('fixed','joint','check','guard','extended','controls')):
    for name in names:
        p=folder/(name+'.txt')
        if not p.exists():continue
        for line in p.read_text().splitlines():
            tag,slots,gap,on,*plan=line.split()
            parts=np.array(plan,float).reshape(-1,3)
            yield tag,int(slots),int(gap),int(on),parts[:,0].astype(int)-1,parts[:,1].astype(int),parts[:,2]
def verify_prior(root,tag,seed,rows):
    # Reconstruct the earlier 15 ms score from this uninterrupted 22 ms replay.
    n=int(tag.split('_')[1])
    folder='close' if n==1000 and tag.startswith('fixed')else 'inward'
    p=root/str(seed)/folder/'events'/(('off'if tag.startswith('off')else'group')+str(n)+'.csv')
    ref={int(r['id']):r for r in raw(p)}
    now={int(r['id']):r for r in rows if int(r['slot'])>=0 or int(r['first'])<=1500}
    assert set(now)==set(ref),(seed,tag,len(now),len(ref))
    for i,v in ref.items():
        w=now[i]
        for before,after in [('soma','body'),('shaft','shaft'),('tip','tip'),('first','first'),('branch','branch'),('axon','distal')]:
            num=int(w[after]);num=num if num<=1500 else (0 if after in ['first','branch','distal']else -1)
            assert int(v[before])==num,(seed,tag,i,before,v[before],num)
def readcase(root,folder,seed,order,base,tag,k,gap,on,ids,slot,a):
    n=len(ids)
    if not n:
        assert not raw(folder/(tag+'.csv'))
        return None
    offset=5000 if 'check'in tag else 0
    assert np.array_equal(order[offset:offset+n],ids)
    assert np.array_equal(slot,np.arange(n)%k) and len(set(ids))==n
    assert np.all((a>=0)&(a<=.8+1e-10))
    total=np.bincount(slot,weights=a)
    assert np.all(total<=np.bincount(slot,weights=base[ids])+1e-7)
    if tag.startswith(('fixed','off_','checkfixed')):assert np.array_equal(a,base[ids])
    path=folder/(tag+'.csv')
    rows=raw(path)
    if k==1 and tag.startswith(('fixed_','off_')):verify_prior(root,tag,seed,rows)
    desired=dict(zip(ids,slot));rank=np.empty(10000,int);rank[order]=np.arange(10000)
    seen=set()
    ticks=np.zeros(n,np.uint16);others=[];latency=[];endtimes=[]
    hits=early=full=hidden=extraFull=anyTarget=earlyFull=distal=pulseExtra=late=wrongSoma=0
    per=np.zeros(k,int);cidx=np.zeros(10000,int);cidx[ids]=np.arange(n)
    for row in rows:
        r={z:int(w) for z,w in row.items()}
        i=r['id']-1;assert i not in seen and 0<=i<10000
        seen.add(i);t=r['first'];assert t==0 or 51<=t<=2200
        assert r['slot']==desired.get(i,-1)
        assert r['full']==(r['body']>0 and r['tip']>r['shaft']>0)
        if i in desired:
            start=int(desired[i])*gap
            pre=t>0 and t<=start;hit=r['full']and not pre
            assert pre==r['early']and hit==r['clean']
            full+=r['full'];early+=pre;earlyFull+=pre*r['full'];anyTarget+=t>0
            j=cidx[i]
            if hit:
                stop=max(r['body'],r['tip']);ticks[j]=stop
                per[desired[i]]+=1;hits+=1;latency.append(stop-start);endtimes.append(stop)
                if stop>1500:late+=1
            elif pre:ticks[j]=4096+t
            else:ticks[j]=8192+t
        else:
            assert t>0
            silent=r['body']<0
            extraFull+=r['full'];hidden+=silent;distal+=silent and r['distal']>0
            during=any(j*gap<t<=j*gap+50 for j in range(1,k))
            pulseExtra+=during
            wrongSoma+=r['body']>0
            others.extend((rank[i],t+4096*int(silent)+8192*r['full']+16384*int(during)))
    assert set(desired)<=seen and np.all(ticks>0)
    meta=list(map(int,Path(str(path)+'.txt').read_text().split()))
    assert meta[:6]==[n,hits,full,early,len(others)//2,hidden]
    if not on:assert not meta[-1]
    assert hits+earlyFull==full and hidden+wrongSoma==len(others)//2
    quant=lambda samples,q:round(float(np.quantile(samples,q))/100,4)if samples else None
    return dict(key=tag,n=n,k=k,gap=gap,on=on,offset=offset,hit=hits,full=full,early=early,earlyFull=earlyFull,extra=len(others)//2,hidden=hidden,extraFull=extraFull,distal=distal,pulseExtra=pulseExtra,
       delayed=late,prompt=sum(t<=350 for t in latency),medianAfter=quant(latency,.5),p95=quant(endtimes,.95),last=quant(endtimes,1),tx=meta[-1],amps=round(a.sum(),6),peak=round(total.max(),6),per=per.tolist(),
       targets=encode(ticks),others=encode(others),current=encode(np.rint(a*10000)))
def omissions(folder,cases,partial):
    # Each target has a unique counterfactual recording in the run that
    # withholds that target's entire group. Never concatenate network states.
    plans={s[0]:s for s in schedules(folder,['guard','extended'])}
    trials={c['key']:c for c in cases}
    for name,k,gap,on,ids,slot,amp in schedules(folder,['omit']):
        f=folder/(name+'.csv')
        if partial and not f.exists():continue
        tag='guard_'+name.split('_',1)[1]
        j=int(name.split('_')[0][4:])
        src=trials[tag];plan=plans[tag]
        assert np.array_equal(ids,plan[4]) and np.array_equal(slot,plan[5])
        assert np.array_equal(amp,np.where(slot==j,0.,plan[6])) and (k,gap,on)==plan[1:4]
        def index(file):
            return {int(r['id'])-1:{key:int(v) for key,v in r.items()}for r in raw(file)if int(r['slot'])>=0}
        a=index(folder/(tag+'.csv'));b=index(f)
        assert set(a)==set(b)==set(ids)
        subset=ids[slot==j];others=ids[slot!=j]
        pair=dict(group=j,n=len(subset),hit=sum(a[i]['clean']for i in subset),
             any=sum(b[i]['first']>0 for i in subset),full=sum(b[i]['full']for i in subset),
             qualified=sum(b[i]['clean']for i in subset),
             both=sum(a[i]['clean']*b[i]['clean']for i in subset),
             silent=sum(a[i]['clean']*(b[i]['first']==0) for i in subset),
             losses=sum(a[i]['clean']*(1-b[i]['clean']) for i in others),
             gains=sum(b[i]['clean']*(1-a[i]['clean']) for i in others),
             first=encode([b[i]['first'] for i in subset]),
             complete=encode([max(b[i]['body'],b[i]['tip']) if b[i]['full'] else 0 for i in subset]))
        assert pair['hit']==src['per'][j]
        src.setdefault('omit',[]).append(pair)
    if not partial:assert sum(len(m.get('omit',[]))for m in cases)==9
def mute_summary(data):
    out=io.StringIO();w=csv.writer(out)
    names=['group','n','hit','any','full','qualified','both','silent','losses','gains']
    w.writerow(['culture','seed','key',*names])
    for k,d in zip('ABC',data):
        for m in d['trials']:
            for row in m.get('omit',[]):w.writerow([k,d['seed'],m['key'],*[row[name]for name in names]])
    return out.getvalue()
def build(root,work,seed,partial):
    folder=work/str(seed)
    f=root/str(seed)/'inward'
    order,base=fixed(f)
    xyz=np.fromfile(f/'points.bin','<f4').reshape(-1,123,3)[:,10]
    trials=[]
    totalByKey={}
    for vals in schedules(folder):
        if partial and not (folder/(vals[0]+'.csv')).exists():continue
        m=readcase(root,folder,seed,order,base,*vals)
        if m:
            trials.append(m)
            totalByKey[m['key']]=np.bincount(vals[5],weights=vals[6])
    for name,totals in totalByKey.items():
        if name.startswith(('scale','equal','checkscale')):
            reference=name.replace('scale','joint').replace('equal','guard')
            assert np.allclose(totalByKey[reference],totals,rtol=0,atol=1e-8)
    assert len(set(v['key']for v in trials))==len(trials)
    if not partial:assert len(trials)==41,(seed,len(trials))
    omissions(folder,trials,partial)
    return dict(seed=seed,order=encode(order+1),coords=encode(np.rint(xyz[order]*100)),trials=trials)
def table(D):
    for i,m in enumerate(D[0]['trials']):
        v=[s['trials'][i]for s in D]
        assert all(q['key']==m['key'] for q in v)
        print(m['key'],*[sum(q[key]for q in v)for key in ['hit','full','early','extra','hidden','extraFull','pulseExtra']],round(sum(q['amps'] for q in v),3),round(np.mean([q['p95']for q in v]),2))
def summary(data):
    out=io.StringIO();w=csv.writer(out);names=[n for n in data[0]['trials'][0]if n not in ['omit','targets','others','current','per']]
    w.writerow(['culture','seed',*names,'hits_per_slot'])
    for k,d in zip('ABC',data):
        for m in d['trials']:w.writerow([k,d['seed'],*[m[key]for key in names],'|'.join(map(str,m['per']))])
    return out.getvalue()
def archive(root,work,data,output):
    with zipfile.ZipFile(output,'w',zipfile.ZIP_DEFLATED,compresslevel=5)as z:
        z.writestr('summary.csv',summary(data))
        z.writestr('omissions.csv',mute_summary(data))
        for k,seed in zip('ABC',seeds):
            f=work/str(seed);p=root/str(seed)/'inward'
            for file in sorted(f.iterdir()):
                if file.is_file()and file.name not in ['proposals.txt','long-proposals.txt','long-adjusted.txt']:z.write(file,str(seed)+'/'+file.name)
            for name in ['points.bin','pose.bin','order.txt','status.bin','local-0.txt']:
                z.write(p/name,'inputs/'+str(seed)+'/inward/'+name)
            for name in ['close/events/group1000.csv','inward/events/off1000.csv','inward/events/group5000.csv','inward/events/off5000.csv']:
                z.write(p.parent/name,'inputs/'+str(seed)+'/'+name)
            z.write(dest/(k+'.json'),k+'.json')
        z.write('docs/cortex/PALACE_TIMING.md','README.md')
def export(root,work,preview):
    dest.mkdir(exist_ok=True,parents=True)
    D=[]
    for label,seed in zip('ABC',seeds[:1]if preview else seeds):
        d=build(root,work,seed,preview);D.append(d)
        ((work if preview else dest)/(label+'.json')).write_text(json.dumps(d,separators=(',',':'))+'\n')
    table(D)
    return D
if __name__=='__main__':
    root,work=map(Path,sys.argv[1:3])
    data=export(root,work,'--preview'in sys.argv)
    if len(sys.argv)>3 and '--preview'not in sys.argv:archive(root,work,data,sys.argv[3])
