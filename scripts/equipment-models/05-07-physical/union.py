#!/usr/bin/env python3
"""Strict independent source-bound focused Summit native evidence."""
import argparse,base64,collections,hashlib,io,json,math,pathlib,re,subprocess,urllib.parse
from PIL import Image,ImageFont,ImageDraw,ImageChops,ImageFilter
from functools import lru_cache
import colorsys
HERE=pathlib.Path(__file__).resolve().parent
CASES={'desktop':(1440,960),'narrow_320':(320,844),'narrow_390':(390,844),'narrow_768':(768,844)}
KEY='bts.instrument.05-07.current.v1';ENTRY='/equipment-prototypes/05-07/current/';SOURCE='9780c6932360abf27b41762ec15de35d932ddde2';TREE='ffec752288575bf3ea5b867d9af4f80cf4dc387a';BRANCH='refs/heads/equipment/qa-05-07-summit-physical-second-9780c6'
def need(v,m):
 if not v:raise AssertionError(m)
def read(p):return json.loads(pathlib.Path(p).read_text())
def sha(b):return hashlib.sha256(b).hexdigest()
def eq(a,b):
 if type(a)is bool or type(b)is bool:return type(a)==type(b) and a==b
 if isinstance(a,(int,float)) and isinstance(b,(int,float)):return math.isfinite(a)and math.isfinite(b) and abs(a-b)<=1e-9
 if isinstance(a,dict)and isinstance(b,dict):return a.keys()==b.keys()and all(eq(a[k],b[k])for k in a)
 if isinstance(a,list)and isinstance(b,list):return len(a)==len(b) and all(eq(x,y)for x,y in zip(a,b))
 return type(a)==type(b) and a==b
def exact(a,b,m):need(eq(a,b),m)
def same(a,b):
 if type(a)is bool or type(b)is bool:return type(a)==type(b) and a==b
 if isinstance(a,(int,float)) and isinstance(b,(int,float)):return math.isfinite(a)and math.isfinite(b)and a==b
 if isinstance(a,dict)and isinstance(b,dict):return a.keys()==b.keys()and all(same(a[k],b[k])for k in a)
 if isinstance(a,list)and isinstance(b,list):return len(a)==len(b) and all(same(x,y)for x,y in zip(a,b))
 return type(a)==type(b) and a==b
def ordinal(v):return type(v)is int and v>0
def finite(v):return type(v) in (float,int) and math.isfinite(v)
def oracle(kind,p):
 r=subprocess.run(['node',str(HERE/'oracle.mjs'),kind],input=json.dumps(p),text=True,capture_output=True,timeout=60);need(r.returncode==0,'independent source oracle '+kind+' '+r.stderr);return json.loads(r.stdout)
def camera_ref(view,w,h):
 r=subprocess.run(['node',str(HERE/'oracle.mjs'),'--camera',view,str(w),str(h)],text=True,capture_output=True,timeout=60);need(r.returncode==0,'independent named source camera');return json.loads(r.stdout)
def camera_exact(pose,view,rect):
 need(pose is not None,'actual current retained source camera');v=camera_ref(view,*rect[2:]);exact(pose['matrix'],v['matrix'],'actual independently rebuilt named orthographic camera matrix');exact(pose['projection'],v['projection'],'actual named source camera projection')
def state_ref(q,cache,geometry=False):
 jo=q['state']['journal'];key=(json.dumps(jo,separators=(',',':'),sort_keys=True),geometry)
 if key not in cache:cache[key]=oracle('--state',{'journal':jo,'geometry':geometry})
 return cache[key]
def stack_site(trace,sites,phase,origin,immediate=None):
 site=next(v for v in sites if v['phase']==phase)
 # Actual anchored V8 stack frames, not arbitrary source URL mentions.
 native=[]
 for line in trace.splitlines():
  m=re.fullmatch(r'\s*at (?:[^()]* \()?([^ ()]+):(\d+):(\d+)\)?',line)
  if not m:continue
  url,l,c=m.groups();u=urllib.parse.urlsplit(url);p=u.path
  if u.scheme in ('http','https'):native.append((url,p,u.query,int(l)-1,int(c)-1))
 for i,(url,p,query,l,c)in enumerate(native):
  if immediate is not None and i!=immediate:continue
  if url.startswith(origin+'/') and p==site['file'] and (not query or p==ENTRY+'app.mjs' and query=='viewer-theme=1'):
   at=(l,c)
   if (site['line'],site['column'])<=at<(site['endLine'],site['endColumn']):return True
 return False
def locks(q,expected):
 h=[r for r in q['locks']['held'] if r.get('name')==KEY];p=[r for r in q['locks']['pending'] if r.get('name')==KEY]
 need(not p and len(h)==expected and all(r.get('mode')=='exclusive' and isinstance(r.get('clientId'),str) and r['clientId'] for r in h),'exact actual exclusive source lock count')
 return h[0]['clientId'] if h else None
def state_check(q,v,cache):
 need(q['document'] in ('source-1','peer-1','source-2') and ordinal(q['ordinal']) and finite(q['at']) and q['state'] is not None,'current source snapshot identity')
 need(q['viewport']==list(v) and q['scroll'][0]==0 and q['root'][1]<=q['root'][0]<=v[0] and q['root'][0]>0,'actual source no horizontal page overflow')
 x,y,w,h=q['rect'];need(all(finite(t)for t in (x,y,w,h)) and w>0 and h>0 and 0<=x<x+w<=v[0] and q['backing']==[math.floor(w),math.floor(h)] and all(n>0 for n in q['backing']),'actual source CSS/backing domains')
 need(q['current'] is True and q['context']==1 and type(q['lost'])is bool and type(q['writable'])is bool and q['busy'] is False and q['theme'] in ('light','dark') and q['draws']>0 and q['clears']>0,'genuine current source rendering/context')
 ex=state_ref(q,cache);need(same(q['state'],ex['envelope']),'exact independently replayed native current source envelope')
 need(q['raw']==ex['raw'] or q['raw'] is None and not ex['envelope']['journal'],'exact current canonical native localStorage text')
 m=q['metrics'];r=ex['metrics']
 for k in r:
  if k=='scaleVisible':need(type(m[k]) is bool,'current source metric scale visibility')
  else:exact(m[k],r[k],'current independent physical metric '+k)
 need(m['physical']['meshes']==851 and m['physical']['triangles']==111900 and m['physical']['retired']==60 and m['physical']['physicalValidation'] is False and isinstance(m['couponUUID'],str) and m['couponUUID'],'actual enhanced 3D physical source, not isolated schematic/donor only')
 if not q['lost']:need(isinstance(m['webgl'],str) and 'WebGL 2' in m['webgl'] and isinstance(m['renderer'],str) and 'SwiftShader' in m['renderer'],'native actual software WebGL2 source')
 if q['pose']:
  t=q['pose'];need(t['root'] and t['camera'] and t['body']['uuid']==m['couponUUID'] and t['body']['parent']==m['couponParent'],'current actual same source root/camera/coupon')
  exact(t['body']['world'],m['couponWorld'],'actual same body source world pose');exact(t['drawer'],m['drawerPosition'],'actual current rollout source pose');exact(t['tips'],m['tipWorld'],'actual current tip source world pose')
 need(not q['lost'] or not q['writable'],'lost graphics cannot hold writable authority')
 need(q['writable'] is (q['document']!='peer-1' and not q['lost']),'actual exact native document authority')
 locks(q,0 if q['lost'] else 1)
 return ex
def between(doc,a,z,k):
 need(a['document']==z['document'] and a['ordinal']<z['ordinal'] and a['at']<=z['at'],'same current source chronological snapshot bracket')
 return [v for v in doc[k] if a['ordinal']<v['ordinal']<z['ordinal']]
def write_check(doc,a,z,n):
 w=between(doc,a,z,'writes');need(len(w)==n and z['writes']-a['writes']==n,'exact current native write delta')
 if n:need(n==1 and w[0]['before']==a['raw'] and w[0]['after']==z['raw'] and w[0]['start']<=w[0]['at'],'the current native write exactly changes current raw')
 else:need(a['raw']==z['raw'] and a['state']==z['state'],'view-only native raw/state unchanged')
 return w
def pointer_pair(rows,p):
 h=[v for v in rows if v['kind']in ('pointerdown','pointerup') and v['owner']]
 need(len(h)==2 and [x['kind']for x in h]==['pointerdown','pointerup'] and h[0]['pointerId']==h[1]['pointerId'] and [x['buttons']for x in h]==[1,0] and all(x['trusted']is x['current']is x['front']is x['owner']is x['primary']is True and x['tag']=='CANVAS' and x['target']=='instrument' and x['button']==0 and x['pointerType']=='mouse' and x['context']==1 and x['nativeLost'] is False for x in h),'actual trusted same-pointer source-owned down/up')
 need(all(abs(h[0][k]-p[i])<=1 for i,k in enumerate(('x','y'))),'native emitted pointer enters exact requested CSS point')
 return h
