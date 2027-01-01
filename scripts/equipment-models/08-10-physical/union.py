"""Bounded exact native proof of current Ultimus V physical model/inspection.
No detached solver raster benchmark, no hardware/Quest/calibration claim.
"""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,zipfile
from collections import Counter
from PIL import Image,ImageDraw,ImageFont,ImageChops
from functools import lru_cache
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/08-10/review/';ENTRY=ROOT+'index.html';DOC='ult-doc-model'
SOURCE='c307984d99a9c02b8ed83832d8843487a609f9f4';SOURCE_TREE='9fdb64a815c852c699f53db80c9ddc89eea9f306'
BRANCH='equipment/qa-08-10-ultimus-physical-second-c30798';BASE='f61a565f8e28431fab814ec4996d48542cd3a3de'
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
def srcpose(s):
 a=s['asset'];e=s['enhanced'];p=s['pressed']
 need(a in ('direct','history')and type(e)is bool and p in (None,'0','58')and (a=='direct'or not e)and (e or p is None),'exact source documentary preview pose')
 return [e,p]
def posekey(s):return json.dumps(srcpose(s),separators=(',',':'))
def mat4(a,b):return [sum(a[k*4+r]*b[c*4+k]for k in range(4))for c in range(4)for r in range(4)]
I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
def attr_check(actual,expected,raw):
 if expected is None:need(actual is None,'exact absent source geometry attribute');return
 need(type(actual)is dict and set(actual)==set(expected)|({'base64'}if raw else set())and {k:v for k,v in actual.items()if k!='base64'}==expected,'actual exact native typed source attribute digest/count')
 if raw:
  b=base64.b64decode(actual['base64'],validate=True);need(len(b)==expected['bytes']and SHA(b)==expected['sha256'],'exact retained current native raw typed source attribute bytes')
# Only the two focused physical label textures, exact source font and known
# source-specific near-confusions; this is not a generic website font gate.
PHYSICAL_LABEL_RIVALS={
 'F1':('F2','F3','F4','F5','F6','F7','F8','F9','FI','E1','P1','T1'),
 'PEDAL':('PEDAI','PEDAX','PEDAT','BEDAL','PEDOL','PEPAL','PFDAL','PEDAR','PEOAL')
}
@lru_cache(maxsize=128)
def physical_label_templates(label,n,w,h):
 font=HERE.parents[2]/'public/fonts/twentieth-century/Twentieth-Century-Bold.ttf'
 ft=ImageFont.truetype(str(font),n);width=ft.getlength(label)
 steps=[v/4 for v in range(-4,5)];out=[]
 for dx in steps:
  left=w/2-width/2+dx;cuts=[left+ft.getlength(label[:i])for i in range(len(label)+1)]
  bands=[(max(0,math.floor(cuts[i])-1),0,min(w,math.ceil(cuts[i+1])+1),h)for i in range(len(label))]
  for dy in steps:
   for scale in (1,4):
    f=ImageFont.truetype(str(font),n*scale);z=Image.new('L',(w*scale,h*scale))
    ImageDraw.Draw(z).text(((w/2+dx)*scale,(h/2+dy)*scale),label,font=f,anchor='mm',fill=255)
    z=z.resize((w,h),Image.Resampling.BOX);out.append((z,bands))
 return width,out
def alpha_sum(im):return sum(i*n for i,n in enumerate(im.histogram()))
def alpha_similarity(a,b,band=None):
 if band:a=a.crop(band);b=b.crop(band)
 hi=alpha_sum(ImageChops.lighter(a,b))
 return alpha_sum(ImageChops.darker(a,b))/hi if hi else 0.
def registered_source_glyphs(rgba,p,m,n):
 label=m['label'];w,h=rgba.size
 need(label in PHYSICAL_LABEL_RIVALS and m['bg']is None,'exact focused transparent source label scope')
 ink=tuple(bytes.fromhex(m['ink'][1:]));need(len(set(ink))==1,'exact source achromatic texture ink')
 # Canvas clears to transparent black. Grayscale font AA may experience one
 # premultiplied integer round-trip; colorants may not enter the blank field.
 for r,g,b,a in rgba.getdata():
  if a==0:need((r,g,b)==(0,0,0),'exact source unpainted transparent pixels')
  else:need(r==g==b and all(abs((v-c)*a/255)<=1.05 for v,c in zip((r,g,b),ink)),'complete actual source label alpha/ink palette')
 mask=rgba.getchannel('A');wref,templates=physical_label_templates(label,n,w,h)
 need(abs(p['width']-wref)<=1.5,'independent exact source full text advance (native pixel quantization)')
 # One shared center/vertical registration, bounded at one pixel; the
 # per-member bands are the pinned cumulative full-text advance, with one
 # edge pixel for AA. No independent glyph movement/resizing or crop reuse.
 scored=[]
 for ref,bands in templates:
  whole=alpha_similarity(mask,ref)
  if whole>=.73:
   per=tuple(alpha_similarity(mask,ref,b)for b in bands)
   if min(per)>=.68:scored.append((whole,min(per),per,bands))
 need(scored,'actual per-character registered pinned source glyphs')
 best=max(scored,key=lambda q:(q[0],q[1]))
 # A source-specific close glyph replacement (e.g. E for F) can preserve
 # almost all the whole-label pixels. Require each changed member to favor
 # its independently pinned source stroke pattern over the exact confusable
 # label, using the same source band and a finite bounded raster registration.
 for other in PHYSICAL_LABEL_RIVALS[label]:
  idx=next(i for i,(a,b)in enumerate(zip(label,other))if a!=b)
  _,refs=physical_label_templates(other,n,w,h)
  rival=max(alpha_similarity(mask,r,best[3][idx])for r,_ in refs)
  need(best[2][idx]-rival>=.025,'actual pinned member source stroke/negative-space proof against '+other)
def source_label_shape(rgba,p,m,n,ink):
 # Focused native documentary labels F1 and PEDAL: retain actual text-shaped
 # pixels, not merely a bounding box occupied by a solid block. Compare the
 # whole measured native opaque ink mask with the independently bundled bold
 # font, normalized only for raster edge quantization (not source placement).
 if m['label'] not in ('F1','PEDAL'):return
 font=HERE.parents[2]/'public/fonts/twentieth-century/Twentieth-Century-Bold.ttf'
 need(font.is_file()and SHA(font.read_bytes())=='67114ab11789f15f2ea6c7437ba2085bc311b04d16f01f0f071afc7ea8e147a7','exact source bundled bold face for independent whole-label shape')
 need(min(y for x,y in ink)>=p['y']-p['ascent']-2 and max(y for x,y in ink)<=p['y']+p['descent']+2,'actual source label native vertical ink extent')
 mask=Image.new('L',rgba.size)
 for x,y in ink:mask.putpixel((x,y),255)
 ref=Image.new('L',rgba.size);ft=ImageFont.truetype(str(font),n);ImageDraw.Draw(ref).text((p['x'],p['y']),m['label'],font=ft,anchor='mm',fill=255)
 ref=ref.point(lambda v:255 if v>=180 else 0)
 bbox=ref.getbbox();actual=mask.getbbox();need(bbox and actual,'actual nonempty independently rasterized source label')
 def crop_shape(im,b):
  im=im.crop(b)
  return im.resize((96,48),Image.Resampling.BOX).point(lambda v:255 if v>=128 else 0)
 a=crop_shape(mask,actual);b=crop_shape(ref,bbox);aa=set(i for i,v in enumerate(a.getdata())if v);bb=set(i for i,v in enumerate(b.getdata())if v)
 w,h=actual[2]-actual[0],actual[3]-actual[1];rw,rh=bbox[2]-bbox[0],bbox[3]-bbox[1]
 need(abs(w-rw)<=3 and abs(h-rh)<=3,'actual independently pinned source label ink geometry')
 # The source font has distinctive negative spaces and multiple strokes.
 # Integer-edge AA differences remain bounded; full rectangles or different
 # glyph words cannot satisfy both shape intersection and ink density.
 need(len(aa&bb)/len(aa|bb)>=.48 and abs(len(aa)-len(bb))/(96*48)<=.18 and len(aa)<.87*96*48,'actual pinned source whole-label glyph shape, not solid ink')
 registered_source_glyphs(rgba,p,m,n)
