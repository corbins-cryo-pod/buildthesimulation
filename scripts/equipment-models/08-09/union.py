"""Independent additive actual-native QA verifier. No instrument or biological claim."""
import argparse,base64,copy,functools,gzip,struct,hashlib,io,json,math,pathlib,re,sys,urllib.parse,subprocess,zipfile
from fontTools.ttLib import TTFont
from collections import Counter
from PIL import Image,ImageDraw,ImageFont
from ray import nearest,nearest_documentary,ray as independent_ray,project,point
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/08-09/review/';ENTRY=ROOT+'index.html'
BRANCH='refs/heads/equipment/qa-08-09-hlt160-third-c66b3a'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BASE_TREE='be02ea4d232a3c6db5989f4f9feedb3854cdd550';SOURCE_TREE='7adcff597488b494e74678ab6a4f3af666372825'
SOURCE_COMMIT='c66b3a7ec81c812cc0eb580f45973d0d906b1ae8'
INITIAL_SOURCE_COMMIT='c8f3c446f5e1c94f9157ebc2f04cb2cb9840f901';INITIAL_SOURCE_TREE='852c6d182d400b6b62b89e3ed6d34dcca0a8ca2a'
PREVIOUS_SOURCE_COMMIT='1d2c56e960c54726217a35e93b740ba7c5c3c195';PREVIOUS_SOURCE_TREE='080e28a371cd4c4fa9c45088b5f7320075ecaabf'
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
  box=glyph_order(im,clip,v,k,size,pixelSeen,prior,v['node'])
  if q['id']=='hlt-cmp-comparison'and c in ('[',']')and k=='TeX Gyre Schola/400'and size==22:hlt_full_height_comparison_bracket(im,box,c,k,size,target,bg)
  else:ink_support(im,box,c,k,size,target,bg)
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

# Diagnostic helper for immutable HLT first actual, exact V3 source.
# Pass original parsed current texture and current independently pinned font.
def hlt_low_plaque_fringe(im,W,H,text,size,c,boxes,ft,paper,ink):
 if (W,H,text,size)!=(410,145,'LOW',185):return set()
 v=c['charMetrics'][1];need(v['char']=='O' and len(boxes)==3,'exact source LOW middle O glyph')
 L,T,R,B=boxes[1];x=c['x']+c['advances'][1];kx=c['x']+c['advances'][2]-v['width'];base=c['y']
 mask,off=ft.getmask2('O',anchor='ls');need(type(off)is tuple and mask.getbbox() is not None,'independent pinned actual O shape')
 ref=Image.new('L',mask.size);ref.putdata(list(mask));refbb=ref.getbbox()
 need(T==math.floor(base+off[1]+refbb[1]) and B==math.ceil(base+off[1]+refbb[3]),'exact independent pinned O edge rows and native metric signed extent')
 permitted=set()
 for y,inner,edge,limits in ((T-1,T,refbb[1],(10,15,.015,.08,.35,.60)),(B,B-1,refbb[3]-1,(16,22,.035,.30,2.8,3.6))):
  xs=[i for i in range(refbb[0],refbb[2])if ref.getpixel((i,edge))>4]
  need(xs,'positive exact pinned O reference boundary')
  lo=math.floor(min(x,kx))+off[0]+min(xs);hi=math.ceil(max(x,kx))+off[0]+max(xs)+1
  rows=[(i,blend_score(im.getpixel((i,y)),paper,ink))for i in range(L,R)if color_distance(im.getpixel((i,y)),paper)>4]
  if not rows:continue
  n0,n1,a0,a1,m0,m1=limits
  need(n0<=len(rows)<=n1 and [i for i,_ in rows]==list(range(rows[0][0],rows[-1][0]+1)) and all(lo<=i<hi and a0<=a<=a1 and blend_score(im.getpixel((i,inner)),paper,ink)>=.55 and blend_score(im.getpixel((i,inner)),paper,ink)-a>=.45 for i,a in rows)and m0<=sum(a for _,a in rows)<=m1,'exact contiguous native LOW pinned O one-row antialias fringe attached to genuine inward ink')
  permitted.update((i,y)for i,_ in rows)
 return permitted


def hlt_full_height_comparison_bracket(im,box,text,font,size,ink,paper):
 # Called only from exact hlt-cmp-comparison source role after native
 # text owner, member order and pinned font proof. Original horizontal
 # Range unchanged. Native 22px line box clips one hook row at each end.
 need(text in ('[',']') and font=='TeX Gyre Schola/400' and size==22 and box[3]-box[1]==21,'exact native 22px source comparison bracket Range')
 ft=ImageFont.truetype(FONT_PATHS[font],22)
 need(ft.getbbox(text,anchor='ls')==(0,-17,10,6),'exact independent pinned signed bracket glyph extent')
 b=(box[0],box[1]-1,box[2],box[3]+1);need(0<=b[0]<b[2]<=im.width and 0<=b[1]<b[3]<=im.height,'exact native whole role contains both bracket overhang rows')
 cr=im.crop(b);W,H=cr.size;need((W,H)in((10,23),(11,23)),'exact full native source bracket raster')
 d=[x-y for x,y in zip(ink,paper)];cov=[]
 for y in range(H):
  row=[]
  for x in range(W):
   v=cr.getpixel((x,y));a=[(p-b)/k for p,b,k in zip(v,paper,d)]
   need(all(-.025<=v<=1.025 for v in a),'exact native bracket legal LCD source ink/paper channel range')
   row.append(sum(max(0,min(1,v))for v in a)/3)
  cov.append(row)
 lo,hi=(1,7)if text=='['else(4,W-1);stem=(-.95,-.75)if text=='['else(1.65,1.9)
 for row in cov[1:-1]:
  mass=sum(row[lo:hi]);need(2.25<=mass<=2.50 and max(row[lo:hi])>=.85,'exact continuous source bracket stem native opacity')
  center=sum((i+.5)*row[i]for i in range(lo,hi))/mass-W/2
  need(stem[0]<=center<=stem[1],'exact native bracket stem horizontal source Range anchor')
 for row in (cov[0],cov[-1]):
  need(5.7<=sum(row)<=6.2 and sum(v>=.8 for v in row)>=4,'exact visible source bracket hook overhang')
  need(sum(row[W-4:])>=2 if text=='['else sum(row[:4])>=1.3,'exact bracket hook direction')
 need(max(abs(x-y)for x,y in zip(cov[0],cov[-1]))<=.08,'exact matched top/bottom bracket hooks')
 fit=member_glyph_fit(im,b,text,font,size,ink,paper);need(fit[0]=='ok' and fit[1]>=.8,'exact independently pinned whole source bracket shape, no cropped-stem waiver')
 return True


def hlt_reference_terminal_subpixel(im,clip,ctm,e,paper,grid):
 # Exact narrow390 source reference line endpoint coinciding with the
 # final dash boundary. Other chart primitive groups keep original proof.
 need(e['paint']=='reference' and e['tag']=='path' and e['segments']==[[[45,160],[298,160]]] and ctm[0]==ctm[3]==1.015625,'exact finite narrow source reference terminal')
 s=ctm[0];X=lambda v:math.floor(ctm[4]+.5)+s*v-clip[0];Y=lambda v:math.floor(ctm[5]+.5)+s*v-clip[1]
 end=X(298);x=math.floor(end);y=math.floor(Y(160));need(abs(end-x-.65625)<1e-8 and (298-45)%8==5 and 1<=x<im.width-1 and 2<=y<im.height-2,'exact source final five-unit dash butt endpoint')
 def alpha(px,py):
  v=im.getpixel((px,py));q,r=rgb_alpha(v,paper,grid)
  need(-.02<=q<=1.02 and r<=2,'exact native reference terminal palette')
  return max(0,min(1,q))
 a=[[alpha(i,j)for j in range(y-2,y+3)]for i in (x-1,x,x+1)]
 need(max(abs(v-w)for v,w in zip(a[0],(0,.5,1,.5,0)))<=.025 and max(a[2])<=.02,'exact native terminal reference opaque adjacent dash and exterior paper')
 q=a[1][2];need(abs(q-(end-x))<=.36 and .30<=q<=.75 and abs(a[1][1]-.5*q)<=.025 and abs(a[1][3]-.5*q)<=.025 and max(a[1][0],a[1][4])<=.02,'exact native shared terminal dash antialias subpixel area, not erased/moved')
 return True


def hlt_label_lcd_pixel_owned(full,label,bounds,sx,sy,pixel,theme):
 # Call only after exact floating_label_check has proved current source
 # physical label, pinned source text and native compositor glyph ranges.
 if bounds is None:return False
 x,y,w,h=bounds;px,py=math.floor(sx),math.floor(sy)
 if not(x<=sx<=x+w and y<=sy<=y+h and 0<=px<full.width and 0<=py<full.height and full.getpixel((px,py))==pixel):return False
 paper,ink=paper_ink(theme);delta=[i-b for i,b in zip(ink,paper)]
 def alpha(v):return [(p-b)/d for p,b,d in zip(v,paper,delta)]
 def legal(a):return all(-.025<=v<=1.025 for v in a)
 a=alpha(pixel)
 if not legal(a)or sum(max(0,v)for v in a)<.07:return False
 seen=set();prior={}
 for m in label['members']:
  key,size=fontkey(m,label['fonts']);b=glyph_order(full,[0,0,*full.size],m,key,size,seen,prior,m['node'])
  if not(b[0]<=px<b[2]and b[1]<=py<b[3]):continue
  # Native LCD color fringe must be attached to a same-member actual
  # core pixel, never broad RGB range across the whole label.
  for yy in range(max(b[1],py-1),min(b[3],py+2)):
   for xx in range(max(b[0],px-1),min(b[2],px+2)):
    z=alpha(full.getpixel((xx,yy)))
    if (xx,yy)!=(px,py)and legal(z)and max(z)>=.65 and sum(z)>=.6:return True
 return False


