"""Build and audit a single repeated ribbon, with a lead on the same face as each site.
C API of GEOS is used so that polygon tests run on the exported coordinates.
"""
from pathlib import Path
from itertools import combinations
import ctypes as ct,ctypes.util,math,json,sys
from functools import lru_cache
V=ct.c_void_p;D=ct.c_double;I=ct.c_int;B=ct.c_byte
geos=ct.CDLL(ctypes.util.find_library('geos_c')or'libgeos_c.so')
def fn(name,args,out):
    call=getattr(geos,name);call.argtypes=args;call.restype=out
    return call
fn('initGEOS',[V,V],None)(None,None)
load=fn('GEOSGeomFromWKT',[ct.c_char_p],V)
release=fn('GEOSGeom_destroy',[V],None)
boundary=fn('GEOSBoundary',[V],V)
buffer=fn('GEOSBuffer',[V,D,I],V)
distance=fn('GEOSDistance',[V,V,ct.POINTER(D)],I)
valid=fn('GEOSisValid',[V],B)
contains=fn('GEOSContains',[V,V],B)
kind=fn('GEOSGeomTypeId',[V],I)
def shape(p):
    w='POLYGON(('+','.join(f'{x} {y}'for x,y in p+[p[0]])+'))'
    obj=load(w.encode());assert obj and valid(obj)==1
    return obj
def gap(a,b):
    v=D();assert distance(a,b,ct.byref(v))==1
    return v.value
def rect(x,y,w,h):
    return [[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]]
def width_clearance(g,maximum):
    # A single surviving component after erosion must connect both large pads.
    lo,hi=0.,maximum+0.01
    for _ in range(20):
        mid=(lo+hi)/2
        e=buffer(g,-mid/2,12);assert e
        connected=kind(e)==3
        release(e)
        if connected:lo=mid
        else:hi=mid
    return lo
def trace(j,n):
    # Each side of the centered 6.5 um pad has 8 um after an edge reserve.
    m=n//2; pitch=8/m;w=round(.47*pitch,5);lane=j//2;side=1 if j%2 else -1
    d=75+(j+1)*320/n
    hi=3.25+pitch*(lane+1);lo=hi-w
    x=(hi+lo)/2;end=50*(lane+.5);r=3.25;t=-d
    # Widen across the 1800 um fan. One closed metal polygon per net.
    pts=[[-r,t-4.25],[r,t-4.25],[r,t-w/2],[hi,t-w/2],[hi,25],
         [end+2,1825],[end+2,1870],[end+17,1870],[end+17,1930],
         [end-17,1930],[end-17,1870],[end-2,1870],[end-2,1825],
         [lo,25],[lo,t+w/2],[r,t+w/2],[r,t+4.25],[-r,t+4.25]]
    metal=[[round(side*a,4),round(b,4)]for a,b in pts]
    assert all(abs(u*2000-round(u*2000))<1e-6 for p in metal for u in p)
    # Centreline square count. Normal width of a sloped lead is smaller
    # than its horizontal extent, so include both length and projection.
    squares_shank=(25+d+x-r)/w
    squares_fan=(1800**2+(end-x)**2)/1800*math.log(4/w)/(4-w)+45/4
    return dict(id=j+1,x=round(side*x,5),z=d,bondX=side*end,width=w,
                squares=round(squares_shank+squares_fan,3),shaftSquares=round(squares_shank,3),
                metal=metal,opening=rect(0,t,5,7),bond=rect(side*end,1900,26,50))
@lru_cache(None)
def design(budget):
    n=budget//8
    assert n in [4,8,16,32]
    nets=[trace(j,n)for j in range(n)]
    x=25*n+5
    profile=[[-12.5,25],[-12.5,-400],[0,-450],[12.5,-400],[12.5,25],[x,1825],[x,1990],[-x,1990],[-x,1825]]
    solid=shape(profile);edge=boundary(solid)
    metals=[shape(net['metal'])for net in nets]
    minimum=100;cover=100;outside=100
    for a,n1 in zip(metals,nets):
        assert contains(solid,a)==1
        outside=min(outside,gap(a,edge))
        minimum=min(minimum,width_clearance(a,n1['width']))
        b=boundary(a)
        for key in ['opening','bond']:
            o=shape(n1[key]);assert contains(a,o)==1
            cover=min(cover,gap(b,o))
            release(o)
        release(b)
    sep,pair=min((gap(metals[i],metals[j]),[i+1,j+1])for i,j in combinations(range(n),2))
    for item in [solid,edge,*metals]:release(item)
    assert sep>0 and outside>1 and cover>=.7499 and minimum>nets[0]['width']*.9
    return dict(budget=budget,n=n,pitch=320/n,landingWidth=2*x,profile=profile,nets=nets,
           minWidth=math.floor(minimum*1e5)/1e5,space=round(sep,6),closest=pair,
           enclosure=round(cover,4),edge=round(outside,5),pairs=n*(n-1)//2)
if __name__=='__main__':
    entries=[design(n) for n in [32,64,128,256]]
    for e in entries:print(e['budget'],{k:v for k,v in e.items()if k not in ['profile','nets']}, max(x['squares']for x in e['nets']))
    Path(sys.argv[1]).write_text(json.dumps(entries,separators=(',',':'))+'\n')
