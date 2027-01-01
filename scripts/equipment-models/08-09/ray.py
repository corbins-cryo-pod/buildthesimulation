import math
def mat(m,v):return [sum(m[j*4+i]*v[j] for j in range(4)) for i in range(4)]
def xyz(v):
 assert math.isfinite(v[3]) and abs(v[3])>1e-15
 return [x/v[3] for x in v[:3]]
def point(m,v):return xyz(mat(m,[*v,1]))
def sub(a,b):return [a[i]-b[i] for i in range(3)]
def add(a,b):return [a[i]+b[i] for i in range(3)]
def mul(a,v):return [x*v for x in a]
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
def norm(a):
 d=math.sqrt(dot(a,a));assert d>0
 return mul(a,1/d)
def project(cam,p):
 # camera inverse is independently generated from the orthonormal world basis.
 m=cam['matrix'];d=sub(p,m[12:15]);local=[dot(d,m[i:i+3]) for i in (0,4,8)]
 q=xyz(mat(cam['projection'],[*local,1]));b=cam['rect'];return [b['x']+(q[0]+1)*b['width']/2,b['y']+(1-q[1])*b['height']/2,q[2]]
def ray(cam,x,y):
 b=cam['rect'];q=[2*(x-b['x'])/b['width']-1,1-2*(y-b['y'])/b['height'],.5];p=point(cam['matrix'],point(cam['inverse'],q));o=cam['matrix'][12:15];return o,norm(sub(p,o))
def triangle(o,d,a,b,c,side):
 if side==1:b,c=c,b
 e1=sub(b,a);e2=sub(c,a);p=cross(d,e2);det=dot(e1,p)
 if (side==2 and abs(det)<1e-12) or (side!=2 and det<=1e-12):return None
 t=sub(o,a);u=dot(t,p)/det
 if not 0<=u<=1:return None
 q=cross(t,e1);v=dot(d,q)/det
 if v<0 or u+v>1:return None
 z=dot(e2,q)/det
 return z if z>=0 else None
def local_bounds_hit(o,d,positions):
 # Conservative slab rejection only; exact triangle oracle remains
 # authoritative, including side and stable source primitive order.
 lo=0.;hi=math.inf
 for k in range(3):
  v=positions[k::3];a,b=min(v)-1e-10,max(v)+1e-10
  if abs(d[k])<1e-15:
   if not a<=o[k]<=b:return False
   continue
  u,w=(a-o[k])/d[k],(b-o[k])/d[k];lo=max(lo,min(u,w));hi=min(hi,max(u,w))
  if hi<lo:return False
 return True