def texture_verify(p,m,raw,g):
 need(p['text']==m['label']and p['canvasWidth']==m['width']and p['canvasHeight']==m['height']and p['x']==m['width']/2 and p['y']==m['height']/2 and p['align']=='center'and p['baseline']=='middle'and p['fontReady']is True and p['fontReadyAtPaint']is True,'exact actual source texture text, dimensions, authored center and weighted loaded native face')
 need(type(p['font'])is str and re.search(r'^bold [0-9]+px ["\']?Twentieth Century',p['font'])and 0<p['width']<=.92*m['width'] and all(num(p[k])for k in ('ascent','descent','actualLeft','actualRight'))and p['ascent']+p['descent']>0 and p['actualLeft']+p['actualRight']>0,'genuine native measured source label ink and fit')
 need(p['fillStyle']==m['ink'] and p['clear']==[0,0,m['width'],m['height']] and p['background']==(None if m['bg']is None else {'rect':[0,0,m['width'],m['height']],'color':m['bg']}),'exact actual native physical source authored ink, background and complete paint region')
 faces=[f for f in p['faces']if f['family'].strip('"\'')=='Twentieth Century' and f['weight']=='700'and f['style']=='normal'];need(1<=len(faces)<=2 and any(f['status']=='loaded'for f in faces)and all(f['status']in ('loaded','unloaded')for f in faces),'actual primary bundled source bold face loaded when painting; exact two identical declared faces')
 def size(font):
  z=re.match(r'^bold ([0-9]+)px ["\']?Twentieth Century',font);need(z is not None,'exact source physical texture primary font');return int(z.group(1))
 n=size(p['font']);need(5<=n<=math.floor(m['height']*.70),'exact source permitted integer font fitting range')
 ms=p['measurements'];need(len(ms)==math.floor(m['height']*.70)-n+1 and [size(v['font'])for v in ms]==list(range(math.floor(m['height']*.70),n-1,-1))and all(v['text']==m['label']and num(v['width'])and v['width']>0 for v in ms)and all(v['width']>.92*m['width']for v in ms[:-1])and near(ms[-1]['width'],p['width']) and ms[-1]['font']==p['font'],'actual complete descending measured native source fit, maximum fitting source type')
 need(type(p['ordinal'])is int and 0<p['ordinal']<g['ordinal'] and p['documentToken']==g['documentToken']and p['url']==g['url']and p['raw']==raw and p['rawUnits']==units(raw)and p['writes']==0,'same current native source texture paint before geometry')
 need(type(p['textureUUID'])is str and p['textureUUID']and type(p['materialUUID'])is str and p['materialUUID'],'actual own source material/texture identity')
 need(re.fullmatch(r'#[0-9a-fA-F]{6}',p['fillStyle'])and p['png'].startswith('data:image/png;base64,'),'native exact canvas texture paint color and PNG')
 b=base64.b64decode(p['png'].split(',',1)[1],validate=True)
 with Image.open(io.BytesIO(b))as im:
  rgba=im.convert('RGBA');need(rgba.size==(m['width'],m['height']),'actual native source texture raster dimensions');paper=(0,0,0,0)if m['bg']is None else (*tuple(bytes.fromhex(m['bg'][1:])),255);need(sum(v==paper for v in rgba.getdata())>=im.width,'actual native source texture unpainted or authored background footprint');rgb=tuple(bytes.fromhex(p['fillStyle'][1:]));ink=[(i%im.width,i//im.width)for i,c in enumerate(rgba.getdata())if c[3]>=180 and max(abs(c[j]-rgb[j])for j in range(3))<=6]
  need(len(ink)>=max(2,math.ceil(p['width']*.12))and max(x for x,y in ink)>min(x for x,y in ink)and max(y for x,y in ink)>min(y for x,y in ink),'actual native source texture has authored measured distributed glyph ink')
  # Ink must lie within the independently measured horizontal source fillText bounding box; retain generous actual AA edge of at most two pixels.
  need(min(x for x,y in ink)>=p['x']-p['actualLeft']-2 and max(x for x,y in ink)<=p['x']+p['actualRight']+2,'actual source texture glyph footprint anchored to measured native text')
  source_label_shape(rgba,p,m,n,ink)
 return True
def source_shape(g,E,history,raw):
 a=g['source']['asset'];k=posekey(g['source']);rows=g['meshes'];want=E['geometry'][a];dynamic=E['poses'][a][k]
 need(len(rows)==len(want)==len(dynamic)and len({tuple(q['path'])for q in rows})==len(rows)and len({q['uuid']for q in rows})==len(rows)and all(type(q['uuid'])is str and q['uuid']and type(q['parentUUID'])is str and q['parentUUID']for q in rows),'complete unique actual source mesh path/identity roster')
 need(type(g['rawGeometry'])is bool and g['ownerMapSize']==sum(q['owner']is not None for q in want),'actual exact source physical owner map roster')
 ids={};textures=set();textureIDs={};labels=0
 for r,o,z in zip(rows,want,dynamic):
  for f in ('path','name','originalName','parent','owner'):need(type(r[f])is type(o[f])and r[f]==o[f],f'exact native source mesh {f} {o["name"]}')
  need(r['ancestorVisible'] is z['ancestorVisible'] and r['visible'] is z['visible'],'actual dynamic source visibility, including hidden original body and enhanced layer')
  need(near(r['matrix'],z['matrix'],1e-9)and len(r['matrix'])==len(r['inverse'])==16 and near(mat4(r['matrix'],r['inverse']),I,1e-7),'actual exact source mesh world matrix and inverse')
  need(near(r['material'],o['material'],1e-10),'actual source current material/color/opacity/map identity dimensions and canonical text')
  for f in ('position','normal','uv','index'):attr_check(r[f],o[f],g['rawGeometry'])
  if g['rawGeometry']:
   ms=[v['map']for v in o['material']if v['map']is not None]
   need(len(r['textureProof'])==len(ms),'exact source native same-owner texture roster')
   for p,m in zip(r['textureProof'],ms):
    texture_verify(p,m,raw,g);need(p['textureUUID']not in textures,'unique native physical source texture');textures.add(p['textureUUID']);labels+=1;textureIDs[tuple(r['path'])]=(p['materialUUID'],p['textureUUID'])
  else:need('textureProof'not in r,'exact compact versus native raw texture proof flag')
  ids[tuple(r['path'])]=(r['uuid'],r['parentUUID'])
 active=g['source']['active'];need(type(active)is str and active,'actual source active model identity')
 previous=history.get(a)
 if previous is None:
  need(active not in {v[0]for v in history.values()},'distinct source asset current actual scene identity');history[a]=(active,ids,textureIDs if g['rawGeometry']else None)
 else:
  need(previous[:2]==(active,ids),'same cached source model, original and enhanced mesh/parent identities across all dry poses and asset returns')
  if g['rawGeometry']:
   if previous[2]is None:history[a]=(active,ids,textureIDs)
   else:need(textureIDs==previous[2],'same actual source texture and material UUIDs across original/enhanced visibility')

 if g['rawGeometry']:need(labels==(29 if a=='direct'else 0),'all 29 exact native source documentary texture maps; historical has no embedded textures')
 return len(rows)
def source_state(s,E):
 a=s['asset'];srcpose(s);need(s['view']in E['views'][a]and type(s['active'])is str and s['active']and len(s['target'])==3 and all(num(x)for x in s['target']),'exact actual source lexical view/target/active')
def camera_check(c,s,frames,allow_lost=False):
 need(c is not None and all(c[k]==s[k]for k in ('asset','view','enhanced','pressed','active','target'))and c['currentCanvas'] is True and rect(c['rect']) and ints(c['backing'],2)and num(c['pixelRatio'])and 0<c['pixelRatio']<=1.6,'actual current source camera and canvas')
 r=c['rect'];ratio=c['pixelRatio'];need(c['backing']==[math.floor(r['width']*ratio),math.floor(r['height']*ratio)] and near(c['aspect'],r['width']/r['height'],1e-10)and near(c['near'],.003)and near(c['far'],8)and near(c['zoom'],1)and num(c['fov'])and 0<c['fov']<170,'actual source projection current CSS/backing/finite FOV')
 m,p,v=c['matrix'],c['projection'],c['inverse'];need(all(type(x)is list and len(x)==16 and all(num(y)for y in x)for x in (m,p,v))and near([m[i]for i in (3,7,11,15)],[0,0,0,1])and near(m[12:15],c['position']),'actual finite native source perspective/world pose')
 axes=[m[i:i+3]for i in (0,4,8)];need(all(near(sum(x*x for x in a),1,1e-8)for a in axes)and all(abs(sum(x*y for x,y in zip(axes[i],axes[j])))<=1e-8 for i,j in ((0,1),(0,2),(1,2))),'actual native orthonormal source camera axes')
 f=1/math.tan(math.radians(c['fov'])/2);n,z=c['near'],c['far'];want=[f/c['aspect'],0,0,0,0,f,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0];need(near(p,want,1e-8)and near(mat4(p,v),I,1e-7),'actual exact native perspective projection and inverse')
 need(type(c['nativeLost'])is bool and (allow_lost or not c['nativeLost']),'current native source graphics context available')
 if c['nativeLost']:return
 frame=frames.get(c['renderOrdinal']);need(frame is not None and frame['source']==s and frame['scene']==c['scene']and frame['camera']==c['camera']and frame['context']==c['context']and frame['backing']==c['backing']and frame['pixelRatio']==c['pixelRatio']and near(frame['cameraMatrix'],m)and near(frame['projection'],p),'actual current source camera and pose bound to native successful render')
 fr=frame['rect'];need(near(fr['width'],r['width'])and near(fr['height'],r['height'])and near(fr['x']+frame['scroll'][0],r['x']+c['scroll'][0],.02)and near(fr['y']+frame['scroll'][1],r['y']+c['scroll'][1],.02),'actual source render/current canvas document coordinates including physical page scroll')
def named_camera(c,asset,view,carrier=None):
 r=c['rect'];q=oracle(['--camera',asset,view,r['width'],r['height']])
 need(all(near(c[k],q[k],1e-8)for k in q),'native exact source named camera current fit, not claimed identical projection between different assets')
def options(q,id,values,selected):
 need(q['id']==id and q['tag']=='SELECT'and q['current']is True and q['value']==selected and type(q['disabled'])is bool and q['options']==[dict(value=a,text=b,disabled=False,selected=a==selected)for a,b in values],'exact current source SELECT typed ordered option identity')
ASSET_TEXT=[('direct','Metric model + optional exterior'),('history','Historical Palace model')]
def snapshot_check(s,E,frames,viewport):
 src=s['source'];source_state(src,E);a=src['asset'];c=s['camera'];camera_check(c,src,frames,True)
 q=s['controls'];options(q['asset'],'ult-doc-asset-mode',ASSET_TEXT,a);p=q['part']['value'];parts=E['parts'][a];options(q['part'],'ult-doc-part',[(x['id'],x['label'])for x in parts],p);part=next(x for x in parts if x['id']==p)
 need(q['partInfo']==part['label']+' · '+part['note'],'exact selected source part documentary text')
 need(q['exterior']['current']is True and q['key']['current']is True and q['exterior']['pressed']==str(src['enhanced']).lower()and q['key']['pressed']==str(src['pressed'] is not None and src['pressed']==p).lower(),'actual current source dry local pose controls')
 need({x['view']for x in q['views']if not x['hidden']}==set(E['views'][a])and all(x['current']is True and type(x['disabled'])is bool for x in q['views']),'actual current source named view controls')
 pressable=['58','60','62','74','30','22','23','32','34','40','42','44','46','48','50','52','54','35','37','0']
 if not c['nativeLost']and not q['asset']['disabled']:
  need(q['exterior']['disabled']is(a=='history')and q['key']['disabled']is(not(a=='direct'and src['enhanced'] and p in pressable)),'actual historical passive and source-local control availability')
 l=s['layout'];need(l['viewport']==viewport and l['root']['scroll'][0]<=l['root']['client'][0] and l['body']['scroll'][0]<=l['body']['client'][0] and l['scroll'][0]==0,'actual source responsive root/body without horizontal overflow')
 rootW=l['root']['client'][0];need(0<rootW<=viewport[0]and l['canvas']['id']==DOC and l['owner']['id']=='ult-doc-viewport'and l['canvas']['tag']=='CANVAS'and l['owner']['tag']=='DIV'and l['canvas']['current']is True and l['owner']['current']is True and l['canvas']['rect']==c['rect']and inside(c['rect'],l['owner']['rect']),'actual responsive source canvas inside native current viewport owner')
 for e in l['elements']:need(e['current']is True and rect(e['rect'])and e['rect']['x']>=-.02 and e['rect']['right']<=rootW+.02,'actual source control/table container inside responsive root')
 lab=l['label'];need(q['labelToggle']=={'current':True,'checked':True}and lab['current']is True and lab['text']==part['label']and type(lab['hidden'])is bool and lab['visible']is(not lab['hidden']),'exact current native text label')
 if c['nativeLost']:need(lab['hidden']is True and q['key']['disabled']is True and q['exterior']['disabled']is True and s['graphics']['nativeLost']is True,'native graphics-held document has no current label or visual action')
 if lab['visible']:
  d=lab['dataset'];need(d['sourcePart']==p and d['sourceAsset']==a and d['shifted']in ('true','false') and inside(lab['rect'],c['rect'],0)and lab['fontReady']is True and all(x<=y for x,y in zip(lab['scroll'],lab['client'])),'actual native current source label fully readable inside model')
  ox=float(d['anchorX']);oy=float(d['anchorY']);need(num(ox)and num(oy)and 0<=ox<=c['rect']['width']and 0<=oy<=c['rect']['height'],'actual unshifted source owner anchor in current canvas')
 need(s['graphics']['context']==c['context'] and s['graphics']['bad']==0 and s['graphics']['nativeLost']is c['nativeLost']and s['graphics']['lastFrame']==c['renderOrdinal']and s['theme']in('light','dark'),'actual snapshot current native source graphics counts/theme')
 return part
def native_clock(q,N,raw,events,terminal=False):
 need(q['documentToken']==N['documentToken'] and q['timeOrigin']==N['timeOrigin'] and q['url']==N['url'] and q['raw']==raw and q['rawUnits']==units(raw),'exact same current native document/custody bytes')
 if not terminal:need(q['writes']==0,'no detached registration source mutation by physical viewer')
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
 ids=[];paths=[];blobs=[]
 for i,r in R.items():
  p=P[i];z=Z[i];b=B[i];q=S[i];ids.extend([r['order'],p['order'],z['order']]);u=urllib.parse.urlsplit(r['url'])
  need(r['method']=='GET'and p['status']==200 and r['url']==p['url']and r['loaderId']==p['loaderId']==F['loaderId']and r['frameId']==p['frameId']==F['id']and r['documentURL']==F['url']and finite_seq(r,['timestamp'])and finite_seq(p,['timestamp'])and finite_seq(z,['time','bytes'])and r['timestamp']<=min(p['timestamp'],z['time'])and r['order']<p['order']<z['order'],'actual typed current source resource native callbacks and event order')
  need(b['representation']in('base64','UTF8')and {k:b[k]for k in ('path','bytes','sha256')}==q,'actual exact decoded native response body')
  if r['url'].startswith('blob:'):need(False,'original exact Ultimus assets contain no embedded image resources')
  else:
   need(u.scheme+'://'+u.netloc==origin and not u.fragment and '..'not in u.path.split('/')and '%'not in u.path and u.path.startswith('/'),'actual safe current same-origin source path')
   path=u.path+'index.html'if u.path.endswith('/')else u.path;f=dist/path.lstrip('/');ret=root/'published'/path.lstrip('/');need(f.is_file()and ret.is_file()and f.resolve().is_relative_to(dist.resolve())and ret.resolve().is_relative_to((root/'published').resolve()),'exact retained source publication path');data=f.read_bytes();need(ret.read_bytes()==data,'actual retained native current published body equals independently rebuilt source');paths.append(path)
  need(q=={'path':path,'bytes':len(data),'sha256':SHA(data)},'actual native body bytes exact source publication or embedded image')
 need(sorted(ids)==list(range(1,len(ids)+1))and T['transportOrdinal']==len(ids),'complete unique actual native network callback chronology')
 need(paths.count(ENTRY)==1 and any(r['type']=='Document'and r['url']==origin+ROOT for r in R.values())and all(s['file']in paths for s in sites),'actual current entry and executed source module response')
 need(sorted(blobs)==sorted(x['blobURL']for x in N['blobs'])and len(blobs)==len(set(blobs)),'complete actual original historical image request/creator identity')
 need(N['blobs']==[]and source['embedded']==[],'no original embedded images or unrelated blob creation')
 for s in sites:
  b=(dist/s['file'].lstrip('/')).read_bytes();need(len(b)==s['bytes']and SHA(b)==s['sha256'],'exact independently built current native script site bytes')
 return len(R),sorted(set(paths)),ctx['id']
def select_events(rows,id,keys,progress):
 relevant=[e for e in rows if e['stage']=='early'and e['id']==id and e['type']in('input','change','keydown','keyup')]
 need(all(e['trusted'] is True and e['targetCurrent']is True and e['tag']=='SELECT' for e in relevant),'trusted current native SELECT input')
 need([e['key']for e in relevant if e['type']=='keydown']==keys and ([e['key']for e in relevant if e['type']=='keyup']==keys or (id=='ult-doc-asset-mode'and not [e for e in relevant if e['type']=='keyup'])) and [e['selected']['value']for e in relevant if e['type']=='input']==progress and [e['selected']['value']for e in relevant if e['type']=='change']==progress,'complete exact ordered native keyboard SELECT progression')
 # Native input immediately precedes change for a given key and repeats over the actual source selector; no generated extra selection.
 change=[e for e in relevant if e['type']in('input','change')]
 need([e['type']for e in change]==['input','change']*len(progress),'exact native input/change pairs in source selector order')
 for i,value in enumerate(progress):
  for e in change[i*2:i*2+2]:
   r=e['selected'];need(r['current']is True and r['id']==id and r['tag']=='SELECT' and r['disabled']is False and r['value']==value and [v['value']for v in r['options']if v['selected']]==[value] and all(v['disabled']is False for v in r['options']),'exact current trusted source selector target, sole selected source option')
 return {e['ordinal']for e in relevant}
def single_click(rows,id=None,view=None):
 q=[e for e in rows if e['stage']=='early'and e['type']=='click'and (id is None or e['id']==id)and (view is None or e['view']==view)]
 need(len(q)==1 and q[0]['trusted']is True and q[0]['targetCurrent']is True and q[0]['tag']=='BUTTON','exact current trusted native source control click');return q[0]
def ray_payload(s,point):
 c=s['camera'];r=c['rect'];return dict(asset=s['source']['asset'],pose=srcpose(s['source']),camera=c,x=point[0]-r['x'],y=point[1]-r['y'],width=r['width'],height=r['height'])
def action_check(a,x,z,G,N,E,consumed):
 k=a['kind'];name=a['name'];s=x['source'];t=z['source'];rows=[e for e in N['events']if x['ordinal']<e['ordinal']<z['ordinal']]
 need(x['ordinal']<z['ordinal']and x['raw']==z['raw']and x['writes']==z['writes']==0,'actual physical action exact custody and bracket')
 if k not in ('asset',):need(s['asset']==t['asset']and s['active']==t['active'],'actual same current source asset and model identity')
 if k not in ('preview','asset'):need(srcpose(s)==srcpose(t),'no unrequested current source physical pose changes')
 if k!='theme':need(x['theme']==z['theme'],'no unrequested source theme change')
 if k=='theme':
  single_click(rows,'themeToggle');need(z['theme']==a['target']!=x['theme'],'exact trusted source theme transition')
 elif k=='view':
  single_click(rows,view=a['target']);need(t['view']==a['target'],'exact source named view transition');named_camera(z['camera'],t['asset'],t['view'],srcpose(t)[1])
 elif k=='part':
  p=[v['id']for v in E['parts'][s['asset']]];old=p.index(x['controls']['part']['value']);end=p.index(a['target']);keys=['Home']if end==0 else['End']if end==len(p)-1 else ['ArrowDown' if end>old else 'ArrowUp']*abs(end-old)
  prog=[p[end]]if keys[0]in('Home','End')else[p[i]for i in range(old+(1 if end>old else -1),end+(1 if end>old else -1),1 if end>old else -1)]
  need(a['keys']==keys and a['result']==prog and z['controls']['part']['value']==a['target'],'exact source physical part selection and ordered intermediate controls');select_events(rows,'ult-doc-part',keys,prog)
  part=next(v for v in E['parts'][s['asset']]if v['id']==a['target']);need(t['view']==part['view'],'selected source part exact named inspection camera');named_camera(z['camera'],t['asset'],t['view'],srcpose(t)[1])
 elif k=='asset':
  need(t['asset']==a['target']!=s['asset'] and not z['controls']['asset']['disabled']and t['active']!=s['active'],'actual distinct ready source reference/current model');select_events(rows,'ult-doc-asset-mode',[a['key']],[a['target']]);need(x['ordinal']<a['result']['ordinal']<z['ordinal'] and ((a['result']['controls']['asset']['disabled']is True and a['result']['controls']['asset']['value']==s['asset'])or(a['result']['controls']['asset']['disabled']is False and a['result']['controls']['asset']['value']==a['target'])),'actual immediate native selector pending or already committed before final ready asset')
  need(srcpose(t)==[t['asset']=='direct',None],'new source asset resets to correct default documentary mode')
 elif k=='preview':
  control=a['control'];single_click(rows,'ult-doc-'+control+'-preview');old=srcpose(s);selected=x['controls']['part']['value']
  need(s['asset']=='direct'and control in ('key','exterior'),'actual valid direct dry preview control')
  want=[not old[0],None]if control=='exterior'else [True,None if old[1]==selected else selected]
  need(srcpose(t)==want and (control!='key'or old[0] and selected in ('58','0'))and x['controls']['part']['value']==z['controls']['part']['value'],'exact single source F1/pedal pose or original exterior transition with same selection')
 elif k=='ray':
  point=a['point'];need(ints(point,2),'actual integer native pointer owner coordinates');ev=[e for e in rows if e['stage']=='early'and e['type']in('pointerdown','pointerup')and e['id']==DOC]
  c=x['camera'];r=c['rect'];need(r['x']<=point[0]<r['right']and r['y']<=point[1]<r['bottom'],'native source pointer inside exact current canvas')
  cz=z['camera'];need(c['nativeLost']is False and cz['nativeLost']is False and c['currentCanvas']is True and cz['currentCanvas']is True and all(c[k]==cz[k]for k in ('camera','scene','context','active','asset','view','enhanced','pressed','rect','backing','pixelRatio','scroll'))and near(c['matrix'],cz['matrix'],1e-9)and near(c['projection'],cz['projection'],1e-9),'native source ray selection preserves current camera pose and healthy source context')
  need(len(ev)==2 and [e['type']for e in ev]==['pointerdown','pointerup']and all(e['trusted']is True and e['targetCurrent']is True and e['pointOwnsCanvas']is True and e['pointOwner']==DOC and e['tag']=='CANVAS' and e['phase']==1 and type(e['phase'])is int and ints([e['x'],e['y']],2) and [e['x'],e['y']]==point and e['pointerType']=='mouse'and e['primary']is True and type(e['pointerId'])is int and e['pointerId']>0 and type(e['button'])is int and e['button']==0 and type(e['buttons'])is int and near(e['source'],s) and type(e['context'])is int and e['context']==c['context'] and e['nativeLost']is False and e['theme']==x['theme'] and e['raw']==x['raw'] and e['rawUnits']==units(x['raw']) and type(e['writes'])is int and e['writes']==0 and e['documentToken']==x['documentToken']for e in ev)and ev[0]['pointerId']==ev[1]['pointerId']and [e['buttons']for e in ev]==[1,0]and ev[0]['token']!=ev[1]['token']and ev[0]['ordinal']<ev[1]['ordinal'],'actual genuine current native source primary button down/up, current asset/context/physical point and custody')
  rr=oracle(['--ray'],ray_payload(x,point));need(near(rr,a['independentRay'],1e-8)and rr['hit']['owner']==a['target']==z['controls']['part']['value'],'independent exact current geometry source owner ray')
  h=[q for q in N['hits']if q['eventToken']==ev[1]['token']];need(len(h)==1 and ev[1]['ordinal']==h[0]['eventOrdinal']<h[0]['ordinal']<z['ordinal'] and h[0]['ordinal']not in consumed,'actual exact source native ray event binding');h=h[0]
  hc=h.get('camera');frames={f['ordinal']:f for f in N['frames']};need(type(hc)is dict and type(hc['context'])is int and type(hc['renderOrdinal'])is int and h['raw']==x['raw'] and h['rawUnits']==units(x['raw'])and type(h['writes'])is int and h['writes']==0 and h['documentToken']==x['documentToken'],'actual ray current lexical source custody and camera receipt')
  camera_check(hc,s,frames)
  need(all(hc[k]==c[k]for k in ('scene','camera','context','active','asset','view','enhanced','pressed','currentCanvas','rect','backing','pixelRatio','scroll'))and near(hc['matrix'],c['matrix'],1e-9)and near(hc['projection'],c['projection'],1e-9)and near(hc['inverse'],c['inverse'],1e-9),'actual exact current source hit camera/scene/context and projection at held source point')
  latest=max((f for f in frames.values()if f['afterOrdinal']<h['ordinal']),key=lambda f:f['ordinal'],default=None)
  need(latest is not None and latest['ordinal']==hc['renderOrdinal']and hc['renderOrdinal']>=c['renderOrdinal'],'native hit uses latest completed current source renderer frame')
  geom=G[a['geometry']];matches=[v for v in E['geometry'][s['asset']]if v['name']==rr['hit']['name']and v['owner']==rr['hit']['owner']]
  need(len(matches)==1,'independent exact source mesh hit name/path uniqueness');expected=matches[0]
  actual=[v for v in geom['meshes']if v['path']==expected['path']and v['name']==expected['name']and v['owner']==expected['owner']]
  need(len(actual)==1 and actual[0]['uuid']==h['hit']['uuid']and actual[0]['ancestorVisible']is True and actual[0]['visible']is True and near(h['origin'],rr['origin'],1e-8)and near(h['direction'],rr['direction'],1e-8)and near({p:v for p,v in h['hit'].items()if p!='uuid'},rr['hit'],1e-7),'actual native frontmost exact source mesh UUID/path/name identity and independent ray')
  consumed.add(h['ordinal'])
 elif k in ('wheel','drag'):
  need(not near(x['camera']['matrix'],z['camera']['matrix'],1e-6),'actual trusted native camera motion with unchanged local preview')
  ev=[e for e in rows if e['stage']=='early'and e['id']==DOC and e['type']in('wheel','pointerdown','pointerup','pointermove')]
  need(all(e['trusted']is True and e['targetCurrent']is True for e in ev),'genuine actual current native camera input')
  if k=='wheel':
   q=[e for e in ev if e['type']=='wheel'];need(len(q)==1 and q[0]['pointOwnsCanvas']is True and [q[0]['x'],q[0]['y']]==a['point']and q[0]['delta']==[0,-160,0,0],'actual source native wheel point/delta')
  else:
   down=[e for e in ev if e['type']=='pointerdown'];up=[e for e in ev if e['type']=='pointerup'];held=[e for e in ev if e['type']=='pointermove'and e['buttons']==1];need(len(down)==len(up)==1 and len(held)>=2 and [down[0]['x'],down[0]['y']]==a['point']and [up[0]['x'],up[0]['y']]==a['end']and down[0]['pointOwnsCanvas'] is True and all(e['pointerId']==down[0]['pointerId']and e['pointerType']=='mouse'and down[0]['ordinal']<e['ordinal']<=up[0]['ordinal']for e in held+up),'actual source native held drag and release exact pointer path')
 elif k=='glBlocked':
  need(not [e for e in rows if e['id']=='ult-doc-key-preview'and e['type']=='click']and x['graphics']['nativeLost']and z['graphics']['nativeLost']and x['graphics']==z['graphics']and x['source']==z['source']and x['controls']['key']['disabled']is True and z['controls']['key']['disabled']is True,'native source held disabled control, no click, draw or preview change')
 elif k in ('glLose','glRestore'):
  q=a['result'];need(q in N['interventions'] and x['ordinal']<q['ordinal']<q['afterOrdinal']<z['ordinal']and q['kind']=='gl'and q['currentCanvas']is True and q['context']==x['graphics']['context']==z['graphics']['context'],'actual same current native source GL intervention')
  kind='webglcontextlost'if k=='glLose'else'webglcontextrestored';es=[e for e in rows if e['type']==kind and e['stage']=='post-task'];need(len(es)==1 and es[0]['trusted']is True and es[0]['targetCurrent']is True and es[0]['context']==q['context']and q['ordinal']<es[0]['ordinal'],'actual trusted current context native dispatch completed')
  if k=='glLose':need(q['action']=='lose'and q['before']is False and x['graphics']['nativeLost']is False and z['graphics']['nativeLost']is True and es[0]['defaultPrevented']is True and x['graphics']['draws']==z['graphics']['draws'],'actual native source context held without corrupt draw')
  else:need(q['action']=='restore'and q['before']is True and x['graphics']['nativeLost']is True and z['graphics']['nativeLost']is False and z['graphics']['draws']>x['graphics']['draws'] and any(e['token']==q['lossToken']and e['ordinal']==q['lossOrdinal'] and e['defaultPrevented']is True and e['type']=='webglcontextlost'and e['stage']=='post-task'for e in N['events']),'same native lost epoch exact trusted recovery and source draws')
 else:need(False,'unexpected physical action')
 if 'geometry'in a:need(G[a['geometry']]['source']==t and G[a['geometry']]['ordinal']>z['ordinal'],'actual post-action exact native geometry')

def image_lattice(name,src,r,viewport,part):
 # Exact actual 320px whole-source photographs: original coarse sampling
 # undersampled the compact wide assembly underneath its legitimate label.
 # Increase sample density there only, never weaken foreground/matte floors
 # or the five same-mesh reciprocal source rays per sample.
 if viewport==[320,844] and r['width']==255 and r['height']==340 and src['view']=='whole':
  if name in ('light-enhanced-whole','dark-enhanced-whole') and src['asset']=='direct' and srcpose(src)==[True,None] and part=='29':return 24,18
  if name=='dark-original-history' and src['asset']=='history' and srcpose(src)==[False,None] and part=='25':return 24,18
 return 12,9
def distributed_image_support(fg,support):
 return fg>=3 and len(support)>=3 and len({p[0]for p in support})>=2 and len({p[1]for p in support})>=2
def image_check(i,x,z,g,E,root,viewport):
 c=x['camera'];r=c['rect'];need(x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']and x['source']==z['source']==g['source']and x['camera']==z['camera']==g['camera']and x['theme']==z['theme']and c['nativeLost']is False,'stable actual current source screenshot and source geometry bracket')
 clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])];need(i['clip']==clip and 0<=clip[0]<clip[2]<=viewport[0]and 0<=clip[1]<clip[3]<=viewport[1],'actual complete current canvas screenshot clip')
 name=i['name'];need(i['full']==name+'-viewport.png'and i['model']==name+'-model.png','exact actual source image filename')
 for f,length,sha in (('full','fullBytes','fullSha'),('model','modelBytes','modelSha')):
  b=(root/i[f]).read_bytes();need(len(b)==i[length]and SHA(b)==i[sha]and b.startswith(b'\x89PNG\r\n\x1a\n'),'actual native source retained PNG bytes')
 with Image.open(root/i['full'])as f,Image.open(root/i['model'])as m:
  im=m.convert('RGB');need(f.size==tuple(viewport)and im.size==(clip[2]-clip[0],clip[3]-clip[1])and f.convert('RGB').crop(tuple(clip)).tobytes()==im.tobytes(),'single actual viewport PNG and exact current model crop')
  src=x['source'];a=src['asset'];label=x['layout']['label'];box=label['rect'];W,H=im.size;points=[]
  nxDiv,nyDiv=image_lattice(name,src,r,viewport,x['controls']['part']['value'])
  for ny in range(1,nyDiv):
   for nx in range(1,nxDiv):
    X=round(W*nx/nxDiv);Y=round(H*ny/nyDiv);sx=clip[0]+X+.5;sy=clip[1]+Y+.5
    if label['visible']and box['x']-3<=sx<=box['right']+3 and box['y']-3<=sy<=box['bottom']+3:continue
    points.append((X,Y,sx-r['x'],sy-r['y']))
  req=dict(asset=a,pose=srcpose(src),camera=c,width=r['width'],height=r['height'],points=[[p[2]+dx,p[3]+dy]for p in points for dx,dy in ((0,0),(-2,0),(2,0),(0,-2),(0,2))])
  anchor=oracle(['--anchor'],dict(req,owner=x['controls']['part']['value']))
  need(label['visible']is (anchor is not None),'actual current source selected label visible exactly when independent source foreground anchor exists')
  if label['visible']:
   need(anchor is not None and near(anchor,[float(label['dataset']['anchorX']),float(label['dataset']['anchorY'])],1e-7),'independent current actual source label anchor, not arbitrary fitted location')
   req['points'].append(anchor)
  rays=oracle(['--rays'],req);need(len(rays)==len(req['points']),'exact independent source geometry ray sample roster')
  matte=(232,223,206)if x['theme']=='light'else(48,47,45);support=[];paper=[];fg=bg=0
  for j,p in enumerate(points):
   group=rays[j*5:j*5+5];q=group[0]['hit'];diff=max(abs(v-w)for v,w in zip(im.getpixel(p[:2]),matte))
   if q and all(v['hit']and v['hit']['name']==q['name']for v in group):
    fg+=1
    if diff>=12:support.append((p[0],p[1],q['name']))
   elif all(v['hit']is None for v in group):
    bg+=1
    if diff<=4:paper.append((p[0],p[1]))
  need(distributed_image_support(fg,support),'actual distributed source-owned geometric foreground, not blank screenshot')
  if bg:need(len(paper)>=max(1,math.ceil(bg*.90)),'actual source reciprocal stable ray-miss expected matte')
  if label['visible']:need(rays[-1]['hit']and rays[-1]['hit']['owner']==x['controls']['part']['value'],'actual floating label reciprocal source foreground ownership')
  return dict(name=name,asset=a,view=src['view'],part=x['controls']['part']['value'],pose=posekey(src),theme=x['theme'],foreground=len(support),predictedForeground=fg,matte=len(paper),predictedMatte=bg,labelOwner=label['visible'])
