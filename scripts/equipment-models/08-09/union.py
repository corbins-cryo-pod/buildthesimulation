"""Independent additive actual-native QA verifier. No instrument or biological claim."""
import argparse,base64,copy,functools,gzip,struct,hashlib,io,json,math,pathlib,re,sys,urllib.parse,subprocess,zipfile
from fontTools.ttLib import TTFont
from collections import Counter
from PIL import Image,ImageDraw,ImageFont
from ray import nearest,nearest_documentary,ray as independent_ray,project,point
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/08-09/review/';ENTRY=ROOT+'index.html'
BRANCH='refs/heads/equipment/qa-08-09-hlt160-first-1d2c56'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BASE_TREE='be02ea4d232a3c6db5989f4f9feedb3854cdd550';SOURCE_TREE='080e28a371cd4c4fa9c45088b5f7320075ecaabf'
SOURCE_COMMIT='1d2c56e960c54726217a35e93b740ba7c5c3c195'
PREVIOUS_SOURCE_COMMIT='c8f3c446f5e1c94f9157ebc2f04cb2cb9840f901';PREVIOUS_SOURCE_TREE='852c6d182d400b6b62b89e3ed6d34dcca0a8ca2a'
KEY='bts.equipment.08-09.comparison-review.v1';DOC='hlt-doc-model';DESK='hlt-cmp-model'
PEER=b'<!doctype html><meta charset="utf-8"><title>Balzers HLT 160 QA independent peer</title><p>Independent storage peer only.</p>\n'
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
MODES=('low','near','high');OFFSETS=(-2,0,2);STEPS=(0,1,2,3,4)
SCHEMA='bts.hlt160.comparison-review.v1'
CARDS={'low':(3,4,4,5,4),'near':(7,8,9,8,8),'high':(11,12,13,12,12)}
def state(raw):
 if raw is None:return dict(schema=SCHEMA,equipment='08-09',revision=0,mode='low',offset=0,step=0)
 need(type(raw)is str,'canonical fictional sample state');s=json.loads(raw,object_pairs_hook=unique_pairs)
 need(type(s)is dict and list(s)==['schema','equipment','revision','mode','offset','step']and s['schema']==SCHEMA and s['equipment']=='08-09'and type(s['revision'])is int and 0<=s['revision']<=2**53-1 and s['mode']in MODES and type(s['offset'])is int and s['offset']in OFFSETS and type(s['step'])is int and s['step']in STEPS and canonical(s)==raw,'strict canonical fictional sample fields');return s
def transition(s,a):
 need(type(a)is list and 1<=len(a)<=2 and s['revision']<2**53-1,'exact typed fictional comparison action');v=copy.deepcopy(s);v['revision']+=1;k=a[0]
 if k in('mode','offset','step'):need(len(a)==2,'exact value action');v[k]=a[1]
 elif k in('step-minus','step-plus'):need(len(a)==1,'exact step action');v['step']+=1 if k=='step-plus'else-1
 elif k=='reset':need(len(a)==1,'exact reset');v=dict(state(None),revision=v['revision'])
 else:need(False,'unsupported fictional comparison action')
 return state(canonical(v))
def measure(mode,offset,step):
 values=CARDS[mode];baseline=3+offset;count=step+1;total=sum(values[:count]);return dict(baseline=baseline,count=count,total=total,mean=total/count,lower=(total-count)/count,upper=(total+count)/count,decision='Below reference'if total+count<8*count else'Above reference'if total-count>8*count else'Overlaps reference',rows=[dict(index=i+1,raw=v+baseline,baseline=baseline,corrected=v,included=i<count)for i,v in enumerate(values)],intervalHalfWidth=1,reference=8)
def solve(s):
 r=measure(s['mode'],s['offset'],s['step']);curve=[]
 for step in STEPS:
  a=measure(s['mode'],s['offset'],step);curve.append(dict(step=step,**{k:a[k]for k in ('count','mean','lower','upper','decision')}))
 return dict(**r,curve=curve,model='Five predeclared integer samples plus synthetic baseline. Exact subtraction followed by the selected prefix mean and fixed illustrative ±1 interval; strict interval relation to reference eight.',scope='Dimensionless fictional arithmetic only. No actual detector signal, gas or vacuum handling, calibration, measurement, settings, procedure, time, physical units or material qualification.',measured=False,calibrated=False)
def report(s):return dict(schema='bts.hlt160.comparison-report.v1',equipment='08-09',revision=s['revision'],parameters={k:s[k]for k in ('mode','offset','step')},**solve(s),note='Derived fictional comparison, not a portable state or physical result.')
DIRECT_PARTS={"0":["Cabinet, fascia and maker badge","whole"],"2":["Right recessed side panel","side"],"4":["Support feet","feet"],"8":["Top test-port silhouette","port"],"21":["Ribbed left-hand housing","coil"],"44":["Offset remote housing and mount","control"],"46":["Remote upper cap and paired key-face detail","remote-top"],"47":["Remote meter face and passive scale detail","control"],"50":["Remote front key silhouettes","control"],"55":["Three original lamp silhouettes","control"],"65":["Rear closed outlines","rear"],"69":["Removable inert teaching capsule","port"],"73":["Parked side cord silhouette","cord"]}
HISTORY_PARTS={"0":["Historical badges and model identity","whole"],"1":["Historical blind dry pads","port"],"3":["Historical rear cooling-slat detail","rear"],"21":["Historical feet","whole"],"25":["Historical molded enclosure and fascia","whole"],"26":["Historical upper display and cover","top"],"27":["Historical left cord recess and coil","coil"],"29":["Historical remote key silhouettes","control"],"36":["Historical dry capped interface and retainer","port"],"37":["Historical visible top fasteners","port"],"44":["Historical side service panel outlines","side"],"61":["Historical remote meter and scale marks","control"],"80":["Historical rear enclosure fasteners","rear"],"84":["Historical upper port recess","port"],"85":["Historical cylindrical remote and cap","control"],"97":["Historical inert reference token","top"]}
def parts(asset):
 need(asset in('direct','history'),'exact source asset');return DIRECT_PARTS if asset=='direct'else HISTORY_PARTS
def preview_key(g):
 need(all(g.get(k)in('true','false')for k in('lidPreview','guardPreview','loadPreview'))and g.get('flipPreview')in(None,'false'),'exact native authored detail/underside mask/capsule state')
 return ''.join('1'if g[k]=='true'else'0'for k in('lidPreview','guardPreview','loadPreview'))
def layout_key(s):return ':'.join(str(s[k])for k in ('mode','offset','step'))
def table_values(s):return [['Sample '+str(x['index']),str(x['raw']),str(x['baseline']),str(x['corrected']),'Included'if x['included']else'Outside prefix']for x in solve(s)['rows']]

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
  t=mesh['texture'];c=t['call'];need(t['calls']==[c],'exact authored single-line source texture call roster');chain=[t['paint'],t['border'],*c['measureHistory'],c]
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
def desk_dynamic(w,s,r):
 n=w['name'];matrix=w['matrix'][:];inverse=w['inverse'][:];material=w['material'];owner=w['owner']
 q=re.fullmatch(r'(Raw|Corrected) sample bar ([1-5])',n)
 if q:
  kind,i=q.groups();row=r['rows'][int(i)-1];value=row['raw'if kind=='Raw'else'corrected'];factor=.68/18;sx=value*factor;x=-.29+sx/2;matrix[0]=sx;matrix[12]=x;inverse[0]=1/sx;inverse[12]=-x/sx
 elif re.fullmatch(r'Current window marker [1-5]',n):
  material='d6ad6a'if r['rows'][int(n[-1])-1]['included']else'968b77'
 elif n.startswith(('Mode ','Offset ','Key ')):
  selected=n=='Mode '+s['mode']or n=='Offset '+str(s['offset']);limited=n=='Key step-minus'and s['step']==0 or n=='Key step-plus'and s['step']==4
  material='d6ad6a'if selected else'968b77'if limited else'9c8060'
 return matrix,inverse,material,owner
def geom_check(actual,expected):
 rows=actual['meshes'];asset=geometry_asset(actual);need(asset in('direct','history','desk'),'current source geometry kind');want=expected['directVariants'][preview_key(actual)]if asset=='direct'else expected['geometry'][asset]
 need(len(rows)==len(want)and len({m['uuid']for m in rows})==len(rows)and len({tuple(m['path'])for m in rows})==len(rows),'complete unique actual source mesh and path roster')
 s=state(actual['raw'])if asset=='desk'else None;r=solve(s)if s else None;textures=expected['texts']if s else {}
 for m,w in zip(rows,want):
  n=w['name'];need(m['path']==w['path']and m['visible']is w['visible']and m['ancestorVisible']is w['ancestorVisible']and m['name']==n and m['originalName']==w['originalName']and m['itemSize']==w['itemSize']==3 and m['side']==w['side']and m['index']==w['index']and m['materialName']==w['materialName']and m['transparent']is w['transparent']and equal_numeric(m['opacity'],w['opacity'])and m['glazing']is w['glazing'],'exact source mesh primitive/material/visibility/pass-through '+n)
  matrix,inverse,material,owner=desk_dynamic(w,s,r)if s else(w['matrix'],w['inverse'],w['material'],w['owner'])
  need(m['position']==w['position']and m['positionFloat32LE']==w['positionFloat32LE']and m['positionF32']==w['positionF32']and m['uv']==w['uv']and equal_numeric(m['matrix'],matrix)and equal_numeric(m['inverse'],inverse)and m['material']==material and m['owner']==owner and m['ownerOrder']==w['ownerOrder'],'exact native source raw position bytes/UV/transform/material/action '+n)
  if m['positionFloat32LE']is not None:
   import struct
   b=base64.b64decode(m['positionFloat32LE'],validate=True);need(len(b)==4*len(m['position'])and list(struct.unpack('<'+'f'*len(m['position']),b))==m['position']and m['positionF32']==dict(encoding='f32le',count=len(m['position']),bytes=len(b),base64=m['positionFloat32LE'],sha256=SHA(b)),'native exact little-endian typed Float32 source coordinate bytes')
  if n in textures:texture_pixels(m['texture'],m['uuid'],textures[n])
  elif asset=='history'and m['path']==[0,0,106]:
   t=m['texture'];need(n=='mesh_106'and m['owner']=='26'and type(t)is dict and [t['width'],t['height']]==[680,246]and t['sourceMesh']==m['uuid'] and type(t['texture'])is str and bool(t['texture'])and t['sourceImage']is True and type(t['bitmapIdentity'])is int and t['bitmapIdentity']>0 and t['imageBitmap']is True and t['colorSpace']=='srgb'and t['flipY']is False,'exact one actual original historical native embedded texture owner')
  else:need(m.get('texture')is None,'no foreign source texture '+n)
 if asset=='desk':texture_roster(actual,expected)
 return want


def camera_check(c,kind):
 need(c['kind']==kind and c['rendererCanvas']==(DOC if kind=='documentary'else DESK)and c['nativeLost']is False and type(c['context'])is int,'exact actual renderer owner')
 b=c['rect'];need(all(math.isfinite(b[k])for k in ('x','y','width','height','right','bottom'))and b['width']>0 and b['height']>0 and equal_numeric(b['right'],b['x']+b['width'])and equal_numeric(b['bottom'],b['y']+b['height']),'exact native CSS rectangle')
 need(c['backing']==[math.floor(b['width']*c['pixelRatio']),math.floor(b['height']*c['pixelRatio'])]and min(c['backing'])>0 and equal_numeric(c['aspect'],b['width']/b['height'])and c['zoom']==1 and 0<c['pixelRatio']<=1.6,'native backing and fractional projection')
 near,far=(.006,15)if kind=='documentary'else(.01,8);need((38 if kind=='documentary'else 42)<=c['fov']<180,'actual bounded adapted perspective')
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
DIRECT_VIEWS={"whole":[[0.85,0.74,1.13],[0,0.29,0.025]],"port":[[-0.23,0.9,0.46],[-0.117,0.54,0.03]],"coil":[[-0.78,0.58,0.49],[-0.26,0.36,0.035]],"control":[[0.25,0.46,0.53],[0.158,0.365,0.165]],"remote-top":[[0.22,0.71,0.35],[0.158,0.5,0.143]],"side":[[0.8,0.4,0.3],[0.262,0.23,0]],"top":[[0.4,1.1,0.54],[0,0.52,0.02]],"rear":[[0.75,0.63,-1.05],[0,0.275,-0.09]],"feet":[[0.55,-0.22,0.65],[0,0.012,0]],"cord":[[-0.27,0.72,0.32],[-0.242,0.472,0.07]]}
DIRECT_BOUNDS={"whole":[[-0.31,0,-0.135],[0.267,0.597,0.191]],"port":[[-0.193,0.49,-0.03],[-0.036,0.597,0.09]],"coil":[[-0.31,0.225,-0.025],[-0.197,0.51,0.12]],"control":[[0.111,0.225,0.101],[0.207,0.51,0.192]],"remote-top":[[0.116,0.475,0.101],[0.2,0.51,0.185]],"side":[[0.258,0.042,-0.113],[0.267,0.434,0.105]],"top":[[-0.31,0.475,-0.135],[0.266,0.597,0.191]],"rear":[[-0.26,0,-0.135],[0.267,0.506,-0.129]],"feet":[[-0.26,0,-0.13],[0.26,0.03,0.13]],"cord":[[-0.286,0.435,0.025],[-0.197,0.509,0.12]]}
HISTORY_VIEWS={"whole":[[0.83,1.62,0.48],[0,1.205,-0.65]],"port":[[-0.24,1.81,-0.2],[-0.116,1.45,-0.624]],"coil":[[-0.75,1.58,-0.08],[-0.23,1.32,-0.568]],"control":[[0.3,1.42,-0.12],[0.205,1.3,-0.53]],"side":[[0.82,1.34,-0.34],[0.262,1.17,-0.69]],"top":[[0.34,1.99,-0.22],[-0.02,1.45,-0.67]],"rear":[[0.65,1.52,-1.78],[0,1.18,-0.81]]}
HISTORY_BOUNDS={"whole":[[-0.261,0.921,-0.813],[0.269,1.493,-0.491]],"port":[[-0.192,1.4,-0.688],[-0.04,1.494,-0.556]],"coil":[[-0.262,1.205,-0.628],[-0.165,1.454,-0.522]],"control":[[0.149,1.156,-0.589],[0.254,1.433,-0.49]],"side":[[0.253,0.967,-0.8],[0.27,1.381,-0.596]],"top":[[-0.192,1.4,-0.802],[0.15,1.494,-0.556]],"rear":[[-0.255,0.94,-0.813],[0.261,1.35,-0.806]]}
DESK_VIEWS={'overview':([.85,.92,1.16],[0,.10,-.02]),'cards':([.015,1.53,.47],[0,.10,-.02])}
DESK_BOUNDS={k:[[-.62,0,-.58],[.62,.24,.52]]for k in DESK_VIEWS}
def preset(c,kind,view):
 asset=c.get('asset');need(kind=='desk'or asset in('direct','history'),'exact source camera asset');poses=DIRECT_VIEWS if kind=='documentary'and asset=='direct'else HISTORY_VIEWS if kind=='documentary'and asset=='history'else DESK_VIEWS;need(view in poses,'exact current view preset')
 B=DIRECT_BOUNDS[view]if poses is DIRECT_VIEWS else HISTORY_BOUNDS[view]if poses is HISTORY_VIEWS else DESK_BOUNDS[view]
 return poses[view],B
def check_preset(c,kind,view,expected):
 camera_check(c,kind);(p,target),B=preset(c,kind,view);z=normalized(sub(p,target));x=normalized(cross([0,1,0],z));y=cross(z,x);t=0
 for X in (B[0][0],B[1][0]):
  for Y in (B[0][1],B[1][1]):
   for Z in (B[0][2],B[1][2]):
    v=sub([X,Y,Z],p);depth=-sum(a*b for a,b in zip(v,z));need(depth>0,'exact source frame depth');t=max(t,abs(sum(a*b for a,b in zip(v,x)))/(depth*c['aspect']),abs(sum(a*b for a,b in zip(v,y)))/depth)
 f=max(38 if kind=='documentary'else 42,math.degrees(2*math.atan(t/.88)))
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
   need(type(ordinal)is int and ordinal>1 and type(when)in(int,float)and math.isfinite(when)and when>=e['initialTime'] and unit==units(raw)and type(writes)is int and writes==sum(w['ordinal']<ordinal for w in e['writes']),'exact own native observation raw units/time/write prefix '+name)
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
    boot=e['bootstrap'];checks.append((e['timeOrigin']+boot['time'],boot['raw'],token,boot['ordinal'],'native pre-source bootstrap'))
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
    for q in e['nativeBlobResponses']+e['nativeBitmaps']:
     observe(e,token,q,'native historical bitmap operation',unitsKey='units');observe(e,token,q['result'],'native historical bitmap object result',unitsKey='units')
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
def verify_snap(s,case,transport):
 _,d,ev=doc(transport,s);need(s['executionContext']==d['terminal']['executionContext'],'exact snapshot current default execution context');need(s['rawUnits']==units(s['raw'])and type(s['ordinal'])is int and s['writes']==sum(w['ordinal']<s['ordinal']for w in ev['writes']),'exact native raw/write prefix')
 if s['url'].endswith('/qa-peer.html'):return
 l=s['ledger'];q=s['documentary']
 need(l['step'] is not None and l['mode'] is not None and l['offset'] is not None,'current retained native source review snapshot has its exact source controls; only separate peer page may omit')
 if q['part']not in(None,''):
  need(q['assetMode']in('direct','history')and q['part']in parts(q['assetMode'])and q['partInfo'].startswith(parts(q['assetMode'])[q['part']][0]+' · ')and q['labelText']==parts(q['assetMode'])[q['part']][0],'exact current documentary source identity')
  if q['ready']is None:need(q['labelHidden']is True,'no current native floating label while documentary frame held')
  history=q['assetMode']=='history'or q['ready']is None;need(q['lidDisabled']is history and q['loadDisabled']is history,'exact direct-only documentary passive cover and capsule controls')
  if q['assetMode']=='history':need(q['guardPreview']=='false','no source underside mask on historical asset')
  if q['ready']=='true':need(q['guardPreview']==str(q['assetMode']=='direct'and 'Underside inspection: original toe guard visually hidden'in q['asset']).lower(),'exact source disclosed underside visual mask')
 if l['reading']=='No verified comparison record.':
  need(case=='integrity'and s['raw']=='wrong\x00\ud800\n'and l['authority']=='Read only'and l['modelHidden']is True and l['chartHidden']is True and l['chartHiddenB']is True and l['mode']==l['offset']==l['step']==''and l['records']==[] and l['comparison']=='Current mean and interval unknown.'and l['selection']=='No current fictional comparison.'and l['chartNote']=='Current fictional comparison unavailable. No chart is inferred.'and all(l[k] is True for k in ('controls','save','report','file','minus','plus'))and s['graphics'][DESK].get('draws',0)==0,'initial corrupt native source explicitly unknown');return
 last=l['reading'].startswith('Last verified snapshot, not current · ')
 if last:
  need(l['authority']=='Read only'and l['chartNote']=='Last verified comparison only; current record unknown.'and l['modelHidden']is False,'last verified source geometry explicitly not current')
  changes=[x for x in ev['events']if x['type']=='storage'and x['stage']=='early'and x['ordinal']<s['ordinal']and x['trusted']is True and x.get('storageLocal')is True and x.get('key')==KEY and x.get('targetWindow')is True];need(changes,'last verified requires actual native peer/retirement')
  owned=[x for x in changes if x.get('lease')is not None and x['lease']==lease_at(ev,x['ordinal'])];v=state((owned[0]if owned else changes[-1])['oldValue'])
 else:v=state(s['raw'])
 r=solve(v);prefix='Last verified snapshot, not current · 'if last else''
 need(l['modelHidden']is False and l['chartHidden']is False and l['chartHiddenB']is False and tuple(l[k]for k in ('mode','offset','step'))==tuple(str(v[k])for k in ('mode','offset','step')),'exact current source selectors')
 need(l['reading']==prefix+v['mode'].upper()+' sample card · bias '+str(v['offset'])+' · prefix '+str(r['count'])+' · revision '+str(v['revision']),'exact independent fictional comparison readout')
 need(l['comparison']==prefix+'Corrected mean '+format(r['mean'],'.3f')+' · illustrative interval ['+format(r['lower'],'.3f')+', '+format(r['upper'],'.3f')+']','exact independent corrected prefix and interval')
 need(l['selection']==prefix+r['decision']+' · unitless reference eight, no measured signal.'and l['records']==table_values(v),'exact fictional decision and all five source arithmetic rows')
 if not last:need(l['chartNote']=='Five predetermined integer samples. The selected prefix contains '+str(r['count'])+' of five; the fixed illustrative interval is not a confidence interval.','exact current source chart note')
 admitted=l['authority']=='Exclusive writer';need(l['minus']is(not admitted or v['step']==0)and l['plus']is(not admitted or v['step']==4),'exact native source window control boundaries')
 if admitted:need(not last and all(l[k]is False for k in ('controls','save','report','file'))and s['lease']==lease_at(ev,s['ordinal'])and s['lease']is not None and len([x for x in s['locks']['held']if x['name']==KEY and x['mode']=='exclusive'])==1,'sole actual current exclusive writer')
 else:need(l['authority']=='Read only'and all(l[k]is True for k in ('controls','save','report','file')),'native read-only controls')
def frame_bindings(ev,receipts):
 expected=ev['bindEvents'];need(type(expected)is list and type(receipts)is list and len(expected)==len(receipts),'exact native renderer binding roster')
 by={};seen=set();previousOrdinal=0;previousTime=-1
 for b in expected:
  k=b['kind'];i=DOC if k=='documentary'else DESK
  need(k in('documentary','desk')and b['canvas']==i and i not in by and b['documentToken']==ev['documentToken']and b['currentCanvas']is True and b['ownersMap'] is True and b['glazingSet'] is (k=='documentary') and type(b['ordinal'])is int and b['ordinal']>previousOrdinal and b['ordinal']not in seen and type(b['time'])in(int,float)and math.isfinite(b['time'])and b['time']>=0 and b['time']>=previousTime and type(b['context'])is int and b['context']>0 and all(type(b[x])is str and bool(b[x])for x in ('scene','camera')),'exact unique native current WebGL document/scene/camera/canvas binding')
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
    # Both exact HLT160 donors are fetched by the original checkedAsset()
    # registry lookup, then independently length/hash checked before parsing.
    # The sole independently compiled relation is the finite frozen two-key
    # registry; literal fetches or Three vendor loadAsync are not equivalent.
    models={'/equipment/08-09/hlt160.glb':('direct','092656c80f0bed4857309bb369443dc3407ea5041e4ee4a5dc05cc7a8a58b062'),'/simulations/crystal-palace/working-models/08-09.glb.gz':('history','ad6ee76cdfe2b74582783057b7df8776f6d41fa8f4696ac6054321b3d7a5d25f')}
    method=e.get('loaderMethod');valid=typ=='explicit-loader'and method=='fetch' and path in models and (e.get('assetKey'),e.get('registrySha256'))==models[path] and e.get('raw')==e['url']==path and parent.startswith('/_astro/') and parent.endswith('.js') and re.fullmatch(r'[0-9a-f]{64}',e.get('functionSha256',''))is not None and all(type(e.get(k))is int and e[k]>=0 for k in ('registryLine','registryColumn'))
    # checkedAsset directly invokes the unwrapped global fetch. Only
    # the immediate native synchronous CDP top call frame can own this
    # source call; flattened ancestor/async or initiator.url rows may
    # not rescue a different physical caller.
    stack=i.get('stack');top=stack.get('callFrames')if type(stack)is dict else None
    if not valid or r['type']!='Fetch' or type(top)is not list or not top or type(top[0])is not dict or f is not top[0]:continue
    loc=(f.get('lineNumber'),f.get('columnNumber'));start=(e.get('callStartLine'),e.get('callStartColumn'));end=(e.get('callEndLine'),e.get('callEndColumn'));need(all(type(x)is int for x in (*start,*end)),'exact parsed loader call location');
    if all(type(x)is int for x in loc)and start<=loc<end:return True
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
  if kind=='other'and not frames and r['type']=='Image'and typ=='html-image'and parent==ENTRY and ROOT in live.get(ENTRY,set())and path in('/equipment/08-09/front.svg','/equipment/08-09/work.svg'):return True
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
 q=candidates[0];url=re.escape(origin+q['file']);lines=stack.splitlines()
 need(len(lines)>=2 and lines[0]=='Error'and all(re.fullmatch(r'\s+at\s+.+',line)for line in lines[1:]),'actual native V8 source operation stack')
 found=[]
 for line in lines[1:]:
  r=(re.fullmatch(r'\s+at [^()\n]+ \('+url+r':(\d+):(\d+)\)',line)or re.fullmatch(r'\s+at '+url+r':(\d+):(\d+)',line))
  if r:found.append(tuple(map(int,r.groups())))
 need(any(l==q['line']+1 and q['column']+1<=c<=q['column']+len(q['call'])+1 for l,c in found),'actual anchored native V8 frame at exact independently compiled source operation site')
 return True
HISTORY_PATH='/simulations/crystal-palace/working-models/08-09.glb.gz'
HISTORY_PATH='/simulations/crystal-palace/working-models/08-09.glb.gz'
EMBEDDED_SHA='048c1741ccd3154eec7f95f90250467571bbde156c7bc485fae2d1a1bfc437d5'
EMBEDDED_LEN=19196
def source_embedded(path):
 raw=pathlib.Path(path).read_bytes()
 if path.endswith('.gz'):raw=gzip.decompress(raw)
 need(len(raw)>=28 and raw[:4]==b'glTF'and struct.unpack_from('<I',raw,4)[0]==2 and struct.unpack_from('<I',raw,8)[0]==len(raw),'exact original GLB framing')
 size,kind=struct.unpack_from('<II',raw,12);need(kind==0x4e4f534a and size<=len(raw)-28,'exact GLB JSON chunk');meta=json.loads(raw[20:20+size])
 binsize,binkind=struct.unpack_from('<II',raw,20+size);need(binkind==0x004e4942 and 28+size+binsize==len(raw),'exact original GLB BIN framing')
 if not path.endswith('.gz'):need(not meta.get('images',[]),'original direct HLT metric GLB has no embedded image');return None
 need(meta['images']==[dict(mimeType='image/png',bufferView=347)]and meta['textures']==[dict(sampler=0,source=0)],'exact single original closed historical embedded PNG definition')
 view=meta['bufferViews'][347];need(view==dict(buffer=0,byteOffset=1146816,byteLength=EMBEDDED_LEN),'exact source embedded byte interval')
 n=meta['nodes'][106];need(n['mesh']==106 and meta['meshes'][106]['primitives'][0]['material']==15 and meta['materials'][15]['pbrMetallicRoughness']['baseColorTexture']==dict(index=0,texCoord=0),'exact original historical node106/primitive/material texture owner')
 png=raw[28+size+view['byteOffset']:28+size+view['byteOffset']+view['byteLength']]
 need(len(png)==EMBEDDED_LEN and SHA(png)==EMBEDDED_SHA and Image.open(io.BytesIO(png)).format=='PNG' and Image.open(io.BytesIO(png)).size==(680,246),'exact original embedded PNG content/type/native dimensions')
 return png
def embedded_blob_receipt(ev,origin,sites,live):
 source_embedded('public/equipment/08-09/hlt160.glb');png=source_embedded('public'+HISTORY_PATH)
 need(type(ev['blobs'])is list and all(type(q)is dict and q.get('type')in('application/json','image/png')for q in ev['blobs']),'exact native HLT source Blob MIME roster')
 need(len({q['url']for q in ev['blobs']})==len(ev['blobs']) and len({q['ordinal']for q in ev['blobs']})==len(ev['blobs']) and all(q['documentToken']==ev['documentToken'] and re.fullmatch(re.escape('blob:'+origin+'/')+r'[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}',q['url'])for q in ev['blobs']),'unique actual current-document native source Blob URLs/ordinals')
 rows=[q for q in ev['blobs']if q['type']=='image/png'];need(len(rows)==(1 if HISTORY_PATH in live else 0),'exact single historical source original PNG Blob and no direct synthetic image')
 out={}
 for q in rows:
  need(re.fullmatch(re.escape('blob:'+origin+'/')+r'[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}',q['url'])and type(q['size'])is int and q['size']==EMBEDDED_LEN and q['units']==units(q['raw'])and q['url']not in out and type(q['ordinal'])is int and q['ordinal']>1 and q['documentToken']==ev['documentToken'],'exact current native original historical embedded Blob URL/bytes')
  raw=base64.b64decode(q['base64'],validate=True);need(raw==png and SHA(raw)==EMBEDDED_SHA,'exact retained original GLB PNG bytes, not arbitrary image digest')
  immediate_source_stack(q['stack'],origin,next(x for x in sites if x['phase']=='embeddedBlob'and x['kind']=='vendor'),'url')
  rev=q.get('revocations',[]);need(len(rev)==1 and rev[0]['documentToken']==ev['documentToken']and type(rev[0]['ordinal'])is int and q['ordinal']<rev[0]['ordinal'] and q['time']<=rev[0]['time'],'actual original native loader Blob one current document revocation')
  out[q['url']]=q
 return out
