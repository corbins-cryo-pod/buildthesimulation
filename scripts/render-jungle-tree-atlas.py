"""Bake paired, perpendicular views of eleven tropical growth forms into the forest GLB's UV layout."""
import io
import json
import math
import random
import struct
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
TILE = 280
TAU = math.tau
GOLD = math.pi * (3 - math.sqrt(5))

# Crown width, branching height, vertical crown depth, leaf RGB.
BROADLEAVES = {
    'kapok': (.43, .51, .18, (54, 94, 62)),
    'rain tree': (.49, .30, .18, (59, 95, 53)),
    'laurel': (.31, .23, .39, (49, 84, 61)),
    'strangler fig': (.43, .35, .27, (47, 85, 50)),
    'tiered almond': (.41, .26, .34, (70, 94, 47)),
    'columnar emergent': (.28, .53, .27, (45, 87, 68)),
    'umbrella tree': (.45, .37, .21, (65, 101, 53)),
}
FORMS = ['rain tree','laurel','feather palm','tiered almond','strangler fig','kapok',
         'fan palm','columnar emergent','umbrella tree','arching palm','kapok']


def pigment(base, light):
    return tuple(max(0, min(255, int(c * light))) for c in base)


def broadleaf(kind, rng, wood, leaf):
    radius, fork, relief, hue = BROADLEAVES[kind]
    lean = rng.uniform(-.043,.043)
    root = (0, .018, 0)
    elbow = (lean*.6, fork*.64, -.015)
    crotch = (lean, fork, .01)
    wood(root, elbow, .041, .019)
    wood(elbow, crotch, .019, .012)
    for j in range(5):
        a = j*TAU/5 + rng.uniform(-.25,.25)
        foot = (.09*math.cos(a),.013,.09*math.sin(a))
        wood(foot,(lean*.22,.145,0),.014,.012)
    phase = rng.random()*TAU
    for j in range(15):
        a = phase + j*GOLD
        t = j/14
        r = radius * (.87-.64*t) * rng.uniform(.80,1.12)
        y = .915 - (1-t)*relief + .055*math.sin(2*a+phase)*(1-t)
        if kind in ('laurel','umbrella tree','strangler fig') and j<5:
            y -= .09 + .065*math.cos(a)**2
        if kind=='rain tree':
            y += .047*math.sin(a+.6)
        if kind == 'tiered almond':
            y = .53 + (j//4)*.12 + rng.uniform(-.012,.012)
        join = (lean+.018*math.sin(a), fork+(y-fork)*(.15+.50*t), .01)
        if j == 0:
            wood(crotch,(lean,.84,.01),.012,.004)
        knee = (lean+.56*r*math.cos(a-.08), .54*join[1]+.46*y, .56*r*math.sin(a))
        tip = (lean+r*math.cos(a),y,r*math.sin(a))
        wood(join,knee,.012*(1-.46*t),.006)
        wood(knee,tip,.006,.002)
        if kind == 'strangler fig' and j%2==0:
            l = (knee[0]+.012,j%2*.27+.016,knee[2])
            wood(l,knee,.004,.003)
        for side in [-1,0,1]:
            sprig = (tip[0]+side*.066*math.sin(a),y+.035*(1-abs(side)),tip[2]-side*.066*math.cos(a))
            wood(knee,sprig,.004,.0018)
            w = (.086+.063*rng.random())*(.88+.12*math.sin(a))
            h = (.055+.036*rng.random())*(.64 if kind=='tiered almond' else 1)
            # A cloud of individually oriented leaves breaks up the rim and
            # leaves glimpses of supporting branches through the crown.
            for _ in range(round(230*w*h/.011)):
                theta=rng.random()*TAU
                ny=rng.uniform(-1,1)
                side_radius=math.sqrt(1-ny*ny)
                nx,nz=side_radius*math.cos(theta),side_radius*math.sin(theta)
                jitter=rng.uniform(.82,1.04)*(1+.11*math.sin(3*theta+j))
                x=sprig[0]+w*nx*jitter
                z=sprig[2]+w*nz*jitter
                height=sprig[1]+h*ny*jitter+.012*math.sin(4*theta+j)
                sun=.48*ny-.35*nx+.13*nz
                crown_light=.33*ny-.22*nx-.30*(1-t)-.14*math.sin(a)
                tone=.77+.51*sun+.32*height+.45*crown_light+rng.uniform(-.16,.19)
                leaf((x,height,z),rng.uniform(.005,.014),rng.uniform(.003,.009),pigment(hue,tone))


def palm(kind, rng, wood, polygon):
    fan=kind=='fan palm'
    arc=.16 if kind=='arching palm' else .055
    top=(arc,.80,arc*.13)
    last=(0,.013,0)
    for j in range(1,9):
        t=j/8
        end=(arc*t*t,.013+(top[1]-.013)*t,top[2]*t)
        wood(last,end,.017-.009*(j-1)/8,.017-.009*t)
        last=end
    phase=rng.random()*TAU
    for j in range(18):
        a=phase+j*GOLD
        age=j/17
        reach=.16+.29*age
        sag=.08+.34*age
        light=rng.uniform(.72,1.16)
        def spine(t):
            return (top[0]+reach*t*math.cos(a),top[1]+.20*math.sin(t*2.1)-sag*t*t,
                    top[2]+reach*t*math.sin(a))
        stalk=.57 if fan else 1
        for k in range(6):
            wood(spine(stalk*k/6),spine(stalk*(k+1)/6),.0032*(1-k/7),.0025*(1-k/7))
        if fan:
            base=spine(stalk)
            def ray(theta, length, fold):
                along=length*math.cos(theta)
                across=length*math.sin(theta)
                tilt=.22+.62*age
                return (base[0]+tilt*along*math.cos(a)-across*math.sin(a),
                        base[1]+along*(.77-.55*age)-fold,
                        base[2]+tilt*along*math.sin(a)+across*math.cos(a))
            for k in range(22):
                t=-1.39+k*.126
                length=.17+.022*math.cos(4*t+a)
                left=ray(t,length*.76,.018)
                tip=ray(t+.060,length,.013)
                right=ray(t+.126,length*.76,.018)
                polygon([base,left,tip],pigment((58,110,80),light*.83))
                polygon([base,tip,right],pigment((71,121,89),light*1.04))
            continue
        count=23
        for k in range(count):
            t=(k+.6)/count
            for side in [-1,1]:
                base=spine(t)
                yaw=a+side*(.98-.36*t)
                l=.021+.118*math.sin(math.pi*t)**.70
                dx,dz=math.cos(yaw)*l,math.sin(yaw)*l
                w=.0065
                rise=.021-.08*age
                mid=(base[0]+.52*dx,base[1]+rise*.62,base[2]+.52*dz)
                tip=(base[0]+dx,base[1]+rise-.035,base[2]+dz)
                def edge(sign):
                    return (mid[0]-math.sin(yaw)*w*sign,mid[1]-.009,mid[2]+math.cos(yaw)*w*sign)
                green=(52,94,61)
                polygon([base,edge(1),tip,mid],pigment(green,light*1.11))
                polygon([base,mid,tip,edge(-1)],pigment(green,light*.81))


def draw_pair(kind, seed):
    shapes=[]
    def wood(base, tip, width, end_width):
        shapes.append(('wood',(base,tip),(width,end_width),(76,52,36)))
    def leaf(center, w, h, color):
        shapes.append(('leaf',(center,),(w,h),color))
    def polygon(points, color):
        shapes.append(('polygon',points,(),color))
    rng=random.Random(seed)
    if kind in BROADLEAVES:
        broadleaf(kind,rng,wood,leaf)
    else:
        palm(kind,rng,wood,polygon)
    result=[]
    for axis in [0,2]:
        depth=2-axis
        def project(p):
            return (TILE*(.5+p[axis]*.93),TILE*(1-p[1]*.985))
        im=Image.new('RGBA',(TILE,TILE))
        draw=ImageDraw.Draw(im)
        for form,pts,width,c in sorted(shapes,key=lambda s:sum(p[depth] for p in s[1])/len(s[1])):
            if form=='leaf':
                x,y=project(pts[0])
                w,h=[n*TILE for n in width]
                draw.polygon([(x-w,y+h*.24),(x-w*.28,y-h),(x+w,y-h*.3),(x+w*.36,y+h)],fill=c)
            elif form=='wood':
                (x,y),(u,v)=map(project,pts)
                w,b=[n*TILE for n in width]
                length=math.hypot(u-x,v-y) or 1
                nx,ny=(v-y)/length,(x-u)/length
                draw.polygon([(x+nx*w,y+ny*w),(u+nx*b,v+ny*b),(u-nx*b,v-ny*b),(x-nx*w,y-ny*w)],fill=c)
                draw.line([(x+nx*w*.38,y+ny*w*.38),(u+nx*b*.38,v+ny*b*.38)],fill=pigment(c,1.24),width=1)
            else:
                draw.polygon([project(p) for p in pts],fill=c)
        result.append(im)
    return result


def main():
    # The last two UV tiles supply a precisely grounded landmark in the north
    # forest. Carry those original illustrations through at their original coordinates.
    glb=(ROOT/'public/models/crystal-palace-vr/forest.glb').read_bytes()
    size=struct.unpack_from('<I',glb,12)[0]
    doc=json.loads(glb[20:20+size])
    view=doc['bufferViews'][doc['images'][0]['bufferView']]
    start=28+size+view['byteOffset']
    atlas=Image.open(io.BytesIO(glb[start:start+view['byteLength']])).convert('RGBA')
    assert atlas.size==(8*TILE,3*TILE)
    # Keep the landmark's alpha edge and UVs. Stain its pale baked bark to
    # match the new canopy, leaving the green leaf pigment alone.
    for y in range(2*TILE,3*TILE):
        for x in range(6*TILE,8*TILE):
            r,g,b,a=atlas.getpixel((x,y))
            if a and g<1.18*r:
                atlas.putpixel((x,y),(int(r*.65),int(g*.46),int(b*.34),a))
    for pair,kind in enumerate(FORMS):
        for side,tile in enumerate(draw_pair(kind,6083+pair*7927)):
            i=2*pair+side
            atlas.paste(tile,((i%8)*TILE,(i//8)*TILE))
    atlas.save(ROOT/'src/assets/jungle-canopy.webp',lossless=True,method=6)


if __name__=='__main__':
    main()
