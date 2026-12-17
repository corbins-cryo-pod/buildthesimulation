"""Bundle subthreshold peak maps, movie metadata and per-frame summaries."""
from pathlib import Path
import argparse, csv, gzip, hashlib, json, sys
sys.dont_write_bytecode=True
from run import HERE, ASSETS, X0, DESIGN, TICKS, dump
import numpy as np

work=HERE/'work'
names=[device+suffix for suffix in ('','-binary','-matched') for device in ('S28','P30','P40')]

def anatomy(web):
    manifest=json.loads((ASSETS/'data/manifest.json').read_text())['graph']
    compressed=b''.join((ASSETS/'data'/f"{manifest['file']}-{i}.bin").read_bytes()
                           for i in range(manifest['chunks']))
    graph=json.loads(gzip.decompress(compressed))
    group={}
    for e in graph['edges']:
        group.setdefault(e['pre'],[]).append([e['x']-X0,e['y']])
    coords=[]
    for c in graph['cells']:
        if not c['type'].endswith('B'):continue
        xy=np.mean(group[c['id']],axis=0)
        coords.append([c['id'],round(xy[0],3),round(xy[1],3),c['type']])
    assert len(coords)==1718
    # Use the same soma-ordered axon IDs as trial.cjs. Only direct
    # bipolar-to-ganglion graph rows are highlighted in the web inspector.
    axons=json.loads((web/'study.json').read_text())['axons']
    target={a[0]:i for i,a in enumerate(axons)}
    lookup={a[0]:i for i,a in enumerate(coords)}
    wiring=[[] for _ in axons]
    with (web/'contacts.csv').open('w',newline='') as stream:
        writer=csv.writer(stream,lineterminator="\n")
        writer.writerow(['axon_id','axon_class','bipolar_id','bipolar_class','weight','x_um','y_um','z_um'])
        for e in graph['edges']:
            if e['pre'] in lookup and e['post'] in target:
                cell=target[e['post']]
                b=lookup[e['pre']]
                wiring[cell].append(b)
                writer.writerow([e['post'],axons[cell][3],e['pre'],coords[b][3],e['weight'],
                                 round(e['x']-X0,4),e['y'],e['z']])
    assert len(wiring)==1448 and min(map(len,wiring))==1 and max(map(len,wiring))==23
    return coords,wiring

def export(web,ids):
    terminal,wiring=anatomy(web)
    movies=[]
    with (web/'film.csv').open('w',newline='') as stream:
        writer=csv.writer(stream,lineterminator="\n")
        writer.writerow(['design','D_um','encoding','frame','start_ms','on_spikes','off_spikes','active_axons',
                         'min_BC_peak_mV','max_BC_peak_mV','mean_abs_BC_peak_mV','mean_aperture_mW_mm2'])
        for item in ids:
            data=json.loads((web/(item+'-film.json')).read_text())
            cmd=json.loads((work/(item+'-movie.json')).read_text())
            assert cmd['meta']==data['meta']
            ix={v:i for i,v in enumerate(cmd['ids'])}
            selected=[ix[v[0]] for v in terminal]
            df=np.fromfile(work/(item+'-drives.f32'),dtype='<f4').reshape(len(cmd['ticks']),-1)
            assert df.shape==(5551,3166)
            assert np.allclose(np.max(abs(df)),data['peak'])
            array=df[:-1,selected].reshape(75,74,-1)
            peak=np.take_along_axis(array,abs(array).argmax(axis=1,keepdims=True),1)[:,0,:]
            assert abs(peak).max()<32
            packed=np.rint(1000.*peak).astype('<i2')
            packed.tofile(web/(item+'-voltage.bin'))
            design,_,encoder=item.partition('-')
            mode=encoder or 'linear'
            folder=DESIGN/'pixel'/'work'
            aperture=np.load(folder/encoder/(design+'-irradiance.npy')).astype(float)
            assert aperture.shape==(75,data['meta']['sites'])
            dose=aperture.mean(axis=1)
            if encoder=='matched':
                ref=np.load(folder/(design+'-irradiance.npy')).astype(float)
                assert np.max(abs(ref.mean(axis=1)-dose))<1e-6
            desc={key:data[key] for key in ('spikes','active','clipped','peak','dt','omitted')}
            desc.update(id=item,mode=mode,design=design,dose=float(dose.mean()),sites=data['meta']['sites'],
                        upper=float(peak.max()),lower=float(peak.min()))
            movies.append(desc)
            print(item,desc,flush=True)
            for frame,seg in enumerate(data['segments']):
                row=peak[frame]
                writer.writerow([desc['design'],47,mode,frame+1,40*frame,*seg,round(float(row.min()),5),
                                 round(float(row.max()),5),round(float(abs(row).mean()),5),round(float(dose[frame]),8)])
    dump(web/'film.json',dict(movies=movies,terminal=terminal,wiring=wiring))

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--web',type=Path,default=HERE/'web')
    parser.add_argument('--ids',nargs='+',default=names)
    args=parser.parse_args()
    export(args.web,args.ids)
