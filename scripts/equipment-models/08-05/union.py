"""Independent additive actual-native QA verifier. No instrument or biological claim."""
import argparse,base64,copy,functools,hashlib,io,json,math,pathlib,re,sys,urllib.parse,subprocess,zipfile
from fontTools.ttLib import TTFont
from collections import Counter
from PIL import Image,ImageDraw,ImageFont
from ray import nearest,ray as independent_ray,project,point
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/08-05/review/';ENTRY=ROOT+'index.html'
BRANCH='refs/heads/equipment/qa-08-05-ficontec-third-6568a6'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BASE_TREE='be02ea4d232a3c6db5989f4f9feedb3854cdd550';SOURCE_TREE='959b5b7303256b59aedcf7320f72f6512ce0147a'
SOURCE_COMMIT='6568a6db4a1283ba736475d262107cd92fa8a2f7'
SOURCE_V2='76d1b13d8735324009fe1b11d2a3928467d2c2b3';SOURCE_V2_TREE='16b7dbf9d92a4ceded2c475176da0c018d079c0a'
SOURCE_V3='d68af8c24a5dac37687d18c28682637b01e8bc29';SOURCE_V3_TREE='923878691fa97dff37e1e0296579528838b0976c'
KEY='bts.equipment.08-05.registration-review.v1';DOC='flr-doc-model';DESK='flr-reg-model'
PEER=b'<!doctype html><meta charset="utf-8"><title>FL300 QA independent peer</title><p>Independent storage peer only.</p>\n'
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
# Independent finite fictional model; do not import station implementation.
OFFSETS=(-6,-3,0,3,6);ANGLES=(-30,0,30);PORTS=('A','B','C')
SCHEMA='bts.ficontec.registration-review.v1'
def state(raw):
 if raw is None:return dict(schema=SCHEMA,equipment='08-05',revision=0,x=-3,y=3,angle=0,selected='B')
 need(type(raw)is str,'canonical fictional registration');s=json.loads(raw,object_pairs_hook=unique_pairs)
 need(type(s)is dict and list(s)==['schema','equipment','revision','x','y','angle','selected']and s['schema']==SCHEMA and s['equipment']=='08-05'and type(s['revision'])is int and 0<=s['revision']<=2**53-1 and all(type(s[k])is int and s[k]in OFFSETS for k in ('x','y'))and type(s['angle'])is int and s['angle']in ANGLES and s['selected']in PORTS and canonical(s)==raw,'strict canonical fictional registration state');return s
def transition(s,a):
 need(type(a)is list and len(a)in(1,2)and s['revision']<2**53-1,'exact typed registration action');v=dict(s,revision=s['revision']+1);k=a[0];arg=a[1]if len(a)==2 else None
 if k in ('x','y','angle','selected'):need(len(a)==2,'exact value action');v[k]=arg
 elif k=='reset':need(len(a)==1,'exact reset');v=dict(state(None),revision=v['revision'])
 elif k in ('x-minus','x-plus','y-minus','y-plus','angle-minus','angle-plus'):
  need(len(a)==1,'exact step');field,direction=k.split('-');options=ANGLES if field=='angle'else OFFSETS;i=options.index(s[field])+(1 if direction=='plus'else-1);need(0<=i<len(options),'exact finite step limit');v[field]=options[i]
 else:need(False,'unsupported registration action')
 return state(canonical(v))
def compare(x,y,angle):
 c=1 if angle==0 else math.sqrt(3)/2;sn=0 if angle==0 else -.5 if angle==-30 else .5
 source=[dict(id=id,xy=[p,0])for id,p in zip(PORTS,(-8,0,8))];target=[dict(id=id,xy=[x+c*p,y+sn*p])for id,p in zip(PORTS,(-8,0,8))];rows=[]
 for p in source:
  pairs=[]
  for q in target:
   delta=[a-b for a,b in zip(q['xy'],p['xy'])];d2=sum(v*v for v in delta);pairs.append(dict(target=q['id'],delta=delta,distanceSquared=d2,score=math.exp(-d2/18),paired=p['id']==q['id']))
  rows.append(dict(source=p['id'],pairs=pairs))
 return dict(source=source,target=target,rows=rows,pairedMean=sum(rows[i]['pairs'][i]['score']for i in range(3))/3,largestOffPair=max(rows[i]['pairs'][j]['score']for i in range(3)for j in range(3)if i!=j))
def solve(s):
 r=compare(s['x'],s['y'],s['angle']);p=next(q for q in r['rows']if q['source']==s['selected']);best=min(x['distanceSquared']for x in p['pairs']);selected=dict(source=p['source'],pairs=p['pairs'],nearest=[q['target']for q in p['pairs']if abs(q['distanceSquared']-best)<=1e-10]);curve=[]
 for x in range(-12,13):
  z=compare(x,s['y'],s['angle']);curve.append(dict(x=x,pairedMean=z['pairedMean'],largestOffPair=z['largestOffPair']))
 return {**r,'selected':selected,'curve':curve,'model':'exp(−squared distance / (2 × 3²)); independent unitless pair score, not a normalized distribution.','scope':'Fictional geometric registration comparison. No actual optical power, coupling prediction, laser, sample, machine calibration, fabrication, control command, process recipe or measured performance.','measured':False,'calibrated':False}
def report(s):return dict(schema='bts.ficontec.registration-report.v1',equipment='08-05',revision=s['revision'],parameters={k:s[k]for k in ('x','y','angle','selected')},**solve(s),note='Derived educational report, not a portable state or physical result.')
def drawing_view(s):return s['documentary']['part']
DIRECT_PARTS={'11':('Original cabinet','front'),'2':('Clear virtual guard','front'),'3':('Guard handle','front'),'4':('Guard frame','front'),'13':('Front control fascia','front'),'21':('Standby-shaped key','front'),'26':('Run-shaped key','front'),'6':('Pickup-shaped key','front'),'7':('Witness-shaped key','front'),'12':('Optical station frame','stage'),'17':('Virtual pickup head','head'),'22':('Receiver clamp','stage'),'23':('Receiver ferrule','stage'),'27':('Fictional witness','head'),'30':('Operator display','console'),'29':('Workstation support','console')}
HISTORY_PARTS={'82':('Historical cabinet','front'),'102':('Historical front fascia','front'),'83':('Historical stop-shaped key','front'),'103':('Historical optical deck','stage'),'85':('Historical central chuck','stage'),'77':('Historical bottom-view barrel','stage'),'78':('Historical bottom-view lens','stage'),'119':('PUT1 cantilever','left'),'120':('PUT1 dummy nozzle','left'),'123':('PUT1 camera objective','left'),'129':('PUT1 vertical carriage','left'),'134':('PUT1 saddle','left'),'142':('PUT2 cantilever','right'),'143':('PUT2 dummy nozzle','right'),'146':('PUT2 camera objective','right'),'152':('PUT2 vertical carriage','right'),'157':('PUT2 saddle','right'),'64':('Historical left-screen original image','console'),'66':('Historical right-screen original image','console'),'2':('Historical keyboard','console'),'116':('Historical service panel','rear'),'163':('Historical rear service cap','rear')}
def parts(asset):return DIRECT_PARTS if asset=='direct'else HISTORY_PARTS
def preview_key(g):
 need(g['guardPreview']in ('true','false')and g['headPreview']in ('true','false'),'exact native authored direct visual preview state')
 return ''.join('1'if g[k]=='true'else'0'for k in ('guardPreview','headPreview'))
def layout_key(s):return ':'.join(str(s[k])for k in ('x','y','angle','selected'))
def equal_numeric(a,b,eps=2e-12):
 if type(a)is bool or type(b)is bool:return a is b
 if isinstance(a,(int,float))and isinstance(b,(int,float)):return math.isfinite(a)and math.isfinite(b)and abs(a-b)<=eps*max(1,abs(a),abs(b))
 if isinstance(a,list)and isinstance(b,list):return len(a)==len(b)and all(equal_numeric(x,y,eps)for x,y in zip(a,b))
 if isinstance(a,dict)and isinstance(b,dict):return set(a)==set(b)and all(equal_numeric(a[k],b[k],eps)for k in a)
 return a==b
def geometry_asset(g):return g['asset']if g['kind']=='documentary'else'desk'
def texture_roster(g,expected,document_history=None):
 # Detached source painting receipt is global to the actual Document,
 # not local to a canvas. Every operation has an exact unique oid.
 need(g['kind']=='desk' and type(g['context'])is int and g['context']>0 and type(g['documentToken'])is str and bool(g['documentToken']) and type(g['ordinal'])is int and g['ordinal']>0 and type(g['time'])in(int,float) and math.isfinite(g['time']),'actual current source desk geometry document/context and clock')
 want=expected['texts'];rows=[m for m in g['meshes']if m.get('texture') is not None];need(len(rows)==len(want)==19 and {m['name']for m in rows}==set(want)and len({m['uuid']for m in rows})==len({m['texture']['texture']for m in rows})==19,'exact complete nineteen source label meshes and unique textures')
 token=g['documentToken'];geometryOrdinal=g['ordinal'];geometryTime=g['time'];events=[];owners=[]
 for mesh in rows:
  t=mesh['texture'];c=t['call'];chain=[t['paint'],t['border'],*c['measureHistory'],c]
  need(t['sourceMesh']==mesh['uuid']and t['canvasOwner']is True and type(t['texture'])is str and bool(t['texture']),'exact actual source label mesh/texture ownership')
  need(all(type(x['ordinal'])is int and 0<x['ordinal']<geometryOrdinal and type(x['time'])in(int,float) and math.isfinite(x['time']) and x['time']<=geometryTime and x['documentToken']==token for x in chain)and all(a['ordinal']<b['ordinal']and a['time']<=b['time']for a,b in zip(chain,chain[1:])),'exact source paint/border/measure/fill current document and pregeometry chronology')
  # Per-label exact current texture, source text, aspect/native metrics,
  # paint palette and maximal font are independently checked here too.
  identity=(mesh['name'],mesh['uuid'],t['texture'],g['scene'],g['context'],SHA(base64.b64decode(t['png'].split(',',1)[1],validate=True)))
  for i,x in enumerate(chain):events.append((x['ordinal'],x['time'],identity,i,x))
  owners.append((identity,chain))
 need(len({x[0]for x in events})==len(events),'all nineteen globally unique actual source document paint/border/measure/fill ordinals')
 ordered=sorted(events,key=lambda x:x[0]);need(all(a[1]<=b[1]for a,b in zip(ordered,ordered[1:])),'actual global source texture ordinal/time chronology')
 if document_history is not None:
  # The native WeakMap receipt is the CURRENT paint of each source-owned
  # texture. An unchanged receipt can survive observations, but a changed
  # paint must have happened AFTER that owner's last observed geometry.
  # All bookkeeping is staged in a private copy until every raster passes.
  key=token;prior=copy.deepcopy(document_history.get(key,{'events':{},'owners':{},'lastGeometry':None}));priorEvents=prior['events'];priorOwners=prior['owners']
  last=prior['lastGeometry']
  if last is not None:need(last['ordinal']<geometryOrdinal and last['time']<=geometryTime,'strictly successive current document geometry observation ordinal/time')
  prior['lastGeometry']={'ordinal':geometryOrdinal,'time':geometryTime}
  for identity,chain in owners:
   name,meshUUID,textureUUID,scene,context,rasterSHA=identity;ownerKey=(scene,context,name)
   observed=priorOwners.get(ownerKey)
   if observed is not None:
    need(observed['identity'][:5]==identity[:5],'same native scene/context label retains its source mesh and texture ownership')
    need(observed['ordinal']<geometryOrdinal and observed['time']<=geometryTime,'strictly successive current source owner geometry observation')
    unchanged=observed['identity']==identity and observed['chain']==chain
    if not unchanged:
     need(all(observed['ordinal']<x['ordinal'] and observed['time']<=x['time'] and x['ordinal'] not in priorEvents for x in chain),'distinct current native source repaint has all fresh operations after preceding owner geometry, before current geometry')
   priorOwners[ownerKey]={'identity':identity,'chain':copy.deepcopy(chain),'ordinal':geometryOrdinal,'time':geometryTime}
  for ordinal,when,identity,i,x in ordered:
   receipt=(identity,i,x)
   if ordinal in priorEvents:need(priorEvents[ordinal]==receipt,'same actual native painting ordinal cannot change source owner, phase or receipt')
   else:priorEvents[ordinal]=copy.deepcopy(receipt)
  allOrdered=sorted(priorEvents.items());need(all(a[1][2]['time']<=b[1][2]['time']for a,b in zip(allOrdered,allOrdered[1:])),'global current document painting receipt time order across native geometry snapshots')
 for mesh in rows:texture_pixels(mesh['texture'],mesh['uuid'],want[mesh['name']])
 if document_history is not None:document_history[token]=prior
 return True
def geom_check(actual,expected):
 rows=actual['meshes'];asset=geometry_asset(actual);want=expected['directVariants'][preview_key(actual)]if asset=='direct'else expected['geometry'][asset]
 need(len(rows)==len(want)and len({m['uuid']for m in rows})==len(rows)and len({tuple(m['path'])for m in rows})==len(rows),'exact native complete mesh and owner path roster')
 s=state(actual['raw'])if asset=='desk'else None;r=solve(s)if s else None
 shifted=expected['layouts'][layout_key(s)]if s else {};textures=expected['texts']if s else {}
 screens={tuple(e['path']):e for e in expected['source']['embedded']}if asset=='history'else {}
 for m,w in zip(rows,want):
  n=w['name'];need(m['path']==w['path']and m['visible']is w['visible']and m['name']==n and m['originalName']==w['originalName']and m['itemSize']==w['itemSize']==3 and m['side']==w['side']and m['index']==w['index'],'exact original/source mesh primitive/visibility '+n)
  x=shifted.get(n,w);need(m['position']==w['position']and m['uv']==w['uv']and equal_numeric(m['matrix'],x['matrix'])and equal_numeric(m['inverse'],x['inverse'])and m['material']==x['material'],'exact native independent geometry/UV/transform/material '+n)
  if s:
   for label,values,Y in [('Source',r['source'],.076),('Receiver',r['target'],.205)]:
    if n.startswith(label+' port ')or n.startswith(label+' ring ')or n.startswith(label+' plaque '):
     q=next(v for v in values if v['id']==n[-1]);cx,cy=q['xy'];position=[cx*.025,Y,-.16-cy*.025]
     if ' ring 'in n:position[1]+=.006
     if ' plaque 'in n:position[1]+=.010;position[2]+=(-.060 if label=='Receiver'else .060)
     need(equal_numeric(m['matrix'][12:15],position),'independent rigid fictional marker placement '+n)
     if ' plaque 'not in n:need(m['material']==('d6ad6a'if label=='Source'and q['id']==s['selected']else'647c83'if label=='Receiver'else'9c8060'),'independent source marker material '+n)
   if n.startswith('Selected geometric difference '):
    p=next(q for q in r['source']if q['id']==s['selected']);q=next(q for q in r['target']if q['id']==n[-1]);a=[p['xy'][0]*.025,.076,-.16-p['xy'][1]*.025];b=[q['xy'][0]*.025,.205,-.16-q['xy'][1]*.025];mid=[(x+y)/2 for x,y in zip(a,b)];delta=[y-x for x,y in zip(a,b)]
    need(equal_numeric(m['matrix'][12:15],mid)and equal_numeric(m['matrix'][4:7],delta)and m['material']==('d6ad6a'if q['id']in r['selected']['nearest']else'9f9586'),'exact source geometric difference segment '+n)
  if n in textures:texture_pixels(m['texture'],m['uuid'],textures[n])
  elif tuple(m['path'])in screens:
   e=screens[tuple(m['path'])];t=m['texture'];need(t and [t['width'],t['height']]==e['dimensions']and t['imageBitmap']is True and t['sourceImage']is True and t['sourceMesh']==m['uuid']and t['colorSpace']=='srgb'and t['flipY']is False and type(t['texture'])is str,'exact original embedded display texture '+n)
  else:need(m.get('texture')is None,'no foreign source texture '+n)
 if asset=='desk':texture_roster(actual,expected)
 return want

def camera_check(c,kind):
 need(c['kind']==kind and c['rendererCanvas']==(DOC if kind=='documentary'else DESK)and c['nativeLost']is False and type(c['context'])is int,'exact actual renderer owner')
 b=c['rect'];need(all(math.isfinite(b[k])for k in ('x','y','width','height','right','bottom'))and b['width']>0 and b['height']>0 and equal_numeric(b['right'],b['x']+b['width'])and equal_numeric(b['bottom'],b['y']+b['height']),'exact native CSS rectangle')
 need(c['backing']==[math.floor(b['width']*c['pixelRatio']),math.floor(b['height']*c['pixelRatio'])]and min(c['backing'])>0 and equal_numeric(c['aspect'],b['width']/b['height'])and c['zoom']>0,'native backing and fractional projection')
 near,far=(.006,15)if kind=='documentary'else(.01,8);need((40 if kind=='documentary'else 42)<=c['fov']<180,'actual bounded adapted perspective')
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
DIRECT_VIEWS={'whole':([1.29,1.66,2.72],[.24,.90,.02]),'front':([.22,1.36,2.65],[0,.87,0]),'stage':([.48,1.68,1.03],[0,1.16,.05]),'head':([.32,1.48,.77],[.015,1.18,.115]),'console':([1.72,1.64,1.37],[.8,.83,.02]),'rear':([.57,1.46,-2.55],[0,.87,0])}
DIRECT_BOUNDS={'whole':[[-.481,-.001,-.401],[1.157,1.709,.419]],'front':[[-.481,-.001,-.401],[.481,1.709,.419]],'stage':[[-.30,.94,-.29],[.30,1.40,.24]],'head':[[-.09,1.04,-.02],[.10,1.34,.23]],'console':[[.454,0,-.2],[1.157,1.54,.254]],'rear':[[-.481,-.001,-.401],[.481,1.709,.419]]}
HISTORY_VIEWS={'whole':([.98,1.66,1.91],[-.07,.90,-.79]),'front':([-.10,1.36,1.84],[-.31,.87,-.81]),'stage':([.17,1.68,.22],[-.31,1.18,-.76]),'left':([-.07,1.58,.02],[-.50,1.24,-.79]),'right':([.36,1.58,.02],[-.10,1.24,-.79]),'console':([1.41,1.64,.56],[.49,.83,-.79]),'rear':([.26,1.46,-3.36],[-.31,.87,-.81])}
HISTORY_BOUNDS={'whole':[[-.791,-.001,-1.206],[.847,1.709,-.399]],'front':[[-.791,-.001,-1.206],[.171,1.709,-.399]],'stage':[[-.67,.97,-.98],[.05,1.49,-.62]],'left':[[-.67,1.03,-.92],[-.35,1.49,-.68]],'right':[[-.27,1.03,-.92],[.05,1.49,-.68]],'console':[[.14,0,-1.011],[.85,1.54,-.56]],'rear':[[-.791,-.001,-1.206],[.171,1.709,-.399]]}
DESK_VIEWS={'overview':([.85,.92,1.16],[0,.10,-.02]),'cards':([.015,1.53,.47],[0,.10,-.02])}
def preset(c,kind,view):
 asset=c.get('asset');poses=DIRECT_VIEWS if kind=='documentary'and asset=='direct'else HISTORY_VIEWS if kind=='documentary'and asset=='history'else DESK_VIEWS
 B=copy.deepcopy(DIRECT_BOUNDS[view]if poses is DIRECT_VIEWS else HISTORY_BOUNDS[view]if poses is HISTORY_VIEWS else[[-.62,0,-.58],[.62,.24,.52]])
 if poses is DIRECT_VIEWS and c['guardPreview']=='true'and view in('front','whole'):B[1][2]=max(B[1][2],1.22)
 return poses[view],B
def check_preset(c,kind,view,expected):
 camera_check(c,kind);(p,target),B=preset(c,kind,view);z=normalized(sub(p,target));x=normalized(cross([0,1,0],z));y=cross(z,x);t=0
 for X in (B[0][0],B[1][0]):
  for Y in (B[0][1],B[1][1]):
   for Z in (B[0][2],B[1][2]):
    v=sub([X,Y,Z],p);depth=-sum(a*b for a,b in zip(v,z));need(depth>0,'exact source frame depth');t=max(t,abs(sum(a*b for a,b in zip(v,x)))/(depth*c['aspect']),abs(sum(a*b for a,b in zip(v,y)))/depth)
 f=max(40 if kind=='documentary'else 42,math.degrees(2*math.atan(t/.88)))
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
     for k in ('captureBefore','captureAfter'):
      if k in q:observe(e,token,q[k],'native intervention capture state')
    for row in e.get('captureCalls',[]):
     for k in ('before','after'):observe(e,token,row[k],'native actual source capture call state')
    for q in e.get('captureObservations',[]):observe(e,token,q['state'],'native post-task capture state')
    for q in e['events']:
     if 'pointerCapture'in q:observe(e,token,q['pointerCapture'],'native source event capture state')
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
def table_values(s):
 return [['S '+row['source'],*[format(p['score'],'.3f')+'d² '+format(p['distanceSquared'],'.2f')for p in row['pairs']]]for row in solve(s)['rows']]
def verify_snap(s,case,transport):
 _,d,ev=doc(transport,s);need(s['executionContext']==d['terminal']['executionContext'],'exact snapshot current default execution context');need(s['rawUnits']==units(s['raw'])and type(s['ordinal'])is int and s['writes']==sum(w['ordinal']<s['ordinal']for w in ev['writes']),'exact native raw/write prefix')
 if s['url'].endswith('/qa-peer.html'):return
 l=s['ledger'];q=s['documentary']
 if l['selected']is None:return
 if q['part']not in(None,''):
  need(q['assetMode']in('direct','history')and q['part']in parts(q['assetMode'])and q['partInfo'].startswith(parts(q['assetMode'])[q['part']][0]+' · ')and q['labelText']==parts(q['assetMode'])[q['part']][0],'exact current documentary raw source identity')
  if q['ready']is None:need(q['labelHidden']is True,'no current native floating label while documentary frame held')
  need(q['guardDisabled']is(q['assetMode']=='history')and q['headDisabled']is(q['assetMode']=='history'),'historical source poses passive only')
 if l['reading']=='No verified registration record.':
  need(case=='integrity'and s['raw']=='wrong\x00\ud800\n'and l['authority']=='Read only'and l['modelHidden']is True and l['chartHidden']is True and l['x']==l['y']==l['angle']==l['selected']==''and l['records']==[]and l['comparison']=='Current comparison unknown.'and l['selection']=='No current source marker selection.'and l['chartNote']=='Current geometry unavailable. No chart is inferred.'and all(l[k]is True for k in('controls','save','report','file','xMinus','xPlus','yMinus','yPlus','angleMinus','anglePlus'))and s['graphics'][DESK].get('draws',0)==0,'initial corrupt native source explicitly unknown');return
 last=l['reading'].startswith('Last verified snapshot, not current · ')
 if last:
  need(l['authority']=='Read only'and l['chartNote']=='Last verified geometry only; current record unknown.'and l['modelHidden']is False,'last verified source geometry not current')
  changes=[x for x in ev['events']if x['type']=='storage'and x['stage']=='early'and x['ordinal']<s['ordinal']and x['trusted']is True and x.get('storageLocal')is True and x.get('key')==KEY and x.get('targetWindow')is True];need(changes,'last verified requires actual native peer/retirement')
  owned=[x for x in changes if x.get('lease') is not None and x['lease']==lease_at(ev,x['ordinal'])];v=state((owned[0]if owned else changes[-1])['oldValue'])
 else:v=state(s['raw'])
 r=solve(v);prefix='Last verified snapshot, not current · 'if last else''
 need(l['modelHidden']is False and l['chartHidden']is False and (l['x'],l['y'],l['angle'],l['selected'])==(str(v['x']),str(v['y']),str(v['angle']),v['selected']),'exact current source selector state')
 need(l['reading']==prefix+'X '+str(v['x'])+' · Y '+str(v['y'])+' · turn '+str(v['angle'])+'° · revision '+str(v['revision']),'exact independent fictional coordinate readout')
 need(l['comparison']==prefix+'Paired mean '+format(r['pairedMean'],'.3f')+' · largest off-pair '+format(r['largestOffPair'],'.3f')+' · unitless scores','exact independent fictional score readout')
 need(l['selection']==prefix+'Source '+v['selected']+' · nearest receiver '+', '.join(r['selected']['nearest'])+' · no measured coupling.','exact independent nearest source receiver readout')
 need(l['records']==table_values(v),'exact all native derived 3×3 marker score table cells')
 admitted=l['authority']=='Exclusive writer'
 for field,options in [('x',OFFSETS),('y',OFFSETS),('angle',ANGLES)]:
  for d,i in [('Minus',0),('Plus',-1)]:need(l[field+d]is(not admitted or v[field]==options[i]),'exact native finite source step availability')
 if admitted:need(not last and all(l[k]is False for k in ('controls','save','report','file'))and s['lease']==lease_at(ev,s['ordinal'])and s['lease']is not None and len([x for x in s['locks']['held']if x['name']==KEY and x['mode']=='exclusive'])==1,'sole actual current native source exclusive writer')
 else:need(l['authority']=='Read only'and all(l[k]is True for k in('controls','save','report','file')),'actual native held read-only controls')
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
    method=e.get('loaderMethod');valid=(method=='loadAsync'and path=='/equipment/08-05/fl300.glb')or(method=='fetch'and path=='/simulations/crystal-palace/working-models/08-05.glb.gz')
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
  if kind=='other'and not frames and r['type']=='Image'and typ=='html-image'and parent==ENTRY and ROOT in live.get(ENTRY,set())and path in('/equipment/08-05/instrument-view.webp','/equipment/08-05/stage-view.webp'):return True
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
EMBEDDED={27244:'4ba558044cde05c3ab8bd9d20514517fbf059faa924e2c942181f0927169f52e',13932:'fd7de859eb389db5beb11745e0bd6d5ca76ad5c02805e6cc343325ac8baa99e6'}
HISTORY_PATH='/simulations/crystal-palace/working-models/08-05.glb.gz'
def embedded_blob_receipt(ev,origin,sites,live):
 rows=[q for q in ev['blobs']if q['type']=='image/png'];need(len(rows)==(2 if HISTORY_PATH in live else 0),'exact source historical original two-image Blob roster')
 out={}
 for q in rows:
  need(re.fullmatch(re.escape('blob:'+origin+'/')+r'[0-9a-f-]{36}',q['url'])and q['size']in EMBEDDED and q['units']==units(q['raw'])and q['url']not in out,'actual same document original embedded image Blob URL/bytes')
  raw=base64.b64decode(q['base64'],validate=True);need(len(raw)==q['size']and SHA(raw)==EMBEDDED[q['size']],'exact retained original GLB embedded PNG bytes')
  source_stack(q['stack'],sites,'embeddedBlob','vendor',origin);need(len(q.get('revocations',[]))==1 and q['revocations'][0]['documentToken']==ev['documentToken']and q['ordinal']<q['revocations'][0]['ordinal'],'actual original native loader Blob revocation')
  out[q['url']]=q
 need(not rows or {q['size']for q in rows}==set(EMBEDDED),'exact distinct original source screen image roster')
 return out
def embedded_resource(r,v,fin,a,b,origin,build,docurl,live,q,frame):
 need(q and r['url']==q['url']==v['url']and r['method']=='GET'and r['type']==v['type']=='Fetch'and v['status']==200 and r['loaderId']==v['loaderId']==frame['loaderId']and r['frameId']==v['frameId']==frame['id']and r['documentURL']==docurl,'exact original bitmap native request context and class')
 native_transport_order(r,v,fin);sha=EMBEDDED[q['size']];need(a.get('path')==b.get('path')=='source-embedded-png-'+sha and dict(bytes=a.get('bytes'),sha256=a.get('sha256'))==dict(bytes=b.get('bytes'),sha256=b.get('sha256'))==dict(bytes=q['size'],sha256=sha)and a.get('representation')=='base64','exact received original embedded PNG body')
 frames=initiator_frames(r['initiator']);need(r['initiator']['type']=='script'and any(f.get('url','').startswith(origin+'/_astro/')and any(k.startswith(('/_astro/three.core.','/_astro/three.module.','/_astro/GLTFLoader.'))and f['url']==origin+k and k in live and k in build for k in build)for f in frames),'actual embedded image initiator joins exact same-document admitted Three module');return True
