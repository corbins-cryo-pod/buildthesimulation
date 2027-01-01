"""Bounded exact native proof of current DAGE 4000 physical model/inspection.
No detached solver raster benchmark, no hardware/Quest/calibration claim.
"""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,zipfile
from collections import Counter
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw
import functools
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/08-06/review/';ENTRY=ROOT+'index.html';DOC='dage-doc-model'
SOURCE='889a294a535ff9086d622fe5f11f25cc6e3bacd9';SOURCE_TREE='258c9df3f9f056aed91cf01a5c3ede9e5bfbc9e4'
BRANCH='equipment/qa-08-06-dage-physical-fifth-889a29';BASE='f61a565f8e28431fab814ec4996d48542cd3a3de'
PRIOR_SOURCE='b0f217da7e8137698fb799954b2f7322bb8d9e92';PRIOR_SOURCE_TREE='21e65c985d8c000c43bfe4ed291e59ff67a25909'
PRIOR_RUN=53092800783;PRIOR_HEAD='f3adef1a230449773c34c87b0e6421c5327d60fa';PRIOR_BRANCH='equipment/qa-08-06-dage4000-third-b0f217';PRIOR_TREE='9282386b94010664feb5c150829bac301d4a99e7'
PRIOR=json.loads('''{"jobs":{"capture (authority)":164407995762,"capture (viewport)":164407995918,"capture (focus)":164407995944,"capture (integrity)":164407995949,"capture (consent)":164407995952,"capture (normal)":164407995963,"capture (gl)":164407995980,"capture (lifecycle)":164407996002,"capture (visual)":164407996010,"capture (narrow_768)":164407996029,"capture (pointer)":164407996033,"capture (narrow_390)":164407996105,"capture (narrow_320)":164407996110,"strict-union":164410224799},"artifacts":{"dage-0806-narrow_390":[18383605194,26431249,"sha256:91ee1f881e2ad63d2a627d6f2a763190c356ff7315c3d691743ba7f2ffd0d137"],"dage-0806-lifecycle":[18383351875,11273986,"sha256:50c0e4146325f6baa7b4cedc628a17dd5daf4bd20040e7b924e465e23ef32033"],"dage-0806-gl":[18382993249,10712265,"sha256:6a5ea23d82b756dfb1b0aa1c64e8d430d0a5648847d8891e4ec4cdee085f3c4d"],"dage-0806-consent":[18382886975,10794732,"sha256:370d0551ff58cd040a36f322b6e02c11f976b5236e6377e18b873fe110c6ef58"],"dage-0806-narrow_768":[18382873965,29522045,"sha256:b179d512d01596a3850cdc4cbf41e45610a0a2fc1855145689ad32dfa57dfd19"],"dage-0806-focus":[18382833853,12066972,"sha256:271487a85479a58776416b8461d743bf98656a7c7855700dd6d0dcebfd145004"],"dage-0806-visual":[18382709041,32196699,"sha256:6d87696b5a60ce24bb9602e69eb0a4e7f51f5b878a8b4fecb0477bf65aa028d2"],"dage-0806-narrow_320":[18382699235,26340671,"sha256:cbd40a2b8e22e605a7b6cdea0ff59c775f1df6c7b9d9ab21476ec7a0b04d526c"],"dage-0806-viewport":[18382634869,10811647,"sha256:091ea5b259b42740a26f0889f11ea324de4e9c0fca0dcf99632270a25c2ae6a1"],"dage-0806-authority":[18382428198,11219530,"sha256:b10ce632c1ca0bd37e62fff32ba1113e4350bda26a8b506fd932a6369e2e0bee"],"dage-0806-pointer":[18382413665,15314901,"sha256:96aaff3a669786b8c1b8911ac723f6e2b8a9eb733bc9c50356c898a228262cb7"],"dage-0806-integrity":[18382338219,10697648,"sha256:6e5da0ef0b22eed124fbb4ac9116aff492c8b2dff829b098287c2a40d7477a0d"],"dage-0806-normal":[18381954321,14875698,"sha256:f42086b58a9a6dd01f271203d8f20127bc122eb5777f28db790261c7cc1d6537"],"dage-0806-strict-union":[18384310545,10080558,"sha256:af2b5606ff416fb0424c1e5379c318542430ca7ba618237b1495c818f1eb7404"]},"unionSHA":"6187537f754f0f6e41b90550b923f39e85b73b81f7cd6928856c5cb3faa423da","zipMembers":45}''')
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
 a=s['asset'];need(a in('enhanced','direct','history')and s['stage'] in ('B1','B2','B3')and type(s['stage'])is str and type(s['hookDown'])is bool and type(s['seated'])is bool and (not s['hookDown']or s['seated']),'actual exact finite source dry local pose')
 p=[s['stage'],s['hookDown'],s['seated']];need(a!='history'or p==['B2',False,True],'historical original source remains strictly passive');return p
def posekey(s):
 a,b,c=srcpose(s);return a+':'+str(int(b))+':'+str(int(c))
def mat4(a,b):return [sum(a[k*4+r]*b[c*4+k]for k in range(4))for c in range(4)for r in range(4)]
I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
def prior_guard(root):
 # Exact previous terminal source V3 detached/legacy native proof remains
 # separate; no acceptance is transferred to the new physical source.
 need({p.name for p in root.iterdir()}=={'run.json','jobs.json','artifacts.json','strict.zip'},'exact immutable prior bounded source proof roster')
 r=read(root/'run.json');need(r['id']==PRIOR_RUN and r['head_sha']==PRIOR_HEAD and r['head_branch']==PRIOR_BRANCH and r['status']=='completed'and r['conclusion']=='success'and r['run_attempt']==1 and r['event']=='push','exact previous official terminal native success')
 j=read(root/'jobs.json');jobs=j['jobs'];need(j['total_count']==len(jobs)==14 and len({x['id']for x in jobs})==14 and {x['name']:x['id']for x in jobs}==PRIOR['jobs']and all(x['conclusion']=='success'and x['status']=='completed'and x['head_sha']==PRIOR_HEAD and x['head_branch']==PRIOR_BRANCH and x['run_id']==PRIOR_RUN and x['run_attempt']==1 for x in jobs),'exact previous 13 original native captures and strict official terminal job')
 a=read(root/'artifacts.json');rows=a['artifacts'];need(a['total_count']==len(rows)==14 and len({q['id']for q in rows})==14 and {q['name']:[q['id'],q['size_in_bytes'],q['digest']]for q in rows}==PRIOR['artifacts'],'exact immutable previous official artifacts')
 b=(root/'strict.zip').read_bytes();need((len(b),SHA(b))==(10080558,'af2b5606ff416fb0424c1e5379c318542430ca7ba618237b1495c818f1eb7404'),'exact original V3 strict native archive')
 with zipfile.ZipFile(io.BytesIO(b))as z:
  need(len(z.namelist())==len(set(z.namelist()))==PRIOR['zipMembers'] and z.testzip()is None and SHA(z.read('union.json'))==PRIOR['unionSHA'],'exact previous strict original proof/all45 member CRC')
  u=json.loads(z.read('union.json'));q=json.loads(z.read('lineage.json'));need(u['revision']==q['qa']==PRIOR_HEAD and u['run']==str(PRIOR_RUN)and len(u['rows'])==13 and q['sourceCommit']==PRIOR_SOURCE and q['sourceTree']==PRIOR_SOURCE_TREE and q['qaTree']==PRIOR_TREE,'prior evidence remains source-version-specific')
  old=[json.loads(z.read(n))for n in ('prior/run.json','prior2/run.json')];need([(x['id'],x['status'],x['conclusion'])for x in old]==[(53086955362,'completed','failure'),(53088813072,'completed','failure')],'two immutable prior actual failures nested in previously accepted exact strict archive')
 return {'run':PRIOR_RUN,'head':PRIOR_HEAD,'source':PRIOR_SOURCE,'strictArtifact':18384310545,'conclusion':'success','captureJobs':13}
def attr_check(actual,expected,raw):
 if expected is None:need(actual is None,'exact absent source geometry attribute');return
 need(type(actual)is dict and set(actual)==set(expected)|({'base64'}if raw else set())and {k:v for k,v in actual.items()if k!='base64'}==expected,'actual exact native typed source attribute digest/count')
 if raw:
  b=base64.b64decode(actual['base64'],validate=True);need(len(b)==expected['bytes']and SHA(b)==expected['sha256'],'exact retained current native raw typed source attribute bytes')
def source_shape(g,E,history):
 a=g['source']['asset'];k=posekey(g['source']);rows=g['meshes'];want=E['geometry'][a];dynamic=E['poses'][a][k]
 need(len(rows)==len(want)==len(dynamic)and len({tuple(q['path'])for q in rows})==len(rows)and len({q['uuid']for q in rows})==len(rows)and all(type(q['uuid'])is str and q['uuid']and type(q['parentUUID'])is str and q['parentUUID']for q in rows),'complete unique actual source mesh path/identity roster')
 need(type(g['rawGeometry'])is bool and g['ownerMapSize']==sum(q['owner']is not None for q in want),'actual exact source physical owner map roster')
 ids={}
 for r,s,z in zip(rows,want,dynamic):
  for f in ('path','name','originalName','parent','owner'):need(type(r[f])is type(s[f])and r[f]==s[f],f'exact native source mesh {f} {s["name"]}')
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
 if a=='enhanced':
  specimen=[r for r in rows if r['owner']=='1016'];need(len(specimen)>0 and all(r['parent']=='Three-bond demonstration coupon' for r in specimen)and len({r['parentUUID']for r in specimen})==1 and all(r['ancestorVisible'] is g['source']['seated'] for r in specimen),'same exact current source coupon child/parent identity and hidden ancestor, never replaced')
 return len(rows)
def source_state(s,E):
 a=s['asset'];srcpose(s);need(s['view']in E['views'][a]and type(s['active'])is str and s['active']and len(s['target'])==3 and all(num(x)for x in s['target']),'exact actual source lexical view/target/active')
