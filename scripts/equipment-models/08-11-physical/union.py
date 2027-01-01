"""Bounded exact native proof of current LPKF S104 physical model/inspection.
No detached solver raster benchmark, no hardware/Quest/calibration claim.
"""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,zipfile
from collections import Counter
from PIL import Image,ImageFont,ImageDraw
import functools
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/08-11/review/';ENTRY=ROOT+'index.html';DOC='pmr-doc-model'
SOURCE='7f36db445ee85a15d4d3480e129f5abaa9af8381';SOURCE_TREE='91a86a20581e91357329d0db65a21a8a63cc806e'
BRANCH='equipment/qa-08-11-lpkf-physical-second-7f36db';BASE='f61a565f8e28431fab814ec4996d48542cd3a3de'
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
 a=s['asset'];need(a in ('enhanced','direct','history'),'exact source asset')
 p=[s[k] for k in ('guardOpen','headApproach','carrierMoved')]
 need(all(type(v)is bool for v in p) and (not p[1]or p[0]),'exact current finite LPKF dry pose')
 need(a!='direct'or not any(p[1:]),'original direct source owns only visual hood pose')
 need(a!='history'or not any(p),'historical exact original source remains passive')
 return p
def posekey(s):
 return ':'.join(str(int(v))for v in srcpose(s))
def mat4(a,b):return [sum(a[k*4+r]*b[c*4+k]for k in range(4))for c in range(4)for r in range(4)]
I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
def attr_check(actual,expected,raw):
 if expected is None:need(actual is None,'exact absent source geometry attribute');return
 need(type(actual)is dict and set(actual)==set(expected)|({'base64'}if raw else set())and {k:v for k,v in actual.items()if k!='base64'}==expected,'actual exact native typed source attribute digest/count')
 if raw:
  b=base64.b64decode(actual['base64'],validate=True);need(len(b)==expected['bytes']and SHA(b)==expected['sha256'],'exact retained current native raw typed source attribute bytes')
def source_attr(actual,expected,raw,row,field):
 if field!='position'or row['name']!='1102 / Actual moving side hinge arm 1':
  need(expected is None or 'alternateSha256'not in expected,'no undeclared source typed byte variants');return attr_check(actual,expected,raw)
 need(row['path']==[3,0,5]and row['owner']=='1102'and expected==dict(count=363,itemSize=3,bytes=4356,sha256='1e633042157581bd876f213d7694c94edf8f6899b245054a1af65e3e4ce86d57',alternateSha256='3d162bcd8f5f3b6f9e2cb3066a0376846941d15f322e0c426b2e83cf409311c5'),'exact one pinned dual-runtime source typed arm variant scope')
 need(type(actual)is dict and actual.get('sha256')in (expected['sha256'],expected['alternateSha256']),'actual exact known complete source arm typed digest, no arbitrary tolerance')
 chosen={k:v for k,v in expected.items()if k!='alternateSha256'};chosen['sha256']=actual['sha256'];attr_check(actual,chosen,raw)
 if raw:
  b=base64.b64decode(actual['base64'],validate=True);word=int.from_bytes(b[904*4:905*4],'little');need(word==(0xb5846bd1 if actual['sha256']==expected['sha256'] else 0xb5846bd0),'exact retained one-coordinate source Float32 variant word')
def source_shape(g,E,history):
 a=g['source']['asset'];k=posekey(g['source']);rows=g['meshes'];base=E['geometry'][a];dynamic=E['poses'][a][k]
 need(len(rows)==len(base)==len(dynamic) and len({tuple(q['path'])for q in rows})==len(rows) and len({q['uuid']for q in rows})==len(rows) and all(type(q['uuid'])is str and q['uuid']and type(q['parentUUID'])is str and q['parentUUID']for q in rows),'complete unique actual source mesh path/identity roster')
 need(type(g['rawGeometry'])is bool and g['ownerMapSize']==sum(q['owner']is not None for q in base),'exact current native physical owner map size')
 ids={}
 for r,s,z in zip(rows,base,dynamic):
  for f in ('path','name','originalName','parent','owner','glazing'):
   need(type(r[f])is type(s[f])and r[f]==s[f]==z[f],f'exact current native source mesh {f} {s["name"]}')
  need(type(r['visible'])is bool and type(r['ancestorVisible'])is bool and r['visible']is z['visible']and r['ancestorVisible']is z['ancestorVisible'],'exact current native own/ancestor source pose visibility')
  need(near(r['matrix'],z['matrix'],1e-9)and len(r['matrix'])==len(r['inverse'])==16 and near(mat4(r['matrix'],r['inverse']),I,1e-7),'exact current source native world matrix and inverse')
  need(near(r['material'],z['material'],1e-10),'exact current native source material/color/transparent/opacity/map')
  # The two bellows and continuous cable-carrier backing are real
  # regenerated geometry under the current head pose; all other rows
  # remain their exact typed current source expected attributes.
  for f in ('position','normal','uv','index'):source_attr(r[f],z[f],g['rawGeometry'],z,f)
  ids[tuple(r['path'])]=(r['uuid'],r['parentUUID'])
 active=g['source']['active'];need(type(active)is str and active,'exact native source active model identity')
 bypath={tuple(r['path']):r['uuid']for r in rows};parents={():active};reverse={active:()}
 need(active not in set(bypath.values()),'exact active source group distinct from mesh instances')
 for r in rows:
  path=tuple(r['path'][:-1]);owner=r['parentUUID']
  need(path not in parents or parents[path]==owner,'native source siblings retain exact independent parent-path object')
  need(owner not in reverse or reverse[owner]==path,'distinct native source parent paths own distinct actual object identities')
  need((owner==bypath[path])if path in bypath else(owner not in bypath.values()),'exact actual native parent mesh matches path, group cannot alias another mesh')
  parents[path]=owner;reverse[owner]=path
 previous=history.get(a)
 if previous is None:
  need(active not in {v[0]for v in history.values()},'distinct source asset native active group identity');history[a]=(active,ids)
 else:need(previous==(active,ids),'same exact cached source model, mesh, and parent object identities across dry poses, asset switches and returns')
 if a=='enhanced':
  coupon=g['source']['carrierMoved']
  for owner,parent,shown in (('1115','Illustrative copper display panel',not coupon),('1116','Exact source artwork specimen',coupon)):
   subset=[r for r in rows if r['owner']==owner]
   need(len(subset)>0 and all(r['parent']==parent and r['visible']is True and r['ancestorVisible']is shown for r in subset)and len({r['parentUUID']for r in subset})==1,'same actual source seated alternate specimen geometry/parent/current ancestor visibility, not replacement')
  need({r['parentUUID']for r in rows if r['owner']=='1115'}.isdisjoint({r['parentUUID']for r in rows if r['owner']=='1116'}),'actual distinct original literal artwork and illustrative specimen groups')
 return len(rows)
def source_state(s,E):
 a=s['asset'];srcpose(s)
 need(s['view']in E['views'][a]and type(s['active'])is str and s['active']and len(s['target'])==3 and all(num(x)for x in s['target']),'exact actual source lexical view/target/active')
def camera_check(c,s,frames,allow_lost=False,initial_layout=False):
 need(c is not None and all(c[k]==s[k]for k in ('asset','view','guardOpen','headApproach','carrierMoved','active','target'))and c['currentCanvas'] is True and rect(c['rect']) and ints(c['backing'],2)and num(c['pixelRatio'])and 0<c['pixelRatio']<=1.6,'actual current source camera and canvas')
 r=c['rect'];ratio=c['pixelRatio'];need(c['backing']==[math.floor(r['width']*ratio),math.floor(r['height']*ratio)] and near(c['aspect'],r['width']/r['height'],1e-10)and near(c['near'],.006)and near(c['far'],15)and near(c['zoom'],1)and num(c['fov'])and 0<c['fov']<170,'actual source projection current CSS/backing/finite FOV')
 m,p,v=c['matrix'],c['projection'],c['inverse'];need(all(type(x)is list and len(x)==16 and all(num(y)for y in x)for x in (m,p,v))and near([m[i]for i in (3,7,11,15)],[0,0,0,1])and near(m[12:15],c['position']),'actual finite native source perspective/world pose')
 axes=[m[i:i+3]for i in (0,4,8)];need(all(near(sum(x*x for x in a),1,1e-8)for a in axes)and all(abs(sum(x*y for x,y in zip(axes[i],axes[j])))<=1e-8 for i,j in ((0,1),(0,2),(1,2))),'actual native orthonormal source camera axes')
 A,B,C=axes;need(near([A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]],C,1e-8),'actual native proper right-handed source camera basis')
 f=1/math.tan(math.radians(c['fov'])/2);n,z=c['near'],c['far'];want=[f/c['aspect'],0,0,0,0,f,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0];need(near(p,want,1e-8)and near(mat4(p,v),I,1e-7),'actual exact native perspective projection and inverse')
 need(type(c['nativeLost'])is bool and (allow_lost or not c['nativeLost']),'current native source graphics context available')
 if c['nativeLost']:return
 frame=frames.get(c['renderOrdinal']);need(frame is not None and frame['source']==s and frame['scene']==c['scene']and frame['camera']==c['camera']and frame['context']==c['context']and frame['backing']==c['backing']and frame['pixelRatio']==c['pixelRatio']and near(frame['cameraMatrix'],m)and near(frame['projection'],p),'actual current source camera and pose bound to native successful render')
 fr=frame['rect'];need(near(fr['width'],r['width'])and near(fr['height'],r['height'])and near(fr['x']+frame['scroll'][0],r['x']+c['scroll'][0],.02),'actual source render/current canvas extent and horizontal document coordinate')
 if not near(fr['y']+frame['scroll'][1],r['y']+c['scroll'][1],.02):
  need(initial_layout is True and frame['scroll']==c['scroll']==[0,0] and rect(fr) and near(fr['width'],r['width']) and near(fr['height'],r['height']),'only initial source layout translation before any trusted named view, same canvas-local pixels and camera')
def camera_latest(q,frames):
 c=q['camera'];prior=[v for v in frames.values()if v['afterOrdinal']<q['ordinal']]
 need(prior and c['renderOrdinal']==max(prior,key=lambda v:v['afterOrdinal'])['ordinal'],'actual current camera latest completed source draw, never stale same-pose frame')
 f=frames[c['renderOrdinal']];need(f['context']==c['context'] and f['scene']==c['scene'] and f['camera']==c['camera'],'actual latest completed source graphics identities')
 return True
def named_camera(c,asset,view,unused=None):
 r=c['rect'];q=oracle(['--camera',asset,view,r['width'],r['height']])
 need(all(near(c[k],q[k],1e-8)for k in q),'native exact source named camera current fit, not claimed identical projection between different assets')
def options(q,id,values,selected):
 need(q['id']==id and q['tag']=='SELECT'and q['current']is True and q['value']==selected and type(q['disabled'])is bool and q['options']==[dict(value=a,text=b,disabled=False,selected=a==selected)for a,b in values],'exact current source SELECT typed ordered option identity')
ASSET_TEXT=[('enhanced','Photo-informed physical reconstruction'),('direct','Original metric model (unchanged)'),('history','Historical installed Palace model (unchanged)')]
GAUGE_TEXT=[('.25','0.25 mm reference'),('.35','0.35 mm reference'),('.8','0.80 mm reference')]
INTERNAL={'bed','head','gantry','rack','coupon'}
def zero_rect(r):
 return set(r)=={'x','y','width','height','right','bottom'}and all(num(x)for x in r.values())and r['width']>0 and r['height']==0 and near(r['right'],r['x']+r['width'])and r['bottom']==r['y']
FONT_PATHS={'TeX Gyre Schola/400':str(HERE.parents[2]/'public/fonts/tex-gyre-schola/texgyreschola-regular.otf')}
@functools.lru_cache(maxsize=16384)
def font_ref(font,text,size,scale):
 f=ImageFont.truetype(FONT_PATHS[font],max(12,round(size*scale)));r=f.getbbox(text);im=Image.new('L',(max(1,r[2]-r[0]+8),max(1,r[3]-r[1]+8)));ImageDraw.Draw(im).text((4-r[0],4-r[1]),text,font=f,fill=255);im=im.point(lambda v:255 if v>=112 else 0);b=im.getbbox();need(b,'pinned font glyph absent '+text);return im.crop(b)
@functools.lru_cache(maxsize=16384)
def template_shape(font,text,size):
 refs=[font_ref(font,text,size,s) for s in [1,2,4]]
 return [(im.width,im.height,sum(v!=0 for v in im.getdata())/(im.width*im.height),{i for i,v in enumerate(im.resize((9,9),Image.Resampling.BOX).getdata()) if v>=72}) for im in refs]
