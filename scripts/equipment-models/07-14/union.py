"""Independent additive actual-native QA verifier. No instrument or biological claim."""
import argparse,base64,copy,functools,hashlib,io,json,math,pathlib,re,sys,urllib.parse,subprocess
from fontTools.ttLib import TTFont
from collections import Counter
from PIL import Image,ImageDraw,ImageFont
from ray import nearest,ray as independent_ray,project,point
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/07-14/simulator/';ENTRY=ROOT+'index.html'
BRANCH='refs/heads/equipment/qa-07-14-tsx-third-f200dc'
BASE='297db965b87f77216791451dea6f39d837d3f4d6';BASE_TREE='a5c44951e5dce7673ced7994381c229e7c9ee720';SOURCE_TREE='f7c20ab768354363892a90740ae4e633a5bda43d'
KEY='bts.equipment.07-14.dry-archive.v1';DOC='tsx-model';DESK='tsx-archive-model'
PEER=b'<!doctype html><meta charset="utf-8"><title>TSX60086A QA independent peer</title><p>Independent storage peer only.</p>\n'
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
SLOTS=tuple('S%02d'%i for i in range(1,13));ITEMS=tuple('CARD-%02d'%i for i in range(1,9));PARENT='BTS-FICTIONAL-DRY-ARCHIVE-01'
def state(raw):
 if raw is None:return dict(schema='bts.tsx60086a.dry-archive.v1',equipment='07-14',revision=0,locations=list(SLOTS[:8]),selected=ITEMS[0],destination=SLOTS[8])
 need(type(raw)is str,'exact canonical archive state');s=json.loads(raw,object_pairs_hook=unique_pairs)
 need(type(s)is dict and list(s)==['schema','equipment','revision','locations','selected','destination']and s['schema']=='bts.tsx60086a.dry-archive.v1'and s['equipment']=='07-14'and type(s['revision'])is int and 0<=s['revision']<=2**53-1 and type(s['locations'])is list and len(s['locations'])==8 and len(set(s['locations']))==8 and all(z in SLOTS for z in s['locations']) and s['selected']in ITEMS and s['destination']in SLOTS and canonical(s)==raw,'strict canonical fictional archive state')
 return s
def transition(s,a):
 v=dict(s,locations=list(s['locations']));need(type(a)is list and len(a)in(1,2)and v['revision']<2**53-1,'typed dry archive action');k=a[0];arg=a[1]if len(a)==2 else None;v['revision']+=1
 if k=='item':need(arg in ITEMS,'known card');v['selected']=arg
 elif k=='slot':need(arg in SLOTS,'known slot');v['destination']=arg
 elif k=='move':need(len(a)==1 and v['destination'] not in v['locations'],'exact move to vacant location');v['locations'][ITEMS.index(v['selected'])]=v['destination']
 elif k=='reset':need(len(a)==1,'exact reset');v=dict(state(None),revision=v['revision'])
 else:raise AssertionError('unsupported source action')
 return state(canonical(v))
def report(s):
 rows=[dict(id=i,origin='FICTITIOUS-SOURCE-%02d'%(j+1),category=('K','L','M')[j%3],slot=s['locations'][j])for j,i in enumerate(ITEMS)]
 cells=[dict(id=id,item=next((r['id']for r in rows if r['slot']==id),None))for id in SLOTS];empty=[r['id']for r in cells if r['item']is None]
 counts=dict(declared=len(ITEMS),occupied=len(cells)-len(empty),empty=len(empty),slots=len(SLOTS));need(counts==dict(declared=8,occupied=8,empty=4,slots=12),'exact independent conservation')
 return dict(schema='bts.tsx60086a.dry-archive-report.v1',equipment='07-14',revision=s['revision'],parentId=PARENT,rows=rows,cells=cells,counts=counts,empty=empty,selected=rows[ITEMS.index(s['selected'])],destination=s['destination'],canMove=s['destination']in empty,scope='Fictional labeled dry cards in abstract slots. No real freezer model, stock, sample, temperature, thermal prediction or handling.',measured=False,prediction=False,calibrated=False,note='Read-only report. Only canonical state is portable.')
SHAPES={'strip':[80,20],'rectangle':[50,30],'square':[40,40]}
def drawing(view):
 shape,r=view;need(shape in SHAPES and r in('true','false'),'exact original fixed shape and orientation')
 orig=SHAPES[shape];a,b=orig[::-1]if r=='true'else orig;area=a*b;perimeter=2*(a+b)
 return {'schema':'bts.tsx60086a.detached-drawing.v1','equipment':'07-14','reference':{'id':'BTS-FIXED-RECTANGLES-01','revision':'1','shapes':SHAPES},'units':{'length':'mm','area':'mm²'},'provenance':'unrelated original fixed-shape drawing; no cabinet or inventory data','comparison':{'shape':shape,'degrees':90 if r=='true'else 0,'originalDimensionsMm':orig,'displayDimensionsMm':[a,b],'areaMm2':area,'perimeterMm':perimeter,'differenceAreaMm2':area-1600,'differencePerimeterMm':perimeter-160,'equalArea':area==1600}}
def drawing_view(s):return(s['documentary']['shape'],s['documentary']['rotated'])
def drawing_step(s,owner):
 shape,r=drawing_view(s);keys=list(SHAPES)
 return(keys[(keys.index(shape)+1)%3],r)if owner=='cycle'else(shape,'false'if r=='true'else'true')if owner=='rotate'else(shape,r)
def drawing_text(view):
 c=drawing(view)['comparison'];a,b=c['displayDimensionsMm'];signed=lambda v,u:'same'if not v else('+'if v>0 else'−')+str(abs(v))+' '+u
 return f"{a} × {b} mm · area {c['areaMm2']} mm² ({signed(c['differenceAreaMm2'],'mm²')}) · perimeter {c['perimeterMm']} mm ({signed(c['differencePerimeterMm'],'mm')})."
def equal_numeric(a,b,eps=2e-12):
 if type(a)is bool or type(b)is bool:return a is b
 if isinstance(a,(int,float))and isinstance(b,(int,float)):return math.isfinite(a)and math.isfinite(b)and abs(a-b)<=eps*max(1,abs(a),abs(b))
 if isinstance(a,list)and isinstance(b,list):return len(a)==len(b)and all(equal_numeric(x,y,eps)for x,y in zip(a,b))
 if isinstance(a,dict)and isinstance(b,dict):return set(a)==set(b)and all(equal_numeric(a[k],b[k],eps)for k in a)
 return a==b
