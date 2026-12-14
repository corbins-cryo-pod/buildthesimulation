"""Recalibrate A at the alternative distal sodium gain. Recheck full time stepping."""
from compare import *
from experiment import score,read
from focus import focus
def sensitivity(root,base):
    seed=seeds[0];alt=root/'faster'
    a=alt/'shank';folder=a/str(seed)
    folder.mkdir(exist_ok=True,parents=True)
    for file in ['screen','recruit']:
        if not (a/file).exists():(a/file).symlink_to((alt/file).resolve())
    for file in ['points.bin','status.bin','fields-2.5','fields-5']:
        if not (folder/file).exists():(folder/file).symlink_to((base/str(seed)/file).resolve())
    copy=alt/str(seed);copy.mkdir(exist_ok=True)
    for name in ['points.bin','status.bin']:
        if not (copy/name).exists():(copy/name).symlink_to((folder/name).resolve())
    for key in ['shank','virtual']:
        dest=alt/key;f=dest/str(seed)
        if key=='virtual':
            fields(alt,alt,key,[seed])
        if not (f/'fit.json').exists():calibrate(dest,seed)
        plan=singles(f);replay(f,plan)
        print('RECAL',key,len(plan),len(passed(f)),flush=True)
        sample=dict(list(plan.items())[:1]);replay(f,sample,'full',mode='full')
        for tag in sample:
            for suffix in ('.csv','.txt'):
                assert (f/'fine'/(tag+suffix)).read_bytes()==(f/'full'/(tag+suffix)).read_bytes()
        if key=='virtual':
            for path in (f/'fields-2.5').glob('*.bin'):path.unlink()
    focus(alt,seed)
if __name__=='__main__':sensitivity(*map(Path,sys.argv[1:3]))
