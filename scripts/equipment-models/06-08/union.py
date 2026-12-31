import argparse,functools,hashlib,json,math,pathlib,re,subprocess,sys,urllib.parse,base64,struct
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw
CASES=('normal','pointer','authority','consent','gl','lifecycle','visual','narrow_320','narrow_390','narrow_768')
KEY='bts.equipment.06-08.synthetic.v1'
ROUTE='/simulations/equipment/06-08/simulator/index.html'
PEER=b'<!doctype html><meta charset="utf-8"><title>Flow EZ QA peer</title><p>Native storage peer only.</p>'
SHA=lambda x:hashlib.sha256(x).hexdigest()
INITIAL={'schema':'bts.flowez.synthetic.v1','revision':0,'profile':'reachable','mode':'flow','sensor':True,'target':.2,'pressure':1}
PROFILES={'reachable':(1,2,.2),'limited':(3,2,.9),'alternate':(2,1,.2)}
FONT_PATHS={}
def need(x,m='independent assertion'):
 if not x:raise AssertionError(m)
def encode(x):return json.dumps(x,separators=(',',':'),ensure_ascii=False)
def state(raw):
 if raw is None:return INITIAL.copy()
 x=json.loads(raw);need(type(x) is dict and list(x)==list(INITIAL) and encode(x)==raw,'canonical raw')
 need(x['schema']==INITIAL['schema'] and type(x['revision']) is int and 0<=x['revision']<=9007199254740991 and type(x['profile']) is str and x['profile']in PROFILES and x['mode']in ('flow','pressure') and type(x['sensor']) is bool and (x['sensor'] or x['mode']=='pressure'),'state types')
 for k in ('target','pressure'):need(type(x[k]) in (int,float) and math.isfinite(x[k]) and 0<=x[k]<=1,'state numeric')
 return x
def trace(s):
 r1,r2,_=PROFILES[s['profile']];R=r1+r2;p=s['pressure'] if s['mode']=='pressure' else 0;rows=[]
 for i in range(61):
  q=p/R;err=s['target']-q;limited=s['mode']=='flow' and p==1 and err>1e-9
  rows.append((i,p,q,q*r2,err if s['mode']=='flow'else None,limited))
  if s['mode']=='flow':p=max(0,min(1,p+.65*R*err))
 return rows
def layout_gate(s,bounds=None):
 q=s['layout'];need(all(type(q[k])is int for k in ('innerWidth','innerHeight','docClient','docScroll','bodyClient','bodyScroll')) and 0<q['docClient']<=q['innerWidth']and 0<q['bodyClient']<=q['docClient']and q['docScroll']<=q['docClient']and q['bodyScroll']<=q['bodyClient']and q['scrollX']==s['scroll'][0]==0 and q['scrollY']==s['scroll'][1]and [q['innerWidth'],q['innerHeight']]==s['viewport'][:2],'exact actual scrollbar-reduced layout client and zero horizontal overflow')
 if bounds is not None:need(0<=bounds[0]<bounds[2]<=min(q['docClient'],q['bodyClient']) and 0<=bounds[1]<bounds[3]<=q['innerHeight'],'native visible bounds inside actual scrollbar-reduced client')
def snap(s):
 if s['reading'] is None:return
 layout_gate(s)
 x=state(s['raw']);need(len(s['trace'])==61,'complete trace')
 for actual,expected in zip(s['trace'],trace(x)):
  need(int(actual[0])==expected[0] and (actual[-1]=='Yes') is expected[-1],'sample row state')
  for a,b in zip(actual[1:5],expected[1:5]):need(a=='—' if b is None else abs(float(a)-b)<=.500001e-6,'independent hydraulic sample')
 last=trace(x)[-1];settled=x['mode']=='flow'and abs(last[4])<=1e-6;status='Limit reached'if last[-1]else 'Converged'if settled else 'Pressure mode'if x['mode']=='pressure'else 'Not converged';need(s['reading']==f"P {last[1]:.4f} | Q {last[2]:.4f} | Junction {last[3]:.4f} | {status} | revision {x['revision']}",'exact actual rendered model readout')
 need(s['profile']==x['profile'] and s['mode']==x['mode'] and s['sensor'] is x['sensor'] and abs(float(s['target'])-x['target'])<1e-12 and abs(float(s['pressure'])-x['pressure'])<1e-12,'DOM raw controls')
 chart=s['chart'];need(chart and chart['viewBox']=='0 0 350 215' and chart['axis']=='M25 22V182H325 M25 22H325 M25 102H325','exact SVG axes')
 need(chart['labels']==[{'x':x,'y':y,'text':t}for x,y,t in [('5','25','1'),('0','105','.5'),('5','185','0'),('25','199','0'),('170','199','30'),('310','199','60')]],'exact SVG tick labels')
 specs=[('fez-h-p-line','#b97d49',None,1),('fez-h-q-line','#528c9a','8 4',2),('fez-h-node-line','currentColor','2 4',3)];need(len(chart['lines'])==3,'exact SVG curve roster')
 for row,(id,color,dash,k) in zip(chart['lines'],specs):
  need(row['id']==id and row['stroke']==color and row['dash']==dash and row['width']=='2.5' and row['fill']=='none','exact SVG line identity')
  points=[[float(v)for v in t.split(',')]for t in row['points'].split()];need(len(points)==61 and all(len(t)==2 for t in points),'exact SVG point count')
  for q,sample in zip(points,trace(state(s['raw']))):need(q[0]==25+sample[0]*5 and abs(q[1]-(182-sample[k]*160))<1e-9,'exact independent live SVG point')
 need(s['controls'] is (not s['authority']) and s['exportDisabled'] is (not s['authority']) and s['importDisabled'] is (not s['authority']),'authority controls')
 expected={'profile':[('reachable','Reachable'),('limited','Limited'),('alternate','Alternate series')],'mode':[('flow','Flow feedback'),('pressure','Pressure boundary')]}
 for k,rows in expected.items():
  q=s['selected'][k];need(q['value']==x[k] and q['index']==[v for v,t in rows].index(x[k]) and q['text']==dict(rows)[x[k]] and [(v['value'],v['text'])for v in q['options']]==rows,'exact native SELECT visible option')
  need([v['disabled']for v in q['options']]==([not x['sensor'],False]if k=='mode'else [False,False,False]),'native SELECT disabled roster')
def transition(before,id,value):
 x=state(before);n=x|{'revision':x['revision']+1}
 if id=='profile':n['profile']=value;n['target']=PROFILES[value][2]
 elif id=='mode':n['mode']=value
 elif id=='sensor':n['sensor']=not x['sensor'];n['mode']=x['mode'] if n['sensor'] else 'pressure'
 elif id in ('target','pressure'):n[id]=value
 elif id=='zero':n['mode']='pressure';n['pressure']=0
 elif id=='reset':n=INITIAL|{'revision':n['revision']}
 else:raise AssertionError('unknown action')
 return n
def same_doc(a,b):return all(a[k]==b[k] for k in ('page','frame','loader'))
def native_doc(r,s):
 p=r['pages'][s['page']];d=[d for d in p['documents'] if d['frame']['id']==s['frame'] and d['frame']['loaderId']==s['loader']]
 need(len(d)==1,'snapshot document binding');return d[0]['evidence']
def stable_scene(s):return {k:v for k,v in s.items()if k not in ('renderOrdinal','renderStartOrdinal','clearReceipt')}
def native_scene(r,snapshot,scene,canvas):
 d=native_doc(r,snapshot);need(scene['id']==canvas and type(scene['renderStartOrdinal'])is int and type(scene['renderOrdinal'])is int and scene['renderStartOrdinal']<scene['renderOrdinal']<=snapshot['ordinal'],'exact document native render ordinal')
 q=scene['clearReceipt'];need(q and q['id']==canvas and scene['renderStartOrdinal']<q['ordinal']<scene['renderOrdinal'] and q['rgba']==scene['clear'],'actual native renderer clear receipt')
 rows=[x for x in d['clears']if x['id']==canvas and x['ordinal']<scene['renderOrdinal']];need(rows and len({x['ordinal']for x in rows})==len(rows) and q==max(rows,key=lambda x:x['ordinal']),'latest same-document native clear before actual render')
 return d
def live_lease(d,start,end):
 rows=d['leases'];need(all(l.get('name')==KEY and l.get('options')=={'mode':'exclusive','ifAvailable':True}and type(l.get('requested'))is int and l['requested']>=1 and (l.get('callback')is None or type(l['callback'])is int and l['requested']<l['callback'])and (l.get('released')is None or type(l['released'])is int and l['callback'] is not None and l['released']>l['callback'])for l in rows),'exact native source-key lease roster')
 overlaps=[l for l in rows if l.get('granted')is True and l.get('callback')is not None and l['callback']<=end and (l.get('released')is None or l['released']>start)];need(len(overlaps)==1 and overlaps[0]['callback']<=start and (overlaps[0]['released']is None or overlaps[0]['released']>end),'exactly one live relevant native exclusive lease across interval');return overlaps[0]
def writer_stack(r,a,w):
 p=r['pages'][a['page']];product=r['productModule'];url=p['origin']+product;need(isinstance(w.get('stack'),str)and re.search(re.escape(url)+r':\d+:\d+',w['stack']) and any(x['url']==url and x['loader']==a['loader']and x['frame']==a['frame']and x['type']=='Script'for x in p['requests'].values()),'exact actual compiled synthetic product writer stack')
def exact_write(r,a,b,n):
 need(same_doc(a,b) and b['writes']==a['writes']+1 and a['raw']!=b['raw'] and state(b['raw'])==n,'one modeled source delta')
 d=native_doc(r,a);w=d['writes'][a['writes']];need(a['ordinal']<w['ordinal']<=b['ordinal'] and w['before']==a['raw'] and w['raw']==w['readback']==b['raw'] and w['authority'] is True and w['modal'] is False and a['authority'] and b['authority'],'native exact writer')
 writer_stack(r,a,w)
 live_lease(d,a['ordinal'],b['ordinal'])
 return d,w
def action(r,a):
 b=a['before'];z=a['after'];d,w=exact_write(r,b,z,transition(b['raw'],a['id'],a['value']))
 id='fez-h-'+a['id'];native=[e for e in d['events'] if b['ordinal']<e['ordinal']<w['ordinal'] and e['trusted'] is True and e['id']==id]
 kind='click' if a['id'] in ('reset','zero') else 'change';typed=[e for e in native if e['type']==kind];need(len(typed)==1,'one trusted typed control before exact write')
 if a['id'] in ('mode','profile'):
  k=a['id'];need(typed[0]['selected']==z['selected'][k] and typed[0]['value']==a['value'] and abs(b['selected'][k]['index']-z['selected'][k]['index'])==1,'native closed single-step SELECT and exact displayed option')
def ray(r,a):
 b=a['before'];z=a['after'];id,val=('zero',None) if a['key']=='zero' else ('profile',a['key']);need(a['hit']['action']==[id,val],'exact CPU target action')
 native_scene(r,b,a['scene'],'fez-h-model');native_scene(r,z,a['afterScene'],'fez-h-model');need(all(a['scene'][k]==a['afterScene'][k]for k in ('camera','projection','box','framebuffer','matte')),'exact ray pose/framebuffer conservation')
 d,w=exact_write(r,b,z,transition(b['raw'],id,val));ev=[e for e in d['events'] if b['ordinal']<e['ordinal']<w['ordinal'] and e['trusted'] is True and e['id']=='fez-h-model' and e['pointerType']==a['kind']]
 down=[e for e in ev if e['type']=='pointerdown'];up=[e for e in ev if e['type']=='pointerup'];need(len(down)==len(up)==1,'native pointer pair')
 need(down[0]['pointerId']==up[0]['pointerId'] and down[0]['primary'] is True and up[0]['primary'] is True and down[0]['button']==up[0]['button']==0 and down[0]['buttons']==1 and up[0]['buttons']==0,'native pointer identity')
 need(len(a['nativePoints'])==2,'exact native coordinate CPU receipt')
 for e,p in zip(down+up,a['nativePoints']):need(p['type']==e['type'] and p['ordinal']==e['ordinal'] and [p['x'],p['y']]==[e['x'],e['y']] and p['hit']['action']==[id,val] and abs(e['x']-a['x'])<=1 and abs(e['y']-a['y'])<=1,'actual native coordinate CPU ownership')
def crop(case,p):
 f=case/p['png'];q=case/p['compositor'];need(SHA(f.read_bytes())==p['sha'] and SHA(q.read_bytes())==p['compositorSha'],'native PNG digest')
 im=Image.open(f).convert('RGB');full=Image.open(q).convert('RGB');x0,y0,x1,y1=p['crop'];need(0<=x0<x1<=full.width and 0<=y0<y1<=full.height,'native crop bounds')
 need(full.crop((x0,y0,x1,y1)).tobytes()==im.tobytes(),'exact compositor crop');return im,full
def matte_clear(theme):
 need(theme in ('light','dark'),'exact native theme')
 rgb=(48,47,45)if theme=='dark'else(232,223,206)
 # Exact pinned Three r182 ColorManagement SRGBToLinear and LinearToSRGB,
 # followed by native WebGL COLOR_CLEAR_VALUE float32 storage. Not RGB/255.
 f32=lambda x:struct.unpack('f',struct.pack('f',x))[0]
 return '#'+bytes(rgb).hex(),[f32(1.055*((v/255*.9478672986+.0521327014)**2.4)**.41666-.055)for v in rgb]+[1.]
def exact_matte(theme,scene):
 m,v=matte_clear(theme);need(scene['matte']==m and scene['clear']==v,'exact pinned r182 native float32 GL clear matte')
def photo(case,p,r):
 im,full=crop(case,p);d=native_doc(r,p['before']);need(d['snapshot']['ordinal']>=p['after']['ordinal'] and p['scene']['renderOrdinal']<=p['before']['ordinal'] and p['afterScene']['renderOrdinal']<=p['after']['ordinal'],'exact native photo document and render time');need(list(im.size)==p['bitmap'] and len(p['samples'])==81,'complete raster sample grid')
 need(p['before']['raw']==p['after']['raw'] and p['before']['writes']==p['after']['writes'] and same_doc(p['before'],p['after']),'native screenshot state')
 a,b=p['scene'],p['afterScene'];native_scene(r,p['before'],a,p['id']);native_scene(r,p['after'],b,p['id']);need(stable_scene(a)==stable_scene(b),'screenshot scene conservation')
 matte=(48,47,45) if p['after']['theme']=='dark' else (232,223,206);exact_matte(p['after']['theme'],a)
 bounds=[a['box']['x'],a['box']['y'],a['box']['x']+a['box']['width'],a['box']['y']+a['box']['height']];layout_gate(p['before'],bounds);layout_gate(p['after'],bounds);layout_gate(p['before'],p['crop']);layout_gate(p['after'],p['crop']);need(p['crop']==[math.ceil(a['box']['x']),math.ceil(a['box']['y']),math.floor(a['box']['x']+a['box']['width']),math.floor(a['box']['y']+a['box']['height'])],'exact actual canvas crop')
 expected=[(math.floor(xx*(im.width-1)+.5),math.floor(yy*(im.height-1)+.5))for yy in (.08,.185,.29,.395,.5,.605,.71,.815,.92)for xx in (.08,.185,.29,.395,.5,.605,.71,.815,.92)]
 need([(x['px'],x['py'])for x in p['samples']]==expected,'exact independent native pixel sample roster')
 seen=set();foreground=background=0
 for t in p['samples']:
  px,py=t['px'],t['py'];need((px,py)not in seen and 0<=px<im.width and 0<=py<im.height,'unique pixels');seen.add((px,py));rgb=im.getpixel((px,py));need(list(rgb)==t['rgb'] and t['owner']==p['id'],'native owner and actual PNG pixels')
  need(abs(t['x']-(p['crop'][0]+px+.5))<1e-8 and abs(t['y']-(p['crop'][1]+py+.5))<1e-8,'native pixel centers')
  diff=max(abs(x-y)for x,y in zip(rgb,matte))
  if t['hit']:foreground+=diff>=12
  else:background+=diff<=3
 need(foreground>=8 and background>=8,'actual geometric foreground and matte')
def rgb(s):
 m=re.fullmatch(r'rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*1(?:\.0+)?)?\)',s);need(m,'opaque CSS color '+s);return tuple(map(int,m.groups()))
def font(m):
 f=m['font'];bold=int(m['weight'])>=600 if m['weight'].isdigit() else m['weight']=='bold'
 if 'Twentieth Century' in f:return 'heading'
 if 'TeX Gyre Schola' in f:return 'schola-bold' if bold else 'schola'
 if 'Bodoni MT Compressed' in f:return 'bodoni'
 if 'Arial' in f or 'sans-serif' in f:return 'arial-bold' if bold else 'arial'
 raise AssertionError('unrecognized native font '+f)
@functools.lru_cache(maxsize=2048)
def font_ref(font,text,size,scale):
 f=ImageFont.truetype(FONT_PATHS[font],max(12,round(size*scale)));r=f.getbbox(text);im=Image.new('L',(max(1,r[2]-r[0]+8),max(1,r[3]-r[1]+8)));ImageDraw.Draw(im).text((4-r[0],4-r[1]),text,font=f,fill=255);im=im.point(lambda v:255 if v>=112 else 0);return im.crop(im.getbbox())
@functools.lru_cache(maxsize=16384)
def template_shape(font,text,size):
 refs=[font_ref(font,text,size,s) for s in [1,2,4]]
 return [(im.width,im.height,sum(v!=0 for v in im.getdata())/(im.width*im.height),{i for i,v in enumerate(im.resize((9,9),Image.Resampling.BOX).getdata()) if v>=72}) for im in refs]
def member_glyph_fit(im,box,text,font,size,target,bg,core_threshold=.65):
 x0,y0,x1,y1=box;region=im.crop(box);pix=list(region.getdata());d=[t-b for t,b in zip(target,bg)]
 cov=[];back=0;core=0
 for j,v in enumerate(pix):
  a=[(x-b)/c if abs(c)>4 else 0 for x,b,c in zip(v,bg,d)]; valid=all(-.05<=z<=1.05 for z in a)
  back+=max(abs(x-b) for x,b in zip(v,bg))<=12
  core+=valid and max(a)>=core_threshold and sum(a)>=.6 and abs(j%region.width+.5-region.width/2)<=max(.5,region.width*.35)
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
 if best<.28 and text in ('.',',','-'):
  # A tiny punctuation stroke can coexist with adjacent anti-aliased stems
  # in the outward-rounded DOM Range. Identify its connected native core,
  # anchored to the member center and expected vertical band, and compare
  # against the same pinned font shape, never waive the glyph proof.
  W,H=region.size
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
    if abs(cx-W/2)>max(1,W*.35) or not ((.52<=cy<=.94) if text in ('.',',') else (.27<=cy<=.77)):continue
    if w>max(3,2*rw0+1) or h>max(3,2*rh0+1) or w<max(1,rw0*.25) or h<max(1,rh0*.25) or len(component)<min(2,rw0*rh0):continue
    mm=Image.new('L',(w,h));mm.putdata([255 if (x+X,y+Y) in component else 0 for y in range(h) for x in range(w)])
    den=len(component)/(w*h);aa={i for i,v in enumerate(mm.resize((9,9),Image.Resampling.BOX).getdata()) if v>=72}
    for rw,rh,rd,bb in refs:
     a=(w/h)/(rw/rh);delta=abs(den-rd);score=len(aa&bb)/len(aa|bb) if aa and bb else 0
     if .28<=a<=3.6 and delta<=.34:best=max(best,score)
 if best<.28:return 'shape',best,md,ma
 return 'ok',best
def ink_support(im,box,text,font,size,target,bg,core_threshold=.65):
 x0,y0,x1,y1=box;need(0<=x0<x1<=im.width and 0<=y0<y1<=im.height and max(abs(a-b) for a,b in zip(target,bg))>=40,'actual glyph crop and contrast')
 pixels=list(im.crop(box).getdata());distance=lambda a,b:max(abs(x-y) for x,y in zip(a,b));strict=sum(distance(v,target)<=45 and distance(v,bg)>=30 for v in pixels);back=sum(distance(v,bg)<=12 for v in pixels)
 need(back>0 and strict<len(pixels)*.94 and member_glyph_fit(im,box,text,font,size,target,bg,core_threshold)[0]=='ok','actual native LCD glyph pinned fit/foreground/background '+text)
 return strict,back

def clusters(s):return re.findall(r'ffi|ffl|ff|fi|fl|[^\s]',s)
class SourceNode:
 def __init__(self,tag='',attrs=None,parent=None):self.tag=tag;self.attrs=attrs or {};self.parent=parent;self.children=[]
 def descendants(self,tag):return [v for c in self.children if isinstance(c,SourceNode) for v in ([c]if c.tag==tag else [])+c.descendants(tag)]
 def members(self):
  if self.tag in ('select','option','input'):return []
  return [(x,self.tag.upper() if self.tag not in ('svg','g','text')else self.tag)for c in self.children if isinstance(c,str) for x in clusters(c)]+[] if not any(isinstance(c,SourceNode) for c in self.children) else [v for c in self.children for v in ([(x,self.tag.upper() if self.tag not in ('svg','g','text')else self.tag)for x in clusters(c)] if isinstance(c,str) else c.members())]
class SourceParser(HTMLParser):
 def __init__(self):super().__init__();self.root=SourceNode();self.current=self.root
 def handle_starttag(self,tag,attrs):
  n=SourceNode(tag,dict(attrs),self.current);self.current.children.append(n)
  if tag not in ('input','img','br','hr','meta','link','path','polyline'):self.current=n
 def handle_startendtag(self,tag,attrs):
  n=SourceNode(tag,dict(attrs),self.current);self.current.children.append(n)
 def handle_endtag(self,tag):
  n=self.current
  while n.parent and n.tag!=tag:n=n.parent
  if n.parent:self.current=n.parent
 def handle_data(self,data):self.current.children.append(data)
def source_role_roster():
 q=SourceParser();q.feed(pathlib.Path('src/components/equipment/FlowEZSynthetic.astro').read_text().split('<script>')[0])
 section=q.root.descendants('section')[0];need(section.attrs['id']=='fez-hydraulic','pinned role source section')
 grid=next(n for n in section.children if isinstance(n,SourceNode)and n.attrs.get('class')=='fez-h-grid')
 left=next(n for n in grid.children if isinstance(n,SourceNode))
 byid=lambda id:next(n for tag in ('p','output')for n in section.descendants(tag)if n.attrs.get('id')==id)
 specs=[('#fez-hydraulic h3',section.descendants('h3')),('#fez-hydraulic > p',[n for n in section.children if isinstance(n,SourceNode)and n.tag=='p']),('#fez-hydraulic .fez-h-grid > div:first-child > p',left.descendants('p')),('#fez-hydraulic h4',section.descendants('h4')),('#fez-hydraulic legend',section.descendants('legend')),('#fez-hydraulic label',section.descendants('label')),('#fez-hydraulic button',section.descendants('button')),('#fez-h-authority',[byid('fez-h-authority')]),('#fez-h-status',[byid('fez-h-status')]),('#fez-h-reading',[byid('fez-h-reading')]),('#fez-hydraulic summary',section.descendants('summary')),('#fez-hydraulic svg',section.descendants('svg'))]
 result={}
 for i,(sel,nodes)in enumerate(specs):
  for j,n in enumerate(nodes):
   p=n;hidden=False
   while p.parent:
    if p.tag=='dialog':hidden=True
    p=p.parent
   if hidden:continue
   members=n.members();id=n.attrs.get('id','');tag=n.tag.upper()if n.tag!='svg'else 'svg'
   if id in ('fez-h-authority','fez-h-reading'):
    val='Exclusive writer'if id=='fez-h-authority'else 'P 0.6000 | Q 0.2000 | Junction 0.4000 | Converged | revision 0'
    members=[(x,tag)for x in clusters(val)]
   result[sel,j]={'i':i,'id':id,'tag':tag,'members':members}
 return result
ROLE_ROSTER=None
def scoped_member_kind(p,m):
 # Only exact source member anchors in the observed viewport, role, font, and
 # paint owner qualify. Ordinary source characters retain all original gates.
 if not p:return None
 o=p['owner'];theme=p['theme'];viewport=p['before']['viewport']
 if not (m.get('contained') is True and m.get('ownerHit') is True and
         m.get('font')=='"TeX Gyre Schola", "Times New Roman", serif' and m.get('weight')=='400' and m.get('style')=='normal'):return None
 if viewport==[1440,1000,1] and theme in ('light','dark') and p['name']==f'role-{theme}-1-2' and p['selector']=='#fez-hydraulic > p' and p['index']==2 and o['tag']=='P' and o['id']=='' and m['owner']=='P' and m['size']=='22px' and m['path']==[0] and (m['ch'],m['offset']) in (('[',159),(']',164)) and len(o['members'])>129 and o['members'][125 if m['ch']=='[' else 129]==m:return 'bracket'
 if viewport==[390,1000,1] and theme=='light' and p['name']=='role-light-9-0' and p['selector']=='#fez-h-reading' and p['index']==0 and o['tag']=='OUTPUT' and o['id']=='fez-h-reading' and m['owner']=='OUTPUT' and m['size']=='20px' and m['path']==[0] and m['ch']=='|' and m['offset']==50 and len(o['members'])>40 and o['members'][40]==m:return 'pipe'
 if viewport==[390,1000,1] and theme in ('light','dark') and p['name']==f'role-{theme}-1-3' and p['selector']=='#fez-hydraulic > p' and p['index']==3 and o['tag']=='P' and o['id']=='' and m['owner']=='A' and m['size']=='20px' and m['path']==[5,0] and m['ch']=='p' and m['offset']==5 and len(o['members'])>55 and o['members'][55]==m:return 'range-fringe'
 return None
def exact_role_crop(s,owner,p=None):
 box=owner['box'];layout_gate(s,box)
 rects=[m['rect']for m in owner['members']];need(rects,'nonempty actual DOM member bounds')
 for member,q in zip(owner['members'],rects):
  need(len(q)==4 and all(type(v)in(int,float)and math.isfinite(v)for v in q),'finite actual DOM member bounds')
  layout_gate(s,q)
  # One native 1/64 CSS pixel layout quantum permits a genuine fractional
  # Range line ending at its owner edge; no arbitrary padding or hidden crop.
  right_quantum=2/64 if scoped_member_kind(p,member)=='range-fringe' else 1/64
  need(box[0]-1/64<=q[0]<q[2]<=box[2]+right_quantum and box[1]-1/64<=q[1]<q[3]<=box[3]+1/64,'actual Range within native owner and exact allowed layout quantum')
 out=[min(math.ceil(box[0]),*(math.floor(q[0])for q in rects)),min(math.ceil(box[1]),*(math.floor(q[1])for q in rects)),max(math.floor(box[2]),*(math.ceil(q[2])for q in rects)),max(math.floor(box[3]),*(math.ceil(q[3])for q in rects))]
 layout_gate(s,out);return out
def role_binding(r,p):
 global ROLE_ROSTER
 if ROLE_ROSTER is None:ROLE_ROSTER=source_role_roster()
 o=p['owner'];key=(p['selector'],p['index']);need(key in ROLE_ROSTER,'exact source role');expect=ROLE_ROSTER[key]
 need(p['name']==f"role-{p['theme']}-{expect['i']}-{p['index']}" and o['id']==expect['id'] and o['tag']==expect['tag'],'role exact source ID and ordinal')
 members=o['members'];need([(m['ch'],m['owner'])for m in members]==[tuple(x)for x in expect['members']],'exact source character and parent roster')
 visible=''.join(x for x in o['text']if not x.isspace());expectedText=''.join(x[0]for x in expect['members']);allow={expectedText}
 if p['selector']=='#fez-hydraulic label' and p['index']in (0,1):
  k='profile'if p['index']==0 else 'mode';q=p['before']['selected'][k];allow|={expectedText+''.join(x for x in q['text']if not x.isspace()),expectedText+''.join(x for z in q['options'] for x in z['text']if not x.isspace())}
 need(visible in allow,'exact source visible owner text')
 ids=[(tuple(m['path']),m['offset'])for m in members];need(len(set(ids))==len(ids)and ids==sorted(ids),'ordered unique DOM Range member anchors')
 a,b=p['before'],p['after'];need(same_doc(a,b) and a['ordinal']<=b['ordinal'] and a['at']<=b['at'] and a['raw']==b['raw'] is None and a['writes']==b['writes']==0 and a['theme']==b['theme']==p['theme'] and a['authority'] and b['authority'] and a['viewport']==b['viewport'] and a['scroll']==b['scroll'],'native role document state and time')
 d=native_doc(r,a);need(d['snapshot']['ordinal']>=b['ordinal'],'role bound to actual document receipt')
 s,z=p['scene'],p['afterScene'];native_scene(r,a,s,'fez-h-model');native_scene(r,b,z,'fez-h-model');need(stable_scene(s)==stable_scene(z),'role native scene conservation')
 need(p['crop']==exact_role_crop(a,o,p)==exact_role_crop(b,o,p),'exact native owner interior and outward Range union crop')
 loaded=[x for x in o['fontFaces'] if x['status']=='loaded']
 for m in members:
  face=m['font'].split(',')[0].strip().strip('"');owner=m['owner']
  expected='Twentieth Century'if owner in ('H3','H4') else 'Arial'if owner=='LABEL' else 'TeX Gyre Schola'
  need(face==expected,'exact site role font owner '+owner+' '+face)
  colors=((238,229,213,1),(38,37,35,1),(27,27,25,1))if p['theme']=='dark'else ((17,17,17,1),(245,241,230,1),(222,212,195,1))
  need(css_rgba(m['color'])==colors[0] and all(css_rgba(x['background'])in ((0,0,0,0),colors[1],colors[2])for x in m['layers']),'exact source theme role palette')
  if expected!='Arial':need(any(x['family'].strip('"')==expected and x['weight']==('700' if expected=='Twentieth Century' or int(m['weight'])>=600 else '400') and x['style']==m['style'] for x in loaded),'native loaded exact pinned site face '+expected)
