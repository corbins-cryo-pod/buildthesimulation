import sys,json,hashlib,os
from PIL import Image,ImageDraw,ImageFont
data=json.load(open(sys.argv[1]));out=sys.argv[2];os.makedirs(out,exist_ok=True)
seen=set()
for rows in data['models'].values():
 for q in rows:
  if q.get('label'):
   d=q['label'];p=os.path.join(out,'label-'+hashlib.sha256(json.dumps(d,sort_keys=True,separators=(',',':')).encode()).hexdigest()+'.png')
   if p in seen:continue
   seen.add(p)
   w=max(32,round(d['w']*8000));h=max(24,round(d['h']*8000));im=Image.new('RGBA',(w,h),d['background'] or (0,0,0,0));dr=ImageDraw.Draw(im);font=ImageFont.truetype('public/fonts/twentieth-century/Twentieth-Century-Bold.ttf',round(h/(len(d['lines'])*1.35)))
   for i,line in enumerate(d['lines']):
    bb=dr.textbbox((0,0),line,font=font);tw=bb[2]-bb[0];th=bb[3]-bb[1]
    if tw>w*.93:
     f=ImageFont.truetype('public/fonts/twentieth-century/Twentieth-Century-Bold.ttf',max(6,round(font.size*w*.93/tw)));bb=dr.textbbox((0,0),line,font=f);tw=bb[2]-bb[0];th=bb[3]-bb[1]
    else:f=font
    dr.text(((w-tw)/2-bb[0],(i+.5)*h/len(d['lines'])-th/2-bb[1]),line,font=f,fill=d['ink'])
   im.save(p)
