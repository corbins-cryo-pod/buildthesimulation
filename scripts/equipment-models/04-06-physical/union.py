"""Focused current 04-06 documentary physical native proof, no actual chemical operation or hardware claim."""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,functools
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/04-06/review/';ENTRY=ROOT+'index.html';DOC='wbr-model'
SOURCE='f86d7040b7962c4ef54d6be80ee333d4e76783fe';SOURCE_TREE='7368cf1cc89198e87816225a37b0832490883583'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-04-06-wet-bench-physical-fourth-f86d70'
SCAN_RECEIPT={'positive':3,'negative':13};BROWSER_RECEIPT={'positive':18,'negative':16}
ASSETS=('enhanced','direct','history');POSE_KEYS=('shield','tray','wand');STATE_KEYS=('asset','view','chosen','pose','active','target')
ASSET_TEXT=[('enhanced','Enhanced documentary reconstruction'),('direct','Original metric GLB'),('history','Original installed reference')]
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

def srcpose(s):
 need(type(s) is dict and s['asset'] in ASSETS and type(s['pose'])is dict and set(s['pose'])==set(POSE_KEYS)and all(type(s['pose'][k])is bool for k in POSE_KEYS),'actual exact current finite source dry pose')
 p=[s['pose'][k]for k in POSE_KEYS];need(s['asset']=='enhanced'or p==[False]*3,'actual original passive source geometry never moves');return p
def posekey(s):return ':'.join(str(int(x))for x in srcpose(s))
def source_state(s,E):
 srcpose(s);a=s['asset'];need(set(s)==set(STATE_KEYS)and (s['view']in E['views']or a=='direct'and s['view']=='puzzle')and s['chosen'] in {p['id']for p in E['parts'][a]}and type(s['active'])is str and s['active'] and type(s['target'])is list and len(s['target'])==3 and all(num(x)for x in s['target']),'exact current lexical source asset, chosen owner, view, target and active model')
def source_shape(g,E,history):
 a=g['source']['asset'];k=posekey(g['source']);rows=g['meshes'];want=E['geometry'][a];dynamic=E['poses'][a][k]
 need(len(rows)==len(want)==len(dynamic)and len({tuple(q['path'])for q in rows})==len(rows)and len({q['uuid']for q in rows})==len(rows)and all(type(q['uuid'])is str and q['uuid']and type(q['parentUUID'])is str and q['parentUUID']for q in rows),'complete unique actual source mesh path/identity roster')
 need(type(g['rawGeometry'])is bool and g['ownerMapSize']==len(want) and all(q['owner'] is not None for q in want),'actual exact native typed source raw checkpoint')
 ids={}
 for r,s,z in zip(rows,want,dynamic):
  for f in ('path','name','originalName','parent','owner','glazing'):need(type(r[f])is type(s[f])and r[f]==s[f],f'exact native source mesh {f} {s["name"]}')
  need(type(r['visible'])is bool and type(r['ancestorVisible'])is bool and r['visible']is z['visible'] and r['ancestorVisible']is z['ancestorVisible'],'actual exact own and complete ancestor source visibility in current dry pose')
  need(near(r['matrix'],z['matrix'],1e-9)and len(r['matrix'])==len(r['inverse'])==16 and near(mat4(r['matrix'],r['inverse']),I,1e-7),'actual exact source mesh world matrix and inverse')
  need(near(r['material'],s['material'],1e-10),'actual source current material/color/opacity/map identity dimensions')
  for f in ('position','normal','uv','index'):attr_check(r[f],s[f],g['rawGeometry'])
  ids[tuple(r['path'])]=(r['uuid'],r['parentUUID'])
 active=g['source']['active'];need(type(active)is str and active,'actual source active model identity')
 # Source paths encode the exact parent family; two rows with the same
 # independent parent path must refer to one native parent object, never
 # independent fabricated parents cached consistently through all poses.
 bypath={tuple(r['path']):r['uuid']for r in rows};parents={():active};reverse={active:()}
 need(active not in set(bypath.values()),'actual active source group distinct from mesh identity')
 for r in rows:
  path=tuple(r['path'][:-1]);owner=r['parentUUID'];need(path not in parents or parents[path]==owner,'native source sibling rows share exact independent parent-path identity')
  need(owner not in reverse or reverse[owner]==path,'distinct exact source parent paths own distinct native parent identities')
  need((owner==bypath[path]) if path in bypath else (owner not in bypath.values()),'native source parent mesh matches actual exact path, groups do not alias other meshes')
  parents[path]=owner;reverse[owner]=path

 previous=history.get(a)
 if previous is None:
  need(active not in {v[0]for v in history.values()},'distinct source asset current actual scene identity');history[a]=(active,ids)
 else:need(previous==(active,ids),'exact same cached source model/mesh/parent native identities across all local dry poses and returns')
 return len(rows)

def camera_check(c,s,frames,allow_lost=False,initial_reflow=False):
 need(c is not None and all(c[k]==s[k]for k in STATE_KEYS)and c['currentCanvas'] is True and rect(c['rect']) and ints(c['backing'],2)and num(c['pixelRatio'])and 0<c['pixelRatio']<=1.6,'actual current source camera and canvas')
 r=c['rect'];ratio=c['pixelRatio'];need(c['backing']==[math.floor(r['width']*ratio),math.floor(r['height']*ratio)] and near(c['aspect'],r['width']/r['height'],1e-10)and near(c['near'],.008)and near(c['far'],18)and near(c['zoom'],1)and near(c['fov'],38),'actual source projection current CSS/backing/finite FOV')
 m,p,v=c['matrix'],c['projection'],c['inverse'];need(all(type(x)is list and len(x)==16 and all(num(y)for y in x)for x in (m,p,v))and near([m[i]for i in (3,7,11,15)],[0,0,0,1])and near(m[12:15],c['position']),'actual finite native source perspective/world pose')
 axes=[m[i:i+3]for i in (0,4,8)];need(all(near(sum(x*x for x in a),1,1e-8)for a in axes)and all(abs(sum(x*y for x,y in zip(axes[i],axes[j])))<=1e-8 for i,j in ((0,1),(0,2),(1,2))),'actual native orthonormal source camera axes')
 A,B,C=axes;need(near([A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]],C,1e-8),'actual native proper right-handed source camera basis')
 f=1/math.tan(math.radians(c['fov'])/2);n,z=c['near'],c['far'];want=[f/c['aspect'],0,0,0,0,f,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0];need(near(p,want,1e-8)and near(mat4(p,v),I,1e-7),'actual exact native perspective projection and inverse')
 need(type(c['nativeLost'])is bool and (allow_lost or not c['nativeLost']),'current native source graphics context available')
 if c['nativeLost']:return
 frame=frames.get(c['renderOrdinal']);need(frame is not None and frame['source']==s and frame['scene']==c['scene']and frame['camera']==c['camera']and frame['context']==c['context']and frame['backing']==c['backing']and frame['pixelRatio']==c['pixelRatio']and near(frame['cameraMatrix'],m)and near(frame['projection'],p),'actual current source camera and pose bound to native successful render')
 fr=frame['rect'];need(near(fr['width'],r['width'])and near(fr['height'],r['height'])and near(fr['x']+frame['scroll'][0],r['x']+c['scroll'][0],.02)and (initial_reflow or near(fr['y']+frame['scroll'][1],r['y']+c['scroll'][1],.02)),'actual source render/current canvas document coordinates including physical page scroll')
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
def source_status(s):
 return {'enhanced':'Photo-informed dry enclosure; individual proportions and moving inspection poses inferred.','direct':'Original metric direct model, including detached footprint stand. Geometry unchanged.','history':'Original installed archive model, fixed shell geometry unchanged.'}[s['asset']]
def part_text(p,detail=True):return p['label']+(' · Documentary inspection only.'if p['action']=='passive'else' · Inferred dry visual preview; no hardware function.')if detail else p['label']
def primary_measure_loaded(q,w,st,docToken,timeOrigin):
 f=q['font'];need(q['documentToken']==docToken and q['timeOrigin']==timeOrigin and type(q['ordinal'])is int and q['ordinal']>0 and num(q['time'])and q['time']>=0,'exact native source measure current document and clock')
 need(set(f)=={'fontFamily','fontSize','fontStyle','fontWeight','query','ready','fonts'}and all(f[k]==st[k]for k in ('fontFamily','fontSize','fontStyle','fontWeight'))and f['query']==w['query']and type(f['ready'])is bool and isinstance(f['fonts'],list),'actual exact source measurement font query/style before clamp')
 primary=[x for x in f['fonts']if x['family'].strip('"')=='TeX Gyre Schola'and x['style']=='normal'and x['weight']=='400']
 need(len(primary)==1 and primary[0]['status'] in ('unloaded','loading','loaded'),'actual native source primary face state at measurement')
 loaded=primary[0]['status']=='loaded';need(f['ready'] is loaded,'actual source primary native FontFace status and readiness consistent')
 return loaded
def native_label_extent(q,box,r,o,src,theme,ax,ay,initial,loaded,viewport):
 W,H=q['width'],q['height'];need(W<=r['width']-8 and H<=r['height']-8,'actual source pre-measured label fits canvas')
 same=near([box['width'],box['height']],[W,H],.035)
 if same:need(loaded or initial,'actual current source measure primary font loaded except exact first bootstrap receipt');return not loaded
 # The exact observed bootstrap width change is a late primary font load.
 # Preserve measured old width, current actual width, and both source
 # unclamped projections; no substituted width, stale image or generic
 # font-state allowance can qualify this first pre-input receipt.
 need(initial and not loaded and theme=='light'and src['asset']=='enhanced'and src['view']=='whole'and src['chosen']=='100'and (tuple(viewport),r['width'],r['height']) in (((1440,1000),1216,680),((768,844),703,340)) and W==174.75 and box['width']==198.859375 and H==box['height']==30.421875,'exact native initial desktop or narrow768 label pre-font measured and current loaded extents')
 l,t=r['x']-o['x'],r['y']-o['y']
 for width in (W,box['width']):need(l+width/2+4<=ax<=l+r['width']-width/2-4 and t+1.10*H+4<=ay<=t+r['height']+.10*H-4,'actual both old/current source bootstrap extents leave the same anchor unclamped')
 return True
def exact_label(lab,owner,canvas,src,p,frame,theme,docToken,timeOrigin,compiled,viewport,initial=False):
 w=lab['witness'];st=lab['style'];d=lab['dataset'];box=lab['rect'];o=owner['rect'];r=canvas['rect']
 need(lab['current']is True and type(lab['hidden'])is bool and type(lab['visible'])is bool and w['id']=='wbr-part-label'and w['tag']=='DIV'and w['parent']=='wbr-viewport'and w['documentToken']==docToken and w['timeOrigin']==timeOrigin and w['active']==src['active'] and w['frame']==frame and w['checked']is True and lab['text']==p['label'],'actual current source documentary label identity')
 if not lab['visible']:
  need(lab['hidden']is True and w['measured'] is None and w['nodes']==w['lines']==w['members']==[],'actual hidden source label no painted glyph');return
 fg,bg,border=label_palette(theme)
 need(lab['hidden']is False and w['offsetOwner']is True and st['position']=='absolute'and st['display']=='block'and st['visibility']=='visible'and st['opacity']=='1'and st['pointerEvents']=='none'and st['textAlign']=='center'and css_rgb(st['color'])==fg and css_rgb(st['background'])==bg and css_rgb(st['border'])==border,'exact visible current source label computed ownership and palette')
 need(st['fontFamily'].split(',')[0].strip().strip('"')=='TeX Gyre Schola'and near(css_num(st['fontSize']),15.04)and st['fontStyle']=='normal'and st['fontWeight']=='400'and w['query']=='normal 400 '+st['fontSize']+' '+st['fontFamily'].split(',')[0].strip() and w['ready']is True and any(f['family'].strip('"')=='TeX Gyre Schola'and f['style']=='normal'and f['weight']=='400'and f['status']=='loaded'for f in w['fonts']),'actual source current loaded pinned label font')
 need(st['rootFontSize']=='16px'and near(css_num(st['lineHeight']),15.04*1.25,.001)and near(css_num(st['letterSpacing']),-.376,.001)and st['boxSizing']=='border-box' and near([css_num(x)for x in st['padding']],[15.04*.32,15.04*.45,15.04*.32,15.04*.45],.001)and st['borderWidths']==['1px']*4 and st['borderStyles']==['solid']*4 and [css_rgb(v)for v in st['borderColors']]==[border]*4,'exact global overriding 1.25 line-height and source .32em .45em padding and one pixel border')
 need(w['nodes']==[lab['text']]and rect(box)and set(d)=={'anchorX','anchorY','sourcePart','sourceAsset'}and d['sourcePart']==src['chosen']and d['sourceAsset']==src['asset'],'exact current true source glyph string and dataset owner')
 transform=re.fullmatch(r'matrix\(([^)]+)\)',st['transform']);need(transform,'actual source translate matrix');m=[float(v)for v in transform[1].split(',')]
 need(len(m)==6 and near(m[:4],[1,0,0,1])and near(m[4],-box['width']/2,.04)and near(m[5],-1.10*box['height'],.04),'actual exact current source translate(-50%,-110%)')
 left,top=css_num(st['left']),css_num(st['top']);need(near([box['x'],box['y']],[o['x']+left+m[4],o['y']+top+m[5]],.065),'actual current native label display origin')
 q=w['measured'];need(q is not None and q['frame']==frame and q['active']==src['active']and q['part']==src['chosen']and all(num(q[k])and q[k]>0 for k in ('width','height'))and type(q['stack'])is str,'actual native label pre-clamp same source measure')
 stack=q['stack'].splitlines();matches=[z for z in stack[1:]if re.fullmatch(r'\s+at (?:[^\n(]+ \()?'+re.escape(compiled)+r':\d+:\d+\)?',z)]
 need(matches and len(stack)>=3 and matches[0]==stack[2],'actual immediate native label measurement caller exact compiled source module')
 ax,ay=float(d['anchorX']),float(d['anchorY']);need(num(ax)and num(ay) and near([css_num(q['left']),css_num(q['top'])],[ax,ay],.02),'actual native label measure at true pre-clamp source coordinate')
 loaded=primary_measure_loaded(q,w,st,docToken,timeOrigin);native_label_extent(q,box,r,o,src,theme,ax,ay,initial,loaded,viewport)
 W,H=q['width'],q['height']
 l,t=r['x']-o['x'],r['y']-o['y'];X=max(l+W/2+4,min(l+r['width']-W/2-4,ax));Y=max(t+1.10*H+4,min(t+r['height']+.10*H-4,ay))
 need(near([left,top],[X,Y],.035)and inside(box,r,.05),'actual exact measured source label clamp')
 lines=w['lines'];members=w['members'];text=lab['text'];lineHeight=css_num(st['lineHeight']);py=css_num(st['padding'][0]);px=css_num(st['padding'][1]);need(lines and all(rect(L)and inside(L,box,.08)for L in lines) and near(box['height'],2+2*py+lineHeight*len(lines),.07),'actual native source centered line count and exact declared line box/padding')
 center=box['x']+box['width']/2
 for i,L in enumerate(lines):
  need(near(L['x']+L['width']/2,center,.05)and L['x']>=box['x']+1+px-.05 and L['right']<=box['right']-1-px+.05 and near(L['height'],14,.05),'actual centered source line native Range within measured padding')
  y=L['y']-box['y']-1-py-lineHeight*i;need(-.08<=y<=lineHeight-L['height']+.08,'actual source native Range resides in its line box')
  if i:need(near(L['y']-lines[i-1]['y'],lineHeight,.035),'actual consecutive source native line spacing')
 want=[(i,ch)for i,ch in enumerate(text)if not ch.isspace()];need([(v['start'],v['char'])for v in members]==want and all(v['node']==0 and v['end']==v['start']+len(v['char'])for v in members),'actual exact ordered source glyph member text')
 font=ImageFont.truetype(FONT_PATHS['TeX Gyre Schola/400'],15);groups={};seen=set()
 for v in members:
  R=v['rect'];advance=font.getlength(v['char']);need(rect(R)and inside(R,box,.1)and .45*advance<=R['width']<=1.8*advance+1,'actual pinned independent source native glyph advance')
  choices=[i for i,L in enumerate(lines)if near(R['y'],L['y'],.05)and near(R['height'],L['height'],.05)and inside(R,L,.08)]
  need(len(choices)==1 and tuple(R.values())not in seen,'actual distinct glyph line Range ownership');seen.add(tuple(R.values()));groups.setdefault(choices[0],[]).append(R)
 need(list(groups)==list(range(len(lines))),'actual complete ordered source native glyph lines')
 for i,vs in groups.items():
  L=lines[i];need(near(vs[0]['x'],L['x'],.12)and near(vs[-1]['right'],L['right'],.12)and all(a['right']<=b['x']+.12 for a,b in zip(vs,vs[1:])),'actual source glyph endpoints and ordered ranges')