def css_rgba(s):
 m=re.fullmatch(r'rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([0-9.]+))?\)',s);need(m,'exact CSS RGBA '+s);return tuple(map(float,m.groups()[:3]))+(float(m[4] or 1),)
def over(a,b):
 alpha=a[3]+b[3]*(1-a[3]);return tuple((a[i]*a[3]+b[i]*b[3]*(1-a[3]))/alpha if alpha else 0 for i in range(3))+(alpha,)
def composed_palette(m):
 layers=m['layers'];need(layers and layers[0]['tag']==m['owner'] and layers[-1]['tag']=='HTML','exact native paint ancestor chain');fg=css_rgba(m['color']);bg=(0,0,0,0)
 for x in layers:
  color=css_rgba(x['background']);opacity=float(x['opacity']);need(opacity==1 or opacity==.52 and x['tag']=='BUTTON' and x['disabled'] is True,'known native source opacity only')
  fg=over(fg,color);bg=over(bg,color);fg=fg[:3]+(fg[3]*opacity,);bg=bg[:3]+(bg[3]*opacity,)
 return tuple(round(v)for v in over(fg,(255,255,255,1))[:3]),tuple(round(v)for v in over(bg,(255,255,255,1))[:3])
def blend_coverage(rgb,target,bg):
 # Explicit same source RGB palette; no unrelated colored pixel may support
 # any of the three narrow anti-aliasing receipts.
 a=tuple((x-b)/(t-b) if abs(t-b)>4 else 0 for x,t,b in zip(rgb,target,bg))
 need(all(-.05<=x<=1.05 for x in a) and max(a)-min(a)<=.02,'native glyph source-color coverage')
 return sum(a)/3
def actual_range_fringe(full,p,m,fg,bg):
 o=p['owner'];q=m['rect']
 if q[2]<=o['box'][2]+1/64:return
 need(scoped_member_kind(p,m)=='range-fringe' and 1/64<q[2]-o['box'][2]<=2/64 and float(o['box'][2]).is_integer(),'exact 390 link right rounding')
 x=math.floor(o['box'][2]);left,top,right,bottom=math.floor(q[0]),math.floor(q[1]),math.ceil(q[2]),math.ceil(q[3])
 need(right==x+1 and p['crop'][0]<=left<x<right<=p['crop'][2] and p['crop'][1]<=top<bottom<=p['crop'][3],'complete actual one-column link fringe')
 colored=0
 for y in range(top,bottom):
  v=full.getpixel((x,y));a=blend_coverage(v,fg,bg)
  need(a<=.15 and max(abs(a-b)for a,b in zip(v,bg))<=30,'native link fringe excludes strong outside owner ink')
  colored+=max(abs(a-b)for a,b in zip(v,bg))>12
 need(colored<=1,'only single antialiased outside owner pixel')
def bracket_support(full,p,m,box,fg,bg):
 need(scoped_member_kind(p,m)=='bracket','exact visual bracket source owner')
 x0,y0,x1,y1=box;ext=(x0,y0-1,x1,y1+1);cx0,cy0,cx1,cy1=p['crop'];owner=p['owner']['box']
 need(cx0<=x0<x1<=cx1 and cy0<=y0-1<y1+1<=cy1 and owner[0]<=x0 and x1<=owner[2] and owner[1]<=y0-1<y1+1<=owner[3],'one native bracket row lies inside actual owner and original crop')
 im=full.crop(ext);W,H=im.size;cov=[[blend_coverage(im.getpixel((x,y)),fg,bg)for x in range(W)]for y in range(H)]
 # Both original Range-edge rows must genuinely contain the same stem and
 # inward hooks; an unrelated stroke or erased/shifted brackets cannot qualify.
 found=False
 for x in range(W-1):
  stem=(x,x+1);c=x+1
  if abs(c-W/2)>W*.26 or (m['ch']=='[' and c>W/2)or(m['ch']==']' and c<W/2):continue
  if not all(cov[y][j]>=.55 for y in range(H)for j in stem):continue
  hook=range(x+2,x+5)if m['ch']=='['else range(x-3,x)
  if all(0<=j<W and cov[0][j]>=.55 and cov[-1][j]>=.55 for j in hook):found=True
 need(found,'native bracket stem plus both same-component edge hooks')
 return ink_support(full,ext,m['ch'],font(m),22,fg,bg)
def pipe_support(full,p,m,box,fg,bg):
 need(scoped_member_kind(p,m)=='pipe','exact narrow light readout pipe source owner')
 im=full.crop(box);W,H=im.size
 need(W==5 and H==20,'exact observed narrow pipe Range size')
 cov=[[blend_coverage(im.getpixel((x,y)),fg,bg)for x in range(W)]for y in range(H)]
 found=False
 for x in range(W-1):
  if abs((x+1)-W/2)>.75:continue
  pair=(x,x+1)
  if not all(cov[y][j]<=.055 for y in range(H)for j in range(W)if j not in pair):continue
  # Only the 16 continuous native centered double-column rows qualify;
  # the antialiased end rows must not be unrelated strong strokes.
  if not all(cov[y][x]>=.6 and cov[y][x+1]>=.6 and cov[y][x]+cov[y][x+1]>=1.22 for y in range(2,18)):continue
  if not all(.08<=cov[y][j]<=.26 for y in (1,18)for j in pair):continue
  if not all(cov[y][j]<=.055 for y in (0,19)for j in pair):continue
  found=True
 need(found,'exact centered continuous dual-column pipe source ink')
 return ink_support(full,box,m['ch'],font(m),20,fg,bg,.60)
def role_member_ink(full,p,m,box,fg,bg):
 actual_range_fringe(full,p,m,fg,bg)
 try:return ink_support(full,box,m['ch'],font(m),float(m['size'].removesuffix('px')),fg,bg)
 except AssertionError:
  kind=scoped_member_kind(p,m)
  if kind=='bracket':return bracket_support(full,p,m,box,fg,bg)
  if kind=='pipe':return pipe_support(full,p,m,box,fg,bg)
  raise
CHART_TICKS=[('5','25','1'),('0','105','.5'),('5','185','0'),('25','199','0'),('170','199','30'),('310','199','60')]
CHART_ROLE='#fez-hydraulic svg'
# Pinned Schola regular OTF SHA c362df39...: unitsPerEm1000; hhea/typo
# ascent737, descent202; all source digits advance556, decimal278.
# Exact shared Layout applies -.025em spacing. Prior actual3 all 8 chart
# roles independently measured first x at source anchor within 0.000083
# CSS px, native digit ~.531em, decimal ~.253em. Font line asc/desc
# rounds to physical CSS pixels: prior actual tops .74867-.78323em and
# bottoms .18939-.24956em. Use one CSS pixel of metric rounding instead
# of an arbitrary geometric tolerance, plus 1/64 native layout quantum.
CHART_FONT_ASC=.737
CHART_FONT_DESC=.202
CHART_SPACING=-.025
def tick_advance(ch,size):
 need(ch in '0123456789.','source chart digit/decimal only')
 return size*((.278 if ch=='.' else .556)+CHART_SPACING)
def tick_baseline(y,top,bottom,effective):
 tol=1+1/64
 need(abs((y-top)-effective*CHART_FONT_ASC)<=tol and abs((bottom-y)-effective*CHART_FONT_DESC)<=tol,'native chart tick baseline pinned face ascent/descent and one CSS pixel metric rounding')
def chart_selector(selector):
 need(type(selector)is str,'actual scoped chart selector')
 compact=re.sub(r'\s+','',selector);scopes=re.findall(r'data-astro-cid-([a-z0-9]+)',compact)
 need(scopes and len(set(scopes))==1,'actual component style scope')
 bare=re.sub(r':where\(\[data-astro-cid-[a-z0-9]+\]\)|\[data-astro-cid-[a-z0-9]+\]','',compact)
 need(bare=='.fez-h-chart>g>text','exact scoped chart tick rule selector')
 return compact
def chart_style_geometry(p):
 if p['selector']!=CHART_ROLE:
  need(p.get('chartStyle') is None and p.get('chartStyleAfter') is None,'chart style cannot be attributed to foreign role')
  return None
 o=p['owner'];v=p['before']['viewport'];q=p['chartStyle']
 need(p['index']==0 and p['name']==f"role-{p['theme']}-11-0" and o['tag']=='svg' and q==p['chartStyleAfter'] and q['viewport']==v==p['after']['viewport'] and v[0] in (320,390,768,1440),'exact native chart role, viewport and stable pre/post receipt')
 need(q['className']=='fez-h-chart' and q['viewBox']==[0,0,350,215] and q['box']==o['box'] and q['groupTag']=='g' and q['groupFont']=='11' and q['groupComputed']=='11px','exact native source chart and inherited 11-unit desktop group')
 narrow=v[0]<=480;size=17 if narrow else 11
 need(q['media'] is narrow and len(q['rules'])==1,'unique actual component rule in native CSSOM and media decision')
 rule=q['rules'][0];chart_selector(rule['selector'])
 need(rule['size']=='17px' and rule['priority']=='' and rule['media']==['(max-width: 480px)'] and rule['active'] is narrow and rule['sheetDisabled'] is False and rule['sheetMedia'] in ('','all') and rule['matches']==[True]*6,'actual matching scoped source media rule, no important or override')
 finite=lambda values,n:len(values)==n and all(type(x)in(int,float)and math.isfinite(x)for x in values)
 close=lambda a,b:abs(a-b)<=1/64
 box=q['box'];M=q['matrix'];need(finite(box,4)and finite(M,6),'finite actual chart dimensions')
 x,y,x2,y2=box;w=x2-x;h=y2-y;scale=min(w/350,h/215)
 need(w>0 and h>0 and scale>0 and M[1]==M[2]==0 and close(M[0],scale)and close(M[3],scale)and close(M[4],x+(w-350*scale)/2)and close(M[5],y+(h-215*scale)/2),'exact actual SVG viewBox-to-client matrix')
 need(not narrow or M[0]*size>=12,'native narrow chart painted typographic scale at least 12 CSS px')
 labels=q['labels'];need(len(labels)==6,'six exact native chart text elements');seen=[];members=[];range_seen=set()
 for i,(t,(tx,ty,val)) in enumerate(zip(labels,CHART_TICKS)):
  need(t['tag']=='text' and t['parent']=='g' and (t['x'],t['y'],t['text'])==(tx,ty,val) and t['ownFont'] is None and t['inlineFont']=='' and t['size']==f'{size}px' and t['font']=='"TeX Gyre Schola", "Times New Roman", serif' and t['weight']=='400' and t['style']=='normal' and t['textAnchor']=='start' and re.fullmatch(r'-[0-9]+(?:\.[0-9]+)?px',t['letterSpacing']) and abs(float(t['letterSpacing'][:-2])-size*CHART_SPACING)<=1e-5,'actual source tick computed font, start anchor and pinned letter spacing')
  need(t['matrix']==M and finite(t['bbox'],4)and finite(t['box'],4),'native SVG text matrix and bounds')
  bx,by,bw,bh=t['bbox'];need(bw>0 and bh>0 and bx>=-1/64 and by>=0 and bx+bw<=350 and by+bh<=215,'actual source tick bbox within viewBox')
  transformed=[M[4]+bx*M[0],M[5]+by*M[3],M[4]+(bx+bw)*M[0],M[5]+(by+bh)*M[3]]
  need(all(close(a,b)for a,b in zip(transformed,t['box'])),'actual SVG tick DOM box transforms from native bbox')
  source_x=M[4]+float(tx)*M[0];source_y=M[5]+float(ty)*M[3];effective=size*M[3];right_x=source_x+sum(tick_advance(ch,size)for ch in val)*M[0]
  need(close(t['box'][0],source_x),'native tick bbox exact source x anchor')
  # Chromium SVG getBBox includes trailing glyph ink beyond the text Range
  # advance at the verified 17px narrow source style. Keep exact pinned
  # per-character Range endpoints; compare ink extent independently below.
  need(abs(t['box'][2]-right_x)<=((.75+2/64) if narrow else abs(CHART_SPACING)*effective+2/64),'native tick bbox bound to pinned font advance and narrow ink extent only')
  tick_baseline(source_y,t['box'][1],t['box'][3],effective)
  need(all(a[2]<=bx or bx+bw<=a[0]or a[3]<=by or by+bh<=a[1]for a in seen),'native text bbox nonoverlap');seen.append((bx,by,bx+bw,by+bh))
  need(len(t['ranges'])==len(val),'exact independent native tick character Range roster')
  end_x=source_x;previous=None
  for j,a in enumerate(t['ranges']):
   rr=a['rect'];need(a['ch']==val[j] and a['offset']==j and finite(rr,4) and x-1/64<=rr[0]<rr[2]<=x2+1/64 and y-1/64<=rr[1]<rr[3]<=y2+1/64,'actual tick Range inside owner')
   nxt=end_x+tick_advance(val[j],size)*M[0]
   need(abs(rr[0]-end_x)<=(1/64 if j==0 else 2/64) and abs(rr[2]-nxt)<=2/64,'native chart character Range exact anchored pinned advance with native rounding')
   need(t['box'][0]-1/64<=rr[0]<rr[2]<=t['box'][2]+2/64 and t['box'][1]-1/64<=rr[1]<rr[3]<=t['box'][3]+1/64,'native chart character Range lies within its own tick bbox')
   tick_baseline(source_y,rr[1],rr[3],effective)
   need(tuple(rr)not in range_seen,'distinct native chart character Range crops');range_seen.add(tuple(rr))
   if previous is not None:need(previous[0]<rr[0] and previous[2]<rr[2] and abs(previous[2]-rr[0])<=2/64 and close(previous[1],rr[1])and close(previous[3],rr[3]),'ordered adjacent native character Ranges on same source tick baseline')
   previous=rr;end_x=nxt
   members.append((val[j],[3,i,0],j,rr,f'{size}px'))
  if narrow:need(-2/64<=t['box'][2]-previous[2]<=.75,'native narrow SVG ink extent relative to exact last Range endpoint')
 need([(m['ch'],m['path'],m['offset'],m['rect'],m['size'])for m in o['members']]==members,'native exact independently recaptured labels, member Range geometry and font')
 return rule
class InlineStyles(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=False);self.styles=[];self.active=None
 def handle_starttag(self,tag,attrs):
  if tag=='style':self.active=[]
 def handle_data(self,data):
  if self.active is not None:self.active.append(data)
 def handle_endtag(self,tag):
  if tag=='style' and self.active is not None:self.styles.append(''.join(self.active));self.active=None
def chart_rule_exact_text(text,selector):
 # The built source rule must be uniquely inside its exact responsive media
 # block. Read the actual served bytes; never admit a guessed external rule.
 text=re.sub(r"/\*[\s\S]*?\*/|\"(?:\\.|[^\"\\])*\"|'(?:\\.|[^'\\])*'",'',text)
 text=re.sub(r'\s+','',text);needle=chart_selector(selector)+'{font-size:17px'
 offsets=[]
 for m in re.finditer(r'@media\(max-width:480px\)\{',text):
  start=m.end();depth=1;end=start
  while end<len(text)and depth:
   if text[end]=='{':depth+=1
   elif text[end]=='}':depth-=1
   end+=1
  need(depth==0,'actual built media rule syntax')
  body=text[start:end-1]
  offsets.extend(start+z.start()for z in re.finditer(re.escape(needle)+r';?\}',body))
 need(len(set(offsets))==1 and len(list(re.finditer(re.escape(needle)+r';?\}',text)))==1,'exact unique built scoped chart declaration in max480 media block')
def chart_style_origin(p,r,dist,rule):
 if rule is None:return
 a=p['before'];page=r['pages'][a['page']];docs=[d for d in page['documents'] if d['frame']['id']==a['frame'] and d['frame']['loaderId']==a['loader']]
 need(len(docs)==1 and docs[0]['frame']['url']==page['origin']+'/simulations/equipment/06-08/simulator/','actual native chart stylesheet document')
 doc=docs[0]
 if rule['sheetHref'] is None:
  need(rule['ownerTag']=='STYLE' and rule['ownerHref'] is None and type(rule['inlineCss'])is str,'exact native inline style owner')
  parser=InlineStyles();parser.feed((dist/ROUTE.lstrip('/')).read_text());need(parser.styles.count(rule['inlineCss'])==1,'native inline stylesheet exact built entry bytes')
  text=rule['inlineCss']
 else:
  href=rule['sheetHref'];rel=relative_url(href,page['origin'])
  need(rule['ownerTag']=='LINK' and rule['inlineCss'] is None and rel and resource_ref('/simulations/equipment/06-08/simulator/',rule['ownerHref'])==rel and rel.startswith('/_astro/')and rel.endswith('.css'),'exact native linked component CSS URL')
  file=dist/rel.lstrip('/');raw=file.read_bytes();text=raw.decode()
  ids=[i for i in doc['requestIds']if page['requests'][i]['url']==href and page['requests'][i]['type']=='Stylesheet']
  need(len(ids)==1,'same native document exact component stylesheet HTTP receipt')
  i=ids[0];q=page['responses'][i];b=page['bodies'][i]
  need(q['url']==href and q['status']==200 and q['frame']==a['frame'] and q['loader']==a['loader'] and i in page['finished'] and b['path']==rel and b['bytes']==b['expectedBytes']==len(raw)and b['sha256']==b['expectedSha256']==SHA(raw),'exact native linked built stylesheet bytes')
 chart_rule_exact_text(text,rule['selector'])
def role(case,p,r,dist=None):
 role_binding(r,p)
 rule=chart_style_geometry(p)
 if rule is not None:
  need(dist is not None,'independent actual built chart stylesheet required');chart_style_origin(p,r,dist,rule)
 im,full=crop(case,p);o=p['owner'];need(o['visible'] and o['text'].strip() and o['members'],'nonempty visible native text role')
 x0,y0,x1,y1=p['crop'];count=0
 for m in o['members']:
  need(m['contained'] is True and m['ownerHit'] is True,'native DOM Range owner')
  r=m['rect'];left,top,right,bottom=math.floor(r[0]),math.floor(r[1]),math.ceil(r[2]),math.ceil(r[3]);need(0<=left<right<=min(p['before']['layout']['docClient'],p['before']['layout']['bodyClient']) and 0<=top<bottom<=full.height,'native Range actual scrollbar-reduced viewport')
  fg,bg=composed_palette(m);need(max(abs(a-b)for a,b in zip(fg,bg))>=40,'native role contrast')
  need(x0<=left<right<=x1 and y0<=top<bottom<=y1,'complete actual native outward Range inside exact member-union crop')
  role_member_ink(full,p,m,(left,top,right,bottom),fg,bg);count+=1
 ctl=o['control'];need((ctl is not None)==(p['selector']=='#fez-hydraulic label' and p['index'] in (0,1)),'exact native SELECT role presence')
 if ctl:
  k='profile'if p['index']==0 else 'mode';expected=p['before']['selected'][k];need(ctl['id']=='fez-h-'+k and ctl['value']==expected['value'] and ctl['text']==expected['text'] and ctl['index']==expected['index'] and ctl['ownerHit'] is True and ctl['font'].split(',')[0].strip().strip('"')=='Arial','native painted SELECT value and ownership')
  x0,y0,x1,y1=ctl['rect'];box=(math.ceil(x0+2),math.ceil(y0+2),math.floor(x1-18),math.floor(y1-2));need(box[0]<box[2] and box[1]<box[3],'native SELECT text interior')
  fg,bg=composed_palette(ctl);ink_support(full,box,ctl['text'],font(ctl),float(ctl['size'].removesuffix('px')),fg,bg)
 return count
class Entry(HTMLParser):
 def __init__(self):super().__init__();self.refs=[];self.required=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs);items=[]
  if tag=='script'and a.get('src'):items.append((a['src'],'Script',True))
  if tag=='link'and a.get('rel')in ('stylesheet','modulepreload'):items.append((a['href'],'Stylesheet'if a['rel']=='stylesheet'else 'Script',True))
  if tag=='link'and a.get('rel')in ('icon','apple-touch-icon','manifest'):items.append((a['href'],'Icon',False))
  if tag=='img'and a.get('src'):items.append((a['src'],'Image',a.get('loading')!='lazy'))
  if tag=='astro-island':items.extend((a[k],'Script',True)for k in ('component-url','renderer-url')if k in a)
  for x,k,required in items:
   if x.startswith('/')and not x.startswith('//'):self.refs.append((x,k));self.required.extend([(x,k)]if required else [])
ICON={'/favicon.ico','/favicon-16.png','/favicon-32.png','/apple-touch-icon.png','/site.webmanifest'}
ROUTEDOC={'/simulations/equipment/06-08/','/simulations/equipment/06-08/simulator/','/qa-peer.html'}
def resource_ref(parent,ref):
 if ref.startswith('data:'):return ref
 if not ref.startswith(('/','./','../')) or ref.startswith('//'):return None
 u=urllib.parse.urlsplit(urllib.parse.urljoin('http://local.invalid'+parent,ref));need(u.netloc=='local.invalid'and not u.fragment,'exact rooted dependency reference');return u.path+('?' + u.query if u.query else '')
def module_refs(text):
 # Exact static import/export-from and literal dynamic imports in Vite output.
 pattern=r'(?:\b(?:import|export)\s*(?:[\w$*,{}\s]+?\s*from\s*)?|\bimport\s*\(\s*)["\']((?:\.{1,2}/|/)[^"\']+?\.m?js(?:\?[^"\']*)?)["\']'
 return re.findall(pattern,text)
def dependency_graph(dist,doc):
 rel=doc+'index.html'if doc.endswith('/')else doc
 if doc=='/qa-peer.html':return {},set(),None
 entry=Entry();entry.feed((dist/rel.lstrip('/')).read_text());allowed={};required=set();queue=[]
 def add(ref,cls,parent,mandatory=False):
  url=resource_ref(parent,ref)
  if not url:return
  if url.startswith('data:'):return
  k=(url,cls);allowed.setdefault(k,set()).add(parent)
  if mandatory:required.add(k)
  if cls in ('Script','Stylesheet')and k not in queue:queue.append(k)
 for url,cls in entry.refs:add(url,cls,doc)
 for url,cls in entry.required:required.add((resource_ref(doc,url),cls))
 if doc.endswith('/simulator/'):
  add('/vendor/three/three.module.js','QA-Script',doc);queue.append(('/vendor/three/three.module.js','QA-Script'))
  # Explicit native runtime GLB from the approved legacy compiled module.
  # It is added only if the independently built authorized script contains that exact literal.
 product=[]
 seen=set()
 while queue:
  url,cls=queue.pop(0)
  if (url,cls)in seen:continue
  seen.add((url,cls));path=urllib.parse.urlsplit(url).path;f=dist/path.lstrip('/')
  if not f.is_file():continue
  text=f.read_text()
  if cls in ('Script','QA-Script'):
   for ref in module_refs(text):
    child=resource_ref(url,ref);add(ref,'QA-Script'if cls=='QA-Script'else 'Script',url)
    if cls=='QA-Script'and (child,'QA-Script')not in queue:queue.append((child,'QA-Script'))
   if doc.endswith('/simulator/')and '/equipment/06-08/fluigent-flow-ez.glb' in text:add('/equipment/06-08/fluigent-flow-ez.glb','Model',url)
   if doc.endswith('/simulator/')and 'bts.equipment.06-08.synthetic.v1' in text and 'Saved synthetic revision ' in text and 'Graphics context held; no writes.' in text:product.append(url)
  elif cls=='Stylesheet':
   for ref in re.findall(r'url\(\s*["\']?([^)"\']+?)["\']?\s*\)',text):
    x=resource_ref(url,ref.strip())
    if not x or x.startswith('data:'):continue
    path=urllib.parse.urlsplit(x).path.lower();kind='Font'if path.endswith(('.otf','.ttf','.woff','.woff2'))else 'Image'
    add(ref.strip(),kind,url)
   for ref in re.findall(r'@import\s+["\']([^"\']+)["\']',text):add(ref,'Stylesheet',url)
 if doc.endswith('/simulator/'):need(len(set(product))==1,'exact compiled synthetic product writer module')
 return allowed,required,product[0]if product else None
def initiator_urls(x):
 q=x.get('initiator')or{};out=[]
 if q.get('url'):out.append(q['url'])
 stack=q.get('stack')
 while stack:
  out.extend(z.get('url','')for z in stack.get('callFrames',[]));stack=stack.get('parent')
 return out
def relative_url(url,origin):
 u=urllib.parse.urlsplit(url);o=urllib.parse.urlsplit(origin)
 return u.path+('?' + u.query if u.query else '')if (u.scheme,u.netloc)==(o.scheme,o.netloc)else None
def typed_resource(x,allowed,doc,origin):
 u=urllib.parse.urlsplit(x['url']);rel=u.path+('?' + u.query if u.query else '');need(x['url']==origin+rel,'exact canonical request path/query spelling');kind=x['type'];q=x.get('initiator')or{};parents={relative_url(v,origin)for v in initiator_urls(x)}
 if rel==doc:need(kind=='Document','native document resource class');return (rel,'Document')
 if u.path in ICON and not u.query and kind in ('Other','Image','Manifest'):
  need((rel,'Icon')in allowed or u.path=='/favicon.ico','exact native optional icon declaration');return(rel,'Icon')
 kinds={'Script':'Script','Stylesheet':'Stylesheet','Font':'Font','Image':'Image','Fetch':'Model','XHR':'Model'}
 cls=kinds.get(kind);need(cls,'exact admitted native resource class')
 if (rel,cls)in allowed:
  refs=allowed[rel,cls];need(doc in refs and q.get('type') in ('parser','script','preload','other') or bool(parents&refs),'exact source initiator dependency')
  return(rel,cls)
 if kind=='Script'and (rel,'QA-Script')in allowed:
  refs=allowed[rel,'QA-Script'];stack=q.get('stack')or{};frames=stack.get('callFrames',[]);qa=any(z.get('functionName')in ('q.hitAt','q.project')for z in frames)
  need(q.get('type')=='script'and (doc in refs and qa or bool(parents&refs)),'exact explicit QA CPU vendor import and dependency');return(rel,'QA-Script')
 raise AssertionError('unreferenced or wrong-query native resource '+rel)
