"""Laurell current dry focused native proof, no physical or journal acceptance."""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,functools,collections
from html.parser import HTMLParser
from PIL import Image
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/02-07/review/';ENTRY=ROOT+'index.html';DOC='laur-doc-model'
SOURCE='9e8322c61dbc28c07c1900d243a380c06a905259';SOURCE_TREE='b15ccdbdbc456015ab0d3193557bed53463dd74a'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-02-07-laurell-physical-second-9e8322'
SCAN_RECEIPT={'positive':4,'negative':17};BROWSER_RECEIPT={'positive':2,'negative':9};SELFTEST_RECEIPT={'positive':27,'negative':67}
SHA=lambda x:hashlib.sha256(x).hexdigest()
def need(x,m):
 if not x:raise AssertionError(m)
def read(p):return json.loads(pathlib.Path(p).read_text(),object_pairs_hook=unique_pairs)
def unique_pairs(rows):
 d={}
 for k,v in rows:need(k not in d,'exact unique JSON member');d[k]=v
 return d
def num(x):return type(x)in(int,float)and math.isfinite(x)
def ints(a,n=None):return isinstance(a,list)and(n is None or len(a)==n)and all(type(x)is int for x in a)
def near(a,b,e=1e-9):
 if num(a)and num(b):return abs(a-b)<=e
 if type(a)is list and type(b)is list:return len(a)==len(b)and all(near(x,y,e)for x,y in zip(a,b))
 if type(a)is dict and type(b)is dict:return a.keys()==b.keys()and all(near(a[k],b[k],e)for k in a)
 return type(a)is type(b)and a==b
def units(s):
 if s is None:return None
 b=s.encode('utf-16-le','surrogatepass');return [int.from_bytes(b[i:i+2],'little')for i in range(0,len(b),2)]
def oracle(args,v=None):
 return json.loads(subprocess.check_output(['node',str(HERE/'oracle.mjs'),*map(str,args)],input=None if v is None else json.dumps(v,separators=(',',':')).encode()))
def rect(r):
 return set(r)=={'x','y','width','height','right','bottom'}and all(num(x)for x in r.values())and r['width']>0 and r['height']>0 and near(r['right'],r['x']+r['width'])and near(r['bottom'],r['y']+r['height'])
def inside(a,b,eps=.02):return a['x']>=b['x']-eps and a['y']>=b['y']-eps and a['right']<=b['right']+eps and a['bottom']<=b['bottom']+eps
def mat4(a,b):return [sum(a[k*4+r]*b[c*4+k]for k in range(4))for c in range(4)for r in range(4)]
I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
def attr_check(actual,expected,raw):
 if expected is None:need(actual is None,'exact absent source geometry attribute');return
 need(type(actual)is dict and set(actual)==set(expected)|({'base64'}if raw else set())and {k:v for k,v in actual.items()if k!='base64'}==expected,'actual exact native typed source attribute digest/count')
 if raw:
  b=base64.b64decode(actual['base64'],validate=True);need(len(b)==expected['bytes']and SHA(b)==expected['sha256'],'exact retained current native raw typed source attribute bytes')

ASSETS=('enhanced','direct','history')
STATE_KEYS=('asset','view','chosen','active','pose','custody','moving','flight','transfer','revision','generation','target','sourceRoots','wafer')
STAGE=[-200,9.3625,175];SEAT=[0,227.3625,0];LIFT=270
def srcpose(s,terminal=True):
 p=s['pose'];need(set(p)=={'lidOpen','latchOpen','waferPosition','pressed'}and all(num(p[k])and 0<=p[k]<=1 for k in ('lidOpen','latchOpen'))and (p['lidOpen']==0 or p['latchOpen']==1)and isinstance(p['waferPosition'],list)and len(p['waferPosition'])==3 and all(num(x)for x in p['waferPosition'])and (p['pressed'] is None or isinstance(p['pressed'],str)),'actual finite source dry pose')
 need(s['asset']in ASSETS and s['custody']in ('stage','chuck')and type(s['moving'])is bool and s['moving']is(s['flight'] is not None)and type(s['revision'])is int and s['revision']>=0 and type(s['generation'])is int and s['generation']>=0,'actual finite source flight/custody state')
 if terminal:need(not s['moving']and s['transfer'] is None and p['lidOpen']in (0,1)and p['latchOpen']in (0,1)and p['waferPosition']==(STAGE if s['custody']=='stage'else SEAT),'actual terminal same-body dry support')
 if s['asset']!='enhanced':need(p==dict(lidOpen=0,latchOpen=0,waferPosition=STAGE,pressed=None)and s['custody']=='stage'and not s['moving'],'immutable passive original source mode')
 return p
def source_state(s,E,terminal=True):
 p=srcpose(s,terminal);need(s['view']in E['views'][s['asset']]and s['chosen']in [x['id']for x in E['parts'][s['asset']]]and type(s['active'])is str and s['active'] and len(s['target'])==3 and all(num(x)for x in s['target'])and (p['pressed'] is None or p['pressed']in E['keys']),'actual current source named view, part and physical key')
 roots=s['sourceRoots'];need([r[0]for r in roots]in (['direct','enhanced'],['direct','enhanced','history'])and len({r[1]for r in roots})==len(roots)and dict(roots)[s['asset']]==s['active'],'exact live distinct current source roots')
 w=s['wafer'];original=next(x for x in E['sourceWafer']['original']if x['index']==42)
 need(all(type(w[k])is str and w[k]for k in ('uuid','parent','originalParent'))and w['originalPosition']==original['position']and w['originalQuaternion']==original['quaternion']and w['originalScale']==original['scale']and w['visible'] is original['visible'],'exact current original source wafer identity/TRS')
 if s['asset']=='enhanced':need(w['parent']==s['active']and near(w['position'],p['waferPosition'])and w['quaternion']==[0,0,0,1]and w['scale']==[1,1,1]and w['film']is False,'same original wafer body current enhanced dry support, no substitute film')
 else:need(w['parent']==w['originalParent']and near(w['position'],original['position'])and near(w['quaternion'],original['quaternion'])and near(w['scale'],original['scale'])and w['film']is next(x['visible']for x in E['sourceWafer']['original']if x['index']==45),'same original source parent restored exactly in passive reference')
@functools.lru_cache(maxsize=24)
def dynamic_rows(asset,poseJSON):return oracle(['--pose'],dict(asset=asset,pose=json.loads(poseJSON)))
def source_shape(g,E,history,waferIDs,paintIDs,dist):
 a=g['source']['asset'];source_state(g['source'],E);rows=g['meshes'];want=E['geometry'][a];p=g['source']['pose'];dynamic=dynamic_rows(a,json.dumps(p,sort_keys=True,separators=(',',':')))
 need(len(rows)==len(want)==len(dynamic)and len({tuple(q['path'])for q in rows})==len(rows)and len({q['uuid']for q in rows})==len(rows)and all(type(q['uuid'])is str and q['uuid']and type(q['parentUUID'])is str and q['parentUUID']for q in rows),'complete unique native source mesh path and UUID roster')
 need(type(g['rawGeometry'])is bool,'exact native typed raw checkpoint flag');ids={};bypath={tuple(r['path']):r['uuid']for r in rows};active=g['source']['active'];parents={():active};reverse={active:()}
 need(active not in set(bypath.values()),'distinct actual source root')
 for r,s,z in zip(rows,want,dynamic):
  for k in ('path','name','originalName','parent','owner','glazing'):need(type(r[k])is type(s[k])and r[k]==s[k],'exact current source mesh '+k+' '+s['name'])
  need(type(r['visible'])is bool and type(r['ancestorVisible'])is bool and r['visible']is z['visible']and r['ancestorVisible']is z['ancestorVisible'],'actual exact source own/ancestor visibility')
  need(near(r['matrix'],z['matrix'],1e-9)and len(r['matrix'])==len(r['inverse'])==16 and near(mat4(r['matrix'],r['inverse']),I,1e-7),'exact independent source world transform and inverse')
  need(near(r['material'],s['material'],1e-10),'exact current source material, opacity, map and label metadata')
  for k in ('position','normal','uv','index'):attr_check(r[k],s[k],g['rawGeometry'])
  path=tuple(r['path'][:-1]);owner=r['parentUUID'];need(path not in parents or parents[path]==owner,'native siblings share exact parent path');need(owner not in reverse or reverse[owner]==path,'native parent paths distinct');need((owner==bypath[path])if path in bypath else(owner not in bypath.values()),'native parent path actual owner')
  parents[path]=owner;reverse[owner]=path;ids[tuple(r['path'])]=(r['uuid'],owner)
  labels=[m['label']for m in s['material']if m['label']is not None]
  if labels:
   need(len(labels)==1 and 'labelPaint'in r,'exact actual native source physical label paint')
   label_verify(r['labelPaint'],labels[0],g['rawGeometry'],paintIDs,r['name'],dist)
  else:need('labelPaint'not in r,'no foreign source native paint')
 if a in ('enhanced','direct'):
  q=E['sourceWafer']['paths'][a];w=g['source']['wafer'];need(parents[tuple(q['root'])]==w['uuid'],'actual same original donor group path')
  for m in q['meshes']:
   r=next(r for r in rows if r['path']==m['path']);need(r['name']==m['name']and r['parentUUID']==w['uuid']and {k:v for k,v in r['position'].items()if k!='base64'}==m['position'],'actual exact same original wafer mesh and parent')
   old=waferIDs.setdefault(str(m['index']),r['uuid']);need(old==r['uuid'],'actual same native source wafer child UUID across mode/pose')
 old=history.get(a)
 if old is None:need(active not in {v[0]for v in history.values()},'distinct actual cached source root');history[a]=(active,ids)
 else:need(old==(active,ids),'exact cached source mesh and parent identities across current poses')
 return len(rows)
def rgb(h):return tuple(int(h.lstrip('#')[i:i+2],16)for i in (0,2,4))
def glyph_members(font,text,bbox,refbox,P,Q,weak,name=None):
 # One registration for the entire independently pinned authored line;
 # no per-member movement, rescale, or substitute glyph. Native AA may
 # extend a narrow pixel fringe, so test signed core and negative space
 # against one common translated reference at the actual source scale.
 score,dx,dy=max((len(P&(q:={(x+i,y+j)for x,y in Q}))/len(P|q),i,j)for i in range(-2,3)for j in range(-2,3))
 need(score>=.55,'actual native source label independently pinned whole silhouette')
 Qt={(x+dx,y+dy)for x,y in Q}
 def dil(S,k=1):return {(x+i,y+j)for x,y in S for i in range(-k,k+1)for j in range(-k,k+1)}
 def ero(S):return {(x,y)for x,y in S if all((x+i,y+j)in S for i in (-1,0,1)for j in (-1,0,1))}
 Pd,Qd,Qwide=dil(P),dil(Qt),dil(Qt,2);Pc,Qc=ero(P),ero(Qt)
 offset=3-bbox[0]-refbox[0]+dx
 for i,ch in enumerate(text):
  L=math.floor(offset+font.getlength(text[:i]));R=math.ceil(offset+font.getlength(text[:i+1]))
  if i==0:L=min(L,min(x for x,y in P|Qt|weak))
  if i==len(text)-1:R=max(R,max(x for x,y in P|Qt|weak)+1)
  part=lambda a:{(x,y)for x,y in a if L<=x<R}
  pp,qq,pc,qc,low=map(part,(P,Qt,Pc,Qc,weak))
  if ch.isspace():
   need(len(low-Qwide)<=2,'actual source whitespace negative-space, no invented glyph')
   continue
  need(qq and pp,'actual independently pinned source character silhouette '+ch)
  pos=qc or qq;neg=pc or pp;miss,extra,weak_extra=len(pos-Pd),len(neg-Qd),len(low-Qwide);iou=len(pp&qq)/len(pp|qq)
  # Exact native source-pinned AA only for actual known authored glyph roles.
  aa=(name,text,font.size,i,ch)
  narrow=(aa in (('Front nominal warning','DRY INSPECTION',23,7,'P'),('Front nominal warning','NO LIVE CONTROL',23,0,'N'),('Front nominal warning','NO LIVE CONTROL',23,10,'N'))and miss==extra==weak_extra==0)or (aa==('Key legend stop','STOP',45,0,'S')and miss==0 and extra<=2 and weak_extra<=2)
  if aa==('Key legend stop','STOP',45,0,'S'):
   # Source S and 5 share much of the silhouette. The exact observed
   # source Skia S is within .006 of the alternative reference, while
   # the forged 5 exceeds the source IoU by .136. Compare both at the
   # already fixed same whole-line origin and native source font size.
   from PIL import ImageDraw
   alt=Image.new('L',(bbox[2]-bbox[0]+6,bbox[3]-bbox[1]+6))
   ImageDraw.Draw(alt).text((3-bbox[0]+(font.getlength(text)-font.getlength('5TOP'))/2,3-bbox[1]),'5TOP',font=font,fill=255)
   A=part({(x-refbox[0]+dx,y-refbox[1]+dy)for y in range(alt.height)for x in range(alt.width)if alt.getpixel((x,y))>=128})
   need(A and len(pp&A)/len(pp|A)<=iou+.02,'actual source STOP S cannot be the alternate pinned 5 silhouette at the same native placement')
  need(iou>=.70 or (narrow and iou>=.65),'actual independently pinned source character silhouette '+ch)
  need(miss<=max(2,math.ceil(.06*len(pos)))and extra<=max(2,math.ceil(.06*len(neg)))and weak_extra<=max(2,math.ceil(.04*len(qq))),'actual exact source character signed core and negative-space '+ch)
 return True
