"""Independent additive actual-native QA verifier. No instrument or biological claim."""
import argparse,base64,copy,functools,hashlib,io,json,math,pathlib,re,sys,urllib.parse
from collections import Counter
from PIL import Image,ImageDraw,ImageFont
from ray import nearest,ray as independent_ray,project,point
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/07-10/simulator/';ENTRY=ROOT+'index.html'
BRANCH='refs/heads/equipment/qa-07-10-facsaria-fourth-df4ccd'
BASE='297db965b87f77216791451dea6f39d837d3f4d6';BASE_TREE='a5c44951e5dce7673ced7994381c229e7c9ee720';SOURCE_TREE='8a352fb97b4211f6b039fd462ed793802aebdc7f'
KEY='bts.equipment.07-10.fictional-points.v1';DOC='aria-model';DESK='aria-point-model'
PEER=b'<!doctype html><meta charset="utf-8"><title>FACSAria QA independent peer</title><p>Independent storage peer only.</p>\n'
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
COORDS=[[0,0],[0,6],[1,2],[2,4],[2,8],[3,3],[3,8],[4,5],[4,8],[5,2],[5,5],[5,8],[6,3],[6,6],[6,6],[7,4],[7,9],[8,2],[8,5],[8,8],[9,6],[10,3],[10,10],[12,12]]
REGIONS={'W':('West rectangle',0,6,2,8),'E':('East rectangle',6,12,2,8),'C':('Center rectangle',3,9,3,9),'N':('North rectangle',2,10,6,12),'S':('South rectangle',2,10,0,6)}
IDS=tuple('P'+str(i).zfill(2)for i in range(1,25));MODES=('union','intersection','A-only','B-only');PARENT='BTS-ABSTRACT-POINTS-0710-01'
LATTICES={k:{(x,y)for x in range(v[1],v[2]+1)for y in range(v[3],v[4]+1)}for k,v in REGIONS.items()}
def state(raw):
 if raw is None:return dict(schema='bts.facsaria.fictional-points.v1',equipment='07-10',revision=0,left='W',right='C',focus='left',view='union',selected='P14')
 need(type(raw)is str,'exact canonical point state');s=json.loads(raw,object_pairs_hook=unique_pairs)
 need(type(s)is dict and list(s)==['schema','equipment','revision','left','right','focus','view','selected']and s['schema']=='bts.facsaria.fictional-points.v1'and s['equipment']=='07-10'and type(s['revision'])is int and 0<=s['revision']<=2**53-1 and s['left']in REGIONS and s['right']in REGIONS and s['focus']in('left','right')and s['view']in MODES and s['selected']in IDS and canonical(s)==raw,'strict canonical fictional point state')
 return s
def transition(s,a):
 v=dict(s);need(type(a)is list and len(a)in(1,2),'typed point action');k=a[0];arg=a[1]if len(a)==2 else None;v['revision']+=1
 if k=='condition':need(arg in REGIONS,'known rectangle');v[v['focus']]=arg
 elif k in('focus','view'):v[k]=arg
 elif k=='point':need(arg in IDS,'known point');v['selected']=arg
 elif k=='swap':need(len(a)==1,'exact swap');v['left'],v['right']=v['right'],v['left']
 elif k=='reset':need(len(a)==1,'exact reset');v=dict(state(None),revision=v['revision'])
 else:raise AssertionError('unsupported source action')
 return state(canonical(v))
def gate(k):
 v=REGIONS[k];return dict(id=k,label=v[0],x0=v[1],x1=v[2],y0=v[3],y1=v[4])
def report(s):
 a=LATTICES[s['left']];b=LATTICES[s['right']];rows=[];members={k:[]for k in ('A','B','union','intersection','A-only','B-only','neither')}
 for id,(x,y)in zip(IDS,COORDS):
  A=(x,y)in a;B=(x,y)in b;classes=[k for k,v in [('A',A),('B',B),('union',A or B),('intersection',A and B),('A-only',A and not B),('B-only',B and not A),('neither',not A and not B)]if v]
  for k in classes:members[k].append(id)
  rows.append(dict(id=id,x=x,y=y,a=A,b=B,member=s['view']in classes,classification='Both'if A and B else'A only'if A else'B only'if B else'Neither'))
 counts={k:len(v)for k,v in members.items()};need(counts['A']+counts['B']-counts['intersection']==counts['union']and counts['union']+counts['neither']==24 and len(set(members['union']))==counts['union'],'independent lattice set conservation')
 return dict(schema='bts.facsaria.fictional-point-report.v1',equipment='07-10',revision=s['revision'],parentId=PARENT,gateA=gate(s['left']),gateB=gate(s['right']),mode=s['view'],selected=next(p for p in rows if p['id']==s['selected']),boundary='Closed rectangle: all four edges and corners are included. Coincident records retain distinct IDs.',counts=counts,members=members,records=rows,derivedRecord=dict(parentId=PARENT,mode=s['view'],ids=members[s['view']]),scope='Fictional fixed point geometry, in unitless drawing coordinates. Not a cytometer, biological population, measurement or operational gate.',measured=False,prediction=False,calibrated=False,note='Import only canonical review state, not the derived report.')
TRI={'A':(-3,4),'B':(5,4),'C':(5,-2)}
def drawing(side,revision):
 need(side in ('AB','BC','CA')and type(revision)is int and revision>0,'exact original triangle side/revision');a,b=side;start,end=TRI[a],TRI[b];dx=end[0]-start[0];dy=end[1]-start[1]
 return {'schema':'bts.abstract-segment-length.v1','deviceId':'07-10','sourceId':'inert-triangle-01','sourceRevision':0,'readRevision':revision,'kind':'detached immutable diagram','side':side,'from':dict(id=a,x=start[0],y=start[1]),'to':dict(id=b,x=end[0],y=end[1]),'dx':dx,'dy':dy,'length':int(math.hypot(dx,dy)),'units':'abstract drawing units','deviceStateModeled':False}
def drawing_view(s):return s['documentary']['side']
def drawing_text(side):
 r=drawing(side,1);return side+' = '+str(r['length'])+' drawing units. Signed components: X '+str(r['dx'])+', Y '+str(r['dy'])+'.'
def equal_numeric(a,b,eps=2e-12):
 if type(a)is bool or type(b)is bool:return a is b
 if isinstance(a,(int,float))and isinstance(b,(int,float)):return math.isfinite(a)and math.isfinite(b)and abs(a-b)<=eps*max(1,abs(a),abs(b))
 if isinstance(a,list)and isinstance(b,list):return len(a)==len(b)and all(equal_numeric(x,y,eps)for x,y in zip(a,b))
 if isinstance(a,dict)and isinstance(b,dict):return set(a)==set(b)and all(equal_numeric(a[k],b[k],eps)for k in a)
 return a==b
def geometry_asset(g):return g['asset']if g['kind']=='documentary'else'desk'
def gate_matrix(name,base,s):
 m=base['matrix'][:];i=base['inverse'][:];slot='left'if name[5]=='A'else'right';v=REGIONS[s[slot]];a=-.30+v[1]*.05;b=-.30+v[2]*.05;c=.20-v[3]*.05;d=.20-v[4]*.05;w=b-a;h=c-d
 x,z,sx,sz=[((a+b)/2,c,w/.01,1),((a+b)/2,d,w/.01,1),(a,(c+d)/2,.7,h/.007),(b,(c+d)/2,.7,h/.007)][int(name[-1])]
 m[0]=sx;m[10]=sz;m[12]=x;m[14]=z;i[0]=1/sx;i[10]=1/sz;i[12]=-x/sx;i[14]=-z/sz
 return m,i
def geom_check(actual,expected):
 rows=actual['meshes'];asset=geometry_asset(actual);want=expected[asset];need(len(rows)==len(want)and len({m['uuid']for m in rows})==len(rows)and len({tuple(m['path'])for m in rows})==len(rows),'exact native mesh and owner path roster')
 s=state(actual['raw'])if asset=='desk'else None;reportRows={p['id']:p for p in report(s)['records']}if s else {}
 for m,w in zip(rows,want):
  n=w['name'];visible=(n.endswith(s['selected'])if s and n.startswith('Selection ring ')else w['visible'])
  need(m['visible']is visible and m['name']==n and m['originalName']==w['originalName']and m['itemSize']==w['itemSize']==3 and m['side']==w['side']and m['index']==w['index'],'exact native original source mesh/primitive/visibility '+n)
  matrix,inverse=gate_matrix(n,w,s)if s and re.fullmatch(r'Gate [AB] edge [0-3]',n)else(w['matrix'],w['inverse'])
  need(m['position']==w['position']and equal_numeric(m['matrix'],matrix)and equal_numeric(m['inverse'],inverse),'exact current original/independent geometry and transformation '+n)
  color=w['material']
  if s and n.startswith('Point_'):
   v=reportRows[n[6:]];color={'Both':'785b80','A only':'a97a39','B only':'647c83','Neither':'9e9a91'}[v['classification']]
  elif s and n in ('Focus_'+s['focus'],'View_'+s['view'],'Gate_'+s[s['focus']]):color='d6ad6a'
  need(m['material']==color,'exact actual source material '+n)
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
DIRECT_VIEWS={'bench':([1.77,1.78,3.65],[.016,.78,.02]),'front':([-.02,1.31,3.33],[.016,.79,.065]),'exterior':([-1.27,1.58,1.96],[-.535,1.12,-.043]),'desk':([1.021,1.453,1.216],[.615,.998,.118])}
DIRECT_BOUNDS={'bench':[[-1.21,0,-.488],[.982,1.485,.364]],'front':[[-1.21,0,-.488],[.982,1.485,.364]],'exterior':[[-1.145,.775,-.437],[.075,1.485,.273]],'desk':[[.415,.780,-.020],[.815,1.232,.275]]}
HISTORY_BOUNDS=[[-1.1490000486373901,0,-2.1409999656677243],[.07900001853704453,1.4850000143051147,-1.3829999792575836]]
HC=[(a+b)/2 for a,b in zip(*HISTORY_BOUNDS)]
HISTORY_VIEWS={'bench':([HC[0]+1.8,HC[1]+1.2,HC[2]+2.7],HC),'front':([HC[0],HC[1]+.3,HC[2]+2.9],HC),'exterior':([HC[0]-1.4,HC[1]+.6,HC[2]+2.1],HC)}
DESK_VIEWS={'overview':([.83,1.02,1.25],[0,.06,0]),'cards':([.04,1.32,.43],[0,.06,0])}
def preset(c,kind,view):
 asset=c.get('asset');poses=DIRECT_VIEWS if kind=='documentary'and asset=='direct'else HISTORY_VIEWS if kind=='documentary'and asset=='history'else DESK_VIEWS
 B=DIRECT_BOUNDS[view]if poses is DIRECT_VIEWS else HISTORY_BOUNDS if poses is HISTORY_VIEWS else[[-.53,0,-.48],[.53,.17,.48]]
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
 rows=[q for q in ev['leaseEvents']if q['ordinal']<ordinal];active={};requests=set();previous=-1
 for q in rows:
  token=q['token'];need(type(token)is int and q['documentToken']==ev['documentToken']and q['ordinal']>previous,'exact chronological own native lease event');previous=q['ordinal']
  if q['stage']=='request':need(token not in requests and q['name']==KEY and q['mode']=='exclusive'and q['ifAvailable']is True,'exact unique native exclusive request');requests.add(token)
  if q['stage']=='callback'and q['granted']:
   need(q['name']==KEY and q['mode']=='exclusive'and token in requests and token not in active,'one exact own native exclusive grant');active[token]=q
  elif q['stage'] in ('callback-settled','callback-error','request-complete','request-error'):active.pop(token,None)
 need(len(active)<=1,'no duplicate active native lease');return next(iter(active),None)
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
def retired_display_raw(s,ev):
 # The old writer's source UI intentionally retires without applying new raw.
 # It can display only its previous exact current record, not arbitrary data.
 if s['ledger']['status']!='Peer storage transition retired authority; reload to request fresh authority.':return s['raw']
 need(s['ledger']['authority']=='Read only','retired source cannot own current write authority')
 changes=[x for x in ev['events']if x['type']=='storage'and x['stage']=='early'and x['ordinal']<s['ordinal']and x['trusted']is True and x.get('storageLocal')is True and x.get('key')==KEY and x.get('targetWindow')is True and x.get('lease') is not None and x['lease']==lease_at(ev,x['ordinal'])]
 need(changes,'retired old source display has exact native prior writer/peer storage event')
 return changes[0]['oldValue']