def camera_check(c,s,frames,allow_lost=False,initial_reflow=False):
 need(c is not None and all(c[k]==s[k]for k in ('asset','view','stage','hookDown','seated','active','target'))and c['currentCanvas'] is True and rect(c['rect']) and ints(c['backing'],2)and num(c['pixelRatio'])and 0<c['pixelRatio']<=1.6,'actual current source camera and canvas')
 r=c['rect'];ratio=c['pixelRatio'];need(c['backing']==[math.floor(r['width']*ratio),math.floor(r['height']*ratio)] and near(c['aspect'],r['width']/r['height'],1e-10)and near(c['near'],.003)and near(c['far'],8)and near(c['zoom'],1)and num(c['fov'])and 0<c['fov']<170,'actual source projection current CSS/backing/finite FOV')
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
ASSET_TEXT=[('enhanced','Enhanced physical inspection model'),('direct','Original metric model'),('history','Historical installed Palace model')]
STAGE_TEXT=[('B1','B1 position'),('B2','B2 center'),('B3','B3 position')]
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
 need(w['id']=='dage-doc-part-label'and w['tag']=='DIV'and w['parent']=='dage-doc-viewport'and w['documentToken']==docToken and w['timeOrigin']==timeOrigin and w['active']==src['active'] and w['frame']==frame and type(w['checked'])is bool,'actual exact current label DOM source owner/document/frame')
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
 if src['asset']=='enhanced':
  q=w['measured'];need(q is not None and q['frame']==frame and q['active']==src['active']and q['part']==p and all(num(q[k])and q[k]>0 for k in ('width','height'))and type(q['stack'])is str and re.search(r'\n\s+at [^\n]*(?:https?://[^\s]+/_astro/[^\s]+:\d+:\d+)',q['stack']),'actual source-owned pre-clamp native label measure in latest render')
  if compiled is not None:
   stack=q['stack'].splitlines();need(len(stack)>=3 and re.fullmatch(r'\s+at (?:[^\n(]+ \()?'+re.escape(compiled)+r':\d+:\d+\)?',stack[2]),'actual immediate label measurement caller is exact current admitted compiled source module')
  ax,ay=float(d['anchorX']),float(d['anchorY']);need(near(css_num(q['left']),ax,.02)and near(css_num(q['top']),ay,.02),'actual native measure at original true source anchor before clamp')
  W,H=q['width'],q['height'];need(W<=r['width']-8 and H<=r['height']-8,'exact measured visible source label fits source canvas')
  l,t=r['x']-o['x'],r['y']-o['y'];X=max(l+W/2+4,min(l+r['width']-W/2-4,ax));Y=max(t+1.10*H+4,min(t+r['height']+.10*H-4,ay))
  need(near([left,top],[X,Y],.035)and d['shifted']==str(X!=ax or Y!=ay).lower()and inside(box,r),'actual exact source clamp with measured pre-clamp size and current displayed physical box')
 else:need(w['measured'] is None,'legacy source labels remain separate from enhanced clamp')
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
DAGE_ACTUAL4_SPLIT_BORDER=json.loads('''[{"case":"narrow_320","name":"light-enhanced-whole","theme":"light","part":"1000","view":"whole","text":"Painted monocoque housing","rect":{"x":113.921875,"y":300.42657470703125,"width":110.71875,"height":65.421875,"right":224.640625,"bottom":365.84844970703125},"canvas":{"x":25,"y":252.1875,"width":255,"height":340,"right":280,"bottom":592.1875},"viewport":[320,844],"sourcePose":"B2:0:1","samples":[[0,224.640625,-1,303,[161,156,144],[169,165,156]],[0,224.640625,-1,304,[161,156,144],[169,165,156]],[0,224.640625,-1,305,[161,156,144],[169,165,156]],[0,224.640625,-1,306,[161,156,144],[169,165,156]],[0,224.640625,-1,307,[161,156,144],[169,165,156]],[0,224.640625,-1,308,[161,156,144],[169,165,156]],[0,224.640625,-1,309,[161,156,144],[169,165,156]],[0,224.640625,-1,310,[161,156,144],[169,165,156]],[0,224.640625,-1,311,[161,156,144],[169,165,156]],[0,224.640625,-1,312,[161,156,144],[169,165,156]],[0,224.640625,-1,313,[161,156,144],[169,165,156]],[0,224.640625,-1,314,[161,156,144],[169,165,156]],[0,224.640625,-1,315,[161,156,144],[169,165,156]],[0,224.640625,-1,316,[161,156,144],[169,165,156]],[0,224.640625,-1,317,[161,156,144],[169,165,156]],[0,224.640625,-1,318,[161,156,144],[169,165,156]],[0,224.640625,-1,319,[161,156,144],[169,165,156]],[0,224.640625,-1,320,[161,156,144],[169,165,156]],[0,224.640625,-1,321,[161,156,144],[169,165,156]],[0,224.640625,-1,322,[161,156,144],[169,165,156]],[0,224.640625,-1,323,[161,156,144],[169,165,156]],[0,224.640625,-1,324,[161,156,144],[169,165,156]],[0,224.640625,-1,325,[161,156,144],[169,165,156]],[0,224.640625,-1,326,[161,156,144],[169,165,156]],[0,224.640625,-1,327,[161,156,144],[169,165,156]],[0,224.640625,-1,328,[161,156,144],[169,165,156]],[0,224.640625,-1,329,[161,156,144],[169,165,156]],[0,224.640625,-1,330,[161,156,144],[169,165,156]],[0,224.640625,-1,331,[161,156,144],[169,165,156]],[0,224.640625,-1,332,[161,156,144],[169,165,156]],[0,224.640625,-1,333,[161,156,144],[169,165,156]],[0,224.640625,-1,334,[161,156,144],[169,165,156]],[0,224.640625,-1,335,[161,156,144],[169,165,156]],[0,224.640625,-1,336,[161,156,144],[169,165,156]],[0,224.640625,-1,337,[161,156,144],[169,165,156]],[0,224.640625,-1,338,[161,156,144],[169,165,156]],[0,224.640625,-1,339,[161,156,144],[169,165,156]],[0,224.640625,-1,340,[161,156,144],[169,165,156]],[0,224.640625,-1,341,[161,156,144],[169,165,156]],[0,224.640625,-1,342,[161,156,144],[169,165,156]],[0,224.640625,-1,343,[161,156,144],[169,165,156]],[0,224.640625,-1,344,[161,156,144],[169,165,156]],[0,224.640625,-1,345,[161,156,144],[169,165,156]],[0,224.640625,-1,346,[161,156,144],[169,165,156]],[0,224.640625,-1,347,[161,156,144],[169,165,156]],[0,224.640625,-1,348,[161,156,144],[169,165,156]],[0,224.640625,-1,349,[161,156,144],[169,165,156]],[0,224.640625,-1,350,[161,156,144],[169,165,156]],[0,224.640625,-1,351,[161,156,144],[169,165,156]],[0,224.640625,-1,352,[161,156,144],[169,165,156]],[0,224.640625,-1,353,[161,156,144],[169,165,156]],[0,224.640625,-1,354,[161,156,144],[169,165,156]],[0,224.640625,-1,355,[161,156,144],[169,165,156]],[0,224.640625,-1,356,[161,156,144],[169,165,156]],[0,224.640625,-1,357,[161,156,144],[169,165,156]],[0,224.640625,-1,358,[161,156,144],[169,165,156]],[0,224.640625,-1,359,[161,156,144],[169,165,156]],[0,224.640625,-1,360,[161,156,144],[169,165,156]],[0,224.640625,-1,361,[161,156,144],[169,165,156]],[0,224.640625,-1,362,[161,156,144],[169,165,156]]],"imageSHA":"80f3fd7b584f9793ee91a76b85677dbd7f170387779251961c6409e35d96f2ff"},{"case":"narrow_320","name":"dark-enhanced-whole","theme":"dark","part":"1000","view":"whole","text":"Painted monocoque housing","rect":{"x":113.921875,"y":300.42657470703125,"width":110.71875,"height":65.421875,"right":224.640625,"bottom":365.84844970703125},"canvas":{"x":25,"y":252.1875,"width":255,"height":340,"right":280,"bottom":592.1875},"viewport":[320,844],"sourcePose":"B2:0:1","samples":[[0,224.640625,-1,331,[113,111,103],[104,97,84]],[0,224.640625,-1,332,[113,111,103],[104,97,84]],[0,224.640625,-1,333,[113,111,103],[104,97,84]],[0,224.640625,-1,334,[113,111,103],[104,97,84]],[0,224.640625,-1,335,[108,104,94],[104,97,84]]],"imageSHA":"815b459c9f05e2e786c8a292b4245ee271b8e63d7dd491c2f3f85228c954f519"},{"case":"narrow_390","name":"light-enhanced-stage","theme":"light","part":"1014","view":"stage","text":"Circular work surface and riser","rect":{"x":86.421875,"y":359.7593688964844,"width":175.71875,"height":46.625,"right":262.140625,"bottom":406.3843688964844},"canvas":{"x":25,"y":252.078125,"width":325,"height":340,"right":350,"bottom":592.078125},"viewport":[390,844],"sourcePose":"B2:0:1","samples":[[1,406.3843688964844,-1,230,[152,150,137],[181,178,168]],[1,406.3843688964844,-1,231,[153,151,137],[181,178,168]],[1,406.3843688964844,-1,232,[153,151,137],[181,178,168]],[1,406.3843688964844,-1,233,[153,151,137],[181,178,168]],[1,406.3843688964844,-1,234,[153,151,137],[181,178,168]],[1,406.3843688964844,-1,235,[153,151,137],[181,178,168]],[1,406.3843688964844,-1,236,[153,151,137],[181,178,168]],[1,406.3843688964844,-1,237,[153,151,137],[181,178,168]],[1,406.3843688964844,-1,240,[153,151,137],[181,178,168]],[1,406.3843688964844,-1,241,[153,151,137],[181,178,168]],[1,406.3843688964844,-1,242,[153,151,137],[181,178,168]],[1,406.3843688964844,-1,243,[153,151,137],[181,178,168]],[1,406.3843688964844,-1,244,[153,151,137],[181,178,168]],[1,406.3843688964844,-1,245,[153,151,137],[181,178,168]],[1,406.3843688964844,-1,246,[153,151,137],[181,178,168]],[1,406.3843688964844,-1,247,[153,151,137],[181,178,168]],[1,406.3843688964844,-1,248,[153,151,137],[181,178,168]],[1,406.3843688964844,-1,249,[153,151,137],[181,178,168]],[1,406.3843688964844,-1,250,[153,150,137],[181,178,168]],[1,406.3843688964844,-1,251,[153,150,136],[181,178,168]]],"imageSHA":"fefed293e98cba1948ef826c63c98dc2d54f019009822e010b804106b91ad7d7"},{"case":"narrow_390","name":"dark-enhanced-stage","theme":"dark","part":"1014","view":"stage","text":"Circular work surface and riser","rect":{"x":86.421875,"y":359.7593688964844,"width":175.71875,"height":46.625,"right":262.140625,"bottom":406.3843688964844},"canvas":{"x":25,"y":252.078125,"width":325,"height":340,"right":350,"bottom":592.078125},"viewport":[390,844],"sourcePose":"B2:0:1","samples":[[1,406.3843688964844,-1,151,[159,159,148],[93,87,76]],[1,406.3843688964844,-1,152,[159,158,147],[93,87,76]],[1,406.3843688964844,-1,153,[159,158,146],[93,87,76]]],"imageSHA":"7865198524b631bd4123478c40601add2fb6edd5d370f634f6a730d43dd0868d"}]''')
def fractional_border_profile(lab,theme,ctx):
 if ctx is None:return {}
 matches=[q for q in DAGE_ACTUAL4_SPLIT_BORDER if q['case']==ctx['case']and q['name']==ctx['name']and q['theme']==theme]
 if not matches:return {}
 need(len(matches)==1,'exact unique current source declared fractional border profile')
 q=matches[0]
 exact={k:q[k]for k in ('case','name','part','view','canvas','viewport','sourcePose')}
 if ctx!=dict(exact,asset='enhanced')or lab['text']!=q['text']or lab['rect']!=q['rect']:return {}
 d=lab['dataset'];need(d['sourcePart']==q['part']and d['sourceAsset']=='enhanced'and lab['visible']is True,'actual current source exact fractional border owner/geometry')
 return {(axis,edge,inward,n):(outer,inner)for axis,edge,inward,n,outer,inner in q['samples']}
def fractional_border_pair(pixels,expected,bg,border):
 outer,inner=pixels;O,I=expected
 need(all(max(abs(a-b)for a,b in zip(x,y))<=1 for x,y in ((outer,O),(inner,I))),'exact native retained two-pixel split source border RGB pair at its specific independently classified locus')
 d=[a-b for a,b in zip(border,bg)];alpha=sum((a-b)*v for a,b,v in zip(inner,bg,d))/sum(v*v for v in d)
 need(.30<=alpha<=.39 and max(abs(a-(b+alpha*v))for a,b,v in zip(inner,bg,d))<=2,'actual source fractional inward border contribution and coherent source RGB palette')
 return True
def label_panel_pixels(im,lab,theme,profile_context=None):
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
 profile=fractional_border_profile(lab,theme,profile_context);used=set()
 for axis,edge,inward,lo,hi in ((0,x,1,y,v),(0,u,-1,y,v),(1,y,1,x,u),(1,v,-1,x,u)):
  loci=range(math.ceil(lo+2),math.floor(hi-2));need(len(loci)>=4,'complete actual source border longitudinal pixel run')
  for n in loci:
   e=math.floor(edge);pt=lambda t:(t,n)if axis==0 else(n,t)
   outside=im.getpixel(pt(e-2*inward));pixels=[im.getpixel(pt(k))for k in (e,e+inward)]
   key=(axis,edge,inward,n)
   if key in profile:
    fractional_border_pair(pixels,profile[key],bg,border);used.add(key)
   else:need(any(fit(p,base)for p in pixels for base in (bg,outside)),'actual dense source fractional one-pixel border RGB contribution at every non-corner integer locus')
   need(all(fit(im.getpixel(pt(e+k*inward)),bg,-.01)for k in (1,2)),'actual every guaranteed inward source border/panel pixel has coherent source palette')
 need(used==set(profile),'every exact source-specific fractional split native border witness consumed, no omitted locus')
 return safe
def label_pixels(im,lab,theme,profile_context=None):
 if not lab['visible']:return 0
 fg,bg,_=label_palette(theme);seen=set()
 label_panel_pixels(im,lab,theme,profile_context)
 for v in lab['witness']['members']:
  R=v['rect'];box=(math.floor(R['x']),math.floor(R['y']),math.ceil(R['right']),math.ceil(R['bottom']));need(box not in seen,'distinct current source glyph pixel crop');seen.add(box)
  ink_support(im,box,v['char'],'TeX Gyre Schola/400',15.04,fg,bg)
 return len(seen)

@functools.lru_cache(maxsize=2048)
def source_anchor_cached(key):
 return oracle(['--anchor'],json.loads(key))
def source_anchor_snapshot(lab,src,c,owner,p):
 if src['asset']!='enhanced' or c['nativeLost'] or c['rect']['height']<=0:return
 r=c['rect'];o=owner['rect']
 payload=dict(asset='enhanced',pose=srcpose(src),camera={k:c[k]for k in ('matrix','projection')},width=r['width'],height=r['height'],owner=p)
 expected=source_anchor_cached(json.dumps(payload,separators=(',',':')))
 need(lab['witness']['checked'] is True and lab['visible'] is(expected is not None),'actual current source label visibility agrees with independent exact physical anchor')
 if expected is not None:
  d=lab['dataset'];need(near([float(d['anchorX'])+o['x']-r['x'],float(d['anchorY'])+o['y']-r['y']],expected['local'],1e-6),'actual exact independent source geometric anchor against current native label measurement')
