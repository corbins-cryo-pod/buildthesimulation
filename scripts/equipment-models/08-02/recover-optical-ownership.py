#!/usr/bin/env python3
"""Recover source-subobject triangle ownership from the user-provided 4523D donor.
Export the unchanged .blend's Optics_Cluster and descendants using Blender:
 blender -b ks4523-workshop.blend --python-expr "import bpy; bpy.ops.object.select_all(action='DESELECT'); opt=bpy.data.objects['Optics_Cluster']; opt.select_set(True); [o.select_set(True) for o in opt.children_recursive]; bpy.ops.export_scene.gltf(filepath='optical-unmerged-source.glb',export_format='GLB',use_selection=True,export_apply=True,export_extras=True,export_cameras=False,export_lights=False)"
Then: python recover-optical-ownership.py donor.glb optical-unmerged-source.glb > optics-ownership.mjs
No new mesh data is generated: this sidecar identifies original triangles and
the original editable object-local pivots. All original mesh data stays in GLB.
"""
import argparse, hashlib, itertools, json, struct
from collections import Counter, defaultdict
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation

MODEL_SHA = '50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c'
BLEND_SHA = '4cb96a36963c2c513caef129f8fb81ff4697ec771e50a28ee82d2a342b247d07'
TOLERANCE_M = 0.1e-6
def require(value, message):
    if not value:
        raise ValueError(message)

def parse(path):
    data = Path(path).read_bytes()
    require(data[:4] == b'glTF', 'Not a binary glTF')
    size = struct.unpack_from('<I', data, 12)[0]
    return json.loads(data[20:20+size]), data[20+size+8:], hashlib.sha256(data).hexdigest()

def access(g,b,i):
    a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]
    dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']])
    n={'VEC3':3,'SCALAR':1}[a['type']]
    start=v.get('byteOffset',0)+a.get('byteOffset',0)
    return np.ndarray(shape=(a['count'],n),dtype=dt,buffer=b,offset=start,
                      strides=(v.get('byteStride',dt.itemsize*n),dt.itemsize)).copy()

def object_data(g,b,n):
    m=g['meshes'][n['mesh']]
    require(len(m['primitives'])==1,'Unexpected material split')
    p=m['primitives'][0]; material=g['materials'][p['material']]['name']
    q=access(g,b,p['attributes']['POSITION']).astype(float)
    i=access(g,b,p['indices']).ravel().reshape(-1,3)
    q=Rotation.from_quat(n.get('rotation',[0,0,0,1])).apply(q*n.get('scale',[1,1,1]))+np.asarray(n.get('translation',[0,0,0]))
    return material,q,i

def children(g):
    opt=next(n for n in g['nodes'] if n['name']=='Optics_Cluster')
    return [g['nodes'][i] for i in opt['children'] if 'mesh' in g['nodes'][i]]

def canonical_triangles(points,indices):
    return Counter(tuple(sorted(tuple(y) for y in np.round(points[t]*1e9).astype(int))) for t in indices)

def index_signature(indices):
    v=2166136261
    for i in indices.ravel():
        v=((v ^ int(i))*16777619) & 0xffffffff
    return f'{v:08x}'

def recover(donor,editable):
    g,b,glb_sha=parse(donor); h,c,unmerged_sha=parse(editable)
    require(glb_sha==MODEL_SHA,'Donor checksum differs')
    source=defaultdict(list)
    for n in children(h):
        m,p,i=object_data(h,c,n); source[m].append((n,p,i,cKDTree(p)))
    result=[]; total=0; worst=0.0
    for n in children(g):
        m,p,i=object_data(g,b,n); choices=source[m]
        d=np.array([a[-1].query(p,k=1)[0] for a in choices])
        quality=d[:,i].max(axis=2); best=quality.argmin(axis=0)
        require(np.all((quality<TOLERANCE_M).sum(axis=0)==1),'Ambiguous or unmatched original triangle')
        remaps=quality.min(axis=0); worst=max(worst,float(remaps.max()))
        # Prove 1:1 triangle coverage against the exact editable source, not
        # only bounding boxes or vertex membership. The matched source
        # tessellation must be identical even when GLB vertex indices differ.
        for k,(sn,pp,ii,tree) in enumerate(choices):
            matched=pp[tree.query(p,k=1)[1]]
            require(canonical_triangles(pp,ii)==canonical_triangles(matched,i[best==k]),
                    'Triangle tessellation mismatch: '+sn['name'])
        runs=[]; start=0
        for k,r in itertools.groupby(best):
            count=len(list(r)); sn=choices[k][0]
            runs.append({'part':sn['name'],'start':start,'count':count,
                         'position':sn.get('translation',[0,0,0]),
                         'quaternion':sn.get('rotation',[0,0,0,1])})
            start+=count
        require(start==len(i),'Uncovered donor triangles')
        result.append({'mesh':n['name'],'triangleCount':len(i),'vertexCount':len(p),
                       'indexFNV32':index_signature(i),'runs':runs})
        total+=len(i)
    require(total==3220 and len(result)==5,'Unexpected original optical coverage')
    return {'glbSha256':glb_sha,'blendSha256':BLEND_SHA,'unmergedGlbSha256':unmerged_sha,
            'triangleCount':total,'worstVertexResidualUm':worst*1e6,
            'sourceObjects':sum(len(x) for x in source.values()),'meshes':result}

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('donor'); parser.add_argument('unmerged')
    args=parser.parse_args(); result=recover(args.donor,args.unmerged)
    print('// Generated from the supplied editable source; do not hand-edit.')
    print('export const OPTICAL_OWNERSHIP='+json.dumps(result,separators=(',',':'))+';')