def label_verify(q,m,raw,history,name,dist):
 from PIL import ImageFont,ImageDraw
 need(type(q['id'])is int and q['id']>0 and q['width']==max(16,round(m['width_mm']*8))and q['height']==max(16,round(m['height_mm']*8))and type(q['bytes'])is int and q['bytes']>0 and re.fullmatch('[0-9a-f]{64}',q['sha256']),'actual exact physical label native canvas size/digest')
 calls=q['calls'];w,h=q['width'],q['height'];need(calls[0]['kind']=='clear'and calls[0]['args']==[0,0,w,h]and [r['ordinal']for r in calls]==sorted({r['ordinal']for r in calls}),'exact final native paint call order')
 prefix=['clear']+(['fill']if m['background']else[]);lineCount=len(m['lines']);need(lineCount>0 and [r['kind']for r in calls[:len(prefix)]]==prefix,'exact initial source native authored label paint')
 if m['background']:need(calls[1]['args']==[0,0,w,h]and rgb(calls[1]['fillStyle'])==rgb(m['background']),'exact source physical label background paint')
 textRows=calls[-lineCount:];measure=calls[len(prefix):-lineCount];need([r['kind']for r in textRows]==['text']*lineCount and [r['kind']for r in measure]==['measure']*len(measure)and len(measure)>=lineCount and len(measure)%lineCount==0,'actual complete native source measure candidates then exact text paint')
 texts=textRows;need([r['args'][0]for r in texts]==m['lines'],'actual exact authored physical text order')
 fontPath=dist/'fonts/twentieth-century/Twentieth-Century-Bold.ttf';need(fontPath.is_file(),'exact pinned independent geometric bold font')
 def face(r,t):
  match=re.fullmatch(r'(?:normal )?(?:700|bold) ([0-9]+)px (?:"Twentieth Century"|Twentieth Century)',r['font']);need(match and r['fontReady']is True and r['align']=='center'and r['baseline']=='middle','actual native pinned bold source label face')
  size=int(match[1]);f=ImageFont.truetype(str(fontPath),size);v=r['metrics'];bb=f.getbbox(t)
  need(set(v)=={'width','actualBoundingBoxLeft','actualBoundingBoxRight','actualBoundingBoxAscent','actualBoundingBoxDescent'}and all(num(x)for x in v.values())and abs(v['width']-f.getlength(t))<=max(2,.02*v['width']),'actual native source independent pinned font metric width')
  n=v['actualBoundingBoxAscent']+v['actualBoundingBoxDescent'];h=bb[3]-bb[1]
  narrow=size==45 and (name,t)in (('Front nominal warning','DRY INSPECTION'),('Front nominal warning','NO LIVE CONTROL'),('Key legend down','DOWN'),('Key legend right','RIGHT'),('Key legend start','START'),('Key legend stop','STOP'),('Key legend pause','PAUSE')) and n==28 and h==31
  need(abs(n-h)<=max(2,.06*size)or narrow,'actual native source independent pinned font metric extent');return size
 initial=math.floor(.82*h/lineCount);groups=[measure[i:i+lineCount]for i in range(0,len(measure),lineCount)]
 need(initial-len(groups)+1>=5,'actual bounded source physical largest-fit loop')
 for i,group in enumerate(groups):
  size=initial-i;need([r['args']for r in group]==[[t]for t in m['lines']]and all(face(r,t)==size for r,t in zip(group,m['lines'])),'actual source paint candidate sequence all exact source text and descending font sizes')
  total=max(max(r['metrics']['actualBoundingBoxAscent']+r['metrics']['actualBoundingBoxDescent']for r in group),size*.85)*1.12
  fits=all(r['metrics']['width']<=w*.90 for r in group)and total*lineCount<=h*.90
  need(fits is(i==len(groups)-1),'actual first native source largest fitting label candidate, no skipped or arbitrary small font')
 final=groups[-1];size=initial-len(groups)+1;dy=max(max(r['metrics']['actualBoundingBoxAscent']+r['metrics']['actualBoundingBoxDescent']for r in final),size*.85)*1.12
 for i,(r,t,measured) in enumerate(zip(texts,m['lines'],final)):
  need(face(r,t)==size and r['metrics']==measured['metrics']and rgb(r['fillStyle'])==rgb(m['ink'])and r['args'][1]==w/2 and near(r['args'][2],h/2+(i-(lineCount-1)/2)*dy,1e-9),'actual exact source native measured fit and centered authored text coordinates')
 signature={k:q[k]for k in ('id','width','height','calls','bytes','sha256')}
 prior=history.setdefault(name,signature);need(prior==signature,'same native source physical plaque bitmap and paint across current poses')
 if not raw:need('base64'not in q,'no surplus repeated source label raw');return
 b=base64.b64decode(q['base64'],validate=True);need(len(b)==q['bytes']and SHA(b)==q['sha256'],'actual native source physical PNG bytes')
 with Image.open(io.BytesIO(b))as im:
  need(im.size==(w,h),'actual physical source PNG size');im=im.convert('RGBA')
  ink=rgb(m['ink']);paper=rgb(m['background'])if m['background']else None
  covered=set()
  for r in texts:
   v=r['metrics'];t,x,y=r['args'];L=max(0,math.floor(x-v['actualBoundingBoxLeft'])-2);R=min(w,math.ceil(x+v['actualBoundingBoxRight'])+2);T=max(0,math.floor(y-v['actualBoundingBoxAscent'])-2);B=min(h,math.ceil(y+v['actualBoundingBoxDescent'])+2)
   need(R>L and B>T,'actual native physical source text ink rectangle')
   def alpha(px):
    if paper is None:return px[3]/255
    d=[ink[i]-paper[i]for i in range(3)];return sum((px[i]-paper[i])*d[i]for i in range(3))/sum(i*i for i in d)
   pts={(xx,yy)for yy in range(T,B)for xx in range(L,R)if alpha(im.getpixel((xx,yy)))>=.5};need(len(pts)>=max(3,len(t.replace(' ',''))*2),'actual nonblank native source physical text raster')
   # Actual full native text support must match independent pinned glyph shape
   # and metrics, not just a painted colored rectangle. Compare tight binary
   # masks in the same native pixel scale, with bounded one-pixel registration.
   aa=(min(x for x,y in pts),min(y for x,y in pts),max(x for x,y in pts)+1,max(y for x,y in pts)+1)
   f=ImageFont.truetype(str(fontPath),int(re.search(r'([0-9]+)px',r['font'])[1]));bb=f.getbbox(t);ref=Image.new('L',(bb[2]-bb[0]+6,bb[3]-bb[1]+6));ImageDraw.Draw(ref).text((3-bb[0],3-bb[1]),t,font=f,fill=255);rp={(xx,yy)for yy in range(ref.height)for xx in range(ref.width)if ref.getpixel((xx,yy))>=128};need(rp,'independent actual pinned glyph shape')
   refbox=(min(x for x,y in rp),min(y for x,y in rp),max(x for x,y in rp)+1,max(y for x,y in rp)+1)
   need(abs((aa[2]-aa[0])-(refbox[2]-refbox[0]))<=max(3,.025*(aa[2]-aa[0]))and abs((aa[3]-aa[1])-(refbox[3]-refbox[1]))<=max(3,.06*(aa[3]-aa[1])),'actual native source label ink extent matches pinned font')
   P={(x-aa[0],y-aa[1])for x,y in pts};Q={(x-refbox[0],y-refbox[1])for x,y in rp}
   weak={(xx-aa[0],yy-aa[1])for yy in range(T,B)for xx in range(L,R)if alpha(im.getpixel((xx,yy)))>=.15}
   glyph_members(f,t,bb,refbox,P,Q,weak,name)
   covered.update((xx,yy)for yy in range(T,B)for xx in range(L,R))
  # Strong painted pixels outside all actual source text rectangles may not
  # be invented. Preserve source paper/transparent clearance everywhere.
  for yy in range(h):
   for xx in range(w):
    px=im.getpixel((xx,yy));a=alpha(px)
    if (xx,yy)not in covered:need(a<.12,'foreign native physical label ink outside exact source text')
    if paper is not None:
     need(-.02<=a<=1.02 and max(abs(px[i]-(paper[i]+a*(ink[i]-paper[i])))for i in range(3))<=3,'actual exact source paper/ink composite palette')
    elif px[3]>0:need(max(abs(px[i]-ink[i])for i in range(3))<=max(4,math.ceil(2/max(a,.005))),'actual source transparent ink palette')
def camera_check(c,s,frames,allow_lost=False,zero=False):
 need(c is not None and all(c[k]==s[k]for k in STATE_KEYS)and c['currentCanvas']is True and ints(c['backing'],2)and num(c['pixelRatio'])and c['pixelRatio']==1,'actual source current perspective camera identity')
 r=c['rect'];need((zero and r['height']==0 and r['width']>0)or rect(r),'actual finite source viewport')
 need(all(num(c[k])for k in ('fov','aspect','zoom','near','far'))and near(c['near'],.003)and near(c['far'],8)and c['zoom']==1 and 0<c['fov']<90,'actual exact source perspective optical parameters')
 if not zero:need(c['backing']==[math.floor(r['width']),math.floor(r['height'])]and near(c['aspect'],r['width']/r['height'],1e-10),'actual source backing and aspect')
 m,p,v=c['matrix'],c['projection'],c['inverse'];need(all(isinstance(x,list)and len(x)==16 and all(num(y)for y in x)for x in (m,p,v))and near([m[i]for i in (3,7,11,15)],[0,0,0,1])and near(m[12:15],c['position']),'actual finite native affine current camera')
 A,B,C=[m[i:i+3]for i in (0,4,8)];need(all(near(sum(x*x for x in q),1,1e-8)for q in (A,B,C))and all(abs(sum(x*y for x,y in zip(a,b)))<=1e-8 for a,b in ((A,B),(A,C),(B,C)))and near([A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]],C,1e-8),'actual native right-handed camera basis')
 f=1/math.tan(math.radians(c['fov'])/2);n,z=c['near'],c['far'];want=[f/c['aspect'],0,0,0,0,f,0,0,0,0,-(z+n)/(z-n),-1,0,0,-2*z*n/(z-n),0]
 need(near(p,want,1e-8)and near(mat4(p,v),I,1e-7),'independent source perspective projection/inverse')
 need(type(c['nativeLost'])is bool and (allow_lost or not c['nativeLost']),'actual source graphics usability')
 frame=frames.get(c['renderOrdinal']);need(frame and frame['scene']==c['scene']and frame['camera']==c['camera']and frame['context']==c['context']and frame['backing']==c['backing']and near(frame['cameraMatrix'],m)and near(frame['projection'],p),'actual current source camera matches last completed native draw')
 if not(c['nativeLost']or zero):need(frame['source']==s and near(frame['rect']['width'],r['width'])and near(frame['rect']['height'],r['height']),'actual native latest source pose and CSS viewport size')
def camera_latest(q,frames):
 prior=[v for v in frames.values()if v['afterOrdinal']<q['ordinal']];need(prior and q['camera']['renderOrdinal']==max(prior,key=lambda v:v['afterOrdinal'])['ordinal'],'actual latest completed current source draw')
def named_camera(c,asset,view):
 r=c['rect'];a=oracle(['--camera',asset,view,r['width'],r['height']]);need(all(near(c[k],v,1e-8)for k,v in a.items()),'actual current independently modeled named source camera')
ASSET_TEXT=[('enhanced','Photo-informed physical reconstruction'),('direct','Original metric model (unchanged)'),('history','Historical installed Palace model (unchanged)')]
def options(q,selected,roster,id):
 need(q['id']==id and q['tag']=='SELECT'and q['current']is True and q['value']==selected and type(q['disabled'])is bool and q['options']==[dict(value=a,text=b,disabled=False,selected=a==selected)for a,b in roster],'actual exact native source SELECT roster')
VIEW_DOM=('whole','front','rear','lid','bowl','chuck','rack','controller','feet')
STATIC_CID={'astroCidVrtub4zw':''}
def compiled_label_scope(html):
 class Label(HTMLParser):
  def __init__(self):super().__init__(convert_charrefs=True);self.rows=[]
  def handle_starttag(self,tag,attrs):
   if any(k=='id'and v=='laur-doc-part-label'for k,v in attrs):
    need(len(attrs)==len(dict(attrs)),'exact source compiled label unique attributes');self.rows.append((tag,dict(attrs)))
 p=Label();p.feed(html);need(len(p.rows)==1,'exact unique compiled current source label owner')
 tag,a=p.rows[0];need(tag=='div'and a.get('class')=='laur-floating-label'and 'hidden'in a and {k:v for k,v in a.items()if k.startswith('data-')}=={'data-astro-cid-vrtub4zw':None},'exact source compiled static empty scoped label attribute')
 return STATIC_CID.copy()
def label_dataset(lab,held,scope):
 d=lab['dataset'];need(type(d)is dict and scope==STATIC_CID and all(d.get(k)==v for k,v in scope.items()),'actual current exact compiled source static label dataset')
 if lab['hidden']:
  need(d==scope and lab['style']['display']=='none'and lab['style']['visibility']=='hidden','actual hidden source clear dynamic label and exact native unpainted state')
 else:need(not held and set(d)==set(scope)|{'anchorX','anchorY','sourcePart','sourceAsset','shifted'},'actual exact active source dynamic dataset and static owner')
 if held:need(lab['hidden']is True,'held source has no stale label')
 return True
def snapshot_check(q,E,frames,viewport,zero=False,scope=STATIC_CID):
 s=q['source'];source_state(s,E);c=q['camera'];camera_check(c,s,frames,True,zero);camera_latest(q,frames);p=s['pose'];a=q['controls'];l=q['layout'];held=zero or c['nativeLost']
 options(a['asset'],s['asset'],ASSET_TEXT,'laur-doc-asset-mode');options(a['part'],s['chosen'],[(x['id'],x['label'])for x in E['parts'][s['asset']]],'laur-doc-part')
 need(a['labelToggle'] is True,'exact default checked physical source label control, no toggle action')
 need(a['asset']['disabled']is held and a['part']['disabled']is held,'actual terminal current source selector availability')
 enabled=not held and s['asset']=='enhanced'
 for k,disabled,text,pressed in [('latch',not enabled or p['lidOpen']!=0,'Return dry latch'if p['latchOpen']==1 else'Release dry latch',p['latchOpen']==1),('lid',not enabled or p['latchOpen']!=1,'Close dry lid'if p['lidOpen']==1 else'Open dry lid',p['lidOpen']==1),('wafer',not enabled or p['lidOpen']!=1 or p['latchOpen']!=1,'Seat same dry wafer'if s['custody']=='stage'else'Return same dry wafer',s['custody']=='chuck'),('key',not enabled or (not s['chosen'].startswith('key-')and p['pressed']is None),'Release inert key'if p['pressed']else'Press selected inert key',p['pressed']is not None)]:
  e=a[k];need(e==dict(id='laur-doc-'+k+'-preview',tag='BUTTON',current=True,text=text,disabled=disabled,pressed=str(pressed).lower()),'actual exact current source physical button '+k)
 need([v['view']for v in a['views']]==list(VIEW_DOM)and all(v['current']is True and v['hidden']is(v['view']not in E['views'][s['asset']])and v['disabled']is held for v in a['views']),'actual exact current named view roster')
 if held:need('Dry pose parked; no material or hardware operation.'in a['status'],'truthful actual held documentary source status')
 else:
  status={'enhanced':'Photo-informed nominal dry physical reconstruction. No hardware, coating or actual spindle rotation.','direct':'Original metric model retained without new physical modifications.','history':'Historical installed Palace geometry retained in its original metric coordinates.'};need(a['status']==status[s['asset']],'actual current truthful separate source status')
 need(l['viewport']==viewport and all(l[k]['scroll'][0]<=l[k]['client'][0]for k in ('root','body'))and l['scroll'][0]==0,'actual no current root/body horizontal overflow')
 need(l['canvas']['id']==DOC and l['canvas']['tag']=='CANVAS'and l['owner']['id']=='laur-doc-viewport'and l['owner']['tag']=='DIV'and l['canvas']['current']is l['owner']['current']is True and l['canvas']['rect']==c['rect']and inside(c['rect'],l['owner']['rect']),'actual exact current canvas parent/layout')
 if not zero:need(l['canvas']['inlineStyle']['touchAction']=='none'and l['canvas']['inlineStyle']['height']=='','actual preserved current native OrbitControls style')
 for e in l['elements']:
  need(e['current']is True and (e['id']==DOC and zero or rect(e['rect']))and e['rect']['x']>=-.02 and e['rect']['right']<=l['root']['client'][0]+.02,'actual current responsive source owner/control layout')
 lab=l['label'];need(lab['current']is True and lab['text']==next(x['label']for x in E['parts'][s['asset']]if x['id']==s['chosen']),'actual source chosen label owner text')
 label_dataset(lab,held,scope)
 if not lab['hidden']:
  d=lab['dataset'];need(d['sourceAsset']==s['asset']and d['sourcePart']==s['chosen']and d['shifted']in ('true','false')and rect(lab['rect'])and inside(lab['rect'],c['rect'])and lab['scroll'][0]<=lab['client'][0]and lab['scroll'][1]<=lab['client'][1]and 0<=float(d['anchorX'])<=c['rect']['width'] and 0<=float(d['anchorY'])<=c['rect']['height'],'actual source label current box inside exact positive viewport')
 need(any(f['family'].replace(chr(34),'').replace(chr(39),'')=='Twentieth Century'and f['weight']=='700'and f['style']=='normal'and f['status']=='loaded'for f in l['fonts']),'actual current loaded pinned native physical label primary face')
 need(q['graphics']['context']==c['context']and q['graphics']['bad']==0 and q['graphics']['nativeLost']is c['nativeLost']and q['graphics']['lastFrame']==c['renderOrdinal']and q['theme']in ('light','dark'),'actual exact current graphics identity and theme')
