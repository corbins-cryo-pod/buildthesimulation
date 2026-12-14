"""Validate paired whole-population records and assemble public study tables."""
from protocol import seeds,conditions
from pathlib import Path
import json,sys,csv,zipfile,io
import numpy as np
public=Path('public/models/cortex/validation/culture/sensitivity/results.json')
def read(p):
    a=np.loadtxt(p,delimiter=',',dtype=int,skiprows=1)
    assert len(a)==len(set(a[:,0])) and 1<=a[:,0].min() and a[:,0].max()<=10000
    t=np.zeros((10000,12),int);t[:,1]=-1;t[a[:,0]-1]=a
    v=t.T
    assert np.array_equal(v[9],(v[3]>0)&(v[4]>0)&(v[5]>v[4]))
    assert np.array_equal(v[10],(v[2]>0)&(v[2]<=100*v[1]))
    assert np.array_equal(v[11],(v[1]>=0)&(v[10]==0)&(v[9]>0))
    assert v[2].min()>=0 and v[2].max()<=2200
    return v
def rates(v,baseline):
    slot=v[1];i=slot==4;ex=(slot<0)&(v[2]>0);hit=v[11]>0;early=v[10]>0;full=v[9]>0
    assert np.array_equal(baseline[1],slot)
    assert [(slot==j).sum() for j in range(5)]==[1000]*5
    miss=i&~early&~hit;bh=baseline[11]>0
    return dict(hit=int(hit[i].sum()),early=int(early[i].sum()),other=int(miss.sum()),
        axon=int((miss&(v[3]<=0)&(v[4]>0)&(v[5]>v[4])).sum()),
        full=int(full[i].sum()),silent=int((v[2,i]==0).sum()),
        rescued=int((i&hit&~bh).sum()),lost=int((i&~hit&bh).sum()),
        total=int(hit.sum()),extra=int(ex.sum()),extraFull=int(full[ex].sum()),
        somaless=int((ex&(v[3]<=0)).sum()),earlyAll=int(early.sum()),
        fullAll=int(full[slot>=0].sum()),slots=[int(hit[slot==j].sum())for j in range(5)])
def alternate(p,v,baseline):
    tab=np.loadtxt(str(p)+'.alt',delimiter=',',dtype=int,skiprows=1).reshape(2,10000,6)
    out=[]
    for h,t in enumerate(tab):
        assert np.array_equal(t[:,0],np.arange(10000)+1) and np.all(t[:,1]==h)
        z=v.copy();z[2:6]=t[:,2:6].T
        z[9]=(z[3]>0)&(z[4]>0)&(z[5]>z[4]);z[10]=(z[2]>0)&(z[2]<=100*z[1])
        z[11]=(z[1]>=0)&(z[10]==0)&(z[9]>0)
        out.append(rates(z,baseline))
    return out
def same(p,q):
    assert p.read_bytes()==q.read_bytes(),(p,q)
    sameMeta=Path(str(p)+'.txt').read_text()==Path(str(q)+'.txt').read_text()
    assert sameMeta
def line(v,i):
    rec=v[:,i]
    return np.where(rec[11],0,np.where(rec[10],1,np.where((rec[3]<=0)&(rec[4]>0)&(rec[5]>rec[4]),2,3)))
def movie(folder,source,base):
    # One example chosen for the discrepancy between axon and soma.
    xyz=np.fromfile(source/'points.bin','f4').reshape(10000,123,3)
    vm={};pulses={}
    for tag in ['base','off','inh','exc','g50','mixed']:
        p=folder/(tag+'.csv')
        if not p.exists():continue
        x=np.loadtxt(str(p)+'.voltage',delimiter=',')
        assert x.shape==(801,124) and np.array_equal(x[:,0],np.arange(801))
        a=x[:,1:];v=read(p)
        assert v[1,1]==4
        for node,col,threshold in [(10,3,0),(44,4,-20),(86,5,0)]:
            ticks=np.flatnonzero(a[51:,node]>=threshold)+51
            assert (int(ticks[0]) if len(ticks) else -1)==(v[col,1] if v[col,1]<=800 else -1),(tag,node,ticks[:1],v[col,1])
        vm[tag]=dict(volt=np.rint(a[::5]*10).astype(int).tolist(),soma=np.rint(a[:,10]*10).astype(int).tolist(),
                     shaft=np.rint(a[:,44]*10).astype(int).tolist(),tip=np.rint(a[:,86]*10).astype(int).tolist(),
                     events=v[3:6,1].tolist(),peak=round(float(a[51:,10].max()),2))
    ids=np.flatnonzero(base[1]==4)
    for tag in ['base','off','g50','exc','inh','mixed']:
        p=folder.parent.parent/str(seeds[0])/(tag+'.csv')
        if not p.exists():continue
        a=read(p);pulses[tag]=np.column_stack([a[2,ids],a[3,ids],a[5,ids],line(a,ids)]).tolist()
    return dict(coords=np.round(xyz[1].astype(float),2).tolist(),vm=vm,pulses=pulses,
                positions=np.rint(xyz[ids,10]*10).astype(int).tolist(),ids=(ids+1).tolist())
