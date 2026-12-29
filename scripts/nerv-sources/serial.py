"""Analyze Tovbis 2020 human median nerve section labels, DOI 10.5683/SP2/UOOWV3.

This reads numeric binary arrays from the two MATLAB reference sets. It never
loads or edits photographs, uses no network if the source archive is cached,
and transfers the exact unregistered labels to the browser as binary runs.
"""
import argparse
import base64
from hashlib import md5
import io
import json
from pathlib import Path
import urllib.request

import libarchive
import numpy as np
from scipy.io import loadmat
from scipy.ndimage import binary_erosion, label
from scipy.spatial import cKDTree
from scipy.signal import fftconvolve

SOURCE='https://borealisdata.ca/api/access/datafile/103546'
MD5='f245789cff690b8fd305f9b34d311907'
BLOCKS=['Proximal2HE','Distal2IHC']


def read_blocks(cache):
    cache.mkdir(exist_ok=True,parents=True)
    archive=cache/'tovbis.rar'
    if not archive.exists():
        urllib.request.urlretrieve(SOURCE,archive)
    digest=md5()
    with archive.open('rb') as f:
        while chunk:=f.read(1024*1024):
            digest.update(chunk)
    assert digest.hexdigest()==MD5
    keys={}
    for name in BLOCKS:
        keys[f'{name}/Ground Truths/{name}gts.mat']=(name,name+'gts')
        keys[f'{name}/Ground Truths/manualGTregim13to24.mat']=(name,'MANUALgtsreg')
    data={}
    # Never extract file paths supplied by the archive.
    with libarchive.file_reader(str(archive)) as entries:
        for entry in entries:
            if entry.pathname not in keys: continue
            name,key=keys[entry.pathname]
            mat=io.BytesIO(b''.join(entry.get_blocks()))
            masks=loadmat(mat,variable_names=[key],simplify_cells=True)[key]
            data[name,key]=masks
    for name in BLOCKS:
        raw=data[name,name+'gts'][12:24]
        ref=data[name,'MANUALgtsreg']
        assert len(raw)==len(ref)==12
        yield name,raw,ref


def geometry(mask):
    # Rows ordered x, y. Use spatial moments for a deterministic first estimate.
    xy=np.array(np.nonzero(mask))[::-1].astype(float)
    center=xy.mean(axis=1)
    border=np.array(np.nonzero(mask & ~binary_erosion(mask)))[::-1].T
    return border.astype(float),center


def rotation(theta):
    c,s=np.cos(theta),np.sin(theta)
    return np.array([[c,-s],[s,c]])


def coarse(target,moving,ca,cb):
    # Match occupancy on an 8 px grid at 25 rotations. This removes much
    # of the translation and rotation before local boundary refinement.
    def sampled(m,center):
        xy=np.array(np.nonzero(m))[::-1,::4]
        return xy-center[:,None]
    def bins(xy):
        p=np.rint(xy/8).astype(int)+150
        assert (p>=0).all() and (p<300).all()
        return np.bincount(300*p[1]+p[0],minlength=300**2).reshape(300,300)
    a=bins(sampled(target,ca))
    points=sampled(moving,cb)
    best=-1
    for t in np.deg2rad(np.arange(-30,30.1,2.5)):
        b=bins(rotation(t)@points)
        match=fftconvolve(a,b[::-1,::-1],mode='full')
        y,x=np.unravel_index(np.argmax(match),match.shape)
        if match[y,x]>best:
            best=match[y,x]
            pose=np.array([(x-299)*8,(y-299)*8,t*200])
    return pose


def register(target,moving):
    # Rigid registration of neighboring manual segmentations. A robust,
    # symmetric nearest-boundary criterion tolerates local shape changes.
    a,ca=geometry(target)
    b,cb=geometry(moving)
    at,bt=cKDTree(a),cKDTree(b)
    def transform(v):
        mat=rotation(v[2]/200)
        return mat,ca-mat@cb+v[:2]
    # Alternate pair assignment with a weighted orthogonal Procrustes fit.
    v=coarse(target,moving,ca,cb)
    for scale in (35.,18.,9.):
        for _ in range(13):
            mat,off=transform(v)
            db,ib=at.query(b@mat.T+off)
            da,ia=bt.query((a-off)@mat)
            weight=1/(1+(np.r_[da,db]/scale)**2)
            fixed=np.vstack((a,a[ib]))
            move=np.vstack((b[ia],b))
            xf=np.average(fixed,axis=0,weights=weight)
            xm=np.average(move,axis=0,weights=weight)
            cov=((fixed-xf).T*weight)@(move-xm)
            angle=np.arctan2(cov[1,0]-cov[0,1],cov[0,0]+cov[1,1])
            trans=xf-ca-rotation(angle)@(xm-cb)
            nxt=np.r_[trans,angle*200]
            if np.linalg.norm(nxt-v)<.008:break
            v=nxt
    return transform(v)


