"""Produce the audit archive and independently rescore every cell row."""
from export import *
def pack(root,path):
    with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED,compresslevel=4)as out:
        table=io.StringIO();w=csv.writer(table)
        w.writerow(['culture','seed','folder','command','return','translation_um','fit_shift_um','gain','synapses','requested','applied','full_target','missed','extra_any','extra_full','extra_silent_soma','extra_distal_silent_soma','exact','transmissions','max_span_mV'])
        for l,s in zip('ABC',seeds):
            f=root/str(s)
            out.write(public/(l+'.json'),l+'.json')
            for key in ['','rotated','close','inward']:
                p=f/key;prefix=str(s)+'/'+(key+'/'if key else '')
                for a in p.iterdir():
                    if a.is_file()and not a.is_symlink() and a.suffix in ('.csv','.json','.txt','.bin'):out.write(a,prefix+a.name)
                commands=(p/'plan.txt').read_text().splitlines()
                if key=='inward':commands+=(p/'controls.txt').read_text().splitlines()
                assert len(commands)==len(list((p/'events').glob('*.csv')))
                for line in commands:
                    tag,kind,delta,fit,gain,mode,*ids=line.split()
                    allowed=set(map(int,ids));assert len(allowed)==len(ids)
                    path=p/'events'/(tag+'.csv')
                    out.write(path,prefix+'events/'+path.name)
                    meta=path.with_suffix('.txt');out.write(meta,prefix+'events/'+meta.name)
                    values=meta.read_text().split()
                    wanted,applied,hits,extra,hidden,tx=map(int,values[:6])
                    n=fire=correct=wrong=badfull=quiet=foreign=0
                    seen=set()
                    with path.open()as reader:
                        for row in csv.DictReader(reader):
                            row={k:int(v)for k,v in row.items()};i=row['id']
                            assert i not in seen and 1<=i<=10000;seen.add(i)
                            assert row['requested']==(i in allowed)
                            assert row['full']==(row['soma']>0 and row['tip']>row['shaft']>0)
                            assert row['any']==(row['first']!=0)
                            if row['first']:assert 51<=row['first']<=1500
                            if row['requested']:
                                n+=1;fire+=row['level']!=0;correct+=row['full']
                            else:
                                assert row['any']
                                wrong+=1;badfull+=row['full'];quiet+=row['soma']<0
                                foreign+=row['soma']<0 and row['axon']>0
                    assert (n,fire,correct,wrong,quiet)==(wanted,applied,hits,extra,hidden)
                    assert n==len(allowed)
                    w.writerow([l,s,key or 'base',tag,kind,delta,fit,gain,mode,wanted,applied,hits,wanted-hits,extra,badfull,hidden,foreign,int(hits==wanted and not extra),tx,values[6]])
        out.writestr('commands.csv',table.getvalue())
        out.write('docs/cortex/PALACE_IDEAL_ACCESS.md','README.md')
        print('Verified and archived',len(table.getvalue().splitlines())-1,'replays')
if __name__=='__main__':pack(Path(sys.argv[1]),Path(sys.argv[2]))