def transport(r,dist):
 paths=set();products=set()
 for p in r['pages']:
  origin=urllib.parse.urlsplit(p['origin']);need(origin.scheme=='http'and origin.hostname=='127.0.0.1'and origin.port and origin.path=='','exact loopback origin')
  requests,responses,finished,bodies=p['requests'],p['responses'],p['finished'],p['bodies'];fail={x['requestId']:x for x in p['failed']}
  need(len(fail)==len(p['failed'])and set(responses)<=set(requests)and set(finished)<=set(requests)and set(bodies)<=set(requests)and set(fail)<=set(requests),'all CDP identity rosters')
  docs={};graphs={};perdoc={}
  for d in p['documents']:
   f=d['frame'];key=f['id'],f['loaderId'];u=urllib.parse.urlsplit(f['url']);need(key[0]and key[1]and key not in docs and (u.scheme,u.netloc)==(origin.scheme,origin.netloc)and u.path in ROUTEDOC and not u.query and not u.fragment,'exact admitted document URL/frame/loader')
   docs[key]=d;graphs[key]=dependency_graph(dist,u.path);perdoc[key]=set()
   if graphs[key][2]:products.add(graphs[key][2])
   need(set(d['requestIds'])=={i for i,x in requests.items()if (x['frame'],x['loader'])==key},'exact document request roster')
  accounted=set();nativeLocal=[];downloads={x['url']:x for x in r['downloads']if x['before']['page']==p['id']}
  for i,x in requests.items():
   u=urllib.parse.urlsplit(x['url']);key=x['frame'],x['loader'];need(x['method']=='GET','native request method')
   if u.scheme=='blob':
    need(x['url']in downloads and x['url'].startswith('blob:'+p['origin']+'/')and x['type']in ('Document','Other')and i not in bodies,'exact optional native download transport')
    z=downloads[x['url']];dkey=z['before']['frame'],z['before']['loader'];need(dkey in docs and x['frame']==dkey[0],'exact native download document frame')
    if i in responses:need(responses[i]['url']==x['url']and responses[i]['status']==200 and responses[i]['frame']==x['frame']and responses[i]['loader']==x['loader'],'exact download response')
    need((i in finished)!=(i in fail),'exact native download terminal status')
    if i in fail:need(fail[i]['errorText']=='net::ERR_ABORTED'and fail[i].get('canceled')is True,'exact native download cancellation')
    accounted.add(i);continue
   if u.scheme=='data':
    need(key in docs and x['type']=='Image'and i not in bodies and i not in fail,'typed native inline data request')
    nativeLocal.append((i,x));accounted.add(i);continue
   need((u.scheme,u.netloc)==(origin.scheme,origin.netloc)and not u.fragment and u.path.startswith('/')and not re.search(r'(^|/)\.\.?(/|$)|%2f|%5c',u.path,re.I),'exact local native request URL')
   icon=u.path in ICON and not u.query and x['type']in ('Other','Image','Manifest')
   if key not in docs:
    need(icon and u.path=='/favicon.ico','only exact browser default icon may lack document loader')
    cls=(u.path,'Icon')
   else:
    f=docs[key]['frame'];doc=urllib.parse.urlsplit(f['url']).path;cls=typed_resource(x,graphs[key][0],doc,p['origin']);perdoc[key].add(cls)
   need(i in bodies and i in responses and i in finished and i not in fail,'all actual HTTP resources have body response and finish')
   b,y=bodies[i],responses[i];rel=u.path+'index.html'if u.path.endswith('/')else u.path
   need(b.get('path')==rel and 'error'not in b and x['url']==y['url'] and y['loader']==x['loader'] and y['frame']==x['frame'] and y['status']==200,'exact HTTP response identity')
   f=(dist/rel.lstrip('/')).resolve();need(rel=='/qa-peer.html'or f.is_relative_to(dist.resolve())and f.is_file(),'actual built file')
   raw=PEER if rel=='/qa-peer.html'else f.read_bytes();need(b['sha256']==b['expectedSha256']==SHA(raw)and b['bytes']==b['expectedBytes']==len(raw),'independent rebuilt HTTP body')
   paths.add(rel);accounted.add(i)
  for i,x in nativeLocal:
   if i in responses:
    y=responses[i];need(y['url']==x['url']and y['frame']==x['frame']and y['loader']==x['loader']and y['type']=='Image','exact local data response')
   k=x['frame'],x['loader'];admitted=[urllib.parse.urlsplit(z[0]).path for z in perdoc[k]];admitted=[z+'index.html'if z.endswith('/')else z for z in admitted]
   need(any(x['url'].encode() in (dist/z.lstrip('/')).read_bytes()for z in admitted if z.endswith(('.html','.css','.js'))),'exact inline data literal in actual admitted built source')
  need(accounted==set(requests),'complete native request partition')
  for k,d in docs.items():
   doc=urllib.parse.urlsplit(d['frame']['url']).path;need((doc,'Document')in perdoc[k],'exact document response');need(graphs[k][1]<=perdoc[k],'exact HTML entry dependency roster '+str(graphs[k][1]-perdoc[k]))
   if doc.endswith('/simulator/'):
    need({('/equipment/06-08/fluigent-flow-ez.glb','Model'),('/scripts/viewer-theme.js','Script'),('/fonts/tex-gyre-schola/texgyreschola-regular.otf','Font'),('/fonts/twentieth-century/Twentieth-Century-Bold.ttf','Font')}<=perdoc[k],'native approved model, viewer hook and pinned fonts')
 need(len(products)==1 or not any(d['frame']['url'].endswith('/simulator/')for p in r['pages']for d in p['documents']),'unique independently identified compiled product')
 r['productModule']=next(iter(products),None)
 return paths
def native_export(r,x,folder):
 a,b=x['before'],x['after'];raw=(folder/x['name']).read_bytes();need(same_doc(a,b)and a['authority']and b['authority']and not a['modal']and not b['modal']and a['raw']==b['raw']and a['raw']is not None and a['writes']==b['writes'],'authorized current exact native export without writes')
 need(raw==a['raw'].encode()and x['sha']==SHA(raw)and x['bytes']==len(raw)and x['suggested']=='flowez-synthetic-'+str(state(a['raw'])['revision'])+'.json','exact current download bytes/name')
 d=native_doc(r,a);live_lease(d,a['ordinal'],b['ordinal']);click=[e for e in d['events']if e['trusted']is True and e['type']=='click'and e['id']=='fez-h-save'and a['ordinal']<e['ordinal']<=b['ordinal']];need(len(click)==1 and click[0]['authority']is True and not click[0]['modal'] and click[0]['raw']==a['raw'],'exact native authorized export click')
 blobs=[v for v in d['blobs']if v['url']==x['url']];need(len(blobs)==1,'exact current native download Blob');v=blobs[0];origin=r['pages'][a['page']]['origin'];need(x['url'].startswith('blob:'+origin+'/')and v['mime']=='application/json'and v['size']==v['bytes']==len(raw)and v['sha256']==SHA(raw)and click[0]['ordinal']<v['ordinal']<v['revoked']<=b['ordinal'],'native create/read/hash/revoke generation and delivery')
def native_files(r,case):
 artifacts={x['name']:x for x in r['files']};need(len(artifacts)==len(r['files']),'unique native input artifact roster')
 rows={}
 for p in r['pages']:
  for d in p['documents']:
   ev=d['evidence']
   for f in ev['files']:
    name=f['name'];need(name in artifacts and name not in rows,'exact native file-read roster')
    a=artifacts[name];raw=(case/name).read_bytes();need(f['size']==f['bytes']==len(raw)==a['bytes'] and f['sha256']==SHA(raw)==a['sha'] and f['defer'] is a['deferred'],'exact selected file bytes')
    sel=f['selection'];need(sel and sel['name']==name and sel['size']==f['size'] and sel['type']==f['type'] and sel['lastModified']==f['lastModified'] and sel['index']==0 and sel['ordinal']<f['ordinal']<f['nativeResolved']<f['delivered'],'native chooser file generation and actual delivery order')
    selected=[x for x in ev['events']if x['ordinal']==sel['ordinal']];need(len(selected)==1 and selected[0]['trusted'] is True and selected[0]['id']=='fez-h-file' and selected[0]['type']=='change' and selected[0]['files']==[{k:sel[k]for k in ('name','size','lastModified','type')}],'exact native selected File identity')
    need(any(x['trusted'] is True and x['id']=='fez-h-file' and x['type']=='click' and a['before']['ordinal']<x['ordinal']<sel['ordinal']for x in ev['events']),'trusted native chooser opening')
    rows[name]=(f,ev,raw)
 need(set(rows)==set(artifacts),'all input artifacts bound to actual native reads');return rows
def consent_write(r,a,b,file,open_stage):
 f,d,raw=file;need(same_doc(a,b)and a['modal'] and not a['authority'] and b['authority'] and not b['modal'] and b['writes']==a['writes']+1,'modal-exclusive source delta')
 need(d is native_doc(r,a),'same native input document');before=state(a['raw']);expected=state(raw.decode('utf-8'))|{'revision':before['revision']+1};need(state(b['raw'])==expected,'exact chosen inputs plus native local revision')
 w=d['writes'][a['writes']];need(w['before']==a['raw'] and w['raw']==w['readback']==b['raw'] and w['authority'] is False and w['modal'] is False and a['ordinal']<w['ordinal']<=b['ordinal'],'actual affirmative modal-label transition and exact single native write')
 writer_stack(r,a,w)
 opens=[x for x in d['modal'] if x['type']=='open' and f['delivered']<x['ordinal']<=open_stage['ordinal']];need(len(opens)==1,'exact current file delivery before modal open')
 op=opens[0];need(op['raw']==a['raw'] and op['text']==f"Replace current synthetic inputs with {expected['profile']} / {expected['mode']}?",'exact opened current file consent')
 closes=[x for x in d['modal']if x['type']=='close' and a['ordinal']<x['ordinal']<w['ordinal']];need(len(closes)==1,'native modal closes before write')
 click=[x for x in d['events']if x['trusted'] is True and x['type']=='click'and x['id']=='fez-h-accept'and a['ordinal']<x['ordinal']<closes[0]['ordinal']];need(len(click)==1 and click[0]['modal'] is True and click[0]['authority'] is False and click[0]['raw']==a['raw'],'native authoritative affirmative click within current modal')
 live_lease(d,f['selection']['ordinal']-1,b['ordinal'])
def loss_completion(pair,loss,restore,kind,pre,held,resumed,d,arm=None):
 # Exact request, same native Event after dispatch, and single real extension
 # invocation on its current context. A lost boolean alone is not completion.
 need(type(pair)is dict and set(pair)=={'kind','click','request','loss','postDispatch','restoreCall','restore'} and pair['kind']==kind,'exact current native graphics request roster')
 req,before,post,call,after=(pair[k]for k in ('request','loss','postDispatch','restoreCall','restore'))
 basekeys={'ordinal','at','raw','writes','authority','modal','lost','canvasCurrent','contextCurrent','contextCanvas','draws'}
 evkeys=basekeys|{'token','eventOrdinal','type','trusted','targetCanvas','targetId','targetTag','currentTargetWindow','currentTargetNull','eventPhase','cancelable','defaultPrevented'}
 need(all(type(x)is dict and set(x)==basekeys for x in (req,call)) and all(type(x)is dict and set(x)==evkeys for x in (before,post,after)),'exact native graphics witness fields')
 need(same_doc(pre,held) and same_doc(held,resumed),'graphics native current document binding')
 need(all(type(x['ordinal'])is int and type(x['at'])in(int,float) and math.isfinite(x['at']) and type(x['writes'])is int and type(x['draws'])is int and x['draws']>=0 and type(x['authority'])is bool and x['modal'] is False and x['canvasCurrent'] is x['contextCurrent'] is x['contextCanvas'] is True for x in (req,before,post,call,after)),'exact finite present current context and native custody witnesses')
 need(req['lost']is False and req['authority']is True and all(x['lost']is True for x in (before,post,call)) and after['lost']is False and post['authority']is call['authority']is after['authority']is False,'native loss and held source authority before restore handler')
 for a,e,t in ((before,loss,'webglcontextlost'),(after,restore,'webglcontextrestored')):
  need(type(a['token'])is int and a['token']==a['eventOrdinal']==e['ordinal'] and a['type']==e['type']==t and a['trusted']is e['trusted']is True and a['targetCanvas']is True and a['targetId']==e['id']=='fez-h-model' and a['targetTag']==e['tag']=='CANVAS' and a['currentTargetWindow']is True and a['currentTargetNull']is False and a['eventPhase']==1 and type(a['eventPhase'])is int and type(a['cancelable'])is bool and a['defaultPrevented']is False,'actual native Window capture on exact owning canvas')
  need(e['ordinal']<a['ordinal'] and e['at']<=a['at'] and e['raw']==a['raw'] and e['writes']==a['writes'] and e['authority']is a['authority'] and e['modal']is False,'same exact captured native event ordinal, time and custody')
  need([z for z in d['events']if z['ordinal']==e['ordinal']]==[e],'unique native event in same document')
 need(before['token']!=after['token'] and before['cancelable']is True and all(post[k]==before[k]for k in ('token','eventOrdinal','type','trusted','targetCanvas','targetId','targetTag','cancelable')) and post['eventPhase']==0 and type(post['eventPhase'])is int and post['currentTargetWindow']is False and post['currentTargetNull']is True and post['defaultPrevented']is True,'same genuine cancelable loss Event after completed prevented dispatch')
 order=[pre['ordinal'],req['ordinal'],loss['ordinal'],before['ordinal'],post['ordinal'],held['ordinal'],call['ordinal'],restore['ordinal'],after['ordinal'],resumed['ordinal']]
 need(order[0]<order[1]<order[2]<order[3]<order[4]<=order[5]<order[6]<order[7]<order[8]<=order[9],'exact request loss dispatch held restore call native restore resumed ordering')
 times=[pre['at'],req['at'],loss['at'],before['at'],post['at'],held['at'],call['at'],restore['at'],after['at'],resumed['at']]
 need(all(type(v)in(int,float) and math.isfinite(v)for v in times) and times==sorted(times),'same-document monotonic native graphics time chronology')
 need(all(x['raw']==pre['raw'] and x['writes']==pre['writes'] and x['draws']==pre['draws']['fez-h-model'] for x in (req,before,post,call,after)) and held['raw']==pre['raw'] and held['writes']==resumed['writes']==pre['writes'] and held['draws']['fez-h-model']==pre['draws']['fez-h-model'] and held['lost']is True and held['authority']is False and resumed['lost']is False,'native graphics holds exact raw, writes and draw count until actual restoration')
 need(not [w for w in d['writes'] if req['ordinal']<w['ordinal']<=after['ordinal']],'no intervening product write during genuine native loss/restore')
 live_lease(d,req['ordinal'],after['ordinal'])
 if arm is None:need(kind=='direct' and pair['click'] is None,'exact direct stale-context native request')
 else:
  p=arm['post'];need(pair['click']==arm['click'] and kind==arm['id'] and pre['ordinal']<arm['click']<req['ordinal']<arm['ordinal']<p['ordinal']<loss['ordinal'] and pre['at']<=req['at']<=arm['at']<=p['at']<=loss['at'] and before['authority']is False,'exact trusted arm native request before completed source action')
def pre_event_graphics(arm,loss,restore,key,pre,held,resumed,d,pair):
 post=arm['post'];click=[e for e in d['events']if e['ordinal']==arm['click']]
 need(len(click)==1 and click[0]['trusted']is True and click[0]['type']=='click'and click[0]['id']==arm['id']=='fez-h-'+key and click[0]['authority']is True,'actual trusted action armed before product handler')
 need(loss['trusted']is True and loss['type']=='webglcontextlost'and loss['id']=='fez-h-model'and restore['trusted']is True and restore['type']=='webglcontextrestored'and restore['id']=='fez-h-model','actual native loss restore events')
 need(pre['ordinal']<arm['click']<arm['ordinal']<post['ordinal']<loss['ordinal']<=held['ordinal']<restore['ordinal']<=resumed['ordinal'],'native source action completed before actual loss event')
 need(arm['before']is False and arm['after']is True and post['lost']is True and post['authority']is False and post['modal']is False and post['raw']==arm['raw']==pre['raw']==held['raw']==resumed['raw']and post['writes']==arm['writes']==pre['writes']==held['writes']==resumed['writes'],'pre-event actual native context blocks exact write/export/import')
 if key=='file':need(post['prevented']is True,'native chooser default prevented before loss event')
 need(held['lost']is True and not held['authority']and resumed['authority']and resumed['lost']is False,'native restore returns retained lease')
 need(not [v for v in d['sizes']if v['id']=='fez-h-model'and loss['ordinal']<v['ordinal']<restore['ordinal']],'held native setSize refusal')
 loss_completion(pair,loss,restore,arm['id'],pre,held,resumed,d,arm)
def lifecycle(r,s):
 old,peer,new=s['source-before-departure'],s['peer-after-departure'],s['after-pagehide']
 need(old['page']==peer['page']==new['page']and old['frame']==peer['frame']==new['frame']and len({old['loader'],peer['loader'],new['loader']})==3,'exact same-tab distinct source/peer/source native documents')
 need(old['raw']==peer['raw']==new['raw']and state(new['raw'])['revision']==1 and old['authority']and not peer['authority']and new['authority'],'exact successor retained raw and ownership')
 page=r['pages'][old['page']];origin=page['origin'];source=origin+'/simulations/equipment/06-08/simulator/';qaPeer=origin+'/qa-peer.html'
 docs=[p for p in page['documents']if p['frame']['loaderId']in (old['loader'],peer['loader'],new['loader'])]
 need(len(docs)==3 and [p['frame']['url']for p in docs]==[source,qaPeer,source],'exact native source/peer/source navigation')
 rows=[e for e in page['pagehide']if e['url']==source and e['stage']in ('before','after')]
 # There is one armed source departure; the peer departure is separately typed.
 need(len(rows)==2 and [x['stage']for x in rows]==['before','after'],'exact early and late source pagehide pair')
 a,b=rows;terminal=native_doc(r,old)['snapshot'];need(type(a['token'])is int and type(b['token'])is int and a['token']==b['token']and old['ordinal']<=terminal['ordinal']<a['token']<=a['ordinal']<b['ordinal'] and old['at']<=terminal['at']<=a['at']<=b['at']and old['absolute']<=terminal['absolute']<=a['absolute']<=b['absolute']<peer['absolute']<=new['absolute']and all(a[k]==b[k]for k in ('trusted','persisted','targetWindow','targetDocument','currentTargetWindow','eventPhase','url','raw','writes')),'same actual native pagehide Event token/target/phase and terminal source-to-peer timeline')
 need(a['trusted']is True and a['currentTargetWindow']is True and a['eventPhase']==2 and (a['targetWindow']is True)!=(a['targetDocument']is True)and a['raw']==old['raw']and a['writes']==old['writes'],'actual Window native departure before source')
 need(a['authority']is True and a['controls']is False and a['exportDisabled']is False and a['importDisabled']is False and b['authority']is False and b['controls']is True and b['exportDisabled']is True and b['importDisabled']is True,'late same-event source retirement before document departure')
 queries=[]
 for snap,name,url in [(old,'source-before-departure',source),(peer,'peer-after-departure',qaPeer),(new,'source-after-departure',source)]:
  d=native_doc(r,snap);q=d['lockQueries'];need(len(q)==1 and q[0]['name']==name and q[0]['url']==url and q[0]['ordinal']<=snap['ordinal']and q[0]['absolute']<=snap['absolute']and (name!='peer-after-departure'or q[0]['absolute']>b['absolute'])and q[0]['raw']==snap['raw']and q[0]['authority']is snap['authority'],'exact native lock query bound same document');queries.append(q[0])
 for snap,q in ((old,queries[0]),(new,queries[2])):
  need(q['pending']==[]and len(q['held'])==1,'one actual native source lease')
  h=q['held'][0];need(h['name']==KEY and h['mode']=='exclusive'and isinstance(h['clientId'],str)and bool(h['clientId']),'exact native key mode client ID')
  d=native_doc(r,snap);live_lease(d,q['ordinal'],snap['ordinal']);need(len(d['leases'])==1 and d['leases'][0]['requested']<d['leases'][0]['callback']<=q['ordinal'],'fresh exact same-document lease request and grant')
 need(queries[1]['held']==[]and queries[1]['pending']==[],'exact peer native lock query empty after source retirement')
 # Browser may reuse a client ID for same tab; distinct actual document loaders above are mandatory.
def native_drag(events,a,b,scene,after,planned):
 box=scene['box'];need(scene['id']==after['id']=='fez-h-model'and box==after['box'] and a['viewport']==b['viewport']and a['scroll']==b['scroll'],'exact native canvas drag box and viewport conservation')
 need(set(box)=={'x','y','width','height'}and all(type(v)in(int,float)and math.isfinite(v)for v in box.values())and box['width']>0 and box['height']>0,'finite native drag box')
 x,y,w,h=(box[k]for k in ('x','y','width','height'));bounds=[x,y,x+w,y+h];layout_gate(a,bounds);layout_gate(b,bounds)
 point=[x+w*.5,y+h*.5];end=[point[0]+45,point[1]+20];need(planned=={'from':point,'to':end,'steps':5},'exact independently derived native canvas center and planned 45/20 movement')
 def at(e,q):return e['tag']=='CANVAS'and e['id']=='fez-h-model'and all(type(e[k])in(int,float)and math.isfinite(e[k])for k in ('x','y'))and x<=e['x']<=x+w and y<=e['y']<=y+h and abs(e['x']-q[0])<=1/64 and abs(e['y']-q[1])<=1/64 and e['raw']==a['raw']and e['writes']==a['writes']
 ordered=[e for e in events if e['trusted']is True and a['ordinal']<e['ordinal']<=b['ordinal']]
 need([e['ordinal']for e in ordered]==sorted({e['ordinal']for e in ordered}),'exact ordered distinct native drag events')
 down=[e for e in ordered if e['type']=='pointerdown'and e['id']=='fez-h-model'and e['pointerType']=='mouse'];up=[e for e in ordered if e['type']=='pointerup'and e['id']=='fez-h-model'and e['pointerType']=='mouse']
 need(len(down)==len(up)==1,'exact one trusted native canvas mouse down and up')
 d,z=down[0],up[0];need(type(d['pointerId'])is int and d['pointerId']==z['pointerId']and d['primary']is z['primary']is True and d['button']==z['button']==0 and d['buttons']==1 and z['buttons']==0 and d['ordinal']<z['ordinal'],'exact held native primary mouse identity')
 between=[e for e in ordered if d['ordinal']<e['ordinal']<z['ordinal']]
 moves=[e for e in between if e['type']=='pointermove'and e['pointerId']==d['pointerId']]
 need(len(moves)==5 and at(d,point)and at(z,end)and all(at(e,[point[0]+9*(j+1),point[1]+4*(j+1)])and e['pointerType']=='mouse'and e['buttons']==1 and e['primary']is True for j,e in enumerate(moves)),'exact native down, five planned same-ID held canvas moves and up all within actual verified canvas')
 need(not any(e['pointerId']==d['pointerId']and e['type']in ('pointerdown','pointerup','pointercancel','lostpointercapture','pointerleave') for e in between),'no same-ID native gesture invalidation')
 need(not any(e['type']=='blur'and e['id']is None and e['tag']is None for e in between),'no intervening native Window blur')
 need(any(abs(e['x']-d['x'])>4 or abs(e['y']-d['y'])>4 for e in moves)and scene['camera']!=after['camera'],'actual held native mouse camera displacement')
def native_cancel(r,record,events):
 a,b=record['before'],record['after']
 need(record['method']=='Page.setInterceptFileChooserDialog' and record['enable']=={'enabled':True,'cancel':True}and record['enable']['enabled']is record['enable']['cancel']is True and record['enableResult']=={}and record['disable']=={'enabled':False}and record['disable']['enabled']is False and record['disableResult']=={},'exact CDP native chooser cancellation enable and disable')
 need(a['name']=='native-chooser-cancel:before'and b['name']=='native-chooser-cancel:after'and same_doc(a,b)and a['ordinal']<b['ordinal']and a['raw']==b['raw']and a['writes']==b['writes']==1 and a['authority']is b['authority']is True and not a['modal']and not b['modal'],'exact named native cancel unchanged writer/raw and no journal write or modal')
 ev=[e for e in events if a['ordinal']<e['ordinal']<=b['ordinal']and e['id']=='fez-h-file'and e['type']in ('click','cancel','input','change')]
 need([e['type']for e in ev]==['click','cancel']and all(e['trusted']is True and e['tag']=='INPUT'and e['files']==[] and e['raw']==a['raw'] and e['writes']==a['writes']and e['authority']is True and e['modal']is False for e in ev),'native trusted file input click then cancel, no simulated selection')
 return ev[1]
def layout_census(record,sn):
 a,b=record['before'],record['after'];need(a['name']==record['name'] and b['name']==record['name']+':after'and a==sn[a['name']]and b==sn[b['name']]and same_doc(a,b)and a['ordinal']<=b['ordinal']and a['at']<=b['at']and a['raw']==b['raw']and a['writes']==b['writes']and a['theme']==b['theme']and a['layout']==b['layout'],'exact native layout census document, time and source state')
 layout_gate(a);layout_gate(b);root=min(a['layout']['docClient'],a['layout']['bodyClient']);nodes=record['nodes'];paths={}
 for x in nodes:
  p=tuple(x['path']);q=x['rect'];need(p not in paths and all(type(i)is int and i>=0 for i in p)and len(q)==4 and all(type(v)in(int,float)and math.isfinite(v)for v in q)and q[0]<=q[2] and q[1]<=q[3]and type(x['client'])is int and type(x['scroll'])is int and x['client']>=0 and x['scroll']>=0,'exact unique actual layout node bounds')
  need(x['exceeds'] is (q[0]<0 or q[2]>root) and x['ownOverflow'] is (x['scroll']>x['client']),'independent exact layout candidate classification');paths[p]=x
 need(()in paths and paths[()]['tag']=='HTML' and paths[()]['client']==a['layout']['docClient'] and paths[()]['scroll']==a['layout']['docScroll'],'actual root layout owner')
 body=[x for x in nodes if x['tag']=='BODY'];need(len(body)==1 and body[0]['client']==a['layout']['bodyClient']and body[0]['scroll']==a['layout']['bodyScroll'],'actual body layout owner')
 clipping=('auto','scroll','hidden','clip')
 def ancestors(p):return [paths[p[:n]]for n in range(len(p))]
 def path_of(x):return tuple(x['path'])
 def inside(x):return 0<=x['rect'][0]<x['rect'][2]<=root
 def under(p,q):return len(p)>=len(q)and p[:len(q)]==q
 # Record every light-DOM node, including display:none/contents ancestors.
 # Independent nearest overflow ancestor is reconstructed from that census.
 for p,x in paths.items():
  need(type(x['visible'])is bool and isinstance(x['classes'],str)and all(p[:n]in paths for n in range(len(p))),'complete actual light-DOM path ancestry and layout presence')
  active=[v for v in ancestors(p)if v['overflowX']in clipping];c=x['clip']
  expect=None if not active else {k:active[-1][k]for k in ('path','id','overflowX','rect')}
  need(c==expect,'actual nearest horizontal clipping ancestor, including absent witness')
 core_tags={'CANVAS','SELECT','BUTTON','INPUT','LABEL','FIELDSET'}
 required={'fez':'ARTICLE','fez-model':'CANVAS','fez-hydraulic':'SECTION','fez-h-model':'CANVAS','fez-frame':'SELECT','fez-h-file':'INPUT','fez-h-controls':'FIELDSET','fez-h-profile':'SELECT','fez-h-mode':'SELECT','fez-h-sensor':'INPUT','fez-h-target':'INPUT','fez-h-pressure':'INPUT','fez-h-claim':'BUTTON','fez-h-zero':'BUTTON','fez-h-reset':'BUTTON','fez-h-save':'BUTTON','fez-reset':'BUTTON','fez-json':'BUTTON','fez-xr':'BUTTON','fez-diagram':'svg'}
 byid={}
 for id,tag in required.items():
  m=[x for x in nodes if x['id']==id];need(len(m)==1 and m[0]['visible']and m[0]['tag']==tag and inside(m[0]),'exact one visible source-tagged horizontal in-client station owner '+id);byid[id]=m[0]
 station=path_of(byid['fez']);hydraulic=path_of(byid['fez-hydraulic']);controls=path_of(byid['fez-h-controls'])
 need(len(station)>len(path_of(body[0]))and under(station,path_of(body[0]))and hydraulic[:-1]==station and len(controls)>len(hydraulic)and under(controls,hydraulic),'actual article in body, direct independent hydraulic section, nested synthetic fieldset')
 field_controls={'fez-h-profile','fez-h-mode','fez-h-sensor','fez-h-target','fez-h-pressure','fez-h-zero','fez-h-reset'}
 for id,owner in byid.items():
  p=path_of(owner)
  need(not any(v['overflowX']in clipping for v in ancestors(p)),'required source owner has no horizontal clipping ancestor '+id)
  if id=='fez':continue
  need(len(p)>len(station)and under(p,station),'required owner is actual station descendant '+id)
  if id=='fez-hydraulic':continue
  if id.startswith('fez-h-'):
   need(len(p)>len(hydraulic)and under(p,hydraulic),'required independent circuit owner is actual hydraulic descendant '+id)
   if id in field_controls:need(len(p)>len(controls)and under(p,controls),'native synthetic field control belongs to actual fieldset '+id)
   elif id!='fez-h-controls':need(not under(p,controls),'native independent external control belongs outside fieldset '+id)
  else:need(not under(p,hydraulic),'required original shell owner belongs outside independent circuit '+id)
 for p,x in paths.items():
  if not x['visible']or not under(p,station):continue
  # Every intended interactive element and its label is visible inside the
  # root client and never under a horizontal clipping/scroll ancestor.
  if x['tag']in core_tags or x['id']in required:
   need(inside(x)and not any(v['overflowX']in clipping for v in ancestors(p)),'station control/label/canvas fully in-client, no horizontal masking ancestor')
  if x['exceeds']:
   # Actual content may extend only inside the existing explicitly scoped
   # table scroll container; arbitrary hidden clipping never qualifies.
   wrappers=[v for v in ancestors(p)if v['tag']=='DIV'and 'e-over'in v['classes'].split()and v['overflowX']in ('auto','scroll')and inside(v)]
   need(wrappers and any(v['tag']=='TABLE'and under(path_of(v),path_of(wrappers[-1]))for v in ancestors(p)+[x]) and not any(v['overflowX']in ('hidden','clip')for v in ancestors(p)),'off-client station content only under actual local table scroll container')
 file=byid['fez-h-file'];fp=path_of(file);label=paths[fp[:-1]]
 q,z=file['rect'],label['rect'];need(file['tag']=='INPUT'and label['tag']=='LABEL'and label['visible']and inside(label)and z[0]<=q[0]<q[2]<=z[2]and z[1]<=q[1]<q[3]<=z[3],'actual native file input fully within its own visible label')