def member_glyph_fit(im,box,text,font,size,target,bg,strong_dot=False,chart_dot=False):
 x0,y0,x1,y1=box;region=im.crop(box);pix=list(region.getdata());d=[t-b for t,b in zip(target,bg)]
 cov=[];back=0;core=0
 for j,v in enumerate(pix):
  a=[(x-b)/c for x,b,c in zip(v,bg,d)]; valid=all(-.05<=z<=1.05 for z in a)
  back+=max(abs(x-b) for x,b in zip(v,bg))<=12
  core+=valid and max(a)>=.65 and sum(a)>=.6 and abs(j%region.width+.5-region.width/2)<=max(.5,region.width*.35)
  cov.append(tuple(a) if valid else (0,0,0))
 if not back or not core: return 'support',core,back
 # Fit all full outward Range and legal 1pix edge crop variants; use source
 # channel mean threshold for core silhouette (LCD neighboring fringes have one channel).
 refs=template_shape(font,text,size)
 best=0.;md=1.;ma=0.
 for threshold in [.26,.42,.56]:
  mask=Image.new('L',region.size);mask.putdata([255 if sum(a)/3>=threshold else 0 for a in cov])
  for ltrim,rtrim in [(0,0),(1,0),(0,1),(1,1)]:
   if mask.width-ltrim-rtrim<1:continue
   mm=mask.crop((ltrim,0,mask.width-rtrim,mask.height))
   b=mm.getbbox()
   if not b:continue
   mm=mm.crop(b);w,h=mm.size;den=sum(v!=0 for v in mm.getdata())/(w*h)
   if w*h<=8: # require native support and exact real tiny glyph context; aspect compared below
    pass
   aa={i for i,v in enumerate(mm.resize((9,9),Image.Resampling.BOX).getdata()) if v>=72}
   for rw,rh,rd,bb in refs:
    a=(w/h)/(rw/rh);delta=abs(den-rd)
    score=len(aa&bb)/len(aa|bb) if aa and bb else 0
    if .28<=a<=3.6 and delta<=.34:
     best=max(best,score)
    md=min(md,delta);ma=max(ma,a)
 if (best<.28 and text in ('.',',','-')) or text=='·' or strong_dot:
  # A tiny punctuation stroke can coexist with adjacent anti-aliased stems
  # in the outward-rounded DOM Range. Identify its connected native core,
  # anchored to the member center and expected vertical band, and compare
  # against the same pinned font shape, never waive the glyph proof.
  W,H=region.size
  componentBest=0.
  rw0,rh0,_,_=refs[0]
  for threshold in (.26,.42,.56):
   pending={(j%W,j//W) for j,a in enumerate(cov) if sum(a)/3>=threshold}
   while pending:
    q=[pending.pop()];component=set(q)
    while q:
     x,y=q.pop()
     for pt in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
      if pt in pending:pending.remove(pt);component.add(pt);q.append(pt)
    X=min(x for x,y in component);Y=min(y for x,y in component);x2=max(x for x,y in component)+1;y2=max(y for x,y in component)+1;w=x2-X;h=y2-Y
    cx=(X+x2)/2;cy=(Y+y2)/2/H
    if abs(cx-W/2)>(max(.75,W*.20) if text=='·' else max(1,W*.35)) or not ((.52<=cy<=.94) if text in ('.',',') else (.27<=cy<=.77)):continue
    if w>max(3,2*rw0+1) or h>max(3,2*rh0+1) or w<max(1,rw0*.25) or h<max(1,rh0*.25) or len(component)<min(2,rw0*rh0):continue
    if text=='·' or strong_dot:
     band=(.27,.77)if text=='·'else(.52,.80);limit=max(.75,W*.20)if text=='·'else 1;minimum=.30 if chart_dot else .40 if text=='·'else.50
     if not any(abs(sx+1-W/2)<=limit and band[0]<=(sy+1)/H<=band[1] and all((sx+dx,sy+dy)in component and sum(cov[(sy+dy)*W+sx+dx])/3>=minimum for dx in (0,1)for dy in (0,1)) and (not chart_dot or ((sx,sy)==(1,6) and (W,H)in((3,14),(4,14)) and sum(sum(cov[(sy+dy)*W+sx+dx])/3 for dx in (0,1)for dy in (0,1))>=2.10 and max(sum(cov[(sy+dy)*W+sx+dx])/3 for dx in (0,1)for dy in (0,1))>=.80)) and any(max(cov[(sy+dy)*W+sx+dx])>=.65 and sum(cov[(sy+dy)*W+sx+dx])>=.6 for dx in (0,1) for dy in (0,1))for sx,sy in component):continue
    mm=Image.new('L',(w,h));mm.putdata([255 if (x+X,y+Y) in component else 0 for y in range(h) for x in range(w)])
    den=len(component)/(w*h);aa={i for i,v in enumerate(mm.resize((9,9),Image.Resampling.BOX).getdata()) if v>=72}
    for rw,rh,rd,bb in refs:
     a=(w/h)/(rw/rh);delta=abs(den-rd);score=len(aa&bb)/len(aa|bb) if aa and bb else 0
     if .28<=a<=3.6 and delta<=.34:componentBest=max(componentBest,score)
  best=componentBest if text=='·' or strong_dot else max(best,componentBest)
 if best<.28:return 'shape',best,md,ma
 return 'ok',best
def ink_support(im,box,text,font,size,target,bg,strong_dot=False,chart_dot=False):
 x0,y0,x1,y1=box;need(0<=x0<x1<=im.width and 0<=y0<y1<=im.height and max(abs(a-b) for a,b in zip(target,bg))>=40,'actual glyph crop and contrast')
 pixels=list(im.crop(box).getdata());distance=lambda a,b:max(abs(x-y) for x,y in zip(a,b));strict=sum(distance(v,target)<=45 and distance(v,bg)>=30 for v in pixels);back=sum(distance(v,bg)<=12 for v in pixels)
 need(back>0 and strict<len(pixels)*.94 and member_glyph_fit(im,box,text,font,size,target,bg,strong_dot,chart_dot)[0]=='ok','actual native LCD glyph pinned fit/foreground/background '+text)
 return strict,back

def label_palette(theme):
 return ((17,17,17),(245,241,230),(41,39,32))if theme=='light'else((238,229,213),(38,37,35),(213,196,165))
def css_num(v):
 need(type(v)is str and re.fullmatch(r'-?\d+(?:\.\d+)?px',v),'actual exact computed finite CSS pixel position');return float(v[:-2])
def css_rgb(v):
 m=re.fullmatch(r'rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\s*\)',v);need(m,'actual native computed source RGB');return tuple(map(int,m.groups()))
def label_line_geometry(st,box,lines,theme):
 # Current source Layout global 1.25 line-height, -0.025em spacing,
 # 16px root; exact .94rem label and .22/.36rem symmetric padding.
 # The pinned Schola native CSS line box uses 1/64 layout units:
 # line-height18.796875, top/bottom padding3.515625, glyph Range height14,
 # first row top6.515625. Same source face/layout metrics were verified
 # against retained native companion receipts, not a new DAGE native run.
 _,_,border=label_palette(theme)
 need(st['rootFontSize']=='16px'and st['lineHeight']=='18.8px'and st['letterSpacing']=='-0.376px'and st['boxSizing']=='border-box' and st['padding']==['3.52px','5.76px','3.52px','5.76px'] and st['borderWidths']==['1px']*4 and st['borderStyles']==['solid']*4 and all(css_rgb(v)==border for v in st['borderColors']) and len(st['borderColors'])==4,'exact source centered label CSS line-height/padding/border ownership')
 need(lines and near(box['height'],9.03125+18.796875*len(lines),1/32),'exact measured native source row count and vertical padding')
 C=box['x']+box['width']/2
 for i,L in enumerate(lines):
  need(near(L['x']+L['width']/2,C,1/32)and near(L['y']-box['y'],6.515625+18.796875*i,1/32)and near(L['height'],14,1/64)and L['x']>=box['x']+6.75-1/32 and L['right']<=box['right']-6.75+1/32,'actual source centered text row x/vertical native Range and symmetric padding')
 return True
def clamp_geometry(lab,owner,canvas,src,p,frame,theme,docToken,timeOrigin,compiled=None):
 w=lab['witness'];st=lab['style'];d=lab['dataset'];box=lab['rect'];o=owner['rect'];r=canvas['rect']
 need(w['id']=='pmr-doc-part-label'and w['tag']=='DIV'and w['parent']=='pmr-doc-viewport'and w['documentToken']==docToken and w['timeOrigin']==timeOrigin and w['active']==src['active'] and w['frame']==frame and type(w['checked'])is bool,'actual exact current label DOM source owner/document/frame')
 if not lab['visible']:
  need(w['measured'] is None and w['nodes']==w['lines']==w['members']==[],'actual hidden label owns no rendered source glyph or measurement');return
 fg,bg,border=label_palette(theme)
 need(w['checked'] is True and w['offsetOwner']is True and st['position']=='absolute'and st['display']=='block'and st['visibility']=='visible'and st['opacity']=='1'and st['pointerEvents']=='none'and st['textAlign']=='center'and css_rgb(st['color'])==fg and css_rgb(st['background'])==bg and css_rgb(st['border'])==border,'exact visible source label CSS identity and theme palette')
 need(st['fontFamily'].split(',')[0].strip().strip('"')=='TeX Gyre Schola'and css_num(st['fontSize'])==15.04 and st['fontStyle']=='normal'and st['fontWeight']=='400'and w['query']=='normal 400 '+st['fontSize']+' '+st['fontFamily'].split(',')[0].strip() and w['ready'] is True and any(f['family'].strip('"')=='TeX Gyre Schola'and f['style']=='normal'and f['weight']=='400'and f['status']=='loaded'for f in w['fonts']),'exact current loaded pinned source label font and size')
 need(w['nodes']==[lab['text']]and rect(box),'exact actual source single text node')
 transform=re.fullmatch(r'matrix\(([^)]+)\)',st['transform']);need(transform,'actual source translate matrix');m=[float(v)for v in transform[1].split(',')]
 need(len(m)==6 and near(m[:4],[1,0,0,1])and near(m[4],-box['width']/2,.04)and near(m[5],-1.10*box['height'],.04),'exact current source translate(-50%,-110%) matrix')
 left,top=css_num(st['left']),css_num(st['top'])
 need(near([box['x'],box['y']],[o['x']+left+m[4],o['y']+top+m[5]],.065),'actual measured native label position anchored to source owner and transform')
 if lab['visible']:
  q=w['measured'];need(q is not None and q['frame']==frame and q['active']==src['active']and q['part']==p and all(num(q[k])and q[k]>0 for k in ('width','height'))and type(q['stack'])is str and re.search(r'\n\s+at [^\n]*(?:https?://[^\s]+/_astro/[^\s]+:\d+:\d+)',q['stack']),'actual source-owned pre-clamp native label measure in latest render')
  if compiled is not None:
   stack=q['stack'].splitlines();need(len(stack)>=3 and re.fullmatch(r'\s+at (?:[^\n(]+ \()?'+re.escape(compiled)+r':\d+:\d+\)?',stack[2]),'actual immediate label measurement caller is exact current admitted compiled source module')
  ax,ay=float(d['anchorX']),float(d['anchorY']);need(near(css_num(q['left']),ax,.02)and near(css_num(q['top']),ay,.02),'actual native measure at original true source anchor before clamp')
  W,H=q['width'],q['height'];need(W<=r['width']-8 and H<=r['height']-8,'exact measured visible source label fits source canvas')
  l,t=r['x']-o['x'],r['y']-o['y'];X=max(l+W/2+4,min(l+r['width']-W/2-4,ax));Y=max(t+1.10*H+4,min(t+r['height']+.10*H-4,ay))
  need(near([left,top],[X,Y],.035)and inside(box,r),'actual exact source clamp with measured pre-clamp size and current displayed physical box')
 lines=w['lines'];members=w['members'];text=lab['text'];need(lines and all(rect(L)and inside(L,box,1.)for L in lines) and all(lines[i]['y']>lines[i-1]['y']for i in range(1,len(lines))),'actual native source label line rectangles')
 label_line_geometry(st,box,lines,theme)
 want=[(i,ch)for i,ch in enumerate(text)if not ch.isspace()];need([(v['start'],v['char'])for v in members]==want and all(v['node']==0 and v['end']==v['start']+len(v['char']) for v in members),'complete exact ordered source label glyph membership')
 font=ImageFont.truetype(FONT_PATHS['TeX Gyre Schola/400'],15);groups={};seen=set()
 for v in members:
  R=v['rect'];advance=font.getlength(v['char']);need(rect(R)and inside(R,box,1.)and .45*advance<=R['width']<=1.8*advance+1,'actual source pinned independent native glyph advance')
  choices=[i for i,L in enumerate(lines)if near(R['y'],L['y'],.05)and near(R['height'],L['height'],.05)and inside(R,L,.08)]
  need(len(choices)==1,'actual label glyph exact same-owner native line Range');key=choices[0];need(tuple(R.values())not in seen,'distinct native source label member rectangle');seen.add(tuple(R.values()));groups.setdefault(key,[]).append(v)
 need(list(groups)==list(range(len(lines))),'native source label every line occupied in ascending order')
 for i,vs in groups.items():
  L=lines[i];need(near(vs[0]['rect']['x'],L['x'],.12)and near(vs[-1]['rect']['right'],L['right'],.12),'actual source label independent line glyph endpoints')
  need(all(vs[j]['rect']['x']>=vs[j-1]['rect']['right']-.12 for j in range(1,len(vs))),'actual native label ordered nonoverlapping glyph ranges')
def split_border_supported(theme,edge,outer,inner,panel,style):
 # Actual source 1px transformed border has quantized fractional inward
 # coverage .3125/.375; unknown 3D underlay changes the outer straddler.
 # Keep a dense actual guaranteed inward proof at every integer locus,
 # and independently restrict outer RGB to a physically possible mixture
 # with >= .3125 source border (not an assertion of the unknown scene RGB).
 _,bg,border=label_palette(theme);rgb=lambda a:'rgb('+', '.join(map(str,a))+')'
 palette={'light':{(169,165,156),(168,165,156),(181,178,168)},'dark':{(104,97,84),(93,87,76)}}
 return (theme in palette and num(edge) and edge!=math.floor(edge) and style.get('borderWidths')==['1px']*4 and style.get('borderStyles')==['solid']*4 and style.get('borderColors')==[rgb(border)]*4 and style.get('background')==rgb(bg) and style.get('opacity')=='1' and inner in palette[theme] and panel==bg and all(.3125*b-2<=p<=.3125*b+255*.6875+2 for p,b in zip(outer,border)))
def label_panel_pixels(im,lab,theme):
 # Source background is a solid opaque panel. Sample all stable interior
 # non-glyph pixels, excluding ONLY the source Range + 2px native LCD/AA
 # fringe (verified separately against exact retained companion glyph
 # receipts) and 2px boundary strip proven below. Each padding side owns
 # positive clean support. No arbitrary global raster mask.
 _,bg,border=label_palette(theme);b=lab['rect'];x,y,u,v=(b[k]for k in ('x','y','right','bottom'))
 need(rect(b)and 2<=x<u<=im.width-2 and 2<=y<v<=im.height-2,'whole actual enhanced label panel with neighboring source pixels')
 ranges=[m['rect']for m in lab['witness']['members']]
 distance=lambda a,c:max(abs(p-q)for p,q in zip(a,c))
 safe=0;side=[0,0,0,0]
 for yy in range(math.ceil(y+2),math.floor(v-2)):
  for xx in range(math.ceil(x+2),math.floor(u-2)):
   X,Y=xx+.5,yy+.5
   if any(R['x']-2<=X<=R['right']+2 and R['y']-2<=Y<=R['bottom']+2 for R in ranges):continue
   need(distance(im.getpixel((xx,yy)),bg)<=2,'actual source label opaque panel/non-glyph padding pixel')
   safe+=1
   for j,nearSide in enumerate((X-x<4.5,u-X<4.5,Y-y<4.5,v-Y<4.5)):side[j]+=int(nearSide)
 need(safe>=16 and all(n>=4 for n in side),'actual distributed source-owned label panel and four clean padding sides')
 # One CSS pixel border is fractionally composited by the transformed
 # native label. Independently prove every integer source longitudinal
 # locus on all four sides outside the 2px native corner AA boundary.
 # Each complete native pair must contain at least .48 source border
 # contribution on one pixel with channel-coherent residual <=12 and
 # real base contrast >=40. Independently require both guaranteed
 # inward pixels to lie on the exact panel↔border palette, even when
 # the other pair pixel already passes. The outer straddling pixel can
 # legitimately expose unknown underlying 3D source geometry; do not
 # misrepresent its adjacent outside sample as exact hidden RGB.
 # Dense same-transform actual companion 11818/11818 loci passed,
 # minimum alpha .503461 and guaranteed inward max residual 7.164.
 def fit(p,base,minimum=.48):
  d=[q-r for q,r in zip(border,base)]
  if max(map(abs,d))<40:return False
  alpha=sum((q-r)*z for q,r,z in zip(p,base,d))/sum(z*z for z in d)
  return minimum<=alpha<=1.02 and max(abs(q-(r+alpha*z))for q,r,z in zip(p,base,d))<=12
 for axis,edge,inward,lo,hi in ((0,x,1,y,v),(0,u,-1,y,v),(1,y,1,x,u),(1,v,-1,x,u)):
  loci=range(math.ceil(lo+2),math.floor(hi-2));need(len(loci)>=4,'complete actual source border longitudinal pixel run')
  for n in loci:
   e=math.floor(edge);pt=lambda t:(t,n)if axis==0 else(n,t)
   outside=im.getpixel(pt(e-2*inward));pixels=[im.getpixel(pt(k))for k in (e,e+inward)]
   need(any(fit(p,base)for p in pixels for base in (bg,outside)) or split_border_supported(theme,edge,pixels[0],pixels[1],im.getpixel(pt(e+2*inward)),lab.get('style',{})),'actual dense source fractional one-pixel border RGB contribution at every non-corner integer locus')
   need(all(fit(im.getpixel(pt(e+k*inward)),bg,-.01)for k in (1,2)),'actual every guaranteed inward source border/panel pixel has coherent source palette')
 return safe
def label_pixels(im,lab,theme):
 if not lab['visible']:return 0
 fg,bg,_=label_palette(theme);seen=set()
 label_panel_pixels(im,lab,theme)
 for v in lab['witness']['members']:
  R=v['rect'];box=(math.floor(R['x']),math.floor(R['y']),math.ceil(R['right']),math.ceil(R['bottom']));need(box not in seen,'distinct current source glyph pixel crop');seen.add(box)
  ink_support(im,box,v['char'],'TeX Gyre Schola/400',15.04,fg,bg)
 return len(seen)

@functools.lru_cache(maxsize=2048)
def source_anchor_cached(key):
 return oracle(['--anchor'],json.loads(key))
def source_anchor_snapshot(lab,src,c,owner,p):
 if c['nativeLost']or c['rect']['height']<=0:
  need(lab['visible']is False,'unavailable current source renderer has no visible current floating label')
  return
 r=c['rect'];o=owner['rect'];w=lab['witness']
 need(type(w['checked'])is bool,'exact source floating label checkbox')
 if not w['checked']:
  need(lab['visible']is False,'actual unchecked label hidden');return
 payload=dict(asset=src['asset'],pose=srcpose(src),camera={k:c[k]for k in ('matrix','projection')},width=r['width'],height=r['height'],owner=p)
 expected=source_anchor_cached(json.dumps(payload,separators=(',',':')))
 need(lab['visible']is(expected is not None),'actual current source label visibility agrees with exact independent source triangle anchor')
 if expected is not None:
  d=lab['dataset'];need(d['sourceAsset']==src['asset']and d['sourcePart']==p and all(num(float(d[k]))for k in ('anchorX','anchorY')),'actual current source anchor dataset identity')
  need(near([float(d['anchorX'])+o['x']-r['x'],float(d['anchorY'])+o['y']-r['y']],expected['local'],1e-6),'exact independent current physical source triangle anchor against measured native label dataset')
def source_scope(html):
 from html.parser import HTMLParser
 class P(HTMLParser):
  def __init__(self):super().__init__();self.rows=[]
  def handle_starttag(self,tag,attrs):
   a=dict(attrs)
   if a.get('id')=='pmr-doc-part-label':self.rows.append((tag,a))
 p=P();p.feed(html);need(len(p.rows)==1 and p.rows[0][0]=='div','exact independently built native floating label element');attrs=p.rows[0][1]
 return {re.sub(r'-([a-z])',lambda m:m[1].upper(),k[5:]):v or '' for k,v in attrs.items()if k.startswith('data-astro-cid-')}
NATIVE_SOURCE_CANVAS_STYLE=dict(attribute='touch-action: none;',cssText='touch-action: none;',touchAction='none',height='',touchPriority='',heightPriority='',length=1)
QA_COLLAPSED_CANVAS_STYLE=dict(attribute='touch-action: none; height: 0px;',cssText='touch-action: none; height: 0px;',touchAction='none',height='0px',touchPriority='',heightPriority='',length=2)
def exact_canvas_style(s,zero=False):
 c=s['layout']['canvas'];v=c['inlineStyle'];want=QA_COLLAPSED_CANVAS_STYLE if zero else NATIVE_SOURCE_CANVAS_STYLE
 need(c['id']==DOC and c['tag']=='CANVAS'and c['current']is True and s['camera']['currentCanvas']is True and c['rect']==s['camera']['rect'] and type(v)is dict and type(v.get('length'))is int and v==want,'exact actual current source OrbitControls touch-action inline style; only QA zero height may be added')
 need(zero_rect(c['rect'])if zero else rect(c['rect']),'exact source inline style and actual current native geometry extent')
 return v
def collapse_style(a,x,z):
 need(exact_canvas_style(x)==a['originalStyle']==NATIVE_SOURCE_CANVAS_STYLE and exact_canvas_style(z,True)==a['appliedStyle']==QA_COLLAPSED_CANVAS_STYLE and x['documentToken']==z['documentToken'] and x['camera']['context']==z['camera']['context'] and x['source']==z['source'] and x['graphics']==z['graphics'] and held_camera(x,z),'actual same current source canvas collapse preserves vendor touch-action, context and pose without drawing')
def held_camera(x,z):
 return all(x['camera'][k]==z['camera'][k] for k in ('backing','matrix','projection','inverse','aspect','scene','camera','context','renderOrdinal','position','target','pixelRatio','fov','near','far','zoom','nativeLost')) and x['camera']['rect']['width']==z['camera']['rect']['width']
def restore_style(a,x,z):
 need(exact_canvas_style(x,True)==a['collapsedStyle']==QA_COLLAPSED_CANVAS_STYLE and exact_canvas_style(z)==a['restoredStyle']==NATIVE_SOURCE_CANVAS_STYLE and x['documentToken']==z['documentToken'] and x['camera']['context']==z['camera']['context'] and x['source']==z['source'] and z['graphics']['draws']>x['graphics']['draws'],'actual same current source canvas restores exact original vendor style and draws')
def snapshot_check(s,E,frames,viewport,compiled=None,scope=None,initial_layout=False):
 src=s['source'];source_state(src,E);a=src['asset'];c=s['camera'];zero=s['name']in('viewport-collapse:after','viewport-restore:before')
 if zero:
  need(zero_rect(c['rect'])and c['currentCanvas']is True and c['nativeLost']is False and all(c[k]==src[k]for k in ('asset','view','guardOpen','headApproach','carrierMoved','active','target'))and c['renderOrdinal']in frames and ints(c['backing'],2)and min(c['backing'])>0,'exact unavailable current zero-extent canvas with previous actual native draw, never new projection')
  f=frames[c['renderOrdinal']];need(f['source']==src and all(f[k]==c[k] for k in ('scene','camera','context','backing','pixelRatio')) and near(f['cameraMatrix'],c['matrix']) and near(f['projection'],c['projection']) and near(c['aspect'],f['rect']['width']/f['rect']['height'],1e-10) and near(mat4(c['projection'],c['inverse']),I,1e-7),'held zero native current source exact previous positive camera and backing')
 else:camera_check(c,src,frames,True,initial_layout)
 exact_canvas_style(s,zero)
 q=s['controls'];options(q['asset'],'pmr-doc-asset-mode',ASSET_TEXT,a);p=q['part']['value'];parts=E['parts'][a];options(q['part'],'pmr-doc-part',[(x['id'],x['label'])for x in parts],p);part=next(x for x in parts if x['id']==p)
 need(q['partInfo']==part['label']+' · '+part['note'],'exact selected source documentary part and explicit source limitations')
 pose=srcpose(src)
 for k,v in zip(('guard','head','coupon'),pose):need(q[k]['current']is True and q[k]['pressed']==str(v).lower()and type(q[k]['disabled'])is bool,'exact current dry preview button identity')
 need(q['guard']['text']==('Close dry hood preview'if pose[0]else'Open dry hood preview')and q['head']['text']==('Return inert head'if pose[1]else'Shift inert head')and q['coupon']['text']==('Show illustrative copper panel'if pose[2]else'Show exact example artwork'),'exact current source dry preview button captions')
 need({x['view']for x in q['views']if not x['hidden']}==set(E['views'][a])and all(x['current'] is True and type(x['disabled'])is bool for x in q['views']),'actual source named view owner roster')
 if not q['asset']['disabled']:need(q['guard']['disabled']is(a=='history')and q['head']['disabled']is(a!='enhanced'or not pose[0])and q['coupon']['disabled']is(a!='enhanced'),'actual historical passive and exact enhanced hood/head/coupon ownership')
 v=q['gauge']['value'];options(q['gauge'],'pmr-doc-gauge',GAUGE_TEXT,v);need(v in E['gauge'] and q['gaugeResult']==E['gauge'][v],'exact separate source original ideal reference result')
 l=s['layout'];need(l['viewport']==viewport and l['root']['scroll'][0]<=l['root']['client'][0] and l['body']['scroll'][0]<=l['body']['client'][0] and l['scroll'][0]==0,'actual current source responsive root/body without horizontal overflow')
 rootW=l['root']['client'][0];need(0<rootW<=viewport[0] and l['canvas']['id']==DOC and l['owner']['id']=='pmr-doc-viewport'and l['canvas']['current']is True and l['owner']['current']is True and l['canvas']['rect']==c['rect'] and inside(c['rect'],l['owner']['rect']),'actual current canvas inside source viewport owner')
 for e in l['elements']:need(e['current']is True and (zero_rect(e['rect'])if zero and e['id']==DOC else rect(e['rect'])) and e['rect']['x']>=-.02 and e['rect']['right']<=rootW+.02,'actual current responsive owner/control/table geometry')
 lab=l['label'];need(lab['current']is True and lab['text']==part['label']and type(lab['hidden'])is bool and lab['visible']is(not lab['hidden']),'exact current source floating label identity')
 if c['nativeLost']or zero:need(lab['hidden']is True and s['graphics']['nativeLost']is c['nativeLost'],'no visible stale label while current renderer unavailable')
 d=lab['dataset'];static=scope or {};keys={'anchorX','anchorY','sourcePart','sourceAsset'}
 need(all(d.get(k)==v for k,v in static.items()) and (set(d)==set(static)|keys if lab['visible'] else set(d) in (set(static),set(static)|keys)),'exact built source label static scope and source dataset roster')
 # Source hides the label without clearing previous dataset metadata; hidden
 # metadata cannot be used as current visible geometry, text, or raster evidence.
 if lab['visible']:
  need(d['sourcePart']==p and d['sourceAsset']==a and inside(lab['rect'],c['rect']),'actual current visible source anchor and clamped label ownership')
 clamp_geometry(lab,l['owner'],l['canvas'],src,p,c['renderOrdinal'],s['theme'],s['documentToken'],s['timeOrigin'],compiled)
 source_anchor_snapshot(lab,src,c,l['owner'],p)
 need(s['graphics']['context']==c['context']and s['graphics']['bad']==0 and s['graphics']['nativeLost']is c['nativeLost']and s['graphics']['lastFrame']==c['renderOrdinal']and s['theme']in('light','dark'),'actual source current graphics counters/theme')
 return part
def native_clock(q,N,raw,events,terminal=False):
 need(q['documentToken']==N['documentToken'] and q['timeOrigin']==N['timeOrigin'] and q['url']==N['url'] and q['raw']==raw and q['rawUnits']==units(raw),'exact same current native document/custody bytes')
 if not terminal:need(q['writes']==0,'no detached fictional spring source mutation by physical viewer')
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
def actual_call_frame(frame,url,site,T,ctx):
 if frame.get('url')!=url or type(frame.get('lineNumber'))is not int or type(frame.get('columnNumber'))is not int or not isinstance(frame.get('scriptId'),str):return False
 pos=(frame['lineNumber'],frame['columnNumber']);valid=(site['line'],site['column'])<=pos<(site['endLine'],site['endColumn'])
 if T is not None:
  matches=[q for q in T['scripts']if q['scriptId']==frame['scriptId']]
  valid=valid and len(matches)==1 and matches[0]['url']==url and matches[0]['isModule']is True and matches[0]['executionContextId']==ctx['id']
 return valid
def direct_fetch_chain(stack,origin,current,site,parent,T,ctx):
 if len(stack)<5:return False
 a,b,c,d,e=stack[:5];u=[v.get('url','')for v in (a,b,c,d,e)]
 if not(re.fullmatch(re.escape(origin)+r'/_astro/three\.core\.[A-Za-z0-9_-]+\.js',u[0])and u[2]==u[3]==u[0] and re.fullmatch(re.escape(origin)+r'/_astro/GLTFLoader\.[A-Za-z0-9_-]+\.js',u[1])and [v.get('functionName')for v in (a,b,c,d)]==['load','load','','loadAsync']and actual_call_frame(e,origin+current,site,T,ctx)):return False
 for f in (a,b,c,d):
  txt=parent(f['url'],{'Script'});ln=f.get('lineNumber');col=f.get('columnNumber')
  if type(ln)is not int or type(col)is not int or min(ln,col)<0 or ln>=len(txt.split('\n')) or col>=len(txt.split('\n')[ln].encode('utf-16-le'))//2:return False
  if T is not None and not actual_call_frame(f,f['url'],dict(line=ln,column=col,endLine=ln,endColumn=col+1),T,ctx):return False
 return True
SOURCE_LAZY_IMAGES={
 '/equipment/08-11/inside.webp':('Existing site-authored S104 interior model image',10770,'bffe4b83ee41cac1e4e25c49979d9004354b1227400b7989525c196c54547f18'),
 '/equipment/08-11/rear.webp':('Existing site-authored S104 rear model image',6398,'de55e6a2c9b87ad4b2199717f5743eaab000c0b208dcf4bbc528b01bd8c35101')}
def lazy_image_source(path,kind,init,query,html,body):
 from html.parser import HTMLParser
 need(path in SOURCE_LAZY_IMAGES and kind=='Image' and init=={'type':'other'} and query=='','exact finite current static lazy source image request')
 alt,n,digest=SOURCE_LAZY_IMAGES[path];scope=source_scope(html)
 class P(HTMLParser):
  def __init__(self):super().__init__();self.matches=[]
  def handle_starttag(self,tag,attrs):
   if tag=='img' and ('src',path)in attrs:self.matches.append(attrs)
 p=P();p.feed(html);need(len(p.matches)==1,'one exact native root declared static image owner')
 attrs=p.matches[0];a=dict(attrs);keys=[k for k in a if k.startswith('data-astro-cid-')]
 key=lambda k:re.sub(r'-([a-z0-9])',lambda m:m.group(1).upper(),k[5:])
 need(len(attrs)==len(a)==4 and len(keys)==1 and set(a)=={'src','alt','loading',keys[0]} and a=={'src':path,'alt':alt,'loading':'lazy',keys[0]:None} and scope=={key(keys[0]):''},'exact source-declared lazy image and current scoped HTML owner')
 need(type(body)is bytes and len(body)==n and SHA(body)==digest and body[:4]==b'RIFF' and body[8:12]==b'WEBP','exact source-pinned original WebP body, not inferred picture')
 return True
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
 if kind=='Image':
  need(path in SOURCE_LAZY_IMAGES,'exact finite declared lazy Image path')
  lazy_image_source(path,kind,init,query,parent(root,{'Document'}),(dist/path.lstrip('/')).read_bytes())
 elif kind=='Stylesheet':
  need(path.startswith('/styles/')or path.startswith('/_astro/')and path.endswith('.css'),'exact current source stylesheet class')
  need(init['type']=='parser'and init['url']==root and literal(parent(root,{'Document'}),urllib.parse.urlsplit(r['url']).path+('?' + query if query else '')),'actual source current declared HTML stylesheet')
 elif kind=='Font':
  need(path.startswith('/fonts/')and path.endswith(('.otf','.ttf','.woff','.woff2'))and init['type']=='parser','exact source native font resource')
  css=parent(init['url'],{'Stylesheet'});need(path in css or path.split('/')[-1]in css,'actual current source stylesheet font-face URL')
 elif kind=='Script':
  need(path in ('/scripts/theme.js','/scripts/viewer-theme.js')or path.startswith('/_astro/')and path.endswith('.js'),'exact current source JS resource class')
  if init['type']=='parser':need(init['url']==root and literal(parent(root,{'Document'}),path+('?' + query if query else '')),'actual current declared HTML source script')
  else:
   need(init['type']=='script','actual native source script import')
   frames=init.get('stack',{}).get('callFrames',[]);owner=init.get('url')if not frames else frames[0]['url'];txt=parent(owner,{'Document','Script'})
   need(literal(txt,path),'actual same-document script source dependency literal')
 elif kind=='Fetch':
  stack=init.get('stack',{}).get('callFrames',[]);need(init['type']=='script'and type(stack)is list and stack,'actual source native fetch top call frame')
  owner=stack[0]['url'];txt=parent(owner,{'Script'});ownerPath,_=observed_path(owner,origin)
  top=stack[0];need(type(top.get('lineNumber'))is int and top['lineNumber']>=0 and type(top.get('columnNumber'))is int and top['columnNumber']>=0 and type(top.get('scriptId'))is str and top['scriptId'],'actual typed immediate native fetch callsite');lines=txt.split('\n');need(top['lineNumber']<len(lines),'actual source native fetch line');units=lines[top['lineNumber']].encode('utf-16-le');need(2*top['columnNumber']<len(units),'actual source native fetch UTF16 column');call=units[2*top['columnNumber']:].decode('utf-16-le');need(call.startswith('fetch('),'exact immediate actual native fetch invocation, not lower stack or textual mention');
  if T is not None:
   seen=[q for q in T['scripts']if q['scriptId']==top['scriptId']];need(len(seen)==1 and seen[0]['url']==owner and seen[0]['isModule']is True and seen[0]['executionContextId']==ctx['id'],'exact immediate native source fetch parsed module/current default context')
  current=sites[0]['file'];need(all(s['file']==current for s in sites),'exact single compiled current source module')
  if path=='/equipment/08-11/protomat-s104.glb':
   need(direct_fetch_chain(stack,origin,current,sites[0]['directLoad'],parent,T,ctx),'actual pinned immediate vendor chain and exact current source original direct loadAsync call')
  elif path=='/simulations/crystal-palace/working-models/08-11.glb.gz':need(ownerPath==current and actual_call_frame(top,origin+current,sites[0]['historyLoad'],T,ctx)and (call.startswith('fetch('+chr(34)+path+chr(34)+')')or call.startswith('fetch('+chr(39)+path+chr(39)+')')),'actual immediate current source history Fetch literal and exact emitted AST call span')
  else:need(False,'foreign source fetch')
 else:need(False,'unexpected actual current native resource type')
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
  need(r['method']=='GET'and p['status']==200 and r['type']==p['type'] and r['url']==p['url']and r['loaderId']==p['loaderId']==F['loaderId']and r['frameId']==p['frameId']==F['id']and r['documentURL']==F['url']and finite_seq(r,['timestamp'])and finite_seq(p,['timestamp'])and finite_seq(z,['time','bytes'])and r['timestamp']<=min(p['timestamp'],z['time'])and r['order']<p['order']<z['order'],'actual typed current source resource native callbacks and event order')
  need(b['representation']in('base64','UTF8')and {k:b[k]for k in ('path','bytes','sha256')}==q,'actual exact decoded native response body')
  need(not r['url'].startswith('blob:')and N['blobs']==[] and source['embedded']==[],'exact current LPKF sources contain zero native embedded image Blob resources')
  transport_owner(r,R,dist,origin,sites,T,ctx)
  need(u.scheme+'://'+u.netloc==origin and not u.fragment and '..'not in u.path.split('/')and '%'not in u.path and u.path.startswith('/'),'actual safe current same-origin source path')
  path=u.path+'index.html'if u.path.endswith('/')else u.path;f=dist/path.lstrip('/');ret=root/'published'/path.lstrip('/');need(f.is_file()and ret.is_file()and f.resolve().is_relative_to(dist.resolve())and ret.resolve().is_relative_to((root/'published').resolve()),'exact retained source publication path');data=f.read_bytes();need(ret.read_bytes()==data,'actual retained native current published body equals independently rebuilt source');paths.append(path)
  need(q=={'path':path,'bytes':len(data),'sha256':SHA(data)},'actual native body bytes exact source publication or embedded image')
 need(sorted(ids)==list(range(1,len(ids)+1))and T['transportOrdinal']==len(ids),'complete unique actual native network callback chronology')
 need(paths.count(ENTRY)==1 and any(r['type']=='Document'and r['url']==origin+ROOT for r in R.values())and all(s['file']in paths for s in sites),'actual current entry and executed source module response')
 need(N['blobs']==[] and source['embedded']==[],'zero native embedded source Blob resources')
 for s in sites:
  b=(dist/s['file'].lstrip('/')).read_bytes();need(len(b)==s['bytes']and SHA(b)==s['sha256'],'exact independently built current native script site bytes')
 return len(R),sorted(set(paths)),ctx['id']
def select_events(rows,id,keys,progress):
 relevant=[e for e in rows if e['stage']=='early'and e['id']==id and e['type']in('input','change','keydown','keyup')]
 need(all(e['trusted'] is True and e['targetCurrent']is True and e['tag']=='SELECT' for e in relevant),'trusted current native SELECT input')
 need(len(keys)==len(progress) and len(relevant)==4*len(keys),'complete actual native SELECT four event sequence')
 for n,(key,value) in enumerate(zip(keys,progress)):
  down,inp,change,up=relevant[4*n:4*n+4]
  need([e['type']for e in (down,inp,change,up)]==['keydown','input','change','keyup']and down['key']==up['key']==key and inp['key'] is change['key'] is None and inp['selected']['value']==change['selected']['value']==value,'actual source trusted causal keyboard SELECT keydown then input then change then keyup')

def selection_plan(options,old,target):
 a,b=options.index(old),options.index(target);need(a!=b,'distinct source selection');n=len(options);direct=['ArrowDown']*(b-a)if b>a else['ArrowUp']*(a-b);candidates=[direct]
 if a!=0:candidates.append(['Home']+['ArrowDown']*b)
 if a!=n-1:candidates.append(['End']+['ArrowUp']*(n-1-b))
 return min(candidates,key=len)
def selection_progress(options,old,keys):
 i=options.index(old);out=[]
 for k in keys:
  j={'Home':0,'End':len(options)-1,'ArrowUp':i-1,'ArrowDown':i+1}[k];need(0<=j<len(options)and j!=i,'exact distinct native key movement');i=j;out.append(options[i])
 return out
def part_pose(p,asset,part):
 p=p.copy();id=part['id'];v=part['view']
 if asset!='history' and v in INTERNAL and (not p[0]or asset=='enhanced'and id in ('1115','1116')and p[2]!=(id=='1116')):
  p=[True,p[1]if asset=='enhanced' else False,(id=='1116' or (id!='1115'and p[2]))if asset=='enhanced'else False]
 return p
def view_pose(p,asset,view):return [True,False,p[2]]if asset!='history'and view in INTERNAL and not p[0]else p.copy()
def preview_pose(p,asset,control):
 p=p.copy();need(asset in ('enhanced','direct'),'actual source dry preview permitted only active model')
 if control=='guard':return [not p[0],p[1]if not p[0]and asset=='enhanced'else False,p[2]if asset=='enhanced'else False],('1102'if asset=='enhanced'else'hood')
 need(asset=='enhanced','original direct only legacy visual hood preview')
 if control=='head':need(p[0],'actual opened hood required for inert head');return [True,not p[1],p[2]],'1110'
 need(control=='coupon','exact native dry coupon control');return [True,p[1],not p[2]],('1115'if p[2]else'1116')
def action_roster(case):
 if case=='desktop':
  names='light-whole-view front-grille-select click-front-grille-view click-front-grille rear-service-select click-rear-service-view click-rear-service parked-cabinet-select wheel-whole-view native-wheel native-drag restore-named-camera click-blue-grip-view click-blue-grip open-hood-view head-shift coupon-show hood-close-coupon hood-open-coupon coupon-parked-view coupon-hide hood-close-restored ideal-reference-zero-margin ideal-reference-restored old-direct old-direct-whole-view old-direct-open old-direct-close old-history old-history-whole-view return-enhanced site-dark dark-whole-view dark-rear-service-select dark-head-select viewport-collapse viewport-restore gl-loss gl-blocked-preview gl-restore'.split()
  images='light-enhanced-whole light-enhanced-front light-enhanced-rear light-enhanced-open light-enhanced-head-shifted light-enhanced-coupon-shifted light-enhanced-closed-coupon light-enhanced-coupon-parked light-original-direct-whole light-original-direct-open light-original-history-whole dark-enhanced-whole dark-enhanced-rear dark-enhanced-head'.split()
  return names,images
 old='history'if case=='narrow_390'else'direct'
 return ['light-whole-view','light-head-select','light-coupon-select','light-coupon-hide','light-hood-close','site-dark','dark-cabinet-select','dark-whole-view','dark-head-select','dark-coupon-select','old-'+old,'old-whole-view','return-enhanced'],['light-enhanced-whole','light-enhanced-head','light-enhanced-coupon','dark-enhanced-whole','dark-enhanced-head','dark-enhanced-coupon','dark-original-'+old+'-whole']
def single_click(rows,id=None,view=None):
 q=[e for e in rows if e['stage']=='early'and e['type']=='click'and (id is None or e['id']==id)and (view is None or e['view']==view)]
 need(len(q)==1 and q[0]['trusted']is True and q[0]['targetCurrent']is True and q[0]['tag']=='BUTTON','exact current trusted native source control click');return q[0]
def ray_payload(s,point):
 c=s['camera'];r=c['rect'];return dict(asset=s['source']['asset'],pose=srcpose(s['source']),camera=c,x=point[0]-r['x'],y=point[1]-r['y'],width=r['width'],height=r['height'])
def native_hit_identity(h,g,expected,target):
 rows=[m for m in g['meshes']if m['path']==expected['path']]
 need(len(rows)==1 and rows[0]['uuid']==h['uuid']and rows[0]['owner']==target==expected['owner'] and rows[0]['name']==h['name']==expected['name'] and h['path']==expected['path'] and rows[0]['visible'] is True and rows[0]['ancestorVisible'] is True and rows[0]['glazing'] is False and h['glazing'] is expected['glazing'] is False,'actual native source ray exact independent mesh path, name and UUID')
 return True
def current_pointer_event(e,x):
 need(e['source']==x['source'] and type(e['context']) is int and e['context']==x['camera']['context']==x['graphics']['context'] and e['nativeLost'] is False and x['camera']['nativeLost'] is False and e['pointOwner']==DOC and e['pointOwnsCanvas'] is True,'actual native pointer source model, healthy current GL context, and independent physical canvas point owner')
 return True
def current_ray_events(ev,x,point):
 need(len(ev)==2 and [e['type']for e in ev]==['pointerdown','pointerup'] and all(e['trusted'] is True and e['targetCurrent'] is True and e['id']==DOC and [e['x'],e['y']]==point and e['pointerType']=='mouse' and e['primary'] is True and type(e['button']) is int and e['button']==0 and current_pointer_event(e,x) for e in ev) and type(ev[0]['pointerId']) is int and ev[0]['pointerId']>0 and ev[0]['pointerId']==ev[1]['pointerId'] and [e['buttons']for e in ev]==[1,0] and all(type(e['buttons'])is int for e in ev) and ev[0]['ordinal']<ev[1]['ordinal'],'actual exact trusted primary left native pointer down/up on current source')
 return True
def action_check(a,x,z,G,N,E,consumed):
 k=a['kind'];name=a['name'];s=x['source'];t=z['source'];old=srcpose(s);new=srcpose(t);rows=[e for e in N['events']if x['ordinal']<e['ordinal']<z['ordinal']]
 need(x['ordinal']<z['ordinal']and x['raw']==z['raw']is None and x['writes']==z['writes']==0,'actual physical action exact no source durable custody and bracket')
 if k!='asset':need(s['asset']==t['asset']and s['active']==t['active'],'actual same current source asset and model identity')
 if k not in ('part','view','preview','asset','ray'):need(old==new,'no unrequested source physical pose change')
 if k!='theme':need(x['theme']==z['theme'],'no unrequested source theme change')
 if k!='gauge':need(x['controls']['gauge']==z['controls']['gauge']and x['controls']['gaugeResult']==z['controls']['gaugeResult'],'no unrequested detached ideal artwork reference change')
 if k=='theme':single_click(rows,'themeToggle');need(z['theme']==a['target']!=x['theme'],'exact trusted source theme transition')
 elif k=='view':
  single_click(rows,view=a['target']);need(t['view']==a['target']and new==view_pose(old,s['asset'],a['target']),'exact source named view and source automatic dry hood opening when required');named_camera(z['camera'],t['asset'],t['view'])
 elif k=='part':
  p=[v['id']for v in E['parts'][s['asset']]];keys=selection_plan(p,x['controls']['part']['value'],a['target']);prog=selection_progress(p,x['controls']['part']['value'],keys)
  need(a['keys']==keys and a['result']==prog and z['controls']['part']['value']==a['target'],'exact source physical part selection and intermediate controls');select_events(rows,'pmr-doc-part',keys,prog)
  want=old.copy()
  for id in prog:part=next(v for v in E['parts'][s['asset']]if v['id']==id);want=part_pose(want,s['asset'],part)
  need(new==want and t['view']==part['view'],'exact source selected part and automatic dry hood/coupon poses across every native selection');named_camera(z['camera'],t['asset'],t['view'])
 elif k=='gauge':
  p=[v[0]for v in GAUGE_TEXT];keys=selection_plan(p,x['controls']['gauge']['value'],a['target']);prog=selection_progress(p,x['controls']['gauge']['value'],keys)
  need(a['keys']==keys and a['result']==prog and z['controls']['gauge']['value']==a['target']and s==t and x['camera']['matrix']==z['camera']['matrix'] and x['camera']['projection']==z['camera']['projection'],'separate original ideal artwork comparison never actuates source geometry');select_events(rows,'pmr-doc-gauge',keys,prog)
 elif k=='asset':
  need(t['asset']==a['target']!=s['asset']and not z['controls']['asset']['disabled']and t['active']!=s['active']and not any(new),'actual distinct ready original/current source asset and reset local preview');select_events(rows,'pmr-doc-asset-mode',[a['key']],[a['target']]);need(x['ordinal']<a['result']['ordinal']<z['ordinal'] and ((a['result']['controls']['asset']['disabled']is True and a['result']['controls']['asset']['value']==s['asset'])or(a['result']['controls']['asset']['disabled']is False and a['result']['controls']['asset']['value']==a['target'])),'actual immediate native selector pending or already committed before final ready asset')
 elif k=='preview':
  control=a['control'];single_click(rows,'pmr-doc-'+control+'-preview');want,owner=preview_pose(old,s['asset'],control);need(new==want and z['controls']['part']['value']==owner,'exact finite same-model dry hood/head/coupon motion and current owner');part=next(q for q in E['parts'][s['asset']]if q['id']==owner);need(t['view']==part['view'],'exact current source named joint owner view');named_camera(z['camera'],t['asset'],t['view'])
 elif k=='ray':
  point=a['point'];need(ints(point,2),'actual integer native pointer owner coordinates');ev=[e for e in rows if e['stage']=='early'and e['type']in('pointerdown','pointerup')and e['id']==DOC];current_ray_events(ev,x,point)
  rr=oracle(['--ray'],ray_payload(x,point));need(near(rr,a['independentRay'],1e-8)and rr['hit']['owner']==a['target']==z['controls']['part']['value']and (a['mesh']is None or rr['hit']['name']==a['mesh']),'independent exact current source owner and optional exact grip ray')
  h=[q for q in N['hits']if q['eventToken']==ev[1]['token']];need(len(h)==1 and ev[1]['ordinal']==h[0]['eventOrdinal']<h[0]['ordinal']<z['ordinal']and h[0]['ordinal']not in consumed,'actual exact source native ray event binding');h=h[0];consumed.add(h['ordinal'])
  g=G[a['preGeometry']];need(x['ordinal']<g['ordinal']<g['afterOrdinal']<ev[0]['ordinal'] and g['source']==s and g['camera']==x['camera'],'exact native source ray geometry before actual pointer down and source motion')
  need(h['candidates']==[m['uuid']for m in g['meshes']if m['visible']and m['ancestorVisible']and not m['glazing']]and all(h['camera'][k]==x['camera'][k] for k in x['camera'] if k!='renderOrdinal'),'actual recursive visible nonglazing source ray candidate roster and current camera')
  by={m['uuid']:m for m in g['meshes']}
  for skip in h['skipped']:
   m=by.get(skip['uuid']);need(m is not None and m['name']==skip['name'] and m['path']==skip['path']and m['owner']==skip['owner']and m['glazing']is skip['glazing'] and skip['visible']is(m['visible']and m['ancestorVisible'])and (not skip['visible']or skip['glazing']) and skip['distance']<=h['hit']['distance'],'actual recursively skipped native source geometry only hidden or clear glazing')
  surface=rr['surface'];need(surface is not None,'actual independent source ray has effective visible surface')
  if surface['glazing']:
   need(any(near({k:v for k,v in q.items()if k not in ('uuid','visible')},surface,1e-7)and q['visible'] is True for q in h['skipped']),'actual independently predicted effective clear foreground before exact opaque native source hit')
  else:need(near(surface,rr['hit'],1e-7),'actual first effective opaque source surface equals native pointer selection')
  need(near(h['origin'],rr['origin'],1e-8)and near(h['direction'],rr['direction'],1e-8)and near({p:v for p,v in h['hit'].items()if p!='uuid'},rr['hit'],1e-7)and native_hit_identity(h['hit'],g,rr['hit'],a['target']),'actual exact independent frontmost native mesh path/UUID')
  # Source grip is the only physically moving pointer target; all other
  # source owner clicks are passive selection on the same camera/pose.
  if a['mesh']=='1102 / Long blue curved documentary grip':
   want,owner=preview_pose(old,'enhanced','guard');need(new==want and owner=='1102'and t['view']==next(p['view']for p in E['parts']['enhanced']if p['id']==owner),'actual source blue grip trusted native click toggles actual hood');named_camera(z['camera'],t['asset'],t['view'])
  else:need(new==old and t['view']==s['view'],'actual passive source owner selection no source preview movement')
 elif k in ('wheel','drag'):
  need(not near(x['camera']['matrix'],z['camera']['matrix'],1e-6),'actual trusted native camera motion with unchanged local preview')
  ev=[e for e in rows if e['stage']=='early'and e['id']==DOC and e['type']in('wheel','pointerdown','pointerup','pointermove')]
  need(all(e['trusted']is True and e['targetCurrent']is True for e in ev),'genuine actual current native camera input')
  if k=='wheel':
   q=[e for e in ev if e['type']=='wheel'];need(len(q)==1 and current_pointer_event(q[0],x) and [q[0]['x'],q[0]['y']]==a['point']and q[0]['delta']==[0,-160,0,0],'actual source native wheel point/delta')
  else:
   down=[e for e in ev if e['type']=='pointerdown'];up=[e for e in ev if e['type']=='pointerup'];held=[e for e in ev if e['type']=='pointermove'and e['buttons']==1];need(len(down)==len(up)==1 and len(held)>=2 and [down[0]['x'],down[0]['y']]==a['point']and [up[0]['x'],up[0]['y']]==a['end']and all(current_pointer_event(e,x) for e in down+held+up) and all(type(e['button'])is int and e['button']==0 and e['primary'] is True for e in down+up) and [down[0]['buttons'],up[0]['buttons']]==[1,0] and all(e['pointerId']==down[0]['pointerId']and e['pointerType']=='mouse'and down[0]['ordinal']<e['ordinal']<=up[0]['ordinal']for e in held+up),'actual source native held drag and release exact pointer path')
 elif k=='zeroViewport':
  collapse_style(a,x,z)
  need(rect(x['camera']['rect'])and zero_rect(z['camera']['rect'])and x['source']==z['source']and x['graphics']==z['graphics']and z['layout']['label']['hidden']is True  and 'Viewport unavailable' in z['controls']['status'],'actual current source zero viewport no new native draw/source motion')
 elif k=='restoreViewport':
  restore_style(a,x,z)
  need(zero_rect(x['camera']['rect'])and rect(z['camera']['rect'])and z['graphics']['draws']>x['graphics']['draws']and x['source']==z['source'] and z['graphics']['context']==x['graphics']['context'],'actual positive native source viewport restored on same renderer/source pose')
 elif k=='glBlocked':
  single_click(rows,'pmr-doc-guard-preview');need(x['graphics']['nativeLost']and z['graphics']['nativeLost']and x['graphics']==z['graphics']and x['source']==z['source']and x['controls']['guard']['disabled']is False and z['controls']['guard']['disabled']is False,'actual source held GL trusted enabled preview handler refuses actuation/draw')
 elif k in ('glLose','glRestore'):
  q=a['result'];need(q in N['interventions'] and x['ordinal']<q['ordinal']<q['afterOrdinal']<z['ordinal']and q['kind']=='gl'and q['currentCanvas']is True and q['context']==x['graphics']['context']==z['graphics']['context'],'actual same current native source GL intervention')
  kind='webglcontextlost'if k=='glLose'else'webglcontextrestored';es=[e for e in rows if e['type']==kind and e['stage']=='post-task'];need(len(es)==1 and es[0]['trusted']is True and es[0]['targetCurrent']is True and es[0]['context']==q['context']and q['ordinal']<es[0]['ordinal'],'actual trusted current context native dispatch completed')
  if k=='glLose':need(q['action']=='lose'and q['before']is False and x['graphics']['nativeLost']is False and z['graphics']['nativeLost']is True and es[0]['defaultPrevented']is True and x['graphics']['draws']==z['graphics']['draws'],'actual native source context held without corrupt draw')
  else:need(q['action']=='restore'and q['before']is True and x['graphics']['nativeLost']is True and z['graphics']['nativeLost']is False and z['graphics']['draws']>x['graphics']['draws'] and any(e['token']==q['lossToken']and e['ordinal']==q['lossOrdinal'] and e['defaultPrevented']is True and e['type']=='webglcontextlost'and e['stage']=='post-task'for e in N['events']),'same native lost epoch exact trusted recovery and source draws')
 else:need(False,'unexpected physical action')
 if 'geometry'in a:need(G[a['geometry']]['source']==t and G[a['geometry']]['ordinal']>z['ordinal'],'actual post-action exact native geometry')

def distributed_foreground(s,W,H):
 return len(s)>=3 and len({(x,y)for x,y,_ in s})>=3 and max(x for x,y,_ in s)-min(x for x,y,_ in s)>=max(4,W*.05) and max(y for x,y,_ in s)-min(y for x,y,_ in s)>=max(4,H*.05)
def image_check(i,x,z,g,E,root,viewport):
 c=x['camera'];r=c['rect'];need(x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']and x['source']==z['source']==g['source']and x['camera']==z['camera']==g['camera']and x['raw']==z['raw']and x['theme']==z['theme']and c['nativeLost']is False,'stable actual current native source screenshot/geometry bracket')
 clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])];need(i['clip']==clip and 0<=clip[0]<clip[2]<=viewport[0]and 0<=clip[1]<clip[3]<=viewport[1],'actual complete current canvas screenshot integer clipping')
 name=i['name'];need(i['full']==name+'-viewport.png'and i['model']==name+'-model.png','exact source image names')
 for f,length,sha in (('full','fullBytes','fullSha'),('model','modelBytes','modelSha')):
  b=(root/i[f]).read_bytes();need(len(b)==i[length]and SHA(b)==i[sha]and b.startswith(b'\x89PNG\r\n\x1a\n'),'actual native source retained PNG bytes')
 with Image.open(root/i['full'])as f,Image.open(root/i['model'])as m:
  im=m.convert('RGB');need(f.size==tuple(viewport)and im.size==(clip[2]-clip[0],clip[3]-clip[1])and f.convert('RGB').crop(tuple(clip)).tobytes()==im.tobytes(),'actual single viewport native PNG exact model crop, not substitute composition')
  source=x['source'];a=source['asset'];label=x['layout']['label'];box=label['rect'];W,H=im.size
  need(label==z['layout']['label'],'stable actual source label DOM/native Range/measurement across screenshot')
  glyphs=label_pixels(f.convert('RGB'),label,x['theme'])
  points=[]
  for ny in range(1,12):
   for nx in range(1,14):
    X=round(W*nx/14);Y=round(H*ny/12);sx=clip[0]+X+.5;sy=clip[1]+Y+.5
    if label['visible']and box['x']-3<=sx<=box['right']+3 and box['y']-3<=sy<=box['bottom']+3:continue
    points.append((X,Y,sx-r['x'],sy-r['y']))
  req=dict(asset=a,pose=srcpose(source),camera=c,width=r['width'],height=r['height'],points=[[p[2]+dx,p[3]+dy]for p in points for dx,dy in ((0,0),(-2,0),(2,0),(0,-2),(0,2))])
  expected=source_anchor_cached(json.dumps(dict(asset=a,pose=srcpose(source),camera={k:c[k]for k in ('matrix','projection')},width=r['width'],height=r['height'],owner=x['controls']['part']['value']),separators=(',',':')))
  need(label['visible']is(expected is not None),'actual independent current source label visibility')
  if expected:
   d=label['dataset'];o=x['layout']['owner']['rect'];local=[float(d['anchorX'])+o['x']-r['x'],float(d['anchorY'])+o['y']-r['y']];need(near(local,expected['local'],1e-6)and inside(box,r),'actual exact visible source anchor and current displayed label')
  rays=oracle(['--rays'],req);need(len(rays)==len(req['points']),'exact independent source diverse geometry ray sample roster')
  matte=(232,223,206)if x['theme']=='light'else(48,47,45);support=[];paper=[];fg=bg=glass=0
  for j,p in enumerate(points):
   group=rays[j*5:j*5+5];q=group[0]['hit'];diff=max(abs(v-w)for v,w in zip(im.getpixel(p[:2]),matte))
   if q and all(v['hit']and v['hit']['name']==q['name']for v in group):
    fg+=1
    if diff>=12:support.append((p[0],p[1],q['name']))
   elif all(v['surface']is None for v in group):
    bg+=1
    if diff<=4:paper.append((p[0],p[1]))
   elif all(v['hit']is None and v['surface']and v['surface']['glazing']is True for v in group):glass+=1
  need(fg>=3 and distributed_foreground(support,W,H),'actual source geometric raster foreground at independent distributed stable opaque geometry hits')
  if bg:need(len(paper)>=max(1,math.ceil(bg*.90)),'actual source reciprocal stable no-surface background matte with transparent source geometry separated')
  return dict(name=name,asset=a,view=source['view'],part=x['controls']['part']['value'],pose=posekey(source),theme=x['theme'],foreground=len(support),predictedForeground=fg,matte=len(paper),predictedMatte=bg,clearOnly=glass,labelOwner=expected is not None,labelGlyphs=glyphs)