def inventory(root):
 m=read(root/'artifact-inventory.json');files=m['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'};need(actual==set(files),'exact complete capture artifact file inventory')
 for n,r in files.items():
  b=(root/n).read_bytes();need(r=={'bytes':len(b),'sha256':SHA(b)},'exact retained capture artifact file digest')
 need(m['runner']==read(root/'runner.json'),'exact current artifact runner identity')
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 60$',s,re.M)and re.search(r'^# pass 60$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current exact modeled source regression 60 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-08-10-ultimus-physical-native.yml']+['scripts/equipment-models/08-10-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
 expected=dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=revision,qaPaths=sorted(qa))
 need(type(line)is dict and set(line)==set(expected)|{'qaTree'}and all(line[k]==v for k,v in expected.items())and re.fullmatch(r'[0-9a-f]{40}',line['qaTree']),'exact source main and seven additive QA files only')
 return True
def frozen_inputs(root,common,revision,run,case=None):
 line=read(root/'lineage.json');need(line==read(common/'lineage.json'),'exact independent capture/current complete source-lineage receipt');exact_lineage(line,revision)
 for fn in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):
  need((root/fn).read_bytes()==(common/fn).read_bytes(),'exact independently rebuilt current source/compiled fixture '+fn)
 manifest=read(root/'compiled-manifest.json')
 need(manifest['entry']==ENTRY and len({x['path']for x in manifest['files']})==len(manifest['files'])and set(manifest['roots']).issubset({x['path']for x in manifest['files']}),'exact current physical route compiled source manifest')
 for q in manifest['files']:
  p=root/'raw'/q['path'].lstrip('/');b=p.read_bytes();need(len(b)==q['bytes']and SHA(b)==q['sha256'] and b==(common/'raw'/q['path'].lstrip('/')).read_bytes(),'exact retained actual/fresh physical route compiled source bytes')
 need((root/'oracle.json').read_bytes()==(root/'oracle22.json').read_bytes(),'byte-identical pinned Node22/24 current source geometry oracles')
 tap(root/'source22.tap');tap(root/'source24.tap')
 if case:
  runner=read(root/'runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(run)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==revision and runner['GITHUB_REF']=='refs/heads/'+BRANCH and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64','exact actual current natural capture runner revision')
  n=read(root/'first-natural-event.json');need(n==dict(created=True,forced=False,deleted=False,before='0'*40,after=revision,ref='refs/heads/'+BRANCH)and n['created']is True and n['forced']is n['deleted']is False,'exact first natural current source branch event')
