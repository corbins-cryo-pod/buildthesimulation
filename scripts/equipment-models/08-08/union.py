"""Independent additive actual-native QA verifier. No instrument or biological claim."""
import argparse,base64,copy,functools,gzip,struct,hashlib,io,json,math,pathlib,re,sys,urllib.parse,subprocess,zipfile
from fontTools.ttLib import TTFont
from collections import Counter
from PIL import Image,ImageDraw,ImageFont
from ray import nearest,nearest_documentary,ray as independent_ray,project,point
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/08-08/review/';ENTRY=ROOT+'index.html'
BRANCH='refs/heads/equipment/qa-08-08-amada-wl300a-sixth-b99ade'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BASE_TREE='be02ea4d232a3c6db5989f4f9feedb3854cdd550';SOURCE_TREE='c9eb74c702bb47f3c26a9c94aef1da80939b7e5a'
SOURCE_COMMIT='b99ade0c0a1d37ad790b8e0183bb6e9148abd791'
OLD_SOURCE_TREE='e5cd7307d33ef42418612c486ca0ab6860e4b885';OLD_SOURCE_COMMIT='ad8305d16dc88a417d7413d43233386eae5e023e'
KEY='bts.equipment.08-08.seam-review.v1';DOC='amda-doc-model';DESK='amda-seam-model'
PEER=b'<!doctype html><meta charset="utf-8"><title>AMADA WL-300A QA independent peer</title><p>Independent storage peer only.</p>\n'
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
DRAFTS=('A','B');EDGES=('North','East','South','West');COUNT=40
SCHEMA='bts.amada.seam-review.v1'
SITES=[]
for i,edge in enumerate(EDGES):
 n=12 if i%2==0 else 8
 for j in range(n):SITES.append(dict(edge=edge,j=j,n=n,id='S'+str(len(SITES)+1).zfill(2)))
SITE_IDS=tuple(x['id']for x in SITES)
def state(raw):
 if raw is None:return dict(schema=SCHEMA,equipment='08-08',revision=0,draft='B',site='S13',marks={'A':[1]*40,'B':[0 if p['edge']=='East'else 1 for p in SITES]})
 need(type(raw)is str,'canonical fictional drawing state');s=json.loads(raw,object_pairs_hook=unique_pairs)
 need(type(s)is dict and list(s)==['schema','equipment','revision','draft','site','marks']and s['schema']==SCHEMA and s['equipment']=='08-08'and type(s['revision'])is int and 0<=s['revision']<=2**53-1 and s['draft']in DRAFTS and s['site']in SITE_IDS and type(s['marks'])is dict and tuple(s['marks'])==DRAFTS,'strict canonical fictional drawing fields')
 need(all(type(v)is list and len(v)==40 and all(type(x)is int and x in(0,1)for x in v)for v in s['marks'].values())and canonical(s)==raw,'strict exact fictional binary marks');return s
def transition(s,a):
 need(type(a)is list and 1<=len(a)<=3 and s['revision']<2**53-1,'exact typed fictional seam action');v=copy.deepcopy(s);v['revision']+=1;k=a[0]
 if k in ('draft','site'):need(len(a)==2,'exact value action');v[k]=a[1]
 elif k=='inspect':need(len(a)==3,'exact draft/locus action');v['draft'],v['site']=a[1:]
 elif k=='toggle':need(len(a)==1,'exact toggle');i=SITE_IDS.index(s['site']);v['marks'][s['draft']][i]=1-v['marks'][s['draft']][i]
 elif k in('blank','full'):need(len(a)==1,'exact replacement');v['marks'][s['draft']]=[int(k=='full')]*40
 elif k=='reset':need(len(a)==1,'exact reset');v=dict(state(None),revision=v['revision'])
 else:need(False,'unsupported seam action')
 return state(canonical(v))
def stats(v):
 # Independent graph connected-component oracle on induced missing
 # vertices of the 40-node cycle, not the source run-start algorithm.
 unseen={i for i,x in enumerate(v)if x==0};components=[]
 while unseen:
  first=min(unseen);unseen.remove(first);queue=[first]
  for i in queue:
   for j in((i-1)%40,(i+1)%40):
    if j in unseen:unseen.remove(j);queue.append(j)
  components.append(len(queue))
 covered=sum(v);missing=40-covered;return dict(covered=covered,missing=missing,fraction=covered/40,gapRuns=len(components),longestGap=max(components,default=0),closed=missing==0,spans=[dict(edge=edge,total=sum(p['edge']==edge for p in SITES),covered=sum(v[i]for i,p in enumerate(SITES)if p['edge']==edge))for edge in EDGES],rows=[{**p,'mark':v[i]}for i,p in enumerate(SITES)])
def solve(s):
 r={d:stats(s['marks'][d])for d in DRAFTS};i=SITE_IDS.index(s['site']);return dict(drafts=r,selected=dict(draft=s['draft'],site=s['site'],A=s['marks']['A'][i],B=s['marks']['B'][i]),scope='Equally weighted fictional marks around an abstract rectangular cycle. A closed drawing does not establish a weld or hermeticity; no material, energy, process motion, physical dimensions, leak rate or fabrication output.',measured=False,calibrated=False)
def report(s):return dict(schema='bts.amada.seam-report.v1',equipment='08-08',revision=s['revision'],selection={k:s[k]for k in('draft','site')},**solve(s),note='Derived fictional report; not an importable state or physical result.')
def drawing_view(s):return s['documentary']['part']
DIRECT_PARTS={"0":["Original cabinet and fixed enclosure","cabinet"],"1":["Opaque inspection shroud","shroud"],"2":["Inert package fixture","fixture"],"3":["Inert package and lid","fixture"],"4":["Ergonomic arm and console","console"],"5":["Inactive display panel","console"]}
HISTORY_PARTS={"0":["Historical control surface bracket","console"],"1":["Historical inactive display legends","console"],"3":["Historical keyboard plate and keys","console"],"44":["Historical monitor enclosure","console"],"47":["Historical monitor support and arm","console"],"49":["Historical pointing pad","console"],"53":["Historical maker/model/exterior badges","cabinet"],"54":["Historical lower enclosure and seams","cabinet"],"55":["Historical casters and forks","cabinet"],"69":["Historical disconnect silhouette","cabinet"],"70":["Historical fixed ergonomic mount","cabinet"],"72":["Historical fixed console vents","cabinet"],"78":["Historical pulls and grip details","shroud"],"82":["Historical solid opaque front cover","shroud"],"85":["Historical inactive panel inserts","cabinet"],"96":["Historical captive fastener silhouettes","cabinet"],"100":["Historical outboard module silhouettes","cabinet"],"104":["Historical rear enclosure and blank plates","rear"],"109":["Historical rear grille details","rear"],"120":["Historical shielded rear stub","rear"],"121":["Historical recessed command face","cabinet"],"123":["Historical side module vent details","side"]}
def parts(asset):
 need(asset in('direct','history'),'exact source asset');return DIRECT_PARTS if asset=='direct'else HISTORY_PARTS
def preview_key(g):
 need(all(g[k]in('true','false')for k in('lidPreview','loadPreview'))and g.get('flipPreview')in(None,'false'),'exact native authored shroud/package visual preview')
 return ('1'if g['lidPreview']=='true'else'0')+'0'+('1'if g['loadPreview']=='true'else'0')
def layout_key(s):return ':'.join([s['draft'],s['site'],*(''.join(map(str,s['marks'][d]))for d in DRAFTS)])
def table_values(s):
 r=solve(s);return [[p['id'],p['edge'],'Marked'if r['drafts']['A']['rows'][i]['mark']else'Unmarked','Marked'if r['drafts']['B']['rows'][i]['mark']else'Unmarked']for i,p in enumerate(SITES)]
def summary_values(s):
 r=solve(s);return [[d,str(q['covered']),str(q['missing']),format(q['fraction']*100,'.1f')+'%',str(q['gapRuns']),str(q['longestGap']),'Closed drawing'if q['closed']else'Open drawing']for d,q in r['drafts'].items()]
def edge_values(s):
 r=solve(s);return [[edge,*[str(r['drafts'][d]['spans'][i]['covered'])+' / '+str(r['drafts'][d]['spans'][i]['total'])for d in DRAFTS]]for i,edge in enumerate(EDGES)]
def local_site(p):
 t=(p['j']+.5)/p['n'];edge=p['edge'];return [-.48+.96*t,-.30]if edge=='North'else[.48,-.24+.48*t]if edge=='East'else[.48-.96*t,.30]if edge=='South'else[-.48,.24-.48*t]
def tile_size(p):return (.073,.062)if p['edge']in('North','South')else(.062,.052)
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
 want=expected['texts'];rows=[m for m in g['meshes']if m.get('texture') is not None];need(len(rows)==len(want)==91 and {m['name']for m in rows}==set(want)and len({m['uuid']for m in rows})==len({m['texture']['texture']for m in rows})==91,'exact complete ninety-one source label meshes and unique textures')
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
 need(len({x[0]for x in events})==len(events),'all ninety-one globally unique actual source document paint/border/measure/fill ordinals')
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
 mark=re.fullmatch(r'Seam mark ([AB]) (S[0-9]{2})',n)
 if mark:
  draft,id=mark.groups();material='d9b66f'if s['marks'][draft][SITE_IDS.index(id)]else'5a5149'
 match=re.fullmatch(r'Matched locus edge ([AB]) ([0-3])',n)
 if match:
  draft,k=match.groups();i=int(k);p=SITES[SITE_IDS.index(s['site'])];lx,lz=local_site(p);x,y,z=(-.60 if draft=='A'else .60)+lx,.062,-.15+lz;W,D=tile_size(p);horizontal=i<2
  sx=W/.01 if horizontal else.20;sz=.20 if horizontal else D/.01;matrix[0]=sx;matrix[10]=sz;inverse[0]=1/sx;inverse[10]=1/sz
  matrix[12:15]=[x+(0 if horizontal else(-1 if i==2 else 1)*(W/2-.001)),y+.022,z+((-1 if i==0 else 1)*(D/2-.001)if horizontal else 0)];p0=matrix[12:15];inverse[12:15]=[-sum(inverse[j*4+i]*p0[j]for j in range(3))for i in range(3)]
  material='f4e6be'if draft==s['draft']else'7aa5b2';owner=['inspect',draft,s['site']]
 elif n.startswith('Key '):material='d6ad6a'if n=='Key Draft '+s['draft']else'9c8060'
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
DIRECT_VIEWS={'whole':([2,1.91,4.37],[.22,1.13,.04]),'cabinet':([.5,1.25,3.4],[0,.95,.02]),'shroud':([.15,1.85,2.7],[0,1.6,.42]),'fixture':([.33,1.42,1.34],[0,1.,.165]),'console':([1.80,1.76,1.40],[.78,1.32,.25]),'rear':([1.7,1.4,-3.4],[0,.95,0])}
DIRECT_BOUNDS={'whole':[[-.543,0,-.44],[1.032,2.305,.463]],'cabinet':[[-.543,0,-.44],[.543,1.88,.445]],'shroud':[[-.505,.937,.397],[.505,2.260,.44]],'fixture':[[-.118,.944,.077],[.118,.990,.253]],'console':[[.540,1.027,.076],[1.032,1.601,.463]],'rear':[[-.543,0,-.44],[.543,1.88,.445]]}
HISTORY_VIEWS={'whole':([1.85,1.91,3.65],[.07,.98,-.72]),'cabinet':([.25,1.25,2.7],[-.15,.95,-.74]),'shroud':([0,1.8,1.5],[-.15,1.46,-.72]),'console':([1.7,1.76,.62],[.63,1.29,-.5]),'rear':([.25,1.20,-2.75],[-.15,.55,-1.17]),'side':([.2,.9,.76],[-.15,.42,-.50])}
HISTORY_BOUNDS={'whole':[[-.693,-.000001,-1.228],[.879,1.88,-.336]],'cabinet':[[-.693,-.000001,-1.166],[.393,1.88,-.336]],'shroud':[[-.575,1.031,-1.142],[.275,1.88,-.336]],'console':[[.367,1.033,-.639],[.879,1.54,-.383]],'rear':[[-.556,.113,-1.228],[.256,.966,-1.125]],'side':[[-.669,.334,-.499],[.369,.493,-.493]]}
DESK_VIEWS={'overview':([0,2.1,1.52],[0,.04,0]),'cards':([0,2.5,.15],[0,.04,.05]),'draftA':([-.60,1.40,.25],[-.60,.04,-.15]),'draftB':([.60,1.40,.25],[.60,.04,-.15])}
DESK_BOUNDS={'overview':[[-1.16,0,-.51],[1.16,.089,.49]],'cards':[[-1.16,0,-.51],[1.16,.089,.49]],'draftA':[[-1.15,0,-.49],[-.05,.09,.19]],'draftB':[[.05,0,-.49],[1.15,.09,.19]]}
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
def verify_snap(s,case,transport):
 _,d,ev=doc(transport,s);need(s['executionContext']==d['terminal']['executionContext'],'exact snapshot current default execution context');need(s['rawUnits']==units(s['raw'])and type(s['ordinal'])is int and s['writes']==sum(w['ordinal']<s['ordinal']for w in ev['writes']),'exact native raw/write prefix')
 if s['url'].endswith('/qa-peer.html'):return
 l=s['ledger'];q=s['documentary']
 if l['site'] is None:return
 if q['part']not in(None,''):
  need(q['assetMode']in('direct','history')and q['part']in parts(q['assetMode'])and q['partInfo'].startswith(parts(q['assetMode'])[q['part']][0]+' · ')and q['labelText']==parts(q['assetMode'])[q['part']][0],'exact current documentary source identity')
  if q['ready'] is None:need(q['labelHidden'] is True,'no current native floating label while documentary frame held')
  history=q['assetMode']=='history' or q['ready'] is None;need(q['lidDisabled'] is history and q['loadDisabled'] is (history or q['lidPreview']=='false'),'exact direct-only documentary preview control availability')
 if l['reading']=='No verified fictional seam record.':
  need(case=='integrity'and s['raw']=='wrong\x00\ud800\n'and l['authority']=='Read only'and l['modelHidden'] is True and l['chartHidden'] is True and l['chartHiddenB'] is True and l['draft']==l['site']==''and l['records']==l['summary']==l['edges']==[] and l['comparison']=='Current comparison unknown.'and l['selection']=='No current fictional locus selection.'and l['chartNote']=='No verified fictional outlines.'and all(l[k] is True for k in ('controls','save','report','file','toggle','blank','full','reset'))and s['graphics'][DESK].get('draws',0)==0,'initial corrupt native source explicitly unknown');return
 last=l['reading'].startswith('Last verified snapshot, not current · ')
 if last:
  need(l['authority']=='Read only'and l['chartNote']=='Last verified fictional outlines only; current record unknown.'and l['modelHidden'] is False,'last verified source geometry explicitly not current')
  changes=[x for x in ev['events']if x['type']=='storage'and x['stage']=='early'and x['ordinal']<s['ordinal']and x['trusted'] is True and x.get('storageLocal') is True and x.get('key')==KEY and x.get('targetWindow') is True];need(changes,'last verified requires actual native peer/retirement')
  owned=[x for x in changes if x.get('lease') is not None and x['lease']==lease_at(ev,x['ordinal'])];v=state((owned[0]if owned else changes[-1])['oldValue'])
 else:v=state(s['raw'])
 r=solve(v);prefix='Last verified snapshot, not current · 'if last else''
 need(l['modelHidden']is False and l['chartHidden']is False and l['chartHiddenB']is False and tuple(l[k]for k in ('draft','site'))==tuple(v[k]for k in ('draft','site')),'exact current source selectors')
 need(l['reading']==prefix+'Draft '+v['draft']+' · revision '+str(v['revision']),'exact independent fictional seam readout')
 a,b=r['drafts']['A'],r['drafts']['B'];need(l['comparison']==prefix+'A '+str(a['covered'])+' / 40 marked, longest gap '+str(a['longestGap'])+' · B '+str(b['covered'])+' / 40 marked, longest gap '+str(b['longestGap'])+'.','exact independent two draft cyclic gap coverage')
 need(l['selection']==prefix+v['site']+' · draft A '+('marked'if r['selected']['A']else'unmarked')+' · draft B '+('marked'if r['selected']['B']else'unmarked')+' · no physical leak test.','exact selected matched source locus')
 need(l['records']==table_values(v) and l['summary']==summary_values(v)and l['edges']==edge_values(v),'all 40 matched locus, two summary and four edge source rows exact')
 admitted=l['authority']=='Exclusive writer'
 need(all(l[k] is (not admitted)for k in ('toggle','blank','full','reset')),'exact finite source mark controls')
 if admitted:need(not last and all(l[k] is False for k in ('controls','save','report','file'))and s['lease']==lease_at(ev,s['ordinal'])and s['lease'] is not None and len([x for x in s['locks']['held']if x['name']==KEY and x['mode']=='exclusive'])==1,'sole actual current exclusive writer')
 else:need(l['authority']=='Read only'and all(l[k] is True for k in ('controls','save','report','file')),'native read-only controls')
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
    # Both exact AMADA donors are fetched by the original checkedAsset()
    # registry lookup, then independently length/hash checked before parsing.
    # The sole independently compiled relation is the finite frozen two-key
    # registry; literal fetches or Three vendor loadAsync are not equivalent.
    models={'/equipment/08-08/amada-wl-300a.glb':('direct','7c6bffb6122b9e955d5e1f36f54146329316818ee63d7dbca7abd9954f0a437f'),'/simulations/crystal-palace/working-models/08-08.glb.gz':('history','72f4dcfe4c206fbbdb6a754e66f93cd95f43cb1d26ea9b37ad11bcf7f14d6ae0')}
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
  if kind=='other'and not frames and r['type']=='Image'and typ=='html-image'and parent==ENTRY and ROOT in live.get(ENTRY,set())and path in('/equipment/08-08/front.svg','/equipment/08-08/work.svg'):return True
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
HISTORY_PATH='/simulations/crystal-palace/working-models/08-08.glb.gz'
def source_embedded(path):
 raw=pathlib.Path(path).read_bytes()
 if path.endswith('.gz'):raw=gzip.decompress(raw)
 need(len(raw)>=20 and raw[:4]==b'glTF'and struct.unpack_from('<I',raw,4)[0]==2 and struct.unpack_from('<I',raw,8)[0]==len(raw),'exact original GLB framing')
 size,kind=struct.unpack_from('<II',raw,12);need(kind==0x4e4f534a and size<=len(raw)-20,'exact GLB JSON chunk');meta=json.loads(raw[20:20+size])
 need(not meta.get('images',[]),'AMADA original source GLBs contain no embedded images')
 return []
def embedded_blob_receipt(ev,origin,sites,live):
 source_embedded('public/equipment/08-08/amada-wl-300a.glb');source_embedded('public'+HISTORY_PATH)
 need(type(ev['blobs'])is list and all(type(q)is dict and q.get('type')=='application/json'for q in ev['blobs']),'neither exact AMADA original GLB permits embedded image or foreign non-JSON Blob')
 return {}
def embedded_resource(*args):
 need(False,'no exact source embedded resource exists for either AMADA GLB')
def native_bootstrap(d,conf,index):
 ev=d['evidence'];x=ev['bootstrap']
 need(set(x)=={'documentToken','ordinal','time','timeOrigin','url','readyState','sourceRootAbsent','sourceCanvasAbsent','seedEnabled','seed','seedUnits','seedApplied','raw','rawUnits','writes','lease'}and type(x['ordinal'])is int and x['ordinal']==1 and x['documentToken']==ev['documentToken']==d['terminal']['documentToken']and x['url']==d['frame']['url']and x['readyState']=='loading'and x['sourceRootAbsent']is True and x['sourceCanvasAbsent']is True and type(x['seedEnabled'])is bool and x['seedEnabled']is conf['seedEnabled'] and x['seed']==conf['seed'] and x['seedUnits']==units(conf['seed'])and type(x['seedApplied'])is bool and x['seedApplied']is ev['seedApplied']and x['raw']==ev['initialRaw']and x['rawUnits']==ev['initialUnits']==units(ev['initialRaw'])and type(x['writes'])is int and x['writes']==0 and x['lease'] is None and x['timeOrigin']==ev['timeOrigin'] and all(type(t)in(int,float)and math.isfinite(t)for t in (x['time'],ev['initialTime'],x['timeOrigin']))and 0<=ev['initialTime']<=x['time'],'exact native init script before source DOM and actual ledger, separate from source writes')
 for key in ('events','writes','frames','interventions','nativeHits','leaseEvents','bindEvents'):
  need(all(type(r['ordinal'])is int and r['ordinal']>1 and r['time']>=x['time']for r in ev[key]),'native bootstrap is first actual own observation, before source hooks')
 if conf['seedEnabled'] and index==0:need(x['seedApplied']is True and x['raw']==conf['seed'],'exact first native isolated seed')
 else:need(x['seedApplied']is False,'native reload or source peer never re-seeds')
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
  native_bootstrap(d,p['bootstrapConfig'],i)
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
    need(any(body[j]['path']=='/equipment/08-08/amada-wl-300a.glb'for j in d['ids']),'actual original documentary model body')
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
TITLE='Hermetic package welding workstation'
def font_names(path):
 with TTFont(path,lazy=True)as f:return {i:f['name'].getDebugName(i)for i in (1,2,4,6)},dict(f.getBestCmap())
def native_title_primary(q,p,d,a):
 r=q['platformFont'];node=r['nativeNode'];fonts=r['fonts'];need(r['selector']=='h1.pageTitle'and node['nodeName']=='H1'and node['localName']=='h1'and type(node['nodeId'])is int and node['nodeId']>0 and type(node['backendNodeId'])is int and node['backendNodeId']>0,'native typed H1 platform owner')
 dom=p['fontDomain'];need(dom['blank']['url']=='about:blank'and dom['dom']==dom['css']=={} and dom['target']==r['target']and dom['blank']['id']==d['frame']['id']and dom['blank']['loaderId']!=d['frame']['loaderId'],'native early CSS enabled pristine same target')
 need(r['frame']=={k:d['frame'][k]for k in ('id','loaderId','url')}and r['frame']['id']==a['frame']and r['frame']['loaderId']==a['loader']and r['frame']['url']==a['url'],'exact current native H1 frame/loader')
 names,cmap=font_names(FONT_PATHS['Futura Book/400']);need(all(ord(c)in cmap for c in TITLE.upper())and r['fallback']is None and len(fonts)==1 and fonts[0]['isCustomFont']is True and fonts[0]['familyName']in(names[1],names[4],'Futura Book')and fonts[0]['postScriptName']==names[6]and sum(not c.isspace()for c in TITLE)<=fonts[0]['glyphCount']<=len(TITLE),'actual solely pinned source H1 Futura font')
 return True
def authority_font_style(q):
 need(q['id']=='amda-seam-authority' and q['tag']=='STRONG' and q['style']['fontStyle']=='normal'and q['style']['font'].split(',')[0].strip().strip(chr(34))=='Twentieth Century' and q['style']['weight']=='700' and all(v['fontStyle']=='normal' and v['font'].split(',')[0].strip().strip(chr(34))=='Twentieth Century' and v['weight']=='700'for v in q['members']),'exact source upright canonical bold authority owner and every native member, not synthesized oblique')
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
  need(set(receipt)=={'ready','selector','nativeNode','fonts','frame','target'}and receipt['selector']=='#amda-seam-authority'and native['nodeName']=='STRONG'and native['localName']=='strong'and type(native['nodeId'])is int and native['nodeId']>0 and type(native['backendNodeId'])is int and native['backendNodeId']>0,'exact current typed authority primary face CDP node')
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
 if q['id']=='amda-seam-authority':need(platform_context is not None and authority_native_font_readiness(q,*platform_context),'exact actual source authority primary face and same native owner')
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
 valid=(W,H,text)==(2765,133,'FICTIONAL RECTANGULAR SEAM / MARKS ONLY')or(W,H)==(317,139)and text in('UNMARKED','MARKED')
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
 rows=[(i,m)for i,m in enumerate(g['meshes'])if m['name']in expected['texts']];need(len(rows)==91,'exact all ninety-one authored plaque meshes')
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
 need(expected['source']['embedded']==[]and all(m.get('texture')is None for m in g['meshes']),'exact original installed source has no embedded images')
 return True

def svg_expected(s,id):
 need(id in('amda-seam-chart-a','amda-seam-chart-b'),'exact native source chart id');draft=id[-1].upper();r=solve(s)['drafts'][draft];E=[]
 def add(path,tag,attrs=None,text=None,paint=None,**kw):E.append(dict(path=path,tag=tag,attrs=attrs or {},text=text,paint=paint,**kw))
 add([0],'rect',{'x':0,'y':0,'width':400,'height':260,'class':'mark-paper'},paint='paper')
 for i,p in enumerate(SITES):
  lx,lz=local_site(p);x,y=200+lx*300,110+lz*260;horizontal=p['edge']in('North','South');w,h=(21,15)if horizontal else(17,12);mark=r['rows'][i]['mark'];matched=s['site']==p['id'];cl='mark-cell '+('marked'if mark else'unmarked')+(' matched'if matched else '')
  add([1+i],'rect',{'x':x-w/2,'y':y-h/2,'width':w,'height':h,'class':cl,'data-site':p['id'],'data-draft':draft},paint='cell',cell=dict(site=p['id'],mark=mark,matched=matched))
  add([1+i,0],'title',text=p['id']+' · '+p['edge']+' · '+('marked'if mark else'unmarked'))
 for i,(word,x,y,rot)in enumerate([('North',200,19,0),('East',382,113,90),('South',200,213,0),('West',18,113,-90)],41):
  attrs={'x':x,'y':y,'text-anchor':'middle'}
  if rot:attrs['transform']=f'rotate({rot} {x} {y})'
  add([i],'text',attrs,word,'ink',rotation=rot,size=16,weight='400')
 add([45],'text',{'x':200,'y':104,'text-anchor':'middle','class':'mark-heading'},'Draft '+draft,'ink',rotation=0,size=22,weight='700')
 add([46],'text',{'x':200,'y':127,'text-anchor':'middle'},str(r['covered'])+' / 40 marks','ink',rotation=0,size=16,weight='400')
 add([47],'text',{'x':200,'y':237,'text-anchor':'middle'},str(r['gapRuns'])+' gap runs · longest '+str(r['longestGap']),'ink',rotation=0,size=16,weight='400')
 return E
def chart_fixture(s,q):
 need(set(q)=={'A','B','edge','note'}and q['edge']==edge_values(s)and q['note']=='Compare the same numbered loci. Gold = marked; charcoal = unmarked. The outlined locus is matched on both drafts. A closed outline is not a physical seal.','exact source chart note and edge count')
 for draft in DRAFTS:
  flat=[]
  def walk(n,path):
   flat.append((path,n))
   for i,c in enumerate(n['kids']):walk(c,path+[i])
  for i,n in enumerate(q[draft]):walk(n,[i])
  E=svg_expected(s,'amda-seam-chart-'+draft.lower());need(len(flat)==len(E),'all exact source chart child and nested title roster')
  for (path,n),e in zip(flat,E):
   need(path==e['path']and n['tag']==e['tag']and n['text']==e['text']and set(n['attrs'])==set(e['attrs']),'exact independent source chart element identity')
   for k,v in e['attrs'].items():
    if type(v)in(int,float):need(abs(float(n['attrs'][k])-v)<=1e-10,'exact independent source chart numeric geometry '+k)
    else:need(n['attrs'][k]==v,'exact independent source chart attributes '+k)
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

def chart_segment_distance(x,y,a,b):
 dx=b[0]-a[0];dy=b[1]-a[1];den=dx*dx+dy*dy;t=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/den))if den else 0;return math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)
def exact_chart_ctm(q):
 need(q['id']in('amda-seam-chart-a','amda-seam-chart-b')and q['svg']is True and q['owner']is True and q['viewBox']=='0 0 400 260'and q['preserveAspectRatio']=={'attribute':None,'align':6,'meetOrSlice':1},'exact source chart centered default meet')
 x,y,w,h=q['rect'];t=q['ctm'];need(all(type(v)in(int,float)and math.isfinite(v)for v in[x,y,w,h,*t])and w>0 and h>0 and len(t)==6,'finite source chart rectangle/transform');s=min(w/400,h/260);letter=[w-400*s,h-260*s];want=[s,0,0,s,x+letter[0]/2,y+letter[1]/2];need(max(map(abs,letter))<=1/64 and max(abs(a-b)for a,b in zip(want,t))<=1e-8,'actual exact isotropic centered source chart transform');return True
def chart_svg_opacity(css):
 need(css['opacity']==css['fillOpacity']==css['strokeOpacity']=='1','exact full native source SVG opacity');return True


def amada_narrow_chart_punctuation(im,box,text,baseline,rangeCenter,ink,paper):
 # Exact native 320px CSS chart, pinned Twentieth Century 400 at
 # 16 source units × .6375 scale = 10.2 device CSS pixels. Caller retains
 # independently verified source text/char/Range/CTM/advance ownership.
 cr=im.crop(box);W,H=cr.size
 need(H==12 and (W in (4,5) if text=='/'else W in (3,4)) and text in('/','·'),'exact source narrow chart punctuation enclosure')
 coverage=[]
 for py in range(H):
  row=[]
  for px in range(W):
   pixel=cr.getpixel((px,py));alpha=[(v-b)/(k-b)for v,b,k in zip(pixel,paper,ink)]
   need(all(-.025<=x<=1.025 for x in alpha),'exact native LCD legal source paper/ink channel coverage')
   row.append(sum(max(0,min(1,x))for x in alpha)/3)
  coverage.append(row)
 mass=[sum(v)for v in coverage];centers=[sum((i+.5)*v for i,v in enumerate(row))/total if total>0 else 0 for row,total in zip(coverage,mass)]
 anchor=math.floor(baseline+.5)
 if text=='/':
  start=anchor-6;need(start in (3,4)and start+8<=H,'exact source narrow slash baseline registration')
  rows=list(range(start,start+8))
  dark=paper==(48,47,45) and ink==(238,229,213)
  lo,hi,peaklo,peakhi=(.80,.92,.40,.65)if dark else(.64,.86,.30,.72)
  need(all(lo<=mass[i]<=hi and peaklo<=max(coverage[i])<=peakhi for i in rows) and all(mass[i]<=.025 for i in range(H)if i not in rows),'native narrow slash eight contiguous diagonal rows and pure remaining paper')
  need(centers[rows[0]]>=.66*W and centers[rows[0]]<=W-.25 and .8<=centers[rows[-1]]<=1.6 and all(.20<=centers[i]-centers[i+1]<=.43 for i in rows[:-1]) and centers[rows[0]]-centers[rows[-1]]>=1.7,'exact native source slash downward-left shape, not arbitrary ink')
 else:
  peak=anchor-4;need(peak in (5,6),'exact source narrow middle dot baseline registration')
  rows=[peak-1,peak,peak+1];v=coverage[peak];fg=[i for i,a in enumerate(v)if a>=.45]
  need(1.25<=mass[peak]<=1.60 and max(v)>=.65 and len(fg)==2 and fg[1]==fg[0]+1 and abs(centers[peak]-rangeCenter)<=.30 and ((.15<=mass[peak-1]<=.20 and .25<=mass[peak+1]<=.29)if paper==(48,47,45) and ink==(238,229,213) else all(.07<=mass[i]<=.26 for i in (peak-1,peak+1))) and all(abs(centers[i]-centers[peak])<=.35 for i in (peak-1,peak+1)) and all(mass[i]<=.025 for i in range(H)if i not in rows),'exact native middle dot core and two faint attached LCD lobes')
 return True


def source_prefix_advance(ft,txt,j,spacing):
 # Pinned full shaping context: include the actual trailing pair kerning
 # at every boundary rather than measuring an isolated leading fragment.
 return ft.getlength(txt)-ft.getlength(txt[j:])+spacing*j
def chart_native_members(im,row,a,e,q,paper,ink,used):
 txt=e['text'];attrs=e['attrs'];css=a['css'];t=chart_element_ctm(q['ctm'],e);s=q['ctm'][0];clip=row['clip'];chart_svg_opacity(css)
 need(a['text']==txt and rgb(css['fill'])==ink and css['font'].split(',')[0].strip().strip(chr(34))=='Twentieth Century'and css['weight']==e['weight']and css['size']==str(e['size'])+'px'and css.get('fontStyle','normal')=='normal','exact native source chart text and font')
 need(equal_numeric(a['ctm'],t),'exact source rotated/normal text projected transform');key,size=fontkey(css,q['fonts']);need(key=='Twentieth Century/'+e['weight']and size==e['size'],'exact independently pinned source font face')
 members=a['glyphs'];need([(g['i'],g['char'])for g in members]==list(enumerate(txt)),'complete exact native SVG glyph roster including whitespace');ft=ImageFont.truetype(FONT_PATHS[key],round(size));spacing=css['letterSpacing'];spacing=0 if spacing=='normal'else float(spacing.removesuffix('px'));need(abs(spacing+.025*size)<=.01,'exact inherited native SVG letter spacing')
 first=members[0]['start'][0];last=members[-1]['end'][0];need(abs((first+last)/2-attrs['x'])<=.1,'actual exact source middle text anchor');adv=lambda j:source_prefix_advance(ft,txt,j,spacing)
 need(abs(last-first-adv(len(txt)))<=1,'actual complete pinned source line advance')
 with TTFont(FONT_PATHS[key],lazy=True)as font:
  em=font['head'].unitsPerEm;h=font['hhea'];o=font['OS/2'];need((em,h.ascent,h.descent,o.usWinAscent,o.usWinDescent)==(2048,1753,-477,1753,477),'exact pinned source font ascent/descent')
  asc=h.ascent*size/em;desc=-h.descent*size/em
 baseline=attrs['y'];tol=(.5+1/64+.01)/s;inv=inverse_transform2(t);local=transform_rect2(inv,a['rect']);need(abs(local[0]-first)<=.10/s and abs(local[0]+local[2]-last)<=1.125/s and abs(local[1]-(baseline-asc))<=tol and abs(local[1]+local[3]-(baseline+desc))<=tol,'exact independently pinned native rotated source text baseline and whole range')
 count=0;old=None
 for g in members:
  i=g['i'];r=g['rect'];st=g['start'];en=g['end'];m=g['extent'];need(abs(st[1]-baseline)<=.02 and abs(en[1]-st[1])<=.02 and en[0]>st[0]and(old is None or abs(st[0]-old)<=.10),'exact local native source contiguous baseline/advance');old=en[0]
  need(abs(st[0]-first-adv(i))<=1 and abs(en[0]-first-adv(i+1))<=1 and abs(en[0]-st[0]-(adv(i+1)-adv(i)))<=.75,'independently anchored source per-glyph advances')
  need(finite_rect(m)and finite_rect(r)and abs(m[0]-st[0])<=.001 and abs(m[0]+m[2]-en[0])<=.001 and abs(m[1]-(baseline-asc))<=tol and abs(m[1]+m[3]-(baseline+desc))<=tol and all(abs(x-y)<=.10 for x,y in zip(transform_rect2(t,m),r)),'exact native local extent and rotated Range transform')
  if g['char'].isspace():continue
  b=glyph_box(r,clip,im);need(tuple(b)not in used,'no reused projected chart glyph crop');used.add(tuple(b))
  if e['rotation']:
   glyph=im.crop(b).transpose(Image.Transpose.ROTATE_90 if e['rotation']==90 else Image.Transpose.ROTATE_270);ink_support(glyph,[0,0,*glyph.size],g['char'],key,max(8,size*s),ink,paper)
  elif s==.6375 and size==16 and key=='Twentieth Century/400' and ((e['path']==[46]and g['char']=='/')or(e['path']==[47]and g['char']=='·')):
   amada_narrow_chart_punctuation(im,b,g['char'],q['ctm'][5]+attrs['y']*s-clip[1]-b[1],r[0]+r[2]/2-clip[0]-b[0],ink,paper)
  else:ink_support(im,b,g['char'],key,max(8,size*s),ink,paper)
  count+=1
 return count








