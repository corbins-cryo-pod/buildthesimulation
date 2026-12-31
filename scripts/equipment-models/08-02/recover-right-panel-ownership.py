#!/usr/bin/env python3
"""Recover the exact original six circular right-panel keycaps.
Export unchanged .blend Temperature_Panel and descendants:
 blender -b ks4523-workshop.blend --python-expr "import bpy; bpy.ops.object.select_all(action='DESELECT'); p=bpy.data.objects['Temperature_Panel']; p.select_set(True); [o.select_set(True) for o in p.children_recursive]; bpy.ops.export_scene.gltf(filepath='temperature-unmerged-source.glb',export_format='GLB',use_selection=True,export_apply=True,export_extras=True,export_cameras=False,export_lights=False)"
Then python recover-right-panel-ownership.py donor.glb temperature-unmerged-source.glb
The output describes a partition of existing donor triangles, not a replacement asset.
"""
import argparse, importlib.util, json
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
spec=importlib.util.spec_from_file_location('source',Path(__file__).with_name('recover-optical-ownership.py'))
source=importlib.util.module_from_spec(spec);spec.loader.exec_module(source)
def recover(donor,editable):
    g,b,sha=source.parse(donor);h,c,hsha=source.parse(editable)
    source.require(sha==source.MODEL_SHA,'Exact donor checksum required')
    n=next(n for n in g['nodes'] if n['name']=='Temperature_Panel • Gray keycaps')
    material,p,i=source.object_data(g,b,n);choices=[]
    for sn in h['nodes']:
        if not sn['name'].startswith('Auxiliary membrane control'):continue
        sm,pp,ii=source.object_data(h,c,sn);source.require(sm==material,'Source cap material differs')
        choices.append((sn,pp,ii,cKDTree(pp)))
    source.require(len(choices)==6 and len(i)==552,'Unexpected source cap count')
    d=np.array([x[-1].query(p)[0] for x in choices]);q=d[:,i].max(axis=2);best=q.argmin(0)
    source.require(np.all((q<.1e-6).sum(0)==1),'Ambiguous donor cap triangles')
    runs=[]
    for k,(sn,pp,ii,tree) in enumerate(choices):
        sel=np.where(best==k)[0];matched=pp[tree.query(p)[1]]
        source.require(source.canonical_triangles(pp,ii)==source.canonical_triangles(matched,i[sel]),'Triangle tessellation differs')
        source.require(len(sel)==92 and np.array_equal(sel,np.arange(sel[0],sel[0]+92)),'Noncontiguous original cap')
        runs.append({'sourceName':sn['name'],'triangleStart':int(sel[0]),'triangleCount':len(sel),'centerM':sn['translation'],'minM':pp.min(0).tolist(),'maxM':pp.max(0).tolist()})
    runs.sort(key=lambda x:x['triangleStart'])
    source.require([r['triangleStart'] for r in runs]==[0,92,184,276,368,460],'Incomplete packed cap partition')
    return {'schema':'bts.4523d-right-cap-source.v1','donorSha256':sha,'editableBlendSha256':source.BLEND_SHA,'unmergedGlbSha256':hsha,'packedMesh':n['name'],'triangleCount':len(i),'indexFNV32':source.index_signature(i),'worstVertexResidualUm':float(q.min(0).max()*1e6),'runs':runs}
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('donor');p.add_argument('unmerged');a=p.parse_args()
    print(json.dumps(recover(a.donor,a.unmerged),indent=2))