def anchor_check(q):
 l=q['layout']['label'];c=q['camera'];s=q['source'];r=c['rect']
 a=oracle(['--anchor'],dict(asset=s['asset'],pose=s['pose'],camera=c,width=r['width'],height=r['height'],owner=s['chosen']))
 need(q['controls']['labelToggle'] is True,'exact current source label control')
 if l['hidden']:need(a is None,'actual current source visible anchor not silently omitted');return
 need(a and near([float(l['dataset']['anchorX']),float(l['dataset']['anchorY'])],a['local'],.08),'actual exact independent visible reciprocal source label anchor')
 x,y=a['local'];b=l['rect'];ix=min(.5,(r['width']-b['width'])/2);iy=min(.5,(r['height']-b['height'])/2);wantX=r['x']+x-b['width']/2;wantY=r['y']+y-1.1*b['height'];left=min(max(wantX,r['x']+ix),r['right']-b['width']-ix);top=min(max(wantY,r['y']+iy),r['bottom']-b['height']-iy)
 need(near([b['x'],b['y']],[left,top],.08)and l['dataset']['shifted']==str(left!=wantX or top!=wantY).lower(),'actual measured source label clamp and separate true anchor')
def native_clock(q,N,raw,events,terminal=False):
 need(q['documentToken']==N['documentToken'] and q['timeOrigin']==N['timeOrigin'] and q['url']==N['url'] and q['raw']==raw and q['rawUnits']==units(raw),'exact same current native document/custody bytes')
 if not terminal:need(q['writes']==0,'no documentary durable source mutation')
 def add(o,t):
  need(type(o)is int and o>0 and num(t)and t>=0 and o not in events,'unique finite current source native ordinal')
  events[o]=t
 add(q['ordinal'],q['time'])
 for n,t in (('afterOrdinal','afterTime'),('resolvedOrdinal','resolvedTime')):
  if n in q:need(q[n]>q['ordinal']and q[t]>=q['time'],'native source completion follows start');add(q[n],q[t])
def finite_seq(d,keys):return all(num(d[k])and d[k]>=0 for k in keys)
def pause_at(pauses,t,driver=False):
 need(type(t)is int and t>0,'exact finite native monotonic transport clock')
 q=[p for p in pauses if p['observedNs']<=t]
 if not q:return None
 p=q[-1]
 return p['ordinal']if t<p['resumedNs'if driver else'resumeCallNs']else None
def native_tree_pause_proof(fe,pauses,F):
 # This mirrors producer's native activePauseOrdinal lifecycle. A reentrant
 # pause supersedes an older pause only after the latter sent Debugger.resume.
 # The physical token retires at the resume command, not its later callback.
 # The driver response token stays live through that callback; newer pauses
 # supersede older tokens without requiring their return order. A query/return
 # requires both physical and driver idle, while the response may legitimately
 # name an actual outstanding driver resume callback. An older callback retires
 # only itself and can leave a newer active pause intact.
 prev=None
 for p in pauses:
  a,b,c=(p[k]for k in ('observedNs','resumeCallNs','resumedNs'))
  need(all(type(v)is int and v>0 for v in (a,b,c))and a<b<=c and (prev is None or prev['observedNs']<a),'exact native pause monotonic chronology')
  expected=pause_at(pauses[:p['ordinal']-1],a,True)
  need(type(p['previousActivePauseOrdinal'])is type(expected)and p['previousActivePauseOrdinal']==expected and (expected is None or pauses[expected-1]['resumeCallNs']<a),'exact native reentrant pause causal resume call')
  active=pause_at(pauses,c,True)
  need(type(p['activePauseOrdinalAfterResume'])is type(active)and p['activePauseOrdinalAfterResume']==active and type(p['pausedAfterResume'])is bool and p['pausedAfterResume']is(active is not None),'exact actual driver after-resume token; older callback may not retire newer active pause')
  prev=p
 for q in (x for x in fe if x['kind']=='unpausedTreeQuery'):
  es=[x for x in fe if x['kind']=='unpausedTreeConfirm'and x['params']['queryEventOrdinal']==q['ordinal']]
  zs=[x for x in fe if x['kind']=='unpausedTreeReturn'and x['params']['queryEventOrdinal']==q['ordinal']]
  need(len(es)==len(zs)==1,'exact unique native tree query/response/return');e,z=es[0],zs[0];qp,ep,zp=q['params'],e['params'],z['params']
  qt,et,zt=q['observedNs'],e['observedNs'],z['observedNs']
  need(qt<et<zt and qp['queryCallNs']==ep['queryCallNs']==qt and qp['frameEventOrdinal']==ep['frameEventOrdinal']==zp['frameEventOrdinal'] and qp['frame']==F and qp['paused']is False and zp['paused']is False and qp['activePauseOrdinal']is None and zp['activePauseOrdinal']is None and zp['responseEventOrdinal']==e['ordinal'],'exact native Page query/confirm/return clock and frame identity')
  need(pause_at(pauses,qt)is None and pause_at(pauses,zt)is None and pause_at(pauses,qt,True)is None and pause_at(pauses,zt,True)is None and type(ep['responseActivePauseOrdinal'])is type(pause_at(pauses,et,True))and ep['responseActivePauseOrdinal']==pause_at(pauses,et,True) and (pause_at(pauses,et)is None or ep['responseActivePauseOrdinal']==pause_at(pauses,et)),'native Page query and return require actual physical and driver idle; response records exact outstanding pause')
def native_frame_viewport(r):
 # The exact Playwright native context uses device_scale_factor=1. Three r182
 # WebGLRenderer.setSize floors the drawing buffer, whereas setViewport
 # rounds CSS width/height * native renderer pixel ratio independently.
 b=r['rect'];ratio=r['pixelRatio'];need(rect(b)and type(ratio)in(int,float)and ratio==1 and all(ints(r[k],2)for k in ('backing','backingAfter'))and all(ints(r[k],4)for k in ('viewport','viewportAfter')),'exact native source CSS viewport/current renderer DPR and typed values')
 backing=[math.floor(b[k]*ratio)for k in ('width','height')]
 viewport=[0,0,*[math.floor(b[k]*ratio+.5)for k in ('width','height')]]
 need(r['backing']==r['backingAfter']==backing and min(backing)>0 and r['viewport']==r['viewportAfter']==viewport,'exact distinct floor drawing buffer and rounded native Three viewport, no tolerance')
 return True
def observed_path(url,origin):
 u=urllib.parse.urlsplit(url);need(u.scheme+'://'+u.netloc==origin and u.path.startswith('/')and '..'not in u.path.split('/')and '%'not in u.path and not u.fragment,'exact current local native URL');return u.path+'index.html'if u.path.endswith('/')else u.path,u.query
REFERENCE_IMAGES={'/equipment/02-07/reference-front.png':'Existing site-authored Laurell front model','/equipment/02-07/reference-open-bowl.png':'Existing site-authored Laurell open-bowl model','/equipment/02-07/reference-rear-side.png':'Existing site-authored Laurell rear model'}
def exact_reference_image(html,path):
 need(path in REFERENCE_IMAGES,'exact finite original source image path')
 class Images(HTMLParser):
  def __init__(self):super().__init__(convert_charrefs=True);self.owners=[]
  def handle_starttag(self,tag,attrs):
   if tag!='img'or not any(k=='src'and v==path for k,v in attrs):return
   need(len({k for k,v in attrs})==len(attrs),'unique native source image attributes')
   self.owners.append(dict(attrs))
 p=Images();p.feed(html);p.close();need(len(p.owners)==1 and p.owners[0].get('src')==path and p.owners[0].get('alt')==REFERENCE_IMAGES[path]and p.owners[0].get('loading')=='lazy','exact same source HTML lazy image and alt owner');return True
def css_rgb(c):
 match=re.fullmatch(r'rgb\((\d+), (\d+), (\d+)\)',c);need(match and all(0<=int(v)<=255 and str(int(v))==v for v in match.groups()),'actual source solid canonical CSS RGB palette');return tuple(map(int,match.groups()))
def transport_owner(r,R,dist,origin,sites,T=None,ctx=None):
 path,query=observed_path(r['url'],origin);kind=r['type'];init=r['initiator'];need(type(init)is dict and type(kind)is str,'actual typed native initiator/resource')
 allowed={'/styles/theme.css':'v=2','/scripts/theme.js':'v=3'}
 need(query==allowed.get(path,''),'exact finite source publication query; no arbitrary query aliases')
 parents={v['url']:v for v in R.values()};need(len(parents)==len(R),'exact unique current document source request URLs')
 def parent(url,kinds):
  need(url in parents and parents[url]['type']in kinds,'exact actual same-document observed source resource owner');p,_=observed_path(url,origin);f=dist/p.lstrip('/');need(f.is_file(),'exact actual admitted parent bytes');return f.read_text(encoding='utf8')
 root=origin+ROOT
 def literal(text,p):
  return any(x in text for x in ('"'+p+'"',"\x27"+p+"\x27",'"./'+p.split('/')[-1]+'"',"\x27./"+p.split('/')[-1]+"\x27",'"'+p.split('/')[-1]+'"',"\x27"+p.split('/')[-1]+"\x27"))
 if path==ENTRY:need(kind=='Document' and init['type']=='other'and r['url']==root,'exact actual current root HTML navigation');return
 if path=='/favicon.ico':need(kind=='Other' and init['type']=='other','exact site icon native request');return
 if kind=='Stylesheet':
  need(path.startswith('/styles/')or path.startswith('/_astro/')and path.endswith('.css'),'exact current source stylesheet class')
  need(init['type']=='parser'and init['url']==root and literal(parent(root,{'Document'}),urllib.parse.urlsplit(r['url']).path+('?' + query if query else '')),'actual source current declared HTML stylesheet')
 elif kind=='Font':
  need(path.startswith('/fonts/')and path.endswith(('.otf','.ttf','.woff','.woff2'))and init['type']=='parser','exact source native font resource')
  css=parent(init['url'],{'Stylesheet'});need(path in css or path.split('/')[-1]in css,'actual current source stylesheet font-face URL')
 elif kind=='Script':
  need(path in ('/scripts/theme.js','/scripts/viewer-theme.js')or path.startswith('/_astro/')and path.endswith('.js')or path=='/vendor/three/OrbitControls.js','exact current source JS resource class')
  if init['type']=='parser':need(init['url']==root and literal(parent(root,{'Document'}),path+('?' + query if query else '')),'actual current declared HTML source script')
  else:
   need(init['type']=='script','actual native source script import')
   frames=init.get('stack',{}).get('callFrames',[]);owner=init.get('url')if not frames else frames[0]['url'];txt=parent(owner,{'Document','Script'})
   need(literal(txt,path),'actual same-document script source dependency literal')

 elif kind=='Image':
  need(path in REFERENCE_IMAGES and init.get('type')in ('parser','other')and (init['type']!='parser'or init.get('url')==root),'exact source native lazy image only');exact_reference_image(parent(root,{'Document'}),path)
 elif kind=='Fetch':
  top,ownerPath,call=fetch_top(init,R,dist,origin,T,ctx)
  need(path in SOURCE_ASSET_PATHS and ownerPath==sites[0]['file'] and all(v['file']==ownerPath and v['assetFetch']==sites[0]['assetFetch']for v in sites),'actual exact source dynamic registry original asset only')
  site=sites[0]['assetFetch'];need(site['line']==top['lineNumber']==site['endLine']and site['column']<=top['columnNumber']<site['endColumn']and call.startswith('fetch('),'actual immediate source native fetch inside exact frozen AST call')
 else:need(False,'unexpected actual current native resource type')

SOURCE_ASSET_PATHS={'/equipment/02-07/laurell.glb','/simulations/crystal-palace/working-models/02-07.glb.gz'}
def script_location(url,line,column,R,dist,origin,T,ctx,scriptId=None):
 parents=[v for v in R.values()if v['url']==url and v['type']=='Script'];need(len(parents)==1,'actual same-document requested script source owner')
 path,_=observed_path(url,origin);f=dist/path.lstrip('/');need(f.is_file(),'actual admitted native script body')
 if scriptId is not None:
  seen=[q for q in T['scripts']if q['scriptId']==scriptId];need(len(seen)==1 and seen[0]['url']==url and seen[0]['isModule']is True and seen[0]['executionContextId']==ctx['id'],'actual native compiled current default script context')
 need(type(line)is int and line>=0 and type(column)is int and column>=0,'exact typed native source location')
 lines=f.read_text().split('\n');need(line<len(lines),'actual source line');units=lines[line].encode('utf-16-le');need(2*column<len(units),'actual source UTF16 column')
 return path,units[2*column:].decode('utf-16-le')
