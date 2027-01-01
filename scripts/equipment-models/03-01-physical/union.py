"""BJD current documentary focused native proof, no physical or journal acceptance."""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse
from html.parser import HTMLParser
from PIL import Image
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/03-01/review/';ENTRY=ROOT+'index.html';DOC='bjd-canvas'
SOURCE='b207837511b0fa4a963e0e1d183e7b4cea192ed2';SOURCE_TREE='46c1b851098ecf2b959bdc0c4b348b6103558cbc'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-03-01-bjd-physical-second-b20783'
SCAN_RECEIPT={'positive':3,'negative':16};BROWSER_RECEIPT={'positive':11,'negative':16};SELFTEST_RECEIPT={'positive':13,'negative':65}
SHA=lambda x:hashlib.sha256(x).hexdigest()
def need(x,m):
 if not x:raise AssertionError(m)
def read(p):return json.loads(pathlib.Path(p).read_text(),object_pairs_hook=unique_pairs)
def unique_pairs(rows):
 d={}
 for k,v in rows:need(k not in d,'exact unique JSON member');d[k]=v
 return d
def num(x):return type(x)in(int,float)and math.isfinite(x)
def ints(a,n=None):return isinstance(a,list)and(n is None or len(a)==n)and all(type(x)is int for x in a)
def near(a,b,e=1e-9):
 if num(a)and num(b):return abs(a-b)<=e
 if type(a)is list and type(b)is list:return len(a)==len(b)and all(near(x,y,e)for x,y in zip(a,b))
 if type(a)is dict and type(b)is dict:return a.keys()==b.keys()and all(near(a[k],b[k],e)for k in a)
 return type(a)is type(b)and a==b
def units(s):
 if s is None:return None
 b=s.encode('utf-16-le','surrogatepass');return [int.from_bytes(b[i:i+2],'little')for i in range(0,len(b),2)]
def oracle(args,v=None):
 return json.loads(subprocess.check_output(['node',str(HERE/'oracle.mjs'),*map(str,args)],input=None if v is None else json.dumps(v,separators=(',',':')).encode()))
def rect(r):
 return set(r)=={'x','y','width','height','right','bottom'}and all(num(x)for x in r.values())and r['width']>0 and r['height']>0 and near(r['right'],r['x']+r['width'])and near(r['bottom'],r['y']+r['height'])
def inside(a,b,eps=.02):return a['x']>=b['x']-eps and a['y']>=b['y']-eps and a['right']<=b['right']+eps and a['bottom']<=b['bottom']+eps
def mat4(a,b):return [sum(a[k*4+r]*b[c*4+k]for k in range(4))for c in range(4)for r in range(4)]
I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
def attr_check(actual,expected,raw):
 if expected is None:need(actual is None,'exact absent source geometry attribute');return
 need(type(actual)is dict and set(actual)==set(expected)|({'base64'}if raw else set())and {k:v for k,v in actual.items()if k!='base64'}==expected,'actual exact native typed source attribute digest/count')
 if raw:
  b=base64.b64decode(actual['base64'],validate=True);need(len(b)==expected['bytes']and SHA(b)==expected['sha256'],'exact retained current native raw typed source attribute bytes')

ASSETS=('physical','original','installed')
def srcpose(s,terminal=True):
 need(s['asset']in ASSETS and type(s['opened'])is bool and type(s['moving'])is bool and num(s['progress'])and 0<=s['progress']<=1 and (not s['moving']or s['asset']=='physical')and (not terminal or (not s['moving'] and s['progress']==int(s['opened']))),'actual source exact finite dry pose and terminal seat')
 return [s['opened']]
def posekey(s):
 srcpose(s);return str(int(s['opened']))if s['asset']=='physical'else'0'
def source_state(s,E,terminal=True):
 srcpose(s,terminal);need(s['view']in E['views'][s['asset']]and type(s['active'])is str and s['active']and type(s['target'])is list and len(s['target'])==3 and all(num(x)for x in s['target']),'actual current source named view and distinct model')
def source_shape(g,E,history):
 a=g['source']['asset'];k=posekey(g['source']);rows=g['meshes'];want=E['geometry'][a];dynamic=E['poses'][a][k]
 need(len(rows)==len(want)==len(dynamic)and len({tuple(q['path'])for q in rows})==len(rows)and len({q['uuid']for q in rows})==len(rows)and all(type(q['uuid'])is str and q['uuid']and type(q['parentUUID'])is str and q['parentUUID']for q in rows),'complete unique actual source mesh path/identity roster')
 need(type(g['rawGeometry'])is bool,'actual exact native typed source raw checkpoint')
 ids={}
 for r,s,z in zip(rows,want,dynamic):
  for f in ('path','name','originalName','parent','owner'):need(type(r[f])is type(s[f])and r[f]==s[f],f'exact native source mesh {f} {s["name"]}')
  need(type(r['visible'])is bool and type(r['ancestorVisible'])is bool and r['visible']is z['visible'] and r['ancestorVisible']is z['ancestorVisible'],'actual exact own and complete ancestor source visibility in current dry pose')
  need(near(r['matrix'],z['matrix'],1e-9)and len(r['matrix'])==len(r['inverse'])==16 and near(mat4(r['matrix'],r['inverse']),I,1e-7),'actual exact source mesh world matrix and inverse')
  need(near(r['material'],s['material'],1e-10),'actual source current material/color/opacity/map identity dimensions')
  for f in ('position','normal','uv','index'):attr_check(r[f],s[f],g['rawGeometry'])
  ids[tuple(r['path'])]=(r['uuid'],r['parentUUID'])
 active=g['source']['active'];need(type(active)is str and active,'actual source active model identity')
 # Source paths encode the exact parent family; two rows with the same
 # independent parent path must refer to one native parent object, never
 # independent fabricated parents cached consistently through all poses.
 bypath={tuple(r['path']):r['uuid']for r in rows};parents={():active};reverse={active:()}
 need(active not in set(bypath.values()),'actual active source group distinct from mesh identity')
 for r in rows:
  path=tuple(r['path'][:-1]);owner=r['parentUUID'];need(path not in parents or parents[path]==owner,'native source sibling rows share exact independent parent-path identity')
  need(owner not in reverse or reverse[owner]==path,'distinct exact source parent paths own distinct native parent identities')
  need((owner==bypath[path]) if path in bypath else (owner not in bypath.values()),'native source parent mesh matches actual exact path, groups do not alias other meshes')
  parents[path]=owner;reverse[owner]=path

 previous=history.get(a)
 if previous is None:
  need(active not in {v[0]for v in history.values()},'distinct source asset current actual scene identity');history[a]=(active,ids)
 else:need(previous==(active,ids),'exact same cached source model/mesh/parent native identities across all local dry poses and returns')
 return len(rows)