def embedded_resource(r,v,fin,a,b,origin,build,docurl,live,q,frame):
 need(q and r['url']==q['url']==v['url']and r['method']=='GET'and r['type']==v['type']=='Fetch'and v['status']==200 and r['loaderId']==v['loaderId']==frame['loaderId']and r['frameId']==v['frameId']==frame['id']and r['documentURL']==docurl,'exact original bitmap native request context and class')
 native_transport_order(r,v,fin)
 need(a.get('path')==b.get('path')=='source-embedded-png-'+EMBEDDED_SHA and dict(bytes=a.get('bytes'),sha256=a.get('sha256'))==dict(bytes=b.get('bytes'),sha256=b.get('sha256'))==dict(bytes=EMBEDDED_LEN,sha256=EMBEDDED_SHA)and a.get('representation')=='base64','exact received original embedded PNG body')
 sites=[(k,v['bitmapFetch'])for k,v in build.items()if 'bitmapFetch'in v];need(len(sites)==1,'one exact native source Three ImageBitmapLoader Fetch site')
 path,site=sites[0];need(site['file']==path and path.startswith('/_astro/three.core.')and path.endswith('.js')and path in live and path in live[path]and re.fullmatch(r'[0-9a-f]{64}',site['functionSha256']),'actual same-document native exact pinned vendor compiled source loaded')
 i=r['initiator'];stack=i.get('stack');top=stack.get('callFrames')if type(stack)is dict else None
 need(i.get('type')=='script'and type(top)is list and top and type(top[0])is dict and top[0]['url']==origin+path,'actual immediate native ImageBitmapLoader source Fetch top frame')
 loc=(top[0].get('lineNumber'),top[0].get('columnNumber'));start=(site['line'],site['column']);end=(site['endLine'],site['endColumn']);need(all(type(x)is int and x>=0 for x in (*loc,*start,*end))and start<=loc<end,'actual immediate native bitmap fetch in exact half-open compiled vendor call span')
 return True

def immediate_source_stack(stack,origin,site,wrapper):
 need(type(stack)is str,'actual native direct-operation stack text');lines=stack.splitlines()
 need(len(lines)>=3 and lines[0]=='Error' and all(re.fullmatch(r'\s+at\s+.+',x)for x in lines[1:]),'actual native V8 wrapper and immediate caller')
 names={'url':r'URL\.createObjectURL','response':r'Response\.blob','bitmap':r'(?:(?:globalThis|window)\.)?createImageBitmap'}
 need(re.fullmatch(r'\s+at '+names[wrapper]+r' \(\<anonymous\>:[1-9]\d*:[1-9]\d*\)',lines[1]) is not None,'exact native operation wrapper first frame')
 url=re.escape(origin+site['file']);line=lines[2]
 m=re.fullmatch(r'\s+at [^()\n]+ \('+url+r':([1-9]\d*):([1-9]\d*)\)',line) or re.fullmatch(r'\s+at '+url+r':([1-9]\d*):([1-9]\d*)',line)
 need(m is not None,'exact immediate source caller, no lower or foreign rescue')
 loc=tuple(int(x)-1 for x in m.groups());start=(site['line'],site['column']);end=(site.get('endLine',site['line']),site.get('endColumn',site['column']+len(site['call'])))
 need(start<=loc<end,'exact immediate source half-open operation span')
 return True

def donor_bitmap_order(req,resp,finish,body,ids,frame,url,derived):
 donors=[i for i in ids if body[i]['path']==HISTORY_PATH];need(len(donors)==1,'one exact current historical source donor transfer')
 donor=donors[0];need(req[donor]['frameId']==frame['id'] and req[donor]['loaderId']==frame['loaderId'] and req[donor]['documentURL']==url and req[donor]['type']==resp[donor]['type']=='Fetch' and finish[donor]['time']<=derived['timestamp'],'actual current original historical donor backend completed before derived native Blob Fetch')
 native_transport_order(req[donor],resp[donor],finish[donor]);return True

def json_blob_bijection(transport,used,downloads,case):
 rows=[(p['id'],d['frame']['loaderId'],q['ordinal'])for p in transport for d in p['documents']for q in d['evidence']['blobs']if q['type']=='application/json']
 need(len(rows)==len(set(rows)) and set(rows)==used and len(used)==len(downloads) and len(downloads)=={'normal':2,'consent':2,'integrity':1}.get(case,0),'complete current source JSON Blob and authorized native download bijection')
 return True

def native_causal_ordinals(ev,include_png=True,include_bitmap=True):
 # Each tuple is one producer-generated oid and its native performance
 # time, or None only for the modal post-call oid (producer records no clock).
 token=ev['documentToken'];out=[]
 def add(q,label,ordinal='ordinal',clock='time'):
  need(q.get('documentToken',token)==token,'exact current document causal owner '+label)
  when=q[clock]if clock is not None else None
  o=q[ordinal];need(type(o)is int and o>1 and (clock is None or type(when)in(int,float)and math.isfinite(when)),'exact own native causal oid/clock '+label)
  out.append((o,when,label))
 for family in ('events','writes','frames','interventions','nativeHits','leaseEvents','bindEvents','modals','fileReads','captureCalls'):
  for q in ev.get(family,[]):
   add(q,family)
   if family=='events'and 'pointerCapture'in q:add(q['pointerCapture'],'nested event capture')
   if family=='interventions':
    for k in ('captureBefore','captureAfter'):
     if k in q:add(q[k],'nested intervention '+k)
   if family=='captureCalls':
    for k in ('before','after'):add(q[k],'nested native capture API '+k)
   if family=='modals'and 'afterOrdinal'in q:add(q,'modal after','afterOrdinal',None)
   if family=='fileReads'and 'resolvedOrdinal'in q:add(q,'file resolution','resolvedOrdinal','resolvedTime')
 for q in ev.get('captureObservations',[]):add(q['state'],'native post-task capture query')
 for q in ev.get('blobs',[]):
  if not include_png and q['type']=='image/png':continue
  add(q,'native Blob creator')
  for v in q.get('revocations',[]):add(v,'native Blob revocation')
 if include_bitmap:
  for family in ('nativeBlobResponses','nativeBitmaps'):
   for q in ev.get(family,[]):add(q,family);add(q['result'],'native bitmap object completion')
 return out
def original_bitmap_rows(ev):
 png=[x for x in ev.get('blobs',[])if x.get('type')=='image/png'];rs=ev['nativeBlobResponses'];bs=ev['nativeBitmaps']
 need(len(png)==len(rs)==len(bs)==1 and len(png[0].get('revocations',[]))==1,'exact current original native PNG creator/response/decode/revoke roster')
 r,b=rs[0],bs[0];return [png[0],r,r['result'],b,b['result'],png[0]['revocations'][0]]
def bitmap_chain(ev,origin,build,live,blob,terminal):
 rs=ev['nativeBlobResponses'];bs=ev['nativeBitmaps'];need(type(rs)is list and type(bs)is list and len(rs)==len(bs)==len(blob),'complete native source exact bitmap response/decode roster')
 if not blob:
  need(not any(q['type']=='image/png'for q in ev.get('blobs',[])),'no unaccounted current original image creator');return None
 need(len(blob)==1,'only original historical PNG');url,creator=next(iter(blob.items()));r=rs[0];b=bs[0];rr=r['result'];br=b['result']
 site=next(v['bitmapFetch']for v in build.values()if 'bitmapFetch'in v)
 for q,k in ((r,'responseBlob'),(b,'decode')):immediate_source_stack(q['stack'],origin,dict(site[k],file=site['file']),'response'if k=='responseBlob'else'bitmap')
 need(r['url']==url and r['status']==200 and base64.b64decode(r['base64'],validate=True)==base64.b64decode(creator['base64'],validate=True),'exact native Response.blob actual historical fetched PNG input bytes')
 need(rr['type']==b['inputType']=='image/png' and rr['size']==b['inputSize']==EMBEDDED_LEN and type(rr['input'])is int and rr['input']==1 and b['input']==rr['input'],'exact same native Response.blob result object is bitmap input')
 need(b['argCount']==1 and b['options']==dict(colorSpaceConversion='none',premultiplyAlpha='none') and br['isBitmap'] is True and [br['width'],br['height']]==[680,246] and type(br['bitmap'])is int and br['bitmap']==2,'actual native decoded ImageBitmap object and source options')
 seq=original_bitmap_rows(ev);need(seq==[creator,r,rr,b,br,creator['revocations'][0]],'same exact current native PNG creator and object chain')
 other=native_causal_ordinals(ev,include_png=False,include_bitmap=False)
 need(not {x['ordinal']for x in seq}.intersection(o for o,t,k in other),'native bitmap causal ordinals cannot alias any other current source operation or nested completion')
 need(all(x['documentToken']==ev['documentToken'] and type(x['ordinal'])is int and x['ordinal']>1 and type(x['time'])in(int,float) and math.isfinite(x['time']) and x['time']>=ev['initialTime'] for x in seq) and all(a['ordinal']<z['ordinal'] and a['time']<=z['time'] for a,z in zip(seq,seq[1:])),'native source donor Blob, response object, decode, result and revoke causal receipt')
 revoke=seq[-1]
 need(terminal['documentToken']==ev['documentToken'] and type(terminal['ordinal'])is int and type(terminal['time'])in(int,float) and math.isfinite(terminal['time']) and revoke['ordinal']<terminal['ordinal'] and revoke['time']<=terminal['time'],'mandatory original source loader URL revoke before terminal native snapshot')
 need(all(x['lease']==lease_at(ev,x['ordinal']) and x['units']==units(x['raw']) and type(x['writes'])is int and x['writes']==sum(w['ordinal']<x['ordinal']for w in ev['writes']) for x in seq[:-1]),'actual current native bitmap raw/UTF16/write prefix and lease at every operation')
 need(revoke['rawUnits']==units(revoke['raw'])and type(revoke['writes'])is int and revoke['writes']==sum(w['ordinal']<revoke['ordinal']for w in ev['writes']),'actual original loader URL revoke raw UTF16 and exact native source write prefix')
 return br

def history_bitmap_geometry(g,ev,terminal):
 t=next(m['texture']for m in g['meshes']if m['path']==[0,0,106]);seq=original_bitmap_rows(ev);result,revoke=seq[-2:]
 need(type(t['bitmapIdentity'])is int and t['bitmapIdentity']==result['bitmap'] and all(x['documentToken']==ev['documentToken']for x in (result,revoke,g,terminal)) and all(type(x['ordinal'])is int and type(x['time'])in(int,float) and math.isfinite(x['time'])for x in (result,revoke,g,terminal)) and result['ordinal']<revoke['ordinal']<g['ordinal']<terminal['ordinal'] and result['time']<=revoke['time']<=g['time']<=terminal['time'],'historical native material bitmap exact object, loader revoke completed before attachment/geometry and terminal')
 return t['texture'],t['bitmapIdentity']

def bootstrap_check(d,conf,i):
 ev=d['evidence'];x=ev['bootstrap'];need(type(x['ordinal'])is int and x['ordinal']==1 and type(x['time'])in(int,float)and math.isfinite(x['time']) and x['documentToken']==ev['documentToken']==d['terminal']['documentToken']and x['url']==d['frame']['url']and x['readyState']=='loading'and x['sourceRootAbsent']is True and x['sourceCanvasAbsent']is True and x['seedEnabled'] is conf['seedEnabled'] and x['seed']==conf['seed'] and x['seedUnits']==units(conf['seed'])and x['seedApplied'] is ev['seedApplied']and x['raw']==ev['initialRaw']and x['rawUnits']==ev['initialUnits']==units(ev['initialRaw'])and type(x['writes'])is int and x['writes']==0 and x['lease'] is None and x['timeOrigin']==ev['timeOrigin']and x['time']>=ev['initialTime'],'exact current native init script before source DOM and actual ledger, separate from source writes')
 terminal=d['terminal'];need(type(ev['initialTime'])in(int,float)and math.isfinite(ev['initialTime'])and ev['initialTime']>=0 and type(x['timeOrigin'])in(int,float)and math.isfinite(x['timeOrigin']) and type(terminal['ordinal'])is int and terminal['ordinal']>1 and type(terminal['time'])in(int,float) and math.isfinite(terminal['time']) and ev['initialTime']<=x['time']<=terminal['time'] and terminal['timeOrigin']==x['timeOrigin'] and terminal['rawUnits']==units(terminal['raw']) and type(terminal['writes'])is int and terminal['writes']==sum(w['ordinal']<terminal['ordinal']for w in ev.get('writes',[])),'native bootstrap current document starts before exact terminal clock/raw/write prefix')
 need(all(t is None or x['time']<=t for o,t,k in native_causal_ordinals(ev)),'native bootstrap precedes every retained current native source/bitmap/capture observation')
 for q in ev.get('writes',[])+[q for q in ev.get('interventions',[])if q['kind']=='driverRaw']:
  need(type(q['startTime'])in(int,float)and math.isfinite(q['startTime']) and x['time']<=q['startTime']<=q['time'],'native bootstrap precedes native write invocation clock')
 if conf['seedEnabled'] and i==0:need(x['seedApplied'] is True and x['raw']==conf['seed'],'exact first native isolated seed')
 else:need(x['seedApplied'] is False,'native reload or source peer never re-seeds')
 return True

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
 need(len(initial)==1 and contexts==p['contexts']and scripts==p['scripts']and p['paused']is False and p['activePauseOrdinal'] is None and p['frameCache']==frame and p['frameCacheOrdinal']==frameOrd and p['framePending'] is pending and p['liveContexts']=={str(k):v for k,v in live.items()},'exact terminal native cache/context/script ledger')
 navigated={o:identity(f)for o,f in commits.items()if f['url'] in(p['origin']+ROOT,p['origin']+'/qa-peer.html')}
 need(set(queries)==set(confirmed)==set(returned)==set(navigated)and [identity(d['frame'])for d in p['documents']]==list(navigated.values()),'every actual root source/peer navigation has one unpaused tree and one document receipt')
 for o,d in zip(navigated,p['documents']):
  confirm=confirmed[o]['ordinal'];liveAt=cacheAt[confirm][3];contextsAt=[c for c in liveAt.values()if c.get('auxData',{}).get('isDefault')is True and c['auxData'].get('frameId')==d['frame']['id']]
  need(len(contextsAt)==1 and d['terminal']['executionContext']==contextsAt[0]['id'],'actual terminal snapshot exact same default native source/peer document execution context')
 for i,d in enumerate(p['documents']):
  bootstrap_check(d,p['bootstrapConfig'],i)
 if case=='visual'or case.startswith('narrow_'):
  d=p['fontDomain'];need(d['blank']==initial[0]['params']['frameTree']['frame'] and d['initialTreeOrdinal']==initial[0]['ordinal'] and d['dom']==d['css']=={} and type(d['target'])is str and d['target'],'exact pristine CSS and DOM enable native root receipt')
 else:need('fontDomain'not in p,'no extraneous font-domain replay')
 bindings=p['binds']+p['nativeHits'];need(len(bindings)==len(pauses)and len({x['pauseOrdinal']for x in bindings})==len(pauses),'exact one physical pause per native source binding or ray')
 sources={}
 for r in bindings:
  i=r['script']['scriptId'];v=dict(bytes=r['actualBytes'],sha=r['actualSha']);need(i not in sources or sources[i]==v,'exact native executed source body receipt per parsed script');sources[i]=v
 need(p['scriptSources']==sources,'complete actual Debugger.getScriptSource byte identity roster, no orphan or mismatched source')
 priorCall=0
 for q in pauses:
  o=q['ordinal'];b=next((x for x in bindings if x['pauseOrdinal']==o),None);fo=q['frameEventOrdinal'];co=q['contextEventOrdinal'];so=q['scriptEventOrdinal'];loc=q['location']
  need(b is not None and type(q.get('resumeCallNs')) is int and type(q['resumedNs'])is int and priorCall<q['observedNs']<q['resumeCallNs']<=q['resumedNs'] and q['resumedNs']-q['observedNs']<45_000_000_000 and q['resume']=={} and 'resumeError'not in q and q['reason']in('other','ambiguous') and q['hitBreakpoints']==[b['breakpoint']] and q['location']==b['location'],'exact native physical breakpoint and successful bounded resume')
  priorCall=q['resumeCallNs'];eligible=[x['ordinal']for x in events if x['observedNs']<=q['observedNs']];need(eligible,'native Page event history precedes pause');current=max(eligible);f,cur,pending,L,C,P=cacheAt[current]
  need(type(fo)is int and type(co)is int and type(so)is int and fo<co<so<=current and cur==fo and not pending and fo in commits and f==commits[fo] and f['url']==p['origin']+ROOT,'native pause uses exact current committed event-only Page frame, no stale or future loader')
  ctx=b['context'];script=b['script'];need(C.get(ctx['id'])==co and L.get(ctx['id'])==ctx and P.get(script['scriptId'])==so and events[co-1]['params']['context']==ctx and events[so-1]['params']==script and script['executionContextId']==ctx['id'] and ctx['auxData']==script['executionContextAuxData'] and ctx['auxData']['isDefault'] is True and ctx['auxData']['type']=='default' and ctx['auxData']['frameId']==f['id'],'native pause exact live default execution context and parsed source script, no retired IDs')
  need((q['frame'],q['loader'],q['url'],q['executionContextId'])==(f['id'],f['loaderId'],f['url'],ctx['id']) and (b['frame'],b['loader'],b['documentURL'],b['frameEventOrdinal'],b['contextEventOrdinal'],b['scriptEventOrdinal'])==(f['id'],f['loaderId'],f['url'],fo,co,so),'exact native pause and binding cached current document receipt')
  raw=b['bindingJSON'];need(type(raw)is str and json.loads(raw,object_pairs_hook=unique_pairs)==b['binding'],'exact lossless native lexical binding wire, duplicate members denied')
  matches=[x for x in p['breakpoints']if x['result']['breakpointId']==b['breakpoint']and x['site']==b['site']];need(matches,'actual corresponding installed compiled breakpoint')
 # Actual Page invocation must precede any overlapping pause. CDP can
 # deliver a response to an already-issued Page query while a later physical
 # source breakpoint is suspended; bind exact native active pause identity.
 timeline=sorted([(q['observedNs'],0,q)for q in pauses]+[(q['resumedNs'],1,q)for q in pauses],key=lambda x:(x[0],x[1]))
 active=None;history=[]
 need(len({ns for ns,_,_ in timeline})==len(timeline),'unique native physical callback clock')
 for ns,kind,q in timeline:
  if kind==0:
   need(q['previousActivePauseOrdinal']==active,'actual reentrant prior active physical pause token')
   if active is not None:need(pauses[active-1]['resumeCallNs']<ns,'new physical pause only after prior resume command invocation')
   active=q['ordinal']
  else:
   if active==q['ordinal']:active=None
   need(q['activePauseOrdinalAfterResume']==active and q['pausedAfterResume'] is (active is not None),'older native resume response cannot retire newer physical pause')
  history.append((ns,active))
 need(active is None,'all native pause generations retired')
 def active_pause(ns):
  return next((a for t,a in reversed(history)if t<=ns),None)
 for prior,sent in queries.items():
  got=confirmed[prior];need(active_pause(sent['observedNs'])is None,'no Page.getFrameTree invocation during physical debugger pause')
  active=active_pause(got['observedNs']);v=got['params']['responseActivePauseOrdinal'];need((v is None if active is None else type(v)is int and v==active),'actual previously sent Page query response active native pause identity')
  if active is not None:need(sent['observedNs']<pauses[active-1]['observedNs'],'already issued Page query before overlapping physical debugger pause')
  end=returned[prior];need(active_pause(end['observedNs'])is None and (active is None or pauses[active-1]['resumedNs']<=end['observedNs']),'exact current unpaused return after any active response-overlap debugger resumed')
 return True
def transport_check(transport,build,sites,case,matte,pins,index):
 total=0
 roster={'normal':[('normal',[ROOT])],'pointer':[('pointer',[ROOT])],'focus':[('focus-source',[ROOT]),('focus-peer',['/qa-peer.html'])],'authority':[('writer',[ROOT]),('peer',[ROOT])],'consent':[('consent',[ROOT,ROOT])],'gl':[('gl',[ROOT])],'lifecycle':[('lifecycle',[ROOT,'/qa-peer.html',ROOT]),('lifecycle-peer',[ROOT])],'integrity':[('bad-storage',[ROOT]),('integrity-peer',['/qa-peer.html'])],'viewport':[('viewport',[ROOT])],'visual':[('visual',[ROOT])],**{c:[('visual',[ROOT])]for c in ('narrow_320','narrow_390','narrow_768')}}[case]
 need([p['id']for p in transport]==list(range(len(roster)))and len(transport)==len(roster) and all(p['contextId']==0 for p in transport),'exact case-owned isolated browser page/context roster')
 for i,(p,(label,paths))in enumerate(zip(transport,roster)):
  conf=p['bootstrapConfig'];need(p['label']==label and [d['frame']['url'] for d in p['documents']]==[p['origin']+x for x in paths]and conf==dict(seed='wrong\x00\ud800\n'if case=='integrity'and i==0 else None,seedEnabled=i==0,seedId=label),'exact planned native page label, navigation and original seed; no extra document or forged initial source state')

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
   blob=embedded_blob_receipt(ev,origin,sites,live)
   if blob:
    creator=next(x for x in sites if x['phase']=='embeddedBlob'and x['kind']=='vendor')
    need(moduleBodies.get(origin+creator['file'])==[(creator['bytes'],creator['sha256'])],'actual same-document native original Blob creator compiled module body')
   bitmap_chain(ev,origin,build,live,blob,d['terminal']);blobIds=[j for j in d['ids']if req[j]['url'].startswith('blob:')];need(len(blobIds)==len(blob)and {req[j]['url']for j in blobIds}==set(blob),'exact native original embedded PNG resource roster')
   for j in d['ids']:
    r=req[j]
    if j in blobIds:
     embedded_resource(r,resp[j],fin[j],body[j],server[j],origin,build,url,live,blob.get(r['url']),frame)
     donor_bitmap_order(req,resp,fin,body,d['ids'],frame,url,r);continue
    path=check_resource(r,resp[j],fin[j],body[j],server[j],origin,build,url,live)
    need((r['loaderId']==frame['loaderId']and r['frameId']==frame['id']and r['documentURL']==url)or(path in ICONS and r['documentURL'] in (url,'')),'current native owning document/loader/frame')
   ids.update(d['ids']);total+=len(d['ids'])
   need(any(req[j]['type']=='Document'and req[j]['url']==url for j in d['ids']),'native current document body mandatory')
   if url.endswith(ROOT):
    binds=[b for b in p['binds']if b['loader']==frame['loaderId']and b['frame']==frame['id']];need(len(binds)==2 and {x['site']['kind']for x in binds}=={'desk','documentary'},'exact two current native renderer scope bindings')
    if case=='gl' and not terminal['documentary']['ready']:need(False,'terminal GL document must recover')
    need(any(body[j]['path']=='/equipment/08-09/hlt160.glb'for j in d['ids']),'actual original documentary model body')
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
def font_query(m,text=None):
 style=m['fontStyle'];weight=m['weight'];size=m['size'];primary=m['font'].split(',')[0].strip();need(style=='normal'and weight in('400','700')and re.fullmatch(r'\d+(?:\.\d+)?px',size),'exact finite primary computed source font style/weight and size')
 return style+' '+weight+' '+size+' '+primary
def fontkey(m,fonts=None):
 face=m['font'].split(',')[0].strip().replace('"','').replace("'",'');weight=int(m['weight']);key=face+'/'+('700'if weight>=600 else'400');need(key in FONT_PATHS and weight in(400,700),'actual finite pinned source typeface/weight '+key)
 if fonts is not None:
  need(m['fontReady'] is True and m['fontQuery']==font_query(m),'exact computed style+weight+size+primary native font readiness, no fallback list/default 400')
  familyWeight=700 if face=='Twentieth Century'else weight
  need(any(x['family'].replace('"','')==face and x['status']=='loaded'and x['weight']==str(familyWeight)and x['style']==m['fontStyle']for x in fonts),'actual current exact loaded pinned source face '+face)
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
TITLE='Balzers HLT 160 leak detector'
def font_names(path):
 with TTFont(path,lazy=True)as f:return {i:f['name'].getDebugName(i)for i in (1,2,4,6)},dict(f.getBestCmap())
def native_title_primary(q,p,d,a):
 r=q['platformFont'];node=r['nativeNode'];fonts=r['fonts'];need(r['selector']=='h1.pageTitle'and node['nodeName']=='H1'and node['localName']=='h1'and type(node['nodeId'])is int and node['nodeId']>0 and type(node['backendNodeId'])is int and node['backendNodeId']>0,'native typed H1 platform owner')
 dom=p['fontDomain'];need(dom['blank']['url']=='about:blank'and dom['dom']==dom['css']=={} and dom['target']==r['target']and dom['blank']['id']==d['frame']['id']and dom['blank']['loaderId']!=d['frame']['loaderId'],'native early CSS enabled pristine same target')
 need(r['frame']=={k:d['frame'][k]for k in ('id','loaderId','url')}and r['frame']['id']==a['frame']and r['frame']['loaderId']==a['loader']and r['frame']['url']==a['url'],'exact current native H1 frame/loader')
 names,cmap=font_names(FONT_PATHS['Futura Book/400']);need(all(ord(c)in cmap for c in TITLE.upper())and r['fallback']is None and len(fonts)==1 and fonts[0]['isCustomFont']is True and fonts[0]['familyName']in(names[1],names[4],'Futura Book')and fonts[0]['postScriptName']==names[6]and sum(not c.isspace()for c in TITLE)<=fonts[0]['glyphCount']<=len(TITLE),'actual solely pinned source H1 Futura font')
 return True
def authority_font_style(q):
 need(q['id']=='hlt-cmp-authority' and q['tag']=='STRONG' and q['style']['fontStyle']=='normal'and q['style']['font'].split(',')[0].strip().strip(chr(34))=='Twentieth Century' and q['style']['weight']=='700' and all(v['fontStyle']=='normal' and v['font'].split(',')[0].strip().strip(chr(34))=='Twentieth Century' and v['weight']=='700'for v in q['members']),'exact source upright canonical bold authority owner and every native member, not synthesized oblique')
 return True
def authority_native_font_readiness(q,p,d,a):
 # Current real computed primary-face FontFaceSet queries and native CDP
 # used-face proof on both sides of the source-owned compositor capture.
 authority_font_style(q)
 face='Twentieth Century'
 expected_style=q['style'];size=expected_style['size'];source_size='20px'if a['client'][0]<=680 else'22px';need(size==source_size,'exact width-driven source authority size')
 need(all(v['owner']['path']==[]and v['size']==size and v['font']==expected_style['font']and v['fontStyle']==expected_style['fontStyle']and v['weight']==expected_style['weight']for v in q['members']),'exact same actual STRONG owner source root and member computed descriptor')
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
  need(set(receipt)=={'ready','selector','nativeNode','fonts','frame','target'}and receipt['selector']=='#hlt-cmp-authority'and native['nodeName']=='STRONG'and native['localName']=='strong'and type(native['nodeId'])is int and native['nodeId']>0 and type(native['backendNodeId'])is int and native['backendNodeId']>0,'exact current typed authority primary face CDP node')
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

def plain_source_font_owner(root,style,fonts,bounds,tag,nodes,members):
 fields=('font','fontStyle','weight','size')
 need(type(root) is dict and type(style)is dict and finite_rect(bounds)and len(nodes)>0 and len(members)>0,'exact plain source text root and nonempty native glyph roster')
 full={**style,'fontQuery':root['fontQuery'],'fontReady':root['fontReady']}
 key=fontkey(full,fonts)
 need(math.isfinite(key[1]) and 0<key[1]<=100,'finite source typography size')
 need(all(n['path']==[] and n['tag']==tag and n['connected']is True and n['within']is True and n['rect']==bounds for n in nodes),'same exact current native plain root text owner and rectangle')
 for v in members:
  need(v['owner']=={k:nodes[v['node']][k]for k in ('path','tag','connected','within','rect')}and all(v[k]==style[k]for k in fields)and v['fontQuery']==root['fontQuery']and v['fontReady'] is root['fontReady'] is True and fontkey(v,fonts)==key,'exact same native root/member full computed primary descriptor, query and owner')
 return key
def role_verify(im,q,theme,clip,expected,root=None,platform_context=None):
 need(q['text']==expected and q['theme']==theme and q['fontReady']is True and q['fontQuery']==font_query(q['style']),'exact source-owned native text/font readiness')
 r=q['rect'];bounds=[r['x'],r['y'],r['width'],r['height']];need(finite_rect(bounds),'native source role bounds')
 nodes=q['nodes'];need([n['node']for n in nodes]==list(range(len(nodes)))and ''.join(n['text']for n in nodes)==expected,'exact native source text-node roster');plain_source_font_owner(q,q['style'],q['fonts'],bounds,q['rootTag'],nodes,q['members'])
 want=[(n['node'],i,i+len(c),c)for n in nodes for i,c in enumerate(n['text'])if not c.isspace()]
 got=[(v['node'],v['offset'],v['end'],v['char'])for v in q['members']];need(got==want,'exact native character and offset roster')
 seen=set();pixelSeen=set();prior={};bg,target=paper_ink(theme)
 if expected==TITLE:need(platform_context is not None and native_title_primary(q,*platform_context),'actual native pinned H1 CDP platform proof')
 if q['id']=='hlt-cmp-authority':need(platform_context is not None and authority_native_font_readiness(q,*platform_context),'exact actual source authority primary face and same native owner')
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
 # Exact source board/mark swatch label dimensions, odd source border,
 # eight analytically fractional source corners; no foreign paint.
 valid=(W,H,text)in{(2253,139,'FICTIONAL SAMPLE COMPARISON'),(553,102,'RAW'),(676,102,'CORRECTED'),*[(369,100,'SAMPLE '+str(i))for i in range(1,6)],*[(410,145,v)for v in ('LOW','NEAR','HIGH','BIAS -2','BIAS 0','BIAS +2','WINDOW -','WINDOW +','RESET')]}
 if not valid or edge!=max(1,rnd(H*.022))or inset!=max(2,rnd(H*.025))or edge%2!=1:return False
 bc=texture_border_coverage(W,H,inset,edge,x,y);outer=inset-(edge+1)//2;inner=inset+(edge-1)//2
 return ((bc==.25 and x in(outer,W-1-outer)and y in(outer,H-1-outer))or(bc==.75 and x in(inner,W-1-inner)and y in(inner,H-1-inner)))and color_distance(p,(155,147,132))<=1