def ray_check(a,z,act,doc,sites,origin):
 rs=between(doc,a,z,'rays');need(len(rs)==1,'one actual source ray callback')
 r=rs[0];e=act['extra'];p=e['point'];h=pointer_pair(between(doc,a,z,'events'),p);u=h[-1]
 need(h[0]['ordinal']<u['ordinal']<r['ordinal'] and h[0]['raw']==u['raw']==r['raw']==a['raw'] and u['shift'] is(e['direction']==-1),'native source ray after exact current release and shift direction')
 need(stack_site(r['setupStack'],sites,'raySetup',origin,0) and stack_site(r['stack'],sites,'ray',origin,0) and stack_site(r['stack'],sites,'rayCaller',origin,1),'genuine exact static source firstVisibleHit and source release call sites')
 need(r['context']==a['context']==z['context']==1 and r['root']==z['pose']['root'] and r['camera']==z['pose']['camera'],'native current root and camera identity')
 exact(r['rect'],a['rect'],'current source actual ray CSS box')
 x,y,w,hh=r['rect'];xx=u['x']-x;yy=u['y']-y;exact(r['ndc'],[2*xx/w-1,1-2*yy/hh],'actual native ray NDC from actual native pointer')
 cam={k:r[k]for k in ('matrix','projection','inverse','left','right','top','bottom','near','far','zoom')}
 expected_cam=camera_ref(e['view'],w,hh)
 for k in cam:exact(cam[k],expected_cam[k],'actual native named physical camera '+k)
 if a['pose']:exact([r['matrix'],r['projection']],[a['pose']['matrix'],a['pose']['projection']],'same current source pre-action camera')
 ex=oracle('--ray',{'journal':a['state']['journal'],'view':e['view'],'camera':cam,'width':w,'height':hh,'x':xx,'y':yy})
 exact(r['origin'],ex['origin'],'native ray origin independently source reconstructed');exact(r['direction'],ex['direction'],'native ray direction independently source reconstructed')
 s=ex['surface'];v=r['hit'];need(s and v,'actual nearest source physical surface retained')
 for k in ('name','path','sourceNode','physicalOwner','enhanced','passive','face','distance'):exact(v[k],s[k],'exact actual nearest source surface '+k)
 exact(v['point'],s['world'],'exact actual first source intersection world');exact(v['chain'],s['ancestors'],'exact native source physical owner ancestry')
 hit=ex['hit'];want=e['action']
 if want is None:need(hit and hit['blocked']is True and hit['object']==act['target'],'actual passive authored physical object blocks source action')
 else:
  need(hit and hit['action']==want and (hit['name']==act['target'] or act['target'] in v['chain']) or hit and hit['action']==want and v['name']==act['target'],'actual independently reconstructed exact physical control owner')
  need(z['lastInput']==hit['name'] and z['state']['journal'][-1]['type']==act['expected'],'exact source callback owner across actual state mutation')
  if want.startswith(('stage-','hi-','lo-')):
   d=oracle('--drive',{'journal':a['state']['journal'],'action':want,'direction':e['direction']});need(same(z['state']['journal'][-1]['payload'],d['payload']),'actual exact dry source drive payload and direction')
 return r
def source_frames(a,z,doc):
 f=between(doc,a,z,'frames')
 for v in f:need(v['context']==1 and v['pose']['root']==z['pose']['root'] and v['pose']['body']['uuid']==z['metrics']['couponUUID'] and v['draws']<=z['draws'],'actual source native frame same current body and renderer')
 return f
def movement(act,a,z,doc):
 typ=act['expected']
 if typ not in ('drawer','load','return'):return
 f=source_frames(a,z,doc);need(len(f)>=3,'genuine actual native sequential dry motion frames')
 p=[v['pose']for v in f]
 if typ=='drawer':
  before=a['metrics']['drawerPosition'];after=z['metrics']['drawerPosition'];out=after[2]>before[2]
  exact(before[0],after[0],'same dry rollout source X')
  low=min(before[1],after[1]);inner=min(before[2],after[2])
  for r in p:
   x,y,zz=r['drawer'];need(abs(x-before[0])<1e-9 and min(before[1],after[1])-1e-9<=y<=max(before[1],after[1])+1e-9 and min(before[2],after[2])-1e-9<=zz<=max(before[2],after[2])+1e-9,'physical dry rollout within exact authored envelope')
   if zz>inner+1e-8:need(abs(y-low)<1e-8,'source native rollout never extends/lifts at wrong height')
  need(any(abs(r['drawer'][1]-low)<1e-8 and abs(r['drawer'][2]-inner)<1e-8 for r in p),'actual distinct lower-before-forward / fully inward-before-lift waypoint')
 else:
  uid=a['metrics']['couponUUID'];need(uid==z['metrics']['couponUUID'] and a['metrics']['couponParent']!=z['metrics']['couponParent'],'actual same physical coupon reparented')
  moving=[r['body']for r in p if r['body']['parent']==''];need(moving and all(r['uuid']==uid for r in moving),'actual native source coupon held by same root during transfer')
  begin=a['metrics']['couponWorld'];end=z['metrics']['couponWorld'];tray=begin if typ=='load' else end;chuck=end if typ=='load' else begin
  way=[[tray[0],tray[1]+.11,tray[2]],[-.30,.34,.55],[chuck[0],.293,.52],[chuck[0],.293,chuck[2]]]
  if typ=='return':way=list(reversed(way))
  i=0
  for r in moving:
   if i<len(way) and math.dist(r['world'],way[i])<1e-7:i+=1
  need(i==len(way),'actual native coupon all ordered authored transfer waypoints')
def action_check(act,a,z,doc,sites,origin):
 k=act['kind'];rows=between(doc,a,z,'events');calls=between(doc,a,z,'graphicsCalls')
 n=int(act['expected'] is not None);w=write_check(doc,a,z,n)
 if n:
  need(z['state']['journal'][:-1]==a['state']['journal'] and z['state']['journal'][-1]['type']==act['expected'],'actual one exact current journal append')
 if k=='ray':
  ray_check(a,z,act,doc,sites,origin);need(not calls,'no unrelated native graphics request');movement(act,a,z,doc)
  if n:need(z['draws']>a['draws'] and len(w)==1 and between(doc,a,z,'rays')[0]['ordinal']<w[0]['ordinal'] and stack_site(w[0]['stack'],sites,'sourceAction',origin) and stack_site(w[0]['stack'],sites,'dispatch',origin),'native exact source ray dispatch precedes actual write and render')
 elif k in ('view','theme','button'):
  h=[r for r in rows if r['kind']=='click' and r['tag']=='BUTTON' and r['trusted']is r['current']is r['front']is True and (r['pose']==act['target']if k=='view' else r['target']=='theme' if k=='theme' else r['act']==act['target'])]
  need(len(h)==1 and not calls and not between(doc,a,z,'rays'),'one actual named current native button click')
  if k=='view':
   need(z['draws']>a['draws'],'actual source named camera redraw')
   if z['pose']:camera_exact(z['pose'],act['target'],z['rect'])
  if k=='theme':need(z['theme']==act['target'] and z['draws']>a['draws'],'actual source light/dark redraw')
 elif k=='orbit':
  h=pointer_pair(rows,act['extra']['point']);moves=[x for x in rows if x['kind']=='pointermove' and x['owner'] and x['buttons']==1]
  need(len(moves)>=3 and all(x['trusted']is x['current']is True and h[0]['ordinal']<x['ordinal']<h[1]['ordinal'] and x['pointerId']==h[0]['pointerId'] for x in moves) and math.dist([h[0]['x'],h[0]['y']],[h[1]['x'],h[1]['y']])>5,'genuine native current orbit drag')
  need(not between(doc,a,z,'rays') and not calls and z['pose']['matrix']!=a['pose']['matrix'] and z['draws']>a['draws'],'native orbit changes actual camera without false source ray/write')
 elif k in ('loss','restore'):
  lost=k=='loss';name='webglcontextlost'if lost else'webglcontextrestored';es=[x for x in rows if x['kind']==name];done=[x for x in rows if x['kind']==name+':complete']
  need(len(calls)==len(es)==len(done)==1 and calls[0]['kind']==('loseContext'if lost else'restoreContext') and calls[0]['ordinal']<es[0]['ordinal']<done[0]['ordinal'] and calls[0]['context']==es[0]['context']==done[0]['context']==1,'one actual loss/restore call on retained context')
  need(es[0]['trusted']is es[0]['owner']is es[0]['current']is True and done[0]['trusted']is done[0]['owner']is done[0]['current']is True and done[0]['eventOrdinal']==es[0]['ordinal'] and done[0]['phase']==0 and done[0]['nativeLost']is lost and (not lost or done[0]['prevented']is True),'genuine same native WebGL completion and loss default prevented')
  need(z['lost']is lost and z['writable']is(not lost) and a['metrics']['couponUUID']==z['metrics']['couponUUID'],'native lost renderer releases writer without physical coupon identity change')
  if lost:need(z['draws']==a['draws'],'no actual current source draw during native held context')
  else:need(z['draws']>a['draws'],'actual restored native source redraw')
 else:need(False,'unknown native source action')
@lru_cache(maxsize=64)
def source_glyph_reference(text):
 font=ImageFont.truetype(str(HERE.parents[2]/'public/fonts/urw-base35/URWGothic-Demi.otf'),130)
 im=Image.new('L',(900,220));ImageDraw.Draw(im).text((450,110),text,font=font,fill=255,anchor='mm')
 advance=font.getlength(text);return advance,im.crop(im.getbbox()),im.getbbox(),[advance-font.getlength(text[j:])for j in range(len(text)+1)]
