#!/usr/bin/env python3
"""Conservative source GLB head/optics envelope check; not hardware safety certification.
Input is the exact user-provided donor and generated optical ownership sidecar.
Uses triangle YZ AABBs in 1mm y slabs (ignores x separation), plus continuous
spool radial envelope and explicit sample residuals. The actual displayed
head/optical motions are narrower than the conservative compared envelopes.
"""
import argparse, importlib.util, json, math
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation

spec=importlib.util.spec_from_file_location('optical_source',Path(__file__).with_name('recover-optical-ownership.py'))
source=importlib.util.module_from_spec(spec);spec.loader.exec_module(source)
def transform(node):
    m=np.eye(4);m[:3,:3]=Rotation.from_quat(node.get('rotation',[0,0,0,1])).as_matrix()*np.asarray(node.get('scale',[1,1,1]))
    m[:3,3]=node.get('translation',[0,0,0]);return m
def node_index(g,name):
    return next(i for i,n in enumerate(g['nodes']) if n['name']==name)
def triangles(g,b,i,M=None,apply=True,skip=()):
    n=g['nodes'][i]
    if n['name'] in skip:return []
    Q=(np.eye(4) if M is None else M)@(transform(n) if apply else np.eye(4));out=[]
    if 'mesh' in n:
        for r in g['meshes'][n['mesh']]['primitives']:
            p=source.access(g,b,r['attributes']['POSITION']).astype(float)@Q[:3,:3].T+Q[:3,3]
            out.append(p[source.access(g,b,r['indices']).ravel().reshape(-1,3)])
    for j in n.get('children',[]):out+=triangles(g,b,j,Q,skip=skip)
    return out
def bounds(t):
    return t[:,:,1].min(1),t[:,:,1].max(1),t[:,:,2].min(1),t[:,:,2].max(1)

def min_focus_mm(pitch):
    return -3 if pitch<=0 else -1 if pitch<=1 else 0 if pitch<=2 else 2