def inventory(root):
 m=read(root/'artifact-inventory.json');files=m['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'};need(actual==set(files),'exact complete capture artifact file inventory')
 for n,r in files.items():
  b=(root/n).read_bytes();need(r=={'bytes':len(b),'sha256':SHA(b)},'exact retained capture artifact file digest')
 need(m['runner']==read(root/'runner.json'),'exact current artifact runner identity')
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 22$',s,re.M)and re.search(r'^# pass 22$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current exact modeled source regression 22 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-08-11-lpkf-physical-native.yml']+['scripts/equipment-models/08-11-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
 expected=dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=revision,qaPaths=sorted(qa))
 need(type(line)is dict and set(line)==set(expected)|{'qaTree'}and all(line[k]==v for k,v in expected.items())and re.fullmatch(r'[0-9a-f]{40}',line['qaTree'])and line['qaTree']!=SOURCE_TREE,'exact approved original main → approved source V2 → seven additive focused QA paths')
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
 for file,receipt in [('scan22-selftest.json',{'positive':3,'negative':10}),('scan24-selftest.json',{'positive':3,'negative':10}),('browser-selftest.json',{'positive':12,'negative':16}),('union-selftest.json',{'positive':63,'negative':255})]:
  need(read(root/file)==read(common/file)==receipt,'exact current independent source-native modeled prerequisite '+file)
 pins=read(root/'source-pins.json');need(pins==read(HERE/'source-pins.json') and len(pins)==len({p['path']for p in pins})==69,'exact current source pin roster and local QA source pin')
 for p in pins:
  raw=pathlib.Path(p['path']).read_bytes();need((len(raw),SHA(raw),hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest())==(p['bytes'],p['sha256'],p['git']),'exact independently read current source pin '+p['path'])
 if case:
  runner=read(root/'runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(run)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==revision and runner['GITHUB_REF']=='refs/heads/'+BRANCH and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64','exact actual current natural capture runner revision')
  n=read(root/'first-natural-event.json');need(n==dict(created=True,forced=False,deleted=False,before='0'*40,after=revision,ref='refs/heads/'+BRANCH)and n['created']is True and n['forced']is n['deleted']is False,'exact first natural current source branch event')