def geometry_asset(g):return g['asset']if g['kind']=='documentary'else'desk'
def relocated(name,base,s):
 m=base['matrix'][:];i=base['inverse'][:];id=name.removeprefix('Item_').removeprefix('Card identifier ');j=SLOTS.index(s['locations'][ITEMS.index(id)]);x=(j%4-1.5)*.246;z=(j//4-1)*.238-.075-.018
 m[12]=x;m[14]=z
 for k in range(3):i[12+k]=-sum(i[4*j+k]*m[12+j]for j in range(3))
 return m,i
def geom_check(actual,expected):
 rows=actual['meshes'];asset=geometry_asset(actual);want=expected[asset];need(len(rows)==len(want)and len({m['uuid']for m in rows})==len(rows)and len({tuple(m['path'])for m in rows})==len(rows),'exact native mesh and owner path roster')
 s=state(actual['raw'])if asset=='desk'else None
 for m,w in zip(rows,want):
  n=w['name'];need(m['visible']is w['visible'] and m['name']==n and m['originalName']==w['originalName']and m['itemSize']==w['itemSize']==3 and m['side']==w['side']and m['index']==w['index'],'exact original/source mesh primitive and visibility '+n)
  matrix,inverse=relocated(n,w,s)if s and(n.startswith('Item_')or n.startswith('Card identifier '))else(w['matrix'],w['inverse'])
  need(m['position']==w['position']and equal_numeric(m['matrix'],matrix)and equal_numeric(m['inverse'],inverse),'exact original/independent geometry and transformation '+n)
  color=w['material']
  if s and n.startswith('Slot_') and n[5:]==s['destination']:color='d6ad6a'
  elif s and n.startswith('Item_') and n[5:]==s['selected']:color='f4e6be'
  elif s and n=='Move_card':color='d6ad6a'if s['destination']not in s['locations']else'968b77'
  need(m['material']==color,'exact actual source material '+n)
  text=tray_label(n)if s else None
  if text is not None:need(m.get('texture') is not None,'actual exact source-owned texture '+n);texture_pixels(m['texture'],m['uuid'],n)
  else:need(m.get('texture') is None,'no foreign source plaque texture on passive mesh')
 return want
def camera_check(c,kind):
 need(c['kind']==kind and c['rendererCanvas']==(DOC if kind=='documentary'else DESK)and c['nativeLost']is False and type(c['context'])is int,'exact actual renderer owner')
 b=c['rect'];need(all(math.isfinite(b[k])for k in ('x','y','width','height','right','bottom'))and b['width']>0 and b['height']>0 and equal_numeric(b['right'],b['x']+b['width'])and equal_numeric(b['bottom'],b['y']+b['height']),'exact native CSS rectangle')
 need(c['backing']==[math.floor(b['width']*c['pixelRatio']),math.floor(b['height']*c['pixelRatio'])]and min(c['backing'])>0 and equal_numeric(c['aspect'],b['width']/b['height'])and c['zoom']>0,'native backing and fractional projection')
 near,far=(.006,15)if kind=='documentary'else(.01,8);need((39 if kind=='documentary'else 42)<=c['fov']<180,'actual bounded adapted perspective')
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
DIRECT_VIEWS={'whole':([1.91,2.19,4.41],[.37,1,.042]),'front':([-.62,1.45,3.4],[0,.98,.24]),'rear':([.98,1.65,-3.9],[0,1,0]),'chart':([.85,1.21,1.16],[.892,1.018,.194])}
DIRECT_BOUNDS={'whole':[[-.569,0,-.487],[1.155,1.981,.537]],'front':[[-.569,0,-.487],[.54,1.981,.537]],'rear':[[-.569,0,-.487],[.54,1.981,.537]],'chart':[[.629,.790,.100],[1.155,1.277,.252]]}
HISTORY_BOUNDS=[[-1.00,-.00001,-1.098],[.135,1.981,-.084]]
HC=[(a+b)/2 for a,b in zip(*HISTORY_BOUNDS)]
HISTORY_VIEWS={'whole':([HC[0]+1.91,HC[1]+1.19,HC[2]+4.41],HC),'front':([HC[0]-.62,HC[1]+.45,HC[2]+3.4],HC),'rear':([HC[0]+.98,HC[1]+.65,HC[2]-3.9],HC)}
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
 f=max(39 if kind=='documentary'else 42,math.degrees(2*math.atan(t/.88)))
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
def verify_snap(s,case,transport):
 _,d,ev=doc(transport,s);need(s['rawUnits']==units(s['raw'])and type(s['ordinal'])is int and s['writes']==sum(w['ordinal']<s['ordinal']for w in ev['writes']),'exact raw and native product write prefix')
 if s['url'].endswith('/qa-peer.html'):return
 l=s['ledger'];q=s['documentary']
 if l['item'] is None:return
 if q['drawing'] is not None:need(q['drawing']==drawing_text(drawing_view(s)),'exact independently computed original shape readout')
 if l['reading']=='No verified archive.':
  need(case=='integrity'and s['raw']=='wrong\x00\ud800\n' and l['authority']=='Read only'and l['modelHidden']is True and l['item']==l['slot']==''and l['records']==[]and l['comparison']=='Current slot occupancy unknown.'and l['selection']=='Current card and destination unknown; no transfer.'and l['provenance']=='No verified source state for this browser.'and l['move']is True and all(l[k]is True for k in('controls','save','report','file')),'exact initial corrupt unknown presentation, no fabricated current state')
  need(l['grid']==[dict(id=i,text=i+' · Unknown',disabled=True,pressed='false')for i in SLOTS] and s['graphics'][DESK].get('draws',0)==0,'no unverified card scene or grid');return
 last=l['reading'].startswith('Last verified snapshot, not current · ')
 if last:
  need(l['authority']=='Read only' and l['selection']=='Current state unknown; no transfer.' and l['modelHidden']is False,'exact last verified not current presentation')
  changes=[x for x in ev['events']if x['type']=='storage'and x['stage']=='early'and x['ordinal']<s['ordinal']and x['trusted']is True and x.get('storageLocal')is True and x.get('key')==KEY and x.get('targetWindow')is True]
  need(changes,'last verified source presentation needs exact prior native peer transition')
  # The old writer retires at the first event while owning its current lease.
  owned=[x for x in changes if x.get('lease')is not None and x['lease']==lease_at(ev,x['ordinal'])]
  v=state((owned[0]if owned else changes[-1])['oldValue'])
 else:v=state(s['raw'])
 r=report(v);p=r['selected'];need(l['modelHidden']is False and (l['item'],l['slot'])==(v['selected'],v['destination']),'exact current source selectors')
 need(l['reading']==('Last verified snapshot, not current · 'if last else'')+p['id']+' · '+p['slot']+' → '+r['destination']+' · revision '+str(v['revision']),'exact current/last independent readout')
 need(l['comparison']==('Last verified counts · 'if last else'')+'8 occupied / 4 empty / 12 abstract slots','actual exact independent counts')
 selection='Current state unknown; no transfer.'if last else ('Destination empty; move available.'if l['authority']=='Exclusive writer'else'Destination empty in verified state; read only.')if r['canMove']else'Destination occupied; no transfer.'
 need(l['selection']==selection and l['move']is (not(r['canMove']and l['authority']=='Exclusive writer')),'actual source vacancy and move availability')
 want=('Last verified provenance · 'if last else'')+PARENT+' · 8 unique fictional identifiers · Empty: '+', '.join(r['empty'])
 need(l['provenance']==want and l['records']==[[z['id'],z['origin'],z['category'],z['slot']]for z in r['rows']],'exact native eight unique dry card records')
 need(l['grid']==[dict(id=c['id'],text=c['id']+' · '+(c['item']or'Empty'),disabled=l['authority']!='Exclusive writer',pressed=str(c['id']==v['destination']).lower())for c in r['cells']],'exact native source slot grid')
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
    method=e.get('loaderMethod');valid=(method=='loadAsync'and path=='/equipment/07-14/tsx60086a-documentary.glb')or(method=='fetch'and path=='/simulations/crystal-palace/working-models/07-14.glb.gz')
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
  if kind=='other'and not frames and r['type']=='Image'and typ=='html-image'and parent==ENTRY and ROOT in live.get(ENTRY,set())and path in('/equipment/07-14/reference-front.webp','/equipment/07-14/reference-rear.webp'):return True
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
    need(any(body[j]['path']=='/equipment/07-14/tsx60086a-documentary.glb'for j in d['ids']),'actual original documentary model body')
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
SOURCE_FONT_KEYS=frozenset(FONT_PATHS)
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
 face=m['font'].split(',')[0].strip().replace('"','').replace("'","");weight=int(m['weight']);key=face+'/'+('700'if weight>=600 else'400');need(key in SOURCE_FONT_KEYS and 350<=weight<=700,'actual finite pinned source typeface/weight '+key)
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
TITLE='Thermo Scientific TSX60086A · Documentary exhibit'
def font_names(path):
 with TTFont(path,lazy=True)as f:return {i:f['name'].getDebugName(i)for i in (1,2,4,6)},dict(f.getBestCmap())
def native_title_fallback(q,v,root,p,d,a):
 # Only the one displayed source H1 member, where the canonical first
 # face is independently proven not to have the Unicode codepoint.
 need(q['rootTag']=='H1'and q['tag']=='H1'and 'pageTitle'in q['classes']and q['text']==TITLE and v['offset']==28 and v['end']==29 and v['char']=='·'and v['node']==0 and v['owner']['tag']=='H1'and v['owner']['path']==[]and v['transform']=='uppercase'and v['font']=='"Futura Book", Arial, sans-serif'and v['weight']=='400','sole exact source H1 fallback member')
 r=q['platformFont'];node=r['nativeNode'];fonts=r['fonts'];f=r['fallback'];need(r['selector']=='h1.pageTitle'and node['nodeName']=='H1'and node['localName']=='h1'and type(node['nodeId'])is int and node['nodeId']>0 and type(node['backendNodeId'])is int and node['backendNodeId']>0,'current native CSS H1 owner')
 dom=p['fontDomain'];need(dom['blank']['url']=='about:blank'and dom['dom']==dom['css']=={} and dom['target']==r['target']and type(r['target'])is str and bool(r['target'])and dom['blank']['id']==d['frame']['id']and dom['blank']['loaderId']!=d['frame']['loaderId'],'native platform CSS enabled in same target pristine prior document')
 need(r['frame']=={k:d['frame'][k]for k in ('id','loaderId','url')}and r['frame']['id']==a['frame']and r['frame']['loaderId']==a['loader']and r['frame']['url']==a['url'],'exact current native H1 frame and loader')
 names,cmap=font_names(FONT_PATHS['Futura Book/400']);need(0xb7 not in cmap,'pinned Futura Unicode cmap lacks only required member')
 custom=[z for z in fonts if z['isCustomFont']is True];sysfonts=[z for z in fonts if z['isCustomFont']is False]
 need(len(fonts)==2 and len(custom)==len(sysfonts)==1 and all(type(z['glyphCount'])is int and z['glyphCount']>0 for z in fonts)and sum(not c.isspace()for c in TITLE)-1<=custom[0]['glyphCount']<=len(TITLE)and custom[0]['familyName']in (names[1],names[4],'Futura Book')and custom[0]['postScriptName']==names[6]and sysfonts[0]['glyphCount']==1,'actual source custom Futura and exactly one native fallback glyph')
 need(sysfonts[0]['familyName']in f['family'].split(',')and sysfonts[0]['postScriptName']==f['postScriptName'] and f['file']=='platform-fonts/'+f['sha256']+'.ttf' and re.fullmatch(r'[0-9a-f]{64}',f['sha256']),'native actual fallback face/path/hash agreement')
 raw=(pathlib.Path(root)/f['file']).read_bytes();need((len(raw),SHA(raw))==(f['bytes'],f['sha256']),'exact raw runner fallback font bytes')
 actual=font_names(pathlib.Path(root)/f['file']);need(0xb7 in actual[1]and actual[0][1]in f['family'].split(',')and actual[0][6]==f['postScriptName'],'actual fallback byte cmap/native family/PostScript')
 # Independently query Fontconfig on aggregate runner. Both actual native
 # CDP identity and exact selected bytes are required, never a guessed font.
 fmt='%{file}\n%{family}\n%{postscriptname}\n%{style}\n';match=subprocess.run(['fc-match','-f',fmt,'Arial:style=Regular'],check=True,capture_output=True,text=True).stdout.splitlines()
 need(len(match)==4 and match[0]==f['path'] and match[1:]==[f['family'],f['postScriptName'],f['style']]and SHA(pathlib.Path(match[0]).read_bytes())==f['sha256'],'independently selected exact runner Arial Regular face bytes')
 key='Native H1 Arial/'+f['sha256'];FONT_PATHS[key]=str(pathlib.Path(root)/f['file']);size=float(v['size'].removesuffix('px'));spacing=float(v['letterSpacing'].removesuffix('px'));need(abs(spacing-.08*size)<=.02,'exact source H1 .08em letter spacing')
 font=ImageFont.truetype(FONT_PATHS[key],round(size));advance=font.getlength('·');need(abs(v['rect'][2]-(advance+spacing))<=max(1.25,.025*advance),'actual source fallback Range advance with native spacing')
 return key,size
def role_verify(im,q,theme,clip,expected,root=None,platform_context=None):
 need(q['text']==expected and q['theme']==theme and q['fontReady']is True,'exact source-owned native text/font readiness')
 r=q['rect'];bounds=[r['x'],r['y'],r['width'],r['height']];need(finite_rect(bounds),'native source role bounds')
 nodes=q['nodes'];need([n['node']for n in nodes]==list(range(len(nodes)))and ''.join(n['text']for n in nodes)==expected,'exact native source text-node roster')
 want=[(n['node'],i,i+len(c),c)for n in nodes for i,c in enumerate(n['text'])if not c.isspace()]
 got=[(v['node'],v['offset'],v['end'],v['char'])for v in q['members']];need(got==want,'exact native character and offset roster')
 seen=set();pixelSeen=set();prior={};bg,target=paper_ink(theme)
 for n in nodes:need(n['connected']is True and n['within']is True and n['tag']and finite_rect(n['rect']) and contains(bounds,n['rect'],2),'native role text owner')
 for n in nodes:
  mm=[v for v in q['members']if v['node']==n['node']]
  if mm:
   k,size=fontkey(mm[0],q['fonts']);line_anchor(mm,n['lines'],k,size,n['rect'])
 for v in q['members']:
  n=nodes[v['node']];o=v['owner'];need(o=={k:n[k]for k in ('path','tag','connected','within','rect')}and finite_rect(v['rect'])and v['rect'][2]>0 and v['rect'][3]>0 and tuple(v['rect'])not in seen,'native unique member and exact DOM text owner');seen.add(tuple(v['rect']))
  x,y,w,h=v['rect'];need(bounds[0]-1<=x and x+w<=bounds[0]+bounds[2]+1 and bounds[1]-max(4,h*.22)<=y and y+h<=bounds[1]+bounds[3]+max(4,h*.22),'source glyph horizontal containment and bounded native line-height overhang')
  k,size=fontkey(v,q['fonts']);need(v['opacity']=='1'and rgb(v['color'])==target,'native role actual source text palette')
  c=v['char'].upper()if v['transform']=='uppercase'else v['char']
  if expected==TITLE and v['char']=='·' and v['offset']==28:
   need(root is not None and platform_context is not None,'actual native H1 fallback receipt required');k,size=native_title_fallback(q,v,root,*platform_context)
  ink_support(im,glyph_order(im,clip,v,k,size,pixelSeen,prior,v['node']),c,k,size,target,bg)
 return len(got)
def image_bytes(root,row):
 p=root/row['file'];f=root/row['full'];b=p.read_bytes();native=f.read_bytes();need((len(b),SHA(b))==(row['bytes'],row['sha256'])and SHA(native)==row['fullSha256'],'exact owned compositor PNG bytes')
 im=Image.open(io.BytesIO(b)).convert('RGB');full=Image.open(io.BytesIO(native)).convert('RGB');clip=row['clip']
 need(len(clip)==4 and all(type(x)is int for x in clip)and 0<=clip[0]<clip[2]<=full.width and 0<=clip[1]<clip[3]<=full.height and im.size==(clip[2]-clip[0],clip[3]-clip[1])and im.tobytes()==full.crop(tuple(clip)).tobytes(),'exact actual compositor crop from full native viewport')
 return im
def plaque_spec(name):
 if name=='Tray identity':return .92,.056,['FICTIONAL DRY CARDS / NO SAMPLE']
 if name=='Move key':return .45,.070,['MOVE SELECTED CARD']
 if name.startswith('Slot identifier ') and name[16:]in SLOTS:return .105,.034,[name[16:]]
 if name.startswith('Card identifier ') and name[16:]in ITEMS:
  card=name[16:];return .162,.091,[card,'CLASS '+('K','L','M')[ITEMS.index(card)%3]]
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
  need(c['argCount']==3 and 'maxWidth'not in c and c['color']=='#282620'and c['align']=='left'and c['baseline']=='alphabetic'and c['canvas']=='detached-source-texture'and c['owner']is True and 0<size<=cap,'native source plaque no horizontal squeeze and exact canonical line')
  need(c['documentToken']==paint['documentToken']and type(c['ordinal'])is int and c['ordinal']>prev['ordinal']and math.isfinite(c['time'])and c['time']>=prev['time'],'exact current native plaque line chronology')
  m=c['whole'];font=check_plaque_metric(m,text,size);iw=m['left']+m['right'];ih=m['ascent']+m['descent'];need(0<iw<=rw and 0<ih<=rh,'exact native ink fits independently source line region')
  need(abs(c['x']-(x+(rw+m['left']-m['right'])/2))<1e-8 and abs(c['y']-(y+(rh+m['ascent']-m['descent'])/2))<1e-8,'native exact centered signed ink anchor')
  ms=c['measures'];need(len(ms)==(1 if size==cap else 2)and ms[-1]['metrics']==m and ms[-1]['font']==c['font'],'actual final native source fit measure')
  for k,v in enumerate(ms):
   z=plaque_font_size(v['font']);need(z==size+len(ms)-1-k and v['text']==text and v['align']=='left'and v['baseline']=='alphabetic'and v['documentToken']==c['documentToken']and type(v['ordinal'])is int and prev['ordinal']<v['ordinal']<c['ordinal']and type(v['time'])in(int,float)and math.isfinite(v['time'])and prev['time']<=v['time']<=c['time'],'native exact descending integer measurement after preceding paint or line fill, same source document')
   if k:need(ms[k-1]['ordinal']<v['ordinal']and ms[k-1]['time']<=v['time'],'native ordered final measure pair')
   check_plaque_metric(v['metrics'],text,z)
  prev=c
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
 # Interior outside the exact line regions cannot contain arbitrary ink.
 for y in range(p,H-p):
  for x in range(p,W-p):
   if not any(rx-1<=x<rx+rw+1 and ry-1<=y<ry+rh+1 for rx,ry,rw,rh in regions):need(color_distance(im.getpixel((x,y)),bg)<=4,'no foreign ink outside exact plaque lines')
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
 minima=(150,8)if name=='Tray identity'else(90,8)if name=='Move key'else(15,6)if name.startswith('Slot identifier ')else(30,5.5)
 return extent[0]>=minima[0] and extent[1]>=minima[1]
def texture_projected(im,clip,c,g):
 rows=[(i,m)for i,m in enumerate(g['meshes'])if tray_label(m['name'])is not None];need(len(rows)==22,'exact authored label plane roster')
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
def chart_metrics(view):
 d=drawing(view)['comparison'];a,b=d['displayDimensionsMm'];shape=d['shape'].capitalize();k=min((480-82)/100,(320-81)/100);cx=240;cy=320*.53
 rect=lambda x,y:[cx-x*k/2,cy-y*k/2,x*k,y*k]
 return {'title':f"{shape} · {a} × {b} mm · {d['degrees']}°",'footer':'Dashed: fixed 40 × 40 mm square','rect':rect(a,b),'reference':rect(40,40),'grid':k}
def source_dash_samples(m,theme,p,grid):
 # Exact Canvas strokeRect clockwise path and original 6/5 dash pattern.
 x,y,w,h=m['reference'];cx,cy,cw,ch=m['rect'];k=m['grid'];fill=(209,162,93)if theme=='dark'else(181,124,62);alpha=85/255 if theme=='dark'else 68/255
 def blend(a,b,t):return tuple(round(x+(y-x)*t)for x,y in zip(a,b))
 def backdrop(X,Y):
  px=X+.5;py=Y+.5
  # The chosen solid outline can cross a reference gap. Exclude only its
  # exact finite stroke neighborhood, not a general uncertain-pixel waiver.
  if (cy-2<=py<=cy+ch+2 and min(abs(px-cx),abs(px-cx-cw))<=2.4)or(cx-2<=px<=cx+cw+2 and min(abs(py-cy),abs(py-cy-ch))<=2.4):return None
  vx=[max(0,min(X+1,g+.4)-max(X,g-.4))for g in (240+j*10*k for j in range(-5,6))if 169.6-43*k<=py<=169.6+43*k]
  hy=[max(0,min(Y+1,g+.4)-max(Y,g-.4))for g in (169.6+j*8*k for j in range(-5,6))if 240-50*k<=px<=240+50*k]
  a=max(vx,default=0);b=max(hy,default=0)
  if a>0 and b>0:return None
  rgb=blend(p,grid,max(a,b))
  if cx+1<=px<=cx+cw-1 and cy+1<=py<=cy+ch-1:rgb=blend(rgb,fill,alpha)
  return rgb
 for side,(length,offset,point0,direction)in enumerate(((w,0,(x,y),(1,0)),(h,w,(x+w,y),(0,1)),(w,w+h,(x+w,y+h),(-1,0)),(h,2*w+h,(x,y+h),(0,-1)))):
  seen=set()
  for u in range(3,math.floor(length)-2):
   X=math.floor(point0[0]+u*direction[0]);Y=math.floor(point0[1]+u*direction[1])
   if (X,Y)in seen:continue
   seen.add((X,Y));v=(X+.5-point0[0])*direction[0]+(Y+.5-point0[1])*direction[1];d=offset+v;run=math.floor(d/11);phase=d-11*run
   if not 1.5<=phase<=4.5 and not 7.5<=phase<=9.5:continue
   back=backdrop(X,Y)
   if back is None:continue
   yield side,run,'on'if phase<6 else'gap',(X,Y),back
def reference_dash_proof(im,m,theme,p,grid,reference,overlay=False):
 eligible={};found={}
 for side,run,phase,pt,back in source_dash_samples(m,theme,p,grid):
  k=(side,run,phase);eligible.setdefault(k,[]).append(pt);pix=im.getpixel(pt)
  if phase=='on':ok=color_distance(pix,reference)<=16 and color_distance(pix,back)>=15
  else:
   ok=color_distance(pix,back)<=10 and color_distance(pix,reference)>=15
   # Exact retained native light strip overlay vertical-grid subpixel
   # backdrop at six true gap points; independent unobscured stripe pair,
   # exact source painter and geometry, never a broad palette allowance.
   if not ok and overlay is True and theme=='light'and m['rect']==chart_metrics(('strip','false'))['rect']and side==1 and run in (9,15,16) and pt in ((287,133),(287,134),(287,199),(287,200),(287,210),(287,211)):
    ok=pix==(160,150,134)and im.getpixel((288,pt[1]))==(208,199,182)and all(im.getpixel((287,t))==pix and im.getpixel((288,t))==(208,199,182)for t in (85,86,87,100,101,102,230,231,232))and color_distance(pix,reference)>=15
  if ok:found.setdefault(k,set()).add(pt)
 for side in range(4):
  for phase in ('on','gap'):
   k={x for x in eligible if x[0]==side and x[2]==phase};need(len(k)>=4 and k<=set(found),'exact independently phased 6-on/5-off reference '+str(side)+' '+phase)
 return {pt for q in found.values()for pt in q}
def canvas_character_proof(im,item,text,y,font,p,ink):
 adv=item['advances'];metrics=item['charMetrics'];need(len(metrics)==len(text) and [m['char']for m in metrics]==list(text),'exact native per-character signed glyph metrics roster')
 scale=min(1,440/adv[-1]);left=240-adv[-1]*scale/2;seen=set()
 for j,ch in enumerate(text):
  m=metrics[j];need(all(type(m[k])in(int,float)and math.isfinite(m[k])for k in('width','left','right','ascent','descent')),'finite native signed glyph metrics')
  refbox=font.getbbox(ch,anchor='ms');pinwidth=font.getlength(ch);tiedDescent=refbox[3]
  if ch in ('·','°'):
   glyphMask,glyphOffset=font.getmask2(ch,anchor='ms');tiedDescent=glyphOffset[1]+glyphMask.getbbox()[3]
  need(abs(m['width']-pinwidth)<=max(1.25,.06*pinwidth),'native glyph advance agrees with independently pinned 28px glyph '+repr(ch))
  if ch.isspace():continue
  need(all(abs(m[k]-v)<=2.25 for k,v in zip(('left','right','ascent','descent'),(-refbox[0],refbox[2],-refbox[1],tiedDescent))),'native signed glyph bounds agree with independently pinned 28px glyph '+repr(ch))
  need(m['width']>0 and m['left']+m['right']>0 and m['ascent']+m['descent']>0 and abs((adv[j+1]-adv[j])-m['width'])<=2.25,'exact native glyph current advance and signed positive extent')
  center=left+(adv[j]+adv[j+1])*scale/2;cell0=math.ceil(left+adv[j]*scale);cell1=math.ceil(left+adv[j+1]*scale)
  tight=[max(cell0,math.floor(center-m['left']*scale)-1),max(0,math.floor(y-m['ascent'])-1),min(cell1,math.ceil(center+m['right']*scale)+1),min(im.height,math.ceil(y+m['descent'])+1)]
  box=[max(0,cell0),max(0,y-29),min(im.width,cell1),min(im.height,y+8)]
  need(0<=tight[0]<tight[2]<=im.width and tight[1]<tight[3] and all(x not in seen for x in range(box[0],box[2])),'unique non-overlapping native glyph cell and anchored signed extent')
  delta=[v-b for v,b in zip(ink,p)];den=sum(x*x for x in delta);coverage=[];strong=0
  for pixel in im.crop(tight).getdata():
   a=sum((v-b)*d for v,b,d in zip(pixel,p,delta))/den;err=max(abs(v-(b+a*d))for v,b,d in zip(pixel,p,delta))
   if 0<a<=1.05 and err<=10:coverage.append(min(1,a));strong+=a>=.65
  # Quantitative pinned glyph area. A replaced two-pixel component cannot
  # satisfy the real 28px glyph area, including punctuation and narrow stems.
  mask=Image.new('L',(64,64));ImageDraw.Draw(mask).text((32,48),ch,font=font,fill=255,anchor='ms');reference=sum(mask.getdata())/255*scale
  need(reference>4 and sum(coverage)>=max(3,.43*reference) and strong>=max(3,math.ceil(.15*reference)),'actual anchored per-glyph full source ink coverage '+repr(ch))
  ink_support(im,box,ch,'Twentieth Century/400',28,ink,p);seen.update(range(box[0],box[2]))
 return True
def chart_pixels(q,view,theme,overlay=False):
 need(q['id']=='drawing'and q['owner']is True and q['backing']==[480,320] and re.match(r'^28px .*Twentieth Century',q['font'])and q['align']=='left'and q['baseline']=='alphabetic','exact native source fixed drawing canvas/backing/font')
 raw=base64.b64decode(q['pixels'],validate=True);need(len(raw)==480*320*4,'exact independent native chart pixel body')
 im=Image.frombytes('RGBA',(480,320),raw);need(im.getchannel('A').getextrema()==(255,255),'actual opaque source drawing');im=im.convert('RGB')
 p=matte_palette(theme);dark=theme=='dark';ink=(240,231,213)if dark else(48,45,40);chosen=(231,184,120)if dark else(146,90,37);reference=(167,182,179)if dark else(100,124,131);grid=(146,134,116)if dark else(136,125,110);m=chart_metrics(view)
 # Exact background, all separate grid lines and geometric boundaries.
 for y in(2,48,280,318):
  for x in(2,20,460,478):need(im.getpixel((x,y))==p,'actual exact untouched chart paper')
 def supports(x,y,c,base=p):
  hit=[]
  for dx in(-1,0,1):
   for dy in(-1,0,1):
    X=math.floor(x)+dx;Y=math.floor(y)+dy
    if 0<=X<480 and 0<=Y<320:
     rgb=im.getpixel((X,Y));d=sum((a-b)**2 for a,b in zip(c,base));a=sum((v-b)*(w-b)for v,w,b in zip(rgb,c,base))/d
     if .28<=a<=1.05 and max(abs(v-(b+a*(w-b)))for v,w,b in zip(rgb,c,base))<=8:hit.append((X,Y))
  return hit
 def perimeter(r,c,dashed=False):
  x,y,w,h=r;samples=[]
  for axis,(a,b,L)in enumerate(((x,y,w),(x,y+h,w),(x,y,h),(x+w,y,h))):
   uses=set();bands=set()
   for j in range(2,19):
    u=L*j/20;X,Y=(a+u,b)if axis<2 else(a,b+u);hit=supports(X,Y,c)
    if hit:uses.update(hit);bands.add(j//5)
   # Selected solid line, or original dashed reference over grid and selected fill.
   need(len(uses)>=3 and len(bands)>=2,'actual distributed independent chart boundary support')
   samples.extend(uses)
  return samples
 selected=perimeter(m['rect'],chosen);dashed=reference_dash_proof(im,m,theme,p,grid,reference,overlay)
 need(len(set(selected))>=12 and len(set(dashed))>=12,'distinct chosen/reference geometry stroke pixels')
 # Check multiple independent grid coordinates outside both shapes.
 k=m['grid'];grid_support=set()
 for j in range(-5,6):
  for x,y in[(240+j*10*k,320*.53-40*k),(240-48*k,320*.53+j*8*k)]:grid_support.update(supports(x,y,grid))
 need(len(grid_support)>=16,'actual distinct source grid support')
 # Every actual fillText belongs to the native canvas and exact two retained source text calls.
 calls=q['calls'];need(len(calls)==2,'exact two current native chart text draws')
 font=ImageFont.truetype(FONT_PATHS['Twentieth Century/400'],28)
 for item,text,y in zip(calls,(m['title'],m['footer']),(30,306)):
  need(item['text']==text and item['x']==240 and item['y']==y and item['maxWidth']==440 and item['color']==('#f0e7d5'if dark else'#302d28') and item['align']=='center'and item['baseline']=='alphabetic' and item['canvas']=='drawing' and item['owner']is True and item['font']==q['font'],'exact current source canvas text draw')
  advances=item['advances'];need(len(advances)==len(text)+1 and advances[0]==0 and all(type(v)in(int,float)and math.isfinite(v)for v in advances)and all(a<=b for a,b in zip(advances,advances[1:])),'native complete source canvas character advance')
  pinned=font.getlength(text);need(abs(advances[-1]-pinned)<=max(3,.06*pinned),'actual native canvas text pinned font advance')
  canvas_character_proof(im,item,text,y,font,p,ink)
 return im,selected,dashed
def chart_verify(im,root,row,snap):
 q=row['detail']['chart'];raw,selected,dashed=chart_pixels(q,drawing_view(snap),snap['theme']);r=q['rect'];clip=row['clip'];need(q['owner']and [r[k]for k in('x','y','width','height')]==[row['detail']['rect'][k]for k in('x','y','width','height')],'actual chart raster owner')
 # Compare visible screenshot to native same-canvas readback at distributed texel groups, not a blank crop.
 groups=[]
 for i in range(12):
  for j in range(8):
   err=[]
   for u in(.2,.5,.8):
    for v in(.2,.5,.8):
     x=math.floor(r['x']+(i+u)*r['width']/12)-clip[0];y=math.floor(r['y']+(j+v)*r['height']/8)-clip[1];need(0<=x<im.width and 0<=y<im.height,'native canvas sample enclosure');sx=min(479,max(0,math.floor((x+clip[0]+.5-r['x'])*480/r['width'])));sy=min(319,max(0,math.floor((y+clip[1]+.5-r['y'])*320/r['height'])));p=im.getpixel((x,y));err.append(min(color_distance(p,raw.getpixel((xx,yy)))for xx in range(max(0,sx-1),min(480,sx+2))for yy in range(max(0,sy-1),min(320,sy+2))))
   groups.append(sum(err)/len(err))
 need(sum(groups)/len(groups)<=8 and sum(x<=12 for x in groups)>=84,'actual visible canvas raster matches native independent source readback')
 for pts in(selected,dashed):
  support=set()
  for sx,sy in pts:
   X=math.floor(r['x']+(sx+.5)*r['width']/480)-clip[0];Y=math.floor(r['y']+(sy+.5)*r['height']/320)-clip[1]
   if 0<=X<im.width and 0<=Y<im.height and color_distance(im.getpixel((X,Y)),matte_palette(snap['theme']))>=12:support.add((X,Y))
  need(len(support)>=6,'visible screenshot distinct geometric stroke supports')
 return len(chart_metrics(drawing_view(snap))['title'].replace(' ',''))+len(chart_metrics(drawing_view(snap))['footer'].replace(' ',''))
def table_verify(root,rows,theme,s):
 d=rows[0]['dimensions'];maximum=max(0,d['scroll'][0]-d['client'][0]);offsets=sorted(set([*range(0,maximum+1,max(1,d['client'][0]-16)),maximum]));need(d['rows']==9 and {(r['row'],r['offset'])for r in rows}=={(i,x)for i in range(9)for x in offsets}and len(rows)==9*len(offsets),'complete native table row/horizontal tile roster')
 data=[['Card ID','Fictitious source','Nominal class','Slot']]+[[v['id'],v['origin'],v['category'],v['slot']]for v in report(s)['rows']]
 bg,target=paper_ink(theme);seen=set();required=set()
 for row in rows:
  im=image_bytes(root,row);r=row['actual'];idx=row['row'];clip=row['clip'];bg,target=paper_ink(theme);bg=((35,34,32)if theme=='dark'else(238,232,220))if idx>0 and data[idx][0]==s['selected']else bg;need(row['dimensions']==d and r['row']==idx and r['left']==row['offset']and r['top']==0 and r['tag']=='TR'and r['connected']and r['within'],'exact native scroll-row owner')
  need([c['text']for c in r['cells']]==data[idx]and finite_rect(r['rowRect'])and [c['cell']for c in r['cells']]==list(range(4))and all(contains(r['rowRect'],c['rect'],1)for c in r['cells'])and all(x['rect'][0]+x['rect'][2]<=y['rect'][0]+1 for x,y in zip(r['cells'],r['cells'][1:])),'exact native table whole row and ordered contained cell text')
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
CRITICAL_DOM={'viewport':'DIV',DOC:'CANVAS','drawing':'CANVAS','status':'P','asset':'P','part-info':'P','part':'SELECT','label-toggle':'INPUT','asset-mode':'SELECT','reset':'BUTTON','json':'BUTTON','shape':'SELECT','rotate':'BUTTON','tsx-archive':'SECTION',DESK:'CANVAS','tsx-archive-grid':'DIV','tsx-archive-authority':'STRONG','tsx-archive-controls':'FIELDSET','tsx-archive-item':'SELECT','tsx-archive-slot':'SELECT','tsx-archive-reading':'OUTPUT','tsx-archive-comparison':'P','tsx-archive-selection':'P','tsx-archive-provenance':'P','tsx-archive-status':'SPAN','tsx-archive-file':'INPUT','tsx-archive-record-table':'TBODY','tsx-archive-save':'BUTTON','tsx-archive-report':'BUTTON','tsx-archive-move':'BUTTON','tsx-archive-reset':'BUTTON','tsx-archive-claim':'BUTTON','tsx-archive-overview':'BUTTON','tsx-archive-cards':'BUTTON'}
def layout_checks(rows,case,snap=None):
 width=int(case.split('_')[1])if case.startswith('narrow_')else 1440;need(len(rows)==2 and {r['theme']for r in rows}=={'light','dark'},'exact two native layout census')
 for q in rows:
  need(q['inner']==width and type(q['client'])is int and q['client']<=width and q['rootScroll']<=q['client']and q['bodyScroll']<=q['bodyClient']and q['scrollX']==0,'native root/body exact actual scrollbar/client')
  rr=q['rows'];need([r['i']for r in rr]==list(range(len(rr)))and rr[0]['tag']=='HTML'and rr[0]['parent']is None,'complete typed native DOM ancestry')
  ids={k:[r for r in rr if r['id']==k]for k in CRITICAL_DOM};need(all(len(ids[k])==1 and ids[k][0]['tag']==t for k,t in CRITICAL_DOM.items())and sum(r['tag']=='BODY'for r in rr)==1,'exact typed source DOM')
  ix={k:v[0]for k,v in ids.items()};body=next(r for r in rr if r['tag']=='BODY');need(body['parent']==0,'actual root-owned body')
  articles=[r for r in rr if r['tag']=='ARTICLE'and 'tsx0714'in r['cls'].split()];need(len(articles)==1,'exact source article');article=articles[0]
  def ancestors(r):
   out=[]
   while r['parent']is not None:
    need(type(r['parent'])is int and 0<=r['parent']<r['i'],'exact native DOM parent ordinal');r=rr[r['parent']];out.append(r)
   return out
  for k,r in ix.items():
   need(r['connected']is True and r['display']!='none'and r['visibility']=='visible'and r['rect'][2]>0 and r['rect'][3]>0 and article in ancestors(r),'native visible critical source owner '+k)
   if k.startswith('tsx-archive-'):need(ix['tsx-archive']in ancestors(r),'exact archive source ancestry')
   if k not in ('tsx-archive-record-table',):
    for t in ancestors(r):
     if t['overflowX']in('hidden','clip'):need(t['rect'][0]-1<=r['rect'][0]and r['rect'][4]<=t['rect'][4]+1,'critical source owner is not clipped')
  need(ix['viewport']in ancestors(ix[DOC]),'exact documentary canvas viewport')
  f=ix['tsx-archive-file'];label=rr[f['parent']];need(f['inputType']=='file'and label['tag']=='LABEL'and q['file']=={'input':f['rect'],'label':label['rect']},'actual source file and immediate label')
  table=ix['tsx-archive-record-table'];owners=[t for t in ancestors(table)if t['tag']=='DIV'and 'ta-scroll'in t['cls'].split()];need(len(owners)==1 and rr[table['parent']]['tag']=='TABLE','exact native table scroll owner')
  for r in rr:
   need(r['connected']is True and type(r['scroll'])is int and type(r['client'])is int and len(r['rect'])==6 and all(math.isfinite(x)for x in r['rect']),'finite connected native DOM')
   if r['display']=='none' or r['visibility']!='visible'or not r['rect'][2]or not r['rect'][3]:continue
   if r['rect'][0]>=0 and r['rect'][4]<=q['client']+.01:continue
   valid=False
   for t in ancestors(r):
    if t['tag']=='DIV'and (t==owners[0]or 'dn-table'in t['cls'].split()and article in ancestors(t)and any(u['parent']==t['i']and u['tag']=='TABLE'for u in rr))and t['overflowX']in('auto','scroll')and t['rect'][0]>=0 and t['rect'][4]<=q['client']+.01 and t['scroll']>t['client']:valid=True;break
   need(valid,'uncontained actual source horizontal overflow '+r['tag']+' '+r['id'])
  a,b=q['file']['input'],q['file']['label'];need(a[0]>=b[0]-.5 and a[4]<=b[4]+.5 and a[1]>=b[1]-.5 and a[5]<=b[5]+.5 and b[4]<=q['client'],'actual current source chooser within owner/client')
  if snap is not None:
   w=snap[q['snapshot']];need(w['page']==q['page']and w['theme']==q['theme']and w['name']==q['name']+':layout','same native exact layout snapshot')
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
 owner=expected['geometry'][geometry_asset(g)][h['mesh']]['owner'];need((owner==q['action']or(q['name']=='desk-occupied'and owner==['move']and q['action']is None and not report(state(a['raw']))['canMove'])),'exact nearest original or explicitly rejected source owner')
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
 if k=='desk'and owner and q['name']!='desk-occupied':
  need(a['ledger']['authority']==z['ledger']['authority']=='Exclusive writer'and n['lease']==a['lease'],'actual native source ray owns exclusive writer')
  bracket_write(transport,a,z,transition(state(a['raw']),owner),used)
 else:
  unchanged(a,z,'passive/original documentary never writes fictional source ledger')
  if k=='documentary':need(drawing_view(z)==drawing_step(a,owner),'exact original native drawing-only action')
  elif q['name']=='desk-occupied':need('occupied' in z['ledger']['status'].lower()and z['ledger']['selection']=='Destination occupied; no transfer.','actual exact occupied refusal')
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
 e=[x for x in events if x['type']=='change'and x['stage']=='early'and x['id']=='part'];need(len(e)==1 and e[0]['tag']=='SELECT'and e[0]['trusted']is True and e[0]['selectCurrent']is True and e[0]['selectValue']==part,'exact single trusted source select change with actual value')
 return True
def action_verify(q,snap,gs,transport,expected,used):
 k=q['kind']
 if k in ('drag','touchCancel','focus','unheld'):nonaction_verify(q,snap,gs,transport);return
 if k=='archiveForm':
  a,z=snap[q['before']],snap[q['after']];ev=between(a,z,transport);act=q['action'];selector=q['selector'];expected={'form-item':('#tsx-archive-item',['item','CARD-04']),'form-slot':('#tsx-archive-slot',['slot','S11']),'form-grid':('#tsx-archive-grid button[data-slot="S10"]',['slot','S10']),'form-move':('#tsx-archive-move',['move']),'form-reset':('#tsx-archive-reset',['reset'])}
  need(q['name']in expected and (selector,act)==expected[q['name']],'exact planned source form control/action')
  if q['name']in ('form-item','form-slot'):
   matches=[x for x in ev if x['type']=='change'and x['id']==selector[1:]and x['tag']=='SELECT'and x.get('selectValue')==act[1]and x.get('selectCurrent')is True and x['trusted']is True and x['stage']=='early']
  elif q['name']=='form-grid':
   matches=[x for x in ev if x['type']=='click'and x['tag']=='BUTTON'and x.get('sourceSlot')==act[1]and x.get('gridSlotCurrent')is True and x['trusted']is True and x['stage']=='early']
  else:matches=[x for x in ev if x['type']=='click'and x['id']==selector[1:]and x['tag']=='BUTTON'and x['trusted']is True and x['stage']=='early']
  need(len(matches)==1 and matches[0]['raw']==a['raw'] and matches[0]['writes']==a['writes']and matches[0]['lease']==a['lease'],'actual exact trusted native form action source custody')
  bracket_write(transport,a,z,transition(state(a['raw']),act),used);return
 if k in ('part','partPrime'):
  a,z=snap[q['before']],snap[q['after']];p=q['id'];native_part_change(a,z,p,between(a,z,transport))
  unchanged(a,z,'documentary part change does not write fictional state');need(drawing_view(a)==drawing_view(z),'documentary part change preserves original triangle')
  camera_snapshot(q['camera'],z,doc(transport,z)[2]);check_preset(q['camera'],'documentary','chart'if p in('42','44','45')else'rear'if p in('36','37')else'front',expected);return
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
  unchanged(a,z,'native chooser cancellation no write');need(any(x['type']=='cancel'and x['trusted']and x['id']=='tsx-archive-file'and not x.get('files')for x in between(a,z,transport)),'actual native chooser cancel and empty native FileList')
 elif k=='consent':
  need(a['ledger']['modal']and not z['ledger']['modal'],'actual native modal before and after replacement');need(any(x['type']=='click'and x['trusted']and x['id']=='tsx-archive-accept'for x in between(a,z,transport)),'actual trusted affirmative source consent')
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
ROLE_TAGS={'h1.pageTitle':'H1','#status':'P','#asset':'P','#part-info':'P','#tsx-archive-reading':'OUTPUT','#tsx-archive-comparison':'P','#tsx-archive-selection':'P','#tsx-archive-provenance':'P','#tsx-archive-authority':'STRONG','#tsx-archive-status':'SPAN'}
def source_image_owner(q,selector):
 need(q['connected']is True and q['ownerDocument']is True,'connected current exact image native DOM owner')
 if selector in ROLE_TAGS:need(q['tag']==q['rootTag']==ROLE_TAGS[selector]and (q['id']==selector[1:]if selector.startswith('#')else'pageTitle'in q['classes']),'exact typed source role')
 elif selector in ('#'+DOC,'#'+DESK,'#drawing'):need(q['tag']=='CANVAS'and q['id']==selector[1:],'exact source canvas owner')
 elif selector=='.ta-io label:has(#tsx-archive-file)':need(q['tag']=='LABEL','exact source file label')
 elif selector.startswith('article.tsx0714 img['):need(q['tag']=='IMG'and q['photo']['owner']is True,'exact source original image owner')
 else:need(False,'unrecognized native image owner')
def exact_photo(im,row,p,d):
 q=row['detail'];f=q['photo'];m=re.fullmatch(r'article\.tsx0714 img\[src\$="(reference-front|reference-rear)\.webp"\]',row['selector']);need(m is not None,'exact original authored WebP selector')
 path='/equipment/07-14/'+m[1]+'.webp';raw=pathlib.Path('public'+path).read_bytes();source=Image.open(io.BytesIO(raw)).convert('RGB')
 need(f['complete']is True and f['src']==p['origin']+path and f['owner']is True and [f['width'],f['height']]==list(source.size)==[640,400]and f['fit']=='fill'and f['padding']=='0px'and f['border']=='0px','actual original authored render image owner')
 ids=[i for i in d['ids']if p['requests'][i]['url']==f['src']and p['requests'][i]['type']=='Image'];need(len(ids)==1 and p['bodies'][ids[0]]['sha256']==SHA(raw)and p['bodies'][ids[0]]['bytes']==len(raw),'actual exact source WebP response')
 r=q['rect'];w,h=r['width'],r['height'];need(abs(w/h-640/400)<.015,'exact source WebP image aspect');clip=row['clip'];pix=source.load();groups=[]
 for i in range(8):
  for j in range(6):
   aa=[];bb=[]
   for u in (.2,.5,.8):
    for v in (.2,.5,.8):
     X=int(r['x']+(i+u)*w/8)-clip[0];Y=int(r['y']+(j+v)*h/6)-clip[1];need(0<=X<im.width and 0<=Y<im.height,'actual source image sample enclosure');sx=min(639,max(0,int((X+clip[0]+.5-r['x'])*640/w)));sy=min(399,max(0,int((Y+clip[1]+.5-r['y'])*400/h)));aa.append(im.getpixel((X,Y)));bb.append(pix[sx,sy])
   groups.append(sum(abs(sum(a[k]for a in aa)/9-sum(b[k]for b in bb)/9)for k in range(3))/3)
 need(sum(groups)/len(groups)<=14 and sum(x<=22 for x in groups)>=40 and max(groups)<=55,'actual distributed source authored WebP image support');return True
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
 # Only the precise newly authored known opaque palette and original opaque shell material classes; no arbitrary arbitrary foreground waiver.
 name=mesh['name'];mat=mesh['material']
 allowed=(name=='Fictional dry archive base'and mat=='373631')or(name=='Move_card'and mat in('d6ad6a','968b77'))or(name.startswith(('Slot_','Front rail ','Back rail ','Left rail ','Right rail '))and mat in('ded0b5','968b77','d6ad6a'))or(name.startswith('Item_')and mat in('9c8060','f4e6be'))or(name.startswith(('Card identifier ','Slot identifier '))and mat=='ffffff')or(name in('Tray identity','Move key')and mat=='ffffff')
 # Original material contrast cannot be claimed merely by a color coincidence.
 return allowed and color_distance(there,matte_palette(other_theme))>=12 and color_distance(here,there)<=4
def silhouette_edge_support(row,a,c,g,mesh,X,Y,im,other,other_theme,label,pair,cast=nearest):
 # One independently observed installed-skin silhouette sample in the
 # actual narrow390 light historical front view. Do not admit arbitrary
 # model near-matte pixels, other materials/views, or a second sample.
 if not(row['name']=='light-history-front'and row['kind']=='webgl'and row['detail']['theme']=='light'and a['theme']=='light'and a['client']==[375,844]and a['documentary']['assetMode']=='history'and a['documentary']['part']=='13'and c['kind']=='documentary'and c['asset']=='history'and other_theme=='dark'and pair['name']=='dark-history-front'and pair['clip']==row['clip']and im.size==other.size==(297,341)and (X,Y)==(int(3.5*im.width/12),int(3.5*im.height/12))==(86,99)):return False
 if not(mesh['name']=='2018_exact_dimensioned_closed_cabinet_skin'and mesh['material']=='e2e5de'and mesh['visible']is True and len(g['meshes'])>13 and mesh==g['meshes'][13]):return False
 # No physical label overlap in either source image, including the
 # adjacent evidence pixels; exact paired scene/geometry already proved.
 pair_label=pair['detail']['floatingLabelBefore']
 if pair_label is not None and not pair_label['hidden']:
  rr=pair_label['rect'];pair_bounds=tuple(rr[k]for k in ('x','y','width','height'))
 else:pair_bounds=None
 clip=row['clip'];sx=clip[0]+X+.5;sy=clip[1]+Y+.5
 for b in (label,pair_bounds):
  if b is not None:
   x,y,w,h=b
   if x<=sx+1.5 and x+w>=sx-1.5 and y<=sy+.5 and y+h>=sy-.5:return False
 # Native reciprocal source geometry: the center and two right quarter
 # samples are the precise same original primitive; left quarter samples
 # and the adjacent exterior pixel have no mesh; interior owns face 6.
 def at(dx,dy):return cast(c,g,sx+dx,sy+dy)
 def owns(h,primitive):return h is not None and (h['mesh'],h['uuid'],h['name'],h['primitive'])==(13,mesh['uuid'],mesh['name'],primitive)
 if not(owns(at(0,0),7)and owns(at(.25,-.25),7)and owns(at(.25,.25),7)and at(-.25,-.25)is None and at(-.25,.25)is None and at(-1,0)is None and owns(at(1,0),6)):return False
 ml=matte_palette('light');md=matte_palette('dark');here=im.getpixel((X,Y));there=other.getpixel((X,Y));opaque=im.getpixel((X+1,Y));opaqueDark=other.getpixel((X+1,Y))
 if im.getpixel((X-1,Y))!=ml or other.getpixel((X-1,Y))!=md or opaque!=opaqueDark or color_distance(opaque,(173,185,185))>2:return False
 if not(0<color_distance(here,ml)<12 and color_distance(there,md)>=12):return False
 # Exact common linear-sRGB alpha for the observed silhouette edge.
 # Three channels per theme and the independent paired-background
 # equation must agree; scoped measured native sample range only.
 def lin(x):
  v=x/255.;return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
 L,D,I,H,T=map(lambda x:[lin(v)for v in x],(ml,md,opaque,here,there))
 if any(abs(i-l)<1e-9 or abs(i-d)<1e-9 or abs(l-d)<1e-9 for l,d,i in zip(L,D,I)):return False
 al=[(h-l)/(i-l)for h,l,i in zip(H,L,I)]+[(t-d)/(i-d)for t,d,i in zip(T,D,I)]+[1-(h-t)/(l-d)for h,t,l,d in zip(H,T,L,D)]
 return all(.10<=v<=.19 for v in al)and max(al)-min(al)<=.055
def overlay_texture_support(im,clip,c,g,view,theme,q):
 raw,selected,dashed=chart_pixels(q,view,theme,overlay=True);matches=[(i,m)for i,m in enumerate(g['meshes'])if m['name']=='Original detached abstract drawing overlay'and m['material']=='ffffff'];need(len(matches)==1,'exact original detached drawing texture plane');idx,m=matches[0];paper=matte_palette(theme)
 for points in(selected,dashed):
  hits=set()
  for x,y in points:
   sx,sy,z=project(c,point(m['matrix'],[((x+.5)/480-.5)*.507,(.5-(y+.5)/320)*.338,0]));X=math.floor(sx)-clip[0];Y=math.floor(sy)-clip[1]
   if 0<=X<im.width and 0<=Y<im.height and -1<z<1:
    h=nearest(c,g,sx,sy)
    if h and h['mesh']==idx:
     for dx in(-1,0,1):
      for dy in(-1,0,1):
       px,py=X+dx,Y+dy
       if 0<=px<im.width and 0<=py<im.height and color_distance(im.getpixel((px,py)),paper)>=12 and (r:=nearest(c,g,clip[0]+px+.5,clip[1]+py+.5)) and r['mesh']==idx:hits.add((px,py))
  need(len(hits)>=3,'actual projected independent original drawing stroke texture on exact nearest owner')
 return True
def floating_label_geometry(q,a,z,c,expected):
 before=q['floatingLabelBefore'];after=q['floatingLabelAfter']
 if c['kind']=='desk':
  need(before is None and after is None,'no foreign documentary floating label on detached tray')
  return None
 need(before==after and isinstance(before,dict),'exact native source label before/after same compositor')
 v=before;d=a['documentary'];need(d==z['documentary']and v['id']=='part-label'and v['tag']=='DIV'and v['owner']is True and v['parent']=='viewport'and v['canvas']==DOC and v['checked']is d['label'] and v['theme']==a['theme'],'exact source-owned native floating label, current selection and theme')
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
def plaque_native_aggregate(geometry,a,p,d,cs):
 names={'Tray identity','Move key',*('Slot identifier '+id for id in SLOTS),*('Card identifier '+id for id in ITEMS)}
 rows=[m for m in geometry['meshes']if m.get('texture')is not None]
 need(len(rows)==22 and {m['name']for m in rows}==names and len({m['uuid']for m in rows})==22 and all(type(m['uuid'])is str and bool(m['uuid'])for m in rows),'exact 22 unique source plaque mesh owners')
 tex=[m['texture']for m in rows];need(len({t['texture']for t in tex})==22 and all(type(t['texture'])is str and bool(t['texture'])for t in tex),'exact distinct source native texture UUID roster')
 site=next(x for x in cs if x['phase']=='trayLabel'and x['kind']=='desk');need(sum(x['phase']=='trayLabel'and x['kind']=='desk'for x in cs)==1 and any(p['requests'][i]['url']==p['origin']+site['file']and p['requests'][i]['type']=='Script'and p['bodies'][i]['sha256']==site['sha256']for i in d['ids']),'actual tray label painter exact same observed compiled document module body')
 events=[];fills=[];measures=0
 def current(e):
  need(e['documentToken']==a['documentToken']and type(e['ordinal'])is int and 0<e['ordinal']<a['ordinal']and type(e['time'])in(int,float)and math.isfinite(e['time'])and 0<=e['time']<=a['time'],'exact same live document native plaque paint/measure/fill chronology')
  events.append((e['ordinal'],e['time']))
 for m,t in zip(rows,tex):
  need(t['sourceMesh']==m['uuid'] and t['canvasOwner']is True and t['colorSpace']=='srgb','exact current mesh/native canvas ownership')
  texture_pixels(t,m['uuid'],m['name'])
  current(t['paint']);prev=t['paint']
  for call in t['calls']:
   need(call['ordinal']>prev['ordinal']and call['time']>=prev['time'],'native source line fill follows previous paint or line')
   ms=call['measures'];need(len(ms) in (1,2),'actual native final fit measure roster');measures+=len(ms)
   for v in ms:
    current(v);need(prev['ordinal']<v['ordinal']<call['ordinal'] and prev['time']<=v['time']<=call['time'],'same source line current measures strictly follow previous native paint/fill ordinal');prev=v
   current(call);fills.append(call['ordinal']);source_stack(call['stack'],cs,'trayLabel','desk',p['origin']);prev=call
 need(len(fills)==30 and len(set(fills))==30 and len(events)==22+30+measures and len({i for i,_ in events})==len(events),'exact 22 native paints and 30 distinct source fill calls plus unique native fit measures')
 ordered=sorted(events);need(all(a[1]<=b[1]for a,b in zip(ordered,ordered[1:])),'complete cross-plaque native ordinal/time chronology, no reused events')
 return {'textures':22,'fills':30,'measures':measures,'events':len(events)}
def image_verify(root,row,snap,transport,expected,geometry=None,geometryBefore=None,pair=None,pairGeometry=None):
 im=image_bytes(root,row);a,z=snap[row['nativeBefore']],snap[row['nativeAfter']];unchanged(a,z,'actual captured image no source write')
 need(a['page']==z['page']==row['page']and a['loader']==z['loader']and a['frame']==z['frame']and a['documentToken']==z['documentToken']and a['executionContext']==z['executionContext']and a['theme']==z['theme'] and a['ordinal']<z['ordinal'] and a['scroll']==z['scroll'] and row['originalScroll']==row['restoredScroll'],'current actual compositor document/theme and restored source scroll')
 p,d,ev=doc(transport,a)
 k=row['kind'];q=row.get('detail',{});theme=a['theme']
 if k!='table':
  source_image_owner(q,row['selector']);
  if k=='chart' or k=='webgl' and q.get('drawingChart') is not None:
   c=q['chart']if k=='chart'else q['drawingChart'];calls=c['calls'];need(len(calls)==2 and a['documentToken']==calls[0]['documentToken']==calls[1]['documentToken'] and all(type(v['ordinal'])is int and type(v['time'])in(int,float)and math.isfinite(v['time'])for v in calls) and 0<calls[0]['ordinal']<calls[1]['ordinal']<a['ordinal'] and calls[0]['time']<=calls[1]['time']<=a['time'],'actual current native chart text source document chronology')
   cs=read(pathlib.Path(root).parent/'scan.json');origin=p['origin']
   for call,phase in zip(calls,('chartTitle','chartFooter')):
    source_stack(call['stack'],cs,phase,'documentary',origin);site=next(x for x in cs if x['phase']==phase)
    need(any(p['requests'][i]['url']==origin+site['file']and p['requests'][i]['type']=='Script'and p['bodies'][i]['sha256']==site['sha256']for i in d['ids']),'actual chart painter exact same observed compiled document module body')
  r=q['rect'];need(q['theme']==theme and row['clip']==[max(0,math.floor(r['x'])),max(0,math.floor(r['y'])),math.ceil(r['x']+r['width']),math.ceil(r['y']+r['height'])],'exact native source owner crop enclosure')
 else:
  r=row['actual'];need(r['ownerTag']=='DIV'and 'ta-scroll'in r['ownerClass'].split()and r['ownerConnected']is True and r['ownerTable']=='tsx-archive-record-table'and r['documentOwner']is True,'exact actual record table scroll owner')
  x,y,w,h=r['rect'];rx,ry,rw,rh=r['rowRect'];need(row['clip'][0]==max(0,math.floor(x))and row['clip'][1]==math.floor(ry)and row['clip'][2]<=math.ceil(x+w)and row['clip'][3]==math.ceil(ry+rh),'actual table tile exact owner crop enclosure')
 if k=='webgl':
  c=q['camera'];cb=q['cameraBefore'];kind=c['kind'];id=c['rendererCanvas'];camera_check(c,kind);camera_snapshot(cb,a,ev);camera_snapshot(c,z,ev);stable_camera(cb,c)
  need(not any(x['id']==id and a['ordinal']<x['ordinal']<z['ordinal']for x in ev['frames'])and cb['renderOrdinal']==c['renderOrdinal'],'static native screenshot no source draw or clear between pre/post source camera/snapshot')
  need(geometry is not None and geometryBefore is not None and geometry['id']==q['geometry']and geometryBefore['id']==q['geometryBefore']and geometry['id']!=geometryBefore['id']and {k:v for k,v in geometry.items()if k!='id'}=={k:v for k,v in geometryBefore.items()if k!='id'}and geometry['raw']==a['raw']==z['raw'],'exact current pre/post native screenshot source geometry unchanged')
  need(c['context']==a['graphics'][id]['context']==z['graphics'][id]['context'],'actual source image same owned native context')
  ev=doc(transport,a)[2];frames=[x for x in ev['frames']if x['id']==id and x['kind']=='clear'and x['ordinal']<=z['ordinal']];need(frames and frames[-1]['context']==c['context']and equal_numeric(frames[-1]['color'],expected['matte'][theme],2e-7),'actual image latest native source clear/matte');draws=[x for x in ev['frames']if x['id']==id and x['kind']=='draw'and frames[-1]['ordinal']<x['ordinal']<=z['ordinal']];need(draws and draws[-1]['ordinal']==c['renderOrdinal']and draws[-1]['context']==c['context']and draws[-1]['bound']['scene']==c['scene']and draws[-1]['bound']['camera']==c['camera']and equal_numeric(draws[-1]['bound']['matrix'],c['matrix'])and equal_numeric(draws[-1]['bound']['projection'],c['projection'])and draws[-1]['actual']==c['backing']and draws[-1]['raw']==a['raw']and draws[-1]['writes']==a['writes']and draws[-1]['lease']==a['lease']and current_frame_rect(draws[-1],c),'exact latest source-owned native draw/current scene camera context viewport backing raw and lease')
  palette=(232,223,206)if theme=='light'else(48,47,45);pixels=im.getdata();matte=sum(max(abs(x-y)for x,y in zip(s,palette))<=4 for s in pixels);distinct=len({s for s in pixels});need(matte>=.02*im.width*im.height and distinct>40,'actual visible native model plus matching matte and nonflat geometry')
  need(geometry is not None and geometry['scene']==c['scene']and geometry['context']==c['context'],'actual image same independently verified source scene')
  if kind=='desk':
   cs=read(pathlib.Path(root).parent/'scan.json');plaque_native_aggregate(geometry,a,p,d,cs)
   if row['name'].endswith('-cards')and a['client'][0]>=1000:need(texture_projected(im,row['clip'],c,geometry),'actual projected full desktop source label texture roster')
  elif row['name'].endswith('-chart'):need(overlay_texture_support(im,row['clip'],c,geometry,drawing_view(a),theme,q['drawingChart']),'actual projected original drawing chart')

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
    need(overlay_texture_support(im,clip,c,geometry,drawing_view(a),theme,q['drawingChart']),'exact source overlay material and texture')
    for group,mesh,X,Y,p in matches:
     a1,a2=distributed[group];distributed[group]=(a1,a2+1)
  if not sufficient():
   # Only the known one-pixel installed shell silhouette can repair its
   # local source coverage tally after the original strict gates fail.
   for group,mesh,X,Y,pixel in near:
    if group==(0,0)and silhouette_edge_support(row,a,c,geometry,mesh,X,Y,im,other,other_theme,label,pair):
     a1,a2=distributed[group];distributed[group]=(a1,a2+1);break
  need(sufficient(),'distributed actual model interior and exterior matte support across projected source geometry')
 elif k=='photo':
  exact_photo(im,row,p,d)
 elif k=='file':
  need(q['input']['id']=='tsx-archive-file'and q['input']['type']=='file'and q['input']['tag']=='INPUT'and contains([q['rect'][k]for k in ('x','y','width','height')],q['input']['rect'],1),'actual complete native contained chooser image')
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
  marker=[name for name,tokens in [('documentary',('Original detached abstract drawing overlay','Original metric GLB loaded')),('desk',('Fictional dry archive base','FICTIONAL DRY CARDS / NO SAMPLE')),('state',('tsx-fictional-archive-','tsx-fictional-inventory-report-'))]if all(t in text for t in tokens)]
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
 expectedPrior=json.loads('{"run":53058949641,"head":"151ed7c67ee1300642c2daa949614fb36bf03e7a","branch":"equipment/qa-07-14-tsx-first-750e7b","jobs":{"capture (normal)":[164298938222,"success"],"capture (visual)":[164298938449,"success"],"capture (pointer)":[164298938485,"success"],"capture (focus)":[164298938504,"success"],"capture (gl)":[164298938527,"success"],"capture (narrow_768)":[164298938541,"success"],"capture (lifecycle)":[164298938549,"success"],"capture (narrow_390)":[164298938567,"success"],"capture (narrow_320)":[164298938570,"success"],"capture (viewport)":[164298938585,"success"],"capture (consent)":[164298938602,"success"],"capture (integrity)":[164298938621,"success"],"capture (authority)":[164298938646,"success"],"strict-union":[164300860324,"failure"]},"artifacts":{"tsx-0714-focus":[18369390340,1680660,"sha256:7a1163a5e4d7eb557a7e65664e1e5e72ff47c429475f83284437f55e65bade4f"],"tsx-0714-strict-union":[18369361432,479989,"sha256:3a133aa416210e627da10a1fc34ec237cc3ece89a77b93a5aff1d8d1b7658e9e"],"tsx-0714-narrow_768":[18369350404,13773807,"sha256:480ee32b872409e3a14b4f5b472539ce412b1804ae28c4346d42876fa589a1db"],"tsx-0714-narrow_390":[18369335265,10145212,"sha256:25e6c100ae54a571cfd390909ac6981403403be2edb603332803f544753f54f5"],"tsx-0714-gl":[18369300427,678699,"sha256:fc4d1312d437d125760d60f5d2de6697772a56479c88e04c5507c444831e6b15"],"tsx-0714-visual":[18369096848,20112883,"sha256:b9656f7e7daf089f63a19a0b7b090c0c8f8556f29f8093cdcd8bfc958487f3b7"],"tsx-0714-lifecycle":[18368921463,1198900,"sha256:b3c4771df9ac493d6d6dd32d39daf404bd3bfe06e48f86065a3f8e66940914fd"],"tsx-0714-normal":[18368617091,1925539,"sha256:227dbff272d601170081f2ae486bdfbd96fe7d15f731cc9bf9deda0c8edab324"],"tsx-0714-integrity":[18368342195,687061,"sha256:311ce3115c7ba3f8289e7e2620b673ce5a6da95fa4afa89b680aad0edacbcd9e"],"tsx-0714-narrow_320":[18368262329,10748469,"sha256:5c70dab50ae90fbcc8e31840570bec46d4483c694caf2021ce1a2620670da97e"],"tsx-0714-authority":[18368098326,1120669,"sha256:d26e9b7ce9b36d053b01e7fbf0260d87df975990b1af5f37c0eb595ee74f5fda"],"tsx-0714-pointer":[18367889032,2110718,"sha256:8f6e803169f4eaaaced09c9f04fe05cf0a1d295687ee342bce34f1e5e3a81d68"],"tsx-0714-viewport":[18367654056,804704,"sha256:eecdfc23c2c843b3bef3f12aaaac63be6fb5e92dce9c02adde485ef518b8a05d"],"tsx-0714-consent":[18367039967,825846,"sha256:a8f5a7a6af1b5f20772a38a65a4fe66f9447b3154a7c699e86c0861e10d03bc9"]},"conclusion":"failure"}')
 for n in ('verified.json','strict-union.zip'):
  need((root/'prior-first'/n).read_bytes()==(independent/'prior-first'/n).read_bytes(),'exact retained first official RED history '+n)
 need(read(root/'prior-first'/'verified.json')==expectedPrior,'exact first terminal official run/head/jobs/artifact RED roster')
 rawPrior=(root/'prior-first'/'strict-union.zip').read_bytes()
 need((len(rawPrior),SHA(rawPrior))==(479989,'3a133aa416210e627da10a1fc34ec237cc3ece89a77b93a5aff1d8d1b7658e9e'),'exact first terminal official strict RED artifact bytes')
 expectedSecond=json.loads('{"run":53064070896,"head":"1f70b50af5b971ee5c7a720e2560568af09691cf","branch":"equipment/qa-07-14-tsx-second-f200dc","jobs":{"capture (normal)":[164315748022,"success"],"capture (lifecycle)":[164315748296,"success"],"capture (visual)":[164315748349,"success"],"capture (authority)":[164315748374,"success"],"capture (narrow_320)":[164315748385,"success"],"capture (viewport)":[164315748423,"success"],"capture (gl)":[164315748438,"success"],"capture (pointer)":[164315748444,"success"],"capture (consent)":[164315748452,"success"],"capture (narrow_768)":[164315748486,"success"],"capture (focus)":[164315748537,"success"],"capture (narrow_390)":[164315748796,"success"],"capture (integrity)":[164315748879,"success"],"strict-union":[164319342419,"failure"]},"artifacts":{"tsx-0714-narrow_390":[18371706417,12167373,"sha256:7f3bffa09bedb3d7ca1248d5f9092f19b456bd28b5a3131127dcc2e77eaa71f2"],"tsx-0714-visual":[18371700297,22581023,"sha256:45121204685d0b419314d208902992619909a1168e41adc88572b4aea24d1f94"],"tsx-0714-viewport":[18371590798,1272813,"sha256:2d634dcbc28c3d6c541f145f9729065d533a1577a6b054dafad334587f438e72"],"tsx-0714-focus":[18371576646,2834353,"sha256:0f486bb2f043b2dd992dc3bc2799e48936af61299b08e6462cd0d40243226843"],"tsx-0714-consent":[18371550313,1295327,"sha256:c657695a87bff03ec2218749d2aae2ab97770928b0f9468f22d1b1818dd379e5"],"tsx-0714-authority":[18371441143,1814768,"sha256:1afda93ca642b214b2a3a1af29166390537f3f5e5b46f11323a260301eab8128"],"tsx-0714-narrow_320":[18371435460,12760478,"sha256:7a4fe18edcecf73761e09f16dff51350aaf58b409804c3114710baf717444ce4"],"tsx-0714-lifecycle":[18371426263,1895316,"sha256:58162d54dc5154b517d69a9bba259448e3d028bacadeb90effe74e35da8b5c11"],"tsx-0714-narrow_768":[18371166783,15903540,"sha256:2d742e18349eac5ea472b5601ca19e711a5d87738f20db64f39bf474fc4b97cc"],"tsx-0714-normal":[18371062502,2961804,"sha256:fd04549c71a91f5e7f7e3ef602177b7d02219c45e6e27ce76d4004594c1a1359"],"tsx-0714-pointer":[18370722920,3490761,"sha256:4f851fcf0ad908482ab42f039d6554e462ef541555c8362a1130a0ac752ac320"],"tsx-0714-integrity":[18370138823,1155169,"sha256:2e7882deceae17d18abca174b66b65b2a4d4a83c47f72803617576531b5fb0df"],"tsx-0714-gl":[18370138297,1147382,"sha256:969494f5fe384fd07f52b8227d83fe57674f9bd767e63545efc82ab092490e1e"],"tsx-0714-strict-union":[18370109422,948413,"sha256:467bb19918c7f095a515df721261af0dc5225d94d22691fada12f2ca03165456"]},"conclusion":"failure"}')
 for n in ('verified.json','strict-union.zip'):
  need((root/'prior-second'/n).read_bytes()==(independent/'prior-second'/n).read_bytes(),'exact retained second official RED history '+n)
 need(read(root/'prior-second'/'verified.json')==expectedSecond,'exact second terminal official run/head/jobs/artifact RED roster')
 rawSecond=(root/'prior-second'/'strict-union.zip').read_bytes()
 need((len(rawSecond),SHA(rawSecond))==(948413,'467bb19918c7f095a515df721261af0dc5225d94d22691fada12f2ca03165456'),'exact second terminal official strict RED artifact bytes')
 import zipfile
 with zipfile.ZipFile(io.BytesIO(rawSecond)) as priorZip:
  need(len(priorZip.namelist())==41 and priorZip.testzip()is None and priorZip.read('prior-first/strict-union.zip')==rawPrior and json.loads(priorZip.read('prior-first/verified.json'))==expectedPrior,'exact second immutable archive contains first terminal RED and verified metadata')
 b=root/'browser';status=read(b/'status.json');need(status=={'case':case,'revision':revision,'error':None,'pageerrors':[]},'official native case producer status')
 expected=read(independent/'expected24.json');need(equal_numeric(read(root/'expected24.json'),expected)and equal_numeric(read(root/'expected22.json'),expected),'actual independent dual Node geometry and canonical oracle')
 need(expected['source']=={'three':'182','modelBytes':48140,'modelSha':'3a754049e2626c0988dd5311d7b12b099435def36e059f70d1c38ed3881876f3','historyBytes':109503,'historySha':'f805cf5f8cb4e57a634219c911a4471a1917e1f5fcb8943c225c5a20df46a93b','historyRawSha':'da267657466254385e7a67a3b7db62133599e26e88724416c6198ebfdde2a311'},'exact pinned original and installed historical donor')
 need(len(expected['fixtures'])==96 and len({r['raw']for r in expected['fixtures']})==96,'all independent card/slot combinations')
 for row in expected['fixtures']:
  v=state(row['raw']);r=report(v);need(row['reportDigest']==SHA(json.dumps(r,ensure_ascii=False,separators=(',',':')).encode())and row['moved']==(canonical(transition(v,['move']))if r['canMove']else None),'independent exact canonical report and vacant transfer')
 build=read(independent/'built-index.json');sites=read(independent/'scan.json');need(read(root/'built-index.json')==build and read(root/'graph.json')==read(independent/'graph.json')and read(root/'scan.json')==sites,'independent standard rebuilt exact emitted route/AST closure and compiled source sites')
 need(len(sites)==10 and {q['phase']+':'+q['kind']for q in sites}=={'render:desk','render:documentary','ray:desk','ray:documentary','write:desk','blob:desk','blob:documentary','chartTitle:documentary','chartFooter:documentary','trayLabel:desk'},'exact native structural source call roster')
 need(read(root/'compiled'/'route-graph.json')==read(root/'graph.json') and read(independent/'compiled'/'route-graph.json')==read(independent/'graph.json'),'same raw retained and independently parsed exact route graph');compiled_receipt(root,independent,sites)
 minifier=read(root/'minifier-fixture.json');need(minifier==read(independent/'minifier-fixture.json')and minifier['version']=='0.25.12'and [(x['type'],x['raw'],x['decoded'])for x in minifier['rows']]==[('UnaryExpression','!0',True),('UnaryExpression','!1',False)]and [(r['file'],r['classes'])for r in minifier['markerMinified']]==[('client.mjs',['documentary']),('archive-rig.mjs',['desk']),('archive-client.mjs',['state'])] and all(type(r['bytes'])is int and r['bytes']>0 and re.fullmatch(r'[0-9a-f]{64}',r['sha256'])for r in minifier['markerMinified']) and minifier['combinedClasses']==['documentary','desk','state'] and sorted(q for r in minifier['markerMinified']for q in r['sites'])==['desk-blob','desk-ray','desk-render','desk-trayLabel','desk-write','documentary-blob','documentary-chartFooter','documentary-chartTitle','documentary-ray','documentary-render'],'exact independent lock-pinned actual minifier fixture syntax and source identities')
 sourcepins=read(root/'source-pins.json');need(sourcepins==read(pathlib.Path(__file__).with_name('source-pins.json'))==read(independent/'source-pins.json')and len(sourcepins)==83,'exact source pin roster retained');pins={q['path']:q for q in sourcepins}
 for p,q in pins.items():
  raw=pathlib.Path(p).read_bytes();need(len(raw)==q['bytes']and SHA(raw)==q['sha256']and hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==q['git'],'independent raw source pin '+p)
 lineage=read(root/'lineage.json');need(lineage==read(independent/'lineage.json')and lineage['base']==BASE and lineage['baseTree']==BASE_TREE and lineage['sourceTree']==SOURCE_TREE and lineage['qa']==revision and lineage['sourceCommit']=='f200dcc1390aa65803288971d11847a9b2b31ec9','exact approved direct-source and first natural isolated QA lineage')
 natural=read(root/'first-natural-event.json');need(natural=={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':revision,'ref':BRANCH}and natural['created']is True and natural['forced']is False and natural['deleted']is False,'exact first natural branch event')
 for version in ('22','24'):
  tap=(root/('source'+version+'.tap')).read_text();need(re.search(r'^# tests 53$',tap,re.M)and re.search(r'^# pass 53$',tap,re.M)and re.search(r'^# fail 0$',tap,re.M)and re.search(r'^# cancelled 0$',tap,re.M)and re.search(r'^# skipped 0$',tap,re.M),'exact dual source53 TAP')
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
  e=between(a,z,transport);selected=[x for x in e if x['type']=='change'and x['id']=='tsx-archive-file'and x['trusted']and len(x.get('files',[]))==1];need(len(selected)==1,'exact native file selection')
  f=selected[0]['files'][0];need(f['name']==q['name']and f['size']==len(raw)and abs(f['lastModified']-q['mtimeNs']/1e6)<=2,'exact native selected file identity/bytes');unchanged(a,z,'file selection itself cannot write')
  ev=doc(transport,a)[2];reads=[x for x in ev['fileReads']if selected[0]['ordinal']<x['ordinal']<z['ordinal']and x['name']==q['name']];need(len(reads)==1 and reads[0]['documentToken']==a['documentToken']and reads[0]['size']==len(raw)and reads[0]['lastModified']==f['lastModified']and selected[0]['ordinal']<reads[0]['ordinal']<reads[0]['resolvedOrdinal']<z['ordinal']and base64.b64decode(reads[0]['base64'],validate=True)==raw and reads[0]['raw']==reads[0]['resolvedRaw']==a['raw']and reads[0]['writes']==reads[0]['resolvedWrites']==a['writes']and reads[0]['lease']==reads[0]['resolvedLease']==a['lease']==lease_at(ev,reads[0]['ordinal'])==lease_at(ev,reads[0]['resolvedOrdinal']) and reads[0]['units']==reads[0]['resolvedUnits']==units(a['raw']),'actual native File read exact bytes and current lease')
  need(any(x['type']=='click'and x['trusted']and x['id']=='tsx-archive-file'and x['ordinal']<selected[0]['ordinal']for x in e),'actual native file chooser click before selection')
  if q['name']=='valid-import.json':
   x=next(y for y in actions if y['kind']=='consent');before,after=snap[x['before']],snap[x['after']];need(z['ordinal']<=before['ordinal']and before['raw']==a['raw'],'exact current offered file linked to affirmative modal')
   s=state(raw.decode());s['revision']=state(before['raw'])['revision']+1;bracket_write(transport,before,after,s,used)
   ev=doc(transport,a)[2];modals=[x for x in ev['modals']if reads[0]['resolvedOrdinal']<x['ordinal']<after['ordinal']];need([x['method']for x in modals]==['showModal','close']and modals[0]['before']is False and modals[0]['after']is True and modals[1]['before']is True and modals[1]['after']is False and all(x['id']=='tsx-archive-consent'and x['documentToken']==a['documentToken']and x['raw']==a['raw']and x['writes']==a['writes']and x['lease']==a['lease']for x in modals)and modals[0]['afterOrdinal']<before['ordinal']<modals[1]['ordinal']and all(lease_at(ev,x['ordinal'])==a['lease']for x in modals),'actual exact selected file opens current modal then native consent closes')
   need(not any(x['id']=='tsx-archive-file'and x['type']in('change','cancel')and x['trusted']and selected[0]['ordinal']<x['ordinal']<after['ordinal']for x in ev['events']),'no later selection/cancellation invalidates current offered file')
  elif q['name'].startswith('bad-'):need(not z['ledger']['modal']and 'Import refused:'in z['ledger']['status'],'actual malformed file refusal')
 for q in downloads:
  a,z=snap[q['before']],snap[q['after']];unchanged(a,z,'native export cannot write')
  raw=(b/q['file']).read_bytes();need((len(raw),SHA(raw))==(q['bytes'],q['sha256']),'exact downloaded native file bytes')
  sel=q['selector'];kind='documentary'if sel=='#json'else'desk';s=state(a['raw'])
  if kind=='documentary':
   want=drawing(drawing_view(a));filename='tsx-detached-drawing.json';want_bytes=(json.dumps(want,ensure_ascii=False,indent=2)+'\n').encode()
  elif sel=='#tsx-archive-save':want_bytes=canonical(s).encode();filename='tsx-fictional-archive-'+str(s['revision'])+'.json'
  else:need(sel=='#tsx-archive-report','known exact report export');want_bytes=(json.dumps(report(s),ensure_ascii=False,indent=2)+'\n').encode();filename='tsx-fictional-inventory-report-'+str(s['revision'])+'.json'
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
  a,z=snap['normal-start'],snap['drawing-rectangle'];need(drawing_view(z)==('rectangle','false')and any(x['trusted']and x['type']=='change'and x['id']=='shape'for x in between(a,z,transport)),'actual original drawing selection');unchanged(a,z,'original drawing no archive write')
  a,z=snap['drawing-rectangle:after'],snap['drawing-rotated'];need(drawing_view(z)==('rectangle','true')and any(x['trusted']and x['type']=='click'and x['id']=='rotate'for x in between(a,z,transport)),'actual original drawing rotation');unchanged(a,z,'original drawing no archive write')
  a,z=snap['drawing-rotated:after'],snap['drawing-reset'];need(drawing_view(z)==('strip','false')and any(x['trusted']and x['type']=='click'and x['id']=='reset'for x in between(a,z,transport)),'actual original drawing reset');unchanged(a,z,'original drawing no archive write')
  need(rn=={'doc-cycle','doc-rotate','doc-overlay','doc-passive','desk-card','desk-slot','desk-move','desk-occupied','desk-passive'}and ak=={'archiveForm':5,'partPrime':1,'part':12,'historyPassive':1}and {x['name']for x in actions if x['kind']=='archiveForm'}=={'form-item','form-slot','form-grid','form-move','form-reset'}and [x['id']for x in actions if x['kind'] in('partPrime','part')]==['45','2','4','6','16','24','29','34','36','37','42','44','45']and len(downloads)==4,'complete actual original/installed/source control roster')
 elif case=='pointer':need(rn=={*['pointer-desk-'+x for x in('mouse','pen','touch')],*['pointer-doc-'+x for x in('mouse','pen','touch')],'touch-recovery'}and ak=={'drag':1,'touchCancel':1,'unheld':2},'complete native pointer, drag, cancel and unheld camera roster')
 elif case=='focus':
  need(ak=={'focus':3}and rn=={'focus-recovery-'+x for x in ('mouse','pen','touch')},'complete native focus recovery roster');controls=read(b/'focus-controls.json');need(len(controls)==9,'actual native X11 focus control roster')
  for x in controls:need(x['window']==x['focused']and x['nativeTitle']and x['targetId'] and ((x['target']=='source'and x['source']['focused'])or(x['target']=='peer'and x['peer']['focused']and(not x['source']['focused']or x['source']['hidden']))),'native actual OS focus and Document visibility')
  a,h,z=(snap[k]for k in('hidden-theme-before','hidden-theme-held','hidden-theme-returned'));unchanged(a,h,'actual hidden theme change no archive write');unchanged(h,z,'actual visible theme return no archive write')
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
  a,z=snap['valid-cancel.json:after'],snap['dialog-rejected'];unchanged(a,z,'native reject');need(a['ledger']['modal']and not z['ledger']['modal']and any(x['trusted']and x['type']=='click'and x['id']=='tsx-archive-reject'for x in between(a,z,transport)),'exact actual native reject')
 elif case=='gl':need(ak=={'gl':3}and {q['name']for q in actions}=={'delayed-documentary','ledger-live','documentary-live'},'complete actual native GL roster')
 elif case=='lifecycle':need(ak=={'lifecycle':1}and rn=={'lifecycle-write','lifecycle-successor'},'complete actual native lifecycle')
 elif case=='integrity':
  a,z=snap['corrupt-start'],snap['integrity-recovered'];need(a['raw']=='wrong\x00\ud800\n'and a['writes']==z['writes']==0 and len(downloads)==1 and any(q['type']=='storage'and q['trusted']and q.get('storageLocal')and q.get('key')==KEY and q.get('oldValue')==a['raw']and q.get('newValue')==z['raw']for q in between(a,z,transport)),'actual lossless corrupt source raw/peer recovery')
  end=snap['integrity-retired'];need(end['raw']==a['raw']and end['writes']==z['writes']==0 and end['ledger']['authority']=='Read only'and end['ledger']['reading'].startswith('Last verified snapshot, not current · ')and end['ledger']['selection']=='Current state unknown; no transfer.' and end['ledger']['save']and end['ledger']['report'],'exact native later peer corruption, no fabricated current state or export')

 elif case=='viewport':need(ak=={'viewport':10}and {(q['canvas'],q['name'])for q in actions}=={(i,n)for i in(DOC,DESK)for n in ('collapsed','positive','fractional','subpixel','recovered')},'complete both-source native layout intervention cases')
 else:
  need(ak=={'visualCam':12}and len(roles)==20 and len([q for q in images if q['kind']=='webgl'])==12 and len([q for q in images if q['kind']=='chart'])==4 and len([q for q in images if q['kind']=='file'])==2 and len([q for q in images if q['kind']=='photo'])==4,'exact both-theme complete source visual roster')
  layout_checks(layout,case,snap)
  want={(theme+'-'+asset+'-'+view,'#'+id,'webgl')for theme in('light','dark')for asset,id,views in [('direct',DOC,('whole','chart')),('history',DOC,('whole','front')),('desk',DESK,('overview','cards'))]for view in views}
  for theme in ('light','dark'):
   want.update((theme+'-drawing-'+v,'#drawing','chart')for v in('strip','rotated'));want.add((theme+'-file-control','.ta-io label:has(#tsx-archive-file)','file'))
   want.update((theme+'-photo-'+v,'article.tsx0714 img[src$="'+v+'.webp"]','photo')for v in('reference-front','reference-rear'))
   want.update((theme+'-role-'+v.replace('#','').replace('.','-'),v,'role')for v in ROLE_TAGS)
  ordinary=[(x['name'],x['selector'],x['kind'])for x in images if x['kind']!='table'];need(len(ordinary)==len(want)and set(ordinary)==want and len({x['name']for x in images})==len(images),'exact source visual names/selectors and theme roster')
  need({(x['name'],x['selector'])for x in roles}=={(n,v)for n,v,k in want if k=='role'},'exact typed native role census')
  need(all(x['selector']=='.ta-scroll:has(#tsx-archive-record-table)'and re.fullmatch(r'(light|dark)-table-0-\d+-\d+',x['name'])for x in images if x['kind']=='table'),'exact native table owner/name roster')
  pre=read(b/'preassert.json');verify_preassert(pre,images)
  for q in images:
   action=next((x for x in actions if x['kind']=='visualCam'and x['name']==q['name']),None);g=gs[action['geometry']]if action else None
   if action:need(action['geometry']==q['detail']['geometry']and equal_numeric(action['camera'],q['detail']['camera']),'exact actual captured model camera and geometry')
   gb=gs[q['detail']['geometryBefore']]if action else None;pair=None;pg=None
   if action:
    theme=q['detail']['theme'];opp='dark'if theme=='light'else'light';matches=[x for x in images if x['name']==opp+q['name'][len(theme):]];need(len(matches)==1,'exact counterpart model image');pair=matches[0];pg=gs[pair['detail']['geometry']]
   im=image_verify(b,q,snap,transport,expected,g,gb,pair,pg);a=snap[q['nativeBefore']];theme=a['theme'];need(q['name'].startswith(theme+'-'),'actual image theme')
   if q['kind']=='chart':glyphs+=chart_verify(im,b,q,a)
   elif q['kind']=='role':
    d,l=a['documentary'],a['ledger'];want={'h1.pageTitle':'Thermo Scientific TSX60086A · Documentary exhibit','#status':d['status'],'#asset':d['asset'],'#part-info':d['partInfo'],'#tsx-archive-reading':l['reading'],'#tsx-archive-comparison':l['comparison'],'#tsx-archive-selection':l['selection'],'#tsx-archive-provenance':l['provenance'],'#tsx-archive-authority':l['authority'],'#tsx-archive-status':l['status']}[q['selector']]
    need(sum(r['name']==q['name']and r['selector']==q['selector']and r['detail']==q['detail']for r in roles)==1,'actual source role image receipt');glyphs+=role_verify(im,q['detail'],theme,q['clip'],want,b,(*doc(transport,a)[:2],a))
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
 origin='http://127.0.0.1:1234';docurl=origin+ROOT;parent='/_astro/simulator.Exact.js';asset='/equipment/07-14/tsx60086a-documentary.glb'
 graph={ENTRY:{'edges':[dict(parent=ENTRY,path=parent,url=parent,kind='html-script')]},parent:{'edges':[dict(parent=parent,path=asset,url=asset,kind='explicit-loader',loaderMethod='loadAsync',callStartLine=0,callStartColumn=100,callEndLine=0,callEndColumn=145)]},asset:{}}
 req=dict(url=origin+asset,type='Fetch',initiator={'type':'script','url':origin+parent,'lineNumber':0,'columnNumber':110});live={ENTRY:{ROOT},parent:{parent},asset:{asset}}
 pos(exact_parent(req,asset,asset,origin,graph,docurl,live),'exact original native typed GLB loader')
 for typ in ('Image','Script','XHR'):neg(lambda typ=typ:exact_parent(dict(req,type=typ),asset,asset,origin,graph,docurl,live),'wrong loader type')
 for col in (99,146,999):neg(lambda col=col:exact_parent(dict(req,initiator=dict(req['initiator'],columnNumber=col)),asset,asset,origin,graph,docurl,live),'wrong loader coordinate')
 for path in ('/simulations/crystal-palace/working-models/07-14.glb.gz',):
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
 A=canonical(dict(state(None),revision=1,selected='CARD-04'));B=canonical(dict(state(None),revision=2,selected='CARD-02'));url='http://127.0.0.1:4000'+ROOT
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
 # Station-specific independent geometry, schema, movement and visible chart adversaries.
 a=state(None);pos(report(a)['counts']=={'declared':8,'occupied':8,'empty':4,'slots':12},'exact source archive conservation')
 for id in ITEMS:
  for slot in SLOTS:
   q=dict(a,selected=id,destination=slot);r=report(state(canonical(q)));need(r['selected']['id']==id and len(set(x['slot']for x in r['rows']))==8,'independent all96 dry card/slot choices')
   if r['canMove']:need(transition(q,['move'])['locations'][ITEMS.index(id)]==slot,'exact vacant target only')
   else:neg(lambda q=q:transition(q,['move']),'occupied move')
 pos(True,'all96 exact independent slot choices')
 for k,v in [('revision',True),('revision',1.5),('locations',['S01']*8),('locations',list(SLOTS[:7])),('selected','CARD-99'),('destination','S13'),('equipment','foreign'),('schema','foreign')]:neg(lambda k=k,v=v:state(canonical(dict(a,**{k:v}))),'invalid canonical member '+k)
 for raw in [canonical(a)+' ',canonical(a).replace('"revision":0','"revision":0,"revision":0'),canonical(report(a))]:neg(lambda raw=raw:state(raw),'noncanonical source')
 for act in [['item','bad'],['slot','bad'],['move','extra'],['unknown']]:neg(lambda act=act:transition(a,act),'unknown dry archive action')
 for shape,area,perimeter in [('strip',1600,200),('rectangle',1500,160),('square',1600,160)]:
  for rot in ('false','true'):
   r=drawing((shape,rot))['comparison'];pos(r['areaMm2']==area and r['perimeterMm']==perimeter,'original exact fixed shape area/perimeter')
 # Deliberately modeled exact pixel evidence: independent geometry, source glyph cells and actual crop rules.
 def make_chart(view,theme):
  m=chart_metrics(view);paper=matte_palette(theme);dark=theme=='dark';ink=(240,231,213)if dark else(48,45,40);chosen=(231,184,120)if dark else(146,90,37);reference=(167,182,179)if dark else(100,124,131);grid=(146,134,116)if dark else(136,125,110)
  im=Image.new('RGBA',(480,320),paper+(255,));d=ImageDraw.Draw(im);k=m['grid']
  for j in range(-5,6):
   d.line((240+j*10*k,169.6-43*k,240+j*10*k,169.6+43*k),fill=grid+(255,),width=1);d.line((240-50*k,169.6+j*8*k,240+50*k,169.6+j*8*k),fill=grid+(255,),width=1)
  x,y,w,h=m['rect'];d.rectangle((x,y,x+w,y+h),outline=chosen+(255,),width=3)
  x,y,w,h=m['reference']
  for a,b,L,horizontal in ((x,y,w,True),(x,y+h,w,True),(x,y,h,False),(x+w,y,h,False)):
   for i in range(0,int(L),11):d.line((a+i,b,a+min(i+6,L),b)if horizontal else(a,b+i,a,b+min(i+6,L)),fill=reference+(255,),width=2)
  # Deterministic modeled raster only: independently phased source dash
  # samples and exact underlay, not a claim about a native canvas capture.
  for side,run,phase,pt,back in source_dash_samples(m,theme,paper,grid):im.putpixel(pt,(reference if phase=='on'else back)+(255,))
  ft=ImageFont.truetype(FONT_PATHS['Twentieth Century/400'],28);calls=[]
  for text,y in ((m['title'],30),(m['footer'],306)):
   adv=[ft.getlength(text[:i])for i in range(len(text)+1)];d.text((240,y),text,font=ft,fill=ink+(255,),anchor='ms');metrics=[]
   for ch in text:
    a,b,c,e=ft.getbbox(ch,anchor='ms')
    if ch in ('·','°'):
     mask,offset=ft.getmask2(ch,anchor='ms');e=offset[1]+mask.getbbox()[3]
    metrics.append(dict(char=ch,width=ft.getlength(ch),left=-a,right=c,ascent=-b,descent=e))
   calls.append(dict(text=text,x=240,y=y,maxWidth=440,color='#f0e7d5'if dark else'#302d28',align='center',baseline='alphabetic',canvas='drawing',owner=True,font='28px Twentieth Century, Arial, sans-serif',advances=adv,charMetrics=metrics))
  return dict(id='drawing',owner=True,backing=[480,320],font='28px Twentieth Century, Arial, sans-serif',align='left',baseline='alphabetic',pixels=base64.b64encode(im.tobytes()).decode(),calls=calls)
 for theme in ('light','dark'):
  q=make_chart(('strip','false'),theme);pos(chart_pixels(q,('strip','false'),theme)[0].size==(480,320),'modeled exact source chart geometry/glyphs')
  for attr,v in [('owner',False),('font','20px Arial'),('backing',[320,320]),('pixels',base64.b64encode(bytes(480*320*4)).decode())]:neg(lambda attr=attr,v=v:chart_pixels(dict(q,**{attr:v}),('strip','false'),theme),'forged source canvas '+attr)
  z=copy.deepcopy(q);z['calls'][0]['text']='fabricated';neg(lambda z=z:chart_pixels(z,('strip','false'),theme),'forged actual source text call')
  z=copy.deepcopy(q);im=Image.frombytes('RGBA',(480,320),base64.b64decode(z['pixels']));ImageDraw.Draw(im).rectangle((0,0,480,46),fill=matte_palette(theme)+(255,));z['pixels']=base64.b64encode(im.tobytes()).decode();neg(lambda z=z:chart_pixels(z,('strip','false'),theme),'erased chart title with otherwise valid source records')
  z=copy.deepcopy(q);z['calls'][0]['charMetrics'][0]['ascent']+=10;neg(lambda z=z:chart_pixels(z,('strip','false'),theme),'forged signed native glyph extent')
  z=copy.deepcopy(q);im=Image.frombytes('RGBA',(480,320),base64.b64decode(z['pixels']));original=im.copy();paper=matte_palette(theme);ink=(240,231,213)if theme=='dark'else(48,45,40)
  for row in z['calls']:
   text=row['text'];y=row['y'];adv=row['advances'];scale=min(1,440/adv[-1]);left=240-adv[-1]*scale/2
   ImageDraw.Draw(im).rectangle((0,max(0,y-29),479,min(319,y+8)),fill=paper+(255,))
   for i,ch in enumerate(text):
    if ch.isspace():continue
    x0=math.ceil(left+adv[i]*scale);x1=math.ceil(left+adv[i+1]*scale);hits=[(x,t)for x in range(x0,x1)for t in range(y-28,min(320,y+7))if color_distance(original.getpixel((x,t))[:3],ink)<=35]
    chosen=next(((x,t)for x,t in hits if (x+1,t)in hits or(x,t+1)in hits),None)
    if chosen:
     x,t=chosen;im.putpixel((x,t),ink+(255,));im.putpixel((x+1,t)if(x+1,t)in hits else(x,t+1),ink+(255,))
  z['pixels']=base64.b64encode(im.tobytes()).decode();neg(lambda z=z:chart_pixels(z,('strip','false'),theme),'two adjacent ink pixels per glyph are not a readable chart')
  z=copy.deepcopy(q);im=Image.frombytes('RGBA',(480,320),base64.b64decode(z['pixels']));grid=(146,134,116)if theme=='dark'else(136,125,110);ref=(167,182,179)if theme=='dark'else(100,124,131);m=chart_metrics(('strip','false'));x,y,w,h=m['reference'];ImageDraw.Draw(im).rectangle((x,y,x+w,y+h),outline=ref+(255,),width=3)
  for side,run,phase,pt,back in source_dash_samples(m,theme,paper,grid):im.putpixel(pt,ref+(255,))
  z['pixels']=base64.b64encode(im.tobytes()).decode();neg(lambda z=z:chart_pixels(z,('strip','false'),theme),'solid reference stroke cannot masquerade as 6/5 dashed boundary')

 # Exact local overlay-only grid AA witness and independently signed
 # high punctuation bounds; no direct chart fallback and no baseline waiver.
 c=make_chart(('strip','false'),'light')
 for ch in ('·','°'):
  z=copy.deepcopy(c);a=next(x for x in z['calls'][0]['charMetrics']if x['char']==ch);a['descent']=0
  neg(lambda z=z:chart_pixels(z,('strip','false'),'light'),'old artificial baseline descent cannot stand in for high punctuation '+ch)
 q=Image.frombytes('RGBA',(480,320),base64.b64decode(c['pixels'])).convert('RGB');m=chart_metrics(('strip','false'));paper=matte_palette('light');grid=(136,125,110);ref=(100,124,131)
 for y in (133,134,199,200,210,211,85,86,87,100,101,102,230,231,232):
  q.putpixel((287,y),(160,150,134));q.putpixel((288,y),(208,199,182))
 pos(bool(reference_dash_proof(q,m,'light',paper,grid,ref,overlay=True)),'exact modeled light overlay gap with independent source stripe')
 neg(lambda:reference_dash_proof(q,m,'light',paper,grid,ref,overlay=False),'exact overlay stripe cannot act as direct chart waiver')
 for x,y in ((287,85),(288,86),(288,133),(287,133)):
  z=q.copy();z.putpixel((x,y),paper if y in (85,86)else ref)
  if y==133:z.putpixel((x,134),ref)
  neg(lambda z=z:reference_dash_proof(z,m,'light',paper,grid,ref,overlay=True),'forged actual overlay gap witness '+str((x,y)))
 # Exact modeled aspect-matched plaque native source receipt with the
 # independent pinned font, native-shaped signed metrics, adjacent measured
 # sizes, and isolated full raster. Not a new native screenshot.
 def modeled_plaque(name):
  w,d,lines=plaque_spec(name);W,H=js_round(w*2048),js_round(d*2048);im=Image.new('RGB',(W,H),(238,227,206));dr=ImageDraw.Draw(im);edge=max(1,js_round(H*.022));inset=max(2,js_round(H*.025))
  # Pillow centered stroke equivalent modeled exact border anchors.
  dr.rectangle((inset-edge//2,inset-edge//2,W-inset+edge//2,H-inset+edge//2),outline=(72,66,58),width=edge)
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
   calls.append(dict(ordinal=ordinal,time=ordinal,text=text,x=X,y=Y,argCount=3,color='#282620',align='left',baseline='alphabetic',canvas='detached-source-texture',owner=True,font=fontstr(size),advances=[ft.getlength(text[:j])for j in range(len(text)+1)],whole=m,measures=ms,charMetrics=[dict(char=ch,**metric(ft,ch))for ch in text],documentToken='D'))
  enc=lambda im:'data:image/png;base64,'+base64.b64encode((lambda b:(im.save(b,format='PNG'),b.getvalue())[1])(io.BytesIO())).decode()
  return dict(sourceMesh='m1',canvasOwner=True,width=W,height=H,colorSpace='srgb',texture='tx1',png=enc(im),paint=paint,calls=calls),im,enc
 for name in ('Tray identity','Slot identifier S01','Card identifier CARD-01','Move key'):
  t,im,enc=modeled_plaque(name);pos(texture_pixels(t,'m1',name).size==(t['width'],t['height']),'modeled exact dynamic source plaque native text/canvas '+name)
  for k,v in [('sourceMesh','m2'),('canvasOwner',False),('colorSpace','linear'),('width',t['width']-1)]:neg(lambda k=k,v=v:texture_pixels(dict(t,**{k:v}),'m1',name),'forged exact source texture '+k)
  for k,v in [('text','CARD-99'),('x',t['calls'][0]['x']+3),('argCount',4),('font','bold 42px Arial, sans-serif'),('documentToken','foreign')]:
   z=copy.deepcopy(t);z['calls'][0][k]=v;neg(lambda z=z:texture_pixels(z,'m1',name),'wrong native source plaque line '+k)
  z=copy.deepcopy(t);z['calls'][0]['measures'][-1]['metrics']['width']+=1;neg(lambda z=z:texture_pixels(z,'m1',name),'foreign final native fit metric')
  z=copy.deepcopy(t);c=z['calls'][0];c['measures'][0]['metrics']=dict(c['whole']);neg(lambda z=z:texture_pixels(z,'m1',name),'forged next fitting size')
  z=copy.deepcopy(t);erased=im.copy();reg=plaque_regions(t['width'],t['height'],len(t['calls']))[0];x,y,w,h=reg;ImageDraw.Draw(erased).rectangle((x,y,x+w-1,y+h-1),fill=(238,227,206));z['png']=enc(erased);neg(lambda z=z:texture_pixels(z,'m1',name),'blank source plaque line texture')
  z=copy.deepcopy(t);erased=im.copy();c=z['calls'][0];left=math.ceil(c['x']);right=math.ceil(c['x']+c['advances'][1]);top=math.floor(c['y']-c['whole']['ascent'])-2;bottom=math.ceil(c['y']+c['whole']['descent'])+2;ImageDraw.Draw(erased).rectangle((left,top,right-1,bottom-1),fill=(238,227,206));z['png']=enc(erased);neg(lambda z=z:texture_pixels(z,'m1',name),'single missing source plaque glyph')
  if len(t['calls'])==2:
   z=copy.deepcopy(t);z['calls']=z['calls'][:1];neg(lambda:texture_pixels(z,'m1',name),'missing secondary source card class')
   z=copy.deepcopy(t)
   for earlier,later in zip(z['calls'][0]['measures'],z['calls'][1]['measures']):later['ordinal']=earlier['ordinal'];later['time']=earlier['time']
   neg(lambda:texture_pixels(z,'m1',name),'forged second-line native fit measures reused from first line')
   z=copy.deepcopy(t);z['calls'][1]['measures'][0]['time']=z['calls'][0]['time']-1
   neg(lambda:texture_pixels(z,'m1',name),'second-line native fit timestamp precedes first fill despite later ordinal')
 # Integrated actual-shaped aggregate with all 22 plausible
 # producer schema objects and 30 source fill calls. Uses the production
 # image_verify's helper, with exact same-document compiled owner join.
 names=['Tray identity',*('Slot identifier '+id for id in SLOTS),*('Card identifier '+id for id in ITEMS),'Move key']
 origin='http://127.0.0.1:1234';site={'phase':'trayLabel','kind':'desk','file':'/_astro/Exact.js','sha256':'a'*64,'line':10,'column':20,'call':'g.fillText(text,fit.x,fit.y)'}
 pp={'origin':origin,'requests':{'r':{'url':origin+site['file'],'type':'Script'}},'bodies':{'r':{'sha256':site['sha256']}}};dd={'ids':['r']};aa={'documentToken':'D','ordinal':3000,'time':3000};gg={'meshes':[]}
 for i,name in enumerate(names):
  t,im,enc=modeled_plaque(name);m='mesh-'+str(i);t['sourceMesh']=m;t['texture']='tex-'+str(i)
  allEvents=[t['paint'],*[q for c in t['calls']for q in [*c['measures'],c]]]
  for e in allEvents:e['ordinal']+=100*i;e['time']+=100*i
  for c in t['calls']:c['stack']='Error\n    at paint ('+origin+site['file']+':11:21)'
  gg['meshes'].append({'name':name,'uuid':m,'texture':t})
 result=plaque_native_aggregate(gg,aa,pp,dd,[site]);pos(result=={'textures':22,'fills':30,'measures':60,'events':112},'integrated full native-shaped desk texture image aggregate')
 for desc,change in [('duplicate texture UUID',lambda g:g['meshes'][1]['texture'].__setitem__('texture',g['meshes'][0]['texture']['texture'])),('foreign source mesh owner',lambda g:g['meshes'][1]['texture'].__setitem__('sourceMesh','foreign')),('duplicate source label mesh',lambda g:g['meshes'][1].__setitem__('name',g['meshes'][0]['name'])),('foreign native line document',lambda g:g['meshes'][1]['texture']['calls'][0].__setitem__('documentToken','foreign')),('foreign native fit document',lambda g:g['meshes'][1]['texture']['calls'][0]['measures'][0].__setitem__('documentToken','foreign')),('singular legacy call schema',lambda g:g['meshes'][1]['texture'].__setitem__('calls',[])),('future native paint',lambda g:g['meshes'][1]['texture']['paint'].__setitem__('time',4000)),('foreign compiled native call',lambda g:g['meshes'][1]['texture']['calls'][0].__setitem__('stack','Error at foreign:1:1'))]:
  z=copy.deepcopy(gg);change(z);neg(lambda z=z:plaque_native_aggregate(z,aa,pp,dd,[site]),'integrated aggregate rejects '+desc)
 # Preserve a completely internally valid second plaque sequence but
 # duplicate all its native paint/measure/fill ordinals and times with
 # another owner. The per-texture gate still passes; aggregate must fail.
 z=copy.deepcopy(gg);t=z['meshes'][2]['texture'];events=[t['paint'],*[q for c in t['calls']for q in [*c['measures'],c]]]
 for e in events:e['ordinal']-=100;e['time']-=100
 pos(texture_pixels(t,z['meshes'][2]['uuid'],z['meshes'][2]['name']).size==(215,70),'individual valid texture cannot authorize duplicate cross-owner events')
 neg(lambda:plaque_native_aggregate(z,aa,pp,dd,[site]),'cross-owner duplicate native paint/measure/fill ordinals')
 neg(lambda:plaque_native_aggregate(gg,aa,dict(pp,bodies={'r':{'sha256':'b'*64}}),dd,[site]),'integrated native exact source painter HTTP module body missing')
 # Independent source projected ink dimensions, not a substitute for
 # native compositor ink/paper/texture. Exact simple camera model.
 cam={'matrix':[1,0,0,0,0,1,0,0,0,0,1,0,0,0,1,1],'projection':[1,0,0,0,0,1,0,0,0,0,-1.002,-1,0,0,-.02,0],'rect':{'x':0,'y':0,'width':800,'height':600}}
 plane={'matrix':[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]};c={'x':30,'y':55,'whole':{'left':0,'right':150,'ascent':50,'descent':0}}
 extent=plaque_projected_ink_extent(cam,plane,c,.105,.034,215,70)
 pos(desktop_plaque_extent('Slot identifier S01',extent)and abs(extent[0]-400*.105*150/215)<1e-8 and abs(extent[1]-300*.034*50/70)<1e-8,'modeled independently projected bounded native ink dimensions')
 neg(lambda:need(desktop_plaque_extent('Slot identifier S01',(3.75,2.12)),'source visible extent'),'old squeezed source plaque cannot claim desktop dimension proof')
 neg(lambda:need(desktop_plaque_extent('Tray identity',(281.37,2.99)),'source visible extent'),'old squeezed title cannot claim desktop dimension proof')
 # Exact UV footprint color adversaries independent of source renderer.
 paper=(238,227,206);ink=(40,38,32);tex=Image.new('RGB',(32,32),paper);ImageDraw.Draw(tex).rectangle((8,8,15,15),fill=ink)
 uv=[[9,9],[13,9],[13,13],[9,13]];blank=[[20,20],[24,20],[24,24],[20,24]]
 pos(projected_plaque_pixel(tex,uv,ink,'ink')and projected_plaque_pixel(tex,blank,paper,'paper'),'modeled source UV actual ink/paper footprints')
 for u,pix,kind in [(uv,paper,'ink'),(blank,ink,'ink'),(blank,(255,0,255),'ink'),(uv,(20,20,20),'ink'),(uv,paper,'paper'),(uv,ink,'paper'),([[-1,0],[2,0],[2,2],[-1,2]],ink,'ink')]:neg(lambda u=u,pix=pix,kind=kind:need(projected_plaque_pixel(tex,u,pix,kind),'source projection'),'wrong projected source footprint/pixel '+str((pix,kind)))
 # Authentic-shaped modeled H1 platform fallback provenance, using the
 # runner's actual font bytes solely as a modeled CSS node receipt.
 with tempfile.TemporaryDirectory()as tmp:
  root=pathlib.Path(tmp);fmt='%{file}\n%{family}\n%{postscriptname}\n%{style}\n';fpath,family,ps,style=subprocess.run(['fc-match','-f',fmt,'Arial:style=Regular'],check=True,capture_output=True,text=True).stdout.splitlines()
  raw=pathlib.Path(fpath).read_bytes();sha=SHA(raw);rel='platform-fonts/'+sha+'.ttf';(root/'platform-fonts').mkdir();(root/rel).write_bytes(raw);names,_=font_names(FONT_PATHS['Futura Book/400']);f=ImageFont.truetype(fpath,40)
  v={'offset':28,'end':29,'char':'·','node':0,'owner':{'tag':'H1','path':[]},'transform':'uppercase','font':'"Futura Book", Arial, sans-serif','weight':'400','size':'40px','letterSpacing':'3.2px','rect':[0,0,f.getlength('·')+3.2,44]}
  frame={'id':'F','loaderId':'current','url':'http://127.0.0.1:1234'+ROOT};page={'fontDomain':{'blank':{'url':'about:blank','id':'F','loaderId':'empty'},'dom':{},'css':{},'target':'T'}}
  q={'rootTag':'H1','tag':'H1','classes':['pageTitle'],'text':TITLE,'platformFont':{'selector':'h1.pageTitle','nativeNode':{'nodeId':1,'backendNodeId':2,'nodeName':'H1','localName':'h1'},'fonts':[{'familyName':names[1],'postScriptName':names[6],'isCustomFont':True,'glyphCount':44},{'familyName':family.split(',')[0],'postScriptName':ps,'isCustomFont':False,'glyphCount':1}],'frame':frame,'target':'T','fallback':{'path':fpath,'family':family,'postScriptName':ps,'style':style,'file':rel,'bytes':len(raw),'sha256':sha}}}
  snap={'frame':'F','loader':'current','url':frame['url']};pos(native_title_fallback(q,v,root,page,{'frame':frame},snap)[1]==40,'modeled exact sole H1 native selected fallback provenance')
  # Integrated role_verify invokes actual same-context fallback and
  # must preserve the filesystem root while checking DOM bounds.
  titleFont=ImageFont.truetype(FONT_PATHS['Futura Book/400'],40);titleImage=Image.new('RGB',(1800,64),(245,241,230));draw=ImageDraw.Draw(titleImage);members=[];x=8.;baseline=49;spacing=3.2
  for i,ch in enumerate(TITLE):
   glyph=ch.upper();face=f if ch=='·'else titleFont;w=face.getlength(glyph)+spacing
   if not ch.isspace():
    draw.text((x,baseline),glyph,font=face,fill=(17,17,17),anchor='ls')
    members.append({'offset':i,'end':i+1,'char':ch,'node':0,'transform':'uppercase','font':'"Futura Book", Arial, sans-serif','weight':'400','size':'40px','letterSpacing':'3.2px','rect':[x,4,w,51],'opacity':'1','color':'rgb(17, 17, 17)'})
   x+=w
  bounds=[0,0,math.ceil(x+8),64];owner={'path':[],'tag':'H1','connected':True,'within':True,'rect':bounds};node={'node':0,'text':TITLE,**owner,'lines':[[8,4,x-8,51]]}
  for v0 in members:v0['owner']=owner
  rq={**q,'theme':'light','fontReady':True,'rect':dict(zip(('x','y','width','height'),bounds)),'nodes':[node],'members':members,'fonts':[{'family':'Futura Book','status':'loaded','weight':'400'}]}
  titleImage=titleImage.crop((0,0,bounds[2],bounds[3]));clip=[0,0,bounds[2],bounds[3]]
  pos(role_verify(titleImage,rq,'light',clip,TITLE,root,(page,{'frame':frame},snap))==sum(not ch.isspace()for ch in TITLE),'integrated exact native-shaped H1 full role fallback preserving actual root path')
  badroot=root/'foreign';(badroot/'platform-fonts').mkdir(parents=True);(badroot/rel).write_bytes(b'foreign font')
  neg(lambda:role_verify(titleImage,rq,'light',clip,TITLE,badroot,(page,{'frame':frame},snap)),'integrated H1 rejects foreign native font bytes')
  for k,val in [('offset',27),('char','.'),('weight','700'),('letterSpacing','0px'),('font','Arial'),('rect',[0,0,50,44])]:neg(lambda k=k,val=val:native_title_fallback(q,dict(v,**{k:val}),root,page,{'frame':frame},snap),'foreign source H1 fallback member '+k)
  for k,val in [('selector','#status'),('target','foreign'),('frame',dict(frame,loaderId='foreign'))]:
   z=copy.deepcopy(q);z['platformFont'][k]=val;neg(lambda z=z:native_title_fallback(z,v,root,page,{'frame':frame},snap),'foreign H1 platform font owner '+k)
  z=copy.deepcopy(q);z['platformFont']['fonts'][1]['glyphCount']=2;neg(lambda:native_title_fallback(z,v,root,page,{'frame':frame},snap),'forged extra native fallback glyph')
  z=copy.deepcopy(q);z['platformFont']['fonts'][1]['postScriptName']='foreign';neg(lambda:native_title_fallback(z,v,root,page,{'frame':frame},snap),'wrong actual native fallback PostScript')
  z=copy.deepcopy(q);z['platformFont']['fallback']['sha256']='0'*64;neg(lambda:native_title_fallback(z,v,root,page,{'frame':frame},snap),'foreign actual fallback byte digest')
  z=copy.deepcopy(page);z['fontDomain']['blank']['url']=frame['url'];neg(lambda:native_title_fallback(q,v,root,z,{'frame':frame},snap),'late CSS domain cannot claim actual pre-navigation receipt')
  (root/rel).write_bytes(b'forged');neg(lambda:native_title_fallback(q,v,root,page,{'frame':frame},snap),'replaced actual fallback raw bytes')
 # Exact modeled native narrow390 silhouette source sample and falsifiers.
 # The production call always uses actual independent nearest triangles;
 # this fixture models its typed reciprocal hit roster and retained pixels.
 w,h=297,341;ml,md=matte_palette('light'),matte_palette('dark');li=Image.new('RGB',(w,h),ml);di=Image.new('RGB',(w,h),md)
 for im,mid in ((li,(225,219,203)),(di,(87,87,82))):im.putpixel((86,99),mid);im.putpixel((87,99),(173,185,185))
 rr=dict(name='light-history-front',kind='webgl',detail=dict(theme='light'),clip=[39,252,336,593]);pa=dict(name='dark-history-front',clip=rr['clip'],detail=dict(floatingLabelBefore=None));aa=dict(theme='light',client=[375,844],documentary=dict(assetMode='history',part='13'));cc=dict(kind='documentary',asset='history');mm=dict(name='2018_exact_dimensioned_closed_cabinet_skin',material='e2e5de',visible=True,uuid='known-source-skin');gg=dict(meshes=[None]*13+[mm]);sx,sy=125.5,351.5
 h7=dict(mesh=13,name=mm['name'],uuid=mm['uuid'],primitive=7);h6=dict(h7,primitive=6)
 hits={(0,0):h7,(.25,-.25):h7,(.25,.25):h7,(-.25,-.25):None,(-.25,.25):None,(-1,0):None,(1,0):h6}
 def cast(c,g,x,y):return hits[(x-sx,y-sy)]
 def proof(row=rr,a=aa,c=cc,g=gg,m=mm,X=86,Y=99,im=li,other=di,opp='dark',label=None,pair=pa,ray=cast):
  return silhouette_edge_support(row,a,c,g,m,X,Y,im,other,opp,label,pair,ray)
 pos(proof(),'exact source narrow historical silhouette reciprocal+common linear-alpha modeled positive')
 for pp,rgb,side in [((86,99),ml,'light'),((86,99),(255,0,255),'light'),((86,99),md,'dark'),((86,99),(255,0,255),'dark'),((87,99),(200,200,200),'dark'),((85,99),(0,0,0),'light'),((86,99),(90,100,105),'dark'),((87,99),ml,'light')]:
  l=li.copy();d=di.copy();(l if side=='light'else d).putpixel(pp,rgb);neg(lambda l=l,d=d:need(proof(im=l,other=d),'native silhouette'),'foreign/matte/inconsistent native silhouette pixel')
 for at,v in [((0,0),None),((0,0),dict(h7,primitive=6)),((.25,-.25),None),((.25,.25),dict(h7,uuid='foreign')),((-.25,-.25),h7),((-.25,.25),h7),((-1,0),h7),((1,0),None),((1,0),dict(h6,mesh=12))]:
  bad=dict(hits);bad[at]=v;neg(lambda bad=bad:need(proof(ray=lambda c,g,x,y:bad[(x-sx,y-sy)]),'native reciprocal source silhouette'),'missing or foreign precise source ray owner/AA edge')
 for row in (dict(rr,name='light-history-side'),dict(rr,kind='file'),dict(rr,detail=dict(theme='dark'))):neg(lambda row=row:need(proof(row=row),'scope'),'foreign source screenshot scope')
 neg(lambda:need(proof(a=dict(aa,client=[305,844])),'scope'),'not exact native narrow390')
 neg(lambda:need(proof(X=85),'scope'),'not exact identified source grid pixel')
 neg(lambda:need(proof(m=dict(mm,material='ffffff')),'scope'),'foreign source mesh material')
 neg(lambda:need(proof(label=(125,351,.5,.5)),'scope'),'current source floating label intersects exact silhouette')
 bp=copy.deepcopy(pa);bp['detail']['floatingLabelBefore']=dict(hidden=False,rect=dict(x=124,y=351,width=.2,height=.2));neg(lambda:need(proof(pair=bp),'scope'),'paired source floating label intersects exact silhouette')
 print(json.dumps({'positive':positive,'negative':negative}))

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--selftest',action='store_true');ap.add_argument('--input');ap.add_argument('--jobs');ap.add_argument('--revision');ap.add_argument('--run');ap.add_argument('--independent');a=ap.parse_args()
 if a.selftest:selftest();return
 root=pathlib.Path(a.input);ind=pathlib.Path(a.independent);jobs=read(a.jobs)['jobs'];need(len(jobs)==14 and len({j['id']for j in jobs})==14,'exact thirteen capture jobs plus strict union');official={j['name']:j for j in jobs};need(set(official)=={'strict-union',*['capture ('+c+')'for c in CASES]},'exact official job roster')
 need({p.name for p in root.iterdir()if p.is_dir()}=={'tsx-0714-'+c for c in CASES},'exact thirteen actual artifact directories')
 rows=[]
 for case in CASES:
  job=official['capture ('+case+')'];need(job['conclusion']=='success'and str(job['run_id'])==a.run and job['head_sha']==a.revision and job['run_attempt']==1,'official first natural actual capture GREEN '+case)
  d=root/('tsx-0714-'+case);runner=inventory(d);need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==a.run and runner['GITHUB_SHA']==a.revision and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_REF']==BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64'and bool(runner['RUNNER_NAME']),'exact actual official artifact runner identity')
  rows.append(verify(d,case,a.revision,ind))
 need(len(rows)==13,'all exact actual native case receipts');print(json.dumps({'revision':a.revision,'run':a.run,'rows':rows},indent=2))
if __name__=='__main__':main()