def expected_roster(case,E):
 if case=='desktop':
  a='light-whole-view native-f1-view native-f1 f1-press f1-release native-pedal-view native-pedal pedal-press pedal-release light-rear-view light-accessory-view wheel-whole-view native-wheel native-drag restore-named-camera show-original restore-exterior old-history history-front-view history-rear-view return-direct'.split()
  a+=['sweep-direct-'+str(i)for i in range(1,len(E['parts']['direct']))]+['sweep-history']+['sweep-history-'+str(i)for i in range(1,len(E['parts']['history']))]+['return-from-sweep','site-dark']+['dark-'+v+'-view'for v in ('whole','front','rear','accessory','pedal')]+['gl-f1-select','gl-loss','gl-blocked-preview','gl-restore']
  i='light-enhanced-whole light-f1-rest light-f1-press light-f1-release light-pedal-rest light-pedal-press light-pedal-release light-enhanced-rear light-enhanced-accessory light-original-direct light-original-history light-history-front light-history-rear'.split()+['dark-enhanced-'+v for v in ('whole','front','rear','accessory','pedal')]
 else:
  a=[];i=[]
  for theme in ('light','dark'):
   if theme=='dark':a+=['site-dark']
   for v in ('whole','front','rear','pedal'):
    if (theme,v)!=('light','whole'):a+=[theme+'-'+v+'-select']
    a+=[theme+'-'+v+'-view'];i+=[theme+'-enhanced-'+v]
  a+=['show-original','restore-exterior','old-history','return-direct'];i+=['dark-original-direct','dark-original-history']
 return a,i
