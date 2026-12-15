"""Paired comparisons with the preceding 22 ms timing and 15 ms ribbon replays."""
from design import baseline, seeds
import sys,json,csv,io,zipfile
import numpy as np
from pathlib import Path
from collections import Counter
public=Path('public/models/cortex/validation/culture/order/results.json')
def load(p):
    fields='id,slot,first,body,shaft,tip,branch,distal,soma_count,full,early,clean'
    assert p.open().readline().strip()==fields
    # one row per original neuron, with defaults for omitted silent non-targets
    x=np.loadtxt(p,skiprows=1,delimiter=',',dtype=int,ndmin=2)
    assert len(set(x[:,0]))==len(x) and x[:,0].min()>0 and x[:,0].max()<=10000
    rows=np.zeros((10000,12),int);rows[:,1]=-1
    rows[x[:,0]-1]=x
    a=rows.T
    assert np.array_equal(a[9],(a[3]>0)&(a[4]>0)&(a[5]>a[4]))
    assert np.array_equal(a[11],(a[1]>=0)&(a[9]==1)&(a[10]==0))
    counts=[int((a[1]>=0).sum()),int(a[11].sum()),int(a[9,a[1]>=0].sum()),int(a[10].sum()),
            int(((a[1]<0)&(a[2]>0)).sum()),int(((a[1]<0)&(a[2]>0)&(a[3]<=0)).sum())]
    meta=list(map(int,Path(str(p)+'.txt').read_text().split()))
    assert counts==meta[:6],p
    return a
def check(a,ids,slot,gap):
    assert (a[1]>=0).sum()==len(ids) and np.array_equal(a[1,ids],slot)
    assert np.array_equal(a[10],(a[2]>0)&(a[2]<=a[1]*gap))
    assert np.all((a[2]==0)|((a[2]>=51)&(a[2]<=2200)))
def record(a,ids,gap):
    z=a[:,ids];ex=a[:,(a[1]<0)&(a[2]>0)]
    pre=z[10]>0;hit=z[11]>0;miss=~(hit|pre)
    assert np.all((z[2][hit]>z[1][hit]*gap))
    return dict(n=len(ids),hits=int(hit.sum()),early=int(pre.sum()),otherMiss=int(miss.sum()),
        full=int(z[9].sum()),earlyFull=int(z[9][pre].sum()),silent=int((z[2]==0).sum()),
        prompt=int(((np.maximum(z[3],z[5])-gap*z[1]<=350)&hit).sum()),extra=ex.shape[1],
        extraFull=int(ex[9].sum()),hidden=int((ex[3]<=0).sum()))
def stage(a,ids):
    z=a[:,ids];hit=z[11]>0;pre=z[10]>0
    return dict(hits=int(hit.sum()),early=int(pre.sum()),full=int(z[9].sum()),
        silent=int((z[2]==0).sum()),otherMiss=int((~hit&~pre).sum()),
        axonOnly=int((~pre&(z[3]<=0)&(z[4]>0)&(z[5]>z[4])).sum()))
def check_fab(old,a,ids):
    prev=np.loadtxt(old,dtype=int,delimiter=',',skiprows=1,ndmin=2)
    # Compare eligible steps before the old 15 ms stop. Include shaft-only rows.
    refs={int(v[0])-1:v for v in prev}
    for i in range(10000):
        active=(0<a[2,i]<=1500 or 0<a[4,i]<=1500)
        assert active==(i in refs),(old,i)
        if not active:continue
        v=refs[i];f=v[8:];cut=lambda x: x if 0<x<=1500 else -1
        assert [cut(a[j,i])for j in [3,4,5]]==list(v[1:4]),(old,i)
        for j,l in [(2,0),(6,87),(7,25)]:
            assert min((r for r in f[l:]if r>0),default=0)==max(0,cut(a[j,i])),(old,i,j)
def compare(a,b,i,n):
    assert np.array_equal(a[1],b[1])
    target=a[1]>=0;target[i]=False;extra=a[1]<0
    event=a[2]>0;event2=b[2]>0
    cnt=lambda m:int(np.sum(m))
    cut=lambda row:int(row[i])
    return dict(load=n,id=i+1,slot=cut(a[1])+1,onHit=cut(a[11]),offHit=cut(b[11]),
      onAny=int(event[i]),offAny=int(event2[i]),onFull=cut(a[9]),offFull=cut(b[9]),
      beforeFirst=cut(a[2]),afterFirst=cut(b[2]),
      lost=cnt(target&(a[11]>b[11])),gained=cnt(target&(a[11]<b[11])),
      extraLost=cnt(extra&event&~event2),extraGained=cnt(extra&event2&~event),
      fullLost=cnt(extra&(a[9]>b[9])),fullGained=cnt(extra&(a[9]<b[9])),
      otherFullFlips=cnt(target&(a[9]!=b[9])),otherAnyFlips=cnt(target&(event!=event2)))
