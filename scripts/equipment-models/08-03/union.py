"""Independent additive actual-native QA verifier. No instrument or biological claim."""
import argparse,base64,copy,functools,hashlib,io,json,math,pathlib,re,sys,urllib.parse,subprocess
from fontTools.ttLib import TTFont
from collections import Counter
from PIL import Image,ImageDraw,ImageFont
from ray import nearest,ray as independent_ray,project,point
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/08-03/review/';ENTRY=ROOT+'index.html'
BRANCH='refs/heads/equipment/qa-08-03-bondtec-third-dc2f26'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BASE_TREE='be02ea4d232a3c6db5989f4f9feedb3854cdd550';SOURCE_TREE='00c50ac9dcfc14f28075a865403ad03038b79b40'
KEY='bts.equipment.08-03.loop-review.v1';DOC='bond-doc-model';DESK='bond-loop-model'
PEER=b'<!doctype html><meta charset="utf-8"><title>Bondtec 5630i QA independent peer</title><p>Independent storage peer only.</p>\n'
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
RISES=(120,240,250,500);ALIGN=('registered','shift-right','quarter-turn');PAIRS=('W1','W2')
PADS=(('D1','A',[-3500,-2200,0]),('P1','A',[3500,-2200,0]),('D2','B',[-3500,2200,0]),('P2','B',[3500,2200,0]))
FIXTURE=dict(id='FRAME_TAB',min=[-600,1600,0],max=[650,2800,220]);RADIUS=12.5
def state(raw):
 if raw is None:return dict(schema='bts.bondtec.loop-review.v1',equipment='08-03',revision=0,rise=120,alignment='registered',selected='W2',seated=True,applied=True)
 need(type(raw)is str,'canonical fictional loop');s=json.loads(raw,object_pairs_hook=unique_pairs)
 need(type(s)is dict and list(s)==['schema','equipment','revision','rise','alignment','selected','seated','applied']and s['schema']=='bts.bondtec.loop-review.v1'and s['equipment']=='08-03'and type(s['revision'])is int and 0<=s['revision']<=2**53-1 and type(s['rise'])is int and s['rise']in RISES and s['alignment']in ALIGN and s['selected']in PAIRS and type(s['seated'])is type(s['applied'])is bool and (s['seated']or not s['applied'])and canonical(s)==raw,'strict canonical fictional loop state')
 return s
def transition(s,a):
 need(type(a)is list and len(a)in(1,2)and s['revision']<2**53-1,'exact typed loop action');v=dict(s,revision=s['revision']+1);k=a[0];arg=a[1]if len(a)==2 else None
 if k=='wire':need(arg in PAIRS,'known wire');v['selected']=arg
 elif k=='rise':need(type(arg)is int and arg in RISES,'known rise');v['rise']=arg
 elif k=='alignment':need(arg in ALIGN,'known transform');v.update(alignment=arg,applied=False)
 elif k=='seat':need(len(a)==1,'exact seat');v.update(seated=not v['seated'],applied=False)
 elif k=='align':need(len(a)==1 and v['seated'],'exact confirm seated fictional coupon');v['applied']=True
 elif k=='reset':need(len(a)==1,'exact reset');v=dict(state(None),revision=v['revision'])
 else:need(False,'unsupported loop action')
 return state(canonical(v))
def transform(p,k):
 x,y,z=p;return [x,y,z]if k=='registered'else[x+400,y,z]if k=='shift-right'else[-y,x,z]
def linepoint(a,b,h,t):return [(1-t)*a[i]+t*b[i]+(4*h*t*(1-t)if i==2 else 0)for i in range(3)]
def geometry_clearance(a,b,h):
 bounds=[[-612.5,662.5],[1587.5,2812.5]]
 def inside(t):return all(bounds[i][0]-1e-10<=linepoint(a,b,h,t)[i]<=bounds[i][1]+1e-10 for i in range(2))
 cuts=[0.,1.]
 for i in range(2):
  if a[i]!=b[i]:
   for v in bounds[i]:
    t=(v-a[i])/(b[i]-a[i])
    if 0<=t<=1:cuts.append(t)
 cuts.sort();accepted=[t for t in cuts if inside(t)]
 for x,y in zip(cuts,cuts[1:]):
  if inside((x+y)/2):accepted.extend((x,y))
 if not accepted:return dict(interval=None,zRange=None,verticalMargin=None,overlap=False,cause='No horizontal overlap')
 lo,hi=min(accepted),max(accepted);v=(b[2]-a[2]+4*h)/(8*h);z=[linepoint(a,b,h,t)[2]for t in (lo,hi)];L=min(z);H=max(z+([linepoint(a,b,h,v)[2]]if lo<=v<=hi else []));margin=max(L-232.5,-12.5-H)
 return dict(interval=[lo,hi],zRange=[L,H],verticalMargin=margin,overlap=margin<=0,cause='Expanded fixture overlap'if margin<=0 else'Separated in Z')
def report(s):
 ps=[dict(id=id,net=net,design=p,position=transform(p,s['alignment']))for id,net,p in PADS];wires=[];edges=[]
 for i,id in enumerate(PAIRS):
  a,b=ps[2*i:2*i+2];q=geometry_clearance(a['position'],b['position'],s['rise']);eligible=s['seated']and s['applied']and not q['overlap']
  w=dict(id=id,from_=a['id'],to=b['id'],net=a['net'],eligible=eligible,**q,path=[linepoint(a['position'],b['position'],s['rise'],j/64)for j in range(65)]);w['from']=w.pop('from_');wires.append(w)
  if eligible:edges.append({'wire':id,'from':a['id'],'to':b['id'],'net':a['net']})
 return dict(schema='bts.bondtec.loop-review-report.v1',equipment='08-03',revision=s['revision'],pads=ps,wires=wires,edges=edges,selected=next(w for w in wires if w['id']==s['selected']),fixture=FIXTURE,radius=RADIUS,scope='Virtual nominal geometric planning of a fixed fictional coupon only. No actual instrument command, material strength, continuity measurement, wire sag, deformation, tool/neighbor collisions, or calibrated production prediction.',measured=False,calibrated=False,note='Derived read-only report. Only canonical state is portable.')
def drawing_view(s):return s['documentary']['part']
DIRECT_PARTS={'67':('5600i base','front'),'72':('5630i scarlet head','head'),'70':('Camera objective','head'),'75':('Transducer block','head'),'77':('Wedge tool','head'),'80':('Wire spool hub','head'),'111':('Workholder','stage'),'90':('Mechanical clamp','stage'),'63':('Inert coupon','stage'),'113':('XY stage','stage'),'60':('External display','console'),'56':('Keyboard','console'),'94':('Rear service panel','rear')}
HISTORY_PARTS={'1':('Historical chassis','front'),'84':('Historical scarlet head','head'),'67':('Historical camera','head'),'73':('Historical transducer','head'),'77':('Historical wedge barrel','head'),'69':('Historical spool','head'),'4':('Historical workplate','stage'),'48':('Historical clamp knob','stage'),'94':('Historical joystick key','stage'),'159':('Historical trace key','front'),'182':('Historical LCD','console'),'123':('Historical rear I/O','rear')}
def parts(asset):return DIRECT_PARTS if asset=='direct'else HISTORY_PARTS
PART_INFO={'direct': {'67': '5600i base · Original nominal envelope; body seams and internal layout inferred.', '72': '5630i scarlet head · Original simplified wedge-wedge head cap from OEM photograph.', '70': 'Camera objective · Original schematic optical assembly; optical performance not modeled.', '75': 'Transducer block · Illustrative static block; no ultrasonic actuation.', '77': 'Wedge tool · Original nominal 25.4 mm tool geometry; no force or deformation.', '80': 'Wire spool hub · Static original spool representation; feed mechanics unmodeled.', '111': 'Workholder · Original approximate 100 mm chuck; shape and mount inferred.', '90': 'Mechanical clamp · Original static inferred jaw; clamping forces unmodeled.', '63': 'Inert coupon · Original fictional substrate, not an electronic device.', '113': 'XY stage · Original simplified schematic stage; not calibrated positioning.', '60': 'External display · Original blank virtual console geometry.', '56': 'Keyboard · Original separate console, approximate geometry.', '94': 'Rear service panel · Original inferred rear I/O arrangement, inspection only.'}, 'history': {'1': 'Historical chassis · Original Palace installed passive body, not a dimensional scan.', '84': 'Historical scarlet head · Historical passive alternate visual representation.', '67': 'Historical camera · Historical passive model, no optics.', '73': 'Historical transducer · De-energized passive hardware representation.', '77': 'Historical wedge barrel · Historical visible nominal 25.4 mm wedge element.', '69': 'Historical spool · Dummy spool, passive.', '4': 'Historical workplate · Historical perforated workplate rendering; no clamp operation.', '48': 'Historical clamp knob · Passive control-shaped surface, not connected to any real mechanism.', '94': 'Historical joystick key · Passive control-shaped surface, no command.', '159': 'Historical trace key · Passive control-shaped surface, no actual firmware.', '182': 'Historical LCD · Historical original unpowered console representation.', '123': 'Historical rear I/O · Historical original inferred passive rear panel.'}}
PART_STATUS={'direct':'3D asset loaded · Original metric GLB loaded. Original nominal direct model, no operational controls.','history':'Installed Palace geometry loaded in its original metric coordinates. Part selection only.'}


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
 want=expected['texts'];rows=[m for m in g['meshes']if m.get('texture') is not None];need(len(rows)==len(want)==17 and {m['name']for m in rows}==set(want)and len({m['uuid']for m in rows})==len({m['texture']['texture']for m in rows})==17,'exact complete seventeen source label meshes and unique textures')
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
 need(len({x[0]for x in events})==len(events),'all seventeen globally unique actual source document paint/border/measure/fill ordinals')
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
 rows=actual['meshes'];asset=geometry_asset(actual);want=expected['geometry'][asset]
 need(len(rows)==len(want)and len({m['uuid']for m in rows})==len(rows)and len({tuple(m['path'])for m in rows})==len(rows),'exact native complete mesh and owner path roster')
 s=state(actual['raw'])if asset=='desk'else None;r=report(s)if s else None
 shifted=expected['layouts'][str(s['rise'])+':'+s['alignment']]if s else {}
 textures=expected['texts']if s else {}
 for m,w in zip(rows,want):
  n=w['name'];visible=w['visible']
  if s and n in shifted:visible=s['seated']
  need(m['visible']is visible and m['name']==n and m['originalName']==w['originalName']and m['itemSize']==w['itemSize']==3 and m['side']==w['side']and m['index']==w['index'],'exact original/source mesh primitive/visibility '+n)
  x=shifted.get(n,w);need(m['position']==w['position']and m['uv']==w['uv']and equal_numeric(m['matrix'],x['matrix'])and equal_numeric(m['inverse'],x['inverse']),'exact native independent vertex/UV/transform '+n)
  color=w['material']
  if s and ' plan segment 'in n:
   id=n.split(' ')[0];row=next(q for q in r['wires']if q['id']==id)
   color=('a05d39'if id==s['selected']else'647c83')if row['overlap']else('d6ad6a'if id==s['selected']else'a97a39')
  elif s and (n.startswith(('Wire_','Rise_','Align_'))or n in('Seat_coupon','Confirm_alignment')):
   selected=n=='Wire_'+s['selected']or n=='Rise_'+str(s['rise'])or n=='Align_'+s['alignment']or n=='Seat_coupon'and s['seated']or n=='Confirm_alignment'and s['applied'];color='d6ad6a'if selected else'9c8060'
  need(m['material']==color,'exact native source material '+n)
  if n in textures:texture_pixels(m['texture'],m['uuid'],textures[n])
  elif asset=='history'and n=='mesh_183':
   t=m['texture'];need(t and t['width']==740 and t['height']==225 and t['imageBitmap']is True and t['sourceImage']is True and t['sourceMesh']==m['uuid']and t['colorSpace']=='srgb'and t['flipY']is False and type(t['texture'])is str,'exact original installed embedded bitmap on unnamed source mesh')
  else:need(m.get('texture')is None,'no foreign source texture '+n)
 if asset=='desk':texture_roster(actual,expected)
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
DIRECT_VIEWS={'whole':([1.27,.88,1.79],[.27,.30,0]),'front':([.62,.63,1.35],[0,.34,0]),'rear':([-.31,.63,-1.31],[0,.34,0]),'stage':([.23,.38,.46],[0,.216,.084]),'head':([.35,.51,.63],[0,.38,.032]),'console':([1.02,.68,.86],[.62,.27,.02])}
MD=[[-.3501,-.0001,-.3251],[.3501,.7001,.3281]];MH=[[-.5101,.8999,-1.1051],[.1901,1.6018,-.4549]]
DIRECT_BOUNDS={'whole':[[-.3501,-.0001,-.3251],[.8796,.7001,.3281]],'front':MD,'rear':MD,'stage':[[-.095,.165,-.013],[.095,.255,.180]],'head':[[-.135,.218,-.052],[.123,.532,.114]],'console':[[.37,0,-.09],[.88,.546,.14]]}
HISTORY_BOUNDS={'whole':[[-.5101,.8999,-1.1051],[.7196,1.6018,-.4549]],'front':MH,'rear':MH,'stage':[[-.250,1.05,-.78],[.093,1.185,-.58]],'head':[[-.25,1.148,-.765],[-.057,1.446,-.61]],'console':[[.20,.90,-.90],[.72,1.445,-.65]]}
HISTORY_VIEWS={k:tuple([a+b for a,b in zip(v,[-.16,.9,-.78])]for v in pair)for k,pair in DIRECT_VIEWS.items()}
DESK_VIEWS={'overview':([.91,.79,1.10],[0,.10,0]),'cards':([.015,1.35,.42],[0,.06,0])}
def preset(c,kind,view):
 asset=c.get('asset');poses=DIRECT_VIEWS if kind=='documentary'and asset=='direct'else HISTORY_VIEWS if kind=='documentary'and asset=='history'else DESK_VIEWS
 B=DIRECT_BOUNDS[view]if poses is DIRECT_VIEWS else HISTORY_BOUNDS[view]if poses is HISTORY_VIEWS else[[-.62,0,-.53],[.62,.25,.53]]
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
 _,d,ev=doc(transport,s);need(s['rawUnits']==units(s['raw'])and type(s['ordinal'])is int and s['writes']==sum(w['ordinal']<s['ordinal']for w in ev['writes']),'exact native raw/write prefix')
 if s['url'].endswith('/qa-peer.html'):return
 l=s['ledger'];q=s['documentary']
 if l['wire']is None:return
 if q['part']not in (None,''):
  need(q['assetMode']in('direct','history')and q['part']in parts(q['assetMode'])and q['partInfo'].startswith(parts(q['assetMode'])[q['part']][0]+' · '),'exact current documentary raw source identity')
 if l['reading']=='No verified loop plan.':
  need(case=='integrity'and s['raw']=='wrong\x00\ud800\n'and l['authority']=='Read only'and l['modelHidden']is True and l['chartHidden']is True and l['rise']==l['alignment']==l['wire']==''and l['records']==[]and l['comparison']=='Current candidate geometry unknown.'and l['selection']=='No current coupon or alignment.'and l['chartNote']=='No verified plan to display.'and all(l[k]is True for k in('controls','save','report','file','seat','align'))and s['graphics'][DESK].get('draws',0)==0,'initial corrupt source has explicitly unknown geometry and no fabricated current state')
  return
 last=l['reading'].startswith('Last verified snapshot, not current · ')
 if last:
  need(l['authority']=='Read only'and l['chartNote']=='Last verified geometry only; current stored plan unknown.'and l['modelHidden']is False,'exact last-verified source geometry, not current')
  changes=[x for x in ev['events']if x['type']=='storage'and x['stage']=='early'and x['ordinal']<s['ordinal']and x['trusted']is True and x.get('storageLocal')is True and x.get('key')==KEY and x.get('targetWindow')is True]
  need(changes,'last verified presentation requires actual native retirement or peer')
  owned=[x for x in changes if x.get('lease')is not None and x['lease']==lease_at(ev,x['ordinal'])];v=state((owned[0]if owned else changes[-1])['oldValue'])
 else:v=state(s['raw'])
 r=report(v);p=r['selected'];prefix='Last verified snapshot, not current · 'if last else''
 need(l['modelHidden']is False and l['chartHidden']is False and (l['rise'],l['alignment'],l['wire'])==(str(v['rise']),v['alignment'],v['selected']),'exact current source selectors and chart geometry')
 need(l['reading']==prefix+p['id']+' · '+('Expanded fixture overlap'if p['overlap']else'No expanded fixture overlap')+' · revision '+str(v['revision']),'exact independent fictional loop readout')
 want=prefix+('No horizontal slab intersection.'if p['verticalMargin']is None else 'Signed vertical separation '+format(p['verticalMargin'],'.3f')+' virtual µm (positive separated; nonpositive overlaps).')
 need(l['comparison']==want,'exact signed independent continuous geometry readout')
 edge=len(r['edges']);selection=prefix+('Coupon seated'if v['seated']else'Coupon absent')+' · '+('Fictional alignment confirmed'if v['applied']else'Alignment unconfirmed')+' · '+str(edge)+' declared eligible '+('edge'if edge==1 else'edges')+'. No continuity measured.'
 need(l['selection']==selection and l['seatText']==('Remove fictional coupon'if v['seated']else'Seat fictional coupon'),'exact virtual eligibility and seat state')
 need(l['records']==[[w['id'],w['from']+' → '+w['to'],w['net'],w['cause'],'N/A'if w['verticalMargin']is None else format(w['verticalMargin'],'.3f'),'Eligible'if w['eligible']else'Not eligible']for w in r['wires']],'exact native derived line table')
 admitted=l['authority']=='Exclusive writer'
 need(l['seat']is(not admitted)and l['align']is(not admitted or not v['seated']),'exact source controlled seat and align')
 if admitted:
  need(not last and all(l[k]is False for k in ('controls','save','report','file'))and s['lease']==lease_at(ev,s['ordinal'])and s['lease']is not None and len([x for x in s['locks']['held']if x['name']==KEY and x['mode']=='exclusive'])==1,'sole current native source exclusive writer')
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
    method=e.get('loaderMethod');valid=(method=='loadAsync'and path=='/equipment/08-03/bondtec-5630i.glb')or(method=='fetch'and path=='/simulations/crystal-palace/working-models/08-03.glb.gz')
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
  if kind=='other'and not frames and r['type']=='Image'and typ=='html-image'and parent==ENTRY and ROOT in live.get(ENTRY,set())and path in():return True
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
EMBEDDED={'bytes':23140,'sha256':'6d6e7f9ba8d836434cc50fdb30952aae536f32b11f39d50076296b63cbf1d7f0'}
HISTORY_PATH='/simulations/crystal-palace/working-models/08-03.glb.gz'
def embedded_blob_receipt(ev,origin,sites,live):
 rows=[q for q in ev['blobs']if q['type']=='image/png'];need(len(rows)==(1 if HISTORY_PATH in live else 0),'exact source historical image Blob roster')
 if not rows:return None
 q=rows[0];need(re.fullmatch(re.escape('blob:'+origin+'/')+r'[0-9a-f-]{36}',q['url'])and q['size']==EMBEDDED['bytes']and q['units']==units(q['raw']),'actual same document embedded image Blob URL/bytes')
 raw=base64.b64decode(q['base64'],validate=True);need(dict(bytes=len(raw),sha256=SHA(raw))==EMBEDDED,'exact retained original GLB embedded PNG bytes')
 source_stack(q['stack'],sites,'embeddedBlob','vendor',origin)
 need(len(q.get('revocations',[]))==1 and q['revocations'][0]['documentToken']==ev['documentToken']and q['ordinal']<q['revocations'][0]['ordinal'],'actual exact native loader Blob revocation')
 return q