def intent(a,E):
 n=a['name'];k=a['kind']
 if n.startswith('sweep-direct-')or (n.startswith('sweep-history-')and n[14:].isdigit()):
  mode=n.split('-')[1];ix=int(n.split('-')[-1]);need(k=='part'and a['target']==E['parts'][mode][ix]['id'],'exact full native source selector sweep identity')
 elif n.endswith('-select'):
  p={'gl-f1-select':'58','whole-select':'29','front-select':'58','rear-select':'72','pedal-select':'0'}
  key=n if n=='gl-f1-select'else '-'.join(n.split('-')[-2:]);need(k=='part'and a['target']==p[key],'exact source named part target')
 elif n in ('native-f1','native-pedal'):need(k=='ray'and a['target']=={'native-f1':'58','native-pedal':'0'}[n],'exact source physical native ray target')
 elif n.endswith('-view')or n=='restore-named-camera':
  v={'native-f1-view':'front','native-pedal-view':'pedal','restore-named-camera':'whole'}.get(n,n.split('-')[-2]);need(k=='view'and a['target']==v,'exact intended named physical source view')
 elif n in ('site-dark','initial-light-theme'):need(k=='theme'and a['target']==('dark'if n=='site-dark'else'light'),'exact requested theme')
 elif n in ('old-history','return-direct','sweep-history','return-from-sweep'):need(k=='asset'and a['target']==('history'if n in ('old-history','sweep-history')else'direct'),'exact intended native source asset reference')
 elif n in ('show-original','restore-exterior','f1-press','f1-release','pedal-press','pedal-release'):need(k=='preview'and a['control']==('exterior'if n in ('show-original','restore-exterior')else'key'),'exact intended source physical visual control')
 else:need(k=={'native-wheel':'wheel','native-drag':'drag','gl-loss':'glLose','gl-blocked-preview':'glBlocked','gl-restore':'glRestore'}[n],'exact intended native camera/graphics action')