STATE_KEYS=('asset','view','opened','progress','moving','active','target')
def camera_check(c,s,frames,allow_lost=False,initial_reflow=False):
 need(c is not None and all(c[k]==s[k]for k in STATE_KEYS)and c['currentCanvas']is True and rect(c['rect'])and ints(c['backing'],2)and num(c['pixelRatio'])and 0<c['pixelRatio']<=1.7,'actual source current owned orthographic camera')
 r=c['rect'];ratio=c['pixelRatio'];need(c['backing']==[math.floor(r['width']*ratio),math.floor(r['height']*ratio)]and all(num(c[k])for k in ('left','right','top','bottom','near','far','zoom'))and c['left']<c['right']and c['bottom']<c['top']and near(c['near'],.01)and near(c['far'],20)and .65<=c['zoom']<=5 and near((c['right']-c['left'])/(c['top']-c['bottom']),r['width']/r['height'],1e-10),'actual exact source orthographic CSS/backing/frustum')
 m,p,v=c['matrix'],c['projection'],c['inverse'];need(all(type(x)is list and len(x)==16 and all(num(y)for y in x)for x in (m,p,v))and near([m[i]for i in (3,7,11,15)],[0,0,0,1])and near(m[12:15],c['position']),'actual finite native affine camera')
 A,B,C=[m[i:i+3]for i in (0,4,8)]
 need(all(near(sum(x*x for x in q),1,1e-8)for q in (A,B,C))and all(abs(sum(x*y for x,y in zip(a,b)))<=1e-8 for a,b in ((A,B),(A,C),(B,C)))and near([A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]],C,1e-8),'proper native right-handed orthographic basis')
 dx=(c['right']-c['left'])/(2*c['zoom']);dy=(c['top']-c['bottom'])/(2*c['zoom']);cx=(c['right']+c['left'])/2;cy=(c['top']+c['bottom'])/2
 l,z,b,t=cx-dx,cx+dx,cy-dy,cy+dy;n,f=c['near'],c['far'];want=[2/(z-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(z+l)/(z-l),-(t+b)/(t-b),-(f+n)/(f-n),1]
 need(near(p,want,1e-8)and near(mat4(p,v),I,1e-7),'independent actual source orthographic projection/inverse')
 need(type(c['nativeLost'])is bool and (allow_lost or not c['nativeLost']),'current native source graphics usability')
 if c['nativeLost']:return
 frame=frames.get(c['renderOrdinal']);need(frame is not None and frame['source']==s and frame['scene']==c['scene']and frame['camera']==c['camera']and frame['context']==c['context']and frame['backing']==c['backing']and frame['pixelRatio']==c['pixelRatio']and near(frame['cameraMatrix'],m)and near(frame['projection'],p),'actual source current camera exactly bound to latest native frame')
 fr=frame['rect'];need(near(fr['width'],r['width'])and near(fr['height'],r['height'])and near(fr['x']+frame['scroll'][0],r['x']+c['scroll'][0],.02)and(near(fr['y']+frame['scroll'][1],r['y']+c['scroll'][1],.02)or(initial_reflow and frame['scroll']==c['scroll']==[0,0])),'exact current native document position or first noninteracting source layout reflow')
def camera_latest(q,frames):
 c=q['camera'];prior=[v for v in frames.values()if v['afterOrdinal']<q['ordinal']]
 need(prior and c['renderOrdinal']==max(prior,key=lambda v:v['afterOrdinal'])['ordinal'],'actual current camera latest completed source draw, never stale same-pose frame')
 f=frames[c['renderOrdinal']];need(f['context']==c['context'] and f['scene']==c['scene'] and f['camera']==c['camera'],'actual latest completed source graphics identities')
 return True

def named_camera(c,asset,view):
 r=c['rect'];q=oracle(['--camera',asset,view,r['width'],r['height']]);need(all(near(c[k],v,1e-8)for k,v in q.items()),'actual independent source named orthographic view')
ASSET_TEXT=[('physical','Photo-informed documentary model'),('original','Exact original metric donor'),('installed','Exact historical Palace model')]
def options(q,selected):
 need(q['id']=='bjd-asset'and q['tag']=='SELECT'and q['current']is True and q['value']==selected and type(q['disabled'])is bool and q['options']==[dict(value=a,text=b,disabled=False,selected=a==selected)for a,b in ASSET_TEXT],'actual exact source SELECT options')
def layout_role(v,s,rootW,expected):
 need(v['id']in('bjd-status','bjd-part')and v['tag']=='P'and v['current']is True and v['text']==expected and v['live']=='polite'and v['role']==('status'if v['id']=='bjd-status'else None)and rect(v['rect'])and 0<=v['rect']['x']<v['rect']['right']<=rootW+.02,'exact actual typed source external role')
 st=v['style'];need(st['fontFamily'].split(',')[0].strip().strip('\"')=='TeX Gyre Schola'and st['fontStyle']=='normal'and st['fontWeight']=='400'and st['display']=='block'and st['visibility']=='visible'and st['opacity']=='1'and st['fontSize']=='15.2px'and v['query']==st['fontStyle']+' '+st['fontWeight']+' '+st['fontSize']+' '+st['fontFamily'].split(',')[0].strip()and v['ready']is True,'actual current computed source role font and exact native text readiness')
 need(v['nodes']==[expected]and v['lines']and all(rect(r)and inside(r,v['rect'],1.)for r in v['lines']),'actual source native role text line rectangles')
 want=[];i=0
 for ch in expected:
  end=i+len(ch.encode('utf-16-le'))//2
  if not ch.isspace():want.append((ch,0,i,end))
  i=end
 members=v['members'];need([(q['char'],q['node'],q['start'],q['end'])for q in members]==want and len({tuple(q['rect'].values())for q in members})==len(members),'actual exact source native per-glyph Range order, no reused positions')
 need(all(rect(q['rect'])and inside(q['rect'],v['rect'],1.)for q in members),'actual source role glyph bounds in exact source owner')
 need(all(a['y']<b['y']for a,b in zip(v['lines'],v['lines'][1:])),'actual source native text lines vertically ordered')
 grouped={}
 for q in members:
  r=q['rect'];choices=[i for i,R in enumerate(v['lines'])if near(r['y'],R['y'],.05)and near(r['height'],R['height'],.05)and inside(r,R,.08)]
  need(len(choices)==1,'actual exact member native line owner');grouped.setdefault(choices[0],[]).append(r)
 need(list(grouped)==list(range(len(v['lines'])))and all(all(a['right']<=b['x']+.12 for a,b in zip(g,g[1:]))for g in grouped.values()),'actual complete source ordered line and glyph Range membership')
def source_status(s):
 return {'physical':'Photo-informed documentary model · '+('Open dry display; inferred hinge and holder layout.'if s['opened']else'Closed dry display; no operation available.'),'original':'Exact original metric donor · Original geometry shown without alterations or motion.','installed':'Exact installed historical geometry · Original geometry shown without alterations or motion.'}[s['asset']]
def snapshot_check(s,E,frames,viewport,initial=False):
 src=s['source'];source_state(src,E);c=s['camera'];camera_check(c,src,frames,True,initial)
 q=s['controls'];options(q['asset'],src['asset']);h=q['hinge']
 need(h['id']=='bjd-hinge'and h['tag']=='BUTTON'and h['current']is True and type(h['disabled'])is bool and h['pressed']==str(src['opened']).lower()and h['text']==('Close documentary cover'if src['opened']else'Open documentary cover'),'actual current source hinge state and caption')
 need(q['asset']['disabled']is c['nativeLost']and h['disabled']is(c['nativeLost']or src['asset']!='physical'),'native current source asset/hinge availability')
 allViews=E['views']['physical'];active=E['views'][src['asset']]
 need([v['view']for v in q['views']]==allViews and all(v['current']is True and v['disabled']is(c['nativeLost']or v['view']not in active)and v['pressed']==str(v['view']==src['view']).lower()for v in q['views']),'actual exact source named view roster and selection')
 if c['nativeLost']:need(q['status']in ('Native graphics lost. Documentary motion held.','Verified current model frame unavailable.'),'actual current lost graphic status')
 else:need(q['status']==source_status(src),'truthful current documentary source status')
 l=s['layout'];need(l['viewport']==viewport and l['root']['scroll'][0]<=l['root']['client'][0] and l['body']['scroll'][0]<=l['body']['client'][0] and l['scroll'][0]==0,'actual no horizontal current root/body overflow')
 rootW=l['root']['client'][0];need(l['canvas']['id']==DOC and l['canvas']['tag']=='CANVAS'and l['owner']['id']=='bjd-frame'and l['owner']['tag']=='DIV'and l['canvas']['current']is l['owner']['current']is True and l['canvas']['rect']==c['rect']and inside(c['rect'],l['owner']['rect']),'actual exact current canvas source layout owner')
 need(l['canvas']['inlineStyle']=={'attribute':'touch-action: none;','cssText':'touch-action: none;','touchAction':'none'},'exact native OrbitControls inline source canvas style')
 for e in l['elements']:need(e['current']is True and rect(e['rect'])and e['rect']['x']>=-.02 and e['rect']['right']<=rootW+.02,'actual source responsive current control/table wrapper')
 need([v['id']for v in l['roles']]==['bjd-status','bjd-part'],'exact actual source external text role roster')
 for v,t in zip(l['roles'],(q['status'],q['part'])):layout_role(v,s,rootW,t)
 need(q['part']=='Select a visible part.'or q['part'].startswith('Selected: '),'actual source passive selected caption')
 need(s['graphics']['context']==c['context']and s['graphics']['bad']==0 and s['graphics']['nativeLost']is c['nativeLost']and s['graphics']['lastFrame']==c['renderOrdinal']and s['theme']in('light','dark'),'actual current graphics health, camera and theme')
def native_clock(q,N,raw,events,terminal=False):
 need(q['documentToken']==N['documentToken'] and q['timeOrigin']==N['timeOrigin'] and q['url']==N['url'] and q['raw']==raw and q['rawUnits']==units(raw),'exact same current native document/custody bytes')
 if not terminal:need(q['writes']==0,'no detached fictional spring source mutation by physical viewer')
 def add(o,t):
  need(type(o)is int and o>0 and num(t)and t>=0 and o not in events,'unique finite current source native ordinal')
  events[o]=t
 add(q['ordinal'],q['time'])
 for n,t in (('afterOrdinal','afterTime'),('resolvedOrdinal','resolvedTime')):
  if n in q:need(q[n]>q['ordinal']and q[t]>=q['time'],'native source completion follows start');add(q[n],q[t])
def finite_seq(d,keys):return all(num(d[k])and d[k]>=0 for k in keys)
def pause_at(pauses,t,driver=False):
 need(type(t)is int and t>0,'exact finite native monotonic transport clock')
 q=[p for p in pauses if p['observedNs']<=t]
 if not q:return None
 p=q[-1]
 return p['ordinal']if t<p['resumedNs'if driver else'resumeCallNs']else None
def native_tree_pause_proof(fe,pauses,F):
 # This mirrors producer's native activePauseOrdinal lifecycle. A reentrant
 # pause supersedes an older pause only after the latter sent Debugger.resume.
 # The physical token retires at the resume command, not its later callback.
 # The driver response token stays live through that callback; newer pauses
 # supersede older tokens without requiring their return order. A query/return
 # requires both physical and driver idle, while the response may legitimately
 # name an actual outstanding driver resume callback. An older callback retires
 # only itself and can leave a newer active pause intact.
 prev=None
 for p in pauses:
  a,b,c=(p[k]for k in ('observedNs','resumeCallNs','resumedNs'))
  need(all(type(v)is int and v>0 for v in (a,b,c))and a<b<=c and (prev is None or prev['observedNs']<a),'exact native pause monotonic chronology')
  expected=pause_at(pauses[:p['ordinal']-1],a,True)
  need(type(p['previousActivePauseOrdinal'])is type(expected)and p['previousActivePauseOrdinal']==expected and (expected is None or pauses[expected-1]['resumeCallNs']<a),'exact native reentrant pause causal resume call')
  active=pause_at(pauses,c,True)
  need(type(p['activePauseOrdinalAfterResume'])is type(active)and p['activePauseOrdinalAfterResume']==active and type(p['pausedAfterResume'])is bool and p['pausedAfterResume']is(active is not None),'exact actual driver after-resume token; older callback may not retire newer active pause')
  prev=p
 for q in (x for x in fe if x['kind']=='unpausedTreeQuery'):
  es=[x for x in fe if x['kind']=='unpausedTreeConfirm'and x['params']['queryEventOrdinal']==q['ordinal']]
  zs=[x for x in fe if x['kind']=='unpausedTreeReturn'and x['params']['queryEventOrdinal']==q['ordinal']]
  need(len(es)==len(zs)==1,'exact unique native tree query/response/return');e,z=es[0],zs[0];qp,ep,zp=q['params'],e['params'],z['params']
  qt,et,zt=q['observedNs'],e['observedNs'],z['observedNs']
  need(qt<et<zt and qp['queryCallNs']==ep['queryCallNs']==qt and qp['frameEventOrdinal']==ep['frameEventOrdinal']==zp['frameEventOrdinal'] and qp['frame']==F and qp['paused']is False and zp['paused']is False and qp['activePauseOrdinal']is None and zp['activePauseOrdinal']is None and zp['responseEventOrdinal']==e['ordinal'],'exact native Page query/confirm/return clock and frame identity')
  need(pause_at(pauses,qt)is None and pause_at(pauses,zt)is None and pause_at(pauses,qt,True)is None and pause_at(pauses,zt,True)is None and type(ep['responseActivePauseOrdinal'])is type(pause_at(pauses,et,True))and ep['responseActivePauseOrdinal']==pause_at(pauses,et,True) and (pause_at(pauses,et)is None or ep['responseActivePauseOrdinal']==pause_at(pauses,et)),'native Page query and return require actual physical and driver idle; response records exact outstanding pause')
def native_frame_viewport(r):
 # The exact Playwright native context uses device_scale_factor=1. Three r182
 # WebGLRenderer.setSize floors the drawing buffer, whereas setViewport
 # rounds CSS width/height * native renderer pixel ratio independently.
 b=r['rect'];ratio=r['pixelRatio'];need(rect(b)and type(ratio)in(int,float)and ratio==1 and all(ints(r[k],2)for k in ('backing','backingAfter'))and all(ints(r[k],4)for k in ('viewport','viewportAfter')),'exact native source CSS viewport/current renderer DPR and typed values')
 backing=[math.floor(b[k]*ratio)for k in ('width','height')]
 viewport=[0,0,*[math.floor(b[k]*ratio+.5)for k in ('width','height')]]
 need(r['backing']==r['backingAfter']==backing and min(backing)>0 and r['viewport']==r['viewportAfter']==viewport,'exact distinct floor drawing buffer and rounded native Three viewport, no tolerance')
 return True
def observed_path(url,origin):
 u=urllib.parse.urlsplit(url);need(u.scheme+'://'+u.netloc==origin and u.path.startswith('/')and '..'not in u.path.split('/')and '%'not in u.path and not u.fragment,'exact current local native URL');return u.path+'index.html'if u.path.endswith('/')else u.path,u.query
def transport_owner(r,R,dist,origin,sites,T=None,ctx=None):
 path,query=observed_path(r['url'],origin);kind=r['type'];init=r['initiator'];need(type(init)is dict and type(kind)is str,'actual typed native initiator/resource')
 allowed={'/styles/theme.css':'v=2','/scripts/theme.js':'v=3'}
 need(query==allowed.get(path,''),'exact finite source publication query; no arbitrary query aliases')
 parents={v['url']:v for v in R.values()};need(len(parents)==len(R),'exact unique current document source request URLs')
 def parent(url,kinds):
  need(url in parents and parents[url]['type']in kinds,'exact actual same-document observed source resource owner');p,_=observed_path(url,origin);f=dist/p.lstrip('/');need(f.is_file(),'exact actual admitted parent bytes');return f.read_text(encoding='utf8')
 root=origin+ROOT
 def literal(text,p):
  return any(x in text for x in ('"'+p+'"',"\x27"+p+"\x27",'"./'+p.split('/')[-1]+'"',"\x27./"+p.split('/')[-1]+"\x27",'"'+p.split('/')[-1]+'"',"\x27"+p.split('/')[-1]+"\x27"))
 if path==ENTRY:need(kind=='Document' and init['type']=='other'and r['url']==root,'exact actual current root HTML navigation');return
 if path=='/favicon.ico':need(kind=='Other' and init['type']=='other','exact site icon native request');return
 if kind=='Stylesheet':
  need(path.startswith('/styles/')or path.startswith('/_astro/')and path.endswith('.css'),'exact current source stylesheet class')
  need(init['type']=='parser'and init['url']==root and literal(parent(root,{'Document'}),urllib.parse.urlsplit(r['url']).path+('?' + query if query else '')),'actual source current declared HTML stylesheet')
 elif kind=='Font':
  need(path.startswith('/fonts/')and path.endswith(('.otf','.ttf','.woff','.woff2'))and init['type']=='parser','exact source native font resource')
  css=parent(init['url'],{'Stylesheet'});need(path in css or path.split('/')[-1]in css,'actual current source stylesheet font-face URL')
 elif kind=='Script':
  need(path in ('/scripts/theme.js','/scripts/viewer-theme.js')or path.startswith('/_astro/')and path.endswith('.js'),'exact current source JS resource class')
  if init['type']=='parser':need(init['url']==root and literal(parent(root,{'Document'}),path+('?' + query if query else '')),'actual current declared HTML source script')
  else:
   need(init['type']=='script','actual native source script import')
   frames=init.get('stack',{}).get('callFrames',[]);owner=init.get('url')if not frames else frames[0]['url'];txt=parent(owner,{'Document','Script'})
   need(literal(txt,path),'actual same-document script source dependency literal')

 elif kind=='Fetch':
  top,ownerPath,call=fetch_top(init,R,dist,origin,T,ctx)
  need(path in SOURCE_ASSET_PATHS and ownerPath==sites[0]['file'] and all(v['file']==ownerPath and v['assetFetch']==sites[0]['assetFetch']for v in sites),'actual exact source dynamic registry original asset only')
  site=sites[0]['assetFetch'];need(site['line']==top['lineNumber']==site['endLine']and site['column']<=top['columnNumber']<site['endColumn']and call.startswith('fetch('),'actual immediate source native fetch inside exact frozen AST call')
 else:need(False,'unexpected actual current native resource type')

SOURCE_ASSET_PATHS={'/equipment/03-01/bjd-1800-witness.glb','/simulations/crystal-palace/working-models/03-01.glb.gz'}
def script_location(url,line,column,R,dist,origin,T,ctx,scriptId=None):
 parents=[v for v in R.values()if v['url']==url and v['type']=='Script'];need(len(parents)==1,'actual same-document requested script source owner')
 path,_=observed_path(url,origin);f=dist/path.lstrip('/');need(f.is_file(),'actual admitted native script body')
 if scriptId is not None:
  seen=[q for q in T['scripts']if q['scriptId']==scriptId];need(len(seen)==1 and seen[0]['url']==url and seen[0]['isModule']is True and seen[0]['executionContextId']==ctx['id'],'actual native compiled current default script context')
 need(type(line)is int and line>=0 and type(column)is int and column>=0,'exact typed native source location')
 lines=f.read_text().split('\n');need(line<len(lines),'actual source line');units=lines[line].encode('utf-16-le');need(2*column<len(units),'actual source UTF16 column')
 return path,units[2*column:].decode('utf-16-le')
def fetch_top(init,R,dist,origin,T,ctx):
 stack=init.get('stack',{}).get('callFrames',[]);need(init.get('type')=='script'and type(stack)is list and stack,'actual immediate source native Fetch')
 top=stack[0];need(type(top.get('scriptId'))is str and top['scriptId'],'actual immediate native source parsed script ID')
 path,call=script_location(top['url'],top['lineNumber'],top['columnNumber'],R,dist,origin,T,ctx,top['scriptId'])
 return top,path,call
def stack_vendor(stack,operation,R,dist,origin,T,ctx):
 # The producer's wrapper frame itself is an init-script line with no
 # source URL. The first anchored current-origin source frame must own
 # the exact vendor operation; no lower or diagnostic URL mention rescue.
 need(type(stack)is str,'actual native Blob call stack')
 prefix=re.escape(origin)
 hits=[]
 for line in stack.splitlines()[1:]:
  m=re.fullmatch(r'\s*at (?:[^()]* \()?('+prefix+r'/_astro/[^():\s]+\.js):([0-9]+):([0-9]+)\)?\s*',line)
  if m:hits.append(m);break
 need(len(hits)==1,'actual first source module frame in Blob stack');m=hits[0];seen=[q for q in T['scripts']if q['url']==m[1]and q['isModule']is True and q['executionContextId']==ctx['id']];need(len(seen)==1,'actual parsed current default source vendor Blob module');path,call=script_location(m[1],int(m[2])-1,int(m[3])-1,R,dist,origin,T,ctx,seen[0]['scriptId'])
 need(path.startswith('/_astro/GLTFLoader.')and (call.startswith('URL.'+operation+'(')or call.startswith('self.URL.'+operation+'(')or call.startswith(operation+'(')),'actual native pinned vendor source Blob URL operation')
 return True
def embedded_blob(N,source,R,dist,origin,T,ctx):
 need(len(source['embedded'])==len(N['blobs'])==1,'exact one original installed source PNG Blob');e=source['embedded'][0];b=N['blobs'][0]
 need(e['asset']=='installed'and e['mime']=='image/png'and b['type']==e['mime']and b['size']==e['bytes']and b['sha256']==e['sha256']and b['base64']==e['base64']and b['documentURL']==b['url']==origin+ROOT and b['blobURL'].startswith('blob:'+origin+'/')and len(b['revocations'])==1,'exact native same-source original PNG Blob custody')
 data=base64.b64decode(b['base64'],validate=True);need(len(data)==e['bytes']and SHA(data)==e['sha256']and data[:8]==b'\x89PNG\r\n\x1a\n','exact current original PNG bytes')
 with Image.open(io.BytesIO(data))as im:need(im.size==(e['width'],e['height']),'exact embedded original native PNG dimensions')
 rev=b['revocations'][0];need(rev['blobURL']==b['blobURL']and rev['documentURL']==b['documentURL']and b['ordinal']<rev['ordinal'] and b['ordinal']<b['resolvedOrdinal'],'exact native original Blob creation/revocation and byte custody')
 stack_vendor(b['stack'],'createObjectURL',R,dist,origin,T,ctx);stack_vendor(rev['stack'],'revokeObjectURL',R,dist,origin,T,ctx)
 return b,e,data
def transport_check(T,N,source,sites,dist,root,origin):
 need(not any(T[k]for k in ('failures','redirects','debugErrors','paused','framePending'))and T['activePauseOrdinal']is None,'complete clean actual source native transport')
 F=T['frame'];need(F==T['frameCache']and F['url']==origin+ROOT and 'parentId'not in F,'current committed source root frame')
 fe=T['frameEvents'];need([x['ordinal']for x in fe]==list(range(1,len(fe)+1))and all(a['observedNs']<b['observedNs']for a,b in zip(fe,fe[1:])),'complete ordered actual native frame/context/script ledger')
 initial=[x for x in fe if x['kind']=='initialTree'];commits=[x for x in fe if x['kind']=='Page.frameNavigated'and 'parentId'not in x['params']['frame'] and x['params']['frame']['url']==origin+ROOT]
 need(len(initial)==len(commits)==1 and initial[0]['params']['frameTree']['frame']['url']=='about:blank'and initial[0]['ordinal']<commits[0]['ordinal']==T['frameCacheOrdinal']and commits[0]['params']['frame']==F,'exact initial blank then current source navigation')
 active={};printed=[]
 for x in fe:
  k=x['kind'];p=x['params']
  if k=='Runtime.executionContextCreated':need(p['context']['id'] not in active,'unique active native execution context');active[p['context']['id']]=p['context']
  elif k=='Runtime.executionContextDestroyed':active.pop(p['executionContextId'],None)
  elif k=='Runtime.executionContextsCleared':active.clear()
  elif k=='Debugger.scriptParsed':printed.append(p)
 need({str(k):v for k,v in active.items()}==T['liveContexts']and printed==T['scripts'],'exact native live context/script inventory')
 ctx=[x for x in active.values()if x.get('auxData',{}).get('isDefault')and x['auxData'].get('frameId')==F['id']]
 need(len(ctx)==1 and ctx[0]['origin']==origin,'exact current default native source context');ctx=ctx[0]
 for k in ('unpausedTreeQuery','unpausedTreeConfirm','unpausedTreeReturn'):need(sum(x['kind']==k for x in fe)==2,'two current native frame tree corroborations')
 for q in (x for x in fe if x['kind']=='unpausedTreeQuery'):
  e=[x for x in fe if x['kind']=='unpausedTreeConfirm'and x['params']['queryEventOrdinal']==q['ordinal']]
  z=[x for x in fe if x['kind']=='unpausedTreeReturn'and x['params']['queryEventOrdinal']==q['ordinal']]
  need(len(e)==len(z)==1 and q['ordinal']<e[0]['ordinal']<z[0]['ordinal']and q['params']['frame']==F and q['params']['paused']is False and z[0]['params']['paused']is False and z[0]['params']['responseEventOrdinal']==e[0]['ordinal'] and all(e[0]['params']['tree']['frameTree']['frame'][k]==F[k]for k in ('id','loaderId','url')),'exact independent unpaused current native tree response')
 need(len(T['breakpoints'])==2 and [x['site']for x in T['breakpoints']]==sites,'exact native source lexical breakpoint roster')
 bps={x['result']['breakpointId']:x['site']for x in T['breakpoints']};need(len(bps)==2,'distinct actual source lexical breakpoint IDs')
 grant=T['binds'];hits=T['nativeHits'];need(len(grant)==1 and [x['binding']for x in grant]==N['binds']and [x['binding']for x in hits]==N['hits'],'actual source lexical grant/hit wire exact native runtime receipts')
 pp=T['pauseEvents'];wire=grant+hits;need(len(pp)==len(wire)and [x['ordinal']for x in pp]==list(range(1,len(pp)+1))and len({x['pauseOrdinal']for x in wire})==len(pp),'complete native pause/resume grant roster')
 native_tree_pause_proof(fe,pp,F)
 by={x['pauseOrdinal']:x for x in wire}
 for p in pp:
  x=by[p['ordinal']];s=x['site'];bp=x['breakpoint'];loc=x['location'];sid=loc['scriptId']
  need(bps[bp]==s and p['hitBreakpoints']==[bp]and p['location']==loc and p['resume']=={}and p['observedNs']<p['resumeCallNs']<=p['resumedNs']and p['frame']==x['frame']==F['id']and p['loader']==x['loader']==F['loaderId']and p['url']==x['documentURL']==F['url'],'actual native current source pause and exact successful resume')
  need(p['frameEventOrdinal']==x['frameEventOrdinal']==commits[0]['ordinal'] and p['contextEventOrdinal']==x['contextEventOrdinal'] and p['scriptEventOrdinal']==x['scriptEventOrdinal'] and p['frameEventOrdinal']<p['contextEventOrdinal']<p['scriptEventOrdinal'],'actual current source context and compiled script chronology')
  ce=fe[p['contextEventOrdinal']-1];se=fe[p['scriptEventOrdinal']-1];need(ce['kind']=='Runtime.executionContextCreated'and ce['params']['context']==x['context']==ctx and se['kind']=='Debugger.scriptParsed' and se['params']==x['script'] and se['params']['scriptId']==sid and se['params']['url']==origin+s['file'] and se['params']['isModule'] is True and se['params']['executionContextId']==ctx['id'] and p['executionContextId']==ctx['id'],'exact native active source compiled module grant')
  need(loc['lineNumber']==s['line']==s['endLine']and s['column']<=loc['columnNumber']<s['endColumn']and x['actualBytes']==s['bytes']and x['actualSha']==s['sha256']and T['scriptSources'][sid]=={'bytes':s['bytes'],'sha':s['sha256']}and json.loads(x['bindingJSON'],object_pairs_hook=unique_pairs)==x['binding'],'exact actual emitted source AST site and lossless lexical grant')
 need(set(T['scriptSources'])=={x['location']['scriptId']for x in wire},'exact source script byte grants')
 R=T['requests'];P=T['responses'];Z=T['finished'];B=T['bodies'];S=T['serverBodies'];need(set(R)==set(P)==set(Z)==set(B)==set(S)and R,'complete actual native request/response/finish/body accounting')

 blob,e,embedded=embedded_blob(N,source,R,dist,origin,T,ctx);ids=[];paths=[];blobRequests=[]
 for i,r in R.items():
  p=P[i];z=Z[i];b=B[i];q=S[i];ids.extend([r['order'],p['order'],z['order']]);u=urllib.parse.urlsplit(r['url'])
  need(r['method']=='GET'and p['status']==200 and r['type']==p['type'] and r['url']==p['url']and r['loaderId']==p['loaderId']==F['loaderId']and r['frameId']==p['frameId']==F['id']and r['documentURL']==F['url']and finite_seq(r,['timestamp'])and finite_seq(p,['timestamp'])and finite_seq(z,['time','bytes'])and r['timestamp']<=min(p['timestamp'],z['time'])and r['order']<p['order']<z['order'],'actual current native request response and callback order')
  need(b['representation']in('base64','UTF8')and {k:b[k]for k in ('path','bytes','sha256')}==q,'actual native response body receipt')
  if r['url'].startswith('blob:'):
   need(r['url']==blob['blobURL']and r['type']=='Fetch'and b['representation']=='base64','actual exact original source native embedded image fetch')
   top,ownerPath,call=fetch_top(r['initiator'],R,dist,origin,T,ctx);need(ownerPath.startswith('/_astro/three.core.')and call.startswith('fetch('),'actual immediate pinned vendor ImageBitmapLoader fetch')
   path='source-embedded-png-'+e['sha256'];data=embedded;blobRequests.append(i)
  else:
   transport_owner(r,R,dist,origin,sites,T,ctx)
   need(u.scheme+'://'+u.netloc==origin and not u.fragment and '..'not in u.path.split('/')and '%'not in u.path and u.path.startswith('/'),'actual safe source same-origin path')
   path=u.path+'index.html'if u.path.endswith('/')else u.path;f=dist/path.lstrip('/');ret=root/'published'/path.lstrip('/')
   need(f.is_file()and ret.is_file()and f.resolve().is_relative_to(dist.resolve())and ret.resolve().is_relative_to((root/'published').resolve()),'actual retained safe source path');data=f.read_bytes();need(ret.read_bytes()==data,'actual native retained body independent rebuilt source')
  paths.append(path);need(q=={'path':path,'bytes':len(data),'sha256':SHA(data)},'exact native response body current source or original PNG')
 need(len(blobRequests)==1 and all(paths.count(k)==1 for k in SOURCE_ASSET_PATHS),'exact current direct/installed source fetches and one original embedded PNG transport')
 need(sorted(ids)==list(range(1,len(ids)+1))and T['transportOrdinal']==len(ids),'complete actual native callback chronology')
 need(paths.count(ENTRY)==1 and any(r['type']=='Document'and r['url']==origin+ROOT for r in R.values())and all(s['file']in paths for s in sites),'actual current route and source module')
 for s in sites:
  b=(dist/s['file'].lstrip('/')).read_bytes();need(len(b)==s['bytes']and SHA(b)==s['sha256'],'exact independently built native source AST module bytes')
 return len(R),sorted(set(paths)),ctx['id']
def select_events(rows,id,keys,progress):
 relevant=[e for e in rows if e['stage']=='early'and e['id']==id and e['type']in('input','change','keydown','keyup')]
 need(all(e['trusted'] is True and e['targetCurrent']is True and e['tag']=='SELECT' for e in relevant),'trusted current native SELECT input')
 need(len(keys)==len(progress) and len(relevant)==4*len(keys),'complete actual native SELECT four event sequence')
 for n,(key,value) in enumerate(zip(keys,progress)):
  down,inp,change,up=relevant[4*n:4*n+4]
  need([e['type']for e in (down,inp,change,up)]==['keydown','input','change','keyup']and down['key']==up['key']==key and inp['key'] is change['key'] is None and inp['selected']['value']==change['selected']['value']==value,'actual source trusted causal keyboard SELECT keydown then input then change then keyup')

def single_click(rows,id=None,view=None):
 q=[e for e in rows if e['stage']=='early'and e['type']=='click'and (id is None or e['id']==id)and (view is None or e['view']==view)]
 need(len(q)==1 and q[0]['trusted']is True and q[0]['targetCurrent']is True and q[0]['tag']=='BUTTON','exact current trusted native source control click');return q[0]

def action_roster(case):
 if case=='desktop':
  actions=['light-overview-view','light-front-view','passive-rack-view','passive-rack','passive-guard-view','passive-guard','native-open-cover-view','native-open-cover','light-holder-view','button-close-cover','light-chamber-view','wheel-overview-view','native-wheel','native-drag','restore-view','old-original','original-view','old-installed','installed-view','return-physical','site-dark','dark-overview-view','dark-rack-view','dark-chamber-view','button-open-cover','dark-holder-view','button-close-dark','terminal-overview-view','gl-loss','gl-blocked','gl-restore']
  images=['light-physical-overview','light-physical-front','light-physical-rack-detail','light-physical-open-holder','light-physical-closed-chamber','light-original-overview','light-installed-overview','dark-physical-overview','dark-physical-rack-detail','dark-physical-open-holder']
 else:
  target='installed'if case=='narrow_390'else'original'
  actions=['light-overview-view','passive-rack-view','passive-rack','native-open-cover-view','native-open-cover','light-holder-view','button-close-cover','site-dark','dark-overview-view','dark-chamber-view','old-'+target,'old-overview-view','return-physical']
  images=['light-physical-overview','light-physical-rack-detail','light-physical-open-holder','dark-physical-overview','dark-physical-closed-chamber','dark-'+target+'-overview']
 return actions,images
def ray_payload(x,point):
 c=x['camera'];r=c['rect'];return dict(asset=x['source']['asset'],pose=srcpose(x['source']),camera=c,width=r['width'],height=r['height'],x=point[0]-r['x'],y=point[1]-r['y'])
def pointer_rows(rows,x,point):
 ev=[e for e in rows if e['stage']=='early'and e['type']in('pointerdown','pointerup')and e['id']==DOC]
 need(len(ev)==2 and [e['type']for e in ev]==['pointerdown','pointerup']and [e['buttons']for e in ev]==[1,0]and all(e['trusted']is True and e['targetCurrent']is True and e['pointOwnsCanvas']is True and e['pointOwner']==DOC and [e['x'],e['y']]==point and e['pointerType']=='mouse'and e['primary']is True and e['button']==0 and e['source']==x['source'] and e['context']==x['camera']['context']and e['nativeLost']is x['camera']['nativeLost']for e in ev)and type(ev[0]['pointerId'])is int and ev[0]['pointerId']>0 and ev[0]['pointerId']==ev[1]['pointerId'],'actual native same held trusted physical pointer target and current source')
 return ev
def stable_dry(x,z):
 return all(x['source'][k]==z['source'][k]for k in ('asset','active','opened','progress','moving'))
def transition_proof(x,z,frames):
 s=x['source'];t=z['source'];need(s['asset']==t['asset']=='physical'and s['active']==t['active']and s['opened']is not t['opened']and s['progress']==int(s['opened'])and t['progress']==int(t['opened'])and not s['moving']and not t['moving'],'actual same physical source terminal hinge transition')
 rows=[f for f in frames.values()if x['ordinal']<f['ordinal']and f['afterOrdinal']<z['ordinal']]
 need(len(rows)>=2 and all(f['source']['asset']=='physical'and f['source']['active']==s['active']for f in rows)and rows[-1]['source']==t and any(f['source']['moving']and 0<f['source']['progress']<1 for f in rows),'actual source same moving hinge intermediate and terminal native draws')
 seq=[s['progress']]+[f['source']['progress']for f in rows]+[t['progress']]
 need(all(a<=b for a,b in zip(seq,seq[1:]))if t['opened']else all(a>=b for a,b in zip(seq,seq[1:])),'actual monotonic source hinge motion no replacement or reversed intervals')
def translated_ray(a,o,x,ev,h,N,frames):
 c=o['camera'];d=x['camera'];r=c['rect'];s=d['rect']
 need(o['ordinal']<x['ordinal']<ev[0]['ordinal']<ev[1]['ordinal']<h['ordinal']and o['source']==x['source']and o['theme']==x['theme']and o['graphics']==x['graphics'],'actual untranslated-to-translated stationary source bracket')
 need(all(c[k]==d[k]for k in c if k not in ('rect','scroll'))and c['scroll'][0]==d['scroll'][0] and c['scroll'][1]!=d['scroll'][1] and r['x']==s['x'] and r['width']==s['width'] and r['height']==s['height'] and near(r['y']+c['scroll'][1],s['y']+d['scroll'][1],.02),'actual native page scroll changes only CSS position and no intrinsic camera or frame')
 wheel=[w for w in N['documentWheels']if o['ordinal']<w['ordinal']<x['ordinal']];scrolls=[v for v in N['documentScrolls']if o['ordinal']<v['ordinal']<x['ordinal']]
 need(len(wheel)==1 and scrolls and wheel[0]['ordinal']<scrolls[0]['ordinal'] and wheel[0]['point']==a['scrollPoint'] and wheel[0]['delta']==a['scrollDelta'] and a['scrollDelta'] in ([0,32,0,0],[0,-32,0,0])and wheel[0]['trusted']is wheel[0]['currentOwner']is True and wheel[0]['targetTag'] not in ('CANVAS',None)and wheel[0]['source']==o['source'] and wheel[0]['context']==c['context'] and ((wheel[0]['scroll'],wheel[0]['rect']) in ((c['scroll'],r),(d['scroll'],s))),'actual trusted document wheel at exact pre- or compositor-translated current owner')
 need(all(v['trusted']is v['currentDocument']is True and v['source']==o['source']and v['context']==c['context'] and v['scroll'][0]==c['scroll'][0] and v['rect']['x']==r['x'] and v['rect']['width']==r['width'] and v['rect']['height']==r['height'] and near(v['rect']['y']+v['scroll'][1],r['y']+c['scroll'][1],.02) for v in scrolls)and scrolls[-1]['scroll']==d['scroll'] and scrolls[-1]['rect']==s and (d['scroll'][1]-c['scroll'][1])==a['scrollDelta'][1],'actual genuine current-document scroll and exact translated source CSS rectangle')
 ys=[c['scroll'][1]]+[v['scroll'][1]for v in scrolls];need(all((b-a)*aDelta>=0 for a,b,aDelta in zip(ys,ys[1:],[a['scrollDelta'][1]]*(len(ys)-1))),'actual ordered native document scroll in exact wheel direction')
 old=frames[c['renderOrdinal']];fresh=frames[h['camera']['renderOrdinal']]
 need(old['afterOrdinal']<o['ordinal'] and all(fresh[k]==old[k]for k in ('source','scene','camera','context','backing','pixelRatio','cameraMatrix','projection','theme'))and fresh['rect']==s and fresh['scroll']==d['scroll'],'actual translated source frame exact same camera and intrinsic geometry')
 pending=[f for f in frames.values()if old['afterOrdinal']<f['ordinal']<h['ordinal']]
 if old['rect']==s and old['scroll']==d['scroll']:
  need(fresh==old and not pending,'actual original completed frame already matches exact translated rect and scroll; no stale or intermediate draw')
 else:
  need(fresh!=old and pending==[fresh] and ev[0]['ordinal']<fresh['ordinal']<fresh['afterOrdinal']<ev[1]['ordinal'],'actual source fresh native draw during first translated pointer down before release')
def action_check(a,x,z,G,N,E,frames,usedHits,scrollOrigin=None):
 n=a['name'];k=a['kind'];s=x['source'];t=z['source'];rows=[e for e in N['events']if x['ordinal']<e['ordinal']<z['ordinal']]
 need(x['ordinal']<z['ordinal']and x['raw']==z['raw']is None and x['writes']==z['writes']==0,'actual native source action bracket and no witness journal writes')
 if k!='asset':need(s['asset']==t['asset']and s['active']==t['active'],'actual same current source asset identity')
 if k not in ('hinge','ray'):need(stable_dry(x,z)if k!='asset'else s['opened']==t['opened']and s['progress']==t['progress'],'no unrelated source dry hinge move')
 if k!='theme':need(x['theme']==z['theme'],'no unrelated theme change')
 if k=='theme':single_click(rows,'themeToggle');need(a['target']=='dark'if n=='site-dark'else a['target']=='light','actual finite source theme target');need(z['theme']==a['target']!=x['theme'],'actual source theme transition')
 elif k=='view':
  single_click(rows,view=a['target']);need(a['target']in E['views'][s['asset']]and t['view']==a['target'],'actual source named orthographic view');named_camera(z['camera'],t['asset'],t['view'])
 elif k=='asset':
  need(a['target']==t['asset']!=s['asset']and t['active']!=s['active']and t['view']=='physical-overview','actual distinct native source asset transition')
  i=ASSETS.index(t['asset']);old=ASSETS.index(s['asset']);key='Home'if i==0 else'End'if i==2 else'ArrowDown'if old==0 else'ArrowUp';need(a['key']==key,'exact current native source SELECT key');select_events(rows,'bjd-asset',[key],[t['asset']]);named_camera(z['camera'],t['asset'],t['view'])
 elif k=='hinge':
  single_click(rows,'bjd-hinge');need(a['target']is t['opened']and s['view']==t['view'],'actual source native hinge button target');transition_proof(x,z,frames)
  need(G[a['geometry']]['source']==t,'actual same source terminal hinge geometry receipt')
 elif k=='ray':
  want={'passive-rack':('Upper red round inactive cap',False),'passive-guard':('Stationary clear-looking guard plate',False),'native-open-cover':('documentary-cover',True)};need(n in want and (a['target'],a['action'])==want[n],'actual finite intended source pointer targets')
  point=a['point'];need(ints(point,2),'actual integer source pointer');ev=pointer_rows(rows,x,point)
  r=oracle(['--ray'],ray_payload(x,point));need(near(r,a['independentRay'],1e-8)and r['hit']and (r['hit']['owner']=='documentary-cover'if a['action']else r['hit']['owner']is None and r['hit']['name']==a['target']),'independent current source nearest native action owner')
  hits=[v for v in N['hits']if v['eventToken']==ev[1]['token']];need(len(hits)==1 and hits[0]['eventOrdinal']==ev[1]['ordinal']<hits[0]['ordinal']<z['ordinal']and hits[0]['ordinal']not in usedHits,'actual exact native source ray release custody');h=hits[0];usedHits.add(h['ordinal']);translated_ray(a,scrollOrigin,x,ev,h,N,frames)
  g=G[a['preGeometry']];need(x['ordinal']<g['ordinal']<g['afterOrdinal']<ev[0]['ordinal']and g['source']==s and g['camera']==x['camera'],'actual source geometry before native held pointer')
  native={m['uuid']:m for m in g['meshes']};need(h['candidates']==[m['uuid']for m in g['meshes']if m['visible']and m['ancestorVisible']]and all(h['camera'][v]==x['camera'][v]for v in x['camera']if v!='renderOrdinal'),'actual exact current native ray camera and complete source visible candidates')
  m=native.get(h['hit']['uuid']);need(m is not None and m['path']==r['hit']['path']and m['name']==r['hit']['name']and m['owner']==r['hit']['owner']and near({k:v for k,v in h['hit'].items()if k!='uuid'},r['hit'],1e-7)and near(h['origin'],r['origin'],1e-8)and near(h['direction'],r['direction'],1e-8),'actual exact native foreground mesh UUID/path/source ray')
  need(z['controls']['part']=='Selected: '+r['hit']['name']and G[a['geometry']]['source']==t,'actual source pointer selected exact visible current name')
  if a['action']:transition_proof(x,z,frames)
  else:need(stable_dry(x,z),'actual passive rack/guard never moves source hinge')
 elif k in ('wheel','drag'):
  need(a['point']and stable_dry(x,z)and (x['camera']['matrix']!=z['camera']['matrix']or x['camera']['projection']!=z['camera']['projection']),'actual native source camera input')
  if k=='wheel':need(any(e['type']=='wheel'and e['stage']=='early'and e['id']==DOC and e['pointOwnsCanvas']is True and e['trusted'] and [e['x'],e['y']]==a['point']and e['delta'][:2]==a['delta']for e in rows),'actual exact trusted source wheel coordinates and delta')
  else:
   p=[e for e in rows if e['stage']=='early'and e['type']in('pointerdown','pointerup')and e['id']==DOC];moves=[e for e in rows if e['stage']=='early'and e['type']=='pointermove'and e['id']==DOC and e['buttons']==1]
   need(len(p)==2 and p[0]['pointerId']==p[1]['pointerId'] and p[0]['buttons']==1 and p[1]['buttons']==0 and [p[0]['x'],p[0]['y']]==a['point']and [p[1]['x'],p[1]['y']]==a['end'] and len(moves)>=a['steps'] and all(e['trusted']is True and e['targetCurrent']is True and e['pointerId']==p[0]['pointerId']for e in p+moves),'actual held native drag moving exact current source canvas')
 elif k=='glLose':
  q=a['result'];ev=[e for e in rows if e['type']=='webglcontextlost'and e['stage']=='post-task']
  need(len(ev)==1 and ev[0]['trusted']is True and ev[0]['defaultPrevented']is True and ev[0]['context']==x['camera']['context']==z['camera']['context']==q['context']and q['epoch']==1 and q['before']is False and q['after']is True and q['currentCanvas']is True and x['ordinal']<q['ordinal']<q['afterOrdinal']<ev[0]['ordinal']<z['ordinal']and q in N['interventions'] and not x['graphics']['nativeLost'] and z['graphics']['nativeLost'] and z['graphics']['draws']==x['graphics']['draws'],'actual genuine current same source native GL loss and no draw')
 elif k=='glBlocked':
  pointer_rows(rows,x,a['point']);need(x['graphics']==z['graphics']and x['graphics']['nativeLost']and not any(x['ordinal']<h['ordinal']<z['ordinal']for h in N['hits']),'actual current native lost source pointer cannot mutate or draw')
 elif k=='glRestore':
  q=a['result'];loss=N['interventions'][0];ev=[e for e in rows if e['type']=='webglcontextrestored'and e['stage']=='post-task'];prev=[e for e in N['events']if e['type']=='webglcontextlost'and e['stage']=='post-task'and e['defaultPrevented']is True]
  need(len(ev)==len(prev)==1 and ev[0]['trusted']is True and q['context']==loss['context']==x['camera']['context']==z['camera']['context']==ev[0]['context']and q['epoch']==loss['epoch']==1 and q['before']is True and q['currentCanvas']is True and q['lossToken']==prev[0]['token']and q['lossOrdinal']==prev[0]['ordinal']<q['ordinal']<q['afterOrdinal']<ev[0]['ordinal']<z['ordinal']and q in N['interventions'] and x['graphics']['nativeLost']and not z['graphics']['nativeLost']and z['graphics']['draws']>x['graphics']['draws']and G[a['geometry']]['camera']['context']==q['context'],'actual one same native context source restoration with fresh actual draws')
 else:need(False,'foreign current source action')

def action_target(a):
 n=a['name'];k=a['kind']
 views={'light-overview-view':'physical-overview','light-front-view':'physical-front','passive-rack-view':'physical-rack-detail','passive-guard-view':'physical-rack-detail','native-open-cover-view':'physical-chamber','light-rack-view':'physical-rack-detail','light-holder-view':'physical-holder','light-chamber-view':'physical-chamber','wheel-overview-view':'physical-overview','restore-view':'physical-overview','original-view':'physical-overview','installed-view':'physical-overview','dark-overview-view':'physical-overview','dark-rack-view':'physical-rack-detail','dark-chamber-view':'physical-chamber','dark-holder-view':'physical-holder','terminal-overview-view':'physical-overview','old-overview-view':'physical-overview'}
 if n in views:need(k=='view'and a['target']==views[n],'exact intended source named view action')
 elif n.startswith('old-')or n=='return-physical':need(k=='asset'and a['target']==('physical'if n=='return-physical'else n[4:]),'exact intended source asset action')
 elif n.startswith('button-'):need(k=='hinge'and a['target']is('open' in n),'exact intended source dry hinge action')
 elif n in ('passive-rack','passive-guard','native-open-cover'):need(k=='ray','exact intended native physical source ray')
 else:need(k=={'initial-light-theme':'theme','site-dark':'theme','native-wheel':'wheel','native-drag':'drag','gl-loss':'glLose','gl-blocked':'glBlocked','gl-restore':'glRestore'}[n],'exact intended native action family')
def image_expected(i,x):
 n=i['name'];theme,asset,*which=n.split('-');part='-'.join(which);v={'overview':'physical-overview','front':'physical-front','rack-detail':'physical-rack-detail','open-holder':'physical-holder','closed-chamber':'physical-chamber'}[part]
 need(x['theme']==theme and x['source']['asset']==asset and x['source']['view']==v and x['source']['opened']is(part=='open-holder'),'exact intent of source native screenshot mode/view/dry pose/theme')
def image_check(i,x,z,g,E,root,viewport):
 c=x['camera'];r=c['rect'];need(x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']and x['source']==z['source']==g['source']and x['camera']==z['camera']==g['camera']and x['raw']==z['raw'] and x['theme']==z['theme']and not c['nativeLost'],'actual current source screenshot stable exact native frame and geometry')
 clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])];need(i['clip']==clip and 0<=clip[0]<clip[2]<=viewport[0]and 0<=clip[1]<clip[3]<=viewport[1],'exact whole current native CSS canvas integer screenshot crop')
 n=i['name'];need(i['full']==n+'-viewport.png'and i['model']==n+'-model.png','actual exact source screenshot file names')
 for f,length,sha in (('full','fullBytes','fullSha'),('model','modelBytes','modelSha')):
  b=(root/i[f]).read_bytes();need(len(b)==i[length]and SHA(b)==i[sha]and b.startswith(b'\x89PNG\r\n\x1a\n'),'actual native source PNG bytes')
 with Image.open(root/i['full'])as full,Image.open(root/i['model'])as mod:
  im=mod.convert('RGB');W,H=im.size;need(full.size==tuple(viewport)and (W,H)==(clip[2]-clip[0],clip[3]-clip[1])and full.convert('RGB').crop(tuple(clip)).tobytes()==im.tobytes(),'exact one native viewport corresponding source crop')
  points=[]
  for ny in range(1,12):
   for nx in range(1,14):
    X=round(W*nx/14);Y=round(H*ny/12);points.append((X,Y,clip[0]+X+.5-r['x'],clip[1]+Y+.5-r['y']))
  src=x['source'];rays=oracle(['--rays'],dict(asset=src['asset'],pose=srcpose(src),camera=c,width=r['width'],height=r['height'],points=[[a[2]+dx,a[3]+dy]for a in points for dx,dy in ((0,0),(-2,0),(2,0),(0,-2),(0,2))]));need(len(rays)==len(points)*5,'exact independent source reciprocal raster rays')
  fg=[];matte=[];np=nb=0;paper=(232,223,206)if x['theme']=='light'else(48,47,45)
  for j,q in enumerate(points):
   v=rays[j*5:j*5+5];h=v[0]['hit'];delta=max(abs(a-b)for a,b in zip(im.getpixel(q[:2]),paper))
   if h and all(w['hit']and w['hit']['name']==h['name']and w['hit']['path']==h['path']for w in v):
    # The actual passive clear guard is deliberately transparent; a hit
    # can be behind its alpha surface and is never counted as blank matte.
    if h['name']=='Stationary clear-looking guard plate':continue
    np+=1
    if delta>=12:fg.append(q[:2])
   elif all(w['hit']is None for w in v):
    nb+=1
    if delta<=4:matte.append(q[:2])
  need(len(fg)>=3 and len(set(fg))==len(fg) and max(a[0]for a in fg)-min(a[0]for a in fg)>=max(4,.05*W)and max(a[1]for a in fg)-min(a[1]for a in fg)>=max(4,.05*H),'actual source foreground distributed genuine opaque geometry screenshot')
  if nb:need(len(matte)>=math.ceil(.90*nb),'actual source reciprocal background matte')
  return dict(name=n,asset=src['asset'],view=src['view'],opened=src['opened'],theme=x['theme'],foreground=len(fg),predictedForeground=np,matte=len(matte),predictedMatte=nb)
