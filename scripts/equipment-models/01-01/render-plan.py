# Offline actual source layout texture for geometry-only metric render.
# Browser paints the same input geometry on its own live native canvas.
import sys,json,pathlib
from PIL import Image,ImageDraw,ImageFont
p=json.load(open(sys.argv[1]))['layout'];out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
w,h=720,450;im=Image.new('RGB',(w,h),'#102c27');d=ImageDraw.Draw(im);b=p['layout']['outline'];k=min((w-100)/(b[2]-b[0]),(h-145)/(b[3]-b[1]));X=lambda x:w/2+(x-(b[2]+b[0])/2)*k;Y=lambda y:h*.49-(y-(b[3]+b[1])/2)*k
for x in range(0,w,20):d.line((x,0,x,h),fill='#1a3a32' if x%80 else '#294b40')
for y in range(0,h,20):d.line((0,y,w,y),fill='#1a3a32' if y%80 else '#294b40')
font='public/fonts/twentieth-century/Twentieth-Century-Bold.ttf'
f=lambda n:ImageFont.truetype(font,n)
d.text((24,9),'RESTRICTED PLAN / '+p['layout']['sampleId'],font=f(20),fill='#b0d8ab');d.text((24,36),'DBU '+str(p['layout']['dbuUm'])+' µm  ·  CONTACTS '+str(len(p['layout']['pads'])),font=f(17),fill='#b0d8ab')
for key,items in [('outline',[{'bounds':b}]),('traces',p['layout']['traces']),('pads',p['layout']['pads'])]:
 if not p['layer'][key]:continue
 for q in items:
  z=q['bounds'];r=(X(z[0]),Y(z[3]),X(z[2]),Y(z[1]))
  if key=='outline':d.rectangle(r,outline='#84a887')
  else:
   color='#79b58b' if key=='traces' else '#d8a95c';d.rectangle(r,fill=color)
   if key=='pads':d.text((r[0],r[1]-23),q['id'],font=f(17),fill=color)
d.text((24,h-70),'CHECK NOT RUN',font=f(18),fill='#b7ddac');d.text((24,h-42),'ILLUSTRATIVE RECTANGULAR WITNESS / NOT FABRICATION VALIDATION',font=f(15),fill='#b7ddac')
im.save(out/'source-plan.png')