@functools.lru_cache(maxsize=32768)
def amada_native_profile(profile,frac,scale,stroke,sign,paper,fill,outline):
 # Finite native pixel registration model; the source boundary is exact
 # and only subpixel raster quantization can vary, not the geometry.
 for sh in range(-12,13):
  center=frac+sh/16
  for dw in range(-4,5):
   half=(stroke*scale+dw/16)/2
   if half<=0:continue
   for quant in (0,4,8,16):
    ok=True;inkTotal=0.
    for px,actual in profile:
     inside=sign*(px+.5-center);lo,hi=inside-.5,inside+.5
     cov=max(0,min(hi,half)-max(lo,-half));fc=max(0,hi-max(lo,0))
     if quant:cov=round(cov*quant)/quant;fc=round(fc*quant)/quant
     inkTotal+=cov
     want=tuple(outline[k]*cov+(fill[k]*fc+paper[k]*(1-fc))*(1-cov)for k in range(3))
     inner=max(0,hi-max(lo,half));outer=max(0,min(hi,-half)-lo)
     part=tuple(outline[k]*cov+fill[k]*inner+paper[k]*outer for k in range(3))
     if min(color_distance(actual,want),color_distance(actual,part))>6:ok=False;break
    if ok and inkTotal>=max(.20,stroke*scale-.30):return True
 return False
def amada_native_rect_edge(im,t,clip,e,fill,outline,paper,E,side):
 a=e['attrs'];x,y,w,h=[a[k]for k in ('x','y','width','height')];s=t[0];X=lambda x:t[4]+x*s-clip[0];Y=lambda y:t[5]+y*s-clip[1];stroke=2.5 if e['cell']['matched']else .8
 horizontal=side<2;edge=Y(y if side==0 else y+h)if horizontal else X(x if side==2 else x+w);start=X(x)if horizontal else Y(y);end=X(x+w)if horizontal else Y(y+h);sign=1 if side in(0,2)else -1
 def foreign(px,py):
  out=[]
  for o in E:
   if o is e or o['paint']!='cell':continue
   z=o['attrs'];r=(2.5 if o['cell']['matched']else .8)*s/2
   if X(z['x'])-r-1.25<=px<=X(z['x']+z['width'])+r+1.25 and Y(z['y'])-r-1.25<=py<=Y(z['y']+z['height'])+r+1.25:out.append(o)
  return out
 base=math.floor(edge);ok=[];positions=[]
 for along in range(math.ceil(start+2),math.floor(end-2)):
  prof=[]
  for pos in range(base-2,base+3):
   xx,yy=(along,pos)if horizontal else(pos,along)
   if not(0<=xx<im.width and 0<=yy<im.height):continue
   rgb=im.getpixel((xx,yy));others=foreign(xx+.5,yy+.5)
   if others:
    # Adjacent native cell paint is considered only where the independently
    # projected other border is nearer than the owned edge. Keep the
    # source-local nearest edge pixels even if conservative AA envelopes overlap.
    def distOther(o):
     r=o['attrs'];L,T,R,B=X(r['x']),Y(r['y']),X(r['x']+r['width']),Y(r['y']+r['height'])
     px,py=xx+.5,yy+.5
     return min(abs(px-L),abs(px-R),abs(py-T),abs(py-B)) if L<=px<=R and T<=py<=B else math.hypot(max(L-px,0,px-R),max(T-py,0,py-B))
    dcur=abs(pos+.5-edge)
    others=[v for v in others if distOther(v)<=dcur+.15 or (sign*(pos+.5-edge)<-.8 and color_distance(rgb,paper)<=12)]
   if others:
    # Source geometry bounds this sample to an outside inter-cell gap.
    # A small actual painter fringe from exactly one adjacent cell's
    # independently known outline is separated, never a hidden own edge.
    if len(others)!=1 or sign*(pos+.5-edge)>-.5:continue
    other=others[0];o=other['attrs'];w0=(2.5 if other['cell']['matched']else .8)*s/2
    if X(o['x'])+w0<xx+.5<X(o['x']+o['width'])-w0 and Y(o['y'])+w0<yy+.5<Y(o['y']+o['height'])-w0:continue
    otherOutline=((231,184,120)if paper==(48,47,45)else(146,90,37))if other['cell']['matched']else((146,134,116)if paper==(48,47,45)else(136,125,110))
    aa,err=rgb_alpha(rgb,paper,otherOutline)
    if not -.015<=aa<=.15 or err>3:continue
    rgb=paper
   prof.append((pos-base,rgb))
  if len(prof)<2 or not any(sign*(p+.5-(edge-base))>0 for p,v in prof)or not any(sign*(p+.5-(edge-base))<0 for p,v in prof) or not any(min(color_distance(v,paper),color_distance(v,fill))>=8 for p,v in prof):continue
  # Same source shape profile cannot be a uniform paper or fill sample.
  q=tuple(prof);legal=amada_native_profile(q,round(edge-base,10),round(s,10),stroke,sign,paper,fill,outline)
  ok.append(legal);positions.append(along)
 return len(ok),sum(ok),positions

def amada_native_edge_proof(im,t,clip,e,fill,outline,paper,E,side):
 n,m,positions=amada_native_rect_edge(im,t,clip,e,fill,outline,paper,E,side)
 a=e['attrs'];x,y,w,h=[a[k]for k in ('x','y','width','height')];s=t[0];X=lambda x:t[4]+x*s-clip[0];Y=lambda y:t[5]+y*s-clip[1]
 start=(X(x)if side<2 else Y(y));end=(X(x+w)if side<2 else Y(y+h));full=len(range(math.ceil(start+2),math.floor(end-2)))
 # Denominator is independently projected source geometry, never the
 # pixel-dependent number of surviving legal profiles. Sparse surviving
 # ink cannot pass as the entire source edge; preserve every old side.
 need(full>=2 and len(positions)==n and len(set(positions))==n and all(math.ceil(start+2)<=v<math.floor(end-2)for v in positions)and 0<=m<=n<=full and m>=max(2,math.ceil(.85*full)),'actual source native quantized straight edge '+str(side))
 return m
def source_chart_rect_pixels(im,t,clip,e,fill,outline,paper,E,native=False):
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
   if sum(ok)>=max(1,math.ceil(.45*len(ok))):count+=sum(ok);edges.append(side)
   else:
    need(native,'modeled independently projected source edge remains unchanged')
    count+=amada_native_edge_proof(im,t,clip,e,fill,outline,paper,E,side);edges.append(side)
 need(len(edges)>=3,'source rectangle independently visible distributed outline')
 return count


def chart_verify(im,root,row,snap):
 q=row['detail']['chart'];id=row['selector'][1:];theme=snap['theme'];dark=theme=='dark';s=state(snap['raw']);need(q['id']==id,'exact native current source chart owner');exact_chart_ctm(q);t=q['ctm'];clip=row['clip'];paper=matte_palette(theme);ink=paper_ink(theme)[1];grid=(146,134,116)if dark else(136,125,110);accent=(231,184,120)if dark else(146,90,37)
 E=svg_expected(s,id);need(len(E)==len(q['kids'])==88,'exact complete ordered source chart child and nested title roster');glyphs=support=0;used=set()
 for a,e in zip(q['kids'],E):
  tag=e['tag'];attrs=e['attrs'];paint=e['paint'];need(a['path']==e['path']and a['tag']==tag and a['owner']is True and set(a['attrs'])==set(attrs),'exact native source ordered SVG owner/attribute roster')
  for k,v in attrs.items():
   if type(v)in(int,float):need(abs(float(a['attrs'][k])-v)<=1e-6,'exact native source chart numeric geometry '+k)
   else:need(a['attrs'][k]==v,'exact native source chart attribute '+k)
  if tag=='title':need(a['text']==e['text']and a['ctm']is None,'exact native non-rendered source title');continue
  css=a['css'];need(css['display']!='none'and css['visibility']=='visible'and equal_numeric(a['ctm'],chart_element_ctm(t,e)if tag=='text'else t),'exact native current source SVG visibility and transform');chart_svg_opacity(css)
  if paint=='ink':glyphs+=chart_native_members(im,row,a,e,q,paper,ink,used)
  elif paint=='paper':
   need(rgb(css['fill'])==paper,'actual source chart exact matte palette')
   for x,y in((5,40),(395,40),(395,180),(5,180)):
    xx=math.floor(t[4]+x*t[0]-clip[0]);yy=math.floor(t[5]+y*t[3]-clip[1]);need(0<=xx<im.width and 0<=yy<im.height and color_distance(im.getpixel((xx,yy)),paper)<=5,'actual source chart distributed paper')
  elif paint=='cell':
   cell=e['cell'];fill=(217,182,111)if cell['mark']else(90,81,73);stroke=accent if cell['matched']else grid;width=2.5 if cell['matched']else .8
   need(rgb(css['fill'])==fill and rgb(css['stroke'])==stroke and abs(float(css['strokeWidth'].removesuffix('px'))-width)<=1e-12 and css['dash']=='none','exact native source cell mark and matched outline semantics');support+=source_chart_rect_pixels(im,t,clip,e,fill,stroke,paper,E,native=True)
 need(glyphs>=15 and support>=160,'complete native source chart glyph/forty independent cell evidence')
 return glyphs

def physical_table_scrollport(d,r,record):
 q=d['layout'];need(r['layout']==q and set(q)=={'height','width','offsetHeight','offsetWidth','boxSizing','transform','borderTop','borderBottom','borderLeft','borderRight','paddingTop','paddingBottom','paddingLeft','paddingRight'},'exact per-tile native current fractional source layout receipt')
 h=r['rect'][3];offset=q['offsetHeight'];client=d['client'][1]
 need(type(h)in(int,float)and math.isfinite(h)and h>0 and q['height']==h and type(offset)is int and type(client)is int and offset==math.floor(h+.5)and q['boxSizing']=='border-box'and q['transform']=='none'and q['borderTop']==q['borderBottom']==q['paddingTop']=='0px'and q['paddingBottom']==('1px'if record else'0px'),'exact positive fractional physical source border-box and rounded native offset height')
 bar=offset-client;need(bar in (0,15)and (bar==15)==(d['scroll'][0]>d['client'][0]) and math.floor(h-bar+.5)==client,'exact native classic horizontal scrollbar and CSSOM client height')
 return h-bar
def physical_table_horizontal(d,r):
 q=d['layout'];w=r['rect'][2];offset=q['offsetWidth'];client=d['client'][0]
 need(r['layout']==q and type(w)in(int,float)and math.isfinite(w)and w>0 and q['width']==w and type(offset)is int and type(client)is int and offset==math.floor(w+.5)and q['borderLeft']==q['borderRight']==q['paddingLeft']==q['paddingRight']=='0px','exact actual physical horizontal source border box and rounded offset width')
 bar=offset-client
 need(bar in(0,15)and (bar==15)==(d['scroll'][1]>d['client'][1])and math.floor(w-bar+.5)==client,'exact native classic vertical scrollbar and rounded source client width')
 return w-bar
def exact_table_pixel_clip(d,r,clip,full_width,full_height):
 x,y,w,h=r['rect'];rx,ry,rw,rh=r['rowRect'];physical=physical_table_horizontal(d,r)
 need(clip==[max(0,math.ceil(x)),max(0,math.floor(ry)),min(full_width,math.floor(x+physical)),min(full_height,math.ceil(ry+rh))]and clip[2]>clip[0]and clip[3]>clip[1],'exact whole native physical client crop; outer classical scrollbar pixels never count as visible source glyphs')
 return True
def table_vertical_bounds(d,r,c0,record):
 x,y,w,h=r['rect'];rx,ry,rw,rh=r['rowRect'];physical=physical_table_scrollport(d,r,record)
 need(c0['clientTop']==0 and abs(c0['height']-rh)<=1/64 and abs(ry-(y+c0['top']-r['top']))<=1/32 and y<=ry and ry+rh<=y+physical,'exact native row content coordinates and true fractional physical source scrollport containment, no extra clipping tolerance')
 return True
def table_verify(root,rows,theme,s):
 need(rows,'native source table tiles present');d=rows[0]['dimensions'];owner=rows[0]['actual']['ownerTable'];need(owner in('amda-seam-summary-table','amda-seam-edge-table','amda-seam-record-table'),'exact source native table identity')
 summary=owner=='amda-seam-summary-table';edge=owner=='amda-seam-edge-table';record=owner=='amda-seam-record-table';data=([['Draft','Marked','Unmarked','Marked proportion','Gap runs','Longest gap','Outline']]+summary_values(s))if summary else([['Edge','Draft A','Draft B']]+edge_values(s))if edge else([['Locus','Edge','Draft A','Draft B']]+table_values(s))
 N=len(data);C=len(data[0]);maximum=max(0,d['scroll'][0]-d['client'][0]);offsets=sorted(set([*range(0,maximum+1,max(1,d['client'][0]-16)),maximum]));need(d['rows']==N and {(r['row'],r['offset'])for r in rows}=={(i,x)for i in range(N)for x in offsets}and len(rows)==N*len(offsets),'complete native per-row horizontal source tile roster')
 paper,target=paper_ink(theme);seen=set();required=set();contents={}
 for row in rows:
  im=image_bytes(root,row);r=row['actual'];idx=row['row'];clip=row['clip'];c0=row['rowContent'];need(set(c0)=={'top','height','clientTop'}and all(type(v)in(int,float)and math.isfinite(v)for v in c0.values())and c0['height']>0 and c0['clientTop']>=0 and c0['top']>=0,'exact finite row content coordinates')
  targetTop=max(0,min(d['scroll'][1]-d['client'][1],math.floor(c0['top']+c0['height']/2-d['client'][1]/2+.5)))
  need(row['dimensions']==d and r['ownerTable']==owner and r['row']==idx and r['left']==row['offset']and r['top']==row['verticalOffset']==targetTop and r['tag']=='TR'and r['connected']and r['within']and r['ownerConnected']is True and r['documentOwner']is True and r['ownerTag']=='SECTION'and 'amda-scroll'in r['ownerClass'].split(),'exact native current source table owner and row vertical/horizontal coordinates')
  need(record==('amda-loci'in r['ownerClass'].split()),'exact independent record-scroll versus summary owner')
  table_vertical_bounds(d,r,c0,record)
  with Image.open(root/row['full'])as full:exact_table_pixel_clip(d,r,clip,full.width,full.height)
  if idx in contents:need(contents[idx]==c0,'same exact source row content over horizontal tiles')
  else:contents[idx]=c0
  need([c['text']for c in r['cells']]==data[idx]and finite_rect(r['rowRect'])and [c['cell']for c in r['cells']]==list(range(C))and all(contains(r['rowRect'],c['rect'],1)for c in r['cells'])and all(x['rect'][0]+x['rect'][2]<=y['rect'][0]+1 for x,y in zip(r['cells'],r['cells'][1:])),'exact native table whole row and ordered cell text')
  need(r['selected']==('true'if record and idx>0 and data[idx][0]==s['site']else None),'exact current selected locus row')
  pixelSeen=set()
  for c in r['cells']:
   j=c['cell'];tag='TH'if idx==0 or j==0 else'TD';need(c['tag']==tag and finite_rect(c['rect']),'actual typed source table cell')
   need(c['paired'] is None and c['nearest'] is None,'no foreign pairing or selection style')
   bg=paper;texts=[data[idx][j]]
   nodes=c['nodes'];need([n['node']for n in nodes]==list(range(len(nodes)))and [n['text']for n in nodes]==texts,'exact native plain source cell text node');need(c['ownerDocument']is True and c['connected']is True,'exact current actual native cell owner');plain_source_font_owner(c,c,r['fonts'],c['rect'],tag,nodes,c['members'])
   want=[(i,k,v)for i,txt in enumerate(texts)for k,v in enumerate(txt)if not v.isspace()];need([(v['node'],v['offset'],v['char'])for v in c['members']]==want,'complete native table per-node character roster')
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
CRITICAL_DOM={'amda-doc-viewport':'DIV',DOC:'CANVAS','amda-doc-asset':'P','amda-doc-part-info':'P','amda-doc-part':'SELECT','amda-doc-label-toggle':'INPUT','amda-doc-asset-mode':'SELECT','amda-doc-camera-reset':'BUTTON','amda-doc-lid-preview':'BUTTON','amda-doc-load-preview':'BUTTON','amda-seam':'SECTION',DESK:'CANVAS','amda-seam-authority':'STRONG','amda-seam-controls':'FIELDSET','amda-seam-draft':'SELECT','amda-seam-site':'SELECT','amda-seam-toggle':'BUTTON','amda-seam-blank':'BUTTON','amda-seam-full':'BUTTON','amda-seam-reading':'OUTPUT','amda-seam-comparison':'P','amda-seam-selection':'P','amda-seam-chart-note':'P','amda-seam-status':'SPAN','amda-seam-file':'INPUT','amda-seam-record-table':'TBODY','amda-seam-summary-table':'TBODY','amda-seam-edge-table':'TBODY','amda-seam-save':'BUTTON','amda-seam-report':'BUTTON','amda-seam-reset':'BUTTON','amda-seam-claim':'BUTTON','amda-seam-overview':'BUTTON','amda-seam-cards':'BUTTON','amda-seam-draftA':'BUTTON','amda-seam-draftB':'BUTTON','amda-seam-chart-a':'svg','amda-seam-chart-b':'svg'}
def layout_checks(rows,case,snap=None):
 width=int(case.split('_')[1])if case.startswith('narrow_')else 1440;need(len(rows)==2 and {r['theme']for r in rows}=={'light','dark'},'exact two native layout census')
 for q in rows:
  need(q['inner']==width and type(q['client'])is int and q['client']<=width and q['rootScroll']<=q['client']and q['bodyScroll']<=q['bodyClient']and q['scrollX']==0,'native root/body exact actual scrollbar/client')
  rr=q['rows'];need([r['i']for r in rr]==list(range(len(rr)))and rr[0]['tag']=='HTML'and rr[0]['parent']is None,'complete typed native DOM ancestry')
  ids={k:[r for r in rr if r['id']==k]for k in CRITICAL_DOM};need(all(len(ids[k])==1 and ids[k][0]['tag']==t for k,t in CRITICAL_DOM.items())and sum(r['tag']=='BODY'for r in rr)==1,'exact typed source DOM')
  ix={k:v[0]for k,v in ids.items()};body=next(r for r in rr if r['tag']=='BODY');need(body['parent']==0,'actual root-owned body')
  articles=[r for r in rr if r['tag']=='ARTICLE'and 'amda0808'in r['cls'].split()];need(len(articles)==1,'exact source article');article=articles[0]
  def ancestors(r):
   out=[]
   while r['parent']is not None:
    need(type(r['parent'])is int and 0<=r['parent']<r['i'],'exact native DOM parent ordinal');r=rr[r['parent']];out.append(r)
   return out
  for k,r in ix.items():
   need(r['connected']is True and r['display']!='none'and r['visibility']=='visible'and r['rect'][2]>0 and r['rect'][3]>0 and article in ancestors(r),'native visible critical source owner '+k)
   if k.startswith('amda-seam-'):need(ix['amda-seam']in ancestors(r),'exact archive source ancestry')
   if k not in ('amda-seam-record-table','amda-seam-summary-table','amda-seam-edge-table'):
    need(r['rect'][0]>=0 and r['rect'][4]<=q['client']+.01,'critical source owner entirely inside actual horizontal client '+k)
    for t in ancestors(r):
     if t['overflowX']in('hidden','clip'):need(t['rect'][0]-1<=r['rect'][0]and r['rect'][4]<=t['rect'][4]+1,'critical source owner is not clipped')
  need(ix['amda-doc-viewport']in ancestors(ix[DOC]),'exact documentary canvas viewport')
  f=ix['amda-seam-file'];label=rr[f['parent']];need(f['inputType']=='file'and label['tag']=='LABEL'and q['file']=={'input':f['rect'],'label':label['rect']},'actual source file and immediate label')
  owners=[]
  for name in ('amda-seam-record-table','amda-seam-summary-table','amda-seam-edge-table'):
   table=ix[name];own=[t for t in ancestors(table)if t['tag']=='SECTION'and 'amda-scroll'in t['cls'].split()];need(len(own)==1 and rr[table['parent']]['tag']=='TABLE','exact native source table scroll owner');owners.extend(own)
  need(len({x['i']for x in owners})==3 and 'amda-loci'in owners[0]['cls'].split() and all('amda-loci'not in t['cls'].split()for t in owners[1:]),'exact separately scoped vertical locus and horizontal summary owners')
  for r in rr:
   need(r['connected']is True and type(r['scroll'])is int and type(r['client'])is int and len(r['rect'])==6 and all(math.isfinite(x)for x in r['rect']),'finite connected native DOM')
   if r['display']=='none' or r['visibility']!='visible'or not r['rect'][2]or not r['rect'][3]:continue
   if r['rect'][0]>=0 and r['rect'][4]<=q['client']+.01:continue
   valid=False
   for t in ancestors(r):
    if (t in owners or t['tag']=='DIV'and 'amda-scroll'in t['cls'].split()and article in ancestors(t)and any(u['parent']==t['i']and u['tag']=='TABLE'for u in rr))and t['overflowX']in('auto','scroll')and t['rect'][0]>=0 and t['rect'][4]<=q['client']+.01 and t['scroll']>t['client']:valid=True;break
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
 need(all(a[x]==b[x]for x in ('kind','scene','camera','context','rendererCanvas','asset','rect','backing','scroll','pixelRatio','lidPreview','loadPreview'))and all(equal_numeric(a[x],b[x])for x in ('matrix','projection','inverse','position','zoom','aspect','fov')),'native ray gesture keeps exact current canvas/scene/context/camera/CSS viewport and pose')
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
ASSET_STATUS={'direct':'3D asset loaded · Original metric GLB loaded. Original selected WL-300A proxy; only the legacy visual poses can be previewed.','history':'Installed Palace geometry loaded in its original metric coordinates. Part selection only.'}
ASSET_LOADING='Loading selected source asset; previous documentary view remains until validated.'
def asset_options(value):
 return [dict(value=x,disabled=False,selected=x==value)for x in ('direct','history')]
def owned_asset_options(options,value):
 return isinstance(options,list)and options==asset_options(value)and all(x['disabled']is False and type(x['selected'])is bool for x in options)
def asset_probe_verify(p,value,disabled,status):
 need(set(p)=={'id','tag','current','value','disabled','options','status'}and p['id']=='amda-doc-asset-mode'and p['tag']=='SELECT'and p['current']is True and p['value']==value and p['disabled']is disabled and p['status']==status and owned_asset_options(p['options'],value),'exact native documentary select owner, ordered options, selected value, availability and source status')
 return True
def asset_native_events(a,z,target,events,ev):
 old=a['documentary']['assetMode'];need(old in ASSET_STATUS and target in ASSET_STATUS and old!=target and z['documentary']['assetMode']==target,'exact distinct validated documentary source mode transition')
 rows=[e for e in events if e['id']=='amda-doc-asset-mode'and e['stage']=='early'and e['type']in('input','change')]
 need([e['type']for e in rows]==['input','change'],'exact one actual native asset select input/change pair')
 for e in rows:
  need(e['tag']=='SELECT'and e['trusted']is True and e['selectCurrent']is True and e['selectValue']==target and owned_asset_options(e['selectOptions'],target) and type(e['phase'])is int and e['phase']==1 and e['currentWindow']is True and e['targetWindow']is False and e['targetDocument']is False and e['currentTargetNull']is False,'actual trusted current source asset selection owner and exact options')
  need(type(e['eventToken'])is int and e['eventToken']>0 and type(e['ordinal'])is int and type(e['time'])in(int,float)and math.isfinite(e['time'])and a['ordinal']<e['ordinal']<z['ordinal']and a['time']<=e['time']<=z['time']and e['timeOrigin']==a['timeOrigin']==z['timeOrigin']and e['url']==a['url']==z['url']and e['documentToken']==a['documentToken']==z['documentToken']and e['raw']==a['raw']==z['raw']and e['rawUnits']==units(a['raw'])and e['writes']==a['writes']==z['writes']and e['lease']==a['lease']==z['lease']==lease_at(ev,e['ordinal']),'actual current native asset selection document/custody/chronology, no product write')
 need(rows[0]['eventToken']!=rows[1]['eventToken'] and rows[0]['ordinal']<rows[1]['ordinal']and rows[0]['time']<=rows[1]['time'],'distinct chronological native input and change identities')
 return rows
def asset_transition_verify(q,a,z,g,c,events,ev):
 target=q['target'];old=a['documentary']['assetMode'];need(q['key']==('Home'if target=='direct'else'End'),'one exact source native key for known asset target')
 need(a['documentary']['ready']==z['documentary']['ready']=='true'and a['documentary']['asset']==ASSET_STATUS[old]and z['documentary']['asset']==ASSET_STATUS[target]and z['documentary']['part']==next(iter(parts(target))) and z['documentary']['lidPreview']=='false'and z['documentary']['loadPreview']=='true','only validated old/new source asset state, exact new whole source default views')
 asset_probe_verify(q['beforeSelect'],old,False,ASSET_STATUS[old]);asset_probe_verify(q['afterSelect'],target,False,ASSET_STATUS[target])
 try:asset_probe_verify(q['immediateSelect'],old,True,ASSET_LOADING)
 except AssertionError:asset_probe_verify(q['immediateSelect'],target,False,ASSET_STATUS[target])
 events=asset_native_events(a,z,target,events,ev);need(g['kind']=='documentary'and g['asset']==c['asset']==target and preview_key(g)==preview_key(z['documentary'])==preview_key(c) and g['documentToken']==z['documentToken'] and events[-1]['ordinal']<g['ordinal']<z['ordinal'] and g['scene']==c['scene'] and g['context']==c['context'],'exact native validated selected asset geometry and camera after native change, before after snapshot')
 camera_snapshot(c,z,ev)
 return True
def verify_asset_event_roster(actions,transport,snap):
 used=set()
 for q in actions:
  if q['kind']!='assetSelect':continue
  a,z=snap[q['before']],snap[q['after']];rows=asset_native_events(a,z,q['target'],between(a,z,transport),doc(transport,a)[2])
  for e in rows:
   key=(a['page'],a['loader'],e['ordinal']);need(key not in used,'unique native asset selection event bracket');used.add(key)
 actual={(p['id'],d['frame']['loaderId'],e['ordinal'])for p in transport for d in p['documents']for e in d['evidence']['events']if e['id']=='amda-doc-asset-mode'and e['stage']=='early'and e['type']in('input','change')}
 need(actual==used,'all native documentary asset select input/change events consumed exactly once')
 return True
