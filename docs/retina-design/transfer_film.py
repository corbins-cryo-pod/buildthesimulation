"""Make a nine-second camera-to-reconstruction comparison on new inputs."""
from pathlib import Path
import csv,json,sys
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parent/'neural'))
from transfer import SCENES, fixed
from decode import axons, reference, load
from reel import ROOT, work, font, manifest, sp, Image, ImageDraw, ink, paper, teal, muted, edge, ox

sources=ROOT/'results/transfer'
indigo='#0b1b25'
darkteal='#257a79'
coords=load('study.json')['axons']
def render(name):
    block=list(SCENES).index(name)
    colors=['#ffb764' if v[3].startswith('on') else '#66d8da' for v in coords]
    scene=json.loads((sources/('P40-'+name+'-film.json')).read_text())
    X=np.zeros((75,1448))
    for i,*ts in scene['events']:
        np.add.at(X[:,i],np.array(ts)//4000,1)
    assert X.sum()==scene['spikes']
    raw=np.fromfile(work/(name+'.rgb'),dtype=np.uint8).reshape(75,240,240,3)
    ref=reference(name)
    Y=fixed(axons('P40-matched'),reference())(X)
    field=list(csv.DictReader((sources/(name+'-field.csv')).open()))
    drive=np.load(ROOT/'pixel/work'/name/'P40-irradiance.npy')
    xy=np.load(ROOT/'pixel/work'/name/'P40-xy.npy')
    centers=xy*(352/2000)+np.array([600,390])
    base=Image.new('RGB',(1600,900),paper)
    p=ImageDraw.Draw(base)
    def text(x,y,s,face='regular',sz=22,color=ink,a='la'):
        p.text((x,y),s,fill=color,font=font(face,sz),anchor=a)
    def line(x,y,xx,yy,c=ink,w=1):
        p.line((x,y,xx,yy),fill=c,width=w)
    text(36,14,'VISION LABORATORY    /    TESTING A FIXED DECODER','mono',17)
    text(1564,14,'P40    /    40 µm PITCH    /    47 µm TO INNER RETINA','mono',17,ink,'ra')
    line(36,44,1564,44)
    text(36,47,'From camera to spikes','title',76)
    text(1564,62,manifest[name]['title'],'italic',29,ink,'ra')
    text(1564,106,'Scene %d of 3    /    25 flashes per second'%(block+1),'mono',17,muted,'ra')
    line(36,140,1564,140)
    for n,(x,title,subtitle) in enumerate(zip([36,424,812,1200],['Camera','Collector input','Active axons','Local reconstruction'],['White box  /  250 × 150 µm','2,465 photodiodes','1,448 ganglion cells','10 × 6 luminance samples'])):
        text(x,151,'%02d'%(n+1),'mono',17,teal)
        text(x+35,148,title,'regular',26)
        text(x,186,subtitle,'mono',16,muted)
    p.rectangle((424,214,775,565),fill=indigo)
    p.rectangle((812,214,1163,565),fill=indigo)
    points=[(988+1.18*a[1],390-1.18*a[2]) for a in coords]
    for x,y in points:p.ellipse((x-1.2,y-1.2,x+1.2,y+1.2),fill='#2f4954')
    p.rectangle((840.5,301.5,1135.5,478.5),outline='#b5d7dc')
    text(1200,217,'Original','italic',23)
    text(1200,262,'Linear','mono',16,muted)
    text(1200,288,'light','mono',16,muted)
    text(1200,399,'Decoded','italic',23)
    text(1200,444,'Spikes','mono',16,muted)
    text(1200,470,'only','mono',16,muted)
    text(1200,586,'Same scale  /  0 – 1','mono',17,muted)
    line(36,623,1564,623)
    text(36,644,'Axon events','italic',26)
    text(36,688,'ON','mono',19,'#95531e')
    text(95,688,'OFF','mono',19,darkteal)
    text(36,737,'Rows by x','mono',16,muted)
    p.rectangle((230,639,1563,774),fill=indigo)
    for i,*ts in scene['events']:
        for t in ts:
            x=230+t/300000*1333;y=643+i/1448*127
            p.line((x,y,x,y+1.5),fill=colors[i])
    line(36,792,1564,792)
    text(36,805,'The decoder learned only from the fish clip. No frames of this scene were used to fit its weights.','regular',22)
    text(36,850,'One-bit camera with a peak cap. Model output cannot predict what a person sees.','italic',21,muted)
    text(1564,851,'Source   /   '+manifest[name]['license'],'mono',17,muted,'ra')
    for i,frame in enumerate(raw):
        im=base.copy()
        p=ImageDraw.Draw(im)
        im.paste(Image.fromarray(frame).resize((352,352),Image.Resampling.LANCZOS),(36,214))
        p.rectangle((189,376,235,404),outline='#0c1819',width=4)
        p.rectangle((190,377,234,403),outline='white',width=2)
        for (x,y),q in zip(centers,drive[i]):
            a=max(0,min(1,q/2))**.5
            c=(int(22+230*a),int(58+146*a),int(72+42*a))
            p.ellipse((x-2.7,y-2.7,x+2.7,y+2.7),fill=c)
        for j in np.nonzero(X[i])[0]:
            x,y=points[j];r=2.8
            p.ellipse((x-r,y-r,x+r,y+r),fill=colors[j])
        for y,img in [(214,ref[i]),(395,Y[i])]:
            patch=Image.fromarray(np.clip(np.round(img.reshape(6,10)*255),0,255).astype(np.uint8))
            im.paste(patch.resize((240,144),Image.Resampling.NEAREST),(1324,y))
        text(36,585,'Frame %02d of 75   /   %04d ms'%(i+1,i*40),'mono',18,teal)
        text(424,585,'Peak %.3f mW/mm²'%float(field[i]['peak_mW_mm2']),'mono',18,teal)
        text(812,585,'%d axons   /   %d spikes'%(np.count_nonzero(X[i]),X[i].sum()),'mono',18,teal)
        line(36,140,36+(i+1)*1528/75,140,teal,4)
        x=230+i*1334/75
        p.rectangle((x,640,x+1334/75,774),outline=paper,width=2)
        yield im
if __name__=='__main__':
    target=ROOT/'build/Retina-Decoder-Test.mp4'
    target.parent.mkdir(exist_ok=True)
    p=sp.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-s','1600x900','-pix_fmt','rgb24','-r','25','-i','-','-an','-c:v','libx264','-preset','fast','-threads','2','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',str(target)],stdin=sp.PIPE)
    for name in SCENES:
        for f in render(name):p.stdin.write(f.tobytes())
    p.stdin.close()
    assert p.wait()==0
    print(target,target.stat().st_size)
