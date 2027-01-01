# Offline pinned source plaque raster illustration only; current source
# CanvasTexture browser qualification is separate, not claimed here.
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
  w,h=q['w'],q['h'];assert w==max(128,math.floor(q['physicalW']*8000+.5)) and h==max(48,math.floor(q['physicalH']*8000+.5)) and q['fontSize']==math.floor(h/(len(q['lines'])*1.4)+.5) and q['maxWidth']==.93*w and q['bg'] is None
  im=Image.new('RGBA',(w,h),(0,0,0,0));f=ImageFont.truetype(str(font),q['fontSize'])
  for i,s in enumerate(q['lines']):
   advance=f.getlength(s);a,b,c,d=f.getbbox(s,anchor='mm');span=max(2,math.ceil(advance+2*max(abs(a+advance/2),abs(c-advance/2))+12));layer=Image.new('RGBA',(span,h),(0,0,0,0));ld=ImageDraw.Draw(layer)
   ld.text((span/2,h*(i+.5)/len(q['lines'])),s,font=f,fill=q['ink'],anchor='mm')
   if advance>q['maxWidth']:layer=layer.resize((max(1,round(span*q['maxWidth']/advance)),h),Image.Resampling.LANCZOS)
   im.alpha_composite(layer,((w-layer.width)//2,0))
  im.save(path)
