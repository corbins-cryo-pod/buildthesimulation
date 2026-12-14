"""Summarize frozen 15 ms replays. Keep calibration screens and failed tests separate."""
from compare import *
from intrusion import overlap,anatomy
from experiment import score,read
import base64,zipfile,csv,io
public=Path('public/models/cortex/validation/culture/fields')
def load(path):return json.loads(path.read_text())
def encode(v):return base64.b64encode(v.tobytes()).decode()
def cohort(folder,key,alt=False):
    masks=overlap(folder,key)if key in ['virtual','fixed','plane','lattice']else{}
    data={}
    for mesh in ['fine']+([]if alt else ['coarse']):
        data[mesh]=[r['id']for r in passed(folder,mesh)]
    if not alt and key=='virtual' and folder.name==str(seeds[0]) and (folder/'refined/c1259.csv').exists():
        if len(list((folder/'refined').glob('*.csv')))==len(singles(folder)):
            data['refined']=[r['id']for r in passed(folder,'refined')]
    data['shared']=sorted(set(data['fine'])&set(data.get('coarse',[])))
    data['intersect']=[r['id']for r in singles(folder).values() if r['id'] in data['fine']and any(j in masks for j,a in r['w'])]
    data['excluded']=int(np.fromfile(folder/'status.bin',dtype='u1').sum())
    data['proposed']=len(singles(folder));data['crossed']=sorted(masks)
    data["anatomy"]=anatomy(folder,key,data["fine"])
    assert not set(data['fine'])&set(np.flatnonzero(np.fromfile(folder/'status.bin',dtype='u1'))+1)
    print(key,folder.name,'fit / exact / shared / intersect',data['proposed'],len(data['fine']),len(data['shared']),len(data['intersect']))
    return data
def focused(folder):
    pl=load(folder/'focus/plan.json')
    X=np.fromfile(folder/'points.bin',dtype='<f4').reshape(-1,123,3)
    groups={}
    for tag,p in pl.items():
        c=p['targets'][0];rows=read(folder/'focus'/(tag+'.csv'));z=score(rows,[c])
        groups.setdefault(c,[]).append([p['sigma'],p['offset'],p['mv'],int(z['ok']),int(bool(z['hits'])),len(z['extra']),len(z['hidden'])])
    assert len(groups)==32
    counts=np.array(list(groups.values()))
    def loss(c):
        tests=groups[c]
        # Choose an illustrative case with a lost hit after translation, then minimize
        # absolute deviation from median extra counts. No effect on aggregate scores.
        return (not tests[0][3],tests[1][4],abs(np.array(tests)[:,5]-np.median(counts[:,:,5],axis=0)).sum(),c)
    c=min(groups,key=loss)
    examples=[]
    for tag,p in pl.items():
        if p['targets']==[c]:
            rows=read(folder/'focus'/(tag+'.csv'))
            z=score(rows,[c]);focus=X[c-1,18].astype(float)
            xyz=np.array(p['center'])
            examples.append(dict(tag=tag,sigma=p['sigma'],offset=p['offset'],mv=p['mv'],center=xyz.round(3).tolist(),
               target=c,hit=bool(z['hits']),extra=z['extra'],hidden=z['hidden'],targetTimes=rows.get(c,[0]*130)[7:],
               first={j:min(t for t in rows[j][7:]if t>0)for j in z['extra']}))
    print('width',folder.name,counts[:,:,3:6].sum(axis=0).tolist(),'shown',c)
    return dict(groups=groups,examples=examples,axon=encode(np.rint(X[c-1].astype(float)*100).astype('<u2')))
def remote(folder,d):
    results=[]
    for tag,p in load(folder/d/'plan.json').items():
        rows=read(folder/d/(tag+'.csv'));m=np.zeros(10000,dtype=np.uint8)
        for c,v in rows.items():
            if any(v[7:]):m[c-1]=1+v[6]
        x=dict(tag=tag,kind=p['kind'],axis=p['axis'],level=p['level'],full=int((m==2).sum()),any=int((m>0).sum()))
        if d=='near':x['ids']=(np.flatnonzero(m)+1).tolist()
        if d=='remote'and p['level']>0 and p['axis']==(0 if p['kind']=='electric'else 2):
            x['mask']=encode(m[0::4]+4*m[1::4]+16*m[2::4]+64*m[3::4])
        results.append(x)
    return results
def complete(folder,d):
    path=folder/d/'plan.json'
    return path.exists() and len(list((folder/d).glob('*.csv')))==len(load(path))