def texture_pixels(t,uuid,expected):
 W,H=expected['size'];text=expected['text']
 need(t and t['sourceMesh']==uuid and t['canvasOwner']is True and [t['width'],t['height']]==[W,H]and t['colorSpace']=='srgb'and type(t['texture'])is str and t['png'].startswith('data:image/png;base64,'),'actual source-owned aspect-correct texture and identity')
 proof=SHA(json.dumps([t,expected],sort_keys=True,separators=(',',':')).encode());
 if proof in _TEXTURE_PROOFS:return texture_raster(t['png'])
 c=t['call'];need(t['calls']==[c],'exact authored single-line source texture calls');need(c['text']==text and c['argc']==3 and c['maxWidth']is None and c['canvas']=='detached-source-texture'and c['owner']is True and c['color']=='#282620'and c['align']=='left'and c['baseline']=='alphabetic','actual source native no-stretch plaque text')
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
 # The one original historical screen is genuinely covered by the opaque
 # archived cover. Source data/Blob proof is still mandatory, not a visible
 # PNG claim. At each authored historical view the exact source plane's
 # 25 reciprocal points must lie behind a nearer archive owner.
 screens=expected['source']['embedded'];need(len(screens)==1,'exact one original historical embedded image')
 e=screens[0];need(e['asset']=='history'and e['owner']=='106'and e['path']==[0,0,106]and e['dimensions']==[680,246]and e['mime']=='image/png'and e['bytes']==19196 and e['sha256']=='048c1741ccd3154eec7f95f90250467571bbde156c7bc485fae2d1a1bfc437d5','exact immutable historical display record')
 raw=base64.b64decode(e['base64'],validate=True);need(len(raw)==e['bytes']and SHA(raw)==e['sha256']and list(Image.open(io.BytesIO(raw)).size)==e['dimensions'],'exact original retained PNG body')
 rows=[(i,m)for i,m in enumerate(g['meshes'])if m['path']==e['path']and m.get('texture')];need(len(rows)==1,'exact historical PNG actual scene owner');idx,m=rows[0]
 need(m['name']=='mesh_106'and m['owner']=='26'and m['index']==[0,2,1,2,3,1]and m['uv']==[0,1,1,1,0,0,1,0]and m['texture']['sourceMesh']==m['uuid'],'exact source original hidden display topology and native owner')
 P=[m['position'][i:i+3]for i in range(0,len(m['position']),3)];xs=[p[0]for p in P];ys=[p[1]for p in P];need(all(p[2]==0 for p in P),'exact historical planar display')
 # The complete native geometry is independently verified before this
 # visibility proof, including opaque owner names/material. No fallback.
 projectable=0
 for i in range(5):
  for j in range(5):
   wp=point(m['matrix'],[min(xs)+(max(xs)-min(xs))*(i+.5)/5,min(ys)+(max(ys)-min(ys))*(j+.5)/5,0]);X,Y,z=project(c,wp)
   need(all(math.isfinite(v)for v in (X,Y,z))and -1<z<1,'exact finite historical source projected plane')
   hit=nearest(c,g,X,Y)
   need(hit and hit['mesh']!=idx and g['meshes'][hit['mesh']]['owner'] in ('1','25','26','27','36','85','97')and not g['meshes'][hit['mesh']]['transparent'],'actual original embedded display correctly occluded by genuine opaque historical source')
   if clip[0]<=X<clip[2]and clip[1]<=Y<clip[3]:projectable+=1
 need(projectable>0,'actual historical display projects into authored viewport')
 return True

def svg_expected(s,id):
 need(id in('hlt-cmp-plan','hlt-cmp-curve'),'exact HLT source chart id');plan=id.endswith('plan');r=solve(s);E=[]
 def add(path,tag,attrs=None,text=None,paint=None,**kw):E.append(dict(path=path,tag=tag,attrs=attrs or {},text=text,paint=paint,**kw))
 def txt(path,x,y,t,anchor='middle'):add(path,'text',{'x':x,'y':y,'text-anchor':anchor},t,'ink')
 def rect(path,cl,x,y,w,h,paint):add(path,'rect',{'x':x,'y':y,'width':w,'height':h,'class':cl},paint=paint)
 def line(path,cl,segments,paint,closed=False):add(path,'path',{'class':cl},paint=paint,segments=segments,closed=closed)
 def dot(path,x,y,rad):add(path,'circle',{'cx':x,'cy':y,'r':rad,'class':'window-dot'},paint='dot')
 rect([0],'graph-paper',0,0,320,300,'paper');txt([1],160,21,'Sample scores'if plan else'Prefix comparison')
 line([2],'graph-grid',[[[45,y],[298,y]]for y in (60,120,180,240)],'grid')
 for i,(y,v)in enumerate([(65,'18'),(125,'12'),(185,'6'),(245,'0')],3):txt([i],38,y,v,'end')
 add([7],'g',{'id':'hlt-cmp-'+('plan'if plan else'curve')+'-geometry'})
 X=lambda i:66+(i-1)*53;Y=lambda v:240-v*10
 if plan:
  j=0
  for q in r['rows']:
   x=X(q['index']);y=Y(q['raw']);rect([7,j],'raw-bar',x-19,y,16,240-y,'raw');j+=1;y=Y(q['corrected']);rect([7,j],'corrected-bar',x+3,y,16,240-y,'corrected');j+=1
   if q['included']:dot([7,j],x,255,3);j+=1
 else:
  points=lambda k:[[X(q['count']),Y(q[k])]for q in r['curve']]
  upper,lower=points('upper'),points('lower');line([7,0],'interval-band',[upper+list(reversed(lower))+[upper[0]]],'band',True)
  line([7,1],'reference-line',[[[45,Y(8)],[298,Y(8)]]],'reference')
  line([7,2],'mean-line',[points('mean')],'mean')
  x=X(r['count']);line([7,3],'graph-cursor',[[[x,44],[x,240]]],'cursor');dot([7,4],x,Y(r['mean']),5)
 for i in range(1,6):txt([7+i],X(i),274 if plan else 265,str(i))
 txt([13],160,294 if plan else 291,'Sample index'if plan else'Prefix length')
 return E
def chart_fixture(s,q):
 need(set(q)=={'plan','curve','note'}and q['note']=='Five predetermined integer samples. The selected prefix contains '+str(s['step']+1)+' of five; the fixed illustrative interval is not a confidence interval.','exact independent source chart note')
 for key in('plan','curve'):
  E=[x for x in svg_expected(s,'hlt-cmp-'+key)if len(x['path'])==2];rows=q[key];need(len(rows)==len(E),'exact dynamic source chart primitive roster')
  for a,e in zip(rows,E):
   need(a['tag']==e['tag']and a['text']is None and a['kids']==[]and set(a['attrs'])==set(e['attrs'])|({'d'}if e['tag']=='path'else set()),'exact independent source chart primitive and attrs')
   for k,v in e['attrs'].items():
    if type(v)in(int,float):need(abs(float(a['attrs'][k])-v)<=1e-8,'exact fixture numeric geometry')
    else:need(a['attrs'][k]==v,'exact fixture source identity')
   if a['tag']=='path':path_match(parse_path(a['attrs']['d']),e['segments']);need(a['attrs']['d'].endswith(' Z')is e['closed'],'exact explicit closed interval only')
 return True
def parse_path(d):
 tok=re.findall(r'[MLHVZ]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?',d)
 need(re.sub(r'[\s,]','',d)==''.join(tok)and tok,'exact finite path source command roster')
 out=[];i=0
 while i<len(tok):
  c=tok[i];i+=1;need(c in('M','L','H','V','Z'),'exact explicit source chart line command')
  if c in('M','L'):
   need(i+1<len(tok),'complete source vertex');x,y=float(tok[i]),float(tok[i+1]);i+=2
   if c=='M':out.append([])
  elif c=='Z':
   need(out and len(out[-1])>=3 and i==len(tok),'exact one final polygon close');x,y=out[-1][0]
  else:
   need(out and out[-1]and i<len(tok),'source path current start');x,y=out[-1][-1];v=float(tok[i]);i+=1;x,y=(v,y)if c=='H'else(x,v)
  need(out and all(math.isfinite(v)for v in(x,y)),'finite source vertex');out[-1].append([x,y])
 return out
def path_match(actual,want):
 need(len(actual)==len(want)and all(len(x)==len(y)and all(abs(a-b)<=1e-8 for p,q in zip(x,y)for a,b in zip(p,q))for x,y in zip(actual,want)),'exact independent chart source vertices')

def chart_segment_distance(x,y,a,b):
 dx=b[0]-a[0];dy=b[1]-a[1];den=dx*dx+dy*dy;t=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/den))if den else 0;return math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)
def exact_chart_ctm(q):
 H=300
 need(q['id']in('hlt-cmp-plan','hlt-cmp-curve')and q['svg']is True and q['owner']is True and q['viewBox']=='0 0 320 '+str(H)and q['preserveAspectRatio']=={'attribute':None,'align':6,'meetOrSlice':1},'exact actual default source SVG meet owner')
 x,y,w,h=q['rect'];t=q['ctm'];need(all(type(v)in(int,float)and math.isfinite(v)for v in [x,y,w,h,*t])and w>0 and h>0 and len(t)==6,'finite positive actual source SVG geometry')
 scale=min(w/320,h/H);letterbox=[w-320*scale,h-H*scale];want=[scale,0,0,scale,x+letterbox[0]/2,y+letterbox[1]/2]
 need(max(map(abs,letterbox))<=1/64 and max(abs(a-b)for a,b in zip(want,t))<=1e-8,'exact default centered native SVG isotropic projection');return True
def chart_svg_opacity(css):
 # HLT chart paths, paper, circles and glyphs have full source opacity;
 # a painted screenshot cannot excuse a contradictory native computed owner.
 need(css['opacity']==css['fillOpacity']==css['strokeOpacity']=='1','exact full native HLT SVG member opacity')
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








def source_chart_rect_pixels(im,t,clip,e,fill,outline,paper,E):
 # Independent source rectangle geometry, exact rounded corner exclusion
 # no native text Range can erase expected fill/outline samples.
 a=e['attrs'];x,y,w,h=[a[k]for k in('x','y','width','height')];s=t[0];X=lambda x:t[4]+x*s-clip[0];Y=lambda y:t[5]+y*s-clip[1]
 need(h>0 and w>0 and e['paint']=='cell','exact positive fictional source chart rectangular mark')
 stroke=2.5 if e['cell']['matched']else .8
 margin=max(1.25/s,stroke/2+.75/s);radius=a.get('rx',0)
 groups={i:[]for i in range(4)}
 # Each exact expected interior pixel, excluding only independently
 # rounded-edge support, must match actual fill.
 for yy in range(max(0,math.ceil(Y(y+margin)) -1),min(im.height,math.ceil(Y(y+h-margin))+1)):
  for xx in range(max(0,math.ceil(X(x+margin))-1),min(im.width,math.ceil(X(x+w-margin))+1)):
   sx=(xx+.5-X(0))/s;sy=(yy+.5-Y(0))/s
   if not (x+margin<=sx<=x+w-margin and y+margin<=sy<=y+h-margin):continue
   if radius and min(sx-x,x+w-sx)<radius+margin and min(sy-y,y+h-sy)<radius+margin:continue
   groups[(int(sx>=x+w/2)+2*int(sy>=y+h/2))].append(color_distance(im.getpixel((xx,yy)),fill)<=7)
 eligible=[g for g in groups.values()if g];need(len(eligible)>=3 and sum(map(len,eligible))>=8 and all(sum(g)>=math.ceil(len(g)*.75)for g in eligible),'actual distributed exact owned chart rectangle interior')
 # Source edge proof: exact independently projected straight edges,
 # skip small corner arc only.
 count=sum(sum(g)for g in eligible);edges=[]
 for side in range(4):
  n=w if side<2 else h;D=max(3,radius+1);ok=[];seen=set()
  for i in range(math.ceil(D),math.floor(n-D)+1):
   u,v=(x+i,y if side==0 else y+h)if side<2 else(x if side==2 else x+w,y+i)
   xx0,yy0=math.floor(X(u)),math.floor(Y(v))
   cand=[]
   for dy in(-1,0,1):
    for dx in(-1,0,1):
     xx,yy=xx0+dx,yy0+dy
     if not(0<=xx<im.width and 0<=yy<im.height)or(xx,yy)in seen:continue
     sx=(xx+.5-X(0))/s;sy=(yy+.5-Y(0))/s
     perpendicular=abs(sy-v)if side<2 else abs(sx-u);along=abs(sx-u)if side<2 else abs(sy-v)
     if perpendicular<=stroke/2+.72/s and along<=.7/s:cand.append((xx,yy))
   if not cand:continue
   seen.update(cand);proof=[]
   for xx,yy in cand:
    # Exact straight source edge projected into this native pixel. The
    # three-way source paint/outline/paper blend differs from a two-color
    # line blend on an antialiased rectangular edge.
    center=(yy+.5-Y(v))if side<2 else(xx+.5-X(u));inside=center*(-1 if side in(1,3)else 1);lo,hi=inside-.5,inside+.5;half=stroke*s/2
    cov=max(0,min(hi,half)-max(lo,-half));inner=max(0,hi-max(lo,half));outer=max(0,min(hi,-half)-lo)
    if cov<.14:continue
    bg=paper
    grid=paper;gcov=0;gridCov=0
    want=tuple(outline[k]*cov+fill[k]*inner+paper[k]*(outer-gcov)+grid[k]*gcov for k in range(3))
    # Native vector renderers commonly composite independently
    # antialiased fill and stroke masks in draw order, rather than one
    # analytical subpixel partition. Both exact bounded source models
    # preserve independent geometry and palette.
    fillCov=max(0,hi-max(lo,0))
    parent=tuple(paper[k]*(1-gridCov)+grid[k]*gridCov for k in range(3));seq=tuple(outline[k]*cov+(fill[k]*fillCov+parent[k]*(1-fillCov))*(1-cov)for k in range(3))
    actual=im.getpixel((xx,yy));proof.append(min(color_distance(actual,want),color_distance(actual,seq))<=12)
   if proof:ok.append(any(proof))
  if ok:
   need(sum(ok)>=max(1,math.ceil(.45*len(ok))),'actual source projected rectangle edge '+str(side));count+=sum(ok);edges.append(side)
 need(len(edges)>=3,'source rectangle independently visible distributed outline')
 return count


def chart_verify(im,root,row,snap):
 q=row['detail']['chart'];id=row['selector'][1:];theme=snap['theme'];dark=theme=='dark';s=state(snap['raw']);need(q['id']==id and q['hidden']is False and q['ariaLabel']==('Five predetermined raw and corrected unitless sample scores with included prefix'if id=='hlt-cmp-plan'else'Dimensionless prefix mean and fixed illustrative interval versus reference eight'),'exact current visible source chart and source aria label');exact_chart_ctm(q)
 t=q['ctm'];clip=row['clip'];paper=matte_palette(theme);ink=paper_ink(theme)[1];grid=(146,134,116)if dark else(136,125,110);near=(231,184,120)if dark else(146,90,37);target=(167,182,179)if dark else(100,124,131)
 colors=dict(grid=grid,raw=target,corrected=near,band=target,reference=grid,mean=near,cursor=grid,dot=near)
 widths=dict(grid=1,band=1.5,reference=2,mean=3,cursor=1.2,dot=.8,raw=0,corrected=0);dashes=dict(reference=[5,3],cursor=[3,3]);filled={'raw','corrected','band','dot'}
 E=svg_expected(s,id);need(len(E)==len(q['kids']),'exact complete source chart child and group roster');glyphs=0;used=set()
 for a,e in zip(q['kids'],E):
  tag=e['tag'];attrs=e['attrs'];paint=e['paint'];need(a['path']==e['path']and a['tag']==tag and a['owner']is True,'exact source independent ordered SVG member')
  need(set(a['attrs'])==set(attrs)|({'d'}if tag=='path'else set()),'exact source native SVG attributes without foreign transform or styling')
  for k,v in attrs.items():
   if type(v)in(float,int):need(abs(float(a['attrs'][k])-v)<=1e-8,'exact source native numeric SVG attribute '+k)
   else:need(a['attrs'].get(k)==v,'exact native source SVG attribute '+k)
  css=a['css'];need(css['display']!='none'and css['visibility']=='visible'and equal_numeric(a['ctm'],t),'actual exact visible source chart transform')
  if paint=='band':need(css['opacity']==css['strokeOpacity']=='1'and abs(float(css['fillOpacity'])-.24)<1e-12,'exact source translucent interval only')
  else:chart_svg_opacity(css)
  if paint is None:continue
  if tag=='text':glyphs+=chart_native_members(im,row,a,e,q,paper,ink,used)
  elif tag=='rect':
   need(rgb(css['fill'])==(paper if paint=='paper'else colors[paint])and css['stroke']=='none','exact native source paper/solid bar fill')
   if paint=='paper':
    for X,Y in ((5,90),(315,90),(315,170),(5,170)):
     px=math.floor(t[4]+X*t[0]-clip[0]);py=math.floor(t[5]+Y*t[3]-clip[1]);need(0<=px<im.width and 0<=py<im.height and color_distance(im.getpixel((px,py)),paper)<=5,'exact native chart matte')
  elif tag=='path':
   path_match(parse_path(a['attrs']['d']),e['segments']);need(a['attrs']['d'].endswith(' Z')is e['closed'],'exact source interval polygon closes alone')
   need((rgb(css['fill'])==colors[paint]if paint=='band'else css['fill']=='none')and rgb(css['stroke'])==colors[paint]and abs(float(css['strokeWidth'].removesuffix('px'))-widths[paint])<1e-10 and css['dash']==(', '.join(str(x)+'px'for x in dashes[paint])if paint in dashes else'none'),'exact full source SVG path paint')
  elif tag=='circle':
   need(rgb(css['stroke'])==ink and rgb(css['fill'])==colors[paint]and abs(float(css['strokeWidth'].removesuffix('px'))-.8)<1e-10 and css['dash']=='none','exact source sample marker fill and outline')
 need(glyphs>=20,'complete native source chart glyph evidence');source_chart_pixels(im,clip,t,E,paper,ink,colors,widths,dashes,filled);return glyphs

def table_verify(root,rows,theme,s):
 need(rows,'native source table tiles present');d=rows[0]['dimensions'];owner=rows[0]['actual']['ownerTable'];need(owner=='hlt-cmp-record-table','exact source native table identity')
 data=[['Sample','Raw score','Baseline','Corrected score','Included']]+table_values(s)
 portHeight=table_port_height(d);N=len(data);C=len(data[0]);maximum=max(0,d['scroll'][0]-d['client'][0]);offsets=sorted(set([*range(0,maximum+1,max(1,d['client'][0]-16)),maximum]));need(d['rows']==N and {(r['row'],r['offset'])for r in rows}=={(i,x)for i in range(N)for x in offsets}and len(rows)==N*len(offsets),'complete native per-row horizontal source tile roster')
 paper,target=paper_ink(theme);seen=set();required=set();contents={}
 for row in rows:
  im=image_bytes(root,row);r=row['actual'];idx=row['row'];clip=row['clip'];c0=row['rowContent'];need(set(c0)=={'top','height','clientTop'}and all(type(v)in(int,float)and math.isfinite(v)for v in c0.values())and c0['height']>0 and c0['clientTop']>=0 and c0['top']>=0,'exact finite row content coordinates')
  targetTop=max(0,min(d['scroll'][1]-d['client'][1],math.floor(c0['top']+c0['height']/2-d['client'][1]/2+.5)))
  need(row['dimensions']==d and r['ownerTable']==owner and r['row']==idx and r['left']==row['offset']and r['top']==row['verticalOffset']==targetTop and r['tag']=='TR'and r['connected']and r['within']and r['ownerConnected']is True and r['documentOwner']is True and r['ownerTag']=='DIV'and 'hlt-scroll'in r['ownerClass'].split(),'exact native current source table owner and row vertical/horizontal coordinates')
  x,y,w,h=r['rect'];rx,ry,rw,rh=r['rowRect'];need(r['port']=={k:d[k]for k in ('client','scroll','offset','border','overflow','clientOrigin')}and [w,h]==d['rect'],'exact current actual row scrollport receipt and native fractional bounds');need(abs(c0['height']-rh)<=1/64 and abs(ry-(y+c0['clientTop']+c0['top']-r['top']))<=1/32 and y+c0['clientTop']-1/32<=ry and ry+rh<=y+c0['clientTop']+portHeight+1/32,'native row content coordinate exact owner-relative actual vertical scroll and no clipping')
  if idx in contents:need(contents[idx]==c0,'same exact source row content over horizontal tiles')
  else:contents[idx]=c0
  need([c['text']for c in r['cells']]==data[idx]and finite_rect(r['rowRect'])and [c['cell']for c in r['cells']]==list(range(C))and all(contains(r['rowRect'],c['rect'],1)for c in r['cells'])and all(x['rect'][0]+x['rect'][2]<=y['rect'][0]+1 for x,y in zip(r['cells'],r['cells'][1:])),'exact native table whole row and ordered cell text')
  need(r['selected'] is None,'exact current selected locus row')
  pixelSeen=set()
  for c in r['cells']:
   j=c['cell'];tag='TH'if idx==0 or j==0 else'TD';need(c['tag']==tag and finite_rect(c['rect'])and c['ownerDocument']is True and c['connected']is True,'actual typed source table cell')
   need(c['paired'] is None and c['nearest'] is None,'no foreign pairing or selection style')
   bg=paper;texts=[data[idx][j]]
   nodes=c['nodes'];need([n['node']for n in nodes]==list(range(len(nodes)))and [n['text']for n in nodes]==texts,'exact native two-source text nodes in score cell')
   plain_source_font_owner(c,c,r['fonts'],c['rect'],tag,nodes,c['members'])
   want=[(i,k,k+1,v)for i,txt in enumerate(texts)for k,v in enumerate(txt)if not v.isspace()];need([(v['node'],v['offset'],v['end'],v['char'])for v in c['members']]==want,'complete native table per-node character roster')
   prior={}
   for n in nodes:
    need(n['connected']is True and n['within']is True and n['tag']==tag and n['path']==[]and contains(c['rect'],n['rect'],2),'exact native root or small distance text owner')
    mm=[v for v in c['members']if v['node']==n['node']]
    if mm:
     key,size=fontkey(mm[0],r['fonts']);line_anchor(mm,n['lines'],key,size,n['rect'])
   for v in c['members']:
    n=nodes[v['node']];mark=(idx,j,v['node'],v['offset']);required.add(mark);need(v['owner']=={k:n[k]for k in ('path','tag','connected','within','rect')}and finite_rect(v['rect'])and contains(c['rect'],v['rect'],2)and v['opacity']=='1'and v.get('fontStyle','normal')=='normal'and rgb(v['color'])==target,'actual exact native table owned glyph')
    X,Y,W,H=v['rect'];key,size=fontkey(v,r['fonts'])
    if clip[0]<=X and X+W<=clip[2]and clip[1]<=Y and Y+H<=clip[3]:ink_support(im,glyph_order(im,clip,v,key,size,pixelSeen,prior,v['node']),v['char'],key,size,target,bg);seen.add(mark)
 need(all(contents[i]['top']+contents[i]['height']<=contents[i+1]['top']+1/32 and abs(contents[i]['top']+contents[i]['height']-contents[i+1]['top'])<=1/32 for i in range(N-1)),'complete contiguous ordered source table rows')
 need(seen==required,'every source table character visible at least once in genuine native tiles');return len(seen)