def cutoffs(folder,k,v):
    x=np.loadtxt(str(folder/(k+'.csv.peaks')),skiprows=1,delimiter=',')
    ids=x[:,0].astype(int)-1
    assert len(ids)==len(set(ids))==1000 and (v[1,ids]==4).all()
    can=(v[10,ids]==0)&(v[4,ids]>0)&(v[5,ids]>v[4,ids])
    assert np.array_equal(can&(x[:,1]>=0),v[11,ids]==1)
    return [[int((can&(x[:,t]>=cut)).sum())for cut in (-20,-10,-5,0,5)]for t in (1,2)]
def export(work,access,timing,rot,partial):
    rows=[];fig=None
    for code,seed in zip('ABC',seeds):
        f=work/str(seed);previous=timing/str(seed);check=work/'check'/str(seed)
        if partial and not (f/'base.csv').exists():continue
        same(f/'base.csv',previous/'guard_5000_5_100.csv')
        if not partial or (f/'off.csv').exists():same(f/'off.csv',previous/'offguard_5000_5_100.csv')
        x=read(f/'base.csv');base=[x];cases={};seen=np.zeros(10000,int)
        for j in range(1,5):
            path=rot/str(seed)
            a=read(path/('on'+str(j)+'.csv'));b=read(path/('off'+str(j)+'.csv'))
            assert np.array_equal(np.where(x[1]<0,-1,(x[1]-j)%5),a[1])
            base.append(a);cases['base'+str(j)]=rates(a,a);cases['off'+str(j)]=rates(b,a)
        for a in base:seen+=a[1]==4
        assert np.array_equal(seen,x[1]>=0)
        if code=='A':fig=movie(check,access/str(seed)/'inward',x)
        for cfg in conditions:
            k=cfg['tag'];p=f/(k+'.csv')
            if partial and not p.exists():continue
            v=read(p);r=rates(v,base[cfg['rotation']])
            meta=list(map(int,Path(str(p)+'.txt').read_text().split()))
            assert [5000,r['total'],r['fullAll'],r['earlyAll'],r['extra'],r['somaless']]==meta[:6]
            steps=np.loadtxt(str(p)+'.arrivals',delimiter=',',dtype=int)
            tr=np.loadtxt(str(p)+'.trace',delimiter=',',skiprows=1)
            assert np.array_equal(tr[:,0],np.arange(0,2200,50)) and steps.shape==(2200,2)
            assert r['early']+r['hit']+r['other']==1000
            assert r['axon']<=r['other'] and r['extraFull']<=r['extra']
            if cfg['e']==0:assert not steps[:,0].sum()
            if cfg['i']==0:assert not steps[:,1].sum()
            r.update(transmissions=meta[6],eBefore=int(steps[:400,0].sum()),iBefore=int(steps[:400,1].sum()),
                     both=int(tr[8,7]),anyInput=int(tr[8,8]),prep=int(tr[0,9]),ge=round(float(tr[8,1]),4),gi=round(float(tr[8,2]),4),
                     soma=round(float(tr[8,3]),4))
            if k in ['base','off','exc','inh','mixed','g50','n50','m50','g200','dend','sync','async']:
                r.update(trace=tr[:19,1:5].round(3).tolist(),arrivals=steps[:900].reshape(90,10,2).sum(1).tolist())
            if k in ['base','off']or (code=='A'and k in ['exc','inh','g50','mixed']):
                q=check/p.name
                if not partial or q.exists():
                    same(q,p)
                    if k in ['base','off']:
                        alt=alternate(q,v,x);cases[k+'MaskScore']=alt[0];cases[k+'OpenScore']=alt[1]
            peaks=work/'peaks'/str(seed)
            if k in ['base','off']and (not partial or (peaks/p.name).exists()):
                same(peaks/p.name,p)
                r['thresholds']=cutoffs(peaks,k,v)
            cases[k]=r
        for k in ['async','sync']:
            if k in cases and k+'Sham' in cases:
                a=read(f/(k+'.csv'));b=read(f/(k+'Sham.csv'))
                assert cases[k]['prep']==cases[k+'Sham']['prep']
                m=(a[1]==4)&(a[11]==1)
                cases[k].update(shamAlso=int((m&(b[11]==1)).sum()),shamQuiet=int((m&(b[2]==0)).sum()))
        if not partial:assert len(cases)==len(conditions)+12
        rows.append(dict(code=code,seed=seed,cases=cases))
    if not partial:assert len(fig['vm'])==6 and len(rows)==3
    return dict(rows=rows,example=fig)