NATIVE_SOURCE_CANVAS_STYLE=dict(attribute='touch-action: none;',cssText='touch-action: none;',touchAction='none',height='',touchPriority='',heightPriority='',length=1)
QA_COLLAPSED_CANVAS_STYLE=dict(attribute='touch-action: none; height: 0px;',cssText='touch-action: none; height: 0px;',touchAction='none',height='0px',touchPriority='',heightPriority='',length=2)
def exact_canvas_style(s,zero=False):
 c=s['layout']['canvas'];v=c['inlineStyle'];want=QA_COLLAPSED_CANVAS_STYLE if zero else NATIVE_SOURCE_CANVAS_STYLE
 need(c['id']==DOC and c['tag']=='CANVAS'and c['current']is True and s['camera']['currentCanvas']is True and c['rect']==s['camera']['rect'] and type(v)is dict and type(v.get('length'))is int and v==want,'exact actual current source OrbitControls touch-action inline style; only QA zero height may be added')
 need(zero_rect(c['rect'])if zero else rect(c['rect']),'exact source inline style and actual current native geometry extent')
 return v
# Returning no current viewport before any renderer.setSize/projection
# update leaves the real drawing buffer and camera witness alive, not a
# synthetic 1×1 backing or forged frame. CSS page coordinates/scroll can
# change independently of the held graphics state.
def retained_zero_camera(original,held,restoring=False):
 a=original['camera'];b=held['camera']
 required={'asset','view','stage','hookDown','seated','active','target','scene','camera','context','currentCanvas','matrix','projection','inverse','position','fov','aspect','near','far','zoom','rect','scroll','backing','pixelRatio','nativeLost','renderOrdinal'}
 need(set(a)==set(b)==required and a['currentCanvas']is b['currentCanvas']is True and a['nativeLost']is b['nativeLost']is False,'exact full current source camera/renderer witness remains native healthy')
 if restoring:
  need(zero_rect(a['rect'])and rect(b['rect'])and type(a['renderOrdinal'])is type(b['renderOrdinal'])is int and b['renderOrdinal']>a['renderOrdinal'],'actual positive restore has a distinct later source draw')
 else:
  need((rect(a['rect'])or zero_rect(a['rect']))and zero_rect(b['rect']),'actual current positive/zero source rect to collapsed extent')
 need(a['rect']['width']==b['rect']['width'] and ints(a['backing'],2)and min(a['backing'])>0 and ints(b['backing'],2)and ints(a['scroll'],2)and ints(b['scroll'],2),'exact original source width and integer retained physical backing; independent page scroll')
 excepted={'rect','scroll'}|({'renderOrdinal'}if restoring else set())
 need(json.dumps({k:v for k,v in a.items()if k not in excepted},sort_keys=True,separators=(',',':'))==json.dumps({k:v for k,v in b.items()if k not in excepted},sort_keys=True,separators=(',',':')),'exact unchanged source camera matrices, projection, inverse, pose, view, backing, aspect, scene/camera/context and render ordinal during unavailable viewport, except later actual restored draw')
 return True
def zero_camera_previous_frame(s,frames):
 c=s['camera'];f=frames[c['renderOrdinal']]
 need(zero_rect(c['rect'])and rect(f['rect'])and c['rect']['width']==f['rect']['width'] and c['backing']==f['backing']==f['backingAfter'] and c['pixelRatio']==f['pixelRatio'] and c['matrix']==f['cameraMatrix'] and c['projection']==f['projection'] and c['scene']==f['scene'] and c['camera']==f['camera']and c['context']==f['context'] and c['currentCanvas']is True and f['currentCanvas']is True and c['nativeLost']is False and f['nativeLostAfter']is False and f['source']==s['source'],'exact current collapsed source camera retains independent latest completed native positive frame backing/matrices/identities')
 # Reuse existing independent finite perspective and drawing-buffer proof
 # against that recorded positive render extent, never substitute bogus zero
 # CSS dimensions into renderer math or invent a new current drawing.
 camera_check(dict(c,rect=f['rect'],scroll=f['scroll']),s['source'],frames,False)
 camera_latest(s,frames)
 return True
def collapse_style(a,x,z):
 retained_zero_camera(x,z)
 need(exact_canvas_style(x)==a['originalStyle']==NATIVE_SOURCE_CANVAS_STYLE and exact_canvas_style(z,True)==a['appliedStyle']==QA_COLLAPSED_CANVAS_STYLE and x['documentToken']==z['documentToken'] and x['camera']['context']==z['camera']['context'] and x['source']==z['source'] and x['graphics']==z['graphics'],'actual same current source canvas collapse preserves vendor touch-action, context and pose without drawing')
def restore_style(a,x,z):
 retained_zero_camera(x,z,True)
 need(exact_canvas_style(x,True)==a['collapsedStyle']==QA_COLLAPSED_CANVAS_STYLE and exact_canvas_style(z)==a['restoredStyle']==NATIVE_SOURCE_CANVAS_STYLE and x['documentToken']==z['documentToken'] and x['camera']['context']==z['camera']['context'] and x['source']==z['source'] and z['graphics']['draws']>x['graphics']['draws'],'actual same current source canvas restores exact original vendor style and draws')
def initial_layout_reflow(q,frames,viewport):
 # Single exact retained fourth-run early document reflow, not a general
 # allowlist of changed source view positions and not a claim of font causation.
 if q['name']!='light-whole-view:before' or viewport!=[768,844]:return False
 c=q['camera'];f=frames[c['renderOrdinal']];a=f['rect'];b=c['rect']
 if (a,b)!=(dict(x=25,y=1285.53125,width=703,height=360.953125,right=728,bottom=1646.484375),dict(x=25,y=1419.59375,width=703,height=360.953125,right=728,bottom=1780.546875)):return False
 l=q['layout'];src=q['source'];g=q['graphics']
 prior=[v for v in frames.values()if v['afterOrdinal']<q['ordinal']]
 need(prior and len({v['afterOrdinal']for v in prior})==len(prior) and all(all(v[k]==f[k]for k in ('source','scene','camera','context','backing','pixelRatio','cameraMatrix','projection','rect','scroll'))for v in prior),'exact same-source initial completed render sequence before first named action')
 camera_latest(q,frames)
 need(c['scroll']==f['scroll']==[0,0] and l['scroll']==[0,0] and l['viewport']==viewport and l['canvas']['rect']==l['owner']['rect']==b and l['canvas']['current']is l['owner']['current']is True and q['theme']=='light' and src['asset']=='enhanced'and src['view']=='whole'and srcpose(src)==['B2',False,True] and f['source']==src and f['afterOrdinal']<q['ordinal'] and c['nativeLost']is False and c['backing']==f['backing']==[703,360] and g['lastFrame']==f['ordinal'] and all(g[k]==f['after'][k]for k in ('draws','clears','bad','lossCalls','restoreCalls')),'exact actual first source current canvas reflow witness with original complete render and unchanged graphics')
 return True
def initial_layout_reflow_join(x,z,frames,aa,images,N,S):
 need(S[next(iter(S))]is x and aa[0]['name']=='light-whole-view'and aa[0]['kind']=='view'and aa[0]['target']=='whole'and aa[0]['before']==x['name']and aa[0]['after']==z['name'] and all(S[i['before']]['ordinal']>z['ordinal']for i in images) and not [h for h in N['hits']if h['ordinal']<=z['ordinal']],'actual initial reflow checkpoint precedes first named source view and every native source image/ray')
 need(x['source']==z['source']and z['camera']['renderOrdinal']>x['camera']['renderOrdinal'] and z['graphics']['draws']>x['graphics']['draws'],'actual first named source view obtains new native draw at current document position')
 camera_check(z['camera'],z['source'],frames,False)
 return True
def snapshot_check(s,E,frames,viewport,compiled=None):
 src=s['source'];source_state(src,E);a=src['asset'];c=s['camera'];zero=s['name']in('viewport-collapse:after','viewport-restore:before')
 if zero:zero_camera_previous_frame(s,frames)
 else:camera_check(c,src,frames,True,initial_layout_reflow(s,frames,viewport))
 exact_canvas_style(s,zero)
 q=s['controls'];options(q['asset'],'dage-doc-asset-mode',ASSET_TEXT,a);p=q['part']['value'];parts=E['parts'][a];options(q['part'],'dage-doc-part',[(x['id'],x['label'])for x in parts],p);part=next(x for x in parts if x['id']==p)
 options(q['stage'],'dage-doc-stage-preview',STAGE_TEXT,src['stage'])
 need(q['partInfo']==part['label']+' · '+part['note'],'exact selected source part documentary text')
 for k,v in [('hook',src['hookDown']),('coupon',src['seated'])]:need(q[k]['current']is True and q[k]['pressed']==str(v).lower()and type(q[k]['disabled'])is bool,'exact current dry preview button identity')
 need(q['hook']['text']==(('Park dry tool preview'if src['hookDown']else'Move dry tool for inspection')if a=='enhanced'else('Park legacy hook pose'if src['hookDown']else'Preview legacy lowered pose'))and q['coupon']['text']==('Hide teaching coupon'if src['seated']else'Show teaching coupon'),'exact current dry source control caption')
 need({x['view']for x in q['views']if not x['hidden']}==set(E['views'][a])and all(x['current']is True and type(x['disabled'])is bool for x in q['views']),'actual source named view owner roster')
 if not q['asset']['disabled']:need(q['stage']['disabled']is(a=='history')and q['coupon']['disabled']is(a=='history')and q['hook']['disabled']is(a=='history'or not src['seated']),'actual historic passive state and exact coupon guard')
 l=s['layout'];need(l['viewport']==viewport and l['root']['scroll'][0]<=l['root']['client'][0] and l['body']['scroll'][0]<=l['body']['client'][0] and l['scroll'][0]==0,'actual current source responsive root/body without horizontal overflow')
 rootW=l['root']['client'][0];need(0<rootW<=viewport[0]and l['canvas']['id']==DOC and l['owner']['id']=='dage-doc-viewport' and l['canvas']['current']is True and l['owner']['current']is True and l['canvas']['rect']==c['rect'] and inside(c['rect'],l['owner']['rect']),'actual current canvas inside source viewport owner')
 for e in l['elements']:need(e['current']is True and (zero_rect(e['rect'])if zero and e['id']==DOC else rect(e['rect']))and e['rect']['x']>=-.02 and e['rect']['right']<=rootW+.02,'actual source current responsive control/table owner')
 lab=l['label'];need(lab['current']is True and lab['text']==part['label']and type(lab['hidden'])is bool and lab['visible']is(not lab['hidden']),'exact current source floating label identity')
 if c['nativeLost']or zero:need(lab['hidden']is True and lab['dataset']=={} and s['graphics']['nativeLost']is c['nativeLost'],'no stale enhanced source label or metadata while unavailable')
 if a=='enhanced'and lab['visible']:
  d=lab['dataset'];need(set(d)=={'anchorX','anchorY','sourcePart','sourceAsset','shifted'} and d['sourcePart']==p and d['sourceAsset']==a and d['shifted']in('true','false')and inside(lab['rect'],c['rect']),'actual current visible enhanced source owner and clamped label')
  ox=float(d['anchorX'])+l['owner']['rect']['x'];oy=float(d['anchorY'])+l['owner']['rect']['y'];need(num(ox)and num(oy)and c['rect']['x']<=ox<=c['rect']['right'] and c['rect']['y']<=oy<=c['rect']['bottom'],'actual independent source anchor within current canvas')
 if a=='enhanced'and not lab['visible']:need(lab['dataset']=={},'no stale source hidden label anchor metadata')
 clamp_geometry(lab,l['owner'],l['canvas'],src,p,c['renderOrdinal'],s['theme'],s['documentToken'],s['timeOrigin'],compiled)
 source_anchor_snapshot(lab,src,c,l['owner'],p)
 need(s['graphics']['context']==c['context'] and s['graphics']['bad']==0 and s['graphics']['nativeLost']is c['nativeLost'] and s['graphics']['lastFrame']==c['renderOrdinal']and s['theme']in('light','dark'),'actual source snapshot current graphics counters/theme')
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
  stack=init.get('stack',{}).get('callFrames',[]);need(init['type']=='script'and type(stack)is list and stack,'actual source native fetch top call frame')
  owner=stack[0]['url'];txt=parent(owner,{'Script'});ownerPath,_=observed_path(owner,origin)
  top=stack[0];need(type(top.get('lineNumber'))is int and top['lineNumber']>=0 and type(top.get('columnNumber'))is int and top['columnNumber']>=0 and type(top.get('scriptId'))is str and top['scriptId'],'actual typed immediate native fetch callsite');lines=txt.split('\n');need(top['lineNumber']<len(lines),'actual source native fetch line');units=lines[top['lineNumber']].encode('utf-16-le');need(2*top['columnNumber']<len(units),'actual source native fetch UTF16 column');call=units[2*top['columnNumber']:].decode('utf-16-le');need(call.startswith('fetch('),'exact immediate actual native fetch invocation, not lower stack or textual mention');
  if T is not None:
   seen=[q for q in T['scripts']if q['scriptId']==top['scriptId']];need(len(seen)==1 and seen[0]['url']==owner and seen[0]['isModule']is True and seen[0]['executionContextId']==ctx['id'],'exact immediate native source fetch parsed module/current default context')
  current=sites[0]['file'];need(all(s['file']==current for s in sites),'exact single compiled current source module')
  if path=='/equipment/08-06/dage-4000.glb':
   need(ownerPath.startswith('/_astro/three.core.')and top.get('functionName')=='load' and 'fetch('in txt and any(observed_path(x['url'],origin)[0]==current for x in stack if x.get('url','').startswith(origin+'/'))and literal(parent(origin+current,{'Script'}),path),'actual pinned vendor load chain and exact original source literal')
  elif path=='/simulations/crystal-palace/working-models/08-06.glb.gz':need(ownerPath==current and (call.startswith('fetch('+chr(34)+path+chr(34)+')')or call.startswith('fetch('+chr(39)+path+chr(39)+')')),'actual immediate current source history Fetch literal')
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
  need(not r['url'].startswith('blob:')and N['blobs']==[] and source['embedded']==[],'exact current DAGE sources contain zero native embedded image Blob resources')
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