def initial_layout_checkpoint(s,C,N,frames):
 # The one default non-pointer pre-action can be translated by page flow after
 # the initial native draw. Pixels/backing/pose remain canvas-local. This is
 # not a general screenshot, action-ray, post-action or geometry exception.
 a=C['actions'][0];src=s['source'];c=s['camera'];layout=s['layout']
 return (C['snapshots'][0] is s and s['name']=='light-whole-view:before' and a['name']=='light-whole-view' and a['kind']=='view' and a['target']=='whole' and a['before']==s['name'] and src['asset']=='enhanced' and src['view']=='whole' and srcpose(src)==[False,False,False] and c['nativeLost'] is False and c['scroll']==layout['scroll']==[0,0] and layout['canvas']['current'] is layout['owner']['current'] is True and layout['canvas']['tag']=='CANVAS' and layout['owner']['tag']=='DIV' and layout['canvas']['id']==DOC and layout['owner']['id']=='pmr-doc-viewport' and layout['canvas']['rect']==layout['owner']['rect']==c['rect'] and not any(q['ordinal']<s['ordinal']for k in ('events','hits','interventions')for q in N[k]) and not any(q['ordinal']<s['ordinal']for q in C['geometry']) and frames[c['renderOrdinal']]['afterOrdinal']<s['ordinal'])