def embedded_resource(r,v,fin,a,b,origin,build,docurl,live,q,frame):
 need(q and r['url']==q['url']==v['url']and r['method']=='GET'and r['type']==v['type']=='Fetch'and v['status']==200 and r['loaderId']==v['loaderId']==frame['loaderId']and r['frameId']==v['frameId']==frame['id']and r['documentURL']==docurl,'exact source original bitmap native request context and resource type')
 native_transport_order(r,v,fin)
 need(a.get('path')==b.get('path')=='source-embedded-png'and dict(bytes=a.get('bytes'),sha256=a.get('sha256'))==dict(bytes=b.get('bytes'),sha256=b.get('sha256'))==EMBEDDED and a.get('representation')=='base64','exact received embedded PNG body')
 frames=initiator_frames(r['initiator']);need(r['initiator']['type']=='script'and any(f.get('url','').startswith(origin+'/_astro/')and any(k.startswith(('/_astro/three.core.','/_astro/three.module.','/_astro/GLTFLoader.'))and f['url']==origin+k and k in live and k in build for k in build)for f in frames),'actual embedded image initiator joins exact same-document admitted Three module')
 return True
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
    r,v=req[j],resp[j]
    if r['url'].startswith('blob:'):continue
    path,requestURL=source_path(r['url'],origin);want={'bytes':len(PEER),'sha256':SHA(PEER)}if path=='/qa-peer.html'else build.get(path)
    need(want and r['method']=='GET'and r['url']==v['url']and v['status']==200 and body[j]['path']==server[j]['path']==path and (body[j]['bytes'],body[j]['sha256'])==(server[j]['bytes'],server[j]['sha256'])==(want['bytes'],want['sha256']),'same document native observed exact parent body')
    live.setdefault(path,set()).add(requestURL)
    if r['type']==v['type']=='Script':moduleBodies.setdefault(r['url'],[]).append((body[j]['bytes'],body[j]['sha256']))
   blob=embedded_blob_receipt(ev,origin,sites,live);blobIds=[j for j in d['ids']if req[j]['url'].startswith('blob:')];need(len(blobIds)<=1,'at most one actual original embedded PNG request')
   for j in d['ids']:
    r=req[j]
    if j in blobIds:
     embedded_resource(r,resp[j],fin[j],body[j],server[j],origin,build,url,live,blob,frame);continue
    path=check_resource(r,resp[j],fin[j],body[j],server[j],origin,build,url,live)
    need((r['loaderId']==frame['loaderId']and r['frameId']==frame['id']and r['documentURL']==url)or(path in ICONS and r['documentURL'] in (url,'')),'current native owning document/loader/frame')
   ids.update(d['ids']);total+=len(d['ids'])
   need(any(req[j]['type']=='Document'and req[j]['url']==url for j in d['ids']),'native current document body mandatory')
   if url.endswith(ROOT):
    binds=[b for b in p['binds']if b['loader']==frame['loaderId']and b['frame']==frame['id']];need(len(binds)==2 and {x['site']['kind']for x in binds}=={'desk','documentary'},'exact two current native renderer scope bindings')
    if case=='gl' and not terminal['documentary']['ready']:need(False,'terminal GL document must recover')
    need(any(body[j]['path']=='/equipment/08-03/bondtec-5630i.glb'for j in d['ids']),'actual original documentary model body')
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
TITLE='F&S Bondtec 5630i · Assembly geometry'
def font_names(path):
 with TTFont(path,lazy=True)as f:return {i:f['name'].getDebugName(i)for i in (1,2,4,6)},dict(f.getBestCmap())
def native_title_fallback(q,v,root,p,d,a):
 # Only the one displayed source H1 member, where the canonical first
 # face is independently proven not to have the Unicode codepoint.
 need(q['rootTag']=='H1'and q['tag']=='H1'and 'pageTitle'in q['classes']and q['text']==TITLE and v['offset']==18 and v['end']==19 and v['char']=='·'and v['node']==0 and v['owner']['tag']=='H1'and v['owner']['path']==[]and v['transform']=='uppercase'and v['font']=='"Futura Book", Arial, sans-serif'and v['weight']=='400','sole exact source H1 fallback member')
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
  if expected==TITLE and v['char']=='·' and v['offset']==18:
   need(root is not None and platform_context is not None,'actual native H1 fallback receipt required');k,size=native_title_fallback(q,v,root,*platform_context)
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
 if (W,H,text,edge,inset)not in ((557,131,'SEAT / REMOVE',3,3),(516,131,'CONFIRM',3,3)):return False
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
 rows=[(i,m)for i,m in enumerate(g['meshes'])if m['name']in expected['texts']];need(len(rows)==17,'exact all seventeen authored plaque meshes')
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
HISTORY_BACKGROUND=((23,40,49),(45,66,61))
def history_footprint(tex,uv):
 # The original pinned glTF has flipY=false, CLAMP_TO_EDGE and
 # LINEAR / LINEAR_MIPMAP_LINEAR. Integrate the actual pixel rectangle
 # and its isotropic mip footprint separately, in original linear RGB.
 W,H=tex.size;lo=[min(p[i]for p in uv)for i in (0,1)];hi=[max(p[i]for p in uv)for i in (0,1)]
 if not(0<=lo[0]<hi[0]<=W and 0<=lo[1]<hi[1]<=H):return None
 cx,cy=(lo[0]+hi[0])/2,(lo[1]+hi[1])/2;radius=max(.5,(hi[0]-lo[0])/2,(hi[1]-lo[1])/2)
 def weighted(l,t,r,b):
  if not(0<=l<r<=W and 0<=t<b<=H):return None
  total=0.;v=[0.,0.,0.];peak=0.;foreground=0.
  for y in range(math.floor(t),math.ceil(b)):
   for x in range(math.floor(l),math.ceil(r)):
    amount=(min(r,x+1)-max(l,x))*(min(b,y+1)-max(t,y));rgb=tex.getpixel((x,y));total+=amount
    for j,c in enumerate(rgb):v[j]+=srgb_linear(c)*amount
    contrast=min(color_distance(rgb,bg)for bg in HISTORY_BACKGROUND);peak=max(peak,contrast)
    if contrast>=65:foreground+=amount
  return ([linear_srgb(a/total)for a in v],peak,foreground/total)if total else None
 a=weighted(*[lo[0],lo[1],hi[0],hi[1]]);b=weighted(cx-radius,cy-radius,cx+radius,cy+radius)
 if not a or not b:return None
 # Select high-information samples from exact original pixels, not a
 # sparse uniform UV grid. The two backdrop colors and contrast-bearing
 # source ink must be represented as genuinely distinct source footprints.
 if all(color_distance(v[0],HISTORY_BACKGROUND[0])<=3 and v[1]<=12 for v in (a,b)):kind='dark'
 elif all(color_distance(v[0],HISTORY_BACKGROUND[1])<=3 and v[1]<=12 for v in (a,b)):kind='green'
 elif all(min(color_distance(v[0],bg)for bg in HISTORY_BACKGROUND)>=24 and v[1]>=65 and v[2]>=.10 for v in (a,b)):kind='ink'
 else:return None
 return kind,a[0],b[0]
def history_pixel_matches(witness,pixel):
 if not witness:return False
 kind,a,b=witness
 # Native trilinear filtering interpolates between footprints. Bound
 # the RGB by source colors and independent means; no unrelated pixel or
 # nearby same-mesh color is eligible.
 if kind in ('dark','green'):return color_distance(pixel,HISTORY_BACKGROUND[0 if kind=='dark'else 1])<=7
 if any(not min(x,y)-13<=p<=max(x,y)+13 for p,x,y in zip(pixel,a,b)):return False
 return min(color_distance(pixel,x)for x in HISTORY_BACKGROUND)>=17
def history_texture_projected(im,clip,c,g,expected):
 rows=[(i,m)for i,m in enumerate(g['meshes'])if m['name']=='mesh_183'and m.get('texture')];need(len(rows)==1,'actual exact original historical display bitmap mesh');idx,m=rows[0]
 tex=Image.open(io.BytesIO(base64.b64decode(expected['source']['embedded']['base64'],validate=True))).convert('RGB');need(tex.size==(740,225)and m['index']==[0,2,1,2,3,1]and m['uv']==[0,1,1,1,0,0,1,0],'exact original historical source PNG and UV topology');W,H=tex.size
 P=[m['position'][i:i+3]for i in range(0,len(m['position']),3)];w=max(p[0]for p in P)-min(p[0]for p in P);h=max(p[1]for p in P)-min(p[1]for p in P)
 # Original source UV is reversed vertically relative to authored plaques.
 def uv(sx,sy):
  p=local_uv(c,m,sx,sy,w,h,W,H)
  return [p[0],H-p[1]]if p else None
 corners=[project(c,point(m['matrix'],p))for p in P];L=max(0,math.floor(min(p[0]for p in corners))-clip[0]);R=min(im.width,math.ceil(max(p[0]for p in corners))-clip[0]);T=max(0,math.floor(min(p[1]for p in corners))-clip[1]);B=min(im.height,math.ceil(max(p[1]for p in corners))-clip[1])
 matches={k:set()for k in ('dark','green','ink')};groups=set()
 # Exact source texture samples are discovered from actual per-screen
 # footprint, not from observed colors. Raster order is staggered across
 # independent tiles so source support cannot come from one patch only.
 candidates=[]
 for py in range(T,B):
  for px in range(L,R):
   sx,sy=clip[0]+px,clip[1]+py;coords=[uv(sx+dx,sy+dy)for dx,dy in ((0,0),(1,0),(1,1),(0,1))]
   if any(v is None for v in coords):continue
   center=uv(sx+.5,sy+.5)
   if not center or not(0<=center[0]<W and 0<=center[1]<H):continue
   col=tex.getpixel((math.floor(center[0]),math.floor(center[1])))
   # Cheap exact source foreground/background filter before actual
   # weighted footprint; only source ink candidates have high contrast.
   tag='dark'if col==HISTORY_BACKGROUND[0]else'green'if col==HISTORY_BACKGROUND[1]else'ink'
   group=(min(3,int(center[0]*4/W)),min(2,int(center[1]*3/H)))
   candidates.append((tag,group,px,py,coords))
 for tag in ('ink','green','dark'):
  grouped={}
  for kind,group,px,py,coords in candidates:
   if kind==tag:grouped.setdefault(group,[]).append((px,py,coords))
  occupied=set()
  for group in sorted(grouped,key=lambda k:(k in groups,k)):
   for px,py,coords in grouped[group]:
    w=history_footprint(tex,coords)
    if not w or w[0]!=tag or not history_pixel_matches(w,im.getpixel((px,py))):continue
    sx,sy=clip[0]+px,clip[1]+py;hits=[nearest(c,g,sx+dx,sy+dy)for dx,dy in ((.5,.5),(0,0),(1,0),(1,1),(0,1))]
    if not all(q and q['mesh']==idx and q['uuid']==m['uuid']for q in hits):continue
    matches[tag].add((px,py));occupied.add(group);groups.add(group)
    if len(matches[tag])>=4:break
   if len(matches[tag])>=4 and len(occupied)>=2:break
  need(len(matches[tag])>=4 and len(occupied)>=2,'actual independently source-exact distributed historical display '+tag+' footprint')
 need(len(groups)>=5 and len(set.union(*matches.values()))==sum(map(len,matches.values())),'actual native exact historical display source color/region roster')
 return True

def svg_expected(s,id):
 r=report(s);E=[]
 def add(path,tag,attr=None,text=None,paint=None):E.append(dict(path=path,tag=tag,attrs=attr or {},text=text,paint=paint))
 def tr(path,x,y,text,anchor=None,attrs=None):add(path,'text',{'x':x,'y':y,**({'text-anchor':anchor}if anchor else{}),**(attrs or{})},text,'ink')
 def rect(path,id,x,y,w,h,paint):add(path,'rect',{'id':id,'x':x,'y':y,'width':w,'height':h},paint=paint)
 def xy(p):return [160+p[0]*.029,132-p[1]*.029]
 def vz(t,z):return [40+t*244,212-z*.30]
 add([0],'rect',{'class':'graph-paper','x':0,'y':0,'width':320,'height':260},paint='paper')
 if id=='bond-loop-plan':
  add([1],'path',{'class':'graph-grid'},paint='grid');E[-1]['segments']=[[[44,132],[276,132]],[[160,30],[160,235]]]
  tr([2],160,20,'Fictional coupon','middle');tr([3],279,126,'+X');tr([4],165,44,'+Y')
  a=xy([-600,1600]);b=xy([650,2800]);rect([5],'bond-loop-plan-fixture',a[0],b[1],b[0]-a[0],a[1]-b[1],'fixture')
  a=xy([-612.5,1587.5]);b=xy([662.5,2812.5]);rect([6],'bond-loop-plan-expanded',a[0],b[1],b[0]-a[0],a[1]-b[1],'expanded')
  for i,w in enumerate(r['wires']):
   add([7+i],'path',{'id':'bond-loop-plan-'+w['id'],'data-path-status':'overlap'if w['overlap']else'clear','data-selected':str(w['id']==s['selected']).lower()},paint='overlap'if w['overlap']else'clear');E[-1]['segments']=[[xy(p)for p in w['path']]];E[-1]['width']=3 if w['id']==s['selected']else 2
  add([9],'g',{'id':'bond-loop-plan-pads'})
  for i,p in enumerate(r['pads']):
   x,y=xy(p['position']);add([9,i],'g');add([9,i,0],'circle',{'class':'loop-pad','cx':x,'cy':y,'r':4},paint='pad');tr([9,i,1],x+(-8 if p['id'].startswith('D')else 8),y+16 if y<48 else y-7,p['id'],'end'if p['id'].startswith('D')else'start')
  tr([10],160,252,'XY · virtual geometry','middle')
 else:
  tr([1],160,20,s['selected']+' · virtual section','middle',{'id':'bond-loop-profile-title'})
  add([2],'path',{'class':'graph-grid'},paint='grid');E[-1]['segments']=[[[40,212],[284,212]],[[40,62],[284,62]],[[40,137],[284,137]],[[40,62],[40,212]]]
  tr([3],33,67,'500','end');tr([4],33,142,'250','end');tr([5],33,217,'0','end')
  w=r['selected']
  if w['interval']:
   lo,hi=w['interval'];x,y=vz(lo,232.5);X,Y=vz(hi,-12.5);rect([6],'bond-loop-profile-band',x,y,X-x,Y-y,'band')
  else:add([6],'rect',{'id':'bond-loop-profile-band'},paint='hidden')
  add([7],'path',{'id':'bond-loop-profile-path','data-path-status':'overlap'if w['overlap']else'clear'},paint='overlap'if w['overlap']else'clear');E[-1]['segments']=[[vz(j/64,p[2])for j,p in enumerate(w['path'])]];E[-1]['width']=2
  tr([8],40,245,'t=0','start');tr([9],284,245,'t=1','end');tr([10],160,245,'Virtual µm','middle')
 return E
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
def chart_rect_area(rect,px,py):
 x0,y0,x1,y1=rect;return max(0,min(px+1,x1)-max(px,x0))*max(0,min(py+1,y1)-max(py,y0))
def chart_grid_union_area(rects,px,py):
 # Exact union of at most4 axis-aligned grid stroke rectangles inside pixel.
 rr=[(max(px,a),max(py,b),min(px+1,c),min(py+1,d))for a,b,c,d in rects if chart_rect_area((a,b,c,d),px,py)>0];xs=sorted(set([x for r in rr for x in(r[0],r[2])]))
 total=0
 for l,r in zip(xs,xs[1:]):
  yy=sorted((b,d)for a,b,c,d in rr if a<r and c>l);stop=None;length=0
  for b,d in yy:
   if stop is None or b>stop:length+=d-b;stop=d
   elif d>stop:length+=d-stop;stop=d
  total+=(r-l)*length
 return total
def exact_dark_rectangle_gap_samples(row,snap,im):
 q=row['detail']['chart'];t=q['ctm'];S=t[0];clip=row['clip'];v=state(snap['raw']);E=svg_expected(v,row['selector'][1:]);theme=snap['theme'];dark=theme=='dark';paper=matte_palette(theme);grid=(146,134,116)if dark else(136,125,110);fixture=(150,139,119)if dark else(136,125,110);ink=(239,157,116)if dark else(154,79,47);
 isplan=row['selector']=='#bond-loop-plan';item=next(e for e in E if e['paint']==('expanded'if isplan else'band'));paint=item['paint'];attrs=item['attrs'];x,y,w,h=(float(attrs[k])for k in ('x','y','width','height'));verts=[(x,y),(x+w,y),(x+w,y+h),(x,y+h),(x,y)];strokeW=1.8 if isplan else 1.4
 X=lambda x:t[4]+x*S-clip[0];Y=lambda y:t[5]+y*S-clip[1]
 g0=next(e for e in E if e['paint']=='grid');gr=[]
 for seg in g0['segments']:
  for a,c in zip(seg,seg[1:]):
   if a[1]==c[1]:gr.append((X(min(a[0],c[0])),Y(a[1]-.4),X(max(a[0],c[0])),Y(a[1]+.4)))
   else:gr.append((X(a[0]-.4),Y(min(a[1],c[1])),X(a[0]+.4),Y(max(a[1],c[1]))))
 fill=next(e for e in E if e['paint']==('fixture'if isplan else'band'));a0,b0,w0,h0=(float(fill['attrs'][k])for k in ('x','y','width','height'));fillrect=(X(a0),Y(b0),X(a0+w0),Y(b0+h0));opacity=.7 if isplan else .55
 later=E[E.index(item)+1:];paths=[e for e in later if e['tag']=='path'];circles=[e for e in later if e['tag']=='circle'];phase=0;seen=set();hits=[];bad=[];eligible=0;per=Counter()
 for edge,(A,B) in enumerate(zip(verts,verts[1:])):
  length=math.dist(A,B);ux=(B[0]-A[0])/length;uy=(B[1]-A[1])/length
  for j in range(math.ceil(phase/.25),math.floor((phase+length)/.25)+1):
   off0=j*.25-phase
   if not 0<=off0<=length:continue
   sx=A[0]+ux*off0;sy=A[1]+uy*off0;px=math.floor(X(sx));py=math.floor(Y(sy));xx=(px+.5-(t[4]-clip[0]))/S;yy=(py+.5-(t[5]-clip[1]))/S;along=(xx-A[0])*ux+(yy-A[1])*uy;v=(phase+along)%7
   if min(along,length-along)<=strokeW/2+1/S:continue
   if not 4+.5/S+.05<=v<=7-.5/S-.05:continue
   if (px,py)in seen:continue
   if not(0<=px<im.width and 0<=py<im.height):continue
   # Source-confirm a solid stroke would cover this exact native pixel.
   if ux:
    solid=chart_rect_area((X(min(A[0],B[0])),Y(A[1]-strokeW/2),X(max(A[0],B[0])),Y(A[1]+strokeW/2)),px,py)
   else:
    solid=chart_rect_area((X(A[0]-strokeW/2),Y(min(A[1],B[1])),X(A[0]+strokeW/2),Y(max(A[1],B[1]))),px,py)
   if solid<.30:continue
   if any(chart_segment_distance(xx,yy,a,c)<=e['width']/2+math.sqrt(.5)/S for e in paths for sg in e['segments']for a,c in zip(sg,sg[1:])):continue
   if any(math.hypot(xx-float(e['attrs']['cx']),yy-float(e['attrs']['cy']))<=float(e['attrs']['r'])+.5+math.sqrt(.5)/S for e in circles):continue
   # No untrusted native text Range can suppress independently eligible
   # source dash-gap pixels. This finite source chart has no genuine text
   # overlap at these pixels (all24 retained native rasters had identical
   # eligible sets with and without that former exclusion).
   seen.add((px,py));eligible+=1
   ac=chart_grid_union_area(gr,px,py);af=chart_rect_area(fillrect,px,py)*opacity
   bg=tuple(rnd(a+(b-a)*ac)for a,b in zip(paper,grid));bg=tuple(rnd(a+(b-a)*af)for a,b in zip(bg,fixture))
   pixel=im.getpixel((px,py))
   # Source geometry controls exactly which underlying layers can be present.
   # Native AA at a fractional fill/grid boundary may have any legal source
   # coverage of that layer; a fully covered fill remains exact opacity.
   gvalues=[0]if ac==0 else[1]if ac>=1-1e-9 else[i/32 for i in range(33)]
   fa0=chart_rect_area(fillrect,px,py);fvalues=[0]if fa0==0 else[opacity]if fa0>=1-1e-9 else[opacity*i/32 for i in range(33)]
   palette0=[]
   for ga in gvalues:
    base0=tuple(rnd(a+(b-a)*ga)for a,b in zip(paper,grid))
    for f0 in fvalues:palette0.append(tuple(rnd(a+(b-a)*f0)for a,b in zip(base0,fixture)))
   err=min(color_distance(pixel,bg0)for bg0 in palette0)
   solidPix=[tuple(rnd(a+(b-a)*solid)for a,b in zip(bg0,ink))for bg0 in palette0]
   dsolid=min(color_distance(pixel,p0)for p0 in solidPix)
   if err<=4 and dsolid>=15:hits.append((px,py,edge,err,dsolid,ac,af,solid,pixel,bg));per[edge]+=1
   else:bad.append((px,py,edge,err,dsolid,ac,af,solid,pixel,bg))
  phase+=length
 return eligible,hits,bad,per
