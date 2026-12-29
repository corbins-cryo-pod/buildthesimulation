"""Measure approximate 4523D membrane key shapes from the KTH photograph.
Input is the supplied 600 x 450 photographic reference (not published).
Four manually selected membrane corners map projectively to the authored
118 x 137 mm source plate. These are inferences, not measured OEM sizes.
No pixels or source photo included in the output; just contours.
"""
import sys,json,hashlib
from pathlib import Path
from PIL import Image
import numpy as np
from scipy import ndimage as nd
import contourpy
photo=Path(sys.argv[1])
im=np.asarray(Image.open(photo).convert('RGB'),dtype=int)
assert im.shape==(450,600,3),'Expected the referenced 600 x 450 photograph.'
src=[(63,237),(216,233),(255,424),(68,430)]
dst=[(-59,-68.5),(59,-68.5),(59,68.5),(-59,68.5)]
a=[];b=[]
for (x,y),(u,v) in zip(src,dst):
 a += [[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]]
 b += [u,v]
H=np.append(np.linalg.solve(a,b),1).reshape((3,3))
def transform(points):
 q=np.column_stack([points,np.ones(len(points))])@H.T
 return q[:,:2]/q[:,2,None]
r,g,b=im.transpose(2,0,1);Y,X=np.indices(r.shape)
mask=(g-r>12)&(b-r>12)&(g>170)&(b>190)&(X>60)&(X<250)&(Y>=233)&(Y<=430)
mask=nd.binary_fill_holes(nd.binary_closing(mask,iterations=1))
labels,n=nd.label(mask)
components=[(i,int((labels==i).sum()),nd.center_of_mass(mask,labels,i)) for i in range(1,n+1)]
components=[(i,size,(x,y)) for i,size,(y,x) in components if size>100]
assert len(components)==18,components
known={'ESC':(86,251),'ADD':(124,249),'SAVE':(162,248),'LOAD':(201,248),'ENTER':(88,278),'MANUAL':(93,336),'UP':(167,274),'DOWN':(175,334),'LEFT':(134,305),'RIGHT':(208,302),'ADDVALUE':(170,295),'SUBVALUE':(173,311),'SEARCH_PLUS':(93,373),'LOOP_PLUS':(137,370),'TAIL_PLUS':(181,368),'SEARCH_MINUS':(91,407),'LOOP_MINUS':(137,404),'TAIL_MINUS':(181,401)}
def rdp(points,tol):
 if len(points)<=2:return points
 a,b=points[0],points[-1];d=b-a
 if np.linalg.norm(d)<1e-12:distance=np.linalg.norm(points-a,axis=1)
 else:
  t=np.clip((points-a)@d/(d@d),0,1)
  distance=np.linalg.norm(points-(a+t[:,None]*d),axis=1)
 i=int(distance.argmax())
 if distance[i]<=tol:return points[[0,-1]]
 return np.concatenate([rdp(points[:i+1],tol)[:-1],rdp(points[i:],tol)])
def closed_rdp(points,tol):
 a=points[:-1];i=int(np.linalg.norm(a-a[0],axis=1).argmax())
 return np.concatenate([rdp(a[:i+1],tol)[:-1],rdp(np.vstack([a[i:],a[0]]),tol)[:-1]])
out={};used=set()
for key,center in known.items():
 ix,size,actual=min(components,key=lambda q:np.linalg.norm(np.asarray(q[2])-center))
 assert ix not in used and np.linalg.norm(np.asarray(actual)-center)<5,(key,actual)
 used.add(ix);m=labels==ix
 # Smooth a single-pixel jagged edge; preserve distinct crescent sectors.
 # A small reduction gives a reasonable inferred cap-to-cap gap and
 # prevents threshold antialiasing from enlarging the original outline.
 lines=contourpy.contour_generator(z=nd.gaussian_filter(m.astype(float),.85)).lines(.55)
 shape=max(lines,key=len)
 poly=transform(closed_rdp(shape,.65))
 centerMM=transform(np.asarray([actual]))[0]
 # Choose label center from dark original glyph's approximate known center,
 # falling back to an interior point with a wide available safety margin.
 # Use the component centroid if well inside; otherwise use distance max.
 dist=nd.distance_transform_edt(m);cx,cy=map(int,np.round(actual))
 if dist[cy,cx]<3: cy,cx=np.unravel_index(dist.argmax(),dist.shape)
 labelMM=transform(np.asarray([[cx,cy]]))[0]
 assert np.all(np.abs(poly)<=np.array([58.5,68.0]))
 out[key]={'centerMm':np.round(centerMM,3).tolist(),'outlineMm':np.round(poly-centerMM,3).tolist(),'labelMm':np.round(labelMM-centerMM,3).tolist(),'sourceAreaPixels':size}
allpoly={k:np.asarray(v['outlineMm'])+v['centerMm'] for k,v in out.items()}
def segment_dist(a,b,c,d):
 # min vertex->segment distance on two simple contours
 def dd(p,q,r):
  v=r-q;t=np.clip((p-q)@v/(v@v),0,1);return np.linalg.norm(p-q-t*v)
 cross=lambda u,v:u[0]*v[1]-u[1]*v[0]
 if cross(b-a,c-a)*cross(b-a,d-a)<0 and cross(d-c,a-c)*cross(d-c,b-c)<0:return 0.0
 return min(dd(a,c,d),dd(b,c,d),dd(c,a,b),dd(d,a,b))
gap=1e6;pair=None
for i,(k,p) in enumerate(allpoly.items()):
 for j,(v,q) in enumerate(allpoly.items()):
  if j<=i: continue
  for a,b in zip(p,np.roll(p,-1,axis=0)):
   for c,d in zip(q,np.roll(q,-1,axis=0)):
    g=segment_dist(a,b,c,d)
    if g<gap:gap,pair=g,(k,v)
assert gap>2.0,(gap,pair)
report={'schema':'bts.ks4523d.keypad-photo-contours.v1','source':'https://www.nanophys.kth.se/nanolab/bonder/nikon-pics/DSCN0782-web.JPG','analysisImageSha256':hashlib.sha256(photo.read_bytes()).hexdigest(),'imageDimensions':[600,450],'sourceCornersPx':src,'authoredPlateMm':[118,137],'sourceVariant':'KTH 4523D round-wire comparator; not measured dimensions of exact ribbon option','virtualCapThicknessMm':1.8,'virtualBevelMm':.15,'minOutlineGapMm':round(gap,4),'minOutlineGapPair':pair,'caps':out}
print(json.dumps(report,indent=2))
