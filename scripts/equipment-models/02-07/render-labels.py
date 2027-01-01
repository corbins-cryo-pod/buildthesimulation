"""Offline authored-label raster for matched geometry review only.
No native Chromium font or physical source claim. Use source pinned font bytes.
Usage: python render-labels.py geometry.json font.ttf output-dir
"""
import json,sys,pathlib,math,hashlib,base64
from PIL import Image,ImageDraw,ImageFont
source,font,out=map(pathlib.Path,sys.argv[1:4]);q=json.loads(source.read_text());out.mkdir(parents=True,exist_ok=True)
for u in q['historyImages']:
 raw=base64.b64decode(u['bytes'],validate=True);assert raw[:8]==bytes.fromhex('89504e470d0a1a0a');(out/('history-%d.png'%u['i'])).write_bytes(raw)
fonts={}
def get(n):
 if n not in fonts:fonts[n]=ImageFont.truetype(str(font),n)
 return fonts[n]
for m in q['source']:
 p=m.get('label')
 if not p:continue
 w=max(16,round(p['width_mm']*8));h=max(16,round(p['height_mm']*8));lines=p['lines'];im=Image.new('RGBA',(w,h),p['background'] or (0,0,0,0));d=ImageDraw.Draw(im)
 for n in range(math.floor(.82*h/len(lines)),4,-1):
  f=get(n);b=[f.getbbox(t,anchor='mm')for t in lines];dy=max(max(v[3]-v[1]for v in b),n*.85)*1.12
  if max(f.getlength(t)for t in lines)<=w*.90 and dy*len(lines)<=h*.90:break
 for i,t in enumerate(lines):d.text((w/2,h/2+(i-(len(lines)-1)/2)*dy),t,font=f,anchor='mm',fill=p['ink'])
 name=hashlib.sha256(m['name'].encode()).hexdigest()+'.png';im.save(out/name)
print('Offline authored source labels',sum(bool(x['label'])for x in q['source']),'exact retained historical PNGs',len(q['historyImages']))
