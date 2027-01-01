# Offline source plaque bitmap illustration; independent native Canvas qualification separate.
import json,sys,pathlib,hashlib,math
from PIL import Image,ImageDraw,ImageFont
data=json.load(open(sys.argv[1]));out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
font=pathlib.Path('public/fonts/twentieth-century/Twentieth-Century-Bold.ttf')
for rows in data['models'].values():
 for row in rows:
  q=row.get('label')
  if not q:continue
  p=out/('label-'+hashlib.sha256(json.dumps(q,sort_keys=True,separators=(',',':')).encode()).hexdigest()+'.png')
  if p.exists():continue
  w,h=q['w'],q['h'];assert w==max(360,math.floor(q['physicalW']*3600+.5)) and h==max(80,math.floor(w*q['physicalH']/q['physicalW']+.5)) and q['fontSizeMax']==math.floor(h/(len(q['lines'])*1.30)) and q['maxWidth']==.92*w and q['background'] is None
  size=q['fontSizeMax'];f=ImageFont.truetype(str(font),size)
  while any(f.getlength(text)>.92*w for text in q['lines']):
   size-=1;f=ImageFont.truetype(str(font),size)
  im=Image.new('RGBA',(w,h),(0,0,0,0));d=ImageDraw.Draw(im)
  for i,text in enumerate(q['lines']):d.text((w/2,h*(i+.5)/len(q['lines'])),text,font=f,fill=q['ink'],anchor='mm')
  im.save(p)