def image_intent(i,v,case=None):
 n=i['name'];theme=n.split('-')[0];asset='history'if 'history'in n else'direct';pose=[asset=='direct'and 'original-direct'not in n,None];view=n.split('-')[-1]
 if 'f1-'in n:view='front';pose[1]='58'if n.endswith('-press')else None;need(v['part']=='58','actual physical F1 native photo owner')
 elif 'pedal-'in n:view='pedal';pose[1]='0'if n.endswith('-press')else None;need(v['part']=='0','actual physical pedal native photo owner')
 elif 'original-direct'in n:view='whole'if theme=='light'else'pedal'
 elif 'original-history'in n:view='whole'
 if case and case!='desktop'and 'enhanced'in n:need(v['part']=={'whole':'29','front':'58','rear':'72','pedal':'0'}[view],'exact narrow current visual source owner')
 need(v['theme']==theme and v['asset']==asset and v['view']==view and v['pose']==json.dumps(pose,separators=(',',':')),'exact intended physical source native screenshot mode, view and pose')
def case_check(root,E,sites,dist,case,revision,run,common):
 st=read(root/'status.json');need(st=={'case':case,'revision':revision,'error':None,'pageerrors':[]},'actual full completed native browser capture without errors')
 C=read(root/'capture.json');viewport=[1440,1000]if case=='desktop'else[int(case.split('_')[1]),844];need(C['schema']=='bts.ultimus.physical-native-capture.v1'and C['case']==case and C['revision']==revision and C['viewport']==viewport,'exact actual current source case identity')
 origin=C['origin'];need(re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and C['native']['url']==origin+ROOT,'actual current local native origin')
 total=inventory(root);frozen_inputs(root,common,revision,run,case)
 N=C['native'];raw=N['raw'];clock={};need(N['rawUnits']==units(raw)and N['writes']==[],'physical source viewer never writes detached scientific record')
 native_clock(N,N,raw,clock,True)
 for k in ('events','frames','hits','binds','interventions','blobs'):
  for v in N[k]:
   native_clock(v,N,raw,clock)
   if k=='blobs':
    blob_custody(v,N,origin)
    need(v['resolvedOrdinal']>v['ordinal'] and len(v['revocations'])==1,'actual exact original image creation, bytes and retirement')
    for r in v['revocations']:native_clock(r,N,raw,clock);need(r['ordinal']>v['ordinal'],'actual original source Blob revoke follows create')
 tokens={}
 for e in N['events']:
  need(type(e['token'])is int and e['token']>0 and e['stage']in('early','bubble','post-task') and e['trusted'] is True and e['targetCurrent'] is True,'actual typed trusted current source event owner')
  if e['stage']=='early':
   need(e['token']not in tokens,'unique actual early source native event token');tokens[e['token']]=[e]
  else:
   prior=tokens.get(e['token']);need(prior and e['ordinal']>prior[-1]['ordinal']and e['stage']not in {r['stage']for r in prior}and all(e[k]==prior[0][k]for k in ('type','id','view','tag','trusted','targetCurrent')),'actual native source event stage identity/chronology');prior.append(e)
 need(sorted(tokens)==list(range(1,len(tokens)+1)),'complete native source event token roster')
 frames={r['ordinal']:r for r in N['frames']};need(frames and len(frames)==len(N['frames'])and len(N['binds'])==1,'complete actual source native current renderer frame and grant')
 bind=N['binds'][0];need(bind['ownerMap']is True and bind['glazingSet']is True and bind['currentCanvas']is True and bind['canvas']==DOC,'actual native source renderer/owner map grant')
 last=None
 for r in N['frames']:
  native_frame_viewport(r)
  need(r['ordinal']>bind['ordinal'] and r['canvas']==DOC and r['currentCanvas']is True and r['scene']==bind['scene']and r['camera']==bind['camera']and r['context']==bind['context'] and not r['nativeLost']and not r['nativeLostAfter']and 'error' not in r and r['before']['bad']==r['after']['bad']==0 and r['after']['clears']>r['before']['clears']and r['after']['draws']>r['before']['draws'] and r['backing']==r['backingAfter'] and r['matte']==('e8dfce'if r['theme']=='light'else'302f2d'),'actual source successful current native frame draws/clear/context/theme')
  if last:need(last['afterOrdinal']<r['ordinal']and all(last['after'][k]<=r['before'][k]for k in ('clears','draws','bad','lossCalls','restoreCalls')),'actual current source native graphics event chronology')
  last=r
 S={x['name']:x for x in C['snapshots']};G={x['name']:x for x in C['geometry']};need(len(S)==len(C['snapshots'])and len(G)==len(C['geometry']),'unique actual source named native snapshots/geometry')
 nreq,paths,ctx=transport_check(C['transport'],N,E['source'],sites,dist,root,origin)
 for v in S.values():
  native_clock(v,N,raw,clock);need(v['frame']==C['transport']['frame']['id']and v['loader']==C['transport']['frame']['loaderId']and v['executionContext']==ctx and v['hidden']is False,'actual source current visible default document');snapshot_check(v,E,frames,viewport)
 hist={};meshes=0
 for g in G.values():native_clock(g,N,raw,clock);source_state(g['source'],E);camera_check(g['camera'],g['source'],frames,True);meshes+=source_shape(g,E,hist,raw)
 need(sum(g['rawGeometry']for g in G.values())==3 and G['light-enhanced-whole:geometry']['rawGeometry']is True,'exact raw typed native enhanced/original/history source geometry baseline')
 aa=C['actions'];images=C['images'];want,wi=expected_roster(case,E);names=[a['name']for a in aa]
 if names and names[0]=='initial-light-theme':want=['initial-light-theme']+want
 need(names==want and [i['name']for i in images]==wi,'exact complete actual focused source action and photograph sequence')
 usedS=set();usedG=set();usedH=set();usedSelect=set();usedControls=set();progress=[]
 for a in aa:
  x,z=S[a['before']],S[a['after']];need(a['before']==a['name']+':before'and a['after']==a['name']+':after','exact source action checkpoint names')
  if a['kind']=='asset':native_clock(a['result'],N,raw,clock)
  intent(a,E);action_check(a,x,z,G,N,E,usedH);usedS.update((a['before'],a['after']))
  if a['kind']in ('part','asset'):
   sid='ult-doc-part'if a['kind']=='part'else'ult-doc-asset-mode';rr=[e for e in N['events']if x['ordinal']<e['ordinal']<z['ordinal']]
   keys=a['keys']if a['kind']=='part'else[a['key']];values=a['result']if a['kind']=='part'else[a['target']]
   seen=select_events(rr,sid,keys,values);need(not seen&usedSelect,'unique source native SELECT event consumption');usedSelect|=seen
  if a['kind']in ('view','theme','preview'):
   q=[e for e in N['events']if x['ordinal']<e['ordinal']<z['ordinal']]
   event=single_click(q,view=a['target'])if a['kind']=='view'else single_click(q,'themeToggle'if a['kind']=='theme'else'ult-doc-'+a['control']+'-preview')
   need(event['ordinal']not in usedControls,'unique actual native named control click');usedControls.add(event['ordinal'])
  if 'geometry'in a:usedG.add(a['geometry'])
  progress.append((x['ordinal'],z['ordinal'],a['name']))
 # Prove every documentary selected label in the complete native desktop sweep, not just a sample or an option name.
 if case=='desktop':
  ss=[S[a['after']]for a in aa if a['name'] in ('return-direct','sweep-history')or a['name'].startswith('sweep-direct-')or a['name'].startswith('sweep-history-')]
  need(len(ss)==len(E['parts']['direct'])+len(E['parts']['history']),'complete exact native current selected source label roster')
  args=[dict(asset=v['source']['asset'],pose=srcpose(v['source']),camera=v['camera'],owner=v['controls']['part']['value'],width=v['camera']['rect']['width'],height=v['camera']['rect']['height'])for v in ss]
  results=oracle(['--anchors'],args);need(len(results)==len(ss),'exact independent source selected label anchor roster')
  for v,anchor in zip(ss,results):
   lab=v['layout']['label'];need(lab['visible']is(anchor is not None),'actual selected source label visibility joined independent geometry')
   if anchor is not None:need(near(anchor,[float(lab['dataset']['anchorX']),float(lab['dataset']['anchorY'])],1e-7),'actual selected source label anchor equals independent true owner point')
 need(usedSelect=={e['ordinal']for e in N['events']if e['stage']=='early'and e['id']in ('ult-doc-part','ult-doc-asset-mode')and e['type']in ('input','change','keydown','keyup')},'no orphan source selector event outside exact native action brackets')
 need(usedControls=={e['ordinal']for e in N['events']if e['stage']=='early'and e['type']=='click'and (e['view']or e['id'] in ('themeToggle','ult-doc-key-preview','ult-doc-exterior-preview','ult-doc-camera-reset','ult-doc-label-toggle'))},'no orphan current native source view/theme/preview/label click')
 need(usedH=={h['ordinal']for h in N['hits']}and len(usedH)==(2 if case=='desktop'else 0),'complete actual source native pointer hit consumption')
 checks=[]
 for i in images:
  x,z=S[i['before']],S[i['after']];need(i['before']==i['name']+':before'and i['after']==i['name']+':after'and i['geometry']==i['name']+':geometry','exact native source image checkpoint names')
  v=image_check(i,x,z,G[i['geometry']],E,root,viewport);image_intent(i,v,case);checks.append(v)
  usedS.update((i['before'],i['after']));usedG.add(i['geometry']);progress.append((x['ordinal'],z['ordinal'],i['name']))
 tail=S['terminal:before'];usedS.add('terminal:before');need(usedS==set(S)and usedG==set(G),'all current actual snapshot and geometry evidence consumed')
 progress.sort();need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<tail['ordinal']<N['ordinal'],'complete nonoverlapping native action/photograph sequence')
 need(all(a<=b for a,b in zip([clock[k]for k in sorted(clock)],[clock[k]for k in sorted(clock)][1:]))and max(clock)==N['ordinal'],'exact native current source clock monotonic, terminal last')
 need(tail['source']['asset']=='direct'and srcpose(tail['source'])==[True,None]and tail['theme']=='dark' and tail['graphics']['nativeLost']is False and N['stats']['bad']==0,'terminal current enhanced source and working graphics')
 need('/fonts/twentieth-century/Twentieth-Century-Bold.ttf' in paths,'actual primary source canvas font HTTP bytes verified against independent published build')
 need(set(hist)=={'direct','history'} and paths.count('/equipment/08-10/ultimus-v.glb')==1 and paths.count('/simulations/crystal-palace/working-models/08-10.glb.gz')==1 and N['blobs']==[],'actual exact unchanged original source asset roster and current enhanced layer')
 need(len(N['interventions'])==(2 if case=='desktop'else 0),'exact current source native GL intervention inventory')
 return dict(case=case,requests=nreq,paths=paths,snapshots=len(S),geometry=len(G),meshRows=meshes,actions=len(aa),images=checks,nativeRays=len(usedH),artifactMembers=total,sourceModes=sorted(hist))