def verify_snap(s,case,transport):
 _,d,ev=doc(transport,s);need(s['rawUnits']==units(s['raw'])and type(s['ordinal'])is int and s['writes']==sum(w['ordinal']<s['ordinal']for w in ev['writes']),'exact raw and native product write prefix')
 if s['url'].endswith('/qa-peer.html'):return
 l=s['ledger'];q=s['documentary']
 if l['focus'] is None:return
 try:v=state(retired_display_raw(s,ev))
 except (AssertionError,ValueError):need(case=='integrity'and s['raw']=='wrong\x00\ud800\n'and l['authority']=='Read only'and l['save']and l['report']and l['controls'],'exact corrupt storage held');v=state(None)
 if 'desk'not in s['refs']:return
 r=report(v);a,b=r['gateA'],r['gateB'];t=r['counts'];selected=r['selected']
 need((l['focus'],l['condition'],l['view'],l['point'])==(v['focus'],v[v['focus']],v['view'],v['selected']),'exact current source selectors')
 need(l['reading']=='A: '+a['label']+' · B: '+b['label']+' · revision '+str(v['revision']),'exact current source readout')
 need(l['comparison']=='A '+str(t['A'])+' · B '+str(t['B'])+' · Union '+str(t['union'])+' · Both '+str(t['intersection'])+' · Neither '+str(t['neither']),'actual exact independent set counts')
 need(l['selection']==selected['id']+' @ ('+str(selected['x'])+', '+str(selected['y'])+') · '+selected['classification']+' · '+('Included'if selected['member']else'Excluded')+' in '+v['view'],'actual source selected stable record')
 ids=r['derivedRecord']['ids'];want=PARENT+' · '+v['view']+' · '+str(len(ids))+' unique record IDs: '+(', '.join(ids)or'None')
 need(l['provenance']==want and l['records']==[[z['id'],str(z['x']),str(z['y']),'Yes'if z['a']else'No','Yes'if z['b']else'No','Included'if z['member']else'Excluded']for z in r['records']],'exact native 24-row independently classified ledger')
 if l['authority']=='Exclusive writer':need(all(l[k]is False for k in ('controls','save','report','file'))and s['lease']==lease_at(ev,s['ordinal'])and s['lease']is not None and len([x for x in s['locks']['held']if x['name']==KEY and x['mode']=='exclusive'])==1,'sole exact live native exclusive writer')
 else:need(l['authority']=='Read only'and all(l[k]is True for k in ('controls','save','report','file')),'actual held read-only controls')
 if q['drawing'] is not None:need(q['drawing']==drawing_text(drawing_view(s)),'exact independent original triangle length')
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
 need(b['canvas']==i and b['ordinal']<q['ordinal']and b['documentToken']==q['documentToken']and b['currentCanvas']is True and v['current']is True and b['context']==v['context']==q['context']and (v['scene'],v['camera'])==(b['scene'],b['camera'])and v['pixelRatio']==q['ratio'],'actual source frame bound to exact prior native CDP renderer scope and current context')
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
    if f.get('lineNumber')==e.get('line')and f.get('columnNumber')==e.get('column'):return True
    continue
   if typ in ('explicit-loader','html-inline-explicit-loader')and kind=='script':
    # Three GLTFLoader.loadAsync delegates to native FileLoader fetch;
    # the original drawing solver uses fetch. No interchangeable classes.
    method=e.get('loaderMethod');valid=(method=='loadAsync'and path=='/equipment/07-10/bd-facsaria-ii.glb')or(method=='fetch'and path=='/simulations/crystal-palace/working-models/07-10.glb.gz')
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
  if kind=='other'and not frames and r['type']=='Font'and typ in('css-url','html-style-url')and path.startswith('/fonts/')and live.get(parent):return True
  if kind=='other'and not frames and r['type']=='Image'and typ=='html-image'and parent==ENTRY and ROOT in live.get(ENTRY,set())and path in('/equipment/07-10/original-front.svg','/equipment/07-10/original-work.svg'):return True
 need(False,'native resource initiator not joined to exact emitted AST/CSS/HTML parent '+url)
def native_transport_order(r,v,fin):
 times=(r['timestamp'],v['timestamp'],fin['time']);orders=(r['order'],v['order'],fin['order'])
 need(all(type(x)in(int,float)and math.isfinite(x)and x>=0 for x in times)and all(type(x)is int and x>0 for x in orders)and times[0]<=times[1]and times[0]<=times[2]and orders[0]<orders[1]<orders[2]and type(r['type'])is str and bool(r['type']) and r['type']==v['type'],'native exact request/response resource type and callback sequence, independent backend timestamps')
 return True