def fetch_top(init,R,dist,origin,T,ctx):
 stack=init.get('stack',{}).get('callFrames',[]);need(init.get('type')=='script'and type(stack)is list and stack,'actual immediate source native Fetch')
 top=stack[0];need(type(top.get('scriptId'))is str and top['scriptId'],'actual immediate native source parsed script ID')
 path,call=script_location(top['url'],top['lineNumber'],top['columnNumber'],R,dist,origin,T,ctx,top['scriptId'])
 return top,path,call
def stack_vendor(stack,operation,R,dist,origin,T,ctx):
 # The producer's wrapper frame itself is an init-script line with no
 # source URL. The first anchored current-origin source frame must own
 # the exact vendor operation; no lower or diagnostic URL mention rescue.
 need(type(stack)is str,'actual native Blob call stack')
 prefix=re.escape(origin)
 hits=[]
 for line in stack.splitlines()[1:]:
  m=re.fullmatch(r'\s*at (?:[^()]* \()?('+prefix+r'/_astro/[^():\s]+\.js):([0-9]+):([0-9]+)\)?\s*',line)
  if m:hits.append(m);break
 need(len(hits)==1,'actual first source module frame in Blob stack');m=hits[0];seen=[q for q in T['scripts']if q['url']==m[1]and q['isModule']is True and q['executionContextId']==ctx['id']];need(len(seen)==1,'actual parsed current default source vendor Blob module');path,call=script_location(m[1],int(m[2])-1,int(m[3])-1,R,dist,origin,T,ctx,seen[0]['scriptId'])
 need(path.startswith('/_astro/GLTFLoader.')and (call.startswith('URL.'+operation+'(')or call.startswith('self.URL.'+operation+'(')or call.startswith(operation+'(')),'actual native pinned vendor source Blob URL operation')
 return True
def source_stack(stack,site,field,R,dist,origin,T,ctx):
 need(isinstance(stack,str)and stack.splitlines()[0]=='Error','actual typed native source stack')
 match=None
 for line in stack.splitlines()[1:]:
  m=re.fullmatch(r'\s*at (?:[^()]* \()?('+re.escape(origin)+r'/_astro/[^():\s]+\.js):([0-9]+):([0-9]+)\)?\s*',line)
  if m:match=m;break
 need(match is not None,'actual immediate current source stack frame')
 path,line,col=match[1],int(match[2])-1,int(match[3])-1;q=site[field]
 seen=[z for z in T['scripts']if z['url']==path and z['isModule']is True and z['executionContextId']==ctx['id']]
 need(len(seen)==1 and path==origin+site['file'] and line==q['line']==q['endLine'] and q['column']<=col<q['endColumn'],'actual exact native source AST call stack span')
 a,call=script_location(path,line,col,R,dist,origin,T,ctx,seen[0]['scriptId']);need(a==site['file'],'actual source compiled stack owner');return True
def integrity_check(N,source,R,dist,origin,T,ctx,sites):
 expected=[(source['direct']['bytes'],source['direct']['sha256']), (source['history']['bytes'],source['history']['sha256']),(source['history']['rawBytes'],source['history']['rawSha'])]
 rows=N['integrity'];need([(q['bytes'],q['sha256'])for q in rows]==expected,'exact native source direct, compressed history and decoded history digest roster')
 for q,(n,h)in zip(rows,expected):
  b=base64.b64decode(q['base64'],validate=True);need(q['algorithm']=='SHA-256'and len(b)==n and SHA(b)==h and q['ordinal']<q['resolvedOrdinal'],'actual source digest raw input and exact native result')
  source_stack(q['stack'],sites[0],'integrity',R,dist,origin,T,ctx)
 need(rows[0]['resolvedOrdinal']<N['binds'][0]['ordinal']and rows[1]['resolvedOrdinal']<rows[2]['ordinal']and rows[2]['resolvedOrdinal']<min(b['ordinal']for b in N['blobs']),'actual verified original bytes before first source parse/render and original historical native Blob decode')
def embedded_blob(N,source,R,dist,origin,T,ctx):
 rows=source['embedded'];blobs=N['blobs'];need(len(rows)==len(blobs)==9 and len({q['sha256']for q in rows})==9 and len({q['sha256']for q in blobs})==9 and len({q['blobURL']for q in blobs})==9,'exact nine unique original source historical PNG Blobs')
 result={};by={q['sha256']:q for q in rows}
 for b in blobs:
  e=by[b['sha256']];need(e['asset']=='history'and e['mime']=='image/png'and b['type']==e['mime']and b['size']==e['bytes']and b['base64']==e['base64']and b['documentURL']==b['url']==origin+ROOT and b['blobURL'].startswith('blob:'+origin+'/')and len(b['revocations'])==1,'exact native current source original PNG custody')
  data=base64.b64decode(b['base64'],validate=True);need(len(data)==e['bytes']and SHA(data)==e['sha256']and data[:8]==bytes.fromhex('89504e470d0a1a0a'),'exact original native source PNG bytes')
  with Image.open(io.BytesIO(data))as im:need(im.size==(e['width'],e['height']),'exact source original PNG dimensions')
  rev=b['revocations'][0];need(rev['blobURL']==b['blobURL']and rev['documentURL']==b['documentURL']and b['ordinal']<rev['ordinal']and b['ordinal']<b['resolvedOrdinal'],'actual native Blob URL creation/revocation and byte custody')
  stack_vendor(b['stack'],'createObjectURL',R,dist,origin,T,ctx);stack_vendor(rev['stack'],'revokeObjectURL',R,dist,origin,T,ctx);result[b['blobURL']]=(e,data)
 return result
def transport_check(T,N,source,sites,dist,root,origin):
 need(not any(T[k]for k in ('failures','redirects','debugErrors','paused','framePending'))and T['activePauseOrdinal']is None,'complete clean actual source native transport')
 F=T['frame'];need(F==T['frameCache']and F['url']==origin+ROOT and 'parentId'not in F,'current committed source root frame')
 fe=T['frameEvents'];need([x['ordinal']for x in fe]==list(range(1,len(fe)+1))and all(a['observedNs']<b['observedNs']for a,b in zip(fe,fe[1:])),'complete ordered actual native frame/context/script ledger')
 initial=[x for x in fe if x['kind']=='initialTree'];commits=[x for x in fe if x['kind']=='Page.frameNavigated'and 'parentId'not in x['params']['frame'] and x['params']['frame']['url']==origin+ROOT]
 need(len(initial)==len(commits)==1 and initial[0]['params']['frameTree']['frame']['url']=='about:blank'and initial[0]['ordinal']<commits[0]['ordinal']==T['frameCacheOrdinal']and commits[0]['params']['frame']==F,'exact initial blank then current source navigation')
 active={};printed=[]
 for x in fe:
  k=x['kind'];p=x['params']
  if k=='Runtime.executionContextCreated':need(p['context']['id'] not in active,'unique active native execution context');active[p['context']['id']]=p['context']
  elif k=='Runtime.executionContextDestroyed':active.pop(p['executionContextId'],None)
  elif k=='Runtime.executionContextsCleared':active.clear()
  elif k=='Debugger.scriptParsed':printed.append(p)
 need({str(k):v for k,v in active.items()}==T['liveContexts']and printed==T['scripts'],'exact native live context/script inventory')
 ctx=[x for x in active.values()if x.get('auxData',{}).get('isDefault')and x['auxData'].get('frameId')==F['id']]
 need(len(ctx)==1 and ctx[0]['origin']==origin,'exact current default native source context');ctx=ctx[0]
 for k in ('unpausedTreeQuery','unpausedTreeConfirm','unpausedTreeReturn'):need(sum(x['kind']==k for x in fe)==2,'two current native frame tree corroborations')
 for q in (x for x in fe if x['kind']=='unpausedTreeQuery'):
  e=[x for x in fe if x['kind']=='unpausedTreeConfirm'and x['params']['queryEventOrdinal']==q['ordinal']]
  z=[x for x in fe if x['kind']=='unpausedTreeReturn'and x['params']['queryEventOrdinal']==q['ordinal']]
  need(len(e)==len(z)==1 and q['ordinal']<e[0]['ordinal']<z[0]['ordinal']and q['params']['frame']==F and q['params']['paused']is False and z[0]['params']['paused']is False and z[0]['params']['responseEventOrdinal']==e[0]['ordinal'] and all(e[0]['params']['tree']['frameTree']['frame'][k]==F[k]for k in ('id','loaderId','url')),'exact independent unpaused current native tree response')
 need(len(T['breakpoints'])==2 and [x['site']for x in T['breakpoints']]==sites,'exact native source lexical breakpoint roster')
 bps={x['result']['breakpointId']:x['site']for x in T['breakpoints']};need(len(bps)==2,'distinct actual source lexical breakpoint IDs')
 grant=T['binds'];hits=T['nativeHits'];need(len(grant)==1 and [x['binding']for x in grant]==N['binds']and [x['binding']for x in hits]==N['hits'],'actual source lexical grant/hit wire exact native runtime receipts')
 pp=T['pauseEvents'];wire=grant+hits;need(len(pp)==len(wire)and [x['ordinal']for x in pp]==list(range(1,len(pp)+1))and len({x['pauseOrdinal']for x in wire})==len(pp),'complete native pause/resume grant roster')
 native_tree_pause_proof(fe,pp,F)
 by={x['pauseOrdinal']:x for x in wire}
 for p in pp:
  x=by[p['ordinal']];s=x['site'];bp=x['breakpoint'];loc=x['location'];sid=loc['scriptId']
  need(bps[bp]==s and p['hitBreakpoints']==[bp]and p['location']==loc and p['resume']=={}and p['observedNs']<p['resumeCallNs']<=p['resumedNs']and p['frame']==x['frame']==F['id']and p['loader']==x['loader']==F['loaderId']and p['url']==x['documentURL']==F['url'],'actual native current source pause and exact successful resume')
  need(p['frameEventOrdinal']==x['frameEventOrdinal']==commits[0]['ordinal'] and p['contextEventOrdinal']==x['contextEventOrdinal'] and p['scriptEventOrdinal']==x['scriptEventOrdinal'] and p['frameEventOrdinal']<p['contextEventOrdinal']<p['scriptEventOrdinal'],'actual current source context and compiled script chronology')
  ce=fe[p['contextEventOrdinal']-1];se=fe[p['scriptEventOrdinal']-1];need(ce['kind']=='Runtime.executionContextCreated'and ce['params']['context']==x['context']==ctx and se['kind']=='Debugger.scriptParsed' and se['params']==x['script'] and se['params']['scriptId']==sid and se['params']['url']==origin+s['file'] and se['params']['isModule'] is True and se['params']['executionContextId']==ctx['id'] and p['executionContextId']==ctx['id'],'exact native active source compiled module grant')
  need(loc['lineNumber']==s['line']==s['endLine']and s['column']<=loc['columnNumber']<s['endColumn']and x['actualBytes']==s['bytes']and x['actualSha']==s['sha256']and T['scriptSources'][sid]=={'bytes':s['bytes'],'sha':s['sha256']}and json.loads(x['bindingJSON'],object_pairs_hook=unique_pairs)==x['binding'],'exact actual emitted source AST site and lossless lexical grant')
 need(set(T['scriptSources'])=={x['location']['scriptId']for x in wire},'exact source script byte grants')
 R=T['requests'];P=T['responses'];Z=T['finished'];B=T['bodies'];S=T['serverBodies'];need(set(R)==set(P)==set(Z)==set(B)==set(S)and R,'complete actual native request/response/finish/body accounting')

 blobmap=embedded_blob(N,source,R,dist,origin,T,ctx);integrity_check(N,source,R,dist,origin,T,ctx,sites);ids=[];paths=[];blobRequests=[]
 for i,r in R.items():
  p=P[i];z=Z[i];b=B[i];q=S[i];ids.extend([r['order'],p['order'],z['order']]);u=urllib.parse.urlsplit(r['url'])
  need(r['method']=='GET'and p['status']==200 and r['type']==p['type'] and r['url']==p['url']and r['loaderId']==p['loaderId']==F['loaderId']and r['frameId']==p['frameId']==F['id']and r['documentURL']==F['url']and finite_seq(r,['timestamp'])and finite_seq(p,['timestamp'])and finite_seq(z,['time','bytes'])and r['timestamp']<=min(p['timestamp'],z['time'])and r['order']<p['order']<z['order'],'actual current native request response and callback order')
  need(b['representation']in('base64','UTF8')and type(b['nativeDecoded'])is bool and b['path']==q['path'],'actual native response body receipt')
  if b['nativeDecoded']:need(q=={'path':'/vendor/three/OrbitControls.js','bytes':38797,'sha256':'6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48'}and b=={'path':q['path'],'bytes':38794,'sha256':'a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991','representation':'UTF8','nativeDecoded':True}and r['type']=='Script','exact observed native BOM decoded vendor body')
  else:need({k:b[k]for k in ('path','bytes','sha256')}==q,'exact raw browser body')
  if r['url'].startswith('blob:'):
   need(r['url']in blobmap and r['type']=='Fetch'and b['representation']=='base64','actual exact original source native embedded image fetch')
   top,ownerPath,call=fetch_top(r['initiator'],R,dist,origin,T,ctx);need(ownerPath.startswith('/_astro/three.core.')and call.startswith('fetch('),'actual immediate pinned vendor ImageBitmapLoader fetch')
   e,data=blobmap[r['url']];path='source-embedded-png-'+e['sha256'];blobRequests.append(r['url'])
  else:
   transport_owner(r,R,dist,origin,sites,T,ctx)
   need(u.scheme+'://'+u.netloc==origin and not u.fragment and '..'not in u.path.split('/')and '%'not in u.path and u.path.startswith('/'),'actual safe source same-origin path')
   path=u.path+'index.html'if u.path.endswith('/')else u.path;f=dist/path.lstrip('/');ret=root/'published'/path.lstrip('/')
   need(f.is_file()and ret.is_file()and f.resolve().is_relative_to(dist.resolve())and ret.resolve().is_relative_to((root/'published').resolve()),'actual retained safe source path');data=f.read_bytes();need(ret.read_bytes()==data,'actual native retained body independent rebuilt source')
  paths.append(path);need(q=={'path':path,'bytes':len(data),'sha256':SHA(data)},'exact native response body current source or original PNG')
 need(len(blobRequests)==len(set(blobRequests))==9 and set(blobRequests)==set(blobmap) and all(paths.count(k)==1 for k in SOURCE_ASSET_PATHS),'exact current direct/installed source fetches and nine original embedded PNG transport')
 need(sorted(ids)==list(range(1,len(ids)+1))and T['transportOrdinal']==len(ids),'complete actual native callback chronology')
 need(paths.count('/fonts/twentieth-century/Twentieth-Century-Bold.ttf')==1,'actual exact loaded geometric-bold source font transport')
 need(paths.count(ENTRY)==1 and any(r['type']=='Document'and r['url']==origin+ROOT for r in R.values())and all(s['file']in paths for s in sites),'actual current route and source module')
 for s in sites:
  b=(dist/s['file'].lstrip('/')).read_bytes();need(len(b)==s['bytes']and SHA(b)==s['sha256'],'exact independently built native source AST module bytes')
 return len(R),sorted(set(paths)),ctx['id']
