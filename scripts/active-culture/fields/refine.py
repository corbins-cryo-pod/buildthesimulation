"""Refine the same two-sided virtual patches in A without re-fitting any settings."""
from compare import *
from experiment import read,score
def refine(root,base):
    seed=seeds[0];folder=root/'virtual'/str(seed)
    commands=singles(folder)
    keep={seed:{j for r in commands.values() for j,a in r['w']}}
    fields(root,base,'virtual',[seed],1.25,keep)
    replay(folder,commands,'refined','1.25')
    print('refined',len(passed(folder,'refined')),flush=True)
    for path in (folder/'fields-1.25').glob('*.bin'):path.unlink()
if __name__=='__main__':refine(*map(Path,sys.argv[1:3]))