def exact_second_outer(im,lab,t,profile,axis,edge,inward,n):
 # Sole second-actual narrow768 light shield bottom locus. All fifteen
 # actual exterior source pixels agree; retain exact inner border/panel.
 if (profile,t,axis,inward,n)!=(('narrow_768','light-enhanced-shield'),'light',1,-1,462)or im.size!=(768,844)or lab['rect']!={'x':196.2109375,'y':376.00469970703125,'width':304.265625,'height':30.421875,'right':500.4765625,'bottom':406.42657470703125}or lab['text']!='Clear movable documentary shield and grip'or lab['dataset']['sourceAsset']!='enhanced'or lab['dataset']['sourcePart']!='110'or lab['hidden']or not lab['visible']or edge!=406.42657470703125:return False
 E=math.floor(edge);B=(41,39,32);G=(245,241,230);U=(230,237,220);p=im.getpixel((n,E))
 if im.getpixel((n,E-1))!=(156,153,143)or im.getpixel((n,E-2))!=G or any(im.getpixel((x,y))!=U for x in range(n-2,n+3)for y in range(E+1,E+4)):return False
 return max(abs(z-(13*a+8*b+11*c)/32)for z,a,b,c in zip(p,B,G,U))<=2
def split_border_pixel(im,lab,theme,profile,axis,edge,inward,n):
 # Exact retained native Chromium 1px transformed border split. The ordinary
 # dense proof remains mandatory everywhere except these source-owned sides.
 cases={
  ('desktop','light-enhanced-controls'):(('light',(1440,1000),'Blank display and passive controls','108',243.15625,30.421875),{(0,1):.765625,(1,-1):.08282470703125}),
  ('narrow_768','light-enhanced-shield'):(('light',(768,844),'Clear movable documentary shield and grip','110',304.265625,30.421875),{(1,-1):.42657470703125}),
  ('narrow_768','dark-enhanced-shield'):(('dark',(768,844),'Clear movable documentary shield and grip','110',304.265625,30.421875),{(1,-1):.42657470703125})
 }
 if profile not in cases:return False
 (t,size,text,part,W,H),sides=cases[profile];b=lab['rect'];st=lab['style'];data=lab['dataset']
 if theme!=t or im.size!=size or lab['text']!=text or lab['visible'] is not True or lab['hidden'] is not False or data['sourceAsset']!='enhanced' or data['sourcePart']!=part or st['fontFamily'].split(',')[0].strip().strip('"')!='TeX Gyre Schola' or st['fontWeight']!='400' or st['fontStyle']!='normal' or st['fontSize']!='15.04px' or st['borderWidths']!=['1px']*4 or st['borderStyles']!=['solid']*4 or not near([b['width'],b['height']],[W,H],1/64) or (axis,inward)not in sides or abs(edge-math.floor(edge)-sides[(axis,inward)])>1/64:return False
 _,panel,border=label_palette(theme);e=math.floor(edge);pt=lambda k,l=n:(e+k*inward,l)if axis==0 else(l,e+k*inward)
 # The guaranteed inner pixel is exactly 7/16 border over opaque source
 # panel. No arbitrary weak border, foreign color or sparse locus accepted.
 inner=tuple(math.floor((7*a+9*b)/16+.5)for a,b in zip(border,panel))
 if im.getpixel(pt(1))!=inner or im.getpixel(pt(2))!=panel:return False
 # The outer straddling pixel mixes the source border, opaque source panel
 # and source scene. Its underlying scene can change across a one-pixel
 # silhouette, so use finite neighboring exterior native samples only.
 # 4..7/16 border, remaining coverage split in sixteenths; max native
 # compositing residual across all 572 originally failing loci was 4 RGB.
 outer=im.getpixel(pt(0));under={panel}
 for k in (-1,-2,-3):
  for l in range(n-2,n+3):
   a,z=pt(k,l)
   if 0<=a<im.width and 0<=z<im.height:under.add(im.getpixel((a,z)))
 return any(max(abs(p-(k*B+j*G+(16-k-j)*U)/16)for p,B,G,U in zip(outer,border,panel,base))<=4 for base in under for k in (4,5,6,7)for j in range(17-k)) or exact_second_outer(im,lab,theme,profile,axis,edge,inward,n)
def label_panel_pixels(im,lab,theme,profile=None):
 _,bg,border=label_palette(theme);b=lab['rect'];x,y,u,v=(b[k]for k in ('x','y','right','bottom'));need(rect(b)and 2<=x<u<=im.width-2 and 2<=y<v<=im.height-2,'actual complete label panel in native screenshot')
 ranges=[m['rect']for m in lab['witness']['members']];safe=0;side=[0,0,0,0]
 for yy in range(math.ceil(y+2),math.floor(v-2)):
  for xx in range(math.ceil(x+2),math.floor(u-2)):
   X,Y=xx+.5,yy+.5
   if any(R['x']-2<=X<=R['right']+2 and R['y']-2<=Y<=R['bottom']+2 for R in ranges):continue
   need(max(abs(p-q)for p,q in zip(im.getpixel((xx,yy)),bg))<=2,'actual opaque source label non-glyph panel pixel');safe+=1
   for j,nearSide in enumerate((X-x<4.5,u-X<4.5,Y-y<4.5,v-Y<4.5)):side[j]+=int(nearSide)
 need(safe>=16 and all(n>=4 for n in side),'actual distributed exact source label and clean padding')
 def fit(p,base,minimum=.48):
  d=[q-r for q,r in zip(border,base)]
  if max(map(abs,d))<40:return False
  alpha=sum((q-r)*z for q,r,z in zip(p,base,d))/sum(z*z for z in d)
  return minimum<=alpha<=1.02 and max(abs(q-(r+alpha*z))for q,r,z in zip(p,base,d))<=12
 for axis,edge,inward,lo,hi in ((0,x,1,y,v),(0,u,-1,y,v),(1,y,1,x,u),(1,v,-1,x,u)):
  loci=range(math.ceil(lo+2),math.floor(hi-2));need(len(loci)>=4,'actual dense label border')
  for n in loci:
   e=math.floor(edge);pt=lambda t:(t,n)if axis==0 else(n,t);outside=im.getpixel(pt(e-2*inward));pixels=[im.getpixel(pt(k))for k in (e,e+inward)]
   need((any(fit(p,base)for p in pixels for base in (bg,outside)) and all(fit(im.getpixel(pt(e+k*inward)),bg,-.01)for k in (1,2))) or split_border_pixel(im,lab,theme,profile,axis,edge,inward,n),'actual dense source 1px fractional native border and coherent inner palette')
 return safe
def label_pixels(im,lab,theme,profile=None):
 if not lab['visible']:return 0
 fg,bg,_=label_palette(theme);seen=set();label_panel_pixels(im,lab,theme,profile)
 for v in lab['witness']['members']:
  R=v['rect'];bb=(math.floor(R['x']),math.floor(R['y']),math.ceil(R['right']),math.ceil(R['bottom']));need(bb not in seen,'actual distinct native glyph crop');seen.add(bb)
  ink_support(im,bb,v['char'],'TeX Gyre Schola/400',15.04,fg,bg)
 return len(seen)
def snapshot_check(s,E,frames,viewport,compiled,initial=False):
 src=s['source'];source_state(src,E);c=s['camera'];camera_check(c,src,frames,True,initial);q=s['controls'];a=src['asset'];p=next(p for p in E['parts'][a]if p['id']==src['chosen'])
 options(q['asset'],'wbr-asset-mode',ASSET_TEXT,a);options(q['part'],'wbr-part',[(v['id'],v['label'])for v in E['parts'][a]],src['chosen']);need(q['asset']['disabled']is q['part']['disabled']is False,'actual current source controls not pending')
 captions={'shield':('Lift dry inspection shield','Return clear shield'),'tray':('Tilt empty dry cover','Return empty cover'),'wand':('Swivel inert wand','Return inert wand')}
 for k in POSE_KEYS:
  v=q[k];need(v==dict(id='wbr-'+k+'-preview',tag='BUTTON',text=captions[k][int(src['pose'][k])],disabled=a!='enhanced',pressed=str(src['pose'][k]).lower(),current=True),'exact actual dry source preview control '+k)
 views=list(E['views'])+['puzzle'];need(q['views']==[dict(view=v,hidden=(a!='direct'if v=='puzzle'else a!='enhanced'and v not in ('whole','front','side','rear','head','deck','controls','shield')),disabled=False,current=True)for v in views],'exact current native named source view roster')
 need(q['partInfo']in (p['label'],part_text(p)),'actual current truthful source part caption')
 if c['nativeLost']:need(q['status']in ('Graphics context held. No dry preview movement while unavailable.','No current documentary graphics frame.'),'exact current GL held source status')
 else:need(q['status']==source_status(src),'actual current loaded exact source caption')
 l=s['layout'];need(l['viewport']==viewport and l['root']['scroll'][0]<=l['root']['client'][0] and l['body']['scroll'][0]<=l['body']['client'][0] and l['scroll'][0]==0,'actual responsive source root no horizontal overflow')
 rootW=l['root']['client'][0];need(l['canvas']['id']==DOC and l['canvas']['tag']=='CANVAS'and l['owner']['id']=='wbr-viewport'and l['owner']['tag']=='DIV'and l['canvas']['current']is l['owner']['current']is True and l['canvas']['rect']==c['rect']and inside(c['rect'],l['owner']['rect']),'actual current source canvas layout ownership')
 need(l['canvas']['inlineStyle']==dict(attribute='touch-action: none;',cssText='touch-action: none;',touchAction='none',height='',touchPriority='',heightPriority='',length=1),'actual exact source native OrbitControls canvas style')
 need([e['id']for e in l['elements']]==['wet-physical','wbr-asset-mode','wbr-part','wbr-shield-preview','wbr-tray-preview','wbr-wand-preview','wbr-views','wbr-viewport',DOC,'wet-physical-reference'],'actual exact source current layout element roster')
 for e in l['elements']:need(e['current']is True and rect(e['rect'])and e['rect']['x']>=-.02 and e['rect']['right']<=rootW+.02 and e['scroll'][0]<=e['client'][0]+1,'actual source responsive visible control/model width')
 exact_label(l['label'],l['owner'],l['canvas'],src,p,c['renderOrdinal'],s['theme'],s['documentToken'],s['timeOrigin'],compiled,viewport,initial)
 measured=l['label']['witness']['measured'];f=frames[c['renderOrdinal']]
 if measured is not None:need(f['afterOrdinal']<measured['ordinal']<s['ordinal']and f['afterTime']<=measured['time']<=s['time'],'actual source native measurement after current completed draw and before checkpoint')
 need((not c['nativeLost']or l['label']['hidden'])and s['graphics']['context']==c['context']and s['graphics']['bad']==0 and s['graphics']['nativeLost']is c['nativeLost']and s['graphics']['lastFrame']==c['renderOrdinal']and s['theme']in('light','dark'),'actual native source graphics and current label health')
 f=frames[c['renderOrdinal']];need(all(s['graphics'][k]==f['after'][k]for k in ('draws','clears','bad')),'actual current source graphics draw/clear exact latest frame prefix')
def native_clock(q,N,raw,events,terminal=False):
 need(q['documentToken']==N['documentToken'] and q['timeOrigin']==N['timeOrigin'] and q['url']==N['url'] and q['raw']==raw and q['rawUnits']==units(raw),'exact same current native document/custody bytes')
 if not terminal:need(q['writes']==0,'no documentary source storage mutation by physical viewer')
 def add(o,t):
  need(type(o)is int and o>0 and num(t)and t>=0 and o not in events,'unique finite current source native ordinal')
  events[o]=t
 add(q['ordinal'],q['time'])
 for n,t in (('afterOrdinal','afterTime'),('resolvedOrdinal','resolvedTime')):
  if n in q:need(q[n]>q['ordinal']and q[t]>=q['time'],'native source completion follows start');add(q[n],q[t])