def action_target(a):
 name=a['name'];kind=a['kind']
 if name.endswith('-view') or name in ('camera-overview','camera-reset','dark-overview','terminal-view'):
  targets={'native-release-latch-view':'front','light-open-view':'lid','native-seat-wafer-view':'rack','light-seated-view':'bowl','native-rev-key-view':'controller','light-rear-view':'rear','camera-overview':'whole','camera-reset':'whole','dark-overview':'whole','dark-controller-view':'controller','terminal-view':'whole'}
  need(kind=='view'and a['target']==targets[name],'exact source current named action view');return
 rays={'native-release-latch':('latch','Long front lever body',{'latchOpen':1}),'native-seat-wafer':('wafer',None,{'custody':'chuck'}),'native-rev-key':('key-rev',None,{'pressed':'key-rev'})}
 buttons={'button-open-cover':('lid',{'lidOpen':1}),'button-return-wafer':('wafer',{'custody':'stage'}),'button-release-key':('key',{'pressed':None}),'button-close-cover':('lid',{'lidOpen':0}),'button-return-latch':('latch',{'latchOpen':0})}
 if name in rays:need(kind=='ray'and (a['owner'],a['mesh'],a['target'])==rays[name],'exact actual source physical owner action')
 elif name in buttons:need(kind=='button'and (a['control'],a['target'])==buttons[name],'exact actual source physical button action')
 elif name in ('original-direct','original-history','return-enhanced'):need(kind=='asset'and a['target']=={'original-direct':'direct','original-history':'history','return-enhanced':'enhanced'}[name],'exact actual native source asset intent')
 elif name=='site-dark':need(kind=='theme'and a['target']=='dark','exact native source theme intent')
 else:need(kind=={'native-wheel':'wheel','native-drag':'drag','zero-viewport':'zero','gl-loss':'glLose','gl-blocked':'glBlocked','gl-restore':'glRestore'}[name],'exact current native action kind')
def action_roster(case):
 base=['native-release-latch-view','native-release-latch','button-open-cover','light-open-view','native-seat-wafer-view','native-seat-wafer','light-seated-view','button-return-wafer','native-rev-key-view','native-rev-key','button-release-key','button-close-cover','button-return-latch']
 if case=='desktop':base+=['light-rear-view','camera-overview','native-wheel','native-drag','camera-reset']
 base+=['original-direct','original-history','return-enhanced','site-dark','dark-overview','dark-controller-view','terminal-view','zero-viewport','gl-loss','gl-blocked','gl-restore']
 images=['light-enhanced-whole','light-enhanced-open','light-enhanced-seated','light-enhanced-controller']+(['light-enhanced-rear']if case=='desktop'else[])+['light-direct-whole','light-history-whole','dark-enhanced-whole','dark-enhanced-controller']
 return base,images
def single_click(rows,id=None,view=None):
 q=[e for e in rows if e['stage']=='early'and e['type']=='click'and (id is None or e['id']==id)and (view is None or e['view']==view)]
 need(len(q)==1 and q[0]['trusted']is True and q[0]['targetCurrent']is True and q[0]['tag']=='BUTTON','exact actual trusted native source control click');return q[0]
def source_same(x,z,keys=('asset','active','pose','custody','wafer')):
 return all(x['source'][k]==z['source'][k]for k in keys)
def transfer_point(a,b,t):
 if t==0:return list(a)
 if t==1:return list(b)
 smooth=lambda q:q*q*(3-2*q)
 if t<=1/3:return[a[0],a[1]+(LIFT-a[1])*smooth(t*3),a[2]]
 if t<=2/3:
  k=smooth(t*3-1);return[a[0]+(b[0]-a[0])*k,LIFT,a[2]+(b[2]-a[2])*k]
 return[b[0],LIFT+(b[1]-LIFT)*smooth(t*3-2),b[2]]
def motion_check(a,x,z,frames):
 start=x['source'];end=z['source'];want=a['target'];control=a.get('control');kind='latch'if control=='latch'or a.get('owner')=='latch'else'lid'if control=='lid'else'transfer'if control=='wafer'or a.get('owner')=='wafer'else'key'
 need(start['asset']==end['asset']=='enhanced'and start['active']==end['active']and start['wafer']['uuid']==end['wafer']['uuid']and all((end['custody']if k=='custody'else end['pose'][k])==v for k,v in want.items()),'actual same source physical terminal target')
 before=start['pose'];after=end['pose'];rows=[f['source']for f in frames.values()if x['ordinal']<f['ordinal']<f['afterOrdinal']<z['ordinal']];need(rows and rows[-1]==end,'actual genuine completed source draw after physical action')
 active=[r for r in rows if r['moving']];need(all(r['active']==start['active']and r['wafer']['uuid']==start['wafer']['uuid']for r in rows),'same actual wafer/source throughout native physical motion')
 if kind=='key':
  need(not active and before['pressed']!=after['pressed']and all(before[k]==after[k]for k in ('lidOpen','latchOpen','waferPosition'))and start['custody']==end['custody'],'actual isolated native key relief, no motion or source custody change');return
 need(active and all(r['flight']['kind']==kind for r in active)and len({(r['flight']['id'],r['flight']['epoch'])for r in active})==1,'actual exact one source physical flight')
 if kind in ('latch','lid'):
  k=kind+'Open';old=before[k];new=after[k];need({old,new}=={0,1}and all(before[f]==after[f]for f in before if f!=k)and start['custody']==end['custody'],'exact source isolated latch/cover terminal motion')
  values=[old]+[r['pose'][k]for r in active]+[new];need(any(0<v<1 for v in values)and all(old<=v<=new if old<new else new<=v<=old for v in values)and all((a<=b if old<new else a>=b)for a,b in zip(values,values[1:])),'actual monotone native physical angle and genuine intermediate draw')
  need(all(all(r['pose'][f]==before[f]for f in before if f!=k)and r['transfer']is None for r in active),'no unrelated source motion during physical lid/latch flight')
 else:
  need(before['lidOpen']==before['latchOpen']==after['lidOpen']==after['latchOpen']==1 and start['custody']!=end['custody'] and before['pressed']==after['pressed'],'actual dry same-wafer transfer admitted only open')
  fr,to=before['waferPosition'],after['waferPosition'];need([fr,to] in ([STAGE,SEAT],[SEAT,STAGE]),'exact actual dry stage/chuck support endpoints');progress=[]
  for r in active:
   t=r['transfer'];need(t is not None and t['from']==fr and t['to']==to and t['target']==end['custody']and r['custody']==start['custody']and num(t['progress'])and 0<=t['progress']<=1 and near(r['pose']['waferPosition'],transfer_point(fr,to,t['progress']),1e-8)and near(r['wafer']['position'],r['pose']['waferPosition'],1e-8),'actual source same-wafer frame follows independent collision-free three-stage path')
   progress.append(t['progress'])
  need(all(a<=b for a,b in zip(progress,progress[1:]))and any(0<v<1/3 for v in progress)and any(1/3<v<2/3 for v in progress)and any(2/3<v<1 for v in progress),'actual rendered intermediate motion in all three source dry transfer phases')
def pointer_check(a,x,z,G,N,frames,used):
 r=x['camera']['rect'];point=a['point'];need(ints(point,2)and r['x']<point[0]<r['right']and r['y']<point[1]<r['bottom'],'actual physical owner integer current canvas pointer')
 ev=[e for e in N['events']if x['ordinal']<e['ordinal']<z['ordinal']and e['id']==DOC and e['stage']=='early'and e['type']in ('pointerdown','pointerup')]
 need(len(ev)==2 and [e['type']for e in ev]==['pointerdown','pointerup']and ev[0]['pointerId']==ev[1]['pointerId']and all(e['trusted']is True and e['targetCurrent']is True and e['pointOwner']==DOC and e['pointOwnsCanvas']is True and e['pointerType']=='mouse'and e['primary']is True and e['button']==0 and [e['x'],e['y']]==point and e['context']==x['camera']['context']and not e['nativeLost']for e in ev)and [e['buttons']for e in ev]==[1,0],'actual exact trusted current physical pointer down/up')
 hits=[h for h in N['hits']if ev[1]['ordinal']<h['ordinal']<z['ordinal']and h['eventToken']==ev[1]['token']and h['eventOrdinal']==ev[1]['ordinal']]
 need(len(hits)==1 and hits[0]['ordinal']not in used,'exact one current native source lexical hit');h=hits[0];used.add(h['ordinal']);c=h['camera'];camera_latest(h,frames)
 need(c['rect']==r and c['context']==x['camera']['context']and c['active']==x['source']['active']and c['pose']==x['source']['pose']and near(c['matrix'],x['camera']['matrix'])and near(c['projection'],x['camera']['projection']),'actual source hit exact current pre-motion camera/rect/pose')
 p=dict(asset=x['source']['asset'],pose=x['source']['pose'],camera=c,x=point[0]-r['x'],y=point[1]-r['y'],width=r['width'],height=r['height']);q=oracle(['--ray'],p);need(near(q,a['independentRay'],1e-7)and q['hit']and q['hit']['owner']==a['owner']and (a['mesh']is None or q['hit']['name']==a['mesh']),'actual independent current source owner ray')
 g=G[a['preGeometry']];need(g['source']==x['source'],'current source pre-ray owned mesh geometry');actual=h['hit'];want=q['hit'];row=next(v for v in g['meshes']if v['path']==want['path'])
 need(actual['uuid']==row['uuid']and actual['owner']==row['owner']==want['owner']and actual['name']==row['name']==want['name']and actual['path']==want['path']and actual['face']==want['face']and near(actual['world'],want['world'],1e-7)and near(actual['distance'],want['distance'],1e-7)and near(h['origin'],q['origin'],1e-7)and near(h['direction'],q['direction'],1e-7),'actual source lexical hit exact physical mesh UUID/path/triangle/world')
 need(h['candidates']==[v['uuid']for v in g['meshes']if v['visible']and v['ancestorVisible']and not v['glazing']],'exact native current source visible pointer candidate roster, only approved clear glazing skipped')
 need(z['source']['chosen']==a['owner'],'actual source selected true native owner')
def asset_keyboard_proof(a,x,z,rows):
 old=x['source']['asset'];target=a['target'];key=a['key'];receipt=a['result']
 need((old,target,key)in (('enhanced','direct','ArrowDown'),('direct','history','End'),('history','enhanced','Home'))and set(receipt)=={'key','fromAsset','target','downCallNs','downReturnNs','upCallNs','upReturnNs','before','down','up'}and [receipt[k]for k in ('key','fromAsset','target')]==[key,old,target],'exact current native physical asset keyboard command identity')
 clocks=[receipt[k]for k in ('downCallNs','downReturnNs','upCallNs','upReturnNs')];need(all(type(t)is int and t>0 for t in clocks)and clocks[0]<clocks[1]<clocks[2]<clocks[3],'actual ordered successful physical native key down/up command receipts')
 b,d,u=(receipt[k]for k in ('before','down','up'))
 need(x['ordinal']<b['ordinal']<d['ordinal']<u['ordinal']<z['ordinal']and all(type(q['focused'])is bool and q['selected']['current']is True for q in (b,d,u))and b['focused'] is True and b['source']==x['source'],'actual focused native source selector before command and exact current physical checkpoint chronology')
 def state(q,expected=None):
  r=q['selected'];asset=q['source']['asset'];need(asset in (old,target)and (expected is None or asset==expected)and type(r['disabled'])is bool,'actual current native source selector phase')
  options(r,asset,ASSET_TEXT,'laur-doc-asset-mode')
  need((asset==old and r['disabled'])or(asset==target and not r['disabled']),'actual async parked old selector or exact committed new selector')
  need(q['source']['active']==(x['source']['active']if asset==old else z['source']['active']),'actual source selector same current old/new physical asset root')
  return asset
 options(b['selected'],old,ASSET_TEXT,'laur-doc-asset-mode');need(b['selected']['disabled']is False,'actual focused native ready selector')
 state(d);state(u);need(not(d['source']['asset']==target and u['source']['asset']==old),'actual async source selection never reverts after commit')
 ev=[e for e in rows if e['id']=='laur-doc-asset-mode'and e['type']in ('keydown','keyup','input','change')]
 stage=[(e['type'],e['stage'])for e in ev];want=[(t,s)for t in ('keydown','input','change')for s in ('early','bubble')]
 need(stage in (want,want+[('keyup','early'),('keyup','bubble')])and all(e['trusted']is True and e['targetCurrent']is True and e['tag']=='SELECT'and e['phase']==(1 if e['stage']=='early'else 3) and e['key']==(key if e['type']in ('keydown','keyup')else None)for e in ev),'actual complete exact trusted native keyboard/input/change event roster and optional held release')
 need(b['ordinal']<ev[0]['ordinal']<ev[1]['ordinal']<ev[2]['ordinal']<ev[3]['ordinal']<ev[4]['ordinal']<ev[5]['ordinal']<d['ordinal'],'actual native source physical down/input/change dispatch within real command probes')
 for i,j in ((0,1),(2,3),(4,5)):need(ev[i]['token']==ev[j]['token'],'actual same physical native select event dispatch')
 for e in ev[:5]:
  options(e['selected'],old if e['type']=='keydown'else target,ASSET_TEXT,'laur-doc-asset-mode')
  need(e['selected']['disabled']is False and e['source']['asset']==old and e['source']['active']==x['source']['active'],'actual native selected pending target before source handler')
 state(ev[5])
 if len(ev)==6:
  need((old,target,key)==('direct','history','End')and ev[5]['source']['asset']==old and ev[5]['selected']['disabled']is True and ((d['source']['asset']==old and d['selected']['disabled']is True)or(d['source']['asset']==target and d['selected']['disabled']is False and d['focused']is False)),'physical End release only legitimately absent while exact first history source SELECT disabled after dispatch')
 else:
  need(d['ordinal']<ev[6]['ordinal']<ev[7]['ordinal']<u['ordinal']and ev[6]['token']==ev[7]['token'],'actual one current source trusted physical key release in up command bracket')
  state(ev[6]);state(ev[7])
 need(z['controls']['asset']['value']==target and z['controls']['asset']['disabled']is False and z['source']['asset']==target and z['source']['chosen'] and z['source']['view']=='whole','actual settled native target source verified current and enabled')
 return True
