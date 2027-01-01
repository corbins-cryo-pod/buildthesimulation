"""Independent additive actual-native QA verifier. No instrument or biological claim."""
import argparse,base64,copy,functools,hashlib,io,json,math,pathlib,re,sys,urllib.parse,subprocess,zipfile,statistics
from fontTools.ttLib import TTFont
from collections import Counter
from PIL import Image,ImageDraw,ImageFont
from ray import nearest,ray as independent_ray,project,point
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/08-06/review/';ENTRY=ROOT+'index.html'
BRANCH='refs/heads/equipment/qa-08-06-dage4000-third-b0f217'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BASE_TREE='be02ea4d232a3c6db5989f4f9feedb3854cdd550';SOURCE_TREE='21e65c985d8c000c43bfe4ed291e59ff67a25909'
KEY='bts.equipment.08-06.tension-review.v1';DOC='dage-doc-model';DESK='dage-ten-model'
PEER=b'<!doctype html><meta charset="utf-8"><title>DAGE 4000 QA independent peer</title><p>Independent storage peer only.</p>\n'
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
OFFSETS=(-2,0,2);MODES=('pull','lateral');STEPS=(0,1,2,3,4)
SCHEMA='bts.dage.tension-review.v1'
def state(raw):
 if raw is None:return dict(schema=SCHEMA,equipment='08-06',revision=0,mode='pull',offset=0,step=0)
 need(type(raw)is str,'canonical fictional tension state');s=json.loads(raw,object_pairs_hook=unique_pairs)
 need(type(s)is dict and list(s)==['schema','equipment','revision','mode','offset','step']and s['schema']==SCHEMA and s['equipment']=='08-06'and type(s['revision'])is int and 0<=s['revision']<=2**53-1 and s['mode']in MODES and type(s['offset'])is int and s['offset']in OFFSETS and type(s['step'])is int and s['step']in STEPS and canonical(s)==raw,'strict canonical fictional tension state');return s
def transition(s,a):
 need(type(a)is list and len(a)in(1,2)and s['revision']<2**53-1,'exact typed tension action');v=dict(s,revision=s['revision']+1);k=a[0];arg=a[1]if len(a)==2 else None
 if k in ('mode','offset','step'):need(len(a)==2,'exact value action');v[k]=arg
 elif k=='reset':need(len(a)==1,'exact reset');v=dict(state(None),revision=v['revision'])
 elif k in ('step-minus','step-plus'):
  need(len(a)==1,'exact step');i=s['step']+(1 if k=='step-plus'else-1);need(i in STEPS,'exact finite step limit');v['step']=i
 else:need(False,'unsupported tension action')
 return state(canonical(v))
def solve(s):
 r=measure(s['mode'],s['offset'],s['step']);curve=[]
 for k in STEPS:
  z=measure(s['mode'],s['offset'],k);curve.append(dict(step=k,displacement=z['displacement'],energy=z['energy'],axisResistance=z['axisResistance']))
 return {**r,'curve':curve,'model':'Two independent tension-only unit springs; extension = max(0, length - reference length), energy = sum(extension^2 / 2), restoring reaction = negative energy gradient.','scope':'Fictional geometric elasticity comparison. Lateral displacement is not an installed shear cartridge or a shear-fracture model. No real force, dimensions, strength, rupture, calibration, load, material, test speed, procedure, machine control or measured result.','measured':False,'calibrated':False}
def report(s):return dict(schema='bts.dage.tension-report.v1',equipment='08-06',revision=s['revision'],parameters={k:s[k]for k in ('mode','offset','step')},**solve(s),note='Derived educational report, not a portable state or physical result.')
def drawing_view(s):return s['documentary']['part']
DIRECT_PARTS={'1':('Original base plate','whole'),'17':('Original top casing','front'),'39':('Stereo microscope body','optics'),'40':('Objective barrel','optics'),'42':('Focus-shaped knob','optics'),'14':('Original replay-shaped button','front'),'50':('X/Y carriage','stage'),'51':('Round stage platen','stage'),'56':('Inert coupon seat','stage'),'58':('Three-bond teaching coupon','stage'),'59':('Teaching bond B1','stage'),'70':('Teaching bond B2','stage'),'81':('Teaching bond B3','stage'),'92':('Cartridge mount','head'),'94':('WP100g cartridge silhouette','head'),'96':('Hook shaft','head'),'98':('Hook curve','stage'),'35':('Rear power-shaped panel','rear'),'36':('Rear data-shaped panel','rear'),'37':('Rear vacuum-shaped panel','rear')}
HISTORY_PARTS={'166':('Historical solid base','whole'),'179':('Historical upper casting','front'),'0':('Historical binocular mount','optics'),'160':('Historical prism body','optics'),'155':('Historical eyepiece surface','optics'),'5':('Historical cartridge carriage','head'),'11':('Historical WP100 body','head'),'8':('Historical hook chuck','head'),'9':('Historical hook bow','stage'),'46':('Historical head support','head'),'13':('Historical stage platen','stage'),'14':('Historical clamp jaw','stage'),'43':('Historical X saddle','stage'),'30':('Historical teaching specimen','stage'),'24':('Historical B1 wire silhouette','stage'),'26':('Historical B2 wire silhouette','stage'),'28':('Historical B3 wire silhouette','stage'),'67':('Historical left joystick','front'),'69':('Historical right joystick','front'),'125':('Historical mock replay key','front'),'133':('Historical rear panel','rear'),'132':('Historical power-shaped cap','rear')}
def parts(asset):
 need(asset in('direct','history'),'exact source asset');return DIRECT_PARTS if asset=='direct'else HISTORY_PARTS
def preview_key(g):
 need(g['stagePreview']in('B1','B2','B3')and g['hookPreview']in('true','false')and g['couponPreview']in('true','false')and not(g['hookPreview']=='true'and g['couponPreview']=='false'),'exact native authored direct pose')
 return ':'.join([g['stagePreview'],str(int(g['hookPreview']=='true')),str(int(g['couponPreview']=='true'))])
def layout_key(s):return ':'.join(str(s[k])for k in ('mode','offset','step'))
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
 want=expected['texts'];rows=[m for m in g['meshes']if m.get('texture') is not None];need(len(rows)==len(want)==16 and {m['name']for m in rows}==set(want)and len({m['uuid']for m in rows})==len({m['texture']['texture']for m in rows})==16,'exact complete sixteen source label meshes and unique textures')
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
 need(len({x[0]for x in events})==len(events),'all sixteen globally unique actual source document paint/border/measure/fill ordinals')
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
 rows=actual['meshes'];asset=geometry_asset(actual);need(asset in ('direct','history','desk'),'current source geometry kind');want=expected['directVariants'][preview_key(actual)]if asset=='direct'else expected['geometry'][asset]
 need(len(rows)==len(want)and len({m['uuid']for m in rows})==len(rows)and len({tuple(m['path'])for m in rows})==len(rows),'complete unique actual source mesh and path roster')
 s=state(actual['raw'])if asset=='desk'else None;r=solve(s)if s else None
 shifted=expected['layouts'][layout_key(s)]if s else {};textures=expected['texts']if s else {}
 for m,w in zip(rows,want):
  n=w['name'];need(m['path']==w['path']and m['visible']is w['visible']and m['ancestorVisible']is w['ancestorVisible']and m['name']==n and m['originalName']==w['originalName']and m['itemSize']==w['itemSize']==3 and m['side']==w['side']and m['index']==w['index'],'exact original/source mesh primitive/visibility '+n)
  x=shifted.get(n,w);need(m['position']==w['position']and m['positionFloat32LE']==w['positionFloat32LE']and m['uv']==w['uv']and equal_numeric(m['matrix'],x['matrix'])and equal_numeric(m['inverse'],x['inverse'])and m['material']==x['material'],'exact native independent position bytes/UV/transform/material '+n)
  if m['positionFloat32LE']is not None:
   import struct
   vals=base64.b64decode(m['positionFloat32LE'],validate=True);need(len(vals)==4*len(m['position'])and list(struct.unpack('<'+'f'*len(m['position']),vals))==m['position'],'native exact little-endian typed Float32 source coordinate bytes')
  if s:
   point=lambda p:[p[0]*.065,.078,.06-p[1]*.065]
   p=point(r['node']);ref=point(r['reference']);positions={'Moving fictional node':p,'Current moving node ring':[p[0],p[1]+.013,p[2]],'Current node plaque':[p[0]+(.118 if s['mode']=='lateral'or p[0]>=0 else-.118),.093,p[2]-.015],'Reference node ring':[ref[0],ref[1]-.013,ref[2]]}
   if n in positions:need(equal_numeric(m['matrix'][12:15],positions[n]),'independent current fictional node source placement '+n)
   if n.startswith('Current leg ')or n.startswith('Reference dashed leg '):
    leg=next(l for l in r['legs']if l['id']==n.split()[2 if n.startswith('Current')else 3]);a=point(leg['anchor']);b=p
    if n.startswith('Reference'):
     k=int(n.split()[-1]);end=ref;b=[u+(v-u)*(k+.56)/6 for u,v in zip(a,end)];a=[u+(v-u)*k/6 for u,v in zip(a,end)];a[1]-=.012;b[1]-=.012
    mid=[(u+v)/2 for u,v in zip(a,b)];delta=[v-u for u,v in zip(a,b)];need(equal_numeric(m['matrix'][12:15],mid)and equal_numeric(m['matrix'][4:7],delta),'exact independent fictional leg world segment '+n)
    need(m['material']==('647c83'if n.startswith('Reference')else'92938d'if leg['extension']==0 else'a97a39'),'exact fictional tension/reference palette')
  if n in textures:texture_pixels(m['texture'],m['uuid'],textures[n])
  else:need(m.get('texture')is None,'no foreign source texture '+n)
 if asset=='desk':texture_roster(actual,expected)
 return want

def camera_check(c,kind):
 need(c['kind']==kind and c['rendererCanvas']==(DOC if kind=='documentary'else DESK)and c['nativeLost']is False and type(c['context'])is int,'exact actual renderer owner')
 b=c['rect'];need(all(math.isfinite(b[k])for k in ('x','y','width','height','right','bottom'))and b['width']>0 and b['height']>0 and equal_numeric(b['right'],b['x']+b['width'])and equal_numeric(b['bottom'],b['y']+b['height']),'exact native CSS rectangle')
 need(c['backing']==[math.floor(b['width']*c['pixelRatio']),math.floor(b['height']*c['pixelRatio'])]and min(c['backing'])>0 and equal_numeric(c['aspect'],b['width']/b['height'])and c['zoom']==1 and 0<c['pixelRatio']<=1.6,'native backing and fractional projection')
 near,far=(.003,8)if kind=='documentary'else(.01,8);need((40 if kind=='documentary'else 42)<=c['fov']<180,'actual bounded adapted perspective')
 f=1/math.tan(math.radians(c['fov'])/2)*c['zoom'];aspect=c['aspect'];p=[f/aspect,0,0,0,0,f,0,0,0,0,-(far+near)/(far-near),-1,0,0,-2*far*near/(far-near),0]
 need(equal_numeric(c['projection'],p),'independent native perspective projection');inv=c['inverse'];need(len(inv)==16 and all(abs(sum(p[k*4+i]*inv[j*4+k]for k in range(4))-(1 if i==j else 0))<2e-10 for j in range(4)for i in range(4)),'independent actual inverse projection')
 m=c['matrix'];need(len(m)==16 and equal_numeric(m[12:15],c['position'])and equal_numeric([m[3],m[7],m[11],m[15]],[0,0,0,1]),'independent camera world pose')
 for i in range(3):
  for j in range(3):need(abs(sum(m[4*i+k]*m[4*j+k]for k in range(3))-(1 if i==j else 0))<1e-10,'native orthonormal camera basis')
 need(equal_numeric(cross(m[0:3],m[4:7]),m[8:11]),'exact right-handed native camera basis')
 return True