def exact_dark_rectangle_gap_accept(n,hits,per):return n>=12 and len(hits)>=math.ceil(.80*n)and len(per)>=3 and min(per.values())>=2
def profile_grid_occlusion(E,e,row,snap,im,x,y,g,j):
 # Only the horizontal source profile 250 grid crossing under later W2 arch.
 if not(row['selector']=='#bond-loop-profile'and row['name']==snap['theme']+'-profile-250'and e['path']==[2] and g==2 and j==10 and y==137. and 160<=x<=171.25):return None
 wire=next(k for k in E if k['attrs'].get('id')=='bond-loop-profile-path');segments=wire['segments'][0];s=state(snap['raw']);need(s['selected']=='W2' and s['rise']==250 and wire['width']==2 and wire['paint']=='clear','exact source 250 W2 arch occludes middle grid')
 d0=min(chart_segment_distance(x,y,a,b)for a,b in zip(segments,segments[1:]));need(d0<=wire['width']/2,'actual chart sample independently behind later source wire')
 t=row['detail']['chart']['ctm'];clip=row['clip'];dark=snap['theme']=='dark';paper=matte_palette(snap['theme']);grid=(146,134,116)if dark else(136,125,110);fixture=(150,139,119)if dark else(136,125,110);color=((239,157,116)if dark else(154,79,47))if wire['paint']=='overlap'else((231,184,120)if dark else(146,90,37));under=[paper,grid,tuple(rnd(a+(b-a)*.55)for a,b in zip(paper,fixture))]
 ix=math.floor(t[4]+x*t[0]-clip[0]);iy=math.floor(t[5]+y*t[3]-clip[1]);scores=[]
 for px in range(max(0,ix-1),min(im.width,ix+2)):
  for py in range(max(0,iy-1),min(im.height,iy+2)):
   X=(clip[0]+px+.5-t[4])/t[0];Y=(clip[1]+py+.5-t[5])/t[3];d=min(chart_segment_distance(X,Y,a,b)for a,b in zip(segments,segments[1:]))
   if d<=wire['width']/2+math.sqrt(.5)/t[0]:scores.append(max(blend_score(im.getpixel((px,py)),bg,color)for bg in under))
 need(max(scores,default=0)>=.65,'actual source later occluding W2 arch paint at exact grid point')
 return max(scores)

def exact_chart_ctm(q):
 need(q['id']in('bond-loop-plan','bond-loop-profile')and q['svg']is True and q['owner']is True and q['viewBox']=='0 0 320 260'and q['preserveAspectRatio']=={'attribute':None,'align':6,'meetOrSlice':1},'exact actual default xMidYMid meet source SVG owner')
 x,y,w,h=q['rect'];t=q['ctm'];need(all(type(v)in(int,float)and math.isfinite(v)for v in [x,y,w,h,*t])and w>0 and h>0 and len(t)==6,'finite positive actual source SVG rectangle')
 scale=min(w/320,h/260);letterbox=[w-320*scale,h-260*scale];want=[scale,0,0,scale,x+letterbox[0]/2,y+letterbox[1]/2]
 need(max(map(abs,letterbox))<=1/64 and max(abs(a-b)for a,b in zip(want,t))<=1e-8,'exact centered native default SVG aspect transform, no nonuniform stretch')
 return True

def narrow_chart_dot(id,path,txt,index,ch,key,size,client):
 return (ch,key,index,client)==('·','Twentieth Century/400',3,305)and abs(size-11.770192307692307)<=1e-9 and ((id,path,txt)==('bond-loop-plan',[10],'XY · virtual geometry')or(id,path,txt)==('bond-loop-profile',[1],'W2 · virtual section'))

