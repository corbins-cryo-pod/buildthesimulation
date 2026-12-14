"""A planar process monitor with four-terminal strips, combs and enclosure ladders."""
from cad import gds,dxf,design
from routes import rect,shape,contains,gap,release,boundary
from pathlib import Path
from itertools import combinations
import io,csv,zipfile,sys
def diagram(rows):
    svg=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="-210 -175 2220 1940" role="img" aria-labelledby="title desc">',
         '<title id="title">Test coupon for four contact budgets</title>',
         '<desc id="desc">Left to right, resistance strips, interleaved combs and offset opening arrays. The bottom strip is widest.</desc>',
         '<rect x="-210" y="-175" width="2220" height="1940" rx="26" fill="#07181f"/>']
    def label(x,y,v,size=42,col='#fffaed'):
        svg.append(f'<text x="{x}" y="{y}" font-family="monospace" font-size="{size}" text-anchor="middle" fill="{col}">{v}</text>')
    for x,t in [(-100,'SITES'),(400,'FOUR TERMINALS'),(1140,'COMBS'),(1630,'WINDOWS')]:label(x,-65,t,42,'#96deee')
    svg.append('<g transform="translate(0,1600) scale(1,-1)">')
    for layer,P in rows:
        a={1:'#123440',10:'#ffd180',11:'#72efc1'}[layer]
        pts=' '.join(f'{x},{y}'for x,y in P)
        svg.append(f'<polygon fill="{a}" points="{pts}"/>')
    svg.append('</g>')
    for i,k in enumerate([32,64,128,256]):
        y=1400-i*400
        label(-100,y+15,k,66,'#ffd180')
        label(400,y+72,'%.3f µm'%design(k)['minWidth'],36)
        for x,v in [(90,'+'),(710,'−')]:
            label(x,y-108,'F'+v,30,'#0d2129');label(x,y+130,'S'+v,30,'#0d2129')
        label(1140,y+150,'%.3f µm gap'%design(k)['space'],37)
        if i:svg.append(f'<path d="M0 {y+200}h1900" stroke="#395562" stroke-width="2"/>')
    label(210,1700,'METAL',40,'#ffd180');label(670,1700,'EXPOSURE',40,'#72efc1')
    label(1450,1700,'1.90 × 1.60 mm   /   FRONT',42,'#96deee')
    return '\n'.join(svg+['</svg>',''])
def monitor(dst):
    outline=rect(950,800,1900,1600);rows=[(1,outline)];all_metal=[]
    csvout=io.StringIO();w=csv.writer(csvout)
    w.writerow(['sites','row_y_um','strip_width_um','strip_gauge_um','comb_finger_width_um','comb_gap_um','strip_ideal_ohms_0.20_per_sq','terminal','x_um','y_um'])
    for i,k in enumerate([32,64,128,256]):
        d=design(k);y=200+i*400
        # Round the narrowest route and closest gap to a 1 nm grid.
        a=round(d['minWidth'],3);b=round(d['space'],3);h=a/2
        def fixed(P):return [[round(x,4),round(t+y,4)]for x,t in P]
        def add(m,holes):
            p=fixed(m);rows.append((10,p));metal=shape(p);all_metal.append(metal)
            edge=boundary(metal)
            for H in holes:
                p=fixed(H);rows.append((11,p));o=shape(p)
                assert contains(metal,o)and gap(o,edge)>=.44999
                release(o)
            release(edge)
            return metal
        def mark(name,x,z):w.writerow([k,y,a,400,a,b,round(80/a,3),name,x,y+z])
        # One continuous metal path with separate current and voltage arms.
        q=[(200,h),(200,124),(130,124),(130,160),(50,160),(50,80),(130,80),(130,116),(192,116)]
        # The inner and outer edges of each yoke continue across the midline.
        left=q+[(x,-z)for x,z in reversed(q)]
        strip=left+[(800-x,z)for x,z in reversed(left)]
        add(strip,[rect(x,z,60,60)for x in [90,710]for z in [-120,120]])
        for x,side in [(90,'+'),(710,'-')]:
            for z,label in [(120,'force'),(-120,'sense')]:mark(label+side,x,z)
        # Sixteen opposed pairs of interleaving fingers. Mirror and reverse
        # vertically to keep the nearest adjacent fingers one gap apart.
        comb=[(900,-40),(980,-40),(980,-5),(1030,-5),(1030,-100),(1040,-100)]
        for j in range(16):
            z=(2*j-15.5)*(a+b)
            comb.extend([(1040,z-h),(1230,z-h),(1230,z+h),(1040,z+h)])
        comb.extend([(1040,100),(1030,100),(1030,5),(980,5),(980,40),(900,40)])
        c1=add(comb,[rect(940,0,60,60)]);c2=add([(2280-x,-z)for x,z in comb],[rect(1340,0,60,60)])
        mark('comb left',940,0);mark('comb right',1340,0)
        assert abs(gap(c1,c2)-b)<1e-6
        # Three columns of deliberately shifted passivation windows.
        for x,dx in [(1510,-.3),(1630,0),(1750,.3)]:
            for j in range(-4,5):
                add(rect(x,j*10,6.5,8.5),[rect(x+dx,j*10+.3*((j+4)%3-1),5,7)])
    body=shape(outline)
    assert all(contains(body,m)for m in all_metal)
    assert min(gap(p,q)for p,q in combinations(all_metal,2))>=.24599
    for m in [body,*all_metal]:release(m)
    art=diagram(rows)
    (dst/'Monitor-map.svg').write_text(art)
    Path('public/models/cortex/validation/culture/fabrication/monitor.svg').write_text(art)
    coupon=dict(budget='MONITOR',polygons=rows)
    (dst/'Monitor.gds').write_bytes(gds(coupon))
    (dst/'Monitor.dxf').write_text(dxf(coupon))
    (dst/'Monitor-pins.csv').write_text(csvout.getvalue())
    print('MONITOR',len(rows),'polygons',len(all_metal),'separate conductors')