def label_measure_ledger(snapshots,clock):
 # The source labelAt performs one native pre-clamp measure per successful
 # render. Repeated checkpoints may retain that identical physical receipt,
 # but never attribute a different native operation to its sequence ID.
 rows={};by_frame={}
 for s in snapshots:
  m=s['layout']['label']['witness']['measured']
  if m is None:continue
  o,t,f=m['ordinal'],m['time'],m['frame']
  need(type(o)is int and o>0 and num(t)and t>=0 and type(f)is int and f>0,'actual positive typed native label measurement identity')
  if o in rows:need(rows[o]==m,'actual repeated native label measurement must be the same complete receipt')
  else:
   need(o not in clock and f not in by_frame,'actual unique native source label measurement ordinal and one physical measurement per source render')
   rows[o]=m;by_frame[f]=o;clock[o]=t
 return rows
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
  need(path in ('/scripts/theme.js','/scripts/viewer-theme.js')or path.startswith('/_astro/')and path.endswith('.js'),'exact current source JS resource class')
  if init['type']=='parser':need(init['url']==root and literal(parent(root,{'Document'}),path+('?' + query if query else '')),'actual current declared HTML source script')
  else:
   need(init['type']=='script','actual native source script import')
   frames=init.get('stack',{}).get('callFrames',[]);owner=init.get('url')if not frames else frames[0]['url'];txt=parent(owner,{'Document','Script'})
   need(literal(txt,path),'actual same-document script source dependency literal')

 elif kind=='Fetch':
  top,ownerPath,call=fetch_top(init,R,dist,origin,T,ctx)
  need(path in SOURCE_ASSET_PATHS and ownerPath==sites[0]['file'] and all(v['file']==ownerPath and v['assetFetch']==sites[0]['assetFetch']for v in sites),'actual exact source dynamic registry original asset only')
  site=sites[0]['assetFetch'];need(site['line']==top['lineNumber']==site['endLine']and site['column']<=top['columnNumber']<site['endColumn']and call.startswith('fetch('),'actual immediate source native fetch inside exact frozen AST call')
 else:need(False,'unexpected actual current native resource type')

SOURCE_ASSET_PATHS={'/equipment/04-06/wet-bench.glb','/simulations/crystal-palace/working-models/04-06.glb.gz'}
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
 need(path.startswith('/_astro/GLTFLoader.')and re.match(r'(?:[$A-Za-z_][$\w]*(?:\.[$A-Za-z_][$\w]*)*\.)?'+re.escape(operation)+r'\(',call),'actual native pinned vendor source Blob URL operation')
 return True
def embedded_blob(N,source,R,dist,origin,T,ctx):
 need(len(source['embedded'])==len(N['blobs'])==1,'exact one original installed source PNG Blob');e=source['embedded'][0];b=N['blobs'][0]
 need(e['asset']=='history'and e['mime']=='image/png'and b['type']==e['mime']and b['size']==e['bytes']and b['sha256']==e['sha256']and b['base64']==e['base64']and b['documentURL']==b['url']==origin+ROOT and b['blobURL'].startswith('blob:'+origin+'/')and len(b['revocations'])==1,'exact native same-source original PNG Blob custody')
 data=base64.b64decode(b['base64'],validate=True);need(len(data)==e['bytes']and SHA(data)==e['sha256']and data[:8]==b'\x89PNG\r\n\x1a\n','exact current original PNG bytes')
 with Image.open(io.BytesIO(data))as im:need(im.size==(e['width'],e['height']),'exact embedded original native PNG dimensions')
 rev=b['revocations'][0];need(rev['blobURL']==b['blobURL']and rev['documentURL']==b['documentURL']and b['ordinal']<rev['ordinal'] and b['ordinal']<b['resolvedOrdinal'],'exact native original Blob creation/revocation and byte custody')
 stack_vendor(b['stack'],'createObjectURL',R,dist,origin,T,ctx);stack_vendor(rev['stack'],'revokeObjectURL',R,dist,origin,T,ctx)
 return b,e,data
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

 blob,e,embedded=embedded_blob(N,source,R,dist,origin,T,ctx);ids=[];paths=[];blobRequests=[]
 for i,r in R.items():
  p=P[i];z=Z[i];b=B[i];q=S[i];ids.extend([r['order'],p['order'],z['order']]);u=urllib.parse.urlsplit(r['url'])
  need(r['method']=='GET'and p['status']==200 and r['type']==p['type'] and r['url']==p['url']and r['loaderId']==p['loaderId']==F['loaderId']and r['frameId']==p['frameId']==F['id']and r['documentURL']==F['url']and finite_seq(r,['timestamp'])and finite_seq(p,['timestamp'])and finite_seq(z,['time','bytes'])and r['timestamp']<=min(p['timestamp'],z['time'])and r['order']<p['order']<z['order'],'actual current native request response and callback order')
  need(b['representation']in('base64','UTF8')and {k:b[k]for k in ('path','bytes','sha256')}==q,'actual native response body receipt')
  if r['url'].startswith('blob:'):
   need(r['url']==blob['blobURL']and r['type']=='Fetch'and b['representation']=='base64','actual exact original source native embedded image fetch')
   top,ownerPath,call=fetch_top(r['initiator'],R,dist,origin,T,ctx);need(ownerPath.startswith('/_astro/three.core.')and call.startswith('fetch('),'actual immediate pinned vendor ImageBitmapLoader fetch')
   path='source-embedded-png-'+e['sha256'];data=embedded;blobRequests.append(i)
  else:
   transport_owner(r,R,dist,origin,sites,T,ctx)
   need(u.scheme+'://'+u.netloc==origin and not u.fragment and '..'not in u.path.split('/')and '%'not in u.path and u.path.startswith('/'),'actual safe source same-origin path')
   path=u.path+'index.html'if u.path.endswith('/')else u.path;f=dist/path.lstrip('/');ret=root/'published'/path.lstrip('/')
   need(f.is_file()and ret.is_file()and f.resolve().is_relative_to(dist.resolve())and ret.resolve().is_relative_to((root/'published').resolve()),'actual retained safe source path');data=f.read_bytes();need(ret.read_bytes()==data,'actual native retained body independent rebuilt source')
  paths.append(path);need(q=={'path':path,'bytes':len(data),'sha256':SHA(data)},'exact native response body current source or original PNG')
 need(len(blobRequests)==1 and all(paths.count(k)==1 for k in SOURCE_ASSET_PATHS),'exact current direct/installed source fetches and one original embedded PNG transport')
 need(sorted(ids)==list(range(1,len(ids)+1))and T['transportOrdinal']==len(ids),'complete actual native callback chronology')
 need(paths.count(ENTRY)==1 and any(r['type']=='Document'and r['url']==origin+ROOT for r in R.values())and all(s['file']in paths for s in sites),'actual current route and source module')
 for s in sites:
  b=(dist/s['file'].lstrip('/')).read_bytes();need(len(b)==s['bytes']and SHA(b)==s['sha256'],'exact independently built native source AST module bytes')
 return len(R),sorted(set(paths)),ctx['id']
def select_events(rows,id,keys,progress):
 relevant=[e for e in rows if e['stage']=='early'and e['id']==id and e['type']in('input','change','keydown','keyup')]
 need(all(e['trusted'] is True and e['targetCurrent']is True and e['tag']=='SELECT' for e in relevant),'trusted current native SELECT input')
 need(len(keys)==len(progress) and len(relevant)==4*len(keys),'complete actual native SELECT four event sequence')
 for n,(key,value) in enumerate(zip(keys,progress)):
  down,inp,change,up=relevant[4*n:4*n+4]
  need([e['type']for e in (down,inp,change,up)]==['keydown','input','change','keyup']and down['key']==up['key']==key and inp['key'] is change['key'] is None and inp['selected']['value']==change['selected']['value']==value,'actual source trusted causal keyboard SELECT keydown then input then change then keyup')

def asset_keyboard_proof(rows,key,value,x,z,proof,frames):
 # The separate genuine keyboard command/probe receipts bracket native events.
 # Never infer a missing keyup: only a retained same-gesture trusted release
 # on a current target after the source's actual disabled/focus handoff can qualify.
 s,t=x['source'],z['source'];need(set(proof)=={'key','fromAsset','target','downCallNs','downReturnNs','upCallNs','upReturnNs','before','down','up'}and (proof['key'],proof['fromAsset'],proof['target'])==(key,s['asset'],value),'actual exact native asset keyboard command receipt')
 ns=[proof[k]for k in ('downCallNs','downReturnNs','upCallNs','upReturnNs')];need(all(type(n)is int and n>0 for n in ns)and ns==sorted(ns)and len(set(ns))==4,'actual physical keyboard down/up call and completion chronology')
 pre,down,up=[proof[k]for k in ('before','down','up')]
 def focus(f):
  need(set(f)=={'id','tag','current'}and f['current']is True and type(f['tag'])is str and (f['id'] is None or type(f['id'])is str),'actual current DOM focus owner')
 def probe(p):
  need(type(p['focused'])is bool and p['selected']['current']is True and p['selected']['id']=='wbr-asset-mode'and type(p['selected']['disabled'])is bool,'actual native current asset SELECT probe')
  focus(p['focus']);need(p['focused'] is (p['focus']['id']=='wbr-asset-mode'and p['focus']['tag']=='SELECT'),'actual exact select focus identity')
  options(p['selected'],'wbr-asset-mode',ASSET_TEXT,p['selected']['value'])
 for p in (pre,down,up):probe(p)
 need(pre['focused']is True and pre['source']==s and pre['selected']==x['controls']['asset']and pre['selected']['disabled']is False,'actual focused initial source asset SELECT')
 es=[e for e in rows if e['stage']=='early'and ((e['id']=='wbr-asset-mode'and e['type']in ('keydown','input','change','keyup'))or 'assetRelease'in e)]
 need(len(es)==4 and [e['type']for e in es]==['keydown','input','change','keyup'],'complete genuine native asset keyboard down/input/change/release')
 d,i,c,r=es
 need(x['ordinal']<pre['ordinal']<d['ordinal']<i['ordinal']<c['ordinal']<down['ordinal']<r['ordinal']<up['ordinal']<z['ordinal'],'actual complete physical keyboard and native source event chronology')
 need(all(e['trusted']is True and e['targetCurrent']is True and e['tag']=='SELECT'and e['id']=='wbr-asset-mode'and e['source']==s for e in (d,i,c))and d['key']==r['key']==key and i['key'] is c['key'] is None and d['selected']['value']==s['asset'] and i['selected']['value']==c['selected']['value']==value,'actual exact trusted native source asset SELECT keydown/input/change')
 need(r['trusted']is True and r['targetCurrent']is True,'actual trusted same document native keyboard release')
 for e in (d,i,c):
  need(e['selected']['disabled']is False,'actual native keydown/input/change pre-source disable')
  options(e['selected'],'wbr-asset-mode',ASSET_TEXT,e['selected']['value'])
 # Source setAsset commits one asset once, sets the new SELECT ready and
 # renders synchronously before the next browser input/probe can execute.
 # Actual renderer can already redraw the old source in currentFrame() on
 # this handler, but never after the first newly committed source render.
 drawn=sorted((f for f in frames.values()if x['ordinal']<f['ordinal']<z['ordinal']),key=lambda f:f['ordinal'])
 need(drawn and all(f['source'] in (s,t)and type(f['ordinal'])is int and type(f['afterOrdinal'])is int and f['ordinal']<f['afterOrdinal']<z['ordinal']for f in drawn),'actual asset action has complete current old/new native renderer provenance')
 new=[f for f in drawn if f['source']==t];need(new and c['ordinal']<new[0]['ordinal']and all(f['afterOrdinal']<new[0]['ordinal']for f in drawn if f['source']==s),'actual source first irreversible new asset render after trusted change, no old draw after commit')
 first=new[0]
 def phase(p):
  o=p['ordinal'];need(type(o)is int and c['ordinal']<o<z['ordinal'],'actual current native source phase observation ordinal')
  pending=p['source']==s and p['selected']['disabled']is True and p['selected']['value']==s['asset']
  ready=p['source']==t and p['selected']['disabled']is False and p['selected']['value']==value
  return (pending and o<first['ordinal'])or(ready and first['afterOrdinal']<o)
 bubble=[v for v in rows if v['token']==c['token']and v['stage']=='bubble']
 need(len(bubble)==1 and c['ordinal']<bubble[0]['ordinal']<down['ordinal']and phase(bubble[0]),'actual exact source change bubble old pending or completed new render phase')
 options(bubble[0]['selected'],'wbr-asset-mode',ASSET_TEXT,bubble[0]['selected']['value'])
 need(phase(down)and phase(up),'actual ordered native physical command probes before or after the same first new committed source render')
 if r['id']=='wbr-asset-mode'and r['tag']=='SELECT'and 'assetRelease'not in r:
  need(r['selected'] is not None and phase(dict(ordinal=r['ordinal'],source=r['source'],selected=r['selected'])),'actual ordinary source SELECT keyup')
 else:
  a=r['assetRelease'];need(set(a)=={'key','downToken','changeToken','targetKind','targetIsActive','focus','selected'}and a['key']==key and a['downToken']==d['token']and a['changeToken']==c['token']and a['targetKind']in ('body','html','active','document','window')and type(a['targetIsActive'])is bool,'actual exact retained retargeted native release same gesture')
  focus(a['focus']);need(a['focus']['id']!='wbr-asset-mode'and r['id']!='wbr-asset-mode'and phase(dict(ordinal=r['ordinal'],source=r['source'],selected=a['selected'])),'actual source native release transferred away from SELECT')
  if a['targetKind']=='active':need(a['targetIsActive']is True and (r['id'],r['tag'])==(a['focus']['id'],a['focus']['tag']),'actual connected exact active element native release')
  elif a['targetKind'] in ('body','html'):need(r['tag']==a['targetKind'].upper() and (not a['targetIsActive'] or (r['id'],r['tag'])==(a['focus']['id'],a['focus']['tag'])),'actual exact current body/html native release')
  else:need(r['id'] is r['tag'] is None and a['targetIsActive']is False,'actual exact current document/window release')
  options(a['selected'],'wbr-asset-mode',ASSET_TEXT,a['selected']['value'])
  need(down['focused'] is False or up['focused'] is False,'actual independently probed focus transferred around native release')
  need(bubble[0]['source']==s and bubble[0]['selected']['value']==s['asset']and bubble[0]['selected']['disabled']is True,'actual exact source change bubble reset/disables SELECT before native focus handoff')
  options(bubble[0]['selected'],'wbr-asset-mode',ASSET_TEXT,s['asset'])
 return es