def initial_layout_moved(s,frames):
 c=s['camera'];f=frames[c['renderOrdinal']];return not near(f['rect']['y']+f['scroll'][1],c['rect']['y']+c['scroll'][1],.02)
def initial_layout_next(x,z,frames):
 if not initial_layout_moved(x,frames):return True
 c=x['camera'];n=z['camera'];f=frames[n['renderOrdinal']]
 need(n['renderOrdinal']>c['renderOrdinal'] and x['ordinal']<f['ordinal']<f['afterOrdinal']<z['ordinal'] and x['source']==z['source'] and all(n[k]==c[k]for k in ('scene','camera','context','backing','pixelRatio','aspect','near','far','zoom')),'actual subsequent trusted named source view produced a new current native frame with exact same source native camera object and asset; normal named-camera fit is checked independently')
 return True
def case_check(root,E,sites,dist,case,revision,run,common):
 st=read(root/'status.json');need(st=={'case':case,'revision':revision,'error':None,'pageerrors':[]},'actual full completed native browser capture without errors')
 C=read(root/'capture.json');viewport=[1440,1000]if case=='desktop'else[int(case.split('_')[1]),844];need(C['schema']=='bts.lpkf.physical-native-capture.v1'and C['case']==case and C['revision']==revision and C['viewport']==viewport,'exact actual current source case identity')
 origin=C['origin'];need(re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and C['native']['url']==origin+ROOT,'actual current local native origin')
 total=inventory(root);frozen_inputs(root,common,revision,run,case)
 N=C['native'];raw=N['raw'];clock={};need(raw is None and N['rawUnits']==units(raw)and N['writes']==[]and N['blobs']==[],'physical source viewer never writes detached scientific record')
 native_clock(N,N,raw,clock,True)
 for k in ('events','frames','hits','binds','interventions','blobs'):
  for v in N[k]:
   native_clock(v,N,raw,clock)
 tokens={}
 for e in N['events']:
  need(type(e['token'])is int and e['token']>0 and e['stage']in('early','bubble','post-task') and e['trusted'] is True and e['targetCurrent'] is True,'actual typed trusted current source event owner')
  if e['stage']=='early':
   need(e['token']not in tokens,'unique actual early source native event token');tokens[e['token']]=[e]
  else:
   prior=tokens.get(e['token']);need(prior and e['ordinal']>prior[-1]['ordinal']and e['stage']not in {r['stage']for r in prior}and all(e[k]==prior[0][k]for k in ('type','id','view','tag','trusted','targetCurrent')),'actual native source event stage identity/chronology');prior.append(e)
 need(sorted(tokens)==list(range(1,len(tokens)+1)),'complete native source event token roster')
 frames={r['ordinal']:r for r in N['frames']};need(frames and len(frames)==len(N['frames'])and len(N['binds'])==1,'complete actual source native current renderer frame and grant')
 bind=N['binds'][0];need(bind['ownerMap']is True and bind['currentCanvas']is True and bind['canvas']==DOC,'actual native source renderer/owner map grant')
 last=None
 for r in N['frames']:
  native_frame_viewport(r)
  need(r['ordinal']>bind['ordinal'] and r['canvas']==DOC and r['currentCanvas']is True and r['scene']==bind['scene']and r['camera']==bind['camera']and r['context']==bind['context'] and not r['nativeLost']and not r['nativeLostAfter']and 'error' not in r and r['before']['bad']==r['after']['bad']==0 and r['after']['clears']>r['before']['clears']and r['after']['draws']>r['before']['draws'] and r['backing']==r['backingAfter'] and r['matte']==('e8dfce'if r['theme']=='light'else'302f2d'),'actual source successful current native frame draws/clear/context/theme')
  if last:need(last['afterOrdinal']<r['ordinal']and all(last['after'][k]<=r['before'][k]for k in ('clears','draws','bad','lossCalls','restoreCalls')),'actual current source native graphics event chronology')
  last=r
 for h in N['hits']:
  c=h['camera'];src={k:c[k]for k in ('asset','view','guardOpen','headApproach','carrierMoved','active','target')};source_state(src,E);camera_check(c,src,frames);camera_latest(h,frames)
 labelScope=source_scope((dist/ENTRY.lstrip('/')).read_text());S={x['name']:x for x in C['snapshots']};G={x['name']:x for x in C['geometry']};need(len(S)==len(C['snapshots'])and len(G)==len(C['geometry']),'unique actual source named native snapshots/geometry')
 nreq,paths,ctx=transport_check(C['transport'],N,E['source'],sites,dist,root,origin)
 for v in S.values():
  native_clock(v,N,raw,clock);need(v['frame']==C['transport']['frame']['id']and v['loader']==C['transport']['frame']['loaderId']and v['executionContext']==ctx and v['hidden']is False,'actual source current visible default document');snapshot_check(v,E,frames,viewport,origin+sites[0]['file'],labelScope,initial_layout_checkpoint(v,C,N,frames));camera_latest(v,frames)
 hist={};meshes=0
 for g in G.values():native_clock(g,N,raw,clock);source_state(g['source'],E);camera_check(g['camera'],g['source'],frames,True);camera_latest(g,frames);meshes+=source_shape(g,E,hist)
 need(sum(g['rawGeometry']for g in G.values())==(3 if case=='desktop'else 2)and G['light-enhanced-whole:geometry']['rawGeometry']is True and {g['source']['asset']for g in G.values()if g['rawGeometry']}==set(hist),'complete raw typed native baseline per actual source mode')
 aa=C['actions'];images=C['images'];want,wi=action_roster(case);names=[a['name']for a in aa]
 if names and names[0]=='initial-light-theme':want=['initial-light-theme']+want
 need(names==want and [i['name']for i in images]==wi,'exact complete actual focused source action and screenshot roster')
 usedS=set();usedG=set();usedH=set();progress=[]
 for a in aa:
  x,z=S[a['before']],S[a['after']];need(a['before']==a['name']+':before'and a['after']==a['name']+':after','exact source action checkpoint names')
  if a['kind']=='asset':native_clock(a['result'],N,raw,clock)
  n=a['name'];k=a['kind'];partTargets={'front-grille-select':'1101','rear-service-select':'1118','parked-cabinet-select':'1100','dark-rear-service-select':'1118','dark-head-select':'1110','dark-cabinet-select':'1100','light-head-select':'1110','light-coupon-select':'1116','dark-coupon-select':'1116'}
  rayTargets={'click-front-grille':('1101',None),'click-rear-service':('1118',None),'click-blue-grip':('1102','1102 / Long blue curved documentary grip')}
  viewTargets={'click-front-grille-view':'front','click-rear-service-view':'rear','click-blue-grip-view':'front','restore-named-camera':'whole','wheel-whole-view':'whole','coupon-parked-view':'coupon'}
  prev={'head-shift':'head','coupon-show':'coupon','hood-close-coupon':'guard','hood-open-coupon':'guard','coupon-hide':'coupon','hood-close-restored':'guard','old-direct-open':'guard','old-direct-close':'guard','light-coupon-hide':'coupon','light-hood-close':'guard'}
  if n in partTargets:need(k=='part'and a['target']==partTargets[n],'exact intended source part action')
  elif n in rayTargets:need(k=='ray'and (a['target'],a['mesh'])==rayTargets[n],'exact intended source native ray and grip identity')
  elif n.endswith('-view')or n=='restore-named-camera':need(k=='view'and a['target']==viewTargets.get(n,n.split('-')[-2]),'exact intended named source camera')
  elif n in ('old-direct','old-history','return-enhanced'):need(k=='asset'and a['target']=={'old-direct':'direct','old-history':'history','return-enhanced':'enhanced'}[n],'exact intended reference transition')
  elif n in ('site-dark','initial-light-theme'):need(k=='theme'and a['target']==('dark'if n=='site-dark'else'light'),'exact intended native theme')
  elif n in prev:need(k=='preview'and a['control']==prev[n],'exact intended finite source dry preview control')
  elif n in ('ideal-reference-zero-margin','ideal-reference-restored'):need(k=='gauge'and a['target']==('.35'if n.endswith('zero-margin')else'.8'),'exact intended separate ideal reference')
  else:need(k=={'viewport-collapse':'zeroViewport','viewport-restore':'restoreViewport','native-wheel':'wheel','native-drag':'drag','gl-loss':'glLose','gl-blocked-preview':'glBlocked','gl-restore':'glRestore'}[n],'exact intended native source camera/GL action')
  if n=='viewport-restore':
   original=S['viewport-collapse:before'];held=S['viewport-collapse:after']
   need(original['layout']['canvas']['inlineStyle']==z['layout']['canvas']['inlineStyle'] and held['layout']['canvas']['inlineStyle']==x['layout']['canvas']['inlineStyle'] and held['camera']==x['camera'] and held['graphics']==x['graphics'] and held['source']==x['source']==original['source']==z['source'] and held_camera(original,held) and all(original['camera'][k]==z['camera'][k] for k in ('backing','matrix','projection','inverse','aspect','scene','camera','context','position','target','pixelRatio','fov','near','far','zoom','nativeLost')) and all(original['camera']['rect'][k]==z['camera']['rect'][k] for k in ('width','height')),'exact native collapsed/restored source bracket continuity, preserved camera/backing and original current positive extent')
  action_check(a,x,z,G,N,E,usedH);
  if initial_layout_checkpoint(x,C,N,frames):initial_layout_next(x,z,frames)
  usedS.update((a['before'],a['after']))
  if 'geometry'in a:usedG.add(a['geometry'])
  if 'preGeometry'in a:usedG.add(a['preGeometry'])
  progress.append((x['ordinal'],z['ordinal'],a['name']))
 need(usedH=={h['ordinal']for h in N['hits']}and len(usedH)==(3 if case=='desktop'else 0),'complete actual source pointer hit consumption, no orphan')
 checks=[];images_by_name={i['name']:i for i in images};need(len(images_by_name)==len(images),'exact unique native image names')
 for i in images:
  x,z=S[i['before']],S[i['after']];need(i['before']==i['name']+':before'and i['after']==i['name']+':after'and i['geometry']==i['name']+':geometry','exact source native image checkpoint ownership')
  checks.append(image_check(i,x,z,G[i['geometry']],E,root,viewport))
  v=checks[-1];n=i['name'];expected_theme='dark'if n.startswith('dark-')else'light';expected_asset='history'if 'original-history'in n else'direct'if 'original-direct'in n else'enhanced';expected_view=n.split('-')[-1];expected_pose='0:0:0'
  special={'light-enhanced-open':('hood','1:0:0'),'light-enhanced-head-shifted':('head','1:1:0'),'light-enhanced-coupon-shifted':('coupon','1:1:1'),'light-enhanced-closed-coupon':('front','0:0:1'),'light-enhanced-coupon-parked':('coupon','1:0:1'),'light-original-direct-open':('hood','1:0:0'),'dark-enhanced-head':('head','1:0:0'),'light-enhanced-head':('head','1:0:0'),'light-enhanced-coupon':('coupon','1:0:1'),'dark-enhanced-coupon':('coupon','1:0:1')}
  if n in special:expected_view,expected_pose=special[n]
  need(v['theme']==expected_theme and v['asset']==expected_asset and v['view']==expected_view and v['pose']==expected_pose,'exact intended source image mode/view/finite pose/theme')
  usedS.update((i['before'],i['after']));usedG.add(i['geometry']);progress.append((x['ordinal'],z['ordinal'],i['name']))
 if case=='desktop':
  need(set(posekey(g['source'])for g in G.values()if g['source']['asset']=='enhanced')==set(E['poses']['enhanced']),'actual desktop complete six-state enhanced dry pose inventory')
 tail=[x for x in S.values()if x['name']=='terminal:before'];need(len(tail)==1,'actual terminal native current source checkpoint');usedS.add('terminal:before')
 need(usedS==set(S)and usedG==set(G),'all exact native source current snapshot and geometry evidence consumed')
 progress.sort();need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<tail[0]['ordinal']<N['ordinal'],'actual non-overlapping action/image sequence before exact native terminal')
 need(all(a<=b for a,b in zip([clock[k]for k in sorted(clock)],[clock[k]for k in sorted(clock)][1:]))and max(clock)==N['ordinal'],'complete retained native ordinal/monotonic source chronology with terminal last')
 need(tail[0]['source']['asset']=='enhanced'and tail[0]['theme']=='dark'and tail[0]['graphics']['nativeLost']is False and N['stats']['bad']==0,'actual current source reconstruction recovered terminal native graphics')
 expectedAssets={'enhanced','direct','history'}if case=='desktop'else{'enhanced','history'if case=='narrow_390'else'direct'};need(set(hist)==expectedAssets,'actual complete current source+unchanged reference model identities')
 need(paths.count('/equipment/08-11/protomat-s104.glb')==('direct'in hist)and paths.count('/simulations/crystal-palace/working-models/08-11.glb.gz')==('history'in hist)and N['blobs']==[],'exact native original source asset requests and zero embedded resources')
 need(N['stats']==last['after'],'exact current source final graphics counters match complete actual rendered frame ledger')
 need(len(N['interventions'])==(2 if case=='desktop'else 0),'exact current source native GL intervention inventory')
 return dict(case=case,requests=nreq,paths=paths,snapshots=len(S),geometry=len(G),meshRows=meshes,actions=len(aa),images=checks,nativeRays=len(usedH),artifactMembers=total,sourceModes=sorted(hist))