def check_resource(r,v,fin,a,b,origin,build,docurl,live):
 path,url=source_path(r['url'],origin);need(r['method']=='GET'and r['url']==v['url']and v['status']==200 and r['loaderId']==v['loaderId']and r['frameId']==v['frameId'],'exact native response loader/frame/method');native_transport_order(r,v,fin)
 want={'bytes':len(PEER),'sha256':SHA(PEER)}if path=='/qa-peer.html'else build.get(path);need(want,'current independent built response body '+path)
 need(a.get('path')==b.get('path')==path and (a.get('bytes'),a.get('sha256'))==(b.get('bytes'),b.get('sha256'))==(want['bytes'],want['sha256'])and a.get('representation') in('base64','UTF8'),'exact native received bytes and independent built bytes')
 need(not want.get('untrackedPublicSource'),'no untracked public source')
 exact_parent(r,path,url,origin,build,docurl,live);return path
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
  req,resp,fin,body,server=(p[k]for k in ('requests','responses','finished','bodies','serverBodies'));need(set(req)==set(resp)==set(fin)==set(body)==set(server),'complete every actual native request response finish and byte receipt');orders=[q['order']for group in (req,resp,fin)for q in group.values()];need(all(type(x)is int for x in orders)and sorted(orders)==list(range(1,3*len(req)+1))and p['transportOrdinal']==len(orders),'exact unique native callback roster without gaps or duplicates')
  ids=set();seenTokens=set()
  for d in p['documents']:
   frame=d['frame'];ev=d['evidence'];terminal=d['terminal'];url=frame['url'];need(url in(origin+ROOT,origin+'/qa-peer.html')and ev['documentToken']==terminal['documentToken'] and ev['documentToken']not in seenTokens and terminal['loader']==frame['loaderId']and terminal['frame']==frame['id'],'actual native distinct frame/loader and document')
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
    need(any(body[j]['path']=='/equipment/07-10/bd-facsaria-ii.glb'for j in d['ids']),'actual original documentary model body')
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
def grid_stroke_support(im,clip,t,seg,color,paper,occluded):
 # Native axis-aligned stroke is one exact SVG user-unit wide. The browser
 # rasterizes it as coverage of a cross-section, not always a solid RGB pixel.
 x0,y0,x1,y1=seg;vert=x0==x1;need(vert or y0==y1,'axis-aligned source grid')
 X=lambda x:t[0]*x+t[4]-clip[0];Y=lambda y:t[3]*y+t[5]-clip[1]
 normal=X(x0)if vert else Y(y0);w=t[0]if vert else t[3];den=sum((c-b)**2 for c,b in zip(color,paper))
 need(w>0 and den>0,'exact positive native source grid width/contrast')
 supported=[];total=[];last=None
 for i in range(2,19):
  f=i/20;x=x0+(x1-x0)*f;y=y0+(y1-y0)*f
  if occluded(x,y):continue
  along=math.floor(Y(y)if vert else X(x))
  if along==last:continue
  last=along;total.append(i);vals=[]
  for j in range(math.floor(normal-w/2)-1,math.ceil(normal+w/2)+1):
   px,py=(j,along)if vert else(along,j)
   need(0<=px<im.width and 0<=py<im.height,'exact native source grid crop')
   pix=im.getpixel((px,py));alpha=sum((v-b)*(c-b)for v,b,c in zip(pix,paper,color))/den
   error=max(abs(v-(b+(c-b)*alpha))for v,b,c in zip(pix,paper,color));vals.append((j,alpha,error))
  if not all(-.03<=alpha<=1.03 and error<=2 for _,alpha,error in vals):continue
  mass=sum(max(0,alpha)for _,alpha,_ in vals)
  if mass<=0:continue
  center=sum((j+.5)*max(0,alpha)for j,alpha,_ in vals)/mass
  # Native observed fractional coverage quantizes the normal cross-section;
  # never permit an erased stroke, a shifted stripe or off-palette color.
  if abs(mass-w)<=min(.28,.45*w)and abs(center-normal)<=.55:supported.append(i)
 need(len(total)>=4 and len(supported)>=math.ceil(.45*len(total)) and len({i//6 for i in supported})>=min(2,len({i//6 for i in total})),'distributed exact source grid stroke coverage, color and centroid outside known later overlap')
 return len(supported)
def line_distance(x,y,x0,y0,x1,y1):
 dx=x1-x0;dy=y1-y0;den=dx*dx+dy*dy;f=max(0,min(1,((x-x0)*dx+(y-y0)*dy)/den))if den else 0
 return math.hypot(x-x0-f*dx,y-y0-f*dy)
def known_grid_overlap(expected,index,x,y,scale):
 # Only later exact source painter geometry can obscure a grid sample. Use
 # its known physical stroke radius and a single projected pixel footprint.
 margin=.80/scale
 for tag,attrs,text,paint in expected[index+1:]:
  if tag=='line':
   w=1 if paint=='grid'else 5 if paint=='triangleSelect'else 3
   if line_distance(x,y,*(float(attrs[k])for k in ('x1','y1','x2','y2')))<=w/2+margin:return True
  elif tag=='rect'and paint in ('a','b'):
   xx,yy,ww,hh=(float(attrs[k])for k in ('x','y','width','height'))
   edges=((xx,yy,xx+ww,yy,0),(xx+ww,yy,xx+ww,yy+hh,ww),(xx+ww,yy+hh,xx,yy+hh,ww+hh),(xx,yy+hh,xx,yy,2*ww+hh))
   for x0,y0,x1,y1,offset in edges:
    if line_distance(x,y,x0,y0,x1,y1)>1.75+margin:continue
    if paint=='a':return True
    length=math.hypot(x1-x0,y1-y0);along=max(0,min(length,((x-x0)*(x1-x0)+(y-y0)*(y1-y0))/length))if length else 0
    phase=(offset+along)%15
    if phase<=10+margin or phase>=15-margin:return True
  elif tag=='circle':
   xx,yy,r=(float(attrs[k])for k in ('cx','cy','r'));dist=math.hypot(x-xx,y-yy);klass=attrs.get('class','')
   if klass.startswith(('point-coincident','point-selected')):
    if abs(dist-r)<=(.65 if klass.startswith('point-coincident')else 1.25)+margin:return True
   elif dist<=r+(1.5 if 'point-member'in klass else .5)+margin:return True
 return False
def narrow_triangle_footer_dot(im,box,text,font,size,target,bg):
 # Call only after chart source SVG ownership, footer text, native anchor,
 # ordered advance, per-glyph Range/extent/CTM and uniqueness all verify.
 if text!='·' or font!='Twentieth Century/400' or size!=11.0446875 or tuple(target)!=(48,45,40) or tuple(bg)!=(232,223,206):return False
 if box[2]-box[0]!=4 or box[3]-box[1]!=13 or not(0<=box[0]<box[2]<=im.width and 0<=box[1]<box[3]<=im.height):return False
 pix=list(im.crop(box).getdata());delta=[a-b for a,b in zip(target,bg)]
 a=[tuple((x-b)/d for x,b,d in zip(p,bg,delta))for p in pix]
 if any(not all(-.02<=v<=1.02 for v in p)for p in a):return False
 # Exact center 2x2 native subpixel body, two chromatic LCD directions,
 # two rows of only bounded same-source fringes, no exterior ink.
 bounds={
 (1,4):((.12,.22),(.31,.42),(.50,.60)),
 (2,4):((.56,.67),(.51,.61),(.30,.41)),
 (1,5):((.20,.31),(.49,.59),(.75,.86)),
 (2,5):((.88,.99),(.76,.86),(.50,.60)),
 (0,4):((-.02,.03),(-.02,.03),(.00,.07)),
 (3,4):((.12,.22),(.01,.08),(-.02,.03)),
 (0,5):((-.02,.03),(-.02,.03),(.03,.10)),
 (3,5):((.18,.28),(.03,.10),(-.02,.03)),
 }
 for y in range(13):
  for x in range(4):
   p=a[y*4+x]
   if (x,y) in bounds:
    if not all(lo<=v<=hi for v,(lo,hi) in zip(p,bounds[x,y])):return False
   elif max(abs(v)for v in p)>.025:return False
 # Native core has high ink/channel coverage in the exact member.
 return max(max(a[y*4+x])for y in (4,5)for x in (1,2))>=.88
def triangle_footer_scope(case,row,side,index,attrs,a,txt,member_index,g,key,size,t):
 q=row['detail']['chart']
 return (case=='narrow_320'and side in ('AB','CA')and row['name']=='light-triangle-'+side
  and row['selector']=='#aria-diagram'and q['id']=='aria-diagram'and q['svg']is True and q['owner']is True
  and row['detail']['theme']=='light'and q['viewBox']=='0 0 350 250'
  and index==len(q['kids'])-1 and index==13 and a['path']==[7] and a['owner']is True
  and attrs=={'x':'45','y':'231'} and txt==a['text']=='Abstract triangle · drawing units'
  and a['glyphs'][0]['start']==[45,231] and [x['i']for x in a['glyphs']]==list(range(len(txt)))
  and member_index==g['i']==18 and g==a['glyphs'][member_index] and g['char']=='·' and key=='Twentieth Century/400'and size==17
  and t[0]==t[3]==.6496875 and t[1]==t[2]==0 and a['ctm']==t
  and finite_rect(q['rect']) and all(abs(x-y)<=.02 for x,y in zip(q['rect'],[t[4],t[5],350*t[0],250*t[3]]))
  and len(g['start'])==len(g['end'])==2 and finite_rect(g['extent']) and finite_rect(g['rect'])
  and all(abs(x-y)<=.02 for x,y in zip(g['rect'],[g['extent'][0]*t[0]+t[4],g['extent'][1]*t[3]+t[5],g['extent'][2]*t[0],g['extent'][3]*t[3]]))
  and all(abs(x-y)<=.02 for x,y in zip(g['start'],[158.0591583251953,231]))
  and all(abs(x-y)<=.02 for x,y in zip(g['end'],[162.0755157470703,231]))
  and all(abs(x-y)<=.02 for x,y in zip(g['extent'],[158.0591583251953,217.14718627929688,4.016354084014893,18.470417022705078])))
def chart_verify(im,root,row,snap=None,case=None):
 q=row['detail']['chart'];theme=row['detail']['theme'];id=row['selector'][1:];need(q['id']==id and q['svg'] and q['owner']is True and id in ('aria-diagram','aria-point-plot'),'actual typed source SVG owner')
 t=q['ctm'];need(len(t)==6 and t[0]>0 and t[3]>0 and abs(t[1])+abs(t[2])<1e-10 and abs(t[0]-t[3])<1e-8,'actual isotropic SVG source projection')
 clip=row['clip'];X=lambda x:t[4]+x*t[0]-clip[0];Y=lambda y:t[5]+y*t[3]-clip[1];dark=theme=='dark'
 palette={'paper':(48,47,45)if dark else(232,223,206),'ink':(240,231,213)if dark else(48,45,40),'grid':(146,134,116)if dark else(149,139,120),'a':(214,173,106)if dark else(169,122,57),'b':(154,175,181)if dark else(100,124,131),'both':(181,154,192)if dark else(120,91,128),'neither':(170,165,155)if dark else(158,154,145),'triangleLine':(167,182,179)if dark else(100,124,131),'triangleSelect':(231,184,120)if dark else(146,90,37),'triangleGrid':(162,179,175)}
 expected=[]
 def add(tag,attrs,text=None,paint=None):expected.append((tag,{k:str(v)for k,v in attrs.items()},None if text is None else str(text),paint))
 def line(x0,y0,x1,y1,attrs,paint):add('line',{**attrs,'x1':x0,'y1':y0,'x2':x1,'y2':y1},paint=paint)
 def textrow(x,y,text,attrs={}):add('text',{'x':x,'y':y,**attrs},text,'ink')
 if id=='aria-diagram':
  need(q['viewBox']=='0 0 350 250','exact original triangle viewbox');side=drawing_view(snap)
  add('path',{'d':'M48 149H288M148 56V204'},paint='triangleGrid')
  for k in ('AB','BC','CA'):
   a,b=TRI[k[0]],TRI[k[1]];line(148+17*a[0],149-17*a[1],148+17*b[0],149-17*b[1],{'data-side':k,'class':'selected'if side==k else''},'triangleSelect'if side==k else'triangleLine')
  for k,(x,y)in TRI.items():
   px=148+17*x;py=149-17*y;add('g',{},paint=None);add('circle',{'cx':px,'cy':py,'r':4.5},paint='ink');textrow(px+8,py-8,k+' ('+str(x)+', '+str(y)+')')
  textrow(45,231,'Abstract triangle · drawing units')
 else:
  need(q['viewBox']=='0 0 420 390','exact fictional point plot viewbox');r=report(state(snap['raw']));px=lambda x:50+25*x;py=lambda y:315-25*y
  add('rect',{'class':'point-plot-paper','x':0,'y':0,'width':420,'height':390},paint='paper')
  for i in range(0,13,3):
   line(px(i),py(0),px(i),py(12),{'class':'point-grid'},'grid');line(px(0),py(i),px(12),py(i),{'class':'point-grid'},'grid')
   textrow(px(i),343,i,{'class':'point-axis','text-anchor':'middle'});textrow(43,py(i)+6,i,{'class':'point-axis','text-anchor':'end'})
  for slot,g in [('a',r['gateA']),('b',r['gateB'])]:
   add('rect',{'class':'point-gate-'+slot,'x':px(g['x0']),'y':py(g['y1']),'width':(g['x1']-g['x0'])*25,'height':(g['y1']-g['y0'])*25},paint=slot)
  groups={}
  for z in r['records']:groups.setdefault((z['x'],z['y']),[]).append(z)
  for (x,y),group in groups.items():
   v=next((p for p in group if p['id']==r['selected']['id']),group[0]);klass={'Both':'both','A only':'a','B only':'b','Neither':'neither'}[v['classification']]
   add('g',{'data-point':v['id'],'role':'button','tabindex':'0','aria-label':' and '.join(p['id']for p in group)+' at '+str(x)+', '+str(y)+'; '+v['classification']})
   add('circle',{'class':'point-marker point-'+klass+(' point-member'if any(p['member']for p in group)else''),'cx':px(x),'cy':py(y),'r':6.5},paint=klass)
   if len(group)>1:add('circle',{'class':'point-coincident','cx':px(x),'cy':py(y),'r':9.5},paint='ink')
   if any(z['id']==r['selected']['id']for z in group):add('circle',{'class':'point-selected','cx':px(x),'cy':py(y),'r':12},paint='ink')
  textrow(200,374,'Drawing X',{'class':'point-axis','text-anchor':'middle'});textrow(6,24,'Y',{'class':'point-axis'})
 need(len(q['kids'])==len(expected),'exact complete SVG source element roster')
 glyphs=0;support=0;used=set()
 def hit(x,y,c,r=1):
  ix,iy=math.floor(X(x)),math.floor(Y(y));return any(max(abs(a-b)for a,b in zip(im.getpixel((u,v)),c))<=35 for u in range(max(0,ix-r),min(im.width,ix+r+1))for v in range(max(0,iy-r),min(im.height,iy+r+1)))
 def segment(x0,y0,x1,y1,c,minimum=.45):
  vals=[hit(x0+(x1-x0)*f/20,y0+(y1-y0)*f/20,c)for f in range(2,19)];need(sum(vals)>=math.ceil(len(vals)*minimum),'distributed exact SVG source stroke');return sum(vals)
 for index,(a,(tag,attrs,txt,paint))in enumerate(zip(q['kids'],expected)):
  need(a['tag']==tag and a['owner']is True and a['css']['visibility']=='visible'and a['css']['opacity']=='1'and all(a['attrs'].get(k)==v for k,v in attrs.items()),'exact native SVG element identity/shape '+tag+str(attrs))
  if not paint:continue
  color=palette[paint];bg=palette['paper'];need(max(abs(x-y)for x,y in zip(color,bg))>=25 or paint=='paper','source SVG contrast')
  if tag=='text':
   need(a['text']==txt and rgb(a['css']['fill'])==color,'exact native SVG label and source palette')
   need(a['css']['font'].split(',')[0].strip().strip(chr(34))=='Twentieth Century'and a['css']['weight']=='400','exact canonical source SVG chart font');key,size=fontkey(a['css'],q['fonts']);members=a['glyphs'];need(''.join(g['char']for g in members)==txt,'exact SVG native per-character roster');last=None
   for member_index,g in enumerate(members):
    if g['char'].isspace():continue
    r=g['rect'];start=g['start'];end=g['end'];e=g['extent'];need(abs(start[1]-float(attrs['y']))<.02 and abs(end[1]-start[1])<.02 and end[0]>start[0]and (last is None or start[0]>=last-.1),'native SVG anchored baseline and ordered advance');last=end[0]
    need(abs((e[0]*t[0]+t[4])-r[0])<=1.0 and abs(e[2]*t[0]-r[2])<=1.0 and abs(e[1]*t[3]+t[5]-r[1])<=1.0 and abs(e[3]*t[3]-r[3])<=1.0,'exact anchored native SVG glyph Range/CTM')
    box=glyph_box(r,clip,im);need(tuple(box)not in used,'separate source SVG native pixel crop');used.add(tuple(box))
    try:ink_support(im,box,g['char'],key,max(8,size*t[0]),color,bg)
    except AssertionError:
     need(id=='aria-diagram'and triangle_footer_scope(case,row,side,index,attrs,a,txt,member_index,g,key,size,t)and narrow_triangle_footer_dot(im,box,g['char'],key,max(8,size*t[0]),color,bg),'exact narrow light original triangle footer LCD middle-dot, source member/anchor/Range and native pixels')
    glyphs+=1
  elif tag=='line':
   need(rgb(a['css']['stroke'])==color,'exact SVG stroke class color');seg=tuple(float(attrs[k])for k in ('x1','y1','x2','y2'))
   if paint=='grid':
    need(a['css']['strokeWidth']=='1px'and a['css']['dash']=='none','exact source grid line width/style');support+=grid_stroke_support(im,clip,t,seg,color,bg,lambda x,y:known_grid_overlap(expected,index,x,y,t[0]))
   else:support+=segment(*seg,color)
  elif tag=='path':
   need(rgb(a['css']['stroke'])==color and a['css']['strokeWidth']=='1px'and a['css']['dash']=='none','exact source triangle grid color/width/style');support+=sum(grid_stroke_support(im,clip,t,seg,color,bg,lambda x,y:known_grid_overlap(expected,index,x,y,t[0]))for seg in ((48,149,288,149),(148,56,148,204)))
  elif tag=='rect':
   x,y,w,h=(float(attrs[k])for k in('x','y','width','height'))
   if paint=='paper':
    need(rgb(a['css']['fill'])==color and all(hit(u,v,color)for u,v in ((5,100),(410,100),(410,350),(5,350))),'native chart source matte distributed pixel');support+=4
   else:
    need(rgb(a['css']['stroke'])==color and a['css']['fill']=='none'and a['css']['strokeWidth']=='3.5px'and a['css']['dash']==('10px, 5px'if paint=='b'else'none'),'actual exact gate source boundary paint/dash')
    support+=sum(segment(*pts,color,.30)for pts in ((x,y,x+w,y),(x+w,y,x+w,y+h),(x+w,y+h,x,y+h),(x,y+h,x,y)))
  elif tag=='circle':
   x,y,r=(float(attrs[k])for k in ('cx','cy','r'))
   if a['attrs'].get('class','').startswith(('point-selected','point-coincident')):
    need(rgb(a['css']['stroke'])==color and a['css']['fill']=='none','source distinct ring stroke');vals=[hit(x+r*math.cos(i*math.pi/8),y+r*math.sin(i*math.pi/8),color)for i in range(16)];need(sum(vals)>=8,'actual distributed source selection ring');support+=sum(vals)
   else:
    need(rgb(a['css']['fill'])==color,'exact native point or triangle marker fill');vals=[hit(x+u*r,y+v*r,color,0)for u,v in ((0,0),(.2,0),(-.2,0),(0,.2),(0,-.2),(.25,.25),(-.25,-.25))];need(sum(vals)>=4,'actual multiple source marker interior samples');support+=sum(vals)
 need(glyphs>0 and support>20,'complete native SVG source pixels and typography');return glyphs
def table_verify(root,rows,theme,s):
 d=rows[0]['dimensions'];maximum=max(0,d['scroll'][0]-d['client'][0]);offsets=sorted(set([*range(0,maximum+1,max(1,d['client'][0]-16)),maximum]));need(d['rows']==25 and {(r['row'],r['offset'])for r in rows}=={(i,x)for i in range(25)for x in offsets}and len(rows)==25*len(offsets),'complete native table row/horizontal tile roster')
 data=[['ID','X','Y','In A','In B','Derived set']]+[[v['id'],str(v['x']),str(v['y']),'Yes'if v['a']else'No','Yes'if v['b']else'No','Included'if v['member']else'Excluded']for v in report(s)['records']]
 bg,target=paper_ink(theme);seen=set();required=set()
 for row in rows:
  im=image_bytes(root,row);r=row['actual'];idx=row['row'];clip=row['clip'];bg,target=paper_ink(theme);bg=((35,34,32)if theme=='dark'else(238,232,220))if idx>0 and data[idx][0]==s['selected']else bg;need(row['dimensions']==d and r['row']==idx and r['left']==row['offset']and r['top']==0 and r['tag']=='TR'and r['connected']and r['within'],'exact native scroll-row owner')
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
CRITICAL_DOM={'aria':'ARTICLE','aria-viewport':'DIV',DOC:'CANVAS','aria-diagram':'svg','aria-status':'P','aria-result':'P','aria-asset':'P','aria-part-info':'P','aria-part':'SELECT','aria-label-toggle':'INPUT','aria-asset-mode':'SELECT','aria-reset':'BUTTON','aria-json':'BUTTON','aria-point-review':'SECTION',DESK:'CANVAS','aria-point-plot':'svg','aria-point-authority':'STRONG','aria-point-controls':'FIELDSET','aria-point-focus':'SELECT','aria-point-condition':'SELECT','aria-point-view':'SELECT','aria-point-point':'SELECT','aria-point-reading':'OUTPUT','aria-point-comparison':'P','aria-point-selection':'P','aria-point-provenance':'P','aria-point-file':'INPUT','aria-point-record-table':'TBODY','aria-point-save':'BUTTON','aria-point-report':'BUTTON','aria-point-swap':'BUTTON','aria-point-reset':'BUTTON','aria-point-claim':'BUTTON','aria-point-overview':'BUTTON','aria-point-cards':'BUTTON'}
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
   if k!='aria':need(ix['aria'] in ancestors(r),'actual exhibit ancestry '+k)
   if k.startswith('aria-point-')and k!='aria-point-review':need(ix['aria-point-review']in ancestors(r),'actual record desk ancestry '+k)
  need(ix['aria-viewport']in ancestors(ix[DOC]),'actual documentary canvas owned by source viewport')
  file=ix['aria-point-file'];label=rr[file['parent']];need(file['inputType']=='file'and label['tag']=='LABEL'and q['file']=={'input':file['rect'],'label':label['rect']},'actual file input and immediate native label')
  table=ix['aria-point-record-table'];table_owner=[t for t in ancestors(table)if t['tag']=='DIV'and 'ap-scroll'in t['cls'].split()];need(len(table_owner)==1 and rr[table['parent']]['tag']=='TABLE','exact native record scroll owner and typed table')
  if snap is not None:
   witness=snap[q['snapshot']];need(witness['page']==q['page']and witness['theme']==q['theme']and witness['name']==q['name']+':layout','actual census source document and exact theme')
  for r in rr:
   need(r['connected'] is True and type(r['scroll'])is int and type(r['client'])is int and len(r['rect'])==6 and all(math.isfinite(x)for x in r['rect'])and (r['parent'] is None or type(r['parent'])is int and 0<=r['parent']<r['i']),'native exact connected DOM node/ancestry')
   if r['display']=='none' or r['visibility']!='visible'or r['rect'][2]==0 or r['rect'][3]==0:continue
   if r['id']in critical and r['id']!='aria-point-record-table':
    for t in ancestors(r):
     if t['overflowX']in('hidden','clip'):need(t['rect'][0]-1<=r['rect'][0]and r['rect'][4]<=t['rect'][4]+1,'critical source owner cannot be clipped by native ancestor')
   # Every visibly overflowing DOM node must be contained by a named native scroll owner, not merely within the document width.
   if r['rect'][0]>=0 and r['rect'][4]<=q['client']+.01:continue
   ancestor=r['parent'];valid=False
   while ancestor is not None:
    t=rr[ancestor]
    if t['tag']=='DIV'and (t==table_owner[0]or 'e-over'in t['cls'].split()and ix['aria']in ancestors(t)and any(u['parent']==t['i']and u['tag']=='TABLE'for u in rr))and t['overflowX']in('auto','scroll')and t['rect'][0]>=0 and t['rect'][4]<=q['client']+.01 and t['scroll']>t['client']:valid=True;break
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
 need(g['kind']==k and g['page']==a['page']and g['frame']==a['frame']and g['loader']==a['loader']and g['scene']==cam['scene']and g['context']==cam['context'],'native same-document actual scene geometry')
 h=nearest(cam,g,*q['point']);need(h and equal_numeric(h,q['hit']),'independent reciprocal actual ray geometry')
 owner=expected['geometry'][geometry_asset(g)][h['mesh']]['owner'];need(owner==q['action'],'exact nearest original or authored source owner')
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
 if k=='desk'and owner:
  need(a['ledger']['authority']==z['ledger']['authority']=='Exclusive writer'and n['lease']==a['lease'],'actual native source ray owns exclusive writer')
  bracket_write(transport,a,z,transition(state(a['raw']),owner),used)
 else:
  unchanged(a,z,'passive/original documentary never writes fictional source ledger')
  if k=='documentary':need(drawing_view(z)==owner.split(':')[1]if owner and owner.startswith('select:')else drawing_view(a)==drawing_view(z),'exact original native drawing-only action')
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
 elif k=='unheld':
  moves=[x for x in e if x['type']=='pointermove'and x['stage']=='early'and x['trusted']and x.get('pointerId')==d['pointerId']and x.get('buttons')==0];need(len(moves)==1 and moves[0]['id']==DESK and moves[0]['canvasCurrent']and moves[0]['ordinal']>d['ordinal']and q['afterCamera']['matrix']==cam['matrix'] and q['afterCamera']['projection']==cam['projection'],'actual genuine unheld native source camera motion refused')
 else:
  up=ptr(e,t,DESK,*q['point'],'pointerup');need(len(up)==1 and up[0]['pointerId']==d['pointerId'],'actual postdeparture matching native release')
  depart=[x for x in e if d['ordinal']<x['ordinal']<up[0]['ordinal'] and x['trusted']and ((x['type']=='blur'and x['targetWindow']and not x['targetDocument'])or(x['type']=='visibilitychange'and x['targetDocument']and not x['targetWindow']and x['hidden']))]
  need(depart and q['afterCamera']['matrix']==cam['matrix']and q['afterCamera']['projection']==cam['projection']and snap[q['departed']]['ordinal']>depart[0]['ordinal'],'genuine isolated native focus/visibility departure')
  pre=[x for x in e if d['ordinal']<x['ordinal']<depart[0]['ordinal'] and x['trusted']and x.get('pointerId')==d['pointerId']]
  need(not any(x['type']in('pointercancel','pointerleave','lostpointercapture')or x['type']=='pointermove'and(x['id']!=DESK or math.hypot(x['x']-d['x'],x['y']-d['y'])>5 or t!='touch'and x.get('buttons')!=1)for x in pre),'no alternative earlier native cancellation')
def native_part_change(a,z,part,events):
 need(a['documentary']['part']!=part and z['documentary']['part']==part and len(z['documentary']['partInfo'])>10,'actual distinct original documentary part label')
 e=[x for x in events if x['type']=='change'and x['stage']=='early'and x['id']=='aria-part'];need(len(e)==1 and e[0]['tag']=='SELECT'and e[0]['trusted']is True and e[0]['selectCurrent']is True and e[0]['selectValue']==part,'exact single trusted source select change with actual value')
 return True
def action_verify(q,snap,gs,transport,expected,used):
 k=q['kind']
 if k in ('drag','touchCancel','focus','unheld'):nonaction_verify(q,snap,gs,transport);return
 if k in ('part','partPrime'):
  a,z=snap[q['before']],snap[q['after']];p=q['id'];native_part_change(a,z,p,between(a,z,transport))
  unchanged(a,z,'documentary part change does not write fictional state');need(drawing_view(a)==drawing_view(z),'documentary part change preserves original triangle')
  camera_snapshot(q['camera'],z,doc(transport,z)[2]);check_preset(q['camera'],'documentary','front'if p=='stand'else'exterior'if p in('left_shell','right_shell','opaque_front')else'desk',expected);return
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
  unchanged(a,z,'native chooser cancellation no write');need(any(x['type']=='cancel'and x['trusted']and x['id']=='aria-point-file'and not x.get('files')for x in between(a,z,transport)),'actual native chooser cancel and empty native FileList')
 elif k=='consent':
  need(a['ledger']['modal']and not z['ledger']['modal'],'actual native modal before and after replacement');need(any(x['type']=='click'and x['trusted']and x['id']=='aria-point-accept'for x in between(a,z,transport)),'actual trusted affirmative source consent')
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
ROLE_TAGS={'h1.pageTitle':'H1','#aria-status':'P','#aria-asset':'P','#aria-result':'P','#aria-part-info':'P','#aria-point-reading':'OUTPUT','#aria-point-comparison':'P','#aria-point-selection':'P','#aria-point-provenance':'P','#aria-point-authority':'STRONG'}
def source_image_owner(q,selector):
 need(q['connected']is True and q['ownerDocument']is True,'connected current exact image native DOM owner')
 if selector in ROLE_TAGS:need(q['tag']==q['rootTag']==ROLE_TAGS[selector]and (q['id']==selector[1:]if selector.startswith('#')else'pageTitle'in q['classes']),'exact typed source role')
 elif selector in ('#'+DOC,'#'+DESK):need(q['tag']=='CANVAS'and q['id']==selector[1:],'exact source canvas owner')
 elif selector in ('#aria-diagram','#aria-point-plot'):need(q['tag']=='svg'and q['id']==selector[1:],'exact source SVG owner')
 elif selector=='.ap-io label:has(#aria-point-file)':need(q['tag']=='LABEL','exact source file label')
 elif selector.startswith('#aria img['):need(q['tag']=='IMG'and q['photo']['owner']is True,'exact source original SVG image owner')
 else:need(False,'unrecognized native image owner')
def exact_photo(im,row,p,d):
 import cairosvg
 q=row['detail'];f=q['photo'];m=re.fullmatch(r'#aria img\[src\$="(original-front|original-work)\.svg"\]',row['selector']);need(m is not None,'exact original authored SVG selector')
 path='/equipment/07-10/'+m[1]+'.svg';raw=pathlib.Path('public'+path).read_bytes();source=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=raw))).convert('RGB')
 need(f['complete']is True and f['src']==p['origin']+path and f['owner']is True and [f['width'],f['height']]==list(source.size)==[760,450]and f['fit']=='fill'and f['padding']=='0px'and f['border']=='0px','actual original authored diagram image owner')
 ids=[i for i in d['ids']if p['requests'][i]['url']==f['src']and p['requests'][i]['type']=='Image'];need(len(ids)==1 and p['bodies'][ids[0]]['sha256']==SHA(raw)and p['bodies'][ids[0]]['bytes']==len(raw),'actual exact source SVG response')
 r=q['rect'];w,h=r['width'],r['height'];need(abs(w/h-760/450)<.015,'exact source SVG image aspect');clip=row['clip'];pix=source.load();groups=[]
 for i in range(8):
  for j in range(6):
   aa=[];bb=[]
   for u in (.2,.5,.8):
    for v in (.2,.5,.8):
     X=int(r['x']+(i+u)*w/8)-clip[0];Y=int(r['y']+(j+v)*h/6)-clip[1];need(0<=X<im.width and 0<=Y<im.height,'actual source image sample enclosure');sx=min(759,max(0,int((X+clip[0]+.5-r['x'])*760/w)));sy=min(449,max(0,int((Y+clip[1]+.5-r['y'])*450/h)));aa.append(im.getpixel((X,Y)));bb.append(pix[sx,sy])
   groups.append(sum(abs(sum(a[k]for a in aa)/9-sum(b[k]for b in bb)/9)for k in range(3))/3)
 need(sum(groups)/len(groups)<=14 and sum(x<=22 for x in groups)>=40 and max(groups)<=55,'actual distributed source authored SVG image support');return True
