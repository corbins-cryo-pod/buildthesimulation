"""Exact source UV-aware rendered texture correspondence; no generated visual evidence."""
import math,statistics
from PIL import Image
def linear(v):
 v=v/255;return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
def srgb(v):
 x=max(0,min(1,v));return 255*(12.92*x if x<=.0031308 else 1.055*x**(1/2.4)-.055)
def levels(image,high):
 w,h=image.size;cur=[tuple(linear(x)for x in p[:3])for p in image.convert('RGBA').getdata()];rows=[(w,h,cur)]
 for _ in range(high):
  nw,nh=max(1,w//2),max(1,h//2);n=[]
  for y in range(nh):
   for x in range(nw):
    p=[cur[min(h-1,y*2+dy)*w+min(w-1,x*2+dx)]for dy in range(2)for dx in range(2)];n.append(tuple(sum(q[i]for q in p)/4 for i in range(3)))
  w,h,cur=nw,nh,n;rows.append((w,h,cur))
 return rows
def bilinear(level,u,v):
 w,h,data=level;x=u*w-.5;y=v*h-.5;ix,iy=math.floor(x),math.floor(y);fx,fy=x-ix,y-iy
 p=[data[min(h-1,max(0,iy+dy))*w+min(w-1,max(0,ix+dx))]for dy in range(2)for dx in range(2)]
 return tuple((p[0][i]*(1-fx)+p[1][i]*fx)*(1-fy)+(p[2][i]*(1-fx)+p[3][i]*fx)*fy for i in range(3))
def predictor(image,box):
 bw=box['right']-box['left'];bh=box['bottom']-box['top'];assert bw>0 and bh>0
 # Actual front orthographic texture plane is aligned, so its constant
 # UV derivatives are source pixels / actual projected width/height. Source
 # KHR unlit texture uses linear filtering/trilinear mipmaps in sRGB space;
 # mip and interpolation are computed in linear light before display sRGB.
 lod=max(0,math.log2(max(image.width/bw,image.height/bh)));lo=math.floor(lod);hi=math.ceil(lod);mix=lod-lo
 assert hi<=math.floor(math.log2(max(image.size)));lv=levels(image,hi)
 def sample(u,v):
  assert 0<=u<=1 and 0<=v<=1
  a=bilinear(lv[lo],u,v);b=bilinear(lv[hi],u,v);return [srgb(a[i]*(1-mix)+b[i]*mix)for i in range(3)]
 return {'lod':lod,'lo':lo,'hi':hi,'linearMix':mix,'sourcePixelFootprint':[image.width/bw,image.height/bh]},sample
def correlate(a,b):
 if len(a)<2:return 0.0
 ma=statistics.fmean(a);mb=statistics.fmean(b);da=[v-ma for v in a];db=[v-mb for v in b];den=math.sqrt(sum(x*x for x in da)*sum(y*y for y in db));return sum(x*y for x,y in zip(da,db))/den if den else 0.0
def measure(expected,actual):
 assert len(expected)==len(actual)and len(actual)>0
 eg=[x[1]for x in expected];ag=[x[1]for x in actual];lo=[i for i,x in enumerate(eg)if x<=55];hi=[i for i,x in enumerate(eg)if x>=100]
 contrast=statistics.fmean(ag[i]for i in hi)-statistics.fmean(ag[i]for i in lo)if hi and lo else 0.0
 mean=statistics.fmean(sum(abs(x[i]-y[i])for i in range(3))for x,y in zip(expected,actual));corr=correlate(eg,ag)
 return {'rows':len(expected),'lowRows':len(lo),'highRows':len(hi),'greenContrast':contrast,'meanAbsoluteRGBSum':mean,'greenSpatialCorrelation':corr,'pass':len(lo)>=30 and len(hi)>=10 and contrast>=30 and mean<=24 and corr>=.78}
def compare_texture(expected,image_on,image_off,samples,box):
 mip,sample=predictor(expected,box);rows=[];on=[];off=[];want=[];wrong=[];shift_on=[];shift_off=[];common=[];seen=set()
 # All actual interior whole-source nearest UV rays are retained. No
 # screenshot pixel, alternate source, or unsupported glyph is substituted.
 for q in samples:
  x,y=q['x'],q['y'];assert (x,y)not in seen and box['left']<x+.5<box['right']and box['top']<y+.5<box['bottom'];seen.add((x,y));u,v=q['uv'];p=sample(u,v)
  a=list(image_on.getpixel((x,y))[:3]);b=list(image_off.getpixel((x,y))[:3]);want.append(p);on.append(a);off.append(b);wrong.append(sample(1-u,v));row={**q,'expectedFilteredRGB':p,'actualOn':a,'actualOff':b}
  # Explicit wrong-location negative: same actual screenshot shifted by
  # eight horizontal pixels but only while it remains inside the same plane.
  if x+8.5<box['right']-1:
   common.append(p);a2=list(image_on.getpixel((x+8,y))[:3]);b2=list(image_off.getpixel((x+8,y))[:3]);shift_on.append(a2);shift_off.append(b2);row['shiftedOn']=a2;row['shiftedOff']=b2
  rows.append(row)
 assert len(rows)>100 and len(common)>100
 a=measure(want,on);b=measure(want,off);adverse={'shiftedOn':measure(common,shift_on),'shiftedOff':measure(common,shift_off),'wrongSourceMirrorOn':measure(wrong,on),'wrongSourceMirrorOff':measure(wrong,off),'blank':measure(want,[[19,33,64]]*len(want))}
 return {'mip':mip,'rows':rows,'actualOn':a,'actualOff':b,'adverse':adverse,'pass':a['pass'] and b['pass'] and all(not x['pass']for x in adverse.values())}