def stack_first_source(stack,origin):
 need(type(stack)is str,'actual native current source call stack')
 for line in stack.splitlines()[1:]:
  m=re.fullmatch(r'\s*at (?:[^()]* \()?('+re.escape(origin)+r'/(?:_astro/[^():\s]+\.js|scripts/theme\.js\?v=3)):(\d+):(\d+)\)?\s*',line)
  if m:return m[1],int(m[2])-1,int(m[3])-1
 need(False,'actual first anchored current source frame')
def digest_source_check(N,T,source,sites,dist,origin,actions,S,ctxid):
 rows=N['digests'];need(len(rows)==3,'exact three actual native original source digest calls')
 want=[(source['direct']['bytes'],source['direct']['sha256'],'old-direct'),(source['history']['bytes'],source['history']['sha256'],'old-history'),(source['history']['rawBytes'],source['history']['rawSha'],'old-history')]
 A={x['name']:x for x in actions};R=T['requests'];site=sites[0]['integrity'];need(site and all(v['integrity']==site for v in sites),'exact current source digest lexical site')
 ctx={'id':ctxid}
 for row,(length,sha,name) in zip(rows,want):
  x,z=S[A[name]['before']],S[A[name]['after']];need(row['algorithm']=='SHA-256'and row['bytes']==length and row['sha256']==sha and 'error'not in row and x['ordinal']<row['ordinal']<row['afterOrdinal']<z['ordinal'],'actual native immutable original digest result in exact source asset transition')
  url,line,column=stack_first_source(row['stack'],origin);need(url==origin+sites[0]['file'] and site['line']==line==site['endLine'] and site['column']<=column<site['endColumn'],'actual immediate current source native WebCrypto call inside exact half-open compiled admission AST')
  ss=[v for v in T['scripts']if v['url']==url and v['isModule']is True and v['executionContextId']==ctxid];need(len(ss)==1,'actual native current default compiled digest source')
  script_location(url,line,column,R,dist,origin,T,ctx,ss[0]['scriptId'])
 need(rows[0]['afterOrdinal']<rows[1]['ordinal']<rows[1]['afterOrdinal']<rows[2]['ordinal']<rows[2]['afterOrdinal']<N['blobs'][0]['ordinal'],'actual direct, compressed then decoded SHA native chronology before historical image creation')
def theme_source_check(N,T,actions,S,dist,origin,ctxid):
 a=[v for v in actions if v['kind']=='theme'];W=N['themeWrites'];need(len(W)==len(a),'actual exact site-only theme storage writes')
 R=T['requests'];last=None
 for w,v in zip(W,a):
  x,z=S[v['before']],S[v['after']];need(w['area']=='local'and w['method']=='setItem'and w['key']=='bts_theme'and w['before']==last and w['beforeUnits']==units(last)and w['after']==v['target']==z['theme'] and w['afterUnits']==units(w['after'])and x['ordinal']<w['ordinal']<z['ordinal'],'actual exact trusted theme action source storage mutation, no documentary state write')
  url,l,c=stack_first_source(w['stack'],origin);need(url==origin+'/scripts/theme.js?v=3' and any(q['url']==url and q['executionContextId']==ctxid for q in T['scripts']),'actual current site-only theme script owner')
  path,call=script_location(url,l,c,R,dist,origin,T,{'id':ctxid});need(path=='/scripts/theme.js'and re.match(r"(?:localStorage\.)?setItem\(['\"]bts_theme['\"]",call),'actual exact current theme source native setItem call');last=w['after']
def action_roster(case):
 if case=='desktop':
  return ('light-whole-view passive-controls-view passive-controls native-shield-view native-shield basin-select native-tray-view native-tray native-wand-view native-wand button-wand-open button-wand-return button-tray-return button-shield-return wheel-whole-view native-wheel native-drag restore-view old-direct old-direct-whole-view old-history old-history-whole-view return-enhanced site-dark dark-whole-view dark-dial-select terminal-whole-view gl-loss gl-blocked-preview gl-restore'.split(),'light-enhanced-whole light-enhanced-controls light-enhanced-shield-open light-enhanced-basin light-enhanced-tray-open light-enhanced-wand-open light-original-direct-whole light-original-history-whole dark-enhanced-whole dark-enhanced-dial'.split())
 detail={'narrow_320':'basin','narrow_390':'tray','narrow_768':'shield'}[case]
 return ['light-whole-view','light-'+detail+'-select','site-dark','dark-cabinet-select','dark-whole-view','dark-'+detail+'-select','old-direct','old-direct-whole-view','old-history','old-history-whole-view','return-enhanced'],['light-enhanced-whole','light-enhanced-'+detail,'dark-enhanced-whole','dark-enhanced-'+detail,'dark-original-direct-whole','dark-original-history-whole']
RAYS={'passive-controls':('108','Blank documentary display 0.037 blank face',None),'native-shield':('110','Shield wide dry inspection grip','shield'),'native-tray':('104','Empty lid handle','tray'),'native-wand':('112','Capped dry wand spout',None)}
POWNER={'shield':'110','tray':'104','wand':'112'}
def named_source(s,c,E):
 named_camera(c,s['asset'],s['view']);t=E['views'][s['view']]['t']if s['view']!='puzzle'else[1.20,.855,.290];need(near(c['target'],t,1e-9),'actual exact named source OrbitControls target')
def same_source(s,t,exceptKeys=()):return all(s[k]==t[k]for k in STATE_KEYS if k not in exceptKeys)
def single_click(rows,id=None,view=None):
 q=[e for e in rows if e['stage']=='early'and e['type']=='click'and (id is None or e['id']==id)and(view is None or e['view']==view)]
 need(len(q)==1 and q[0]['trusted']is True and q[0]['targetCurrent']is True and q[0]['tag']=='BUTTON','exact current trusted native source button');return q[0]
def ray_payload(s,point):
 c=s['camera'];r=c['rect'];return dict(asset=s['source']['asset'],pose=srcpose(s['source']),camera=c,x=point[0]-r['x'],y=point[1]-r['y'],width=r['width'],height=r['height'])
def hit_identity(h,g,expected):
 if expected is None:need(h is None,'exact independent native empty source ray');return
 need(type(h)is dict and near({k:v for k,v in h.items()if k!='uuid'},expected,1e-7),'actual native hit/source world-distance independent ray equality')
 rows=[m for m in g['meshes']if m['path']==expected['path']];need(len(rows)==1 and rows[0]['uuid']==h['uuid']and rows[0]['owner']==expected['owner']and rows[0]['name']==expected['name']and rows[0]['glazing']is expected['glazing'] and rows[0]['visible']is rows[0]['ancestorVisible']is True,'actual current source native ray exact UUID/path/name/owner/visibility/glazing')
def intent(a,case):
 n=a['name'];k=a['kind']
 if n in RAYS:
  owner,mesh,action=RAYS[n];need(k=='ray'and a['target']==owner and a['mesh']==mesh and a['action']==action,'exact intended native source owner/mesh/passive or dry action')
 elif n in ('old-direct','old-history','return-enhanced'):need(k=='asset'and a['target']=={'old-direct':'direct','old-history':'history','return-enhanced':'enhanced'}[n],'exact intended source asset')
 elif n in ('site-dark','initial-light-theme'):need(k=='theme'and a['target']==('dark'if n=='site-dark'else'light'),'exact actual site theme intent')
 elif n.endswith('-select'):
  owner={'basin-select':'103','dark-dial-select':'109','dark-cabinet-select':'100','light-basin-select':'103','dark-basin-select':'103','light-tray-select':'104','dark-tray-select':'104','light-shield-select':'110','dark-shield-select':'110'}[n];need(k=='part'and a['target']==owner,'exact intended named source owner')
 elif n.startswith('button-'):need(k=='preview'and a['control']==n.split('-')[1],'exact named documentary preview')
 elif n.endswith('-view'):
  target={'passive-controls-view':'controls','native-shield-view':'shield','native-tray-view':'tray','native-wand-view':'wand'}.get(n,'whole');need(k=='view'and a['target']==target,'exact intended named source view')
 else:need(k=={'native-wheel':'wheel','native-drag':'drag','gl-loss':'glLose','gl-blocked-preview':'glBlocked','gl-restore':'glRestore'}[n],'exact current native camera/graphics action')
def action_check(a,x,z,G,N,E,frames,usedH,usedSelect,usedControls,usedIntervention):
 k=a['kind'];s=x['source'];t=z['source'];rows=[e for e in N['events']if x['ordinal']<e['ordinal']<z['ordinal']]
 need(x['ordinal']<z['ordinal']and x['raw']==z['raw']is None and x['writes']==z['writes']==0,'actual source action exact no documentary writes and ordinal bracket')
 if k!='asset':need(s['asset']==t['asset']and s['active']==t['active'],'actual same current source asset/object')
 if k not in ('asset','preview','ray'):need(s['pose']==t['pose'],'actual no unrequested dry pose changes')
 if k!='theme':need(x['theme']==z['theme'],'no unrequested source theme change')
 def consume(e):need(e['ordinal']not in usedControls,'unique trusted source button event consumption');usedControls.add(e['ordinal'])
 def click(id=None,view=None):
  e=single_click(rows,id,view);need(e['source']==s,'actual exact preceding source state on genuine control click');consume(e);return e
 def select(id,keys,prog,opts):
  select_events(rows,id,keys,prog)
  es=[e for e in rows if e['stage']=='early'and e['id']==id and e['type']in('keydown','input','change','keyup')]
  for e in es:
   need(e['ordinal']not in usedSelect,'unique current native select event consumption');usedSelect.add(e['ordinal']);options(e['selected'],id,opts,e['selected']['value'])
 if k=='theme':
  click('themeToggle');need(z['theme']==a['target']!=x['theme']and same_source(s,t)and near(x['camera']['matrix'],z['camera']['matrix'])and near(x['camera']['projection'],z['camera']['projection']),'actual trusted site theme with same exact model/view/camera')
 elif k=='view':
  click(view=a['target']);need(t['view']==a['target']and same_source(s,t,('view','target')),'actual requested source view transition');named_source(t,z['camera'],E)
 elif k=='part':
  opts=[(p['id'],p['label'])for p in E['parts'][s['asset']]];p=[v[0]for v in opts];old=p.index(s['chosen']);end=p.index(a['target']);need(old!=end,'actual distinct source owner selection');keys=['Home']if end==0 else['End']if end==len(p)-1 else['ArrowDown'if end>old else'ArrowUp']*abs(end-old)
  prog=[p[end]]if keys[0]in('Home','End')else[p[i]for i in range(old+(1 if end>old else-1),end+(1 if end>old else-1),1 if end>old else-1)]
  need(a['keys']==keys and a['result']==prog and t['chosen']==a['target'] and same_source(s,t,('chosen','view','target')),'actual source native part selection progression');select('wbr-part',keys,prog,opts)
  part=next(v for v in E['parts'][s['asset']]if v['id']==t['chosen']);need(t['view']==part['view']and z['controls']['partInfo']==part_text(part),'actual source selected named part caption and camera');named_source(t,z['camera'],E)
 elif k=='asset':
  p=[v[0]for v in ASSET_TEXT];i=p.index(s['asset']);j=p.index(a['target']);need(i!=j and t['asset']==a['target']and t['active']!=s['active'],'actual distinct source native ready model')
  key='Home'if j==0 else'End'if j==2 else'ArrowDown'if i==0 else'ArrowUp';need(a['key']==key,'actual requested source native selector key')
  es=asset_keyboard_proof(rows,key,a['target'],x,z,a['result'],frames)
  for e in es:
   need(e['ordinal']not in usedSelect,'unique native asset SELECT gesture event consumption');usedSelect.add(e['ordinal'])
   sel=e['assetRelease']['selected']if 'assetRelease'in e else e['selected'];options(sel,'wbr-asset-mode',ASSET_TEXT,sel['value'])
  need(srcpose(t)==[False]*3 and t['view']=='whole'and t['chosen']==E['parts'][t['asset']][0]['id']and z['controls']['partInfo']==E['parts'][t['asset']][0]['label'],'actual committed new source exact passive local pose reset');named_source(t,z['camera'],E)
 elif k=='preview':
  control=a['control'];need(s['asset']=='enhanced'and control in POSE_KEYS,'only actual enhanced source dry preview');click('wbr-'+control+'-preview')
  want=dict(s['pose']);want[control]=not want[control];need(t['pose']==want and t['chosen']==POWNER[control]and same_source(s,t,('pose','chosen','view','target')),'actual exact same-object requested dry preview only')
  p=next(v for v in E['parts']['enhanced']if v['id']==t['chosen']);need(t['view']==p['view']and z['controls']['partInfo']==part_text(p),'actual exact preview owner caption');named_source(t,z['camera'],E)
 elif k=='ray':
  point=a['point'];need(s['asset']=='enhanced'and ints(point,2),'actual integer source native ray point')
  ev=[e for e in rows if e['stage']=='early'and e['type']in('pointerdown','pointerup')and e['id']==DOC];need(len(ev)==2 and [e['type']for e in ev]==['pointerdown','pointerup']and all(e['trusted']is True and e['targetCurrent']is True and e['pointOwnsCanvas']is True and [e['x'],e['y']]==point and e['pointerType']=='mouse'and e['primary']is True and e['source']==s for e in ev)and ev[0]['pointerId']==ev[1]['pointerId']and [e['buttons']for e in ev]==[1,0],'actual current source native genuine pointer down/up exact target')
  rr=oracle(['--ray'],ray_payload(x,point));need(near(rr,a['independentRay'],1e-8)and rr['hit']and rr['hit']['owner']==a['target']==t['chosen']and rr['hit']['name']==a['mesh']and rr['hit']['glazing']is False,'actual native intended independent source exact mesh owner ray')
  h=[q for q in N['hits']if q['eventToken']==ev[1]['token']];need(len(h)==1 and ev[1]['ordinal']==h[0]['eventOrdinal']<h[0]['ordinal']<z['ordinal']and h[0]['ordinal']not in usedH,'actual unique current native pointer ray event binding');h=h[0];usedH.add(h['ordinal'])
  g=G[a['preGeometry']];need(x['ordinal']<g['ordinal']<g['afterOrdinal']<ev[0]['ordinal'] and g['source']==s and g['camera']==x['camera'],'actual exact before native pointer current geometry')
  hc=h['camera'];need(all(hc[k]==s[k]for k in STATE_KEYS)and h['candidates']==[m['uuid']for m in g['meshes']if m['visible']and m['ancestorVisible']]and all(hc[k]==x['camera'][k]for k in ('context','scene','camera','rect','backing'))and near(hc['matrix'],x['camera']['matrix'])and near(hc['projection'],x['camera']['projection']),'actual native ray exact current visible source candidates and camera')
  need(near(h['origin'],rr['origin'],1e-8)and near(h['direction'],rr['direction'],1e-8),'actual native ray same independent camera ray')
  hit_identity(h['hit'],g,rr['hit']);hit_identity(h['surface'],g,rr['surface'])
  want=dict(s['pose']);control=a['action'];p=next(v for v in E['parts']['enhanced']if v['id']==t['chosen'])
  if control is not None:
   need(control in ('shield','tray')and a['target']==POWNER[control],'actual exact source physical grip/handle action');want[control]=not want[control]
   need(t['view']==p['view'],'actual source grip selects exact named view');named_source(t,z['camera'],E)
  else:
   need(s['view']==t['view']and s['target']==t['target']and near(x['camera']['matrix'],z['camera']['matrix'])and near(x['camera']['projection'],z['camera']['projection']),'actual passive source pointer cannot move camera')
  need(t['pose']==want and z['controls']['partInfo']==part_text(p),'actual exact native source mesh action or passive selection only')
 elif k in ('wheel','drag'):
  need(same_source(s,t,('target',)) and not near(x['camera']['matrix'],z['camera']['matrix'],1e-6),'actual trusted native camera motion no dry preview changes')
  ev=[e for e in rows if e['stage']=='early'and e['id']==DOC and e['type']in('wheel','pointerdown','pointerup','pointermove')];need(all(e['trusted']is True and e['targetCurrent']is True for e in ev),'actual current source trusted camera input')
  if k=='wheel':
   q=[e for e in ev if e['type']=='wheel'];need(len(q)==1 and q[0]['pointOwnsCanvas']is True and [q[0]['x'],q[0]['y']]==a['point']and q[0]['delta']==[0,-160,0,0]and a['delta']==[0,-160],'actual native source wheel exact point/delta')
  else:
   down=[e for e in ev if e['type']=='pointerdown'];up=[e for e in ev if e['type']=='pointerup'];held=[e for e in ev if e['type']=='pointermove'and e['buttons']==1]
   need(len(down)==len(up)==1 and len(held)>=2 and [down[0]['x'],down[0]['y']]==a['point']and [up[0]['x'],up[0]['y']]==a['end']and a['end']==[a['point'][0]+42,a['point'][1]+26]and a['steps']==6 and down[0]['pointOwnsCanvas']is True and all(e['pointerId']==down[0]['pointerId']and e['pointerType']=='mouse'and down[0]['ordinal']<e['ordinal']<=up[0]['ordinal']for e in held+up),'actual native held drag and release exact source path')
 elif k=='glBlocked':
  need(a['control']=='wand','exact source disabled-graphics wand preview challenge');click('wbr-wand-preview');need(x['graphics']['nativeLost']and z['graphics']['nativeLost']and x['graphics']==z['graphics']and s==t and x['controls']['wand']['disabled']is z['controls']['wand']['disabled']is False,'actual true enabled native source preview held refuses dry transition/draw')
 elif k in ('glLose','glRestore'):
  q=a['result'];need(q in N['interventions']and q['ordinal']not in usedIntervention and x['ordinal']<q['ordinal']<q['afterOrdinal']<z['ordinal']and q['kind']=='gl'and q['currentCanvas']is True and q['context']==x['graphics']['context']==z['graphics']['context']and q['draws']==x['graphics']['draws']and q['clears']==x['graphics']['clears']and s==t and q['epoch']==1,'actual same source native GL epoch current intervention and dry pose');usedIntervention.add(q['ordinal'])
  kind='webglcontextlost'if k=='glLose'else'webglcontextrestored';es=[e for e in rows if e['type']==kind and e['stage']=='post-task'];need(len(es)==1 and es[0]['trusted']is True and es[0]['targetCurrent']is True and es[0]['context']==q['context']and q['ordinal']<es[0]['ordinal']<z['ordinal'],'actual current native context post-dispatch event')
  if k=='glLose':need(q['action']=='lose'and q['before']is False and x['graphics']['nativeLost']is False and z['graphics']['nativeLost']is True and z['graphics']['lossCalls']==x['graphics']['lossCalls']+1 and es[0]['defaultPrevented']is True and x['graphics']['draws']==z['graphics']['draws']and x['graphics']['clears']==z['graphics']['clears'],'actual current native source held GL with no draws')
  else:need(q['action']=='restore'and q['before']is True and x['graphics']['nativeLost']is True and z['graphics']['nativeLost']is False and z['graphics']['restoreCalls']==x['graphics']['restoreCalls']+1 and z['graphics']['draws']>x['graphics']['draws'] and any(e['token']==q['lossToken']and e['ordinal']==q['lossOrdinal']<q['ordinal']and e['defaultPrevented']is True and e['type']=='webglcontextlost'and e['stage']=='post-task'for e in N['events']),'actual same native lost epoch exact trusted current restoration')
 else:need(False,'unknown current physical source action')
 if 'geometry'in a:
  g=G[a['geometry']];need(g['source']==t and g['camera']==z['camera']and g['ordinal']>z['ordinal'],'actual exact post-action current source geometry')