def build(root,base,partial=False):
    result=dict(cultures=[],layouts={},human=[],benchmark=load(root/'benchmark.json'))
    for key in ['virtual','plane','lattice']:result['layouts'][key]=make_layout(key)[1]
    for s in seeds:
        main=base/str(s);f=root/'virtual'/str(s)
        c=dict(seed=s,designs={'shank':cohort(main,'shank')})
        for key in ['virtual','fixed','plane','lattice']:
            if s!=seeds[0]and key=='fixed':continue
            folder=root/key/str(s)
            if not partial or complete(folder,'coarse'):c['designs'][key]=cohort(folder,key)
        for k,v in c['designs'].items():
            if k=='fixed':continue
            extra=root/'menu'/k/str(s)/'extra.json'
            if not partial or extra.exists():
                v['added']=[int(i)for i in load(extra)]
                v['alternatives']=len(load(extra.parent/'alternatives/plan.json'))
                assert not set(v['fine'])&set(v['added'])
                assert len(v['fine'])+len(v['added'])<=v['proposed']
        if not partial or complete(f,'focus'):c['focus']=focused(f)
        if s==seeds[0]:
            for d in ['near','remote']:
                if not partial or complete(f,d):result[d]=remote(f,d)
            result['sensitivity']={}
            for key in ['shank','virtual']:
                folder=root/'faster'/key/str(s)
                if not partial or complete(folder,'fine'):result['sensitivity'][key]=cohort(folder,key,True)
            if not partial or complete(folder,'focus'):result['repeat']=focused(folder)
        result['cultures'].append(c)
    for file in sorted(root.glob('human-*.json')):
        item=load(file)
        for test in item['tests']:del test['sample']
        assert len(item['tests'])==10
        result['human'].append(item)
    if not partial:
        assert len(result['near'])==6 and len(result['remote'])==36 and len(result['human'])==3
        assert 'refined'in result['cultures'][0]['designs']['virtual']
    return result
def archive(root,base,dest):
    summary=io.StringIO()
    wr=csv.writer(summary);wr.writerow(['design','seed','run','command','target','target_full','exact','extra_cells','extra_no_soma','full_total','any_total','transmissions','weights_or_settings_json'])
    with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED,compresslevel=4)as z:
        for rule in ['benchmark.json','human-*.json','speeds.txt','near.txt']:
            for f in sorted(root.glob(rule)):z.write(f,f.name)
        for key in ['shank','virtual','fixed','plane','lattice','faster/shank','faster/virtual','menu/shank','menu/virtual','menu/plane','menu/lattice']:
            top=base if key=='shank'else root/key
            for pattern in ['layout.json','grid-*.json','grid-*/*.json']:
                for f in top.glob(pattern):z.write(f,key+'/'+str(f.relative_to(top)))
            for s in seeds:
                f=top/str(s)
                if not f.exists():continue
                destdir=f'{key}/{s}/'
                for filename in ['extra.json','status.bin','targets.txt','focus.txt','fit.json','library.txt']:
                    if (f/filename).exists():z.write(f/filename,destdir+filename)
                if key in ['shank','virtual']:z.write(f/'points.bin',destdir+'points.bin')
                for file in f.glob('shank-*/screen.csv'):z.write(file,destdir+str(file.relative_to(f)))
                for mode in ['fine','coarse','refined','focus','remote','near','full','alternatives']:
                    path=f/mode
                    if not (path/'plan.json').exists():continue
                    z.write(path/'plan.json',destdir+mode+'/plan.json')
                    for tag,p in load(path/'plan.json').items():
                        file=path/(tag+'.csv');rows=read(file)
                        tx=int(file.with_suffix('.txt').read_text().split()[2])
                        z.write(file,destdir+mode+'/'+file.name)
                        scorecard=score(rows,p['targets'])
                        fields=[p['targets'][0],len(scorecard['hits']),int(scorecard['ok']),len(scorecard['extra']),len(scorecard['hidden'])]if p['targets']else['']*5
                        wr.writerow([key,s,mode,tag,*fields,sum(v[6]for v in rows.values()),sum(bool(any(v[7:]))for v in rows.values()),tx,json.dumps(p,separators=(',',':'))])
        z.writestr('experimental-template.csv','culture,trial,command,targets,monitored,full,soma,axon\n')
        z.write('docs/cortex/PALACE_REACH.md','PALACE_REACH.md')
        z.writestr('commands.csv',summary.getvalue())
        z.write('docs/cortex/PALACE_FIELDS.md','README.md')
        z.write(public/'results.json','results.json')
if __name__=='__main__':
    root,base=map(Path,sys.argv[1:3]);partial='--partial'in sys.argv
    result=build(root,base,partial)
    (public/'results.json').write_text(json.dumps(result,separators=(',',':'))+'\n')
    if not partial and len(sys.argv)>3:archive(root,base,sys.argv[3])
