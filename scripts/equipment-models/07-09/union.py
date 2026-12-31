"""Independent additive actual-native QA verifier. No instrument or biological claim."""
import argparse,base64,copy,functools,hashlib,io,json,math,pathlib,re,sys,urllib.parse
from collections import Counter
from PIL import Image,ImageDraw,ImageFont
from ray import nearest,ray as independent_ray
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/07-09/simulator/';ENTRY=ROOT+'index.html'
BRANCH='refs/heads/equipment/qa-07-09-lonza-second-2063e6'
BASE='297db965b87f77216791451dea6f39d837d3f4d6';BASE_TREE='a5c44951e5dce7673ced7994381c229e7c9ee720';SOURCE_TREE='99ad685f96a3ba5612cfe88ddeb2320144832ba7'
KEY='bts.equipment.07-09.opaque-records.v1';DOC='lonza09-canvas';DESK='lonza-record-model'
PEER=b'<!doctype html><meta charset="utf-8"><title>Lonza QA independent peer</title><p>Independent storage peer only.</p>\n'
ICONS={'/favicon.ico','/favicon-16.png','/favicon-32.png','/apple-touch-icon.png','/site.webmanifest','/android-chrome-192.png','/android-chrome-512.png'}
SHA=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise AssertionError(m)
def read(p):return json.loads(pathlib.Path(p).read_text())
def unique_pairs(rows):
 d={}
 for k,v in rows:need(k not in d,'duplicate canonical key');d[k]=v
 return d
def units(x):
 if x is None:return None
 b=x.encode('utf-16-le','surrogatepass');return [int.from_bytes(b[i:i+2],'little')for i in range(0,len(b),2)]
def canonical(s):return json.dumps(s,ensure_ascii=True,separators=(',',':'))
IDS=tuple('C0'+str(i)for i in range(1,7))
def state(raw):
 if raw is None:return dict(schema='bts.lonza.fictional-opaque-records.v1',equipment='07-09',revision=0,left='C01',right='C04',focus='left',view='labels')
 need(type(raw)is str,'canonical raw string');s=json.loads(raw,object_pairs_hook=unique_pairs)
 need(type(s)is dict and list(s)==['schema','equipment','revision','left','right','focus','view']and s['schema']=='bts.lonza.fictional-opaque-records.v1'and s['equipment']=='07-09'and type(s['revision'])is int and 0<=s['revision']<=2**53-1 and type(s['left'])is str and type(s['right'])is str and s['left']in IDS and s['right']in IDS and s['left']!=s['right']and s['focus']in('left','right')and s['view']in('labels','provenance')and canonical(s)==raw,'strict canonical source state')
 return s
def transition(s,a):
 v=dict(s);need(type(a)is list and len(a) in (1,2),'typed source action');k=a[0];arg=a[1] if len(a)==2 else None;v['revision']+=1
 if k=='condition':
  need(arg in IDS,'known opaque ID');slot=v['focus'];other='right'if slot=='left'else'left'
  if v[other]==arg:v[other]=v[slot]
  v[slot]=arg
 elif k in('focus','view'):v[k]=arg
 elif k=='swap':need(len(a)==1,'exact swap');v['left'],v['right']=v['right'],v['left']
 elif k=='reset':need(len(a)==1,'exact reset');v=dict(state(None),revision=v['revision'])
 else:raise AssertionError('unsupported source action')
 return state(canonical(v))
RECORDS=[dict(recordId='R0'+str(i),conditionId='C0'+str(i),fictionalItemId='ITEM-0'+str(i),observation=v,provenance='fictional record; observation not supplied'if v is None else'fictional supplied observation')for i,v in enumerate(('Label K','Label L','Label K',None,'Label L','Label K'),1)]
def report(s):
 a,b=[next(r for r in RECORDS if r['conditionId']==s[k])for k in ('left','right')];result=None if a['observation']is None or b['observation']is None else('Same supplied label'if a['observation']==b['observation']else'Different supplied labels')
 return dict(schema='bts.lonza.fictional-opaque-report.v1',equipment='07-09',revision=s['revision'],parentId='BTS-FICTIONAL-OPAQUE-ARCHIVE-01',left=a,right=b,comparison=result,counts={'declared':6,'reported':5,'unknown':1},records=RECORDS,scope='Fictional source records only; opaque condition identifiers do not encode settings. Labels are nominal, not scores, rankings, or measurements.',measured=False,prediction=False,calibrated=False,note='A missing observation remains null. Neither label implies a preferred condition. Import only canonical state, not this report.')
def drawing(cropped):
 return dict(schema='bts.synthetic-outline-review.v1',kind='synthetic-documentary-drawing',drawingId='BTS-STACK-DRAWING-001',revision=1,source='BuildTheSimulation original abstract two-block drawing. It does not represent equipment, biological work, or acquired data.',viewId='STACK-CROPPED'if cropped else'STACK-FULL',framePx=[180,85 if cropped else 120],scaleMmPerPx=.5,observedEdgesPx=dict(left=20,right=160,top=20,joint=70,base=None if cropped else 100),results=dict(widthMm=70,upperHeightMm=25,lowerHeightMm=None if cropped else 15,totalHeightMm=None if cropped else 40,heightCoverage='unknown: base clipped'if cropped else'both exterior edges visible'))
def drawing_view(s):return s['documentary']['drawing'].startswith('STACK-CROPPED')
def drawing_text(c):
 return ('STACK-CROPPED'if c else'STACK-FULL')+' · width 70 mm · upper segment 25 mm · lower segment '+('unknown'if c else'15 mm')+' · total height '+('unknown (base cropped)'if c else'40 mm')+'.'
def equal_numeric(a,b,eps=2e-12):
 if type(a)is bool or type(b)is bool:return a is b
 if isinstance(a,(int,float))and isinstance(b,(int,float)):return math.isfinite(a)and math.isfinite(b)and abs(a-b)<=eps*max(1,abs(a),abs(b))
 if isinstance(a,list)and isinstance(b,list):return len(a)==len(b)and all(equal_numeric(x,y,eps)for x,y in zip(a,b))
 if isinstance(a,dict)and isinstance(b,dict):return set(a)==set(b)and all(equal_numeric(a[k],b[k],eps)for k in a)
 return a==b
def geom_check(actual,expected):
 rows=actual['meshes'];want=expected[actual['kind']];need(len(rows)==len(want)and len({m['uuid']for m in rows})==len(rows)and len({tuple(m['path'])for m in rows})==len(rows),'exact native mesh and owner path roster')
 for m,w in zip(rows,want):
  need(m['visible']is True and m['name']==w['name']and m['originalName']==w['originalName']and m['itemSize']==w['itemSize']==3 and m['side']==w['side']and m['index']==w['index'],'exact named original source mesh/primitive/side')
  need(m['position']==w['position']and equal_numeric(m['matrix'],w['matrix'])and equal_numeric(m['inverse'],w['inverse']),'exact original/independent geometry and transformation '+m['name'])
  if actual['kind']=='documentary':need(m['material']==w['material'],'exact documentary material '+m['name']);continue
  s=state(actual['raw']);n=m['name'];color='ffffff'
  if n=='Fictional record tray slab':color='373631'
  elif n=='Inert tray support':color='807361'
  elif n.startswith('Record_'):color='d2c2a4'
  elif n.startswith('Nominal record marker '):color={'Label K':'ae8251','Label L':'5c625f',None:'8e8a81'}[next(q['observation']for q in RECORDS if q['conditionId']==n[-3:])]
  elif n.startswith('Left selector '):color='d6ad6a'if s['left']==n[-3:]else'b4a996'
  elif n.startswith('Right selector '):color='737e79'if s['right']==n[-3:]else'b4a996'
  elif n.startswith(('Focus_','View_'))or n=='Swap_pair':color='d6ad6a'if n in('Focus_'+s['focus'],'View_'+s['view'])else'9c8060'
  need(m['material']==color,'exact source-provenance rendered marker '+n)
 return want
def camera_check(c,kind):
 need(c['kind']==kind and c['rendererCanvas']==(DOC if kind=='documentary'else DESK)and c['nativeLost']is False and type(c['context'])is int,'exact actual renderer owner')
 b=c['rect'];need(all(math.isfinite(b[k])for k in ('x','y','width','height','right','bottom'))and b['width']>0 and b['height']>0 and equal_numeric(b['right'],b['x']+b['width'])and equal_numeric(b['bottom'],b['y']+b['height']),'exact native CSS rectangle')
 need(c['backing']==[math.floor(b['width']*c['pixelRatio']),math.floor(b['height']*c['pixelRatio'])]and min(c['backing'])>0 and equal_numeric(c['aspect'],b['width']/b['height'])and c['zoom']>0,'native backing and fractional projection')
 near,far=(.016,15)if kind=='documentary'else(.01,8);need((41 if kind=='documentary'else 42)<=c['fov']<180,'actual bounded adapted perspective')
 f=1/math.tan(math.radians(c['fov'])/2)*c['zoom'];aspect=c['aspect'];p=[f/aspect,0,0,0,0,f,0,0,0,0,-(far+near)/(far-near),-1,0,0,-2*far*near/(far-near),0]
 need(equal_numeric(c['projection'],p),'independent native perspective projection');inv=c['inverse'];need(len(inv)==16 and all(abs(sum(p[k*4+i]*inv[j*4+k]for k in range(4))-(1 if i==j else 0))<2e-10 for j in range(4)for i in range(4)),'independent actual inverse projection')
 m=c['matrix'];need(len(m)==16 and equal_numeric(m[12:15],c['position'])and equal_numeric([m[3],m[7],m[11],m[15]],[0,0,0,1]),'independent camera world pose')
 for i in range(3):
  for j in range(3):need(abs(sum(m[4*i+k]*m[4*j+k]for k in range(3))-(1 if i==j else 0))<1e-10,'native orthonormal camera basis')
 return True
