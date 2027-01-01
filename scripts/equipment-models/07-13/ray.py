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
def triangle_details(o,d,a,b,c,side):
 if side==1:b,c=c,b
 e1=sub(b,a);e2=sub(c,a);p=cross(d,e2);det=dot(e1,p)
 if (side==2 and abs(det)<1e-12) or (side!=2 and det<=1e-12):return None
 t=sub(o,a);u=dot(t,p)/det
 if not 0<=u<=1:return None
 q=cross(t,e1);v=dot(d,q)/det
 if v<0 or u+v>1:return None
 z=dot(e2,q)/det
 return (z,u,v) if z>=0 else None
def triangle(o,d,a,b,c,side):
 hit=triangle_details(o,d,a,b,c,side);return hit[0]if hit is not None else None
def nearest(cam,g,x,y):
 o,d=ray(cam,x,y);hits=[]
 for j,m in enumerate(g['meshes']):
  if not m['visible']:continue
  assert m['itemSize']==3 and m['side'] in (0,1,2)
  local=point(m['inverse'],o);di=mat(m['inverse'],[*d,0])[:3];points=[m['position'][i:i+3] for i in range(0,len(m['position']),3)];idx=m['index'] if m['index'] is not None else list(range(len(points)))
  for i in range(0,len(idx),3):
   t=triangle_details(local,di,*(points[idx[i+k]] for k in range(3)),m['side'])
   if t is not None:hits.append((t[0],j,i//3,t[1],t[2]))
 if not hits:return None
 hits.sort();t,j,i,u,v=hits[0];m=g['meshes'][j];return {'mesh':j,'primitive':i,'name':m['name'],'uuid':m['uuid'],'distance':t,'world':add(o,mul(d,t)),'barycentric':[1-u-v,u,v],'gap':hits[1][0]-t if len(hits)>1 else None}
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
   if hit and hit['name'] in wanted and min(hit['barycentric'])>.005 and (hit['gap'] is None or hit['gap']>1e-8):return {'x':x,'y':y,'hit':hit}
 raise AssertionError('No independently visible source target '+repr(names))
def poster_points(cam,g):
 # Sample the exact independently reconstructed source plane, then verify
 # the actual nearest foreground triangle at native compositor pixel centers.
 rows=[];seen=set();m=next((m for m in g['meshes']if m['name']=='Independent original poster rendering'and m['visible']),None)
 if m is None:return rows
 pts=[m['position'][i:i+3]for i in range(0,len(m['position']),3)];lo=[min(v[i]for v in pts)for i in range(3)];hi=[max(v[i]for v in pts)for i in range(3)];b=cam['rect']
 for iy in range(1,8):
  for ix in range(1,8):
   local=[lo[0]+(hi[0]-lo[0])*ix/8,lo[1]+(hi[1]-lo[1])*iy/8,(lo[2]+hi[2])/2];q=project(cam,point(m['matrix'],local));x,y=math.floor(q[0]),math.floor(q[1])
   if (x,y)in seen or not (b['x']+1<x<b['right']-1 and b['y']+1<y<b['bottom']-1):continue
   h=nearest(cam,g,x+.5,y+.5)
   if not h or h['uuid']!=m['uuid']:continue
   idx=m['index']if m['index']is not None else list(range(len(pts)));v=idx[3*h['primitive']:3*h['primitive']+3];uv=[sum(h['barycentric'][j]*m['uv'][v[j]*2+k]for j in range(3))for k in range(2)]
   seen.add((x,y));rows.append(dict(x=x,y=y,uv=uv))
 return rows
if __name__=='__main__':
 assert triangle([0,0,1],[0,0,-1],[-1,-1,0],[1,-1,0],[0,1,0],0)==1
 assert triangle([0,0,1],[0,0,-1],[-1,-1,0],[0,1,0],[1,-1,0],0) is None
 assert triangle([2,0,1],[0,0,-1],[-1,-1,0],[1,-1,0],[0,1,0],2) is None
 assert triangle([0,0,-1],[0,0,1],[-1,-1,0],[1,-1,0],[0,1,0],1)==1
 n=.1;f=10;A=-(f+n)/(f-n);B=-2*f*n/(f-n);I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];W=I[:];W[14]=1;cam={'rect':{'x':0,'y':0,'width':200,'height':200,'right':200,'bottom':200},'matrix':W,'projection':[1,0,0,0,0,1,0,0,0,0,A,-1,0,0,B,0],'inverse':[1,0,0,0,0,1,0,0,0,0,0,1/B,0,0,-1,A/B]};g={'meshes':[{'visible':True,'itemSize':3,'side':0,'matrix':I,'inverse':I,'position':[-.5,-.5,0,.5,-.5,0,0,.5,0],'index':[0,1,2],'name':'owner','uuid':'1'}]};hit=locate(cam,g,['owner']);assert hit['hit']['uuid']=='1'and min(hit['hit']['barycentric'])>.005;assert nearest(cam,g,0,0) is None
 try:locate(cam,g,['unowned'])
 except AssertionError:pass
 else:raise AssertionError('unowned source ray admitted')
 print('ray 3 positive/4 negative')