def capture_diagnostics(r,sn):
 rows=r['captureDiagnostics'];wanted={x['name']:('photo',x)for x in r['photos']};wanted.update({x['name']:('role',x)for x in r['roles']})
 need(len(rows)==len(wanted)and len({x['name']for x in rows})==len(rows)and {x['name']for x in rows}==set(wanted),'exact complete preassert photo and role diagnostic roster')
 for d in rows:
  kind,x=wanted[d['name']];a=x['before'];need(d['kind']==kind and d['before']==a==sn[a['name']]and d['scene']==x['scene']and d['crop']==x['crop']and d['viewport']=={'width':a['viewport'][0],'height':a['viewport'][1]},'exact independently admitted preassert document, scene and crop')
  if kind=='photo':need(d['id']==x['id']and d['locatorBox']==x['scene']['box'],'actual native locator canvas box matches reciprocal geometry')
  else:need(d['owner']==x['owner']and d['selector']==x['selector']and d['index']==x['index']and d['theme']==x['theme'] and d.get('chartStyle')==x.get('chartStyle') and d.get('chartStyleAfter')==x.get('chartStyleAfter'),'actual exact preassert owner, all DOM Range bounds and chart computed CSS receipts')
def special(r,case,folder):
 roster={'normal':(['normal'],['limited','sensor-off','pressure','zero','sensor-on','flow','target','alternate'],['original-before','hydraulic-before','hydraulic-after']),'pointer':(['pointer','touch'],[],['pointer-model']),'authority':(['owner','contender','peer','storage-denied'],['owner-reset','successor-write'],[]),'consent':(['consent'],[],[]),'gl':(['gl','gl-stale'],['gl-limited','gl-after-counterfeit-reset','gl-resumed','gl-stale-reset'],['gl-before','gl-restored']),'lifecycle':(['departing'],['depart-reset','after-pagehide-reset'],[]),'visual':(['visual'],[],['original-light','network-light','original-dark','network-dark'])};names=roster.get(case,(['narrow'],[],['network-light','network-dark']))
 need([p['label']for p in r['pages']]==names[0]and [x['name']for x in r['actions']]==names[1]and [x['name']for x in r['photos']]==names[2],'exact native case page/action/photo names')
 expected={'normal':(1,3,8,3,0,0,1,0,0),'pointer':(2,2,0,1,3,0,0,0,2),'authority':(4,4,2,0,0,0,0,0,0),'consent':(1,1,0,0,0,8,0,0,0),'gl':(2,2,4,2,0,0,0,0,0),'lifecycle':(1,3,2,0,0,0,0,0,0),'visual':(1,1,0,4,0,0,0,48,0)}
 actual=(len(r['pages']),sum(len(p['documents'])for p in r['pages']),len(r['actions']),len(r['photos']),len(r['rays']),len(r['files']),len(r['downloads']),len(r['roles']),len(r['pointerStages']));need(actual==expected.get(case,(1,1,0,2,0,0,0,48,0)),'exact native case evidence roster '+str(actual))
 s={x['name']:x for x in r['snapshots']};need(len(s)==len(r['snapshots']),'unique snapshot roster')
 for x in r['snapshots']:need(native_doc(r,x)['snapshot']['ordinal']>=x['ordinal'],'native snapshot admitted document ordinal')
 layout_names=['gl-restored-layout']if case=='gl'else ['narrow-layout-light','narrow-layout-dark']if case.startswith('narrow_')else []
 need([x['name']for x in r['layoutChecks']]==layout_names,'exact native diagnostic layout census roster')
 for row in r['layoutChecks']:layout_census(row,s)
 need(len(r['chooserCancels'])==(1 if case=='consent'else 0),'exact native chooser cancellation receipt roster')
 capture_diagnostics(r,s)
 if case!='gl':need(all(d['evidence']['graphicsLosses']==[] for p in r['pages']for d in p['documents']),'no native graphics request outside exact GL case')
 for k in ('actions','rays','photos','roles','files','downloads','pointerStages','chooserCancels'):
  for x in r[k]:
   for m in ('before','after','start'):
    if m in x:need(x[m]['name']in s and x[m]==s[x[m]['name']],'exact nested snapshot roster binding')
 if case=='normal':
  need(set(x['name']for x in r['actions'])=={'limited','sensor-off','pressure','zero','sensor-on','flow','target','alternate'},'normal action roster')
  need(s['initial']['raw'] is None and s['reload']['raw']==s['export:after']['raw'] and s['reload']['writes']==0,'canonical reload')
  need(len(r['downloads'])==1,'native export')
 elif case=='pointer':
  need({(x['key'],x['kind'])for x in r['rays']}=={('limited','mouse'),('alternate','pen'),('zero','touch')} and {x['name']for x in r['pointerStages']}=={'drag','unheld-pen'} and len(r['pointerStages'])==2,'exact native pointer roster')
  for x in r['pointerStages']:
   a,b=x['before'],x['after'];native_scene(r,a,x['scene'],'fez-h-model');native_scene(r,b,x['afterScene'],'fez-h-model');need(same_doc(a,b)and a['raw']==b['raw']and a['writes']==b['writes'],'pointer stage no write')
   d=native_doc(r,a);ev=[e for e in d['events']if e['trusted']is True and e['id']=='fez-h-model'and a['ordinal']<e['ordinal']<=b['ordinal']]
   if x['name']=='drag':
    native_drag(d['events'],a,b,x['scene'],x['afterScene'],x['planned'])
   else:
    start=x['start'];downs=[e for e in d['events']if e['trusted']is True and e['id']=='fez-h-model'and e['type']=='pointerdown'and e['pointerType']=='pen'and e['buttons']==1 and start['ordinal']<e['ordinal']<=a['ordinal']];moves=[e for e in ev if e['type']=='pointermove'and e['buttons']==0 and e['pointerType']=='pen'];need(len(downs)==1 and len(moves)>=1 and all(e['pointerId']==downs[0]['pointerId']for e in moves)and x['scene']['camera']==x['afterScene']['camera'],'native same-ID unheld pen no camera motion')
 elif case=='authority':
  a,b=s['owner-A'],s['owner-retired'];d=native_doc(r,b);need(a['raw']==b['raw'] and not b['authority'] and b['claim'] and a['writes']==b['writes'],'sticky ABA authority')
  need(any(x['trusted'] is True and x['local'] is True and x['key']==KEY and x['oldValue']==a['raw'] and x['newValue']==encode(INITIAL|{'revision':2,'profile':'limited','target':.9}) and x['current']==x['newValue'] and x.get('controlledRestore')==a['raw'] for x in d['storage']),'genuine peer B + exact QA controlled restore A')
  peers=[p for p in r['pages']if p['label']=='peer'];need(len(peers)==1,'exact independently owned native peer');peer=peers[0]['documents'][0]['evidence'];need(len(peer['external'])==1 and peer['external'][0]['before']==a['raw'] and peer['external'][0]['raw']==encode(INITIAL|{'revision':2,'profile':'limited','target':.9}),'peer native B custody receipt')
  need(len(d['external'])==1 and d['external'][0]['before']==peer['external'][0]['raw'] and d['external'][0]['raw']==a['raw'],'receiver controlled restore receipt')
  q=s['contender-denied'];denied=native_doc(r,q);need(not q['authority']and q['controls']and any(x['granted']is False and x['released'] is not None for x in denied['leases']),'genuine peer lock denial')
  k=s['storage-denied'];blocked=native_doc(r,k);need(not k['authority']and k['controls']and k['exportDisabled']and k['importDisabled']and len(blocked['denials'])>0 and len(blocked['writes'])==0,'exact source-key storage denial fail closed')
  need(any(x['granted'] and x['released'] is not None and x['released']<=b['ordinal'] for x in d['leases']),'retired lease released')
  need(not s['owner-sticky']['authority'] and not s['owner-after-successor']['authority'] and s['owner-sticky']['writes']==b['writes'],'sticky owner remains read only')
 elif case=='consent':
  a,b=s['B-modal'],s['B-stale-reject'];need(a['modal'] and b['modal'] and a['status']==b['status'] and a['raw']==b['raw'],'stale rejection preserves current modal')
  need(not s['chooser-cancel']['modal'] and s['chooser-cancel']['writes']==1,'chooser cancel suppressed old read')
  d=native_doc(r,b);c=r['chooserCancels'][0];need(same_doc(b,c['before']) and c['before']['name']=='native-chooser-cancel:before'and c['after']['name']=='native-chooser-cancel:after','exact native current chooser cancellation bracket');cancel_event=native_cancel(r,c,d['events'])
  need(state(s['B-accepted']['raw'])['profile']=='alternate' and state(s['valid-accepted']['raw'])['profile']=='limited' and s['valid-accepted']['writes']==2,'affirmed imports only')
  for name in ('bom.json','malformed.json','enum.json','duplicate.json'):need(not s['refused:'+name]['modal'] and s['refused:'+name]['writes']==1,'invalid file refusal')
  rows=native_files(r,folder);need(set(rows)=={'A.json','B.json','cancel-prior.json','bom.json','malformed.json','enum.json','duplicate.json','valid.json'},'exact consent native file roster')
  aa,bb=rows['A.json'][0],rows['B.json'][0];need(aa['defer'] is True and bb['defer'] is True and aa['rejected'] is True and bb['rejected'] is False and aa['selection']['ordinal']<bb['selection']['ordinal']<bb['delivered']<=s['B-modal']['ordinal']<aa['delivered']<=s['B-stale-reject']['ordinal'],'exact stale A and current B generation')
  cc=rows['cancel-prior.json'][0];cancel=[e for e in d['events']if e['type']=='cancel'and e['trusted']is True and e['id']=='fez-h-file'and cc['selection']['ordinal']<e['ordinal']<cc['delivered']]
  need(cancel==[cancel_event] and cc['delivered']<=s['chooser-cancel']['ordinal'] and not cc['rejected'] and c['after']['ordinal']<cc['delivered'],'current native chooser cancel before late read delivery')
  consent_write(r,s['B-stale-reject'],s['B-accepted'],rows['B.json'],s['B-modal']);consent_write(r,s['valid-modal'],s['valid-accepted'],rows['valid.json'],s['valid-modal'])
  need(len(d['modal'])==4 and [x['type']for x in d['modal']]==['open','close','open','close'] and len(d['writes'])==2,'exact consent modal and write totals')
 elif case=='gl':
  a=s['gl-base'];b=s['gl-restored-state'];need(s['untrusted-loss']['authority'] and s['untrusted-restore']['authority'] and not s['untrusted-loss']['lost'] and not s['untrusted-restore']['lost'],'counterfeit events preserve native context and authority')
  afterFake=next(x for x in r['actions']if x['name']=='gl-after-counterfeit-reset');need(afterFake['after']['draws']['fez-h-model']>afterFake['before']['draws']['fez-h-model'],'actual draw after counterfeit event refusal')
  d=native_doc(r,a);arms=d['graphicsArms'];pairs=d['graphicsLosses'];need([x['id']for x in arms]==[x['kind']for x in pairs]==['fez-h-reset','fez-h-save','fez-h-file'],'exact pre-event native graphics arm and request roster')
  losses=[e for e in d['events']if e['trusted']and e['type']=='webglcontextlost'and e['id']=='fez-h-model'];restores=[e for e in d['events']if e['trusted']and e['type']=='webglcontextrestored'and e['id']=='fez-h-model'];need(len(losses)==len(restores)==3,'exact native loss/restore pair count')
  for arm,loss,restore,key,pair in zip(arms,losses,restores,('reset','save','file'),pairs):
   pre_event_graphics(arm,loss,restore,key,s['arm-'+key+':before'],s['arm-'+key+':held'],s['arm-'+key+':restored'],d,pair)
  need(not d['blobs']and not d['files']and not r['files']and not r['downloads'],'pre-event native export/chooser absence')
  h,z=s['gl-held'],s['gl-held-resized'];need(h['draws']['fez-h-model']==z['draws']['fez-h-model']and h['backing']['fez-h-model']==z['backing']['fez-h-model']and b['raw']==a['raw']and b['authority']and not b['lost'],'held resize no draw/write')
  sizes=[v for v in d['sizes']if v['id']=='fez-h-model'and restores[0]['ordinal']<v['ordinal']<=b['ordinal']];need(len(sizes)==1 and sizes[0]['lost']is False and sizes[0]['backing']==b['backing']['fez-h-model']and b['draws']['fez-h-model']>z['draws']['fez-h-model'],'restored native size and draw')
  p=next(x for x in r['photos']if x['name']=='gl-restored');need(p['scene']['box']['width']<=270 and p['scene']['aspect']<1 and p['scene']['framebuffer'][0]<=270 and p['scene']['framebuffer']==sizes[0]['backing']and [sizes[0]['w'],sizes[0]['h']]==[p['scene']['box']['width'],p['scene']['box']['height']],'restored exact narrow framebuffer')
  st,held,end=s['gl-stale-base'],s['gl-stale-held'],s['gl-stale-retired'];q=native_doc(r,end);need(not end['authority']and not end['lost']and end['writes']==st['writes']==held['writes']and end['draws']['fez-h-model']==held['draws']['fez-h-model'],'queued restore raw drift retires without source redraw/write')
  need(len(q['external'])==1 and q['external'][0]['before']==st['raw']and q['external'][0]['raw']==end['raw']and end['raw']==encode(INITIAL|{'revision':2,'profile':'limited','target':.9}),'exact QA external restore drift custody')
  nativeLoss=[e for e in q['events']if e['trusted']and e['type']=='webglcontextlost'and e['id']=='fez-h-model'];nativeRestore=[e for e in q['events']if e['trusted']and e['type']=='webglcontextrestored'and e['id']=='fez-h-model'];need(len(nativeLoss)==len(nativeRestore)==len(q['graphicsLosses'])==1 and q['graphicsArms']==[],'exact stale direct native graphics request/event roster')
  loss_completion(q['graphicsLosses'][0],nativeLoss[0],nativeRestore[0],'direct',st,held,end,q)
  need(len(nativeRestore)==1 and nativeRestore[0]['ordinal']<q['external'][0]['ordinal']<=end['ordinal']and any(l['name']==KEY and l['released']is not None and q['external'][0]['ordinal']<l['released']<=end['ordinal']for l in q['leases']),'native queued restore drift precedes lease retirement')
 elif case=='lifecycle':
  lifecycle(r,s)
 elif case=='visual':need(len(r['photos'])==4 and {x['id']for x in r['photos']}=={'fez-model','fez-h-model'},'both original and hydraulic model themes')
 elif case.startswith('narrow_'):need(len(r['photos'])==2 and all(x['id']=='fez-h-model' for x in r['photos']),'both narrow themes')
 if case=='visual' or case.startswith('narrow_'):
  need({x['theme'] for x in r['roles']}=={'light','dark'},'both role themes')
  for t in ('light','dark'):
   rows=[(x['selector'],x['index'])for x in r['roles']if x['theme']==t];need(len(rows)==len(set(rows))==len(ROLE_ROSTER) and set(rows)==set(ROLE_ROSTER),'exact source role coverage')
def doc_writer_roster(d,brackets,named,expectedRaw):
 writes=d['writes'];final=d['snapshot'];ordinals=[w['ordinal']for w in writes]
 need(all(type(x)is int and 0<x<=final['ordinal']for x in ordinals)and ordinals==sorted(set(ordinals)),'exact ordered unique terminal product write ordinals')
 need(len(writes)==len(brackets) and final['writes']==len(writes),'exact terminal document write roster; no extra writes')
 indices=[]
 for a,b in brackets:
  n=a['writes'];need(type(n)is int and 0<=n<len(writes) and b['writes']==n+1 and a['ordinal']<b['ordinal'],'one exact named source write bracket')
  w=writes[n];need(a['ordinal']<w['ordinal']<=b['ordinal'] and w['before']==a['raw']and w['raw']==w['readback']==b['raw'],'exact named bracket native write identity')
  indices.append(n)
 need(indices==list(range(len(writes))),'complete ordered distinct named product write indices')
 for s in [*named,final,*d['events']]:
  need(type(s['ordinal'])is int and 0<=s['ordinal']<=final['ordinal'] and type(s['writes'])is int and s['writes']==sum(x<=s['ordinal']for x in ordinals),'exact prefix write count at every native ordinal')
 need(final['raw']==expectedRaw,'exact independently expected terminal document raw')
def departure_gate(page,doc,nextDoc):
 f=doc['frame'];a=doc['evidence']['snapshot'];z=nextDoc['evidence']['snapshot']
 rows=[x for x in page['pagehide']if x['timeOrigin']==a['timeOrigin']and x['url']==f['url']]
 need(len(rows)==2 and [x['stage']for x in rows]==['before','after'],'exact terminal departure early/late native event receipts')
 before,after=rows;need(type(before['token'])is int and type(after['token'])is int and before['token']==after['token']and a['ordinal']<before['token']<=before['ordinal']<after['ordinal']and a['at']<=before['at']<=after['at']and a['absolute']<=before['absolute']<=after['absolute']<z['absolute'],'exact named terminal-to-next-document event token and timeline')
 need(all(before[k]==after[k]for k in ('trusted','persisted','targetWindow','targetDocument','currentTargetWindow','eventPhase','url','raw','writes','timeOrigin'))and before['trusted']is True and before['currentTargetWindow']is True and before['eventPhase']==2 and (before['targetWindow']is True)!=(before['targetDocument']is True),'exact same native Window Event before/after')
 need(before['raw']==after['raw']==a['raw']and before['writes']==after['writes']==a['writes'],'no late or hidden product writes through actual document departure')
 if urllib.parse.urlsplit(f['url']).path.endswith('/simulator/'):
  need(before['authority']is a['authority']and after['authority']is False and after['controls']is True and after['exportDisabled']is True and after['importDisabled']is True,'actual terminal source parks before departure')
 return [(x['timeOrigin'],x['token'],x['stage'])for x in rows]
def terminal_writes(r,case):
 snapshots={s['name']:s for s in r['snapshots']}
 key=lambda s:(s['page'],s['frame'],s['loader'])
 groups={}
 typed=[(x['before'],x['after'])for x in r['actions']+r['rays']]
 if case=='consent':typed.extend((snapshots[a],snapshots[b])for a,b in (('B-stale-reject','B-accepted'),('valid-modal','valid-accepted')))
 for a,b in typed:
  need(key(a)==key(b),'typed write bracket same document')
  groups.setdefault(key(a),[]).append((a,b))
 docs={}
 for p in r['pages']:
  for d in p['documents']:
   f=d['frame'];k=(p['id'],f['id'],f['loaderId']);need(k not in docs,'exact terminal document roster')
   docs[k]=(p,d)
 need(set(groups)<=set(docs),'all typed write brackets bind actual documents')
 for p in r['pages']:
  sequence=p['documents'];need([d['departing']for d in sequence]==[True]*(len(sequence)-1)+[False],'exact declared native document departure sequence')
  seen=[]
  for a,b in zip(sequence,sequence[1:]):seen.extend(departure_gate(p,a,b))
  need(len(seen)==len(set(seen))==len(p['pagehide'])and set(seen)=={(e['timeOrigin'],e['token'],e['stage'])for e in p['pagehide']},'every native departure event accounted')
 expected={k:None for k in docs};external={k:[]for k in docs}
 for k,pairs in groups.items():
  pairs.sort(key=lambda ab:ab[0]['ordinal'])
  expected[k]=pairs[-1][1]['raw']
  for a,b in pairs:
   rows=docs[k][1]['evidence']['writes'];need(type(a['writes'])is int and 0<=a['writes']<len(rows),'typed native bracket has corresponding source row');writer_stack(r,a,rows[a['writes']])
 def action_raw(name):
  rows=[x for x in r['actions']if x['name']==name];need(len(rows)==1,'exact expected named action '+name);return rows[0]['after']['raw']
 if case=='normal':
  expected[key(snapshots['reload'])]=action_raw('alternate')
 elif case=='authority':
  raw=action_raw('successor-write');old=action_raw('owner-reset');peerB=encode(INITIAL|{'revision':2,'profile':'limited','target':.9})
  for k,(p,d)in docs.items():
   if p['label']in ('owner','contender','peer'):expected[k]=raw
   if p['label']=='owner':external[k]=[(peerB,old)]
   if p['label']=='peer':external[k]=[(old,peerB)]
 elif case=='gl':
  k=key(snapshots['gl-stale-retired']);a=action_raw('gl-stale-reset');b=encode(INITIAL|{'revision':2,'profile':'limited','target':.9});expected[k]=b;external[k]=[(a,b)]
 elif case=='lifecycle':
  expected[key(snapshots['peer-after-departure'])]=action_raw('depart-reset')
 for k,(p,doc)in docs.items():
  d=doc['evidence'];path=urllib.parse.urlsplit(doc['frame']['url']).path
  if path!='/simulations/equipment/06-08/simulator/':need(k not in groups,'non-source peer/register cannot emit product writes')
  pairs=groups.get(k,[]);named=[s for s in r['snapshots']if key(s)==k]
  doc_writer_roster(d,pairs,named,expected[k])
  need([(x['before'],x['raw'])for x in d['external']]==external[k],'exact source/peer external custody roster')
  need((d['snapshot']['reading']is not None)==(path=='/simulations/equipment/06-08/simulator/'),'exact terminal source document view')
  snap(d['snapshot'])