def inventory(root):
 m=read(root/'artifact-inventory.json');files=m['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'};need(actual==set(files),'exact complete capture artifact file inventory')
 for n,r in files.items():
  b=(root/n).read_bytes();need(r=={'bytes':len(b),'sha256':SHA(b)},'exact retained capture artifact file digest')
 need(m['runner']==read(root/'runner.json'),'exact current artifact runner identity')
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 47$',s,re.M)and re.search(r'^# pass 47$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current exact modeled source regression 47 tests')

def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-03-01-bjd-physical-native.yml']+['scripts/equipment-models/03-01-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
 expected=dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=revision,qaPaths=sorted(qa))
 need(type(line)is dict and set(line)==set(expected)|{'qaTree'}and all(line[k]==v for k,v in expected.items())and re.fullmatch(r'[0-9a-f]{40}',line['qaTree'])and line['qaTree']!=SOURCE_TREE,'exact approved source and additive current native QA lineage')
def frozen_inputs(root,common,revision,run,case=None):
 line=read(root/'lineage.json');need(line==read(common/'lineage.json'),'exact independent capture/current complete source-lineage receipt');exact_lineage(line,revision)
 for fn in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):
  need((root/fn).read_bytes()==(common/fn).read_bytes(),'exact independently rebuilt current source/compiled fixture '+fn)
 manifest=read(root/'compiled-manifest.json')
 need(manifest['entry']==ENTRY and len({x['path']for x in manifest['files']})==len(manifest['files'])and set(manifest['roots']).issubset({x['path']for x in manifest['files']}),'exact current physical route compiled source manifest')
 for q in manifest['files']:
  p=root/'raw'/q['path'].lstrip('/');b=p.read_bytes();need(len(b)==q['bytes']and SHA(b)==q['sha256'] and b==(common/'raw'/q['path'].lstrip('/')).read_bytes(),'exact retained actual/fresh physical route compiled source bytes')
 need((root/'oracle.json').read_bytes()==(root/'oracle22.json').read_bytes(),'byte-identical pinned Node22/24 current source geometry oracles')
 tap(root/'source22.tap');tap(root/'source24.tap')
 for file,receipt in [('scan22-selftest.json',SCAN_RECEIPT),('scan24-selftest.json',SCAN_RECEIPT),('browser-selftest.json',BROWSER_RECEIPT),('union-selftest.json',SELFTEST_RECEIPT)]:
  need(read(root/file)==read(common/file)==receipt,'exact current independent source-native modeled prerequisite '+file)
 pins=read(root/'source-pins.json');need(pins==read(HERE/'source-pins.json') and len(pins)==len({p['path']for p in pins})==80,'exact current source pin roster and local QA source pin')
 for p in pins:
  raw=pathlib.Path(p['path']).read_bytes();need((len(raw),SHA(raw),hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest())==(p['bytes'],p['sha256'],p['git']),'exact independently read current source pin '+p['path'])
 if case:
  runner=read(root/'runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(run)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==revision and runner['GITHUB_REF']=='refs/heads/'+BRANCH and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64','exact actual current natural capture runner revision')
  n=read(root/'first-natural-event.json');need(n==dict(created=True,forced=False,deleted=False,before='0'*40,after=revision,ref='refs/heads/'+BRANCH)and n['created']is True and n['forced']is n['deleted']is False,'exact first natural current source branch event')

