"""Dimensioned 2D concept plate derived from the same micrometre coordinates as the solver."""
from geometry import layout
from pathlib import Path
from html import escape
ink='#132f39';bg='#faf8ef';muted='#435e65';gray='#c8d6d4';metal='#8da8b2'
front='#b15a13';back='#774483';surf='#00716d'
def make():
    plot=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1740 1120" width="1740" height="1120" role="img" aria-label="Both four-shank designs in plan, elevation and section">']
    put=plot.append
    def text(x,y,word,size=23,color=ink,align='start',w=400,f='DejaVu Sans'):
        put(f'<text x="{x}" y="{y}" text-anchor="{align}" font-size="{size}" font-family="{f}" font-weight="{w}" fill="{color}">{escape(word)}</text>')
    def line(x,y,a,b,color=muted,w=1.5,dash='none'):
        put(f'<path d="M{x} {y} L{a} {b}" stroke="{color}" stroke-width="{w}" stroke-dasharray="{dash}"/>')
    def rect(x,y,w,h,c='none',edge='none',sw=1.5):
        put(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{c}" stroke="{edge}" stroke-width="{sw}"/>')
    def bar(x,y,l,n):
        line(x,y,x+l,y,ink,2);line(x,y-6,x,y+6);line(x+l,y-6,x+l,y+6);text(x+l/2,y-11,n,19,align='middle')
    rect(0,0,1740,1120,bg)
    text(54,53,'CRYSTAL PALACE     /     NEURAL INTERFACE LABORATORY',21,surf,w=700)
    text(1686,53,'06 L     /     CONCEPT PLATE     /     14 DEC 2026',20,muted,'end')
    line(54,74,1686,74)
    text(54,150,'Four supports, two ways to place 256 contacts',54,f='DejaVu Serif')
    text(54,198,'Each view uses the same 500 µm cube. The four supports stay fixed. Only the second set of 128 contacts moves.',25,muted)
    for x,k,title,desc in [(54,'hybrid','A    Surface + front','128 surface sites and 128 depth sites'),(639,'twin','B    Front + back','256 depth sites on four shanks')]:
        text(x,268,title,31,w=700);text(x,305,desc,22,muted)
        y=336
        rect(x,y,500,500,'#f0f2e9',ink)
        for j in range(50,500,50):
            line(x+j,y,x+j,y+500,gray,1);line(x,y+j,x+500,y+j,gray,1)
        for i,(a,b,w,t)in enumerate([(125,250,20,10),(375,250,20,10),(250,125,10,20),(250,375,10,20)]):
            rect(x+a-w/2,y+b-t/2,w,t,metal,ink,1)
            text(x+a,y+b+42,str(i+1),21,muted,'middle')
        for i,r in enumerate(layout(k)):
            for p in r:
                a,b,d=p['xyz']
                if not d:
                    w,h=(5,9)if i<6 else(9,5)
                    rect(x+a-w/2,y+b-h/2,w,h,surf)
                elif d==85:
                    w,h=(5,3)if i%4<2 else(3,5)
                    rect(x+a-w/2,y+b-h/2,w,h,front if i<4 else back)
        bar(x,886,100,'100 µm');text(x+500,885,'TOP VIEW',19,muted,'end')
    line(1178,242,1178,913,gray,2)
    text(1218,268,'C    One shank',31,w=700);text(1218,305,'Lengths in µm',22,muted)
    # Full depth in elevation. An enlarged four-window detail is dimensioned separately.
    x=1281;y=347
    put(f'<path d="M{x-10} {y} h20 v400 l-10 50 -10 -50 Z" fill="{gray}" stroke="{ink}" stroke-width="1.5"/>')
    for p in layout('twin')[0]:rect(x-2.5,y+p['xyz'][2]-4.5,5,9,front)
    line(x-35,y,x-35,y+450);line(x-42,y,x-25,y);line(x-42,y+450,x-25,y+450)
    text(1233,y+225,'450',19,ink,'end')
    text(x,838,'Front',21,muted,'middle')
    a,b=1455,399
    rect(a-80,b,160,336,gray,ink)
    for j in range(4):rect(a-20,b+12+80*j,40,72,front)
    bar(a-80,b-17,160,'20')
    bar(a-20,b+380,40,'5')
    for j in range(2):line(a+20,b+48+j*80,1567,b+48+j*80)
    line(1561,b+48,1561,b+128);text(1573,b+94,'10 pitch',21)
    for j in range(2):line(a+20,b+172+j*72,1567,b+172+j*72)
    line(1561,b+172,1561,b+244);text(1573,b+215,'9 height',21)
    text(a,b+436,'8× detail',21,muted,'middle')
    text(1450,882,'10 µm thick · 50 µm taper',20,muted,'middle')
    line(54,923,1686,923)
    for x,c,s in [(54,front,'Front face'),(303,back,'Back face'),(555,surf,'Surface rows'),(840,metal,'Support')]:
        rect(x,952,24,24,c);text(x+37,973,s,23)
    text(1686,973,'1–4    Support number',21,muted,'end')
    text(54,1031,'Each colored face mark in the top view represents a vertical row of 32 sites. Face marks are thickened for visibility.',23,muted)
    text(54,1074,'Contact centers run from 85 to 395 µm depth. Routing, insulation and tissue response are omitted.',23,muted)
    return '\n'.join(plot+['</svg>'])
if __name__=='__main__':
    import sys
    Path(sys.argv[1]).write_text(make()+'\n')
