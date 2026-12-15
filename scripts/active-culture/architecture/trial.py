"""Frozen row choices, connected replays, separate grid and membrane tests."""
from geometry import *
import ctypes,subprocess,os
from experiment import read,score,replay
from calibrate import calibrate
from population import ask,pack
def get(f):return json.loads(f.read_text())
def dump(f,v):f.write_text(json.dumps(v,separators=(',',':'))+'\n')
def link(p,source):
    if not p.is_symlink():p.symlink_to(source.resolve())
    assert p.resolve()==source.resolve()
def folder_for(root,base,kind,seed):
    folder=root/kind/str(seed);folder.mkdir(exist_ok=True,parents=True)
    for name in ['screen','recruit']:link(folder.parent/name,base/name)
    for name in ['points.bin','status.bin','counts.json']:
        link(folder/name,root/'tissue'/str(seed)/name)
    return folder
def sample(root,folder,kind,h,keep=None):
    path=root/f'grid-{h:g}';dest=folder/f'fields-{h:g}'
    dest.mkdir(exist_ok=True)
    lib=ctypes.CDLL(str((root/'sample.so').resolve()))
    interp=lib.interpolate;interp.argtypes=[ctypes.c_void_p]*5+[ctypes.c_int]*3
    X=np.fromfile(folder/'points.bin',dtype='<f4');flags=np.fromfile(folder/'status.bin',dtype='u1')
    mask=np.fromfile(path/'mask.bin',dtype='u1');n=int(500/h)
    assert len(mask)==n**3 and len(X)==3690000 and len(flags)==10000
    v=np.empty(1230000,dtype='<f4')
    grid={}
    for j,p in enumerate(sum(layout(kind),[])):
        if keep is not None and j not in keep:continue
        f=dest/f'{j}.bin'
        if f.exists():continue
        if j<128 and kind=='hybrid':
            source=root/'twin'/folder.name/dest.name/f.name
            if source.exists():
                os.link(source,f);continue
        grid.setdefault(p['basis'],[]).append((f,p['sym']))
    for k,work in grid.items():
        a=np.fromfile(path/f'{k}.bin',dtype='<f8')
        assert len(a)==n**3
        for f,m in work:
            assert interp(a.ctypes.data,mask.ctypes.data,X.ctypes.data,flags.ctypes.data,v.ctypes.data,len(v),n,m)==0
            v.tofile(f.with_suffix('.tmp'));f.with_suffix('.tmp').replace(f)
def coords(r):return r['w'][0][0]//32
def rowplan(folder,skip=0):
    signals=get(folder/'fit.json')['signals'];bank={}
    for r in signals:
        if coords(r)<skip:continue
        assert all(p//32==coords(r) for p,w in r['w'])
        bank.setdefault((coords(r),r['id']),dict(r,targets=[r['id']]))
    return {f'r{j}c{c}':p for (j,c),p in bank.items()}
def exact(folder,name,plan):
    return [k for k,v in plan.items()if score(read(folder/name/(k+'.csv')),v['targets'])['ok']]
def extras(folder,plan,ok,skip):
    lost={(coords(r),r['id']) for k,r in plan.items() if k not in ok}
    tested={(coords(r),r['id'],str(r['w']))for r in plan.values()}
    return {f'a{i}':dict(r,targets=[r['id']])for i,r in enumerate(get(folder/'fit.json')['signals'])
            if coords(r)>=skip and (coords(r),r['id'])in lost and (coords(r),r['id'],str(r['w']))not in tested}
def verify(folder,skip):
    plan=rowplan(folder,skip)
    replay(folder,plan,'rows')
    ok=exact(folder,'rows',plan)
    alt=extras(folder,plan,ok,skip)
    replay(folder,alt,'other')
    added=exact(folder,'other',alt)
    print('ROW',folder,len(plan),len(ok),len(alt),len(added),flush=True)
    return plan
def coarse(root,folder,kind,plan):
    keep={j for r in plan.values()for j,v in r['w']}
    sample(root,folder,kind,5,keep)
    replay(folder,plan,'coarse','5')
    good=exact(folder,'rows',plan)
    shared=set(good)&set(exact(folder,'coarse',plan))
    print('SHARED',folder,len(shared),flush=True)
def remove_fields(folder):
    for name in ['fields-2.5','fields-5']:
        for f in (folder/name).glob('*.bin'):f.unlink()
def study(root,base,seed):
    folders={}
    for kind in ['twin','hybrid']:
        f=folder_for(root,base,kind,seed);folders[kind]=f
        sample(root,f,kind,2.5)
        if kind=='hybrid':
            for j in range(4):
                d=f/f'shank-{j}';d.mkdir(exist_ok=True)
                link(d/'screen.csv',folders['twin']/d.name/'screen.csv')
        if not (f/'fit.json').exists():calibrate(f.parent,seed)
        plan=verify(f,4 if kind=='hybrid'else 0)
        coarse(root,f,kind,plan)
    from groups import challenge
    for k,f in folders.items():challenge(root,f,k)
    for f in folders.values():remove_fields(f)
if __name__=='__main__':
    for seed in SEEDS:study(Path(sys.argv[1]),Path(sys.argv[2]),seed)