def chart_verify(im,root,row,snap):
 q=row['detail']['chart'];id=row['selector'][1:];theme=snap['theme'];dark=theme=='dark';s=state(snap['raw'])
 need(q['id']==id and q['svg']is True and q['owner']is True and q['viewBox']=='0 0 320 260'and id in('bond-loop-plan','bond-loop-profile'),'exact typed current source SVG owner')
 t=q['ctm'];clip=row['clip'];need(len(t)==6 and all(type(x)in(int,float)and math.isfinite(x)for x in t)and t[0]>0 and t[3]>0 and abs(t[1])+abs(t[2])<1e-10 and abs(t[0]-t[3])<1e-8,'native isotropic chart projection')
 exact_chart_ctm(q)
 palette={'paper':matte_palette(theme),'ink':paper_ink(theme)[1],'grid':(146,134,116)if dark else(136,125,110),'clear':(231,184,120)if dark else(146,90,37),'overlap':(239,157,116)if dark else(154,79,47),'fixture':(150,139,119)if dark else(136,125,110)}
 E=svg_expected(s,id);need(len(E)==len(q['kids']),'complete exact source SVG child roster')
 paper=palette['paper'];mix=lambda a,b,f:tuple(rnd((1-f)*x+f*y)for x,y in zip(a,b));under=[paper,mix(paper,palette['fixture'],.7),mix(paper,palette['fixture'],.55),palette['grid']]
 X=lambda x:t[4]+x*t[0]-clip[0];Y=lambda y:t[5]+y*t[3]-clip[1]
 def around(x,y,r=0):
  ix,iy=math.floor(X(x)),math.floor(Y(y));return [im.getpixel((u,v))for u in range(max(0,ix-r),min(im.width,ix+r+1))for v in range(max(0,iy-r),min(im.height,iy+r+1))]
 def match(x,y,color,r=0,tol=20):return any(color_distance(p,color)<=tol for p in around(x,y,r))
 def stroke(segments,color,width,dash=None,e=None):
  on=[];off=[];groups={}
  for g,vertices in enumerate(segments):
   phase=0.
   for i,(a,b)in enumerate(zip(vertices,vertices[1:])):
    length=math.dist(a,b)
    if length<=0:continue
    for z in range(math.ceil(phase/.75),math.floor((phase+length)/.75)+1):
     off0=z*.75-phase
     if not 0<=off0<=length:continue
     f=off0/length;x=a[0]+(b[0]-a[0])*f;y=a[1]+(b[1]-a[1])*f;period=sum(dash)if dash else 0;position=(phase+off0)%period if dash else 0
     if dash and min(position,abs(position-dash[0]),period-position)<.63:continue
     px=around(x,y,1 if not dash or position<dash[0]else 0)
     if not px:continue
     score=max(blend_score(p,bg,color)for p in px for bg in under)
     if e is not None and e['paint']=='grid':
      occ=profile_grid_occlusion(E,e,row,snap,im,x,y,g,int((phase+off0)//12));score=max(score,occ) if occ is not None else score
     if not dash or position<dash[0]:on.append(score);groups.setdefault((g,int((phase+off0)//12)),[]).append(score)
     else:off.append((score,any(color_distance(p,bg)<=18 for p in px for bg in under)))
    phase+=length
  need(len(on)>=8 and len(groups)>=2 and sum(a>=(.20 if width<1 else .42)for a in on)>=math.ceil(len(on)*.55),'distributed actual source stroke supports exact palette/width')
  longitudinal_coverage(groups,.20 if width<1 else .42)
  if dash:
   if dark and e is not None and e['paint']in ('expanded','band'):
    n,hits,bad,per=exact_dark_rectangle_gap_samples(row,snap,im);need(exact_dark_rectangle_gap_accept(n,hits,per),'actual source dark rectangle unique safe distributed dash gaps and solid contrast')
   else:need(len(off)>=6 and sum(a<=.22 and bg for a,bg in off)>=math.ceil(len(off)*.48),'actual distributed source dash gaps retain underlying pixels; solid substitution rejected')
  return len(on)
 glyphs=0;support=0;used=set()
 for a,e in zip(q['kids'],E):
  tag=e['tag'];attrs=e['attrs'];paint=e['paint'];need(a['path']==e['path']and a['tag']==tag and a['owner']is True,'exact source independent ordered SVG member')
  for k,v in attrs.items():
   if type(v)in (float,int):need(abs(float(a['attrs'][k])-v)<=1e-6,'exact native geometric SVG attribute '+k)
   else:need(a['attrs'].get(k)==v,'exact native source SVG attribute '+k)
  css=a['css']
  if paint=='hidden':need(css['display']=='none','no native slab interval band');continue
  need(css['display']!='none'and css['visibility']=='visible'and css['opacity']=='1','native exact visible SVG member');source_svg_opacity(css,paint)
  if paint is None:continue
  if tag=='text':
   txt=e['text'];ink=palette['ink'];need(a['text']==txt and rgb(css['fill'])==ink and css['font'].split(',')[0].strip().strip(chr(34))=='Twentieth Century'and css['weight']=='400'and css['size']=='16px','exact source chart text font and palette')
   need(equal_numeric(a['ctm'],t),'native text same source chart transform');key,size=fontkey(css,q['fonts']);members=a['glyphs'];need([(g['i'],g['char'])for g in members]==list(enumerate(txt)),'complete native exact SVG glyph roster')
   first=members[0]['start'][0];last=members[-1]['end'][0];anchor=attrs.get('text-anchor','start');anchorX={'start':first,'middle':(first+last)/2,'end':last}[anchor];need(abs(anchorX-attrs['x'])<=.1,'native exact source text anchor')
   old=None
   for g in members:
    if g['char'].isspace():continue
    r=g['rect'];st=g['start'];en=g['end'];m=g['extent'];need(abs(st[1]-attrs['y'])<=.02 and abs(en[1]-st[1])<=.02 and en[0]>st[0]and(old is None or st[0]>=old-.10),'exact native anchored SVG baseline/advance');old=en[0]
    need(finite_rect(m)and finite_rect(r)and all(abs(x-y)<=1 for x,y in zip([m[0]*t[0]+t[4],m[1]*t[3]+t[5],m[2]*t[0],m[3]*t[3]],r)),'native anchored exact glyph extent and Range projection')
    b=glyph_box(r,clip,im);need(tuple(b)not in used,'no reused native chart glyph crop');used.add(tuple(b));ink_support(im,b,g['char'],key,max(8,size*t[0]),ink,paper,chart_dot=narrow_chart_dot(id,e['path'],txt,g['i'],g['char'],key,size*t[0],snap['client'][0]));glyphs+=1
  elif tag=='path':
   segments=parse_path(a['attrs']['d']);path_match(segments,e['segments']);color=palette[paint];w=.8 if paint=='grid'else e['width'];dash=[5,3]if paint=='overlap'else None
   need(css['fill']=='none'and rgb(css['stroke'])==color and abs(float(css['strokeWidth'].removesuffix('px'))-w)<1e-10 and css['dash']==('5px, 3px'if dash else'none'),'exact source path paint and stroke class')
   support+=stroke(segments,color,w,dash,e)
  elif tag=='rect':
   x,y,w,h=[float(attrs[k])for k in ('x','y','width','height')]
   if paint=='paper':need(rgb(css['fill'])==paper and all(match(X,Y,paper,0,5)for X,Y in((5,90),(315,90),(315,170),(5,170))),'actual exact source paper distribution');support+=4;continue
   segments=[[[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]]]
   if paint=='expanded':
    need(css['fill']=='none'and rgb(css['stroke'])==palette['overlap']and css['strokeWidth']=='1.8px'and css['dash']=='4px, 3px','exact expanded tab boundary style');support+=stroke(segments,palette['overlap'],1.8,[4,3],e)
   else:
    opacity=.7 if paint=='fixture'else.55;color=palette['fixture'];expectedColor=mix(paper,color,opacity)
    need(rgb(css['fill'])==color and abs(float(css['fillOpacity'])-opacity)<=1e-10,'exact source translucent fixture fill')
    hits=[match(x+w*u,y+h*v,expectedColor,0,18)for u in(.15,.3,.7,.85)for v in(.15,.3,.7,.85)]
    need(sum(hits)>=10,'actual distributed complete source fixture interior fill');support+=sum(hits)
    if paint=='band':need(rgb(css['stroke'])==palette['overlap']and css['strokeWidth']=='1.4px'and css['dash']=='4px, 3px','exact source interval stroke/dash');support+=stroke(segments,palette['overlap'],1.4,[4,3],e)
  elif tag=='circle':
   x,y,r=(float(attrs[k])for k in ('cx','cy','r'));need(rgb(css['fill'])==palette['clear']and rgb(css['stroke'])==palette['ink']and css['strokeWidth']=='1px','exact source pad fill and outline')
   support+=source_pad_pixels(im,X(x),Y(y),r*t[0],palette['clear'],palette['ink'],under)
 need(glyphs>=12 and support>=60,'full native source SVG chart evidence')
 return glyphs


def table_verify(root,rows,theme,s):
 d=rows[0]['dimensions'];maximum=max(0,d['scroll'][0]-d['client'][0]);offsets=sorted(set([*range(0,maximum+1,max(1,d['client'][0]-16)),maximum]));need(d['rows']==3 and {(r['row'],r['offset'])for r in rows}=={(i,x)for i in range(3)for x in offsets}and len(rows)==3*len(offsets),'complete native table row/horizontal tile roster')
 data=[['Path','Pad pair','Declared net','Geometry','Z separation (virtual µm)','Declared edge']]+[[v['id'],v['from']+' → '+v['to'],v['net'],v['cause'],'N/A'if v['verticalMargin']is None else format(v['verticalMargin'],'.3f'),'Eligible'if v['eligible']else'Not eligible']for v in report(s)['wires']]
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
CRITICAL_DOM={'bond-doc-viewport':'DIV',DOC:'CANVAS','bond-doc-asset':'P','bond-doc-part-info':'P','bond-doc-part':'SELECT','bond-doc-label-toggle':'INPUT','bond-doc-asset-mode':'SELECT','bond-doc-camera-reset':'BUTTON','bond-loop':'SECTION',DESK:'CANVAS','bond-loop-authority':'STRONG','bond-loop-controls':'FIELDSET','bond-loop-rise':'SELECT','bond-loop-alignment':'SELECT','bond-loop-wire':'SELECT','bond-loop-reading':'OUTPUT','bond-loop-comparison':'P','bond-loop-selection':'P','bond-loop-chart-note':'P','bond-loop-status':'SPAN','bond-loop-file':'INPUT','bond-loop-record-table':'TBODY','bond-loop-save':'BUTTON','bond-loop-report':'BUTTON','bond-loop-seat':'BUTTON','bond-loop-align':'BUTTON','bond-loop-reset':'BUTTON','bond-loop-claim':'BUTTON','bond-loop-overview':'BUTTON','bond-loop-cards':'BUTTON','bond-loop-plan':'svg','bond-loop-profile':'svg'}
def layout_checks(rows,case,snap=None):
 width=int(case.split('_')[1])if case.startswith('narrow_')else 1440;need(len(rows)==2 and {r['theme']for r in rows}=={'light','dark'},'exact two native layout census')
 for q in rows:
  need(q['inner']==width and type(q['client'])is int and q['client']<=width and q['rootScroll']<=q['client']and q['bodyScroll']<=q['bodyClient']and q['scrollX']==0,'native root/body exact actual scrollbar/client')
  rr=q['rows'];need([r['i']for r in rr]==list(range(len(rr)))and rr[0]['tag']=='HTML'and rr[0]['parent']is None,'complete typed native DOM ancestry')
  ids={k:[r for r in rr if r['id']==k]for k in CRITICAL_DOM};need(all(len(ids[k])==1 and ids[k][0]['tag']==t for k,t in CRITICAL_DOM.items())and sum(r['tag']=='BODY'for r in rr)==1,'exact typed source DOM')
  ix={k:v[0]for k,v in ids.items()};body=next(r for r in rr if r['tag']=='BODY');need(body['parent']==0,'actual root-owned body')
  articles=[r for r in rr if r['tag']=='ARTICLE'and 'bond0803'in r['cls'].split()];need(len(articles)==1,'exact source article');article=articles[0]
  def ancestors(r):
   out=[]
   while r['parent']is not None:
    need(type(r['parent'])is int and 0<=r['parent']<r['i'],'exact native DOM parent ordinal');r=rr[r['parent']];out.append(r)
   return out
  for k,r in ix.items():
   need(r['connected']is True and r['display']!='none'and r['visibility']=='visible'and r['rect'][2]>0 and r['rect'][3]>0 and article in ancestors(r),'native visible critical source owner '+k)
   if k.startswith('bond-loop-'):need(ix['bond-loop']in ancestors(r),'exact archive source ancestry')
   if k not in ('bond-loop-record-table',):
    need(r['rect'][0]>=0 and r['rect'][4]<=q['client']+.01,'critical source owner entirely inside actual horizontal client '+k)
    for t in ancestors(r):
     if t['overflowX']in('hidden','clip'):need(t['rect'][0]-1<=r['rect'][0]and r['rect'][4]<=t['rect'][4]+1,'critical source owner is not clipped')
  need(ix['bond-doc-viewport']in ancestors(ix[DOC]),'exact documentary canvas viewport')
  f=ix['bond-loop-file'];label=rr[f['parent']];need(f['inputType']=='file'and label['tag']=='LABEL'and q['file']=={'input':f['rect'],'label':label['rect']},'actual source file and immediate label')
  table=ix['bond-loop-record-table'];owners=[t for t in ancestors(table)if t['tag']=='DIV'and 'bond-scroll'in t['cls'].split()];need(len(owners)==1 and rr[table['parent']]['tag']=='TABLE','exact native table scroll owner')
  for r in rr:
   need(r['connected']is True and type(r['scroll'])is int and type(r['client'])is int and len(r['rect'])==6 and all(math.isfinite(x)for x in r['rect']),'finite connected native DOM')
   if r['display']=='none' or r['visibility']!='visible'or not r['rect'][2]or not r['rect'][3]:continue
   if r['rect'][0]>=0 and r['rect'][4]<=q['client']+.01:continue
   valid=False
   for t in ancestors(r):
    if t['tag']=='DIV'and (t==owners[0]or 'bond-scroll'in t['cls'].split()and article in ancestors(t)and any(u['parent']==t['i']and u['tag']=='TABLE'for u in rr))and t['overflowX']in('auto','scroll')and t['rect'][0]>=0 and t['rect'][4]<=q['client']+.01 and t['scroll']>t['client']:valid=True;break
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
 owner=expected['geometry'][geometry_asset(g)][h['mesh']]['owner'];need(owner==q['action'],'exact nearest original or source owner')
 if q['name']=='doc-passive':need(geometry_asset(g)=='direct'and h['name']=='IEC_power'and owner is None and q['action']is None,'exact independently visible original passive IEC power geometry, no action')
 id=cam['rendererCanvas'];events=between(a,z,transport);dn=ptr(events,q['pointer'],id,*q['point'],'pointerdown');up=ptr(events,q['pointer'],id,*q['point'],'pointerup')
 need(len(dn)==len(up)==1 and dn[0]['pointerId']==up[0]['pointerId']and dn[0]['ordinal']<up[0]['ordinal'],'actual trusted matching complete native pointer gesture')
 p,d,ev=doc(transport,a);camera_snapshot(cam,a,ev);need(g['documentToken']==a['documentToken']and a['ordinal']<g['ordinal']<dn[0]['ordinal']and g['raw']==a['raw']and g['rawUnits']==units(a['raw'])and g['writes']==a['writes']and g['lease']==a['lease'],'native ray exact current geometry receipt after pre snapshot before native down');native=[x for x in ev['nativeHits']if x['eventToken']==up[0]['eventToken']and x['kind']==k]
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
def snapshot_index(ss):
 need(type(ss)is list and bool(ss) and all(type(q.get('name'))is str and bool(q['name'])for q in ss),'actual typed nonempty source snapshot names')
 snap={q['name']:q for q in ss};need(len(ss)==len(snap),'actual unique source snapshots');return snap
def part_namespace(q,snap):
 asset=q['asset'];kind=q['kind'];part=q['id']
 need(asset in ('direct','history') and kind in ('part','partPrime') and type(part)is str and part in parts(asset),'exact source original or installed part roster and namespace')
 name=asset+'-'+kind+'-'+part;need(q['name']==name and q['selector']=='#bond-doc-part' and q['before']==name+':before' and q['after']==name+':after','exact asset-qualified native action and unique source snapshot references')
 a,z=snap[q['before']],snap[q['after']];need(a['name']==q['before']and z['name']==q['after'] and (a['page'],a['loader'],a['frame'],a['documentToken'])==(z['page'],z['loader'],z['frame'],z['documentToken']) and a['ordinal']<z['ordinal'] and a['time']<=z['time'],'exact current same-document source asset part bracket')
 for src in (a,z):
  o=src['documentary'];need(o['assetMode']==asset and o['ready']=='true' and o['asset']==PART_STATUS[asset] and type(o['part'])is str and o['part']in parts(asset)and o['partInfo']==PART_INFO[asset][o['part']],'exact current original or installed documentary asset/status/part and source description')
 need(a['documentary']['part']!=part and z['documentary']['part']==part,'distinct current native documentary part selection')
 c=q['camera'];need(c['kind']=='documentary'and c['asset']==asset and c['rendererCanvas']==DOC and c['nativeLost']is False and type(c['context'])is int and c['context']==a['graphics'][DOC]['context']==z['graphics'][DOC]['context']and a['graphics'][DOC]['lost']is False and z['graphics'][DOC]['lost']is False,'exact current native camera/source asset and owned context')
 return a,z
def part_action_roster(actions,snap):
 part_actions=[x for x in actions if x['kind']in('partPrime','part')]
 want=[('direct','partPrime','94'),*[('direct','part',p)for p in DIRECT_PARTS],('history','partPrime','123'),*[('history','part',p)for p in HISTORY_PARTS]]
 need([(x['asset'],x['kind'],x['id'])for x in part_actions]==want,'exact ordered original direct prime and parts, then historical prime and parts')
 names={a+'-'+k+'-'+p+':'+phase for a,k,p in want for phase in ('before','after')}
 observed={x for x in snap if re.search(r'(?:^|-)part(?:Prime)?(?:-|:|$)',x)}
 need(observed==names and len(names)==54,'complete unique 54 asset-qualified original and installed part snapshot roster, no aliases or orphaned part snapshots')
 for q in part_actions:part_namespace(q,snap)
 return True
def native_part_change(a,z,part,events):
 need(a['documentary']['part']!=part and z['documentary']['part']==part and len(z['documentary']['partInfo'])>10,'actual distinct original documentary part label')
 e=[x for x in events if x['type']=='change'and x['stage']=='early'and x['id']=='bond-doc-part'];need(len(e)==1 and e[0]['tag']=='SELECT'and e[0]['trusted']is True and e[0]['selectCurrent']is True and e[0]['selectValue']==part,'exact single trusted source select change with actual value')
 v=e[0];need(v['documentToken']==a['documentToken']==z['documentToken'] and v['url']==a['url']==z['url'] and v['currentWindow']is True and v['currentTargetNull']is False and v['targetWindow']is False and v['targetDocument']is False and v['phase']==1 and type(v['eventToken'])is int and v['eventToken']>0 and a['ordinal']<v['ordinal']<z['ordinal'] and a['time']<=v['time']<=z['time'] and v['raw']==a['raw']==z['raw'] and v['rawUnits']==units(a['raw']) and v['writes']==a['writes']==z['writes'] and v['lease']==a['lease']==z['lease'],'exact trusted current owner native SELECT event, custody and chronology')
 return True
def part_event_roster(actions,snap,transport):
 # Every observed trusted source SELECT change must belong to one exact
 # ordered source part bracket, not merely one event in each local bracket.
 part_action_roster(actions,snap)
 events=[((p['id'],d['frame']['loaderId'],d['frame']['id'],d['evidence']['documentToken']),v) for p in transport for d in p['documents'] for v in d['evidence']['events'] if v['type']=='change' and v['stage']=='early' and v['id']=='bond-doc-part' and v['trusted'] is True]
 need(len(events)==27,'exact complete 27 trusted native documentary part SELECT events')
 brackets=[];previous=None;prior_asset=None;ident=None
 for q in actions:
  if q['kind'] not in ('part','partPrime'):continue
  a,z=part_namespace(q,snap);key=(a['page'],a['loader'],a['frame'],a['documentToken'])
  if ident is None:ident=key
  need(key==ident,'exact same native normal document across direct and installed part choices')
  if previous is not None:
   need(previous['ordinal']<a['ordinal'] and previous['time']<=a['time'],'strict nonoverlapping chronological native source part brackets')
   if q['asset']==prior_asset:need(previous['documentary']['part']==a['documentary']['part'],'continuous source part selection within each original or installed asset')
  v=[x for x in between(a,z,transport) if x['type']=='change' and x['stage']=='early' and x['id']=='bond-doc-part']
  native_part_change(a,z,q['id'],v)
  brackets.append((key,v[0]))
  previous=z;prior_asset=q['asset']
 need(events==brackets and len({(k,v['ordinal'])for k,v in events})==27 and len({(k,v['eventToken'])for k,v in events})==27 and all(a[1]['ordinal']<b[1]['ordinal'] and a[1]['time']<=b[1]['time'] and a[1]['eventToken']<b[1]['eventToken'] for a,b in zip(events,events[1:])),'exact unique ordered complete native SELECT ownership and consumption, no unbracketed change')
 return True
def overlay_verify(q,snap,gs,transport):
 a,z,end=(snap[q[k]]for k in ('before','after','removed'));unchanged(a,z,'captured overlay release cannot write');unchanged(z,end,'overlay removal cannot write');need(drawing_view(a)==drawing_view(z)==drawing_view(end),'overlay cannot select documentary source part')
 renderer=q['renderer'];cam=q['camera'];after=q['afterCamera'];id=DOC if renderer=='documentary'else DESK;g=gs[q['geometry']];p,d,ev=doc(transport,a);camera_snapshot(cam,a,ev);stable_camera(cam,after);camera_snapshot(after,z,ev)
 need(g['documentToken']==a['documentToken']and g['ordinal']<a['ordinal']and g['raw']==a['raw']and g['rawUnits']==units(a['raw'])and g['writes']==a['writes']and g['lease']==a['lease']and g['kind']==renderer and (g['page'],g['frame'],g['loader'])==(a['page'],a['frame'],a['loader'])and g['scene']==cam['scene']and g['context']==cam['context']and equal_numeric(nearest(cam,g,*q['point']),q['hit']),'actual overlay starts on independent current source geometry')
 e=between(a,z,transport);x,y=q['point'];t=q['pointer'];dn=ptr(e,t,id,x,y,'pointerdown');need(len(dn)==1,'one actual source-owned overlay pointerdown');dn=dn[0]
 up=[v for v in e if v['stage']=='early'and v['type']=='pointerup'and v['trusted']and v['id']==id and v['canvasCurrent']is True and v['context']==cam['context']and v['pointerId']==dn['pointerId']and v['pointerType']==t and v['primary']is True and v['button']==0 and v['buttons']==0 and abs(v['x']-x)<=1 and abs(v['y']-y)<=1]
 need(len(up)==1 and up[0]['pointOwner']=='bond-qa-physical-overlay'and up[0]['pointOwnsCanvas']is False and up[0]['hasCapture']is True,'actual captured release targets source canvas but genuine physical owner is foreign overlay');up=up[0]
 on,off=q['overlay'],q['removal'];observed=[v for v in ev['interventions']if a['ordinal']<v['ordinal']<end['ordinal']and v['kind']=='physicalOverlay']
 need(observed==[on,off]and on['show']is True and off['show']is False and on['before']==off['after']==id and on['after']==off['before']=='bond-qa-physical-overlay'and dn['ordinal']<on['ordinal']<on['afterOrdinal']<up['ordinal']<z['ordinal']<off['ordinal']<off['afterOrdinal']<end['ordinal'],'exact actual physical DOM ownership chronology')
 for row in (dn,up,on,off):
  need(row['documentToken']==a['documentToken']and row['raw']==a['raw']and row['rawUnits']==units(a['raw'])and row['writes']==a['writes']and row['lease']==a['lease'],'native overlay same own raw/write/lease')
 need(not any(a['ordinal']<h['ordinal']<z['ordinal']for h in ev['nativeHits']),'foreign physical release cannot execute source ray')
 return True
def action_verify(q,snap,gs,transport,expected,used):
 k=q['kind']
 if k in ('drag','touchCancel','focus','unheld'):nonaction_verify(q,snap,gs,transport);return
 if k=='overlay':overlay_verify(q,snap,gs,transport);return
 if k=='loopForm':
  a,z=snap[q['before']],snap[q['after']];ev=between(a,z,transport);act=q['action'];selector=q['selector'];roster={'form-wire':('#bond-loop-wire',['wire','W2']),'form-rise':('#bond-loop-rise',['rise',500]),'form-transform':('#bond-loop-alignment',['alignment','quarter-turn']),'form-align':('#bond-loop-align',['align']),'form-reset':('#bond-loop-reset',['reset'])}
  for theme in ('light','dark'):
   roster['visual-'+theme+'-reset']=('#bond-loop-reset',['reset'])
   for rise in (240,250):roster['visual-'+theme+'-rise-'+str(rise)]=('#bond-loop-rise',['rise',rise])
  need(q['name']in roster and (selector,act)==roster[q['name']],'exact planned native form control/action')
  if act[0]in('wire','rise','alignment'):
   matches=[x for x in ev if x['type']=='change'and x['id']==selector[1:]and x['tag']=='SELECT'and x.get('selectValue')==str(act[1])and x.get('selectCurrent')is True and x['trusted']is True and x['stage']=='early']
  else:matches=[x for x in ev if x['type']=='click'and x['id']==selector[1:]and x['tag']=='BUTTON'and x['trusted']is True and x['stage']=='early']
  need(len(matches)==1 and matches[0]['raw']==a['raw']and matches[0]['writes']==a['writes']and matches[0]['lease']==a['lease'],'actual native source form and lease')
  bracket_write(transport,a,z,transition(state(a['raw']),act),used);return
 if k in ('part','partPrime'):
  a,z=part_namespace(q,snap);part=q['id'];asset=q['asset'];native_part_change(a,z,part,between(a,z,transport));unchanged(a,z,'documentary part choice no fictional write')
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
  else:need(u['documentary']['ready']is None and drawing_view(h)==drawing_view(u)and h['theme']!=u['theme'],'actual document while GL held source theme change cannot render')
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
  unchanged(a,z,'native chooser cancellation no write');need(any(x['type']=='cancel'and x['trusted']and x['id']=='bond-loop-file'and not x.get('files')for x in between(a,z,transport)),'actual native chooser cancel and empty native FileList')
 elif k=='consent':
  need(a['ledger']['modal']and not z['ledger']['modal'],'actual native modal before and after replacement');need(any(x['type']=='click'and x['trusted']and x['id']=='bond-loop-accept'for x in between(a,z,transport)),'actual trusted affirmative source consent')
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
ROLE_TAGS={'h1.pageTitle':'H1','#bond-doc-asset':'P','#bond-doc-part-info':'P','#bond-loop-reading':'OUTPUT','#bond-loop-comparison':'P','#bond-loop-selection':'P','#bond-loop-chart-note':'P','#bond-loop-authority':'STRONG','#bond-loop-status':'SPAN'}
def source_image_owner(q,selector):
 need(q['connected']is True and q['ownerDocument']is True,'actual current exact source image owner')
 if selector in ROLE_TAGS:need(q['tag']==q['rootTag']==ROLE_TAGS[selector]and(q['id']==selector[1:]if selector.startswith('#')else'pageTitle'in q['classes']),'native typed source text role')
 elif selector in ('#'+DOC,'#'+DESK):need(q['tag']=='CANVAS'and q['id']==selector[1:],'native exact source canvas')
 elif selector in ('#bond-loop-plan','#bond-loop-profile'):need(q['tag']=='svg'and q['id']==selector[1:],'native exact source SVG')
 elif selector=='.bond-io label:has(#bond-loop-file)':need(q['tag']=='LABEL','exact native file label')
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
 palette={'333a3f','c8d1d4','484e55','d4d6d0','b6a46c','e3ece7','244451','487965','c83532','373e42','c4cecd','e1e5de','edf0e5','d34038','a4816f','ea4833','e5c03f','336353','38616f','ffffff','a97a39','9c8060','373631','ded0b5','968b77','d6ad6a','a05d39','647c83'}
 return mat in palette and color_distance(there,matte_palette(other_theme))>=12 and color_distance(here,there)<=4
def floating_label_geometry(q,a,z,c,expected):
 before=q['floatingLabelBefore'];after=q['floatingLabelAfter']
 if c['kind']=='desk':
  need(before is None and after is None,'no foreign documentary floating label on detached tray')
  return None
 need(before==after and isinstance(before,dict),'exact native source label before/after same compositor')
 v=before;d=a['documentary'];need(d==z['documentary']and v['id']=='bond-doc-part-label'and v['tag']=='DIV'and v['owner']is True and v['parent']=='bond-doc-viewport'and v['canvas']==DOC and v['checked']is d['label'] and v['theme']==a['theme'],'exact source-owned native floating label, current selection and theme')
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
  r=q['rect'];need(q['theme']==theme and row['clip']==[max(0,math.floor(r['x'])),max(0,math.floor(r['y'])),math.ceil(r['x']+r['width']),math.ceil(r['y']+r['height'])],'exact native source owner crop enclosure')
 else:
  r=row['actual'];need(r['ownerTag']=='DIV'and 'bond-scroll'in r['ownerClass'].split()and r['ownerConnected']is True and r['ownerTable']=='bond-loop-record-table'and r['documentOwner']is True,'exact actual record table scroll owner')
  x,y,w,h=r['rect'];rx,ry,rw,rh=r['rowRect'];need(row['clip'][0]==max(0,math.floor(x))and row['clip'][1]==math.floor(ry)and row['clip'][2]<=math.ceil(x+w)and row['clip'][3]==math.ceil(ry+rh),'actual table tile exact owner crop enclosure')
 if k=='webgl':
  c=q['camera'];cb=q['cameraBefore'];kind=c['kind'];id=c['rendererCanvas'];camera_check(c,kind);camera_snapshot(cb,a,ev);camera_snapshot(c,z,ev);stable_camera(cb,c)
  need(not any(x['id']==id and a['ordinal']<x['ordinal']<z['ordinal']for x in ev['frames'])and cb['renderOrdinal']==c['renderOrdinal'],'static native screenshot no source draw or clear between pre/post source camera/snapshot')
  need(geometry is not None and geometryBefore is not None and geometry['id']==q['geometry']and geometryBefore['id']==q['geometryBefore']and geometry['id']!=geometryBefore['id']and {k:v for k,v in geometry.items()if k not in('id','ordinal','time')}=={k:v for k,v in geometryBefore.items()if k not in('id','ordinal','time')}and geometry['raw']==a['raw']==z['raw'] and geometryBefore['ordinal']<a['ordinal']<geometry['ordinal']<z['ordinal'] and all(g['documentToken']==a['documentToken']and g['rawUnits']==units(a['raw'])and g['writes']==a['writes']and g['lease']==a['lease']for g in (geometry,geometryBefore)),'exact current pre/post native screenshot geometry source ordinal/identity/raw')
  need(c['context']==a['graphics'][id]['context']==z['graphics'][id]['context'],'actual source image same owned native context')
  ev=doc(transport,a)[2];frames=[x for x in ev['frames']if x['id']==id and x['kind']=='clear'and x['ordinal']<=z['ordinal']];need(frames and frames[-1]['context']==c['context']and equal_numeric(frames[-1]['color'],expected['matte'][theme],2e-7),'actual image latest native source clear/matte');draws=[x for x in ev['frames']if x['id']==id and x['kind']=='draw'and frames[-1]['ordinal']<x['ordinal']<=z['ordinal']];need(draws and draws[-1]['ordinal']==c['renderOrdinal']and draws[-1]['context']==c['context']and draws[-1]['bound']['scene']==c['scene']and draws[-1]['bound']['camera']==c['camera']and equal_numeric(draws[-1]['bound']['matrix'],c['matrix'])and equal_numeric(draws[-1]['bound']['projection'],c['projection'])and draws[-1]['actual']==c['backing']and draws[-1]['raw']==a['raw']and draws[-1]['writes']==a['writes']and draws[-1]['lease']==a['lease']and current_frame_rect(draws[-1],c),'exact latest source-owned native draw/current scene camera context viewport backing raw and lease')
  palette=(232,223,206)if theme=='light'else(48,47,45);pixels=im.getdata();matte=sum(max(abs(x-y)for x,y in zip(s,palette))<=4 for s in pixels);distinct=len({s for s in pixels});need(matte>=.02*im.width*im.height and distinct>40,'actual visible native model plus matching matte and nonflat geometry')
  need(geometry is not None and geometry['scene']==c['scene']and geometry['context']==c['context'],'actual image same independently verified source scene')
  if kind=='desk':
   texture_roster(geometry,expected);texture_roster(geometryBefore,expected)
   tex=[m['texture']for m in geometry['meshes']if m.get('texture')is not None];need(len(tex)==17 and len({t['texture']for t in tex})==17 and len({t['call']['ordinal']for t in tex})==17,'exact unique source mesh texture and actual text call roster')
   cs=read(pathlib.Path(root).parent/'scan.json');site=next(x for x in cs if x['phase']=='trayLabel');need(any(p['requests'][i]['url']==p['origin']+site['file']and p['requests'][i]['type']=='Script'and p['bodies'][i]['sha256']==site['sha256']for i in d['ids']),'actual tray label painter exact same observed compiled document module body')
   for t in tex:
    call=t['call'];need(call['documentToken']==a['documentToken'] and type(call['ordinal'])is int and 0<call['ordinal']<a['ordinal']and type(call['time'])in(int,float)and math.isfinite(call['time'])and call['time']<=a['time'],'actual source texture current document and pre-image chronology');source_stack(call['stack'],cs,'trayLabel','desk',p['origin'])
   if row['name'].endswith('-cards')and a['client'][0]>=1000:need(texture_projected(im,row['clip'],c,geometry,expected),'actual projected full desktop source label texture roster')
  elif c['asset']=='history'and row['name'].endswith('-console'):need(history_texture_projected(im,row['clip'],c,geometry,expected),'actual original historical bitmap projection')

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
    if paired_material_support(mesh,p,other.getpixel((X,Y)),other_theme):
     a1,a2=distributed[group];distributed[group]=(a1,a2+1)
  need(sufficient(),'distributed actual model interior and exterior matte support across projected source geometry')
 elif k=='file':
  need(q['input']['id']=='bond-loop-file'and q['input']['type']=='file'and q['input']['tag']=='INPUT'and contains([q['rect'][k]for k in ('x','y','width','height')],q['input']['rect'],1),'actual complete native contained chooser image')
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
  marker=[name for name,tokens in [('documentary',('no operational controls.','Original metric GLB loaded')),('desk',('Fictional loop review base','FRAME_TAB nominal fixture')),('state',('Saved fictional loop revision','bondtec-fictional-loop-report-')),('vendor',('THREE.GLTFLoader:','is missing URI and bufferView'))]if all(t in text for t in tokens)]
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
PRIOR_FIRST=json.loads("{\"run\":53068574578,\"head\":\"a24501d4f0cffc67c1e3f5289b80101cb873f281\",\"branch\":\"equipment/qa-08-03-bondtec-first-dc2f26\",\"conclusion\":\"failure\",\"jobs\":{\"capture (pointer)\":[164330473461,\"success\"],\"capture (lifecycle)\":[164330473652,\"success\"],\"capture (visual)\":[164330473685,\"success\"],\"capture (consent)\":[164330473702,\"success\"],\"capture (narrow_768)\":[164330473731,\"success\"],\"capture (gl)\":[164330473818,\"success\"],\"capture (integrity)\":[164330473858,\"success\"],\"capture (focus)\":[164330473865,\"success\"],\"capture (viewport)\":[164330473895,\"success\"],\"capture (normal)\":[164330473979,\"failure\"],\"capture (narrow_320)\":[164330473991,\"success\"],\"capture (authority)\":[164330474054,\"success\"],\"capture (narrow_390)\":[164330474080,\"success\"],\"strict-union\":[164335337415,\"failure\"]},\"artifacts\":{\"bondtec-0803-strict-union\":[18374070147,727780,\"sha256:0e4b0107eb2cfc3f98c2bfeba19f44d3bdb4a570c6b4dcd2cacebfdf34d34699\"],\"bondtec-0803-narrow_768\":[18373620889,19913321,\"sha256:27f84dd5aa21b1c6a1745738bc00ddaa48dd074c15ea20c8d2ca7bf4af3303e6\"],\"bondtec-0803-narrow_390\":[18373521754,17570878,\"sha256:43bf125fadb0416e46b8b2aaecf8448cff55500af2fb3eadbaa2c653b39cedfb\"],\"bondtec-0803-visual\":[18373510995,25514053,\"sha256:7f3df8024c7dbf7899c9e9120bb151e48eb9ee8304635c218b6d15aabf9b5c72\"],\"bondtec-0803-authority\":[18373496318,1818554,\"sha256:46e83df93686c894fc4c304892d353a6acce40951665a6a1480c68d81c94c310\"],\"bondtec-0803-viewport\":[18373447264,1380163,\"sha256:5a907523f07fb96798be4f5faaf893fff98d30ab9374cb6546fee940fdca1a1b\"],\"bondtec-0803-lifecycle\":[18373410462,1932561,\"sha256:6a20e7e8ad957cca2ab0957373bd49def50436ce351a3397ceb90570345bbe32\"],\"bondtec-0803-integrity\":[18373367054,1194579,\"sha256:6f16b76b9cc3f32a176455c4181b6e356419668a037e842954b9772a25d240a1\"],\"bondtec-0803-focus\":[18373341181,2547688,\"sha256:1f3be71ae727f135a2b49345fae6633c65502c9be00aba513c9ef1d48823013b\"],\"bondtec-0803-pointer\":[18372827891,6407792,\"sha256:b869b9b577a9ae25d35ceb8e19280835fafcaaa000c1bcae700c997d93a2f5ca\"],\"bondtec-0803-narrow_320\":[18372782781,17374481,\"sha256:7685b6d24cbbe6d3bd81172f401b5621653c090045297a5e0b66247fca6b93f1\"],\"bondtec-0803-consent\":[18372573533,1438483,\"sha256:388aab53bc9acba6704187df448bbca310eff2dd135e3c6f8cdbde5b79dbaba8\"],\"bondtec-0803-normal\":[18372439140,1898083,\"sha256:716f1780540f942b9a710a752bef15c19022b53415ef7c9ca00644f891835d28\"],\"bondtec-0803-gl\":[18372039602,1203286,\"sha256:a975e3fed39c6da724c6fdfcc707965a23f6bb2e70a213e3d139e9ff60b31515\"]}}")
def prior_first_receipt(root):
 import zipfile
 d=root/'prior-first';r,j,a=(read(d/x)for x in ('run.json','jobs.json','artifacts.json'));expected=PRIOR_FIRST
 need(read(d/'verified.json')==expected,'exact immutable prior normalized actual RED receipt')
 need((r['id'],r['head_sha'],r['head_branch'],r['run_attempt'],r['event'],r['status'],r['conclusion'])==(expected['run'],expected['head'],expected['branch'],1,'push','completed','failure'),'exact prior official completed RED identity')
 need(j['total_count']==len(j['jobs'])==14 and a['total_count']==len(a['artifacts'])==14,'exact prior complete official jobs/artifacts')
 need({x['name']:[x['id'],x['conclusion']]for x in j['jobs']}==expected['jobs'] and all((x['run_id'],x['head_sha'],x['run_attempt'],x['status'])==(expected['run'],expected['head'],1,'completed')for x in j['jobs']),'exact historical official per-job immutable terminal conclusions')
 for x in j['jobs']:
  steps={v['name']:v['conclusion']for v in x['steps']};name='Exact official natural jobs and independent strict union'if x['name']=='strict-union'else'Actual headful native Chromium case'
  need(steps[name]==expected['jobs'][x['name']][1],'exact old official failed or success step')
 need({x['name']:[x['id'],x['size_in_bytes'],x['digest']]for x in a['artifacts']}==expected['artifacts'] and all(x['workflow_run']['id']==expected['run']and x['workflow_run']['head_sha']==expected['head']and x['workflow_run']['head_branch']==expected['branch']for x in a['artifacts']),'exact prior complete artifact identity')
 for filename,artifact,count in (('strict-union.zip','bondtec-0803-strict-union',34),('normal.zip','bondtec-0803-normal',61)):
  raw=(d/filename).read_bytes();need((len(raw),'sha256:'+SHA(raw))==tuple(expected['artifacts'][artifact][1:]),'exact prior native immutable raw artifact')
  with zipfile.ZipFile(d/filename)as z:
   need(len(z.namelist())==len(set(z.namelist()))==count and z.testzip()is None,'exact historical archive CRC and unique entries')
   lin=json.loads(z.read('lineage.json'));need((lin['qa'],lin['qaTree'],lin['sourceCommit'],lin['sourceTree'],lin['base'],lin['baseTree'])==(expected['head'],'ccdbecd09576f64623ef9e458dea99ea7d0a7b49','dc2f265341dd7225d8621c8892699a7493648209',SOURCE_TREE,BASE,BASE_TREE)and len(lin['qaPaths'])==10 and len(json.loads(z.read('source-pins.json')))==72 and len(json.loads(z.read('scan.json')))==8,'exact old immutable source and QA lineage')
   if filename=='strict-union.zip':
    need('compiled/manifest.json'in z.namelist()and 'compiled/route-graph.json'in z.namelist()and z.read('union.json')==b'','exact old failed strict aggregate raw')
    old=json.loads(z.read('jobs.json'));need(old['total_count']==len(old['jobs'])==14 and {x['name']:[x['id'],x['conclusion']]for x in old['jobs']}=={**expected['jobs'],'strict-union':[164335337415,None]} and all((x['run_id'],x['head_sha'],x['run_attempt'],x['status'])==(expected['run'],expected['head'],1,'in_progress'if x['name']=='strict-union'else'completed')for x in old['jobs']),'exact prior aggregate contemporaneous official query before its failure')
   else:
    status=json.loads(z.read('browser/status.json'));need(status['case']=='normal'and status['revision']==expected['head']and status['pageerrors']==[] and 'No independently visible source target'in status['error']and "'rear_vent.008'"in status['error'],'exact previous failed native passive target')
    runner=json.loads(z.read('runner.json'));need(runner['QA_CASE']=='normal'and runner['GITHUB_RUN_ID']==str(expected['run'])and runner['GITHUB_SHA']==expected['head']and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_REF']=='refs/heads/'+expected['branch'],'exact historical normal native runner')
 return expected

PRIOR_SECOND=json.loads('{"run":53073311046,"head":"1505fe609469619b2ad984693de06fc1458e946b","branch":"equipment/qa-08-03-bondtec-second-dc2f26","conclusion":"failure","jobs":{"capture (authority)":[164345634228,"success"],"capture (integrity)":[164345634387,"success"],"capture (normal)":[164345634426,"success"],"capture (narrow_320)":[164345634465,"success"],"capture (consent)":[164345634469,"success"],"capture (narrow_768)":[164345634477,"success"],"capture (focus)":[164345634483,"success"],"capture (lifecycle)":[164345634552,"success"],"capture (viewport)":[164345634556,"success"],"capture (pointer)":[164345634578,"success"],"capture (gl)":[164345634588,"success"],"capture (visual)":[164345634593,"success"],"capture (narrow_390)":[164345634662,"success"],"strict-union":[164350159425,"failure"]},"artifacts":{"bondtec-0803-gl":[18375750568,3461944,"sha256:e715100de1e9e7750e51267ce66ef56668b9dc4770fb19d17cb283f0a863bc81"],"bondtec-0803-narrow_320":[18375570837,19634766,"sha256:cc7c39be306279b98b5be18065fccc06b10c93535b205ccd303d4c9d41e74b5f"],"bondtec-0803-lifecycle":[18375426406,4190732,"sha256:0ea3a11761dac05898d71cb0dedc8e1ad1a8d1bb774d39be287878f288eda670"],"bondtec-0803-narrow_768":[18375255473,22166060,"sha256:abb499a54d979a2c452b585629f0b4144f1a02380c0ca8b7393ca7201dc1fbbc"],"bondtec-0803-narrow_390":[18375241143,19841143,"sha256:295e59bbfd280bce6efeba87c6e1954b6ed3dc453edac14e224c1a709a8b7036"],"bondtec-0803-authority":[18375231166,4075833,"sha256:e760d2e8e232fa78df99bcbf23bc83a9ddbe4930e63911b5f834010775c3af17"],"bondtec-0803-integrity":[18375231075,3452190,"sha256:29ebc61280dc387f3bd6457f6705ffd96d6916c0eb210ea42daeb54c8e26c688"],"bondtec-0803-visual":[18375016751,27786118,"sha256:78ac4a819dcb160b75b066d7aa10ee60b1779fb2e4cb8c59eb4693f22e7bffcf"],"bondtec-0803-focus":[18374901931,4804299,"sha256:6cde3e25f944b2388c2702fe24e2cf582db67c188723b4de599241a1eefc7d40"],"bondtec-0803-consent":[18374846644,3696332,"sha256:c4ceff019cc4b72d68a8a9f960e7f5ce453b19371c6f8a8183d957f31c470d31"],"bondtec-0803-viewport":[18374764571,3639025,"sha256:70aff39a442494408f17b98d26d7df8f750208c973cade4d742f4cc61a27bc6f"],"bondtec-0803-pointer":[18374699846,8657670,"sha256:0f516760b370e24ffe01e0f44a77a62b7720dce73eaed0b0c78ea44491d8f7ff"],"bondtec-0803-normal":[18374699136,7553052,"sha256:a11c9ff9bb394924bcdc96a1eccfe072e40494e150790c6a99e3cfa05aaeef7f"],"bondtec-0803-strict-union":[18373894975,2985615,"sha256:2c69a075dae776287ca5d239ad3b5021e58eb7838e13ccab81baec74a44149b5"]}}')
def prior_second_receipt(root):
 import zipfile
 d=root/'prior-second';r,j,a=(read(d/x)for x in ('run.json','jobs.json','artifacts.json'));expected=PRIOR_SECOND
 need(read(d/'verified.json')==expected,'exact immutable second normalized actual RED receipt')
 need((r['id'],r['head_sha'],r['head_branch'],r['run_attempt'],r['event'],r['status'],r['conclusion'])==(expected['run'],expected['head'],expected['branch'],1,'push','completed','failure'),'exact second official completed RED identity')
 need(j['total_count']==len(j['jobs'])==14 and a['total_count']==len(a['artifacts'])==14,'exact second complete official jobs/artifacts')
 need({x['name']:[x['id'],x['conclusion']]for x in j['jobs']}==expected['jobs'] and all((x['run_id'],x['head_sha'],x['run_attempt'],x['status'])==(expected['run'],expected['head'],1,'completed')for x in j['jobs']),'exact second official terminal conclusions')
 for x in j['jobs']:
  steps={v['name']:v['conclusion']for v in x['steps']};name='Exact official natural jobs and independent strict union'if x['name']=='strict-union'else'Actual headful native Chromium case'
  need(steps[name]==expected['jobs'][x['name']][1],'exact second official failed or success step')
 need({x['name']:[x['id'],x['size_in_bytes'],x['digest']]for x in a['artifacts']}==expected['artifacts'] and all(x['workflow_run']['id']==expected['run']and x['workflow_run']['head_sha']==expected['head']and x['workflow_run']['head_branch']==expected['branch']for x in a['artifacts']),'exact second complete artifact identity')
 raw=(d/'strict-union.zip').read_bytes();need((len(raw),'sha256:'+SHA(raw))==tuple(expected['artifacts']['bondtec-0803-strict-union'][1:]),'exact second native immutable raw aggregate')
 with zipfile.ZipFile(io.BytesIO(raw))as z:
  need(len(z.namelist())==len(set(z.namelist()))==40 and z.testzip()is None,'exact second historical archive CRC and unique entries')
  lin=json.loads(z.read('lineage.json'));need((lin['qa'],lin['qaTree'],lin['sourceCommit'],lin['sourceTree'],lin['base'],lin['baseTree'])==(expected['head'],'f3e2cd10e34225a7a7572fd7c669538fc25dc081','dc2f265341dd7225d8621c8892699a7493648209',SOURCE_TREE,BASE,BASE_TREE)and len(lin['qaPaths'])==10 and len(json.loads(z.read('source-pins.json')))==72 and len(json.loads(z.read('scan.json')))==8,'exact second immutable source and QA lineage')
  need('compiled/manifest.json'in z.namelist()and 'compiled/route-graph.json'in z.namelist()and z.read('union.json')==b'','exact second failed strict aggregate raw')
  old=json.loads(z.read('jobs.json'));need(old['total_count']==len(old['jobs'])==14 and {x['name']:[x['id'],x['conclusion']]for x in old['jobs']}=={**expected['jobs'],'strict-union':[164350159425,None]} and all((x['run_id'],x['head_sha'],x['run_attempt'],x['status'])==(expected['run'],expected['head'],1,'in_progress'if x['name']=='strict-union'else'completed')for x in old['jobs']),'exact second aggregate contemporaneous official query before failure')
  for n in ('verified.json','strict-union.zip','normal.zip'):need(z.read('prior-first/'+n)==(root/'prior-first'/n).read_bytes(),'exact second immutable nested first RED '+n)
 return expected

def verify(root,case,revision,independent):
 b=root/'browser';status=read(b/'status.json');need(status=={'case':case,'revision':revision,'error':None,'pageerrors':[]},'official native case producer status')
 expected=read(independent/'expected24.json');need(equal_numeric(read(root/'expected24.json'),expected)and equal_numeric(read(root/'expected22.json'),expected),'actual independent dual Node geometry and canonical oracle')
 src=expected['source'];need({k:v for k,v in src.items()if k!='embedded'}=={'three':'182','modelBytes':828544,'modelSha':'d524630c2c673d894964df67ec5d07e54d77be4998fe8580eee4cade5b4e45fe','historyBytes':142517,'historySha':'886bc7d2c8aa39e6a546ca31a051396ad3c65c8c7bcb2509adb9e30c2822e7ee','historyRawSha':'2ec2b1b613e727c3131361ee91d96a7a574e7bdcd62d9630e23d22ebdf4c162d'},'exact original and installed historical donor')
 emb=src['embedded'];png=base64.b64decode(emb['base64'],validate=True);need(emb['mime']=='image/png' and {k:emb[k]for k in EMBEDDED}==EMBEDDED and len(png)==EMBEDDED['bytes']and SHA(png)==EMBEDDED['sha256'],'exact original embedded console image')
 combos={(r,a,p,t,u)for r in RISES for a in ALIGN for p in PAIRS for t,u in ((False,False),(True,False),(True,True))};seen=set()
 for row in expected['fixtures']:
  v=state(row['raw']);key=tuple(v[k]for k in ('rise','alignment','selected','seated','applied'));need(key not in seen,'unique canonical configuration');seen.add(key);body=row['reportJSON'];need(row['reportDigest']==SHA(body.encode())and equal_numeric(json.loads(body),report(v)),'exact independent canonical report')
 need(len(expected['fixtures'])==72 and seen==combos,'complete independent 72 fictional configurations')
 build=read(independent/'built-index.json');sites=read(independent/'scan.json');need(read(root/'built-index.json')==build and read(root/'graph.json')==read(independent/'graph.json')and read(root/'scan.json')==sites,'independent standard rebuilt exact emitted route/AST closure and compiled source sites')
 site_roster={'desk-blob','desk-ray','desk-render','desk-trayLabel','desk-write','documentary-ray','documentary-render','vendor-embeddedBlob'}
 need(len(sites)==8 and {q['kind']+'-'+q['phase']for q in sites}==site_roster,'exact eight native source sites')
 need(read(root/'compiled'/'route-graph.json')==read(root/'graph.json') and read(independent/'compiled'/'route-graph.json')==read(independent/'graph.json'),'same raw retained and independently parsed exact route graph');compiled_receipt(root,independent,sites)
 minifier=read(root/'minifier-fixture.json');need(minifier==read(independent/'minifier-fixture.json')and minifier['version']=='0.25.12'and [(x['type'],x['raw'],x['decoded'])for x in minifier['rows']]==[('UnaryExpression','!0',True),('UnaryExpression','!1',False)]and [(r['file'],r['classes'])for r in minifier['markerMinified']]==[('review-client.mjs',['documentary']),('loop-rig.mjs',['desk']),('loop-client.mjs',['state']),('GLTFLoader.js',['vendor'])] and all(type(r['bytes'])is int and r['bytes']>0 and re.fullmatch(r'[0-9a-f]{64}',r['sha256'])for r in minifier['markerMinified']) and minifier['combinedClasses']==['documentary','desk','state','vendor'] and {q for r in minifier['markerMinified']for q in r['sites']}==site_roster,'exact independent minifier source identities')
 wrapper='('+pathlib.Path(__file__).with_name('runtime.js').read_text()+')('+json.dumps(dict(key=KEY,seed=None,seedEnabled=False,seedId='fixture'),separators=(',',':'))+')'
 need(minifier['runtimeWrapperSha']==SHA(wrapper.encode()),'exact parsed native injection wrapper')
 sourcepins=read(root/'source-pins.json');need(sourcepins==read(pathlib.Path(__file__).with_name('source-pins.json'))==read(independent/'source-pins.json')and len(sourcepins)==72,'exact source pin roster retained');pins={q['path']:q for q in sourcepins}
 for p,q in pins.items():
  raw=pathlib.Path(p).read_bytes();need(len(raw)==q['bytes']and SHA(raw)==q['sha256']and hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==q['git'],'independent raw source pin '+p)
 lineage=read(root/'lineage.json');need(lineage==read(independent/'lineage.json')and lineage['base']==BASE and lineage['baseTree']==BASE_TREE and lineage['sourceTree']==SOURCE_TREE and lineage['qa']==revision and lineage['sourceCommit']=='dc2f265341dd7225d8621c8892699a7493648209','exact approved direct-source and first natural isolated QA lineage')
 natural=read(root/'first-natural-event.json');need(natural=={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':revision,'ref':BRANCH}and natural['created']is True and natural['forced']is False and natural['deleted']is False,'exact first natural branch event')
 for version in ('22','24'):
  tap=(root/('source'+version+'.tap')).read_text();need(re.search(r'^# tests 55$',tap,re.M)and re.search(r'^# pass 55$',tap,re.M)and re.search(r'^# fail 0$',tap,re.M)and re.search(r'^# cancelled 0$',tap,re.M)and re.search(r'^# skipped 0$',tap,re.M),'exact dual source55 TAP')
  orig=(root/('original'+version+'.tap')).read_text();need(re.search(r'^# pass 4$',orig,re.M)and re.search(r'^# fail 0$',orig,re.M),'original exact model/drawing source tests')
 transport=read(b/'transport.json');count=transport_check(transport,build,sites,case,expected['matte'],pins)
 ss=read(b/'snapshots.json');snap=snapshot_index(ss)
 native_history(transport,ss)
 for s in ss:
  verify_snap(s,case,transport);ev=doc(transport,s)[2]
  for id,d in s['graphics'].items():
   frames=[q for q in ev['frames']if q['id']==id and q['ordinal']<s['ordinal']]
   need(d.get('draws',0)==sum(q['kind']=='draw'for q in frames)and d.get('clears',0)==sum(q['kind']=='clear'for q in frames)and d.get('badDraws',0)==0,'exact source snapshot native draw-prefix receipt')
   if frames:need(all(q['context']==d['context']for q in frames),'actual same claimed native context')
 gs=read(b/'geometry.json');need([q['id']for q in gs]==list(range(len(gs))),'unique actual geometry identity')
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
 for q in actions:action_verify(q,snap,gs,transport,expected,used)
 files=read(b/'files.json');downloads=read(b/'downloads.json')
 for q in files:
  a,z=snap[q['before']],snap[q['after']];raw=(b/q['file']).read_bytes();need(q['actualChooser']is True and pathlib.Path(q['sourcePath']).name==q['name'] and q['name']==q['file'] and (len(raw),SHA(raw))==(q['bytes'],q['sha256']),'exact user-authorized test file bytes')
  e=between(a,z,transport);selected=[x for x in e if x['type']=='change'and x['id']=='bond-loop-file'and x['trusted']and len(x.get('files',[]))==1];need(len(selected)==1,'exact native file selection')
  f=selected[0]['files'][0];need(f['name']==q['name']and f['size']==len(raw)and abs(f['lastModified']-q['mtimeNs']/1e6)<=2,'exact native selected file identity/bytes');unchanged(a,z,'file selection itself cannot write')
  ev=doc(transport,a)[2];reads=[x for x in ev['fileReads']if selected[0]['ordinal']<x['ordinal']<z['ordinal']and x['name']==q['name']];need(len(reads)==1 and reads[0]['documentToken']==a['documentToken']and reads[0]['size']==len(raw)and reads[0]['lastModified']==f['lastModified']and selected[0]['ordinal']<reads[0]['ordinal']<reads[0]['resolvedOrdinal']<z['ordinal']and base64.b64decode(reads[0]['base64'],validate=True)==raw and reads[0]['raw']==reads[0]['resolvedRaw']==a['raw']and reads[0]['writes']==reads[0]['resolvedWrites']==a['writes']and reads[0]['lease']==reads[0]['resolvedLease']==a['lease']==lease_at(ev,reads[0]['ordinal'])==lease_at(ev,reads[0]['resolvedOrdinal']) and reads[0]['units']==reads[0]['resolvedUnits']==units(a['raw']),'actual native File read exact bytes and current lease')
  need(any(x['type']=='click'and x['trusted']and x['id']=='bond-loop-file'and x['ordinal']<selected[0]['ordinal']for x in e),'actual native file chooser click before selection')
  if q['name']=='valid-import.json':
   x=next(y for y in actions if y['kind']=='consent');before,after=snap[x['before']],snap[x['after']];need(z['ordinal']<=before['ordinal']and before['raw']==a['raw'],'exact current offered file linked to affirmative modal')
   s=state(raw.decode());s['revision']=state(before['raw'])['revision']+1;bracket_write(transport,before,after,s,used)
   ev=doc(transport,a)[2];modals=[x for x in ev['modals']if reads[0]['resolvedOrdinal']<x['ordinal']<after['ordinal']];need([x['method']for x in modals]==['showModal','close']and modals[0]['before']is False and modals[0]['after']is True and modals[1]['before']is True and modals[1]['after']is False and all(x['id']=='bond-loop-consent'and x['documentToken']==a['documentToken']and x['raw']==a['raw']and x['writes']==a['writes']and x['lease']==a['lease']for x in modals)and modals[0]['afterOrdinal']<before['ordinal']<modals[1]['ordinal']and all(lease_at(ev,x['ordinal'])==a['lease']for x in modals),'actual exact selected file opens current modal then native consent closes')
   need(not any(x['id']=='bond-loop-file'and x['type']in('change','cancel')and x['trusted']and selected[0]['ordinal']<x['ordinal']<after['ordinal']for x in ev['events']),'no later selection/cancellation invalidates current offered file')
  elif q['name'].startswith('bad-'):need(not z['ledger']['modal']and 'Import refused:'in z['ledger']['status'],'actual malformed file refusal')
 for q in downloads:
  a,z=snap[q['before']],snap[q['after']];unchanged(a,z,'native export cannot write')
  raw=(b/q['file']).read_bytes();need((len(raw),SHA(raw))==(q['bytes'],q['sha256']),'exact downloaded native file bytes')
  sel=q['selector'];kind='desk';v=state(a['raw'])
  if sel=='#bond-loop-save':need(raw==canonical(v).encode(),'exact canonical native state export');filename='bondtec-fictional-loop-'+str(v['revision'])+'.json'
  else:
   need(sel=='#bond-loop-report'and raw.endswith(b'\n')and equal_numeric(json.loads(raw),report(v)),'independent native neutral report');filename='bondtec-fictional-loop-report-'+str(v['revision'])+'.json'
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
  need(rn=={'doc-head','doc-console','doc-passive','desk-wire','desk-rise','desk-transform','desk-align','desk-seat','desk-reseat','desk-realign','desk-passive','history-head','history-passive'}and ak=={'loopForm':5,'partPrime':2,'part':25}and {x['name']for x in actions if x['kind']=='loopForm'}=={'form-wire','form-rise','form-transform','form-align','form-reset'}and part_event_roster(actions,snap,transport)and len(downloads)==2,'complete native original and historical part and fictional control roster')
 elif case=='pointer':need(rn=={*['pointer-desk-'+x for x in('mouse','pen','touch')],*['pointer-doc-'+x for x in('mouse','pen','touch')],'touch-recovery',*['overlay-'+r+'-'+x+'-recovery' for r in('desk','documentary')for x in('mouse','pen','touch')]}and ak=={'drag':1,'touchCancel':1,'unheld':2,'overlay':6},'complete native pointer/physical overlay roster')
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
  need(ak=={'authority':1}and rn=={'writer-wire','exclusive-successor'},'complete native authority roster')
  a,z=snap['peer-denied-before'],snap['peer-denied-after'];unchanged(a,z,'native denied peer no write');need(z['ledger']['authority']=='Read only' and 'No exclusive lock'in z['ledger']['status'],'actual peer denial')
 elif case=='consent':
  need(ak=={'chooserCancel':1,'consent':1}and len(files)==5 and len(downloads)==2 and snap['import-reload']['raw']==snap['valid-accepted']['raw'],'complete native file/consent/reload roster')
  a,z=snap['valid-cancel.json:after'],snap['dialog-rejected'];unchanged(a,z,'native reject');need(a['ledger']['modal']and not z['ledger']['modal']and any(x['trusted']and x['type']=='click'and x['id']=='bond-loop-reject'for x in between(a,z,transport)),'exact actual native reject')
 elif case=='gl':need(ak=={'gl':3}and {q['name']for q in actions}=={'delayed-documentary','ledger-live','documentary-live'},'complete actual native GL roster')
 elif case=='lifecycle':need(ak=={'lifecycle':1}and rn=={'lifecycle-write','lifecycle-successor'},'complete actual native lifecycle')
 elif case=='integrity':
  a,z=snap['corrupt-start'],snap['integrity-recovered'];need(a['raw']=='wrong\x00\ud800\n'and a['writes']==z['writes']==0 and len(downloads)==1 and any(q['type']=='storage'and q['trusted']and q.get('storageLocal')and q.get('key')==KEY and q.get('oldValue')==a['raw']and q.get('newValue')==z['raw']for q in between(a,z,transport)),'actual lossless corrupt source raw/peer recovery')
  end=snap['integrity-retired'];need(end['raw']==a['raw']and end['writes']==z['writes']==0 and end['ledger']['authority']=='Read only'and end['ledger']['reading'].startswith('Last verified snapshot, not current · ')and end['ledger']['chartNote']=='Last verified geometry only; current stored plan unknown.' and end['ledger']['save']and end['ledger']['report'],'exact native later peer corruption, no fabricated current state or export')

 elif case=='viewport':need(ak=={'viewport':10}and {(q['canvas'],q['name'])for q in actions}=={(i,n)for i in(DOC,DESK)for n in ('collapsed','positive','fractional','subpixel','recovered')},'complete both-source native layout intervention cases')
 else:
  need(ak=={'visualCam':16,'loopForm':6}and rn=={'visual-wire','visual-rise','visual-selected'}and len(roles)==18 and len([q for q in images if q['kind']=='webgl'])==16 and len([q for q in images if q['kind']=='chart'])==12 and len([q for q in images if q['kind']=='file'])==2,'exact both-theme native image and action roster')
  layout_checks(layout,case,snap)
  want={(theme+'-'+asset+'-'+view,'#'+id,'webgl')for theme in('light','dark')for asset,id,views in [('direct',DOC,('whole','head','stage')),('history',DOC,('whole','console','head')),('desk',DESK,('overview','cards'))]for view in views}
  for theme in ('light','dark'):
   want.update((theme+'-'+view+'-'+str(rise),'#bond-loop-'+view,'chart')for rise in(120,240,250)for view in('plan','profile'));want.add((theme+'-file-control','.bond-io label:has(#bond-loop-file)','file'))
   want.update((theme+'-role-'+v.replace('#','').replace('.','-'),v,'role')for v in ROLE_TAGS)
  ordinary=[(x['name'],x['selector'],x['kind'])for x in images if x['kind']!='table'];need(len(ordinary)==len(want)and set(ordinary)==want and len({x['name']for x in images})==len(images),'exact source visual names/selectors and theme roster')
  need({(x['name'],x['selector'])for x in roles}=={(n,v)for n,v,k in want if k=='role'},'exact typed native role census')
  need(all(x['selector']=='.bond-scroll:has(#bond-loop-record-table)'and re.fullmatch(r'(light|dark)-table-0-\d+-\d+',x['name'])for x in images if x['kind']=='table'),'exact native table owner/name roster')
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
    d,l=a['documentary'],a['ledger'];want={'h1.pageTitle':'F&S Bondtec 5630i · Assembly geometry','#bond-doc-asset':d['asset'],'#bond-doc-part-info':d['partInfo'],'#bond-loop-reading':l['reading'],'#bond-loop-comparison':l['comparison'],'#bond-loop-selection':l['selection'],'#bond-loop-chart-note':l['chartNote'],'#bond-loop-authority':l['authority'],'#bond-loop-status':l['status']}[q['selector']]
    need(sum(r['name']==q['name']and r['selector']==q['selector']and r['detail']==q['detail']for r in roles)==1,'actual source role image receipt');glyphs+=role_verify(im,q['detail'],theme,q['clip'],want,b,(*doc(transport,a)[:2],a))
  for theme in ('light','dark'):
   subset=[q for q in images if q['kind']=='table'and q['name'].startswith(theme+'-table-0-')];need(subset,'native source table tiles');glyphs+=table_verify(b,subset,theme,state(snap[theme+'-visual-end']['raw']))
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
  bodies={ENTRY:b'<script type="module" src="/_astro/a.js"></script>','/_astro/a.js':b'const a="Original metric GLB loaded",b="no operational controls."','/_astro/helper.js':b'export const h=1'}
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
 origin='http://127.0.0.1:1234';docurl=origin+ROOT;parent='/_astro/simulator.Exact.js';asset='/equipment/08-03/bondtec-5630i.glb'
 graph={ENTRY:{'edges':[dict(parent=ENTRY,path=parent,url=parent,kind='html-script')]},parent:{'edges':[dict(parent=parent,path=asset,url=asset,kind='explicit-loader',loaderMethod='loadAsync',callStartLine=0,callStartColumn=100,callEndLine=0,callEndColumn=145)]},asset:{}}
 req=dict(url=origin+asset,type='Fetch',initiator={'type':'script','url':origin+parent,'lineNumber':0,'columnNumber':110});live={ENTRY:{ROOT},parent:{parent},asset:{asset}}
 pos(exact_parent(req,asset,asset,origin,graph,docurl,live),'exact original native typed GLB loader')
 for typ in ('Image','Script','XHR'):neg(lambda typ=typ:exact_parent(dict(req,type=typ),asset,asset,origin,graph,docurl,live),'wrong loader type')
 for col in (99,146,999):neg(lambda col=col:exact_parent(dict(req,initiator=dict(req['initiator'],columnNumber=col)),asset,asset,origin,graph,docurl,live),'wrong loader coordinate')
 for path in ('/simulations/crystal-palace/working-models/08-03.glb.gz',):
  g=copy.deepcopy(graph);g[parent]['edges'][0].update(path=path,url=path,loaderMethod='fetch');g[path]={};q=dict(req,url=origin+path);pos(exact_parent(q,path,path,origin,g,docurl,live),'exact history gzip fetch')
  neg(lambda:exact_parent(dict(q,type='Image'),path,path,origin,g,docurl,live),'historical wrong type')
 def glrow(typ,stage,ordinal,token):return dict(id=DOC,type=typ,stage=stage,eventToken=token,trusted=True,canvasCurrent=True,context=1,tag='CANVAS',currentWindow=stage=='early',currentTargetNull=stage=='post-task',phase=1 if stage=='early'else 0,ordinal=ordinal,time=ordinal,url=docurl,targetWindow=False,targetDocument=False,defaultPrevented=typ=='webglcontextlost'and stage=='post-task',canvasLost=typ=='webglcontextlost')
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
 A=canonical(dict(state(None),revision=1,selected='W1'));B=canonical(dict(state(None),revision=2,selected='W2'));url='http://127.0.0.1:4000'+ROOT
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
 # Station-specific fictional geometry and strict schema, independent from source modules.
 a=state(None);pos(report(a)['selected']['overlap']and report(a)['selected']['verticalMargin']<0,'default fictional W2 expanded tab overlap')
 for rise in RISES:
  for alignment in ALIGN:
   for wire in PAIRS:
    for seated,applied in ((False,False),(True,False),(True,True)):
     q=dict(a,rise=rise,alignment=alignment,selected=wire,seated=seated,applied=applied);r=report(state(canonical(q)))
     need(r['selected']['id']==wire and len(r['pads'])==4 and len(r['wires'])==2 and all(len(x['path'])==65 for x in r['wires']) and set(x['wire']for x in r['edges'])=={w['id']for w in r['wires']if seated and applied and not w['overlap']},'complete independent finite fictional geometry/edge roster')
     for chart in ('bond-loop-plan','bond-loop-profile'):
      E=svg_expected(q,chart);need(len(E)==23 if chart.endswith('plan')else len(E)==11,'exact source chart typed element roster')
      for e in E:
       if 'segments' not in e:continue
       path=' '.join(' '.join(('M'if j==0 else'L')+format(x,'.6f')+' '+format(y,'.6f')for j,(x,y)in enumerate(line))for line in e['segments']);path_match(parse_path(path),e['segments'])
       forged=copy.deepcopy(parse_path(path));forged[0][0][0]+=.05;neg(lambda forged=forged,e=e:path_match(forged,e['segments']),'shifted independent chart vertex')
     pos(True,'all72 independent geometry/report/chart configurations')
 for k,v in [('revision',True),('revision',1.5),('rise',0),('rise','250'),('alignment','foreign'),('selected','W9'),('seated',False),('applied',1),('equipment','foreign'),('schema','foreign')]:neg(lambda k=k,v=v:state(canonical(dict(a,**{k:v}))),'invalid canonical member '+k)
 for raw in [canonical(a)+' ',canonical(a).replace('"revision":0','"revision":0,"revision":0'),canonical(report(a))]:neg(lambda raw=raw:state(raw),'noncanonical source')
 for act in [['wire','bad'],['rise',99],['alignment','bad'],['seat','extra'],['unknown']]:neg(lambda act=act:transition(a,act),'unsupported fictional action')
 for bad in ('M0 0 Q1 1 2 2','M0 0 L1','M0 0 L NaN 1','M0 0 C1 1 2 2 3 3'):
  neg(lambda bad=bad:parse_path(bad),'unsupported/nonfinite SVG path')
 pos(transition(transition(a,['seat']),['seat'])['applied'] is False,'reseating alone cannot confirm fictional alignment')
 q=transition(a,['alignment','quarter-turn']);pos(not q['applied'] and len(report(q)['edges'])==0,'transformed geometry requires explicit fictional registration')
 # Modeled exact aspect-fit plaque receipts based on independent pinned font
 # metrics and full source paint, not native acceptance.
 def make_texture(W,H,text,n=None):
  px=max(4,rnd(W*.055));py=max(4,rnd(H*.085));rw=W-2*px;rh=H-2*py
  def font(n):return ImageFont.truetype(FONT_PATHS['Twentieth Century/700'],n)
  def metric(font,text):
   b=pinned_ink(font,text);return dict(width=font.getlength(text),left=-b[0]if b else 0,right=b[2]if b else 0,ascent=-b[1]if b else 0,descent=b[3]if b else 0)
  def fontstr(n):return 'bold '+str(n)+'px Twentieth Century, Arial, sans-serif'
  cap=math.ceil(rh*2);size=n or next(j for j in range(cap,0,-1)if (lambda m:m['left']+m['right']<=rw and m['ascent']+m['descent']<=rh)(metric(font(j),text)));ft=font(size);m=metric(ft,text);x=px+(rw+m['left']-m['right'])/2;y=py+(rh+m['ascent']-m['descent'])/2
  paper=(238,227,206);ink=(40,38,32);borderColor=(72,66,58);im=Image.new('RGB',(W,H),paper);edge=max(1,rnd(H*.022));inset=max(2,rnd(H*.025));p=im.load()
  for yy in range(H):
   for xx in range(W):
    bc=texture_border_coverage(W,H,inset,edge,xx,yy)
    if bc:p[xx,yy]=tuple(rnd(a+(b-a)*bc)for a,b in zip(paper,borderColor))
  ImageDraw.Draw(im).text((x,y),text,font=ft,fill=ink,anchor='ls')
  paint=dict(ordinal=1,time=1,documentToken='D',width=W,height=H,color='#eee3ce');border=dict(ordinal=2,time=2,documentToken='D',x=inset,y=inset,width=W-2*inset,height=H-2*inset,color='#48423a',lineWidth=edge)
  hist=[dict(text=text,align='left',baseline='alphabetic',ordinal=3+i,time=3+i,documentToken='D',font=fontstr(j),**metric(font(j),text))for i,j in enumerate([size+1,size]if size<cap else[size])]
  call=dict(text=text,x=x,y=y,argc=3,maxWidth=None,color='#282620',align='left',baseline='alphabetic',canvas='detached-source-texture',owner=True,font=fontstr(size),advances=[ft.getlength(text[:j])for j in range(len(text)+1)],whole=m,fonts=[dict(status='loaded',family='Twentieth Century',weight='700')],ordinal=5,time=5,documentToken='D',charMetrics=[dict(char=c,**metric(ft,c))for c in text],measureHistory=hist)
  return dict(sourceMesh='m1',canvasOwner=True,width=W,height=H,colorSpace='srgb',texture='tx1',png=enc(im),paint=paint,border=border,call=call),dict(size=[W,H],text=text)
 def enc(im):
  b=io.BytesIO();im.save(b,format='PNG');return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
 specs=[(2253,111,'FICTIONAL LOOP REVIEW / Z ×4'),(369,90,'FRAME TAB'),*[(104,70,x)for x in('D1','P1','D2','P2')],*[(311,111,x)for x in('W1','W2')],*[(475,111,x)for x in('120','240','250','500')],*[(578,111,x)for x in('ORIGIN','SHIFT','QUARTER')],(557,131,'SEAT / REMOVE'),(516,131,'CONFIRM')]
 names=['Board identity','Fixture label','Coupon pad label D1','Coupon pad label P1','Coupon pad label D2','Coupon pad label P2','Control Wire_W1','Control Wire_W2','Control Rise_120','Control Rise_240','Control Rise_250','Control Rise_500','Control Align_registered','Control Align_shift-right','Control Align_quarter-turn','Control Seat_coupon','Control Confirm_alignment']
 g=dict(kind='desk',scene='S',context=1,documentToken='D',ordinal=200,time=200,meshes=[]);roster={'texts':{}};ordinal=0
 for i,(W,H,txt)in enumerate(specs):
  t,e=make_texture(W,H,txt);pos(texture_pixels(t,'m1',e).size==(W,H),'modeled exact aspect-fit plaque '+txt)
  name=names[i];uid='m'+str(i);t.update(sourceMesh=uid,texture='t'+str(i));roster['texts'][name]=e
  for op in [t['paint'],t['border'],*t['call']['measureHistory'],t['call']]:ordinal+=1;op.update(ordinal=ordinal,time=ordinal)
  g['meshes'].append(dict(name=name,uuid=uid,texture=t))
 pos(texture_roster(g,roster),'integrated all17 actual-shaped globally unique source paint/border/measures/fill')
 history={};pos(texture_roster(g,roster,history)and texture_roster(dict(g,ordinal=201,time=201),roster,history),'same exact unchanged actual texture receipt allowed on later geometry')
 # Distinct canvases with the independently reproduced shared 1/2/3/4
 # chain and unique final calls must fail before any native acceptance.
 bad=copy.deepcopy(g)
 for i,m in enumerate(bad['meshes']):
  t=m['texture'];chain=[t['paint'],t['border'],*t['call']['measureHistory']]
  for j,op in enumerate(chain):op.update(ordinal=j+1,time=j+1)
  t['call'].update(ordinal=100+i,time=100+i)
 neg(lambda:texture_roster(bad,roster),'reproduced seventeen repeated paint/border/measures with different final source calls')
 for phase in ('paint','border','previous','fit','fill'):
  bad=copy.deepcopy(g);a,b=[m['texture']for m in bad['meshes'][:2]]
  get=lambda t:t[phase]if phase in ('paint','border')else t['call']if phase=='fill'else t['call']['measureHistory'][0 if phase=='previous'else-1]
  # Reuse an ordinal from a different owner but keep local chain ordering
  # in the exact neighboring temporal slot by shifting the receiving chain.
  target=get(a)['ordinal'];get(b)['ordinal']=target
  neg(lambda bad=bad:texture_roster(bad,roster),'cross-canvas reused '+phase+' ordinal')
 for field,val in [('documentToken','foreign'),('time',math.nan),('time',999)]:
  bad=copy.deepcopy(g);bad['meshes'][1]['texture']['paint'][field]=val;neg(lambda bad=bad:texture_roster(bad,roster),'foreign source paint '+field)
 bad=copy.deepcopy(g);bad['meshes'][1]['texture']['texture']=bad['meshes'][0]['texture']['texture'];neg(lambda:texture_roster(bad,roster),'reused texture identity')
 bad=copy.deepcopy(g);bad['context']=2;neg(lambda:texture_roster(bad,roster,history),'same prior painting ordinals cannot move to foreign native context')
 bad=copy.deepcopy(g);bad['meshes'][0]['texture']['paint']['time']+=.25;neg(lambda:texture_roster(bad,roster,history),'same source ordinal cannot change exact previously retained paint receipt')
 bad=copy.deepcopy(g);t0=bad['meshes'][0]['texture'];px=texture_raster(t0['png']).copy();p0=px.getpixel((0,0));px.putpixel((0,0),(p0[0]-1,p0[1],p0[2]));t0['png']=enc(px)
 pos(texture_pixels(t0,bad['meshes'][0]['uuid'],roster['texts'][bad['meshes'][0]['name']]).size==px.size,'same palette native-shaped changed PNG is independently valid in isolation')
 neg(lambda:texture_roster(bad,roster,history),'same paint ordinals cannot claim changed raster')
 # The exact prior false accept: a different valid native raster and fresh
 # chain 90..94, all after earlier paint but BEFORE its previously observed
 # current geometry 200, cannot retroactively be the next WeakMap receipt.
 def replace_chain(q,start,time=None):
  c=q['call'];chain=[q['paint'],q['border'],*c['measureHistory'],c]
  for j,v in enumerate(chain):v.update(ordinal=start+j,time=(start if time is None else time)+j)
  return chain
 def repainted(base,at,when,start,raster=True):
  z=copy.deepcopy(base);z.update(ordinal=at,time=when);q=z['meshes'][0]['texture']
  if raster:
   im0=texture_raster(q['png']).copy();p0=im0.getpixel((0,0));im0.putpixel((0,0),(p0[0]-1,p0[1],p0[2]));q['png']=enc(im0)
  replace_chain(q,start);return z
 hist={};pos(texture_roster(g,roster,hist),'initial complete independently modeled source owner observation')
 retro=repainted(g,201,201,90);before=copy.deepcopy(hist)
 pos(texture_roster(retro,roster),'retroactive source texture chain otherwise independently valid in isolation')
 neg(lambda:texture_roster(retro,roster,hist),'distinct valid new source raster and ordinals 90..94 cannot predate prior geometry200')
 pos(hist==before,'failed retroactive source repaint leaves full owner and global history unchanged')
 same=dict(g,ordinal=201,time=201);pos(texture_roster(same,roster,hist),'full unchanged current source chain may survive later observation')
 before=copy.deepcopy(hist);neg(lambda:texture_roster(dict(g,ordinal=200,time=202),roster,hist),'native current document geometry ordinal cannot regress across observations')
 neg(lambda:texture_roster(dict(g,ordinal=202,time=200),roster,hist),'native current document geometry clock cannot regress across observations')
 pos(hist==before,'failed geometry observation leaves history unchanged')
 late=repainted(g,220,220,211);pos(texture_roster(late,roster,hist),'legitimate full distinct source repaint between owner geometry201 and220')
 pos(texture_roster(dict(late,ordinal=221,time=221),roster,hist),'exact complete same new source paint survives later owner geometry')
 # The previous owner watermark advances even when a paint is unchanged.
 stale=repainted(g,222,222,212);neg(lambda:texture_roster(stale,roster,hist),'distinct repaint cannot reuse or predate updated owner observation221')
 partial=copy.deepcopy(late);partial.update(ordinal=240,time=240);partial['meshes'][0]['texture']['call'].update(ordinal=231,time=231)
 neg(lambda:texture_roster(partial,roster,hist),'partial native source repaint reusing earlier paint/border/measure chain')
 # Contexts and documents have distinct current-owner observations; native
 # painting ordinal uniqueness remains global within one actual document.
 other=copy.deepcopy(g);other.update(context=2,scene='S2',ordinal=400,time=400);oi=300
 for mesh in other['meshes']:
  t=mesh['texture'];t['texture']='other-'+t['texture'];mesh['uuid']='other-'+mesh['uuid'];t['sourceMesh']=mesh['uuid']
  chain=replace_chain(t,oi);oi+=len(chain)
 pos(texture_roster(other,roster,hist),'unrelated native scene/context source owner has independent first observation, fresh same-document operations')
 foreign=copy.deepcopy(g);foreign['documentToken']='D2'
 for mesh in foreign['meshes']:
  t=mesh['texture']
  for op in [t['paint'],t['border'],*t['call']['measureHistory'],t['call']]:op['documentToken']='D2'
 pos(texture_roster(foreign,roster,hist),'distinct native document owns its independent painting ordinal namespace')
 # A malformed raster with otherwise current new operations must never
 # partially mutate the history before independent full texture validation.
 invalid=repainted(late,500,500,490,False);q=invalid['meshes'][0]['texture'];im0=texture_raster(q['png']).copy();ImageDraw.Draw(im0).rectangle((10,10,im0.width-11,im0.height-11),fill=(238,227,206));q['png']=enc(im0)
 before=copy.deepcopy(hist);neg(lambda:texture_roster(invalid,roster,hist),'new current source chain with erased native glyph raster')
 pos(hist==before,'failed full raster validation is atomic across all source owner history')

 t,expected=make_texture(104,70,'D1');W,H=t['width'],t['height'];call=t['call'];x,y=call['x'],call['y'];im=texture_raster(t['png']);px=max(4,rnd(W*.055));py=max(4,rnd(H*.085))
 for k,v in [('sourceMesh','m2'),('canvasOwner',False),('colorSpace','linear'),('width',W+1)]:neg(lambda k=k,v=v:texture_pixels(dict(t,**{k:v}),'m1',expected),'wrong native source texture identity '+k)
 for k,v in [('argc',4),('maxWidth',20),('text','D9'),('x',x+10),('y',y+7),('measureHistory',[call['measureHistory'][-1]])]:
  bad=copy.deepcopy(t);bad['call'][k]=v;neg(lambda bad=bad:texture_pixels(bad,'m1',expected),'wrong native aspect-fit label field '+k)
 for index,key,val in ((0,'ordinal',4),(0,'ordinal',0),(0,'time',0),(1,'documentToken','foreign'),(0,'right',999)):
  bad=copy.deepcopy(t);bad['call']['measureHistory'][index][key]=val;neg(lambda bad=bad:texture_pixels(bad,'m1',expected),'false native measured chronology or pinned metric')
 bad,e=make_texture(104,70,'D1',69);bad['call']['measureHistory'][0]['right']=999;neg(lambda:texture_pixels(bad,'m1',e),'smaller physical plaque font cannot pass forged larger measurement')
 bad=copy.deepcopy(t);foreign=im.copy();ImageDraw.Draw(foreign).rectangle((18,3,85,7),fill=(255,0,255));bad['png']=enc(foreign);neg(lambda:texture_pixels(bad,'m1',expected),'foreign magenta full paint area')
 for sparse in (False,True):
  erased=im.copy();draw=ImageDraw.Draw(erased);draw.rectangle((px,py,W-px,H-py),fill=(238,227,206))
  if sparse:
   for j in range(len(expected['text'])):draw.point((math.ceil(x+call['advances'][j])+2,math.floor(y-5)),fill=(40,38,32))
  bad=dict(t,png=enc(erased));neg(lambda bad=bad:texture_pixels(bad,'m1',expected),'erased or sparse physical plaque glyphs')
 # Exact source UV footprint: the original embedded PNG palette is itself
 # independently recovered from the pinned GLB, not fabricated for a claim.
 import gzip,struct
 packed=gzip.decompress(pathlib.Path('public/simulations/crystal-palace/working-models/08-03.glb.gz').read_bytes());n=struct.unpack_from('<I',packed,12)[0];j=json.loads(packed[20:20+n]);b=j['bufferViews'][744];png=packed[28+n+b.get('byteOffset',0):28+n+b.get('byteOffset',0)+b['byteLength']]
 need(dict(bytes=len(png),sha256=SHA(png))==EMBEDDED,'exact original texture fixture source');source=Image.open(io.BytesIO(png)).convert('RGB')
 for color,kind in [(HISTORY_BACKGROUND[0],'dark'),(HISTORY_BACKGROUND[1],'green'),((210,220,204),'ink')]:
  found=None
  for yy in range(1,source.height-1):
   for xx in range(1,source.width-1):
    if source.getpixel((xx,yy))!=color:continue
    uv=[[xx,yy],[xx+1,yy],[xx+1,yy+1],[xx,yy+1]];z=history_footprint(source,uv)
    if z and z[0]==kind:found=z;break
   if found:break
  pos(found is not None and history_pixel_matches(found,color),'exact independently observed original source footprint color '+kind)
  for bad in ((255,0,255),(255,255,255),(0,0,0),HISTORY_BACKGROUND[1]if kind=='dark'else HISTORY_BACKGROUND[0]):neg(lambda bad=bad:need(history_pixel_matches(found,bad),'source pixel'),'unobserved foreign historical source footprint color')
 paper=(238,227,206);ink=(40,38,32);tex=Image.new('RGB',(32,32),paper);ImageDraw.Draw(tex).rectangle((8,8,15,15),fill=ink)
 uv=[[9,9],[13,9],[13,13],[9,13]];blank=[[20,20],[24,20],[24,24],[20,24]]
 pos(projected_plaque_pixel(tex,uv,ink,'ink')and projected_plaque_pixel(tex,blank,paper,'paper'),'modeled exact per-pixel source footprint')
 for u,pix,kind in [(uv,paper,'ink'),(blank,ink,'ink'),(blank,(255,0,255),'ink'),(uv,(20,20,20),'ink'),(uv,paper,'paper'),(uv,ink,'paper'),([[-1,0],[2,0],[2,2],[-1,2]],ink,'ink')]:neg(lambda u=u,pix=pix,kind=kind:need(projected_plaque_pixel(tex,u,pix,kind),'source projection'),'wrong actual projected source footprint')
 # Source SVG opacity and longitudinal/filled circle pixel adversaries.
 for paint,v in [('paper','1'),('pad','1'),('grid','1'),('fixture','0.7'),('band','0.55')]:
  css=dict(opacity='1',strokeOpacity='1',fillOpacity=v);pos(source_svg_opacity(css,paint),'exact source SVG opacity '+paint)
  for k,bad in [('opacity','0.5'),('strokeOpacity','0'),('fillOpacity','0.2')]:neg(lambda k=k,bad=bad:source_svg_opacity(dict(css,**{k:bad}),paint),'wrong source native SVG opacity '+k)
 groups={(i,0):[1,.8,.4,.9]for i in range(5)};pos(longitudinal_coverage(groups,.42),'distributed complete modeled source stroke')
 for i in range(5):
  bad=copy.deepcopy(groups);bad[(i,0)]=[0,0,0,0];neg(lambda bad=bad:longitudinal_coverage(bad,.42),'missing source longitudinal stroke neighborhood')
 paper=(232,223,206);fill=(146,90,37);outline=(17,17,17);pad=Image.new('RGB',(24,24),paper);ImageDraw.Draw(pad).ellipse((7,7,16,16),fill=fill,outline=outline,width=1)
 pos(source_pad_pixels(pad,12,12,4.5,fill,outline,[paper])>=7,'distinct actual pad interior and circumference fixture')
 for bad in ('fill','outline'):
  erased=Image.new('RGB',(24,24),paper)
  if bad=='fill':ImageDraw.Draw(erased).ellipse((7,7,16,16),outline=outline,width=1);erased.putpixel((12,12),fill)
  else:ImageDraw.Draw(erased).ellipse((7,7,16,16),fill=fill)
  neg(lambda erased=erased:source_pad_pixels(erased,12,12,4.5,fill,outline,[paper]),'erased source pad '+bad)
 # Authentic-shaped modeled H1 platform fallback provenance, using the
 # runner's actual font bytes solely as a modeled CSS node receipt.
 with tempfile.TemporaryDirectory()as tmp:
  root=pathlib.Path(tmp);fmt='%{file}\n%{family}\n%{postscriptname}\n%{style}\n';fpath,family,ps,style=subprocess.run(['fc-match','-f',fmt,'Arial:style=Regular'],check=True,capture_output=True,text=True).stdout.splitlines()
  raw=pathlib.Path(fpath).read_bytes();sha=SHA(raw);rel='platform-fonts/'+sha+'.ttf';(root/'platform-fonts').mkdir();(root/rel).write_bytes(raw);names,_=font_names(FONT_PATHS['Futura Book/400']);f=ImageFont.truetype(fpath,40)
  v={'offset':18,'end':19,'char':'·','node':0,'owner':{'tag':'H1','path':[]},'transform':'uppercase','font':'"Futura Book", Arial, sans-serif','weight':'400','size':'40px','letterSpacing':'3.2px','rect':[0,0,f.getlength('·')+3.2,44]}
  frame={'id':'F','loaderId':'current','url':'http://127.0.0.1:1234'+ROOT};page={'fontDomain':{'blank':{'url':'about:blank','id':'F','loaderId':'empty'},'dom':{},'css':{},'target':'T'}}
  q={'rootTag':'H1','tag':'H1','classes':['pageTitle'],'text':TITLE,'platformFont':{'selector':'h1.pageTitle','nativeNode':{'nodeId':1,'backendNodeId':2,'nodeName':'H1','localName':'h1'},'fonts':[{'familyName':names[1],'postScriptName':names[6],'isCustomFont':True,'glyphCount':31},{'familyName':family.split(',')[0],'postScriptName':ps,'isCustomFont':False,'glyphCount':1}],'frame':frame,'target':'T','fallback':{'path':fpath,'family':family,'postScriptName':ps,'style':style,'file':rel,'bytes':len(raw),'sha256':sha}}}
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
  for k,val in [('offset',17),('char','.'),('weight','700'),('letterSpacing','0px'),('font','Arial'),('rect',[0,0,50,44])]:neg(lambda k=k,val=val:native_title_fallback(q,dict(v,**{k:val}),root,page,{'frame':frame},snap),'foreign source H1 fallback member '+k)
  for k,val in [('selector','#status'),('target','foreign'),('frame',dict(frame,loaderId='foreign'))]:
   z=copy.deepcopy(q);z['platformFont'][k]=val;neg(lambda z=z:native_title_fallback(z,v,root,page,{'frame':frame},snap),'foreign H1 platform font owner '+k)
  z=copy.deepcopy(q);z['platformFont']['fonts'][1]['glyphCount']=2;neg(lambda:native_title_fallback(z,v,root,page,{'frame':frame},snap),'forged extra native fallback glyph')
  z=copy.deepcopy(q);z['platformFont']['fonts'][1]['postScriptName']='foreign';neg(lambda:native_title_fallback(z,v,root,page,{'frame':frame},snap),'wrong actual native fallback PostScript')
  z=copy.deepcopy(q);z['platformFont']['fallback']['sha256']='0'*64;neg(lambda:native_title_fallback(z,v,root,page,{'frame':frame},snap),'foreign actual fallback byte digest')
  z=copy.deepcopy(page);z['fontDomain']['blank']['url']=frame['url'];neg(lambda:native_title_fallback(q,v,root,z,{'frame':frame},snap),'late CSS domain cannot claim actual pre-navigation receipt')
  (root/rel).write_bytes(b'forged');neg(lambda:native_title_fallback(q,v,root,page,{'frame':frame},snap),'replaced actual fallback raw bytes')
 # Narrow exact-native evidence corrections (old official attempt remains RED).
 for W,H,txt in ((557,131,'SEAT / REMOVE'),(516,131,'CONFIRM')):
  for x,y in [(a,b)for a in(1,W-2)for b in(1,H-2)]+[(a,b)for a in(4,W-5)for b in(4,H-5)]:
   pos(exact_source_border_corner(W,H,txt,3,3,x,y,(155,146,132)),'exact observed source odd-width native corner')
   for bad in ((W,H,'FOREIGN',3,3,x,y,(155,146,132)),(W+1,H,txt,3,3,x,y,(155,146,132)),(W,H,txt,4,3,x,y,(155,146,132)),(W,H,txt,3,3,x+1,y,(155,146,132)),(W,H,txt,3,3,x,y,(255,0,255)),(W,H,txt,3,3,x,y,(238,227,206)),(W,H,txt,3,3,x,y,(72,66,58)),(W,H,txt,3,3,x,y,(197,187,169)),(W,H,txt,3,3,x,y,(114,106,95))):
    neg(lambda bad=bad:need(exact_source_border_corner(*bad),'exact corner correction scope'),'foreign corner owner/size/edge/pixel')
  for x,y in ((W//2,1),(W//2,2),(W//2,3),(W//2,4)):
   neg(lambda:need(exact_source_border_corner(W,H,txt,3,3,x,y,(155,147,132)),'exact owner corner only'),'ordinary border cannot use scoped native corner')
 for w,h in ((235.40625,191.265625),(325.75,264.671875),(640.,520.)):
  S=min(w/320,h/260);x,y=25.,35.;q={'id':'bond-loop-plan','svg':True,'owner':True,'viewBox':'0 0 320 260','rect':[x,y,w,h],'ctm':[S,0,0,S,x+(w-320*S)/2,y+(h-260*S)/2],'preserveAspectRatio':{'attribute':None,'align':6,'meetOrSlice':1}}
  pos(exact_chart_ctm(q),'source native default centered aspect transform')
  for k,v in [('id','foreign'),('viewBox','0 0 320 250'),('owner',False),('svg',False),('preserveAspectRatio',{'attribute':'xMinYMin meet','align':2,'meetOrSlice':1}),('preserveAspectRatio',{'attribute':None,'align':2,'meetOrSlice':1}),('preserveAspectRatio',{'attribute':None,'align':6,'meetOrSlice':2})]:
   neg(lambda k=k,v=v:exact_chart_ctm(dict(q,**{k:v})),'wrong source chart owner/default transform')
  for i,delta in ((0,.001),(1,.001),(3,.001),(4,.02),(5,.02)):
   bad=copy.deepcopy(q);bad['ctm'][i]+=delta;neg(lambda bad=bad:exact_chart_ctm(bad),'foreign native CTM')
  bad=copy.deepcopy(q);bad['rect'][2]+=.1;X,Y,W,H=bad['rect'];S0=min(W/320,H/260);bad['ctm']=[S0,0,0,S0,X+(W-320*S0)/2,Y+(H-260*S0)/2];neg(lambda:exact_chart_ctm(bad),'larger than native CSS rounding letterbox')
 for id,path,txt in (('bond-loop-plan',[10],'XY · virtual geometry'),('bond-loop-profile',[1],'W2 · virtual section')):
  values=(id,path,txt,3,'·','Twentieth Century/400',11.770192307692307,305)
  pos(narrow_chart_dot(*values),'exact narrow source chart punctuation')
  for i,bad in ((0,'foreign'),(1,[9]),(2,'foreign'),(3,4),(4,'.'),(5,'Twentieth Century/700'),(6,12),(7,375)):
   v=list(values);v[i]=bad;neg(lambda v=v:need(narrow_chart_dot(*v),'exact scoped native dot owner'),'foreign punctuation scope')
  for W in (3,4):
   H=14;paper=(245,241,230);ink=(17,17,17);im=Image.new('RGB',(W,H),paper)
   for x,y,A in ((1,6,.81),(2,6,.55),(1,7,.44),(2,7,.38)):im.putpixel((x,y),tuple(rnd(a+(b-a)*A)for a,b in zip(paper,ink)))
   pos(member_glyph_fit(im,(0,0,W,H),'·','Twentieth Century/400',values[6],ink,paper,chart_dot=True)[0]=='ok','modeled source narrow actual-like 2x2 native dot')
   for mode in ('erase','single','faint','shiftY','foreign'):
    bad=Image.new('RGB',(W,H),paper)
    if mode=='single':bad.putpixel((1,6),ink)
    elif mode=='faint':
     for xx in(1,2):
      for yy in(6,7):bad.putpixel((xx,yy),tuple(rnd(a+(b-a)*.31)for a,b in zip(paper,ink)))
    elif mode=='shiftY':
     for xx in(1,2):
      for yy in(1,2):bad.putpixel((xx,yy),im.getpixel((xx,yy+5)))
    elif mode=='foreign':bad=im.copy();bad.putpixel((1,6),(255,0,255))
    neg(lambda bad=bad:need(member_glyph_fit(bad,(0,0,W,H),'·','Twentieth Century/400',values[6],ink,paper,chart_dot=True)[0]=='ok','strict actual-like dot'),'wrong narrow dot raster')
 pos(exact_dark_rectangle_gap_accept(20,[None]*16,{0:6,1:5,2:5}),'distributed safe source gap receipt fraction')
 for n,h,per in ((11,11,{0:4,1:4,2:3}),(20,15,{0:5,1:5,2:5}),(20,16,{0:8,1:8}),(20,16,{0:8,1:7,2:1})):
  neg(lambda:need(exact_dark_rectangle_gap_accept(n,[None]*h,per),'strict distributed safe gap ratio'),'insufficient unique or distributed gaps')
 # Modeled independent later source arch geometry; keep scope and exact
 # reciprocal native pixel predicate in the same production helper.
 v=dict(state(None),rise=250);snap0={'theme':'light','raw':canonical(v),'client':[1440,1000]};E0=svg_expected(v,'bond-loop-profile');e0=next(e for e in E0 if e['path']==[2]);w0=next(e for e in E0 if e['path']==[7]);row0={'selector':'#bond-loop-profile','name':'light-profile-250','clip':[0,0,640,520],'detail':{'chart':{'ctm':[2,0,0,2,0,0]}}}
 im0=Image.new('RGB',(640,520),matte_palette('light'));wire0=w0['segments'][0]
 for i in range(16):
  x=160+i*.75;y=137.;ix,iy=math.floor(2*x),math.floor(2*y)
  for X in range(ix-1,ix+2):
   for Y in range(iy-1,iy+2):
    if min(chart_segment_distance((X+.5)/2,(Y+.5)/2,a,b)for a,b in zip(wire0,wire0[1:]))<=1:im0.putpixel((X,Y),(146,90,37))
 pos(all(profile_grid_occlusion(E0,e0,row0,snap0,im0,160+i*.75,137.,2,10)>=.65 for i in range(16)),'modeled exact later source clear W2 arch reciprocal native location')
 for color in (matte_palette('light'),(255,0,255)):
  im1=Image.new('RGB',im0.size,color);neg(lambda:profile_grid_occlusion(E0,e0,row0,snap0,im1,164.5,137.,2,10),'erased or foreign source later arch')
 E1=copy.deepcopy(E0);next(e for e in E1 if e['path']==[7])['segments'][0]=[[x,y+10]for x,y in wire0];neg(lambda:profile_grid_occlusion(E1,e0,row0,snap0,im0,164.5,137.,2,10),'shifted later source arch')
 neg(lambda:need(profile_grid_occlusion(E0,e0,row0,snap0,im0,164.5,137.,2,11)is not None,'actual exact profile group'),'wrong earlier grid group')
 # Modeled independent source rectangle gap eligibility and palette. The
 # constructed pixels are synthetic, not claimed as retained native evidence.
 for id0,name0 in (('bond-loop-plan','dark-plan-250'),('bond-loop-profile','dark-profile-250')):
  snap0={'theme':'dark','raw':canonical(v),'client':[1440,1000]};row0={'selector':'#'+id0,'name':name0,'clip':[0,0,640,520],'detail':{'chart':{'ctm':[2,0,0,2,0,0],'kids':[]}}}
  im0=Image.new('RGB',(640,520),matte_palette('dark'));n0,h0,b0,p0=exact_dark_rectangle_gap_samples(row0,snap0,im0)
  for x,y,edge,err,dist,ac,af,cov,pix,bg in h0+b0:im0.putpixel((x,y),bg)
  n0,h0,b0,p0=exact_dark_rectangle_gap_samples(row0,snap0,im0);pos(exact_dark_rectangle_gap_accept(n0,h0,p0),'modeled source-derived independent distributed rectangle gaps')
  for mode in ('solid','foreign','one-side-only'):
   im1=im0.copy();keep=next(iter(p0))
   for x,y,edge,err,dist,ac,af,cov,pix,bg in h0+b0:
    if mode=='one-side-only'and edge==keep:continue
    im1.putpixel((x,y),(255,0,255)if mode=='foreign'else tuple(rnd(a+(b-a)*cov)for a,b in zip(bg,(239,157,116))))
   n1,h1,b1,p1=exact_dark_rectangle_gap_samples(row0,snap0,im1);neg(lambda:need(exact_dark_rectangle_gap_accept(n1,h1,p1),'distributed actual gap proof'),'solid/magenta/one-side source rectangle gap substitution')
  # A reported DOM Range is not proof of actual occlusion. Text boxes
  # (whitespace or otherwise) cannot remove any eligible source gap pixel.
  chosen=set();bySide={}
  for x,y,edge,*rest in h0:bySide.setdefault(edge,[]).append((x,y))
  for edge in sorted(bySide)[:3]:chosen.update(bySide[edge][:4])
  need(len(chosen)==12,'modeled independent three-side adversarial gap subset')
  im1=im0.copy();boxes=[]
  for x,y,edge,err,dist,ac,af,cov,pix,bg in h0+b0:
   if (x,y)in chosen:continue
   im1.putpixel((x,y),tuple(rnd(a+(b-a)*cov)for a,b in zip(bg,(239,157,116))));boxes.append([x,y,1,1])
  baseline=exact_dark_rectangle_gap_samples(row0,snap0,im1)
  need(not exact_dark_rectangle_gap_accept(baseline[0],baseline[1],baseline[3]),'modeled solid substitution already rejected without forged text')
  for ch in (' ','W'):
   forged=copy.deepcopy(row0);forged['detail']['chart']['kids']=[{'tag':'text','glyphs':[{'char':ch,'rect':box}for box in boxes]}]
   pos(exact_dark_rectangle_gap_samples(forged,snap0,im0)==exact_dark_rectangle_gap_samples(row0,snap0,im0),'source actual native gap eligibility is independent of arbitrary text boxes')
   actual=exact_dark_rectangle_gap_samples(forged,snap0,im1)
   pos(actual==baseline,'exact forged whitespace/nonspace cannot hide any source gap pixel')
   neg(lambda:need(exact_dark_rectangle_gap_accept(actual[0],actual[1],actual[3]),'complete independent gap proof'),'forged text Range cannot turn solid substituted gaps into a 12-pixel pass')
 # Complete exact two-asset part namespace and receipt join regression.
 roster=[('direct','partPrime','94'),*[('direct','part',p)for p in DIRECT_PARTS],('history','partPrime','123'),*[('history','part',p)for p in HISTORY_PARTS]]
 ss=[];actions=[];prior={'direct':'60','history':'84'}
 def part_model(asset,part,name,ordinal):
  return dict(name=name,page=0,loader='L',frame='F',documentToken='D',ordinal=ordinal,time=ordinal,url='https://source.test'+ROOT,raw=None,rawUnits=None,writes=0,lease=1,documentary=dict(ready='true',assetMode=asset,asset=PART_STATUS[asset],part=part,partInfo=PART_INFO[asset][part]),graphics={DOC:dict(context=1,lost=False)})
 for i,(asset,kind,part)in enumerate(roster):
  name=asset+'-'+kind+'-'+part;a=part_model(asset,prior[asset],name+':before',4*i+1);z=part_model(asset,part,name+':after',4*i+3);ss.extend([a,z]);prior[asset]=part
  actions.append(dict(asset=asset,kind=kind,id=part,name=name,selector='#bond-doc-part',before=a['name'],after=z['name'],camera=dict(kind='documentary',asset=asset,rendererCanvas=DOC,nativeLost=False,context=1)))
 snap=snapshot_index(ss);pos(part_action_roster(actions,snap),'ordered exact direct and history part namespaces and all 54 distinct snapshots')
 one=next(q for q in actions if q['name']=='direct-part-67');two=next(q for q in actions if q['name']=='history-part-67');a,z=part_namespace(one,snap);pos(part_namespace(two,snap)[1]['documentary']['partInfo']!=z['documentary']['partInfo'],'exact reused direct and historical numeric ID denotes different source part')
 event=dict(documentToken='D',url=a['url'],currentWindow=True,currentTargetNull=False,targetWindow=False,targetDocument=False,phase=1,eventToken=1,ordinal=a['ordinal']+1,time=a['time']+1,raw=None,rawUnits=None,writes=0,lease=1,type='change',stage='early',id='bond-doc-part',tag='SELECT',trusted=True,selectCurrent=True,selectValue='67')
 pos(native_part_change(a,z,'67',[event]),'exact current source part choice native event')
 for k,v in [('asset','history'),('name',two['name']),('before',two['before']),('after',two['after']),('before',one['after']),('selector','#bond-doc-asset-mode'),('kind','partPrime'),('id','067')]:
  bad=dict(one,**{k:v});neg(lambda bad=bad:part_namespace(bad,snap),'forged native part identity/ref '+k)
 for k,v in [('asset','history'),('context',2),('rendererCanvas',DESK),('nativeLost',True),('kind','desk')]:
  bad=copy.deepcopy(one);bad['camera'][k]=v;neg(lambda bad=bad:part_namespace(bad,snap),'forged current documentary camera '+k)
 for k,v in [('assetMode','history'),('asset','foreign'),('part','77'),('partInfo','5600i base · forged arbitrary note'),('ready','false')]:
  bad=copy.deepcopy(snap);bad[one['after']]['documentary'][k]=v;neg(lambda bad=bad:part_namespace(one,bad),'foreign current source snapshot '+k)
 for k,v in [('name','foreign'),('loader','foreign'),('ordinal',a['ordinal']),('time',a['time']-1)]:
  bad=copy.deepcopy(snap);bad[one['after']][k]=v;neg(lambda bad=bad:part_namespace(one,bad),'foreign current source bracket '+k)
 for k,v in [('context',2),('lost',True)]:
  bad=copy.deepcopy(snap);bad[one['after']]['graphics'][DOC][k]=v;neg(lambda bad=bad:part_namespace(one,bad),'foreign current source graphics '+k)
 for k,v in [('documentToken','foreign'),('url','foreign'),('currentWindow',False),('currentTargetNull',True),('phase',2),('targetDocument',True),('eventToken',0),('ordinal',z['ordinal']),('time',z['time']+1),('raw','foreign'),('rawUnits',[0]),('writes',1),('lease',2),('selectCurrent',False),('selectValue','77'),('trusted',False)]:
  bad=dict(event,**{k:v});neg(lambda bad=bad:native_part_change(a,z,'67',[bad]),'forged actual current SELECT event '+k)
 neg(lambda:snapshot_index([*ss,copy.deepcopy(ss[0])]),'duplicate exact source snapshot cannot be silently deduplicated')
 bad=copy.deepcopy(ss);bad[0]['name']='partPrime-94:before';neg(lambda:part_action_roster(actions,snapshot_index(bad)),'old non-asset-qualified snapshot cannot enter current roster')
 neg(lambda:part_action_roster([*actions[1:],actions[0]],snap),'reordered original/historical prime-and-part roster')
 bad=copy.deepcopy(snap);bad['direct-part-999:before']=dict(ss[0],name='direct-part-999:before');neg(lambda:part_action_roster(actions,bad),'orphan exact source part snapshot')
 bad=copy.deepcopy(snap);bad['foreign-part-67:before']=dict(ss[0],name='foreign-part-67:before');neg(lambda:part_action_roster(actions,bad),'foreign asset namespace orphan cannot hide among unrelated snapshots')
 unrelated=copy.deepcopy(snap);unrelated['unrelated-counterpart-info']=dict(ss[0],name='unrelated-counterpart-info');pos(part_action_roster(actions,unrelated),'non-part unrelated snapshot does not enter exact part roster')
 # Global native SELECT consumption and malformed namespace adversaries.
 for orphan in ('direct-part-','history-partPrime-','foreign-part','part:before'):
  bad=copy.deepcopy(snap);bad[orphan]=dict(ss[0],name=orphan);neg(lambda bad=bad:part_action_roster(actions,bad),'malformed reserved part namespace '+orphan)
 evs=[dict(event,ordinal=snap[q['before']]['ordinal']+1,time=snap[q['before']]['time']+1,eventToken=i+1,selectValue=q['id'])for i,q in enumerate(actions)]
 transport=[dict(id=0,documents=[dict(frame=dict(loaderId='L',id='F'),evidence=dict(documentToken='D',events=evs))])]
 pos(part_event_roster(actions,snap,transport),'exact all 27 consumed ordered trusted native SELECT changes')
 # After one completed source part and before the next, a trusted current
 # SELECT must not be accepted merely because existing brackets are intact.
 i=next(i for i,q in enumerate(actions)if q['name']=='direct-part-94')
 z=snap[actions[i]['after']];extra=dict(evs[i],ordinal=z['ordinal'],time=z['time'],eventToken=900,selectValue='67')
 # Scale the actual-shaped ordinal/token roster to make a unique free slot
 # strictly outside any before/after bracket, as in the full normal witness.
 def scale(rows):
  for row in rows:
   row['ordinal']*=10
   if 'eventToken' in row:row['eventToken']*=10
 ss2=copy.deepcopy(snap);scale(ss2.values());evs2=copy.deepcopy(evs);scale(evs2);tr=copy.deepcopy(transport);tr[0]['documents'][0]['evidence']['events']=evs2
 extra.update(ordinal=z['ordinal']*10+1,eventToken=evs2[i]['eventToken']+1)
 neg(lambda:part_event_roster(actions,ss2,[dict(id=0,documents=[dict(frame=dict(loaderId='L',id='F'),evidence=dict(documentToken='D',events=[*evs2[:i+1],extra,*evs2[i+1:]]))])]),'extra trusted native SELECT outside every source part bracket')
 for field,value in [('ordinal',snap[actions[0]['after']]['ordinal']),('time',-1)]:
  bad=copy.deepcopy(snap);bad[actions[1]['before']][field]=value;neg(lambda bad=bad:part_event_roster(actions,bad,transport),'nonchronological overlapping part bracket '+field)
 bad=copy.deepcopy(snap);before=bad[actions[1]['before']]['documentary'];before['part']='60';before['partInfo']=PART_INFO['direct']['60'];neg(lambda:part_event_roster(actions,bad,transport),'within-asset source selection discontinuity')
 for field,value in [('eventToken',evs[0]['eventToken']),('ordinal',evs[0]['ordinal']),('selectValue','foreign'),('selectCurrent',False)]:
  tr=copy.deepcopy(transport);tr[0]['documents'][0]['evidence']['events'][1][field]=value;neg(lambda tr=tr:part_event_roster(actions,snap,tr),'forged global native SELECT '+field)
 tr=copy.deepcopy(transport);tr[0]['documents'][0]['evidence']['events'].reverse();neg(lambda:part_event_roster(actions,snap,tr),'reordered global trusted native SELECT events')
 print(json.dumps({'positive':positive,'negative':negative}))

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--selftest',action='store_true');ap.add_argument('--input');ap.add_argument('--jobs');ap.add_argument('--revision');ap.add_argument('--run');ap.add_argument('--independent');a=ap.parse_args()
 if a.selftest:selftest();return
 root=pathlib.Path(a.input);ind=pathlib.Path(a.independent);jobs=read(a.jobs)['jobs'];need(len(jobs)==14 and len({j['id']for j in jobs})==14,'exact thirteen capture jobs plus strict union');official={j['name']:j for j in jobs};need(set(official)=={'strict-union',*['capture ('+c+')'for c in CASES]},'exact official job roster')
 need({p.name for p in root.iterdir()if p.is_dir()}=={'bondtec-0803-'+c for c in CASES},'exact thirteen actual artifact directories')
 rows=[]
 for case in CASES:
  job=official['capture ('+case+')'];need(job['conclusion']=='success'and str(job['run_id'])==a.run and job['head_sha']==a.revision and job['run_attempt']==1,'official first natural actual capture GREEN '+case)
  d=root/('bondtec-0803-'+case);runner=inventory(d);need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==a.run and runner['GITHUB_SHA']==a.revision and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_REF']==BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64'and bool(runner['RUNNER_NAME']),'exact actual official artifact runner identity')
  need(prior_first_receipt(d)==prior_first_receipt(ind),'exact independently retrieved prior actual RED across current capture and strict aggregate')
  need(prior_second_receipt(d)==prior_second_receipt(ind),'exact independently retrieved second actual RED across current capture and strict aggregate')
  rows.append(verify(d,case,a.revision,ind))
 need(len(rows)==13,'all exact actual native case receipts');print(json.dumps({'revision':a.revision,'run':a.run,'rows':rows},indent=2))
if __name__=='__main__':main()
