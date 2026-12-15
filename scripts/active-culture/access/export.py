"""Build compact event replays plus reviewable trial tables from the frozen outputs."""
from arrange import *
import io, csv,base64,zipfile
public=Path('public/models/cortex/validation/culture/access')
sizes=(10,100,1000,5000,9000,10000)
def encode(array):return base64.b64encode(np.asarray(array,dtype='<u2').tobytes()).decode()
def counters(f,tag):
    raw=(f/'events'/(tag+'.txt')).read_text().split()
    return list(map(int,raw[:6]))
def total(rows):return list(map(int,np.sum([r+[int(r[0]==r[2]and r[3]==0)]for r in rows],axis=0)))
def clip(f,tag,order,n):
    ask,drive,hits,extras,hidden,tx=counters(f,tag)
    assert ask==n
    time=np.zeros(10000,np.uint16);body=anyevent=fire=0;seen=set();cells=set(order[:n])
    for v in csv.DictReader((f/'events'/(tag+'.csv')).open()):
        i=int(v['id']);assert i not in seen
        seen.add(i);requested=i in cells;assert requested==bool(int(v['requested']))
        soma=int(v['soma']);t=int(v['first'])
        if requested:
            body+=soma>0;anyevent+=t>0;fire+=int(v['level'])>0
            if int(v['full']):
                assert 0<int(v['shaft'])<int(v['tip']) and soma>0
                time[i-1]=max(soma,int(v['tip']))
        else:
            assert t>0;time[i-1]=t+(32768 if soma<0 else 0)
    time=time[order-1]
    assert cells<=seen and np.count_nonzero(time[:n])==hits and np.count_nonzero(time[n:])==extras
    assert np.count_nonzero(time>=32768)==hidden and fire==drive
    assert (time%32768).max()<=1500
    return dict(n=n,drive=drive,hit=hits,extra=extras,hidden=hidden,tx=tx,body=body,any=anyevent,t=encode(time))
def build(f,preview=False):
    seed=int(f.name)
    order=np.loadtxt(f/'order.txt',dtype=int)
    X=np.fromfile(f/'points.bin','<f4').reshape(-1,123,3).astype(float)
    pose=np.fromfile(f/'pose.bin','<f8').reshape(-1,4,3)
    if seed==seeds[0]:
        for ext in ['csv','txt']:assert (f/f'events/reference.{ext}').read_bytes()==(f/f'events/group10.{ext}').read_bytes()
    assert counters(f,'silent')==[0]*6
    methods={}
    for name,source,prefix in [('single',f,'s'),('base',f,'a'),('weak',f,'w'),('rotated',f/'rotated','a'),('close',f/'close','a')]:
        methods[name]=total([counters(source,prefix+str(i))for i in range(32)])
    shift=[]
    for distance in [2,5,10,20]:
        shift.append([distance,*[total([counters(f,f'{mode}{distance}_{i}') for i in range(32)]) for mode in ['d','r']]])
    plans=json.loads((f/'plan.json').read_text())
    masks=[counters(f,t)for t in plans if t.startswith('m')and t!='m255']
    assert len(masks)==30
    movies={}
    for n in sizes:
        movies['base'+str(n)]=clip(f,'group'+str(n),order,n)
        if n in [100,1000,5000,10000]:movies['off'+str(n)]=clip(f,'off'+str(n),order,n)
        if n<=1000:
            for key in ['close','rotated']:movies[key+str(n)]=clip(f/key,'group'+str(n),order,n)
        if n in (5000,10000)and (not preview or (f/'inward/events'/f'group{n}.csv').exists()):
            movies['close'+str(n)]=clip(f/'inward','group'+str(n),order,n)
    if not preview or (f/'inward/events/off1000.csv').exists():
        movies['closeOff1000']=clip(f/'inward','off1000',order,1000)
    inward=f/'inward'
    movies['closeOff5000']=clip(inward,'off5000',order,5000)
    nearShift=[[distance,*[total([counters(inward,f'{mode}{distance}_{i}')for i in range(32)])for mode in ['d','r']]]for distance in [2,5]]
    nearMasks=total([counters(inward,t)for t in plans if t.startswith('m')and t!='m255'])
    picks={}
    for key,path in [('base',f/'local-0.txt'),('single',f/'single-0.txt'),('close',f/'inward/local-0.txt')]:
        z=np.loadtxt(path,dtype=int);picks[key]=[int(sum(z[:,1]!=0)),int(sum((z[:,2]&1023)!=0))]
        if key=='close':
            short=np.loadtxt(f/'close/local-0.txt',dtype=int)
            assert np.array_equal(z[order[:1000]-1],short[order[:1000]-1])
            for name in ['pose.bin']:
                v=lambda path:np.fromfile(path/name,'<f8').reshape(-1,12)[order[:1000]-1]
                assert np.allclose(v(f/'inward'),v(f/'close'),rtol=0,atol=1.e-8)
    def works(i):return counters(f,'a'+str(i))[2:4]==[1,0]and counters(f,'d5_'+str(i))[2:4]!=[1,0]
    i=next((v for v in range(32)if works(v)),0)
    cell=order[i]-1;A=X[cell,18];P=pose[cell].reshape(4,3)
    ex=(P[2]-P[1])/30;ey=(P[0]-A)/5;B=np.stack([ex,ey,np.cross(ex,ey)]).T
    assert np.allclose(B.T@B,np.eye(3))
    detail=dict(cell=int(cell+1),level=int(np.loadtxt(f/'local-0.txt')[cell,1]),path=np.round((X[cell,10:32]-A)@B,4).tolist(),
        direction=np.round(P[3]@B,6).tolist(),frozen=[counters(f,k+str(i))for k in ['a','d2_','d5_','d10_','d20_']])
    return dict(seed=seed,order=encode(order),xyz=encode(np.rint(X[order-1,10].astype('<f4')*100)),methods=methods,shift=shift,
        nearShift=nearShift,nearMasks=nearMasks,nearAll8=counters(inward,'m255'),masks=total(masks),all8=counters(f,'m255'),picks=picks,example=detail,overlap=json.loads((f/'overlap.json').read_text()),movies=movies)
def write(root,preview):
    out=[]
    for i,s in enumerate(seeds[:1]if preview else seeds):
        d=build(root/str(s),preview);out.append(d)
        folder=root if preview else public;folder.mkdir(exist_ok=True,parents=True)
        (folder/('ABC'[i]+'.json')).write_text(json.dumps(d,separators=(',',':'))+'\n')
        print(s,d['picks'],d['methods'],d['masks'],d['example']['cell'])
    return out
if __name__=='__main__':write(Path(sys.argv[1]),'--preview'in sys.argv)