def nearest(cam,g,x,y,documentary=False):
 o,d=ray(cam,x,y);hits=[]
 for j,m in enumerate(g['meshes']):
  if not m['visible'] or not m.get('ancestorVisible',True) or documentary and m.get('glazing')is True:continue
  assert m['itemSize']==3 and m['side'] in (0,1,2)
  local=point(m['inverse'],o);di=mat(m['inverse'],[*d,0])[:3]
  if not local_bounds_hit(local,di,m['position']):continue
  points=[m['position'][i:i+3] for i in range(0,len(m['position']),3)];idx=m['index'] if m['index'] is not None else list(range(len(points)))
  for i in range(0,len(idx),3):
   t=triangle(local,di,*(points[idx[i+k]] for k in range(3)),m['side'])
   if t is not None:hits.append((t,j,i//3))
 if not hits:return None
 t,j,i=min(hits);m=g['meshes'][j];return {'mesh':j,'primitive':i,'name':m['name'],'uuid':m['uuid'],'distance':t,'world':add(o,mul(d,t))}
def nearest_documentary(cam,g,x,y):return nearest(cam,g,x,y,documentary=True)
def locate(cam,g,names,documentary=False):
 # Candidate projected triangle interior (not edge or mesh name as a ray).
 # The retained nearest-ray proof includes the actual foreground hit.
 b=cam['rect'];wanted=set(names)
 for m in g['meshes']:
  if not m['visible'] or not m.get('ancestorVisible',True) or documentary and m.get('glazing')is True or m['name'] not in wanted:continue
  pts=[m['position'][i:i+3] for i in range(0,len(m['position']),3)];idx=m['index'] if m['index'] is not None else list(range(len(pts)))
  center=[sum(p[i] for p in pts)/len(pts) for i in range(3)]
  candidates=[center]+[[(pts[idx[i]][j]+pts[idx[i+1]][j]+pts[idx[i+2]][j])/3 for j in range(3)]for i in range(0,len(idx),3)]
  for local in candidates:
   p=project(cam,point(m['matrix'],local));x,y,z=p
   if not (b['x']+2<x<b['right']-2 and b['y']+2<y<b['bottom']-2 and -1<z<1):continue
   # CDP/mouse may quantize CSS pixels; use integer coordinates before proof.
   x,y=round(x),round(y);hit=nearest(cam,g,x,y,documentary=documentary)
   if hit and hit['name'] in wanted:return {'x':x,'y':y,'hit':hit}
 raise AssertionError('No independently visible source target '+repr(names))
def source_visible_part_point(cam,meshes,selected):
 # Independently derive exact source's documented label placement,
 # preserving logical component owner Map iteration order (not a native
 # claimed visible target). Each source primitive world box is the
 # transformed local geometry bounding box, including all eight corners.
 picked=[m for m in meshes if m['owner']==selected and m['visible']and m['ancestorVisible']]
 picked.sort(key=lambda m:m['ownerOrder'])
 b=cam['rect']
 for m in picked:
  local=[m['position'][k::3]for k in range(3)];lo=[min(v)for v in local];hi=[max(v)for v in local]
  world=[point(m['matrix'],[x,y,z])for x in(lo[0],hi[0])for y in(lo[1],hi[1])for z in(lo[2],hi[2])]
  L=[min(v[k]for v in world)for k in range(3)];H=[max(v[k]for v in world)for k in range(3)];center=[(x+y)/2 for x,y in zip(L,H)];size=[y-x for x,y in zip(L,H)]
  candidates=[center]+[[center[0]+size[0]*dx,center[1]+size[1]*dy,center[2]+size[2]*dz]for dx in(-.38,.38)for dy in(-.38,.38)for dz in(-.38,.38)]
  for p in candidates:
   X,Y,depth=project(cam,p);nx=2*(X-b['x'])/b['width']-1;ny=1-2*(Y-b['y'])/b['height']
   if not all(math.isfinite(v)for v in (nx,ny,depth))or abs(nx)>.88 or abs(ny)>.80 or abs(depth)>1:continue
   hit=nearest(cam,dict(meshes=meshes),X,Y,documentary=True)
   if hit and meshes[hit['mesh']]['owner']==selected:
    u,v,d=project(cam,hit['world']);nx2=2*(u-b['x'])/b['width']-1;ny2=1-2*(v-b['y'])/b['height']
    if abs(nx2)<.90 and abs(ny2)<.82 and abs(d)<=1:return hit['world']
 return None

if __name__=='__main__':
 assert triangle([0,0,1],[0,0,-1],[-1,-1,0],[1,-1,0],[0,1,0],0)==1
 assert triangle([0,0,1],[0,0,-1],[-1,-1,0],[0,1,0],[1,-1,0],0) is None
 assert triangle([2,0,1],[0,0,-1],[-1,-1,0],[1,-1,0],[0,1,0],2) is None
 assert triangle([0,0,-1],[0,0,1],[-1,-1,0],[1,-1,0],[0,1,0],1)==1
 # A camera at z=2 looking down its negative z axis, with a symmetric
 # perspective projection/inverse and a 100x100 native CSS rectangle.
 near,far=.1,10
 m=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,2,1]
 proj=[1,0,0,0,0,1,0,0,0,0,-(far+near)/(far-near),-1,0,0,-2*near*far/(far-near),0]
 inv=[1,0,0,0,0,1,0,0,0,0,0,-(far-near)/(2*near*far),0,0,-1,(far+near)/(2*near*far)]
 cam=dict(matrix=m,projection=proj,inverse=inv,rect=dict(x=0,y=0,width=100,height=100,right=100,bottom=100))
 eye,d=ray(cam,50,50);assert eye==[0,0,2] and d==[0,0,-1]
 assert project(cam,[0,0,0])[:2]==[50,50]
 def mesh(name,z,visible=True):
  x=m.copy();x[14]=z;xi=m.copy();xi[14]=-z
  return dict(name=name,uuid=name,matrix=x,inverse=xi,visible=visible,itemSize=3,side=0,position=[-1,-1,0,1,-1,0,0,1,0],index=[0,1,2])
 rows=[mesh('target',0),mesh('passive foreground',.5)]
 g=dict(meshes=rows)
 q=nearest(cam,g,50,50);assert q['name']=='passive foreground' and q['distance']==1.5
 try:locate(cam,g,['target'])
 except AssertionError:pass
 else:raise AssertionError('nearest foreground must not be skipped')
 rows[1]['visible']=False;q=nearest(cam,g,50,50);assert q['name']=='target' and q['distance']==2
 assert locate(cam,g,['target'])['hit']['uuid']=='target'
 assert nearest(cam,g,99,1) is None
 rows[0]['side']=1;assert nearest(cam,g,50,50) is None
 # Parent-hidden descendants cannot count as source foreground; own visibility
 # remains unchanged and explicit in the geometry witness.
 rows[0]['side']=0;rows[1]['visible']=True;rows[1]['ancestorVisible']=False
 assert nearest(cam,g,50,50)['name']=='target'
 try:locate(cam,g,['passive foreground'])
 except AssertionError:pass
 else:raise AssertionError('ancestor-hidden owner must not become pickable')
 rows[1]['ancestorVisible']=True;assert nearest(cam,g,50,50)['name']=='passive foreground'
 # Original transparent geometry remains a visual foreground in raster
 # comparisons; only exact documented pass-through glazing is ignored
 # for the separate documentary native gesture. Non-glazing BLEND
 # surfaces must never receive this exception.
 rows[1]['glazing']=True;rows[1]['transparent']=True
 assert nearest(cam,g,50,50)['name']=='passive foreground'
 assert nearest_documentary(cam,g,50,50)['name']=='target'
 assert locate(cam,g,['target'],documentary=True)['hit']['name']=='target'
 rows[1]['glazing']=False
 assert nearest_documentary(cam,g,50,50)['name']=='passive foreground'
 try:locate(cam,g,['target'],documentary=True)
 except AssertionError:pass
 else:raise AssertionError('non-glazing transparent owner may not be skipped')
 # Native label anchor uses source owner order and physical foreground, not
 # a selected node center or a hidden mesh.
 rows[0].update(owner='one',ownerOrder=1,ancestorVisible=True,uuid='target');rows[1].update(owner='two',ownerOrder=0,ancestorVisible=True,uuid='passive foreground')
 assert source_visible_part_point(cam,rows,'two')==[0.,0.,.5]
 assert source_visible_part_point(cam,rows,'one')is None
 rows[1]['ancestorVisible']=False
 assert source_visible_part_point(cam,rows,'one')==[0.,0.,0.]
 assert source_visible_part_point(cam,rows,'missing')is None
 print('ray 15 positive/9 negative')