def selftest():
 E=oracle([]);need(E['triangles']==23403 and len(E['geometry']['direct'])==240 and len(E['geometry']['history'])==84,'actual source oracle baseline')
 positive=negative=0
 def yes(f):
  nonlocal positive;f();positive+=1
 def no(f):
  nonlocal negative
  try:f()
  except (AssertionError,KeyError,TypeError,ValueError):negative+=1;return
  raise AssertionError('modeled forgery accepted')
 for a,e,p in [('direct',True,None),('direct',False,None),('direct',True,'58'),('direct',True,'0'),('history',False,None)]:yes(lambda:need(posekey(dict(asset=a,enhanced=e,pressed=p)) in E['poses'][a],'exact pose'))
 for a,e,p in [('history',True,None),('direct',1,None),('direct',False,'0'),('direct',True,'74'),('history',False,'58')]:no(lambda:srcpose(dict(asset=a,enhanced=e,pressed=p)))
 for case in CASES:
  a,i=expected_roster(case,E);yes(lambda:need(len(a)==len(set(a))and len(i)==len(set(i)),'unique intended native source action/photo list'))
 yes(lambda:intent(dict(name='native-f1',kind='ray',target='58'),E));no(lambda:intent(dict(name='native-f1',kind='ray',target='0'),E));no(lambda:intent(dict(name='f1-press',kind='preview',control='exterior'),E))
 # Source-derived modeled geometry rows with stable fake IDs. Not actual native geometry.
 import copy
 def inv4(m):
  q=[[m[c*4+i]for c in range(4)]+[int(i==j)for j in range(4)]for i in range(4)]
  for k in range(4):
   i=max(range(k,4),key=lambda i:abs(q[i][k]));q[k],q[i]=q[i],q[k];v=q[k][k];need(abs(v)>1e-14,'nondegenerate source mesh')
   q[k]=[n/v for n in q[k]]
   for i in range(4):
    if i!=k:
     v=q[i][k];q[i]=[x-v*y for x,y in zip(q[i],q[k])]
  return [q[r][c+4]for c in range(4)for r in range(4)]
 def geom(asset,e,pressed):
  q=dict(asset=asset,enhanced=e,pressed=pressed,active=asset+'-model');rows=[]
  for i,(v,z)in enumerate(zip(E['geometry'][asset],E['poses'][asset][posekey(q)])):
   r=copy.deepcopy(v);r.update(visible=z['visible'],ancestorVisible=z['ancestorVisible'],matrix=z['matrix'],inverse=inv4(z['matrix']),uuid=asset+'-'+str(i),parentUUID=asset+'-'+str(v['path'][:-1]));rows.append(r)
  return dict(source=q,meshes=rows,rawGeometry=False,ownerMapSize=sum(r['owner']is not None for r in rows))
 hist={};current=geom('direct',True,None)
 for a,e,p in [('direct',True,None),('direct',True,'58'),('direct',True,'0'),('direct',False,None),('history',False,None),('direct',True,None)]:yes(lambda:source_shape(geom(a,e,p),E,hist,None))
 for field,wrong in [('name','forged'),('owner','bogus'),('visible',not current['meshes'][0]['visible']),('ancestorVisible',not current['meshes'][0]['ancestorVisible']),('uuid','replacement'),('matrix',[0]*16)]:
  bad=copy.deepcopy(current);bad['meshes'][0][field]=wrong;no(lambda:source_shape(bad,E,copy.deepcopy(hist),None))
 bad=copy.deepcopy(current);bad['meshes'][0]['position']['sha256']='0'*64;no(lambda:source_shape(bad,E,copy.deepcopy(hist),None))
 # Source-shaped modeled native ray receipts on the exact pinned source,
 # independently recomputed point/camera/geometry. No physical browser claim.
 for target,view in [('58','front'),('0','pedal')]:
  loc=oracle(['--locate','direct',view,target,800,600,1]);point=[round(loc['x'])+25,round(loc['y'])+100]
  src=dict(asset='direct',view=view,enhanced=True,pressed=None,active='direct-model',target=[0,.055,.104]if view=='front'else[0,.012,.186])
  c=dict(loc['camera'],**src,scene='scene',camera='cam',context=1,currentCanvas=True,nativeLost=False,rect=dict(x=25,y=100,width=800,height=600,right=825,bottom=700),backing=[800,600],pixelRatio=1,renderOrdinal=1,scroll=[0,0],near=.003,far=8)
  ident=dict(documentToken='doc',raw=None,rawUnits=None,writes=0)
  x=dict(ordinal=3,source=src,theme='light',camera=c,controls={'part':{'value':'1'}},**ident);z=copy.deepcopy(x);z['ordinal']=12;z['controls']['part']['value']=target
  rr=oracle(['--ray'],ray_payload(x,point));need(rr['hit']['owner']==target,'exact modeled foreground source ray')
  events=[dict(stage='early',type=k,id=DOC,trusted=True,targetCurrent=True,pointOwnsCanvas=True,x=point[0],y=point[1],pointerType='mouse',primary=True,pointerId=1,buttons=b,button=0,ordinal=o,token=o,source=src,context=1,nativeLost=False,pointOwner=DOC,tag='CANVAS',phase=1,theme='light',**ident)for k,b,o in [('pointerdown',1,4),('pointerup',0,5)]]
  frame=dict(ordinal=1,afterOrdinal=2,source=src,scene='scene',camera='cam',context=1,backing=c['backing'],pixelRatio=1,cameraMatrix=c['matrix'],projection=c['projection'],rect=c['rect'],scroll=c['scroll'])
  geometry=geom('direct',True,None);geometry.update(source=src,ordinal=13)
  chosen=next(v for v in geometry['meshes']if v['name']==rr['hit']['name']and v['owner']==target)
  same_owner_other=next(v['uuid']for v in geometry['meshes']if v['owner']==target and v['name']!=rr['hit']['name'])
  hit=dict(ordinal=6,eventOrdinal=5,eventToken=5,camera=c,origin=rr['origin'],direction=rr['direction'],hit=dict(rr['hit'],uuid=chosen['uuid']),**ident)
  N=dict(events=events,hits=[hit],frames=[frame]);G={'g':geometry};a=dict(kind='ray',name='native-f1'if target=='58'else'native-pedal',point=point,target=target,independentRay=rr,geometry='g')
  yes(lambda:action_check(a,x,z,G,N,E,set()))
  for mutate in [lambda q:q['hits'][0].pop('camera'),lambda q:q['hits'][0]['camera'].update(scene='foreign-scene',camera='foreign-camera',context=99,active='foreign-model',nativeLost=True),lambda q:q['hits'][0]['hit'].update(uuid=same_owner_other),lambda q:[e.update(source=dict(src,active='foreign-model'),context=99,nativeLost=True,button=2,pointOwner='foreign-overlay')for e in q['events']],lambda q:q['hits'][0]['camera'].update(matrix=[0]*16),lambda q:q['hits'][0]['camera'].update(projection=[0]*16),lambda q:q['hits'][0].update(raw='foreign'),lambda q:q['events'][0].update(button=2),lambda q:q['events'][0].update(button=False),lambda q:q['events'][0].update(tag='DIV'),lambda q:q['events'][0].update(phase=2),lambda q:q['events'][0].update(theme='dark'),lambda q:q['events'][1].update(pointOwner='foreign'),lambda q:q['events'][0].update(pointerId=2),lambda q:q['events'][1].update(context=99),lambda q:q['events'][0].update(documentToken='foreign'),lambda q:q['frames'].append(dict(frame,ordinal=3,afterOrdinal=4)),lambda q:q['hits'][0]['camera'].update(renderOrdinal=0)]:
   bad=copy.deepcopy(N);mutate(bad);no(lambda:action_check(a,x,z,G,bad,E,set()))
  bad=copy.deepcopy(G);next(v for v in bad['g']['meshes']if v['uuid']==chosen['uuid'])['path']=[999];no(lambda:action_check(a,x,z,bad,N,E,set()))
 # Exact source-shaped modeled genuine pinned font fixtures. No Chromium
 # paint claimed. Replacing all glyphs with a filled box is not valid ink.
 font=HERE.parents[2]/'public/fonts/twentieth-century/Twentieth-Century-Bold.ttf'
 def wire(im):
  buf=io.BytesIO();im.save(buf,format='PNG');return 'data:image/png;base64,'+base64.b64encode(buf.getvalue()).decode()
 for label in ['F1','PEDAL']:
  m=next(v['map']for q in E['geometry']['direct']for v in q['material']if v['map']and v['map']['label']==label);W,H=m['width'],m['height'];measures=[]
  for n in range(math.floor(H*.70),4,-1):
   ft=ImageFont.truetype(str(font),n);width=ft.getlength(label);spec=f'bold {n}px Twentieth Century, Arial, sans-serif';measures.append(dict(text=label,font=spec,width=width))
   if width<=.92*W:break
  left,top,right,bottom=ft.getbbox(label,anchor='mm');cx,cy=W/2,H/2;rgb=tuple(bytes.fromhex(m['ink'][1:]));paper=(0,0,0,0)
  im=Image.new('RGBA',(W,H),paper);ImageDraw.Draw(im).text((cx,cy),label,font=ft,anchor='mm',fill=(*rgb,255))
  g=dict(ordinal=6,documentToken='doc',url='url')
  paint=dict(text=label,canvasWidth=W,canvasHeight=H,x=cx,y=cy,align='center',baseline='middle',fontReady=True,fontReadyAtPaint=True,clear=[0,0,W,H],background=None,faces=[dict(family='Twentieth Century',weight='700',style='normal',status='loaded')],measurements=measures,font=spec,width=width,ascent=max(0,-top),descent=max(0,bottom),actualLeft=-left,actualRight=right,ordinal=5,documentToken='doc',url='url',raw=None,rawUnits=None,writes=0,textureUUID='tx',materialUUID='mat',fillStyle=m['ink'],png=wire(im))
  yes(lambda:texture_verify(paint,m,None,g));yes(lambda:texture_verify(dict(paint,faces=paint['faces']+[dict(paint['faces'][0],status='unloaded')]),m,None,g))
  # Independent modeled true source phase/area raster, not a claim of native
  # Chromium pixels. Whole actual transparent field remains source ink.
  for dx,dy,scale in [(0,0,4),(.5,.5,4),(-.25,.75,1),(.25,.25,8),(.75,-.25,8)]:
   f=ImageFont.truetype(str(font),n*scale);am=Image.new('L',(W*scale,H*scale));ImageDraw.Draw(am).text(((cx+dx)*scale,(cy+dy)*scale),label,font=f,anchor='mm',fill=255);am=am.resize((W,H),Image.Resampling.BOX);sample=Image.new('RGBA',(W,H),paper);sample.putdata([(*rgb,v)if v else paper for v in am.getdata()])
   yes(lambda:registered_source_glyphs(sample,paint,m,n))
  foreign=im.copy()
  for yy in range(2,H-2):
   for xx in range(2,W-2):
    if foreign.getpixel((xx,yy))==paper:foreign.putpixel((xx,yy),(255,0,255,255))
  no(lambda:texture_verify(dict(paint,png=wire(foreign)),m,None,g))
  for pixel in [(255,0,255,1),(255,0,255,0),(17,17,17,255)]:
   fake=im.copy();fake.putpixel((2,2),pixel)
   no(lambda:registered_source_glyphs(fake,paint,m,n))
  for dx,dy in [(4,0),(0,4)]:
   fake=Image.new('RGBA',(W,H),paper);ImageDraw.Draw(fake).text((cx+dx,cy+dy),label,font=ft,anchor='mm',fill=(*rgb,255))
   no(lambda:registered_source_glyphs(fake,paint,m,n))

  for wrong in PHYSICAL_LABEL_RIVALS[label]:
   fake=Image.new('RGBA',(W,H),paper);ImageDraw.Draw(fake).text((cx,cy),wrong,font=ft,anchor='mm',fill=(*rgb,255))
   no(lambda:texture_verify(dict(paint,png=wire(fake)),m,None,g))

  for k,v in [('text','F2'),('canvasWidth',W+1),('fontReady',False),('font','12px Arial'),('width',100),('ordinal',7),('documentToken','foreign'),('fillStyle','#000000'),('x',2),('actualLeft',0),('textureUUID',''),('fontReadyAtPaint',False),('clear',[1,0,W,H]),('background',{'color':'#000000'}),('faces',[]),('measurements',[]),('faces',paint['faces']*3)]:no(lambda k=k,v=v:texture_verify(dict(paint,**{k:v}),m,None,g))
  fake=Image.new('RGBA',(W,H),paper);ImageDraw.Draw(fake).rectangle((math.ceil(cx+left+1),math.ceil(cy+top+1),math.floor(cx+right-1),math.floor(cy+bottom-1)),fill=(*rgb,255))
  no(lambda:texture_verify(dict(paint,png=wire(fake)),m,None,g))
  for wrong in [label[0],label[-1],label[::-1]]:
   fake=Image.new('RGBA',(W,H),paper);ImageDraw.Draw(fake).text((cx,cy),wrong,font=ft,anchor='mm',fill=(*rgb,255));no(lambda:texture_verify(dict(paint,png=wire(fake)),m,None,g))
 # Exact native-shaped selection pairs; reject extra, wrong order, wrong owner and forged trusted flag.
 sel=dict(current=True,id='ult-doc-part',tag='SELECT',disabled=False,value='58',options=[dict(value='58',disabled=False,selected=True)])
 rows=[dict(ordinal=i+1,stage='early',id='ult-doc-part',type=t,trusted=True,targetCurrent=True,tag='SELECT',key='ArrowDown',selected=sel)for i,t in enumerate(('keydown','input','change','keyup'))]
 yes(lambda:select_events(rows,'ult-doc-part',['ArrowDown'],['58']))
 for bad in [rows+[dict(rows[1],ordinal=6)], [rows[0],rows[2],rows[1],rows[3]], [rows[0],dict(rows[1],trusted=False),rows[2],rows[3]], [rows[0],dict(rows[1],selected=dict(sel,value='0')),rows[2],rows[3]]]:no(lambda bad=bad:select_events(bad,'ult-doc-part',['ArrowDown'],['58']))
 # Parentless source oracle reconstruction: visiblePartPoint refreshes
 # matrixWorld. Real source exact native-shaped matrices must survive the
 # refresh, and the independently recast anchor must hit its exact owner.
 ar=[]
 for asset,view,part,pose,w,h in (('direct','whole','29',[True,None],255,340),('direct','front','58',[True,None],1360,676.796875),('direct','pedal','0',[True,None],255,340),('history','whole','25',[False,None],255,340)):
  # oracle camera CLI accepts full finite current CSS extent.
  c=oracle(['--camera',asset,view,w,h]);ar.append(dict(asset=asset,pose=pose,camera=c,width=w,height=h,owner=part))
 anchors=oracle(['--anchors'],ar)
 for a,anchor in zip(ar,anchors):
  yes(lambda a=a,anchor=anchor:need(anchor is not None and len(anchor)==2 and all(num(v)for v in anchor) and anchor==oracle(['--anchor'],a) and oracle(['--ray'],dict(a,x=anchor[0],y=anchor[1]))['hit']['owner']==a['owner'],'same single and batch exact source reciprocal camera anchor'))
 yes(lambda:need(oracle(['--anchor'],dict(ar[0],owner='foreign')) is None,'foreign source owner yields no anchor'))
 src=dict(asset='direct',view='whole',enhanced=True,pressed=None);hist=dict(src,asset='history',enhanced=False);r=dict(width=255,height=340)
 for n,st,part in (('light-enhanced-whole',src,'29'),('dark-enhanced-whole',src,'29'),('dark-original-history',hist,'25')):
  yes(lambda n=n,st=st,part=part:need(image_lattice(n,st,r,[320,844],part)==(24,18),'exact compact current source lattice'))
 for n,st,rr,vp,part in (('light-enhanced-front',src,r,[320,844],'29'),('light-enhanced-whole',dict(src,view='front'),r,[320,844],'29'),('light-enhanced-whole',src,dict(r,width=325),[390,844],'29'),('dark-original-history',hist,dict(r,height=339),[320,844],'25'),('dark-original-history',src,r,[320,844],'25'),('dark-original-history',hist,r,[320,844],'29'),('light-enhanced-whole',dict(src,pressed='58'),r,[320,844],'29'),('light-original-history',hist,r,[320,844],'25')):
  no(lambda n=n,st=st,rr=rr,vp=vp,part=part:need(image_lattice(n,st,rr,vp,part)==(24,18),'no density outside exact source view scope'))
 # Independent source-lattice native-shaped distribution (not new actual).
 yes(lambda:need(distributed_image_support(3,[(1,1,'a'),(2,1,'a'),(1,2,'b')]),'nonempty distributed source support'))
 for fg,v in ((3,[]),(1,[(1,1,'a')]),(3,[(1,1,'a'),(2,1,'b'),(3,1,'c')]),(3,[(1,1,'a'),(1,2,'b'),(1,3,'c')]),(2,[(1,1,'a'),(2,1,'b'),(1,2,'c')])):
  no(lambda fg=fg,v=v:need(distributed_image_support(fg,v),'blank, sparse or collinear support is not distributed'))
 print(json.dumps(dict(positive=positive,negative=negative)))