CRITICAL_DOM={'hlt-documentary':'SECTION','hlt-references':'SECTION','hlt-doc-viewport':'DIV',DOC:'CANVAS','hlt-doc-asset':'P','hlt-doc-part-info':'P','hlt-doc-part':'SELECT','hlt-doc-label-toggle':'INPUT','hlt-doc-asset-mode':'SELECT','hlt-doc-camera-reset':'BUTTON','hlt-doc-lid-preview':'BUTTON','hlt-doc-load-preview':'BUTTON','hlt-comparison':'SECTION',DESK:'CANVAS','hlt-cmp-authority':'STRONG','hlt-cmp-controls':'FIELDSET','hlt-cmp-mode':'SELECT','hlt-cmp-offset':'SELECT','hlt-cmp-step':'SELECT','hlt-cmp-step-minus':'BUTTON','hlt-cmp-step-plus':'BUTTON','hlt-cmp-reading':'OUTPUT','hlt-cmp-comparison':'P','hlt-cmp-selection':'P','hlt-cmp-chart-note':'P','hlt-cmp-status':'SPAN','hlt-cmp-file':'INPUT','hlt-cmp-record-table':'TBODY','hlt-cmp-save':'BUTTON','hlt-cmp-report':'BUTTON','hlt-cmp-reset':'BUTTON','hlt-cmp-claim':'BUTTON','hlt-cmp-overview':'BUTTON','hlt-cmp-cards':'BUTTON','hlt-cmp-plan':'svg','hlt-cmp-curve':'svg'}
def layout_checks(rows,case,snap=None):
 width=int(case.split('_')[1])if case.startswith('narrow_')else 1440;need(len(rows)==2 and {r['theme']for r in rows}=={'light','dark'},'exact two native layout census')
 for q in rows:
  need(q['inner']==width and type(q['client'])is int and q['client']<=width and q['rootScroll']<=q['client']and q['bodyScroll']<=q['bodyClient']and q['scrollX']==0,'native root/body exact actual scrollbar/client')
  rr=q['rows'];need([r['i']for r in rr]==list(range(len(rr)))and rr[0]['tag']=='HTML'and rr[0]['parent']is None,'complete typed native DOM ancestry')
  ids={k:[r for r in rr if r['id']==k]for k in CRITICAL_DOM};need(all(len(ids[k])==1 and ids[k][0]['tag']==t for k,t in CRITICAL_DOM.items())and sum(r['tag']=='BODY'for r in rr)==1,'exact typed source DOM')
  ix={k:v[0]for k,v in ids.items()};body=next(r for r in rr if r['tag']=='BODY');need(body['parent']==0,'actual root-owned body')
  articles=[r for r in rr if r['tag']=='ARTICLE'and 'hlt0809'in r['cls'].split()];need(len(articles)==1,'exact source article');article=articles[0]
  def ancestors(r):
   out=[]
   while r['parent']is not None:
    need(type(r['parent'])is int and 0<=r['parent']<r['i'],'exact native DOM parent ordinal');r=rr[r['parent']];out.append(r)
   return out
  for k,r in ix.items():
   need(r['connected']is True and r['display']!='none'and r['visibility']=='visible'and r['rect'][2]>0 and r['rect'][3]>0 and article in ancestors(r),'native visible critical source owner '+k)
   if k.startswith('hlt-cmp-'):need(ix['hlt-comparison']in ancestors(r),'exact archive source ancestry')
   if k.startswith('hlt-doc-'):need(ix['hlt-documentary']in ancestors(r),'exact documentary source ancestry')
   if k not in ('hlt-cmp-record-table',):
    need(r['rect'][0]>=0 and r['rect'][4]<=q['client']+.01,'critical source owner entirely inside actual horizontal client '+k)
    for t in ancestors(r):
     if t['overflowX']in('hidden','clip'):need(t['rect'][0]-1<=r['rect'][0]and r['rect'][4]<=t['rect'][4]+1,'critical source owner is not clipped')
  need(ix['hlt-doc-viewport']in ancestors(ix[DOC]),'exact documentary canvas viewport')
  f=ix['hlt-cmp-file'];label=rr[f['parent']];need(f['inputType']=='file'and label['tag']=='LABEL'and q['file']=={'input':f['rect'],'label':label['rect']},'actual source file and immediate label')
  owners=[]
  for name in ('hlt-cmp-record-table',):
   table=ix[name];own=[t for t in ancestors(table)if t['tag']=='DIV'and 'hlt-scroll'in t['cls'].split()];need(len(own)==1 and rr[table['parent']]['tag']=='TABLE','exact native source table scroll owner');owners.extend(own)
  need(len({x['i']for x in owners})==1 and ix['hlt-comparison'] in ancestors(owners[0]),'exact single local source record scroll owner')
  refOwners=[r for r in rr if r['tag']=='DIV'and 'hlt-scroll'in r['cls'].split()and ix['hlt-references']in ancestors(r)and any(u['parent']==r['i']and u['tag']=='TABLE'for u in rr)];need(len(refOwners)==1,'exact one source reference table scroll owner');owners+=refOwners
  for r in rr:
   need(r['connected']is True and type(r['scroll'])is int and type(r['client'])is int and len(r['rect'])==6 and all(math.isfinite(x)for x in r['rect']),'finite connected native DOM')
   if r['display']=='none' or r['visibility']!='visible'or not r['rect'][2]or not r['rect'][3]:continue
   if r['rect'][0]>=0 and r['rect'][4]<=q['client']+.01:continue
   valid=False
   for t in ancestors(r):
    if t in owners and t['overflowX']in('auto','scroll')and t['rect'][0]>=0 and t['rect'][4]<=q['client']+.01 and t['scroll']>t['client']:valid=True;break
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
 need(all(a[x]==b[x]for x in ('kind','scene','camera','context','rendererCanvas','asset','rect','backing','scroll','pixelRatio','lidPreview','guardPreview','loadPreview'))and all(equal_numeric(a[x],b[x])for x in ('matrix','projection','inverse','position','zoom','aspect','fov')),'native ray gesture keeps exact current canvas/scene/context/camera/CSS viewport and pose')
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
 h=(nearest_documentary if k=='documentary'else nearest)(cam,g,*q['point']);need((h is None and q['hit'] is None and k=='documentary' and q['action'] is None)or(h is not None and equal_numeric(h,q['hit'])),'independent reciprocal actual ray geometry or truthful documentary background miss')
 owner=None if h is None else g['meshes'][h['mesh']]['owner'];need(owner==q['action'],'exact nearest original or source owner')
 id=cam['rendererCanvas'];events=between(a,z,transport);dn=ptr(events,q['pointer'],id,*q['point'],'pointerdown');up=ptr(events,q['pointer'],id,*q['point'],'pointerup')
 need(len(dn)==len(up)==1 and dn[0]['pointerId']==up[0]['pointerId']and dn[0]['ordinal']<up[0]['ordinal'],'actual trusted matching complete native pointer gesture')
 p,d,ev=doc(transport,a);camera_snapshot(cam,a,ev);need(g['documentToken']==a['documentToken']and a['ordinal']<g['ordinal']<dn[0]['ordinal']and g['raw']==a['raw']and g['rawUnits']==units(a['raw'])and g['writes']==a['writes']and g['lease']==a['lease'],'native ray exact current geometry receipt after pre snapshot before native down');native=[x for x in ev['nativeHits']if x['eventToken']==up[0]['eventToken']and x['kind']==k]
 need(len(native)==1,'exact native source ray call at actual owning pointer release');n=native[0]
 by={m['uuid']:m for m in g['meshes']}
 if k=='documentary':
  need(n['candidates'] is None and type(n['skipped']) is list,'actual recursive original documentary traversal')
  for x in n['skipped']:
   m=by.get(x['uuid']);need(m is not None and x['visible'] is (m['visible'] and m['ancestorVisible']) and x['glazing'] is m['glazing'] and (not x['visible'] or x['glazing']),'native skip solely exact original source glazing or effectively hidden ancestor')
 else:
  need(n['skipped']==[] and n['candidates']==[m['uuid']for m in g['meshes']if m['visible']],'exact source filtered visible desk ray candidate roster')

 for event in (dn[0],up[0]):
  need(event['documentToken']==a['documentToken']and event['context']==cam['context']and event['raw']==a['raw']and event['rawUnits']==units(a['raw'])and event['writes']==a['writes']and event['lease']==a['lease'],'actual source-owned down/up current raw/writes/lease/context')
  stable_camera(cam,event['camera']);native_camera_frame(event['camera'],event['ordinal'],ev,event['raw'],event['writes'],event['lease'])
 isolated_native_ray_capture(ev,dn[0],up[0]);
 stable_camera(cam,n['camera']);need(n['lease']==a['lease'],'native source ray has current exact snapshot lease');native_camera_frame(n['camera'],n['ordinal'],ev,n['raw'],n['writes'],n['lease'])
 end=z['graphics'][id];need(end['context']==cam['context']and end['rect']==cam['rect']and end['backing']==cam['backing']and end['lost']is False and z['scroll']==cam['scroll'],'actual source ray terminal snapshot same owned native canvas/viewport')
 final=[f for f in ev['frames']if f['id']==id and f['ordinal']<z['ordinal']];need(final and final[-1]['kind']=='draw'and final[-1]['bound']['scene']==cam['scene']and final[-1]['bound']['camera']==cam['camera']and final[-1]['context']==cam['context']and final[-1]['raw']==z['raw']and final[-1]['writes']==z['writes']and final[-1]['lease']==z['lease'] and current_frame_rect(final[-1],cam),'actual terminal ray source latest native draw with current raw/writes/lease and owned scene/context/viewport')
 need(up[0]['ordinal']==n['eventOrdinal']<n['ordinal']<z['ordinal']and n['documentToken']==a['documentToken']and n['context']==cam['context']and n['canvas']==id and n['raw']==a['raw']and n['writes']==a['writes']and n['rawUnits']==units(a['raw'])and equal_numeric(n['camera']['matrix'],cam['matrix'])and equal_numeric(n['camera']['projection'],cam['projection']),'native source ray executes on matching current camera/lease/state')
 origin,direction=independent_ray(cam,*q['point']);need(equal_numeric(n['origin'],origin)and equal_numeric(n['direction'],direction),'actual vendor ray origin/direction independent projection');nh=n['hit'];need((h is None and nh is None)or(h is not None and nh is not None and (nh['uuid'],nh['name'],nh['primitive'],nh['owner'])==(h['uuid'],h['name'],h['primitive'],owner)and equal_numeric(nh['distance'],h['distance'])and equal_numeric(nh['world'],h['world'])),'actual vendor nearest face/identity or genuine miss matches independent geometry')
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
 h=(nearest_documentary if k=='documentary'else nearest)(cam,g,*q['point']);need(h and equal_numeric(h,q['hit']),'exact nonaction independent source ray')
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
def part_event_key(a,e):return (a['page'],a['loader'],e['ordinal'])
def source_part_events(events):
 return [e for e in events if e.get('id')=='hlt-doc-part' and e.get('type')in('input','change')]
def expected_part_path(asset,old,target):
 options=list(parts(asset));need(old in options and target in options and old!=target,'exact distinct expected source part path endpoints')
 i,j=options.index(old),options.index(target);direction=1 if i<j else -1
 direct=[['ArrowDown'if direction>0 else'ArrowUp',options[k]]for k in range(i+direction,j+direction,direction)]
 via_home=([['Home',options[0]]]if i!=0 else[])+[['ArrowDown',options[k]]for k in range(1,j+1)]
 via_end=([['End',options[-1]]]if i!=len(options)-1 else[])+[['ArrowUp',options[k]]for k in range(len(options)-2,j-1,-1)]
 return min((direct,via_home,via_end),key=len)
def native_part_events(a,z,part,events,ev,used,path=None):
 # Every real keyboard SELECT change yields one trusted native input and
 # one trusted change, each with the exact current ordered source options.
 # A single named path may include several deliberate intermediate choices.
 asset=a['documentary']['assetMode'];old=a['documentary']['part'];roster=parts(asset)
 need(asset==z['documentary']['assetMode']and old in roster and part in roster and old!=part and z['documentary']['part']==part and z['documentary']['partInfo'].startswith(roster[part][0]+' · ')and z['documentary']['labelText']==roster[part][0],'actual distinct original documentary part/source label')
 need((a['page'],a['loader'],a['frame'],a['documentToken'],a['url'],a['timeOrigin'])==(z['page'],z['loader'],z['frame'],z['documentToken'],z['url'],z['timeOrigin'])and ev['documentToken']==a['documentToken'] and a['ordinal']<z['ordinal']and a['time']<=z['time'] and a['raw']==z['raw']and a['rawUnits']==z['rawUnits']==units(a['raw'])and a['writes']==z['writes']and a['lease']==z['lease']==lease_at(ev,a['ordinal'])==lease_at(ev,z['ordinal']),'exact own named source part selection custody/document/time bracket')
 values=[part]
 if path is not None:need(path==expected_part_path(asset,old,part),'exact independently derived finite keyboard path');values=[v for _,v in path]
 rows=source_part_events(events);need(len(rows)==2*len(values),'exact complete native input/change pair roster for source part selection')
 claimed=[];prevOrd=a['ordinal'];prevTime=a['time'];tokens=set()
 for i,value in enumerate(values):
  opts=[dict(value=k,disabled=False,selected=k==value)for k in roster]
  for typ,e in zip(('input','change'),rows[i*2:i*2+2]):
   need(e['type']==typ and e['stage']=='early'and e['tag']=='SELECT'and e['trusted']is True and e['currentWindow']is True and e['targetWindow']is False and e['targetDocument']is False and e['currentTargetNull']is False and type(e['phase'])is int and e['phase']==1 and e['selectCurrent']is True and e['selectValue']==value,'exact native trusted current source SELECT input/change identity/value')
   got=e['selectOptions'];need(type(got)is list and len(got)==len(opts)and all(type(r)is dict and set(r)=={'value','disabled','selected'}and type(r['value'])is str and type(r['disabled'])is bool and type(r['selected'])is bool for r in got)and got==opts,'exact ordered enabled native source part option roster, only actual target selected')
   need(type(e['ordinal'])is int and prevOrd<e['ordinal']<z['ordinal'] and type(e['time'])in(int,float)and math.isfinite(e['time'])and prevTime<=e['time']<=z['time'] and type(e['eventToken'])is int and e['eventToken']>0 and e['eventToken']not in tokens and sum(x.get('eventToken')==e['eventToken']for x in ev['events'])==1,'exact unique chronological own native part input/change event')
   need(e['documentToken']==a['documentToken']and e['timeOrigin']==a['timeOrigin']and e['url']==a['url']and e['raw']==a['raw']and e['rawUnits']==units(a['raw'])and e['writes']==a['writes']and e['lease']==a['lease']==lease_at(ev,e['ordinal']),'exact current raw/lease/document source select event')
   k=part_event_key(a,e);need(k not in used and k not in claimed,'native part SELECT event consumed exactly once in named bracket');claimed.append(k);tokens.add(e['eventToken']);prevOrd=e['ordinal'];prevTime=e['time']
 used.update(claimed);return True
def native_part_change(a,z,part,events,ev,used):
 return native_part_events(a,z,part,events,ev,used)
def verify_part_event_ledger(transport,used):
 actual=[(p['id'],d['frame']['loaderId'],e['ordinal'])for p in transport for d in p['documents']for e in source_part_events(d['evidence']['events'])]
 need(len(actual)==len(set(actual))and set(actual)==used,'complete exact per-document native part SELECT input/change roster, no unbracketed or duplicated event')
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
   need(all(type(x)is int and x>1 for x in ordinals)and len(ordinals)==len(set(ordinals)),'unique same-document external source snapshot/geometry observation ordinal')
   boot=ev['bootstrap'];term=d['terminal']
   need(all(type(q['time'])in(int,float)and math.isfinite(q['time'])and boot['time']<=q['time']<=term['time'] and q['ordinal']<=term['ordinal'] and (q['ordinal']!=term['ordinal']or q==term)for q in rows),'exact external native snapshot/geometry clock after bootstrap and before current terminal')
   # Current document bitmap operations are global oids; they cannot be
   # reused by an external source observation, a texture paint or another
   # native event. The historical image receipt is immutable across views.
   chain=original_bitmap_rows(ev)if any(q['type']=='image/png'for q in ev.get('blobs',[]))else []
   bitmap={q['ordinal']for q in chain}
   need(not bitmap.intersection(ordinals),'external snapshot/geometry cannot alias native historical bitmap source oid')
   # The source awaits parseAsync before installing the historical active
   # scene. A current ready history snapshot already witnesses attachment,
   # even when the next explicit geometry capture is still later.
   for q in snapshots:
    d0=q.get('documentary',{})
    if q['documentToken']==t and d0.get('assetMode')=='history'and d0.get('ready')=='true':
     need(chain and chain[-1]['ordinal']<q['ordinal'] and chain[-1]['time']<=q['time'],'mandatory source loader revoke precedes actual ready historical asset attachment snapshot')
   for g in (q for q in geometry if q['documentToken']==t and q['kind']=='desk'):
    for m in g['meshes']:
     tx=m.get('texture')
     if tx is None:continue
     chain=[tx['paint'],tx['border'],*tx['call']['measureHistory'],tx['call']]
     need(all(q['documentToken']==t and type(q['ordinal'])is int and q['ordinal']>1 and type(q['time'])in(int,float) and math.isfinite(q['time']) and boot['time']<=q['time'] and q['ordinal']not in bitmap for q in chain),'historical bitmap oids cannot alias exact source label paint/border/measure/fill; all follow bootstrap')
   for pair in p.get('pagehide',[]):
    for q in (pair['early'],pair['late']):
     if q['documentToken']==t:need(type(q['ordinal'])is int and q['ordinal']>1 and type(q['time'])in(int,float)and math.isfinite(q['time']) and boot['time']<=q['time'] and q['ordinal']not in bitmap,'same current native pagehide follows bootstrap and cannot alias bitmap oid')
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
 canvas=cam['rendererCanvas'];need(canvas in(DOC,DESK),'exact one native source model canvas');name='hlt-qa-physical-overlay';cover=q['cover'];uncover=q['uncover'];pt=q['pointer'];pid=down['pointerId'];token=down['eventToken'];dord=down['ordinal']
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
 canvas=cam['rendererCanvas'];cover=q['cover'];uncover=q['uncover'];x,y=q['point'];mode=q['kind'];pointer=q['pointer'];name='hlt-qa-physical-overlay'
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
   extra=[x for x in e if x['type']=='pointerleave'and x is not v];need([(x['id'],x['tag'])for x in extra]==([('hlt-doc-viewport','DIV'),('hlt-documentary','SECTION')]if canvas==DOC else [('hlt-comparison','SECTION')])+[('hlt0809','ARTICLE'),('MAIN','MAIN')]and all(v['ordinal']<x['ordinal']<m['ordinal'] and same(x,'pointerleave',x['id'],1)and x['canvasCurrent']is None and x['context']is None and type(x['eventToken'])is int and x['eventToken']>0 for x in extra)and len({x['eventToken']for x in [*chain,*extra]})==len(chain)+len(extra) and all(x['ordinal']<y['ordinal']and x['time']<=y['time']for x,y in zip(extra,extra[1:])),'actual same-pointer ordered exact native source ancestor leaves before physically foreign held move')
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
 hit=(nearest_documentary if renderer=='documentary'else nearest)(cam,g,*q['point']);need(hit and equal_numeric(hit,q['hit']),'independent current source-covered ray target')
 p,d,ev=doc(transport,a);e=between(a,z,transport);dn=ptr(e,q['pointer'],canvas,*q['point'],'pointerdown');need(len(dn)==1,'actual trusted source down before foreign physical overlay')
 camera_snapshot(cam,a,ev);camera_snapshot(q['afterCamera'],z,ev);stable_camera(cam,q['afterCamera']);stable_camera(cam,dn[0]['camera'])
 urls=native_capture_urls(p,d,index)
 nativeLeaveOnly=overlay_capture_proof(q,a,z,ev,e,dn[0],cam,urls)
 return overlay_owner_proof(q,a,z,ev,e,dn[0],cam,nativeLeaveOnly)
def planned_forms():
 forms=[('mode',['mode','near']),('mode',['mode','high']),('mode',['mode','low']),('offset',['offset',-2]),('offset',['offset',0]),('offset',['offset',2]),('step',['step',1]),('step',['step',4]),('step-minus',['step-minus']),('reset',['reset'])]
 out={'form-'+'-'.join(str(x)for x in act):('#hlt-cmp-'+sel,act)for sel,act in forms}
 visual=[('near',[('mode',['mode','near']),('offset',['offset',2]),('step',['step',1]),('step',['step',2])]),('high-full',[('mode',['mode','high']),('offset',['offset',-2]),('step',['step',4])])]
 for theme in ('light','dark'):
  out['visual-'+theme+'-reset']=('#hlt-cmp-reset',['reset'])
  for tag,ops in visual:
   for j,(sel,act)in enumerate(ops):out['visual-'+theme+'-'+tag+'-'+str(j)]=('#hlt-cmp-'+sel,act)
 return out
def visual_parts():
 return {'direct':{'whole':'0','port':'8','coil':'21','control':'47','remote-top':'46','top':'8','side':'2','rear':'65','feet':'4','cord':'73'},'history':{'whole':'25','port':'36','coil':'27','control':'61','side':'44','top':'26','rear':'3'}}
def asset_event_rows(events):return [e for e in events if e.get('id')=='hlt-doc-asset-mode'and e.get('type')in('input','change')]
def native_asset_event_pair(a,z,target,ev,events,used):
 rows=asset_event_rows(events);need([e['type']for e in rows]==['input','change'],'exact actual native source asset SELECT input/change pair')
 opts=[dict(value=k,disabled=False,selected=k==target)for k in('direct','history')]
 for e in rows:
  need(e['tag']=='SELECT'and e['stage']=='early'and e['trusted']is True and e['currentWindow']is True and e['targetWindow']is False and e['targetDocument']is False and e['currentTargetNull']is False and type(e['phase'])is int and e['phase']==1 and e['selectCurrent']is True and e['selectValue']==target and type(e['selectOptions'])is list and len(e['selectOptions'])==2 and all(type(o)is dict and set(o)=={'value','disabled','selected'}and type(o['value'])is str and type(o['disabled'])is bool and type(o['selected'])is bool for o in e['selectOptions']) and e['selectOptions']==opts,'actual native source asset selected before source restores old value pending validation')
  need(e['documentToken']==a['documentToken']and e['url']==a['url']and e['timeOrigin']==a['timeOrigin']and type(e['ordinal'])is int and a['ordinal']<e['ordinal']<z['ordinal']and type(e['time'])in(int,float)and math.isfinite(e['time'])and a['time']<=e['time']<=z['time']and e['raw']==a['raw']and e['rawUnits']==units(a['raw'])and e['writes']==a['writes']and e['lease']==a['lease']==lease_at(ev,e['ordinal'])and type(e['eventToken'])is int and e['eventToken']>0 and sum(x.get('eventToken')==e['eventToken']for x in ev['events'])==1,'exact native source asset event unique document/custody/lease')
  k=part_event_key(a,e);need(k not in used,'one native asset event consumed exactly once');used.add(k)
 need(rows[0]['ordinal']<rows[1]['ordinal'] and rows[0]['time']<=rows[1]['time'],'ordered native asset source input then change')
 return rows
def native_asset_change(q,snap,gs,transport,expected,used):
 a,z=snap[q['before']],snap[q['after']];old,target=q['old'],q['asset'];need(re.fullmatch(r'asset-\d+-'+old+'-'+target,q['name'])and q['before']==q['name']+':before'and q['after']==q['name']+':after'and old in('direct','history')and target in('direct','history')and old!=target,'actual exact named async source asset selection')
 ad,zd=a['documentary'],z['documentary'];need(ad['assetMode']==old and zd['assetMode']==target and ad['assetDisabled']is False and zd['assetDisabled']is False and ad['ready']==zd['ready']=='true'and zd['part']=='0'and zd['guardPreview']=='false','exact current source asset after validation and source first part reset')
 need((a['page'],a['frame'],a['loader'],a['documentToken'],a['executionContext'],a['timeOrigin'],a['url'])==(z['page'],z['frame'],z['loader'],z['documentToken'],z['executionContext'],z['timeOrigin'],z['url']) and a['ordinal']<z['ordinal']and a['time']<=z['time']and a['raw']==z['raw']and a['rawUnits']==z['rawUnits']==units(a['raw'])and a['writes']==z['writes'] and a['lease']==z['lease'],'one unchanged native document/custody bracket around actual async source selection')
 ev=doc(transport,a)[2];rows=native_asset_event_pair(a,z,target,ev,between(a,z,transport),used)
 g0,g=gs[q['geometryBefore']],gs[q['geometry']];c0,c=q['cameraBefore'],q['camera']
 need(a['ordinal']<g0['ordinal']<rows[0]['ordinal']<rows[1]['ordinal']<z['ordinal']<g['ordinal'] and g0['asset']==old and g['asset']==target and g0['kind']==g['kind']=='documentary'and g0['scene']==g['scene']==c0['scene']==c['scene']and g0['context']==g['context']==c0['context']==c['context'] and g0['documentToken']==g['documentToken']==a['documentToken'],'exact current native original asset geometry before and after source validation')
 need(c0['asset']==old and c['asset']==target and preview_key(g0)==preview_key(ad)==preview_key(c0)and preview_key(g)==preview_key(zd)==preview_key(c),'exact independent old/new source geometry and native preview state')
 camera_snapshot(c0,a,ev);camera_snapshot(c,z,ev);check_preset(c,'documentary','whole',expected);return True
def verify_asset_event_ledger(transport,used):
 actual=[(p['id'],d['frame']['loaderId'],e['ordinal'])for p in transport for d in p['documents']for e in asset_event_rows(d['evidence']['events'])]
 need(len(actual)==len(set(actual))and set(actual)==used,'complete per-document native source asset event ledger, no omitted or duplicate transition')
 return True
def action_verify(q,snap,gs,transport,expected,used,index,part_used,asset_used):
 k=q['kind']
 if k=='assetChange':native_asset_change(q,snap,gs,transport,expected,asset_used);return
 if k in ('drag','touchCancel','focus','unheld'):nonaction_verify(q,snap,gs,transport);return
 if k in ('overlayRelease','overlayMove'):overlay_verify(q,snap,gs,transport,index);return
 if k=='loopForm':
  a,z=snap[q['before']],snap[q['after']];ev=between(a,z,transport);act=q['action'];selector=q['selector'];roster=planned_forms()
  need(q['name']in roster and (selector,act)==roster[q['name']],'exact planned native source form control/action')
  if act[0]in ('mode','offset','step'):
   matches=[x for x in ev if x['type']in('input','change')and x['id']==selector[1:]]
   need([x['type']for x in matches]==['input','change'],'exact one current native source input/change pair')
   options={'mode':MODES,'offset':OFFSETS,'step':STEPS}[act[0]]
   for x in matches:
    need(x['tag']=='SELECT'and x['selectValue']==str(act[1])and x['selectCurrent']is True and x['trusted']is True and x['stage']=='early'and x['currentWindow']is True and x['phase']==1 and x['documentToken']==a['documentToken']and x['raw']==a['raw']and x['rawUnits']==units(a['raw'])and x['writes']==a['writes']and x['lease']==a['lease']==lease_at(doc(transport,a)[2],x['ordinal']),'actual native current source SELECT input/change exact document/value/lease')
    need(type(x['selectOptions'])is list and all(type(o)is dict and set(o)=={'value','disabled','selected'}and type(o['value'])is str and type(o['disabled'])is bool and type(o['selected'])is bool for o in x['selectOptions'])and x['selectOptions']==[dict(value='',disabled=True,selected=False),*[dict(value=str(v),disabled=False,selected=v==act[1])for v in options]],'actual exact finite source selectable options; Unknown disabled display-only')
   need(matches[0]['ordinal']<matches[1]['ordinal'] and matches[0]['eventToken']!=matches[1]['eventToken'],'distinct ordered native source input/change events')
  else:
   matches=[x for x in ev if x['type']=='click'and x['id']==selector[1:]and x['tag']=='BUTTON'and x['trusted']is True and x['stage']=='early'];need(len(matches)==1,'one exact trusted native source key click')
  need(all(x['raw']==a['raw']and x['writes']==a['writes']and x['lease']==a['lease']for x in matches),'actual native source form and lease');bracket_write(transport,a,z,transition(state(a['raw']),act),used);return
 if k=='preview':
  a,z=snap[q['before']],snap[q['after']];g=gs[q['geometry']];c=q['camera'];control=q['control'];need(control in ('lid','load')and a['documentary']['assetMode']==z['documentary']['assetMode']=='direct'and a['documentary'][control+'Preview']!=z['documentary'][control+'Preview']and all(a['documentary'][k+'Preview']==z['documentary'][k+'Preview']for k in ('lid','guard','load')if k!=control) and a['documentary'][control+'Disabled']is False,'exact one original authored source passive overlay/capsule toggled')
  e=[v for v in between(a,z,transport)if v['type']=='click'and v['id']=='hlt-doc-'+control+'-preview'and v['trusted']and v['stage']=='early'and v['tag']=='BUTTON'];need(len(e)==1,'actual trusted native original source preview control');unchanged(a,z,'source preview has no fictional write')
  need(g['kind']=='documentary'and g['asset']=='direct'and preview_key(g)==preview_key(z['documentary'])==preview_key(c)and g['documentToken']==z['documentToken']and g['ordinal']>z['ordinal']and g['scene']==c['scene']and g['context']==c['context'],'exact source geometry after passive cover/capsule state')
  camera_snapshot(c,z,doc(transport,z)[2]);return
 if k=='inspectionMask':
  a,z=snap[q['before']],snap[q['after']];gb,g=gs[q['geometryBefore']],gs[q['geometry']];cb,c=q['cameraBefore'],q['camera'];view=q['view'];target=str(view=='feet').lower()
  need((q['name'],view,target)in (('inspection-guard-hidden','feet','true'),('inspection-guard-restored','whole','false'))and a['documentary']['assetMode']==z['documentary']['assetMode']==gb['asset']==g['asset']=='direct'and a['documentary']['guardPreview']!=z['documentary']['guardPreview']==target and all(a['documentary'][k+'Preview']==z['documentary'][k+'Preview']for k in ('lid','load')),'exact source original guard mask toggle only')
  e=[v for v in between(a,z,transport)if v['type']=='click'and v['tag']=='BUTTON'and v['trusted']is True and v['stage']=='early'and v.get('viewChoice')==view and v.get('viewOwner')is True];need(len(e)==1 and a['ordinal']<gb['ordinal']<e[0]['ordinal']<z['ordinal']<g['ordinal'],'actual owned native source underside view button and before/after source geometry')
  need(preview_key(gb)==preview_key(a['documentary'])==preview_key(cb)and preview_key(g)==preview_key(z['documentary'])==preview_key(c)and gb['documentToken']==g['documentToken']==a['documentToken']==z['documentToken'],'exact current native original guard geometry identity')
  x=next(m for m in gb['meshes']if m['name']=='Toe_guard');y=next(m for m in g['meshes']if m['name']=='Toe_guard');need(x['uuid']==y['uuid']and x['visible']is (view=='feet')and y['visible']is(view!='feet')and all(x[k]==y[k]for k in x if k!='visible'),'only exact original toe guard mesh visibility toggled; geometry untouched')
  for B,A in zip(gb['meshes'],g['meshes']):need(B['uuid']==A['uuid']and all(B[k]==A[k]for k in B if not (B['uuid']==x['uuid']and k=='visible')),'all other original/additive geometry unchanged by source mask')
  unchanged(a,z,'original inspection mask no fictional write');camera_snapshot(cb,a,doc(transport,a)[2]);camera_snapshot(c,z,doc(transport,z)[2]);check_preset(c,'documentary',view,expected);return
 if k in ('part','partPrime'):
  a,z=snap[q['before']],snap[q['after']];part=q['id'];asset=q['asset'];need(asset==a['documentary']['assetMode']==z['documentary']['assetMode']and part in parts(asset),'exact source original or installed part roster')
  native_part_change(a,z,part,between(a,z,transport),doc(transport,a)[2],part_used);unchanged(a,z,'documentary part choice no fictional write')
  camera_snapshot(q['camera'],z,doc(transport,z)[2]);check_preset(q['camera'],'documentary',parts(asset)[part][1],expected);floating_label_geometry(q,z,z,q['camera'],expected,screen=False);return
 if k=='partPath':
  a,z=snap[q['before']],snap[q['after']];need(q['asset']==a['documentary']['assetMode']==z['documentary']['assetMode'],'exact named native part path source asset');native_part_events(a,z,q['id'],between(a,z,transport),doc(transport,a)[2],part_used,q['path']);return
 if k=='visualCam':
  g=gs[q['geometry']];name=q['name'];theme=name.split('-')[0];tail=name[len(theme)+1:];kind=g['kind'];asset=g['asset']if kind=='documentary'else'desk'
  need(tail.startswith(asset+'-'),'exact themed source camera identity');view=tail[len(asset)+1:].removesuffix('-original-only');check_preset(q['camera'],kind,view,expected);return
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
  unchanged(a,z,'native chooser cancellation no write');need(any(x['type']=='cancel'and x['trusted']and x['id']=='hlt-cmp-file'and not x.get('files')for x in between(a,z,transport)),'actual native chooser cancel and empty native FileList')
 elif k=='consent':
  need(a['ledger']['modal']and not z['ledger']['modal'],'actual native modal before and after replacement');need(any(x['type']=='click'and x['trusted']and x['id']=='hlt-cmp-accept'for x in between(a,z,transport)),'actual trusted affirmative source consent')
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
ROLE_TAGS={'h1.pageTitle':'H1','#hlt-doc-asset':'P','#hlt-doc-part-info':'P','#hlt-cmp-reading':'OUTPUT','#hlt-cmp-comparison':'P','#hlt-cmp-selection':'P','#hlt-cmp-chart-note':'P','#hlt-cmp-authority':'STRONG','#hlt-cmp-status':'SPAN'}
def source_image_owner(q,selector):
 need(q['connected']is True and q['ownerDocument']is True,'actual current exact source image owner')
 if selector in ROLE_TAGS:need(q['tag']==q['rootTag']==ROLE_TAGS[selector]and(q['id']==selector[1:]if selector.startswith('#')else'pageTitle'in q['classes']),'native typed source text role')
 elif selector=='#'+DOC:need(q['tag']=='CANVAS'and q['id']==DOC and q['parentId']=='hlt-doc-viewport'and q['parentTag']=='DIV','exact native documentary source canvas owner')
 elif selector=='#'+DESK:need(q['tag']=='CANVAS'and q['id']==DESK and q['parentId']=='hlt-comparison'and q['parentTag']=='SECTION','exact native detached comparison source canvas owner')
 elif selector in('#hlt-cmp-plan','#hlt-cmp-curve'):need(q['tag']=='svg'and q['id']==selector[1:],'exact current source chart owner')
 elif selector=='.hlt-io label:has(#hlt-cmp-file)':need(q['tag']=='LABEL','exact current source chooser label')
 else:need(False,'unknown source image owner')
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
def label_native_ranges(v):
 # Exact source CSS .94rem with the fixed document root 16px and regular
 # Schola body face. Keep the source typography, line and Range owner
 # proof even for all 66 offscreen part sweep receipts (no pixel claim).
 s=v['style'];need(v['rootFontSize']=='16px'and s['size']=='15.04px'and s['weight']=='400'and s['fontStyle']=='normal'and s['font'].split(',')[0].strip().strip(chr(34)).strip(chr(39))=='TeX Gyre Schola','exact source .94rem documentary label font descriptor')
 key,size=fontkey({**s,'fontReady':v['fontReady'],'fontQuery':v['fontQuery']},v['fonts']);need(key=='TeX Gyre Schola/400'and size==15.04,'exact independently pinned native label typeface and size')
 with TTFont(FONT_PATHS[key],lazy=True)as f:
  height=round(size*(f['hhea'].ascent-f['hhea'].descent)/f['head'].unitsPerEm)
 face=ImageFont.truetype(FONT_PATHS[key],round(size));prior={}
 for n in v['nodes']:
  mm=[m for m in v['members']if m['node']==n['node']]
  need(mm and all(finite_rect(r)and r[2]>0 and abs(r[3]-height)<=.51 for r in n['lines']),'exact pinned Schola native source line extent')
  lines=n['lines'];line_anchor(mm,lines,key,size,n['rect'])
  need(all(a[1]<b[1] for a,b in zip(lines,lines[1:])),'native source label lines strictly increase vertically in DOM Range order')
  used=[]
  for m in mm:
   r=m['rect'];i=next(i for i,L in enumerate(lines)if abs(r[1]-L[1])<=1 and contains(L,r,1))
   if not used or i!=used[-1]:used.append(i)
  need(used==list(range(len(lines))),'every source label native line consumed exactly once in first-seen member order')
  for m in mm:
   x,y,w,h=m['rect'];advance=face.getlength(m['char']);need(advance>0 and .45*advance<=w<=1.8*advance+1 and abs(h-height)<=.51,'actual native source label member advance and font height')
   if n['node'] in prior:
    earlier,aw=prior[n['node']];X,Y,W,H=earlier['rect']
    if abs(y-Y)<=1:need(x>=X+max(.25,.45*aw)and x>=X+W-1.5,'ordered native same-line label advances, no swapped/co-located source member')
    else:need(y>Y+max(1,min(h,H)*.35),'ordered native label wraps to distinct next line')
   prior[n['node']]=(m,advance)
 return True

