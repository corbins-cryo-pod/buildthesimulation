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
  w=q['w'];h=q['h'];im=Image.new('RGBA',(w,h),(0,0,0,0));d=ImageDraw.Draw(im)
  size=max(8,int(h/(len(q['lines'])+1)*.88))
  f=ImageFont.truetype(str(font),size)
  for i,s in enumerate(q['lines']):
   advance=d.textlength(s,font=f);layer=Image.new('RGBA',(max(2,int(advance+10)),h),(0,0,0,0));ld=ImageDraw.Draw(layer);ld.text((layer.width/2,h*(i+1)/(len(q['lines'])+1)),s,font=f,fill=q['ink'],anchor='mm')
   if advance>w*.94:layer=layer.resize((max(1,round(layer.width*w*.94/advance)),h),Image.Resampling.LANCZOS)
   im.alpha_composite(layer,((w-layer.width)//2,0))
  im.save(path)