def package(dst,out):
    monitor(dst)
    readme="""# Polymer ribbon engineering drawings

Each Ribbon-N file describes one repeating ribbon of a four-ribbon array with N total channels. Each face has N / 8 separate conductors. The four tails are unassembled. These layouts are for process development and review only. They lack mask compensation, a qualified process stack, scribe and alignment features, connector and return integration, release details and foundry sign-off.

## Coordinates and layers

- Ribbon origin at the tissue surface. Local −Y goes toward the tip. The terminal row is at +1900 µm. Total length is 2440 µm. STEP uses mm. DXF and layout coordinates use µm. GDSII uses a 0.5 nm database unit and datatype 0.
- Layer 1 defines the outline. Layers 10 and 20 contain the front and back metal. Layers 11 and 21 contain their exposure windows. Each mask represents a geometric region with no prescribed resist polarity.
- Both faces use one common through-plane view. Toggle each face separately because the conductor patterns overlap in projection. Account for the actual flip axis and tool convention before making backside masks. Check registration after release.
- STEP includes a 3.10 µm core, 0.20 µm patterned conductors on both faces with dielectric fill, and two 0.75 µm covers cut through at the openings. It assumes a planarized stack. Missing layers include adhesion, diffusion barriers and electrode finish.
- contact-map.csv maps every local lead to the array coordinates and zero-based field indices for all four designs. Positive depth goes into tissue. Nominal sheet resistance is hypothetical.

## Monitor drawing

Monitor.gds and Monitor.dxf describe a separate 1900 × 1600 µm single-face coupon. Use Monitor-pins.csv for pad positions and labels. Monitor-map.svg is a labeled view of the layout, with F for force and S for sense. Zoom in to resolve individual comb fingers. Units are µm. Each row is a different process challenge. From bottom to top, the row centers at 200, 600, 1000 and 1400 correspond to 32, 64, 128 and 256 sites. The top row needs the finest process. Characterize both faces with equivalent witnesses.

- Left, four-terminal resistance strip. Force pads are above the row center, sense pads below. A 400 µm gauge at the rounded minimum path width connects two 8 µm end bars. Finite spreading and current crowding at these bars can bias the sheet estimate. Compare the nominal strip value against an independent sheet monitor.
- Middle, two isolated interdigitated combs. Each comb has 16 fingers. The strip width and closest gap reproduce the routed clearance estimates rounded to 1 nm. Check shorts and leakage separately. Inspect the actual outer fan-out and corners on the matching ribbon as well. The straight coupon cannot capture all process effects at transitions.
- Right, optical alignment targets at X = 1510, 1630 and 1750. Each column contains nine 6.5 × 8.5 metal islands at 10 µm pitch with 5 × 7 windows. Deliberate X offsets are −0.30, 0 and +0.30. From the bottom of each column the Y offsets repeat −0.30, 0 and +0.30. Compare the measured enclosure to the drawn offsets. There are no electrical connections to these islands.

Polygon separation, containment, window enclosures and GDS record coordinates were checked in software. DXF and STEP files were read back. These checks do not establish manufacturing yield, reliable passivation, safe charge delivery or suitability for implantation.
"""
    with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=6)as z:
        for p in sorted(dst.glob('*')):
            if p.name.startswith(('Ribbon-','Monitor','contact-map')):z.write(p,p.name)
        z.writestr('README.md',readme)
        table=io.StringIO();w=csv.writer(table)
        w.writerow(['array_sites','per_face','pitch_um','line_um','path_um','gap_um','enclosure_um','edge_um','tail_um','worst_squares','critical_pair'])
        for k in [32,64,128,256]:
            d=design(k)
            w.writerow([k,d['n'],d['pitch'],d['nets'][0]['width'],d['minWidth'],d['space'],d['enclosure'],d['edge'],d['landingWidth'],max(t['squares']for t in d['nets']),str(d['closest'])])
        z.writestr('clearance.csv',table.getvalue())
if __name__=='__main__':package(Path(sys.argv[1]),Path(sys.argv[2]))