def hlt_toe_guard_silhouette(im,other,clip,c,g,hit,X,Y,theme,other_theme):
 # Called only for exact dark-direct-rear narrow320 current reciprocal
 # native pixel candidate after independently matched light/dark poses.
 if theme!='dark'or other_theme!='light'or c['asset']!='direct'or c['rect']['width']!=255:return False
 m=g['meshes'][hit['mesh']]
 if (m['name'],m['owner'],m['material'],m['transparent'],hit['mesh'],hit['primitive'])!=('Toe_guard','0','26282b',False,1,56):return False
 sx=X+clip[0]+.5;sy=Y+clip[1]+.5
 def exact(h):return h is not None and h['mesh']==hit['mesh'] and h['uuid']==m['uuid']
 if not exact(nearest(c,g,sx,sy)):return False
 for dx in (-.25,.25):
  for dy in (-.25,.25):
   h=nearest(c,g,sx+dx,sy+dy)
   if not (exact(h)if dx<0 else h is None):return False
 if not exact(nearest(c,g,sx-1,sy+1))or nearest(c,g,sx+1,sy)is not None:return False
 dark=matte_palette('dark');light=matte_palette('light')
 D=im.getpixel((X,Y));L=other.getpixel((X,Y));insideD=im.getpixel((X-1,Y+1));insideL=other.getpixel((X-1,Y+1))
 if color_distance(im.getpixel((X+1,Y)),dark)>2 or color_distance(other.getpixel((X+1,Y)),light)>2:return False
 if color_distance(insideD,insideL)>2 or color_distance(insideL,light)<30:return False
 a=[1-(l-d)/(p-q)for l,d,p,q in zip(L,D,light,dark)]
 if not all(.47<=v<=.53 for v in a)or max(a)-min(a)>.035:return False
 fd=[(v-(1-k)*b)/k for v,b,k in zip(D,dark,a)];fl=[(v-(1-k)*b)/k for v,b,k in zip(L,light,a)]
 return all(0<=x<=255 for x in fd+fl) and color_distance(fd,fl)<=2 and color_distance(fd,insideD)<=4 and color_distance(fl,insideL)<=4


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
 fringe=hlt_low_plaque_fringe(im,W,H,text,size,c,inkboxes,ft,paper,ink)
 pixels=im.load();totalInk=0.
 for yy in range(H):
  for xx in range(W):
   v=pixels[xx,yy];bc=texture_border_coverage(W,H,inset,edge,xx,yy)
   if bc>0:
    want=tuple(rnd(a+(b-a)*bc)for a,b in zip(paper,borderRGB));need(color_distance(v,want)<=5 or exact_source_border_corner(W,H,text,edge,inset,xx,yy,v),'actual complete exact source plaque border')
   elif any(l<=xx<r and T<=yy<B for l,T,r,B in inkboxes):
    need(color_distance(v,paper)<=4 or blend_score(v,paper,ink)>0,'only actual source ink/paper palette within anchored glyph extent');totalInk+=blend_score(v,paper,ink)
   elif (xx,yy)in fringe:totalInk+=blend_score(v,paper,ink)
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


def hlt_chart_scope_from_html(raw,id):
 from html.parser import HTMLParser
 need(id in ('hlt-cmp-plan','hlt-cmp-curve'),'exact source chart scope owner')
 want=['rect','text','path','text','text','text','text','g','text','text','text','text','text','text'];found=[]
 class Owner(HTMLParser):
  def __init__(self):super().__init__(convert_charrefs=True);self.active=False;self.stack=[];self.token=None
  def handle_starttag(self,tag,attrs):
   a=dict(attrs);scopes=[k for k in a if k.startswith('data-astro-cid-')]
   if self.active:
    need(len(attrs)==len(a) and not self.stack and scopes==[self.token] and a[self.token] in ('',None),'exact static source chart child scope, no nested scoped dynamic node')
    found[-1][1].append(tag);self.stack.append(tag)
   elif tag=='svg' and a.get('id')==id:
    need(len(attrs)==len(a)and len(scopes)==1 and re.fullmatch(r'data-astro-cid-[a-z0-9]{8}',scopes[0]) and a[scopes[0]] in ('',None),'exact independently emitted current static source SVG scope owner')
    self.token=scopes[0];self.active=True;found.append((self.token,[]))
  def handle_endtag(self,tag):
   if not self.active:return
   if self.stack:need(self.stack.pop()==tag,'exact current source static SVG child nesting')
   else:need(tag=='svg','exact source SVG end owner');self.active=False
  def handle_startendtag(self,tag,attrs):self.handle_starttag(tag,attrs);self.handle_endtag(tag)
 parser=Owner();parser.feed(raw.decode('utf8'));parser.close()
 need(not parser.active and len(found)==1 and found[0][1]==want,'exact independent current static source chart child roster')
 return found[0][0],{(i,)for i in range(len(want))}
def hlt_native_chart_attrs(a,e,token,scope):
 static=tuple(e['path'])in scope;own=set(e['attrs'])|({'d'}if e['tag']=='path'else set())|({token}if static else set())
 need(set(a['attrs'])==own and (not static or a['attrs'][token]==''),'exact native source chart attrs and current emitted static scope only')
 return True
def hlt_chart_raster_ctm(t):
 # Native getScreenCTM is preserved for source layout and glyphs. The
 # native raster physical origin rounds to nearest device-pixel origin.
 need(len(t)==6 and t[0]==t[3] and t[1]==t[2]==0,'exact source isotropic chart raster transform')
 return [t[0],0,0,t[3],math.floor(t[4]+.5),math.floor(t[5]+.5)]


