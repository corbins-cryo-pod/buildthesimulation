"""Exploratory extension after inspecting the initial simultaneous trials."""
from population import *
if __name__=='__main__':
    root=Path(sys.argv[1])
    masks=np.random.default_rng(20261214).choice(np.arange(1,2**24-1,dtype=np.uint32),30,replace=False)
    for s in seeds:
        folder=root/str(s);group=pack(folder)[:24]
        plan={f'x{mask}':ask([r for j,r in enumerate(group) if int(mask)>>j&1])for mask in masks}
        replay(folder,plan,'stretch')
    for s in seeds:
        folder=root/str(s)
        replay(folder,{k:r for k,r in population(folder).items() if k.startswith('m')},'grid8','5')