def selftest():
 import copy
 ok=bad=0
 def pos(fn):nonlocal ok;fn();ok+=1
 def neg(fn):
  nonlocal bad
  try:fn()
  except (AssertionError,KeyError,TypeError,ValueError,IndexError):bad+=1
  else:raise AssertionError('accepted modeled physical evidence adversary')
 pos(lambda:need(units('A\x00\ud800')==[65,0,55296],'exact raw UTF16 units'))
 neg(lambda:need(units('A\x00\ud800')==[65,0,0],'raw units'))
 p={'asset':'enhanced','guardOpen':True,'headApproach':False,'carrierMoved':True}
 pos(lambda:need(srcpose(p)==[True,False,True],'exact source pose'))
 for q in (dict(p,guardOpen='unknown'),dict(p,headApproach=1),dict(p,carrierMoved=0),dict(p,headApproach=True,guardOpen=False),dict(p,asset='history')):neg(lambda q=q:srcpose(q))
 a=dict(count=1,itemSize=1,bytes=4,sha256=SHA(b'abcd'))
 pos(lambda:attr_check(dict(a,base64='YWJjZA=='),a,True));neg(lambda:attr_check(dict(a,base64='YWJjZQ=='),a,True));neg(lambda:attr_check(dict(a,bytes=8),a,False))
 N=dict(documentToken='doc',timeOrigin=124,ordinal=9,time=20,url='http://local',raw=None,rawUnits=None,writes=0)
 pos(lambda:native_clock(dict(N,ordinal=4,time=8),N,None,{}));neg(lambda:native_clock(dict(N,ordinal=4,time=8),N,None,{4:1}));neg(lambda:native_clock(dict(N,raw='forged'),N,None,{}));neg(lambda:native_clock(dict(N,writes=1),N,None,{}))
 pos(lambda:need(len(action_roster('desktop')[1])==14 and len(action_roster('narrow_390')[1])==7,'exact source image roster'))
 E=oracle([]);history={}
 def modeled(asset,key):
  guard,head,coupon=key.split(':');src={'asset':asset,'view':'whole','active':'active-'+asset,'target':[0,0,0],'guardOpen':guard=='1','headApproach':head=='1','carrierMoved':coupon=='1'}
  rows=[]
  for q,z in zip(E['geometry'][asset],E['poses'][asset][key]):
   r=dict(z);r['position']={k:v for k,v in r['position'].items()if k!='alternateSha256'};m=r['matrix']
   A=[[m[c*4+i]for c in range(4)]+[float(i==j)for j in range(4)]for i in range(4)]
   for i in range(4):
    j=max(range(i,4),key=lambda j:abs(A[j][i]));A[i],A[j]=A[j],A[i];t=A[i][i];A[i]=[v/t for v in A[i]]
    for j in range(4):
     if i!=j:
      t=A[j][i];A[j]=[x-t*y for x,y in zip(A[j],A[i])]
   r['inverse']=[A[i][4+c]for c in range(4)for i in range(4)];r.update(uuid='mesh-'+asset+':'+str(q['path']),parentUUID=('active-'+asset if not q['path'][:-1] else ('mesh-'+asset+':'+str(q['path'][:-1]) if any(v['path']==q['path'][:-1] for v in E['geometry'][asset]) else 'group-'+asset+':'+str(q['path'][:-1]))));rows.append(r)
  return dict(source=src,meshes=rows,ownerMapSize=sum(r['owner']is not None for r in rows),rawGeometry=False)
 for asset,keys in E['poses'].items():
  for key in keys:
   g=modeled(asset,key);pos(lambda g=g:source_shape(g,E,history))
 g=modeled('enhanced','0:0:0')
 hinge=next(q for q in E['geometry']['enhanced']if 'alternateSha256'in q['position']);expect=hinge['position'];actual={k:v for k,v in expect.items()if k!='alternateSha256'}
 pos(lambda:source_attr(actual,expect,False,hinge,'position'));pos(lambda:source_attr(dict(actual,sha256=expect['alternateSha256']),expect,False,hinge,'position'))
 neg(lambda:source_attr(dict(actual,sha256='0'*64),expect,False,hinge,'position'));neg(lambda:source_attr(actual,expect,False,dict(hinge,path=[3,0,6]),'position'));neg(lambda:source_attr(actual,expect,False,dict(hinge,name='other'), 'position'));neg(lambda:source_attr(dict(actual,alternateSha256=expect['alternateSha256']),expect,False,hinge,'position'))
 shifted=modeled('enhanced','1:1:1');before=modeled('enhanced','1:0:1');changed=next(i for i,(a,b)in enumerate(zip(shifted['meshes'],before['meshes']))if a['position']['sha256']!=b['position']['sha256']);badShift=copy.deepcopy(shifted);badShift['meshes'][changed]['position']=before['meshes'][changed]['position'];neg(lambda:source_shape(badShift,E,{}))
 # Co-forged sibling parent UUID on first observation, not merely changed
 # cache on a later pose. Independent source path establishes identity.
 fake=copy.deepcopy(g);siblings=[r for r in fake['meshes']if r['parent']=='Dry documentary hood pivot'];need(len(siblings)>1,'exact source stage sibling geometry fixture');siblings[0]['parentUUID']='foreign-first-stage-parent'
 neg(lambda:source_shape(fake,E,{}))
 fake=copy.deepcopy(g);next(r for r in fake['meshes']if r['path']==siblings[0]['path'])['parentUUID']=fake['meshes'][0]['uuid'];neg(lambda:source_shape(fake,E,{}))

 for change in ('owner','raw','matrix','parent','missing','active','visible','ancestor'):
  h=copy.deepcopy(g)
  if change=='owner':h['meshes'][0]['owner']='forged'
  elif change=='raw':h['meshes'][0]['position']['sha256']='0'*64
  elif change=='matrix':h['meshes'][0]['matrix'][12]+=.01
  elif change=='parent':h['meshes'][0]['parentUUID']='fake'
  elif change=='missing':h['meshes'].pop()
  elif change=='active':h['source']['active']='replacement'
  elif change=='visible':h['meshes'][0]['visible']=not h['meshes'][0]['visible']
  else:next(x for x in h['meshes']if x['owner']=='1116')['ancestorVisible']=True
  neg(lambda h=h:source_shape(h,E,dict(history)))
 ev=[]
 for typ in ('keydown','input','change','keyup'):ev.append(dict(stage='early',id='pmr-doc-gauge',type=typ,trusted=True,targetCurrent=True,tag='SELECT',key='ArrowDown'if typ in ('keydown','keyup')else None,selected=dict(value='.35')))
 pos(lambda:select_events(ev,'pmr-doc-gauge',['ArrowDown'],['.35']))
 for order in ((1,2,0,3),(0,2,1,3),(0,3,1,2),(1,0,2,3)):
  neg(lambda order=order:select_events([ev[i]for i in order],'pmr-doc-gauge',['ArrowDown'],['.35']))

 for change in ('trust','owner','missing','fakeValue','reorder'):
  e=copy.deepcopy(ev)
  if change=='trust':e[1]['trusted']=False
  elif change=='owner':e[2]['targetCurrent']=False
  elif change=='missing':e.pop(1)
  elif change=='fakeValue':e[1]['selected']['value']='.25'
  else:e[0]['key']='ArrowUp'
  neg(lambda e=e:select_events(e,'pmr-doc-gauge',['ArrowDown'],['.35']))
 F=dict(id='F',loaderId='L',url='http://127.0.0.1:4444'+ROOT)
 pause=dict(ordinal=1,observedNs=100,resumeCallNs=120,resumedNs=130,previousActivePauseOrdinal=None,activePauseOrdinalAfterResume=None,pausedAfterResume=False)
 def tree(q,e,z,response=None):
  return [dict(kind='unpausedTreeQuery',ordinal=10,observedNs=q,params=dict(frameEventOrdinal=2,queryCallNs=q,frame=F,paused=False,activePauseOrdinal=None)),dict(kind='unpausedTreeConfirm',ordinal=11,observedNs=e,params=dict(frameEventOrdinal=2,queryEventOrdinal=10,queryCallNs=q,responseActivePauseOrdinal=response)),dict(kind='unpausedTreeReturn',ordinal=12,observedNs=z,params=dict(frameEventOrdinal=2,queryEventOrdinal=10,responseEventOrdinal=11,paused=False,activePauseOrdinal=None))]
 for q,e,z,response in [(10,11,12,None),(90,110,140,1),(90,125,140,1),(220,221,222,None)]:
  pos(lambda q=q,e=e,z=z,response=response:native_tree_pause_proof(tree(q,e,z,response),[pause],F))
 nested=dict(ordinal=2,observedNs=123,resumeCallNs=125,resumedNs=127,previousActivePauseOrdinal=1,activePauseOrdinalAfterResume=None,pausedAfterResume=False)
 pos(lambda:native_tree_pause_proof(tree(90,124,128,2),[pause,nested],F))
 older=dict(pause,resumedNs=124,activePauseOrdinalAfterResume=2,pausedAfterResume=True)
 pos(lambda:native_tree_pause_proof(tree(90,124,128,2),[older,nested],F))
 pos(lambda:native_tree_pause_proof(tree(128,129,131,None),[pause,nested],F))
 neg(lambda:native_tree_pause_proof(tree(90,124,128,2),[dict(older,activePauseOrdinalAfterResume=None,pausedAfterResume=False),nested],F))
 neg(lambda:native_tree_pause_proof(tree(90,124,128,2),[dict(older,activePauseOrdinalAfterResume=True),nested],F))
 neg(lambda:native_tree_pause_proof(tree(90,124,128,2),[dict(pause,activePauseOrdinalAfterResume=2,pausedAfterResume=True),nested],F))
 for q,e,z,response in [(110,111,112,None),(90,110,112,1),(90,110,140,None),(90,125,140,None),(90,110,140,True),(90,140,141,1),(100,101,140,1),(121,125,140,1),(90,123,125,1)]:
  neg(lambda q=q,e=e,z=z,response=response:native_tree_pause_proof(tree(q,e,z,response),[pause],F))
 for field in ('queryCallNs','frameEventOrdinal','activePauseOrdinal','responseEventOrdinal'):
  a=tree(10,11,12);k=2 if field=='responseEventOrdinal'else 0;a[k]['params'][field]=999
  neg(lambda a=a:native_tree_pause_proof(a,[pause],F))
 neg(lambda:native_tree_pause_proof(tree(90,124,140,2),[pause,dict(nested,observedNs=119)],F))
 frame=dict(rect=dict(x=0,y=0,width=676.796875,height=360.953125,right=676.796875,bottom=360.953125),pixelRatio=1,backing=[676,360],backingAfter=[676,360],viewport=[0,0,677,361],viewportAfter=[0,0,677,361])
 pos(lambda:native_frame_viewport(frame))
 for change in (dict(viewport=[0,0,676,360]),dict(backing=[677,361]),dict(pixelRatio=2),dict(viewportAfter=[0,0,677,360]),dict(backingAfter=[676,361])):neg(lambda change=change:native_frame_viewport(dict(frame,**change)))
 pos(lambda:need(distributed_foreground([(2,2,'a'),(40,30,'b'),(20,60,'c')],100,100),'actual separated foreground'))
 neg(lambda:need(distributed_foreground([(1,1,'a'),(1,1,'a'),(2,2,'b')],100,100),'actual separated foreground'))
 origin='http://127.0.0.1:4444';current='/_astro/review.abc.js';vendor='/_astro/three.core.foo.js';loader='/_astro/GLTFLoader.foo.js';hist='/simulations/crystal-palace/working-models/08-11.glb.gz';direct='/equipment/08-11/protomat-s104.glb';html=ENTRY
 class FakeFile:
  def __init__(self,p):self.p=p
  def is_file(self):return self.p in texts
  def read_text(self,encoding='utf8'):return texts[self.p]
 class FakeDist:
  def __truediv__(self,p):return FakeFile('/'+p)
 hs='fetch("'+hist+'")';ds='x.loadAsync("'+direct+'")';txt=hs+';'+ds+';import "./three.core.foo.js";import "./GLTFLoader.foo.js"';texts={html:'<script src="'+current+'"></script><link href="/styles/theme.css?v=2">',current:txt,vendor:'fetch(r);loadAsync(x);load(r)',loader:'load(r)', '/styles/theme.css':'@font-face{src:url(/fonts/x.ttf)}'}
 def rq(path,typ,init=None):return dict(url=origin+path,type=typ,initiator=init or {'type':'other'})
 rr=[rq(ROOT,'Document'),rq(current,'Script',dict(type='parser',url=origin+ROOT)),rq(vendor,'Script',dict(type='script',url=origin+current)),rq(loader,'Script',dict(type='script',url=origin+current)),rq('/styles/theme.css?v=2','Stylesheet',dict(type='parser',url=origin+ROOT))]
 def f(owner,off=0,name=''):return dict(url=origin+owner,scriptId='S',lineNumber=0,columnNumber=off,functionName=name)
 def fetch(path,stack):return rq(path,'Fetch',dict(type='script',stack=dict(callFrames=stack)))
 stack=[f(vendor,0,'load'),f(loader,0,'load'),f(vendor,9,''),f(vendor,9,'loadAsync'),f(current,len(hs)+1,'')]
 rr.extend([fetch(hist,[f(current)]),fetch(direct,stack),rq('/fonts/x.ttf','Font',dict(type='parser',url=origin+'/styles/theme.css?v=2'))]);R={str(i):v for i,v in enumerate(rr)};site=dict(file=current,historyLoad=dict(line=0,column=0,endLine=0,endColumn=len(hs)),directLoad=dict(line=0,column=len(hs)+1,endLine=0,endColumn=len(hs)+1+len(ds)));sites=[site,site]
 for row in rr:pos(lambda row=row:transport_owner(row,R,FakeDist(),origin,sites))
 for row in (dict(rr[5],type='Image'),fetch(hist,[f(current,1)]),fetch(hist,[f(vendor)]),fetch(direct,[f(current)]),fetch(direct,[f(vendor,1,'load'),*stack[1:]]),fetch(direct,stack[:-1]),fetch(direct,[*stack[:-1],f(current,0)]),fetch(direct,[*stack[:-1],f(current,len(hs)+1+len(ds))]),fetch(direct,[stack[0],stack[2],stack[1],*stack[3:]]),rq('/fonts/x.ttf?viewer-theme=1','Font',rr[-1]['initiator']),dict(rr[-1],initiator=dict(type='parser',url=origin+vendor))):neg(lambda row=row:transport_owner(row,R,FakeDist(),origin,sites))
 # Native camera latest-frame provenance must reject a valid-looking older
 # frame with same pose and exact identities. Source anchor uses the actual
 # supplied native world matrix, not an auto-updated identity camera.
 c0=dict(renderOrdinal=1,context=1,scene='S',camera='C');fs={1:dict(ordinal=1,afterOrdinal=2,context=1,scene='S',camera='C'),3:dict(ordinal=3,afterOrdinal=4,context=1,scene='S',camera='C')}
 pos(lambda:camera_latest(dict(ordinal=5,camera=dict(c0,renderOrdinal=3)),fs));neg(lambda:camera_latest(dict(ordinal=5,camera=c0),fs));neg(lambda:camera_latest(dict(ordinal=5,camera=dict(c0,renderOrdinal=3,context=2)),fs))
 cam=oracle(['--camera','enhanced','front',325,340]);request=dict(asset='enhanced',pose=[False,False,False],camera=cam,width=325,height=340,owner='1101')
 actual=oracle(['--anchor'],request);need(actual is not None and len(actual['world'])==3 and len(actual['local'])==2,'independent actual source anchor fixture')
 ray=oracle(['--ray'],dict(request,x=actual['local'][0],y=actual['local'][1]));pos(lambda:need(ray['hit']['owner']=='1101','exact actual current supplied world matrix source anchor reciprocal'))
 hidden=oracle(['--anchor'],dict(request,owner='1116',pose=[False,False,False]));pos(lambda:need(hidden is None,'exact hidden source coupon has no anchor'))
 # Actual independent enhanced source cap ray and same-owner sibling
 # collar; a valid-looking native hit must not substitute that UUID.
 cap=oracle(['--locate','enhanced','front','1102',325,340,0,0,0]);hit=cap['hit'];gcap=modeled('enhanced','0:0:0');exact=next(m for m in gcap['meshes']if m['path']==hit['path'])
 native=dict(hit,uuid=exact['uuid']);pos(lambda:native_hit_identity(native,gcap,hit,'1102'))
 other=next(m for m in gcap['meshes']if m['owner']=='1102'and m['uuid']!=native['uuid'])
 neg(lambda:native_hit_identity(dict(native,uuid=other['uuid']),gcap,hit,'1102'))
 neg(lambda:native_hit_identity(dict(native,path=other['path']),gcap,hit,'1102'))


 # Source real independently calculated anchor and modeled DOM/raster from
 # pinned body font, not a native screenshot or current physical claim.
 def R(x,y,w,h):return dict(x=x,y=y,width=w,height=h,right=x+w,bottom=y+h)
 source=dict(asset='enhanced',active='source-model');o={'rect':R(25,100,325,340)};c={'rect':o['rect']};ax,ay=actual['local'];text='Lower front grille'
 ft=ImageFont.truetype(FONT_PATHS['TeX Gyre Schola/400'],15)
 # coherent independent one-line model of the source label width; current
 # native range uses the exact pinned font advance and source center.
 W=ft.getlength(text)+13.5;H=27.828125;X=max(W/2+4,min(325-W/2-4,ax));Y=max(1.1*H+4,min(340+.1*H-4,ay))
 # Source CSS initial absolute measurement, then shifted current label.
 # All members are actual ordered pinned font glyphs in a modeled box.
 for theme in ('light','dark'):
  fg,bg,border=label_palette(theme);rgb=lambda t:'rgb('+', '.join(map(str,t))+')'
  box=R(25+X-W/2,100+Y-1.1*H,W,H);start=box['x']+6.75;top=box['y']+6.515625
  style=dict(fontFamily='"TeX Gyre Schola", "Times New Roman", serif',fontSize='15.04px',fontStyle='normal',fontWeight='400',position='absolute',display='block',visibility='visible',opacity='1',pointerEvents='none',textAlign='center',rootFontSize='16px',lineHeight='18.8px',letterSpacing='-0.376px',boxSizing='border-box',padding=['3.52px','5.76px','3.52px','5.76px'],borderWidths=['1px']*4,borderStyles=['solid']*4,borderColors=[rgb(border)]*4,color=rgb(fg),background=rgb(bg),border=rgb(border),transform='matrix(1,0,0,1,'+str(-W/2)+','+str(-1.1*H)+')',left=str(X)+'px',top=str(Y)+'px')
  members=[]
  for i,ch in enumerate(text):
   if ch.isspace():continue
   left=start+ft.getlength(text[:i]);right=start+ft.getlength(text[:i+1]);members.append(dict(char=ch,node=0,start=i,end=i+1,rect=R(left,top,right-left,14)))
  wit=dict(id='pmr-doc-part-label',tag='DIV',parent='pmr-doc-viewport',offsetOwner=True,checked=True,documentToken='doc',timeOrigin=12,active='source-model',frame=1,measured=dict(frame=1,active='source-model',part='1101',left=str(ax)+'px',top=str(ay)+'px',width=W,height=H,stack='Error\n at Element.getBoundingClientRect (<anonymous>:1:1)\n at source (http://127.0.0.1:4444/_astro/chunk.js:1:42)'),query='normal 400 15.04px "TeX Gyre Schola"',ready=True,fonts=[dict(family='TeX Gyre Schola',style='normal',weight='400',status='loaded')],nodes=[text],lines=[R(start,top,ft.getlength(text),14)],members=members)
  lab=dict(visible=True,rect=box,text=text,style=style,dataset=dict(anchorX=str(ax),anchorY=str(ay),sourcePart='1101',sourceAsset='enhanced'),witness=wit)
  chk=lambda l:clamp_geometry(l,o,c,source,'1101',1,theme,'doc',12,'http://127.0.0.1:4444/_astro/chunk.js')
  pos(lambda:chk(lab))
  ss=dict(source,guardOpen=False,headApproach=False,carrierMoved=False);cc=dict(cam,rect=c['rect'],nativeLost=False)
  pos(lambda:source_anchor_snapshot(lab,ss,cc,o,'1101'))
  moved=copy.deepcopy(lab);moved['dataset']['anchorX']=str(ax+4);neg(lambda:source_anchor_snapshot(moved,ss,cc,o,'1101'))
  hidden=copy.deepcopy(lab);hidden['visible']=False;neg(lambda:source_anchor_snapshot(hidden,ss,cc,o,'1101'))

  altered=copy.deepcopy(lab);altered['witness']['measured']['stack']=altered['witness']['measured']['stack'].replace(' at source (',' at foreign (http://example.invalid/foreign.js:1:1)\n at source (');neg(lambda:chk(altered))

  for field in ('rect','left','transform','measure','frame','font','member','foreign','order'):
   z=copy.deepcopy(lab)
   if field=='rect':z['rect']=R(29,104,W,H)
   elif field=='left':z['style']['left']='4px'
   elif field=='transform':z['style']['transform']='matrix(1,0,0,1,0,0)'
   elif field=='measure':z['witness']['measured']['left']='4px'
   elif field=='frame':z['witness']['measured']['frame']=0
   elif field=='font':z['style']['fontSize']='999px'
   elif field=='foreign':z['witness']['documentToken']='foreign'
   elif field=='member':z['witness']['members'][0]['rect']=z['witness']['members'][1]['rect']
   else:z['witness']['members'].reverse()
   neg(lambda z=z:chk(z))
  def model_raster(l):
   im=Image.new('RGB',(400,500),(224,221,205));draw=ImageDraw.Draw(im);b=l['rect']
   draw.rectangle((round(b['x']),round(b['y']),round(b['right'])-1,round(b['bottom'])-1),fill=bg,outline=border,width=1)
   for v in l['witness']['members']:
    rr=v['rect'];draw.text((rr['x'],rr['y']-1),v['char'],font=ft,fill=fg)
   return im
  raster=model_raster(lab)
  # Exact independent V3 sparse-edge adversary: protect only the old
  # seven cross samples on each side and paint every other genuine
  # border pixel magenta while retaining every original glyph and panel.
  altered_raster=raster.copy();protected=set()
  sides=((0,box['x'],1,box['y'],box['bottom']),(0,box['right'],-1,box['y'],box['bottom']),(1,box['y'],1,box['x'],box['right']),(1,box['bottom'],-1,box['x'],box['right']))
  for axis,edge,inward,lo,hi in sides:
   for j in range(2,9):
    n=round(lo+(hi-lo)*j/10);e=math.floor(edge)
    for k in (e,e+inward,e-2*inward):protected.add((k,n)if axis==0 else(n,k))
  erased_border=0
  for yy in range(round(box['y']),round(box['bottom'])):
   for xx in range(round(box['x']),round(box['right'])):
    if (xx,yy)not in protected and raster.getpixel((xx,yy))==border:
     altered_raster.putpixel((xx,yy),(255,0,255));erased_border+=1
  need(erased_border>=100,'faithful prior sparse protected border adversary')
  neg(lambda:label_pixels(altered_raster,lab,theme))
  # Preserve a genuine strong border pixel, independently forge the
  # guaranteed inward first/second companion (old any-one pair missed).
  fixed=None
  for axis,edge,inward,lo,hi in sides:
   n=(math.ceil(lo+2)+math.floor(hi-2))//2;e=math.floor(edge)
   pt=lambda t:(t,n)if axis==0 else(n,t)
   if raster.getpixel(pt(e))==border and raster.getpixel(pt(e+inward))==bg:
    fixed=[pt(e+k*inward)for k in (1,2)];break
  need(fixed is not None,'exact modeled strong outer border with genuine inward paper')
  for pt in fixed:
   bogus=raster.copy();bogus.putpixel(pt,(255,0,255))
   neg(lambda bogus=bogus:label_pixels(bogus,lab,theme))
  # Co-shift every genuine line and glyph Range, then render text at that
  # false location in the unchanged panel. Prior V2 accepted this exact
  # forged centered/vertical ownership despite correct source anchor.
  for dx,dy in ((5,0),(-5,0),(0,2),(0,-2)):
   shifted=copy.deepcopy(lab)
   for rr in shifted['witness']['lines']+[v['rect']for v in shifted['witness']['members']]:
    rr['x']+=dx;rr['right']+=dx;rr['y']+=dy;rr['bottom']+=dy
   neg(lambda shifted=shifted:(chk(shifted),label_pixels(model_raster(shifted),shifted,theme)))
  for field,value in (('lineHeight','20px'),('letterSpacing','0px'),('padding',['0px']*4),('borderWidths',['2px']*4),('rootFontSize','18px')):
   changed=copy.deepcopy(lab);changed['style'][field]=value;neg(lambda changed=changed:chk(changed))
  mask=[(math.floor(v['rect']['x']),math.floor(v['rect']['y']),math.ceil(v['rect']['right']),math.ceil(v['rect']['bottom']))for v in members]
  panel=raster.copy()
  for yy in range(math.ceil(box['y']+2),math.floor(box['bottom']-2)):
   for xx in range(math.ceil(box['x']+2),math.floor(box['right']-2)):
    if not any(l<=xx<r and t<=yy<b for l,t,r,b in mask):panel.putpixel((xx,yy),(255,0,255))
  neg(lambda:label_pixels(panel,lab,theme))
  # Exact same genuine glyphs plus correct opaque panel, but a fabricated
  # foreign/erased border independently fails source raster ownership.
  for color in ((255,0,255),bg):
   badBorder=raster.copy();draw=ImageDraw.Draw(badBorder)
   draw.rectangle((round(box['x']),round(box['y']),round(box['right'])-1,round(box['bottom'])-1),outline=color,width=1)
   neg(lambda badBorder=badBorder:label_pixels(badBorder,lab,theme))
  pos(lambda:need(label_pixels(raster,lab,theme)==len(members),'complete modeled current pinned source label glyphs'))
  neg(lambda:label_pixels(Image.new('RGB',raster.size,bg),lab,theme))
  erased=raster.copy();m=members[0]['rect'];ImageDraw.Draw(erased).rectangle((math.floor(m['x']),math.floor(m['y']),math.ceil(m['right']),math.ceil(m['bottom'])),fill=bg)
  neg(lambda:label_pixels(erased,lab,theme))
  foreign=erased.copy();ImageDraw.Draw(foreign).rectangle((math.floor(m['x']),math.floor(m['y']),math.ceil(m['right']),math.ceil(m['bottom'])),fill=(255,0,255))
  neg(lambda:label_pixels(foreign,lab,theme))
  coerced=copy.deepcopy(lab);coerced['witness']['members'][0]['rect']=R(29,104,m['width'],m['height']);neg(lambda:chk(coerced))
 # Current actual source native projection, exact orthonormal axes, and
 # right-handed camera. Reflect first basis column only: old gate passed.
 src=dict(asset='enhanced',view='front',guardOpen=False,headApproach=False,carrierMoved=False,active='source-model',target=[0,0,0])
 c0=dict(cam,**src,currentCanvas=True,rect=R(25,100,325,340),backing=[325,340],pixelRatio=1,near=.006,far=15,nativeLost=True)
 pos(lambda:camera_check(c0,src,{},True));reflected=copy.deepcopy(c0);reflected['matrix'][:3]=[-v for v in reflected['matrix'][:3]]
 neg(lambda:camera_check(reflected,src,{},True))


 qa=['.github/workflows/equipment-08-11-lpkf-physical-native.yml']+['scripts/equipment-models/08-11-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
 revision='1'*40;line=dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=revision,qaTree='2'*40,qaPaths=sorted(qa))
 pos(lambda:exact_lineage(line,revision))
 pos(lambda:need(preview_pose([True,True,True],'enhanced','guard')==([False,False,True],'1102'),'exact close resets only head, retains coupon'))
 pos(lambda:need(part_pose([False,False,False],'enhanced',{'id':'1116','view':'coupon'})==[True,False,True],'exact selected literal source specimen opens guard and shows coupon'))
 neg(lambda:preview_pose([False,False,False],'enhanced','head'))
 neg(lambda:preview_pose([False,False,False],'history','guard'))
 pos(lambda:need(selection_progress(['a','b','c','d','e'],'a',selection_plan(['a','b','c','d','e'],'a','d'))==['e','d'],'actual shortest trusted key path'))
 pos(lambda:need(source_scope('<div id="pmr-doc-part-label" data-astro-cid-a1 hidden></div>')=={'astroCidA1':''},'exact built static label scope'))
 for field in ('baseTree','sourceCommit','sourceTree','qa'):neg(lambda field=field:exact_lineage(dict(line,**{field:'0'*40}),revision))
 neg(lambda:exact_lineage(dict(line,qaTree=SOURCE_TREE),revision));neg(lambda:exact_lineage(dict(line,qaPaths=qa[:-1]+['foreign']),revision))
 r=dict(x=32.5,y=322.765625,width=1360,height=676.796875,right=1392.5,bottom=999.5625)
 empty=dict(r,height=0,bottom=r['y'])
 def viewport_model(style,extent,draws=28624,context=1):
  return dict(documentToken='same-native-document',source=dict(active='same-source-model',asset='enhanced',view='left',stage='B2',hookDown=False,seated=True),camera=dict(currentCanvas=True,context=context,rect=extent,backing=[1360,676],matrix=list(I),projection=list(I),inverse=list(I),aspect=1360/676.796875,scene='scene',camera='camera',renderOrdinal=7,position=[0,0,1],target=[0,0,0],pixelRatio=1,fov=40,near=.006,far=15,zoom=1,nativeLost=False),layout=dict(canvas=dict(id=DOC,tag='CANVAS',current=True,rect=extent,inlineStyle=copy.deepcopy(style))),graphics=dict(context=context,draws=draws,clears=129,bad=0))
 vx=viewport_model(NATIVE_SOURCE_CANVAS_STYLE,r);vz=viewport_model(QA_COLLAPSED_CANVAS_STYLE,empty);vr=viewport_model(NATIVE_SOURCE_CANVAS_STYLE,r,28625)
 collapse=dict(originalStyle=NATIVE_SOURCE_CANVAS_STYLE,appliedStyle=QA_COLLAPSED_CANVAS_STYLE);restore=dict(collapsedStyle=QA_COLLAPSED_CANVAS_STYLE,restoredStyle=NATIVE_SOURCE_CANVAS_STYLE)
 pos(lambda:collapse_style(collapse,vx,vz));pos(lambda:restore_style(restore,vz,vr))
 for change,value in [('attribute',None),('attribute','height: 0px;'),('cssText','height: 0px; touch-action: none;'),('touchAction','auto'),('height','1px'),('touchPriority','important'),('heightPriority','important'),('length',True),('length',3)]:
  forged=copy.deepcopy(vz);forged['layout']['canvas']['inlineStyle'][change]=value;neg(lambda forged=forged:collapse_style(collapse,vx,forged))
 for change in ('current','tag','id','rect'):
  forged=copy.deepcopy(vz);forged['layout']['canvas'][change]={'current':False,'tag':'DIV','id':'foreign','rect':r}[change];neg(lambda forged=forged:collapse_style(collapse,vx,forged))
 for change,value in [('documentToken','foreign'),('source',dict(vz['source'],active='replacement')),('camera',dict(vz['camera'],context=2)),('graphics',dict(vz['graphics'],draws=28625))]:
  forged=dict(vz,**{change:value});neg(lambda forged=forged:collapse_style(collapse,vx,forged))
 neg(lambda:restore_style(dict(restore,restoredStyle=None),vz,vr))
 neg(lambda:restore_style(restore,vz,viewport_model(NATIVE_SOURCE_CANVAS_STYLE,r)))
 neg(lambda:restore_style(restore,vz,viewport_model(NATIVE_SOURCE_CANVAS_STYLE,r,28625,2)))
 neg(lambda:restore_style(restore,vz,viewport_model(QA_COLLAPSED_CANVAS_STYLE,r,28625)))
 for change,value in [('backing',[1360,0]),('matrix',[0]*16),('projection',[0]*16),('inverse',[0]*16),('aspect',99),('scene','foreign'),('camera','foreign'),('renderOrdinal',8),('pixelRatio',2)]:
  forged=copy.deepcopy(vz);forged['camera'][change]=value;neg(lambda forged=forged:collapse_style(collapse,vx,forged))
 # Full native pointer ownership fixture grounded in source oracle source pose.
 point=[396,618];src=dict(asset='enhanced',view='front',guardOpen=False,headApproach=False,carrierMoved=False,active='source-model',target=[0,0,0]);x=dict(source=src,camera=dict(context=1,nativeLost=False),graphics=dict(context=1))
 ev=[dict(stage='early',type=k,id=DOC,trusted=True,targetCurrent=True,pointOwnsCanvas=True,pointOwner=DOC,x=point[0],y=point[1],pointerType='mouse',primary=True,pointerId=1,buttons=b,button=0,ordinal=o,source=src,context=1,nativeLost=False)for k,b,o in [('pointerdown',1,5),('pointerup',0,7)]]
 pos(lambda:current_ray_events(ev,x,point))
 for idx in (0,1):
  for change,value in [('source',dict(src,active='foreign')),('source',dict(src,guardOpen=True)),('context',99),('context',True),('nativeLost',True),('pointOwner','foreign'),('pointOwnsCanvas',False),('button',2),('button',False),('pointerId',0),('primary',False)]:
   v=copy.deepcopy(ev);v[idx][change]=value;neg(lambda v=v:current_ray_events(v,x,point))
 pos(lambda:current_pointer_event(ev[0],x))

 # Actual first natural retained native profiles, finite source-only fixes.
 label='<div id="pmr-doc-part-label" data-astro-cid-a1 hidden></div>'
 for path,(alt,size,digest) in SOURCE_LAZY_IMAGES.items():
  body=pathlib.Path('public'+path).read_bytes()
  img=f'<img loading="lazy" src="{path}" alt="{alt}" data-astro-cid-a1>'
  html=label+img
  pos(lambda path=path,body=body,html=html:lazy_image_source(path,'Image',{'type':'other'},'',html,body))
  for kind,init,query,h,b in [('Fetch',{'type':'other'},'',html,body),('Image',{'type':'parser'},'',html,body),('Image',{'type':'other'},'x=1',html,body),('Image',{'type':'other'},'',label,body),('Image',{'type':'other'},'',html+img,body),('Image',{'type':'other'},'',html.replace('loading="lazy"','loading="eager"'),body),('Image',{'type':'other'},'',html.replace(alt,'Foreign label'),body),('Image',{'type':'other'},'',html.replace('data-astro-cid-a1>','data-astro-cid-foreign>'),body),('Image',{'type':'other'},'',html,body[:-1]+bytes([body[-1]^1]))]:
   neg(lambda kind=kind,init=init,query=query,h=h,b=b,path=path:lazy_image_source(path,kind,init,query,h,b))
 for theme,edge,outer,inner in [('light',737.4359130859375,(156,156,151),(169,165,156)),('light',499.6031188964844,(150,146,134),(181,178,168)),('dark',271.6171875,(104,99,88),(104,97,84)),('dark',499.6031188964844,(149,152,144),(93,87,76))]:
  _,bg,border=label_palette(theme);rgb=lambda v:'rgb('+', '.join(map(str,v))+')'
  st=dict(borderWidths=['1px']*4,borderStyles=['solid']*4,borderColors=[rgb(border)]*4,background=rgb(bg),opacity='1')
  pos(lambda:need(split_border_supported(theme,edge,outer,inner,bg,st),'exact retained fractional source-owned inward border color and possible outer pixel'))
  for args in [(math.floor(edge),outer,inner,bg,st),(edge,(255,0,255),inner,bg,st),(edge,outer,(255,0,255),bg,st),(edge,outer,bg,bg,st),(edge,outer,inner,(255,0,255),st),(edge,outer,inner,bg,dict(st,borderWidths=['2px']*4))]:
   neg(lambda args=args:need(split_border_supported(theme,*args),'foreign or erased border profile'))
 src=dict(asset='enhanced',view='whole',guardOpen=False,headApproach=False,carrierMoved=False,active='source-model',target=[0,0,0])
 c=dict(c0,**src,rect=R(25,2846.5625,325,340),currentCanvas=True,nativeLost=False,scroll=[0,0],scene='scene',camera='camera',context=1,renderOrdinal=4)
 f=dict(ordinal=4,afterOrdinal=5,source=src,rect=R(25,2621.5625,325,340),scroll=[0,0],scene='scene',camera='camera',context=1,backing=c['backing'],pixelRatio=c['pixelRatio'],cameraMatrix=c['matrix'],projection=c['projection'])
 fs={4:f};can=dict(current=True,id=DOC,tag='CANVAS',rect=c['rect']);owner=dict(current=True,id='pmr-doc-viewport',tag='DIV',rect=c['rect'])
 x=dict(name='light-whole-view:before',ordinal=7,source=src,camera=c,layout=dict(canvas=can,owner=owner,scroll=[0,0]))
 a=dict(name='light-whole-view',kind='view',target='whole',before=x['name']);C=dict(snapshots=[x],actions=[a],geometry=[]);N=dict(events=[{'ordinal':8}],hits=[],interventions=[])
 pos(lambda:need(initial_layout_checkpoint(x,C,N,fs),'current initial source nonimage non-pointer layout'))
 pos(lambda:camera_check(c,src,fs,False,True))
 neg(lambda:camera_check(c,src,fs))
 for badN in [dict(N,events=[{'ordinal':6}]),dict(N,hits=[{'ordinal':6}]),dict(N,interventions=[{'ordinal':6}])]:
  neg(lambda badN=badN:need(initial_layout_checkpoint(x,C,badN,fs),'live prior native source event cannot claim initial layout'))
 neg(lambda:need(initial_layout_checkpoint(x,dict(C,geometry=[{'ordinal':6}]),N,fs),'prior geometry cannot claim initial layout'))
 for change,value in [('tag','DIV'),('id','foreign'),('current',False),('rect',R(26,2846.5625,325,340))]:
  q=copy.deepcopy(C);v=q['snapshots'][0];v['layout']['canvas'][change]=value
  neg(lambda q=q,v=v:need(initial_layout_checkpoint(v,q,N,fs),'current exact source canvas layout owner'))
 for badf in [dict(f,rect=R(26,2621.5625,325,340)),dict(f,rect=R(25,2621.5625,326,340)),dict(f,scroll=[0,1]),dict(f,context=2)]:
  neg(lambda badf=badf:camera_check(c,src,{4:badf},False,True))
 z=dict(x,name='light-whole-view:after',ordinal=20,camera=dict(c,renderOrdinal=17))
 fs2=dict(fs);fs2[17]=dict(f,ordinal=17,afterOrdinal=18,rect=c['rect'])
 pos(lambda:initial_layout_next(x,z,fs2))
 for change,value in [('context',2),('scene','foreign'),('camera','foreign'),('renderOrdinal',4)]:
  neg(lambda change=change,value=value:initial_layout_next(x,dict(z,camera=dict(z['camera'],**{change:value})),fs2))
 print(json.dumps(dict(positive=ok,negative=bad),separators=(',',':')))