def action_check(a,x,z,G,N,E,frames,used):
 kind=a['kind'];rows=[e for e in N['events']if x['ordinal']<e['ordinal']<z['ordinal']];need(x['ordinal']<z['ordinal'],'actual source action current bracket')
 if kind=='theme':
  single_click(rows,'themeToggle');need(z['theme']==a['target']=='dark'and x['theme']=='light'and source_same(x,z),'actual only current shared site theme changed')
  w=[r for r in N['themeWrites']if x['ordinal']<r['ordinal']<z['ordinal']];need(len(w)==1 and w[0]['scope']=='local'and w[0]['method']=='setItem'and w[0]['key']=='bts_theme'and w[0]['after']==[['bts_theme','dark']]and re.search(r'(?m)^\s*at .*?/scripts/theme\.js\?v=3:\d+:\d+\)?$',w[0]['stack']),'actual exact native shared theme preference write only')
 elif kind=='view':
  single_click(rows,view=a['target']);need(z['source']['view']==a['target']and source_same(x,z),'actual only current named camera changed');named_camera(z['camera'],z['source']['asset'],a['target'])
 elif kind=='asset':
  asset_keyboard_proof(a,x,z,rows)
  need(x['source']['asset']!=z['source']['asset']==a['target']and x['source']['wafer']['uuid']==z['source']['wafer']['uuid']and x['source']['wafer']['originalParent']==z['source']['wafer']['originalParent']and z['source']['view']=='whole','actual exact source archive switch/restored same wafer');named_camera(z['camera'],a['target'],'whole')
 elif kind in ('button','ray'):
  if kind=='button':single_click(rows,'laur-doc-'+a['control']+'-preview')
  else:pointer_check(a,x,z,G,N,frames,used)
  motion_check(a,x,z,frames)
 elif kind in ('wheel','drag'):
  need(source_same(x,z)and x['camera']['matrix']!=z['camera']['matrix'],'actual source native camera movement only')
  if kind=='wheel':need(any(e['stage']=='early'and e['id']==DOC and e['type']=='wheel'and e['pointOwnsCanvas']and e['delta'][:2]==a['delta'] for e in rows),'actual native current source wheel')
  else:need(any(e['stage']=='early'and e['id']==DOC and e['type']=='pointerdown'and e['pointOwnsCanvas']for e in rows)and any(e['stage']=='early'and e['id']==DOC and e['type']=='pointerup'for e in rows)and any(e['stage']=='early'and e['type']=='pointermove'for e in rows),'actual genuine current native drag')
 elif kind in ('glLose','glBlocked','glRestore'):
  need(source_same(x,z) and x['camera']['context']==z['camera']['context'],'actual GL held same source pose and context')
  if kind=='glBlocked':need(x['graphics']==z['graphics']and x['camera']['nativeLost']is z['camera']['nativeLost']is True and any(e['stage']=='early'and e['id']==DOC and e['type']=='pointerdown'and e['nativeLost']for e in rows),'actual trusted held graphics pointer cannot change source/draw')
  else:
   r=a['result'];text='webglcontextlost'if kind=='glLose'else'webglcontextrestored';v=[e for e in rows if e['type']==text and e['stage']=='post-task']
   need(len(v)==1 and v[0]['trusted'] is True and v[0]['phase']==0 and v[0]['context']==r['context']==x['camera']['context']and r in N['interventions'],'actual genuine current native graphics post-dispatch and invocation')
   if kind=='glLose':need(not x['camera']['nativeLost']and z['camera']['nativeLost']and v[0]['nativeLost'] and v[0]['defaultPrevented']and x['graphics']['draws']==z['graphics']['draws'],'actual native trusted loss source held')
   else:need(x['camera']['nativeLost']and not z['camera']['nativeLost']and not v[0]['nativeLost']and z['graphics']['draws']>x['graphics']['draws']and r['lossOrdinal']<r['ordinal'],'actual paired settled native restoration and real source draw')
 else:need(False,'unexpected actual source action')
 if 'geometry'in a:need(G[a['geometry']]['source']==z['source'],'exact actual action terminal source geometry')