def floating_label_geometry(q,a,z,c,expected,screen=True):
 from ray import source_visible_part_point
 before=q['floatingLabelBefore'];after=q['floatingLabelAfter']
 if c['kind']=='desk':
  need(before is None and after is None,'no foreign documentary floating label on detached board');return None
 need(before==after and isinstance(before,dict),'exact native source label same pre/post compositor');v=before;d=a['documentary'];dataset=v['dataset'];need(d==z['documentary']and v['id']=='hlt-doc-part-label'and v['tag']=='DIV'and v['owner']is True and v['parent']=='hlt-doc-viewport'and v['canvas']==DOC and v['checked']is d['label']and v['theme']==a['theme'],'exact source native floating label current source selection and theme')
 need(a['documentToken']==z['documentToken']==v['documentToken'] and v['ownerDocument']is True and d['labelOwner']is True and d['labelHidden'] is v['hidden'] and d['labelText']==v['text'] and d['labelDataset']==dataset and set(dataset)=={'anchorX','anchorY','sourcePart','sourceAsset','shifted'},'exact same current source snapshot label visibility/text/data and document ownership')
 R=v['rect'];need(set(R)=={'x','y','width','height'}and finite_rect([R[k]for k in ('x','y','width','height')])and d['labelRect']==dict(R,right=R['x']+R['width'],bottom=R['y']+R['height']),'exact source snapshot and native floating label current measured border box')
 rows=expected['directVariants'][preview_key(c)]if d['assetMode']=='direct'else expected['geometry']['history']
 independent=[{**m,'uuid':'independent-'+'.'.join(map(str,m['path']))}for m in rows];point0=source_visible_part_point(c,independent,d['part'])if v['checked']else None
 if point0 is None:
  need(v['hidden']is True and v['display']=='none'and v['visibility']=='hidden'and all(dataset.get(k)is None for k in ('anchorX','anchorY','sourcePart','sourceAsset','shifted')),'no visible source-surface owner or checked label: native hidden and no stale anchor')
  return None
 X,Y,depth=project(c,point0);r=c['rect'];nx=2*(X-r['x'])/r['width']-1;ny=1-2*(Y-r['y'])/r['height']
 need(abs(nx)<=.95 and abs(ny)<=.90 and abs(depth)<=1,'independently visible source-owned surface anchor')
 need(v['hidden']is False and v['display']!='none'and v['visibility']=='visible'and v['position']=='absolute'and v['pointerEvents']=='none'and v['zIndex']=='1'and v['opacity']=='1'and v['transform']=='none'and v['boxSizing']=='border-box'and v['offsetParentOwner']is True,'exact native source label visible/current owner and no foreign transform')
 text=d['partInfo'].split(' · ',1)[0];need(v['text']==text==parts(d['assetMode'])[d['part']][0],'exact source component label')
 R=v['rect'];x,y,w,h=(R[k]for k in('x','y','width','height'));cx,cy,CW,CH=v['viewport'];need(equal_numeric([cx,cy,CW,CH],[r[k]for k in('x','y','width','height')])and 0<w<=.8*CW+1/64 and 0<h<=CH and cx<=x and cy<=y and x+w<=cx+CW and y+h<=cy+CH,'actual fitted source label entirely contained in present canvas border box')
 need(len(v['scrollSize'])==len(v['clientSize'])==2 and all(type(t)is int and t>=0 for t in [*v['scrollSize'],*v['clientSize']])and all(a<=b for a,b in zip(v['scrollSize'],v['clientSize']))and abs(float(v['maxWidth'].removesuffix('px'))-.8*CW)<=.04,'actual source measured wrapped label without clipped text')
 need(set(dataset)=={'anchorX','anchorY','sourcePart','sourceAsset','shifted'}and dataset['sourcePart']==d['part']and dataset['sourceAsset']==d['assetMode']and dataset['shifted']in('true','false'),'exact current native label source anchor dataset')
 ax=float(dataset['anchorX']);ay=float(dataset['anchorY']);need(math.isfinite(ax)and math.isfinite(ay)and abs(cx+ax-X)<=.035 and abs(cy+ay-Y)<=.035,'actual serialized anchor tied to independent visible source surface ray')
 ix=min(.5,(CW-w)/2);iy=min(.5,(CH-h)/2);wantX=cx+ax-w/2;wantY=cy+ay-1.1*h
 left=min(max(wantX,cx+ix),cx+CW-w-ix);top=min(max(wantY,cy+iy),cy+CH-h-iy)
 need(abs(x-left)<=.04 and abs(y-top)<=.04 and abs(cx+float(v['left'].removesuffix('px'))-left)<=.04 and abs(cy+float(v['top'].removesuffix('px'))-top)<=.04,'exact source bounded native display box from independently proven anchor, not moved anchor')
 need(dataset['shifted']==str(left!=wantX or top!=wantY).lower(),'truthful actual clamped-display indicator')
 paper,ink=paper_ink(v['theme']);border=(41,39,32)if v['theme']=='light'else(213,196,165);need(rgb(v['background'])==paper and rgb(v['border'])==border,'exact original source panel/outline palette')
 # Source text remains exact even on the 29 native part sweeps without
 # screenshot. Independent per-member source face and first-seen line order
 # are mandatory; no fabricated compositor pixel claim for screen=False.
 need(v['rootTag']=='DIV'and v['fontReady']is True and v['fontQuery']==font_query(v['style'])and v['style']['font'].split(',')[0].strip().strip(chr(34))=='TeX Gyre Schola'and v['style']['weight']=='400'and v['style']['fontStyle']=='normal'and abs(float(v['style']['size'].removesuffix('px'))-.94*float(v['rootFontSize'].removesuffix('px')))<=.02 and float(v['rootFontSize'].removesuffix('px'))==16,'exact current source floating label typography')
 need(v['whiteSpace']=='normal'and v['wordBreak']=='normal'and v['overflowWrap']=='anywhere','exact actual source wrapped text CSS')
 bounds=[x,y,w,h];nodes=v['nodes'];members=v['members'];need([n['node']for n in nodes]==list(range(len(nodes)))and ''.join(n['text']for n in nodes)==text,'exact native visible label text roster')
 plain_source_font_owner(v,v['style'],v['fonts'],bounds,'DIV',nodes,members);label_native_ranges(v)
 want=[(n['node'],i,i+len(c),c)for n in nodes for i,c in enumerate(n['text'])if not c.isspace()];need([(m['node'],m['offset'],m['end'],m['char'])for m in members]==want,'exact native source label nonspace member roster')
 seen=set();prior=None;face=ImageFont.truetype(FONT_PATHS['TeX Gyre Schola/400'],15)
 for n in nodes:
  mm=[m for m in members if m['node']==n['node']]
  if mm:
   key,size=fontkey(mm[0],v['fonts']);need(key=='TeX Gyre Schola/400'and abs(size-15.04)<.02,'exact source label font');line_anchor(mm,n['lines'],key,size,n['rect'])
 for m in members:
  r=m['rect'];need(finite_rect(r)and r[2]>0 and r[3]>0 and tuple(r)not in seen and contains(bounds,r,1)and m['opacity']=='1'and rgb(m['color'])==ink,'exact unique visible source label native glyph bounds and palette');seen.add(tuple(r));advance=face.getlength(m['char']);need(advance>0 and .45*advance<=r[2]<=1.8*advance+1,'exact independently pinned label member advance')
  if prior:
   q,padvance=prior;need(r[0]>=q[0]+max(.25,.45*padvance)and r[0]>=q[0]+q[2]-1.5 if abs(r[1]-q[1])<=1 else r[1]>q[1]+max(1,min(r[3],q[3])*.35),'actual ordered source label character and wrapped line progression')
  prior=(r,advance)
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
  r=row['actual'];need(r['ownerTag']=='DIV'and 'hlt-scroll'in r['ownerClass'].split()and r['ownerConnected']is True and r['ownerTable']=='hlt-cmp-record-table'and r['documentOwner']is True,'exact actual record table scroll owner')
  x,y,w,h=r['rect'];rx,ry,rw,rh=r['rowRect'];need(row['clip'][0]==max(0,math.floor(x))and row['clip'][1]==math.floor(ry)and row['clip'][2]<=math.ceil(x+w)and row['clip'][3]==math.ceil(ry+rh),'actual table tile exact owner crop enclosure')
 if k=='webgl':
  c=q['camera'];cb=q['cameraBefore'];kind=c['kind'];id=c['rendererCanvas'];camera_check(c,kind);camera_snapshot(cb,a,ev);camera_snapshot(c,z,ev);stable_camera(cb,c)
  need(not any(x['id']==id and a['ordinal']<x['ordinal']<z['ordinal']for x in ev['frames'])and cb['renderOrdinal']==c['renderOrdinal'],'static native screenshot no source draw or clear between pre/post source camera/snapshot')
  need(geometry is not None and geometryBefore is not None and geometry['id']==q['geometry']and geometryBefore['id']==q['geometryBefore']and geometry['id']!=geometryBefore['id']and {k:v for k,v in geometry.items()if k not in('id','ordinal','time')}=={k:v for k,v in geometryBefore.items()if k not in('id','ordinal','time')}and geometry['raw']==a['raw']==z['raw'] and geometryBefore['ordinal']<a['ordinal']<geometry['ordinal']<z['ordinal'] and all(g['documentToken']==a['documentToken']and g['rawUnits']==units(a['raw'])and g['writes']==a['writes']and g['lease']==a['lease']for g in (geometry,geometryBefore)),'exact current pre/post native screenshot geometry source ordinal/identity/raw')
  need(c['context']==a['graphics'][id]['context']==z['graphics'][id]['context'],'actual source image same owned native context')
  ev=doc(transport,a)[2];frames=[x for x in ev['frames']if x['id']==id and x['kind']=='clear'and x['ordinal']<=z['ordinal']];need(frames and frames[-1]['context']==c['context']and equal_numeric(frames[-1]['color'],expected['matte'][theme],2e-7),'actual image latest native source clear/matte');draws=[x for x in ev['frames']if x['id']==id and x['kind']=='draw'and frames[-1]['ordinal']<x['ordinal']<=z['ordinal']];need(draws and draws[-1]['ordinal']==c['renderOrdinal']and draws[-1]['context']==c['context']and draws[-1]['bound']['scene']==c['scene']and draws[-1]['bound']['camera']==c['camera']and equal_numeric(draws[-1]['bound']['matrix'],c['matrix'])and equal_numeric(draws[-1]['bound']['projection'],c['projection'])and draws[-1]['actual']==c['backing']and draws[-1]['raw']==a['raw']and draws[-1]['writes']==a['writes']and draws[-1]['lease']==a['lease']and current_frame_rect(draws[-1],c),'exact latest source-owned native draw/current scene camera context viewport backing raw and lease')
  palette=(232,223,206)if theme=='light'else(48,47,45);pixels=im.getdata();matte=sum(max(abs(x-y)for x,y in zip(s,palette))<=4 for s in pixels);distinct=len({s for s in pixels});need(distinct>40,'actual visible native model nonflat geometry; matte support derived from exact reciprocal ray misses below')
  need(geometry is not None and geometry['scene']==c['scene']and geometry['context']==c['context'],'actual image same independently verified source scene')
  if kind=='desk':
   texture_roster(geometry,expected);texture_roster(geometryBefore,expected)
   tex=[m['texture']for m in geometry['meshes']if m.get('texture')is not None];need(len(tex)==17 and len({t['texture']for t in tex})==17 and len({t['call']['ordinal']for t in tex})==17,'exact unique source mesh texture and actual text call roster')
   cs=read(pathlib.Path(root).parent/'scan.json');site=next(x for x in cs if x['phase']=='trayLabel');need(any(p['requests'][i]['url']==p['origin']+site['file']and p['requests'][i]['type']=='Script'and p['bodies'][i]['sha256']==site['sha256']for i in d['ids']),'actual tray label painter exact same observed compiled document module body')
   for t in tex:
    call=t['call'];need(call['documentToken']==a['documentToken'] and type(call['ordinal'])is int and 0<call['ordinal']<a['ordinal']and type(call['time'])in(int,float)and math.isfinite(call['time'])and call['time']<=a['time'],'actual source texture current document and pre-image chronology');source_stack(call['stack'],cs,'trayLabel','desk',p['origin'])
   if row['name'].endswith('-cards')and a['client'][0]>=1000:need(texture_projected(im,row['clip'],c,geometry,expected),'actual projected full desktop source label texture roster')
  elif c['asset']=='history':need(history_texture_projected(im,row['clip'],c,geometry,expected),'actual original embedded texture correctly occluded by original historical cover')

  distributed={};background={};clip=row['clip'];other,other_theme=exact_pair_image(root,row,pair,geometry,pairGeometry,snap);near=[];label=floating_label_check(root,row,q,a,z,c,expected);covered=0
  for i in range(12):
   for j in range(12):
    X=min(im.width-1,max(0,int((i+.5)*im.width/12)));Y=min(im.height-1,max(0,int((j+.5)*im.height/12)));p=im.getpixel((X,Y));sx=X+clip[0]+.5;sy=Y+clip[1]+.5;group=(i//4,j//4)
    if label_pixel_owned(label,sx,sy,p,theme):covered+=1;continue
    hit=nearest(c,geometry,sx,sy);nonmatte=max(abs(x-y)for x,y in zip(p,palette))>=12
    if hit:
     mesh=geometry['meshes'][hit['mesh']]
     need(mesh['glazing']is False and mesh['transparent']is False,'exact original/source opaque HLT geometry');
     a1,a2=distributed.get(group,(0,0));distributed[group]=(a1+1,a2+nonmatte)
     if not nonmatte:near.append((group,mesh,X,Y,p))
    else:
     a1,a2=background.get(group,(0,0));background[group]=(a1+1,a2+(not nonmatte))
  need(covered<=24,'finite native source floating label cannot replace model image geometry')
  def sufficient():
   n=sum(x[0]for x in distributed.values());return n>=8 and sum(x[1]for x in distributed.values())>=.8*n and all(y>=.6*x for x,y in distributed.values()if x>=2)
  if not sufficient():
   for group,mesh,X,Y,p in near:
    # Only independently verified opaque source material, not arbitrary
    # unknown colors, may match a matte in one theme and be proven in the
    # exact same geometry/pixel of the opposite theme.
    if mesh['transparent'] is False and re.fullmatch(r'[0-9a-f]{6}',mesh['material']or'') and color_distance(other.getpixel((X,Y)),matte_palette(other_theme))>=12 and color_distance(p,other.getpixel((X,Y)))<=4:
     a1,a2=distributed[group];distributed[group]=(a1,a2+1)
  need(sufficient(),'distributed actual opaque model foreground across independent source geometry')
  miss=sum(x[0]for x in background.values());bgood=sum(x[1]for x in background.values())
  if miss:need(bgood>=math.ceil(.6*miss)and all(y>=math.ceil(.5*x)for x,y in background.values()if x>=2),'actual source matte at independent reciprocal background misses and distributed tiles')
 elif k=='photo':need(False,'no embedded site reference image on HLT review')
 elif k=='file':
  need(q['input']['id']=='hlt-cmp-file'and q['input']['type']=='file'and q['input']['tag']=='INPUT'and contains([q['rect'][k]for k in ('x','y','width','height')],q['input']['rect'],1),'actual complete native contained chooser image')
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
  marker=[name for name,tokens in [('documentary',('Original nominal HLT 160 with separately switchable passive cover details.','Original metric GLB loaded')),('desk',('Fictional comparison table base','Raw sample bar')),('state',('Saved fictional comparison revision','hlt160-fictional-comparison-report-')),('vendor',('THREE.GLTFLoader:','is missing URI and bufferView'))]if all(t in text for t in tokens)]
  if marker:own.append({**r,'classes':marker})
 candidates=read(a/'candidate-manifest.json');need(candidates==read(b/'candidate-manifest.json') and candidates==own and candidates,'independently derived exact finite candidate classification')
 diag=read(a/'candidate-ast.json');need(diag==read(b/'candidate-ast.json') and [{k:v for k,v in d.items()if k not in ('candidates','error')}for d in diag]==candidates and all(d['error']is None and isinstance(d['candidates'],list)for d in diag),'exact separate pre-site source AST diagnostic')
 need(read(a/'retention-status.json')==read(b/'retention-status.json')=={'stage':'accepted','error':None},'strict structural scan acceptance, not diagnostic-only retention')
 return {r['file']:r for r in diag}
@functools.lru_cache(maxsize=8)
def label_witness_sites(raw,file):
 js="import {parse} from 'acorn';import fs from 'node:fs';\nconst s=Buffer.from(fs.readFileSync(0,'utf8'),'base64').toString('utf8'),ast=parse(s,{sourceType:'module',ecmaVersion:'latest',locations:true}),out=[];\nconst id=x=>x?.type==='Identifier'?x.name:null,member=(x,p)=>x?.type==='MemberExpression'&&!x.computed&&x.property?.name===p,fn=x=>['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(x?.type);\nfunction bool(x,v){return x?.type==='Literal'&&x.value===v||x?.type==='UnaryExpression'&&x.operator==='!'&&x.prefix&&x.argument?.type==='Literal'&&x.argument.raw===(v?'0':'1')&&x.end-x.start===2}\nconst returned=(x,v)=>x?.type==='ReturnStatement'&&bool(x.argument,v);\nconst single=(x)=>x?.type==='VariableDeclaration'&&x.declarations.length===1?x.declarations[0]:null;\nconst memberId=(x,p,o)=>member(x,p)&&id(x.object)===o;\nfunction exactVisible(name,local){\n const defs=ast.body.map(x=>x.type==='ExportNamedDeclaration'?x.declaration:x).filter(x=>x?.type==='FunctionDeclaration'&&id(x.id)===name);\n if(defs.length!==1||local.params.some(x=>id(x)===name))return false;\n let shadow=false;function shadows(n){if(!n||typeof n!=='object')return;if((n.type==='VariableDeclarator'&&id(n.id)===name)||(n.type==='FunctionDeclaration'&&id(n.id)===name)||(n.type==='CatchClause'&&id(n.param)===name)||fn(n)&&n!==local&&n.params.some(x=>id(x)===name))shadow=true;for(const v of Object.values(n))if(Array.isArray(v))v.forEach(shadows);else if(v&&typeof v==='object')shadows(v)}shadows(local);\n if(shadow)return false;\n const f=defs[0],p=id(f.params[0]),b=f.body.body;\n if(f.params.length!==1||!p||b.length!==2||b[0].type!=='ForStatement'||b[1].type!=='ReturnStatement')return false;\n const loop=b[0],decl=single(loop.init),alias=id(decl?.id),test=loop.body?.test,upd=loop.update;\n if(!alias||id(decl.init)!==p||id(loop.test)!==alias||upd?.type!=='AssignmentExpression'||upd.operator!=='='||id(upd.left)!==alias||!memberId(upd.right,'parent',alias)||loop.body.type!=='IfStatement'||loop.body.alternate||test?.type!=='BinaryExpression'||test.operator!=='==='||!memberId(test.left,'visible',alias)||!bool(test.right,false)||!returned(loop.body.consequent,false))return false;\n const r=b[1].argument;return r?.type==='UnaryExpression'&&r.operator==='!'&&r.prefix&&r.argument?.type==='UnaryExpression'&&r.argument.operator==='!'&&r.argument.prefix&&id(r.argument.argument)===p;\n}\nconst object=(x,o)=>memberId(x,'object',o);\nconst call=(x,p,argc)=>x?.type==='CallExpression'&&member(x.callee,p)&&x.arguments.length===argc;\nconst clonePoint=(x,h)=>call(x,'clone',0)&&memberId(x.callee.object,'point',h);\nfunction exactReturn(body,h,camera){\n if(body?.type!=='BlockStatement'||body.body.length!==2)return false;\n const d=single(body.body[0]),q=id(d?.id),proj=d?.init,guard=body.body[1];\n if(!q||!call(proj,'project',1)||!clonePoint(proj.callee.object,h)||id(proj.arguments[0])!==camera||guard.type!=='IfStatement'||guard.alternate||guard.consequent.type!=='ReturnStatement'||!clonePoint(guard.consequent.argument,h))return false;\n function test(n,axis,op,val){return n?.type==='BinaryExpression'&&n.operator===op&&n.right?.type==='Literal'&&n.right.value===val&&call(n.left,'abs',1)&&id(n.left.callee.object)==='Math'&&memberId(n.left.arguments[0],axis,q)}\n const g=guard.test;return g?.type==='LogicalExpression'&&g.operator==='&&'&&g.left?.type==='LogicalExpression'&&g.left.operator==='&&'&&test(g.left.left,'x','<',.90)&&test(g.left.right,'y','<',.82)&&test(g.right,'z','<=',1);\n}\nfunction visit(n,anc=[]){\n if(!n||typeof n!=='object')return;\n if(call(n,'intersectObject',2)&&id(n.callee.object)&&id(n.arguments[0])&&bool(n.arguments[1],true)){\n  const m=anc.at(-1),find=anc.at(-2),decl=anc.at(-3),statement=anc.at(-4),block=anc.at(-5),f=anc.slice().reverse().find(fn),test=find?.arguments?.[0],body=test?.body,a=body?.left,b=body?.right,hit=id(decl?.id),arg=id(test?.params?.[0]);\n  const names=f?.params?.map(id),index=block?.body?.indexOf?.(statement),guard=block?.body?.[index+1],cond=guard?.test,get=cond?.right?.left;\n  if(member(m,'find')&&m.object===n&&find?.type==='CallExpression'&&find.callee===m&&find.arguments.length===1&&test?.type==='ArrowFunctionExpression'&&test.params.length===1&&arg&&body?.type==='LogicalExpression'&&body.operator==='&&'&&a?.type==='CallExpression'&&id(a.callee)&&a.arguments.length===1&&object(a.arguments[0],arg)&&b?.type==='UnaryExpression'&&b.operator==='!'&&call(b.argument,'has',1)&&object(b.argument.arguments[0],arg)&&names?.length===5&&names.every(Boolean)&&names[0]===id(n.arguments[0])&&names[3]===id(b.argument.callee.object)&&exactVisible(id(a.callee),f)&&decl?.type==='VariableDeclarator'&&decl.init===find&&single(statement)===decl&&block?.type==='BlockStatement'&&hit&&index>=0&&guard?.type==='IfStatement'&&!guard.alternate&&cond?.type==='LogicalExpression'&&cond.operator==='&&'&&id(cond.left)===hit&&cond.right?.type==='BinaryExpression'&&cond.right.operator==='==='&&call(get,'get',1)&&id(get.callee.object)===names[2]&&object(get.arguments[0],hit)&&id(cond.right.right)===names[4]&&exactReturn(guard.consequent,hit,names[1]))out.push([n.loc.start.line-1,n.loc.start.column]);\n }\n for(const v of Object.values(n))if(Array.isArray(v))v.forEach(z=>visit(z,[...anc,n]));else if(v&&typeof v==='object')visit(v,[...anc,n]);\n}visit(ast);console.log(JSON.stringify(out));"
 rows=json.loads(subprocess.check_output(['node','--input-type=module','-e',js],input=base64.b64encode(raw).decode(),text=True))
 need(len(rows)==len({tuple(x)for x in rows}) and len(rows)<=1,'exact finite non-action source document label witness')
 return {tuple(x)for x in rows}
def compiled_receipt(root,fresh,sites):
 a=pathlib.Path(root)/'compiled';b=pathlib.Path(fresh)/'compiled';diag=compiled_graph_receipt(a,b);rows=read(a/'manifest.json');need(rows==read(b/'manifest.json'),'exact independent emitted AST diagnostic manifest')
 expected={q['file']:(q['bytes'],q['sha256'])for q in sites};need(set(expected)=={r['file']for r in rows} and len(rows)==len(expected)and set(expected)<=set(diag)and all(not diag[f]['candidates']for f in set(diag)-set(expected)),'exact separate site-bearing file roster and no diagnostic-only action ray')
 label_count=0
 for r in rows:
  name=r['name'];need(r['candidates']==diag[r['file']]['candidates'],'exact pre-site native ray AST diagnostic retained');need(r['file']=='/_astro/'+name and '/'not in name and '..'not in name,'exact flat compiled source name');raw=(a/name).read_bytes();need(raw==(b/name).read_bytes()==(a/diag[r['file']]['raw']).read_bytes()and (len(raw),SHA(raw))==expected[r['file']]==(r['bytes'],r['sha256']),'exact actual retained compiled bytes')
  declared=[{k:v for k,v in q.items()if k not in('bytes','sha256')}for q in sites if q['file']==r['file']];need(r['accepted']==declared,'exact compiled accepted structural site roster')
  accepted=[q for q in declared if q['phase']=='ray'];labels=label_witness_sites(raw,r['file']);label_count+=len(labels);other=[x for x in r['candidates']if (x['line'],x['column'])not in labels];need(len(other)==len(accepted)and len(r['candidates'])==len(accepted)+len(labels)and all(x['parent']=='MemberExpression'and x['recognized'] is True and x['ownerArgument'] is None and x['glazingArgument'] is None for x in r['candidates']if (x['line'],x['column'])in labels),'exact native action candidates plus sole independently parsed non-action visible label witness')
  for q in accepted:
   hits=[x for x in other if x['line']==q['line']and x['column']==q['column']and x['call']==q['call']and x['recognized']is q['recursive']and x['ownerArgument']==q['owners'] and x['glazingArgument']==q['glazing'] and x['argumentCount']==(3 if q['recursive']else 2)]
   need(len(hits)==1 and hits[0]['parent']=='CallExpression'and hits[0]['functionBytes']==q['functionBytes']and hits[0]['functionSha256']==q['functionSha256'],'exact native compiled actual ray AST/owner')
 need(label_count==1,'exact sole non-action documentary source label witness in emitted route')
 return True
def chart_element_ctm(root,e):
 s=root[0];x,y=e['attrs']['x'],e['attrs']['y'];rot=e.get('rotation',0)
 if rot==90:return [0,s,-s,0,root[4]+s*(x+y),root[5]+s*(y-x)]
 if rot==-90:return [0,-s,s,0,root[4]+s*(x-y),root[5]+s*(y+x)]
 need(rot==0,'exact source chart rotation');return root

def transform_point2(m,p):return [m[0]*p[0]+m[2]*p[1]+m[4],m[1]*p[0]+m[3]*p[1]+m[5]]

def transform_rect2(m,r):
 x,y,w,h=r;a=[transform_point2(m,[X,Y])for X in(x,x+w)for Y in(y,y+h)];lo=[min(p[k]for p in a)for k in(0,1)];hi=[max(p[k]for p in a)for k in(0,1)];return [lo[0],lo[1],hi[0]-lo[0],hi[1]-lo[1]]

def inverse_transform2(m):
 a,b,c,d,e,f=m;det=a*d-b*c;need(abs(det)>1e-12,'exact nonsingular native source SVG transform');return [d/det,-b/det,-c/det,a/det,(c*f-d*e)/det,(b*e-a*f)/det]

def comparison_digest():
 def finite_json(x):
  if type(x)is float and x.is_integer():return int(x)
  if type(x)is list:return [finite_json(y)for y in x]
  if type(x)is dict:return {k:finite_json(v)for k,v in x.items()}
  return x
 h=hashlib.sha256()
 for m in MODES:
  for o in OFFSETS:
   for t in STEPS:h.update((canonical(finite_json([m,o,t,measure(m,o,t)]))+'\n').encode())
 return h.hexdigest()
def verify(root,case,revision,independent):
 b=root/'browser';need(not any((b/x).exists()for x in ('failure-cleanup.json','pause-timeout.json','terminal-timeout.json')),'failed or timeout native partial evidence cannot assert successful aggregate');status=read(b/'status.json');need(status=={'case':case,'revision':revision,'error':None,'pageerrors':[]},'official native case producer status')
 need(read(root/'browser-selftest.json')=={'positive':50,'negative':24},'exact modeled native producer prerequisite')
 expected=read(independent/'expected24.json');need((root/'expected24.json').read_bytes()==(independent/'expected24.json').read_bytes()==(root/'expected22.json').read_bytes(),'actual independent dual Node geometry and canonical oracle')
 src=expected['source'];need({k:v for k,v in src.items()if k!='embedded'}=={'three':'182','modelBytes':533128,'modelSha':'092656c80f0bed4857309bb369443dc3407ea5041e4ee4a5dc05cc7a8a58b062','historyBytes':379788,'historySha':'ad6ee76cdfe2b74582783057b7df8776f6d41fa8f4696ac6054321b3d7a5d25f','historyRawSha':'98c6bfca803681da246f1b6f525dc4e9d390d97a10606d658734f923a297bc1f'},'exact original direct and historical geometry source identities')
 original=source_embedded('public'+HISTORY_PATH);source_embedded('public/equipment/08-09/hlt160.glb')
 need(len(src['embedded'])==1 and src['embedded'][0]['sha256']==EMBEDDED_SHA and src['embedded'][0]['bytes']==EMBEDDED_LEN and src['embedded'][0]['asset']=='history'and src['embedded'][0]['owner']=='106'and src['embedded'][0]['path']==[0,0,106]and src['embedded'][0]['mime']=='image/png'and src['embedded'][0]['dimensions']==[680,246]and base64.b64decode(src['embedded'][0]['base64'],validate=True)==original,'exact preserved original historical PNG source bytes')
 need(len(expected['fixtures'])==45 and expected['comparisonProof']['tested']==45,'exact 45 complete finite sample choices')
 seen=set()
 for row in expected['fixtures']:
  v=state(row['raw']);key=layout_key(v);need(key not in seen,'unique canonical fixture');seen.add(key);body=row['reportJSON'];need(row['reportDigest']==SHA(body.encode())and equal_numeric(json.loads(body),report(v),eps=1e-10),'exact independently predicted fictional sample arithmetic report');chart_fixture(v,row['chart'])
 need(seen=={layout_key(dict(state(None),mode=m,offset=o,step=t))for m in MODES for o in OFFSETS for t in STEPS},'exact complete independently recomputed state cross product')
 need(expected['comparisonProof']=={'tested':45,'digest':comparison_digest()},'exact independent all45 integer/interval proof digest')
 build=read(independent/'built-index.json');sites=read(independent/'scan.json');need(read(root/'built-index.json')==build and read(root/'graph.json')==read(independent/'graph.json')and read(root/'scan.json')==sites,'independent standard rebuilt exact emitted route/AST closure and compiled source sites')
 site_roster={'desk-blob','desk-ray','desk-render','desk-trayLabel','desk-write','documentary-ray','documentary-render','vendor-embeddedBlob'}
 need(len(sites)==8 and {q['kind']+'-'+q['phase']for q in sites}==site_roster,'exact eight native source sites')
 need(read(root/'compiled'/'route-graph.json')==read(root/'graph.json') and read(independent/'compiled'/'route-graph.json')==read(independent/'graph.json'),'same raw retained and independently parsed exact route graph');compiled_receipt(root,independent,sites)
 minifier=read(root/'minifier-fixture.json');need(minifier==read(independent/'minifier-fixture.json')and minifier['version']=='0.25.12'and [(x['type'],x['raw'],x['decoded'])for x in minifier['rows']]==[('UnaryExpression','!0',True),('UnaryExpression','!1',False)]and [(r['file'],r['classes'])for r in minifier['markerMinified']]==[('review-client.mjs',['documentary']),('comparison-rig.mjs',['desk']),('comparison-client.mjs',['state']),('GLTFLoader.js',['vendor'])] and all(type(r['bytes'])is int and r['bytes']>0 and re.fullmatch(r'[0-9a-f]{64}',r['sha256'])for r in minifier['markerMinified']) and minifier['combinedClasses']==['documentary','desk','state','vendor'] and {q for r in minifier['markerMinified']for q in r['sites']}==site_roster,'exact independent minifier source identities')
 for k in ('bitmapProof','bitmapMinProof'):need(type(minifier[k])is list and len(minifier[k])==1 and re.fullmatch(r'[0-9a-f]{64}',minifier[k][0]['functionSha256']),'exact raw and minified vendor bitmap fetch proof')
 bitmap=[(k,v['bitmapFetch'])for k,v in build.items()if 'bitmapFetch'in v];need(len(bitmap)==1 and bitmap[0][0]==bitmap[0][1]['file']and bitmap[0][0].startswith('/_astro/three.core.'),'exact independently emitted vendor current bitmap fetch AST')
 wrapper='('+pathlib.Path(__file__).with_name('runtime.js').read_text()+')('+json.dumps(dict(key=KEY,seed=None,seedEnabled=False,seedId='fixture'),separators=(',',':'))+')'
 need(minifier['runtimeWrapperSha']==SHA(wrapper.encode()),'exact parsed native injection wrapper')
 bundled=minifier['bundled'];need(type(bundled['bytes'])is int and bundled['bytes']>0 and re.fullmatch(r'[0-9a-f]{64}',bundled['sha256']) and len(bundled['sites'])==7 and {x['kind']+'-'+x['phase']for x in bundled['sites']}==site_roster-{'vendor-embeddedBlob'}and all(type(x['owners'])is str and (type(x['glazing'])is str and x['glazing']!=x['owners']if x['kind']=='documentary'else x['glazing'] is None) for x in bundled['sites']if x['phase']=='ray'),'exact modeled source module closure preserves independent lexical distinct owner/glazing')

 sourcepins=read(root/'source-pins.json');need(sourcepins==read(pathlib.Path(__file__).with_name('source-pins.json'))==read(independent/'source-pins.json')and len(sourcepins)==73,'exact source pin roster retained');pins={q['path']:q for q in sourcepins}
 for p,q in pins.items():
  raw=pathlib.Path(p).read_bytes();need(len(raw)==q['bytes']and SHA(raw)==q['sha256']and hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==q['git'],'independent raw source pin '+p)
 lineage=read(root/'lineage.json');need(lineage==read(independent/'lineage.json')and lineage['base']==BASE and lineage['baseTree']==BASE_TREE and lineage['previousSourceCommit']==PREVIOUS_SOURCE_COMMIT and lineage['previousSourceTree']==PREVIOUS_SOURCE_TREE and lineage['sourceTree']==SOURCE_TREE and lineage['qa']==revision and lineage['sourceCommit']==SOURCE_COMMIT,'exact approved V2-to-V3 source and first natural isolated QA lineage')
 natural=read(root/'first-natural-event.json');need(natural=={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':revision,'ref':BRANCH}and natural['created']is True and natural['forced']is False and natural['deleted']is False,'exact first natural branch event')
 for version in ('22','24'):
  tap=(root/('source'+version+'.tap')).read_text();need(re.search(r'^# tests 107$',tap,re.M)and re.search(r'^# pass 107$',tap,re.M)and re.search(r'^# fail 0$',tap,re.M)and re.search(r'^# cancelled 0$',tap,re.M)and re.search(r'^# skipped 0$',tap,re.M),'exact dual source107 TAP')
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
 textureHistory={};originalBitmapHistory={}
 for g in gs:
  geom_check(g,expected);p,d,ev=doc(transport,g)
  need(type(g['ordinal'])is int and g['ordinal']>0 and g['ordinal']<d['terminal']['ordinal']and g['rawUnits']==units(g['raw'])and g['writes']==sum(w['ordinal']<g['ordinal']for w in ev['writes'])and g['lease']==lease_at(ev,g['ordinal']),'exact current native geometry document ordinal/raw/write/lease')
  bound=[x for x in ev['bindEvents']if x['kind']==g['kind']and x['ordinal']<g['ordinal']];need(bound and bound[-1]['scene']==g['scene']and bound[-1]['context']==g['context'],'current exact native geometry scene/context binding')
  if g['kind']=='documentary' and g['asset']=='history':
   ident=history_bitmap_geometry(g,ev,d['terminal']);key=g['documentToken'];need(originalBitmapHistory.setdefault(key,ident)==ident,'exact same cached source historical original image and texture across native asset revisits')
  if g['kind']=='desk':
   texture_roster(g,expected,textureHistory)
   site=next(x for x in sites if x['phase']=='trayLabel');need(any(p['requests'][i]['url']==p['origin']+site['file']and p['requests'][i]['type']=='Script'and p['bodies'][i]['sha256']==site['sha256']for i in d['ids']),'native source texture owner observed in same exact document')
   for mesh in g['meshes']:
    if mesh.get('texture'):
     call=mesh['texture']['call'];source_stack(call['stack'],sites,'trayLabel','desk',p['origin'])

 rays=read(b/'rays.json');actions=read(b/'actions.json');used=set();hits_used=set();part_used=set();asset_used=set()
 for q in rays:native_ray_verify(q,snap,gs,transport,expected,used,hits_used)
 for q in actions:action_verify(q,snap,gs,transport,expected,used,index,part_used,asset_used)
 verify_part_event_ledger(transport,part_used);verify_asset_event_ledger(transport,asset_used)
 files=read(b/'files.json');downloads=read(b/'downloads.json')
 for q in files:
  a,z=snap[q['before']],snap[q['after']];raw=(b/q['file']).read_bytes();need(q['actualChooser']is True and pathlib.Path(q['sourcePath']).name==q['name'] and q['name']==q['file'] and (len(raw),SHA(raw))==(q['bytes'],q['sha256']),'exact user-authorized test file bytes')
  e=between(a,z,transport);selected=[x for x in e if x['type']=='change'and x['id']=='hlt-cmp-file'and x['trusted']and len(x.get('files',[]))==1];need(len(selected)==1,'exact native file selection')
  f=selected[0]['files'][0];need(f['name']==q['name']and f['size']==len(raw)and abs(f['lastModified']-q['mtimeNs']/1e6)<=2,'exact native selected file identity/bytes');unchanged(a,z,'file selection itself cannot write')
  ev=doc(transport,a)[2];reads=[x for x in ev['fileReads']if selected[0]['ordinal']<x['ordinal']<z['ordinal']and x['name']==q['name']];need(len(reads)==1 and reads[0]['documentToken']==a['documentToken']and reads[0]['size']==len(raw)and reads[0]['lastModified']==f['lastModified']and selected[0]['ordinal']<reads[0]['ordinal']<reads[0]['resolvedOrdinal']<z['ordinal']and base64.b64decode(reads[0]['base64'],validate=True)==raw and reads[0]['raw']==reads[0]['resolvedRaw']==a['raw']and reads[0]['writes']==reads[0]['resolvedWrites']==a['writes']and reads[0]['lease']==reads[0]['resolvedLease']==a['lease']==lease_at(ev,reads[0]['ordinal'])==lease_at(ev,reads[0]['resolvedOrdinal']) and reads[0]['units']==reads[0]['resolvedUnits']==units(a['raw']),'actual native File read exact bytes and current lease')
  need(any(x['type']=='click'and x['trusted']and x['id']=='hlt-cmp-file'and x['ordinal']<selected[0]['ordinal']for x in e),'actual native file chooser click before selection')
  if q['name']=='valid-import.json':
   x=next(y for y in actions if y['kind']=='consent');before,after=snap[x['before']],snap[x['after']];need(z['ordinal']<=before['ordinal']and before['raw']==a['raw'],'exact current offered file linked to affirmative modal')
   s=state(raw.decode());s['revision']=state(before['raw'])['revision']+1;bracket_write(transport,before,after,s,used)
   ev=doc(transport,a)[2];modals=[x for x in ev['modals']if reads[0]['resolvedOrdinal']<x['ordinal']<after['ordinal']];need([x['method']for x in modals]==['showModal','close']and modals[0]['before']is False and modals[0]['after']is True and modals[1]['before']is True and modals[1]['after']is False and all(x['id']=='hlt-cmp-consent'and x['documentToken']==a['documentToken']and x['raw']==a['raw']and x['writes']==a['writes']and x['lease']==a['lease']for x in modals)and modals[0]['afterOrdinal']<before['ordinal']<modals[1]['ordinal']and all(lease_at(ev,x['ordinal'])==a['lease']for x in modals),'actual exact selected file opens current modal then native consent closes')
   need(not any(x['id']=='hlt-cmp-file'and x['type']in('change','cancel')and x['trusted']and selected[0]['ordinal']<x['ordinal']<after['ordinal']for x in ev['events']),'no later selection/cancellation invalidates current offered file')
  elif q['name'].startswith('bad-'):need(not z['ledger']['modal']and 'Import refused:'in z['ledger']['status'],'actual malformed file refusal')
 usedBlobs=set()
 for q in downloads:
  a,z=snap[q['before']],snap[q['after']];unchanged(a,z,'native export cannot write')
  raw=(b/q['file']).read_bytes();need((len(raw),SHA(raw))==(q['bytes'],q['sha256']),'exact downloaded native file bytes')
  sel=q['selector'];kind='desk';v=state(a['raw'])
  if sel=='#hlt-cmp-save':need(raw==canonical(v).encode(),'exact canonical native state export');filename='hlt160-fictional-comparison-'+str(v['revision'])+'.json'
  else:
   need(sel=='#hlt-cmp-report'and raw.endswith(b'\n')and equal_numeric(json.loads(raw),report(v)),'independent native neutral report');filename='hlt160-fictional-comparison-report-'+str(v['revision'])+'.json'
  need(q['suggested']==filename,'exact native suggested filename')
  p,d,ev=doc(transport,a);blobs=[x for x in ev['blobs']if a['ordinal']<x['ordinal']<z['ordinal']and x['url']==q['url']];need(len(blobs)==1,'exact generated native Blob owner')
  blob=blobs[0];need(base64.b64decode(blob['base64'],validate=True)==raw and blob['size']==len(raw)and blob['type']=='application/json'and blob['raw']==a['raw']and blob['units']==units(a['raw'])and blob['writes']==a['writes'],'actual Blob exact body and current raw')
  site=next(x for x in sites if x['phase']=='blob'and x['kind']=='desk')
  need([(p['bodies'][i]['bytes'],p['bodies'][i]['sha256'])for i in d['ids']if p['requests'][i]['url']==p['origin']+site['file']and p['requests'][i]['type']=='Script']==[(site['bytes'],site['sha256'])],'actual same-document native authorized JSON export creator compiled module body')
  immediate_source_stack(blob['stack'],p['origin'],site,'url')
  rev=blob.get('revocations',[]);need(len(rev)==1 and blob['documentToken']==rev[0]['documentToken']==a['documentToken']==z['documentToken']==ev['documentToken'] and type(rev[0]['ordinal'])is int and blob['ordinal']<rev[0]['ordinal']<d['terminal']['ordinal'] and blob['time']<=rev[0]['time']<=d['terminal']['time'],'exact native Blob current document time and revoke lifecycle')
  key=(p['id'],d['frame']['loaderId'],blob['ordinal']);need(key not in usedBlobs and q['page']==p['id'],'unique actual authorized export Blob/download pair');usedBlobs.add(key)
  if kind=='desk':need(a['ledger']['authority']=='Exclusive writer'and blob['lease']==a['lease']==lease_at(ev,blob['ordinal']),'actual source export live lease')
  need(any(x['type']=='click'and x['trusted']and x['id']==sel[1:]and x['ordinal']<blob['ordinal']for x in between(a,z,transport)),'actual trusted source export click')
 # Every native product write and native source ray consumed exactly once, including terminal prefixes.
 json_blob_bijection(transport,usedBlobs,downloads,case)
 actualWrites={(p['id'],d['frame']['loaderId'],q['ordinal'])for p in transport for d in p['documents']for q in d['evidence']['writes']}
 actualHits={(p['id'],d['frame']['loaderId'],q['ordinal'])for p in transport for d in p['documents']for q in d['evidence']['nativeHits']}
 need(used==actualWrites and hits_used==actualHits,'exact complete terminal per-document source write/ray roster, no unbracketed native append')
 transitions=[(q['old'],q['asset'])for q in actions if q['kind']=='assetChange']
 need(transitions==([('direct','history'),('history','direct')]*(1 if case=='normal'else 3)if case in ('normal','visual','narrow_320','narrow_390','narrow_768')else[]),'exact complete native planned original/historical source asset switch sequence')
 ak=Counter(q['kind']for q in actions);rn={q['name']for q in rays};images=read(b/'images.json');layout=read(b/'layout.json');roles=read(b/'roles.json');glyphs=0
 if case=='normal':
  actions0=(['mode','near'],['mode','high'],['offset',2],['step-plus'],['step-minus'],['offset',-2],['offset',0],['mode','low'],['reset'])
  expectedRays={'doc-meter','doc-background','history-meter','history-background','desk-passive',*['desk-'+'-'.join(str(x)for x in a)for a in actions0]}
  preview=[q for q in actions if q['kind']=='preview'];need(rn==expectedRays and len(rays)==len(expectedRays)and len(preview)==4 and {preview_key(gs[q['geometry']])for q in preview}=={'001','000','100','101'}and [q['control']for q in preview]==['lid','load','lid','load'],'exact all four original direct passive cover/capsule states and nine native desk owned actions')
  forms=[q for q in actions if q['kind']=='loopForm'];need(len(forms)==10 and {x['name']for x in forms}=={n for n in planned_forms()if n.startswith('form-')},'exact planned native source form control roster')
  need(ak=={'preview':4,'inspectionMask':2,'loopForm':10,'partPrime':2,'part':29,'assetChange':2}and [(x['asset'],x['id'])for x in actions if x['kind']=='part']==[('direct',x)for x in DIRECT_PARTS]+[('history',x)for x in HISTORY_PARTS]and len(downloads)==2,'complete native all29 documentary groups, original guard inspection and source board actions')
 elif case=='pointer':need(rn=={*['pointer-desk-'+x for x in('mouse','pen','touch')],*['pointer-doc-'+x for x in('mouse','pen','touch')],'touch-recovery',*['overlay-recovery-'+r+'-'+x for r in('desk','documentary')for x in('mouse','pen','touch')]}and ak=={'drag':1,'touchCancel':1,'unheld':2,'overlayRelease':6,'overlayMove':6} and {q['name']for q in actions if q['kind']in('overlayRelease','overlayMove')}=={'overlay-'+r+'-'+m+'-'+x for r in('desk','documentary')for m in('release','move')for x in('mouse','pen','touch')},'complete native pointer/physical overlay roster')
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
  a,z=snap['valid-cancel.json:after'],snap['dialog-rejected'];unchanged(a,z,'native reject');need(a['ledger']['modal']and not z['ledger']['modal']and any(x['trusted']and x['type']=='click'and x['id']=='hlt-cmp-reject'for x in between(a,z,transport)),'exact actual native reject')
 elif case=='gl':need(ak=={'gl':3,'partPath':1}and {q['name']for q in actions}=={'delayed-documentary','ledger-live','documentary-live'},'complete actual native GL roster')
 elif case=='lifecycle':need(ak=={'lifecycle':1}and rn=={'lifecycle-write','lifecycle-successor'},'complete actual native lifecycle')
 elif case=='integrity':
  a,z=snap['corrupt-start'],snap['integrity-recovered'];need(a['raw']=='wrong\x00\ud800\n'and a['writes']==z['writes']==0 and len(downloads)==1 and any(q['type']=='storage'and q['trusted']and q.get('storageLocal')and q.get('key')==KEY and q.get('oldValue')==a['raw']and q.get('newValue')==z['raw']for q in between(a,z,transport)),'actual lossless corrupt source raw/peer recovery')
  end=snap['integrity-retired'];need(end['raw']==a['raw']and end['writes']==z['writes']==0 and end['ledger']['authority']=='Read only'and end['ledger']['reading'].startswith('Last verified snapshot, not current · ')and end['ledger']['chartNote']=='Last verified comparison only; current record unknown.' and end['ledger']['save']and end['ledger']['report'],'exact native later peer corruption, no fabricated current state or export')

 elif case=='viewport':need(ak=={'viewport':10}and {(q['canvas'],q['name'])for q in actions}=={(i,n)for i in(DOC,DESK)for n in ('collapsed','positive','fractional','subpixel','recovered')},'complete both-source native layout intervention cases')
 else:
  planned=visual_parts();need(ak=={'visualCam':42,'loopForm':16,'preview':8,'partPrime':2,'part':29,'partPath':32,'assetChange':6}and [(x['asset'],x['id'])for x in actions if x['kind']=='part']==[('direct',x)for x in DIRECT_PARTS]+[('history',x)for x in HISTORY_PARTS]and {q['name']for q in actions if q['kind']=='preview'}=={theme+'-'+view+'-detail-'+state for theme in ('light','dark')for view in ('control','remote-top')for state in ('on','off')}and not rn and len(roles)==18 and len([q for q in images if q['kind']=='webgl'])==42 and len([q for q in images if q['kind']=='chart'])==12 and len([q for q in images if q['kind']=='file'])==2,'complete both-theme native image, source label sweep and preview roster')
  paths=[q for q in actions if q['kind']=='partPath'];wanted={'visual-'+theme+'-'+asset+'-'+view+'-part-path':(asset,id)for theme in ('light','dark')for asset,v in planned.items()for view,id in v.items()if not(asset=='direct'and view=='whole')}
  need(len(paths)==len(wanted)==32 and {q['name']:(q['asset'],q['id'])for q in paths}==wanted,'exact named native documentary selection paths both themes/all views')
  for theme in ('light','dark'):
   for asset,views in planned.items():
    for view,id in views.items():
     n=theme+'-'+asset+'-'+view;matches=[r for r in images if r['name']==n and r['kind']=='webgl'];need(len(matches)==1,'exact named native owner model image for current part')
     a=snap[matches[0]['nativeBefore']];need(a['documentary']['assetMode']==asset and a['documentary']['part']==id,'actual planned native image source part')
     path=next((q for q in paths if q['name']=='visual-'+n+'-part-path'),None)
     if path:
      z=snap[path['after']];need((z['page'],z['loader'],z['frame'],z['documentToken'])==(a['page'],a['loader'],a['frame'],a['documentToken'])and z['ordinal']<a['ordinal']and not source_part_events(between(z,a,transport)),'actual exact named source part path completed before its screenshot')
  layout_checks(layout,case,snap)
  want={(theme+'-'+asset+'-'+view,'#'+id,'webgl')for theme in ('light','dark')for asset,id,opts in [('direct',DOC,tuple(planned['direct'])+('control-original-only','remote-top-original-only')),('history',DOC,tuple(planned['history'])),('desk',DESK,('overview','cards'))]for view in opts}
  for theme in ('light','dark'):
   want.update((theme+'-'+kind+'-'+tag,'#hlt-cmp-'+kind,'chart')for tag in ('initial','near','high-full')for kind in ('plan','curve'));want.add((theme+'-file-control','.hlt-io label:has(#hlt-cmp-file)','file'))
   want.update((theme+'-role-'+v.replace('#','').replace('.','-'),v,'role')for v in ROLE_TAGS)
  ordinary=[(x['name'],x['selector'],x['kind'])for x in images if x['kind']!='table'];need(len(ordinary)==len(want)and set(ordinary)==want and len({x['name']for x in images})==len(images),'exact source visual names/selectors and theme roster; no invented displayed photos')
  need({(x['name'],x['selector'])for x in roles}=={(n,v)for n,v,k in want if k=='role'},'exact typed native role census')
  need(all(x['selector']=='.hlt-scroll:has(#hlt-cmp-record-table)'and re.fullmatch(r'(light|dark)-table-0-\d+-\d+',x['name'])for x in images if x['kind']=='table'),'exact current native arithmetic table owner/name roster')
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
    d,l=a['documentary'],a['ledger'];want={'h1.pageTitle':TITLE,'#hlt-doc-asset':d['asset'],'#hlt-doc-part-info':d['partInfo'],'#hlt-cmp-reading':l['reading'],'#hlt-cmp-comparison':l['comparison'],'#hlt-cmp-selection':l['selection'],'#hlt-cmp-chart-note':l['chartNote'],'#hlt-cmp-authority':l['authority'],'#hlt-cmp-status':l['status']}[q['selector']]
    need(sum(r['name']==q['name']and r['selector']==q['selector']and r['detail']==q['detail']for r in roles)==1,'actual source role image receipt');glyphs+=role_verify(im,q['detail'],theme,q['clip'],want,b,(*doc(transport,a)[:2],a))
  for theme in ('light','dark'):
   for view in ('control','remote-top'):
    name=theme+'-direct-'+view;row=next(x for x in images if x['name']==name);original=next(x for x in images if x['name']==name+'-original-only')
    g=gs[row['detail']['geometry']];h=gs[original['detail']['geometry']];matched_detail_pair(b,row,original,g,h,snap,expected)
  for theme in ('light','dark'):
   for i in ('0',):
    subset=[q for q in images if q['kind']=='table'and q['name'].startswith(theme+'-table-'+i+'-')];need(subset,'native source sample arithmetic table tiles');glyphs+=table_verify(b,subset,theme,state(snap[theme+'-visual-end']['raw']))
 return dict(case=case,requests=count,snapshots=len(ss),geometry=len(gs),rays=len(rays),actions=len(actions),images=len(images),files=len(files),downloads=len(downloads),glyphs=glyphs)
def inventory(root):
 d=read(root/'artifact-inventory.json');actual={p.relative_to(root).as_posix():{'bytes':p.stat().st_size,'sha256':SHA(p.read_bytes())}for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'};need(actual==d['files'],'exact complete retained archive member identity');return d['runner']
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
  const e={id:'hlt-cmp-authority',tagName:'STRONG',isConnected:true,textContent:text,getBoundingClientRect:box,children:[]};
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
  q=dict(id='hlt-cmp-authority',tag='STRONG',text=text,rect=dict(zip(('x','y','width','height'),owner['rect'])),style=dict(fontStyle='normal',font=family,weight='700',size=size),fontReady=True,fonts=[dict(family=face,status='loaded',weight='700',style='normal'),dict(family='Bodoni MT Compressed',status='unloaded',weight='400',style='normal')],nodes=[dict(node=0,text=text,lines=[[25,410,135,24]],**owner)],members=[dict(char=c,offset=i,end=i+1,node=0,rect=[25+i*8,410,8,24],owner=copy.deepcopy(owner),fontStyle='normal',font=family,weight='700',size=size)for i,c in enumerate(text)if not c.isspace()])
  p=dict(fontDomain=dict(blank=dict(url='about:blank',id='FRAME',loaderId='BLANK'),dom={},css={},target='TARGET'));d=dict(frame=dict(id='FRAME',loaderId='LOADER',url='http://local/simulations/equipment/08-09/review/'));a=dict(frame='FRAME',loader='LOADER',url=d['frame']['url'],client=[305,844]if size=='20px'else[753,844])
  def check(t):return dict(family=face,style='normal',weight='700',size=size,text=t,query='normal 700 '+size+' "Twentieth Century"',ready=True)
  ready=dict(id=q['id'],tag=q['tag'],connected=True,ownerDocument=True,rect=owner['rect'],text=text,root=check(text),nodes=[dict(node=0,text=text,**owner)],members=[dict(**{k:v[k]for k in ('node','offset','end','char','rect','owner')},**check(v['char']))for v in q['members']],faces=[dict(family=face,status='loaded',weight='700',style='normal')])
  r=dict(ready=ready,selector='#hlt-cmp-authority',nativeNode=dict(nodeId=12,backendNodeId=34,nodeName='STRONG',localName='strong'),fonts=[dict(isCustomFont=True,familyName=face,postScriptName='TwentiethCenturyBold',glyphCount=15)],frame=d['frame'],target='TARGET')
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
  # Even internally coherent fake query rows must not disagree on
  # source width-defined root and same actual STRONG member CSS size.
  for target in ('root','member','all'):
   bad=copy.deepcopy(q);wrong='99px'if target!='all'else('22px'if size=='20px'else'20px')
   if target in ('root','all'):
    bad['style']['size']=wrong
    for key in ('authorityFontBefore','authorityFontAfter'):
     row=bad[key]['ready']['root'];row['size']=wrong;row['query']='normal 700 '+wrong+' "Twentieth Century"'
   if target in ('member','all'):
    for m in bad['members']:m['size']=wrong
    for key in ('authorityFontBefore','authorityFontAfter'):
     for m in bad[key]['ready']['members']:m['size']=wrong;m['query']='normal 700 '+wrong+' "Twentieth Century"'
   no(lambda bad=bad:authority_native_font_readiness(bad,p,d,a))
  for mut in changes:
   def bad(mut=mut):v=copy.deepcopy(q);mut(v);authority_native_font_readiness(v,p,d,a)
   no(bad)
 return positive,negative

def hlt_chart_raster_fixture():
 import cairosvg
 p=n=0
 def svg(E,paper,ink,colors,widths,dashes,erase=None,mut=None):
  def rgb(c):return '#%02x%02x%02x'%tuple(c)
  root=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 300" width="320" height="300">']; 
  for e in E:
   k=e['paint'];a=e['attrs'];tag=e['tag']
   if tag in ('text','g'):continue
   if erase==k or mut=='one-raw'and k=='raw'and e['path']==[7,0]:continue
   attrs={x:y for x,y in a.items()if x not in ('class','id')}
   if tag=='rect':attrs['fill']=rgb(paper if k=='paper'else colors[k])
   elif tag=='circle':attrs.update(fill=rgb(colors[k]),stroke=rgb(ink),**{'stroke-width':widths[k]})
   elif tag=='path':
    D=[]
    for p in e['segments']:D.append('M'+' L'.join(' '.join(str(v)for v in xy)for xy in p))
    attrs.update(d=' '.join(D)+(' Z'if e['closed']else''),stroke=rgb(colors[k]),fill=rgb(colors[k])if k=='band'else'none',**{'stroke-width':widths[k]})
    if k=='band':attrs['fill-opacity']=.24
    if k in dashes:attrs['stroke-dasharray']=' '.join(map(str,dashes[k]))
   if mut=='band-outline'and k=='band':attrs['fill']='none'
   if mut=='reference-solid'and k=='reference':attrs.pop('stroke-dasharray',None)
   if mut=='cursor-solid'and k=='cursor':attrs.pop('stroke-dasharray',None)
   if mut=='foreign-corrected'and k=='corrected':attrs['fill']='#ff00ff'
   root.append('<'+tag+' '+' '.join(x+'="'+str(y)+'"'for x,y in attrs.items())+'/>')
  return ''.join(root)+'</svg>'
 for w in (255,325,703):
  for theme in ('light','dark'):
   dark=theme=='dark';paper=(48,47,45)if dark else(232,223,206);ink=(232,221,199)if dark else(56,52,45);grid=(146,134,116)if dark else(136,125,110);near=(231,184,120)if dark else(146,90,37);target=(167,182,179)if dark else(100,124,131)
   colors=dict(grid=grid,raw=target,corrected=near,band=target,reference=grid,mean=near,cursor=grid,dot=near);widths=dict(grid=1,band=1.5,reference=2,mean=3,cursor=1.2,dot=.8,raw=0,corrected=0);dashes=dict(reference=[5,3],cursor=[3,3]);filled={'raw','corrected','band','dot'}
   for mode,offset,step in [('low',-2,0),('near',0,2),('high',2,4)]:
    st=dict(state(None),mode=mode,offset=offset,step=step)
    for key in ('plan','curve'):
     E=svg_expected(st,'hlt-cmp-'+key);ss=w/320;h=round(300*ss);ctm=[ss,0,0,ss,0,(h-300*ss)/2];im=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg(E,paper,ink,colors,widths,dashes).encode(),output_width=w,output_height=h))).convert('RGB')
     need(source_chart_pixels(im,[0,0,w,h],ctm,E,paper,ink,colors,widths,dashes,filled),'modeled exact source chart raster');p+=1
   if w==255:
    st=dict(state(None),mode='near',offset=0,step=2)
    for key,erase,mut in [('plan',None,'one-raw'),('plan','dot',None),('plan',None,'foreign-corrected'),('curve',None,'band-outline'),('curve',None,'reference-solid'),('curve',None,'cursor-solid'),('curve','mean',None),('curve','dot',None)]:
     E=svg_expected(st,'hlt-cmp-'+key);ss=w/320;h=round(300*ss);ctm=[ss,0,0,ss,0,(h-300*ss)/2];im=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg(E,paper,ink,colors,widths,dashes,erase,mut).encode(),output_width=w,output_height=h))).convert('RGB')
     try:source_chart_pixels(im,[0,0,w,h],ctm,E,paper,ink,colors,widths,dashes,filled)
     except AssertionError:n+=1
     else:need(False,'modeled material source chart raster mutation accepted '+str(mut or erase))
 return p,n