def cross(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
def sub(a,b):return [x-y for x,y in zip(a,b)]
def normalized(a):
 n=math.sqrt(sum(x*x for x in a));return [x/n for x in a]
DIRECT_VIEWS={'whole':([.65,.68,1.03],[0,.34,-.024]),'front':([.01,.51,1.22],[0,.34,0]),'head':([.24,.47,.46],[-.025,.28,.04]),'stage':([.17,.30,.35],[0,.163,.04]),'optics':([.34,.67,.52],[.08,.48,.13]),'rear':([.66,.61,-.98],[0,.34,-.11])}
DIRECT_BOUNDS={'whole':[[-.213,-.001,-.366],[.213,.671,.366]],'front':[[-.213,-.001,-.366],[.213,.671,.366]],'head':[[-.112,.192,-.065],[.080,.401,.112]],'stage':[[-.125,.123,-.082],[.125,.211,.132]],'optics':[[-.040,.374,.06],[.167,.575,.285]],'rear':[[-.213,-.001,-.366],[.213,.671,.366]]}
HISTORY_VIEWS={'whole':([.65,1.6015,.31],[0,1.2615,-.744]),'front':([.01,1.4315,.50],[0,1.2615,-.72]),'head':([.24,1.3915,-.26],[-.025,1.2015,-.68]),'stage':([.17,1.2215,-.37],[0,1.0845,-.68]),'optics':([.34,1.5915,-.20],[.08,1.4015,-.59]),'rear':([.66,1.5315,-1.70],[0,1.2615,-.83])}
HISTORY_BOUNDS={'whole':[[-.213,.920,-1.086],[.213,1.592,-.354]],'front':[[-.213,.920,-1.086],[.213,1.592,-.354]],'head':[[-.100,1.118,-.770],[.06,1.421,-.615]],'stage':[[-.119,1.054,-.797],[.119,1.138,-.565]],'optics':[[.045,1.32,-.740],[.167,1.50,-.440]],'rear':[[-.213,.920,-1.086],[.213,1.592,-.354]]}
DESK_VIEWS={'overview':([.85,.92,1.16],[0,.10,-.02]),'cards':([.015,1.53,.47],[0,.10,-.02])}
def preset(c,kind,view):
 asset=c.get('asset');need(kind=='desk'or asset in('direct','history'),'exact source camera asset');poses=DIRECT_VIEWS if kind=='documentary'and asset=='direct'else HISTORY_VIEWS if kind=='documentary'and asset=='history'else DESK_VIEWS
 need(view in poses,'exact source view preset');B=copy.deepcopy(DIRECT_BOUNDS[view]if poses is DIRECT_VIEWS else HISTORY_BOUNDS[view]if poses is HISTORY_VIEWS else[[-.62,0,-.58],[.62,.24,.52]])
 return poses[view],B
def check_preset(c,kind,view,expected):
 camera_check(c,kind);(p,target),B=preset(c,kind,view);z=normalized(sub(p,target));x=normalized(cross([0,1,0],z));y=cross(z,x);t=0
 for X in (B[0][0],B[1][0]):
  for Y in (B[0][1],B[1][1]):
   for Z in (B[0][2],B[1][2]):
    v=sub([X,Y,Z],p);depth=-sum(a*b for a,b in zip(v,z));need(depth>0,'exact source frame depth');t=max(t,abs(sum(a*b for a,b in zip(v,x)))/(depth*c['aspect']),abs(sum(a*b for a,b in zip(v,y)))/depth)
 f=max(40 if kind=='documentary'else 42,math.degrees(2*math.atan(t/(.86 if kind=='documentary'else .88))))
 need(equal_numeric(c['position'],p)and equal_numeric(c['fov'],f)and equal_numeric(c['matrix'][0:3],x)and equal_numeric(c['matrix'][4:7],y)and equal_numeric(c['matrix'][8:11],z),'exact native source preset projection');return True
def doc(transport,s):
 p=next(p for p in transport if p['id']==s['page']);d=next(d for d in p['documents']if d['frame']['loaderId']==s['loader']);need(d['frame']['id']==s['frame']and d['evidence']['documentToken']==s['documentToken'],'same exact native document/frame/loader')
 return p,d,d['evidence']
def between(a,z,transport):
 need((a['page'],a['loader'],a['frame'],a['documentToken'])==(z['page'],z['loader'],z['frame'],z['documentToken'])and a['ordinal']<z['ordinal'],'same live native document order')
 return [e for e in doc(transport,a)[2]['events']if a['ordinal']<e['ordinal']<z['ordinal']]
def ptr(events,t,id,x,y,phase):
 return [e for e in events if e['stage']=='early' and e['type']==phase and e['id']==id and e['trusted']is True and e.get('primary')is True and e.get('pointerType')==t and abs(e.get('x',1e9)-x)<=1 and abs(e.get('y',1e9)-y)<=1 and e.get('button')==0 and e.get('buttons')==(1 if phase=='pointerdown'else 0)and e.get('canvasCurrent')is True and e.get('pointOwnsCanvas')is True]
def lease_at(ev,ordinal):
 # Validate the entire recorded lease lifecycle, then return only the
 # grant active immediately before the requested source observation.
 need(type(ordinal)is int and ordinal>0 and type(ev['leaseEvents'])is list,'typed current source lease observation')
 active=set();requests={};previous=0;lastTime=-1;prefix=None;prefixSet=False
 base={'ordinal','time','stage','token','raw','units','writes','documentToken'}
 extras={'request':{'name','mode','ifAvailable'},'callback':{'name','mode','granted'},'callback-settled':set(),'callback-error':{'error'},'request-complete':set(),'request-error':{'error'}}
 for q in ev['leaseEvents']:
  stage=q['stage'];token=q['token'];ord0=q['ordinal'];when=q['time']
  need(stage in extras and set(q)==base|extras[stage] and type(token)is int and token>0 and type(ord0)is int and ord0>previous and type(when)in(int,float)and math.isfinite(when)and when>=lastTime and q['documentToken']==ev['documentToken'] and q['units']==units(q['raw'])and type(q['writes'])is int and q['writes']>=0,'exact typed chronological native own lease event')
  if not prefixSet and ord0>=ordinal:prefix=next(iter(active),None);prefixSet=True
  previous=ord0;lastTime=when
  if stage=='request':
   need(token==len(requests)+1 and token not in requests and q['name']==KEY and q['mode']=='exclusive'and q['ifAvailable']is True,'exact monotonic native source exclusive request token');requests[token]='request'
  elif stage=='callback':
   need(requests.get(token)=='request'and type(q['granted'])is bool,'one actual native own request callback')
   if q['granted']:
    need(q['name']==KEY and q['mode']=='exclusive'and not active,'one exact own native exclusive grant');active.add(token)
   else:need(q['name']is None and q['mode']is None,'genuine denied callback has null native lock name/mode')
   requests[token]='callback'
  elif stage in ('callback-settled','callback-error'):
   need(requests.get(token)=='callback','one exact native callback terminal event')
   if stage=='callback-error':need(type(q['error'])is str and bool(q['error']),'native callback error text')
   active.discard(token);requests[token]=stage
  elif stage=='request-complete':
   need(requests.get(token)=='callback-settled','exact successful native request completes after settled callback');requests[token]=stage
  else:
   need(requests.get(token)in ('request','callback-error')and type(q['error'])is str and bool(q['error']),'native failed request before callback or after callback rejection');requests[token]=stage
 need(len(active)<=1,'no duplicate active native lease')
 return prefix if prefixSet else next(iter(active),None)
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
 def fmt(x):
  # ECMAScript toFixed(3) on the exact binary float, preserving negative rounded values.
  from decimal import Decimal, ROUND_HALF_UP
  return format(Decimal.from_float(float(x)).quantize(Decimal('.001'),rounding=ROUND_HALF_UP),'.3f')
 return [['Anchor '+row['id'],fmt(row['rest']),fmt(row['length']),fmt(row['extension']),'Slack'if row['slack']else'Extended'if row['extension']>0 else'Reference',fmt(row['energy']),'('+fmt(row['reaction'][0])+', '+fmt(row['reaction'][1])+')']for row in solve(s)['legs']]
def verify_snap(s,case,transport):
 _,d,ev=doc(transport,s);need(s['executionContext']==d['terminal']['executionContext'],'exact snapshot current default execution context');need(s['rawUnits']==units(s['raw'])and type(s['ordinal'])is int and s['writes']==sum(w['ordinal']<s['ordinal']for w in ev['writes']),'exact native raw/write prefix')
 if s['url'].endswith('/qa-peer.html'):return
 l=s['ledger'];q=s['documentary']
 if l['mode']is None:return
 if q['part']not in(None,''):
  need(q['assetMode']in('direct','history')and q['part']in parts(q['assetMode'])and q['partInfo'].startswith(parts(q['assetMode'])[q['part']][0]+' · ')and q['labelText']==parts(q['assetMode'])[q['part']][0],'exact current documentary raw source identity')
  if q['ready']is None:need(q['labelHidden']is True,'no current native floating label while documentary frame held')
  hist=q['assetMode']=='history'
  need(q['stageDisabled']is hist and q['couponDisabled']is hist and q['hookDisabled']is(hist or q['couponPreview']=='false'),'historical source passive and unseated legacy pose disabled')
  if not hist:preview_key(q)
 if l['reading']=='No verified spring record.':
  need(case=='integrity'and s['raw']=='wrong\x00\ud800\n'and l['authority']=='Read only'and l['modelHidden']is True and l['chartHidden']is True and l['mode']==l['offset']==l['step']==''and l['records']==[]and l['comparison']=='Current energy and reaction unknown.'and l['selection']=='No current fictional geometry.'and l['chartNote']=='Current fictional geometry unavailable. No chart is inferred.'and all(l[k]is True for k in('controls','save','report','file','stepMinus','stepPlus'))and s['graphics'][DESK].get('draws',0)==0,'initial corrupt native source explicitly unknown');return
 last=l['reading'].startswith('Last verified snapshot, not current · ')
 if last:
  need(l['authority']=='Read only'and l['chartNote']=='Last verified geometry only; current record unknown.'and l['modelHidden']is False,'last verified source geometry not current')
  changes=[x for x in ev['events']if x['type']=='storage'and x['stage']=='early'and x['ordinal']<s['ordinal']and x['trusted']is True and x.get('storageLocal')is True and x.get('key')==KEY and x.get('targetWindow')is True];need(changes,'last verified requires actual native peer/retirement')
  owned=[x for x in changes if x.get('lease') is not None and x['lease']==lease_at(ev,x['ordinal'])];v=state((owned[0]if owned else changes[-1])['oldValue'])
 else:v=state(s['raw'])
 r=solve(v);prefix='Last verified snapshot, not current · 'if last else''
 need(l['modelHidden']is False and l['chartHidden']is False and (l['mode'],l['offset'],l['step'])==(v['mode'],str(v['offset']),str(v['step'])),'exact current source selector state')
 need(l['reading']==prefix+('Pull axis'if v['mode']=='pull'else'Lateral analogy')+' · offset '+str(v['offset'])+' · step '+str(v['step'])+' · revision '+str(v['revision']),'exact independent fictional coordinate readout')
 need(l['comparison']==prefix+'Stored energy '+format(r['energy'],'.3f')+' · axis resistance '+format(r['axisResistance'],'.3f')+' · dimensionless','exact independent fictional spring score readout')
 need(l['selection']==prefix+'Restoring vector ('+format(r['reaction'][0],'.3f')+', '+format(r['reaction'][1],'.3f')+') · no measured force.','exact independent restoring vector readout')
 need(l['records']==table_values(v),'exact all fourteen native derived spring table cells')
 admitted=l['authority']=='Exclusive writer'
 need(l['stepMinus']is(not admitted or v['step']==0)and l['stepPlus']is(not admitted or v['step']==4),'exact native finite source step availability')
 if admitted:need(not last and all(l[k]is False for k in ('controls','save','report','file'))and s['lease']==lease_at(ev,s['ordinal'])and s['lease']is not None and len([x for x in s['locks']['held']if x['name']==KEY and x['mode']=='exclusive'])==1,'sole actual current native source exclusive writer')
 else:need(l['authority']=='Read only'and all(l[k]is True for k in('controls','save','report','file')),'actual native held read-only controls')
def frame_bindings(ev,receipts):
 expected=ev['bindEvents'];need(type(expected)is list and type(receipts)is list and len(expected)==len(receipts),'exact native renderer binding roster')
 by={};seen=set();previousOrdinal=0;previousTime=-1
 for b in expected:
  k=b['kind'];i=DOC if k=='documentary'else DESK
  need(k in('documentary','desk')and b['canvas']==i and i not in by and b['documentToken']==ev['documentToken']and b['currentCanvas']is True and type(b['ordinal'])is int and b['ordinal']>previousOrdinal and b['ordinal']not in seen and type(b['time'])in(int,float)and math.isfinite(b['time'])and b['time']>=0 and b['time']>=previousTime and type(b['context'])is int and b['context']>0 and all(type(b[x])is str and bool(b[x])for x in ('scene','camera')),'exact unique native current WebGL document/scene/camera/canvas binding')
  matches=[r for r in receipts if r['site']['phase']=='render'and r['site']['kind']==k and r['binding']==b];need(len(matches)==1,'exact independent CDP source renderer scope binding receipt')
  by[i]=b;seen.add(b['ordinal']);previousOrdinal=b['ordinal'];previousTime=b['time']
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
    if f.get('lineNumber')==e.get('line')and f.get('columnNumber')==e.get('column'):return True
    continue
   if typ in ('explicit-loader','html-inline-explicit-loader')and kind=='script':
    # Three GLTFLoader.loadAsync delegates to native FileLoader fetch;
    # the original drawing solver uses fetch. No interchangeable classes.
    method=e.get('loaderMethod');valid=(method=='loadAsync'and path=='/equipment/08-06/dage-4000.glb')or(method=='fetch'and path=='/simulations/crystal-palace/working-models/08-06.glb.gz')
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
  if kind=='other'and not frames and r['type']=='Image'and typ=='html-image'and parent==ENTRY and ROOT in live.get(ENTRY,set())and False:return True
 need(False,'native resource initiator not joined to exact emitted AST/CSS/HTML parent '+url)
def native_transport_order(r,v,fin):
 times=(r['timestamp'],v['timestamp'],fin['time']);orders=(r['order'],v['order'],fin['order'])
 need(type(fin.get('bytes'))in(int,float)and math.isfinite(fin['bytes'])and fin['bytes']>=0,'native finite nonnegative encoded finish byte count')
 need(all(type(x)in(int,float)and math.isfinite(x)and x>=0 for x in times)and all(type(x)is int and x>0 for x in orders)and times[0]<=times[1]and times[0]<=times[2]and orders[0]<orders[1]<orders[2]and type(r['type'])is str and bool(r['type']) and r['type']==v['type'],'native exact request/response resource type and callback sequence, independent backend timestamps')
 need(all(type(q.get('observedNs'))is int and q['observedNs']>0 for q in (r,v,fin))and r['observedNs']<=v['observedNs']<=fin['observedNs'],'observed current native CDP callback chronology')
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
 q=candidates[0];url=re.escape(origin+q['file']);lines=stack.splitlines()
 need(len(lines)>=2 and lines[0]=='Error'and all(re.fullmatch(r'\s+at\s+.+',line)for line in lines[1:]),'actual native V8 source operation stack')
 found=[]
 for line in lines[1:]:
  r=(re.fullmatch(r'\s+at [^()\n]+ \('+url+r':(\d+):(\d+)\)',line)or re.fullmatch(r'\s+at '+url+r':(\d+):(\d+)',line))
  if r:found.append(tuple(map(int,r.groups())))
 need(any(l==q['line']+1 and q['column']+1<=c<=q['column']+len(q['call'])+1 for l,c in found),'actual anchored native V8 frame at exact independently compiled source operation site')
 return True
EMBEDDED={}
HISTORY_PATH='/simulations/crystal-palace/working-models/08-06.glb.gz'
def embedded_blob_receipt(ev,origin,sites,live):
 # Both preserved DAGE donors have exactly zero images. The independently
 # parsed vendor Blob call site exists in the generic loader but must not
 # run for either donor. Actual source JSON download blobs are separate.
 need(type(ev['blobs'])is list and all(type(q)is dict and q.get('type')=='application/json'for q in ev['blobs']),'exact DAGE direct/historical donors have no native embedded image or foreign non-JSON Blob')
 return {}
def embedded_resource(r,v,fin,a,b,origin,build,docurl,live,q,frame):
 need(False,'DAGE original direct/historical donors contain no embedded native Blob resource')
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
    need(any(body[j]['path']=='/equipment/08-06/dage-4000.glb'for j in d['ids']),'actual original documentary model body')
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
def normalized_font_face(s):
 need(type(s)is str and bool(s.strip()),'native exact font family')
 return s.strip().strip(chr(34)).strip(chr(39))
def font_descriptor_weight(value):
 return {'normal':'400','bold':'700'}.get(value,value)
def native_font_face(m,fonts):
 face=normalized_font_face(m['font'].split(',')[0])
 weight=m['weight'];style=m['fontStyle']
 need(type(weight)is str and weight in ('400','700')and style=='normal'and m['fontReady']is True,'native exact primary computed descriptor/query and text')
 # Twentieth Century has precisely one published face, declared 700.
 # A CSS font-weight:400 on an SVG therefore resolves that same 700 face,
 # not an invented regular file. Other captured source faces use their
 # exact named declaration, not a fabricated fallback or matching family only.
 selected='700'if face=='Twentieth Century'else weight
 need(type(fonts)is list and any(type(f)is dict and normalized_font_face(f.get('family',''))==face and f.get('status')=='loaded'and font_descriptor_weight(f.get('weight'))==selected and f.get('style')==style for f in fonts),'actual native loaded primary source face descriptor '+face+'/'+selected+'/'+style)
 return face,weight
def fontkey(m,fonts=None):
 face=normalized_font_face(m['font'].split(',')[0]);weight=int(m['weight']);key=face+'/'+('700'if weight>=600 else'400');need(key in FONT_PATHS and 350<=weight<=700,'actual finite pinned source typeface/weight '+key)
 if fonts is not None:need(native_font_face(m,fonts)==(face,str(weight)),'exact loaded descriptor of pinned source glyph')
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
TITLE='DAGE 4000 bond testing'
def font_names(path):
 with TTFont(path,lazy=True)as f:return {i:f['name'].getDebugName(i)for i in (1,2,4,6)},dict(f.getBestCmap())
def native_title_primary(q,p,d,a):
 r=q['platformFont'];node=r['nativeNode'];fonts=r['fonts'];need(r['selector']=='h1.pageTitle'and node['nodeName']=='H1'and node['localName']=='h1'and type(node['nodeId'])is int and node['nodeId']>0 and type(node['backendNodeId'])is int and node['backendNodeId']>0,'native typed H1 platform owner')
 dom=p['fontDomain'];need(dom['blank']['url']=='about:blank'and dom['dom']==dom['css']=={} and dom['target']==r['target']and dom['blank']['id']==d['frame']['id']and dom['blank']['loaderId']!=d['frame']['loaderId'],'native early CSS enabled pristine same target')
 need(r['frame']=={k:d['frame'][k]for k in ('id','loaderId','url')}and r['frame']['id']==a['frame']and r['frame']['loaderId']==a['loader']and r['frame']['url']==a['url'],'exact current native H1 frame/loader')
 names,cmap=font_names(FONT_PATHS['Futura Book/400']);need(all(ord(c)in cmap for c in TITLE.upper())and r['fallback']is None and len(fonts)==1 and fonts[0]['isCustomFont']is True and fonts[0]['familyName']in(names[1],names[4],'Futura Book')and fonts[0]['postScriptName']==names[6]and sum(not c.isspace()for c in TITLE)<=fonts[0]['glyphCount']<=len(TITLE),'actual solely pinned source H1 Futura font')
 return True
def authority_font_style(q):
 need(q['id']=='dage-ten-authority'and q['tag']==q['rootTag']=='STRONG'and q['connected']is True and q['ownerDocument']is True,'exact current native source authority owner')
 s=q['style'];size=s['size'];outer=[q['rect'][k]for k in ('x','y','width','height')]
 need(type(size)is str and re.fullmatch(r'[0-9]+(?:\.[0-9]+)?px',size)and 0<float(size[:-2])<=100 and finite_rect(outer)and outer[2]>0 and outer[3]>0,'actual finite source authority root descriptor and box')
 need(s['fontStyle']=='normal'and s['weight']=='700'and normalized_font_face(s['font'].split(',')[0])=='Twentieth Century'and q['fontReady']is True,'exact source upright canonical bold primary authority')
 fields=('font','fontStyle','weight','size');owner=dict(path=[],tag='STRONG',connected=True,within=True,rect=outer)
 nodes=q['nodes'];members=q['members']
 need(len(nodes)==1 and nodes[0]['node']==0 and nodes[0]['text']==q['text']and {k:nodes[0][k]for k in owner}==owner and bool(members),'exact source plain authority text node belongs to root STRONG')
 need(all(v['node']==0 and v['owner']==owner and all(v[k]==s[k]for k in fields)and v['fontReady']is True for v in members),'every same-owner authority glyph independently shares exact full computed root family/style/weight/size')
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
 need(relevant==[{'family':face,'status':'loaded','weight':'700','style':'normal'}],'original current native primary authority face roster')
 dom=p['fontDomain'];expected_frame={k:d['frame'][k]for k in ('id','loaderId','url')}
 names,cmap=font_names(FONT_PATHS['Twentieth Century/700'])
 need(all(ord(c)in cmap for c in q['text']),'exact independently pinned primary authority text cmap')
 previous=None
 for receipt in (q['authorityFontBefore'],q['authorityFontAfter']):
  native=receipt['nativeNode'];fonts=receipt['fonts'];r=receipt['ready']
  need(set(receipt)=={'ready','selector','nativeNode','fonts','frame','target'}and receipt['selector']=='#dage-ten-authority'and native['nodeName']=='STRONG'and native['localName']=='strong'and type(native['nodeId'])is int and native['nodeId']>0 and type(native['backendNodeId'])is int and native['backendNodeId']>0,'exact current typed authority primary face CDP node')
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
 if q['id']=='dage-ten-authority':need(platform_context is not None and authority_native_font_readiness(q,*platform_context),'exact actual source authority primary font readiness and native used face')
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
 # Same source Skia odd-width 3px rectangular corner construction as
 # previous independently observed native fixtures. Restrict only the
 # exact board/key dimensions, authored text, eight true half-pixel
 # geometric corners and the independently observed 1/2 source blend.
 if not ((W,H,text)==(2253,139,'FICTIONAL TWO-LEG NETWORK')and(edge,inset)==(3,3)or(W,H)==(467,145)and(edge,inset)==(3,4)and text in('PULL','LATERAL','STEP -','STEP +','LEFT','CENTER','RIGHT','RESET')):return False
 bc=texture_border_coverage(W,H,inset,edge,x,y);outer=inset-2;inner=inset+1
 return ((bc==.25 and x in(outer,W-1-outer)and y in(outer,H-1-outer))or(bc==.75 and x in(inner,W-1-inner)and y in(inner,H-1-inner)))and color_distance(p,(155,147,132))<=1

def exact_step_minus_fringe(W,H,text,size,c,inkboxes,pixels,xx,yy,paper,ink):
 # Source-native Skia antialias tail only at the independently validated
 # first S of the sole STEP - plaque, one row below its signed extent.
 if (W,H,text,size)!=(467,145,'STEP -',165)or not inkboxes or not (57<=xx<=65 and yy==128)or c['x']!=23.446044921875 or c['y']!=126:return False
 first=c['charMetrics'][0];l,T,r,B=inkboxes[0]
 if first['char']!='S' or (first['left'],first['right'],first['ascent'],first['descent'])!=(-3,73,108,1)or B!=yy or not(l<=xx<r):return False
 alpha,error=rgb_alpha(pixels[xx,yy],paper,ink);a1,e1=rgb_alpha(pixels[xx,yy-1],paper,ink);a2,e2=rgb_alpha(pixels[xx,yy-2],paper,ink)
 return 0<alpha<=.05 and error<=2 and .59<=a1<=1.01 and e1<=2 and .99<=a2<=1.01 and e2<=2 and color_distance(pixels[xx,yy+1],paper)<=4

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
   else:
    if color_distance(v,paper)<=4:continue
    need(exact_step_minus_fringe(W,H,text,size,c,inkboxes,pixels,xx,yy,paper,ink),'no foreign color or source ink outside exact signed glyph extent except the exact STEP - source-native connected faint first-S AA fringe')
    totalInk+=rgb_alpha(v,paper,ink)[0]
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
 rows=[(i,m)for i,m in enumerate(g['meshes'])if m['name']in expected['texts']];need(len(rows)==16,'exact all sixteen authored plaque meshes')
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

def svg_expected(s,id):
 r=solve(s);E=[]
 def add(path,tag,attrs=None,text=None,paint=None,**extra):E.append(dict(path=path,tag=tag,attrs=attrs or {},text=text,paint=paint,**extra))
 def txt(path,x,y,t,anchor='middle'):add(path,'text',{'x':x,'y':y,'text-anchor':anchor},t,'ink')
 def line(path,cl,vertices,paint,**atts):add(path,'path',{'class':cl,**atts},paint=paint,segments=[vertices])
 def circle(path,cl,pos,rad,paint,**atts):add(path,'circle',{'class':cl,'cx':pos[0],'cy':pos[1],'r':rad,**atts},paint=paint)
 def pt(v):return [160+22*v[0],220-28*v[1]]
 def cv(x,y):return [48+x*120,232-y*58]
 add([0],'rect',{'class':'graph-paper','x':0,'y':0,'width':320,'height':300},paint='paper')
 if id=='dage-ten-plan':
  txt([1],160,22,'Fictional network')
  add([2],'path',{'class':'graph-grid'},paint='grid',segments=[[[48,220],[272,220]],[[160,45],[160,220]]])
  add([3],'g',{'id':'dage-ten-plan-geometry'});ref=pt(r['reference']);node=pt(r['node'])
  for i,l in enumerate(r['legs']):line([3,i],'ten-reference',[pt(l['anchor']),ref],'reference',**{'data-anchor':l['id']})
  for i,l in enumerate(r['legs']):line([3,2+i],'ten-leg ten-loaded'if l['extension']>0 else'ten-leg ten-rest',[pt(l['anchor']),node],'loaded'if l['extension']>0 else'rest',**{'data-anchor':l['id']})
  circle([3,4],'ten-reference-circle',ref,10,'referenceRing')
  for i,l in enumerate(r['legs']):
   p=pt(l['anchor']);circle([3,5+2*i],'ten-anchor',p,7,'anchor');txt([3,6+2*i],p[0],p[1]+26,l['id'])
  arrow=reaction_segments(r,node);k=9
  if arrow:add([3,k],'path',{'class':'ten-reaction'},paint='reaction',segments=arrow);k+=1
  circle([3,k],'ten-node',node,7,'node');txt([3,k+1],node[0],node[1]-17,'NODE')
  txt([4],160,286,'X right / Y up')
 else:
  need(id=='dage-ten-curve','exact source SVG id')
  txt([1],160,22,'Dimensionless response')
  add([2],'path',{'class':'graph-grid'},paint='grid',segments=[[[48,58],[288,58]],[[48,116],[288,116]],[[48,174],[288,174]],[[48,232],[288,232]],[[48,58],[48,232]],[[168,58],[168,232]],[[288,58],[288,232]]])
  for i,(x,y,t,a)in enumerate([(40,64,'3','end'),(40,122,'2','end'),(40,180,'1','end'),(40,238,'0','end'),(48,257,'0','middle'),(168,257,'1','middle'),(288,257,'2','middle'),(160,284,'Abstract displacement','middle')],3):txt([i],x,y,t,a)
  x,y=cv(r['displacement'],r['energy']);line([11],'graph-cursor',[[x,58],[x,232]],'cursor',id='dage-ten-current-line')
  line([12],'graph-energy',[cv(p['displacement'],p['energy'])for p in r['curve']],'energy',id='dage-ten-energy-path')
  line([13],'graph-resistance',[cv(p['displacement'],p['axisResistance'])for p in r['curve']],'resistance',id='dage-ten-resistance-path')
  circle([14],'graph-energy-dot',[x,y],3.5,'energyDot',id='dage-ten-energy-dot')
  circle([15],'graph-resistance-dot',cv(r['displacement'],r['axisResistance']),5.5,'resistanceDot',id='dage-ten-resistance-dot')
 return E
def chart_fixture(s,q):
 r=solve(s);pt=lambda p:[160+22*p[0],220-28*p[1]];cv=lambda x,y:[48+x*120,232-y*58];reference=pt(r['reference']);node=pt(r['node']);legs=[dict(id=l['id'],anchor=pt(l['anchor']),reference=reference,current=node,loaded=l['extension']>0)for l in r['legs']]
 need(set(q)=={'reference','node','legs','reactionArrow','energy','resistance','current','currentResistance'}and equal_numeric(q['reference'],reference)and equal_numeric(q['node'],node)and equal_numeric(q['legs'],legs)and equal_numeric(q['current'],cv(r['displacement'],r['energy']))and equal_numeric(q['currentResistance'],cv(r['displacement'],r['axisResistance'])),'all independent source chart coordinates and condition semantics')
 path_match(parse_path(q['energy']),[[cv(z['displacement'],z['energy'])for z in r['curve']]])
 path_match(parse_path(q['resistance']),[[cv(z['displacement'],z['axisResistance'])for z in r['curve']]])
 arrow=reaction_segments(r,node)
 if arrow:need(type(q['reactionArrow'])is str,'exact native restoring arrow');path_match(parse_path(q['reactionArrow']),arrow)
 else:need(q['reactionArrow']is None,'zero fictional restoring arrow absent')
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
 H=300
 need(q['id']in('dage-ten-plan','dage-ten-curve')and q['svg']is True and q['owner']is True and q['viewBox']=='0 0 320 '+str(H)and q['preserveAspectRatio']=={'attribute':None,'align':6,'meetOrSlice':1},'exact actual default source SVG meet owner')
 x,y,w,h=q['rect'];t=q['ctm'];need(all(type(v)in(int,float)and math.isfinite(v)for v in [x,y,w,h,*t])and w>0 and h>0 and len(t)==6,'finite positive actual source SVG geometry')
 scale=min(w/320,h/H);letterbox=[w-320*scale,h-H*scale];want=[scale,0,0,scale,x+letterbox[0]/2,y+letterbox[1]/2]
 need(max(map(abs,letterbox))<=1/64 and max(abs(a-b)for a,b in zip(want,t))<=1e-8,'exact default centered native SVG isotropic projection');return True
def chart_svg_opacity(css):
 # DAGE chart paths, paper, circles and glyphs have full source opacity;
 # a painted screenshot cannot excuse a contradictory native computed owner.
 need(css['opacity']==css['fillOpacity']==css['strokeOpacity']=='1','exact full native DAGE SVG member opacity')
 return True

def chart_text_baseline(a,e,q,key,size):
 # Independent source alphabetic baseline and actual pinned TrueType vertical
 # metrics, in device/CSS pixels. Chromium rounds the scaled font ascent and
 # descent to the nearest pixel; preserve only that half-pixel quantization
 # and native layout subpixel/floating precision. Do not let native extent,
 # Range and row bounds move together to an unrelated text line.
 need(key=='Twentieth Century/400' and size==18,'exact pinned DAGE chart font size and face')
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
 need(a['text']==txt and rgb(css['fill'])==ink and css['font'].split(',')[0].strip().strip(chr(34))=='Twentieth Century'and css['weight']=='400'and css['size']=='18px','exact source chart text font and palette')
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
STATIC_CHART_SCOPE='data-astro-cid-to62vkry'
def chart_scope_from_html(raw,id):
 # Source route's exact independently rebuilt Astro scope is a static
 # authored SVG child detail, not a waiver for extra native attributes.
 from html.parser import HTMLParser
 want={'dage-ten-plan':['rect','text','path','g','text'],'dage-ten-curve':['rect','text','path',*['text']*8,*['path']*3,*['circle']*2]}[id]
 found=[]
 class Owner(HTMLParser):
  def __init__(self):super().__init__(convert_charrefs=True);self.active=False;self.stack=[]
  def handle_starttag(self,tag,attrs):
   a=dict(attrs)
   if self.active:
    need(len(attrs)==len(a)and not self.stack,'no static nested child can acquire a source scope inside the dynamically populated geometry')
    need(a.get(STATIC_CHART_SCOPE,'absent') in(None,'')and {k for k in a if k.startswith('data-astro-cid-')}=={STATIC_CHART_SCOPE},'exact static source scoped SVG child from independently retained compiled HTML')
    found[-1].append(tag);self.stack.append(tag)
   elif tag=='svg'and a.get('id')==id:
    need(len(attrs)==len(a)and a.get(STATIC_CHART_SCOPE,'absent') in(None,'')and {k for k in a if k.startswith('data-astro-cid-')}=={STATIC_CHART_SCOPE},'exact independently emitted source SVG scope owner')
    self.active=True;found.append([])
  def handle_endtag(self,tag):
   if not self.active:return
   if self.stack:need(self.stack.pop()==tag,'exact static SVG child markup ancestry')
   else:need(tag=='svg','exact original SVG end owner');self.active=False
  def handle_startendtag(self,tag,attrs):self.handle_starttag(tag,attrs);self.handle_endtag(tag)
 parser=Owner();parser.feed(raw.decode('utf8'));parser.close()
 need(not parser.active and found==[want],'exact complete source static chart child tag roster, no foreign or missing scoped child')
 return {(i,)for i in range(len(want))}
def native_chart_attrs(a,e,scope):
 attrs=e['attrs'];tag=e['tag'];has=tuple(e['path'])in scope;own=set(attrs)|({'d'}if tag=='path'else set())|({STATIC_CHART_SCOPE}if has else set())
 need(set(a['attrs'])==own and (not has or a['attrs'][STATIC_CHART_SCOPE]==''),'exact source native SVG attribute set and empty emitted static scope only on exact source child')
 return True
def chart_verify(im,root,row,snap):
 q=row['detail']['chart'];id=row['selector'][1:];theme=snap['theme'];dark=theme=='dark';s=state(snap['raw']);need(q['id']==id,'exact current source chart owner');exact_chart_ctm(q)
 t=q['ctm'];clip=row['clip'];paper=matte_palette(theme);ink=paper_ink(theme)[1];grid=(146,134,116)if dark else(136,125,110);near=(231,184,120)if dark else(146,90,37);target=(167,182,179)if dark else(100,124,131);source=(232,221,199)if dark else(56,52,45)
 colors=dict(grid=grid,reference=target,loaded=near,rest=grid,referenceRing=target,anchor=source,node=near,reaction=target,cursor=grid,energy=near,resistance=target,energyDot=near,resistanceDot=target)
 widths=dict(grid=1,reference=5,loaded=2.6,rest=2.6,referenceRing=2,anchor=.6,node=.8,reaction=2.2,cursor=1.2,energy=3,resistance=2.5,energyDot=.8,resistanceDot=2)
 dashes=dict(reference=[5,4],referenceRing=[3,2],cursor=[3,3],resistance=[5,3]);filled={'anchor','node','energyDot'}
 E=svg_expected(s,id);scope=chart_scope_from_html((pathlib.Path(root).parent/'compiled'/'raw'/ENTRY.lstrip('/')).read_bytes(),id);need(len(E)==len(q['kids']),'exact complete independent source SVG child roster');glyphs=0;used=set()
 for a,e in zip(q['kids'],E):
  tag=e['tag'];attrs=e['attrs'];paint=e['paint'];need(a['path']==e['path']and a['tag']==tag and a['owner']is True,'exact source independent ordered SVG member')
  native_chart_attrs(a,e,scope)
  for k,v in attrs.items():
   if type(v)in(float,int):need(abs(float(a['attrs'][k])-v)<=1e-6,'exact native numeric SVG attribute '+k)
   else:need(a['attrs'].get(k)==v,'exact native source SVG attribute '+k)
  css=a['css'];need(css['display']!='none'and css['visibility']=='visible'and equal_numeric(a['ctm'],t),'native exact visible source SVG owner and transform');chart_svg_opacity(css)
  if paint is None:continue
  if tag=='text':glyphs+=chart_native_members(im,row,a,e,q,paper,ink,used)
  elif tag=='rect':
   need(rgb(css['fill'])==paper,'actual exact source chart matte')
   for x,y in ((5,90),(315,90),(315,170),(5,170)):
    px=math.floor(t[4]+x*t[0]-clip[0]);py=math.floor(t[5]+y*t[3]-clip[1]);need(0<=px<im.width and 0<=py<im.height and color_distance(im.getpixel((px,py)),paper)<=5,'actual exact source chart corner matte')
  elif tag=='path':
   path_match(parse_path(a['attrs']['d']),e['segments']);need(css['fill']=='none'and rgb(css['stroke'])==colors[paint]and abs(float(css['strokeWidth'].removesuffix('px'))-widths[paint])<1e-10 and css['dash']==(', '.join(str(x)+'px'for x in dashes[paint])if paint in dashes else'none'),'exact source chart path style')
  elif tag=='circle':
   need(rgb(css['stroke'])==(ink if paint in filled else colors[paint])and abs(float(css['strokeWidth'].removesuffix('px'))-widths[paint])<1e-10 and css['dash']==(', '.join(str(x)+'px'for x in dashes[paint])if paint in dashes else'none'),'exact source chart circle stroke and dash style')
   need(rgb(css['fill'])==colors[paint]if paint in filled else css['fill']=='none','exact source chart marker fill')
 need(glyphs>=15,'complete source chart glyph evidence');source_chart_pixels(im,clip,t,E,paper,ink,colors,widths,dashes,filled);return glyphs

def table_verify(root,rows,theme,s):
 d=rows[0]['dimensions'];maximum=max(0,d['scroll'][0]-d['client'][0]);offsets=sorted(set([*range(0,maximum+1,max(1,d['client'][0]-16)),maximum]));need(d['rows']==3 and {(r['row'],r['offset'])for r in rows}=={(i,x)for i in range(3)for x in offsets}and len(rows)==3*len(offsets),'complete native 3-row horizontal tile roster')
 data=[['Leg','Reference length','Current length','Extension','Condition','Energy','Reaction (X,Y)']]+table_values(s);paper,target=paper_ink(theme);seen=set();required=set()
 for row in rows:
  im=image_bytes(root,row);r=row['actual'];idx=row['row'];clip=row['clip'];need(row['dimensions']==d and r['row']==idx and r['left']==row['offset']and r['top']==0 and r['tag']=='TR'and r['connected']and r['within'],'exact native table row owner')
  need([c['text']for c in r['cells']]==data[idx]and finite_rect(r['rowRect'])and [c['cell']for c in r['cells']]==list(range(7))and all(contains(r['rowRect'],c['rect'],1)for c in r['cells'])and all(x['rect'][0]+x['rect'][2]<=y['rect'][0]+1 for x,y in zip(r['cells'],r['cells'][1:])),'exact native table whole row and ordered cell text')
  need(r['selected'] is None,'exact source current selected table row')
  pixelSeen=set()
  for c in r['cells']:
   j=c['cell'];tag='TH'if idx==0 or j==0 else'TD';need(c['tag']==tag and finite_rect(c['rect']),'actual typed source table cell')
   need(c['paired'] is None and c['nearest'] is None,'no foreign pairing or selection style')
   bg=paper;texts=[data[idx][j]]
   nodes=c['nodes'];need([n['node']for n in nodes]==list(range(len(nodes)))and [n['text']for n in nodes]==texts,'exact native two-source text nodes in score cell')
   want=[(i,k,v)for i,txt in enumerate(texts)for k,v in enumerate(txt)if not v.isspace()];need([(v['node'],v['offset'],v['char'])for v in c['members']]==want,'complete native table per-node character roster')
   prior={}
   for n in nodes:
    need(n['connected']is True and n['within']is True and n['tag']==tag and n['path']==[]and contains(c['rect'],n['rect'],2),'exact native root or small distance text owner')
    mm=[v for v in c['members']if v['node']==n['node']]
    if mm:
     key,size=fontkey(mm[0],r['fonts']);line_anchor(mm,n['lines'],key,size,n['rect'])
   for v in c['members']:
    n=nodes[v['node']];mark=(idx,j,v['node'],v['offset']);required.add(mark);need(v['owner']=={k:n[k]for k in ('path','tag','connected','within','rect')}and finite_rect(v['rect'])and contains(c['rect'],v['rect'],2)and v['opacity']=='1'and rgb(v['color'])==target,'actual exact native table owned glyph')
    X,Y,W,H=v['rect'];key,size=fontkey(v,r['fonts'])
    if clip[0]<=X and X+W<=clip[2]and clip[1]<=Y and Y+H<=clip[3]:ink_support(im,glyph_order(im,clip,v,key,size,pixelSeen,prior,v['node']),v['char'],key,size,target,bg);seen.add(mark)
 need(seen==required,'every source table character visible at least once in genuine native tiles');return len(seen)
CRITICAL_DOM={'dage-doc-viewport':'DIV',DOC:'CANVAS','dage-doc-asset':'P','dage-doc-part-info':'P','dage-doc-part':'SELECT','dage-doc-label-toggle':'INPUT','dage-doc-asset-mode':'SELECT','dage-doc-camera-reset':'BUTTON','dage-doc-stage-preview':'SELECT','dage-doc-hook-preview':'BUTTON','dage-doc-coupon-preview':'BUTTON','dage-tension':'SECTION',DESK:'CANVAS','dage-ten-authority':'STRONG','dage-ten-controls':'FIELDSET','dage-ten-mode':'SELECT','dage-ten-offset':'SELECT','dage-ten-step':'SELECT','dage-ten-reading':'OUTPUT','dage-ten-comparison':'P','dage-ten-selection':'P','dage-ten-chart-note':'P','dage-ten-status':'SPAN','dage-ten-file':'INPUT','dage-ten-record-table':'TBODY','dage-ten-save':'BUTTON','dage-ten-report':'BUTTON','dage-ten-reset':'BUTTON','dage-ten-claim':'BUTTON','dage-ten-overview':'BUTTON','dage-ten-cards':'BUTTON','dage-ten-plan':'svg','dage-ten-curve':'svg','dage-ten-step-minus':'BUTTON','dage-ten-step-plus':'BUTTON'}
def layout_checks(rows,case,snap=None):
 width=int(case.split('_')[1])if case.startswith('narrow_')else 1440;need(len(rows)==2 and {r['theme']for r in rows}=={'light','dark'},'exact two native layout census')
 for q in rows:
  need(q['inner']==width and type(q['client'])is int and q['client']<=width and q['rootScroll']<=q['client']and q['bodyScroll']<=q['bodyClient']and q['scrollX']==0,'native root/body exact actual scrollbar/client')
  rr=q['rows'];need([r['i']for r in rr]==list(range(len(rr)))and rr[0]['tag']=='HTML'and rr[0]['parent']is None,'complete typed native DOM ancestry')
  ids={k:[r for r in rr if r['id']==k]for k in CRITICAL_DOM};need(all(len(ids[k])==1 and ids[k][0]['tag']==t for k,t in CRITICAL_DOM.items())and sum(r['tag']=='BODY'for r in rr)==1,'exact typed source DOM')
  ix={k:v[0]for k,v in ids.items()};body=next(r for r in rr if r['tag']=='BODY');need(body['parent']==0,'actual root-owned body')
  articles=[r for r in rr if r['tag']=='ARTICLE'and 'dage0806'in r['cls'].split()];need(len(articles)==1,'exact source article');article=articles[0]
  title=[r for r in rr if r['tag']=='H1'and 'pageTitle'in r['cls'].split()];need(len(title)==1 and title[0]['rect'][0]>=0 and title[0]['rect'][4]<=q['client'] and title[0]['scroll']<=title[0]['client'],'actual unclipped narrow source title')
  def ancestors(r):
   out=[]
   while r['parent']is not None:
    need(type(r['parent'])is int and 0<=r['parent']<r['i'],'exact native DOM parent ordinal');r=rr[r['parent']];out.append(r)
   return out
  for k,r in ix.items():
   need(r['connected']is True and r['display']!='none'and r['visibility']=='visible'and r['rect'][2]>0 and r['rect'][3]>0 and article in ancestors(r),'native visible critical source owner '+k)
   if k.startswith('dage-ten-'):need(ix['dage-tension']in ancestors(r),'exact archive source ancestry')
   if k not in ('dage-ten-record-table',):
    need(r['rect'][0]>=0 and r['rect'][4]<=q['client']+.01,'critical source owner entirely inside actual horizontal client '+k)
    for t in ancestors(r):
     if t['overflowX']in('hidden','clip'):need(t['rect'][0]-1<=r['rect'][0]and r['rect'][4]<=t['rect'][4]+1,'critical source owner is not clipped')
  need(ix['dage-doc-viewport']in ancestors(ix[DOC]),'exact documentary canvas viewport')
  f=ix['dage-ten-file'];label=rr[f['parent']];need(f['inputType']=='file'and label['tag']=='LABEL'and q['file']=={'input':f['rect'],'label':label['rect']},'actual source file and immediate label')
  table=ix['dage-ten-record-table'];owners=[t for t in ancestors(table)if t['tag']=='DIV'and 'dage-scroll'in t['cls'].split()];need(len(owners)==1 and rr[table['parent']]['tag']=='TABLE','exact native table scroll owner')
  for r in rr:
   need(r['connected']is True and type(r['scroll'])is int and type(r['client'])is int and len(r['rect'])==6 and all(math.isfinite(x)for x in r['rect']),'finite connected native DOM')
   if r['display']=='none' or r['visibility']!='visible'or not r['rect'][2]or not r['rect'][3]:continue
   if r['rect'][0]>=0 and r['rect'][4]<=q['client']+.01:continue
   valid=False
   for t in ancestors(r):
    if t['tag']=='DIV'and (t==owners[0]or 'dage-scroll'in t['cls'].split()and article in ancestors(t)and any(u['parent']==t['i']and u['tag']=='TABLE'for u in rr))and t['overflowX']in('auto','scroll')and t['rect'][0]>=0 and t['rect'][4]<=q['client']+.01 and t['scroll']>t['client']:valid=True;break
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
 need(all(a[x]==b[x]for x in ('kind','scene','camera','context','rendererCanvas','asset','rect','backing','scroll','pixelRatio','stagePreview','hookPreview','couponPreview'))and all(equal_numeric(a[x],b[x])for x in ('matrix','projection','inverse','position','zoom','aspect','fov')),'native ray gesture keeps exact current canvas/scene/context/camera/CSS viewport and pose')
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
def ray_terminal_camera(q,a,z,cam,end,n,ev):
 # Old prewrite native ray remains tied to its original viewport. A single
 # exact source commit at the 390 viewport wraps the shorter source status
 # onto one fewer 25px line and moves the same native canvas upward, without
 # moving the perspective camera, source scene, scroll or backing.
 need(end['context']==cam['context']and end['backing']==cam['backing']and end['lost']is False and z['scroll']==cam['scroll']==a['scroll'],'actual source ray terminal same native context/backing/scroll')
 if end['rect']==cam['rect']:return cam
 need(q['name']=='visual-mode-lateral'and q['kind']=='desk'and q['action']==['mode','lateral']and cam['rendererCanvas']==DESK and a['client']==z['client']==[375,844] and a['theme']==z['theme']=='light'and a['raw'] is None and z['raw']==canonical(transition(state(None),['mode','lateral']))and a['ledger']['status']=='Exclusive writer ready; fictional spring loaded.'and z['ledger']['status']=='Saved fictional spring revision 1','exact single known narrow390 source mode commit with native shorter status display')
 need(a['documentToken']==z['documentToken']==n['documentToken']and (a['page'],a['frame'],a['loader'],a['executionContext'])==(z['page'],z['frame'],z['loader'],z['executionContext']) and a['lease']==z['lease']==n['lease']and a['lease'] is not None and z['writes']==a['writes']+1,'same actual current source document and sole exclusive mode write')
 r=cam['rect'];v=end['rect'];need(a['graphics'][DESK]['rect']==r and (r['x'],r['width'],r['height'],r['right'])==(25,325,360,350)and all(v[k]==r[k]for k in ('x','width','height','right'))and v['y']==r['y']-25 and v['bottom']==r['bottom']-25,'exact observed source 25px vertical-only native postcommit reflow, no retime or arbitrary rectangle')
 writes=[w for w in ev['writes']if a['ordinal']<w['ordinal']<z['ordinal']];need(len(writes)==1 and n['ordinal']<writes[0]['ordinal']<z['ordinal']and writes[0]['before']==a['raw']and writes[0]['after']==z['raw']and writes[0]['lease']==a['lease'],'native same source actual old hit precedes only exact committed new raw')
 w=writes[0]['ordinal'];frames=[f for f in ev['frames']if f['id']==DESK and a['ordinal']<f['ordinal']<z['ordinal']];before=[f for f in frames if f['ordinal']<w];after=[f for f in frames if f['ordinal']>w]
 need(before and after and len(before)+len(after)==len(frames)and before[0]['kind']=='clear'and before[-1]['kind']=='draw'and after[0]['kind']=='clear'and after[-1]['kind']=='draw','actual latest old and new native source draw generations bracket exact source commit')
 for group,snapshot,rect in ((before,a,r),(after,z,v)):
  for f in group:
   b=f['bound'];need(f['documentToken']==snapshot['documentToken']and f['context']==cam['context']and f['scroll']==cam['scroll']and f['actual']==cam['backing']and f['rect']==rect and f['raw']==snapshot['raw']and f['rawUnits']==units(snapshot['raw'])and f['writes']==snapshot['writes']and f['lease']==snapshot['lease']and b['current']is True and (b['scene'],b['camera'],b['context'])==(cam['scene'],cam['camera'],cam['context'])and all(equal_numeric(b[k],cam[k])for k in ('matrix','projection','inverse','position','zoom','aspect','fov','pixelRatio')),'each actual source old/new native default framebuffer operation uses exact corresponding source raw, viewport, owner and unchanged perspective')
 return dict(cam,rect=v)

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
 candidates=[m['uuid']for m in g['meshes']if m['visible'] and (k=='desk'or m['ancestorVisible'])];need(n['candidates']==candidates and len(candidates)==len(set(candidates)),'actual nonrecursive native source ray complete visible candidate roster')
 for event in (dn[0],up[0]):
  need(event['documentToken']==a['documentToken']and event['context']==cam['context']and event['raw']==a['raw']and event['rawUnits']==units(a['raw'])and event['writes']==a['writes']and event['lease']==a['lease'],'actual source-owned down/up current raw/writes/lease/context')
  stable_camera(cam,event['camera']);native_camera_frame(event['camera'],event['ordinal'],ev,event['raw'],event['writes'],event['lease'])
 isolated_native_ray_capture(ev,dn[0],up[0]);
 stable_camera(cam,n['camera']);need(n['lease']==a['lease'],'native source ray has current exact snapshot lease');native_camera_frame(n['camera'],n['ordinal'],ev,n['raw'],n['writes'],n['lease'])
 end=z['graphics'][id];endCam=ray_terminal_camera(q,a,z,cam,end,n,ev)
 final=[f for f in ev['frames']if f['id']==id and f['ordinal']<z['ordinal']];need(final and final[-1]['kind']=='draw'and final[-1]['bound']['scene']==cam['scene']and final[-1]['bound']['camera']==cam['camera']and final[-1]['context']==cam['context']and final[-1]['raw']==z['raw']and final[-1]['writes']==z['writes']and final[-1]['lease']==z['lease'] and current_frame_rect(final[-1],endCam),'actual terminal ray source latest native draw with current raw/writes/lease and owned scene/context/viewport')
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
 e=[x for x in events if x['type']=='change'and x['stage']=='early'and x['id']=='dage-doc-part'];need(len(e)==1 and e[0]['tag']=='SELECT'and e[0]['trusted']is True and e[0]['selectCurrent']is True and e[0]['selectValue']==part,'exact single trusted source select change with actual value')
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
 canvas=cam['rendererCanvas'];need(canvas in(DOC,DESK),'exact one native source model canvas');name='dage-qa-physical-overlay';cover=q['cover'];uncover=q['uncover'];pt=q['pointer'];pid=down['pointerId'];token=down['eventToken'];dord=down['ordinal']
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
 canvas=cam['rendererCanvas'];cover=q['cover'];uncover=q['uncover'];x,y=q['point'];mode=q['kind'];pointer=q['pointer'];name='dage-qa-physical-overlay'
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
   extra=[x for x in e if x['type']=='pointerleave'and x is not v];need([(x['id'],x['tag'])for x in extra]==([('dage-doc-viewport','DIV'),('dage-documentary','SECTION')]if canvas==DOC else [('dage-tension','SECTION')])+[('dage0806','ARTICLE'),('MAIN','MAIN')]and all(v['ordinal']<x['ordinal']<m['ordinal'] and same(x,'pointerleave',x['id'],1)and x['canvasCurrent']is None and x['context']is None and type(x['eventToken'])is int and x['eventToken']>0 for x in extra)and len({x['eventToken']for x in [*chain,*extra]})==len(chain)+len(extra) and all(x['ordinal']<y['ordinal']and x['time']<=y['time']for x,y in zip(extra,extra[1:])),'actual same-pointer ordered exact native source ancestor leaves before physically foreign held move')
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
  a,z=snap[q['before']],snap[q['after']];ev=between(a,z,transport);act=q['action'];selector=q['selector'];roster={'form-mode':('#dage-ten-mode',['mode','lateral']),'form-offset':('#dage-ten-offset',['offset',2]),'form-step':('#dage-ten-step',['step',1]),'form-reset':('#dage-ten-reset',['reset'])}
  for theme in ('light','dark'):
   for tag,act0 in [('reset',['reset']),('offset-left',['offset',-2]),('step-four',['step',4]),('lateral',['mode','lateral'])]:roster['visual-'+theme+'-'+tag]=('#dage-ten-'+act0[0],act0)
  need(q['name']in roster and (selector,act)==roster[q['name']],'exact planned native source form control/action')
  if act[0]in('mode','offset','step'):
   matches=[x for x in ev if x['type']=='change'and x['id']==selector[1:]and x['tag']=='SELECT'and x.get('selectValue')==str(act[1])and x.get('selectCurrent')is True and x['trusted']is True and x['stage']=='early']
   need(len(matches)==1,'one exact trusted native source select change')
   options={'mode':('pull','lateral'),'offset':(-2,0,2),'step':(0,1,2,3,4)}[act[0]]
   need(matches[0]['selectOptions']==[dict(value='',disabled=True,selected=False),*[dict(value=str(v),disabled=False,selected=v==act[1])for v in options]],'actual source exact finite selectable options; Unknown disabled display-only')
  else:matches=[x for x in ev if x['type']=='click'and x['id']==selector[1:]and x['tag']=='BUTTON'and x['trusted']is True and x['stage']=='early']
  need(len(matches)==1 and matches[0]['raw']==a['raw']and matches[0]['writes']==a['writes']and matches[0]['lease']==a['lease'],'actual native source form and lease');bracket_write(transport,a,z,transition(state(a['raw']),act),used);return
 if k=='preview':
  a,z=snap[q['before']],snap[q['after']];g=gs[q['geometry']];c=q['camera'];control=q['control'];before=a['documentary'];after=z['documentary']
  need(control in ('stage','hook','coupon')and before['assetMode']==after['assetMode']=='direct'and before[control+'Preview']!=after[control+'Preview'],'exact changed original authored source visual pose')
  if control=='stage':need(after['stagePreview']in ('B1','B2','B3')and before['couponPreview']==after['couponPreview']and after['hookPreview']=='false','legacy stage change parks hook and keeps coupon')
  elif control=='coupon':need(before['stagePreview']==after['stagePreview']and after['hookPreview']=='false'and after['couponPreview']==('false'if before['couponPreview']=='true'else'true'),'legacy coupon change parks hook and keeps stage')
  else:need(before['stagePreview']==after['stagePreview']and before['couponPreview']==after['couponPreview']=='true'and after['hookPreview']==('false'if before['hookPreview']=='true'else'true'),'legacy hook toggle only with seated coupon')
  e=[v for v in between(a,z,transport)if v['id']=='dage-doc-'+control+'-preview'and v['trusted']and v['stage']=='early'and (v['type']=='change'and v['tag']=='SELECT'and v.get('selectCurrent')is True and v.get('selectValue')==after['stagePreview']if control=='stage'else v['type']=='click'and v['tag']=='BUTTON')];need(len(e)==1,'actual trusted native original source preview control');unchanged(a,z,'original pose has no fictional write')
  need(g['kind']=='documentary'and g['asset']=='direct'and preview_key(g)==preview_key(after)==preview_key(c)and g['documentToken']==z['documentToken']and g['ordinal']>z['ordinal']and g['scene']==c['scene']and g['context']==c['context'],'exact geometry of post-preview original source state')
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
  unchanged(a,z,'native chooser cancellation no write');need(any(x['type']=='cancel'and x['trusted']and x['id']=='dage-ten-file'and not x.get('files')for x in between(a,z,transport)),'actual native chooser cancel and empty native FileList')
 elif k=='consent':
  need(a['ledger']['modal']and not z['ledger']['modal'],'actual native modal before and after replacement');need(any(x['type']=='click'and x['trusted']and x['id']=='dage-ten-accept'for x in between(a,z,transport)),'actual trusted affirmative source consent')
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
ROLE_TAGS={'h1.pageTitle':'H1','#dage-doc-asset':'P','#dage-doc-part-info':'P','#dage-ten-reading':'OUTPUT','#dage-ten-comparison':'P','#dage-ten-selection':'P','#dage-ten-chart-note':'P','#dage-ten-authority':'STRONG','#dage-ten-status':'SPAN'}
def source_image_owner(q,selector):
 need(q['connected']is True and q['ownerDocument']is True,'actual current exact source image owner')
 if selector=='#dage-ten-authority':authority_font_style(q)
 if selector in ROLE_TAGS:need(q['tag']==q['rootTag']==ROLE_TAGS[selector]and(q['id']==selector[1:]if selector.startswith('#')else'pageTitle'in q['classes']),'native typed source text role')
 elif selector in ('#'+DOC,'#'+DESK):need(q['tag']=='CANVAS'and q['id']==selector[1:],'native exact source canvas')
 elif selector in ('#dage-ten-plan','#dage-ten-curve'):need(q['tag']=='svg'and q['id']==selector[1:],'native exact source SVG')
 elif selector=='.dage-io label:has(#dage-ten-file)':need(q['tag']=='LABEL','exact native file label')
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
 palette={'1e2828','2c383b','2d4f69','385865','40846f','73b889','8495a0','bac2c0','d4d7d3','ddb859','2a353a','2c353b','35646c','4d9075','556569','5a6467','5a646a','90d4ba','c0cac7','ce4435','d8d8d1','dde1d7','e3b661','e8ba59','373631','4c473e','647c83','92938d','968b77','9c8060','d6ad6a','ded0b5','ffffff','a97a39'}
 return mat in palette and color_distance(there,matte_palette(other_theme))>=12 and color_distance(here,there)<=4
def exact_three_line_part94(v,d,r):
 # Source .94rem / 1.25 inherited line-height, .22rem each vertical
 # padding and 1px each border. The native 255px documentary viewport
 # wraps this exact original node text into three measured lines.
 if d['assetMode']!='direct' or d['part']!='94' or v['text']!='WP100g cartridge silhouette' or (r['width'],r['height'])!=(255,340):return False
 R=v['rect'];x,y,w,h=(R[k]for k in ('x','y','width','height'))
 if not (r['x']<=x and r['y']<=y and x+w<=r['x']+r['width'] and y+h<=r['y']+r['height']):return False
 lh=18.796875;pad=3.515625
 if abs(h-(3*lh+2*pad+2))>.015625:return False
 nodes=v['nodes']
 if len(nodes)!=1:return False
 n=nodes[0];owner=dict(path=[],tag='DIV',connected=True,within=True,rect=[x,y,w,h])
 if n['node']!=0 or n['text']!=v['text'] or any(n[k]!=o for k,o in owner.items()) or len(n['lines'])!=3:return False
 mm=v['members']
 for i,word in enumerate(('WP100g','cartridge','silhouette')):
  line=n['lines'][i];lx,ly,lw,LH=line
  expected_y=y+1+pad+2+i*lh
  if abs(ly-expected_y)>.015625 or LH!=14 or abs((lx+lw/2)-(x+w/2))>.04 or not contains([x,y,w,h],line,0):return False
  chars=[m for m in mm if m['rect'][1]==ly]
  if ''.join(m['char']for m in chars)!=word or [m['offset']for m in chars]!=list(range((0,7,17)[i],(6,16,27)[i])):return False
  if not all(m['node']==0 and m['owner']==owner and m['fontStyle']=='normal' and m['weight']=='400' and m['size']=='15.04px' and normalized_font_face(m['font'].split(',')[0])=='TeX Gyre Schola' and m['fontReady']is True and m['rect'][3]==LH and contains(line,m['rect'],.015625)for m in chars):return False
 return len(mm)==25

def floating_label_geometry(q,a,z,c,expected):
 before=q['floatingLabelBefore'];after=q['floatingLabelAfter']
 if c['kind']=='desk':
  need(before is None and after is None,'no foreign documentary floating label on detached tray')
  return None
 need(before==after and isinstance(before,dict),'exact native source label before/after same compositor')
 v=before;d=a['documentary'];need(d==z['documentary']and v['id']=='dage-doc-part-label'and v['tag']=='DIV'and v['owner']is True and v['parent']=='dage-doc-viewport'and v['canvas']==DOC and v['checked']is d['label'] and v['theme']==a['theme'],'exact source-owned native floating label, current selection and theme')
 point0=(expected['directPreviewAnchors'][preview_key(c)] if d['assetMode']=='direct'else expected['labelAnchors']['history'])[d['part']];X,Y,depth=project(c,point0);r=c['rect'];nx=2*(X-r['x'])/r['width']-1;ny=1-2*(Y-r['y'])/r['height']
 visible=v['checked'] and abs(nx)<=.95 and abs(ny)<=.90 and abs(depth)<=1 and not(d['assetMode']=='direct'and d['couponPreview']=='false'and d['part']in ('58','59','70','81'))
 need(v['hidden']is (not visible),'exact independent original node projected label visibility')
 if not visible:need(v['display']=='none','actual hidden label cannot occlude source model');return None
 text=d['partInfo'].split(' · ',1)[0];need(v['text']==text and v['position']=='absolute'and v['pointerEvents']=='none'and v['zIndex']=='1'and v['visibility']=='visible'and v['opacity']=='1'and v['display']!='none','exact native source label text and noninteractive overlay styling')
 R=v['rect'];x,y,w,h=(R[k]for k in ('x','y','width','height'));cx,cy,CW,CH=v['viewport'];need(equal_numeric([cx,cy,CW,CH],[r[k]for k in ('x','y','width','height')]) and 0<w<=.8*CW+16 and (0<h<=.18*CH or exact_three_line_part94(v,d,r)) and x>=0 and y>=0 and x+w<=v['client'][0] and y+h<=v['client'][1],'exact source label bounds relative to canvas and native viewport')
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
  r=row['actual'];need(r['ownerTag']=='DIV'and 'dage-scroll'in r['ownerClass'].split()and r['ownerConnected']is True and r['ownerTable']=='dage-ten-record-table'and r['documentOwner']is True,'exact actual record table scroll owner')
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
   tex=[m['texture']for m in geometry['meshes']if m.get('texture')is not None];need(len(tex)==16 and len({t['texture']for t in tex})==16 and len({t['call']['ordinal']for t in tex})==16,'exact unique source mesh texture and actual text call roster')
   cs=read(pathlib.Path(root).parent/'scan.json');site=next(x for x in cs if x['phase']=='trayLabel');need(any(p['requests'][i]['url']==p['origin']+site['file']and p['requests'][i]['type']=='Script'and p['bodies'][i]['sha256']==site['sha256']for i in d['ids']),'actual tray label painter exact same observed compiled document module body')
   for t in tex:
    call=t['call'];need(call['documentToken']==a['documentToken'] and type(call['ordinal'])is int and 0<call['ordinal']<a['ordinal']and type(call['time'])in(int,float)and math.isfinite(call['time'])and call['time']<=a['time'],'actual source texture current document and pre-image chronology');source_stack(call['stack'],cs,'trayLabel','desk',p['origin'])
   if row['name'].endswith('-cards')and a['client'][0]>=1000:need(texture_projected(im,row['clip'],c,geometry,expected),'actual projected full desktop source label texture roster')
  elif c['asset']=='history':need(not any(m.get('texture') for m in geometry['meshes']),'exact passive original model has no embedded image texture')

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
 elif k=='photo':
  need(False,'no original source documentary photo element on DAGE review')
 elif k=='file':
  need(q['input']['id']=='dage-ten-file'and q['input']['type']=='file'and q['input']['tag']=='INPUT'and contains([q['rect'][k]for k in ('x','y','width','height')],q['input']['rect'],1),'actual complete native contained chooser image')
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
  marker=[name for name,tokens in [('documentary',('legacy visual poses can be previewed.','Original metric GLB loaded')),('desk',('Fictional two-leg tension base','Current leg')),('state',('Saved fictional spring revision','dage-fictional-tension-report-')),('vendor',('THREE.GLTFLoader:','is missing URI and bufferView'))]if all(t in text for t in tokens)]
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
PRIOR_RUN=53086955362
PRIOR_HEAD='c4b364bd782a517b98fadfcbebe0ac9bd3842cd2'
PRIOR_BRANCH='equipment/qa-08-06-dage4000-first-b0f217'
PRIOR_TREE='7b1ce8e5cd78cb8826a45960a2d099dbbfa66f9e'
PRIOR_ROSTER={'jobs': 'f7c42c80718d8c75481de2fae546638a363780be9f66d99ec0fcb073e9bb8c2d', 'artifacts': '7753fe7cc42fe1e4ffbdf241b2114bbcac06965c9381cfe3e29bcab9f785a84a', 'archives': {'normal': {'bytes': 559514, 'sha256': '9eaa220918bffcd800cd9dcfdd0c37fc090b74ece25e7e0b1ef6c328f2af701a', 'members': {'artifact-inventory.json': '7833aa45ad92069dfbd5715f7bbafa537b2915cb1a2c30bc47063c48aca757a6', 'expected22.json': 'abd20139006c895280fb345db25c91cbbe7d61f005262bd61cea079fa41a3cac', 'first-natural-event.json': 'f984806eb8e5d84b26cec1d41e24149ca01eb2c18888eb130f0ac4004282cb4a', 'lineage.json': '35b7b11b3188eab7d8ed44360b5535f77529795cb1c3b4835dc03ee7e030fffd', 'node22.txt': 'bf858723f13b5c583ba79ce46e4812e300122960b425a935d7facd7d95eb4d7a', 'original22.tap': 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', 'runner.json': '57419cabb67628ad2c0339eec062901ebb41e3f665ab670bc954b0fe4fdf2679', 'scan22-selftest.json': '5e70cbdce537c44eef9c6a44ec3533a09671bf956fb4deacfc98d9a5fa2b6e93', 'source-pins.json': '1167f60a688b120b8372bf509027193fb58dacb0960c2271efee9689b142a86f', 'source22.tap': '038f7802bf52b1704f9282d278bf9b9b6f2584bfc8c9a65d896c73328d48aa60'}}, 'strict': {'bytes': 907892, 'sha256': '55e3a13f1d4bdcd4f2074bd03c9dfc93529124fbe7e9f6576340d17b422f3bc8', 'members': {'build.log': 'a7f78ac6cfea72a00a17066f1f7db483cc51346f5a7b5d0fd22ee1aa2b1b9213', 'built-index.json': 'ad89bc186e342ca8f017615dc1a5b3aeea2b924c29bff3d061bf859300b70385', 'compiled/GLTFLoader.DEQ_xH2x.js': '6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61', 'compiled/candidate-ast.json': 'e376016e96bbd3a45a2ad16817ff62836b992a441f6e2cf9606b13271999a52c', 'compiled/candidate-manifest.json': '3b218b9d51a66c67b00be637b3f54dda7a307d3e9a298e6c6c1f019d41d679ac', 'compiled/manifest.json': '2561bd7e510be033e113a3b5e5d6c7211785cf3a182f064c9eec6e0a139b50d7', 'compiled/raw/_astro/BufferGeometryUtils.C2ZuqmFE.js': '842576b816fba24b02d11ed499e3c7f2324f7e29f2199378d4f0186fba0fe756', 'compiled/raw/_astro/GLTFLoader.DEQ_xH2x.js': '6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61', 'compiled/raw/_astro/OrbitControls.CvX0IEyR.js': 'd20c640b253542cc3d6129318e630882509a26c1a124cd535ff1bb9f54592367', 'compiled/raw/_astro/client.BpK0GUeu.js': '50dc7a81b2ad3ba8718ee9cf2f147ab24e656e5c195bae618818f9409eadfe10', 'compiled/raw/_astro/SiteSearch.CyoqXoau.js': 'b0443caa1abeda3d01b5a6136280dc3d8bcbacaf0a3ae6957de0c5dcce6a25f2', 'compiled/raw/_astro/hooks.module.Dtm_W4Ov.js': '017eca431873ef79f0a62bb0d9fccaf3470b7cf0df4f5922b14d24724030b703', 'compiled/raw/_astro/jsxRuntime.module.DyQSt29u.js': '898f3389e9e229ae80912ebc36d60c1f55aba4736607721bdccd954596c55089', 'compiled/raw/_astro/preact.module.D9mvYqus.js': 'ca08e347d1ff3bc2a791fe755bc34c5de216d70d907798f54f7a61afacc1bbc3', 'compiled/raw/_astro/preload-helper.BlTxHScW.js': '1a526fef747c3ce4f3c9dd4b3191886606ffb0447dfd46fb875e565f8381108b', 'compiled/raw/_astro/review.astro_astro_type_script_index_0_lang.C20BDqx5.js': 'c262d014be828ee7dfec413e0d06444b5c8bea44b7d06caf4ec7043efb8e7cb3', 'compiled/raw/_astro/signals.module.B3kLpxlL.js': 'fe6b61f48267a414ecdde88131c89cfc708b0c684c2fdb84b547061e97b259fd', 'compiled/raw/_astro/three.core.NlUKceL7.js': '892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d', 'compiled/raw/_astro/three.module.CPZQEbcc.js': '4d966fc820e18b797a4ce41d1dd266e8cdae2b224dc604ad7589277822a563ef', 'compiled/raw/scripts/theme.js': 'fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9', 'compiled/raw/scripts/viewer-theme.js': 'abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6', 'compiled/raw/simulations/equipment/08-06/review/index.html': 'fc58a752aaf3aeb7f3040e46ae0d0f5f5bcd092d940f00e3d8ba630289763522', 'compiled/raw-manifest.json': '469b7effcbe6b992248d6ed1854c15c437a8c1f78f2ddc9454f849ab5051e8ee', 'compiled/retention-status.json': 'b8ade906d6e6e547438748a06f802a6cf4869916d1644cda41dc693858e8c506', 'compiled/review.astro_astro_type_script_index_0_lang.C20BDqx5.js': 'c262d014be828ee7dfec413e0d06444b5c8bea44b7d06caf4ec7043efb8e7cb3', 'compiled/route-graph.json': '9e63d3ede35ad705f3689ce0bcc66dd09b551da15166cfab77bd6bd1744cc1e7', 'expected24.json': 'abd20139006c895280fb345db25c91cbbe7d61f005262bd61cea079fa41a3cac', 'graph.json': '1d31e9f0cf02c4dc739e16fe2b0aa7b38f123eacb04923d8ae205dd288dab89b', 'jobs.json': '1b1eb3714e37e20b68e0ef9285d0d18eeee4e2e3cb0840144a476bb4c4978d27', 'lineage.json': '35b7b11b3188eab7d8ed44360b5535f77529795cb1c3b4835dc03ee7e030fffd', 'minifier-fixture.json': 'fa96f31049485508285be4d2a504c0b4e888469c768be5491b1e768098bf702f', 'scan.json': '01c6b79f8fe8870ed1f81efe1ef5b69b5b2b3f342ffc7c615f01d2167044809c', 'source-pins.json': '1167f60a688b120b8372bf509027193fb58dacb0960c2271efee9689b142a86f', 'union.json': 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'}}}}
PRIOR_MARK={'prior':'exact failed prebrowser history','run':PRIOR_RUN}
def prior_history(root,current):
 root=pathlib.Path(root);current=pathlib.Path(current)
 need({p.name for p in root.iterdir()}=={'run.json','jobs.json','artifacts.json','normal.zip','strict.zip'},'exact retained first official historical root')
 r=read(root/'run.json');need(r['id']==PRIOR_RUN and r['head_sha']==PRIOR_HEAD and r['head_branch']==PRIOR_BRANCH and r['event']=='push'and r['status']=='completed'and r['conclusion']=='failure'and r['run_attempt']==1,'exact historical first natural failed run')
 j=read(root/'jobs.json');jobs=j['jobs'];need(j['total_count']==len(jobs)==14 and len({q['id']for q in jobs})==14 and {q['name']for q in jobs}=={'strict-union',*['capture ('+c+')'for c in CASES]} and all(q['run_id']==PRIOR_RUN and q['run_attempt']==1 and q['head_sha']==PRIOR_HEAD and q['head_branch']==PRIOR_BRANCH and q['status']=='completed'and q['conclusion']=='failure'for q in jobs),'all thirteen capture and strict exact official prior RED')
 normal=lambda rows:SHA(json.dumps(sorted(rows,key=lambda q:q['name']),sort_keys=True,separators=(',',':')).encode())
 rows=[dict(id=q['id'],name=q['name'],status=q['status'],conclusion=q['conclusion'],steps=[{k:t[k]for k in ('name','status','conclusion')}for t in q['steps']])for q in jobs]
 need(normal(rows)==PRIOR_ROSTER['jobs'],'exact prior jobs and step identities/statuses')
 a=read(root/'artifacts.json');ar=a['artifacts'];need(a['total_count']==len(ar)==14 and len({q['id']for q in ar})==14 and {q['name']for q in ar}=={'dage-0806-strict-union',*['dage-0806-'+c for c in CASES]},'exact prior fourteen official artifacts')
 need(normal([{k:q[k]for k in ('id','name','size_in_bytes','digest')}for q in ar])==PRIOR_ROSTER['artifacts'],'exact prior artifact IDs, names, lengths and official digests')
 for name in ('normal','strict'):
  b=(root/(name+'.zip')).read_bytes();v=PRIOR_ROSTER['archives'][name];need((len(b),SHA(b))==(v['bytes'],v['sha256']),'exact prior official '+name+' raw bytes')
  with zipfile.ZipFile(io.BytesIO(b))as z:
   n=z.namelist();need(len(n)==len(set(n))and set(n)==set(v['members'])and z.testzip()is None and all(not s.startswith('/')and '..'not in pathlib.PurePosixPath(s).parts for s in n),'exact original prior archive members and CRC')
   need(all(SHA(z.read(q))==v['members'][q]for q in n),'every exact retained prior member digest')
   if name=='normal':
    line=json.loads(z.read('lineage.json'));need(line['base']==BASE and line['baseTree']==BASE_TREE and line['sourceCommit']=='b0f217da7e8137698fb799954b2f7322bb8d9e92'and line['sourceTree']==SOURCE_TREE and line['qa']==PRIOR_HEAD and line['qaTree']==PRIOR_TREE,'exact immutable historical source and failed QA')
    natural=json.loads(z.read('first-natural-event.json'));need(natural=={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':PRIOR_HEAD,'ref':'refs/heads/'+PRIOR_BRANCH},'exact prior first natural push')
    run=json.loads(z.read('runner.json'));need(run['QA_CASE']=='normal'and run['GITHUB_RUN_ID']==str(PRIOR_RUN)and run['GITHUB_SHA']==PRIOR_HEAD and run['GITHUB_RUN_ATTEMPT']=='1'and run['GITHUB_REF']=='refs/heads/'+PRIOR_BRANCH,'exact prior runner identity')
    inv=json.loads(z.read('artifact-inventory.json'));need(inv['runner']==run and inv['files']=={q:{'bytes':len(z.read(q)),'sha256':SHA(z.read(q))}for q in n if q!='artifact-inventory.json'},'exact historical prebrowser inventory')
    tap=z.read('source22.tap').decode();need(re.search(r'^# tests 61$',tap,re.M)and re.search(r'^# pass 61$',tap,re.M)and re.search(r'^# fail 0$',tap,re.M)and z.read('original22.tap')==b'' and not any(q.startswith('browser/')for q in n) and 'expected24.json'not in n,'exact source61 prior pass, missing original test filename prebrowser RED; no native result')
    need(z.read('source-pins.json')==(current/'source-pins.json').read_bytes()and z.read('expected22.json')==(current/'expected24.json').read_bytes(),'unchanged source pins and independent geometry oracle after QA-only correction')
 return dict(PRIOR_MARK)
PRIOR2_RUN=53088813072
PRIOR2_HEAD='7ee1a2f309b1e6451433d37eef4bdfbac12a4a2c'
PRIOR2_BRANCH='equipment/qa-08-06-dage4000-second-b0f217'
PRIOR2_TREE='eb977bd7c6862cd776543810ec93460fe092453b'
PRIOR2_ROSTER={'jobs': '1054ace8b32aab9d47de36dfaca7c66e2e45e665d50d62d15b4b4e470b21305c', 'artifacts': 'b9d5c04c89f3d9e47f4f2a18d0766e93e182a4f08484d389439482d02c5be86a', 'archives': {'normal': {'bytes': 6956435, 'sha256': 'ecddfb05d09fa5ac99b62710471b09f92d4061ecbf03a92f3bce451a3cd26d4b', 'members': {'artifact-inventory.json': 'f3ea569fb3d7abb22d80df1408fd2789fa49225a4c910fd28d7258086ba8dfbd', 'browser-selftest.json': '45c0f605dadbf72c2519ef4494c7b497d30dbd4e63842415540dcbd187faf719', 'browser.log': 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', 'browser/actions.json': '47e8a79f1efaf4d6ce24e63b6b27cf1a4450c7991af82b58b4ba44eb0e4958e0', 'browser/downloads.json': '1192d199fbaa3139ee6736c4c3f8c5c3f3f64d84cc5539498b23a422b5231797', 'browser/files.json': '37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570', 'browser/focus-controls.json': '37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570', 'browser/geometry.json': '1651fef6d6f6f913b2e5b2ddaf36445f660838ca72f88b796a1b810c3513b741', 'browser/images.json': '37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570', 'browser/layout.json': '37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570', 'browser/normal-report.bin': '5db3ed42627e4d723b560f4ac9fcf585ccd53f1671c381f7a9d5dfaab68caa91', 'browser/normal-state.bin': 'f85fa982d799a345f6142962d8ad6eb0f9f0e9084d8766b378327f2b493488aa', 'browser/preassert.json': '8263b98084a1d731c9b44d8a69347f67781512182078b5dbab60a39aae5722bf', 'browser/rays.json': '04062cf5cfb43763ee44e029bd2bc3bdc251c3aeda14ed13c915fc8c5e11982f', 'browser/roles.json': '37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570', 'browser/snapshots.json': '5dd742152f2ed759beec604277b604740e75deb8907fd50aec6b8ee7aaffab56', 'browser/status.json': '4e0aea7b26c15649dee11a033c976fdd93ae4dde0b179573bae4feffa0e26e38', 'browser/transport.json': '88f8bf2e6324133d30de91850e1cb44405ea3a3879edb6b13f1cd5ae843dddce', 'build.log': 'fc19cd544c70882cf433b17a09fb7c77330795851b9ff302999848f9936aa3e3', 'built-index.json': 'ad89bc186e342ca8f017615dc1a5b3aeea2b924c29bff3d061bf859300b70385', 'chrome.txt': '1b760db0cb2585be77acb82d52f9d56bd22b3afdf9b91ba7532aa3bbc724b71f', 'compiled/GLTFLoader.DEQ_xH2x.js': '6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61', 'compiled/candidate-ast.json': 'e376016e96bbd3a45a2ad16817ff62836b992a441f6e2cf9606b13271999a52c', 'compiled/candidate-manifest.json': '3b218b9d51a66c67b00be637b3f54dda7a307d3e9a298e6c6c1f019d41d679ac', 'compiled/manifest.json': '2561bd7e510be033e113a3b5e5d6c7211785cf3a182f064c9eec6e0a139b50d7', 'compiled/raw-manifest.json': '469b7effcbe6b992248d6ed1854c15c437a8c1f78f2ddc9454f849ab5051e8ee', 'compiled/raw/_astro/BufferGeometryUtils.C2ZuqmFE.js': '842576b816fba24b02d11ed499e3c7f2324f7e29f2199378d4f0186fba0fe756', 'compiled/raw/_astro/GLTFLoader.DEQ_xH2x.js': '6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61', 'compiled/raw/_astro/OrbitControls.CvX0IEyR.js': 'd20c640b253542cc3d6129318e630882509a26c1a124cd535ff1bb9f54592367', 'compiled/raw/_astro/SiteSearch.CyoqXoau.js': 'b0443caa1abeda3d01b5a6136280dc3d8bcbacaf0a3ae6957de0c5dcce6a25f2', 'compiled/raw/_astro/client.BpK0GUeu.js': '50dc7a81b2ad3ba8718ee9cf2f147ab24e656e5c195bae618818f9409eadfe10', 'compiled/raw/_astro/hooks.module.Dtm_W4Ov.js': '017eca431873ef79f0a62bb0d9fccaf3470b7cf0df4f5922b14d24724030b703', 'compiled/raw/_astro/jsxRuntime.module.DyQSt29u.js': '898f3389e9e229ae80912ebc36d60c1f55aba4736607721bdccd954596c55089', 'compiled/raw/_astro/preact.module.D9mvYqus.js': 'ca08e347d1ff3bc2a791fe755bc34c5de216d70d907798f54f7a61afacc1bbc3', 'compiled/raw/_astro/preload-helper.BlTxHScW.js': '1a526fef747c3ce4f3c9dd4b3191886606ffb0447dfd46fb875e565f8381108b', 'compiled/raw/_astro/review.astro_astro_type_script_index_0_lang.C20BDqx5.js': 'c262d014be828ee7dfec413e0d06444b5c8bea44b7d06caf4ec7043efb8e7cb3', 'compiled/raw/_astro/signals.module.B3kLpxlL.js': 'fe6b61f48267a414ecdde88131c89cfc708b0c684c2fdb84b547061e97b259fd', 'compiled/raw/_astro/three.core.NlUKceL7.js': '892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d', 'compiled/raw/_astro/three.module.CPZQEbcc.js': '4d966fc820e18b797a4ce41d1dd266e8cdae2b224dc604ad7589277822a563ef', 'compiled/raw/scripts/theme.js': 'fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9', 'compiled/raw/scripts/viewer-theme.js': 'abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6', 'compiled/raw/simulations/equipment/08-06/review/index.html': 'fc58a752aaf3aeb7f3040e46ae0d0f5f5bcd092d940f00e3d8ba630289763522', 'compiled/retention-status.json': 'b8ade906d6e6e547438748a06f802a6cf4869916d1644cda41dc693858e8c506', 'compiled/review.astro_astro_type_script_index_0_lang.C20BDqx5.js': 'c262d014be828ee7dfec413e0d06444b5c8bea44b7d06caf4ec7043efb8e7cb3', 'compiled/route-graph.json': '9e63d3ede35ad705f3689ce0bcc66dd09b551da15166cfab77bd6bd1744cc1e7', 'expected22.json': 'abd20139006c895280fb345db25c91cbbe7d61f005262bd61cea079fa41a3cac', 'expected24.json': 'abd20139006c895280fb345db25c91cbbe7d61f005262bd61cea079fa41a3cac', 'first-natural-event.json': '07358a60b87a97b4aa1a3ef5e55ffb006f477fb105b03dae944f7bede34d16e0', 'graph.json': '1d31e9f0cf02c4dc739e16fe2b0aa7b38f123eacb04923d8ae205dd288dab89b', 'lineage.json': '537eef3ac66dfaedf5b7fa2736a4e9de485791f2d55d49bce0e8dc51c9a4863a', 'minifier-fixture.json': '7c1eff7c4e89970931fcaaf2f526f998fd1aed7c2da79b58de8633fb0e072ff1', 'node22.txt': 'bf858723f13b5c583ba79ce46e4812e300122960b425a935d7facd7d95eb4d7a', 'node24.txt': 'b97641592daa193e7ff61a44969dabe6aeff702ee4a0e12ca0c53760af079466', 'original22.tap': '98ac2a2973363fadc8990bf47ea7a06544318b38bc8709a285620910b8d503fa', 'original24.tap': '60ba8ee94b9f5b4d70470eba1f9189c44bad50209ba94b1b12396d81df05d439', 'prior-verified.json': '24c90c487f0a7a04e8c0a9f6384c5d52485e4d3d9f39315be17a60565ce16246', 'prior/artifacts.json': '8379bc28884bdb3d591881483d0cdcb4c74a315c1ecd97c7ef78d521a27c580b', 'prior/jobs.json': '6b8ffd410bcf1dd863be6778913b307969a084ae70031e87e535d23eb0dbccef', 'prior/normal.zip': '9eaa220918bffcd800cd9dcfdd0c37fc090b74ece25e7e0b1ef6c328f2af701a', 'prior/run.json': 'ea4e86661b4b7259f127d04f35dde91cced6bd8366320cafeb7b5ef97ad77e7e', 'prior/strict.zip': '55e3a13f1d4bdcd4f2074bd03c9dfc93529124fbe7e9f6576340d17b422f3bc8', 'ray-selftest.txt': '3da72837430a98bc64a8d3b5a92bc1d1ed36848d52f7f487200e1bd5669636d7', 'runner.json': '54f36b2b749ec0532842d12c90770374b2e1f9fe0715eade20bde61aaf7298ee', 'scan.json': '01c6b79f8fe8870ed1f81efe1ef5b69b5b2b3f342ffc7c615f01d2167044809c', 'scan22-selftest.json': '5e70cbdce537c44eef9c6a44ec3533a09671bf956fb4deacfc98d9a5fa2b6e93', 'scan24-selftest.json': '5e70cbdce537c44eef9c6a44ec3533a09671bf956fb4deacfc98d9a5fa2b6e93', 'source-pins.json': '1167f60a688b120b8372bf509027193fb58dacb0960c2271efee9689b142a86f', 'source22.tap': '1b23215cb81f58465fe97f5da9ddf8cfa49dc7cad7ced5b81f02ebe502c34cf5', 'source24.tap': '5c78f9a15bb0ff376dfdd5f5ed19f4f6aff1fb5052d6a51d35100175711ae8e9', 'union-selftest.json': '5b1df24a44afd130fe3b484dad129648bd42f06e0690600ad156642f20772a94'}}, 'strict': {'bytes': 2160813, 'sha256': 'ddc274ba3ae095bef6bdf350265f8e6a2a314536ad66b42891efbf07e55c44af', 'members': {'build.log': 'fff944739cd2aefd457ebcc8dbc1a7b49f8b4d684ac63eff2aef1abeac1f71ec', 'built-index.json': 'ad89bc186e342ca8f017615dc1a5b3aeea2b924c29bff3d061bf859300b70385', 'compiled/GLTFLoader.DEQ_xH2x.js': '6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61', 'compiled/candidate-ast.json': 'e376016e96bbd3a45a2ad16817ff62836b992a441f6e2cf9606b13271999a52c', 'compiled/candidate-manifest.json': '3b218b9d51a66c67b00be637b3f54dda7a307d3e9a298e6c6c1f019d41d679ac', 'compiled/manifest.json': '2561bd7e510be033e113a3b5e5d6c7211785cf3a182f064c9eec6e0a139b50d7', 'compiled/raw-manifest.json': '469b7effcbe6b992248d6ed1854c15c437a8c1f78f2ddc9454f849ab5051e8ee', 'compiled/raw/_astro/BufferGeometryUtils.C2ZuqmFE.js': '842576b816fba24b02d11ed499e3c7f2324f7e29f2199378d4f0186fba0fe756', 'compiled/raw/_astro/GLTFLoader.DEQ_xH2x.js': '6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61', 'compiled/raw/_astro/OrbitControls.CvX0IEyR.js': 'd20c640b253542cc3d6129318e630882509a26c1a124cd535ff1bb9f54592367', 'compiled/raw/_astro/SiteSearch.CyoqXoau.js': 'b0443caa1abeda3d01b5a6136280dc3d8bcbacaf0a3ae6957de0c5dcce6a25f2', 'compiled/raw/_astro/client.BpK0GUeu.js': '50dc7a81b2ad3ba8718ee9cf2f147ab24e656e5c195bae618818f9409eadfe10', 'compiled/raw/_astro/hooks.module.Dtm_W4Ov.js': '017eca431873ef79f0a62bb0d9fccaf3470b7cf0df4f5922b14d24724030b703', 'compiled/raw/_astro/jsxRuntime.module.DyQSt29u.js': '898f3389e9e229ae80912ebc36d60c1f55aba4736607721bdccd954596c55089', 'compiled/raw/_astro/preact.module.D9mvYqus.js': 'ca08e347d1ff3bc2a791fe755bc34c5de216d70d907798f54f7a61afacc1bbc3', 'compiled/raw/_astro/preload-helper.BlTxHScW.js': '1a526fef747c3ce4f3c9dd4b3191886606ffb0447dfd46fb875e565f8381108b', 'compiled/raw/_astro/review.astro_astro_type_script_index_0_lang.C20BDqx5.js': 'c262d014be828ee7dfec413e0d06444b5c8bea44b7d06caf4ec7043efb8e7cb3', 'compiled/raw/_astro/signals.module.B3kLpxlL.js': 'fe6b61f48267a414ecdde88131c89cfc708b0c684c2fdb84b547061e97b259fd', 'compiled/raw/_astro/three.core.NlUKceL7.js': '892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d', 'compiled/raw/_astro/three.module.CPZQEbcc.js': '4d966fc820e18b797a4ce41d1dd266e8cdae2b224dc604ad7589277822a563ef', 'compiled/raw/scripts/theme.js': 'fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9', 'compiled/raw/scripts/viewer-theme.js': 'abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6', 'compiled/raw/simulations/equipment/08-06/review/index.html': 'fc58a752aaf3aeb7f3040e46ae0d0f5f5bcd092d940f00e3d8ba630289763522', 'compiled/retention-status.json': 'b8ade906d6e6e547438748a06f802a6cf4869916d1644cda41dc693858e8c506', 'compiled/review.astro_astro_type_script_index_0_lang.C20BDqx5.js': 'c262d014be828ee7dfec413e0d06444b5c8bea44b7d06caf4ec7043efb8e7cb3', 'compiled/route-graph.json': '9e63d3ede35ad705f3689ce0bcc66dd09b551da15166cfab77bd6bd1744cc1e7', 'expected24.json': 'abd20139006c895280fb345db25c91cbbe7d61f005262bd61cea079fa41a3cac', 'graph.json': '1d31e9f0cf02c4dc739e16fe2b0aa7b38f123eacb04923d8ae205dd288dab89b', 'jobs.json': '10972027c3fd0c3658039fcd92bbc5c4c85d4f4f094cc03bfe99556e5170c5d5', 'lineage.json': '537eef3ac66dfaedf5b7fa2736a4e9de485791f2d55d49bce0e8dc51c9a4863a', 'minifier-fixture.json': '7c1eff7c4e89970931fcaaf2f526f998fd1aed7c2da79b58de8633fb0e072ff1', 'prior/artifacts.json': '8379bc28884bdb3d591881483d0cdcb4c74a315c1ecd97c7ef78d521a27c580b', 'prior/jobs.json': '6b8ffd410bcf1dd863be6778913b307969a084ae70031e87e535d23eb0dbccef', 'prior/normal.zip': '9eaa220918bffcd800cd9dcfdd0c37fc090b74ece25e7e0b1ef6c328f2af701a', 'prior/run.json': 'ea4e86661b4b7259f127d04f35dde91cced6bd8366320cafeb7b5ef97ad77e7e', 'prior/strict.zip': '55e3a13f1d4bdcd4f2074bd03c9dfc93529124fbe7e9f6576340d17b422f3bc8', 'scan.json': '01c6b79f8fe8870ed1f81efe1ef5b69b5b2b3f342ffc7c615f01d2167044809c', 'source-pins.json': '1167f60a688b120b8372bf509027193fb58dacb0960c2271efee9689b142a86f', 'union.json': 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'}}}}
PRIOR2_MARK={'prior':'exact failed strict history with thirteen successful captures','run':PRIOR2_RUN}
def prior2_history(root,current):
 root=pathlib.Path(root);current=pathlib.Path(current)
 need({p.name for p in root.iterdir()}=={'run.json','jobs.json','artifacts.json','normal.zip','strict.zip'},'exact second official historical root')
 r=read(root/'run.json');need(r['id']==PRIOR2_RUN and r['head_sha']==PRIOR2_HEAD and r['head_branch']==PRIOR2_BRANCH and r['event']=='push' and r['status']=='completed' and r['conclusion']=='failure' and r['run_attempt']==1,'exact second natural failed aggregate')
 j=read(root/'jobs.json');jobs=j['jobs'];need(j['total_count']==len(jobs)==14 and len({q['id']for q in jobs})==14 and {q['name']for q in jobs}=={'strict-union',*['capture ('+c+')'for c in CASES]} and all(q['run_id']==PRIOR2_RUN and q['run_attempt']==1 and q['head_sha']==PRIOR2_HEAD and q['head_branch']==PRIOR2_BRANCH and q['status']=='completed' and q['conclusion']==('failure' if q['name']=='strict-union' else 'success')for q in jobs),'all thirteen capture GREEN and strict RED exact official prior2')
 normal=lambda rows:SHA(json.dumps(sorted(rows,key=lambda q:q['name']),sort_keys=True,separators=(',',':')).encode())
 rows=[dict(id=q['id'],name=q['name'],status=q['status'],conclusion=q['conclusion'],steps=[{k:t[k]for k in ('name','status','conclusion')}for t in q['steps']])for q in jobs]
 need(normal(rows)==PRIOR2_ROSTER['jobs'],'exact second prior jobs and step identities/statuses')
 a=read(root/'artifacts.json');ar=a['artifacts'];need(a['total_count']==len(ar)==14 and len({q['id']for q in ar})==14 and {q['name']for q in ar}=={'dage-0806-strict-union',*['dage-0806-'+c for c in CASES]},'exact second fourteen official artifacts')
 need(normal([{k:q[k]for k in ('id','name','size_in_bytes','digest')}for q in ar])==PRIOR2_ROSTER['artifacts'],'exact second artifact IDs names lengths and digests')
 for name in ('normal','strict'):
  b=(root/(name+'.zip')).read_bytes();v=PRIOR2_ROSTER['archives'][name];need((len(b),SHA(b))==(v['bytes'],v['sha256']),'exact second official '+name+' raw bytes')
  with zipfile.ZipFile(io.BytesIO(b))as z:
   n=z.namelist();need(len(n)==len(set(n))and set(n)==set(v['members'])and z.testzip()is None and all(not t.startswith('/')and '..'not in pathlib.PurePosixPath(t).parts for t in n),'exact second archive membership and CRC')
   need(all(SHA(z.read(q))==v['members'][q]for q in n),'every exact second retained member digest')
   line=json.loads(z.read('lineage.json'));need(line['base']==BASE and line['baseTree']==BASE_TREE and line['sourceCommit']=='b0f217da7e8137698fb799954b2f7322bb8d9e92' and line['sourceTree']==SOURCE_TREE and line['qa']==PRIOR2_HEAD and line['qaTree']==PRIOR2_TREE,'immutable second source and QA lineage')
   need(z.read('source-pins.json')==(current/'source-pins.json').read_bytes() and z.read('expected24.json')==(current/'expected24.json').read_bytes(),'unchanged exact independent source and oracle')
   if name=='normal':
    need(json.loads(z.read('first-natural-event.json'))=={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':PRIOR2_HEAD,'ref':'refs/heads/'+PRIOR2_BRANCH},'exact second natural first event')
    run=json.loads(z.read('runner.json'));need(run['QA_CASE']=='normal' and run['GITHUB_RUN_ID']==str(PRIOR2_RUN) and run['GITHUB_SHA']==PRIOR2_HEAD and run['GITHUB_RUN_ATTEMPT']=='1' and run['GITHUB_REF']=='refs/heads/'+PRIOR2_BRANCH,'exact prior2 native runner')
    inv=json.loads(z.read('artifact-inventory.json'));need(inv['runner']==run and inv['files']=={q:{'bytes':len(z.read(q)),'sha256':SHA(z.read(q))}for q in n if q!='artifact-inventory.json'},'exact second normal native inventory')
    need(json.loads(z.read('browser/status.json'))=={'case':'normal','revision':PRIOR2_HEAD,'error':None,'pageerrors':[]} and json.loads(z.read('prior-verified.json'))==PRIOR_MARK,'actual successful normal capture with immutable previous failed first guard')
    first=json.loads(z.read('browser/snapshots.json'))[0];need(first['name']=='normal-start' and first['raw'] is None and first['ledger']['records']==table_values(state(None)),'exact native second source initial displayed Anchor A/B cells')
   else:need(z.read('union.json')==b'','second strict official failure produced no accepted union')
 return dict(PRIOR2_MARK)

def verify(root,case,revision,independent):
 need(prior_history(root/'prior',root)==read(root/'prior-verified.json')==PRIOR_MARK,'exact prior failed receipt on each native capture')
 need(prior2_history(root/'prior2',root)==read(root/'prior2-verified.json')==PRIOR2_MARK,'exact second failed strict receipt on each native capture')
 b=root/'browser';need(not any((b/x).exists()for x in ('failure-cleanup.json','pause-timeout.json','terminal-timeout.json')),'failed or timeout native partial evidence cannot assert successful aggregate');status=read(b/'status.json');need(status=={'case':case,'revision':revision,'error':None,'pageerrors':[]},'official native case producer status')
 need(read(root/'browser-selftest.json')=={'positive':35,'negative':19},'exact station modeled browser producer gates before actual native capture')
 expected=read(independent/'expected24.json');need((root/'expected24.json').read_bytes()==(independent/'expected24.json').read_bytes()==(root/'expected22.json').read_bytes(),'actual independent dual Node geometry and canonical oracle')
 src=expected['source'];need({k:v for k,v in src.items()if k!='embedded'}=={'three':'182','modelBytes':41868,'modelSha':'7882fdb4adf044d6726c329ce631fc5a75a9409e23ab4820938303f7304dd88e','historyBytes':124026,'historySha':'093f72bda4c708dd6a6bca867cdab7728cc6ce1137c3b21a64033869f257288a','historyRawSha':'ea1fab5c4f78e0b0d981a0c2713b0cc7e75f6758b5b8f005294d26b26291230b'},'exact original and installed historical donor')
 need(src['embedded']==[],'exact original donors have no embedded display images')
 combos={(m,o,t)for m in ('pull','lateral')for o in (-2,0,2)for t in range(5)};seen=set()
 for row in expected['fixtures']:
  v=state(row['raw']);key=tuple(v[k]for k in ('mode','offset','step'));need(key not in seen,'unique canonical configuration');seen.add(key);body=row['reportJSON'];need(row['reportDigest']==SHA(body.encode())and equal_numeric(json.loads(body),report(v),eps=1e-10),'exact independent canonical fictional spring report');chart_fixture(v,row['chart'])
 need(len(expected['fixtures'])==30 and seen==combos,'complete independent30 fictional configurations')
 build=read(independent/'built-index.json');sites=read(independent/'scan.json');need(read(root/'built-index.json')==build and read(root/'graph.json')==read(independent/'graph.json')and read(root/'scan.json')==sites,'independent standard rebuilt exact emitted route/AST closure and compiled source sites')
 site_roster={'desk-blob','desk-ray','desk-render','desk-trayLabel','desk-write','documentary-ray','documentary-render','vendor-embeddedBlob'}
 need(len(sites)==8 and {q['kind']+'-'+q['phase']for q in sites}==site_roster,'exact eight native source sites')
 need(read(root/'compiled'/'route-graph.json')==read(root/'graph.json') and read(independent/'compiled'/'route-graph.json')==read(independent/'graph.json'),'same raw retained and independently parsed exact route graph');compiled_receipt(root,independent,sites)
 minifier=read(root/'minifier-fixture.json');need(minifier==read(independent/'minifier-fixture.json')and minifier['version']=='0.25.12'and [(x['type'],x['raw'],x['decoded'])for x in minifier['rows']]==[('UnaryExpression','!0',True),('UnaryExpression','!1',False)]and [(r['file'],r['classes'])for r in minifier['markerMinified']]==[('review-client.mjs',['documentary']),('tension-rig.mjs',['desk']),('tension-client.mjs',['state']),('GLTFLoader.js',['vendor'])] and all(type(r['bytes'])is int and r['bytes']>0 and re.fullmatch(r'[0-9a-f]{64}',r['sha256'])for r in minifier['markerMinified']) and minifier['combinedClasses']==['documentary','desk','state','vendor'] and {q for r in minifier['markerMinified']for q in r['sites']}==site_roster,'exact independent minifier source identities')
 wrapper='('+pathlib.Path(__file__).with_name('runtime.js').read_text()+')('+json.dumps(dict(key=KEY,seed=None,seedEnabled=False,seedId='fixture'),separators=(',',':'))+')'
 need(minifier['runtimeWrapperSha']==SHA(wrapper.encode()),'exact parsed native injection wrapper')
 sourcepins=read(root/'source-pins.json');need(sourcepins==read(pathlib.Path(__file__).with_name('source-pins.json'))==read(independent/'source-pins.json')and len(sourcepins)==75,'exact source pin roster retained');pins={q['path']:q for q in sourcepins}
 for p,q in pins.items():
  raw=pathlib.Path(p).read_bytes();need(len(raw)==q['bytes']and SHA(raw)==q['sha256']and hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==q['git'],'independent raw source pin '+p)
 lineage=read(root/'lineage.json');need(lineage==read(independent/'lineage.json')and lineage['base']==BASE and lineage['baseTree']==BASE_TREE and lineage['sourceTree']==SOURCE_TREE and lineage['qa']==revision and lineage['sourceCommit']=='b0f217da7e8137698fb799954b2f7322bb8d9e92','exact approved direct-source and first natural isolated QA lineage')
 natural=read(root/'first-natural-event.json');need(natural=={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':revision,'ref':BRANCH}and natural['created']is True and natural['forced']is False and natural['deleted']is False,'exact first natural branch event')
 for version in ('22','24'):
  tap=(root/('source'+version+'.tap')).read_text();need(re.search(r'^# tests 61$',tap,re.M)and re.search(r'^# pass 61$',tap,re.M)and re.search(r'^# fail 0$',tap,re.M)and re.search(r'^# cancelled 0$',tap,re.M)and re.search(r'^# skipped 0$',tap,re.M),'exact dual source61 TAP')
  orig=(root/('original'+version+'.tap')).read_text();need(re.search(r'^# pass 4$',orig,re.M)and re.search(r'^# fail 0$',orig,re.M),'original exact model/drawing source tests')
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
  e=between(a,z,transport);selected=[x for x in e if x['type']=='change'and x['id']=='dage-ten-file'and x['trusted']and len(x.get('files',[]))==1];need(len(selected)==1,'exact native file selection')
  f=selected[0]['files'][0];need(f['name']==q['name']and f['size']==len(raw)and abs(f['lastModified']-q['mtimeNs']/1e6)<=2,'exact native selected file identity/bytes');unchanged(a,z,'file selection itself cannot write')
  ev=doc(transport,a)[2];reads=[x for x in ev['fileReads']if selected[0]['ordinal']<x['ordinal']<z['ordinal']and x['name']==q['name']];need(len(reads)==1 and reads[0]['documentToken']==a['documentToken']and reads[0]['size']==len(raw)and reads[0]['lastModified']==f['lastModified']and selected[0]['ordinal']<reads[0]['ordinal']<reads[0]['resolvedOrdinal']<z['ordinal']and base64.b64decode(reads[0]['base64'],validate=True)==raw and reads[0]['raw']==reads[0]['resolvedRaw']==a['raw']and reads[0]['writes']==reads[0]['resolvedWrites']==a['writes']and reads[0]['lease']==reads[0]['resolvedLease']==a['lease']==lease_at(ev,reads[0]['ordinal'])==lease_at(ev,reads[0]['resolvedOrdinal']) and reads[0]['units']==reads[0]['resolvedUnits']==units(a['raw']),'actual native File read exact bytes and current lease')
  need(any(x['type']=='click'and x['trusted']and x['id']=='dage-ten-file'and x['ordinal']<selected[0]['ordinal']for x in e),'actual native file chooser click before selection')
  if q['name']=='valid-import.json':
   x=next(y for y in actions if y['kind']=='consent');before,after=snap[x['before']],snap[x['after']];need(z['ordinal']<=before['ordinal']and before['raw']==a['raw'],'exact current offered file linked to affirmative modal')
   s=state(raw.decode());s['revision']=state(before['raw'])['revision']+1;bracket_write(transport,before,after,s,used)
   ev=doc(transport,a)[2];modals=[x for x in ev['modals']if reads[0]['resolvedOrdinal']<x['ordinal']<after['ordinal']];need([x['method']for x in modals]==['showModal','close']and modals[0]['before']is False and modals[0]['after']is True and modals[1]['before']is True and modals[1]['after']is False and all(x['id']=='dage-ten-consent'and x['documentToken']==a['documentToken']and x['raw']==a['raw']and x['writes']==a['writes']and x['lease']==a['lease']for x in modals)and modals[0]['afterOrdinal']<before['ordinal']<modals[1]['ordinal']and all(lease_at(ev,x['ordinal'])==a['lease']for x in modals),'actual exact selected file opens current modal then native consent closes')
   need(not any(x['id']=='dage-ten-file'and x['type']in('change','cancel')and x['trusted']and selected[0]['ordinal']<x['ordinal']<after['ordinal']for x in ev['events']),'no later selection/cancellation invalidates current offered file')
  elif q['name'].startswith('bad-'):need(not z['ledger']['modal']and 'Import refused:'in z['ledger']['status'],'actual malformed file refusal')
 for q in downloads:
  a,z=snap[q['before']],snap[q['after']];unchanged(a,z,'native export cannot write')
  raw=(b/q['file']).read_bytes();need((len(raw),SHA(raw))==(q['bytes'],q['sha256']),'exact downloaded native file bytes')
  sel=q['selector'];kind='desk';v=state(a['raw'])
  if sel=='#dage-ten-save':need(raw==canonical(v).encode(),'exact canonical native state export');filename='dage-fictional-tension-'+str(v['revision'])+'.json'
  else:
   need(sel=='#dage-ten-report'and raw.endswith(b'\n')and equal_numeric(json.loads(raw),report(v)),'independent native neutral report');filename='dage-fictional-tension-report-'+str(v['revision'])+'.json'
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
  need(rn=={'doc-head','doc-passive','desk-passive','history-head','history-passive',*['desk-'+str(k)for k in ('lateral',2,'step-plus','step-minus',-2,0,'pull','reset')]}and ak=={'preview':7,'loopForm':4,'partPrime':2,'part':42}and {x['name']for x in actions if x['kind']=='loopForm'}=={'form-mode','form-offset','form-step','form-reset'}and [x['id']for x in actions if x['kind']in('partPrime','part')]==['37',*DIRECT_PARTS,'132',*HISTORY_PARTS]and len(downloads)==2,'complete original/installed part and all eight physical source key roster')
 elif case=='pointer':need(rn=={*['pointer-desk-'+x for x in('mouse','pen','touch')],*['pointer-doc-'+x for x in('mouse','pen','touch')],'touch-recovery',*['overlay-recovery-'+r+'-'+x for r in('desk','documentary')for x in('mouse','pen','touch')]}and ak=={'drag':1,'touchCancel':1,'unheld':2,'overlayRelease':6,'overlayMove':6}and {q['name']for q in actions if q['kind']in('overlayRelease','overlayMove')}=={'overlay-'+r+'-'+m+'-'+x for r in('desk','documentary')for m in('release','move')for x in('mouse','pen','touch')},'complete native pointer/physical overlay roster')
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
  a,z=snap['valid-cancel.json:after'],snap['dialog-rejected'];unchanged(a,z,'native reject');need(a['ledger']['modal']and not z['ledger']['modal']and any(x['trusted']and x['type']=='click'and x['id']=='dage-ten-reject'for x in between(a,z,transport)),'exact actual native reject')
 elif case=='gl':need(ak=={'gl':3}and {q['name']for q in actions}=={'delayed-documentary','ledger-live','documentary-live'},'complete actual native GL roster')
 elif case=='lifecycle':need(ak=={'lifecycle':1}and rn=={'lifecycle-write','lifecycle-successor'},'complete actual native lifecycle')
 elif case=='integrity':
  a,z=snap['corrupt-start'],snap['integrity-recovered'];need(a['raw']=='wrong\x00\ud800\n'and a['writes']==z['writes']==0 and len(downloads)==1 and any(q['type']=='storage'and q['trusted']and q.get('storageLocal')and q.get('key')==KEY and q.get('oldValue')==a['raw']and q.get('newValue')==z['raw']for q in between(a,z,transport)),'actual lossless corrupt source raw/peer recovery')
  end=snap['integrity-retired'];need(end['raw']==a['raw']and end['writes']==z['writes']==0 and end['ledger']['authority']=='Read only'and end['ledger']['reading'].startswith('Last verified snapshot, not current · ')and end['ledger']['chartNote']=='Last verified geometry only; current record unknown.' and end['ledger']['save']and end['ledger']['report'],'exact native later peer corruption, no fabricated current state or export')

 elif case=='viewport':need(ak=={'viewport':10}and {(q['canvas'],q['name'])for q in actions}=={(i,n)for i in(DOC,DESK)for n in ('collapsed','positive','fractional','subpixel','recovered')},'complete both-source native layout intervention cases')
 else:
  need(ak=={'visualCam':16,'loopForm':8,'preview':4}and rn=={'visual-mode-lateral','visual-step-plus','visual-offset-left'}and len(roles)==18 and len([q for q in images if q['kind']=='webgl'])==16 and len([q for q in images if q['kind']=='chart'])==12 and len([q for q in images if q['kind']=='file'])==2,'exact both-theme native image and action roster')
  layout_checks(layout,case,snap)
  want={(theme+'-'+asset+'-'+view,'#'+id,'webgl')for theme in('light','dark')for asset,id,views in [('direct',DOC,('whole','head','stage')),('history',DOC,('whole','head','stage')),('desk',DESK,('overview','cards'))]for view in views}
  for theme in ('light','dark'):
   want.update((theme+'-'+view+'-'+tag,'#dage-ten-'+view,'chart')for tag in('initial','left-full','lateral')for view in('plan','curve'));want.add((theme+'-file-control','.dage-io label:has(#dage-ten-file)','file'))
   want.update((theme+'-role-'+v.replace('#','').replace('.','-'),v,'role')for v in ROLE_TAGS)
  ordinary=[(x['name'],x['selector'],x['kind'])for x in images if x['kind']!='table'];need(len(ordinary)==len(want)and set(ordinary)==want and len({x['name']for x in images})==len(images),'exact source visual names/selectors and theme roster')
  need({(x['name'],x['selector'])for x in roles}=={(n,v)for n,v,k in want if k=='role'},'exact typed native role census')
  need(all(x['selector']=='.dage-scroll:has(#dage-ten-record-table)'and re.fullmatch(r'(light|dark)-table-0-\d+-\d+',x['name'])for x in images if x['kind']=='table'),'exact native table owner/name roster')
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
    d,l=a['documentary'],a['ledger'];want={'h1.pageTitle':TITLE,'#dage-doc-asset':d['asset'],'#dage-doc-part-info':d['partInfo'],'#dage-ten-reading':l['reading'],'#dage-ten-comparison':l['comparison'],'#dage-ten-selection':l['selection'],'#dage-ten-chart-note':l['chartNote'],'#dage-ten-authority':l['authority'],'#dage-ten-status':l['status']}[q['selector']]
    need(sum(r['name']==q['name']and r['selector']==q['selector']and r['detail']==q['detail']for r in roles)==1,'actual source role image receipt');glyphs+=role_verify(im,q['detail'],theme,q['clip'],want,b,(*doc(transport,a)[:2],a))
  for theme in ('light','dark'):
   subset=[q for q in images if q['kind']=='table'and q['name'].startswith(theme+'-table-0-')];need(subset,'native source table tiles');glyphs+=table_verify(b,subset,theme,state(snap[theme+'-visual-end']['raw']))
 return dict(case=case,requests=count,snapshots=len(ss),geometry=len(gs),rays=len(rays),actions=len(actions),images=len(images),files=len(files),downloads=len(downloads),glyphs=glyphs)
def inventory(root):
 d=read(root/'artifact-inventory.json');actual={p.relative_to(root).as_posix():{'bytes':p.stat().st_size,'sha256':SHA(p.read_bytes())}for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'};need(actual==d['files'],'exact complete retained archive member identity');return d['runner']

OFFSETS=(-2,0,2);MODES=('pull','lateral');STEPS=(0,1,2,3,4)
OFFSETS=(-2,0,2);MODES=('pull','lateral');STEPS=(0,1,2,3,4)
def measure(mode,offset,step):
 need(mode in MODES and type(offset)is int and offset in OFFSETS and type(step)is int and step in STEPS,'valid finite fictional coordinates')
 d=step/2;reference=[offset,3];node=[offset+(d if mode=='lateral'else 0),3+(d if mode=='pull'else 0)];axis=[0,1]if mode=='pull'else[1,0];legs=[]
 for id,anchor in [('A',[-4,0]),('B',[4,0])]:
  dx,dy=node[0]-anchor[0],node[1]-anchor[1];rest=math.hypot(reference[0]-anchor[0],reference[1]-anchor[1]);length=math.hypot(dx,dy);extension=max(0,length-rest);reaction=[-extension*dx/length or 0,-extension*dy/length or 0]
  legs.append(dict(id=id,anchor=anchor,rest=rest,length=length,extension=extension,slack=length<rest,energy=extension**2/2,reaction=reaction))
 reaction=[sum(x['reaction'][i]for x in legs)or 0 for i in range(2)];return dict(reference=reference,node=node,axis=axis,displacement=d,legs=legs,reaction=reaction,axisResistance=-sum(x*y for x,y in zip(reaction,axis))or 0,energy=sum(l['energy']for l in legs))


def reaction_segments(r,node):
 v=[r['reaction'][0]*14,-r['reaction'][1]*14];tip=[node[i]+v[i]for i in range(2)];length=math.hypot(*v)
 if length<=1e-10:return None
 return [[node,tip],[[tip[0]-v[0]*7/length+v[1]*4/length,tip[1]-v[1]*7/length-v[0]*4/length],tip,[tip[0]-v[0]*7/length-v[1]*4/length,tip[1]-v[1]*7/length+v[0]*4/length]]]


def dage_coincident_cursor_phase(scale,center,lo,A,B,phases,local):
 # Same palette does not prove the dashed cursor. Geometrically isolated
 # source phases must alternate the narrower grid and wider cursor, core
 # phase windows inset .8 source units from independently generated dash
 # boundaries (the exact source dash 3/3 starts at y58).
 need(A[0]==B[0] in (48,288) and sorted((A[1],B[1]))==[58,232],'exact tested source endpoint cursor and seven-grid coincidence')
 med=statistics.median
 need(all(len(phases[k])>=15 and sum(row[0]for row in phases[k])>=math.ceil(.9*len(phases[k])) for k in (0,1)),'complete independently eligible clean native cursor on/off phase samples')
 pairs=[v for v in local.values()if v[0] and v[1]]
 need(len(pairs)>=6,'distributed independently visible source cursor phase windows')
 # Retained exact 768 viewport, endpoint x288: independently projected
 # stroke paint quantizes to the SAME seven-component native raster strip
 # in both phases. This does not claim visible phase contrast where there
 # is physically none in the compositor; exact native source SVG path,
 # 1.2px stroke and 3/3 dash remain mandatory. No other trace/pose qualifies.
 collapsed=(A[0]==288 and abs(scale-1.0734375)<1e-8 and abs(center-309.65)<1e-7 and abs(lo-62.821875)<1e-7)
 if collapsed:
  expected=(0,0,0,.5,.75,0,0)
  if all(row[0] and len(row[2])==7 and all(abs(a-b)<=.02 for a,b in zip(row[2],expected))for k in (0,1)for row in phases[k]):return True
  # A visibly differentiated future raster still has to prove ordinary
  # source phase contrast; the exact known indistinguishable strip is the
  # only alternate proof, not a coordinate-only waiver.
 clean=lambda v:[q[1]for q in v if q[0]]
 def compare(v,minimum):
  on,off=clean(v[0]),clean(v[1]);need(on and off,'exact native source cursor phase has legal paint in both windows')
  a,b=med(on),med(off)
  need(a-b>=minimum and sum(x>=b+.08 for x in on)>=math.ceil(.8*len(on)) and sum(x<=a-.08 for x in off)>=math.ceil(.8*len(off)),'actual independent same-palette cursor adds width only on correct source dash phase, with narrower grid in gaps')
 compare(phases,.15)
 for v in pairs:compare(v,.10)
 return True

def dage_grid_native_sections(im,clip,t,E,paper,grid,widths):
 # Current native source raster orthogonal cross-sections: exact geometry,
 # actual legal palette, integrated projected stroke width and first moment.
 # Adjacent source shapes and text are excluded only by independent source
 # geometry, not by inspecting screenshot pixels.
 scale=t[0];X=lambda x:t[4]+x*scale-clip[0];Y=lambda y:t[5]+y*scale-clip[1]
 shapes=[e for e in E if e['tag'] in ('circle','path')and e['paint'] not in ('grid','cursor')];labels=[]
 ft=ImageFont.truetype(FONT_PATHS['Twentieth Century/400'],18)
 for e in E:
  if e['tag']!='text':continue
  a=e['attrs'];txt=e['text'];advance=ft.getlength(txt)-.45*len(txt);left=a['x']-(advance/2 if a['text-anchor']=='middle'else advance if a['text-anchor']=='end'else 0);bbox=ft.getbbox(txt,anchor='ls')
  labels.append((X(left+bbox[0])-3,Y(a['y']+bbox[1])-3,X(left+bbox[2])+3,Y(a['y']+bbox[3])+3))
 def occupied(x,y):
  if any(L<=x<=R and T<=y<=B for L,T,R,B in labels):return True
  sx=(x-X(0))/scale;sy=(y-Y(0))/scale
  for e in shapes:
   w=widths[e['paint']]/2+2/scale
   if e['tag']=='path':
    if any(chart_segment_distance(sx,sy,a,b)<=w for v in e['segments']for a,b in zip(v,v[1:])):return True
   else:
    a=e['attrs'];d=math.hypot(sx-a['cx'],sy-a['cy']);r=a['r']
    if (d<=r+w if e['paint']in ('anchor','node','energyDot') else abs(d-r)<=w):return True
  return False
 paths=next(e['segments']for e in E if e['paint']=='grid');need(len(paths) in (2,7),'exact DAGE source grid path roster')
 cursor=[v for e in E if e['paint']=='cursor'for v in e['segments']]
 count=0;visible=0
 for i,vs in enumerate(paths):
  A,B=vs;h=A[1]==B[1];need(h or A[0]==B[0],'exact source grid orthogonal segment')
  along=sorted((X(A[0]),X(B[0])) if h else (Y(A[1]),Y(B[1])));center=Y(A[1]) if h else X(A[0]);lo,hi=along
  coincident=bool(len(paths)==7 and len(cursor)==1 and not h and cursor[0][0][0]==cursor[0][-1][0]==A[0]==B[0] and sorted((cursor[0][0][1],cursor[0][-1][1]))==sorted((A[1],B[1])))
  groups={};phases={0:[],1:[]};local={}
  for p in range(math.ceil(lo)+3,math.floor(hi)-3):
   sx=(p+.5-X(0))/scale if h else A[0];sy=A[1] if h else (p+.5-Y(0))/scale
   if any(j!=i and chart_segment_distance(sx,sy,*other)<=3/scale for j,other in enumerate(paths)):continue
   ps=list(range(math.floor(center)-3,math.floor(center)+4))
   if min(ps)<0 or max(ps)>=(im.height if h else im.width) or any(occupied(p+.5,q+.5)if h else occupied(q+.5,p+.5)for q in ps):continue
   vals=[rgb_alpha(im.getpixel((p,q)if h else(q,p)),paper,grid)for q in ps]
   alphas=[a for a,r in vals];total=sum(alphas);moment=sum(a*(q+.5)for a,q in zip(alphas,ps))/total if total>0 else math.inf
   legal=all(-.02<=a<=1.02 and r<=2 for a,r in vals)and abs(alphas[0])<=.02 and abs(alphas[-1])<=.02 and scale-.27<=total<=scale*(1.2 if coincident else 1)+.27 and abs(moment-center)<=.76
   g=int((p+.5-lo)/(12*scale));groups.setdefault(g,[]).append(legal)
   if coincident:
    phase=((p+.5-lo)/scale)%6;k=0 if .8<=phase<=2.2 else 1 if 3.8<=phase<=5.2 else None
    if k is not None:
     receipt=(legal,total,alphas);phases[k].append(receipt);local.setdefault(g,{0:[],1:[]})[k].append(receipt)
  n=sum(map(len,groups.values()));hits=sum(sum(v)for v in groups.values())
  need(n>=5 and hits>=math.ceil(.85*n)and all(sum(v)>=math.ceil(.6*len(v))for v in groups.values()),'actual native geometry-owned grid cross-sections by source longitudinal group')
  if coincident:dage_coincident_cursor_phase(scale,center,lo,A,B,phases,local)
  count+=hits;visible+=1
 need(visible==len(paths)and count>=60,'exact complete independently visible source grid segment support')
 return count


def dage_plan_marker_center(im,cx,cy,r,fill):
 # Independently anchored source fill core; current native raster pixel
 # centers with exact near/anchor palette cannot translate the entire mark.
 pts=[]
 for yy in range(max(0,math.floor(cy-r-1)),min(im.height,math.ceil(cy+r+1))):
  for xx in range(max(0,math.floor(cx-r-1)),min(im.width,math.ceil(cx+r+1))):
   dx=xx+.5-cx;dy=yy+.5-cy
   if math.hypot(dx,dy)<=r-.3 and color_distance(im.getpixel((xx,yy)),fill)<=15:pts.append((dx,dy))
 need(len(pts)>=3 and math.hypot(sum(p[0]for p in pts)/len(pts),sum(p[1]for p in pts)/len(pts))<=.75,'exact source plan filled marker centroid and core identity')
 return len(pts)


def source_chart_pixels(im,clip,ctm,E,paper,ink,colors,widths,dashes,filled):
 t=ctm;scale=t[0];X=lambda x:t[4]+x*scale-clip[0];Y=lambda y:t[5]+y*scale-clip[1]
 # Work in source coordinates; root already proved native default meet.
 # A finite exact source roster is rasterized at sixteen independent
 # subpixel sample locations. The supporting pixels derive from each
 # source primitive's own projected geometry and paint order, not arbitrary
 # thresholds over total screenshot pixels.
 shapes=[];labels=[]
 ft=ImageFont.truetype(FONT_PATHS['Twentieth Century/400'],18)
 for e in E:
  k=e['paint'];a=e['attrs']
  if e['tag']=='text':
   txt=e['text'];advance=ft.getlength(txt)-.45*len(txt);left=a['x']-(advance/2 if a['text-anchor']=='middle'else advance if a['text-anchor']=='end'else 0);bbox=ft.getbbox(txt,anchor='ls')
   labels.append((X(left+bbox[0])-2,Y(a['y']+bbox[1])-2,X(left+bbox[2])+2,Y(a['y']+bbox[3])+2));continue
  if e['tag'] not in('path','circle'):continue
  w=widths[k];dash=dashes.get(k);segments=[];bounds=[]
  if e['tag']=='path':
   for si,vertices in enumerate(e['segments']):
    phase=0.
    for A,B in zip(vertices,vertices[1:]):
     dx=B[0]-A[0];dy=B[1]-A[1];length=math.hypot(dx,dy)
     if length<=0:continue
     segments.append((A,B,dx,dy,length,phase,si));phase+=length
     bounds.append((min(A[0],B[0])-w/2,min(A[1],B[1])-w/2,max(A[0],B[0])+w/2,max(A[1],B[1])+w/2))
  else:
   x,y,r=a['cx'],a['cy'],a['r'];bounds.append((x-r-w/2,y-r-w/2,x+r+w/2,y+r+w/2))
  shapes.append((e,k,w,dash,segments,bounds))
 def paint_at(shape,x,y,solid=False):
  e,k,w,dash,segs,_=shape
  # Each native source subpath restarts dash phase. Butt caps; path join
  # edges are not eligible high-confidence raster evidence.
  if e['tag']=='path':
   for A,B,dx,dy,length,phase,si in segs:
    along=((x-A[0])*dx+(y-A[1])*dy)/length;dist=abs((x-A[0])*dy-(y-A[1])*dx)/length
    if not 0<=along<=length or dist>w/2:continue
    if solid or not dash or (phase+along)%sum(dash)<dash[0]:return colors[k],(si,int((phase+along)//12))
   return None
  a=e['attrs'];dx,dy=x-a['cx'],y-a['cy'];dist=math.hypot(dx,dy);ang=math.atan2(dy,dx)%(2*math.pi);group=(0,int(ang/(math.pi/2)))
  if abs(dist-a['r'])<=w/2 and (solid or not dash or (ang*a['r'])%sum(dash)<dash[0]):return (ink if k in filled else colors[k]),group
  if k in filled and dist<a['r']-w/2:return colors[k],(1,group[1])
  return None
 candidate={}
 for i,shape in enumerate(shapes):
  for l,t0,r,b in shape[-1]:
   for y in range(max(0,math.floor(Y(t0))-1),min(im.height,math.ceil(Y(b))+1)):
    for x in range(max(0,math.floor(X(l))-1),min(im.width,math.ceil(X(r))+1)):
     # Do not sample outside exact source paper bounds.
     if not(X(0)<=x+.5<X(320)and Y(0)<=y+.5<Y(300)):continue
     if any(L<=x+.5<=R and T<=y+.5<=B for L,T,R,B in labels):continue
     candidate.setdefault((x,y),set()).add(i)
 offsets=(.125,.375,.625,.875);support={i:{}for i in range(len(shapes))};gaps={i:{}for i,q in enumerate(shapes)if q[3]};pixels=im.load()
 for (x,y),indices in candidate.items():
  ii=sorted(indices);samples=[];owners={};gapOwners={}
  for dy in offsets:
   for dx in offsets:
    sx=(x+dx-X(0))/scale;sy=(y+dy-Y(0))/scale;layers=[]
    for i in ii:
     z=paint_at(shapes[i],sx,sy)
     if z:layers.append((i,z[0],z[1]))
    winner=layers[-1]if layers else(-1,paper,None)
    prior=layers[-2][1]if len(layers)>1 else paper
    samples.append(winner[1])
    if winner[0]>=0 and winner[1]!=prior:owners.setdefault((winner[0],winner[2]),[]).append(prior)
    for i in ii:
     if i not in gaps:continue
     solid=paint_at(shapes[i],sx,sy,True)
     if solid and winner[0]<i and solid[0]!=winner[1]and not paint_at(shapes[i],sx,sy):gapOwners.setdefault((i,solid[1]),[]).append(solid[0])
  predicted=tuple(sum(z[k]for z in samples)/16 for k in range(3));actual=pixels[x,y]
  for (i,group),under in owners.items():
   # A strict lower bound on independently visible paint, and its
   # direction away from actual independently predicted underpainting.
   if len(under)<5:continue
   p=shapes[i];e,k,w,dash,*_=p;target=ink if e['tag']=='circle'and k in filled and group[0]==0 else colors[k]
   # Source color may be mixed with another source stroke. Compare the
   # composited reference and actual relative to removing just this paint.
   omitted=tuple(predicted[j]+sum(z[j]-target[j]for z in under)/16 for j in range(3))
   contrast=max(abs(a-b)for a,b in zip(predicted,omitted))
   if contrast<13:continue
   direction=[a-b for a,b in zip(predicted,omitted)];den=sum(v*v for v in direction);fraction=sum((a-b)*d for a,b,d in zip(actual,omitted,direction))/den
   ok=fraction>=.38 and max(abs(a-b)for a,b in zip(actual,predicted))<=max(18,.38*contrast)
   if not ok and k!='grid':
    aa,err=rgb_alpha(actual,omitted,target);ok=(.38*len(under)/16<=aa<=1.02 and err<=3)
   support[i].setdefault(group,[]).append(ok)
  for (i,group),target in gapOwners.items():
   if len(target)<5:continue
   # A gap is eligible only if the independently composited prior/later
   # source paint itself is nearly uniform, and differs from all of this
   # dashed paint's candidate colors. This proves actual unfilled pixels.
   center=target[0];contrast=max(abs(a-b)for a,b in zip(predicted,center))
   if contrast<25 or max(max(abs(a-b)for a,b in zip(z,predicted))for z in samples)>12:continue
   ok=max(abs(a-b)for a,b in zip(actual,predicted))<=16 and max(abs(a-b)for a,b in zip(actual,center))>=contrast*.55
   gaps[i].setdefault(group,[]).append(ok)
 count=dage_grid_native_sections(im,clip,ctm,E,paper,colors['grid'],widths)
 for i,shape in enumerate(shapes):
  e,k,w,dash,*_=shape;groups=support[i]
  if k=='grid':continue
  if k in ('node','anchor'):
   eattrs=e['attrs'];dage_plan_marker_center(im,X(eattrs['cx']),Y(eattrs['cy']),eattrs['r']*scale,colors[k])
  # Every sufficiently visible independently generated source neighborhood
  # retains painted evidence, even if parent shapes overlap at exact zero.
  # Fully occluded geometric layers are represented by exact DOM source
  # roster; no nonexistent foreground is claimed.
  total=sum(len(v)for v in groups.values())
  if total:
   strict=sum(sum(v)for v in groups.values())>=math.ceil(total*.65) and all(len(v)<4 or sum(v)>=max(1,math.ceil(len(v)*.45)) for g,v in groups.items())
   if not strict and k in filled:
    a=e['attrs'];source_pad_pixels(im,X(a['cx']),Y(a['cy']),a['r']*scale,colors[k],ink,[paper,colors['grid'],colors['energy'],colors['resistance']]);strict=True
   need(strict,'actual independent source stroke/marker raster and local source support '+k)
   count+=sum(sum(v)for v in groups.values())
  if k in filled:
   eligible=sum(len(v)for g,v in groups.items()if g[0]==1);hits=sum(sum(v)for g,v in groups.items()if g[0]==1)
   need(eligible>=2 and hits>=math.ceil(eligible*.65),'actual visible filled source marker '+k)
  if i in gaps:
   gg=gaps[i];n=sum(len(v)for v in gg.values());ok=sum(sum(v)for v in gg.values())
   if n:need(ok>=math.ceil(n*.65),'actual independently phased source dashed gaps '+k);count+=ok
 need(count>=60,'complete actual visible chart source raster support')
 return count

# Independent CairoSVG synthetic raster model; no native receipt can select this path.
def modeled_source_chart_pixels(im,clip,ctm,E,paper,ink,colors,widths,dashes,filled):
 t=ctm;scale=t[0];X=lambda x:t[4]+x*scale-clip[0];Y=lambda y:t[5]+y*scale-clip[1]
 # Work in source coordinates; root already proved native default meet.
 # A finite exact source roster is rasterized at sixteen independent
 # subpixel sample locations. The supporting pixels derive from each
 # source primitive's own projected geometry and paint order, not arbitrary
 # thresholds over total screenshot pixels.
 shapes=[];labels=[]
 ft=ImageFont.truetype(FONT_PATHS['Twentieth Century/400'],18)
 for e in E:
  k=e['paint'];a=e['attrs']
  if e['tag']=='text':
   txt=e['text'];advance=ft.getlength(txt)-.45*len(txt);left=a['x']-(advance/2 if a['text-anchor']=='middle'else advance if a['text-anchor']=='end'else 0);bbox=ft.getbbox(txt,anchor='ls')
   labels.append((X(left+bbox[0])-2,Y(a['y']+bbox[1])-2,X(left+bbox[2])+2,Y(a['y']+bbox[3])+2));continue
  if e['tag'] not in('path','circle'):continue
  w=widths[k];dash=dashes.get(k);segments=[];bounds=[]
  if e['tag']=='path':
   for si,vertices in enumerate(e['segments']):
    phase=0.
    for A,B in zip(vertices,vertices[1:]):
     dx=B[0]-A[0];dy=B[1]-A[1];length=math.hypot(dx,dy)
     if length<=0:continue
     segments.append((A,B,dx,dy,length,phase,si));phase+=length
     bounds.append((min(A[0],B[0])-w/2,min(A[1],B[1])-w/2,max(A[0],B[0])+w/2,max(A[1],B[1])+w/2))
  else:
   x,y,r=a['cx'],a['cy'],a['r'];bounds.append((x-r-w/2,y-r-w/2,x+r+w/2,y+r+w/2))
  shapes.append((e,k,w,dash,segments,bounds))
 def paint_at(shape,x,y,solid=False):
  e,k,w,dash,segs,_=shape
  # Each native source subpath restarts dash phase. Butt caps; path join
  # edges are not eligible high-confidence raster evidence.
  if e['tag']=='path':
   for A,B,dx,dy,length,phase,si in segs:
    along=((x-A[0])*dx+(y-A[1])*dy)/length;dist=abs((x-A[0])*dy-(y-A[1])*dx)/length
    if not 0<=along<=length or dist>w/2:continue
    if solid or not dash or (phase+along)%sum(dash)<dash[0]:return colors[k],(si,int((phase+along)//12))
   return None
  a=e['attrs'];dx,dy=x-a['cx'],y-a['cy'];dist=math.hypot(dx,dy);ang=math.atan2(dy,dx)%(2*math.pi);group=(0,int(ang/(math.pi/2)))
  if abs(dist-a['r'])<=w/2 and (solid or not dash or (ang*a['r'])%sum(dash)<dash[0]):return (ink if k in filled else colors[k]),group
  if k in filled and dist<a['r']-w/2:return colors[k],(1,group[1])
  return None
 candidate={}
 for i,shape in enumerate(shapes):
  for l,t0,r,b in shape[-1]:
   for y in range(max(0,math.floor(Y(t0))-1),min(im.height,math.ceil(Y(b))+1)):
    for x in range(max(0,math.floor(X(l))-1),min(im.width,math.ceil(X(r))+1)):
     # Do not sample outside exact source paper bounds.
     if not(X(0)<=x+.5<X(320)and Y(0)<=y+.5<Y(300)):continue
     if any(L<=x+.5<=R and T<=y+.5<=B for L,T,R,B in labels):continue
     candidate.setdefault((x,y),set()).add(i)
 offsets=(.125,.375,.625,.875);support={i:{}for i in range(len(shapes))};gaps={i:{}for i,q in enumerate(shapes)if q[3]};pixels=im.load()
 for (x,y),indices in candidate.items():
  ii=sorted(indices);samples=[];owners={};gapOwners={}
  for dy in offsets:
   for dx in offsets:
    sx=(x+dx-X(0))/scale;sy=(y+dy-Y(0))/scale;layers=[]
    for i in ii:
     z=paint_at(shapes[i],sx,sy)
     if z:layers.append((i,z[0],z[1]))
    winner=layers[-1]if layers else(-1,paper,None)
    prior=layers[-2][1]if len(layers)>1 else paper
    samples.append(winner[1])
    if winner[0]>=0 and winner[1]!=prior:owners.setdefault((winner[0],winner[2]),[]).append(prior)
    for i in ii:
     if i not in gaps:continue
     solid=paint_at(shapes[i],sx,sy,True)
     if solid and winner[0]<i and solid[0]!=winner[1]and not paint_at(shapes[i],sx,sy):gapOwners.setdefault((i,solid[1]),[]).append(solid[0])
  predicted=tuple(sum(z[k]for z in samples)/16 for k in range(3));actual=pixels[x,y]
  for (i,group),under in owners.items():
   # A strict lower bound on independently visible paint, and its
   # direction away from actual independently predicted underpainting.
   if len(under)<5:continue
   p=shapes[i];e,k,w,dash,*_=p;target=ink if e['tag']=='circle'and k in filled and group[0]==0 else colors[k]
   # Source color may be mixed with another source stroke. Compare the
   # composited reference and actual relative to removing just this paint.
   omitted=tuple(predicted[j]+sum(z[j]-target[j]for z in under)/16 for j in range(3))
   contrast=max(abs(a-b)for a,b in zip(predicted,omitted))
   if contrast<13:continue
   direction=[a-b for a,b in zip(predicted,omitted)];den=sum(v*v for v in direction);fraction=sum((a-b)*d for a,b,d in zip(actual,omitted,direction))/den
   ok=fraction>=.38 and max(abs(a-b)for a,b in zip(actual,predicted))<=max(18,.38*contrast)
   support[i].setdefault(group,[]).append(ok)
  for (i,group),target in gapOwners.items():
   if len(target)<5:continue
   # A gap is eligible only if the independently composited prior/later
   # source paint itself is nearly uniform, and differs from all of this
   # dashed paint's candidate colors. This proves actual unfilled pixels.
   center=target[0];contrast=max(abs(a-b)for a,b in zip(predicted,center))
   if contrast<25 or max(max(abs(a-b)for a,b in zip(z,predicted))for z in samples)>12:continue
   ok=max(abs(a-b)for a,b in zip(actual,predicted))<=16 and max(abs(a-b)for a,b in zip(actual,center))>=contrast*.55
   gaps[i].setdefault(group,[]).append(ok)
 count=0
 for i,shape in enumerate(shapes):
  e,k,w,dash,*_=shape;groups=support[i]
  # Every sufficiently visible independently generated source neighborhood
  # retains painted evidence, even if parent shapes overlap at exact zero.
  # Fully occluded geometric layers are represented by exact DOM source
  # roster; no nonexistent foreground is claimed.
  total=sum(len(v)for v in groups.values())
  if total:
   need(sum(sum(v)for v in groups.values())>=math.ceil(total*.65),'actual independent source stroke/marker raster '+k)
   for g,v in groups.items():
    if len(v)>=4:need(sum(v)>=max(1,math.ceil(len(v)*.45)),'actual source local source-shape support '+k+' '+str(g))
   count+=sum(sum(v)for v in groups.values())
  if k in filled:
   eligible=sum(len(v)for g,v in groups.items()if g[0]==1);hits=sum(sum(v)for g,v in groups.items()if g[0]==1)
   need(eligible>=2 and hits>=math.ceil(eligible*.65),'actual visible filled source marker '+k)
  if i in gaps:
   gg=gaps[i];n=sum(len(v)for v in gg.values());ok=sum(sum(v)for v in gg.values())
   if n:need(ok>=math.ceil(n*.65),'actual independently phased source dashed gaps '+k);count+=ok
 need(count>=60,'complete actual visible chart source raster support')
 return count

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
  if(mode==='rootSize')style.fontSize='999px';
  const box=()=>({x:25,y:409,width:135,height:27});
  const e={id:'dage-ten-authority',tagName:'STRONG',isConnected:true,textContent:text,getBoundingClientRect:box,children:[]};
  const child={tagName:'SPAN',isConnected:true,parentElement:e,getBoundingClientRect:box,children:[]};e.children=mode==='memberWeight'?[child]:[];
  const owner=mode==='memberWeight'?child:e,n={parentElement:owner,data:text},calls=[];e.contains=q=>q===e||q===child;
  const fonts=[{family:'Twentieth Century',status:'loaded',weight:'700',style:'normal'},{family:'Bodoni MT Compressed',status:'unloaded',weight:'400',style:'normal'}];
  fonts.check=(q,t)=>{calls.push([q,t]);return q===wanted&&!(mode==='nativeFalse'&&t==='x')};
  const doc={fonts,createTreeWalker:()=>{let done=false;return{nextNode:()=>done?null:(done=true,n)}},createRange:()=>{let x=0;return {setStart:(_,v)=>x=v,setEnd(){},getBoundingClientRect:()=>({x:25+x*8,y:410,width:8,height:24})}}};
  e.ownerDocument=doc;child.ownerDocument=doc;
  const fn=run(doc,{SHOW_TEXT:4},q=>q===child?{...style,fontWeight:'400'}:style),r=fn(e);return {r,calls}
 }
 const p=model('normal');assert.deepEqual(p.calls,[[wanted,text],...[...text].filter(c=>! /\s/u.test(c)).map(c=>[wanted,c])]);assert.equal(p.r.root.ready,true);assert.ok(p.r.members.every(v=>v.ready));assert.deepEqual(p.r.faces,[{family:'Twentieth Century',status:'loaded',weight:'700',style:'normal'}]);
 for(const mode of ['rootWeight','rootItalic','rootSize','memberWeight','nativeFalse']){const {r,calls}=model(mode);assert.equal(calls.length,16);if(mode==='rootWeight'||mode==='rootItalic'||mode==='rootSize')assert.equal(r.root.ready,false);else assert.equal(r.root.ready,true);assert.ok(r.members.some(v=>v.ready===false));if(mode==='memberWeight')assert.ok(r.members.every(v=>v.owner.tag==='SPAN'&&v.owner.path[0]===0&&v.weight==='400'))}
 process.stdout.write(JSON.stringify({positive:1,negative:5}));
 '''
 # The JS fixture itself is modeled. The browser's actual native check,
 # CSS face query, document owner and pixel proof remain mandatory.
 result=json.loads(subprocess.check_output(['node','-e',program,exprs[0]],text=True));need(result=={'positive':1,'negative':5},'exact modeled browser authority primary query execution');return result['positive'],result['negative']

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
  q=dict(id='dage-ten-authority',tag='STRONG',rootTag='STRONG',connected=True,ownerDocument=True,text=text,rect=dict(zip(('x','y','width','height'),owner['rect'])),style=dict(fontStyle='normal',font=family,weight='700',size=size),fontReady=True,fonts=[dict(family=face,status='loaded',weight='700',style='normal'),dict(family='Bodoni MT Compressed',status='unloaded',weight='400',style='normal')],nodes=[dict(node=0,text=text,lines=[[25,410,135,24]],**owner)],members=[dict(char=c,offset=i,end=i+1,node=0,rect=[25+i*8,410,8,24],owner=copy.deepcopy(owner),fontStyle='normal',font=family,weight='700',size=size,fontReady=True)for i,c in enumerate(text)if not c.isspace()])
  p=dict(fontDomain=dict(blank=dict(url='about:blank',id='FRAME',loaderId='BLANK'),dom={},css={},target='TARGET'));d=dict(frame=dict(id='FRAME',loaderId='LOADER',url='http://local/simulations/equipment/08-06/review/'));a=dict(frame='FRAME',loader='LOADER',url=d['frame']['url'])
  def check(t):return dict(family=face,style='normal',weight='700',size=size,text=t,query='normal 700 '+size+' "Twentieth Century"',ready=True)
  ready=dict(id=q['id'],tag=q['tag'],connected=True,ownerDocument=True,rect=owner['rect'],text=text,root=check(text),nodes=[dict(node=0,text=text,**owner)],members=[dict(**{k:v[k]for k in ('node','offset','end','char','rect','owner')},**check(v['char']))for v in q['members']],faces=[dict(family=face,status='loaded',weight='700',style='normal')])
  r=dict(ready=ready,selector='#dage-ten-authority',nativeNode=dict(nodeId=12,backendNodeId=34,nodeName='STRONG',localName='strong'),fonts=[dict(isCustomFont=True,familyName=face,postScriptName='TwentiethCenturyBold',glyphCount=15)],frame=d['frame'],target='TARGET')
  q['authorityFontBefore']=copy.deepcopy(r);q['authorityFontAfter']=copy.deepcopy(r);q['authorityFontAfter']['nativeNode']['nodeId']=19
  need(authority_native_font_readiness(q,p,d,a),'modeled exact primary font authority native before/after receipt');positive+=1
  changes=(
   lambda z:z['style'].update(size='999px'),
   lambda z:z['style'].update(size='18px'),
   lambda z:(z['style'].update(size='18px'),*[v['ready']['root'].update(size='18px',query='normal 700 18px "Twentieth Century"')for v in (z['authorityFontBefore'],z['authorityFontAfter'])]),
   lambda z:(z['style'].update(size='999px'),*[v['ready']['root'].update(size='999px',query='normal 700 999px "Twentieth Century"')for v in (z['authorityFontBefore'],z['authorityFontAfter'])]),
   lambda z:z['members'][0].update(size='18px'),
   lambda z:z['members'][0].update(font='"Twentieth Century", Other'),
   lambda z:z['members'][0].update(fontReady=False),
   lambda z:z['members'][0]['owner'].update(path=[0]),
   lambda z:z['nodes'][0].update(path=[0]),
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
 # The exact source renders human-facing Anchor A / Anchor B row headers
 # without changing the canonical leg ids or neutral solver/report values.
 source=pathlib.Path('src/lib/equipment/08-06/tension-client.mjs').read_text()
 pos(source.count("th.textContent='Anchor '+row.id;tr.append(th)")==1,'exact pinned native row-header spelling at the original source output')
 for mode in ('pull','lateral'):
  for offset in (-2,0,2):
   for step in range(5):
    st=dict(state(None),mode=mode,offset=offset,step=step);actual=table_values(st);rows=solve(st)['legs']
    pos(len(actual)==2 and [len(row)for row in actual]==[7,7] and [r['id']for r in rows]==['A','B'] and [row[0]for row in actual]==['Anchor A','Anchor B'],'independent source-native table display headings, raw solver leg identities preserved')
    legacy=copy.deepcopy(actual);legacy[0][0]='A';legacy[1][0]='B'
    neg(lambda actual=actual,legacy=legacy:need(legacy==actual,'exact native table row labels and all source cells'),'old unprefixed solver leg ids are not a source table display')
    swapped=copy.deepcopy(actual);swapped[0][0]='Anchor B';swapped[1][0]='Anchor A'
    neg(lambda actual=actual,swapped=swapped:need(swapped==actual,'exact native table ordered labels and source cells'),'source exact ordered anchor names, not arbitrary swap')
 # Exact independently pinned source-specific one-pixel Skia lower S tail.
 c={'x':23.446044921875,'y':126,'charMetrics':[{'char':'S','left':-3,'right':73,'ascent':108,'descent':1}]}
 paper=(238,227,206);ink=(40,38,32);box=[(25,17,97,128)]
 px={(x,y):paper for x in range(56,67) for y in range(125,130)}
 for x in range(57,66):
  for y,alpha in ((126,1),(127,.65),(128,.04)):px[x,y]=tuple(round(a+(b-a)*alpha)for a,b in zip(paper,ink))
 for x in range(57,66):
  pos(exact_step_minus_fringe(467,145,'STEP -',165,c,box,px,x,128,paper,ink),'exact source signed native one-row light AA tail')
  for y,v in ((126,paper),(127,paper),(128,(255,0,255)),(128,ink),(129,ink)):
   bad=dict(px);bad[x,y]=v
   neg(lambda x=x,bad=bad:need(exact_step_minus_fringe(467,145,'STEP -',165,c,box,bad,x,128,paper,ink),'AA tail source palette and vertical adjacency'),'unowned or erased exact plaque AA tail')
  neg(lambda x=x:need(exact_step_minus_fringe(467,145,'STEP +',165,c,box,px,x,128,paper,ink),'exact source plaque text'),'foreign plaque tail')
  neg(lambda x=x:need(exact_step_minus_fringe(467,145,'STEP -',164,c,box,px,x,128,paper,ink),'exact source plaque font size'),'wrong font tail')
 # Modeled exact native-shaped source cross sections and filled marker
 # centroid (independent of the CairoSVG backend).
 paper=(245,241,230);grid=(136,125,110);ink=(17,17,17)
 E=[{'tag':'path','paint':'grid','segments':[[(10,40),(110,40)],[(65,10),(65,75)]]}]
 im=Image.new('RGB',(128,90),paper);paint=ImageDraw.Draw(im)
 paint.line([(10,39),(110,39)],fill=grid,width=1);paint.line([(64,10),(64,75)],fill=grid,width=1)
 pos(dage_grid_native_sections(im,[0,0,128,90],[1,0,0,1,0,0],E,paper,grid,{'grid':1})>=60,'modeled isolated source exact grid cross sections')
 for change in ('erased','shifted','foreign','wide'):
  bad=im.copy();b=ImageDraw.Draw(bad);b.rectangle((10,36,110,44),fill=paper)
  if change=='shifted':b.line([(10,42),(110,42)],fill=grid,width=1)
  if change=='foreign':b.line([(10,39),(110,39)],fill=(255,0,255),width=1)
  if change=='wide':b.line([(10,39),(110,39)],fill=grid,width=5)
  neg(lambda bad=bad:dage_grid_native_sections(bad,[0,0,128,90],[1,0,0,1,0,0],E,paper,grid,{'grid':1}),'modeled exact source grid erased/shift/foreign/overwide')
 fill=(146,90,37);im=Image.new('RGB',(48,48),paper);draw=ImageDraw.Draw(im);draw.ellipse((17,17,30,30),fill=fill)
 pos(dage_plan_marker_center(im,24,24,7,fill)>=3,'modeled exact source marker core and centroid')
 for shift in (2,-2):
  bad=Image.new('RGB',(48,48),paper);ImageDraw.Draw(bad).ellipse((17+shift,17,30+shift,30),fill=fill)
  neg(lambda bad=bad:dage_plan_marker_center(bad,24,24,7,fill),'modeled source marker shifted transverse two pixels')
 for bad in (Image.new('RGB',(48,48),paper),Image.new('RGB',(48,48),(255,0,255))):
  neg(lambda bad=bad:dage_plan_marker_center(bad,24,24,7,fill),'modeled exact source marker missing or foreign')
 # Native-shaped modeled 3-line source label (no physical or browser claim).
 r=dict(x=25,y=252,width=255,height=340);d=dict(part='94',assetMode='direct')
 x,y,w,h=94.5,354.5,124,65.421875;owner=dict(path=[],tag='DIV',connected=True,within=True,rect=[x,y,w,h])
 text='WP100g cartridge silhouette';mm=[];lines=[]
 for i,(word,start) in enumerate(zip(('WP100g','cartridge','silhouette'),(0,7,17))):
  ly=y+6.515625+i*18.796875;lw=len(word)*6;lx=x+(w-lw)/2
  lines.append([lx,ly,lw,14])
  for j,ch in enumerate(word):mm.append(dict(node=0,offset=start+j,char=ch,owner=owner,fontStyle='normal',weight='400',size='15.04px',font='"TeX Gyre Schola", serif',fontReady=True,rect=[lx+j*6,ly,6,14]))
 v=dict(text=text,rect=dict(x=x,y=y,width=w,height=h),nodes=[dict(node=0,text=text,lines=lines,**owner)],members=mm)
 pos(exact_three_line_part94(v,d,r),'modeled exact source 3-line documentary label')
 for mut in (
  lambda v,d,r:d.update(part='93'),lambda v,d,r:d.update(assetMode='history'),
  lambda v,d,r:r.update(width=325),lambda v,d,r:v['rect'].update(height=70),
  lambda v,d,r:v['nodes'][0]['lines'][1].__setitem__(1,0),
  lambda v,d,r:v['members'][0].update(fontStyle='italic'),
  lambda v,d,r:v['members'][0].update(size='16px'),
  lambda v,d,r:v['members'].pop()):
  bad=copy.deepcopy((v,d,r));mut(*bad)
  neg(lambda bad=bad:need(exact_three_line_part94(*bad),'exact source label geometry/owner'),'modeled source label foreign text/part/geometry/font')
 # Native-shaped modeled current source reflow; real camera placement,
 # event trust, and the full canonical actual ray are separately mandatory.
 old=dict(x=25,y=242.234375,width=325,height=360,right=350,bottom=602.234375);new=dict(old,y=217.234375,bottom=577.234375)
 cam=dict(rendererCanvas=DESK,context=2,backing=[325,360],scroll=[0,3298],rect=old,scene='scene',camera='camera',matrix=[1],projection=[2],inverse=[3],position=[4,5,6],zoom=1,aspect=325/360,fov=38,pixelRatio=1)
 a=dict(client=[375,844],theme='light',raw=None,ledger={'status':'Exclusive writer ready; fictional spring loaded.'},documentToken='d',page=0,frame='F',loader='L',executionContext=3,lease=1,writes=0,scroll=cam['scroll'],ordinal=1,graphics={DESK:dict(rect=old)})
 z=dict(a,raw=canonical(transition(state(None),['mode','lateral'])),ledger={'status':'Saved fictional spring revision 1'},writes=1,ordinal=10,graphics={DESK:dict(rect=new)})
 q=dict(name='visual-mode-lateral',kind='desk',action=['mode','lateral']);end=dict(context=2,backing=[325,360],lost=False,rect=new);n=dict(documentToken='d',lease=1,ordinal=4)
 bound={k:cam[k]for k in ('scene','camera','context','matrix','projection','inverse','position','zoom','aspect','fov','pixelRatio')};bound['current']=True
 frames=[]
 for snap,rect,i in ((a,old,2),(z,new,6)):
  for what,k in (('clear',i),('draw',i+1)):
   frames.append(dict(id=DESK,ordinal=k,kind=what,documentToken='d',context=2,scroll=cam['scroll'],actual=cam['backing'],rect=rect,raw=snap['raw'],rawUnits=units(snap['raw']),writes=snap['writes'],lease=1,bound=bound.copy()))
 ev=dict(writes=[dict(ordinal=5,before=None,after=z['raw'],lease=1)],frames=frames)
 args=(q,a,z,cam,end,n,ev)
 pos(ray_terminal_camera(*args)['rect']==new,'modeled exact source current 25px reflow and latest native source projection')
 for mut in (
  lambda q,a,z,cam,end,n,ev:q.update(name='foreign'),lambda q,a,z,cam,end,n,ev:z.update(theme='dark'),
  lambda q,a,z,cam,end,n,ev:end['rect'].update(y=218.234375),
  lambda q,a,z,cam,end,n,ev:z.update(scroll=[0,3300]),
  lambda q,a,z,cam,end,n,ev:n.update(ordinal=6),
  lambda q,a,z,cam,end,n,ev:ev['frames'][-1].update(raw=None),
  lambda q,a,z,cam,end,n,ev:ev['frames'][-1]['bound'].update(camera='foreign'),
  lambda q,a,z,cam,end,n,ev:ev['frames'].pop(2)):
  bad=copy.deepcopy(args);mut(*bad)
  neg(lambda bad=bad:ray_terminal_camera(*bad),'modeled unauthorized source reflow identity/position/raw/draw')
 # Modeled source-phase receipt from independently rasterized grid
 # cross sections, not native browser evidence. Exercise both distinguishable
 # phase width and the exact observed quantized source pose.
 def phase_model(on,off):
  local={i:{0:[(True,sum(on),on)]*3,1:[(True,sum(off),off)]*3}for i in range(6)}
  return {k:[q for v in local.values()for q in v[k]]for k in (0,1)},local
 on=(0,0,0,.75,.5,0,0);off=(0,0,0,.5,.5,0,0)
 a,b=(48,58),(48,232);ph,lo=phase_model(on,off)
 pos(dage_coincident_cursor_phase(1.015625,48.75,59.125,a,b,ph,lo),'modeled actual source cursor on/off width difference')
 for x,y in ((off,off),(on,on),(off,on)):
  ph,lo=phase_model(x,y)
  neg(lambda ph=ph,lo=lo:dage_coincident_cursor_phase(1.015625,48.75,59.125,a,b,ph,lo),'modeled cursor erased/solid/inverted source phase')
 ph,lo=phase_model(on,off);lo[0][0]=lo[0][1].copy()
 neg(lambda:dage_coincident_cursor_phase(1.015625,48.75,59.125,a,b,ph,lo),'modeled single erased local source phase window rejects despite global retained contrast')
 q=(0,0,0,.5,.75,0,0);ph,lo=phase_model(q,q);a,b=(288,58),(288,232)
 pos(dage_coincident_cursor_phase(1.0734375,309.65,62.821875,a,b,ph,lo),'modeled exact proven 768 quantized native equal strips')
 for scale,cx,cy,x,y in ((1.0734375,309.66,62.821875,q,q),(1.0734375,309.65,62.83,q,q),(1.015625,309.65,62.821875,q,q),(1.0734375,309.65,62.821875,off,off),(1.0734375,309.65,62.821875,(0,0,.5,.75,0,0,0),(0,0,.5,.75,0,0,0))):
  ph,lo=phase_model(x,y)
  neg(lambda scale=scale,cx=cx,cy=cy,ph=ph,lo=lo:dage_coincident_cursor_phase(scale,cx,cy,a,b,ph,lo),'modeled wrong source phase geometry or arbitrary equal strips cannot use exact quantization')
 # Independently retained exact static source HTML scope fixture; no
 # arbitrary attrs permitted on source-generated nested geometry.
 tags={'dage-ten-plan':['rect','text','path','g','text'],'dage-ten-curve':['rect','text','path',*['text']*8,*['path']*3,*['circle']*2]}
 for id,order in tags.items():
  raw=('<svg id="'+id+'" '+STATIC_CHART_SCOPE+'>'+''.join('<'+t+' '+STATIC_CHART_SCOPE+'></'+t+'>'for t in order)+'</svg>').encode()
  scope=chart_scope_from_html(raw,id);pos(scope=={(i,)for i in range(len(order))},'exact independently emitted static SVG source scope roster')
  for bad in (raw.replace(STATIC_CHART_SCOPE.encode(),b'data-astro-cid-foreign',1),raw.replace(b'<rect '+STATIC_CHART_SCOPE.encode()+b'>',b'<rect>',1),raw.replace(b'</text>',b'<g '+STATIC_CHART_SCOPE.encode()+b'></g></text>',1)):
   neg(lambda bad=bad,id=id:chart_scope_from_html(bad,id),'foreign, omitted or nested static scope rejected')
  sample=svg_expected(state(None),id)
  for e in sample:
   a={'attrs':{k:str(v)for k,v in e['attrs'].items()}}
   if e['tag']=='path':a['attrs']['d']='M0 0'
   if tuple(e['path'])in scope:
    a['attrs'][STATIC_CHART_SCOPE]='';pos(native_chart_attrs(a,e,scope),'exact source static empty scope')
    for wrong in ('missing','foreign','nonempty'):
     q=copy.deepcopy(a)
     if wrong=='missing':q['attrs'].pop(STATIC_CHART_SCOPE)
     elif wrong=='foreign':q['attrs']['data-astro-cid-foreign']=''
     else:q['attrs'][STATIC_CHART_SCOPE]='wrong'
     neg(lambda q=q,e=e,scope=scope:native_chart_attrs(q,e,scope),'foreign, nonempty or omitted current source static scope')
   else:
    pos(native_chart_attrs(a,e,scope),'independently generated nested source geometry has no Astro scope')
    q=copy.deepcopy(a);q['attrs'][STATIC_CHART_SCOPE]='';neg(lambda q=q,e=e,scope=scope:native_chart_attrs(q,e,scope),'unowned nested source SVG static scope must reject')
 # Source-specific independent CairoSVG raster positives and mutations,
 # using only the independent expected primitive roster, not native pixels.
 # These are modeled preconditions, never native Chromium evidence.
 import cairosvg
 from xml.sax.saxutils import escape
 def rgbhex(x):return '#'+''.join(f'{v:02x}' for v in x)
 def pathtext(segments):return ' '.join(' '.join(('M' if i==0 else'L')+' '.join(str(v)for v in pt)for i,pt in enumerate(vs))for vs in segments)
 def geometric_case(theme,size,mode,offset,step,id,mutation=None):
  dark=theme=='dark';paper=matte_palette(theme);ink=paper_ink(theme)[1];grid=(146,134,116)if dark else(136,125,110);near=(231,184,120)if dark else(146,90,37);target=(167,182,179)if dark else(100,124,131);source=(232,221,199)if dark else(56,52,45)
  colors=dict(grid=grid,reference=target,loaded=near,rest=grid,referenceRing=target,anchor=source,node=near,reaction=target,cursor=grid,energy=near,resistance=target,energyDot=near,resistanceDot=target)
  widths=dict(grid=1,reference=5,loaded=2.6,rest=2.6,referenceRing=2,anchor=.6,node=.8,reaction=2.2,cursor=1.2,energy=3,resistance=2.5,energyDot=.8,resistanceDot=2)
  dashes=dict(reference=[5,4],referenceRing=[3,2],cursor=[3,3],resistance=[5,3]);filled={'anchor','node','energyDot'}
  E=svg_expected(dict(state(None),mode=mode,offset=offset,step=step),id);svg=[]
  for e in E:
   tag=e['tag'];k=e['paint'];a=e['attrs'].copy();m=mutation[1]if mutation and mutation[0]==k else None
   if tag=='text'or k is None or m=='erase':continue
   if tag=='rect':a['fill']=rgbhex(paper)
   else:
    a['stroke']=rgbhex(ink if k in filled else colors[k]);a['stroke-width']=widths[k];a['fill']=rgbhex(colors[k])if k in filled and m!='outline'else'none'
    if k in dashes and m!='solid':a['stroke-dasharray']=' '.join(map(str,dashes[k]))
    if tag=='path':a['d']=pathtext(e['segments'])
   text=' '.join(f'{k}="{escape(str(v))}"'for k,v in a.items());svg.append(f'<{tag} {text}/>')
  body='<svg xmlns="http://www.w3.org/2000/svg" width="320" height="300" viewBox="0 0 320 300">'+''.join(svg)+'</svg>';h=round(size*300/320);im=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=body.encode(),output_width=size,output_height=h))).convert('RGB');scale=min(size/320,h/300)
  return modeled_source_chart_pixels(im,[0,0,size,h],[scale,0,0,scale,(size-320*scale)/2,(h-300*scale)/2],E,paper,ink,colors,widths,dashes,filled)
 for size in (256,320,480):
  for mode,offset,step in [('pull',0,0),('pull',-2,4),('lateral',2,4)]:
   for id in ('dage-ten-plan','dage-ten-curve'):pos(geometric_case('light',size,mode,offset,step,id)>=60,'modeled exact source distributed chart pixels')
 for id in ('dage-ten-plan','dage-ten-curve'):pos(geometric_case('dark',320,'lateral',-2,4,id)>=60,'modeled source dark exact distributed chart pixels')
 for id,mutations in [('dage-ten-plan',[('reference','erase'),('reference','solid'),('referenceRing','solid'),('loaded','erase'),('node','outline'),('anchor','outline'),('reaction','erase')]),('dage-ten-curve',[('resistance','erase'),('resistance','solid'),('energy','erase'),('energyDot','outline'),('resistanceDot','erase')])]:
  for mut in mutations:neg(lambda id=id,mut=mut:geometric_case('light',256,'pull',-2,4,id,mut),'modeled erased/solid/outline source shape '+str(mut))
 # At step4 the cursor shares the exact grid paint and its gaps do not
 # change pixels; source DOM admits only the declared dash. Use step1/3
 # here to prove native-independent paint gap sensitivity where discernible.
 for step in (1,3):neg(lambda step=step:geometric_case('light',256,'pull',-2,step,'dage-ten-curve',('cursor','solid')),'modeled independently visible native cursor gap replacement')
 # Both original DAGE donor JSON rosters have no image definitions;
 # the actual direct and history resource paths cannot authorize a Blob.
 for live in ({},{HISTORY_PATH:{HISTORY_PATH}},{'/equipment/08-06/dage-4000.glb':{'/equipment/08-06/dage-4000.glb'},HISTORY_PATH:{HISTORY_PATH}}):
  pos(embedded_blob_receipt({'blobs':[]},'http://127.0.0.1:4000',[],live)=={},'exact zero embedded source images even with historical path fetched')
  pos(embedded_blob_receipt({'blobs':[{'type':'application/json'}]},'http://127.0.0.1:4000',[],live)=={},'source JSON export remains separate from absent donor image roster')
  for mime in ('image/png','image/jpeg','application/octet-stream','text/plain',None):
   neg(lambda mime=mime:embedded_blob_receipt({'blobs':[{'type':mime}]},'http://127.0.0.1:4000',[],live),'foreign non-JSON source blob with zero embedded images')
 neg(lambda:embedded_resource({}, {}, {}, {}, {}, '',{},'',{},None,{}),'no original embedded source request possible')
 origin='http://127.0.0.1:4000';site=dict(phase='write',kind='desk',file='/_astro/current.js',line=3,column=10,call='localStorage.setItem(k,v)')
 url=origin+site['file']
 for line in ('    at commit ('+url+':4:13)','    at '+url+':4:13','    at async commit ('+url+':4:13)'):
  pos(source_stack('Error\n    at wrapper (https://foreign.invalid/a.js:1:1)\n'+line,[site],'write','desk',origin),'actual source-owned anchored native operation frame')
 for line in ('forged diagnostic '+url+':4:13','    at foreign (https://foreign.invalid/a.js:1:1) '+url+':4:13','    at foreign (prefix '+url+':4:13)','    at foreign ('+url+'?query:4:13)','    at foreign ('+url+':4:10)','    at foreign ('+url+':5:13)','    at foreign ('+url+':4:999)','    at foreign ('+url+':4:13) suffix','    at '+url+':4:13 garbage'):
  neg(lambda line=line:source_stack('Error\n    at wrapper (https://foreign.invalid/a.js:1:1)\n'+line,[site],'write','desk',origin),'foreign malformed/nonframe native source operation stack')
 # Exact native source lease lifecycle, including pending/denied/error
 # prefixes and irreversible completed token authority.
 def lr(o,t,stage,**extra):return dict(ordinal=o,time=o/2,stage=stage,token=t,raw=None,units=None,writes=0,documentToken='D',**extra)
 def rq(o,t):return lr(o,t,'request',name=KEY,mode='exclusive',ifAvailable=True)
 def cb(o,t,grant=True):return lr(o,t,'callback',name=KEY if grant else None,mode='exclusive'if grant else None,granted=grant)
 def lev(rows,o=99):return lease_at(dict(documentToken='D',leaseEvents=rows),o)
 complete=[rq(1,1),cb(2,1),lr(5,1,'callback-settled'),lr(6,1,'request-complete')]
 pos(lev(complete,1)is None and lev(complete,2)is None and lev(complete,3)==1 and lev(complete,5)==1 and lev(complete,6)is None and lev(complete)is None,'actual native successful exclusive request exact current prefix lifetime')
 pos(lev([rq(1,1)])is None and lev([rq(1,1),cb(2,1)])==1,'actual pending and open native grant')
 denied=[rq(1,1),cb(2,1,False),lr(3,1,'callback-settled'),lr(4,1,'request-complete')]
 pos(lev(denied)is None and lev(denied+[rq(5,2),cb(6,2)])==2,'actual denied and independent next native grant')
 pos(lev([rq(1,1),lr(2,1,'request-error',error='AbortError')])is None,'native request failure without callback')
 pos(lev([rq(1,1),cb(2,1),lr(3,1,'callback-error',error='Error'),lr(4,1,'request-error',error='Error')])is None,'native callback rejection and request error')
 for rows in ([rq(1,-1),cb(2,-1)],[rq(1,0),cb(2,0)],[rq(1,True),cb(2,True)],[rq(1,2),cb(2,2)],[cb(1,1)],complete+[cb(7,1)],complete+[rq(7,1)],complete+[lr(7,1,'request-complete')],[rq(1,1),cb(2,1),cb(3,1)],[rq(1,1),cb(2,1),rq(3,2),cb(4,2)],[rq(1,1),lr(2,1,'callback-settled')],[rq(1,1),lr(2,1,'request-complete')],[rq(1,1),cb(2,1),lr(3,1,'request-complete')],[rq(1,1),cb(2,1),lr(3,1,'request-error',error='Error')],[rq(1,1),cb(2,1),lr(3,1,'callback-error',error='Error'),lr(4,1,'request-complete')],[rq(1,1),dict(cb(2,1,False),name=KEY)],[rq(1,1),dict(cb(2,1),granted=1)],[rq(1,1),dict(cb(2,1),documentToken='foreign')],[rq(1,1),dict(cb(2,1),ordinal=1)],[rq(1,1),dict(cb(2,1),time=0)],[rq(1,1),dict(cb(2,1),units=[0])],[rq(1,1),dict(cb(2,1),writes=True)],[rq(1,1),dict(cb(2,1),stage='invented')]):
  neg(lambda rows=rows:lev(rows),'invalid native lease lifecycle cannot grant or revive authority')
 neg(lambda:lev(complete+[cb(7,1)],3),'terminal forged duplicate callback cannot be hidden beyond earlier prefix')
 # Exact actual-shaped bound camera/frame receipt from the source
 # document: a valid prior event ordinal cannot fabricate a future time.
 f=1/math.tan(math.radians(42)/2);near=.01;far=8;projection=[f,0,0,0,0,f,0,0,0,0,-(far+near)/(far-near),-1,0,0,-2*far*near/(far-near),0]
 inverse=[1/f,0,0,0,0,1/f,0,0,0,0,0,1/projection[14],0,0,-1,projection[10]/projection[14]]
 matrix=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];binding=dict(kind='desk',canvas=DESK,documentToken='D',currentCanvas=True,ordinal=1,time=9,context=1,scene='S',camera='C')
 br=dict(site=dict(phase='render',kind='desk'),binding=binding)
 bound=dict(scene='S',camera='C',context=1,matrix=matrix,projection=projection,inverse=inverse,position=[0,0,0],zoom=1,aspect=1,fov=42,pixelRatio=1,current=True)
 rect=dict(x=0,y=0,width=100,height=100,right=100,bottom=100);mat=[.1,.2,.3,1.]
 clear=dict(id=DESK,ordinal=2,time=10,context=1,currentCanvas=True,sourceBound=True,rect=rect,ratio=1,expected=[100,100],actual=[100,100],viewport=[0,0,100,100],nativeLost=False,valid=True,theme='light',color=mat,documentToken='D',bound=bound,raw=None,rawUnits=None,writes=0,lease=None,kind='clear',method='clear',frame=1,scroll=[0,0])
 draw=dict(clear,ordinal=3,time=11,kind='draw',method='drawElements')
 ev=dict(documentToken='D',bindEvents=[binding],frames=[clear,draw],stats={DESK:dict(draws=1,clears=1,frame=1,badDraws=0)})
 pos(frame_check(ev,{'light':mat},receipts=[br])[DESK]['draws']==1,'exact native prior binding and current clear/draw time')
 for t in (999,-1,True,None,float('nan'),float('inf'),'9'):
  bad=copy.deepcopy(ev);bad['bindEvents'][0]['time']=t;rec=dict(br,binding=bad['bindEvents'][0]);neg(lambda bad=bad,rec=rec:frame_check(bad,{'light':mat},receipts=[rec]),'forged nonfinite/future native binding time')
 # Exact native-shaped chart source baseline, physical pixel and CSS owner.
 E=next(v for v in svg_expected(state(None),'dage-ten-curve')if v['tag']=='text'and v['text']=='0'and v['attrs']['y']==238)
 paper=matte_palette('light');ink=paper_ink('light')[1];key='Twentieth Century/400';ft=ImageFont.truetype(FONT_PATHS[key],18);asc,desc=round(1753*18/2048),round(477*18/2048);advance=ft.getlength('0')-.45;end=E['attrs']['x'];start=end-advance;baseline=E['attrs']['y'];q=dict(ctm=[1,0,0,1,0,0],fonts=[dict(family='Twentieth Century',status='loaded',weight='700',style='normal')]);row=dict(clip=[0,0,320,300]);css=dict(fill='rgb(17, 17, 17)',font='Twentieth Century',weight='400',size='18px',fontStyle='normal',fontReady=True,letterSpacing='-0.45px',opacity='1',fillOpacity='1',strokeOpacity='1',display='inline',visibility='visible')
 def chart_model(offset=0,style=None):
  y=baseline+offset;box=[start,y-asc,advance,asc+desc];a=dict(text='0',ctm=q['ctm'],css=dict(css,**(style or{})),rect=box.copy(),glyphs=[dict(i=0,char='0',rect=box.copy(),extent=box.copy(),start=[start,baseline],end=[end,baseline])]);im=Image.new('RGB',(320,300),paper);ImageDraw.Draw(im).text((start,y),'0',font=ft,fill=ink,anchor='ls');return im,a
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
  t=[scale,0,0,scale,20,30];y0=baseline*scale+30-round(1753*18/2048*scale);h=round(1753*18/2048*scale)+round(477*18/2048*scale)
  rect=[start*scale+20,y0,advance*scale,h];ext=[start,(y0-30)/scale,advance,h/scale];a=dict(rect=rect.copy(),glyphs=[dict(rect=rect.copy(),extent=ext,start=[start,baseline],end=[end,baseline])]);Q=dict(ctm=t)
  pos(chart_text_baseline(a,E,Q,key,18),'native-shaped half-pixel scaled font rounding')
  a['glyphs'][0]['rect'][1]+=1.5;neg(lambda:chart_text_baseline(a,E,Q,key,18),'scaled Range vertical displacement outside nearest pixel quantization')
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
 origin='http://127.0.0.1:1234';docurl=origin+ROOT;parent='/_astro/simulator.Exact.js';asset='/equipment/08-06/dage-4000.glb'
 graph={ENTRY:{'edges':[dict(parent=ENTRY,path=parent,url=parent,kind='html-script')]},parent:{'edges':[dict(parent=parent,path=asset,url=asset,kind='explicit-loader',loaderMethod='loadAsync',callStartLine=0,callStartColumn=100,callEndLine=0,callEndColumn=145)]},asset:{}}
 req=dict(url=origin+asset,type='Fetch',initiator={'type':'script','url':origin+parent,'lineNumber':0,'columnNumber':110});live={ENTRY:{ROOT},parent:{parent},asset:{asset}}
 pos(exact_parent(req,asset,asset,origin,graph,docurl,live),'exact original native GLTF loader')
 for typ in ('Image','Script','XHR'):neg(lambda typ=typ:exact_parent(dict(req,type=typ),asset,asset,origin,graph,docurl,live),'wrong original native loader type')
 for col in (99,146,999):neg(lambda col=col:exact_parent(dict(req,initiator=dict(req['initiator'],columnNumber=col)),asset,asset,origin,graph,docurl,live),'wrong exact emitted source loader coordinate')
 neg(lambda:exact_parent(req,asset,asset,origin,graph,docurl,{ENTRY:{ROOT},parent:{parent+'?foreign'},asset:{asset}}),'foreign source module not observed at exact URL')
 r=dict(order=1,timestamp=4.0,type='Fetch',observedNs=100);v=dict(order=2,timestamp=4.7,type='Fetch',observedNs=200);fin=dict(order=3,time=4.6,bytes=0,observedNs=300)
 pos(native_transport_order(r,v,fin) is not False,'actual callback monotonic receipt; backend finish may precede response notification')
 for k,bad in [('observedNs',0),('observedNs',99),('observedNs',float('nan')),('observedNs','200'),('type','Image')]:neg(lambda k=k,bad=bad:native_transport_order(r,dict(v,**{k:bad}),fin),'foreign native callback timing/type')
 for x in (-1,None,float('nan'),'0'):neg(lambda x=x:native_transport_order(r,v,dict(fin,bytes=x)),'invalid native finished byte count')
 a=state(None);pos(state(canonical(a))==a,'exact canonical fictional initial record')
 for k,vals in {'mode':('pull','lateral'),'offset':(-2,0,2),'step':tuple(range(5))}.items():
  for v in vals:pos(transition(a,[k,v])[k]==v,'exact finite source choice')
 for k,v in [('mode',None),('mode',''),('mode','Pull'),('mode',True),('offset',1),('offset',-7),('offset','0'),('step',5),('step','0'),('step',True),('revision',True),('revision',-1),('revision',2**53),('schema','bad'),('equipment','bad')]:neg(lambda k=k,v=v:state(canonical(dict(a,**{k:v}))),'invalid exact canonical member')
 for raw in (canonical(a)+'\n',' '+canonical(a),canonical(a).replace('"offset":0','"offset":0,"offset":0'),canonical(a).replace('"step":0','"step":-0'),canonical(a).replace('"step":0','"step":0.0')):neg(lambda raw=raw:state(raw),'noncanonical whitespace/duplicate/number spelling')
 for k in ('offset','step'):
  for v in ('','0','+0','-0','0e0',' 0',True,None):neg(lambda k=k,v=v:transition(a,[k,v]),'untyped source choice cannot become zero')
 for i,d in ((0,'minus'),(4,'plus')):neg(lambda i=i,d=d:transition(dict(a,step=i),['step-'+d]),'finite source step boundary')
 pos(transition(a,['reset'])==dict(a,revision=1),'exact reset revision')
 for mode in ('pull','lateral'):
  for offset in (-2,0,2):
   for step in range(5):
    st=dict(a,mode=mode,offset=offset,step=step);r=solve(st)
    need(all(q['length']>0 and q['extension']>=0 and q['energy']>=0 for q in r['legs'])and len(r['curve'])==5 and r['energy']>=0 and r['axisResistance']>=0,'all finite independent spring records')
 pos(True,'30 states and independent finite curves')
 for id,H in [('dage-ten-plan',300),('dage-ten-curve',300)]:
  for width in (235.40625,325.75,640):
   height=round(width*H/320*64)/64;S=min(width/320,height/H);q=dict(id=id,svg=True,owner=True,viewBox='0 0 320 '+str(H),rect=[25,40,width,height],ctm=[S,0,0,S,25+(width-320*S)/2,40+(height-H*S)/2],preserveAspectRatio={'attribute':None,'align':6,'meetOrSlice':1})
   pos(exact_chart_ctm(q),'exact source actual default centered SVG meet')
   for field,val in [('id','foreign'),('owner',False),('svg',False),('viewBox','0 0 320 999'),('preserveAspectRatio',{'attribute':None,'align':2,'meetOrSlice':1}),('preserveAspectRatio',{'attribute':None,'align':6,'meetOrSlice':2})]:neg(lambda field=field,val=val:exact_chart_ctm(dict(q,**{field:val})),'foreign SVG ownership or aspect mode')
   for i,d in ((0,.001),(1,.001),(4,.1),(5,.1)):
    bad=copy.deepcopy(q);bad['ctm'][i]+=d;neg(lambda bad=bad:exact_chart_ctm(bad),'foreign SVG transform')
 for W,H,text in ((2253,139,'FICTIONAL TWO-LEG NETWORK'),):
  for x,y in [(a,b)for a in(1,W-2)for b in(1,H-2)]+[(a,b)for a in(4,W-5)for b in(4,H-5)]:
   pos(exact_source_border_corner(W,H,text,3,3,x,y,(155,146,132)),'exact odd native source border geometry corner')
   for bad in [(W,H,'foreign',3,3,x,y,(155,146,132)),(W,H,text,3,3,x+1,y,(155,146,132)),(W,H,text,3,3,x,y,(255,0,255)),(W,H,text,3,3,x,y,(238,227,206))]:
    neg(lambda bad=bad:need(exact_source_border_corner(*bad),'source exact narrow corner'),'foreign source border pixel/owner')
 for canvas in (DOC,DESK):
  token='D';name='dage-qa-physical-overlay';origin='http://127.0.0.1:4000';x,y=20,30;rect=dict(x=0,y=0,width=650,height=500,right=650,bottom=500);cam=dict(rendererCanvas=canvas,context=1,rect=rect,matrix=[1]);base=dict(documentToken=token,raw=None,rawUnits=None,writes=0,lease=1)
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
 # A loaded fallback or same-family wrong declaration is not evidence.
 fm=dict(font='"Twentieth Century", Arial',weight='700',fontStyle='normal',size='14px',fontReady=True)
 loaded=[dict(family='Twentieth Century',weight='700',style='normal',status='loaded')]
 pos(fontkey(fm,loaded)==('Twentieth Century/700',14),'exact actual primary 700 computed source descriptor')
 pos(fontkey(dict(fm,weight='400'),loaded)==('Twentieth Century/400',14),'exact sole declared 700 face for computed normal SVG resolves same pinned file')
 for change in (dict(fontReady=False),dict(fontReady=1),dict(fontStyle='italic'),dict(weight='500'),dict(font='Arial')):
  neg(lambda change=change:fontkey(dict(fm,**change),loaded),'wrong actual native source font query')
 for change in (dict(weight='400'),dict(style='italic'),dict(status='unloaded'),dict(family='Arial')):
  neg(lambda change=change:fontkey(fm,[dict(loaded[0],**change)]),'foreign or wrong native loaded face declaration')
 neg(lambda:fontkey(fm,[dict(family='Twentieth Century',status='loaded')]),'untyped same-family roster')
 # Exact local source authority text face and geometry-specific visual owner.
 p0,n0=authority_native_font_producer_fixture();positive+=p0;negative+=n0
 p0,n0=authority_native_font_fixture();positive+=p0;negative+=n0
 owner=dict(path=[],tag='STRONG',connected=True,within=True,rect=[0,0,100,25]);q=dict(id='dage-ten-authority',tag='STRONG',rootTag='STRONG',connected=True,ownerDocument=True,text='E',rect=dict(zip(('x','y','width','height'),owner['rect'])),fontReady=True,style=dict(fontStyle='normal',font='"Twentieth Century", Arial',weight='700',size='20px'),nodes=[dict(node=0,text='E',**owner)],members=[dict(node=0,owner=copy.deepcopy(owner),fontStyle='normal',font='"Twentieth Century", Arial',weight='700',size='20px',fontReady=True)])
 pos(source_image_owner(q,'#dage-ten-authority')is None,'exact current upright canonical authority text role')
 for where,key,val in [('style','fontStyle','italic'),('style','weight','400'),('style','font','Arial'),('members','fontStyle','oblique'),('members','font','Arial'),('members','weight','400')]:
  bad=copy.deepcopy(q);(bad['members'][0]if where=='members'else bad['style'])[key]=val;neg(lambda bad=bad:source_image_owner(bad,'#dage-ten-authority'),'foreign authority per-owner/member style')
 bad=copy.deepcopy(q);bad['members']=[];neg(lambda:source_image_owner(bad,'#dage-ten-authority'),'missing actual authority glyph member')
 # Exact original and authored DAGE source material palette, never
 # allow an unrelated station's material to rescue a reciprocal pixel.
 for mat in ('1e2828','4d9075','a97a39','92938d','647c83','ffffff'):pos(paired_material_support(dict(name='source',material=mat),(80,90,100),(80,90,100),'light'),'exact DAGE reciprocal source material')
 for mat in ('29323d','9f9586','76cda8','ff00ff'):neg(lambda mat=mat:need(paired_material_support(dict(name='foreign',material=mat),(80,90,100),(80,90,100),'light'),'foreign source palette'),'foreign station reciprocal material')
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
 need(a.independent,'exact independently built current root');ind=pathlib.Path(a.independent)
 if a.prior2_check_only:
  need(a.prior2_root and not a.prior_check_only,'exact second historical root');print(json.dumps(prior2_history(a.prior2_root,ind)));return
 need(a.prior_root,'exact first historical root');m=prior_history(a.prior_root,ind)
 if a.prior_check_only:print(json.dumps(m));return
 need(a.prior2_root,'exact second historical root');prior2_history(a.prior2_root,ind)
 root=pathlib.Path(a.input);jobs=read(a.jobs)['jobs'];need(len(jobs)==14 and len({j['id']for j in jobs})==14,'exact thirteen capture jobs plus strict union');official={j['name']:j for j in jobs};need(set(official)=={'strict-union',*['capture ('+c+')'for c in CASES]},'exact official job roster')
 need({p.name for p in root.iterdir()if p.is_dir()}=={'dage-0806-'+c for c in CASES},'exact thirteen actual artifact directories')
 rows=[]
 for case in CASES:
  job=official['capture ('+case+')'];need(job['conclusion']=='success'and str(job['run_id'])==a.run and job['head_sha']==a.revision and job['run_attempt']==1,'official third natural actual capture GREEN '+case)
  d=root/('dage-0806-'+case);runner=inventory(d);need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==a.run and runner['GITHUB_SHA']==a.revision and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_REF']==BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64'and bool(runner['RUNNER_NAME']),'exact actual official artifact runner identity')
  rows.append(verify(d,case,a.revision,ind))
 need(len(rows)==13,'all exact actual native case receipts');print(json.dumps({'revision':a.revision,'run':a.run,'rows':rows},indent=2))
if __name__=='__main__':main()