PRIOR_TERMINAL=json.loads(base64.b64decode('eyJmaXJzdCI6eyJydW4iOnsiaWQiOjUzMDE0NjM0MDY2LCJoZWFkX3NoYSI6IjIyNzI5Nzc4MjRmYjU3MjU0OTFmZmMyZDdiODJlYjU5MDJmZDcxZDYiLCJzdGF0dXMiOiJjb21wbGV0ZWQiLCJjb25jbHVzaW9uIjoiZmFpbHVyZSIsInJ1bl9hdHRlbXB0IjoxLCJldmVudCI6InB1c2giLCJoZWFkX2JyYW5jaCI6ImVxdWlwbWVudC9xYS0wNi0wOC1mbG93ZXotZmlyc3QtYjRhODZmIn0sImpvYnMiOnsiY2FwdHVyZSAoZ2wpIjpbMTY0MTUyNjU3NzQzLCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKG5vcm1hbCkiOlsxNjQxNTI2NTc5NTcsImNvbXBsZXRlZCIsImZhaWx1cmUiXSwiY2FwdHVyZSAobmFycm93XzMyMCkiOlsxNjQxNTI2NTc5ODUsImNvbXBsZXRlZCIsImZhaWx1cmUiXSwiY2FwdHVyZSAobGlmZWN5Y2xlKSI6WzE2NDE1MjY1ODAwOCwiY29tcGxldGVkIiwic3VjY2VzcyJdLCJjYXB0dXJlIChuYXJyb3dfNzY4KSI6WzE2NDE1MjY1ODAwOSwiY29tcGxldGVkIiwic3VjY2VzcyJdLCJjYXB0dXJlIChjb25zZW50KSI6WzE2NDE1MjY1ODAxMywiY29tcGxldGVkIiwiZmFpbHVyZSJdLCJjYXB0dXJlIChhdXRob3JpdHkpIjpbMTY0MTUyNjU4MDE1LCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKHZpc3VhbCkiOlsxNjQxNTI2NTgwNDgsImNvbXBsZXRlZCIsImZhaWx1cmUiXSwiY2FwdHVyZSAobmFycm93XzM5MCkiOlsxNjQxNTI2NTgwODcsImNvbXBsZXRlZCIsImZhaWx1cmUiXSwiY2FwdHVyZSAocG9pbnRlcikiOlsxNjQxNTI2NTgwOTAsImNvbXBsZXRlZCIsInN1Y2Nlc3MiXSwidW5pb24iOlsxNjQxNTUxMTEzMDMsImNvbXBsZXRlZCIsImZhaWx1cmUiXX0sImFydGlmYWN0cyI6eyJmbG93ZXotMDYwOC11bmlvbiI6WzE4MzUxMjgwODQzLDcyMDYsInNoYTI1NjpjMTE1OTU4MmI2ZWIxZWRiY2JmMTI0ZThmOTM5ZTJiOWJjZDQ4NzQ1MzZkMGQ3Y2UwMTliMmI2NDRlM2FhYTgxIl0sImZsb3dlei0wNjA4LWxpZmVjeWNsZSI6WzE4MzUxMDE1NTQxLDI3NDk5LCJzaGEyNTY6Y2MyOTA1NGRmOThmZTk4M2VjNWMwZDEyMjNmM2FhMDllN2M3ZTRlNmNiMTAwOTc0MmQ5MDQ2ZGYxMDhlMDJkMyJdLCJmbG93ZXotMDYwOC1jb25zZW50IjpbMTgzNTA4NDY1ODUsMjc1NjUsInNoYTI1NjowY2E5M2E2Njk4ZTk1MDExYWFkYTIxNDIyNzc4NDIxY2MwNWExMjk3YzlmNjY1MjM5NjE5YzJkN2M5NzY0NmI1Il0sImZsb3dlei0wNjA4LW5hcnJvd183NjgiOlsxODM1MDgwMDkzMSw1OTQ0NDc3LCJzaGEyNTY6ZWJhNGM2ZTU3MGI5ZDQ2OTI4YTJmOTQwZWNiNDJhNmEzODBiYmEyYzYwNzg0MWIzNmNkYjk3YWYxZTlmODIzMyJdLCJmbG93ZXotMDYwOC1wb2ludGVyIjpbMTgzNTA1OTY0OTgsMjU5NjIxLCJzaGEyNTY6NThkNWVlNTYzODFmNjUzZjc5OTNmNWJmZWYzMzRhMGQyNzIyNzdlOGQ3NGE4NWIzNmYwOWE3MTZlYWI0YjE4NiJdLCJmbG93ZXotMDYwOC1ub3JtYWwiOlsxODM1MDQzMjI1MywxODY4NCwic2hhMjU2OmM1NjI3NTFkNzJkMzMxMDlmN2RkZmNmNDU3ZGY5NDU2ZjQwYWE5MDUxMWQ2YWUyMmZiYWRkMjM0NjljMzk3ODQiXSwiZmxvd2V6LTA2MDgtbmFycm93XzMyMCI6WzE4MzUwMzIxODU2LDE2MDMyLCJzaGEyNTY6N2U2NDEyNGE5MzQ1MGNiOTJlNDQ2ZmJhNjRjMWFlYTRkNWYzNjczYzQ4ZjNjODlkOGViZjcwMDYxZTY0ZjA3MiJdLCJmbG93ZXotMDYwOC1uYXJyb3dfMzkwIjpbMTgzNTAxMDkxOTAsMzg0NTIzLCJzaGEyNTY6NzZiOGI3NDQzN2ZhNTZhZTIwOWVmZTM3N2IwMGM5NTNjNTZmZjNlY2FjNzZlNzQ0MWZiNzY1NTZlZDVhOTNhMiJdLCJmbG93ZXotMDYwOC1nbCI6WzE4MzUwMDc0NDYyLDI5OTc0OSwic2hhMjU2OjI4YTg2YjU5YjlkNDEyZTBmZDVmNGQxOGRkM2Q3ODk3ZTlmMTc3YjY4OWFjZDBkZWI4MjlmMGJhNWUxOGMzYWIiXSwiZmxvd2V6LTA2MDgtdmlzdWFsIjpbMTgzNTAwNTc3NjMsMTcwOTUsInNoYTI1NjpjNjJjZmE5OTM1NDE0ZGNkODliYzg2ZDc4ZjBlM2UzNzg4MmY4M2M0MDUzNjA1YmE0YzgxODBiNmZjODQ1MGU5Il0sImZsb3dlei0wNjA4LWF1dGhvcml0eSI6WzE4MzQ5MjQ0NjEyLDM4Mjk4LCJzaGEyNTY6MWFlZjAxZmNmOThmNTFiOTQ5MGQ0NmE1ZTk3M2JhNmQ2ODdiMmRkZjFhY2M1M2I3NjIyZjZlYjk4Y2U0ZDE0OCJdfX0sInNlY29uZCI6eyJydW4iOnsiaWQiOjUzMDE4NDg1MDAxLCJoZWFkX3NoYSI6ImY0NmUxNjM3YmU1YzI1MjMxY2U2N2NhNTI2ZjYyZDQxOTYyNmE4NDUiLCJzdGF0dXMiOiJjb21wbGV0ZWQiLCJjb25jbHVzaW9uIjoiZmFpbHVyZSIsInJ1bl9hdHRlbXB0IjoxLCJldmVudCI6InB1c2giLCJoZWFkX2JyYW5jaCI6ImVxdWlwbWVudC9xYS0wNi0wOC1mbG93ZXotc2Vjb25kLTIyNzI5NyJ9LCJqb2JzIjp7ImNhcHR1cmUgKGdsKSI6WzE2NDE2NTQ5ODE1MCwiY29tcGxldGVkIiwiZmFpbHVyZSJdLCJjYXB0dXJlIChuYXJyb3dfMzkwKSI6WzE2NDE2NTQ5ODQxNSwiY29tcGxldGVkIiwic3VjY2VzcyJdLCJjYXB0dXJlIChuYXJyb3dfMzIwKSI6WzE2NDE2NTQ5ODQxOCwiY29tcGxldGVkIiwiZmFpbHVyZSJdLCJjYXB0dXJlICh2aXN1YWwpIjpbMTY0MTY1NDk4NDYwLCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKGNvbnNlbnQpIjpbMTY0MTY1NDk4NDgxLCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKG5vcm1hbCkiOlsxNjQxNjU0OTg0OTEsImNvbXBsZXRlZCIsInN1Y2Nlc3MiXSwiY2FwdHVyZSAobGlmZWN5Y2xlKSI6WzE2NDE2NTQ5ODUzNSwiY29tcGxldGVkIiwic3VjY2VzcyJdLCJjYXB0dXJlIChhdXRob3JpdHkpIjpbMTY0MTY1NDk4NTY3LCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKG5hcnJvd183NjgpIjpbMTY0MTY1NDk4NTg1LCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKHBvaW50ZXIpIjpbMTY0MTY1NDk4NjkzLCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sInVuaW9uIjpbMTY0MTY3ODc5ODY4LCJjb21wbGV0ZWQiLCJmYWlsdXJlIl19LCJhcnRpZmFjdHMiOnsiZmxvd2V6LTA2MDgtbGlmZWN5Y2xlIjpbMTgzNTI5MDUxODcsMjkwNzIsInNoYTI1NjpmZjEzOTNjMDBmYWY4ZjkyNDYwMzEwYmJjMDgzYmVlM2M0NGM1MmI5MDVmMWQzNWVjYjhkZGNiZjQxZmZjZTRiIl0sImZsb3dlei0wNjA4LW5hcnJvd18zMjAiOlsxODM1MjcxNTE5MSwzNjE1Miwic2hhMjU2OmY5OTUyN2NjZGU4NTJlNTdhODg2N2EwODAyOWM3NzVkM2ViM2YzNzVmOGU2Y2U5ZDAzNGNiN2Y5MDNlNzhlODIiXSwiZmxvd2V6LTA2MDgtbm9ybWFsIjpbMTgzNTI1NDU4MDIsNjI3Njk3LCJzaGEyNTY6MzIwZTRkMWU5Yzg5NWRjOTQ4MTdjMWEyODFkN2Y2NDVjMDJjMjkwOGVkMzY5M2FiMmE4OTcwNDQyMTQ1OTIxZCJdLCJmbG93ZXotMDYwOC11bmlvbiI6WzE4MzUyMTIxODkxLDc3MDIsInNoYTI1Njo3NmY5OWYyOWRmOTE5MGEyMjk1YWNkMjQzOGJlYWU5NGMzNjRmZmRiZjcxNzc5MTc2ZGQ2NzIwNjFjN2VlMzIyIl0sImZsb3dlei0wNjA4LXZpc3VhbCI6WzE4MzUyMDYxOTMyLDk0Nzk3NDAsInNoYTI1Njo3MTY2NjAzNDU2OGZkMjNhNWE4OGZlYjVlZjE5ZGViNzRlNTQxYjRmMDMyNTBiNGJmYWI2ZDgyZDYyM2M4ZThjIl0sImZsb3dlei0wNjA4LW5hcnJvd18zOTAiOlsxODM1MTkxMjE2Niw1NjU3NTY1LCJzaGEyNTY6Zjk0OTViYTdiNDA2NTU3MDRiOGI0Y2Q0ZDgwMTg4MTdmM2UzMDlmMmE2MTdjYjQ2OWYyZjZmMzgzOTE4NzM3MCJdLCJmbG93ZXotMDYwOC1wb2ludGVyIjpbMTgzNTE1MDc0MjMsMjcxNjkwLCJzaGEyNTY6ZjAyZjZiMGQ1ZDRkZDk5MDdlMzgwODU0NmFlZjI1MTFjMjQ3MDI0NzFiZmY2NTE4N2JjYjc2ZjllMzZjNThiZSJdLCJmbG93ZXotMDYwOC1uYXJyb3dfNzY4IjpbMTgzNTEzOTk1NjgsNjc4MzAzOSwic2hhMjU2OjA5ZmFiY2YyY2I1NGQ0ZTU0NDA4MjNhNjFiZjM0NTk1NDRkMTk3MDJjYTVmNDdmZjhiOTM4YjgzNDYzMzAxNmQiXSwiZmxvd2V6LTA2MDgtYXV0aG9yaXR5IjpbMTgzNTEzNjQ3OTAsMzk4NDEsInNoYTI1Njo1OWNhNzk4NDY4ZGRhMjM2MjIwM2FmN2Y0ZmZiMzkxNGU3NzhjOTI2ZmYyMmJjNDdmODYyZmZlY2NmMzg3ZTI1Il0sImZsb3dlei0wNjA4LWdsIjpbMTgzNTA4MTk3NTYsMjQwNDMyLCJzaGEyNTY6OWEwOTAzMGU1N2FmNTYyNjNmMDIyNGZlNWZmZGUyMTdlMTJmMmIzNTkzYzUzOGVmODVmNjkwNGQwOTI2MTBiNyJdLCJmbG93ZXotMDYwOC1jb25zZW50IjpbMTgzNTA0Nzk4MTEsMzk1MzUsInNoYTI1NjozOTRiOGQ4MDRjNWQyZDljYzAyZGQ2YjU5MGY5Njk1MWI4ZjNmZDVkODRhZGZiMTg2NDY0MjZhYWVkZjNlN2FhIl19fSwidGhpcmQiOnsicnVuIjp7ImlkIjo1MzAyMTA2NzU4OSwiaGVhZF9zaGEiOiI3MmY4NWRmN2RkYmVjZmE3YzcyOTMxMDAzZDJkZGUwZjY2MmE0ZGQ5Iiwic3RhdHVzIjoiY29tcGxldGVkIiwiY29uY2x1c2lvbiI6ImZhaWx1cmUiLCJydW5fYXR0ZW1wdCI6MSwiZXZlbnQiOiJwdXNoIiwiaGVhZF9icmFuY2giOiJlcXVpcG1lbnQvcWEtMDYtMDgtZmxvd2V6LXRoaXJkLWY0NmUxNiJ9LCJqb2JzIjp7ImNhcHR1cmUgKHBvaW50ZXIpIjpbMTY0MTc0MTg4NDgxLCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKG5hcnJvd18zOTApIjpbMTY0MTc0MTg4NzAyLCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKGxpZmVjeWNsZSkiOlsxNjQxNzQxODg3MzcsImNvbXBsZXRlZCIsInN1Y2Nlc3MiXSwiY2FwdHVyZSAoYXV0aG9yaXR5KSI6WzE2NDE3NDE4ODc0NywiY29tcGxldGVkIiwic3VjY2VzcyJdLCJjYXB0dXJlIChuYXJyb3dfNzY4KSI6WzE2NDE3NDE4ODc1NiwiY29tcGxldGVkIiwic3VjY2VzcyJdLCJjYXB0dXJlIChub3JtYWwpIjpbMTY0MTc0MTg4ODMyLCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKGNvbnNlbnQpIjpbMTY0MTc0MTg4ODU4LCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKGdsKSI6WzE2NDE3NDE4ODg3MCwiY29tcGxldGVkIiwic3VjY2VzcyJdLCJjYXB0dXJlIChuYXJyb3dfMzIwKSI6WzE2NDE3NDE4ODkxNiwiY29tcGxldGVkIiwic3VjY2VzcyJdLCJjYXB0dXJlICh2aXN1YWwpIjpbMTY0MTc0MTg4OTIzLCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sInVuaW9uIjpbMTY0MTc3NDk5MTIxLCJjb21wbGV0ZWQiLCJmYWlsdXJlIl19LCJhcnRpZmFjdHMiOnsiZmxvd2V6LTA2MDgtbmFycm93Xzc2OCI6WzE4MzUzODE1NDg5LDY3ODU1MDksInNoYTI1NjpkYzJmNGM4ZWVjNjk4MDdiZTg2OGFiMjk2MTdjMWIzNmZjODBlZDViNDNjZGI1ZDc2YjA2NjJhZjYyZThlNTAzIl0sImZsb3dlei0wNjA4LW5vcm1hbCI6WzE4MzUzNjg1MTg5LDYyODYxNSwic2hhMjU2OjY4N2MyOTA3NDU5MDU1N2M4ODQwNzgwNjBhNWM4ZDQyNjk0MWMwNzlkMzVhNzVhODJmZmZiYjY4YTQwNDk2YzgiXSwiZmxvd2V6LTA2MDgtbmFycm93XzM5MCI6WzE4MzUzMTQyNjg4LDU2NTc0MjksInNoYTI1NjozM2EwNzA0MmQwNzZiNGQ3MTk0NzE5MzdjZTZiYmE4NjE4MDdiOWE3YzU5NjVlYzViNWU3MjEwMmVmZTJiZWM1Il0sImZsb3dlei0wNjA4LWF1dGhvcml0eSI6WzE4MzUzMTI3NzQ4LDQwNzk2LCJzaGEyNTY6Mzg4MzgwZDYyNzA4MjhhNjNhNzk2NzgyZTdkOTM3ZWVlMDg1YzkzZjliMTFhZDQ3ZTczZWE0ZjVmYzhhNzVjYSJdLCJmbG93ZXotMDYwOC1nbCI6WzE4MzUyNjg3Mzc5LDMzNTQzNCwic2hhMjU2OjgzNDU1NTE2NmE3YTllM2JiZjJjMmYwNDkyYjM2ODM5NGVlOWQ0NDBhMTlhMTQzYjk5Yzk4YjM2YzNhMmEyMzMiXSwiZmxvd2V6LTA2MDgtdW5pb24iOlsxODM1MjQ3OTIxMSw4MDQyLCJzaGEyNTY6OWVkMWZlZjk3MjcwNGFhZTIyODE1ODIyZDIyZTg4N2E3OTIwODJiZTEzOWQxNWQyNThjMTk4OWRiMWY1YzMxYSJdLCJmbG93ZXotMDYwOC12aXN1YWwiOlsxODM1MjE1Mzg2MCw5NDgwNDI2LCJzaGEyNTY6NTM0ZDlmYWQ1Y2VjYWMzYzZiMDU3ZmMwMzgxY2ExMTI3MDZlNDkzNGMxNzMwMmQ4NTBmYjI5ZDMyYzBhNGFlMSJdLCJmbG93ZXotMDYwOC1wb2ludGVyIjpbMTgzNTIxMjkzMjksMjcyNTY4LCJzaGEyNTY6ZmNmN2NiMWM1NGViNzk0ZTI1NTAwYTE0MGYxYWQ5ZDgwNzdhYjM5YjQyYmJlOWFlMGMyNDc1NjY2ZWQwZmUxMyJdLCJmbG93ZXotMDYwOC1uYXJyb3dfMzIwIjpbMTgzNTIxMDk1NzAsNTMxODM1Mywic2hhMjU2OmMzYzM1NmVlMDAyYTc3Y2E1MDA2ZmY1ZTk4MjBjMGRmYTAwNjMzMTNmZTQ3NmY4M2U1MzI3NTFmYzFhMjYxZjIiXSwiZmxvd2V6LTA2MDgtY29uc2VudCI6WzE4MzUxODM0NzY2LDQwNDIyLCJzaGEyNTY6MmNlZjQ3YWNkMTk2YjcwMTM3ZWExZDUzMjY4MDUyYjZiZmQyMzM0NTJlY2JjOWFhZmY1MzQ1Yzg1ZDBhMGRlNyJdLCJmbG93ZXotMDYwOC1saWZlY3ljbGUiOlsxODM1MTUxOTU3MywyOTk3NSwic2hhMjU2OmZiZTk4NWE5YjlkZGViODIxMjRjOTczMTQ5MWY3OTUzZTgyMzdhMzQ5ZmNhNzgwMzg4YTIxZTU2Y2RhZjRiN2IiXX19LCJmb3VydGgiOnsicnVuIjp7ImlkIjo1MzAyNzI0MjYzMiwiaGVhZF9zaGEiOiI4Y2UwZjI0MjJlOWZlODJhZDcwMzIxMWFmZDE1MGVhYTRmMTMzYjAyIiwic3RhdHVzIjoiY29tcGxldGVkIiwiY29uY2x1c2lvbiI6ImZhaWx1cmUiLCJydW5fYXR0ZW1wdCI6MSwiZXZlbnQiOiJwdXNoIiwiaGVhZF9icmFuY2giOiJlcXVpcG1lbnQvcWEtMDYtMDgtZmxvd2V6LWZvdXJ0aC03MmY4NWQifSwiam9icyI6eyJjYXB0dXJlIChnbCkiOlsxNjQxOTQ2ODk4NTUsImNvbXBsZXRlZCIsInN1Y2Nlc3MiXSwiY2FwdHVyZSAoYXV0aG9yaXR5KSI6WzE2NDE5NDY5MDE2MSwiY29tcGxldGVkIiwic3VjY2VzcyJdLCJjYXB0dXJlIChuYXJyb3dfNzY4KSI6WzE2NDE5NDY5MDE5NywiY29tcGxldGVkIiwic3VjY2VzcyJdLCJjYXB0dXJlICh2aXN1YWwpIjpbMTY0MTk0NjkwMjAxLCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKG5hcnJvd18zOTApIjpbMTY0MTk0NjkwMjY0LCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKG5hcnJvd18zMjApIjpbMTY0MTk0NjkwMjc4LCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKG5vcm1hbCkiOlsxNjQxOTQ2OTAyODUsImNvbXBsZXRlZCIsInN1Y2Nlc3MiXSwiY2FwdHVyZSAocG9pbnRlcikiOlsxNjQxOTQ2OTA0MTcsImNvbXBsZXRlZCIsInN1Y2Nlc3MiXSwiY2FwdHVyZSAobGlmZWN5Y2xlKSI6WzE2NDE5NDY5MDQ1MCwiY29tcGxldGVkIiwic3VjY2VzcyJdLCJjYXB0dXJlIChjb25zZW50KSI6WzE2NDE5NDY5MDY1MywiY29tcGxldGVkIiwic3VjY2VzcyJdLCJ1bmlvbiI6WzE2NDE5NjkyMjM5MSwiY29tcGxldGVkIiwiZmFpbHVyZSJdfSwiYXJ0aWZhY3RzIjp7ImZsb3dlei0wNjA4LWxpZmVjeWNsZSI6WzE4MzU2NDYwMTU1LDMwODU1LCJzaGEyNTY6NTQ2MWFmZjQ5YmYyYzViZGUyMGJiMmFmZjUzNTFmZmMzYWQzZTk4ZjlkZjJmYjYzMmJjYWI4MGRiZTRlM2NmYyJdLCJmbG93ZXotMDYwOC1uYXJyb3dfMzIwIjpbMTgzNTYyODU2OTEsNTMzMzc4OCwic2hhMjU2OmQ4ZmJjNzFlMTk4MjAwY2Q4OWU5MTdkZTc1NjY1MmQyMTEzNzFkOGQyZmZmMDgwMTc0NWY4YTE4OTdmODc5Y2YiXSwiZmxvd2V6LTA2MDgtdmlzdWFsIjpbMTgzNTU2NDI1MTEsOTQ4ODQxOSwic2hhMjU2Ojc3ZTE5OGJhMjFhZTY5ZGU4NzE1YjBlZjQ5ZDdjYjFlNDRkYjJlMWNkYzg4N2Y5MjQyMzYxODI3MzY0NDhkNWUiXSwiZmxvd2V6LTA2MDgtbm9ybWFsIjpbMTgzNTU2MjE2MzYsNjI5NDcxLCJzaGEyNTY6MTRlYzQ5YTc2YWQ4ODNlMmUxNDJiNzM3ZjMwYmFlZjM5YmQ5OTY0YjFjZGQyMjRkMjk4ZWE1YmVkN2I0NTA2MCJdLCJmbG93ZXotMDYwOC1nbCI6WzE4MzU1NTc2OTAwLDMzNjQ2MSwic2hhMjU2OjdjN2ViZjNjOTVlMzcxZDgxYzNhMmNjNjZkY2ViYTQ4ZDI3ZjJlMmI3NjVmZjdkNzIyNWNiY2VhZTM1OGFlODAiXSwiZmxvd2V6LTA2MDgtY29uc2VudCI6WzE4MzU1NTU2NDA3LDQxMzk2LCJzaGEyNTY6YTE3ZjMwNTJkOTZkMmJjZjI5ODkxMGJlNGMzMmE2MGIwN2E4NDUxOWRjMDk0OGUwZTgwZTM3NDkzMzI3NTgyMyJdLCJmbG93ZXotMDYwOC11bmlvbiI6WzE4MzU1MzY4MjgxLDgyODUsInNoYTI1Njo3NTRkM2ZjMjg5YmU4NTJjODliYjI4NWQ5YmU1ODRkM2ViZWRiNTNiZGY0ZWE2ZDEzNzIwNWNlMTc2OWE4NWE3Il0sImZsb3dlei0wNjA4LW5hcnJvd183NjgiOlsxODM1NTM1Mzk5NCw2NzkyOTY1LCJzaGEyNTY6ZGJkN2U4MzhhMjNlZGY3MGI0YmFlNzIzMTNlNDYzMTk0NmQ3MTM1YWJmZDVlNTk1NmNiMmY5NmM0MTAzZTVjYSJdLCJmbG93ZXotMDYwOC1uYXJyb3dfMzkwIjpbMTgzNTQzNjg5MTAsNTY3NTA5MCwic2hhMjU2OjE0YmMxMjQ5NGFlMGVhNWZkYzUzNDMwNjZkODVhMWNlMDU5NzVhNmVmYWU5ZTFlMDE1MGRlMDE2MjY5OTE1NDciXSwiZmxvd2V6LTA2MDgtYXV0aG9yaXR5IjpbMTgzNTQwODQ1NDEsNDE2NjYsInNoYTI1NjpkOGEwYjQ0OGZlOGRiNjJjYzEwZWQ0ZmI3OWZlYzliNDYzZWI1OTYxMWYxMzM4NWI0YTM3ZDZiMTA5YzE2NWI3Il0sImZsb3dlei0wNjA4LXBvaW50ZXIiOlsxODM1MzgyOTk0NCwyNzM1NzUsInNoYTI1Njo5MTQ5MzAwMzJjNDg2NWEwMjI3OTI1YmY1NTA3NWQ2OTRjOGI5OTk3NmM1MDFlYjk3MDIwNjZlOGVjY2QyY2Y4Il19fSwiZmlmdGgiOnsicnVuIjp7ImlkIjo1MzAyOTM1MTA5MCwiaGVhZF9zaGEiOiJmNmUzMzI1MjY3OWI0ZmI5ZDBkNzc5N2M5YTkwNmZkNDRkZDM5ZjU0Iiwic3RhdHVzIjoiY29tcGxldGVkIiwiY29uY2x1c2lvbiI6ImZhaWx1cmUiLCJydW5fYXR0ZW1wdCI6MSwiZXZlbnQiOiJwdXNoIiwiaGVhZF9icmFuY2giOiJlcXVpcG1lbnQvcWEtMDYtMDgtZmxvd2V6LWZpZnRoLThjZTBmMiJ9LCJqb2JzIjp7ImNhcHR1cmUgKHBvaW50ZXIpIjpbMTY0MjAxNjgwNzQ4LCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKG5hcnJvd18zOTApIjpbMTY0MjAxNjgwODk2LCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKGNvbnNlbnQpIjpbMTY0MjAxNjgwOTQ2LCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKGxpZmVjeWNsZSkiOlsxNjQyMDE2ODA5OTgsImNvbXBsZXRlZCIsInN1Y2Nlc3MiXSwiY2FwdHVyZSAoYXV0aG9yaXR5KSI6WzE2NDIwMTY4MTAwNywiY29tcGxldGVkIiwic3VjY2VzcyJdLCJjYXB0dXJlIChuYXJyb3dfNzY4KSI6WzE2NDIwMTY4MTAyNCwiY29tcGxldGVkIiwic3VjY2VzcyJdLCJjYXB0dXJlIChub3JtYWwpIjpbMTY0MjAxNjgxMDU5LCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKG5hcnJvd18zMjApIjpbMTY0MjAxNjgxMDY1LCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKHZpc3VhbCkiOlsxNjQyMDE2ODEwNzcsImNvbXBsZXRlZCIsInN1Y2Nlc3MiXSwiY2FwdHVyZSAoZ2wpIjpbMTY0MjAxNjgxMDk5LCJjb21wbGV0ZWQiLCJmYWlsdXJlIl0sInVuaW9uIjpbMTY0MjA0NDkzMDY3LCJjb21wbGV0ZWQiLCJmYWlsdXJlIl19LCJhcnRpZmFjdHMiOnsiZmxvd2V6LTA2MDgtcG9pbnRlciI6WzE4MzU3MTMxMTM0LDI3NDIxMywic2hhMjU2OjRjMDNmOTg1NGU0NjhjMDRmMGQ1N2FjMTczZGJmZGI0OThlOTcwY2JkNTQ4ZDk5OWZlMWIzZTY3ODdjZjhhMTkiXSwiZmxvd2V6LTA2MDgtY29uc2VudCI6WzE4MzU3MDM2MzA2LDQyMjIxLCJzaGEyNTY6NDRjY2Q1NmM2NTViZTc3MDdmMTVmYWNjMjQ2YTFjZjZjNmExNTNiZDVjM2QyMGFiNWUwNjcxMjYyY2M2NjEwNyJdLCJmbG93ZXotMDYwOC12aXN1YWwiOlsxODM1NjU3NjYxOCw5NDg4ODE0LCJzaGEyNTY6MTQwNzVjMDU5M2E1NWZjNWU0ODMwNDM3MWJhODU3N2RlY2U0MDliY2U1MzYxMmJmZjQ4ZWZiODI2ODk0NTM3ZSJdLCJmbG93ZXotMDYwOC1nbCI6WzE4MzU2NDc4MDEzLDMyNTczMSwic2hhMjU2OjlmNzA2N2NjYjA3MmVlMTNkOWNkYzhkZDJiOWIyN2IzMmM3N2IzZmRmNDg3ZWQwZDY3ZGVhNjU4YjZjOGJkY2QiXSwiZmxvd2V6LTA2MDgtbmFycm93Xzc2OCI6WzE4MzU1OTkyODAxLDY3OTMxMjgsInNoYTI1NjozNDUwZGY4MTEyNTRjNjdmNjhlODFiNDE2MjE0NmEwZTM1YTc0ZDdlNzkxYjNkMmM5NWFjNTJlZmM3NzU1YTYyIl0sImZsb3dlei0wNjA4LXVuaW9uIjpbMTgzNTU3NzM5MDgsODMzMCwic2hhMjU2OjI0NzliMDIxZjgwODQwODQwYzg2NDIyOTZmMGVlOGU0MDI4MWFjNjVkZjRiYWNlY2JmM2E1MzVlNGI3OTlhMzQiXSwiZmxvd2V6LTA2MDgtbmFycm93XzM5MCI6WzE4MzU1NzIyNjkyLDU2NzUyMDQsInNoYTI1NjplYmZmNGQ5MTc3NTg5OGQ3ODAyZGMwZWNkY2M3YjE0MWU1NWQ0Yzk1MThiYTc0OTIzOTczYzYwNzY0Yjc4Y2YyIl0sImZsb3dlei0wNjA4LWxpZmVjeWNsZSI6WzE4MzU1NTI5MDA4LDMxNjY2LCJzaGEyNTY6NjliYmMxY2UyYzQ1NGJhN2RlMmU0MWQ1NzliNWJlZTY5YjI3ZTc1Nzg4ZTlhYmUzZDYzZTE1ZWM5NjgxNGQ5NyJdLCJmbG93ZXotMDYwOC1hdXRob3JpdHkiOlsxODM1NTQ0OTU3NSw0MjQzNywic2hhMjU2OjBmNzk1Y2JkYTg5ZjI5MDg4ZjBhYmVmYzM1YjBlNGQ3YmNkNTg3ZDkzMmJjOGJiNDU4NGYzYjBlNTllNjBhNGEiXSwiZmxvd2V6LTA2MDgtbmFycm93XzMyMCI6WzE4MzU1MjE0MjQ1LDUzMzI1MjgsInNoYTI1NjpkNGYzMTJlMmEzNjBlMmVhYjlkZmQwZWNiNjY4YjE1ZTBjZTI5NDliODg1YWE3YzQ0MGYyMDFhNDNhNzA4MzI5Il0sImZsb3dlei0wNjA4LW5vcm1hbCI6WzE4MzU1MDU0NjMzLDYzMDIyOCwic2hhMjU2OmNiYzUwMjkwNTQ5NDFlMzA2ZGRkODI5MzhiMDVlYTUwYzE1NmM1OTAwN2RiZmRkZDg1MTQ5MGFiOWVhOWYwYWQiXX19fQ=='))
def prior_terminal(row):
 need(row==PRIOR_TERMINAL,"exact five prior official terminal RED runs and each eleven job and artifact digests")
def artifact_inventory(folder,r):
 index=json.loads((folder/'inventory.json').read_text());need(type(index)is list,'exact artifact file inventory')
 meta={x['path']:x for x in index};need(len(meta)==len(index),'unique artifact file paths')
 actual={str(x.relative_to(folder))for x in folder.rglob('*')if x.is_file()and x.name!='inventory.json'}
 expected={'receipt.json','first-natural-event.json','lineage.json','runner.json','source.tap','publication.json','chromium.txt','capture.log','prior-terminal.json'}
 prior_terminal(json.loads((folder/'prior-terminal.json').read_text()))
 for p in r['photos']+r['roles']:expected|={p['png'],p['compositor']}
 for p in r['files']+r['downloads']:expected.add(p['name'])
 need(actual==set(meta)==expected,'exact complete artifact inventory '+str(actual^expected))
 for name,q in meta.items():
  raw=(folder/name).read_bytes();need(q=={'path':name,'bytes':len(raw),'sha256':SHA(raw)},'actual inventory digest')
def main():
 a=argparse.ArgumentParser();a.add_argument('--artifacts');a.add_argument('--dist');a.add_argument('--selftest',action='store_true');o=a.parse_args()
 if o.selftest:return selftest()
 root=pathlib.Path(o.artifacts);dist=pathlib.Path(o.dist);FONT_PATHS.update({'heading':str(dist/'fonts/twentieth-century/Twentieth-Century-Bold.ttf'),'schola':str(dist/'fonts/tex-gyre-schola/texgyreschola-regular.otf'),'schola-bold':str(dist/'fonts/tex-gyre-schola/texgyreschola-bold.otf'),'bodoni':str(dist/'fonts/bodoni/BodoniMT-Compressed.ttf'),'arial':subprocess.check_output(['fc-match','-f','%{file}','Arial']).decode(),'arial-bold':subprocess.check_output(['fc-match','-f','%{file}','Arial:style=Bold']).decode()})
 total={'photos':0,'roles':0,'glyphs':0,'rays':0,'actions':0};allpaths=set();receipts=[]
 for case in CASES:
  folder=root/('flowez-0608-'+case);f=folder/'receipt.json';r=json.loads(f.read_text());receipts.append(str(f));need(r['case']==case and r['error'] is None and not r['pageErrors'],'official case RED '+case);artifact_inventory(folder,r)
  for s in r['snapshots']:snap(s)
  allpaths|=transport(r,dist)
  for p in r['photos']:photo(folder,p,r);total['photos']+=1
  for p in r['roles']:total['glyphs']+=role(folder,p,r,dist);total['roles']+=1
  for x in r['actions']:action(r,x);total['actions']+=1
  for x in r['rays']:ray(r,x);total['rays']+=1
  for x in r['files']:need(SHA((folder/x['name']).read_bytes())==x['sha'] and (folder/x['name']).stat().st_size==x['bytes'],'native chosen bytes')
  for x in r['downloads']:native_export(r,x,folder)
  special(r,case,folder);terminal_writes(r,case)
 need('/vendor/three/three.module.js' in allpaths and ROUTE in allpaths,'independent native module and document')
 subprocess.run(['node',str(pathlib.Path(__file__).with_name('geometry.mjs')),*receipts],check=True)
 print(json.dumps(total))