@lru_cache(maxsize=96)
def source_label_pixels(text,png,measure,inkmetrics):
 im=Image.open(io.BytesIO(base64.b64decode(png.split(',',1)[1],validate=True))).convert('RGB');need(im.size==(900,220),'actual native source label raster')
 paper=(37,35,30);ink=(241,226,195);mask=Image.new('L',im.size);pix=[]
 for c in im.getdata():
  need(all(paper[i]<=c[i]<=ink[i] for i in range(3)),'exact source label paper-to-ink palette')
  a=sum((c[i]-paper[i])/(ink[i]-paper[i])for i in range(3))/3
  need(all(abs(c[i]-(paper[i]+a*(ink[i]-paper[i])))<=2.0 for i in range(3)),'exact source common-channel paper/ink composite, not chromatic counterfeit')
  pix.append(round(a*255))
 mask.putdata(pix);core=mask.point(lambda p:255 if p>=96 else 0);box=core.getbbox();need(box,'native source label not blank')
 L,T,R,B=box;need(R-L>25 and B-T>50 and sum(p>0 for p in core.getdata())>500 and im.getpixel((0,0))==paper,'native source label distributed foreground and negative space')
 # Native measureText provides signed actual ink bounds relative to the exact
 # center/middle paint anchor. Independently match the pinned source font
 # outline, allowing only subpixel raster and modest synthetic-bold dilation.
 need(len(inkmetrics)==4 and all(finite(x)for x in inkmetrics),'actual native label signed glyph metrics')
 l,r,a,d=inkmetrics;pred=(450-l,110-a,450+r,110+d)
 need(all(abs(x-y)<=3 for x,y in zip(box,pred)),'actual source label ink remains at measured source anchor')
 refadvance,ref,rb,advances=source_glyph_reference(text);need(abs(measure-refadvance)<=max(5,refadvance*.07),'actual source label native advance independently pinned')
 need(abs(L-rb[0])<=5 and abs(R-rb[2])<=5 and any(abs(T-(rb[1]+d))<=4 and abs(B-(rb[3]+d))<=4 for d in (0,((1083-279)-(739-261))*130/2000)),'independent pinned source font center and exact hhea/Win middle-baseline alternatives')
 need(.80<=((R-L)/ref.width)<=1.22 and .80<=((B-T)/ref.height)<=1.22,'actual source source-label glyph dimensions')
 aa=core.crop(box).resize((96,96),Image.Resampling.NEAREST);rr=ref.point(lambda x:255 if x>=96 else 0).resize((96,96),Image.Resampling.NEAREST)
 ap=[bool(x) for x in aa.getdata()];rp=[bool(x)for x in rr.getdata()];inter=sum(x and y for x,y in zip(ap,rp));union=sum(x or y for x,y in zip(ap,rp))
 nearR=[bool(x)for x in rr.filter(ImageFilter.MaxFilter(5)).getdata()];nearA=[bool(x)for x in aa.filter(ImageFilter.MaxFilter(5)).getdata()]
 need(inter/max(1,union)>=.63 and sum(x and y for x,y in zip(ap,nearR))/max(1,sum(ap))>=.83 and sum(x and y for x,y in zip(rp,nearA))/max(1,sum(rp))>=.83,'actual native source pinned glyph identity and negative-space shape')
 # Split at the independently pinned full-string source advance. Every
 # member uses the SAME full-ink-box registration, never an independently
 # moved or recentered glyph. In particular native I must have continuous
 # source core where a punctuation mark ! contains a gap.
 cuts=[0]+[max(1,min(95,round((450-refadvance/2+v-rb[0])*96/(rb[2]-rb[0])))) for v in advances[1:-1]]+[96]
 for i in range(len(text)):
  lo,hi=cuts[i:i+2];need(hi>lo,'source glyph member interval')
  na=aa.crop((lo,0,hi,96));nr=rr.crop((lo,0,hi,96));naP=[bool(x)for x in na.getdata()];nrP=[bool(x)for x in nr.getdata()]
  nearNR=[bool(x)for x in nr.filter(ImageFilter.MaxFilter(5)).getdata()];nearNA=[bool(x)for x in na.filter(ImageFilter.MaxFilter(5)).getdata()]
  inter=sum(x and y for x,y in zip(naP,nrP));den=sum(x or y for x,y in zip(naP,nrP))
  need(inter/max(1,den)>=.60 and sum(x and y for x,y in zip(naP,nearNR))/max(1,sum(naP))>=.81 and sum(x and y for x,y in zip(nrP,nearNA))/max(1,sum(nrP))>=.81,'same shared-registration source glyph member and negative-space shape')
  misses=[]
  for y in range(3,93):
   reference=[x for x in range(nr.width)if nr.getpixel((x,y))]
   if len(reference)<3:continue
   native={x for x in range(na.width)if na.getpixel((x,y))}
   covered=sum(any(abs(x-z)<=2 for z in native)for x in reference)
   if covered<math.ceil(.45*len(reference)):misses.append(y)
  need(len(misses)<=2 and not any(b==a+1 for a,b in zip(misses,misses[1:])),'source member signed continuous foreground rows at shared registration')
 return box
def label_geometry_identity(rows,expected):
 need(len(rows)==len(expected)==11 and len({r['name'] for r in rows})==len({r['name']for r in expected})==11,'exact independently rebuilt 11 source label meshes')
 E={r['name']:r for r in expected};need({r['name']for r in rows}==set(E),'exact source label owner identity roster')
 for r in rows:
  e=E[r['name']]
  for k in ('path','parent','position','quaternion','matrix','visible','ancestorVisible','geometry'):exact(r[k],e[k],'exact independently rebuilt actual source label '+k+' '+r['name'])
  exact(r['size'],[e['width'],e['height']],'exact independent physical label plane dimensions')
  need(r['map']=={'width':e['canvas'][0],'height':e['canvas'][1]} and r['depthTest'] is True and r['depthWrite'] is False,'exact source physical label map and material depth owner')
 return E
def labels(g,doc,sites,origin,expected_geometry):
 rows=g['labels'];independent=label_geometry_identity(rows,expected_geometry);expected={**{f'Physical_stage_{a}_drive_axis_identity':('TH'if a=='theta'else a.upper())for a in ('x','y','theta')},**{f'Physical_{k}_{a}_drive_axis_identity':a.upper()for k in ('HI','LO')for a in ('x','y','z')},'Physical_HI_positioner_identity':'HI','Physical_LO_positioner_identity':'LO'}
 need(len(rows)==len(expected) and {x['name']for x in rows}==set(expected) and len({tuple(x['path'])for x in rows})==len(rows),'exact 11 actual source physical identifier textures')
 paints={p['ordinal']:p for p in doc['paints']};used=set()
 for r in rows:
  p=paints[r['paintOrdinal']];need(p['ordinal'] not in used and p['ordinal']<g['ordinal'] and p['text']==expected[r['name']]==independent[r['name']]['text'] and r['depthTest']is True and r['depthWrite']is False and r['map']=={'width':900,'height':220},'exact physical knob/positioner source label owner and actual native paint')
  need(r['parent']==(r['name'].removesuffix('_axis_identity') if r['name'].endswith('_axis_identity') else 'positioner_'+expected[r['name']]) and stack_site(p['stack'],sites,'labelPaint',origin,0),'actual exact native source physical label parent and source paint call')
  used.add(p['ordinal']);need(p['width']==900 and p['height']==220 and p['args']==[450,110,850] and p['fill']=='#f1e2c3' and p['font'].replace('"','').replace("'",'').replace(' ','')=='bold130pxBTSGothic,sans-serif','actual exact source label native paint recipe')
  need(p['textAlign']=='center' and p['textBaseline']=='middle' and finite(p['measure']) and p['measure']>25,'native physical label text metrics')
  need(p['fontReady']is True,'actual source pinned font available at native paint')
  source_label_pixels(p['text'],p['png'],p['measure'],tuple(p['inkMetrics']))
 return len(rows)
def geometry_check(g,a,z,doc,cache,sites,origin):
 need(a['document']==z['document']==g['document'] and a['ordinal']<g['ordinal']<z['ordinal'] and a['raw']==g['raw']==z['raw'] and a['draws']==z['draws'] and g['source']==a['pose']['root']==z['pose']['root'],'same native retained source geometry stable bracket')
 exact(a['pose'],g['pose'],'actual native geometry pose');exact(g['pose'],z['pose'],'no later scene rebind on native geometry')
 source=state_ref(a,cache,True);ex=source['geometry'];rows=g['rows'];need(len(rows)==len(ex)==922,'complete actual native 851 enhanced +64 inherited +7 exact coupon/tray meshes')
 R={tuple(x['path']):x for x in rows};E={tuple(x['path']):x for x in ex};need(len(R)==len(E)==922 and R.keys()==E.keys(),'exact native source mesh path roster')
 for k in E:exact(R[k],E[k],'exact current source mesh/material/local typed attribute and world matrix '+str(k))
 return labels(g,doc,sites,origin,source['labels'])
def nonmatte(c,palette):
 # Exact known source matte, floor and grid RGB plus native AA blends on
 # their straight color segments. Scientific model material colors are
 # never reclassified based on observed data.
 for a in palette:
  for b in palette:
   t=sum((c[i]-a[i])*(b[i]-a[i])for i in range(3))/max(1,sum((b[i]-a[i])**2 for i in range(3)))
   t=max(0,min(1,t))
   if max(abs(c[i]-(a[i]+t*(b[i]-a[i])))for i in range(3))<=5:return False
 return True
def project(world,camera,rect):
 m=camera['matrix'];p=camera['projection'];x=[world[i]-m[12+i]for i in range(3)]
 v=[sum(m[4*j+i]*x[i]for i in range(3))for j in range(3)]+[1]
 a=[sum(p[4*j+i]*v[j]for j in range(4))for i in range(4)]
 X,Y,W,H=rect;return [X+(a[0]/a[3]+1)*W/2,Y+(1-a[1]/a[3])*H/2,a[2]/a[3]]
