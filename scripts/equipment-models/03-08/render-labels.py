# Offline proof labels from exact authored source text; not browser font evidence.
import json,sys,pathlib,hashlib
from PIL import Image,ImageDraw,ImageFont
data=json.load(open(sys.argv[1]));out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
font=pathlib.Path('public/fonts/twentieth-century/Twentieth-Century-Bold.ttf')
for rows in data['models'].values():
 for row in rows:
  q=row.get('label')
  if not q:continue
  path=out/('label-'+hashlib.sha256(json.dumps(q,sort_keys=True,separators=(',',':')).encode()).hexdigest()+'.png')
  if path.exists():continue
  w=1024;h=max(64,round(w*q['h']/q['w']));im=Image.new('RGB',(w,h),q['bg']);d=ImageDraw.Draw(im)
  size=max(8,int(h/(len(q['lines'])*1.24)))
  while True:
   f=ImageFont.truetype(str(font),size)
   if max(d.textlength(s,font=f)for s in q['lines'])<=w*.94 or size<=8:break
   size-=1
  for i,s in enumerate(q['lines']):d.text((w/2,h*(i+.5)/len(q['lines'])),s,font=f,fill=q['ink'],anchor='mm')
  im.save(path)