def current_frame_rect(frame,camera):
 a,b=frame['rect'],camera['rect'];x,y=frame['scroll'];u,v=camera['scroll'];need(all(math.isfinite(t)for t in (x,y,u,v)),'finite exact native scroll')
 need(equal_numeric([a['width'],a['height'],a['x']+x,a['y']+y],[b['width'],b['height'],b['x']+u,b['y']+v]),'same document-space source-owned native current viewport and CSS extent')
 return True
def matte_palette(theme):return (232,223,206)if theme=='light'else(48,47,45)
def color_distance(a,b):return max(abs(x-y)for x,y in zip(a,b))
def exact_pair_image(root,row,other,g,h,snap):
 a=row['detail']['camera'];b=other['detail']['camera'];theme=row['detail']['theme'];opp='dark'if theme=='light'else'light'
 need(other['name']==opp+row['name'][len(theme):]and other['selector']==row['selector']and other['kind']=='webgl'and other['detail']['theme']==opp and row['clip']==other['clip'] and row['page']==other['page'],'exact matched other-theme native source model image')
 fields=('matrix','projection','inverse','position','zoom','aspect','fov','rect','scroll','backing','scene','camera','context','rendererCanvas','kind')
 need(all(a[k]==b[k]for k in fields)and {k:v for k,v in g.items()if k!='id'}=={k:v for k,v in h.items()if k!='id'},'exact same current independent source projection and geometry across themes');need(row['detail'].get('floatingLabelBefore',None)==row['detail'].get('floatingLabelAfter',None)and other['detail'].get('floatingLabelBefore',None)==other['detail'].get('floatingLabelAfter',None),'stable paired native source label receipts')
 aa=snap[row['nativeBefore']];bb=snap[other['nativeBefore']]
 need((aa['page'],aa['loader'],aa['frame'],aa['documentToken'],aa['executionContext'],aa['raw'])==(bb['page'],bb['loader'],bb['frame'],bb['documentToken'],bb['executionContext'],bb['raw'])and aa['theme']==theme and bb['theme']==opp,'same actual source context/raw across exact other-theme model')
 return image_bytes(root,other),opp
def paired_material_support(mesh,here,there,other_theme):
 # Finite source-independently verified materials only. A dark original
 # surface or constant plaque color can coincide with one matte, not both.
 name=mesh['name'];mat=mesh['material']
 approved=(mat=='1e242d' and name in ('drawing_display_1','select_AB_1','select_BC_1','select_CA_1','desk_3','opaque_front_1'))or (name,mat)in (('Purple_continuous_arched_top_shell','6f7195'),('Left_arched_cover_base_hidden_join','454866'),('Browser_batch_·_Light_neutral_static_off-white_outer_panel','eae8e1'),('stand_1','6e7ba2'),('right_shell_1','c6d2d7'),('Fictional point tray base','373631'))or (mat=='ffffff'and (name in ('Current abstract record plaque','X axis','Y axis','Tray identity')or name in ['Control Gate_'+k for k in REGIONS]or name in ['Control '+k for k in ('Focus_left','Focus_right','Swap_pair','View_union','View_intersection','View_A-only','View_B-only')]))
 if not approved or color_distance(there,matte_palette(other_theme))<12:return False
 if color_distance(here,there)<=4:return True
 # Same source material under identical pose and lights composited against
 # the two exact native mattes: solve alpha from both RGB observations.
 other=matte_palette(other_theme);own=matte_palette('dark'if other_theme=='light'else'light')
 delta=[b-a for a,b in zip(own,other)];actual=[b-a for a,b in zip(here,there)]
 beta=sum(x*y for x,y in zip(delta,actual))/sum(x*x for x in delta);alpha=1-beta
 if not .20<=alpha<=1 or max(abs(x-beta*y)for x,y in zip(actual,delta))>2:return False
 f1=[(v-beta*b)/alpha for v,b in zip(here,own)];f2=[(v-beta*b)/alpha for v,b in zip(there,other)]
 return all(-2<=v<=257 for v in f1+f2)and color_distance(f1,f2)<=2/alpha