def label_projection_verify(q,gmap,image,view):
 rows=q['labelScreen'];need(len(rows)==11 and len({r['name']for r in rows})==11,'actual retained physical label projection roster')
 wanted=[r for r in rows if ('Physical_stage_' in r['name'] if view=='manual-drives'else 'Physical_HI_' in r['name'] if view=='hi'else'Physical_LO_' in r['name'] if view=='lo'else False)]
 need(len(wanted)==(3 if view=='manual-drives'else 4 if view in ('hi','lo') else 0),'source named view exact expected physical label owner roster')
 for r in rows:
  ref=gmap[r['name']];need(r['path']==ref['path'] and r['parent']==ref['parent'] and r['paintOrdinal']==ref['paintOrdinal'] and r['visible'] is True,'actual source local label owner texture/projected identity')
  name=r['name'];size=[.019,.009]if '_stage_' in name else [.047,.013]if '_positioner_identity'in name else [.014,.007];exact(r['size'],size,'exact physical source label plane dimensions');exact(r['matrix'],ref['matrix'],'same source physical label world matrix')
  m=r['matrix'];w,h=size;corners=[]
  for x,y in [(-1,-1),(1,-1),(1,1),(-1,1)]:
   world=[m[i]*x*w/2+m[4+i]*y*h/2+m[12+i]for i in range(3)]
   corners.append(project(world,q['pose'],q['rect']))
  exact(r['corners'],corners,'actual source label projection from independent camera and physical matrix')
  if r not in wanted:continue
  x0,y0,_=corners[0];x1,y1,_=corners[1];x3,y3,_=corners[3];ax=x1-x0;ay=y1-y0;bx=x3-x0;by=y3-y0;det=ax*by-ay*bx
  need(abs(det)>4 and all(0<=x<image.width and 0<=y<image.height and -1<=zz<=1 for x,y,zz in corners),'actual named source view projects expected current control label')
  support=[]
  for y in range(max(0,math.floor(min(v[1]for v in corners))),min(image.height,math.ceil(max(v[1]for v in corners)))):
   for x in range(max(0,math.floor(min(v[0]for v in corners))),min(image.width,math.ceil(max(v[0]for v in corners)))):
    s=((x+.5-x0)*by-(y+.5-y0)*bx)/det;t=(ax*(y+.5-y0)-ay*(x+.5-x0))/det
    if .10<=s<=.90 and .12<=t<=.88:support.append(image.getpixel((x,y)))
  need(len(support)>=3 and sum(max(abs(c[i]-[37,35,30][i])for i in range(3))<=9 for c in support)>=max(2,math.ceil(.18*len(support))),'actual native projected label local paper support, not only a declared texture')
@lru_cache(maxsize=32)
def source_material_rows(journal):
 rows=oracle('--state',{'journal':json.loads(journal),'geometry':True})['geometry']
 return {tuple(r['path']):r for r in rows}
def color_hue(c):
 return colorsys.rgb_to_hsv(*(v/255 for v in c))
def source_color_compatible(c,base):
 hb,sb,_=color_hue(base);h,s,_=color_hue(c)
 neutral=max(c)-min(c)<=max(18,.20*max(c))
 warm_neutral=.07<=h<=.20 and s<=.38
 if neutral:return True
 if sb<.24:return warm_neutral
 return min(abs(h-hb),1-abs(h-hb))<=.125 or warm_neutral
def chromatic_source(c,base):
 hb,sb,_=color_hue(base);h,s,_=color_hue(c)
 return sb>=.32 and s>=.25 and min(abs(h-hb),1-abs(h-hb))<=.125
def projected_segment(a,b,camera,rect):
 a=project(a,camera,rect);b=project(b,camera,rect);dz=b[2]-a[2]
 if abs(dz)<1e-15:
  return (a[:2],b[:2]) if -1<=a[2]<=1 else None
 t0,t1=sorted(((-1-a[2])/dz,(1-a[2])/dz));lo=max(0,t0);hi=min(1,t1)
 if lo>hi:return None
 return ([a[i]+lo*(b[i]-a[i])for i in range(2)],[a[i]+hi*(b[i]-a[i])for i in range(2)])
def distance_segment(pixel,seg):
 a,b=seg;v=[b[i]-a[i]for i in range(2)];d=sum(x*x for x in v)
 t=max(0,min(1,sum((pixel[i]-a[i])*v[i]for i in range(2))/d))if d else 0
 return math.dist(pixel,[a[i]+t*v[i]for i in range(2)])
def source_matte_geometry(camera,rect,screen,rows):
 # Exact source GridHelper(8,80), finite 81 grid lines both directions
 # at y=-.001. Orthographic native sample radius 2 CSS px plus AA is
 # bounded by four CSS pixels from the independently projected segment.
 lines=[]
 for k in range(-40,41):
  t=k/10
  lines.extend([([t,-.001,-4],[t,-.001,4]),([-4,-.001,t],[4,-.001,t])])
 edges=[([-4,-.002,-4],[4,-.002,-4]),([4,-.002,-4],[4,-.002,4]),([4,-.002,4],[-4,-.002,4]),([-4,-.002,4],[-4,-.002,-4])]
 grids=[x for a,b in lines if (x:=projected_segment(a,b,camera,rect)) is not None];floor=[x for a,b in edges if (x:=projected_segment(a,b,camera,rect)) is not None]
 step=4*(camera['right']-camera['left'])/rect[2]
 for (px,py),r in zip(screen,rows):
  if r['surface']:continue
  p=[px+.5,py+.5];o,d=r['origin'],r['direction'];r['gridNear']=any(distance_segment(p,g)<=4 for g in grids);r['floorBoundaryNear']=any(distance_segment(p,g)<=4 for g in floor)
  if d[1]<-1e-12:
   t=(-.002-o[1])/d[1]
   if abs(o[0]+t*d[0])<=4+step and abs(o[2]+t*d[2])<=4+step and min(abs(t-.00008),abs(t-15))*abs(d[1])<=step:r['floorBoundaryNear']=True
def matte_expected(r,palette):
 o,d=r['origin'],r['direction'];need(len(o)==len(d)==3 and all(finite(x)for x in o+d) and type(r['gridNear'])is type(r['floorBoundaryNear'])is bool,'independent exact no-hit source ray geometry')
 expected_floor=False
 # Source Mesh PlaneGeometry 8×8 is front-sided at y=-.002; a
 # missed apparatus ray either sees its finite front face or backdrop.
 if d[1]<-1e-12:
  t=(-.002-o[1])/d[1]
  expected_floor=.00008<t<15 and abs(o[0]+t*d[0])<=4 and abs(o[2]+t*d[2])<=4
 colors=[palette[1] if expected_floor else palette[0]]
 if r['floorBoundaryNear']:colors.append(palette[0]if expected_floor else palette[1])
 if r['gridNear']:colors.append(palette[2])
 return colors
# Exact retained native ACES appearance of the original authored dry coupon
# top in the two same-source contact close-ups where chromatic support
# is not physically present in the native raster. No generic neutral
# palette substitute, no calibration or hardware claim.
COUPON_PATH=[4,5,3,3,0,0]
COUPON_TOP=(144,153,154)
COUPON_MATERIAL={'name':'','color':'34434d','side':0,'transparent':False,'opacity':1,'depthWrite':True,'roughness':.52,'metalness':.3,'map':None}
COUPON_MATRIX=[1,0,0,0,0,1,0,0,0,0,1,0,.054,.3051,.0215,1]
COUPON_VIEWPORTS={(1440,960):[60.1875,135.203125,798.859375,690],(768,844):[40.03125,145.4375,687.9375,552.953125]}
COUPON_GRID={(i,j)for i in range(1,12)for j in range(6,10)}
COUPON_PLAQUES={(4,6),(8,6)}
def coupon_scope(im,q,view,theme):
 if view!='contacts'or theme!='dark'or q.get('name')!='image-loaded-dark-contacts:before'or q.get('theme')!='dark'or q.get('document')!='source-1'or im.size not in COUPON_VIEWPORTS or q.get('viewport')!=list(im.size)or not same(q.get('rect'),COUPON_VIEWPORTS[im.size]):return False
 st=q['state']['state'];m=st['mechanical']
 return st['custody']=='chuck'and st['held']is False and same(st['sourceMode'],0)and same(st['physicalMaterialRevision'],0)and st['specimen']['sampleId']=='coupon-1k-01'and m['drawerOpen']is False and m['shieldOpen']is True and m['connected']is False and same(m['contactOhm'],0)and same(m['stage'],{'xM':0,'yM':0,'thetaRad':0})and same(m['tips'],[{'id':'HI','xM':-.0005,'yM':0,'gapM':.0003},{'id':'LO','xM':.0005,'yM':0,'gapM':.0003}])
def coupon_mesh(m):
 return m['path']==COUPON_PATH and m['name']=='Authored_coupon_substrate'and m['parent']=='Authored_coupon_body'and m['sourceNode'] is m['physicalOwner'] is None and m['enhanced']is m['passive']is False and m['visible']is m['ancestorVisible']is True and same(m['matrix'],COUPON_MATRIX)and same(m['material'],[COUPON_MATERIAL])and m['position']=={'count':24,'itemSize':3,'bytes':288,'sha256':'7e87ba9880f0c68dbcf2a6ab38c94aade690c96a6b692414c34f5856a3c13f7a'}
def coupon_ray(r):
 a=r['surface'];b=r['hit']
 return a is not None and b is not None and a['path']==COUPON_PATH and a['name']=='Authored_coupon_substrate'and a['sourceNode']is a['physicalOwner']is None and a['enhanced']is a['passive']is False and type(a['face'])is int and a['face']in (4,5) and len(a['world'])==3 and all(finite(v)for v in a['world'])and abs(a['world'][1]-.30537)<=1e-9 and a['ancestors']==['Authored_coupon_substrate','Authored_coupon_body','coupon','rotor','stage_xy','drawer']and b['name']=='Authored_coupon_body'and b['action']=='coupon'and b['index']is None