def components(mask):
    lab,n=label(mask)
    areas=np.bincount(lab.ravel(),minlength=n+1)[1:]
    return lab,areas


def encode(mask):
    # Runs grouped by connected component. Each pair is a varint gap since
    # the previous run end and a varint length in row-major source coordinates.
    lab,areas=components(mask)
    row=mask.ravel()
    starts,ends=np.flatnonzero(np.diff(np.r_[0,row,0])).reshape(-1,2).T
    group=lab.ravel()[starts]
    assert np.all((starts//mask.shape[1])==((ends-1)//mask.shape[1]))
    result=[]
    for index,area in enumerate(areas):
        filt=group==(index+1)
        seq=bytearray()
        last=0
        for a,b in zip(starts[filt],ends[filt]):
            for val in (int(a-last),int(b-a)):
                while val>=128:
                    seq.append((val&127)|128)
                    val>>=7
                seq.append(val)
            last=b
        assert np.sum((ends-starts)[filt])==area
        result.append([int(area),base64.b64encode(seq).decode('ascii')])
    return result


def reference_counts(a,b):
    lab_a,n_a=components(a)
    lab_b,n_b=components(b)
    mask=a.astype(bool) & b.astype(bool)
    overlaps=np.zeros((len(n_a),len(n_b)),dtype=int)
    np.add.at(overlaps,(lab_a[mask]-1,lab_b[mask]-1),1)
    valid=(overlaps>=32)&(overlaps>=.5*np.minimum(n_a[:,None],n_b[None,:]))
    return [int((valid.sum(axis=axis)>1).sum()) for axis in (1,0)]


def compare(a,b,refa,refb):
    # Source masks unchanged. Compute intersections at original target pixel
    # centers, with inverse rigid mapping and nearest-neighbor labels.
    def iou(m,n):
        return float(np.sum(m & n)/np.sum(m | n))
    mat,off=register(a,b)
    labels_a,n_a=components(a)
    labels_b,n_b=components(b)
    coords=np.column_stack(np.nonzero(a)[::-1])
    assert coords.shape==(int(a.sum()),2)
    src=np.rint((coords-off)@mat).astype(int)
    valid=(src[:,0]>=0)&(src[:,0]<b.shape[1])&(src[:,1]>=0)&(src[:,1]<b.shape[0])
    src=src[valid]
    ia=labels_a[coords[valid,1],coords[valid,0]]
    ib=labels_b[src[:,1],src[:,0]]
    overlap=np.zeros((len(n_a)+1,len(n_b)+1),dtype=int)
    np.add.at(overlap,(ia,ib),1)
    overlap=overlap[1:,1:]
    inter=overlap.sum()
    fitted=inter/(n_a.sum()+n_b.sum()-inter)
    links=[]
    for i,j in np.transpose(np.nonzero(overlap)):
        small=min(n_a[i],n_b[j])
        overlap_px=overlap[i,j]
        if overlap_px>=32 and overlap_px>=.5*small:
            links.append([int(i),int(j),int(overlap_px)])
    out=dict(xf=np.r_[mat[:,0],off].round(8).tolist(),
             raw=round(iou(a,b),5),rigid=round(float(fitted),5),
             reference=round(iou(refa,refb),5),manual=reference_counts(refa,refb),links=links)
    return out


def build(cache,out):
    blocks=[]
    for title,raw,ref in read_blocks(cache):
        print(title,flush=True)
        assert all(m.shape==raw[0].shape and m.max()==1 and m.min()==0 for m in (*raw,*ref))
        h,w=raw[0].shape
        masks=[encode(m) for m in raw]
        pairs=[]
        for j in range(11):
            comp=compare(raw[j],raw[j+1],ref[j],ref[j+1])
            pairs.append(comp)
            print(j+13,'raw',comp['raw'],'registered',comp['rigid'],'manual',comp['reference'],flush=True)
        blocks.append(dict(name=title,width=w,height=h,masks=masks,pairs=pairs))
    out.mkdir(exist_ok=True,parents=True)
    path=out/'fascicles.mjs'
    path.write_text('// Tovbis 2020, doi:10.5683/SP2/UOOWV3, CC0. Lossless binary mask runs plus registration metrics.\n'
                    + 'export const blocks='+json.dumps(blocks,separators=(',',':'))+';\n')
    print(path,path.stat().st_size,'bytes')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('cache',type=Path)
    p.add_argument('--out',type=Path,default=Path('public/nerv/plates'))
    a=p.parse_args()
    build(a.cache,a.out)