def verify(donor,sidecar):
    g,b,sha=source.parse(donor)
    source.require(sha==source.MODEL_SHA,'Exact donor required')
    mp=json.loads(Path(sidecar).read_text().split('OPTICAL_OWNERSHIP=',1)[1].strip().rstrip(';'))
    source.require(mp['glbSha256']==sha,'Ownership sidecar does not match donor')
    nodes={n['name']:n for n in g['nodes']}
    headnode=nodes['Tool_Z'];head0=np.asarray(headnode['translation'])
    head=np.concatenate(triangles(g,b,node_index(g,'Tool_Z'),apply=False,skip=('Feed_Spool',)))
    spoolnode=nodes['Feed_Spool'];spool0=np.asarray(spoolnode['translation'])
    spool=np.concatenate(triangles(g,b,node_index(g,'Feed_Spool'),apply=False))
    spoolR=float(np.max(np.linalg.norm(spool[:,:,1:],axis=2)))
    optic0=np.asarray(nodes['Optics_Cluster']['translation'])
    moving=[];fixed=[];zoom=[]
    for desc in mp['meshes']:
        n=nodes[desc['mesh']]
        material,p,i=source.object_data(g,b,n)
        for run in desc['runs']:
            t=p[i[run['start']:run['start']+run['count']]]
            if run['part'] in ('Scope rail clamp','Focus carrier shaft','Focus carrier shaft.001'):fixed.append(t)
            elif run['part'].startswith('Fine zoom knurled selector'):zoom.append(t)
            else:moving.append(t)
    optic=np.concatenate(moving);fixed=np.concatenate(fixed)+optic0
    headN=len(head);opticN=len(optic)
    # Exact head pivot over every h in [0,15mm], sampled .1mm with
    # conservative .5mm residual. The max source point arc radius and
    # analytic pivot derivative give <0.06mm nearest-sample displacement.
    dy=.001;bins=np.arange(.21,.33,dy);headmax=np.full(len(bins),-np.inf)
    head_high=-np.inf;head_margin=.0005
    max_radius=float(np.max(np.linalg.norm(head[:,:,1:],axis=2)))
    derivative_bound=1/.148
    head_residual=max_radius*derivative_bound*.00005
    source.require(head_margin>head_residual,'Head sweep sample residual not covered')
    for ht in np.linspace(0,.015,151):
        ang=np.arctan2(-.061,.148)-np.arcsin((-.061+ht)/np.hypot(.061,.148))
        Q=Rotation.from_rotvec([ang,0,0]);q=Q.apply(head.reshape(-1,3)).reshape(head.shape)+head0
        ys0,ys1,zs0,zs1=bounds(q);sc=Q.apply(spool0)+head0
        head_high=max(head_high,float(ys1.max()),float(sc[1]+spoolR))
        for k,y in enumerate(bins):
            mask=(ys0<=y+dy+head_margin)&(ys1>=y-head_margin)
            if mask.any():headmax[k]=max(headmax[k],float(zs1[mask].max())+head_margin)
            closest=max(y-head_margin-sc[1],sc[1]-y-dy-head_margin,0.)
            if closest<=spoolR:
                headmax[k]=max(headmax[k],sc[2]+math.sqrt(spoolR**2-closest**2)+head_margin)
    source.require(float(fixed[:,:,1].min())>head_high+head_margin,'Fixed optics not separated from lifted head')
    # For optical pitch/yaw increments, .25° samples cover nearest .125°
    # angular residual each axis; .25mm focus samples cover nearest .125mm.
    # Include one full step's worst direction during source control motion,
    # with a deliberately generous 1mm plan/vertical margin.
    optic_margin=.001;radius=float(np.max(np.linalg.norm(optic,axis=2)))+.006
    residual=radius*math.radians(.125)*2+.000125
    source.require(optic_margin>residual,'Optics sample residual not covered')
    worst=math.inf;worst_cfg=None;checks=0;lowest=math.inf
    pts=optic.reshape(-1,3)
    for yaw in np.arange(-3,3.0001,.25):
        for pitch in np.arange(-3,3.0001,.25):
            Q=Rotation.from_rotvec([0,math.radians(yaw),0])*Rotation.from_rotvec([math.radians(pitch),0,0])
            rotated=Q.apply(pts).reshape(optic.shape)+optic0;up=Q.apply([0,1,0]);ys0,ys1,zs0,zs1=bounds(rotated)
            for focus in np.arange(min_focus_mm(pitch),6.0001,.25):
                f=focus*.001;y0=ys0+up[1]*f;y1=ys1+up[1]*f;z0=zs0+up[2]*f
                lowest=min(lowest,float(y0.min()));checks+=1
                for k,y in enumerate(bins):
                    if not np.isfinite(headmax[k]):continue
                    mask=(y0<=y+dy+optic_margin)&(y1>=y-optic_margin)
                    if mask.any():
                        gap=float(z0[mask].min())-optic_margin-headmax[k]
                        if gap<worst:worst=gap;worst_cfg={'yawDeg':float(yaw),'pitchDeg':float(pitch),'focusMm':float(focus),'slabLowerMm':float(y*1000)}
    # Enhanced source zoom grips + inferred shafts lie above the head.
    # Their source carrier-local center y=.0465, z=.056, |x|<=.066, optical
    # pivot envelope displaces a point at radius <=.11m by at most
    # .11*sqrt(2)*3deg plus full downward focus, and knob radius <=6.501mm.
    zoom_low=float(optic0[1])+.046499997-.006501-.006-.11*math.sqrt(2)*math.radians(3)
    source.require(zoom_low>head_high+head_margin,'Enhanced zoom grip not separated from raised head')
    source.require(worst>0,'Conservative head/optic envelopes overlap')
    return {'schema':'bts.4523d-optical-clearance.v1','donorSha256':sha,'headTrianglesExcludingRotatingSpool':headN,
        'movingOpticalTrianglesExcludingZoom':opticN,'headSamples':151,'opticalConfigurations':checks,'ySlabMm':dy*1000,
        'headResidualBoundMm':head_residual*1000,'headMarginMm':head_margin*1000,'opticResidualBoundMm':residual*1000,'opticMarginMm':optic_margin*1000,
        'spoolRadiusMm':spoolR*1000,'headUpperBoundMm':head_high*1000,'fixedOpticLowerMm':float(fixed[:,:,1].min())*1000,
        'movingOpticLowerMm':lowest*1000,'enhancedZoomLowerBoundMm':zoom_low*1000,'worstConservativeGapMm':worst*1000,
        'worstConfiguration':worst_cfg,'claim':'Authored source-model conservative geometric separation only; no full CAD/hardware safety or optical calibration claim.'}
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('donor');p.add_argument('sidecar')
    a=p.parse_args();print(json.dumps(verify(a.donor,a.sidecar),indent=2))