def paired(records,ids):
    # Columns are ordinal position, independent of a cell's original group.
    vals={k:np.zeros((len(ids),5),dtype=int)for k in [11,10,9]}
    pos=np.zeros_like(vals[11]);idx=np.arange(len(ids))
    for a in records:
        slot=a[1,ids];pos[idx,slot]+=1
        for k,v in vals.items():v[idx,slot]=a[k,ids]
    assert np.all(pos==1)
    hit=vals[11].astype(bool);pre=vals[10].astype(bool);full=vals[9].astype(bool)
    lost=hit[:,0]&~hit[:,4]
    return dict(always=int(hit.all(1).sum()),lost=int(lost.sum()),gained=int((~hit[:,0]&hit[:,4]).sum()),
        firstFourOnly=int((hit[:,:4].all(1)&~hit[:,4]).sum()),
        earlyAmongLoss=int((lost&pre[:,4]).sum()),incompleteAmongLoss=int((lost&~pre[:,4]).sum()),
        fullLost=int((full[:,0]&~full[:,4]).sum()),fullGained=int((~full[:,0]&full[:,4]).sum()))
def study(timing,fab,work,seed,part):
    f=work/str(seed);old=timing/str(seed)
    assert (f/'rotate.txt').exists()
    plans={}
    for path in ['rotate','single','spacing','disconnect']:
        for line in (f/(path+'.txt')).read_text().splitlines():
            v=line.split();plans[v[0]]=v
    dense=baseline(old,5000);sparse=baseline(old,1000);ids,g,weight=dense
    old_dense=load(old/'guard_5000_5_100.csv')
    old_sparse=load(old/'guard_1000_4_100.csv')
    check(old_sparse,sparse[0],sparse[1],100)
    skip=lambda path:part and not path.exists()
    results={};single=[];disabled=[];ribbons=[];pairs={};samples=[]
    for mode in ('on','off','gap'):
        matrix=[]
        for number in ([50,150] if mode=='gap' else range(5)):
            tag=mode+str(number)
            path=f/(tag+'.csv')
            if number==0:path=old/(('' if mode=='on'else'off')+'guard_5000_5_100.csv')
            if skip(path):continue
            a=load(path);rot=number if mode!='gap'else 0
            if number:
                v=plans[tag];assert int(v[3])==int(mode!='off')
                assert np.array_equal(np.array(v[4::3],int)-1,ids)
                assert np.array_equal(np.array(v[5::3],int),(g-rot)%5)
                assert np.array_equal(np.array(v[6::3],float),weight)
                assert int(v[2])==(number if mode=='gap'else 100)
            if mode=='off':assert int(Path(str(path)+'.txt').read_text().split()[-1])==0
            gap=number if mode=='gap'else 100
            check(a,ids,(g-rot)%5,gap)
            info=record(a,ids,gap)
            info.update(gap=gap,rot=rot,syn=mode!='off',
                slots=[stage(a,ids[a[1,ids]==j])for j in range(5)])
            # First event of each unrequested neuron in 0.1 ms bins from onset.
            times=a[2,(a[1]<0)&(a[2]>0)]
            info['hist']=np.bincount((times-1)//10,minlength=220).tolist()
            results[tag]=info;matrix.append(a)
        if len(matrix)==5:pairs[mode]=paired(matrix,ids)
    for tag,slot,step in [('last350',[0,2,4,6,7],50),('last500',[0,1,2,3,5],100)]:
        path=f/(tag+'.csv')
        if skip(path):continue
        v=plans[tag];a=load(path)
        assert np.array_equal(np.array(v[6::3],float),weight)
        assert np.array_equal(np.array(v[4::3],int)-1,ids)
        assert np.array_equal(np.array(v[5::3],int),np.array(slot)[g]) and int(v[2])==step
        check(a,ids,np.array(slot)[g],step)
        # The model must follow exactly the same trajectory through 3.50 ms.
        for k in [2,3,4,5,6,7]:
            assert np.array_equal(np.where(a[k]<=350,a[k],-1).clip(0),np.where(old_dense[k]<=350,old_dense[k],-1).clip(0))
        info=record(a,ids,step)
        info.update(gap=step,rot=0,syn=True,onsets=[j*step for j in slot],slots=[stage(a,ids[g==j])for j in range(5)])
        results[tag]=info
    for n,ref,(ii,ss,aa) in [(1000,old_sparse,sparse),(5000,old_dense,dense)]:
        offref=load(old/('offguard_1000_4_100.csv' if n==1000 else 'offguard_5000_5_100.csv'))
        check(offref,ii,ss,100)
        for j in range(5):
            tag=f'mute{n}_{j}';path=f/(tag+'.csv')
            v=plans[tag];idx,=np.flatnonzero(np.array(v[6::3],float)!=aa)
            assert np.array_equal(ii,np.array(v[4::3],int)-1) and np.array_equal(ss,np.array(v[5::3],int))
            assert v[1:4]==[str(int(ss.max()+1)),'100','1'] and float(v[6+idx*3])==0 and aa[idx]>0
            assert idx<1000 and idx%5==j
            if n==1000:samples.append(int(ii[idx]))
            else:assert int(ii[idx])==samples[j]
            if skip(path):continue
            b=load(path);check(b,ii,ss,100)
            single.append(compare(ref,b,int(ii[idx]),n))
            silent=f/('off'+tag+'.csv')
            if skip(silent):continue
            assert plans['off'+tag]==['off'+tag,*v[1:3],'0',*v[4:]]
            assert int(Path(str(silent)+'.txt').read_text().split()[-1])==0
            d=load(silent);check(d,ii,ss,100)
            disabled.append(compare(offref,d,int(ii[idx]),n))
    for tag,v in json.loads((f/'ribbon.json').read_text()).items():
        path=f/(tag+'.csv')
        if skip(path):continue
        a=load(path);ii=np.array(v['ids'])-1;check(a,ii,v['slot'],100)
        folder=fab/'film'/str(seed)/('challenge-'+str(v['budget']))
        baseline_plan=json.loads((folder/'plan.json').read_text())['w'+str(v['n'])]
        assert v['ids']==baseline_plan['targets'] and [[p,b]for p,s,b in v['w']]==baseline_plan['w']
        assert len({p for p,s,b in v['w']})==len(v['w'])
        if v['method']=='all':check_fab(folder/('w'+str(v['n'])+'.csv'),a,ii)
        assert not np.any(a[2,np.fromfile(fab/'film'/str(seed)/'status.bin','u1')>0])
        ribbons.append(dict(budget=v['budget'],method=v['method'],**record(a,ii,100),
            targetIDs=v['ids'],pads=v['pads'],slot=v['slot'],hitsByID=a[11,ii].tolist(),extraIDs=(np.flatnonzero((a[1]<0)&(a[2]>0))+1).tolist()))
    if not part:assert len(results)==14 and len(pairs)==2 and len(single)==len(disabled)==10 and len(ribbons)==21
    return dict(seed=seed,cases=results,pairs=pairs,single=single,disabled=disabled,ribbons=ribbons)
def csvtext(rows):
    a=io.StringIO();w=csv.DictWriter(a,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
    return a.getvalue()
def package(data,timing,fab,work,out):
    runs=[];slots=[];ribbon=[];paired=[];single=[]
    with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=5)as z:
        for code,d in zip('ABC',data):
            for name,t in d['cases'].items():
                runs.append(dict(culture=code,case=name,**{k:v for k,v in t.items()if k not in ['slots','hist','onsets']}))
                for j,info in enumerate(t['slots']):
                    slots.append(dict(culture=code,case=name,position=j+1,group=1+(j+t['rot'])%5,onset_ms=(t['onsets'][j]if 'onsets'in t else j*t['gap'])/100,**info))
            for setting in ['single','disabled']:
                for s in d[setting]:single.append(dict(culture=code,synapses=int(setting=='single'),**s))
            for k,p in d['pairs'].items():paired.append(dict(culture=code,mode=k,**p))
            for s in d['ribbons']:ribbon.append(dict(culture=code,**{k:v for k,v in s.items()if type(v)!=list}))
            seed=str(d['seed']);f=work/seed
            for p in sorted(f.iterdir()):
                if p.suffix in ['.csv','.txt','.json']:z.write(p,seed+'/'+p.name)
            old=timing/seed
            for name in ['guard_5000_5_100','offguard_5000_5_100','guard_1000_4_100','offguard_1000_4_100']:
                for ext in ['.csv','.csv.txt']:z.write(old/(name+ext),seed+'/base/'+name+ext)
            for name in ['guard.txt','extended.txt','controls.txt']:z.write(old/name,seed+'/base/'+name)
            for b,n in [(64,16),(128,16),(128,32)]:
                name=f'challenge-{b}/w{n}.csv';z.write(fab/'film'/seed/name,seed+'/base/'+name)
        for name,rows in [('commands',runs),('positions',slots),('source-omissions',single),('paired-neurons',paired),('ribbons',ribbon)]:
            z.writestr(name+'.csv',csvtext(rows))
        z.write('docs/cortex/PALACE_ORDER.md','README.md');z.write(public,'results.json')
if __name__=='__main__':
    args=sys.argv[1:];part='--preview'in args
    paths=[Path(p)for p in args[:3]]
    data=[study(*paths,seed,part)for seed in seeds]
    p=paths[-1]/'preview.json'if part else public
    p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(data,separators=(',',':'))+'\n')
    for d in data:
        print(d['seed'],len(d['cases']),len(d['single']),len(d['ribbons']))
        for tag,v in d['cases'].items():
            print(tag,*[x['hits']for x in v['slots']],v['extra'],v['extraFull'])
        print(d['pairs'])
    if not part and len(args)>3:package(data,*paths,Path(args[3]))