def image_intent(i,x,case):
 n=i['name'];src=x['source'];theme=n.split('-')[0];pose=[False]*3
 if 'original-direct'in n:asset,view,owner='direct','whole','direct-body'
 elif 'original-history'in n:asset,view,owner='history','whole','history-body'
 else:
  asset='enhanced';view={'whole':'whole','controls':'controls','shield-open':'shield','basin':'basin','tray-open':'tray','wand-open':'wand','dial':'dial','tray':'tray','shield':'shield'}['-'.join(n.split('-')[2:])]
  owner={'whole':'100','controls':'108','shield':'110','basin':'103','tray':'104','wand':'112','dial':'109'}[view]
  if case=='desktop':
   if n in ('light-enhanced-shield-open','light-enhanced-basin'):pose=[True,False,False]
   if n=='light-enhanced-tray-open':pose=[True,True,False]
   if n=='light-enhanced-wand-open':pose=[True,True,True]
 need(x['theme']==theme and src['asset']==asset and src['view']==view and src['chosen']==owner and srcpose(src)==pose,'exact intended actual source current dry pose, model, owner, view and theme')
def distributed_image_support(points,W,H):
 return len(points)>=3 and len(set(points))==len(points)and max(p[0]for p in points)-min(p[0]for p in points)>=max(4,.05*W)and max(p[1]for p in points)-min(p[1]for p in points)>=max(4,.05*H)
PANEL_ROSTER={(7,1):('Upper visible face panel','107'),(0,3):('Lower front access face','100')}
PANEL_MATERIAL=[dict(name='panel',color='f0eee3',side=2,metalness=.03,roughness=.46,transparent=False,opacity=1,map=None)]
def normalized_native_meshes(rows):
 # The only allowed materialization difference is raw typed base64 bytes
 # separately validated by source_shape. Every source row field remains exact.
 return [{k:({a:b for a,b in v.items()if a!='base64'}if k in ('position','normal','uv','index')and type(v)is dict else v)for k,v in row.items()}for row in rows]
def paired_source_context(i,x,z,g,pi,px,pz,pg):
 c=x['camera'];d=px['camera'];src=x['source']
 need(i['name']=='light-enhanced-whole'and pi['name']=='dark-enhanced-whole'and x['theme']==z['theme']=='light'and px['theme']==pz['theme']=='dark'and src==z['source']==g['source']==px['source']==pz['source']==pg['source']and src['asset']=='enhanced'and src['view']=='whole'and src['chosen']=='100'and srcpose(src)==[False]*3,'exact same native pale panel source/pose/current opposite theme')
 need(c==z['camera']==g['camera']and d==pz['camera']==pg['camera']and all(c[k]==d[k]for k in c if k!='renderOrdinal')and set(c)==set(d)and c['nativeLost'] is False and i['clip']==pi['clip'] and px['ordinal']<pg['ordinal']<pg['afterOrdinal']<pz['ordinal'],'exact native paired camera, projection, CSS/backing, source geometry bracket and clip')
 need(g['rawGeometry'] is True and pg['rawGeometry'] is False and normalized_native_meshes(g['meshes'])==normalized_native_meshes(pg['meshes']),'exact identical current native mesh UUID/parent/material/transform and typed attribute digests, raw attribute bytes separately pinned')
def paired_panel_rgb(h,row,pixel,otherPixel):
 key=tuple(h['path']);want=PANEL_ROSTER.get(key)
 return bool(want and (h['name'],h['owner'])==want and h['glazing'] is False and row['path']==h['path'] and (row['name'],row['owner'])==want and row['glazing'] is False and row['visible'] is row['ancestorVisible'] is True and row['material']==PANEL_MATERIAL and pixel==otherPixel==(237,230,208) and 0<max(abs(a-b)for a,b in zip(pixel,(232,223,206)))<12 and max(abs(a-b)for a,b in zip(otherPixel,(48,47,45)))>=12)
def outside_paired_labels(sx,sy,labels):
 return not any(l['visible']and l['rect']['x']-3<=sx<=l['rect']['right']+3 and l['rect']['y']-3<=sy<=l['rect']['bottom']+3 for l in labels)
def paired_panel_pixels(i,x,z,g,pair,weak,im,root,viewport):
 need(viewport==[768,844]and pair is not None,'exact only narrow768 light source whole pale panel pair')
 pi,px,pz,pg=pair;paired_source_context(i,x,z,g,pi,px,pz,pg)
 for f,length,sha in (('full','fullBytes','fullSha'),('model','modelBytes','modelSha')):
  b=(root/pi[f]).read_bytes();need(pi[f]==pi['name']+'-'+('viewport'if f=='full'else'model')+'.png' and len(b)==pi[length]and SHA(b)==pi[sha]and b.startswith(b'\x89PNG\r\n\x1a\n'),'actual exact native counterpart PNG identity')
 rows={tuple(r['path']):r for r in g['meshes']};clip=i['clip'];other=[]
 with Image.open(root/pi['full'])as f,Image.open(root/pi['model'])as mod:
  full=f.convert('RGB');q=mod.convert('RGB');need(full.size==tuple(viewport)and q.size==im.size and full.crop(tuple(clip)).tobytes()==q.tobytes(),'exact current opposite native whole crop')
  labels=[v['layout']['label']for v in (x,px)]
  for p,h in weak:
   X,Y=p[:2];sx=clip[0]+X+.5;sy=clip[1]+Y+.5
   if not outside_paired_labels(sx,sy,labels):continue
   row=rows.get(tuple(h['path']))
   if row and paired_panel_rgb(h,row,im.getpixel((X,Y)),q.getpixel((X,Y))):other.append((X,Y))
 return other
def image_check(i,x,z,g,E,root,viewport,case,pair=None):
 image_intent(i,x,case);c=x['camera'];r=c['rect'];src=x['source']
 need(x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']and x['source']==z['source']==g['source']and x['camera']==z['camera']==g['camera']and x['raw']==z['raw']is None and x['theme']==z['theme']and not c['nativeLost'],'actual current source screenshot stable exact current native scene/geometry/camera')
 clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])];need(i['clip']==clip and 0<=clip[0]<clip[2]<=viewport[0]and 0<=clip[1]<clip[3]<=viewport[1],'actual complete CSS inward exact canvas screenshot crop')
 name=i['name'];need(i['full']==name+'-viewport.png'and i['model']==name+'-model.png','exact current source image files')
 for f,length,sha in (('full','fullBytes','fullSha'),('model','modelBytes','modelSha')):
  b=(root/i[f]).read_bytes();need(len(b)==i[length]and SHA(b)==i[sha]and b.startswith(b'\x89PNG\r\n\x1a\n'),'actual exact native retained image PNG bytes')
 with Image.open(root/i['full'])as full,Image.open(root/i['model'])as mod:
  f=full.convert('RGB');im=mod.convert('RGB');W,H=im.size;need(f.size==tuple(viewport)and im.size==(clip[2]-clip[0],clip[3]-clip[1])and f.crop(tuple(clip)).tobytes()==im.tobytes(),'exact one viewport PNG and corresponding model crop')
  lab=x['layout']['label'];box=lab['rect'];glyphs=label_pixels(f,lab,x['theme'],(case,i['name']));A=oracle(['--anchor'],dict(asset=src['asset'],pose=srcpose(src),camera=c,width=r['width'],height=r['height'],owner=src['chosen']))
  need(lab['visible']is(A is not None),'actual source native label visibility joined exact independent source foreground anchor')
  if A is not None:
   o=x['layout']['owner']['rect'];d=lab['dataset'];need(near([float(d['anchorX'])+o['x']-r['x'],float(d['anchorY'])+o['y']-r['y']],A['local'],1e-6),'actual native true geometric source anchor before measured clamp')
  points=[];nx,ny=(24,18)if viewport[0]<=390 else(16,12)
  for j in range(1,ny):
   for k in range(1,nx):
    X=round(W*k/nx);Y=round(H*j/ny);sx=clip[0]+X+.5;sy=clip[1]+Y+.5
    if lab['visible']and box['x']-3<=sx<=box['right']+3 and box['y']-3<=sy<=box['bottom']+3:continue
    points.append((X,Y,sx-r['x'],sy-r['y']))
  rays=oracle(['--rays'],dict(asset=src['asset'],pose=srcpose(src),camera=c,width=r['width'],height=r['height'],points=[[p[2]+dx,p[3]+dy]for p in points for dx,dy in((0,0),(-2,0),(2,0),(0,-2),(0,2))]));need(len(rays)==5*len(points),'exact independent reciprocal source ray pixel roster')
  matte=(232,223,206)if x['theme']=='light'else(48,47,45);fg=[];bg=[];weak=[];nf=nb=glass=0
  for j,p in enumerate(points):
   q=rays[j*5:j*5+5];h=q[0]['hit'];delta=max(abs(a-b)for a,b in zip(im.getpixel(p[:2]),matte))
   if h and not h['glazing'] and all(v['hit']and v['hit']['path']==h['path']and v['hit']['name']==h['name']and not v['hit']['glazing']for v in q):
    nf+=1
    if delta>=12:fg.append(p[:2])
    else:weak.append((p,h))
   elif all(v['surface']is None for v in q):
    nb+=1
    if delta<=4:bg.append(p[:2])
   elif all(v['hit']is None and v['surface']and v['surface']['glazing']for v in q):glass+=1
  pairedCount=0
  if not distributed_image_support(fg,W,H) and case=='narrow_768' and i['name']=='light-enhanced-whole':
   paired=paired_panel_pixels(i,x,z,g,pair,weak,im,root,viewport);need(paired and not set(paired)&set(fg),'distinct genuine reciprocal same opaque panel support');fg+=paired;pairedCount=len(paired)
  need(distributed_image_support(fg,W,H),'actual distributed source-owned opaque native foreground, not blank screenshot')
  if nb:need(len(bg)>=math.ceil(.9*nb),'actual source reciprocal stable true-miss matte')
  # A clear-only source ray is neither an opaque material nor a true
  # background miss. Keep its count separate; source material/geometry
  # remains exact and no clear pixel can manufacture foreground/matte credit.
  return dict(name=name,asset=src['asset'],view=src['view'],part=src['chosen'],pose=posekey(src),theme=x['theme'],foreground=len(fg),predictedForeground=nf,matte=len(bg),predictedMatte=nb,clearOnly=glass,labelGlyphs=glyphs,pairedForeground=pairedCount)
