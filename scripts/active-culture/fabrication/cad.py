"""Matched front and back layout coordinates for ONE ribbon, repeated four times.
The bond-pad tail is a breakout study, not the assembled package. No mask polarity.
"""
from routes import design
from pathlib import Path
import csv,math,sys,io,struct,json,zipfile
from itertools import pairwise
names={1:'RIBBON_OUTLINE',10:'METAL_FRONT',11:'OPEN_FRONT',20:'METAL_BACK',21:'OPEN_BACK'}
def layers(d):
    if 'polygons'in d:
        yield from d['polygons']
        return
    yield 1,d['profile']
    for base in (10,20):
        for net in d['nets']:
            yield base,net['metal']
            yield base+1,net['opening']
            yield base+1,net['bond']
def real8(v):
    assert v>0
    e=64
    while v<1/16:e-=1;v*=16
    while v>=1:e+=1;v/=16
    return bytes([e])+round(v*2**56).to_bytes(7,'big')
def gds(d):
    buf=bytearray()
    def put(tag,data=b''):
        if len(data)%2:data+=b'\0'
        buf.extend(struct.pack('>HH',len(data)+4,tag)+data)
    date=struct.pack('>12h',*([2026,12,14,0,0,0]*2))
    put(0x0002,struct.pack('>H',600));put(0x0102,date);put(0x0206,b'RIBBON')
    put(0x0305,real8(.0005)+real8(5e-10))
    put(0x0502,date);put(0x0606,f"RIBBON_{d['budget']}".encode())
    for layer,pts in layers(d):
        put(0x0800);put(0x0d02,struct.pack('>h',layer));put(0x0e02,b'\0\0')
        put(0x1003,b''.join(struct.pack('>ii',round(x*2000),round(y*2000))for x,y in pts+[pts[0]]));put(0x1100)
    put(0x0700);put(0x0400)
    # Read records back, compare physical coordinates to the polygons, not just byte counts.
    idx=0;read=[]
    while idx<len(buf):
        n,tag=struct.unpack_from('>HH',buf,idx);data=buf[idx+4:idx+n];idx+=n
        if tag==0x0305:
            for q,t in [(data[:8],.0005),(data[8:],5e-10)]:
                assert abs(int.from_bytes(q[1:],'big')/2**56*16.**(q[0]-64)/t-1)<1e-12
        if tag==0x0d02:k=int.from_bytes(data,'big')
        if tag==0x1003:
            vertices=[[x/2000,y/2000] for x,y in struct.iter_unpack('>ii',data)]
            assert vertices[-1]==vertices[0]
            read.append((k,vertices[:-1]))
    assert idx==len(buf) and read==list(layers(d))
    return bytes(buf)
def dxf(d):
    import ezdxf
    doc=ezdxf.new('R2010',units=13)
    for i,k in names.items():doc.layers.add(k,color={1:7,10:2,11:1,20:4,21:6}[i])
    model=doc.modelspace()
    for layer,p in layers(d):model.add_lwpolyline(p,close=True,dxfattribs={'layer':names[layer]})
    stream=io.StringIO();doc.write(stream)
    other=ezdxf.read(io.StringIO(stream.getvalue()))
    assert other.units==13 and not other.audit().has_errors
    assert len(other.modelspace())==len(list(layers(d)))
    for e,(layer,p)in zip(other.modelspace(),layers(d)):
        assert e.closed and e.dxf.layer==names[layer]and [list(x)for x in e.get_points('xy')]==p
    return stream.getvalue()
def area(p):return abs(sum(a*d-b*c for (a,b),(c,d) in pairwise(p+[p[0]])))/2
def solid(d,file):
    import cadquery as cq
    def wire(p,z):return cq.Wire.makePolygon([(x/1000,y/1000,z/1000)for x,y in p],close=True)
    def prism(p,z,t,cut=()):
        a=cq.Solid.extrudeLinear(wire(p,z),[wire(v,z)for v in cut],cq.Vector(0,0,t/1000))
        assert a.isValid()
        assert math.isclose(a.Volume()*1e9,(area(p)-sum(area(v)for v in cut))*t,rel_tol=1e-6)
        return a
    assembly=cq.Assembly(name='Film_'+str(d['budget']))
    pg=cq.Color(.25,.48,.55,.6);au=cq.Color(.89,.61,.19)
    P=d['profile']
    metal=[n['metal']for n in d['nets']]
    windows=[n[k]for n in d['nets']for k in ['opening','bond']]
    assembly.add(prism(P,.95,3.1),name='Core',color=pg)
    for side,z,cap in [('Front',4.05,4.25),('Back',.75,0.)]:
        assembly.add(prism(P,cap,.75,windows),name=side+'_overcoat',color=pg)
        assembly.add(prism(P,z,.2,metal),name=side+'_fill',color=pg)
        for i,m in enumerate(metal):assembly.add(prism(m,z,.2),name=f'{side}_{i+1:02d}',color=au)
    assembly.export(str(file))
    obj=cq.importers.importStep(str(file)).val()
    solids=obj.Solids();assert len(solids)==5+2*d['n'] and obj.isValid()
    assert math.isclose(sum(s.Volume()for s in solids)*1e9,area(P)*5-1.5*sum(area(v)for v in windows),rel_tol=1e-5)
    bb=obj.BoundingBox()
    assert abs(bb.zlen-.005)<1.e-6 and abs(bb.ylen-2.44)<1.e-6
    print('STEP',file.name,len(solids),bb.xlen,bb.ylen,bb.zlen,flush=True)
def build(dst,step=True):
    dst.mkdir(exist_ok=True,parents=True)
    out=io.StringIO();w=csv.writer(out)
    w.writerow(['sites_array','support_1based','face','site_on_face_1based','source_index_zero_based','x_um','y_um','depth_um','trace_center_x_um','bond_x_um','nominal_line_um','squares','ohms_at_0.20_per_square'])
    for n in [32,64,128,256]:
        d=design(n);name=f'Ribbon-{n}'
        (dst/(name+'.gds')).write_bytes(gds(d))
        (dst/(name+'.dxf')).write_text(dxf(d))
        for face in (0,1):
            for i,(x,y) in enumerate([(125,250),(375,250),(250,125),(250,375)]):
                s=2.5 if face else -2.5
                for t in d['nets']:
                    j=32*(i+4*face)+int((t['z']-85)/10)
                    w.writerow([n,i+1,'back'if face else 'front',t['id'],j,x+s*(i>=2),y+s*(i<2),t['z'],t['x'],t['bondX'],t['width'],t['squares'],round(t['squares']*.2,2)])
        print('LAYOUT',n,len(list(layers(d))),flush=True)
        if step:solid(d,dst/(name+'.step'))
    (dst/'contact-map.csv').write_text(out.getvalue())
if __name__=='__main__':build(Path(sys.argv[1]))