def chart_verify(im,root,row,snap):
 q=row['detail']['chart'];id=row['selector'][1:];theme=snap['theme'];dark=theme=='dark';s=state(snap['raw']);need(q['id']==id and q['hidden']is False and q['ariaLabel']==('Five predetermined raw and corrected unitless sample scores with included prefix'if id=='hlt-cmp-plan'else'Dimensionless prefix mean and fixed illustrative interval versus reference eight'),'exact current visible source chart and source aria label');exact_chart_ctm(q)
 t=q['ctm'];clip=row['clip'];paper=matte_palette(theme);ink=paper_ink(theme)[1];grid=(146,134,116)if dark else(136,125,110);near=(231,184,120)if dark else(146,90,37);target=(167,182,179)if dark else(100,124,131)
 colors=dict(grid=grid,raw=target,corrected=near,band=target,reference=grid,mean=near,cursor=grid,dot=near)
 widths=dict(grid=1,band=1.5,reference=2,mean=3,cursor=1.2,dot=.8,raw=0,corrected=0);dashes=dict(reference=[5,3],cursor=[3,3]);filled={'raw','corrected','band','dot'}
 E=svg_expected(s,id);token,scope=hlt_chart_scope_from_html((pathlib.Path(root).parent/'compiled'/'raw'/ENTRY.lstrip('/')).read_bytes(),id);need(len(E)==len(q['kids']),'exact complete source chart child and group roster');glyphs=0;used=set()
 for a,e in zip(q['kids'],E):
  tag=e['tag'];attrs=e['attrs'];paint=e['paint'];need(a['path']==e['path']and a['tag']==tag and a['owner']is True,'exact source independent ordered SVG member')
  hlt_native_chart_attrs(a,e,token,scope)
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
 need(glyphs>=20,'complete native source chart glyph evidence');source_chart_pixels(im,clip,hlt_chart_raster_ctm(t),E,paper,ink,colors,widths,dashes,filled);return glyphs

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
def drawing_view(s):return s['documentary']['part']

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

  distributed={};background={};clip=row['clip'];other,other_theme=exact_pair_image(root,row,pair,geometry,pairGeometry,snap);near=[];label=floating_label_check(root,row,q,a,z,c,expected);covered=0;fullLabel=Image.open(root/row['full']).convert('RGB')if label is not None else None
  for i in range(12):
   for j in range(12):
    X=min(im.width-1,max(0,int((i+.5)*im.width/12)));Y=min(im.height-1,max(0,int((j+.5)*im.height/12)));p=im.getpixel((X,Y));sx=X+clip[0]+.5;sy=Y+clip[1]+.5;group=(i//4,j//4)
    if label_pixel_owned(label,sx,sy,p,theme) or label is not None and hlt_label_lcd_pixel_owned(fullLabel,q['floatingLabelBefore'],label,sx,sy,p,theme):covered+=1;continue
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
    if row['name']=='dark-direct-rear' and hlt_toe_guard_silhouette(im,other,clip,c,geometry,nearest(c,geometry,X+clip[0]+.5,Y+clip[1]+.5),X,Y,theme,other_theme):
     a1,a2=distributed[group];distributed[group]=(a1,a2+1);continue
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
 expected={p for p in files if p==ENTRY or re.search(r'\.m?js$',p)}|{hlt_scoped_css(graph)}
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
# Exact HLT first official RED and current third-party compiler source-only inverse.
PRIOR_MARK={'prior':'exact failed native first history','run':53098635381,'head':'b4dd82afafcd8a4f1e61bc794aa857901f095cf0'}
PRIOR_HLT_BRANCH='equipment/qa-08-09-hlt160-first-1d2c56'
PRIOR_HLT_CSS='/_astro/review.DIhH9KY-.css'
PRIOR_HLT_CSS_PIN={'bytes':8747,'sha256':'953dde345dd2b872b27b0fb1c311f5aea442042914865a03e79635b51a85db18','edges':[]}
def hlt_scoped_css(graph):
 need(graph['entry']==ENTRY,'exact HLT entry for station CSS')
 files=graph['files'];edges=files[ENTRY]['edges']
 css=[e for e in edges if re.fullmatch(r'/_astro/review\.[A-Za-z0-9_-]{8}\.css',e['path'])]
 need(len(css)==1,'one direct current station scoped CSS')
 e=css[0];path=e['path']
 need(e['parent']==ENTRY and e['raw']==e['url']==path and e['tag']=='link' and e['kind']=='html-link:stylesheet' and e['as'] is None and files[path]['edges']==[],'exact current station stylesheet native entry graph edge')
 need(sum(1 for f in files.values() for x in f['edges'] if x['path']==path)==1 and {p for p in files if re.fullmatch(r'/_astro/review\.[A-Za-z0-9_-]{8}\.css',p)}=={path},'unique finite station scoped stylesheet path')
 return path

def hlt_publication_inverse(old,oldread,current):
 current=pathlib.Path(current);comp=current/'compiled'
 graph=read(current/'graph.json');need(graph==read(comp/'route-graph.json'),'independent current graph and retained compiler graph agree')
 path=hlt_scoped_css(graph);need(path!=PRIOR_HLT_CSS and hlt_scoped_css(old)==PRIOR_HLT_CSS and old['files'][PRIOR_HLT_CSS]==PRIOR_HLT_CSS_PIN,'exact old station CSS graph identity and new emitted name')
 old_html=oldread('compiled/raw'+ENTRY);html=(comp/('raw'+ENTRY)).read_bytes();old_css=PRIOR_HLT_CSS.encode();new_css=path.encode()
 scope=b'data-astro-cid-pjfby7bt'
 need(old_html.count(b'<article id="hlt0809" class="hlt0809" '+scope+b'>')==1 and html.count(b'<article id="hlt0809" class="hlt0809" '+scope+b'>')==1,'exact unchanged station Astro scope identity')
 need(old_html.count(old_css)==html.count(new_css)==1 and html.replace(new_css,old_css)==old_html,'exact current route HTML inverse restores prior retained HTML, not a synthetic publication')
 css=(comp/('raw'+path)).read_bytes();pin=graph['files'][path]
 need((len(css),SHA(css))==(pin['bytes'],pin['sha256']) and path!=PRIOR_HLT_CSS,'exact fresh raw CSS digest against independently rebuilt graph')
 new=b'.hlt0809['+scope+b'] .graph-cursor{';old_selector=b'.graph-cursor['+scope+b']{'
 need(css.count(new)==1 and old_selector not in css,'exact station-scoped global dynamic cursor rule')
 restored=css.replace(new,old_selector)
 need((len(restored),SHA(restored))==(PRIOR_HLT_CSS_PIN['bytes'],PRIOR_HLT_CSS_PIN['sha256']),'inverse only approved cursor selector matches old emitted CSS size and SHA, old CSS bytes were not retained')
 normalized=copy.deepcopy(graph);files=normalized['files']
 files[PRIOR_HLT_CSS]=files.pop(path);files[PRIOR_HLT_CSS]=dict(PRIOR_HLT_CSS_PIN)
 e=[e for e in files[ENTRY]['edges']if e['path']==path];need(len(e)==1,'exact known one graph edge inverse')
 for k in ('raw','path','url'):e[0][k]=PRIOR_HLT_CSS
 files[ENTRY]['bytes']=len(old_html);files[ENTRY]['sha256']=SHA(old_html)
 need(normalized==old,'all generated source, route graph and emitted assets other than scoped stylesheet and single HTML link are unchanged')
 raw=read(comp/'raw-manifest.json');prev=json.loads(oldread('compiled/raw-manifest.json'))
 expected={p for p in graph['files']if p==ENTRY or re.search(r'\.m?js$',p)}|{path}
 need(len(raw)==len(expected)==len({r['file']for r in raw})and {r['file']for r in raw}==expected,'complete current raw route graph and exact new CSS bytes')
 by={r['file']:r for r in prev};need(len(by)==len(prev) and set(by)==expected-{path},'exact immutable prior raw roster (old stylesheet body not retained)')
 for r in raw:
  f=r['file'];need(r['raw']=='raw'+f,'exact safe route raw path')
  b=(comp/r['raw']).read_bytes();need((len(b),SHA(b))==(r['bytes'],r['sha256'])==(graph['files'][f]['bytes'],graph['files'][f]['sha256']),'exact fresh retained compiler raw file')
  if f==path:continue
  if f==ENTRY:need(b.replace(new_css,old_css)==old_html,'exact prior entry raw inverse')
  else:need(r==by[f]and b==oldread('compiled/'+r['raw']),'all emitted script bytes exact against retained first actual')
 for name in ('candidate-manifest.json','candidate-ast.json','manifest.json','retention-status.json'):
  need((comp/name).read_bytes()==oldread('compiled/'+name),'exact prior unchanged emitted source AST '+name)
 bi=read(current/'built-index.json');oi=json.loads(oldread('built-index.json'))
 for idx,g in ((bi,graph),(oi,old)):
  need(set(idx)==set(g['files']) and all({k:v for k,v in row.items()if k!='source'}==g['files'][f]for f,row in idx.items()),'exact graph-built-index corroboration current and historical, including pinned public source identity')
 normidx=copy.deepcopy(bi);normidx[PRIOR_HLT_CSS]=normidx.pop(path);normidx[PRIOR_HLT_CSS]=dict(PRIOR_HLT_CSS_PIN);normidx[ENTRY]=old['files'][ENTRY]
 need(normidx==oi,'all unchanged build-index source ownership and exact publication inverse')
 return path

def prior_history(root,current):
 root=pathlib.Path(root);current=pathlib.Path(current);run=read(root/'run.json');jobs=read(root/'jobs.json');arts=read(root/'artifacts.json')
 rid=PRIOR_MARK['run'];head=PRIOR_MARK['head']
 need((run['id'],run['head_sha'],run['head_branch'],run['event'],run['run_attempt'],run['status'],run['conclusion'])==(rid,head,PRIOR_HLT_BRANCH,'push',1,'completed','failure'),'exact first natural official HLT RED retained permanently')
 js=jobs['jobs'];ar=arts['artifacts']
 need(jobs['total_count']==len(js)==arts['total_count']==len(ar)==14,'exact historical 14 jobs and artifacts')
 need(all(j['head_sha']==head and j['head_branch']==PRIOR_HLT_BRANCH and j['run_attempt']==1 for j in js),'same prior native head/branch attempt for every job')
 norm=lambda j:[j['id'],j['name'],j['status'],j['conclusion'],j['run_id'],sorted([[s['number'],s['name'],s['status'],s['conclusion']]for s in j['steps']])]
 art=lambda a:[a['id'],a['name'],a['size_in_bytes'],a['digest'],a['workflow_run']]
 canon=lambda x:SHA(json.dumps(x,sort_keys=True,separators=(',',':')).encode())
 need(canon(sorted(map(norm,js)))=='4097ad66727a087e67e328b9d840c4182559a94230677bdae03c638fbdff1a1f','exact all historical job IDs/status/steps/source run')
 need(canon(sorted(map(art,ar)))=='adb459f84f33bd91451ccadf16e031484b981bee47d06e0da58ee0471363c56f','exact all prior official artifact IDs/name/size/digests/native source run')
 raw=(root/'strict.zip').read_bytes();need((len(raw),SHA(raw))==(2477610,'b1d16607adeae74893c874bd9309019da50d78895cee892c2a59207b392c292c'),'immutable exact first actual strict-union ZIP')
 with zipfile.ZipFile(io.BytesIO(raw))as z:
  names=z.namelist();need(len(names)==len(set(names))==34 and z.testzip()is None and all(not x.startswith('/')and '..' not in x.split('/') for x in names),'all 34 exact historic core archive CRC entries')
  get=z.read;need(get('union.json')==b'','first strict aggregate explicitly failed; zero union bytes are not a pass')
  internal=json.loads(get('jobs.json'))['jobs'];need(len(internal)==14 and {q['id'] for q in internal}=={q['id'] for q in js} and all(q['head_sha']==head and q['head_branch']==PRIOR_HLT_BRANCH and q['run_attempt']==1 and q['run_id']==rid for q in internal),'exact same historical running aggregate job identity')
  mid={q['name']:q for q in internal};need(mid['strict-union']['id']==164429213178 and mid['strict-union']['status']=='in_progress'and mid['strict-union']['conclusion']is None and all(q['status']=='completed' and q['conclusion']=='success'for n,q in mid.items()if n!='strict-union'),'historic capture 13 GREEN while strict still running at archive capture; later exact terminal official RED remains')
  lineage=json.loads(get('lineage.json'));need(lineage['base']==BASE and lineage['baseTree']==BASE_TREE and lineage['previousSourceCommit']=='c8f3c446f5e1c94f9157ebc2f04cb2cb9840f901' and lineage['previousSourceTree']=='852c6d182d400b6b62b89e3ed6d34dcca0a8ca2a' and lineage['sourceCommit']=='1d2c56e960c54726217a35e93b740ba7c5c3c195' and lineage['sourceTree']=='080e28a371cd4c4fa9c45088b5f7320075ecaabf' and lineage['qa']==head and lineage['qaTree']=='3bcbb4361ea3ea37a3edd44b33f38854a0b1e125','exact first run source and QA ancestry')
  old=json.loads(get('graph.json'));need(old==json.loads(get('compiled/route-graph.json')),'exact old independently rebuilt graph')
  oldpins=json.loads(get('source-pins.json'));newpins=read(current/'source-pins.json');delta={p['path'] for p,q in zip(oldpins,newpins)if p!=q}
  need(len(oldpins)==len(newpins)==73 and all(p['path']==q['path']and p['mainGit']==q['mainGit']for p,q in zip(oldpins,newpins)) and delta=={'docs/equipment-development/08-09-source-review.md','src/pages/simulations/equipment/08-09/review.astro','tests/equipment-08-09-review.test.mjs'},'exact independent three source-only cursor paths')
  need(get('expected24.json')==(current/'expected24.json').read_bytes() and get('scan.json')==(current/'scan.json').read_bytes(),'exact prior independently computed geometry, data and source-site coordinates unchanged')
  hlt_publication_inverse(old,get,current)
 return PRIOR_MARK



TERMINAL_ARRAYS=('modals','fileReads','events','writes','frames','interventions','blobs','nativeHits','leaseEvents','bindEvents','captureCalls','captureObservations','nativeBlobResponses','nativeBitmaps')
TERMINAL_BUDGET={'checkpoint':120,'body':120,'native':300,'serialize':120,'cleanup':60}
TERMINAL_MAX=720
def terminal_compact(x):return json.dumps(x,ensure_ascii=True,separators=(',',':'),allow_nan=False)
def sealed_native_rows(ev,t):
 # These are actual globally generated owning runtime oids, not reference
 # ordinals such as renderOrdinal, armOrdinal, eventOrdinal or downOrdinal.
 boot=ev['bootstrap'];token=ev['documentToken'];cut=t['ordinal'];clock=t['time']
 need(t['documentToken']==boot['documentToken']==token and type(boot['ordinal'])is int and boot['ordinal']==1 and type(cut)is int and cut>1 and type(clock)in(int,float)and math.isfinite(clock)and type(boot['time'])in(int,float)and math.isfinite(boot['time'])and 0<=boot['time']<=clock,'exact current sealed native bootstrap and terminal cutoff')
 rows=[]
 def add(q,label,okey='ordinal',tkey='time'):
  o=q[okey];when=q[tkey]if tkey else None
  need(q.get('documentToken',token)==token and type(o)is int and 1<o<cut and (tkey is None or type(when)in(int,float)and math.isfinite(when)and boot['time']<=when<=clock),'actual own native '+label+' strictly precedes exact terminal seal')
  rows.append((o,when,label))
 for family in ('modals','fileReads','events','writes','frames','interventions','blobs','nativeHits','leaseEvents','bindEvents','captureCalls','nativeBlobResponses','nativeBitmaps'):
  for q in ev[family]:
   add(q,family)
   if family in ('nativeBlobResponses','nativeBitmaps'):
    v=q['result'];need(q['ordinal']<v['ordinal'] and q['time']<=v['time'],'actual original native bitmap completion follows invocation');add(v,family+' result')
   if family=='events'and 'pointerCapture'in q:add(q['pointerCapture'],'event owned pointer capture')
   if family=='modals'and 'afterOrdinal'in q:
    need(q['ordinal']<q['afterOrdinal'],'native modal completion follows invocation');add(q,'modal after','afterOrdinal',None)
   if family=='fileReads'and 'resolvedOrdinal'in q:
    need(q['ordinal']<q['resolvedOrdinal']and q['time']<=q['resolvedTime'],'native file resolution follows actual invocation');add(q,'file resolved','resolvedOrdinal','resolvedTime')
   if family=='blobs':
    for v in q.get('revocations',[]):
     need(q['ordinal']<v['ordinal']and q['time']<=v['time'],'actual Blob revoke follows creator');add(v,'Blob revoke')
   if family=='interventions':
    for k in ('captureBefore','captureAfter'):
     if k in q:add(q[k],'intervention '+k)
    if 'afterTime'in q:need(type(q['afterTime'])in(int,float)and math.isfinite(q['afterTime'])and q['time']<=q['afterTime']<=clock,'native intervention completion before seal')
   if family=='captureCalls':
    for k in ('before','after'):add(q[k],'capture call '+k)
   if family in ('writes','interventions')and 'startTime'in q:need(type(q['startTime'])in(int,float)and math.isfinite(q['startTime'])and boot['time']<=q['startTime']<=q['time'],'native write invocation before own completion and terminal')
 for q in ev['captureObservations']:add(q['state'],'post-task native capture state')
 # Out-of-band pagehide/console receipts remain external, never inserted in
 # the sealed native owned ledger. Modal after oids have no native time.
 need(len({o for o,_,_ in rows})==len(rows),'unique current source owned sealed ordinals, including all nested generated observations')
 timed=sorted((o,when)for o,when,_ in rows if when is not None)
 need(all(a[1]<=b[1]for a,b in zip(timed,timed[1:])),'globally monotonic own sealed native performance clock by source-generated ordinal')
 return rows
def sealed_external_rows(ev,t,rows,own=None):
 token=ev['documentToken'];boot=ev['bootstrap'];cut=t['ordinal'];clock=t['time'];own=sealed_native_rows(ev,t)if own is None else own
 ords=[q['ordinal']for q in rows];need(sum(q==t for q in rows)==1 and all(q['documentToken']==token and type(q['ordinal'])is int and 1<q['ordinal']<=cut and (q['ordinal']!=cut or q==t) and type(q['time'])in(int,float)and math.isfinite(q['time'])and boot['time']<=q['time']<=clock for q in rows)and len(ords)==len(set(ords))and not set(ords).intersection(o for o,_,_ in own),'exact unique terminal source snapshot and all current external snapshot/geometry strictly earlier, no owned native oid alias')
 timed=sorted([(o,when)for o,when,_ in own if when is not None]+[(q['ordinal'],q['time'])for q in rows])
 need(all(a[1]<=b[1]for a,b in zip(timed,timed[1:])),'globally monotonic source native and external observation clock')
 return True
def sealed_native_stats(ev,t):
 graphics=t['graphics'];stats=ev['stats'];keys={'clears','draws','lossCalls','restoreCalls','frame','badDraws','operations'}
 need(type(graphics)is dict and set(graphics)=={DOC,DESK}and type(stats)is dict and set(stats)=={k for k,v in graphics.items()if v['context']is not None},'exact current native renderer/context summary roster, peer legally empty')
 contexts=[]
 for id,g in graphics.items():
  if g['context'] is None:
   need(not keys.intersection(g),'no counters from nonexistent native renderer context');continue
  ctx=g['context'];contexts.append(ctx);v=stats[id]
  need(type(ctx)is int and ctx>0 and type(v)is dict and set(v)==keys and all(type(v[k])is int and v[k]>=0 and type(g[k])is int and g[k]==v[k]for k in keys),'exact typed sealed native counters identical terminal graphics')
  ff=[q for q in ev['frames']if q['id']==id]
  need(all(q['context']==ctx and q['kind']in('clear','draw')for q in ff),'exact current source default framebuffer operation owner')
  clears=sum(q['kind']=='clear'for q in ff);draws=sum(q['kind']=='draw'for q in ff);bad=sum(q['kind']=='draw'and q['valid']is not True for q in ff)
  iv=[q for q in ev['interventions']if q['kind']=='nativeGL'and q['id']==id]
  need(all(q['context']==ctx and q['action']in('lose','restore')for q in iv),'exact native GL intervention context and typed operation')
  need((v['clears'],v['draws'],v['frame'],v['badDraws'],v['lossCalls'],v['restoreCalls'])==(clears,draws,clears,bad,sum(q['action']=='lose'for q in iv),sum(q['action']=='restore'for q in iv)) and v['operations']>=clears+draws,'exact independently counted default clear/draw/frame and native loss/restore operations; total includes nondefault framebuffer operations')
 need(len(contexts)==len(set(contexts)) and all(q['id']in stats for q in ev['frames'])and all(q['id']in stats for q in ev['interventions']if q['kind']=='nativeGL'),'no foreign or unowned current renderer/counter operation')
 return True
def sealed_loader_phase(p,d,phases,process,hard):
 # The producer used the current cached root before actual body collection.
 # Same monotonic OS clock as actual CDP Page/Runtime callback observations.
 f=d['frame'];term=d['terminal'];events=p['frameEvents'];ctx=term['executionContext'];need(type(ctx)is int and ctx>0 and term['frame']==f['id']and term['loader']==f['loaderId']and term['url']==f['url'],'exact source terminal frame and default execution context')
 commits=[q for q in events if q['kind']=='Page.frameNavigated'and 'parentId'not in q['params']['frame'] and all(q['params']['frame'].get(k)==f[k]for k in ('id','loaderId','url'))]
 contexts=[q for q in events if q['kind']=='Runtime.executionContextCreated'and q['params']['context']['id']==ctx and q['params']['context'].get('origin')==p['origin']and q['params']['context'].get('auxData',{}).get('isDefault')is True and q['params']['context']['auxData'].get('type')=='default' and q['params']['context']['auxData'].get('frameId')==f['id']]
 need(len(commits)==len(contexts)==1,'unique actual current committed source root and default context before retention')
 c,x=commits[0],contexts[0];start=phases[0]['startNs'];end=phases[1]['endNs']
 need(all(type(q['ordinal'])is int and type(q['observedNs'])is int for q in (c,x))and c['ordinal']<x['ordinal'] and process<=c['observedNs']<x['observedNs']<start<=end<=hard,'actual body/native terminal phase after current loader commit and default context observed on same monotonic clock')
 later=[]
 for q in events:
  if q['ordinal']<=x['ordinal']:continue
  k,v=q['kind'],q['params']
  if (k=='Page.frameStartedLoading'and v['frameId']==f['id'])or(k=='Page.frameDetached'and v['frameId']==f['id'])or(k=='Page.frameNavigated'and 'parentId'not in v['frame'])or(k=='Runtime.executionContextDestroyed'and v['executionContextId']==ctx)or k=='Runtime.executionContextsCleared':later.append(q)
 need(all(type(q['observedNs'])is int and end<q['observedNs']for q in later),'actual intermediate source collection completes before next root navigation/loader or context retirement')
 return True

def terminal_retention(j,transport,snapshots,wire_load,wire_paths):
 need(type(j)is dict and set(j)=={'processStartNs','hardDeadlineNs','terminalStartNs','phases','documents','bodies','finalized'}and j['finalized']is True,'exact completed terminal evidence journal')
 process,hard,terminal=(j[k]for k in ('processStartNs','hardDeadlineNs','terminalStartNs'))
 need(all(type(x)is int for x in (process,hard,terminal))and 0<process<=terminal<hard and hard==process+43*60*1_000_000_000,'actual bounded monotonic process and terminal deadlines')
 phases=j['phases'];need(type(phases)is list and len(phases)>=5 and [p['id']for p in phases]==list(range(len(phases))),'exact contiguous terminal phase IDs')
 previous=process;byDoc={};checkpoint=serialized=cleaned=None;nativeOrder=[]
 for q in phases:
  need(set(q)=={'id','kind','page','loader','startNs','deadlineNs','endNs','status'}and q['status']=='done'and q['kind']in TERMINAL_BUDGET and all(type(q[k])is int for k in ('id','startNs','deadlineNs','endNs')),'exact completed terminal stage')
  start,deadline,end=(q[k]for k in ('startNs','deadlineNs','endNs'));need(previous<=start<=end<=deadline and start<deadline,'bounded non-overlapping exact phase clocks');previous=end
  kind=q['kind'];expected=min(start+TERMINAL_BUDGET[kind]*1_000_000_000,hard)
  if start>=terminal:expected=min(expected,terminal+TERMINAL_MAX*1_000_000_000)
  need(deadline==expected and not(start<terminal<end),'exact fixed stage budgets, no unbounded extension')
  if kind in ('body','native'):
   need(type(q['page'])is int and q['page']>=0 and type(q['loader'])is str and bool(q['loader']) and serialized is None,'exact current source document stage')
   key=(q['page'],q['loader']);seen=byDoc.setdefault(key,[])
   need([p['kind']for p in seen]==([]if kind=='body'else['body']) and (kind!='native'or seen[0]['id']==q['id']-1),'one sequential body then native seal phase per document');seen.append(q)
   if kind=='native':nativeOrder.append(key)
  else:
   need(q['page']is None and q['loader']is None and start>=terminal,'exact global terminal phase after cutoff')
   if kind=='checkpoint':need(checkpoint is None and serialized is None and cleaned is None,'one initial pending checkpoint');checkpoint=q
   elif kind=='serialize':need(checkpoint is not None and serialized is None and cleaned is None,'one final complete serialization');serialized=q
   else:need(serialized is not None and cleaned is None and q['id']==len(phases)-1,'one successful browser/driver/server cleanup');cleaned=q
 need(checkpoint is not None and serialized is not None and cleaned is not None and cleaned['id']==serialized['id']+1 and all(len(rows)==2 for rows in byDoc.values())and all(p['id']<checkpoint['id'] if p['startNs']<terminal else checkpoint['id']<p['id']<serialized['id'] for rows in byDoc.values()for p in rows),'complete intermediate/final native source and global terminal phase order')
 docs={(p['id'],d['frame']['loaderId']):(p,d)for p in transport for d in p['documents']};need(len(docs)==sum(len(p['documents'])for p in transport)and set(docs)==set(byDoc)==set(nativeOrder),'exact all native source/peer documents and completed phase roster')
 bodies=j['bodies'];need(type(bodies)is list and [(x['page'],x['loader'])for x in bodies]==nativeOrder,'exact native current document body collection roster')
 for key,br in zip(nativeOrder,bodies):
  p,d=docs[key];ids=d['ids'];need(len(ids)==len(set(ids))and set(br)=={'page','frame','loader','phase','ids','bodies','serverBodies','complete'}and br['frame']==d['frame']['id']and br['phase']==byDoc[key][0]['id']and br['complete']is True and br['ids']==ids and set(br['bodies'])==set(br['serverBodies'])==set(ids)and br['bodies']=={i:p['bodies'][i]for i in ids}and br['serverBodies']=={i:p['serverBodies'][i]for i in ids}and all('error'not in v for v in br['bodies'].values()),'complete source native body checkpoint exactly matches actual final current document transport')
 receipts=j['documents'];need(type(receipts)is list and [(x['page'],x['loader'])for x in receipts]==nativeOrder,'exact source document seals in native collection order')
 used=set()
 for i,k in enumerate(nativeOrder):
  row=receipts[i];p,d=docs[k];ev=d['evidence'];t=d['terminal'];phase=byDoc[k][1];need(set(row)=={'page','frame','loader','phase','terminal','before','after','chunks'}and row['frame']==d['frame']['id']and row['phase']==phase['id']and row['terminal']==t['name']and snapshots.get(t['name'])==t and row['before']==row['after'],'same exact current source terminal snapshot and unchanged native seal')
  s=row['before'];need(type(s)is dict and set(s)=={'documentToken','url','ordinal','timeOrigin','raw','rawUnits','writes','lease','lengths','scalars'}and all(type(s[x])is type(t[x])and s[x]==t[x]for x in ('documentToken','url','ordinal','timeOrigin','raw','rawUnits','writes','lease'))and s['documentToken']==ev['documentToken']and s['url']==d['frame']['url']and s['rawUnits']==units(s['raw']),'exact source seal equals terminal native snapshot')
  needed={'documentToken','timeOrigin','bootstrap','initialTime','seedApplied','initialRaw','initialUnits','stats','refs'}
  need(set(s['scalars'])==needed and set(ev)==needed|set(TERMINAL_ARRAYS)and terminal_compact(s['scalars'])==terminal_compact({x:ev[x]for x in s['scalars']})and set(s['lengths'])==set(TERMINAL_ARRAYS)and all(type(s['lengths'][x])is int and type(ev[x])is list and s['lengths'][x]==len(ev[x])for x in TERMINAL_ARRAYS)and s['lengths']['writes']==s['writes'],'complete sealed native scalar and array roster')
  sealed_loader_phase(p,d,byDoc[k],process,hard);own=sealed_native_rows(ev,t);sealed_native_stats(ev,t);sealed_external_rows(ev,t,[v for v in snapshots.values()if v['documentToken']==ev['documentToken']],own)
  chunks=row['chunks'];need(type(chunks)is list,'native wire chunk list');cursor=0;last=phase['startNs']
  for family in TERMINAL_ARRAYS:
   start=0
   while start<s['lengths'][family]:
    need(cursor<len(chunks),'no missing native source chunk');c=chunks[cursor];cursor+=1
    need(set(c)=={'family','start','end','documentToken','ordinal','bytes','sha256','nativeSha256','file','beginNs','endNs'}and c['family']==family and type(c['start'])is int and c['start']==start and type(c['end'])is int and start<c['end']<=min(start+512,s['lengths'][family])and c['documentToken']==s['documentToken']and type(c['ordinal'])is int and c['ordinal']==s['ordinal'],'ordered current native source family and exact contiguous bounded rows')
    name='terminal-chunks/'+str(i)+'-'+family+'-'+str(start)+'.json'
    need(c['file']==name and name not in used and type(c['beginNs'])is int and type(c['endNs'])is int and last<=c['beginNs']<=c['endNs']<=phase['endNs'],'exact unique native chunk path and clock within phase');last=c['endNs'];used.add(name)
    wire=wire_load(name);need(type(wire)is bytes and type(c['bytes'])is int and 0<c['bytes']<=2097152 and len(wire)==c['bytes']and SHA(wire)==c['sha256']==c['nativeSha256'],'exact actual retained native wire bytes and independently native-computed chunk digest')
    part=json.loads(wire,object_pairs_hook=unique_pairs,parse_constant=lambda x:(_ for _ in ()).throw(ValueError('nonfinite native terminal JSON')))
    need(type(part)is list and len(part)==c['end']-start and terminal_compact(part)==terminal_compact(ev[family][start:c['end']]),'exact type-preserving reconstruction of every native source row')
    start=c['end']
  need(cursor==len(chunks),'no extra/unowned terminal chunks')
 need(used==wire_paths,'complete native wire file roster without extra/partial files')
 return True

PRIOR2_HLT_RUN=53102809752
PRIOR2_HLT_HEAD='33f6acda45cc0958314514ae6e5b1f776d617e5d'
PRIOR2_HLT_TREE='d4dcac96f3ac18b832aaf0f138aa3a68a29526be'
PRIOR2_HLT_BRANCH='equipment/qa-08-09-hlt160-second-c66b3a'
PRIOR2_HLT_MARK={'prior':'exact failed native second history','run':PRIOR2_HLT_RUN,'head':PRIOR2_HLT_HEAD}
PRIOR2_TIMEOUT_PIN={'bytes':64456412,'sha256':'4e1f67c1d08821017a82963a2f0d2de96a1ceb29385fe2cb8c3519efff4fe2b5'}
PRIOR2_TIMEOUT_MEMBERS={
 'browser/status.json':(213,'5d96fb0afb073d4f17354dae09e894f812c0b10fd6a4305d3a448fab6621cac4'),
 'browser/terminal-timeout.json':(132,'7ff1e80b7d3c18b14ab5f5cb7c992f09a291a3967dd694364eca59fcb361ada5'),
 'browser/transport.json':(13511224,'16822d76ed8b2c277961bca290448f7fb05adcd9afcadf75574f5080df519cf5'),
 'browser/snapshots.json':(2097424,'d702b59ba1d033ba01613a4d76c5fcc34c4eb780de2812eab60d9daa61a9373c'),
 'browser/geometry.json':(443311144,'c24b60746803739be73435741e9d055a48658f1bc76dbf6e141f4da36fc083ca'),
}
def prior2_lineage(old,new):
 need(old['qa']==PRIOR2_HLT_HEAD and old['qaTree']==PRIOR2_HLT_TREE and set(old)==set(new) and all(old[k]==new[k]for k in old if k not in ('qa','qaTree')),'exact historical second QA/source V4 lineage unchanged approved parent')
 return True

def prior2_source_compare(z,current):
 current=pathlib.Path(current)
 for n in ('source-pins.json','expected24.json','graph.json','built-index.json','scan.json'):
  need(z.read(n)==(current/n).read_bytes(),'exact same source V4 old/fresh raw '+n)
 prior2_lineage(json.loads(z.read('lineage.json')),read(current/'lineage.json'))
 manifest=json.loads(z.read('compiled/raw-manifest.json'));need(z.read('compiled/raw-manifest.json')==(current/'compiled/raw-manifest.json').read_bytes(),'exact prior2 current source emitted raw roster')
 # Source V4, CSS, original geometry and all compiled byte identities are unchanged;
 # new QA runtime wire hash is uniquely different and validated independently.
 for a in manifest:
  n='compiled/'+a['raw'];need(z.read(n)==(current/n).read_bytes(),'exact same source V4 emitted bytes '+n)
 for n in ('compiled/manifest.json','compiled/candidate-manifest.json','compiled/candidate-ast.json','compiled/route-graph.json','compiled/retention-status.json'):
  need(z.read(n)==(current/n).read_bytes(),'exact source V4 compiled evidence '+n)
 old=json.loads(z.read('minifier-fixture.json'));new=read(current/'minifier-fixture.json')
 need(set(old)==set(new)and all(old[k]==new[k]for k in old if k!='runtimeWrapperSha')and old['runtimeWrapperSha']=='d4621a4776d2cd27f21dc295cb0ef4b4a6ee87bdaf9036fbccb008318938c4e0' and old['runtimeWrapperSha']!=new['runtimeWrapperSha']and re.fullmatch(r'[0-9a-f]{64}',new['runtimeWrapperSha']),'exact prior V4 minifier with isolated native terminal runtime wrapper successor')

def prior2_timeout(path,current):
 need(file_digest(path)==PRIOR2_TIMEOUT_PIN,'exact immutable second narrow768 failed native capture ZIP')
 with zipfile.ZipFile(path)as z:
  names=z.namelist();need(len(names)==len(set(names))==241 and z.testzip()is None and all(not n.startswith('/')and '..'not in n.split('/')for n in names),'all 241 historical narrow768 exact CRC and safe files')
  for n,(size,dig) in PRIOR2_TIMEOUT_MEMBERS.items():
   with z.open(n)as f:need(stream_digest(f)=={'bytes':size,'sha256':dig},'exact failed historical partial artifact member '+n)
  status=json.loads(z.read('browser/status.json'));timeout=json.loads(z.read('browser/terminal-timeout.json'))
  need(status=={'case':'narrow_768','revision':PRIOR2_HLT_HEAD,'error':'Native terminal evidence/browser cleanup exceeded bounded deadline; partial evidence retained','pageerrors':[]}and timeout=={'case':'narrow_768','revision':PRIOR2_HLT_HEAD,'forcedExit':True,'deadlineSeconds':90},'exact old terminal failure, no retroactive success')
  prior2_source_compare(z,current)
 return PRIOR2_TIMEOUT_PIN


PRIOR2_JOBS_SHA='e2bd39ae0825ce918f2edfd4df3a94b6bd2d191149ea91ac1114d6445f699870'
PRIOR2_ARTIFACTS_SHA='4211bcf1c5b6972ac89529cb80f3b2fdb9169c009280c1aca5e069a096244fcc'
PRIOR2_STRICT_PIN={'bytes':4779026,'sha256':'addcbbdf5413a3471d3dffe26ad567b6922b65a59c1f492269eae73413ef25bb'}
PRIOR2_STRICT_CRC=40
PRIOR2_STRICT_JOB=164442510146
def prior2_history(root,current):
 root=pathlib.Path(root);current=pathlib.Path(current)
 need({q.name for q in root.iterdir()}=={'run.json','jobs.json','artifacts.json','strict.zip'},'exact second immutable historical root')
 run=read(root/'run.json');jobs=read(root/'jobs.json');arts=read(root/'artifacts.json')
 rid,head=PRIOR2_HLT_RUN,PRIOR2_HLT_HEAD
 need((run['id'],run['head_sha'],run['head_branch'],run['event'],run['run_attempt'],run['status'],run['conclusion'])==(rid,head,PRIOR2_HLT_BRANCH,'push',1,'completed','failure'),'exact second natural official HLT RED retained permanently')
 js=jobs['jobs'];ar=arts['artifacts']
 need(jobs['total_count']==len(js)==arts['total_count']==len(ar)==14 and len({j['id']for j in js})==14 and len({a['id']for a in ar})==14,'exact second historical 14 jobs and artifacts')
 need(all(j['run_id']==rid and j['head_sha']==head and j['head_branch']==PRIOR2_HLT_BRANCH and j['run_attempt']==1 and j['status']=='completed'and j['conclusion']==('failure'if j['name']in ('strict-union','capture (narrow_768)')else'success')for j in js)and {j['name']for j in js}=={'strict-union',*['capture ('+c+')'for c in CASES]},'exact second source-bound twelve GREEN captures/narrow768 RED and strict RED')
 norm=lambda j:[j['id'],j['name'],j['status'],j['conclusion'],j['run_id'],sorted([[s['number'],s['name'],s['status'],s['conclusion']]for s in j['steps']])]
 art=lambda a:[a['id'],a['name'],a['size_in_bytes'],a['digest'],a['workflow_run']]
 canon=lambda x:SHA(json.dumps(x,sort_keys=True,separators=(',',':')).encode())
 need(canon(sorted(map(norm,js)))==PRIOR2_JOBS_SHA,'exact all second terminal official job identities and step results')
 need(canon(sorted(map(art,ar)))==PRIOR2_ARTIFACTS_SHA,'exact all second historical artifact identities, sizes and native source run')
 need(file_digest(root/'strict.zip')==PRIOR2_STRICT_PIN,'exact immutable second actual strict-union ZIP')
 with zipfile.ZipFile(root/'strict.zip')as z:
  names=z.namelist();need(len(names)==len(set(names))==PRIOR2_STRICT_CRC and z.testzip()is None and all(not n.startswith('/')and '..'not in n.split('/')for n in names),'exact all second historical strict ZIP CRC entries')
  need(z.read('union.json')==b'','second strict aggregate empty failure evidence, never a pass')
  internal=json.loads(z.read('jobs.json'))['jobs'];need(len(internal)==14 and {q['id']for q in internal}=={q['id']for q in js}and all(q['head_sha']==head and q['head_branch']==PRIOR2_HLT_BRANCH and q['run_attempt']==1 and q['run_id']==rid for q in internal),'exact second frozen internal native job identity')
  by={q['name']:q for q in internal};need(by['strict-union']['id']==PRIOR2_STRICT_JOB and by['strict-union']['status']=='in_progress'and by['strict-union']['conclusion']is None and all(q['status']=='completed'and q['conclusion']==('failure'if n=='capture (narrow_768)'else'success')for n,q in by.items()if n!='strict-union'),'exact internal aggregate-time twelve capture green, narrow768 red; union itself then active, final official red independently pinned')
  need(json.loads(z.read('prior-verified.json'))==PRIOR_MARK,'exact historical first failed native marker retained by second')
  with z.open('prior/strict.zip')as f:need(stream_digest(f)=={'bytes':2477610,'sha256':'b1d16607adeae74893c874bd9309019da50d78895cee892c2a59207b392c292c'},'second native archive retained exact immutable first strict failure')
  prior2_source_compare(z,current)
 return PRIOR2_HLT_MARK


def verify(root,case,revision,independent):
 need(prior_history(root/'prior',root)==read(root/'prior-verified.json')==read(independent/'prior-verified.json')==PRIOR_MARK,'exact first failed native historical receipt on every source capture')
 need(prior2_history(root/'prior2',root)==read(root/'prior2-verified.json')==read(independent/'prior2-verified.json')==PRIOR2_HLT_MARK,'exact second failed native historical receipt on every source capture')
 b=root/'browser';need(not any((b/x).exists()for x in ('failure-cleanup.json','pause-timeout.json','terminal-timeout.json')),'failed or timeout native partial evidence cannot assert successful aggregate');status=read(b/'status.json');need(status=={'case':case,'revision':revision,'error':None,'pageerrors':[]},'official native case producer status')
 need(read(root/'browser-selftest.json')==read(independent/'browser-selftest.json')=={'positive':58,'negative':50},'exact independently reproduced bounded native terminal browser prerequisite')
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
 lineage=read(root/'lineage.json');need(lineage==read(independent/'lineage.json')and lineage['base']==BASE and lineage['baseTree']==BASE_TREE and lineage['previousSourceCommit']==PREVIOUS_SOURCE_COMMIT and lineage['previousSourceTree']==PREVIOUS_SOURCE_TREE and lineage['initialSourceCommit']==INITIAL_SOURCE_COMMIT and lineage['initialSourceTree']==INITIAL_SOURCE_TREE and lineage['sourceTree']==SOURCE_TREE and lineage['qa']==revision and lineage['sourceCommit']==SOURCE_COMMIT,'exact approved V2-to-V3 source and first natural isolated QA lineage')
 natural=read(root/'first-natural-event.json');need(natural=={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':revision,'ref':BRANCH}and natural['created']is True and natural['forced']is False and natural['deleted']is False,'exact first natural branch event')
 for version in ('22','24'):
  tap=(root/('source'+version+'.tap')).read_text();need(re.search(r'^# tests 108$',tap,re.M)and re.search(r'^# pass 108$',tap,re.M)and re.search(r'^# fail 0$',tap,re.M)and re.search(r'^# cancelled 0$',tap,re.M)and re.search(r'^# skipped 0$',tap,re.M),'exact dual source108 TAP')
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
 for page in transport:
  for d in page['documents']:
   sealed_external_rows(d['evidence'],d['terminal'],[q for q in ss+gs if q['documentToken']==d['evidence']['documentToken']])
 terminal_retention(read(b/'terminal-retention.json'),transport,snap,lambda n:(b/n).read_bytes(),{p.relative_to(b).as_posix()for p in (b/'terminal-chunks').rglob('*')if p.is_file()})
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
 elif case=='gl':need(ak=={'gl':3,'partPath':1}and [(q['kind'],q['name'])for q in actions]==[('gl','delayed-documentary'),('gl','ledger-live'),('partPath','documentary-live-held-part-path'),('gl','documentary-live')],'complete actual native GL roster')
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
def stream_digest(f):
 h=hashlib.sha256();n=0
 for v in iter(lambda:f.read(4*1024*1024),b''):h.update(v);n+=len(v)
 return {'bytes':n,'sha256':h.hexdigest()}
def file_digest(p):
 with pathlib.Path(p).open('rb')as f:return stream_digest(f)
def inventory(root):
 d=read(root/'artifact-inventory.json');actual={p.relative_to(root).as_posix():file_digest(p)for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'};need(actual==d['files'],'exact complete retained archive member identity');return d['runner']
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
    for key,erase,mut in [('plan',None,'one-raw'),('plan','dot',None),('plan',None,'foreign-corrected'),('curve',None,'band-outline'),('curve',None,'reference-solid'),('curve',None,'cursor-solid'),('curve','cursor',None),('curve','mean',None),('curve','dot',None)]:
     E=svg_expected(st,'hlt-cmp-'+key);ss=w/320;h=round(300*ss);ctm=[ss,0,0,ss,0,(h-300*ss)/2];im=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg(E,paper,ink,colors,widths,dashes,erase,mut).encode(),output_width=w,output_height=h))).convert('RGB')
     try:source_chart_pixels(im,[0,0,w,h],ctm,E,paper,ink,colors,widths,dashes,filled)
     except AssertionError:n+=1
     else:need(False,'modeled material source chart raster mutation accepted '+str(mut or erase))
 return p,n

def hlt_v4_native_source_fixtures():
 # Historical actual-derived pixel/metric fixtures, never new native source
 # proof. Independently scoped current V4 source gates recapture actual.
 pos=neg=0
 def yes(v):
  nonlocal pos
  need(v,'exact HLT correction fixture positive');pos+=1
 def no(f):
  nonlocal neg
  try:f()
  except (AssertionError,ValueError,TypeError,KeyError,IndexError):neg+=1;return
  need(False,'HLT correction mutation accepted')
 data=json.loads(gzip.decompress(base64.b64decode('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',validate=True)))
 def decode(f):return Image.open(io.BytesIO(base64.b64decode(f['png'],validate=True))).convert('RGB')
 def enc(im):
  z=io.BytesIO();im.save(z,format='PNG');return 'data:image/png;base64,'+base64.b64encode(z.getvalue()).decode()
 for f in data['brackets']:
  im=decode(f);W,H=im.size;paper=tuple(f['paper']);ink=tuple(f['ink']);box=(0,1,W,H-1);char=f['char']
  def check(x):return hlt_full_height_comparison_bracket(x,box,char,'TeX Gyre Schola/400',22,ink,paper)
  yes(check(im))
  variants=[]
  for shift in ((1,0),(-1,0),(0,1),(0,-1)):
   z=Image.new('RGB',im.size,paper);z.paste(im,shift);variants.append(z)
  for y in (0,H-1,H//2):
   z=im.copy();z.paste(paper,(0,y,W,y+1));variants.append(z)
  z=im.copy();z.putpixel((W//2,H//2),(255,0,255));variants.append(z);variants.append(im.transpose(Image.Transpose.FLIP_LEFT_RIGHT))
  for z in variants:no(lambda z=z:check(z))
 for f in data['reference']:
  paper=tuple(f['paper']);grid=tuple(f['grid']);clip=f['clip'];t=f['ctm'];x,y=f['x'],f['y'];im=Image.new('RGB',tuple(f['size']),paper);im.paste(decode(f),(x-1,y-2));e=next(e for e in svg_expected(state(None),'hlt-cmp-curve')if e['paint']=='reference')
  def check(z):return hlt_reference_terminal_subpixel(z,clip,t,e,paper,grid)
  yes(check(im));variants=[]
  for X in (x-1,x):
   z=im.copy();z.paste(paper,(X,y-2,X+1,y+3));variants.append(z)
  z=im.copy();z.putpixel((x,y),(255,0,255));variants.append(z)
  z=im.copy();z.paste(grid,(x,y-2,x+1,y+3));variants.append(z)
  z=im.copy();z.paste(im.crop((x-1,y-2,x+2,y+3)),(x,y-2));variants.append(z)
  z=im.copy();z.paste(im.crop((x-1,y-2,x+2,y+3)),(x-1,y-1));variants.append(z)
  z=im.copy();z.putpixel((x,y+1),paper);variants.append(z)
  for z in variants:no(lambda z=z:check(z))
 for f in data['lcd']:
  im=decode(f);W,H=im.size;theme=f['theme'];paper,ink=paper_ink(theme);x,y=f['x'],f['y'];v=im.getpixel((x,y));label=dict(members=[f['member']],fonts=f['fonts']);bounds=(0,0,W,H)
  def check(z,px=x,py=y,col=v):
   need(hlt_label_lcd_pixel_owned(z,label,bounds,px+.5,py+.5,col,theme),'exact current member LCD fringe')
   return True
  yes(check(im))
  for col in ((255,0,255),paper):
   z=im.copy();z.putpixel((x,y),col);no(lambda z=z,col=col:check(z,col=col))
  z=im.copy();z.paste(paper,(x-1,y-1,x+2,y+2));z.putpixel((x,y),v);no(lambda:check(z))
  no(lambda:check(im,px=x+500))
 # Source-derived actual paired Toe_guard pixels and independently modeled
 # reciprocal oracle replies; original actual full geometry proved separately.
 global nearest
 oldnear=nearest;dark=matte_palette('dark');light=matte_palette('light')
 cam={'asset':'direct','rect':{'width':255}};g={'meshes':[{},dict(name='Toe_guard',owner='0',material='26282b',transparent=False,uuid='fixture')]};hit=dict(mesh=1,primitive=56,uuid='fixture')
 def fake(c,z,x,y):return hit if x<=2.5 else None
 try:
  nearest=fake;im=Image.new('RGB',(5,5),dark);other=Image.new('RGB',(5,5),light);im.putpixel((2,2),(43,46,47));other.putpixel((2,2),(135,134,128));im.putpixel((1,3),(37,44,49));other.putpixel((1,3),(37,44,49))
  def check(a=im,b=other,g0=g,x=2):need(hlt_toe_guard_silhouette(a,b,[0,0,5,5],cam,g0,hit,x,2,'dark','light'),'exact modeled reciprocal source silhouette');return True
  yes(check())
  for col in ((255,0,255),dark,(20,20,20)):
   z=im.copy();z.putpixel((2,2),col);no(lambda z=z:check(a=z))
  z=other.copy();z.putpixel((2,2),light);no(lambda:check(b=z))
  z=im.copy();z.putpixel((1,3),dark);no(lambda:check(a=z))
  z=other.copy();z.putpixel((3,2),(255,0,255));no(lambda:check(b=z))
  gg=copy.deepcopy(g);gg['meshes'][1]['material']='ff00ff';no(lambda:check(g0=gg));no(lambda:check(x=3))
 finally:nearest=oldnear
 # Native exact current source static parser independently challenges a
 # finite synthetic current HTML markup owner (no actual V4 CID claim).
 token='data-astro-cid-abcd1234';id='hlt-cmp-plan';tags=['rect','text','path','text','text','text','text','g','text','text','text','text','text','text']
 raw=('<svg id="'+id+'" '+token+'>'+''.join('<'+tag+' '+token+'></'+tag+'>'for tag in tags)+'</svg>').encode()
 t,scope=hlt_chart_scope_from_html(raw,id);yes(t==token and scope=={(i,)for i in range(14)})
 for z in (raw.replace(token.encode(),b'data-astro-cid-foreign',1),raw.replace(b'<rect '+token.encode(),b'<rect',1),raw.replace(b'<g '+token.encode()+b'></g>',b'<g '+token.encode()+b'><rect '+token.encode()+b'></rect></g>',1),raw.replace(b'</svg>',b'<text '+token.encode()+b'></text></svg>',1)):no(lambda z=z:hlt_chart_scope_from_html(z,id))
 static=dict(path=[0],tag='rect',attrs={'x':0});dynamic=dict(path=[7,0],tag='rect',attrs={'x':0})
 yes(hlt_native_chart_attrs({'attrs':{'x':'0',token:''}},static,t,scope));yes(hlt_native_chart_attrs({'attrs':{'x':'0'}},dynamic,t,scope))
 no(lambda:hlt_native_chart_attrs({'attrs':{'x':'0',token:''}},dynamic,t,scope));no(lambda:hlt_native_chart_attrs({'attrs':{'x':'0'}},static,t,scope));no(lambda:hlt_native_chart_attrs({'attrs':{'x':'0',token:'foreign'}},static,t,scope))
 for x,y,s in ((32.5,184.96875,2.1),(25,260.8125,1.0734375),(25,302.734375,.796875),(25,269.28125,1.015625)):
  yes(hlt_chart_raster_ctm([s,0,0,s,x,y])==[s,0,0,s,math.floor(x+.5),math.floor(y+.5)])
 no(lambda:hlt_chart_raster_ctm([1,.01,0,1,0,0]))
 # All five exact retained historical native LOW texture/metric receipts.
 raw=gzip.decompress(base64.b64decode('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',validate=True));need(SHA(raw)=='e2a77eb1824c68efd55171adf064b47b64fd2bf010fd619deaaef564930f78fa','exact immutable independent fixture content')
 for f in json.loads(raw):
  t=f['texture'];im=texture_pixels(t,f['uuid'],f['expected']);yes(im.size==(410,145) and SHA(base64.b64decode(t['png'].split(',',1)[1],validate=True))==f['pngSha256']);paper=(238,227,206);ink=(40,38,32)
  variants=[]
  z=im.copy();a=z.getpixel((164,10));z.paste(paper,(105,10,230,11));z.putpixel((164,10),a);variants.append(z)
  z=im.copy();z.paste(paper,(105,11,230,12));variants.append(z)
  z=im.copy();z.putpixel((164,10),(255,0,255));variants.append(z)
  z=im.copy();region=z.crop((150,10,180,11));z.paste(paper,(105,10,230,11));z.paste(region,(158,10));variants.append(z)
  z=im.copy();z.putpixel((164,10),ink);variants.append(z)
  z=im.copy();z.putpixel((164,9),im.getpixel((164,10)));variants.append(z)
  for z in variants:
   altered=copy.deepcopy(t);altered['png']=enc(z);no(lambda altered=altered:texture_pixels(altered,f['uuid'],f['expected']))
 return pos,neg

def terminal_retention_fixture():
 p=n=0
 def yes(v):nonlocal p;need(v,'modeled terminal retention positive');p+=1
 def no(f):
  nonlocal n
  try:f()
  except (AssertionError,KeyError,ValueError,TypeError,IndexError):n+=1;return
  raise AssertionError('modeled altered terminal evidence accepted')
 base=1_000_000_000;terminal=base+100;hard=base+43*60*1_000_000_000
 rows=[]
 for i,(kind,page,loader)in enumerate((('checkpoint',None,None),('body',0,'L'),('native',0,'L'),('serialize',None,None),('cleanup',None,None))):
  start=terminal+i*100;rows.append(dict(id=i,kind=kind,page=page,loader=loader,startNs=start,deadlineNs=min(start+TERMINAL_BUDGET[kind]*1_000_000_000,hard,terminal+TERMINAL_MAX*1_000_000_000),endNs=start+90,status='done'))
 url='http://127.0.0.1:8123'+ROOT;raw='x\x00\ud800\n';t=dict(name='terminal',documentToken='D',url=url,ordinal=3000,time=4.,timeOrigin=100.,raw=raw,rawUnits=units(raw),writes=1,lease=1,frame='F',loader='L',executionContext=3)
 stats=dict(clears=257,draws=257,lossCalls=0,restoreCalls=0,frame=257,badDraws=0,operations=514);t['graphics']={DOC:dict(stats,context=1),DESK:dict(context=None)};scalars=dict(documentToken='D',timeOrigin=100.,bootstrap=dict(documentToken='D',ordinal=1,time=.001),initialTime=0,seedApplied=True,initialRaw=raw,initialUnits=units(raw),stats={DOC:stats},refs=['documentary'])
 ev={**scalars,**{k:[]for k in TERMINAL_ARRAYS}};ev['writes']=[{'raw':raw,'ordinal':3,'startTime':.002,'time':.003}];ev['events']=[{'raw':raw,'ordinal':i+4,'time':(i+4)/1000}for i in range(519)];ev['frames']=[{'v':.12,'ordinal':1000+i,'time':(1000+i)/1000,'id':DOC,'context':1,'kind':'clear'if i%2==0 else'draw','valid':True}for i in range(514)]
 seal={**{k:t[k]for k in ('documentToken','url','ordinal','timeOrigin','raw','rawUnits','writes','lease')},'lengths':{k:len(ev[k])for k in TERMINAL_ARRAYS},'scalars':scalars}
 receipts=[];wires={};clock=rows[2]['startNs']
 for family in TERMINAL_ARRAYS:
  for start in range(0,len(ev[family]),512):
   end=min(start+512,len(ev[family]));wire=terminal_compact(ev[family][start:end]).encode();name='terminal-chunks/0-'+family+'-'+str(start)+'.json';wires[name]=wire
   receipts.append(dict(family=family,start=start,end=end,documentToken='D',ordinal=3000,bytes=len(wire),sha256=SHA(wire),nativeSha256=SHA(wire),file=name,beginNs=clock,endNs=clock+1));clock+=2
 doc=dict(frame=dict(id='F',loaderId='L',url=url),terminal=t,evidence=ev,ids=['request']);frameEvents=[dict(ordinal=1,kind='Page.frameNavigated',observedNs=base+10,params=dict(frame=doc['frame'])),dict(ordinal=2,kind='Runtime.executionContextCreated',observedNs=base+20,params=dict(context=dict(id=3,origin='http://127.0.0.1:8123',auxData=dict(isDefault=True,type='default',frameId='F'))))];transport=[dict(id=0,origin='http://127.0.0.1:8123',frameEvents=frameEvents,documents=[doc],bodies={'request':dict(path=ROOT,bytes=2)},serverBodies={'request':dict(path=ROOT,bytes=2)})]
 j=dict(processStartNs=base,hardDeadlineNs=hard,terminalStartNs=terminal,phases=rows,documents=[dict(page=0,frame='F',loader='L',phase=2,terminal='terminal',before=seal,after=copy.deepcopy(seal),chunks=receipts)],bodies=[dict(page=0,frame='F',loader='L',phase=1,ids=['request'],bodies=transport[0]['bodies'],serverBodies=transport[0]['serverBodies'],complete=True)],finalized=True)
 def run(jj=j,tt=transport,ss={'terminal':t},ww=wires):return terminal_retention(jj,tt,ss,ww.__getitem__,set(ww))
 yes(run())
 # Native valid intermediate source flush before final checkpoint.
 early=copy.deepcopy(j);early['phases']=early['phases'][1:3]+[early['phases'][0]]+early['phases'][3:];early['terminalStartNs']=base+500
 for i,q in enumerate(early['phases']):
  q['id']=i;q['startNs']=base+50+i*100 if i<2 else base+500+(i-2)*100;q['endNs']=q['startNs']+90;q['deadlineNs']=min(q['startNs']+TERMINAL_BUDGET[q['kind']]*1_000_000_000,hard,early['terminalStartNs']+TERMINAL_MAX*1_000_000_000)
 early['documents'][0]['phase']=1;early['bodies'][0]['phase']=0
 for i,c in enumerate(early['documents'][0]['chunks']):c['beginNs']=early['phases'][1]['startNs']+2*i;c['endNs']=c['beginNs']+1
 et=copy.deepcopy(transport);et[0]['frameEvents'].append(dict(kind='Page.frameStartedLoading',ordinal=3,observedNs=base+300,params=dict(frameId='F')));yes(run(early,tt=et))
 def mutate(change):
  bad=copy.deepcopy(j);change(bad);no(lambda:run(bad))
 for change in (lambda x:x.update(finalized=False),lambda x:x['phases'][2].update(deadlineNs=hard),lambda x:x['phases'][2].update(endNs=x['phases'][2]['deadlineNs']+1),lambda x:x['phases'][2].update(startNs=0),lambda x:x['phases'][3].update(status='failed'),lambda x:x['phases'].pop(),lambda x:x['documents'][0]['after'].update(ordinal=3001),lambda x:x['documents'][0]['after'].update(raw='other'),lambda x:x['documents'][0].update(frame='FOREIGN'),lambda x:x['documents'][0]['chunks'].pop(0),lambda x:x['documents'][0]['chunks'].insert(0,x['documents'][0]['chunks'][0]),lambda x:x['documents'][0]['chunks'][0].update(start=1),lambda x:x['documents'][0]['chunks'][0].update(documentToken='ALIEN'),lambda x:x['documents'][0]['chunks'][0].update(ordinal=2999),lambda x:x['documents'][0]['chunks'][0].update(endNs=hard),lambda x:x['documents'][0]['chunks'][0].update(sha256='0'*64)):
  mutate(change)
 mutate(lambda x:x['documents'][0]['chunks'][0].update(nativeSha256='f'*64));mutate(lambda x:x['bodies'][0].update(complete=False));mutate(lambda x:x['bodies'][0].update(bodies={}));mutate(lambda x:x['bodies'][0].update(loader='FOREIGN'))
 no(lambda:run(ww={**wires,'terminal-chunks/extra.partial':b'x'}))
 bad=copy.deepcopy(transport);bad[0]['documents'][0]['evidence']['frames'][0]['v']=999;no(lambda:run(tt=bad))
 bad=copy.deepcopy(transport);bad[0]['documents'][0]['evidence']['frames'].pop();no(lambda:run(tt=bad))
 bad=copy.deepcopy(transport);bad[0]['documents'][0]['evidence']['events'][0]['ordinal']=True;no(lambda:run(tt=bad))
 key=receipts[0]['file'];bad=copy.deepcopy(j);ww=dict(wires);ww[key]=b'[{"raw":"fake","raw":"fake","ordinal":4}]';bad['documents'][0]['chunks'][0].update(bytes=len(ww[key]),sha256=SHA(ww[key]),nativeSha256=SHA(ww[key]));no(lambda:run(bad,ww=ww))
 # Prospective source wire replay with internally rehashed forged rows.
 def rebuilt(change, terminal_change=None):
  tt=copy.deepcopy(transport);jj=copy.deepcopy(j);d=tt[0]['documents'][0];e,z=d['evidence'],d['terminal'];change(e)
  if terminal_change:terminal_change(z)
  zseal={**{k:z[k]for k in ('documentToken','url','ordinal','timeOrigin','raw','rawUnits','writes','lease')},'lengths':{k:len(e[k])for k in TERMINAL_ARRAYS},'scalars':{k:e[k]for k in e if k not in TERMINAL_ARRAYS}}
  q=jj['documents'][0];q['before']=zseal;q['after']=copy.deepcopy(zseal);q['chunks']=[];ww={};ts=jj['phases'][2]['startNs']
  for family in TERMINAL_ARRAYS:
   for i in range(0,len(e[family]),512):
    end=min(i+512,len(e[family]));name='terminal-chunks/0-'+family+'-'+str(i)+'.json';wire=terminal_compact(e[family][i:end]).encode();ww[name]=wire;digest=SHA(wire)
    q['chunks'].append(dict(family=family,start=i,end=end,documentToken=z['documentToken'],ordinal=z['ordinal'],bytes=len(wire),sha256=digest,nativeSha256=digest,file=name,beginNs=ts,endNs=ts+1));ts+=2
  return run(jj,tt,{'terminal':z},ww)
 for mutate_e in (
  lambda e:e['events'].append(dict(documentToken='D',ordinal=t['ordinal']+1,time=t['time']+1,raw=raw)),
  lambda e:e['events'].append(dict(documentToken='D',ordinal=t['ordinal'],time=t['time'],raw=raw)),
  lambda e:e['events'].append(dict(documentToken='D',ordinal=2000,time=t['time']+1,raw=raw)),
  lambda e:e['events'].append(dict(documentToken='D',ordinal=2000,time=.001,raw=raw)),
  lambda e:e.update(stats={}),
  lambda e:e['stats'][DOC].update(operations=0),
 ):
  no(lambda mutate_e=mutate_e:rebuilt(mutate_e))
 no(lambda:rebuilt(lambda e:e['stats'][DOC].update(operations=0),lambda z:z['graphics'][DOC].update(operations=0)))
 no(lambda:rebuilt(lambda e:e['stats'][DOC].update(lossCalls=1),lambda z:z['graphics'][DOC].update(lossCalls=1)))
 no(lambda:rebuilt(lambda e:e['stats'][DOC].update(clears=256),lambda z:z['graphics'][DOC].update(clears=256)))
 # Two HLT-only completed source native bitmap receipts remain exact distinct
 # owning rows with result IDs; source raw/bytes/stack are separately enforced.
 def bitmap_pair(e):
  e['nativeBlobResponses']=[dict(documentToken='D',ordinal=1800,time=1.8,result=dict(documentToken='D',ordinal=1801,time=1.801,input=1))]
  e['nativeBitmaps']=[dict(documentToken='D',ordinal=1802,time=1.802,result=dict(documentToken='D',ordinal=1803,time=1.803,bitmap=2))]
 yes(rebuilt(bitmap_pair))
 for change in (
  lambda e:e['nativeBlobResponses'][0]['result'].update(ordinal=1800),
  lambda e:e['nativeBitmaps'][0]['result'].update(ordinal=1801),
  lambda e:e['nativeBitmaps'][0]['result'].update(documentToken='ALIEN'),
  lambda e:e['nativeBitmaps'][0]['result'].update(ordinal=3000,time=4.),
  lambda e:e['nativeBitmaps'][0]['result'].update(time=1.7),
  lambda e:e['nativeBlobResponses'][0].pop('result'),
 ):
  def changed(e,change=change):bitmap_pair(e);change(e)
  no(lambda changed=changed:rebuilt(changed))

 yes(rebuilt(lambda e:e['stats'][DOC].update(operations=515),lambda z:z['graphics'][DOC].update(operations=515))) # nondefault operation may exist
 # Exact peer terminal with no current renderer, no native graphics operations.
 peer=copy.deepcopy(ev);peer['stats']={};peer['frames']=[];peer['interventions']=[];peer_term=dict(t,graphics={DOC:dict(context=None),DESK:dict(context=None)});yes(sealed_native_stats(peer,peer_term))
 # Every primary and owning generated nested oid follows bootstrap and
 # precedes the terminal; reference ordinals are deliberately not treated as
 # duplicate generated observations.
 late=dict(documentToken='D',ordinal=t['ordinal']+1,time=t['time']+1);q=dict(documentToken='D',ordinal=1800,time=1.8)
 for fam,append in (
  ('events',dict(q,pointerCapture=late)),('modals',dict(q,afterOrdinal=late['ordinal'])),
  ('fileReads',dict(q,resolvedOrdinal=late['ordinal'],resolvedTime=late['time'])),
  ('blobs',dict(q,revocations=[late])),
  ('interventions',dict(q,captureBefore=late)),('interventions',dict(q,captureAfter=late)),
  ('captureCalls',dict(q,before=late,after=dict(q,ordinal=1801))),
  ('captureCalls',dict(q,before=dict(q,ordinal=1801),after=late)),
  ('captureObservations',dict(state=late)),
  ('nativeBlobResponses',dict(q,result=late)),('nativeBitmaps',dict(q,result=late)),
 ):
  bad=copy.deepcopy(ev);bad[fam].append(append);no(lambda bad=bad:sealed_native_rows(bad,t))
 a=dict(t,ordinal=2000,time=2.,name='geometry')
 yes(sealed_external_rows(ev,t,[a,t]))
 for bad in (dict(a,ordinal=1),dict(a,ordinal=1000,time=1.),dict(a,time=.001),dict(a,time=5.),dict(a,ordinal=3001)):
  no(lambda bad=bad:sealed_external_rows(ev,t,[bad,t]))
 no(lambda:sealed_external_rows(ev,t,[a]));no(lambda:sealed_external_rows(ev,t,[a,t,t]))
 # Same loader/default context must exist before both actual collection
 # phase clocks, not a foreign context or later/retired Page root.
 for mutate_f in (
  lambda f:f[0].update(observedNs=base+300),
  lambda f:f[1].update(observedNs=base+300),
  lambda f:f[1]['params']['context'].update(id=99),
  lambda f:f[1]['params']['context']['auxData'].update(frameId='FOREIGN'),
  lambda f:f.append(dict(kind='Page.frameStartedLoading',ordinal=3,observedNs=rows[2]['startNs']+1,params=dict(frameId='F'))),
  lambda f:f.append(dict(kind='Runtime.executionContextsCleared',ordinal=3,observedNs=rows[2]['startNs']+1,params={})),
 ):
  bad=copy.deepcopy(transport);mutate_f(bad[0]['frameEvents']);no(lambda bad=bad:run(tt=bad))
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
 for f in (authority_native_font_producer_fixture,authority_native_font_fixture,hlt_chart_raster_fixture,hlt_v4_native_source_fixtures,terminal_retention_fixture):
  a,b=f();positive+=a;negative+=b
 print(json.dumps(dict(positive=positive,negative=negative)))
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--selftest',action='store_true');ap.add_argument('--input');ap.add_argument('--jobs');ap.add_argument('--revision');ap.add_argument('--run');ap.add_argument('--independent');ap.add_argument('--prior-root');ap.add_argument('--prior-check-only',action='store_true');ap.add_argument('--prior2-root');ap.add_argument('--prior2-check-only',action='store_true');ap.add_argument('--prior2-timeout');a=ap.parse_args()
 if a.selftest:selftest();return
 need(a.independent,'independent standard source build required');ind=pathlib.Path(a.independent)
 if a.prior2_check_only:
  need(a.prior2_root and not a.prior_check_only,'exact independent second failed native history root');print(json.dumps(prior2_history(pathlib.Path(a.prior2_root),ind)));return
 need(a.prior_root,'exact first failed native historical root required')
 marker=prior_history(pathlib.Path(a.prior_root),ind)
 if a.prior_check_only:print(json.dumps(marker));return
 need(a.prior2_root and a.prior2_timeout,'exact second failed historical root and strict-only original timeout capture required')
 need(prior2_history(pathlib.Path(a.prior2_root),ind)==read(ind/'prior2-verified.json')==PRIOR2_HLT_MARK,'exact independently verified second historical receipt')
 prior2_timeout(pathlib.Path(a.prior2_timeout),ind)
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
   if len(vs)>=3 and sum(vs)<max(1,math.ceil(len(vs)*.28)):
    need(k=='reference' and group==('edge',0,21) and hlt_reference_terminal_subpixel(im,clip,ctm,e,paper,colors[k]),'actual distributed source chart primitive group '+k+' '+str(group))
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
