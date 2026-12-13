"""Pack transparent, auditable data for the implant explorer and downloads."""
from pathlib import Path
import gzip, json, csv, zlib, io, base64, argparse
from zipfile import ZipFile, ZIP_DEFLATED
import numpy as np
from design import N, R, L, UA, states, SHAPES, STATES, contacts, distance, pad_distance, tissue
from scipy.spatial import cKDTree

parser=argparse.ArgumentParser()
parser.add_argument('root',type=Path)
parser.add_argument('dest',type=Path)
parser.add_argument('--preview',action='store_true')
args=parser.parse_args()
w=args.root
F=w/'fine'
assets=args.dest
assets.mkdir(exist_ok=True,parents=True)
archive=w/('preview-data.zip' if args.preview else 'Implant-Study-Data.zip')
def pack(x):return base64.b64encode(np.ascontiguousarray(x).tobytes()).decode()
def store(key,obj):
    (assets/(key+'.json')).write_text(json.dumps(obj,separators=(',',':'),allow_nan=False)+'\n')

def rows(seq):
    f=io.StringIO();table=csv.DictWriter(f,fieldnames=list(seq[0]));table.writeheader();table.writerows(seq)
    return f.getvalue()

def nrrd(volume,h,content):
    """Fortran byte order makes X the fastest axis in the NRRD payload."""
    assert volume.dtype==np.uint8 and volume.shape==(int(L/h),)*3
    header=f"""NRRD0005
type: uint8
dimension: 3
space dimension: 3
sizes: {volume.shape[0]} {volume.shape[1]} {volume.shape[2]}
space directions: ({h},0,0) (0,{h},0) (0,0,{h})
space units: "um" "um" "um"
space origin: ({h/2},{h/2},{h/2})
centers: cell cell cell
encoding: gzip
content: {content}

"""
    return header.encode('ascii')+gzip.compress(volume.tobytes(order='F'),compresslevel=4,mtime=0)


def label_map(key):
    axis=(np.arange(200)+.5)*2.5
    d=distance(key,axis[:,None,None],axis[None,:,None],axis[None,None,:])
    labels=np.where(d==0,1,np.where(d<=20,2,np.where(d<=50,3,0))).astype('u1')
    counts=np.bincount(labels.ravel(),minlength=4)*2.5**3
    for radius in (20,50):
        m=json.loads((F/key/f'field-{radius}.json').read_text())
        assert counts[1]==m['solid_um3']
        assert (counts[2]+(counts[3] if radius==50 else 0))==m['shell_um3']
    return nrrd(labels,2.5,'0 bulk / 1 solid / 2 inner 20 um / 3 outer 20-50 um')


def heat(key,h):
    phi=np.load(F/key/f'field-{h}.npy')
    assert phi.shape==(200,200,200)
    raw=phi.reshape(100,2,100,2,100,2)
    axes=(1,3,5)
    count=np.isfinite(raw).sum(axis=axes)
    means=.5*np.nansum(raw,axis=axes)/np.maximum(1,count)
    # 0 = solid. Positive codes logarithmically encode 0..200 mV.
    assert means.min()>-1e-5 and means.max()<200
    quant=np.where(count,1+np.rint(254*np.log1p(np.maximum(0,means))/np.log(201)),0).astype('u1')
    z.writestr(f'{key}/potential-{h}.nrrd',nrrd(quant,5.,'logarithmic positive-phase potential, see README'))
    return pack(np.frombuffer(zlib.compress(quant.tobytes(),6),dtype='u1'))

def responses(path):
    e=np.loadtxt(path/'active.csv',delimiter=',',skiprows=1,usecols=range(10),dtype=int)
    assert (e[:,0]==np.arange(1,N+1)).all()
    assert (np.fromfile(path/'status.bin','u1')==e[:,1]).all()
    b,x,t,a,c=e[:,3:8].T
    assert ((e[:,3:8]==-1)|((e[:,3:8]>=51)&(e[:,3:8]<=1500))).all()
    full=(b>0)&(t>x)&(x>0)
    any_sig=np.maximum.reduce([b,t,a,c])>0
    assert np.array_equal(full,e[:,9]) and not np.any(any_sig&(e[:,1]!=0))
    return e,full,any_sig