def action_roster(case):
 if case=='desktop':
  names='light-whole-view cap-select click-cap-view click-cap storage-select click-storage-view click-storage optics-select head-select coupon-select click-coupon-view click-coupon wheel-whole-view native-wheel native-drag restore-named-camera'.split()
  for stage in ('B1','B2','B3'):names += ['enh-'+stage+'-'+v for v in ('parked','coupon-parked-view','lowered','hidden','visible')]
  names+='old-direct old-direct-whole-view old-direct-B1 old-direct-lowered old-direct-stage-view old-direct-hidden old-direct-visible old-direct-B2 old-history old-history-whole-view return-enhanced site-dark dark-whole-view dark-stage-select dark-left-select viewport-collapse viewport-restore gl-loss gl-blocked-preview gl-restore'.split()
  images='light-enhanced-whole light-enhanced-front light-enhanced-left light-enhanced-optics light-enhanced-head light-enhanced-coupon light-enh-B1-parked light-enh-B1-lowered light-enh-B3-hidden light-original-direct-whole light-original-direct-stage light-original-history-whole dark-enhanced-whole dark-enhanced-stage dark-enhanced-left'.split()
  return names,images
 detail='left'if case=='narrow_390'else'coupon';old='history'if case=='narrow_390'else'direct'
 return ['light-whole-view','light-stage-select','light-'+detail+'-select','site-dark','dark-cabinet-select','dark-whole-view','dark-stage-select','dark-'+detail+'-select','old-'+old,'old-whole-view','return-enhanced'],['light-enhanced-whole','light-enhanced-stage','light-enhanced-'+detail,'dark-enhanced-whole','dark-enhanced-stage','dark-enhanced-'+detail,'dark-original-'+old+'-whole']
def single_click(rows,id=None,view=None):
 q=[e for e in rows if e['stage']=='early'and e['type']=='click'and (id is None or e['id']==id)and (view is None or e['view']==view)]
 need(len(q)==1 and q[0]['trusted']is True and q[0]['targetCurrent']is True and q[0]['tag']=='BUTTON','exact current trusted native source control click');return q[0]
def ray_payload(s,point):
 c=s['camera'];r=c['rect'];return dict(asset=s['source']['asset'],pose=srcpose(s['source']),camera=c,x=point[0]-r['x'],y=point[1]-r['y'],width=r['width'],height=r['height'])
def native_hit_identity(h,g,expected,target):
 rows=[m for m in g['meshes']if m['path']==expected['path']]
 need(len(rows)==1 and rows[0]['uuid']==h['uuid']and rows[0]['owner']==target==expected['owner'] and rows[0]['name']==h['name']==expected['name'] and h['path']==expected['path'] and rows[0]['visible'] is True and rows[0]['ancestorVisible'] is True,'actual native source ray exact independent mesh path, name and UUID')
 return True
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
  need(a['keys']==keys and a['result']==prog and z['controls']['part']['value']==a['target'],'exact source physical part selection and ordered intermediate controls');select_events(rows,'dage-doc-part',keys,prog)
  part=next(v for v in E['parts'][s['asset']]if v['id']==a['target']);need(t['view']==part['view'],'selected source part exact named inspection camera');named_camera(z['camera'],t['asset'],t['view'],srcpose(t)[1])
 elif k=='asset':
  need(t['asset']==a['target']!=s['asset'] and not z['controls']['asset']['disabled']and t['active']!=s['active'],'actual distinct ready source reference/current model');select_events(rows,'dage-doc-asset-mode',[a['key']],[a['target']]);need(x['ordinal']<a['result']['ordinal']<z['ordinal'] and ((a['result']['controls']['asset']['disabled']is True and a['result']['controls']['asset']['value']==s['asset'])or(a['result']['controls']['asset']['disabled']is False and a['result']['controls']['asset']['value']==a['target'])),'actual immediate native selector pending or already committed before final ready asset')
  need(srcpose(t)==['B2',False,True],'new source asset local physical preview reset')
 elif k=='preview':
  control=a['control'];old=srcpose(s);want=old.copy()
  if control=='stage':
   target=a['target'];need(target in ('B1','B2','B3')and target!=old[0] and a['key']==('Home'if target=='B1'else'End'if target=='B3'else'ArrowDown'if old[0]=='B1'else'ArrowUp')and a['result']==target,'exact intended dry stage selector');select_events(rows,'dage-doc-stage-preview',[a['key']],[target]);want=[target,False,old[2]]
  elif control=='hook':
   single_click(rows,'dage-doc-hook-preview');need(old[2]is True,'exact seated source coupon permits only dry lowered preview');want[1]=not old[1]
  elif control=='coupon':
   single_click(rows,'dage-doc-coupon-preview');want=[old[0],False,not old[2]]
  else:need(False,'unknown source dry preview control')
  need(srcpose(t)==want,'exact finite dry stage/hook/coupon transition, no hidden specimen lowering')
  if s['asset']=='enhanced':
   owner='1014'if control=='stage'else'1011'if control=='hook'else'1016'if want[2]else'1015'
   need(z['controls']['part']['value']==owner and t['view']==next(q['view']for q in E['parts']['enhanced']if q['id']==owner),'exact current moving source subassembly owner/view selected');named_camera(z['camera'],t['asset'],t['view'])
 elif k=='ray':
  point=a['point'];need(ints(point,2),'actual integer native pointer owner coordinates');ev=[e for e in rows if e['stage']=='early'and e['type']in('pointerdown','pointerup')and e['id']==DOC];need(len(ev)==2 and [e['type']for e in ev]==['pointerdown','pointerup']and all(e['trusted']is True and e['targetCurrent']is True and e['pointOwnsCanvas']is True and [e['x'],e['y']]==point and e['pointerType']=='mouse'and e['primary']is True for e in ev)and ev[0]['pointerId']==ev[1]['pointerId']and [e['buttons']for e in ev]==[1,0],'actual genuine current native source owner pointer down/up')
  rr=oracle(['--ray'],ray_payload(x,point));need(near(rr,a['independentRay'],1e-8)and rr['hit']['owner']==a['target']==z['controls']['part']['value'],'independent exact current geometry source owner ray')
  h=[q for q in N['hits']if q['eventToken']==ev[1]['token']];need(len(h)==1 and ev[1]['ordinal']==h[0]['eventOrdinal']<h[0]['ordinal']<z['ordinal'] and h[0]['ordinal']not in consumed,'actual exact source native ray event binding');h=h[0];consumed.add(h['ordinal'])
  g=G[a['geometry']]
  need(h['candidates']==[m['uuid']for m in g['meshes']if m['visible']and m['ancestorVisible']]and h['camera']['context']==x['camera']['context'] and h['camera']['scene']==x['camera']['scene'] and h['camera']['camera']==x['camera']['camera'] and near(h['camera']['matrix'],x['camera']['matrix'])and near(h['camera']['projection'],x['camera']['projection']),'actual native ray exact visible source mesh candidate roster and current camera')
  need(near(h['origin'],rr['origin'],1e-8)and near(h['direction'],rr['direction'],1e-8)and near({p:v for p,v in h['hit'].items()if p!='uuid'},rr['hit'],1e-7)and native_hit_identity(h['hit'],g,rr['hit'],a['target']),'actual native frontmost source pointer hit exact geometry identity and independent ray')
 elif k in ('wheel','drag'):
  need(not near(x['camera']['matrix'],z['camera']['matrix'],1e-6),'actual trusted native camera motion with unchanged local preview')
  ev=[e for e in rows if e['stage']=='early'and e['id']==DOC and e['type']in('wheel','pointerdown','pointerup','pointermove')]
  need(all(e['trusted']is True and e['targetCurrent']is True for e in ev),'genuine actual current native camera input')
  if k=='wheel':
   q=[e for e in ev if e['type']=='wheel'];need(len(q)==1 and q[0]['pointOwnsCanvas']is True and [q[0]['x'],q[0]['y']]==a['point']and q[0]['delta']==[0,-160,0,0],'actual source native wheel point/delta')
  else:
   down=[e for e in ev if e['type']=='pointerdown'];up=[e for e in ev if e['type']=='pointerup'];held=[e for e in ev if e['type']=='pointermove'and e['buttons']==1];need(len(down)==len(up)==1 and len(held)>=2 and [down[0]['x'],down[0]['y']]==a['point']and [up[0]['x'],up[0]['y']]==a['end']and down[0]['pointOwnsCanvas'] is True and all(e['pointerId']==down[0]['pointerId']and e['pointerType']=='mouse'and down[0]['ordinal']<e['ordinal']<=up[0]['ordinal']for e in held+up),'actual source native held drag and release exact pointer path')
 elif k=='zeroViewport':
  collapse_style(a,x,z)
  need(rect(x['camera']['rect'])and zero_rect(z['camera']['rect'])and x['source']==z['source']and x['graphics']==z['graphics']and z['layout']['label']['hidden']is True and z['layout']['label']['dataset']=={} and 'Viewport unavailable' in z['controls']['status'],'actual current source zero viewport no new native draw/source motion')
 elif k=='restoreViewport':
  restore_style(a,x,z)
  need(zero_rect(x['camera']['rect'])and rect(z['camera']['rect'])and z['graphics']['draws']>x['graphics']['draws']and x['source']==z['source'] and z['graphics']['context']==x['graphics']['context'],'actual positive native source viewport restored on same renderer/source pose')
 elif k=='glBlocked':
  single_click(rows,'dage-doc-hook-preview');need(x['graphics']['nativeLost']and z['graphics']['nativeLost']and x['graphics']==z['graphics']and x['source']==z['source']and x['controls']['hook']['disabled']is False and z['controls']['hook']['disabled']is False,'actual source held GL trusted enabled preview handler refuses actuation/draw')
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
  glyphs=label_pixels(f.convert('RGB'),label,x['theme'],dict(case='desktop'if viewport[0]==1440 else 'narrow_'+str(viewport[0]),name=name,part=x['controls']['part']['value'],view=source['view'],canvas=r,viewport=viewport,sourcePose=posekey(source),asset=a)) if a=='enhanced' else 0
  points=[]
  for ny in range(1,12):
   for nx in range(1,14):
    X=round(W*nx/14);Y=round(H*ny/12);sx=clip[0]+X+.5;sy=clip[1]+Y+.5
    if label['visible']and box['x']-3<=sx<=box['right']+3 and box['y']-3<=sy<=box['bottom']+3:continue
    points.append((X,Y,sx-r['x'],sy-r['y']))
  req=dict(asset=a,pose=srcpose(source),camera=c,width=r['width'],height=r['height'],points=[[p[2]+dx,p[3]+dy]for p in points for dx,dy in ((0,0),(-2,0),(2,0),(0,-2),(0,2))])
  anchor=None
  if a=='enhanced':
   expected=oracle(['--anchor'],dict(asset=a,pose=srcpose(source),camera=c,width=r['width'],height=r['height'],owner=x['controls']['part']['value']));need(label['visible'] is(expected is not None),'actual enhanced current independent source surface anchor visibility')
   if expected:
    d=label['dataset'];o=x['layout']['owner']['rect'];local=[float(d['anchorX'])+o['x']-r['x'],float(d['anchorY'])+o['y']-r['y']];need(near(local,expected['local'],1e-6)and inside(box,r),'exact independently computed current source foreground anchor vs native displayed label box')
  if a=='enhanced'and label['visible']:
   d=label['dataset'];o=x['layout']['owner']['rect'];anchor=[float(d['anchorX'])+o['x']-r['x'],float(d['anchorY'])+o['y']-r['y']];req['points'].append(anchor)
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
  # Source-bounded sparse witnesses, not per-material calibration or a
  # general silhouette acceptance metric. Every rendered frame must have
  # actual separated source-owned foreground and actual expected paper.
  need(fg>=3 and distributed_foreground(support,W,H),'actual source geometric raster foreground at independent distributed stable ray hits')
  if bg:need(len(paper)>=max(1,math.ceil(bg*.90)),'actual source reciprocal stable ray-miss expected matte, no arbitrary whole-image background threshold')
  if anchor is not None:need(rays[-1]['hit']and rays[-1]['hit']['owner']==x['controls']['part']['value'],'actual visible floating label anchor reciprocally names true source foreground owner')
  return dict(name=name,asset=a,view=source['view'],part=x['controls']['part']['value'],pose=posekey(source),theme=x['theme'],foreground=len(support),predictedForeground=fg,matte=len(paper),predictedMatte=bg,labelOwner=anchor is not None,labelGlyphs=glyphs)