def native_part_change(a,z,part,events):
 need(a['documentary']['part']!=part and z['documentary']['part']==part and len(z['documentary']['partInfo'])>10,'actual distinct original documentary part label')
 e=[x for x in events if x['type']=='change'and x['stage']=='early'and x['id']=='amda-doc-part'];need(len(e)==1 and e[0]['tag']=='SELECT'and e[0]['trusted']is True and e[0]['selectCurrent']is True and e[0]['selectValue']==part,'exact single trusted source select change with actual value')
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
   sealed_external_rows(ev,d['terminal'],rows)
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
 canvas=cam['rendererCanvas'];need(canvas in(DOC,DESK),'exact one native source model canvas');name='amda-qa-physical-overlay';cover=q['cover'];uncover=q['uncover'];pt=q['pointer'];pid=down['pointerId'];token=down['eventToken'];dord=down['ordinal']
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
 canvas=cam['rendererCanvas'];cover=q['cover'];uncover=q['uncover'];x,y=q['point'];mode=q['kind'];pointer=q['pointer'];name='amda-qa-physical-overlay'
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
   extra=[x for x in e if x['type']=='pointerleave'and x is not v];need([(x['id'],x['tag'])for x in extra]==([('amda-doc-viewport','DIV'),('SECTION','SECTION')]if canvas==DOC else [('amda-seam','SECTION')])+[('amda0808','ARTICLE'),('MAIN','MAIN')]and all(v['ordinal']<x['ordinal']<m['ordinal'] and same(x,'pointerleave',x['id'],1)and x['canvasCurrent']is None and x['context']is None and type(x['eventToken'])is int and x['eventToken']>0 for x in extra)and len({x['eventToken']for x in [*chain,*extra]})==len(chain)+len(extra) and all(x['ordinal']<y['ordinal']and x['time']<=y['time']for x,y in zip(extra,extra[1:])),'actual same-pointer ordered exact native source ancestor leaves before physically foreign held move')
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
def action_verify(q,snap,gs,transport,expected,used,index):
 k=q['kind']
 if k in ('drag','touchCancel','focus','unheld'):nonaction_verify(q,snap,gs,transport);return
 if k in ('overlayRelease','overlayMove'):overlay_verify(q,snap,gs,transport,index);return
 if k=='loopForm':
  a,z=snap[q['before']],snap[q['after']];ev=between(a,z,transport);act=q['action'];selector=q['selector'];roster={'form-draft':('#amda-seam-draft',['draft','A']),'form-site':('#amda-seam-site',['site','S40']),'form-toggle':('#amda-seam-toggle',['toggle']),'form-reset':('#amda-seam-reset',['reset'])}
  for theme in ('light','dark'):
   for name,field,arg in [('reset','reset',None),('toggleB','toggle',None),('draftA','draft','A'),('blankA','blank',None)]:roster['visual-'+theme+'-'+name]=('#amda-seam-'+field,[field]if arg is None else[field,arg])
  need(q['name']in roster and (selector,act)==roster[q['name']],'exact planned native source form control/action')
  if act[0]in ('draft','site'):
   matches=[x for x in ev if x['type']=='change'and x['id']==selector[1:]and x['tag']=='SELECT'and x.get('selectValue')==str(act[1])and x.get('selectCurrent')is True and x['trusted']is True and x['stage']=='early']
   need(len(matches)==1,'one exact trusted native source select change')
   options={'draft':DRAFTS,'site':SITE_IDS}[act[0]]
   need(matches[0]['selectOptions']==[dict(value='',disabled=True,selected=False),*[dict(value=str(v),disabled=False,selected=v==act[1])for v in options]],'actual exact finite source selectable options; Unknown disabled display-only')
  else:matches=[x for x in ev if x['type']=='click'and x['id']==selector[1:]and x['tag']=='BUTTON'and x['trusted']is True and x['stage']=='early']
  need(len(matches)==1 and matches[0]['raw']==a['raw']and matches[0]['writes']==a['writes']and matches[0]['lease']==a['lease'],'actual native source form and lease');bracket_write(transport,a,z,transition(state(a['raw']),act),used);return
 if k=='preview':
  a,z=snap[q['before']],snap[q['after']];g=gs[q['geometry']];c=q['camera'];control=q['control'];need(control in ('lid','load')and a['documentary']['assetMode']==z['documentary']['assetMode']=='direct'and a['documentary'][control+'Preview']!=z['documentary'][control+'Preview']and all(a['documentary'][k+'Preview']==z['documentary'][k+'Preview']for k in ('lid','load')if k!=control) and a['documentary'][control+'Disabled'] is False,'exact one original authored source visual pose toggled')
  e=[v for v in between(a,z,transport)if v['type']=='click'and v['id']=='amda-doc-'+control+'-preview'and v['trusted']and v['stage']=='early'and v['tag']=='BUTTON'];need(len(e)==1,'actual trusted native original source preview control');unchanged(a,z,'original pose has no fictional write')
  need(g['kind']=='documentary'and g['asset']=='direct'and preview_key(g)==preview_key(z['documentary'])==preview_key(c)and g['documentToken']==z['documentToken']and g['ordinal']>z['ordinal']and g['scene']==c['scene']and g['context']==c['context'],'exact geometry of post-preview original source state')
  camera_snapshot(c,z,doc(transport,z)[2]);return
 if k in ('part','partPrime'):
  a,z=snap[q['before']],snap[q['after']];part=q['id'];asset=q['asset'];need(asset==a['documentary']['assetMode']==z['documentary']['assetMode']and part in parts(asset),'exact source original or installed part roster');native_part_change(a,z,part,between(a,z,transport));unchanged(a,z,'documentary part choice no fictional write')
  camera_snapshot(q['camera'],z,doc(transport,z)[2]);check_preset(q['camera'],'documentary',parts(asset)[part][1],expected);return
 if k=='assetSelect':
  a,z=snap[q['before']],snap[q['after']];asset_transition_verify(q,a,z,gs[q['geometry']],q['camera'],between(a,z,transport),doc(transport,a)[2]);check_preset(q['camera'],'documentary','whole',expected);return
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
  unchanged(a,z,'native chooser cancellation no write');need(any(x['type']=='cancel'and x['trusted']and x['id']=='amda-seam-file'and not x.get('files')for x in between(a,z,transport)),'actual native chooser cancel and empty native FileList')
 elif k=='consent':
  need(a['ledger']['modal']and not z['ledger']['modal'],'actual native modal before and after replacement');need(any(x['type']=='click'and x['trusted']and x['id']=='amda-seam-accept'for x in between(a,z,transport)),'actual trusted affirmative source consent')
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
ROLE_TAGS={'h1.pageTitle':'H1','#amda-doc-asset':'P','#amda-doc-part-info':'P','#amda-seam-reading':'OUTPUT','#amda-seam-comparison':'P','#amda-seam-selection':'P','#amda-seam-chart-note':'P','#amda-seam-authority':'STRONG','#amda-seam-status':'SPAN'}
def source_image_owner(q,selector):
 need(q['connected']is True and q['ownerDocument']is True,'actual current exact source image owner')
 if selector in ROLE_TAGS:need(q['tag']==q['rootTag']==ROLE_TAGS[selector]and(q['id']==selector[1:]if selector.startswith('#')else'pageTitle'in q['classes']),'native typed source text role')
 elif selector in ('#'+DOC,'#'+DESK):need(q['tag']=='CANVAS'and q['id']==selector[1:],'native exact source canvas')
 elif selector in ('#amda-seam-chart-a','#amda-seam-chart-b'):need(q['tag']=='svg'and q['id']==selector[1:],'native exact source SVG')
 elif selector=='.amda-io label:has(#amda-seam-file)':need(q['tag']=='LABEL','exact native file label')
 elif selector in ('#amda-references img[src="/equipment/08-08/front.svg"]','#amda-references img[src="/equipment/08-08/work.svg"]'):need(q['tag']=='IMG'and q['photo']['owner']is True,'exact original site-authored documentary image owner')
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
def floating_label_geometry(q,a,z,c,expected):
 from ray import source_visible_part_point
 before=q['floatingLabelBefore'];after=q['floatingLabelAfter']
 if c['kind']=='desk':
  need(before is None and after is None,'no foreign documentary floating label on detached board');return None
 need(before==after and isinstance(before,dict),'exact native source label same pre/post compositor');v=before;d=a['documentary'];dataset=v['dataset'];need(d==z['documentary']and v['id']=='amda-doc-part-label'and v['tag']=='DIV'and v['owner']is True and v['parent']=='amda-doc-viewport'and v['canvas']==DOC and v['checked']is d['label']and v['theme']==a['theme'],'exact source native floating label current source selection and theme')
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
 # Exact original site-authored reference drawings (not photographs).
 # Source SVGs contain a finite flat path roster and one caption only.
 import xml.etree.ElementTree as ET
 import cairosvg
 v=q['photo'];path=row['selector'].split('"')[1];pins={'/equipment/08-08/front.svg':(31062,'03026f8d7a8eb06b9da83396bc8de56e85718db754978b003c4bdeac9a383950',484,'WL-300A closed enclosure'),'/equipment/08-08/work.svg':(31394,'548482768773a2c20496f775fb6cd5aa62b7936e7b315fcbdfa3a59a53df8ef3',488,'Passive enclosure and fixture (shroud raised)')}
 need(path in pins and v['src']==p['origin']+path and v['complete']is True and v['owner']is True and v['padding']in('0px','0px 0px')and v['border']=='0px'and v['fit']=='fill','exact current original authored SVG owner and fit')
 size,digest,paths,title=pins[path];raw=pathlib.Path('public'+path).read_bytes();need(len(raw)==size and SHA(raw)==digest,'exact original source-authored SVG bytes')
 r=ET.fromstring(raw);ns='{http://www.w3.org/2000/svg}';need(r.tag==ns+'svg'and r.attrib=={'width':'760','height':'450','viewBox':'0 0 760 450','role':'img','aria-label':title}and len(r)==paths+1 and all(e.tag==ns+'path'and set(e.attrib)=={'d','fill'}and not len(e)for e in list(r)[:-1])and r[-1].tag==ns+'text'and not len(r[-1]),'exact flat finite authored SVG source path roster')
 need(all(not any('href'in k or k.startswith('on')for k in e.attrib)for e in r.iter()),'no external or executable reference in original authored SVG')
 src=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=raw))).convert('RGB');need(src.size==(760,450)and [v['width'],v['height']]==[760,450],'exact independent original SVG reference viewport')
 matches=[i for i in d['ids']if p['requests'][i]['url']==p['origin']+path and p['requests'][i]['type']=='Image'];need(len(matches)==1 and p['bodies'][matches[0]]['sha256']==p['serverBodies'][matches[0]]['sha256']==SHA(raw),'exact same-document original source SVG native body')
 rect=q['rect'];clip=row['clip'];scores=[];colors=set();foreground=[]
 # Source caption at y403+ uses generic platform text; native body
 # proof covers it, while actual raster proof samples only independently
 # pinned geometric triangles and source background.
 for iy in range(1,9):
  for ix in range(1,13):
   sx=rect['x']+rect['width']*ix/13;sy=rect['y']+rect['height']*iy/10;px=math.floor(sx)-clip[0];py=math.floor(sy)-clip[1];X=(clip[0]+px+.5-rect['x'])/rect['width']*760;Y=(clip[1]+py+.5-rect['y'])/rect['height']*450
   dx=max(1,760/rect['width']);dy=max(1,450/rect['height']);box=(max(0,math.floor(X-dx/2)),max(0,math.floor(Y-dy/2)),min(760,math.ceil(X+dx/2)),min(403,math.ceil(Y+dy/2)));pts=list(src.crop(box).getdata());need(pts,'exact positive source SVG geometry footprint')
   avg=tuple(sum(v[k]for v in pts)/len(pts)for k in range(3));pixel=im.getpixel((px,py));ok=all(min(v[k]for v in pts)-5<=pixel[k]<=max(v[k]for v in pts)+5 for k in range(3))and color_distance(pixel,avg)<=20;scores.append(ok);colors.add(tuple(round(x/16)for x in avg))
   if color_distance(avg,(237,234,225))>=35:foreground.append(ok)
 need(sum(scores)>=78 and len(colors)>=8 and len(foreground)>=8 and sum(foreground)>=math.ceil(.75*len(foreground)),'actual distributed source SVG reference geometry, no blank/flat substitute')
 return True

def table_outer_clip(row,r):
 x,y,w,h=r['rect'];rx,ry,rw,rh=r['rowRect'];need(row['clip'][0]==max(0,math.ceil(x))and row['clip'][1]==math.floor(ry)and row['clip'][2]<=math.ceil(x+w)and row['clip'][3]==math.ceil(ry+rh),'actual table tile exact owner crop enclosure')
 return True

# Exact independently observed narrow390 source package/board silhouette.
# This is geometric quadrature at the snapped compositor footprint, not a
# claim about a GPU's implementation-specific MSAA coverage sample pattern.
AMADA_DRAFT_TOP={'draftA':(67,94,121,148,176,203,230,257,311),'draftB':(13,67,94,121,148,176,203,230,257)}
AMADA_DRAFT_BOTTOM=(13,40,67,94,121,148,176,203,230,257,284,311)
AMADA_EDGE_SOURCE={0:('Detached fictional seam comparison base','373631'),2:('Fictional package base A','b8a78a'),89:('Fictional package base B','b8a78a')}
# Exact independently observed same-source/current-view material pixel triplets.
AMADA_EDGE_COLOR_FIXTURES=json.loads('[{"draft":"A","theme":"light","x":67,"y":105,"sample":[220,203,173],"inside":[210,183,133],"outside":[232,223,206]},{"draft":"A","theme":"light","x":94,"y":105,"sample":[219,203,173],"inside":[209,182,132],"outside":[232,223,206]},{"draft":"A","theme":"light","x":121,"y":105,"sample":[219,203,172],"inside":[209,182,132],"outside":[232,223,206]},{"draft":"A","theme":"light","x":148,"y":105,"sample":[219,202,172],"inside":[208,182,132],"outside":[232,223,206]},{"draft":"A","theme":"light","x":176,"y":105,"sample":[219,202,172],"inside":[208,182,131],"outside":[232,223,206]},{"draft":"A","theme":"light","x":203,"y":105,"sample":[219,202,172],"inside":[208,181,131],"outside":[232,223,206]},{"draft":"A","theme":"light","x":230,"y":105,"sample":[218,202,171],"inside":[208,181,130],"outside":[232,223,206]},{"draft":"A","theme":"light","x":257,"y":105,"sample":[218,202,171],"inside":[208,181,130],"outside":[232,223,206]},{"draft":"A","theme":"light","x":311,"y":105,"sample":[218,201,171],"inside":[204,179,136],"outside":[232,223,206]},{"draft":"A","theme":"dark","x":67,"y":105,"sample":[128,115,93],"inside":[210,183,133],"outside":[48,47,45]},{"draft":"A","theme":"dark","x":94,"y":105,"sample":[127,115,92],"inside":[209,182,132],"outside":[48,47,45]},{"draft":"A","theme":"dark","x":121,"y":105,"sample":[127,115,92],"inside":[209,182,132],"outside":[48,47,45]},{"draft":"A","theme":"dark","x":148,"y":105,"sample":[127,114,92],"inside":[208,182,132],"outside":[48,47,45]},{"draft":"A","theme":"dark","x":176,"y":105,"sample":[127,114,91],"inside":[208,182,131],"outside":[48,47,45]},{"draft":"A","theme":"dark","x":203,"y":105,"sample":[127,114,91],"inside":[208,181,131],"outside":[48,47,45]},{"draft":"A","theme":"dark","x":230,"y":105,"sample":[126,114,91],"inside":[208,181,130],"outside":[48,47,45]},{"draft":"A","theme":"dark","x":257,"y":105,"sample":[126,114,91],"inside":[208,181,130],"outside":[48,47,45]},{"draft":"A","theme":"dark","x":311,"y":105,"sample":[126,113,91],"inside":[204,179,136],"outside":[48,47,45]},{"draft":"A","theme":"light","x":13,"y":345,"sample":[191,184,168],"inside":[109,105,92],"outside":[232,223,206]},{"draft":"A","theme":"light","x":40,"y":345,"sample":[192,184,169],"inside":[69,65,55],"outside":[232,223,206]},{"draft":"A","theme":"light","x":67,"y":345,"sample":[192,184,169],"inside":[69,66,55],"outside":[232,223,206]},{"draft":"A","theme":"light","x":94,"y":345,"sample":[192,184,169],"inside":[70,67,56],"outside":[232,223,206]},{"draft":"A","theme":"light","x":121,"y":345,"sample":[192,184,169],"inside":[71,67,56],"outside":[232,223,206]},{"draft":"A","theme":"light","x":148,"y":345,"sample":[192,185,169],"inside":[71,68,57],"outside":[232,223,206]},{"draft":"A","theme":"light","x":176,"y":345,"sample":[192,185,169],"inside":[72,69,58],"outside":[232,223,206]},{"draft":"A","theme":"light","x":203,"y":345,"sample":[193,185,169],"inside":[73,69,58],"outside":[232,223,206]},{"draft":"A","theme":"light","x":230,"y":345,"sample":[193,185,169],"inside":[73,70,58],"outside":[232,223,206]},{"draft":"A","theme":"light","x":257,"y":345,"sample":[193,185,170],"inside":[74,70,59],"outside":[232,223,206]},{"draft":"A","theme":"light","x":284,"y":345,"sample":[193,185,170],"inside":[74,70,59],"outside":[232,223,206]},{"draft":"A","theme":"light","x":311,"y":345,"sample":[193,185,170],"inside":[74,70,59],"outside":[232,223,206]},{"draft":"A","theme":"dark","x":13,"y":345,"sample":[53,52,48],"inside":[63,61,52],"outside":[48,47,45]},{"draft":"A","theme":"dark","x":40,"y":345,"sample":[54,52,48],"inside":[69,65,55],"outside":[48,47,45]},{"draft":"A","theme":"dark","x":67,"y":345,"sample":[54,52,48],"inside":[69,66,55],"outside":[48,47,45]},{"draft":"A","theme":"dark","x":94,"y":345,"sample":[54,52,48],"inside":[70,67,56],"outside":[48,47,45]},{"draft":"A","theme":"dark","x":121,"y":345,"sample":[54,52,48],"inside":[71,67,56],"outside":[48,47,45]},{"draft":"A","theme":"dark","x":148,"y":345,"sample":[54,53,48],"inside":[71,68,57],"outside":[48,47,45]},{"draft":"A","theme":"dark","x":176,"y":345,"sample":[54,53,49],"inside":[72,69,58],"outside":[48,47,45]},{"draft":"A","theme":"dark","x":203,"y":345,"sample":[55,53,49],"inside":[73,69,58],"outside":[48,47,45]},{"draft":"A","theme":"dark","x":230,"y":345,"sample":[55,53,49],"inside":[73,70,58],"outside":[48,47,45]},{"draft":"A","theme":"dark","x":257,"y":345,"sample":[55,53,49],"inside":[74,70,59],"outside":[48,47,45]},{"draft":"A","theme":"dark","x":284,"y":345,"sample":[55,53,49],"inside":[74,70,59],"outside":[48,47,45]},{"draft":"A","theme":"dark","x":311,"y":345,"sample":[55,53,49],"inside":[74,70,59],"outside":[48,47,45]},{"draft":"B","theme":"light","x":13,"y":105,"sample":[220,203,173],"inside":[207,183,140],"outside":[232,223,206]},{"draft":"B","theme":"light","x":67,"y":105,"sample":[220,203,173],"inside":[210,183,133],"outside":[232,223,206]},{"draft":"B","theme":"light","x":94,"y":105,"sample":[219,203,173],"inside":[209,182,132],"outside":[232,223,206]},{"draft":"B","theme":"light","x":121,"y":105,"sample":[219,203,172],"inside":[209,182,132],"outside":[232,223,206]},{"draft":"B","theme":"light","x":148,"y":105,"sample":[219,202,172],"inside":[208,182,132],"outside":[232,223,206]},{"draft":"B","theme":"light","x":176,"y":105,"sample":[219,202,172],"inside":[208,182,131],"outside":[232,223,206]},{"draft":"B","theme":"light","x":203,"y":105,"sample":[219,202,172],"inside":[208,181,131],"outside":[232,223,206]},{"draft":"B","theme":"light","x":230,"y":105,"sample":[218,202,171],"inside":[208,181,130],"outside":[232,223,206]},{"draft":"B","theme":"light","x":257,"y":105,"sample":[218,202,171],"inside":[208,181,130],"outside":[232,223,206]},{"draft":"B","theme":"dark","x":13,"y":105,"sample":[128,115,93],"inside":[207,183,140],"outside":[48,47,45]},{"draft":"B","theme":"dark","x":67,"y":105,"sample":[128,115,93],"inside":[210,183,133],"outside":[48,47,45]},{"draft":"B","theme":"dark","x":94,"y":105,"sample":[127,115,92],"inside":[209,182,132],"outside":[48,47,45]},{"draft":"B","theme":"dark","x":121,"y":105,"sample":[127,115,92],"inside":[209,182,132],"outside":[48,47,45]},{"draft":"B","theme":"dark","x":148,"y":105,"sample":[127,114,92],"inside":[208,182,132],"outside":[48,47,45]},{"draft":"B","theme":"dark","x":176,"y":105,"sample":[127,114,91],"inside":[208,182,131],"outside":[48,47,45]},{"draft":"B","theme":"dark","x":203,"y":105,"sample":[127,114,91],"inside":[208,181,131],"outside":[48,47,45]},{"draft":"B","theme":"dark","x":230,"y":105,"sample":[126,114,91],"inside":[208,181,130],"outside":[48,47,45]},{"draft":"B","theme":"dark","x":257,"y":105,"sample":[126,114,91],"inside":[208,181,130],"outside":[48,47,45]},{"draft":"B","theme":"light","x":13,"y":345,"sample":[191,184,168],"inside":[68,65,54],"outside":[232,223,206]},{"draft":"B","theme":"light","x":40,"y":345,"sample":[192,184,169],"inside":[69,65,55],"outside":[232,223,206]},{"draft":"B","theme":"light","x":67,"y":345,"sample":[192,184,169],"inside":[69,66,55],"outside":[232,223,206]},{"draft":"B","theme":"light","x":94,"y":345,"sample":[192,184,169],"inside":[70,67,56],"outside":[232,223,206]},{"draft":"B","theme":"light","x":121,"y":345,"sample":[192,184,169],"inside":[71,67,56],"outside":[232,223,206]},{"draft":"B","theme":"light","x":148,"y":345,"sample":[192,185,169],"inside":[71,68,57],"outside":[232,223,206]},{"draft":"B","theme":"light","x":176,"y":345,"sample":[192,185,169],"inside":[72,69,58],"outside":[232,223,206]},{"draft":"B","theme":"light","x":203,"y":345,"sample":[193,185,169],"inside":[73,69,58],"outside":[232,223,206]},{"draft":"B","theme":"light","x":230,"y":345,"sample":[193,185,169],"inside":[73,70,58],"outside":[232,223,206]},{"draft":"B","theme":"light","x":257,"y":345,"sample":[193,185,170],"inside":[74,70,59],"outside":[232,223,206]},{"draft":"B","theme":"light","x":284,"y":345,"sample":[193,185,170],"inside":[74,70,59],"outside":[232,223,206]},{"draft":"B","theme":"light","x":311,"y":345,"sample":[193,185,170],"inside":[114,109,96],"outside":[232,223,206]},{"draft":"B","theme":"dark","x":13,"y":345,"sample":[53,52,48],"inside":[68,65,54],"outside":[48,47,45]},{"draft":"B","theme":"dark","x":40,"y":345,"sample":[54,52,48],"inside":[69,65,55],"outside":[48,47,45]},{"draft":"B","theme":"dark","x":67,"y":345,"sample":[54,52,48],"inside":[69,66,55],"outside":[48,47,45]},{"draft":"B","theme":"dark","x":94,"y":345,"sample":[54,52,48],"inside":[70,67,56],"outside":[48,47,45]},{"draft":"B","theme":"dark","x":121,"y":345,"sample":[54,52,48],"inside":[71,67,56],"outside":[48,47,45]},{"draft":"B","theme":"dark","x":148,"y":345,"sample":[54,53,48],"inside":[71,68,57],"outside":[48,47,45]},{"draft":"B","theme":"dark","x":176,"y":345,"sample":[54,53,49],"inside":[72,69,58],"outside":[48,47,45]},{"draft":"B","theme":"dark","x":203,"y":345,"sample":[55,53,49],"inside":[73,69,58],"outside":[48,47,45]},{"draft":"B","theme":"dark","x":230,"y":345,"sample":[55,53,49],"inside":[73,70,58],"outside":[48,47,45]},{"draft":"B","theme":"dark","x":257,"y":345,"sample":[55,53,49],"inside":[74,70,59],"outside":[48,47,45]},{"draft":"B","theme":"dark","x":284,"y":345,"sample":[55,53,49],"inside":[74,70,59],"outside":[48,47,45]},{"draft":"B","theme":"dark","x":311,"y":345,"sample":[55,53,49],"inside":[68,65,56],"outside":[48,47,45]}]')
AMADA_EDGE_INWARD={(r['draft'],r['theme'],r['x'],r['y']):tuple(r['inside']) for r in AMADA_EDGE_COLOR_FIXTURES}
def amada_edge_source_mesh(g,index):
 m=g['meshes'][index];name,material=AMADA_EDGE_SOURCE[index]
 need(m['path']==[index] and m['name']==name and m['material']==material and m['owner'] is None and m['side']==0 and m['visible'] is True and m['ancestorVisible'] is True and m['transparent'] is False and m['glazing'] is False and m['opacity']==1 and type(m['uuid'])is str and bool(m['uuid']),'exact passive opaque source AMADA silhouette mesh/path/material')
 return m
def amada_edge_owns(hit,m,index):
 return hit is not None and hit['mesh']==index and hit['name']==m['name']and hit['uuid']==m['uuid']
def amada_edge_blend(pixel,inside,outside,theme,edge,view,X,Y):
 need(view in AMADA_DRAFT_TOP and theme in ('light','dark') and (Y,edge)in ((105,'top'),(345,'bottom')) and type(X)is int and X in (AMADA_DRAFT_TOP[view]if Y==105 else AMADA_DRAFT_BOTTOM),'exact independent source silhouette native palette key')
 # Source-material shade is bound to the exact independently observed
 # native inward pixel at this same source-owned view and sample. One
 # 8-bit channel of quantization is allowed; arbitrary co-forged inward
 # color and edge interpolation cannot select their own reference palette.
 ref=AMADA_EDGE_INWARD[view[-1],theme,X,Y]
 need(color_distance(inside,ref)<=1,'actual inward source material matches independently retained finite source palette')
 paper=matte_palette(theme)
 need(outside==paper,'exact adjacent outward native source matte at independently empty silhouette neighbor')
 d=[q-p for q,p in zip(inside,paper)];b=[q-p for q,p in zip(pixel,paper)];n=sum(v*v for v in d)
 separation={('light','top'):60,('dark','top'):150,('light','bottom'):110,('dark','bottom'):14}[theme,edge]
 need(n>0 and color_distance(inside,paper)>=separation,'native inward same-source opaque pixel must visibly differ from exact matte in finite source material/theme')
 alpha=sum(v*w for v,w in zip(d,b))/n
 residual=max(abs(v-alpha*w)for v,w in zip(b,d))
 lo,hi,err={('light','top'):(.46,.51,3),('dark','top'):(.49,.51,4),('light','bottom'):(.24,.34,1),('dark','bottom'):(.25,.36,1)}[theme,edge]
 need(lo<=alpha<=hi and residual<=err and min(alpha,1-alpha)>0,'exact actual paired native source silhouette color blend, not matte or arbitrary RGB')
 return True
def amada_narrow390_draft_silhouette(im,other,clip,c,g,view):
 need(view in AMADA_DRAFT_TOP and im.size==other.size==(325,361)and clip==[25,241,350,602]and c['kind']=='desk'and c['rendererCanvas']==DESK and c['pixelRatio']==1 and c['backing']==[325,360]and [c['rect'][k]for k in ('x','y','width','height')]==[25,241.921875,325,360],'exact finite narrow390 source draft geometry and actual native raster enclosure')
 rx,ry=c['rect']['x'],c['rect']['y'];dx=math.floor(rx+.5)-rx;dy=math.floor(ry+.5)-ry
 need((dx,dy)==(0,.078125),'exact native fractional CSS to rounded 1:1 compositor origin')
 latticeX=tuple(int((i+.5)*im.width/12)for i in range(12));need(latticeX==AMADA_DRAFT_BOTTOM,'exact independent source lattice columns')
 meshes={i:amada_edge_source_mesh(g,i)for i in AMADA_EDGE_SOURCE}
 # Exact source world geometry, not a raster-inferred source boundary.
 for i,m in meshes.items():
  projected=[project(c,point(m['matrix'],m['position'][k:k+3]))[1]for k in range(0,len(m['position']),3)]
  edge=min(projected)if i else max(projected);row=105 if i else 345
  need(abs(edge-(346.5132656755358 if i else 586.0611819456815))<=1e-8 and clip[1]+row-dy<edge<clip[1]+row+1-dy,'independent source edge crosses exact snapped native pixel footprint')
 candidates={}
 offsets=((3/8,1/8),(7/8,3/8),(1/8,5/8),(5/8,7/8))
 for Y,edge in ((105,'top'),(345,'bottom')):
  for X in latticeX:
   sx,sy=clip[0]+X+.5,clip[1]+Y+.5
   if nearest(c,g,sx,sy) is not None:continue
   h=[nearest(c,g,clip[0]+X+ox-dx,clip[1]+Y+oy-dy)for ox,oy in offsets]
   if edge=='top'and h[:2]==[None,None]and h[2] is not None and h[2]['mesh']in (2,89)and amada_edge_owns(h[2],meshes[h[2]['mesh']],h[2]['mesh'])and amada_edge_owns(h[3],meshes[h[2]['mesh']],h[2]['mesh']):
    candidates[X,Y]=h[2]['mesh']
   elif edge=='bottom'and h[1:]==[None,None,None]and amada_edge_owns(h[0],meshes[0],0):candidates[X,Y]=0
 want={(X,105):(89 if X==311 else 2)if view=='draftA'else(2 if X==13 else 89)for X in AMADA_DRAFT_TOP[view]}
 want.update({(X,345):0 for X in AMADA_DRAFT_BOTTOM})
 need(candidates==want,'exact complete independently derived narrow390 silhouette lattice roster, no pixel-color prefilter')
 for (X,Y),index in candidates.items():
  sx,sy=clip[0]+X+.5,clip[1]+Y+.5;direction=1 if Y==105 else -1;edge='top'if direction==1 else'bottom';m=meshes[index]
  need(nearest(c,g,sx,sy-direction*.5) is None and nearest(c,g,sx,sy-direction) is None and all(amada_edge_owns(nearest(c,g,sx,sy+direction*f),m,index)for f in (.5,1)),'exact independent outer empty and inward same-source silhouette-neighbor rays')
  if edge=='top':need(im.getpixel((X,Y+direction))==other.getpixel((X,Y+direction)),'exact same matched opaque source package inward paint in both native themes')
  for theme,png in (('light',im),('dark',other)):
   amada_edge_blend(png.getpixel((X,Y)),png.getpixel((X,Y+direction)),png.getpixel((X,Y-direction)),theme,edge,view,X,Y)
 return set(candidates)


