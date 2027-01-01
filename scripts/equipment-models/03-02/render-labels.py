# Offline proof labels from exact authored source text; not browser font evidence.
import json,sys,pathlib,hashlib
from PIL import Image,ImageDraw,ImageFont
data=json.load(open(sys.argv[1]));out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
font=pathlib.Path('public/fonts/twentieth-century/Twentieth-Century-Bold.ttf')
for rows in data['models'].values():
 for row in rows:
  q=row.get('label')
  if not isinstance(q,dict):continue
  assert set(q)=={'lines','ink','bg','w','h'}
  path=out/('label-'+hashlib.sha256(json.dumps(q,sort_keys=True,separators=(',',':')).encode()).hexdigest()+'.png')
  if path.exists():continue
  w=640;h=round(w*q['h']/q['w']);im=Image.new('RGB',(w,h),q['bg']);d=ImageDraw.Draw(im)
  size=max(6,int(.78*h/len(q['lines'])))
  while True:
   f=ImageFont.truetype(str(font),size)
   if max(d.textlength(s,font=f)for s in q['lines'])<=w*.91 or size<=6:break
   size-=1
  for i,s in enumerate(q['lines']):d.text((w/2,h*(i+.5)/len(q['lines'])),s,font=f,fill=q['ink'],anchor='mm')
  im.save(path)
