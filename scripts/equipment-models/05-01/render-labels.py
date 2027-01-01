# Offline pinned source plaque illustration. Browser canvas paint distinct.
import json,sys,pathlib,hashlib,math
from PIL import Image,ImageDraw,ImageFont
data=json.load(open(sys.argv[1]));out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
font=pathlib.Path('public/fonts/twentieth-century/Twentieth-Century-Bold.ttf')
for rows in data['models'].values():
 for row in rows:
  q=row.get('label')
  if not q:continue
  path=out/('label-'+hashlib.sha256(json.dumps(q,sort_keys=True,separators=(',',':')).encode()).hexdigest()+'.png')
  if path.exists():continue
  w,h=q['w'],q['h'];im=Image.new('RGBA',(w,h),q['bg'] or (0,0,0,0));d=ImageDraw.Draw(im)
  size=q['initialFontSize']
  while size>8:
   f=ImageFont.truetype(str(font),size)
   if max(f.getlength(s)for s in q['lines'])<=q['maxWidth']:break
   size-=1
  f=ImageFont.truetype(str(font),size)
  for i,s in enumerate(q['lines']):d.text((w/2,h*(i+1)/(len(q['lines'])+1)),s,font=f,fill=q['ink'],anchor='mm')
  im.save(path)