def native_navigation(p,case):
 # Rebuild the actual event-only Page cache independently, including live
 # execution context lifetime. No Page tree RPC is permitted at a pause.
 events=p['frameEvents'];pauses=p['pauseEvents'];need(type(events)is list and type(pauses)is list and events and [q['ordinal']for q in events]==list(range(1,len(events)+1)) and [q['ordinal']for q in pauses]==list(range(1,len(pauses)+1)),'exact physical frame/cache and pause event rosters')
 for rows in (events,pauses):need(all(type(q['observedNs'])is int and q['observedNs']>0 for q in rows)and all(a['observedNs']<b['observedNs']for a,b in zip(rows,rows[1:])),'actual chronological native event observation clock')
 frame=None;frameOrd=None;pending=False;live={};contexts=[];scripts=[];creations={};parsed={};initial=[];queries={};confirmed={};returned={};commits={};cacheAt={}
 def identity(f):return {k:f[k]for k in ('id','loaderId','url')}
 def valid_frame(f):return type(f)is dict and 'parentId'not in f and all(type(f.get(k))is str and f[k]for k in ('id','loaderId','url'))
 for q in events:
  k=q['kind'];v=q['params'];o=q['ordinal']
  if k in ('initialTree','Page.frameNavigated'):
   f=v['frameTree']['frame']if k=='initialTree'else v['frame']
   if 'parentId'not in f:
    need(valid_frame(f),'exact native root Page frame identity')
    if k=='initialTree':
     initial.append(q);need(f['url']=='about:blank','pristine initial Page root')
     if frame is not None:need(identity(frame)==identity(f),'initial native tree agrees with prior event-only cache')
    if k!='initialTree'or frame is None:frame=dict(f);frameOrd=o;pending=False
    if k=='Page.frameNavigated':commits[o]=f
  elif k=='Page.frameStartedLoading':
   if frame and v['frameId']==frame['id']:pending=True
  elif k=='Page.frameDetached':
   if frame and v['frameId']==frame['id']:frame=None;frameOrd=None;pending=True
  elif k=='Page.navigatedWithinDocument':
   if frame and v['frameId']==frame['id']:frame=dict(frame,url=v['url']);frameOrd=o
  elif k=='Runtime.executionContextCreated':
   c=v['context'];need(type(c['id'])is int and c['id']>0 and c['id']not in live,'unique live native context creation');live[c['id']]=c;contexts.append(c);creations[c['id']]=o
  elif k=='Runtime.executionContextDestroyed':live.pop(v['executionContextId'],None)
  elif k=='Runtime.executionContextsCleared':live.clear()
  elif k=='Debugger.scriptParsed':
   need(type(v['scriptId'])is str and v['scriptId'] and v['scriptId']not in parsed,'exact unique parsed native script');scripts.append(v);parsed[v['scriptId']]=o
  elif k=='unpausedTreeQuery':
   prior=v['frameEventOrdinal'];need(set(v)=={'frameEventOrdinal','frame','paused','activePauseOrdinal','queryCallNs'} and v['paused']is False and v['activePauseOrdinal']is None and type(v['queryCallNs'])is int and v['queryCallNs']==q['observedNs'] and frame is not None and not pending and prior==frameOrd and prior in commits and v['frame']==frame==commits[prior]and prior not in queries,'actual Page tree query invocation exact current cache and explicitly unpaused native debugger');queries[prior]=q
  elif k=='unpausedTreeConfirm':
   f=v['tree']['frameTree']['frame'];prior=v['frameEventOrdinal'];sent=queries.get(prior);need(set(v)=={'tree','frameEventOrdinal','queryEventOrdinal','queryCallNs','responseActivePauseOrdinal'} and sent is not None and sent['ordinal']==v['queryEventOrdinal'] and type(v['queryCallNs'])is int and v['queryCallNs']==sent['observedNs'] and sent['observedNs']<q['observedNs'] and frame is not None and not pending and prior==frameOrd and prior in commits and identity(f)==identity(frame)==identity(commits[prior]) and prior not in confirmed,'actual previously invoked Page tree response corroborates unchanged current cached root event');confirmed[prior]=q
  elif k=='unpausedTreeReturn':
   prior=v['frameEventOrdinal'];sent=queries.get(prior);got=confirmed.get(prior);need(set(v)=={'frameEventOrdinal','queryEventOrdinal','responseEventOrdinal','paused','activePauseOrdinal'}and sent is not None and got is not None and sent['ordinal']==v['queryEventOrdinal'] and got['ordinal']==v['responseEventOrdinal']and got['observedNs']<q['observedNs'] and q['observedNs']-got['observedNs']<45_000_000_000 and v['paused']is False and v['activePauseOrdinal']is None and frame is not None and not pending and prior==frameOrd and prior in commits and frame==commits[prior]and prior not in returned,'actual previously invoked Page response returned to caller only with current unpaused committed root after bounded existing debugger resume barrier');returned[prior]=q
  else:need(False,'unaccounted native Page/runtime/debugger cache event')
  cacheAt[o]=(copy.deepcopy(frame),frameOrd,pending,dict(live),dict(creations),dict(parsed))
 need(len(initial)==1 and contexts==p['contexts']and scripts==p['scripts']and p['paused']is False and p['frameCache']==frame and p['frameCacheOrdinal']==frameOrd and p['framePending'] is pending and p['liveContexts']=={str(k):v for k,v in live.items()},'exact terminal native cache/context/script ledger')
 navigated={o:identity(f)for o,f in commits.items()if f['url'] in(p['origin']+ROOT,p['origin']+'/qa-peer.html')}
 need(set(queries)==set(confirmed)==set(returned)==set(navigated)and [identity(d['frame'])for d in p['documents']]==list(navigated.values()),'every actual root source/peer navigation has one unpaused tree and one document receipt')
 for o,d in zip(navigated,p['documents']):
  confirm=confirmed[o]['ordinal'];liveAt=cacheAt[confirm][3];contextsAt=[c for c in liveAt.values()if c.get('auxData',{}).get('isDefault')is True and c['auxData'].get('frameId')==d['frame']['id']]
  need(len(contextsAt)==1 and d['terminal']['executionContext']==contextsAt[0]['id'],'actual terminal snapshot exact same default native source/peer document execution context')
 if case=='visual'or case.startswith('narrow_'):
  d=p['fontDomain'];need(d['blank']==initial[0]['params']['frameTree']['frame'] and d['initialTreeOrdinal']==initial[0]['ordinal'] and d['dom']==d['css']=={} and type(d['target'])is str and d['target'],'exact pristine CSS and DOM enable native root receipt')
 else:need('fontDomain'not in p,'no extraneous font-domain replay')
 bindings=p['binds']+p['nativeHits'];need(len(bindings)==len(pauses)and len({x['pauseOrdinal']for x in bindings})==len(pauses),'exact one physical pause per native source binding or ray')
 sources={}
 for r in bindings:
  i=r['script']['scriptId'];v=dict(bytes=r['actualBytes'],sha=r['actualSha']);need(i not in sources or sources[i]==v,'exact native executed source body receipt per parsed script');sources[i]=v
 need(p['scriptSources']==sources,'complete actual Debugger.getScriptSource byte identity roster, no orphan or mismatched source')
 priorEnd=0
 for q in pauses:
  o=q['ordinal'];b=next((x for x in bindings if x['pauseOrdinal']==o),None);fo=q['frameEventOrdinal'];co=q['contextEventOrdinal'];so=q['scriptEventOrdinal'];loc=q['location']
  need(b is not None and type(q['resumedNs'])is int and priorEnd<q['observedNs']<q['resumedNs'] and q['resumedNs']-q['observedNs']<45_000_000_000 and q['resume']=={} and 'resumeError'not in q and q['reason']in('other','ambiguous') and q['hitBreakpoints']==[b['breakpoint']] and q['location']==b['location'],'exact native physical breakpoint and successful bounded resume')
  priorEnd=q['resumedNs'];eligible=[x['ordinal']for x in events if x['observedNs']<=q['observedNs']];need(eligible,'native Page event history precedes pause');current=max(eligible);f,cur,pending,L,C,P=cacheAt[current]
  need(type(fo)is int and type(co)is int and type(so)is int and fo<co<so<=current and cur==fo and not pending and fo in commits and f==commits[fo] and f['url']==p['origin']+ROOT,'native pause uses exact current committed event-only Page frame, no stale or future loader')
  ctx=b['context'];script=b['script'];need(C.get(ctx['id'])==co and L.get(ctx['id'])==ctx and P.get(script['scriptId'])==so and events[co-1]['params']['context']==ctx and events[so-1]['params']==script and script['executionContextId']==ctx['id'] and ctx['auxData']==script['executionContextAuxData'] and ctx['auxData']['isDefault'] is True and ctx['auxData']['type']=='default' and ctx['auxData']['frameId']==f['id'],'native pause exact live default execution context and parsed source script, no retired IDs')
  need((q['frame'],q['loader'],q['url'],q['executionContextId'])==(f['id'],f['loaderId'],f['url'],ctx['id']) and (b['frame'],b['loader'],b['documentURL'],b['frameEventOrdinal'],b['contextEventOrdinal'],b['scriptEventOrdinal'])==(f['id'],f['loaderId'],f['url'],fo,co,so),'exact native pause and binding cached current document receipt')
  raw=b['bindingJSON'];need(type(raw)is str and json.loads(raw,object_pairs_hook=unique_pairs)==b['binding'],'exact lossless native lexical binding wire, duplicate members denied')
  matches=[x for x in p['breakpoints']if x['result']['breakpointId']==b['breakpoint']and x['site']==b['site']];need(matches,'actual corresponding installed compiled breakpoint')
 # Actual Page invocation must precede any overlapping pause. CDP can
 # deliver a response to an already-issued Page query while a later physical
 # source breakpoint is suspended; bind exact native active pause identity.
 def active_pause(ns):
  active=[x['ordinal']for x in pauses if x['observedNs']<=ns<x['resumedNs']]
  need(len(active)<=1,'no ambiguous overlapping physical source debugger pauses')
  return active[0]if active else None
 for prior,sent in queries.items():
  got=confirmed[prior];need(active_pause(sent['observedNs'])is None,'no Page.getFrameTree invocation during physical debugger pause')
  active=active_pause(got['observedNs']);v=got['params']['responseActivePauseOrdinal'];need((v is None if active is None else type(v)is int and v==active),'actual previously sent Page query response active native pause identity')
  if active is not None:need(sent['observedNs']<pauses[active-1]['observedNs'],'already issued Page query before overlapping physical debugger pause')
  end=returned[prior];need(active_pause(end['observedNs'])is None and (active is None or pauses[active-1]['resumedNs']<=end['observedNs']),'exact current unpaused return after any active response-overlap debugger resumed')
 return True
def transport_check(transport,build,sites,case,matte,pins,index):
 total=0;need(len({p['id']for p in transport})==len(transport)>0,'exact page identities')
 for p in transport:
  native_navigation(p,case)
  wanted=[q for q in sites if q['phase']in('render','ray')];sourceDocs=sum(d['frame']['url']==p['origin']+ROOT for d in p['documents']);need(Counter(json.dumps(r['site'],sort_keys=True)for r in p['breakpoints'])==Counter(json.dumps(q,sort_keys=True)for q in wanted for _ in range(sourceDocs)),'exact installed native render/ray breakpoint source roster per actual source document')
  origin=p['origin'];need(re.fullmatch(r'http://127\.0\.0\.1:\d+',origin)and not p.get('flushError')and not p['debugErrors']and not p['redirects']and not p['failures'],'actual native resource capture without errors/redirects')
  req,resp,fin,body,server=(p[k]for k in ('requests','responses','finished','bodies','serverBodies'));need(set(req)==set(resp)==set(fin)==set(body)==set(server),'complete every actual native request response finish and byte receipt');orders=[q['order']for group in (req,resp,fin)for q in group.values()];need(all(type(x)is int for x in orders)and sorted(orders)==list(range(1,3*len(req)+1))and p['transportOrdinal']==len(orders),'exact unique native callback roster without gaps or duplicates')
  ids=set();seenTokens=set()
  for d in p['documents']:
   frame=d['frame'];ev=d['evidence'];terminal=d['terminal'];url=frame['url'];need(url in(origin+ROOT,origin+'/qa-peer.html')and ev['documentToken']==terminal['documentToken'] and ev['documentToken']not in seenTokens and terminal['loader']==frame['loaderId']and terminal['frame']==frame['id'],'actual native distinct frame/loader and document')
   seenTokens.add(ev['documentToken']);need(type(d['ids'])is list and len(set(d['ids']))==len(d['ids'])and not ids.intersection(d['ids']),'nonduplicated native request roster')
   live={};moduleBodies={}
   for j in d['ids']:
    r,v=req[j],resp[j]
    if r['url'].startswith('blob:'):continue
    path,requestURL=source_path(r['url'],origin);want={'bytes':len(PEER),'sha256':SHA(PEER)}if path=='/qa-peer.html'else build.get(path)
    need(want and r['method']=='GET'and r['url']==v['url']and v['status']==200 and body[j]['path']==server[j]['path']==path and (body[j]['bytes'],body[j]['sha256'])==(server[j]['bytes'],server[j]['sha256'])==(want['bytes'],want['sha256']),'same document native observed exact parent body')
    live.setdefault(path,set()).add(requestURL)
    if r['type']==v['type']=='Script':moduleBodies.setdefault(r['url'],[]).append((body[j]['bytes'],body[j]['sha256']))
   blob=embedded_blob_receipt(ev,origin,sites,live);blobIds=[j for j in d['ids']if req[j]['url'].startswith('blob:')];need(len(blobIds)==len(blob)and {req[j]['url']for j in blobIds}==set(blob),'exact native original embedded PNG resource roster')
   for j in d['ids']:
    r=req[j]
    if j in blobIds:
     embedded_resource(r,resp[j],fin[j],body[j],server[j],origin,build,url,live,blob.get(r['url']),frame);continue
    path=check_resource(r,resp[j],fin[j],body[j],server[j],origin,build,url,live)
    need((r['loaderId']==frame['loaderId']and r['frameId']==frame['id']and r['documentURL']==url)or(path in ICONS and r['documentURL'] in (url,'')),'current native owning document/loader/frame')
   ids.update(d['ids']);total+=len(d['ids'])
   need(any(req[j]['type']=='Document'and req[j]['url']==url for j in d['ids']),'native current document body mandatory')
   if url.endswith(ROOT):
    binds=[b for b in p['binds']if b['loader']==frame['loaderId']and b['frame']==frame['id']];need(len(binds)==2 and {x['site']['kind']for x in binds}=={'desk','documentary'},'exact two current native renderer scope bindings')
    if case=='gl' and not terminal['documentary']['ready']:need(False,'terminal GL document must recover')
    need(any(body[j]['path']=='/equipment/08-05/fl300.glb'for j in d['ids']),'actual original documentary model body')
   else:need(not ev['refs']and not ev['writes']and not ev['leaseEvents'],'separate independent peer cannot own source renderer/lease/write')
   capture_observation_owners(ev)
   urls=native_capture_urls(p,d,index) if url.endswith(ROOT) else {}
   for c in ev['captureCalls']:global_capture_call(c,ev,urls)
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
TITLE='ficonTEC FL-300 optical registration'
def font_names(path):
 with TTFont(path,lazy=True)as f:return {i:f['name'].getDebugName(i)for i in (1,2,4,6)},dict(f.getBestCmap())
def native_title_primary(q,p,d,a):
 r=q['platformFont'];node=r['nativeNode'];fonts=r['fonts'];need(r['selector']=='h1.pageTitle'and node['nodeName']=='H1'and node['localName']=='h1'and type(node['nodeId'])is int and node['nodeId']>0 and type(node['backendNodeId'])is int and node['backendNodeId']>0,'native typed H1 platform owner')
 dom=p['fontDomain'];need(dom['blank']['url']=='about:blank'and dom['dom']==dom['css']=={} and dom['target']==r['target']and dom['blank']['id']==d['frame']['id']and dom['blank']['loaderId']!=d['frame']['loaderId'],'native early CSS enabled pristine same target')
 need(r['frame']=={k:d['frame'][k]for k in ('id','loaderId','url')}and r['frame']['id']==a['frame']and r['frame']['loaderId']==a['loader']and r['frame']['url']==a['url'],'exact current native H1 frame/loader')
 names,cmap=font_names(FONT_PATHS['Futura Book/400']);need(all(ord(c)in cmap for c in TITLE.upper())and r['fallback']is None and len(fonts)==1 and fonts[0]['isCustomFont']is True and fonts[0]['familyName']in(names[1],names[4],'Futura Book')and fonts[0]['postScriptName']==names[6]and sum(not c.isspace()for c in TITLE)<=fonts[0]['glyphCount']<=len(TITLE),'actual solely pinned source H1 Futura font')
 return True
def authority_font_style(q):
 need(q['id']=='flr-reg-authority' and q['tag']=='STRONG' and q['style']['fontStyle']=='normal'and q['style']['font'].split(',')[0].strip().strip(chr(34))=='Twentieth Century' and q['style']['weight']=='700' and all(v['fontStyle']=='normal' and v['font'].split(',')[0].strip().strip(chr(34))=='Twentieth Century' and v['weight']=='700'for v in q['members']),'exact source upright canonical bold authority owner and every native member, not synthesized oblique')
 return True
def authority_native_font_readiness(q,p,d,a):
 # Current real computed primary-face FontFaceSet queries and native CDP
 # used-face proof on both sides of the source-owned compositor capture.
 authority_font_style(q)
 face='Twentieth Century'
 expected_style=q['style'];size=expected_style['size']
 need(isinstance(size,str)and re.fullmatch(r'[0-9]+(?:\.[0-9]+)?px',size) and 0<float(size[:-2])<=100,'actual finite source authority primary font size')
 outer=[q['rect'][k]for k in ('x','y','width','height')]
 fields=('path','tag','connected','within','rect')
 def expected_check(text,s):
  family=s['font'].split(',')[0].strip().strip(chr(34)).strip(chr(39))
  query=s['fontStyle']+' '+s['weight']+' '+s['size']+' '+json.dumps(family)
  return {'family':family,'style':s['fontStyle'],'weight':s['weight'],'size':s['size'],'text':text,'query':query,'ready':True}
 relevant=[v for v in q['fonts']if v['family'].strip(chr(34)).strip(chr(39))==face]
 need(relevant==[{'family':face,'status':'loaded','weight':'700'}],'original current native primary authority face roster')
 dom=p['fontDomain'];expected_frame={k:d['frame'][k]for k in ('id','loaderId','url')}
 names,cmap=font_names(FONT_PATHS['Twentieth Century/700'])
 need(all(ord(c)in cmap for c in q['text']),'exact independently pinned primary authority text cmap')
 previous=None
 for receipt in (q['authorityFontBefore'],q['authorityFontAfter']):
  native=receipt['nativeNode'];fonts=receipt['fonts'];r=receipt['ready']
  need(set(receipt)=={'ready','selector','nativeNode','fonts','frame','target'}and receipt['selector']=='#flr-reg-authority'and native['nodeName']=='STRONG'and native['localName']=='strong'and type(native['nodeId'])is int and native['nodeId']>0 and type(native['backendNodeId'])is int and native['backendNodeId']>0,'exact current typed authority primary face CDP node')
  need(dom['blank']['url']=='about:blank'and dom['dom']==dom['css']=={}and dom['target']==receipt['target']and dom['blank']['id']==expected_frame['id']and dom['blank']['loaderId']!=expected_frame['loaderId'],'native authority early CSS domain same pristine target')
  need(receipt['frame']==expected_frame and receipt['frame']['id']==a['frame']and receipt['frame']['loaderId']==a['loader']and receipt['frame']['url']==a['url'],'exact current native authority compositor owner frame and loader')
  need(set(r)=={'id','tag','connected','ownerDocument','rect','text','root','nodes','members','faces'}and r['id']==q['id']and r['tag']==q['tag']and r['connected']is True and r['ownerDocument']is True and r['rect']==outer and r['text']==q['text']and r['root']==expected_check(q['text'],expected_style)and r['root']['ready']is True,'actual source authority computed style, primary query, full text, owner and true native readiness')
  need(r['faces']==[{'family':face,'status':'loaded','weight':'700','style':'normal'}],'exact native loaded primary authority FontFace face/style/weight')
  need(r['nodes']==[{k:n[k]for k in ('node','text',*fields)}for n in q['nodes']],'exact primary font native current source text-node owners')
  need(len(r['members'])==len(q['members'])and len(r['members'])>0,'exact full primary font member query roster')
  for actual,v in zip(r['members'],q['members']):
   want={k:v[k]for k in ('node','offset','end','char','rect','owner')};want.update(expected_check(v['char'],v))
   need(actual==want and actual['ready']is True and actual['owner']['connected']is True and actual['owner']['within']is True and actual['family']==face and actual['style']=='normal'and actual['weight']=='700','exact every current source Range member native primary face query and readiness')
  need(len(fonts)==1 and fonts[0]['isCustomFont']is True and fonts[0]['familyName']in(names[1],names[4],face)and fonts[0]['postScriptName']==names[6]and type(fonts[0]['glyphCount'])is int and sum(not c.isspace()for c in q['text'])<=fonts[0]['glyphCount']<=len(q['text']),'actual native sole pinned upright custom authority face, no fallback glyph')
  logical=(r,native['backendNodeId'],fonts,receipt['frame'],receipt['target'])
  if previous is not None:need(logical==previous,'exact unchanged source authority face/owner/readiness across compositor capture')
  previous=logical
 return True

def role_verify(im,q,theme,clip,expected,root=None,platform_context=None):
 need(q['text']==expected and q['theme']==theme and q['fontReady']is True,'exact source-owned native text/font readiness')
 r=q['rect'];bounds=[r['x'],r['y'],r['width'],r['height']];need(finite_rect(bounds),'native source role bounds')
 nodes=q['nodes'];need([n['node']for n in nodes]==list(range(len(nodes)))and ''.join(n['text']for n in nodes)==expected,'exact native source text-node roster')
 want=[(n['node'],i,i+len(c),c)for n in nodes for i,c in enumerate(n['text'])if not c.isspace()]
 got=[(v['node'],v['offset'],v['end'],v['char'])for v in q['members']];need(got==want,'exact native character and offset roster')
 seen=set();pixelSeen=set();prior={};bg,target=paper_ink(theme)
 if expected==TITLE:need(platform_context is not None and native_title_primary(q,*platform_context),'actual native pinned H1 CDP platform proof')
 if q['id']=='flr-reg-authority':need(platform_context is not None and authority_native_font_readiness(q,*platform_context),'exact actual source authority primary font readiness and native used face')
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
  if expected==TITLE:need(k=='Futura Book/400'and v['transform']=='uppercase'and abs(float(v['letterSpacing'].removesuffix('px'))-.08*size)<=.02,'actual source H1 exact typography')
  ink_support(im,glyph_order(im,clip,v,k,size,pixelSeen,prior,v['node']),c,k,size,target,bg)
 return len(got)
def image_bytes(root,row):
 p=root/row['file'];f=root/row['full'];b=p.read_bytes();native=f.read_bytes();need((len(b),SHA(b))==(row['bytes'],row['sha256'])and SHA(native)==row['fullSha256'],'exact owned compositor PNG bytes')
 im=Image.open(io.BytesIO(b)).convert('RGB');full=Image.open(io.BytesIO(native)).convert('RGB');clip=row['clip']
 need(len(clip)==4 and all(type(x)is int for x in clip)and 0<=clip[0]<clip[2]<=full.width and 0<=clip[1]<clip[3]<=full.height and im.size==(clip[2]-clip[0],clip[3]-clip[1])and im.tobytes()==full.crop(tuple(clip)).tobytes(),'exact actual compositor crop from full native viewport')
 return im
# Aspect-faithful native 2D texture pixels and their actual source call/face.
def rnd(x):return math.floor(x+.5)
def font_size(s):
 q=re.match(r'^bold ([0-9]+)px .*Twentieth Century',s);need(q is not None,'exact loaded canonical bold plaque font');return int(q[1])
def blend_score(pixel,bg,ink):
 a=[b-x for b,x in zip(ink,bg)];den=sum(x*x for x in a)
 if not den:return 0.
 t=sum((v-b)*d for v,b,d in zip(pixel,bg,a))/den
 return max(0,min(1,t))if -.04<=t<=1.04 and max(abs(v-(b+t*d))for v,b,d in zip(pixel,bg,a))<=12 else 0.
@functools.lru_cache(maxsize=1024)
def texture_raster(png):
 raw=base64.b64decode(png.split(',',1)[1],validate=True);q=Image.open(io.BytesIO(raw));need(q.mode in ('RGB','RGBA'),'actual native texture PNG format')
 if q.mode=='RGBA':need(q.getchannel('A').getextrema()==(255,255),'exact opaque source paper')
 return q.convert('RGB')
_TEXTURE_PROOFS=set()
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
def texture_border_coverage(W,H,inset,edge,x,y):
 def area(left,top,right,bottom):return max(0,min(x+1,right)-max(x,left))*max(0,min(y+1,bottom)-max(y,top))
 return area(inset-edge/2,inset-edge/2,W-inset+edge/2,H-inset+edge/2)-area(inset+edge/2,inset+edge/2,W-inset-edge/2,H-inset-edge/2)
def exact_source_border_corner(W,H,text,edge,inset,x,y,p):
 if not ((W,H,text)==(2253,139,'FICTIONAL REGISTRATION / TWO PLANES') and (edge,inset)==(3,3) or (W,H)==(356,131) and (edge,inset)==(3,3) and text in ('X -','X +','Y -','Y +','RESET','TURN -','TURN +','A','B','C')):return False
 bc=texture_border_coverage(W,H,inset,edge,x,y)
 return ((bc==.25 and x in (1,W-2) and y in (1,H-2))or(bc==.75 and x in (4,W-5) and y in (4,H-5)))and color_distance(p,(155,147,132))<=1

