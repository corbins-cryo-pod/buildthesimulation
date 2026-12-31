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
def nearest(cam,g,x,y):
 o,d=ray(cam,x,y);hits=[]
 for j,m in enumerate(g['meshes']):
  if not m['visible']:continue
  assert m['itemSize']==3 and m['side'] in (0,1,2)
  local=point(m['inverse'],o);di=mat(m['inverse'],[*d,0])[:3];points=[m['position'][i:i+3] for i in range(0,len(m['position']),3)];idx=m['index'] if m['index'] is not None else list(range(len(points)))
  for i in range(0,len(idx),3):
   t=triangle(local,di,*(points[idx[i+k]] for k in range(3)),m['side'])
   if t is not None:hits.append((t,j,i//3))
 if not hits:return None
 t,j,i=min(hits);m=g['meshes'][j];return {'mesh':j,'primitive':i,'name':m['name'],'uuid':m['uuid'],'distance':t,'world':add(o,mul(d,t))}
def locate(cam,g,names):
 # Candidate projected triangle interior (not edge or mesh name as a ray).
 # The retained nearest-ray proof includes the actual foreground hit.
 b=cam['rect'];wanted=set(names)
 for m in g['meshes']:
  if not m['visible'] or m['name'] not in wanted:continue
  pts=[m['position'][i:i+3] for i in range(0,len(m['position']),3)];idx=m['index'] if m['index'] is not None else list(range(len(pts)))
  center=[sum(p[i] for p in pts)/len(pts) for i in range(3)]
  candidates=[center]+[[(pts[idx[i]][j]+pts[idx[i+1]][j]+pts[idx[i+2]][j])/3 for j in range(3)]for i in range(0,len(idx),3)]
  for local in candidates:
   p=project(cam,point(m['matrix'],local));x,y,z=p
   if not (b['x']+2<x<b['right']-2 and b['y']+2<y<b['bottom']-2 and -1<z<1):continue
   # CDP/mouse may quantize CSS pixels; use integer coordinates before proof.
   x,y=round(x),round(y);hit=nearest(cam,g,x,y)
   if hit and hit['name'] in wanted:return {'x':x,'y':y,'hit':hit}
 raise AssertionError('No independently visible source target '+repr(names))
if __name__=='__main__':
 assert triangle([0,0,1],[0,0,-1],[-1,-1,0],[1,-1,0],[0,1,0],0)==1
 assert triangle([0,0,1],[0,0,-1],[-1,-1,0],[0,1,0],[1,-1,0],0) is None
 assert triangle([2,0,1],[0,0,-1],[-1,-1,0],[1,-1,0],[0,1,0],2) is None
 assert triangle([0,0,-1],[0,0,1],[-1,-1,0],[1,-1,0],[0,1,0],1)==1
 print('ray 2 positive/2 negative')