xyz=np.fromfile(w/'somas.bin','<f4').reshape(N,3).astype(float)
raw,p=tissue()
assert np.array_equal(raw.astype('<f4'),xyz)
assert cKDTree(xyz).query(xyz,k=2)[0][:,1].min()>=16.
catalog=dict(xyz=pack(xyz.astype('<f4')),drop=pack((p<.3).astype('u1')),models={})
stats=[]; placement=[];pads=[]
with ZipFile(archive,'w',compression=ZIP_DEFLATED,compresslevel=6) as z:
    for key,(width,thick,bodies) in SHAPES.items():
        dist=distance(key,*xyz.T)
        pad=pad_distance(key,xyz);driven=pad_distance(key,xyz,True)
        conflict=dist<R;loss=(dist<50)&~conflict&(p<.3)
        changed=np.fromfile(w/key/'redirected.bin','u1')
        sites=contacts(key)
        for i,(x,y,depth,stim) in enumerate(sites):
            pads.append(dict(geometry=key,site=i+1,x_um=x,y_um=y,depth_um=depth,active=stim))
        entry=catalog['models'][key]=dict(width=width,thickness=thick,bodies=bodies,sites=sites,
                redirected=int(changed.sum()),states={},shiftRange=[])
        if bodies:
            if not args.preview:z.writestr(f'{key}/regions.nrrd',label_map(key))
            for i in range(-40,41,20):
                for j in range(-40,41,20):
                    d=distance(key,xyz[:,0]-i,xyz[:,1]-j,xyz[:,2])
                    placement.append(dict(geometry=key,offset_x_um=i,offset_y_um=j,
                                          conflicts=int((d<R).sum()),in_20=int(((d>=R)&(d<=20)).sum()),
                                          within_50=int(((d>=R)&(d<50)).sum())))
            values=[u['conflicts'] for u in placement if u['geometry']==key]
            entry['shiftRange']=[min(values),max(values)]
        marker=io.StringIO()
        writer=csv.writer(marker)
        writer.writerow(['id','x_um','y_um','z_um','distance_to_body_um','nearest_opening_um','nearest_driven_opening_um',
                         'body_conflict','path_changed','assumed_unavailable_if_enabled'])
        for i in range(N):
            writer.writerow([i+1,*np.round(xyz[i],5),round(dist[i],5) if bodies else '',round(pad[i],5),
                             round(driven[i],5),int(conflict[i]),changed[i],int(loss[i])])
        z.writestr(f'{key}/geometry.csv',marker.getvalue())
        modelpts=np.fromfile(w/key/'points.bin','<f4').reshape(N,123,3)
        assert np.array_equal(modelpts[:,10,:],xyz)
        drawn=set(np.where(~conflict)[0][:36].tolist())
        field_ids=set()
        for stage in states(key):
            h,unavailable,_=STATES[stage];case=F/key/stage
            avail=~conflict&(~loss if unavailable else True)
            flags=np.fromfile(case/'status.bin','u1')
            assert np.array_equal(np.where(conflict,1,np.where(avail,0,2)),flags)
            meta=F/key/f'field-{h}.json'
            if not meta.exists() and args.preview:continue
            field=json.loads(meta.read_text())
            assert field['rel_residual']<3e-8 and field['flux_error']<2e-6
            if h not in field_ids:
                field_ids.add(h)
                z.writestr(f'{key}/solver-{h}.json',meta.read_bytes())
                store(f'{key}-{h}',{'data':heat(key,h)})
            if not (case/'active.csv').exists() and args.preview:continue
            e,full,any_sig=responses(case)
            chosen=e[any_sig][:,[0,3,4,5,6,7]].tolist()
            drawn.update(np.where(any_sig)[0].tolist())
            close=avail & (pad<=50)
            ab=(avail & (dist<=h)) if h else np.zeros(N,dtype=bool)
            edges,inh,trans=map(int,(case/'graph.txt').read_text().split())
            vals=np.fromfile(case/'values.bin','<f4').reshape(N,123)*.5
            row=dict(geometry=key,state=stage,shell_um=h,soma_overlap=int(conflict.sum()),dropout=int((~avail&~conflict).sum()),
                     available=int(avail.sum()),inside_shell=int(ab.sum()),within_50_of_pad=int(close.sum()),
                     nearest_pad_um=round(float(pad[avail].min()),3),median_nearest_pad_um=round(float(np.median(pad[avail])),3),
                     shaft_um3=int(425*width*thick*len(bodies)),shell_um3=round(field['shell_um3'],3),
                     rerouted=int(changed.sum()),links=edges,inhibitory_links=inh,releases_delivered=trans,
                     full=int(full.sum()),soma_or_tip=int(any_sig.sum()),peak_soma_field_mV=round(float(vals[avail,10].max()),4),
                     soma_events=int((e[:,3]>0).sum()),coarse_full=None,changed_full_ids=None,changed_any_ids=None)
            if not args.preview:
                coarse,cf,ca=responses(w/key/stage)
                assert np.array_equal(e[:,:3],coarse[:,:3])
                row.update(coarse_full=int(cf.sum()),changed_full_ids=int((cf!=full).sum()),changed_any_ids=int((ca!=any_sig).sum()))
                z.writestr(f'{key}/{stage}-coarse.csv',(w/key/stage/'active.csv').read_bytes())
            stats.append(row)
            entry['states'][stage]=dict(**row,events=chosen)
            z.writestr(f'{key}/{stage}-active.csv',(case/'active.csv').read_bytes())
        ids=np.array(sorted(drawn))
        entry['traces']=dict(ids=ids.tolist(),coords=pack(np.rint(modelpts[ids]*100).astype('<u2')))
    z.writestr('cases.csv',rows(stats))
    z.writestr('offsets.csv',rows(placement))
    z.writestr('contacts.csv',rows(pads))
    z.writestr('README.txt',"""Implant geometry and 3D culture · simulation only
All positions are in µm. The same 10,000 synthetic soma centers are used for all
layouts in a 500 µm cube. X and Y are lateral. Z is depth from the top face.
The penetrating layouts include a 200 x 200 x 200 regions.nrrd map with 2.5 µm
voxel spacing. Values are 0 bulk, 1 solid shank, 2 first 20 µm outside the
shank, 3 additional region from 20 to 50 µm. A 20 µm case uses label 2
as the electrical sheath. The 50 µm sheath uses both 2 and 3. Label 1
always remains solid. Biological availability is a separate per-cell flag.
Each potential-H.nrrd contains the positive-phase extracellular potential
for electrical thickness H. It averages fluid within 5 µm display voxels.
Value 0 is solid. For code q=1..255, mV = 201**((q-1)/254) - 1, approximately.
Image units are µm. The first voxel center is at half the grid spacing.
These are local Cartesian coordinates with no anatomical registration.

Start with cases.csv. The 25 placement offsets are geometry checks only.
Geometry files use soma-center to solid or contact-surface distances.
Each 16 µm soma with its center <8 µm from solid is excluded as an overlap.
Status 0 is modeled, 1 is overlap, 2 is a hypothetical unavailable cell
(30% probability within 50 µm of the solid, fixed random numbers across layouts).
Path changes are alternative trajectories under a no-crossing condition.
They do not imply physical deformation or cell death.
clear = no sheath, sheath = 20 µm only, sparse = 20 µm with unavailability,
thick = 50 µm with the same unavailability. Plate has no penetrating body.
The solver JSON files describe normalized fields with four 1 µA inputs.
The connected runs use half of that amplitude. All active tables use 0.01 ms
steps through 15 ms. -1 means no crossing recorded. Full response requires
a soma signal and a main axon tip signal after a shaft crossing. Excluded
cells have blank peak voltage. Primary mesh 2.5 µm, coarse audit mesh 5 µm.
The four-pad count measures recruitment only. No selectivity score or physical validation was calculated.
Methods and source
https://github.com/corbins-cryo-pod/buildthesimulation/blob/research/neuron-validation-workstation/docs/cortex/PALACE_VOLUME.md
""")
store('culture',catalog)
(w/'cases.csv').write_text(rows(stats))
(w/'offsets.csv').write_text(rows(placement))
if not args.preview:assert len(stats)==13
print('packed',len(stats),'cases',archive)