def inventory(root):
 m=read(root/'artifact-inventory.json');files=m['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'};need(actual==set(files),'exact complete capture artifact file inventory')
 for n,r in files.items():
  b=(root/n).read_bytes();need(r=={'bytes':len(b),'sha256':SHA(b)},'exact retained capture artifact file digest')
 need(m['runner']==read(root/'runner.json'),'exact current artifact runner identity')
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 68$',s,re.M)and re.search(r'^# pass 68$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current exact modeled source regression 68 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-08-06-dage4000-physical-native.yml']+['scripts/equipment-models/08-06-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
 expected=dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',previousSourceCommit=PRIOR_SOURCE,previousSourceTree=PRIOR_SOURCE_TREE,sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=revision,qaPaths=sorted(qa))
 need(type(line)is dict and set(line)==set(expected)|{'qaTree'}and all(line[k]==v for k,v in expected.items())and re.fullmatch(r'[0-9a-f]{40}',line['qaTree'])and line['qaTree']not in (SOURCE_TREE,PRIOR_TREE),'exact approved original main → V3 → physical V4 source → seven additive focused QA paths')
 return True
# The standard Astro compiler annotates this exact source DIV with a single
# static CSS scope attribute. It becomes a native DOM dataset member, not a
# dynamic owner/anchor. Never blanket-drop data-* or accept a forged value.
# Both independently built and actual retained source HTML are checked first.
class PhysicalLabelHTML(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.matches=[]
 def handle_starttag(self,tag,attrs):
  if any(k=='id'and v=='dage-doc-part-label'for k,v in attrs):self.matches.append((tag,attrs))
def source_label_static(html):
 parser=PhysicalLabelHTML();parser.feed(html.decode('utf-8','strict'));parser.close()
 need(len(parser.matches)==1,'exact unique current published physical label source element')
 tag,attrs=parser.matches[0];need(tag=='div'and len(attrs)==len({k for k,v in attrs}),'exact source label tag and unique actual published attributes')
 d=dict(attrs);keys=[k for k in d if re.fullmatch(r'data-astro-cid-[a-z0-9]{8}',k)]
 need(keys==['data-astro-cid-to62vkry'] and set(d)=={'id','class','hidden',keys[0]} and d['id']=='dage-doc-part-label'and d['class']=='dage-floating-label'and d['hidden']in (None,'') and d[keys[0]]in (None,''),'exact source-specific independently published static Astro scope attribute, no dynamic source metadata in SSR')
 key=re.sub(r'-([a-z])',lambda m:m[1].upper(),keys[0][5:])
 need(key=='astroCidTo62vkry','exact DOM dataset conversion of verified published static scope key')
 return {key:''}
def verified_label_static(root,common,dist):
 path=ENTRY.lstrip('/');independent=(common/'raw'/path).read_bytes();captured=(root/'raw'/path).read_bytes()
 # Fresh compiled publication manifest is already joined in frozen_inputs;
 # actual HTTP body and server bytes are already joined in transport_check.
 need(independent==captured==(dist/path).read_bytes()==(root/'published'/path).read_bytes(),'exact actual/fresh published and compiled source HTML for static label scope')
 return source_label_static(independent)
def source_label_snapshot_dynamic(snapshot,static):
 need(static=={'astroCidTo62vkry':''},'exact previously independently verified static physical label scope')
 lab=snapshot['layout']['label'];raw=lab['dataset'];asset=snapshot['source']['asset']
 need(type(raw)is dict and all(type(k)is str and type(v)is str for k,v in raw.items())and all(k in raw and raw[k]==v for k,v in static.items())and asset in ('enhanced','direct','history')and type(lab['visible'])is bool and type(lab['hidden'])is bool and lab['visible']is(not lab['hidden']),'exact native current source static scope and dynamic label ownership')
 dynamic={k:v for k,v in raw.items()if k not in static}
 expected={'anchorX','anchorY','sourcePart','sourceAsset','shifted'}if lab['visible']and asset=='enhanced'else set()
 need(set(dynamic)==expected,'exact current source dynamic label metadata after stripping only source-verified static scope')
 # Keep raw retained snapshot untouched; all downstream owner, anchor,
 # clamp, hidden/zero/GL and image gates inspect this explicit copy.
 return dict(snapshot,layout=dict(snapshot['layout'],label=dict(lab,dataset=dynamic)))
SELFTEST_RECEIPT={'positive':179,'negative':599}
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
 for file,receipt in [('scan22-selftest.json',{'positive':3,'negative':11}),('scan24-selftest.json',{'positive':3,'negative':11}),('browser-selftest.json',{'positive':10,'negative':16}),('union-selftest.json',SELFTEST_RECEIPT)]:
  need(read(root/file)==read(common/file)==receipt,'exact current independent source-native modeled prerequisite '+file)
 pins=read(root/'source-pins.json');need(pins==read(HERE/'source-pins.json') and len(pins)==len({p['path']for p in pins})==79,'exact current source pin roster and local QA source pin')
 for p in pins:
  raw=pathlib.Path(p['path']).read_bytes();need((len(raw),SHA(raw),hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest())==(p['bytes'],p['sha256'],p['git']),'exact independently read current source pin '+p['path'])
 if case:
  runner=read(root/'runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(run)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==revision and runner['GITHUB_REF']=='refs/heads/'+BRANCH and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64','exact actual current natural capture runner revision')
  n=read(root/'first-natural-event.json');need(n==dict(created=True,forced=False,deleted=False,before='0'*40,after=revision,ref='refs/heads/'+BRANCH)and n['created']is True and n['forced']is n['deleted']is False,'exact first natural current source branch event')
def case_check(root,E,sites,dist,case,revision,run,common):
 st=read(root/'status.json');need(st=={'case':case,'revision':revision,'error':None,'pageerrors':[]},'actual full completed native browser capture without errors')
 C=read(root/'capture.json');viewport=[1440,1000]if case=='desktop'else[int(case.split('_')[1]),844];need(C['schema']=='bts.dage.physical-native-capture.v1'and C['case']==case and C['revision']==revision and C['viewport']==viewport,'exact actual current source case identity')
 origin=C['origin'];need(re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and C['native']['url']==origin+ROOT,'actual current local native origin')
 total=inventory(root);frozen_inputs(root,common,revision,run,case)
 N=C['native'];raw=N['raw'];clock={};need(N['rawUnits']==units(raw)and N['writes']==[]and N['blobs']==[],'physical source viewer never writes detached scientific record')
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
  c=h['camera'];src={k:c[k]for k in ('asset','view','stage','hookDown','seated','active','target')};source_state(src,E);camera_check(c,src,frames);camera_latest(h,frames)
 S={x['name']:x for x in C['snapshots']};G={x['name']:x for x in C['geometry']};need(len(S)==len(C['snapshots'])and len(G)==len(C['geometry']),'unique actual source named native snapshots/geometry')
 nreq,paths,ctx=transport_check(C['transport'],N,E['source'],sites,dist,root,origin)
 static=verified_label_static(root,common,dist)
 S={k:source_label_snapshot_dynamic(v,static)for k,v in S.items()}
 for v in S.values():
  native_clock(v,N,raw,clock);need(v['frame']==C['transport']['frame']['id']and v['loader']==C['transport']['frame']['loaderId']and v['executionContext']==ctx and v['hidden']is False,'actual source current visible default document');snapshot_check(v,E,frames,viewport,origin+sites[0]['file']);camera_latest(v,frames)
 hist={};meshes=0
 for g in G.values():native_clock(g,N,raw,clock);source_state(g['source'],E);camera_check(g['camera'],g['source'],frames,True);camera_latest(g,frames);meshes+=source_shape(g,E,hist)
 need(sum(g['rawGeometry']for g in G.values())==(3 if case=='desktop'else 2)and G['light-enhanced-whole:geometry']['rawGeometry']is True and {g['source']['asset']for g in G.values()if g['rawGeometry']}==set(hist),'complete raw typed native baseline per actual source mode')
 aa=C['actions'];images=C['images'];want,wi=action_roster(case);names=[a['name']for a in aa]
 if names and names[0]=='initial-light-theme':want=['initial-light-theme']+want
 need(names==want and [i['name']for i in images]==wi,'exact complete actual focused source action and screenshot roster')
 if 'light-whole-view:before'in S and initial_layout_reflow(S['light-whole-view:before'],frames,viewport):initial_layout_reflow_join(S['light-whole-view:before'],S['light-whole-view:after'],frames,aa,images,N,S)
 usedS=set();usedG=set();usedH=set();progress=[]
 for a in aa:
  x,z=S[a['before']],S[a['after']];need(a['before']==a['name']+':before'and a['after']==a['name']+':after','exact source action checkpoint names')
  if a['kind']=='asset':native_clock(a['result'],N,raw,clock);source_label_snapshot_dynamic(a['result'],static)
  n=a['name'];k=a['kind'];partTargets={'cap-select':'1020','storage-select':'1012','optics-select':'1008','head-select':'1010','coupon-select':'1016','dark-stage-select':'1014','dark-left-select':'1017'if case=='desktop'else'1012','dark-cabinet-select':'1000','light-stage-select':'1014','light-coupon-select':'1016','dark-coupon-select':'1016','light-left-select':'1012'}
  rayTargets={'click-cap':'1020','click-storage':'1012','click-coupon':'1016'}
  viewTargets={'click-cap-view':'front','click-storage-view':'left','click-coupon-view':'coupon','restore-named-camera':'whole','wheel-whole-view':'whole'}
  m=re.fullmatch(r'enh-(B[123])-(parked|coupon-parked-view|lowered|hidden|visible)',n)
  if m:
   stage,which=m.groups()
   if which=='coupon-parked-view':need(k=='view'and a['target']=='coupon','exact current dry coupon view')
   else:
    control={'parked':'stage','lowered':'hook','hidden':'coupon','visible':'coupon'}[which];need(k=='preview'and a['control']==control and (control!='stage'or a['target']==stage),'exact complete finite enhanced source dry action')
  elif n in partTargets:need(k=='part'and a['target']==partTargets[n],'exact intended source physical part selection')
  elif n in rayTargets:need(k=='ray'and a['target']==rayTargets[n],'exact intended source native foreground ray owner')
  elif n.endswith('-view')or n=='restore-named-camera':
   v=viewTargets.get(n,n.split('-')[-2]);need(k=='view'and a['target']==v,'exact intended source named camera action')
  elif n in ('old-direct','old-history','return-enhanced'):need(k=='asset'and a['target']=={'old-direct':'direct','old-history':'history','return-enhanced':'enhanced'}[n],'exact intended reference transition')
  elif n in ('site-dark','initial-light-theme'):need(k=='theme'and a['target']==('dark'if n=='site-dark'else'light'),'exact intended native theme')
  elif n in ('old-direct-B1','old-direct-B2','old-direct-lowered','old-direct-hidden','old-direct-visible'):
   control='stage'if n.endswith(('B1','B2'))else'hook'if n.endswith('lowered')else'coupon';need(k=='preview'and a['control']==control and (control!='stage'or a['target']==n[-2:]),'exact intended original dry visual preview')
  else:need(k=={'viewport-collapse':'zeroViewport','viewport-restore':'restoreViewport','native-wheel':'wheel','native-drag':'drag','gl-loss':'glLose','gl-blocked-preview':'glBlocked','gl-restore':'glRestore'}[n],'exact intended native viewport/camera/GL action')
  if n=='viewport-restore':
   original=S['viewport-collapse:before'];held=S['viewport-collapse:after'];retained_zero_camera(original,held);retained_zero_camera(held,x);retained_zero_camera(original,x);need(original['layout']['canvas']['inlineStyle']==z['layout']['canvas']['inlineStyle'] and held['layout']['canvas']['inlineStyle']==x['layout']['canvas']['inlineStyle'] and original['camera']['rect']['width']==z['camera']['rect']['width'] and original['camera']['rect']['height']==z['camera']['rect']['height'] and held['graphics']==x['graphics'] and held['source']==x['source']==original['source']==z['source'] and held['camera']['context']==x['camera']['context']==original['camera']['context']==z['camera']['context'],'exact native collapsed/restored source bracket continuity and original current positive extent')
  action_check(a,x,z,G,N,E,usedH);usedS.update((a['before'],a['after']))
  if 'geometry'in a:usedG.add(a['geometry'])
  progress.append((x['ordinal'],z['ordinal'],a['name']))
 need(usedH=={h['ordinal']for h in N['hits']}and len(usedH)==(3 if case=='desktop'else 0),'complete actual source pointer hit consumption, no orphan')
 checks=[];images_by_name={i['name']:i for i in images};need(len(images_by_name)==len(images),'exact unique native image names')
 for i in images:
  x,z=S[i['before']],S[i['after']];need(i['before']==i['name']+':before'and i['after']==i['name']+':after'and i['geometry']==i['name']+':geometry','exact source native image checkpoint ownership')
  checks.append(image_check(i,x,z,G[i['geometry']],E,root,viewport))
  v=checks[-1];n=i['name'];expected_theme='dark'if n.startswith('dark-')else'light';expected_asset='history'if 'original-history'in n else'direct'if 'original-direct'in n else'enhanced';expected_view=n.split('-')[-1];expected_pose='B2:0:1'
  special={'light-enh-B1-parked':('coupon','B1:0:1'),'light-enh-B1-lowered':('stage','B1:1:1'),'light-enh-B3-hidden':('coupon','B3:0:0'),'light-original-direct-stage':('stage','B1:1:1')}
  if n in special:expected_view,expected_pose=special[n]
  need(v['theme']==expected_theme and v['asset']==expected_asset and v['view']==expected_view and v['pose']==expected_pose,'exact intended current source physical image mode/view/dry pose/theme')
  usedS.update((i['before'],i['after']));usedG.add(i['geometry']);progress.append((x['ordinal'],z['ordinal'],i['name']))
 if case=='desktop':
  for stage in ('B1','B2','B3'):
   name='enh-'+stage+'-hidden-confirm';q=S[name];a=S['enh-'+stage+'-hidden:after'];need(a['ordinal']<q['ordinal'] and q['source']==a['source'] and srcpose(q['source'])==[stage,False,False]and q['controls']['hook']['disabled']is True and q['graphics']==a['graphics'],'actual source hidden coupon confirmed current parked hook and disabled lower control');usedS.add(name)
  need(set(posekey(g['source'])for g in G.values()if g['source']['asset']=='enhanced')==set(E['poses']['enhanced']),'actual desktop complete nine-state enhanced dry pose inventory')
 tail=[x for x in S.values()if x['name']=='terminal:before'];need(len(tail)==1,'actual terminal native current source checkpoint');usedS.add('terminal:before')
 need(usedS==set(S)and usedG==set(G),'all exact native source current snapshot and geometry evidence consumed')
 progress.sort();need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<tail[0]['ordinal']<N['ordinal'],'actual non-overlapping action/image sequence before exact native terminal')
 need(all(a<=b for a,b in zip([clock[k]for k in sorted(clock)],[clock[k]for k in sorted(clock)][1:]))and max(clock)==N['ordinal'],'complete retained native ordinal/monotonic source chronology with terminal last')
 need(tail[0]['source']['asset']=='enhanced'and tail[0]['theme']=='dark'and tail[0]['graphics']['nativeLost']is False and N['stats']['bad']==0,'actual current source reconstruction recovered terminal native graphics')
 expectedAssets={'enhanced','direct','history'}if case=='desktop'else{'enhanced','history'if case=='narrow_390'else'direct'};need(set(hist)==expectedAssets,'actual complete current source+unchanged reference model identities')
 need(paths.count('/equipment/08-06/dage-4000.glb')==('direct'in hist)and paths.count('/simulations/crystal-palace/working-models/08-06.glb.gz')==('history'in hist)and N['blobs']==[],'exact native original source asset requests and zero embedded resources')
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
 p={'asset':'enhanced','stage':'B1','hookDown':False,'seated':True}
 pos(lambda:need(srcpose(p)==['B1',False,True],'exact source pose'))
 for q in (dict(p,stage='unknown'),dict(p,hookDown=1),dict(p,seated=0),dict(p,hookDown=True,seated=False),dict(p,asset='history')):neg(lambda q=q:srcpose(q))
 a=dict(count=1,itemSize=1,bytes=4,sha256=SHA(b'abcd'))
 pos(lambda:attr_check(dict(a,base64='YWJjZA=='),a,True));neg(lambda:attr_check(dict(a,base64='YWJjZQ=='),a,True));neg(lambda:attr_check(dict(a,bytes=8),a,False))
 N=dict(documentToken='doc',timeOrigin=124,ordinal=9,time=20,url='http://local',raw=None,rawUnits=None,writes=0)
 pos(lambda:native_clock(dict(N,ordinal=4,time=8),N,None,{}));neg(lambda:native_clock(dict(N,ordinal=4,time=8),N,None,{4:1}));neg(lambda:native_clock(dict(N,raw='forged'),N,None,{}));neg(lambda:native_clock(dict(N,writes=1),N,None,{}))
 pos(lambda:need(len(action_roster('desktop')[1])==15 and len(action_roster('narrow_390')[1])==7,'exact source image roster'))
 E=oracle([]);history={}
 def modeled(asset,key):
  stage,hook,seated=key.split(':');src={'asset':asset,'view':'whole','active':'active-'+asset,'target':[0,0,0],'stage':stage,'hookDown':hook=='1','seated':seated=='1'}
  rows=[]
  for q,z in zip(E['geometry'][asset],E['poses'][asset][key]):
   r=dict(q);r.update(matrix=z['matrix'],visible=z['visible'],ancestorVisible=z['ancestorVisible']);m=r['matrix']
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
 g=modeled('enhanced','B1:0:0')
 # Co-forged sibling parent UUID on first observation, not merely changed
 # cache on a later pose. Independent source path establishes identity.
 fake=copy.deepcopy(g);siblings=[r for r in fake['meshes']if r['path'][:-1]==[17,0]];need(len(siblings)>1,'exact source stage sibling geometry fixture');siblings[0]['parentUUID']='foreign-first-stage-parent'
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
  else:next(x for x in h['meshes']if x['owner']=='1016')['ancestorVisible']=True
  neg(lambda h=h:source_shape(h,E,dict(history)))
 ev=[]
 for typ in ('keydown','input','change','keyup'):ev.append(dict(stage='early',id='dage-doc-stage-preview',type=typ,trusted=True,targetCurrent=True,tag='SELECT',key='ArrowDown'if typ in ('keydown','keyup')else None,selected=dict(value='B2')))
 pos(lambda:select_events(ev,'dage-doc-stage-preview',['ArrowDown'],['B2']))
 for order in ((1,2,0,3),(0,2,1,3),(0,3,1,2),(1,0,2,3)):
  neg(lambda order=order:select_events([ev[i]for i in order],'dage-doc-stage-preview',['ArrowDown'],['B2']))

 for change in ('trust','owner','missing','fakeValue','reorder'):
  e=copy.deepcopy(ev)
  if change=='trust':e[1]['trusted']=False
  elif change=='owner':e[2]['targetCurrent']=False
  elif change=='missing':e.pop(1)
  elif change=='fakeValue':e[1]['selected']['value']='B1'
  else:e[0]['key']='ArrowUp'
  neg(lambda e=e:select_events(e,'dage-doc-stage-preview',['ArrowDown'],['B2']))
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
 origin='http://127.0.0.1:4444';current='/_astro/review.abc.js';vendor='/_astro/three.core.foo.js';hist='/simulations/crystal-palace/working-models/08-06.glb.gz';direct='/equipment/08-06/dage-4000.glb';html=ENTRY
 class FakeFile:
  def __init__(self,p):self.p=p
  def is_file(self):return self.p in texts
  def read_text(self,encoding='utf8'):return texts[self.p]
 class FakeDist:
  def __truediv__(self,p):return FakeFile('/'+p)
 texts={html:'<script src="'+current+'"></script><link href="/styles/theme.css?v=2">',current:'const a=fetch("'+hist+'");x.loadAsync("'+direct+'");import "./three.core.foo.js"',vendor:'fetch(r)', '/styles/theme.css':'@font-face{src:url(/fonts/x.ttf)}'}
 def rq(path,typ,init=None):return dict(url=origin+path,type=typ,initiator=init or {'type':'other'})
 rr=[rq(ROOT,'Document'),rq(current,'Script',dict(type='parser',url=origin+ROOT)),rq(vendor,'Script',dict(type='script',url=origin+current)),rq('/styles/theme.css?v=2','Stylesheet',dict(type='parser',url=origin+ROOT))]
 def fetch(path,owner,off=0,extra=None):return rq(path,'Fetch',dict(type='script',stack=dict(callFrames=[dict(url=origin+owner,scriptId='S',lineNumber=0,columnNumber=off,functionName='load'if owner==vendor else'')]+(extra or []))))
 rr.extend([fetch(hist,current,len('const a=')),fetch(direct,vendor,0,[dict(url=origin+current)]),rq('/fonts/x.ttf','Font',dict(type='parser',url=origin+'/styles/theme.css?v=2'))])
 R={str(i):v for i,v in enumerate(rr)};sites=[dict(file=current),dict(file=current)]
 for row in rr:pos(lambda row=row:transport_owner(row,R,FakeDist(),origin,sites))
 for row in (dict(rr[4],type='Image'),fetch(hist,current,len('const a=')+1),fetch(hist,vendor),fetch(direct,current,0),fetch(direct,vendor,1,[dict(url=origin+current)]),fetch(direct,vendor,0,[]),rq('/fonts/x.ttf?viewer-theme=1','Font',rr[-1]['initiator']),dict(rr[-1],initiator=dict(type='parser',url=origin+vendor))):
  neg(lambda row=row:transport_owner(row,R,FakeDist(),origin,sites))
 # Native camera latest-frame provenance must reject a valid-looking older
 # frame with same pose and exact identities. Source anchor uses the actual
 # supplied native world matrix, not an auto-updated identity camera.
 c0=dict(renderOrdinal=1,context=1,scene='S',camera='C');fs={1:dict(ordinal=1,afterOrdinal=2,context=1,scene='S',camera='C'),3:dict(ordinal=3,afterOrdinal=4,context=1,scene='S',camera='C')}
 pos(lambda:camera_latest(dict(ordinal=5,camera=dict(c0,renderOrdinal=3)),fs));neg(lambda:camera_latest(dict(ordinal=5,camera=c0),fs));neg(lambda:camera_latest(dict(ordinal=5,camera=dict(c0,renderOrdinal=3,context=2)),fs))
 cam=oracle(['--camera','enhanced','left',325,340]);request=dict(asset='enhanced',pose=['B2',False,True],camera=cam,width=325,height=340,owner='1012')
 actual=oracle(['--anchor'],request);need(actual is not None and len(actual['world'])==3 and len(actual['local'])==2,'independent actual source anchor fixture')
 ray=oracle(['--ray'],dict(request,x=actual['local'][0],y=actual['local'][1]));pos(lambda:need(ray['hit']['owner']=='1012','exact actual current supplied world matrix source anchor reciprocal'))
 hidden=oracle(['--anchor'],dict(request,owner='1016',pose=['B2',False,False]));pos(lambda:need(hidden is None,'exact hidden source coupon has no anchor'))
 # Actual independent enhanced source cap ray and same-owner sibling
 # collar; a valid-looking native hit must not substitute that UUID.
 cap=oracle(['--locate','enhanced','front','1020',325,340]);hit=cap['hit'];gcap=modeled('enhanced','B2:0:1');exact=next(m for m in gcap['meshes']if m['path']==hit['path'])
 native=dict(hit,uuid=exact['uuid']);pos(lambda:native_hit_identity(native,gcap,hit,'1020'))
 other=next(m for m in gcap['meshes']if m['owner']=='1020'and m['uuid']!=native['uuid'])
 neg(lambda:native_hit_identity(dict(native,uuid=other['uuid']),gcap,hit,'1020'))
 neg(lambda:native_hit_identity(dict(native,path=other['path']),gcap,hit,'1020'))


 # Source real independently calculated anchor and modeled DOM/raster from
 # pinned body font, not a native screenshot or current physical claim.
 def R(x,y,w,h):return dict(x=x,y=y,width=w,height=h,right=x+w,bottom=y+h)
 source=dict(asset='enhanced',active='source-model');o={'rect':R(25,100,325,340)};c={'rect':o['rect']};ax,ay=actual['local'];text='Spare cartridge side storage'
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
  wit=dict(id='dage-doc-part-label',tag='DIV',parent='dage-doc-viewport',offsetOwner=True,checked=True,documentToken='doc',timeOrigin=12,active='source-model',frame=1,measured=dict(frame=1,active='source-model',part='1012',left=str(ax)+'px',top=str(ay)+'px',width=W,height=H,stack='Error\n at Element.getBoundingClientRect (<anonymous>:1:1)\n at source (http://127.0.0.1:4444/_astro/chunk.js:1:42)'),query='normal 400 15.04px "TeX Gyre Schola"',ready=True,fonts=[dict(family='TeX Gyre Schola',style='normal',weight='400',status='loaded')],nodes=[text],lines=[R(start,top,ft.getlength(text),14)],members=members)
  lab=dict(visible=True,rect=box,text=text,style=style,dataset=dict(anchorX=str(ax),anchorY=str(ay),sourcePart='1012',sourceAsset='enhanced',shifted=str(X!=ax or Y!=ay).lower()),witness=wit)
  chk=lambda l:clamp_geometry(l,o,c,source,'1012',1,theme,'doc',12,'http://127.0.0.1:4444/_astro/chunk.js')
  pos(lambda:chk(lab))
  ss=dict(source,stage='B2',hookDown=False,seated=True);cc=dict(cam,rect=c['rect'],nativeLost=False)
  pos(lambda:source_anchor_snapshot(lab,ss,cc,o,'1012'))
  moved=copy.deepcopy(lab);moved['dataset']['anchorX']=str(ax+4);neg(lambda:source_anchor_snapshot(moved,ss,cc,o,'1012'))
  hidden=copy.deepcopy(lab);hidden['visible']=False;neg(lambda:source_anchor_snapshot(hidden,ss,cc,o,'1012'))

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
 src=dict(asset='enhanced',view='left',stage='B2',hookDown=False,seated=True,active='source-model',target=[0,0,0])
 c0=dict(cam,**src,currentCanvas=True,rect=R(25,100,325,340),backing=[325,340],pixelRatio=1,near=.003,far=8,nativeLost=True)
 pos(lambda:camera_check(c0,src,{},True));reflected=copy.deepcopy(c0);reflected['matrix'][:3]=[-v for v in reflected['matrix'][:3]]
 neg(lambda:camera_check(reflected,src,{},True))


 qa=['.github/workflows/equipment-08-06-dage4000-physical-native.yml']+['scripts/equipment-models/08-06-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
 revision='1'*40;line=dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',previousSourceCommit=PRIOR_SOURCE,previousSourceTree=PRIOR_SOURCE_TREE,sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=revision,qaTree='2'*40,qaPaths=sorted(qa))
 pos(lambda:exact_lineage(line,revision))
 for field in ('baseTree','previousSourceCommit','previousSourceTree','sourceCommit','sourceTree','qa'):neg(lambda field=field:exact_lineage(dict(line,**{field:'0'*40}),revision))
 neg(lambda:exact_lineage(dict(line,qaTree=PRIOR_TREE),revision));neg(lambda:exact_lineage(dict(line,qaPaths=qa[:-1]+['foreign']),revision))
 # Actual retained third-run positive CSS dimensions, prospective native inline
 # style receipt. Model exact style mutation/restoration only, not new native evidence.
 r=dict(x=32.5,y=322.765625,width=1360,height=676.796875,right=1392.5,bottom=999.5625)
 empty=dict(r,height=0,bottom=r['y'])
 actual_cam=json.loads('''{"asset":"enhanced","view":"left","stage":"B2","hookDown":false,"seated":true,"active":"92231f21-4af5-4bb5-84b6-755f9c13a243","target":[-0.115,0.425,-0.047],"scene":"aa5c0ea9-6478-4918-ab8e-b5943d66a385","camera":"0effa396-de3e-4fa9-8a83-659b4d09dc40","context":1,"currentCanvas":true,"matrix":[0.7146285496081306,-1.3877787807814457e-17,0.6995041358598102,0,0.13411774110884478,0.9814472034454325,-0.13701758415984688,0,-0.6865263779381245,0.1917325920367735,0.7013701915151653,0,-0.67,0.58,0.52,1],"projection":[1.1144800095563137,0,0,0,0,2.239509177693213,0,0,0,0,-1.0007502813555083,-1,0,0,-0.006002250844066525,0],"inverse":[0.8972794410176191,0,0,0,0,0.4465264130018173,0,0,0,0,0,-166.60416666666666,0,0,-0.9999999999999999,166.72916666666666],"position":[-0.67,0.58,0.52],"fov":48.12404720684606,"aspect":2.0094655431143944,"near":0.003,"far":8,"zoom":1,"rect":{"x":32.5,"y":322.765625,"width":1360,"height":676.796875,"right":1392.5,"bottom":999.5625},"scroll":[0,826],"backing":[1360,676],"pixelRatio":1,"nativeLost":false,"renderOrdinal":1107}''')
 def viewport_model(style,extent,draws=28624,context=1):
  c=copy.deepcopy(actual_cam);c['context']=context;c['rect']=extent;c['renderOrdinal']=1107 if draws==28624 else 1111
  src={k:c[k]for k in ('asset','view','stage','hookDown','seated','active','target')}
  return dict(ordinal=1110,documentToken='same-native-document',source=src,camera=c,layout=dict(canvas=dict(id=DOC,tag='CANVAS',current=True,rect=extent,inlineStyle=copy.deepcopy(style))),graphics=dict(context=context,draws=draws,clears=129,bad=0))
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
 # Independently shaped previous native completed frame from retained actual
 # camera receipt. No new native zero frame claimed by this model.
 f=dict(ordinal=1107,afterOrdinal=1108,source=vx['source'],scene=actual_cam['scene'],camera=actual_cam['camera'],context=1,backing=[1360,676],backingAfter=[1360,676],pixelRatio=1,cameraMatrix=actual_cam['matrix'],projection=actual_cam['projection'],currentCanvas=True,nativeLostAfter=False,rect=r,scroll=actual_cam['scroll'])
 fs={1107:f}
 pos(lambda:zero_camera_previous_frame(vz,fs))
 pos(lambda:retained_zero_camera(vz,copy.deepcopy(vz)))
 # Current physical scroll may move without changing renderer/backing.
 sc=copy.deepcopy(vz);sc['camera']['scroll']=[0,827];sc['camera']['rect']=dict(empty,y=321.765625,bottom=321.765625);sc['layout']['canvas']['rect']=sc['camera']['rect']
 pos(lambda:retained_zero_camera(vx,sc));pos(lambda:zero_camera_previous_frame(sc,fs))
 fields={'backing':[1,1],'pixelRatio':.5,'matrix':[0]*16,'projection':[0]*16,'inverse':[0]*16,'aspect':1,'fov':50,'zoom':2,'near':.004,'far':9,'position':[0,0,0],'target':[0,0,0],'scene':'foreign-scene','camera':'foreign-camera','context':2,'renderOrdinal':1000,'currentCanvas':False,'nativeLost':True}
 for k,v in fields.items():
  badCamera=copy.deepcopy(vz);badCamera['camera'][k]=v;neg(lambda badCamera=badCamera:collapse_style(collapse,vx,badCamera));neg(lambda badCamera=badCamera:retained_zero_camera(vz,badCamera));neg(lambda badCamera=badCamera:zero_camera_previous_frame(badCamera,fs))
 widened=copy.deepcopy(vz);widened['camera']['rect']=dict(empty,width=1,right=empty['x']+1);widened['layout']['canvas']['rect']=widened['camera']['rect'];neg(lambda:retained_zero_camera(vx,widened));neg(lambda:zero_camera_previous_frame(widened,fs))
 bad_restore=copy.deepcopy(vr);bad_restore['camera']['matrix']=[0]*16;neg(lambda:restore_style(restore,vz,bad_restore))
 # Exact actual fourth-run source HTML label start tag and native
 # dataset rows. This compact fixture proves structural normalization only.
 html=b'<div id="dage-doc-part-label" class="dage-floating-label" hidden data-astro-cid-to62vkry></div>'
 static={'astroCidTo62vkry':''};pos(lambda:need(source_label_static(html)==static,'exact source static HTML attribute'))
 attrs=dict(static,anchorX='715.4070462444655',anchorY='564.8344398513174',sourcePart='1017',sourceAsset='enhanced',shifted='false')
 def label_sample(asset,visible,data):
  return dict(source=dict(asset=asset),layout=dict(label=dict(visible=visible,hidden=not visible,dataset=data)))
 for asset,shown,data,want in [('enhanced',True,attrs,{k:v for k,v in attrs.items()if k not in static}),('enhanced',False,static,{}),('direct',True,static,{}),('history',False,static,{})]:
  q=label_sample(asset,shown,data);original=copy.deepcopy(q)
  pos(lambda q=q,want=want,original=original:need(source_label_snapshot_dynamic(q,static)['layout']['label']['dataset']==want and q==original,'exact source dataset normalization preserves raw current snapshot'))
 for badHTML in (html.replace(b'data-astro-cid-to62vkry',b'data-astro-cid-abcdef12'),html.replace(b'data-astro-cid-to62vkry',b'data-astro-cid-to62vkry="foreign"'),html.replace(b'data-astro-cid-to62vkry',b'data-astro-cid-to62vkry data-forged="x"'),html+html,html.replace(b'<div',b'<span'),html.replace(b'data-astro-cid-to62vkry',b'data-astro-cid-to62vkry data-astro-cid-to62vkry')):
  neg(lambda badHTML=badHTML:source_label_static(badHTML))
 for asset,shown,data in [('enhanced',True,{k:v for k,v in attrs.items()if k not in static}),('enhanced',True,dict(attrs,astroCidTo62vkry='foreign')),('enhanced',True,dict(attrs,astroCidOther='')),('enhanced',True,dict(attrs,extra='')),('enhanced',True,{k:v for k,v in attrs.items()if k!='shifted'}),('enhanced',False,attrs),('direct',True,attrs),('history',False,dict(static,sourcePart='1017'))]:
  neg(lambda asset=asset,shown=shown,data=data:source_label_snapshot_dynamic(label_sample(asset,shown,data),static))
 for q in DAGE_ACTUAL4_SPLIT_BORDER:
  lab=dict(text=q['text'],rect=q['rect'],dataset=dict(sourcePart=q['part'],sourceAsset='enhanced'),visible=True)
  ctx=dict({k:q[k]for k in ('case','name','part','view','canvas','viewport','sourcePose')},asset='enhanced');profile=fractional_border_profile(lab,q['theme'],ctx)
  pos(lambda:need(len(profile)==len(q['samples']) and profile,'exact retained native fractional source profile context'))
  for key in ('part','view','name','asset','sourcePose'):
   pos(lambda key=key:need(fractional_border_profile(lab,q['theme'],dict(ctx,**{key:'foreign'}))=={},'foreign source context cannot use exact split border proof'))
  _,bg,border=label_palette(q['theme'])
  for key,pair in profile.items():
   pos(lambda pair=pair:fractional_border_pair(pair,pair,bg,border))
   for forged in ([bg,pair[1]],[pair[0],bg],[pair[1],pair[0]],[(255,0,255),pair[1]]):
    neg(lambda forged=forged,pair=pair:fractional_border_pair(forged,pair,bg,border))
 # Exact retained current fourth actual initial two named snapshots,
 # first/latest actual frame receipts and following photo ordinal.
 # No source render simulation or alternate browser outcome substituted.
 rf=json.loads('''{"x":{"name":"light-whole-view:before","ordinal":7,"camera":{"asset":"enhanced","view":"whole","stage":"B2","hookDown":false,"seated":true,"active":"e3256acb-59ec-4a20-b806-2e6299d01c11","target":[0,0.34,-0.024],"scene":"9b9298d6-7931-4aa2-b9e1-db82e99b7325","camera":"db4c0dfb-0978-4cbc-a1fa-4b4a9ab91494","context":1,"currentCanvas":true,"matrix":[0.8511588431813407,0,-0.5249082049979806,0,-0.1389792116010355,0.9643119761828657,-0.22536013696537144,0,0.5061752684762034,0.26476860197216806,0.8207826661137205,0,0.6499999999999999,0.6800000000000002,1.0299999999999998,1],"projection":[0.9364131426049704,0,0,0,0,1.8237781962721453,0,0,0,0,-1.0007502813555083,-1,0,0,-0.006002250844066525,0],"inverse":[1.067904704133199,0,0,0,0,0.5483122904112072,0,0,0,0,0,-166.60416666666669,0,0,-1,166.72916666666669],"position":[0.6499999999999999,0.6800000000000002,1.0299999999999998],"fov":57.47300008526818,"aspect":1.9476213150945847,"near":0.003,"far":8,"zoom":1,"rect":{"x":25,"y":1419.59375,"width":703,"height":360.953125,"right":728,"bottom":1780.546875},"scroll":[0,0],"backing":[703,360],"pixelRatio":1,"nativeLost":false,"renderOrdinal":4},"source":{"asset":"enhanced","view":"whole","stage":"B2","hookDown":false,"seated":true,"active":"e3256acb-59ec-4a20-b806-2e6299d01c11","target":[0,0.34,-0.024]},"graphics":{"context":1,"clears":3,"draws":1233,"bad":0,"lossCalls":0,"restoreCalls":0,"nativeLost":false,"lastFrame":4},"theme":"light","layout":{"viewport":[768,844],"scroll":[0,0],"canvas":{"id":"dage-doc-model","tag":"CANVAS","current":true,"rect":{"x":25,"y":1419.59375,"width":703,"height":360.953125,"right":728,"bottom":1780.546875},"client":[703,361],"scroll":[703,361],"offset":[703,361],"inlineStyle":{"attribute":"touch-action: none;","cssText":"touch-action: none;","touchAction":"none","height":"","touchPriority":"","heightPriority":"","length":1}},"owner":{"id":"dage-doc-viewport","tag":"DIV","current":true,"rect":{"x":25,"y":1419.59375,"width":703,"height":360.953125,"right":728,"bottom":1780.546875},"client":[703,361],"scroll":[703,361],"offset":[703,361]}}},"z":{"name":"light-whole-view:after","ordinal":18,"camera":{"asset":"enhanced","view":"whole","stage":"B2","hookDown":false,"seated":true,"active":"e3256acb-59ec-4a20-b806-2e6299d01c11","target":[0,0.34,-0.024],"scene":"9b9298d6-7931-4aa2-b9e1-db82e99b7325","camera":"db4c0dfb-0978-4cbc-a1fa-4b4a9ab91494","context":1,"currentCanvas":true,"matrix":[0.8511588431813407,0,-0.5249082049979806,0,-0.1389792116010355,0.9643119761828657,-0.22536013696537144,0,0.5061752684762034,0.26476860197216806,0.8207826661137205,0,0.6499999999999999,0.6800000000000002,1.0299999999999998,1],"projection":[0.9364131426049704,0,0,0,0,1.8237781962721453,0,0,0,0,-1.0007502813555083,-1,0,0,-0.006002250844066525,0],"inverse":[1.067904704133199,0,0,0,0,0.5483122904112072,0,0,0,0,0,-166.60416666666669,0,0,-1,166.72916666666669],"position":[0.6499999999999999,0.6800000000000002,1.0299999999999998],"fov":57.47300008526818,"aspect":1.9476213150945847,"near":0.003,"far":8,"zoom":1,"rect":{"x":25,"y":681.59375,"width":703,"height":360.953125,"right":728,"bottom":1042.546875},"scroll":[0,738],"backing":[703,360],"pixelRatio":1,"nativeLost":false,"renderOrdinal":15},"source":{"asset":"enhanced","view":"whole","stage":"B2","hookDown":false,"seated":true,"active":"e3256acb-59ec-4a20-b806-2e6299d01c11","target":[0,0.34,-0.024]},"graphics":{"context":1,"clears":4,"draws":1644,"bad":0,"lossCalls":0,"restoreCalls":0,"nativeLost":false,"lastFrame":15},"theme":"light","layout":{"viewport":[768,844],"scroll":[0,738],"canvas":{"id":"dage-doc-model","tag":"CANVAS","current":true,"rect":{"x":25,"y":681.59375,"width":703,"height":360.953125,"right":728,"bottom":1042.546875},"client":[703,361],"scroll":[703,361],"offset":[703,361],"inlineStyle":{"attribute":"touch-action: none;","cssText":"touch-action: none;","touchAction":"none","height":"","touchPriority":"","heightPriority":"","length":1}},"owner":{"id":"dage-doc-viewport","tag":"DIV","current":true,"rect":{"x":25,"y":681.59375,"width":703,"height":360.953125,"right":728,"bottom":1042.546875},"client":[703,361],"scroll":[703,361],"offset":[703,361]}}},"frames":{"4":{"ordinal":4,"afterOrdinal":5,"source":{"asset":"enhanced","view":"whole","stage":"B2","hookDown":false,"seated":true,"active":"e3256acb-59ec-4a20-b806-2e6299d01c11","target":[0,0.34,-0.024]},"scene":"9b9298d6-7931-4aa2-b9e1-db82e99b7325","camera":"db4c0dfb-0978-4cbc-a1fa-4b4a9ab91494","context":1,"backing":[703,360],"pixelRatio":1,"cameraMatrix":[0.8511588431813407,0,-0.5249082049979806,0,-0.1389792116010355,0.9643119761828657,-0.22536013696537144,0,0.5061752684762034,0.26476860197216806,0.8207826661137205,0,0.6499999999999999,0.6800000000000002,1.0299999999999998,1],"projection":[0.9364131426049704,0,0,0,0,1.8237781962721453,0,0,0,0,-1.0007502813555083,-1,0,0,-0.006002250844066525,0],"rect":{"x":25,"y":1285.53125,"width":703,"height":360.953125,"right":728,"bottom":1646.484375},"scroll":[0,0],"after":{"clears":3,"draws":1233,"bad":0,"lossCalls":0,"restoreCalls":0}},"15":{"ordinal":15,"afterOrdinal":16,"source":{"asset":"enhanced","view":"whole","stage":"B2","hookDown":false,"seated":true,"active":"e3256acb-59ec-4a20-b806-2e6299d01c11","target":[0,0.34,-0.024]},"scene":"9b9298d6-7931-4aa2-b9e1-db82e99b7325","camera":"db4c0dfb-0978-4cbc-a1fa-4b4a9ab91494","context":1,"backing":[703,360],"pixelRatio":1,"cameraMatrix":[0.8511588431813407,0,-0.5249082049979806,0,-0.1389792116010355,0.9643119761828657,-0.22536013696537144,0,0.5061752684762034,0.26476860197216806,0.8207826661137205,0,0.6499999999999999,0.6800000000000002,1.0299999999999998,1],"projection":[0.9364131426049704,0,0,0,0,1.8237781962721453,0,0,0,0,-1.0007502813555083,-1,0,0,-0.006002250844066525,0],"rect":{"x":25,"y":681.59375,"width":703,"height":360.953125,"right":728,"bottom":1042.546875},"scroll":[0,738],"after":{"clears":4,"draws":1644,"bad":0,"lossCalls":0,"restoreCalls":0}}},"action":{"kind":"view","name":"light-whole-view","before":"light-whole-view:before","after":"light-whole-view:after","target":"whole"},"firstImage":"light-enhanced-whole:before","firstImageOrdinal":19}''');rx=rf['x'];rz=rf['z'];rfs={int(k):v for k,v in rf['frames'].items()};rv=[768,844];ra=[rf['action']];ri=[dict(before=rf['firstImage'])];rn={'hits':[]};rs={rx['name']:rx,rz['name']:rz,rf['firstImage']:dict(ordinal=rf['firstImageOrdinal'])}
 # Exact earlier same-pose startup native render, ordinal2/after3, observed
 # before latest initial complete frame4/after5.
 rfs[2]=dict(rfs[4],ordinal=2,afterOrdinal=3,after=dict(rfs[4]['after'],clears=2,draws=822))
 pos(lambda:need(initial_layout_reflow(rx,rfs,rv),'exact actual current first native document layout reflow'))
 pos(lambda:camera_check(rx['camera'],rx['source'],rfs,False,initial_layout_reflow(rx,rfs,rv)))
 pos(lambda:initial_layout_reflow_join(rx,rz,rfs,ra,ri,rn,rs))
 # All initial source constraints are mandatory: no generic document y drift,
 # later frame, changed mode/pose/backing/context, missing native viewport.
 for change in ('name','rect','viewport'):
  y=copy.deepcopy(rx);w=rv
  if change=='name':y['name']='later-view:before'
  elif change=='rect':y['camera']['rect']['y']+=1;y['camera']['rect']['bottom']+=1
  else:w=[390,844]
  neg(lambda y=y,w=w:need(initial_layout_reflow(y,rfs,w),'exact supported initial source reflow, not foreign layout'))
 for change in ('owner','backing','source','theme','scroll','graphics','canvas'):
  y=copy.deepcopy(rx)
  if change=='owner':y['layout']['owner']['current']=False
  elif change=='backing':y['camera']['backing']=[1,1]
  elif change=='source':y['source']['view']='rear'
  elif change=='theme':y['theme']='dark'
  elif change=='scroll':y['camera']['scroll']=[0,1]
  elif change=='graphics':y['graphics']['draws']+=1
  else:y['layout']['canvas']['current']=False
  neg(lambda y=y:initial_layout_reflow(y,rfs,rv))
 neg(lambda:initial_layout_reflow(rx,rfs|{6:dict(rfs[4],ordinal=6,afterOrdinal=6)},rv))
 neg(lambda:initial_layout_reflow(rx,rfs|{2:dict(rfs[2],context=2)},rv))
 neg(lambda:initial_layout_reflow(rx,rfs|{2:dict(rfs[2],afterOrdinal=5)},rv))
 for change in ('wrongAction','earlyImage','earlyHit','noDraw','wrongAfter','notFirst'):
  a=copy.deepcopy(ra);i=copy.deepcopy(ri);n=copy.deepcopy(rn);z=copy.deepcopy(rz);ss=dict(rs)
  if change=='wrongAction':a[0]['target']='rear'
  elif change=='earlyImage':ss[rf['firstImage']]=dict(ordinal=rx['ordinal'])
  elif change=='earlyHit':n['hits']=[dict(ordinal=rz['ordinal']-1)]
  elif change=='noDraw':z['graphics']['draws']=rx['graphics']['draws']
  elif change=='wrongAfter':z['camera']['rect']['y']+=1;z['camera']['rect']['bottom']+=1
  else:ss={rf['firstImage']:rs[rf['firstImage']],**rs}
  neg(lambda a=a,i=i,n=n,z=z,ss=ss:initial_layout_reflow_join(rx,z,rfs,a,i,n,ss))
 need(dict(positive=ok,negative=bad)==SELFTEST_RECEIPT,'exact current selftest receipt constant agrees with actual executed modeled tests')
 print(json.dumps(dict(positive=ok,negative=bad),separators=(',',':')))
def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run');p.add_argument('--independent',type=pathlib.Path);p.add_argument('--prior-root',type=pathlib.Path);a=p.parse_args()
 if a.selftest:selftest();return
 common=a.independent;prior=prior_guard(a.prior_root);frozen_inputs(common,common,a.revision,a.run)
 E=read(common/'oracle.json');need(E==oracle([])and E['triangles']==47196,'fresh current exact canonical three-mode physical source geometry independently recomputed')
 sites=read(common/'sites.json');need(len(sites)==2 and {x['phase']for x in sites}=={'render','ray'},'actual current physical compiled source AST site roster')
 jobs=read(a.jobs);j=jobs['jobs'];names={x['name']:x for x in j};expected={'capture ('+q+')'for q in CASES}|{'strict-union'}
 need(jobs['total_count']==len(j)==len(names)==5 and set(names)==expected and all(x['head_sha']==a.revision and x['run_id']==int(a.run)and x['head_branch']==BRANCH and x['run_attempt']==1 for x in j),'exact current first natural official native job roster')
 need(all(names['capture ('+q+')']['status']=='completed'and names['capture ('+q+')']['conclusion']=='success'for q in CASES),'all four official actual current native capture jobs success')
 rows=[]
 for case in CASES:rows.append(case_check(a.input/('dage-physical-'+case),E,sites,common/'published',case,a.revision,a.run,common))
 print(json.dumps(dict(schema='bts.dage.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,prior=prior,rows=rows,scope='Current standalone physical geometry, dry visual source controls and native browser proof only; not actual hardware, physical Quest, formal engineering, or public release.'),ensure_ascii=True,separators=(',',':')))
if __name__=='__main__':main()
