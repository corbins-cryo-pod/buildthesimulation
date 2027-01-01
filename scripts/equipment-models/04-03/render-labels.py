import json,sys,hashlib,os
from PIL import Image,ImageDraw,ImageFont
src,out,font=sys.argv[1:4];os.makedirs(out,exist_ok=True)
d=json.load(open(src));labels={}
for rows in d['models'].values():
 for q in rows:
  l=q.get('label')
  if l:labels[hashlib.sha256(json.dumps(l,sort_keys=True,separators=(',',':')).encode()).hexdigest()]=l
for key,l in labels.items():
 w,h=l['width'],l['height'];size=max(8,int(h/(len(l['lines'])*1.30)))
 while size>8:
  f=ImageFont.truetype(font,size)
  if all(f.getlength(t)<=w*.92 for t in l['lines']):break
  size-=1
 f=ImageFont.truetype(font,size)
 im=Image.new('RGBA',(w,h),l['bg'] or (0,0,0,0));draw=ImageDraw.Draw(im)
 for i,t in enumerate(l['lines']):draw.text((w/2,h*(i+1)/(len(l['lines'])+1)),t,font=f,fill=l['ink'],anchor='mm')
 p=os.path.join(out,'label-'+key+'.png');im.save(p)
 print('offline documentary plaque texture approximation, not native browser',l['name'],w,h,size,hashlib.sha256(open(p,'rb').read()).hexdigest())