def overlay_texture_support(im,clip,c,g,side,theme):
 # Exact detached source plane geometry and immutable source texture mapping.
 matches=[(i,m)for i,m in enumerate(g['meshes'])if m['name']=='Original detached abstract drawing overlay'and m['material']=='ffffff']
 need(len(matches)==1,'exact original detached overlay plane')
 idx,m=matches[0];paper=matte_palette(theme);dark=theme=='dark';ink=(240,231,213)if dark else(48,45,40)
 def projected(x,y):
  a,b,z=project(c,point(m['matrix'],[(x/440-.5)*.359,(.5-y/278)*.200,0]));return a,b,z
 def ink_pixels(x,y,color):
  a,b,z=projected(x,y);X=math.floor(a)-clip[0];Y=math.floor(b)-clip[1]
  if not(0<=X<im.width and 0<=Y<im.height and -1<z<1):return []
  d=sum((v-w)**2 for v,w in zip(color,paper));out=[]
  for dx in (-1,0,1):
   for dy in (-1,0,1):
    px,py=X+dx,Y+dy
    if not(0<=px<im.width and 0<=py<im.height):continue
    pix=im.getpixel((px,py));alpha=sum((v-b)*(a-b)for v,a,b in zip(pix,color,paper))/d;err=max(abs(v-(b+(a-b)*alpha))for v,a,b in zip(pix,color,paper))
    if .10<=alpha<=1.05 and err<=10:out.append((px,py))
  if not out:return []
  hit=nearest(c,g,a,b)
  if not hit or hit['mesh']!=idx:return []
  # A matching pixel must itself project to the exact same nearest source mesh.
  return [(px,py)for px,py in out if (h:=nearest(c,g,clip[0]+px+.5,clip[1]+py+.5))and h['mesh']==idx]
 for k in ('AB','BC','CA'):
  a,b=TRI[k[0]],TRI[k[1]];color=((231,184,120)if dark else(146,90,37))if k==side else ((167,182,179)if dark else(100,124,131));support=set();bands=set()
  for i in range(2,19):
   f=i/20;px=209+21*(a[0]+(b[0]-a[0])*f);py=174-21*(a[1]+(b[1]-a[1])*f);hits=ink_pixels(px,py,color)
   if hits:support.update(hits);bands.add(i//6)
   if len(support)>=3 and len(bands)>=2:break
  need(len(support)>=3 and len(bands)>=2,'exact source overlay projected distinct triangle stroke '+k)
 # Independently pinned source font canvas title and current side/length.
 # Sample only actual source glyph mask cores, not arbitrary ink.
 for text,y,size,key in [('IMMUTABLE TRIANGLE',33,24,'Twentieth Century/700'),(side+'  |  '+str({'AB':8,'BC':6,'CA':10}[side])+' drawing units',261,20,'Twentieth Century/400')]:
  font=ImageFont.truetype(FONT_PATHS[key],size);mask=Image.new('L',(440,278));ImageDraw.Draw(mask).text((24,y),text,font=font,fill=255,anchor='ls');support=set();bands=set();extent=font.getlength(text)
  for band in range(3):
   found=False
   for x in range(max(0,int(24+band*extent/3)),min(440,int(24+(band+1)*extent/3)+1),3):
    for yy in range(max(0,y-size),min(278,y+4),3):
     if mask.getpixel((x,yy))<150:continue
     hits=ink_pixels(x,yy,ink)
     if hits:support.update(hits);bands.add(band);found=True;break
    if found:break
  need(len(support)>=3 and len(bands)>=2,'exact projected native original overlay title/footer contrasting pinned glyph support')
 return True
def floating_label_geometry(q,a,z,c,expected):
 before=q['floatingLabelBefore'];after=q['floatingLabelAfter']
 if c['kind']=='desk':
  need(before is None and after is None,'no foreign documentary floating label on detached tray')
  return None
 need(before==after and isinstance(before,dict),'exact native source label before/after same compositor')
 v=before;d=a['documentary'];need(d==z['documentary']and v['id']=='aria-part-label'and v['tag']=='DIV'and v['owner']is True and v['parent']=='aria-viewport'and v['canvas']==DOC and v['checked']is d['label'] and v['theme']==a['theme'],'exact source-owned native floating label, current selection and theme')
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
  source_image_owner(q,row['selector']);r=q['rect'];need(q['theme']==theme and row['clip']==[max(0,math.floor(r['x'])),max(0,math.floor(r['y'])),math.ceil(r['x']+r['width']),math.ceil(r['y']+r['height'])],'exact native source owner crop enclosure')
 else:
  r=row['actual'];need(r['ownerTag']=='DIV'and 'ap-scroll'in r['ownerClass'].split()and r['ownerConnected']is True and r['ownerTable']=='aria-point-record-table'and r['documentOwner']is True,'exact actual record table scroll owner')
  x,y,w,h=r['rect'];rx,ry,rw,rh=r['rowRect'];need(row['clip'][0]==max(0,math.floor(x))and row['clip'][1]==math.floor(ry)and row['clip'][2]<=math.ceil(x+w)and row['clip'][3]==math.ceil(ry+rh),'actual table tile exact owner crop enclosure')
 if k=='webgl':
  c=q['camera'];cb=q['cameraBefore'];kind=c['kind'];id=c['rendererCanvas'];camera_check(c,kind);camera_snapshot(cb,a,ev);camera_snapshot(c,z,ev);stable_camera(cb,c)
  need(not any(x['id']==id and a['ordinal']<x['ordinal']<z['ordinal']for x in ev['frames'])and cb['renderOrdinal']==c['renderOrdinal'],'static native screenshot no source draw or clear between pre/post source camera/snapshot')
  need(geometry is not None and geometryBefore is not None and geometry['id']==q['geometry']and geometryBefore['id']==q['geometryBefore']and geometry['id']!=geometryBefore['id']and {k:v for k,v in geometry.items()if k!='id'}=={k:v for k,v in geometryBefore.items()if k!='id'}and geometry['raw']==a['raw']==z['raw'],'exact current pre/post native screenshot source geometry unchanged')
  need(c['context']==a['graphics'][id]['context']==z['graphics'][id]['context'],'actual source image same owned native context')
  ev=doc(transport,a)[2];frames=[x for x in ev['frames']if x['id']==id and x['kind']=='clear'and x['ordinal']<=z['ordinal']];need(frames and frames[-1]['context']==c['context']and equal_numeric(frames[-1]['color'],expected['matte'][theme],2e-7),'actual image latest native source clear/matte');draws=[x for x in ev['frames']if x['id']==id and x['kind']=='draw'and frames[-1]['ordinal']<x['ordinal']<=z['ordinal']];need(draws and draws[-1]['ordinal']==c['renderOrdinal']and draws[-1]['context']==c['context']and draws[-1]['bound']['scene']==c['scene']and draws[-1]['bound']['camera']==c['camera']and equal_numeric(draws[-1]['bound']['matrix'],c['matrix'])and equal_numeric(draws[-1]['bound']['projection'],c['projection'])and draws[-1]['actual']==c['backing']and draws[-1]['raw']==a['raw']and draws[-1]['writes']==a['writes']and draws[-1]['lease']==a['lease']and current_frame_rect(draws[-1],c),'exact latest source-owned native draw/current scene camera context viewport backing raw and lease')
  palette=(232,223,206)if theme=='light'else(48,47,45);pixels=im.getdata();matte=sum(max(abs(x-y)for x,y in zip(s,palette))<=4 for s in pixels);distinct=len({s for s in pixels});need(matte>=.02*im.width*im.height and distinct>40,'actual visible native model plus matching matte and nonflat geometry')
  need(geometry is not None and geometry['scene']==c['scene']and geometry['context']==c['context'],'actual image same independently verified source scene')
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
    if mesh['name']=='Original detached abstract drawing overlay'and mesh['material']=='ffffff':continue
    if paired_material_support(mesh,p,other.getpixel((X,Y)),other_theme):
     a1,a2=distributed[group];distributed[group]=(a1,a2+1)
  if not sufficient():
   # Only the exact two-theme matte drawing plane, with actual projected
   # source ink proof, can support the remaining near-matte points.
   matches=[x for x in near if x[1]['name']=='Original detached abstract drawing overlay'and x[1]['material']=='ffffff']
   if matches:
    need(overlay_texture_support(im,clip,c,geometry,drawing_view(a),theme),'exact source overlay material and texture')
    for group,mesh,X,Y,p in matches:
     a1,a2=distributed[group];distributed[group]=(a1,a2+1)
  need(sufficient(),'distributed actual model interior and exterior matte support across projected source geometry')
 elif k=='photo':
  exact_photo(im,row,p,d)
 elif k=='file':
  need(q['input']['id']=='aria-point-file'and q['input']['type']=='file'and q['input']['tag']=='INPUT'and contains([q['rect'][k]for k in ('x','y','width','height')],q['input']['rect'],1),'actual complete native contained chooser image')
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
  marker=[name for name,tokens in [('documentary',('Original detached abstract drawing overlay','Original metric GLB loaded')),('desk',('Fictional point tray base','FICTIONAL POINTS / NO SAMPLE')),('state',('facsaria-fictional-points-','facsaria-fictional-point-report-'))]if all(t in text for t in tokens)]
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
 # Exact third actual RED was independently retrieved/verified by both
 # jobs, and cannot be overwritten by this distinct first-natural run.
 expectedThird=json.loads('{"run":53055772894,"head":"5e34709c8de523e3d4b07cacd16cc0d01590c0df","branch":"equipment/qa-07-10-facsaria-third-df4ccd","jobs":{"capture (gl)":[164288620018,"success"],"capture (pointer)":[164288620250,"success"],"capture (narrow_768)":[164288620324,"success"],"capture (viewport)":[164288620332,"success"],"capture (consent)":[164288620343,"success"],"capture (lifecycle)":[164288620350,"success"],"capture (narrow_390)":[164288620391,"success"],"capture (narrow_320)":[164288620393,"success"],"capture (focus)":[164288620394,"success"],"capture (visual)":[164288620414,"success"],"capture (integrity)":[164288620444,"success"],"capture (authority)":[164288620507,"success"],"capture (normal)":[164288620530,"success"],"strict-union":[164291465804,"failure"]},"artifacts":{"facsaria-0710-consent":[18368065031,3758189,"sha256:3c47783ac9b5efa2ee6361a147be0fafd3a1f5d00fa8868efad5a75faa1ae13e"],"facsaria-0710-strict-union":[18368042339,3167097,"sha256:0d392143efea9c1415a0c855ea507e55aa2f8ef0b00ab2b7b47c7a09669c53b6"],"facsaria-0710-integrity":[18367816650,3670728,"sha256:c61ada4ae40da68a62a202bcf8a68fd5a326816bcfbfea4d468fd701c477a002"],"facsaria-0710-normal":[18367787390,6777455,"sha256:af14e0dd72d572477c7c0a4ecc8e32144681fd242fbd20d41b9b26534951eb5b"],"facsaria-0710-focus":[18367741517,4856472,"sha256:9e0c6ee34d161415b45c09df21ce31204c18001a6bc3fa1f1f12aa4e48603018"],"facsaria-0710-visual":[18367656348,23022968,"sha256:ff0ba230d3fc2715fda9fa8aaf31d7195e8c856b3b63d7f62488ff78db6ed107"],"facsaria-0710-gl":[18367586508,3632778,"sha256:b2de48b9a8c3dd1e1ba2755f934725ef638cd4cc2b863cf489ddab44dc16934e"],"facsaria-0710-narrow_768":[18367252560,18394089,"sha256:d38b4f411625bb096b6f37114914422a15fd3fe049d4b93cffec8ecd93229992"],"facsaria-0710-lifecycle":[18367118987,4185967,"sha256:f1a7b2c2123ed80404c01a99bd9aeff000a16479b1ec459ec9d6dd625149030a"],"facsaria-0710-authority":[18367097564,4139150,"sha256:89568cde9cb86e5ed9bf49bc81b8d3c53160c751823e9b48e0c7110e07b3ae4e"],"facsaria-0710-pointer":[18366989738,5382883,"sha256:0d8c2ec018eb6412b54adc14ebe895d569e1debe56565ee4fcb78b9fd891916b"],"facsaria-0710-viewport":[18366569254,3740901,"sha256:fb5937ec867f8a1177cc7bdc05d3352ce869c184535bb358f1948cdd5a1f68b1"],"facsaria-0710-narrow_390":[18366244962,15335527,"sha256:ddc00e1f65ec7111d72bcea449d246b98f251ed3c76a7fe31232c885e379a410"],"facsaria-0710-narrow_320":[18366244932,14131502,"sha256:276b99561fa0a20e247a04a85aa829032fd762f553f067d642efd7426b7d98ee"]},"conclusion":"failure"}')
 for n in ('verified.json','strict-union.zip'):
  need((root/'prior-third'/n).read_bytes()==(independent/'prior-third'/n).read_bytes(),'exact retained previous third official RED history '+n)
 need(read(root/'prior-third'/'verified.json')==expectedThird,'exact third terminal official run/head/jobs/artifacts RED roster')
 rawThird=(root/'prior-third'/'strict-union.zip').read_bytes()
 need((len(rawThird),SHA(rawThird))==(3167097,'0d392143efea9c1415a0c855ea507e55aa2f8ef0b00ab2b7b47c7a09669c53b6'),'exact third terminal strict RED artifact bytes')
 for n in ('verified.json','strict-union.zip'):
  need((root/'prior-second'/n).read_bytes()==(independent/'prior-second'/n).read_bytes(),'exact retained previous second official RED history '+n)
 for n in ('verified.json','normal.zip','strict-union.zip'):
  a=root/'prior-first'/n;b=independent/'prior-first'/n;need(a.read_bytes()==b.read_bytes(),'exact retained previous official RED history '+n)
 b=root/'browser';status=read(b/'status.json');need(status=={'case':case,'revision':revision,'error':None,'pageerrors':[]},'official native case producer status')
 expected=read(independent/'expected24.json');need(equal_numeric(read(root/'expected24.json'),expected)and equal_numeric(read(root/'expected22.json'),expected),'actual independent dual Node geometry and canonical oracle')
 need(expected['source']['three']=='182'and expected['source']['modelBytes']==103416 and expected['source']['modelSha']=='602625c0aca389c5b3c2885f23b9b727ddca5123647f8e0b37341758511fc61c'and expected['source']['historyBytes']==93626 and expected['source']['historySha']=='03baf425e1620ce381f630a43f1380dd64b3fc5d75e0cad4ba5cdb00c183965b'and expected['source']['historyRawSha']=='7d61ad11cf23d879aedccfa8a370fc3493d03bba0a10e943e70ebb83d51107bc','exact pinned original and installed historical donor')
 for row in expected['fixtures']:need(row['sha256']==SHA(json.dumps(report(state(row['raw'])),ensure_ascii=False,separators=(',',':')).encode()),'independent source fixture canonical report hash')
 need(len(expected['fixtures'])==4800 and len({r['raw']for r in expected['fixtures']})==4800,'independent all4800 source record configurations')
 build=read(independent/'built-index.json');sites=read(independent/'scan.json');need(read(root/'built-index.json')==build and read(root/'graph.json')==read(independent/'graph.json')and read(root/'scan.json')==sites,'independent standard rebuilt exact emitted route/AST closure and compiled source sites')
 need(len(sites)==7 and {q['phase']+':'+q['kind']for q in sites}=={'render:desk','render:documentary','ray:desk','ray:documentary','write:desk','blob:desk','blob:documentary'},'exact native structural source call roster')
 need(read(root/'compiled'/'route-graph.json')==read(root/'graph.json') and read(independent/'compiled'/'route-graph.json')==read(independent/'graph.json'),'same raw retained and independently parsed exact route graph');compiled_receipt(root,independent,sites)
 minifier=read(root/'minifier-fixture.json');need(minifier==read(independent/'minifier-fixture.json')and minifier['version']=='0.25.12'and [(x['type'],x['raw'],x['decoded'])for x in minifier['rows']]==[('UnaryExpression','!0',True),('UnaryExpression','!1',False)]and [(r['file'],r['classes'])for r in minifier['markerMinified']]==[('client.mjs',['documentary']),('point-rig.mjs',['desk']),('point-client.mjs',['state'])] and all(type(r['bytes'])is int and r['bytes']>0 and re.fullmatch(r'[0-9a-f]{64}',r['sha256'])for r in minifier['markerMinified']) and minifier['combinedClasses']==['documentary','desk','state'] and sorted(q for r in minifier['markerMinified']for q in r['sites'])==['desk-blob','desk-ray','desk-render','desk-write','documentary-blob','documentary-ray','documentary-render'],'exact independent lock-pinned actual minifier fixture syntax and source identities')
 sourcepins=read(root/'source-pins.json');need(sourcepins==read(pathlib.Path(__file__).with_name('source-pins.json'))==read(independent/'source-pins.json')and len(sourcepins)==73,'exact source pin roster retained');pins={q['path']:q for q in sourcepins}
 for p,q in pins.items():
  raw=pathlib.Path(p).read_bytes();need(len(raw)==q['bytes']and SHA(raw)==q['sha256']and hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==q['git'],'independent raw source pin '+p)
 lineage=read(root/'lineage.json');need(lineage==read(independent/'lineage.json')and lineage['base']==BASE and lineage['baseTree']==BASE_TREE and lineage['sourceTree']==SOURCE_TREE and lineage['qa']==revision and lineage['sourceCommit']=='df4ccddcd03fbeaa368e532856cb507576192229','exact approved direct-source and first natural isolated QA lineage')
 natural=read(root/'first-natural-event.json');need(natural=={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':revision,'ref':BRANCH}and natural['created']is True and natural['forced']is False and natural['deleted']is False,'exact first natural branch event')
 for version in ('22','24'):
  tap=(root/('source'+version+'.tap')).read_text();need(re.search(r'^# tests 49$',tap,re.M)and re.search(r'^# pass 49$',tap,re.M)and re.search(r'^# fail 0$',tap,re.M)and re.search(r'^# cancelled 0$',tap,re.M)and re.search(r'^# skipped 0$',tap,re.M),'exact dual source49 TAP')
  orig=(root/('original'+version+'.tap')).read_text();need(re.search(r'^# pass 3$',orig,re.M)and re.search(r'^# fail 0$',orig,re.M),'original exact model/drawing source tests')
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
  e=between(a,z,transport);selected=[x for x in e if x['type']=='change'and x['id']=='aria-point-file'and x['trusted']and len(x.get('files',[]))==1];need(len(selected)==1,'exact native file selection')
  f=selected[0]['files'][0];need(f['name']==q['name']and f['size']==len(raw)and abs(f['lastModified']-q['mtimeNs']/1e6)<=2,'exact native selected file identity/bytes');unchanged(a,z,'file selection itself cannot write')
  ev=doc(transport,a)[2];reads=[x for x in ev['fileReads']if selected[0]['ordinal']<x['ordinal']<z['ordinal']and x['name']==q['name']];need(len(reads)==1 and reads[0]['documentToken']==a['documentToken']and reads[0]['size']==len(raw)and reads[0]['lastModified']==f['lastModified']and selected[0]['ordinal']<reads[0]['ordinal']<reads[0]['resolvedOrdinal']<z['ordinal']and base64.b64decode(reads[0]['base64'],validate=True)==raw and reads[0]['raw']==reads[0]['resolvedRaw']==a['raw']and reads[0]['writes']==reads[0]['resolvedWrites']==a['writes']and reads[0]['lease']==reads[0]['resolvedLease']==a['lease']==lease_at(ev,reads[0]['ordinal'])==lease_at(ev,reads[0]['resolvedOrdinal']) and reads[0]['units']==reads[0]['resolvedUnits']==units(a['raw']),'actual native File read exact bytes and current lease')
  need(any(x['type']=='click'and x['trusted']and x['id']=='aria-point-file'and x['ordinal']<selected[0]['ordinal']for x in e),'actual native file chooser click before selection')
  if q['name']=='valid-import.json':
   x=next(y for y in actions if y['kind']=='consent');before,after=snap[x['before']],snap[x['after']];need(z['ordinal']<=before['ordinal']and before['raw']==a['raw'],'exact current offered file linked to affirmative modal')
   s=state(raw.decode());s['revision']=state(before['raw'])['revision']+1;bracket_write(transport,before,after,s,used)
   ev=doc(transport,a)[2];modals=[x for x in ev['modals']if reads[0]['resolvedOrdinal']<x['ordinal']<after['ordinal']];need([x['method']for x in modals]==['showModal','close']and modals[0]['before']is False and modals[0]['after']is True and modals[1]['before']is True and modals[1]['after']is False and all(x['id']=='aria-point-consent'and x['documentToken']==a['documentToken']and x['raw']==a['raw']and x['writes']==a['writes']and x['lease']==a['lease']for x in modals)and modals[0]['afterOrdinal']<before['ordinal']<modals[1]['ordinal']and all(lease_at(ev,x['ordinal'])==a['lease']for x in modals),'actual exact selected file opens current modal then native consent closes')
   need(not any(x['id']=='aria-point-file'and x['type']in('change','cancel')and x['trusted']and selected[0]['ordinal']<x['ordinal']<after['ordinal']for x in ev['events']),'no later selection/cancellation invalidates current offered file')
  elif q['name'].startswith('bad-'):need(not z['ledger']['modal']and 'Import refused:'in z['ledger']['status'],'actual malformed file refusal')
 for q in downloads:
  a,z=snap[q['before']],snap[q['after']];unchanged(a,z,'native export cannot write')
  raw=(b/q['file']).read_bytes();need((len(raw),SHA(raw))==(q['bytes'],q['sha256']),'exact downloaded native file bytes')
  sel=q['selector'];kind='documentary'if sel=='#aria-json'else'desk';s=state(a['raw'])
  if kind=='documentary':
   ev=doc(transport,a)[2];rev=1
   timeline=[(x['ordinal'],x['type'],x['id'])for x in ev['events']if x['stage']=='early'and x['trusted']and x['ordinal']<a['ordinal']and (x['type']=='change'and x['id']=='aria-side'or x['type']=='click'and x['id']=='aria-reset')]
   timeline += [(x['ordinal'],'ray','triangle')for x in ev['nativeHits']if x['kind']=='documentary'and x['ordinal']<a['ordinal']and x['hit']and x['hit']['owner']]
   for _,typ,id in sorted(timeline):rev=1 if id=='aria-reset'else rev+1
   want=drawing(drawing_view(a),rev);filename=want['sourceId']+'-'+want['side']+'-length.json';want_bytes=(json.dumps(want,ensure_ascii=False,indent=2)+'\n').encode()
  elif sel=='#aria-point-save':want_bytes=canonical(s).encode();filename='facsaria-fictional-points-'+str(s['revision'])+'.json'
  else:need(sel=='#aria-point-report','known exact report export');want_bytes=(json.dumps(report(s),ensure_ascii=False,indent=2)+'\n').encode();filename='facsaria-fictional-point-report-'+str(s['revision'])+'.json'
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
  a1,z1=snap['normal-start'],snap['drawing-BC'];a2,z2=snap['triangle-BC:after'],snap['drawing-CA'];need(drawing_view(z1)=='BC'and drawing_view(z2)=='CA'and any(x['trusted']and x['type']=='change'and x['id']=='aria-side'for x in between(a1,z1,transport))and any(x['trusted']and x['type']=='click'and x['id']=='aria-reset'for x in between(a2,z2,transport)),'actual original direct triangle controls');unchanged(a1,z1,'original selection no record write');unchanged(a2,z2,'original reset no record write')
  need(rn=={'doc-AB','doc-BC','doc-CA','doc-display','doc-passive','desk-passive','desk-point',*['desk-condition-'+c for c in REGIONS],*['desk-'+x for x in('Focus_left','Focus_right','Swap_pair','View_union','View_intersection','View_A-only','View_B-only')]}and ak=={'partPrime':1,'part':9,'historyPassive':1}and [x['id']for x in actions if x['kind'] in('partPrime','part')]==['select_CA','stand','left_shell','right_shell','opaque_front','desk','drawing_display','select_AB','select_BC','select_CA']and len(downloads)==4,'complete actual original/installed/source control roster')
 elif case=='pointer':need(rn=={*['pointer-desk-'+x for x in('mouse','pen','touch')],*['pointer-doc-'+x for x in('mouse','pen','touch')],'touch-recovery'}and ak=={'drag':1,'touchCancel':1,'unheld':2},'complete native pointer, drag, cancel and unheld camera roster')
 elif case=='focus':
  need(ak=={'focus':3}and rn=={'focus-recovery-'+x for x in ('mouse','pen','touch')},'complete native focus recovery roster');controls=read(b/'focus-controls.json');need(len(controls)==9,'actual native X11 focus control roster')
  for x in controls:need(x['window']==x['focused']and x['nativeTitle']and x['targetId'] and ((x['target']=='source'and x['source']['focused'])or(x['target']=='peer'and x['peer']['focused']and(not x['source']['focused']or x['source']['hidden']))),'native actual OS focus and Document visibility')
  driver=read(root/'focus-driver.json');need(driver['originalSHA256']=='71aab16b0912f23cb9aa3095b8072bfc6fbd6e47e4e13a7be3684b796aa1cd28'and driver['patchedSHA256']=='13b187fcf0558fb182751ada23d5864f5ba1daba7a7b5b585cfd7a7b974c63cd'and SHA((root/'focus-crPage-original.js').read_bytes())==driver['originalSHA256']and SHA((root/'focus-crPage-patched.js').read_bytes())==driver['patchedSHA256'],'exact independent focus-only driver patch')
 elif case=='authority':
  need(ak=={'authority':1}and rn=={'writer-condition','exclusive-successor'},'complete native authority roster')
  a,z=snap['peer-denied-before'],snap['peer-denied-after'];unchanged(a,z,'native denied peer no write');need(z['ledger']['authority']=='Read only' and 'No exclusive lock'in z['ledger']['status'],'actual peer denial')
 elif case=='consent':
  need(ak=={'chooserCancel':1,'consent':1}and len(files)==5 and len(downloads)==2 and snap['import-reload']['raw']==snap['valid-accepted']['raw'],'complete native file/consent/reload roster')
  a,z=snap['valid-cancel.json:after'],snap['dialog-rejected'];unchanged(a,z,'native reject');need(a['ledger']['modal']and not z['ledger']['modal']and any(x['trusted']and x['type']=='click'and x['id']=='aria-point-reject'for x in between(a,z,transport)),'exact actual native reject')
 elif case=='gl':need(ak=={'gl':3}and {q['name']for q in actions}=={'delayed-documentary','ledger-live','documentary-live'},'complete actual native GL roster')
 elif case=='lifecycle':need(ak=={'lifecycle':1}and rn=={'lifecycle-write','lifecycle-successor'},'complete actual native lifecycle')
 elif case=='integrity':
  a,z=snap['corrupt-start'],snap['integrity-recovered'];need(a['raw']=='wrong\x00\ud800\n'and a['writes']==z['writes']==0 and len(downloads)==1 and any(q['type']=='storage'and q['trusted']and q.get('storageLocal')and q.get('key')==KEY and q.get('oldValue')==a['raw']and q.get('newValue')==z['raw']for q in between(a,z,transport)),'actual lossless corrupt source raw/peer recovery')
 elif case=='viewport':need(ak=={'viewport':10}and {(q['canvas'],q['name'])for q in actions}=={(i,n)for i in(DOC,DESK)for n in ('collapsed','positive','fractional','subpixel','recovered')},'complete both-source native layout intervention cases')
 else:
  need(ak=={'visualCam':12}and len(roles)==20 and len([q for q in images if q['kind']=='webgl'])==12 and len([q for q in images if q['kind']=='chart'])==6 and len([q for q in images if q['kind']=='file'])==2 and len([q for q in images if q['kind']=='photo'])==4,'exact both-theme complete source visual roster')
  layout_checks(layout,case,snap)
  want={(theme+'-'+asset+'-'+view,'#'+id,'webgl')for theme in('light','dark')for asset,id,views in [('direct',DOC,('bench','desk')),('history',DOC,('bench','front')),('desk',DESK,('overview','cards'))]for view in views}
  for theme in ('light','dark'):
   want.update((theme+'-triangle-'+v,'#aria-diagram','chart')for v in('CA','AB'));want.add((theme+'-point-plot','#aria-point-plot','chart'));want.add((theme+'-file-control','.ap-io label:has(#aria-point-file)','file'))
   want.update((theme+'-photo-'+v,'#aria img[src$="'+v+'.svg"]','photo')for v in('original-front','original-work'))
   want.update((theme+'-role-'+v.replace('#','').replace('.','-'),v,'role')for v in ROLE_TAGS)
  ordinary=[(x['name'],x['selector'],x['kind'])for x in images if x['kind']!='table'];need(len(ordinary)==len(want)and set(ordinary)==want and len({x['name']for x in images})==len(images),'exact source visual names/selectors and theme roster')
  need({(x['name'],x['selector'])for x in roles}=={(n,v)for n,v,k in want if k=='role'},'exact typed native role census')
  need(all(x['selector']=='.ap-scroll:has(#aria-point-record-table)'and re.fullmatch(r'(light|dark)-table-0-\d+-\d+',x['name'])for x in images if x['kind']=='table'),'exact native table owner/name roster')
  pre=read(b/'preassert.json');verify_preassert(pre,images)
  for q in images:
   action=next((x for x in actions if x['kind']=='visualCam'and x['name']==q['name']),None);g=gs[action['geometry']]if action else None
   if action:need(action['geometry']==q['detail']['geometry']and equal_numeric(action['camera'],q['detail']['camera']),'exact actual captured model camera and geometry')
   gb=gs[q['detail']['geometryBefore']]if action else None;pair=None;pg=None
   if action:
    theme=q['detail']['theme'];opp='dark'if theme=='light'else'light';matches=[x for x in images if x['name']==opp+q['name'][len(theme):]];need(len(matches)==1,'exact counterpart model image');pair=matches[0];pg=gs[pair['detail']['geometry']]
   im=image_verify(b,q,snap,transport,expected,g,gb,pair,pg);a=snap[q['nativeBefore']];theme=a['theme'];need(q['name'].startswith(theme+'-'),'actual image theme')
   if q['kind']=='chart':glyphs+=chart_verify(im,b,q,a,case)
   elif q['kind']=='role':
    d,l=a['documentary'],a['ledger'];want={'h1.pageTitle':'BD FACSAria II','#aria-status':d['status'],'#aria-asset':d['asset'],'#aria-result':d['drawing'],'#aria-part-info':d['partInfo'],'#aria-point-reading':l['reading'],'#aria-point-comparison':l['comparison'],'#aria-point-selection':l['selection'],'#aria-point-provenance':l['provenance'],'#aria-point-authority':l['authority']}[q['selector']]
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
  bodies={ENTRY:b'<script type="module" src="/_astro/a.js"></script>','/_astro/a.js':b'const a="Original metric GLB loaded",b="Original detached abstract drawing overlay"','/_astro/helper.js':b'export const h=1'}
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
 a=state(None);r=report(dict(a,left='W',right='E'));pos(r['members']['intersection']==['P13','P14','P15'],'closed shared boundary and coincident identities')
 for left in REGIONS:
  for right in REGIONS:
   for focus in ('left','right'):
    for mode in MODES:
     for id in IDS:
      q=dict(a,left=left,right=right,focus=focus,view=mode,selected=id);r=report(state(canonical(q)));need(r['selected']['id']==id and len(set(r['derivedRecord']['ids']))==len(r['derivedRecord']['ids']),'exact independent lattice matrix')
 pos(True,'all4800 independent lattice combinations')
 for k,v in [('revision',True),('revision',1.5),('left',['W']),('right','bad'),('focus','unknown'),('view','wrong'),('selected','P25'),('equipment','foreign'),('schema','foreign')]:neg(lambda k=k,v=v:state(canonical(dict(a,**{k:v}))),'invalid canonical member '+k)
 for raw in [canonical(a)+' ',canonical(a).replace('"revision":0','"revision":0,"revision":0'),canonical(report(a))]:neg(lambda raw=raw:state(raw),'noncanonical source')
 pos(transition(a,['condition','C'])['left']=='C'and transition(a,['condition','C'])['right']=='C','identical rectangle slots valid')
 pos(transition(a,['point','P15'])['selected']=='P15'and transition(a,['swap'])['left']=='C','exact source action')
 for side,length in [('AB',8),('BC',6),('CA',10)]:pos(drawing(side,1)['length']==length,'original immutable triangle')
 for act in [['point','bad'],['condition','bad'],['swap',1],['unknown']]:neg(lambda act=act:transition(a,act),'unknown point action')
 origin='http://127.0.0.1:1234';docurl=origin+ROOT;parent='/_astro/simulator.Exact.js';asset='/equipment/07-10/bd-facsaria-ii.glb'
 graph={ENTRY:{'edges':[dict(parent=ENTRY,path=parent,url=parent,kind='html-script')]},parent:{'edges':[dict(parent=parent,path=asset,url=asset,kind='explicit-loader',loaderMethod='loadAsync',callStartLine=0,callStartColumn=100,callEndLine=0,callEndColumn=145)]},asset:{}}
 req=dict(url=origin+asset,type='Fetch',initiator={'type':'script','url':origin+parent,'lineNumber':0,'columnNumber':110});live={ENTRY:{ROOT},parent:{parent},asset:{asset}}
 pos(exact_parent(req,asset,asset,origin,graph,docurl,live),'exact original native typed GLB loader')
 for typ in ('Image','Script','XHR'):neg(lambda typ=typ:exact_parent(dict(req,type=typ),asset,asset,origin,graph,docurl,live),'wrong loader type')
 for col in (99,146,999):neg(lambda col=col:exact_parent(dict(req,initiator=dict(req['initiator'],columnNumber=col)),asset,asset,origin,graph,docurl,live),'wrong loader coordinate')
 for path in ('/simulations/crystal-palace/working-models/07-10.glb.gz',):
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
 b=dict(kind='desk',canvas=DESK,documentToken='D',currentCanvas=True,ordinal=1,context=1,scene='scene-one',camera='camera-one')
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
 q={'type':'Fetch','timestamp':20,'order':1};r={'type':'Fetch','timestamp':22,'order':2};f={'time':21,'order':3}
 pos(native_transport_order(q,r,f),'actual callback chronology permits independent backend finish timestamp before response notification')
 for attr,value in [('type','Image'),('type',''),('type',None),('timestamp',19),('timestamp',math.nan),('order',True),('order',1),('order',3)]:
  w=dict(r,**{attr:value});neg(lambda w=w:native_transport_order(q,w,f),'forged native response '+attr)
 neg(lambda:native_transport_order(q,r,dict(f,time=19)),'native backend finish before request')
 neg(lambda:native_transport_order(q,r,dict(f,order=2)),'native finish notification before/equal response')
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
 A=canonical(dict(state(None),revision=1,left='N'));B=canonical(dict(state(None),revision=2,left='E'));url='http://127.0.0.1:4000'+ROOT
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
 # Exact one-unit source grid coverage model, with independently pinned paper
 # and stroke colors and angular alignment. An erased/shifted/color-deformed
 # candidate must fail even if it has visually similar nearby content.
 paper=(232,223,206);color=(149,139,120);t=[.6,0,0,.6,10.15,0];seg=(0,5,0,75);clip=[0,0,40,60]
 def stripe(center,stroke,w=.6):
  im=Image.new('RGB',(40,60),paper)
  for x in range(40):
   a=max(0,min(x+1,center+w/2)-max(x,center-w/2));pix=tuple(round(p+(c-p)*a)for p,c in zip(paper,stroke))
   for y in range(60):im.putpixel((x,y),pix)
  return im
 im=stripe(10.15,color);pos(grid_stroke_support(im,clip,t,seg,color,paper,lambda x,y:False)>=8,'actual finite antialias palette coverage and center')
 for candidate in (Image.new('RGB',(40,60),paper),stripe(12.15,color),stripe(10.15,(90,160,90)),stripe(10.15,color,1.6)):
  neg(lambda candidate=candidate:grid_stroke_support(candidate,clip,t,seg,color,paper,lambda x,y:False),'erased shifted wrong color or wrong width source grid')
 # Exact later dashed boundary only when a stroke dash or endpoint footprint
 # intersects the source sample; gaps remain subject to actual grid evidence.
 exp=[('line',{},None,'grid'),('rect',{'x':'0','y':'0','width':'30','height':'20'},None,'b')]
 pos(known_grid_overlap(exp,0,4,0,1)and not known_grid_overlap(exp,0,12.5,0,1)and not known_grid_overlap(exp,0,15,8,1),'exact later dashed gate only masks its actual source stroke')
 mesh={'name':'drawing_display_1','material':'1e242d'}
 pos(paired_material_support(mesh,(48,47,45),(48,47,45),'light'),'source dark material exact same actual color with contrasting other-theme background')
 pos(paired_material_support({'name':'Fictional point tray base','material':'373631'},(53,52,48),(191,184,169),'light'),'actual paired fractional source edge cross-theme RGB coverage proof')
 neg(lambda:need(paired_material_support(mesh,(48,47,45),(232,223,206),'light'),'erased source both mattes'),'both flat mattes refuse exact paired coverage')
 for M,here,there,opp in [(dict(mesh,name='foreign'),(48,47,45),(48,47,45),'light'),(dict(mesh,material='ffffff'),(48,47,45),(48,47,45),'light'),(mesh,(48,47,45),(232,223,206),'light'),(mesh,(48,47,45),(57,47,45),'light'),(mesh,(48,47,45),(48,47,45),'dark')]:
  neg(lambda M=M,here=here,there=there,opp=opp:need(paired_material_support(M,here,there,opp),'invalid source mate'),'foreign material, mismatched pixel, flat counterpart or same matte refused')
 with tempfile.TemporaryDirectory()as name:
  d=pathlib.Path(name);im=Image.new('RGB',(12,12),(48,47,45));buffer=io.BytesIO();im.save(buffer,format='PNG');raw=buffer.getvalue()
  for n in ('whole.png','crop.png'):(d/n).write_bytes(raw)
  fields=('matrix','projection','inverse','position','zoom','aspect','fov','rect','scroll','backing','scene','camera','context','rendererCanvas','kind')
  camPair={k:[1]for k in fields};D={'camera':camPair,'theme':'dark','floatingLabelBefore':None,'floatingLabelAfter':None};L={**D,'theme':'light'}
  row=dict(name='dark-desk-cards',selector='#'+DESK,kind='webgl',detail=D,clip=[0,0,12,12],page=0,nativeBefore='d')
  other=dict(row,name='light-desk-cards',detail=L,nativeBefore='l',file='crop.png',full='whole.png',bytes=len(raw),sha256=SHA(raw),fullSha256=SHA(raw))
  g={'id':0,'raw':A,'meshes':[{'name':'Fictional point tray base','material':'373631'}]};h=dict(g,id=1)
  snap0={'page':0,'loader':'loader','frame':'frame','documentToken':'doc','executionContext':1,'raw':A,'theme':'dark'};snaps={'d':snap0,'l':dict(snap0,theme='light')}
  pos(exact_pair_image(d,row,other,g,h,snaps)[1]=='light','exact matched source-owned counterpart camera and raw geometry')
  for field,val in [('matrix',[2]),('projection',[2]),('context',2),('rect',[2])]:
   bad=copy.deepcopy(other);bad['detail']['camera'][field]=val;neg(lambda bad=bad:exact_pair_image(d,row,bad,g,h,snaps),'foreign paired native camera '+field)
  neg(lambda:exact_pair_image(d,row,dict(other,name='light-desk-overview'),g,h,snaps),'wrong source counterpart view')
  neg(lambda:exact_pair_image(d,row,other,g,dict(h,meshes=[]),snaps),'wrong source counterpart geometry')
  neg(lambda:exact_pair_image(d,row,other,g,h,{'d':snap0,'l':dict(snaps['l'],raw=B)}),'wrong source counterpart current durable raw')
  neg(lambda:exact_pair_image(d,row,dict(other,sha256='0'*64),g,h,snaps),'wrong native counterpart compositor bytes')
 # The exact original detached 3D plane is tested using an independently
 # constructed synthetic perspective camera and CPU texture; this is not a
 # new native observation. Both expected title and triangle/footer must exist.
 I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];C=I.copy();C[14]=1;f=1/math.tan(math.radians(30)/2);N=.01;F=8;aa=-(F+N)/(F-N);bb=-2*F*N/(F-N);P=[f,0,0,0,0,f,0,0,0,0,aa,-1,0,0,bb,0];V=[1/f,0,0,0,0,1/f,0,0,0,0,0,1/bb,0,0,-1,aa/bb]
 cam=dict(matrix=C,projection=P,inverse=V,rect=dict(x=0,y=0,width=500,height=500,right=500,bottom=500));gg={'meshes':[dict(name='Original detached abstract drawing overlay',material='ffffff',visible=True,itemSize=3,side=0,uuid='plane',matrix=I,inverse=I,position=[-.1795,-.1,0,.1795,-.1,0,.1795,.1,0,-.1795,.1,0],index=[0,1,2,0,2,3])]}
 def texture(remove=None,offset=0):
  tex=Image.new('RGB',(440,278),paper);draw=ImageDraw.Draw(tex)
  for k in ('AB','BC','CA'):
   if remove==k:continue
   a,b=TRI[k[0]],TRI[k[1]];draw.line([(209+21*a[0]+offset,174-21*a[1]),(209+21*b[0]+offset,174-21*b[1])],fill=(146,90,37)if k=='CA'else(100,124,131),width=5 if k=='CA'else 2)
  if remove!='title':draw.text((24,33),'IMMUTABLE TRIANGLE',font=ImageFont.truetype(FONT_PATHS['Twentieth Century/700'],24),fill=(48,45,40),anchor='ls')
  if remove!='footer':draw.text((24,261),'CA  |  10 drawing units',font=ImageFont.truetype(FONT_PATHS['Twentieth Century/400'],20),fill=(48,45,40),anchor='ls')
  im=Image.new('RGB',(500,500),paper);P0=project(cam,[-.1795,.1,0]);P1=project(cam,[.1795,-.1,0]);bounds=tuple(round(v)for v in (P0[0],P0[1],P1[0],P1[1]));im.paste(tex.resize((bounds[2]-bounds[0],bounds[3]-bounds[1]),Image.Resampling.BILINEAR),(bounds[0],bounds[1]));return im
 # Independent source-owned projected label rectangle; actual pixel/glyph
 # proof is still mandatory separately in floating_label_check.
 camLabel=dict(cam,kind='documentary')
 dd={'assetMode':'history','part':'history-0','partInfo':'Model identity · Installed historical visual identity label; no instrument control.','label':True};snapshot={'documentary':dd,'theme':'dark'}
 v=dict(id='aria-part-label',tag='DIV',owner=True,parent='aria-viewport',canvas=DOC,checked=True,theme='dark',hidden=False,text='Model identity',position='absolute',pointerEvents='none',zIndex='1',visibility='visible',opacity='1',display='block',rect={'x':200,'y':228,'width':100,'height':20},viewport=[0,0,500,500],client=[500,500],left='250px',top='250px',transform='matrix(1, 0, 0, 1, -50, -22)',background='rgb(38, 37, 35)',border='rgb(213, 196, 165)')
 q={'floatingLabelBefore':v,'floatingLabelAfter':copy.deepcopy(v)};expect={'labelAnchors':{'history':{'history-0':[0,0,0]}}}
 pos(floating_label_geometry(q,snapshot,snapshot,camLabel,expect)==(200,228,100,20),'exact current source label native anchor and transform')
 pos(label_pixel_owned((200,228,100,20),210,235,(38,37,35),'dark')and label_pixel_owned((200,228,100,20),200.5,235,(213,196,165),'dark'),'exact source native panel and border pixels')
 pos(label_pixel_owned((200,228,100,20),210,235,(131,129,124),'light')and label_pixel_owned((200,228,100,20),200.5,235,(143,140,131),'light'),'exact common-channel source paper/ink and edge border antialias')
 for X,Y,pix in [(210,235,(245,17,100)),(200.5,235,(245,17,100)),(210,235,(255,241,230))]:
  neg(lambda X=X,Y=Y,pix=pix:need(label_pixel_owned((200,228,100,20),X,Y,pix,'light'),'invalid source label convex RGB'),'foreign label color or border interior')

 neg(lambda:need(label_pixel_owned((200,228,100,20),210,235,(213,196,165),'dark'),'foreign interior border'),'border color confined to exact edge unless indistinguishable from text blend')
 for X,Y,pix in [(199,235,(38,37,35)),(210,235,(255,0,0)),(210,235,(0,0,0))]:neg(lambda X=X,Y=Y,pix=pix:need(label_pixel_owned((200,228,100,20),X,Y,pix,'dark'),'foreign label sample'),'foreign outside or nonpalette label pixel')
 for k,x in [('owner',False),('parent','foreign'),('text','foreign'),('hidden',True),('checked',False),('left','251px'),('top','10px'),('background','rgb(48,47,45)'),('transform','matrix(1, 0, 0, 1, 0, 0)'),('rect',dict(x=0,y=0,width=500,height=500))]:
  q2={'floatingLabelBefore':dict(v,**{k:x}),'floatingLabelAfter':dict(v,**{k:x})};neg(lambda q2=q2:floating_label_geometry(q2,snapshot,snapshot,camLabel,expect),'forged/native label '+k)
 neg(lambda:floating_label_geometry({'floatingLabelBefore':v,'floatingLabelAfter':dict(v,text='other')},snapshot,snapshot,camLabel,expect),'label changed across actual compositor interval')
 pos(overlay_texture_support(texture(),[0,0,500,500],cam,gg,'CA','light'),'exact source UV triangle/title/footer positive modeled plane')
 for bad in ('AB','BC','CA','title','footer'):
  neg(lambda bad=bad:overlay_texture_support(texture(bad),[0,0,500,500],cam,gg,'CA','light'),'missing exact source overlay '+bad)
 neg(lambda:overlay_texture_support(texture(offset=35),[0,0,500,500],cam,gg,'CA','light'),'shifted source overlay drawing')
 pa={'documentary':{'part':'select_CA'}};pz={'documentary':{'part':'stand','partInfo':'Instrument stand original furniture'}};pe={'type':'change','stage':'early','id':'aria-part','tag':'SELECT','trusted':True,'selectCurrent':True,'selectValue':'stand'}
 pos(native_part_change(pa,pz,'stand',[pe]),'distinct native original part change')
 neg(lambda:native_part_change(pz,pz,'stand',[]),'initial stand selected no-op cannot pass native part change')
 neg(lambda:native_part_change(pa,pz,'stand',[pe,pe]),'multiple native select change events cannot claim exact single change')
 for attr,value in [('trusted',False),('selectValue','desk'),('selectCurrent',False)]:
  neg(lambda attr=attr,value=value:native_part_change(pa,pz,'stand',[dict(pe,**{attr:value})]),'invalid native part change '+attr)
 own='retired-D';old=canonical(dict(state(None),revision=1));new=canonical(dict(state(None),revision=2))
 e={'documentToken':own,'leaseEvents':[{'documentToken':own,'ordinal':1,'token':1,'stage':'request','name':KEY,'mode':'exclusive','ifAvailable':True},{'documentToken':own,'ordinal':2,'token':1,'stage':'callback','name':KEY,'mode':'exclusive','granted':True},{'documentToken':own,'ordinal':4,'token':1,'stage':'callback-settled'}],'events':[{'ordinal':3,'type':'storage','stage':'early','trusted':True,'storageLocal':True,'key':KEY,'targetWindow':True,'lease':1,'oldValue':old,'newValue':new}]}
 s={'ordinal':5,'raw':new,'ledger':{'status':'Peer storage transition retired authority; reload to request fresh authority.','authority':'Read only'}}
 pos(retired_display_raw(s,e)==old,'exact old writer retains authentic prior record after peer change')
 for attr,value in [('lease',99),('trusted',False),('key','foreign')]:
  q=copy.deepcopy(e);q['events'][0][attr]=value;neg(lambda q=q:retired_display_raw(s,q),'forged prior retired writer peer event '+attr)
 neg(lambda:retired_display_raw(dict(s,ledger=dict(s['ledger'],authority='Exclusive writer')),e),'retired source cannot claim current writer authority')
 # Exact actual-shaped isolated triangle footer native LCD member.
 text='Abstract triangle · drawing units';pa=[232,223,206];ink=[48,45,40];img=Image.new('RGB',(4,13),tuple(pa))
 actual=[(232,223,201),(202,158,115),(119,124,147),(202,215,206),(232,223,195),(185,127,72),(60,79,115),(190,212,206)]
 for i,v in enumerate(actual):img.putpixel((i%4,4+i//4),v)
 args=([0,0,4,13],'·','Twentieth Century/400',11.0446875,ink,pa)
 pos(narrow_triangle_footer_dot(img,*args),'exact isolated light native triangle footer LCD middle-dot')
 for desc,bad in [('blank',Image.new('RGB',(4,13),tuple(pa))),('solid',Image.new('RGB',(4,13),tuple(ink))),('foreign',Image.new('RGB',(4,13),(255,0,255))),('mirror',img.transpose(Image.Transpose.FLIP_LEFT_RIGHT)),('vertical mirror',img.transpose(Image.Transpose.FLIP_TOP_BOTTOM))]:
  neg(lambda bad=bad:need(narrow_triangle_footer_dot(bad,*args),'opaque dot proof'),'forged triangle footer dot '+desc)
 for dx,dy in [(1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1)]:
  bad=Image.new('RGB',(4,13),tuple(pa));bad.paste(img,(dx,dy));neg(lambda bad=bad:need(narrow_triangle_footer_dot(bad,*args),'opaque dot proof'),'shifted triangle footer dot '+str((dx,dy)))
 for x in (1,2):
  for y in (4,5):
   bad=img.copy();bad.putpixel((x,y),tuple(pa));neg(lambda bad=bad:need(narrow_triangle_footer_dot(bad,*args),'opaque dot proof'),'erased exact LCD core pixel')
 for i,v in [(1,'x'),(2,'Arial/400'),(3,13.2),(4,(1,1,1)),(5,(48,47,45))]:
  bad=list(args);bad[i]=v;neg(lambda bad=bad:need(narrow_triangle_footer_dot(img,*bad),'opaque dot proof'),'foreign dot palette/font/member/size')
 t=[.6496875,0,0,.6496875,38.8046875,340.34375];g={'i':18,'char':'·','start':[158.0591583251953,231],'end':[162.0755157470703,231],'extent':[158.0591583251953,217.14718627929688,4.016354084014893,18.470417022705078],'rect':[141.49374389648438,481.42156982421875,2.609375,12]}
 a={'text':text,'path':[7],'owner':True,'ctm':t,'glyphs':[{'i':i,'char':c,'start':[45,231] if i==0 else [0,231]}for i,c in enumerate(text)]};a['glyphs'][18]=g
 row={'name':'light-triangle-AB','selector':'#aria-diagram','detail':{'theme':'light','chart':{'id':'aria-diagram','svg':True,'owner':True,'viewBox':'0 0 350 250','rect':[38.796875,340.34375,227.40625,162.421875],'kids':[{}]*13+[a]}}}
 sc=['narrow_320',row,'AB',13,{'x':'45','y':'231'},a,text,18,g,'Twentieth Century/400',17,t]
 pos(triangle_footer_scope(*sc),'exact source light narrow footer member context')
 for i,v in [(0,'narrow_390'),(2,'BC'),(3,12),(4,{'x':'46','y':'231'}),(6,'other'),(7,17),(9,'Arial/400'),(10,18),(11,[.65,0,0,.65,38.8,340.3])]:
  bad=list(sc);bad[i]=v;neg(lambda bad=bad:need(triangle_footer_scope(*bad),'source scope'),'foreign native footer source scope '+str(i))
 for k,v in [('i',17),('char','.'),('start',[161.,231]),('end',[165.,231]),('extent',[161.,217.147,4.016,18.470]),('rect',[142.49374389648438,481.42156982421875,2.609375,12])]:
  bad=list(sc);bad[8]=dict(g,**{k:v});neg(lambda bad=bad:need(triangle_footer_scope(*bad),'source scope'),'shifted/foreign footer glyph '+k)
 for k,v in [('name','light-triangle-BC'),('selector','#aria-point-plot')]:
  bad=list(sc);bad[1]=dict(row,**{k:v});neg(lambda bad=bad:need(triangle_footer_scope(*bad),'source scope'),'foreign footer row '+k)
 print(json.dumps({'positive':positive,'negative':negative,'scope':'modeled verifier adversaries, not native actual'}))
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--selftest',action='store_true');ap.add_argument('--input');ap.add_argument('--jobs');ap.add_argument('--revision');ap.add_argument('--run');ap.add_argument('--independent');a=ap.parse_args()
 if a.selftest:selftest();return
 root=pathlib.Path(a.input);ind=pathlib.Path(a.independent);jobs=read(a.jobs)['jobs'];need(len(jobs)==14 and len({j['id']for j in jobs})==14,'exact thirteen capture jobs plus strict union');official={j['name']:j for j in jobs};need(set(official)=={'strict-union',*['capture ('+c+')'for c in CASES]},'exact official job roster')
 need({p.name for p in root.iterdir()if p.is_dir()}=={'facsaria-0710-'+c for c in CASES},'exact thirteen actual artifact directories')
 rows=[]
 for case in CASES:
  job=official['capture ('+case+')'];need(job['conclusion']=='success'and str(job['run_id'])==a.run and job['head_sha']==a.revision and job['run_attempt']==1,'official first natural actual capture GREEN '+case)
  d=root/('facsaria-0710-'+case);runner=inventory(d);need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==a.run and runner['GITHUB_SHA']==a.revision and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_REF']==BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64'and bool(runner['RUNNER_NAME']),'exact actual official artifact runner identity')
  rows.append(verify(d,case,a.revision,ind))
 need(len(rows)==13,'all exact actual native case receipts');print(json.dumps({'revision':a.revision,'run':a.run,'rows':rows},indent=2))
if __name__=='__main__':main()