def image_verify(root,row,snap,transport,expected,geometry=None,geometryBefore=None,pair=None,pairGeometry=None):
 im=image_bytes(root,row);a,z=snap[row['nativeBefore']],snap[row['nativeAfter']];unchanged(a,z,'actual captured image no source write')
 need(a['page']==z['page']==row['page']and a['loader']==z['loader']and a['frame']==z['frame']and a['documentToken']==z['documentToken']and a['executionContext']==z['executionContext']and a['theme']==z['theme'] and a['ordinal']<z['ordinal'] and a['scroll']==z['scroll'] and row['originalScroll']==row['restoredScroll'],'current actual compositor document/theme and restored source scroll')
 p,d,ev=doc(transport,a)
 k=row['kind'];q=row.get('detail',{});theme=a['theme']
 if k!='table':
  source_image_owner(q,row['selector']);
  r=q['rect'];need(q['theme']==theme and row['clip']==[max(0,math.floor(r['x'])),max(0,math.floor(r['y'])),math.ceil(r['x']+r['width']),math.ceil(r['y']+r['height'])],'exact native source owner crop enclosure')
 else:
  r=row['actual'];need(r['ownerTag']=='SECTION'and 'amda-scroll'in r['ownerClass'].split()and r['ownerConnected']is True and r['ownerTable']in('amda-seam-record-table','amda-seam-summary-table','amda-seam-edge-table')and r['documentOwner']is True,'exact actual record table scroll owner')
  table_outer_clip(row,r)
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
   tex=[m['texture']for m in geometry['meshes']if m.get('texture')is not None];need(len(tex)==91 and len({t['texture']for t in tex})==91 and len({t['call']['ordinal']for t in tex})==91,'exact unique source mesh texture and actual text call roster')
   cs=read(pathlib.Path(root).parent/'scan.json');site=next(x for x in cs if x['phase']=='trayLabel');need(any(p['requests'][i]['url']==p['origin']+site['file']and p['requests'][i]['type']=='Script'and p['bodies'][i]['sha256']==site['sha256']for i in d['ids']),'actual tray label painter exact same observed compiled document module body')
   for t in tex:
    call=t['call'];need(call['documentToken']==a['documentToken'] and type(call['ordinal'])is int and 0<call['ordinal']<a['ordinal']and type(call['time'])in(int,float)and math.isfinite(call['time'])and call['time']<=a['time'],'actual source texture current document and pre-image chronology');source_stack(call['stack'],cs,'trayLabel','desk',p['origin'])
   if row['name'].endswith('-cards')and a['client'][0]>=1000:need(texture_projected(im,row['clip'],c,geometry,expected),'actual projected full desktop source label texture roster')
  elif c['asset']=='history':need(history_texture_projected(im,row['clip'],c,geometry,expected),'actual original installed no embedded image textures')

  distributed={};background={};clip=row['clip'];other,other_theme=exact_pair_image(root,row,pair,geometry,pairGeometry,snap);near=[];label=floating_label_check(root,row,q,a,z,c,expected);covered=0
  edges=set()
  if theme=='light' and kind=='desk' and a['client'][0]==375 and row['name']in ('light-desk-draftA','light-desk-draftB'):
   edges=amada_narrow390_draft_silhouette(im,other,clip,c,geometry,row['name'].rsplit('-',1)[1])
  for i in range(12):
   for j in range(12):
    X=min(im.width-1,max(0,int((i+.5)*im.width/12)));Y=min(im.height-1,max(0,int((j+.5)*im.height/12)));p=im.getpixel((X,Y));sx=X+clip[0]+.5;sy=Y+clip[1]+.5;group=(i//4,j//4)
    if (X,Y)in edges:continue # exact source-owned mixed silhouette, not pure background
    if label_pixel_owned(label,sx,sy,p,theme):covered+=1;continue
    hit=nearest(c,geometry,sx,sy);nonmatte=max(abs(x-y)for x,y in zip(p,palette))>=12
    if hit:
     mesh=geometry['meshes'][hit['mesh']]
     need(mesh['glazing']is False and mesh['transparent']is False,'exact original/source opaque AMADA geometry');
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
 elif k=='photo':
  photo_verify(im,row,q,p,d,expected)
 elif k=='file':
  need(q['input']['id']=='amda-seam-file'and q['input']['type']=='file'and q['input']['tag']=='INPUT'and contains([q['rect'][k]for k in ('x','y','width','height')],q['input']['rect'],1),'actual complete native contained chooser image')
 return im
def verify_preassert(pre,images):
 need(pre and all(x.get('bbox')for x in pre),'complete retained preassert native source bounds')
 for image in images:
  if image['kind']=='table':
   name=image['name'].rsplit('-',1)[0];q=[x for x in pre if x['name']==name and x['page']==image['page']]
   need(len(q)==1 and q[0]['owner']['tag']=='TR','exact retained native table row preassert')
   r=q[0]['bbox'];a=image['actual']['rowRect'];need(r['y']==a[1]and r['height']==a[3]and r['y']>=0 and r['y']+r['height']<=q[0]['owner']['client'][1],'exact visible native table row preassert before tile')
   tile=[x for x in pre if x['name']==image['name']+':tile'and x['page']==image['page']];need(len(tile)==1,'exact retained tile-specific native owner and row bounds before assertion');t=tile[0];o=t['owner'];a=image['actual'];need(o['tag']=='SECTION'and o['dimensions']==image['dimensions']and o['clientTop']==image['rowContent']['clientTop']==0 and o['client']==q[0]['owner']['client'] and [o['rect'][k]for k in ('x','y','width','height')]==a['rect'] and [t['bbox'][k]for k in ('x','y','width','height')]==a['rowRect'],'exact per-tile actual native source owner/row coordinates and recorded sizing')
   table_vertical_bounds(image['dimensions'],a,image['rowContent'],a['ownerTable']=='amda-seam-record-table');exact_table_pixel_clip(image['dimensions'],a,image['clip'],*o['client'])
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
 expected={p for p in files if p==ENTRY or re.search(r'\.m?js$',p)}|{amada_scoped_css(graph)}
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
  marker=[name for name,tokens in [('documentary',('legacy visual poses can be previewed.','Original metric GLB loaded')),('desk',('Detached fictional seam comparison base','Matched locus edge')),('state',('Saved fictional seam revision','amada-fictional-seam-report-')),('vendor',('THREE.GLTFLoader:','is missing URI and bufferView'))]if all(t in text for t in tokens)]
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

def cycle_oracle():
 cases=[];seen=set()
 def add(v):
  k=tuple(v)
  if k not in seen:seen.add(k);cases.append(v)
 for start in range(40):
  for length in range(41):
   v=[1]*40
   for k in range(length):v[(start+k)%40]=0
   add(v)
 for phase in range(40):
  for period in range(2,11):add([int((i+phase)%period==0)for i in range(40)])
 seed=0x2a53a7b1
 for _ in range(128):
  v=[]
  for i in range(40):seed=(1664525*seed+1013904223)&0xffffffff;v.append((seed>>29)&1)
  add(v)
 digest=hashlib.sha256()
 for i,A in enumerate(cases):
  B=cases[-1-i];a,b=stats(A),stats(B)
  digest.update((canonical([A,B,a['covered'],a['gapRuns'],a['longestGap'],b['covered'],b['gapRuns'],b['longestGap']])+'\n').encode())
 need(len(cases)==1744 and digest.hexdigest()=='a5f831df60965968651f84995b4fe4cd288f66b2167367748bac56ead2938d61','exact independent finite cyclic pattern family')
 return dict(tested=len(cases),digest=digest.hexdigest(),siteCount=40,possibility='2^80 binary pairs; component oracle and finite boundary cases, not exhaustive')
PRIOR_RUN=53090144360
PRIOR_HEAD='57c2a1ff7b781fe251f2cf588ab2071c6dce387a'
PRIOR_BRANCH='equipment/qa-08-08-amada-wl300a-first-ad8305'
PRIOR_TREE='d21851a44dc7ad670417278e0a8e70078921ffee'
PRIOR_ROSTER={'jobs': '91c2662cb4b9106b70218b6d394d6f96c51d763f127c5efeed4579beb28d764c', 'artifacts': '08e84396c4b513835daaddc55bedf0980b8000e2524897748a8fb0746d15a859', 'archives': {'normal': {'bytes': 1051301, 'sha256': '48233484197a53edd735961b746511b753f74b406c99d0bd37ae9bfbc65ee835', 'members': {'build.log': '5e260b1b23a40058c669bd5fcec057b52c7f7cd3adfafec89670de766ff79871', 'built-index.json': 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', 'artifact-inventory.json': 'c903166fe4dd6e1b3c81faafc6d4de5fc1a71407348fd1a19d80ed8dae985be5', 'compiled/GLTFLoader.DEQ_xH2x.js': '6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61', 'compiled/candidate-ast.json': '56a9600148ea33f7378cc4e70fa0ed17198528767e5f79c1d847f12ba534d1cb', 'compiled/candidate-manifest.json': '40cd5ceb4b96208f86537f4a91218e598ff30ca0c612768b9f02254b0fd6093b', 'compiled/manifest.json': '0b104384108cbb5b9ec01e06c0c3932ae410f6c7f4ffbf9fbfafe1fb1e416ed4', 'compiled/raw/_astro/BufferGeometryUtils.C2ZuqmFE.js': '842576b816fba24b02d11ed499e3c7f2324f7e29f2199378d4f0186fba0fe756', 'compiled/raw/_astro/GLTFLoader.DEQ_xH2x.js': '6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61', 'compiled/raw/_astro/OrbitControls.CvX0IEyR.js': 'd20c640b253542cc3d6129318e630882509a26c1a124cd535ff1bb9f54592367', 'compiled/raw/_astro/SiteSearch.CyoqXoau.js': 'b0443caa1abeda3d01b5a6136280dc3d8bcbacaf0a3ae6957de0c5dcce6a25f2', 'compiled/raw/_astro/client.BpK0GUeu.js': '50dc7a81b2ad3ba8718ee9cf2f147ab24e656e5c195bae618818f9409eadfe10', 'compiled/raw/_astro/hooks.module.Dtm_W4Ov.js': '017eca431873ef79f0a62bb0d9fccaf3470b7cf0df4f5922b14d24724030b703', 'compiled/raw/_astro/jsxRuntime.module.DyQSt29u.js': '898f3389e9e229ae80912ebc36d60c1f55aba4736607721bdccd954596c55089', 'compiled/raw/_astro/preact.module.D9mvYqus.js': 'ca08e347d1ff3bc2a791fe755bc34c5de216d70d907798f54f7a61afacc1bbc3', 'compiled/raw/_astro/preload-helper.BlTxHScW.js': '1a526fef747c3ce4f3c9dd4b3191886606ffb0447dfd46fb875e565f8381108b', 'compiled/raw/_astro/review.astro_astro_type_script_index_0_lang.BiMmzt2r.js': '606a42ac6b21445fa9bbc5129ab1825fd37953b678c683a5cce088839d8c213b', 'compiled/raw/_astro/signals.module.B3kLpxlL.js': 'fe6b61f48267a414ecdde88131c89cfc708b0c684c2fdb84b547061e97b259fd', 'compiled/raw/_astro/three.core.NlUKceL7.js': '892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d', 'compiled/raw/_astro/three.module.CPZQEbcc.js': '4d966fc820e18b797a4ce41d1dd266e8cdae2b224dc604ad7589277822a563ef', 'compiled/raw/scripts/theme.js': 'fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9', 'compiled/raw/scripts/viewer-theme.js': 'abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6', 'compiled/raw/simulations/equipment/08-08/review/index.html': '2a48fd464559a2b75264901de31f48b5b8752d21a196e78e2cf2134c64dd08c2', 'compiled/raw-manifest.json': '669a85a37c4af2b836cf9e9a8373a91f4d2bb213f721916e0163b6d3350dd919', 'compiled/retention-status.json': 'b8ade906d6e6e547438748a06f802a6cf4869916d1644cda41dc693858e8c506', 'compiled/review.astro_astro_type_script_index_0_lang.BiMmzt2r.js': '606a42ac6b21445fa9bbc5129ab1825fd37953b678c683a5cce088839d8c213b', 'compiled/route-graph.json': '4391649105032677ac7193e682c3f41ec3ffcfec9b15d8acc6080421c5558542', 'expected22.json': '072e315676d9869ecc3d854ecd3d30644d38dff0bf06feed4b8f5a74942be596', 'expected24.json': '072e315676d9869ecc3d854ecd3d30644d38dff0bf06feed4b8f5a74942be596', 'first-natural-event.json': '886ec36495d2f9f19c3c13a509cad86569c4f1be0a6a167d54af63a75942ebe9', 'graph.json': '92dbb8f217cf880a5f32accb00eaa50f4a69a35e67863ca554e851af5351fd18', 'lineage.json': '356ca2d9f95fd5747874641297357aa9408a04f7d01d79d1f320c46ebee9555b', 'node22.txt': 'bf858723f13b5c583ba79ce46e4812e300122960b425a935d7facd7d95eb4d7a', 'minifier-fixture.json': '337f83ffbcae58c26f8a18a494c49cd27b3175daf69f7817e58b793fa8c7d582', 'node24.txt': 'b97641592daa193e7ff61a44969dabe6aeff702ee4a0e12ca0c53760af079466', 'original22.tap': '6acf38e3cb2b5e4955658f27cebac364e202487e37ed98865691cf2ef1aee176', 'original24.tap': '9254358952f177b71bdc54404b1b2be916bb15849c0e198ef15265e08e181848', 'runner.json': 'a806844aeeba4c479d7aec0fdff2e46e3b5c89fe328367cedee32198dea0583c', 'scan.json': '5c5124927443a8fa659e982a69cd9b18a15da2ff074276e9a613ab7e7ca89832', 'scan22-selftest.json': 'abcb1bce25c1beae3c57827215f7bf0402250242aafb99dcb673a9262bc4fb40', 'source-pins.json': '0304f914b886f658462cf0ad7745ff9e4fbed1f7307902907bd72dbc38aef596', 'scan24-selftest.json': 'abcb1bce25c1beae3c57827215f7bf0402250242aafb99dcb673a9262bc4fb40', 'source22.tap': '12e02a92d4e0a685c1738370496b8ff97721e09e71e45cc644b154f473661322', 'source24.tap': 'ab1093883b6e0f0103bc180b07285789a5a7a3f05674be40f0428ef1d15835f4'}}, 'strict': {'bytes': 354619, 'sha256': '2ccb4e4156f23e82a830a874db09c3015deb2d2afa46a50952e9d01b91f3ab2c', 'members': {'build.log': '029621bf927abb04cabbb2ccce546572c704a6e5357db45c21ee4a4542bda6f1', 'built-index.json': 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', 'compiled/GLTFLoader.DEQ_xH2x.js': '6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61', 'compiled/candidate-ast.json': '56a9600148ea33f7378cc4e70fa0ed17198528767e5f79c1d847f12ba534d1cb', 'compiled/candidate-manifest.json': '40cd5ceb4b96208f86537f4a91218e598ff30ca0c612768b9f02254b0fd6093b', 'compiled/manifest.json': '0b104384108cbb5b9ec01e06c0c3932ae410f6c7f4ffbf9fbfafe1fb1e416ed4', 'compiled/raw/_astro/BufferGeometryUtils.C2ZuqmFE.js': '842576b816fba24b02d11ed499e3c7f2324f7e29f2199378d4f0186fba0fe756', 'compiled/raw/_astro/GLTFLoader.DEQ_xH2x.js': '6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61', 'compiled/raw/_astro/OrbitControls.CvX0IEyR.js': 'd20c640b253542cc3d6129318e630882509a26c1a124cd535ff1bb9f54592367', 'compiled/raw/_astro/SiteSearch.CyoqXoau.js': 'b0443caa1abeda3d01b5a6136280dc3d8bcbacaf0a3ae6957de0c5dcce6a25f2', 'compiled/raw/_astro/client.BpK0GUeu.js': '50dc7a81b2ad3ba8718ee9cf2f147ab24e656e5c195bae618818f9409eadfe10', 'compiled/raw/_astro/hooks.module.Dtm_W4Ov.js': '017eca431873ef79f0a62bb0d9fccaf3470b7cf0df4f5922b14d24724030b703', 'compiled/raw/_astro/jsxRuntime.module.DyQSt29u.js': '898f3389e9e229ae80912ebc36d60c1f55aba4736607721bdccd954596c55089', 'compiled/raw/_astro/preact.module.D9mvYqus.js': 'ca08e347d1ff3bc2a791fe755bc34c5de216d70d907798f54f7a61afacc1bbc3', 'compiled/raw/_astro/preload-helper.BlTxHScW.js': '1a526fef747c3ce4f3c9dd4b3191886606ffb0447dfd46fb875e565f8381108b', 'compiled/raw/_astro/review.astro_astro_type_script_index_0_lang.BiMmzt2r.js': '606a42ac6b21445fa9bbc5129ab1825fd37953b678c683a5cce088839d8c213b', 'compiled/raw/_astro/signals.module.B3kLpxlL.js': 'fe6b61f48267a414ecdde88131c89cfc708b0c684c2fdb84b547061e97b259fd', 'compiled/raw/_astro/three.core.NlUKceL7.js': '892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d', 'compiled/raw/_astro/three.module.CPZQEbcc.js': '4d966fc820e18b797a4ce41d1dd266e8cdae2b224dc604ad7589277822a563ef', 'compiled/raw/scripts/theme.js': 'fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9', 'compiled/raw/scripts/viewer-theme.js': 'abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6', 'compiled/raw/simulations/equipment/08-08/review/index.html': '2a48fd464559a2b75264901de31f48b5b8752d21a196e78e2cf2134c64dd08c2', 'compiled/raw-manifest.json': '669a85a37c4af2b836cf9e9a8373a91f4d2bb213f721916e0163b6d3350dd919', 'compiled/retention-status.json': 'b8ade906d6e6e547438748a06f802a6cf4869916d1644cda41dc693858e8c506', 'compiled/review.astro_astro_type_script_index_0_lang.BiMmzt2r.js': '606a42ac6b21445fa9bbc5129ab1825fd37953b678c683a5cce088839d8c213b', 'compiled/route-graph.json': '4391649105032677ac7193e682c3f41ec3ffcfec9b15d8acc6080421c5558542', 'graph.json': '92dbb8f217cf880a5f32accb00eaa50f4a69a35e67863ca554e851af5351fd18', 'lineage.json': '356ca2d9f95fd5747874641297357aa9408a04f7d01d79d1f320c46ebee9555b', 'minifier-fixture.json': '337f83ffbcae58c26f8a18a494c49cd27b3175daf69f7817e58b793fa8c7d582', 'scan.json': '5c5124927443a8fa659e982a69cd9b18a15da2ff074276e9a613ab7e7ca89832', 'source-pins.json': '0304f914b886f658462cf0ad7745ff9e4fbed1f7307902907bd72dbc38aef596'}}}}
PRIOR_MARK={'prior':'exact failed prebrowser history','run':PRIOR_RUN}
def model_graph_successor(old,current):
 # Exact old source publication is unchanged. The only difference in the
 # current independently parsed dependency graph is the two now-discovered
 # source-owned frozen registry paths and edges at the genuine emitted call.
 parent='/_astro/review.astro_astro_type_script_index_0_lang.BiMmzt2r.js'
 new=copy.deepcopy(old);need(old['entry']==ENTRY and len(old['files'])==39 and parent in old['files'],'exact prior actual incomplete source graph')
 roster=[('/equipment/08-08/amada-wl-300a.glb','direct',109332,'7c6bffb6122b9e955d5e1f36f54146329316818ee63d7dbca7abd9954f0a437f',17151),('/simulations/crystal-palace/working-models/08-08.glb.gz','history',74251,'72f4dcfe4c206fbbdb6a754e66f93cd95f43cb1d26ea9b37ad11bcf7f14d6ae0',17337)]
 for path,key,count,digest,col in roster:
  need(path not in new['files'],'prior native browser not reached; missing exact model edge')
  e=dict(raw=path,kind='explicit-loader',loaderMethod='fetch',assetKey=key,registrySha256=digest,line=0,column=28217,callStartLine=0,callStartColumn=28211,callEndLine=0,callEndColumn=28223,registryLine=0,registryColumn=col,functionSha256='ae79d848fd0efdddca4c685ef67a421f096594850dfe8472d67849cba4f0f141',parent=parent,path=path,url=path)
  new['files'][parent]['edges'].append(e);new['files'][path]=dict(bytes=count,sha256=digest,edges=[])
 need(new==current and len(current['files'])==41,'exact same prior publication plus only the two independently parsed owned model edges and exact source files')
 return True
def prior_history(root,current):
 root=pathlib.Path(root);current=current if isinstance(current,zipfile.Path)else pathlib.Path(current)
 need({p.name for p in root.iterdir()}=={'run.json','jobs.json','artifacts.json','normal.zip','strict.zip'},'exact retained first official historical root')
 r=read(root/'run.json');need(r['id']==PRIOR_RUN and r['head_sha']==PRIOR_HEAD and r['head_branch']==PRIOR_BRANCH and r['event']=='push'and r['status']=='completed'and r['conclusion']=='failure'and r['run_attempt']==1,'exact historical first natural failed run')
 j=read(root/'jobs.json');jobs=j['jobs'];need(j['total_count']==len(jobs)==14 and len({q['id']for q in jobs})==14 and {q['name']for q in jobs}=={'strict-union',*['capture ('+c+')'for c in CASES]} and all(q['run_id']==PRIOR_RUN and q['run_attempt']==1 and q['head_sha']==PRIOR_HEAD and q['head_branch']==PRIOR_BRANCH and q['status']=='completed'and q['conclusion']=='failure'for q in jobs),'all thirteen capture and strict exact official prior RED')
 normal=lambda rows:SHA(json.dumps(sorted(rows,key=lambda q:q['name']),sort_keys=True,separators=(',',':')).encode())
 rows=[dict(id=q['id'],name=q['name'],status=q['status'],conclusion=q['conclusion'],steps=[{k:t[k]for k in ('name','status','conclusion')}for t in q['steps']])for q in jobs]
 need(normal(rows)==PRIOR_ROSTER['jobs'],'exact prior jobs and step identities/statuses')
 a=read(root/'artifacts.json');ar=a['artifacts'];need(a['total_count']==len(ar)==14 and len({q['id']for q in ar})==14 and {q['name']for q in ar}=={'amada-0808-strict-union',*['amada-0808-'+c for c in CASES]},'exact prior fourteen official artifacts')
 need(normal([{k:q[k]for k in ('id','name','size_in_bytes','digest')}for q in ar])==PRIOR_ROSTER['artifacts'],'exact prior artifact IDs, names, lengths and official digests')
 for name in ('normal','strict'):
  raw=(root/(name+'.zip')).read_bytes();v=PRIOR_ROSTER['archives'][name];need((len(raw),SHA(raw))==(v['bytes'],v['sha256']),'exact prior official '+name+' raw bytes')
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   members=z.namelist();need(len(members)==len(set(members))and set(members)==set(v['members'])and z.testzip()is None and all(not q.startswith('/')and '..'not in pathlib.PurePosixPath(q).parts for q in members),'exact original prior archive members and CRC')
   need(all(SHA(z.read(q))==v['members'][q]for q in members),'every exact retained prior member digest')
   line=json.loads(z.read('lineage.json'));need(line['base']==BASE and line['baseTree']==BASE_TREE and line['sourceCommit']==OLD_SOURCE_COMMIT and line['sourceTree']==OLD_SOURCE_TREE and line['qa']==PRIOR_HEAD and line['qaTree']==PRIOR_TREE,'exact immutable historical source and failed QA')
   need(z.read('built-index.json')==b'' and not any(q.startswith('browser/')for q in members) and 'union.json'not in members,'exact prior prebrowser RED and empty build-index, not native result')
   need(z.read('source-pins.json')==(current/'source-pins.json').read_bytes() and z.read('scan.json')==(current/'scan.json').read_bytes() and z.read('minifier-fixture.json')==(current/'minifier-fixture.json').read_bytes(),'unchanged original source, emitted sites and minifier after QA-only correction')
   need(all(z.read(q)==(current/q).read_bytes()for q in members if q.startswith('compiled/')and q!='compiled/route-graph.json'),'exact old and current compiled raw bytes and unchanged native AST site manifest')
   old=json.loads(z.read('graph.json'));now=json.loads((current/'graph.json').read_text());need(old==json.loads(z.read('compiled/route-graph.json'))and now==json.loads((current/'compiled/route-graph.json').read_text()) and model_graph_successor(old,now),'exact independently parsed current graph correction')
   built=json.loads((current/'built-index.json').read_text());pins={q['path']:q for q in json.loads((current/'source-pins.json').read_text())}
   for path in ('/equipment/08-08/amada-wl-300a.glb',HISTORY_PATH):
    row=built[path];record=now['files'][path];source=row['source'];pin=pins['public'+path]
    need({k:row[k]for k in ('bytes','sha256','edges')}==record and source=={'path':'public'+path,'git':pin['git'],'bytes':pin['bytes'],'sha256':pin['sha256']},'exact corrected current build-index model source bytes')
   if name=='normal':
    natural=json.loads(z.read('first-natural-event.json'));need(natural=={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':PRIOR_HEAD,'ref':'refs/heads/'+PRIOR_BRANCH},'exact prior first natural push')
    run=json.loads(z.read('runner.json'));need(run['QA_CASE']=='normal'and run['GITHUB_RUN_ID']==str(PRIOR_RUN)and run['GITHUB_SHA']==PRIOR_HEAD and run['GITHUB_RUN_ATTEMPT']=='1'and run['GITHUB_REF']=='refs/heads/'+PRIOR_BRANCH,'exact prior runner identity')
    inv=json.loads(z.read('artifact-inventory.json'));need(inv['runner']==run and inv['files']=={q:{'bytes':len(z.read(q)),'sha256':SHA(z.read(q))}for q in members if q!='artifact-inventory.json'},'exact historical prebrowser inventory')
    for version in ('22','24'):
     tap=z.read('source'+version+'.tap').decode();orig=z.read('original'+version+'.tap').decode()
     need(re.search(r'^# tests 56$',tap,re.M)and re.search(r'^# pass 56$',tap,re.M)and re.search(r'^# fail 0$',tap,re.M)and re.search(r'^# pass 3$',orig,re.M)and re.search(r'^# fail 0$',orig,re.M),'exact original prior dual source and legacy passes')
     need(z.read('expected'+version+'.json')==(current/'expected24.json').read_bytes(),'unchanged exact historical and current source geometry oracle')
   else:need(not {'expected24.json','jobs.json','union.json'}&set(members),'exact prior strict stopped at independent build-index, no aggregate')
 return dict(PRIOR_MARK)
PRIOR2_RUN=53092097793
PRIOR2_HEAD='2dfa2e5094b391a7b920d6d5a62d8db92892645e'
PRIOR2_TREE='1401f26ba1c6e4997933ca4cd5d423dd6fc9082a'
PRIOR2_BRANCH='equipment/qa-08-08-amada-wl300a-second-ad8305'
PRIOR2_ROSTER={'jobs': '583a23f820752453b39fe18eca3574b3a15b98866f34631d4376618b08975cd8', 'artifacts': '2578408085c9048dc03b100552f0cb872b1e833675c3de970cd03e0070cb7290', 'archives': {'normal': {'bytes': 8218309, 'sha256': '8251ddf0ca81fab2ca427aa2b364881e8ee2b1fda0106ad0619902dc83952dfa', 'members': {'artifact-inventory.json': 'c02128367f2e3b71449de6675b0bcdd5031edcb21e5e9fbe1444ea4a222528e8', 'browser/downloads.json': 'a80a49232647dd6767a5899211c92a3305d3e398a9f7697f9fcb85df4ea0dc5a', 'browser/failure-cleanup.json': '03c272147b749a87067c88f414e861c7165620fb6417b31a4f08fdf35be09fb2', 'browser/actions.json': '6558ec1333744944235a42b0691654212d99d57070be58c7c7117e1962d2d3fa', 'browser/files.json': '37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570', 'browser/focus-controls.json': '37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570', 'browser/geometry.json': 'b445e2dc7b7d245f358cd0ba699dd912fd170ba72fc8edb4c942fb000e631a81', 'browser/images.json': '37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570', 'browser/layout.json': '37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570', 'browser/normal-report.bin': '3a447511622ae659ab870250f04589ae4c691b5a59a17ce6707ab4d002a8fb33', 'browser/normal-state.bin': 'dc27ca8e3ffcbc05859e4f0c89bf301ebb9be93b11a7e88b0186d9ec5cc6ced4', 'browser/preassert.json': '6512336a2957471d2534ff6ca42435e407abc442f538ffae3d0c2c466f9f63a5', 'browser/rays.json': '3f88cb7bf314ba273538937af81b3cf33af5e2cbac989c83a5b2c82e2c45daa3', 'browser/roles.json': '37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570', 'browser/snapshots.json': '7135c758d03e5c4d76a3a87fd4ab59f34eea5848ea76966da7468eacff26e9ad', 'browser/status.json': '585e4400c0e20f42cc51d6bf64a44e21cf241c2096908634fa6a3d212d116755', 'browser/transport.json': 'eb9f3c69420b960802628dab1d170e07d9cda6630279b9dfddfc5bbf7b851894', 'browser-selftest.json': '7da93ccff5ae750d0b2235e8359b9a26b09c925e9e4ad91d73d1817abed40512', 'browser.log': '3ef224e463e78af6b174c4f344cc229c31a72096f7149021c72c390f8ca3b661', 'build.log': '6342b39b803cfd42d85b1225c55fe08d8e5034222c362c8089c4e36aa2748207', 'chrome.txt': '1b760db0cb2585be77acb82d52f9d56bd22b3afdf9b91ba7532aa3bbc724b71f', 'built-index.json': '702a633582eeb472a994f831a4141f1d026b53a482de8d6166aab85716e5009a', 'compiled/GLTFLoader.DEQ_xH2x.js': '6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61', 'compiled/candidate-ast.json': '56a9600148ea33f7378cc4e70fa0ed17198528767e5f79c1d847f12ba534d1cb', 'compiled/candidate-manifest.json': '40cd5ceb4b96208f86537f4a91218e598ff30ca0c612768b9f02254b0fd6093b', 'compiled/manifest.json': '0b104384108cbb5b9ec01e06c0c3932ae410f6c7f4ffbf9fbfafe1fb1e416ed4', 'compiled/raw/_astro/BufferGeometryUtils.C2ZuqmFE.js': '842576b816fba24b02d11ed499e3c7f2324f7e29f2199378d4f0186fba0fe756', 'compiled/raw/_astro/GLTFLoader.DEQ_xH2x.js': '6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61', 'compiled/raw/_astro/OrbitControls.CvX0IEyR.js': 'd20c640b253542cc3d6129318e630882509a26c1a124cd535ff1bb9f54592367', 'compiled/raw/_astro/SiteSearch.CyoqXoau.js': 'b0443caa1abeda3d01b5a6136280dc3d8bcbacaf0a3ae6957de0c5dcce6a25f2', 'compiled/raw/_astro/client.BpK0GUeu.js': '50dc7a81b2ad3ba8718ee9cf2f147ab24e656e5c195bae618818f9409eadfe10', 'compiled/raw/_astro/hooks.module.Dtm_W4Ov.js': '017eca431873ef79f0a62bb0d9fccaf3470b7cf0df4f5922b14d24724030b703', 'compiled/raw/_astro/jsxRuntime.module.DyQSt29u.js': '898f3389e9e229ae80912ebc36d60c1f55aba4736607721bdccd954596c55089', 'compiled/raw/_astro/preact.module.D9mvYqus.js': 'ca08e347d1ff3bc2a791fe755bc34c5de216d70d907798f54f7a61afacc1bbc3', 'compiled/raw/_astro/preload-helper.BlTxHScW.js': '1a526fef747c3ce4f3c9dd4b3191886606ffb0447dfd46fb875e565f8381108b', 'compiled/raw/_astro/review.astro_astro_type_script_index_0_lang.BiMmzt2r.js': '606a42ac6b21445fa9bbc5129ab1825fd37953b678c683a5cce088839d8c213b', 'compiled/raw/_astro/signals.module.B3kLpxlL.js': 'fe6b61f48267a414ecdde88131c89cfc708b0c684c2fdb84b547061e97b259fd', 'compiled/raw/_astro/three.core.NlUKceL7.js': '892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d', 'compiled/raw/_astro/three.module.CPZQEbcc.js': '4d966fc820e18b797a4ce41d1dd266e8cdae2b224dc604ad7589277822a563ef', 'compiled/raw/scripts/theme.js': 'fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9', 'compiled/raw/scripts/viewer-theme.js': 'abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6', 'compiled/raw/simulations/equipment/08-08/review/index.html': '2a48fd464559a2b75264901de31f48b5b8752d21a196e78e2cf2134c64dd08c2', 'compiled/raw-manifest.json': '669a85a37c4af2b836cf9e9a8373a91f4d2bb213f721916e0163b6d3350dd919', 'compiled/review.astro_astro_type_script_index_0_lang.BiMmzt2r.js': '606a42ac6b21445fa9bbc5129ab1825fd37953b678c683a5cce088839d8c213b', 'compiled/retention-status.json': 'b8ade906d6e6e547438748a06f802a6cf4869916d1644cda41dc693858e8c506', 'compiled/route-graph.json': '276cdd3d11958bdef5cb186b3b58398bbe9690ab6d65b39160b49234abb014ef', 'expected22.json': '072e315676d9869ecc3d854ecd3d30644d38dff0bf06feed4b8f5a74942be596', 'expected24.json': '072e315676d9869ecc3d854ecd3d30644d38dff0bf06feed4b8f5a74942be596', 'first-natural-event.json': '0fd90639cca7997cfb8364f28c0c25a1a871ff9878955ef2354666ab4fa5e10c', 'graph.json': 'f44656ff6218c5dabbb6d8ccf3c4c453d600e8039ae9a7241b702f309bbe6278', 'lineage.json': 'e1b6967c0029458eea51b1a8dbc66b328931254e71ca1dec60b38b3e89f1eece', 'minifier-fixture.json': '337f83ffbcae58c26f8a18a494c49cd27b3175daf69f7817e58b793fa8c7d582', 'node22.txt': 'bf858723f13b5c583ba79ce46e4812e300122960b425a935d7facd7d95eb4d7a', 'node24.txt': 'b97641592daa193e7ff61a44969dabe6aeff702ee4a0e12ca0c53760af079466', 'original22.tap': '6786de68207aa5fc1e39d4eb892d7ff76e23135060f0bef835dbd71a544fa16f', 'original24.tap': 'aef885617266ae15677428c1eacc8a5dda15915785bd6a232d7c19b524912201', 'prior/artifacts.json': '4719502d71c8e4a173c040abc1536483037af79c7dc40cc62ce2e579d0bae27e', 'prior/jobs.json': '1db5ca0ca26dc8d3c7eab93b74f66aaa99ab394bcc7ba23b60b9ee256af25e04', 'prior/normal.zip': '48233484197a53edd735961b746511b753f74b406c99d0bd37ae9bfbc65ee835', 'prior/run.json': '2b91df18ffaa7a793fc53e3432c718545d59f512dcb483be4073caa2c7b73e8e', 'prior/strict.zip': '2ccb4e4156f23e82a830a874db09c3015deb2d2afa46a50952e9d01b91f3ab2c', 'prior-verified.json': '57b32d578675650bc92828a4a0d88de3288ebebf010add1c8c9b1e737e6bca7e', 'ray-selftest.txt': 'fe0d193569777a825161285c5978cc7397990dfb56972194964e8cd8b02b560f', 'runner.json': '118fc1dc9904a10986039b7df349191746edf09e61c0d556667d70035c4ecc12', 'scan.json': '5c5124927443a8fa659e982a69cd9b18a15da2ff074276e9a613ab7e7ca89832', 'scan22-selftest.json': '3a4e8cf8e22e5393c4efe53744d4ef56f38f5893f3e317765771200af597c572', 'scan24-selftest.json': '3a4e8cf8e22e5393c4efe53744d4ef56f38f5893f3e317765771200af597c572', 'source-pins.json': '0304f914b886f658462cf0ad7745ff9e4fbed1f7307902907bd72dbc38aef596', 'source22.tap': 'f3468ece36bcba2850e8f5ec9858289d225eb898dd578a8baf5d66e9929dafd8', 'source24.tap': '601283c43b7b811952c26c3ab8ed98f9529cc72850f56fb8c2ac3b2fd69d447e', 'union-selftest.json': '5e61526f58e49ba713871a3588f1875e7eb1c6c771dca76c096965f9aaff4839'}}, 'strict': {'bytes': 2010880, 'sha256': 'd2f761c74c2e9306a46334c8b962cf2424e071b30af44074c9b8d4ae7770cf90', 'members': {'build.log': 'be2a2b654e757140ed00375146b2b6df1b0ccf13f12744013b5fad0a08770c65', 'built-index.json': '702a633582eeb472a994f831a4141f1d026b53a482de8d6166aab85716e5009a', 'compiled/GLTFLoader.DEQ_xH2x.js': '6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61', 'compiled/candidate-ast.json': '56a9600148ea33f7378cc4e70fa0ed17198528767e5f79c1d847f12ba534d1cb', 'compiled/candidate-manifest.json': '40cd5ceb4b96208f86537f4a91218e598ff30ca0c612768b9f02254b0fd6093b', 'compiled/manifest.json': '0b104384108cbb5b9ec01e06c0c3932ae410f6c7f4ffbf9fbfafe1fb1e416ed4', 'compiled/raw/_astro/BufferGeometryUtils.C2ZuqmFE.js': '842576b816fba24b02d11ed499e3c7f2324f7e29f2199378d4f0186fba0fe756', 'compiled/raw/_astro/GLTFLoader.DEQ_xH2x.js': '6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61', 'compiled/raw/_astro/OrbitControls.CvX0IEyR.js': 'd20c640b253542cc3d6129318e630882509a26c1a124cd535ff1bb9f54592367', 'compiled/raw/_astro/SiteSearch.CyoqXoau.js': 'b0443caa1abeda3d01b5a6136280dc3d8bcbacaf0a3ae6957de0c5dcce6a25f2', 'compiled/raw/_astro/client.BpK0GUeu.js': '50dc7a81b2ad3ba8718ee9cf2f147ab24e656e5c195bae618818f9409eadfe10', 'compiled/raw/_astro/hooks.module.Dtm_W4Ov.js': '017eca431873ef79f0a62bb0d9fccaf3470b7cf0df4f5922b14d24724030b703', 'compiled/raw/_astro/jsxRuntime.module.DyQSt29u.js': '898f3389e9e229ae80912ebc36d60c1f55aba4736607721bdccd954596c55089', 'compiled/raw/_astro/preact.module.D9mvYqus.js': 'ca08e347d1ff3bc2a791fe755bc34c5de216d70d907798f54f7a61afacc1bbc3', 'compiled/raw/_astro/preload-helper.BlTxHScW.js': '1a526fef747c3ce4f3c9dd4b3191886606ffb0447dfd46fb875e565f8381108b', 'compiled/raw/_astro/review.astro_astro_type_script_index_0_lang.BiMmzt2r.js': '606a42ac6b21445fa9bbc5129ab1825fd37953b678c683a5cce088839d8c213b', 'compiled/raw/_astro/signals.module.B3kLpxlL.js': 'fe6b61f48267a414ecdde88131c89cfc708b0c684c2fdb84b547061e97b259fd', 'compiled/raw/_astro/three.core.NlUKceL7.js': '892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d', 'compiled/raw/_astro/three.module.CPZQEbcc.js': '4d966fc820e18b797a4ce41d1dd266e8cdae2b224dc604ad7589277822a563ef', 'compiled/raw/scripts/theme.js': 'fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9', 'compiled/raw/scripts/viewer-theme.js': 'abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6', 'compiled/raw/simulations/equipment/08-08/review/index.html': '2a48fd464559a2b75264901de31f48b5b8752d21a196e78e2cf2134c64dd08c2', 'compiled/raw-manifest.json': '669a85a37c4af2b836cf9e9a8373a91f4d2bb213f721916e0163b6d3350dd919', 'compiled/retention-status.json': 'b8ade906d6e6e547438748a06f802a6cf4869916d1644cda41dc693858e8c506', 'compiled/review.astro_astro_type_script_index_0_lang.BiMmzt2r.js': '606a42ac6b21445fa9bbc5129ab1825fd37953b678c683a5cce088839d8c213b', 'compiled/route-graph.json': '276cdd3d11958bdef5cb186b3b58398bbe9690ab6d65b39160b49234abb014ef', 'expected24.json': '072e315676d9869ecc3d854ecd3d30644d38dff0bf06feed4b8f5a74942be596', 'graph.json': 'f44656ff6218c5dabbb6d8ccf3c4c453d600e8039ae9a7241b702f309bbe6278', 'jobs.json': '0f0c57358a083235287b8b3b28978aae7ad0536ed7b843ab88c4fe31b8be90e9', 'lineage.json': 'e1b6967c0029458eea51b1a8dbc66b328931254e71ca1dec60b38b3e89f1eece', 'minifier-fixture.json': '337f83ffbcae58c26f8a18a494c49cd27b3175daf69f7817e58b793fa8c7d582', 'prior/artifacts.json': '4719502d71c8e4a173c040abc1536483037af79c7dc40cc62ce2e579d0bae27e', 'prior/jobs.json': '1db5ca0ca26dc8d3c7eab93b74f66aaa99ab394bcc7ba23b60b9ee256af25e04', 'prior/normal.zip': '48233484197a53edd735961b746511b753f74b406c99d0bd37ae9bfbc65ee835', 'prior/run.json': '2b91df18ffaa7a793fc53e3432c718545d59f512dcb483be4073caa2c7b73e8e', 'prior/strict.zip': '2ccb4e4156f23e82a830a874db09c3015deb2d2afa46a50952e9d01b91f3ab2c', 'scan.json': '5c5124927443a8fa659e982a69cd9b18a15da2ff074276e9a613ab7e7ca89832', 'source-pins.json': '0304f914b886f658462cf0ad7745ff9e4fbed1f7307902907bd72dbc38aef596', 'union.json': 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'}}}}
PRIOR2_MARK={'prior':'exact failed prebrowser and native history','runs':[PRIOR_RUN,PRIOR2_RUN]}
SOURCE_V3_DELTA={'src/pages/simulations/equipment/08-08/review.astro': (16243, '0324a4ca2c30ba2d031b44ec2d06a6c403bd3be1', 'e22c6597e61f73555c7bd2e2de715098be40deae1b8d465d8b223a313c22b7c3'), 'tests/equipment-08-08-review-geometry.test.mjs': (15238, '849bd7e85b37303e349ba58f899aec4844173563', 'ed885a50081c0b75bd750efd9a5abe588eb62c271b104f7b28d49a17c41eb5f4'), 'docs/equipment-development/08-08-review.md': (8060, 'caa560f011615008edaf4a485138e79df7f26ecc', '0c0835caf3cb944c09fad8e1811dadb9f386775cecc0ad0ad3d668a854c6d2aa')}
def exact_css_successor(old,current,dist):
 # Independently rebuild the actual current HTML/CSS. Reversing ONLY the
 # one source-scoped padding and stylesheet hash must reproduce the exact
 # historical bytes/graph digest. No broad CSS or route diff allowance.
 oldGraph=json.loads((old/'graph.json').read_text());newGraph=read(current/'graph.json')
 need(oldGraph==json.loads((old/'compiled/route-graph.json').read_text())and newGraph==read(current/'compiled/route-graph.json')and oldGraph['entry']==newGraph['entry']==ENTRY,'exact old/current route graph and independent compiled copies')
 before=oldGraph['files'];after=newGraph['files'];removed=set(before)-set(after);added=set(after)-set(before)
 css='/_astro/review.cXins9ww.css';need(removed=={css}and len(added)==1,'only old source review stylesheet identity replaced')
 newcss=next(iter(added));need(re.fullmatch(r'/_astro/review\.[A-Za-z0-9_-]{8}\.css',newcss)and before[css]['edges']==after[newcss]['edges']==[],'exact scoped new review stylesheet only')
 raw=(dist/newcss[1:]).read_bytes();need((len(raw),SHA(raw))==(after[newcss]['bytes'],after[newcss]['sha256']) and (current/('compiled/raw'+newcss)).read_bytes()==raw,'actual independently built stylesheet with exact retained archive bytes')
 oldHTML=(old/('compiled/raw'+ENTRY)).read_bytes();newHTML=(current/('compiled/raw'+ENTRY)).read_bytes()
 owner=re.compile(rb'<section class="amda-scroll amda-loci" (data-astro-cid-[a-z0-9]{8})>')
 oldID=owner.findall(oldHTML);newID=owner.findall(newHTML);need(oldID==[b'data-astro-cid-tivmeqv5']and len(newID)==1,'exact observed station-local generated record source scope token')
 oldID=oldID[0];newID=newID[0]
 full=b'.amda-loci['+newID+b']{max-height:28rem;overflow:auto;padding-bottom:1px}';legacy=b'.amda-loci['+newID+b']{max-height:28rem;overflow:auto}'
 need(raw.count(full)==1 and raw.count(legacy)==0,'exact emitted unique source record owner end padding')
 normalized=raw.replace(full,legacy).replace(newID,oldID);need((len(normalized),SHA(normalized))==(before[css]['bytes'],before[css]['sha256']),'reverse only exact local padding and its generated component scope reproduces exact old published CSS bytes')
 need(oldHTML.count(css.encode())==1 and newHTML.replace(newcss.encode(),css.encode()).replace(newID,oldID)==oldHTML and (dist/ENTRY[1:]).read_bytes()==newHTML,'only exact review stylesheet href and matching generated component scope changed in actual published entry HTML')
 need(all(before[k]==after[k]for k in set(before)&set(after)-{ENTRY}),'every other emitted graph resource identical')
 expected=copy.deepcopy(before[ENTRY]);expected['bytes']=len(newHTML);expected['sha256']=SHA(newHTML);edges=[e for e in expected['edges']if e['raw']==e['path']==e['url']==css];need(len(edges)==1,'exact original entry stylesheet edge');edges[0].update(raw=newcss,path=newcss,url=newcss)
 need(after[ENTRY]==expected,'exact entry source relationship delta, no new resource or coordinates')
 oldIndex=json.loads((old/'built-index.json').read_text());newIndex=read(current/'built-index.json');need(set(oldIndex)-set(newIndex)=={css}and set(newIndex)-set(oldIndex)=={newcss}and all(oldIndex[k]==newIndex[k]for k in set(oldIndex)&set(newIndex)-{ENTRY})and newIndex[newcss]==after[newcss],'exact independently verified built-index resource closure remains unchanged except source CSS and generated entry')
 need(all(newIndex[ENTRY][k]==expected[k]for k in ('bytes','sha256','edges')),'exact source entry built-index identity')
 return True
def exact_v3_successor(old,current,dist):
 current=pathlib.Path(current);prior=json.loads((old/'source-pins.json').read_text());now=read(current/'source-pins.json')
 need([x['path']for x in prior]==[x['path']for x in now]and len(now)==77,'unchanged complete approved source path roster')
 oldrows={q['path']:q for q in prior};newrows={q['path']:q for q in now};need({k for k in oldrows if oldrows[k]!=newrows[k]}==set(SOURCE_V3_DELTA),'exact three source-only successor changes')
 for k,(n,g,h)in SOURCE_V3_DELTA.items():
  want=dict(oldrows[k],bytes=n,git=g,sha256=h);need(newrows[k]==want,'exact approved source-only V3 changed path bytes')
  raw=pathlib.Path(k).read_bytes();need((len(raw),hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest(),SHA(raw))==(n,g,h),'exact current approved successor file bytes')
 need((old/'scan.json').read_bytes()==(current/'scan.json').read_bytes()and (old/'expected24.json').read_bytes()==(current/'expected24.json').read_bytes(),'unchanged native emitted site manifest and geometry/science oracle')
 for k in PRIOR2_ROSTER['archives']['strict']['members']:
  if k.startswith('compiled/')and k.endswith('.js'):need((old/k).read_bytes()==(current/k).read_bytes(),'unchanged exact published source/vendor JavaScript '+k)
 for k in ('compiled/candidate-ast.json','compiled/candidate-manifest.json','compiled/manifest.json'):need((old/k).read_bytes()==(current/k).read_bytes(),'unchanged exact emitted AST and source-site-candidate manifest')
 f0=json.loads((old/'minifier-fixture.json').read_text());f1=read(current/'minifier-fixture.json')
 runtime=pathlib.Path('scripts/equipment-models/08-08/runtime.js').read_text();wrapped='('+runtime+')('+json.dumps(dict(key=KEY,seed=None,seedEnabled=False,seedId='fixture'),separators=(',',':'))+')'
 need(f1['runtimeWrapperSha']==SHA(wrapped.encode()) and {k:v for k,v in f0.items()if k!='runtimeWrapperSha'}=={k:v for k,v in f1.items()if k!='runtimeWrapperSha'},'only expected QA runtime bootstrap wrapper changes; exact old/current compiled source minifier proof retained')
 return exact_css_successor(old,current,pathlib.Path(dist))
def prior2_history(firstroot,root,current,dist='dist'):
 firstroot=pathlib.Path(firstroot);root=pathlib.Path(root)
 need({p.name for p in root.iterdir()}=={'run.json','jobs.json','artifacts.json','normal.zip','strict.zip'},'exact retained second historical official root')
 x=read(root/'run.json');need(x['id']==PRIOR2_RUN and x['head_sha']==PRIOR2_HEAD and x['head_branch']==PRIOR2_BRANCH and x['event']=='push'and x['status']=='completed'and x['conclusion']=='failure'and x['run_attempt']==1,'exact historical second natural failed run')
 j=read(root/'jobs.json');jobs=j['jobs'];red={'strict-union',*['capture ('+c+')'for c in ('normal','visual','narrow_320','narrow_390','narrow_768')]}
 need(j['total_count']==len(jobs)==14 and len({q['id']for q in jobs})==14 and {q['name']for q in jobs}=={'strict-union',*['capture ('+c+')'for c in CASES]}and all(q['run_id']==PRIOR2_RUN and q['run_attempt']==1 and q['head_sha']==PRIOR2_HEAD and q['head_branch']==PRIOR2_BRANCH and q['status']=='completed'and q['conclusion']==('failure'if q['name']in red else'success')for q in jobs),'exact eight native capture green, five native captured RED and strict RED roster')
 norm=lambda rows:SHA(json.dumps(sorted(rows,key=lambda q:q['name']),sort_keys=True,separators=(',',':')).encode())
 need(norm([dict(id=q['id'],name=q['name'],status=q['status'],conclusion=q['conclusion'],steps=[{k:t[k]for k in ('name','status','conclusion')}for t in q['steps']])for q in jobs])==PRIOR2_ROSTER['jobs'],'exact second official job and step identities/statuses')
 a=read(root/'artifacts.json');ar=a['artifacts'];need(a['total_count']==len(ar)==14 and len({q['id']for q in ar})==14 and {q['name']for q in ar}=={'amada-0808-strict-union',*['amada-0808-'+c for c in CASES]},'exact second official artifact roster')
 need(norm([{k:q[k]for k in ('id','name','size_in_bytes','digest')}for q in ar])==PRIOR2_ROSTER['artifacts'],'exact second artifact IDs, lengths, names, official digests')
 for name in ('normal','strict'):
  raw=(root/(name+'.zip')).read_bytes();v=PRIOR2_ROSTER['archives'][name];need((len(raw),SHA(raw))==(v['bytes'],v['sha256']),'exact old second official '+name+' archive')
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   members=z.namelist();need(len(members)==len(set(members))and set(members)==set(v['members'])and z.testzip()is None and all(not q.startswith('/')and '..'not in pathlib.PurePosixPath(q).parts for q in members),'exact second archive members and CRC')
   need(all(SHA(z.read(q))==v['members'][q]for q in members),'every exact second historical member digest')
   ll=json.loads(z.read('lineage.json'));need(ll['base']==BASE and ll['baseTree']==BASE_TREE and ll['sourceCommit']==OLD_SOURCE_COMMIT and ll['sourceTree']==OLD_SOURCE_TREE and ll['qa']==PRIOR2_HEAD and ll['qaTree']==PRIOR2_TREE,'exact second historical immutable source V2 and held QA lineage')
   for f in ('normal','strict'):need(z.read('prior/'+f+'.zip')==(firstroot/(f+'.zip')).read_bytes(),'exact archived first prior raw preserved inside both second actuals')
   if name=='normal':
    need(json.loads(z.read('first-natural-event.json'))=={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':PRIOR2_HEAD,'ref':'refs/heads/'+PRIOR2_BRANCH},'exact prior second first natural push')
    runner=json.loads(z.read('runner.json'));need(runner['QA_CASE']=='normal'and runner['GITHUB_RUN_ID']==str(PRIOR2_RUN)and runner['GITHUB_SHA']==PRIOR2_HEAD and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_REF']=='refs/heads/'+PRIOR2_BRANCH,'exact prior second normal runner identity')
    inv=json.loads(z.read('artifact-inventory.json'));need(inv['runner']==runner and inv['files']=={q:{'bytes':len(z.read(q)),'sha256':SHA(z.read(q))}for q in members if q!='artifact-inventory.json'},'exact partial second native capture inventory')
    status=json.loads(z.read('browser/status.json'));need(status['case']=='normal'and status['revision']==PRIOR2_HEAD and status['error'].endswith('AssertionError: native keyboard selection #amda-doc-asset-mode\n') and status['pageerrors']==[] and 'browser/failure-cleanup.json'in members and z.read('built-index.json'),'exact retained native partial async-selection failure, never accepted as green')
   else:
    need(z.read('union.json')==b'' and z.read('jobs.json') and z.read('expected24.json'),'exact second strict failed aggregate and retained built source comparator')
    old=zipfile.Path(z);need(prior_history(firstroot,old)==PRIOR_MARK,'exact original prior first prebrowser guard independently replayed against immutable second V2 comparator')
    need(exact_v3_successor(old,pathlib.Path(current),dist),'exact approved V3 source successor only')
 return dict(PRIOR2_MARK)

TERMINAL_ARRAYS=('modals','fileReads','events','writes','frames','interventions','blobs','nativeHits','leaseEvents','bindEvents','captureCalls','captureObservations')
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
 for family in ('modals','fileReads','events','writes','frames','interventions','blobs','nativeHits','leaseEvents','bindEvents','captureCalls'):
  for q in ev[family]:
   add(q,family)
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

PRIOR3_RUN=53095560638
PRIOR3_HEAD='4f2c51ed59a23641ddf8c550d57364b4326bb2c8'
PRIOR3_TREE='4421f3d22b0ab275282d732ca8c5c8a95669d8fd'
PRIOR3_BRANCH='equipment/qa-08-08-amada-wl300a-third-b99ade'
PRIOR3_ROSTER={'jobs': '5f4387bdeddc295cce0cbae070ee53a98dc30a7bc75f15a1576a59656c9e38e3', 'artifacts': 'fad7df043200c52690934aa18aa9f1540497314e076fdf55b809cc3ab9c28cb4', 'archives': {'visual': {'bytes': 60254423, 'sha256': '78aa679e0b45dc58bd6bba6abac73409c585e27d58af25987c18c2d75429a211', 'members': 398, 'memberRoster': '726b7e7afe1c386178dee9af4f9f1a987378e5473fda6676b3e302666233fe70'}, 'narrow_768': {'bytes': 53841063, 'sha256': '4089fb263cb2b524b77135b92a4ac4c74402383a4bc353fb537b9a34b6e36b80', 'members': 398, 'memberRoster': '7644e3e859eae914ef3ad80f8359269cc3178aa09e2689e916e3c479ca1edbb4'}, 'strict': {'bytes': 12060490, 'sha256': 'e867858a2e34b7c3c46af86d3d21e0f39e52d9f645a751853fadae63d3601cb2', 'members': 44, 'memberRoster': '2251202ebbe796e211f40dc86f7f03f7c9f84b051777a9a5e68d5b94f76fdaeb'}}}
PRIOR3_MARK={'prior':'exact failed prebrowser, native and terminal history','runs':[PRIOR_RUN,PRIOR2_RUN,PRIOR3_RUN]}
SCOPED_CSS='/_astro/review.BXd5Lk7Y.css'
SCOPED_CSS_BYTES=7247
SCOPED_CSS_SHA='5fdbb3000b00ff88037c1efdd3fac1038f24d3bb98c2a193cc419aa0dd6f2d5c'
def amada_scoped_css(graph):
 files=graph['files'];scope=[p for p in files if re.fullmatch(r'/_astro/review\.[A-Za-z0-9_-]{8}\.css',p)]
 owned=[e for e in files[ENTRY]['edges']if e.get('path')in scope]
 need(graph['entry']==ENTRY and scope==[SCOPED_CSS]and len(owned)==1,'exact same current approved source scoped stylesheet')
 e=owned[0];need(e['parent']==ENTRY and e['kind']=='html-link:stylesheet'and e['tag']=='link'and e['raw']==e['url']==e['path']==SCOPED_CSS and files[SCOPED_CSS]=={'bytes':SCOPED_CSS_BYTES,'sha256':SCOPED_CSS_SHA,'edges':[]},'exact prior source graph-owned scoped CSS identity')
 return SCOPED_CSS
def prior3_normalized(rows):
 return SHA(json.dumps(sorted(rows,key=lambda q:q['name']),sort_keys=True,separators=(',',':')).encode())
def prior3_digest_file(f):
 h=hashlib.sha256()
 for b in iter(lambda:f.read(1048576),b''):h.update(b)
 return h.hexdigest()
def prior3_zip_inventory(z):
 rows=[]
 for q in z.infolist():
  need(not q.is_dir() and not q.filename.startswith('/')and '..'not in pathlib.PurePosixPath(q.filename).parts,'exact safe historical ZIP leaf')
  # Reading every member through ZipExtFile verifies CRC on its final
  # read without holding the native 177MB geometry file in memory.
  with z.open(q)as b:digest=prior3_digest_file(b)
  rows.append(dict(name=q.filename,bytes=q.file_size,sha256=digest))
 need(len(rows)==len({q['name']for q in rows}),'exact historical unique ZIP member names')
 return rows
def prior3_published(old,current,dist):
 # A new raw retention hook is not a product source change. The third
 # official strict build already proved CSS against dist; it did not
 # retain raw CSS. Require its exact old graph identity and the fresh
 # independently rebuilt raw CSS bytes, never invent historical bytes.
 current=pathlib.Path(current);dist=pathlib.Path(dist)
 for n in ('graph.json','built-index.json','scan.json','source-pins.json','expected24.json','compiled/route-graph.json','compiled/candidate-ast.json','compiled/candidate-manifest.json','compiled/manifest.json','compiled/retention-status.json'):
  need((old/n).read_bytes()==(current/n).read_bytes(),'exact unchanged third/current source build '+n)
 g=read(current/'graph.json');css=amada_scoped_css(g);raw='raw/'+css.lstrip('/')
 body=(current/'compiled'/raw).read_bytes()
 need(body==(dist/css.lstrip('/')).read_bytes()and (len(body),SHA(body))==(SCOPED_CSS_BYTES,SCOPED_CSS_SHA),'fresh independently rebuilt retained current source scoped CSS')
 oldRows=json.loads((old/'compiled/raw-manifest.json').read_text());newRows=read(current/'compiled/raw-manifest.json')
 extra=[r for r in newRows if r['file']==css];need(extra==[dict(file=css,raw=raw,bytes=SCOPED_CSS_BYTES,sha256=SCOPED_CSS_SHA)]and [r for r in newRows if r['file']!=css]==oldRows,'only exact newly retained scoped stylesheet raw row; old manifests immutable')
 for r in oldRows:
  q='compiled/'+r['raw'];data=(old/q).read_bytes();need(data==(current/q).read_bytes()and (len(data),SHA(data))==(r['bytes'],r['sha256']),'exact unchanged historical raw emitted body '+q)
 need((current/'compiled/raw'/ENTRY.lstrip('/')).read_bytes()==(dist/ENTRY.lstrip('/')).read_bytes(),'exact new independent raw entry HTML')
 f0=json.loads((old/'minifier-fixture.json').read_text());f1=read(current/'minifier-fixture.json')
 runtime=pathlib.Path('scripts/equipment-models/08-08/runtime.js').read_text();wrapped='('+runtime+')('+json.dumps(dict(key=KEY,seed=None,seedEnabled=False,seedId='fixture'),separators=(',',':'))+')'
 need(f1['runtimeWrapperSha']==SHA(wrapped.encode())and {k:v for k,v in f0.items()if k!='runtimeWrapperSha'}=={k:v for k,v in f1.items()if k!='runtimeWrapperSha'},'only prospective QA runtime wrapper changes historical third exact minifier proof')
 return True
def prior3_history(firstroot,secondroot,root,current,dist='dist'):
 firstroot=pathlib.Path(firstroot);secondroot=pathlib.Path(secondroot);root=pathlib.Path(root);current=pathlib.Path(current)
 need(prior2_history(firstroot,secondroot,current,dist)==PRIOR2_MARK,'both exact earlier failed histories retained')
 need({p.name for p in root.iterdir()}=={'run.json','jobs.json','artifacts.json','visual.zip','narrow_768.zip','strict.zip'},'exact third historical official root')
 x=read(root/'run.json');need(x['id']==PRIOR3_RUN and x['head_sha']==PRIOR3_HEAD and x['head_branch']==PRIOR3_BRANCH and x['event']=='push'and x['status']=='completed'and x['conclusion']=='failure'and x['run_attempt']==1,'exact historical third natural failed run')
 j=read(root/'jobs.json');jobs=j['jobs'];red={'strict-union','capture (visual)','capture (narrow_768)'}
 need(j['total_count']==len(jobs)==14 and len({q['id']for q in jobs})==14 and {q['name']for q in jobs}=={'strict-union',*['capture ('+c+')'for c in CASES]}and all(q['run_id']==PRIOR3_RUN and q['run_attempt']==1 and q['head_sha']==PRIOR3_HEAD and q['head_branch']==PRIOR3_BRANCH and q['status']=='completed'and q['conclusion']==('failure'if q['name']in red else'success')for q in jobs),'exact eleven third native capture GREEN, two timeout RED and strict RED official roster')
 need(prior3_normalized([dict(id=q['id'],name=q['name'],status=q['status'],conclusion=q['conclusion'],steps=[{k:t[k]for k in ('name','status','conclusion')}for t in q['steps']])for q in jobs])==PRIOR3_ROSTER['jobs'],'exact third official jobs/step identities and statuses')
 a=read(root/'artifacts.json');ar=a['artifacts'];need(a['total_count']==len(ar)==14 and len({q['id']for q in ar})==14 and {q['name']for q in ar}=={'amada-0808-strict-union',*['amada-0808-'+c for c in CASES]},'exact third official complete artifact roster')
 need(prior3_normalized([{k:q[k]for k in ('id','name','size_in_bytes','digest')}for q in ar])==PRIOR3_ROSTER['artifacts'],'exact all third official artifact IDs/byte lengths/SHA')
 for name in ('visual','narrow_768','strict'):
  path=root/(name+'.zip');v=PRIOR3_ROSTER['archives'][name];art=next(q for q in ar if q['name']=='amada-0808-'+('strict-union'if name=='strict'else name))
  with path.open('rb')as f:h=prior3_digest_file(f)
  need((path.stat().st_size,h)==(v['bytes'],v['sha256'])and (art['size_in_bytes'],art['digest'])==(v['bytes'],'sha256:'+v['sha256']),'exact old third official '+name+' ZIP')
  with zipfile.ZipFile(path)as z:
   rows=prior3_zip_inventory(z);need(len(rows)==v['members']and prior3_normalized(rows)==v['memberRoster'],'every historical third ZIP member exact digest/length and CRC')
   members={q['name']:dict(bytes=q['bytes'],sha256=q['sha256'])for q in rows}
   ll=json.loads(z.read('lineage.json'));need(ll['base']==BASE and ll['baseTree']==BASE_TREE and ll['priorSourceCommit']==OLD_SOURCE_COMMIT and ll['priorSourceTree']==OLD_SOURCE_TREE and ll['sourceCommit']==SOURCE_COMMIT and ll['sourceTree']==SOURCE_TREE and ll['qa']==PRIOR3_HEAD and ll['qaTree']==PRIOR3_TREE,'exact third historical unchanged source V3 and held QA lineage')
   for olddir,oldroot in (('prior',firstroot),('prior2',secondroot)):
    for f in ('normal','strict'):
     need(z.read(olddir+'/'+f+'.zip')==(oldroot/(f+'.zip')).read_bytes(),'exact earlier raw history preserved inside every third archive')
   if name=='strict':
    need(z.read('union.json')==b''and z.read('jobs.json')and z.read('expected24.json'),'exact third failed aggregate and retained independent current build')
    need(prior3_published(zipfile.Path(z),current,dist),'exact unchanged third/current source publication proof')
   else:
    need(json.loads(z.read('first-natural-event.json'))=={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':PRIOR3_HEAD,'ref':'refs/heads/'+PRIOR3_BRANCH},'exact prior third first natural push')
    runner=json.loads(z.read('runner.json'));need(runner['QA_CASE']==name and runner['GITHUB_RUN_ID']==str(PRIOR3_RUN)and runner['GITHUB_SHA']==PRIOR3_HEAD and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_REF']=='refs/heads/'+PRIOR3_BRANCH and runner['GITHUB_JOB']=='capture','exact prior third timeout runner')
    inv=json.loads(z.read('artifact-inventory.json'));need(inv['runner']==runner and inv['files']=={q:v for q,v in members.items()if q!='artifact-inventory.json'},'exact retained third partial native inventory')
    status=json.loads(z.read('browser/status.json'));timeout=json.loads(z.read('browser/terminal-timeout.json'))
    need(status==dict(case=name,revision=PRIOR3_HEAD,error='Native terminal evidence/browser cleanup exceeded bounded deadline; partial evidence retained',pageerrors=[])and timeout==dict(case=name,revision=PRIOR3_HEAD,forcedExit=True,deadlineSeconds=90),'exact actual third terminal deadline failure never accepted as green')
    shots=json.loads(z.read('browser/snapshots.json'));transport=json.loads(z.read('browser/transport.json'))
    need(len(shots)==362 and shots[-1]['name']=='dark-visual-end'and len(json.loads(z.read('browser/images.json')))==162 and len(transport)==1 and transport[0]['documents']==[] and transport[0]['bodies']=={} and len(transport[0]['requests'])==29,'exact third partial preterminal captures with no admitted terminal document or body receipt')
    need(json.loads(z.read('prior-verified.json'))==PRIOR2_MARK,'exact third prior history guard remained intact')
 return dict(PRIOR3_MARK)

PRIOR4_RUN=53100546374
PRIOR4_HEAD='f06696661c8d1e081d8eba19d034576b1af72f49'
PRIOR4_TREE='80a541a4d4faf4fefb80c81c85738379464cd9d0'
PRIOR4_BRANCH='equipment/qa-08-08-amada-wl300a-fourth-b99ade'
PRIOR4_MARK={'prior':'exact failed prebrowser, native, terminal and malformed serialization history','runs':[PRIOR_RUN,PRIOR2_RUN,PRIOR3_RUN,PRIOR4_RUN]}
PRIOR4_ROSTER={'jobs':'9b4d67b7cd16d56c8c4750bb5257cf60e14725b42c6e1b36c27ecbb5662304cf','artifacts':'75db836feb45f272a847a082166b0984efda2e55c37ee1ab6d5e272a4d23383f','archives':{'normal':{'id':18386560866,'bytes':140559954,'sha256':'2a8b91118fd30e93d65a9977c896ee4d89acdc6f44d195160cd7dd4be98ce575','members':112,'memberRoster':'30bd4d0fa2220b3ba9348741f0e02042547642e9c1a219e9a415b19d4a47f530'},'strict':{'id':18387041049,'bytes':133415872,'sha256':'b8ca40c27321ec9cfb343f105bfc5eadcc34449c67c4c5c7471b8175dba57969','members':51,'memberRoster':'7fde2f1e1a781d82ec557a6ee193279defc28ad32bf4259dd0abac0189ebf46c'}}}
def prior4_history(firstroot,secondroot,thirdroot,root,current,archives=False,dist='dist'):
 firstroot=pathlib.Path(firstroot);secondroot=pathlib.Path(secondroot);thirdroot=pathlib.Path(thirdroot);root=pathlib.Path(root);current=pathlib.Path(current)
 need(prior3_history(firstroot,secondroot,thirdroot,current,dist)==PRIOR3_MARK,'exact first three immutable failed histories remain independently verified')
 want={'run.json','jobs.json','artifacts.json'}|({'normal.zip','strict.zip'}if archives else set())
 need({p.name for p in root.iterdir()}==want,'exact fourth historical official root, raw large receipts only in independent strict job')
 x=read(root/'run.json');need(x['id']==PRIOR4_RUN and x['head_sha']==PRIOR4_HEAD and x['head_branch']==PRIOR4_BRANCH and x['event']=='push'and x['status']=='completed'and x['conclusion']=='failure'and x['run_attempt']==1,'exact fourth first natural official RED')
 j=read(root/'jobs.json');jobs=j['jobs']
 need(j['total_count']==len(jobs)==14 and len({q['id']for q in jobs})==14 and {q['name']for q in jobs}=={'strict-union',*['capture ('+c+')'for c in CASES]}and all(q['run_id']==PRIOR4_RUN and q['run_attempt']==1 and q['head_sha']==PRIOR4_HEAD and q['head_branch']==PRIOR4_BRANCH and q['status']=='completed'and q['conclusion']==('failure'if q['name']=='strict-union'else'success')for q in jobs),'exact fourth thirteen capture GREEN and strict aggregate RED')
 need(prior3_normalized([dict(id=q['id'],name=q['name'],status=q['status'],conclusion=q['conclusion'],steps=[{k:t[k]for k in ('name','status','conclusion')}for t in q['steps']])for q in jobs])==PRIOR4_ROSTER['jobs'],'exact fourth official job identities, terminal steps and statuses')
 a=read(root/'artifacts.json');ar=a['artifacts'];need(a['total_count']==len(ar)==14 and len({q['id']for q in ar})==14 and {q['name']for q in ar}=={'amada-0808-strict-union',*['amada-0808-'+c for c in CASES]}and all(q['workflow_run']['id']==PRIOR4_RUN and q['workflow_run']['head_branch']==PRIOR4_BRANCH and q['workflow_run']['head_sha']==PRIOR4_HEAD for q in ar),'exact complete fourth native artifact roster same prior source/run')
 need(prior3_normalized([{k:q[k]for k in ('id','name','size_in_bytes','digest')}for q in ar])==PRIOR4_ROSTER['artifacts'],'exact fourth historical all artifact IDs, size, digest')
 if not archives:return dict(PRIOR4_MARK)
 for name in ('normal','strict'):
  path=root/(name+'.zip');v=PRIOR4_ROSTER['archives'][name];art=next(q for q in ar if q['name']=='amada-0808-'+('strict-union'if name=='strict'else name))
  with path.open('rb')as f:h=prior3_digest_file(f)
  need((path.stat().st_size,h)==(v['bytes'],v['sha256'])and (art['id'],art['size_in_bytes'],art['digest'])==(v['id'],v['bytes'],'sha256:'+v['sha256']),'exact immutable fourth raw ZIP '+name)
  with zipfile.ZipFile(path)as z:
   rows=prior3_zip_inventory(z);need(len(rows)==v['members']and prior3_normalized(rows)==v['memberRoster'],'exact fourth all raw member bytes/digests/CRC '+name)
   members={q['name']:dict(bytes=q['bytes'],sha256=q['sha256'])for q in rows}
   ll=json.loads(z.read('lineage.json'));need(ll['base']==BASE and ll['baseTree']==BASE_TREE and ll['priorSourceCommit']==OLD_SOURCE_COMMIT and ll['priorSourceTree']==OLD_SOURCE_TREE and ll['sourceCommit']==SOURCE_COMMIT and ll['sourceTree']==SOURCE_TREE and ll['qa']==PRIOR4_HEAD and ll['qaTree']==PRIOR4_TREE,'exact fourth unchanged source V3 and previous QA V7 ancestry')
   for olddir,oldroot in (('prior',firstroot),('prior2',secondroot),('prior3',thirdroot)):
    for oldfile in oldroot.glob('*.zip'):
     m=members[olddir+'/'+oldfile.name]
     with oldfile.open('rb')as f:priorhash=prior3_digest_file(f)
     need((oldfile.stat().st_size,priorhash)==(m['bytes'],m['sha256']),'exact independently verified earlier raw ZIP identity retained inside fourth archives')
   if name=='strict':
    need(z.read('union.json')==b'','original official fourth strict failure remains zero output')
    internal=json.loads(z.read('jobs.json'))['jobs'];need(len(internal)==14 and {q['id']for q in internal}=={q['id']for q in jobs} and all(q['run_id']==PRIOR4_RUN and q['run_attempt']==1 and q['head_sha']==PRIOR4_HEAD for q in internal),'same actual fourth independent aggregate native job roster')
    mid={q['name']:q for q in internal};need(mid['strict-union']['id']==164434560003 and mid['strict-union']['status']=='in_progress'and mid['strict-union']['conclusion']is None and all(q['status']=='completed'and q['conclusion']=='success'for k,q in mid.items()if k!='strict-union'),'exact old aggregate preterminal jobs and later official RED')
    # Product source and runtime unchanged in V8; every old independently
    # built raw publication file including now-retained scoped CSS exactly
    # matches the current fresh independently built CSS/HTML/ESM.
    for n in ('graph.json','built-index.json','scan.json','source-pins.json','expected24.json','minifier-fixture.json','compiled/route-graph.json','compiled/candidate-ast.json','compiled/candidate-manifest.json','compiled/manifest.json','compiled/retention-status.json','compiled/raw-manifest.json'):
     need(z.read(n)==(current/n).read_bytes(),'unchanged fourth/current independent published source and QA runtime '+n)
    raw=read(current/'compiled/raw-manifest.json');css=amada_scoped_css(read(current/'graph.json'));need(css in {q['file']for q in raw},'exact current scoped CSS raw roster')
    for q in raw:
     n='compiled/'+q['raw'];body=z.read(n);need(body==(current/n).read_bytes()and (len(body),SHA(body))==(q['bytes'],q['sha256']),'unchanged fourth published raw source '+n)
   else:
    need(json.loads(z.read('first-natural-event.json'))=={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':PRIOR4_HEAD,'ref':'refs/heads/'+PRIOR4_BRANCH},'exact fourth first natural push')
    run=json.loads(z.read('runner.json'));need(run['QA_CASE']=='normal' and run['GITHUB_RUN_ID']==str(PRIOR4_RUN)and run['GITHUB_SHA']==PRIOR4_HEAD and run['GITHUB_RUN_ATTEMPT']=='1'and run['GITHUB_REF']=='refs/heads/'+PRIOR4_BRANCH and run['GITHUB_JOB']=='capture','exact prior fourth normal official runner')
    inv=json.loads(z.read('artifact-inventory.json'));need(inv['runner']==run and inv['files']=={q:v for q,v in members.items()if q!='artifact-inventory.json'},'exact fourth normal terminal artifact inventory, not a substitute')
    need(json.loads(z.read('browser/status.json'))==dict(case='normal',revision=PRIOR4_HEAD,error=None,pageerrors=[])and json.loads(z.read('browser/terminal-retention.json'))['finalized'] is True and json.loads(z.read('prior-verified.json'))==PRIOR3_MARK,'exact old producer claimed capture success without valid JSON; earlier history remains')
    raw=z.read('browser/transport.json');need((len(raw),SHA(raw))==(40820879,'3a19bd3e115e410717600d18a652a3556f0165a07c6c070abf83dff098a79be2') and raw[39608789:].startswith(b'"liveContexts":{3:{"id":3,'),'exact unquoted native integer CDP context key proof')
    try:json.loads(raw)
    except json.JSONDecodeError as err:need(err.pos==39608805 and err.msg=='Expecting property name enclosed in double quotes','exact fourth strict parser failure; no repair of historical native bytes')
    else:raise AssertionError('fourth malformed raw capture cannot be claimed parseable')
 return dict(PRIOR4_MARK)

PRIOR5_RUN=53103747170
PRIOR5_HEAD='84252fb4251a4d3eef4f29a49730840c1373ee4d'
PRIOR5_TREE='8ea555b0a4d8c0cfe43dc7ff9e5d674963dfa821'
PRIOR5_BRANCH='equipment/qa-08-08-amada-wl300a-fifth-b99ade'
PRIOR5_MARK={'prior':'exact failed prebrowser, native, terminal, serialization and silhouette history','runs':[PRIOR_RUN,PRIOR2_RUN,PRIOR3_RUN,PRIOR4_RUN,PRIOR5_RUN]}
PRIOR5_ROSTER={'jobs':'b0098e5ba9ae75eeb236d0aac075ab21e8dc5f8605b8eaf1131b96351bdde91b','artifacts':'fd98472926223f15e2c07291bb1ccc02a735f5b9b75c5fae4ff89e76d60a26ee','archives':{'narrow_390':{'id':18386564453,'bytes':166763503,'sha256':'01894ade99e3114a4b9a360b131dea76181646addc47800854b19f23a9bcf451','members':663,'memberRoster':'2d8503c432ef07432517416573645e7215871f61c7707592db9f6db9555c23d5'},'strict':{'id':18387637106,'bytes':406877674,'sha256':'cd20ccf0d187b367e3cc9b62bb9bb785ca8966e70585aa9e1771b648bdb383db','members':56,'memberRoster':'2acdab8e7c6434ca3c7b9bf10e64168919f449debe979b05fdba58837a6db520'}}}
PRIOR5_IMAGE_ROSTER={
 'light-desk-draftA':(29,37125,'bd877add73b3e33b1caa6198ba826f9ca7e4d9d01b7417eca447cefdff03df32','9dd8bbb6db4685a235d55dcac3eed0e253b3d3dc5aa6a666268fc3392e5f5ce0'),
 'light-desk-draftB':(31,36472,'815a344e1e473589b611558e152740542a61cb7b82674558dbdd8fafe35c85c6','8ed70a156ff3a94fed2a9c9e526deb21923fc910a9c5edbf5fb45b521343084d'),
 'dark-desk-draftA':(61,37103,'566837ecbf911b3bd975dc66c65b3a80ed09a214f356a6c5e0fb15af1a7d2895','3e62c7e8f5d6b1ec942bbb07e4ac395e4e4111f38aeb94b703de1fe0650402cf'),
 'dark-desk-draftB':(63,36432,'3c83d7ac7a76b006c239891bc8ed9c8bc1941e43daf0e063dd7427c59bec3154','3d54c8e34ebfad36e28e326091ec0d6eb6e2784650aa26c297d930001c5ae708')}
def prior5_history(firstroot,secondroot,thirdroot,fourthroot,root,current,archives=False,dist='dist'):
 firstroot,secondroot,thirdroot,fourthroot,root,current=map(pathlib.Path,(firstroot,secondroot,thirdroot,fourthroot,root,current))
 need(prior4_history(firstroot,secondroot,thirdroot,fourthroot,current,archives=archives,dist=dist)==PRIOR4_MARK,'exact first four immutable failed histories remain independently verified')
 want={'run.json','jobs.json','artifacts.json'}|({'narrow_390.zip','strict.zip'}if archives else set())
 need({p.name for p in root.iterdir()}==want,'exact fifth official history root; large raw only strict')
 r=read(root/'run.json');need(r['id']==PRIOR5_RUN and r['head_sha']==PRIOR5_HEAD and r['head_branch']==PRIOR5_BRANCH and r['event']=='push'and r['status']=='completed'and r['conclusion']=='failure'and r['run_attempt']==1,'exact fifth first natural official failed history')
 j=read(root/'jobs.json');jobs=j['jobs']
 need(j['total_count']==len(jobs)==14 and len({q['id']for q in jobs})==14 and {q['name']for q in jobs}=={'strict-union',*['capture ('+c+')'for c in CASES]}and all(q['run_id']==PRIOR5_RUN and q['run_attempt']==1 and q['head_sha']==PRIOR5_HEAD and q['head_branch']==PRIOR5_BRANCH and q['status']=='completed'and q['conclusion']==('failure'if q['name']=='strict-union'else'success')for q in jobs),'exact fifth all thirteen capture green and strict red')
 need(prior3_normalized([dict(id=q['id'],name=q['name'],status=q['status'],conclusion=q['conclusion'],steps=[{k:t[k]for k in ('name','status','conclusion')}for t in q['steps']])for q in jobs])==PRIOR5_ROSTER['jobs'],'exact fifth terminal official job and step identities')
 a=read(root/'artifacts.json');ar=a['artifacts'];need(a['total_count']==len(ar)==14 and len({q['id']for q in ar})==14 and {q['name']for q in ar}=={'amada-0808-strict-union',*['amada-0808-'+c for c in CASES]}and all(q['workflow_run']['id']==PRIOR5_RUN and q['workflow_run']['head_sha']==PRIOR5_HEAD and q['workflow_run']['head_branch']==PRIOR5_BRANCH for q in ar),'exact fifth native official artifact ownership')
 need(prior3_normalized([{k:q[k]for k in ('id','name','size_in_bytes','digest')}for q in ar])==PRIOR5_ROSTER['artifacts'],'exact fifth historical all artifact IDs, sizes, digests')
 if not archives:return dict(PRIOR5_MARK)
 for name in ('narrow_390','strict'):
  path=root/(name+'.zip');v=PRIOR5_ROSTER['archives'][name];art=next(q for q in ar if q['name']=='amada-0808-'+('strict-union'if name=='strict'else name))
  with path.open('rb')as f:h=prior3_digest_file(f)
  need((path.stat().st_size,h)==(v['bytes'],v['sha256'])and(art['id'],art['size_in_bytes'],art['digest'])==(v['id'],v['bytes'],'sha256:'+v['sha256']),'exact immutable fifth raw ZIP '+name)
  with zipfile.ZipFile(path)as z:
   rows=prior3_zip_inventory(z);need(len(rows)==v['members']and prior3_normalized(rows)==v['memberRoster'],'exact fifth all raw member bytes/digests/CRC '+name)
   members={q['name']:dict(bytes=q['bytes'],sha256=q['sha256'])for q in rows}
   ll=json.loads(z.read('lineage.json'));now=read(current/'lineage.json')
   need(ll['base']==BASE and ll['baseTree']==BASE_TREE and ll['priorSourceCommit']==OLD_SOURCE_COMMIT and ll['priorSourceTree']==OLD_SOURCE_TREE and ll['sourceCommit']==SOURCE_COMMIT and ll['sourceTree']==SOURCE_TREE and ll['qa']==PRIOR5_HEAD and ll['qaTree']==PRIOR5_TREE and set(ll)==set(now) and all(ll[k]==now[k]for k in ll if k not in ('qa','qaTree')),'exact old fifth QA/current approved source lineage')
   olddirs=[('prior',firstroot),('prior2',secondroot),('prior3',thirdroot)]+([('prior4',fourthroot)]if name=='strict'else[])
   for olddir,oldroot in olddirs:
    for oldfile in oldroot.glob('*.zip'):
     m=members[olddir+'/'+oldfile.name]
     with oldfile.open('rb')as f:priorhash=prior3_digest_file(f)
     need((oldfile.stat().st_size,priorhash)==(m['bytes'],m['sha256']),'exact independently verified earlier raw ZIP identity in fifth archives')
   if name=='strict':
    need(z.read('union.json')==b'','original official fifth strict failure remains zero union output')
    internal=json.loads(z.read('jobs.json'))['jobs'];need(len(internal)==14 and {q['id']for q in internal}=={q['id']for q in jobs} and all(q['run_id']==PRIOR5_RUN and q['run_attempt']==1 and q['head_sha']==PRIOR5_HEAD and q['head_branch']==PRIOR5_BRANCH for q in internal),'exact fifth frozen internal job identities')
    mid={q['name']:q for q in internal};need(mid['strict-union']['id']==164444352026 and mid['strict-union']['status']=='in_progress'and mid['strict-union']['conclusion']is None and all(q['status']=='completed'and q['conclusion']=='success'for n,q in mid.items()if n!='strict-union'),'exact fifth own active aggregate then thirteen successful captures; later official strict red separately pinned')
    for n in ('graph.json','built-index.json','scan.json','source-pins.json','expected24.json','minifier-fixture.json','compiled/route-graph.json','compiled/candidate-ast.json','compiled/candidate-manifest.json','compiled/manifest.json','compiled/retention-status.json','compiled/raw-manifest.json'):
     need(z.read(n)==(current/n).read_bytes(),'unchanged fifth/current independent published source and QA runtime '+n)
    raw=read(current/'compiled/raw-manifest.json');css=amada_scoped_css(read(current/'graph.json'));need(css in {q['file']for q in raw},'exact current retained source CSS')
    for q in raw:
     n='compiled/'+q['raw'];body=z.read(n);need(body==(current/n).read_bytes()and (len(body),SHA(body))==(q['bytes'],q['sha256']),'unchanged fifth exact source raw '+n)
   else:
    need(json.loads(z.read('first-natural-event.json'))=={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':PRIOR5_HEAD,'ref':'refs/heads/'+PRIOR5_BRANCH},'exact fifth original first natural push')
    run=json.loads(z.read('runner.json'));need(run['QA_CASE']=='narrow_390' and run['GITHUB_RUN_ID']==str(PRIOR5_RUN)and run['GITHUB_SHA']==PRIOR5_HEAD and run['GITHUB_RUN_ATTEMPT']=='1'and run['GITHUB_REF']=='refs/heads/'+PRIOR5_BRANCH,'exact fifth narrow390 native case runner')
    inv=json.loads(z.read('artifact-inventory.json'));need(inv['runner']==run and inv['files']=={q:v for q,v in members.items()if q!='artifact-inventory.json'},'exact fifth all narrow390 native raw inventory')
    need(json.loads(z.read('browser/status.json'))==dict(case='narrow_390',revision=PRIOR5_HEAD,error=None,pageerrors=[])and json.loads(z.read('browser/terminal-retention.json'))['finalized'] is True and json.loads(z.read('prior-verified.json'))==PRIOR4_MARK,'fifth native capture itself completed successfully; old strict failure not overwritten')
    images=json.loads(z.read('browser/images.json'));selected={q['name']:q for q in images if q['name']in PRIOR5_IMAGE_ROSTER}
    need(set(selected)==set(PRIOR5_IMAGE_ROSTER),'exact four original native silhouette images')
    for k,q in selected.items():
     geo,size,sha,full=PRIOR5_IMAGE_ROSTER[k]
     need(q['detail']['geometry']==geo and q['clip']==[25,241,350,602]and q['bytes']==size and q['sha256']==sha and q['fullSha256']==full and members['browser/'+q['file']]==dict(bytes=size,sha256=sha)and members['browser/'+q['full']]['sha256']==full,'exact original fifth native scored paired image evidence')
 return dict(PRIOR5_MARK)


def verify(root,case,revision,independent):
 need(prior5_history(root/'prior',root/'prior2',root/'prior3',root/'prior4',root/'prior5',root)==read(root/'prior-verified.json')==PRIOR5_MARK,'exact all five failed historical receipts on every native capture; large raw fourth/fifth only strict')
 b=root/'browser';need(not any((b/x).exists()for x in ('failure-cleanup.json','pause-timeout.json','terminal-timeout.json')),'failed or timeout native partial evidence cannot assert successful aggregate');status=read(b/'status.json');need(status=={'case':case,'revision':revision,'error':None,'pageerrors':[]},'official native case producer status')
 need(read(root/'browser-selftest.json')=={'positive':35,'negative':65},'exact modeled native producer prerequisite')
 expected=read(independent/'expected24.json');need((root/'expected24.json').read_bytes()==(independent/'expected24.json').read_bytes()==(root/'expected22.json').read_bytes(),'actual independent dual Node geometry and canonical oracle')
 src=expected['source'];need(src=={'three':'182','modelBytes':109332,'modelSha':'7c6bffb6122b9e955d5e1f36f54146329316818ee63d7dbca7abd9954f0a437f','historyBytes':74251,'historySha':'72f4dcfe4c206fbbdb6a754e66f93cd95f43cb1d26ea9b37ad11bcf7f14d6ae0','historyRawSha':'c187cc2de8e41260c5df59fb3907715d51d51d4a92e4c937bf42454abcf08acc','embedded':[]},'exact original and unchanged historical GLB identities; neither embeds images')
 source_embedded('public/equipment/08-08/amada-wl-300a.glb');source_embedded('public'+HISTORY_PATH)
 need(expected['cycleProof']==cycle_oracle(),'exact independent component proof and 1744 finite boundary/pattern pairs (not exhaustive binary patterns)')
 need(len(expected['fixtures'])==10,'exact ten canonical fixture rows')
 seen=set()
 for row in expected['fixtures']:
  v=state(row['raw']);key=layout_key(v);need(key not in seen,'unique canonical fixture');seen.add(key);body=row['reportJSON'];need(row['reportDigest']==SHA(body.encode())and equal_numeric(json.loads(body),report(v),eps=1e-10),'exact independent canonical fictional seam report')
  chart_fixture(v,row['chart'])
 build=read(independent/'built-index.json');sites=read(independent/'scan.json');need(read(root/'built-index.json')==build and read(root/'graph.json')==read(independent/'graph.json')and read(root/'scan.json')==sites,'independent standard rebuilt exact emitted route/AST closure and compiled source sites')
 site_roster={'desk-blob','desk-ray','desk-render','desk-trayLabel','desk-write','documentary-ray','documentary-render','vendor-embeddedBlob'}
 need(len(sites)==8 and {q['kind']+'-'+q['phase']for q in sites}==site_roster,'exact eight native source sites')
 need(read(root/'compiled'/'route-graph.json')==read(root/'graph.json') and read(independent/'compiled'/'route-graph.json')==read(independent/'graph.json'),'same raw retained and independently parsed exact route graph');compiled_receipt(root,independent,sites)
 minifier=read(root/'minifier-fixture.json');need(minifier==read(independent/'minifier-fixture.json')and minifier['version']=='0.25.12'and [(x['type'],x['raw'],x['decoded'])for x in minifier['rows']]==[('UnaryExpression','!0',True),('UnaryExpression','!1',False)]and [(r['file'],r['classes'])for r in minifier['markerMinified']]==[('review-client.mjs',['documentary']),('seam-rig.mjs',['desk']),('seam-client.mjs',['state']),('GLTFLoader.js',['vendor'])] and all(type(r['bytes'])is int and r['bytes']>0 and re.fullmatch(r'[0-9a-f]{64}',r['sha256'])for r in minifier['markerMinified']) and minifier['combinedClasses']==['documentary','desk','state','vendor'] and {q for r in minifier['markerMinified']for q in r['sites']}==site_roster,'exact independent minifier source identities')
 wrapper='('+pathlib.Path(__file__).with_name('runtime.js').read_text()+')('+json.dumps(dict(key=KEY,seed=None,seedEnabled=False,seedId='fixture'),separators=(',',':'))+')'
 need(minifier['runtimeWrapperSha']==SHA(wrapper.encode()),'exact parsed native injection wrapper')
 bundled=minifier['bundled'];need(type(bundled['bytes'])is int and bundled['bytes']>0 and re.fullmatch(r'[0-9a-f]{64}',bundled['sha256']) and len(bundled['sites'])==7 and {x['kind']+'-'+x['phase']for x in bundled['sites']}==site_roster-{'vendor-embeddedBlob'}and all(type(x['owners'])is str and (type(x['glazing'])is str and x['glazing']!=x['owners']if x['kind']=='documentary'else x['glazing'] is None) for x in bundled['sites']if x['phase']=='ray'),'exact modeled source module closure preserves independent lexical distinct owner/glazing')

 sourcepins=read(root/'source-pins.json');need(sourcepins==read(pathlib.Path(__file__).with_name('source-pins.json'))==read(independent/'source-pins.json')and len(sourcepins)==77,'exact source pin roster retained');pins={q['path']:q for q in sourcepins}
 for p,q in pins.items():
  raw=pathlib.Path(p).read_bytes();need(len(raw)==q['bytes']and SHA(raw)==q['sha256']and hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==q['git'],'independent raw source pin '+p)
 lineage=read(root/'lineage.json');need(lineage==read(independent/'lineage.json')and lineage['base']==BASE and lineage['baseTree']==BASE_TREE and lineage['sourceTree']==SOURCE_TREE and lineage['qa']==revision and lineage['sourceCommit']==SOURCE_COMMIT and lineage['priorSourceCommit']==OLD_SOURCE_COMMIT and lineage['priorSourceTree']==OLD_SOURCE_TREE,'exact approved direct-source and first natural isolated QA lineage')
 natural=read(root/'first-natural-event.json');need(natural=={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':revision,'ref':BRANCH}and natural['created']is True and natural['forced']is False and natural['deleted']is False,'exact first natural branch event')
 for version in ('22','24'):
  tap=(root/('source'+version+'.tap')).read_text();need(re.search(r'^# tests 57$',tap,re.M)and re.search(r'^# pass 57$',tap,re.M)and re.search(r'^# fail 0$',tap,re.M)and re.search(r'^# cancelled 0$',tap,re.M)and re.search(r'^# skipped 0$',tap,re.M),'exact dual source57 TAP')
  orig=(root/('original'+version+'.tap')).read_text();need(re.search(r'^# pass 3$',orig,re.M)and re.search(r'^# fail 0$',orig,re.M),'original exact model/drawing source tests')
 index=capture_site_index(str(independent/'compiled'));transport=read(b/'transport.json');count=transport_check(transport,build,sites,case,expected['matte'],pins,index)
 ss=read(b/'snapshots.json');snap={q['name']:q for q in ss};need(len(ss)==len(snap)>0,'actual unique source snapshots')
 terminal_retention(read(b/'terminal-retention.json'),transport,snap,lambda n:(b/n).read_bytes(),{p.relative_to(b).as_posix()for p in (b/'terminal-chunks').rglob('*')if p.is_file()})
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
 verify_asset_event_roster(actions,transport,snap)
 files=read(b/'files.json');downloads=read(b/'downloads.json')
 for q in files:
  a,z=snap[q['before']],snap[q['after']];raw=(b/q['file']).read_bytes();need(q['actualChooser']is True and pathlib.Path(q['sourcePath']).name==q['name'] and q['name']==q['file'] and (len(raw),SHA(raw))==(q['bytes'],q['sha256']),'exact user-authorized test file bytes')
  e=between(a,z,transport);selected=[x for x in e if x['type']=='change'and x['id']=='amda-seam-file'and x['trusted']and len(x.get('files',[]))==1];need(len(selected)==1,'exact native file selection')
  f=selected[0]['files'][0];need(f['name']==q['name']and f['size']==len(raw)and abs(f['lastModified']-q['mtimeNs']/1e6)<=2,'exact native selected file identity/bytes');unchanged(a,z,'file selection itself cannot write')
  ev=doc(transport,a)[2];reads=[x for x in ev['fileReads']if selected[0]['ordinal']<x['ordinal']<z['ordinal']and x['name']==q['name']];need(len(reads)==1 and reads[0]['documentToken']==a['documentToken']and reads[0]['size']==len(raw)and reads[0]['lastModified']==f['lastModified']and selected[0]['ordinal']<reads[0]['ordinal']<reads[0]['resolvedOrdinal']<z['ordinal']and base64.b64decode(reads[0]['base64'],validate=True)==raw and reads[0]['raw']==reads[0]['resolvedRaw']==a['raw']and reads[0]['writes']==reads[0]['resolvedWrites']==a['writes']and reads[0]['lease']==reads[0]['resolvedLease']==a['lease']==lease_at(ev,reads[0]['ordinal'])==lease_at(ev,reads[0]['resolvedOrdinal']) and reads[0]['units']==reads[0]['resolvedUnits']==units(a['raw']),'actual native File read exact bytes and current lease')
  need(any(x['type']=='click'and x['trusted']and x['id']=='amda-seam-file'and x['ordinal']<selected[0]['ordinal']for x in e),'actual native file chooser click before selection')
  if q['name']=='valid-import.json':
   x=next(y for y in actions if y['kind']=='consent');before,after=snap[x['before']],snap[x['after']];need(z['ordinal']<=before['ordinal']and before['raw']==a['raw'],'exact current offered file linked to affirmative modal')
   s=state(raw.decode());s['revision']=max(state(before['raw'])['revision']+1,s['revision']);bracket_write(transport,before,after,s,used)
   ev=doc(transport,a)[2];modals=[x for x in ev['modals']if reads[0]['resolvedOrdinal']<x['ordinal']<after['ordinal']];need([x['method']for x in modals]==['showModal','close']and modals[0]['before']is False and modals[0]['after']is True and modals[1]['before']is True and modals[1]['after']is False and all(x['id']=='amda-seam-consent'and x['documentToken']==a['documentToken']and x['raw']==a['raw']and x['writes']==a['writes']and x['lease']==a['lease']for x in modals)and modals[0]['afterOrdinal']<before['ordinal']<modals[1]['ordinal']and all(lease_at(ev,x['ordinal'])==a['lease']for x in modals),'actual exact selected file opens current modal then native consent closes')
   need(not any(x['id']=='amda-seam-file'and x['type']in('change','cancel')and x['trusted']and selected[0]['ordinal']<x['ordinal']<after['ordinal']for x in ev['events']),'no later selection/cancellation invalidates current offered file')
  elif q['name'].startswith('bad-'):need(not z['ledger']['modal']and 'Import refused:'in z['ledger']['status'],'actual malformed file refusal')
 for q in downloads:
  a,z=snap[q['before']],snap[q['after']];unchanged(a,z,'native export cannot write')
  raw=(b/q['file']).read_bytes();need((len(raw),SHA(raw))==(q['bytes'],q['sha256']),'exact downloaded native file bytes')
  sel=q['selector'];kind='desk';v=state(a['raw'])
  if sel=='#amda-seam-save':need(raw==canonical(v).encode(),'exact canonical native state export');filename='amada-fictional-seam-'+str(v['revision'])+'.json'
  else:
   need(sel=='#amda-seam-report'and raw.endswith(b'\n')and equal_numeric(json.loads(raw),report(v)),'independent native neutral report');filename='amada-fictional-seam-report-'+str(v['revision'])+'.json'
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
  expectedRays={'doc-console','doc-background','history-console','history-background','desk-passive',*['desk-'+'-'.join(a)+'-'+str(i+2)for i,a in enumerate((['inspect','B','S13'],['toggle'],['draft','A'],['inspect','A','S40'],['toggle'],['blank'],['full'],['draft','B'],['reset']))]}
  preview=[q for q in actions if q['kind']=='preview'];need(rn==expectedRays and len(rays)==len(expectedRays)and len(preview)==6 and {preview_key(gs[q['geometry']])for q in preview}=={'001','000','100','101'}and [q['control']for q in preview]==['lid','load','lid','lid','load','lid'],'exact four original direct inert lid/load states and all native preview actions')
  forms=[q for q in actions if q['kind']=='loopForm'];need(len(forms)==4 and {x['name']for x in forms}=={'form-draft','form-site','form-toggle','form-reset'},'exact native source form controls')
  need(ak=={'preview':6,'loopForm':4,'partPrime':3,'part':28,'assetSelect':2}and [(q['name'],q['target'])for q in actions if q['kind']=='assetSelect']==[('normal-asset-history','history'),('normal-asset-direct','direct')]and [(x['asset'],x['id'])for x in actions if x['kind']=='part']==[('direct',x)for x in DIRECT_PARTS]+[('history',x)for x in HISTORY_PARTS]and len(downloads)==2,'complete native all28 documentary groups and nine detached owned ray actions')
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
  a,z=snap['valid-cancel.json:after'],snap['dialog-rejected'];unchanged(a,z,'native reject');need(a['ledger']['modal']and not z['ledger']['modal']and any(x['trusted']and x['type']=='click'and x['id']=='amda-seam-reject'for x in between(a,z,transport)),'exact actual native reject')
 elif case=='gl':need(ak=={'gl':3}and {q['name']for q in actions}=={'delayed-documentary','ledger-live','documentary-live'},'complete actual native GL roster')
 elif case=='lifecycle':need(ak=={'lifecycle':1}and rn=={'lifecycle-write','lifecycle-successor'},'complete actual native lifecycle')
 elif case=='integrity':
  a,z=snap['corrupt-start'],snap['integrity-recovered'];need(a['raw']=='wrong\x00\ud800\n'and a['writes']==z['writes']==0 and len(downloads)==1 and any(q['type']=='storage'and q['trusted']and q.get('storageLocal')and q.get('key')==KEY and q.get('oldValue')==a['raw']and q.get('newValue')==z['raw']for q in between(a,z,transport)),'actual lossless corrupt source raw/peer recovery')
  end=snap['integrity-retired'];need(end['raw']==a['raw']and end['writes']==z['writes']==0 and end['ledger']['authority']=='Read only'and end['ledger']['reading'].startswith('Last verified snapshot, not current · ')and end['ledger']['chartNote']=='Last verified fictional outlines only; current record unknown.' and end['ledger']['save']and end['ledger']['report'],'exact native later peer corruption, no fabricated current state or export')

 elif case=='viewport':need(ak=={'viewport':10}and {(q['canvas'],q['name'])for q in actions}=={(i,n)for i in(DOC,DESK)for n in ('collapsed','positive','fractional','subpixel','recovered')},'complete both-source native layout intervention cases')
 else:
  need(ak=={'visualCam':28,'loopForm':8,'preview':4,'assetSelect':4}and [(q['name'],q['target'])for q in actions if q['kind']=='assetSelect']==[('visual-'+t+'-asset-'+v,v)for t in ('light','dark')for v in ('history','direct')]and {q['name']for q in actions if q['kind']=='preview'}=={theme+'-visual-lid-'+state for theme in ('light','dark')for state in ('open','close')}and not rn and len(roles)==18 and len([q for q in images if q['kind']=='webgl'])==28 and len([q for q in images if q['kind']=='chart'])==12 and len([q for q in images if q['kind']=='file'])==2,'exact both-theme native image and action roster')
  layout_checks(layout,case,snap)
  want={(theme+'-'+asset+'-'+view,'#'+id,'webgl')for theme in('light','dark')for asset,id,opts in [('direct',DOC,('whole','shroud','fixture','console','rear')),('history',DOC,('whole','shroud','console','rear','side')),('desk',DESK,('overview','cards','draftA','draftB'))]for view in opts}
  for theme in ('light','dark'):
   want.update((theme+'-chart-'+kind+'-'+tag,'#amda-seam-chart-'+kind,'chart')for tag in('initial','toggleB','blankA')for kind in ('a','b'));want.add((theme+'-file-control','.amda-io label:has(#amda-seam-file)','file'));want.update((theme+'-reference-'+name,'#amda-references img[src="/equipment/08-08/'+name+'.svg"]','photo')for name in ('front','work'))
   want.update((theme+'-role-'+v.replace('#','').replace('.','-'),v,'role')for v in ROLE_TAGS)
  ordinary=[(x['name'],x['selector'],x['kind'])for x in images if x['kind']!='table'];need(len(ordinary)==len(want)and set(ordinary)==want and len({x['name']for x in images})==len(images),'exact source visual names/selectors and theme roster')
  need({(x['name'],x['selector'])for x in roles}=={(n,v)for n,v,k in want if k=='role'},'exact typed native role census')
  need(all(x['selector'] in ('.amda-scroll:has(#amda-seam-summary-table)','.amda-scroll:has(#amda-seam-edge-table)','.amda-scroll:has(#amda-seam-record-table)') and re.fullmatch(r'(light|dark)-table-(summary|edge|record)-\d+-\d+',x['name'])for x in images if x['kind']=='table'),'exact native table owner/name roster')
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
    d,l=a['documentary'],a['ledger'];want={'h1.pageTitle':TITLE,'#amda-doc-asset':d['asset'],'#amda-doc-part-info':d['partInfo'],'#amda-seam-reading':l['reading'],'#amda-seam-comparison':l['comparison'],'#amda-seam-selection':l['selection'],'#amda-seam-chart-note':l['chartNote'],'#amda-seam-authority':l['authority'],'#amda-seam-status':l['status']}[q['selector']]
    need(sum(r['name']==q['name']and r['selector']==q['selector']and r['detail']==q['detail']for r in roles)==1,'actual source role image receipt');glyphs+=role_verify(im,q['detail'],theme,q['clip'],want,b,(*doc(transport,a)[:2],a))
  for theme in ('light','dark'):
   for i in ('summary','edge','record'):
    subset=[q for q in images if q['kind']=='table'and q['name'].startswith(theme+'-table-'+i+'-')];need(subset,'native source summary/locus table tiles');glyphs+=table_verify(b,subset,theme,state(snap[theme+'-visual-end']['raw']))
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
  const e={id:'amda-seam-authority',tagName:'STRONG',isConnected:true,textContent:text,getBoundingClientRect:box,children:[]};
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
  q=dict(id='amda-seam-authority',tag='STRONG',text=text,rect=dict(zip(('x','y','width','height'),owner['rect'])),style=dict(fontStyle='normal',font=family,weight='700',size=size),fontReady=True,fonts=[dict(family=face,status='loaded',weight='700',style='normal'),dict(family='Bodoni MT Compressed',status='unloaded',weight='400',style='normal')],nodes=[dict(node=0,text=text,lines=[[25,410,135,24]],**owner)],members=[dict(char=c,offset=i,end=i+1,node=0,rect=[25+i*8,410,8,24],owner=copy.deepcopy(owner),fontStyle='normal',font=family,weight='700',size=size)for i,c in enumerate(text)if not c.isspace()])
  p=dict(fontDomain=dict(blank=dict(url='about:blank',id='FRAME',loaderId='BLANK'),dom={},css={},target='TARGET'));d=dict(frame=dict(id='FRAME',loaderId='LOADER',url='http://local/simulations/equipment/08-08/review/'));a=dict(frame='FRAME',loader='LOADER',url=d['frame']['url'],client=[305,844]if size=='20px'else[753,844])
  def check(t):return dict(family=face,style='normal',weight='700',size=size,text=t,query='normal 700 '+size+' "Twentieth Century"',ready=True)
  ready=dict(id=q['id'],tag=q['tag'],connected=True,ownerDocument=True,rect=owner['rect'],text=text,root=check(text),nodes=[dict(node=0,text=text,**owner)],members=[dict(**{k:v[k]for k in ('node','offset','end','char','rect','owner')},**check(v['char']))for v in q['members']],faces=[dict(family=face,status='loaded',weight='700',style='normal')])
  r=dict(ready=ready,selector='#amda-seam-authority',nativeNode=dict(nodeId=12,backendNodeId=34,nodeName='STRONG',localName='strong'),fonts=[dict(isCustomFont=True,familyName=face,postScriptName='TwentiethCenturyBold',glyphCount=15)],frame=d['frame'],target='TARGET')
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

def native_nested_title_producer_fixture():
 raw=pathlib.Path(__file__).with_name('runtime.js').read_text();a=raw.index(' q.chartNative=id=>');b=raw.index(' q.snapshot=',a);expr=raw[a:b].strip().removeprefix('q.chartNative=').removesuffix(';')
 js=r"""
 const assert=require('node:assert/strict'),make=new Function('el','document','getComputedStyle','return ('+process.argv[1]+')');
 const doc={fonts:[]},rect=()=>({x:0,y:0,width:255,height:165.75}),ctm=()=>({a:.6375,b:0,c:0,d:.6375,e:0,f:0});
 const title={tagName:'title',attributes:[],childElementCount:0,textContent:'S13 · East · unmarked',ownerDocument:doc,isConnected:true,children:[],getBoundingClientRect:()=>({x:0,y:0,width:0,height:0})};
 const leaf={tagName:'rect',attributes:[{name:'data-site',value:'S13'}],childElementCount:1,textContent:title.textContent,ownerDocument:doc,isConnected:true,children:[title],getBoundingClientRect:rect,getScreenCTM:ctm};
 const root={tagName:'svg',attributes:[],childElementCount:1,ownerDocument:doc,isConnected:true,children:[leaf],getBoundingClientRect:rect,getScreenCTM:ctm,getAttribute:k=>k==='viewBox'?'0 0 400 260':null,preserveAspectRatio:{baseVal:{align:6,meetOrSlice:1}},contains:x=>x===leaf||x===title};
 const styles={fontFamily:'Twentieth Century',fontSize:'14px',fontWeight:'400',fontStyle:'normal',letterSpacing:'normal',fill:'rgb(0,0,0)',stroke:'none',strokeWidth:'0px',strokeDasharray:'none',opacity:'1',fillOpacity:'1',strokeOpacity:'1',display:'inline',visibility:'visible',textAnchor:'start'};doc.fonts.check=()=>true;
 const fn=make(id=>id==='amda-seam-chart-a'?root:null,doc,()=>styles);const r=fn('amda-seam-chart-a');assert.equal(r.kids.length,2);assert.deepEqual(r.kids[0].ctm,[.6375,0,0,.6375,0,0]);assert.deepEqual(r.kids[1].path,[0,0]);assert.equal(r.kids[1].ctm,null);assert.equal(r.kids[1].text,title.textContent);assert.equal(r.kids[1].owner,true);
 title.tagName='rect';assert.throws(()=>fn('amda-seam-chart-a'));title.tagName='title';assert.throws(()=>fn('foreign'));
 process.stdout.write(JSON.stringify({positive:1,negative:2}));
 """
 r=json.loads(subprocess.check_output(['node','-e',js,expr],text=True));need(r=={'positive':1,'negative':2},'exact native nested title instrumented producer; no generic no-CTM waiver');return r['positive'],r['negative']

def amada_chart_raster_fixture():
 import cairosvg
 from xml.sax.saxutils import escape
 def color(x):return '#'+''.join(f'{v:02x}'for v in x)
 def image(E,size,theme,mutation=None):
  paper=(232,223,206)if theme=='light'else(48,47,45);grid=(136,125,110)if theme=='light'else(146,134,116);accent=(146,90,37)if theme=='light'else(231,184,120);svg=[]
  for e in E:
   if e['tag']!='rect':continue
   a=e['attrs'].copy()
   if e['paint']=='paper':a['fill']=color(paper)
   elif e['paint']=='cell':
    c=e['cell'];a['fill']=color((217,182,111)if c['mark']else(90,81,73));a['stroke']=color(accent if c['matched']else grid);a['stroke-width']=2.5 if c['matched']else .8
   if mutation and e['paint']=='cell'and e['cell']['matched']:
    if mutation=='erase':a['fill']='none'
    elif mutation=='magenta':a['fill']='#ff00ff'
    elif mutation=='outline':a.pop('stroke',None)
   svg.append('<rect '+' '.join(f'{k}="{escape(str(v))}"'for k,v in a.items())+'/>')
  H=260;ss='<svg xmlns="http://www.w3.org/2000/svg" width="400" height="260" viewBox="0 0 400 260">'+''.join(svg)+'</svg>';return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=ss.encode(),output_width=size,output_height=round(size*H/400)))).convert('RGB')
 def test(E,im,theme):
  paper=(232,223,206)if theme=='light'else(48,47,45);grid=(136,125,110)if theme=='light'else(146,134,116);accent=(146,90,37)if theme=='light'else(231,184,120);s=min(im.width/400,im.height/260);t=[s,0,0,s,(im.width-400*s)/2,(im.height-260*s)/2];clip=[0,0,*im.size];n=0
  for e in E:
   if e['paint']=='cell':
    c=e['cell'];n+=source_chart_rect_pixels(im,t,clip,e,(217,182,111)if c['mark']else(90,81,73),accent if c['matched']else grid,paper,E)
  return n
 positive=negative=0
 for theme in('light','dark'):
  for width in(255,320,480):
   for pattern in([0]*40,[1]*40,[i%2 for i in range(40)]):
    st=state(None);st['marks']['A']=pattern
    for id in('amda-seam-chart-a','amda-seam-chart-b'):
     E=svg_expected(st,id);im=image(E,width,theme);need(test(E,im,theme)>=160,'exact modeled source 40 cell fill/outline raster');positive+=1
 for theme in('light','dark'):
  for mut in('erase','magenta','outline'):
   E=svg_expected(state(None),'amda-seam-chart-a');im=image(E,255,theme,mut)
   try:test(E,im,theme)
   except AssertionError:negative+=1
   else:raise AssertionError('forged modeled source chart raster accepted')
 return positive,negative
def amada_rotated_source_glyph_fixture():
 positive=negative=0
 paper=(232,223,206);ink=(17,17,17)
 for rot,txt,x in [(90,'East',382),(-90,'West',18),(0,'Draft B',200)]:
  y=113;size=16 if rot else 22;weight='400'if rot else'700';e=dict(attrs={'x':x,'y':y,'text-anchor':'middle'},text=txt,rotation=rot,size=size,weight=weight);t=[1,0,0,1,0,0];q=dict(ctm=t,fonts=[dict(family='Twentieth Century',status='loaded',weight='700',style='normal')]);m=chart_element_ctm(t,e);key='Twentieth Century/'+weight;ft=ImageFont.truetype(FONT_PATHS[key],size)
  with TTFont(FONT_PATHS[key],lazy=True)as fn:em=fn['head'].unitsPerEm;asc=fn['hhea'].ascent*size/em;desc=-fn['hhea'].descent*size/em
  adv=[source_prefix_advance(ft,txt,i,-.025*size)for i in range(len(txt)+1)];first=x-adv[-1]/2
  rows=[];layer=Image.new('RGBA',(400,260),(0,0,0,0));draw=ImageDraw.Draw(layer)
  for i,ch in enumerate(txt):
   lo=first+adv[i];hi=first+adv[i+1];r=[lo,y-asc,hi-lo,asc+desc];rows.append(dict(i=i,char=ch,start=[lo,y],end=[hi,y],extent=r,rect=transform_rect2(m,r)));draw.text((lo,y),ch,font=ft,fill=(*ink,255),anchor='ls')
  layer=layer.rotate(-rot,center=(x,y));im=Image.new('RGB',(400,260),paper);im.paste(layer,mask=layer.getchannel('A'))
  a=dict(text=txt,ctm=m,rect=transform_rect2(m,[first,y-asc,adv[-1],asc+desc]),glyphs=rows,css=dict(fill='rgb(17, 17, 17)',font='Twentieth Century',weight=weight,size=str(size)+'px',fontStyle='normal',fontQuery='normal '+weight+' '+str(size)+'px Twentieth Century',fontReady=True,opacity='1',fillOpacity='1',strokeOpacity='1',letterSpacing=str(-.025*size)+'px'))
  need(chart_native_members(im,dict(clip=[0,0,400,260]),a,e,q,paper,ink,set())==sum(not c.isspace()for c in txt),'exact independent rotated source glyph fixture');positive+=1
  for mut in ('ctm','baseline','blank','swap'):
   b=copy.deepcopy(a);z=im.copy()
   if mut=='ctm':b['ctm'][4]+=20
   elif mut=='baseline':b['glyphs'][0]['start'][1]+=2
   elif mut=='blank':z=Image.new('RGB',im.size,paper)
   else:b['glyphs'][0]['char'],b['glyphs'][1]['char']=b['glyphs'][1]['char'],b['glyphs'][0]['char']
   try:chart_native_members(z,dict(clip=[0,0,400,260]),b,e,q,paper,ink,set())
   except AssertionError:negative+=1
   else:raise AssertionError('forged modeled rotated native glyph accepted')
 return positive,negative

def exact_source_root_label_fixture():
 positive=negative=0
 def no(f):
  nonlocal negative
  try:f()
  except (AssertionError,KeyError,ValueError,TypeError):negative+=1;return
  raise AssertionError('forged native same-owner source role/label accepted')
 # Actual-shaped status text and real pinned Schola raster, source direct
 # root owner (not synthetic child style). Root and member font metrics
 # must agree, irrespective of valid pixels.
 text='Saved fictional seam revision 4';face='TeX Gyre Schola';font=ImageFont.truetype(FONT_PATHS[face+'/400'],20);paper,ink=paper_ink('light')
 style=dict(font='"TeX Gyre Schola", serif',weight='400',fontStyle='normal',size='20px',color='rgb(17, 17, 17)',opacity='1',transform='none',letterSpacing='normal')
 query=font_query(style);fonts=[dict(family=face,status='loaded',weight='400',style='normal')];widths=[math.ceil(font.getlength(v))+1 for v in text];H=30;W=sum(widths);im=Image.new('RGB',(W,H),paper);draw=ImageDraw.Draw(im);x=0
 bounds=[0,0,W,H];owner=dict(path=[],tag='SPAN',connected=True,within=True,rect=bounds);members=[]
 for i,c in enumerate(text):
  w=widths[i]
  if not c.isspace():
   bb=font.getbbox(c,anchor='ls');ox=x+(w-(bb[2]-bb[0]))/2-bb[0];draw.text((ox,23),c,font=font,fill=ink,anchor='ls')
   members.append(dict(style,char=c,node=0,offset=i,end=i+1,rect=[x,0,w,H],owner=owner.copy(),fontQuery=query,fontReady=True))
  x+=w
 node=dict(owner,node=0,text=text,lines=[bounds.copy()]);q=dict(id='amda-seam-status',tag='SPAN',rootTag='SPAN',theme='light',text=text,rect=dict(x=0,y=0,width=W,height=H),fontReady=True,fontQuery=query,style=style.copy(),nodes=[node],members=members,fonts=fonts)
 def check(o):return role_verify(im,o,'light',[0,0,W,H],text)
 need(check(q)==27,'exact independently reproduced same-owner source status 27 glyph raster');positive+=1
 for fields in (dict(size='999px'),dict(font='"Futura Book", sans-serif'),dict(size='18px'),dict(weight='700')):
  bad=copy.deepcopy(q);bad['style'].update(fields);bad['fontQuery']=font_query(bad['style']);no(lambda bad=bad:check(bad))
 for fields in (dict(size='18px'),dict(weight='700'),dict(font='"Futura Book", sans-serif')):
  bad=copy.deepcopy(q);bad['members'][0].update(fields);bad['members'][0]['fontQuery']=font_query(bad['members'][0]);no(lambda bad=bad:check(bad))
 bad=copy.deepcopy(q);bad['nodes'][0]['rect']=[0,0,W-1,H];[v['owner'].update(rect=[0,0,W-1,H])for v in bad['members']];no(lambda:check(bad))
 for tag in ('TH','TD'):
  c=copy.deepcopy(q);c.update(style);c['nodes'][0]['tag']=tag
  for v in c['members']:v['owner']['tag']=tag
  need(plain_source_font_owner(c,c,fonts,bounds,tag,c['nodes'],c['members'])==(face+'/400',20.),'exact same-owner modeled source table cell descriptor');positive+=1
  for fields in (dict(size='999px'),dict(font='"Futura Book", sans-serif'),dict(size='18px'),dict(weight='700')):
   bad=copy.deepcopy(c);bad.update(fields);bad['fontQuery']=font_query(bad);no(lambda bad=bad:plain_source_font_owner(bad,bad,fonts,bounds,tag,bad['nodes'],bad['members']))
 # Direct0 native-shaped source geometry and independent nearest actual
 # foreground source label oracle. No physical/native observation claimed.
 expected=json.loads(subprocess.check_output(['node','scripts/equipment-models/08-08/geometry.mjs'],text=True));W,H=325,340;cx,cy=25,50;c=dict(kind='documentary',asset='direct',lidPreview='false',loadPreview='true',flipPreview=None)
 (p,target),B=preset(c,'documentary','cabinet');z=normalized(sub(p,target));x=normalized(cross([0,1,0],z));y=cross(z,x);t=0.;aspect=W/H
 for X in(B[0][0],B[1][0]):
  for Y in(B[0][1],B[1][1]):
   for Z in(B[0][2],B[1][2]):
    v=sub([X,Y,Z],p);depth=-sum(a*b for a,b in zip(v,z));t=max(t,abs(sum(a*b for a,b in zip(v,x)))/(depth*aspect),abs(sum(a*b for a,b in zip(v,y)))/depth)
 fov=max(38,math.degrees(2*math.atan(t/.88)));f=1/math.tan(math.radians(fov)/2);near,far=.006,15
 c.update(matrix=[*x,0,*y,0,*z,0,*p,1],projection=[f/aspect,0,0,0,0,f,0,0,0,0,-(far+near)/(far-near),-1,0,0,-2*far*near/(far-near),0],rect=dict(x=cx,y=cy,width=W,height=H,right=cx+W,bottom=cy+H))
 c['inverse']=[aspect/f,0,0,0,0,1/f,0,0,0,0,0,1/c['projection'][14],0,0,-1,c['projection'][10]/c['projection'][14]]
 from ray import source_visible_part_point
 rows=[{**m,'uuid':'independent-'+'.'.join(map(str,m['path']))}for m in expected['directVariants'][preview_key(c)]]
 pt=source_visible_part_point(c,rows,'0');need(pt is not None,'direct source visible foreground');X,Y,_=project(c,pt);w,h=150.,40.;lx=min(max(X-w/2,cx+.5),cx+W-w-.5);ly=min(max(Y-1.1*h,cy+.5),cy+H-h-.5);text=DIRECT_PARTS['0'][0]
 dataset=dict(anchorX=str(X-cx),anchorY=str(Y-cy),sourcePart='0',sourceAsset='direct',shifted=str(lx!=X-w/2 or ly!=Y-1.1*h).lower())
 v=dict(id='amda-doc-part-label',tag='DIV',owner=True,ownerDocument=True,documentToken='D',parent='amda-doc-viewport',canvas=DOC,checked=True,theme='light',hidden=False,display='block',visibility='visible',position='absolute',pointerEvents='none',zIndex='1',opacity='1',transform='none',boxSizing='border-box',offsetParentOwner=True,text=text,rect=dict(x=lx,y=ly,width=w,height=h),viewport=[cx,cy,W,H],scrollSize=[148,38],clientSize=[148,38],maxWidth=str(.8*W)+'px',dataset=dataset,left=str(lx-cx)+'px',top=str(ly-cy)+'px',background='rgb(245, 241, 230)',border='rgb(41, 39, 32)')
 d=dict(assetMode='direct',part='0',partInfo=text+' · documentary',label=True,labelHidden=False,labelText=text,labelRect=dict(v['rect'],right=lx+w,bottom=ly+h),labelDataset=copy.deepcopy(dataset),labelOwner=True)
 a=dict(documentary=d,theme='light',documentToken='D');q=dict(floatingLabelBefore=v,floatingLabelAfter=copy.deepcopy(v))
 need(floating_label_geometry(q,a,a,c,expected)==(lx,ly,w,h),'exact direct source native-shaped visible current label snapshot');positive+=1
 for fields in (dict(labelHidden=True),dict(labelRect=dict(x=lx+60,y=ly,width=w,height=h,right=lx+60+w,bottom=ly+h)),dict(labelOwner=False),dict(labelText='Foreign label'),dict(labelDataset=dict(dataset,sourcePart='5')),dict(labelDataset=dict(dataset,anchorX='99'))):
  bad=copy.deepcopy(a);bad['documentary'].update(fields);no(lambda bad=bad:floating_label_geometry(q,bad,bad,c,expected))
 bad=copy.deepcopy(a);bad['documentToken']='FOREIGN';no(lambda:floating_label_geometry(q,bad,bad,c,expected))
 for fields in (dict(ownerDocument=False),dict(documentToken='FOREIGN')):
  bad=copy.deepcopy(q);bad['floatingLabelBefore'].update(fields);bad['floatingLabelAfter'].update(fields);no(lambda bad=bad:floating_label_geometry(bad,a,a,c,expected))
 hidden={k:None for k in dataset};hv=dict(v,checked=False,hidden=True,display='none',visibility='hidden',dataset=hidden,rect=dict(x=0,y=0,width=0,height=0));hd=dict(d,label=False,labelHidden=True,labelDataset=hidden,labelRect=dict(hv['rect'],right=0,bottom=0));ha=dict(a,documentary=hd);hq=dict(floatingLabelBefore=hv,floatingLabelAfter=copy.deepcopy(hv))
 need(floating_label_geometry(hq,ha,ha,c,expected)is None,'truthful checked-off native hidden label snapshot');positive+=1
 bad=copy.deepcopy(ha);bad['documentary']['labelDataset']=dataset;no(lambda:floating_label_geometry(hq,bad,bad,c,expected))
 bad=copy.deepcopy(ha);bad['documentary']['labelRect']=d['labelRect'];no(lambda:floating_label_geometry(hq,bad,bad,c,expected))
 return positive,negative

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

def amada_narrow390_edge_color_fixture():
 # Exact retained fifth source compositor pixel triplets only, not new
 # actual evidence; the native geometry/source-owned joins are tested in
 # independent retained native replay and mandatory in every new run.
 rows=AMADA_EDGE_COLOR_FIXTURES;need(len(rows)==84,'complete finite historical native AA color fixture roster')
 p=n=0;seen=set()
 for a in rows:
  signature=(a['draft'],a['theme'],a['x'],a['y']);need(signature not in seen,'unique retained source pixel fixture');seen.add(signature)
  theme=a['theme'];edge='top'if a['y']==105 else'bottom';pixel=tuple(a['sample']);inside=tuple(a['inside']);outside=tuple(a['outside']);paper=matte_palette(theme)
  view='draft'+a['draft'];X=a['x'];Y=a['y'];need(amada_edge_blend(pixel,inside,outside,theme,edge,view,X,Y),'exact retained paired source AA color fixture');p+=1
  forged=(255,0,255);alpha=.5 if edge=='top'else .25;co=tuple(round(b+alpha*(v-b))for b,v in zip(paper,forged))
  # Reassign the entire inward color and matching blended pixel, not
  # just one edge sample. The previous V9 predicate accepted this.
  for changed in ((paper,inside,outside),((255,0,255),inside,outside),(pixel,paper,outside),(pixel,inside,(0,0,0)),(co,forged,outside)):
   try:amada_edge_blend(*changed,theme,edge,view,X,Y)
   except AssertionError:n+=1
   else:raise AssertionError('modeled erased or foreign source AA pixel was accepted')
 expected={(v[-1],theme,x,105)for v,xs in AMADA_DRAFT_TOP.items()for x in xs for theme in ('light','dark')}|{(v[-1],theme,x,345)for v in AMADA_DRAFT_TOP for x in AMADA_DRAFT_BOTTOM for theme in ('light','dark')}
 need(seen==expected,'exact all original two draft source edge rows/themes')
 return p,n

def selftest():
 positive=negative=0
 def yes(v):nonlocal positive;need(v,'modeled source/QA positive');positive+=1
 def no(f):
  nonlocal negative
  try:f()
  except (AssertionError,ValueError,KeyError,TypeError,IndexError):negative+=1;return
  raise AssertionError('modeled forged native receipt accepted')
 # Exact retained desktop native first summary tile owner begins at x32.5.
 # Outer guard agrees with the existing strict physical ceil-left crop.
 actual=dict(rect=[32.5,450.15625,1360,111.15625],rowRect=[32.5,482.125,1360,36.3125]);clip=[33,482,1392,519]
 yes(table_outer_clip(dict(clip=clip),actual))
 for bad in ([32,482,1392,519],[34,482,1392,519],[33,481,1392,519],[33,482,1394,519],[33,482,1392,520]):no(lambda bad=bad:table_outer_clip(dict(clip=bad),actual))
 # Native source owner physical height proof: exact actual narrow768
 # summary row and independently modeled source V3 record end padding.
 layout=dict(height=111.15625,width=703,offsetHeight=111,offsetWidth=703,boxSizing='border-box',transform='none',borderTop='0px',borderBottom='0px',borderLeft='0px',borderRight='0px',paddingTop='0px',paddingBottom='0px',paddingLeft='0px',paddingRight='0px')
 dim=dict(client=[703,111],scroll=[703,111],rows=3,layout=layout)
 row=dict(layout=copy.deepcopy(layout),rect=[25,321.640625,703,111.15625],rowRect=[25,411.609375,703,21.1875],top=0);content=dict(top=89.96875,height=21.1875,clientTop=0)
 yes(table_vertical_bounds(dim,row,content,False))
 for fld,val in [('offsetHeight',112),('transform','matrix(1,0,0,1,0,1)'),('borderBottom','1px'),('paddingBottom','1px'),('height',111.)]:
  d=copy.deepcopy(dim);r=copy.deepcopy(row);d['layout'][fld]=r['layout'][fld]=val;no(lambda d=d,r=r:table_vertical_bounds(d,r,content,False))
 d=copy.deepcopy(dim);r=copy.deepcopy(row);r['rowRect'][1]+=.03125;no(lambda:table_vertical_bounds(d,r,content,False))
 d=copy.deepcopy(dim);r=copy.deepcopy(row);r['layout']['offsetHeight']=112;no(lambda:table_vertical_bounds(d,r,content,False))
 d=dict(client=[240,433],scroll=[384,917],rows=41,layout=dict(layout,height=448,width=255,offsetHeight=448,offsetWidth=255,paddingBottom='1px'));r=dict(layout=copy.deepcopy(d['layout']),rect=[25,0,255,448],rowRect=[25,411.09375,384,21.1875],top=484);c=dict(top=895.09375,height=21.1875,clientTop=0)
 yes(table_vertical_bounds(d,r,c,True));bad=copy.deepcopy(r);bad['top']=483;bad['rowRect'][1]+=1;no(lambda:table_vertical_bounds(d,bad,c,True))
 for width,client in ((255,240),(325,310)):
  d=dict(client=[client,433],scroll=[384,917],rows=41,layout=dict(layout,height=448,width=width,offsetHeight=448,offsetWidth=width,paddingBottom='1px'));r=dict(layout=copy.deepcopy(d['layout']),rect=[25,0,width,448],rowRect=[25,411.09375,384,21.1875],top=484)
  clip=[25,411,25+client,433];yes(exact_table_pixel_clip(d,r,clip,width+65,844))
  no(lambda:exact_table_pixel_clip(d,r,[25,411,25+width,433],width+65,844))
  for k,val in [('offsetWidth',width-15),('borderRight','1px'),('width',width-15),('paddingRight','1px')]:
   bad=copy.deepcopy(d);a=copy.deepcopy(r);bad['layout'][k]=a['layout'][k]=val;no(lambda bad=bad,a=a:exact_table_pixel_clip(bad,a,clip,width+65,844))
 ft=ImageFont.truetype(FONT_PATHS['Twentieth Century/400'],16);word='North';spacing=-.4
 v=source_prefix_advance(ft,word,2,spacing);w=source_prefix_advance(ft,word,3,spacing);yes(abs((w-v)-5.4125)<.05 and abs((w-v)-(ft.getlength(word[:3])-ft.getlength(word[:2])+spacing))>.75)
 # Exact two finite source-native asset selections: prospective receipt,
 # not a retroactive bootstrap or successful actual asset claim.
 for old,target in (('direct','history'),('history','direct')):
  a=dict(documentary=dict(assetMode=old),page=0,loader='L',frame='F',documentToken='D',url='http://127.0.0.1:8123'+ROOT,raw=None,writes=0,lease=1,ordinal=10,time=10.,timeOrigin=100.)
  z=dict(a,documentary=dict(assetMode=target),ordinal=15,time=15.)
  common=dict(token=1,documentToken='D',raw=None,units=None,writes=0)
  ev=dict(documentToken='D',leaseEvents=[dict(common,stage='request',ordinal=1,time=1.,name=KEY,mode='exclusive',ifAvailable=True),dict(common,stage='callback',ordinal=2,time=2.,name=KEY,mode='exclusive',granted=True)])
  props=dict(id='amda-doc-asset-mode',stage='early',tag='SELECT',trusted=True,selectCurrent=True,selectValue=target,selectOptions=asset_options(target),phase=1,currentWindow=True,targetWindow=False,targetDocument=False,currentTargetNull=False,timeOrigin=a['timeOrigin'],url=a['url'],documentToken='D',raw=None,rawUnits=None,writes=0,lease=1)
  rows=[dict(props,type='input',ordinal=11,time=11.,eventToken=8),dict(props,type='change',ordinal=12,time=12.,eventToken=9)];ev['events']=rows
  yes(asset_native_events(a,z,target,rows,ev)==rows)
  probe=dict(id='amda-doc-asset-mode',tag='SELECT',current=True,value=old,disabled=True,options=asset_options(old),status=ASSET_LOADING)
  yes(asset_probe_verify(probe,old,True,ASSET_LOADING))
  for fld,val in [('current',False),('disabled',1),('status','foreign'),('options',[]),('value',target)]:no(lambda fld=fld,val=val:asset_probe_verify(dict(probe,**{fld:val}),old,True,ASSET_LOADING))
  for fld,val in [('selectValue',old),('selectOptions',[]),('trusted',False),('currentWindow',False),('eventToken',8),('phase',2),('lease',None),('raw','foreign'),('time',9.),('documentToken','foreign')]:
   q=copy.deepcopy(rows);q[1][fld]=val;no(lambda q=q:asset_native_events(a,z,target,q,ev))
  for q in (rows[:1],rows[::-1],rows+[dict(rows[-1],ordinal=13,eventToken=10)],[rows[0],dict(rows[1],selectOptions=[dict(x,disabled=True)for x in rows[1]['selectOptions']])]):
   no(lambda q=q:asset_native_events(a,z,target,q,ev))
  transport=[dict(id=0,documents=[dict(frame={'loaderId':'L','id':'F'},evidence=ev)])];snaps={'before':a,'after':z};actions=[dict(kind='assetSelect',before='before',after='after',target=target)]
  yes(verify_asset_event_roster(actions,transport,snaps))
  no(lambda:verify_asset_event_roster([],transport,snaps));no(lambda:verify_asset_event_roster(actions+actions,transport,snaps))
 # Exact tiny retained prior actual Chromium crops only (not current
 # native evidence). Preserve genuine source Range baseline and center.
 punctuation=[{"name":"light-chart-a-initial","text":"/","baseline":9.306249999999977,"center":1.921875,"ink":[17,17,17],"paper":[232,223,206],"raw":"iVBORw0KGgoAAAANSUhEUgAAAAQAAAAMCAIAAADKwItEAAAAe0lEQVR4nGN8cf8cAwwwMSABFA4LhPp5Z3vzOjaIzK8nl66ya2szMTAwMPx8d+Emm5aWEBMDA8PPV1evMagaSLExMTAwvL569ae6tgw7AxPD3xcXLv3S0pNgZ2BgYnh5+9ovVQMpNgYGBqbXN69+UtBS5mJgYGBgRHYOAPQsJe0+I38bAAAAAElFTkSuQmCC"},{"name":"light-chart-a-initial","text":"·","baseline":9.431249999999977,"center":1.625,"ink":[17,17,17],"paper":[232,223,206],"raw":"iVBORw0KGgoAAAANSUhEUgAAAAMAAAAMCAIAAAAoHJA9AAAAQElEQVR4nGN8cf8cAwMDAwMDEwMM4GL9fPPu008GJoYP57vSExNnX2V8cf/cp8ePPgnIsTAwMPDJyvERYwoEAABH+xMRUn6l6AAAAABJRU5ErkJggg=="},{"name":"light-chart-b-initial","text":"/","baseline":9.837499999999977,"center":1.921875,"ink":[17,17,17],"paper":[232,223,206],"raw":"iVBORw0KGgoAAAANSUhEUgAAAAQAAAAMCAIAAADKwItEAAAAd0lEQVR4nHWJMQuCQBhAXx9yB41OIg1BSHAH4n/0/7T2L0KET5CCFgdLcHC7g8BBgpbe8ni83fi88UX44X8km8LjWl/MduLQqvVeAMLc9Ma5VIDw1o6iyo0Ak2o4+4NF+IxNG12ZWRBe9y4WVW4AmXpdju60B1gBLu0jWQfWH44AAAAASUVORK5CYII="},{"name":"light-chart-b-initial","text":"·","baseline":9.962499999999977,"center":1.625,"ink":[17,17,17],"paper":[232,223,206],"raw":"iVBORw0KGgoAAAANSUhEUgAAAAMAAAAMCAIAAAAoHJA9AAAAPklEQVR4nGN8cf8cAwMDAwMDEwMMEGb9fPPu008GJoYP57vSExNnX2V8cf/cp8ePPgnIsTAwMPDJyvERMgUApAQTEWb8FdYAAAAASUVORK5CYII="},{"name":"light-chart-a-toggleB","text":"/","baseline":9.306249999999977,"center":1.921875,"ink":[17,17,17],"paper":[232,223,206],"raw":"iVBORw0KGgoAAAANSUhEUgAAAAQAAAAMCAIAAADKwItEAAAAe0lEQVR4nGN8cf8cAwwwMSABFA4LhPp5Z3vzOjaIzK8nl66ya2szMTAwMPx8d+Emm5aWEBMDA8PPV1evMagaSLExMTAwvL569ae6tgw7AxPD3xcXLv3S0pNgZ2BgYnh5+9ovVQMpNgYGBqbXN69+UtBS5mJgYGBgRHYOAPQsJe0+I38bAAAAAElFTkSuQmCC"},{"name":"light-chart-a-toggleB","text":"·","baseline":9.431249999999977,"center":1.625,"ink":[17,17,17],"paper":[232,223,206],"raw":"iVBORw0KGgoAAAANSUhEUgAAAAMAAAAMCAIAAAAoHJA9AAAAQElEQVR4nGN8cf8cAwMDAwMDEwMM4GL9fPPu008GJoYP57vSExNnX2V8cf/cp8ePPgnIsTAwMPDJyvERYwoEAABH+xMRUn6l6AAAAABJRU5ErkJggg=="},{"name":"light-chart-b-toggleB","text":"/","baseline":9.837499999999977,"center":1.921875,"ink":[17,17,17],"paper":[232,223,206],"raw":"iVBORw0KGgoAAAANSUhEUgAAAAQAAAAMCAIAAADKwItEAAAAd0lEQVR4nHWJMQuCQBhAXx9yB41OIg1BSHAH4n/0/7T2L0KET5CCFgdLcHC7g8BBgpbe8ni83fi88UX44X8km8LjWl/MduLQqvVeAMLc9Ma5VIDw1o6iyo0Ak2o4+4NF+IxNG12ZWRBe9y4WVW4AmXpdju60B1gBLu0jWQfWH44AAAAASUVORK5CYII="},{"name":"light-chart-b-toggleB","text":"·","baseline":9.962499999999977,"center":1.625,"ink":[17,17,17],"paper":[232,223,206],"raw":"iVBORw0KGgoAAAANSUhEUgAAAAMAAAAMCAIAAAAoHJA9AAAAPklEQVR4nGN8cf8cAwMDAwMDEwMMEGb9fPPu008GJoYP57vSExNnX2V8cf/cp8ePPgnIsTAwMPDJyvERMgUApAQTEWb8FdYAAAAASUVORK5CYII="},{"name":"light-chart-a-blankA","text":"/","baseline":9.306249999999977,"center":2.34375,"ink":[17,17,17],"paper":[232,223,206],"raw":"iVBORw0KGgoAAAANSUhEUgAAAAUAAAAMCAIAAAAlAuB6AAAAbUlEQVR4nGN8cf8cAxJgYkAFuPifr85omHHoDYz/89G1u4KGmoJQ/q+75x+K6qmKMkP43x5euMNjqCUE1f/z2bVrXKqaIlDzfj25dJtdT1uGGcL/+eLCTTZDbSGofT+fXT3PoGogxgbhM6K5FwDkVyZnPe2mUQAAAABJRU5ErkJggg=="},{"name":"light-chart-a-blankA","text":"·","baseline":9.431249999999977,"center":2.046875,"ink":[17,17,17],"paper":[232,223,206],"raw":"iVBORw0KGgoAAAANSUhEUgAAAAQAAAAMCAIAAADKwItEAAAARUlEQVR4nGN8cf8cAwwwMSABApxv715/+MXAwMDE8PfdlpZ0n7KNd38yML64f+7nm0dP/kooi7OxMDAwsIvIKZNsNAwAAOGPFiv2R6WuAAAAAElFTkSuQmCC"},{"name":"light-chart-b-blankA","text":"/","baseline":9.837499999999977,"center":1.921875,"ink":[17,17,17],"paper":[232,223,206],"raw":"iVBORw0KGgoAAAANSUhEUgAAAAQAAAAMCAIAAADKwItEAAAAd0lEQVR4nHWJMQuCQBhAXx9yB41OIg1BSHAH4n/0/7T2L0KET5CCFgdLcHC7g8BBgpbe8ni83fi88UX44X8km8LjWl/MduLQqvVeAMLc9Ma5VIDw1o6iyo0Ak2o4+4NF+IxNG12ZWRBe9y4WVW4AmXpdju60B1gBLu0jWQfWH44AAAAASUVORK5CYII="},{"name":"light-chart-b-blankA","text":"·","baseline":9.962499999999977,"center":1.625,"ink":[17,17,17],"paper":[232,223,206],"raw":"iVBORw0KGgoAAAANSUhEUgAAAAMAAAAMCAIAAAAoHJA9AAAAPklEQVR4nGN8cf8cAwMDAwMDEwMMEGb9fPPu008GJoYP57vSExNnX2V8cf/cp8ePPgnIsTAwMPDJyvERMgUApAQTEWb8FdYAAAAASUVORK5CYII="}]
 for f in punctuation:
  im=Image.open(io.BytesIO(base64.b64decode(f['raw'],validate=True))).convert('RGB');paper=tuple(f['paper']);ink=tuple(f['ink']);box=(0,0,*im.size)
  def check(x,baseline=f['baseline'],center=f['center']):return amada_narrow_chart_punctuation(x,box,f['text'],baseline,center,ink,paper)
  yes(check(im))
  for shift in ((1,0),(0,1)):
   bad=Image.new('RGB',im.size,paper);bad.paste(im,shift);no(lambda bad=bad:check(bad))
  bad=Image.new('RGB',im.size,paper);no(lambda:check(bad))
  bad=im.copy();bad.putpixel((im.width//2,im.height//2),(255,0,255));no(lambda:check(bad))
  no(lambda:check(im,f['baseline']+2,f['center']))
 # Actual third narrow320 native dark glyph crop positives and eight negatives each.
 dark_punctuation=json.loads('[{"name":"dark-chart-a-initial","text":"/","baseline":9.306249999999977,"center":1.921875,"ink":[238,229,213],"paper":[48,47,45],"raw":"iVBORw0KGgoAAAANSUhEUgAAAAQAAAAMCAIAAADKwItEAAAAeklEQVR4nGM00NdlgAEmBiSAwmGBUDwaPqV+XyEyrJI6Cgy3bzExMDAw8IgZKjFcvfqKiYGBgU1cW5X5wflnv5kYGFjltdXY7l19/oWBiYFTUFuN7faVJ18YGJjYxNW0We+ff/ybgYGBSVJVm+3x1YdfGRgYGBiRnQMAeL4cjobLIlEAAAAASUVORK5CYII=","sourceImageSHA":"0124aca90a7a2a4cc0d4651330adbba04d05d063c60dc32c198552942535f7af","sourceCrop":[112,72,116,84],"sourcePath":[46],"sourceRect":[137.1796875,411.3062438964844,3.484375,11]},{"name":"dark-chart-a-initial","text":"·","baseline":9.431249999999977,"center":1.625,"ink":[238,229,213],"paper":[48,47,45],"raw":"iVBORw0KGgoAAAANSUhEUgAAAAMAAAAMCAIAAAAoHJA9AAAAPklEQVR4nGM00NdlYGBgYGBgYoABXCwecTFJHgYWBnGz/I5crTMdjAb6RkLKMsLv7rMwMPx+d/f+O2JMgQAAjlILiUYEO8cAAAAASUVORK5CYII=","sourceImageSHA":"0124aca90a7a2a4cc0d4651330adbba04d05d063c60dc32c198552942535f7af","sourceCrop":[129,142,132,154],"sourcePath":[47],"sourceRect":[154.421875,481.4312438964844,2.40625,11]},{"name":"dark-chart-b-initial","text":"/","baseline":9.837499999999977,"center":1.921875,"ink":[238,229,213],"paper":[48,47,45],"raw":"iVBORw0KGgoAAAANSUhEUgAAAAQAAAAMCAIAAADKwItEAAAAdklEQVR4nHWJsQqCUBRAT7fehcDFJXEqAh/BTar/iP6m73TpLQmVKArNOrk0SNDSWQ6HMzsecr4IP/yPxaRod75ehum4dL+hvAtAtDptCeEtgCaWzV9FOwq4tXl9hK5HWMbmtbw1PYgm3tyzqEdA0sy0DtUA8AEO4hwDO+gwOwAAAABJRU5ErkJggg==","sourceImageSHA":"0bf916ba26d724fce514986eb3848fd9e42e0fed79793fe50084f7a4fe6c8301","sourceCrop":[112,72,116,84],"sourcePath":[46],"sourceRect":[137.1796875,410.8374938964844,3.484375,11]},{"name":"dark-chart-b-initial","text":"·","baseline":9.962499999999977,"center":1.625,"ink":[238,229,213],"paper":[48,47,45],"raw":"iVBORw0KGgoAAAANSUhEUgAAAAMAAAAMCAIAAAAoHJA9AAAAPUlEQVR4nGM00NdlYGBgYGBgYoABwiwecTFJHgYWBnGz/I5crTMdjAb6RkLKMsLv7rMwMPx+d/f+O0KmAAAhYAuJdTCwYAAAAABJRU5ErkJggg==","sourceImageSHA":"0bf916ba26d724fce514986eb3848fd9e42e0fed79793fe50084f7a4fe6c8301","sourceCrop":[129,142,132,154],"sourcePath":[47],"sourceRect":[154.421875,480.9624938964844,2.40625,11]},{"name":"dark-chart-a-toggleB","text":"/","baseline":9.306249999999977,"center":1.921875,"ink":[238,229,213],"paper":[48,47,45],"raw":"iVBORw0KGgoAAAANSUhEUgAAAAQAAAAMCAIAAADKwItEAAAAeklEQVR4nGM00NdlgAEmBiSAwmGBUDwaPqV+XyEyrJI6Cgy3bzExMDAw8IgZKjFcvfqKiYGBgU1cW5X5wflnv5kYGFjltdXY7l19/oWBiYFTUFuN7faVJ18YGJjYxNW0We+ff/ybgYGBSVJVm+3x1YdfGRgYGBiRnQMAeL4cjobLIlEAAAAASUVORK5CYII=","sourceImageSHA":"0124aca90a7a2a4cc0d4651330adbba04d05d063c60dc32c198552942535f7af","sourceCrop":[112,72,116,84],"sourcePath":[46],"sourceRect":[137.1796875,411.3062438964844,3.484375,11]},{"name":"dark-chart-a-toggleB","text":"·","baseline":9.431249999999977,"center":1.625,"ink":[238,229,213],"paper":[48,47,45],"raw":"iVBORw0KGgoAAAANSUhEUgAAAAMAAAAMCAIAAAAoHJA9AAAAPklEQVR4nGM00NdlYGBgYGBgYoABXCwecTFJHgYWBnGz/I5crTMdjAb6RkLKMsLv7rMwMPx+d/f+O2JMgQAAjlILiUYEO8cAAAAASUVORK5CYII=","sourceImageSHA":"0124aca90a7a2a4cc0d4651330adbba04d05d063c60dc32c198552942535f7af","sourceCrop":[129,142,132,154],"sourcePath":[47],"sourceRect":[154.421875,481.4312438964844,2.40625,11]},{"name":"dark-chart-b-toggleB","text":"/","baseline":9.837499999999977,"center":1.921875,"ink":[238,229,213],"paper":[48,47,45],"raw":"iVBORw0KGgoAAAANSUhEUgAAAAQAAAAMCAIAAADKwItEAAAAdklEQVR4nHWJsQqCUBRAT7fehcDFJXEqAh/BTar/iP6m73TpLQmVKArNOrk0SNDSWQ6HMzsecr4IP/yPxaRod75ehum4dL+hvAtAtDptCeEtgCaWzV9FOwq4tXl9hK5HWMbmtbw1PYgm3tyzqEdA0sy0DtUA8AEO4hwDO+gwOwAAAABJRU5ErkJggg==","sourceImageSHA":"703ea54182e9a1caa896d8990fade57603696f88f37eae6cc7172053c298a5c7","sourceCrop":[112,72,116,84],"sourcePath":[46],"sourceRect":[137.1796875,410.8374938964844,3.484375,11]},{"name":"dark-chart-b-toggleB","text":"·","baseline":9.962499999999977,"center":1.625,"ink":[238,229,213],"paper":[48,47,45],"raw":"iVBORw0KGgoAAAANSUhEUgAAAAMAAAAMCAIAAAAoHJA9AAAAPUlEQVR4nGM00NdlYGBgYGBgYoABwiwecTFJHgYWBnGz/I5crTMdjAb6RkLKMsLv7rMwMPx+d/f+O0KmAAAhYAuJdTCwYAAAAABJRU5ErkJggg==","sourceImageSHA":"703ea54182e9a1caa896d8990fade57603696f88f37eae6cc7172053c298a5c7","sourceCrop":[129,142,132,154],"sourcePath":[47],"sourceRect":[154.421875,480.9624938964844,2.40625,11]},{"name":"dark-chart-a-blankA","text":"/","baseline":9.306249999999977,"center":2.34375,"ink":[238,229,213],"paper":[48,47,45],"raw":"iVBORw0KGgoAAAANSUhEUgAAAAUAAAAMCAIAAAAlAuB6AAAAcUlEQVR4nGM00NdlQAJMDKgAF19QO6MmyVkKxudR0JH/euvaGwifmVtVW/rtlVtvf0H43NKGCl+v3Xj/C6KfR1Zb/setq29+Q8xjlddR/HXr1vPvEPN5ZLSVfl29+uoXxD42KVXtv7euPvsNsYgRzb0AoXclDP0LvccAAAAASUVORK5CYII=","sourceImageSHA":"da76c6fec4af07bd8cf5abbd25ab2a5c55559eac4bb02459f37725a6ab7a9f0a","sourceCrop":[109,72,114,84],"sourcePath":[46],"sourceRect":[134.6015625,411.3062438964844,3.484375,11]},{"name":"dark-chart-a-blankA","text":"·","baseline":9.431249999999977,"center":2.046875,"ink":[238,229,213],"paper":[48,47,45],"raw":"iVBORw0KGgoAAAANSUhEUgAAAAQAAAAMCAIAAADKwItEAAAARElEQVR4nGM00NdlgAEmBiSAn8PGJyYvwsrAwMDEwCbmVdI+s8ZHm4eB0UBfl01cUZXt1dXHX1kYGBh+vbx/lVSj4QAAi50MI5GnobwAAAAASUVORK5CYII=","sourceImageSHA":"da76c6fec4af07bd8cf5abbd25ab2a5c55559eac4bb02459f37725a6ab7a9f0a","sourceCrop":[126,142,130,154],"sourcePath":[47],"sourceRect":[151.84375,481.4312438964844,2.40625,11]},{"name":"dark-chart-b-blankA","text":"/","baseline":9.837499999999977,"center":1.921875,"ink":[238,229,213],"paper":[48,47,45],"raw":"iVBORw0KGgoAAAANSUhEUgAAAAQAAAAMCAIAAADKwItEAAAAdklEQVR4nHWJsQqCUBRAT7fehcDFJXEqAh/BTar/iP6m73TpLQmVKArNOrk0SNDSWQ6HMzsecr4IP/yPxaRod75ehum4dL+hvAtAtDptCeEtgCaWzV9FOwq4tXl9hK5HWMbmtbw1PYgm3tyzqEdA0sy0DtUA8AEO4hwDO+gwOwAAAABJRU5ErkJggg==","sourceImageSHA":"703ea54182e9a1caa896d8990fade57603696f88f37eae6cc7172053c298a5c7","sourceCrop":[112,72,116,84],"sourcePath":[46],"sourceRect":[137.1796875,410.8374938964844,3.484375,11]},{"name":"dark-chart-b-blankA","text":"·","baseline":9.962499999999977,"center":1.625,"ink":[238,229,213],"paper":[48,47,45],"raw":"iVBORw0KGgoAAAANSUhEUgAAAAMAAAAMCAIAAAAoHJA9AAAAPUlEQVR4nGM00NdlYGBgYGBgYoABwiwecTFJHgYWBnGz/I5crTMdjAb6RkLKMsLv7rMwMPx+d/f+O0KmAAAhYAuJdTCwYAAAAABJRU5ErkJggg==","sourceImageSHA":"703ea54182e9a1caa896d8990fade57603696f88f37eae6cc7172053c298a5c7","sourceCrop":[129,142,132,154],"sourcePath":[47],"sourceRect":[154.421875,480.9624938964844,2.40625,11]}]')
 for f in dark_punctuation:
  im=Image.open(io.BytesIO(base64.b64decode(f['raw'],validate=True))).convert('RGB');paper=tuple(f['paper']);ink=tuple(f['ink']);box=(0,0,*im.size)
  def check(x,baseline=f['baseline']):return amada_narrow_chart_punctuation(x,box,f['text'],baseline,f['center'],ink,paper)
  yes(check(im))
  for shift in ((1,0),(-1,0),(0,1),(0,-1)):
   bad=Image.new('RGB',im.size,paper);bad.paste(im,shift);no(lambda bad=bad:check(bad))
  bad=Image.new('RGB',im.size,paper);no(lambda:check(bad))
  bad=im.copy();bad.putpixel((im.width//2,im.height//2),(255,0,255));no(lambda:check(bad))
  bad=im.copy();y=math.floor(f['baseline']+.5)-4 if f['text']=='·'else math.floor(f['baseline']+.5)-3
  for x in range(im.width):bad.putpixel((x,y),paper)
  no(lambda:check(bad));no(lambda:check(im,f['baseline']+2))
 # Exact modeled native init before any source DOM/GL/lease event.
 for seeded,index,raw in ((True,0,'wrong\x00\ud800\n'),(True,1,'wrong\x00\ud800\n'),(False,0,None)):
  conf=dict(seedEnabled=seeded,seed='wrong\x00\ud800\n'if seeded else None);applied=seeded and index==0
  ev=dict(documentToken='D',initialTime=.1,timeOrigin=100.,seedApplied=applied,initialRaw=raw,initialUnits=units(raw),events=[dict(ordinal=2,time=.3)],writes=[],frames=[],interventions=[],nativeHits=[],leaseEvents=[],bindEvents=[])
  x=dict(documentToken='D',ordinal=1,time=.2,timeOrigin=100.,url='http://127.0.0.1:8123'+ROOT,readyState='loading',sourceRootAbsent=True,sourceCanvasAbsent=True,seedEnabled=seeded,seed=conf['seed'],seedUnits=units(conf['seed']),seedApplied=applied,raw=raw,rawUnits=units(raw),writes=0,lease=None)
  ev['bootstrap']=x;d=dict(evidence=ev,frame={'url':x['url']},terminal={'documentToken':'D'});yes(native_bootstrap(d,conf,index))
  for key,val in [('ordinal',True),('ordinal',2),('time',float('nan')),('time',-.1),('readyState','complete'),('sourceRootAbsent',False),('sourceCanvasAbsent',False),('seedApplied',not applied),('rawUnits',[]),('writes',False),('lease',1),('documentToken','FOREIGN')]:
   z=copy.deepcopy(d);z['evidence']['bootstrap'][key]=val;no(lambda z=z:native_bootstrap(z,conf,index))
  z=copy.deepcopy(d);z['evidence']['events'][0]['ordinal']=1;no(lambda:native_bootstrap(z,conf,index))
  z=copy.deepcopy(d);z['evidence']['events'][0]['time']=.1;no(lambda:native_bootstrap(z,conf,index))
  z=copy.deepcopy(d);del z['evidence']['bootstrap'];no(lambda:native_bootstrap(z,conf,index))
 # Six retained source edge strips from immutable second actual
 # prior RED, exact source state, chart CTM and owner/cell side. No native
 # result inferred for current source. All full projected positions pass.
 edgeFixtures=json.loads(base64.b64decode('W3siY2FzZSI6Im5hcnJvd18zMjAiLCJuYW1lIjoibGlnaHQtY2hhcnQtYS1pbml0aWFsIiwic2l0ZSI6IlMwMSIsInNpZGUiOjEsInJhd1N0YXRlIjoie1wic2NoZW1hXCI6XCJidHMuYW1hZGEuc2VhbS1yZXZpZXcudjFcIixcImVxdWlwbWVudFwiOlwiMDgtMDhcIixcInJldmlzaW9uXCI6MSxcImRyYWZ0XCI6XCJCXCIsXCJzaXRlXCI6XCJTMTNcIixcIm1hcmtzXCI6e1wiQVwiOlsxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxXSxcIkJcIjpbMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMCwwLDAsMCwwLDAsMCwwLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMV19fSIsImNoYXJ0IjoiYW1kYS1zZWFtLWNoYXJ0LWEiLCJjdG0iOlswLjYzNzUsMCwwLDAuNjM3NSwyNSwzMzkuMzQzNzVdLCJjbGlwIjpbNjAsMzYxLDc3LDM2OF0sInBuZyI6ImlWQk9SdzBLR2dvQUFBQU5TVWhFVWdBQUFCRUFBQUFIQ0FJQUFBQmhnREVyQUFBQVRFbEVRVlI0bkdOOGNmL2NzUU03VllSZXNMTXk0QWN2M2pNd0Nac3pNREF3RVZDSURiQkFxRzgvR2I3OUpFVVBENS9nSndaQndtcVpHVGdaR0JnWUdCaGYzRDlIcXR2SThRODVlZ0J6QVEvZmZvREtWQUFBQUFCSlJVNUVya0pnZ2c9PSIsIm4iOjl9LHsiY2FzZSI6Im5hcnJvd18zMjAiLCJuYW1lIjoibGlnaHQtY2hhcnQtYS1pbml0aWFsIiwic2l0ZSI6IlMyMCIsInNpZGUiOjAsInJhd1N0YXRlIjoie1wic2NoZW1hXCI6XCJidHMuYW1hZGEuc2VhbS1yZXZpZXcudjFcIixcImVxdWlwbWVudFwiOlwiMDgtMDhcIixcInJldmlzaW9uXCI6MSxcImRyYWZ0XCI6XCJCXCIsXCJzaXRlXCI6XCJTMTNcIixcIm1hcmtzXCI6e1wiQVwiOlsxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxXSxcIkJcIjpbMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMCwwLDAsMCwwLDAsMCwwLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMV19fSIsImNoYXJ0IjoiYW1kYS1zZWFtLWNoYXJ0LWEiLCJjdG0iOlswLjYzNzUsMCwwLDAuNjM3NSwyNSwzMzkuMzQzNzVdLCJjbGlwIjpbMjM3LDQzNywyNTEsNDQ0XSwicG5nIjoiaVZCT1J3MEtHZ29BQUFBTlNVaEVVZ0FBQUE0QUFBQUhDQUlBQUFDM0pldE9BQUFBWUVsRVFWUjRuR044Y2YvYzlTc1h2cjI5eFlBYi9QM0hwR2Jnd3NMQXdDQXFMc01nTG9OSEtRU3dNREF3L1Buemg3QTZGaFlXQmdhRzkyOWYvSHgzSFkrNlgzOVpvUTVnWUdEZ1pmc2x3bzlUNmMwWHJBd01ERXdFcllZREVwUUNBTVN1R1FPeHFQbXlBQUFBQUVsRlRrU3VRbUNDIiwibiI6Nn0seyJjYXNlIjoibmFycm93XzMyMCIsIm5hbWUiOiJsaWdodC1jaGFydC1hLWJsYW5rQSIsInNpdGUiOiJTMjAiLCJzaWRlIjowLCJyYXdTdGF0ZSI6IntcInNjaGVtYVwiOlwiYnRzLmFtYWRhLnNlYW0tcmV2aWV3LnYxXCIsXCJlcXVpcG1lbnRcIjpcIjA4LTA4XCIsXCJyZXZpc2lvblwiOjQsXCJkcmFmdFwiOlwiQVwiLFwic2l0ZVwiOlwiUzEzXCIsXCJtYXJrc1wiOntcIkFcIjpbMCwwLDAsMCwwLDAsMCwwLDAsMCwwLDAsMCwwLDAsMCwwLDAsMCwwLDAsMCwwLDAsMCwwLDAsMCwwLDAsMCwwLDAsMCwwLDAsMCwwLDAsMF0sXCJCXCI6WzEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMCwwLDAsMCwwLDAsMCwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDFdfX0iLCJjaGFydCI6ImFtZGEtc2VhbS1jaGFydC1hIiwiY3RtIjpbMC42Mzc1LDAsMCwwLjYzNzUsMjUsMzM5LjM0Mzc1XSwiY2xpcCI6WzIzNyw0MzcsMjUxLDQ0NF0sInBuZyI6ImlWQk9SdzBLR2dvQUFBQU5TVWhFVWdBQUFBNEFBQUFIQ0FJQUFBQzNKZXRPQUFBQVhFbEVRVlI0bkdOOGNmL2MyVFBuVHA0OHpZQWJzTEt3aG9ZRk1iNjRmKzdONnpkNDFFRUFDd3NMQ3dNRHc1OC9mNGhWK3ZUcHM4T0hqK0ZSeDgzRkZSb1d4QUxodkh2MzRjdlg3N2lVYXFvck16QXdNQkcwR2c1SVVBb0FCT0lkRWorbm8rY0FBQUFBU1VWT1JLNUNZSUk9IiwibiI6Nn0seyJjYXNlIjoibmFycm93Xzc2OCIsIm5hbWUiOiJsaWdodC1jaGFydC1iLWluaXRpYWwiLCJzaXRlIjoiUzA0Iiwic2lkZSI6MiwicmF3U3RhdGUiOiJ7XCJzY2hlbWFcIjpcImJ0cy5hbWFkYS5zZWFtLXJldmlldy52MVwiLFwiZXF1aXBtZW50XCI6XCIwOC0wOFwiLFwicmV2aXNpb25cIjoxLFwiZHJhZnRcIjpcIkJcIixcInNpdGVcIjpcIlMxM1wiLFwibWFya3NcIjp7XCJBXCI6WzEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDFdLFwiQlwiOlsxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwwLDAsMCwwLDAsMCwwLDAsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxXX19IiwiY2hhcnQiOiJhbWRhLXNlYW0tY2hhcnQtYiIsImN0bSI6WzAuODU4NzEzOTQyMzA3NjkyMywwLDAsMC44NTg3MTM5NDIzMDc2OTIzLDM4NC41MDcyMTE1Mzg0NjE1NSwzMTAuMDc4MTI1XSwiY2xpcCI6WzQ5MiwzMzAsNDk5LDM0NV0sInBuZyI6ImlWQk9SdzBLR2dvQUFBQU5TVWhFVWdBQUFBY0FBQUFQQ0FJQUFBQ25ZMExwQUFBQVgwbEVRVlI0bkdNOHRtY05Bd09EaEtURXA0K2Z2bjM3eHNEQXdNREF3UEx1NGJHM1g5a2xKTDBaR0JpZTN6dk56dnliZ1lHQlJWWHk3OXM3REhDZ0t2bVhnWUdCaVFFYkdCNmlMTGVmTXlQeklWd1dJWGtySVppUXBKSXBoQUVBZ3JjWm1TUHFEZFFBQUFBQVNVVk9SSzVDWUlJPSIsIm4iOjd9LHsiY2FzZSI6Im5hcnJvd183NjgiLCJuYW1lIjoibGlnaHQtY2hhcnQtYi1pbml0aWFsIiwic2l0ZSI6IlMwNiIsInNpZGUiOjIsInJhd1N0YXRlIjoie1wic2NoZW1hXCI6XCJidHMuYW1hZGEuc2VhbS1yZXZpZXcudjFcIixcImVxdWlwbWVudFwiOlwiMDgtMDhcIixcInJldmlzaW9uXCI6MSxcImRyYWZ0XCI6XCJCXCIsXCJzaXRlXCI6XCJTMTNcIixcIm1hcmtzXCI6e1wiQVwiOlsxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxXSxcIkJcIjpbMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMCwwLDAsMCwwLDAsMCwwLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMV19fSIsImNoYXJ0IjoiYW1kYS1zZWFtLWNoYXJ0LWIiLCJjdG0iOlswLjg1ODcxMzk0MjMwNzY5MjMsMCwwLDAuODU4NzEzOTQyMzA3NjkyMywzODQuNTA3MjExNTM4NDYxNTUsMzEwLjA3ODEyNV0sImNsaXAiOls1MzMsMzMwLDU0MCwzNDVdLCJwbmciOiJpVkJPUncwS0dnb0FBQUFOU1VoRVVnQUFBQWNBQUFBUENBSUFBQUNuWTBMcEFBQUFXMGxFUVZSNG5HTTh0bWNOQXdNREt5dXJoS1RFNDBlUEdSZ1lHQmdZV040OVBQYjNIN09VbWcwREE4UDF5MmZFK1g0eE1EQXdxVXIrWlVBQ3FwSi9WU1gvTWpGZ0E4TkRsT1gyYzJaa1BvVExJaVJ2QlJmUzFEV0JNQUFyZGhZbXRUSFhzZ0FBQUFCSlJVNUVya0pnZ2c9PSIsIm4iOjd9LHsiY2FzZSI6Im5hcnJvd18zMjAiLCJuYW1lIjoibGlnaHQtY2hhcnQtYi1pbml0aWFsIiwic2l0ZSI6IlM0MCIsInNpZGUiOjAsInJhd1N0YXRlIjoie1wic2NoZW1hXCI6XCJidHMuYW1hZGEuc2VhbS1yZXZpZXcudjFcIixcImVxdWlwbWVudFwiOlwiMDgtMDhcIixcInJldmlzaW9uXCI6MSxcImRyYWZ0XCI6XCJCXCIsXCJzaXRlXCI6XCJTMTNcIixcIm1hcmtzXCI6e1wiQVwiOlsxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxXSxcIkJcIjpbMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMCwwLDAsMCwwLDAsMCwwLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMSwxLDEsMV19fSIsImNoYXJ0IjoiYW1kYS1zZWFtLWNoYXJ0LWIiLCJjdG0iOlswLjYzNzUsMCwwLDAuNjM3NSwyNSwzMzguODc1XSwiY2xpcCI6WzU0LDM2Nyw2OCwzNzRdLCJwbmciOiJpVkJPUncwS0dnb0FBQUFOU1VoRVVnQUFBQTRBQUFBSENBSUFBQUMzSmV0T0FBQUFQVWxFUVZSNG5HTjhjZjhjQTNHQWlVaDFwQ2xsK2ZqaDQ1bmorekhFL3lOenBHUVZOWFVNV0JnWUdMallmbXRKZmNObDJKdVBETDlJZFFBSlNnR1cwUTdEVnc5cEFBQUFBQUJKUlU1RXJrSmdnZz09IiwibiI6Nn1d',validate=True))
 for f in edgeFixtures:
  E=svg_expected(state(f['rawState']),f['chart']);e=next(v for v in E if v['paint']=='cell'and v['cell']['site']==f['site']);side=f['side'];t=f['ctm'];clip=f['clip']
  im=Image.open(io.BytesIO(base64.b64decode(f['png'],validate=True))).convert('RGB');paper=(232,223,206);fill=(217,182,111)if e['cell']['mark']else(90,81,73);outline=(146,90,37)if e['cell']['matched']else(136,125,110)
  def check(v):return amada_native_edge_proof(v,t,clip,e,fill,outline,paper,E,side)
  yes(check(im)==f['n'])
  no(lambda:check(Image.new('RGB',im.size,paper)))
  a=e['attrs'];x,y,w,h=[a[k]for k in ('x','y','width','height')];s=t[0];X=lambda x:t[4]+x*s-clip[0];Y=lambda y:t[5]+y*s-clip[1];hor=side<2;edge=Y(y if side==0 else y+h)if hor else X(x if side==2 else x+w);start=X(x)if hor else Y(y);end=X(x+w)if hor else Y(y+h);sign=1 if side in(0,2)else -1;along=list(range(math.ceil(start+2),math.floor(end-2)))
  for sparse in (False,True):
   bad=im.copy();keep=set(along[len(along)//2-1:len(along)//2+1])if sparse else set()
   for j in along:
    if j in keep:continue
    for i in range(math.floor(edge)-1,math.floor(edge)+2):
     point=(j,i)if hor else(i,j);bad.putpixel(point,fill if sign*(i+.5-edge)>=0 else paper)
   no(lambda bad=bad:check(bad))
  bad=Image.new('RGB',im.size,paper);bad.paste(im,(0,2)if hor else(2,0));no(lambda bad=bad:check(bad))
  bad=im.copy()
  for j in along:bad.putpixel((j,math.floor(edge))if hor else(math.floor(edge),j),(255,0,255))
  no(lambda bad=bad:check(bad))
 origin='http://127.0.0.1:8123';sites=[dict(phase='write',kind='desk',file='/_astro/AMADA.js',line=3,column=11,call='store.setItem(k,v)')]
 site=sites[0];u=origin+site['file']+':4:12'
 for frame in ('    at own ('+u+')','    at '+u):source_stack('Error\n'+frame,sites,'write','desk',origin);positive+=1
 for bad in ('Error\n    at foreign (https://other.invalid/app.js:4:12)\nfound '+u,'Error\n    at foreign (https://other.invalid/app.js:4:12)\nsource url: '+u,'Error\n    at own ('+origin+site['file']+':5:12)','Error\n    at own ('+origin+site['file']+':4:1)','Error\n    at own (https://other.invalid/_astro/AMADA.js:4:12)'):no(lambda:source_stack(bad,sites,'write','desk',origin))
 source_embedded('public/equipment/08-08/amada-wl-300a.glb');source_embedded('public'+HISTORY_PATH);positive+=2
 request=dict(timestamp=10.,order=1,type='Script');response=dict(timestamp=12.,order=2,type='Script');finished=dict(time=11.,order=3,bytes=42);yes(native_transport_order(request,response,finished))
 for bad in [dict(response,type='Image'),dict(response,order=1),dict(response,timestamp=9.),dict(response,order=True)]:no(lambda bad=bad:native_transport_order(request,bad,finished))
 for bad in [dict(finished,order=1),dict(finished,bytes=-1),dict(finished,time=9.),dict(finished,bytes=True)]:no(lambda bad=bad:native_transport_order(request,response,bad))

 # Exact first retained emitted source path; prospective native Fetch
 # shape deliberately modeled, not claimed from the prebrowser RED.
 parent='/_astro/review.fixture.js';rooturl=origin+ROOT;module=origin+parent
 modelrows=[('/equipment/08-08/amada-wl-300a.glb','direct','7c6bffb6122b9e955d5e1f36f54146329316818ee63d7dbca7abd9954f0a437f',17151),(HISTORY_PATH,'history','72f4dcfe4c206fbbdb6a754e66f93cd95f43cb1d26ea9b37ad11bcf7f14d6ae0',17337)]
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

 for image in ('/equipment/08-08/front.svg','/equipment/08-08/work.svg'):
  edge=dict(parent=ENTRY,path=image,url=image,kind='html-image');build={ENTRY:{'edges':[edge]},image:{}}
  yes(exact_parent(dict(url=origin+image,type='Image',initiator=dict(type='other')),image,image,origin,build,rooturl,{ENTRY:{ROOT}}))
  no(lambda:exact_parent(dict(url=origin+image,type='Image',initiator=dict(type='other')),image,image,origin,build,rooturl,{}))
 font=dict(font='"Twentieth Century", Arial',weight='700',size='16px',fontStyle='normal',fontQuery='normal 700 16px "Twentieth Century"',fontReady=True);loaded=[dict(family='Twentieth Century',status='loaded',weight='700',style='normal')]
 yes(fontkey(font,loaded)==('Twentieth Century/700',16.0))
 chart=dict(font,weight='400',fontQuery='normal 400 16px "Twentieth Century"');yes(fontkey(chart,loaded)==('Twentieth Century/400',16.0))
 for field,val in [('fontQuery','normal 400 16px "Twentieth Century"'),('fontQuery','normal 700 16px "Twentieth Century", Arial'),('fontReady',False),('fontStyle','italic'),('weight','500')]:no(lambda field=field,val=val:fontkey(dict(font,**{field:val}),loaded))
 for q in [dict(loaded[0],weight='400'),dict(loaded[0],status='unloaded'),dict(loaded[0],style='italic'),dict(loaded[0],family='Arial')]:no(lambda q=q:fontkey(font,[q]))
 no(lambda:fontkey(dict(font,font='"TeX Gyre Schola", serif',weight='400',fontStyle='italic',fontQuery='italic 400 16px "TeX Gyre Schola"'),[dict(family='TeX Gyre Schola',status='loaded',weight='400',style='italic')]))


 initial=state(None);yes(len(SITES)==40 and len(DIRECT_PARTS)==6 and len(HISTORY_PARTS)==22)
 yes(cycle_oracle()['tested']==1744)
 for draft in DRAFTS:
  for id in SITE_IDS:
   v=transition(initial,['inspect',draft,id]);yes(state(canonical(v))==v and v['draft']==draft and v['site']==id and v['revision']==1)
   t=transition(v,['toggle']);yes(t['marks'][draft][SITE_IDS.index(id)]==1-v['marks'][draft][SITE_IDS.index(id)]and initial==state(None))
  v=transition(initial,['draft',draft]);yes(sum(transition(v,['blank'])['marks'][draft])==0);yes(sum(transition(v,['full'])['marks'][draft])==40)
 for a in (['inspect','A','S00'],['draft','C'],['site','S41'],['toggle',1],['blank',1],['reset',1],['unknown']):no(lambda a=a:transition(initial,a))
 no(lambda:state(canonical(dict(initial,revision=True))));no(lambda:state(canonical(dict(initial,revision=-1))));no(lambda:state(canonical(initial).replace('"revision":0','"revision":0,"revision":0')))
 def pos(v,msg):yes(v)
 def neg(f,msg):no(f)
 source=pathlib.Path('src/lib/equipment/08-08/documentary.mjs').read_bytes()
 pos(len(label_witness_sites(source,'source'))==1,'exact raw source non-action label witness')
 bundled=subprocess.check_output(['node','--input-type=module','-e',"""import {buildSync} from 'esbuild';let s=buildSync({stdin:{contents:"import './src/lib/equipment/08-08/review-client.mjs';import './src/lib/equipment/08-08/seam-client.mjs';",resolveDir:process.cwd()},bundle:true,tsconfigRaw:{compilerOptions:{}},format:'esm',minify:true,target:'esnext',external:['three','three/*'],write:false}).outputFiles[0].text;process.stdout.write(s)"""])
 pos(len(label_witness_sites(bundled,'compiled'))==1,'exact pinned minifier source-visible label AST witness')
 for old,new in ((b'owners.get(h.object)===selected',b'owners.get(h.object)!==selected'),(b'effectiveVisible(q.object)',b'Boolean(q.object)'),(b'owners.get(h.object)===selected',b'glazing.get(h.object)===selected'),(b'owners.get(h.object)===selected',b'owners.get(q.object)===selected'),(b'if(p.visible===false)return false',b'if(p.visible===true)return false'),(b'if(p.visible===false)return false',b'if(p.visible===false)return true'),(b'p=p.parent',b'p=p.child'),(b'if(h&&owners.get(h.object)',b'if(owners.get(h.object)'),(b'Math.abs(q.x)<.90',b'Math.abs(q.x)<.99')):
  bad=source.replace(old,new);need(bad!=source,'actual source-specific AST mutant');pos(not label_witness_sites(bad,'mutated'),'independently rejected false source witness')

 bad=source.replace(b'.find(q=>effectiveVisible(q.object)&&!glazing.has(q.object))',b'.find(q=>effectiveVisible(q.object)||!glazing.has(q.object))');need(bad!=source,'exact source witness mutation');pos(not label_witness_sites(bad,'mutated'),'wrong native label visibility predicate never identified as authorized non-action witness')
 for old,new in [(b'intersectObject(scene,true)',b'intersectObject(scene,false)'),(b'!glazing.has(q.object)',b'glazing.has(q.object)'),(b'!glazing.has(q.object)',b'!owners.has(q.object)')]:
  bad=source.replace(old,new);need(bad!=source,'source-specific witness mutant');pos(not label_witness_sites(bad,'mutated'),'foreign label-only expression not admitted')
 # Both original AMADA donor JSON rosters have no image definitions;
 # the actual direct and history resource paths cannot authorize a Blob.
 for live in ({},{HISTORY_PATH:{HISTORY_PATH}},{'/equipment/08-08/amada-wl-300a.glb':{'/equipment/08-08/amada-wl-300a.glb'},HISTORY_PATH:{HISTORY_PATH}}):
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
 for f in (authority_native_font_producer_fixture,authority_native_font_fixture,native_nested_title_producer_fixture,amada_chart_raster_fixture,amada_rotated_source_glyph_fixture,exact_source_root_label_fixture,terminal_retention_fixture):
  a,b=f();positive+=a;negative+=b
 a,b=amada_narrow390_edge_color_fixture();positive+=a;negative+=b
 print(json.dumps(dict(positive=positive,negative=negative)))
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--selftest',action='store_true');ap.add_argument('--input');ap.add_argument('--jobs');ap.add_argument('--revision');ap.add_argument('--run');ap.add_argument('--independent');ap.add_argument('--prior-root');ap.add_argument('--prior2-root');ap.add_argument('--prior3-root');ap.add_argument('--prior4-root');ap.add_argument('--prior5-root');ap.add_argument('--prior-check-only',action='store_true');a=ap.parse_args()
 if a.selftest:selftest();return
 need(a.independent and a.prior_root and a.prior2_root and a.prior3_root and a.prior4_root and a.prior5_root,'exact five historical prior roots and independent current build required');ind=pathlib.Path(a.independent);marker=prior5_history(a.prior_root,a.prior2_root,a.prior3_root,a.prior4_root,a.prior5_root,ind,archives=not a.prior_check_only)
 if a.prior_check_only:print(json.dumps(marker));return
 root=pathlib.Path(a.input);jobs=read(a.jobs)['jobs'];need(len(jobs)==14 and len({j['id']for j in jobs})==14,'exact thirteen capture jobs plus strict union');official={j['name']:j for j in jobs};need(set(official)=={'strict-union',*['capture ('+c+')'for c in CASES]},'exact official job roster')
 need({p.name for p in root.iterdir()if p.is_dir()}=={'amada-0808-'+c for c in CASES},'exact thirteen actual artifact directories')
 rows=[]
 for case in CASES:
  job=official['capture ('+case+')'];need(job['conclusion']=='success'and str(job['run_id'])==a.run and job['head_sha']==a.revision and job['run_attempt']==1,'official sixth natural actual capture GREEN '+case)
  d=root/('amada-0808-'+case);runner=inventory(d);need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==a.run and runner['GITHUB_SHA']==a.revision and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_REF']==BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64'and bool(runner['RUNNER_NAME']),'exact actual official artifact runner identity')
  rows.append(verify(d,case,a.revision,ind))
 need(len(rows)==13,'all exact actual native case receipts');print(json.dumps({'revision':a.revision,'run':a.run,'rows':rows},indent=2))
if __name__=='__main__':main()
