"""Independent additive actual-native QA verifier. No instrument or biological claim."""
import argparse,base64,copy,functools,hashlib,io,json,math,pathlib,re,sys,urllib.parse
from collections import Counter
from PIL import Image,ImageDraw,ImageFont
from ray import nearest,ray as independent_ray,project,point
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/07-15/simulator/';ENTRY=ROOT+'index.html'
BRANCH='refs/heads/equipment/qa-07-15-synthecon-third-4b316c'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BASE_TREE='be02ea4d232a3c6db5989f4f9feedb3854cdd550';SOURCE_TREE='85bcc87fb3aae173290e31649aa4c626c48df0e2'
KEY='bts.equipment.07-15.tracer-ring.v1';DOC='rccs-model';DESK='rccs-tracer-model'
PEER=b'<!doctype html><meta charset="utf-8"><title>RCCS-4D QA independent peer</title><p>Independent storage peer only.</p>\n'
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
SECTORS=tuple('S%d'%i for i in range(1,9));RULES=('carry','share')
def state(raw):
 if raw is None:return dict(schema='bts.rccs4d.abstract-tracer.v1',equipment='07-15',revision=0,seed='S1',rule='carry',step=0)
 need(type(raw)is str,'exact canonical graph state');s=json.loads(raw,object_pairs_hook=unique_pairs)
 need(type(s)is dict and list(s)==['schema','equipment','revision','seed','rule','step']and s['schema']=='bts.rccs4d.abstract-tracer.v1'and s['equipment']=='07-15'and type(s['revision'])is int and 0<=s['revision']<=2**53-1 and type(s['seed'])is str and s['seed']in SECTORS and type(s['rule'])is str and s['rule']in RULES and type(s['step'])is int and 0<=s['step']<=12 and canonical(s)==raw,'strict canonical fictional tracer state')
 return s
def transition(s,a):
 v=dict(s);need(type(a)is list and len(a)in(1,2)and v['revision']<2**53-1,'typed tracer action');k=a[0];arg=a[1]if len(a)==2 else None;v['revision']+=1
 if k=='seed':need(len(a)==2 and type(arg)is str and arg in SECTORS,'exact known sector');v.update(seed=arg,step=0)
 elif k=='rule':need(len(a)==2 and type(arg)is str and arg in RULES,'exact known discrete graph rule');v.update(rule=arg,step=0)
 elif k=='step':need(len(a)==1 and v['step']<12,'finite abstract graph step');v['step']+=1
 elif k=='reset':need(len(a)==1,'exact reset');v=dict(state(None),revision=v['revision'])
 else:raise AssertionError('unsupported source action')
 return state(canonical(v))
def fixed6(x):
 from decimal import Decimal,ROUND_HALF_UP
 return str(Decimal(x).quantize(Decimal('.000001'),rounding=ROUND_HALF_UP))
def compact_number(x):return int(x) if x==int(x) else x
def report(s):
 def walk(rule):
  a=[0]*8;a[SECTORS.index(s['seed'])]=1;den=1;out=[a[:]]
  for k in range(s['step']):
   b=[0]*8
   for i,v in enumerate(a):
    if rule=='carry':b[(i+1)%8]+=v
    else:b[i]+=v;b[(i+1)%8]+=2*v;b[(i+2)%8]+=v
   a=b;den*=4 if rule=='share'else 1;need(sum(a)==den and all(0<=x<=den for x in a),'exact independent integer conservation')
   out.append([compact_number(v/den)for v in a])
  return out
 active=walk(s['rule']);other=RULES[1-RULES.index(s['rule'])];reference=walk(other);a=active[-1];b=reference[-1]
 return dict(schema='bts.rccs4d.abstract-tracer-report.v1',equipment='07-15',revision=s['revision'],seed=s['seed'],rule=s['rule'],step=s['step'],other=other,rows=[dict(id=id,weight=a[i],comparison=b[i])for i,id in enumerate(SECTORS)],active=active,reference=reference,total=compact_number(sum(a)),comparisonTotal=compact_number(sum(b)),occupied=sum(v>0 for v in a),spread=compact_number(sum(v*v for v in a)),scope='Fictional closed eight-node accounting graph. No instrument coupling, physical transport, biological material, time, settings, prediction or calibration.',measured=False,prediction=False,calibrated=False,note='Read-only derived report. Only canonical state is portable.')
SHAPES={'rectangle':[[0,0],[8,0],[8,6],[0,6]],'notched':[[0,0],[8,0],[8,3],[5,3],[5,7],[0,7]],'flat':[[0,0],[8,0],[5,0]]}
LABELS={'rectangle':'Rectangle','notched':'Notched outline','flat':'Flat negative fixture'}
def drawing(view,rev=1):
 need(view in SHAPES and type(rev)is int and rev>0,'exact stored source outline');v=SHAPES[view];area=abs(sum(x*p[1]-y*p[0]for (x,y),p in zip(v,v[1:]+v[:1])))/2
 return dict(schema='bts.abstract-outline-area.v1',deviceId='07-15',kind='static documentation',sourceId='inert-outlines-01',sourceRevision=0,readRevision=rev,outlineId=view,vertices=v,vertexCount=len(v),status='closed-region'if area else'degenerate',area=int(area)if area else None,units='abstract units squared',instrumentStateModeled=False)
def drawing_view(s):return s['documentary']['shape']
def drawing_step(s,owner):return owner.split(':')[1]if isinstance(owner,str)and owner.startswith('select:')else drawing_view(s)
def drawing_revision(s,ev,hits_used):
 # Original source starts with reduce(initial(),'view'), i.e. Notched r1.
 # Count every actual admitted native SELECT change (including keyboard
 # intermediate changes), exact current reset, and only independently
 # verified same-document admitted documentary native ray actions.
 need(s['documentToken']==ev['documentToken']and type(s['ordinal'])is int and s['ordinal']>0,'actual current source document drawing revision prefix')
 rows=[];tokens=set()
 for v in ev['events']:
  if v['ordinal']>=s['ordinal']or v['stage']!='early'or v['trusted']is not True:continue
  if not (v['type']=='change'and v['id']=='rccs-outline' or v['type']=='click'and v['id']=='rccs-reset'):continue
  need(v['documentToken']==s['documentToken']and v['url']==s['url']and v['currentWindow']is True and v['targetWindow']is False and v['targetDocument']is False and v['phase']==1 and type(v['ordinal'])is int and v['ordinal']>0 and type(v['eventToken'])is int and v['eventToken']>0 and v['eventToken']not in tokens and type(v['time'])in(int,float)and math.isfinite(v['time'])and v['time']<=s['time'],'exact trusted current native original drawing control event')
  tokens.add(v['eventToken'])
  if v['id']=='rccs-outline':
   need(v['tag']=='SELECT'and v['selectCurrent']is True and type(v['selectValue'])is str and v['selectValue']in SHAPES,'exact genuine current native original outline selection')
   rows.append((v['ordinal'],v['time'],'select:'+v['selectValue']))
  else:
   need(v['tag']=='BUTTON'and v['drawingResetCurrent']is True,'exact genuine current native original reset control')
   rows.append((v['ordinal'],v['time'],'reset'))
 for n in ev['nativeHits']:
  if n['kind']!='documentary'or n['ordinal']>=s['ordinal']:continue
  ident=(s['page'],s['loader'],n['ordinal']);need(ident in hits_used and n['documentToken']==s['documentToken']and n['canvas']==DOC and type(n['ordinal'])is int and type(n['eventOrdinal'])is int and n['eventOrdinal']<n['ordinal'] and type(n['time'])in(int,float)and math.isfinite(n['time'])and n['time']<=s['time'],'exact independently consumed current documentary native source ray prefix')
  owner=n['hit']['owner']
  if owner is None:continue
  need(owner=='view'or type(owner)is str and owner.startswith('select:')and owner.split(':')[1]in SHAPES and len(owner.split(':'))==2,'exact original drawing native ray action')
  rows.append((n['ordinal'],n['time'],owner))
 rows.sort();need(len({v[0]for v in rows})==len(rows)and all(a[1]<=b[1]for a,b in zip(rows,rows[1:])),'actual exact ordered unique original drawing source action timeline')
 shape,rev='notched',1
 for _,__,k in rows:
  if k=='reset':shape,rev='notched',1
  else:
   if k.startswith('select:'):shape=k.split(':')[1]
   rev+=1
 need(shape==drawing_view(s),'independently replayed actual documentary shape equals current native control')
 return rev
def drawing_text(view):
 d=drawing(view);return 'Fixed drawing inert-outlines-01 · '+LABELS[view]+' · '+str(d['vertexCount'])+' stored vertices'
def drawing_result(view):
 a=drawing(view)['area'];return 'No enclosed region. Area is undefined.'if a is None else str(a)+' square drawing units.'
def equal_numeric(a,b,eps=2e-12):
 if type(a)is bool or type(b)is bool:return a is b
 if isinstance(a,(int,float))and isinstance(b,(int,float)):return math.isfinite(a)and math.isfinite(b)and abs(a-b)<=eps*max(1,abs(a),abs(b))
 if isinstance(a,list)and isinstance(b,list):return len(a)==len(b)and all(equal_numeric(x,y,eps)for x,y in zip(a,b))
 if isinstance(a,dict)and isinstance(b,dict):return set(a)==set(b)and all(equal_numeric(a[k],b[k],eps)for k in a)
 return a==b
def geometry_asset(g):return g['asset']if g['kind']=='documentary'else'desk'
def relocated(name,base,s):
 m=base['matrix'][:];i=base['inverse'][:];row=next(r for r in report(s)['rows']if name.endswith(' '+r['id']))
 v=row['weight']if name.startswith('Active fraction ')else row['comparison'];h=.012+.20*v;scale=h/.012
 for k in range(4):m[4+k]*=scale
 m[13]=.060+h/2
 for k in range(4):i[4*k+1]/=scale
 for k in range(3):i[12+k]=-sum(i[4*j+k]*m[12+j]for j in range(3))
 return m,i
def geom_check(actual,expected):
 rows=actual['meshes'];asset=geometry_asset(actual);want=expected[asset];need(len(rows)==len(want)and len({m['uuid']for m in rows})==len(rows)and len({tuple(m['path'])for m in rows})==len(rows),'exact native mesh and owner path roster')
 s=state(actual['raw'])if asset=='desk'else None
 for m,w in zip(rows,want):
  n=w['name'];need(m['visible']is w['visible'] and m['name']==n and m['originalName']==w['originalName']and m['itemSize']==w['itemSize']==3 and m['side']==w['side']and m['index']==w['index'],'exact original/source mesh primitive and visibility '+n)
  matrix,inverse=relocated(n,w,s)if s and n.startswith(('Active fraction ','Comparison fraction '))else(w['matrix'],w['inverse'])
  need(m['position']==w['position']and equal_numeric(m['matrix'],matrix)and equal_numeric(m['inverse'],inverse),'exact original/independent geometry and transformation '+n)
  color=w['material']
  if s and n=='Sector_'+s['seed']:color='f4e6be'
  elif s and n=='Rule_'+s['rule']:color='d6ad6a'
  elif s and n=='Advance_step':color='d6ad6a'if s['step']<12 else'968b77'
  need(m['material']==color,'exact actual source material '+n)
  text=tray_label(n)if s else None
  if text is not None:need(m.get('texture') is not None,'actual exact source-owned texture '+n);texture_pixels(m['texture'],m['uuid'],n)
  elif n=='Original detached abstract outline overlay':need(m.get('texture') is not None and m['texture']['sourceMesh']==m['uuid'] and m['texture']['canvasOwner']is True,'exact original detached overlay texture ownership')
  else:need(m.get('texture') is None,'no foreign source plaque texture on passive mesh')
 return want
def camera_check(c,kind):
 need(c['kind']==kind and c['rendererCanvas']==(DOC if kind=='documentary'else DESK)and c['nativeLost']is False and type(c['context'])is int,'exact actual renderer owner')
 b=c['rect'];need(all(math.isfinite(b[k])for k in ('x','y','width','height','right','bottom'))and b['width']>0 and b['height']>0 and equal_numeric(b['right'],b['x']+b['width'])and equal_numeric(b['bottom'],b['y']+b['height']),'exact native CSS rectangle')
 need(c['backing']==[math.floor(b['width']*c['pixelRatio']),math.floor(b['height']*c['pixelRatio'])]and min(c['backing'])>0 and equal_numeric(c['aspect'],b['width']/b['height'])and c['zoom']>0,'native backing and fractional projection')
 near,far=(.006,15)if kind=='documentary'else(.01,8);need((35 if kind=='documentary'else 42)<=c['fov']<180,'actual bounded adapted perspective')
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
DIRECT_VIEWS={'whole':([1.07,1.19,1.94],[.134,.60,.025]),'front':([.125,1.175,1.78],[.142,.60,.042]),'exterior':([-.519,1.296,.712],[-.15,.884,-.041]),'chart':([.761,1.294,.953],[.461,.927,.102])}
DIRECT_BOUNDS={'whole':[[-.4245,0,-.235],[.706,1.1165,.2855]],'front':[[-.4245,0,-.235],[.706,1.1165,.2855]],'exterior':[[-.3635,.79,-.1895],[.0985,1.019,.088]],'chart':[[.283,.79,.0115],[.639,1.1165,.2305]]}
HISTORY_BOUNDS=[[-.3635,.72,-1.5065],[.1075,.949,-1.232]]
HC=[(a+b)/2 for a,b in zip(*HISTORY_BOUNDS)]
HISTORY_VIEWS={'whole':([HC[0]+.55,HC[1]+.46,HC[2]+.85],HC),'front':([HC[0],HC[1]+.20,HC[2]+.85],HC),'exterior':([HC[0]-.55,HC[1]+.46,HC[2]+.85],HC)}
DESK_VIEWS={'overview':([.83,1.02,1.25],[0,.06,0]),'plan':([.04,1.32,.43],[0,.06,0])}
def preset(c,kind,view):
 asset=c.get('asset');poses=DIRECT_VIEWS if kind=='documentary'and asset=='direct'else HISTORY_VIEWS if kind=='documentary'and asset=='history'else DESK_VIEWS
 B=DIRECT_BOUNDS[view]if poses is DIRECT_VIEWS else HISTORY_BOUNDS if poses is HISTORY_VIEWS else[[-.53,0,-.53],[.53,.30,.53]]
 return poses[view],B
def check_preset(c,kind,view,expected):
 camera_check(c,kind);(p,target),B=preset(c,kind,view);z=normalized(sub(p,target));x=normalized(cross([0,1,0],z));y=cross(z,x);t=0
 for X in (B[0][0],B[1][0]):
  for Y in (B[0][1],B[1][1]):
   for Z in (B[0][2],B[1][2]):
    v=sub([X,Y,Z],p);depth=-sum(a*b for a,b in zip(v,z));need(depth>0,'exact source frame depth');t=max(t,abs(sum(a*b for a,b in zip(v,x)))/(depth*c['aspect']),abs(sum(a*b for a,b in zip(v,y)))/depth)
 f=max(35 if kind=='documentary'else 42,math.degrees(2*math.atan(t/.88)))
 need(equal_numeric(c['position'],p)and equal_numeric(c['fov'],f)and equal_numeric(c['matrix'][8:11],z),'exact native source preset projection');return True
def doc(transport,s):
 p=next(p for p in transport if p['id']==s['page']);d=next(d for d in p['documents']if d['frame']['loaderId']==s['loader']);need(d['frame']['id']==s['frame']and d['evidence']['documentToken']==s['documentToken'],'same exact native document/frame/loader')
 return p,d,d['evidence']
def between(a,z,transport):
 need((a['page'],a['loader'],a['frame'],a['documentToken'])==(z['page'],z['loader'],z['frame'],z['documentToken'])and a['ordinal']<z['ordinal'],'same live native document order')
 return [e for e in doc(transport,a)[2]['events']if a['ordinal']<e['ordinal']<z['ordinal']]
def ptr(events,t,id,x,y,phase):
 return [e for e in events if e['stage']=='early' and e['type']==phase and e['id']==id and e['trusted']is True and e.get('primary')is True and e.get('pointerType')==t and abs(e.get('x',1e9)-x)<=1 and abs(e.get('y',1e9)-y)<=1 and e.get('button')==0 and e.get('buttons')==(1 if phase=='pointerdown'else 0)and e.get('canvasCurrent')is True and e.get('pointOwnsCanvas')is True]
def lease_at(ev,ordinal):
 rows=[q for q in ev['leaseEvents']if q['ordinal']<ordinal];life={};active=None;previous=0;lastTime=-1;nextToken=1
 for q in rows:
  token=q['token'];stage=q['stage'];t=q['time'];need(type(token)is int and token>0 and q['documentToken']==ev['documentToken'] and type(q['ordinal'])is int and q['ordinal']>previous and type(t)in(int,float)and math.isfinite(t)and t>=lastTime and t>=0,'exact positive chronological native lease token and clock');previous=q['ordinal'];lastTime=t
  if stage=='request':
   need(token==nextToken and token not in life and q['name']==KEY and q['mode']=='exclusive'and q['ifAvailable']is True,'exact sequential native exclusive request');nextToken+=1;life[token]='request'
  elif stage=='callback':
   need(life.get(token)=='request'and type(q['granted'])is bool,'one native callback per exact request')
   if q['granted']:
    need(q['name']==KEY and q['mode']=='exclusive'and active is None,'exact one current native exclusive grant');active=token
   else:need(q['name']is None and q['mode']is None,'exact denied native lock callback')
   life[token]='callback'
  elif stage in ('callback-settled','callback-error'):
   need(life.get(token)=='callback','one settlement or error per native callback');life[token]=stage
   if active==token:active=None
  elif stage in ('request-complete','request-error'):
   need(life.get(token) in ({'callback-settled'}if stage=='request-complete'else{'request','callback-error'}),'exact completed or failed native request chronology');life[token]=stage
   need(active!=token,'request cannot complete while current native callback still owns lease')
  else:need(False,'unknown native lock lifecycle stage')
 return active
def native_history(transport,snapshots):
 # Actual per-document ordinal is authoritative for same-document writes;
 # cross-document clocks admit only actual overlapping observed peer transition.
 groups={};allTokens=set();allSnapshots=set()
 for p in transport:
  need(type(p['contextId'])is int and p['contextId']>=0,'exact browser context identity')
  groups.setdefault(p['contextId'],[]).append(p)
 for group in groups.values():
  initial=[];changes=[];checks=[];docmap={};observed={}
  def observe(e,token,row,name,ordKey='ordinal',timeKey='time',rawKey='raw',unitsKey='rawUnits',writesKey='writes'):
   ordinal=row[ordKey];when=row[timeKey];raw=row[rawKey];unit=row[unitsKey];writes=row[writesKey]
   need(type(ordinal)is int and ordinal>0 and type(when)in(int,float)and math.isfinite(when)and when>=e['initialTime'] and unit==units(raw)and type(writes)is int and writes==sum(w['ordinal']<ordinal for w in e['writes']),'exact own native observation raw units/time/write prefix '+name)
   need(row.get('documentToken',token)==token,'exact native observation document identity '+name)
   key=(token,ordinal);val=(e['timeOrigin']+when,raw,writes)
   if key in observed:need(observed[key]==val,'same exact duplicate native witness from independent receipt '+name)
   else:observed[key]=val;checks.append((val[0],raw,token,ordinal,name))
  for p in group:
   for d in p['documents']:
    e=d['evidence'];token=e['documentToken'];need(token not in allTokens and e['initialUnits']==units(e['initialRaw'])and type(e['seedApplied'])is bool and type(e['timeOrigin'])in(int,float)and math.isfinite(e['timeOrigin'])and type(e['initialTime'])in(int,float)and math.isfinite(e['initialTime'])and e['initialTime']>=0,'exact document initialization raw/clock')
    allTokens.add(token);docmap[token]=(p,d);stamp=e['timeOrigin']+e['initialTime']
    if e['seedApplied']:initial.append((stamp,e['initialRaw']))
    checks.append((stamp,e['initialRaw'],token,0,'document initial'))
    local=[]
    for q in e['writes']+[x for x in e['interventions']if x['kind']=='driverRaw']:
     need(type(q['ordinal'])is int and q['ordinal']>0 and q['beforeUnits']==units(q['before'])and q['afterUnits']==units(q['after'])and all(type(q[x])in(int,float)and math.isfinite(q[x])for x in ('startTime','time'))and e['initialTime']<=q['startTime']<=q['time'],'exact chronological UTF16 storage transition')
     local.append(q);changes.append((e['timeOrigin']+q['startTime'],e['timeOrigin']+q['time'],q['before'],q['after'],token,q['ordinal']))
    need(len({q['ordinal']for q in local})==len(local),'no duplicate own native storage transition ordinal')
    for family in ('frames','events','nativeHits','leaseEvents','blobs','fileReads','modals'):
     for q in e[family]:
      observe(e,token,q,family,unitsKey='rawUnits'if family in ('frames','events','nativeHits')else'units')
      if family=='fileReads'and 'resolvedRaw'in q:observe(e,token,q,'native file resolution',ordKey='resolvedOrdinal',timeKey='resolvedTime',rawKey='resolvedRaw',unitsKey='resolvedUnits',writesKey='resolvedWrites')
      if family=='blobs':
       for v in q.get('revocations',[]):observe(e,token,v,'native Blob revocation')
       for v in q.get('clicks',[]):observe(e,token,v,'native Blob anchor click')
    for q in e['interventions']:
     if q['kind']!='driverRaw'and 'raw'in q:observe(e,token,q,'native intervention',unitsKey='units'if q['kind']=='nativeGL'else'rawUnits')
    observe(e,token,d['terminal'],'exact native terminal snapshot')
  need(len(initial)==1,'one exact initial driver seed per browser context')
  time,current=initial[0];changes.sort(key=lambda x:(x[0],x[1],x[4],x[5]))
  for start,end,before,after,owner,ordinal in changes:
   need(start>=time-.05 and before==current,'no unaccounted native storage raw/revision progression')
   current=after;time=end
  for s in snapshots:
   if s['documentToken'] not in docmap:continue
   p,d=docmap[s['documentToken']];need(s['name']not in allSnapshots and s['page']==p['id']and s['loader']==d['frame']['loaderId']and s['timeOrigin']==d['evidence']['timeOrigin'],'exact current native unique snapshot document clock')
   allSnapshots.add(s['name']);observe(d['evidence'],s['documentToken'],s,s['name'])
  for p in group:
   for pair in p.get('pagehide',[]):
    for q in (pair['early'],pair['late']):
     token=q['documentToken'];need(token in docmap and docmap[token][0]['id']==p['id']and q['timeOrigin']==docmap[token][1]['evidence']['timeOrigin'],'actual late source pagehide same document clock')
     observe(docmap[token][1]['evidence'],token,q,'actual navigation pagehide')
  lag=set()
  for p in group:
   for d in p['documents']:
    e=d['evidence'];used=set();last=-1;deliveries=[];token=e['documentToken'];lastEventOrdinal=0;lastEventTime=-1;lastEventToken=0
    # The producer captures StorageEvent exactly once in the early native
    # Window listener. Unlike GL/pagehide, no late duplicate is registered.
    for q in e['events']:
     if q['type']!='storage'or q.get('key')!=KEY or not q.get('storageLocal'):continue
     need(q['trusted']is True and q['documentToken']==token and q['targetWindow']is True and q['targetDocument']is False and q['currentWindow']is True and q['stage']=='early'and q['phase']==2 and q['id']=='window'and q['url']==d['frame']['url']and type(q['eventToken'])is int and q['eventToken']>lastEventToken and sum(v.get('eventToken')==q['eventToken']for v in e['events'])==1 and type(q['ordinal'])is int and q['ordinal']>lastEventOrdinal and type(q['time'])in(int,float)and math.isfinite(q['time'])and q['time']>=lastEventTime,'actual unique positive current Window StorageEvent token and ordered native ordinal/time')
     lastEventOrdinal=q['ordinal'];lastEventTime=q['time'];lastEventToken=q['eventToken']
     exact=[i for i,(start,end,before,after,owner,_)in enumerate(changes)if before==q['oldValue']and after==q['newValue']and owner!=token and start<=e['timeOrigin']+q['time']+.05 and i not in used and i>last]
     need(exact,'exact distinct ordered native peer event from actual context storage transition');i=exact[0];used.add(i);last=i;deliveries.append((i,q))
    # A paired driver ABA can deliver the first new raw in the old writer
    # before its opposite delivery, despite both peer writes already ending.
    for (i,x),(j,y) in zip(deliveries,deliveries[1:]):
     start,end,A,B,owner,oi=changes[i];start2,end2,B2,A2,owner2,oj=changes[j]
     if not(j==i+1 and owner==owner2 and B==B2 and A==A2 and A!=B and oj==oi+1 and end<=start2):continue
     peer=docmap[owner][1]['evidence'];driver=[q for q in peer['interventions']if q['kind']=='driverRaw'and q['ordinal'] in (oi,oj)]
     if not(len(driver)==2 and [q['ordinal']for q in driver]==[oi,oj]and driver[0]['before']==A and driver[0]['after']==driver[1]['before']==B and driver[1]['after']==A and driver[0]['writes']==driver[1]['writes']==sum(q['ordinal']<oi for q in peer['writes']) and not any(oi<=q['ordinal']<=oj for q in peer['writes'])):continue
     live=x.get('lease');settled=[q for q in e['leaseEvents']if x['ordinal']<q['ordinal']<y['ordinal']]
     if not(type(live)is int and lease_at(e,x['ordinal'])==live and x.get('authority')=='Exclusive writer'and y.get('authority')=='Read only'and y.get('lease')is None and all(y.get(k)is True for k in ('controlsDisabled','saveDisabled','reportDisabled','fileDisabled'))and x['stage']==y['stage']=='early'and all(q.get('currentWindow')is True and q.get('phase')==2 and q.get('id')=='window'and q.get('url')==d['frame']['url']for q in (x,y))and x['eventToken']!=y['eventToken']and x['ordinal']<y['ordinal']and end2<=e['timeOrigin']+x['time']<=e['timeOrigin']+y['time'] and x['raw']==B and y['raw']==A and x['writes']==y['writes'] and len(settled)==2 and [q['stage']for q in settled]==['callback-settled','request-complete'] and all(q['token']==live and q['raw']==B and q['units']==units(B)and q['writes']==x['writes'] and q['documentToken']==token for q in settled)and x['time']<=settled[0]['time']<=settled[1]['time']<=y['time'] and lease_at(e,y['ordinal'])is None and not any(x['ordinal']<=q['ordinal']<=y['ordinal']for q in e['writes'])):continue
     lag.add((token,x['ordinal'],'events',B))
     for q in settled:lag.add((token,q['ordinal'],'leaseEvents',B))
  for t,raw,token,ordinal,name in checks:
   possible={initial[0][1]}
   for start,end,before,after,owner,changeOrdinal in changes:
    if owner==token:
     if changeOrdinal<ordinal:possible={after};continue
     break
    if end<t-.05:possible={after}
    elif start<=t+.05:possible.add(before);possible.add(after)
    else:break
   need(raw in possible or (token,ordinal,name,raw)in lag,'actual source raw progression unaccounted '+name)
 need(allSnapshots=={s['name']for s in snapshots},'every native raw snapshot assigned an actual source document')
 return True
def verify_snap(s,case,transport):
 _,d,ev=doc(transport,s);need(s['rawUnits']==units(s['raw'])and type(s['ordinal'])is int and s['writes']==sum(w['ordinal']<s['ordinal']for w in ev['writes']),'exact raw and native product write prefix')
 if s['url'].endswith('/qa-peer.html'):return
 l=s['ledger'];q=s['documentary']
 need(l['seed'] is not None and l['rule'] is not None and all(type(l[k])is bool for k in ('controls','save','report','file','step','modelHidden')),'actual current source markup and complete typed custody presentation')
 if q['drawing'] is not None:need(q['drawing']==drawing_text(drawing_view(s))and q['result']==drawing_result(drawing_view(s)),'exact independent original outline result/status')
 if l['reading']=='No verified graph.':
  need(case=='integrity'and s['raw']=='wrong\x00\ud800\n' and l['authority']=='Read only'and l['modelHidden']is True and l['seed']==l['rule']==''and l['records']==[]and l['comparison']=='Current fraction unknown.'and l['selection']=='Current graph unknown.'and l['step']is True and all(l[k]is True for k in('controls','save','report','file')),'exact initial corrupt unknown presentation')
  need(l['grid']==[dict(id=i,text=i+' · Unknown',disabled=True,pressed='false')for i in SECTORS] and s['graphics'][DESK].get('draws',0)==0,'no unverified graph scene or grid');return
 last=l['reading'].startswith('Last verified snapshot, not current · ')
 if last:
  need(l['authority']=='Read only' and l['modelHidden']is False,'exact last verified not current presentation')
  changes=[x for x in ev['events']if x['type']=='storage'and x['stage']=='early'and x['ordinal']<s['ordinal']and x['trusted']is True and x.get('storageLocal')is True and x.get('key')==KEY and x.get('targetWindow')is True]
  need(changes,'last verified source presentation needs exact prior native peer transition')
  owned=[x for x in changes if x.get('lease')is not None and x['lease']==lease_at(ev,x['ordinal'])]
  v=state((owned[0]if owned else changes[-1])['oldValue'])
 else:v=state(s['raw'])
 r=report(v);need(l['modelHidden']is False and (l['seed'],l['rule'])==(v['seed'],v['rule']),'exact current source selectors')
 need(l['reading']==('Last verified snapshot, not current · 'if last else'')+v['rule']+' · seed '+v['seed']+' · step '+str(v['step'])+' · revision '+str(v['revision']),'exact current/last independent readout')
 need(l['comparison']==('Last verified totals · 'if last else'')+'Active total 1 / comparison total 1 · '+str(r['occupied'])+' nonzero sectors','actual independent conservation/readout')
 need(l['selection']==('Last verified concentration · 'if last else'')+'Sum of squared fractions '+fixed6(r['spread'])+' (uniform 0.125, single sector 1).' and l['step']is (l['authority']!='Exclusive writer'or v['step']==12),'actual exact graph statistic and step guard')
 need(l['records']==[[z['id'],fixed6(z['weight']),fixed6(z['comparison'])]for z in r['rows']],'exact native eight independent sector fractions')
 need(l['grid']==[dict(id=c['id'],text=c['id']+' · '+fixed6(c['weight']),disabled=l['authority']!='Exclusive writer',pressed=str(c['id']==v['seed']).lower())for c in r['rows']],'exact native source sector grid')
 if l['authority']=='Exclusive writer':need(not last and all(l[k]is False for k in ('controls','save','report','file'))and s['lease']==lease_at(ev,s['ordinal'])and s['lease']is not None and len([x for x in s['locks']['held']if x['name']==KEY and x['mode']=='exclusive'])==1,'sole exact live native exclusive writer')
 else:need(l['authority']=='Read only'and all(l[k]is True for k in ('controls','save','report','file')),'actual held read-only controls')
def frame_bindings(ev,receipts):
 expected=ev['bindEvents'];need(type(expected)is list and type(receipts)is list and len(expected)==len(receipts),'exact native renderer binding roster')
 by={};seen=set()
 for b in expected:
  k=b['kind'];i=DOC if k=='documentary'else DESK
  need(k in('documentary','desk')and b['canvas']==i and i not in by and b['documentToken']==ev['documentToken']and b['currentCanvas']is True and type(b['ordinal'])is int and b['ordinal']>0 and b['ordinal']not in seen and type(b['context'])is int and b['context']>0 and all(type(b[x])is str and bool(b[x])for x in ('scene','camera')),'exact unique native current WebGL document/scene/camera/canvas binding')
  matches=[r for r in receipts if r['site']['phase']=='render'and r['site']['kind']==k and r['binding']==b];need(len(matches)==1,'exact independent CDP source renderer scope binding receipt')
  by[i]=b;seen.add(b['ordinal'])
 need(len({b['context']for b in by.values()})==len(by)and len({b['scene']for b in by.values()})==len(by)and len({b['camera']for b in by.values()})==len(by),'separate source canvas/context/scene/camera identities')
 return by
def finite_vector(v,n):
 return type(v)is list and len(v)==n and all(type(x)in(int,float)and math.isfinite(x)for x in v)
def frame_camera(q,b):
 v=q['bound'];kind=b['kind'];i=q['id']
 need(b['canvas']==i and b['ordinal']<q['ordinal']and type(b['time'])in(int,float)and math.isfinite(b['time'])and 0<=b['time']<=q['time']and b['documentToken']==q['documentToken']and b['currentCanvas']is True and v['current']is True and b['context']==v['context']==q['context']and (v['scene'],v['camera'])==(b['scene'],b['camera'])and v['pixelRatio']==q['ratio'],'actual source frame bound to exact prior native CDP renderer scope and current context')
 need(all(finite_vector(v[x],n)for x,n in [('matrix',16),('projection',16),('inverse',16),('position',3)])and all(type(v[x])in(int,float)and math.isfinite(v[x])for x in ('zoom','aspect','fov','pixelRatio')),'actual finite typed source camera matrices and metrics')
 c=dict(v,kind=kind,rendererCanvas=i,nativeLost=q['nativeLost'],rect=q['rect'],backing=q['actual'])
 camera_check(c,kind)
 return v
def frame_check(ev,matte,sites=None,origin=None,receipts=None):
 bindings=frame_bindings(ev,receipts if receipts is not None else [])
 by={};seen=set();previous=-1;previousTime=-1
 for q in ev['frames']:
  i=q['id'];need(i in(DOC,DESK)and type(q['ordinal'])is int and q['ordinal']>previous and q['ordinal']not in seen and type(q['context'])is int and q['currentCanvas']is True and q['sourceBound']is True,'exact native owned renderer frame');seen.add(q['ordinal']);previous=q['ordinal']
  need(type(q['time'])in(int,float)and math.isfinite(q['time'])and q['time']>=0 and q['time']>=previousTime,'monotonic finite native default framebuffer operation receipt time');previousTime=q['time']
  b=q['rect'];ratio=q['ratio'];expected=[math.floor(b['width']*ratio),math.floor(b['height']*ratio)]
  need(all(type(b[k])in(int,float)and math.isfinite(b[k])for k in('x','y','width','height','right','bottom'))and type(ratio)in(int,float)and 0<ratio<=1.6 and min(expected)>0 and q['actual']==q['expected']==expected and q['nativeLost']is False and q['valid']is True,'actual draw and clear cannot use stale/collapsed/lost backing')
  need(q['viewport']==[0,0,math.floor(b['width']*ratio+.5),math.floor(b['height']*ratio+.5)],'actual r182 rounded GL viewport versus floored backing')
  need(q['theme']in matte and equal_numeric(q['color'],matte[q['theme']],2e-7),'exact same source native WebGL clear matte')
  need(i in bindings and q['documentToken']==ev['documentToken'],'actual native frame exact current document and renderer binding');bound=frame_camera(q,bindings[i])
  if sites is not None:
   source_stack(q['stack'],sites,'render','documentary'if i==DOC else'desk',origin);need(q['rawUnits']==units(q['raw'])and q['writes']==sum(w['ordinal']<q['ordinal']for w in ev['writes'])and q['lease']==lease_at(ev,q['ordinal']),'actual current native source render callsite, raw and lease')
  s=by.setdefault(i,dict(context=q['context'],frame=0,draws=0,clears=0));need(s['context']==q['context'],'single owned native GL context per document')
  custody=(q['raw'],q['rawUnits'],q['writes'],q['lease'],q['theme'])
  if q['kind']=='clear':
   need(q['method']=='clear','exact native default framebuffer clear method');s['frame']+=1;s['clears']+=1;s['bound']=bound;s['rect']=b;s['actual']=q['actual'];s['scroll']=q['scroll'];s['custody']=custody
  else:
   need(q['kind']=='draw'and q['method']in('drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements')and s['frame']>0 and bound==s['bound']and b==s['rect']and q['actual']==s['actual']and q['scroll']==s['scroll']and custody==s['custody'],'real source default framebuffer draw preceded by same source clear with exact same native camera, viewport, raw, lease and theme');s['draws']+=1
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
def exact_parent(r,path,url,origin,build,docurl,live):
 if path in (ENTRY,'/qa-peer.html'):
  need(r['type']=='Document'and r['url']==docurl and url in live.get(path,set()),'current observed exact native owning document');return True
 ee=[e for e in edge_rows(build)if e['path']==path and e['url']==url];i=r['initiator'];kind=i.get('type');frames=initiator_frames(i)
 if path in ICONS and url==path and kind=='other'and not frames and r['type'] in ({'Manifest'} if path.endswith('.webmanifest') else {'Other','Image'}):
  dp,du=source_path(docurl,origin);need(du in live.get(dp,set()),'native default icon requires same observed owning document');return True
 need(ee,'actual URL must be a syntax-owned dependency in independently built closure '+url)
 for e in ee:
  parent=e['parent'];typ=e['kind']
  for f in frames:
   try:pp,pu=source_path(f.get('url',''),origin)
   except AssertionError:continue
   if pp!=parent or pu not in live.get(parent,set())or not (pu==ROOT and parent==ENTRY or any(x['path']==parent and x['url']==pu for x in edge_rows(build))):continue
   if typ in('esm-static','esm-dynamic','html-inline-esm-static','html-inline-esm-dynamic') and kind=='script' and r['type']=='Script':
    loc=(f.get('lineNumber'),f.get('columnNumber'));a=(e.get('line'),e.get('column'));
    if typ.endswith('esm-static') and all(type(x)is int for x in a) and loc in (a,(a[0],a[1]+1)):return True
    if typ.endswith('esm-dynamic') and all(type(x)is int for x in loc) and (e.get('callStartLine'),e.get('callStartColumn'))<=loc<(e.get('callEndLine'),e.get('callEndColumn')):return True
    continue
   if typ in ('explicit-loader','html-inline-explicit-loader')and kind=='script':
    # Three GLTFLoader.loadAsync delegates to native FileLoader fetch;
    # the original drawing solver uses fetch. No interchangeable classes.
    method=e.get('loaderMethod');valid=(method=='loadAsync'and path=='/equipment/07-15/synthecon-rccs4d.glb')or(method=='fetch'and path=='/simulations/crystal-palace/working-models/07-15.glb.gz')
    if not valid or r['type']!='Fetch':continue
    loc=(f.get('lineNumber'),f.get('columnNumber'));start=(e.get('callStartLine'),e.get('callStartColumn'));end=(e.get('callEndLine'),e.get('callEndColumn'));need(all(type(x)is int for x in (*start,*end)),'exact parsed loader call location');
    if all(type(x)is int for x in loc)and start<=loc<=end:return True
    continue
   if typ in('vite-deps','html-inline-vite-deps')and kind=='script'and ((path.endswith(('.js','.mjs'))and r['type']=='Script')or(path.endswith('.css')and r['type']=='Stylesheet')):return True
   if typ=='html-script' and r['type']=='Script'and kind=='parser'and parent==ENTRY:return True
   if typ in ('html-island-component','html-island-renderer') and r['type']=='Script' and kind=='script' and parent==ENTRY:
    loc=(f.get('lineNumber'),f.get('columnNumber'));lo=(e.get('callStartLine'),e.get('callStartColumn'));hi=(e.get('callEndLine'),e.get('callEndColumn'))
    if e.get('alias') is True:
     if loc==(e.get('nativeLine'),e.get('nativeColumn'))and all(type(x)is int for x in loc):return True
    elif all(type(x)is int for x in (*loc,*lo,*hi))and lo<=loc<hi:return True
    continue
   if typ.startswith('html-link:') and kind in ('parser','script','other'):
    relation=typ.split(':',1)[1]
    allowed={'stylesheet':{'Stylesheet'},'modulepreload':{'Script'},'icon':{'Image','Other'},'apple-touch-icon':{'Image','Other'},'manifest':{'Manifest'},'preload':{'script':{'Script'},'style':{'Stylesheet'},'font':{'Font'},'image':{'Image'},'fetch':{'Fetch'}}.get(e.get('as'),set())}.get(relation,set())
    if r['type'] in allowed:return True
   if typ=='html-image'and r['type']=='Image'and kind in('parser','script','other'):return True
   if typ=='html-style-url'and r['type']==css_url_type(path)and kind in('parser','script','other'):return True
   if typ=='css-import'and r['type']=='Stylesheet'and kind in('parser','script','other'):return True
   if typ=='css-url'and r['type']==css_url_type(path)and kind in('parser','script','other'):return True
   if typ=='manifest-icon'and r['type']in('Image','Other')and kind in('parser','other'):return True
  if kind=='other'and not frames and r['type']=='Font'and typ in('css-url','html-style-url')and path.startswith('/fonts/')and live.get(parent):return True
  if kind=='other'and not frames and r['type']=='Image'and typ=='html-image'and parent==ENTRY and ROOT in live.get(ENTRY,set())and path in('/equipment/07-15/original-front.svg','/equipment/07-15/original-work.svg'):
   want={'/equipment/07-15/original-front.svg':'Original diagram: closed Synthecon upright base, detached casing and separate outline desk','/equipment/07-15/original-work.svg':'Original closer view of the opaque base front and separate nominal casing'}[path]
   if (e.get('tag'),e.get('width'),e.get('height'),e.get('alt'))==('img','760','450',want):return True
 need(False,'native resource initiator not joined to exact emitted AST/CSS/HTML parent '+url)
def native_transport_order(r,v,fin):
 times=(r['timestamp'],v['timestamp'],fin['time']);orders=(r['order'],v['order'],fin['order'])
 need(type(fin.get('bytes'))in(int,float)and math.isfinite(fin['bytes'])and fin['bytes']>=0,'native finite nonnegative encoded finish byte count')
 need(all(type(x)in(int,float)and math.isfinite(x)and x>=0 for x in times)and all(type(x)is int and x>0 for x in orders)and times[0]<=times[1]and times[0]<=times[2]and orders[0]<orders[1]<orders[2]and type(r['type'])is str and bool(r['type']) and r['type']==v['type'],'native exact request/response resource type and callback sequence, independent backend timestamps')
 return True
def check_resource(r,v,fin,a,b,origin,build,docurl,live):
 path,url=source_path(r['url'],origin);need(r['method']=='GET'and r['url']==v['url']and v['status']==200 and r['loaderId']==v['loaderId']and r['frameId']==v['frameId'],'exact native response loader/frame/method');native_transport_order(r,v,fin)
 want={'bytes':len(PEER),'sha256':SHA(PEER)}if path=='/qa-peer.html'else build.get(path);need(want,'current independent built response body '+path)
 need(a.get('path')==b.get('path')==path and (a.get('bytes'),a.get('sha256'))==(b.get('bytes'),b.get('sha256'))==(want['bytes'],want['sha256'])and a.get('representation') in('base64','UTF8'),'exact native received bytes and independent built bytes')
 need(not want.get('untrackedPublicSource'),'no untracked public source')
 exact_parent(r,path,url,origin,build,docurl,live);return path
def source_stack(stack,sites,phase,kind,origin):
 need(type(stack)is str and stack.splitlines()[0].startswith('Error') and all(re.match(r'^\s+at\s+.+$',l)for l in stack.splitlines()[1:]),'actual native V8 source stack receipt')
 candidates=[s for s in sites if s['phase']==phase and s['kind']==kind];need(len(candidates)==1,'one exact static compiled source call site '+phase+'/'+kind)
 q=candidates[0];pattern=re.escape(origin+q['file'])+r':(\d+):(\d+)'
 found=[(int(a),int(b))for line in stack.splitlines()[1:] for a,b in re.findall(pattern+r'(?=\)?$)',line)]
 need(any(l==q['line']+1 and q['column']+1<=c<=q['column']+len(q['call'])+1 for l,c in found),'actual source write/blob call stack exact independently compiled site')
def transport_check(transport,build,sites,case,matte,pins):
 total=0;need(len({p['id']for p in transport})==len(transport)>0,'exact page identities')
 for p in transport:
  origin=p['origin'];need(re.fullmatch(r'http://127\.0\.0\.1:\d+',origin)and not p.get('flushError')and not p['debugErrors']and not p['redirects']and not p['failures'],'actual native resource capture without errors/redirects')
  req,resp,fin,body,server=(p[k]for k in ('requests','responses','finished','bodies','serverBodies'));need(set(req)==set(resp)==set(fin)==set(body)==set(server),'complete every actual native request response finish and byte receipt');orders=[q['order']for group in (req,resp,fin)for q in group.values()];need(all(type(x)is int for x in orders)and sorted(orders)==list(range(1,3*len(req)+1))and p['transportOrdinal']==len(orders),'exact unique native callback roster without gaps or duplicates')
  ids=set();seenTokens=set()
  for d in p['documents']:
   frame=d['frame'];ev=d['evidence'];terminal=d['terminal'];url=frame['url'];lease_at(ev,math.inf);need(url in(origin+ROOT,origin+'/qa-peer.html')and ev['documentToken']==terminal['documentToken'] and ev['documentToken']not in seenTokens and terminal['loader']==frame['loaderId']and terminal['frame']==frame['id'],'actual native distinct frame/loader and document')
   seenTokens.add(ev['documentToken']);need(type(d['ids'])is list and len(set(d['ids']))==len(d['ids'])and not ids.intersection(d['ids']),'nonduplicated native request roster')
   live={};moduleBodies={}
   for j in d['ids']:
    r,v=req[j],resp[j];path,requestURL=source_path(r['url'],origin);want={'bytes':len(PEER),'sha256':SHA(PEER)}if path=='/qa-peer.html'else build.get(path)
    need(want and r['method']=='GET'and r['url']==v['url']and v['status']==200 and body[j]['path']==server[j]['path']==path and (body[j]['bytes'],body[j]['sha256'])==(server[j]['bytes'],server[j]['sha256'])==(want['bytes'],want['sha256']),'same document native observed exact parent body')
    live.setdefault(path,set()).add(requestURL)
    if r['type']==v['type']=='Script':moduleBodies.setdefault(r['url'],[]).append((body[j]['bytes'],body[j]['sha256']))
   for j in d['ids']:
    r=req[j];path=check_resource(r,resp[j],fin[j],body[j],server[j],origin,build,url,live)
    need((r['loaderId']==frame['loaderId']and r['frameId']==frame['id']and r['documentURL']==url)or(path in ICONS and r['documentURL'] in (url,'')),'current native owning document/loader/frame')
   ids.update(d['ids']);total+=len(d['ids'])
   need(any(req[j]['type']=='Document'and req[j]['url']==url for j in d['ids']),'native current document body mandatory')
   if url.endswith(ROOT):
    binds=[b for b in p['binds']if b['loader']==frame['loaderId']and b['frame']==frame['id']];need(len(binds)==2 and {x['site']['kind']for x in binds}=={'desk','documentary'},'exact two current native renderer scope bindings')
    if case=='gl' and not terminal['documentary']['ready']:need(False,'terminal GL document must recover')
    need(any(body[j]['path']=='/equipment/07-15/synthecon-rccs4d.glb'for j in d['ids']),'actual original documentary model body')
   else:need(not ev['refs']and not ev['writes']and not ev['leaseEvents'],'separate independent peer cannot own source renderer/lease/write')
   current_binds=[r for r in p['binds']if r['loader']==frame['loaderId']and r['frame']==frame['id']];frame_check(ev,matte,sites,origin,current_binds)
   for q in ev['writes']:
    need(q['ok']is True and q['method']=='setItem'and q['beforeUnits']==units(q['before'])and q['afterUnits']==units(q['after'])and q['argument']==q['after']and q['lease']==lease_at(ev,q['ordinal'])and q['lease']is not None,'exact native owned canonical write')
    state(q['after']);source_stack(q['stack'],sites,'write','desk',origin)
   for q in p['binds']+p['nativeHits']:
    if q['loader']!=frame['loaderId']:continue
    site=q['site'];ctx=q['context'];loc=q['location'];script=q['script'];need(moduleBodies.get(script['url'])==[(site['bytes'],site['sha256'])],'compiled source CDP binding has exact same-document observed module response body');need(site in sites and q['frame']==frame['id']and q['documentURL']==url and ctx['id']==script['executionContextId']and ctx['origin']==origin and ctx['auxData']['isDefault']is True and ctx['auxData']['frameId']==frame['id']and script['isModule']is True and script['url']==origin+site['file']and q['actualBytes']==site['bytes']and q['actualSha']==site['sha256']and loc['lineNumber']==site['line']and site['column']<=loc['columnNumber']<=site['column']+len(site['call']),'actual native source current default context compiled callsite')
  need(ids==set(req),'no unaccounted current native requests')
 return total

FONT_PATHS={
 "Futura Book/400":"public/fonts/futura/Futura-Book.ttf",
 "Twentieth Century/400":"public/fonts/twentieth-century/Twentieth-Century-Bold.ttf",
 "Twentieth Century/700":"public/fonts/twentieth-century/Twentieth-Century-Bold.ttf",
 "TeX Gyre Schola/400":"public/fonts/tex-gyre-schola/texgyreschola-regular.otf",
 "TeX Gyre Schola/400italic":"public/fonts/tex-gyre-schola/texgyreschola-italic.otf",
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
ROLE_FONT_POSTSCRIPT={'Futura Book/400':'FuturaCyrillicBook','TeX Gyre Schola/400':'TeXGyreSchola-Regular','TeX Gyre Schola/700':'TeXGyreSchola-Bold','TeX Gyre Schola/400italic':'TeXGyreSchola-Italic'}
def role_typography(q):
 tag=q['tag'];id=q.get('id');style=q['roleStyle'];width=q['viewportWidth'];need(type(width)is int and width>0,'actual native role viewport width')
 if tag=='H1':
  key='Futura Book/400';size=min(76,max(40,width*.048));weight='400';fontStyle='normal';transform='uppercase';spacing=size*.08
 else:
  need(id in {s[1:]for s in ROLE_TAGS if s.startswith('#')},'exact typed ordinary source role typography')
  key='TeX Gyre Schola/700'if id=='rccs-tracer-reading'else'TeX Gyre Schola/400italic'if id=='rccs-tracer-authority'else'TeX Gyre Schola/400'
  size=20 if width<=680 else 22;weight='600'if id=='rccs-tracer-reading'else'400';fontStyle='italic'if id=='rccs-tracer-authority'else'normal';transform='none';spacing=-.025*size
 face=style['font'].split(',')[0].strip().replace('"','');need(face==key.split('/')[0] and style['weight']==weight and style['fontStyle']==fontStyle and style['transform']==transform and abs(float(style['size'].removesuffix('px'))-size)<=.03 and (style['letterSpacing']=='normal'and spacing==0 or abs(float(style['letterSpacing'].removesuffix('px'))-spacing)<=.03 if style['letterSpacing']!='normal'else spacing==0),'exact source-defined role typography/weight/size/letter-spacing/transform')
 p=q['platform'];need(type(p['nodeId'])is int and p['nodeId']>0 and type(p['backendNodeId'])is int and p['backendNodeId']>0 and p['nodeName']==tag and type(p['attributes'])is list and len(p['attributes'])%2==0 and p['frame'] and p['loader'],'actual native role CDP owner identity')
 attrs=dict(zip(p['attributes'][::2],p['attributes'][1::2]));need('pageTitle'in attrs.get('class','').split()if tag=='H1'else attrs.get('id')==id,'exact native owner CDP class/id')
 fonts=p['fonts'];need(len(fonts)==1 and fonts[0]['postScriptName']==ROLE_FONT_POSTSCRIPT[key]and fonts[0]['isCustomFont'] is True and type(fonts[0]['glyphCount'])is int and fonts[0]['glyphCount']>0,'actual native loaded canonical source role platform face, no unproven fallback')
 for v in q['members']:
  need(v['font'].split(',')[0].strip().replace('"','')==face and v['weight']==weight and v['fontStyle']==fontStyle and v['transform']==transform and abs(float(v['size'].removesuffix('px'))-size)<=.03 and v['letterSpacing']==style['letterSpacing'],'actual every glyph exact source role canonical computed style')
 return key
def role_verify(im,q,theme,clip,expected):
 need(q['text']==expected and q['theme']==theme and q['fontReady']is True,'exact source-owned native text/font readiness')
 typed=role_typography(q)if q['tag']=='H1'or q.get('id') in {k[1:]for k in ROLE_TAGS if k.startswith('#')}else None
 r=q['rect'];root=[r['x'],r['y'],r['width'],r['height']];need(finite_rect(root),'native source role bounds')
 nodes=q['nodes'];need([n['node']for n in nodes]==list(range(len(nodes)))and ''.join(n['text']for n in nodes)==expected,'exact native source text-node roster')
 want=[(n['node'],i,i+len(c),c)for n in nodes for i,c in enumerate(n['text'])if not c.isspace()]
 got=[(v['node'],v['offset'],v['end'],v['char'])for v in q['members']];need(got==want,'exact native character and offset roster')
 seen=set();pixelSeen=set();prior={};bg,target=paper_ink(theme)
 for n in nodes:need(n['connected']is True and n['within']is True and n['tag']and finite_rect(n['rect']) and contains(root,n['rect'],2),'native role text owner')
 for n in nodes:
  mm=[v for v in q['members']if v['node']==n['node']]
  if mm:
   k,size=fontkey(mm[0],q['fonts']);line_anchor(mm,n['lines'],typed or k,size,n['rect'])
 for v in q['members']:
  n=nodes[v['node']];o=v['owner'];need(o=={k:n[k]for k in ('path','tag','connected','within','rect')}and finite_rect(v['rect'])and v['rect'][2]>0 and v['rect'][3]>0 and tuple(v['rect'])not in seen,'native unique member and exact DOM text owner');seen.add(tuple(v['rect']))
  x,y,w,h=v['rect'];need(root[0]-1<=x and x+w<=root[0]+root[2]+1 and root[1]-max(4,h*.22)<=y and y+h<=root[1]+root[3]+max(4,h*.22),'source glyph horizontal containment and bounded native line-height overhang')
  k,size=fontkey(v,q['fonts']);k=typed or k;need(v['opacity']=='1'and rgb(v['color'])==target,'native role actual source text palette')
  c=v['char'].upper()if v['transform']=='uppercase'else v['char'];ink_support(im,glyph_order(im,clip,v,k,size,pixelSeen,prior,v['node']),c,k,size,target,bg)
 return len(got)
def image_bytes(root,row):
 p=root/row['file'];f=root/row['full'];b=p.read_bytes();native=f.read_bytes();need((len(b),SHA(b))==(row['bytes'],row['sha256'])and SHA(native)==row['fullSha256'],'exact owned compositor PNG bytes')
 im=Image.open(io.BytesIO(b)).convert('RGB');full=Image.open(io.BytesIO(native)).convert('RGB');clip=row['clip']
 need(len(clip)==4 and all(type(x)is int for x in clip)and 0<=clip[0]<clip[2]<=full.width and 0<=clip[1]<clip[3]<=full.height and im.size==(clip[2]-clip[0],clip[3]-clip[1])and im.tobytes()==full.crop(tuple(clip)).tobytes(),'exact actual compositor crop from full native viewport')
 return im
def canvas_metrics(font,text,anchor):
 metrics=[]
 for ch in text:
  mask,offset=font.getmask2(ch,anchor=anchor);b=mask.getbbox();r=font.getbbox(ch,anchor=anchor)
  if b:r=(offset[0]+b[0],offset[1]+b[1],offset[0]+b[2],offset[1]+b[3])
  metrics.append(dict(char=ch,width=font.getlength(ch),left=-r[0],right=r[2],ascent=-r[1],descent=r[3]))
 return metrics
def canvas_text_proof(im,call,text,face,size,ink,paper):
 font=ImageFont.truetype(FONT_PATHS[face],size);adv=call['advances'];metrics=call['charMetrics'];whole=call['wholeMetrics'];anchor='mm'if call['baseline']=='middle'else'ms'
 need(call['fontReady']is True and any(x['family'].replace('"','')=='Twentieth Century'and x['status']=='loaded'and str(x['weight']) in ('700','400','bold')for x in call['fonts']),'actual loaded locked source texture font')
 need([q['char']for q in metrics]==list(text)and len(adv)==len(text)+1 and adv[0]==0 and all(type(x)in(int,float)and math.isfinite(x)for x in adv)and all(a<=b for a,b in zip(adv,adv[1:])),'exact native texture text character and advances roster')
 expected=canvas_metrics(font,text,anchor);scale=min(1,call['maxWidth']/adv[-1]);left=call['x']-adv[-1]*scale/2;used=set()
 need(all(type(whole[k])in(int,float)and math.isfinite(whole[k])for k in ('width','left','right','ascent','descent'))and abs(whole['width']-adv[-1])<=.01 and abs(whole['width']-font.getlength(text))<=max(3,.06*font.getlength(text))and whole['left']+whole['right']>0 and whole['ascent']+whole['descent']>0,'exact source native whole-string bounds')
 wf=font.getbbox(text,anchor=anchor);need(abs((whole['left']+whole['right'])-(wf[2]-wf[0]))<=max(4,.06*whole['width']) and abs(whole['left']-whole['right'])<=8 and abs(whole['ascent']-(-wf[1]))<=6 and abs(whole['descent']-wf[3])<=6,'source native whole-text pinned alignment and absolute bounds')
 for j,ch in enumerate(text):
  m=metrics[j];e=expected[j];need(all(type(m[k])in(int,float)and math.isfinite(m[k])for k in ('width','left','right','ascent','descent'))and abs(m['width']-e['width'])<=max(1.5,.07*e['width']) and abs((adv[j+1]-adv[j])-m['width'])<=3,'native source pinned per-char advance '+repr(ch))
  if ch.isspace():continue
  need(m['left']+m['right']>0 and m['ascent']+m['descent']>0 and abs(m['left']-e['left'])<=3 and abs(m['right']-e['right'])<=3 and abs((m['ascent']+m['descent'])-(e['ascent']+e['descent']))<=4 and abs(m['ascent']-e['ascent'])<=5 and abs(m['descent']-e['descent'])<=5,'native source signed glyph metric dimensions and actual anchor '+repr(ch))
  x0=max(0,math.ceil(left+adv[j]*scale));x1=min(im.width,math.ceil(left+adv[j+1]*scale));y0=max(0,math.floor(call['y']-m['ascent'])-2);y1=min(im.height,math.ceil(call['y']+m['descent'])+2)
  need(x0<x1 and y0<y1 and all(x not in used for x in range(x0,x1)),'unique native source texture character cell')
  delta=[a-b for a,b in zip(ink,paper)];den=sum(a*a for a in delta);points=[];mass=0
  for y in range(y0,y1):
   for x in range(x0,x1):
    p=im.getpixel((x,y));alpha=sum((a-b)*d for a,b,d in zip(p,paper,delta))/den;err=max(abs(a-(b+alpha*d))for a,b,d in zip(p,paper,delta))
    if .04<=alpha<=1.05 and err<=8:mass+=min(1,alpha)
    if .5<=alpha<=1.05 and err<=8:points.append((x,y))
  mask=font.getmask(ch);reference=sum(mask)/255*scale
  need(reference>3 and mass>=max(3,.42*reference) and points,'actual full source glyph native ink area '+repr(ch))
  W=max(x for x,y in points)-min(x for x,y in points)+1;H=max(y for x,y in points)-min(y for x,y in points)+1
  rw=(e['left']+e['right'])*scale;rh=e['ascent']+e['descent']
  need(W>=max(1,.48*rw) and H>=max(2,.65*rh) and W<=rw+5 and H<=rh+4,'actual pinned absolute source glyph raster size '+repr(ch))
  # Narrow source cell includes breathing space for the original normalized shape test; source signed extent and mass above cannot be forged by a shrunken glyph.
  box=[x0,max(0,min(y0,call['y']-size-4)),x1,min(im.height,max(y1,call['y']+size//2+4))]
  ink_support(im,box,ch,face,size,ink,paper);used.update(range(x0,x1))
 return True
def plaque_spec(name):
 if name=='Tray identity':return .92,.056,['FICTIONAL TRACER / NO VESSEL']
 if name=='Active legend':return .92,.056,['TAN: ACTIVE / BLUE: COMPARISON']
 if name=='Advance step key':return .42,.065,['NEXT ABSTRACT STEP']
 if name.startswith('Sector identifier ') and name[18:]in SECTORS:return .095,.040,[name[18:]]
 if name.startswith('Rule label ') and name[11:]in RULES:return .19,.065,[name[11:].upper()]
 return None
def tray_label(name):
 q=plaque_spec(name);return q[2]if q else None
def js_round(v):return math.floor(v+.5)
def plaque_regions(W,H,count):
 px=max(4,js_round(W*.055));py=max(4,js_round(H*.085));w=W-2*px;h=H-2*py
 if count==1:return [(px,py,w,h)]
 gap=max(3,js_round(H*.04));primary=math.floor((h-gap)*.57);return [(px,py,w,primary),(px,py+primary+gap,w,h-gap-primary)]
def plaque_font_size(font):
 q=re.fullmatch(r'bold ([1-9][0-9]*)px "?Twentieth Century"?, Arial, sans-serif',font);need(q,'actual canonical bold native plaque font');return int(q[1])
def pinned_ink(font,text):
 mask,off=font.getmask2(text,anchor='ls');b=mask.getbbox()
 return None if b is None else [off[0]+b[0],off[1]+b[1],off[0]+b[2],off[1]+b[3]]
def check_plaque_metric(m,text,size):
 need(set(m)=={'width','left','right','ascent','descent'}and all(type(v)in(int,float)and math.isfinite(v)for v in m.values()),'actual finite exact native plaque signed metric')
 font=ImageFont.truetype(FONT_PATHS['Twentieth Century/700'],size);width=font.getlength(text);need(abs(m['width']-width)<=max(1.25,.035*size),'actual native plaque independent pinned font advance')
 b=pinned_ink(font,text)
 if b is not None:
  need(all(abs(m[k]-v)<=max(2.25,.035*size)for k,v in zip(('left','right','ascent','descent'),(-b[0],b[2],-b[1],b[3]))),'actual native plaque signed ink metrics agree with independent pinned font')
 return font
def rgb_alpha(rgb,paper,ink):
 d=[x-y for x,y in zip(ink,paper)];den=sum(v*v for v in d);a=sum((v-b)*w for v,b,w in zip(rgb,paper,d))/den
 return a,max(abs(v-b-a*w)for v,b,w in zip(rgb,paper,d))
def texture_pixels(t,uuid,name):
 need(t['sourceMesh']==uuid and t['canvasOwner']is True and type(t['texture'])is str and bool(t['texture']),'exact actual source-owned plaque texture identity')
 return texture_pixels_cached(json.dumps(t,ensure_ascii=True,separators=(',',':')),name)
@functools.lru_cache(maxsize=128)
def texture_pixels_cached(encoded,name):
 t=json.loads(encoded);spec=plaque_spec(name);need(spec is not None,'exact authored plaque name');w,d,lines=spec;W,H=js_round(w*2048),js_round(d*2048)
 need(t['width']==W and t['height']==H and t['colorSpace']=='srgb'and t['png'].startswith('data:image/png;base64,'),'exact aspect-matched actual source plaque raster owner')
 paint=t['paint'];need(paint['width']==W and paint['height']==H and paint['color']=='#eee3ce'and type(paint['ordinal'])is int and paint['ordinal']>0 and math.isfinite(paint['time'])and bool(paint['documentToken']),'exact current full native plaque paint')
 calls=t['calls'];need(len(calls)==len(lines)and [c['text']for c in calls]==lines,'exact source plaque line roster')
 raw=base64.b64decode(t['png'].split(',',1)[1],validate=True);im=Image.open(io.BytesIO(raw));need(im.size==(W,H)and im.mode in('RGB','RGBA'),'actual exact source plaque raster')
 if im.mode=='RGBA':need(im.getchannel('A').getextrema()==(255,255),'opaque actual source plaque paper')
 im=im.convert('RGB');bg=(238,227,206);ink=(40,38,32);border=(72,66,58);edge=max(1,js_round(H*.022));inset=max(2,js_round(H*.025));p=inset+edge+1
 for x,y in ((p,p),(W-1-p,p),(p,H-1-p),(W-1-p,H-1-p)):need(im.getpixel((x,y))==bg,'actual exact source plaque interior paper')
 for x,y in ((inset,H//2),(W-inset,H//2),(W//2,inset),(W//2,H-inset)):need(color_distance(im.getpixel((x,y)),border)<=4,'actual exact source plaque border')
 regions=plaque_regions(W,H,len(lines));prev=paint
 for c,text,reg in zip(calls,lines,regions):
  x,y,rw,rh=reg;size=plaque_font_size(c['font']);cap=math.ceil(rh*2)
  need(c['argCount']==3 and 'maxWidth'not in c and c['fontReady']is True and any(v['family'].replace(chr(34),'')=='Twentieth Century'and v['status']=='loaded'and str(v['weight']) in ('700','bold')for v in c['fonts']) and c['color']=='#282620'and c['align']=='left'and c['baseline']=='alphabetic'and c['canvas']=='detached-source-texture'and c['owner']is True and 0<size<=cap,'native source plaque no horizontal squeeze and exact canonical line')
  need(c['documentToken']==paint['documentToken']and type(c['ordinal'])is int and c['ordinal']>prev['ordinal']and math.isfinite(c['time'])and c['time']>=prev['time'],'exact current native plaque line chronology');prev=c
  m=c['whole'];font=check_plaque_metric(m,text,size);iw=m['left']+m['right'];ih=m['ascent']+m['descent'];need(0<iw<=rw and 0<ih<=rh,'exact native ink fits independently source line region')
  need(abs(c['x']-(x+(rw+m['left']-m['right'])/2))<1e-8 and abs(c['y']-(y+(rh+m['ascent']-m['descent'])/2))<1e-8,'native exact centered signed ink anchor')
  ms=c['measures'];need(len(ms)==(1 if size==cap else 2)and ms[-1]['metrics']==m and ms[-1]['font']==c['font'],'actual final native source fit measure')
  for k,v in enumerate(ms):
   z=plaque_font_size(v['font']);need(z==size+len(ms)-1-k and v['text']==text and v['align']=='left'and v['baseline']=='alphabetic'and v['documentToken']==c['documentToken']and type(v['ordinal'])is int and paint['ordinal']<v['ordinal']<c['ordinal']and paint['time']<=v['time']<=c['time'],'native exact descending integer measurement, same source paint and line')
   if k:need(ms[k-1]['ordinal']<v['ordinal']and ms[k-1]['time']<=v['time'],'native ordered final measure pair')
   check_plaque_metric(v['metrics'],text,z)
  if len(ms)==2:
   n=ms[0]['metrics'];need(n['left']+n['right']>rw or n['ascent']+n['descent']>rh,'one larger whole-pixel native canonical size demonstrably fails fit')
  adv=c['advances'];metrics=c['charMetrics'];need(len(adv)==len(text)+1 and len(metrics)==len(text)and [a['char']for a in metrics]==list(text)and adv[0]==0 and all(type(v)in(int,float)and math.isfinite(v)for v in adv)and all(a<=b for a,b in zip(adv,adv[1:])),'complete ordered native plaque glyph advances')
  for j in range(len(adv)):need(abs(adv[j]-font.getlength(text[:j]))<=max(1.25,.035*size),'exact pinned source plaque prefix advance')
  used=set()
  for j,ch in enumerate(text):
   q={k:v for k,v in metrics[j].items()if k!='char'};check_plaque_metric(q,ch,size)
   if ch.isspace():continue
   left=math.ceil(c['x']+adv[j]);right=math.ceil(c['x']+adv[j+1]);top=math.floor(c['y']-m['ascent'])-2;bottom=math.ceil(c['y']+m['descent'])+2
   need(0<=left<right<=W and 0<=top<bottom<=H and all(k not in used for k in range(left,right)),'unique native actual independently anchored plaque glyph crop')
   box=[left,top,right,bottom];ink_support(im,box,ch,'Twentieth Century/700',size,ink,bg);used.update(range(left,right))
   # Quantitative source glyph area in the exact per-character anchored
   # cell; actual dot/counter/stroke cannot be replaced by a few pixels.
   refmask=font.getmask(ch,mode='L');ref=sum(refmask)/255
   coverage=[max(0,min(1,A))for px in im.crop(box).getdata()for A,E in [rgb_alpha(px,bg,ink)]if E<=10 and 0<A<=1.05]
   need(ref>2 and sum(coverage)>=max(2,.43*ref)and sum(a>=.65 for a in coverage)>=max(2,math.ceil(.15*ref)),'actual full independently pinned plaque glyph source ink area '+ch)
 # Exact native source whole palette and independently delimited text: no foreign decoration, even within generous line region.
 bounds=[]
 for c in calls:
  m=c['whole'];bounds.append((c['x']-m['left']-2,c['y']-m['ascent']-2,c['x']+m['right']+2,c['y']+m['descent']+2))
 masses=[0.0]*len(calls)
 for yy in range(H):
  for xx in range(W):
   px=xx+.5;py=yy+.5;color=im.getpixel((xx,yy))
   edgeDistance=min(abs(px-inset),abs(px-(W-inset)),abs(py-inset),abs(py-(H-inset)))
   borderScope=inset-edge/2-1<=px<=W-inset+edge/2+1 and inset-edge/2-1<=py<=H-inset+edge/2+1 and edgeDistance<=edge/2+1
   if borderScope:
    a,e=rgb_alpha(color,bg,border);need(-.025<=a<=1.025 and e<=4,'exact native plaque border/source paper palette')
    awayCorner=(inset+edge+1<px<W-inset-edge-1 or inset+edge+1<py<H-inset-edge-1)
    if edgeDistance<=max(0,edge/2-.5)and awayCorner:need(color_distance(color,border)<=4,'actual full source plaque border core')
    continue
   owners=[i for i,(l,t,r,b)in enumerate(bounds)if l<=px<=r and t<=py<=b]
   if not owners:need(color_distance(color,bg)<=3,'actual untouched whole plaque paper outside exact signed text bounds')
   else:
    need(len(owners)==1,'native source line ink regions disjoint')
    a,e=rgb_alpha(color,bg,ink);need(-.025<=a<=1.025 and e<=5,'actual exact paper-to-ink source text color blend, no foreign color')
    masses[owners[0]]+=max(0,min(1,a))
 for i,c in enumerate(calls):
  font=ImageFont.truetype(FONT_PATHS['Twentieth Century/700'],plaque_font_size(c['font']));reference=sum(font.getmask(c['text'],mode='L'))/255
  need(reference>2 and .43*reference<=masses[i]<=1.45*reference,'actual bounded whole native canonical source glyph ink mass')
 return im
def local_uv(cam,m,sx,sy,w,h,W,H):
 o,d=independent_ray(cam,sx,sy);q=point(m['inverse'],o);v=[sum(m['inverse'][k*4+i]*d[k]for k in range(3))for i in range(3)]
 if abs(v[2])<1e-12:return None
 t=-q[2]/v[2]
 if t<=0:return None
 x,y=q[0]+t*v[0],q[1]+t*v[1]
 return [(x/w+.5)*W,(.5-y/h)*H]
def footprint_alphas(tex,uv,bg,ink):
 W,H=tex.size;lo=[min(p[i]for p in uv)for i in (0,1)];hi=[max(p[i]for p in uv)for i in (0,1)]
 if not(0<=lo[0]<hi[0]<=W and 0<=lo[1]<hi[1]<=H):return None
 cx,cy=(lo[0]+hi[0])/2,(lo[1]+hi[1])/2;radius=max(hi[0]-lo[0],hi[1]-lo[1])/2
 sq=[cx-radius,cy-radius,cx+radius,cy+radius]
 def weighted(bounds):
  l,t,r,b=bounds
  if not(0<=l<r<=W and 0<=t<b<=H):return None
  total=alpha=0;peak=0
  for y in range(math.floor(t),math.ceil(b)):
   for x in range(math.floor(l),math.ceil(r)):
    amount=(min(r,x+1)-max(l,x))*(min(b,y+1)-max(t,y));A,E=rgb_alpha(tex.getpixel((x,y)),bg,ink)
    if E>5 or A<-.025 or A>1.025:return None # exclude border/other source paint
    A=max(0,min(1,A));alpha+=A*amount;total+=amount;peak=max(peak,A)
  return (alpha/total,peak)if total>0 else None
 a=weighted([lo[0],lo[1],hi[0],hi[1]]);b=weighted(sq)
 return (a,b)if a and b else None
def projected_plaque_pixel(tex,uv,pixel,kind):
 bg=(238,227,206);ink=(40,38,32);ab=footprint_alphas(tex,uv,bg,ink)
 if not ab:return False
 means=[a[0]for a in ab];peaks=[a[1]for a in ab];a,e=rgb_alpha(pixel,bg,ink)
 if kind=='paper':return max(peaks)<=.025 and color_distance(pixel,bg)<=10
 # The independently calculated source footprint/bracket must contain
 # substantial real source glyph ink. The observed pixel is an actual
 # source paper/ink color blend, not merely non-matte or a neighboring mesh.
 return min(means)>=.30 and min(peaks)>=.65 and .25<=a<=1.025 and min(means)-.18<=a<=max(means)+.18 and e<=8
def plaque_projected_ink_extent(c,m,call,w,h,W,H):
 b=call['whole'];l=call['x']-b['left'];r=call['x']+b['right'];t=call['y']-b['ascent'];bottom=call['y']+b['descent']
 need(0<=l<r<=W and 0<=t<bottom<=H,'actual source ink geometry inside plaque')
 def project_uv(x,y):
  q=project(c,point(m['matrix'],[(x/W-.5)*w,(.5-y/H)*h,0]));need(-1<q[2]<1,'actual projected source label ink depth');return q[:2]
 a,bb,cc=project_uv(l,t),project_uv(r,t),project_uv(l,bottom)
 return math.dist(a,bb),math.dist(a,cc)
def desktop_plaque_extent(name,extent):
 # Conservative bounded minimum of native Plan source ink footprint
 # dimensions, below the separately modeled new font projection. Narrow
 # whole-tray is not asserted readable without zoom. No physical units.
 minima=(120,7)if name in ('Tray identity','Active legend')else(70,6)if name=='Advance step key'else(10,5.5)if name.startswith('Sector identifier ')else(25,6)
 return extent[0]>=minima[0] and extent[1]>=minima[1]
def texture_projected(im,clip,c,g):
 rows=[(i,m)for i,m in enumerate(g['meshes'])if tray_label(m['name'])is not None];need(len(rows)==13,'exact authored label plane roster')
 for idx,m in rows:
  tex=texture_pixels(m['texture'],m['uuid'],m['name']);W,H=tex.size;xs=m['position'][0::3];ys=m['position'][1::3];w=max(xs)-min(xs);h=max(ys)-min(ys)
  for call in m['texture']['calls']:
   need(desktop_plaque_extent(m['name'],plaque_projected_ink_extent(c,m,call,w,h,W,H)),'actual desktop Plan source ink has bounded visible dimensions '+m['name'])
  matched=set();p=plaque_regions(W,H,len(tray_label(m['name'])))
  for kind,reg in [('paper',(0,0,W,H)),*[('ink',r)for r in p]]:
   x0,y0,rw,rh=reg;ok=set();considered=set()
   for y in range(y0+1,y0+rh-1,max(1,rh//24)):
    for x in range(x0+1,x0+rw-1,max(1,rw//100)):
     color=tex.getpixel((x,y));target=(40,38,32)if kind=='ink'else(238,227,206)
     if color_distance(color,target)>4:continue
     X,Y,z=project(c,point(m['matrix'],[((x+.5)/W-.5)*w,(.5-(y+.5)/H)*h,0]));px=math.floor(X)-clip[0];py=math.floor(Y)-clip[1]
     if not(0<=px<im.width and 0<=py<im.height and -1<z<1)or (px,py)in considered or (px,py)in matched:continue
     considered.add((px,py));sx,sy=clip[0]+px,clip[1]+py;uv=[local_uv(c,m,sx+dx,sy+dy,w,h,W,H)for dx,dy in ((0,0),(1,0),(1,1),(0,1))]
     if any(q is None for q in uv):continue
     if kind=='ink'and not all(x0<=u<=x0+rw and y0<=v<=y0+rh for u,v in uv):continue
     if not projected_plaque_pixel(tex,uv,im.getpixel((px,py)),kind):continue
     hits=[nearest(c,g,sx+dx,sy+dy)for dx,dy in ((.5,.5),(0,0),(1,0),(1,1),(0,1))]
     if not all(q and q['mesh']==idx and q['uuid']==m['uuid']for q in hits):continue
     ok.add((px,py))
     if len(ok)>=3:break
    if len(ok)>=3:break
   need(len(ok)>=3 and any(abs(a[0]-b[0])+abs(a[1]-b[1])>=2 for a in ok for b in ok),'actual exact nearest projected source plaque '+kind+' support '+m['name']);matched.update(ok)
 return True
def source_color(theme,kind):
 return {'light':{'paper':(232,223,206),'ink':(48,45,40),'grid':(136,125,110),'accent':(146,90,37),'reference':(82,109,116)},'dark':{'paper':(48,47,45),'ink':(240,231,213),'grid':(146,134,116),'accent':(231,184,120),'reference':(167,182,179)}}[theme][kind]
def mix_support(pixel,foreground,background,minimum=.22):
 d=[a-b for a,b in zip(foreground,background)];den=sum(x*x for x in d)
 if den==0:return False
 a=sum(x*(p-b)for x,p,b in zip(d,pixel,background))/den
 return minimum<=a<=1.05 and max(abs(p-(b+a*x))for p,b,x in zip(pixel,background,d))<=3
def local_pixel_support(im,xy,clip,fg,bg,minimum=.22):
 X,Y=xy;x=math.floor(X)-clip[0];y=math.floor(Y)-clip[1]
 return {(u,v)for u in range(max(0,x-1),min(im.width,x+2))for v in range(max(0,y-1),min(im.height,y+2))if mix_support(im.getpixel((u,v)),fg,bg,minimum)}
def chart_roster(id,s):
 if id=='rccs-chart':
  shape=drawing_view(s);v=SHAPES[shape];pts=[(88+23*x,203-23*y)for x,y in v]
  rows=[dict(tag='path',attrs={'d':'M58 203H303M88 23V215'},segments=[((58,203),(303,203)),((88,23),(88,215))],color='grid'),dict(tag='path',attrs={'id':'rccs-shape','d':'M'+'L'.join(f'{x} {y}'for x,y in pts)+'Z'},segments=list(zip(pts,pts[1:]+pts[:1])),color='accent'if shape=='flat'else'ink')]
  for i in range(6):
   q={'id':'rccs-marker-'+str(i),'r':'4','visibility':'visible'if i<len(pts)else'hidden'}
   if i<len(pts):q.update(cx=str(pts[i][0]),cy=str(pts[i][1]))
   rows.append(dict(tag='circle',attrs=q,point=pts[i]if i<len(pts)else None,color='ink'))
  rows.append(dict(tag='text',attrs={'x':'32','y':'225'},text='Original geometry / abstract units'))
  return [0,0,350,236],rows
 need(id=='rccs-tracer-chart','exact two source chart identities')
 rows=[dict(tag='path',attrs={'d':'M48 36V176H308'},segments=[((48,36),(48,176)),((48,176),(308,176))],color='grid')]
 for i in range(5):
  y=176-i*35;rows.extend([dict(tag='line',attrs={'x1':'48','x2':'308','y1':str(y),'y2':str(y)},segments=[((48,y),(308,y))],color='grid'),dict(tag='text',attrs={'x':'43','y':str(y+5),'text-anchor':'end'},text=str(i*25)+'%')])
 for i,r in enumerate(report(state(s['raw']))['rows']):
  for kind,v,x,color in [('active',r['weight'],52+i*32,'accent'),('reference',r['comparison'],65+i*32,'reference')]:
   h=v*140;y=176-h;rows.append(dict(tag='rect',attrs={'data-'+kind:str(i),'x':str(x),'width':'12'},height=h,y=y,rect=(x,y,12,h),color=color,outlined=kind=='reference'))
  rows.append(dict(tag='text',attrs={'x':str(64+i*32),'y':'201','text-anchor':'middle'},text=r['id']))
 return [0,0,320,220],rows
def chart_verify(im,root,row,snap):
 q=row['detail']['chart'];r=row['detail']['rect'];clip=row['clip'];theme=snap['theme'];id=row['selector'][1:];vb,expected=chart_roster(id,snap);paper=source_color(theme,'paper')
 need(q['id']==id and q['owner']is True and q['viewBox']==vb and all(q['rect'][k]==r[k]for k in ('x','y','width','height'))and q['documentToken']==snap['documentToken']and q['ordinal']>snap['ordinal']and rgb(q['background'])==paper,'exact current native source SVG root and matte')
 rows=q['rows'];need(len(rows)==len(expected)and [v['index']for v in rows]==list(range(len(rows))),'exact complete source-owned chart SVG element roster')
 scale=min(r['width']/vb[2],r['height']/vb[3]);X=r['x']+(r['width']-vb[2]*scale)/2;Y=r['y']+(r['height']-vb[3]*scale)/2
 need(scale>0,'positive native source SVG scale');xy=lambda x,y:(X+x*scale,Y+y*scale);total=0;used=set()
 for got,w in zip(rows,expected):
  attrs=got['attrs'];need(got['owner']is True and got['tag']==w['tag']and all(attrs.get(k)==v for k,v in w['attrs'].items())and equal_numeric(got['ctm'],[scale,0,0,scale,X,Y],2e-7)and finite_rect(got['rect'])and finite_rect(got['box']),'exact source SVG element, owner and native viewBox projection')
  need(got['opacity']=='1','actual opaque native chart source element')
  if w['tag']=='text':
   text=w['text'];need(got['text']==text and rgb(got['fill'])==source_color(theme,'ink')and got['visibility']=='visible','exact source chart text and palette')
   face,size=fontkey(got,q['fonts']);need(face=='Twentieth Century/400' and size==(16 if id=='rccs-chart'else 15),'exact source technical graph canonical face and source-specified size')
   ft=ImageFont.truetype(FONT_PATHS[face],round(size));chars=got['chars'];need([(x['index'],x['char'])for x in chars]==list(enumerate(text)),'exact native SVG glyph character roster')
   spacing=-.025*size;need(type(got['letterSpacing'])is str and got['letterSpacing'].endswith('px')and abs(float(got['letterSpacing'].removesuffix('px'))-spacing)<1e-6,'actual inherited exact source technical chart letter spacing');previous=None;width=ft.getlength(text)+spacing*len(text);anchor=float(w['attrs']['x']);start=anchor-(width if w['attrs'].get('text-anchor')=='end'else width/2 if w['attrs'].get('text-anchor')=='middle'else 0)
   for ch in chars:
    k=ch['index'];a,b=ch['start'],ch['end'];g=ch['box'];need(finite_rect(g)and abs(a[1]-float(w['attrs']['y']))<.02 and abs(b[1]-a[1])<.02 and b[0]>=a[0]and (previous is None or abs(a[0]-previous)<.05),'exact native source glyph ordered baseline and advance')
    # The actual native SVGExtent and start/end point are one glyph.
    # Float32 serialization of the same source units allows .001 only;
    # pinned face cumulative and individual advances have fixed absolute
    # bounds (all 24 prior native charts independently measured).
    previous=b[0];expectA=start+ft.getlength(text[:k])+spacing*k;expectB=start+ft.getlength(text[:k+1])+spacing*(k+1)
    need(abs(g[0]-a[0])<=.001 and abs(g[0]+g[2]-b[0])<=.001 and abs(a[0]-expectA)<=1.0 and abs(b[0]-expectB)<=1.0 and abs((b[0]-a[0])-(expectB-expectA))<=.75,'exact native SVG glyph extent/start/end join and independent fixed cumulative/individual spacing anchors')
    if ch['char'].isspace():continue
    need(.45*ft.getlength(ch['char'])<=g[2]<=1.8*ft.getlength(ch['char'])+1 and abs(g[1]+g[3]-a[1])<=max(5,size*.4),'independent glyph advance/vertical baseline')
    px,py=xy(g[0],g[1]);rr=[px,py,g[2]*scale,g[3]*scale];need(contains([r[k]for k in ('x','y','width','height')],rr,1)and contains(got['rect'],rr,2),'native SVG glyph belongs to its own row and chart')
    box=glyph_box(rr,clip,im);need(tuple(box)not in used,'no reused native SVG glyph pixel crop');used.add(tuple(box));ink_support(im,box,ch['char'],face,max(1,size*scale),source_color(theme,'ink'),paper);total+=1
   continue
  color=source_color(theme,w['color'])
  if 'segments'in w:
   need(rgb(got['stroke'])==color,'exact source SVG stroke paint')
   for k,(a,b) in enumerate(w['segments']):
    support=set();bands=set()
    available=set();eligible=accepted=gap=longest=0
    def segment_distance(p,a,b):
     d=[b[0]-a[0],b[1]-a[1]];den=sum(v*v for v in d);t=max(0,min(1,((p[0]-a[0])*d[0]+(p[1]-a[1])*d[1])/den))if den else 0
     return math.hypot(p[0]-a[0]-t*d[0],p[1]-a[1]-t*d[1])
    for j in range(1,80):
     v=j/80;x=a[0]+(b[0]-a[0])*v;y=a[1]+(b[1]-a[1])*v
     # Exclusion only where a later source shape can actually cover this grid/axis stroke.
     if w['color']=='grid':
      if id=='rccs-chart'and any(segment_distance((x,y),A,B)<=max(2.0,1/scale)for A,B in expected[1]['segments']):continue
      if id=='rccs-tracer-chart'and any(q['tag']=='rect'and q['height']>0 and q['rect'][0]-1<=x<=q['rect'][0]+q['rect'][2]+1 and q['rect'][1]-1<=y<=q['rect'][1]+q['rect'][3]+1 for q in expected):continue
     available.add(j//20);eligible+=1;hit=local_pixel_support(im,xy(x,y),clip,color,paper)
     if hit:support.update(hit);bands.add(j//20);accepted+=1;gap=0
     else:gap+=1;longest=max(longest,gap)
    need(len(support)>=3 and len(bands)>=min(2,len(available)) and available and accepted>=.72*eligible,'continuous actual non-occluded source segment ink '+str(w['tag'])+str(k))
  elif w['tag']=='circle':
   if w['point'] is None:need(got['visibility']=='hidden','exact omitted original vertices');continue
   need(got['visibility']=='visible'and rgb(got['fill'])==color and local_pixel_support(im,xy(*w['point']),clip,color,paper,.45),'exact original vertex coordinate and visible ink')
  else:
   x,y,wid,h=w['rect'];need(float(attrs['height'])==w['height']and float(attrs['y'])==w['y']and got['visibility']=='visible','exact independent SVG data bar height and baseline')
   if w['outlined']:need(got['fill']=='none'and rgb(got['stroke'])==color and float(got['strokeWidth'].removesuffix('px'))==2,'exact comparison bar style')
   else:need(rgb(got['fill'])==color and got['stroke']=='none','exact active bar style')
   if h>0:
    coords=[(x+wid*.5,y+h*f)for f in(.2,.5,.8)]if not w['outlined']else [(x,y+h*f)for f in(.2,.5,.8)]+[(x+wid,y+h*f)for f in(.2,.5,.8)]
    points=[local_pixel_support(im,xy(a,b),clip,color,paper,.45 if not w['outlined']else.22)for a,b in coords]
    need(sum(bool(q)for q in points)>=len(coords)//2+1 and len(set().union(*points))>=3,'actual distributed independent paired bar raster')
    X0,Y0=xy(x,y);X1,Y1=xy(x+wid,y+h);W=X1-X0;H=Y1-Y0
    # Actual positive bars at this source step have large enough projected extents; require dense support, not isolated points.
    if not w['outlined']:
     interior=[(u,v)for u in range(math.ceil(X0+.5),math.floor(X1-.5)+1)for v in range(math.ceil(Y0+.5),math.floor(Y1-.5)+1)if 0<=u-clip[0]<im.width and 0<=v-clip[1]<im.height]
     if W>=3 and H>=3:
      need(interior and sum(mix_support(im.getpixel((u-clip[0],v-clip[1])),color,paper,.70)for u,v in interior)>=.80*len(interior),'actual source filled positive bar continuous interior coverage')
    else:
     # Outline excludes source grid occlusion only in its blank interior; actual border should be continuously painted.
     for A,B in (((X0,Y0),(X1,Y0)),((X1,Y0),(X1,Y1)),((X1,Y1),(X0,Y1)),((X0,Y1),(X0,Y0))):
      L=math.dist(A,B);n=max(1,math.ceil(L)-2);matched=0;gap=0;largest=0
      for j in range(n):
       v=(1+j+.5)/max(L,1);pt=(A[0]+(B[0]-A[0])*v,A[1]+(B[1]-A[1])*v)
       hit=local_pixel_support(im,pt,clip,color,paper,.22)
       if hit:matched+=1;gap=0
       else:gap+=1;largest=max(largest,gap)
      need(matched>=.75*n and largest<=3,'actual continuous comparison bar outline coverage')
     if W>=5 and H>=5:
      core=[(u,v)for u in range(math.ceil(X0+2*scale+.5),math.floor(X1-2*scale-.5)+1)for v in range(math.ceil(Y0+2*scale+.5),math.floor(Y1-2*scale-.5)+1)if 0<=u-clip[0]<im.width and 0<=v-clip[1]<im.height]
      need(not core or sum(mix_support(im.getpixel((u-clip[0],v-clip[1])),color,paper,.45)for u,v in core)<=.12*len(core),'actual source comparison bar remains unfilled')
   else:
    probes=[xy(x+wid*.5,176-v)for v in(7,14,21)]
    need(not any(local_pixel_support(im,q,clip,color,paper,.45)for q in probes),'zero fraction has no fabricated bar pixels')
 return total
def outline_inside(x,y,points):
 inside=False
 for a,b in zip(points,points[1:]+points[:1]):
  if (a[1]>y)!=(b[1]>y) and x<a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]):inside=not inside
 return inside
def outline_distance(x,y,a,b):
 dx=b[0]-a[0];dy=b[1]-a[1];den=dx*dx+dy*dy
 t=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/den))if den else 0
 return math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)
@functools.lru_cache(maxsize=4096)
def outline_halo_palette(pixel,colors):
 # Source antialiasing is a composition of only the geometric paper/fill/stroke/ink layers,
 # all opaque RGB arithmetic with a small final channel rounding budget. No arbitrary hue.
 from itertools import combinations
 if any(color_distance(pixel,c)<=3 for c in colors):return True
 def sub(a,b):return tuple(x-y for x,y in zip(a,b))
 def dot(a,b):return sum(x*y for x,y in zip(a,b))
 def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
 def match(origin,vs,weights):
  return all(w>=-1e-9 for w in weights)and sum(weights)<=1+1e-9 and max(abs(p-a-sum(w*v[i]for w,v in zip(weights,vs)))for i,(p,a)in enumerate(zip(pixel,origin)))<=3
 for a,b in combinations(colors,2):
  v=sub(b,a);q=sub(pixel,a);den=dot(v,v)
  if den and match(a,[v],[dot(q,v)/den]):return True
 for a,b,c in combinations(colors,3):
  v=sub(b,a);w=sub(c,a);q=sub(pixel,a);vv=dot(v,v);ww=dot(w,w);vw=dot(v,w);den=vv*ww-vw*vw
  if den>1e-9:
   qv=dot(q,v);qw=dot(q,w)
   if match(a,[v,w],[(qv*ww-qw*vw)/den,(qw*vv-qv*vw)/den]):return True
 for a,b,c,d in combinations(colors,4):
  v=sub(b,a);w=sub(c,a);z=sub(d,a);q=sub(pixel,a);den=dot(v,cross(w,z))
  if abs(den)>1e-9 and match(a,[v,w,z],[dot(q,cross(w,z))/den,dot(v,cross(q,z))/den,dot(v,cross(w,q))/den]):return True
 return False
def outline_marker_proof(im,pts,ink):
 for x,y in pts:
  core=0;quadrants=[0,0,0,0]
  for yy in range(y-4,y+4):
   for xx in range(x-4,x+4):
    dx=xx+.5-x;dy=yy+.5-y;r=math.hypot(dx,dy);pix=im.getpixel((xx,yy))
    if r<=3:
     need(color_distance(pix,ink)<=3,'actual original radius-four vertex opaque ink core');core+=1
    elif r<=4 and color_distance(pix,ink)<=30:
     quadrants[2*int(dy>=0)+int(dx>=0)]+=1
  need(core==32 and min(quadrants)>=2,'actual original radius-four vertex annular ink in all four quadrants')
 return True
def outline_fill_proof(im,view,theme,calls):
 paper=source_color(theme,'paper');ink=source_color(theme,'ink');stroke=source_color(theme,'accent');fill=(156,120,83)if theme=='dark'else(164,119,72);shade=tuple(round(a+(b-a)*68/255)for a,b in zip(paper,fill))
 pts=[(106+27*x,219-23*y)for x,y in SHAPES[view]];area=drawing(view)['area'];edges=list(zip(pts,pts[1:]+pts[:1]));textBounds=[]
 outline_marker_proof(im,pts,ink)
 for c in calls:
  m=c['wholeMetrics'];scale=min(1,c['maxWidth']/m['width']);textBounds.append((c['x']-m['left']*scale-2,c['y']-m['ascent']-2,c['x']+m['right']*scale+2,c['y']+m['descent']+2))
 seen=matched=outside=0
 for y in range(im.height):
  for x in range(im.width):
   X=x+.5;Y=y+.5;pix=im.getpixel((x,y))
   if any(l<=X<=r and t<=Y<=b for l,t,r,b in textBounds):
    A,E=rgb_alpha(pix,paper,ink);need(-.025<=A<=1.025 and E<=5,'actual original outline text exact source ink palette');continue
   # Source 3px stroke and radius-four marker overlap only their independently located layers.
   edge=min(outline_distance(X,Y,a,b)for a,b in edges);vertex=min(math.hypot(X-a,Y-b)for a,b in pts);inside=area is not None and area>0 and outline_inside(X,Y,pts)
   if edge<=3.25 or vertex<=5.25:
    # Fill may be partially covered only at a real polygon edge; the marker's native
    # radius plus one pixel diagonal is bounded by 4.75. Outer protective halo is NOT ink.
    colors=[shade if inside else paper]
    if area is not None and area>0 and edge<=1.25:colors=[paper,shade]
    if edge<=3.25:colors.append(stroke)
    if vertex<=4.75:colors.append(ink)
    need(outline_halo_palette(pix,tuple(colors)),'actual original stroke and vertex halo exact geometric source antialias palette');continue
   if inside:
    seen+=1;matched+=color_distance(pix,shade)<=3
   else:
    outside+=1;need(color_distance(pix,paper)<=3,'actual unfilled original outline exterior and flat no-area paper')
 if area is None or area==0:need(seen==0,'exact degenerate source outline has no fill')
 else:need(seen>=area*27*23*.70 and matched>=.985*seen,'actual extent-proportional positive-area translucent source polygon fill')
 need(outside>=1000,'actual independent source outline exterior paper')
 return True
def outline_texture(t,uuid,view,theme):
 need(t['sourceMesh']==uuid and t['canvasOwner']is True and t['width']==432 and t['height']==268 and t['colorSpace']=='srgb','exact native detached original outline texture')
 raw=base64.b64decode(t['png'].split(',',1)[1],validate=True);im=Image.open(io.BytesIO(raw));need(im.size==(432,268),'exact outline texture backing')
 if im.mode=='RGBA':need(im.getchannel('A').getextrema()==(255,255),'opaque source texture')
 im=im.convert('RGB');paper=source_color(theme,'paper');ink=source_color(theme,'ink');stroke=source_color(theme,'accent')
 for x,y in[(2,2),(430,2),(2,266),(430,266)]:need(im.getpixel((x,y))==paper,'exact detached source matte')
 paint=t['paint'];need(paint['width']==432 and paint['height']==268 and paint['color']==('#302f2d'if theme=='dark'else'#e8dfce') and type(paint['ordinal'])is int and paint['ordinal']>0 and math.isfinite(paint['time'])and bool(paint['documentToken']),'actual complete native original outline background repaint')
 calls=t['calls'];r=drawing(view);texts=['DETACHED OUTLINE READER','NO ENCLOSED REGION'if r['area']is None else str(r['area'])+' SQUARE DRAWING UNITS']
 need(len(calls)==2 and [c['text']for c in calls]==texts and all(c['documentToken']==paint['documentToken'] and c['argCount']==4 for c in calls) and paint['ordinal']<calls[0]['ordinal']<calls[1]['ordinal'] and paint['time']<=calls[0]['time']<=calls[1]['time'],'exact complete current native overlay paint and two chronological source label strings')
 for call,text,y,font,weight in zip(calls,texts,[30,251],['bold 22px','22px'],['700','400']):
  need(call['x']==216 and call['y']==y and call['maxWidth']==400 and call['align']=='center'and call['baseline']=='alphabetic'and call['canvas']=='detached-outline-texture'and call['owner']is True and call['color']==('#f0e7d5'if theme=='dark'else'#302d28')and call['font'].startswith(font)and 'Twentieth Century'in call['font'],'exact native overlay source painter call')
  face='Twentieth Century/'+weight;ft=ImageFont.truetype(FONT_PATHS[face],22);adv=call['advances'];need(len(adv)==len(text)+1 and adv[0]==0 and all(a<=b for a,b in zip(adv,adv[1:]))and abs(adv[-1]-ft.getlength(text))<=max(3,.06*ft.getlength(text)),'native outline source text advances')
  canvas_text_proof(im,call,text,face,22,ink,paper)
 pts=[(106+27*x,219-23*y)for x,y in SHAPES[view]];supports=[]
 fill=(156,120,83)if theme=='dark'else(164,119,72);fillmix=tuple(round(a+(b-a)*68/255)for a,b in zip(paper,fill))
 for a,b in zip(pts,pts[1:]+pts[:1]):
  distance=math.dist(a,b);n=max(1,math.ceil(distance)-10);hits=set();gaps=longest=accepted=eligible=0
  for j in range(n):
   v=(5+j+.5)/distance;x=a[0]+(b[0]-a[0])*v;y=a[1]+(b[1]-a[1])*v
   if any(math.hypot(x-vx,y-vy)<=5.25 for vx,vy in pts):gaps=0;continue # actual source marker circle covers stroke, including the middle collinear vertex
   eligible+=1
   h=local_pixel_support(im,(x,y),[0,0,432,268],stroke,paper,.35)|local_pixel_support(im,(x,y),[0,0,432,268],stroke,fillmix,.35)
   if h:hits.update(h);accepted+=1;gaps=0
   else:gaps+=1;longest=max(longest,gaps)
  need(eligible>0 and accepted>=.82*eligible and longest<=3 and len(hits)>=max(3,.65*eligible),'continuous extent-proportional original outline stroke outside exact source marker occlusion');supports.extend(hits)
 outline_fill_proof(im,view,theme,calls)
 return im,supports
def table_verify(root,rows,theme,s):
 d=rows[0]['dimensions'];maximum=max(0,d['scroll'][0]-d['client'][0]);offsets=sorted(set([*range(0,maximum+1,max(1,d['client'][0]-16)),maximum]));need(d['rows']==9 and {(r['row'],r['offset'])for r in rows}=={(i,x)for i in range(9)for x in offsets}and len(rows)==9*len(offsets),'complete native table row/horizontal tile roster')
 data=[['Sector','Active fraction','Comparison fraction']]+[[v['id'],fixed6(v['weight']),fixed6(v['comparison'])]for v in report(s)['rows']]
 bg,target=paper_ink(theme);seen=set();required=set()
 for row in rows:
  im=image_bytes(root,row);r=row['actual'];idx=row['row'];clip=row['clip'];bg,target=paper_ink(theme);bg=((35,34,32)if theme=='dark'else(238,232,220))if idx>0 and data[idx][0]==s['seed']else bg;need(row['dimensions']==d and r['row']==idx and r['left']==row['offset']and r['top']==0 and r['tag']=='TR'and r['connected']and r['within'],'exact native scroll-row owner')
  need([c['text']for c in r['cells']]==data[idx]and finite_rect(r['rowRect'])and [c['cell']for c in r['cells']]==list(range(3))and all(contains(r['rowRect'],c['rect'],1)for c in r['cells'])and all(x['rect'][0]+x['rect'][2]<=y['rect'][0]+1 for x,y in zip(r['cells'],r['cells'][1:])),'exact native table whole row and ordered contained cell text')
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
CRITICAL_DOM={'rccs-viewport':'DIV',DOC:'CANVAS','rccs-chart':'svg','rccs-status':'P','rccs-result':'P','rccs-asset':'P','rccs-part-info':'P','rccs-part':'SELECT','rccs-label-toggle':'INPUT','rccs-asset-mode':'SELECT','rccs-reset':'BUTTON','rccs-json':'BUTTON','rccs-outline':'SELECT','rccs-tracer':'SECTION',DESK:'CANVAS','rccs-tracer-chart':'svg','rccs-tracer-grid':'DIV','rccs-tracer-authority':'STRONG','rccs-tracer-controls':'FIELDSET','rccs-tracer-seed':'SELECT','rccs-tracer-rule':'SELECT','rccs-tracer-reading':'OUTPUT','rccs-tracer-comparison':'P','rccs-tracer-selection':'P','rccs-tracer-status':'SPAN','rccs-tracer-file':'INPUT','rccs-tracer-record-table':'TBODY','rccs-tracer-save':'BUTTON','rccs-tracer-report':'BUTTON','rccs-tracer-step':'BUTTON','rccs-tracer-reset':'BUTTON','rccs-tracer-claim':'BUTTON','rccs-tracer-overview':'BUTTON','rccs-tracer-plan':'BUTTON'}

def layout_checks(rows,case,snap=None):
 width=int(case.split('_')[1])if case.startswith('narrow_')else 1440;need(len(rows)==2 and {r['theme']for r in rows}=={'light','dark'},'exact two native layout census')
 for q in rows:
  need(q['inner']==width and type(q['client'])is int and q['client']<=width and q['rootScroll']<=q['client']and q['bodyScroll']<=q['bodyClient']and q['scrollX']==0,'native root/body exact actual scrollbar/client')
  rr=q['rows'];need([r['i']for r in rr]==list(range(len(rr)))and rr[0]['tag']=='HTML'and rr[0]['parent']is None,'complete typed native DOM ancestry')
  ids={k:[r for r in rr if r['id']==k]for k in CRITICAL_DOM};need(all(len(ids[k])==1 and ids[k][0]['tag']==t for k,t in CRITICAL_DOM.items())and sum(r['tag']=='BODY'for r in rr)==1,'exact typed source DOM')
  ix={k:v[0]for k,v in ids.items()};body=next(r for r in rr if r['tag']=='BODY');need(body['parent']==0,'actual root-owned body')
  articles=[r for r in rr if r['tag']=='ARTICLE'and r['id']=='rccs'];need(len(articles)==1,'exact source article');article=articles[0]
  def ancestors(r):
   out=[]
   while r['parent']is not None:
    need(type(r['parent'])is int and 0<=r['parent']<r['i'],'exact native DOM parent ordinal');r=rr[r['parent']];out.append(r)
   return out
  for k,r in ix.items():
   need(r['connected']is True and r['display']!='none'and r['visibility']=='visible'and r['rect'][2]>0 and r['rect'][3]>0 and article in ancestors(r),'native visible critical source owner '+k)
   if k.startswith('rccs-tracer-'):need(ix['rccs-tracer']in ancestors(r),'exact tracer source ancestry')
   if k not in ('rccs-tracer-record-table',):
    for t in ancestors(r):
     if t['overflowX']in('hidden','clip'):need(t['rect'][0]-1<=r['rect'][0]and r['rect'][4]<=t['rect'][4]+1,'critical source owner is not clipped')
  need(ix['rccs-viewport']in ancestors(ix[DOC]),'exact documentary canvas viewport')
  f=ix['rccs-tracer-file'];label=rr[f['parent']];need(f['inputType']=='file'and label['tag']=='LABEL'and q['file']=={'input':f['rect'],'label':label['rect']},'actual source file and immediate label')
  table=ix['rccs-tracer-record-table'];owners=[t for t in ancestors(table)if t['tag']=='DIV'and 'ta-scroll'in t['cls'].split()];need(len(owners)==1 and rr[table['parent']]['tag']=='TABLE','exact native table scroll owner')
  for r in rr:
   need(r['connected']is True and type(r['scroll'])is int and type(r['client'])is int and len(r['rect'])==6 and all(math.isfinite(x)for x in r['rect']),'finite connected native DOM')
   if r['display']=='none' or r['visibility']!='visible'or not r['rect'][2]or not r['rect'][3]:continue
   if r['rect'][0]>=0 and r['rect'][4]<=q['client']+.01:continue
   valid=False
   for t in ancestors(r):
    if t['tag']=='DIV'and (t==owners[0]or 'e-over'in t['cls'].split()and article in ancestors(t)and any(u['parent']==t['i']and u['tag']=='TABLE'for u in rr))and t['overflowX']in('auto','scroll')and t['rect'][0]>=0 and t['rect'][4]<=q['client']+.01 and t['scroll']>t['client']:valid=True;break
   need(valid,'uncontained actual source horizontal overflow '+r['tag']+' '+r['id'])
  a,b=q['file']['input'],q['file']['label'];need(a[0]>=b[0]-.5 and a[4]<=b[4]+.5 and a[1]>=b[1]-.5 and a[5]<=b[5]+.5 and b[4]<=q['client'],'actual current source chooser within owner/client')
  if snap is not None:
   w=snap[q['snapshot']];need(w['page']==q['page']and w['theme']==q['theme']and w['name']==q['name']+':layout','same native exact layout snapshot')
 return len(rows)
def file_custody(a,z,selected,read,events,ev,sites,origin):
 need(a['ledger']['authority']=='Exclusive writer' and type(a['lease'])is int and a['lease']>0 and a['lease']==lease_at(ev,a['ordinal']),'actual native file starts with exclusive current writer')
 need(selected['type']=='change'and selected['stage']=='early'and selected['trusted']is True and selected['id']=='rccs-tracer-file'and selected['tag']=='INPUT'and selected['fileCurrent']is True and selected['authority']=='Exclusive writer'and selected['lease']==a['lease']==lease_at(ev,selected['ordinal']) and selected['raw']==a['raw'] and selected['writes']==a['writes'],'actual trusted exact current file input owner and writer')
 file=selected['files'][0];token=file['fileToken'];epoch=selected['fileEpoch'];sel=selected['eventToken'];need(file['type']==read['type'],'exact actual native File MIME identity')
 need(type(token)is int and token>0 and type(epoch)is int and epoch>0 and type(sel)is int and sel>0 and selected['fileSelection']==sel and read['fileToken']==token and read['fileEpoch']==read['resolvedEpoch']==epoch and read['selection']==read['resolvedSelection']==sel,'exact same native File identity and selection generation through source read')
 need(a['ordinal']<selected['ordinal']<read['ordinal']<read['resolvedOrdinal']<z['ordinal'] and selected['time']<=read['time']<=read['resolvedTime'],'ordered actual native selection/read/resolve clocks')
 clicks=[q for q in events if q['type']=='click'and q['id']=='rccs-tracer-file'and q['trusted']is True and q['stage']=='early'and q['ordinal']<selected['ordinal']]
 need(len(clicks)==1 and clicks[0]['tag']=='INPUT' and clicks[0]['fileCurrent']is True and clicks[0]['authority']=='Exclusive writer'and clicks[0]['lease']==a['lease']==lease_at(ev,clicks[0]['ordinal']) and clicks[0]['fileEpoch']+1==epoch,'actual native input click, exact writer and generation')
 need(not any(q['trusted']and selected['ordinal']<q['ordinal']<read['resolvedOrdinal'] and ((q['id']=='rccs-tracer-file'and q['type']in('change','click','cancel'))or q['type']=='pagehide'and(q.get('targetWindow')or q.get('targetDocument'))or q['type']=='storage'and q.get('storageLocal')and q.get('key')in(KEY,None)or q['type']=='visibilitychange'and q.get('targetDocument')and q.get('hidden')or q['type']=='webglcontextlost'and q['id']==DESK)for q in events),'no intervening native selection/authority generation invalidator')
 source_stack(read['stack'],sites,'fileRead','desk',origin)
 return True
def blob_custody(a,z,blob,ev,kind,sites,origin,raw,filename):
 need(blob['documentToken']==a['documentToken'] and type(blob['time'])in(int,float)and math.isfinite(blob['time'])and a['time']<=blob['time']<=z['time'],'actual current source Blob creator clock and document')
 clicks=blob.get('clicks',[]);revs=blob.get('revocations',[])
 need(len(clicks)==len(revs)==1,'one actual source-created native anchor click and one native revoke')
 c,r=clicks[0],revs[0]
 need(c['documentToken']==r['documentToken']==a['documentToken'] and c['owner']is True and c['url']==r['url']==blob['url'] and c['download']==filename and blob['ordinal']<c['ordinal']<z['ordinal'] and c['ordinal']<r['ordinal'] and blob['time']<=c['time']<=z['time'] and r['time']>=c['time']+1450,'exact current native Blob URL, anchor filename and delayed callback chronology')
 need(c['raw']==blob['raw']==a['raw'] and c['rawUnits']==units(c['raw']) and c['writes']==blob['writes']==a['writes'] and c['lease']==blob['lease']==lease_at(ev,c['ordinal']),'actual anchor same current source raw/lease')
 need(r['rawUnits']==units(r['raw']) and r['writes']==sum(w['ordinal']<r['ordinal']for w in ev['writes'])and r['lease']==lease_at(ev,r['ordinal']),'native delayed revoke joins current raw/write/lease progression, not stale creator raw')
 source_stack(r['stack'],sites,'revoke',kind,origin)
 # Native click source scope belongs to same compiled module of the exact creator.
 creator=next(x for x in sites if x['phase']=='blob'and x['kind']==kind)
 need(any(re.fullmatch(r'\s+at\s+.+',line)and re.search(re.escape(origin+creator['file'])+r':\d+:\d+(?=\)?$)',line)for line in c['stack'].splitlines()[1:]),'native anchor click actual compiled source module')
 return True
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
def stable_camera(a,b):
 need(all(a[x]==b[x]for x in ('kind','scene','camera','context','rendererCanvas','asset','rect','backing','scroll','pixelRatio'))and all(equal_numeric(a[x],b[x])for x in ('matrix','projection','inverse','position','zoom','aspect','fov')),'native ray gesture keeps exact current canvas/scene/context/camera/CSS viewport and pose')
 return True
def native_camera_frame(c,ordinal,ev,raw,writes,lease):
 k=c['kind'];camera_check(c,k);i=c['rendererCanvas'];frames=[f for f in ev['frames']if f['id']==i and f['ordinal']<ordinal]
 need(frames and frames[-1]['kind']=='draw'and type(c['renderOrdinal'])is int and c['renderOrdinal']==frames[-1]['ordinal'],'native current camera references exact latest completed source draw, not stale or future')
 f=frames[-1];b=f['bound'];need(c['context']==f['context']==b['context']and c['scene']==b['scene']and c['camera']==b['camera']and c['backing']==f['actual']and c['pixelRatio']==f['ratio']and all(equal_numeric(c[x],b[x])for x in ('matrix','projection','inverse','position','zoom','aspect','fov'))and current_frame_rect(f,c),'native camera exactly bound to latest source draw identity/current CSS/backing and pose')
 need(f['documentToken']==ev['documentToken']and f['raw']==raw and f['rawUnits']==units(raw)and f['writes']==writes and f['lease']==lease==lease_at(ev,ordinal),'actual latest source draw records exact current raw/writes/lease')
 return f
def camera_snapshot(c,s,ev):
 id=c['rendererCanvas'];g=s['graphics'][id]
 need(s['documentToken']==ev['documentToken']and g['context']==c['context']and g['rect']==c['rect']and g['backing']==c['backing']and g['lost']is False and s['scroll']==c['scroll'],'native camera exactly joins current source snapshot CSS/context/backing')
 return native_camera_frame(c,s['ordinal'],ev,s['raw'],s['writes'],s['lease'])
def native_ray_verify(q,snap,gs,transport,expected,used,hits_used):
 a,z=snap[q['before']],snap[q['after']];cam=q['camera'];g=gs[q['geometry']];k=q['kind'];camera_check(cam,k)
 need((k!='documentary'or g['drawingShape']==drawing_view(a))and g['kind']==k and g['page']==a['page']and g['frame']==a['frame']and g['loader']==a['loader']and g['scene']==cam['scene']and g['context']==cam['context'],'native same-document actual scene geometry')
 h=nearest(cam,g,*q['point']);need(h and equal_numeric(h,q['hit']),'independent reciprocal actual ray geometry')
 owner=expected['geometry'][geometry_asset(g)][h['mesh']]['owner'];need(owner==q['action'],'exact nearest original or explicitly rejected source owner')
 id=cam['rendererCanvas'];events=between(a,z,transport);dn=ptr(events,q['pointer'],id,*q['point'],'pointerdown');up=ptr(events,q['pointer'],id,*q['point'],'pointerup')
 need(len(dn)==len(up)==1 and dn[0]['pointerId']==up[0]['pointerId']and dn[0]['ordinal']<up[0]['ordinal'],'actual trusted matching complete native pointer gesture')
 p,d,ev=doc(transport,a);camera_snapshot(cam,a,ev);native=[x for x in ev['nativeHits']if x['eventToken']==up[0]['eventToken']and x['kind']==k]
 need(len(native)==1,'exact native source ray call at actual owning pointer release');n=native[0]
 for event in (dn[0],up[0]):
  need(event['documentToken']==a['documentToken']and event['context']==cam['context']and event['raw']==a['raw']and event['rawUnits']==units(a['raw'])and event['writes']==a['writes']and event['lease']==a['lease'],'actual source-owned down/up current raw/writes/lease/context')
  stable_camera(cam,event['camera']);native_camera_frame(event['camera'],event['ordinal'],ev,event['raw'],event['writes'],event['lease'])
 stable_camera(cam,n['camera']);need(n['lease']==a['lease'],'native source ray has current exact snapshot lease');native_camera_frame(n['camera'],n['ordinal'],ev,n['raw'],n['writes'],n['lease'])
 end=z['graphics'][id];need(end['context']==cam['context']and end['rect']==cam['rect']and end['backing']==cam['backing']and end['lost']is False and z['scroll']==cam['scroll'],'actual source ray terminal snapshot same owned native canvas/viewport')
 final=[f for f in ev['frames']if f['id']==id and f['ordinal']<z['ordinal']];need(final and final[-1]['kind']=='draw'and final[-1]['bound']['scene']==cam['scene']and final[-1]['bound']['camera']==cam['camera']and final[-1]['context']==cam['context']and final[-1]['raw']==z['raw']and final[-1]['writes']==z['writes']and final[-1]['lease']==z['lease'] and current_frame_rect(final[-1],cam),'actual terminal ray source latest native draw with current raw/writes/lease and owned scene/context/viewport')
 need(up[0]['ordinal']==n['eventOrdinal']<n['ordinal']<z['ordinal']and n['documentToken']==a['documentToken']and n['context']==cam['context']and n['canvas']==id and n['raw']==a['raw']and n['writes']==a['writes']and n['rawUnits']==units(a['raw'])and equal_numeric(n['camera']['matrix'],cam['matrix'])and equal_numeric(n['camera']['projection'],cam['projection']),'native source ray executes on matching current camera/lease/state')
 origin,direction=independent_ray(cam,*q['point']);need(equal_numeric(n['origin'],origin)and equal_numeric(n['direction'],direction),'actual vendor ray origin/direction independent projection');nh=n['hit'];need(nh and (nh['uuid'],nh['name'],nh['primitive'],nh['owner'])==(h['uuid'],h['name'],h['primitive'],owner)and equal_numeric(nh['distance'],h['distance'])and equal_numeric(nh['world'],h['world']),'actual vendor nearest face/identity matches independent geometry')
 receipts=[x for x in p['nativeHits']if x['loader']==a['loader']and x['binding']==n];need(len(receipts)==1,'actual vendor ray identity captured inside original compiled source call')
 ident=(a['page'],a['loader'],n['ordinal']);need(ident not in hits_used,'no duplicate native source ray consumption');hits_used.add(ident)
 if k=='desk'and owner :
  need(a['ledger']['authority']==z['ledger']['authority']=='Exclusive writer'and n['lease']==a['lease'],'actual native source ray owns exclusive writer')
  bracket_write(transport,a,z,transition(state(a['raw']),owner),used)
 else:
  unchanged(a,z,'passive/original documentary never writes fictional source ledger')
  if k=='documentary':need(drawing_view(z)==drawing_step(a,owner),'exact original native drawing-only action')

def touch_cancel(events,down,context):
 q=[x for x in events if x['type']=='pointercancel'and x['stage']=='early'and x['trusted']is True and x.get('pointerId')==down['pointerId']]
 need(len(q)==1,'one genuine native early touchcancel');x=q[0]
 need(x['id']==DESK and x['tag']=='CANVAS'and x['canvasCurrent']is True and x['context']==context and x['pointerType']=='touch'and x['primary']is True and x['phase']==1 and x['currentWindow']is True and x['ordinal']>down['ordinal']and x['eventToken']!=down['eventToken']and x['documentToken']==down['documentToken']and not x['targetWindow']and not x['targetDocument'],'actual matched native touchcancel owned canvas after down')
 need(not any(v['type']=='pointerup'and v['stage']=='early'and v['trusted']is True and v.get('pointerId')==down['pointerId'] for v in events if v['ordinal']>down['ordinal']),'canceled native gesture must not release into action')
 return True
def focus_departure(events,d,up,mid,cam,pointer,a,z):
 need(d['ordinal']<up['ordinal'] and d['pointerId']==up['pointerId'] and d['documentToken']==up['documentToken']==a['documentToken']==z['documentToken']==mid['documentToken'],'actual focus same pointer and current source document')
 def real(x):
  return x['trusted']is True and x['stage']=='early'and x.get('currentWindow')is True and x['documentToken']==d['documentToken'] and ((x['type']=='blur'and x.get('targetWindow')is True and x.get('targetDocument')is False and x.get('focused')is False and x['phase']==2 and x['id']=='window')or(x['type']=='visibilitychange'and x.get('targetDocument')is True and x.get('targetWindow')is False and x.get('hidden')is True and x['phase']==1 and x['id']=='document'))
 depart=[x for x in events if d['ordinal']<x['ordinal']<up['ordinal'] and real(x)]
 need(depart and depart[0]['ordinal']<mid['ordinal']<up['ordinal'] and (mid['hidden']is True or mid['focused']is False),'actual trusted early native Window or Document focus departure in isolated interval')
 pre=[x for x in events if d['ordinal']<x['ordinal']<depart[0]['ordinal']and x['trusted']is True and x['stage']=='early']
 for x in pre:
  k=x['type'];same=x.get('pointerId')==d['pointerId']
  invalid=k=='pointerdown' or k=='wheel'and x['id']==DESK or k=='pagehide'and x.get('targetWindow') is True or k=='webglcontextlost'and x['id']==DESK or same and k in('pointercancel','pointerleave','lostpointercapture','pointerup')
  if same and k=='pointermove':
   b=cam['rect'];X,Y=x.get('x'),x.get('y');ok=all(type(v)in(int,float)and math.isfinite(v)for v in (X,Y))and b['x']<=X<b['x']+b['width'] and b['y']<=Y<b['y']+b['height']
   invalid=invalid or not(ok and x['id']==DESK and x.get('canvasCurrent')is True and x.get('pointOwnsCanvas')is True and x.get('primary')is True and x.get('pointerType')==pointer and x.get('buttons')==1 and math.hypot(X-d['x'],Y-d['y'])<=5)
  need(not invalid,'no alternate earlier genuine source gesture retirement '+k)
 return depart[0]
CAPTURE_SITES={
 'OrbitControls.CvX0IEyR.js':(19242,'d20c640b253542cc3d6129318e630882509a26c1a124cd535ff1bb9f54592367','setPointerCapture',1,15336,15381),
 'camera-input.D_qJWqec.js':(8162,'36176afea20851316c41044e4cfeb0b4f12c5c7c87722595b86e19f788c16fa5','releasePointerCapture',1,4643,4668),
}
CAPTURE_EVENT_TYPES=('pointerdown','pointerup','pointermove','pointercancel','pointerleave','gotpointercapture','lostpointercapture')
def capture_event_parents(ev):
 # The runtime adds this nested query only to trusted current pointer
 # lifecycle events. Ordinary click remains an ordinary native event, even
 # if Chromium implements it as PointerEvent; no detached query is legal.
 events=ev['events'];interventions=ev['interventions'];downs={};intervals=[];pending=None
 for v in interventions:
  if v['kind']=='coverPhysical':pending=v
  elif v['kind']=='uncoverPhysical'and pending is not None:intervals.append((pending,v));pending=None
 for v in events:
  if v.get('stage')=='early'and v.get('trusted')is True and v['type']=='pointerdown'and type(v.get('pointerId'))is int:downs[v['pointerId']]=v
  if 'pointerCapture'not in v:continue
  s=v['pointerCapture'];pid=v.get('pointerId');token=v.get('eventToken');d=downs.get(pid)if type(pid)is int else None
  need(type(s)is dict and v['type']in CAPTURE_EVENT_TYPES and v['stage']=='early'and v['trusted']is True and v.get('currentWindow')is True and type(pid)is int and pid>=0 and type(token)is int and token>0 and v['pointerType']in('mouse','pen','touch') and v['documentToken']==ev['documentToken'],'nested native capture query must have a trusted current pointer lifecycle parent, never generic click or another event')
  need(d is not None and d['type']=='pointerdown'and d['id']==DESK and d['tag']=='CANVAS'and d['canvasCurrent']is True and d['pointOwnsCanvas']is True and d['documentToken']==v['documentToken']and d['pointerId']==pid and d['pointerType']==v['pointerType']and type(d['eventToken'])is int and d['eventToken']>0 and type(d['ordinal'])is int and d['ordinal']<=v['ordinal'] and type(d.get('pointerCapture'))is dict,'nested native capture query belongs to exact latest trusted same-pointer native source down')
  ds=d['pointerCapture'];need(s['documentToken']==v['documentToken'] and s['canvas']==DESK and s['currentCanvas']is True and s['sameGesture']is True and type(s['canvasToken'])is int and s['canvasToken']>0 and s['canvasToken']==ds['canvasToken'] and type(s['context'])is int and s['context']==d['context']==ds['context'] and type(s['pointerId'])is int and s['pointerId']==pid and s['pointerType']==v['pointerType'] and type(s['gestureToken'])is int and s['gestureToken']==d['eventToken'] and type(s['downOrdinal'])is int and s['downOrdinal']==d['ordinal'],'nested event query exact current source canvas/context/gesture generation')
  need(type(s['ordinal'])is int and s['ordinal']>v['ordinal'] and type(s['time'])in(int,float)and math.isfinite(s['time'])and s['time']>=v['time'] and type(s['captured'])is bool and s['captureError']is None and s['raw']==v['raw'] and s['rawUnits']==v['rawUnits']==units(v['raw']) and type(s['writes'])is int and s['writes']==v['writes'] and s['lease']==v['lease'],'nested native query synchronously matches same event observed state')
  if v['id']==DESK:need(v['tag']=='CANVAS'and v['canvasCurrent']is True and v['context']==s['context'],'nested current source event exact native canvas identity')
  else:
   matches=[(c,u)for c,u in intervals if c['ordinal']<v['ordinal']<s['ordinal']<u['captureBefore']['ordinal']]
   need(len(matches)==1 and all(matches[0][0]['captureBefore'][k]==s[k]for k in ('documentToken','canvas','canvasToken','context','pointerId','pointerType','gestureToken','downOrdinal')),'foreign parent native capture query belongs to exactly one same-gesture physical overlay interval')
 return True
def capture_observation_owners(ev):
 # A capture observation cannot hide outside a known event-token filter.
 # Every producer observation belongs to one exact physical overlay interval.
 intervals=[];pending=None
 for v in ev['interventions']:
  if v['kind']=='coverPhysical':
   need(pending is None,'no overlapping current native capture observation owner intervals');pending=v
  if v['kind']=='uncoverPhysical':
   need(pending is not None and pending['ordinal']<v['captureBefore']['ordinal']<v['ordinal'],'exact complete native overlay capture observation owner interval')
   intervals.append((pending,v));pending=None
 need(pending is None,'no unclosed native capture observation owner interval')
 capture_event_parents(ev)
 eventRows=[v for v in ev['events'] if v['stage']=='early'];eventMap={v['eventToken']:v for v in eventRows}
 need(len(eventRows)==len(eventMap),'unique exact native early event token roster for capture observations')
 orders=[]
 for v in ev['captureObservations']:
  state=v['state'];ordinal=state['ordinal'];time=state['time'];need(type(ordinal)is int and ordinal>0 and type(time)in(int,float)and math.isfinite(time)and time>=0 and type(v['eventToken'])is int and v['eventToken']>0 and v['kind']in('post-task','driver-checkpoint'),'typed actual native capture observation identity and chronological clock')
  matches=[(c,u)for c,u in intervals if c['ordinal']<ordinal<u['captureBefore']['ordinal']]
  need(len(matches)==1,'every native capture observation belongs to one actual physical overlay interval, no orphan or straddling receipt')
  c,u=matches[0];early=eventMap.get(v['eventToken']);origin=c['captureBefore']
  need(early is not None and early['ordinal']==v['eventOrdinal'] and early['type']==v['eventType'] and early['type']in('pointerdown','pointerup','pointermove','pointercancel','pointerleave','gotpointercapture','lostpointercapture') and c['ordinal']<early['ordinal']<ordinal<u['captureBefore']['ordinal'] and early['trusted']is True and early.get('pointerCapture')is not None,'every current native capture observation binds a real covered early event, not an invented token')
  for field in ('documentToken','canvas','canvasToken','context','pointerId','pointerType','gestureToken','downOrdinal'):
   need(state[field]==origin[field]==early['pointerCapture'][field],'exact global overlay observation owner '+field)
  orders.append((ordinal,time))
 need(all(a[0]<b[0]and a[1]<=b[1]for a,b in zip(orders,orders[1:])),'globally unique chronological native capture observations, including other gestures')
 # All native capture API invocation and nested observation ordinals are
 # globally unique, also across unrelated gestures and ordinary source events.
 ordinary=[x['ordinal']for k in ('events','frames','writes','interventions','nativeHits','leaseEvents','blobs','fileReads','modals') for x in ev.get(k,[]) if type(x.get('ordinal'))is int]
 nested=[v['pointerCapture']for v in eventRows if v.get('pointerCapture')is not None]
 for c,u in intervals:nested.extend((c['captureBefore'],c['captureAfter'],u['captureBefore'],u['captureAfter']))
 calls=ev['captureCalls']
 need(all(type(v['ordinal'])is int and type(v['time'])in(int,float)and math.isfinite(v['time'])and v['time']>=0 and v['method']in('setPointerCapture','releasePointerCapture') and v['ordinal']<v['before']['ordinal']<v['after']['ordinal'] and v['time']<=v['before']['time']<=v['after']['time'] for v in calls),'exact native capture call global chronology and typed nested before/after')
 need(all(a['after']['ordinal']<b['ordinal'] and a['after']['time']<=b['time'] for a,b in zip(calls,calls[1:])),'globally ordered complete native capture API invocation roster')
 for v in calls:nested.extend((v,v['before'],v['after']))
 nested.extend(v['state']for v in ev['captureObservations'])
 proofOrd=[v['ordinal']for v in nested]
 need(all(type(x)is int and x>0 for x in proofOrd) and len(proofOrd)==len(set(proofOrd)) and not set(proofOrd).intersection(ordinary),'globally unique native capture invocation and nested query ordinals, no ordinary-receipt alias')
 return True
def overlay_capture_proof(q,a,z,ev,events,down,cam,source_urls):
 # Observe the saved native hasPointerCapture API, not a reconstructed
 # capture lifecycle. The query describes native pending capture only.
 name='rccs-qa-physical-overlay';cover=q['cover'];uncover=q['uncover'];pt=q['pointer'];pid=down['pointerId'];token=down['eventToken'];dord=down['ordinal']
 need(type(pid)is int and pid>=0 and type(token)is int and token>0 and a['ordinal']<dord<cover['ordinal']<uncover['ordinal']<z['ordinal'] and down['documentToken']==a['documentToken']==z['documentToken']==ev['documentToken'] and down['context']==cam['context'] and down['id']==DESK and down['tag']=='CANVAS' and down['stage']=='early' and down['trusted']is True and down['primary']is True and down['pointerType']==pt and down['pointOwnsCanvas']is True and down['canvasCurrent']is True and down['button']==0 and down['buttons']==1 and down['phase']==1 and down['currentWindow']is True and down['targetWindow']is False and down['targetDocument']is False,'exact actual current overlay down identity and native routing')
 need(a['raw']==z['raw']==down['raw'] and down['rawUnits']==units(a['raw']) and a['writes']==z['writes']==down['writes'] and type(a['lease'])is int and a['lease']>0 and a['lease']==z['lease']==down['lease']==lease_at(ev,dord) and a['ledger']['authority']==z['ledger']['authority']=='Exclusive writer','current overlay down and terminal raw/write/exclusive lease')
 capture_observation_owners(ev)
 original=down['pointerCapture'];generation=original['canvasToken'];need(type(generation)is int and generation>0,'strict positive current canvas generation')
 # All native nested observation ordinals must be distinct from source events
 # and from each other. The action copy is joined by exact value, not counted
 # as an additional observation.
 orderedTop=[x['ordinal']for k in ('events','frames','writes','interventions','nativeHits','leaseEvents','blobs','fileReads','modals') for x in ev.get(k,[]) if type(x.get('ordinal'))is int and a['ordinal']<x['ordinal']<z['ordinal']]
 need(len(orderedTop)==len(set(orderedTop)) and all(v['ordinal']<w['ordinal'] and v['time']<=w['time'] for v,w in zip(events,events[1:])),'exact unique current source event and receipt ordinals')
 seen=set(orderedTop)
 states=[]
 def receipt(s,lo,hi):
  need(type(s)is dict and type(s['ordinal'])is int and lo<s['ordinal']<hi and s['ordinal']not in seen and type(s['time'])in(int,float)and math.isfinite(s['time']) and a['time']<=s['time']<=z['time'],'exact unique bounded native capture observation ordinal/time')
  seen.add(s['ordinal']);states.append(s)
  need(s['documentToken']==a['documentToken'] and s['canvas']==DESK and type(s['canvasToken'])is int and s['canvasToken']==generation and s['currentCanvas']is True and type(s['context'])is int and s['context']==cam['context'] and type(s['pointerId'])is int and s['pointerId']==pid and s['pointerType']==pt and type(s['gestureToken'])is int and s['gestureToken']==token and type(s['downOrdinal'])is int and s['downOrdinal']==dord and s['sameGesture']is True,'exact native current source canvas/document/context/gesture generation')
  need(type(s['captured'])is bool and s['captureError']is None and s['raw']==a['raw'] and s['rawUnits']==units(a['raw']) and type(s['writes'])is int and s['writes']==a['writes'] and type(s['lease'])is int and s['lease']==a['lease']==lease_at(ev,s['ordinal']),'truthful native capture query plus exact current raw/write/lease')
  return s['captured']
 eventset=[v for v in events if dord<=v['ordinal']<uncover['ordinal'] and v['stage']=='early' and v['type'] in ('pointerdown','pointerup','pointermove','pointercancel','pointerleave','gotpointercapture','lostpointercapture') and v.get('pointerId')==pid]
 need(eventset and eventset[0]==down and len({v['eventToken']for v in eventset})==len(eventset) and all(v['trusted']is True and v['documentToken']==a['documentToken'] and type(v['pointerId'])is int and v['pointerType']==pt and v['primary']is True and v['currentWindow']is True and v['phase']==1 and v['targetWindow']is False and (v['targetDocument']is False or pt=='touch' and v['type']=='pointerleave' and v['id']=='document' and v['tag']is None and v['targetDocument']is True) and type(v['eventToken'])is int and v['eventToken']>0 and v['raw']==a['raw'] and v['rawUnits']==units(a['raw']) and v['writes']==a['writes'] and v['lease']==a['lease']==lease_at(ev,v['ordinal'])for v in eventset),'exact trusted matched native pointer event roster and source state')
 need(all(x['ordinal']<y['ordinal'] and x['time']<=y['time']for x,y in zip(eventset,eventset[1:])),'exact chronological native capture event roster')
 # Every nested query in the current gesture bracket is accounted for, not
 # merely those found by the supported event-token filter. A prior unheld
 # source hover or a same-gesture hover after uncover is allowed only as
 # explicit retired pending-capture evidence, never a new active gesture.
 for v in ev['events']:
  if 'pointerCapture'not in v:continue
  s=v['pointerCapture'];same=s['gestureToken']==token or s['downOrdinal']==dord;inBracket=a['ordinal']<v['ordinal']<z['ordinal']
  if not same and not inBracket:continue
  if dord<=v['ordinal']<uncover['ordinal']:
   need(same and v in eventset and s['gestureToken']==token and s['downOrdinal']==dord,'all nested in current covered bracket belong to exact same native lifecycle/gesture, no unowned capture query')
   continue
  need(v['id']==DESK and v['type']in('pointermove','pointerleave','lostpointercapture') and v['buttons']==0 and v['pointerId']==pid and v['pointerType']==pt and s['captured']is False,'only actual unheld retired same-pointer source hover or loss outside covered gesture, no active capture rearm')
  if v['ordinal']<dord:need(not same and inBracket,'prior source hover cannot claim future current gesture identity')
  else:need(same and s['gestureToken']==token and s['downOrdinal']==dord,'post-uncover source hover remains exact retired current gesture, not competing native pointer')
  if inBracket:
   need(v['raw']==a['raw'] and v['rawUnits']==units(a['raw']) and v['writes']==a['writes'] and v['lease']==a['lease']==lease_at(ev,v['ordinal'])==lease_at(ev,s['ordinal']) and v['camera']['matrix']==cam['matrix'],'retired pre/post-overlay source observation retains exact current raw/write/lease/camera')
   if same:receipt(s,v['ordinal'],z['ordinal'])
 for v in eventset:
  # Before the overlay, only actual current source canvas events carry this
  # native query; once covered, every matched pointer event must carry it.
  if v['id']==DESK or cover['ordinal']<v['ordinal']:
   s=v['pointerCapture'];receipt(s,v['ordinal'],uncover['ordinal']);need(s['time']>=v['time'],'capture query after exact early native event')
   # A nested event observation is sampled synchronously before another
   # independent event, intervention or source method can be logged.
   nexts=[x for x in seen if x>v['ordinal'] and x!=s['ordinal']]
   need(not nexts or s['ordinal']<min(nexts),'same event synchronous capture-state ordinal')
  elif v.get('pointerCapture')is not None:need(False,'foreign pre-cover pointer cannot claim source canvas capture witness')
 for v in (cover,uncover):
  lo=dord if v is cover else cover['ordinal'];c1=v['captureBefore'];c2=v['captureAfter']
  receipt(c1,lo,v['ordinal']);receipt(c2,c1['ordinal'],v['ordinal'])
  need(c1['time']<=c2['time']<=v['time'],'exact current capture before/after physical DOM intervention clock')
  mid=[o for o in seen if c1['ordinal']<o<v['ordinal'] and o!=c2['ordinal']];need(not mid,'no other receipt or source action interleaved in synchronous physical intervention')
 # Audit the complete native current canvas API call roster inside this
 # gesture interval. Only original pinned vendor set and source retirement
 # release may participate, and every call is tied to its trusted dispatch.
 eventTokens={v['eventToken']for v in eventset}
 calls=[v for v in ev['captureCalls'] if v['ordinal']<z['ordinal'] and v['after']['ordinal']>a['ordinal'] or any(x['gestureToken']==token or x['downOrdinal']==dord for x in (v['before'],v['after'])) or v.get('dispatch')is not None and v['dispatch'].get('eventToken')in eventTokens]
 need(all(dord<v['ordinal']<uncover['ordinal'] and v['after']['ordinal']<uncover['captureBefore']['ordinal'] and all(x['gestureToken']==token and x['downOrdinal']==dord for x in (v['before'],v['after'])) for v in calls),'complete current native capture call interval and exact gesture/dispatch union; no late rearm, straddling or foreign invocation')
 roster={v['eventToken']:v for v in eventset};need(len(calls)>=1 and len(calls)<=2 and [v['method'] for v in calls].count('setPointerCapture')==1 and calls[0]['method']=='setPointerCapture','exact original native current canvas capture request roster')
 need(all(v['ordinal']<w['ordinal'] and v['time']<=w['time']for v,w in zip(calls,calls[1:])),'actual chronological native capture call list')
 for c in calls:
  need(c['method']in('setPointerCapture','releasePointerCapture') and type(c['ordinal'])is int and c['ordinal']not in seen and type(c['time'])in(int,float) and math.isfinite(c['time']) and c['documentToken']==a['documentToken'] and type(c['argCount'])is int and c['argCount']==1,'exact native capture API invocation identity')
  seen.add(c['ordinal']);dispatch=c['dispatch'];need(type(dispatch)is dict and dispatch['trusted']is True and type(dispatch['pointerId'])is int and dispatch['pointerId']==pid and type(dispatch['eventToken'])is int and dispatch['eventToken']in roster,'native capture call exact genuinely dispatched pointer identity')
  event=roster[dispatch['eventToken']]
  need(dispatch['eventType']==event['type'] and dispatch['target']==event['id'] and dispatch['current']in(DESK,'document') and dispatch['phase']in(1,2,3) and event['ordinal']<c['ordinal'] and event['time']<=c['time'],'native call actual source/foreign current dispatch and chronology')
  nextEvent=min([v['ordinal']for v in eventset if v['ordinal']>event['ordinal']]+[uncover['ordinal']]);need(c['ordinal']<nextEvent,'native capture call may not be inserted after its source event')
  if c['method']=='setPointerCapture':
   need(event==down and c['ordinal']<cover['ordinal'] and dispatch['current']==DESK and dispatch['target']==DESK and dispatch['phase']==2,'pinned native OrbitControls down requests actual capture on current canvas')
  else:
   need((event['type']in('lostpointercapture','pointerleave','pointercancel') and event['id']==DESK and dispatch['current']==DESK and dispatch['phase']==2) or (event['type']in('pointermove','pointerup') and dispatch['current']=='document'and dispatch['phase']==3),'current source retirement only releases capture from actual owned canvas or document dispatch')
  lines=c['stack'].splitlines();need(len(lines)>=2 and lines[0]=='Error' and all(re.fullmatch(r'\s+at\s+.+',line)for line in lines[1:]),'actual native V8 capture API stack')
  match=[(path,int(lineNo),int(col))for url,path in source_urls.items() for line in lines[1:] for lineNo,col in re.findall(re.escape(url)+r':(\d+):(\d+)(?=\)?$)',line)]
  need(any(path in CAPTURE_SITES and CAPTURE_SITES[path][2]==c['method'] and lineNo==CAPTURE_SITES[path][3] and CAPTURE_SITES[path][4]<=col<=CAPTURE_SITES[path][5] for path,lineNo,col in match),'exact admitted pinned vendor/source capture API call expression stack')
  b=c['before'];after=c['after'];receipt(b,c['ordinal'],nextEvent);receipt(after,b['ordinal'],nextEvent)
  need(c['time']<=b['time']<=after['time'] and (c['returned']is True and c['returnType']=='undefined' and 'errorName'not in c or c['returned']is False and c['errorName']=='NotFoundError' and 'returnType'not in c),'exact unmodified native capture method result or genuine tolerated NotFoundError')
  if c['method']=='releasePointerCapture':
   need(b['captured']is True and after['captured']is False,'actual source guarded release has capture before and no pending capture afterward')
  need(not any(c['ordinal']<o<after['ordinal'] and o!=b['ordinal']for o in seen),'native set/release before/after synchronous capture API chronology')
 # Every actual matched early blocked move/up must be sampled by the driver
 # after its native CDP dispatch. Every overlay event must also have its
 # actual queued post-task observation, with no forged event substitution.
 covered=[v for v in eventset if cover['ordinal']<v['ordinal']<uncover['ordinal']]
 want=[v for v in covered if v['type']in('pointermove','pointerup')]
 need([v['type']for v in want]==(['pointermove','pointerup']if q['kind']=='overlayMove'else['pointerup']),'exact driver native move/release receipt roster')
 coveredTokens={e['eventToken']for e in covered}
 obs=[v for v in ev['captureObservations'] if cover['ordinal']<v['state']['ordinal']<uncover['captureBefore']['ordinal'] or v['state']['gestureToken']==token or v.get('eventToken')in coveredTokens]
 need(all(v['eventToken']in coveredTokens and cover['ordinal']<v['state']['ordinal']<uncover['captureBefore']['ordinal'] and v['state']['gestureToken']==token for v in obs),'complete union of current overlay interval, gesture identity and actual covered event tokens; no orphan capture observation')
 need(len(obs)==len(covered)+len(want) and {v['kind']for v in obs}=={'post-task','driver-checkpoint'},'complete unique native post-task and driver checkpoint observations')
 by={}
 need(all(v['state']['ordinal']<w['state']['ordinal'] and v['state']['time']<=w['state']['time']for v,w in zip(obs,obs[1:])),'actual chronological native capture observations in original order')
 for v in obs:
  k=(v['kind'],v['eventToken']);need(k not in by and v['eventToken']in roster,'one observation per exact current native event and kind');by[k]=v
  event=roster[v['eventToken']];s=v['state'];need(v['eventOrdinal']==event['ordinal'] and v['eventType']==event['type'],'actual capture observation exact event identity')
  receipt(s,event['pointerCapture']['ordinal'],uncover['captureBefore']['ordinal']);need(s['time']>=event['time'],'native capture observation clock follows exact event')
 for event in covered:need(('post-task',event['eventToken'])in by,'complete actual queued native event observation')
 checkpoints=[by[('driver-checkpoint',v['eventToken'])]for v in want]
 need(q['captureCheckpoints']==checkpoints and all(v['kind']=='driver-checkpoint'for v in checkpoints),'exact action copy of native driver capture checkpoints')
 for event,checkpoint in zip(want,checkpoints):
  nextEvent=min([v['ordinal']for v in want if v['ordinal']>event['ordinal']]+[uncover['captureBefore']['ordinal']])
  need(all(by[('post-task',v['eventToken'])]['state']['ordinal']<checkpoint['state']['ordinal'] for v in covered if v['ordinal']<checkpoint['state']['ordinal']) and checkpoint['state']['ordinal']<nextEvent and checkpoint['state']['captured']is False,'actual post-dispatch native blocked move or release has no pending capture')
 need(uncover['captureBefore']['captured']is False and uncover['captureAfter']['captured']is False,'actual native capture false across physical uncover and terminal recovery')
 ordered=sorted(states,key=lambda v:v['ordinal']);need(all(x['time']<=y['time']for x,y in zip(ordered,ordered[1:])),'actual chronological capture state observations')
 # The native leave-only alternative is intentionally much narrower than
 # generic input retirement. Preserve the existing exact lost+leave chain.
 lost=[v for v in covered if v['type']=='lostpointercapture' and v['id']==DESK]
 foreignMove=[v for v in want if v['type']=='pointermove' and v['id']==name]
 if q['kind']=='overlayMove'and pt=='mouse'and foreignMove and not lost:
  leave=[v for v in covered if v['type']=='pointerleave'and v['id']==DESK]
  need(len(leave)==len(foreignMove)==1 and all(v['id']==name and v['tag']=='DIV' and v['canvasCurrent']is None and v['context']is None and v['pointerCapture']['captured']is False for v in want) and leave[0]['ordinal']<foreignMove[0]['ordinal'],'actual current mouse leave-only before native foreign move and release with no pending canvas capture')
  need(by[('post-task',leave[0]['eventToken'])]['state']['captured']is False and all(v['captured']is False for v in states if v['ordinal']>foreignMove[0]['pointerCapture']['ordinal']),'native leave post-task and every later capture observation explicitly retired')
  got=[v for v in covered if v['type']=='gotpointercapture'];need(len(got)<=1 and all(v['id']==DESK and v['tag']=='CANVAS'and v['canvasCurrent']is True and v['context']==cam['context']and v['ordinal']<leave[0]['ordinal'] for v in got),'any observed native capture acquisition must be current and strictly precede leave, not substitute retirement')
  need(not any(v['type'] in ('lostpointercapture','pointercancel','pointerdown')for v in covered) and not any(v['type']in('pointermove','pointerup','pointercancel','pointerleave','lostpointercapture')for v in eventset if dord<v['ordinal']<cover['ordinal']),'no alternate native event retirement or source-captured action before leave-only witness')
  first=leave[0]['ordinal']
  need(not any(v['stage']=='early'and dord<v['ordinal']<uncover['ordinal'] and v.get('pointerId')!=pid and v['type']in('pointerdown','pointermove','pointerup','pointercancel','gotpointercapture','lostpointercapture')for v in events),'no alternate pointer gesture during leave-only proof')
  need(not any(v['stage']=='early' and v['trusted']is True and dord<v['ordinal']<first and ((v['type']=='blur'and v['targetWindow']is True) or (v['type']=='visibilitychange'and v['targetDocument']is True and v['hidden']is True) or v['type']=='pagehide' or v['type']=='webglcontextlost'and v['id']==DESK or v['type']=='wheel'and v['id']==DESK)for v in events),'no alternate actual source retirement before owned pointerleave')
  return True
 return False
def overlay_owner_proof(q,a,z,ev,events,down,cam,nativeLeaveOnly=False):
 cover=q['cover'];uncover=q['uncover'];x,y=q['point'];mode=q['kind'];pointer=q['pointer'];name='rccs-qa-physical-overlay'
 need(down['ordinal']<cover['ordinal']<uncover['ordinal']<z['ordinal'] and cover['kind']=='coverPhysical'and uncover['kind']=='uncoverPhysical' and cover['documentToken']==uncover['documentToken']==a['documentToken']==z['documentToken'] and cover['canvas']==uncover['canvas']==DESK and cover['point']==uncover['point']==[x,y] and cover['overlay']==uncover['overlay']==name and cover['before']==uncover['after']==DESK and cover['after']==uncover['before']==name and cover['owner']is True and uncover['owner']is True,'actual exact distinct current native physical overlay insertion/removal ancestry')
 need([t for t in ev['interventions']if t.get('ordinal')in (cover['ordinal'],uncover['ordinal'])]==[cover,uncover] and cover['raw']==uncover['raw']==a['raw'] and cover['rawUnits']==uncover['rawUnits']==units(a['raw'])and cover['writes']==uncover['writes']==a['writes'] and cover['lease']==uncover['lease']==a['lease']==lease_at(ev,cover['ordinal'])==lease_at(ev,uncover['ordinal']),'exact native physical overlay raw/write/lease chronology')
 R=cover['overlayRect'];need(R['x']==x-8 and R['y']==y-8 and R['width']==R['height']==16 and R['right']==x+8 and R['bottom']==y+8 and cover['canvasRect']==uncover['canvasRect']==cam['rect'],'actual native overlay exact CSS point/rect with unchanged owned canvas')
 e=[v for v in events if cover['ordinal']<v['ordinal']<uncover['ordinal']and v['stage']=='early'and v['trusted']is True and v.get('pointerId')==down['pointerId']]
 def blocked(v,phase,X,Y):
  return v['type']==phase and v['pointerType']==pointer and v['primary']is True and v['documentToken']==a['documentToken'] and v['pointOwner']==name and v['pointOwnsCanvas']is False and abs(v['x']-X)<=1 and abs(v['y']-Y)<=1
 if mode=='overlayRelease':
  blockedRows=[v for v in e if blocked(v,'pointerup',x,y)and v['id']==DESK and v['canvasCurrent']is True and v['buttons']==0];need(len(blockedRows)==1,'trusted captured source canvas release actually targets foreign visual overlay')
 else:
  blockedRows=[v for v in e if blocked(v,'pointermove',x+3,y+1)and v['id']==DESK and v['canvasCurrent']is True and v['buttons']==1]
  up=[v for v in e if blocked(v,'pointerup',x+3,y+1)and v['buttons']==0]
  if blockedRows:need(len(blockedRows)==len(up)==1 and blockedRows[0]['ordinal']<up[0]['ordinal'],'actual captured held native move physically over foreign visual overlay and matched release')
  else:
   need(pointer=='mouse','only observed native mouse release of actual canvas capture admits foreign held move')
   def same(v,phase,owner,buttons):
    return blocked(v,phase,x+3,y+1)and v['buttons']==buttons and v['id']==owner and v['currentWindow']is True and v['phase']==1 and v['targetWindow']is False and v['targetDocument']is False and v['raw']==a['raw'] and v['rawUnits']==units(a['raw']) and v['writes']==a['writes'] and v['lease']==a['lease']==lease_at(ev,v['ordinal'])
   lost=[v for v in e if same(v,'lostpointercapture',DESK,1)and v['tag']=='CANVAS'and v['canvasCurrent']is True and v['context']==cam['context']]
   leave=[v for v in e if same(v,'pointerleave',DESK,1)and v['tag']=='CANVAS'and v['canvasCurrent']is True and v['context']==cam['context']]
   move=[v for v in e if same(v,'pointermove',name,1)and v['tag']=='DIV'and v['canvasCurrent'] is None and v['context'] is None]
   release=[v for v in up if same(v,'pointerup',name,0)and v['tag']=='DIV'and v['canvasCurrent'] is None and v['context'] is None]
   need(len(leave)==len(move)==len(release)==len(up)==1 and (len(lost)==1 and nativeLeaveOnly is False or not lost and nativeLeaveOnly is True),'actual native owned capture retirement and foreign overlay mouse held move/release roster')
   v,m,u=(leave[0],move[0],release[0]);chain=[*lost,v,m,u];need(cover['ordinal']<chain[0]['ordinal'] and u['ordinal']<uncover['ordinal'] and all(r['ordinal']<t['ordinal'] and r['time']<=t['time']for r,t in zip(chain,chain[1:])) and all(type(q['eventToken'])is int and q['eventToken']>0 for q in chain)and len({q['eventToken']for q in chain})==len(chain),'actual exact native mouse capture loss or independently proven leave-only / foreign held move / release order')
   need(not any(x['type']in ('pointerdown','pointercancel','pointerup','pointermove','lostpointercapture') and x not in chain for x in e),'no alternate source gesture/action during foreign mouse overlay retirement')
   extra=[x for x in e if x['type']=='pointerleave'and x is not v];need([(x['id'],x['tag'])for x in extra]==[('SECTION','SECTION'),('DIV','DIV'),('rccs-tracer','SECTION'),('rccs','ARTICLE'),('MAIN','MAIN')]and all(v['ordinal']<x['ordinal']<m['ordinal'] and same(x,'pointerleave',x['id'],1)and x['canvasCurrent']is None and x['context']is None and type(x['eventToken'])is int and x['eventToken']>0 for x in extra)and len({x['eventToken']for x in [*chain,*extra]})==len(chain)+5 and all(x['ordinal']<y['ordinal']and x['time']<=y['time']for x,y in zip(extra,extra[1:])),'actual same-pointer ordered exact native source ancestor leaves before physically foreign held move')
   if lost:stable_camera(cam,lost[0]['camera'])
   stable_camera(cam,v['camera'])
 need(not any(a['ordinal']<v['ordinal']<z['ordinal']for v in ev['nativeHits']),'no actual source action ray under occluding foreign element')
 return True
def overlay_nonaction(q,snap,gs,transport):
 a,z=snap[q['before']],snap[q['after']];unchanged(a,z,'actual foreign physical overlay cannot append')
 cam=q['camera'];g=gs[q['geometry']];camera_check(cam,'desk');need(g['kind']=='desk'and (g['page'],g['frame'],g['loader'])==(a['page'],a['frame'],a['loader'])and g['scene']==cam['scene']and g['context']==cam['context']==a['graphics'][DESK]['context']==z['graphics'][DESK]['context'],'actual source physical overlay same native camera/scene/context')
 hit=nearest(cam,g,*q['point']);need(hit and equal_numeric(hit,q['hit']),'independent source covered ray target')
 p,d,ev=doc(transport,a);e=between(a,z,transport);dn=ptr(e,q['pointer'],DESK,*q['point'],'pointerdown');need(len(dn)==1,'actual trusted physical source down before foreign overlay')
 camera_snapshot(cam,a,ev);camera_snapshot(q['afterCamera'],z,ev);stable_camera(cam,q['afterCamera']);stable_camera(cam,dn[0]['camera'])
 source_urls={}
 for i in d['ids']:
  r=p['requests'][i];url=r['url'];path=urllib.parse.urlsplit(url).path
  if r['type']=='Script' and url==p['origin']+path and re.fullmatch(r'/_astro/(?:OrbitControls|camera-input)\.[A-Za-z0-9_-]+\.js',path):
   name=path.rsplit('/',1)[1];need(i in p['bodies'] and name in CAPTURE_SITES and (p['bodies'][i]['bytes'],p['bodies'][i]['sha256'])==CAPTURE_SITES[name][:2],'exact native pinned camera and OrbitControls compiled source body retained');source_urls[url]=name
 need(len(source_urls)==2 and {x.split('.')[0] for x in source_urls.values()}=={'OrbitControls','camera-input'},'exact actual admitted vendor and source camera-control scripts')
 nativeLeaveOnly=overlay_capture_proof(q,a,z,ev,e,dn[0],cam,source_urls)
 return overlay_owner_proof(q,a,z,ev,e,dn[0],cam,nativeLeaveOnly)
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
 elif k=='unheld':
  moves=[x for x in e if x['type']=='pointermove'and x['stage']=='early'and x['trusted']and x.get('pointerId')==d['pointerId']and x.get('buttons')==0];need(len(moves)==1 and moves[0]['id']==DESK and moves[0]['canvasCurrent']and moves[0]['ordinal']>d['ordinal']and q['afterCamera']['matrix']==cam['matrix'] and q['afterCamera']['projection']==cam['projection'],'actual genuine unheld native source camera motion refused')
 else:
  up=ptr(e,t,DESK,*q['point'],'pointerup');need(len(up)==1 and up[0]['pointerId']==d['pointerId'],'actual postdeparture matching native release')
  mid=snap[q['departed']];ev=doc(transport,a)[2];focus_departure(e,d,up[0],mid,cam,t,a,z)
  camera_snapshot(cam,a,ev);camera_snapshot(q['afterCamera'],z,ev);stable_camera(cam,q['afterCamera']);stable_camera(cam,d['camera']);stable_camera(q['afterCamera'],up[0]['camera'])
  if t!='touch':
   cursor=q['cursor'];need(type(cursor['ordinal'])is int and cursor['ordinal']<a['ordinal'] and cursor['documentToken']==a['documentToken'] and cursor['trusted']is True and cursor['type']=='pointermove'and cursor['id']==DESK and cursor['canvasCurrent']is True and cursor['pointOwnsCanvas']is True and cursor['pointerType']==t and cursor['buttons']==0 and abs(cursor['x']-d['x'])<=1 and abs(cursor['y']-d['y'])<=1 and cursor in ev['events'],'actual native host cursor alignment before held gesture')
   host=q['hostCursor'];need(host['target']==q['targets']['source']['targetId'] and type(host['x'])is int and type(host['y'])is int and abs(host['x']-cursor['screenX'])<=1 and abs(host['y']-cursor['screenY'])<=1,'actual paired OS host cursor position before held native gesture')
def native_part_change(a,z,part,events):
 need(a['documentary']['part']!=part and z['documentary']['part']==part and len(z['documentary']['partInfo'])>10,'actual distinct original documentary part label')
 e=[x for x in events if x['type']=='change'and x['stage']=='early'and x['id']=='rccs-part'];need(len(e)==1 and e[0]['tag']=='SELECT'and e[0]['trusted']is True and e[0]['selectCurrent']is True and e[0]['selectValue']==part,'exact single trusted source select change with actual value')
 return True
def action_verify(q,snap,gs,transport,expected,used):
 k=q['kind']
 if k in ('overlayRelease','overlayMove'):overlay_nonaction(q,snap,gs,transport);return
 if k in ('drag','touchCancel','focus','unheld'):nonaction_verify(q,snap,gs,transport);return
 if k=='archiveForm':
  a,z=snap[q['before']],snap[q['after']];ev=between(a,z,transport);act=q['action'];selector=q['selector'];expected={'form-seed':('#rccs-tracer-seed',['seed','S7']),'form-rule':('#rccs-tracer-rule',['rule','share']),'form-grid':('#rccs-tracer-grid button[data-sector="S6"]',['seed','S6']),'form-step':('#rccs-tracer-step',['step']),'form-reset':('#rccs-tracer-reset',['reset'])}
  need(q['name']in expected and (selector,act)==expected[q['name']],'exact planned source form control/action')
  if q['name']in ('form-seed','form-rule'):
   matches=[x for x in ev if x['type']=='change'and x['id']==selector[1:]and x['tag']=='SELECT'and x.get('selectValue')==act[1]and x.get('selectCurrent')is True and x['trusted']is True and x['stage']=='early']
  elif q['name']=='form-grid':
   matches=[x for x in ev if x['type']=='click'and x['tag']=='BUTTON'and x.get('sourceSector')==act[1]and x.get('gridSectorCurrent')is True and x['trusted']is True and x['stage']=='early']
  else:matches=[x for x in ev if x['type']=='click'and x['id']==selector[1:]and x['tag']=='BUTTON'and x['trusted']is True and x['stage']=='early']
  need(len(matches)==1 and matches[0]['raw']==a['raw'] and matches[0]['writes']==a['writes']and matches[0]['lease']==a['lease'],'actual exact trusted native form action source custody')
  bracket_write(transport,a,z,transition(state(a['raw']),act),used);return
 if k in ('part','partPrime'):
  a,z=snap[q['before']],snap[q['after']];p=q['id'];native_part_change(a,z,p,between(a,z,transport))
  unchanged(a,z,'documentary part change does not write fictional state');need(drawing_view(a)==drawing_view(z),'documentary part change preserves original triangle')
  camera_snapshot(q['camera'],z,doc(transport,z)[2]);check_preset(q['camera'],'documentary','chart'if p in('4','5','6','7','8')else'whole'if p=='3'else'exterior',expected);return
 if k=='historyPassive':
  a,z=snap[q['before']],snap[q['after']];g=gs[q['geometry']];c=q['camera'];camera_check(c,'documentary');need(g['asset']==c['asset']=='history'and g['scene']==c['scene']and g['context']==c['context']and a['documentary']['assetMode']==z['documentary']['assetMode']=='history','actual exact installed historical passive scene')
  hit=nearest(c,g,*q['point']);need(hit and equal_numeric(hit,q['hit']),'independent original installed nearest model ray');ev=between(a,z,transport);dn=ptr(ev,'mouse',DOC,*q['point'],'pointerdown');up=ptr(ev,'mouse',DOC,*q['point'],'pointerup');need(len(dn)==len(up)==1 and dn[0]['pointerId']==up[0]['pointerId']and not any(a['ordinal']<x['ordinal']<z['ordinal']for x in doc(transport,a)[2]['nativeHits']),'actual native installed tap produces no source action ray');unchanged(a,z,'installed passive no storage');need(drawing_view(a)==drawing_view(z),'installed passive no original triangle action');return
 if k=='visualCam':
  g=gs[q['geometry']];name=q['name'];view=name.split('-')[-1];kind=g['kind'];check_preset(q['camera'],kind,view,expected);return
 a,z=snap[q['before']],snap[q['after']]
 if k=='gl':
  h=snap[q['held']];u=snap[q['heldAction']];id=q['canvas'];unchanged(a,h,'held raw');unchanged(h,u,'held action');unchanged(u,z,'restored raw')
  x=a['graphics'][id];ctx=x['context'];need(h['graphics'][id]['lost']is True and u['graphics'][id]['lost']is True and z['graphics'][id]['lost']is False and all(t['graphics'][id]['context']==ctx for t in (h,u,z)),'actual one native context identity')
  ev=doc(transport,a)[2];events=between(a,z,transport);loss,res=gl_event_pair(events,id,ctx,h['ordinal'])
  iv=[r for r in ev['interventions']if a['ordinal']<r['ordinal']<z['ordinal']and r['kind']=='nativeGL'and r['id']==id]
  need([r['action']for r in iv]==['lose','restore']and all(r['context']==ctx and r['currentCanvas']is True for r in iv)and iv[0]['ordinal']<loss[0]['ordinal']<loss[1]['ordinal']<iv[1]['ordinal']<res[0]['ordinal']<res[1]['ordinal'],'exact single native loss and restore extension invocations')
  need(iv[0]['before']is False and iv[0]['after']is True and iv[1]['before']is True and iv[0]['epoch']==iv[1]['epoch'],'actual native GL extension healthy/lost prior witness')
  for r,v in zip(iv,(a,u)):
   need(r['raw']==v['raw']and r['units']==units(v['raw'])and r['writes']==v['writes']and r['lease']==lease_at(ev,r['ordinal'])==v['lease']and r['draws']==v['graphics'][id]['draws']and ((r['bound']is True and r['nativeContextSame']is True)or(q['pendingAsset']and r['bound']is False and r['nativeContextSame']is None)),'actual native GL invocation exact raw/lease/draw/context')
  for event in (*loss,*res):need(event['raw']==a['raw']and event['rawUnits']==units(a['raw'])and event['writes']==a['writes']and event['documentToken']==a['documentToken'],'actual own native GL event raw/write integrity')
  need(h['graphics'][id]['draws']==x['draws']==u['graphics'][id]['draws'],'no actual native draw during hold')
  if id==DESK:need(u['ledger']['controls']and u['ledger']['authority']=='Read only'and z['ledger']['authority']=='Exclusive writer','actual held source controls and genuine restored writer')
  else:need(u['documentary']['ready']is None and drawing_view(h)!=drawing_view(u),'original documentary drawing works while GL held')
  if q['pendingAsset']:need(z['documentary']['ready']is None and z['graphics'][id]['draws']==0 and not a['glbTiming']and not z['glbTiming']and snap['delayed-ready']['glbTiming'][0]['responseEnd']>res[1]['time'],'native GLB genuinely pending before restoration')
  else:
   restored=[r for r in ev['frames']if r['id']==id and r['context']==ctx and res[0]['ordinal']<r['ordinal']<z['ordinal']and r['kind']=='draw']
   need(z['graphics'][id]['draws']>h['graphics'][id]['draws']and restored and any(r['id']==id and r['context']==ctx and r['kind']=='clear'and res[0]['ordinal']<r['ordinal']<restored[-1]['ordinal']for r in ev['frames']),'actual current native restored clear and draw after genuine event')
 elif k=='viewport':
  ev=doc(transport,a)[2];id=q['canvas'];iv=[x for x in ev['interventions']if a['ordinal']<x['ordinal']<z['ordinal']and x['kind']=='nativeEventLayout']
  need(len(iv)==1 and iv[0]['canvas']==id and iv[0]['target']=='themeToggle'and any(x['eventToken']==iv[0]['eventToken']and x['trusted']and x['type']=='click'and x['id']=='themeToggle'for x in ev['events']),'native trusted source layout intervention before actual theme handler')
  unchanged(a,z,'layout never writes source')
  if q['name']in('collapsed','subpixel'):need(z['graphics'][id]['draws']==a['graphics'][id]['draws'],'actual native invalid backing cannot draw')
  else:
   expect=[270,300]if q['name']=='recovered'else[242,300];need(z['graphics'][id]['backing']==expect and z['graphics'][id]['badDraws']==a['graphics'][id]['badDraws']and z['graphics'][id]['draws']>a['graphics'][id]['draws'],'actual positive fractional native backing')
 elif k=='chooserCancel':
  unchanged(a,z,'native chooser cancellation no write');need(any(x['type']=='cancel'and x['trusted']and x['id']=='rccs-tracer-file'and not x.get('files')for x in between(a,z,transport)),'actual native chooser cancel and empty native FileList')
 elif k=='consent':
  need(a['ledger']['modal']and not z['ledger']['modal'],'actual native modal before and after replacement');need(any(x['type']=='click'and x['trusted']and x['id']=='rccs-tracer-accept'for x in between(a,z,transport)),'actual trusted affirmative source consent')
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
ROLE_TAGS={'h1.pageTitle':'H1','#rccs-status':'P','#rccs-result':'P','#rccs-asset':'P','#rccs-part-info':'P','#rccs-tracer-reading':'OUTPUT','#rccs-tracer-comparison':'P','#rccs-tracer-selection':'P','#rccs-tracer-authority':'STRONG','#rccs-tracer-status':'SPAN'}
def source_image_owner(q,selector):
 need(q['connected']is True and q['ownerDocument']is True,'connected current exact image native DOM owner')
 if selector in ROLE_TAGS:need(q['tag']==q['rootTag']==ROLE_TAGS[selector]and (q['id']==selector[1:]if selector.startswith('#')else'pageTitle'in q['classes']),'exact typed source role')
 elif selector in ('#'+DOC,'#'+DESK):need(q['tag']=='CANVAS'and q['id']==selector[1:],'exact source canvas owner')
 elif selector in ('#rccs-chart','#rccs-tracer-chart'):need(q['tag']=='svg'and q['id']==selector[1:],'exact current source SVG chart')
 elif selector=='.ta-io label:has(#rccs-tracer-file)':need(q['tag']=='LABEL','exact source file label')
 elif selector.startswith('article#rccs img['):need(q['tag']=='IMG'and q['photo']['owner']is True,'exact source original image owner')
 else:need(False,'unrecognized native image owner')
def exact_photo(im,row,p,d):
 import cairosvg
 q=row['detail'];f=q['photo'];m=re.fullmatch(r'article#rccs img\[src\$="(original-front|original-work)\.svg"\]',row['selector']);need(m is not None,'exact original authored SVG selector')
 path='/equipment/07-15/'+m[1]+'.svg';raw=pathlib.Path('public'+path).read_bytes();source=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=raw,output_width=760,output_height=450))).convert('RGB')
 need(f['complete']is True and f['src']==p['origin']+path and f['owner']is True and [f['width'],f['height']]==list(source.size)==[760,450]and f['fit']=='fill'and f['padding']=='0px'and f['border']=='0px','actual original authored SVG owner')
 ids=[i for i in d['ids']if p['requests'][i]['url']==f['src']and p['requests'][i]['type']=='Image'];need(len(ids)==1 and p['bodies'][ids[0]]['sha256']==SHA(raw)and p['bodies'][ids[0]]['bytes']==len(raw),'actual exact source SVG bytes')
 r=q['rect'];w,h=r['width'],r['height'];need(abs(w/h-760/450)<.015,'exact source SVG aspect');clip=row['clip'];groups=[];foreground=set()
 for i in range(12):
  for j in range(8):
   distances=[]
   for u in(.2,.5,.8):
    for v in(.2,.5,.8):
     X=int(r['x']+(i+u)*w/12)-clip[0];Y=int(r['y']+(j+v)*h/8)-clip[1];need(0<=X<im.width and 0<=Y<im.height,'source image sample enclosure');sx=min(759,max(0,int((X+clip[0]+.5-r['x'])*760/w)));sy=min(449,max(0,int((Y+clip[1]+.5-r['y'])*450/h)));pixel=im.getpixel((X,Y));ref=source.getpixel((sx,sy));err=min(color_distance(pixel,source.getpixel((x,y)))for x in range(max(0,sx-2),min(760,sx+3))for y in range(max(0,sy-2),min(450,sy+3)));distances.append(err)
     if color_distance(ref,(237,234,225))>=30 and err<=18:foreground.add((i,j))
   groups.append(sum(distances)/len(distances))
 need(sum(groups)/len(groups)<=12 and sum(d<=18 for d in groups)>=84 and len(foreground)>=6,'actual distributed independently rasterized SVG source shape support');return True
def current_frame_rect(frame,camera):
 a,b=frame['rect'],camera['rect'];x,y=frame['scroll'];u,v=camera['scroll'];need(all(math.isfinite(t)for t in (x,y,u,v)),'finite exact native scroll')
 need(equal_numeric([a['width'],a['height'],a['x']+x,a['y']+y],[b['width'],b['height'],b['x']+u,b['y']+v]),'same document-space source-owned native current viewport and CSS extent')
 return True
def matte_palette(theme):return (232,223,206)if theme=='light'else(48,47,45)
def color_distance(a,b):return max(abs(x-y)for x,y in zip(a,b))
def visual_geometry_same(g,h):
 a=copy.deepcopy(g);b=copy.deepcopy(h)
 for v in (a,b):
  v.pop('id',None)
  for m in v['meshes']:
   if m['name']=='Original detached abstract outline overlay':m.pop('texture',None)
 return a==b
def exact_pair_image(root,row,other,g,h,snap):
 a=row['detail']['camera'];b=other['detail']['camera'];theme=row['detail']['theme'];opp='dark'if theme=='light'else'light'
 need(other['name']==opp+row['name'][len(theme):]and other['selector']==row['selector']and other['kind']=='webgl'and other['detail']['theme']==opp and row['clip']==other['clip'] and row['page']==other['page'],'exact matched other-theme native source model image')
 fields=('matrix','projection','inverse','position','zoom','aspect','fov','rect','scroll','backing','scene','camera','context','rendererCanvas','kind')
 need(all(a[k]==b[k]for k in fields)and visual_geometry_same(g,h),'exact same current independent source projection and geometry across themes');need(row['detail'].get('floatingLabelBefore',None)==row['detail'].get('floatingLabelAfter',None)and other['detail'].get('floatingLabelBefore',None)==other['detail'].get('floatingLabelAfter',None),'stable paired native source label receipts')
 aa=snap[row['nativeBefore']];bb=snap[other['nativeBefore']]
 need((aa['page'],aa['loader'],aa['frame'],aa['documentToken'],aa['executionContext'],aa['raw'])==(bb['page'],bb['loader'],bb['frame'],bb['documentToken'],bb['executionContext'],bb['raw'])and aa['theme']==theme and bb['theme']==opp,'same actual source context/raw across exact other-theme model')
 return image_bytes(root,other),opp
def paired_material_support(mesh,here,there,other_theme,asset=None):
 name=mesh['name'];mat=mesh['material']
 allowed=(asset=='history'and name=='Browser_batch_·_Pale_off-white_solid_closure_plaques'and mat=='efede2')or name=='Fictional closed ring base'and mat=='373631'or name=='Closed abstract adjacency ring'and mat=='968b77'or name.startswith('Sector_')and mat in('ded0b5','f4e6be')or name.startswith('Rule_')and mat in('d6ad6a','9c8060')or name=='Advance_step'and mat in('d6ad6a','968b77')or name.startswith('Active fraction ')and mat=='d6ad6a'or name.startswith('Comparison fraction ')and mat=='647c83'or tray_label(name)is not None and mat=='ffffff'
 return allowed and color_distance(there,matte_palette(other_theme))>=12 and color_distance(here,there)<=4
def ring_edge_support(row,a,c,g,mesh,X,Y,im,other,other_theme,pair,cast=nearest):
 # Exact narrow768 dark desk overview source-ring silhouette. The
 # original source geometry and two-theme pairing are verified upstream.
 if not(row['name']=='dark-desk-overview'and row['kind']=='webgl'and row['detail']['theme']=='dark'and a['theme']=='dark'and a['client']==[753,844]and c['kind']=='desk'and other_theme=='light'and pair['name']=='light-desk-overview'and row['clip']==pair['clip']and im.size==other.size==(675,321)and (X,Y)==(int(3.5*im.width/12),int(7.5*im.height/12))==(196,200)):return False
 if not(mesh['name']=='Fictional closed ring base'and mesh['material']=='373631'and mesh['visible']is True and mesh==g['meshes'][0]):return False
 clip=row['clip'];sx=clip[0]+X+.5;sy=clip[1]+Y+.5;md=matte_palette('dark');ml=matte_palette('light')
 def owns(h):return h is not None and (h['mesh'],h['uuid'],h['name'])==(0,mesh['uuid'],mesh['name'])
 if not owns(cast(c,g,sx,sy)):return False
 bg=[];fg=[]
 for dy in (-1,0,1):
  for dx in (-1,0,1):
   if dx==dy==0:continue
   h=cast(c,g,sx+dx,sy+dy);p=im.getpixel((X+dx,Y+dy));q=other.getpixel((X+dx,Y+dy))
   if h is None and color_distance(p,md)<=1 and color_distance(q,ml)<=1:bg.append((dx,dy))
   elif owns(h)and color_distance(p,q)<=2 and color_distance(p,(43,40,31))<=2 and color_distance(q,(43,40,31))<=2 and min(color_distance(p,md),color_distance(q,ml))>=12:fg.append((p,q))
 if len(bg)<2 or len(fg)<2:return False
 dark=im.getpixel((X,Y));light=other.getpixel((X,Y))
 if not(5<=color_distance(dark,md)<12 and color_distance(light,ml)>=12):return False
 # At least two distinct matching same-owner opaque native interior
 # neighbors and two independent exterior matte neighbors. Independent
 # foreground-to-paper alpha in light theme predicts the dark pixel.
 for p,q in fg:
  similar=[(h,l)for h,l in fg if color_distance(p,h)<=2 and color_distance(q,l)<=2]
  if len(similar)<2:continue
  d=[x-y for x,y in zip(q,ml)];den=sum(v*v for v in d);alpha=sum((v-y)*w for v,y,w in zip(light,ml,d))/den
  if .2<=alpha<=.9 and max(abs(v-y-alpha*w)for v,y,w in zip(light,ml,d))<=2 and max(abs(v-y-alpha*(x-y))for v,x,y in zip(dark,p,md))<=2:return True
 return False
def overlay_texture_support(im,clip,c,g,view,theme):
 matches=[(i,m)for i,m in enumerate(g['meshes'])if m['name']=='Original detached abstract outline overlay'and m['material']=='ffffff'];need(len(matches)==1,'exact original detached outline texture plane');idx,m=matches[0];raw,supports=outline_texture(m['texture'],m['uuid'],view,theme);paper=source_color(theme,'paper');hits=set()
 for x,y in supports:
  sx,sy,z=project(c,point(m['matrix'],[((x+.5)/432-.5)*.320,(.5-(y+.5)/268)*.197,0]));X=math.floor(sx)-clip[0];Y=math.floor(sy)-clip[1]
  if 0<=X<im.width and 0<=Y<im.height and -1<z<1:
   h=nearest(c,g,sx,sy)
   if h and h['mesh']==idx:
    for dx in(-1,0,1):
     for dy in(-1,0,1):
      px,py=X+dx,Y+dy
      if 0<=px<im.width and 0<=py<im.height and color_distance(im.getpixel((px,py)),paper)>=12 and (r:=nearest(c,g,clip[0]+px+.5,clip[1]+py+.5)) and r['mesh']==idx:hits.add((px,py))
 need(len(hits)>=6,'actual projected original outline stroke texture on exact nearest mesh');return True
def floating_label_geometry(q,a,z,c,expected):
 before=q['floatingLabelBefore'];after=q['floatingLabelAfter']
 if c['kind']=='desk':
  need(before is None and after is None,'no foreign documentary floating label on detached tray')
  return None
 need(before==after and isinstance(before,dict),'exact native source label before/after same compositor')
 v=before;d=a['documentary'];need(d==z['documentary']and v['id']=='rccs-part-label'and v['tag']=='DIV'and v['owner']is True and v['parent']=='rccs-viewport'and v['canvas']==DOC and v['checked']is d['label'] and v['theme']==a['theme'],'exact source-owned native floating label, current selection and theme')
 point0=expected['labelAnchors'][d['assetMode']][d['part']];X,Y,depth=project(c,point0);r=c['rect'];nx=2*(X-r['x'])/r['width']-1;ny=1-2*(Y-r['y'])/r['height']
 visible=v['checked'] and abs(nx)<=.95 and abs(ny)<=.90 and abs(depth)<=1
 need(v['hidden']is (not visible),'exact independent original node projected label visibility')
 if not visible:need(v['display']=='none','actual hidden label cannot occlude source model');return None
 text=d['partInfo'].split(' · ',1)[0];need(v['text']==text and v['position']=='absolute'and v['pointerEvents']=='none'and v['zIndex']=='1'and v['visibility']=='visible'and v['opacity']=='1'and v['display']!='none','exact native source label text and noninteractive overlay styling')
 R=v['rect'];x,y,w,h=(R[k]for k in ('x','y','width','height'));cx,cy,CW,CH=v['viewport'];need(equal_numeric([cx,cy,CW,CH],[r[k]for k in ('x','y','width','height')]) and 0<w<=.8*CW+16 and 0<h<=.18*CH and x>=0 and y>=0 and x+w<=v['client'][0] and y+h<=v['client'][1],'exact source label bounds relative to canvas and native viewport')
 left=float(v['left'].removesuffix('px'));top=float(v['top'].removesuffix('px'))
 need(abs(cx+left-X)<=.04 and abs(cy+top-Y)<=.04 and abs(x-(X-w/2))<=.08 and abs(y-(Y-1.1*h))<=.08,'exact independently projected source GLB node anchor and label transform')
 transform=re.fullmatch(r'matrix\(([^)]+)\)',v['transform']);need(transform is not None,'exact native floating label transform')
 nums=[float(x.strip())for x in transform[1].split(',')];need(len(nums)==6 and nums[:4]==[1,0,0,1]and abs(nums[4]+w/2)<=.04 and abs(nums[5]+1.1*h)<=.04,'exact current source native label translation')
 paper,ink=paper_ink(v['theme']);border=(41,39,32)if v['theme']=='light'else(213,196,165);need(rgb(v['background'])==paper and rgb(v['border'])==border,'exact source panel and border palette for visible label')
 return (x,y,w,h)
def floating_label_check(root,row,q,a,z,c,expected):
 bounds=floating_label_geometry(q,a,z,c,expected)
 if bounds is None:return None
 v=q['floatingLabelBefore'];x,y,w,h=bounds;text=a['documentary']['partInfo'].split(' · ',1)[0];paper,ink=paper_ink(v['theme'])
 full=Image.open(root/row['full']).convert('RGB');need(full.width>=v['client'][0] and full.height==v['client'][1],'actual full native compositor label image')
 role_verify(full,v,v['theme'],[0,0,full.width,full.height],text)
 # Distributed interior source label paper must be actual pixels; the
 # foreground glyph proof is separate and cannot be replaced by a flat patch.
 pix=[full.getpixel((px,py))for py in range(math.ceil(y+1),math.floor(y+h-1))for px in range(math.ceil(x+1),math.floor(x+w-1))]
 need(pix and sum(color_distance(z,paper)<=4 for z in pix)>=len(pix)*.45,'actual source floating label panel pixels')
 return (x,y,w,h)
def label_pixel_owned(bounds,sx,sy,pixel,theme):
 if bounds is None:return False
 x,y,w,h=bounds
 if not(x<=sx<=x+w and y<=sy<=y+h):return False
 paper,ink=paper_ink(theme);border=(41,39,32)if theme=='light'else(213,196,165)
 edge=min(sx-x,x+w-sx,sy-y,y+h-sy)<=1.25
 def blend(target):
  delta=[b-a for a,b in zip(paper,target)];den=sum(x*x for x in delta);alpha=sum((v-a)*d for v,a,d in zip(pixel,paper,delta))/den
  return -.01<=alpha<=1.01 and max(abs(v-(a+alpha*d))for v,a,d in zip(pixel,paper,delta))<=2
 return any(blend(target)for target in ([ink,border]if edge else[ink]))
def image_verify(root,row,snap,transport,expected,geometry=None,geometryBefore=None,pair=None,pairGeometry=None):
 im=image_bytes(root,row);a,z=snap[row['nativeBefore']],snap[row['nativeAfter']];unchanged(a,z,'actual captured image no source write')
 need(a['page']==z['page']==row['page']and a['loader']==z['loader']and a['frame']==z['frame']and a['documentToken']==z['documentToken']and a['executionContext']==z['executionContext']and a['theme']==z['theme'] and a['ordinal']<z['ordinal'] and a['scroll']==z['scroll'] and row['originalScroll']==row['restoredScroll'],'current actual compositor document/theme and restored source scroll')
 p,d,ev=doc(transport,a)
 k=row['kind'];q=row.get('detail',{});theme=a['theme']
 if k!='table':
  source_image_owner(q,row['selector']);
  if k=='role':
   q0=q['roleBefore'];q1=q['roleAfter'];need(q0==q1 and all(q[field]==q1[field]for field in q1)and q1['platform']['frame']==a['frame']and q1['platform']['loader']==a['loader'],'exact same native role DOM owner/Range/computed font/platform before and after pixels')
   fk=role_typography(q);path='/'+FONT_PATHS[fk].removeprefix('public/');data=pathlib.Path(FONT_PATHS[fk]).read_bytes();ids=[j for j in d['ids']if p['bodies'][j]['path']==path]
   need(ids and all(p['requests'][j]['type']=='Font'and p['bodies'][j]['sha256']==SHA(data)and p['bodies'][j]['bytes']==len(data)for j in ids),'actual exact current role native canonical font byte responses')
  if k=='chart':
   path='/fonts/twentieth-century/Twentieth-Century-Bold.ttf';data=pathlib.Path('public'+path).read_bytes();ids=[j for j in d['ids']if p['bodies'][j]['path']==path];need(ids and all(p['requests'][j]['type']=='Font'and p['bodies'][j]['sha256']==SHA(data)and p['bodies'][j]['bytes']==len(data)for j in ids),'actual current source graph canonical font raw bytes')
   q0=q['chartBefore'];q1=q['chart'];need({key:v for key,v in q0.items()if key not in ('ordinal','time')}=={key:v for key,v in q1.items()if key not in ('ordinal','time')} and a['ordinal']<q0['ordinal']<q1['ordinal']<z['ordinal'] and a['time']<=q0['time']<=q1['time']<=z['time'],'actual static current native SVG geometry/character ranges before and after screenshot')

  if k=='webgl' and geometry and geometry.get('asset')=='direct':
   m=next(x for x in geometry['meshes']if x['name']=='Original detached abstract outline overlay');calls=m['texture']['calls'];paint=m['texture']['paint'];need(len(calls)==2 and a['documentToken']==paint['documentToken']==calls[0]['documentToken']==calls[1]['documentToken'] and 0<paint['ordinal']<calls[0]['ordinal']<calls[1]['ordinal']<a['ordinal'] and paint['time']<=calls[0]['time']<=calls[1]['time']<=a['time'],'actual current native original overlay background and text chronology')
   cs=read(pathlib.Path(root).parent/'scan.json');origin=p['origin']
   for call,phase in zip(calls,('chartTitle','chartFooter')):
    source_stack(call['stack'],cs,phase,'documentary',origin);site=next(x for x in cs if x['phase']==phase);need(any(p['requests'][i]['url']==origin+site['file']and p['requests'][i]['type']=='Script'and p['bodies'][i]['sha256']==site['sha256']for i in d['ids']),'actual original overlay compiled source body')
   outline_texture(m['texture'],m['uuid'],drawing_view(a),theme)
  r=q['rect'];need(q['theme']==theme and row['clip']==[max(0,math.floor(r['x'])),max(0,math.floor(r['y'])),math.ceil(r['x']+r['width']),math.ceil(r['y']+r['height'])],'exact native source owner crop enclosure')
 else:
  r=row['actual'];need(r['ownerTag']=='DIV'and 'ta-scroll'in r['ownerClass'].split()and r['ownerConnected']is True and r['ownerTable']=='rccs-tracer-record-table'and r['documentOwner']is True,'exact actual record table scroll owner')
  x,y,w,h=r['rect'];rx,ry,rw,rh=r['rowRect'];need(row['clip'][0]==max(0,math.floor(x))and row['clip'][1]==math.floor(ry)and row['clip'][2]<=math.ceil(x+w)and row['clip'][3]==math.ceil(ry+rh),'actual table tile exact owner crop enclosure')
 if k=='webgl':
  c=q['camera'];cb=q['cameraBefore'];kind=c['kind'];id=c['rendererCanvas'];camera_check(c,kind);camera_snapshot(cb,a,ev);camera_snapshot(c,z,ev);stable_camera(cb,c)
  need(not any(x['id']==id and a['ordinal']<x['ordinal']<z['ordinal']for x in ev['frames'])and cb['renderOrdinal']==c['renderOrdinal'],'static native screenshot no source draw or clear between pre/post source camera/snapshot')
  need(geometry is not None and geometryBefore is not None and geometry['id']==q['geometry']and geometryBefore['id']==q['geometryBefore']and geometry['id']!=geometryBefore['id']and {k:v for k,v in geometry.items()if k!='id'}=={k:v for k,v in geometryBefore.items()if k!='id'}and geometry['raw']==a['raw']==z['raw'] and (kind!='documentary'or geometry['drawingShape']==drawing_view(a)),'exact current pre/post native screenshot source geometry unchanged')
  need(c['context']==a['graphics'][id]['context']==z['graphics'][id]['context'],'actual source image same owned native context')
  ev=doc(transport,a)[2];frames=[x for x in ev['frames']if x['id']==id and x['kind']=='clear'and x['ordinal']<=z['ordinal']];need(frames and frames[-1]['context']==c['context']and equal_numeric(frames[-1]['color'],expected['matte'][theme],2e-7),'actual image latest native source clear/matte');draws=[x for x in ev['frames']if x['id']==id and x['kind']=='draw'and frames[-1]['ordinal']<x['ordinal']<=z['ordinal']];need(draws and draws[-1]['ordinal']==c['renderOrdinal']and draws[-1]['context']==c['context']and draws[-1]['bound']['scene']==c['scene']and draws[-1]['bound']['camera']==c['camera']and equal_numeric(draws[-1]['bound']['matrix'],c['matrix'])and equal_numeric(draws[-1]['bound']['projection'],c['projection'])and draws[-1]['actual']==c['backing']and draws[-1]['raw']==a['raw']and draws[-1]['writes']==a['writes']and draws[-1]['lease']==a['lease']and current_frame_rect(draws[-1],c),'exact latest source-owned native draw/current scene camera context viewport backing raw and lease')
  palette=(232,223,206)if theme=='light'else(48,47,45);pixels=im.getdata();matte=sum(max(abs(x-y)for x,y in zip(s,palette))<=4 for s in pixels);distinct=len({s for s in pixels});need(matte>=.02*im.width*im.height and distinct>40,'actual visible native model plus matching matte and nonflat geometry')
  need(geometry is not None and geometry['scene']==c['scene']and geometry['context']==c['context'],'actual image same independently verified source scene')
  fontPath='/fonts/twentieth-century/Twentieth-Century-Bold.ttf';fontRaw=pathlib.Path('public'+fontPath).read_bytes();fontIDs=[j for j in d['ids']if p['bodies'][j]['path']==fontPath]
  need(fontIDs and all(p['requests'][j]['type']=='Font'and p['bodies'][j]['sha256']==SHA(fontRaw)and p['bodies'][j]['bytes']==len(fontRaw)for j in fontIDs),'actual loaded immutable source texture font byte responses')
  if kind=='desk':
   tex=[m['texture']for m in geometry['meshes']if m.get('texture')is not None];need(len(tex)==13 and len({t['texture']for t in tex})==13 and sum(len(t['calls'])for t in tex)==13 and len({c['ordinal']for t in tex for c in t['calls']})==13,'exact unique source mesh texture and actual text call roster')
   cs=read(pathlib.Path(root).parent/'scan.json');site=next(x for x in cs if x['phase']=='trayLabel');need(any(p['requests'][i]['url']==p['origin']+site['file']and p['requests'][i]['type']=='Script'and p['bodies'][i]['sha256']==site['sha256']for i in d['ids']),'actual tray label painter exact same observed compiled document module body')
   for t in tex:
    paint=t['paint'];need(paint['documentToken']==a['documentToken'] and 0<paint['ordinal']<a['ordinal'] and paint['time']<=a['time'],'actual current complete native plaque paint before image')
    for call in t['calls']:
     need(call['documentToken']==a['documentToken'] and type(call['ordinal'])is int and paint['ordinal']<call['ordinal']<a['ordinal']and type(call['time'])in(int,float)and math.isfinite(call['time'])and paint['time']<=call['time']<=a['time'],'actual source texture current document and pre-image chronology');source_stack(call['stack'],cs,'trayLabel','desk',p['origin'])
   if row['name'].endswith('-plan')and a['client'][0]>=1000:need(texture_projected(im,row['clip'],c,geometry),'actual projected full desktop source label texture roster')
  elif row['name'].endswith('-chart'):need(overlay_texture_support(im,row['clip'],c,geometry,drawing_view(a),theme),'actual projected original drawing chart')

  distributed={};background=0;bgood=0;clip=row['clip'];other,other_theme=exact_pair_image(root,row,pair,geometry,pairGeometry,snap);overlay=None;near=[];label=floating_label_check(root,row,q,a,z,c,expected);covered=0
  for i in range(12):
   for j in range(12):
    X=min(im.width-1,max(0,int((i+.5)*im.width/12)));Y=min(im.height-1,max(0,int((j+.5)*im.height/12)));p=im.getpixel((X,Y));sx=X+clip[0]+.5;sy=Y+clip[1]+.5
    if label_pixel_owned(label,sx,sy,p,theme):covered+=1;continue
    hit=nearest(c,geometry,sx,sy);nonmatte=max(abs(x-y)for x,y in zip(p,palette))>=12
    if hit:
     mesh=geometry['meshes'][hit['mesh']];group=(i//4,j//4);a1,a2=distributed.get(group,(0,0));distributed[group]=(a1+1,a2+nonmatte)
     if not nonmatte:near.append((group,mesh,X,Y,p))
    else:background+=1;bgood+=not nonmatte
  need(covered<=24,'finite native source floating label cannot replace model image geometry')
  def sufficient():
   return sum(x[0]for x in distributed.values())>=8 and sum(x[1]for x in distributed.values())>=.8*sum(x[0]for x in distributed.values())and all(y>=.6*x for x,y in distributed.values()if x>=2)and bgood>=.6*background
  if not sufficient():
   for group,mesh,X,Y,p in near:
    if mesh['name']=='Original detached abstract outline overlay'and mesh['material']=='ffffff':continue
    if paired_material_support(mesh,p,other.getpixel((X,Y)),other_theme,c['asset']):
     a1,a2=distributed[group];distributed[group]=(a1,a2+1)
  if not sufficient():
   # Only the exact two-theme matte drawing plane, with actual projected
   # source ink proof, can support the remaining near-matte points.
   matches=[x for x in near if x[1]['name']=='Original detached abstract outline overlay'and x[1]['material']=='ffffff']
   if matches:
    need(overlay_texture_support(im,clip,c,geometry,drawing_view(a),theme),'exact source overlay material and texture')
    for group,mesh,X,Y,p in matches:
     a1,a2=distributed[group];distributed[group]=(a1,a2+1)
  if not sufficient():
   for group,mesh,X,Y,p in near:
    if group==(0,1)and ring_edge_support(row,a,c,geometry,mesh,X,Y,im,other,other_theme,pair):
     a1,a2=distributed[group];distributed[group]=(a1,a2+1);break
  need(sufficient(),'distributed actual model interior and exterior matte support across projected source geometry')
 elif k=='photo':
  exact_photo(im,row,p,d)
 elif k=='file':
  need(q['input']['id']=='rccs-tracer-file'and q['input']['type']=='file'and q['input']['tag']=='INPUT'and contains([q['rect'][k]for k in ('x','y','width','height')],q['input']['rect'],1),'actual complete native contained chooser image')
 return im
def verify_preassert(pre,images):
 need(pre and all(x.get('bbox')for x in pre),'complete retained preassert native source bounds')
 for image in images:
  if image['kind']=='table':
   name=image['name'].rsplit('-',1)[0];q=[x for x in pre if x['name']==name and x['page']==image['page']]
   need(len(q)==1 and q[0]['owner']['tag']=='TR','exact retained native table row preassert')
   r=q[0]['bbox'];a=image['actual']['rowRect'];need(r['y']==a[1]and r['height']==a[3]and r['y']>=0 and r['y']+r['height']<=q[0]['owner']['client'][1],'exact visible native table row preassert before tile')
  else:
   q=[x for x in pre if x['name']==image['name']and x['page']==image['page']];need(len(q)==1,'exact unique native image preassert')
   q=q[0];r=q['bbox'];o=q['owner'];a=image['detail']['rect'];need(o['owner']is True and o['id']==image['detail']['id']and o['tag']==image['detail']['tag']and r=={k:a[k]for k in ('x','y','width','height')}and o['rect']==r and r['x']>=0 and r['y']>=0 and r['x']+r['width']<=o['client'][0]and r['y']+r['height']<=o['client'][1],'actual exact original native preassert owner/rectangle before screenshot')
 return True
def compiled_graph_receipt(a,b):
 graph=read(a/'route-graph.json');need(graph==read(b/'route-graph.json') and graph['entry']==ENTRY,'exact independently rebuilt current route-rooted graph')
 files=graph['files'];reachable={ENTRY};todo=[ENTRY]
 while todo:
  parent=todo.pop()
  for e in files[parent]['edges']:
   need(e['parent']==parent and e['path']in files,'exact route graph parent edge')
   if e['path']not in reachable:reachable.add(e['path']);todo.append(e['path'])
 need(reachable==set(files),'exact finite route graph transitive closure')
 expected={p for p in files if p==ENTRY or re.search(r'\.m?js$',p)}
 raw=read(a/'raw-manifest.json');need(raw==read(b/'raw-manifest.json')and len(raw)==len(expected)==len({r['file']for r in raw}) and {r['file']for r in raw}==expected,'complete exact emitted route and ESM raw manifest')
 want={'raw/'+p.lstrip('/')for p in expected}
 for root in (a,b):
  observed={p.relative_to(root).as_posix()for p in (root/'raw').rglob('*')if p.is_file()}
  need(observed==want,'no extra/unretained route-rooted raw code path')
 own=[]
 for r in raw:
  p=r['file'];need(r['raw']=='raw/'+p.lstrip('/') and not any(x in ('','.','..')for x in p.lstrip('/').split('/')),'exact safe retained source graph path')
  body=(a/r['raw']).read_bytes();need(body==(b/r['raw']).read_bytes() and (len(body),SHA(body))==(r['bytes'],r['sha256'])==(files[p]['bytes'],files[p]['sha256']),'exact finite raw route/code bytes against independent build')
  if not p.startswith('/_astro/')or not re.search(r'\.m?js$',p):continue
  text=body.decode('utf-8')
  marker=[name for name,tokens in [('documentary',('Original detached abstract outline overlay','Original metric GLB loaded')),('desk',('Fictional closed ring base','FICTIONAL TRACER / NO VESSEL')),('state',('rccs-fictional-tracer-','rccs-fictional-tracer-report-'))]if all(t in text for t in tokens)]
  if marker:own.append({**r,'classes':marker})
 candidates=read(a/'candidate-manifest.json');need(candidates==read(b/'candidate-manifest.json') and candidates==own and candidates,'independently derived exact finite candidate classification')
 diag=read(a/'candidate-ast.json');need(diag==read(b/'candidate-ast.json') and [{k:v for k,v in d.items()if k not in ('candidates','error')}for d in diag]==candidates and all(d['error']is None and isinstance(d['candidates'],list)for d in diag),'exact separate pre-site source AST diagnostic')
 need(read(a/'retention-status.json')==read(b/'retention-status.json')=={'stage':'accepted','error':None},'strict structural scan acceptance, not diagnostic-only retention')
 return {r['file']:r for r in diag}
def compiled_receipt(root,fresh,sites):
 a=pathlib.Path(root)/'compiled';b=pathlib.Path(fresh)/'compiled';diag=compiled_graph_receipt(a,b);rows=read(a/'manifest.json');need(rows==read(b/'manifest.json'),'exact independent emitted AST diagnostic manifest')
 expected={q['file']:(q['bytes'],q['sha256'])for q in sites};need(set(expected)=={r['file']for r in rows} and len(rows)==len(expected)and set(expected)<=set(diag)and all(not diag[f]['candidates']for f in set(diag)-set(expected)),'exact separate site-bearing file roster and no diagnostic-only action ray')
 for r in rows:
  name=r['name'];need(r['candidates']==diag[r['file']]['candidates'],'exact pre-site native ray AST diagnostic retained');need(r['file']=='/_astro/'+name and '/'not in name and '..'not in name,'exact flat compiled source name');raw=(a/name).read_bytes();need(raw==(b/name).read_bytes()==(a/diag[r['file']]['raw']).read_bytes()and (len(raw),SHA(raw))==expected[r['file']]==(r['bytes'],r['sha256']),'exact actual retained compiled bytes')
  declared=[{k:v for k,v in q.items()if k not in('bytes','sha256')}for q in sites if q['file']==r['file']];need(r['accepted']==declared,'exact compiled accepted structural site roster')
  accepted=[q for q in declared if q['phase']=='ray'];need(len(r['candidates'])==len(accepted),'no extra source action ray candidate')
  for q in accepted:
   hits=[x for x in r['candidates']if x['line']==q['line']and x['column']==q['column']and x['call']==q['call']and x['recognized']is q['recursive']and x['ownerArgument']==q['owners']]
   need(len(hits)==1 and hits[0]['parent']=='CallExpression'and hits[0]['functionBytes']==q['functionBytes']and hits[0]['functionSha256']==q['functionSha256'],'exact native compiled actual ray AST/owner')
 return True
def verify(root,case,revision,independent):
 expectedPrior=json.loads('{"run":53065520924,"head":"f3f88c8edf8ecd843e5a6713a5a0bed88fb6c18b","branch":"equipment/qa-07-15-synthecon-first-4b316c","jobs":{"capture (viewport)":[164320496930,"success"],"capture (narrow_768)":[164320497161,"success"],"capture (normal)":[164320497195,"success"],"capture (integrity)":[164320497217,"success"],"capture (gl)":[164320497220,"success"],"capture (focus)":[164320497227,"success"],"capture (lifecycle)":[164320497230,"success"],"capture (narrow_390)":[164320497239,"success"],"capture (authority)":[164320497242,"success"],"capture (consent)":[164320497249,"success"],"capture (visual)":[164320497288,"success"],"capture (pointer)":[164320497346,"success"],"capture (narrow_320)":[164320497419,"success"],"strict-union":[164322695994,"failure"]},"artifacts":{"synthecon-0715-strict-union":[18372131935,466788,"sha256:bc5c4dda78d71e1f8451ba4e7ee522e3508aa5efd0dc4423773d870459ed2819"],"synthecon-0715-lifecycle":[18371787530,1052320,"sha256:115519ac4aad7b8c329c677b87c2f0988f0112dcde23310bd960d0402fe21cc3"],"synthecon-0715-normal":[18371761297,2852093,"sha256:099d22e7287146de02e11064356a1d29070dc1de07b2840f744d185df25cdc26"],"synthecon-0715-viewport":[18371572091,710211,"sha256:f56b6d2f06ea0c9eb5a868c9d45d3e6def9a67c66f79b3a018d543b878154c5a"],"synthecon-0715-integrity":[18371373291,637330,"sha256:82a7dc38e9f18a279da4759b47a0c9afb2a9c4af51ddac5035342e8b088e66cc"],"synthecon-0715-narrow_320":[18371288699,8930757,"sha256:9e2d8089b636cea6b5373ae0cc9f1bbba8524a2f9197e3efef7f0817c20fa00b"],"synthecon-0715-pointer":[18371042519,3467311,"sha256:90fb3d50f2f94faa49c0585988fa7f54302c4279cf8ff5a497b2a5f1965b3730"],"synthecon-0715-consent":[18370908686,710897,"sha256:47db80ae9493f676ce85b742917ed3502932566b4d28356f95985771f611c1b2"],"synthecon-0715-narrow_390":[18370858538,8632071,"sha256:856c7d6473020600e48f13a45da099515fcca2bb78610be9c4652796d3f47139"],"synthecon-0715-narrow_768":[18370853828,10649991,"sha256:6701c1f10d66c74fc644885faef5d595443a5087cf792dc6792e4b1f47000ac9"],"synthecon-0715-authority":[18370784064,1019520,"sha256:52edd90fdb7bdf228dbeedb2e57d921c2ffd7ddc7221d05ae80b908edbe4f4a8"],"synthecon-0715-focus":[18370739076,2084768,"sha256:8357605df0467f7e992aa35634bfb6bdee034dd32cb623626076f0ee6b8c45e2"],"synthecon-0715-gl":[18370538554,635433,"sha256:5713c7420bb1749e0ff426b94529e037a6466128dd23316f9facdf76eb1f499b"],"synthecon-0715-visual":[18370464821,15806650,"sha256:1edf56cc9a7f6bacebca1d0d3fa21cf6c2c9ac8ebd5cabb3d54b9afc448fe20f"]},"conclusion":"failure"}')
 for n in ('verified.json','strict-union.zip'):
  need((root/'prior-first'/n).read_bytes()==(independent/'prior-first'/n).read_bytes(),'exact retained first official RED history '+n)
 need(read(root/'prior-first'/'verified.json')==expectedPrior,'exact first terminal official run/head/jobs/artifact RED roster')
 rawPrior=(root/'prior-first'/'strict-union.zip').read_bytes();need((len(rawPrior),SHA(rawPrior))==(466788,'bc5c4dda78d71e1f8451ba4e7ee522e3508aa5efd0dc4423773d870459ed2819'),'exact prior first immutable official RED artifact bytes')
 import zipfile
 with zipfile.ZipFile(io.BytesIO(rawPrior))as priorZip:need(len(priorZip.namelist())==36 and priorZip.testzip()is None,'exact prior first official 36 CRC archive entries')
 expectedSecond=json.loads('{"run":53071596799,"head":"16848f0985f4ae39bc33ae8ef055aab39d5fbf99","branch":"equipment/qa-07-15-synthecon-second-4b316c","jobs":{"capture (lifecycle)":[164340139851,"success"],"capture (normal)":[164340140165,"success"],"capture (viewport)":[164340140219,"success"],"capture (authority)":[164340140221,"success"],"capture (visual)":[164340140229,"success"],"capture (consent)":[164340140249,"success"],"capture (pointer)":[164340140254,"success"],"capture (narrow_320)":[164340140303,"success"],"capture (gl)":[164340140318,"success"],"capture (integrity)":[164340140320,"success"],"capture (focus)":[164340140357,"success"],"capture (narrow_390)":[164340140362,"success"],"capture (narrow_768)":[164340140377,"success"],"strict-union":[164345100043,"failure"]},"artifacts":{"synthecon-0715-strict-union":[18375196272,933631,"sha256:6e39165734070e57a6946ad8ac54962f68b58922f068bd18a1bcda8742fa4983"],"synthecon-0715-narrow_768":[18375085043,11117392,"sha256:a35fb42cbda2e9dbb31bc7d78a8536bbf81338cc60fbc53e6461d6f31632a82e"],"synthecon-0715-narrow_390":[18375065748,9099275,"sha256:7c729818fe2e5388eb7146493c1ad187cfff2450fa5146eb549481ba983bdaee"],"synthecon-0715-integrity":[18374791612,1103855,"sha256:a77844d6fe88cb66609132ec61512dd3dab68a222dbedd62f5d09f162bd11b8a"],"synthecon-0715-pointer":[18374645620,3934263,"sha256:082554382ead1af829d1ddb7119f5383908f7e65a614da14897d4ab6f5ccb860"],"synthecon-0715-normal":[18374486506,3317045,"sha256:8772b9f0b6407ed9416534bd1e93b425de89afa2d49da2d39d7aff1eec20e180"],"synthecon-0715-authority":[18374276463,1485737,"sha256:7baf946cfd3208fa07f47418718bf794670f0144b67bc0b944e6f9161d66818b"],"synthecon-0715-narrow_320":[18374257176,9398720,"sha256:5ea38445122bedc12cb69b1f6dd6ac6b3557703472be1a242df1a27e12b8a5d7"],"synthecon-0715-lifecycle":[18374132830,1519146,"sha256:9414928a34b776633124b1baa6d3f3e1d5de0e0f84399cfa50ba421f569574f8"],"synthecon-0715-consent":[18374086440,1175855,"sha256:6bf9fe12cc7ccf1308e995d4b4fa2c28ee425c6707d5489cd32aef0a2f4fcc46"],"synthecon-0715-gl":[18373867386,1102041,"sha256:d9f3327ff10b084ee7d2ab0ac05797e0dc20b1dd1b19ff2ad8604d7eb109d99a"],"synthecon-0715-viewport":[18373683921,1175238,"sha256:ee4bba42b60441e242f39a8922ac444e472c096df168a968e74b81d2412e9e97"],"synthecon-0715-focus":[18373573311,2551450,"sha256:a962dd72ac09b32c28c76f02d8a27276abab6037dadba63319f53ed290ac4ef4"],"synthecon-0715-visual":[18373333861,16272028,"sha256:bd148f3ff7d790b2630a5a78c9593618c37b8109287472521ee8c4a03aa11bcb"]},"conclusion":"failure"}')
 for n in ('verified.json','strict-union.zip'):
  need((root/'prior-second'/n).read_bytes()==(independent/'prior-second'/n).read_bytes(),'exact retained second official RED history '+n)
 need(read(root/'prior-second'/'verified.json')==expectedSecond,'exact second terminal official run/head/jobs/artifact RED roster')
 rawSecond=(root/'prior-second'/'strict-union.zip').read_bytes();need((len(rawSecond),SHA(rawSecond))==(933631,'6e39165734070e57a6946ad8ac54962f68b58922f068bd18a1bcda8742fa4983'),'exact second immutable official RED archive bytes')
 with zipfile.ZipFile(io.BytesIO(rawSecond))as priorZip:
  need(len(priorZip.namelist())==41 and priorZip.testzip()is None and priorZip.read('union.json')==b'' and json.loads(priorZip.read('prior-first/verified.json'))==expectedPrior and priorZip.read('prior-first/strict-union.zip')==rawPrior,'exact second 41 CRC and nested first terminal RED retained evidence, no accepted aggregate')
 b=root/'browser';status=read(b/'status.json');need(status=={'case':case,'revision':revision,'error':None,'pageerrors':[]},'official native case producer status')
 expected=read(independent/'expected24.json');need(equal_numeric(read(root/'expected24.json'),expected)and equal_numeric(read(root/'expected22.json'),expected),'actual independent dual Node geometry and canonical oracle')
 need(expected['source']=={'three':'182','modelBytes':49656,'modelSha':'988dd1bf4eac0d08d4b35e8390b4ff1f08c5c5979458ba14a4c99c92cd0986ee','historyBytes':45390,'historySha':'36917455f58c8496f3093feaeac798530373778c912cdf605cacb5857fbd685e','historyRawSha':'4a6757086e732570f794b1f24969ad9f54f8aac366e184345b088bea293c91d4'},'exact pinned original and installed historical donor')
 need(len(expected['fixtures'])==208 and len({r['raw']for r in expected['fixtures']})==208,'all independent finite seed/rule/step graph states')
 for row in expected['fixtures']:
  v=state(row['raw']);r=report(v);need(row['report']==r and json.loads(row['reportText'],object_pairs_hook=unique_pairs)==r,'independent exact finite graph report')
 build=read(independent/'built-index.json');sites=read(independent/'scan.json');need(read(root/'built-index.json')==build and read(root/'graph.json')==read(independent/'graph.json')and read(root/'scan.json')==sites,'independent standard rebuilt exact emitted route/AST closure and compiled source sites')
 need(len(sites)==13 and {q['phase']+':'+q['kind']for q in sites}=={'render:desk','render:documentary','ray:desk','ray:documentary','write:desk','blob:desk','blob:documentary','chartTitle:documentary','chartFooter:documentary','trayLabel:desk','fileRead:desk','revoke:desk','revoke:documentary'},'exact native structural source call roster')
 need(read(root/'compiled'/'route-graph.json')==read(root/'graph.json') and read(independent/'compiled'/'route-graph.json')==read(independent/'graph.json'),'same raw retained and independently parsed exact route graph');compiled_receipt(root,independent,sites)
 minifier=read(root/'minifier-fixture.json');need(minifier==read(independent/'minifier-fixture.json')and minifier['version']=='0.25.12'and [(x['type'],x['raw'],x['decoded'])for x in minifier['rows']]==[('UnaryExpression','!0',True),('UnaryExpression','!1',False)]and [(r['file'],r['classes'])for r in minifier['markerMinified']]==[('client.mjs',['documentary']),('tracer-rig.mjs',['desk']),('tracer-client.mjs',['state'])] and all(type(r['bytes'])is int and r['bytes']>0 and re.fullmatch(r'[0-9a-f]{64}',r['sha256'])for r in minifier['markerMinified']) and minifier['combinedClasses']==['documentary','desk','state'] and sorted(q for r in minifier['markerMinified']for q in r['sites'])==['desk-blob','desk-fileRead','desk-ray','desk-render','desk-revoke','desk-trayLabel','desk-write','documentary-blob','documentary-chartFooter','documentary-chartTitle','documentary-ray','documentary-render','documentary-revoke'],'exact independent lock-pinned actual minifier fixture syntax and source identities')
 sourcepins=read(root/'source-pins.json');need(sourcepins==read(pathlib.Path(__file__).with_name('source-pins.json'))==read(independent/'source-pins.json')and len(sourcepins)==84,'exact source pin roster retained');pins={q['path']:q for q in sourcepins}
 for p,q in pins.items():
  raw=pathlib.Path(p).read_bytes();need(len(raw)==q['bytes']and SHA(raw)==q['sha256']and hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==q['git'],'independent raw source pin '+p)
 lineage=read(root/'lineage.json');need(lineage==read(independent/'lineage.json')and lineage['base']==BASE and lineage['baseTree']==BASE_TREE and lineage['sourceTree']==SOURCE_TREE and lineage['qa']==revision and lineage['sourceCommit']=='4b316c275932203b654c976b8804f0e799ee95d4','exact approved direct-source and first natural isolated QA lineage')
 natural=read(root/'first-natural-event.json');need(natural=={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':revision,'ref':BRANCH}and natural['created']is True and natural['forced']is False and natural['deleted']is False,'exact first natural branch event')
 for version in ('22','24'):
  tap=(root/('source'+version+'.tap')).read_text();need(re.search(r'^# tests 47$',tap,re.M)and re.search(r'^# pass 47$',tap,re.M)and re.search(r'^# fail 0$',tap,re.M)and re.search(r'^# cancelled 0$',tap,re.M)and re.search(r'^# skipped 0$',tap,re.M),'exact dual source47 TAP')
  orig=(root/('original'+version+'.tap')).read_text();need(re.search(r'^# pass 3$',orig,re.M)and re.search(r'^# fail 0$',orig,re.M),'original exact model/drawing source tests')
 transport=read(b/'transport.json');count=transport_check(transport,build,sites,case,expected['matte'],pins)
 ss=read(b/'snapshots.json');snap={q['name']:q for q in ss};need(len(ss)==len(snap)>0,'actual unique source snapshots')
 native_history(transport,ss)
 for p in transport:
  for d in p['documents']:capture_event_parents(d['evidence'])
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
  e=between(a,z,transport);selected=[x for x in e if x['type']=='change'and x['id']=='rccs-tracer-file'and x['trusted']and len(x.get('files',[]))==1];need(len(selected)==1,'exact native file selection')
  f=selected[0]['files'][0];need(f['name']==q['name']and f['size']==len(raw)and abs(f['lastModified']-q['mtimeNs']/1e6)<=2,'exact native selected file identity/bytes');unchanged(a,z,'file selection itself cannot write')
  ev=doc(transport,a)[2];reads=[x for x in ev['fileReads']if selected[0]['ordinal']<x['ordinal']<z['ordinal']and x['name']==q['name']];need(len(reads)==1 and reads[0]['documentToken']==a['documentToken']and reads[0]['size']==len(raw)and reads[0]['lastModified']==f['lastModified']and selected[0]['ordinal']<reads[0]['ordinal']<reads[0]['resolvedOrdinal']<z['ordinal']and base64.b64decode(reads[0]['base64'],validate=True)==raw and reads[0]['raw']==reads[0]['resolvedRaw']==a['raw']and reads[0]['writes']==reads[0]['resolvedWrites']==a['writes']and reads[0]['lease']==reads[0]['resolvedLease']==a['lease']==lease_at(ev,reads[0]['ordinal'])==lease_at(ev,reads[0]['resolvedOrdinal']) and reads[0]['units']==reads[0]['resolvedUnits']==units(a['raw']),'actual native File read exact bytes and current lease')
  file_custody(a,z,selected[0],reads[0],e,ev,sites,doc(transport,a)[0]['origin'])
  if q['name']=='valid-import.json':
   x=next(y for y in actions if y['kind']=='consent');before,after=snap[x['before']],snap[x['after']];need(z['ordinal']<=before['ordinal']and before['raw']==a['raw'],'exact current offered file linked to affirmative modal')
   s=state(raw.decode());s['revision']=state(before['raw'])['revision']+1;bracket_write(transport,before,after,s,used)
   ev=doc(transport,a)[2];modals=[x for x in ev['modals']if reads[0]['resolvedOrdinal']<x['ordinal']<after['ordinal']];need([x['method']for x in modals]==['showModal','close']and modals[0]['before']is False and modals[0]['after']is True and modals[1]['before']is True and modals[1]['after']is False and all(x['id']=='rccs-tracer-consent'and x['documentToken']==a['documentToken']and x['raw']==a['raw']and x['writes']==a['writes']and x['lease']==a['lease']for x in modals)and modals[0]['afterOrdinal']<before['ordinal']<modals[1]['ordinal']and all(lease_at(ev,x['ordinal'])==a['lease']for x in modals),'actual exact selected file opens current modal then native consent closes')
   need(not any(x['id']=='rccs-tracer-file'and x['type']in('change','cancel')and x['trusted']and selected[0]['ordinal']<x['ordinal']<after['ordinal']for x in ev['events']),'no later selection/cancellation invalidates current offered file')
  elif q['name'].startswith('bad-'):need(not z['ledger']['modal']and 'Import refused:'in z['ledger']['status'],'actual malformed file refusal')
 for q in downloads:
  a,z=snap[q['before']],snap[q['after']];unchanged(a,z,'native export cannot write')
  raw=(b/q['file']).read_bytes();need((len(raw),SHA(raw))==(q['bytes'],q['sha256']),'exact downloaded native file bytes')
  sel=q['selector'];kind='documentary'if sel=='#rccs-json'else'desk';s=state(a['raw'])
  if kind=='documentary':
   view=drawing_view(a);ev=doc(transport,a)[2];rev=drawing_revision(a,ev,hits_used);need(drawing_view(z)==view and drawing_revision(z,ev,hits_used)==rev,'actual drawing export stable original shape and independently replayed read revision');want=drawing(view,rev);filename='inert-outlines-01-'+view+'-area.json';want_bytes=(json.dumps(want,ensure_ascii=False,indent=2)+'\n').encode()
  elif sel=='#rccs-tracer-save':want_bytes=canonical(s).encode();filename='rccs-fictional-tracer-'+str(s['revision'])+'.json'
  else:need(sel=='#rccs-tracer-report','known exact report export');fixture=next(x for x in expected['fixtures']if state(x['raw'])==dict(s,revision=0));want_bytes=fixture['reportText'].replace('  "revision": 0,','  "revision": '+str(s['revision'])+',',1).encode();need(json.loads(want_bytes,object_pairs_hook=unique_pairs)==report(s),'independent exact report semantics and source serialization');filename='rccs-fictional-tracer-report-'+str(s['revision'])+'.json'
  need(raw==want_bytes and q['suggested']==filename,'exact native downloadable state or neutral provenance/original drawing')
  p,d,ev=doc(transport,a);blobs=[x for x in ev['blobs']if a['ordinal']<x['ordinal']<z['ordinal']and x['url']==q['url']];need(len(blobs)==1,'exact generated native Blob owner')
  blob=blobs[0];need(base64.b64decode(blob['base64'],validate=True)==raw and blob['size']==len(raw)and blob['type']=='application/json'and blob['raw']==a['raw']and blob['units']==units(a['raw'])and blob['writes']==a['writes'],'actual Blob exact body and current raw')
  source_stack(blob['stack'],sites,'blob',kind,p['origin']);blob_custody(a,z,blob,ev,kind,sites,p['origin'],raw,filename)
  if kind=='desk':need(a['ledger']['authority']=='Exclusive writer'and blob['lease']==a['lease']==lease_at(ev,blob['ordinal']),'actual source export live lease')
  need(any(x['type']=='click'and x['trusted']and x['id']==sel[1:]and x['ordinal']<blob['ordinal']for x in between(a,z,transport)),'actual trusted source export click')
 # Every native product write and native source ray consumed exactly once, including terminal prefixes.
 actualWrites={(p['id'],d['frame']['loaderId'],q['ordinal'])for p in transport for d in p['documents']for q in d['evidence']['writes']}
 actualHits={(p['id'],d['frame']['loaderId'],q['ordinal'])for p in transport for d in p['documents']for q in d['evidence']['nativeHits']}
 need(used==actualWrites and hits_used==actualHits,'exact complete terminal per-document source write/ray roster, no unbracketed native append')
 ak=Counter(q['kind']for q in actions);rn={q['name']for q in rays};images=read(b/'images.json');layout=read(b/'layout.json');roles=read(b/'roles.json');glyphs=0
 if case=='normal':
  for before,after,v,id,typ in [('normal-start','drawing-rectangle','rectangle','rccs-outline','change'),('drawing-rectangle:after','drawing-flat','flat','rccs-outline','change'),('drawing-flat:after','drawing-reset','notched','rccs-reset','click')]:
   a,z=snap[before],snap[after];need(drawing_view(z)==v and any(x['trusted']and x['type']==typ and x['id']==id for x in between(a,z,transport)),'actual exact original outline control');unchanged(a,z,'original outline no graph write')
  need(rn=={'doc-rectangle','doc-notched','doc-flat','doc-overlay','doc-passive',*['desk-sector-'+str(i)for i in range(1,9)],'desk-share','desk-step','desk-carry','desk-passive'}and ak=={'archiveForm':5,'partPrime':1,'part':9,'historyPassive':1}and {x['name']for x in actions if x['kind']=='archiveForm'}=={'form-seed','form-rule','form-grid','form-step','form-reset'}and [x['id']for x in actions if x['kind'] in('partPrime','part')]==['8',*map(str,range(9))]and len(downloads)==4,'complete actual source control roster')
 elif case=='pointer':need(rn=={*['pointer-desk-'+x for x in ('mouse','pen','touch')],*['pointer-doc-'+x for x in ('mouse','pen','touch')],*['overlay-recovery-'+x for x in ('mouse','pen','touch')],'touch-recovery'}and ak=={'drag':1,'touchCancel':1,'unheld':2,'overlayRelease':3,'overlayMove':3} and {(x['kind'],x['pointer'])for x in actions if x['kind'].startswith('overlay')}=={(k,t)for k in ('overlayRelease','overlayMove')for t in ('mouse','pen','touch')},'complete native pointer/physical overlay, drag, cancel and unheld camera/correct recovery roster')
 elif case=='focus':
  need(ak=={'focus':3}and rn=={'focus-recovery-'+x for x in ('mouse','pen','touch')},'complete native focus recovery roster');controls=read(b/'focus-controls.json');need(len(controls)==9,'actual native X11 focus control roster')
  for x in controls:need(x['window']==x['focused']and x['nativeTitle']and x['targetId'] and ((x['target']=='source'and x['source']['focused'])or(x['target']=='peer'and x['peer']['focused']and(not x['source']['focused']or x['source']['hidden']))),'native actual OS focus and Document visibility')
  a,h,z=(snap[k]for k in('hidden-theme-before','hidden-theme-held','hidden-theme-returned'));unchanged(a,h,'actual hidden theme change no tracer write');unchanged(h,z,'actual visible theme return no tracer write')
  need(a['hidden']is True and h['hidden']is True and z['hidden']is False and a['theme']=='light'and h['theme']==z['theme']=='dark'and a['graphics'][DOC]['context']==h['graphics'][DOC]['context']==z['graphics'][DOC]['context'] and a['graphics'][DOC]['draws']==h['graphics'][DOC]['draws'] and z['graphics'][DOC]['draws']>h['graphics'][DOC]['draws'],'actual native hidden theme then visible redraw on same owned document context')
  ev=doc(transport,a)[2];iv=[x for x in ev['interventions']if x['kind']=='hiddenTheme'and a['ordinal']<x['ordinal']<h['ordinal']]
  need(len(iv)==1 and iv[0]['before']=='light'and iv[0]['after']=='dark'and iv[0]['raw']==a['raw']and iv[0]['rawUnits']==units(a['raw'])and iv[0]['writes']==a['writes'],'exact isolated hidden document theme mutation')
  events=ev['events'];need(any(x['type']=='visibilitychange'and x['trusted']and x['targetDocument']and x['hidden']and x['ordinal']<a['ordinal']for x in events)and any(x['type']=='visibilitychange'and x['trusted']and x['targetDocument']and not x['hidden']and h['ordinal']<x['ordinal']<z['ordinal']for x in events),'actual trusted native hidden and visible current document events')
  frames=[x for x in ev['frames']if x['id']==DOC and h['ordinal']<x['ordinal']<z['ordinal']];need(frames and frames[-1]['kind']=='draw'and all(x['context']==a['graphics'][DOC]['context']and x['theme']=='dark'for x in frames)and any(x['kind']=='clear'for x in frames),'actual source-owned new dark clear and draw after visible return')
  driver=read(root/'focus-driver.json');need(driver['originalSHA256']=='71aab16b0912f23cb9aa3095b8072bfc6fbd6e47e4e13a7be3684b796aa1cd28'and driver['patchedSHA256']=='13b187fcf0558fb182751ada23d5864f5ba1daba7a7b5b585cfd7a7b974c63cd'and SHA((root/'focus-crPage-original.js').read_bytes())==driver['originalSHA256']and SHA((root/'focus-crPage-patched.js').read_bytes())==driver['patchedSHA256'],'exact independent focus-only driver patch')
 elif case=='authority':
  need(ak=={'authority':1}and rn=={'writer-item','exclusive-successor'},'complete native authority roster')
  a,z=snap['peer-denied-before'],snap['peer-denied-after'];unchanged(a,z,'native denied peer no write');need(z['ledger']['authority']=='Read only' and 'No exclusive lock'in z['ledger']['status'],'actual peer denial')
 elif case=='consent':
  need(ak=={'chooserCancel':1,'consent':1}and len(files)==5 and len(downloads)==2 and snap['import-reload']['raw']==snap['valid-accepted']['raw'],'complete native file/consent/reload roster')
  a,z=snap['valid-cancel.json:after'],snap['dialog-rejected'];unchanged(a,z,'native reject');need(a['ledger']['modal']and not z['ledger']['modal']and any(x['trusted']and x['type']=='click'and x['id']=='rccs-tracer-reject'for x in between(a,z,transport)),'exact actual native reject')
 elif case=='gl':need(ak=={'gl':3}and {q['name']for q in actions}=={'delayed-documentary','ledger-live','documentary-live'},'complete actual native GL roster')
 elif case=='lifecycle':need(ak=={'lifecycle':1}and rn=={'lifecycle-write','lifecycle-successor'},'complete actual native lifecycle')
 elif case=='integrity':
  a,z=snap['corrupt-start'],snap['integrity-recovered'];need(a['raw']=='wrong\x00\ud800\n'and a['writes']==z['writes']==0 and len(downloads)==1 and any(q['type']=='storage'and q['trusted']and q.get('storageLocal')and q.get('key')==KEY and q.get('oldValue')==a['raw']and q.get('newValue')==z['raw']for q in between(a,z,transport)),'actual lossless corrupt source raw/peer recovery')
  end=snap['integrity-retired'];need(end['raw']==a['raw']and end['writes']==z['writes']==0 and end['ledger']['authority']=='Read only'and end['ledger']['reading'].startswith('Last verified snapshot, not current · ')and end['ledger']['selection'].startswith('Last verified concentration · ') and end['ledger']['save']and end['ledger']['report'],'exact native later peer corruption, no fabricated current state or export')

 elif case=='viewport':need(ak=={'viewport':10}and {(q['canvas'],q['name'])for q in actions}=={(i,n)for i in(DOC,DESK)for n in ('collapsed','positive','fractional','subpixel','recovered')},'complete both-source native layout intervention cases')
 else:
  need(ak=={'visualCam':12}and len(roles)==20 and len([q for q in images if q['kind']=='webgl'])==12 and len([q for q in images if q['kind']=='chart'])==6 and len([q for q in images if q['kind']=='file'])==2 and len([q for q in images if q['kind']=='photo'])==4,'exact both-theme complete source visual roster')
  layout_checks(layout,case,snap)
  want={(theme+'-'+asset+'-'+view,'#'+id,'webgl')for theme in('light','dark')for asset,id,views in [('direct',DOC,('whole','chart')),('history',DOC,('whole','front')),('desk',DESK,('overview','plan'))]for view in views}
  for theme in ('light','dark'):
   want.update((theme+'-drawing-'+v,'#rccs-chart','chart')for v in('notched','flat'));want.add((theme+'-tracer','#rccs-tracer-chart','chart'));want.add((theme+'-file-control','.ta-io label:has(#rccs-tracer-file)','file'))
   want.update((theme+'-photo-'+v,'article#rccs img[src$="'+v+'.svg"]','photo')for v in('original-front','original-work'))
   want.update((theme+'-role-'+v.replace('#','').replace('.','-'),v,'role')for v in ROLE_TAGS)
  ordinary=[(x['name'],x['selector'],x['kind'])for x in images if x['kind']!='table'];need(len(ordinary)==len(want)and set(ordinary)==want and len({x['name']for x in images})==len(images),'exact source visual names/selectors and theme roster')
  need({(x['name'],x['selector'])for x in roles}=={(n,v)for n,v,k in want if k=='role'},'exact typed native role census')
  need(all(x['selector']=='.ta-scroll:has(#rccs-tracer-record-table)'and re.fullmatch(r'(light|dark)-table-0-\d+-\d+',x['name'])for x in images if x['kind']=='table'),'exact native table owner/name roster')
  pre=read(b/'preassert.json');verify_preassert(pre,images)
  for q in images:
   action=next((x for x in actions if x['kind']=='visualCam'and x['name']==q['name']),None);g=gs[action['geometry']]if action else None
   if action:need(action['geometry']==q['detail']['geometry']and equal_numeric(action['camera'],q['detail']['camera']),'exact actual captured model camera and geometry')
   gb=gs[q['detail']['geometryBefore']]if action else None;pair=None;pg=None
   if action:
    theme=q['detail']['theme'];opp='dark'if theme=='light'else'light';matches=[x for x in images if x['name']==opp+q['name'][len(theme):]];need(len(matches)==1,'exact counterpart model image');pair=matches[0];pg=gs[pair['detail']['geometry']]
   im=image_verify(b,q,snap,transport,expected,g,gb,pair,pg);a=snap[q['nativeBefore']];theme=a['theme'];need(q['name'].startswith(theme+'-'),'actual image theme')
   if q['kind']=='chart':
    need(a['ordinal']<q['detail']['chart']['ordinal']<snap[q['nativeAfter']]['ordinal'],'native SVG receipt between source image snapshots');glyphs+=chart_verify(im,b,q,a)
   elif q['kind']=='role':
    d,l=a['documentary'],a['ledger'];want={'h1.pageTitle':'Synthecon RCCS-4D documentary model','#rccs-status':d['status'],'#rccs-result':d['result'],'#rccs-asset':d['asset'],'#rccs-part-info':d['partInfo'],'#rccs-tracer-reading':l['reading'],'#rccs-tracer-comparison':l['comparison'],'#rccs-tracer-selection':l['selection'],'#rccs-tracer-authority':l['authority'],'#rccs-tracer-status':l['status']}[q['selector']]
    need(sum(r['name']==q['name']and r['selector']==q['selector']and r['detail']==q['detail']for r in roles)==1,'actual source role image receipt');glyphs+=role_verify(im,q['detail'],theme,q['clip'],want)
  for theme in ('light','dark'):
   subset=[q for q in images if q['kind']=='table'and q['name'].startswith(theme+'-table-0-')];need(subset,'native source table tiles');glyphs+=table_verify(b,subset,theme,state(snap[theme+'-visual-state']['raw']))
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
 import tempfile
 with tempfile.TemporaryDirectory()as tmp:
  root=pathlib.Path(tmp);a0=root/'capture';b0=root/'fresh';a0.mkdir();b0.mkdir()
  bodies={ENTRY:b'<script type="module" src="/_astro/a.js"></script>','/_astro/a.js':b'const a="Original metric GLB loaded",b="Original detached abstract outline overlay"','/_astro/helper.js':b'export const h=1'}
  rows=[{'file':f,'raw':'raw/'+f.lstrip('/'),'bytes':len(v),'sha256':SHA(v)}for f,v in sorted(bodies.items())]
  graph={'entry':ENTRY,'files':{f:{'bytes':len(v),'sha256':SHA(v),'edges':[]}for f,v in bodies.items()}};graph['files'][ENTRY]['edges']=[{'parent':ENTRY,'path':'/_astro/a.js','url':'/_astro/a.js'}];graph['files']['/_astro/a.js']['edges']=[{'parent':'/_astro/a.js','path':'/_astro/helper.js','url':'/_astro/helper.js'}]
  cand=[{**r,'classes':['documentary']}for r in rows if r['file']=='/_astro/a.js'];diag=[{**r,'candidates':[],'error':None}for r in cand]
  def store_json(r,n,v):(r/n).write_text(json.dumps(v))
  for d in (a0,b0):
   for f,v in bodies.items():p=d/('raw/'+f.lstrip('/'));p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(v)
   for n,v in [('route-graph.json',graph),('raw-manifest.json',rows),('candidate-manifest.json',cand),('candidate-ast.json',diag),('retention-status.json',{'stage':'accepted','error':None})]:store_json(d,n,v)
  pos(compiled_graph_receipt(a0,b0)=={cand[0]['file']:diag[0]},'finite native route/raw code and separate candidate graph')
  for n,value in [('raw-manifest.json',rows[:-1]),('candidate-manifest.json',[]),('candidate-ast.json',[{**diag[0],'error':'parse failed'}]),('retention-status.json',{'stage':'strict-sites','error':'failure'}),('route-graph.json',{'entry':ENTRY,'files':{ENTRY:graph['files'][ENTRY]}})]:
   old=(a0/n).read_bytes();store_json(a0,n,value);neg(lambda:compiled_graph_receipt(a0,b0),'foreign incomplete retained graph '+n);(a0/n).write_bytes(old)
  foreign=a0/'raw/_astro/foreign.js';foreign.write_bytes(b'foreign');neg(lambda:compiled_graph_receipt(a0,b0),'unreachable extra retained source');foreign.unlink()
  body=a0/'raw/_astro/a.js';old=body.read_bytes();body.write_bytes(b'bad');neg(lambda:compiled_graph_receipt(a0,b0),'altered raw emitted source');body.write_bytes(old)
 origin='http://127.0.0.1:1234';docurl=origin+ROOT;parent='/_astro/simulator.Exact.js';asset='/equipment/07-15/synthecon-rccs4d.glb'
 graph={ENTRY:{'edges':[dict(parent=ENTRY,path=parent,url=parent,kind='html-script')]},parent:{'edges':[dict(parent=parent,path=asset,url=asset,kind='explicit-loader',loaderMethod='loadAsync',callStartLine=0,callStartColumn=100,callEndLine=0,callEndColumn=145)]},asset:{}}
 req=dict(url=origin+asset,type='Fetch',initiator={'type':'script','url':origin+parent,'lineNumber':0,'columnNumber':110});live={ENTRY:{ROOT},parent:{parent},asset:{asset}}
 pos(exact_parent(req,asset,asset,origin,graph,docurl,live),'exact original native typed GLB loader')
 for typ in ('Image','Script','XHR'):neg(lambda typ=typ:exact_parent(dict(req,type=typ),asset,asset,origin,graph,docurl,live),'wrong loader type')
 for col in (99,146,999):neg(lambda col=col:exact_parent(dict(req,initiator=dict(req['initiator'],columnNumber=col)),asset,asset,origin,graph,docurl,live),'wrong loader coordinate')
 for path in ('/simulations/crystal-palace/working-models/07-15.glb.gz',):
  g=copy.deepcopy(graph);g[parent]['edges'][0].update(path=path,url=path,loaderMethod='fetch');g[path]={};q=dict(req,url=origin+path);pos(exact_parent(q,path,path,origin,g,docurl,live),'exact history gzip fetch')
  neg(lambda:exact_parent(dict(q,type='Image'),path,path,origin,g,docurl,live),'historical wrong type')
 def glrow(typ,stage,ordinal,token):return dict(id=DOC,type=typ,stage=stage,eventToken=token,trusted=True,canvasCurrent=True,context=1,tag='CANVAS',currentWindow=stage=='early',phase=1 if stage=='early'else 0,ordinal=ordinal,time=ordinal,url=docurl,targetWindow=False,targetDocument=False,defaultPrevented=typ=='webglcontextlost'and stage=='post-task',canvasLost=typ=='webglcontextlost')
 gl=[glrow('webglcontextlost','early',1,1),glrow('webglcontextlost','post-task',2,1),glrow('webglcontextrestored','early',4,2),glrow('webglcontextrestored','post-task',5,2)]
 pos(len(gl_event_pair(gl,DOC,1,3))==2,'exact early/post native context pair')
 for i in range(4):
  q=copy.deepcopy(gl);q[i]['canvasLost']=not q[i]['canvasLost'];neg(lambda q=q:gl_event_pair(q,DOC,1,3),'forged native graphics context event')
 q=copy.deepcopy(gl);q[1]['defaultPrevented']=False;neg(lambda:gl_event_pair(q,DOC,1,3),'uncanceled native loss')
 q=copy.deepcopy(gl);q[1]['eventToken']=7;neg(lambda:gl_event_pair(q,DOC,1,3),'foreign native event identity')
 down=dict(pointerId=3,ordinal=2,eventToken=4,documentToken='D');cancel=dict(type='pointercancel',stage='early',trusted=True,pointerId=3,id=DESK,tag='CANVAS',canvasCurrent=True,context=1,pointerType='touch',primary=True,phase=1,currentWindow=True,ordinal=3,eventToken=5,documentToken='D',targetWindow=False,targetDocument=False)
 pos(touch_cancel([cancel],down,1),'exact genuine native touch cancellation')
 for k,v in [('id','foreign'),('context',7),('trusted',False),('ordinal',1),('documentToken','foreign'),('canvasCurrent',False),('primary',False),('eventToken',4)]:neg(lambda k=k,v=v:touch_cancel([dict(cancel,**{k:v})],down,1),'wrong touch cancel '+k)
 f={'scroll':[0,100],'rect':{'x':2,'y':10,'width':220,'height':300}};c={'scroll':[0,130],'rect':{'x':2,'y':-20,'width':220,'height':300}};pos(current_frame_rect(f,c),'current native document-space rect across exact scroll')
 for k in ('x','y','width','height'):
  z=copy.deepcopy(c);z['rect'][k]+=1;neg(lambda z=z:current_frame_rect(f,z),'forged native source rectangle '+k)
 z=copy.deepcopy(c);z['scroll'][1]+=1;neg(lambda:current_frame_rect(f,z),'forged native source scroll')
 a={'x':2,'y':10,'width':220,'height':300};p=[{'name':'image','page':1,'bbox':a,'owner':{'id':DOC,'tag':'CANVAS','owner':True,'rect':a,'client':[320,844]}}];i=[{'name':'image','page':1,'kind':'webgl','detail':{'id':DOC,'tag':'CANVAS','rect':a}}];pos(verify_preassert(p,i),'exact source preassert bounded image')
 for attr,value in [('owner',False),('id','foreign'),('tag','DIV'),('client',[100,200])]:
  z=copy.deepcopy(p);z[0]['owner'][attr]=value;neg(lambda z=z:verify_preassert(z,i),'wrong native preassert '+attr)
 neg(lambda:verify_preassert(p+p,i),'duplicate native preassert')
 # Actual-shaped renderer scope, real perspective/inverse, clear/draw pair.
 b=dict(kind='desk',canvas=DESK,documentToken='D',currentCanvas=True,ordinal=1,time=1,context=1,scene='scene-one',camera='camera-one')
 receipt={'site':{'phase':'render','kind':'desk'},'binding':copy.deepcopy(b)}
 ev={'documentToken':'D','bindEvents':[b],'frames':[],'stats':{},'writes':[],'leaseEvents':[]}
 v=1/math.tan(math.radians(42)/2);near,far=.01,8;d=-(far+near)/(far-near);e=-2*far*near/(far-near);m=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,1,1]
 proj=[v,0,0,0,0,v,0,0,0,0,d,-1,0,0,e,0];inverse=[1/v,0,0,0,0,1/v,0,0,0,0,0,1/e,0,0,-1,d/e]
 bound=dict(scene=b['scene'],camera=b['camera'],context=1,current=True,pixelRatio=1,matrix=m,projection=proj,inverse=inverse,position=[0,0,1],zoom=1,aspect=1,fov=42)
 native=dict(id=DESK,ordinal=2,time=2,context=1,kind='clear',method='clear',frame=1,currentCanvas=True,sourceBound=True,rect=dict(x=2,y=3,width=200,height=200,right=202,bottom=203),scroll=[0,0],ratio=1,actual=[200,200],expected=[200,200],nativeLost=False,valid=True,viewport=[0,0,200,200],theme='light',color=[.1,.2,.3,1],documentToken='D',bound=bound,raw=None,rawUnits=None,writes=0,lease=None)
 ev['frames']=[native,dict(copy.deepcopy(native),ordinal=3,time=3,kind='draw',method='drawElements')];ev['stats'][DESK]=dict(draws=1,clears=1,frame=1,badDraws=0)
 matte={'light':[.1,.2,.3,1]}
 pos(frame_check(ev,matte,receipts=[receipt])[DESK]['draws']==1,'genuine actual-shaped same bound clear and draw')
 for attr,value in [('scene','foreign'),('camera','foreign'),('context',99),('matrix',[math.nan]*16),('projection',[math.nan]*16),('inverse',[True]*16),('position',[0,0,math.inf]),('aspect',2)]:
  z=copy.deepcopy(ev);z['frames'][1]['bound'][attr]=value;neg(lambda z=z:frame_check(z,matte,receipts=[receipt]),'forged source frame bound '+attr)
 z=copy.deepcopy(ev);z['bindEvents'][0]['context']=99;neg(lambda:frame_check(z,matte,receipts=[dict(receipt,binding=z['bindEvents'][0])]),'foreign native binding context')
 z=copy.deepcopy(ev);z['bindEvents'][0]['ordinal']=4;neg(lambda:frame_check(z,matte,receipts=[dict(receipt,binding=z['bindEvents'][0])]),'native scope binding after frame')
 z=copy.deepcopy(ev);z['bindEvents'][0]['time']=999;neg(lambda:frame_check(z,matte,receipts=[dict(receipt,binding=z['bindEvents'][0])]),'native scope binding future clock')
 neg(lambda:frame_check(ev,matte,receipts=[]),'missing source native CDP binding')
 neg(lambda:frame_check(ev,matte,receipts=[receipt,receipt]),'duplicate source native CDP binding')
 z=copy.deepcopy(ev);z['frames'][1]['bound']['matrix'][14]=2;z['frames'][1]['bound']['position'][2]=2;neg(lambda:frame_check(z,matte,receipts=[receipt]),'draw camera differs from native clear despite valid pose')
 # Valid camera and actual source frame with exact view and independently timed callbacks.
 for f in ev['frames']:f.update(raw=None,rawUnits=None,writes=0,lease=None)
 c=dict(bound,kind='desk',rendererCanvas=DESK,asset=None,nativeLost=False,rect=native['rect'],backing=native['actual'],scroll=[0,0],renderOrdinal=3)
 snap={'ordinal':4,'documentToken':'D','graphics':{DESK:dict(context=1,rect=native['rect'],backing=native['actual'],lost=False)},'scroll':[0,0],'raw':None,'writes':0,'lease':None}
 pos(camera_snapshot(c,snap,ev)['ordinal']==3 and stable_camera(c,copy.deepcopy(c)),'native source latest draw and snapshot matches current source')
 for attr,value in [('scene','foreign'),('camera','foreign'),('context',99),('renderOrdinal',999),('rendererCanvas',DOC),('scroll',[0,5]),('backing',[201,200])]:
  z=copy.deepcopy(c);z[attr]=value;neg(lambda z=z:camera_snapshot(z,snap,ev),'forged native ray latest camera '+attr)
 z=copy.deepcopy(c);z['rect']['x']+=1;z['rect']['right']+=1;neg(lambda:camera_snapshot(z,snap,ev),'forged ray current CSS viewport')
 for attr,value in [('raw','foreign'),('writes',1),('lease',1)]:
  z=copy.deepcopy(snap);z[attr]=value;neg(lambda z=z:camera_snapshot(c,z,ev),'forged ray snapshot '+attr)
 q={'type':'Fetch','timestamp':20,'order':1};r={'type':'Fetch','timestamp':22,'order':2};f={'time':21,'order':3,'bytes':0}
 pos(native_transport_order(q,r,f),'actual callback chronology permits independent backend finish timestamp before response notification')
 for attr,value in [('type','Image'),('type',''),('type',None),('timestamp',19),('timestamp',math.nan),('order',True),('order',1),('order',3)]:
  w=dict(r,**{attr:value});neg(lambda w=w:native_transport_order(q,w,f),'forged native response '+attr)
 neg(lambda:native_transport_order(q,r,dict(f,time=19)),'native backend finish before request')
 neg(lambda:native_transport_order(q,r,dict(f,order=2)),'native finish notification before/equal response')
 pos(native_transport_order(q,r,dict(f,bytes=123.5)),'native finite nonnegative encoded byte count')
 for bad in (-1,math.nan,math.inf,'12',None,True):neg(lambda bad=bad:native_transport_order(q,r,dict(f,bytes=bad)),'invalid native encoded finish bytes')
 neg(lambda:exact_parent(req,asset,asset,origin,graph,docurl,{ENTRY:{ROOT},asset:{asset}}),'syntax-owned module parent not received by current native document')
 neg(lambda:exact_parent(req,asset,asset,origin,graph,docurl,{ENTRY:{ROOT},parent:{parent+'?foreign=1'},asset:{asset}}),'native parent URL query mismatch')
 for bad in (math.nan,math.inf,1):
  z=copy.deepcopy(ev);z['frames'][1]['time']=bad;neg(lambda z=z:frame_check(z,matte,receipts=[receipt]),'invalid/retrograde native frame receipt time')
 for j,method in ((0,'drawElements'),(1,'clear'),(1,'foreign')):
  z=copy.deepcopy(ev);z['frames'][j]['method']=method;neg(lambda z=z:frame_check(z,matte,receipts=[receipt]),'wrong native framebuffer method')
 z=copy.deepcopy(ev);z['frames'][1]['raw']='foreign';z['frames'][1]['rawUnits']=units('foreign');neg(lambda:frame_check(z,matte,receipts=[receipt]),'source raw changed during synchronous frame')
 # Actual-shaped raw witness race: own ordinal, not equal clock, controls admission.
 E={'documentToken':'history-D','initialRaw':None,'initialUnits':None,'seedApplied':True,'timeOrigin':1000,'initialTime':1,'writes':[],'interventions':[],'frames':[],'events':[],'nativeHits':[],'leaseEvents':[],'blobs':[],'fileReads':[],'modals':[]}
 base={'documentToken':'history-D','ordinal':4,'time':2,'raw':None,'rawUnits':None,'writes':0}
 E['frames']=[dict(base,ordinal=2)]
 P=[{'id':0,'contextId':0,'documents':[{'frame':{'loaderId':'L'},'evidence':E,'terminal':base}]}]
 pos(native_history(P,[]),'native frame raw joins exact own seeded history')
 fake=canonical(dict(state(None),revision=7));z=copy.deepcopy(P);z[0]['documents'][0]['evidence']['frames'][0].update(raw=fake,rawUnits=units(fake))
 neg(lambda:native_history(z,[]),'impossible forged canonical source frame raw with no observed transition')
 z=copy.deepcopy(P);d=z[0]['documents'][0];e=d['evidence'];e['writes']=[dict(ordinal=3,startTime=2,time=2,before=None,beforeUnits=None,after=fake,afterUnits=units(fake))];d['terminal'].update(raw=fake,rawUnits=units(fake),writes=1)
 pos(native_history(z,[]),'same native timestamp own ordinal separates pre/post actual write')
 zz=copy.deepcopy(z);zz[0]['documents'][0]['evidence']['frames'][0].update(raw=fake,rawUnits=units(fake));neg(lambda:native_history(zz,[]),'own future raw cannot be read at same native clock before write ordinal')
 zz=copy.deepcopy(z);zz[0]['documents'][0]['terminal'].update(raw=None,rawUnits=None);neg(lambda:native_history(zz,[]),'old own raw cannot survive later same timestamp write ordinal')
 zz=copy.deepcopy(z);zz[0]['documents'][0]['terminal']['writes']=0;neg(lambda:native_history(zz,[]),'forged own source write-prefix observation')
 zz=copy.deepcopy(P);zz[0]['documents'][0]['evidence']['events']=[dict(base,ordinal=2,raw=fake,rawUnits=units(fake),type='pointermove')];neg(lambda:native_history(zz,[]),'forged native input event raw without history')
 # Native peer delivery can expose temporary A→B after paired driver B→A,
 # but only on exact first storage event and old lease's settle/complete.
 A=canonical(dict(state(None),revision=1,seed='S4'));B=canonical(dict(state(None),revision=2,seed='S2'));url='http://127.0.0.1:4000'+ROOT
 def witness(token,ordinal,t,raw,writes=0,**kw):return dict(documentToken=token,ordinal=ordinal,time=t,raw=raw,rawUnits=units(raw),writes=writes,**kw)
 def evdoc(token,seed,raw,t=1):
  return dict(documentToken=token,initialRaw=raw,initialUnits=units(raw),initialTime=t,timeOrigin=0,seedApplied=seed,writes=[],interventions=[],frames=[],events=[],nativeHits=[],leaseEvents=[],blobs=[],fileReads=[],modals=[])
 def lease(token,ordinal,t,raw,stage,**kw):return dict(documentToken=token,ordinal=ordinal,time=t,raw=raw,units=units(raw),writes=0,stage=stage,token=1,**kw)
 def storage(ordinal,t,raw,old,new,token,authority,lease):
  return witness('writer',ordinal,t,raw,stage='early',type='storage',id='window',trusted=True,targetWindow=True,targetDocument=False,currentWindow=True,phase=2,url=url,key=KEY,storageLocal=True,eventToken=token,oldValue=old,newValue=new,authority=authority,lease=lease,controlsDisabled=lease is None,saveDisabled=lease is None,reportDisabled=lease is None,fileDisabled=lease is None)
 writer=evdoc('writer',True,A);peer=evdoc('peer',False,A)
 writer['leaseEvents']=[lease('writer',1,2,A,'request',name=KEY,mode='exclusive',ifAvailable=True),lease('writer',2,3,A,'callback',name=KEY,mode='exclusive',granted=True),lease('writer',4,8,B,'callback-settled'),lease('writer',5,9,B,'request-complete')]
 writer['events']=[storage(3,7,B,A,B,10,'Exclusive writer',1),storage(6,10,A,B,A,11,'Read only',None)]
 def mutation(o,b,a):return dict(ordinal=o,startTime=5,time=5,before=b,beforeUnits=units(b),after=a,afterUnits=units(a),writes=0,kind='driverRaw')
 peer['interventions']=[mutation(1,A,B),mutation(2,B,A)]
 packet=[{'id':0,'contextId':0,'documents':[dict(frame={'url':url,'loaderId':'writerL'},evidence=writer,terminal=witness('writer',7,11,A))]},{'id':1,'contextId':0,'documents':[dict(frame={'url':url,'loaderId':'peerL'},evidence=peer,terminal=witness('peer',3,11,A))]}]
 pos(native_history(packet,[]),'exact stale renderer visibility only on paired trusted event and same native old exclusive lease completion')
 pos(lease_at(writer,3)==1 and lease_at(writer,7)is None,'exact native lease lifetime')
 zz=copy.deepcopy(writer);[v.update(token=-7)for v in zz['leaseEvents']];neg(lambda:lease_at(zz,999),'negative native lease token')
 zz=copy.deepcopy(writer);zz['leaseEvents'].append(dict(zz['leaseEvents'][1],ordinal=8,time=12));neg(lambda:lease_at(zz,999),'resurrected native lease after completion')
 zz=copy.deepcopy(writer);zz['leaseEvents'][1]['time']=0;neg(lambda:lease_at(zz,999),'retrograde native lease callback clock')
 for family,index,field,value in [('events',0,'trusted',False),('events',0,'currentWindow',False),('events',0,'phase',1),('events',0,'lease',99),('events',0,'rawUnits',[0]),('events',1,'eventToken',10),('events',1,'authority','Exclusive writer'),('events',1,'controlsDisabled',False),('leaseEvents',2,'token',99),('leaseEvents',3,'stage','request-error'),('leaseEvents',3,'time',11)]:
  zz=copy.deepcopy(packet);zz[0]['documents'][0]['evidence'][family][index][field]=value;neg(lambda zz=zz:native_history(zz,[]),'forged paired native ABA '+family+' '+field)
 for invalid in (None,True,-1,0,'foreign'):
  zz=copy.deepcopy(packet);zz[0]['documents'][0]['evidence']['events'][0]['eventToken']=invalid;neg(lambda zz=zz:native_history(zz,[]),'malformed exact native StorageEvent identity')
 zz=copy.deepcopy(packet);zz[0]['documents'][0]['evidence']['events'][1]['eventToken']=9;neg(lambda:native_history(zz,[]),'nonmonotonic actual StorageEvent tokens')
 zz=copy.deepcopy(packet);zz[0]['documents'][0]['evidence']['events'].reverse();neg(lambda:native_history(zz,[]),'out-of-order retained native StorageEvent receipt')
 zz=copy.deepcopy(packet);zz[0]['documents'][0]['evidence']['events'][1]['time']=6;neg(lambda:native_history(zz,[]),'nonmonotonic actual StorageEvent time')
 for t in ('storage','click'):
  zz=copy.deepcopy(packet);dup=copy.deepcopy(zz[0]['documents'][0]['evidence']['events'][0]);dup.update(type=t,ordinal=8,time=12);zz[0]['documents'][0]['evidence']['events'].append(dup);neg(lambda zz=zz:native_history(zz,[]),'duplicate native event identity including foreign type')
 zz=copy.deepcopy(packet);zz[0]['documents'][0]['evidence']['frames'].append(witness('writer',8,12,B));neg(lambda:native_history(zz,[]),'arbitrary source raw B after exact opposite event not admitted')
 zz=copy.deepcopy(packet);zz[1]['documents'][0]['evidence']['interventions'][1]['ordinal']=3;zz[1]['documents'][0]['terminal']['ordinal']=4;neg(lambda:native_history(zz,[]),'unpaired peer native ABA mutation')
 # Exact finite graph, original source outlines and modeled actual texture geometry.
 a=state(None);pos(report(a)['total']==1 and report(a)['comparisonTotal']==1,'exact initial conserved graph')
 for seed in SECTORS:
  for rule in RULES:
   for step in range(13):
    q=dict(a,seed=seed,rule=rule,step=step);r=report(state(canonical(q)));need(len(r['rows'])==8 and all(sum(v)==1 for v in r['active']+r['reference'])and len(r['active'])==step+1,'all finite independent integer graph states')
    if step<12:need(transition(q,['step'])['step']==step+1,'bounded source step')
    else:neg(lambda q=q:transition(q,['step']),'finite terminal saturation')
 pos(True,'all208 exact independently conserved graph states')
 for k,v in [('revision',True),('revision',1.5),('seed',['S1']),('seed','S9'),('rule',['carry']),('rule','foreign'),('step',True),('step',-1),('step',13),('equipment','foreign'),('schema','foreign')]:neg(lambda k=k,v=v:state(canonical(dict(a,**{k:v}))),'invalid canonical member '+k)
 for raw in [canonical(a)+' ',canonical(a).replace('"revision":0','"revision":0,"revision":0'),canonical(report(a))]:neg(lambda raw=raw:state(raw),'noncanonical source')
 for act in [['seed','bad'],['rule','bad'],['step','extra'],['unknown'],['reset','extra']]:neg(lambda act=act:transition(a,act),'unknown/typed graph action')
 for shape,area in [('rectangle',48),('notched',44),('flat',None)]:pos(drawing(shape)['area']==area,'original exact fixed outline area')
 for theme in ('light','dark'):
  view='notched';paper=source_color(theme,'paper');ink=source_color(theme,'ink');stroke=source_color(theme,'accent');im=Image.new('RGB',(432,268),paper);d=ImageDraw.Draw(im)
  vertices=[(106+27*x,219-23*y)for x,y in SHAPES[view]];fill=(156,120,83)if theme=='dark'else(164,119,72);shade=tuple(round(a+(b-a)*68/255)for a,b in zip(paper,fill));d.polygon(vertices,fill=shade);d.line(vertices+[vertices[0]],fill=stroke,width=3)
  def modeled_marker(target,x,y,color):
   for yy in range(y-4,y+4):
    for xx in range(x-4,x+4):
     n=sum((xx+(i+.5)/8-x)**2+(yy+(j+.5)/8-y)**2<=16 for i in range(8)for j in range(8))
     if n:
      old=target.getpixel((xx,yy));target.putpixel((xx,yy),tuple(round(a+(b-a)*n/64)for a,b in zip(old,color)))
  for x,y in vertices:modeled_marker(im,x,y,ink)
  calls=[]
  for text,y,weight,prefix in [('DETACHED OUTLINE READER',30,'700','bold 22px'),('44 SQUARE DRAWING UNITS',251,'400','22px')]:
   ft=ImageFont.truetype(FONT_PATHS['Twentieth Century/'+weight],22);d.text((216,y),text,font=ft,fill=ink,anchor='ms')
   calls.append(dict(text=text,x=216,y=y,maxWidth=400,align='center',baseline='alphabetic',canvas='detached-outline-texture',owner=True,color='#f0e7d5'if theme=='dark'else'#302d28',font=prefix+' Twentieth Century, Arial, sans-serif',advances=[ft.getlength(text[:k])for k in range(len(text)+1)]))
  def png(im):
   x=io.BytesIO();im.save(x,format='PNG');return'data:image/png;base64,'+base64.b64encode(x.getvalue()).decode()
  for jj,cc in enumerate(calls):
   ff=ImageFont.truetype(FONT_PATHS['Twentieth Century/'+('700'if jj==0 else'400')],22);text0=cc['text'];bb=ff.getbbox(text0,anchor='ms')
   cc.update(charMetrics=canvas_metrics(ff,text0,'ms'),wholeMetrics=dict(width=ff.getlength(text0),left=-bb[0],right=bb[2],ascent=-bb[1],descent=bb[3]),fontReady=True,fonts=[dict(family='Twentieth Century',status='loaded',weight='700')])
  for i,cc in enumerate(calls):cc.update(documentToken='D',ordinal=i+2,time=i+2,argCount=4)
  paint=dict(documentToken='D',ordinal=1,time=1,width=432,height=268,color='#302f2d'if theme=='dark'else'#e8dfce')
  texture=dict(sourceMesh='overlay',canvasOwner=True,width=432,height=268,colorSpace='srgb',png=png(im),calls=calls,paint=paint)
  pos(outline_texture(texture,'overlay',view,theme)[0].size==(432,268),'modeled exact original source texture geometry/glyphs')
  for k,v in [('sourceMesh','other'),('width',431),('canvasOwner',False),('colorSpace','linear')]:neg(lambda k=k,v=v:outline_texture(dict(texture,**{k:v}),'overlay',view,theme),'wrong source overlay identity '+k)
  q=copy.deepcopy(texture);q['calls'][1]['text']='other';neg(lambda:outline_texture(q,'overlay',view,theme),'wrong original source overlay value')
  q=copy.deepcopy(texture);erased=im.copy();ImageDraw.Draw(erased).rectangle((0,0,431,35),fill=paper);q['png']=png(erased);neg(lambda:outline_texture(q,'overlay',view,theme),'missing visible original overlay title')
  q=copy.deepcopy(texture);erased=im.copy();ImageDraw.Draw(erased).rectangle((10,45,421,228),fill=paper);q['png']=png(erased);neg(lambda:outline_texture(q,'overlay',view,theme),'missing visible original polygon')
  q=copy.deepcopy(texture);sparse=erased.copy();dr=ImageDraw.Draw(sparse);pp=[(106+27*x,219-23*y)for x,y in SHAPES[view]]
  for A,B in zip(pp,pp[1:]+pp[:1]):
   for f in (.20,.75):
    x=round(A[0]+(B[0]-A[0])*f);y=round(A[1]+(B[1]-A[1])*f);dr.rectangle((x,y,x+1,y+1),fill=stroke)
  q['png']=png(sparse);neg(lambda:outline_texture(q,'overlay',view,theme),'sparse two spots per original edge cannot substitute continuous source outline')
  # Prior exact accepted adversary: erase only positive-area native interior with all authentic stroke/markers/text retained.
  blank=im.copy()
  for yy in range(268):
   for xx in range(432):
    if blank.getpixel((xx,yy))==shade:blank.putpixel((xx,yy),paper)
  q=copy.deepcopy(texture);q['png']=png(blank);neg(lambda:outline_texture(q,'overlay',view,theme),'source positive polygon cannot be entirely unfilled')
  # Independent previous adversary, and bounded palette/core/annulus counterexamples.
  for mutation in ('all-magenta-vertices','erased-vertex','stroke-counterfeit','core-only','outer-foreign-marker-halo','foreign-stroke-halo','ink-outside-radius'):
   forged=im.copy()
   if mutation=='all-magenta-vertices':
    count=0
    for yy in range(268):
     for xx in range(432):
      if any(math.hypot(xx+.5-x,yy+.5-y)<=4.8 for x,y in vertices):forged.putpixel((xx,yy),(255,0,255));count+=1
    need(count==456,'exact independent prior native-shaped 456-pixel vertex mutation')
   elif mutation in ('erased-vertex','stroke-counterfeit','core-only'):
    x,y=vertices[0]
    for yy in range(y-4,y+4):
     for xx in range(x-4,x+4):
      r=math.hypot(xx+.5-x,yy+.5-y)
      if r<=3.95 and (mutation!='core-only'or r>3):forged.putpixel((xx,yy),stroke if mutation=='stroke-counterfeit'else paper)
   elif mutation in ('outer-foreign-marker-halo','ink-outside-radius'):
    x,y=vertices[0];forged.putpixel((x-4,y+3),(255,0,255)if mutation=='outer-foreign-marker-halo'else ink)
   else:
    x,y=vertices[0];forged.putpixel((x+17,y-3),(255,0,255))
   q=copy.deepcopy(texture);q['png']=png(forged);neg(lambda:outline_texture(q,'overlay',view,theme),'original vertex/halo '+mutation+' '+theme)
  # Exact flat and rectangle families exercise positive/no-area classification independently.
  for kind in ('rectangle','flat'):
   pts0=[(106+27*x,219-23*y)for x,y in SHAPES[kind]];rp=Image.new('RGB',(432,268),paper);dr=ImageDraw.Draw(rp)
   if kind=='rectangle':dr.polygon(pts0,fill=shade)
   dr.line(pts0+[pts0[0]],fill=stroke,width=3)
   for xx,yy in pts0:modeled_marker(rp,xx,yy,ink)
   c0=copy.deepcopy(calls);c0[1]['text']='48 SQUARE DRAWING UNITS'if kind=='rectangle'else'NO ENCLOSED REGION'
   for jj,cc in enumerate(c0):
    ff=ImageFont.truetype(FONT_PATHS['Twentieth Century/'+('700'if jj==0 else'400')],22);tt=cc['text'];bb=ff.getbbox(tt,anchor='ms');dr.text((216,cc['y']),tt,font=ff,fill=ink,anchor='ms');cc['advances']=[ff.getlength(tt[:i])for i in range(len(tt)+1)];cc['charMetrics']=canvas_metrics(ff,tt,'ms');cc['wholeMetrics']=dict(width=ff.getlength(tt),left=-bb[0],right=bb[2],ascent=-bb[1],descent=bb[3])
   tt=dict(texture,png=png(rp),calls=c0);pos(outline_texture(tt,'overlay',kind,theme)[0].size==(432,268),'modeled exact native filled or no-area source texture '+kind)

  v,rows=chart_roster('rccs-tracer-chart',{'raw':canonical(dict(a,rule='share',step=1))});bars=[x for x in rows if x['tag']=='rect'];pos(v==[0,0,320,220]and len(bars)==16 and len([x for x in bars if x['height']>0])==4 and sum(x['height']for x in bars)==280,'exact independent two-rule SVG bar roster')
 # Modeled complete chart raster and native-shaped SVG rows, not a browser claim.
 def modeled_chart(id,snap):
  theme=snap['theme'];vb,want=chart_roster(id,snap);W,H=vb[2:];scale=2;im=Image.new('RGB',(W*scale,H*scale),source_color(theme,'paper'));paint=ImageDraw.Draw(im);rr=dict(x=0,y=0,width=W*scale,height=H*scale);rows=[]
  rgbstr=lambda c:'rgb('+', '.join(map(str,c))+')'
  pos2=lambda a:tuple(v*scale for v in a)
  for j,w in enumerate(want):
   a=dict(w['attrs']);tag=w['tag'];got=dict(index=j,tag=tag,attrs=a,owner=True,rect=[0,0,0,0],box=[0,0,0,0],ctm=[scale,0,0,scale,0,0],visibility='visible',opacity='1',fill='none',stroke='none',strokeWidth='1px')
   if tag=='text':
    text=w['text'];size=16 if id=='rccs-chart'else 15;f=ImageFont.truetype(FONT_PATHS['Twentieth Century/400'],size);ff=ImageFont.truetype(FONT_PATHS['Twentieth Century/400'],size*scale);spacing=-.025*size;width=f.getlength(text)+spacing*len(text);x=float(a['x'])-(width if a.get('text-anchor')=='end'else width/2 if a.get('text-anchor')=='middle'else 0);y=float(a['y']);asc,des=f.getmetrics();chars=[]
    for k,c in enumerate(text):
     l=x+f.getlength(text[:k])+spacing*k;r=x+f.getlength(text[:k+1])+spacing*(k+1);paint.text(pos2((l,y)),c,font=ff,fill=source_color(theme,'ink'),anchor='ls');chars.append(dict(index=k,char=c,start=[l,y],end=[r,y],box=[l,y-asc,r-l,asc+des]))
    got.update(text=text,font='Twentieth Century, Arial, sans-serif',size=str(size)+'px',weight='400',letterSpacing=str(spacing)+'px',fill=rgbstr(source_color(theme,'ink')),chars=chars,box=[x,y-asc,width,asc+des],rect=[x*scale,(y-asc)*scale,width*scale,(asc+des)*scale])
   elif 'segments'in w:
    c=source_color(theme,w['color']);got['stroke']=rgbstr(c)
    for a,b in w['segments']:paint.line([pos2(a),pos2(b)],fill=c,width=2*scale if j==1 and id=='rccs-chart'else scale)
   elif tag=='circle':
    if w['point'] is None:got['visibility']='hidden'
    else:
     x,y=w['point'];c=source_color(theme,w['color']);got['fill']=rgbstr(c);paint.ellipse((scale*(x-4),scale*(y-4),scale*(x+4),scale*(y+4)),fill=c)
   else:
    x,y,width,height=w['rect'];a.update(height=str(height),y=str(y));c=source_color(theme,w['color']);got['stroke'if w['outlined']else'fill']=rgbstr(c);got['strokeWidth']='2px'if w['outlined']else'1px'
    if height>0:
     q=(scale*x,scale*y,scale*(x+width),scale*(y+height))
     if w['outlined']:paint.rectangle(q,outline=c,width=2*scale)
     else:paint.rectangle(q,fill=c)
   rows.append(got)
  detail=dict(id=id,owner=True,viewBox=vb,rect=rr,rows=rows,documentToken='D',ordinal=3,time=3,background=rgbstr(source_color(theme,'paper')),fonts=[dict(family='Twentieth Century',status='loaded',weight='400')])
  return im,dict(selector='#'+id,clip=[0,0,W*scale,H*scale],detail=dict(rect=rr,chart=detail))
 for theme in ('light','dark'):
  for id,shape in [('rccs-chart','notched'),('rccs-chart','flat'),('rccs-tracer-chart','notched')]:
   snap=dict(theme=theme,documentary={'shape':shape},raw=canonical(dict(a,rule='share',step=1)),documentToken='D',ordinal=2)
   im,row=modeled_chart(id,snap);pos(chart_verify(im,None,row,snap)>0,'modeled complete exact source SVG raster and glyph proof')
   wrong=copy.deepcopy(row);first=next(v for v in wrong['detail']['chart']['rows']if v['tag']=='text');first['letterSpacing']='0px';neg(lambda wrong=wrong:chart_verify(im,None,wrong,snap),'wrong source inherited native SVG spacing')
   wrong=copy.deepcopy(row);first=next(v for v in wrong['detail']['chart']['rows']if v['tag']=='text');first['chars'][-1]['start'][0]+=8;neg(lambda wrong=wrong:chart_verify(im,None,wrong,snap),'forged cumulative native chart glyph spacing')
   if id=='rccs-chart':
    # Exact previously accepted counterexample family: keep the actual
    # extent/end/raster and every other character, move only first O start.
    # Both themes and both original outline states yield 12 negatives.
    for dx in (4,6,8):
     wrong=copy.deepcopy(row);member=next(v for v in wrong['detail']['chart']['rows']if v['tag']=='text'and v['text']=='Original geometry / abstract units')['chars'][0];need(member['char']=='O','exact original source label member');member['start'][0]+=dx;neg(lambda wrong=wrong:chart_verify(im,None,wrong,snap),'forged first native original label O extent/start mismatch +'+str(dx))
    # Separately reject a coherent shifted native line (all extents and
    # endpoints joined) and a redistributed .9-unit advance while both
    # individual endpoints remain inside the cumulative 1-unit bound.
    wrong=copy.deepcopy(row);textRow=next(v for v in wrong['detail']['chart']['rows']if v['tag']=='text'and v['text']=='Original geometry / abstract units');
    for member in textRow['chars']:member['start'][0]+=2;member['end'][0]+=2;member['box'][0]+=2
    neg(lambda wrong=wrong:chart_verify(im,None,wrong,snap),'coherently shifted native glyph line violates fixed independent endpoint anchor')
    wrong=copy.deepcopy(row);textRow=next(v for v in wrong['detail']['chart']['rows']if v['tag']=='text'and v['text']=='Original geometry / abstract units');first,second=textRow['chars'][:2];first['end'][0]+=.9;first['box'][2]+=.9;second['start'][0]+=.9;second['box'][0]+=.9;second['box'][2]-=.9
    neg(lambda wrong=wrong:chart_verify(im,None,wrong,snap),'joined native endpoint still violates independent fixed individual advance')
   for k,v in [('owner',False),('documentToken','foreign'),('viewBox',[0,0,1,1])]:
    q=copy.deepcopy(row);q['detail']['chart'][k]=v;neg(lambda q=q:chart_verify(im,None,q,snap),'forged source SVG root '+k)
   q=copy.deepcopy(row);q['detail']['chart']['rows'][0]['ctm'][4]=99;neg(lambda:chart_verify(im,None,q,snap),'forged source SVG row projection')
   q=copy.deepcopy(row);textrow=next(r for r in q['detail']['chart']['rows']if r['tag']=='text');textrow['chars'][0]['start'][1]+=10;neg(lambda:chart_verify(im,None,q,snap),'forged native SVG glyph baseline')
   blank=Image.new('RGB',im.size,source_color(theme,'paper'));neg(lambda:chart_verify(blank,None,row,snap),'entire source chart erased despite intact receipts')
   if id=='rccs-tracer-chart':
    q=copy.deepcopy(row);bar=next(r for r in q['detail']['chart']['rows']if r['tag']=='rect'and float(r['attrs']['height'])>0);bar['attrs']['height']='1';neg(lambda:chart_verify(im,None,q,snap),'forged source fraction bar height')
    erased=im.copy();xy=(float(bar['attrs']['x'])*2,float(bar['attrs']['y'])*2,(float(bar['attrs']['x'])+12)*2,352-5);ImageDraw.Draw(erased).rectangle(xy,fill=source_color(theme,'paper'));# The exact independent chart pixels, not metadata alone, must reject erased positive bar.
    # Rebuild erased raster from exact unmodified source row instead of wrong-height adversary.
    neg(lambda:chart_verify(erased,None,row,snap),'positive source bar erased')
    sparse=im.copy();dr=ImageDraw.Draw(sparse);vb,roster=chart_roster(id,snap)
    for item in roster:
     if item['tag']=='rect'and not item['outlined']and item['height']>0:
      xx,yy,ww,hh=item['rect'];dr.rectangle((2*xx,2*yy,2*(xx+ww),2*(yy+hh)),fill=source_color(theme,'paper'))
      for frac in(.2,.5,.8):dr.point((round(2*(xx+ww/2)),round(2*(yy+hh*frac))),fill=source_color(theme,'accent'))
    neg(lambda:chart_verify(sparse,None,row,snap),'three pixels per active positive source bar cannot substitute dense filled raster')
 def modeled_plaque(name):
  w,d,lines=plaque_spec(name);W,H=js_round(w*2048),js_round(d*2048);im=Image.new('RGB',(W,H),(238,227,206));dr=ImageDraw.Draw(im);edge=max(1,js_round(H*.022));inset=max(2,js_round(H*.025))
  # Pillow centered stroke equivalent modeled exact border anchors.
  for yy in range(H):
   for xx in range(W):
    def ov(l,t,r,b):return max(0,min(xx+1,r)-max(xx,l))*max(0,min(yy+1,b)-max(yy,t))
    A=ov(inset-edge/2,inset-edge/2,W-inset+edge/2,H-inset+edge/2)-ov(inset+edge/2,inset+edge/2,W-inset-edge/2,H-inset-edge/2)
    if A>0:im.putpixel((xx,yy),tuple(round(a+(b-a)*A)for a,b in zip((238,227,206),(72,66,58))))
  def metric(font,text):
   b=pinned_ink(font,text);return dict(width=font.getlength(text),left=-b[0]if b else 0,right=b[2]if b else 0,ascent=-b[1]if b else 0,descent=b[3]if b else 0)
  def f(n):return ImageFont.truetype(FONT_PATHS['Twentieth Century/700'],n)
  def fontstr(n):return 'bold '+str(n)+'px Twentieth Century, Arial, sans-serif'
  paint=dict(ordinal=1,time=1,width=W,height=H,color='#eee3ce',documentToken='D');calls=[];ordinal=1
  for text,reg in zip(lines,plaque_regions(W,H,len(lines))):
   x,y,rw,rh=reg;cap=math.ceil(rh*2)
   for size in range(cap,0,-1):
    ft=f(size);m=metric(ft,text)
    if m['left']+m['right']<=rw and m['ascent']+m['descent']<=rh:break
   X=x+(rw+m['left']-m['right'])/2;Y=y+(rh+m['ascent']-m['descent'])/2;ms=[]
   for j in ([size]if size==cap else[size+1,size]):
    ordinal+=1;ms.append(dict(ordinal=ordinal,time=ordinal,text=text,font=fontstr(j),align='left',baseline='alphabetic',metrics=metric(f(j),text),documentToken='D'))
   ordinal+=1;dr.text((X,Y),text,font=ft,fill=(40,38,32),anchor='ls')
   calls.append(dict(ordinal=ordinal,time=ordinal,text=text,x=X,y=Y,argCount=3,color='#282620',align='left',baseline='alphabetic',canvas='detached-source-texture',owner=True,font=fontstr(size),advances=[ft.getlength(text[:j])for j in range(len(text)+1)],whole=m,measures=ms,charMetrics=[dict(char=ch,**metric(ft,ch))for ch in text],documentToken='D',fontReady=True,fonts=[dict(family='Twentieth Century',status='loaded',weight='700')]))
  enc=lambda im:'data:image/png;base64,'+base64.b64encode((lambda b:(im.save(b,format='PNG'),b.getvalue())[1])(io.BytesIO())).decode()
  return dict(sourceMesh='m1',canvasOwner=True,width=W,height=H,colorSpace='srgb',texture='tx1',png=enc(im),paint=paint,calls=calls),im,enc
 for name in ('Tray identity','Active legend','Sector identifier S1','Sector identifier S4','Sector identifier S8','Rule label carry','Rule label share','Advance step key'):
  t,im,enc=modeled_plaque(name);pos(texture_pixels(t,'m1',name).size==(t['width'],t['height']),'modeled exact dynamic source plaque native text/canvas '+name)
  for k,v in [('sourceMesh','m2'),('canvasOwner',False),('colorSpace','linear'),('width',t['width']-1)]:neg(lambda k=k,v=v:texture_pixels(dict(t,**{k:v}),'m1',name),'forged exact source texture '+k)
  for k,v in [('text','CARD-99'),('x',t['calls'][0]['x']+3),('argCount',4),('font','bold 42px Arial, sans-serif'),('documentToken','foreign')]:
   z=copy.deepcopy(t);z['calls'][0][k]=v;neg(lambda z=z:texture_pixels(z,'m1',name),'wrong native source plaque line '+k)
  z=copy.deepcopy(t);z['calls'][0]['measures'][-1]['metrics']['width']+=1;neg(lambda z=z:texture_pixels(z,'m1',name),'foreign final native fit metric')
  z=copy.deepcopy(t);c=z['calls'][0];c['measures'][0]['metrics']=dict(c['whole']);neg(lambda z=z:texture_pixels(z,'m1',name),'forged next fitting size')
  z=copy.deepcopy(t);erased=im.copy();reg=plaque_regions(t['width'],t['height'],len(t['calls']))[0];x,y,w,h=reg;ImageDraw.Draw(erased).rectangle((x,y,x+w-1,y+h-1),fill=(238,227,206));z['png']=enc(erased);neg(lambda z=z:texture_pixels(z,'m1',name),'blank source plaque line texture')
  z=copy.deepcopy(t);erased=im.copy();c=z['calls'][0];left=math.ceil(c['x']);right=math.ceil(c['x']+c['advances'][1]);top=math.floor(c['y']-c['whole']['ascent'])-2;bottom=math.ceil(c['y']+c['whole']['descent'])+2;ImageDraw.Draw(erased).rectangle((left,top,right-1,bottom-1),fill=(238,227,206));z['png']=enc(erased);neg(lambda z=z:texture_pixels(z,'m1',name),'single missing source plaque glyph')
  z=copy.deepcopy(t);foreign=im.copy();W,H=foreign.size;c=t['calls'][0];x,y,rw,rh=plaque_regions(W,H,1)[0]
  ImageDraw.Draw(foreign).rectangle((x,y,x+max(1,rw//6),y+max(1,rh//6)),fill=(255,0,255));z['png']=enc(foreign);neg(lambda z=z:texture_pixels(z,'m1',name),'whole actual plaque foreign palette pixels cannot survive source ink or paper')
  z=copy.deepcopy(t);foreign=im.copy();foreign.putpixel((max(1,js_round(H*.025)),H//3),(255,0,255));z['png']=enc(foreign);neg(lambda z=z:texture_pixels(z,'m1',name),'foreign actual native plaque border pixel')
  z=copy.deepcopy(t);tiny=im.copy();draw=ImageDraw.Draw(tiny);draw.rectangle((x,y,x+rw-1,y+rh-1),fill=(238,227,206));ft=ImageFont.truetype(FONT_PATHS['Twentieth Century/700'],12)
  for j,ch in enumerate(c['text']):draw.text((c['x']+(c['advances'][j]+c['advances'][j+1])/2,c['y']),ch,font=ft,fill=(40,38,32),anchor='ms')
  z['png']=enc(tiny);neg(lambda z=z:texture_pixels(z,'m1',name),'shrunken native plaque glyph cannot substitute actual fitted source ink')

 # Exact focus family modeled positives and original independently observed alternate failure cases.
 baseFocus=dict(documentToken='D',trusted=True,stage='early',targetWindow=False,targetDocument=False,currentWindow=True,phase=1,focused=True,hidden=False,id=DESK,pointerId=3,pointerType='mouse',primary=True,buttons=1,canvasCurrent=True,pointOwnsCanvas=True,x=50,y=50)
 down=dict(baseFocus,type='pointerdown',ordinal=2);up=dict(baseFocus,type='pointerup',ordinal=8,buttons=0);leave=dict(baseFocus,type='blur',ordinal=5,id='window',targetWindow=True,phase=2,focused=False)
 fa=dict(documentToken='D',ordinal=1);fz=dict(documentToken='D',ordinal=9);fm=dict(documentToken='D',ordinal=6,focused=False,hidden=False);fcamera=dict(rect=dict(x=0,y=0,width=100,height=100))
 pos(focus_departure([down,leave,up],down,up,fm,fcamera,'mouse',fa,fz)==leave,'genuine current isolated native focus departure')
 for changed in [dict(type='pointerdown',id='foreign',pointerId=7),dict(type='wheel'),dict(type='pointermove',pointerType='pen'),dict(type='pointermove',primary=False),dict(type='pointermove',x=math.nan),dict(type='pointermove',buttons=0),dict(type='pointercancel',id='foreign'),dict(type='pointermove',x=95)]:
  evil=dict(baseFocus,ordinal=3,**changed);neg(lambda evil=evil:focus_departure([down,evil,leave,up],down,up,fm,fcamera,'mouse',fa,fz),'alternative trusted native retirement '+str(changed))
 for k,v in [('currentWindow',False),('focused',True),('stage','post-task'),('phase',1),('targetWindow',False)]:
  evil=dict(leave,**{k:v});neg(lambda evil=evil:focus_departure([down,evil,up],down,up,fm,fcamera,'mouse',fa,fz),'forged genuine departure '+k)
 # Native file selection and generation exact source lexical call site.
 fileSites=[dict(phase='fileRead',kind='desk',file='/source.js',line=0,column=0,call='f.arrayBuffer()')]
 o='http://127.0.0.1:4000';fv=dict(documentToken='D',leaseEvents=[dict(documentToken='D',token=1,ordinal=1,time=1,stage='request',name=KEY,mode='exclusive',ifAvailable=True),dict(documentToken='D',token=1,ordinal=2,time=2,stage='callback',name=KEY,mode='exclusive',granted=True)])
 fbefore=dict(ordinal=3,lease=1,raw=None,writes=0,ledger={'authority':'Exclusive writer'});fafter=dict(ordinal=9,lease=1,raw=None,writes=0)
 click=dict(type='click',stage='early',trusted=True,id='rccs-tracer-file',tag='INPUT',fileCurrent=True,authority='Exclusive writer',lease=1,fileEpoch=1,ordinal=4)
 selected=dict(click,type='change',fileEpoch=2,ordinal=5,time=5,files=[dict(fileToken=1,type='application/json')],eventToken=5,fileSelection=5,raw=None,writes=0)
 fileRead=dict(fileToken=1,type='application/json',fileEpoch=2,resolvedEpoch=2,selection=5,resolvedSelection=5,ordinal=6,resolvedOrdinal=7,time=6,resolvedTime=7,stack='Error\n    at read ('+o+'/source.js:1:1)')
 pos(file_custody(fbefore,fafter,selected,fileRead,[click,selected],fv,fileSites,o),'exact same source current native file identity/generation')
 for k,v in [('fileToken',2),('resolvedEpoch',3),('resolvedSelection',7),('stack','forged')]:
  qq=dict(fileRead,**{k:v});neg(lambda qq=qq:file_custody(fbefore,fafter,selected,qq,[click,selected],fv,fileSites,o),'foreign native source file identity/epoch/site '+k)
 ff=dict(fbefore,lease=None,ledger={'authority':'Read only'});neg(lambda:file_custody(ff,fafter,selected,fileRead,[click,selected],fv,fileSites,o),'read-only forged native native file custody')
 bad=dict(selected,ordinal=6,type='cancel');neg(lambda:file_custody(fbefore,fafter,selected,fileRead,[click,selected,bad],fv,fileSites,o),'native file selection canceled before resolution')
 # Exact source role title cannot substitute arbitrary pinned typeface or size.
 role=dict(tag='H1',id='',viewportWidth=320,roleStyle=dict(font='Futura Book, Arial, sans-serif',size='40px',weight='400',fontStyle='normal',letterSpacing='3.2px',transform='uppercase'),platform=dict(nodeId=1,backendNodeId=2,nodeName='H1',attributes=['class','pageTitle'],frame='F',loader='L',fonts=[dict(postScriptName='FuturaCyrillicBook',isCustomFont=True,glyphCount=32)]),members=[])
 pos(role_typography(role)=='Futura Book/400','exact source canonical native H1 typography')
 for k,v in [('font','BTS Gothic, Arial, sans-serif'),('size','18px'),('weight','700'),('letterSpacing','0px')]:
  rr=copy.deepcopy(role);rr['roleStyle'][k]=v;neg(lambda rr=rr:role_typography(rr),'forged canonical source title '+k)
 rr=copy.deepcopy(role);rr['platform']['fonts'][0]['postScriptName']='Foreign';neg(lambda:role_typography(rr),'foreign actual native title platform face')
 # Scheduled native revoke may legitimately follow another canonical source mutation.
 bs=[dict(phase='blob',kind='desk',file='/source.js',line=0,column=0,call='URL.createObjectURL(b)'),dict(phase='revoke',kind='desk',file='/source.js',line=1,column=0,call='URL.revokeObjectURL(u)')]
 ba=dict(documentToken='D',ordinal=3,time=3,lease=1,raw=None,writes=0);bz=dict(documentToken='D',ordinal=7,time=7,lease=1,raw=None,writes=0)
 rawNext=canonical(dict(state(None),revision=1,seed='S4'));bEv=dict(fv,writes=[dict(ordinal=8,before=None,after=rawNext)])
 anchor=dict(documentToken='D',ordinal=5,time=5,url='blob:source',download='state.json',owner=True,raw=None,rawUnits=None,writes=0,lease=1,stack='Error\n    at click ('+o+'/source.js:1:50)')
 revoke=dict(documentToken='D',ordinal=9,time=1506,url='blob:source',raw=rawNext,rawUnits=units(rawNext),writes=1,lease=1,stack='Error\n    at later ('+o+'/source.js:2:1)')
 blob=dict(documentToken='D',ordinal=4,time=4,url='blob:source',raw=None,lease=1,writes=0,clicks=[anchor],revocations=[revoke])
 pos(blob_custody(ba,bz,blob,bEv,'desk',bs,o,b'body','state.json'),'native source delayed revoke after later legitimate write')
 for family,key,value in [('clicks','url','foreign'),('clicks','owner',False),('clicks','download','foreign.json'),('clicks','lease',None),('revocations','time',200),('revocations','stack','Error forgery'),('revocations','writes',0),('revocations','lease',None),('revocations','documentToken','foreign')]:
  qq=copy.deepcopy(blob);qq[family][0][key]=value;neg(lambda qq=qq:blob_custody(ba,bz,qq,bEv,'desk',bs,o,b'body','state.json'),'forged actual native Blob lifecycle '+family+' '+key)
 invalidSnap=dict(page=1,loader='L',frame='F',documentToken='D',raw=None,rawUnits=None,ordinal=5,writes=0,url=o+ROOT,ledger=dict(seed=None,authority='Exclusive writer'),documentary={})
 invalidTransport=[dict(id=1,documents=[dict(frame=dict(loaderId='L',id='F'),evidence=dict(documentToken='D',writes=[]))])]
 neg(lambda:verify_snap(invalidSnap,'normal',invalidTransport),'source markup absent cannot manufacture current writer or reading')
 # Old squeezed projected source ink may never claim desktop label readability; real new source ink dimensions required.
 neg(lambda:need(desktop_plaque_extent('Sector identifier S1',(3.75,2.12)),'source ink footprint'),'old crushed source label desktop extent')
 pos(desktop_plaque_extent('Sector identifier S1',(18,8))and desktop_plaque_extent('Tray identity',(180,9)),'modeled bounded source desktop label extents')
 for pt in ('mouse','pen','touch'):
  a=dict(documentToken='D',raw=None,writes=0,lease=1,ordinal=3);z=dict(a,ordinal=12)
  rect=dict(x=0,y=0,width=200,height=200,right=200,bottom=200);camera=dict(rect=rect)
  down=dict(documentToken='D',ordinal=4,pointerId=7);common=dict(documentToken='D',raw=None,rawUnits=None,writes=0,lease=1,canvas=DESK,point=[50,50],overlay='rccs-qa-physical-overlay',owner=True,canvasRect=rect)
  cover=dict(common,kind='coverPhysical',ordinal=5,before=DESK,after='rccs-qa-physical-overlay',overlayRect=dict(x=42,y=42,width=16,height=16,right=58,bottom=58))
  uncover=dict(common,kind='uncoverPhysical',ordinal=10,before='rccs-qa-physical-overlay',after=DESK)
  ee=dict(fv,interventions=[cover,uncover],nativeHits=[])
  evt=dict(ordinal=6,documentToken='D',stage='early',trusted=True,pointerId=7,pointerType=pt,primary=True,pointOwner='rccs-qa-physical-overlay',pointOwnsCanvas=False,x=50,y=50,id=DESK,canvasCurrent=True)
  rel=dict(evt,type='pointerup',buttons=0);q=dict(kind='overlayRelease',pointer=pt,point=[50,50],cover=cover,uncover=uncover)
  pos(overlay_owner_proof(q,a,z,ee,[rel],down,camera),'actual-shaped captured source physically covered release '+pt)
  for k,v in [('pointOwner',DESK),('pointOwnsCanvas',True),('trusted',False),('pointerId',8),('pointerType','foreign'),('canvasCurrent',False)]:
   bad=dict(rel,**{k:v});neg(lambda bad=bad:overlay_owner_proof(q,a,z,ee,[bad],down,camera),'forged physical overlay proof '+k)
  mv=dict(evt,type='pointermove',buttons=1,x=53,y=51);up=dict(mv,type='pointerup',buttons=0,ordinal=7,id='rccs-qa-physical-overlay',canvasCurrent=None);q=dict(q,kind='overlayMove')
  pos(overlay_owner_proof(q,a,z,ee,[mv,up],down,camera),'actual-shaped source captured covered move and release '+pt)
  neg(lambda:overlay_owner_proof(q,a,z,ee,[dict(mv,x=100),up],down,camera),'forged foreign covered move coordinates')
  neg(lambda:overlay_owner_proof(q,a,z,dict(ee,nativeHits=[dict(ordinal=8)]),[mv,up],down,camera),'actual ray/write escape under physical overlay')
 # Exact report note and independent original drawing read-revision
 # chronology (including genuine intermediate select, reset and view ray).
 pos(report(state(None))['note']=='Read-only derived report. Only canonical state is portable.','exact source report provenance literal')
 baseSnap=dict(page=1,loader='L',documentToken='D',url=o+ROOT,ordinal=20,time=20,documentary=dict(shape='flat'))
 def ctl(i,kind,id,**kw):return dict(ordinal=i,time=i,eventToken=i,stage='early',trusted=True,documentToken='D',url=o+ROOT,currentWindow=True,phase=1,targetWindow=False,targetDocument=False,type=kind,id=id,**kw)
 ce=[ctl(2,'change','rccs-outline',tag='SELECT',selectCurrent=True,selectValue='rectangle'),ctl(3,'change','rccs-outline',tag='SELECT',selectCurrent=True,selectValue='notched'),ctl(4,'change','rccs-outline',tag='SELECT',selectCurrent=True,selectValue='flat'),dict(ctl(5,'change','rccs-outline',tag='SELECT',selectCurrent=True,selectValue='rectangle'),trusted=False)]
 ev0=dict(documentToken='D',events=ce,nativeHits=[]);pos(drawing_revision(baseSnap,ev0,set())==4,'actual intermediate native select advances original revision, synthetic ignored')
 reset=ctl(6,'click','rccs-reset',tag='BUTTON',drawingResetCurrent=True);rh=[dict(kind='documentary',ordinal=8,eventOrdinal=7,time=8,documentToken='D',canvas=DOC,hit=dict(owner='view')),dict(kind='documentary',ordinal=10,eventOrdinal=9,time=10,documentToken='D',canvas=DOC,hit=dict(owner='select:rectangle')),dict(kind='documentary',ordinal=12,eventOrdinal=11,time=12,documentToken='D',canvas=DOC,hit=dict(owner=None))]
 ev1=dict(ev0,events=ce+[reset],nativeHits=rh);ss=dict(baseSnap,documentary=dict(shape='rectangle'));hits={(1,'L',r['ordinal'])for r in rh}
 pos(drawing_revision(ss,ev1,hits)==3,'trusted current reset returns to r1, independently verified owner view+select increment, passive does not')
 for k,v in [('selectCurrent',False),('tag','DIV'),('documentToken','foreign'),('url','http://foreign'),('eventToken',2),('selectValue','foreign'),('phase',2),('time',0)]:
  bad=copy.deepcopy(ev0);bad['events'][1][k]=v;neg(lambda bad=bad:drawing_revision(baseSnap,bad,set()),'forged source current drawing event '+k)
 bad=copy.deepcopy(ev1);bad['events'][-1]['drawingResetCurrent']=False;neg(lambda:drawing_revision(ss,bad,hits),'nonowner original reset')
 neg(lambda:drawing_revision(ss,ev1,hits-{(1,'L',8)}),'unverified native documentary ray cannot increment')
 bad=copy.deepcopy(ev1);bad['nativeHits'][0]['hit']['owner']='foreign';neg(lambda:drawing_revision(ss,bad,hits),'foreign native documentary ray action')
 neg(lambda:drawing_revision(baseSnap,ev1,hits),'independent actual documentary shape mismatch')
 # Exact inherited source typography, not arbitrary tracking.
 ordinary=dict(tag='P',id='rccs-status',viewportWidth=320,roleStyle=dict(font='TeX Gyre Schola, serif',size='20px',weight='400',fontStyle='normal',letterSpacing='-0.5px',transform='none'),platform=dict(nodeId=1,backendNodeId=2,nodeName='P',attributes=['id','rccs-status'],frame='F',loader='L',fonts=[dict(postScriptName='TeXGyreSchola-Regular',isCustomFont=True,glyphCount=30)]),members=[])
 pos(role_typography(ordinary)=='TeX Gyre Schola/400','exact inherited narrow source negative tracking')
 for badspacing in ('normal','0px','0.5px','-1px'):
  bad=copy.deepcopy(ordinary);bad['roleStyle']['letterSpacing']=badspacing;neg(lambda bad=bad:role_typography(bad),'wrong source inherited role spacing')
 # Mouse-only genuine pre-move canvas capture retirement and source
 # ancestor leaves followed by actual foreign overlay held move/release.
 camera=dict(rect=rect,kind='desk',scene='S',camera='C',context=1,rendererCanvas=DESK,asset=None,backing=[200,200],scroll=[0,0],pixelRatio=1,matrix=[1],projection=[1],inverse=[1],position=[1],zoom=1,aspect=1,fov=40)
 a=dict(documentToken='D',raw=None,writes=0,lease=1,ordinal=3);z=dict(a,ordinal=30);dc=dict(documentToken='D',ordinal=4,pointerId=7);cover=dict(common,kind='coverPhysical',ordinal=5,before=DESK,after='rccs-qa-physical-overlay',overlayRect=dict(x=42,y=42,width=16,height=16,right=58,bottom=58));uncover=dict(common,kind='uncoverPhysical',ordinal=20,before='rccs-qa-physical-overlay',after=DESK);ee=dict(fv,interventions=[cover,uncover],nativeHits=[])
 q=dict(kind='overlayMove',pointer='mouse',point=[50,50],cover=cover,uncover=uncover)
 ebase=dict(documentToken='D',stage='early',trusted=True,pointerId=7,pointerType='mouse',primary=True,pointOwner='rccs-qa-physical-overlay',pointOwnsCanvas=False,x=53,y=51,buttons=1,currentWindow=True,phase=1,targetWindow=False,targetDocument=False,raw=None,rawUnits=None,writes=0,lease=1)
 def oe(i,kind,id,tag,**kw):return dict(ebase,ordinal=i,time=i,eventToken=i,type=kind,id=id,tag=tag,**kw)
 ee0=[oe(6,'lostpointercapture',DESK,'CANVAS',canvasCurrent=True,context=1,camera=camera),oe(7,'pointerleave',DESK,'CANVAS',canvasCurrent=True,context=1,camera=camera)]
 for j,(id,tag)in enumerate([('SECTION','SECTION'),('DIV','DIV'),('rccs-tracer','SECTION'),('rccs','ARTICLE'),('MAIN','MAIN')],8):ee0.append(oe(j,'pointerleave',id,tag,canvasCurrent=None,context=None))
 ee0.append(oe(13,'pointermove','rccs-qa-physical-overlay','DIV',canvasCurrent=None,context=None));ee0.append(dict(oe(14,'pointerup','rccs-qa-physical-overlay','DIV',canvasCurrent=None,context=None),buttons=0))
 pos(overlay_owner_proof(q,a,z,ee,ee0,dc,camera),'actual-shaped native mouse capture retirement then exact foreign overlay held move/release')
 for index,key,val in [(0,'trusted',False),(0,'context',2),(1,'ordinal',15),(1,'canvasCurrent',False),(4,'id','foreign'),(7,'pointerId',9),(7,'raw','foreign'),(7,'pointOwnsCanvas',True),(8,'buttons',1),(8,'eventToken',13)]:
  bad=copy.deepcopy(ee0);bad[index][key]=val;neg(lambda bad=bad:overlay_owner_proof(q,a,z,ee,bad,dc,camera),'forged retired foreign mouse overlay lineage '+key)
 neg(lambda:overlay_owner_proof(dict(q,pointer='pen'),a,z,ee,[dict(v,pointerType='pen')for v in ee0],dc,camera),'foreign retired move cannot substitute pen captured path')
 # Native capture proof is a separate current API observation, not a
 # synthesized explanation of the previous official leave-only capture.
 def modeled_overlay(path='leave',pt='mouse',mode='move',capture_at_leave=False,got=False):
  cam=camera;name='rccs-qa-physical-overlay';n=2
  urls={o+'/_astro/'+path:path for path in CAPTURE_SITES}
  def tick():
   nonlocal n
   n+=1;return n
  a=dict(documentToken='D',raw=None,writes=0,lease=1,ordinal=tick(),time=n,ledger=dict(authority='Exclusive writer'))
  events=[];calls=[];obs=[];checks=[];inter=[]
  def event(kind,id=DESK,tag='CANVAS',held=1,cap=False,physical=False,x=53,y=51):
   nonlocal down
   ordinal=tick();v=dict(documentToken='D',ordinal=ordinal,time=ordinal,eventToken=ordinal,stage='early',trusted=True,pointerId=7,pointerType=pt,primary=True,type=kind,id=id,tag=tag,button=0 if kind in('pointerdown','pointerup')else-1,buttons=held,currentWindow=True,phase=1,targetWindow=False,targetDocument=False,context=1 if id==DESK else None,canvasCurrent=True if id==DESK else None,pointOwner=DESK if physical else name,pointOwnsCanvas=physical,x=x,y=y,camera=cam,raw=None,rawUnits=None,writes=0,lease=1)
   if kind=='pointerdown':down=v
   v['pointerCapture']=cs(cap);events.append(v);return v
  def cs(cap):
   ordinal=tick();return dict(ordinal=ordinal,time=ordinal,documentToken='D',canvas=DESK,canvasToken=1,currentCanvas=True,context=1,pointerId=7,pointerType=pt,gestureToken=down['eventToken'],downOrdinal=down['ordinal'],sameGesture=True,captured=cap,captureError=None,raw=None,rawUnits=None,writes=0,lease=1)
  def call(method,v,before,after):
   ordinal=tick();row=dict(ordinal=ordinal,time=ordinal,method=method,documentToken='D',argCount=1,dispatch=dict(eventToken=v['eventToken'],eventType=v['type'],trusted=True,pointerId=7,target=v['id'],current=DESK if v['type'] in ('pointerdown','pointerleave','lostpointercapture')else'document',phase=2 if v['type']in('pointerdown','pointerleave','lostpointercapture')else 3),stack='Error\n    at call ('+next(url for url,path in urls.items()if path.startswith('OrbitControls.'if method=='setPointerCapture'else'camera-input.'))+( ':1:15352)'if method=='setPointerCapture'else':1:4645)'),before=cs(before),returned=True,returnType='undefined',after=cs(after));calls.append(row);return row
  def coverrow(isCover,before,after):
   s1=cs(before);s2=cs(after);ordinal=tick();v=dict(common,kind='coverPhysical'if isCover else'uncoverPhysical',ordinal=ordinal,time=ordinal,before=DESK if isCover else name,after=name if isCover else DESK,captureBefore=s1,captureAfter=s2)
   if isCover:v['overlayRect']=dict(x=42,y=42,width=16,height=16,right=58,bottom=58)
   inter.append(v);return v
  def observe(kind,v):
   row=dict(kind=kind,eventToken=v['eventToken'],eventOrdinal=v['ordinal'],eventType=v['type'],state=cs(False));obs.append(row)
   if kind=='driver-checkpoint':checks.append(row)
  down=None;down=event('pointerdown',physical=True,x=50,y=50)
  initially=path!='leave' or capture_at_leave or got
  call('setPointerCapture',down,False,initially);cover=coverrow(True,initially,initially)
  retired=[]
  if path in ('leave','lost'):
   if got:retired.append(event('gotpointercapture',cap=True))
   if path=='lost':retired.append(event('lostpointercapture'))
   leave=event('pointerleave',cap=capture_at_leave);retired.append(leave)
   if capture_at_leave:call('releasePointerCapture',leave,True,False)
   retired.extend(event('pointerleave',id,tag)for id,tag in [('SECTION','SECTION'),('DIV','DIV'),('rccs-tracer','SECTION'),('rccs','ARTICLE'),('MAIN','MAIN')])
   m=event('pointermove',name,'DIV')
  elif mode=='move':
   m=event('pointermove',cap=True);call('releasePointerCapture',m,True,False)
  else:m=None
  if mode=='move':
   for v in retired+[m]:observe('post-task',v)
   observe('driver-checkpoint',m)
   up=event('pointerup',name,'DIV',held=0)
  else:
   up=event('pointerup',held=0,cap=True,x=50,y=50);call('releasePointerCapture',up,True,False)
  observe('post-task',up);observe('driver-checkpoint',up)
  uncover=coverrow(False,False,False);z=dict(a,ordinal=tick(),time=n)
  q=dict(kind='overlayMove'if mode=='move'else'overlayRelease',pointer=pt,point=[50,50],cover=cover,uncover=uncover,captureCheckpoints=checks)
  ev=dict(fv,interventions=inter,nativeHits=[],events=events,captureCalls=calls,captureObservations=obs)
  return q,a,z,ev,events,down,cam,urls
 def full_capture(args):
  q,a,z,ev,events,down,cam,urls=args
  proof=overlay_capture_proof(*args)
  return overlay_owner_proof(q,a,z,ev,events,down,cam,proof)
 for path,pt,mode,held in [('leave','mouse','move',False),('leave','mouse','move',True),('lost','mouse','move',False),*[( 'captured',pt,mode,False)for pt in ('mouse','pen','touch')for mode in ('move','release')]]:
  pos(full_capture(modeled_overlay(path,pt,mode,held)),'modeled exact native capture API + source overlay '+path+' '+pt+' '+mode)
 baseline=modeled_overlay()
 pos(full_capture(modeled_overlay(got=True)),'modeled genuine current acquisition before owned leave, no inferred persisted capture and no missing raw proof')
 pos(overlay_capture_proof(*baseline) is True,'modeled independently witnessed leave without separate native loss event')
 pos(overlay_capture_proof(*modeled_overlay('lost')) is False,'original native lost+leave branch is retained separately')
 def mutate_capture(fn,label):
  args=copy.deepcopy(baseline);fn(args);neg(lambda:full_capture(args),label)
 def states_of(args):return [args[5]['pointerCapture'],args[0]['cover']['captureBefore'],args[0]['cover']['captureAfter'],args[3]['captureCalls'][0]['before'],args[3]['captureCalls'][0]['after'],args[4][1]['pointerCapture'],args[3]['captureObservations'][0]['state'],args[0]['captureCheckpoints'][0]['state'],args[0]['uncover']['captureBefore'],args[0]['uncover']['captureAfter']]
 for i in range(10):
  for k,v in [('documentToken','foreign'),('canvas','foreign'),('canvasToken',2 if i else 0),('currentCanvas',False),('context',2),('pointerId',8),('pointerType','pen'),('gestureToken',-1),('downOrdinal',-1),('sameGesture',False),('captureError','NotFoundError'),('captured','false'),('raw','foreign'),('rawUnits',[]),('writes',1),('lease',None),('time',float('nan'))]:
   # The initial generation anchors the chain: changing it alone cannot
   # substitute the rest and changing any later generation cannot join.
   mutate_capture(lambda args,i=i,k=k,v=v:states_of(args)[i].update({k:v}),'forged current actual capture identity '+str(i)+' '+k)
 for label,fn in [
  ('missing native capture call',lambda a:a[3]['captureCalls'].clear()),
  ('duplicate native call',lambda a:a[3]['captureCalls'].append(a[3]['captureCalls'][0])),
  ('wrong native API source stack',lambda a:a[3]['captureCalls'][0].update(stack='Error\n    at call (http://foreign/OrbitControls.js:1:1)')),
  ('wrong native API source exact callsite',lambda a:a[3]['captureCalls'][0].update(stack=a[3]['captureCalls'][0]['stack'].replace(':1:15352)',':1:15310)'))),
  ('synthetic native API dispatch',lambda a:a[3]['captureCalls'][0]['dispatch'].update(trusted=False)),
  ('foreign native API dispatch current target',lambda a:a[3]['captureCalls'][0]['dispatch'].update(current='document')),
  ('wrong native API dispatch event',lambda a:a[3]['captureCalls'][0]['dispatch'].update(eventToken=a[4][1]['eventToken'])),
  ('late native API call',lambda a:a[3]['captureCalls'][0].update(ordinal=a[4][1]['ordinal']+1)),
  ('missing native API return',lambda a:a[3]['captureCalls'][0].pop('returned')),
  ('invalid native API result',lambda a:a[3]['captureCalls'][0].update(returnType='boolean')),
  ('wrong native query ordinal',lambda a:a[4][1]['pointerCapture'].update(ordinal=a[4][1]['ordinal'])),
  ('missing native early leave query',lambda a:a[4][1].pop('pointerCapture')),
  ('synthetic leave',lambda a:a[4][1].update(trusted=False)),
  ('wrong owner leave',lambda a:a[4][1].update(id='foreign')),
  ('wrong generation leave context',lambda a:a[4][1].update(context=2)),
  ('missing native post-task leave query',lambda a:a[3]['captureObservations'].pop(0)),
  ('duplicate native leave observation',lambda a:a[3]['captureObservations'].append(a[3]['captureObservations'][0])),
  ('wrong native observation owner event',lambda a:a[3]['captureObservations'][0].update(eventOrdinal=a[4][2]['ordinal'])),
  ('wrong native observation type',lambda a:a[3]['captureObservations'][0].update(eventType='pointerup')),
  ('late native post-task leave',lambda a:a[3]['captureObservations'][0]['state'].update(ordinal=a[0]['captureCheckpoints'][0]['state']['ordinal']+1)),
  ('active capture retained after native leave dispatch',lambda a:a[3]['captureObservations'][0]['state'].update(captured=True)),
  ('active capture foreign move',lambda a:a[4][-2]['pointerCapture'].update(captured=True)),
  ('active capture foreign release',lambda a:a[4][-1]['pointerCapture'].update(captured=True)),
  ('active native driver move checkpoint',lambda a:a[0]['captureCheckpoints'][0]['state'].update(captured=True)),
  ('active native driver release checkpoint',lambda a:a[0]['captureCheckpoints'][-1]['state'].update(captured=True)),
  ('active native uncovered canvas',lambda a:a[0]['uncover']['captureAfter'].update(captured=True)),
  ('driver copy mismatched native receipt',lambda a:a[0].update(captureCheckpoints=[])),
  ('foreign native event on second pointer',lambda a:a[4].insert(1,dict(a[4][1],pointerId=8,type='pointerdown'))),
  ('boolean native token instead of integer',lambda a:a[3]['captureCalls'][0]['dispatch'].update(eventToken=True)),
  ('boolean capture generation instead of integer',lambda a:a[0]['cover']['captureBefore'].update(canvasToken=True)),
  ('boolean capture context instead of integer',lambda a:a[0]['cover']['captureBefore'].update(context=True)),
  ('boolean capture write prefix instead of integer',lambda a:a[0]['cover']['captureBefore'].update(writes=False)),
  ('boolean capture lease instead of integer',lambda a:a[0]['cover']['captureBefore'].update(lease=True)),
  ('native observations reordered',lambda a:a[3]['captureObservations'].reverse()),
  ('genuine alternate Window departure',lambda a:a[4].insert(1,dict(a[4][1],ordinal=a[0]['cover']['ordinal']+1,type='blur',targetWindow=True))),
  ('extra current source action ray',lambda a:a[3]['nativeHits'].append(dict(ordinal=a[4][1]['ordinal']+1))),
  ('terminal lease no longer current',lambda a:a[2].update(lease=None)),
 ]:mutate_capture(fn,label)
 # Close the old token-filter escape using the exact independently
 # reproduced unknown-token active observation with both unique and
 # duplicate ordinals. Native click remains in generic event history only.
 def scale_ordinals(value,done):
  from builtins import id as object_id
  if isinstance(value,(dict,list,tuple)):
   if object_id(value)in done:return
   done.add(object_id(value))
  if isinstance(value,dict):
   for k,v in value.items():
    if k in ('ordinal','eventOrdinal','downOrdinal','time')and type(v)is int:value[k]=v*10
    else:scale_ordinals(v,done)
  elif isinstance(value,(list,tuple)):
   for v in value:scale_ordinals(v,done)
 def extra_observation(duplicate=False,unknown=True,active=True,foreign=False,late=False):
  args=copy.deepcopy(baseline);scale_ordinals(args,set());ev=args[3];posn=0;original=ev['captureObservations'][posn];extra=copy.deepcopy(original)
  if unknown:extra.update(eventToken=999)
  if not duplicate:extra['state']['ordinal']+=1;extra['state']['time']+=1
  if active:extra['state']['captured']=True
  if foreign:extra['state'].update(documentToken='foreign',canvas='foreign',context=999,gestureToken=999)
  if late:extra['state'].update(ordinal=args[0]['uncover']['captureBefore']['ordinal']+1,time=args[0]['uncover']['captureBefore']['time']+1)
  ev['captureObservations'].insert(posn+1,extra)
  return args
 for duplicate in (False,True):
  neg(lambda duplicate=duplicate:full_capture(extra_observation(duplicate=duplicate)),'prior exact hidden same-gesture unknown-token active capture with '+('duplicate'if duplicate else'unique')+' ordinal')
 for flags in ({'active':False},{'foreign':True},{'late':True},{'unknown':False},{'unknown':False,'active':False}):
  neg(lambda flags=flags:full_capture(extra_observation(**flags)),'extra unowned, straddling, or duplicated native capture observation')
 def after_uncover_call(method='setPointerCapture',straddle=False,foreign=False,duplicate=False):
  args=copy.deepcopy(baseline);scale_ordinals(args,set());ev=args[3];old=ev['captureCalls'][0];late=copy.deepcopy(old);u=args[0]['uncover'];ordinal=u['ordinal']+1
  if straddle:ordinal=u['captureBefore']['ordinal']-1
  if duplicate:ordinal=old['ordinal']
  late.update(ordinal=ordinal,time=ordinal,method=method)
  late['before'].update(ordinal=ordinal+1,time=ordinal+1,captured=method=='releasePointerCapture')
  late['after'].update(ordinal=ordinal+2,time=ordinal+2,captured=method=='setPointerCapture')
  if method=='releasePointerCapture':late['stack']=late['stack'].replace('OrbitControls.CvX0IEyR.js:1:15352','camera-input.D_qJWqec.js:1:4645')
  if foreign:
   for v in (late['before'],late['after']):v.update(gestureToken=999,downOrdinal=999,documentToken='foreign')
   late['dispatch']['eventToken']=999
  ev['captureCalls'].append(late)
  return args
 for method in ('setPointerCapture','releasePointerCapture'):
  neg(lambda method=method:full_capture(after_uncover_call(method)),'prior exact same-gesture native '+method+' after uncover before terminal')
  for flags in ({'straddle':True},{'foreign':True},{'duplicate':True}):neg(lambda method=method,flags=flags:full_capture(after_uncover_call(method,**flags)),'straddling, foreign or duplicate late native API invocation '+method)
 def after_up_generic_click(addCapture=False,withObservation=False):
  args=copy.deepcopy(baseline);scale_ordinals(args,set());e=args[4];up=e[-1];ordinal=up['pointerCapture']['ordinal']+2
  v=dict(up,ordinal=ordinal,time=ordinal,eventToken=999,type='click',primary=False,id='BODY',tag='BODY',context=None,canvasCurrent=None)
  v.pop('pointerCapture');e.append(v)
  if addCapture:
   v['pointerCapture']=dict(up['pointerCapture'],ordinal=ordinal+1,time=ordinal+1,captured=True)
   if withObservation:
    row=dict(args[3]['captureObservations'][-2],eventToken=999,eventOrdinal=ordinal,eventType='click',state=dict(up['pointerCapture'],ordinal=ordinal+2,time=ordinal+2,captured=True))
    args[3]['captureObservations'].insert(-2,row)
  return args
 pos(full_capture(after_up_generic_click()),'genuine generic native click remains ordinary event, does not demand capture state')
 neg(lambda:full_capture(after_up_generic_click(True,True)),'non-lifecycle generic click cannot claim native capture observation even with a separate async receipt')
 neg(lambda:full_capture(after_up_generic_click(True,False)),'prior exact standalone generic click nested active query with unique ordinal, no separate async row')
 for kind in ('wheel','blur','change','click'):
  args=after_up_generic_click(True,False);args[4][-1]['type']=kind;neg(lambda args=args:full_capture(args),'non-lifecycle parent cannot carry standalone source query '+kind)
 args=after_up_generic_click();args[4][-1]['pointerCapture']=None;neg(lambda:full_capture(args),'ordinary non-lifecycle event cannot carry a forged null observation field')
 for field,value in [('trusted',False),('stage','late'),('pointerId',999),('pointerType','pen'),('currentWindow',False),('canvasCurrent',False)]:
  args=copy.deepcopy(baseline);args[4][0][field]=value;neg(lambda args=args:capture_event_parents(args[3]),'invalid nested native lifecycle parent '+field)
 for field,value in [('gestureToken',999),('downOrdinal',999),('canvasToken',999),('context',999),('documentToken','foreign'),('sameGesture',False),('captured',None),('raw','foreign')]:
  args=copy.deepcopy(baseline);args[4][-1]['pointerCapture'][field]=value;neg(lambda args=args:capture_event_parents(args[3]),'foreign or invalid nested native query identity '+field)
 pos(capture_event_parents(baseline[3]),'ordinary current native lifecycle parent and exact same-gesture source identity')
 def retired_hover(afterTerminal=False,active=False,held=False,foreign=False,wrongCamera=False):
  args=copy.deepcopy(baseline);scale_ordinals(args,set());e=args[4];up=e[-1];base=args[2]['ordinal']if afterTerminal else args[0]['uncover']['ordinal'];ordinal=base+1
  v=dict(up,ordinal=ordinal,time=ordinal,eventToken=999,type='pointermove',id=DESK,tag='CANVAS',context=1,canvasCurrent=True,pointOwner=DESK,pointOwnsCanvas=True,buttons=1 if held else 0)
  v['pointerCapture']=dict(up['pointerCapture'],ordinal=ordinal+1,time=ordinal+1,captured=active)
  if foreign:v['pointerCapture']['gestureToken']=999
  if wrongCamera:v['camera']=dict(v['camera'],matrix=[999])
  e.append(v);return args
 for late in (False,True):
  pos(full_capture(retired_hover(afterTerminal=late)),'exact valid retired native hover after uncover, including later before new native down')
  for flags in ({'active':True},{'held':True},{'foreign':True}):neg(lambda late=late,flags=flags:full_capture(retired_hover(afterTerminal=late,**flags)),'late active, held or foreign nested current gesture query must reject')
 neg(lambda:full_capture(retired_hover(wrongCamera=True)),'retired post-uncover hover within current bracket cannot move source camera')
 def competing_nested():
  args=copy.deepcopy(baseline);scale_ordinals(args,set());e=args[4];d=args[5];ordinal=args[0]['cover']['ordinal']+1
  v=dict(d,ordinal=ordinal,time=ordinal,eventToken=999,pointerId=9);v['pointerCapture']=dict(d['pointerCapture'],ordinal=ordinal+1,time=ordinal+1,pointerId=9,gestureToken=999,downOrdinal=ordinal)
  e.insert(1,v);return args
 args=competing_nested();pos(capture_event_parents(args[3]),'native source owner can identify competing gesture independently');neg(lambda:full_capture(competing_nested()),'competing valid source native nested query cannot hide in current covered interval')
 def pre_snapshot_straddle():
  args=copy.deepcopy(baseline);scale_ordinals(args,set());ev=args[3];late=copy.deepcopy(ev['captureCalls'][0]);a=args[1]
  late.update(ordinal=a['ordinal']-1,time=a['time']-1);late['dispatch']['eventToken']=999
  for k,offset in [('before',1),('after',2)]:late[k].update(ordinal=a['ordinal']+offset,time=a['time']+offset,gestureToken=999,downOrdinal=999)
  ev['captureCalls'].insert(0,late);return args
 neg(lambda:full_capture(pre_snapshot_straddle()),'foreign capture invocation straddling the exact pre-snapshot must not hide via parent ordinal')
 def after_terminal_tied_call():
  args=after_uncover_call();v=args[3]['captureCalls'][-1];n=args[2]['ordinal']+1
  v.update(ordinal=n,time=n);v['before'].update(ordinal=n+1,time=n+1);v['after'].update(ordinal=n+2,time=n+2)
  return args
 neg(lambda:full_capture(after_terminal_tied_call()),'same native gesture capture invocation after terminal remains outside allowed interval')
 # Old retained source event chain alone must not manufacture current capture
 # state. Removing the separate loss event without new proof still rejects.
 q0,a0,z0,ev0,e0,d0,c0,urls0=baseline
 neg(lambda:overlay_owner_proof(q0,a0,z0,ev0,e0,d0,c0),'leave-only old raw events are insufficient absent current native capture proof')
 # Actual API may return native undefined or throw NotFoundError. The
 # observer must report the latter, never substitute a false query.
 args=copy.deepcopy(baseline);c=args[3]['captureCalls'][0];c.pop('returnType');c.update(returned=False,errorName='NotFoundError');pos(full_capture(args),'modeled exact native set NotFoundError returned unchanged and source still safely rejects')
 # Exact historical pale skin paired true native contrast remains scoped
 # to original installed asset and original material identity.
 pp=dict(name='Browser_batch_·_Pale_off-white_solid_closure_plaques',material='efede2')
 pos(paired_material_support(pp,(230,223,206),(230,223,206),'dark','history'),'exact known original historical closure plaque contrast')
 for m,asset,here,there in [(dict(pp,material='e6e7de'),'history',(230,223,206),(230,223,206)),(pp,'direct',(230,223,206),(230,223,206)),(pp,'history',(230,223,206),(100,100,100)),(pp,'history',(48,47,45),(48,47,45))]:neg(lambda m=m,asset=asset,here=here,there=there:need(paired_material_support(m,here,there,'dark',asset),'source pair'),'foreign historical palette/owner/actual contrast')
 # Exact actual-shaped ring-edge source geometry and two-theme pixels.
 md,ml=matte_palette('dark'),matte_palette('light');li=Image.new('RGB',(675,321),ml);di=Image.new('RGB',(675,321),md);li.putpixel((196,200),(91,86,75));di.putpixel((196,200),(45,42,35));fg=[(196,199),(197,200),(195,199)];bg=[(196,201),(195,201)]
 for p in fg:li.putpixel(p,(43,40,31));di.putpixel(p,(43,40,31))
 rr=dict(name='dark-desk-overview',kind='webgl',detail=dict(theme='dark'),clip=[39,262,714,583]);pa=dict(name='light-desk-overview',clip=rr['clip']);aa=dict(theme='dark',client=[753,844]);cc=dict(kind='desk');mm=dict(name='Fictional closed ring base',material='373631',visible=True,uuid='S');gg=dict(meshes=[mm]);hit=dict(mesh=0,name=mm['name'],uuid='S');hits={(x+.5+39,y+.5+262):hit for x,y in [*fg,(196,200)]}
 for y in (199,200,201):
  for x in (195,196,197):
   if (x,y)not in [*fg,*bg,(196,200)]:hits[(x+.5+39,y+.5+262)]=dict(mesh=1,name='foreign',uuid='foreign')
 def cast(c,g,x,y):return hits.get((x,y))
 def ring(row=rr,a=aa,c=cc,g=gg,m=mm,X=196,Y=200,im=di,other=li,opp='light',pair=pa,ray=cast):return ring_edge_support(row,a,c,g,m,X,Y,im,other,opp,pair,ray)
 pos(ring(),'actual-shaped exact narrow dark source ring silhouette paired reciprocal coverage')
 for coord,rgb,side in [((196,200),md,'dark'),((196,200),ml,'light'),((196,200),(255,0,255),'dark'),((195,201),(100,100,100),'dark'),((196,201),(255,0,255),'light')]:
  d=di.copy();l=li.copy();(d if side=='dark'else l).putpixel(coord,rgb);neg(lambda d=d,l=l:need(ring(im=d,other=l),'ring edge'),'forged native ring edge / backdrop pixels')
 d=di.copy();l=li.copy()
 for p in fg:d.putpixel(p,md);l.putpixel(p,ml)
 neg(lambda:need(ring(im=d,other=l),'ring edge'),'opaque same-owner neighbors erased')
 neg(lambda:need(ring(ray=lambda c,g,x,y:None),'ring edge'),'no exact reciprocal center owner')
 neg(lambda:need(ring(ray=lambda c,g,x,y:hit),'ring edge'),'no independent exterior neighbor')
 neg(lambda:need(ring(row=dict(rr,name='dark-desk-plan')),'ring edge'),'foreign source view')
 neg(lambda:need(ring(X=195),'ring edge'),'foreign projected grid point')
 print(json.dumps({'positive':positive,'negative':negative}))

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--selftest',action='store_true');ap.add_argument('--input');ap.add_argument('--jobs');ap.add_argument('--revision');ap.add_argument('--run');ap.add_argument('--independent');a=ap.parse_args()
 if a.selftest:selftest();return
 root=pathlib.Path(a.input);ind=pathlib.Path(a.independent);jobs=read(a.jobs)['jobs'];need(len(jobs)==14 and len({j['id']for j in jobs})==14,'exact thirteen capture jobs plus strict union');official={j['name']:j for j in jobs};need(set(official)=={'strict-union',*['capture ('+c+')'for c in CASES]},'exact official job roster')
 need({p.name for p in root.iterdir()if p.is_dir()}=={'synthecon-0715-'+c for c in CASES},'exact thirteen actual artifact directories')
 rows=[]
 for case in CASES:
  job=official['capture ('+case+')'];need(job['conclusion']=='success'and str(job['run_id'])==a.run and job['head_sha']==a.revision and job['run_attempt']==1,'official first natural actual capture GREEN '+case)
  d=root/('synthecon-0715-'+case);runner=inventory(d);need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==a.run and runner['GITHUB_SHA']==a.revision and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_REF']==BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64'and bool(runner['RUNNER_NAME']),'exact actual official artifact runner identity')
  rows.append(verify(d,case,a.revision,ind))
 need(len(rows)==13,'all exact actual native case receipts');print(json.dumps({'revision':a.revision,'run':a.run,'rows':rows},indent=2))
if __name__=='__main__':main()
