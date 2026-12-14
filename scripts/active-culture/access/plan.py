from arrange import *
def generate(folder):
    order=np.loadtxt(folder/'order.txt',dtype=int)
    cases={}
    def add(tag,targets,kind='local',delta=0,refit=False,gain=1.,mode='on'):
        assert tag not in cases
        cases[tag]=dict(kind=kind,delta=delta,fit=delta if refit else 0,gain=gain,mode=mode,targets=list(map(int,targets)))
    add('silent',[])
    for n in [10,100,1000,5000,9000,10000]:
        add(f'group{n}',order[:n])
        if n in (100,1000,5000,10000):add(f'off{n}',order[:n],mode='off')
    for i,cell in enumerate(order[:32]):
        add(f'a{i}',[cell])
        add(f's{i}',[cell],'single')
        add(f'w{i}',[cell],gain=.90)
        for dist in (2,5,10,20):
            add(f'd{dist}_{i}',[cell],delta=dist)
            add(f'r{dist}_{i}',[cell],delta=dist,refit=True)
    for mask in [255,*np.random.default_rng(753).choice(np.arange(1,255),30,replace=False)]:
        add(f'm{mask}',[c for i,c in enumerate(order[:8])if mask>>i&1])
    if folder.name==str(seeds[0]):add('reference',order[:10],mode='full')
    (folder/'plan.json').write_text(json.dumps(cases,separators=(',',':'))+'\n')
    (folder/'plan.txt').write_text(''.join(' '.join(map(str,[k,v['kind'],v['delta'],v['fit'],v['gain'],v['mode'],*v['targets']]))+'\n' for k,v in cases.items()))
if __name__=='__main__':
    for seed in seeds:generate(Path(sys.argv[1])/str(seed))