def cross(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
def sub(a,b):return [x-y for x,y in zip(a,b)]
def normalized(a):
 n=math.sqrt(sum(x*x for x in a));return [x/n for x in a]
def preset_fov(kind,view,aspect,expected):
 pose=expected['poses'][view]if kind=='documentary'else expected['deskViews'][view];p,target=pose[:2];z=normalized(sub(p,target));x=normalized(cross([0,1,0],z));y=cross(z,x);B=expected['bounds'][pose[2]]if kind=='documentary'else[[-.49,0,-.35],[.49,.089,.35]];base=41 if kind=='documentary'else 42;margin=.85 if kind=='documentary'else .9
 tangent=0
 for X in (B[0][0],B[1][0]):
  for Y in (B[0][1],B[1][1]):
   for Z in (B[0][2],B[1][2]):
    v=sub([X,Y,Z],p);depth=-sum(a*b for a,b in zip(v,z));need(depth>0,'preset bounding source in front');tangent=max(tangent,abs(sum(a*b for a,b in zip(v,x)))/(depth*aspect),abs(sum(a*b for a,b in zip(v,y)))/depth)
 return max(base,math.degrees(2*math.atan(tangent/margin)))
def check_preset(c,kind,view,expected):
 camera_check(c,kind);pose=expected['poses'][view]if kind=='documentary'else expected['deskViews'][view];need(equal_numeric(c['position'],pose[0])and equal_numeric(c['fov'],preset_fov(kind,view,c['aspect'],expected)),'exact source preset pose and independently derived field of view')
 z=normalized(sub(pose[0],pose[1]));need(equal_numeric(c['matrix'][8:11],z),'exact source preset target orientation');return True
def doc(transport,s):
 p=next(p for p in transport if p['id']==s['page']);d=next(d for d in p['documents']if d['frame']['loaderId']==s['loader']);need(d['frame']['id']==s['frame']and d['evidence']['documentToken']==s['documentToken'],'same exact native document/frame/loader')
 return p,d,d['evidence']
def between(a,z,transport):
 need((a['page'],a['loader'],a['frame'],a['documentToken'])==(z['page'],z['loader'],z['frame'],z['documentToken'])and a['ordinal']<z['ordinal'],'same live native document order')
 return [e for e in doc(transport,a)[2]['events']if a['ordinal']<e['ordinal']<z['ordinal']]
def ptr(events,t,id,x,y,phase):
 return [e for e in events if e['stage']=='early' and e['type']==phase and e['id']==id and e['trusted']is True and e.get('primary')is True and e.get('pointerType')==t and abs(e.get('x',1e9)-x)<=1 and abs(e.get('y',1e9)-y)<=1 and e.get('button')==0 and e.get('buttons')==(1 if phase=='pointerdown'else 0)and e.get('canvasCurrent')is True and e.get('pointOwnsCanvas')is True]
def lease_at(ev,ordinal):
 rows=[q for q in ev['leaseEvents']if q['ordinal']<ordinal];active={};requests=set();previous=-1
 for q in rows:
  token=q['token'];need(type(token)is int and q['documentToken']==ev['documentToken']and q['ordinal']>previous,'exact chronological own native lease event');previous=q['ordinal']
  if q['stage']=='request':need(token not in requests and q['name']==KEY and q['mode']=='exclusive'and q['ifAvailable']is True,'exact unique native exclusive request');requests.add(token)
  if q['stage']=='callback'and q['granted']:
   need(q['name']==KEY and q['mode']=='exclusive'and token in requests and token not in active,'one exact own native exclusive grant');active[token]=q
  elif q['stage'] in ('callback-settled','callback-error','request-complete','request-error'):active.pop(token,None)
 need(len(active)<=1,'no duplicate active native lease');return next(iter(active),None)
def native_history(transport,snapshots):
 """Global exact raw progression per actual isolated browser context; only
 native driver writes and source writes can change data, including ABA."""
 groups={}
 for p in transport:
  need(type(p['contextId'])is int and p['contextId']>=0,'exact browser context identity')
  groups.setdefault(p['contextId'],[]).append(p)
 for group in groups.values():
  initial=[];changes=[];checks=[];docmap={}
  for p in group:
   for d in p['documents']:
    e=d['evidence'];token=e['documentToken'];need(token not in docmap and e['initialUnits']==units(e['initialRaw'])and type(e['seedApplied'])is bool and math.isfinite(e['timeOrigin'])and math.isfinite(e['initialTime']),'exact document initialization raw/clock')
    docmap[token]=(p,d);stamp=e['timeOrigin']+e['initialTime']
    if e['seedApplied']:initial.append((stamp,e['initialRaw']))
    checks.append((stamp,e['initialRaw'],'document initial'))
    for q in e['writes']+[x for x in e['interventions']if x['kind']=='driverRaw']:
     need(q['beforeUnits']==units(q['before'])and q['afterUnits']==units(q['after'])and math.isfinite(q['startTime'])and math.isfinite(q['time'])and q['startTime']<=q['time'],'exact chronological UTF16 storage transition')
     changes.append((e['timeOrigin']+q['startTime'],e['timeOrigin']+q['time'],q['before'],q['after'],token))
  need(len(initial)==1,'one exact initial driver seed per browser context')
  time,current=initial[0];changes.sort(key=lambda x:(x[0],x[1]))
  for start,end,before,after,owner in changes:
   need(start>=time-.05 and before==current,'no unaccounted native storage raw/revision progression')
   current=after;time=end
  for s in snapshots:
   if s['documentToken'] not in docmap:continue
   p,d=docmap[s['documentToken']];need(s['page']==p['id']and s['loader']==d['frame']['loaderId']and s['timeOrigin']==d['evidence']['timeOrigin'],'exact current document native clock')
   checks.append((s['timeOrigin']+s['time'],s['raw'],s['name']))
  for t,raw,name in checks:
   current=initial[0][1];possible={current}
   for start,end,before,after,owner in changes:
    if end<t-.05:current=after;possible={current}
    elif start<=t+.05:possible.add(before);possible.add(after)
    else:break
   need(raw in possible,'actual source raw progression unaccounted '+name)
  for p in group:
   for d in p['documents']:
    e=d['evidence']
    for q in e['events']:
     if q['type']!='storage'or q.get('key')!=KEY or not q.get('storageLocal'):continue
     need(q['trusted']is True and q['documentToken']==e['documentToken']and any(before==q['oldValue']and after==q['newValue']and owner!=e['documentToken']and start<=e['timeOrigin']+q['time']+.05 for start,end,before,after,owner in changes),'actual native peer event from exact context storage transition')
 return True
def verify_snap(s,case,transport):
 _,d,ev=doc(transport,s);need(s['rawUnits']==units(s['raw'])and type(s['ordinal'])is int and s['writes']==sum(w['ordinal']<s['ordinal']for w in ev['writes']),'exact UTF16 raw and native product write prefix')
 if s['url'].endswith('/qa-peer.html'):return
 l=s['ledger'];q=s['documentary']
 if l['focus'] is None:return
 try:v=state(s['raw'])
 except (AssertionError,ValueError):
  need(case=='integrity'and s['raw']=='wrong\x00\ud800\n'and l['authority']=='Read only'and l['save']and l['report']and l['controls'],'exact corrupt storage held');v=state(None)
 if 'desk'not in s['refs']:return
 r=report(v);a,b=r['left'],r['right'];need((l['focus'],l['condition'],l['view'])==(v['focus'],v[v['focus']],v['view']),'actual selected source state')
 need(l['reading']=='Left '+a['conditionId']+' / '+(a['observation']or'unknown')+' · Right '+b['conditionId']+' / '+(b['observation']or'unknown')+' · revision '+str(v['revision']),'actual exact pair reading')
 need(l['comparison']==(r['comparison']or'Comparison unknown: an observation is not supplied.'),'actual exact nominal comparison and missing unknown')
 want=r['parentId']+' · '+a['recordId']+': '+a['provenance']+' · '+b['recordId']+': '+b['provenance']if v['view']=='provenance'else'Nominal labels only; no ranking or prediction.'
 need(l['provenance']==want and l['records']==[[r['conditionId'],r['recordId'],r['fictionalItemId'],r['observation']or'Unknown (not supplied)',r['provenance'],'Left'if v['left']==r['conditionId']else'Right'if v['right']==r['conditionId']else'—']for r in RECORDS],'all exact six native source rows/provenance')
 if l['authority']=='Exclusive writer':need(all(l[k]is False for k in ('controls','save','report','file','modal'))and s['lease']==lease_at(ev,s['ordinal'])and s['lease']is not None and len([x for x in s['locks']['held']if x['name']==KEY and x['mode']=='exclusive'])==1,'sole live native exclusive writer')
 else:need(l['authority']=='Read only'and all(l[k]is True for k in ('controls','save','report','file')),'actual read-only/held controls')
 if q['drawing'] is not None:need(q['drawing']==drawing_text(drawing_view(s)),'exact original source drawing result, missing stays unknown')
def frame_check(ev,matte):
 by={};seen=set()
 for q in ev['frames']:
  i=q['id'];need(i in(DOC,DESK)and type(q['ordinal'])is int and q['ordinal']not in seen and type(q['context'])is int and q['currentCanvas']is True and q['sourceBound']is True,'exact native owned renderer frame');seen.add(q['ordinal'])
  b=q['rect'];ratio=q['ratio'];expected=[math.floor(b['width']*ratio),math.floor(b['height']*ratio)]
  need(all(math.isfinite(b[k])for k in('x','y','width','height','right','bottom'))and type(ratio)in(int,float)and 0<ratio<=1.6 and min(expected)>0 and q['actual']==q['expected']==expected and q['nativeLost']is False and q['valid']is True,'actual draw and clear cannot use stale/collapsed/lost backing')
  need(q['viewport']==[0,0,math.floor(b['width']*ratio+.5),math.floor(b['height']*ratio+.5)],'actual r182 rounded GL viewport versus floored backing')
  need(q['theme']in matte and equal_numeric(q['color'],matte[q['theme']],2e-7),'exact same source native WebGL clear matte')
  s=by.setdefault(i,dict(context=q['context'],frame=0,draws=0,clears=0));need(s['context']==q['context'],'single owned native GL context per document')
  if q['kind']=='clear':s['frame']+=1;s['clears']+=1
  else:need(q['kind']=='draw'and s['frame']>0,'real draw must be preceded by same source clear');s['draws']+=1
  need(q['frame']==s['frame'],'exact frame clear/draw chronology')
 for i,s in ev['stats'].items():
  x=by.get(i,dict(draws=0,clears=0,frame=0));need(all(s.get(k,0)==x[k]for k in ('draws','clears','frame'))and s.get('badDraws',0)==0,'exact native source frame counters')
 return by
def source_path(url,origin):
 u=urllib.parse.urlsplit(url);o=urllib.parse.urlsplit(origin)
 need(u.scheme==o.scheme and u.netloc==o.netloc and not u.fragment and not u.username and not u.password and u.path.startswith('/')and '\\'not in u.path and '..'not in u.path.split('/')and urllib.parse.unquote(u.path)==u.path,'exact same origin native request URL')
 return (u.path+'index.html'if u.path.endswith('/')else u.path,u.path+('?' +u.query if u.query else''))
def edge_rows(build):
 return [e for p,row in build.items()for e in row.get('edges',[]) if e['parent']==p and e['path']in build]
def initiator_frames(i):
 f=[];stack=i.get('stack')
 while stack:
  f.extend(stack.get('callFrames',[]));stack=stack.get('parent')
 if i.get('url'):f.append(dict(url=i['url'],lineNumber=i.get('lineNumber'),columnNumber=i.get('columnNumber')))
 return f
def css_url_type(path):
 ext=pathlib.PurePosixPath(path).suffix.lower()
 return 'Font' if ext in('.woff','.woff2','.otf','.ttf') else 'Image' if ext in('.png','.webp','.svg','.jpg','.jpeg','.gif','.ico','.avif') else None
def exact_parent(r,path,url,origin,build,docurl):
 if path in (ENTRY,'/qa-peer.html'):
  need(r['type']=='Document'and r['url']==docurl,'current native owning document');return True
 ee=[e for e in edge_rows(build)if e['path']==path and e['url']==url];i=r['initiator'];kind=i.get('type');frames=initiator_frames(i)
 if path in ICONS and url==path and kind=='other'and not frames and r['type'] in ({'Manifest'} if path.endswith('.webmanifest') else {'Other','Image'}):return True
 need(ee,'actual URL must be a syntax-owned dependency in independently built closure '+url)
 for e in ee:
  parent=e['parent'];typ=e['kind']
  for f in frames:
   try:pp,pu=source_path(f.get('url',''),origin)
   except AssertionError:continue
   if pp!=parent or not (pu==ROOT and parent==ENTRY or any(x['path']==parent and x['url']==pu for x in edge_rows(build))):continue
   if typ in('esm-static','esm-dynamic','html-inline-esm-static','html-inline-esm-dynamic') and kind=='script' and r['type']=='Script':
    if f.get('lineNumber')==e.get('line')and f.get('columnNumber')==e.get('column'):return True
    continue
   if typ in ('explicit-loader','html-inline-explicit-loader')and kind=='script':
    # Three GLTFLoader.loadAsync delegates to native FileLoader fetch;
    # the original drawing solver uses fetch. No interchangeable classes.
    method=e.get('loaderMethod');valid=(method=='loadAsync'and path=='/equipment/07-09/lonza-core-x.glb')or(method=='fetch'and path=='/equipment/07-09/drawing-archive.json')
    if not valid or r['type']!='Fetch':continue
    loc=(f.get('lineNumber'),f.get('columnNumber'));start=(e.get('callStartLine'),e.get('callStartColumn'));end=(e.get('callEndLine'),e.get('callEndColumn'));need(all(type(x)is int for x in (*start,*end)),'exact parsed loader call location');
    if all(type(x)is int for x in loc)and start<=loc<=end:return True
    continue
   if typ in('vite-deps','html-inline-vite-deps')and kind=='script'and ((path.endswith(('.js','.mjs'))and r['type']=='Script')or(path.endswith('.css')and r['type']=='Stylesheet')):return True
   if typ in ('html-script','html-island-component','html-island-renderer') and r['type']=='Script'and kind in('parser','script'):return True
   if typ.startswith('html-link:') and kind in ('parser','script','other'):
    relation=typ.split(':',1)[1]
    allowed={'stylesheet':{'Stylesheet'},'modulepreload':{'Script'},'icon':{'Image','Other'},'apple-touch-icon':{'Image','Other'},'manifest':{'Manifest'},'preload':{'script':{'Script'},'style':{'Stylesheet'},'font':{'Font'},'image':{'Image'},'fetch':{'Fetch'}}.get(e.get('as'),set())}.get(relation,set())
    if r['type'] in allowed:return True
   if typ=='html-image'and r['type']=='Image'and kind in('parser','script','other'):return True
   if typ=='html-style-url'and r['type']==css_url_type(path)and kind in('parser','script','other'):return True
   if typ=='css-import'and r['type']=='Stylesheet'and kind in('parser','script','other'):return True
   if typ=='css-url'and r['type']==css_url_type(path)and kind in('parser','script','other'):return True
   if typ=='manifest-icon'and r['type']in('Image','Other')and kind in('parser','other'):return True
  if kind=='other'and not frames and r['type']=='Font'and typ in('css-url','html-style-url')and path.startswith('/fonts/'):return True
  if kind=='other'and not frames and r['type']=='Image'and typ=='html-image'and parent==ENTRY and path in('/equipment/07-09/front-quarter.webp','/equipment/07-09/front-elevation.webp'):return True
 need(False,'native resource initiator not joined to exact emitted AST/CSS/HTML parent '+url)
def check_resource(r,v,fin,a,b,origin,build,docurl):
 path,url=source_path(r['url'],origin);need(r['method']=='GET'and r['url']==v['url']and v['status']==200 and r['loaderId']==v['loaderId']and r['frameId']==v['frameId'] and r['timestamp']<=v['timestamp']<=fin['time'],'exact native response loader/frame/method/time')
 want={'bytes':len(PEER),'sha256':SHA(PEER)}if path=='/qa-peer.html'else build.get(path);need(want,'current independent built response body '+path)
 need(a.get('path')==b.get('path')==path and (a.get('bytes'),a.get('sha256'))==(b.get('bytes'),b.get('sha256'))==(want['bytes'],want['sha256'])and a.get('representation') in('base64','UTF8'),'exact native received bytes and independent built bytes')
 need(not want.get('untrackedPublicSource'),'no untracked public source')
 exact_parent(r,path,url,origin,build,docurl);return path
def source_stack(stack,sites,phase,kind,origin):
 need(type(stack)is str,'native source stack receipt')
 candidates=[s for s in sites if s['phase']==phase and s['kind']==kind];need(len(candidates)==1,'one exact static compiled source call site '+phase+'/'+kind)
 q=candidates[0];pattern=re.escape(origin+q['file'])+r':(\d+):(\d+)'
 found=[(int(a),int(b))for a,b in re.findall(pattern,stack)]
 need(any(l==q['line']+1 and q['column']+1<=c<=q['column']+len(q['call'])+1 for l,c in found),'actual source write/blob call stack exact independently compiled site')
def transport_check(transport,build,sites,case,matte,pins):
 total=0;need(len({p['id']for p in transport})==len(transport)>0,'exact page identities')
 for p in transport:
  origin=p['origin'];need(re.fullmatch(r'http://127\.0\.0\.1:\d+',origin)and not p.get('flushError')and not p['debugErrors']and not p['redirects']and not p['failures'],'actual native resource capture without errors/redirects')
  req,resp,fin,body,server=(p[k]for k in ('requests','responses','finished','bodies','serverBodies'));need(set(req)==set(resp)==set(fin)==set(body)==set(server),'complete every actual native request response finish and byte receipt')
  ids=set();seenTokens=set()
  for d in p['documents']:
   frame=d['frame'];ev=d['evidence'];terminal=d['terminal'];url=frame['url'];need(url in(origin+ROOT,origin+'/qa-peer.html')and ev['documentToken']==terminal['documentToken'] and ev['documentToken']not in seenTokens and terminal['loader']==frame['loaderId']and terminal['frame']==frame['id'],'actual native distinct frame/loader and document')
   seenTokens.add(ev['documentToken']);need(type(d['ids'])is list and len(set(d['ids']))==len(d['ids'])and not ids.intersection(d['ids']),'nonduplicated native request roster')
   for j in d['ids']:
    r=req[j];path=check_resource(r,resp[j],fin[j],body[j],server[j],origin,build,url)
    need((r['loaderId']==frame['loaderId']and r['frameId']==frame['id']and r['documentURL']==url)or(path in ICONS and r['documentURL'] in (url,'')),'current native owning document/loader/frame')
   ids.update(d['ids']);total+=len(d['ids'])
   need(any(req[j]['type']=='Document'and req[j]['url']==url for j in d['ids']),'native current document body mandatory')
   if url.endswith(ROOT):
    binds=[b for b in p['binds']if b['loader']==frame['loaderId']and b['frame']==frame['id']];need(len(binds)==2 and {x['site']['kind']for x in binds}=={'desk','documentary'},'exact two current native renderer scope bindings')
    if case=='gl' and not terminal['documentary']['ready']:need(False,'terminal GL document must recover')
    need(any(body[j]['path']=='/equipment/07-09/lonza-core-x.glb'for j in d['ids']),'actual original documentary model body')
   else:need(not ev['refs']and not ev['writes']and not ev['leaseEvents'],'separate independent peer cannot own source renderer/lease/write')
   frame_check(ev,matte)
   for q in ev['writes']:
    need(q['ok']is True and q['method']=='setItem'and q['beforeUnits']==units(q['before'])and q['afterUnits']==units(q['after'])and q['argument']==q['after']and q['lease']==lease_at(ev,q['ordinal'])and q['lease']is not None,'exact native owned canonical write')
    state(q['after']);source_stack(q['stack'],sites,'write','desk',origin)
   for q in p['binds']+p['nativeHits']:
    if q['loader']!=frame['loaderId']:continue
    site=q['site'];ctx=q['context'];loc=q['location'];script=q['script'];need(site in sites and q['frame']==frame['id']and q['documentURL']==url and ctx['id']==script['executionContextId']and ctx['origin']==origin and ctx['auxData']['isDefault']is True and ctx['auxData']['frameId']==frame['id']and script['isModule']is True and script['url']==origin+site['file']and q['actualBytes']==site['bytes']and q['actualSha']==site['sha256']and loc['lineNumber']==site['line']and site['column']<=loc['columnNumber']<=site['column']+len(site['call']),'actual native source current default context compiled callsite')
  need(ids==set(req),'no unaccounted current native requests')
 return total

FONT_PATHS={
 "Futura Book/400":"public/fonts/futura/Futura-Book.ttf",
 "Twentieth Century/400":"public/fonts/twentieth-century/Twentieth-Century-Bold.ttf",
 "Twentieth Century/700":"public/fonts/twentieth-century/Twentieth-Century-Bold.ttf",
 "TeX Gyre Schola/400":"public/fonts/tex-gyre-schola/texgyreschola-regular.otf",
 "TeX Gyre Schola/700":"public/fonts/tex-gyre-schola/texgyreschola-bold.otf",
 "Bodoni MT Compressed/400":"public/fonts/bodoni/BodoniMT-Compressed.ttf",
 "BTS Century/400":"public/fonts/tex-gyre-schola/texgyreschola-regular.otf",
 "BTS Gothic/400":"public/fonts/urw-base35/URWGothic-Demi.otf",
 "BTS Gothic/700":"public/fonts/urw-base35/URWGothic-Demi.otf",
 "BTS Headline/400":"public/fonts/bodoni/BodoniMT-Compressed.ttf"
}
@functools.lru_cache(maxsize=16384)
def font_ref(font,text,size,scale):
 f=ImageFont.truetype(FONT_PATHS[font],max(12,round(size*scale)));r=f.getbbox(text);im=Image.new('L',(max(1,r[2]-r[0]+8),max(1,r[3]-r[1]+8)));ImageDraw.Draw(im).text((4-r[0],4-r[1]),text,font=f,fill=255);im=im.point(lambda v:255 if v>=112 else 0);b=im.getbbox();need(b,'pinned font glyph absent '+text);return im.crop(b)
@functools.lru_cache(maxsize=16384)
def template_shape(font,text,size):
 refs=[font_ref(font,text,size,s) for s in [1,2,4]]
 return [(im.width,im.height,sum(v!=0 for v in im.getdata())/(im.width*im.height),{i for i,v in enumerate(im.resize((9,9),Image.Resampling.BOX).getdata()) if v>=72}) for im in refs]
def member_glyph_fit(im,box,text,font,size,target,bg,strong_dot=False):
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
     band=(.27,.77)if text=='·'else(.52,.80);limit=max(.75,W*.20)if text=='·'else 1;minimum=.40 if text=='·'else.50
     if not any(abs(sx+1-W/2)<=limit and band[0]<=(sy+1)/H<=band[1] and all((sx+dx,sy+dy)in component and sum(cov[(sy+dy)*W+sx+dx])/3>=minimum for dx in (0,1)for dy in (0,1)) and any(max(cov[(sy+dy)*W+sx+dx])>=.65 and sum(cov[(sy+dy)*W+sx+dx])>=.6 for dx in (0,1) for dy in (0,1))for sx,sy in component):continue
    mm=Image.new('L',(w,h));mm.putdata([255 if (x+X,y+Y) in component else 0 for y in range(h) for x in range(w)])
    den=len(component)/(w*h);aa={i for i,v in enumerate(mm.resize((9,9),Image.Resampling.BOX).getdata()) if v>=72}
    for rw,rh,rd,bb in refs:
     a=(w/h)/(rw/rh);delta=abs(den-rd);score=len(aa&bb)/len(aa|bb) if aa and bb else 0
     if .28<=a<=3.6 and delta<=.34:componentBest=max(componentBest,score)
  best=componentBest if text=='·' or strong_dot else max(best,componentBest)
 if best<.28:return 'shape',best,md,ma
 return 'ok',best
def ink_support(im,box,text,font,size,target,bg,strong_dot=False):
 x0,y0,x1,y1=box;need(0<=x0<x1<=im.width and 0<=y0<y1<=im.height and max(abs(a-b) for a,b in zip(target,bg))>=40,'actual glyph crop and contrast')
 pixels=list(im.crop(box).getdata());distance=lambda a,b:max(abs(x-y) for x,y in zip(a,b));strict=sum(distance(v,target)<=45 and distance(v,bg)>=30 for v in pixels);back=sum(distance(v,bg)<=12 for v in pixels)
 need(back>0 and strict<len(pixels)*.94 and member_glyph_fit(im,box,text,font,size,target,bg,strong_dot)[0]=='ok','actual native LCD glyph pinned fit/foreground/background '+text)
 return strict,back

def rgb(s):
 q=re.fullmatch(r'rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)',s);need(q,'native exact computed CSS RGB');return tuple(map(int,q.groups()))
def paper_ink(theme):
 return ((245,241,230),(17,17,17))if theme=='light'else((38,37,35),(238,229,213))
def fontkey(m,fonts=None):
 face=m['font'].split(',')[0].strip().replace('"','').replace("'","");weight=int(m['weight']);key=face+'/'+('700'if weight>=600 else'400');need(key in FONT_PATHS and 350<=weight<=700,'actual finite pinned source typeface/weight '+key)
 if fonts is not None:need(any(x['family'].replace('"','')==face and x['status']=='loaded'for x in fonts),'actual native loaded source face '+face)
 return key,float(m['size'].removesuffix('px'))
def finite_rect(r):return len(r)==4 and all(type(x)in(int,float)and math.isfinite(x)for x in r)and r[2]>=0 and r[3]>=0
def contains(b,r,tol=0):return b[0]-tol<=r[0]and b[1]-tol<=r[1]and r[0]+r[2]<=b[0]+b[2]+tol and r[1]+r[3]<=b[1]+b[3]+tol
def glyph_box(r,clip,im):
 a=[math.floor(r[0])-clip[0],math.floor(r[1])-clip[1],math.ceil(r[0]+r[2])-clip[0],math.ceil(r[1]+r[3])-clip[1]]
 return [max(0,a[0]),max(0,a[1]),min(im.width,a[2]),min(im.height,a[3])]
def line_anchor(members,lines,key,size,owner):
 need(type(lines)is list and lines and all(finite_rect(r)and owner[0]-1<=r[0]and r[0]+r[2]<=owner[0]+owner[2]+1 and owner[1]-max(4,.22*r[3])<=r[1]and r[1]+r[3]<=owner[1]+owner[3]+max(4,.22*r[3])for r in lines),'actual native text-node line rects and typed owner')
 face=ImageFont.truetype(FONT_PATHS[key],round(size));space=face.getlength(' ');groups={}
 for v in members:
  r=v['rect'];choices=[i for i,L in enumerate(lines)if abs(r[1]-L[1])<=1 and contains(L,r,1)]
  need(len(choices)==1,'exact member native Range line ownership');groups.setdefault(choices[0],[]).append(v)
 for i,vs in groups.items():
  L=lines[i];X=vs[0]['rect'];Y=vs[-1]['rect'];need(X[0]-L[0]<=space+1.5 and L[0]+L[2]-Y[0]-Y[2]<=space+1.5,'native first/last visible glyph anchored to independent line bounds')
 return True
def glyph_order(im,clip,member,key,size,seen,prior,node):
 box=glyph_box(member['rect'],clip,im);need(tuple(box)not in seen and box[0]<box[2]and box[1]<box[3],'each glyph owns a distinct native compositor crop')
 seen.add(tuple(box));x,y,w,h=member['rect'];face=ImageFont.truetype(FONT_PATHS[key],round(size));char=member['char'].upper()if member.get('transform')=='uppercase'else member['char'];advance=face.getlength(char)
 need(advance>0 and .45*advance<=w<=1.8*advance+1,'native member width agrees with independently pinned glyph advance')
 if node in prior:
  prev,prevAdvance=prior[node];X,Y,W,H=prev['rect']
  if abs(y-Y)<=1:
   need(x>=X+max(.25,.45*prevAdvance) and x>=X+W-1.5,'ordered native line advances, no repeated or co-located glyph')
  else:need(y>Y+max(1,min(h,H)*.35),'native wrap advances to a distinct line')
 prior[node]=(member,advance)
 return box
def role_verify(im,q,theme,clip,expected):
 need(q['text']==expected and q['theme']==theme and q['fontReady']is True,'exact source-owned native text/font readiness')
 r=q['rect'];root=[r['x'],r['y'],r['width'],r['height']];need(finite_rect(root),'native source role bounds')
 nodes=q['nodes'];need([n['node']for n in nodes]==list(range(len(nodes)))and ''.join(n['text']for n in nodes)==expected,'exact native source text-node roster')
 want=[(n['node'],i,i+len(c),c)for n in nodes for i,c in enumerate(n['text'])if not c.isspace()]
 got=[(v['node'],v['offset'],v['end'],v['char'])for v in q['members']];need(got==want,'exact native character and offset roster')
 seen=set();pixelSeen=set();prior={};bg,target=paper_ink(theme)
 for n in nodes:need(n['connected']is True and n['within']is True and n['tag']and finite_rect(n['rect']) and contains(root,n['rect'],2),'native role text owner')
 for n in nodes:
  mm=[v for v in q['members']if v['node']==n['node']]
  if mm:
   k,size=fontkey(mm[0],q['fonts']);line_anchor(mm,n['lines'],k,size,n['rect'])
 for v in q['members']:
  n=nodes[v['node']];o=v['owner'];need(o=={k:n[k]for k in ('path','tag','connected','within','rect')}and finite_rect(v['rect'])and v['rect'][2]>0 and v['rect'][3]>0 and tuple(v['rect'])not in seen,'native unique member and exact DOM text owner');seen.add(tuple(v['rect']))
  x,y,w,h=v['rect'];need(root[0]-1<=x and x+w<=root[0]+root[2]+1 and root[1]-max(4,h*.22)<=y and y+h<=root[1]+root[3]+max(4,h*.22),'source glyph horizontal containment and bounded native line-height overhang')
  k,size=fontkey(v,q['fonts']);need(v['opacity']=='1'and rgb(v['color'])==target,'native role actual source text palette')
  c=v['char'].upper()if v['transform']=='uppercase'else v['char'];ink_support(im,glyph_order(im,clip,v,k,size,pixelSeen,prior,v['node']),c,k,size,target,bg)
 return len(got)
def image_bytes(root,row):
 p=root/row['file'];f=root/row['full'];b=p.read_bytes();native=f.read_bytes();need((len(b),SHA(b))==(row['bytes'],row['sha256'])and SHA(native)==row['fullSha256'],'exact owned compositor PNG bytes')
 im=Image.open(io.BytesIO(b)).convert('RGB');full=Image.open(io.BytesIO(native)).convert('RGB');clip=row['clip']
 need(len(clip)==4 and all(type(x)is int for x in clip)and 0<=clip[0]<clip[2]<=full.width and 0<=clip[1]<clip[3]<=full.height and im.size==(clip[2]-clip[0],clip[3]-clip[1])and im.tobytes()==full.crop(tuple(clip)).tobytes(),'exact actual compositor crop from full native viewport')
 return im
def chart_verify(im,root,row):
 q=row['detail']['raster'];theme=q['theme'];cropped=q['cropped'];need(type(cropped)is bool and q['owner']is True and [q['width'],q['height']]==[540,360]and q['font'].replace('"','').startswith('bold 26px Twentieth Century'),'actual original drawing backing and source font')
 b=row['detail']['backing'];raw=(root/b['file']).read_bytes();need((len(raw),SHA(raw))==(b['bytes'],b['sha256'])and b['dimensions']==[540,360],'exact actual retained canvas backing')
 raster=Image.open(io.BytesIO(raw)).convert('RGB');need(raster.size==(540,360),'fixed original drawing canvas extent')
 paper=(48,47,45)if theme=='dark'else(232,223,206);ink=(240,231,213)if theme=='dark'else(48,45,40);upper=(170,142,104)if theme=='dark'else(155,128,93);lower=(102,104,96)if theme=='dark'else(119,116,103);white=(255,247,232);grid=(109,101,87)if theme=='dark'else(199,185,159)
 r=row['detail']['rect'];clip=row['clip'];x=r['x']-clip[0];y=r['y']-clip[1];w=r['width'];h=r['height']
 def near(a,b,t=7):return max(abs(x-y)for x,y in zip(a,b))<=t
 def compose(px,py,color):
  X=x+(px+.5)*w/540;Y=y+(py+.5)*h/360;ix,iy=math.floor(X),math.floor(Y)
  return any(near(im.getpixel((i,j)),color,28)for i in range(max(0,ix-1),min(im.width,ix+2))for j in range(max(0,iy-1),min(im.height,iy+2)))
 # The source geometry is rectangular and fixed; prove every distributed
 # interior lattice point, not isolated favorable pixels near the center.
 label_boxes=[(min(g['box'][0]for g in a['members']if not g['ch'].isspace())-4,min(g['box'][1]for g in a['members']if not g['ch'].isspace())-4,max(g['box'][2]for g in a['members']if not g['ch'].isspace())+4,max(g['box'][3]for g in a['members']if not g['ch'].isspace())+4)for a in q['labels']]
 def clear_of_labels(X,Y):return not any(a<=X<=c and b<=Y<=d for a,b,c,d in label_boxes)
 for color,(X,Y,U,V)in ((upper,(60,60,480,210)),(lower,(60,210,480,255 if cropped else 300))):
  counts={}
  for px in range(X+5,U-4,8):
   for py in range(Y+5,V-4,8):
    if not clear_of_labels(px,py):continue
    need(near(raster.getpixel((px,py)),color),'exact distributed source interior backing')
    tile=((px-X)*3//(U-X),(py-Y)*3//(V-Y));n0,n1=counts.get(tile,(0,0));counts[tile]=(n0+1,n1+compose(px,py,color))
  need(len(counts)>=6 and all(n1>=.9*n0 for n0,n1 in counts.values())and sum(n0 for n0,n1 in counts.values())>=50,'actual compositor distributed source rectangle interior')
 # All four source rectangle vertical sides and horizontal joint/base
 # transitions away from annotation; a displaced rectangle cannot pass.
 for py in (75,105,180,195,225,240):
  col=upper if py<210 else lower
  edgePaper=tuple(round((a+b)/2)for a,b in zip(paper,grid))
  for xx,cc in ((59,edgePaper),(60,col),(479,col),(480,edgePaper)):
   if py%30 and clear_of_labels(xx,py):need(near(raster.getpixel((xx,py)),cc,10),'exact original drawing side boundary')
 for px in range(72,470,18):
  if px%30==0:continue
  need(near(raster.getpixel((px,59)),paper,45)and near(raster.getpixel((px,60)),upper,10)and near(raster.getpixel((px,209)),upper,10)and near(raster.getpixel((px,210)),lower,10),'exact source original top/joint transitions')
  if not cropped:need(near(raster.getpixel((px,299)),lower,10)and near(raster.getpixel((px,300)),paper,45),'exact complete original base')
 for color,points in [(upper,[(a,b)for a in (80,150,390,460)for b in (80,112,168,198)]),(lower,[(a,b)for a in(80,150,390,460)for b in ((225,246)if cropped else(225,282,294))]),(paper,[(15,345),(525,345),(15,280),(525,280)])]:
  for px,py in points:need(near(raster.getpixel((px,py)),color)and compose(px,py,color),'exact native source drawing zone and actual CSS compositor')
 for px in (90,120,150,390,420,450):need(any(near(raster.getpixel((px,py)),ink,45)for py in (38,39)),'actual complete observed width marker')
 if cropped:
  stroke=(224,182,124)if theme=='dark'else(128,93,56)
  for px in range(3,532,15):
   need(any(near(raster.getpixel((px,py)),stroke,45)for py in (254,255)),'source actual absent-base dashed line ink')
  for px in range(11,532,15):need(not any(near(raster.getpixel((px,py)),stroke,35)for py in(254,255)),'source actual dashed unknown gap')
 labels=[('70 mm observed width',270,30,522,ink,paper),('UPPER',270,138,None,white,upper)]+([('BASE OUTSIDE SAVED VIEW',270,309,522,ink,paper)]if cropped else[('LOWER',270,258,None,white,lower),('40 mm observed total height',270,333,522,ink,paper)])
 need([(v['text'],v['x'],v['y'],v['max'])for v in q['labels']]==[v[:4]for v in labels],'exact native original drawing label and baseline roster')
 need(any(f['family'].replace('"','')=='Twentieth Century'and f['status']=='loaded'for f in q['fonts']),'actual source drawing pinned font loaded')
 face=ImageFont.truetype(FONT_PATHS['Twentieth Century/700'],26);n=0;seen=set()
 for a,(text,X,Y,mx,target,bg)in zip(q['labels'],labels):
  need(abs(a['whole']['width']-face.getlength(text))<=1.5 and abs(a['scale']-(min(1,mx/a['whole']['width'])if mx else 1))<1e-10 and ''.join(g['ch']for g in a['members'])==text,'actual native pinned full Canvas text advance')
  for i,g in enumerate(a['members']):
   ch=g['ch'];m=g['m'];need(g['i']==i and abs(g['prefix']-face.getlength(text[:i]))<=1.5 and abs(m['width']-face.getlength(ch))<=.65,'actual per-character Canvas source advance')
   if not ch.isspace():
    l,t,r,b=face.getbbox(ch,anchor='ls');mask=face.getmask(ch).getbbox();need(mask is not None,'pinned source Canvas member shape');metric={'left':-(l+mask[0]),'right':l+mask[2],'ascent':-(t+mask[1]),'descent':t+mask[3]};need(all(abs(m[k]-v)<=2 for k,v in metric.items()),'independent pinned Canvas glyph ink bounds and baseline')
   if ch.isspace():continue
   left=X-a['whole']['width']*a['scale']/2+(g['prefix']-m['left'])*a['scale'];right=X-a['whole']['width']*a['scale']/2+(g['prefix']+m['right'])*a['scale'];box=[left,Y-m['ascent'],right,Y+m['descent']]
   need(equal_numeric(g['box'],box)and tuple(box)not in seen and 0<=box[0]<box[2]<=540 and 0<=box[1]<box[3]<=360,'actual unique anchored Canvas member box');seen.add(tuple(box))
   crop=[max(0,math.floor(box[0])-1),max(0,math.floor(box[1])-1),min(540,math.ceil(box[2])+1),min(360,math.ceil(box[3])+1)];ink_support(raster,crop,ch,'Twentieth Century/700',26,target,bg)
   candidates=[(xx,yy)for xx in range(crop[0],crop[2])for yy in range(crop[1],crop[3])if near(raster.getpixel((xx,yy)),target,35)]
   need(candidates and any(compose(xx,yy,target)for xx,yy in candidates),'native drawing label glyph survives actual CSS compositor');n+=1
 return n
def table_verify(root,rows,theme,s):
 d=rows[0]['dimensions'];maximum=max(0,d['scroll'][0]-d['client'][0]);offsets=sorted(set([*range(0,maximum+1,max(1,d['client'][0]-16)),maximum]));need(d['rows']==7 and {(r['row'],r['offset'])for r in rows}=={(i,x)for i in range(7)for x in offsets}and len(rows)==7*len(offsets),'complete native table row/horizontal tile roster')
 data=[['Opaque ID','Record ID','Fictional item','Supplied observation','Provenance','Compared slot']]+[[v['conditionId'],v['recordId'],v['fictionalItemId'],v['observation']or'Unknown (not supplied)',v['provenance'],'Left'if s['left']==v['conditionId']else'Right'if s['right']==v['conditionId']else'—']for v in RECORDS]
 bg,target=paper_ink(theme);seen=set();required=set()
 for row in rows:
  im=image_bytes(root,row);r=row['actual'];idx=row['row'];clip=row['clip'];need(row['dimensions']==d and r['row']==idx and r['left']==row['offset']and r['top']==0 and r['tag']=='TR'and r['connected']and r['within'],'exact native scroll-row owner')
  need([c['text']for c in r['cells']]==data[idx]and finite_rect(r['rowRect'])and [c['cell']for c in r['cells']]==list(range(6))and all(contains(r['rowRect'],c['rect'],1)for c in r['cells'])and all(x['rect'][0]+x['rect'][2]<=y['rect'][0]+1 for x,y in zip(r['cells'],r['cells'][1:])),'exact native table whole row and ordered contained cell text')
  pixelSeen=set();prior={}
  for c in r['cells']:
   j=c['cell'];need(c['tag']==('TH'if idx==0 else'TD')and finite_rect(c['rect']),'actual source table cell')
   want=[(k,v)for k,v in enumerate(c['text'])if not v.isspace()];need([(v['offset'],v['char'])for v in c['members']]==want,'complete source table character roster');key,size=fontkey(c,r['fonts']);need(rgb(c['color'])==target,'native source table palette')
   if c['members']:line_anchor(c['members'],c['lines'],key,size,c['rect'])
   for v in c['members']:
    mark=(idx,j,v['offset']);required.add(mark);need(v['owner']=={'tag':c['tag'],'connected':True,'within':True}and contains(c['rect'],v['rect'],2),'native table per-character unique cell ownership')
    X,Y,W,H=v['rect'];need(finite_rect(v['rect']),'actual finite native table glyph')
    if clip[0]<=X and X+W<=clip[2]and clip[1]<=Y and Y+H<=clip[3]:
     ink_support(im,glyph_order(im,clip,v,key,size,pixelSeen,prior,j),v['char'],key,size,target,bg);seen.add(mark)
 need(seen==required,'every source table character visible in at least one actual overlapping native tile');return len(seen)
CRITICAL_DOM={'lonza09-exhibit':'ARTICLE','lonza09-view':'DIV',DOC:'CANVAS','lonza09-diagram':'CANVAS','lonza09-status':'P','lonza09-result':'P','lonza09-model':'P','lonza09-part-info':'P','lonza09-part':'SELECT','lonza09-label':'BUTTON','lonza09-next':'BUTTON','lonza09-reset':'BUTTON','lonza09-export':'BUTTON','lonza09-sources':'SECTION','lonza-record-desk':'SECTION',DESK:'CANVAS','lonza-record-authority':'STRONG','lonza-record-controls':'FIELDSET','lonza-record-focus':'SELECT','lonza-record-condition':'SELECT','lonza-record-view':'SELECT','lonza-record-reading':'OUTPUT','lonza-record-comparison':'P','lonza-record-provenance':'P','lonza-record-file':'INPUT','lonza-record-record-table':'TBODY','lonza-record-save':'BUTTON','lonza-record-report':'BUTTON','lonza-record-swap':'BUTTON','lonza-record-reset':'BUTTON','lonza-record-claim':'BUTTON','lonza-record-overview':'BUTTON','lonza-record-cards':'BUTTON'}
def layout_checks(rows,case,snap=None):
 width=int(case.split('_')[1])if case.startswith('narrow_')else 1440;need(len(rows)==2 and {r['theme']for r in rows}=={'light','dark'},'exact two native layout census')
 for q in rows:
  need(q['inner']==width and type(q['client'])is int and q['client']<=width and q['rootScroll']<=q['client']and q['bodyScroll']<=q['bodyClient']and q['scrollX']==0,'native root/body exact actual scrollbar/client')
  rr=q['rows'];need([r['i']for r in rr]==list(range(len(rr)))and rr[0]['tag']=='HTML'and rr[0]['parent']is None,'complete typed native DOM ancestry')
  critical=CRITICAL_DOM
  ids={k:[r for r in rr if r['id']==k]for k in critical}
  need(all(len(ids[k])==1 and ids[k][0]['tag']==t for k,t in critical.items())and sum(r['tag']=='BODY'for r in rr)==1,'exact critical typed source DOM census including body, both canvases and controls')
  ix={k:v[0]for k,v in ids.items()};body=next(r for r in rr if r['tag']=='BODY');need(body['parent']==0,'actual root-owned body')
  def ancestors(r):
   out=[]
   while r['parent']is not None:
    r=rr[r['parent']];out.append(r)
   return out
  for k,r in ix.items():
   need(r['connected']is True and r['display']!='none'and r['visibility']=='visible'and r['rect'][2]>0 and r['rect'][3]>0,'native visible critical source owner '+k)
   if k!='lonza09-exhibit':need(ix['lonza09-exhibit'] in ancestors(r),'actual exhibit ancestry '+k)
   if k.startswith('lonza-record-')and k!='lonza-record-desk':need(ix['lonza-record-desk']in ancestors(r),'actual record desk ancestry '+k)
  need(ix['lonza09-view']in ancestors(ix[DOC]),'actual documentary canvas owned by source viewport')
  file=ix['lonza-record-file'];label=rr[file['parent']];need(file['inputType']=='file'and label['tag']=='LABEL'and q['file']=={'input':file['rect'],'label':label['rect']},'actual file input and immediate native label')
  table=ix['lonza-record-record-table'];table_owner=[t for t in ancestors(table)if t['tag']=='DIV'and 'lr-scroll'in t['cls'].split()];need(len(table_owner)==1 and rr[table['parent']]['tag']=='TABLE','exact native record scroll owner and typed table')
  if snap is not None:
   witness=snap[q['snapshot']];need(witness['page']==q['page']and witness['theme']==q['theme']and witness['name']==q['name']+':layout','actual census source document and exact theme')
  for r in rr:
   need(r['connected'] is True and type(r['scroll'])is int and type(r['client'])is int and len(r['rect'])==6 and all(math.isfinite(x)for x in r['rect'])and (r['parent'] is None or type(r['parent'])is int and 0<=r['parent']<r['i']),'native exact connected DOM node/ancestry')
   if r['display']=='none' or r['visibility']!='visible'or r['rect'][2]==0 or r['rect'][3]==0:continue
   if r['id']in critical and r['id']!='lonza-record-record-table':
    for t in ancestors(r):
     if t['overflowX']in('hidden','clip'):need(t['rect'][0]-1<=r['rect'][0]and r['rect'][4]<=t['rect'][4]+1,'critical source owner cannot be clipped by native ancestor')
   # Every visibly overflowing DOM node must be contained by a named native scroll owner, not merely within the document width.
   if r['rect'][0]>=0 and r['rect'][4]<=q['client']+.01:continue
   ancestor=r['parent'];valid=False
   while ancestor is not None:
    t=rr[ancestor]
    if t['tag']=='DIV'and (t==table_owner[0]or 'tablewrap'in t['cls'].split()and ix['lonza09-sources']in ancestors(t)and any(u['parent']==t['i']and u['tag']=='TABLE'for u in rr))and t['overflowX']in('auto','scroll')and t['rect'][0]>=0 and t['rect'][4]<=q['client']+.01 and t['scroll']>t['client']:valid=True;break
    ancestor=t['parent']
   need(valid,'uncontained actual source horizontal overflow '+r['tag']+' '+r['id'])
  f=q['file'];a,b=f['input'],f['label'];need(a[0]>=b[0]-.5 and a[4]<=b[4]+.5 and a[1]>=b[1]-.5 and a[5]<=b[5]+.5 and b[4]<=q['client'],'actual current source chooser within owner/client')
 return len(rows)
def bracket_write(transport,a,z,expected,used):
 p,d,ev=doc(transport,a);need(a['page']==z['page']and a['loader']==z['loader']and a['frame']==z['frame'],'same current source write bracket')
 rows=[q for q in ev['writes']if a['ordinal']<q['ordinal']<z['ordinal']];need(len(rows)==1 and z['writes']==a['writes']+1,'exact one native source write in bracket');q=rows[0]
 need(q['before']==a['raw']and q['after']==z['raw']==canonical(expected)and q['lease']==a['lease']==z['lease'] and a['lease'] is not None and lease_at(ev,q['ordinal'])==a['lease'],'exact canonical source write and same live lease')
 ident=(a['page'],a['loader'],q['ordinal']);need(ident not in used,'no reused native source write bracket');used.add(ident)
def unchanged(a,z,msg):need(a['raw']==z['raw']and a['writes']==z['writes'],msg)
def gl_event_pair(events,id,context,h):
 out=[]
 for typ in ('webglcontextlost','webglcontextrestored'):
  early=[x for x in events if x['id']==id and x['type']==typ and x['stage']=='early'];later=[x for x in events if x['id']==id and x['type']==typ and x['stage']=='post-task']
  need(len(early)==len(later)==1,'exact one genuine native loss/restore event pair');a,b=early[0],later[0]
  need(a['eventToken']==b['eventToken']and a['trusted']is True and b['trusted']is True and a['canvasCurrent']is True and b['canvasCurrent']is True and a['context']==b['context']==context and a['tag']==b['tag']=='CANVAS'and a['currentWindow']is True and not b['currentWindow']and a['phase']==1 and b['phase']==0 and a['ordinal']<b['ordinal']and a['time']<=b['time'] and a['url']==b['url']and not a['targetWindow']and not a['targetDocument']and not b['targetWindow']and not b['targetDocument'],'actual same event native current canvas/after-dispatch')
  lost=typ=='webglcontextlost';need(a['canvasLost']is lost and b['canvasLost']is lost and (not lost or b['defaultPrevented']is True),'actual early and post-dispatch native context loss/restoration truth');out.append((a,b))
 need(out[0][1]['ordinal']<h<out[1][0]['ordinal'] and out[0][0]['eventToken']!=out[1][0]['eventToken'],'held snapshot strictly between native context loss and restore')
 return out
def native_ray_verify(q,snap,gs,transport,expected,used,hits_used):
 a,z=snap[q['before']],snap[q['after']];cam=q['camera'];g=gs[q['geometry']];k=q['kind'];camera_check(cam,k)
 need(g['kind']==k and g['page']==a['page']and g['frame']==a['frame']and g['loader']==a['loader']and g['scene']==cam['scene']and g['context']==cam['context'],'native same-document actual scene geometry')
 h=nearest(cam,g,*q['point']);need(h and equal_numeric(h,q['hit']),'independent reciprocal actual ray geometry')
 owner=expected['geometry'][k][h['mesh']]['owner'];need(owner==q['action'],'exact nearest original or authored source owner')
 id=cam['rendererCanvas'];events=between(a,z,transport);dn=ptr(events,q['pointer'],id,*q['point'],'pointerdown');up=ptr(events,q['pointer'],id,*q['point'],'pointerup')
 need(len(dn)==len(up)==1 and dn[0]['pointerId']==up[0]['pointerId']and dn[0]['ordinal']<up[0]['ordinal'],'actual trusted matching complete native pointer gesture')
 p,d,ev=doc(transport,a);native=[x for x in ev['nativeHits']if x['eventToken']==up[0]['eventToken']and x['kind']==k]
 need(len(native)==1,'exact native source ray call at actual owning pointer release');n=native[0]
 need(up[0]['ordinal']==n['eventOrdinal']<n['ordinal']<z['ordinal']and n['documentToken']==a['documentToken']and n['context']==cam['context']and n['canvas']==id and n['raw']==a['raw']and n['writes']==a['writes']and n['rawUnits']==units(a['raw'])and equal_numeric(n['camera']['matrix'],cam['matrix'])and equal_numeric(n['camera']['projection'],cam['projection']),'native source ray executes on matching current camera/lease/state')
 origin,direction=independent_ray(cam,*q['point']);need(equal_numeric(n['origin'],origin)and equal_numeric(n['direction'],direction),'actual vendor ray origin/direction independent projection');nh=n['hit'];need(nh and (nh['uuid'],nh['name'],nh['primitive'],nh['owner'])==(h['uuid'],h['name'],h['primitive'],owner)and equal_numeric(nh['distance'],h['distance'])and equal_numeric(nh['world'],h['world']),'actual vendor nearest face/identity matches independent geometry')
 receipts=[x for x in p['nativeHits']if x['loader']==a['loader']and x['binding']==n];need(len(receipts)==1,'actual vendor ray identity captured inside original compiled source call')
 ident=(a['page'],a['loader'],n['ordinal']);need(ident not in hits_used,'no duplicate native source ray consumption');hits_used.add(ident)
 if k=='desk'and owner:
  need(a['ledger']['authority']==z['ledger']['authority']=='Exclusive writer'and n['lease']==a['lease'],'actual native source ray owns exclusive writer')
  bracket_write(transport,a,z,transition(state(a['raw']),owner),used)
 else:
  unchanged(a,z,'passive/original documentary never writes fictional source ledger')
  if k=='documentary':need(drawing_view(a)!=drawing_view(z)if owner=='next'else drawing_view(a)==drawing_view(z),'exact original native drawing-only action')
def touch_cancel(events,down,context):
 q=[x for x in events if x['type']=='pointercancel'and x['stage']=='early'and x['trusted']is True and x.get('pointerId')==down['pointerId']]
 need(len(q)==1,'one genuine native early touchcancel');x=q[0]
 need(x['id']==DESK and x['tag']=='CANVAS'and x['canvasCurrent']is True and x['context']==context and x['pointerType']=='touch'and x['primary']is True and x['phase']==1 and x['currentWindow']is True and x['ordinal']>down['ordinal']and x['eventToken']!=down['eventToken']and x['documentToken']==down['documentToken']and not x['targetWindow']and not x['targetDocument'],'actual matched native touchcancel owned canvas after down')
 need(not any(v['type']=='pointerup'and v['stage']=='early'and v['trusted']is True and v.get('pointerId')==down['pointerId'] for v in events if v['ordinal']>down['ordinal']),'canceled native gesture must not release into action')
 return True
def nonaction_verify(q,snap,gs,transport):
 k=q['kind'];a,z=snap[q['before']],snap[q['after']];unchanged(a,z,'native nonaction cannot write')
 cam=q['camera'];g=gs[q['geometry']];camera_check(cam,'desk');need(g['kind']=='desk'and (g['page'],g['frame'],g['loader'])==(a['page'],a['frame'],a['loader'])and g['scene']==cam['scene']and g['context']==cam['context']==a['graphics'][DESK]['context']==z['graphics'][DESK]['context'],'native nonaction current owned scene/context')
 h=nearest(cam,g,*q['point']);need(h and equal_numeric(h,q['hit']),'exact nonaction independent source ray')
 e=between(a,z,transport);t=q.get('pointer','touch'if k=='touchCancel'else'mouse');dn=ptr(e,t,DESK,*q['point'],'pointerdown');need(len(dn)==1,'actual nonaction native down');d=dn[0]
 if k=='drag':
  mv=[x for x in e if x['stage']=='early'and x['type']=='pointermove'and x['trusted']and x.get('pointerId')==d['pointerId']and x.get('buttons')==1];X,Y=q['point'];up=ptr(e,t,DESK,X+45,Y+20,'pointerup')
  need(len(mv)==5 and len(up)==1 and up[0]['pointerId']==d['pointerId']and d['ordinal']<mv[0]['ordinal']<mv[-1]['ordinal']<up[0]['ordinal'],'actual matching native held drag and final release')
  for i,m in enumerate(mv,1):
   need(m['id']==DESK and m['canvasCurrent']is True and m['pointOwnsCanvas']is True and m['primary']is True and m['pointerType']==t and abs(m['x']-(X+9*i))<=1 and abs(m['y']-(Y+4*i))<=1 and m['camera']['scene']==cam['scene']and m['camera']['context']==cam['context'],'exact ordered planned native drag motion/owner')
  c=q['afterCamera'];camera_check(c,'desk');need(c['scene']==cam['scene']and c['context']==cam['context']and c['matrix']!=cam['matrix'],'actual same source camera moved')
 elif k=='touchCancel':touch_cancel(e,d,cam['context'])
 else:
  up=ptr(e,t,DESK,*q['point'],'pointerup');need(len(up)==1 and up[0]['pointerId']==d['pointerId'],'actual postdeparture matching native release')
  depart=[x for x in e if d['ordinal']<x['ordinal']<up[0]['ordinal'] and x['trusted']and ((x['type']=='blur'and x['targetWindow']and not x['targetDocument'])or(x['type']=='visibilitychange'and x['targetDocument']and not x['targetWindow']and x['hidden']))]
  need(depart and q['afterCamera']['matrix']==cam['matrix']and q['afterCamera']['projection']==cam['projection']and snap[q['departed']]['ordinal']>depart[0]['ordinal'],'genuine isolated native focus/visibility departure')
  pre=[x for x in e if d['ordinal']<x['ordinal']<depart[0]['ordinal'] and x['trusted']and x.get('pointerId')==d['pointerId']]
  need(not any(x['type']in('pointercancel','pointerleave','lostpointercapture')or x['type']=='pointermove'and(x['id']!=DESK or math.hypot(x['x']-d['x'],x['y']-d['y'])>5 or t!='touch'and x.get('buttons')!=1)for x in pre),'no alternative earlier native cancellation')
def action_verify(q,snap,gs,transport,expected,used):
 k=q['kind']
 if k in ('drag','touchCancel','focus'):nonaction_verify(q,snap,gs,transport);return
 if k=='part':
  s=snap[q['snapshot']];p=next(x for x in expected['parts']if x['id']==q['id']);need(s['documentary']['part']==p['id']and s['documentary']['partInfo']==p['label']+' · '+p['note'],'exact inspected source part label');check_preset(q['camera'],'documentary',p['view'],expected);return
 if k=='visualCam':
  g=gs[q['geometry']];name=q['name'];view=name.split('-')[-1];kind=g['kind'];check_preset(q['camera'],kind,view,expected);return
 a,z=snap[q['before']],snap[q['after']]
 if k=='gl':
  h=snap[q['held']];u=snap[q['heldAction']];id=q['canvas'];unchanged(a,h,'held raw');unchanged(h,u,'held action');unchanged(u,z,'restored raw')
  x=a['graphics'][id];ctx=x['context'];need(h['graphics'][id]['lost']is True and u['graphics'][id]['lost']is True and z['graphics'][id]['lost']is False and all(t['graphics'][id]['context']==ctx for t in (h,u,z)),'actual one native context identity')
  ev=doc(transport,a)[2];events=between(a,z,transport);loss,res=gl_event_pair(events,id,ctx,h['ordinal'])
  iv=[r for r in ev['interventions']if a['ordinal']<r['ordinal']<z['ordinal']and r['kind']=='nativeGL'and r['id']==id]
  need([r['action']for r in iv]==['lose','restore']and all(r['context']==ctx and r['currentCanvas']is True for r in iv)and iv[0]['ordinal']<loss[0]['ordinal']<loss[1]['ordinal']<iv[1]['ordinal']<res[0]['ordinal']<res[1]['ordinal'],'exact single native loss and restore extension invocations')
  need(iv[0]['before']is False and iv[0]['after']is True and iv[1]['before']is True,'actual native GL extension healthy/lost prior witness')
  for r,v in zip(iv,(a,u)):
   need(r['raw']==v['raw']and r['units']==units(v['raw'])and r['writes']==v['writes']and r['lease']==lease_at(ev,r['ordinal'])==v['lease']and r['draws']==v['graphics'][id]['draws']and ((r['bound']is True and r['nativeContextSame']is True)or(q['pendingAsset']and r['bound']is False and r['nativeContextSame']is None)),'actual native GL invocation exact raw/lease/draw/context')
  for event in (*loss,*res):need(event['raw']==a['raw']and event['rawUnits']==units(a['raw'])and event['writes']==a['writes']and event['documentToken']==a['documentToken'],'actual own native GL event raw/write integrity')
  need(h['graphics'][id]['draws']==x['draws']==u['graphics'][id]['draws'],'no actual native draw during hold')
  if id==DESK:need(u['ledger']['controls']and u['ledger']['authority']=='Read only'and z['ledger']['authority']=='Exclusive writer','actual held source controls and genuine restored writer')
  else:need(u['documentary']['ready']is None and drawing_view(h)!=drawing_view(u),'original documentary drawing works while GL held')
  if q['pendingAsset']:need(z['documentary']['ready']is None and z['graphics'][id]['draws']==0 and not a['glbTiming']and not z['glbTiming']and snap['delayed-ready']['glbTiming'][0]['responseEnd']>res[1]['time'],'native GLB genuinely pending before restoration')
  else:
   restored=[r for r in ev['frames']if r['id']==id and r['context']==ctx and res[0]['ordinal']<r['ordinal']<z['ordinal']and r['kind']=='draw']
   need(z['graphics'][id]['draws']>h['graphics'][id]['draws']and restored,'actual current native restored draw after genuine event')
 elif k=='viewport':
  ev=doc(transport,a)[2];id=q['canvas'];iv=[x for x in ev['interventions']if a['ordinal']<x['ordinal']<z['ordinal']and x['kind']=='nativeEventLayout']
  need(len(iv)==1 and iv[0]['canvas']==id and iv[0]['target']=='themeToggle'and any(x['eventToken']==iv[0]['eventToken']and x['trusted']and x['type']=='click'and x['id']=='themeToggle'for x in ev['events']),'native trusted source layout intervention before actual theme handler')
  unchanged(a,z,'layout never writes source')
  if q['name']in('collapsed','subpixel'):need(z['graphics'][id]['draws']==a['graphics'][id]['draws']and (id!=DOC or z['documentary']['ready']is None),'actual native invalid backing cannot draw')
  else:
   expect=[270,300]if q['name']=='recovered'else[242,300];need(z['graphics'][id]['backing']==expect and z['graphics'][id]['badDraws']==a['graphics'][id]['badDraws']and z['graphics'][id]['draws']>a['graphics'][id]['draws']and(id!=DOC or z['documentary']['ready']=='true'),'actual positive fractional native backing')
 elif k=='chooserCancel':
  unchanged(a,z,'native chooser cancellation no write');need(any(x['type']=='cancel'and x['trusted']and x['id']=='lonza-record-file'and not x.get('files')for x in between(a,z,transport)),'actual native chooser cancel and empty native FileList')
 elif k=='consent':
  need(a['ledger']['modal']and not z['ledger']['modal'],'actual native modal before and after replacement');need(any(x['type']=='click'and x['trusted']and x['id']=='lonza-record-accept'for x in between(a,z,transport)),'actual trusted affirmative source consent')
 elif k=='authority':
  unchanged(a,z,'ABA cannot append');p=snap[q['peer']];need(z['ledger']['claim']and z['ledger']['authority']=='Read only'and p['ledger']['authority']=='Exclusive writer','native exclusive successor after sticky retirement')
  old=[x for x in a['locks']['held']if x['name']==KEY and x['mode']=='exclusive'];new=[x for x in p['locks']['held']if x['name']==KEY and x['mode']=='exclusive'];need(len(old)==len(new)==1 and old[0]['clientId']!=new[0]['clientId'],'actual distinct native lock owners')
  ev=between(a,z,transport);st=[x for x in ev if x['type']=='storage'and x['trusted']and x.get('storageLocal')and x.get('key')==KEY];need(len(st)==2 and st[0]['oldValue']==a['raw']and st[0]['newValue']==st[1]['oldValue']and st[1]['newValue']==a['raw'],'exact native old/new B to A storage transition')
  d=doc(transport,p)[2];iv=[x for x in d['interventions']if x['kind']=='driverRaw'];need(len(iv)==2 and [(x['before'],x['after'])for x in iv]==[(st[0]['oldValue'],st[0]['newValue']),(st[1]['oldValue'],st[1]['newValue'])]and all(x['writes']==0 for x in iv),'exact independent peer native ABA driver transition, no peer product append during intervention')
 elif k=='lifecycle':
  peer=snap[q['peer']];p,d,ev=doc(transport,a);pairs=[x for x in p['pagehide']if x['early']['url']==a['url']and x['early']['ordinal']>a['ordinal']];need(len(pairs)==1,'actual source pagehide receipt')
  e,l=pairs[0]['early'],pairs[0]['late'];need(type(e['eventToken'])is int and e['eventToken']==l['eventToken']and e['trusted']is True and l['trusted']is True and e['currentWindow']and l['currentWindow']and e['targetWindow']!=e['targetDocument']and l['targetWindow']==e['targetWindow']and l['targetDocument']==e['targetDocument']and e['persisted']is l['persisted']and e['rawUnits']==l['rawUnits']==units(a['raw'])and e['raw']==l['raw']==a['raw']and e['writes']==l['writes']==a['writes']and a['ordinal']<e['ordinal']<l['ordinal'] and e['time']<=l['time'],'genuine early/late source pagehide conserved')
  need(e['documentToken']==l['documentToken']==a['documentToken']and e['timeOrigin']==l['timeOrigin']==a['timeOrigin'],'actual pagehide same exact native document clock/token')
  empty=snap['life-peer-empty'];need(empty['ledger']['authority']=='Read only'and not any(x['name']==KEY for x in empty['locks']['held'])and empty['page']==peer['page']and empty['loader']==peer['loader']and empty['ordinal']<peer['ordinal'],'actual peer saw empty native lock before fresh claim')
  need(l['authority']=='Read only'and all(l[k]is True for k in ('controlsDisabled','saveDisabled','reportDisabled','fileDisabled'))and peer['ledger']['authority']=='Exclusive writer'and z['ledger']['authority']=='Read only'and z['loader']!=a['loader']and z['raw']==peer['raw'],'native departure retirement, successor and fresh peer-held source reload')
 else:need(False,'unknown action kind '+k)
ROLE_TAGS={'h1.pageTitle':'H1','#lonza09-status':'P','#lonza09-model':'P','#lonza09-result':'P','#lonza09-part-info':'P','#lonza-record-reading':'OUTPUT','#lonza-record-comparison':'P','#lonza-record-provenance':'P','#lonza-record-authority':'STRONG'}
def source_image_owner(q,selector):
 need(q['connected']is True and q['ownerDocument']is True,'connected current exact image native DOM owner')
 if selector in ROLE_TAGS:need(q['tag']==q['rootTag']==ROLE_TAGS[selector]and (q['id']==selector[1:]if selector.startswith('#')else'pageTitle'in q['classes']),'exact source typed role identity')
 elif selector in ('#'+DOC,'#'+DESK,'#lonza09-diagram'):need(q['tag']=='CANVAS'and q['id']==selector[1:],'exact source canvas owner')
 elif selector=='.lr-io label:has(#lonza-record-file)':need(q['tag']=='LABEL','exact source file label owner')
 elif selector.startswith('#lonza09-sources img['):need(q['tag']=='IMG'and q['photo']['owner']is True,'exact source photo native IMG owner')
 else:need(False,'unrecognized native source image owner')
def exact_photo(im,row,p,d):
 q=row['detail'];f=q['photo'];m=re.fullmatch(r'#lonza09-sources img\[src\$="(front-quarter|front-elevation)\.webp"\]',row['selector']);need(m is not None,'exact two documentary photo selectors')
 path='/equipment/07-09/'+m[1]+'.webp';raw=pathlib.Path('public'+path).read_bytes();source=Image.open(io.BytesIO(raw)).convert('RGB')
 need(f['complete']is True and f['src']==p['origin']+path and f['owner']is True and [f['width'],f['height']]==list(source.size)==[780,530]and f['fit']=='fill'and f['padding']=='0px'and f['border']=='0px','actual original photo owner and source aspect')
 ids=[i for i in d['ids']if p['requests'][i]['url']==f['src']and p['requests'][i]['type']=='Image'];need(len(ids)==1 and p['bodies'][ids[0]]['sha256']==SHA(raw)and p['bodies'][ids[0]]['bytes']==len(raw),'actual exact current native source photo response')
 r=q['rect'];w,h=r['width'],r['height'];need(abs(w/h-780/530)<.015,'exact source photo aspect')
 clip=row['clip'];pix=source.load();groups=[]
 # Compare distributed patch means to native compositor pixel locations
 # using actual fractional CSS image mapping, not a generated preview.
 for i in range(8):
  for j in range(6):
   aa=[];bb=[]
   for u in (.2,.5,.8):
    for v in (.2,.5,.8):
     X=int(r['x']+(i+u)*w/8)-clip[0];Y=int(r['y']+(j+v)*h/6)-clip[1]
     need(0<=X<im.width and 0<=Y<im.height,'photo source sample native crop enclosure')
     sx=min(779,max(0,int((X+clip[0]+.5-r['x'])*780/w)));sy=min(529,max(0,int((Y+clip[1]+.5-r['y'])*530/h)));aa.append(im.getpixel((X,Y)));bb.append(pix[sx,sy])
   groups.append(sum(abs(sum(a[k]for a in aa)/9-sum(b[k]for b in bb)/9)for k in range(3))/3)
 need(sum(groups)/len(groups)<=12 and sum(x<=19 for x in groups)>=44 and max(groups)<=45,'actual visible source photo distributed spatial color support')
 return True
def image_verify(root,row,snap,transport,expected,geometry=None):
 im=image_bytes(root,row);a,z=snap[row['nativeBefore']],snap[row['nativeAfter']];unchanged(a,z,'actual captured image no source write')
 need(a['page']==z['page']==row['page']and a['loader']==z['loader']and a['frame']==z['frame']and a['documentToken']==z['documentToken']and a['executionContext']==z['executionContext']and a['theme']==z['theme'] and a['ordinal']<z['ordinal'] and a['scroll']==z['scroll'] and row['originalScroll']==row['restoredScroll'],'current actual compositor document/theme and restored source scroll')
 p,d,ev=doc(transport,a)
 k=row['kind'];q=row.get('detail',{});theme=a['theme']
 if k!='table':
  source_image_owner(q,row['selector']);r=q['rect'];need(q['theme']==theme and row['clip']==[max(0,math.floor(r['x'])),max(0,math.floor(r['y'])),math.ceil(r['x']+r['width']),math.ceil(r['y']+r['height'])],'exact native source owner crop enclosure')
 else:
  r=row['actual'];need(r['ownerTag']=='DIV'and 'lr-scroll'in r['ownerClass'].split()and r['ownerConnected']is True and r['ownerTable']=='lonza-record-record-table'and r['documentOwner']is True,'exact actual record table scroll owner')
  x,y,w,h=r['rect'];need(row['clip'][0]==max(0,math.floor(x))and row['clip'][1]==max(0,math.floor(y))and row['clip'][2]<=math.ceil(x+w)and row['clip'][3]<=math.ceil(y+h),'actual table tile exact owner crop enclosure')
 if k=='webgl':
  c=q['camera'];kind=c['kind'];id=c['rendererCanvas'];camera_check(c,kind);need(c['context']==a['graphics'][id]['context']==z['graphics'][id]['context'],'actual source image same owned native context')
  ev=doc(transport,a)[2];frames=[x for x in ev['frames']if x['id']==id and x['kind']=='clear'and x['ordinal']<=z['ordinal']];need(frames and frames[-1]['context']==c['context']and equal_numeric(frames[-1]['color'],expected['matte'][theme],2e-7)and type(c['renderOrdinal'])is int and c['renderOrdinal']<=z['ordinal']and any(x['ordinal']==c['renderOrdinal']and x['id']==id and x['context']==c['context']for x in ev['frames']),'actual image latest native renderer clear/matte and same source render ordinal')
  palette=(232,223,206)if theme=='light'else(48,47,45);pixels=im.getdata();matte=sum(max(abs(x-y)for x,y in zip(s,palette))<=4 for s in pixels);distinct=len({s for s in pixels});need(matte>=.02*im.width*im.height and distinct>40,'actual visible native model plus matching matte and nonflat geometry')
  need(geometry is not None and geometry['scene']==c['scene']and geometry['context']==c['context'],'actual image same independently verified source scene')
  distributed={};background=0;bgood=0;clip=row['clip']
  for i in range(12):
   for j in range(12):
    X=min(im.width-1,max(0,int((i+.5)*im.width/12)));Y=min(im.height-1,max(0,int((j+.5)*im.height/12)));p=im.getpixel((X,Y));hit=nearest(c,geometry,X+clip[0]+.5,Y+clip[1]+.5);nonmatte=max(abs(x-y)for x,y in zip(p,palette))>=12
    if hit:
     group=(i//4,j//4);a1,a2=distributed.get(group,(0,0));distributed[group]=(a1+1,a2+nonmatte)
    else:background+=1;bgood+=not nonmatte
  need(sum(x[0]for x in distributed.values())>=8 and sum(x[1]for x in distributed.values())>=.8*sum(x[0]for x in distributed.values())and all(y>=.6*x for x,y in distributed.values()if x>=2)and bgood>=.6*background,'distributed actual model interior and exterior matte support across projected source geometry')
 elif k=='photo':
  exact_photo(im,row,p,d)
 elif k=='file':
  need(q['input']['id']=='lonza-record-file'and q['input']['type']=='file'and q['input']['tag']=='INPUT'and contains([q['rect'][k]for k in ('x','y','width','height')],q['input']['rect'],1),'actual complete native contained chooser image')
 return im
def prior_receipt(root,fresh):
 def proof(path):
  d=pathlib.Path(path)/'prior-first';v=read(d/'verified.json');r=read(d/'run.json');j=read(d/'jobs.json');a=read(d/'artifacts.json');head='2063e6e34be68d13d12a2d1d9ed1e47a8f405f1b'
  need((r['id'],r['head_sha'],r['head_branch'],r['run_attempt'],r['event'],r['status'],r['conclusion'])==(53041757524,head,'equipment/qa-07-09-lonza-first-99ad68',1,'push','completed','failure'),'exact immutable prior official natural run status')
  need(j['total_count']==len(j['jobs'])==14 and a['total_count']==len(a['artifacts'])==14,'exact prior official terminal job/artifact roster')
  jobs={x['name']:x['id']for x in j['jobs']};artifacts={x['name']:[x['id'],x['size_in_bytes'],x['digest']]for x in a['artifacts']}
  need(len(jobs)==len(artifacts)==14 and all((x['run_id'],x['head_sha'],x['run_attempt'],x['status'],x['conclusion'])==(53041757524,head,1,'completed','failure')for x in j['jobs'])and all(x['workflow_run']['id']==53041757524 and x['workflow_run']['head_sha']==head and x['workflow_run']['head_branch']==r['head_branch']for x in a['artifacts']),'exact immutable prior official job/artifact ownership')
  for x in j['jobs']:
   ss={y['name']:y['conclusion']for y in x['steps']};gate='Independent fresh standard production rebuild'if x['name']=='strict-union'else'Pinned Node 24 and unchanged standard production build';skipped='Exact official natural jobs and independent strict union'if x['name']=='strict-union'else'Actual headful native Chromium case';need(ss[gate]=='failure'and ss[skipped]=='skipped','prior exact emitted scanner RED, native/aggregate skipped')
  need(v=={'run':53041757524,'head':head,'jobs':jobs,'artifacts':artifacts,'conclusion':'failure','nativeBrowserStarted':False},'exact prior retained verified identity summary')
  return v
 need(proof(root)==proof(fresh),'each capture matches independently guarded exact previous official terminal identities')
 return True
PRIOR_COMPILED_0709={'/_astro/LonzaRecordDesk.astro_astro_type_script_index_0_lang.CgbLl3QV.js':(18638,'ae3fb7ec0d7fb9d724577166793a775d43490413d59d5d223850c8bb40a6f385'),'/_astro/simulator.astro_astro_type_script_index_0_lang.B02ea0Sj.js':(15348,'74d94010b42c600b4dd158557d085193f9b2d4f22fc02db2cd4c7b91d8f1dc13')}
def compiled_check(rows,other,actual,fresh,sites,required=None):
 need(rows==other and len(rows)==2,'exact independently retained emitted station chunk roster')
 expected={q['file']:(q['bytes'],q['sha256'])for q in sites};need(len(expected)==2 and set(expected)=={r['file']for r in rows},'exact retained compiled chunks own all source sites')
 if required is not None:need(expected==required,'unchanged actual emitted source bytes match prior official first-run scanner SHA receipts')
 need(set(actual)=={r['name']for r in rows}==set(fresh),'exact compiled raw file inventory')
 for r in rows:
  need(r['file']=='/_astro/'+r['name'] and '/'not in r['name']and '..'not in r['name'],'exact flat emitted source chunk filename')
  raw=actual[r['name']];need(raw==fresh[r['name']]and (len(raw),SHA(raw))==(r['bytes'],r['sha256'])==expected[r['file']],'actual retained complete emitted bytes match fresh independent build')
  declared=[{k:v for k,v in q.items()if k not in ('bytes','sha256')}for q in sites if q['file']==r['file']]
  need(r['accepted']==declared and len([x for x in r['accepted']if x['phase']=='ray'])==1,'exact emitted accepted source site roster')
  q=next(x for x in r['accepted']if x['phase']=='ray');hits=[x for x in r['candidates']if x['line']==q['line']and x['column']==q['column']and x['call']==q['call']and x['recognized'] is q['recursive']and x['ownerArgument']==q['owners']]
  need(len(hits)==1 and hits[0]['parent']=='CallExpression'and hits[0]['functionBytes']==q['functionBytes']and hits[0]['functionSha256']==q['functionSha256'],'exact actual retained AST ray call and parent ownership diagnostic')
  guards=[x for x in r['candidates']if x not in hits]
  if q['kind']=='documentary':need(len(guards)==1 and guards[0]['recognized'] is None and guards[0]['booleanAST'] is None and guards[0]['ownerArgument'] is None and guards[0]['parent']=='MemberExpression'and re.fullmatch(r'[$\w]+\.intersectObject\([$\w]+\)',guards[0]['call']),'original one-argument label sprite occlusion retained, never source action')
  else:need(not guards,'no extra desk ray candidate')
 return True
def compiled_receipt(root,fresh,sites):
 a=pathlib.Path(root)/'compiled';b=pathlib.Path(fresh)/'compiled';rows=read(a/'manifest.json')
 def files(p):
  need(all(x.is_file()and not x.is_symlink()for x in p.iterdir()),'exact ordinary retained compiled evidence files')
  return {x.name:x.read_bytes()for x in p.iterdir()if x.name!='manifest.json'}
 return compiled_check(rows,read(b/'manifest.json'),files(a),files(b),sites,PRIOR_COMPILED_0709)
def verify(root,case,revision,independent):
 b=root/'browser';status=read(b/'status.json');need(status=={'case':case,'revision':revision,'error':None,'pageerrors':[]},'official native case producer status')
 expected=read(independent/'expected24.json');need(equal_numeric(read(root/'expected24.json'),expected)and equal_numeric(read(root/'expected22.json'),expected),'actual independent dual Node geometry and canonical oracle')
 need(expected['source']['three']=='182'and expected['source']['modelBytes']==204544 and expected['source']['modelSha']=='f899607de22fe86eb9b73c21ec4e3f457c25a2f1c87061541d68e99b41a078c5','exact pinned original documentary donor')
 for row in expected['fixtures']:need(row['report']==report(state(row['raw'])),'independent source fixture canonical report')
 need(len(expected['fixtures'])==120 and len({r['raw']for r in expected['fixtures']})==120 and expected['drawings']==[drawing(False),drawing(True)],'independent all120 record combinations and both original drawing outcomes')
 build=read(independent/'built-index.json');sites=read(independent/'scan.json');need(read(root/'built-index.json')==build and read(root/'graph.json')==read(independent/'graph.json')and read(root/'scan.json')==sites,'independent standard rebuilt exact emitted route/AST closure and compiled source sites')
 need(len(sites)==7 and {q['phase']+':'+q['kind']for q in sites}=={'render:desk','render:documentary','ray:desk','ray:documentary','write:desk','blob:desk','blob:documentary'},'exact native structural source call roster')
 prior_receipt(root,independent)
 compiled_receipt(root,independent,sites)
 minifier=read(root/'minifier-fixture.json');need(minifier==read(independent/'minifier-fixture.json')and minifier['version']=='0.25.12'and [(x['type'],x['raw'],x['decoded'])for x in minifier['rows']]==[('UnaryExpression','!0',True),('UnaryExpression','!1',False)],'exact independent lock-pinned actual minifier fixture syntax')
 sourcepins=read(root/'source-pins.json');need(sourcepins==read(pathlib.Path(__file__).with_name('source-pins.json'))==read(independent/'source-pins.json')and len(sourcepins)==65,'exact source pin roster retained');pins={q['path']:q for q in sourcepins}
 for p,q in pins.items():
  raw=pathlib.Path(p).read_bytes();need(len(raw)==q['bytes']and SHA(raw)==q['sha256']and hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==q['git'],'independent raw source pin '+p)
 lineage=read(root/'lineage.json');need(lineage==read(independent/'lineage.json')and lineage['base']==BASE and lineage['baseTree']==BASE_TREE and lineage['sourceTree']==SOURCE_TREE and lineage['qa']==revision and lineage['sourceCommit']=='256aa87e3a6b2095deb1304c0e9572b963a6500a' and lineage['priorQA']=='2063e6e34be68d13d12a2d1d9ed1e47a8f405f1b' and lineage['priorQATree']=='e4e92284304d64ae1bd5a676333cafb0c180ba97','exact source-only and immutable first actual QA successor lineage')
 natural=read(root/'first-natural-event.json');need(natural=={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':revision,'ref':BRANCH}and natural['created']is True and natural['forced']is False and natural['deleted']is False,'exact first natural branch event')
 for version in ('22','24'):
  tap=(root/('source'+version+'.tap')).read_text();need(re.search(r'^# tests 45$',tap,re.M)and re.search(r'^# pass 45$',tap,re.M)and re.search(r'^# fail 0$',tap,re.M)and re.search(r'^# cancelled 0$',tap,re.M)and re.search(r'^# skipped 0$',tap,re.M),'exact dual source45 TAP')
  orig=(root/('original'+version+'.tap')).read_text();need(re.search(r'^# pass 2$',orig,re.M)and re.search(r'^# fail 0$',orig,re.M),'original exact model/drawing source tests')
 transport=read(b/'transport.json');count=transport_check(transport,build,sites,case,expected['matte'],pins)
 ss=read(b/'snapshots.json');snap={q['name']:q for q in ss};need(len(ss)==len(snap)>0,'actual unique source snapshots')
 native_history(transport,ss)
 for s in ss:
  verify_snap(s,case,transport);ev=doc(transport,s)[2]
  for id,d in s['graphics'].items():
   frames=[q for q in ev['frames']if q['id']==id and q['ordinal']<s['ordinal']]
   need(d.get('draws',0)==sum(q['kind']=='draw'for q in frames)and d.get('clears',0)==sum(q['kind']=='clear'for q in frames)and d.get('badDraws',0)==0,'exact source snapshot native draw-prefix receipt')
   if frames:need(all(q['context']==d['context']for q in frames),'actual same claimed native context')
 gs=read(b/'geometry.json');need([q['id']for q in gs]==list(range(len(gs))),'unique actual geometry identity')
 for g in gs:geom_check(g,expected['geometry'])
 rays=read(b/'rays.json');actions=read(b/'actions.json');used=set();hits_used=set()
 for q in rays:native_ray_verify(q,snap,gs,transport,expected,used,hits_used)
 for q in actions:action_verify(q,snap,gs,transport,expected,used)
 files=read(b/'files.json');downloads=read(b/'downloads.json')
 for q in files:
  a,z=snap[q['before']],snap[q['after']];raw=(b/q['file']).read_bytes();need(q['actualChooser']is True and pathlib.Path(q['sourcePath']).name==q['name'] and q['name']==q['file'] and (len(raw),SHA(raw))==(q['bytes'],q['sha256']),'exact user-authorized test file bytes')
  e=between(a,z,transport);selected=[x for x in e if x['type']=='change'and x['id']=='lonza-record-file'and x['trusted']and len(x.get('files',[]))==1];need(len(selected)==1,'exact native file selection')
  f=selected[0]['files'][0];need(f['name']==q['name']and f['size']==len(raw)and abs(f['lastModified']-q['mtimeNs']/1e6)<=2,'exact native selected file identity/bytes');unchanged(a,z,'file selection itself cannot write')
  ev=doc(transport,a)[2];reads=[x for x in ev['fileReads']if selected[0]['ordinal']<x['ordinal']<z['ordinal']and x['name']==q['name']];need(len(reads)==1 and reads[0]['documentToken']==a['documentToken']and reads[0]['size']==len(raw)and reads[0]['lastModified']==f['lastModified']and selected[0]['ordinal']<reads[0]['ordinal']<reads[0]['resolvedOrdinal']<z['ordinal']and base64.b64decode(reads[0]['base64'],validate=True)==raw and reads[0]['raw']==reads[0]['resolvedRaw']==a['raw']and reads[0]['writes']==reads[0]['resolvedWrites']==a['writes']and reads[0]['lease']==reads[0]['resolvedLease']==a['lease']==lease_at(ev,reads[0]['ordinal'])==lease_at(ev,reads[0]['resolvedOrdinal']) and reads[0]['units']==reads[0]['resolvedUnits']==units(a['raw']),'actual native File read exact bytes and current lease')
  need(any(x['type']=='click'and x['trusted']and x['id']=='lonza-record-file'and x['ordinal']<selected[0]['ordinal']for x in e),'actual native file chooser click before selection')
  if q['name']=='valid-import.json':
   x=next(y for y in actions if y['kind']=='consent');before,after=snap[x['before']],snap[x['after']];need(z['ordinal']<=before['ordinal']and before['raw']==a['raw'],'exact current offered file linked to affirmative modal')
   s=state(raw.decode());s['revision']=state(before['raw'])['revision']+1;bracket_write(transport,before,after,s,used)
   ev=doc(transport,a)[2];modals=[x for x in ev['modals']if reads[0]['resolvedOrdinal']<x['ordinal']<after['ordinal']];need([x['method']for x in modals]==['showModal','close']and modals[0]['before']is False and modals[0]['after']is True and modals[1]['before']is True and modals[1]['after']is False and all(x['id']=='lonza-record-consent'and x['documentToken']==a['documentToken']and x['raw']==a['raw']and x['writes']==a['writes']and x['lease']==a['lease']for x in modals)and modals[0]['afterOrdinal']<before['ordinal']<modals[1]['ordinal']and all(lease_at(ev,x['ordinal'])==a['lease']for x in modals),'actual exact selected file opens current modal then native consent closes')
   need(not any(x['id']=='lonza-record-file'and x['type']in('change','cancel')and x['trusted']and selected[0]['ordinal']<x['ordinal']<after['ordinal']for x in ev['events']),'no later selection/cancellation invalidates current offered file')
  elif q['name'].startswith('bad-'):need(not z['ledger']['modal']and 'Import refused:'in z['ledger']['status'],'actual malformed file refusal')
 for q in downloads:
  a,z=snap[q['before']],snap[q['after']];unchanged(a,z,'native export cannot write')
  raw=(b/q['file']).read_bytes();need((len(raw),SHA(raw))==(q['bytes'],q['sha256']),'exact downloaded native file bytes')
  sel=q['selector'];kind='documentary'if sel=='#lonza09-export'else'desk';s=state(a['raw'])
  if kind=='documentary':
   want=drawing(drawing_view(a));filename=want['drawingId']+'-'+want['viewId']+'.json';want_bytes=(json.dumps(want,ensure_ascii=False,indent=2)+'\n').encode()
  elif sel=='#lonza-record-save':want_bytes=canonical(s).encode();filename='lonza-fictional-records-'+str(s['revision'])+'.json'
  else:need(sel=='#lonza-record-report','known exact report export');want_bytes=(json.dumps(report(s),ensure_ascii=False,indent=2)+'\n').encode();filename='lonza-fictional-report-'+str(s['revision'])+'.json'
  need(raw==want_bytes and q['suggested']==filename,'exact native downloadable state or neutral provenance/original drawing')
  p,d,ev=doc(transport,a);blobs=[x for x in ev['blobs']if a['ordinal']<x['ordinal']<z['ordinal']and x['url']==q['url']];need(len(blobs)==1,'exact generated native Blob owner')
  blob=blobs[0];need(base64.b64decode(blob['base64'],validate=True)==raw and blob['size']==len(raw)and blob['type']=='application/json'and blob['raw']==a['raw']and blob['units']==units(a['raw'])and blob['writes']==a['writes'],'actual Blob exact body and current raw')
  source_stack(blob['stack'],sites,'blob',kind,p['origin']);need(len(blob.get('revocations',[]))==1 and blob['revocations'][0]['ordinal']>blob['ordinal'],'exact native Blob lifecycle')
  if kind=='desk':need(a['ledger']['authority']=='Exclusive writer'and blob['lease']==a['lease']==lease_at(ev,blob['ordinal']),'actual source export live lease')
  need(any(x['type']=='click'and x['trusted']and x['id']==sel[1:]and x['ordinal']<blob['ordinal']for x in between(a,z,transport)),'actual trusted source export click')
 # Every native product write and native source ray consumed exactly once, including terminal prefixes.
 actualWrites={(p['id'],d['frame']['loaderId'],q['ordinal'])for p in transport for d in p['documents']for q in d['evidence']['writes']}
 actualHits={(p['id'],d['frame']['loaderId'],q['ordinal'])for p in transport for d in p['documents']for q in d['evidence']['nativeHits']}
 need(used==actualWrites and hits_used==actualHits,'exact complete terminal per-document source write/ray roster, no unbracketed native append')
 ak=Counter(q['kind']for q in actions);rn={q['name']for q in rays};images=read(b/'images.json');layout=read(b/'layout.json');roles=read(b/'roles.json');glyphs=0
 if case=='normal':
  a1,z1=snap['normal-start'],snap['drawing-cropped'];a2,z2=snap['drawing-cropped-export:after'],snap['drawing-full'];need(drawing_view(z1) and not drawing_view(z2) and any(x['trusted']and x['type']=='click'and x['id']=='lonza09-next'for x in between(a1,z1,transport))and any(x['trusted']and x['type']=='click'and x['id']=='lonza09-reset'for x in between(a2,z2,transport)),'actual direct original next/reset controls and retained unknown drawing');unchanged(a1,z1,'original next no record write');unchanged(a2,z2,'original reset no record write')
  need(rn=={'doc-next','doc-passive','desk-passive',*['desk-condition-C0'+str(i)for i in range(1,7)],*['desk-'+x for x in ('Focus_left','Focus_right','Swap_pair','View_labels','View_provenance')]}and ak=={'part':8}and len(downloads)==4,'complete normal exact source control/inspection roster')
 elif case=='pointer':need(rn=={*['pointer-desk-'+x for x in ('mouse','pen','touch')],*['pointer-doc-'+x for x in ('mouse','pen','touch')],'touch-recovery'}and ak=={'drag':1,'touchCancel':1},'complete native pointer and canceled gesture roster')
 elif case=='focus':
  need(ak=={'focus':3}and rn=={'focus-recovery-'+x for x in ('mouse','pen','touch')},'complete native focus recovery roster');controls=read(b/'focus-controls.json');need(len(controls)==9,'actual native X11 focus control roster')
  for x in controls:need(x['window']==x['focused']and x['nativeTitle']and x['targetId'] and ((x['target']=='source'and x['source']['focused'])or(x['target']=='peer'and x['peer']['focused']and(not x['source']['focused']or x['source']['hidden']))),'native actual OS focus and Document visibility')
  driver=read(root/'focus-driver.json');need(driver['originalSHA256']=='71aab16b0912f23cb9aa3095b8072bfc6fbd6e47e4e13a7be3684b796aa1cd28'and driver['patchedSHA256']=='13b187fcf0558fb182751ada23d5864f5ba1daba7a7b5b585cfd7a7b974c63cd'and SHA((root/'focus-crPage-original.js').read_bytes())==driver['originalSHA256']and SHA((root/'focus-crPage-patched.js').read_bytes())==driver['patchedSHA256'],'exact independent focus-only driver patch')
 elif case=='authority':
  need(ak=={'authority':1}and rn=={'writer-condition','exclusive-successor'},'complete native authority roster')
  a,z=snap['peer-denied-before'],snap['peer-denied-after'];unchanged(a,z,'native denied peer no write');need(z['ledger']['authority']=='Read only' and 'No exclusive lock'in z['ledger']['status'],'actual peer denial')
 elif case=='consent':
  need(ak=={'chooserCancel':1,'consent':1}and len(files)==5 and len(downloads)==2 and snap['import-reload']['raw']==snap['valid-accepted']['raw'],'complete native file/consent/reload roster')
  a,z=snap['valid-cancel.json:after'],snap['dialog-rejected'];unchanged(a,z,'native reject');need(a['ledger']['modal']and not z['ledger']['modal']and any(x['trusted']and x['type']=='click'and x['id']=='lonza-record-reject'for x in between(a,z,transport)),'exact actual native reject')
 elif case=='gl':need(ak=={'gl':3}and {q['name']for q in actions}=={'delayed-documentary','ledger-live','documentary-live'},'complete actual native GL roster')
 elif case=='lifecycle':need(ak=={'lifecycle':1}and rn=={'lifecycle-write','lifecycle-successor'},'complete actual native lifecycle')
 elif case=='integrity':
  a,z=snap['corrupt-start'],snap['integrity-recovered'];need(a['raw']=='wrong\x00\ud800\n'and a['writes']==z['writes']==0 and len(downloads)==1 and any(q['type']=='storage'and q['trusted']and q.get('storageLocal')and q.get('key')==KEY and q.get('oldValue')==a['raw']and q.get('newValue')==z['raw']for q in between(a,z,transport)),'actual lossless corrupt source raw/peer recovery')
 elif case=='viewport':need(ak=={'viewport':10}and {(q['canvas'],q['name'])for q in actions}=={(i,n)for i in(DOC,DESK)for n in ('collapsed','positive','fractional','subpixel','recovered')},'complete both-source native layout intervention cases')
 else:
  need(ak=={'visualCam':8}and len(roles)==18 and len([q for q in images if q['kind']=='webgl'])==8 and len([q for q in images if q['kind']=='chart'])==4 and len([q for q in images if q['kind']=='file'])==2 and len([q for q in images if q['kind']=='photo'])==4,'complete actual both-theme comprehensive visual roster')
  layout_checks(layout,case,snap)
  want={(theme+'-'+kind+'-'+view,'#'+id,'webgl')for theme in ('light','dark')for kind,id,views in [('documentary',DOC,('orbit','archive')),('desk',DESK,('overview','cards'))]for view in views}
  for theme in ('light','dark'):
   want.update((theme+'-drawing-'+view,'#lonza09-diagram','chart')for view in ('full','cropped'))
   want.add((theme+'-file-control','.lr-io label:has(#lonza-record-file)','file'))
   want.update((theme+'-photo-'+v,'#lonza09-sources img[src$="'+v+'.webp"]','photo')for v in ('front-quarter','front-elevation'))
   want.update((theme+'-role-'+v.replace('#','').replace('.','-'),v,'role')for v in ROLE_TAGS)
  ordinary=[(x['name'],x['selector'],x['kind'])for x in images if x['kind']!='table'];need(len(ordinary)==len(want)and set(ordinary)==want and len({x['name']for x in images})==len(images),'exact nonduplicated source visual names/selectors and theme roster')
  need({(x['name'],x['selector'])for x in roles}=={(n,v)for n,v,k in want if k=='role'},'exact typed native role census roster')
  need(all(x['selector']=='.lr-scroll:has(#lonza-record-record-table)'and re.fullmatch(r'(light|dark)-table-0-\d+-\d+',x['name'])for x in images if x['kind']=='table'),'exact native table tile owner/name roster')
  for q in images:
   action=next((x for x in actions if x['kind']=='visualCam'and x['name']==q['name']),None);g=gs[action['geometry']]if action else None
   if action:need(equal_numeric(action['camera']['matrix'],q['detail']['camera']['matrix'])and equal_numeric(action['camera']['projection'],q['detail']['camera']['projection'])and action['camera']['scene']==q['detail']['camera']['scene'],'exact captured model camera, stable scene and projection across crop restoration')
   im=image_verify(b,q,snap,transport,expected,g);a=snap[q['nativeBefore']];theme=a['theme'];need(q['name'].startswith(theme+'-'),'exact native image name/theme')
   if q['kind']=='chart':glyphs+=chart_verify(im,b,q)
   elif q['kind']=='role':
    d,l=a['documentary'],a['ledger'];want={'h1.pageTitle':'Lonza 4D-Nucleofector Core and X','#lonza09-status':d['status'],'#lonza09-model':d['asset'],'#lonza09-result':d['drawing'],'#lonza09-part-info':d['partInfo'],'#lonza-record-reading':l['reading'],'#lonza-record-comparison':l['comparison'],'#lonza-record-provenance':l['provenance'],'#lonza-record-authority':l['authority']}[q['selector']]
    need(sum(r['name']==q['name']and r['selector']==q['selector']and r['detail']==q['detail']for r in roles)==1,'exact native role image and source text receipt');glyphs+=role_verify(im,q['detail'],theme,q['clip'],want)
  for theme in ('light','dark'):
   subset=[q for q in images if q['kind']=='table'and q['name'].startswith(theme+'-table-0-')];need(subset,'native table theme tiles');glyphs+=table_verify(b,subset,theme,state(snap[theme+'-visual-state']['raw']))
 return dict(case=case,requests=count,snapshots=len(ss),geometry=len(gs),rays=len(rays),actions=len(actions),images=len(images),files=len(files),downloads=len(downloads),glyphs=glyphs)
def inventory(root):
 d=read(root/'artifact-inventory.json');actual={p.relative_to(root).as_posix():{'bytes':p.stat().st_size,'sha256':SHA(p.read_bytes())}for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'};need(actual==d['files'],'exact complete retained archive member identity');return d['runner']
def selftest():
 positive=negative=0
 def pos(q,m):
  nonlocal positive
  need(q,m);positive+=1
 def neg(fn,m):
  nonlocal negative
  try:fn()
  except (AssertionError,ValueError,TypeError,KeyError,IndexError,StopIteration):negative+=1;return
  raise AssertionError('accepted adversary '+m)
 a=state(None);pos(report(a)['right']['observation']is None and report(a)['comparison']is None,'native source missing remains unknown')
 for left in IDS:
  for right in IDS:
   if left==right:continue
   for focus in ('left','right'):
    for view in ('labels','provenance'):
     s=dict(a,left=left,right=right,focus=focus,view=view);raw=canonical(s);r=report(state(raw));pos(r['left']['conditionId']==left and r['right']['conditionId']==right and (r['comparison']is None)==('C04'in(left,right)),'exact120 independent source fixtures')
 for k,v in [('revision',True),('revision',1.5),('left',['C01']),('right','C01'),('focus',['left']),('view','wrong'),('equipment','foreign'),('schema','foreign')]:
  neg(lambda k=k,v=v:state(canonical(dict(a,**{k:v}))),'canonical '+k)
 for q in ('{}',canonical(a)+' ',canonical(a).replace('"revision":0','"revision":0,"revision":0'),canonical(report(a))):neg(lambda q=q:state(q),'exact canonical malformed')
 for op in (['reset',1],['swap','bad'],['condition','unknown'],['view','bad'],['focus','bad'],['unknown']):neg(lambda op=op:transition(a,op),'typed '+str(op))
 pos(transition(a,['condition','C04'])['right']=='C01','active slot auto-swap')
 pos(drawing(True)['results']['totalHeightMm']is None and drawing(False)['results']['totalHeightMm']==40,'exact original drawing');
 pos(units('wrong\x00\ud800\n')==[119,114,111,110,103,0,55296,10],'lossless native UTF16')
 rect=dict(x=10,y=20,width=242.8,height=300,right=252.8,bottom=320);matte={'light':[.9,.8,.7,1]}
 op=dict(ordinal=1,id=DOC,context=1,kind='clear',method='clear',frame=1,rect=rect,ratio=1,expected=[242,300],actual=[242,300],nativeLost=False,valid=True,currentCanvas=True,sourceBound=True,color=matte['light'],viewport=[0,0,243,300],theme='light')
 ev=dict(frames=[op,dict(op,ordinal=2,kind='draw',method='drawElements')],stats={DOC:dict(clears=1,draws=1,badDraws=0,frame=1,operations=2)})
 pos(frame_check(ev,matte)[DOC]['draws']==1,'actual modeled proper fractional clear/draw')
 for field,value in [('actual',[600,400]),('expected',[243,300]),('viewport',[0,0,242,300]),('nativeLost',True),('valid',False),('color',[0,0,0,1]),('context',None),('frame',4),('sourceBound',False),('currentCanvas',False),('ordinal',1)]:
  q=copy.deepcopy(ev);q['frames'][1][field]=value;neg(lambda q=q:frame_check(q,matte),'actual native GPU '+field)
 q=copy.deepcopy(ev);q['frames'][0]['kind']='draw';neg(lambda:frame_check(q,matte),'draw without source clear')
 q=copy.deepcopy(ev);q['stats'][DOC]['draws']=0;neg(lambda:frame_check(q,matte),'forged draw count')
 q=copy.deepcopy(ev);q['frames'][1]['context']=9;neg(lambda:frame_check(q,matte),'substituted native context')
 g={'documentToken':'d','leaseEvents':[dict(documentToken='d',token=1,stage='request',ordinal=1,name=KEY,mode='exclusive',ifAvailable=True),dict(documentToken='d',token=1,stage='callback',ordinal=2,granted=True,name=KEY,mode='exclusive'),dict(documentToken='d',token=1,stage='callback-settled',ordinal=6)]}
 pos(lease_at(g,4)==1 and lease_at(g,7)is None,'exact live native exclusive interval')
 for field,val in [('name','foreign'),('mode','shared'),('documentToken','wrong')]:
  q=copy.deepcopy(g);q['leaseEvents'][1][field]=val;neg(lambda q=q:lease_at(q,4),'foreign native lease '+field)
 q=copy.deepcopy(g);q['leaseEvents'].insert(2,dict(q['leaseEvents'][1],token=2,ordinal=3));neg(lambda:lease_at(q,4),'duplicate native lease')
 origin='http://127.0.0.1:4000';path='/_astro/owned.js';url=origin+path;raw=b'export const value=1;';receipt=dict(path=path,bytes=len(raw),sha256=SHA(raw),representation='UTF8');docurl=origin+ROOT
 entry={'bytes':1,'sha256':'f'*64,'edges':[dict(parent=ENTRY,path=path,url=path,kind='html-script',line=1,column=2)]};build={ENTRY:entry,path:dict(bytes=len(raw),sha256=SHA(raw),edges=[])}
 req=dict(url=url,method='GET',loaderId='l',frameId='f',timestamp=1,type='Script',initiator={'type':'parser','url':docurl},documentURL=docurl);resp=dict(url=url,status=200,loaderId='l',frameId='f',timestamp=2);finish={'bytes':100,'time':3}
 pos(check_resource(req,resp,finish,receipt,receipt,origin,build,docurl)==path,'exact syntax-owned native transport')
 for target,k,v in [('request','method','POST'),('response','status',404),('response','frameId','foreign'),('finish','time',0),('body','sha256','0'*64),('server','bytes',2),('built','sha256','0'*64),('request','initiator',{'type':'script','url':origin+'/foreign.js'})]:
  r,s,f,b,c,x=map(copy.deepcopy,[req,resp,finish,receipt,receipt,build]);d={'request':r,'response':s,'finish':f,'body':b,'server':c,'built':x[path]}[target];d[k]=v;neg(lambda:check_resource(r,s,f,b,c,origin,x,docurl),'actual transport '+target+' '+k)
 q=copy.deepcopy(build);q[ENTRY]['edges']=[];neg(lambda:check_resource(req,resp,finish,receipt,receipt,origin,q,docurl),'unreachable native source path')
 for bad in ['https://evil.test'+path,origin+'/../owned.js',origin+'/owned%2ejs',origin+path+'#x']:neg(lambda bad=bad:source_path(bad,origin),'same origin path')
 q=copy.deepcopy(req);q['url']=url+'?foreign=1';z=copy.deepcopy(resp);z['url']=q['url'];neg(lambda:check_resource(q,z,finish,receipt,receipt,origin,build,docurl),'unauthorized same-origin query')
 sites=[dict(kind='desk',phase='write',file=path,line=0,column=8,call='localStorage.setItem(x,y)')]
 source_stack('Error\n at '+origin+path+':1:9',sites,'write','desk',origin);positive+=1
 for stack in ('Error at https://evil.test'+path+':1:9','Error at '+origin+path+':2:9','Error at '+origin+path+':1:200'):neg(lambda stack=stack:source_stack(stack,sites,'write','desk',origin),'foreign static source stack')
 def glrow(typ,stage,token,ordinal):return dict(type=typ,stage=stage,eventToken=token,ordinal=ordinal,tag='CANVAS',id=DOC,trusted=True,context=1,canvasCurrent=True,targetWindow=False,targetDocument=False,currentWindow=stage=='early',phase=1 if stage=='early'else 0,defaultPrevented=typ=='webglcontextlost'and stage=='post-task',canvasLost=typ=='webglcontextlost',time=ordinal,url=origin+ROOT)
 gl=[glrow('webglcontextlost','early',1,10),glrow('webglcontextlost','post-task',1,11),glrow('webglcontextrestored','early',2,15),glrow('webglcontextrestored','post-task',2,16)]
 pos(bool(gl_event_pair(gl,DOC,1,12)),'exact genuine native same event afterdispatch GL')
 for index,field,value in [(1,'eventToken',9),(1,'defaultPrevented',False),(0,'trusted',False),(2,'context',2),(2,'targetWindow',True),(3,'phase',2),(2,'ordinal',11),(0,'canvasCurrent',False)]:
  q=copy.deepcopy(gl);q[index][field]=value;neg(lambda q=q:gl_event_pair(q,DOC,1,12),'native GL '+field)
 bg,target=paper_ink('light');im=Image.new('RGB',(38,38),bg);face=ImageFont.truetype(FONT_PATHS['TeX Gyre Schola/400'],24);ImageDraw.Draw(im).text((10,6),'A',font=face,fill=target)
 box=[8,5,30,35];ink_support(im,box,'A','TeX Gyre Schola/400',24,target,bg);positive+=1
 for b in (Image.new('RGB',im.size,bg),Image.new('RGB',im.size,target)):
  neg(lambda b=b:ink_support(b,box,'A','TeX Gyre Schola/400',24,target,bg),'blank or flat foreground rejected')
 b=Image.new('RGB',im.size,bg);ImageDraw.Draw(b).rectangle((15,11,22,29),fill=target);neg(lambda:ink_support(b,box,'A','TeX Gyre Schola/400',24,target,bg),'foreign filled rectangle')
 # Exact context-history terminal progression, including external ABA.
 first=canonical(a);nextRaw=canonical(transition(a,['condition','C02']))
 third=canonical(transition(state(nextRaw),['condition','C03']))
 def E(token,seed,raw,t,writes,driver,events):
  return dict(documentToken=token,timeOrigin=1000,initialTime=t,seedApplied=seed,initialRaw=raw,initialUnits=units(raw),writes=writes,interventions=driver,events=events)
 def W(x,y,t,u):return dict(before=x,after=y,beforeUnits=units(x),afterUnits=units(y),startTime=t,time=u)
 e1=E('one',True,first,0,[W(first,nextRaw,2,2.1)],[],[])
 e2=E('two',False,nextRaw,3,[],[dict(W(nextRaw,third,4,4.1),kind='driverRaw'),dict(W(third,nextRaw,5,5.1),kind='driverRaw')],[])
 p1=dict(id=0,contextId=0,documents=[dict(frame=dict(loaderId='A'),evidence=e1)]);p2=dict(id=1,contextId=0,documents=[dict(frame=dict(loaderId='B'),evidence=e2)])
 snaps=[dict(page=0,loader='A',documentToken='one',timeOrigin=1000,time=1,raw=first,name='before'),dict(page=0,loader='A',documentToken='one',timeOrigin=1000,time=6,raw=nextRaw,name='terminal')]
 pos(native_history([p1,p2],snaps),'exact native context history with peer ABA')
 q=copy.deepcopy(snaps);q[-1]['raw']=third;neg(lambda:native_history([p1,p2],q),'unaccounted final revision')
 y=copy.deepcopy(p2);y['documents'][0]['evidence']['interventions'][1]['before']=first;y['documents'][0]['evidence']['interventions'][1]['beforeUnits']=units(first);neg(lambda:native_history([p1,y],snaps),'unaccounted transition predecessor')
 y=copy.deepcopy(p2);y['documents'][0]['evidence']['seedApplied']=True;neg(lambda:native_history([p1,y],snaps),'duplicate context seed')
 y=copy.deepcopy(p2);y['contextId']=1;neg(lambda:native_history([p1,y],snaps),'foreign browser context peer transition')
 # Parsed exact parent query and resource class, not arbitrary same-origin body.
 css='/styles/theme.css';font='/fonts/tex-gyre-schola/texgyreschola-regular.otf';graph={ENTRY:{'edges':[dict(parent=ENTRY,path=css,url=css+'?v=2',kind='html-link:stylesheet')]},css:{'edges':[dict(parent=css,path=font,url=font,kind='css-url')]},font:{}}
 request=dict(url=origin+font,type='Font',initiator={'type':'parser','url':origin+css+'?v=2'})
 pos(exact_parent(request,font,font,origin,graph,docurl),'exact CSS font parent query/class')
 for q in [dict(request,initiator={'type':'parser','url':origin+css+'?v=3'}),dict(request,type='Script')]:neg(lambda q=q:exact_parent(q,font,font,origin,graph,docurl),'wrong exact CSS query or class')
 # Source role native crop proof: reject fabricated owner/member even when
 # the same genuine glyph pixels are otherwise present.
 role=dict(text='A',theme='light',fontReady=True,rect=dict(x=0,y=0,width=38,height=38),nodes=[dict(node=0,text='A',path=[],tag='P',connected=True,within=True,rect=[0,0,38,38],lines=[[8,5,22,30]])],members=[dict(char='A',offset=0,end=1,node=0,rect=[8,5,22,30],font='TeX Gyre Schola',size='24px',weight='400',color='rgb(17, 17, 17)',transform='none',opacity='1',owner=dict(path=[],tag='P',connected=True,within=True,rect=[0,0,38,38]))],fonts=[dict(family='TeX Gyre Schola',status='loaded',weight='400')])
 pos(role_verify(im,role,'light',[0,0,38,38],'A')==1,'exact native modeled source role glyph owner')
 for field,value in [('offset',9),('node',1),('owner',dict(path=[1],tag='P',connected=True,within=True,rect=[0,0,38,38])),('rect',[20,5,30,30]),('font','Not TeX Gyre Schola')]:
  q=copy.deepcopy(role);q['members'][0][field]=value;neg(lambda q=q:role_verify(im,q,'light',[0,0,38,38],'A'),'actual source member '+field)
 # The independent HOLD's actual relation/type mismatch.
 q=dict(url=origin+css+'?v=2',type='Stylesheet',initiator={'type':'parser','url':docurl});pos(exact_parent(q,css,css+'?v=2',origin,graph,docurl),'actual stylesheet relation')
 neg(lambda:exact_parent(dict(q,type='Image'),css,css+'?v=2',origin,graph,docurl),'stylesheet cannot produce an Image request')
 preload=copy.deepcopy(graph);preload[ENTRY]['edges'][0].update({'kind':'html-link:preload','as':'style'});pos(exact_parent(q,css,css+'?v=2',origin,preload,docurl),'exact parsed preload as style');neg(lambda:exact_parent(dict(q,type='Font'),css,css+'?v=2',origin,preload,docurl),'preload as class cannot be replaced')
 # Genuine one glyph cannot be substituted for a repeated native character.
 double=copy.deepcopy(role);double['text']='AA';double['nodes'][0]['text']='AA';double['members'].append(dict(double['members'][0],offset=1,end=2,rect=[8.01,5,21.99,30]));neg(lambda:role_verify(im,double,'light',[0,0,38,38],'AA'),'same compositor A reused for repeated glyph')
 im2=Image.new('RGB',(60,38),bg);face=ImageFont.truetype(FONT_PATHS['TeX Gyre Schola/400'],24);ImageDraw.Draw(im2).text((10,6),'A',font=face,fill=target);ImageDraw.Draw(im2).text((32,6),'A',font=face,fill=target)
 double['rect']['width']=60;double['nodes'][0]['rect'][2]=60
 for v in double['members']:v['owner']['rect'][2]=60
 double['members'][1]['rect']=[30,5,22,30];double['nodes'][0]['lines']=[[8,5,44,30]];pos(role_verify(im2,double,'light',[0,0,60,38],'AA')==2,'two real owned separated glyphs')
 false=copy.deepcopy(double);false['members'][1]['rect']=[9,5,22,30];neg(lambda:role_verify(im2,false,'light',[0,0,60,38],'AA'),'overlapping near duplicate glyphs')
 false=copy.deepcopy(double);false['members'][1]['rect'][2]=1;neg(lambda:role_verify(im2,false,'light',[0,0,60,38],'AA'),'forged one-pixel glyph advance')
 # Census cannot pass with only HTML plus disconnected geometric arrays.
 def LR(i,tag,id,parent,rect,cls='',inputType=None):
  return dict(i=i,tag=tag,id=id,parent=parent,rect=rect,cls=cls,inputType=inputType,display='block',visibility='visible',overflowX='visible',connected=True,client=305,scroll=305)
 rootRect=[0,0,305,100,305,100];tiny=dict(inner=320,client=305,rootScroll=305,bodyClient=305,bodyScroll=305,scrollX=0,rows=[LR(0,'HTML','',None,rootRect)],file={'input':[10,10,10,10,20,20],'label':[0,0,20,20,20,20]})
 neg(lambda:layout_checks([dict(tiny,theme=t)for t in('light','dark')],'narrow_320'),'only HTML and disconnected file geometry cannot pass critical census')
 # Complete synthetic typed census with true source hierarchy.
 rr=[LR(0,'HTML','',None,rootRect),LR(1,'BODY','',0,rootRect)]
 def add(tag,id,parent,cls='',rect=rootRect,itype=None):
  i=len(rr);rr.append(LR(i,tag,id,parent,rect,cls,itype));return i
 exhibit=add('ARTICLE','lonza09-exhibit',1);view=add('DIV','lonza09-view',exhibit);desk=add('SECTION','lonza-record-desk',exhibit);owner=add('DIV','',desk,'lr-scroll');table=add('TABLE','',owner);label=add('LABEL','',desk,rect=[0,0,20,20,20,20]);file=add('INPUT','lonza-record-file',label,rect=[10,10,10,10,20,20],itype='file');add('TBODY','lonza-record-record-table',table)
 for k,t in CRITICAL_DOM.items():
  if any(x['id']==k for x in rr):continue
  add(t,k,desk if k.startswith('lonza-record-')else view if k==DOC else exhibit)
 complete=dict(tiny,rows=rr);pos(layout_checks([dict(complete,theme=t)for t in('light','dark')],'narrow_320')==2,'complete modeled typed source census')
 bad=copy.deepcopy(complete);bad['rows'][file]['parent']=desk;neg(lambda:layout_checks([dict(bad,theme=t)for t in('light','dark')],'narrow_320'),'file not owned by actual immediate LABEL')
 bad=copy.deepcopy(complete);bad['rows'][file]['inputType']='text';neg(lambda:layout_checks([dict(bad,theme=t)for t in('light','dark')],'narrow_320'),'wrong native source input type')
 bad=copy.deepcopy(complete);bad['rows'][view]['tag']='P';neg(lambda:layout_checks([dict(bad,theme=t)for t in('light','dark')],'narrow_320'),'wrong source viewport tag')
 # Exact source photo and actual request body with image coordinate compositor.
 photoPath='/equipment/07-09/front-quarter.webp';photoRaw=pathlib.Path('public'+photoPath).read_bytes();pic=Image.open(io.BytesIO(photoRaw)).convert('RGB');w,h=390,265;photo=pic.resize((w,h),Image.Resampling.BILINEAR);photoRow={'selector':'#lonza09-sources img[src$="front-quarter.webp"]','clip':[0,0,w,h],'detail':{'rect':dict(x=0,y=0,width=w,height=h),'photo':dict(src=origin+photoPath,complete=True,width=780,height=530,owner=True,fit='fill',padding='0px',border='0px')}}
 photoP=dict(origin=origin,requests={'id':dict(url=origin+photoPath,type='Image')},bodies={'id':dict(sha256=SHA(photoRaw),bytes=len(photoRaw))});photoD={'ids':['id']}
 pos(exact_photo(photo,photoRow,photoP,photoD),'exact pinned photo native body and modeled scaled source')
 forged=copy.deepcopy(photoRow);forged['detail']['photo']['src']='https://wrong-host.invalid/front-quarter.webp';neg(lambda:exact_photo(photo,forged,photoP,photoD),'foreign photo URL')
 bad=Image.new('RGB',(w,h));bad.putdata([((x*17)%256,(x*37)%256,(x*59)%256)for x in range(w*h)]);neg(lambda:exact_photo(bad,photoRow,photoP,photoD),'unrelated many-color photo')
 swap=Image.open('public/equipment/07-09/front-elevation.webp').convert('RGB').resize((w,h));neg(lambda:exact_photo(swap,photoRow,photoP,photoD),'swapped original photo')
 wrong=copy.deepcopy(photoP);wrong['bodies']['id']['sha256']='0'*64;neg(lambda:exact_photo(photo,photoRow,wrong,photoD),'wrong underlying native source photo bytes')
 # Independent V2 residuals: exact real GLB native fetch class and inline
 # emitted document location cannot be replaced by a foreign class/point.
 glb='/equipment/07-09/lonza-core-x.glb';module='/_astro/simulator.Exact.js';g2={ENTRY:{'edges':[dict(parent=ENTRY,path=module,url=module,kind='html-script')]},module:{'edges':[dict(parent=module,path=glb,url=glb,kind='explicit-loader',loaderMethod='loadAsync',callStartLine=0,callStartColumn=100,callEndLine=0,callEndColumn=145)]},glb:{}}
 request=dict(type='Fetch',url=origin+glb,initiator=dict(type='script',url=origin+module,lineNumber=0,columnNumber=110))
 pos(exact_parent(request,glb,glb,origin,g2,docurl),'original GLTFLoader native FileLoader Fetch exact source span')
 for kind in ('Image','Script','XHR'):neg(lambda kind=kind:exact_parent(dict(request,type=kind),glb,glb,origin,g2,docurl),'GLB native fetch cannot substitute '+kind)
 bad=copy.deepcopy(g2);bad[module]['edges'][0]['loaderMethod']='load';neg(lambda:exact_parent(request,glb,glb,origin,bad,docurl),'unproven GLB loader method')
 leaf='/_astro/child.js';inline={ENTRY:{'edges':[dict(parent=ENTRY,path=leaf,url=leaf,kind='html-inline-esm-static',line=3,column=90)]},leaf:{}}
 r=dict(type='Script',url=origin+leaf,initiator=dict(type='script',url=docurl,lineNumber=3,columnNumber=90));pos(exact_parent(r,leaf,leaf,origin,inline,docurl),'exact inline emitted static source position')
 bad=dict(r,type='Fetch',initiator=dict(type='script',url=docurl,lineNumber=999,columnNumber=999));neg(lambda:exact_parent(bad,leaf,leaf,origin,inline,docurl),'wrong inline relation/type and coordinates')
 for bad in (dict(r,type='Fetch'),dict(r,initiator=dict(r['initiator'],columnNumber=999)),dict(r,initiator=dict(r['initiator'],lineNumber=999))):neg(lambda bad=bad:exact_parent(bad,leaf,leaf,origin,inline,docurl),'wrong inline native class or exact source coordinate')
 css='/_astro/style.css';vite={ENTRY:{'edges':[dict(parent=ENTRY,path=css,url=css,kind='html-inline-vite-deps')]},css:{}};pos(exact_parent(dict(r,type='Stylesheet'),css,css,origin,vite,docurl),'exact Vite CSS dependency class');neg(lambda:exact_parent(r,css,css,origin,vite,docurl),'Vite CSS cannot be Script')
 never=copy.deepcopy(gl)
 for event in never:event['canvasLost']=False
 neg(lambda:gl_event_pair(never,DOC,1,12),'trusted native event names alone cannot demonstrate actual loss')
 for index in range(4):
  bad=copy.deepcopy(gl);bad[index]['canvasLost']=not bad[index]['canvasLost'];neg(lambda bad=bad:gl_event_pair(bad,DOC,1,12),'every early/post native GL context state required')
 down=dict(pointerId=17,ordinal=1,eventToken=1,documentToken='source')
 cancel=dict(type='pointercancel',stage='early',trusted=True,pointerId=17,id=DESK,tag='CANVAS',canvasCurrent=True,context=3,pointerType='touch',primary=True,phase=1,currentWindow=True,ordinal=2,eventToken=2,documentToken='source',targetWindow=False,targetDocument=False)
 pos(touch_cancel([cancel],down,3),'genuine native owned early touch cancellation after down')
 for field,value in [('id',DOC),('stage','post-task'),('pointerId',18),('context',5),('ordinal',0),('eventToken',1),('documentToken','foreign'),('canvasCurrent',False),('phase',0),('primary',False),('targetWindow',True),('pointerType','mouse')]:
  neg(lambda field=field,value=value:touch_cancel([dict(cancel,**{field:value})],down,3),'foreign or out-of-order native touch cancel '+field)
 neg(lambda:touch_cancel([cancel,dict(cancel,type='pointerup',ordinal=3)],down,3),'canceled source gesture must not commit on release')
 # Independent complete emitted byte/AST receipt fixtures, not native actual.
 raws={'d.js':b'documentary source','l.js':b'desk source'};rs=[];ss=[]
 for name,kind,rec in [('d.js','documentary',True),('l.js','desk',False)]:
  site=dict(file='/_astro/'+name,phase='ray',kind=kind,line=0,column=7,call='r.intersectObject(m,!0)'if rec else'r.intersectObjects(m,!1)',owners='owners',recursive=rec,functionBytes=23,functionSha256='f'*64)
  row=dict(file=site['file'],name=name,bytes=len(raws[name]),sha256=SHA(raws[name]),accepted=[site],candidates=[dict(line=0,column=7,call=site['call'],recognized=rec,ownerArgument='owners',parent='CallExpression',functionBytes=23,functionSha256='f'*64)])
  if kind=='documentary':row['candidates'].append(dict(line=0,column=3,call='r.intersectObject(sprite)',recognized=None,booleanAST=None,ownerArgument=None,parent='MemberExpression',functionBytes=23,functionSha256='f'*64))
  rs.append(row);ss.append(dict(site,bytes=row['bytes'],sha256=row['sha256']))
 pos(compiled_check(rs,copy.deepcopy(rs),raws,dict(raws),ss,{q['file']:(q['bytes'],q['sha256'])for q in ss}),'exact complete emitted bytes and reviewed AST site receipt')
 neg(lambda:compiled_check(rs,copy.deepcopy(rs),raws,dict(raws),ss,PRIOR_COMPILED_0709),'native successor cannot substitute different prior emitted source SHA')
 for kind in ('missing','extra','changed','wrongAST','wrongOwner','wrongSHA','wrongCoordinate','wrongFreshManifest','missingGuard','promotedGuard'):
  r=copy.deepcopy(rs);other=copy.deepcopy(rs);a=dict(raws);f=dict(raws)
  if kind=='missing':a.pop('d.js')
  elif kind=='extra':a['extra.js']=b'other'
  elif kind=='changed':a['d.js']=b'changed'
  elif kind=='wrongAST':r[0]['candidates'][0]['recognized']=False;other=copy.deepcopy(r)
  elif kind=='wrongOwner':r[0]['candidates'][0]['ownerArgument']='foreign';other=copy.deepcopy(r)
  elif kind=='wrongSHA':r[0]['sha256']='0'*64;other=copy.deepcopy(r)
  elif kind=='wrongCoordinate':r[0]['candidates'][0]['column']=999;other=copy.deepcopy(r)
  elif kind=='missingGuard':r[0]['candidates'].pop();other=copy.deepcopy(r)
  elif kind=='promotedGuard':r[0]['candidates'][1]['recognized']=True;other=copy.deepcopy(r)
  else:other[0]['name']='other.js'
  neg(lambda r=r,other=other,a=a,f=f:compiled_check(r,other,a,f,ss),'compiled source '+kind)
 print(json.dumps({'positive':positive,'negative':negative,'scope':'modeled verifier adversaries, not native actual'}))
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--selftest',action='store_true');ap.add_argument('--input');ap.add_argument('--jobs');ap.add_argument('--revision');ap.add_argument('--run');ap.add_argument('--independent');a=ap.parse_args()
 if a.selftest:selftest();return
 root=pathlib.Path(a.input);ind=pathlib.Path(a.independent);jobs=read(a.jobs)['jobs'];need(len(jobs)==14 and len({j['id']for j in jobs})==14,'exact thirteen capture jobs plus strict union');official={j['name']:j for j in jobs};need(set(official)=={'strict-union',*['capture ('+c+')'for c in CASES]},'exact official job roster')
 need({p.name for p in root.iterdir()if p.is_dir()}=={'lonza-0709-'+c for c in CASES},'exact thirteen actual artifact directories')
 rows=[]
 for case in CASES:
  job=official['capture ('+case+')'];need(job['conclusion']=='success'and str(job['run_id'])==a.run and job['head_sha']==a.revision and job['run_attempt']==1,'official first natural actual capture GREEN '+case)
  d=root/('lonza-0709-'+case);runner=inventory(d);need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==a.run and runner['GITHUB_SHA']==a.revision and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_REF']==BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64'and bool(runner['RUNNER_NAME']),'exact actual official artifact runner identity')
  rows.append(verify(d,case,a.revision,ind))
 need(len(rows)==13,'all exact actual native case receipts');print(json.dumps({'revision':a.revision,'run':a.run,'rows':rows},indent=2))
if __name__=='__main__':main()