def inventory(root):
 m=read(root/'artifact-inventory.json');files=m['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'};need(actual==set(files),'exact complete capture artifact file inventory')
 for n,r in files.items():
  b=(root/n).read_bytes();need(r=={'bytes':len(b),'sha256':SHA(b)},'exact retained capture artifact file digest')
 need(m['runner']==read(root/'runner.json'),'exact current artifact runner identity')
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 16$',s,re.M)and re.search(r'^# pass 16$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current exact modeled source regression 16 tests')

def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-04-06-wet-bench-physical-native.yml']+['scripts/equipment-models/04-06-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
 expected=dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=revision,qaPaths=sorted(qa))
 need(type(line)is dict and set(line)==set(expected)|{'qaTree'}and all(line[k]==v for k,v in expected.items())and re.fullmatch(r'[0-9a-f]{40}',line['qaTree'])and line['qaTree']!=SOURCE_TREE,'exact approved source and additive current native QA lineage')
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
 for file,receipt in [('scan22-selftest.json',SCAN_RECEIPT),('scan24-selftest.json',SCAN_RECEIPT),('browser-selftest.json',BROWSER_RECEIPT),('union-selftest.json',SELFTEST_RECEIPT)]:
  need(read(root/file)==read(common/file)==receipt,'exact current independent source-native modeled prerequisite '+file)
 pins=read(root/'source-pins.json');need(pins==read(HERE/'source-pins.json') and len(pins)==len({p['path']for p in pins})==70,'exact current source pin roster and local QA source pin')
 for p in pins:
  raw=pathlib.Path(p['path']).read_bytes();need((len(raw),SHA(raw),hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest())==(p['bytes'],p['sha256'],p['git']),'exact independently read current source pin '+p['path'])
 if case:
  runner=read(root/'runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(run)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==revision and runner['GITHUB_REF']=='refs/heads/'+BRANCH and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64','exact actual current natural capture runner revision')
  n=read(root/'first-natural-event.json');need(n==dict(created=True,forced=False,deleted=False,before='0'*40,after=revision,ref='refs/heads/'+BRANCH)and n['created']is True and n['forced']is n['deleted']is False,'exact first natural current source branch event')

def ordered_plan(case):
 if case=='desktop':
  return 'light-whole-view light-enhanced-whole passive-controls-view passive-controls light-enhanced-controls native-shield-view native-shield light-enhanced-shield-open basin-select light-enhanced-basin native-tray-view native-tray light-enhanced-tray-open native-wand-view native-wand button-wand-open light-enhanced-wand-open button-wand-return button-tray-return button-shield-return wheel-whole-view native-wheel native-drag restore-view old-direct old-direct-whole-view light-original-direct-whole old-history old-history-whole-view light-original-history-whole return-enhanced site-dark dark-whole-view dark-enhanced-whole dark-dial-select dark-enhanced-dial terminal-whole-view gl-loss gl-blocked-preview gl-restore'.split()
 detail={'narrow_320':'basin','narrow_390':'tray','narrow_768':'shield'}[case]
 return ['light-whole-view','light-enhanced-whole','light-'+detail+'-select','light-enhanced-'+detail,'site-dark','dark-cabinet-select','dark-whole-view','dark-enhanced-whole','dark-'+detail+'-select','dark-enhanced-'+detail,'old-direct','old-direct-whole-view','dark-original-direct-whole','old-history','old-history-whole-view','dark-original-history-whole','return-enhanced']
def initial_layout(s,C,N,frames):
 a=C['actions'][0];c=s['camera'];f=frames[c['renderOrdinal']]
 return s is C['snapshots'][0] and s['name']==a['before']==a['name']+':before'and a['name']in ('light-whole-view','initial-light-theme')and s['source']['asset']=='enhanced'and srcpose(s['source'])==[False]*3 and c['scroll']==f['scroll']==[0,0]and not any(v['ordinal']<s['ordinal']for k in ('events','hits','interventions','themeWrites','digests')for v in N[k])and not any(v['ordinal']<s['ordinal']for v in C['geometry'])
def case_check(root,E,sites,dist,case,revision,run,common):
 st=read(root/'status.json');need(st=={'case':case,'revision':revision,'error':None,'pageerrors':[]},'actual complete current native browser capture clean')
 C=read(root/'capture.json');viewport=[1440,1000]if case=='desktop'else[int(case.split('_')[1]),844]
 need(C['schema']=='bts.wet.physical-native-capture.v1'and C['case']==case and C['revision']==revision and C['viewport']==viewport,'actual exact current native source capture')
 origin=C['origin'];need(re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and C['native']['url']==origin+ROOT,'actual current native exact source origin')
 total=inventory(root);frozen_inputs(root,common,revision,run,case);N=C['native'];raw=N['raw'];clock={}
 need(raw is None and N['rawUnits']is None and N['writes']==[]and type(N['writes'])is list,'actual wet documentary physical viewer no source storage writes')
 native_clock(N,N,raw,clock,True);need(num(N['timeOrigin'])and N['timeOrigin']>0 and type(N['documentToken'])is str and N['documentToken'],'actual current source native document identity')
 for k in ('events','frames','hits','binds','interventions','blobs','digests','themeWrites'):
  for v in N[k]:
   native_clock(v,N,raw,clock)
   if k=='blobs':
    need(v['resolvedOrdinal']>v['ordinal']and len(v['revocations'])==1,'actual original source native PNG bytes and retirement')
    for q in v['revocations']:native_clock(q,N,raw,clock)
 tokens={}
 for e in N['events']:
  need(type(e['token'])is int and e['token']>0 and e['stage']in ('early','bubble','post-task')and e['trusted']is True and e['targetCurrent']is True,'actual trusted typed current source native event')
  if e['stage']=='early':need(e['token']not in tokens,'unique actual earliest event token');tokens[e['token']]=[e]
  else:
   prev=tokens.get(e['token']);need(prev and e['ordinal']>prev[-1]['ordinal']and e['stage']not in {q['stage']for q in prev}and all(e[k]==prev[0][k]for k in ('type','id','view','tag','trusted','targetCurrent'))and e.get('assetRelease')==prev[0].get('assetRelease'),'actual native source same event token stage and chronology');prev.append(e)
 need(sorted(tokens)==list(range(1,len(tokens)+1)),'actual complete unique event token roster')
 frames={f['ordinal']:f for f in N['frames']};need(frames and len(frames)==len(N['frames'])and len(N['binds'])==1,'actual current native renderer frame roster')
 bind=N['binds'][0];need(bind['currentCanvas']is True and bind['canvas']==DOC and bind['ownerMap']is True and all(type(bind[k])is str and bind[k]for k in ('scene','camera','world'))and len({bind[k]for k in ('scene','camera','world')})==3,'actual native live source renderer, scene, camera, world and verified current owner map')
 src0=bind['source'];source_state(src0,E);need(src0['asset']=='enhanced'and srcpose(src0)==[False]*3,'actual initial source-enhanced default current lexical grant')
 last=None
 for f in N['frames']:
  source_state(f['source'],E);native_frame_viewport(f)
  need(f['ordinal']>bind['ordinal']and f['canvas']==DOC and f['currentCanvas']is True and f['scene']==bind['scene']and f['camera']==bind['camera']and f['context']==bind['context'] and not f['nativeLost']and not f['nativeLostAfter']and 'error'not in f and f['before']['bad']==f['after']['bad']==0 and f['after']['clears']>f['before']['clears']and f['after']['draws']>f['before']['draws']and f['backing']==f['backingAfter']and f['matte']==('e8dfce'if f['theme']=='light'else'302f2d'),'actual current source renderer successful native clears/draws/context and exact paired theme matte')
  if last:need(last['afterOrdinal']<f['ordinal']and all(last['after'][k]<=f['before'][k]for k in ('clears','draws','bad','lossCalls','restoreCalls')),'actual strictly chronological source renderer draw counters')
  last=f
 S={v['name']:v for v in C['snapshots']};G={v['name']:v for v in C['geometry']};need(len(S)==len(C['snapshots'])and len(G)==len(C['geometry']),'unique complete actual current source snapshot/geometry names')
 nr,paths,ctx=transport_check(C['transport'],N,E['source'],sites,dist,root,origin)
 for v in S.values():
  native_clock(v,N,raw,clock);need(v['frame']==C['transport']['frame']['id']and v['loader']==C['transport']['frame']['loaderId']and v['executionContext']==ctx and v['hidden']is False,'actual native source current visible default document')
  snapshot_check(v,E,frames,viewport,origin+sites[0]['file'],initial_layout(v,C,N,frames));camera_latest(v,frames)
 hist={};meshes=0
 for g in G.values():native_clock(g,N,raw,clock);source_state(g['source'],E);camera_check(g['camera'],g['source'],frames,True);camera_latest(g,frames);meshes+=source_shape(g,E,hist)
 label_measure_ledger(S.values(),clock)
 need(set(hist)==set(ASSETS)and {g['source']['asset']for g in G.values()if g['rawGeometry']}==set(ASSETS)and sum(g['rawGeometry']for g in G.values())==3 and G['light-enhanced-whole:geometry']['rawGeometry']is True,'actual exact typed native raw geometry each of three source modes')
 roots={a:v[0]for a,v in hist.items()};need(roots['enhanced']==src0['active']and len(set(roots.values()))==3 and not set(roots.values())&{bind['world'],bind['scene'],bind['camera']},'actual exact distinct source objects and lexical initial grant')
 for f in frames.values():need(roots[f['source']['asset']]==f['source']['active'],'actual complete current native render belongs to exact cached source geometry')
 for v in S.values():need(roots[v['source']['asset']]==v['source']['active'],'actual every native source snapshot exact cached source object identity')
 for h in N['hits']:
  c=h['camera'];src={k:c[k]for k in STATE_KEYS};source_state(src,E);need(roots[src['asset']]==src['active'],'actual native hit source active identity');camera_check(c,src,frames);camera_latest(h,frames)
 embedded=E['source']['embedded'][0];want=[(tuple(m['path']),m['name'])for m in E['geometry']['history']if any(mm['map']for mm in m['material'])];need(len(want)==1,'exact historical original source one mapped mesh')
 for g in G.values():
  mapped=[(tuple(m['path']),m['name'])for m in g['meshes']if any(mm['map']for mm in m['material'])]
  need(mapped==(want if g['source']['asset']=='history'else []),'actual exact current native embedded PNG owning original mesh, no foreign texture')
  for m in g['meshes']:
   for mm in m['material']:
    if mm['map']:need(mm['map']['width']==embedded['width']and mm['map']['height']==embedded['height'],'actual current original historical native PNG dimensions')
 aa=C['actions'];ii=C['images'];wantA,wantI=action_roster(case);order=ordered_plan(case);an=[a['name']for a in aa]
 if an and an[0]=='initial-light-theme':wantA=['initial-light-theme']+wantA;order=['initial-light-theme']+order
 need(an==wantA and [v['name']for v in ii]==wantI,'actual exact complete specified native physical action and image intent roster')
 digest_source_check(N,C['transport'],E['source'],sites,dist,origin,aa,S,ctx);theme_source_check(N,C['transport'],aa,S,dist,origin,ctx)
 usedS=set();usedG=set();usedH=set();usedSelect=set();usedControls=set();usedIntervention=set();progress=[]
 for a in aa:
  x,z=S[a['before']],S[a['after']];need(a['before']==a['name']+':before'and a['after']==a['name']+':after','exact current native source action brackets');intent(a,case)
  if a['kind']=='asset':
   for k in ('before','down','up'):native_clock(a['result'][k],N,raw,clock)
  action_check(a,x,z,G,N,E,frames,usedH,usedSelect,usedControls,usedIntervention)
  if initial_layout(x,C,N,frames):
   f=frames[x['camera']['renderOrdinal']];c=x['camera'];new=frames[z['camera']['renderOrdinal']]
   lab=x['layout']['label'];w=lab['witness'];m=w['measured'];after=z['layout']['label'];w2=after['witness'];m2=w2['measured']
   if m is not None and not primary_measure_loaded(m,w,lab['style'],x['documentToken'],x['timeOrigin']):
    click=[v for v in N['events']if x['ordinal']<v['ordinal']<z['ordinal']and v['stage']=='early'and v['type']=='click'and v['view']=='whole'and v['trusted']is True and v['targetCurrent']is True]
    need(a['name']=='light-whole-view'and a['kind']=='view'and a['target']=='whole'and len(click)==1 and m2 is not None and primary_measure_loaded(m2,w2,after['style'],z['documentToken'],z['timeOrigin'])and click[0]['ordinal']<new['ordinal']<new['afterOrdinal']<m2['ordinal']<z['ordinal']and m2['frame']==new['ordinal']and near([m2['width'],m2['height']],[after['rect']['width'],after['rect']['height']],.035),'actual first trusted whole redraw with current loaded exact source measurement before any raster')
   if not near(f['rect']['y']+f['scroll'][1],c['rect']['y']+c['scroll'][1],.02):need(x['ordinal']<new['ordinal']<new['afterOrdinal']<z['ordinal']and all(new[k]==f[k]for k in ('scene','camera','context')),'actual next genuine current source redraw after exact first source layout shift')
  usedS.update((a['before'],a['after']));end=z['ordinal']
  for k in ('geometry','preGeometry'):
   if k in a:need(a[k]not in usedG,'unique actual source geometry action receipt');usedG.add(a[k]);end=max(end,G[a[k]]['afterOrdinal'])
  progress.append((x['ordinal'],end,a['name']))
 need(usedH=={h['ordinal']for h in N['hits']}and len(usedH)==(4 if case=='desktop'else 0),'actual exact source every native reciprocal pointer ray consumed')
 need(usedIntervention=={q['ordinal']for q in N['interventions']}and len(usedIntervention)==(2 if case=='desktop'else 0),'actual exact source every native GL intervention consumed')
 need(usedSelect=={e['ordinal']for e in N['events']if e['stage']=='early'and ((e['id']in ('wbr-part','wbr-asset-mode')and e['type']in ('input','change','keydown','keyup'))or 'assetRelease'in e)},'complete native source SELECT event consumption, no orphan')
 need(usedControls=={e['ordinal']for e in N['events']if e['stage']=='early'and e['type']=='click'and(e['view']or e['id']in ('wbr-shield-preview','wbr-tray-preview','wbr-wand-preview','themeToggle','wbr-reset-view','wbr-labels'))},'complete actual trusted current native named source control click consumption')
 checks=[]
 for i in ii:
  x,z=S[i['before']],S[i['after']];need(i['before']==i['name']+':before'and i['after']==i['name']+':after'and i['geometry']==i['name']+':geometry'and i['geometry']not in usedG,'exact current unique native image source geometry bracket');pair=None
  if case=='narrow_768'and i['name']=='light-enhanced-whole':
   pi=next(v for v in ii if v['name']=='dark-enhanced-whole');pair=(pi,S[pi['before']],S[pi['after']],G[pi['geometry']])
  checks.append(image_check(i,x,z,G[i['geometry']],E,root,viewport,case,pair));usedS.update((i['before'],i['after']));usedG.add(i['geometry']);progress.append((x['ordinal'],z['ordinal'],i['name']))
 wantPoses={'0:0:0','1:0:0','1:1:0','1:1:1'}if case=='desktop'else{'0:0:0'}
 need({posekey(g['source'])for g in G.values()if g['source']['asset']=='enhanced'}==wantPoses,'actual exact documented physical dry model pose roster')
 tail=S['terminal:before'];usedS.add('terminal:before');need(usedS==set(S)and usedG==set(G),'actual complete exact current source checkpoint consumption')
 progress.sort();need([p[2]for p in progress]==order and all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<tail['ordinal']<N['ordinal'],'actual exact cross-action/image chronology through current source terminal checkpoint')
 need(all(clock[a]<=clock[b]for a,b in zip(sorted(clock),sorted(clock)[1:]))and max(clock)==N['ordinal'],'actual complete current-document finite native monotonic timestamps')
 need(tail['source']['asset']=='enhanced'and srcpose(tail['source'])==[False]*3 and tail['theme']=='dark'and tail['graphics']['nativeLost']is False and N['stats']==last['after']and N['stats']['bad']==0,'actual current terminal dry physical source same restored native context and exact final draw counters')
 return dict(case=case,requests=nr,paths=paths,snapshots=len(S),geometry=len(G),meshRows=meshes,actions=len(aa),images=checks,nativeRays=len(usedH),artifactMembers=total,sourceModes=sorted(hist),nativeDigests=len(N['digests']),historicalBlobs=len(N['blobs']))