def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run');p.add_argument('--independent',type=pathlib.Path);a=p.parse_args()
 if a.selftest:selftest();return
 common=a.independent;frozen_inputs(common,common,a.revision,a.run)
 E=read(common/'oracle.json');need(E==oracle([])and E['triangles']==23403,'fresh current exact source physical geometry independently recomputed')
 sites=read(common/'sites.json');need(len(sites)==2 and {x['phase']for x in sites}=={'render','ray'},'current actual compiled source AST site roster')
 jobs=read(a.jobs);j=jobs['jobs'];names={x['name']:x for x in j};expected={'capture ('+q+')'for q in CASES}|{'strict-union'}
 need(jobs['total_count']==len(j)==len(names)==5 and set(names)==expected and all(x['head_sha']==a.revision and x['run_id']==int(a.run)and x['head_branch']==BRANCH and x['run_attempt']==1 for x in j),'exact current first natural native job roster')
 need(all(names['capture ('+q+')']['status']=='completed'and names['capture ('+q+')']['conclusion']=='success'for q in CASES),'all four actual current native capture jobs successful')
 rows=[case_check(a.input/('ultimus-physical-'+case),E,sites,common/'published',case,a.revision,a.run,common)for case in CASES]
 print(json.dumps(dict(schema='bts.ultimus.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,rows=rows,scope='Standalone documentary geometry, visual-only key and pedal preview and native browser proof. Not hardware, material process, physical Quest, formal engineering or public release.'),ensure_ascii=True,separators=(',',':')))
if __name__=='__main__':main()