def selftest():
 positive=negative=0
 def yes(v):nonlocal positive;need(v,'modeled source/QA positive');positive+=1
 def no(f):
  nonlocal negative
  try:f()
  except (AssertionError,ValueError,KeyError,TypeError,IndexError):negative+=1;return
  raise AssertionError('modeled forged native receipt accepted')
 import ast
 tree=ast.parse(pathlib.Path(__file__).with_name('browser.py').read_text());peers=[ast.literal_eval(n.value)for n in tree.body if isinstance(n,ast.Assign)and any(isinstance(t,ast.Name)and t.id=='PEER'for t in n.targets)]
 yes(peers==[PEER])
 origin='http://127.0.0.1:8123';sites=[dict(phase='write',kind='desk',file='/_astro/HLT160.js',line=3,column=11,call='store.setItem(k,v)')]
 site=sites[0];u=origin+site['file']+':4:12'
 for frame in ('    at own ('+u+')','    at '+u):source_stack('Error\n'+frame,sites,'write','desk',origin);positive+=1
 for bad in ('Error\n    at foreign (https://other.invalid/app.js:4:12)\nfound '+u,'Error\n    at foreign (https://other.invalid/app.js:4:12)\nsource url: '+u,'Error\n    at own ('+origin+site['file']+':5:12)','Error\n    at own ('+origin+site['file']+':4:1)','Error\n    at own (https://other.invalid/_astro/HLT160.js:4:12)'):no(lambda:source_stack(bad,sites,'write','desk',origin))
 source_embedded('public/equipment/08-09/hlt160.glb');source_embedded('public'+HISTORY_PATH);positive+=2
 request=dict(timestamp=10.,order=1,type='Script');response=dict(timestamp=12.,order=2,type='Script');finished=dict(time=11.,order=3,bytes=42);yes(native_transport_order(request,response,finished))
 for bad in [dict(response,type='Image'),dict(response,order=1),dict(response,timestamp=9.),dict(response,order=True)]:no(lambda bad=bad:native_transport_order(request,bad,finished))
 for bad in [dict(finished,order=1),dict(finished,bytes=-1),dict(finished,time=9.),dict(finished,bytes=True)]:no(lambda bad=bad:native_transport_order(request,response,bad))

 # Prospectively modeled finite checked source registry; native Fetch
 # shape deliberately modeled, not claimed from the prebrowser RED.
 parent='/_astro/review.fixture.js';rooturl=origin+ROOT;module=origin+parent
 modelrows=[('/equipment/08-09/hlt160.glb','direct','092656c80f0bed4857309bb369443dc3407ea5041e4ee4a5dc05cc7a8a58b062',17151),(HISTORY_PATH,'history','ad6ee76cdfe2b74582783057b7df8776f6d41fa8f4696ac6054321b3d7a5d25f',17337)]
 for path,key,digest,registrycol in modelrows:
  edge=dict(raw=path,kind='explicit-loader',loaderMethod='fetch',assetKey=key,registrySha256=digest,registryLine=0,registryColumn=registrycol,functionSha256='a'*64,line=0,column=28217,callStartLine=0,callStartColumn=28211,callEndLine=0,callEndColumn=28223,parent=parent,path=path,url=path)
  build={ENTRY:{'edges':[dict(parent=ENTRY,path=parent,url=parent,kind='html-script')]},parent:{'edges':[edge]},path:{}}
  live={ENTRY:{ROOT},parent:{parent}}
  req=dict(url=origin+path,type='Fetch',initiator=dict(type='script',stack=dict(callFrames=[dict(url=module,lineNumber=0,columnNumber=28211)])))
  yes(exact_parent(req,path,path,origin,build,rooturl,live))
  yes(exact_parent(dict(req,initiator=dict(type='script',stack=dict(callFrames=[dict(url=module,lineNumber=0,columnNumber=28217)]))),path,path,origin,build,rooturl,live))
  for changed in (dict(edge,loaderMethod='loadAsync'),dict(edge,assetKey='foreign'),dict(edge,registrySha256='0'*64),dict(edge,functionSha256='bad'),dict(edge,registryColumn=-1),dict(edge,kind='html-inline-explicit-loader'),dict(edge,raw='/foreign.glb'),{k:v for k,v in edge.items()if k!='assetKey'}):
   bad=copy.deepcopy(build);bad[parent]['edges']=[changed];no(lambda bad=bad:exact_parent(req,path,path,origin,bad,rooturl,live))
  for changed in (dict(req,type='Other'),dict(req,initiator=dict(type='script',stack=dict(callFrames=[dict(url=module,lineNumber=0,columnNumber=28224)]))),dict(req,initiator=dict(type='script',stack=dict(callFrames=[dict(url=module+'?alien=1',lineNumber=0,columnNumber=28211)]))),dict(req,initiator=dict(type='other'))):
   no(lambda changed=changed:exact_parent(changed,path,path,origin,build,rooturl,live))
  no(lambda:exact_parent(req,path,path,origin,build,rooturl,{ENTRY:{ROOT}}))
  immediate=dict(url=module,lineNumber=0,columnNumber=28211);foreign=dict(url=origin+'/_astro/foreign.js',lineNumber=0,columnNumber=5);wrong=dict(url=module,lineNumber=0,columnNumber=28224)
  # A valid immediate physical caller is still valid with irrelevant
  # foreign lower synchronous and parent async ancestry.
  native=dict(type='script',stack=dict(callFrames=[immediate,foreign],parent=dict(callFrames=[wrong])))
  yes(exact_parent(dict(req,initiator=native),path,path,origin,build,rooturl,live))
  for init in (
   dict(type='script',stack=dict(callFrames=[foreign,immediate])),
   dict(type='script',stack=dict(callFrames=[wrong,immediate])),
   dict(type='script',stack=dict(callFrames=[dict(url=module,lineNumber=0,columnNumber=28223)])),
   dict(type='script',stack=dict(callFrames=[foreign],parent=dict(callFrames=[immediate]))),
   dict(type='script',stack=dict(callFrames=[foreign]),url=module,lineNumber=0,columnNumber=28211)
  ):
   no(lambda init=init:exact_parent(dict(req,initiator=init),path,path,origin,build,rooturl,live))

 font=dict(font='"Twentieth Century", Arial',weight='700',size='16px',fontStyle='normal',fontQuery='normal 700 16px "Twentieth Century"',fontReady=True);loaded=[dict(family='Twentieth Century',status='loaded',weight='700',style='normal')]
 yes(fontkey(font,loaded)==('Twentieth Century/700',16.0))
 chart=dict(font,weight='400',fontQuery='normal 400 16px "Twentieth Century"');yes(fontkey(chart,loaded)==('Twentieth Century/400',16.0))
 for field,val in [('fontQuery','normal 400 16px "Twentieth Century"'),('fontQuery','normal 700 16px "Twentieth Century", Arial'),('fontReady',False),('fontStyle','italic'),('weight','500')]:no(lambda field=field,val=val:fontkey(dict(font,**{field:val}),loaded))
 for q in [dict(loaded[0],weight='400'),dict(loaded[0],status='unloaded'),dict(loaded[0],style='italic'),dict(loaded[0],family='Arial')]:no(lambda q=q:fontkey(font,[q]))
 no(lambda:fontkey(dict(font,font='"TeX Gyre Schola", serif',weight='400',fontStyle='italic',fontQuery='italic 400 16px "TeX Gyre Schola"'),[dict(family='TeX Gyre Schola',status='loaded',weight='400',style='italic')]))


 initial=state(None);yes(len(DIRECT_PARTS)==13 and len(HISTORY_PARTS)==16);yes(comparison_digest()=='446a7ff02c207bae7ff47f24a464fbc0350ec18f5218bdabe4f8f0b726153173')
 for mode in MODES:
  for offset in OFFSETS:
   for step in STEPS:
    v=transition(transition(transition(initial,['mode',mode]),['offset',offset]),['step',step]);yes(state(canonical(v))==v and v['revision']==3 and v['mode']==mode and v['offset']==offset and v['step']==step)
 for a in (['mode','foreign'],['offset',3],['step',5],['step-minus'],['mode','near',2],['reset',1],['unknown']):no(lambda a=a:transition(initial,a))
 no(lambda:state(canonical(dict(initial,revision=True))));no(lambda:state(canonical(dict(initial,revision=-1))));no(lambda:state(canonical(initial).replace('"revision":0','"revision":0,"revision":0')))
 # Exact source asset native pair, complete source SELECT option roster and
 # independently accounted global event ledger. A trusted lower path cannot
 # substitute for a missing same-document owning input/change.
 def pair_event(i,t,target,options,id):
  return dict(id=id,type=t,tag='SELECT',stage='early',trusted=True,currentWindow=True,targetWindow=False,targetDocument=False,currentTargetNull=False,phase=1,selectCurrent=True,selectValue=target,selectOptions=[dict(value=k,disabled=False,selected=k==target)for k in options],documentToken='D',url='http://source.invalid'+ROOT,timeOrigin=1.,ordinal=i,time=float(i),eventToken=i,raw=None,rawUnits=None,writes=0,lease=None)
 a=dict(page=0,loader='L',frame='F',documentToken='D',executionContext=1,url='http://source.invalid'+ROOT,timeOrigin=1.,ordinal=10,time=10.,raw=None,rawUnits=None,writes=0,lease=None);z=dict(a,ordinal=40,time=40.)
 rows=[pair_event(11,'input','history',('direct','history'),'hlt-doc-asset-mode'),pair_event(12,'change','history',('direct','history'),'hlt-doc-asset-mode')];ev=dict(documentToken='D',leaseEvents=[],events=rows)
 used=set();yes(native_asset_event_pair(a,z,'history',ev,rows,used)==rows);yes(verify_asset_event_ledger([dict(id=0,documents=[dict(frame={'loaderId':'L'},evidence=ev)])],used))
 for mutate in (lambda r:r[1].update(selectOptions=[]),lambda r:r[1]['selectOptions'][1].update(selected=False),lambda r:r[1]['selectOptions'][1].update(disabled=True),lambda r:r[1]['selectOptions'][1].update(disabled=0),lambda r:r[1].update(documentToken='foreign'),lambda r:r[1].update(phase=True),lambda r:r[1].update(eventToken=11),lambda r:r[1].update(selectValue='direct'),lambda r:r[1].update(ordinal=41),lambda r:r.reverse()):
  bad=copy.deepcopy(rows);mutate(bad);no(lambda bad=bad:native_asset_event_pair(a,z,'history',dict(ev,events=bad),bad,set()))
 no(lambda:native_asset_event_pair(a,z,'history',ev,rows,used))
 bad=copy.deepcopy(ev);bad['events'].append(dict(rows[-1],ordinal=99,eventToken=99));no(lambda:verify_asset_event_ledger([dict(id=0,documents=[dict(frame={'loaderId':'L'},evidence=bad)])],used))
 for asset,old,target in [('direct','0','47'),('history','0','61')]:
  aa=dict(a,documentary=dict(assetMode=asset,part=old));zz=dict(z,documentary=dict(assetMode=asset,part=target,partInfo=parts(asset)[target][0]+' · source',labelText=parts(asset)[target][0]));path=expected_part_path(asset,old,target);rr=[]
  for j,(_,id)in enumerate(path):
   rr.extend([pair_event(11+2*j,'input',id,parts(asset),'hlt-doc-part'),pair_event(12+2*j,'change',id,parts(asset),'hlt-doc-part')])
  ee=dict(documentToken='D',leaseEvents=[],events=rr);u=set();yes(native_part_events(aa,zz,target,rr,ee,u,path));yes(verify_part_event_ledger([dict(id=0,documents=[dict(frame={'loaderId':'L'},evidence=ee)])],u))
  for mutate in (lambda r:r[-1].update(selectOptions=[]),lambda r:r[-1]['selectOptions'][0].update(selected=True),lambda r:r[-1].update(eventToken=r[0]['eventToken']),lambda r:r[-1].update(trusted=False)):
   bad=copy.deepcopy(rr);mutate(bad);no(lambda bad=bad:native_part_events(aa,zz,target,bad,dict(ee,events=bad),set(),path))
 # Fractional native borderless scrollport proof. Integer client alone is
 # not an actual clipping boundary; a fabricated gutter/foreign border fails.
 port=dict(client=[255,111],scroll=[624,111],rows=6,offset=[255,126],rect=[255.,126.15625],border=['0px']*4,overflow=['auto','auto'],clientOrigin=[0,0])
 yes(table_port_height(port)==111.15625)
 for k,v in [('border',['0px','1px','0px','0px']),('offset',[255,125]),('clientOrigin',[0,1]),('rect',[255,127]),('overflow',['hidden','auto'])]:no(lambda k=k,v=v:table_port_height(dict(port,**{k:v})))
 # Exact source native label model, pinned Schola source size/line height.
 font='TeX Gyre Schola/400';face=ImageFont.truetype(FONT_PATHS[font],15);style=dict(font='"TeX Gyre Schola", serif',size='15.04px',weight='400',fontStyle='normal',letterSpacing='normal',transform='none',color='rgb(17, 17, 17)',opacity='1');query=font_query(style);fonts=[dict(family='TeX Gyre Schola',status='loaded',weight='400',style='normal')]
 text=parts('direct')['47'][0];words=['Remote meter face and','passive scale detail'];need(' '.join(words)==text,'exact source label fixture text');bounds=[10,20,220,50];owner=dict(path=[],tag='DIV',connected=True,within=True,rect=bounds);lines=[];members=[];offset=0
 with TTFont(FONT_PATHS[font],lazy=True)as f:h=round(15.04*(f['hhea'].ascent-f['hhea'].descent)/f['head'].unitsPerEm)
 for j,word in enumerate(words):
  X=10+(220-face.getlength(word))/2;Y=25+18.8*j;lines.append([X,Y,face.getlength(word),h])
  for i,ch in enumerate(word):
   if not ch.isspace():
    adv=face.getlength(word[:i+1])-face.getlength(word[:i]);members.append(dict(style,char=ch,node=0,offset=offset+i,end=offset+i+1,owner=owner.copy(),rect=[X+face.getlength(word[:i]),Y,adv,h],fontReady=True,fontQuery=query))
  offset+=len(word)+1
 vv=dict(rootFontSize='16px',style=style,fontReady=True,fontQuery=query,fonts=fonts,nodes=[dict(owner,node=0,text=text,lines=lines)],members=members);yes(label_native_ranges(vv))
 for mut in ('reversed','unused','small','large','tiny','swapped'):
  v=copy.deepcopy(vv)
  if mut=='reversed':v['nodes'][0]['lines'].reverse()
  elif mut=='unused':v['nodes'][0]['lines'].append([lines[-1][0],lines[-1][1]+2,lines[-1][2],h])
  elif mut in ('small','large'):
   sz='0px'if mut=='small'else'999px';v['style']['size']=sz;v['fontQuery']=font_query(v['style'])
   for m in v['members']:m['size']=sz;m['fontQuery']=font_query(m)
  elif mut=='tiny':v['members'][0]['rect'][2]=.001
  else:v['members'][0]['rect'],v['members'][1]['rect']=v['members'][1]['rect'],v['members'][0]['rect']
  no(lambda v=v:label_native_ranges(v))
 def pos(v,msg):yes(v)
 def neg(f,msg):no(f)
 source=pathlib.Path('src/lib/equipment/08-09/documentary.mjs').read_bytes()
 pos(len(label_witness_sites(source,'source'))==1,'exact raw source non-action label witness')
 bundled=subprocess.check_output(['node','--input-type=module','-e',"""import {buildSync} from 'esbuild';let s=buildSync({stdin:{contents:"import './src/lib/equipment/08-09/review-client.mjs';import './src/lib/equipment/08-09/comparison-client.mjs';",resolveDir:process.cwd()},bundle:true,tsconfigRaw:{compilerOptions:{}},format:'esm',minify:true,target:'esnext',external:['three','three/*'],write:false}).outputFiles[0].text;process.stdout.write(s)"""])
 pos(len(label_witness_sites(bundled,'compiled'))==1,'exact pinned minifier source-visible label AST witness')
 for old,new in ((b'owners.get(h.object)===selected',b'owners.get(h.object)!==selected'),(b'effectiveVisible(q.object)',b'Boolean(q.object)'),(b'owners.get(h.object)===selected',b'glazing.get(h.object)===selected'),(b'owners.get(h.object)===selected',b'owners.get(q.object)===selected'),(b'if(p.visible===false)return false',b'if(p.visible===true)return false'),(b'if(p.visible===false)return false',b'if(p.visible===false)return true'),(b'p=p.parent',b'p=p.child'),(b'if(h&&owners.get(h.object)',b'if(owners.get(h.object)'),(b'Math.abs(q.x)<.90',b'Math.abs(q.x)<.99')):
  bad=source.replace(old,new);need(bad!=source,'actual source-specific AST mutant');pos(not label_witness_sites(bad,'mutated'),'independently rejected false source witness')

 bad=source.replace(b'.find(q=>effectiveVisible(q.object)&&!glazing.has(q.object))',b'.find(q=>effectiveVisible(q.object)||!glazing.has(q.object))');need(bad!=source,'exact source witness mutation');pos(not label_witness_sites(bad,'mutated'),'wrong native label visibility predicate never identified as authorized non-action witness')
 for old,new in [(b'intersectObject(scene,true)',b'intersectObject(scene,false)'),(b'!glazing.has(q.object)',b'glazing.has(q.object)'),(b'!glazing.has(q.object)',b'!owners.has(q.object)')]:
  bad=source.replace(old,new);need(bad!=source,'source-specific witness mutant');pos(not label_witness_sites(bad,'mutated'),'foreign label-only expression not admitted')
 # Exact retained original HLT closed historical PNG. Native source
 # Blob creation/URL/type/bytes/revocation and immediate vendor Fetch
 # call-site are independently modeled, not native browser results.
 origin='http://127.0.0.1:4000';png=source_embedded('public'+HISTORY_PATH);url='blob:'+origin+'/12345678-1234-1234-1234-123456789abc';vendor='/_astro/GLTFLoader.fixture.js';site=dict(file=vendor,phase='embeddedBlob',kind='vendor',line=2,column=3,call='URL.createObjectURL(blob)')
 row=dict(documentToken='D',url=url,type='image/png',size=EMBEDDED_LEN,base64=base64.b64encode(png).decode(),ordinal=10,time=1.,raw=None,units=None,writes=0,lease=None,stack='Error\n    at URL.createObjectURL (<anonymous>:23:296)\n    at source ('+origin+vendor+':3:4)',revocations=[dict(documentToken='D',ordinal=20,time=2.)])
 live={HISTORY_PATH:{HISTORY_PATH}};ev=dict(documentToken='D',blobs=[row]);yes(embedded_blob_receipt(ev,origin,[site],live)=={url:row});yes(embedded_blob_receipt(dict(ev,blobs=[]),origin,[site],{})=={})
 for bad in (dict(row,type='image/jpeg'),dict(row,size=EMBEDDED_LEN+1),dict(row,base64='AA=='),dict(row,url='blob:https://foreign.invalid/12345678-1234-1234-1234-123456789abc'),dict(row,revocations=[]),dict(row,revocations=[dict(documentToken='foreign',ordinal=20,time=2.)]),dict(row,stack='Error\n    at foreign (https://foreign.invalid/x.js:1:1)')):
  no(lambda bad=bad:embedded_blob_receipt(dict(ev,blobs=[bad]),origin,[site],live))
 no(lambda:embedded_blob_receipt(ev,origin,[site],{}));no(lambda:embedded_blob_receipt(dict(ev,blobs=[]),origin,[site],live));no(lambda:embedded_blob_receipt(dict(ev,blobs=[row,row]),origin,[site],live))
 path='/_astro/three.core.fixture.js';bitmap=dict(file=path,line=3,column=20,endLine=3,endColumn=34,call='fetch(u,opts)',functionSha256='a'*64);build={path:dict(bitmapFetch=bitmap)}
 frame=dict(loaderId='L',id='F');docurl=origin+ROOT;top=dict(url=origin+path,lineNumber=3,columnNumber=20)
 req=dict(url=url,method='GET',type='Fetch',loaderId='L',frameId='F',documentURL=docurl,timestamp=10.,order=1,initiator=dict(type='script',stack=dict(callFrames=[top])))
 resp=dict(url=url,type='Fetch',loaderId='L',frameId='F',status=200,timestamp=11.,order=2);fin=dict(time=12.,order=3,bytes=EMBEDDED_LEN);body=dict(path='source-embedded-png-'+EMBEDDED_SHA,bytes=EMBEDDED_LEN,sha256=EMBEDDED_SHA,representation='base64')
 here={path:{path},**live};yes(embedded_resource(req,resp,fin,body,body,origin,build,docurl,here,row,frame))
 for forged in (dict(req,type='Image'),dict(req,frameId='foreign'),dict(req,initiator=dict(type='script',stack=dict(callFrames=[dict(top,columnNumber=34)]))),dict(req,initiator=dict(type='script',stack=dict(callFrames=[dict(top,url=origin+'/foreign.js'),top]))),dict(req,initiator=dict(type='script',stack=dict(callFrames=[],parent=dict(callFrames=[top]))))):no(lambda forged=forged:embedded_resource(forged,resp,fin,body,body,origin,build,docurl,here,row,frame))
 no(lambda:embedded_resource(req,resp,fin,body,body,origin,build,docurl,live,row,frame))
 # Native helper V2 causal identity and unaccounted export adversaries; modeled, not native HLT.
 hook='Error\n    at URL.createObjectURL (<anonymous>:23:296)\n'
 for bad in (hook+'    at foreign (https://other.invalid/f.js:1:1)\n    at source ('+origin+vendor+':3:4)',hook+'    at source ('+origin+vendor+':3:'+str(site['column']+len(site['call'])+1)+')','Error\n    at source ('+origin+vendor+':3:4)'):
  no(lambda bad=bad:embedded_blob_receipt(dict(ev,blobs=[dict(row,stack=bad)]),origin,[site],live))
 rbsite=dict(line=3,column=40,endLine=3,endColumn=48,call='r.blob()');decsite=dict(line=3,column=60,endLine=3,endColumn=90,call='createImageBitmap(x, options)')
 build[path]['bitmapFetch'].update(responseBlob=rbsite,decode=decsite)
 def observation(o,**kw):return dict(documentToken='D',ordinal=o,time=o/10,raw=None,units=None,writes=0,lease=None,**kw)
 blob_row=copy.deepcopy(row);blob_row['revocations'][0].update(ordinal=30,time=3.0,raw=None,rawUnits=None,writes=0)
 r=observation(11,url=url,status=200,base64=row['base64'],stack='Error\n    at Response.blob (<anonymous>:24:36)\n    at '+origin+path+':4:41',result=observation(12,input=1,size=EMBEDDED_LEN,type='image/png'))
 bm=observation(13,input=1,inputSize=EMBEDDED_LEN,inputType='image/png',argCount=1,options=dict(colorSpaceConversion='none',premultiplyAlpha='none'),stack='Error\n    at globalThis.createImageBitmap (<anonymous>:25:36)\n    at '+origin+path+':4:61',result=observation(14,bitmap=2,width=680,height=246,isBitmap=True))
 evidence=dict(documentToken='D',initialTime=0.,nativeBlobResponses=[r],nativeBitmaps=[bm],leaseEvents=[],writes=[],blobs=[blob_row],events=[],interventions=[],captureCalls=[],captureObservations=[])
 term=dict(documentToken='D',ordinal=100,time=10.,timeOrigin=100.,raw=None,rawUnits=None,writes=0)
 yes(bitmap_chain(evidence,origin,build,here,{url:blob_row},term)==bm['result'])
 no(lambda:bitmap_chain(dict(evidence,nativeBitmaps=[dict(bm,lease=999)]),origin,build,here,{url:blob_row},term))
 no(lambda:bitmap_chain(dict(evidence,nativeBitmaps=[dict(bm,result=dict(bm['result'],bitmap=3))]),origin,build,here,{url:blob_row},term))
 yes(bitmap_chain(dict(evidence,blobs=[],nativeBlobResponses=[],nativeBitmaps=[]),origin,build,{}, {},term)is None)
 for bad in (dict(evidence,nativeBlobResponses=[]),dict(evidence,nativeBitmaps=[bm,bm]),dict(evidence,nativeBlobResponses=[dict(r,base64='AA==')]),dict(evidence,nativeBlobResponses=[dict(r,url='blob:foreign')]),dict(evidence,nativeBitmaps=[dict(bm,input=999)]),dict(evidence,nativeBitmaps=[dict(bm,inputType='image/jpeg')]),dict(evidence,nativeBitmaps=[dict(bm,result=dict(bm['result'],documentToken='foreign'))]),dict(evidence,nativeBitmaps=[dict(bm,result=dict(bm['result'],ordinal=9))]),dict(evidence,nativeBitmaps=[dict(bm,stack='Error\n    at createImageBitmap (<anonymous>:25:36)\n    at foreign (https://other.invalid/f.js:1:1)\n    at '+origin+path+':4:61')]),dict(evidence,nativeBitmaps=[dict(bm,stack='Error\n    at createImageBitmap (<anonymous>:25:36)\n    at '+origin+path+':4:91')])):
  no(lambda bad=bad:bitmap_chain(bad,origin,build,here,{url:blob_row},term))
 gm=dict(documentToken='D',ordinal=35,time=3.5,kind='documentary',meshes=[dict(path=[0,0,106],texture=dict(texture='native-texture',bitmapIdentity=2))])
 yes(history_bitmap_geometry(gm,evidence,term)==('native-texture',2))
 for bad in (dict(gm,documentToken='foreign'),dict(gm,ordinal=13),dict(gm,meshes=[dict(path=[0,0,106],texture=dict(texture='native-texture',bitmapIdentity=999))]),dict(gm,meshes=[dict(path=[0,0,106],texture=dict(texture='native-texture'))])):
  no(lambda bad=bad:history_bitmap_geometry(bad,evidence,term))
 # Exact independently reproduced V2 late-revoke acceptance. Keep genuine
 # bitmap decode/URL bytes and alter only the actual mandatory revoke receipt.
 def with_revoke(**change):
  e=copy.deepcopy(evidence);e['blobs'][0]['revocations'][0].update(change);return e
 late=with_revoke(ordinal=90,time=9.)
 yes(bitmap_chain(late,origin,build,here,{url:late['blobs'][0]},term)==bm['result'])
 no(lambda:history_bitmap_geometry(gm,late,term))
 for e in (with_revoke(ordinal=35,time=3.5),with_revoke(ordinal=30,time=4.),with_revoke(documentToken='foreign'),with_revoke(ordinal=14,time=1.4),with_revoke(ordinal=100,time=10.),with_revoke(ordinal=101,time=10.1)):
  no(lambda e=e:history_bitmap_geometry(gm,e,term))
 for e in (with_revoke(ordinal=100,time=10.),with_revoke(ordinal=101,time=10.1),with_revoke(rawUnits=[0]),with_revoke(writes=1)):
  no(lambda e=e:bitmap_chain(e,origin,build,here,{url:e['blobs'][0]},term))
 for z in (dict(term,ordinal=35),dict(term,time=3.1),dict(term,documentToken='foreign'),dict(term,time=float('nan'))):
  no(lambda z=z:history_bitmap_geometry(gm,evidence,z))
 # Native performance.now may tie at every actual sequential source oid.
 tie=copy.deepcopy(evidence);seq=original_bitmap_rows(tie)
 for x in seq:x['time']=1.
 tie_g=dict(gm,time=1.);tie_z=dict(term,time=1.)
 yes(bitmap_chain(tie,origin,build,here,{url:tie['blobs'][0]},tie_z)==tie['nativeBitmaps'][0]['result'])
 yes(history_bitmap_geometry(tie_g,tie,tie_z)==('native-texture',2))
 # The original bitmap chain's exact six oids are globally owned, including
 # other nested source observations, modal/file completion and JSON revocation.
 def witness(o):return dict(documentToken='D',ordinal=o,time=o/10)
 for o in (10,11,12,13,14,30):
  row=witness(o);other=witness(40);nested=[
   dict(events=[dict(other,pointerCapture=row)]),
   dict(interventions=[dict(other,captureBefore=row)]),
   dict(captureCalls=[dict(other,before=row,after=witness(41))]),
   dict(captureObservations=[dict(state=row)]),
   dict(fileReads=[dict(other,resolvedOrdinal=o,resolvedTime=o/10)]),
   dict(modals=[dict(other,afterOrdinal=o)]),
   dict(blobs=[blob_row,dict(other,type='application/json',revocations=[row])]),
   dict(bindEvents=[row]),dict(events=[row])]
  for extra in nested:
   e=dict(evidence,**extra);no(lambda e=e:bitmap_chain(e,origin,build,here,{url:blob_row},term))
 # Exact external native geometry/snapshot and native paint oids are distinct
 # from the six original causal oids (same source document, including peer).
 boot0=dict(documentToken='D',ordinal=1,time=.1);e=dict(evidence,bootstrap=boot0)
 tr=[dict(documents=[dict(evidence=e,terminal=term)],pagehide=[])]
 s0=dict(documentToken='D',ordinal=5,time=.5)
 yes(capture_external_ordinals(tr,[s0,term],[gm]))
 ready=dict(s0,ordinal=33,time=3.3,documentary=dict(assetMode='history',ready='true'))
 yes(capture_external_ordinals(tr,[s0,ready,term],[gm]))
 for q in (dict(ready,ordinal=29,time=2.9),dict(ready,ordinal=30,time=3.),dict(ready,ordinal=33,time=2.9)):
  no(lambda q=q:capture_external_ordinals(tr,[s0,q,term],[gm]))
 pending=dict(ready,ordinal=29,time=2.9,documentary=dict(assetMode='history',ready=None));yes(capture_external_ordinals(tr,[s0,pending,term],[gm]))
 empty=dict(e,blobs=[],nativeBlobResponses=[],nativeBitmaps=[]);tr0=[dict(documents=[dict(evidence=empty,terminal=term)],pagehide=[])]
 no(lambda:capture_external_ordinals(tr0,[s0,ready,term],[]))
 for o in (10,11,12,13,14,30):
  no(lambda o=o:capture_external_ordinals(tr,[dict(s0,ordinal=o),term],[gm]))
  no(lambda o=o:capture_external_ordinals(tr,[s0,term],[dict(gm,ordinal=o)]))
  desk=dict(gm,kind='desk',ordinal=60,time=6.,meshes=[dict(texture=dict(paint=witness(o),border=witness(42),call=dict(witness(45),measureHistory=[witness(43),witness(44)])))])
  no(lambda desk=desk:capture_external_ordinals(tr,[s0,term],[desk]))
  ph=[dict(documents=tr[0]['documents'],pagehide=[dict(early=witness(o),late=witness(90))])]
  no(lambda ph=ph:capture_external_ordinals(ph,[s0,term],[gm]))
 for q in (dict(s0,time=.05),dict(s0,ordinal=1),dict(s0,ordinal=101),dict(s0,time=11.),dict(s0,ordinal=100)):
  no(lambda q=q:capture_external_ordinals(tr,[q,term],[gm]))
 donor=dict(req,url=origin+HISTORY_PATH,timestamp=1.,order=1);donor_resp=dict(resp,url=origin+HISTORY_PATH,timestamp=2.,order=2);donor_fin=dict(fin,time=3.,order=3)
 yes(donor_bitmap_order({'H':donor},{'H':donor_resp},{'H':donor_fin},{'H':dict(path=HISTORY_PATH)},['H'],frame,docurl,req))
 for bad in (dict(donor,loaderId='alien'),dict(donor,frameId='alien'),dict(donor,type='Image')):
  no(lambda bad=bad:donor_bitmap_order({'H':bad},{'H':donor_resp},{'H':donor_fin},{'H':dict(path=HISTORY_PATH)},['H'],frame,docurl,req))
 no(lambda:donor_bitmap_order({'H':donor},{'H':donor_resp},{'H':dict(donor_fin,time=11.)},{'H':dict(path=HISTORY_PATH)},['H'],frame,docurl,req))
 no(lambda:donor_bitmap_order({}, {}, {}, {}, [],frame,docurl,req))
 extraBlob=dict(type='application/json',ordinal=18)
 def tr(rows):return [dict(id=0,documents=[dict(frame=dict(loaderId='L'),evidence=dict(blobs=rows))])]
 yes(json_blob_bijection(tr([]),set(),[],'visual'));yes(json_blob_bijection(tr([extraBlob]),{(0,'L',18)},[{}],'integrity'))
 no(lambda:json_blob_bijection(tr([extraBlob]),set(),[],'visual'));no(lambda:json_blob_bijection(tr([extraBlob,extraBlob]),{(0,'L',18)},[{}],'integrity'));no(lambda:json_blob_bijection(tr([]),{(0,'L',18)},[{}],'integrity'))
 conf=dict(seedEnabled=True,seed='x\x00\ud800',seedId='first');boot=dict(documentToken='D',ordinal=1,time=1.1,timeOrigin=100.,url=docurl,readyState='loading',sourceRootAbsent=True,sourceCanvasAbsent=True,seedEnabled=True,seed=conf['seed'],seedUnits=units(conf['seed']),seedApplied=True,raw=conf['seed'],rawUnits=units(conf['seed']),writes=0,lease=None)
 terminal=dict(documentToken='D',ordinal=100,time=10.,timeOrigin=100.,raw=boot['raw'],rawUnits=boot['rawUnits'],writes=0)
 bEv=dict(documentToken='D',seedApplied=True,initialRaw=boot['raw'],initialUnits=boot['rawUnits'],initialTime=1.,timeOrigin=100.,bootstrap=boot,writes=[],events=[dict(documentToken='D',ordinal=2,time=1.2)])
 d=dict(frame=dict(url=docurl),terminal=terminal,evidence=bEv)
 yes(bootstrap_check(d,conf,0))
 # Original V2 forged bootstrap time 999 after terminal, and exact earlier
 # source event timestamps even when the terminal clock remains later.
 for t in (999.,1.21,1.21+1e-6):no(lambda t=t:bootstrap_check(dict(d,evidence=dict(bEv,bootstrap=dict(boot,time=t))),conf,0))
 for bad in (dict(terminal,time=1.05),dict(terminal,ordinal=1),dict(terminal,time=float('nan')),dict(terminal,timeOrigin=101.),dict(terminal,rawUnits=[]),dict(terminal,writes=1)):
  no(lambda bad=bad:bootstrap_check(dict(d,terminal=bad),conf,0))
 yes(bootstrap_check(dict(d,evidence=dict(bEv,events=[dict(documentToken='D',ordinal=2,time=boot['time'])])),conf,0))
 early=dict(documentToken='D',ordinal=3,time=1.01);late=dict(documentToken='D',ordinal=5,time=1.3)
 for extra in (dict(bindEvents=[early]),dict(leaseEvents=[early]),dict(frames=[early]),dict(nativeHits=[early]),dict(blobs=[dict(late,type='application/json',revocations=[early])]),dict(nativeBlobResponses=[dict(late,result=early)]),dict(nativeBitmaps=[dict(late,result=early)]),dict(events=[dict(late,pointerCapture=early)]),dict(interventions=[dict(late,captureBefore=early)]),dict(captureCalls=[dict(late,before=early,after=late)]),dict(captureObservations=[dict(state=early)]),dict(fileReads=[dict(late,resolvedOrdinal=3,resolvedTime=1.01)]),dict(writes=[dict(late,startTime=1.01)]),dict(interventions=[dict(late,kind='driverRaw',startTime=1.01)]),dict(events=[dict(early,ordinal=1,time=1.2)])):
  ev=dict(bEv,**extra);z=dict(terminal,writes=len(ev['writes']));no(lambda ev=ev,z=z:bootstrap_check(dict(d,evidence=ev,terminal=z),conf,0))
 for bad in (dict(boot,ordinal=2),dict(boot,sourceRootAbsent=False),dict(boot,sourceCanvasAbsent=False),dict(boot,readyState='complete'),dict(boot,time=float('nan')),dict(boot,documentToken='alien'),dict(boot,raw='fabricated'),dict(boot,writes=1),dict(boot,lease=3)):
  no(lambda bad=bad:bootstrap_check(dict(d,evidence=dict(d['evidence'],bootstrap=bad)),conf,0))
 no(lambda:bootstrap_check(dict(d,evidence={k:v for k,v in d['evidence'].items()if k!='bootstrap'}),conf,0))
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
 matrix=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];binding=dict(kind='desk',canvas=DESK,documentToken='D',currentCanvas=True,ownersMap=True,glazingSet=False,ordinal=1,time=9,context=1,scene='S',camera='C')
 br=dict(site=dict(phase='render',kind='desk'),binding=binding)
 bound=dict(scene='S',camera='C',context=1,matrix=matrix,projection=projection,inverse=inverse,position=[0,0,0],zoom=1,aspect=1,fov=42,pixelRatio=1,current=True)
 rect=dict(x=0,y=0,width=100,height=100,right=100,bottom=100);mat=[.1,.2,.3,1.]
 clear=dict(id=DESK,ordinal=2,time=10,context=1,currentCanvas=True,sourceBound=True,rect=rect,ratio=1,expected=[100,100],actual=[100,100],viewport=[0,0,100,100],nativeLost=False,valid=True,theme='light',color=mat,documentToken='D',bound=bound,raw=None,rawUnits=None,writes=0,lease=None,kind='clear',method='clear',frame=1,scroll=[0,0])
 draw=dict(clear,ordinal=3,time=11,kind='draw',method='drawElements')
 ev=dict(documentToken='D',bindEvents=[binding],frames=[clear,draw],stats={DESK:dict(draws=1,clears=1,frame=1,badDraws=0)})
 pos(frame_check(ev,{'light':mat},receipts=[br])[DESK]['draws']==1,'exact native prior binding and current clear/draw time')
 for t in (999,-1,True,None,float('nan'),float('inf'),'9'):
  bad=copy.deepcopy(ev);bad['bindEvents'][0]['time']=t;rec=dict(br,binding=bad['bindEvents'][0]);neg(lambda bad=bad,rec=rec:frame_check(bad,{'light':mat},receipts=[rec]),'forged nonfinite/future native binding time')
 for f in (authority_native_font_producer_fixture,authority_native_font_fixture,hlt_chart_raster_fixture):
  a,b=f();positive+=a;negative+=b
 print(json.dumps(dict(positive=positive,negative=negative)))
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--selftest',action='store_true');ap.add_argument('--input');ap.add_argument('--jobs');ap.add_argument('--revision');ap.add_argument('--run');ap.add_argument('--independent');a=ap.parse_args()
 if a.selftest:selftest();return
 need(a.independent,'independent current build required');ind=pathlib.Path(a.independent)
 root=pathlib.Path(a.input);jobs=read(a.jobs)['jobs'];need(len(jobs)==14 and len({j['id']for j in jobs})==14,'exact thirteen capture jobs plus strict union');official={j['name']:j for j in jobs};need(set(official)=={'strict-union',*['capture ('+c+')'for c in CASES]},'exact official job roster')
 need({p.name for p in root.iterdir()if p.is_dir()}=={'hlt-0809-'+c for c in CASES},'exact thirteen actual artifact directories')
 rows=[]
 for case in CASES:
  job=official['capture ('+case+')'];need(job['conclusion']=='success'and str(job['run_id'])==a.run and job['head_sha']==a.revision and job['run_attempt']==1,'official first natural actual capture GREEN '+case)
  d=root/('hlt-0809-'+case);runner=inventory(d);need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==a.run and runner['GITHUB_SHA']==a.revision and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_REF']==BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64'and bool(runner['RUNNER_NAME']),'exact actual official artifact runner identity')
  rows.append(verify(d,case,a.revision,ind))
 need(len(rows)==13,'all exact actual native case receipts');print(json.dumps({'revision':a.revision,'run':a.run,'rows':rows},indent=2))
