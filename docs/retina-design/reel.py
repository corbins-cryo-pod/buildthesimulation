"""Build a 15 second 25 Hz engineering plate from simulated voltages and source footage."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from functools import lru_cache
import math,sys,json,subprocess as sp
ROOT=Path(__file__).resolve().parent
public=ROOT.parents[1]/'public'
if not (public/'assets/vision-lab').exists():public=ROOT.parent/'site/public'
work=ROOT/'work'
app=public/'assets/vision-lab/v1'
manifest={e['id']:e for e in json.loads((app/'stimuli/manifest.json').read_text())}
FONT={'mono':app/'common/mono.ttf','sans':app/'common/sans.ttf','title':public/'fonts/bodoni/BodoniMT-Compressed.ttf'}
for k in ['regular','italic','bold']:FONT[k]=public/f'fonts/tex-gyre-schola/texgyreschola-{k}.otf'
@lru_cache(24)
def font(k,n):return ImageFont.truetype(str(FONT[k]),n)
paper='#F5F1E6';ink='#1d2220';muted='#555448';teal='#10615e';blue='#39637d';ox='#994126';edge='#b5ad9b'
D=[(ink,'01','Camera','Center crop'),(blue,'02','Flat control','F100   /   389 sites'),(ox,'03','Pillar reference','P30   /   4,437 sites'),(teal,'04','Search result','S28   /   5,121 sites')]
n=368
xx=[40,424,808,1192]
sequence=['approach','clockwork','train','kitten','rush-hour']
def frames(name):
    rows=json.loads((work/(name+'.json')).read_text())
    im=Image.new('RGB',(1600,900),paper)
    a=ImageDraw.Draw(im)
    def typ(x,y,s,k='regular',sz=23,c=ink,anc='la'):
        a.text((x,y),s,font=font(k,sz),fill=c,anchor=anc)
    def line(x,y,u,v,col=ink,w=1):a.line((x,y,u,v),fill=col,width=w)
    typ(40,14,'VISION LABORATORY     /     RETINAL IMPLANTS','mono',17)
    typ(1560,14,'BUILD THE SIMULATION     /     OPTICAL INPUT & ELECTRICAL OUTPUT','mono',17,ink,'ra')
    line(40,44,1560,44)
    typ(40,44,'The photovoltaic retina','title',80)
    typ(1560,67,'2 mm square   ·   47 µm to inner retina   ·   35 µm pillars','italic',25,ink,'ra')
    typ(1560,105,'880 nm    /    2 mW/mm² peak    /    9.8 ms flash    /    25 Hz','mono',17,muted,'ra')
    line(40,144,1560,144)
    for i,((c,no,title,subtitle),x) in enumerate(zip(D,xx)):
        typ(x,158,no,'mono',19,c)
        typ(x+40,157,title,'regular',29)
        typ(x+40,194,subtitle,'mono',17,muted)
    line(40,648,1560,648)
    typ(40,668,manifest[name]['title'],'regular',28)
    typ(40,717,'Scene %02d of 05'%(sequence.index(name)+1),'mono',18,muted)
    typ(40,764,'Frame time','italic',22)
    for i,x in enumerate(xx[1:]):
        typ(x,669,'Spatial contrast score','italic',21)
        vals=[row[i]['score'] for row in rows]
        for j in range(3):
            line(x,722+j*25,x+n,722+j*25,edge)
        path=[(x+j*(n-1)/(len(vals)-1),772-50*v) for j,v in enumerate(vals)]
        a.line(path,fill=D[i+1][0],width=3)
    line(40,802,1560,802)
    typ(40,813,'Flash-mean extracellular voltage difference across a 70 µm bipolar-cell span','regular',22)
    typ(40,852,'A model of the electrical signal. These images cannot predict what a person sees.','italic',20,muted)
    key=Image.frombytes('RGBA',(512,1),(work/'key.rgba').read_bytes()).resize((542,22),Image.Resampling.NEAREST)
    im.paste(key,(1018,818))
    for x,k,h in [(1018,'−9 mV','la'),(1289,'0','ma'),(1560,'+9 mV','ra')]:typ(x,848,k,'mono',17,ink,h)
    base=im
    with (work/(name+'.reel')).open('rb') as f:
        for j,row in enumerate(rows):
            im=base.copy();a=ImageDraw.Draw(im)
            for i,x in enumerate(xx):
                src=Image.frombytes('RGBA' if i else 'RGB',(240,240),f.read(240*240*(4 if i else 3)))
                im.paste(src.resize((n,n),Image.Resampling.BILINEAR),(x,222))
                if i:
                    d=row[i-1];v=d['score'];c=D[i][0]
                    typ(x,604,f"Mean {d['mean']:.2f} mV",'mono',17)
                    typ(x+n,604,f"SD {d['rms']:.2f} mV",'mono',17,muted,'ra')
                    typ(x+n,667,f"{v:.3f}",'mono',22,c,'ra')
                    u=x+j*(n-1)/(len(rows)-1);y=772-50*v
                    line(u,715,u,781,c,1);a.ellipse((u-5,y-5,u+5,y+5),fill=c)
                else:
                    typ(x,604,f"Source   /   {manifest[name]['license']}",'mono',16,muted)
                    typ(x+n,764,f"{j*40:04d} ms",'mono',19,teal,'ra')
            line(40,144,40+1520*(j+1)/len(rows),144,teal,4)
            yield im
if __name__=='__main__':
    if len(sys.argv)>1:
        for key in sys.argv[1:]:
            next(frames(key)).save(work/(key+'-sample.png'))
    else:
        target=work/'Retina-Design-Trials.mp4'
        proc=sp.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-s','1600x900','-pix_fmt','rgb24','-r','25','-i','-','-an','-c:v','libx264','-preset','fast','-threads','2','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',str(target)],stdin=sp.PIPE)
        for key in sequence:
            for im in frames(key):proc.stdin.write(im.tobytes())
        proc.stdin.close()
        assert proc.wait()==0
        print(target,target.stat().st_size)