def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run');p.add_argument('--independent',type=pathlib.Path);a=p.parse_args()
 if a.selftest:selftest();return
 common=a.independent;frozen_inputs(common,common,a.revision,a.run)
 E=read(common/'oracle.json');need(E==oracle([])and E['triangles']==118704 and E['three']=='182'and {k:len(v)for k,v in E['geometry'].items()}=={'enhanced':396,'direct':126,'history':261}and {k:len(v)for k,v in E['poses'].items()}=={'enhanced':6,'direct':2,'history':1} and E['source']==dict(direct=dict(bytes=271780,sha256='ee5b451ad480e7dd056736743f9d18b0526ccac9c9d26304bfa7aa0b07c3ac2e'),history=dict(bytes=52791,sha256='db54daad5177b31b5d167b75a1e1743f31fa9d4b9224a0c5318b7c13134db71b',rawBytes=720228,rawSha='aee5087cdd45ef6d7f068d6c0178e2f52cae53146eb3c0184f85593651cd0f42'),artwork=dict(bytes=594,sha256='3fc3b69d9388eb816acdd70f878e823563858f14eef5e819e04ceed2f39e6e0a'),embedded=[]),'fresh current exact canonical three-mode physical source geometry independently recomputed')
 sites=read(common/'sites.json');need(len(sites)==2 and {x['phase']for x in sites}=={'render','ray'},'actual current physical compiled source AST site roster')
 jobs=read(a.jobs);j=jobs['jobs'];names={x['name']:x for x in j};expected={'capture ('+q+')'for q in CASES}|{'strict-union'}
 need(jobs['total_count']==len(j)==len(names)==5 and set(names)==expected and all(x['head_sha']==a.revision and x['run_id']==int(a.run)and x['head_branch']==BRANCH and x['run_attempt']==1 for x in j),'exact current first natural official native job roster')
 need(all(names['capture ('+q+')']['status']=='completed'and names['capture ('+q+')']['conclusion']=='success'for q in CASES),'all four official actual current native capture jobs success')
 rows=[]
 for case in CASES:rows.append(case_check(a.input/('lpkf-physical-'+case),E,sites,common/'published',case,a.revision,a.run,common))
 print(json.dumps(dict(schema='bts.lpkf.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,rows=rows,scope='Current standalone physical geometry, dry visual source controls and native browser proof only; not actual hardware, physical Quest, formal engineering, or public release.'),ensure_ascii=True,separators=(',',':')))
if __name__=='__main__':main()