def texture_pixels(t,uuid,expected):
 W,H=expected['size'];text=expected['text']
 need(t and t['sourceMesh']==uuid and t['canvasOwner']is True and [t['width'],t['height']]==[W,H]and t['colorSpace']=='srgb'and type(t['texture'])is str and t['png'].startswith('data:image/png;base64,'),'actual source-owned aspect-correct texture and identity')
 proof=SHA(json.dumps([t,expected],sort_keys=True,separators=(',',':')).encode());
 if proof in _TEXTURE_PROOFS:return texture_raster(t['png'])
 c=t['call'];need(c['text']==text and c['argc']==3 and c['maxWidth']is None and c['canvas']=='detached-source-texture'and c['owner']is True and c['color']=='#282620'and c['align']=='left'and c['baseline']=='alphabetic','actual source native no-stretch plaque text')
 size=font_size(c['font']);need(any(x['status']=='loaded'and 'Twentieth Century'in x['family']and x['weight']in('400','700','bold','normal')for x in c['fonts']),'actual canonical face loaded')
 px=max(4,rnd(W*.055));py=max(4,rnd(H*.085));rw=W-2*px;rh=H-2*py;m=c['whole'];keys=('width','left','right','ascent','descent')
 need(all(type(m[k])in(int,float)and math.isfinite(m[k])for k in keys)and 0<m['left']+m['right']<=rw and 0<m['ascent']+m['descent']<=rh,'actual native measured ink fits exact face inset')
 need(equal_numeric(c['x'],px+(rw+m['left']-m['right'])/2)and equal_numeric(c['y'],py+(rh+m['ascent']-m['descent'])/2),'exact anchored native centered glyph ink')
 paint=t['paint'];border=t['border'];token=c['documentToken'];edge=max(1,rnd(H*.022));inset=max(2,rnd(H*.025))
 need(type(token)is str and bool(token) and paint['documentToken']==border['documentToken']==token and paint['width']==W and paint['height']==H and paint['color']=='#eee3ce' and border['color']=='#48423a' and (border['x'],border['y'],border['width'],border['height'],border['lineWidth'])==(inset,inset,W-2*inset,H-2*inset,edge),'exact native full source paint and centered border geometry')
 history=c['measureHistory'];cap=math.ceil(rh*2);chain=[paint,border,*history,c];need(0<size<=cap and len(history)==(1 if size==cap else 2)and all(type(x['ordinal'])is int and x['ordinal']>0 and type(x['time'])in(int,float)and math.isfinite(x['time'])and x['documentToken']==token for x in chain)and all(a['ordinal']<b['ordinal']and a['time']<=b['time']for a,b in zip(chain,chain[1:])),'exact native paint/border/descending measure/fill chronology')
 check_plaque_metric(m,text,size)
 for i,v in enumerate(history):
  n=size+len(history)-1-i;need(v['text']==text and v['align']=='left'and v['baseline']=='alphabetic'and font_size(v['font'])==n,'exact source descending native integer font sequence')
  check_plaque_metric({k:v[k]for k in keys},text,n)
 fit=history[-1];need(fit['font']==c['font']and equal_numeric({k:fit[k]for k in keys},m),'exact current native final measured ink')
 if len(history)==2:
  prev=history[0];need(prev['left']+prev['right']>rw or prev['ascent']+prev['descent']>rh,'actual independently pinned one larger source measure fails fit')
 im=texture_raster(t['png']);need(im.size==(W,H),'exact actual per-face texture raster')
 paper=(238,227,206);ink=(40,38,32);borderRGB=(72,66,58);edge=max(1,rnd(H*.022));inset=max(2,rnd(H*.025))
 samples=[(max(1,inset+edge+2),max(1,inset+edge+2)),(W-inset-edge-3,max(1,inset+edge+2)),(max(1,inset+edge+2),H-inset-edge-3),(W-inset-edge-3,H-inset-edge-3)]
 need(all(color_distance(im.getpixel(pt),paper)<=4 for pt in samples),'actual four distinct source paper corners')
 border_pts=[(inset,H//2),(W-inset-1,H//2),(W//2,inset),(W//2,H-inset-1)]
 need(sum(any(color_distance(im.getpixel((max(0,min(W-1,x+dx)),max(0,min(H-1,y+dy)))),borderRGB)<=25 for dx in(-1,0,1)for dy in(-1,0,1))for x,y in border_pts)>=3,'actual distributed source plaque border')
 adv=c['advances'];chars=c['charMetrics'];need(len(adv)==len(text)+1 and adv[0]==0 and len(chars)==len(text)and [x['char']for x in chars]==list(text)and all(type(x)in(int,float)and math.isfinite(x)for x in adv)and all(x<=y for x,y in zip(adv,adv[1:])),'actual ordered native character advances and metrics')
 ft=ImageFont.truetype(FONT_PATHS['Twentieth Century/700'],size);need(abs(ft.getlength(text)-adv[-1])<=max(2,.06*adv[-1])and abs(adv[-1]-m['width'])<.01,'independent canonical pinned whole-font advance')
 need(all(abs(adv[j]-ft.getlength(text[:j]))<=max(1.25,.035*size)for j in range(len(adv))),'complete independently pinned source glyph prefix advances')
 used=set();inkboxes=[];areas=[]
 for j,ch in enumerate(text):
  v=chars[j];need(all(type(v[k])in(int,float)and math.isfinite(v[k])for k in keys),'finite signed actual per-glyph metrics')
  check_plaque_metric({k:v[k]for k in keys},ch,size)
  expectedWidth=ft.getlength(ch);need(abs(v['width']-expectedWidth)<=max(1.25,.06*expectedWidth),'independent native pinned character advance '+ch)
  if ch.isspace():continue
  box=ft.getbbox(ch,anchor='ls');limit=max(2.25,.035*size)
  check_plaque_metric({k:v[k]for k in keys},ch,size)
  need(v['left']+v['right']>0 and v['ascent']+v['descent']>0,'positive actual native glyph')
  x=c['x']+adv[j];y=c['y'];l=max(math.ceil(x),math.floor(x-v['left'])-1);r=min(math.ceil(c['x']+adv[j+1]),math.ceil(x+v['right'])+1);T=max(0,math.floor(y-v['ascent'])-1);B=min(H,math.ceil(y+v['descent'])+1)
  need(0<=l<r<=W and 0<=T<B<=H and all(i not in used for i in range(l,r)),'distinct anchored actual native per-glyph ink crop')
  mask=Image.new('L',(max(4,box[2]-box[0]+6),max(4,box[3]-box[1]+6)));ImageDraw.Draw(mask).text((3-box[0],3-box[1]),ch,font=ft,fill=255,anchor='ls');area=sum(mask.getdata())/255
  values=[blend_score(z,paper,ink)for z in im.crop((l,T,r,B)).getdata()];need(area>2 and sum(values)>=max(2,.43*area)and sum(v>=.65 for v in values)>=max(2,math.ceil(.12*area)),'actual anchored distributed pinned glyph ink rather than sparse substitute '+ch)
  lo=max(0,math.ceil(x));hi=min(W,math.ceil(c['x']+adv[j+1]));need(lo<hi,'actual glyph advance cell');ink_support(im,[lo,T,hi,B],ch,'Twentieth Century/700',size,ink,paper)
  kerningX=c['x']+adv[j+1]-v['width'];inkboxes.append((max(0,math.floor(min(x,kerningX)-v['left'])-1),T,min(W,math.ceil(max(x,kerningX)+v['right'])+1),B));areas.append(area);used.update(range(l,r))
 # Independent full native paint/border and actual glyph-owned ink mask.
 # Every texture pixel must be source paper / exact geometric border blend
 # or actual source ink inside the corresponding signed glyph extent.
 pixels=im.load();totalInk=0.
 for yy in range(H):
  for xx in range(W):
   v=pixels[xx,yy];bc=texture_border_coverage(W,H,inset,edge,xx,yy)
   if bc>0:
    want=tuple(rnd(a+(b-a)*bc)for a,b in zip(paper,borderRGB));need(color_distance(v,want)<=5 or exact_source_border_corner(W,H,text,edge,inset,xx,yy,v),'actual complete exact source plaque border')
   elif any(l<=xx<r and T<=yy<B for l,T,r,B in inkboxes):
    need(color_distance(v,paper)<=4 or blend_score(v,paper,ink)>0,'only actual source ink/paper palette within anchored glyph extent');totalInk+=blend_score(v,paper,ink)
   else:need(color_distance(v,paper)<=4,'no foreign color or source ink outside exact signed glyph extent')
 need(.43*sum(areas)<=totalInk<=1.5*sum(areas)+4,'actual total independently bounded physical plaque glyph ink')
 _TEXTURE_PROOFS.add(proof);return im
def rgb_alpha(rgb,paper,ink):
 d=[x-y for x,y in zip(ink,paper)];den=sum(v*v for v in d);a=sum((v-b)*w for v,b,w in zip(rgb,paper,d))/den
 return a,max(abs(v-b-a*w)for v,b,w in zip(rgb,paper,d))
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
def texture_projected(im,clip,c,g,expected):
 rows=[(i,m)for i,m in enumerate(g['meshes'])if m['name']in expected['texts']];need(len(rows)==19,'exact all nineteen authored plaque meshes')
 for idx,m in rows:
  if not m['visible']:continue
  tex=texture_pixels(m['texture'],m['uuid'],expected['texts'][m['name']]);W,H=tex.size;xs=m['position'][0::3];ys=m['position'][1::3];w=max(xs)-min(xs);h=max(ys)-min(ys)
  call=m['texture']['call'];b=call['whole'];region=[max(1,math.floor(call['x']-b['left'])-1),max(1,math.floor(call['y']-b['ascent'])-1),min(W-1,math.ceil(call['x']+b['right'])+1),min(H-1,math.ceil(call['y']+b['descent'])+1)]
  accepted=set()
  for kind,reg in [('paper',(1,1,W-1,H-1)),('ink',region)]:
   l,t,r,b=reg;ok=set();considered=set();target=(40,38,32)if kind=='ink'else(238,227,206)
   for y in range(t,b,max(1,(b-t)//35)):
    for x in range(l,r,max(1,(r-l)//120)):
     if color_distance(tex.getpixel((x,y)),target)>4:continue
     X,Y,z=project(c,point(m['matrix'],[((x+.5)/W-.5)*w,(.5-(y+.5)/H)*h,0]));px=math.floor(X)-clip[0];py=math.floor(Y)-clip[1]
     if not(0<=px<im.width and 0<=py<im.height and -1<z<1)or (px,py)in considered or (px,py)in accepted:continue
     considered.add((px,py));sx,sy=clip[0]+px,clip[1]+py;uv=[local_uv(c,m,sx+dx,sy+dy,w,h,W,H)for dx,dy in ((0,0),(1,0),(1,1),(0,1))]
     if any(v is None for v in uv)or not projected_plaque_pixel(tex,uv,im.getpixel((px,py)),kind):continue
     hits=[nearest(c,g,sx+dx,sy+dy)for dx,dy in ((.5,.5),(0,0),(1,0),(1,1),(0,1))]
     if not all(v and v['mesh']==idx and v['uuid']==m['uuid']for v in hits):continue
     ok.add((px,py))
     if len(ok)>=3:break
    if len(ok)>=3:break
   need(len(ok)>=3 and any(abs(a[0]-b[0])+abs(a[1]-b[1])>=2 for a in ok for b in ok),'actual exact nearest projected source plaque '+kind+' support '+m['name']);accepted.update(ok)
 return True

def srgb_linear(v):return v/255/12.92 if v/255<=.04045 else ((v/255+.055)/1.055)**2.4
def linear_srgb(v):return 255*(v*12.92 if v<=.0031308 else 1.055*v**(1/2.4)-.055)
def historical_footprint(tex,coords,back):
 W,H=tex.size;lo=[min(v[i]for v in coords)for i in (0,1)];hi=[max(v[i]for v in coords)for i in (0,1)]
 if not(0<=lo[0]<hi[0]<=W and 0<=lo[1]<hi[1]<=H):return None
 cx,cy=(lo[0]+hi[0])/2,(lo[1]+hi[1])/2;radius=max(.5,(hi[0]-lo[0])/2,(hi[1]-lo[1])/2)
 def weighted(l,t,r,b):
  if not(0<=l<r<=W and 0<=t<b<=H):return None
  total=peak=foreground=0.;value=[0.,0.,0.]
  for y in range(math.floor(t),math.ceil(b)):
   for x in range(math.floor(l),math.ceil(r)):
    weight=(min(r,x+1)-max(l,x))*(min(b,y+1)-max(t,y));rgb=tex.getpixel((x,y));total+=weight
    for k,c in enumerate(rgb):value[k]+=srgb_linear(c)*weight
    contrast=min(color_distance(rgb,v)for v in back);peak=max(peak,contrast)
    if contrast>=45:foreground+=weight
  return ([linear_srgb(v/total)for v in value],peak,foreground/total)if total else None
 a=weighted(*[lo[0],lo[1],hi[0],hi[1]]);b=weighted(cx-radius,cy-radius,cx+radius,cy+radius)
 if not a or not b:return None
 for k,v in enumerate(back):
  if all(color_distance(w[0],v)<=3 and w[1]<=12 for w in (a,b)):return str(k),a[0],b[0]
 if all(min(color_distance(w[0],v)for v in back)>=18 and w[1]>=45 and w[2]>=.08 for w in(a,b)):return 'ink',a[0],b[0]
 return None
def history_texture_projected(im,clip,c,g,expected):
 screens=expected['source']['embedded'];need(len(screens)==2,'exact original two historical display records')
 for e in screens:
  rows=[(i,m)for i,m in enumerate(g['meshes'])if m['path']==e['path']and m.get('texture')];need(len(rows)==1,'actual exact original historical display bitmap mesh');idx,m=rows[0]
  tex=Image.open(io.BytesIO(base64.b64decode(e['base64'],validate=True))).convert('RGB');need(list(tex.size)==e['dimensions']and m['index']==[0,2,1,2,3,1]and m['uv']==[0,1,1,1,0,0,1,0],'exact original historical source PNG and UV topology');W,H=tex.size
  back=[(21,40,50),(51,70,66)]if e['image']==0 else[(22,40,49)]
  P=[m['position'][i:i+3]for i in range(0,len(m['position']),3)];w=max(p[0]for p in P)-min(p[0]for p in P);h=max(p[1]for p in P)-min(p[1]for p in P)
  def uv(sx,sy):
   p=local_uv(c,m,sx,sy,w,h,W,H);return [p[0],H-p[1]]if p else None
  corners=[project(c,point(m['matrix'],p))for p in P];L=max(0,math.floor(min(p[0]for p in corners))-clip[0]);R=min(im.width,math.ceil(max(p[0]for p in corners))-clip[0]);T=max(0,math.floor(min(p[1]for p in corners))-clip[1]);B=min(im.height,math.ceil(max(p[1]for p in corners))-clip[1])
  candidates={};used=set();groups=set()
  for py in range(T,B):
   for px in range(L,R):
    sx,sy=clip[0]+px,clip[1]+py;coords=[uv(sx+dx,sy+dy)for dx,dy in ((0,0),(1,0),(1,1),(0,1))]
    if any(v is None for v in coords):continue
    center=uv(sx+.5,sy+.5)
    if not center or not(0<=center[0]<W and 0<=center[1]<H):continue
    rgb=tex.getpixel((math.floor(center[0]),math.floor(center[1])));tag=next((str(i)for i,v in enumerate(back)if rgb==v),'ink');group=(min(3,int(center[0]*4/W)),min(2,int(center[1]*3/H)));candidates.setdefault(tag,{}).setdefault(group,[]).append((px,py,coords))
  for tag in ['ink',*[str(i)for i in range(len(back))]]:
   matches=[];occupied=set();groups0=candidates.get(tag,{})
   for group in sorted(groups0,key=lambda k:(k in groups,k)):
    for px,py,coords in groups0[group]:
     receipt=historical_footprint(tex,coords,back)
     if not receipt or receipt[0]!=tag:continue
     _,a,b=receipt;pixel=im.getpixel((px,py))
     if tag=='ink':
      if any(not min(x,y)-12<=v<=max(x,y)+12 for v,x,y in zip(pixel,a,b))or min(color_distance(pixel,v)for v in back)<15:continue
     elif color_distance(pixel,back[int(tag)])>7:continue
     sx,sy=clip[0]+px,clip[1]+py;hits=[nearest(c,g,sx+dx,sy+dy)for dx,dy in ((.5,.5),(0,0),(1,0),(1,1),(0,1))]
     if not all(q and q['mesh']==idx and q['uuid']==m['uuid']for q in hits):continue
     need((px,py)not in used,'distinct same-source image footprint');used.add((px,py));matches.append((px,py));occupied.add(group);groups.add(group)
     if len(matches)>=4:break
    if len(matches)>=4 and len(occupied)>=2:break
   need(len(matches)>=4 and len(occupied)>=2,'actual independently distributed original source display '+str(e['owner'])+' '+tag)
  need(len(groups)>=4,'actual native source original display multiple regions')
 return True

def svg_expected(s,id):
 r=solve(s);E=[]
 def add(path,tag,attrs=None,text=None,paint=None,**extra):E.append(dict(path=path,tag=tag,attrs=attrs or {},text=text,paint=paint,**extra))
 def txt(path,x,y,t,anchor='middle'):add(path,'text',{'x':x,'y':y,'text-anchor':anchor},t,'ink')
 def line(path,cl,vertices,paint,**atts):add(path,'path',{'class':cl,**atts},paint=paint,segments=[vertices])
 def pt(v):return [160+8.5*v[0],144-8.5*v[1]]
 def cv(x,y):return [38+(x+12)*10.25,211-y*162]
 if id=='flr-reg-plan':
  add([0],'rect',{'class':'graph-paper','x':0,'y':0,'width':320,'height':300},paint='paper')
  add([1],'path',{'class':'graph-grid'},paint='grid',segments=[[[35,144],[285,144]],[[160,54],[160,234]]]);txt([2],160,19,'Fictional transverse plane')
  add([3],'g',{'id':'flr-reg-links'});selected=pt(next(p['xy']for p in r['source']if p['id']==s['selected']))
  for i,p in enumerate(r['target']):
   near=p['id']in r['selected']['nearest'];line([3,i],'reg-link reg-near'if near else'reg-link',[selected,pt(p['xy'])],'near'if near else'link',**{'data-target':p['id'],'data-nearest':str(near).lower()})
  add([4],'g',{'id':'flr-reg-source-points'})
  for i,p in enumerate(r['source']):
   x,y=pt(p['xy']);add([4,i],'g',{'data-id':p['id']});line([4,i,0],'reg-leader',[[x,43],[x,y-7]],'leader');add([4,i,1],'circle',{'class':'reg-source reg-selected'if p['id']==s['selected']else'reg-source','cx':x,'cy':y,'r':6},paint='selectedRing'if p['id']==s['selected']else'ring');txt([4,i,2],x,35,'S '+p['id'])
  add([5],'g',{'id':'flr-reg-receiver-points'})
  for i,p in enumerate(r['target']):
   x,y=pt(p['xy']);add([5,i],'g',{'data-id':p['id']});line([5,i,0],'reg-leader',[[x,y+4],[x,251]],'leader');add([5,i,1],'circle',{'class':'reg-target','cx':x,'cy':y,'r':3.5},paint='target');txt([5,i,2],x,269,'R '+p['id'])
  txt([6],160,292,'X right / Y up')
 else:
  need(id=='flr-reg-curve','exact source chart id')
  add([0],'rect',{'class':'graph-paper','x':0,'y':0,'width':320,'height':260},paint='paper');txt([1],160,20,'Geometric score / X')
  add([2],'path',{'class':'graph-grid'},paint='grid',segments=[[[38,49],[284,49]],[[38,130],[284,130]],[[38,211],[284,211]],[[38,49],[38,211]],[[161,49],[161,211]],[[284,49],[284,211]]])
  for i,(x,y,t,a)in enumerate([(33,54,'1.0','end'),(33,135,'0.5','end'),(33,216,'0','end'),(38,232,'-12','start'),(161,232,'0','middle'),(284,232,'12','end'),(160,252,'X at fixed Y / turn','middle')],3):txt([i],x,y,t,a)
  x,y=cv(s['x'],r['pairedMean']);line([10],'graph-cursor',[[x,49],[x,211]],'cursor',id='flr-reg-current-line')
  line([11],'graph-mean',[cv(p['x'],p['pairedMean'])for p in r['curve']],'mean',id='flr-reg-mean-path')
  line([12],'graph-off',[cv(p['x'],p['largestOffPair'])for p in r['curve']],'off',id='flr-reg-off-path')
  add([13],'circle',{'id':'flr-reg-mean-dot','class':'graph-mean-dot','r':3,'cx':x,'cy':y},paint='meanDot')
  x,y=cv(s['x'],r['largestOffPair']);add([14],'circle',{'id':'flr-reg-off-dot','class':'graph-off-dot','r':5,'cx':x,'cy':y},paint='offDot')
 return E
def chart_fixture(s,q):
 r=solve(s);pt=lambda v:[160+8.5*v[0],144-8.5*v[1]];cv=lambda x,y:[38+(x+12)*10.25,211-y*162]
 source=[dict(id=z['id'],xy=pt(z['xy']))for z in r['source']];target=[dict(id=z['id'],xy=pt(z['xy']))for z in r['target']]
 a=next(z['xy']for z in source if z['id']==s['selected'])
 links=[dict(id=z['id'],**{'from':a,'to':z['xy']},nearest=z['id']in r['selected']['nearest'])for z in target]
 need(set(q)=={'source','target','links','paired','off','current','currentOff'}and equal_numeric(q['source'],source)and equal_numeric(q['target'],target)and equal_numeric(q['links'],links)and equal_numeric(q['current'],cv(s['x'],r['pairedMean']))and equal_numeric(q['currentOff'],cv(s['x'],r['largestOffPair'])),'all source chart fixture positions and pair semantics')
 path_match(parse_path(q['paired']),[[cv(z['x'],z['pairedMean'])for z in r['curve']]])
 path_match(parse_path(q['off']),[[cv(z['x'],z['largestOffPair'])for z in r['curve']]])
 return True
def parse_path(d):
 # Exact source M/L/H/V syntax only, no unverified curves or commands.
 tok=re.findall(r'[MLHV]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?',d)
 need(re.sub(r'[\s,]','',d)==''.join(tok)and tok,'exact finite path source syntax')
 out=[];i=0
 while i<len(tok):
  c=tok[i];i+=1;need(c in('M','L','H','V'),'exact source explicit path command')
  if c in('M','L'):
   need(i+1<len(tok),'complete path vertex');x,y=float(tok[i]),float(tok[i+1]);i+=2
   if c=='M':out.append([])
  else:
   need(out and out[-1] and i<len(tok),'source line current start');x,y=out[-1][-1];v=float(tok[i]);i+=1;x,y=(v,y)if c=='H'else(x,v)
  need(out and all(math.isfinite(v)for v in(x,y)),'finite path vertex');out[-1].append([x,y])
 return out
def path_match(actual,want):
 need(len(actual)==len(want)and all(len(x)==len(y)and all(abs(a-b)<=.5001e-6 for p,q in zip(x,y)for a,b in zip(p,q))for x,y in zip(actual,want)),'exact independent full SVG source path vertices')
def source_svg_opacity(css,paint):
 need(css['opacity']=='1'and css['strokeOpacity']=='1','exact full native source stroke opacity')
 want='.7'if paint=='fixture'else'.55'if paint=='band'else'1'
 need(abs(float(css['fillOpacity'])-float(want))<=1e-12,'exact native source class fill opacity')
 return True
def longitudinal_coverage(groups,threshold):
 need(bool(groups)and len(groups)>=2 and all(v and all(math.isfinite(x)and 0<=x<=1 for x in v)for v in groups.values()),'exact finite source longitudinal stroke samples')
 for values in groups.values():
  # Every source 12-unit long stroke neighborhood must contain native
  # foreground evidence. Short terminal neighborhoods are not omitted.
  need(sum(x>=threshold for x in values)>=max(1,math.ceil(.25*len(values))),'actual distributed longitudinal source stroke support')
 return True
def source_pad_pixels(im,cx,cy,r,fill,outline,under):
 # Independent exact projected circle center/radius. Count distinct
 # interior core samples and source outline in separate angular quadrants.
 fillPts=set();edgePts={i:set()for i in range(4)}
 for y in range(max(0,math.floor(cy-r-1)),min(im.height,math.ceil(cy+r+1))):
  for x in range(max(0,math.floor(cx-r-1)),min(im.width,math.ceil(cx+r+1))):
   dx=x+.5-cx;dy=y+.5-cy;d=math.hypot(dx,dy);pixel=im.getpixel((x,y))
   if d<=max(.8,r*.62)and color_distance(pixel,fill)<=30:fillPts.add((x,y))
   if abs(d-r)<=.9 and max(blend_score(pixel,bg,outline)for bg in [fill,*under])>=.30:
    edgePts[int((math.atan2(dy,dx)+math.pi)/(math.pi/2))%4].add((x,y))
 need(len(fillPts)>=max(3,math.floor(math.pi*(r*.42)**2))and sum(bool(v)for v in edgePts.values())>=3 and len(set.union(*edgePts.values()))>=4,'actual distinct source pad fill and distributed outline pixels')
 return len(fillPts)+len(set.union(*edgePts.values()))
def chart_segment_distance(x,y,a,b):
 dx=b[0]-a[0];dy=b[1]-a[1];den=dx*dx+dy*dy;t=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/den))if den else 0;return math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)
def exact_chart_ctm(q):
 H=300 if q['id']=='flr-reg-plan'else 260
 need(q['id']in('flr-reg-plan','flr-reg-curve')and q['svg']is True and q['owner']is True and q['viewBox']=='0 0 320 '+str(H)and q['preserveAspectRatio']=={'attribute':None,'align':6,'meetOrSlice':1},'exact actual default source SVG meet owner')
 x,y,w,h=q['rect'];t=q['ctm'];need(all(type(v)in(int,float)and math.isfinite(v)for v in [x,y,w,h,*t])and w>0 and h>0 and len(t)==6,'finite positive actual source SVG geometry')
 scale=min(w/320,h/H);letterbox=[w-320*scale,h-H*scale];want=[scale,0,0,scale,x+letterbox[0]/2,y+letterbox[1]/2]
 need(max(map(abs,letterbox))<=1/64 and max(abs(a-b)for a,b in zip(want,t))<=1e-8,'exact default centered native SVG isotropic projection');return True
def chart_svg_opacity(css):
 # FL300 chart paths, paper, circles and glyphs have full source opacity;
 # a painted screenshot cannot excuse a contradictory native computed owner.
 need(css['opacity']==css['fillOpacity']==css['strokeOpacity']=='1','exact full native FL300 SVG member opacity')
 return True

def chart_text_baseline(a,e,q,key,size):
 # Independent source alphabetic baseline and actual pinned TrueType vertical
 # metrics, in device/CSS pixels. Chromium rounds the scaled font ascent and
 # descent to the nearest pixel; preserve only that half-pixel quantization
 # and native layout subpixel/floating precision. Do not let native extent,
 # Range and row bounds move together to an unrelated text line.
 need(key=='Twentieth Century/400' and size==16,'exact pinned FL300 chart font size and face')
 with TTFont(FONT_PATHS[key],lazy=True)as font:
  em=font['head'].unitsPerEm;h=font['hhea'];o=font['OS/2'];need((em,h.ascent,h.descent,o.usWinAscent,o.usWinDescent)==(2048,1753,-477,1753,477),'exact pinned chart font Windows/hhea metrics')
 asc=h.ascent*size/em;desc=-h.descent*size/em;t=q['ctm'];baseline=e['attrs']['y'];tol=.5+1/64+.01
 need(len(t)==6 and t[0]==t[3] and t[0]>0,'actual isotropic positive SVG text projection')
 y0=(baseline-asc)*t[3]+t[5];y1=(baseline+desc)*t[3]+t[5]
 def vertical(r):return finite_rect(r)and abs(r[1]-y0)<=tol and abs(r[1]+r[3]-y1)<=tol
 r=a['rect'];need(vertical(r),'actual native chart text owner vertically anchored to independent pinned source baseline')
 members=a['glyphs'];need(bool(members),'complete native chart text line')
 first=members[0]['start'][0]*t[0]+t[4];last=members[-1]['end'][0]*t[0]+t[4]
 # Native whole SVG ink bounds may overhang the final character Range by
 # approximately one pixel (font side bearing + subpixel quantization).
 need(abs(r[0]-first)<=.10 and abs(r[0]+r[2]-last)<=1.125,'actual native chart text row spans exact anchored character advances')
 for g in members:
  m=g['extent'];q0=[m[0]*t[0]+t[4],m[1]*t[3]+t[5],m[2]*t[0],m[3]*t[3]]
  need(vertical(q0)and vertical(g['rect']),'actual native chart extent and Range vertically anchored to independent pinned source baseline')
 return True

def chart_native_members(im,row,a,e,q,paper,ink,used):
 txt=e['text'];attrs=e['attrs'];css=a['css'];t=q['ctm'];clip=row['clip']
 chart_svg_opacity(css)
 need(a['text']==txt and rgb(css['fill'])==ink and css['font'].split(',')[0].strip().strip(chr(34))=='Twentieth Century'and css['weight']=='400'and css['size']=='16px','exact source chart text font and palette')
 need(equal_numeric(a['ctm'],t),'native text same chart transform');key,size=fontkey(css,q['fonts']);members=a['glyphs'];need([(g['i'],g['char'])for g in members]==list(enumerate(txt)),'complete native SVG glyph roster including whitespace')
 font=ImageFont.truetype(FONT_PATHS[key],round(size));spacing=css['letterSpacing'];spacing=0 if spacing=='normal'else float(spacing.removesuffix('px'));need(abs(spacing+.025*size)<=.01,'exact pinned Layout inherited SVG letter spacing')
 first=members[0]['start'][0];last=members[-1]['end'][0];anchor=attrs['text-anchor'];anchorX={'start':first,'middle':(first+last)/2,'end':last}[anchor];need(abs(anchorX-attrs['x'])<=.1,'native exact source text anchor')
 advance=lambda j:font.getlength(txt[:j])+spacing*j
 need(abs(last-first-advance(len(txt)))<=1,'actual complete pinned source chart line advance')
 chart_text_baseline(a,e,q,key,size)
 count=0;old=None
 for g in members:
  i=g['i'];r=g['rect'];st=g['start'];en=g['end'];m=g['extent'];need(abs(st[1]-attrs['y'])<=.02 and abs(en[1]-st[1])<=.02 and en[0]>st[0]and(old is None or abs(st[0]-old)<=.10),'exact native aligned contiguous baseline/advance including all spaces');old=en[0]
  need(abs(st[0]-first-advance(i))<=1 and abs(en[0]-first-advance(i+1))<=1 and abs(en[0]-st[0]-(advance(i+1)-advance(i)))<=.75,'independent cumulative pinned SVG glyph advance')
  need(finite_rect(m)and finite_rect(r)and abs(m[0]-st[0])<=.001 and abs(m[0]+m[2]-en[0])<=.001 and all(abs(x-y)<=.10 for x,y in zip([m[0]*t[0]+t[4],m[1]*t[3]+t[5],m[2]*t[0],m[3]*t[3]],r)),'exact native per-character extent and Range transform')
  if g['char'].isspace():continue
  b=glyph_box(r,clip,im);need(tuple(b)not in used,'no reused chart glyph crop');used.add(tuple(b));ink_support(im,b,g['char'],key,max(8,size*t[0]),ink,paper);count+=1
 return count
def chart_native_near_320_skia(im,t,clip,paper,grid,near):
 # Exact retained native 320 CSS raster phase: half-pixel shared x center,
 # source 0.8-unit dashed leaders over 2.7-unit amber link. Skia paints
 # bilateral flanks at raster alpha approximately one half, not the
 # ideal-area model's 0.5758. This mode is restricted to this exact
 # source transform/crop footprint; source membership/paths/widths/dashes
 # remain proved by chart_special_stroke and the full chart verifier.
 scale=255/320
 need(t[:4]==[scale,0,0,scale] and t[4]-clip[0]==0 and t[5]-clip[1]==.359375 and im.size==(255,240) and clip[2]-clip[0]==255 and clip[3]-clip[1]==240,'exact narrow 320 native Skia phase only')
 c=t[4]+160*scale-clip[0];Y=lambda y:t[5]+y*scale-clip[1];center=math.floor(c)
 need(c==center+.5 and center==127,'exact projected half-pixel near-link center')
 rows=[j for j in range(math.floor(Y(125)),math.ceil(Y(135)))if Y(125)<=j+.5<=Y(135)]
 need(rows==list(range(100,108)),'complete eight exact source-native near-link rows')
 def alpha(pixel,a,b):
  v=blend_score(pixel,a,b)
  need(max(abs(x-(y+v*(z-y)))for x,y,z in zip(pixel,a,b))<=2,'source-native near-link legal color segment, no foreign pixels')
  return v
 on=[];off=[];edge=[]
 for j in rows:
  px=[im.getpixel((x,j))for x in range(center-2,center+3)]
  need(all(color_distance(p,paper)<=1 for p in (px[0],px[4])),'actual source near-link outer paper brackets')
  f=[alpha(p,paper,near)for p in (px[1],px[3])]
  need(min(f)>=.48 and max(f)<=.52 and abs(f[0]-f[1])<=.01,'actual bilateral near-link near-half raster flanks on every source row')
  a=alpha(px[2],near,grid);need(0<=a<=.55,'actual native center retains amber under narrower grid leader')
  y=(j+.5-Y(0))/scale;ph=[(y-k)%4 for k in (43,122.5)];dist=[min(p,abs(p-2),4-p)for p in ph]
  if any(p<2 and d>=.15 for p,d in zip(ph,dist)):
   on.append((j,a));need(.39<=a<=.55,'actual independently phased native center dash row')
  elif all(p>=2 and d>=.15 for p,d in zip(ph,dist)):
   off.append((j,a));need(a<=.14,'actual independently phased native center gap row')
  else:
   edge.append((j,a));need(.25<=a<=.55,'actual independently phased native center partial-edge row')
 need([j for j,a in on]==[101,102,104,105] and [j for j,a in off]==[100,103,106] and [j for j,a in edge]==[107] and min(a for j,a in on)>max(a for j,a in off)+.25,'exact independent complete source phase roster with positive dash-gap separation')
 return 2*len(rows)

def chart_near_320_composition(im,t,clip,paper,grid,near):
 # Narrow 320 CSS chart is exactly 255/320 projected units. Its .95-unit
 # flank is subpixel; a center leader can occupy part of the same sample.
 # Integrate exact source stroke areas and both dashed layers in paint order,
 # with one shared nearest-pixel translation of at most half a pixel in each
 # axis (not independently adjustable per row/pixel).
 scale=t[0];need(abs(scale-255/320)<=1e-12 and t[3]==scale and im.width in (255,256),'only exact narrow 320 source chart quantization case')
 if t[:4]==[255/320,0,0,255/320] and t[4]-clip[0]==0 and t[5]-clip[1]==.359375 and im.size==(255,240) and clip[2]-clip[0]==255 and clip[3]-clip[1]==240:return chart_native_near_320_skia(im,t,clip,paper,grid,near)
 X=lambda x:t[4]+x*scale-clip[0];Y=lambda y:t[5]+y*scale-clip[1];c=X(160)
 rows=[j for j in range(math.floor(Y(125)),math.ceil(Y(135)))if Y(125)<=j+.5<=Y(135)]
 need(len(rows)>=6 and all(0<=j<im.height for j in rows),'actual complete narrow source near-link rows')
 def area(a,b,c,d):return max(0,min(b,d)-max(a,c))
 def over(p,color,w):return tuple(a+(b-a)*w for a,b in zip(p,color))
 def dist(a,b):return max(abs(x-y)for x,y in zip(a,b))
 for dx in (i/8 for i in range(-4,5)):
  for dy in (i/8 for i in range(-4,5)):
   cc=c+dx;YY=lambda y:Y(y)+dy;errs=[];good=True
   for j in rows:
    # Independent exact source phases at y43 and 122.5, dash [2,2].
    vc=[sum(area(j,j+1,YY(a+4*k),YY(min(b,a+4*k+2)))for k in range(math.ceil((b-a)/4)))for a,b in ((43,137),(122.5,251))]
    for lo,hi in ((cc-1.35*scale,cc-.4*scale),(cc+.4*scale,cc+1.35*scale)):
     if not 0<=lo<hi<=im.width:good=False;break
     weighted=without=separation=0.
     for x in range(math.floor(lo),math.ceil(hi)):
      weight=area(x,x+1,lo,hi)/(hi-lo);h=lambda w:area(x,x+1,cc-w*scale/2,cc+w*scale/2)
      base=over(paper,grid,h(.8));full=over(base,near,h(2.7));absent=base
      for v in vc:full=over(full,grid,h(.8)*v);absent=over(absent,grid,h(.8)*v)
      pixel=im.getpixel((x,j));error=dist(pixel,full);alt=dist(pixel,absent)
      # Full independent source composition must explain each sample.
      # Bounds are no larger than retained companion subpixel model error
      # (~24 worst, ~11.2 mean) and preserve positive distinction from no-link.
      if error>25:good=False;break
      weighted+=weight*error;without+=weight*alt;separation+=weight*dist(full,absent)
     if not good or weighted>18 or separation<30 or without-weighted<max(12,.35*separation):good=False;break
     errs.append(weighted)
    if not good:break
   if good and len(errs)==2*len(rows)and sum(errs)/len(errs)<=12:return len(errs)
 need(False,'actual narrow 320 both independently modeled near-link flanks retain source composition across all rows, not bare leaders or incorrect phase')
 return 0

def chart_special_stroke(im,E,index,t,clip,paper,grid,near):
 # These source-specific cases cannot use a single expected stroke center
 # pixel: exact earlier/later paths share the same center line.
 e=E[index];scale=t[0];X=lambda x:t[4]+x*scale-clip[0];Y=lambda y:t[5]+y*scale-clip[1]
 def rows(lo,hi):
  return [j for j in range(math.floor(Y(lo)),math.ceil(Y(hi)))if Y(lo)<=j+.5<=Y(hi)]
 def strip(row,lo,hi):
  need(0<=row<im.height and 0<=lo<hi<=im.width,'actual complete source stroke sideband containment')
  total=0.
  for x in range(math.floor(lo),math.ceil(hi)):
   weight=max(0,min(x+1,hi)-max(x,lo));px=im.getpixel((x,row))
   total+=weight*max(blend_score(px,bg,near)for bg in (paper,grid))
  return total/(hi-lo)
 if index==5 and e['paint']=='near'and e['path']==[3,1]and e['segments']==[[[160,144],[160,118.5]]]:
  # Source path B→B exactly overlapped by the two thinner later leaders;
  # use physically disjoint left/right bands rather than waiving the link.
  need(E[13]['paint']==E[26]['paint']=='leader'and E[13]['path']==[4,1,0]and E[26]['path']==[5,1,0]and E[13]['segments']==[[[160,43],[160,137]]]and E[26]['segments']==[[[160,122.5],[160,251]]],'exact source two collinear .8 leader paths obscure only center of 2.7 near link')
  need(E[14]['tag']==E[27]['tag']=='circle'and (E[14]['attrs']['cx'],E[14]['attrs']['cy'],E[14]['attrs']['r'])==(160,144,6)and (E[27]['attrs']['cx'],E[27]['attrs']['cy'],E[27]['attrs']['r'])==(160,118.5,3.5),'exact independent source endpoint circles outside sideband sample interval')
  if abs(scale-255/320)<=1e-12:return chart_near_320_composition(im,t,clip,paper,grid,near)
  c=X(160);ls=[];rs=[]
  for j in rows(125,135):
   ls.append(strip(j,c-1.35*scale,c-.4*scale));rs.append(strip(j,c+.4*scale,c+1.35*scale))
  good=len(ls)==len(rs)>=6 and min(ls)>=.50 and min(rs)>=.50 and sum(ls)/len(ls)>=.55 and sum(rs)/len(rs)>=.55
  need(good,'actual distributed bilateral near-link source sidebands remain painted despite thin center leaders')
  return len(ls)+len(rs)
 if index==10 and e['paint']=='cursor'and e['path']==[10]and e['segments']==[[[161,49],[161,211]]]:
  # Earlier continuous .8 grid and later dashed 1.2 cursor share color.
  # Measure total across-row coverage at the independent 3/3 dash phase.
  need(E[2]['paint']=='grid'and E[2]['path']==[2]and E[2]['segments'].count([[161,49],[161,211]])==1,'exact independent earlier same-color grid centerline under source cursor')
  on=[];off=[];c=X(161)
  # Every actual pixel-centered row wholly away from the dash boundary.
  for j in rows(60,100):
   local=(j+.5-Y(49))/scale;phase=local%6
   if min(phase,abs(phase-3),6-phase)<.5/scale:continue
   xs=[x for x in range(math.floor(c-2*scale),math.ceil(c+2*scale))if abs(x+.5-c)<=2*scale]
   need(xs and 0<=j<im.height and all(0<=x<im.width for x in xs),'actual complete source cursor width row containment')
   total=sum(blend_score(im.getpixel((x,j)),paper,grid)for x in xs)
   (on if phase<3 else off).append(total)
  need(len(on)>=6 and len(off)>=6 and all(abs(v-1.2*scale)<=.35 for v in on)and all(abs(v-.8*scale)<=.35 for v in off)and min(on)>max(off)+.04 and sum(on)/len(on)-sum(off)/len(off)>=max(.14,.16*scale),'actual distributed source cursor exact 3/3 phase and independently wider dash coverage over the underlying continuous grid')
  return len(on)+len(off)
 return None

def chart_stroke_bases(E,index,x,y,paper,grid,near,width):
 # Only this exact later source leader overlaps an earlier amber near link.
 # Independently derived upstream geometry establishes eligible base color,
 # never a reported screenshot color or arbitrary nearby path.
 e=E[index]
 if index==26 and e['paint']=='leader'and e['path']==[5,1,0]and e['segments']==[[[160,122.5],[160,251]]] and E[5]['paint']=='near'and E[5]['path']==[3,1]and E[5]['segments']==[[[160,144],[160,118.5]]] and chart_segment_distance(x,y,*E[5]['segments'][0])<=1.35 and 118.5<=y<=144:
  return paper,grid,near
 return paper,grid

def chart_verify(im,root,row,snap):
 q=row['detail']['chart'];id=row['selector'][1:];theme=snap['theme'];dark=theme=='dark';s=state(snap['raw']);need(q['id']==id,'exact current chart source owner');exact_chart_ctm(q)
 t=q['ctm'];clip=row['clip'];paper=matte_palette(theme);ink=paper_ink(theme)[1];grid=(146,134,116)if dark else(136,125,110);near=(231,184,120)if dark else(146,90,37);target=(167,182,179)if dark else(100,124,131);source=(232,221,199)if dark else(56,52,45)
 colors=dict(grid=grid,link=grid,near=near,leader=grid,cursor=grid,mean=near,off=target,ring=source,selectedRing=near,target=target,meanDot=near,offDot=target)
 E=svg_expected(s,id);need(len(E)==len(q['kids']),'exact complete independent source SVG child roster')
 X=lambda x:t[4]+x*t[0]-clip[0];Y=lambda y:t[5]+y*t[3]-clip[1]
 def around(x,y,r=0):
  ix,iy=math.floor(X(x)),math.floor(Y(y));return [im.getpixel((u,v))for u in range(max(0,ix-r),min(im.width,ix+r+1))for v in range(max(0,iy-r),min(im.height,iy+r+1))]
 def match(x,y,color,r=0,tol=10):return any(color_distance(p,color)<=tol for p in around(x,y,r))
 widths={'grid':.8,'link':1.3,'near':2.7,'leader':.8,'cursor':1.2,'mean':2.6,'off':2.4,'ring':1.8,'selectedRing':2.5,'target':.7,'meanDot':.8,'offDot':2.0}
 dashes={'leader':[2,2],'cursor':[3,3],'off':[5,3]}
 def stroke(e,index):
  paint=e['paint'];segments=e['segments'];color=colors[paint];width=widths[paint];dash=dashes.get(paint);on=[];off=[];groups={};later=E[index+1:]
  special=chart_special_stroke(im,E,index,t,clip,paper,grid,near)
  if special is not None:return special
  for g,vertices in enumerate(segments):
   phase=0.
   for A,B in zip(vertices,vertices[1:]):
    length=math.dist(A,B)
    if length<=0:continue
    for j in range(math.ceil(phase/.75),math.floor((phase+length)/.75)+1):
     off0=j*.75-phase
     if not 0<=off0<=length:continue
     f=off0/length;x=A[0]+(B[0]-A[0])*f;y=A[1]+(B[1]-A[1])*f;period=sum(dash)if dash else 0;position=(phase+off0)%period if dash else 0
     if dash and min(position,abs(position-dash[0]),period-position)<max(.55,.5/t[0]):continue
     # Only independently derived later source paths/circles can obscure
     # a sample, never arbitrary reported native text rectangles.
     occluded=any(v['paint']in widths and (v['tag']=='path' and any(chart_segment_distance(x,y,a,b)<=widths[v['paint']]/2+.6/t[0]for sg in v['segments']for a,b in zip(sg,sg[1:])) or v['tag']=='circle'and math.hypot(x-v['attrs']['cx'],y-v['attrs']['cy'])<=v['attrs']['r']+widths[v['paint']]/2+.6/t[0])for v in later)
     if occluded:continue
     px=around(x,y,1 if not dash or position<dash[0]else 0)
     if not px:continue
     bases=chart_stroke_bases(E,index,x,y,paper,grid,near,width);score=max(blend_score(p,bg,color)for p in px for bg in bases)
     if not dash or position<dash[0]:on.append(score);groups.setdefault((g,int((phase+off0)//12)),[]).append(score)
     else:off.append((score,any(color_distance(p,bg)<=18 for p in px for bg in(paper,grid))))
    phase+=length
  need(len(on)>=4 and len(groups)>=1 and sum(a>=(.20 if width<1 else.42)for a in on)>=math.ceil(len(on)*.55),'distributed actual source stroke supports exact palette/width '+paint)
  if len(groups)>=2:longitudinal_coverage(groups,.20 if width<1 else.42)
  if dash and paint!='leader':need(len(off)>=6 and sum(a<=.22 and bg for a,bg in off)>=math.ceil(len(off)*.48),'distributed actual source dashed gaps retain independently eligible underlying pixels')
  return len(on)
 glyphs=support=0;used=set()
 for index,(a,e)in enumerate(zip(q['kids'],E)):
  tag=e['tag'];attrs=e['attrs'];paint=e['paint'];need(a['path']==e['path']and a['tag']==tag and a['owner']is True,'exact source independent ordered SVG member')
  for k,v in attrs.items():
   if type(v)in(float,int):need(abs(float(a['attrs'][k])-v)<=1e-6,'exact native numeric SVG attribute '+k)
   else:need(a['attrs'].get(k)==v,'exact native source SVG attribute '+k)
  css=a['css'];need(css['display']!='none'and css['visibility']=='visible','native exact visible SVG member');chart_svg_opacity(css)
  if paint is None:continue
  if tag=='text':glyphs+=chart_native_members(im,row,a,e,q,paper,ink,used)
  elif tag=='rect':need(rgb(css['fill'])==paper and all(match(x,y,paper,0,5)for x,y in ((5,90),(315,90),(315,170),(5,170))),'actual source chart paper distribution');support+=4
  elif tag=='path':
   path_match(parse_path(a['attrs']['d']),e['segments']);need(css['fill']=='none'and rgb(css['stroke'])==colors[paint]and abs(float(css['strokeWidth'].removesuffix('px'))-widths[paint])<1e-10 and css['dash']==(', '.join(str(x)+'px'for x in dashes[paint])if paint in dashes else'none'),'exact source chart stroke styles');support+=stroke(e,index)
  elif tag=='circle':
   x,y,r=(float(attrs[k])for k in('cx','cy','r'));color=colors[paint];outline=ink if paint in('target','meanDot')else color
   need(rgb(css['stroke'])==outline and abs(float(css['strokeWidth'].removesuffix('px'))-widths[paint])<1e-10,'exact source marker outline')
   if paint in('target','meanDot'):need(rgb(css['fill'])==color,'exact source marker fill');support+=source_pad_pixels(im,X(x),Y(y),r*t[0],color,ink,[paper,grid,near,target])
   else:
    need(css['fill']=='none','exact original marker is a ring')
    hits=[]
    for j in range(16):
     ang=j*math.pi/8;px=around(x+r*math.cos(ang),y+r*math.sin(ang),1);hits.append(max((blend_score(p,bg,outline)for p in px for bg in(paper,grid,near,target)),default=0)>=.30)
    need(sum(hits)>=9 and sum(any(hits[j:j+4])for j in range(0,16,4))>=3,'actual distributed source marker ring outline');support+=sum(hits)
 need(glyphs>=15 and support>=60,'complete native chart evidence')
 return glyphs

def table_verify(root,rows,theme,s):
 d=rows[0]['dimensions'];maximum=max(0,d['scroll'][0]-d['client'][0]);offsets=sorted(set([*range(0,maximum+1,max(1,d['client'][0]-16)),maximum]));need(d['rows']==4 and {(r['row'],r['offset'])for r in rows}=={(i,x)for i in range(4)for x in offsets}and len(rows)==4*len(offsets),'complete native 4-row horizontal tile roster')
 data=[['Source','R A','R B','R C']]+table_values(s);solution=solve(s);paper,target=paper_ink(theme);accent=(231,184,120)if theme=='dark'else(146,90,37);pairedPaper=tuple(rnd(a+(b-a)*.11)for a,b in zip(paper,accent));seen=set();required=set()
 for row in rows:
  im=image_bytes(root,row);r=row['actual'];idx=row['row'];clip=row['clip'];need(row['dimensions']==d and r['row']==idx and r['left']==row['offset']and r['top']==0 and r['tag']=='TR'and r['connected']and r['within'],'exact native table row owner')
  need([c['text']for c in r['cells']]==data[idx]and finite_rect(r['rowRect'])and [c['cell']for c in r['cells']]==list(range(4))and all(contains(r['rowRect'],c['rect'],1)for c in r['cells'])and all(x['rect'][0]+x['rect'][2]<=y['rect'][0]+1 for x,y in zip(r['cells'],r['cells'][1:])),'exact native table whole row and ordered cell text')
  need(r['selected']==('true'if idx>0 and PORTS[idx-1]==s['selected']else None),'exact source current selected table row')
  pixelSeen=set()
  for c in r['cells']:
   j=c['cell'];tag='TH'if idx==0 or j==0 else'TD';need(c['tag']==tag and finite_rect(c['rect']),'actual typed source table cell')
   paired=idx>0 and j>0 and idx==j;nearest=idx>0 and j>0 and PORTS[idx-1]==s['selected']and PORTS[j-1]in solution['selected']['nearest']
   need(c['paired']==(str(paired).lower()if idx>0 and j>0 else None)and c['nearest']==(str(nearest).lower()if idx>0 and j>0 else None),'independent source designated and nearest pair highlighting')
   bg=pairedPaper if paired else paper
   texts=[data[idx][j]]if j==0 or idx==0 else [format(solution['rows'][idx-1]['pairs'][j-1]['score'],'.3f'),'d² '+format(solution['rows'][idx-1]['pairs'][j-1]['distanceSquared'],'.2f')]
   nodes=c['nodes'];need([n['node']for n in nodes]==list(range(len(nodes)))and [n['text']for n in nodes]==texts,'exact native two-source text nodes in score cell')
   want=[(i,k,v)for i,txt in enumerate(texts)for k,v in enumerate(txt)if not v.isspace()];need([(v['node'],v['offset'],v['char'])for v in c['members']]==want,'complete native table per-node character roster')
   prior={}
   for n in nodes:
    need(n['connected']is True and n['within']is True and n['tag']==('SMALL'if n['node']==1 else tag)and n['path']==([0]if n['node']==1 else[])and contains(c['rect'],n['rect'],2),'exact native root or small distance text owner')
    mm=[v for v in c['members']if v['node']==n['node']]
    if mm:
     key,size=fontkey(mm[0],r['fonts']);line_anchor(mm,n['lines'],key,size,n['rect'])
   for v in c['members']:
    n=nodes[v['node']];mark=(idx,j,v['node'],v['offset']);required.add(mark);need(v['owner']=={k:n[k]for k in ('path','tag','connected','within','rect')}and finite_rect(v['rect'])and contains(c['rect'],v['rect'],2)and v['opacity']=='1'and rgb(v['color'])==target,'actual exact native table owned glyph')
    X,Y,W,H=v['rect'];key,size=fontkey(v,r['fonts'])
    if clip[0]<=X and X+W<=clip[2]and clip[1]<=Y and Y+H<=clip[3]:ink_support(im,glyph_order(im,clip,v,key,size,pixelSeen,prior,v['node']),v['char'],key,size,target,bg);seen.add(mark)
 need(seen==required,'every source table character visible at least once in genuine native tiles');return len(seen)
CRITICAL_DOM={'flr-doc-viewport':'DIV',DOC:'CANVAS','flr-doc-asset':'P','flr-doc-part-info':'P','flr-doc-part':'SELECT','flr-doc-label-toggle':'INPUT','flr-doc-asset-mode':'SELECT','flr-doc-camera-reset':'BUTTON','flr-doc-guard-preview':'BUTTON','flr-doc-head-preview':'BUTTON','flr-registration':'SECTION',DESK:'CANVAS','flr-reg-authority':'STRONG','flr-reg-controls':'FIELDSET','flr-reg-x':'SELECT','flr-reg-y':'SELECT','flr-reg-angle':'SELECT','flr-reg-selected':'SELECT','flr-reg-reading':'OUTPUT','flr-reg-comparison':'P','flr-reg-selection':'P','flr-reg-chart-note':'P','flr-reg-status':'SPAN','flr-reg-file':'INPUT','flr-reg-record-table':'TBODY','flr-reg-save':'BUTTON','flr-reg-report':'BUTTON','flr-reg-reset':'BUTTON','flr-reg-claim':'BUTTON','flr-reg-overview':'BUTTON','flr-reg-cards':'BUTTON','flr-reg-plan':'svg','flr-reg-curve':'svg',**{'flr-reg-'+k+'-'+d:'BUTTON'for k in ('x','y','angle')for d in ('minus','plus')}}
def layout_checks(rows,case,snap=None):
 width=int(case.split('_')[1])if case.startswith('narrow_')else 1440;need(len(rows)==2 and {r['theme']for r in rows}=={'light','dark'},'exact two native layout census')
 for q in rows:
  need(q['inner']==width and type(q['client'])is int and q['client']<=width and q['rootScroll']<=q['client']and q['bodyScroll']<=q['bodyClient']and q['scrollX']==0,'native root/body exact actual scrollbar/client')
  rr=q['rows'];need([r['i']for r in rr]==list(range(len(rr)))and rr[0]['tag']=='HTML'and rr[0]['parent']is None,'complete typed native DOM ancestry')
  ids={k:[r for r in rr if r['id']==k]for k in CRITICAL_DOM};need(all(len(ids[k])==1 and ids[k][0]['tag']==t for k,t in CRITICAL_DOM.items())and sum(r['tag']=='BODY'for r in rr)==1,'exact typed source DOM')
  ix={k:v[0]for k,v in ids.items()};body=next(r for r in rr if r['tag']=='BODY');need(body['parent']==0,'actual root-owned body')
  articles=[r for r in rr if r['tag']=='ARTICLE'and 'flr0805'in r['cls'].split()];need(len(articles)==1,'exact source article');article=articles[0]
  def ancestors(r):
   out=[]
   while r['parent']is not None:
    need(type(r['parent'])is int and 0<=r['parent']<r['i'],'exact native DOM parent ordinal');r=rr[r['parent']];out.append(r)
   return out
  for k,r in ix.items():
   need(r['connected']is True and r['display']!='none'and r['visibility']=='visible'and r['rect'][2]>0 and r['rect'][3]>0 and article in ancestors(r),'native visible critical source owner '+k)
   if k.startswith('flr-reg-'):need(ix['flr-registration']in ancestors(r),'exact archive source ancestry')
   if k not in ('flr-reg-record-table',):
    need(r['rect'][0]>=0 and r['rect'][4]<=q['client']+.01,'critical source owner entirely inside actual horizontal client '+k)
    for t in ancestors(r):
     if t['overflowX']in('hidden','clip'):need(t['rect'][0]-1<=r['rect'][0]and r['rect'][4]<=t['rect'][4]+1,'critical source owner is not clipped')
  need(ix['flr-doc-viewport']in ancestors(ix[DOC]),'exact documentary canvas viewport')
  f=ix['flr-reg-file'];label=rr[f['parent']];need(f['inputType']=='file'and label['tag']=='LABEL'and q['file']=={'input':f['rect'],'label':label['rect']},'actual source file and immediate label')
  table=ix['flr-reg-record-table'];owners=[t for t in ancestors(table)if t['tag']=='DIV'and 'flr-scroll'in t['cls'].split()];need(len(owners)==1 and rr[table['parent']]['tag']=='TABLE','exact native table scroll owner')
  for r in rr:
   need(r['connected']is True and type(r['scroll'])is int and type(r['client'])is int and len(r['rect'])==6 and all(math.isfinite(x)for x in r['rect']),'finite connected native DOM')
   if r['display']=='none' or r['visibility']!='visible'or not r['rect'][2]or not r['rect'][3]:continue
   if r['rect'][0]>=0 and r['rect'][4]<=q['client']+.01:continue
   valid=False
   for t in ancestors(r):
    if t['tag']=='DIV'and (t==owners[0]or 'flr-scroll'in t['cls'].split()and article in ancestors(t)and any(u['parent']==t['i']and u['tag']=='TABLE'for u in rr))and t['overflowX']in('auto','scroll')and t['rect'][0]>=0 and t['rect'][4]<=q['client']+.01 and t['scroll']>t['client']:valid=True;break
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
  need(a['eventToken']==b['eventToken']and a['trusted']is True and b['trusted']is True and a['canvasCurrent']is True and b['canvasCurrent']is True and a['context']==b['context']==context and a['tag']==b['tag']=='CANVAS'and a['currentWindow']is True and not b['currentWindow']and b['currentTargetNull']is True and a['phase']==1 and b['phase']==0 and a['ordinal']<b['ordinal']and a['time']<=b['time'] and a['url']==b['url']and not a['targetWindow']and not a['targetDocument']and not b['targetWindow']and not b['targetDocument'],'actual same event native current canvas/after-dispatch')
  lost=typ=='webglcontextlost';need(a['canvasLost']is lost and b['canvasLost']is lost and (not lost or b['defaultPrevented']is True),'actual early and post-dispatch native context loss/restoration truth');out.append((a,b))
 need(out[0][1]['ordinal']<h<out[1][0]['ordinal'] and out[0][0]['eventToken']!=out[1][0]['eventToken'],'held snapshot strictly between native context loss and restore')
 return out
def stable_camera(a,b):
 need(all(a[x]==b[x]for x in ('kind','scene','camera','context','rendererCanvas','asset','rect','backing','scroll','pixelRatio','guardPreview','headPreview'))and all(equal_numeric(a[x],b[x])for x in ('matrix','projection','inverse','position','zoom','aspect','fov')),'native ray gesture keeps exact current canvas/scene/context/camera/CSS viewport and pose')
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
def isolated_native_ray_capture(ev,down,up):
 # Named actual successful single-pointer ray brackets run on an admitted
 # healthy source canvas, never held/disabled or a synthetic input. Pinned r182
 # OrbitControls sets native capture explicitly on the first tracked pointer.
 need(down['pointerId']==up['pointerId'] and down['id']==up['id'] and down['primary'] is True and up['primary'] is True and down['button']==up['button']==0 and down['buttons']==1 and up['buttons']==0,'exact named healthy primary source native ray bracket')
 a,z=down['ordinal'],up['ordinal'];p=down['pointerId'];t=down['eventToken'];k=down['id']
 others=[r for r in ev['events']if r['stage']=='early'and r['trusted'] is True and r['type']=='pointerdown'and a<=r['ordinal']<=z]
 need(others==[down]and type(down.get('pointerCapture'))is dict and type(up.get('pointerCapture'))is dict,'one actual isolated ray down and complete native capture queries')
 calls=[c for c in ev['captureCalls'] if c['method']=='setPointerCapture'and a<c['ordinal']<z and c['before']['canvas']==k and c['before']['pointerId']==p]
 need(len(calls)==1,'exact one native vendor capture call in the admitted isolated ray down/up')
 c=calls[0];b,e=c['before'],c['after'];d=c['dispatch'];need(d is not None and d['eventToken']==t and d['pointerId']==p and d['current']==k and d['phase']==2 and b['gestureToken']==e['gestureToken']==t and b['downOrdinal']==e['downOrdinal']==a and b['canvasToken']==e['canvasToken']==down['pointerCapture']['canvasToken']==up['pointerCapture']['canvasToken']and b['context']==e['context']==down['context']==up['context'] and c['returned'] is True and c['returnType']=='undefined'and e['captured'] is True,'same actual successful native vendor capture from named ray current owning source generation')
 return True
def native_ray_verify(q,snap,gs,transport,expected,used,hits_used):
 a,z=snap[q['before']],snap[q['after']];cam=q['camera'];g=gs[q['geometry']];k=q['kind'];camera_check(cam,k)
 need(g['kind']==k and g['page']==a['page']and g['frame']==a['frame']and g['loader']==a['loader']and g['scene']==cam['scene']and g['context']==cam['context'],'native same-document actual scene geometry')
 h=nearest(cam,g,*q['point']);need(h and equal_numeric(h,q['hit']),'independent reciprocal actual ray geometry')
 owner=expected['geometry'][geometry_asset(g)][h['mesh']]['owner'];need(owner==q['action'],'exact nearest original or source owner')
 if q['name']in('doc-passive','history-passive'):need(geometry_asset(g)==('direct'if q['name']=='doc-passive'else'history')and owner is None and q['action']is None,'exact independently visible original passive source geometry, no action')
 id=cam['rendererCanvas'];events=between(a,z,transport);dn=ptr(events,q['pointer'],id,*q['point'],'pointerdown');up=ptr(events,q['pointer'],id,*q['point'],'pointerup')
 need(len(dn)==len(up)==1 and dn[0]['pointerId']==up[0]['pointerId']and dn[0]['ordinal']<up[0]['ordinal'],'actual trusted matching complete native pointer gesture')
 p,d,ev=doc(transport,a);camera_snapshot(cam,a,ev);need(g['documentToken']==a['documentToken']and a['ordinal']<g['ordinal']<dn[0]['ordinal']and g['raw']==a['raw']and g['rawUnits']==units(a['raw'])and g['writes']==a['writes']and g['lease']==a['lease'],'native ray exact current geometry receipt after pre snapshot before native down');native=[x for x in ev['nativeHits']if x['eventToken']==up[0]['eventToken']and x['kind']==k]
 need(len(native)==1,'exact native source ray call at actual owning pointer release');n=native[0]
 for event in (dn[0],up[0]):
  need(event['documentToken']==a['documentToken']and event['context']==cam['context']and event['raw']==a['raw']and event['rawUnits']==units(a['raw'])and event['writes']==a['writes']and event['lease']==a['lease'],'actual source-owned down/up current raw/writes/lease/context')
  stable_camera(cam,event['camera']);native_camera_frame(event['camera'],event['ordinal'],ev,event['raw'],event['writes'],event['lease'])
 isolated_native_ray_capture(ev,dn[0],up[0]);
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
  if k=='documentary':need(drawing_view(z)==(owner if owner is not None else drawing_view(a)),'exact original native part identity without ledger write')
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
 need(g['documentToken']==a['documentToken']and g['ordinal']<a['ordinal']and g['raw']==a['raw']and g['rawUnits']==units(a['raw'])and g['writes']==a['writes']and g['lease']==a['lease'],'actual nonaction source geometry pre-bracket custody');e=between(a,z,transport);t=q.get('pointer','touch'if k=='touchCancel'else'mouse');dn=ptr(e,t,DESK,*q['point'],'pointerdown');need(len(dn)==1,'actual nonaction native down');d=dn[0]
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
 e=[x for x in events if x['type']=='change'and x['stage']=='early'and x['id']=='flr-doc-part'];need(len(e)==1 and e[0]['tag']=='SELECT'and e[0]['trusted']is True and e[0]['selectCurrent']is True and e[0]['selectValue']==part,'exact single trusted source select change with actual value')
 return True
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
  pid=v.get('pointerId');token=v.get('eventToken');d=downs.get(pid)if type(pid)is int else None
  if 'pointerCapture'not in v:
   # Initial observation is independently required from native physical source ownership.
   if v['stage']=='early' and v['trusted'] is True and v['type']=='pointerdown' and v.get('id')in(DOC,DESK) and v.get('tag')=='CANVAS' and v.get('canvasCurrent') is True and v.get('pointOwnsCanvas') is True:
    ctx=v.get('context');kind='documentary'if v['id']==DOC else'desk'
    bound=[b for b in ev.get('bindEvents',[]) if b['ordinal']<v['ordinal'] and b['kind']==kind]
    registered=bool(bound and bound[-1]['canvas']==v['id']and bound[-1]['context']==ctx and bound[-1]['documentToken']==v['documentToken']and bound[-1]['currentCanvas'] is True)
    camera=v.get('camera');observed=type(camera)is dict and camera.get('rendererCanvas')==v['id']and camera.get('context')==ctx
    need(not(registered or observed),'mandatory first trusted physically owned bound source down capture query')
   need(not(v['stage']=='early'and v['trusted']is True and v['type']in CAPTURE_EVENT_TYPES and d is not None and d['id']in(DOC,DESK)and isinstance(d.get('pointerCapture'),dict)and ((v['id']==d['id']and v['canvasCurrent']is True)or any(c['ordinal']<v['ordinal']<z['captureBefore']['ordinal']and c['captureBefore']['gestureToken']==d['eventToken']for c,z in intervals))),'mandatory current native source capture query for each owned or physically covered lifecycle event')
   continue
  s=v['pointerCapture']
  need(not(v['type']=='pointerdown'and v.get('pointOwnsCanvas')is True)or v.get('pointOwner')==v['id'],'native physically owned initial capture query matches actual point owner')
  need(type(s)is dict and v['type']in CAPTURE_EVENT_TYPES and v['stage']=='early'and v['trusted']is True and v.get('currentWindow')is True and type(pid)is int and pid>=0 and type(token)is int and token>0 and v['pointerType']in('mouse','pen','touch') and v['documentToken']==ev['documentToken'],'nested native capture query must have a trusted current pointer lifecycle parent, never generic click or another event')
  need(d is not None and d['type']=='pointerdown'and d['id']in(DOC,DESK) and d['tag']=='CANVAS'and d['canvasCurrent']is True and d['pointOwnsCanvas']is True and d['documentToken']==v['documentToken']and d['pointerId']==pid and d['pointerType']==v['pointerType']and type(d['eventToken'])is int and d['eventToken']>0 and type(d['ordinal'])is int and d['ordinal']<=v['ordinal'] and type(d.get('pointerCapture'))is dict,'nested native capture query belongs to exact latest trusted same-pointer native source down')
  ds=d['pointerCapture'];need(s['documentToken']==v['documentToken'] and s['canvas']==d['id'] and s['currentCanvas']is True and s['sameGesture']is True and type(s['canvasToken'])is int and s['canvasToken']>0 and s['canvasToken']==ds['canvasToken'] and type(s['context'])is int and s['context']==d['context']==ds['context'] and type(s['pointerId'])is int and s['pointerId']==pid and s['pointerType']==v['pointerType'] and type(s['gestureToken'])is int and s['gestureToken']==d['eventToken'] and type(s['downOrdinal'])is int and s['downOrdinal']==d['ordinal'],'nested event query exact current source canvas/context/gesture generation')
  need(type(s['ordinal'])is int and s['ordinal']>v['ordinal'] and type(s['time'])in(int,float)and math.isfinite(s['time'])and s['time']>=v['time'] and type(s['captured'])is bool and s['captureError']is None and s['raw']==v['raw'] and s['rawUnits']==v['rawUnits']==units(v['raw']) and type(s['writes'])is int and s['writes']==v['writes'] and s['lease']==v['lease'],'nested native query synchronously matches same event observed state')
  if v['id']==d['id']:need(v['tag']=='CANVAS'and v['canvasCurrent']is True and v['context']==s['context'],'nested current source event exact native canvas identity')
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
 ordinary=[x['ordinal']for k in ('events','frames','writes','interventions','nativeHits','leaseEvents','blobs','fileReads','modals','bindEvents') for x in ev.get(k,[]) if type(x.get('ordinal'))is int]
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
def capture_external_ordinals(transport,snapshots,geometry):
 # Native source query ordinals are global within the actual document, not
 # only inside an overlay action. External snapshot/geometry receipts
 # cannot reuse a capture API or nested query ordinal.
 for p in transport:
  for d in p['documents']:
   ev=d['evidence'];t=ev['documentToken'];rows=[q for q in snapshots+geometry if q['documentToken']==t];ordinals=[q['ordinal']for q in rows]
   need(all(type(x)is int and x>0 for x in ordinals)and len(ordinals)==len(set(ordinals)),'unique same-document external source snapshot/geometry observation ordinal')
   nested=[q['pointerCapture']for q in ev['events']if q.get('pointerCapture')is not None]
   for q in ev['interventions']:
    for k in ('captureBefore','captureAfter'):
     if k in q:nested.append(q[k])
   for c in ev['captureCalls']:nested.extend((c,c['before'],c['after']))
   nested.extend(q['state']for q in ev['captureObservations'])
   need(not set(ordinals).intersection(q['ordinal']for q in nested),'external source snapshot/geometry cannot alias native capture API or observation ordinal')
 return True
def overlay_capture_proof(q,a,z,ev,events,down,cam,source_urls):
 # Observe the saved native hasPointerCapture API, not a reconstructed
 # capture lifecycle. The query describes native pending capture only.
 canvas=cam['rendererCanvas'];need(canvas in(DOC,DESK),'exact one native source model canvas');name='flr-qa-physical-overlay';cover=q['cover'];uncover=q['uncover'];pt=q['pointer'];pid=down['pointerId'];token=down['eventToken'];dord=down['ordinal']
 need(type(pid)is int and pid>=0 and type(token)is int and token>0 and a['ordinal']<dord<cover['ordinal']<uncover['ordinal']<z['ordinal'] and down['documentToken']==a['documentToken']==z['documentToken']==ev['documentToken'] and down['context']==cam['context'] and down['id']==canvas and down['tag']=='CANVAS' and down['stage']=='early' and down['trusted']is True and down['primary']is True and down['pointerType']==pt and down['pointOwnsCanvas']is True and down['canvasCurrent']is True and down['button']==0 and down['buttons']==1 and down['phase']==1 and down['currentWindow']is True and down['targetWindow']is False and down['targetDocument']is False,'exact actual current overlay down identity and native routing')
 need(a['raw']==z['raw']==down['raw'] and down['rawUnits']==units(a['raw']) and a['writes']==z['writes']==down['writes'] and type(a['lease'])is int and a['lease']>0 and a['lease']==z['lease']==down['lease']==lease_at(ev,dord) and a['ledger']['authority']==z['ledger']['authority']=='Exclusive writer','current overlay down and terminal raw/write/exclusive lease')
 capture_observation_owners(ev)
 original=down['pointerCapture'];generation=original['canvasToken'];need(type(generation)is int and generation>0,'strict positive current canvas generation')
 # All native nested observation ordinals must be distinct from source events
 # and from each other. The action copy is joined by exact value, not counted
 # as an additional observation.
 orderedTop=[x['ordinal']for k in ('events','frames','writes','interventions','nativeHits','leaseEvents','blobs','fileReads','modals','bindEvents') for x in ev.get(k,[]) if type(x.get('ordinal'))is int and a['ordinal']<x['ordinal']<z['ordinal']]
 need(len(orderedTop)==len(set(orderedTop)) and all(v['ordinal']<w['ordinal'] and v['time']<=w['time'] for v,w in zip(events,events[1:])),'exact unique current source event and receipt ordinals')
 seen=set(orderedTop)
 states=[]
 def receipt(s,lo,hi):
  need(type(s)is dict and type(s['ordinal'])is int and lo<s['ordinal']<hi and s['ordinal']not in seen and type(s['time'])in(int,float)and math.isfinite(s['time']) and a['time']<=s['time']<=z['time'],'exact unique bounded native capture observation ordinal/time')
  seen.add(s['ordinal']);states.append(s)
  need(s['documentToken']==a['documentToken'] and s['canvas']==canvas and type(s['canvasToken'])is int and s['canvasToken']==generation and s['currentCanvas']is True and type(s['context'])is int and s['context']==cam['context'] and type(s['pointerId'])is int and s['pointerId']==pid and s['pointerType']==pt and type(s['gestureToken'])is int and s['gestureToken']==token and type(s['downOrdinal'])is int and s['downOrdinal']==dord and s['sameGesture']is True,'exact native current source canvas/document/context/gesture generation')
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
  need(v['id']==canvas and v['type']in('pointermove','pointerleave','lostpointercapture') and v['buttons']==0 and v['pointerId']==pid and v['pointerType']==pt and s['captured']is False,'only actual unheld retired same-pointer source hover or loss outside covered gesture, no active capture rearm')
  if v['ordinal']<dord:need(not same and inBracket,'prior source hover cannot claim future current gesture identity')
  else:need(same and s['gestureToken']==token and s['downOrdinal']==dord,'post-uncover source hover remains exact retired current gesture, not competing native pointer')
  if inBracket:
   need(v['raw']==a['raw'] and v['rawUnits']==units(a['raw']) and v['writes']==a['writes'] and v['lease']==a['lease']==lease_at(ev,v['ordinal'])==lease_at(ev,s['ordinal']) and v['camera']['matrix']==cam['matrix'],'retired pre/post-overlay source observation retains exact current raw/write/lease/camera')
   if same:receipt(s,v['ordinal'],z['ordinal'])
 for v in eventset:
  # Before the overlay, only actual current source canvas events carry this
  # native query; once covered, every matched pointer event must carry it.
  if v['id']==canvas or cover['ordinal']<v['ordinal']:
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
  need(dispatch['eventType']==event['type'] and dispatch['target']==event['id'] and dispatch['current']in(canvas,'document') and dispatch['phase']in(1,2,3) and event['ordinal']<c['ordinal'] and event['time']<=c['time'],'native call actual source/foreign current dispatch and chronology')
  nextEvent=min([v['ordinal']for v in eventset if v['ordinal']>event['ordinal']]+[uncover['ordinal']]);need(c['ordinal']<nextEvent,'native capture call may not be inserted after its source event')
  if c['method']=='setPointerCapture':
   need(event==down and c['ordinal']<cover['ordinal'] and dispatch['current']==canvas and dispatch['target']==canvas and dispatch['phase']==2,'pinned native OrbitControls down requests actual capture on current canvas')
  else:
   need((event['type']in('lostpointercapture','pointerleave','pointercancel') and event['id']==canvas and dispatch['current']==canvas and dispatch['phase']==2) or (event['type']in('pointermove','pointerup') and dispatch['current']=='document'and dispatch['phase']==3),'current source retirement only releases capture from actual owned canvas or document dispatch')
  capture_stack_match(c,source_urls,overlay=True)
  b=c['before'];after=c['after'];receipt(b,c['ordinal'],nextEvent);receipt(after,b['ordinal'],nextEvent)
  need(c['time']<=b['time']<=after['time'] and (c['returned']is True and c['returnType']=='undefined' and 'errorName'not in c or c['returned']is False and c['errorName']=='NotFoundError' and 'returnType'not in c),'exact unmodified native capture method result or genuine tolerated NotFoundError')
  if c['method']=='setPointerCapture':need((b['captured'] is False or pt=='touch' and b['captured'] is True) and after['captured'] is True,'actual native set establishes current pending capture')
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
 need(cover['captureBefore']['captured']is True and cover['captureAfter']['captured']is True and uncover['captureBefore']['captured']is False and uncover['captureAfter']['captured']is False,'actual native capture false across physical uncover and terminal recovery')
 ordered=sorted(states,key=lambda v:v['ordinal']);need(all(x['time']<=y['time']for x,y in zip(ordered,ordered[1:])),'actual chronological capture state observations')
 # The native leave-only alternative is intentionally much narrower than
 # generic input retirement. Preserve the existing exact lost+leave chain.
 lost=[v for v in covered if v['type']=='lostpointercapture' and v['id']==canvas]
 foreignMove=[v for v in want if v['type']=='pointermove' and v['id']==name]
 if q['kind']=='overlayMove'and pt=='mouse'and foreignMove and not lost:
  leave=[v for v in covered if v['type']=='pointerleave'and v['id']==canvas]
  need(len(leave)==len(foreignMove)==1 and all(v['id']==name and v['tag']=='DIV' and v['canvasCurrent']is None and v['context']is None and v['pointerCapture']['captured']is False for v in want) and leave[0]['ordinal']<foreignMove[0]['ordinal'],'actual current mouse leave-only before native foreign move and release with no pending canvas capture')
  need(by[('post-task',leave[0]['eventToken'])]['state']['captured']is False and all(v['captured']is False for v in states if v['ordinal']>foreignMove[0]['pointerCapture']['ordinal']),'native leave post-task and every later capture observation explicitly retired')
  got=[v for v in covered if v['type']=='gotpointercapture'];need(len(got)<=1 and all(v['id']==canvas and v['tag']=='CANVAS'and v['canvasCurrent']is True and v['context']==cam['context']and v['ordinal']<leave[0]['ordinal'] for v in got),'any observed native capture acquisition must be current and strictly precede leave, not substitute retirement')
  need(not any(v['type'] in ('lostpointercapture','pointercancel','pointerdown')for v in covered) and not any(v['type']in('pointermove','pointerup','pointercancel','pointerleave','lostpointercapture')for v in eventset if dord<v['ordinal']<cover['ordinal']),'no alternate native event retirement or source-captured action before leave-only witness')
  first=leave[0]['ordinal']
  need(not any(v['stage']=='early'and dord<v['ordinal']<uncover['ordinal'] and v.get('pointerId')!=pid and v['type']in('pointerdown','pointermove','pointerup','pointercancel','gotpointercapture','lostpointercapture')for v in events),'no alternate pointer gesture during leave-only proof')
  need(not any(v['stage']=='early' and v['trusted']is True and dord<v['ordinal']<first and ((v['type']=='blur'and v['targetWindow']is True) or (v['type']=='visibilitychange'and v['targetDocument']is True and v['hidden']is True) or v['type']=='pagehide' or v['type']=='webglcontextlost'and v['id']==canvas or v['type']=='wheel'and v['id']==canvas)for v in events),'no alternate actual source retirement before owned pointerleave')
  return True
 return False
def overlay_owner_proof(q,a,z,ev,events,down,cam,nativeLeaveOnly=False):
 canvas=cam['rendererCanvas'];cover=q['cover'];uncover=q['uncover'];x,y=q['point'];mode=q['kind'];pointer=q['pointer'];name='flr-qa-physical-overlay'
 need(down['ordinal']<cover['ordinal']<uncover['ordinal']<z['ordinal'] and cover['kind']=='coverPhysical'and uncover['kind']=='uncoverPhysical' and cover['documentToken']==uncover['documentToken']==a['documentToken']==z['documentToken'] and cover['canvas']==uncover['canvas']==canvas and cover['point']==uncover['point']==[x,y] and cover['overlay']==uncover['overlay']==name and cover['before']==uncover['after']==canvas and cover['after']==uncover['before']==name and cover['owner']is True and uncover['owner']is True,'actual exact distinct current native physical overlay insertion/removal ancestry')
 need([t for t in ev['interventions']if t.get('ordinal')in (cover['ordinal'],uncover['ordinal'])]==[cover,uncover] and cover['raw']==uncover['raw']==a['raw'] and cover['rawUnits']==uncover['rawUnits']==units(a['raw'])and cover['writes']==uncover['writes']==a['writes'] and cover['lease']==uncover['lease']==a['lease']==lease_at(ev,cover['ordinal'])==lease_at(ev,uncover['ordinal']),'exact native physical overlay raw/write/lease chronology')
 R=cover['overlayRect'];need(R['x']==x-8 and R['y']==y-8 and R['width']==R['height']==16 and R['right']==x+8 and R['bottom']==y+8 and cover['canvasRect']==uncover['canvasRect']==cam['rect'],'actual native overlay exact CSS point/rect with unchanged owned canvas')
 e=[v for v in events if cover['ordinal']<v['ordinal']<uncover['ordinal']and v['stage']=='early'and v['trusted']is True and v.get('pointerId')==down['pointerId']]
 def blocked(v,phase,X,Y):
  return v['type']==phase and v['pointerType']==pointer and v['primary']is True and v['documentToken']==a['documentToken'] and v['pointOwner']==name and v['pointOwnsCanvas']is False and abs(v['x']-X)<=1 and abs(v['y']-Y)<=1
 if mode=='overlayRelease':
  blockedRows=[v for v in e if blocked(v,'pointerup',x,y)and v['id']==canvas and v['canvasCurrent']is True and v['buttons']==0];need(len(blockedRows)==1,'trusted captured source canvas release actually targets foreign visual overlay')
 else:
  blockedRows=[v for v in e if blocked(v,'pointermove',x+3,y+1)and v['id']==canvas and v['canvasCurrent']is True and v['buttons']==1]
  up=[v for v in e if blocked(v,'pointerup',x+3,y+1)and v['buttons']==0]
  if blockedRows:need(len(blockedRows)==len(up)==1 and blockedRows[0]['ordinal']<up[0]['ordinal'],'actual captured held native move physically over foreign visual overlay and matched release')
  else:
   need(pointer=='mouse','only observed native mouse release of actual canvas capture admits foreign held move')
   def same(v,phase,owner,buttons):
    return blocked(v,phase,x+3,y+1)and v['buttons']==buttons and v['id']==owner and v['currentWindow']is True and v['phase']==1 and v['targetWindow']is False and v['targetDocument']is False and v['raw']==a['raw'] and v['rawUnits']==units(a['raw']) and v['writes']==a['writes'] and v['lease']==a['lease']==lease_at(ev,v['ordinal'])
   lost=[v for v in e if same(v,'lostpointercapture',canvas,1)and v['tag']=='CANVAS'and v['canvasCurrent']is True and v['context']==cam['context']]
   leave=[v for v in e if same(v,'pointerleave',canvas,1)and v['tag']=='CANVAS'and v['canvasCurrent']is True and v['context']==cam['context']]
   move=[v for v in e if same(v,'pointermove',name,1)and v['tag']=='DIV'and v['canvasCurrent'] is None and v['context'] is None]
   release=[v for v in up if same(v,'pointerup',name,0)and v['tag']=='DIV'and v['canvasCurrent'] is None and v['context'] is None]
   need(len(leave)==len(move)==len(release)==len(up)==1 and (len(lost)==1 and nativeLeaveOnly is False or not lost and nativeLeaveOnly is True),'actual native owned capture retirement and foreign overlay mouse held move/release roster')
   v,m,u=(leave[0],move[0],release[0]);chain=[*lost,v,m,u];need(cover['ordinal']<chain[0]['ordinal'] and u['ordinal']<uncover['ordinal'] and all(r['ordinal']<t['ordinal'] and r['time']<=t['time']for r,t in zip(chain,chain[1:])) and all(type(q['eventToken'])is int and q['eventToken']>0 for q in chain)and len({q['eventToken']for q in chain})==len(chain),'actual exact native mouse capture loss or independently proven leave-only / foreign held move / release order')
   need(not any(x['type']in ('pointerdown','pointercancel','pointerup','pointermove','lostpointercapture') and x not in chain for x in e),'no alternate source gesture/action during foreign mouse overlay retirement')
   extra=[x for x in e if x['type']=='pointerleave'and x is not v];need([(x['id'],x['tag'])for x in extra]==([('flr-doc-viewport','DIV'),('flr-documentary','SECTION')]if canvas==DOC else [('flr-registration','SECTION')])+[('flr0805','ARTICLE'),('MAIN','MAIN')]and all(v['ordinal']<x['ordinal']<m['ordinal'] and same(x,'pointerleave',x['id'],1)and x['canvasCurrent']is None and x['context']is None and type(x['eventToken'])is int and x['eventToken']>0 for x in extra)and len({x['eventToken']for x in [*chain,*extra]})==len(chain)+len(extra) and all(x['ordinal']<y['ordinal']and x['time']<=y['time']for x,y in zip(extra,extra[1:])),'actual same-pointer ordered exact native source ancestor leaves before physically foreign held move')
   if lost:stable_camera(cam,lost[0]['camera'])
   stable_camera(cam,v['camera'])
 need(not any(a['ordinal']<v['ordinal']<z['ordinal']for v in ev['nativeHits']),'no actual source action ray under occluding foreign element')
 return True
@functools.lru_cache(maxsize=4)
def capture_site_index(compiled):
 # Source module identity is independently parsed by the standard-build
 # graph/candidate/site scanner. The camera-input source is bundled inside
 # the one current review module; never guess a standalone output filename.
 root=pathlib.Path(compiled);graph=read(root/'route-graph.json');need(graph['entry']==ENTRY,'exact source-rooted emitted graph for native capture expressions')
 files=graph['files'];manifest=read(root/'manifest.json');candidates=read(root/'candidate-manifest.json')
 local=[r for r in candidates if r['classes']==['documentary','desk','state']]
 need(len(local)==1,'one independently classified current emitted review owner')
 src=local[0]['file'];owned=[r for r in manifest if r['file']==src];want={('documentary','render'),('documentary','ray'),('desk','trayLabel'),('desk','render'),('desk','ray'),('desk','write'),('desk','blob')}
 need(len(owned)==1 and len(owned[0]['accepted'])==7 and {(q['kind'],q['phase'])for q in owned[0]['accepted']}==want and all(q['file']==src for q in owned[0]['accepted']),'exact current source scanner certified emitted review module site identity')
 vendor=[q for q in files if re.fullmatch(r'/_astro/OrbitControls\.[A-Za-z0-9_-]+\.js',q)]
 need(len(vendor)==1 and src in files and src.startswith('/_astro/')and re.fullmatch(r'/_astro/review\.astro_astro_type_script_index_0_lang\.[A-Za-z0-9_-]+\.js',src) and any(e['parent']==src and e['path']==vendor[0]and e['kind']=='esm-static'for e in files[src]['edges']),'exact independently rooted vendor dependency of current source emitted owner')
 vendor=vendor[0];paths=[q for q in files if q.startswith('/_astro/')and re.search(r'\.m?js$',q)]
 need(len(paths)==len(set(paths))and src in paths and vendor in paths,'complete finite graph native code roster')
 raw={}
 for q in paths:
  b=(root/'raw'/q.lstrip('/')).read_bytes();need((len(b),SHA(b))==(files[q]['bytes'],files[q]['sha256']),'exact independently built capture candidate code bytes');raw[q]=b
 need((len(raw[src]),SHA(raw[src]))==(local[0]['bytes'],local[0]['sha256'])==(owned[0]['bytes'],owned[0]['sha256']),'current exact same source candidate/accepted-site bytes')
 js="""import {parse} from 'acorn';import fs from 'node:fs';const files=process.argv.slice(1);for(const name of files){const s=fs.readFileSync(name,'utf8'),ast=parse(s,{sourceType:'module',ecmaVersion:'latest',locations:true}),out=[];const id=x=>x?.type==='Identifier'?x.name:null;const member=(x,p)=>x?.type==='MemberExpression'&&!x.computed&&x.property.name===p;function walk(x,anc=[]){if(!x||typeof x!=='object')return;if(x.type==='CallExpression'&&x.callee.type==='MemberExpression'&&!x.callee.computed&&['setPointerCapture','releasePointerCapture'].includes(x.callee.property.name)){const method=x.callee.property.name,receiver=x.callee.object,arg=x.arguments[0],ctx=anc.at(-1),loop=anc.at(-5),try0=anc.at(-4),block=anc.at(-3),stmt=anc.at(-2);if(x.arguments.length!==1||x.loc.start.line!==x.loc.end.line)throw Error('unexpected native capture call');const vendor=member(receiver,'domElement')&&receiver.object.type==='ThisExpression'&&member(arg,'pointerId')&&id(arg.object)!==null;const prior=ctx?.left,handler=try0?.handler,cond=handler?.body?.body?.[0],test=cond?.test,prop=test?.left?.expression;const catches=handler?.body?.body?.length===1&&cond?.type==='IfStatement'&&cond.alternate===null&&test?.type==='BinaryExpression'&&test.operator==='!=='&&test.left.type==='ChainExpression'&&member(prop,'name')&&prop.optional===true&&id(prop.object)===id(handler.param)&&test.right.type==='Literal'&&test.right.value==='NotFoundError'&&cond.consequent.type==='ThrowStatement'&&id(cond.consequent.argument)===id(handler.param);const guard=method==='releasePointerCapture'&&ctx?.type==='LogicalExpression'&&ctx.operator==='&&'&&ctx.right===x&&prior?.type==='CallExpression'&&member(prior.callee,'hasPointerCapture')&&id(receiver)!==null&&id(prior.callee.object)===id(receiver)&&id(arg)!==null&&prior.arguments.length===1&&id(prior.arguments[0])===id(arg)&&stmt?.type==='ExpressionStatement'&&stmt.expression===ctx&&block?.type==='BlockStatement'&&try0?.type==='TryStatement'&&try0.block===block&&catches&&loop?.type==='ForOfStatement'&&loop.body===try0&&loop.left.type==='VariableDeclaration'&&loop.left.declarations.length===1&&id(loop.left.declarations[0].id)===id(arg);out.push([method,x.loc.start.line,x.loc.start.column+1,x.loc.end.column,vendor?'vendor':guard?'guard':'foreign']);}for(const v of Object.values(x))if(Array.isArray(v))v.forEach(z=>walk(z,[...anc,x]));else if(v&&typeof v==='object')walk(v,[...anc,x]);}walk(ast);console.log(JSON.stringify({name,rows:out}));}"""
 rows=[json.loads(x)for x in subprocess.check_output(['node','--input-type=module','-e',js,*[str(root/'raw'/q.lstrip('/'))for q in paths]],text=True).splitlines()]
 need(len(rows)==len(paths) and len({q['name']for q in rows})==len(rows),'exact parsed emitted capture source roster')
 out={}
 for row in rows:
  q='/'+pathlib.Path(row['name']).relative_to(root/'raw').as_posix();b=raw[q];m=row['rows'];family='OrbitControls'if q==vendor else'camera-input'if q==src else None
  if family is None:need(not m,'no foreign emitted native capture API expression');continue
  want=[('releasePointerCapture','vendor'),('setPointerCapture','vendor')]if family=='OrbitControls'else[('releasePointerCapture','guard')]
  need(sorted((k,owner)for k,_,_,_,owner in m)==want and all(type(line)is int and line>0 and type(lo)is int and type(hi)is int and 0<lo<hi for k,line,lo,hi,owner in m),'exact source-owned AST native capture API expression roster')
  out[q]=dict(bytes=len(b),sha256=SHA(b),rows=[r[:4]for r in m],family=family)
 need(len(out)==2,'exact complete independently parsed vendor/current source capture expressions')
 return out
def native_capture_urls(p,d,index):
 result={}
 for i in d['ids']:
  r=p['requests'][i];url=r['url'];path=urllib.parse.urlsplit(url).path
  if path not in index:continue
  v=index[path];need(r['type']=='Script'and url==p['origin']+path and i in p['bodies'] and (p['bodies'][i]['bytes'],p['bodies'][i]['sha256'])==(v['bytes'],v['sha256']) and p['responses'][i]['type']=='Script'and r['frameId']==d['frame']['id']and r['loaderId']==d['frame']['loaderId'],'native same-document exact independent compiled camera-control source response')
  need(url not in result,'one actual admitted native camera control module');result[url]=v
 need(len(result)==2 and {v['family']for v in result.values()}=={'OrbitControls','camera-input'},'complete original pinned vendor and source camera-control script owner')
 return result
def capture_stack_match(c,source_urls,overlay=False):
 lines=c['stack'].splitlines();need(len(lines)>=2 and lines[0]=='Error' and all(re.fullmatch(r'\s+at\s+.+',line)for line in lines[1:]),'actual native V8 capture API stack')
 matches=[]
 for url,path in source_urls.items():
  for line in lines[1:]:
   # Anchored V8 frame, no isolated string mention or invented query URL.
   r=(re.fullmatch(r'\s+at [^()\n]+ \('+re.escape(url)+r':(\d+):(\d+)\)',line)or re.fullmatch(r'\s+at '+re.escape(url)+r':(\d+):(\d+)',line))
   if not r:continue
   n,col=map(int,r.groups())
   for method,l,lo,hi in path['rows']:
    if method==c['method']and n==l and lo<=col<=hi:matches.append(path['family'])
 need(matches and (not overlay or ('OrbitControls'if c['method']=='setPointerCapture'else'camera-input')in matches),'exact independently parsed native vendor/source API call expression stack')
 return True
def global_capture_call(c,ev,urls):
 b,z=c['before'],c['after'];need(c['documentToken']==ev['documentToken']==b['documentToken']==z['documentToken']and c['argCount']==1,'exact global native capture call current document')
 fields=('canvas','canvasToken','context','pointerId','pointerType','gestureToken','downOrdinal')
 need(all(b[k]==z[k]for k in fields)and b['canvas']in(DOC,DESK)and type(b['canvasToken'])is int and b['canvasToken']>0 and type(b['context'])is int and b['context']>0 and type(b['pointerId'])is int and b['pointerId']>=0 and b['pointerType']in('mouse','pen','touch') and all(v['currentCanvas']is True and v['sameGesture']is True and type(v['captured'])is bool and v['captureError']is None and v['rawUnits']==units(v['raw'])and v['lease']==lease_at(ev,v['ordinal'])for v in(b,z)),'exact global native capture API query generation and source identity')
 downs=[e for e in ev['events']if e['stage']=='early'and e['trusted']is True and e['type']=='pointerdown'and e.get('pointerId')==b['pointerId']and e['ordinal']<c['ordinal']]
 need(downs and downs[-1]['id']==b['canvas'] and downs[-1]['eventToken']==b['gestureToken']and downs[-1]['ordinal']==b['downOrdinal']and all(downs[-1]['pointerCapture'][k]==b[k]for k in fields),'exact global capture call actual latest owning down generation')
 need((c['returned']is True and c['returnType']=='undefined'and 'errorName'not in c or c['returned']is False and c['errorName']=='NotFoundError'and 'returnType'not in c),'exact unmodified global native capture API return')
 if c['dispatch'] is not None:
  d=c['dispatch'];rows=[e for e in ev['events']if e['stage']=='early'and e['eventToken']==d['eventToken']]
  need(len(rows)==1 and rows[0]['ordinal']<c['ordinal'] and rows[0]['type']==d['eventType'] and rows[0]['id']==d['target'] and rows[0]['trusted']is d['trusted'] and d['trusted']is True,'exact global native capture current dispatch parent')
  v=rows[0];need(d.get('pointerId')==v.get('pointerId') and 'pointerId'in d and (d['pointerId'] is None or type(d['pointerId'])is int and d['pointerId']>=0),'exact native captured dispatch PointerEvent identity or nonpointer null')
  current,phase=d['current'],d['phase'];typ=d['eventType'];target=d['target']
  need(type(current)is str and bool(current) and type(phase)is int and phase in(1,2,3),'native dispatch current receiver and nonzero event phase')
  if typ in('pointermove','pointerup'):
   need((current=='document'and phase==3)or(current==target==b['canvas']and phase==2),'source native pointer-move/release receiver is document bubble or owned canvas target')
  elif typ in('pointerdown','pointercancel','pointerleave','gotpointercapture','lostpointercapture'):
   need(current==target==b['canvas']and phase==2,'source native canvas capture lifecycle receiver at target')
  elif typ=='blur'and target=='window':
   need(current=='window'and phase==2,'source native Window blur target retirement')
  elif typ=='visibilitychange'and target=='document':
   need((current=='document'and phase==2)or(current=='window'and phase==1),'source native document visibility at target or Window capture')
  elif typ=='pagehide'and target in('window','document'):
   need(current=='window'and phase==2,'source native pagehide Window at-target receiver, including browser legacy Document target override')
  else:
   need((current==target and phase==2)or(current in('document','window') and current!=target and phase in(1,3)),'native source control/other event current receiver is own target or root capture/bubble, never a foreign element')
  if c['method']=='setPointerCapture':need(v==downs[-1]and current==b['canvas']and phase==2,'actual native set exactly current source down')
 else:need(c['method']=='releasePointerCapture','only native release can occur outside a current dispatch')
 capture_stack_match(c,urls)
 if c['method']=='setPointerCapture':need(z['captured'] is True and (b['captured'] is False or b['pointerType']=='touch'),'actual native set establishes current pending capture')
 elif c['returned'] is True:need(z['captured'] is False,'actual native release retires pending capture')
 return True
def overlay_verify(q,snap,gs,transport,index):
 a,z=snap[q['before']],snap[q['after']];unchanged(a,z,'actual foreign physical overlay cannot append');need(drawing_view(a)==drawing_view(z),'actual foreign overlay cannot select documentary part')
 renderer=q['renderer'];need(renderer in('desk','documentary'),'exact eligible current source renderer');cam=q['camera'];g=gs[q['geometry']];canvas=DOC if renderer=='documentary'else DESK
 camera_check(cam,renderer);need(g['kind']==renderer and g['documentToken']==a['documentToken'] and g['ordinal']<a['ordinal']and g['raw']==a['raw']and g['rawUnits']==units(a['raw'])and g['writes']==a['writes']and g['lease']==a['lease']and (g['page'],g['frame'],g['loader'])==(a['page'],a['frame'],a['loader'])and g['scene']==cam['scene']and g['context']==cam['context']==a['graphics'][canvas]['context']==z['graphics'][canvas]['context'],'actual source physical overlay same independent current geometry, camera/scene/context and custody')
 hit=nearest(cam,g,*q['point']);need(hit and equal_numeric(hit,q['hit']),'independent current source-covered ray target')
 p,d,ev=doc(transport,a);e=between(a,z,transport);dn=ptr(e,q['pointer'],canvas,*q['point'],'pointerdown');need(len(dn)==1,'actual trusted source down before foreign physical overlay')
 camera_snapshot(cam,a,ev);camera_snapshot(q['afterCamera'],z,ev);stable_camera(cam,q['afterCamera']);stable_camera(cam,dn[0]['camera'])
 urls=native_capture_urls(p,d,index)
 nativeLeaveOnly=overlay_capture_proof(q,a,z,ev,e,dn[0],cam,urls)
 return overlay_owner_proof(q,a,z,ev,e,dn[0],cam,nativeLeaveOnly)
def action_verify(q,snap,gs,transport,expected,used,index):
 k=q['kind']
 if k in ('drag','touchCancel','focus','unheld'):nonaction_verify(q,snap,gs,transport);return
 if k in ('overlayRelease','overlayMove'):overlay_verify(q,snap,gs,transport,index);return
 if k=='loopForm':
  a,z=snap[q['before']],snap[q['after']];ev=between(a,z,transport);act=q['action'];selector=q['selector'];roster={'form-selected':('#flr-reg-selected',['selected','B']),'form-x':('#flr-reg-x',['x',0]),'form-y':('#flr-reg-y',['y',0]),'form-angle':('#flr-reg-angle',['angle',30]),'form-reset':('#flr-reg-reset',['reset'])}
  for theme in ('light','dark'):
   roster['visual-'+theme+'-reset']=('#flr-reg-reset',['reset']);roster['visual-'+theme+'-x0']=('#flr-reg-x',['x',0]);roster['visual-'+theme+'-turn30']=('#flr-reg-angle',['angle',30])
  need(q['name']in roster and (selector,act)==roster[q['name']],'exact planned native source form control/action')
  if act[0]in('x','y','angle','selected'):
   matches=[x for x in ev if x['type']=='change'and x['id']==selector[1:]and x['tag']=='SELECT'and x.get('selectValue')==str(act[1])and x.get('selectCurrent')is True and x['trusted']is True and x['stage']=='early']
   need(len(matches)==1,'one exact trusted native source select change')
   options=ANGLES if act[0]=='angle'else PORTS if act[0]=='selected'else OFFSETS
   need(matches[0]['selectOptions']==[dict(value='',disabled=True,selected=False),*[dict(value=str(v),disabled=False,selected=v==act[1])for v in options]],'actual source exact finite selectable options; Unknown disabled display-only')
  else:matches=[x for x in ev if x['type']=='click'and x['id']==selector[1:]and x['tag']=='BUTTON'and x['trusted']is True and x['stage']=='early']
  need(len(matches)==1 and matches[0]['raw']==a['raw']and matches[0]['writes']==a['writes']and matches[0]['lease']==a['lease'],'actual native source form and lease');bracket_write(transport,a,z,transition(state(a['raw']),act),used);return
 if k=='preview':
  a,z=snap[q['before']],snap[q['after']];g=gs[q['geometry']];c=q['camera'];control=q['control'];need(control in ('guard','head')and a['documentary']['assetMode']==z['documentary']['assetMode']=='direct'and a['documentary'][control+'Preview']!=z['documentary'][control+'Preview']and a['documentary'][('head'if control=='guard'else'guard')+'Preview']==z['documentary'][('head'if control=='guard'else'guard')+'Preview'],'exact one original authored source visual pose toggled')
  e=[v for v in between(a,z,transport)if v['type']=='click'and v['id']=='flr-doc-'+control+'-preview'and v['trusted']and v['stage']=='early'and v['tag']=='BUTTON'];need(len(e)==1,'actual trusted native original source preview control');unchanged(a,z,'original pose has no fictional write')
  need(g['kind']=='documentary'and g['asset']=='direct'and preview_key(g)==preview_key(z['documentary'])==preview_key(c)and g['documentToken']==z['documentToken']and g['ordinal']>z['ordinal']and g['scene']==c['scene']and g['context']==c['context'],'exact geometry of post-preview original source state')
  camera_snapshot(c,z,doc(transport,z)[2]);return
 if k in ('part','partPrime'):
  a,z=snap[q['before']],snap[q['after']];part=q['id'];asset=q['asset'];need(asset==a['documentary']['assetMode']==z['documentary']['assetMode']and part in parts(asset),'exact source original or installed part roster');native_part_change(a,z,part,between(a,z,transport));unchanged(a,z,'documentary part choice no fictional write')
  camera_snapshot(q['camera'],z,doc(transport,z)[2]);check_preset(q['camera'],'documentary',parts(asset)[part][1],expected);return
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
  else:need(u['documentary']['ready']is None and u['documentary']['labelHidden']is True and h['theme']!=u['theme'],'actual document held theme/part cannot render or project stale label')
  if id==DOC and not q['pendingAsset']:
   part=snap[q['name']+':held-passive-part'];need(part['documentary']['labelHidden']is True and drawing_view(part)!=drawing_view(h)and part['graphics'][id]['draws']==h['graphics'][id]['draws'],'actual held trusted source passive part selection cannot revive projected label')
  if q['pendingAsset']:need(z['documentary']['ready']is None and z['graphics'][id]['draws']==0 and not a['glbTiming']and not z['glbTiming']and snap['delayed-ready']['glbTiming'][0]['responseEnd']>res[1]['time'],'native GLB genuinely pending before restoration')
  else:
   restored=[r for r in ev['frames']if r['id']==id and r['context']==ctx and res[0]['ordinal']<r['ordinal']<z['ordinal']and r['kind']=='draw']
   need(z['graphics'][id]['draws']>h['graphics'][id]['draws']and restored and any(r['id']==id and r['context']==ctx and r['kind']=='clear'and res[0]['ordinal']<r['ordinal']<restored[-1]['ordinal']for r in ev['frames']),'actual current native restored clear and draw after genuine event')
 elif k=='viewport':
  ev=doc(transport,a)[2];id=q['canvas'];iv=[x for x in ev['interventions']if a['ordinal']<x['ordinal']<z['ordinal']and x['kind']=='nativeEventLayout']
  need(len(iv)==1 and iv[0]['canvas']==id and iv[0]['target']=='themeToggle'and any(x['eventToken']==iv[0]['eventToken']and x['trusted']and x['type']=='click'and x['id']=='themeToggle'for x in ev['events']),'native trusted source layout intervention before actual theme handler')
  unchanged(a,z,'layout never writes source')
  if q['name']in('collapsed','subpixel'):
   need(z['graphics'][id]['draws']==a['graphics'][id]['draws'],'actual native invalid backing cannot draw')
   if id==DOC:need(z['documentary']['labelHidden']is True and z['documentary']['ready']is None,'actual zero/subpixel native frame has no stale source projection')
  else:
   expect=[270,300]if q['name']=='recovered'else[242,300];need(z['graphics'][id]['backing']==expect and z['graphics'][id]['badDraws']==a['graphics'][id]['badDraws']and z['graphics'][id]['draws']>a['graphics'][id]['draws'],'actual positive fractional native backing')
 elif k=='chooserCancel':
  unchanged(a,z,'native chooser cancellation no write');need(any(x['type']=='cancel'and x['trusted']and x['id']=='flr-reg-file'and not x.get('files')for x in between(a,z,transport)),'actual native chooser cancel and empty native FileList')
 elif k=='consent':
  need(a['ledger']['modal']and not z['ledger']['modal'],'actual native modal before and after replacement');need(any(x['type']=='click'and x['trusted']and x['id']=='flr-reg-accept'for x in between(a,z,transport)),'actual trusted affirmative source consent')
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
ROLE_TAGS={'h1.pageTitle':'H1','#flr-doc-asset':'P','#flr-doc-part-info':'P','#flr-reg-reading':'OUTPUT','#flr-reg-comparison':'P','#flr-reg-selection':'P','#flr-reg-chart-note':'P','#flr-reg-authority':'STRONG','#flr-reg-status':'SPAN'}
def source_image_owner(q,selector):
 need(q['connected']is True and q['ownerDocument']is True,'actual current exact source image owner')
 if selector in ROLE_TAGS:need(q['tag']==q['rootTag']==ROLE_TAGS[selector]and(q['id']==selector[1:]if selector.startswith('#')else'pageTitle'in q['classes']),'native typed source text role')
 elif selector in ('#'+DOC,'#'+DESK):need(q['tag']=='CANVAS'and q['id']==selector[1:],'native exact source canvas')
 elif selector in ('#flr-reg-plan','#flr-reg-curve'):need(q['tag']=='svg'and q['id']==selector[1:],'native exact source SVG')
 elif selector=='.flr-io label:has(#flr-reg-file)':need(q['tag']=='LABEL','exact native file label')
 elif selector in ('img[src="/equipment/08-05/instrument-view.webp"]','img[src="/equipment/08-05/stage-view.webp"]'):need(q['tag']=='IMG'and q['photo']['owner']is True,'exact original site-authored documentary image owner')
 else:need(False,'unknown source visual owner')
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
 need(all(a[k]==b[k]for k in fields)and {k:v for k,v in g.items()if k not in('id','raw','rawUnits','ordinal','time','writes','lease')}=={k:v for k,v in h.items()if k not in('id','raw','rawUnits','ordinal','time','writes','lease')},'exact same current independent source projection and geometry across themes');need(row['detail'].get('floatingLabelBefore',None)==row['detail'].get('floatingLabelAfter',None)and other['detail'].get('floatingLabelBefore',None)==other['detail'].get('floatingLabelAfter',None),'stable paired native source label receipts')
 aa=snap[row['nativeBefore']];bb=snap[other['nativeBefore']]
 need((aa['page'],aa['loader'],aa['frame'],aa['documentToken'],aa['executionContext'])==(bb['page'],bb['loader'],bb['frame'],bb['documentToken'],bb['executionContext'])and {k:v for k,v in state(aa['raw']).items()if k!='revision'}=={k:v for k,v in state(bb['raw']).items()if k!='revision'}and aa['theme']==theme and bb['theme']==opp,'same actual source context/raw across exact other-theme model')
 return image_bytes(root,other),opp
def paired_material_support(mesh,here,there,other_theme):
 # Exact original/preserved opaque material palette, and exact authored detached mesh palette.
 name=mesh['name'];mat=mesh['material']
 palette={'29323d','353f40','4b565d','4da4aa','6c8990','76cda8','bf544b','c7ced3','cdaf5b','d6d6c8','2a353a','2c353b','35646c','556569','90d4ba','badbdb','bfcbcb','ce4435','dde1d7','e2ece6','e3b661','ebc853','ffffff','373631','647c83','9c8060','9f9586','d6ad6a','ded0b5','968b77'}
 return mat in palette and color_distance(there,matte_palette(other_theme))>=12 and color_distance(here,there)<=4
def floating_label_geometry(q,a,z,c,expected):
 before=q['floatingLabelBefore'];after=q['floatingLabelAfter']
 if c['kind']=='desk':
  need(before is None and after is None,'no foreign documentary floating label on detached tray')
  return None
 need(before==after and isinstance(before,dict),'exact native source label before/after same compositor')
 v=before;d=a['documentary'];need(d==z['documentary']and v['id']=='flr-doc-part-label'and v['tag']=='DIV'and v['owner']is True and v['parent']=='flr-doc-viewport'and v['canvas']==DOC and v['checked']is d['label'] and v['theme']==a['theme'],'exact source-owned native floating label, current selection and theme')
 point0=(expected['directPreviewAnchors'][preview_key(c)] if d['assetMode']=='direct'else expected['labelAnchors']['history'])[d['part']];X,Y,depth=project(c,point0);r=c['rect'];nx=2*(X-r['x'])/r['width']-1;ny=1-2*(Y-r['y'])/r['height']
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
def photo_verify(im,row,q,p,d,expected):
 v=q['photo'];path=row['selector'].split('"')[1];need(v['src']==p['origin']+path and v['complete']is True and v['owner']is True and v['padding'] in ('0px','0px 0px')and v['border']=='0px'and v['fit']=='fill','exact native original authored photo owner and fit')
 raw=pathlib.Path('public'+path).read_bytes();src=Image.open(io.BytesIO(raw)).convert('RGB');need(list(src.size)==[v['width'],v['height']],'exact independent source original authored image pixels')
 matches=[i for i in d['ids']if p['requests'][i]['url']==p['origin']+path and p['requests'][i]['type']=='Image'];need(len(matches)==1 and p['bodies'][matches[0]]['sha256']==p['serverBodies'][matches[0]]['sha256']==SHA(raw),'exact same-document original source photo native body')
 rect=q['rect'];clip=row['clip'];scores=[];colors=set()
 for iy in range(1,9):
  for ix in range(1,9):
   sx=rect['x']+rect['width']*ix/9;sy=rect['y']+rect['height']*iy/9;px=math.floor(sx)-clip[0];py=math.floor(sy)-clip[1];X=(clip[0]+px+.5-rect['x'])/rect['width']*src.width;Y=(clip[1]+py+.5-rect['y'])/rect['height']*src.height
   dx=max(1,src.width/rect['width']);dy=max(1,src.height/rect['height']);box=(max(0,math.floor(X-dx/2)),max(0,math.floor(Y-dy/2)),min(src.width,math.ceil(X+dx/2)),min(src.height,math.ceil(Y+dy/2)));pts=list(src.crop(box).getdata());need(pts,'exact positive source projected photo footprint');avg=tuple(sum(v[k]for v in pts)/len(pts)for k in range(3));pixel=im.getpixel((px,py));scores.append(all(min(v[k]for v in pts)-5<=pixel[k]<=max(v[k]for v in pts)+5 for k in range(3))and color_distance(pixel,avg)<=20);colors.add(tuple(round(x/16)for x in avg))
 need(sum(scores)>=52 and len(colors)>=8,'actual distributed original authored photo source pixels, no flat substitute')
 return True
def narrow_stage_matte(im,row,a,c,g,other,other_theme,expected):
 # The native 390 stage preset fills nearly the entire source view. The
 # independently predicted reciprocal background, not a universal 2% raster
 # fraction, establishes the actual visible matte for this exact view.
 theme=a['theme'];need(row['name']==theme+'-direct-stage'and a['client'][0]==375 and c['kind']=='documentary'and c['asset']=='direct'and c['rendererCanvas']==DOC and c['rect']['width']==325 and c['rect']['height']==340 and im.size==other.size==(325,341),'exact current narrow direct-stage source preset only')
 check_preset(c,'documentary','stage',expected);clip=row['clip'];need(geometry_asset(g)=='direct'and g['scene']==c['scene']and g['context']==c['context'],'exact current direct source scene for narrow reciprocal matte')
 W,H=im.size;xs=(4,8,16,24,32,W-33,W-25,W-17,W-9,W-5);ys=(4,8,16,24,32,H-33,H-25,H-17,H-9,H-5);miss=[]
 for X in xs:
  for Y in ys:
   if nearest(c,g,X+clip[0]+.5,Y+clip[1]+.5)is not None:continue
   miss.append((X,Y));need(color_distance(im.getpixel((X,Y)),matte_palette(theme))<=4 and color_distance(other.getpixel((X,Y)),matte_palette(other_theme))<=4,'native both-theme matte at exact independently predicted direct-stage reciprocal background')
 need(len(miss)>=8 and any(y< H/2 for x,y in miss)and any(y>H/2 for x,y in miss)and all(x>W/2 for x,y in miss),'nontrivial independent narrow stage upper/lower right reciprocal background roster')
 return True
def image_verify(root,row,snap,transport,expected,geometry=None,geometryBefore=None,pair=None,pairGeometry=None):
 im=image_bytes(root,row);a,z=snap[row['nativeBefore']],snap[row['nativeAfter']];unchanged(a,z,'actual captured image no source write')
 need(a['page']==z['page']==row['page']and a['loader']==z['loader']and a['frame']==z['frame']and a['documentToken']==z['documentToken']and a['executionContext']==z['executionContext']and a['theme']==z['theme'] and a['ordinal']<z['ordinal'] and a['scroll']==z['scroll'] and row['originalScroll']==row['restoredScroll'],'current actual compositor document/theme and restored source scroll')
 p,d,ev=doc(transport,a)
 k=row['kind'];q=row.get('detail',{});theme=a['theme']
 if k!='table':
  source_image_owner(q,row['selector']);
  r=q['rect'];need(q['theme']==theme and row['clip']==[max(0,math.floor(r['x'])),max(0,math.floor(r['y'])),math.ceil(r['x']+r['width']),math.ceil(r['y']+r['height'])],'exact native source owner crop enclosure')
 else:
  r=row['actual'];need(r['ownerTag']=='DIV'and 'flr-scroll'in r['ownerClass'].split()and r['ownerConnected']is True and r['ownerTable']=='flr-reg-record-table'and r['documentOwner']is True,'exact actual record table scroll owner')
  x,y,w,h=r['rect'];rx,ry,rw,rh=r['rowRect'];need(row['clip'][0]==max(0,math.floor(x))and row['clip'][1]==math.floor(ry)and row['clip'][2]<=math.ceil(x+w)and row['clip'][3]==math.ceil(ry+rh),'actual table tile exact owner crop enclosure')
 if k=='webgl':
  c=q['camera'];cb=q['cameraBefore'];kind=c['kind'];id=c['rendererCanvas'];camera_check(c,kind);camera_snapshot(cb,a,ev);camera_snapshot(c,z,ev);stable_camera(cb,c)
  need(not any(x['id']==id and a['ordinal']<x['ordinal']<z['ordinal']for x in ev['frames'])and cb['renderOrdinal']==c['renderOrdinal'],'static native screenshot no source draw or clear between pre/post source camera/snapshot')
  need(geometry is not None and geometryBefore is not None and geometry['id']==q['geometry']and geometryBefore['id']==q['geometryBefore']and geometry['id']!=geometryBefore['id']and {k:v for k,v in geometry.items()if k not in('id','ordinal','time')}=={k:v for k,v in geometryBefore.items()if k not in('id','ordinal','time')}and geometry['raw']==a['raw']==z['raw'] and geometryBefore['ordinal']<a['ordinal']<geometry['ordinal']<z['ordinal'] and all(g['documentToken']==a['documentToken']and g['rawUnits']==units(a['raw'])and g['writes']==a['writes']and g['lease']==a['lease']for g in (geometry,geometryBefore)),'exact current pre/post native screenshot geometry source ordinal/identity/raw')
  need(c['context']==a['graphics'][id]['context']==z['graphics'][id]['context'],'actual source image same owned native context')
  ev=doc(transport,a)[2];frames=[x for x in ev['frames']if x['id']==id and x['kind']=='clear'and x['ordinal']<=z['ordinal']];need(frames and frames[-1]['context']==c['context']and equal_numeric(frames[-1]['color'],expected['matte'][theme],2e-7),'actual image latest native source clear/matte');draws=[x for x in ev['frames']if x['id']==id and x['kind']=='draw'and frames[-1]['ordinal']<x['ordinal']<=z['ordinal']];need(draws and draws[-1]['ordinal']==c['renderOrdinal']and draws[-1]['context']==c['context']and draws[-1]['bound']['scene']==c['scene']and draws[-1]['bound']['camera']==c['camera']and equal_numeric(draws[-1]['bound']['matrix'],c['matrix'])and equal_numeric(draws[-1]['bound']['projection'],c['projection'])and draws[-1]['actual']==c['backing']and draws[-1]['raw']==a['raw']and draws[-1]['writes']==a['writes']and draws[-1]['lease']==a['lease']and current_frame_rect(draws[-1],c),'exact latest source-owned native draw/current scene camera context viewport backing raw and lease')
  palette=matte_palette(theme);pixels=im.getdata();matte=sum(max(abs(x-y)for x,y in zip(s,palette))<=4 for s in pixels);distinct=len({s for s in pixels});need(distinct>40,'actual visible nonflat source model raster')
  other,other_theme=exact_pair_image(root,row,pair,geometry,pairGeometry,snap)
  if matte<.02*im.width*im.height:narrow_stage_matte(im,row,a,c,geometry,other,other_theme,expected)
  need(geometry is not None and geometry['scene']==c['scene']and geometry['context']==c['context'],'actual image same independently verified source scene')
  if kind=='desk':
   texture_roster(geometry,expected);texture_roster(geometryBefore,expected)
   tex=[m['texture']for m in geometry['meshes']if m.get('texture')is not None];need(len(tex)==19 and len({t['texture']for t in tex})==19 and len({t['call']['ordinal']for t in tex})==19,'exact unique source mesh texture and actual text call roster')
   cs=read(pathlib.Path(root).parent/'scan.json');site=next(x for x in cs if x['phase']=='trayLabel');need(any(p['requests'][i]['url']==p['origin']+site['file']and p['requests'][i]['type']=='Script'and p['bodies'][i]['sha256']==site['sha256']for i in d['ids']),'actual tray label painter exact same observed compiled document module body')
   for t in tex:
    call=t['call'];need(call['documentToken']==a['documentToken'] and type(call['ordinal'])is int and 0<call['ordinal']<a['ordinal']and type(call['time'])in(int,float)and math.isfinite(call['time'])and call['time']<=a['time'],'actual source texture current document and pre-image chronology');source_stack(call['stack'],cs,'trayLabel','desk',p['origin'])
   if row['name'].endswith('-cards')and a['client'][0]>=1000:need(texture_projected(im,row['clip'],c,geometry,expected),'actual projected full desktop source label texture roster')
  elif c['asset']=='history'and row['name'].endswith('-console'):need(history_texture_projected(im,row['clip'],c,geometry,expected),'actual original historical bitmap projection')

  distributed={};background=0;bgood=0;clip=row['clip'];overlay=None;near=[];label=floating_label_check(root,row,q,a,z,c,expected);covered=0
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
    if paired_material_support(mesh,p,other.getpixel((X,Y)),other_theme):
     a1,a2=distributed[group];distributed[group]=(a1,a2+1)
  need(sufficient(),'distributed actual model interior and exterior matte support across projected source geometry')
 elif k=='photo':
  photo_verify(im,row,q,p,d,expected)
 elif k=='file':
  need(q['input']['id']=='flr-reg-file'and q['input']['type']=='file'and q['input']['tag']=='INPUT'and contains([q['rect'][k]for k in ('x','y','width','height')],q['input']['rect'],1),'actual complete native contained chooser image')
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
  marker=[name for name,tokens in [('documentary',('legacy visual poses can be previewed.','Original metric GLB loaded')),('desk',('Fictional transverse registration base','Selected geometric difference')),('state',('Saved fictional registration revision','ficontec-fictional-registration-report-')),('vendor',('THREE.GLTFLoader:','is missing URI and bufferView'))]if all(t in text for t in tokens)]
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
PRIOR_RUN=53082233138
PRIOR_HEAD='591da439b0d58a830bf4bba348cc8c4db9c72674'
PRIOR_BRANCH='equipment/qa-08-05-ficontec-first-76d1b1'
PRIOR_MARK={'prior':'exact failed history','run':PRIOR_RUN}
def prior_history(root,current):
 # Exact terminal first natural failure and its immutable strict raw build;
 # independently bind prior source V2 and current source V4 rather than
 # replacing past compiled bytes with the new source's publication.
 root=pathlib.Path(root);current=pathlib.Path(current)
 need({q.name for q in root.iterdir()}=={'run.json','jobs.json','artifacts.json','strict.zip'},'exact retained prior root inventory')
 r=read(root/'run.json');need(r['id']==PRIOR_RUN and r['head_sha']==PRIOR_HEAD and r['head_branch']==PRIOR_BRANCH and r['event']=='push'and r['status']=='completed'and r['conclusion']=='failure'and r['run_attempt']==1,'exact prior first natural official failed run')
 jobs=read(root/'jobs.json');rows=jobs['jobs'];need(jobs['total_count']==len(rows)==14 and len({q['id']for q in rows})==14 and all(q['run_id']==PRIOR_RUN and q['run_attempt']==1 and q['head_sha']==PRIOR_HEAD and q['head_branch']==PRIOR_BRANCH for q in rows),'exact prior job owner and identities')
 normalized=sorted([dict(id=q['id'],name=q['name'],status=q['status'],conclusion=q['conclusion'],steps=[{k:s[k]for k in ('name','status','conclusion')}for s in q['steps']])for q in rows],key=lambda q:q['name'])
 need(SHA(json.dumps(normalized,sort_keys=True,separators=(',',':')).encode())=='d0304d80810afa5745303f51a003df070246f8b580bb794ae06015703769850c','exact prior fourteen terminal job/step statuses and ids, twelve green capture/one failed capture/strict failed')
 artifacts=read(root/'artifacts.json');rows=artifacts['artifacts'];need(artifacts['total_count']==len(rows)==14 and len({q['id']for q in rows})==14,'exact prior artifact roster')
 normalized=sorted([{k:q[k]for k in ('id','name','size_in_bytes','digest')}for q in rows],key=lambda q:q['name'])
 need(SHA(json.dumps(normalized,sort_keys=True,separators=(',',':')).encode())=='7af84f4ba479a969a11638dcd3e3fea22dc873d4d28acb833e190936469dddfe','exact historical fourteen artifact native ids, sizes, and SHA256 digests')
 b=(root/'strict.zip').read_bytes();need(len(b)==1394792 and SHA(b)=='3e251fdca509d73a673d76bfe25a90fbbe9c8c1d9bbfba903dbf4110db52774b','exact old failed strict artifact bytes') # replaced below by literal exact digest
 with zipfile.ZipFile(io.BytesIO(b))as z:
  names=z.namelist();need(len(names)==len(set(names))==34 and z.testzip()is None and all(not n.startswith('/')and '..'not in pathlib.PurePosixPath(n).parts for n in names),'exact official prior raw strict archive CRC and safe unique members')
  olddigests={'source-pins.json':'2cb0f7afb38e9bb8f547e144090beacb07842441634b9acc5854a9766f22ead0','lineage.json':'7245ee172d9a104836512549a34e16cf2310c2667ea87c8754d6c7226ad62df8','graph.json':'212f729a9c85d98aa3f3c7114b6b05ec86170c2b1147eb1d846754c047d7073f','built-index.json':'b76b90fd189486714006d26fcb9cf88cbc2b1ae1d37c01629e131b74fe310b8e','scan.json':'94007c922716364d3838f3aff412d77df29986d388574778372e90457cffe7ac','minifier-fixture.json':'8c61fac023b4da675a7723e297cfab73b92be2dddccb8bbe129c37ad25a35ea8','expected24.json':'20764afa9b85271d643660ccd85f9691870ad844d3760d156016a0070d2790c2'}
  need(all(SHA(z.read(n))==h for n,h in olddigests.items())and z.read('union.json')==b'','exact prior source pins, historical build/AST/canonical bytes and failed empty union')
  line=json.loads(z.read('lineage.json'));need(line['base']==BASE and line['baseTree']==BASE_TREE and line['sourceCommit']==SOURCE_V2 and line['sourceTree']==SOURCE_V2_TREE and line['qa']==PRIOR_HEAD and line['qaTree']=='3e230d6c0e46647670fe31df6721a62d8b75033a','exact independently retained historical source and QA lineage')
  old={q['path']:q for q in json.loads(z.read('source-pins.json'))};now={q['path']:q for q in read(current/'source-pins.json')};need(len(old)==len(now)==78 and set(old)==set(now) and {k for k in old if old[k]!=now[k]}=={'docs/equipment-development/08-05-source-review.md','src/pages/simulations/equipment/08-05/review.astro','tests/equipment-08-05-review-geometry.test.mjs'} and all(old[k]['mainGit']==now[k]['mainGit']and old[k]['mode']==now[k]['mode']for k in old),'only exact separately approved typography/layout source correction paths differ from old source')
  need((current/'expected24.json').read_bytes()==z.read('expected24.json'),'unchanged exact independent original geometry/fictional mathematical oracle following text/style source correction')
  graph=json.loads(z.read('compiled/route-graph.json'));need(graph==json.loads(z.read('graph.json')),'prior independently rebuilt exact original emitted graph, never current source substituted')
  raw=json.loads(z.read('compiled/raw-manifest.json'));need(raw and all((len(z.read('compiled/'+v['raw'])),SHA(z.read('compiled/'+v['raw'])))==(v['bytes'],v['sha256'])==(graph['files'][v['file']]['bytes'],graph['files'][v['file']]['sha256'])for v in raw),'exact prior raw published HTML and all emitted script bytes from original failed strict run')
 return dict(PRIOR_MARK)
PRIOR2_RUN=53085806846
PRIOR2_HEAD='4c0a5f841d3f1125c7399f5e1ccbb66578c68ee5'
PRIOR2_TREE='7576b292a9e595b50c22087dc568a8d7a2bcae72'
PRIOR2_BRANCH='equipment/qa-08-05-ficontec-second-76d1b1'
PRIOR2_MARK={'prior2':'exact failed history','run':PRIOR2_RUN}
def prior2_history(root,current):
 # The second natural actual had thirteen successful captures and a
 # separately failed strict aggregate. Its exact native evidence is
 # immutable, not replaced by a correction or new proof.
 root=pathlib.Path(root);current=pathlib.Path(current)
 need({q.name for q in root.iterdir()}=={'run.json','jobs.json','artifacts.json','strict.zip'},'exact retained second prior root inventory')
 r=read(root/'run.json');need(r['id']==PRIOR2_RUN and r['head_sha']==PRIOR2_HEAD and r['head_branch']==PRIOR2_BRANCH and r['event']=='push'and r['status']=='completed'and r['conclusion']=='failure'and r['run_attempt']==1,'exact second natural official failed run')
 jobs=read(root/'jobs.json');rows=jobs['jobs'];need(jobs['total_count']==len(rows)==14 and len({q['id']for q in rows})==14 and all(q['run_id']==PRIOR2_RUN and q['run_attempt']==1 and q['head_sha']==PRIOR2_HEAD and q['head_branch']==PRIOR2_BRANCH for q in rows),'exact second prior job owner and identity')
 normalized=sorted([dict(id=q['id'],name=q['name'],status=q['status'],conclusion=q['conclusion'],steps=[{k:s[k]for k in ('name','status','conclusion')}for s in q['steps']])for q in rows],key=lambda q:q['name'])
 need(SHA(json.dumps(normalized,sort_keys=True,separators=(',',':')).encode())=='a84feef97d7f1aba3b7dcf05f4acb38cb0aeb16d84c428b4fdcf882fb5c3ae05','exact second fourteen terminal job/step statuses and ids, thirteen capture greens and strict failed')
 artifacts=read(root/'artifacts.json');rows=artifacts['artifacts'];need(artifacts['total_count']==len(rows)==14 and len({q['id']for q in rows})==14,'exact second prior artifact roster')
 normalized=sorted([{k:q[k]for k in ('id','name','size_in_bytes','digest')}for q in rows],key=lambda q:q['name'])
 need(SHA(json.dumps(normalized,sort_keys=True,separators=(',',':')).encode())=='5e968a2cf01176d88ce1ce0bafa8935ff9dde2c8c3c6734827de08aceea7a9d8','exact second historical fourteen artifact native ids, sizes, and SHA256 digests')
 b=(root/'strict.zip').read_bytes();need(len(b)==2739234 and SHA(b)=='0963760b30b613b8633a1f33898c46ba6b465214e6843e6c13dc7ac8c80317fa','exact second failed strict artifact bytes')
 with zipfile.ZipFile(io.BytesIO(b))as z:
  names=z.namelist();need(len(names)==len(set(names))==38 and z.testzip()is None and all(not n.startswith('/')and '..'not in pathlib.PurePosixPath(n).parts for n in names),'exact official second raw strict archive CRC and safe unique members')
  olddigests={"source-pins.json":"c3e9c92da5d2a0c7db0e85643560a1924f467c6a46d8052c68c414e63f6cf540","lineage.json":"4fb1e7e8079d2153d33f07b163e4ca8d38a6023684d7d1a290392ce3c04cb210","graph.json":"02f87f63dd15ac2babd950968076214f480bdc7cb1056f7db65582a0d5231d62","built-index.json":"0a7248cdd17599de36dcf13641a16de5ebb0e9c4d4007752f54cb66ecf194ddb","scan.json":"94007c922716364d3838f3aff412d77df29986d388574778372e90457cffe7ac","minifier-fixture.json":"8c61fac023b4da675a7723e297cfab73b92be2dddccb8bbe129c37ad25a35ea8","expected24.json":"20764afa9b85271d643660ccd85f9691870ad844d3760d156016a0070d2790c2","prior/strict.zip":"3e251fdca509d73a673d76bfe25a90fbbe9c8c1d9bbfba903dbf4110db52774b","prior/run.json":"604c71865eb296679bca3285f76c60bfd88d97db9768dd815c50624d549e19cf","prior/jobs.json":"bd5363f7ac447f649fecaedae2e945d01d5a8bfe5825ad6f5b3e6603076ca81a","prior/artifacts.json":"e871a6e53924a48c62303f0a9365b6a214b1f428f8efa37b42a380e997be9d7b"}
  need(all(SHA(z.read(n))==h for n,h in olddigests.items())and z.read('union.json')==b'','exact second source pins, historical build/AST/canonical bytes, embedded original failed first history, and failed empty union')
  line=json.loads(z.read('lineage.json'));need(line['base']==BASE and line['baseTree']==BASE_TREE and line['sourceCommit']==SOURCE_COMMIT and line['sourceTree']==SOURCE_TREE and line['sourceV2Commit']==SOURCE_V2 and line['sourceV2Tree']==SOURCE_V2_TREE and line['sourceV3Commit']==SOURCE_V3 and line['sourceV3Tree']==SOURCE_V3_TREE and line['qa']==PRIOR2_HEAD and line['qaTree']==PRIOR2_TREE,'exact independent retained second source and QA lineage')
  nested=z.read('prior/strict.zip');need(len(nested)==1394792 and SHA(nested)=='3e251fdca509d73a673d76bfe25a90fbbe9c8c1d9bbfba903dbf4110db52774b','exact preserved nested first official RED within second RED')
  with zipfile.ZipFile(io.BytesIO(nested))as old:need(len(old.namelist())==len(set(old.namelist()))==34 and old.testzip()is None and old.read('union.json')==b'','exact nested original first failed archive, never replaced')
  need(all((current/n).read_bytes()==z.read(n)for n in ('source-pins.json','graph.json','built-index.json','scan.json','minifier-fixture.json','expected24.json')),'second source V4 unchanged exact independent source pins, compiled graph, AST and geometry oracle in third QA-only revision')
  graph=json.loads(z.read('compiled/route-graph.json'));need(graph==json.loads(z.read('graph.json')),'second independently rebuilt original emitted graph, never current substituted')
  raw=json.loads(z.read('compiled/raw-manifest.json'));need(raw and raw==read(current/'compiled'/'raw-manifest.json')and all((len(z.read('compiled/'+v['raw'])),SHA(z.read('compiled/'+v['raw'])))==(v['bytes'],v['sha256'])==(graph['files'][v['file']]['bytes'],graph['files'][v['file']]['sha256'])and (current/'compiled'/v['raw']).read_bytes()==z.read('compiled/'+v['raw'])for v in raw),'exact second raw published HTML and all emitted script bytes unchanged from independently rebuilt current source')
 return dict(PRIOR2_MARK)

def verify(root,case,revision,independent):
 need(prior_history(root/'prior',root)==read(root/'prior-verified.json')==PRIOR_MARK,'exact independent historical failed prior receipt on each actual capture');need(prior2_history(root/'prior2',root)==read(root/'prior2-verified.json')==PRIOR2_MARK,'exact independent second historical failed prior receipt on each actual capture');b=root/'browser';need(not any((b/x).exists()for x in ('failure-cleanup.json','pause-timeout.json','terminal-timeout.json')),'failed or timeout native partial evidence cannot assert successful aggregate');status=read(b/'status.json');need(status=={'case':case,'revision':revision,'error':None,'pageerrors':[]},'official native case producer status')
 expected=read(independent/'expected24.json');need((root/'expected24.json').read_bytes()==(independent/'expected24.json').read_bytes()==(root/'expected22.json').read_bytes(),'actual independent dual Node geometry and canonical oracle')
 src=expected['source'];need({k:v for k,v in src.items()if k!='embedded'}=={'three':'182','modelBytes':490040,'modelSha':'9977e0a4d69bca4f1f69af406b7cef5cadd97e28d398c5206ef8ecd57b898402','historyBytes':153355,'historySha':'b96bbb59a0a6c972b48b29ea50a881b239360e02e402630d836715b39a3e731f','historyRawSha':'20de89cd739d4ee8b5feef49b255c63255c8f4c21b5210d4a8c60562f7ab9086'},'exact original and installed historical donor')
 emb=src['embedded'];need(len(emb)==2 and {x['bytes']:x['sha256']for x in emb}==EMBEDDED,'exact original dual embedded display images')
 for x in emb:
  png=base64.b64decode(x['base64'],validate=True);need(x['mime']=='image/png'and len(png)==x['bytes']and SHA(png)==x['sha256']and x['dimensions']==([740,226]if x['owner']=='64'else[740,230]if x['owner']=='66'else[])and x['path']==[0,0,int(x['owner'])],'exact original screen bytes/dimensions/owner')
 combos={(x,y,a,id)for x in OFFSETS for y in OFFSETS for a in ANGLES for id in PORTS};seen=set()
 for row in expected['fixtures']:
  v=state(row['raw']);key=tuple(v[k]for k in ('x','y','angle','selected'));need(key not in seen,'unique canonical configuration');seen.add(key);body=row['reportJSON'];need(row['reportDigest']==SHA(body.encode())and equal_numeric(json.loads(body),report(v),eps=1e-10),'exact independent canonical fictional geometry report');chart_fixture(v,row['chart'])
 need(len(expected['fixtures'])==225 and seen==combos,'complete independent225 fictional configurations')
 build=read(independent/'built-index.json');sites=read(independent/'scan.json');need(read(root/'built-index.json')==build and read(root/'graph.json')==read(independent/'graph.json')and read(root/'scan.json')==sites,'independent standard rebuilt exact emitted route/AST closure and compiled source sites')
 site_roster={'desk-blob','desk-ray','desk-render','desk-trayLabel','desk-write','documentary-ray','documentary-render','vendor-embeddedBlob'}
 need(len(sites)==8 and {q['kind']+'-'+q['phase']for q in sites}==site_roster,'exact eight native source sites')
 need(read(root/'compiled'/'route-graph.json')==read(root/'graph.json') and read(independent/'compiled'/'route-graph.json')==read(independent/'graph.json'),'same raw retained and independently parsed exact route graph');compiled_receipt(root,independent,sites)
 minifier=read(root/'minifier-fixture.json');need(minifier==read(independent/'minifier-fixture.json')and minifier['version']=='0.25.12'and [(x['type'],x['raw'],x['decoded'])for x in minifier['rows']]==[('UnaryExpression','!0',True),('UnaryExpression','!1',False)]and [(r['file'],r['classes'])for r in minifier['markerMinified']]==[('review-client.mjs',['documentary']),('registration-rig.mjs',['desk']),('registration-client.mjs',['state']),('GLTFLoader.js',['vendor'])] and all(type(r['bytes'])is int and r['bytes']>0 and re.fullmatch(r'[0-9a-f]{64}',r['sha256'])for r in minifier['markerMinified']) and minifier['combinedClasses']==['documentary','desk','state','vendor'] and {q for r in minifier['markerMinified']for q in r['sites']}==site_roster,'exact independent minifier source identities')
 wrapper='('+pathlib.Path(__file__).with_name('runtime.js').read_text()+')('+json.dumps(dict(key=KEY,seed=None,seedEnabled=False,seedId='fixture'),separators=(',',':'))+')'
 need(minifier['runtimeWrapperSha']==SHA(wrapper.encode()),'exact parsed native injection wrapper')
 sourcepins=read(root/'source-pins.json');need(sourcepins==read(pathlib.Path(__file__).with_name('source-pins.json'))==read(independent/'source-pins.json')and len(sourcepins)==78,'exact source pin roster retained');pins={q['path']:q for q in sourcepins}
 for p,q in pins.items():
  raw=pathlib.Path(p).read_bytes();need(len(raw)==q['bytes']and SHA(raw)==q['sha256']and hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==q['git'],'independent raw source pin '+p)
 lineage=read(root/'lineage.json');need(lineage==read(independent/'lineage.json')and lineage['base']==BASE and lineage['baseTree']==BASE_TREE and lineage['sourceTree']==SOURCE_TREE and lineage['qa']==revision and lineage['sourceCommit']==SOURCE_COMMIT and lineage['sourceV2Commit']==SOURCE_V2 and lineage['sourceV2Tree']==SOURCE_V2_TREE and lineage['sourceV3Commit']==SOURCE_V3 and lineage['sourceV3Tree']==SOURCE_V3_TREE and lineage['prior2Run']==PRIOR2_RUN and lineage['prior2QA']==PRIOR2_HEAD and lineage['prior2QATree']==PRIOR2_TREE,'exact approved direct-source and third natural isolated QA lineage')
 natural=read(root/'first-natural-event.json');need(natural=={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':revision,'ref':BRANCH}and natural['created']is True and natural['forced']is False and natural['deleted']is False,'exact first natural branch event')
 for version in ('22','24'):
  tap=(root/('source'+version+'.tap')).read_text();need(re.search(r'^# tests 69$',tap,re.M)and re.search(r'^# pass 69$',tap,re.M)and re.search(r'^# fail 0$',tap,re.M)and re.search(r'^# cancelled 0$',tap,re.M)and re.search(r'^# skipped 0$',tap,re.M),'exact dual source69 TAP')
  orig=(root/('original'+version+'.tap')).read_text();need(re.search(r'^# pass 11$',orig,re.M)and re.search(r'^# fail 0$',orig,re.M),'original exact model/drawing source tests')
 index=capture_site_index(str(independent/'compiled'));transport=read(b/'transport.json');count=transport_check(transport,build,sites,case,expected['matte'],pins,index)
 ss=read(b/'snapshots.json');snap={q['name']:q for q in ss};need(len(ss)==len(snap)>0,'actual unique source snapshots')
 native_history(transport,ss)
 for s in ss:
  verify_snap(s,case,transport);ev=doc(transport,s)[2]
  for id,d in s['graphics'].items():
   frames=[q for q in ev['frames']if q['id']==id and q['ordinal']<s['ordinal']]
   need(d.get('draws',0)==sum(q['kind']=='draw'for q in frames)and d.get('clears',0)==sum(q['kind']=='clear'for q in frames)and d.get('badDraws',0)==0,'exact source snapshot native draw-prefix receipt')
   if frames:need(all(q['context']==d['context']for q in frames),'actual same claimed native context')
 gs=read(b/'geometry.json');need([q['id']for q in gs]==list(range(len(gs))),'unique actual geometry identity')
 capture_external_ordinals(transport,ss,gs)
 textureHistory={}
 for g in gs:
  geom_check(g,expected);p,d,ev=doc(transport,g)
  need(type(g['ordinal'])is int and g['ordinal']>0 and g['ordinal']<d['terminal']['ordinal']and g['rawUnits']==units(g['raw'])and g['writes']==sum(w['ordinal']<g['ordinal']for w in ev['writes'])and g['lease']==lease_at(ev,g['ordinal']),'exact current native geometry document ordinal/raw/write/lease')
  bound=[x for x in ev['bindEvents']if x['kind']==g['kind']and x['ordinal']<g['ordinal']];need(bound and bound[-1]['scene']==g['scene']and bound[-1]['context']==g['context'],'current exact native geometry scene/context binding')
  if g['kind']=='desk':
   texture_roster(g,expected,textureHistory)
   site=next(x for x in sites if x['phase']=='trayLabel');need(any(p['requests'][i]['url']==p['origin']+site['file']and p['requests'][i]['type']=='Script'and p['bodies'][i]['sha256']==site['sha256']for i in d['ids']),'native source texture owner observed in same exact document')
   for mesh in g['meshes']:
    if mesh.get('texture'):
     call=mesh['texture']['call'];source_stack(call['stack'],sites,'trayLabel','desk',p['origin'])

 rays=read(b/'rays.json');actions=read(b/'actions.json');used=set();hits_used=set()
 for q in rays:native_ray_verify(q,snap,gs,transport,expected,used,hits_used)
 for q in actions:action_verify(q,snap,gs,transport,expected,used,index)
 files=read(b/'files.json');downloads=read(b/'downloads.json')
 for q in files:
  a,z=snap[q['before']],snap[q['after']];raw=(b/q['file']).read_bytes();need(q['actualChooser']is True and pathlib.Path(q['sourcePath']).name==q['name'] and q['name']==q['file'] and (len(raw),SHA(raw))==(q['bytes'],q['sha256']),'exact user-authorized test file bytes')
  e=between(a,z,transport);selected=[x for x in e if x['type']=='change'and x['id']=='flr-reg-file'and x['trusted']and len(x.get('files',[]))==1];need(len(selected)==1,'exact native file selection')
  f=selected[0]['files'][0];need(f['name']==q['name']and f['size']==len(raw)and abs(f['lastModified']-q['mtimeNs']/1e6)<=2,'exact native selected file identity/bytes');unchanged(a,z,'file selection itself cannot write')
  ev=doc(transport,a)[2];reads=[x for x in ev['fileReads']if selected[0]['ordinal']<x['ordinal']<z['ordinal']and x['name']==q['name']];need(len(reads)==1 and reads[0]['documentToken']==a['documentToken']and reads[0]['size']==len(raw)and reads[0]['lastModified']==f['lastModified']and selected[0]['ordinal']<reads[0]['ordinal']<reads[0]['resolvedOrdinal']<z['ordinal']and base64.b64decode(reads[0]['base64'],validate=True)==raw and reads[0]['raw']==reads[0]['resolvedRaw']==a['raw']and reads[0]['writes']==reads[0]['resolvedWrites']==a['writes']and reads[0]['lease']==reads[0]['resolvedLease']==a['lease']==lease_at(ev,reads[0]['ordinal'])==lease_at(ev,reads[0]['resolvedOrdinal']) and reads[0]['units']==reads[0]['resolvedUnits']==units(a['raw']),'actual native File read exact bytes and current lease')
  need(any(x['type']=='click'and x['trusted']and x['id']=='flr-reg-file'and x['ordinal']<selected[0]['ordinal']for x in e),'actual native file chooser click before selection')
  if q['name']=='valid-import.json':
   x=next(y for y in actions if y['kind']=='consent');before,after=snap[x['before']],snap[x['after']];need(z['ordinal']<=before['ordinal']and before['raw']==a['raw'],'exact current offered file linked to affirmative modal')
   s=state(raw.decode());s['revision']=state(before['raw'])['revision']+1;bracket_write(transport,before,after,s,used)
   ev=doc(transport,a)[2];modals=[x for x in ev['modals']if reads[0]['resolvedOrdinal']<x['ordinal']<after['ordinal']];need([x['method']for x in modals]==['showModal','close']and modals[0]['before']is False and modals[0]['after']is True and modals[1]['before']is True and modals[1]['after']is False and all(x['id']=='flr-reg-consent'and x['documentToken']==a['documentToken']and x['raw']==a['raw']and x['writes']==a['writes']and x['lease']==a['lease']for x in modals)and modals[0]['afterOrdinal']<before['ordinal']<modals[1]['ordinal']and all(lease_at(ev,x['ordinal'])==a['lease']for x in modals),'actual exact selected file opens current modal then native consent closes')
   need(not any(x['id']=='flr-reg-file'and x['type']in('change','cancel')and x['trusted']and selected[0]['ordinal']<x['ordinal']<after['ordinal']for x in ev['events']),'no later selection/cancellation invalidates current offered file')
  elif q['name'].startswith('bad-'):need(not z['ledger']['modal']and 'Import refused:'in z['ledger']['status'],'actual malformed file refusal')
 for q in downloads:
  a,z=snap[q['before']],snap[q['after']];unchanged(a,z,'native export cannot write')
  raw=(b/q['file']).read_bytes();need((len(raw),SHA(raw))==(q['bytes'],q['sha256']),'exact downloaded native file bytes')
  sel=q['selector'];kind='desk';v=state(a['raw'])
  if sel=='#flr-reg-save':need(raw==canonical(v).encode(),'exact canonical native state export');filename='ficontec-fictional-registration-'+str(v['revision'])+'.json'
  else:
   need(sel=='#flr-reg-report'and raw.endswith(b'\n')and equal_numeric(json.loads(raw),report(v)),'independent native neutral report');filename='ficontec-fictional-registration-report-'+str(v['revision'])+'.json'
  need(q['suggested']==filename,'exact native suggested filename')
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
  need(rn=={'doc-head','doc-console','doc-passive','desk-passive','history-left','history-passive',*['desk-'+k for k in ('x-minus','x-plus','y-minus','y-plus','angle-minus','angle-plus','reset','A','B','C')]}and ak=={'preview':6,'loopForm':5,'partPrime':2,'part':38}and {x['name']for x in actions if x['kind']=='loopForm'}=={'form-selected','form-x','form-y','form-angle','form-reset'}and [x['id']for x in actions if x['kind']in('partPrime','part')]==['29',*DIRECT_PARTS,'163',*HISTORY_PARTS]and len(downloads)==2,'complete original/installed part and all ten physical source key roster')
 elif case=='pointer':need(rn=={*['pointer-desk-'+x for x in('mouse','pen','touch')],*['pointer-doc-'+x for x in('mouse','pen','touch')],'touch-recovery',*['overlay-recovery-'+r+'-'+x for r in('desk','documentary')for x in('mouse','pen','touch')]}and ak=={'preview':1,'drag':1,'touchCancel':1,'unheld':2,'overlayRelease':6,'overlayMove':6} and {q['name']for q in actions if q['kind']in('overlayRelease','overlayMove')}=={'overlay-'+r+'-'+m+'-'+x for r in('desk','documentary')for m in('release','move')for x in('mouse','pen','touch')},'complete native pointer/physical overlay roster')
 elif case=='focus':
  need(ak=={'focus':3}and rn=={'focus-recovery-'+x for x in ('mouse','pen','touch')},'complete native focus recovery roster');controls=read(b/'focus-controls.json');need(len(controls)==9,'actual native X11 focus control roster')
  for x in controls:need(x['window']==x['focused']and x['nativeTitle']and x['targetId'] and ((x['target']=='source'and x['source']['focused'])or(x['target']=='peer'and x['peer']['focused']and(not x['source']['focused']or x['source']['hidden']))),'native actual OS focus and Document visibility')
  a,h,z=(snap[k]for k in('hidden-theme-before','hidden-theme-held','hidden-theme-returned'));unchanged(a,h,'actual hidden theme change no archive write');unchanged(h,z,'actual visible theme return no archive write')
  need(a['hidden']is True and h['hidden']is True and z['hidden']is False and a['theme']=='light'and h['theme']==z['theme']=='dark'and h['documentary']['labelHidden']is True and a['graphics'][DOC]['context']==h['graphics'][DOC]['context']==z['graphics'][DOC]['context'] and a['graphics'][DOC]['draws']==h['graphics'][DOC]['draws'] and z['graphics'][DOC]['draws']>h['graphics'][DOC]['draws'],'actual native hidden theme then visible redraw on same owned document context')
  ev=doc(transport,a)[2];iv=[x for x in ev['interventions']if x['kind']=='hiddenTheme'and a['ordinal']<x['ordinal']<h['ordinal']]
  need(len(iv)==1 and iv[0]['before']=='light'and iv[0]['after']=='dark'and iv[0]['raw']==a['raw']and iv[0]['rawUnits']==units(a['raw'])and iv[0]['writes']==a['writes'],'exact isolated hidden document theme mutation')
  events=ev['events'];need(any(x['type']=='visibilitychange'and x['trusted']and x['targetDocument']and x['hidden']and x['ordinal']<a['ordinal']for x in events)and any(x['type']=='visibilitychange'and x['trusted']and x['targetDocument']and not x['hidden']and h['ordinal']<x['ordinal']<z['ordinal']for x in events),'actual trusted native hidden and visible current document events')
  frames=[x for x in ev['frames']if x['id']==DOC and h['ordinal']<x['ordinal']<z['ordinal']];need(frames and frames[-1]['kind']=='draw'and all(x['context']==a['graphics'][DOC]['context']and x['theme']=='dark'for x in frames)and any(x['kind']=='clear'for x in frames),'actual source-owned new dark clear and draw after visible return')
  driver=read(root/'focus-driver.json');need(driver['originalSHA256']=='71aab16b0912f23cb9aa3095b8072bfc6fbd6e47e4e13a7be3684b796aa1cd28'and driver['patchedSHA256']=='13b187fcf0558fb182751ada23d5864f5ba1daba7a7b5b585cfd7a7b974c63cd'and SHA((root/'focus-crPage-original.js').read_bytes())==driver['originalSHA256']and SHA((root/'focus-crPage-patched.js').read_bytes())==driver['patchedSHA256'],'exact independent focus-only driver patch')
 elif case=='authority':
  need(ak=={'authority':1}and rn=={'writer-select','exclusive-successor'},'complete native authority roster')
  a,z=snap['peer-denied-before'],snap['peer-denied-after'];unchanged(a,z,'native denied peer no write');need(z['ledger']['authority']=='Read only' and 'No exclusive lock'in z['ledger']['status'],'actual peer denial')
 elif case=='consent':
  need(ak=={'chooserCancel':1,'consent':1}and len(files)==5 and len(downloads)==2 and snap['import-reload']['raw']==snap['valid-accepted']['raw'],'complete native file/consent/reload roster')
  a,z=snap['valid-cancel.json:after'],snap['dialog-rejected'];unchanged(a,z,'native reject');need(a['ledger']['modal']and not z['ledger']['modal']and any(x['trusted']and x['type']=='click'and x['id']=='flr-reg-reject'for x in between(a,z,transport)),'exact actual native reject')
 elif case=='gl':need(ak=={'gl':3}and {q['name']for q in actions}=={'delayed-documentary','ledger-live','documentary-live'},'complete actual native GL roster')
 elif case=='lifecycle':need(ak=={'lifecycle':1}and rn=={'lifecycle-write','lifecycle-successor'},'complete actual native lifecycle')
 elif case=='integrity':
  a,z=snap['corrupt-start'],snap['integrity-recovered'];need(a['raw']=='wrong\x00\ud800\n'and a['writes']==z['writes']==0 and len(downloads)==1 and any(q['type']=='storage'and q['trusted']and q.get('storageLocal')and q.get('key')==KEY and q.get('oldValue')==a['raw']and q.get('newValue')==z['raw']for q in between(a,z,transport)),'actual lossless corrupt source raw/peer recovery')
  end=snap['integrity-retired'];need(end['raw']==a['raw']and end['writes']==z['writes']==0 and end['ledger']['authority']=='Read only'and end['ledger']['reading'].startswith('Last verified snapshot, not current · ')and end['ledger']['chartNote']=='Last verified geometry only; current record unknown.' and end['ledger']['save']and end['ledger']['report'],'exact native later peer corruption, no fabricated current state or export')

 elif case=='viewport':need(ak=={'viewport':10}and {(q['canvas'],q['name'])for q in actions}=={(i,n)for i in(DOC,DESK)for n in ('collapsed','positive','fractional','subpixel','recovered')},'complete both-source native layout intervention cases')
 else:
  need(ak=={'visualCam':16,'loopForm':6,'preview':4}and rn=={'visual-source-a','visual-x-plus','visual-selected'}and len(roles)==18 and len([q for q in images if q['kind']=='webgl'])==16 and len([q for q in images if q['kind']=='chart'])==12 and len([q for q in images if q['kind']=='file'])==2,'exact both-theme native image and action roster')
  layout_checks(layout,case,snap)
  want={(theme+'-'+asset+'-'+view,'#'+id,'webgl')for theme in('light','dark')for asset,id,views in [('direct',DOC,('whole','head','stage')),('history',DOC,('whole','console','left')),('desk',DESK,('overview','cards'))]for view in views}
  for theme in ('light','dark'):
   want.update((theme+'-'+view+'-'+tag,'#flr-reg-'+view,'chart')for tag in('initial','x0','turn30')for view in('plan','curve'));want.add((theme+'-file-control','.flr-io label:has(#flr-reg-file)','file'));want.update((theme+'-photo-'+name,'img[src="/equipment/08-05/'+name+'.webp"]','photo')for name in ('instrument-view','stage-view'))
   want.update((theme+'-role-'+v.replace('#','').replace('.','-'),v,'role')for v in ROLE_TAGS)
  ordinary=[(x['name'],x['selector'],x['kind'])for x in images if x['kind']!='table'];need(len(ordinary)==len(want)and set(ordinary)==want and len({x['name']for x in images})==len(images),'exact source visual names/selectors and theme roster')
  need({(x['name'],x['selector'])for x in roles}=={(n,v)for n,v,k in want if k=='role'},'exact typed native role census')
  need(all(x['selector']=='.flr-scroll:has(#flr-reg-record-table)'and re.fullmatch(r'(light|dark)-table-0-\d+-\d+',x['name'])for x in images if x['kind']=='table'),'exact native table owner/name roster')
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
    d,l=a['documentary'],a['ledger'];want={'h1.pageTitle':TITLE,'#flr-doc-asset':d['asset'],'#flr-doc-part-info':d['partInfo'],'#flr-reg-reading':l['reading'],'#flr-reg-comparison':l['comparison'],'#flr-reg-selection':l['selection'],'#flr-reg-chart-note':l['chartNote'],'#flr-reg-authority':l['authority'],'#flr-reg-status':l['status']}[q['selector']]
    need(sum(r['name']==q['name']and r['selector']==q['selector']and r['detail']==q['detail']for r in roles)==1,'actual source role image receipt');glyphs+=role_verify(im,q['detail'],theme,q['clip'],want,b,(*doc(transport,a)[:2],a))
  for theme in ('light','dark'):
   subset=[q for q in images if q['kind']=='table'and q['name'].startswith(theme+'-table-0-')];need(subset,'native source table tiles');glyphs+=table_verify(b,subset,theme,state(snap[theme+'-visual-end']['raw']))
 return dict(case=case,requests=count,snapshots=len(ss),geometry=len(gs),rays=len(rays),actions=len(actions),images=len(images),files=len(files),downloads=len(downloads),glyphs=glyphs)
def inventory(root):
 d=read(root/'artifact-inventory.json');actual={p.relative_to(root).as_posix():{'bytes':p.stat().st_size,'sha256':SHA(p.read_bytes())}for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'};need(actual==d['files'],'exact complete retained archive member identity');return d['runner']
def chart_native_near_320_fixture():
 # Retained exact four 5x8 actual runner pixel windows from second natural
 # narrow-320 captures, not fresh native evidence or a template lookup.
 # The gate derives geometry, legal color and phase independently.
 samples=json.loads(r'''[{"name":"light-plan-x0","ctm":[0.796875,0,0,0.796875,25,302.359375],"clip":[25,302,280,542],"size":[255,240],"pixels":[[[232,223,206],[189,156,122],[145,94,44],[189,156,122],[232,223,206]],[[232,223,206],[189,156,122],[141,108,74],[189,156,122],[232,223,206]],[[232,223,206],[189,156,122],[142,106,70],[189,156,122],[232,223,206]],[[232,223,206],[189,156,122],[146,90,37],[189,156,122],[232,223,206]],[[232,223,206],[189,156,122],[141,108,74],[189,156,122],[232,223,206]],[[232,223,206],[189,156,122],[141,108,74],[189,156,122],[232,223,206]],[[232,223,206],[189,156,122],[146,90,37],[189,156,122],[232,223,206]],[[232,223,206],[189,156,122],[142,105,68],[189,156,122],[232,223,206]]]},{"name":"light-plan-turn30","ctm":[0.796875,0,0,0.796875,25,302.359375],"clip":[25,302,280,542],"size":[255,240],"pixels":[[[232,223,206],[189,157,122],[145,94,44],[189,157,122],[232,223,206]],[[232,223,206],[189,157,122],[141,108,74],[189,157,122],[232,223,206]],[[232,223,206],[189,157,122],[142,106,70],[189,157,122],[232,223,206]],[[232,223,206],[189,157,122],[146,90,37],[189,157,122],[232,223,206]],[[232,223,206],[189,157,122],[141,108,74],[189,157,122],[232,223,206]],[[232,223,206],[189,157,122],[141,108,74],[189,157,122],[232,223,206]],[[232,223,206],[189,157,122],[146,90,37],[189,157,122],[232,223,206]],[[232,223,206],[189,157,122],[142,106,69],[189,157,122],[232,223,206]]]},{"name":"dark-plan-x0","ctm":[0.796875,0,0,0.796875,25,302.359375],"clip":[25,302,280,542],"size":[255,240],"pixels":[[[48,47,45],[140,116,82],[223,180,120],[140,116,82],[48,47,45]],[[48,47,45],[140,116,82],[188,159,118],[140,116,82],[48,47,45]],[[48,47,45],[140,116,82],[194,162,118],[140,116,82],[48,47,45]],[[48,47,45],[140,116,82],[231,184,120],[140,116,82],[48,47,45]],[[48,47,45],[140,116,82],[188,159,118],[140,116,82],[48,47,45]],[[48,47,45],[140,116,82],[188,159,118],[140,116,82],[48,47,45]],[[48,47,45],[140,116,82],[231,184,120],[140,116,82],[48,47,45]],[[48,47,45],[140,116,82],[195,162,118],[140,116,82],[48,47,45]]]},{"name":"dark-plan-turn30","ctm":[0.796875,0,0,0.796875,25,302.359375],"clip":[25,302,280,542],"size":[255,240],"pixels":[[[48,47,45],[140,116,83],[223,180,120],[140,116,83],[48,47,45]],[[48,47,45],[140,116,83],[189,159,118],[140,116,83],[48,47,45]],[[48,47,45],[140,116,83],[194,162,119],[140,116,83],[48,47,45]],[[48,47,45],[140,116,83],[231,184,120],[140,116,83],[48,47,45]],[[48,47,45],[140,116,83],[189,159,118],[140,116,83],[48,47,45]],[[48,47,45],[140,116,83],[189,159,118],[140,116,83],[48,47,45]],[[48,47,45],[140,116,83],[231,184,120],[140,116,83],[48,47,45]],[[48,47,45],[140,116,83],[195,163,119],[140,116,83],[48,47,45]]]}]''')
 positive=negative=0
 def no(f):
  nonlocal negative
  try:f()
  except AssertionError:negative+=1;return
  raise AssertionError('forged retained native near-link composition accepted')
 for r in samples:
  t,clip=r['ctm'],r['clip'];theme=r['name'].split('-')[0];paper=matte_palette(theme);grid=(146,134,116)if theme=='dark'else(136,125,110);near=(231,184,120)if theme=='dark'else(146,90,37)
  im=Image.new('RGB',tuple(r['size']),paper)
  for j,row in enumerate(r['pixels'],100):
   for x,p in enumerate(row,125):im.putpixel((x,j),tuple(p))
  args=(t,clip,paper,grid,near);need(chart_near_320_composition(im,*args)==16,'retained native exact narrow-phase near-link positive through actual dispatch');positive+=1
  for mode in ('left-erased','right-erased','both-erased','left-solid','flank-foreign','outer-foreign','center-erased','center-solid-near','center-solid-grid','phase-shift','phase-reverse','one-row-flank-erased','one-row-center-corrupt','edge-erased','edge-near-only'):
   q=im.copy()
   for y in range(100,108):
    if mode in ('left-erased','both-erased'):q.putpixel((126,y),paper)
    if mode in ('right-erased','both-erased'):q.putpixel((128,y),paper)
    if mode=='left-solid':q.putpixel((126,y),near)
    if mode=='flank-foreign':q.putpixel((128,y),(255,0,255))
    if mode=='outer-foreign':q.putpixel((129,y),(255,0,255))
    if mode=='center-erased':q.putpixel((127,y),paper)
    if mode=='center-solid-near':q.putpixel((127,y),near)
    if mode=='center-solid-grid':q.putpixel((127,y),grid)
    if mode=='phase-shift':q.putpixel((127,y),im.getpixel((127,100+(y-100+1)%8)))
    if mode=='phase-reverse':q.putpixel((127,y),im.getpixel((127,107-(y-100))))
   if mode=='one-row-flank-erased':q.putpixel((126,102),paper)
   if mode=='one-row-center-corrupt':q.putpixel((127,105),(255,0,255))
   if mode=='edge-erased':q.putpixel((127,107),paper)
   if mode=='edge-near-only':q.putpixel((127,107),near)
   no(lambda:chart_near_320_composition(q,*args))
  # The prospective analytic-area proof remains separately tested. The
  # native-specific branch itself must refuse any altered source phase or crop.
  no(lambda:chart_native_near_320_skia(im,[t[0],0,0,t[3],t[4]+.125,t[5]],clip,paper,grid,near))
  no(lambda:chart_native_near_320_skia(im,[t[0],0,0,t[3],t[4],t[5]+.125],clip,paper,grid,near))
  no(lambda:chart_native_near_320_skia(im,t,[clip[0],clip[1],clip[2]+1,clip[3]],paper,grid,near))
 return positive,negative

def authority_native_font_producer_fixture():
 # Execute exact browser.py embedded JS in isolated modeled DOM and verify
 # native API arguments, not a duplicate implementation of the producer.
 import ast
 tree=ast.parse(pathlib.Path(__file__).with_name('browser.py').read_text());fs=[v for v in ast.walk(tree)if isinstance(v,ast.FunctionDef)and v.name=='authority_font'];need(len(fs)==1,'unique exact authority native producer method')
 exprs=[v.args[0].value for v in ast.walk(fs[0])if isinstance(v,ast.Call)and isinstance(v.func,ast.Attribute)and v.func.attr=='evaluate'and len(v.args)==1 and isinstance(v.args[0],ast.Constant)and isinstance(v.args[0].value,str)]
 need(len(exprs)==1,'exact authority native producer evaluated script')
 program=r'''
 const assert=require('node:assert/strict'),run=new Function('document','NodeFilter','getComputedStyle','return ('+process.argv[1]+')');
 const family='"Twentieth Century", "Bodoni MT Compressed", Arial, sans-serif',text='Exclusive writer',wanted='normal 700 20px "Twentieth Century"';
 function model(mode){
  const style={fontFamily:family,fontStyle:'normal',fontWeight:'700',fontSize:'20px'};
  if(mode==='rootWeight')style.fontWeight='400';
  if(mode==='rootItalic')style.fontStyle='italic';
  const box=()=>({x:25,y:409,width:135,height:27});
  const e={id:'flr-reg-authority',tagName:'STRONG',isConnected:true,textContent:text,getBoundingClientRect:box,children:[]};
  const child={tagName:'SPAN',isConnected:true,parentElement:e,getBoundingClientRect:box,children:[]};e.children=mode==='memberWeight'?[child]:[];
  const owner=mode==='memberWeight'?child:e,n={parentElement:owner,data:text},calls=[];e.contains=q=>q===e||q===child;
  const fonts=[{family:'Twentieth Century',status:'loaded',weight:'700',style:'normal'},{family:'Bodoni MT Compressed',status:'unloaded',weight:'400',style:'normal'}];
  fonts.check=(q,t)=>{calls.push([q,t]);return q===wanted&&!(mode==='nativeFalse'&&t==='x')};
  const doc={fonts,createTreeWalker:()=>{let done=false;return{nextNode:()=>done?null:(done=true,n)}},createRange:()=>{let x=0;return {setStart:(_,v)=>x=v,setEnd(){},getBoundingClientRect:()=>({x:25+x*8,y:410,width:8,height:24})}}};
  e.ownerDocument=doc;child.ownerDocument=doc;
  const fn=run(doc,{SHOW_TEXT:4},q=>q===child?{...style,fontWeight:'400'}:style),r=fn(e);return {r,calls}
 }
 const p=model('normal');assert.deepEqual(p.calls,[[wanted,text],...[...text].filter(c=>! /\s/u.test(c)).map(c=>[wanted,c])]);assert.equal(p.r.root.ready,true);assert.ok(p.r.members.every(v=>v.ready));assert.deepEqual(p.r.faces,[{family:'Twentieth Century',status:'loaded',weight:'700',style:'normal'}]);
 for(const mode of ['rootWeight','rootItalic','memberWeight','nativeFalse']){const {r,calls}=model(mode);assert.equal(calls.length,16);if(mode==='rootWeight'||mode==='rootItalic')assert.equal(r.root.ready,false);else assert.equal(r.root.ready,true);assert.ok(r.members.some(v=>v.ready===false));if(mode==='memberWeight')assert.ok(r.members.every(v=>v.owner.tag==='SPAN'&&v.owner.path[0]===0&&v.weight==='400'))}
 process.stdout.write(JSON.stringify({positive:1,negative:4}));
 '''
 # The JS fixture itself is modeled. The browser's actual native check,
 # CSS face query, document owner and pixel proof remain mandatory.
 result=json.loads(subprocess.check_output(['node','-e',program,exprs[0]],text=True));need(result=={'positive':1,'negative':4},'exact modeled browser authority primary query execution');return result['positive'],result['negative']

def authority_native_font_fixture():
 # Prospective modeled native receipt, not an observation from failed run.
 # Retained source text/style and canonical pinned font names are explicit.
 text='Exclusive writer';face='Twentieth Century';family='"Twentieth Century", "Bodoni MT Compressed", Arial, sans-serif';positive=negative=0
 def no(f):
  nonlocal negative
  try:f()
  except AssertionError:negative+=1;return
  raise AssertionError('forged authority native primary font receipt accepted')
 for size in ('20px','22px'):
  owner=dict(path=[],tag='STRONG',connected=True,within=True,rect=[25,409,135,27])
  q=dict(id='flr-reg-authority',tag='STRONG',text=text,rect=dict(zip(('x','y','width','height'),owner['rect'])),style=dict(fontStyle='normal',font=family,weight='700',size=size),fontReady=True,fonts=[dict(family=face,status='loaded',weight='700'),dict(family='Bodoni MT Compressed',status='unloaded',weight='400')],nodes=[dict(node=0,text=text,lines=[[25,410,135,24]],**owner)],members=[dict(char=c,offset=i,end=i+1,node=0,rect=[25+i*8,410,8,24],owner=copy.deepcopy(owner),fontStyle='normal',font=family,weight='700',size=size)for i,c in enumerate(text)if not c.isspace()])
  p=dict(fontDomain=dict(blank=dict(url='about:blank',id='FRAME',loaderId='BLANK'),dom={},css={},target='TARGET'));d=dict(frame=dict(id='FRAME',loaderId='LOADER',url='http://local/simulations/equipment/08-05/review/'));a=dict(frame='FRAME',loader='LOADER',url=d['frame']['url'])
  def check(t):return dict(family=face,style='normal',weight='700',size=size,text=t,query='normal 700 '+size+' "Twentieth Century"',ready=True)
  ready=dict(id=q['id'],tag=q['tag'],connected=True,ownerDocument=True,rect=owner['rect'],text=text,root=check(text),nodes=[dict(node=0,text=text,**owner)],members=[dict(**{k:v[k]for k in ('node','offset','end','char','rect','owner')},**check(v['char']))for v in q['members']],faces=[dict(family=face,status='loaded',weight='700',style='normal')])
  r=dict(ready=ready,selector='#flr-reg-authority',nativeNode=dict(nodeId=12,backendNodeId=34,nodeName='STRONG',localName='strong'),fonts=[dict(isCustomFont=True,familyName=face,postScriptName='TwentiethCenturyBold',glyphCount=15)],frame=d['frame'],target='TARGET')
  q['authorityFontBefore']=copy.deepcopy(r);q['authorityFontAfter']=copy.deepcopy(r);q['authorityFontAfter']['nativeNode']['nodeId']=19
  need(authority_native_font_readiness(q,p,d,a),'modeled exact primary font authority native before/after receipt');positive+=1
  changes=(
   lambda z:z['authorityFontBefore']['ready']['root'].update(query=size+' '+family),
   lambda z:z['authorityFontBefore']['ready']['root'].update(weight='400'),
   lambda z:z['authorityFontBefore']['ready']['root'].update(style='italic'),
   lambda z:z['authorityFontBefore']['ready']['root'].update(text='X'),
   lambda z:z['authorityFontBefore']['ready']['root'].update(ready=1),
   lambda z:z['authorityFontAfter']['ready']['root'].update(ready=False),
   lambda z:z['authorityFontBefore']['ready']['members'][1].update(query='normal 400 '+size+' "Twentieth Century"'),
   lambda z:z['authorityFontBefore']['ready']['members'][1].update(text='X'),
   lambda z:z['authorityFontAfter']['ready']['members'][1].update(ready=False),
   lambda z:z['authorityFontAfter']['ready']['members'][1]['owner'].update(path=[1]),
   lambda z:z['authorityFontAfter']['ready']['members'][1].update(offset=0),
   lambda z:z['authorityFontBefore']['ready']['members'].pop(),
   lambda z:z['authorityFontBefore']['ready']['nodes'][0].update(connected=False),
   lambda z:z['authorityFontBefore']['ready']['faces'][0].update(status='unloaded'),
   lambda z:z['authorityFontBefore']['ready']['faces'][0].update(weight='400'),
   lambda z:z['authorityFontAfter']['nativeNode'].update(backendNodeId=999),
   lambda z:z['authorityFontAfter']['nativeNode'].update(nodeId=True),
   lambda z:z['authorityFontAfter']['frame'].update(loaderId='OLD'),
   lambda z:z['authorityFontBefore'].update(target='OTHER'),
   lambda z:z['authorityFontAfter']['fonts'][0].update(isCustomFont=False),
   lambda z:z['authorityFontAfter']['fonts'][0].update(postScriptName='TwentiethCenturyRegular'),
   lambda z:z['authorityFontAfter']['fonts'][0].update(glyphCount=1),
   lambda z:z['authorityFontBefore']['fonts'].append(dict(isCustomFont=False,familyName='Bodoni',postScriptName='Bodoni',glyphCount=1)),
   lambda z:z['fonts'][0].update(weight='400'),
   lambda z:z['authorityFontBefore']['ready'].update(ownerDocument=False))
  for mut in changes:
   def bad(mut=mut):v=copy.deepcopy(q);mut(v);authority_native_font_readiness(v,p,d,a)
   no(bad)
 return positive,negative

def chart_composition_fixture():
 # Independent area-fill source fixtures, not a new native observation.
 positive=negative=0
 def ok(v):
  nonlocal positive
  need(v,'modeled exact source composition');positive+=1
 def no(f):
  nonlocal negative
  try:f()
  except AssertionError:negative+=1;return
  raise AssertionError('modeled forged source composition accepted')
 cs=state(None);cs.update(x=0,y=3,angle=30,selected='B');plan=svg_expected(cs,'flr-reg-plan');curve=svg_expected(cs,'flr-reg-curve')
 def area(a,b,c,d):return max(0,min(b,d)-max(a,c))
 def over(p,col,a):return tuple(v+(w-v)*a for v,w in zip(p,col))
 for theme in ('light','dark'):
  paper=matte_palette(theme);grid=(146,134,116)if theme=='dark'else(136,125,110);near=(231,184,120)if theme=='dark'else(146,90,37)
  for scale,tx,ty,dx,dy in ((255/320,0,.25,0,0),(255/320,.25,.5,-.5,.5),(255/320,.5,.75,.25,-.25),(2.1,.25,.5,0,0)):
   t=[scale,0,0,scale,tx,ty];c=160*scale+tx;Y=lambda y:y*scale+ty;cc=c+dx;YY=lambda y:Y(y)+dy;W=math.ceil(320*scale+tx);H=math.ceil(300*scale+ty);clip=[0,0,W,H]
   rows=[j for j in range(math.floor(Y(125)),math.ceil(Y(135)))if Y(125)<=j+.5<=Y(135)]
   def paint(mode):
    im=Image.new('RGB',(W,H),paper)
    for j in rows:
     for x in range(math.floor(c-2.5*scale-1),math.ceil(c+2.5*scale+1)):
      hor=lambda w:area(x,x+1,cc-w*scale/2,cc+w*scale/2);p=over(paper,grid,hor(.8));w=hor(2.7)
      if mode=='left':w=area(x,x+1,cc,cc+1.35*scale)
      elif mode=='right':w=area(x,x+1,cc-1.35*scale,cc)
      elif mode=='erased':w=0
      p=over(p,(255,0,255)if mode=='foreign'else near,w)
      for a,b in ((43,137),(122.5,251)):
       sh=2 if mode=='phase'else 0;cov=sum(area(j,j+1,YY(a+4*k+sh),YY(min(b,a+4*k+2+sh)))for k in range(math.ceil((b-a)/4)));p=over(p,grid,hor(.8)*cov)
      im.putpixel((x,j),tuple(round(v)for v in p))
    return im
   ok(chart_special_stroke(paint('full'),plan,5,t,clip,paper,grid,near)>0)
   for mode in (('erased','left','right','foreign','phase')if scale<1 else('erased','left','right','foreign')):
    no(lambda mode=mode:chart_special_stroke(paint(mode),plan,5,t,clip,paper,grid,near))
   c=161*scale+tx;rows=[j for j in range(math.floor(Y(60)),math.ceil(Y(100)))if Y(60)<=j+.5<=Y(100)]
   def cursor(mode):
    im=Image.new('RGB',(W,H),paper)
    for j in rows:
     ph=((j+.5-Y(49))/scale)%6;w={'full':1.2 if ph<3 else .8,'erased':0,'grid-only':.8,'solid':1.2,'phase-shift':.8 if ph<3 else 1.2,'foreign':1.2 if ph<3 else .8}[mode]*scale;color=(255,0,255)if mode=='foreign'else grid
     for x in range(math.floor(c-2*scale),math.ceil(c+2*scale)):
      k=area(x,x+1,c-w/2,c+w/2);im.putpixel((x,j),tuple(round(p+(v-p)*k)for p,v in zip(paper,color)))
    return im
   ok(chart_special_stroke(cursor('full'),curve,10,t,clip,paper,grid,near)>0)
   for mode in ('erased','grid-only','solid','phase-shift','foreign'):
    no(lambda mode=mode:chart_special_stroke(cursor(mode),curve,10,t,clip,paper,grid,near))
  ok(chart_stroke_bases(plan,26,160,127,paper,grid,near,.8)==(paper,grid,near)and blend_score(grid,near,grid)==1 and blend_score(near,near,grid)==0)
  for index,x,y in ((26,162,127),(26,160,200),(13,160,127)):
   no(lambda index=index,x=x,y=y:need(near in chart_stroke_bases(plan,index,x,y,paper,grid,near,.8),'ineligible base'))
  import copy
  counterfeit=copy.deepcopy(plan);counterfeit[5]['segments']=[[[159,144],[159,118.5]]]
  no(lambda:need(near in chart_stroke_bases(counterfeit,26,160,127,paper,grid,near,.8),'ineligible wrong earlier source path'))
 return positive,negative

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
 cp,cn=chart_composition_fixture();positive+=cp;negative+=cn
 fp,fn=authority_native_font_fixture();positive+=fp;negative+=fn
 pp,pn=authority_native_font_producer_fixture();positive+=pp;negative+=pn
 np,nn=chart_native_near_320_fixture();positive+=np;negative+=nn
 # Exact native-shaped chart source baseline, physical pixel and CSS owner.
 E=next(v for v in svg_expected(state(None),'flr-reg-curve')if v['tag']=='text'and v['text']=='0'and v['attrs']['y']==216)
 paper=matte_palette('light');ink=paper_ink('light')[1];key='Twentieth Century/400';ft=ImageFont.truetype(FONT_PATHS[key],16);asc,desc=ft.getmetrics();advance=ft.getlength('0')-.4;end=E['attrs']['x'];start=end-advance;baseline=E['attrs']['y'];q=dict(ctm=[1,0,0,1,0,0],fonts=[dict(family='Twentieth Century',status='loaded')]);row=dict(clip=[0,0,320,260]);css=dict(fill='rgb(17, 17, 17)',font='Twentieth Century',weight='400',size='16px',letterSpacing='-0.4px',opacity='1',fillOpacity='1',strokeOpacity='1',display='inline',visibility='visible')
 def chart_model(offset=0,style=None):
  y=baseline+offset;box=[start,y-asc,advance,asc+desc];a=dict(text='0',ctm=q['ctm'],css=dict(css,**(style or{})),rect=box.copy(),glyphs=[dict(i=0,char='0',rect=box.copy(),extent=box.copy(),start=[start,baseline],end=[end,baseline])]);im=Image.new('RGB',(320,260),paper);ImageDraw.Draw(im).text((start,y),'0',font=ft,fill=ink,anchor='ls');return im,a
 im,a=chart_model();pos(chart_native_members(im,row,a,E,q,paper,ink,set())==1,'exact pinned text source baseline and genuine glyph')
 for offset in (-100,-130):
  im,a=chart_model(offset);neg(lambda:chart_native_members(im,row,a,E,q,paper,ink,set()),'all native row/extent/Range displaced while source baseline unchanged')
 for style in ({'fillOpacity':'0'},{'strokeOpacity':'0'},{'opacity':'0'}):
  im,a=chart_model(style=style);neg(lambda:chart_native_members(im,row,a,E,q,paper,ink,set()),'contradictory native invisible glyph opacity')
  neg(lambda:chart_svg_opacity(dict(css,**style)),'contradictory native invisible nontext SVG opacity')
 # Independent row versus each character Range, and both quantized transport
 # scales, with no arbitrary baseline displacement allowed.
 im,a=chart_model();a['rect'][1]+=4;neg(lambda:chart_native_members(im,row,a,E,q,paper,ink,set()),'native text row only shifted')
 im,a=chart_model();a['glyphs'][0]['extent'][1]+=4;a['glyphs'][0]['rect'][1]+=4;neg(lambda:chart_native_members(im,row,a,E,q,paper,ink,set()),'native extent and Range jointly shifted within owner')
 for scale in (.735637,2.110637):
  t=[scale,0,0,scale,20,30];y0=baseline*scale+30-round(1753*16/2048*scale);h=round(1753*16/2048*scale)+round(477*16/2048*scale)
  rect=[start*scale+20,y0,advance*scale,h];ext=[start,(y0-30)/scale,advance,h/scale];a=dict(rect=rect.copy(),glyphs=[dict(rect=rect.copy(),extent=ext,start=[start,baseline],end=[end,baseline])]);Q=dict(ctm=t)
  pos(chart_text_baseline(a,E,Q,key,16),'native-shaped half-pixel scaled font rounding')
  a['glyphs'][0]['rect'][1]+=1.5;neg(lambda:chart_text_baseline(a,E,Q,key,16),'scaled Range vertical displacement outside nearest pixel quantization')
 import tempfile
 with tempfile.TemporaryDirectory()as tmp:
  root=pathlib.Path(tmp);a0=root/'capture';b0=root/'fresh';a0.mkdir();b0.mkdir()
  bodies={ENTRY:b'<script type="module" src="/_astro/a.js"></script>','/_astro/a.js':b'const a="Original metric GLB loaded",b="legacy visual poses can be previewed."','/_astro/helper.js':b'export const h=1'}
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
 origin='http://127.0.0.1:1234';docurl=origin+ROOT;parent='/_astro/simulator.Exact.js';asset='/equipment/08-05/fl300.glb'
 graph={ENTRY:{'edges':[dict(parent=ENTRY,path=parent,url=parent,kind='html-script')]},parent:{'edges':[dict(parent=parent,path=asset,url=asset,kind='explicit-loader',loaderMethod='loadAsync',callStartLine=0,callStartColumn=100,callEndLine=0,callEndColumn=145)]},asset:{}}
 req=dict(url=origin+asset,type='Fetch',initiator={'type':'script','url':origin+parent,'lineNumber':0,'columnNumber':110});live={ENTRY:{ROOT},parent:{parent},asset:{asset}}
 pos(exact_parent(req,asset,asset,origin,graph,docurl,live),'exact original native GLTF loader')
 for typ in ('Image','Script','XHR'):neg(lambda typ=typ:exact_parent(dict(req,type=typ),asset,asset,origin,graph,docurl,live),'wrong original native loader type')
 for col in (99,146,999):neg(lambda col=col:exact_parent(dict(req,initiator=dict(req['initiator'],columnNumber=col)),asset,asset,origin,graph,docurl,live),'wrong exact emitted source loader coordinate')
 neg(lambda:exact_parent(req,asset,asset,origin,graph,docurl,{ENTRY:{ROOT},parent:{parent+'?foreign'},asset:{asset}}),'foreign source module not observed at exact URL')
 a=state(None);pos(state(canonical(a))==a,'exact canonical fictional initial record')
 for k,vals in {'x':OFFSETS,'y':OFFSETS,'angle':ANGLES,'selected':PORTS}.items():
  for v in vals:pos(transition(a,[k,v])[k]==v,'exact finite source choice')
 for k,v in [('x',None),('x',''),('x','0'),('x',True),('x',1),('y',-7),('angle',15),('angle','0'),('selected',''),('selected','a'),('revision',True),('revision',-1),('revision',2**53),('schema','bad'),('equipment','bad')]:neg(lambda k=k,v=v:state(canonical(dict(a,**{k:v}))),'invalid exact canonical member')
 for raw in (canonical(a)+'\n',' '+canonical(a),canonical(a).replace('"x":-3','"x":-3,"x":-3'),canonical(a).replace('"angle":0','"angle":-0'),canonical(a).replace('"angle":0','"angle":0.0')):neg(lambda raw=raw:state(raw),'noncanonical whitespace/duplicate/number spelling')
 for k in('x','y','angle'):
  for v in ('','0','+0','-0','0e0',' 0',True,None):neg(lambda k=k,v=v:transition(a,[k,v]),'untyped source choice cannot become zero')
 for k in ('x','y','angle'):
  bounds=ANGLES if k=='angle'else OFFSETS
  for i,d in ((0,'minus'),(-1,'plus')):neg(lambda k=k,d=d,i=i,bounds=bounds:transition(dict(a,**{k:bounds[i]}),[k+'-'+d]),'finite source step boundary')
 pos(transition(a,['reset'])==dict(a,revision=1),'exact reset revision')
 for x in OFFSETS:
  for y in OFFSETS:
   for angle in ANGLES:
    for selected in PORTS:
     st=dict(a,x=x,y=y,angle=angle,selected=selected);r=solve(st)
     need(all(0<=q['score']<=1 and q['distanceSquared']>=0 for v in r['rows']for q in v['pairs'])and len(r['curve'])==25 and len(r['selected']['nearest'])>=1,'all finite independent fictional score records')
 pos(True,'225 states and independent finite curves')
 for id,H in [('flr-reg-plan',300),('flr-reg-curve',260)]:
  for width in (235.40625,325.75,640):
   height=round(width*H/320*64)/64;S=min(width/320,height/H);q=dict(id=id,svg=True,owner=True,viewBox='0 0 320 '+str(H),rect=[25,40,width,height],ctm=[S,0,0,S,25+(width-320*S)/2,40+(height-H*S)/2],preserveAspectRatio={'attribute':None,'align':6,'meetOrSlice':1})
   pos(exact_chart_ctm(q),'exact source actual default centered SVG meet')
   for field,val in [('id','foreign'),('owner',False),('svg',False),('viewBox','0 0 320 999'),('preserveAspectRatio',{'attribute':None,'align':2,'meetOrSlice':1}),('preserveAspectRatio',{'attribute':None,'align':6,'meetOrSlice':2})]:neg(lambda field=field,val=val:exact_chart_ctm(dict(q,**{field:val})),'foreign SVG ownership or aspect mode')
   for i,d in ((0,.001),(1,.001),(4,.1),(5,.1)):
    bad=copy.deepcopy(q);bad['ctm'][i]+=d;neg(lambda bad=bad:exact_chart_ctm(bad),'foreign SVG transform')
 for W,H,text in ((2253,139,'FICTIONAL REGISTRATION / TWO PLANES'),(356,131,'X +')):
  for x,y in [(a,b)for a in(1,W-2)for b in(1,H-2)]+[(a,b)for a in(4,W-5)for b in(4,H-5)]:
   pos(exact_source_border_corner(W,H,text,3,3,x,y,(155,146,132)),'exact odd native source border geometry corner')
   for bad in [(W,H,'foreign',3,3,x,y,(155,146,132)),(W,H,text,3,3,x+1,y,(155,146,132)),(W,H,text,3,3,x,y,(255,0,255)),(W,H,text,3,3,x,y,(238,227,206))]:
    neg(lambda bad=bad:need(exact_source_border_corner(*bad),'source exact narrow corner'),'foreign source border pixel/owner')
 for canvas in (DOC,DESK):
  token='D';name='flr-qa-physical-overlay';origin='http://127.0.0.1:4000';x,y=20,30;rect=dict(x=0,y=0,width=650,height=500,right=650,bottom=500);cam=dict(rendererCanvas=canvas,context=1,rect=rect,matrix=[1]);base=dict(documentToken=token,raw=None,rawUnits=None,writes=0,lease=1)
  a=dict(base,ordinal=10,time=10,ledger={'authority':'Exclusive writer'});z=dict(base,ordinal=70,time=70,ledger={'authority':'Exclusive writer'})
  urls={origin+'/_astro/OrbitControls.exact.js':dict(family='OrbitControls',rows=[['setPointerCapture',1,1,10]]),origin+'/_astro/camera-input.exact.js':dict(family='camera-input',rows=[['releasePointerCapture',1,1,10]])}
  def cs(o,captured):return dict(base,ordinal=o,time=o,canvas=canvas,context=1,pointerId=1,pointerType='mouse',gestureToken=20,downOrdinal=20,sameGesture=True,currentCanvas=True,canvasToken=1,captured=captured,captureError=None)
  def E(o,typ,owner,buttons,cap,**kw):
   return dict(base,ordinal=o,time=o,eventToken=o,stage='early',type=typ,id=canvas,tag='CANVAS',trusted=True,primary=True,pointerId=1,pointerType='mouse',x=x,y=y,button=0,buttons=buttons,canvasCurrent=True,pointOwnsCanvas=owner==canvas,pointOwner=owner,currentWindow=True,targetWindow=False,targetDocument=False,phase=1,context=1,camera=cam,pointerCapture=cs(o+1,cap),**kw)
  down=E(20,'pointerdown',canvas,1,False);up=E(40,'pointerup',name,0,True)
  def call(o,method,pre,post):
   setting=method=='setPointerCapture';f='OrbitControls'if setting else'camera-input'
   return dict(ordinal=o,time=o,method=method,documentToken=token,argCount=1,dispatch=dict(eventToken=20 if setting else 40,eventType='pointerdown'if setting else'pointerup',pointerId=1,trusted=True,target=canvas,current=canvas if setting else'document',phase=2 if setting else 3),stack='Error\n at original ('+origin+'/_astro/'+f+'.exact.js:1:5)',before=cs(o+1,pre),after=cs(o+2,post),returned=True,returnType='undefined')
  cover=dict(base,ordinal=30,time=30,kind='coverPhysical',canvas=canvas,point=[x,y],overlay=name,before=canvas,after=name,owner=True,overlayRect=dict(x=x-8,y=y-8,width=16,height=16,right=x+8,bottom=y+8),canvasRect=rect,captureBefore=cs(28,True),captureAfter=cs(29,True))
  uncover=dict(base,ordinal=60,time=60,kind='uncoverPhysical',canvas=canvas,point=[x,y],overlay=name,before=name,after=canvas,owner=True,canvasRect=rect,captureBefore=cs(58,False),captureAfter=cs(59,False))
  leases=[dict(documentToken=token,token=1,ordinal=1,time=1,raw=None,units=None,writes=0,stage='request',name=KEY,mode='exclusive',ifAvailable=True),dict(documentToken=token,token=1,ordinal=2,time=2,raw=None,units=None,writes=0,stage='callback',name=KEY,mode='exclusive',granted=True)]
  obs=dict(kind='post-task',eventToken=40,eventOrdinal=40,eventType='pointerup',state=cs(45,False));checkpoint=dict(kind='driver-checkpoint',eventToken=40,eventOrdinal=40,eventType='pointerup',state=cs(46,False))
  ev=dict(documentToken=token,events=[down,up],interventions=[cover,uncover],frames=[],leaseEvents=leases,captureCalls=[call(22,'setPointerCapture',False,True),call(42,'releasePointerCapture',True,False)],captureObservations=[obs,checkpoint],nativeHits=[],writes=[],blobs=[],fileReads=[],modals=[])
  q=dict(kind='overlayRelease',pointer='mouse',point=[x,y],cover=cover,uncover=uncover,captureCheckpoints=[checkpoint])
  def proof(v):
   e=v['events'];d=e[0];leave=overlay_capture_proof(q,a,z,v,e,d,cam,urls)
   return overlay_owner_proof(q,a,z,v,e,d,cam,leave) and all(global_capture_call(c,v,urls)for c in v['captureCalls'])
  pos(proof(ev),'native-shaped full source overlay ledger '+canvas)
  adversaries=[
   lambda v:v['events'].append(dict(E(47,'click',name,0,True),id='BODY',canvasCurrent=None)),
   lambda v:v['captureObservations'].append(dict(kind='post-task',eventToken=999,eventOrdinal=47,eventType='pointermove',state=cs(48,True))),
   lambda v:v['captureCalls'].append(call(71,'setPointerCapture',False,True)),
   lambda v:v['captureCalls'].append(call(64,'releasePointerCapture',False,True)),
   lambda v:v['events'][1]['pointerCapture'].update(canvasToken=999),
   lambda v:v['captureCalls'][0].update(stack='Error\n at foreign (https://evil.invalid/a.js:1:1)'),
   lambda v:v['captureCalls'][0].update(stack='Error\n at foreign (prefix '+origin+'/_astro/OrbitControls.exact.js:1:5)'),
   lambda v:v['captureCalls'][0].update(stack='Error\n at original ('+origin+'/_astro/OrbitControls.exact.js:1:999)'),
   lambda v:v['captureCalls'][0].update(stack='Error\n at original ('+origin+'/_astro/OrbitControls.exact.js:1:5'),
   lambda v:v['captureCalls'][0].update(stack='Error\n at '+origin+'/_astro/OrbitControls.exact.js:1:5)'),
   lambda v:v['captureObservations'][1]['state'].update(captured=True),
   lambda v:v['captureObservations'][0]['state'].update(ordinal=41),
   lambda v:v['captureObservations'].pop(),
   lambda v:v['interventions'][1]['captureAfter'].update(captured=True),
   lambda v:v['events'][0]['pointerCapture'].update(canvasToken=0)]
  for mutate in adversaries:
   def attack(mutate=mutate):v=copy.deepcopy(ev);mutate(v);proof(v)
   neg(attack,'malformed integrated native source overlay ledger '+canvas)
  # Independent V2 residual reproduced outside the covered interval.
  ordinary=copy.deepcopy(ev);ordinary['interventions']=[];ordinary['captureObservations']=[]
  ordinary['events'][1].update(pointOwnsCanvas=True,pointOwner=canvas)
  ordinary['bindEvents']=[dict(kind='documentary'if canvas==DOC else'desk',canvas=canvas,context=1,currentCanvas=True,documentToken=token,ordinal=5,time=5)]
  pos(capture_observation_owners(ordinary),'ordinary native bound source complete observer ledger '+canvas)
  pos(isolated_native_ray_capture(ordinary,*ordinary['events']),'ordinary admitted primary native ray exact vendor set '+canvas)
  for field,val in [('pointerId',999),('current','foreign'),('phase',0),('phase',True),('phase',1)]:
   def forged(field=field,val=val):
    c=copy.deepcopy(ordinary['captureCalls'][1]);c['dispatch'][field]=val;global_capture_call(c,ordinary,urls)
   neg(forged,'ordinary global forged native release dispatch '+field+' '+canvas)
  def missing(all_queries=False,drop_camera=False,initial=True):
   q=copy.deepcopy(ordinary)
   if all_queries:
    for v in q['events']:v.pop('pointerCapture',None)
    q['captureCalls']=[]
   else:q['events'][0 if initial else 1].pop('pointerCapture')
   if drop_camera:q['events'][0].pop('camera',None)
   capture_observation_owners(q)
  neg(lambda:missing(True),'ordinary source entire required capture ledger absent '+canvas)
  neg(lambda:missing(False,True),'known bound source initial query absent despite prior binding '+canvas)
  neg(lambda:missing(initial=False),'ordinary native matching release query missing '+canvas)
  def missing_call():
   q=copy.deepcopy(ordinary);q['captureCalls']=[];isolated_native_ray_capture(q,*q['events'])
  neg(missing_call,'healthy named native ray no actual vendor set '+canvas)
  generic=copy.deepcopy(ordinary);generic['events']=[];generic['captureCalls']=[]
  for e in ordinary['events']:
   v=copy.deepcopy(e);v.update(id='BODY',tag='BODY',canvasCurrent=None,pointOwnsCanvas=False,pointOwner='BODY');v.pop('pointerCapture');v.pop('camera',None);generic['events'].append(v)
  pos(capture_observation_owners(generic),'generic BODY pointer gesture has no source capture query '+canvas)
  for typ,target,current,phase in [('blur','window','window',2),('visibilitychange','document','document',2),('visibilitychange','document','window',1),('pagehide','window','window',2),('pagehide','document','window',2)]:
   q=copy.deepcopy(ordinary);v=q['events'][1];v.update(type=typ,id=target);v.pop('pointerId');c=q['captureCalls'][1];c['dispatch'].update(eventType=typ,target=target,current=current,phase=phase,pointerId=None)
   pos(global_capture_call(c,q,urls),'legitimate nonpointer source retirement '+typ+' '+canvas)
  for current,phase in [('window',1),('document',2),('foreign',2)]:
   def bad_pagehide(current=current,phase=phase):
    q=copy.deepcopy(ordinary);v=q['events'][1];v.update(type='pagehide',id='document',targetDocument=True);v.pop('pointerId');c=q['captureCalls'][1];c['dispatch'].update(eventType='pagehide',target='document',current=current,phase=phase,pointerId=None);global_capture_call(c,q,urls)
   neg(bad_pagehide,'pagehide document legacy target only actual Window at-target phase '+canvas)
  c=copy.deepcopy(ordinary['captureCalls'][1]);c['dispatch']=None;pos(global_capture_call(c,ordinary,urls),'genuine source async retirement without current dispatch '+canvas)
 # Exact structurally modeled emitted source and pinned vendor capture sites.
 import tempfile
 with tempfile.TemporaryDirectory()as tmp:
  root=pathlib.Path(tmp);compiled=root/'compiled';paths=compiled/'raw'/'_astro';paths.mkdir(parents=True)
  vendor='/_astro/OrbitControls.sample.js';review='/_astro/review.astro_astro_type_script_index_0_lang.sample.js';o=compiled/'raw'/vendor.lstrip('/');w=compiled/'raw'/review.lstrip('/')
  src='export function f(p){this.domElement.setPointerCapture(p.pointerId);this.domElement.releasePointerCapture(p.pointerId)}'
  other='import {f} from "./OrbitControls.sample.js";export function r(c,ids){for(const p of ids)try{c.hasPointerCapture(p)&&c.releasePointerCapture(p)}catch(e){if(e?.name!=="NotFoundError")throw e}};const text="setPointerCapture";'
  sites=[dict(file=review,kind=k,phase=v)for k,v in [('documentary','render'),('documentary','ray'),('desk','trayLabel'),('desk','render'),('desk','ray'),('desk','write'),('desk','blob')]]
  def fixture(v=src,code=other,foreign=None,change=None):
   o.write_text(v);w.write_text(code);fs={}
   for q,pth in ((vendor,o),(review,w)):
    b=pth.read_bytes();fs[q]=dict(bytes=len(b),sha256=SHA(b),edges=[])
   fs[review]['edges']=[dict(parent=review,path=vendor,kind='esm-static')]
   if foreign is not None:
    q,txt=foreign;pth=compiled/'raw'/q.lstrip('/');pth.write_text(txt);b=pth.read_bytes();fs[q]=dict(bytes=len(b),sha256=SHA(b),edges=[]);fs[review]['edges'].append(dict(parent=review,path=q,kind='esm-static'))
   row=dict(file=review,bytes=fs[review]['bytes'],sha256=fs[review]['sha256']);candidate=[dict(row,classes=['documentary','desk','state'])];manifest=[dict(row,accepted=copy.deepcopy(sites))]
   graph=dict(entry=ENTRY,files=fs)
   if change:change(graph,candidate,manifest)
   for name,value in (('route-graph.json',graph),('candidate-manifest.json',candidate),('manifest.json',manifest)):(compiled/name).write_text(json.dumps(value))
   capture_site_index.cache_clear();return capture_site_index(str(compiled))
  idx=fixture();pos(idx[vendor]['rows']==[['setPointerCapture',1,src.index('this.domElement.setPointerCapture')+1,src.index(';')],['releasePointerCapture',1,src.index('this.domElement.releasePointerCapture')+1,src.index('}')]]and idx[review]['rows']==[['releasePointerCapture',1,other.index('c.releasePointerCapture')+1,other.index('}',other.index('c.releasePointerCapture'))]],'exact independently parsed current bundled release and vendor capture call ranges')
  neg(lambda:fixture(code=other+';r.setPointerCapture(2)'),'independent AST rejects unexpected additional source native method')
  neg(lambda:fixture(foreign=('/_astro/OrbitControls.foreign.js',src)),'independent graph rejects duplicate emitted camera vendor')
  neg(lambda:fixture(foreign=('/_astro/foreign.js','export function h(c,p){c.releasePointerCapture(p)}')),'independent full emitted graph rejects foreign native capture call')
  neg(lambda:fixture(code=other.replace('c.hasPointerCapture(p)&&','')),'bundled native release without exact source hasPointerCapture guard')
  neg(lambda:fixture(code=other.replace('c.releasePointerCapture(p)','c.releasePointerCapture(99)')),'bundled native release wrong pointer identifier')
  neg(lambda:fixture(code=other.replace('NotFoundError','OtherError')),'bundled native release wrong exact source caught exception')
  neg(lambda:fixture(change=lambda g,c,m:c[0].update(classes=['desk'])),'foreign emitted review classification')
  neg(lambda:fixture(change=lambda g,c,m:m[0]['accepted'].pop()),'absent current source scanner site')
  neg(lambda:fixture(change=lambda g,c,m:g['files'][review]['edges'].clear()),'unrooted emitted camera vendor')
  capture_site_index.cache_clear()
 # Upright source authority style is now explicit; no synthetic oblique.
 q=dict(id='flr-reg-authority',tag='STRONG',style=dict(fontStyle='normal',font='"Twentieth Century", Arial',weight='700'),members=[dict(fontStyle='normal',font='"Twentieth Century", Arial',weight='700')])
 pos(authority_font_style(q),'exact source upright canonical bold authority style')
 for mut in (lambda v:v['style'].update(fontStyle='italic'),lambda v:v['members'][0].update(fontStyle='oblique'),lambda v:v['members'][0].update(weight='400'),lambda v:v['style'].update(font='Other'),lambda v:v.update(id='foreign')):
  def bad(mut=mut):v=copy.deepcopy(q);mut(v);authority_font_style(v)
  neg(bad,'wrong source authority style or owner')
 # A modeled narrow stage exact camera and plane geometry independently
 # returns true reciprocal corner-ray misses. This isn't a native FL300 claim.
 position,target=DIRECT_VIEWS['stage'];B=DIRECT_BOUNDS['stage'];zz=normalized(sub(position,target));xx=normalized(cross([0,1,0],zz));yy=cross(zz,xx);aspect=325/340
 scale=0.
 for X in (B[0][0],B[1][0]):
  for Y in (B[0][1],B[1][1]):
   for Z in (B[0][2],B[1][2]):
    d=sub([X,Y,Z],position);depth=-sum(a*b for a,b in zip(d,zz));scale=max(scale,abs(sum(a*b for a,b in zip(d,xx)))/(depth*aspect),abs(sum(a*b for a,b in zip(d,yy)))/depth)
 fov=max(40,math.degrees(2*math.atan(scale/.88)));f=1/math.tan(math.radians(fov)/2);n=.006;far=15;pp=[f/aspect,0,0,0,0,f,0,0,0,0,-(far+n)/(far-n),-1,0,0,-2*far*n/(far-n),0]
 inv=[1/pp[0],0,0,0,0,1/pp[5],0,0,0,0,0,1/pp[14],0,0,-1,pp[10]/pp[14]]
 cam=dict(kind='documentary',asset='direct',rendererCanvas=DOC,nativeLost=False,context=1,scene='S',guardPreview='false',headPreview='false',rect=dict(x=25,y=251.765625,width=325,height=340,right=350,bottom=591.765625),backing=[325,340],pixelRatio=1,aspect=aspect,zoom=1,fov=fov,position=position,matrix=[*xx,0,*yy,0,*zz,0,*position,1],projection=pp,inverse=inv)
 clip=[25,251,350,592];I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
 def stage_plane(right):
  pts=[]
  for px,py in [(-20,-20),(right,-20),(right,360),(-20,360)]:
   o,d=independent_ray(cam,px+clip[0],py+clip[1]);t=-1/sum(a*b for a,b in zip(d,zz));pts.extend(a+b*t for a,b in zip(o,d))
  return dict(kind='documentary',asset='direct',scene='S',context=1,meshes=[dict(visible=True,itemSize=3,side=2,inverse=I,position=pts,index=[0,1,2,0,2,3],name='modeled source plane',uuid='M')])
 g=stage_plane(310);im=Image.new('RGB',(325,341),matte_palette('light'));other=Image.new('RGB',(325,341),matte_palette('dark'));ImageDraw.Draw(im).rectangle((0,0,309,340),fill=(66,60,54));ImageDraw.Draw(other).rectangle((0,0,309,340),fill=(110,100,90))
 a=dict(theme='light',client=[375,829]);row=dict(name='light-direct-stage',clip=clip)
 pos(narrow_stage_matte(im,row,a,cam,g,other,'dark',{}),'modeled current direct-stage independent paired reciprocal background')
 for which in ('source','other'):
  def bad(which=which):
   i0=im.copy();i1=other.copy();(i0 if which=='source'else i1).putpixel((320,4),(255,0,255));narrow_stage_matte(i0,row,a,cam,g,i1,'dark',{})
  neg(bad,'exact source/other-theme predicted reciprocal matte corruption')
 neg(lambda:narrow_stage_matte(im,row,a,cam,stage_plane(350),other,'dark',{}),'independent no source reciprocal background despite raster matte')
 neg(lambda:narrow_stage_matte(im,dict(row,name='light-direct-head'),a,cam,g,other,'dark',{}),'no blanket matte waiver for other model preset')
 neg(lambda:narrow_stage_matte(im,row,dict(a,client=[305,829]),cam,g,other,'dark',{}),'no blanket matte waiver for unproved viewport')
 neg(lambda:narrow_stage_matte(im,row,a,dict(cam,context=99),g,other,'dark',{}),'no foreign source graphics context matte')
 # Complete global capture ordinal join with external source evidence.
 tr=[dict(documents=[dict(evidence=ev)])]
 pos(capture_external_ordinals(tr,[dict(documentToken=token,ordinal=10)],[dict(documentToken=token,ordinal=11)]),'exact independent external source observation ordinal disjoint from global native ledger')
 for n in (21,22,23,24,28,29,41,42,43,44,45,46,58,59):
  neg(lambda n=n:capture_external_ordinals(tr,[dict(documentToken=token,ordinal=n)],[]),'external native observation cannot alias global capture receipt')
 # Native-shaped actual cached Page root, context, parsed source, lexical
 # wire and physical pause/resume. No browser emulation is claimed here.
 origin='http://127.0.0.1:4000';blank=dict(id='F',loaderId='BL',url='about:blank');f=dict(id='F',loaderId='L',url=origin+ROOT)
 ctx=dict(id=1,origin=origin,auxData=dict(isDefault=True,type='default',frameId='F'))
 script=dict(scriptId='S',url=origin+'/_astro/source.js',isModule=True,executionContextId=1,executionContextAuxData=ctx['auxData'],hash='h')
 events=[dict(kind=k,ordinal=i,observedNs=i*10,params=v)for i,(k,v)in enumerate([('initialTree',dict(frameTree=dict(frame=blank))),('Page.frameStartedLoading',dict(frameId='F')),('Page.frameNavigated',dict(frame=f)),('Runtime.executionContextCreated',dict(context=ctx)),('Debugger.scriptParsed',script),('unpausedTreeQuery',dict(frameEventOrdinal=3,frame=f,paused=False,activePauseOrdinal=None,queryCallNs=60)),('unpausedTreeConfirm',dict(tree=dict(frameTree=dict(frame=f)),frameEventOrdinal=3,queryEventOrdinal=6,queryCallNs=60,responseActivePauseOrdinal=None)),('unpausedTreeReturn',dict(frameEventOrdinal=3,queryEventOrdinal=6,responseEventOrdinal=7,paused=False,activePauseOrdinal=None))],1)]
 loc=dict(scriptId='S',lineNumber=0,columnNumber=4);site=dict(kind='desk')
 wire='{"scene":"S","context":1}';b=dict(actualBytes=99,actualSha='a'*64,pauseOrdinal=1,breakpoint='BP',location=loc,context=ctx,script=script,frame='F',loader='L',documentURL=f['url'],frameEventOrdinal=3,contextEventOrdinal=4,scriptEventOrdinal=5,bindingJSON=wire,binding=json.loads(wire),site=site)
 pause=dict(ordinal=1,observedNs=61,resumedNs=65,reason='other',data=None,hitBreakpoints=['BP'],location=loc,frameEventOrdinal=3,contextEventOrdinal=4,scriptEventOrdinal=5,frame='F',loader='L',url=f['url'],executionContextId=1,resume={})
 p=dict(origin=origin,frameEvents=events,pauseEvents=[pause],contexts=[ctx],scripts=[script],paused=False,frameCache=f,frameCacheOrdinal=3,framePending=False,liveContexts={'1':ctx},documents=[dict(frame=f,terminal=dict(executionContext=1))],scriptSources={'S':dict(bytes=99,sha='a'*64)},binds=[b],nativeHits=[],breakpoints=[dict(site=site,result=dict(breakpointId='BP'))])
 pos(native_navigation(p,'normal'),'exact modeled native cached root physical pause and lossless current lexical receipt')
 overlap=copy.deepcopy(p);overlap['frameEvents'][6].update(observedNs=63);overlap['frameEvents'][6]['params'].update(responseActivePauseOrdinal=1);pos(native_navigation(overlap,'normal'),'actual previously invoked Page query response delivered during later physical debugger pause')
 for mut in (lambda v:v['frameEvents'][6]['params'].update(responseActivePauseOrdinal=None),lambda v:v['frameEvents'][6]['params'].update(responseActivePauseOrdinal=True),lambda v:v['frameEvents'][6]['params'].update(responseActivePauseOrdinal=2),lambda v:v['frameEvents'][6]['params']['tree']['frameTree']['frame'].update(loaderId='foreign'),lambda v:v['frameEvents'][7].update(observedNs=64),lambda v:v['frameEvents'][7]['params'].update(paused=True),lambda v:v['frameEvents'][7]['params'].update(responseEventOrdinal=6),lambda v:v['frameEvents'].pop()):
  def bad(mut=mut):v=copy.deepcopy(overlap);mut(v);native_navigation(v,'normal')
  neg(bad,'malformed already issued response native current pause identity or loader')
 for mutate in [
  lambda q:q['pauseEvents'][0].update(frameEventOrdinal=1),
  lambda q:q['pauseEvents'][0].update(contextEventOrdinal=5),
  lambda q:q['pauseEvents'][0].update(scriptEventOrdinal=6),
  lambda q:q['pauseEvents'][0].update(resume=None),
  lambda q:q['pauseEvents'][0].update(resumedNs=46_000_000_052),
  lambda q:q['pauseEvents'][0].update(hitBreakpoints=['OTHER']),
  lambda q:q['pauseEvents'][0].update(executionContextId=99),
  lambda q:q['binds'][0].update(bindingJSON='{"scene":"S","scene":"S","context":1}'),
  lambda q:q['binds'][0].update(bindingJSON='{"scene":"FOREIGN","context":1}'),
  lambda q:q['frameEvents'][6].update(observedNs=63),
  lambda q:q['frameEvents'][5]['params'].update(frameEventOrdinal=1),
  lambda q:(q['frameEvents'][5].update(observedNs=62),q['frameEvents'][5]['params'].update(queryCallNs=62),q['frameEvents'][6]['params'].update(queryCallNs=62)),
  lambda q:q['frameEvents'][5]['params'].update(paused=True),
  lambda q:q['frameEvents'][5]['params'].update(activePauseOrdinal=1),
  lambda q:q['frameEvents'][6]['params'].update(queryEventOrdinal=3),
  lambda q:q['frameEvents'][6]['params'].update(queryCallNs=11),
  lambda q:q['frameEvents'][6]['params'].update(responseActivePauseOrdinal=1),
  lambda q:q.update(frameCache=dict(q['frameCache'],loaderId='FOREIGN')),
  lambda q:q.update(framePending=True),
  lambda q:q.update(paused=True),
  lambda q:q.update(liveContexts={}),
  lambda q:q['documents'].clear(),
  lambda q:q['documents'][0]['terminal'].update(executionContext=99),
  lambda q:q['scriptSources']['S'].update(bytes=100),
  lambda q:q['scriptSources'].update(FOREIGN=dict(bytes=99,sha='a'*64)),
  lambda q:q['breakpoints'].clear(),
  lambda q:q['nativeHits'].append(copy.deepcopy(q['binds'][0]))]:
  def attack(mutate=mutate):v=copy.deepcopy(p);mutate(v);native_navigation(v,'normal')
  neg(attack,'malformed physical native Page cache/pause receipt')
 print(json.dumps({'positive':positive,'negative':negative}))

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--selftest',action='store_true');ap.add_argument('--input');ap.add_argument('--jobs');ap.add_argument('--revision');ap.add_argument('--run');ap.add_argument('--independent');ap.add_argument('--prior-root');ap.add_argument('--prior-check-only',action='store_true');ap.add_argument('--prior2-root');ap.add_argument('--prior2-check-only',action='store_true');a=ap.parse_args()
 if a.selftest:selftest();return
 need(a.independent,'exact independently rebuilt current source required');ind=pathlib.Path(a.independent)
 if a.prior2_check_only:
  need(a.prior2_root,'exact retained second official failed history required');print(json.dumps(prior2_history(a.prior2_root,ind)));return
 need(a.prior_root,'exact retained prior official first failure required');marker=prior_history(a.prior_root,ind)
 if a.prior_check_only:print(json.dumps(marker));return
 need(a.prior2_root and prior2_history(a.prior2_root,ind)==PRIOR2_MARK,'exact retained second official failed history before current independent strict union')
 root=pathlib.Path(a.input);jobs=read(a.jobs)['jobs'];need(len(jobs)==14 and len({j['id']for j in jobs})==14,'exact thirteen capture jobs plus strict union');official={j['name']:j for j in jobs};need(set(official)=={'strict-union',*['capture ('+c+')'for c in CASES]},'exact official job roster')
 need({p.name for p in root.iterdir()if p.is_dir()}=={'ficontec-0805-'+c for c in CASES},'exact thirteen actual artifact directories')
 rows=[]
 for case in CASES:
  job=official['capture ('+case+')'];need(job['conclusion']=='success'and str(job['run_id'])==a.run and job['head_sha']==a.revision and job['run_attempt']==1,'official third natural actual capture GREEN '+case)
  d=root/('ficontec-0805-'+case);runner=inventory(d);need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==a.run and runner['GITHUB_SHA']==a.revision and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_REF']==BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64'and bool(runner['RUNNER_NAME']),'exact actual official artifact runner identity')
  rows.append(verify(d,case,a.revision,ind))
 need(len(rows)==13,'all exact actual native case receipts');print(json.dumps({'revision':a.revision,'run':a.run,'rows':rows},indent=2))
if __name__=='__main__':main()