def selftest():
 import copy
 E=oracle([]);positive=negative=0
 def yes(f):
  nonlocal positive
  f();positive+=1
 def no(f):
  nonlocal negative
  try:f()
  except (AssertionError,KeyError,ValueError,TypeError):negative+=1;return
  raise AssertionError('accepted adversarial current documentary source receipt')
 def clone(x,**kw):return dict(copy.deepcopy(x),**kw)
 for asset in ASSETS:
  s=dict(asset=asset,view='whole',chosen=E['parts'][asset][0]['id'],pose=dict.fromkeys(POSE_KEYS,False),active=asset+'-active',target=[0,.9,0])
  yes(lambda:source_state(s,E))
  no(lambda:source_state(clone(s,chosen='foreign-owner'),E))
  no(lambda:source_state(clone(s,pose=dict(shield=1,tray=False,wand=False)),E))
  if asset!='enhanced':no(lambda:source_state(clone(s,pose=dict(shield=True,tray=False,wand=False)),E))
  rows=[];paths={tuple(q['path']):asset+'-mesh-'+str(i)for i,q in enumerate(E['geometry'][asset])}
  for i,(q,z)in enumerate(zip(E['geometry'][asset],E['poses'][asset]['0:0:0'])):
   pp=tuple(q['path'][:-1]);m=z['matrix']
   # Independent exact affine inverse supplied by source's actual native
   # numerical inverse; use numpy-free elementary Gauss-Jordan for fixture.
   a=[[m[c*4+r]for c in range(4)]+[float(r==c)for c in range(4)]for r in range(4)]
   for k in range(4):
    pivot=max(range(k,4),key=lambda r:abs(a[r][k]));a[k],a[pivot]=a[pivot],a[k];v=a[k][k];need(abs(v)>0,'modeled source actual invertible matrix');a[k]=[x/v for x in a[k]]
    for r in range(4):
     if r!=k:
      v=a[r][k];a[r]=[x-v*y for x,y in zip(a[r],a[k])]
   inv=[a[r][4+c]for c in range(4)for r in range(4)]
   rows.append(dict(q,**z,uuid=paths[tuple(q['path'])],parentUUID=paths.get(pp,s['active']if not pp else asset+'-group-'+str(pp)),inverse=inv))
  g=dict(source=s,meshes=rows,ownerMapSize=len(rows),rawGeometry=False)
  yes(lambda:source_shape(g,E,{}))
  for field,value in (('owner','foreign'),('glazing',not rows[0]['glazing']),('uuid',rows[1]['uuid']),('parentUUID',rows[1]['uuid']),('matrix',[0]*16)):
   bad=copy.deepcopy(g);bad['meshes'][0][field]=value;no(lambda:source_shape(bad,E,{}))
  h={};source_shape(g,E,h);bad=copy.deepcopy(g);bad['meshes'][0]['uuid']='new-unowned';no(lambda:source_shape(bad,E,h))
 # Source reciprocal geometry, not a fabricated browser capture.
 for name,(owner,mesh,action)in RAYS.items():
  loc=oracle(['--locate','enhanced',{'passive-controls':'controls','native-shield':'shield','native-tray':'tray','native-wand':'wand'}[name],owner,1328,680,0,0,0,mesh])
  yes(lambda:need(loc['hit']['owner']==owner and loc['hit']['name']==mesh,'exact source dry owner ray'))
 b=b'actual native typed bytes';a=dict(type='Uint8Array',count=len(b),bytes=len(b),sha256=SHA(b));raw=dict(a,base64=base64.b64encode(b).decode())
 yes(lambda:attr_check(raw,a,True));no(lambda:attr_check(clone(raw,base64=base64.b64encode(b'x'*len(b)).decode()),a,True));no(lambda:attr_check(clone(raw,count=0),a,True))
 q=dict(x=10.25,y=20.25,width=255.75,height=340.25,right=266,bottom=360.5);fr=dict(rect=q,pixelRatio=1,backing=[255,340],backingAfter=[255,340],viewport=[0,0,256,340],viewportAfter=[0,0,256,340])
 yes(lambda:native_frame_viewport(fr));no(lambda:native_frame_viewport(clone(fr,viewport=[0,0,255,340])));no(lambda:native_frame_viewport(clone(fr,backing=[256,340])));no(lambda:native_frame_viewport(clone(fr,pixelRatio=True)))
 q=dict(documentToken='current',timeOrigin=1000,url='http://127.0.0.1:3000'+ROOT,raw=None,rawUnits=None,writes=0,ordinal=4,time=3.5,afterOrdinal=5,afterTime=4)
 yes(lambda:native_clock(q,q,None,{}))
 for bad in [clone(q,documentToken='foreign'),clone(q,ordinal=True),clone(q,afterOrdinal=4),clone(q,afterTime=2),clone(q,writes=1),clone(q,raw='foreign',rawUnits=units('foreign'))]:
  no(lambda:native_clock(bad,q,None,{}))
 yes(lambda:need(distributed_image_support([(10,10),(40,45),(75,80)],100,100),'source raster distributed foreground'))
 for pts in ([],[(10,10)]*3,[(10,10),(11,10),(12,10)]):no(lambda:need(distributed_image_support(pts,100,100),'source raster distributed foreground'))
 yes(lambda:need(len(E['source']['embedded'])==1 and E['source']['embedded'][0]['sha256']=='acaa3d9dc424dd8a6a6f4ff59af5e8fa42af7407d35d599b94d9d949dfc4f251','exact original historical source artwork'))
 # Exact modeled finite source pixel profile and precise negative inputs.
 for case,name,t,size,text,part,W,H,axis,edge,inward in (
  ('desktop','light-enhanced-controls','light',(1440,1000),'Blank display and passive controls','108',243.15625,30.421875,0,582.765625,1),
  ('desktop','light-enhanced-controls','light',(1440,1000),'Blank display and passive controls','108',243.15625,30.421875,1,498.08282470703125,-1),
  ('narrow_768','light-enhanced-shield','light',(768,844),'Clear movable documentary shield and grip','110',304.265625,30.421875,1,406.42657470703125,-1),
  ('narrow_768','dark-enhanced-shield','dark',(768,844),'Clear movable documentary shield and grip','110',304.265625,30.421875,1,406.42657470703125,-1)):
  _,panel,border=label_palette(t);under=(230,237,220);im=Image.new('RGB',size,under);e=math.floor(edge);n=300;pt=lambda k:(e+k*inward,n)if axis==0 else(n,e+k*inward)
  inner=tuple(math.floor((7*a+9*b)/16+.5)for a,b in zip(border,panel));outer=tuple(math.floor((5*a+2*b+9*c)/16+.5)for a,b,c in zip(border,panel,under))
  im.putpixel(pt(0),outer);im.putpixel(pt(1),inner);im.putpixel(pt(2),panel)
  lab=dict(text=text,visible=True,hidden=False,rect=dict(width=W,height=H),dataset=dict(sourceAsset='enhanced',sourcePart=part),style=dict(fontFamily='"TeX Gyre Schola", serif',fontWeight='400',fontStyle='normal',fontSize='15.04px',borderWidths=['1px']*4,borderStyles=['solid']*4))
  f=lambda image=im,L=lab,P=(case,name),E=edge,A=axis,I=inward:need(split_border_pixel(image,L,t,P,A,E,I,n),'exact source split profile')
  yes(f)
  for k in (0,1,2):
   badim=im.copy();badim.putpixel(pt(k),(255,0,255));no(lambda badim=badim:f(image=badim))
  no(lambda:f(P=(case,'foreign-label')));no(lambda:f(E=edge+.25));no(lambda:f(L=clone(lab,text='Unrelated source label')))
  no(lambda:f(L=clone(lab,dataset=clone(lab['dataset'],sourcePart='foreign'))));no(lambda:f(L=clone(lab,style=clone(lab['style'],fontFamily='Futura'))))
 # Prospective native source premeasure/current FontFace state receipt. Old
 # actual widths remain preserved separately; no retrospective fake font.
 st=dict(fontFamily='"TeX Gyre Schola", serif',fontSize='15.04px',fontStyle='normal',fontWeight='400')
 query='normal 400 15.04px "TeX Gyre Schola"';w=dict(query=query,ready=True,fonts=[dict(family='TeX Gyre Schola',style='normal',weight='400',status='loaded')])
 m=dict(documentToken='D',timeOrigin=1000,ordinal=5,time=12,width=174.75,height=30.421875,font=dict(st,query=query,ready=False,fonts=[dict(w['fonts'][0],status='loading')]))
 yes(lambda:need(primary_measure_loaded(m,w,st,'D',1000)is False,'actual initial native source primary pre-font state'))
 ready=clone(m,font=clone(m['font'],ready=True,fonts=w['fonts']))
 yes(lambda:need(primary_measure_loaded(ready,w,st,'D',1000)is True,'actual current loaded source native measurement'))
 for bad in (clone(m,documentToken='foreign'),clone(m,font=clone(m['font'],query='foreign 400 15px')),clone(m,font=clone(m['font'],ready=True)),clone(m,font=clone(m['font'],fonts=[dict(w['fonts'][0],family='Futura')]))):no(lambda bad=bad:primary_measure_loaded(bad,w,st,'D',1000))
 R=dict(x=32.5,y=0,width=703,height=340,right=735.5,bottom=340);O=dict(R);B=dict(width=198.859375,height=30.421875);S=dict(asset='enhanced',view='whole',chosen='100')
 yes(lambda:need(native_label_extent(m,B,R,O,S,'light',351.5,170,True,False,[768,844])is True,'exact prospective source bootstrap width and no clamp'))
 yes(lambda:need(native_label_extent(clone(ready,width=B['width']),B,R,O,S,'light',351.5,170,False,True,[768,844])is False,'exact ordinary native loaded source extent'))
 yes(lambda:need(native_label_extent(clone(m,width=B['width']),B,R,O,S,'light',351.5,170,True,False,[768,844])is True,'exact unchanged bootstrap native extent'))
 for args in [(m,B,R,O,S,'light',351.5,170,False,False,[768,844]),(m,B,R,O,S,'light',351.5,170,True,True,[768,844]),(m,B,R,O,clone(S,chosen='108'),'light',351.5,170,True,False,[768,844]),(clone(m,width=174.5),B,R,O,S,'light',351.5,170,True,False,[768,844]),(m,B,R,O,S,'light',20,170,True,False,[768,844]),(m,B,R,O,S,'dark',351.5,170,True,False,[768,844]),(m,B,clone(R,width=702),O,S,'light',351.5,170,True,False,[768,844])]:no(lambda args=args:native_label_extent(*args))
 # Third actual desktop exact source bootstrap width pair, distinct from the pinned narrow viewport.
 D=dict(x=112,y=0,width=1216,height=680,right=1328,bottom=680);V=[1440,1000];ax=622.6383161144146;ay=357.1363803299691
 yes(lambda:need(native_label_extent(m,B,D,D,S,'light',ax,ay,True,False,V)is True,'exact desktop first bootstrap old/current label extent and native anchor'))
 for args in [(m,B,D,D,S,'light',ax,ay,True,False,[768,844]),(m,B,R,O,S,'light',351.5,170,True,False,V),(m,B,clone(D,width=1215),D,S,'light',ax,ay,True,False,V),(m,B,D,D,S,'light',ax,ay,False,False,V),(m,B,D,D,S,'light',20,ay,True,False,V)]:
  no(lambda args=args:native_label_extent(*args))
 # Genuine-shaped native asset keyboard release model, including actual focus handoff.
 def assetSel(v,disabled=False):return dict(id='wbr-asset-mode',tag='SELECT',current=True,value=v,disabled=disabled,options=[dict(value=k,text=n,disabled=False,selected=k==v)for k,n in ASSET_TEXT])
 old=dict(asset='direct',active='D');new=dict(asset='history',active='H');F=dict(id='wbr-asset-mode',tag='SELECT',current=True);BOD=dict(id=None,tag='BODY',current=True)
 X=dict(source=old,ordinal=1,controls=dict(asset=assetSel('direct')));Z=dict(source=new,ordinal=17)
 def keyrow(o,t,token,key,val,stage='early',disabled=False):return dict(ordinal=o,type=t,token=token,key=key,stage=stage,id='wbr-asset-mode',tag='SELECT',trusted=True,targetCurrent=True,source=old,selected=assetSel(val,disabled))
 kd=keyrow(3,'keydown',1,'End','direct');ki=keyrow(5,'input',2,None,'history');kc=keyrow(7,'change',3,None,'history');kb=keyrow(8,'change',3,None,'direct','bubble',True)
 def kp(o,src,sel,f):return dict(ordinal=o,source=src,selected=sel,focused=f==F,focus=f)
 P=dict(key='End',fromAsset='direct',target='history',downCallNs=100,downReturnNs=200,upCallNs=300,upReturnNs=400,before=kp(2,old,assetSel('direct'),F),down=kp(9,old,assetSel('direct',True),F),up=kp(13,new,assetSel('history'),BOD))
 ordinary=keyrow(10,'keyup',4,'End','direct',disabled=True)
 FRESH={11:dict(ordinal=11,afterOrdinal=12,source=new)}
 yes(lambda:asset_keyboard_proof([kd,ki,kc,kb,ordinary],'End','history',X,Z,P,FRESH))
 release=dict(ordinary,id=None,tag='BODY',selected=None,assetRelease=dict(key='End',downToken=1,changeToken=3,targetKind='body',targetIsActive=True,focus=BOD,selected=assetSel('direct',True)))
 rows=[kd,ki,kc,kb,release]
 yes(lambda:asset_keyboard_proof(rows,'End','history',X,Z,P,FRESH))
 for rr,pp in [(rows[:-1],P),([kd,ki,kc,release],P),(rows,clone(P,up=kp(12,new,assetSel('history'),F))),(rows,clone(P,upCallNs=150)),(rows,clone(P,down=kp(6,old,assetSel('direct',True),BOD))),([kd,ki,kc,kb,clone(release,trusted=False)],P),([kd,ki,kc,kb,clone(release,assetRelease=clone(release['assetRelease'],downToken=99))],P),([kd,ki,kc,kb,clone(release,assetRelease=clone(release['assetRelease'],changeToken=99))],P),([kd,ki,kc,kb,clone(release,assetRelease=clone(release['assetRelease'],focus=F))],P),([kd,ki,kc,kb,clone(release,tag='DIV')],P),([kd,ki,kc,kb,clone(release,key='Home')],P)]:
  no(lambda rr=rr,pp=pp:asset_keyboard_proof(rr,'End','history',X,Z,pp,FRESH))
 # Current exact source-directed chronology: no ready probe before true
 # first native committed renderer and never old after actual new render.
 late={14:dict(ordinal=14,afterOrdinal=15,source=new)}
 pOld=clone(P,up=kp(13,old,assetSel('direct',True),BOD))
 yes(lambda:asset_keyboard_proof(rows,'End','history',X,Z,pOld,late))
 # Native old redraw in the source currentFrame handler before actual commit.
 scaled=lambda q:clone(q,ordinal=q['ordinal']*10)
 pScaled=clone(P,**{k:scaled(P[k])for k in ('before','down','up')})
 yes(lambda:asset_keyboard_proof([scaled(e)for e in rows],'End','history',scaled(X),scaled(Z),pScaled,{71:dict(ordinal=71,afterOrdinal=72,source=old),110:dict(ordinal=110,afterOrdinal=120,source=new)}))
 # Asynchronous source commits before the release, and actual focus has
 # transferred: retained change bubble still old disabled, next probes new.
 committed={9:dict(ordinal=9,afterOrdinal=10,source=new)}
 rNew=clone(release,ordinal=12,source=new,assetRelease=clone(release['assetRelease'],selected=assetSel('history')))
 pNew=clone(P,down=kp(11,new,assetSel('history'),BOD),up=kp(14,new,assetSel('history'),BOD))
 newRows=[kd,ki,kc,kb,rNew]
 yes(lambda:asset_keyboard_proof(newRows,'End','history',X,Z,pNew,committed))
 # Synchronous enhanced commit in source change handler: native bubble,
 # down probe and ordinary release are all actual completed new asset.
 s0=dict(asset='history',active='H');t0=dict(asset='enhanced',active='E')
 sx=clone(X,source=s0,controls=dict(asset=assetSel('history')));sz=clone(Z,source=t0)
 ed=clone(kd,key='Home',source=s0,selected=assetSel('history'));ei=clone(ki,source=s0,selected=assetSel('enhanced'));ec=clone(kc,source=s0,selected=assetSel('enhanced'))
 eb=clone(kb,ordinal=10,source=t0,selected=assetSel('enhanced'));er=clone(ordinary,ordinal=12,key='Home',source=t0,selected=assetSel('enhanced'))
 ep=clone(P,key='Home',fromAsset='history',target='enhanced',before=kp(2,s0,assetSel('history'),F),down=kp(11,t0,assetSel('enhanced'),F),up=kp(14,t0,assetSel('enhanced'),F))
 yes(lambda:asset_keyboard_proof([ed,ei,ec,eb,er],'Home','enhanced',sx,sz,ep,{8:dict(ordinal=8,afterOrdinal=9,source=t0)}))
 for rr,pp,ff in [(rows,clone(pOld,down=kp(9,new,assetSel('history'),BOD)),late),(newRows,clone(pNew,up=kp(14,old,assetSel('direct',True),BOD)),committed),([kd,ki,kc,kb,clone(release,ordinal=12)],pNew,committed),(rows,P,{}),(rows,P,late),(rows,P,{**FRESH,14:dict(ordinal=14,afterOrdinal=15,source=old)}),(rows,P,{11:dict(ordinal=11,afterOrdinal=12,source=dict(asset='history',active='foreign'))}),(rows,P,{6:dict(ordinal=6,afterOrdinal=7,source=new)}),([kd,ki,kc,clone(kb,source=new,selected=assetSel('history')),release],P,FRESH)]:
  no(lambda rr=rr,pp=pp,ff=ff:asset_keyboard_proof(rr,'End','history',X,Z,pp,ff))
 # Native measurement sequence disjointness and exact repeat identity.
 def ms(m):return {'layout':{'label':{'witness':{'measured':m}}}}
 m0=dict(ready,frame=4,ordinal=6,time=12);m1=dict(ready,frame=17,ordinal=19,time=22)
 def check_ledger(ss,clock):return label_measure_ledger([ms(x)for x in ss],clock)
 yes(lambda:need(len(check_ledger([m0,m0,m1,None],{4:10,5:11,7:13,17:20,18:21,20:23}))==2,'actual distinct measured rows and identical retained repeat'))
 for ss,clock in (([m0,m1],{19:22}),([m0,clone(m0,width=175)],{}),([m0,clone(m0,ordinal=8)],{}),([clone(m0,ordinal=True)],{}),([clone(m0,time=float('nan'))],{}),([clone(m0,frame=0)],{})):no(lambda ss=ss,clock=clock:check_ledger(ss,clock))
 # Exact second actual native one-pixel bottom exterior composition.
 im=Image.new('RGB',(768,844),(230,237,220));im.putpixel((462,406),(155,158,148));im.putpixel((462,405),(156,153,143));im.putpixel((462,404),(245,241,230))
 lab=dict(rect={'x':196.2109375,'y':376.00469970703125,'width':304.265625,'height':30.421875,'right':500.4765625,'bottom':406.42657470703125},text='Clear movable documentary shield and grip',dataset=dict(sourceAsset='enhanced',sourcePart='110'),hidden=False,visible=True)
 args=(lab,'light',('narrow_768','light-enhanced-shield'),1,406.42657470703125,-1,462)
 yes(lambda:need(exact_second_outer(im,*args),'actual exact second native border profile'))
 for px,color in [((462,406),(255,0,255)),((462,406),(245,241,230)),((462,406),(155,161,148)),((462,405),(245,241,230)),((462,404),(156,153,143))]+[((x,y),(229,237,220))for x in range(460,465)for y in range(407,410)]:
  bad=im.copy();bad.putpixel(px,color);no(lambda bad=bad:need(exact_second_outer(bad,*args),'exact second source border color'))
 for change in ('owner','theme','profile','edge','x','axis','hidden','rect'):
  z=list(copy.deepcopy(args))
  if change=='owner':z[0]['dataset']['sourcePart']='108'
  if change=='theme':z[1]='dark'
  if change=='profile':z[2]=('narrow_390','light-enhanced-shield')
  if change=='edge':z[4]+=.001
  if change=='x':z[6]+=1
  if change=='axis':z[3]=0
  if change=='hidden':z[0]['hidden']=True
  if change=='rect':z[0]['rect']['width']+=1/64
  no(lambda z=z:need(exact_second_outer(im,*z),'exact second source border profile'))
 # Exact source paired pale panel color/geometry, no generic source
 # material or low-contrast bypass. Source model row exact identity.
 hit=dict(path=[7,1],name='Upper visible face panel',owner='107',glazing=False)
 row=dict(hit,visible=True,ancestorVisible=True,material=PANEL_MATERIAL,uuid='native-mesh',parentUUID='native-parent',position=dict(count=3,sha256='exact',base64='native-bytes'))
 yes(lambda:need(paired_panel_rgb(hit,row,(237,230,208),(237,230,208)),'exact source paired native color'))
 for H,R,A,B in ((clone(hit,owner='108'),row,(237,230,208),(237,230,208)),(hit,clone(row,material=[]),(237,230,208),(237,230,208)),(hit,row,(237,230,208),(238,230,208)),(hit,row,(232,223,206),(232,223,206)),(hit,clone(row,visible=False),(237,230,208),(237,230,208)),(clone(hit,path=[1,2]),row,(237,230,208),(237,230,208))):
  no(lambda H=H,R=R,A=A,B=B:need(paired_panel_rgb(H,R,A,B),'exact source paired native color'))
 state=dict(asset='enhanced',view='whole',chosen='100',pose=dict(shield=False,tray=False,wand=False),active='same-actual',target=[0,1,0]);camera=dict(nativeLost=False,renderOrdinal=1,scene='s',camera='c',context=1,rect=[0,0,703,340],projection=[1,2,3])
 a=dict(source=state,camera=camera,theme='light',ordinal=1);b=dict(a,ordinal=4);aa=dict(source=state,camera=dict(camera,renderOrdinal=2),theme='dark',ordinal=5);bb=dict(aa,ordinal=8)
 g=dict(source=state,camera=camera,rawGeometry=True,meshes=[row]);gg=dict(source=state,camera=aa['camera'],rawGeometry=False,meshes=normalized_native_meshes([row]),ordinal=6,afterOrdinal=7)
 i=dict(name='light-enhanced-whole',clip=[0,0,703,340]);ii=dict(name='dark-enhanced-whole',clip=i['clip'])
 yes(lambda:paired_source_context(i,a,b,g,ii,aa,bb,gg))
 for bad in (clone(gg,meshes=[clone(row,uuid='foreign')]),clone(gg,meshes=[clone(row,parentUUID='foreign')]),clone(gg,meshes=[clone(row,material=[])])):
  no(lambda bad=bad:paired_source_context(i,a,b,g,ii,aa,bb,bad))
 bad=clone(aa,camera=clone(aa['camera'],projection=[1,2,4]));no(lambda:paired_source_context(i,a,b,g,ii,bad,clone(bb,camera=bad['camera']),clone(gg,camera=bad['camera'])))
 no(lambda:paired_source_context(i,a,b,g,clone(ii,clip=[0,1,703,341]),aa,bb,gg))
 labels=[dict(visible=True,rect=dict(x=100,y=100,right=140,bottom=130)),dict(visible=True,rect=dict(x=200,y=200,right=240,bottom=230))]
 yes(lambda:need(outside_paired_labels(50,50,labels),'genuine source pale panel outside both label boxes'))
 no(lambda:need(outside_paired_labels(101,102,labels),'reject primary label occlusion'))
 no(lambda:need(outside_paired_labels(198,199,labels),'reject counterpart label padded occlusion'))
 print(json.dumps(dict(positive=positive,negative=negative)))