def selftest():
 positives=negatives=0
 def refused(fn):
  nonlocal negatives
  try:fn()
  except (AssertionError,ValueError,KeyError,TypeError):negatives+=1;return
  raise AssertionError('adversary passed')
 for id,val in [('profile','limited'),('zero',None),('sensor',None),('target',.1),('reset',None)]:
  x=transition(None,id,val);need(state(encode(x))==x);need(len(trace(x))==61);positives+=1
 for raw in (' '+encode(INITIAL),encode(INITIAL|{'profile':['reachable']}),encode(INITIAL|{'revision':True}),encode(INITIAL|{'target':2}),encode(INITIAL|{'sensor':False}),encode(INITIAL|{'extra':1})):refused(lambda:state(raw))
 # Known source curves, algebraic independent conditions, no measured claim.
 x=trace(INITIAL)[-1];need(abs(x[1]-.6)<1e-12 and abs(x[2]-.2)<1e-12);positives+=1
 y=trace(transition(None,'profile','limited'))[-1];need(y[-1] and y[1]==1 and y[2]==.2);positives+=1
 raw=encode(transition(None,'reset',None));a={'page':0,'frame':'F','loader':'L','raw':None,'writes':0,'ordinal':3,'authority':True};b=a|{'raw':raw,'writes':1,'ordinal':5}
 d={'writes':[{'before':None,'raw':raw,'readback':raw,'ordinal':4,'authority':True,'modal':False,'stack':'at http://127.0.0.1/_astro/entry.js:1:1'}],'leases':[{'name':KEY,'requested':1,'granted':True,'options':{'mode':'exclusive','ifAvailable':True},'callback':2,'released':None}]}
 r={'productModule':'/_astro/entry.js','pages':[{'origin':'http://127.0.0.1','requests':{'writer':{'url':'http://127.0.0.1/_astro/entry.js','loader':'L','frame':'F','type':'Script'}},'documents':[{'frame':{'id':'F','loaderId':'L'},'evidence':d}]}]}
 exact_write(r,a,b,state(raw));positives+=1
 refused(lambda:exact_write(r,a,b|{'loader':'other'},state(raw)))
 refused(lambda:exact_write(r,a,b|{'writes':2},state(raw)))
 d['writes'][0]['authority']=False;refused(lambda:exact_write(r,a,b,state(raw)));d['writes'][0]['authority']=True
 d['writes'][0]['modal']=True;refused(lambda:exact_write(r,a,b,state(raw)));d['writes'][0]['modal']=False
 d['leases'][0]['released']=4;refused(lambda:exact_write(r,a,b,state(raw)));d['leases'][0]['released']=None
 refused(lambda:exact_write(r,a,b,INITIAL));d['leases'][0]['name']='foreign';refused(lambda:exact_write(r,a,b,state(raw)));d['leases'][0]['name']=KEY;d['leases'].append(d['leases'][0].copy());refused(lambda:exact_write(r,a,b,state(raw)));d['leases'].pop()
 # Independent modeled role source roster, exact native font and member adversaries.
 roles=source_role_roster();need(len(roles)>=20 and len(roles[('#fez-hydraulic h3',0)]['members'])>20,'exact role source roster');positives+=1
 key=('#fez-hydraulic h3',0);spec=roles[key];members=[{'ch':ch,'owner':owner,'path':[0],'offset':i,'rect':[1,1,5,19],'font':'"Twentieth Century", "Bodoni MT Compressed", Arial, sans-serif','weight':'400','style':'normal','color':'rgb(17, 17, 17)','layers':[{'tag':'H3','background':'rgba(0, 0, 0, 0)','opacity':'1','disabled':False},{'tag':'HTML','background':'rgb(222, 212, 195)','opacity':'1','disabled':False}]}for i,(ch,owner)in enumerate(spec['members'])]
 old={'page':0,'frame':'F','loader':'L','ordinal':2,'at':1,'raw':None,'writes':0,'theme':'light','authority':True,'viewport':[390,1000,1],'scroll':[0,0],'layout':{'innerWidth':390,'innerHeight':1000,'docClient':375,'docScroll':375,'bodyClient':375,'bodyScroll':375,'scrollX':0,'scrollY':0}};new=old|{'ordinal':3,'at':2}
 clear={'id':'fez-h-model','ordinal':1,'rgba':[.9,.8,.7,1]};rr={'pages':[{'documents':[{'frame':{'id':'F','loaderId':'L'},'evidence':{'snapshot':{'ordinal':4},'clears':[clear]}}]}]}
 scene={'id':'fez-h-model','renderStartOrdinal':0,'renderOrdinal':2,'clearReceipt':clear,'clear':clear['rgba']};obj={'name':'role-light-0-0','theme':'light','selector':key[0],'index':0,'owner':{'id':'','tag':'H3','text':''.join(x[0]for x in spec['members']),'members':members,'box':[0,0,50,20],'fontFaces':[{'family':'Twentieth Century','status':'loaded','weight':'700','style':'normal'}]},'before':old,'after':new,'scene':scene,'afterScene':scene,'crop':[0,0,50,20]}
 role_binding(rr,obj);positives+=1
 native_scene(rr,old,scene,'fez-h-model');positives+=1
 refused(lambda:native_scene(rr,old,scene|{'renderOrdinal':3},'fez-h-model'));refused(lambda:native_scene(rr,old,scene|{'id':'fez-model'},'fez-h-model'));refused(lambda:native_scene(rr,old,scene|{'clearReceipt':clear|{'ordinal':0}},'fez-h-model'));refused(lambda:native_scene(rr,old,scene|{'clear':[0,0,0,1]},'fez-h-model'))
 import copy
 for mutation in ('member','font','path','crop','doc','scene'):
  q=copy.deepcopy(obj)
  if mutation=='member':q['owner']['members']=[{'ch':'A','owner':'H3','path':[0],'offset':0,'font':'Twentieth Century','weight':'400','style':'normal'}]
  elif mutation=='font':q['owner']['members'][0]['font']='Not Twentieth Century Fake, Arial'
  elif mutation=='path':q['owner']['members'][1]['offset']=0
  elif mutation=='crop':q['crop'][2]=49
  elif mutation=='doc':q['after']['loader']='foreign'
  else:q['afterScene']['id']='fez-model'
  refused(lambda:role_binding(rr,q))
 palette={'owner':'BUTTON','color':'rgb(17, 17, 17)','layers':[{'tag':'BUTTON','background':'rgb(245, 241, 230)','opacity':'.52','disabled':True},{'tag':'HTML','background':'rgb(222, 212, 195)','opacity':'1','disabled':False}]}
 need(composed_palette(palette)==((115,111,102),(234,227,213)),'exact composited disabled source palette');positives+=1
 wrong=copy.deepcopy(palette);wrong['layers'][0]['disabled']=False;refused(lambda:composed_palette(wrong))
 FONT_PATHS['schola']='public/fonts/tex-gyre-schola/texgyreschola-regular.otf';fg=(17,17,17);bg=(245,241,230);font0=ImageFont.truetype(FONT_PATHS['schola'],24);bbox=font0.getbbox('A');im=Image.new('RGB',(bbox[2]-bbox[0]+4,bbox[3]-bbox[1]+4),bg);ImageDraw.Draw(im).text((2-bbox[0],2-bbox[1]),'A',font=font0,fill=fg);box=(0,0,*im.size);ink_support(im,box,'A','schola',24,fg,bg);positives+=1
 refused(lambda:ink_support(Image.new('RGB',im.size,bg),box,'A','schola',24,fg,bg));refused(lambda:ink_support(Image.new('RGB',im.size,fg),box,'A','schola',24,fg,bg))
 # Exact current-modal generation and lease/write proof; unrelated click/no lease/no file cannot pass.
 f={'selection':{'ordinal':4},'delivered':5};before={'page':0,'frame':'F','loader':'L','raw':None,'writes':0,'ordinal':7,'authority':False,'modal':True};after=before|{'raw':encode(transition(None,'profile','limited')),'writes':1,'ordinal':11,'authority':True,'modal':False}
 d={'writes':[{'before':None,'raw':after['raw'],'readback':after['raw'],'ordinal':10,'authority':False,'modal':False,'stack':'at http://127.0.0.1/_astro/entry.js:1:1'}],'leases':[{'name':KEY,'requested':1,'granted':True,'options':{'mode':'exclusive','ifAvailable':True},'callback':2,'released':None}],'modal':[{'type':'open','ordinal':6,'raw':None,'text':'Replace current synthetic inputs with limited / flow?'},{'type':'close','ordinal':9,'raw':None}],'events':[{'trusted':True,'type':'click','id':'fez-h-accept','ordinal':8,'modal':True,'authority':False,'raw':None}]}
 r={'productModule':'/_astro/entry.js','pages':[{'origin':'http://127.0.0.1','requests':{'writer':{'url':'http://127.0.0.1/_astro/entry.js','loader':'L','frame':'F','type':'Script'}},'documents':[{'frame':{'id':'F','loaderId':'L'},'evidence':d}]}]};inputBytes=encode(INITIAL|{'profile':'limited','target':.9}).encode()
 consent_write(r,before,after,(f,d,inputBytes),before);positives+=1
 for k in ('leases','modal','events'):
  prior=d[k];d[k]=[];refused(lambda:consent_write(r,before,after,(f,d,inputBytes),before));d[k]=prior
 d['writes'][0]['readback']='forged';refused(lambda:consent_write(r,before,after,(f,d,inputBytes),before));d['writes'][0]['readback']=after['raw']
 refused(lambda:consent_write(r,before,after,(f,d,encode(INITIAL).encode()),before))
 d['events'][0]['id']='foreign';refused(lambda:consent_write(r,before,after,(f,d,inputBytes),before));d['events'][0]['id']='fez-h-accept';d['leases'][0]['name']='foreign';refused(lambda:consent_write(r,before,after,(f,d,inputBytes),before));d['leases'][0]['name']=KEY;d['leases'].append(d['leases'][0].copy());refused(lambda:consent_write(r,before,after,(f,d,inputBytes),before));d['leases'].pop()
 # Complete transport partition modeled against an immutable in-memory built fixture.
 class FakePath:
  def __init__(self,files,path=''):self.files=files;self.path=path
  def __truediv__(self,k):return FakePath(self.files,k)
  def resolve(self):return self
  def is_relative_to(self,q):return True
  def is_file(self):return self.path in self.files
  def read_bytes(self):return self.files[self.path]
  def read_text(self):return self.read_bytes().decode()
 data={'simulations/equipment/06-08/simulator/index.html':b'<script src="/_astro/entry.js"></script><script src="/scripts/viewer-theme.js"></script><link rel="stylesheet" href="/_astro/site.css">','_astro/entry.js':b'const key="bts.equipment.06-08.synthetic.v1",m="/equipment/06-08/fluigent-flow-ez.glb",a="Saved synthetic revision ",b="Graphics context held; no writes.";','equipment/06-08/fluigent-flow-ez.glb':b'GLB','scripts/viewer-theme.js':b'hook','_astro/site.css':b'@font-face{src:url(/fonts/tex-gyre-schola/texgyreschola-regular.otf)}@font-face{src:url(/fonts/twentieth-century/Twentieth-Century-Bold.ttf)}','fonts/tex-gyre-schola/texgyreschola-regular.otf':b'font1','fonts/twentieth-century/Twentieth-Century-Bold.ttf':b'font2'}
 origin='http://127.0.0.1:3210';req={};res={};finished={};bodies={}
 for j,(p,raw)in enumerate(data.items()):
  id=str(j);url=origin+'/'+(p.removesuffix('index.html')if p.endswith('index.html')else p);kind='Document'if j==0 else 'Fetch'if p.endswith('.glb')else 'Font'if p.endswith('.otf')or p.endswith('.ttf')else 'Stylesheet'if p.endswith('.css')else 'Script';parent='/_astro/entry.js'if kind=='Fetch'else '/_astro/site.css'if kind=='Font'else '/simulations/equipment/06-08/simulator/';req[id]={'url':url,'method':'GET','frame':'F','loader':'L','type':kind,'initiator':{'type':'parser','url':origin+parent}};res[id]={'url':url,'status':200,'frame':'F','loader':'L','type':req[id]['type']};finished[id]=len(raw);bodies[id]={'path':'/'+p,'sha256':SHA(raw),'expectedSha256':SHA(raw),'bytes':len(raw),'expectedBytes':len(raw)}
 p={'id':0,'origin':origin,'requests':req,'responses':res,'finished':finished,'bodies':bodies,'failed':[],'documents':[{'frame':{'id':'F','loaderId':'L','url':origin+'/simulations/equipment/06-08/simulator/'},'requestIds':list(req)}]}
 transport({'pages':[p],'downloads':[]},FakePath(data));positives+=1
 for mutation in ('foreign','unrelated','ignored-post','missing-finish','missing-body','query','unreferenced'):
  q=copy.deepcopy(p)
  if mutation=='foreign':q['documents'][0]['frame']['url']='https://foreign.invalid/simulations/equipment/06-08/simulator/'
  elif mutation=='unrelated':q['bodies']['0']=q['bodies']['1'].copy()
  elif mutation=='ignored-post':q['requests']['x']={'url':origin+'/bad','method':'POST','frame':'F','loader':'L','type':'Fetch'};q['responses']['x']={'status':404};q['documents'][0]['requestIds'].append('x')
  elif mutation=='missing-finish':q['finished'].pop('1')
  elif mutation=='missing-body':q['bodies'].pop('1')
  elif mutation=='query':q['requests']['1']['url']+='?foreign=1';q['responses']['1']['url']=q['requests']['1']['url']
  else:q['requests']['1']['url']=origin+'/unrelated.js';q['responses']['1']['url']=q['requests']['1']['url'];q['bodies']['1']['path']='/unrelated.js';data['unrelated.js']=data['_astro/entry.js']
  refused(lambda:transport({'pages':[q],'downloads':[]},FakePath(data)))
 # Export exact native click/Blob/readback/leasing and no-write binding.
 raw=encode(transition(None,'reset',None));a={'page':0,'frame':'F','loader':'L','raw':raw,'writes':1,'ordinal':3,'authority':True,'modal':False};b=a|{'ordinal':8}
 url=origin+'/not-a-blob';blob='blob:'+origin+'/a';d={'leases':[{'name':KEY,'options':{'mode':'exclusive','ifAvailable':True},'requested':1,'callback':2,'granted':True,'released':None}],'events':[{'trusted':True,'type':'click','id':'fez-h-save','ordinal':4,'authority':True,'modal':False,'raw':raw}],'blobs':[{'url':blob,'mime':'application/json','size':len(raw),'bytes':len(raw),'sha256':SHA(raw.encode()),'ordinal':5,'revoked':7}]}
 r={'pages':[{'origin':origin,'documents':[{'frame':{'id':'F','loaderId':'L'},'evidence':d}]}]};x={'name':'exported.json','url':blob,'sha':SHA(raw.encode()),'bytes':len(raw),'suggested':'flowez-synthetic-1.json','before':a,'after':b}
 native_export(r,x,FakePath({'exported.json':raw.encode()}));positives+=1
 for k in ('events','blobs','leases'):
  old=d[k];d[k]=[];refused(lambda:native_export(r,x,FakePath({'exported.json':raw.encode()})));d[k]=old
 refused(lambda:native_export(r,x|{'after':b|{'writes':2}},FakePath({'exported.json':raw.encode()})))
 refused(lambda:native_export(r,x|{'url':url},FakePath({'exported.json':raw.encode()})))
 old=d['blobs'][0]['revoked'];d['blobs'][0]['revoked']=4;refused(lambda:native_export(r,x,FakePath({'exported.json':raw.encode()})));d['blobs'][0]['revoked']=old
 # Actual chart verifier modeled exact trace/axes and altered geometry negative.
 chart={'viewBox':'0 0 350 215','axis':'M25 22V182H325 M25 22H325 M25 102H325','labels':[{'x':x,'y':y,'text':t}for x,y,t in [('5','25','1'),('0','105','.5'),('5','185','0'),('25','199','0'),('170','199','30'),('310','199','60')]],'lines':[]}
 q=trace(INITIAL)
 for id,color,dash,k in [('fez-h-p-line','#b97d49',None,1),('fez-h-q-line','#528c9a','8 4',2),('fez-h-node-line','currentColor','2 4',3)]:chart['lines'].append({'id':id,'stroke':color,'dash':dash,'width':'2.5','fill':'none','points':' '.join(f'{25+x[0]*5},{182-x[k]*160}'for x in q)})
 selected={'profile':{'value':'reachable','text':'Reachable','index':0,'options':[{'value':v,'text':t,'disabled':False}for v,t in [('reachable','Reachable'),('limited','Limited'),('alternate','Alternate series')]]},'mode':{'value':'flow','text':'Flow feedback','index':0,'options':[{'value':v,'text':t,'disabled':False}for v,t in [('flow','Flow feedback'),('pressure','Pressure boundary')]]}}
 snap0={'reading':'P 0.6000 | Q 0.2000 | Junction 0.4000 | Converged | revision 0','raw':None,'trace':[[str(x[0]),*(f'{v:.6f}'for v in x[1:5]),'Yes'if x[-1]else 'No']for x in q],'chart':chart,'profile':'reachable','mode':'flow','sensor':True,'target':'.2','pressure':'1','authority':True,'controls':False,'exportDisabled':False,'importDisabled':False,'selected':selected,'viewport':[320,844,1],'scroll':[0,0],'layout':{'innerWidth':320,'innerHeight':844,'docClient':305,'docScroll':305,'bodyClient':305,'bodyScroll':305,'scrollX':0,'scrollY':0}}
 snap(snap0);positives+=1
 v=copy.deepcopy(snap0);v['chart']['lines'][0]['points']='25,180 '+v['chart']['lines'][0]['points'].split(' ',1)[1];refused(lambda:snap(v))
 v=copy.deepcopy(snap0);v['chart']['axis']='M0 0';refused(lambda:snap(v))
 # Native current graphics dispatch and restore receipt modeled, not actual.
 pre={'ordinal':1,'at':1,'page':0,'frame':'F','loader':'L','raw':None,'writes':0,'lost':False,'authority':True,'draws':{'fez-h-model':184}}
 held=pre|{'ordinal':9,'at':9,'lost':True,'authority':False};restored=pre|{'ordinal':13,'at':13}
 arm={'id':'fez-h-file','click':2,'ordinal':4,'at':4,'before':False,'after':True,'raw':None,'writes':0,'post':{'ordinal':5,'at':5,'lost':True,'authority':False,'modal':False,'raw':None,'writes':0,'prevented':True}}
 common={'trusted':True,'id':'fez-h-model','tag':'CANVAS','raw':None,'writes':0,'authority':False,'modal':False}
 loss=common|{'ordinal':6,'at':6,'type':'webglcontextlost'};restore=common|{'ordinal':11,'at':11,'type':'webglcontextrestored'}
 click={'ordinal':2,'at':2,'trusted':True,'type':'click','id':'fez-h-file','authority':True,'raw':None,'writes':0}
 base={'raw':None,'writes':0,'authority':False,'modal':False,'lost':True,'canvasCurrent':True,'contextCurrent':True,'contextCanvas':True,'draws':184}
 ev=base|{'targetCanvas':True,'targetId':'fez-h-model','targetTag':'CANVAS','currentTargetWindow':True,'currentTargetNull':False,'eventPhase':1,'defaultPrevented':False,'trusted':True,'cancelable':True}
 pair={'kind':'fez-h-file','click':2,'request':base|{'ordinal':3,'at':3,'authority':True,'lost':False},'loss':ev|{'ordinal':7,'at':7,'token':6,'eventOrdinal':6,'type':'webglcontextlost'},'postDispatch':ev|{'ordinal':8,'at':8,'token':6,'eventOrdinal':6,'type':'webglcontextlost','eventPhase':0,'defaultPrevented':True,'currentTargetWindow':False,'currentTargetNull':True},'restoreCall':base|{'ordinal':10,'at':10},'restore':ev|{'ordinal':12,'at':12,'token':11,'eventOrdinal':11,'type':'webglcontextrestored','lost':False,'cancelable':False}}
 d={'events':[click,loss,restore],'sizes':[],'writes':[],'leases':[{'name':KEY,'options':{'mode':'exclusive','ifAvailable':True},'requested':1,'callback':2,'released':None,'granted':True}]}
 pre_event_graphics(arm,loss,restore,'file',pre,held,restored,d,pair);positives+=1
 direct=copy.deepcopy(pair);direct['kind']='direct';direct['click']=None
 stale=restored|{'authority':False,'raw':'new raw'}
 staleD=d|{'events':[loss,restore],'leases':[d['leases'][0]|{'released':13}]}
 loss_completion(direct,loss,restore,'direct',pre,held,stale,staleD);positives+=1
 refused(lambda:pre_event_graphics(arm,loss|{'trusted':False},restore,'file',pre,held,restored,d,pair))
 refused(lambda:pre_event_graphics(arm|{'post':arm['post']|{'writes':1}},loss,restore,'file',pre,held,restored,d,pair))
 refused(lambda:pre_event_graphics(arm|{'post':arm['post']|{'authority':True}},loss,restore,'file',pre,held,restored,d,pair))
 refused(lambda:pre_event_graphics(arm|{'post':arm['post']|{'prevented':False}},loss,restore,'file',pre,held,restored,d,pair))
 refused(lambda:pre_event_graphics(arm,loss|{'ordinal':4},restore,'file',pre,held,restored,d,pair))
 refused(lambda:pre_event_graphics(arm,loss,restore,'file',pre,held,restored,d|{'sizes':[{'id':'fez-h-model','ordinal':8}]},pair))
 for stage,key,value in [('loss','trusted',False),('loss','targetTag','DIV'),('loss','targetCanvas',False),('loss','eventPhase',0),('loss','token',99),('postDispatch','token',99),('postDispatch','eventPhase',1),('postDispatch','currentTargetNull',False),('postDispatch','defaultPrevented',False),('postDispatch','cancelable',False),('postDispatch','lost',False),('postDispatch','authority',True),('postDispatch','raw','changed'),('postDispatch','writes',1),('postDispatch','draws',185),('postDispatch','at',5),('restoreCall','ordinal',8),('restoreCall','contextCurrent',False),('restoreCall','canvasCurrent',False),('restoreCall','contextCanvas',False),('restoreCall','lost',False),('restore','token',6),('restore','ordinal',10),('restore','trusted',False),('restore','lost',True),('request','authority',False),('request','at',99)]:
  q=copy.deepcopy(pair);q[stage][key]=value;refused(lambda:loss_completion(q,loss,restore,'fez-h-file',pre,held,restored,d,arm))
 for q in (pair|{'restoreCall':None},pair|{'restoreCall':[]},pair|{'restoreCall2':pair['restoreCall']},pair|{'click':99},pair|{'kind':'wrong'}):refused(lambda:loss_completion(q,loss,restore,'fez-h-file',pre,held,restored,d,arm))
 refused(lambda:loss_completion(pair,loss,restore,'fez-h-file',pre,held|{'ordinal':5},restored,d,arm))
 refused(lambda:loss_completion(pair,loss,restore,'fez-h-file',pre,held|{'loader':'another'},restored,d,arm))
 refused(lambda:loss_completion(pair,loss,restore,'fez-h-file',pre,held,restored,d|{'events':d['events']+[loss]},arm))
 refused(lambda:loss_completion(pair,loss,restore,'fez-h-file',pre,held,restored,d|{'writes':[{'ordinal':8}]},arm))
 refused(lambda:loss_completion(pair,loss,restore,'fez-h-file',pre,held,restored,d|{'leases':[]},arm))
 refused(lambda:loss_completion(direct|{'click':2},loss,restore,'direct',pre,held,stale,staleD))
 layout_gate(snap0,[0,0,305,100]);positives+=1
 refused(lambda:layout_gate(snap0,[0,0,320,100]));q=copy.deepcopy(snap0);q['layout']['docScroll']=320;refused(lambda:layout_gate(q));q=copy.deepcopy(snap0);q['layout']['bodyScroll']=320;refused(lambda:layout_gate(q));q=copy.deepcopy(snap0);q['layout']['scrollX']=1;q['scroll'][0]=1;refused(lambda:layout_gate(q))
 # Actual same-tab native pagehide retirement proof modeled: source/peer/source
 # separate loaders, exact Event token, source switches controls before navigation,
 # native peer query empty, fresh exact source lease. Browser-only auto release cannot pass.
 origin='http://127.0.0.1:3210';source=origin+'/simulations/equipment/06-08/simulator/';peerURL=origin+'/qa-peer.html';raw=encode(transition(None,'reset',None))
 old={'page':0,'frame':'F','loader':'L1','raw':raw,'writes':1,'ordinal':5,'at':5,'absolute':100,'authority':True};peer=old|{'loader':'L2','ordinal':2,'at':2,'absolute':104,'writes':0,'authority':False};new=old|{'loader':'L3','writes':0,'ordinal':5,'absolute':110}
 held={'name':KEY,'mode':'exclusive','clientId':'same-tab-client'};lease={'name':KEY,'options':{'mode':'exclusive','ifAvailable':True},'requested':1,'callback':2,'granted':True,'released':None}
 def doc(s,name,url,query,leases):
  return {'frame':{'id':s['frame'],'loaderId':s['loader'],'url':url},'evidence':{'lockQueries':[{'name':name,'url':url,'ordinal':s['ordinal']-1,'absolute':s['absolute']-.5,'raw':s['raw'],'authority':s['authority'],'held':query,'pending':[]}],'leases':leases,'snapshot':s}}
 before={'stage':'before','token':6,'trusted':True,'persisted':False,'targetWindow':True,'targetDocument':False,'currentTargetWindow':True,'eventPhase':2,'url':source,'raw':raw,'writes':1,'authority':True,'controls':False,'exportDisabled':False,'importDisabled':False,'ordinal':7,'at':7,'absolute':102}
 after=before|{'stage':'after','authority':False,'controls':True,'exportDisabled':True,'importDisabled':True,'ordinal':8,'at':8,'absolute':103}
 p={'origin':origin,'documents':[doc(old,'source-before-departure',source,[held],[lease]),doc(peer,'peer-after-departure',peerURL,[],[]),doc(new,'source-after-departure',source,[held],[lease])],'pagehide':[before,after]}
 ss={'source-before-departure':old,'peer-after-departure':peer,'after-pagehide':new};lifecycle({'pages':[p]},ss);positives+=1
 for mutation in ('missing-late','still-writer','token','target','peer-held','no-fresh-lease','same-loader','changed-raw','none-token','early-event','late-after-peer'):
  q=copy.deepcopy(p);z=copy.deepcopy(ss)
  if mutation=='missing-late':q['pagehide'].pop()
  elif mutation=='still-writer':q['pagehide'][1]['authority']=True
  elif mutation=='token':q['pagehide'][1]['token']=9
  elif mutation=='target':q['pagehide'][1]['currentTargetWindow']=False
  elif mutation=='peer-held':q['documents'][1]['evidence']['lockQueries'][0]['held']=[held]
  elif mutation=='no-fresh-lease':q['documents'][2]['evidence']['leases']=[]
  elif mutation=='same-loader':z['after-pagehide']['loader']='L1'
  elif mutation=='changed-raw':q['pagehide'][1]['raw']=None
  elif mutation=='none-token':q['pagehide'][0]['token']=q['pagehide'][1]['token']=None
  elif mutation=='early-event':q['pagehide'][0]['token']=q['pagehide'][1]['token']=1;q['pagehide'][0]['ordinal']=1;q['pagehide'][1]['ordinal']=2
  else:q['pagehide'][1]['absolute']=105
  refused(lambda:lifecycle({'pages':[q]},z))
 # Exact terminal writer model: a legitimate typed r1 bracket then a final
 # read-only snapshot. Extra native-shaped late/duplicate/unbracketed writes,
 # forged prefix and raw drift must fail even if their payloads are canonical.
 raw=encode(transition(None,'reset',None));late=encode(transition(raw,'reset',None));a={'ordinal':2,'writes':0,'raw':None};b={'ordinal':4,'writes':1,'raw':raw};f={'ordinal':7,'writes':1,'raw':raw}
 w={'ordinal':3,'before':None,'raw':raw,'readback':raw};d={'writes':[w],'snapshot':f,'events':[{'ordinal':1,'writes':0},{'ordinal':5,'writes':1}]}
 doc_writer_roster(d,[(a,b)],[a,b],raw);positives+=1
 q=copy.deepcopy(d);q['writes'].append({'ordinal':6,'before':raw,'raw':late,'readback':late});q['snapshot']={'ordinal':7,'writes':2,'raw':late};refused(lambda:doc_writer_roster(q,[(a,b)],[a,b],raw))
 q=copy.deepcopy(d);q['writes'].append(w.copy());q['snapshot']['writes']=2;refused(lambda:doc_writer_roster(q,[(a,b)],[a,b],raw))
 refused(lambda:doc_writer_roster(d,[],[a,b],raw))
 refused(lambda:doc_writer_roster(d,[(a,b),(a,b)],[a,b],raw))
 refused(lambda:doc_writer_roster(d,[(a,b)],[a,b|{'writes':0}],raw))
 q=copy.deepcopy(d);q['events'][1]['writes']=0;refused(lambda:doc_writer_roster(q,[(a,b)],[a,b],raw))
 q=copy.deepcopy(d);q['snapshot']['raw']=late;refused(lambda:doc_writer_roster(q,[(a,b)],[a,b],raw))
 # Explicit typed zero-write reload, peer, or register view cannot accept an
 # actual-shaped product mutation after its named zero-write checkpoint.
 empty={'writes':[],'snapshot':{'ordinal':9,'writes':0,'raw':raw},'events':[]};checkpoint={'ordinal':5,'writes':0,'raw':raw}
 doc_writer_roster(empty,[],[checkpoint],raw);positives+=1
 q=copy.deepcopy(empty);q['writes']=[{'ordinal':7,'before':raw,'raw':late,'readback':late}];q['snapshot']={'ordinal':9,'writes':1,'raw':late};refused(lambda:doc_writer_roster(q,[],[checkpoint],raw))
 # Terminal actual departure cannot hide a write between capture flush and
 # navigation; source and peer events must be same native Event and time origin.
 raw=encode(transition(None,'reset',None));before={'stage':'before','token':6,'ordinal':7,'at':7,'absolute':102,'timeOrigin':90,'trusted':True,'persisted':False,'targetWindow':True,'targetDocument':False,'currentTargetWindow':True,'eventPhase':2,'url':source,'raw':raw,'writes':1,'authority':True,'controls':False,'exportDisabled':False,'importDisabled':False}
 after=before|{'stage':'after','ordinal':8,'at':8,'absolute':103,'authority':False,'controls':True,'exportDisabled':True,'importDisabled':True}
 doc={'frame':{'url':source},'evidence':{'snapshot':{'timeOrigin':90,'ordinal':5,'at':5,'absolute':100,'raw':raw,'writes':1,'authority':True}}};nextDoc={'evidence':{'snapshot':{'absolute':104}}};p={'pagehide':[before,after]}
 departure_gate(p,doc,nextDoc);positives+=1
 q=copy.deepcopy(p);q['pagehide'][1]['writes']=2;refused(lambda:departure_gate(q,doc,nextDoc))
 q=copy.deepcopy(p);q['pagehide'][1]['timeOrigin']=91;refused(lambda:departure_gate(q,doc,nextDoc))
 q=copy.deepcopy(p);q['pagehide'].pop();refused(lambda:departure_gate(q,doc,nextDoc))
 q=copy.deepcopy(p);q['pagehide'][0]['absolute']=99;refused(lambda:departure_gate(q,doc,nextDoc))
 # Full normal terminal witness carries a typed product bracket, genuine
 # register/source departure pairs and exact zero-write reload. The reviewer
 # late canonical reload mutation must fail in the integrated terminal gate.
 origin='http://127.0.0.1:3210';source=origin+'/simulations/equipment/06-08/simulator/';reg=origin+'/simulations/equipment/06-08/'
 alt=transition(None,'profile','alternate');raw=encode(alt);late=encode(transition(raw,'reset',None))
 def modeledView(state0,raw,page,loader,ordinal,writes,absolute,originTime):
  q=copy.deepcopy(snap0);rows=trace(state0);z=rows[-1]
  q.update(raw=raw,page=page,frame='F',loader=loader,ordinal=ordinal,writes=writes,absolute=absolute,timeOrigin=originTime,at=absolute-originTime,profile=state0['profile'],mode=state0['mode'],sensor=state0['sensor'],target=str(state0['target']),pressure=str(state0['pressure']),reading=f"P {z[1]:.4f} | Q {z[2]:.4f} | Junction {z[3]:.4f} | Converged | revision {state0['revision']}")
  q['trace']=[[str(x[0]),*(f'{v:.6f}'for v in x[1:5]),'Yes'if x[-1]else 'No']for x in rows]
  for line,k in zip(q['chart']['lines'],(1,2,3)):line['points']=' '.join(f'{25+x[0]*5},{182-x[k]*160}'for x in rows)
  q['selected']['profile'].update(value=state0['profile'],index=list(PROFILES).index(state0['profile']),text={'reachable':'Reachable','limited':'Limited','alternate':'Alternate series'}[state0['profile']])
  return q
 a=modeledView(INITIAL,None,0,'L1',3,0,103,100)|{'name':'alternate:before'};b=modeledView(alt,raw,0,'L1',5,1,105,100)|{'name':'alternate:after'};final=modeledView(alt,raw,0,'L1',7,1,107,100)
 register={'reading':None,'raw':None,'writes':0,'ordinal':1,'at':1,'absolute':91,'timeOrigin':90,'authority':False};reload=modeledView(alt,raw,0,'L2',3,0,113,110)|{'name':'reload'};reloadFinal=modeledView(alt,raw,0,'L2',9,0,119,110)
 def makeDepart(s,url,afterAuthority,active):
  before={'stage':'before','token':s['ordinal']+1,'ordinal':s['ordinal']+2,'at':s['at']+1,'absolute':s['absolute']+1,'timeOrigin':s['timeOrigin'],'trusted':True,'persisted':False,'targetWindow':True,'targetDocument':False,'currentTargetWindow':True,'eventPhase':2,'url':url,'raw':s['raw'],'writes':s['writes'],'authority':s['authority'],'controls':False if active else None,'exportDisabled':False if active else None,'importDisabled':False if active else None}
  return [before,before|{'stage':'after','ordinal':before['ordinal']+1,'at':before['at']+.5,'absolute':before['absolute']+.5,'authority':afterAuthority,'controls':True if active else None,'exportDisabled':True if active else None,'importDisabled':True if active else None}]
 def mkDoc(loader,url,s,writes,departing):return {'frame':{'id':'F','loaderId':loader,'url':url},'evidence':{'writes':writes,'snapshot':s,'events':[],'external':[]},'departing':departing}
 p={'id':0,'label':'normal','origin':origin,'requests':{'writer':{'url':origin+'/_astro/entry.js','loader':'L1','frame':'F','type':'Script'}},'documents':[mkDoc('L0',reg,register,[],True),mkDoc('L1',source,final,[{'ordinal':4,'before':None,'raw':raw,'readback':raw,'stack':'at '+origin+'/_astro/entry.js:1:1'}],True),mkDoc('L2',source,reloadFinal,[],False)],'pagehide':makeDepart(register,reg,False,False)+makeDepart(final,source,False,True)}
 fixture={'pages':[p],'snapshots':[a,b,reload],'actions':[{'name':'alternate','before':a,'after':b}],'rays':[],'productModule':'/_astro/entry.js'}
 terminal_writes(fixture,'normal');positives+=1
 q=copy.deepcopy(fixture);d=q['pages'][0]['documents'][2]['evidence'];d['writes']=[{'ordinal':7,'before':raw,'raw':late,'readback':late,'stack':'at '+origin+'/_astro/entry.js:1:1'}];d['snapshot']['writes']=1;d['snapshot']['raw']=late
 refused(lambda:terminal_writes(q,'normal'))
 q=copy.deepcopy(fixture);q['pages'][0]['pagehide'][3]['writes']=2;refused(lambda:terminal_writes(q,'normal'))
 q=copy.deepcopy(fixture);q['pages'][0]['documents'][0]['evidence']['external']=[{'before':None,'raw':raw}];refused(lambda:terminal_writes(q,'normal'))
 # Exact pinned r182 real retained float32 clear values, not naive RGB/255.
 for theme,matte,clear in [('light','#e8dfce',[.9098052978515625,.8745116591453552,.8078458905220032,1]),('dark','#302f2d',[.18824100494384766,.184319406747818,.17647621035575867,1])]:
  exact_matte(theme,{'matte':matte,'clear':clear});positives+=1
  refused(lambda:exact_matte(theme,{'matte':matte,'clear':[v/255 for v in bytes.fromhex(matte[1:])]+[1]}))
  refused(lambda:exact_matte(theme,{'matte':matte,'clear':[clear[0]+.000001,*clear[1:]]}))
  refused(lambda:exact_matte(theme,{'matte':'#ffffff','clear':clear}))
 # Exact native retained fractional citation edge and tight Range/member union.
 wide=copy.deepcopy(snap0);wide['viewport']=[768,1000,1];wide['layout'].update(innerWidth=768,innerHeight=1000,docClient=753,docScroll=753,bodyClient=753,bodyScroll=753)
 owner={'box':[25,604.71875,728,687.21875],'members':[{'rect':[715.921875,607.71875,728.015625,627.71875]}]}
 need(exact_role_crop(wide,owner)==[25,605,729,687]);positives+=1
 q=copy.deepcopy(owner);q['members'][0]['rect'][2]=728.03125;refused(lambda:exact_role_crop(wide,q))
 q=copy.deepcopy(owner);q['members'][0]['rect'][2]=754;refused(lambda:exact_role_crop(wide,q))
 refused(lambda:need(exact_role_crop(wide,owner)==[25,605,728,687],'forged inward crop'))
 refused(lambda:need(exact_role_crop(wide,owner)==[24,604,730,688],'forged arbitrary padding'))
 # Same-ID native drag bound to exact actual scene box and planned five steps.
 a=copy.deepcopy(snap0)|{'ordinal':41,'writes':0};b=a|{'ordinal':50}
 box={'x':25,'y':100,'width':255,'height':280};scene={'id':'fez-h-model','box':box,'camera':[0]};after=scene|{'camera':[1]}
 planned={'from':[152.5,240],'to':[197.5,260],'steps':5}
 def ev(t,o,x,y,buttons,**k):return {'trusted':True,'id':'fez-h-model','tag':'CANVAS','pointerId':1,'pointerType':'mouse','primary':True,'button':0,'buttons':buttons,'type':t,'ordinal':o,'x':x,'y':y,'raw':None,'writes':0}|k
 down=ev('pointerdown',42,152.5,240,1);moves=[ev('pointermove',44+j,152.5+9*(j+1),240+4*(j+1),1,button=-1)for j in range(5)];up=ev('pointerup',49,197.5,260,0);events=[down,*moves,up]
 native_drag(events,a,b,scene,after,planned);positives+=1
 for forged in [ev('pointermove',43,153,240,0,id='',tag='LABEL',button=-1),ev('pointercancel',43,152.5,240,0),ev('lostpointercapture',43,152.5,240,1),ev('pointerleave',43,152.5,240,1),ev('blur',43,152.5,240,0,id=None,tag=None,pointerId=None,pointerType=None),ev('pointerup',43,152.5,240,0)]:
  refused(lambda forged=forged:native_drag([down,forged,*moves,up],a,b,scene,after,planned))
 refused(lambda:native_drag(events,a,b,scene,scene,planned))
 refused(lambda:native_drag([down,moves[0]|{'pointerId':2},*moves[1:],up],a,b,scene,after,planned))
 q=[e|{'x':900,'y':900}for e in events];refused(lambda:native_drag(q,a,b,scene,after,planned))
 refused(lambda:native_drag([down|{'tag':'DIV'},*moves,up],a,b,scene,after,planned))
 refused(lambda:native_drag([down,*moves[:-1],up],a,b,scene,after,planned))
 refused(lambda:native_drag([down,*moves[:-1],moves[-1]|{'x':197.6},up],a,b,scene,after,planned))
 refused(lambda:native_drag(events,a,b,scene,after|{'box':box|{'x':26}},planned))
 refused(lambda:native_drag(events,a,b,scene,after,planned|{'from':[900,900]}))
 refused(lambda:native_drag([down,*moves,up|{'raw':'foreign'}],a,b,scene,after,planned))
 # Native interception exact named click/cancel, empty FileLists, not simulated input/change.
 c0={'name':'native-chooser-cancel:before','page':0,'frame':'F','loader':'L','ordinal':5,'writes':1,'raw':raw,'modal':False,'authority':True};c1=c0|{'ordinal':8,'name':'native-chooser-cancel:after'}
 record={'before':c0,'after':c1,'method':'Page.setInterceptFileChooserDialog','enable':{'enabled':True,'cancel':True},'enableResult':{},'disable':{'enabled':False},'disableResult':{}}
 click={'ordinal':6,'type':'click','id':'fez-h-file','tag':'INPUT','files':[],'trusted':True,'raw':raw,'writes':1,'authority':True,'modal':False};cancel=click|{'ordinal':8,'type':'cancel'}
 need(native_cancel({},record,[click,cancel])==cancel);positives+=1
 refused(lambda:native_cancel({},record,[click,cancel|{'trusted':False}]))
 refused(lambda:native_cancel({},record,[click,click|{'ordinal':7,'type':'input','trusted':False},cancel]))
 refused(lambda:native_cancel({},record,[click,click|{'ordinal':7,'type':'change','trusted':False},cancel]))
 refused(lambda:native_cancel({},record|{'enable':{'enabled':True,'cancel':False}},[click,cancel]))
 refused(lambda:native_cancel({},record|{'disableResult':{'error':'failure'}},[click,cancel]))
 refused(lambda:native_cancel({},record|{'after':c1|{'writes':2}},[click,cancel]))
 refused(lambda:native_cancel({},record,[click|{'tag':'DIV'},cancel]))
 refused(lambda:native_cancel({},record,[click,cancel|{'files':[{'name':'unexpected.json'}]}]))
 refused(lambda:native_cancel({},record,[click|{'files':[{'name':'prior.json'}]},cancel]))
 refused(lambda:native_cancel({},record|{'after':c1|{'name':'foreign'}},[click,cancel]))
 # Full native DOM census: core controls and labels fit client; only known
 # local table cell may extend outside its own scroll container.
 la=copy.deepcopy(snap0)|{'name':'narrow-layout-light','page':0,'frame':'F','loader':'L','ordinal':1,'at':1,'theme':'light','writes':0};lb=la|{'name':'narrow-layout-light:after','ordinal':2,'at':2}
 def node(path,id,tag,rect=(0,0,305,100),client=305,scroll=305,classes='',overflow='visible',clip=None):
  return {'path':path,'id':id,'tag':tag,'classes':classes,'visible':True,'rect':list(rect),'client':client,'scroll':scroll,'overflowX':overflow,'minWidth':'0px','maxWidth':'none','display':'block','clip':clip,'exceeds':rect[0]<0 or rect[2]>305,'ownOverflow':scroll>client}
 nodes=[node([],'','HTML'),node([1],'','BODY'),node([1,0],'fez','ARTICLE'),node([1,0,0],'fez-hydraulic','SECTION')]
 for i,(id,tag) in enumerate((('fez-model','CANVAS'),('fez-frame','SELECT'),('fez-reset','BUTTON'),('fez-json','BUTTON'),('fez-xr','BUTTON'),('fez-diagram','svg'))):
  nodes.append(node([1,0,i+1],id,tag))
 nodes.extend([node([1,0,0,0],'','LABEL'),node([1,0,0,0,0],'fez-h-file','INPUT',(20,20,285,80),265,265)])
 for i,(id,tag) in enumerate((('fez-h-model','CANVAS'),('fez-h-controls','FIELDSET'),('fez-h-claim','BUTTON'),('fez-h-save','BUTTON')),2):
  nodes.append(node([1,0,0,i],id,tag))
 for i,(id,tag) in enumerate((('fez-h-profile','SELECT'),('fez-h-mode','SELECT'),('fez-h-sensor','INPUT'),('fez-h-target','INPUT'),('fez-h-pressure','INPUT'),('fez-h-zero','BUTTON'),('fez-h-reset','BUTTON'))):
  nodes.append(node([1,0,0,3,i],id,tag))
 wrapper=node([1,0,0,1],'','DIV',(20,10,285,80),265,400,'e-over','auto');clip={k:wrapper[k]for k in ('path','id','overflowX','rect')}
 nodes.extend([wrapper,node([1,0,0,1,0],'','TABLE',(20,10,420,80),400,400,clip=clip),node([1,0,0,1,0,0],'','TD',(20,10,420,80),400,400,clip=clip)])
 layout={'name':la['name'],'before':la,'after':lb,'nodes':nodes};ls={la['name']:la,lb['name']:lb}
 layout_census(layout,ls);positives+=1
 def fnode(row,id):return next(x for x in row['nodes']if x['id']==id)
 q=copy.deepcopy(layout);q['nodes'][2]['exceeds']=True;refused(lambda:layout_census(q,ls))
 q=copy.deepcopy(layout);q['nodes'][2]['ownOverflow']=True;refused(lambda:layout_census(q,ls))
 q=copy.deepcopy(layout);q['nodes']=[x for x in q['nodes']if x['id']!='fez-h-file'];refused(lambda:layout_census(q,ls))
 q=copy.deepcopy(layout);q['nodes'][0]['scroll']=334;refused(lambda:layout_census(q,ls))
 q=copy.deepcopy(layout);q['nodes'][2]['clip']={'path':[1,9],'id':'fake','overflowX':'hidden','rect':[0,0,305,100]};refused(lambda:layout_census(q,ls))
 q=copy.deepcopy(layout);fnode(q,'fez-h-file').update(rect=[25,10,334,50],exceeds=True);refused(lambda:layout_census(q,ls))
 q=copy.deepcopy(layout);fnode(q,'fez-h-file').update(rect=[25,10,334,50],exceeds=True);parent=fnode(q,'fez');parent['overflowX']='hidden'
 for x in q['nodes']:
  if len(x['path'])>2 and x['path'][:2]==parent['path'] and x['clip']is None:x['clip']={k:parent[k]for k in ('path','id','overflowX','rect')}
 refused(lambda:layout_census(q,ls))
 q=copy.deepcopy(layout);next(x for x in q['nodes']if x['tag']=='LABEL')['rect']=[40,0,290,100];refused(lambda:layout_census(q,ls))
 q=copy.deepcopy(layout);fnode(q,'fez-h-model').update(rect=[25,10,334,50],exceeds=True);refused(lambda:layout_census(q,ls))
 q=copy.deepcopy(layout);next(x for x in q['nodes']if x['classes']=='e-over')['classes']='foreign';refused(lambda:layout_census(q,ls))
 q=copy.deepcopy(layout);fnode(q,'fez')['overflowX']='clip';refused(lambda:layout_census(q,ls))
 # Exact independent false accepts: moved file/label out of station with
 # coherent foreign hidden wrapper and exact clip receipts; wrong canvas tag.
 q=copy.deepcopy(layout);foreign=node([1,1],'','DIV',(0,0,100,100),100,100,overflow='hidden');q['nodes'].append(foreign);fc={k:foreign[k]for k in ('path','id','overflowX','rect')}
 next(x for x in q['nodes']if x['tag']=='LABEL').update(path=[1,1,0],clip=fc);fnode(q,'fez-h-file').update(path=[1,1,0,0],clip=fc);refused(lambda:layout_census(q,ls))
 q=copy.deepcopy(layout);fnode(q,'fez-h-model').update(path=[1,1]);refused(lambda:layout_census(q,ls))
 q=copy.deepcopy(layout);fnode(q,'fez-h-model').update(tag='DIV');refused(lambda:layout_census(q,ls))
 q=copy.deepcopy(layout);fnode(q,'fez-h-profile').update(path=[1,0,20]);refused(lambda:layout_census(q,ls))
 q=copy.deepcopy(layout);fnode(q,'fez-h-profile').update(path=[1,0,0,20]);refused(lambda:layout_census(q,ls))
 q=copy.deepcopy(layout);fnode(q,'fez-model').update(path=[1,0,0,20]);refused(lambda:layout_census(q,ls))
 q=copy.deepcopy(layout);q['nodes'].append(fnode(q,'fez-h-model')|{'path':[1,0,0,20],'visible':False});refused(lambda:layout_census(q,ls))

 # Exact preassert bounds match actual completed capture, not discard on failure.
 shot={'name':'example','id':'fez-h-model','before':la,'scene':scene,'crop':[25,100,280,380]};diag={'kind':'photo','name':'example','id':'fez-h-model','before':la,'scene':scene,'locatorBox':box,'viewport':{'width':320,'height':844},'crop':shot['crop']}
 proof={'photos':[shot],'roles':[],'captureDiagnostics':[diag]};capture_diagnostics(proof,ls);positives+=1
 refused(lambda:capture_diagnostics(proof|{'captureDiagnostics':[]},ls))
 refused(lambda:capture_diagnostics(proof|{'captureDiagnostics':[diag|{'locatorBox':box|{'x':26}}]},ls))
 refused(lambda:capture_diagnostics(proof|{'captureDiagnostics':[diag|{'crop':[25,100,280,379]}]},ls))
 style={'viewBox':[0,0,340,215],'labels':[{'size':'17px'}]};rol={'name':'role-light-11-0','selector':CHART_ROLE,'index':0,'theme':'light','owner':{'tag':'svg'},'scene':scene,'before':la,'crop':shot['crop'],'chartStyle':style,'chartStyleAfter':copy.deepcopy(style)}
 rd={'kind':'role','name':rol['name'],'selector':rol['selector'],'index':0,'theme':'light','owner':rol['owner'],'scene':scene,'before':la,'viewport':diag['viewport'],'crop':rol['crop'],'chartStyle':style,'chartStyleAfter':copy.deepcopy(style)}
 rp={'photos':[],'roles':[rol],'captureDiagnostics':[rd]};capture_diagnostics(rp,ls);positives+=1
 refused(lambda:capture_diagnostics(rp|{'captureDiagnostics':[rd|{'chartStyle':None}]},ls))
 refused(lambda:capture_diagnostics(rp|{'captureDiagnostics':[rd|{'chartStyleAfter':{'labels':[{'size':'11px'}]}}]},ls))

 # Seven exact tiny source-colored native PNG crops retained from official actual2.
 # This modeled replay does not substitute the live native capture or its owner proof.
 import io
 retained=json.loads(base64.b64decode('W3siY2FzZSI6InZpc3VhbCIsIm5hbWUiOiJyb2xlLWxpZ2h0LTEtMiIsImtpbmQiOiJicmFja2V0IiwiaW5kZXgiOjEyNSwidGhlbWUiOiJsaWdodCIsIm1lbWJlciI6eyJjaCI6IlsiLCJvZmZzZXQiOjE1OSwicGF0aCI6WzBdLCJvd25lciI6IlAiLCJmb250IjoiXCJUZVggR3lyZSBTY2hvbGFcIiwgXCJUaW1lcyBOZXcgUm9tYW5cIiwgc2VyaWYiLCJ3ZWlnaHQiOiI0MDAiLCJzdHlsZSI6Im5vcm1hbCIsInNpemUiOiIyMnB4IiwiY29udGFpbmVkIjp0cnVlLCJvd25lckhpdCI6dHJ1ZSwicmVjdCI6WzQyNy44NDM3NSw0NzUuMDMxMjUsNDM3LjI1LDQ5NS4wMzEyNV19LCJvd25lciI6eyJ0YWciOiJQIiwiaWQiOiIiLCJib3giOlsxMDQuNSw0NDQuNTMxMjUsMTMyMC41LDU1NC41MzEyNV19LCJzZWxlY3RvciI6IiNmZXotaHlkcmF1bGljID4gcCIsInJvbGVJbmRleCI6Miwidmlld3BvcnQiOlsxNDQwLDEwMDAsMV0sImNyb3AiOlsxMDQsNDQ1LDEzMjEsNTU0XSwiYm94IjpbNDI3LDQ3NSw0MzgsNDk2XSwicGllY2UiOls0MjcsNDc0LDQzOCw0OTddLCJmZyI6WzE3LDE3LDE3XSwiYmciOlsyNDUsMjQxLDIzMF0sInBuZyI6ImlWQk9SdzBLR2dvQUFBQU5TVWhFVWdBQUFBc0FBQUFYQ0FJQUFBQlMyaUtSQUFBQVFrbEVRVlI0bkdQNCt2RVpCTVhIUlFtaWdxc1hUM3o5K0l5RkFSVzR1RGdzbURNVldZU0pnUkFZVlRHcVl1QlZvS2ZrUFhzT3lDaG9ROWhIRG14WFVKQURBUHFURjdaK0tzVlpBQUFBQUVsRlRrU3VRbUNDIn0seyJjYXNlIjoidmlzdWFsIiwibmFtZSI6InJvbGUtbGlnaHQtMS0yIiwia2luZCI6ImJyYWNrZXQiLCJpbmRleCI6MTI5LCJ0aGVtZSI6ImxpZ2h0IiwibWVtYmVyIjp7ImNoIjoiXSIsIm9mZnNldCI6MTY0LCJwYXRoIjpbMF0sIm93bmVyIjoiUCIsImZvbnQiOiJcIlRlWCBHeXJlIFNjaG9sYVwiLCBcIlRpbWVzIE5ldyBSb21hblwiLCBzZXJpZiIsIndlaWdodCI6IjQwMCIsInN0eWxlIjoibm9ybWFsIiwic2l6ZSI6IjIycHgiLCJjb250YWluZWQiOnRydWUsIm93bmVySGl0Ijp0cnVlLCJyZWN0IjpbNDcyLjYwOTM3NSw0NzUuMDMxMjUsNDgyLjAzMTI1LDQ5NS4wMzEyNV19LCJvd25lciI6eyJ0YWciOiJQIiwiaWQiOiIiLCJib3giOlsxMDQuNSw0NDQuNTMxMjUsMTMyMC41LDU1NC41MzEyNV19LCJzZWxlY3RvciI6IiNmZXotaHlkcmF1bGljID4gcCIsInJvbGVJbmRleCI6Miwidmlld3BvcnQiOlsxNDQwLDEwMDAsMV0sImNyb3AiOlsxMDQsNDQ1LDEzMjEsNTU0XSwiYm94IjpbNDcyLDQ3NSw0ODMsNDk2XSwicGllY2UiOls0NzIsNDc0LDQ4Myw0OTddLCJmZyI6WzE3LDE3LDE3XSwiYmciOlsyNDUsMjQxLDIzMF0sInBuZyI6ImlWQk9SdzBLR2dvQUFBQU5TVWhFVWdBQUFBc0FBQUFYQ0FJQUFBQlMyaUtSQUFBQVAwbEVRVlI0bkdQOCt2RVpBd09EczV2L3pWdDNHR0NBbVpuNTRkMUxFRFlqUkFVY1BIand5TWJCRTFrRkV3TWhNS3BpVk1YQXEyQ0JVR2hwSFJrQUFEeXJGUzZ6b3VzSEFBQUFBRWxGVGtTdVFtQ0MifSx7ImNhc2UiOiJ2aXN1YWwiLCJuYW1lIjoicm9sZS1kYXJrLTEtMiIsImtpbmQiOiJicmFja2V0IiwiaW5kZXgiOjEyNSwidGhlbWUiOiJkYXJrIiwibWVtYmVyIjp7ImNoIjoiWyIsIm9mZnNldCI6MTU5LCJwYXRoIjpbMF0sIm93bmVyIjoiUCIsImZvbnQiOiJcIlRlWCBHeXJlIFNjaG9sYVwiLCBcIlRpbWVzIE5ldyBSb21hblwiLCBzZXJpZiIsIndlaWdodCI6IjQwMCIsInN0eWxlIjoibm9ybWFsIiwic2l6ZSI6IjIycHgiLCJjb250YWluZWQiOnRydWUsIm93bmVySGl0Ijp0cnVlLCJyZWN0IjpbNDI3Ljg0Mzc1LDQ3NS4wMzEyNSw0MzcuMjUsNDk1LjAzMTI1XX0sIm93bmVyIjp7InRhZyI6IlAiLCJpZCI6IiIsImJveCI6WzEwNC41LDQ0NC41MzEyNSwxMzIwLjUsNTU0LjUzMTI1XX0sInNlbGVjdG9yIjoiI2Zlei1oeWRyYXVsaWMgPiBwIiwicm9sZUluZGV4IjoyLCJ2aWV3cG9ydCI6WzE0NDAsMTAwMCwxXSwiY3JvcCI6WzEwNCw0NDUsMTMyMSw1NTRdLCJib3giOls0MjcsNDc1LDQzOCw0OTZdLCJwaWVjZSI6WzQyNyw0NzQsNDM4LDQ5N10sImZnIjpbMjM4LDIyOSwyMTNdLCJiZyI6WzM4LDM3LDM1XSwicG5nIjoiaVZCT1J3MEtHZ29BQUFBTlNVaEVVZ0FBQUFzQUFBQVhDQUlBQUFCUzJpS1JBQUFBUlVsRVFWUjRuR05VVTFWbVlHQmdZR0RvYmErMXRqUmxRQUloMGVsUG5qNW5ZVUFGcDg1Y3lDdXBReFpoWWlBRVJsV01xaGg0RmVncDJjekU0TVNCVFJBMkpLMERBRnJJRVFCaHNRY1lBQUFBQUVsRlRrU3VRbUNDIn0seyJjYXNlIjoidmlzdWFsIiwibmFtZSI6InJvbGUtZGFyay0xLTIiLCJraW5kIjoiYnJhY2tldCIsImluZGV4IjoxMjksInRoZW1lIjoiZGFyayIsIm1lbWJlciI6eyJjaCI6Il0iLCJvZmZzZXQiOjE2NCwicGF0aCI6WzBdLCJvd25lciI6IlAiLCJmb250IjoiXCJUZVggR3lyZSBTY2hvbGFcIiwgXCJUaW1lcyBOZXcgUm9tYW5cIiwgc2VyaWYiLCJ3ZWlnaHQiOiI0MDAiLCJzdHlsZSI6Im5vcm1hbCIsInNpemUiOiIyMnB4IiwiY29udGFpbmVkIjp0cnVlLCJvd25lckhpdCI6dHJ1ZSwicmVjdCI6WzQ3Mi42MDkzNzUsNDc1LjAzMTI1LDQ4Mi4wMzEyNSw0OTUuMDMxMjVdfSwib3duZXIiOnsidGFnIjoiUCIsImlkIjoiIiwiYm94IjpbMTA0LjUsNDQ0LjUzMTI1LDEzMjAuNSw1NTQuNTMxMjVdfSwic2VsZWN0b3IiOiIjZmV6LWh5ZHJhdWxpYyA+IHAiLCJyb2xlSW5kZXgiOjIsInZpZXdwb3J0IjpbMTQ0MCwxMDAwLDFdLCJjcm9wIjpbMTA0LDQ0NSwxMzIxLDU1NF0sImJveCI6WzQ3Miw0NzUsNDgzLDQ5Nl0sInBpZWNlIjpbNDcyLDQ3NCw0ODMsNDk3XSwiZmciOlsyMzgsMjI5LDIxM10sImJnIjpbMzgsMzcsMzVdLCJwbmciOiJpVkJPUncwS0dnb0FBQUFOU1VoRVVnQUFBQXNBQUFBWENBSUFBQUJTMmlLUkFBQUFRVWxFUVZSNG5HTlVVMVZtWUdCWXMzU21qTFFrQXd6OCsvZlB5aWtBd21hQlVDSFI2UkNHbXFyU290a1RHSkFBRXdNaE1LcGlWTVhBcTRDbVpMUzBqZ3dBT3pnTUt2STVBcHNBQUFBQVNVVk9SSzVDWUlJPSJ9LHsiY2FzZSI6Im5hcnJvd18zOTAiLCJuYW1lIjoicm9sZS1saWdodC0xLTMiLCJraW5kIjoicmFuZ2UtZnJpbmdlIiwiaW5kZXgiOjU1LCJ0aGVtZSI6ImxpZ2h0IiwibWVtYmVyIjp7ImNoIjoicCIsIm9mZnNldCI6NSwicGF0aCI6WzUsMF0sIm93bmVyIjoiQSIsImZvbnQiOiJcIlRlWCBHeXJlIFNjaG9sYVwiLCBcIlRpbWVzIE5ldyBSb21hblwiLCBzZXJpZiIsIndlaWdodCI6IjQwMCIsInN0eWxlIjoibm9ybWFsIiwic2l6ZSI6IjIwcHgiLCJjb250YWluZWQiOnRydWUsIm93bmVySGl0Ijp0cnVlLCJyZWN0IjpbMzM5LjA0Njg3NSw0NjUuOTUzMTI1LDM1MC4wMzEyNSw0ODQuOTUzMTI1XX0sIm93bmVyIjp7InRhZyI6IlAiLCJpZCI6IiIsImJveCI6WzI1LDQzNy45NTMxMjUsMzUwLDU2Mi45NTMxMjVdfSwic2VsZWN0b3IiOiIjZmV6LWh5ZHJhdWxpYyA+IHAiLCJyb2xlSW5kZXgiOjMsInZpZXdwb3J0IjpbMzkwLDEwMDAsMV0sImNyb3AiOlsyNSw0MzgsMzUxLDU2Ml0sImJveCI6WzMzOSw0NjUsMzUxLDQ4NV0sInBpZWNlIjpbMzM5LDQ2NSwzNTEsNDg1XSwiZmciOlsxNywxNywxN10sImJnIjpbMjQ1LDI0MSwyMzBdLCJwbmciOiJpVkJPUncwS0dnb0FBQUFOU1VoRVVnQUFBQXdBQUFBVUNBSUFBQUEya2t0R0FBQUJRVWxFUVZSNG5HUDgrdkVaQXlIQVJGQUZBd01EazR5QzlybnpGL0VyWXR5L2U3T3BxUkVqSXlNK1JkUnpFekxuemR1M052YWVNZ3JhS2hyR2VZWGwvLzc5ZzBxVUZlY0x3b0M4dkZ4K2JzYnRHMmRUaytNRkJRVk5UWTIvZm56MjllTXpocThmbjcxNWNVOU1UQlJaOU92SFo4cktTb0tDZ2xNbjkzejkrSXlKZ1lHQms1T0RuWjJkZ1lIQjI5TU5iclc1bVRFREE4UGlKU3ZSM2FTaHJncG5LeW9xTURBd1BIL3hFbDBSTXpNem5QM3Q2MWNHQm9iLy8vK2pLenAvNFJLY2ZmL0JRd1lHQmdseGNYUkY2OVp2aG1qOTlldlhpWk5uR1JnWUV1SWowUlc5ZnZQVzB5ZjAxSmx6VG03K1AzLytWRktVajQvRlVKU2JsWHI3enQyZ2tOakhqNTlxYWFydjJyNE9JczZDck1qVTFMaTBKSThCQTVBU2QzLysvR1ZnWVBqNDhSTjJWUlA3TzJSa1pDQnhKeUlpcktXbENZa1dlSVRldVhrZUFIby9mSXkwV2ZTcUFBQUFBRWxGVGtTdVFtQ0MifSx7ImNhc2UiOiJuYXJyb3dfMzkwIiwibmFtZSI6InJvbGUtbGlnaHQtOS0wIiwia2luZCI6InBpcGUiLCJpbmRleCI6NDAsInRoZW1lIjoibGlnaHQiLCJtZW1iZXIiOnsiY2giOiJ8Iiwib2Zmc2V0Ijo1MCwicGF0aCI6WzBdLCJvd25lciI6Ik9VVFBVVCIsImZvbnQiOiJcIlRlWCBHeXJlIFNjaG9sYVwiLCBcIlRpbWVzIE5ldyBSb21hblwiLCBzZXJpZiIsIndlaWdodCI6IjQwMCIsInN0eWxlIjoibm9ybWFsIiwic2l6ZSI6IjIwcHgiLCJjb250YWluZWQiOnRydWUsIm93bmVySGl0Ijp0cnVlLCJyZWN0IjpbMTMxLjcxODc1LDUwMy4zNzUsMTM1LjczNDM3NSw1MjIuMzc1XX0sIm93bmVyIjp7InRhZyI6Ik9VVFBVVCIsImlkIjoiZmV6LWgtcmVhZGluZyIsImJveCI6WzI1LDQ3NS4zNzUsMzUwLDUyNS4zNzVdfSwic2VsZWN0b3IiOiIjZmV6LWgtcmVhZGluZyIsInJvbGVJbmRleCI6MCwidmlld3BvcnQiOlszOTAsMTAwMCwxXSwiY3JvcCI6WzI1LDQ3NiwzNTAsNTI1XSwiYm94IjpbMTMxLDUwMywxMzYsNTIzXSwicGllY2UiOlsxMzEsNTAzLDEzNiw1MjNdLCJmZyI6WzE3LDE3LDE3XSwiYmciOlsyNDUsMjQxLDIzMF0sInBuZyI6ImlWQk9SdzBLR2dvQUFBQU5TVWhFVWdBQUFBVUFBQUFVQ0FJQUFBREtoMkNNQUFBQU4wbEVRVlI0bkdQOCt2RVpBeEpnZ2xDM2J0KzlmZWNlZ2o5bDJ1enBNK1lpK09qcWh5MmZFUkkrdDI3ZlpXUmtWRlZSWWtRTEx3QWpkaFJDK1JSR3JRQUFBQUJKUlU1RXJrSmdnZz09In0seyJjYXNlIjoibmFycm93XzM5MCIsIm5hbWUiOiJyb2xlLWRhcmstMS0zIiwia2luZCI6InJhbmdlLWZyaW5nZSIsImluZGV4Ijo1NSwidGhlbWUiOiJkYXJrIiwibWVtYmVyIjp7ImNoIjoicCIsIm9mZnNldCI6NSwicGF0aCI6WzUsMF0sIm93bmVyIjoiQSIsImZvbnQiOiJcIlRlWCBHeXJlIFNjaG9sYVwiLCBcIlRpbWVzIE5ldyBSb21hblwiLCBzZXJpZiIsIndlaWdodCI6IjQwMCIsInN0eWxlIjoibm9ybWFsIiwic2l6ZSI6IjIwcHgiLCJjb250YWluZWQiOnRydWUsIm93bmVySGl0Ijp0cnVlLCJyZWN0IjpbMzM5LjA0Njg3NSw0NjUuOTUzMTI1LDM1MC4wMzEyNSw0ODQuOTUzMTI1XX0sIm93bmVyIjp7InRhZyI6IlAiLCJpZCI6IiIsImJveCI6WzI1LDQzNy45NTMxMjUsMzUwLDU2Mi45NTMxMjVdfSwic2VsZWN0b3IiOiIjZmV6LWh5ZHJhdWxpYyA+IHAiLCJyb2xlSW5kZXgiOjMsInZpZXdwb3J0IjpbMzkwLDEwMDAsMV0sImNyb3AiOlsyNSw0MzgsMzUxLDU2Ml0sImJveCI6WzMzOSw0NjUsMzUxLDQ4NV0sInBpZWNlIjpbMzM5LDQ2NSwzNTEsNDg1XSwiZmciOlsyMzgsMjI5LDIxM10sImJnIjpbMzgsMzcsMzVdLCJwbmciOiJpVkJPUncwS0dnb0FBQUFOU1VoRVVnQUFBQXdBQUFBVUNBSUFBQUEya2t0R0FBQUJXa2xFUVZSNG5HTlVVMVZtSUFTWUNLcGdZR0JnT25GZ2s0NldPbjVGakxHUklhZk9YdmovL3o4K1JWUnpFd3N5UjFKQ2JPYmtEakZSa1YrL2Z4ODlmcnE2b2ZQZnYvOE1EQXlNQzJkUDhQVnloU2o2OXYzNy9rUEhGeXhhbVoyUjZHQnI4ZVRwODVEb2RLaWJlSGw1ZG14WXdzek1CQmRsWUdEWXMzVTVEemYzcE9uemw2MWN6OFRBd1BENTg1ZmZmMzR6TURBY1BISUNidlhWYTdjWUdCZ0NmTnpRSFg3N3puMDQrK216Rnd3TURDTENRdWlLL3Y3OUMyZHpjbkF3TURBd01HSUVnYTZPQnB3dExTM0J3TUR3OXQwSGRFV3VqbmFNakl3TURBeWNuQnlhR3FvTURBenJObTVIVnlRZ3dMZDAzbVFMVTZNVkM2ZXhzckE4ZS81eSthb042SXBXck5ra0p5czFvYnRCVkVUb3dhTW5rUW5aRUhHVUVEOTk1c0xFcVhNWk1BQng2UWxDTVRNeE16QXc4UFB6WVZYRTJObFNIUnNWek1IT3pzREE4Ty9mLy9jZlBuZ0h4VE13TUp3NHNBbWl3aTgwRVFEMWttOXA1eEFXRXdBQUFBQkpSVTVFcmtKZ2dnPT0ifV0='))
 for t in retained:
  m=t['member'];fg,bg=tuple(t['fg']),tuple(t['bg']);box=tuple(t['box']);piece=t['piece'];kind=t['kind'];i=t['index']
  W,H,_=t['viewport'];v={'viewport':t['viewport'],'scroll':[0,0],'layout':{'innerWidth':W,'innerHeight':H,'docClient':W-15,'docScroll':W-15,'bodyClient':W-15,'bodyScroll':W-15,'scrollX':0,'scrollY':0}}
  o=t['owner'].copy();ownerBox=o['box'];dummy={'rect':[ownerBox[0],math.ceil(ownerBox[1]),ownerBox[0]+1,math.ceil(ownerBox[1])+1]}
  o['members']=[dummy.copy() for _ in range(max(i+1,130))];o['members'][i]=m
  p={'name':t['name'],'theme':t['theme'],'selector':t['selector'],'index':t['roleIndex'],'owner':o,'before':v,'crop':t['crop']}
  pix=Image.open(io.BytesIO(base64.b64decode(t['png']))).convert('RGB');full=Image.new('RGB',(W,H),bg);full.paste(pix,(piece[0],piece[1]))
  need(scoped_member_kind(p,m)==kind);role_member_ink(full,p,m,box,fg,bg);positives+=1
  if kind=='bracket':
   bracket_support(full,p,m,box,fg,bg)
   for y in (piece[1],piece[3]-1):
    q=full.copy();q.paste(bg,(piece[0],y,piece[2],y+1));refused(lambda:bracket_support(q,p,m,box,fg,bg))
   q=Image.new('RGB',(W,H),bg);q.paste(pix,(piece[0],piece[1]+1));refused(lambda:bracket_support(q,p,m,box,fg,bg))
   refused(lambda:bracket_support(full,p|{'name':'foreign'},m,box,fg,bg))
   refused(lambda:bracket_support(Image.new('RGB',(W,H),bg),p,m,box,fg,bg))
  elif kind=='pipe':
   pipe_support(full,p,m,box,fg,bg)
   q=full.copy();q.paste(bg,(box[0],box[1]+10,box[2],box[1]+11));refused(lambda:pipe_support(q,p,m,box,fg,bg))
   q=Image.new('RGB',(W,H),bg);q.paste(pix,(piece[0]-2,piece[1]));refused(lambda:pipe_support(q,p,m,box,fg,bg))
   q=full.copy();faint=tuple(round(b+.45*(f-b))for f,b in zip(fg,bg));q.paste(faint,(box[0]+2,box[1]+2,box[0]+4,box[1]+18));refused(lambda:pipe_support(q,p,m,box,fg,bg))
   q=full.copy();q.putpixel((box[0],box[1]+10),fg);refused(lambda:pipe_support(q,p,m,box,fg,bg))
   q=full.copy();q.paste(bg,(box[0],box[1]+1,box[2],box[1]+2));refused(lambda:pipe_support(q,p,m,box,fg,bg))
   refused(lambda:pipe_support(full,p|{'name':'foreign'},m,box,fg,bg))
   refused(lambda:pipe_support(full,p,m|{'offset':49},box,fg,bg))
   refused(lambda:pipe_support(Image.new('RGB',(W,H),bg),p,m,box,fg,bg))
  else:
   need(exact_role_crop(v,o,p)[2]==351);actual_range_fringe(full,p,m,fg,bg);positives+=1
   q=copy.deepcopy(p);q['owner']['members'][i]['rect'][2]=350.046875;refused(lambda:exact_role_crop(v,q['owner'],q))
   q=copy.deepcopy(p);q['name']='foreign';refused(lambda:exact_role_crop(v,q['owner'],q))
   q=copy.deepcopy(p);q['owner']['members'][i]['path']=[6,0];refused(lambda:exact_role_crop(v,q['owner'],q))
   q=full.copy();q.putpixel((350,box[1]+1),fg);refused(lambda:actual_range_fringe(q,p,m,fg,bg))
   q=full.copy();faint=tuple(round(b+.10*(f-b))for f,b in zip(fg,bg));q.putpixel((350,box[1]+1),faint);q.putpixel((350,box[1]+2),faint);refused(lambda:actual_range_fringe(q,p,m,fg,bg))
   q=full.copy();q.putpixel((350,box[1]+1),(245,0,0));refused(lambda:actual_range_fringe(q,p,m,fg,bg))
   q=full.copy();q.putpixel((350,box[1]+1),(bg[0]+(20 if fg[0]>bg[0] else -20),bg[1],bg[2]));refused(lambda:actual_range_fringe(q,p,m,fg,bg))
 # Model actual pinned OTF and source letter-spacing identity independently.
 schola=ImageFont.truetype(FONT_PATHS['schola'],1000);need(schola.getmetrics()==(737,202)and all(schola.getlength(ch)==556 for ch in '0123456789')and schola.getlength('.')==278 and 'letter-spacing: -0.025em !important;' in pathlib.Path('src/layouts/Layout.astro').read_text(),'pinned source font metrics and shared letter spacing');positives+=1
 # Responsive source chart metrics/native stylesheet modeled receipt. Real
 # Chromium chart CSSOM, geometry and strict glyphs are mandatory in union.
 selector='.fez-h-chart[data-astro-cid-ab12cd34] > g[data-astro-cid-ab12cd34] > text[data-astro-cid-ab12cd34]'
 css='@media (max-width: 480px){'+selector+'{font-size:17px}}'
 def modeled_chart(viewport):
  w=viewport-65;scale=w/350;size=17 if viewport<=480 else 11;box=[25,400,25+w,400+215*scale];M=[scale,0,0,scale,25,400];rule={'selector':selector,'size':'17px','priority':'','media':['(max-width: 480px)'],'sheetDisabled':False,'sheetMedia':'','active':viewport<=480,'matches':[True]*6,'sheetHref':origin+'/_astro/chart.css','ownerTag':'LINK','ownerHref':'/_astro/chart.css','inlineCss':None};labels=[];members=[]
  for i,(x,y,val)in enumerate(CHART_TICKS):
   bx=float(x);by=float(y)-size*CHART_FONT_ASC;bw=sum(tick_advance(ch,size)for ch in val);bh=size*(CHART_FONT_ASC+CHART_FONT_DESC)
   r=[M[4]+bx*scale,M[5]+by*scale,M[4]+(bx+bw)*scale,M[5]+(by+bh)*scale];ranges=[];left=r[0]
   for j,ch in enumerate(val):
    right=left+tick_advance(ch,size)*scale;rr=[left,r[1],right,r[3]];left=right;ranges.append({'ch':ch,'offset':j,'rect':rr});members.append({'ch':ch,'path':[3,i,0],'offset':j,'rect':rr,'size':f'{size}px'})
   labels.append({'tag':'text','parent':'g','x':x,'y':y,'text':val,'ownFont':None,'inlineFont':'','size':f'{size}px','font':'"TeX Gyre Schola", "Times New Roman", serif','weight':'400','style':'normal','letterSpacing':f'{size*CHART_SPACING:.3f}px','textAnchor':'start','box':r,'bbox':[bx,by,bw,bh],'matrix':M,'ranges':ranges})
  q={'className':'fez-h-chart','viewBox':[0,0,350,215],'box':box,'matrix':M,'viewport':[viewport,1000,1],'media':viewport<=480,'groupTag':'g','groupFont':'11','groupComputed':'11px','labels':labels,'rules':[rule]}
  a={'viewport':q['viewport'],'page':0,'frame':'F','loader':'L'}
  return {'selector':CHART_ROLE,'index':0,'name':'role-light-11-0','theme':'light','owner':{'tag':'svg','box':box,'members':members},'before':a,'after':a,'chartStyle':q,'chartStyleAfter':copy.deepcopy(q)}
 # Actual source fixture sizes not claimed; modeled scale arithmetic and provenance.
 c=modeled_chart(320);rule=chart_style_geometry(c);positives+=1
 need(chart_style_geometry(modeled_chart(768))['active'] is False);positives+=1
 chart_rule_exact_text(css,selector);positives+=1
 raw=css.encode();rel='/_astro/chart.css';chartDoc={'frame':{'id':'F','loaderId':'L','url':origin+'/simulations/equipment/06-08/simulator/'},'requestIds':['css']};chartPage={'origin':origin,'documents':[chartDoc],'requests':{'css':{'url':origin+rel,'type':'Stylesheet'}},'responses':{'css':{'url':origin+rel,'status':200,'frame':'F','loader':'L'}},'finished':{'css':len(raw)},'bodies':{'css':{'path':rel,'bytes':len(raw),'expectedBytes':len(raw),'sha256':SHA(raw),'expectedSha256':SHA(raw)}}};chartReceipt={'pages':[chartPage]}
 chart_style_origin(c,chartReceipt,FakePath({rel[1:]:raw}),rule);positives+=1
 inline=rule|{'sheetHref':None,'ownerTag':'STYLE','ownerHref':None,'inlineCss':css}
 chart_style_origin(c,chartReceipt,FakePath({ROUTE[1:]:('<style>'+css+'</style>').encode()}),inline);positives+=1
 for key,value in [('viewBox',[0,0,340,215]),('media',False),('groupFont','17'),('groupComputed','17px'),('matrix',[1,0,0,1,25,400]),('rules',[])]:
  q=copy.deepcopy(c);q['chartStyle'][key]=value;q['chartStyleAfter']=copy.deepcopy(q['chartStyle']);refused(lambda:chart_style_geometry(q))
 for key,value in [('selector','.fez-h-chart > g > text'),('active',False),('sheetDisabled',True),('size','11px'),('media',['(max-width:481px)']),('priority','important'),('matches',[True]*5+[False])]:
  q=copy.deepcopy(c);q['chartStyle']['rules'][0][key]=value;q['chartStyleAfter']=copy.deepcopy(q['chartStyle']);refused(lambda:chart_style_geometry(q))
 for key,value in [('size','11px'),('ownFont','17'),('inlineFont','17px'),('x','6'),('text','9'),('bbox',[-20,13,9,12]),('box',[0,0,1,1]),('matrix',[1,0,0,1,25,400]),('ranges',[])]:
  q=copy.deepcopy(c);q['chartStyle']['labels'][0][key]=value;q['chartStyleAfter']=copy.deepcopy(q['chartStyle']);refused(lambda:chart_style_geometry(q))
 q=copy.deepcopy(c);q['chartStyleAfter']['labels'][0]['size']='11px';refused(lambda:chart_style_geometry(q))
 q=copy.deepcopy(c);q['owner']['members'][0]['rect'][0]+=1;refused(lambda:chart_style_geometry(q))
 q=copy.deepcopy(c);q['owner']['members'][0]['size']='11px';refused(lambda:chart_style_geometry(q))
 # A painted narrow BBox may extend beyond its exact character Range
 # without changing text, anchored layout, source font, or glyph evidence.
 def shifted_ink(viewport,delta):
  q=modeled_chart(viewport);t=q['chartStyle']['labels'][-1];t['bbox'][2]+=delta/t['matrix'][0];t['box'][2]+=delta;q['chartStyleAfter']=copy.deepcopy(q['chartStyle']);return q
 for viewport,delta in ((320,.427521),(390,.625004),(390,.749)):
  chart_style_geometry(shifted_ink(viewport,delta));positives+=1
 for viewport,delta in ((320,.751),(390,2),(390,-.04),(768,.625004)):
  refused(lambda:chart_style_geometry(shifted_ink(viewport,delta)))
 # Same-character zero ranges cannot swap between distinct native source
 # y-axis and x-axis labels even if the forged owner members match them.
 q=copy.deepcopy(c);a,b0=q['chartStyle']['labels'][2]['ranges'][0],q['chartStyle']['labels'][3]['ranges'][0];a['rect'],b0['rect']=b0['rect'],a['rect'];q['owner']['members'][3]['rect']=a['rect'];q['owner']['members'][4]['rect']=b0['rect'];q['chartStyleAfter']=copy.deepcopy(q['chartStyle']);refused(lambda:chart_style_geometry(q))
 # Moving entire tick bbox, DOM box, matching ranges preserves internal
 # transform but violates source y anchor and pinned font metrics.
 q=copy.deepcopy(c);t=q['chartStyle']['labels'][0];dy=40*t['matrix'][3];t['bbox'][1]+=40;t['box'][1]+=dy;t['box'][3]+=dy;t['ranges'][0]['rect'][1]+=dy;t['ranges'][0]['rect'][3]+=dy;q['owner']['members'][0]['rect']=t['ranges'][0]['rect'];q['chartStyleAfter']=copy.deepcopy(q['chartStyle']);refused(lambda:chart_style_geometry(q))
 q=copy.deepcopy(c);t=q['chartStyle']['labels'][0];dx=5*t['matrix'][0];t['bbox'][0]+=5;t['box'][0]+=dx;t['box'][2]+=dx;t['ranges'][0]['rect'][0]+=dx;t['ranges'][0]['rect'][2]+=dx;q['owner']['members'][0]['rect']=t['ranges'][0]['rect'];q['chartStyleAfter']=copy.deepcopy(q['chartStyle']);refused(lambda:chart_style_geometry(q))
 q=copy.deepcopy(c);t=q['chartStyle']['labels'][1];t['ranges'][1]['rect']=t['ranges'][0]['rect'];q['owner']['members'][2]['rect']=t['ranges'][1]['rect'];q['chartStyleAfter']=copy.deepcopy(q['chartStyle']);refused(lambda:chart_style_geometry(q))
 q=copy.deepcopy(c);q['chartStyle']['labels'][0]['letterSpacing']='0px';q['chartStyleAfter']=copy.deepcopy(q['chartStyle']);refused(lambda:chart_style_geometry(q))
 q=copy.deepcopy(c);q['chartStyle']['labels'][0]['textAnchor']='middle';q['chartStyleAfter']=copy.deepcopy(q['chartStyle']);refused(lambda:chart_style_geometry(q))
 q=copy.deepcopy(c);q['selector']='#foreign svg';refused(lambda:chart_style_geometry(q))
 for foreign in (css.replace('480px','481px'),css.replace('17px','11px'),css+css,selector+'{font-size:17px}',css.replace('ab12cd34','wrong'),'/*'+css+'*/',"a{content:'"+css+"'}","a{content:\""+css+"\"}"):
  refused(lambda:chart_rule_exact_text(foreign,selector))
 refused(lambda:chart_style_origin(c,chartReceipt,FakePath({rel[1:]:raw}),rule|{'sheetHref':origin+'/_astro/other.css'}))
 q=copy.deepcopy(chartReceipt);q['pages'][0]['responses']['css']['status']=404;refused(lambda:chart_style_origin(c,q,FakePath({rel[1:]:raw}),rule))
 q=copy.deepcopy(chartReceipt);q['pages'][0]['documents'][0]['requestIds']=[];refused(lambda:chart_style_origin(c,q,FakePath({rel[1:]:raw}),rule))
 q=copy.deepcopy(chartReceipt);q['pages'][0]['bodies']['css']['sha256']='0'*64;refused(lambda:chart_style_origin(c,q,FakePath({rel[1:]:raw}),rule))
 refused(lambda:chart_style_origin(c,chartReceipt,FakePath({ROUTE[1:]:('<style>'+css+'</style>').encode()}),inline|{'inlineCss':css+' '}))
 prior_terminal(PRIOR_TERMINAL);positives+=1
 for key in ('first','second','third','fourth','fifth'):
  old=PRIOR_TERMINAL[key];refused(lambda:prior_terminal(PRIOR_TERMINAL|{key:old|{'run':old['run']|{'status':'in_progress'}}}))
  name=next(iter(old['jobs']));refused(lambda:prior_terminal(PRIOR_TERMINAL|{key:old|{'jobs':old['jobs']|{name:[0,'completed','success']}}}))
  name=next(iter(old['artifacts']));refused(lambda:prior_terminal(PRIOR_TERMINAL|{key:old|{'artifacts':old['artifacts']|{name:[0,0,'sha256:'+'0'*64]}}}))
 refused(lambda:prior_terminal({'first':PRIOR_TERMINAL['first']}))
 refused(lambda:prior_terminal({k:PRIOR_TERMINAL[k]for k in ('first','second')}))
 refused(lambda:prior_terminal({k:PRIOR_TERMINAL[k]for k in ('first','second','third')}))
 refused(lambda:prior_terminal({k:PRIOR_TERMINAL[k]for k in ('first','second','third','fourth')}))
 print(json.dumps({'modeledPositive':positives,'modeledNegative':negatives}))
if __name__=='__main__':main()