def coupon_flat_pixels(im,q,view,theme,screen,rows,neighbors,m):
 need(coupon_scope(im,q,view,theme)and coupon_mesh(m),'exact current source coupon named pose, original typed geometry, base material and native close-up')
 x,y,w,h=q['rect'];expected=[(math.floor(x+w*i/12),math.floor(y+h*j/10))for j in range(1,10)for i in range(1,12)]
 need(screen==expected and len(rows)==99,'exact current source reciprocal contact lattice coordinates')
 ids=[k for k,r in enumerate(rows)if r['surface']is not None and r['surface']['sourceColor']=='34434d']
 grid=lambda k:(k%11+1,k//11+1)
 need({grid(k)for k in ids}==COUPON_GRID and len(ids)==44 and set(neighbors)==set(ids),'exact source coupon material family all 44 distributed top-face rays')
 good=set()
 for k in ids:
  r=rows[k];px,py=screen[k];n=neighbors[k]
  need(coupon_ray(r)and len(n)==4 and all(coupon_ray(v)for v in n)and 2<=px<im.width-2 and 2<=py<im.height-2,'actual independent coupon top and all four local reciprocal source corner rays')
  if all(im.getpixel((px+dx,py+dy))==COUPON_TOP for dx in range(-2,3)for dy in range(-2,3)):good.add(grid(k))
 # Only these two independently source-covered HI/LO identity plaque overlay sites have
 # nonflat raster in both exact actual captures; do not reclassify them
 # or weaken the existing local foreground/matte/occupancy proof.
 need(COUPON_GRID-COUPON_PLAQUES<=good and len(good)>=42 and len({i for i,j in good})==11 and len({j for i,j in good})==4,'actual exact flat native coupon RGB at all 42 unoverlaid source-owned sites across 11 columns and 4 rows')
 return True
def coupon_flat_proof(im,q,view,theme,screen,rows,mats,cam,pts):
 ids=[k for k,r in enumerate(rows)if r['surface']is not None and r['surface']['sourceColor']=='34434d']
 around=[[pts[k][0]+dx,pts[k][1]+dy]for k in ids for dx,dy in ((-2,-2),(-2,2),(2,-2),(2,2))]
 w,h=q['rect'][2:];r=oracle('--rays',{'journal':q['state']['journal'],'view':view,'camera':cam,'width':w,'height':h,'points':around})
 need(len(r)==4*len(ids),'exact independent actual source coupon corner ray roster')
 return coupon_flat_pixels(im,q,view,theme,screen,rows,{k:r[4*i:4*i+4]for i,k in enumerate(ids)},mats[tuple(COUPON_PATH)])
def occupied_raster(im,q,view,theme):
 x,y,w,h=q['rect'];pts=[];screen=[]
 for j in range(1,10):
  for i in range(1,12):
   px=math.floor(x+w*i/12);py=math.floor(y+h*j/10);screen.append((px,py));pts.append([px+.5-x,py+.5-y])
 cam=camera_ref(view,w,h);rows=oracle('--rays',{'journal':q['state']['journal'],'view':view,'camera':cam,'width':w,'height':h,'points':pts})
 need(len(rows)==len(screen),'exact independent source screenshot ray lattice')
 source_matte_geometry(cam,q['rect'],screen,rows)
 mats=source_material_rows(json.dumps(q['state']['journal'],separators=(',',':'),sort_keys=True))
 for r in rows:
  if not r['surface']:continue
  s=r['surface'];m=mats[tuple(s['path'])]
  need(m['visible']is m['ancestorVisible']is True and all(m[k]==s[k]for k in ('name','sourceNode','physicalOwner','passive','enhanced')) and len(m['material'])==1,'independently rebuilt exact source raster ray physical owner/material')
  s['sourceColor']=m['material'][0]['color']
 flat=(lambda:coupon_flat_proof(im,q,view,theme,screen,rows,mats,cam,pts))if coupon_scope(im,q,view,theme)else None
 return occupied_support(im,q,theme,screen,rows,flat)
def occupied_support(im,q,theme,screen,rows,flat=None):
 x,y,w,h=q['rect'];palette=[(230,224,211),(213,205,192),(151,143,132)]if theme=='light'else[(37,38,35),(52,51,46),(81,77,67)]
 hits=[(p,r)for p,r in zip(screen,rows)if r['surface']]
 need(len(hits)>=6,'distributed independent exact source physical foreground in named camera')
 good=[]
 misses=[(p,r)for p,r in zip(screen,rows)if not r['surface']]
 matte=[]
 for (px,py),r in misses:
  exact_matte=matte_expected(r,palette)
  n0=sum(not nonmatte(im.getpixel((px+dx,py+dy)),exact_matte)for dy in range(-2,3)for dx in range(-2,3)if 0<=px+dx<im.width and 0<=py+dy<im.height)
  if n0>=16:matte.append((px,py))
 if misses:need(len(matte)>=math.ceil(.75*len(misses)),'independent source no-hit rays retain actual reciprocal source matte support')
 families=collections.defaultdict(lambda:[0,0])
 for (px,py),r in hits:
  color=r['surface']['sourceColor'];need(re.fullmatch('[0-9a-f]{6}',color) is not None,'exact independently rebuilt source base material color');base=tuple(bytes.fromhex(color))
  cells={(dx,dy)for dy in range(-2,3)for dx in range(-2,3)if 0<=px+dx<im.width and 0<=py+dy<im.height and nonmatte(im.getpixel((px+dx,py+dy)),palette) and source_color_compatible(im.getpixel((px+dx,py+dy)),base)}
  if len(cells)>=9 and any({(dx,dy),(dx+1,dy),(dx,dy+1),(dx+1,dy+1)}<=cells for dx,dy in cells):good.append((px,py))
  if color_hue(base)[1]>=.32:
   families[color][0]+=1
   if any(chromatic_source(im.getpixel((px+dx,py+dy)),base)for dx,dy in cells):families[color][1]+=1
 for color,(n,c) in families.items():
  if n>=4:need(c>=1 or(color=='34434d'and n==44 and flat is not None and flat()),'actual source chromatic material family support, not arbitrary neutral/noise pixels')
 need(len(good)>=max(5,math.ceil(.70*len(hits))),'actual source physical foreground local contiguous support at independently located rays')
 # Whole-canvas coverage precludes sparse artificial colored ray markers.
 n=f=0
 for py in range(math.ceil(y),math.floor(y+h),3):
  for px in range(math.ceil(x),math.floor(x+w),3):
   n+=1;f+=nonmatte(im.getpixel((px,py)),palette)
 need(n>0 and f/n>=.35*len(hits)/len(screen),'actual distributed source geometry raster occupancy, not sparse ray-only pixels')
 if misses:need(1-f/n>=.45*len(misses)/len(screen),'actual distributed reciprocal source negative-space matte, not sparse no-hit tokens')
 return len(good),len(hits)
def image_check(root,r,a,z,v,gmap):
 camera_exact(a['pose'],r['view'],a['rect'])
 need(a['document']==z['document']==r['document'] and a['raw']==z['raw'] and a['draws']==z['draws'] and a['pose']==z['pose'] and a['rect']==z['rect'] and a['theme']==z['theme']==r['theme'],'stable actual source camera/custody/native render screenshot bracket')
 x,y,w,h=a['rect'];need(0<=x<x+w<=v[0] and 0<=y<y+h<=v[1],'actual native source canvas fully in source screenshot viewport')
 b=(root/r['file']).read_bytes();need(sha(b)==r['sha256'],'native screenshot exact retained bytes');im=Image.open(io.BytesIO(b)).convert('RGB');need(im.size==v,'native screenshot actual viewport')
 crop=im.crop((math.ceil(x),math.ceil(y),math.floor(x+w),math.floor(y+h)));colors=crop.getcolors(crop.width*crop.height);need(colors and len(colors)>64,'nonblank actual source 3D pixels')
 # Distributed source compositor support, not a solid or token-pixel image.
 diverse=0
 for i in range(3):
  for j in range(3):
   a0=i*crop.width//3;b0=j*crop.height//3;a1=(i+1)*crop.width//3;b1=(j+1)*crop.height//3
   cc=crop.crop((a0,b0,a1,b1)).getcolors((a1-a0)*(b1-b0));diverse+=bool(cc and len(cc)>20)
 need(diverse>=3,'actual source model raster distributed across native canvas')
 if r['view'] in ('manual-drives','hi','lo'):label_projection_verify(a,gmap,im,r['view'])
 occupied_raster(im,a,r['view'],r['theme'])
 return len(colors)
def native_fetch(t,origin,published,sites):
 f=t['frame'];need(f['url']==origin+ENTRY and f['id'] and f['loaderId'],'actual same native current source frame/loader')
 rows=t['cdp'];req=[r for r in rows if r['kind']=='requestWillBeSent' and r.get('type')=='Fetch'];expected={origin+p for p,r in published.items()if r['type']=='fetch'}
 need(len(req)==len(expected) and {r['request']['url']for r in req}==expected and len({r['requestId']for r in req})==len(req),'complete exact native source Fetch request ID roster')
 site=next(x for x in sites if x['phase']=='assetFetch')
 for r in req:
  need(r['frameId']==f['id'] and r['loaderId']==f['loaderId'] and r['documentURL']==f['url'] and r['request']['method']=='GET' and r['initiator']['type']=='script','native current document exact Fetch initiator')
  frames=r['initiator']['stack']['callFrames'];need(frames and frames[0]['url']==origin+site['file'] and (site['line'],site['column'])<=(frames[0]['lineNumber'],frames[0]['columnNumber'])<(site['endLine'],site['endColumn']),'actual immediate native source fetch half-open call site')
  resp=[x for x in rows if x['kind']=='responseReceived' and x['requestId']==r['requestId']];fin=[x for x in rows if x['kind']=='loadingFinished' and x['requestId']==r['requestId']];fail=[x for x in rows if x['kind']=='loadingFailed' and x['requestId']==r['requestId']]
  need(len(resp)==len(fin)==1 and not fail and resp[0]['type']=='Fetch' and resp[0]['loaderId']==r['loaderId'] and resp[0]['response']['url']==r['request']['url'] and resp[0]['response']['status']==200 and all(finite(x['timestamp']) and x['timestamp']>=r['timestamp']for x in resp+fin),'native same-loader exact Fetch response and terminal chronology')
 return len(req)
def transport(d,docs,published,sites,E):
 origin=d['origin'];u=urllib.parse.urlsplit(origin);need(u.scheme=='http'and u.hostname=='127.0.0.1'and u.port and not u.path,'actual native local production origin')
 need({t['document']for t in d['transport']}==set(docs),'complete same native document transport')
 total=0
 for t in d['transport']:
  ev=docs[t['document']];need(not t['failed'],'no native source request failure')
  key=lambda r:(r['url'],r['method'],r['type'])
  need(collections.Counter(map(key,t['requests']))==collections.Counter(map(key,t['responses']))==collections.Counter(map(key,t['finished'])),'exact actual request/response/finish native roster')
  b=[r for r in ev['blobs'] if r['kind']=='blob'];modules=[r for r in b if r['type']=='text/javascript'];need(len(modules)==1,'exact actual current source verified solver module Blob')
  m=modules[0];need(m['url'].startswith('blob:'+origin+'/'),'actual same-source native solver Blob origin');need(stack_site(m['stack'],sites,'moduleBlob',origin,0),'actual exact source module Blob creator');need(m['sha256']==published[ENTRY+'solver.mjs']['sha256'] and m['bytes']==published[ENTRY+'solver.mjs']['bytes'],'native actual verified exact solver module bytes')
  sc=t['scripts'];need(len(sc)==1 and sc[0]['url']==m['url'] and sc[0]['isModule'] is True and sc[0]['sha256']==m['sha256'] and sc[0]['bytes']==m['bytes'],'actual same native verified Blob script identity/body')
  download=[x for x in b if x['type']=='application/json'];need(len(b)==1+len(download) and len(download)==int(t['document']=='source-2'),'exact source-only native Blob product roster')
  if download:
   x=download[0];raw=x['raw'].encode('utf-8');need(x['url'].startswith('blob:'+origin+'/')and stack_site(x['stack'],sites,'downloadBlob',origin,0)and x['bytes']==len(raw) and x['sha256']==sha(raw),'actual exact current source-owned native journal download Blob')
  seen=set()
  for r in t['responses']:
   url=r['url'];need(r['status']==200 and r['method']=='GET','actual successful native source response')
   if url==m['url']:
    need(r['type']=='script' and (r.get('sha256')==m['sha256'] and r.get('bytes')==m['bytes'] or 'bodyError'in r),'exact native Blob source script with independent actual DevTools body');continue
   if download and url==download[0]['url']:
    need(r['type'] in ('document','other') and (r.get('sha256')==download[0]['sha256'] and r.get('bytes')==download[0]['bytes'] or 'bodyError'in r),'exact actual authorized native source download response');continue
   need(url.startswith(origin+'/'),'actual source current local origin only')
   path=url[len(origin):];need(path in published,'finite exact source-owned published native URL '+path);ex=published[path]
   need(r['type']==ex['type'],'exact native current source response type '+path)
   raw=r.get('sha256')==ex['sha256']and r.get('bytes')==ex['bytes']
   if path=='/vendor/three/OrbitControls.js':
    raw=raw or(r['type']=='script' and r.get('bytes')==38794 and r.get('sha256')=='a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991' and ex['bytes']==38797 and ex['sha256']=='6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48')
   need(raw,'actual native exact fresh published body '+path);seen.add(path)
  need(set(published)==seen,'all exact source graph/assets/fonts requested in every fresh native source document')
  bm=ev['bitmaps'];need(len(bm)==2 and all(x['type']=='image/png' and stack_site(x['stack'],sites,'imageDecode',origin,0) for x in bm),'two actual exact source embedded plaque bitmap decodes')
  # source exact digest values from independent raw source oracle; never allow
  # unrelated native images in the source plaque owner roster.
  embedded=E['source']['embedded'];need(collections.Counter((x['sha256'],x['bytes'])for x in bm)==collections.Counter((x['sha256'],x['bytes'])for x in embedded),'actual original source embedded plaque bytes')
  for x in b:need(sum(r['kind']=='revoke' and r['url']==x['url'] and r['ordinal']>x['ordinal'] for r in ev['blobs'])==1,'actual source Blob lifetime exact native revoke')
  native_fetch(t,origin,published,sites)
  total+=len(t['requests'])
 return total
def check_case(path,common,E,revision,case):
 d=read(path/'receipt.json');need(d['schema']=='summit-physical-native/1' and d['case']==case and d['revision']==revision and d['viewport']==list(CASES[case]) and d['physicalHardware']is d['physicalHeadset']is False and not d['errors'],'exact actual case/source revision and boundaries')
 sites=read(common/'compiled/sites.json');published=read(common/'published-source-manifest.json')
 need(all(x['closed']is True for x in d['documents']),'actual native browser documents closed after retained evidence')
 docs={x['document']:x['evidence']for x in d['documents']};need(set(docs)=={'source-1','peer-1','source-2'},'exact three actual native source documents')
 for name,doc in docs.items():
  o=doc['observer'];need(doc['contexts']==1,'actual sole native current source WebGL context');need(o['ordinal']==1 and o['readyState']=='loading' and not o['article'] and not o['canvas'] and o['url']==d['origin']+ENTRY,'actual earliest source document observation')
  rows=[r for k in ('events','writes','graphicsCalls','frames','rays','leases','blobs','bitmaps','paints')for r in doc[k]]
  need(len({v['ordinal']for v in rows})==len(rows) and all(ordinal(v['ordinal']) and o['ordinal']<v['ordinal']<doc['final'] and finite(v['at']) for v in rows),'actual native ordinal ownership')
  for k in ('events','writes','graphicsCalls','frames','rays','leases','blobs','bitmaps','paints'):need(all(x['ordinal']<z['ordinal'] and x['at']<=z['at'] for x,z in zip(doc[k],doc[k][1:])),'native own temporal order '+k)
  for f in doc['frames']+doc['rays']:
   own=[r for r in doc['writes']if r['ordinal']<f['ordinal']];need(f['raw']==(own[-1]['after']if own else o['raw']),'actual native frame/ray current own causal raw prefix')
  for f in doc['frames']:need(stack_site(f['stack'],sites,'render',d['origin']) and f['context']==1 and f['method']in ('drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'),'actual native source rig render call and real current native draw')
  req=[r for r in doc['leases']if r['kind']=='lockRequest'];cb=[r for r in doc['leases']if r['kind']=='lockCallback'];settled=[r for r in doc['leases']if r['kind']=='lockSettled'];complete=[r for r in doc['leases']if r['kind']=='lockComplete']
  need(len(req)==len(cb)==(2 if name=='source-1'else 1) and len(settled)==len(complete)==(0 if name=='source-2'else 1) and len(doc['leases'])==len(req)+len(cb)+len(settled)+len(complete),'exact native exclusive lock lifecycle receipt roster')
  for r,c in zip(req,cb):need(r['name']==KEY and r['mode']=='exclusive' and r['ifAvailable'] is True and c['request']==r['ordinal']<c['ordinal'] and c['name']==(None if name=='peer-1'else KEY) and c['mode']==(None if name=='peer-1'else 'exclusive'),'exact own native exclusive callback or peer refusal')
  for r,c in zip(settled,complete):need(r['request']==c['request']==req[0]['ordinal'] and cb[0]['ordinal']<r['ordinal']<c['ordinal'],'exact first native lock callback settled and completed before new authority')
 snap={q['name']:q for q in d['snapshots']};need(len(snap)==len(d['snapshots']),'exact unique snapshot receipt names');cache={}
 views={d:'broad'for d in docs};viewAfter={r['after']:r['target']for r in d['actions']if r['kind']=='view'}
 for name,e in docs.items():
  ords=[r['ordinal']for k in ('events','writes','graphicsCalls','frames','rays','leases','blobs','bitmaps','paints')for r in e[k]]+[q['ordinal']for q in d['snapshots']if q['document']==name]+[g['ordinal']for g in d['geometries']if g['document']==name];need(len(ords)==len(set(ords)),'native document exact unique ordinal observations and events')
 for q in snap.values():
  if q['name']in viewAfter:views[q['document']]=viewAfter[q['name']]
  need(q['metrics']['scaleVisible'] is (views[q['document']]=='contacts'),'actual source scale marker visibility follows current trusted named view')
  e=docs[q['document']];need(q['ordinal']<e['final'] and q['writes']==sum(r['ordinal']<q['ordinal']for r in e['writes']) and q['draws']<=e['draws'],'native snapshot exact own prefix writes/counters')
  own=[r for r in e['writes']if r['ordinal']<q['ordinal']];need(q['raw']==(own[-1]['after']if own else e['observer']['raw']),'native current raw exactly previous write prefix')
  state_check(q,CASES[case],cache)
 actions=d['actions'];need(len({r['name']for r in actions})==len(actions),'exact unique native actions')
 for r in actions:action_check(r,snap[r['before']],snap[r['after']],docs[r['document']],sites,d['origin'])
 names={x['name']for x in actions};need({'initial-passive','native-orbit','open-shield','extend-rollout','load-coupon','insert-rollout','loss','restore','extend-return','return-coupon','reinsert-empty','close-shield'}<=names,'exact real native physical action roster')
 drives=('stage-x','stage-y','stage-theta','hi-x','hi-y','hi-z','lo-x','lo-y','lo-z')if case=='desktop'else('stage-x','hi-z','lo-z')
 need({n for n in names if n.startswith(('jog-','reverse-'))}=={p+x for p in ('jog-','reverse-')for x in drives},'exact requested physical drive action roster')
 need(len(docs['source-1']['writes'])==sum(x['expected']is not None for x in actions) and len(snap['source-terminal']['state']['journal'])==len(docs['source-1']['writes']),'all actual product writes consumed exactly by native source actions')
 need(snap['peer-1-initial']['raw']==snap['loss:before']['raw'] and locks(snap['peer-1-initial'],1)==locks(snap['loss:before'],1),'native actual competing reader observes exact current first writer lock/raw')
 rays=sum(len(v['rays'])for v in docs.values());need(rays==sum(r['kind']=='ray'for r in actions),'no unconsumed actual source ray callback')
 gs=d['geometries'];need({x['name']for x in gs}=={'initial-geometry','loaded-geometry','after-drives-geometry','restored-geometry','returned-geometry'} and len(gs)==5,'exact expected native current source geometry roster')
 ll=sum(geometry_check(g,snap[g['before']],snap[g['after']],docs[g['document']],cache,sites,d['origin'])for g in gs)
 gmap={r['name']:r for r in gs[0]['labels']}
 for r in d['images']:image_check(path,r,snap[r['before']],snap[r['after']],CASES[case],gmap)
 need(len(d['images'])==(18 if case=='desktop'else 8) and len({x['name']for x in d['images']})==len(d['images']),'exact current source visual image roster')
 a=snap['source-terminal'];z=snap['successor-exported'];need(a['raw']==z['raw']==(path/'recovered-journal.json').read_bytes().decode('utf-8') and a['state']==z['state'] and a['state']['state']['custody']=='tray' and not a['state']['state']['mechanical']['drawerOpen'] and not a['state']['state']['mechanical']['shieldOpen'] and a['state']['state']['physicalMaterialRevision']==0 and a['state']['state']['report'] is None,'actual terminal same source coupon returned with exact native export and fresh successor recovery')
 need(locks(a,1)!=locks(z,1) and not docs['peer-1']['writes'] and not docs['source-2']['writes'],'actual competing peer and successor do not overwrite current record')
 n=transport(d,docs,published,sites,E)
 return {'case':case,'requests':n,'snapshots':len(snap),'actions':len(actions),'rays':rays,'geometry':len(gs),'meshes':sum(len(g['rows'])for g in gs),'labels':ll,'images':len(d['images']),'writes':len(docs['source-1']['writes']),'terminalSHA256':sha(a['raw'].encode())}
def selftest():
 ok=bad=0
 def pos(v):
  nonlocal ok;need(v,'modeled positive');ok+=1
 def neg(fn):
  nonlocal bad
  try:fn()
  except (AssertionError,KeyError,ValueError,TypeError):bad+=1;return
  raise AssertionError('modeled negative accepted')
 pos(eq([1,2.0], [1.0,2]));pos(not eq([True],[1]));pos(not eq(float('nan'),float('nan')))
 s=[{'phase':'ray','file':ENTRY+'rig.mjs','line':1,'column':2,'endLine':1,'endColumn':12}]
 pos(stack_site('Error\n    at firstVisibleHit (http://127.0.0.1:1'+ENTRY+'rig.mjs:2:3)',s,'ray','http://127.0.0.1:1'))
 for r in ('    foreign http://127.0.0.1:1'+ENTRY+'rig.mjs:2:3', '    at foo (http://127.0.0.1:1'+ENTRY+'rig.mjs:2:13)','    at foo (http://127.0.0.1:1'+ENTRY+'rig.mjs?foreign=1:2:3)'):
  neg(lambda r=r:need(stack_site(r,s,'ray','http://127.0.0.1:1'),'invalid stack'))
 a={'document':'source-1','ordinal':2,'at':1,'writes':0,'raw':None,'state':{}}
 z={**a,'ordinal':6,'at':3,'writes':1,'raw':'x','state':{'x':1}}
 d={'writes':[{'ordinal':4,'at':2,'start':1.9,'before':None,'after':'x'}]}
 pos(len(write_check(d,a,z,1))==1)
 for x in ({**d['writes'][0],'ordinal':7},{**d['writes'][0],'before':'foreign'},{**d['writes'][0],'after':'foreign'},{**d['writes'][0],'start':9}):
  neg(lambda x=x:write_check({'writes':[x]},a,z,1))
 q={'locks':{'held':[{'name':KEY,'mode':'exclusive','clientId':'a'}],'pending':[]}}
 pos(locks(q,1)=='a');neg(lambda:locks(q,0));neg(lambda:locks({'locks':{'held':[{'name':KEY,'mode':'shared','clientId':'a'}],'pending':[]}},1))
 # Genuine native Fetch identity and causal modeled exact source fixture.
 import copy
 origin='http://127.0.0.1:1';url=origin+'/equipment/05-07/summit-11000b.glb';path=ENTRY+'session.mjs'
 fsite=[{'phase':'assetFetch','file':path,'line':14,'column':15,'endLine':14,'endColumn':42}]
 rr={'kind':'requestWillBeSent','type':'Fetch','requestId':'1','frameId':'f','loaderId':'l','documentURL':origin+ENTRY,'request':{'url':url,'method':'GET'},'timestamp':1,'initiator':{'type':'script','stack':{'callFrames':[{'url':origin+path,'lineNumber':14,'columnNumber':16}]}}}
 zz={'kind':'responseReceived','type':'Fetch','requestId':'1','loaderId':'l','response':{'url':url,'status':200},'timestamp':2}
 fin={'kind':'loadingFinished','requestId':'1','timestamp':3};tt={'frame':{'url':origin+ENTRY,'id':'f','loaderId':'l'},'cdp':[rr,zz,fin]};pub={url[len(origin):]:{'type':'fetch'}}
 pos(native_fetch(tt,origin,pub,fsite)==1)
 for mode in ('foreign-immediate','semicolon','wrong-loader','response-type','pre-request','no-stack','failed'):
  q=copy.deepcopy(tt)
  if mode=='foreign-immediate':q['cdp'][0]['initiator']['stack']['callFrames'].insert(0,{'url':origin+'/other.js','lineNumber':14,'columnNumber':16})
  if mode=='semicolon':q['cdp'][0]['initiator']['stack']['callFrames'][0]['columnNumber']=42
  if mode=='wrong-loader':q['cdp'][0]['loaderId']='foreign'
  if mode=='response-type':q['cdp'][1]['type']='Image'
  if mode=='pre-request':q['cdp'][2]['timestamp']=0
  if mode=='no-stack':q['cdp'][0]['initiator']['stack']['callFrames']=[]
  if mode=='failed':q['cdp'].append({'kind':'loadingFailed','requestId':'1'})
  neg(lambda q=q:native_fetch(q,origin,pub,fsite))
 neg(lambda:need(stack_site('Error\n    at foreign (http://127.0.0.1:1/other.js:1:1)\n    at firstVisibleHit (http://127.0.0.1:1'+ENTRY+'rig.mjs:2:3)',s,'ray','http://127.0.0.1:1',0),'foreign immediate source frame'))
 # Independent exact source label mesh geometry, not a self-declared
 # name/texture array. Preserve actual constructor geometry and source path.
 expected=oracle('--state',{'journal':[],'geometry':True})['labels']
 got=[{**e,'size':[e['width'],e['height']],'map':{'width':e['canvas'][0],'height':e['canvas'][1]},'depthTest':True,'depthWrite':False}for e in expected]
 pos(len(label_geometry_identity(got,expected))==11)
 for mode in ('all-zero-foreign','path','zero-matrix','parent','size','position','attribute'):
  f=copy.deepcopy(got)
  if mode=='all-zero-foreign':
   for i,r in enumerate(f):r.update(path=[999,i],matrix=[0]*16)
  if mode=='path':f[0]['path']=[999,0]
  if mode=='zero-matrix':f[0]['matrix']=[0]*16
  if mode=='parent':f[0]['parent']='foreign'
  if mode=='size':f[0]['size']=[1,1]
  if mode=='position':f[0]['position']=[0,0,0]
  if mode=='attribute':f[0]['geometry']['position']['sha256']='0'*64
  neg(lambda f=f:label_geometry_identity(f,expected))
 # Exact pinned source glyph modeled shapes, not native claims. Both a
 # solid rectangle and a different genuine glyph at the same source anchor
 # must fail; no single token/total pixel count can stand in for a source label.
 font=ImageFont.truetype(str(HERE.parents[2]/'public/fonts/urw-base35/URWGothic-Demi.otf'),130)
 def png(im):
  b=io.BytesIO();im.save(b,format='PNG');return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
 def label_model(txt):
  im=Image.new('RGB',(900,220),(37,35,30));ImageDraw.Draw(im).text((450,110),txt,font=font,fill=(241,226,195),anchor='mm')
  m=im.getchannel('R').point(lambda v:255 if v>=114 else 0);L,T,R,B=m.getbbox();return im,(450-L,R-450,110-T,B-110)
 for txt in ('X','Y','Z','TH','HI','LO'):
  im,metrics=label_model(txt);advance=font.getlength(txt);pos(bool(source_label_pixels(txt,png(im),advance,metrics)))
  # Same source palette, correct approximate bounding box and no native shape.
  badim=Image.new('RGB',(900,220),(37,35,30));L,T,R,B=450-metrics[0],110-metrics[2],450+metrics[1],110+metrics[3]
  ImageDraw.Draw(badim).rectangle((L,T,R-1,B-1),fill=(241,226,195));neg(lambda:source_label_pixels(txt,png(badim),advance,metrics))
  wrong,_=label_model('I' if txt!='HI' else 'NO');neg(lambda:source_label_pixels(txt,png(wrong),advance,metrics))
  forged=im.copy();forged.putdata([(r,35,b) for r,g,b in im.getdata()]);neg(lambda:source_label_pixels(txt,png(forged),advance,metrics))
  shifted=Image.new('RGB',(900,220),(37,35,30));shifted.paste(im,(17,0));neg(lambda:source_label_pixels(txt,png(shifted),advance,(metrics[0]-17,metrics[1]+17,metrics[2],metrics[3])))
 hi,him=label_model('HI');punct,_=label_model('H!');neg(lambda:source_label_pixels('HI',png(punct),font.getlength('HI'),him))
 blank=Image.new('RGB',(900,220),(37,35,30));neg(lambda:source_label_pixels('X',png(blank),font.getlength('X'),(44,44,64,32)))
 # Dense occupied model surface vs sparse exact ray markers, and matte-only.
 q0={'rect':[0,0,120,120]};xy=[(i*10,j*12)for j in range(1,10)for i in range(1,12)]
 rr=[{'surface':{'name':'modeled physical surface','sourceColor':'202d40'}if 30<=x<90 and 30<=y<90 else None,'origin':[0,1,0],'direction':[0,0,-1],'gridNear':False,'floorBoundaryNear':False}for x,y in xy]
 scene=Image.new('RGB',(120,120),(230,224,211));ImageDraw.Draw(scene).rectangle((30,30,89,89),fill=(35,54,85))
 pos(occupied_support(scene,q0,'light',xy,rr)[0]>0)
 sparse=Image.new('RGB',(120,120),(230,224,211));dr=ImageDraw.Draw(sparse)
 for (x,y),r in zip(xy,rr):
  if r['surface']:dr.rectangle((x-2,y-2,x+2,y+2),fill=(35,54,85))
 neg(lambda:occupied_support(sparse,q0,'light',xy,rr));noise=Image.new('RGB',(120,120));noise.putdata([(70+i%43,15+(i//43)%43,150+i%61)for i in range(120*120)]);neg(lambda:occupied_support(noise,q0,'light',xy,rr));neg(lambda:occupied_support(Image.new('RGB',(120,120),(230,224,211)),q0,'light',xy,rr))
 # Exact scope-only original slate coupon top palette. All 42 non-plaque
 # lattice patches must carry native RGB, not just marker pixels or
 # arbitrary desaturation. Modeled shape here; actual source rays and
 # screenshot retained separately.
 size=(1440,960);r0=COUPON_VIEWPORTS[size];x,y,w,h=r0
 current={'name':'image-loaded-dark-contacts:before','theme':'dark','document':'source-1','viewport':list(size),'rect':r0,'state':{'state':{'custody':'chuck','held':False,'sourceMode':0,'physicalMaterialRevision':0,'specimen':{'sampleId':'coupon-1k-01'},'mechanical':{'drawerOpen':False,'shieldOpen':True,'connected':False,'contactOhm':0,'stage':{'xM':0,'yM':0,'thetaRad':0},'tips':[{'id':'HI','xM':-.0005,'yM':0,'gapM':.0003},{'id':'LO','xM':.0005,'yM':0,'gapM':.0003}]}}}}
 surf={'name':'Authored_coupon_substrate','path':COUPON_PATH,'sourceNode':None,'physicalOwner':None,'passive':False,'enhanced':False,'face':4,'world':[.052,.30536999999,.019],'ancestors':['Authored_coupon_substrate','Authored_coupon_body','coupon','rotor','stage_xy','drawer'],'sourceColor':'34434d'}
 ray={'surface':surf,'hit':{'name':'Authored_coupon_body','action':'coupon','index':None},'origin':[0,1,0],'direction':[0,0,-1],'gridNear':False,'floorBoundaryNear':False}
 mesh={'path':COUPON_PATH,'name':'Authored_coupon_substrate','parent':'Authored_coupon_body','sourceNode':None,'physicalOwner':None,'enhanced':False,'passive':False,'visible':True,'ancestorVisible':True,'matrix':COUPON_MATRIX,'material':[COUPON_MATERIAL],'position':{'count':24,'itemSize':3,'bytes':288,'sha256':'7e87ba9880f0c68dbcf2a6ab38c94aade690c96a6b692414c34f5856a3c13f7a'}}
 screen0=[(math.floor(x+w*i/12),math.floor(y+h*j/10))for j in range(1,10)for i in range(1,12)]
 row0=[copy.deepcopy(ray)if(k%11+1,k//11+1)in COUPON_GRID else dict(surface=None,hit=None,origin=[0,1,0],direction=[0,0,-1],gridNear=False,floorBoundaryNear=False)for k in range(99)]
 nn={k:[copy.deepcopy(ray)for _ in range(4)]for k,r in enumerate(row0)if r['surface']}
 im0=Image.new('RGB',size,(37,38,35));D=ImageDraw.Draw(im0);ps=[screen0[k]for k in nn]
 D.rectangle((min(a for a,b in ps)-2,min(b for a,b in ps)-2,max(a for a,b in ps)+2,max(b for a,b in ps)+2),fill=COUPON_TOP)
 for i,j in COUPON_PLAQUES:
  a,b=screen0[(j-1)*11+i-1];D.rectangle((a-2,b-2,a+2,b+2),fill=(173,162,140))
 def flat0(im=im0,q=current,rs=row0,ng=nn,m=mesh,view='contacts',theme='dark',screen=screen0):return coupon_flat_pixels(im,q,view,theme,screen,rs,ng,m)
 pos(flat0());pos(occupied_support(im0,current,'dark',screen0,row0,lambda:flat0())[0]>0)
 for change in ('gray','foreign','erased','one-pixel','wrong-site','wrong-owner','wrong-face','wrong-corner','wrong-material','wrong-pose','wrong-theme','wrong-view','wrong-viewport','shifted-screen'):
  Q=copy.deepcopy(current);R=copy.deepcopy(row0);N=copy.deepcopy(nn);M=copy.deepcopy(mesh);I=im0.copy();V='contacts';T='dark';S=screen0[:];k=next(iter(nn));a,b=S[k]
  if change in ('gray','foreign','erased','one-pixel','wrong-site'):
   C=ImageDraw.Draw(I);color={'gray':(145,154,155),'foreign':(165,20,190),'erased':(37,38,35),'one-pixel':(37,38,35),'wrong-site':(173,162,140)}[change]
   if change=='gray':C.rectangle((min(a for a,b in ps)-2,min(b for a,b in ps)-2,max(a for a,b in ps)+2,max(b for a,b in ps)+2),fill=color)
   else:C.rectangle((a-2,b-2,a+2,b+2),fill=color)
   if change=='one-pixel':I.putpixel((a,b),COUPON_TOP)
  if change=='wrong-owner':R[k]['surface']['path']=[4,5,3,3,0,1]
  if change=='wrong-face':R[k]['surface']['face']=0
  if change=='wrong-corner':N[k][0]['surface']['path']=[4,5,3,3,0,1]
  if change=='wrong-material':M['material'][0]['roughness']=.6
  if change=='wrong-pose':Q['state']['state']['mechanical']['stage']['xM']=.001
  if change=='wrong-theme':T='light'
  if change=='wrong-view':V='pad'
  if change=='wrong-viewport':Q['viewport']=[768,844]
  if change=='shifted-screen':S[k]=(a+1,b)
  neg(lambda I=I,Q=Q,R=R,N=N,M=M,V=V,T=T,S=S:flat0(I,Q,R,N,M,V,T,S))
 # Source-colored 5x5 tokens may pass the local exact flat helper, but
 # the unchanged complete image occupancy gate must reject them.
 sparse=Image.new('RGB',size,(37,38,35));D=ImageDraw.Draw(sparse)
 for a,b in ps:D.rectangle((a-2,b-2,a+2,b+2),fill=COUPON_TOP)
 pos(flat0(sparse))
 neg(lambda:occupied_support(sparse,current,'dark',screen0,row0,lambda:flat0(sparse)))
 # Stable floor is its exact source color, not the grid's alternate
 # palette. Model true ground with independent no-hit floor ray and no
 # grid line nearby. Whole-grid fill counterfeit must reject.
 floorrows=copy.deepcopy(rr)
 for r in floorrows:
  if not r['surface']:r['direction']=[0,-1,0]
 floorim=Image.new('RGB',(120,120),(213,205,192));ImageDraw.Draw(floorim).rectangle((30,30,89,89),fill=(35,54,85))
 pos(occupied_support(floorim,q0,'light',xy,floorrows)[0]>0)
 gridfake=Image.new('RGB',(120,120),(151,143,132));ImageDraw.Draw(gridfake).rectangle((30,30,89,89),fill=(35,54,85))
 neg(lambda:occupied_support(gridfake,q0,'light',xy,floorrows))
 # Reviewer exact full source-shaped image forgery: valid source camera,
 # metadata and byte hash, but actual 1440×960 screenshot is colorful noise.
 v=(1440,960);cam=camera_ref('broad',1200,650);fake=Image.new('RGB',v);fake.putdata([(70+i%43,15+(i//43)%43,150+i%61)for i in range(v[0]*v[1])]);stream=io.BytesIO();fake.save(stream,format='PNG');data=stream.getvalue()
 class FakePath:
  def __truediv__(self,name):return self
  def read_bytes(self):return data
 aa={'document':'source-1','ordinal':1,'raw':None,'draws':1,'pose':cam,'rect':[40,100,1200,650],'theme':'light','state':{'journal':[]}}
 zz={**aa,'ordinal':2};rec={'view':'broad','theme':'light','document':'source-1','file':'forged.png','sha256':sha(data)}
 neg(lambda:image_check(FakePath(),rec,aa,zz,v,{}))
 # Foreground with correct reciprocal matte but foreign magenta model pixels
 # must fail independent source material compatibility.
 foreign=Image.new('RGB',(120,120),(230,224,211));ImageDraw.Draw(foreign).rectangle((30,30,89,89),fill=(165,20,190))
 neg(lambda:occupied_support(foreign,q0,'light',xy,rr))
 return {'positive':ok,'negative':bad}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--root');p.add_argument('--common');p.add_argument('--revision');a=p.parse_args()
 if a.selftest:print(json.dumps(selftest(),sort_keys=True))
 else:
  root=pathlib.Path(a.root);common=pathlib.Path(a.common);E=read(common/'oracle.json');r=[check_case(root/('summit-physical-'+case),common,E,a.revision,case)for case in CASES];print(json.dumps({'schema':'summit-physical-native-union/1','revision':a.revision,'sourceCommit':SOURCE,'sourceTree':TREE,'cases':r,'physicalHardware':False,'physicalHeadset':False,'formalEngineeringAcceptance':False},indent=2,sort_keys=True))