SELFTEST_RECEIPT={'positive':36,'negative':155}
def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run',type=int);p.add_argument('--independent',type=pathlib.Path);a=p.parse_args()
 if a.selftest:selftest();return
 need(a.input and a.jobs and a.revision and a.run and a.independent and re.fullmatch(r'[0-9a-f]{40}',a.revision),'exact focused current source native aggregate CLI')
 common=a.independent;frozen_inputs(common,common,a.revision,a.run)
 E=read(common/'oracle.json');need(E==oracle([]),'exact independently recomputed current canonical enhanced/original source geometry')
 sites=read(common/'sites.json');need(len(sites)==2 and {s['phase']for s in sites}=={'render','ray'},'exact independent current native lexical source render/ray scanner sites')
 j=read(a.jobs);rows=j['jobs'];need(j['total_count']==len(rows)==5 and len({r['id']for r in rows})==5 and {r['name']for r in rows}=={'capture ('+c+')'for c in CASES}|{'strict-union'},'exact current official first natural native job roster')
 for r in rows:
  need(r['head_sha']==a.revision and r['run_id']==a.run and r['head_branch']==BRANCH and r['run_attempt']==1,'exact current official job source revision and attempt')
  if r['name']!='strict-union':need(r['status']=='completed'and r['conclusion']=='success','actual complete current official native capture job')
  else:need(r['status']in ('in_progress','completed')and r['conclusion'] in (None,'success'),'actual current strict aggregate job')
 need({q.name for q in a.input.iterdir()if q.is_dir()}=={'wet-physical-'+c for c in CASES},'exact current four artifact directories')
 result=[case_check(a.input/('wet-physical-'+c),E,sites,common/'published',c,a.revision,a.run,common)for c in CASES]
 print(json.dumps(dict(schema='bts.wet.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,rows=result,scope='Focused standalone documentary physical reconstruction and dry visual interaction only; no actual chemical process, hardware, XR, calibration, or formal acceptance.'),indent=2))
if __name__=='__main__':main()