def owned_local_support(im,paper,pixel,hits,neighbors,exclude=None,scope=False):
 need(len(pixel)==len(hits)and pixel,'actual complete independent source local reciprocal raster sampling')
 def nonmatte(x,y):return max(abs(im.getpixel((x,y))[k]-paper[k])for k in range(3))>8
 def excluded(x,y):return exclude is not None and exclude[0]<=x<exclude[2]and exclude[1]<=y<exclude[3]
 def key(q):return (tuple(q['surface']['path']),q['surface']['owner'])if q['surface'] is not None and q['hit']is not None and not q['surface']['glazing']else None
 interior=0;painted=[]
 for i,(a,(px,py))in enumerate(zip(hits,pixel)):
  own=key(a)
  if own is None:continue
  n=neighbors.get(i);need(isinstance(n,list)and len(n)==4,'actual independently owned nearby source rays')
  if all(key(q)==own for q in n)and 1<=px<im.width-1 and 1<=py<im.height-1 and not any(excluded(px+dx,py+dy)for dx in (-1,0,1)for dy in (-1,0,1)):
   interior+=1
   if nonmatte(px,py) and sum(nonmatte(px+dx,py+dy)for dx in (-1,0,1)for dy in (-1,0,1))>=5:painted.append((own,px,py))
 supported=len(painted)
 if scope:
  need(interior>=4 and supported>=max(4,math.ceil(.25*interior))and len({o for o,x,y in painted})>=2 and len({(x//max(1,im.width//4),y//max(1,im.height//4))for o,x,y in painted})>=2,'actual original passive light whole denser source-owned local raster support, independent mesh owners and quadrants')
 else:need(interior>=3 and supported>=max(3,math.ceil(.40*interior)),'actual local 3x3 painted support around independent same-owner interior rays, not isolated dots')
 return interior,supported
def original_dense_scope(i,x):
 s=x['source'];return x['theme']=='light'and s['asset']in ('direct','history')and s['view']=='whole'and i['name']=='light-'+s['asset']+'-whole'
def raster_support(im,paper,pixel,hits,neighbors,exclude=None,dense=None):
 need(len(pixel)==len(hits)and pixel,'actual complete reciprocal raster sampling')
 def nonmatte(x,y):return max(abs(im.getpixel((x,y))[k]-paper[k])for k in range(3))>8
 def excluded(x,y):return exclude is not None and exclude[0]<=x<exclude[2]and exclude[1]<=y<exclude[3]
 matte=[];fg=[];bg=front=0;interior=supported=0
 for i,(a,(px,py))in enumerate(zip(hits,pixel)):
  v=im.getpixel((px,py));d=max(abs(v[k]-paper[k])for k in range(3))
  if a['surface'] is None:
   bg+=1
   if d<=7:matte.append((px,py))
  elif a['hit']is not None and not a['surface']['glazing']:
   front+=1
   if d>8:fg.append((px,py))
 need(bg>=4 and len(matte)>=math.ceil(.70*bg),'actual source reciprocal expected matte distribution')
 need(front>=3 and len(fg)>=max(3,math.ceil(.40*front))and len({(u//max(1,im.width//4),v//max(1,im.height//4))for u,v in fg})>=2,'actual distributed independently source-owned model raster not blank')
 if dense is None:interior,supported=owned_local_support(im,paper,pixel,hits,neighbors,exclude)
 else:interior,supported=owned_local_support(im,paper,*dense,exclude,True)
 occupied=sum(max(abs(v[k]-paper[k])for k in range(3))>8 and not excluded(n%im.width,n//im.width)for n,v in enumerate(im.getdata()))
 minimum=max(64,math.ceil(.20*front/len(pixel)*im.width*im.height))
 need(occupied>=minimum,'actual model raster nonmatte occupied area proportional to independent source silhouette, not sparse counterfeit probes')
 return dict(foreground=len(fg),predictedForeground=front,matte=len(matte),predictedMatte=bg,interior=interior,localSupported=supported,occupied=occupied,minimumOccupied=minimum)
def image_check(i,x,z,g,E,root,viewport):
 need(x['camera']==z['camera']and x['source']==z['source']==g['source']and x['layout']['label']==z['layout']['label'] and x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal'],'actual stable exact source image pre/post, geometry and label')
 r=x['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])];need(i['clip']==clip and 0<=clip[0]<clip[2]<=viewport[0]and 0<=clip[1]<clip[3]<=viewport[1],'actual current centered source canvas screenshot clip')
 full=(root/i['full']).read_bytes();model=(root/i['model']).read_bytes();need(len(full)==i['fullBytes']and SHA(full)==i['fullSha']and len(model)==i['modelBytes']and SHA(model)==i['modelSha'],'exact actual native PNG receipt')
 with Image.open(io.BytesIO(full))as f,Image.open(io.BytesIO(model))as m:
  f=f.convert('RGB');m=m.convert('RGB');need(list(f.size)==viewport and m.tobytes()==f.crop(tuple(clip)).tobytes(),'exact full native viewport and derived source canvas crop')
  anchor_check(x);lab=x['layout']['label'];paper=rgb('#e8dfce'if x['theme']=='light'else'#302f2d');points=[];pixel=[]
  if not lab['hidden']:
   st=lab['style'];need(st['visibility']=='visible'and st['display']!='none'and st['opacity']=='1','actual current native label paint visibility')
   bgc,fgc=css_rgb(st['backgroundColor']),css_rgb(st['color']);box=lab['rect'];L,R,T,B=math.ceil(box['x'])+2,math.floor(box['right'])-2,math.ceil(box['y'])+2,math.floor(box['bottom'])-2
   need(0<=L<R<=viewport[0]and 0<=T<B<=viewport[1],'actual current source label native screenshot bounds')
   bgpixels=fgpixels=0
   for yy in range(T,B):
    for xx in range(L,R):
     v=f.getpixel((xx,yy));bgpixels+=max(abs(v[k]-bgc[k])for k in range(3))<=6;fgpixels+=max(abs(v[k]-fgc[k])for k in range(3))<=35
   need(bgpixels>=math.ceil(.20*(R-L)*(B-T))and fgpixels>=max(2,len(lab['text'].replace(' ',''))//3),'actual current visible source label painted native background and text, not absent')
  def sample(nx,ny):
   points=[];pixel=[]
   for iy in range(1,ny+1):
    for ix in range(1,nx+1):
     px=round((clip[2]-clip[0]-1)*ix/(nx+1));py=round((clip[3]-clip[1]-1)*iy/(ny+1));wx=clip[0]+px+.5;wy=clip[1]+py+.5
     if not lab['hidden']and lab['rect']['x']-4<=wx<=lab['rect']['right']+4 and lab['rect']['y']-4<=wy<=lab['rect']['bottom']+4:continue
     points.append([wx-r['x'],wy-r['y']]);pixel.append((px,py))
   src=x['source'];hits=oracle(['--rays'],dict(asset=src['asset'],pose=src['pose'],camera=x['camera'],width=r['width'],height=r['height'],points=points));need(len(hits)==len(pixel),'actual complete independently sampled source reciprocal points')
   candidates=[i for i,a in enumerate(hits)if a['hit']is not None and a['surface']is not None and not a['surface']['glazing']]
   around=[]
   for idx in candidates:
    xx,yy=points[idx];around.extend([[xx-2,yy],[xx+2,yy],[xx,yy-2],[xx,yy+2]])
   neighboring=oracle(['--rays'],dict(asset=src['asset'],pose=src['pose'],camera=x['camera'],width=r['width'],height=r['height'],points=around));need(len(neighboring)==4*len(candidates),'actual exact adjacent source silhouette reciprocal samples')
   neighbors={idx:neighboring[4*n:4*n+4]for n,idx in enumerate(candidates)}
   return pixel,hits,neighbors
  exclude=None if lab['hidden']else[lab['rect']['x']-clip[0],lab['rect']['y']-clip[1],lab['rect']['right']-clip[0],lab['rect']['bottom']-clip[1]]
  coarse=sample(13,11);dense=sample(27,23)if original_dense_scope(i,x)else None
  proof=raster_support(m,paper,*coarse,exclude,dense)
 return dict(name=i['name'],asset=x['source']['asset'],view=x['source']['view'],theme=x['theme'],**proof)
def inventory(root):
 m=read(root/'artifact-inventory.json');files=m['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'};need(actual==set(files),'actual exact capture artifact inventory')
 for n,r in files.items():
  b=(root/n).read_bytes();need(r=={'bytes':len(b),'sha256':SHA(b)},'exact retained actual artifact member '+n)
 need(m['runner']==read(root/'runner.json'),'actual exact current artifact runner identity');return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 28$',s,re.M)and re.search(r'^# pass 28$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current exact source dual28 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-02-07-laurell-physical-native.yml']+['scripts/equipment-models/02-07-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
 expected=dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=revision,qaPaths=sorted(qa))
 need(type(line)is dict and set(line)==set(expected)|{'qaTree'}and all(line[k]==v for k,v in expected.items())and re.fullmatch(r'[0-9a-f]{40}',line['qaTree'])and line['qaTree']!=SOURCE_TREE,'exact approved source direct parent and additive native QA lineage')
def frozen_inputs(root,common,revision,run,case=None):
 line=read(root/'lineage.json');need(line==read(common/'lineage.json'),'exact independent current source lineage');exact_lineage(line,revision)
 for fn in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):
  need((root/fn).read_bytes()==(common/fn).read_bytes(),'exact independently rebuilt source/compiled fixture '+fn)
 manifest=read(root/'compiled-manifest.json')
 need(manifest['entry']==ENTRY and len({x['path']for x in manifest['files']})==len(manifest['files'])and set(manifest['roots']).issubset({x['path']for x in manifest['files']}),'actual exact current source compiled graph')
 for q in manifest['files']:
  p=root/'raw'/q['path'].lstrip('/');b=p.read_bytes();need(len(b)==q['bytes']and SHA(b)==q['sha256']and b==(common/'raw'/q['path'].lstrip('/')).read_bytes(),'actual independently rebuilt current source raw compiled body')
 need((root/'oracle.json').read_bytes()==(root/'oracle22.json').read_bytes(),'byte-identical current source oracle on both pinned Node runtimes')
 tap(root/'source22.tap');tap(root/'source24.tap')
 for file,receipt in [('scan22-selftest.json',SCAN_RECEIPT),('scan24-selftest.json',SCAN_RECEIPT),('browser-selftest.json',BROWSER_RECEIPT),('union-selftest.json',SELFTEST_RECEIPT)]:
  need(read(root/file)==read(common/file)==receipt,'exact current modeled prerequisite '+file)
 pins=read(root/'source-pins.json');need(pins==read(HERE/'source-pins.json')and len(pins)==len({p['path']for p in pins})==72,'exact current source pin roster')
 for p in pins:
  b=pathlib.Path(p['path']).read_bytes();need((len(b),SHA(b),hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest())==(p['bytes'],p['sha256'],p['git']),'exact independently read current source pin '+p['path'])
 if case:
  runner=read(root/'runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(run)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==revision and runner['GITHUB_REF']=='refs/heads/'+BRANCH and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64','actual natural current runner revision')
  n=read(root/'first-natural-event.json');need(n==dict(created=True,forced=False,deleted=False,before='0'*40,after=revision,ref='refs/heads/'+BRANCH)and n['created']is True and n['forced']is n['deleted']is False,'actual first natural current isolated source push')
def case_check(root,E,sites,dist,case,revision,run,common):
 st=read(root/'status.json');need(st=={'case':case,'revision':revision,'error':None,'pageerrors':[]},'actual complete native capture clean')
 C=read(root/'capture.json');viewport=[1440,1000]if case=='desktop'else[int(case.split('_')[1]),844]
 need(C['schema']=='bts.laurell.physical-native-capture.v1'and C['case']==case and C['revision']==revision and C['viewport']==viewport,'actual exact current source capture')
 origin=C['origin'];need(re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and C['native']['url']==origin+ROOT,'actual native current source origin')
 total=inventory(root);frozen_inputs(root,common,revision,run,case);N=C['native'];clock={};need(N['raw']is N['rawUnits']is None and N['writes']==[],'actual documentary source no local/session writes')
 native_clock(N,N,None,clock,True)
 for k in ('events','frames','hits','binds','interventions','blobs','integrity','themeWrites'):
  for v in N[k]:
   native_clock(v,N,None,clock)
   if k=='blobs':
    for z in v['revocations']:native_clock(z,N,None,clock)
 tokens={}
 for e in N['events']:
  need(type(e['token'])is int and e['token']>0 and e['stage']in ('early','bubble','post-task')and e['trusted']is True and e['targetCurrent']is True,'actual typed trusted current native source event')
  if e['stage']=='early':need(e['token']not in tokens,'unique actual early native event');tokens[e['token']]=[e]
  else:
   prev=tokens.get(e['token']);need(prev and e['ordinal']>prev[-1]['ordinal']and e['stage']not in {r['stage']for r in prev}and all(e[k]==prev[0][k]for k in ('type','id','view','tag','trusted','targetCurrent')),'native event same current source identity and chronology');prev.append(e)
 need(sorted(tokens)==list(range(1,len(tokens)+1)),'complete current native event token roster')
 frames={r['ordinal']:r for r in N['frames']};need(frames and len(frames)==len(N['frames'])and len(N['binds'])==1,'complete actual native source renderer grant and frame ledger')
 bind=N['binds'][0];need(bind['currentCanvas']is True and bind['canvas']==DOC and all(isinstance(bind[k],str)and bind[k]for k in ('scene','camera','world')),'actual source lexical current scene/world/camera grant')
 roots={};wafer=None;parent=None
 def live(s,terminal=True):
  nonlocal wafer,parent
  source_state(s,E,terminal)
  for a,u in s['sourceRoots']:
   need(roots.setdefault(a,u)==u,'same cached actual source asset root')
  need(len(set(roots.values()))==len(roots),'distinct source roots')
  w=s['wafer'];wafer=wafer or w['uuid'];parent=parent or w['originalParent'];need(w['uuid']==wafer and w['originalParent']==parent,'same exact native source original wafer identity across all frames')
 last=None
 for f in N['frames']:
  live(f['source'],False);native_frame_viewport(f)
  need(f['ordinal']>bind['ordinal']and f['canvas']==DOC and f['currentCanvas']is True and f['scene']==bind['scene']and f['camera']==bind['camera']and f['context']==bind['context']and not f['nativeLost']and not f['nativeLostAfter']and 'error'not in f and f['before']['bad']==f['after']['bad']==0 and f['after']['clears']>f['before']['clears']and f['after']['draws']>f['before']['draws']and f['matte']==('e8dfce'if f['theme']=='light'else'302f2d'),'actual successful native current source draw/context/theme')
  if last:need(last['afterOrdinal']<f['ordinal']and all(last['after'][k]<=f['before'][k]for k in ('clears','draws','bad','lossCalls','restoreCalls')),'actual ordered native source frame chronology')
  last=f
 for h in N['hits']:
  c=h['camera'];src={k:c[k]for k in STATE_KEYS};live(src);camera_check(c,src,frames);camera_latest(h,frames)
 S={x['name']:x for x in C['snapshots']};G={x['name']:x for x in C['geometry']};need(len(S)==len(C['snapshots'])and len(G)==len(C['geometry']),'actual exact unique named current checkpoints')
 nr,paths,ctx=transport_check(C['transport'],N,E['source'],sites,dist,root,origin)
 scope=compiled_label_scope((dist/ENTRY.lstrip('/')).read_text())
 for v in S.values():
  native_clock(v,N,None,clock);live(v['source']);need(v['frame']==C['transport']['frame']['id']and v['loader']==C['transport']['frame']['loaderId']and v['executionContext']==ctx and v['hidden']is False,'actual current visible default source document')
  snapshot_check(v,E,frames,viewport,v['name']=='zero:held',scope)
 hist={};paints={};waferIDs={};meshes=0
 for g in G.values():native_clock(g,N,None,clock);live(g['source']);camera_check(g['camera'],g['source'],frames);camera_latest(g,frames);meshes+=source_shape(g,E,hist,waferIDs,paints,dist)
 need(set(hist)==set(ASSETS)and len(waferIDs)==3 and len(paints)==26 and len({v['id']for v in paints.values()})==26 and {g['source']['asset']for g in G.values()if g['rawGeometry']}==set(ASSETS)and sum(g['rawGeometry']for g in G.values())==3,'actual all three source modes, exact same original wafer child identities and 26 native label paints, raw baseline each')
 T=C['transport'];context=T['liveContexts'][str(ctx)];labelSites=sites[0]['labelPaint'];need(labelSites==sites[1]['labelPaint']and set(labelSites)=={'clear','fill','measure','text','closureSha256'},'exact same source label paint closure compiled AST')
 for v in paints.values():
  for call in v['calls']:
   site=dict(sites[0],paint=labelSites[call['kind']]);source_stack(call['stack'],site,'paint',T['requests'],dist,origin,T,context)
 expectedOwners=[{k:v for k,v in o.items()if k!='index'}for o in E['source']['embeddedOwners']]
 for g in G.values():
  if g['source']['asset']=='history':need([{'name':v['name'],'path':v['path'],'owner':v['owner']}for v in g['meshes']if any(m['map']for m in v['material'])]==expectedOwners,'exact actual current native original embedded texture owning meshes')
 want,wi=action_roster(case);aa=C['actions'];ii=C['images'];need([a['name']for a in aa]==want and [a['name']for a in ii]==wi,'actual complete exact current source action and image intent roster')
 usedS=set();usedG=set();usedH=set();progress=[]
 for a in aa:
  x,z=S[a['before']],S[a['after']];kind=a['kind'];name=a['name'];action_target(a)
  if kind=='zero':
   h=S[a['held']];need([x['name'],h['name'],z['name']]==['zero:before','zero:held','zero:after']and x['ordinal']<h['ordinal']<z['ordinal']and x['source']==h['source']==z['source']and x['graphics']==h['graphics']and all(x['camera'][k]==h['camera'][k]==z['camera'][k]for k in ('backing','matrix','projection','aspect','context'))and a['style']==x['layout']['canvas']['inlineStyle']==z['layout']['canvas']['inlineStyle']and h['layout']['canvas']['inlineStyle']['height']=='0px'and h['layout']['canvas']['inlineStyle']['touchAction']==a['style']['touchAction']and z['graphics']['draws']>h['graphics']['draws'],'actual zero held backing/pose and exact source inline style restored')
   usedS.add(h['name'])
  else:
   need(a['before']==name+':before'and a['after']==name+':after','exact actual native action bracket names')
   if kind=='asset':
    for k in ('before','down','up'):native_clock(a['result'][k],N,None,clock)
   action_check(a,x,z,G,N,E,frames,usedH)
  usedS.update((x['name'],z['name']));progress.append((x['ordinal'],z['ordinal']))
  for k in ('geometry','preGeometry'):
   if k in a:usedG.add(a[k])
 asset_events={e['ordinal']for e in N['events']if e['id']=='laur-doc-asset-mode'and e['type']in ('keydown','keyup','input','change')}
 consumed={e['ordinal']for a in aa if a['kind']=='asset'for e in N['events']if S[a['before']]['ordinal']<e['ordinal']<S[a['after']]['ordinal']and e['id']=='laur-doc-asset-mode'and e['type']in ('keydown','keyup','input','change')}
 need(asset_events==consumed,'actual complete native physical asset SELECT events exactly consumed in command brackets')
 need(usedH=={h['ordinal']for h in N['hits']}and len(usedH)==3,'every actual native source physical ray consumed')
 need(len(N['themeWrites'])==1 and len(N['interventions'])==2,'only exact shared theme preference, two native GL calls')
 checks=[]
 for i in ii:
  x,z=S[i['before']],S[i['after']];need(i['before']==i['name']+':before'and i['after']==i['name']+':after'and i['geometry']==i['name']+':geometry','actual exact image names/bracket')
  checks.append(image_check(i,x,z,G[i['geometry']],E,root,viewport));usedS.update((x['name'],z['name']));usedG.add(i['geometry']);progress.append((x['ordinal'],z['ordinal']))
 tail=S['terminal:before'];usedS.add(tail['name']);need(usedS==set(S)and usedG==set(G),'complete exact source checkpoints/geometry consumed')
 progress.sort();need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<tail['ordinal']<N['ordinal'],'actual complete ordered source actions/image chronology and terminal receipt')
 need(all(clock[a]<=clock[b]for a,b in zip(sorted(clock),sorted(clock)[1:]))and max(clock)==N['ordinal'],'actual finite native current document monotonic receipt clock')
 need(tail['source']['asset']=='enhanced'and tail['source']['pose']==dict(lidOpen=0,latchOpen=0,waferPosition=STAGE,pressed=None)and tail['theme']=='dark'and tail['graphics']['nativeLost']is False and N['stats']==last['after']and N['stats']['bad']==0,'actual terminal same source dry parked pose and graphics counters')
 return dict(case=case,requests=nr,paths=paths,snapshots=len(S),geometry=len(G),meshRows=meshes,actions=len(aa),images=checks,nativeRays=len(usedH),artifactMembers=total,sourceModes=sorted(hist),nativeLabelPaints=len(paints),sourceOriginalBlobs=len(N['blobs']),sourceNativeDigests=len(N['integrity']))
def selftest():
 ok=bad=0
 def yes(v):
  nonlocal ok;need(v,'modeled source QA positive');ok+=1
 def no(f):
  nonlocal bad
  try:f()
  except (AssertionError,KeyError,ValueError,TypeError):bad+=1;return
  raise AssertionError('modeled source QA adversary accepted')
 p=dict(asset='enhanced',pose=dict(lidOpen=0,latchOpen=0,waferPosition=STAGE,pressed=None),custody='stage',moving=False,flight=None,transfer=None,revision=1,generation=0)
 yes(srcpose(p)==p['pose']);yes(transfer_point(STAGE,SEAT,0)==STAGE);yes(transfer_point(STAGE,SEAT,1)==SEAT);yes(transfer_point(STAGE,SEAT,.5)[1]==270)
 for delta in [dict(lidOpen=1,latchOpen=0),dict(lidOpen=float('nan')),dict(waferPosition=[0,0,0]),dict(pressed=1)]:
  q=dict(p,pose=dict(p['pose'],**delta));no(lambda q=q:srcpose(q))
 no(lambda:srcpose(dict(p,moving=True)));no(lambda:srcpose(dict(p,asset='history',pose=dict(p['pose'],pressed='key-rev'))))
 yes(all(len(action_roster(c)[1])==(9 if c=='desktop' else 8)for c in CASES))
 data=b'abc';a=dict(count=1,itemSize=3,bytes=3,sha256=SHA(data));attr_check(dict(a,base64=base64.b64encode(data).decode()),a,True);yes(True)
 no(lambda:attr_check(dict(a,base64='bm90'),a,True));no(lambda:attr_check(dict(a,base64='YWJj'),a,False));no(lambda:attr_check(a,dict(a,sha256='0'*64),False))
 # Representative exact source geometry label (modeled Pillow only).
 from PIL import ImageFont,ImageDraw
 from copy import deepcopy
 meta=dict(lines=['REV'],width_mm=16,height_mm=15,ink='#202523',background=None,font='normal 700 Twentieth Century');w,h=128,120;t='REV';fontPath='public/fonts/twentieth-century/Twentieth-Century-Bold.ttf'
 def metrics(f,t):
  bb=f.getbbox(t,anchor='mm');return dict(width=f.getlength(t),actualBoundingBoxLeft=-bb[0],actualBoundingBoxRight=bb[2],actualBoundingBoxAscent=-bb[1],actualBoundingBoxDescent=bb[3])
 def data(im):
  z=io.BytesIO();im.save(z,format='PNG');b=z.getvalue();return dict(bytes=len(b),sha256=SHA(b),base64=base64.b64encode(b).decode())
 def raster(text,size,y=60):
  im=Image.new('RGBA',(w,h));ImageDraw.Draw(im).text((64,y),text,font=ImageFont.truetype(fontPath,size),anchor='mm',fill=meta['ink']);return im
 calls=[dict(kind='clear',ordinal=1,args=[0,0,w,h])]
 for size in range(math.floor(.82*h),4,-1):
  font=ImageFont.truetype(fontPath,size);v=metrics(font,t);r=dict(kind='measure',ordinal=len(calls)+1,args=[t],font=f'700 {size}px "Twentieth Century"',fontReady=True,align='center',baseline='middle',metrics=v);calls.append(r)
  if v['width']<=.9*w and max(v['actualBoundingBoxAscent']+v['actualBoundingBoxDescent'],.85*size)*1.12<=.9*h:break
 calls.append(dict(calls[-1],kind='text',ordinal=len(calls)+1,args=[t,64,60],fillStyle=meta['ink']))
 im=raster(t,size);q=dict(id=1,width=w,height=h,calls=calls,**data(im));label_verify(q,meta,True,{},'Key legend rev',pathlib.Path('public'));yes(True)
 wrong=('REY','REX','REU','RFV','PEV','REZ')
 for change in ('erased','foreign','solid','wrong-font','wrong-text',*wrong,'shift-up','shift-down','tiny','missing-measure','forged-measure'):
  f=deepcopy(q)
  if change=='erased':f.update(data(Image.new('RGBA',(w,h))))
  elif change=='foreign':
   px=im.copy();px.putpixel((0,0),(255,0,255,255));f.update(data(px))
  elif change=='solid':f.update(data(Image.new('RGBA',(w,h),(32,37,35,255))))
  elif change=='wrong-font':f['calls'][-1]['font']='400 40px Arial'
  elif change=='wrong-text':f['calls'][-1]['args'][0]='FWD'
  elif change in wrong:f.update(data(raster(change,size)))
  elif change in ('shift-up','shift-down'):
   y=35 if change=='shift-up'else 85;f['calls'][-1]['args'][2]=y;f.update(data(raster(t,size,y)))
  elif change=='tiny':
   f['calls'][-1]['font']='700 15px "Twentieth Century"';f['calls'][-1]['metrics']=metrics(ImageFont.truetype(fontPath,15),t);f.update(data(raster(t,15)))
  elif change=='missing-measure':f['calls'].pop(1)
  elif change=='forged-measure':f['calls'][1]['metrics']['width']+=100
  no(lambda f=f:label_verify(f,meta,True,{},'Key legend rev',pathlib.Path('public')))
 # Exact prior independent V1 false accepts at 40px, tested at the actual
 # character member gate separately from the source largest-fit gate.
 f=ImageFont.truetype(fontPath,40);bb=f.getbbox(t);ref=Image.new('L',(bb[2]-bb[0]+6,bb[3]-bb[1]+6));ImageDraw.Draw(ref).text((3-bb[0],3-bb[1]),t,font=f,fill=255)
 rp={(x,y)for y in range(ref.height)for x in range(ref.width)if ref.getpixel((x,y))>=128};rb=(min(x for x,y in rp),min(y for x,y in rp),max(x for x,y in rp)+1,max(y for x,y in rp)+1);Q={(x-rb[0],y-rb[1])for x,y in rp}
 def member_fixture(t2):
  im=raster(t2,40);px={(x,y)for y in range(h)for x in range(w)if im.getpixel((x,y))[3]>=128};ox=min(x for x,y in px);oy=min(y for x,y in px);P={(x-ox,y-oy)for x,y in px};weak={(x-ox,y-oy)for y in range(h)for x in range(w)if im.getpixel((x,y))[3]>=39};return glyph_members(f,t,bb,rb,P,Q,weak)
 yes(member_fixture('REV'))
 for t2 in wrong:no(lambda t2=t2:member_fixture(t2))
 yes(css_rgb('rgb(23, 67, 123)')==(23,67,123))
 for v in ('rgb(256, 0, 0)','rgb(-1, 0, 0)','rgba(0, 0, 0, 1)','rgb(01, 0, 0)'):no(lambda v=v:css_rgb(v))
 for path,alt in REFERENCE_IMAGES.items():yes(exact_reference_image(f'<img loading="lazy" src="{path}" alt="{alt}">',path))
 path,alt=next(iter(REFERENCE_IMAGES.items()))
 for html in (f'<div src="{path}" alt="{alt}" loading="lazy"></div>',f'<img src="/foreign.png" alt="{alt}" loading="lazy">',f'<img src="{path}" alt="wrong" loading="lazy"><div>{alt}</div>',f'<img src="{path}" src="/foreign.png" alt="{alt}" loading="lazy">'):no(lambda html=html:exact_reference_image(html,path))
 # Source STOP45 member alternative discrimination, exact same common line
 # reference and native font. The retained actual raster is tested separately.
 f=ImageFont.truetype(fontPath,45);t='STOP';bb=f.getbbox(t);ref=Image.new('L',(bb[2]-bb[0]+6,bb[3]-bb[1]+6));ImageDraw.Draw(ref).text((3-bb[0],3-bb[1]),t,font=f,fill=255)
 rp={(x,y)for y in range(ref.height)for x in range(ref.width)if ref.getpixel((x,y))>=128};rb=(min(x for x,y in rp),min(y for x,y in rp),max(x for x,y in rp)+1,max(y for x,y in rp)+1);Q={(x-rb[0],y-rb[1])for x,y in rp}
 def stop_fixture(t2,shift=0):
  im=Image.new('RGBA',(128,56));ImageDraw.Draw(im).text((64+shift,28),t2,font=f,anchor='mm',fill='#202523');px={(x,y)for y in range(im.height)for x in range(im.width)if im.getpixel((x,y))[3]>=128};ox=min(x for x,y in px);oy=min(y for x,y in px)
  P={(x-ox,y-oy)for x,y in px};weak={(x-ox,y-oy)for y in range(im.height)for x in range(im.width)if im.getpixel((x,y))[3]>=39}
  return glyph_members(f,t,bb,rb,P,Q,weak,'Key legend stop')
 yes(stop_fixture('STOP'))
 for z in ('5TOP','ZTOP','CTOP'):no(lambda z=z:stop_fixture(z))
 # Exact source built static CID, hidden/visible dynamic label custody.
 html='<div id="laur-doc-part-label" class="laur-floating-label" hidden data-astro-cid-vrtub4zw></div>'
 scope=compiled_label_scope(html);yes(scope==STATIC_CID)
 lab=dict(hidden=True,dataset=dict(scope),style=dict(display='none',visibility='hidden'));yes(label_dataset(lab,True,scope))
 live=dict(hidden=False,dataset={**scope,**dict(anchorX='5',anchorY='10',sourcePart='cabinet',sourceAsset='enhanced',shifted='false')},style=dict(display='block',visibility='visible'));yes(label_dataset(live,False,scope))
 for badHTML in (html.replace('vrtub4zw','foreign'),html.replace('vrtub4zw','vrtub4zw="x"'),html.replace('<div','<span'),html+html):no(lambda badHTML=badHTML:compiled_label_scope(badHTML))
 for badLabel in (dict(lab,dataset={}),dict(lab,dataset={**scope,'anchorX':'5'}),dict(lab,style=dict(display='block',visibility='hidden')),dict(live,dataset={**live['dataset'],'foreign':'x'})):no(lambda badLabel=badLabel:label_dataset(badLabel,True,scope))
 yes(transfer_point(SEAT,STAGE,1)==STAGE)
 # Actual-shaped prospective SELECT owner/command receipts, not old native data.
 def select_fixture(old,target,key,missing=False,held=True):
  src=lambda asset:dict(asset=asset,active=asset+'-actual',chosen='cabinet',view='whole')
  def box(asset,disabled):return dict(id='laur-doc-asset-mode',tag='SELECT',current=True,value=asset,disabled=disabled,options=[dict(value=a,text=b,disabled=False,selected=a==asset)for a,b in ASSET_TEXT])
  x=dict(ordinal=1,source=src(old));z=dict(ordinal=20,source=src(target),controls=dict(asset=box(target,False)))
  def probe(o,asset,disabled,focus):return dict(ordinal=o,focused=focus,source=src(asset),selected=box(asset,disabled))
  b=probe(2,old,False,True);d=probe(10,old if held else target,held,not held);u=probe(14,old if held else target,held,not held)
  a=dict(key=key,target=target,result=dict(key=key,fromAsset=old,target=target,downCallNs=100,downReturnNs=200,upCallNs=300,upReturnNs=400,before=b,down=d,up=u))
  rows=[]
  for j,(t,asset,selected,disabled,start) in enumerate([('keydown',old,old,False,3),('input',old,target,False,5),('change',old,target,False,7)]):
   for k,stage in enumerate(('early','bubble')):
    so,sv,sd=(old if held else target,old if held else target,held)if t=='change'and stage=='bubble'else(asset,selected,disabled)
    rows.append(dict(ordinal=start+k,token=j+1,id='laur-doc-asset-mode',stage=stage,type=t,key=key if t=='keydown'else None,trusted=True,targetCurrent=True,tag='SELECT',phase=1 if stage=='early'else 3,source=src(so),selected=box(sv,sd)))
  if not missing:
   for k,stage in enumerate(('early','bubble')):rows.append(dict(ordinal=11+k,token=4,id='laur-doc-asset-mode',stage=stage,type='keyup',key=key,trusted=True,targetCurrent=True,tag='SELECT',phase=1 if stage=='early'else 3,source=src(old if held else target),selected=box(old if held else target,held)))
  return a,x,z,rows
 yes(asset_keyboard_proof(*select_fixture('enhanced','direct','ArrowDown',False,False)))
 yes(asset_keyboard_proof(*select_fixture('direct','history','End',True,True)))
 yes(asset_keyboard_proof(*select_fixture('direct','history','End',False,True)))
 no(lambda:asset_keyboard_proof(*select_fixture('enhanced','direct','ArrowDown',True,False)))
 for mode in ('untrusted','wrong_key','wrong_old','down_late','physical_order','bubble_not_held','missing_bubble','forged_target','missing_focus'):
  a,x,z,rows=select_fixture('direct','history','End',True,True)
  if mode=='untrusted':rows[2]['trusted']=False
  if mode=='wrong_key':rows[0]['key']='Home'
  if mode=='wrong_old':rows[0]['source']['active']='foreign'
  if mode=='down_late':a['result']['down']['ordinal']=7
  if mode=='physical_order':a['result']['upCallNs']=a['result']['downReturnNs']
  if mode=='bubble_not_held':rows[-1]['selected']['disabled']=False
  if mode=='missing_bubble':rows.pop()
  if mode=='forged_target':rows[2]['selected']['value']='direct'
  if mode=='missing_focus':a['result']['before']['focused']=False
  no(lambda a=a,x=x,z=z,rows=rows:asset_keyboard_proof(a,x,z,rows))
 # Dense local proof only for exact passive original light whole, with
 # two distinct independently owned mesh paths and coarse quadrants.
 for asset in ('direct','history'):yes(original_dense_scope(dict(name='light-'+asset+'-whole'),dict(theme='light',source=dict(asset=asset,view='whole'))))
 for img,source in (('light-enhanced-whole',dict(theme='light',source=dict(asset='enhanced',view='whole'))),('dark-direct-whole',dict(theme='dark',source=dict(asset='direct',view='whole'))),('light-direct-other',dict(theme='light',source=dict(asset='direct',view='front')))):yes(not original_dense_scope(dict(name=img),source))
 test=Image.new('RGB',(100,100),(232,223,206));d=ImageDraw.Draw(test);px0=[(20,20),(25,25),(70,70),(75,75)];hh=[dict(surface=dict(path=[i//2],owner='owner'+str(i//2),glazing=False),hit={})for i in range(4)];nn={i:[x]*4 for i,x in enumerate(hh)}
 for x,y in px0:d.rectangle((x-1,y-1,x+1,y+1),fill=(0,0,0))
 yes(owned_local_support(test,(232,223,206),px0,hh,nn,None,True)==(4,4))
 for variant in ('dots','one-owner','same-quadrant','three-points','foreign-neighbor'):
  im=test.copy();px=px0[:];h0=deepcopy(hh);nn0=deepcopy(nn)
  if variant=='dots':
   im=Image.new('RGB',(100,100),(232,223,206))
   for x,y in px:im.putpixel((x,y),(0,0,0))
  if variant=='one-owner':h0=[deepcopy(hh[0])for _ in px];nn0={i:[h]*4 for i,h in enumerate(h0)}
  if variant=='same-quadrant':px=[(10,10),(13,13),(16,16),(19,19)];im=Image.new('RGB',(100,100),(232,223,206));d=ImageDraw.Draw(im);[d.rectangle((x-1,y-1,x+1,y+1),fill=(0,0,0))for x,y in px]
  if variant=='three-points':im.paste((232,223,206),(74,74,77,77))
  if variant=='foreign-neighbor':nn0[3]=[h0[0]]*4
  no(lambda im=im,px=px,h0=h0,nn0=nn0:owned_local_support(im,(232,223,206),px,h0,nn0,None,True))
 # Prior reviewed 1328x680 sparse ray-dot counterfeit: actual independent
 # source scene and current named camera, modeled raster only.
 W,H=1328,680;cam=oracle(['--camera','enhanced','whole',W,H]);px=[(round((W-1)*ix/14),round((H-1)*iy/12))for iy in range(1,12)for ix in range(1,14)]
 pose=dict(lidOpen=0,latchOpen=0,waferPosition=STAGE,pressed=None);o=dict(asset='enhanced',pose=pose,camera=cam,width=W,height=H);pts=[[x+.5,y+.5]for x,y in px];hits=oracle(['--rays'],dict(o,points=pts));ids=[i for i,h in enumerate(hits)if h['hit']is not None and h['surface']is not None and not h['surface']['glazing']]
 around=[]
 for i in ids:
  x,y=pts[i];around.extend([[x-2,y],[x+2,y],[x,y-2],[x,y+2]])
 n=oracle(['--rays'],dict(o,points=around));neighbors={i:n[4*k:4*k+4]for k,i in enumerate(ids)};paper=(232,223,206)
 good=Image.new('RGB',(W,H),paper);d=ImageDraw.Draw(good)
 for i in ids:
  x,y=px[i];d.rectangle((x-25,y-20,x+25,y+20),fill=(0,0,0))
 yes(raster_support(good,paper,px,hits,neighbors)['occupied']>0)
 for radius in (0,1):
  badRaster=Image.new('RGB',(W,H),paper);d=ImageDraw.Draw(badRaster)
  for i in ids:
   x,y=px[i];d.rectangle((x-radius,y-radius,x+radius,y+radius),fill=(0,0,0))
  no(lambda badRaster=badRaster:raster_support(badRaster,paper,px,hits,neighbors))
 print(json.dumps(dict(positive=ok,negative=bad)))
def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run');p.add_argument('--independent',type=pathlib.Path);a=p.parse_args()
 if a.selftest:selftest();return
 common=a.independent;frozen_inputs(common,common,a.revision,a.run);E=read(common/'oracle.json');need(E==oracle([])and E['three']=='182'and E['triangles']==98624 and len(E['keys'])==18 and len(E['source']['embedded'])==9 and [len(E['geometry'][k])for k in ASSETS]==[192,73,97],'exact independent source geometry, original assets and physical keys oracle')
 sites=read(common/'sites.json');need(len(sites)==2 and {x['phase']for x in sites}=={'render','ray'}and all(sites[0][k]==sites[1][k]for k in ('assetFetch','integrity','file')),'exact current emitted source native lexical render/ray/digest/Fetch AST')
 jobs=read(a.jobs);j=jobs['jobs'];names={x['name']:x for x in j};expected={'capture ('+q+')'for q in CASES}|{'strict-union'}
 need(jobs['total_count']==len(j)==len(names)==5 and set(names)==expected and all(x['head_sha']==a.revision and x['run_id']==int(a.run)and x['head_branch']==BRANCH and x['run_attempt']==1 for x in j),'actual exact first natural source job roster')
 need(all(names['capture ('+q+')']['status']=='completed'and names['capture ('+q+')']['conclusion']=='success'for q in CASES),'all four actual official captures success')
 rows=[case_check(a.input/('laurell-physical-'+q),E,sites,common/'published',q,a.revision,a.run,common)for q in CASES]
 print(json.dumps(dict(schema='bts.laurell.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,rows=rows,scope='Current standalone dry physical source geometry and native educational inspection only; no coating recipe, hardware, actual spindle, physical validation, Quest, Palace or formal acceptance.'),ensure_ascii=True,separators=(',',':')))
if __name__=='__main__':main()