def initial_layout(s,C,N,frames):
 a=C['actions'][0];c=s['camera'];f=frames[c['renderOrdinal']]
 return (s is C['snapshots'][0] and s['name']=='light-overview-view:before'and a['name']=='light-overview-view'and a['before']==s['name']and a['kind']=='view'and a['target']=='physical-overview'and s['source']['asset']=='physical'and s['source']['opened']is False and s['source']['moving']is False and c['scroll']==f['scroll']==[0,0] and not any(v['ordinal']<s['ordinal']for k in ('events','hits','interventions')for v in N[k])and not any(v['ordinal']<s['ordinal']for v in C['geometry']))
def case_check(root,E,sites,dist,case,revision,run,common):
 st=read(root/'status.json');need(st=={'case':case,'revision':revision,'error':None,'pageerrors':[]},'actual complete native capture clean')
 C=read(root/'capture.json');viewport=[1440,1000]if case=='desktop'else[int(case.split('_')[1]),844]
 need(C['schema']=='bts.bjd.physical-native-capture.v1'and C['case']==case and C['revision']==revision and C['viewport']==viewport,'actual exact current source capture')
 origin=C['origin'];need(re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and C['native']['url']==origin+ROOT,'actual native local source origin')
 total=inventory(root);frozen_inputs(root,common,revision,run,case)
 N=C['native'];raw=N['raw'];clock={};need(raw is None and N['rawUnits']is None and N['writes']==[],'actual standalone physical documentary never writes original witness journal')
 native_clock(N,N,raw,clock,True)
 for k in ('events','frames','hits','binds','interventions','blobs','documentScrolls','documentWheels'):
  for v in N[k]:
   native_clock(v,N,raw,clock)
   if k=='blobs':
    for z in v['revocations']:native_clock(z,N,raw,clock)
 tokens={}
 for e in N['events']:
  need(type(e['token'])is int and e['token']>0 and e['stage']in('early','bubble','post-task')and e['trusted'] is True and e['targetCurrent']is True,'actual typed trusted native current source owner')
  if e['stage']=='early':need(e['token']not in tokens,'unique actual early event');tokens[e['token']]=[e]
  else:
   prev=tokens.get(e['token']);need(prev and e['ordinal']>prev[-1]['ordinal']and e['stage']not in {r['stage']for r in prev}and all(e[k]==prev[0][k]for k in ('type','id','view','tag','trusted','targetCurrent')),'actual native event stage identity/chronology');prev.append(e)
 need(sorted(tokens)==list(range(1,len(tokens)+1)),'complete native source event token roster')
 frames={r['ordinal']:r for r in N['frames']};need(frames and len(frames)==len(N['frames'])and len(N['binds'])==1,'complete current native renderer frame ledger')
 bind=N['binds'][0];roots=dict(bind['roots']);need(bind['currentCanvas']is True and bind['canvas']==DOC and [a for a,b in bind['roots']]==list(ASSETS)and len(set(roots.values()))==3 and all(type(v)is str and v for v in roots.values()),'actual exact source three native scene group identities')
 def live(s,terminal=True):
  source_state(s,E,terminal);need(roots[s['asset']]==s['active'],'actual current lexical asset belongs to exact native grant')
 last=None
 for f in N['frames']:
  live(f['source'],False);native_frame_viewport(f)
  need(f['ordinal']>bind['ordinal']and f['canvas']==DOC and f['currentCanvas']is True and f['scene']==bind['scene']and f['camera']==bind['camera']and f['context']==bind['context']and not f['nativeLost']and not f['nativeLostAfter']and 'error'not in f and f['before']['bad']==f['after']['bad']==0 and f['after']['clears']>f['before']['clears']and f['after']['draws']>f['before']['draws']and f['backing']==f['backingAfter']and f['matte']==('e8dfce'if f['theme']=='light'else'302f2d'),'actual source successful native current render/clear/context/theme')
  if last:need(last['afterOrdinal']<f['ordinal']and all(last['after'][k]<=f['before'][k]for k in ('clears','draws','bad','lossCalls','restoreCalls')),'actual strictly ordered source native graphics frame chronology')
  last=f
 for h in N['hits']:
  c=h['camera'];src={k:c[k]for k in STATE_KEYS};live(src);camera_check(c,src,frames);camera_latest(h,frames)
 S={x['name']:x for x in C['snapshots']};G={x['name']:x for x in C['geometry']};need(len(S)==len(C['snapshots'])and len(G)==len(C['geometry']),'actual complete unique current named checkpoint roster')
 nr,paths,ctx=transport_check(C['transport'],N,E['source'],sites,dist,root,origin)
 for v in S.values():
  native_clock(v,N,raw,clock);live(v['source']);need(v['frame']==C['transport']['frame']['id']and v['loader']==C['transport']['frame']['loaderId']and v['executionContext']==ctx and v['hidden']is False,'actual current visible native source document')
  snapshot_check(v,E,frames,viewport,initial_layout(v,C,N,frames));camera_latest(v,frames)
 hist={};meshes=0
 for g in G.values():native_clock(g,N,raw,clock);live(g['source']);camera_check(g['camera'],g['source'],frames,True);camera_latest(g,frames);meshes+=source_shape(g,E,hist)
 expectedAssets=set(ASSETS)if case=='desktop'else{'physical','installed'if case=='narrow_390'else'original'}
 need(set(hist)==expectedAssets and {g['source']['asset']for g in G.values()if g['rawGeometry']}==expectedAssets and sum(g['rawGeometry']for g in G.values())==len(expectedAssets)and G['light-physical-overview:geometry']['rawGeometry']is True,'exact raw typed native geometry baseline each current inspected source asset')
 if 'installed'in hist:
  e=E['source']['embedded'][0];forbidden=[]
  for g in G.values():
   if g['source']['asset']=='installed':
    mapped=[{'name':v['name'],'path':v['path']}for v in g['meshes']if any(m['map']for m in v['material'])]
    need(mapped==e['owners'],'exact actual current original historical embedded PNG mesh owner')
 aa=C['actions'];ii=C['images'];want,wi=action_roster(case);names=[a['name']for a in aa]
 if names and names[0]=='initial-light-theme':want=['initial-light-theme']+want
 need(names==want and [a['name']for a in ii]==wi,'exact complete native source action and screenshot intent roster')
 usedS=set();usedG=set();usedH=set();progress=[]
 for a in aa:
  x,z=S[a['before']],S[a['after']];need(a['before']==a['name']+':before'and a['after']==a['name']+':after','exact named current native action brackets')
  action_target(a);o=None
  if a['kind']=='ray':
   need(a['scrollOrigin']==a['name']+':scroll-origin','exact named translated source starting checkpoint');o=S[a['scrollOrigin']];usedS.add(o['name'])
  action_check(a,x,z,G,N,E,frames,usedH,o)
  if initial_layout(x,C,N,frames):
   f=frames[x['camera']['renderOrdinal']];c=x['camera'];new=frames[z['camera']['renderOrdinal']]
   if not near(f['rect']['y']+f['scroll'][1],c['rect']['y']+c['scroll'][1],.02):need(x['ordinal']<new['ordinal']<new['afterOrdinal']<z['ordinal']and new['scene']==f['scene']and new['camera']==f['camera']and new['context']==f['context'],'actual next genuine named-view draw after initial layout shift')
  usedS.update((a['before'],a['after']))
  for k in ('geometry','preGeometry'):
   if k in a:usedG.add(a[k])
  progress.append(((o or x)['ordinal'],z['ordinal']))
 need(usedH=={h['ordinal']for h in N['hits']}and len(usedH)==(3 if case=='desktop'else 2),'every actual native source ray consumed')
 need(len(N['documentWheels'])==len(usedH),'every actual deliberate native document wheel consumed by translated source ray')
 checks=[]
 for i in ii:
  x,z=S[i['before']],S[i['after']];need(i['before']==i['name']+':before'and i['after']==i['name']+':after'and i['geometry']==i['name']+':geometry','exact native image geometry and bracket')
  image_expected(i,x);checks.append(image_check(i,x,z,G[i['geometry']],E,root,viewport));usedS.update((i['before'],i['after']));usedG.add(i['geometry']);progress.append((x['ordinal'],z['ordinal']))
 need({posekey(g['source'])for g in G.values()if g['source']['asset']=='physical'}=={'0','1'},'actual both physical terminal hinge geometry poses captured')
 tail=S['terminal:before'];usedS.add('terminal:before');need(usedS==set(S)and usedG==set(G),'complete exact named source snapshots and geometry consumed')
 progress.sort();need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<tail['ordinal']<N['ordinal'],'actual ordered source action/image chronology and terminal checkpoint')
 need(all(clock[a]<=clock[b]for a,b in zip(sorted(clock),sorted(clock)[1:]))and max(clock)==N['ordinal'],'complete actual source monotonic native timestamps and terminal ordinal')
 need(tail['source']['asset']=='physical'and tail['source']['opened']is False and tail['theme']=='dark'and tail['graphics']['nativeLost']is False and N['stats']==last['after']and N['stats']['bad']==0 and len(N['interventions'])==(2 if case=='desktop'else 0),'actual terminal current dry physical source and exact graphics counters')
 return dict(case=case,requests=nr,paths=paths,snapshots=len(S),geometry=len(G),meshRows=meshes,actions=len(aa),images=checks,nativeRays=len(usedH),artifactMembers=total,sourceModes=sorted(hist))