def paired_ids(work,rot):
    records=[]
    for code,seed in zip('ABC',seeds):
        f=work/str(seed)
        for order in range(5):
            x=read(rot/str(seed)/('on'+str(order)+'.csv')if order else f/'base.csv')
            y=read(rot/str(seed)/('off'+str(order)+'.csv')if order else f/'off.csv')
            a=read(f/('half'+str(order)+'.csv'if order else 'g50.csv'))
            b=read(f/('mixed'+(str(order)if order else '')+'.csv'))
            assert all(np.array_equal(z[1],x[1])for z in [a,b,y])
            for i in np.flatnonzero(x[1]==4):
                records.append(dict(culture=code,id=int(i)+1,rotation=order,reference=int(x[11,i]),
                    off=int(y[11,i]),half=int(a[11,i]),mixed=int(b[11,i])))
    assert len({(z['culture'],z['id']) for z in records})==len(records)==15000
    return records
def writecsv(rows):
    s=io.StringIO();keys=list(dict.fromkeys(k for r in rows for k in r))
    a=csv.DictWriter(s,fieldnames=keys);a.writeheader();a.writerows(rows)
    return s.getvalue()
def package(work,access,timing,rot,data,out):
    with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=4)as z:
        z.write('docs/cortex/PALACE_SENSITIVITY.md','README.md')
        z.write(public,'results.json')
        z.writestr('conditions.csv',writecsv(conditions))
        rows=[]
        for c in data['rows']:
            seed=str(c['seed'])
            for k,r in c['cases'].items():
                rows.append(dict(culture=c['code'],seed=seed,tag=k,**{t:v for t,v in r.items()if not isinstance(v,list)},**{'slot'+str(j+1):v for j,v in enumerate(r['slots'])}))
            for p in sorted((work/seed).iterdir()):
                if p.is_file() and p.suffix in ['.csv','.trace','.arrivals','.txt']:z.write(p,'runs/'+seed+'/'+p.name)
            for p in sorted((work/'check'/seed).iterdir()):
                if p.suffix in ['.voltage','.alt']:z.write(p,'audit/'+seed+'/'+p.name)
            for key in ['base','off']:
                z.write(work/'peaks'/seed/(key+'.csv.peaks'),'audit/'+seed+'/'+key+'.csv.peaks')
            for t in ('points.bin','pose.bin','status.bin'):z.write(access/seed/'inward'/t,'access/'+seed+'/inward/'+t)
            z.write(work/seed/'command.txt','timing/'+seed+'/extended.txt')
            for tag in ['guard_5000_5_100.csv','offguard_5000_5_100.csv']:
                for suffix in ['','.txt']:z.write(timing/seed/(tag+suffix),'timing/'+seed+'/'+tag+suffix)
            for j in range(1,5):
                for name in ['on','off']:
                    x=name+str(j)+'.csv';z.write(rot/seed/x,'rotation/'+seed+'/'+x)
        z.writestr('outcomes.csv',writecsv(rows))
        z.writestr('paired-targets.csv',writecsv(paired_ids(work,rot)))
        z.write(work/'protocol.json','protocol.json')
        z.write(work/'conditions.txt','conditions.txt')
        z.write(work/'followup.txt','followup.txt')
if __name__=='__main__':
    args=sys.argv[1:];paths=list(map(Path,args[:4]));partial='--partial'in args
    data=export(*paths,partial)
    dest=paths[0]/'draft.json'if partial else public
    dest.parent.mkdir(parents=True,exist_ok=True)
    dest.write_text(json.dumps(data,separators=(',',':'),allow_nan=False)+'\n')
    for c in data['rows']:print(c['code'],len(c['cases']))
    if not partial and len(args)>4:package(*paths,data,args[4])