def table_port_height(d):
 need(set(d)=={'client','scroll','rows','offset','rect','border','overflow','clientOrigin'}and all(type(x)is int and x>0 for k in ('client','scroll','offset')for x in d[k])and all(len(d[k])==2 for k in ('client','scroll','offset','rect','overflow','clientOrigin'))and all(type(x)in(int,float)and math.isfinite(x)and x>0 for x in d['rect']),'complete actual source native table scrollport dimensions')
 need(d['border']==['0px']*4 and d['clientOrigin']==[0,0]and d['overflow']==['auto','auto']and d['offset'][0]==d['client'][0]and d['offset'][1]>=d['client'][1]and all(abs(a-b)<=.5 for a,b in zip(d['offset'],d['rect']))and d['scroll'][0]>=d['client'][0]and d['scroll'][1]>=d['client'][1],'exact borderless native source horizontal scrollport and measured scrollbar')
 h=d['rect'][1]-(d['offset'][1]-d['client'][1]);need(h>0 and abs(h-d['client'][1])<=.5,'exact actual fractional physical scrollport');return h

def chart_text_baseline(a,e,q,key,size):
 # Independent source alphabetic baseline and actual pinned TrueType vertical
 # metrics, in device/CSS pixels. Chromium rounds the scaled font ascent and
 # descent to the nearest pixel; preserve only that half-pixel quantization
 # and native layout subpixel/floating precision. Do not let native extent,
 # Range and row bounds move together to an unrelated text line.
 need(key=='Twentieth Century/400' and size==18,'exact pinned HLT chart font size and face')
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