def selftest():
 import copy
 ok=bad=0
 def pos(f):nonlocal ok;f();ok+=1
 def neg(f):
  nonlocal bad
  try:f()
  except (AssertionError,KeyError,TypeError,ValueError,IndexError):bad+=1
  else:raise AssertionError('modeled source-native adversary accepted')
 E=oracle([]);need(E['triangles']=={'physical':36092,'original':7484,'installed':8354},'exact actual modeled geometry census')
 x=dict(asset='physical',view='physical-overview',opened=False,moving=False,progress=0,active='source-model',target=[.05,.85,-.015])
 c=oracle(['--camera','physical','physical-overview',255,460]);R=dict(x=25,y=100,width=255,height=460,right=280,bottom=560)
 c=dict(c,**x,currentCanvas=True,rect=R,scroll=[0,0],backing=[255,460],pixelRatio=1,scene='scene',camera='camera',context=1,nativeLost=False,renderOrdinal=1)
 f=dict(source=x,scene='scene',camera='camera',context=1,backing=c['backing'],pixelRatio=1,rect=R,scroll=[0,0],cameraMatrix=c['matrix'],projection=c['projection'],ordinal=1,afterOrdinal=2)
 pos(lambda:camera_check(c,x,{1:f}));pos(lambda:named_camera(c,'physical','physical-overview'))
 for k,value in [('context',2),('currentCanvas',False),('backing',[254,460]),('zoom',0),('left',-2),('projection',[0]*16),('matrix',[0]*16),('inverse',[0]*16)]:
  neg(lambda k=k,value=value:camera_check(dict(c,**{k:value}),x,{1:f}))
 for k,value in [('opened','false'),('moving',True),('progress',.5),('asset','foreign')]:
  neg(lambda k=k,value=value:srcpose(dict(x,**{k:value})))
 y=dict(x,opened=True,progress=1);mid=dict(x,moving=True,progress=.4)
 a=dict(source=x,ordinal=7);z=dict(source=y,ordinal=20)
 ff={9:dict(source=mid,ordinal=9,afterOrdinal=10),17:dict(source=y,ordinal=17,afterOrdinal=18)}
 pos(lambda:transition_proof(a,z,ff))
 neg(lambda:transition_proof(a,z,{17:ff[17]}));neg(lambda:transition_proof(a,z,{9:dict(ff[9],source=dict(mid,active='foreign')),17:ff[17]}))
 neg(lambda:transition_proof(a,z,{9:dict(ff[9],source=dict(mid,progress=.8)),11:dict(ordinal=11,afterOrdinal=12,source=dict(mid,progress=.2)),17:ff[17]}))
 for asset in ASSETS:
  g0=E['geometry'][asset];pose=E['poses'][asset]['0'];rows=[]
  for k,(q,v) in enumerate(zip(g0,pose)):
   m=v['matrix'];M=[[m[i+4*j]for j in range(4)] for i in range(4)]
   A=[row+[float(i==j)for j in range(4)]for i,row in enumerate(M)]
   for i in range(4):
    j=max(range(i,4),key=lambda z:abs(A[z][i]));A[i],A[j]=A[j],A[i];p0=A[i][i];need(abs(p0)>1e-15,'source invertible fixture');A[i]=[n/p0 for n in A[i]]
    for j in range(4):
     if i!=j:
      b=A[j][i];A[j]=[u-b*w for u,w in zip(A[j],A[i])]
   inv=[A[i][j+4]for j in range(4)for i in range(4)];path=v['path'];uuid='mesh:'+str(path);parent='root-'+asset if not path[:-1]else ('mesh:'+str(path[:-1])if path[:-1]in [w['path']for w in g0]else 'group:'+str(path[:-1]))
   rows.append(dict(q,matrix=m,inverse=inv,uuid=uuid,parentUUID=parent))
  g=dict(source=dict(x,asset=asset,active='root-'+asset),meshes=rows,rawGeometry=False)
  pos(lambda g=g:source_shape(g,E,{}))
  for field,value in [('name','foreign'),('uuid',''),('material',[]),('matrix',[0]*16)]:
   b=copy.deepcopy(g);b['meshes'][0][field]=value;neg(lambda b=b:source_shape(b,E,{}))

 # Exact source original historical PNG byte receipt and current compiled
 # vendor provenance are separate from ordinary same-origin publication.
 origin='http://127.0.0.1:4444';vendor='/_astro/GLTFLoader.fixture.js';current='/_astro/review.fixture.js';three='/_astro/three.core.fixture.js';urls=[origin+q for q in (vendor,current,three)]
 files={vendor[1:]:'URL.createObjectURL(blob);\nURL.revokeObjectURL(url);',current[1:]:'fetch(q.url);',three[1:]:'fetch(url,options);'}
 class F:
  def __init__(self,p):self.p=p
  def is_file(self):return self.p in files
  def read_text(self):return files[self.p]
 class D:
  def __truediv__(self,p):return F(p)
 R={str(i):dict(url=v,type='Script')for i,v in enumerate(urls)}
 T=dict(scripts=[dict(scriptId=str(i),url=v,isModule=True,executionContextId=7)for i,v in enumerate(urls)]);ctx={'id':7}
 e=E['source']['embedded'][0];blobURL='blob:'+origin+'/current';stack='Error\n    at native wrapper (<anonymous>:1:1)\n    at source ('+urls[0]+':1:1)';revoke='Error\n    at native wrapper (<anonymous>:1:1)\n    at source ('+urls[0]+':2:1)'
 rev=dict(blobURL=blobURL,documentURL=origin+ROOT,ordinal=9,stack=revoke)
 b=dict(type='image/png',size=e['bytes'],sha256=e['sha256'],base64=e['base64'],documentURL=origin+ROOT,url=origin+ROOT,blobURL=blobURL,ordinal=3,resolvedOrdinal=8,stack=stack,revocations=[rev]);N={'blobs':[b]}
 pos(lambda:embedded_blob(N,E['source'],R,D(),origin,T,ctx))
 for key,value in [('size',e['bytes']-1),('base64','YQ=='),('blobURL','blob:http://foreign/1'),('stack','Error\nforged diagnostic '+urls[0]+':1:1'),('stack',stack.replace(urls[0],urls[1])+'\n    at source ('+urls[0]+':1:1)'),('revocations',[]),('revocations',[dict(rev,blobURL='blob:'+origin+'/foreign')]),('documentURL',origin+'/foreign')]:
  neg(lambda key=key,value=value:embedded_blob({'blobs':[dict(b,**{key:value})]},E['source'],R,D(),origin,T,ctx))
 neg(lambda:embedded_blob(N,E['source'],R,D(),origin,dict(scripts=[dict(T['scripts'][0],executionContextId=99),*T['scripts'][1:]]),ctx))
 top=dict(url=urls[1],scriptId='1',lineNumber=0,columnNumber=0);init=dict(type='script',stack=dict(callFrames=[top]))
 pos(lambda:need(fetch_top(init,R,D(),origin,T,ctx)[1:]==(current,'fetch(q.url);'),'actual current source immediate fetch'))
 for wrong in (dict(top,scriptId='0'),dict(top,url=origin+'/foreign.js'),dict(top,columnNumber=-1),dict(top,columnNumber=999)):
  neg(lambda wrong=wrong:fetch_top(dict(init,stack=dict(callFrames=[wrong,top])),R,D(),origin,T,ctx))

 text='Test';R=lambda x,y,w,h:dict(x=x,y=y,width=w,height=h,right=x+w,bottom=y+h)
 st=dict(fontFamily='"TeX Gyre Schola", "Times New Roman", serif',fontSize='15.2px',fontStyle='normal',fontWeight='400',display='block',visibility='visible',opacity='1')
 role=dict(id='bjd-status',tag='P',current=True,text=text,role='status',live='polite',rect=R(25,500,100,40),style=st,query='normal 400 15.2px "TeX Gyre Schola"',ready=True,nodes=[text],lines=[R(25,501,28,18)],members=[dict(char=x,node=0,start=i,end=i+1,rect=R(25+7*i,501,7,18))for i,x in enumerate(text)])
 pos(lambda:layout_role(role,{},320,text))
 b=copy.deepcopy(role);b['members'][0]['rect'],b['members'][1]['rect']=b['members'][1]['rect'],b['members'][0]['rect'];neg(lambda:layout_role(b,{},320,text))
 b=copy.deepcopy(role);b['lines'].append(R(25,520,28,18));neg(lambda:layout_role(b,{},320,text))
 b=copy.deepcopy(role);b['members'][1]['rect']=R(32,504,7,18);neg(lambda:layout_role(b,{},320,text))
 # Current source translated native pointer proof and exact negative receipts.
 r0=R(25,100,255,460);r1=R(25,68,255,460)
 cam0=dict(c,rect=r0,scroll=[0,100],renderOrdinal=1)
 cam1=dict(cam0,rect=r1,scroll=[0,132]);src=x
 first=dict(ordinal=1,afterOrdinal=2,rect=r0,scroll=[0,100],source=src,scene='s',camera='c',context=1,backing=[255,460],pixelRatio=1,cameraMatrix=c['matrix'],projection=c['projection'],theme='light')
 fresh=dict(first,ordinal=12,afterOrdinal=13,rect=r1,scroll=[0,132])
 o=dict(ordinal=3,camera=cam0,source=src,theme='light',graphics={'draws':4});xx=dict(o,ordinal=8,camera=cam1)
 action=dict(scrollPoint=[2,420],scrollDelta=[0,32,0,0])
 w=dict(ordinal=4,point=action['scrollPoint'],delta=action['scrollDelta'],trusted=True,currentOwner=True,targetTag='HTML',source=src,context=1,scroll=[0,100],rect=r0)
 q=dict(ordinal=5,trusted=True,currentDocument=True,source=src,context=1,scroll=[0,132],rect=r1)
 n=dict(documentWheels=[w],documentScrolls=[q]);ev=[dict(ordinal=11),dict(ordinal=14)];h=dict(ordinal=15,camera=dict(cam1,renderOrdinal=12));frames={1:first,12:fresh}
 pos(lambda:translated_ray(action,o,xx,ev,h,n,frames))
 for badw in (dict(w,trusted=False),dict(w,currentOwner=False),dict(w,targetTag='CANVAS'),dict(w,point=[10,10]),dict(w,delta=[0,-32,0,0])):
  neg(lambda badw=badw:translated_ray(action,o,xx,ev,h,dict(n,documentWheels=[badw]),frames))
 for badq in (dict(q,currentDocument=False),dict(q,ordinal=4),dict(q,rect=r0),dict(q,scroll=[0,100])):
  neg(lambda badq=badq:translated_ray(action,o,xx,ev,h,dict(n,documentScrolls=[badq]),frames))
 for badf in (dict(fresh,ordinal=10),dict(fresh,afterOrdinal=15),dict(fresh,rect=r0),dict(fresh,context=99)):
  neg(lambda badf=badf:translated_ray(action,o,xx,ev,h,n,{1:first,12:badf}))
 neg(lambda:translated_ray(action,o,dict(xx,camera=dict(cam1,backing=[254,460])),ev,h,n,frames))
 # Compositor can apply the trusted wheel scroll before the event callback.
 afterw=dict(w,scroll=cam1['scroll'],rect=r1);pos(lambda:translated_ray(action,o,xx,ev,h,dict(n,documentWheels=[afterw]),frames))
 neg(lambda:translated_ray(action,o,xx,ev,h,dict(n,documentWheels=[dict(afterw,rect=r0)]),frames))
 # A previous source frame can already match the exact returned scroll.
 reused=dict(first,rect=r1,scroll=[0,132]);hh=dict(h,camera=dict(cam1,renderOrdinal=1))
 pos(lambda:translated_ray(action,o,xx,ev,hh,dict(n,documentWheels=[afterw]),{1:reused}))
 for wrongFrame in (dict(reused,rect=r0),dict(reused,scroll=[0,131]),dict(reused,afterOrdinal=9)):
  neg(lambda wrongFrame=wrongFrame:translated_ray(action,o,xx,ev,hh,n,{1:wrongFrame}))
 neg(lambda:translated_ray(action,o,xx,ev,hh,n,{1:reused,12:fresh}))
 # Frozen orthographic ray must use source scalar near/far; the projection
 # alone cannot reconstruct Three r182's zero-depth ray origin.
 cc=oracle(['--camera','physical','physical-chamber',255,460]);payload=dict(asset='physical',pose=[False],camera=cc,x=127,y=263,width=255,height=460)
 result=oracle(['--ray'],payload);need(result['hit']and result['hit']['owner']=='documentary-cover','exact source current orthographic chamber ray')
 expectedOrigin=[sum(cc['matrix'][j*4+i]*v for j,v in enumerate([((127/255)*2-1)*(cc['right']-cc['left'])/2,-((263/460)*2-1)*(cc['top']-cc['bottom'])/2,0,1]))for i in range(3)]
 pos(lambda:need(near(result['origin'],expectedOrigin,1e-9),'actual independently derived source origin plane'))
 for key,val in [('near',.1),('far',2000),('zoom',0)]:
  def wrong(key=key,val=val):
   try:oracle(['--ray'],dict(payload,camera=dict(cc,**{key:val})))
   except subprocess.CalledProcessError:raise AssertionError('exact rejected wrong orthographic scalar')
  neg(wrong)
 print(json.dumps(dict(positive=ok,negative=bad),separators=(',',':')))
