"""Replay frozen fits without changing any parameters. See PALACE_EXCITABILITY.md."""
import hashlib, csv
from fit import load,train,events,source,paramline,worker,close,out,np,json,Path
def read(name): return json.loads((out/name).read_text())
# Lock choice using training loss before accessing any test files.
models={'adapt':read('frozen.json'),'delay':read('delayed/frozen.json')}
chosen=min(models,key=lambda i:models[i]['loss'])
(out/'choice.txt').write_text(chosen)
print('Locked',chosen,[(m,row['loss']) for m,row in models.items()],flush=True)
hold=[58,54,14,12]
order=hold+[51,41,68,15]
data=[load(i) for i in order]
params={'original':[-75,1,1,1,1,1,1,1,1,0,100,0],**{m:row['p'] for m,row in models.items()}}
for z in params.values():
    if len(z)==11:z.append(0)
def run(P,h=.01,shift=8,trace=False):
    w=worker(h,shift,trace)
    L=[paramline(d,p) for p in P for d in data]
    w.stdin.write(str(len(L))+'\n'+'\n'.join(L)+'\n')
    w.stdin.flush()
    results=[]
    for s in range(len(L)):
        line=w.stdout.readline()
        assert line.strip() and 'INVALID' not in line
        if trace:
            v=np.fromstring(line,sep=' ')
            d=data[s%8]; step=round(d['sampleMs']/h)
            assert len(v)==(len(d['raw'])-1)*step+1 and np.isfinite(v).all()
            results.append(v[::step])
        else:
            a,b,pk,n,*times=map(float,line.split('|')[0].split())
            assert len(times)==n
            results.append(dict(early=int(a),events=times,peak=pk))
    close(w)
    return results
def pairs(obs,pred,w=5):
    i=j=n=0
    while i<len(obs) and j<len(pred):
        if abs(obs[i]-pred[j])<=w:
            i+=1;j+=1;n+=1
        elif obs[i]<pred[j]: i+=1
        else:j+=1
    return n
def metrics(v,d,ref):
    times=events(v,d)
    a=round(d['start']/d['sampleMs']);b=a+round((d['duration']+10)/d['sampleMs'])
    base=float(v[a-round(20/d['sampleMs']):a].mean())
    return dict(events=times,base=base,peak=float(max(v[a:b])),matches=pairs(ref,times))
dest=source/'culture/excitability'
dest.mkdir(exist_ok=True,parents=True)
view={'chosen':chosen,'params':params,'loss':{m:row['loss'] for m,row in models.items()},'sweeps':[]}
waves={'recording':[np.asarray(d['raw'])+d['offset'] for d in data],'native':[np.asarray(d['native']) for d in data]}
for m,p in params.items():
    waves[m]=run([p],shift=0 if m=='original' else 8,trace=True)
for i,d in enumerate(data):
    row={k:d[k] for k in ['sweep','amp','sampleMs','start','duration','tail','bias','offset','specimen','source','sourceSha256']}
    row['sha256']=hashlib.sha256((source/f"sweep-{d['sweep']}.json").read_bytes()).hexdigest()
    row['split']='test' if i<4 else 'fit'
    ref=events(waves['recording'][i],d)
    row['scores']={m:metrics(v[i],d,ref) for m,v in waves.items()}
    for m,v in waves.items():
        assert v[i].shape==waves['recording'][i].shape
        row['scores'][m]['rmse']=float(np.sqrt(np.mean((v[i]-waves['recording'][i])**2)))
    print(d['sweep'],{m:np.round(s['events'],2).tolist() for m,s in row['scores'].items()},flush=True)
    view['sweeps'].append(row)
    # Store reduced model waves in hundredths of a millivolt. Keep original archives unaltered.
    plot={m:np.rint(waves[m][i]*100).astype(int).tolist() for m in params}
    (dest/f"wave-{order[i]}.json").write_text(json.dumps(plot,separators=(',',':')))
    np.savetxt(out/f"trace-{order[i]}.csv",np.column_stack([np.arange(len(d['raw']))*d['sampleMs']-d['start']]+[v[i] for v in waves.values()]),delimiter=',',fmt='%.7f',header='ms,'+','.join(waves),comments='')
p=params[chosen]
q=p.copy();q[9]=0
r=p.copy();r[11]=0
ctrl={}
for key,params0,h in [('step10',p,.01),('step5',p,.005),('step2.5',p,.0025),('noAfter',q,.01),('noTransient',r,.01)]:
    ctrl[key]=run([params0],h)
    print(key,[(r['early'],len(r['events']),round(r['events'][0],3) if r['events'] else '-') for r in ctrl[key]],flush=True)
view['controls']=ctrl
for i,row in enumerate(view['sweeps']):
    assert np.allclose(row['scores'][chosen]['events'],ctrl['step10'][i]['events'],atol=.05)
    for m in ['recording','native','original','adapt','delay']:
        s=row['scores'][m]
        if s['events']:assert s['peak']>=-25
def csvwrite(path,rows):
    with open(path,'w') as f:
        w=csv.DictWriter(f,list(rows[0]));w.writeheader();w.writerows(rows)
csvwrite(out/'scores.csv',[dict(split=d['split'],sweep=d['sweep'],amp_pA=d['amp'],width_ms=d['duration'],bias_pA=d['bias'],model=m,count=len(s['events']),times_ms=' '.join(map(str,s['events'])),matched_5ms=s['matches'],base_mV=s['base'],peak_mV=s['peak'],rmse_mV=s['rmse']) for d in view['sweeps'] for m,s in d['scores'].items()])
view['candidates']=[]
ensemble=read(('delayed/' if chosen=='delay' else '')+'ensemble.json')
answers=run([z['p'] for z in ensemble])
for i,z in enumerate(ensemble):
    response=answers[i*8:i*8+8]
    view['candidates'].append({'trainLoss':z['score'],'counts':[len(q['events']) for q in response],'early':[q['early'] for q in response]})
print('Candidate results',np.array([p['counts'] for p in view['candidates']]).T)
(dest/'results.json').write_text(json.dumps(view,separators=(',',':'),allow_nan=False))