def source_chart_pixels(im,clip,ctm,E,paper,ink,colors,widths,dashes,filled):
 # Independent finite geometric source layers. Rectangles, interval polygon,
 # paths/dashes and dots use ordered source paint and exact CSS composition;
 # expected text footprints come only from the pinned font, not receipts.
 scale=ctm[0];X=lambda x:ctm[4]+x*scale-clip[0];Y=lambda y:ctm[5]+y*scale-clip[1]
 ft=ImageFont.truetype(FONT_PATHS['Twentieth Century/400'],18);labels=[];shapes=[]
 for e in E:
  k=e['paint'];a=e['attrs'];tag=e['tag']
  if tag=='text':
   txt=e['text'];advance=ft.getlength(txt)-.45*len(txt);left=a['x']-(advance/2 if a['text-anchor']=='middle'else advance if a['text-anchor']=='end'else 0);b=ft.getbbox(txt,anchor='ls');labels.append((X(left+b[0])-2,Y(a['y']+b[1])-2,X(left+b[2])+2,Y(a['y']+b[3])+2));continue
  if k not in colors:continue
  w=widths[k];dash=dashes.get(k);segments=[];bounds=[]
  if tag=='rect':bounds=[(a['x'],a['y'],a['x']+a['width'],a['y']+a['height'])]
  elif tag=='circle':
   x,y,r=a['cx'],a['cy'],a['r'];bounds=[(x-r-w/2,y-r-w/2,x+r+w/2,y+r+w/2)]
  elif tag=='path':
   for si,V in enumerate(e['segments']):
    phase=0.
    for A,B in zip(V,V[1:]):
     dx,dy=B[0]-A[0],B[1]-A[1];length=math.hypot(dx,dy)
     if length<=0:continue
     segments.append((A,B,dx,dy,length,phase,si));phase+=length;bounds.append((min(A[0],B[0])-w/2,min(A[1],B[1])-w/2,max(A[0],B[0])+w/2,max(A[1],B[1])+w/2))
   if k=='band':
    V=e['segments'][0];bounds.append((min(v[0]for v in V),min(v[1]for v in V),max(v[0]for v in V),max(v[1]for v in V)))
  else:continue
  shapes.append((e,k,w,dash,segments,bounds))
 def polygon(x,y,V):
  inside=False
  for A,B in zip(V,V[1:]):
   if (A[1]>y)!=(B[1]>y)and x<(B[0]-A[0])*(y-A[1])/(B[1]-A[1])+A[0]:inside=not inside
  return inside
 def paint_at(shape,x,y,solid=False):
  e,k,w,dash,segs,_=shape;a=e['attrs'];tag=e['tag']
  if tag=='rect':
   if a['x']<=x<a['x']+a['width']and a['y']<=y<a['y']+a['height']:return colors[k],1,('fill',min(2,int((x-a['x'])*3/a['width'])),min(2,int((y-a['y'])*3/a['height'])))
   return None
  if tag=='circle':
   dx,dy=x-a['cx'],y-a['cy'];d=math.hypot(dx,dy);q=int((math.atan2(dy,dx)%(2*math.pi))/(math.pi/2))
   if abs(d-a['r'])<=w/2:return ink,1,('edge',q)
   if d<a['r']-w/2:return colors[k],1,('fill',q)
   return None
  for A,B,dx,dy,length,phase,si in segs:
   along=((x-A[0])*dx+(y-A[1])*dy)/length;dist=abs((x-A[0])*dy-(y-A[1])*dx)/length
   if 0<=along<=length and dist<=w/2 and (solid or not dash or (phase+along)%sum(dash)<dash[0]):return colors[k],1,('edge',si,int((phase+along)//12))
  if k=='band'and polygon(x,y,e['segments'][0]):return colors[k],.24,('fill',min(4,max(0,int((x-66)/53))),min(1,max(0,int((y-min(p[1]for p in e['segments'][0]))/5))))
  return None
 # Candidate geometry only, not whole screenshot or receipt-owned masks.
 candidate={}
 for i,shape in enumerate(shapes):
  for l,t,r,b in shape[-1]:
   for y in range(max(0,math.floor(Y(t))-1),min(im.height,math.ceil(Y(b))+1)):
    for x in range(max(0,math.floor(X(l))-1),min(im.width,math.ceil(X(r))+1)):
     if not(X(0)<=x+.5<X(320)and Y(0)<=y+.5<Y(300))or any(L<=x+.5<=R and T<=y+.5<=B for L,T,R,B in labels):continue
     candidate.setdefault((x,y),set()).add(i)
 offsets=(.125,.375,.625,.875);supports={i:{}for i in range(len(shapes))};gaps={i:{}for i,q in enumerate(shapes)if q[3]};pixels=im.load()
 def compose(layers,omit=None):
  out=paper
  for i,col,alpha,group in layers:
   if i==omit:continue
   out=tuple(x*(1-alpha)+y*alpha for x,y in zip(out,col))
  return out
 for (x,y),inds in candidate.items():
  ii=sorted(inds);samples=[];diffs={};gapdiffs={}
  for dy in offsets:
   for dx in offsets:
    sx=(x+dx-X(0))/scale;sy=(y+dy-Y(0))/scale;layers=[]
    for i in ii:
     q=paint_at(shapes[i],sx,sy)
     if q:layers.append((i,*q))
    actual=compose(layers);samples.append(actual)
    for i,col,alpha,group in layers:
     if any(j>i and a==1 for j,_,a,_ in layers):continue
     omitted=compose(layers,i);diff=tuple(a-b for a,b in zip(actual,omitted))
     if max(map(abs,diff))>2:diffs.setdefault((i,group),[]).append(diff)
    for i in ii:
     if i not in gaps or any(j>=i and a==1 for j,_,a,_ in layers):continue
     q=paint_at(shapes[i],sx,sy,True)
     if q and not paint_at(shapes[i],sx,sy):
      col,alpha,group=q;counter=compose(sorted([*layers,(i,col,alpha,group)],key=lambda z:z[0]));gapdiffs.setdefault((i,group),[]).append(tuple(a-b for a,b in zip(counter,actual)))
  pred=tuple(sum(z[k]for z in samples)/16 for k in range(3));observed=pixels[x,y]
  for (i,group),diff in diffs.items():
   if len(diff)<5:continue
   delta=tuple(sum(z[k]for z in diff)/16 for k in range(3));contrast=max(map(abs,delta))
   if contrast<10:continue
   omitted=tuple(x-d for x,d in zip(pred,delta));den=sum(v*v for v in delta);fraction=sum((a-b)*d for a,b,d in zip(observed,omitted,delta))/den
   supports[i].setdefault(group,[]).append(fraction>=.42 and max(abs(a-b)for a,b in zip(observed,pred))<=max(18,.38*contrast))
  for (i,group),diff in gapdiffs.items():
   if len(diff)<5:continue
   delta=tuple(sum(z[k]for z in diff)/16 for k in range(3));contrast=max(map(abs,delta))
   if contrast<20 or max(max(abs(a-b)for a,b in zip(z,pred))for z in samples)>12:continue
   filledPixel=tuple(a+b for a,b in zip(pred,delta));gaps[i].setdefault(group,[]).append(max(abs(a-b)for a,b in zip(observed,pred))<=16 and max(abs(a-b)for a,b in zip(observed,filledPixel))>=contrast*.60)
 for i,shape in enumerate(shapes):
  e,k,*_=shape;groups=supports[i];total=sum(len(v)for v in groups.values());valid=sum(sum(v)for v in groups.values());need(total and valid>=math.ceil(total*.64),'actual independent source chart foreground '+k)
  for group,vs in groups.items():
   if len(vs)>=3:need(sum(vs)>=max(1,math.ceil(len(vs)*.28)),'actual distributed source chart primitive group '+k+' '+str(group))
  if k=='band':
   fill=[v for g,v in groups.items()if g[0]=='fill'];need(len(fill)>=3 and sum(sum(v)for v in fill)>=max(4,math.ceil(sum(map(len,fill))*.64)),'actual distributed source translucent interval fill, not outline only')
  if i in gaps:
   gg=gaps[i];count=sum(len(v)for v in gg.values());good=sum(sum(v)for v in gg.values());need(count and good>=max(2,math.ceil(count*.65))and len([g for g,v in gg.items()if any(v)])>=2,'actual independently projected source dash gaps '+k)
 return True

def matched_detail_pair(root,row,original,g,other_g,snap,expected):
 theme=row['detail']['theme'];name=row['name'];need(name in(theme+'-direct-control',theme+'-direct-remote-top')and original['name']==name+'-original-only'and row['kind']==original['kind']=='webgl'and row['selector']==original['selector']=='#'+DOC and row['clip']==original['clip']and original['detail']['theme']==theme,'exact matched enhanced/original source image identities')
 a=row['detail']['camera'];b=original['detail']['camera'];view='remote-top'if name.endswith('remote-top')else'control';check_preset(a,'documentary',view,expected);check_preset(b,'documentary',view,expected)
 need(a['asset']==b['asset']=='direct'and a['lidPreview']=='true'and b['lidPreview']=='false'and a['guardPreview']==b['guardPreview']=='false'and a['loadPreview']==b['loadPreview']=='true','exact current direct source optional detail only toggle')
 fields=('matrix','projection','inverse','position','zoom','aspect','fov','rect','scroll','backing','scene','camera','context','rendererCanvas','kind','pixelRatio');need(all(a[k]==b[k]for k in fields),'exact same enhanced and original camera, viewport, context and scale')
 aa=snap[row['nativeBefore']];bb=snap[original['nativeBefore']];need((aa['page'],aa['loader'],aa['frame'],aa['documentToken'],aa['executionContext'],aa['raw'],aa['writes'],aa['lease'],aa['theme'])==(bb['page'],bb['loader'],bb['frame'],bb['documentToken'],bb['executionContext'],bb['raw'],bb['writes'],bb['lease'],bb['theme'])and aa['theme']==theme and aa['ordinal']<bb['ordinal'],'exact same native source raw and ownership through documentary-only toggle')
 part='46'if view=='remote-top'else'47'
 need(all(x['documentary']['assetMode']=='direct'and x['documentary']['part']==part and x['documentary']['label'] is False and x['documentary']['labelHidden']is True for x in (aa,bb)),'exact original/enhanced same selected part with source label explicitly off')
 for q in (row['detail'],original['detail']):
  need(q['floatingLabelBefore']==q['floatingLabelAfter']and q['floatingLabelBefore']['checked']is False and q['floatingLabelBefore']['hidden']is True,'same exact hidden source label on matched native images')
 need(preview_key(g)=='101'and preview_key(other_g)=='001'and len(g['meshes'])==len(other_g['meshes'])==88 and g['kind']==other_g['kind']=='documentary','exact original/enhanced direct source variants')
 for x,y in zip(g['meshes'],other_g['meshes']):
  if x['name'].startswith('Cover-derived '):
   need(x['visible'] is y['visible'] is True and x['ancestorVisible'] is True and y['ancestorVisible']is False and {k:v for k,v in x.items()if k!='ancestorVisible'}=={k:v for k,v in y.items()if k!='ancestorVisible'},'exact optional source group visibility only, same passive geometry')
  else:need(x==y,'identical original native mesh across optional detail toggle')
 im=image_bytes(root,row);old=image_bytes(root,original);clip=row['clip'];names=(['Cover-derived cap key passive face '+str(i)for i in range(2)]if view=='remote-top'else['Cover-derived unnumbered scale index '+str(i)for i in range(11)]);total=0
 for target in names:
  matches=[(i,m)for i,m in enumerate(g['meshes'])if m['name']==target];need(len(matches)==1,'exact individual source additive surface');idx,m=matches[0]
  pts=[m['position'][i:i+3]for i in range(0,len(m['position']),3)];corners=[project(a,point(m['matrix'],p))for p in pts];L=max(0,math.floor(min(x[0]for x in corners))-clip[0]);R=min(im.width,math.ceil(max(x[0]for x in corners))-clip[0]);T=max(0,math.floor(min(x[1]for x in corners))-clip[1]);B=min(im.height,math.ceil(max(x[1]for x in corners))-clip[1])
  good=[];eligible=[];baseName='Controller_cap'if view=='remote-top'else'Vertical_readout'
  stride=max(1,(R-L)//15,(B-T)//15) if view=='remote-top'else 1
  for Y in range(T,B,stride):
   for X in range(L,R,stride):
    sx,sy=X+clip[0]+.5,Y+clip[1]+.5;hit=nearest(a,g,sx,sy)
    if not hit or hit['mesh']!=idx or hit['uuid']!=m['uuid']:continue
    prior=nearest(b,other_g,sx,sy)
    if not prior or prior['name']!=baseName:continue
    eligible.append((X,Y));p=im.getpixel((X,Y));q=old.getpixel((X,Y))
    # Relative source-supported brighter cap face/tan index against dark
    # exact matched original underlying source, never a generic image diff.
    delta=tuple(x-y for x,y in zip(p,q))
    if min(delta)>=5 and max(delta)>=14:good.append((X,Y))
  need(eligible and len(good)>=max(1,math.ceil(len(eligible)*.48)),'actual source added surface visible in matched native original comparison '+target)
  if view=='remote-top':need(len(good)>=6 and len({(x>=((L+R)/2),y>=((T+B)/2))for x,y in good})>=3,'actual distributed native cap-face enhancement')
  total+=len(good)
 need(total>=len(names),'actual all source detail faces observed in same original projection')
 return total

if __name__=='__main__':main()