def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run');p.add_argument('--independent',type=pathlib.Path);a=p.parse_args()
 if a.selftest:selftest();return
 common=a.independent;frozen_inputs(common,common,a.revision,a.run)
 E=read(common/'oracle.json');need(E==oracle([])and E['three']=='182'and E['triangles']=={'physical':36092,'original':7484,'installed':8354}and E['holderCount']==6,'exact independent source model and original assets oracle')
 sites=read(common/'sites.json');need(len(sites)==2 and {x['phase']for x in sites}=={'render','ray'}and sites[0]['assetFetch']==sites[1]['assetFetch'],'actual exact source compiled lexical render/ray/fetch AST')
 jobs=read(a.jobs);j=jobs['jobs'];names={x['name']:x for x in j};expected={'capture ('+q+')'for q in CASES}|{'strict-union'}
 need(jobs['total_count']==len(j)==len(names)==5 and set(names)==expected and all(x['head_sha']==a.revision and x['run_id']==int(a.run)and x['head_branch']==BRANCH and x['run_attempt']==1 for x in j),'actual exact natural current job roster')
 need(all(names['capture ('+q+')']['status']=='completed'and names['capture ('+q+')']['conclusion']=='success'for q in CASES),'all four actual official current native captures successful')
 rows=[case_check(a.input/('bjd-physical-'+q),E,sites,common/'published',q,a.revision,a.run,common)for q in CASES]
 print(json.dumps(dict(schema='bts.bjd.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,rows=rows,scope='Current standalone documentary source physical geometry and native dry visual inspection only; no physical machine, force, deposition, calibration, Quest, Palace or formal acceptance.'),ensure_ascii=True,separators=(',',':')))
if __name__=='__main__':main()
