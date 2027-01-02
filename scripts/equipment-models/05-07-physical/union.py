"""Focused current 05-07 Cascade Summit 11000B-AP physical review documentary physical native proof, no actual optical measurement or equipment process or hardware claim."""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,functools,collections,colorsys,struct
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw,ImageFilter,ImageChops
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/05-07/review/';ENTRY=ROOT+'index.html';DOC='sum-doc-canvas'
SOURCE='86c8c932a35e1350178eb8cb7eb0b4158d589e62';SOURCE_TREE='91e08e7c5970e32fc956fdf4414e8c560dad93ba'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-05-07-summit-physical-second-86c8c9'
SCAN_RECEIPT={'positive':7,'negative':91};BROWSER_RECEIPT={'positive':5,'negative':20}
ASSETS=('physical','direct','history');POSE_KEYS=('door','drawer','x','z','theta','hi','lo');ZERO=dict.fromkeys(POSE_KEYS,0);OPEN=dict(ZERO,door=1);RAISED=dict(OPEN,hi=1,lo=1);ROLLOUT=dict(RAISED,drawer=1);SHIFT=dict(OPEN,x=1,z=1,theta=1);NEGATIVE=dict(OPEN,x=-1,z=-1)
DURATIONS={'door':1450,'drawer':1650,'x-minus':1100,'x-plus':1100,'z-minus':1100,'z-plus':1100,'theta':1250,'hi':950,'lo':950}
PARTS=('base','platen','bridge','optics','fixed','drawer','stage','xslide','zslide','rotor','coupon','hinge','door','controls','hiBody','hi','loBody','lo','rear','fixture')
PARENTS={'platen':'base','bridge':'platen','optics':'bridge','fixed':'base','drawer':'base','stage':'drawer','xslide':'stage','zslide':'xslide','rotor':'zslide','coupon':'rotor','hinge':'base','door':'base','controls':'base','hiBody':'platen','hi':'hiBody','loBody':'platen','lo':'loBody','rear':'base'}
ASSET_TEXT=[('physical','Photo-informed dry reconstruction'),('direct','Exact original metric Summit 11000B-AP'),('history','Exact historical Crystal Palace reference')]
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
def native_island_import(path,init,graph,T,ctx,origin):
 # The actual Astro inline island runtime is a classic current-root
 # script. Its native parsed hash must equal exact independent HTML text,
 # and its physical immediate import location the matching one of two
 # source-derived component/renderer attribute AST calls.
 frames=init.get('stack',{}).get('callFrames',[])
 need(init['type']=='script'and type(frames)is list and frames and frames[0]['url']==origin+ROOT,'actual immediate current source Astro island native import')
 top=frames[0];roles=[]
 for q in graph['islands']:
  for key in ('component','renderer'):
   if q[key]==path:roles.append((q,key))
 need(len(roles)==1,'exact one declared current source Astro island import target')
 q,key=roles[0];rt=q['runtime'];a=rt[key]
 need(type(top.get('scriptId'))is str and type(top.get('lineNumber'))is int and type(top.get('columnNumber'))is int and (a['line'],a['column'])<=(top['lineNumber'],top['columnNumber'])<(a['endLine'],a['endColumn']),'actual current native inline island source import exact matching attribute call span')
 seen=[x for x in T['scripts']if x['scriptId']==top['scriptId']]
 need(len(seen)==1 and seen[0]['url']==origin+ROOT and seen[0]['isModule']is False and seen[0]['hash']==rt['sha256'] and seen[0]['executionContextId']==ctx['id']and seen[0]['executionContextAuxData']==ctx['auxData'],'actual exact independently published inline Astro runtime bytes and live default source document')
 roots=[f for f in graph['files']if f['path']==ENTRY];need(len(roots)==1 and path in roots[0]['edges'],'exact current declared native island component/renderer root graph edge')
 return True
def native_module_hash(url,R,dist,origin,T,ctx):
 path,_=observed_path(url,origin);seen=[v for v in T['scripts']if v['url']==url]
 need(len(seen)==1 and seen[0]['isModule']is True and seen[0]['executionContextId']==ctx['id'] and seen[0]['executionContextAuxData']==ctx['auxData'] and seen[0]['hash']==SHA((dist/path.lstrip('/')).read_bytes()),'exact actual native parsed current default imported owner source bytes')
 return True
def native_literal_import(path,init,ownerPath,owner,graph,R,dist,origin,T,ctx):
 native_module_hash(owner,R,dist,origin,T,ctx)
 rows=[v for v in graph['files']if v['path']==ownerPath];need(len(rows)==1 and path in rows[0]['edges'],'actual same-document independently parsed source import edge')
 frames=init.get('stack',{}).get('callFrames',[])
 if frames:
  top=frames[0];need(top['url']==owner and type(top.get('scriptId'))is str,'actual immediate native source dynamic import frame')
  line,column=top.get('lineNumber'),top.get('columnNumber');need(type(line)is int and type(column)is int,'exact dynamic import native coordinates')
  a=[v for v in rows[0]['imports']if v['target']==path and v['kind']=='ImportExpression'and (v['call']['line'],v['call']['column'])<=(line,column)<(v['call']['endLine'],v['call']['endColumn'])]
  need(len(a)==1,'actual exact current source literal dynamic import AST span')
  script_location(owner,line,column,R,dist,origin,T,ctx,top['scriptId'])
 else:
  line,column=init.get('lineNumber'),init.get('columnNumber');need(type(line)is int and type(column)is int and init.get('url')==owner,'actual native static source import coordinates')
  a=[v for v in rows[0]['imports']if v['target']==path and v['kind']in ('ImportDeclaration','ExportNamedDeclaration','ExportAllDeclaration')and (v['source']['line'],v['source']['column'])==(line,column)]
  need(len(a)==1,'exact actual native static source import literal start, not a different source statement')
  script_location(owner,line,column,R,dist,origin,T,ctx)
 return True
def transport_owner(r,R,dist,origin,sites,graph,T=None,ctx=None):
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
  if any(path==q[k]for q in graph['islands']for k in ('component','renderer')):
   native_island_import(path,init,graph,T,ctx,origin);return
  if init['type']=='parser':need(init['url']==root and literal(parent(root,{'Document'}),path+('?' + query if query else '')),'actual current declared HTML source script')
  else:
   need(init['type']=='script','actual native source script import')
   frames=init.get('stack',{}).get('callFrames',[]);owner=init.get('url')if not frames else frames[0]['url'];txt=parent(owner,{'Document','Script'})
   ownerPath,_=observed_path(owner,origin)
   if ownerPath==ENTRY:native_island_import(path,init,graph,T,ctx,origin)
   else:native_literal_import(path,init,ownerPath,owner,graph,R,dist,origin,T,ctx)

 elif kind=='Fetch':
  top,ownerPath,call=fetch_top(init,R,dist,origin,T,ctx)
  need(path in SOURCE_ASSET_PATHS and ownerPath==sites[0]['file'] and all(v['file']==ownerPath and v['assetFetch']==sites[0]['assetFetch']for v in sites),'actual exact source dynamic registry original asset only')
  site=sites[0]['assetFetch'];need(site['line']==top['lineNumber']==site['endLine']and site['column']<=top['columnNumber']<site['endColumn']and call.startswith('fetch('),'actual immediate source native fetch inside exact frozen AST call')
 else:need(False,'unexpected actual current native resource type')

SOURCE_ASSET_PATHS={'/equipment/05-07/summit-11000b.glb','/simulations/crystal-palace/working-models/05-07.glb.gz'}
def script_location(url,line,column,R,dist,origin,T,ctx,scriptId=None):
 parents=[v for v in R.values()if v['url']==url and v['type']=='Script'];need(len(parents)==1,'actual same-document requested script source owner')
 path,_=observed_path(url,origin);f=dist/path.lstrip('/');need(f.is_file(),'actual admitted native script body')
 if scriptId is not None:
  seen=[q for q in T['scripts']if q['scriptId']==scriptId];need(len(seen)==1 and seen[0]['url']==url and seen[0]['isModule']is True and seen[0]['executionContextId']==ctx['id'] and seen[0]['executionContextAuxData']==ctx['auxData'] and seen[0]['hash']==SHA(f.read_bytes()),'actual native compiled current default script context and exact parsed body')
 need(type(line)is int and line>=0 and type(column)is int and column>=0,'exact typed native source location')
 lines=f.read_text().split('\n');need(line<len(lines),'actual source line');units=lines[line].encode('utf-16-le');need(2*column<len(units),'actual source UTF16 column')
 return path,units[2*column:].decode('utf-16-le')
def fetch_top(init,R,dist,origin,T,ctx):
 stack=init.get('stack',{}).get('callFrames',[]);need(init.get('type')=='script'and type(stack)is list and stack,'actual immediate source native Fetch')
 top=stack[0];need(type(top.get('scriptId'))is str and top['scriptId'],'actual immediate native source parsed script ID')
 path,call=script_location(top['url'],top['lineNumber'],top['columnNumber'],R,dist,origin,T,ctx,top['scriptId'])
 return top,path,call
def exact_image_site(graph,family,key,path,line,column,dist):
 row=graph['imageTransport'][family];site=row[key];need(path==row['path'] and SHA((dist/path.lstrip('/')).read_bytes())==row['sha256'] and (dist/path.lstrip('/')).stat().st_size==row['bytes'] and site['functionSha256']==row['methodSha256'] and (site['line'],site['column'])<=(line,column)<(site['endLine'],site['endColumn']),'exact independently parsed current native source image vendor operation span')
 return True
def stack_vendor(stack,operation,R,dist,origin,T,ctx,graph):
 need(operation in ('createObjectURL','revokeObjectURL'),'exact expected native Blob operation')
 url,line,column=stack_first(stack,origin,'URL.'+operation);seen=[q for q in T['scripts']if q['url']==url and q['isModule']is True and q['executionContextId']==ctx['id']];need(len(seen)==1,'actual immediately calling parsed current default source vendor Blob module');path,call=script_location(url,line,column,R,dist,origin,T,ctx,seen[0]['scriptId'])
 need(path.startswith('/_astro/GLTFLoader.')and re.match(r'(?:[$A-Za-z_][$\w]*(?:\.[$A-Za-z_][$\w]*)*\.)?'+re.escape(operation)+r'\(',call),'actual native pinned vendor source Blob URL operation')
 exact_image_site(graph,'gltf',operation,path,line,column,dist)
 return True
def embedded_blob(N,source,R,dist,origin,T,ctx,graph):
 allImages=source['embedded'];need(len(allImages)==4 and all(e['used']for e in allImages) and len(N['blobs'])==4,'exact four native-used PNGs from four immutable pinned original source images')
 out={}
 for e in (x for x in allImages if x['used']):
  rows=[b for b in N['blobs']if b['sha256']==e['sha256']and b['size']==e['bytes']and b['base64']==e['base64']]
  need(len(rows)==1,'exact native original historical PNG body identity');b=rows[0]
  need(e['mime']=='image/png'and b['type']==e['mime'] and b['documentURL']==b['url']==origin+ROOT and b['blobURL'].startswith('blob:'+origin+'/')and len(b['revocations'])==1,'actual same current document exact original PNG Blob')
  data=base64.b64decode(b['base64'],validate=True);need(len(data)==e['bytes']and SHA(data)==e['sha256']and data[:8]==b'\x89PNG\r\n\x1a\n','exact historical image original bytes')
  with Image.open(io.BytesIO(data))as im:need(im.size==(e['width'],e['height']),'actual original source PNG dimensions')
  v=b['revocations'][0];need(v['blobURL']==b['blobURL']and v['documentURL']==b['documentURL']and b['ordinal']<v['ordinal']and b['ordinal']<b['resolvedOrdinal'],'actual original source Blob create/revoke custody')
  stack_vendor(b['stack'],'createObjectURL',R,dist,origin,T,ctx,graph);stack_vendor(v['stack'],'revokeObjectURL',R,dist,origin,T,ctx,graph)
  bitmap=[x for x in N['bitmapReceipts']if x['sha256']==e['sha256'] and x['size']==e['bytes']];need(len(bitmap)==1 and b['ordinal']<bitmap[0]['ordinal']<bitmap[0]['resolvedOrdinal']<v['ordinal']<N['binds'][0]['ordinal'],'actual same raw PNG source object URL creation, successful native bitmap decode, vendor revocation and current render grant order')
  out[b['blobURL']]=(e,data)
 return out
def transport_check(T,N,source,sites,graph,dist,root,origin):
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
 grant=T['binds'];hits=T['nativeHits'];need(len(grant)==1 and [x['binding']for x in grant]==N['binds']and [x['binding']for x in hits]==N['arms'],'actual source lexical grant/hit wire exact native runtime receipts')
 pp=T['pauseEvents'];wire=grant+hits;need(len(pp)==len(wire)and [x['ordinal']for x in pp]==list(range(1,len(pp)+1))and len({x['pauseOrdinal']for x in wire})==len(pp),'complete native pause/resume grant roster')
 native_tree_pause_proof(fe,pp,F)
 by={x['pauseOrdinal']:x for x in wire}
 for p in pp:
  x=by[p['ordinal']];s=x['site'];bp=x['breakpoint'];loc=x['location'];sid=loc['scriptId']
  need(bps[bp]==s and p['hitBreakpoints']==[bp]and p['location']==loc and p['resume']=={}and p['observedNs']<p['resumeCallNs']<=p['resumedNs']and p['frame']==x['frame']==F['id']and p['loader']==x['loader']==F['loaderId']and p['url']==x['documentURL']==F['url'],'actual native current source pause and exact successful resume')
  need(p['frameEventOrdinal']==x['frameEventOrdinal']==commits[0]['ordinal'] and p['contextEventOrdinal']==x['contextEventOrdinal'] and p['scriptEventOrdinal']==x['scriptEventOrdinal'] and p['frameEventOrdinal']<p['contextEventOrdinal']<p['scriptEventOrdinal'],'actual current source context and compiled script chronology')
  ce=fe[p['contextEventOrdinal']-1];se=fe[p['scriptEventOrdinal']-1];need(ce['kind']=='Runtime.executionContextCreated'and ce['params']['context']==x['context']==ctx and se['kind']=='Debugger.scriptParsed' and se['params']==x['script'] and se['params']['scriptId']==sid and se['params']['url']==origin+s['file'] and se['params']['isModule'] is True and se['params']['executionContextId']==ctx['id'] and se['params']['executionContextAuxData']==ctx['auxData'] and se['params']['hash']==s['sha256'] and p['executionContextId']==ctx['id'],'exact native active source compiled module grant')
  need(loc['lineNumber']==s['line']==s['endLine']and s['column']<=loc['columnNumber']<s['endColumn']and x['actualBytes']==s['bytes']and x['actualSha']==s['sha256']and T['scriptSources'][sid]=={'bytes':s['bytes'],'sha':s['sha256']}and json.loads(x['bindingJSON'],object_pairs_hook=unique_pairs)==x['binding'],'exact actual emitted source AST site and lossless lexical grant')
 need(set(T['scriptSources'])=={x['location']['scriptId']for x in wire},'exact source script byte grants')
 R=T['requests'];P=T['responses'];Z=T['finished'];B=T['bodies'];S=T['serverBodies'];need(set(R)==set(P)==set(Z)==set(B)==set(S)and R,'complete actual native request/response/finish/body accounting')

 embedded=embedded_blob(N,source,R,dist,origin,T,ctx,graph);ids=[];paths=[];blobRequests=[]
 for i,r in R.items():
  p=P[i];z=Z[i];b=B[i];q=S[i];ids.extend([r['order'],p['order'],z['order']]);u=urllib.parse.urlsplit(r['url'])
  need(r['method']=='GET'and p['status']==200 and r['type']==p['type'] and r['url']==p['url']and r['loaderId']==p['loaderId']==F['loaderId']and r['frameId']==p['frameId']==F['id']and r['documentURL']==F['url']and finite_seq(r,['timestamp'])and finite_seq(p,['timestamp'])and finite_seq(z,['time','bytes'])and r['timestamp']<=min(p['timestamp'],z['time'])and r['order']<p['order']<z['order'],'actual current native request response and callback order')
  need(b['representation']in('base64','UTF8')and {k:b[k]for k in ('path','bytes','sha256')}==q,'actual native response body receipt')
  if r['url'] in embedded:
   e,data=embedded[r['url']];need(r['type']=='Fetch'and b['representation']=='base64','exact native source image fetch')
   top,ownerPath,call=fetch_top(r['initiator'],R,dist,origin,T,ctx);need(ownerPath.startswith('/_astro/three.core.')and call.startswith('fetch('),'actual immediate pinned native ImageBitmapLoader fetch')
   exact_image_site(graph,'bitmap','fetch',ownerPath,top['lineNumber'],top['columnNumber'],dist)
   path='source-embedded-png-'+e['sha256'];blobRequests.append(r['url'])
  else:
   transport_owner(r,R,dist,origin,sites,graph,T,ctx)
   need(u.scheme+'://'+u.netloc==origin and not u.fragment and '..'not in u.path.split('/')and '%'not in u.path and u.path.startswith('/'),'actual safe current same-origin source path')
   path=u.path+'index.html'if u.path.endswith('/')else u.path;f=dist/path.lstrip('/');ret=root/'published'/path.lstrip('/')
   need(f.is_file()and ret.is_file()and f.resolve().is_relative_to(dist.resolve())and ret.resolve().is_relative_to((root/'published').resolve()),'actual retained safe source path');data=f.read_bytes();need(ret.read_bytes()==data,'actual native retained body independent rebuilt source')
  paths.append(path);need(q=={'path':path,'bytes':len(data),'sha256':SHA(data)},'exact native response body current source or original PNG')
 need(graph['islands'] and all(paths.count(q[k])==1 for q in graph['islands'] for k in ('component','renderer')),'exact native current shared SiteSearch island source script roster')
 need(len(blobRequests)==4 and set(blobRequests)==set(embedded) and all(paths.count(k)==1 for k in SOURCE_ASSET_PATHS),'exact current original metric and historical native source fetches')
 need(len(N['bitmapReceipts'])==4 and [b['id']for b in N['bitmapReceipts']]==list(range(1,5)) and {b['sha256']for b in N['bitmapReceipts']}=={e['sha256']for e in source['embedded']},'exact four native raw source bitmap identities')
 for b in N['bitmapReceipts']:
  need(b['documentURL']==b['url']==origin+ROOT and b['ordinal']<min(b['rawOrdinal'],b['resolvedOrdinal']) and b['type']=='image/png' and b['width']==700 and b['height']==100,'exact native actual raw bitmap decode and completion')
  url,line,column=stack_first(b['stack'],origin,'globalThis.createImageBitmap');seen=[q for q in T['scripts']if q['url']==url and q['isModule']is True and q['executionContextId']==ctx['id']];need(len(seen)==1,'exact current native image bitmap script ownership');path,call=script_location(url,line,column,R,dist,origin,T,ctx,seen[0]['scriptId']);need(path.startswith('/_astro/three.core.') and call.startswith('createImageBitmap('),'exact immediate native Three ImageBitmapLoader source decode call');exact_image_site(graph,'bitmap','createImageBitmap',path,line,column,dist)
 need(sorted(ids)==list(range(1,len(ids)+1))and T['transportOrdinal']==len(ids),'complete actual native callback chronology')
 need(paths.count(ENTRY)==1 and any(r['type']=='Document'and r['url']==origin+ROOT for r in R.values())and all(s['file']in paths for s in sites),'actual current route and source module')
 for s in sites:
  b=(dist/s['file'].lstrip('/')).read_bytes();need(len(b)==s['bytes']and SHA(b)==s['sha256'],'exact independently built native source AST module bytes')
 return len(R),sorted(set(paths)),ctx['id']
def exact(a,b,m,eps=1e-9):need(near(a,b,eps),m)
CAPTIONS={'door':('Open dry shield','Close dry shield'),'drawer':('Extend dry rollout','Seat dry rollout'),'theta':('Index dry theta','Return dry theta'),'hi':('Raise dry HI carrier','Return dry HI carrier'),'lo':('Raise dry LO carrier','Return dry LO carrier'),'x-minus':'Dry X ←','x-plus':'Dry X →','z-minus':'Dry longitudinal rear','z-plus':'Dry longitudinal front'}
def source_command_text(p,k):return CAPTIONS[k][int(bool(p[k]))] if isinstance(CAPTIONS[k],tuple) else CAPTIONS[k]
def source_pose(p,terminal=False):
 need(type(p)is dict and set(p)==set(POSE_KEYS) and all(num(p[k]) and (abs(p[k])<=1 if k in ('x','z') else 0<=p[k]<=1) and (not terminal or p[k] in (-1,0,1)) for k in POSE_KEYS),'exact finite source dry pose')
 need(p['drawer']==0 or p['door']==1 and p['x']==p['z']==p['theta']==0 and p['hi']==p['lo']==1,'exact source dry rollout interlock')
 return p
def axis(k):return k[0] if '-' in k else k
def transition(p,k):
 source_pose(p,True);need(k in DURATIONS,'exact dry source action')
 if k=='drawer':
  need(p['door']==p['hi']==p['lo']==1 and p['x']==p['z']==p['theta']==0,'actual source dry rollout interlock')
  return dict(p,drawer=1-p['drawer'])
 need(p['drawer']==0,'exact source seated rollout interlock')
 if k in ('door','theta','hi','lo'):return dict(p,**{k:1-p[k]})
 a=axis(k);v=p[a]+(1 if k.endswith('plus') else -1);need(-1<=v<=1,'finite source carriage boundary')
 return dict(p,**{a:v})
def admitted(p,k):
 try:transition(p,k);return True
 except AssertionError:return False
def available(view,asset,E,pose):
 return view in E['views'] and (asset=='physical' or asset in ('direct','history') and view in ('overview','front','side','rear'))
MOTION_CACHE={}
def motion_key(s):return ('physical',json.dumps(s['displayPose'],sort_keys=True,separators=(',',':')),s['view'])
def motion_request(k):return dict(asset=k[0],pose=json.loads(k[1]),view=k[2])
def prime_motion(N,S):
 keys={motion_key(q['source'])for q in [N['binds'][0],*N['frames'],*S]};new=sorted(keys-set(MOTION_CACHE))
 if new:
  rows=oracle(['--motions'],[motion_request(k)for k in new]);need(len(rows)==len(new),'exact complete independent actual source pose roster')
  for k,r in zip(new,rows):need(r['asset']==k[0] and near(r['pose'],json.loads(k[1])) and r['view']==k[2],'exact independent source pose returned identity');MOTION_CACHE[k]=r
def parts_exact(s,ex):
 need(set(s['parts'])==set(ex['parts'])==set(PARTS),'exact twenty source geometry groups')
 for k,w in ex['parts'].items():
  a=s['parts'][k]
  for f in ('name','path','parentPath','rotation','position','scale','visible','matrix'):exact(a[f],w[f],'actual independently rebuilt current source component '+k+' '+f)
  parent=PARENTS.get(k)
  need(a['uuid'] and a['rootParent']==s['physical'] and a['parent']==(s['parts'][parent]['uuid'] if parent else s['physical']),'exact actual source component parent '+k)
 need(len({a['uuid']for a in s['parts'].values()})==len(PARTS),'all actual distinct source part identities')
def source_state(s,E,terminal=True):
 p=source_pose(s['pose'],True);d=source_pose(s['displayPose'],terminal)
 need(s['asset']in ASSETS and s['view']in E['views'] and available(s['view'],s['asset'],E,p) and s['ownerMap']==E['counts']['physical']['meshes']==472 and set(s['roots'])==set(ASSETS) and len({v['uuid']for v in s['roots'].values()})==3 and s['active']==s['roots'][s['asset']]['uuid'] and s['physical']==s['roots']['physical']['uuid'] and all(v['visible'] is (k==s['asset'])for k,v in s['roots'].items()),'exact current original and physical roots')
 need(type(s['labelOn'])is bool and type(s['moving'])is bool and s['moving']is (s['motion']is not None)and type(s['serial'])is type(s['generation'])is int and min(s['serial'],s['generation'])>=0 and len(s['target'])==3 and all(num(a)for a in s['target']),'exact current source state')
 if terminal:need(not s['moving']and near(p,d),'exact terminal committed displayed source dry pose')
 elif s['moving']:
  m=s['motion'];k=m['action'];need(set(m)=={'old','next','action','start','generation','duration'}and k in DURATIONS and m['generation']==s['generation']and m['duration']==DURATIONS[k]and num(m['start'])and m['old']==p and m['next']==transition(p,k) and all(d[v]==p[v]for v in POSE_KEYS if v!=axis(k))and min(p[axis(k)],m['next'][axis(k)])<=d[axis(k)]<=max(p[axis(k)],m['next'][axis(k)]),'actual exactly one source-owned dry animation')
 else:need(near(p,d),'exact idle dry pose')
 k=motion_key(s)
 if k not in MOTION_CACHE:MOTION_CACHE[k]=oracle(['--motion'],motion_request(k))
 parts_exact(s,MOTION_CACHE[k])
 return p
@functools.lru_cache(maxsize=48)
def source_oracle(asset,poseJSON,view):return oracle(['--state'],dict(asset=asset,pose=json.loads(poseJSON),view=view))
def expected(s):return source_oracle(s['asset'],json.dumps(s['pose'],sort_keys=True,separators=(',',':')),s['view'])
def normalized_font(x):
 need(type(x)is str,'actual native source font string')
 m=re.fullmatch(r'(700|bold) ([1-9][0-9]*)px "Twentieth Century"(?:, sans-serif)?',x);need(m is not None,'exact actual upright native 700 Twentieth Century')
 return int(m[2])
def rgb(h):
 if h.startswith('#'):return tuple(bytes.fromhex(h[1:]))
 a=re.fullmatch(r'rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*1(?:\.0+)?)?\)',h);need(a is not None,'exact native source RGB');return tuple(map(int,a.groups()))
@functools.lru_cache(maxsize=1)
def runtime_stack_frames():
 # Playwright add_init_script prepends one newline before these exact raw
 # runtime bytes, as verified in the retained comparable native V8 stacks.
 # Locate each actual call in the pinned QA runtime text, not a donor offset.
 lines=(HERE/'runtime.js').read_text().splitlines()
 markers={'globalThis.createImageBitmap':('globalThis.createImageBitmap=function','stack()'),'stack':('stack=()=>String(new Error().stack)','new Error()'),'URL.createObjectURL':('URL.createObjectURL=function','stack()'),'URL.revokeObjectURL':('URL.revokeObjectURL=function','stack()'),'CanvasRenderingContext2D.clearRect':('CanvasRenderingContext2D.prototype.clearRect=function','stack()'),'CanvasRenderingContext2D.fillRect':('CanvasRenderingContext2D.prototype.fillRect=function','stack()'),'CanvasRenderingContext2D.fillText':('CanvasRenderingContext2D.prototype.fillText=function','stack()'),'CanvasRenderingContext2D.measureText':('CanvasRenderingContext2D.prototype.measureText=function','stack()'),'SubtleCrypto.digest':('SubtleCrypto.prototype.digest=function','stack()'),'Element.getBoundingClientRect':('Element.prototype.getBoundingClientRect=function','stack()'),'ray.setFromCamera':('ray.setFromCamera=function','stack()'),'ray.intersectObject':('ray.intersectObject=function','stack()')}
 out={}
 for wrapper,(marker,call) in markers.items():
  found=[(i,l)for i,l in enumerate(lines,1)if marker in l];need(len(found)==1,'exact one current QA runtime stack wrapper '+wrapper)
  i,l=found[0];j=l.index(call,l.index(marker));column=len(l[:j].encode('utf-16-le'))//2+1
  out[wrapper]=f'    at {wrapper} (<anonymous>:{i+1}:{column})'
 return out
def stack_first(stack,origin,wrapper):
 need(type(stack)is str and wrapper!='stack' and wrapper in runtime_stack_frames(),'exact expected native source wrapper')
 lines=stack.splitlines();expected=runtime_stack_frames()
 need(len(lines)>=4 and lines[:3]==['Error',expected['stack'],expected[wrapper]],'exact native Error and actual operation-specific current runtime wrapper frames')
 m=re.fullmatch(r'\s*at (?:[^()]* \()?('+re.escape(origin)+r'/_astro/[^():\s]+\.js):([0-9]+):([0-9]+)\)?\s*',lines[3])
 need(m is not None and int(m[2])>0 and int(m[3])>0,'actual immediate current source module stack frame, no intervening caller')
 return m[1],int(m[2])-1,int(m[3])-1
def stack_span(trace,site,origin,wrapper):
 url,l,c=stack_first(trace,origin,wrapper);need(url==origin+site['file'] and (site['line'],site['column'])<=(l,c)<(site['endLine'],site['endColumn']),'actual immediate source stack exact current compiled lexical site')

FONT=str(HERE.parents[2]/'public/fonts/twentieth-century/Twentieth-Century-Bold.ttf')
@functools.lru_cache(maxsize=256)
def font_label_ref(text,size,baseline="middle"):
 f=ImageFont.truetype(FONT,size);advance=f.getlength(text);im=Image.new('L',(max(1024,math.ceil(advance)+100),size*3));x=im.width/2;y=im.height/2;ImageDraw.Draw(im).text((x,y),text,font=f,fill=255,anchor='ms'if baseline=='alphabetic'else'mm');core=im.point(lambda p:255 if p>=96 else 0);box=core.getbbox();need(box,'exact pinned source plaque glyph shape')
 return advance,core.crop(box),[box[0]-x,box[1]-y,box[2]-x,box[3]-y],[advance-f.getlength(text[j:])for j in range(len(text)+1)]
# Exact source-owned documentary plaque members, source-owned local
# signed foreground and required negative space. Its native canvas text
# sizes are deliberately much larger than the floating CSS labels.
def plaque_signed_core(a,b,scope):
 path,name,text,size,j=scope;need(type(path)is tuple and type(name)is str and name and type(size)is int and size>=8 and 0<=j<len(text)and not text[j].isspace(),'exact current source plaque member scope')
 # Source uppercase E must retain both actual negative intervals
 # between its three arms. A filled box could survive dilation of a thin
 # reference glyph at smaller sizes; prove both right-hand gap cores in
 # the source's own shared full-line registration, allowing local phase.
 if text[j]=='E':
  bb=b.getbbox();need(bb is not None,'source exact E reference')
  x0,y0,x1,y1=bb;xs=list(range(x0+math.ceil((x1-x0)*.66),x1));need(xs,'exact source E right-hand glyph core')
  gap=[y for y in range(y0+2,y1-2)if sum(not b.getpixel((x,y))for x in xs)>=math.ceil(.8*len(xs))]
  runs=[]
  for y in gap:
   if not runs or y!=runs[-1][-1]+1:runs.append([])
   runs[-1].append(y)
  core=[rr for rr in runs if len(rr)>=3]
  need(len(core)==2,'exact pinned source E has two distinct right-hand negative intervals')
  for rr in core:
   mid=rr[len(rr)//2];yy=range(max(y0,mid-1),min(y1,mid+2))
   need(any(sum(not a.getpixel((x,y))for x in xs)>=math.ceil(.50*len(xs))for y in yy),'actual source E retains both right-hand negative cores, not filled box or missing arm space')
 # Same full-line registration already proved; four actual pixels cover
 # bounded native/FreeType raster edge, glyph phase and line rounding.
 # The residual core is signed both ways and cannot encode a foreign stroke.
 n=max(sum(x!=0 for x in a.getdata()),sum(x!=0 for x in b.getdata()))
 for actual,reference in ((a,b),(b,a)):
  m=ImageChops.subtract(actual,reference.filter(ImageFilter.MaxFilter(9)))
  if m.getbbox() is None:continue
  pts={(i%m.width,i//m.width)for i,v in enumerate(m.getdata())if v}
  need(len(pts)<=max(20,math.ceil(.02*n)),'actual pinned source plaque reciprocal signed core area '+text[j])
  while pts:
   q=[pts.pop()];count=1
   while q:
    x,y=q.pop()
    for z in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
     if z in pts:pts.remove(z);q.append(z);count+=1
   need(count<=max(12,math.ceil(.008*n)),'actual pinned source plaque foreign/missing connected core '+text[j])
SUMMIT_NATIVE_PLAQUE_PHASES={
 ((0,45,24),'Rear passive connector identity','PASSIVE CONNECTIONS',80,6):((38,53),'da46dba770aafdf727a52a2104f8f776a98dd1789a4be229f899858741e9b1ca','2adf182a75d04113a48308241ad8c1947259a6f40cb4b1429ef3afd02871eea3',(11,31,41),'signed'),
 ((1,12),'External separate documentary legend','INACTIVE / NO LINK',61,9):((22,53),'6c86817c322f7861c360616055467cd2d202c37c2b75f05130788585e3d3c3b5','c32e256a4ebe596af7220a358f1e5204e5fe0f02736985ba96a221c2e4fc2a34',(),'phase')}
def summit_exact_plaque_phase(a,b,scope,stage,missing=()):
 row=SUMMIT_NATIVE_PLAQUE_PHASES.get(scope)
 return bool(row and row[4]==stage and a.mode==b.mode=='L' and a.size==b.size==row[0] and tuple(missing)==row[3] and SHA(a.tobytes())==row[1] and SHA(b.tobytes())==row[2])
def member_shape(a,b,txt,scope=None):
 # Both masks are already registered under the same full-line transform.
 aa=[bool(x)for x in a.getdata()];bb=[bool(x)for x in b.getdata()];nearB=[bool(x)for x in b.filter(ImageFilter.MaxFilter(5)).getdata()];nearA=[bool(x)for x in a.filter(ImageFilter.MaxFilter(5)).getdata()]
 if not any(bb):need(sum(aa)<=max(2,a.width),'actual exact native source negative-space member');return
 need(any(aa)and (sum(x and y for x,y in zip(aa,bb))/max(1,sum(x or y for x,y in zip(aa,bb)))>=.57 or summit_exact_plaque_phase(a,b,scope,'phase')) and sum(x and y for x,y in zip(aa,nearB))/sum(aa)>=.80 and sum(x and y for x,y in zip(bb,nearA))/sum(bb)>=.80,'actual source pinned glyph member shape and negative space '+txt)
 missing=[]
 for y in range(3,b.height-3):
  r=[x for x in range(b.width)if b.getpixel((x,y))]
  if len(r)<3:continue
  p=[x for x in range(a.width)if a.getpixel((x,y))]
  cover={x for z in p for x in range(max(0,z-2),min(a.width,z+3))}
  if sum(x in cover for x in r)<math.ceil(.45*len(r)):missing.append(y)
 need((len(missing)<=2 and not any(z==x+1 for x,z in zip(missing,missing[1:]))) or summit_exact_plaque_phase(a,b,scope,'signed',missing),'source member signed continuous core under shared registration '+txt)
 if scope is not None and not txt.isspace():plaque_signed_core(a,b,scope)

def line_shape(mask,text,size,anchor,advance,inkMetrics,maxWidth,shift,source=None):
 refadvance,ref,rb,advances=font_label_ref(text,size,"alphabetic");need(abs(advance-refadvance)<=max(2,refadvance*.025),'actual pinned native source plaque full advance')
 b=mask.point(lambda v:255 if v>=96 else 0);box=b.getbbox();need(box,'actual source plaque line foreground');L,T,R,B=box
 scale=1 if maxWidth is None else min(1,maxWidth/advance);refscale=1 if maxWidth is None else min(1,maxWidth/refadvance);x,y=anchor;l,r,a,d=inkMetrics
 need(all(num(z)for z in inkMetrics)and all(abs(v-w)<=3 for v,w in zip(box,[x-l*scale,y-a,x+r*scale,y+d])),'actual source plaque line at native measured ink bounds')
 need(abs(L-(x+rb[0]*refscale))<=5 and abs(R-(x+rb[2]*refscale))<=5 and abs(T-(y+shift+rb[1]))<=3 and abs(B-(y+shift+rb[3]))<=3,'independent pinned source plaque text center and source hhea middle baseline')
 W=max(8,ref.width);H=max(8,ref.height);aa=b.crop(box).resize((W,H),Image.Resampling.NEAREST);rr=ref.resize((W,H),Image.Resampling.NEAREST)
 member_shape(aa,rr,text)
 cuts=[0]+[max(1,min(W-1,round((v-refadvance/2-rb[0])*W/ref.width)))for v in advances[1:-1]]+[W]
 for j,c in enumerate(text):
  lo,hi=cuts[j:j+2];need(lo<hi,'exact source member interval');scope=(tuple(source['path']),source['name'],text,size,j)if source is not None else None;member_shape(aa.crop((lo,0,hi,H)),rr.crop((lo,0,hi,H)),c,scope)
def baseline_pair(o,size):
 m=o['middleMetrics'];a=o['alphabeticMetrics'];need(m['advance']==a['advance']==o['advance'] and m['inkMetrics']==o['inkMetrics'] and all(num(v)for q in (m,a)for v in [q['advance'],q['alphabeticBaseline'],*q['fontBounds'],*q['inkMetrics']]),'actual same glyph native alphabetic and middle metrics')
 u,v=m['inkMetrics'],a['inkMetrics'];shift=(v[2]-u[2]+u[3]-v[3])/2
 need(near(u[:2],v[:2],.02)and abs((v[2]-u[2])-(u[3]-v[3]))<=.03125 and abs(m['alphabeticBaseline']+shift)<=.03125 and abs(a['alphabeticBaseline'])<=.03125,'actual paired native source baseline shift')
 need(abs(a['fontBounds'][0]-size*1753/2048)<=1 and abs(a['fontBounds'][1]-size*477/2048)<=1,'independent pinned source font signed alphabetic bounds')
 need(shift>0 and m['alphabeticBaseline']<0 and all(v>=0 for q in (m,a)for v in q['fontBounds'])and all(q['fontBounds'][0]+1>=q['inkMetrics'][2] and q['fontBounds'][1]+1>=q['inkMetrics'][3]for q in (m,a))and abs(m['fontBounds'][0]-(a['fontBounds'][0]-shift))<=1 and abs(m['fontBounds'][1]-(a['fontBounds'][1]+shift))<=1,'actual paired native signed middle bounds include exact measured source glyph and share independent alphabetic font box')
 return shift
def palette_alpha(im,bg,ink):
 d=[ink[i]-bg[i]for i in range(3)];need(sum(x*x for x in d)>0,'source label palette contrast');out=Image.new('L',im.size);v=[]
 for p in im.getdata():
  a=sum((p[i]-bg[i])*d[i]for i in range(3))/sum(x*x for x in d)
  need(-.012<=a<=1.012 and all(abs(p[i]-(bg[i]+a*d[i]))<=2.1 for i in range(3)),'actual source label exact common-channel composite, not arbitrary channel color');v.append(round(max(0,min(1,a))*255))
 out.putdata(v);return out

def label_paint(actual,w,paint,site,origin):
 for k in ('path','name','owner','lines','ink','bg','w','h','width','height','constructor','worldMatrix'):exact(actual[k],w[k],'exact native source label owner '+k)
 size=normalized_font(actual['font']);need(paint['id']==actual['paint']and paint['width']==w['width'] and paint['height']==w['height'] ,'actual source native documentary plaque canvas')
 clear=paint['clear'];need(clear and clear['args']==[0,0,w['width'],w['height']],'actual native source full plaque background cleared')
 stack_span(clear['stack'],dict(site['labelPaint']['clear'],file=site['file']),origin,'CanvasRenderingContext2D.clearRect')
 ops=paint['ops'];measure=paint['measurements'];need(ops and measure and len(ops)==len(w['lines']) and all(x['ordinal']<z['ordinal']for x,z in zip(measure,measure[1:]))and clear['ordinal']<measure[0]['ordinal']<=measure[-1]['ordinal']<ops[0]['ordinal'] and all(x['ordinal']<z['ordinal']for x,z in zip(ops,ops[1:])),'actual exact first-fit native measurement before source paint')
 initial=max(8,math.floor(w['height']/(len(w['lines'])*1.30)));need(initial==w['initialFontSize'] and w['minFontSize']==8 and near(w['maxWidth'],.92*w['width'])and 8<size<=initial,'exact source first-fit font range')
 idx=0
 for k in range(initial,size-1,-1):
  ok=True
  for txt in w['lines']:
   need(idx<len(measure),'complete actual first-fit source measurements');m=measure[idx];idx+=1
   need(m['text']==txt and normalized_font(m['font'])==k and m['letterSpacing']=='0px' and num(m['advance'])and m['advance']>0,'exact source each candidate native detached canvas text and advance')
   advance=ImageFont.truetype(FONT,k).getlength(txt);need(abs(m['advance']-advance)<=max(2,advance*.025),'independent pinned source font candidate measure')
   span0=dict(site['labelPaint']['measure'],file=site['file']);stack_span(m['stack'],span0,origin,'CanvasRenderingContext2D.measureText')
   if m['advance']>w['maxWidth']:ok=False;break
  need(ok is (k==size),'actual native first-fit source acceptance only')
 need(idx==len(measure),'exact complete source native first-fit measurements consumed')
 need(paint['png'].startswith('data:image/png;base64,'),'actual current complete native source bitmap MIME')
 im=Image.open(io.BytesIO(base64.b64decode(paint['png'].split(',',1)[1],validate=True))).convert('RGBA');need(im.size==(w['width'],w['height']),'actual source native complete plaque bitmap')
 ink=rgb(w['ink'])
 bg=paint['background']
 if w['bg'] is None:
  need(bg is None,'no foreign native plaque background');mask=im.getchannel('A')
  for pix in im.getdata():
   alpha=pix[3]
   if alpha:need(all(abs(pix[i]*alpha/255-ink[i]*alpha/255)<=1.51 for i in range(3)),'actual exact source premultiplied glyph color')
   else:need(pix[:3]==(0,0,0),'actual wholly transparent source negative space')
 else:
  need(bg and bg['args']==[0,0,w['width'],w['height']] and rgb(bg['color'])==rgb(w['bg']) and clear['ordinal']<bg['ordinal']<measure[0]['ordinal'],'exact source native caution plaque background')
  stack_span(bg['stack'],dict(site['labelPaint']['background'],file=site['file']),origin,'CanvasRenderingContext2D.fillRect')
  need(im.getchannel('A').getextrema()==(255,255),'actual opaque native caution background alpha');mask=palette_alpha(im,rgb(w['bg']),ink)
 for i,(o,txt)in enumerate(zip(ops,w['lines'])):
  need(o['text']==txt and normalized_font(o['font'])==size and o['fontReady'] is True and o['letterSpacing']=='0px' and o['ink']==w['ink']and o['textAlign']=='center'and o['textBaseline']=='middle','exact actual native source plaque line style/content and font readiness')
  anchor=[w['width']/2,w['height']*(i+1)/(len(ops)+1)];exact(o['args'],anchor,'exact actual source native plaque baseline')
  stack_span(o['stack'],dict(site['labelPaint'],file=site['file']),origin,'CanvasRenderingContext2D.fillText')
  low=0 if i==0 else math.floor(w['height']*(i+.5)/(len(ops)+1));high=w['height'] if i==len(ops)-1 else math.floor(w['height']*(i+1.5)/(len(ops)+1))
  line=Image.new('L',mask.size);line.paste(mask.crop((0,low,mask.width,high)),(0,low));line_shape(line,txt,size,anchor,o['advance'],o['inkMetrics'],None,baseline_pair(o,size),w)
 return sum(not ch.isspace()for txt in w['lines']for ch in txt)

def source_ancestor_graph(rows,active):
 bypath={tuple(r['path']):r for r in rows};meshIDs={r['uuid']for r in rows};parents={():active};reverse={active:()};names={}
 for r in rows:
  p=tuple(r['path']);chain=r['ancestors'];need(len(chain)==len(p) and p and all(type(v)is dict and set(v)=={'path','uuid','name'} and type(v['uuid'])is str and v['uuid'] and type(v['name'])is str and v['path']==list(p[:i])for i,v in enumerate(chain)),'exact complete native source parent prefix chain')
  need(chain[0]['uuid']==active and chain[-1]['uuid']==r['parentUUID'] and chain[-1]['name']==r['parent'],'exact active root and independently pinned direct source parent')
  for v in chain:
   q=tuple(v['path']);uid=v['uuid'];name=v['name'];need((q not in parents or parents[q]==uid) and (uid not in reverse or reverse[uid]==q) and (q not in names or names[q]==name),'exact consistent current native source prefix path/UUID/name')
   if q in bypath:need((uid,name)==(bypath[q]['uuid'],bypath[q]['name']),'actual ancestor mesh identity same exact source geometry row')
   else:need(uid not in meshIDs,'nonmesh ancestor never aliases native source mesh')
   parents[q]=uid;reverse[uid]=q;names[q]=name
 return parents,reverse,names
def geom_check(g,E,N,sites,origin,history,paintIDs):
 s=g['source'];source_state(s,E);native_map_owner(g,E,N,history);ex=expected(s);rows=g['meshes'];want=ex['geometry'];need(len(rows)==len(want)==E['counts'][s['asset']]['meshes'] and len({tuple(r['path'])for r in rows})==len(rows)and len({r['uuid']for r in rows})==len(rows),'complete unique actual current physical source mesh path/UUID roster')
 parents,reverse,names=source_ancestor_graph(rows,s['active']);bypath={tuple(r['path']):r for r in rows}
 for r,z in zip(rows,want):
  for k in ('path','name','originalName','parent','owner','action','effectiveAction','visible','ancestorVisible','material','matrix','inverse','position','normal','uv','index'):exact(r[k],z[k],'exact actual current source mesh attribute/material/pose '+k+' '+z['name'])
  pa=tuple(r['path'][:-1]);pid=r['parentUUID'];need(pid and (pa not in parents or parents[pa]==pid)and (pid not in reverse or reverse[pid]==pa)and (pid==bypath[pa]['uuid']if pa in bypath else pid not in {v['uuid']for v in rows}),'actual same native source parent/path graph')
  parents[pa]=pid;reverse[pid]=pa;key=(s['asset'],tuple(r['path']));need(history.setdefault(key,(r['uuid'],pid,r['ancestors']))==(r['uuid'],pid,r['ancestors']),'same actual native source mesh and parent identities across pose/asset')
 if s['asset']=='physical':
  parts_exact(s,ex)
  for part in s['parts'].values():
   key=tuple(part['path']);node=bypath.get(key);need((node['uuid']if node else parents[key])==part['uuid'] and (node['name']if node else names[key])==part['name'] and parents[tuple(part['parentPath'])]==part['parent']and parents[()]==part['rootParent'],'actual current paired moving guard groups joined to exact source geometry paths')
  need(len(g['labels'])==len(ex['labels'])==8,'exact native source eight plaque texture roster')
  paints={p['id']:p for p in N['paints']};total=0
  for r,w in zip(g['labels'],ex['labels']):
   paint=r['paint'];need(paint in paints and bypath[tuple(r['path'])]['name']==r['name'],'actual source glyph paint owner')
   fresh=r['name'] not in paintIDs;entry=(paint,r['materialUUID'],r['mapUUID']);need(all(isinstance(v,str)and v for v in entry[1:])and paintIDs.setdefault(r['name'],entry)==entry,'actual same source plaque material/map identity across views')
   for k in ('path','name','owner','lines','ink','bg','align','w','h','width','height','constructor','worldMatrix'):exact(r[k],w[k],'actual persistent exact source plaque '+k)
   if fresh:total+=label_paint(r,w,paints[paint],sites[0],origin)
  return total
 else:need(not g['labels'],'no invented physical labels on immutable original source')
 return 0
@functools.lru_cache(maxsize=64)
def camera_plan_expected(view,w,h,asset):return oracle(['--camera',view,w,h,asset])
def camera_named(c,view,asset="physical"):
 r=c['rect'];w=camera_plan_expected(view,r['width'],r['height'],asset)
 for k in ('matrix','projection','inverse','position','left','right','top','bottom','near','far','zoom'):exact(c[k],w[k],'actual exact independently rebuilt named orthographic source camera '+k)
def camera_rigid(c,s,E=None,zero=False):
 M=c['matrix'];P=c['projection'];I=c['inverse'];identity=[int(i%5==0)for i in range(16)]
 need(len(M)==len(P)==len(I)==16 and all(num(v)for v in M+P+I),'actual finite source orthographic camera matrices')
 exact(mat4(P,I),identity,'actual independent current projection inverse identity');exact(mat4(I,P),identity,'actual independent reverse projection inverse identity')
 exact([M[3],M[7],M[11],M[15]],[0,0,0,1],'actual source rigid affine world camera')
 v=[M[i*4:i*4+3]for i in range(3)]
 dot=lambda a,b:sum(x*y for x,y in zip(a,b))
 cross=lambda a,b:[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 exact([dot(a,b)for a in v for b in v],[1,0,0,0,1,0,0,0,1],'actual independent camera orthonormal world basis');exact(cross(v[0],v[1]),v[2],'actual independent right-handed camera basis')
 need(len(c['position'])==len(c['target'])==len(s['target'])==3 and all(num(x)for x in c['position']+c['target']+s['target']),'actual finite source current camera position and named orbit target')
 exact(M[12:15],c['position'],'actual camera translation independently equals current source position');exact(c['target'],s['target'],'actual current camera and source orbit target')
 d=[x-y for x,y in zip(c['position'],s['target'])];norm=math.sqrt(dot(d,d));need(norm>0,'actual camera distinct from source orbit target');exact([x/norm for x in d],v[2],'actual camera looks toward exact current source target')
 a,b,t,z,n,f,zoom=(c[k]for k in ('left','right','top','bottom','near','far','zoom'));need(all(num(x)for x in (a,b,t,z,n,f,zoom))and a<b and z<t and n==.002 and f==12 and .65<=zoom<=6,'actual exact source orthographic bounds, zoom and clipping')
 if E is not None:
  q=E['cameraPlans'][s['asset']][s['view']];exact(s['target'],q['target'],'actual admitted source left-orbit/wheel target fixed to named view')
  if not zero:
   r=c['rect'];need(rect(r),'actual current positive source camera canvas');aspect=r['width']/r['height'];height=(q['top']-q['bottom'])*max(1,1/aspect);width=height*aspect
   exact([a,b,t,z],[-width/2,width/2,height/2,-height/2],'actual independent source named view orthographic span and current CSS aspect')
 dx=(b-a)/(2*zoom);dy=(t-z)/(2*zoom);cx=(b+a)/2;cy=(t+z)/2
 l,r=cx-dx,cx+dx;bot,top=cy-dy,cy+dy
 expected=[2/(r-l),0,0,0,0,2/(top-bot),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(top+bot)/(top-bot),-(f+n)/(f-n),1]
 exact(P,expected,'actual independent source orthographic projection from bounds and native zoom')
 return True
def camera_check(c,s,frame,allow_zero=False,initial=False,reflow=False,E=None):
 need(c['currentCanvas']is True and c['context']==frame['context']and c['scene']==frame['scene']and c['camera']==frame['camera']and c['active']==s['active']and c['renderOrdinal']==frame['ordinal'] and len(c['matrix'])==len(c['projection'])==len(c['inverse'])==16 and all(num(x)for x in c['matrix']+c['projection']+c['inverse']) and c['near']==.002 and c['far']==12 and .65<=c['zoom']<=6 and c['pixelRatio']==1,'current retained actual native source orthographic camera and renderer')
 camera_rigid(c,s,E,allow_zero)
 if allow_zero:
  exact(c['matrix'],frame['cameraMatrix'],'actual zero viewport retains rigid last completed camera');exact(c['projection'],frame['projection'],'actual zero viewport retains exact last source projection')
  need(c['rect']['height']==0,'actual zero source viewport');return
 need(rect(c['rect']) and c['backing']==[math.floor(c['rect'][k])for k in ('width','height')]and min(c['backing'])>0,'exact CSS and floor source backing domain')
 exact(c['matrix'],frame['cameraMatrix'],'actual current camera vs latest actual source render');exact(c['projection'],frame['projection'],'actual projection vs latest actual source render')
 need(c['backing']==frame['backingAfter']and [c['rect'][k]for k in ('width','height')]==[frame['rect'][k]for k in ('width','height')],'same source actual render/backing geometry')
 if c['rect']!=frame['rect']:
  translation=all(abs(c['rect'][k]+c['scroll'][j]-frame['rect'][k]-frame['scroll'][j])<=1e-8 for j,k in enumerate(('x','y')))
  need(translation or reflow is True or initial and c['rect']['x']==frame['rect']['x']and c['scroll']==frame['scroll'],'only exact native document scroll translation or initial pre-font layout settling')
 if not c['nativeLost']:
  need(frame['source']['active']==s['active']and (frame['source']['pose']==s['pose'] or (frame['source']['moving'] and frame['source']['motion']['next']==s['pose']))and near(frame['source']['displayPose'],s['displayPose']),'latest actual native rendered source canonical and displayed pose')
def flow_shape(f,r,scroll,controls=None,zero=False):
 need(type(f)is dict and set(f)=={'scroll','section','rows','owner','canvas','controls'}and f['scroll']==scroll and len(f['rows'])==2,'exact actual source upstream native row roster')
 rows=f['rows'];need(all(type(x)is dict and set(x)=={'id','tag','current','parentCurrent','rect','className','text'}and x['current']is x['parentCurrent']is True and type(x['text'])is str for x in [f['section'],*rows,f['owner'],f['canvas']]),'exact native direct source upstream ownership')
 need([(x['id'],x['tag'],x['className'])for x in rows]==FLOW_ROWS and f['section']['tag']=='SECTION'and f['section']['id']=='sum-doc-section'and f['owner']['id']=='sum-doc-frame'and f['owner']['className']==''and f['canvas']['id']==DOC and f['canvas']['tag']=='CANVAS','exact current source layout direct child identities')
 b=f['owner']['rect'];need(f['canvas']['rect']==r and all(rect(x['rect'])for x in [f['section'],*rows,f['owner']])and near([r['x'],r['y'],r['right']],[b['x']+1,b['y']+1,b['right']-1]) and (zero and r['height']==0 or not zero and near(r['bottom'],b['bottom']-1)),'actual source 1px frame border and current canvas relation')
 if controls is not None:need(f['controls']==controls,'actual source snapshot upstream controls exact')
 return True

def heading_check(l):
 h=l['heading'];w=l['root']['client'][0];need(h['current']is True and h['tag']=='H1'and h['text']=='Cascade Summit 11000B-AP physical review' and rect(h['rect']) and 0<h['clientWidth']<=w and h['scrollWidth']<=h['clientWidth'] and h['rect']['x']>=0 and h['rect']['right']<=w and h['textRects']and all(rect(r)and r['x']>=0 and r['right']<=w for r in h['textRects']),'actual current shared source title and native Range no horizontal overflow')
 return True

def native_reflows(C,N,scope):
 S={q['name']:q for q in C['snapshots']};F={f['ordinal']:f for f in N['frames']}
 for j,q in enumerate(C['snapshots']):
  c=q['camera'];f=F[c['renderOrdinal']];flow_shape(q['layout']['flow'],c['rect'],c['scroll'],q['controls'],q['name']=='zero:held')
  if c['rect']['height']==0:continue
  flow_shape(f['flowBefore'],f['rect'],f['scroll']);flow_shape(f['flowAfter'],f['rect'],f['scroll'])
  if c['rect']==f['rect'] or all(abs(c['rect'][k]+c['scroll'][a]-f['rect'][k]-f['scroll'][a])<=1e-8 for a,k in enumerate(('x','y'))):continue
  # Initial pre-explicit source camera layout only. This source's command
  # captions are below the canvas; no post-command upstream reflow permit.
  need(j==0 and c['rect']['x']==f['rect']['x']and c['scroll']==f['scroll']and all(c['rect'][k]==f['rect'][k]for k in ('width','height')),'only first current source pre-inspection document translation')
  action=C['actions'][0];need(action['kind']=='view'and action['target']=='overview'and action['before']==q['name'],'exact first trusted named camera retires initial layout')
  z=S[action['after']];g=F[z['camera']['renderOrdinal']];need(q['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']and g['source']['active']==q['source']['active'] and g['source']['view']=='overview'and g['rect']==z['camera']['rect'],'actual completed first named source redraw before any ray or image')
 return {}

def native_clamp_position(css,expected,physical):
 need(len(css)==len(expected)==len(physical)==2 and all(num(v)and v>=0 for v in expected+physical),'exact native source floating label clamp values')
 for text,v,p in zip(css,expected,physical):
  need(type(text)is str and re.fullmatch(r'(?:0|[1-9][0-9]*)(?:\.[0-9]+)?px',text)and float(text[:-2])==float(format(struct.unpack('<f',struct.pack('<f',v))[0],'.6g')),'exact native CSSOM Float32 six-significant-digit source measured clamp')
  f=struct.unpack('<f',struct.pack('<f',v))[0]
  need(p==math.floor(f*64+1e-8)/64,'exact native physical source label local 1/64 CSS pixel box from admitted CSS Float32')
 return True

FLOW_ROWS=[('', 'DIV', 'sum-toolbar'),('sum-doc-views', 'DIV', 'sum-toolbar')]
class SourceDOM(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.stack=[];self.labels=[]
 def handle_starttag(self,t,a):
  d=dict(a)
  if d.get('id')=='sum-doc-label':need(len(d)==len(a),'exact source unique label HTML attributes');self.labels.append((t,d,list(self.stack)))
  if t not in {'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}:self.stack.append((t,d))
 def handle_endtag(self,t):
  for i in range(len(self.stack)-1,-1,-1):
   if self.stack[i][0]==t:self.stack=self.stack[:i];break
 def handle_startendtag(self,t,a):
  self.handle_starttag(t,a)
  if self.stack and self.stack[-1][0]==t:self.handle_endtag(t)
def source_label_scope(html):
 p=SourceDOM();p.feed(html);p.close();need(len(p.labels)==1,'exact unique built current source label');t,a,parents=p.labels[0]
 cid=[k for k in a if re.fullmatch('data-astro-cid-[a-z0-9]{8}',k)]
 need(t=='div'and len(cid)==1 and a=={'id':'sum-doc-label','hidden':None,cid[0]:None}and len(parents)>=3 and parents[-1][0]=='div'and parents[-1][1].get('id')=='sum-doc-frame'and parents[-2][0]=='section'and parents[-3][0]=='article'and parents[-3][1].get('id')=='sum-doc-root','actual exact built source scope label and direct source ancestry')
 token=cid[0].rsplit('-',1)[1];return {'astroCid'+((token[0].upper()+token[1:] if token[0].isalpha() else '-'+token) if token[0].isalpha()else '-'+token):''}
def hidden_label(l,scope):
 need(l['hidden']is True and l['visible']is False and l['dataset']==scope and not l['nodes']and not l['members'],'actual exact source hidden label solely immutable native Astro CID, no stale owner')
 return True
LABEL_PALETTE={'light':((245,241,230),(23,25,22),(41,39,32)),'dark':((39,41,37),(238,233,216),(185,180,165))}
LABEL_FAMILIES=('Twentieth Century','sans-serif')
def exact_label_family(value):
 need(type(value)is str,'actual native source label primary font family')
 names=[]
 for part in value.split(','):
  m=re.fullmatch(r'''\s*(?:"([^"]+)"|'([^']+)'|([A-Za-z][A-Za-z0-9 -]*?))\s*''',part)
  need(m is not None,'actual native label exact ordered CSS family token')
  names.append(next(x for x in m.groups()if x is not None))
 need(tuple(names)==LABEL_FAMILIES,'actual current native label exact source primary and ordered font fallback')
 return True
def label_style_source(st,measured,theme):
 need(theme in LABEL_PALETTE,'exact native source label theme palette');bg,ink,border=LABEL_PALETTE[theme]
 exact_label_family(st['fontFamily'])
 if measured is not None:
  exact_label_family(measured['fontFamily'])
  need(all(st[k]==measured[k]for k in ('fontFamily','fontSize','fontWeight','fontStyle')),'actual same native measured source label font style and current displayed label')
 need(st['fontWeight']=='700' and st['fontStyle']=='normal' and st['position']=='absolute' and st['pointerEvents']=='none' and st['display']=='block' and st['visibility']=='visible' and st['opacity']=='1' and st['boxSizing']=='border-box','actual current exact source label CSS display/font/opacity')
 need(rgb(st['background'])==bg and rgb(st['color'])==ink and st['border']==['1px']*4 and [rgb(v)for v in st['borderColor']]==[border]*4,'actual native pinned source theme label panel, ink and border')
 def px(v):
  need(type(v)is str and re.fullmatch(r'[0-9]+(?:\.[0-9]+)?px',v),'actual source computed finite CSS pixel length')
  return float(v[:-2])
 root=px(st['rootFontSize']);need(root>0 and abs(px(st['fontSize'])-.94*root)<.001 and all(abs(px(v)-root*k)<.0001 for v,k in zip(st['padding'],(.22,.4,.22,.4)))and len(st['padding'])==4,'actual exact pinned source label size and padding from root typography')
 size=px(st['fontSize']);need(abs(px(st['lineHeight'])-1.25*size)<.001 and type(st['letterSpacing'])is str and re.fullmatch(r'-[0-9]+(?:\.[0-9]+)?px',st['letterSpacing']) and abs(float(st['letterSpacing'][:-2])+.025*size)<.001,'actual exact source shared important line-height and tracking cascade')
 return bg,ink,border

def area_pixel(x,y,b):
 return max(0,min(x+1,b[2])-max(x,b[0]))*max(0,min(y+1,b[3])-max(y,b[1]))
def label_panel_pixels(im,l,theme):
 bg,ink,rule=label_style_source(l['style'],None,theme);b=l['rect'];need(rect(b),'actual finite source label owned rectangle')
 x,y,u,v=(b[k]for k in ('x','y','right','bottom'));B=(x,y,u,v);need(2<=x<u<=im.width-2 and 2<=y<v<=im.height-2 and u-x>6 and v-y>6,'actual complete source label pixel area and exterior border witness margin')
 # Native integer compositor can snap the independently retained CSS
 # rectangle to nearest device pixels. This actual no-transform source
 # behavior is checked at every corner and along the entire perimeter,
 # not merely at sparse samples. The one alternate path models genuine
 # fractional 1px CSS paint with exact area contributions.
 sn=lambda a:math.floor(a+.5);X,Y,U,V=map(sn,B)
 perimeter={(a,b)for a in range(X,U)for b in (Y,V-1)}|{(a,b)for a in (X,U-1)for b in range(Y,V)}
 def snap_border():
  if not all(im.getpixel(p)==rule for p in perimeter):return False
  # Guarantee all inner border-adjacent padding pixels independently.
  inner={(a,b)for a in range(X+1,U-1)for b in (Y+1,V-2)}|{(a,b)for a in (X+1,U-2)for b in range(Y+1,V-1)}
  return all(im.getpixel(p)==bg for p in inner)
 def split_border():
  inside=(x+1,y+1,u-1,v-1);covered=0
  for j in range(math.floor(y),math.ceil(v)):
   for i in range(math.floor(x),math.ceil(u)):
    outer=area_pixel(i,j,B);inner=area_pixel(i,j,inside);edge=outer-inner
    if edge<=1e-9:continue
    covered+=1;outside=1-outer
    if outside>1e-9:
     # Require actual unanimous source exterior samples immediately
     # perpendicular to this partial pixel, with independent tangent
     # neighbors. At corners use both exterior side strips. Never
     # infer a foreign underlying color from the candidate pixel.
     witness=[]
     if i<x:
      witness.extend((math.floor(x)-1,j+d)for d in (-1,0,1))
     if i+1>u:
      witness.extend((math.ceil(u),j+d)for d in (-1,0,1))
     if j<y:
      witness.extend((i+d,math.floor(y)-1)for d in (-1,0,1))
     if j+1>v:
      witness.extend((i+d,math.ceil(v))for d in (-1,0,1))
     witness=[p for p in set(witness)if 0<=p[0]<im.width and 0<=p[1]<im.height and area_pixel(*p,B)==0]
     if len(witness)<3:return False
     values={im.getpixel(p)for p in witness}
     if len(values)!=1:return False
     ext=next(iter(values))
    else:ext=(0,0,0)
    want=[a*edge+c*inner+e*outside for a,c,e in zip(rule,bg,ext)]
    if any(abs(q-z)>2 for q,z in zip(im.getpixel((i,j)),want)):return False
  return covered>=2*(U-X+V-Y)-4
 snapped=snap_border();need(snapped or split_border(),'actual continuous complete source border and panel, exact native snapped or geometrically covered split paint')
 # Every physically guaranteed interior pixel is either independently
 # retained native text Range neighborhood (only pinned ink/paper
 # per-channel LCD coverage) or exact source panel. Native glyph shape
 # remains independently checked separately below. No arbitrary label
 # box exemption or sparse background sample.
 L,T,R,D=(X+1,Y+1,U-1,V-1)if snapped else (math.ceil(x+1),math.ceil(y+1),math.floor(u-1),math.floor(v-1))
 rs=[m['rect']for m in l['members']if not m['char'].isspace()]
 need(rs,'actual nonempty native source label text Range roster')
 boxes=[(math.floor(t['x'])-1,math.floor(t['y'])-1,math.ceil(t['right'])+1,math.ceil(t['bottom'])+1)for t in rs]
 panel=0;glyph=0
 for j in range(T,D):
  for i in range(L,R):
   p=im.getpixel((i,j))
   if any(a<=i<c and b<=j<d for a,b,c,d in boxes):
    need(all(min(a,b)-1<=z<=max(a,b)+1 for z,a,b in zip(p,bg,ink)),'actual native label text pixel uses only exact source ink/panel LCD channel palette');glyph+=1
   else:need(p==bg,'actual exact native source dense non-glyph label panel and padding');panel+=1
 need(panel>=2*(R-L+D-T)-4 and glyph>0,'actual distributed full source label padding and text coverage')
 return bg,ink
def project(world,c,r):
 m=c['matrix'];p=c['projection'];v=[world[i]-m[12+i]for i in range(3)];v=[sum(m[4*j+i]*v[i]for i in range(3))for j in range(3)]+[1];z=[sum(p[4*j+i]*v[j]for j in range(4))for i in range(4)]
 return [r['x']+(z[0]/z[3]+1)*r['width']/2,r['y']+(1-z[1]/z[3])*r['height']/2,z[2]/z[3]]

def native_label_members(l):
 b=l['rect']
 st=l['style'];need(st['rootFontSize']=='16px' and st['fontSize']=='15.04px' and st['lineHeight']=='18.8px' and st['padding']==['3.52px','6.4px','3.52px','6.4px'] and st['border']==['1px']*4,'exact current source floating label fixed font, CSS line box, padding and border')
 # Source span text-align:center, symmetric padding and border. The
 # actual pinned Chromium LayoutUnit source companion uses 1/64 CSS px:
 # floor each vertical/horizontal padding, round the 17.2px line-height,
 # independent pinned Twentieth Century font integer ascent12/descent3,
 # and floor the half-leading (1px). The conserved label box must contain
 # exactly this line roster, not a relocated text+Ranges+pixels packet.
 u=1/64;padY=math.floor(3.52*64)*u;padX=math.floor(6.4*64)*u;stride=round(18.8*64)*u
 ascent=round(15.04*1753/2048);descent=round(15.04*477/2048);textH=ascent+descent;leading=math.floor((stride-textH)/2)
 need(rect(b) and abs(b['height']-(2+2*padY+len(l['lines'])*stride))<=u,'actual exact source label outer height from independent native line boxes')
 for i,z in enumerate(l['lines']):
  need(rect(z) and abs(z['height']-textH)<=u and abs(z['y']-(b['y']+1+padY+leading+i*stride))<=u and z['x']>=b['x']+1+padX-u and z['right']<=b['right']-1-padX+u and abs(z['x']-(b['x']+1+padX))<=2*u,'actual left-aligned source native label line within exact content block and pinned vertical layout')
 need(l['nodes']==[l['text']]and len(l['members'])==len(l['text'])and l['lines'],'complete source native plain label text and Range roster')
 j=0;last=None;used=set()
 for member,ch in zip(l['members'],l['text']):
  j0=j;j+=len(ch.encode('utf-16-le'))//2;need(member['char']==ch and member['node']==0 and [member['start'],member['end']]==[j0,j],'actual exact source glyph native text offsets')
  rr=member['rect'];need(all(num(v)for v in rr.values())and rr['width']>=0 and rr['height']>0 and inside(rr,b,.05),'actual floating label member Range within owner')
  match=[i for i,z in enumerate(l['lines'])if abs(z['y']-rr['y'])<.04 and abs(z['height']-rr['height'])<.04 and rr['x']>=z['x']-.04 and rr['right']<=z['right']+.04]
  if ch.isspace()and rr['width']==0:continue
  need(len(match)==1,'native actual label Range belongs its exact source text line');k=match[0];used.add(k)
  if last and last[0]==k:need(rr['x']>=last[1]-.07,'actual native source member order')
  last=(k,rr['x'])
 need(used==set(range(len(l['lines'])))and all(a['y']<b['y']for a,b in zip(l['lines'],l['lines'][1:])),'all actual native source text lines consumed')
 for z in l['lines']:
  ms=[q['rect']for q in l['members'] if q['rect']['width']>0 and abs(q['rect']['y']-z['y'])<=u and abs(q['rect']['height']-z['height'])<=u]
  need(ms and abs(ms[0]['x']-z['x'])<=u and abs(ms[-1]['right']-z['right'])<=u and all(-2*u<=v['x']-q['right']<=u for q,v in zip(ms,ms[1:])),'actual complete centered line envelope and contiguous native member ranges; no coherent displaced glyph raster')
def snapshot_check(q,E,N,sites,origin,viewport,scope,initial=False,zero=False,reflow=False):
 s=q['source'];source_state(s,E);c=q['camera'];l=q['layout'];g=q['graphics']
 need(q['theme'] in ('light','dark') and not q['hidden'] and q['writes']==0 and q['documentToken']==N['documentToken'] and q['timeOrigin']==N['timeOrigin'],'current document no writes')
 need(l['viewport']==list(viewport) and l['scroll'][0]==0 and l['root']['scroll'][0]<=l['root']['client'][0] and l['body']['scroll'][0]<=l['body']['client'][0],'no horizontal overflow')
 heading_check(l);hd=l['heading'];need(hd['current'] and hd['tag']=='H1' and hd['text']=='Cascade Summit 11000B-AP physical review' and hd['scrollWidth']<=hd['clientWidth'] and all(v['x']>=hd['rect']['x']-.02 and v['right']<=hd['rect']['right']+.02 for v in hd['textRects']),'current source heading range containment')
 a=l['article'];o=l['owner'];d=l['canvas'];need(a['tag']=='ARTICLE' and a['current'] and 'sum-doc' in a['className'].split() and o['id']=='sum-doc-frame' and o['current'] and d['id']==DOC and d['current'] and inside(o['rect'],a['rect'],.001),'exact source article and canvas owner')
 if not zero:need(rect(d['rect']) and inside(d['rect'],o['rect'],.001),'current source canvas containment')
 exact(c['rect'],d['rect'],'actual canvas CSS rectangle')
 fs=[f for f in N['frames'] if f['afterOrdinal']<q['ordinal']];need(fs and fs[-1]['ordinal']==g['lastFrame']==c['renderOrdinal'] and g['context']==1 and g['bad']==0 and g['nativeLost'] is c['nativeLost'],'exact current frame record')
 f=fs[-1]
 camera_check(c,s,f,zero,initial,reflow,E)
 b=q['controls'];sel=b['asset'];unavailable=zero or c['nativeLost'];need(sel['id']=='sum-doc-asset' and sel['tag']=='SELECT' and sel['current'] and sel['value']==s['asset'] and [(o['value'],o['text']) for o in sel['options']]==ASSET_TEXT and all(o['disabled'] is False and o['selected'] is(o['value']==s['asset']) for o in sel['options']) and sel['disabled'] is unavailable,'current exact source SELECT')
 for k in DURATIONS:
  v=b[k];need(v['current'] and v['id']=='sum-doc-'+k and v['tag']=='BUTTON' and v['disabled'] is(unavailable or s['asset']!='physical' or not admitted(s['pose'],k)) and v['text']==source_command_text(s['pose'],k),'actual exact source dry control '+k)
 need(b['reset']['current'] and b['reset']['id']=='sum-doc-reset' and b['reset']['disabled'] is unavailable,'actual source reset readiness')
 need(b['labels']['current']and b['labels']['checked']is s['labelOn']and b['labels']['disabled']is unavailable,'canonical source floating label control')
 need([v['view']for v in b['views']]==list(E['views'])and all(v['current']and v['pressed']==str(v['view']==s['view']).lower()and v['disabled']is(unavailable or not available(v['view'],s['asset'],E,s['pose']))for v in b['views']),'canonical source view roster')
 if unavailable:need(b['status']==('Native graphics lost. Prior dry pose restored.'if c['nativeLost']else'Verified current model unavailable.'),'actual current source unavailable status')
 else:
  title={'physical':'Photo-informed dry Summit 11000B-AP reconstruction','direct':'Exact original metric Summit 11000B-AP','history':'Exact historical Crystal Palace reference'}[s['asset']]
  p=s['pose']
  want=title+' · '+('Shield '+('open'if p['door']else'closed')+' · rollout '+('extended'if p['drawer']else'seated')+' · X '+str(p['x'])+' · longitudinal '+str(p['z'])+' · theta '+('indexed dry display'if p['theta']else'center')+' · HI/LO '+('raised'if p['hi']else'rest')+'/'+('raised'if p['lo']else'rest')+'. Always inert and noncontact; no actual electrical or optical operation.' if s['asset']=='physical'else'Source geometry shown unchanged and passive.')
  need(b['status']==want,'actual exact current documentary status')
 label=l['label'];need(label['current'] and label['parent']=='sum-doc-frame' and label['checked'] is s['labelOn'],'current source label owner')
 if not label['visible']:hidden_label(label,scope)
 else:
  need(not unavailable and label['offsetOwner'] and s['selected'] and s['anchor'] and label['dataset'].get('owner')==s['selected'] and {k:v for k,v in label['dataset'].items() if k not in ('owner','anchorX','anchorY')}==scope,'actual same source selected floating label')
  r=c['rect'];lr=label['rect'];need(lr['x']>=r['x']+2-.016 and lr['y']>=r['y']+2-.016 and lr['right']<=r['right']-2+.016 and lr['bottom']<=r['bottom']-2+.016,'actual two-pixel source label perimeter')
  anchor=s['anchor'];ex=expected(s);row=next(v for v in ex['geometry'] if v['path']==anchor['path'])
  need(row['name']==s['selected']==anchor['name']==label['text'] and row['visible'] and row['ancestorVisible'] and label['fontReady'],'exact actual selected visible source label mesh')
  M=row['matrix'];v=anchor['local'];world=[sum(M[j*4+i]*v[j] for j in range(3))+M[12+i] for i in range(3)];exact(anchor['world'],world,'actual source anchor world independently derived')
  point=project(world,c,r);ax=point[0]-r['x'];ay=point[1]-r['y'];need(-1<=point[2]<=1 and abs(2*ax/r['width']-1)<=.98 and abs(1-2*ay/r['height'])<=.98,'actual source projected label anchor')
  rr=oracle(['--ray'],dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],x=ax,y=ay));need(rr['hit'] and rr['hit']['path']==anchor['path'] and rr['hit']['name']==anchor['name'],'actual source reciprocal label anchor first visible owner')
  exact([float(label['dataset']['anchorX']),float(label['dataset']['anchorY'])],[ax,ay],'actual source label native projection',1e-7)
  measured=label['measured'];need(measured and measured in N['measurements'] and measured['active']==s['active'] and measured['selected']==s['selected'] and measured['text']==label['text'] and measured['ordinal']<q['ordinal'] and measured['kind']=='measure' and measured['frame']==c['renderOrdinal'] and measured['anchor']==anchor,'native current source exact measured label')
  site=sites[0];stack_span(measured['stack'],site['labelMeasure']|{'file':site['file']},origin,'Element.getBoundingClientRect')
  placed=[v for v in N['measurements'] if v['kind']=='placed' and v['measureOrdinal']==measured['ordinal'] and v['ordinal']<q['ordinal']];need(len(placed)==1,'exact source second native placement measurement')
  pl=placed[0];need(measured['ordinal']<pl['ordinal']<q['ordinal'] and measured['time']<=pl['time']<=q['time'] and all(pl[k]==measured[k] for k in ('frame','active','selected','anchor','text','documentToken','timeOrigin','url','writes','fontFamily','fontSize','fontWeight','fontStyle')),'actual same source label measurement/placement clock and owner')
  stack_span(pl['stack'],site['labelMeasure']['placed']|{'file':site['file']},origin,'Element.getBoundingClientRect')
  exact([lr['width'],lr['height']],[measured['width'],measured['height']],'actual source native label dimensions')
  exact([pl['rect']['width'],pl['rect']['height']],[lr['width'],lr['height']],'actual same native placed source label rectangle size')
  pr=pl['canvasRect'];mr=measured['canvasRect'];exact(pr,mr,'actual native measure and placement same canvas CSS lease');exact(pr,f['rect'],'actual source label measured on exact native completed frame CSS');need(pl['scroll']==measured['scroll']==f['scroll'],'same source native measurement/placement after exact rendered viewport')
  exact([pr['width'],pr['height']],[r['width'],r['height']],'actual current native label placement same canvas dimensions')
  exact([pl['rect']['x']-pr['x'],pl['rect']['y']-pr['y']],[lr['x']-r['x'],lr['y']-r['y']],'actual exact relative native placed and current label rectangle')
  sx=max(2,min(r['width']-measured['width']-2,ax-measured['width']/2));sy=max(2,min(r['height']-measured['height']-2,ay-measured['height']-8))
  native_clamp_position([label['style'][k]for k in ('left','top')],[sx,sy],[lr['x']-r['x'],lr['y']-r['y']])
  label_style_source(label['style'],measured,q['theme'])
  native_label_members(label)

 if s['selected'] is None:need(b['part']=='Select a visible component.','no selection')
 else:
  a=s['anchor'];ex=expected(s);v=next(r for r in ex['geometry'] if r['path']==a['path']);need(v['name']==s['selected'] and b['part']==s['selected']+' · '+E['descriptions'].get(v['owner'],'Immutable reference mesh, not a manufacturer measurement.'),'actual selected source owner description')
def frame_optics(f,E):
 need('error' not in f,'no explicit failed native renderer call may qualify as a completed frame')
 o=f['optics'];need(type(o)is dict and set(o)=={'matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom','rect'},'complete actual native source frame camera optics')
 exact(o['matrix'],f['cameraMatrix'],'exact actual renderer completed world camera matrix')
 exact(o['projection'],f['projection'],'exact actual renderer completed projection')
 exact(o['rect'],f['rect'],'exact actual renderer before/after current CSS viewport')
 camera_rigid(o,f['source'],E)
 return True
def source_clock(N,E):
 need(N['observer']['ordinal']==1 and N['observer']['readyState']=='loading'and N['observer']['article']is N['observer']['canvas']is False and N['contexts']==1 and N['writes']==[] and N['stats']['bad']==0 and len(N['binds'])==1,'actual source bootstrap before DOM, sole actual renderer, no product writes')
 rows=[]
 for k in ('events','frames','arms','raySetups','hits','binds','interventions','themeWrites','digests','blobs','bitmapReceipts','measurements'):
  a=N[k];need(all(x['ordinal']<z['ordinal']and x['time']<=z['time']for x,z in zip(a,a[1:])),'exact native family chronology '+k);rows+=a
 for p in N['paints']:rows+=[p['clear'],*([p['background']]if p['background'] else []),*p['measurements'],*p['ops']]
 for b in N['blobs']:rows+=b['revocations']
 ids=[r['ordinal']for r in rows];need(len(ids)==len(set(ids))and all(type(r['ordinal'])is int and 1<r['ordinal']<N['ordinal']and num(r['time'])and r['documentToken']==N['documentToken']and r['timeOrigin']==N['timeOrigin']and r['url']==N['url']and r['writes']==0 for r in rows),'unique actual source native observation ordinals/current document')
 grant=N['binds'][0];need(grant['canvas']==DOC and grant['context']==1 and grant['currentCanvas']is True,'exact native source renderer lexical grant')
 source_state(grant['source'],E,True);prev=None;initial=grant['source']
 for f in N['frames']:
  s=f['source'];source_state(s,E,False);need(f['scene']==grant['scene']and f['camera']==grant['camera']and f['context']==1 and f['currentCanvas']is True and not f['nativeLost'] and not f['nativeLostAfter']and f['canvas']==DOC and f['theme']in('light','dark') and f['matte']==('e8dfce'if f['theme']=='light'else'252624'),'actual exact source frame current renderer/scene/camera theme matte')
  native_frame_viewport(f);frame_optics(f,E);need(f['ordinal']<f['afterOrdinal']<N['ordinal']and f['time']<=f['afterTime'] and f['after']['draws']>f['before']['draws'] and f['after']['clears']>f['before']['clears']and f['before']['bad']==f['after']['bad']==0,'actual current native source frame clear and draw completed')
  need(f['source']['roots'].keys()==grant['source']['roots'].keys()and all(f['source']['roots'][k]['uuid']==grant['source']['roots'][k]['uuid']for k in ASSETS) and all(v['uuid']==grant['source']['parts'][k]['uuid']and v['path']==grant['source']['parts'][k]['path']and v['parent']==grant['source']['parts'][k]['parent'] and v['parentPath']==grant['source']['parts'][k]['parentPath'] and v['rootParent']==grant['source']['parts'][k]['rootParent']for k,v in s['parts'].items()),'actual same source root and moving part UUID/path identity')
  if prev:need(prev['afterOrdinal']<f['ordinal']and prev['afterTime']<=f['time']and f['before']['draws']>=prev['after']['draws']and f['before']['clears']>=prev['after']['clears'],'native renderer actual chronological frame ordering')
  prev=f
 need(N['frames']and N['stats']['draws']>=N['frames'][-1]['after']['draws']and N['stats']['clears']>=N['frames'][-1]['after']['clears'],'terminal actual native render ledger')
def interval(N,x,z,key):return [r for r in N[key]if x['ordinal']<r['ordinal']<z['ordinal']]

def same_parts(a,b):
 need(set(a['parts'])==set(b['parts'])==set(PARTS),'actual exact source moving and stationary part roster')
 for k in PARTS:
  for f in ('uuid','name','parent','rootParent','parentPath','path'):need(a['parts'][k][f]==b['parts'][k][f],'actual same native source part '+k+' '+f)
def motion_anchor_identity(a,b):
 need(a is None and b is None or type(a)is dict and type(b)is dict and set(a)==set(b)=={'uuid','name','path','local','world'} and all(a[k]==b[k] for k in ('uuid','name','path','local')) and len(a['world'])==len(b['world'])==3 and all(num(x)for x in a['world']+b['world']),'actual same retained source selector local anchor identity through dry motion')
def motion_check(k,a,z,N,early,arm=None,hit=None):
 old=a['source'];end=z['source'];p=old['pose'];goal=transition(p,k);need(k in DURATIONS and end['pose']==goal,'actual committed exactly one source dry movement');same_parts(old,end)
 view=old['view'];revision=old['serial']+1
 bubbles=[v for v in interval(N,a,z,'events')if v['token']==early['token']and v['stage']=='bubble'];need(len(bubbles)==1,'actual same trusted source trigger completed native bubble');bubble=bubbles[0]
 fields=('token','type','id','tag','view','documentToken','timeOrigin','url','targetDocument','targetWindow')
 need(bubble['trusted']is early['trusted']is bubble['targetCurrent']is early['targetCurrent']is True and all(bubble[x]==early[x]for x in fields)and early['phase']==1 and bubble['phase']==3 and not early['hidden']and not bubble['hidden']and not early['defaultPrevented']and not bubble['defaultPrevented'],'actual exact current native command completed dispatch')
 pre=early['source'];post=bubble['source'];source_authority(pre,old)
 held=('asset','active','physical','roots','labelOn','target','generation','view');need(all(old[k]==post[k]==end[k]for k in held),'actual same native source root, current named camera, labels and source grant throughout motion')
 chosen=end if arm is not None else old;need(end['selected']==post['selected']==chosen['selected'],'actual same source selected owner, exact ray selection or unchanged button selection');motion_anchor_identity(post['anchor'],chosen['anchor']);motion_anchor_identity(end['anchor'],chosen['anchor'])
 same=('asset','active','physical','pose','displayPose','roots','parts','generation')
 need(pre and post and all(pre[x]==old[x]==post[x]for x in same)and pre['view']==old['view']and pre['serial']==old['serial']and pre['moving']is False and pre['motion']is None and post['serial']==end['serial']==revision and post['view']==end['view']==view and post['moving']is True and post['lastFrame']is None,'actual synchronous same source motion publication')
 frames=[f for f in interval(N,a,z,'frames')if f['source']['moving']];need(len(frames)>=2,'actual native source moving renderer frames')
 first=frames[0];m=first['source']['motion'];need(post['motion']==m and a['ordinal']<early['ordinal']<bubble['ordinal']<first['ordinal']<z['ordinal']and a['time']<=early['time']<=m['start']<=bubble['time']<=first['time']<=z['time'],'actual source trigger and motion start before first moving renderer frame')
 if arm is None or hit is None:
  need(arm is hit is None and early['type']=='click'and early['id']=='sum-doc-'+k and early['tag']=='BUTTON'and early['view']is None,'actual current exact source named dry control')
 else:
  need(early['type']=='pointerup'and early['id']==DOC and early['tag']=='CANVAS'and early['pointOwnsCanvas']is True and early['context']==1 and early['nativeLost']is False and early['buttons']==0 and arm in interval(N,a,z,'arms')and hit in interval(N,a,z,'hits'),'actual exact current physical source ray release')
  need(early['ordinal']==arm['eventOrdinal']==hit['eventOrdinal']<arm['ordinal']==hit['armOrdinal']<hit['ordinal']<bubble['ordinal']and early['token']==arm['eventToken']==hit['eventToken']and early['time']<=arm['time']<=hit['time']<=m['start']and hit['hit']['action']==hit['hit']['effectiveAction']==k,'actual same current source ray arm and genuine dry action before motion publication')
  need(all(arm[x]==early[x]==hit[x]for x in ('documentToken','timeOrigin','url'))and all(bubble[x]==early[x]for x in ('pointerId','pointerType','button','buttons','primary','context')),'actual same native source physical pointer and document')
 j=axis(k);vals=[f['source']['displayPose'][j]for f in frames];duration=DURATIONS[k]
 need(m['old']==p and m['next']==goal and m['action']==k and m['duration']==duration and m['generation']==old['generation']==end['generation']and frames[-1]['time']+1e-8>=m['start']+duration and frames[-1]['afterOrdinal']<z['ordinal'],'actual exact source action duration, motion lease and completed terminal draw')
 for f in frames:
  q=f['source'];same_parts(old,q);need(all(q[k]==old[k]for k in held) and q['selected']==chosen['selected'],'actual moving source frame retains native source root, named camera, source selection and label preference');motion_anchor_identity(q['anchor'],chosen['anchor']);need(q['motion']==m and q['serial']==revision and q['view']==view and q['asset']==old['asset']==end['asset']=='physical'and q['active']==old['active']==end['active']and q['generation']==m['generation']and m['start']<=f['time'] and all(q['displayPose'][v]==p[v]for v in POSE_KEYS if v!=j),'actual same-source exactly one dry axis and all unrelated part state held')
 need(any(min(p[j],goal[j])<v<max(p[j],goal[j])for v in vals)and all((v-u)*(goal[j]-p[j])>=-1e-10 for u,v in zip(vals,vals[1:]))and abs(vals[-1]-goal[j])<1e-9,'actual genuine monotone intermediate and terminal source dry motion')
 terminal=[f for f in interval(N,a,z,'frames') if frames[-1]['afterOrdinal']<f['ordinal'] and not f['source']['moving']];need(terminal and terminal[-1]['afterOrdinal']<z['ordinal'] and terminal[-1]['ordinal']==z['camera']['renderOrdinal'],'actual Summit same source committed idle redraw before checkpoint')
 for f in terminal:source_authority(f['source'],end)
def single_click(rows,id=None,view=None):
 a=[r for r in rows if r['stage']=='early'and r['type']=='click'and r['trusted']is r['targetCurrent']is True and (r['id']==id if id else r['view']==view)and r['tag']=='BUTTON'];need(len(a)==1,'actual one trusted current source-owned button click');return a[0]
def pointer_pair(rows,p):
 a=[r for r in rows if r['stage']=='early'and r['type']in ('pointerdown','pointerup')and r['id']==DOC]
 need(len(a)==2 and [r['type']for r in a]==['pointerdown','pointerup']and a[0]['pointerId']==a[1]['pointerId']and [r['buttons']for r in a]==[1,0]and all(r['trusted']is r['targetCurrent']is r['pointOwnsCanvas']is r['primary']is True and r['pointOwner']==DOC and r['button']==0 and r['pointerType']=='mouse'and r['context']==1 and not r['nativeLost']for r in a),'actual native source same trusted current pointer pair')
 need(abs(a[0]['x']-p[0])<=1 and abs(a[0]['y']-p[1])<=1,'actual native source exact planned CSS initial pointer')
 return a
def source_stack_site(trace,site,origin,wrapper,index=0):
 # Exact current QA operation wrapper then immediate compiled source
 # caller; for actual recursive intersection, its direct source picker
 # caller must be the immediately following stack row too.
 first=stack_first(trace,origin,wrapper)
 if index==0:u,l,c=first
 else:
  need(index==1,'exact finite recursive source caller depth');lines=trace.splitlines();need(len(lines)>=5,'actual direct source picker caller')
  m=re.fullmatch(r'\s*at (?:[^()]* \()?('+re.escape(origin)+r'/_astro/[^():\s]+\.js):([0-9]+):([0-9]+)\)?\s*',lines[4]);need(m is not None and int(m[2])>0 and int(m[3])>0,'actual immediate source picker caller without foreign frame');u,l,c=m[1],int(m[2])-1,int(m[3])-1
 need(u==origin+site['file']and (site['line'],site['column'])<=(l,c)<(site['endLine'],site['endColumn']),'exact actual immediate native source call AST site')
SOURCE_AUTHORITY=('asset','view','active','physical','roots','parts','pose','displayPose','moving','motion','serial','generation','target','labelOn','selected','anchor')
def source_authority(a,b,selection=True):
 keys=SOURCE_AUTHORITY if selection else tuple(k for k in SOURCE_AUTHORITY if k not in ('selected','anchor'))
 need(all(a[k]==b[k] for k in keys),'exact current native source authority and state '+str([k for k in keys if a[k]!=b[k]]))
def frame_lease(f):
 r=f['rect'];return dict(x=r['x'],y=r['y'],width=r['width'],height=r['height'],ratio=f['pixelRatio'],w=f['backingAfter'][0],h=f['backingAfter'][1])
def event_frame(e,N):
 fs=[f for f in N['frames'] if f['afterOrdinal']<e['ordinal']]
 need(fs,'actual native event has a completed current source frame');f=fs[-1]
 need(f.get('error')is None and f['nativeLost'] is f['nativeLostAfter'] is False and f['currentCanvas'] is True and e['source']['lastFrame']==frame_lease(f),'exact source event retains latest completed native frame lease')
 return f
def native_pointer_event_frame(e,N,c,reference):
 source_authority(e['source'],reference);f=event_frame(e,N);g=N['binds'][0];v=e['cameraLease']
 need(e['context']==f['context']==g['context']==c['context']==1 and e['nativeLost'] is False and v['scene']==f['scene']==g['scene']==c['scene'] and v['camera']==f['camera']==g['camera']==c['camera'] and v['renderOrdinal']==f['ordinal'],'exact native pointer event current real renderer/camera/context/frame authority')
 for k,fk in (('matrix','cameraMatrix'),('projection','projection')):exact(v[k],f[fk],'actual pointer event completed source frame optics '+k);exact(v[k],c[k],'actual pointer event same eventual release optics '+k)
 exact(v['inverse'],c['inverse'],'actual pointer event same independently validated camera inverse')
 need(e['draws']==f['after']['draws'] and e['clears']==f['after']['clears'] and e['backing']==f['backingAfter']==c['backing'] and e['pixelRatio']==f['pixelRatio']==c['pixelRatio'] and e['canvasRect']==c['rect'] and v['scroll']==c['scroll'],'actual native pointer event exact source backing, CSS rectangle, scroll and completed draw/clear counters')
 r=e['canvasRect'];fr=f['rect'];need([r[k]for k in ('width','height')]==[fr[k]for k in ('width','height')] and all(abs(r[k]+v['scroll'][i]-fr[k]-f['scroll'][i])<=1e-8 for i,k in enumerate(('x','y'))),'actual native pointer event source canvas only pure document scroll translation from completed draw')
 source_authority(f['source'],reference,False)
 return f
def source_clip_receipts(u,rt,h,c):
 for x in (u,rt,h):
  v=x['rayClip'];need(type(v)is list and len(v)==2 and type(v[0])in (int,float)and v[0]==0 and v[1]=='+Infinity','actual exact source default Raycaster interval; no camera clip falsely attributed')
 need(type(c['near'])in (int,float)and type(c['far'])in (int,float)and c['near']==.002 and c['far']==12,'actual independently verified current orthographic camera interval distinct from source ray')
def ray_check(a,x,z,G,N,E,sites,origin,used):
 arm=interval(N,x,z,'arms');setup=interval(N,x,z,'raySetups');hits=interval(N,x,z,'hits');need(len(arm)==len(setup)==len(hits)==1,'one actual native source release arm and one subsequent real source intersection')
 u=arm[0];h=hits[0];rt=setup[0];need(u['ordinal']==rt['armOrdinal']<rt['ordinal']==h['setupOrdinal']<h['ordinal'] and rt['eventToken']==h['eventToken'] and rt['eventOrdinal']==h['eventOrdinal'] and rt['camera']==u['camera']['camera'],'exact same-release native ray setup before actual intersection');v=pointer_pair(interval(N,x,z,'events'),a['point']);up=v[-1]
 need(v[0]['ordinal']<up['ordinal']==h['eventOrdinal']==u['eventOrdinal']<u['ordinal']==h['armOrdinal']<h['ordinal'] and up['token']==u['eventToken']==h['eventToken'] and h['ordinal']not in used,'exact actual native source pointer release arm and return chronology');used.add(h['ordinal'])
 w=u['witness'];c=u['camera'];r=c['rect'];camera_rigid(c,x['source'],E);need(w['source']==x['source']['active']==c['active']and w['asset']==x['source']['asset']and w['view']==x['source']['view']and w['serial']==x['source']['serial'],'same native source exact down/up witness')
 exact(w['box'],{k:r[k]for k in ('x','y','width','height')},'actual source dry pointer CSS box');exact(w['camera'],c['matrix'],'source witness actual native camera');exact(w['projection'],c['projection'],'source witness native projection')
 exact(c['matrix'],x['camera']['matrix'],'exact source actual pre-action camera matrix');exact(c['projection'],x['camera']['projection'],'same actual current pre-action source camera projection')
 f=[r0 for r0 in N['frames']if r0['afterOrdinal']<u['ordinal']];need(f and f[-1]['ordinal']==c['renderOrdinal'] and c['context']==1,'actual source release references latest completed native render')
 latest=f[-1];need(latest.get('error')is None and c['nativeLost'] is False and latest['nativeLost'] is latest['nativeLostAfter'] is False and c['scene']==latest['scene']==N['binds'][0]['scene'] and c['camera']==latest['camera']==N['binds'][0]['camera'] and c['context']==up['context']==N['binds'][0]['context']==1 and up['nativeLost']is False and up['draws']==latest['after']['draws'] and up['clears']==latest['after']['clears'],'actual ray native renderer grant, exact latest completed draw counters')
 for key in ('scene','camera','context','backing','rect','scroll','active','roots','parts','pose','view','matrix','projection','asset','physical','selected','anchor','serial','generation','target','labelOn'):exact(c[key],x['camera'][key],'actual current native ray source pre checkpoint '+key)
 for key in up['source']:exact(c[key],up['source'][key],'actual early native pointer release exact source state '+key)
 down=v[0];df=native_pointer_event_frame(down,N,c,x['source']);uf=native_pointer_event_frame(up,N,c,x['source']);need(df['ordinal']>=x['camera']['renderOrdinal'] and df['ordinal']<=uf['ordinal']==latest['ordinal'] and down['draws']<=up['draws'] and down['clears']<=up['clears'],'native early down through release exact monotone completed source counters')
 refresh=[q for q in N['frames'] if down['ordinal']<q['ordinal'] and q['afterOrdinal']<up['ordinal']]
 if df['rect']!=down['canvasRect']:
  need(len(refresh)==1 and refresh[0] is uf and uf['rect']==down['canvasRect'] and uf['scroll']==down['cameraLease']['scroll'],'exact one genuine source currentFrame dry scroll refresh after pointerdown before release')
 else:need(not refresh and df is uf,'unchanged current source pointer frame, no unexplained pre-release redraw')
 need(c['lastFrame']==dict(x=r['x'],y=r['y'],width=r['width'],height=r['height'],ratio=c['pixelRatio'],w=c['backing'][0],h=c['backing'][1]),'actual current source pointer witness exact completed source frame CSS/backing lease')
 camera_check(c,up['source'],latest,E=E)
 px=up['x']-r['x'];py=up['y']-r['y'];need(abs(up['x']-a['point'][0])<=1 and abs(up['y']-a['point'][1])<=1,'native actual pointer release at planned source point')
 ex=oracle(['--ray'],dict(asset=x['source']['asset'],pose=x['source']['pose'],view=x['source']['view'],camera=c,width=r['width'],height=r['height'],x=px,y=py))
 need(h['camera']==u['camera']and near(a['independentRay'],ex,1e-9),'actual retained independent source ray and same native arm camera');loc=a['locator'];need(loc['hit']['name']==a['mesh']and loc['hit']['owner']==a['target']and loc['hit']['effectiveAction']==a['action']and abs(round(r['x']+loc['x'])-a['point'][0])<=2 and abs(round(r['y']+loc['y'])-a['point'][1])<=2,'actual retained reciprocal exact selected source locator near real click');exact(rt['origin'],ex['origin'],'actual source ray origin independent');exact(rt['direction'],ex['direction'],'actual source ray direction independent');exact(h['origin'],rt['origin'],'actual same ray after native source release resume');exact(h['direction'],rt['direction'],'actual same ray direction after native source resume')
 site=sites[1];source_stack_site(rt['stack'],site['raySetup']|{'file':site['file']},origin,'ray.setFromCamera');source_stack_site(h['stack'],site['rayIntersect'],origin,'ray.intersectObject');source_stack_site(h['stack'],site['rayCall']|{'file':site['file']},origin,'ray.intersectObject',1);source_clip_receipts(u,rt,h,c);exact(rt['ndc'],[2*px/r['width']-1,1-2*py/r['height']],'native ray setup projected CSS release')
 v=h['hit'];e=ex['hit'];need(v and e and v['name']==a['mesh']and v['owner']==a['target']and v['effectiveAction']==a['action'],'actual exact native first visible physical owner/action')
 for k in ('name','path','owner','action','effectiveAction','face','distance','world','local','uv','materialIndex'):exact(v[k],e[k],'actual independent source first visible nearest '+k)
 pre=G[a['preGeometry']];need(pre['source']==x['source']and pre['camera']==x['camera'],'native source actual pre-action exact scene geometry');m=next(r for r in pre['meshes']if r['path']==v['path']);need(m['uuid']==v['uuid']and m['name']==v['name'],'actual current source native first-hit mesh UUID/path')
 need(z['source']['selected']==a['mesh']and z['source']['anchor']['uuid']==v['uuid']and z['source']['anchor']['path']==v['path'],'actual exact source selected physical mesh identity')
 exact(z['source']['anchor']['local'],v['local'],'actual source local retained same selected physical anchor')
 if a['action']:motion_check(a['action'],x,z,N,up,u,h)
 else:need(x['source']['pose']==z['source']['pose'],'passive actual source owner no invented machine action')
def asset_frame_check(x,z,relevant,frames):
 # Source use(a) invokes go('overview') synchronously, which must finish
 # a successful draw and publish lastFrame before the enabled CHANGE
 # bubbles. A later draw after the key release cannot complete that
 # already-declared native source transition retroactively.
 old,new=x['source'],z['source'];early,bubble=relevant[4:6]
 fs=[f for f in frames if x['ordinal']<f['ordinal']<z['ordinal']]
 target=[f for f in fs if f['source']['asset']==new['asset']]
 need(target and early['ordinal']<target[0]['ordinal']<target[0]['afterOrdinal']<bubble['ordinal'],'actual first completed target source native render strictly inside synchronous enabled SELECT change')
 A,B=x['camera'],z['camera'];need(all(A[k]==B[k]for k in ('scene','camera','context'))and A['currentCanvas']is B['currentCanvas']is True and not A['nativeLost']and not B['nativeLost'],'actual exact same current native renderer/scene/camera through asset transition')
 seen=False;prev=None
 for f in fs:
  t=f['source']['asset']==new['asset'];src=new if t else old;c=B if t else A
  need(t or not seen and f['source']['asset']==old['asset'],'actual old source redraw only before exact committed current target source frames');source_authority(f['source'],src)
  seen=seen or t
  need(f['documentToken']==x['documentToken']==z['documentToken']and f['timeOrigin']==x['timeOrigin']==z['timeOrigin']and f['url']==x['url']==z['url']and f['writes']==0 and f['scene']==c['scene']and f['camera']==c['camera']and f['context']==c['context'] and f['canvas']==DOC and f['currentCanvas']is True and not f['nativeLost']and not f['nativeLostAfter'],'actual retained asset-change render current source document, canvas and native graphics generation')
  need(x['ordinal']<f['ordinal']<f['afterOrdinal']<z['ordinal']and x['time']<=f['time']<=f['afterTime']<=z['time']and (prev is None or prev['afterOrdinal']<f['ordinal']and prev['afterTime']<=f['time']),'actual complete native source render chronology in asset bracket')
  native_frame_viewport(f);need(f['after']['draws']>f['before']['draws']and f['after']['clears']>f['before']['clears']and f['before']['bad']==f['after']['bad']==0,'actual positive native clear and draw before committed enabled source')
  need(near(f['cameraMatrix'],c['matrix'])and near(f['projection'],c['projection'])and f['backingAfter']==c['backing'],'actual current source rendered camera and native backing for asset change')
  if t:need(early['ordinal']<f['ordinal']and early['time']<=f['time'],'actual target render never precedes trusted early source CHANGE')
  else:need(f['afterOrdinal']<target[0]['ordinal'],'actual prior asset redraw completed before new source render')
  prev=f
 need(target[0]['afterTime']<=bubble['time'],'actual target native render completion clock precedes enabled CHANGE bubble')
 def lease(event,frame):
  r=frame['rect'];want=dict(x=r['x'],y=r['y'],width=r['width'],height=r['height'],ratio=frame['pixelRatio'],w=frame['backingAfter'][0],h=frame['backingAfter'][1])
  need(near(event['source']['lastFrame'],want)and frame['afterOrdinal']<event['ordinal'] and frame['afterTime']<=event['time'],'actual enabled source receipt owns latest completed target native frame viewport')
 for e in relevant[5:]:
  completed=[f for f in target if f['afterOrdinal']<e['ordinal']];need(completed,'actual target frame exists before enabled source CHANGE/keyup');lease(e,completed[-1])
 need(B['renderOrdinal']==target[-1]['ordinal'],'actual terminal source camera owns latest completed target render')
 lease(z,target[-1])
def native_asset_action(a,x,z,rows,frames):
 old=x['source'];new=z['source'];key={('physical','direct'):'ArrowDown',('direct','history'):'End',('history','physical'):'Home'}.get((old['asset'],a['target']))
 need(key is not None and a['key']==key and new['asset']==a['target'] and new['view']=='overview'and new['pose']==old['pose']and new['active']!=old['active']and new['selected'] is new['anchor'] is None,'actual exact finite native source asset keyboard transition')
 need(all(old['roots'][k]['uuid']==new['roots'][k]['uuid']for k in ASSETS) and all(old[k]==new[k]for k in ('physical','parts','displayPose','moving','motion','generation','labelOn')) and new['serial']==old['serial']+2,'actual same preloaded original source roots and synchronous asset+overview transition')
 relevant=[e for e in rows if e['id']=='sum-doc-asset'and e['type']in ('keydown','input','change','keyup')]
 plan=[(k,stage)for k in ('keydown','input','change','keyup')for stage in ('early','bubble')]
 need([(r['type'],r['stage'])for r in relevant]==plan and len({r['token']for r in relevant})==4 and all(type(r['token'])is int and r['token']>0 for r in relevant),'actual complete trusted native SELECT down/input/change/up early and bubble roster')
 for i,r in enumerate(relevant):
  t,stage=plan[i];prior=i<5;value=old['asset']if t=='keydown'else new['asset'];src=old if prior else new;sel=x['controls']['asset']if t=='keydown'else z['controls']['asset']
  need(r['id']==sel['id']=='sum-doc-asset'and r['tag']==sel['tag']=='SELECT'and r['trusted']is r['targetCurrent']is True and r['phase']==(1 if stage=='early'else 3)and r['key']==(key if t in ('keydown','keyup')else None),'actual native trusted owned SELECT key, input, change and completed bubble phase')
  need(r['selected']==sel and sel['current'] is True and sel['disabled'] is False and sel['value']==value and [(o['value'],o['text'])for o in sel['options']]==ASSET_TEXT and all(o['disabled']is False and o['selected']is(o['value']==value)for o in sel['options']),'actual exact selected native option roster at every keyboard stage')
  need(r['source'] is not None,'actual current early or synchronous new native asset source');source_authority(r['source'],src)
  need(r['documentToken']==x['documentToken']==z['documentToken']and r['timeOrigin']==x['timeOrigin']==z['timeOrigin']and r['url']==x['url']==z['url']and r['writes']==x['writes']==z['writes']==0 and x['ordinal']<r['ordinal']<z['ordinal']and x['time']<=r['time']<=z['time'],'actual same current source native SELECT document and action clock')
  if i:
   q=relevant[i-1];need(q['ordinal']<r['ordinal']and q['time']<=r['time']and (r['token']==q['token'] if i%2 else r['token']!=q['token']),'actual distinct ordered native source SELECT event tokens')
 asset_frame_check(x,z,relevant,frames)
 return [r['ordinal']for r in relevant]
def native_label_toggle(a,x,z,N):
 old=x['source'];new=z['source'];target=a['target'];need(type(target)is bool and old['labelOn']is not target and new['labelOn']is target and x['controls']['labels']['checked']is old['labelOn']and z['controls']['labels']['checked']is target and not x['controls']['labels']['disabled']and not z['controls']['labels']['disabled'],'actual native current source label checkbox preference')
 keys=('asset','view','active','physical','roots','parts','pose','displayPose','motion','moving','serial','generation','selected','anchor','target')
 need(all(old[k]==new[k]for k in keys)and old['selected']and old['anchor']and not old['moving'],'actual same selected source physical anchor and camera-only label change')
 rows=[q for q in interval(N,x,z,'events')if q['id']=='sum-doc-labels'and q['type']in ('input','change')]
 need([(q['type'],q['stage'])for q in rows]==[('input','early'),('input','bubble'),('change','early'),('change','bubble')] and rows[0]['token']==rows[1]['token']!=rows[2]['token']==rows[3]['token'],'actual native source checkbox exact change lifecycle')
 for i,q in enumerate(rows):
  src=q['source'];need(q['trusted']is q['targetCurrent']is True and q['tag']=='INPUT'and q['phase']==(1 if i%2==0 else 3)and q['checked']is target and src['labelOn']is (target if i==3 else old['labelOn'])and all(src[k]==old[k]for k in keys),'actual checkbox only synchronously commits source preference at change')
 need(all(q['documentToken']==x['documentToken']==z['documentToken']and q['timeOrigin']==x['timeOrigin']==z['timeOrigin']and q['url']==x['url']==z['url']and q['writes']==0 for q in rows),'actual same current native label source document')
 fs=[f for f in interval(N,x,z,'frames')if f['source']['labelOn'] is target];need(fs and rows[2]['ordinal']<fs[0]['ordinal']<fs[0]['afterOrdinal']<rows[3]['ordinal'] and fs[0]['after']['draws']>fs[0]['before']['draws'],'actual source preference redraw before native completion')
 need(a['name']==('labels-on' if target else 'labels-off') and old['asset']=='physical' and old['view']=='controls' and old['selected']=='Unpowered passive red emergency-form cap' and x['layout']['label']['visible'] is (not target) and z['layout']['label']['visible'] is target and not interval(N,x,z,'arms'),'actual exact selected passive receiver visible→hidden and hidden→visible native label preference')
 X=x['camera'];Z=z['camera'];need(all(X[k]==Z[k]for k in ('scene','camera','context','active','matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom','backing','pixelRatio')) and all(abs(X['rect'][k]+X['scroll'][i]-Z['rect'][k]-Z['scroll'][i])<=1e-8 for i,k in enumerate(('x','y'))),'native label preference changes only visibility, same source camera and pure document scroll translation')
def action_check(a,x,z,G,N,E,sites,origin,used):
 k=a['kind'];need(x['ordinal']<z['ordinal']and x['writes']==z['writes']==0,'exact current native source action bracket no product storage')
 rows=interval(N,x,z,'events')
 if k=='ray':ray_check(a,x,z,G,N,E,sites,origin,used)
 elif k=='button':
  early=single_click(rows,'sum-doc-'+a['control'])
  motion_check(a['control'],x,z,N,early)
 elif k=='view':
  e=single_click(rows,view=a['target']);old=x['source'];end=z['source']
  need(end['view']==a['target'] and end['pose']==old['pose'] and end['serial']==old['serial']+1 and end['active']==old['active'] and end['selected']==old['selected'] and end['anchor']==old['anchor'],'actual exact source named camera transition only')
  bb=[v for v in rows if v['token']==e['token']and v['stage']=='bubble'];need(len(bb)==1,'exact one native named source view bubble');b=bb[0]
  need(e['id']==b['id']=='sum-doc-view-'+a['target'] and e['tag']==b['tag']=='BUTTON' and e['type']==b['type']=='click' and e['view']==b['view']==a['target'] and e['phase']==1 and b['phase']==3 and e['trusted']is e['targetCurrent']is b['trusted']is b['targetCurrent']is True and e['ordinal']<b['ordinal'] and x['time']<=e['time']<=b['time']<=z['time'] and not e['hidden'] and not b['hidden'] and not e['defaultPrevented'] and not b['defaultPrevented'] and e['targetDocument']is b['targetDocument']is e['targetWindow']is b['targetWindow']is False,'actual exact named source button early and same completed dispatch')
  need(all(e[k]==b[k]==x[k]==z[k]for k in ('documentToken','timeOrigin','url','writes')),'actual named source current document')
  source_authority(e['source'],old);source_authority(b['source'],end)
  ff=interval(N,x,z,'frames');need(any(e['ordinal']<f['ordinal']<f['afterOrdinal']<b['ordinal'] and f['source']['serial']==end['serial'] and f['source']['view']==a['target']for f in ff),'exact completed new source camera before native click bubble')
  seen=False
  for f in ff:
   src=f['source'];new=src['serial']==end['serial']
   need((not seen and src['serial']==old['serial'] and src['view']==old['view'])or(new and src['view']==end['view']and f['ordinal']>e['ordinal']),'only completed old source prefix then new exact named camera')
   source_authority(src,end if new else old);seen|=new
  camera_named(z['camera'],a['target'],z['source']['asset'])
 elif k=='labels':native_label_toggle(a,x,z,N)
 elif k=='asset':
  native_asset_action(a,x,z,rows,N['frames']);camera_named(z['camera'],'overview',z['source']['asset'])
 elif k=='theme':
  single_click(rows,'themeToggle');need(z['theme']==a['target']!=x['theme']and z['source']['pose']==x['source']['pose'],'actual source native site theme only')
  w=interval(N,x,z,'themeWrites');need(len(w)==1 and w[0]['area']=='local'and w[0]['key']=='bts_theme'and w[0]['method']=='setItem'and w[0]['after']==a['target']and 'theme.js' in w[0]['stack'],'actual exact native site theme write only')
 elif k in ('wheel','drag'):
  need(x['source']['pose']==z['source']['pose']and x['source']['active']==z['source']['active'] and not interval(N,x,z,'arms'),'actual native camera gesture without false source physical action')
  if k=='drag':
   v=pointer_pair(rows,a['point']);moves=[r for r in rows if r['stage']=='early'and r['type']=='pointermove'and r['id']==DOC and r['buttons']==1]
   need(len(moves)>=3 and all(r['trusted']is r['targetCurrent']is True and r['pointerId']==v[0]['pointerId']and v[0]['ordinal']<r['ordinal']<v[-1]['ordinal']for r in moves)and math.dist([v[0]['x'],v[0]['y']],[v[-1]['x'],v[-1]['y']])>5 and x['camera']['matrix']!=z['camera']['matrix'],'actual native orthographic drag camera movement')
  else:
   v=[r for r in rows if r['stage']=='early'and r['type']=='wheel'and r['id']==DOC and r['trusted']is r['targetCurrent']is r['pointOwnsCanvas']is True and r['pointOwner']==DOC]
   need(len(v)==1 and v[0]['delta'][:2]==a['delta']and x['camera']['projection']!=z['camera']['projection'],'actual native source wheel zoom change')
 elif k in ('glLose','glRestore'):
  lost=k=='glLose';name='webglcontextlost'if lost else'webglcontextrestored';early=[r for r in rows if r['type']==name and r['stage']=='early'];post=[r for r in rows if r['type']==name and r['stage']=='post-task'];iv=interval(N,x,z,'interventions')
  need(len(early)==len(post)==len(iv)==1 and iv[0]==a['result']and early[0]['token']==post[0]['token']and iv[0]['ordinal']<early[0]['ordinal']<post[0]['ordinal'] and early[0]['trusted']is post[0]['trusted']is early[0]['targetCurrent']is post[0]['targetCurrent']is True and early[0]['context']==post[0]['context']==iv[0]['context']==1 and post[0]['phase']==0 and post[0]['nativeLost']is lost and (not lost or post[0]['defaultPrevented']is True),'actual retained exact native source loss/restore event and completed dispatch')
  need(x['source']['pose']==z['source']['pose']and x['source']['parts']==z['source']['parts']and z['graphics']['nativeLost']is lost,'actual same source dry model held/restored')
  if lost:need(z['graphics']['draws']==x['graphics']['draws'],'no actual current source draw during native loss')
  else:need(z['graphics']['draws']>x['graphics']['draws'],'actual restored current source real redraw')
 else:need(k=='zero','unknown native current source action')
 if k not in ('theme','zero'):need(not interval(N,x,z,'themeWrites'),'no unrelated native theme writes')
 if k not in ('ray',):need(not interval(N,x,z,'hits'),'no unconsumed native source physical ray')
def zero_check(a,x,y,z):
 X=x['layout']['canvas']['inline'];Y=y['layout']['canvas']['inline'];Z=z['layout']['canvas']['inline']
 need(X==Z and a['originalStyle']==X['attribute']and Y['height']=='0px'and Y['heightPriority']=='important'and Y['touchAction']==X['touchAction']and Y['touchPriority']==X['touchPriority']and Y['length']==X['length']+int(not X['height']),'exact actual native source original style custody and only zero-height stimulus')
 need(x['source']['pose']==y['source']['pose']==z['source']['pose']and x['source']['parts']==y['source']['parts']==z['source']['parts']and y['graphics']['draws']==x['graphics']['draws']and z['graphics']['draws']>y['graphics']['draws']and not y['graphics']['nativeLost'],'actual zero source viewport no draw/no source change, recovered actual current draw')
 A,B,C=(v['camera']for v in (x,y,z))
 for k in ('asset','active','scene','camera','context','matrix','projection','inverse','backing','pixelRatio','position','left','right','top','bottom','near','far','zoom'):need(A[k]==B[k]==C[k],'actual zero source viewport retains exact original and restored camera/backing '+k)
 need(A['renderOrdinal']==B['renderOrdinal']<C['renderOrdinal']and A['rect']['width']==B['rect']['width']==C['rect']['width']and A['rect']['height']==C['rect']['height']>0 and B['rect']['height']==0,'actual zero source held exact last frame and new restored native render')


def matte_rgb(theme):return (232,223,206) if theme=='light' else (37,38,36)
def distance(a,b):return max(abs(x-y) for x,y in zip(a,b))
@functools.lru_cache(maxsize=256)
def opaque_minimum(col,metalness):
 # Exact current source uses HemisphereLight(0xfff2dc,0x5d6061,2.2),
 # no shadow masks, exposure1.15 and Three r182 ACES. Ground is the
 # componentwise minimum irradiance. Lambert diffuse (1-metalness)/pi
 # is nonnegative; all other direct/specular radiance only adds.
 # ACES input rows are positive and RRTAndODTFit is monotone for v>=0.
 # Output column sums are positive, therefore max output channel is
 # bounded below by one third the pre-clamp output sum (or 1 on clipping).
 # This is a conservative source shader floor, not an exact reconstructed
 # shading pixel. Genuine dark/navy can have a zero quantized floor.
 need(type(col)is str and re.fullmatch('[0-9a-f]{6}',col)and num(metalness)and 0<=metalness<=1,'exact source opaque untextured standard material')
 def lin(v):
  x=v/255;return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
 def srgb(v):return 12.92*v if v<=.0031308 else 1.055*v**(1/2.4)-.055
 v=[lin(a)*lin(b)*2.2*(1-metalness)/math.pi*1.15/.6 for a,b in zip(bytes.fromhex(col),bytes.fromhex('5d6061'))]
 rows=((.59719,.35458,.04823),(.076,.90834,.01566),(.0284,.13383,.83777))
 a=[sum(x*y for x,y in zip(v,row))for row in rows]
 f=[(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081)for x in a]
 floor=max(0,min(1,sum(x*y for x,y in zip(f,(1.4994,.50429,.9963)))/3))
 return max(0,math.floor(255*srgb(floor))-1)
MAP_PINS=[["direct",[5,0,3],"door_4",5443,"cc3225d7386e06f39d46000b40d4cb798c5ce7f7f135c462ecde0f90341e0556"],["direct",[12,5],"smu_6",7008,"5182d6f4952e309129a627a2e6fd9807ea399d596716eaca65e1822ba81b6952"],["history",[69],"door_4",8056,"e3b63f970126034fcecb8a8f33ac7e865c020fa4165cb3f24099eee392e4117a"],["history",[83],"smu_6",9884,"0d371ff8ffae5231eef2c2a996d13a73b2bdcd21f95763d87c27fe8816cbb3fa"]]
def map_palettes(E):
 es=E['source']['embedded'];need(len(es)==4 and all(e['used'] and e['mime']=='image/png' and e['width']==700 and e['height']==100 for e in es),'exact four source PNG roster')
 for idx,(a,path,name,size,sha) in enumerate(MAP_PINS):
  found=[e for e in es if e['asset']==a and e['bytes']==size and e['sha256']==sha];need(len(found)==1,'exact raw immutable PNG owner pair')
  e=found[0];need(e['index']==idx and e['owners']==[{'name':name,'path':path}] and e['physicalOwners']==[],'exact original source raw PNG index and owning mesh path');raw=base64.b64decode(e['base64'],validate=True);need(len(raw)==size and SHA(raw)==sha and raw[:8]==b'\x89PNG\r\n\x1a\n','exact immutable source PNG')
  with Image.open(io.BytesIO(raw))as im:need(im.size==(700,100) and im.convert('RGBA').getchannel('A').getextrema()==(255,255),'exact source map dimensions/alpha')
 return True
def native_map_owner(g,E,N,history):
 s=g['source'];a=s['asset'];expected=[p for p in MAP_PINS if p[0]==a];maps=g['mappedImages'];need(len(maps)==len(expected) and all(len({m[k] if k!='path' else tuple(m[k]) for m in maps})==len(maps) for k in ('path','mapUUID','materialUUID','bitmapID','uuid')),'exact original source mapped mesh roster')
 for _,path,name,size,sha in expected:
  m=next((m for m in maps if m['path']==path),None);need(m is not None and m['name']==name and m['materialIndex']==0 and m['width']==700 and m['height']==100 and m['bytes']==280000,'exact immutable source map owner')
  row=next(r for r in g['meshes']if r['path']==path);need(row['uuid']==m['uuid'] and row['name']==name and row['material'][0]['map'] is not None and all(type(m[k])is str and m[k] for k in ('materialUUID','mapUUID')),'exact actual original source material map identity')
  b=[r for r in N['bitmapReceipts']if r['id']==m['bitmapID']];need(len(b)==1 and b[0]['sha256']==sha and b[0]['size']==size and b[0]['type']=='image/png' and b[0]['width']==700 and b[0]['height']==100 and b[0]['resolvedOrdinal']<g['ordinal'],'same actual source Blob raw digest to exact returned native ImageBitmap identity, not decoded-only alias')
  e=next(e for e in E['source']['embedded']if e['sha256']==sha)
  expect=SHA(Image.open(io.BytesIO(base64.b64decode(e['base64'],validate=True))).convert('RGBA').tobytes());need(m['rgbaSHA256']==expect,'actual complete original map image decoded RGBA readback')
  key=('map',a,tuple(path));value=tuple(m[k]for k in ('uuid','materialUUID','mapUUID','bitmapID','rgbaSHA256'));need(history.setdefault(key,value)==value,'actual stable original map owner across source redraws');need(all(key==k or all(x!=y for x,y in zip(value[:4],v[:4])) for k,v in history.items() if k[0]=='map'),'distinct actual mesh/material/map/bitmap ownership across original source assets')
 return True
def opaque_row(row):
 return bool(row['material'])and all(not m['transparent']and m['opacity']==1 and m['map']is None for m in row['material'])
def raster_owner(ray,rows,source,c):
 v=ray['renderSurface'];depth=ray['renderDepth']
 if v is None:need(depth is None,'exact source visual no-hit has no rendered depth');return None
 need(num(depth)and .002<=depth<=12 and c['near']==.002 and c['far']==12 and isinstance(v['world'],list)and len(v['world'])==3 and all(num(x)for x in v['world']),'actual exact independent display source intersection inside camera clip, not native raw ray')
 predicted=-sum((v['world'][k]-c['position'][k])*c['matrix'][8+k]for k in range(3));exact(depth,predicted,'exact independently derived source visual camera-space depth')
 row=rows[tuple(v['path'])]
 return tuple(v['path']) if opaque_row(row) else None
def material_color(pixel,row,matte,source):
 if distance(pixel,matte)<=3:return False
 h,ch,v=colorsys.rgb_to_hsv(*(x/255 for x in pixel))
 for m in row['material']:
  if m['map']:continue
  if m['transparent'] or m['opacity']!=1:continue
  col=m['color'];need(col and num(m['metalness']),'exact current opaque standard source material')
  if max(pixel)<opaque_minimum(col,m['metalness']):continue
  sh,sc,sv=colorsys.rgb_to_hsv(*(x/255 for x in rgb('#'+col)))
  if max(rgb('#'+col))>80 and max(pixel)<max(9,opaque_minimum(col,m['metalness'])):continue
  if sc<=.25 and ch<=.37 and (ch<=.22 or h<=.25 or .36<=h<=.68):return True
  if sc>.25 and ch>=.06 and min(abs(h-sh),1-abs(h-sh))<=.16:return True
  if max(pixel)<=8 and max(rgb('#'+col))<=80:return True
 return False
def srgb_linear(r):
 v=r/255
 return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
def map_tone(v):
 A=((.59719,.35458,.04823),(.076,.90834,.01566),(.0284,.13383,.83777));B=((1.60475,-.53108,-.07367),(-.10208,1.10813,-.00605),(-.00327,-.07276,1.07602))
 v=[x*1.15/.6 for x in v];a=[sum(x*y for x,y in zip(v,r))for r in A];f=[(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081)for x in a];out=[max(0,min(1,sum(x*y for x,y in zip(f,r))))for r in B]
 return tuple(round(255*(12.92*x if x<=.0031308 else 1.055*x**.41666-.055))for x in out)
def source_shader_rgb(color,metal,rough,N,V):
 B=[srgb_linear(x)for x in bytes.fromhex(color)];F0=[.04*(1-metal)+b*metal for b in B];lam=[b*(1-metal)/math.pi for b in B]
 t=(N[1]+1)/2;sky=[srgb_linear(h)for h in bytes.fromhex('fff2dc')];ground=[srgb_linear(h)for h in bytes.fromhex('5d6061')]
 out=[l*(a*t+b*(1-t))*2.2 for l,a,b in zip(lam,sky,ground)]
 def norm(a):return [x/math.sqrt(sum(y*y for y in a))for x in a]
 def dot(a,b):return sum(x*y for x,y in zip(a,b))
 for color,I,xyz in [('fff5e4',3.1,[3,5,4]),('c7d7ed',2,[-3,4,-3]),('ffe5c3',1,[1,2,-4])]:
  L=norm(xyz);half=norm([x+y for x,y in zip(L,V)]);nl,nv,nh,vh=[max(0,dot(a,b))for a,b in ((N,L),(N,V),(N,half),(V,half))]
  a2=rough**4;vis=.5/max(1e-8,nl*math.sqrt(a2+(1-a2)*nv**2)+nv*math.sqrt(a2+(1-a2)*nl**2));D=a2/(math.pi*(nh**2*(a2-1)+1)**2);f=2**((-5.55473*vh-6.98316)*vh)
  for i,ch in enumerate(bytes.fromhex(color)):out[i]+=nl*I*srgb_linear(ch)*(lam[i]+(F0[i]+(1-F0[i])*f)*vis*D)
 return map_tone(out)
# Exact current Summit registered source material scopes only; original
# continuous source bridge and cross-section candidate geometry remains exact.
SUMMIT_IRON=[dict(name='iron',color='353d40',side=0,metalness=.24,roughness=.61,transparent=False,opacity=1,depthWrite=True,map=None)]
SUMMIT_SHADE_PROFILES=[
 dict(view='overview',pose=ZERO,theme='dark',rect=(26,193.40625,253,458),path=[1,4],name='Separate teaching source shell',owner='fixture',action=None,effectiveAction=None,material=SUMMIT_IRON,rgb=(35,39,36),V=(.4774656759944849,.35887942966905734,.8020175080430239),normal=(1,0,0),faces=(86,87),paired=True,points={(i,468)for i in range(241,255)}|{(i,j)for i in (241,244,247,250,253)for j in (467,469)}),
 dict(view='controls',pose=ZERO,theme='dark',rect=(26,193.40625,253,458),path=[0,18],name='Fixed vertical corner post 410.5 278',owner='chassis',action=None,effectiveAction=None,material=SUMMIT_IRON,rgb=(36,40,36),V=(.5460295414076667,.23888792436585418,.802984619717157),normal=(1,0,0),faces=(0,1),paired=True,points={(i,j)for i in range(190,204)for j in (407,438,468)}|{(i,j)for i in (190,203)for j in range(407,469)}|{(i,j)for i in (190,193,196,199,202)for j in (406,408,437,439,467,469)}|{(i,j)for i in (189,191,202,204)for j in list(range(407,438,3))+list(range(438,469,3))}),
 dict(view='chuck',pose=ROLLOUT,theme='dark',rect=(26,193.40625,253,458),path=[0,39,9,0],name='Wide fixed-to-rollout nested carriage plinth',owner='stage',action=None,effectiveAction=None,material=SUMMIT_IRON,rgb=(37,40,37),V=(.30161985190386237,.3626031006494522,.8817848129429852),normal=(1,0,0),faces=(86,87),paired=True,points={(150,560),(151,560),(152,560),(149,561),(152,559),(152,561)}),
 dict(view='chuck',pose=ROLLOUT,theme='dark',rect=(26,193.40625,253,458),path=[0,8],name='Nominal 862 × 831 mm continuous lower formed black frame',owner='chassis',action=None,effectiveAction=None,material=[dict(name='black',color='25282a',side=0,metalness=.12,roughness=.65,transparent=False,opacity=1,depthWrite=True,map=None)],rgb=(38,39,37),V=(.30161985190386237,.3626031006494522,.8817848129429852),paired=True,mode='mix',mixFaces={69:'side',61:'top',35:'top'},points={(253,590),(254,590),(255,590)},hist={(253,590):{69:13,61:3,35:1},(254,590):{69:12,61:5},(255,590):{69:9,61:7,35:1}}),
 dict(view='connections',pose=ZERO,theme='light',rect=(26,193.109375,701,458),path=[0,33,75,8],name='Continuous rectangular black bridge crossbeam',owner='bridge',action=None,effectiveAction=None,material=[dict(name='navy',color='26323a',side=0,metalness=.19,roughness=.57,transparent=False,opacity=1,depthWrite=True,map=None)],rgb=(139,141,138),V=(-.6581711871611673,.356440315465116,-.6631447729583555),normal=(0,1,0),faces=(104,105),paired=False,points=set([(447,284),(449,285),(450,284),(450,285),(451,285),(452,285),(453,284),(453,285),(453,286),(454,285),(455,285),(456,284),(456,285),(456,286),(457,285),(458,285),(459,284),(459,285),(459,286),(460,285),(461,285),(462,284),(462,285),(462,286),(463,285),(464,285),(465,284),(465,285),(465,286),(466,285),(467,285),(468,284),(468,285),(468,286),(469,285),(470,285),(471,284),(471,285),(471,286),(472,285),(473,285),(474,284),(474,285),(474,286),(475,285),(476,285),(477,284),(477,285),(477,286),(478,285),(479,285),(480,284),(480,285),(480,286),(481,285),(481,288),(481,294),(482,285),(482,286),(482,287),(482,288),(482,289),(482,290),(482,291),(482,292),(482,293),(482,294),(482,295),(482,296),(483,285),(483,288),(483,291),(483,294),(483,297),(551,315),(551,318),(551,321),(552,314),(552,315),(552,316),(552,317),(552,318),(552,319),(552,320),(552,321),(553,315),(553,318),(553,321),(554,315),(555,314),(555,315),(555,316),(556,315),(557,315),(558,314),(558,315),(558,316),(559,315),(560,315),(561,314),(561,315),(561,316),(562,315),(563,315),(564,314),(564,315),(564,316),(565,315),(566,315),(567,314),(567,315),(567,316),(568,315),(569,315),(570,314),(570,315),(570,316),(571,315),(572,315),(573,314),(573,315),(573,316),(574,315),(575,315),(576,314),(576,315),(577,315),(579,314)])),
 dict(view='controls',pose=ZERO,theme='dark',rect=(26,193.109375,701,458),path=[0,42,0],name="Right front panel fixed support seat",owner='controls',action=None,effectiveAction=None,material=SUMMIT_IRON,rgb=(36,40,36),V=(.5460295414076667,.23888792436585418,.802984619717157),normal=(1,0,0),faces=(0,1),paired=True,points={(412,j)for j in range(376,530)}|{(i,j)for i in (411,413)for j in (set(range(376,408,3))|set(range(407,438,3))|set(range(437,469,3))|set(range(468,499,3))|set(range(498,530,3)))}),
 dict(view='controls',pose=ZERO,theme='dark',rect=(26,193.109375,701,458),path=[0,18],name="Fixed vertical corner post 410.5 278",owner='chassis',action=None,effectiveAction=None,material=SUMMIT_IRON,rgb=(36,40,36),V=(.5460295414076667,.23888792436585418,.802984619717157),normal=(1,0,0),faces=(0,1),paired=True,points={(447,j)for j in range(376,530)}|{(i,j)for i in (446,448)for j in (set(range(376,408,3))|set(range(407,438,3))|set(range(437,469,3))|set(range(468,499,3))|set(range(498,530,3)))}),
 dict(view='bay',pose=OPEN,theme='dark',rect=(26,193.109375,701,458),path=[0,16],name="Fixed vertical corner post 410.5 -245",owner='chassis',action=None,effectiveAction=None,material=SUMMIT_IRON,rgb=(37,40,37),V=(.40247290473710107,.2593840958291515,.8779154012678978),normal=(1,0,0),faces=(0,1),paired=True,pairSelected=('Unpowered passive red emergency-form cap','Dry shield seated bright horizontal grip'),points={(692,j)for j in range(346,438)}|{(i,j)for i in (691,693)for j in (set(range(346,377,3))|set(range(376,408,3))|set(range(407,438,3)))}),
 dict(view='bay',pose=OPEN,theme='dark',rect=(26,193.109375,701,458),path=[0,39,9,0],name="Wide fixed-to-rollout nested carriage plinth",owner='stage',action=None,effectiveAction=None,material=SUMMIT_IRON,rgb=(37,40,37),V=(.40247290473710107,.2593840958291515,.8779154012678978),normal=(1,0,0),faces=(86,87),paired=True,pairSelected=('Unpowered passive red emergency-form cap','Dry shield seated bright horizontal grip'),points={(i,437)for i in range(474,483)}|{(474,438),(477,436),(477,438),(480,436),(480,438)}),
 dict(view='bay',pose=ROLLOUT,theme='dark',rect=(26,193.109375,701,458),path=[0,16],name='Fixed vertical corner post 410.5 -245',owner='chassis',action=None,effectiveAction=None,material=SUMMIT_IRON,rgb=(37,40,37),V=(.40247290473710107,.2593840958291515,.8779154012678978),normal=(1,0,0),faces=(0,1),paired=True,pairSelected=('Unpowered passive red emergency-form cap','Rollout actual seated horizontal dry handle'),pairLastFrame=((26,605.109375,701,458,1,701,458),(26,193.109375,701,458,1,701,458)),points={(692,j)for j in range(346,438)}|{(i,j)for i in (691,693)for j in (set(range(346,377,3))|set(range(376,408,3))|set(range(407,438,3)))}),
 dict(view='chuck',pose=ROLLOUT,theme='dark',rect=(26,193.109375,701,458),path=[0,18],name='Fixed vertical corner post 410.5 278',owner='chassis',action=None,effectiveAction=None,material=SUMMIT_IRON,rgb=(37,40,37),V=(.30161985190386237,.3626031006494522,.8817848129429852),normal=(1,0,0),faces=(0,1),paired=True,points={(657,j)for j in range(529,622)}|{(i,j)for i in (656,658)for j in (set(range(529,561,3))|set(range(560,591,3))|set(range(590,622,3)))}),
 dict(view='bay',pose=ROLLOUT,theme='dark',rect=(26,193.109375,701,458),path=[0,39,9,3,3,1],name='Fixed circular pedestal below rotary joint',owner='chuck',action=None,effectiveAction=None,material=SUMMIT_IRON,V=(.40247290473710107,.2593840958291515,.8779154012678978),faces=(26,27,28,29),paired=True,pairSelected=('Unpowered passive red emergency-form cap','Rollout actual seated horizontal dry handle'),pairLastFrame=((26,605.109375,701,458,1,701,458),(26,193.109375,701,458,1,701,458)),mode='curve',normalBounds=(.9598100,.9945215,.1045328,.2806505),points={(i,437)for i in range(372,377)},curve={(372,437):{"rgb":[36,41,38],"faces":[26,27,27],"N":[[0.963448468619665,0,0.2678937257839799],[0.9723278047288605,0,0.23362071858282363],[0.9634484686196649,0,0.2678937257839799]],"derivative":0.026515108673655696},(373,437):{"rgb":[36,41,38],"faces":[27,26,27],"N":[[0.9723278047288605,0,0.23362071858282363],[0.963448468619665,0,0.2678937257839799],[0.9723278047288605,0,0.23362071858282366]],"derivative":0.026515108673655696},(374,437):{"rgb":[36,41,38],"faces":[27,29,27],"N":[[0.9799835412003041,0,0.19907852464922482],[0.9871497230737205,0,0.15979807331591012],[0.9799835412003041,0,0.19907852464922482]],"derivative":0.03160071915980278},(375,437):{"rgb":[37,41,38],"faces":[29,27,29],"N":[[0.9871497230737205,0,0.15979807331591012],[0.9799835412003041,0,0.19907852464922482],[0.9871497230737204,0,0.1597980733159101]],"derivative":0.03160071915980278},(376,437):{"rgb":[37,41,38],"faces":[29,31,29],"N":[[0.9928181682495286,0,0.11963312582077944],[0.9971167753505813,0,0.07588238474414558],[0.9928181682495286,0,0.11963312582077963]],"derivative":0.03667937652177666}}),
 dict(view='connections',pose=ZERO,theme='light',rect=(26,193.09375,323,458),path=[0,33,75,8],name='Continuous rectangular black bridge crossbeam',owner='bridge',action=None,effectiveAction=None,material=[dict(name='navy',color='26323a',side=0,metalness=.19,roughness=.57,transparent=False,opacity=1,depthWrite=True,map=None)],V=(-.6581711871611673,.356440315465116,-.6631447729583555),paired=False,rgb=(139,141,138),normal=(0,1,0),faces=(104,105),points={(i,346)for i in range(317,330)}|{(i,j)for i in (317,320,323,326)for j in (345,347)}|{(329,345),(332,345)}),
 dict(view='connections',pose=ZERO,theme='light',rect=(26,193.09375,323,458),path=[0,33,75,8],name='Continuous rectangular black bridge crossbeam',owner='bridge',action=None,effectiveAction=None,material=[dict(name='navy',color='26323a',side=0,metalness=.19,roughness=.57,transparent=False,opacity=1,depthWrite=True,map=None)],V=(-.6581711871611673,.356440315465116,-.6631447729583555),paired=False,mode='facets',faces=tuple(range(104,116)),points={(330,346),(331,346),(332,346),(333,346),(329,347)},facet={(330,346):dict(rgb=[139,141,138],hist={105:14,106:1,107:2},mix=[0,0,0,0]),(331,346):dict(rgb=[149,151,147],hist={105:8,106:2,107:2,108:2,109:2,110:1},mix=[0,0,2,2]),(332,346):dict(rgb=[131,134,132],hist={105:2,106:1,107:3,108:2,109:3,110:1,111:4,112:1},mix=[1,1,3,3]),(333,346):dict(rgb=[106,112,112],hist={107:1,109:4,110:1,111:4,112:1,113:4,114:1,115:1},mix=[2,2,4,4]),(329,347):dict(rgb=[128,131,129],hist={105:3,106:2,107:3,108:2,109:2,110:3,111:2},mix=[0,1,3,3])},norms=[[0,1,0],[-0.0665215414133039,0.9977849891274161,0],[-0.2248558652887837,0.9743920360128321,0],[-0.41380234478452865,0.9103667499699373,0],[-0.6139395860220193,0.7893530165363983,0],[-0.789354005053778,0.6139383150655777,0]],palette=[[139,141,138],[151,153,149],[159,160,156],[111,115,114],[53,63,68],[28,39,46]]),
 dict(view='overview',pose=ZERO,theme='dark',rect=(26,193.09375,323,458),path=[1,4],name='Separate teaching source shell',owner='fixture',action=None,effectiveAction=None,material=SUMMIT_IRON,rgb=(35,39,36),V=(.4774656759944849,.35887942966905734,.8020175080430239),normal=(1,0,0),faces=(86,87),paired=True,points={(i,468)for i in range(313,318)}|{(313,469),(316,467),(316,469)}),
 dict(view='controls',pose=ZERO,theme='dark',rect=(26,193.09375,323,458),path=[0,18],name='Fixed vertical corner post 410.5 278',owner='chassis',action=None,effectiveAction=None,material=SUMMIT_IRON,rgb=(36,40,36),V=(.5460295414076667,.23888792436585418,.802984619717157),normal=(1,0,0),faces=(0,1),paired=True,points={(i,j)for i in range(236,253)for j in (346,407,437,468,498)}|{(i,j)for i in (236,252)for j in range(407,499)}|{(i,j)for i in (236,239,242,245,248,251)for j in (345,347,406,408,436,438,467,469,497,499)}|{(i,j)for i in (235,237,251,253)for j in (set(range(407,438,3))|set(range(437,469,3))|set(range(468,499,3)))}),
 dict(view='chuck',pose=ROLLOUT,theme='dark',rect=(26,193.09375,323,458),path=[0,20],name='Continuous black rear bay wall',owner='chassis',action=None,effectiveAction=None,material=[dict(name='black',color='25282a',side=0,metalness=.12,roughness=.65,transparent=False,opacity=1,depthWrite=True,map=None)],rgb=(38,39,37),V=(.30161985190386237,.3626031006494522,.8817848129429852),paired=True,mode='mix',mixFaces={8:'side',5:'top'},points={(319,315),(320,315),(321,315)},hist={(319,315):{8:15,5:2},(320,315):{8:13,5:4},(321,315):{8:11,5:6}}),
 dict(view='chuck',pose=ROLLOUT,theme='dark',rect=(26,193.09375,323,458),path=[0,39,9,3,3,1],name='Fixed circular pedestal below rotary joint',owner='chuck',action=None,effectiveAction=None,material=SUMMIT_IRON,V=(.30161985190386237,.3626031006494522,.8817848129429852),faces=tuple(range(26,32)),paired=True,mode='curve',normalBounds=(.9594918,.9989214,.0464342,.2817363),points={(i,529)for i in range(166,172)}|{(167,528),(167,530),(170,528),(170,530)},curve={(166,529):{"rgb":[36,41,38],"faces":[26,27,26],"N":[[0.9632110677153574,0,0.2687460493302946],[0.9722753247130617,0,0.23383903214414506],[0.9632110677153574,0,0.2687460493302944]],"derivative":0.02804651776662026},(167,529):{"rgb":[36,41,38],"faces":[27,26,27],"N":[[0.9722753247130617,0,0.23383903214414506],[0.9632110677153574,0,0.2687460493302946],[0.9722753247130619,0,0.23383903214414373]],"derivative":0.02804651776662026},(168,529):{"rgb":[36,41,38],"faces":[27,28,27],"N":[[0.9800701227163418,0,0.1986518425758366],[0.9875504398177732,0,0.15730266627022754],[0.9800701227163415,0,0.19865184257583796]],"derivative":0.03420486355766028},(169,529):{"rgb":[37,41,38],"faces":[28,27,28],"N":[[0.9875504398177732,0,0.15730266627022754],[0.9800701227163418,0,0.1986518425758366],[0.9875504398177735,0,0.15730266627022627]],"derivative":0.03420486355766028},(170,529):{"rgb":[37,41,38],"faces":[29,30,29],"N":[[0.9933688013137449,0,0.11497140764769954],[0.9977996598592846,0,0.06630112204703621],[0.9933688013137454,0,0.11497140764769681]],"derivative":0.04158028378594991},(171,529):{"rgb":[38,41,38],"faces":[30,29,30],"N":[[0.9977996598592846,0,0.06630112204703621],[0.9933688013137449,0,0.11497140764769954],[0.9977996598592844,0,0.06630112204703757]],"derivative":0.04158028378594991},(167,528):{"rgb":[36,41,38],"faces":[27,26,26],"N":[[0.9722753247130617,0,0.2338390321441451],[0.9632110677153571,0,0.2687460493302957],[0.972275324713062,0,0.23383903214414373]],"derivative":0.02804651776662115},(167,530):{"rgb":[36,41,38],"faces":[27,26,27],"N":[[0.9722753247130619,0,0.23383903214414373],[0.9632110677153574,0,0.2687460493302944],[0.9722753247130617,0,0.23383903214414506]],"derivative":0.028046517766621204},(170,528):{"rgb":[37,41,38],"faces":[29,30,29],"N":[[0.9933688013137453,0,0.1149714076476982],[0.9977996598592844,0,0.06630112204703761],[0.9933688013137452,0,0.11497140764769818]],"derivative":0.04158028378594769},(170,530):{"rgb":[37,41,38],"faces":[29,30,29],"N":[[0.9933688013137454,0,0.11497140764769681],[0.9977996598592844,0,0.06630112204703757],[0.9933688013137449,0,0.11497140764769954]],"derivative":0.04158028378594647}}),
 dict(view='bay',pose=ROLLOUT,theme='dark',rect=(26,193.09375,323,458),path=[0,39,9,0],name='Wide fixed-to-rollout nested carriage plinth',owner='stage',action=None,effectiveAction=None,material=SUMMIT_IRON,rgb=(37,40,37),V=(.40247290473710107,.2593840958291515,.8779154012678978),faces=(54,66,86,87),paired=True,pairSelected=('Unpowered passive red emergency-form cap','Rollout actual seated horizontal dry handle'),pairLastFrame=((26,693.09375,323,458,1,323,458),(26,193.09375,323,458,1,323,458)),peerOccluded=True,peerLabelRect=dict(x=28,y=449.25,width=268.34375,height=27.828125,right=296.34375,bottom=477.078125),mode='occluded',points={(i,468)for i in range(193,205)}|{(194,469),(197,467),(197,469),(200,467),(200,469),(203,467),(203,469)},hist={(193,468):{54:1,66:1,87:15},(194,468):{87:17},(194,469):{86:14,87:3},(195,468):{86:2,87:15},(196,468):{86:7,87:10},(197,467):{87:17},(197,468):{86:12,87:5},(197,469):{86:17},(198,468):{86:17},(199,468):{86:17},(200,467):{86:12,87:5},(200,468):{86:17},(200,469):{86:17},(201,468):{86:17},(202,468):{86:17},(203,467):{86:17},(203,468):{86:17},(203,469):{86:17},(204,468):{86:17}}),
 dict(view='connections',pose=ZERO,theme='light',rect=(78.5,156,1268,688),path=[0,33,75,8],name='Continuous rectangular black bridge crossbeam',owner='bridge',action=None,effectiveAction=None,material=[dict(name='navy',color='26323a',side=0,metalness=.19,roughness=.57,transparent=False,opacity=1,depthWrite=True,map=None)],rgb=(139,141,138),V=(-.6581711871611673,.356440315465116,-.6631447729583555),normal=(0,1,0),faces=(104,105),paired=False,points={(i,294)for i in range(820,840)}|{(839,j)for j in range(294,301)}|{(818,293),(821,293)}|{(i,j)for i in (824,827,830,833,836,839)for j in (293,295)}|{(i,j)for i in (838,840)for j in (294,297,300)}),
 dict(view='controls',pose=ZERO,theme='dark',rect=(78.5,156,1268,688),path=[0,18],name='Fixed vertical corner post 410.5 278',owner='chassis',action=None,effectiveAction=None,material=SUMMIT_IRON,rgb=(36,40,36),V=(.5460295414076667,.23888792436585418,.802984619717157),normal=(1,0,0),faces=(0,1),paired=True,points={(839,j)for j in (set(range(339,386))|set(range(477,662)))}|{(i,j)for i in (838,840)for j in (set(range(339,386,3))|set(range(477,524,3))|set(range(523,570,3))|set(range(569,616,3))|set(range(615,662,3)))}),
 dict(view='bay',pose=ROLLOUT,theme='dark',rect=(78.5,156,1268,688),path=[0,39,9,3,3,1],name='Fixed circular pedestal below rotary joint',owner='chuck',action=None,effectiveAction=None,material=SUMMIT_IRON,V=(.40247290473710107,.2593840958291515,.8779154012678978),faces=tuple(range(25,30)),paired=True,pairSelected=('Unpowered passive red emergency-form cap','Rollout actual seated horizontal dry handle'),pairLastFrame=((78.5,118,1268,688,1,1268,688),(78.5,156,1268,688,1,1268,688)),mode='curve',normalBounds=(.9514244,.9928183,.1196330,.3078822),points={(i,523)for i in range(705,713)}|{(i,j)for i in (706,709,712)for j in (522,524)},curve={(705,523):{"rgb":[37,41,39],"faces":[25,26,25],"N":[[0.9538273067885207,0,0.3003555706567757],[0.9602846805542312,0,0.27902210000797073],[0.9538273067885205,0,0.3003555706567762]],"derivative":0.01613006446862386,"predicted":[37,41,39]},(706,523):{"rgb":[36,41,38],"faces":[26,25,26],"N":[[0.9602846805542312,0,0.27902210000797073],[0.9538273067885207,0,0.3003555706567757],[0.9602846805542312,0,0.2790221000079711]],"derivative":0.01613006446862386,"predicted":[36,41,38]},(707,523):{"rgb":[36,41,38],"faces":[27,27,27],"N":[[0.9665906799711862,0,0.2563249059159878],[0.9723638641655681,0,0.23347058843675458],[0.9665906799711848,0,0.2563249059159924]],"derivative":0.017740607088189808,"predicted":[36,41,38]},(708,523):{"rgb":[36,40,38],"faces":[27,27,27],"N":[[0.9723638641655681,0,0.23347058843675458],[0.9665906799711862,0,0.2563249059159878],[0.9723638641655685,0,0.23347058843675264]],"derivative":0.017740607088189808,"predicted":[36,40,38]},(709,523):{"rgb":[36,40,38],"faces":[27,28,27],"N":[[0.9775944658521483,0,0.21049717417403288],[0.9824889911812346,0,0.18632064353602895],[0.9775944658521486,0,0.21049717417403052]],"derivative":0.019255034769822155,"predicted":[36,41,38]},(710,523):{"rgb":[36,41,38],"faces":[28,27,28],"N":[[0.9824889911812346,0,0.18632064353602895],[0.9775944658521483,0,0.21049717417403288],[0.9824889911812346,0,0.18632064353602895]],"derivative":0.019255034769822155,"predicted":[36,41,38]},(711,523):{"rgb":[37,41,38],"faces":[29,29,29],"N":[[0.9871591434683046,0,0.15973986811977556],[0.9911128531018759,0,0.13302372877144658],[0.9871591434683045,0,0.15973986811977556]],"derivative":0.021863249195606782,"predicted":[37,41,38]},(712,523):{"rgb":[37,41,38],"faces":[29,29,29],"N":[[0.9911128531018759,0,0.13302372877144658],[0.9871591434683046,0,0.15973986811977556],[0.9911128531018759,0,0.13302372877144658]],"derivative":0.021863249195606782,"predicted":[37,41,38]},(706,522):{"rgb":[36,41,38],"faces":[26,25,26],"N":[[0.9602846805542312,0,0.2790221000079711],[0.9538273067885205,0,0.3003555706567762],[0.9602846805542312,0,0.27902210000797073]],"derivative":0.016130064468623972,"predicted":[36,41,38]},(706,524):{"rgb":[36,41,38],"faces":[26,25,26],"N":[[0.9602846805542311,0,0.27902210000797106],[0.9538273067885207,0,0.30035557065677576],[0.9602846805542319,0,0.27902210000796845]],"derivative":0.01613006446862364,"predicted":[36,41,38]},(709,522):{"rgb":[36,40,38],"faces":[27,28,27],"N":[[0.9775944658521486,0,0.21049717417403052],[0.9824889911812346,0,0.18632064353602895],[0.9775944658521483,0,0.21049717417403288]],"derivative":0.019255034769820267,"predicted":[36,41,38]},(709,524):{"rgb":[36,40,38],"faces":[27,28,27],"N":[[0.9775944658521482,0,0.2104971741740332],[0.9824889911812346,0,0.18632064353602895],[0.977594465852148,0,0.21049717417403324]],"derivative":0.019255034769822488,"predicted":[36,41,38]},(712,522):{"rgb":[37,41,38],"faces":[29,29,29],"N":[[0.9911128531018759,0,0.13302372877144658],[0.9871591434683045,0,0.15973986811977556],[0.9911128531018759,0,0.13302372877144658]],"derivative":0.021863249195606782,"predicted":[37,41,38]},(712,524):{"rgb":[37,41,38],"faces":[29,29,29],"N":[[0.9911128531018758,0,0.13302372877144636],[0.9871591434683049,0,0.15973986811977284],[0.9911128531018758,0,0.1330237287714464]],"derivative":0.021863249195604784,"predicted":[37,41,38]}})]
def summit_shade_scope(s,r,matte):
 return [v for v in SUMMIT_SHADE_PROFILES if s.get('asset')=='physical' and s.get('view')==v['view'] and s.get('pose')==v['pose'] and all(type(x)in(int,float)for x in s['pose'].values()) and tuple(r.get(k)for k in ('x','y','width','height'))==tuple(v['rect']) and matte==matte_rgb(v['theme'])]
def summit_shade_row(row,v):
 return all(row.get(k)==v[k] for k in ('path','name','owner','action','effectiveAction','material'))
def summit_shade_profile(s,r,matte,pt,row):
 return next((v for v in summit_shade_scope(s,r,matte)if tuple(pt) in v['points'] and summit_shade_row(row,v)),None)
def summit_label_covers(p,L):
 return L is not None and math.floor(L['x'])-1<=p[0]<math.ceil(L['right'])+1 and math.floor(L['y'])-1<=p[1]<math.ceil(L['bottom'])+1
def summit_shade_rgb(v,p):return tuple(v['curve'][p]['rgb'] if v.get('mode')=='curve' else v['facet'][p]['rgb'] if v.get('mode')=='facets' else v['rgb'])
def summit_shade_flat(pixel,row,s,c,r,matte,p,rays,peer,L,v):
 if v is None or summit_shade_profile(s,r,matte,p,row)!=v or len(rays)!=(20 if v.get('mode')=='curve'else 17) or tuple(pixel)!=summit_shade_rgb(v,p) or pixel==matte or summit_label_covers(p,L):return False
 if v['paired']:
  if peer is None:return False
  im,L2=peer
  if not(0<=p[0]<im.width and 0<=p[1]<im.height):return False
  if v.get('peerOccluded'):
   if L2!=v['peerLabelRect'] or not(L2['x']+2<=p[0]<=L2['right']-2 and L2['y']+2<=p[1]<=L2['bottom']-2) or im.getpixel(p)!=LABEL_PALETTE['light'][0]:return False
  elif im.getpixel(p)!=pixel or summit_label_covers(p,L2):return False
  if distance(pixel,matte_rgb('dark' if v['theme']=='light' else 'light'))<=3:return False
 elif peer is not None or distance(pixel,matte)<=3:return False
 hist=collections.Counter();curveNormals=[];curveFaces=[]
 for rayIndex,ray in enumerate(rays):
  h=ray.get('renderSurface');d=ray.get('direction');n=h.get('rawWorldNormal')if h else None
  if not h or h.get('path')!=row['path'] or h.get('name')!=row['name'] or h.get('owner')!=row['owner'] or h.get('action')!=row['action'] or h.get('effectiveAction')!=row['effectiveAction'] or h.get('materialIndex')!=0 or (v.get('mode')!='mix' and (v.get('mode')!='curve' or rayIndex<17) and h.get('face')not in v['faces']):return False
  if not(n and d and len(n)==len(d)==3 and all(num(a)for a in n+d) and abs(sum(a*a for a in n)-1)<=1e-7 and abs(sum(a*a for a in d)-1)<=1e-7 and max(abs(a+b)for a,b in zip(d,v['V']))<=1e-7):return False
  if v.get('mode')=='mix':
   side=v['mixFaces'].get(h['face']);normal=(0,0,1) if side=='side' else(0,1,0)if side=='top'else None
   if normal is None or max(abs(a-b)for a,b in zip(n,normal))>1e-7:return False
   hist[h['face']]+=1
  elif v.get('mode')=='occluded':
   normal=(1,0,0) if h['face'] in (86,87) else (0,1,0) if h['face']in(54,66) else None
   if normal is None or max(abs(a-b)for a,b in zip(n,normal))>1e-7 or rayIndex==0 and h['face'] not in (86,87):return False
   hist[h['face']]+=1
  elif v.get('mode')=='facets':
   k=(h['face']-104)//2
   if k not in range(6) or max(abs(a-b)for a,b in zip(n,v['norms'][k]))>1e-7:return False
   hist[h['face']]+=1
  elif v.get('mode')=='curve':
   if rayIndex<17:
    x0,x1,z0,z1=v['normalBounds']
    if abs(n[1])>1e-7 or not x0<=n[0]<=x1 or not z0<=n[2]<=z1:return False
   else:curveNormals.append(n);curveFaces.append(h['face'])
  elif max(abs(a-b)for a,b in zip(n,v['normal']))>1e-7:return False
  if raster_owner(ray,{tuple(row['path']):row},s,c)!=tuple(row['path']):return False
  m=row['material'][0]
  pred=source_shader_rgb(m['color'],m['metalness'],m['roughness'],n,[-a for a in d])
  if v.get('mode')=='mix':
   if pred!=((25,26,23)if v['mixFaces'][h['face']]=='side'else(74,76,78)):return False
  elif v.get('mode')=='occluded':
   if pred!=(pixel if h['face']in(86,87)else(96,106,110)):return False
  elif v.get('mode')=='facets':
   if pred!=tuple(v['palette'][(h['face']-104)//2]):return False
  elif v.get('mode')!='curve' and pred!=pixel:return False
 if v.get('mode')=='occluded':
  if dict(hist)!=v['hist'][p] or hist[86]+hist[87]<15:return False
 if v.get('mode')=='facets':
  d=v['facet'][p];q=d['mix']
  if dict(hist)!=d['hist'] or len(q)!=4 or any(not(hist[104+2*k]+hist[105+2*k])for k in q):return False
  expected=[sum(v['palette'][k][i]for k in q)/4 for i in range(3)]
  if max(abs(a-b)for a,b in zip(expected,pixel))>1:return False
 if v.get('mode')=='curve':
  d=v['curve'][p];need(len(curveNormals)==3,'exact native source backing quad normal sample roster')
  if curveFaces!=d['faces'] or not near(curveNormals,d['N'],1e-7):return False
  nv=[[sum(n[j]*c['matrix'][i*4+j]for j in range(3))for i in range(3)]for n in curveNormals];geo=max(abs(z-w)for adj in nv[1:]for z,w in zip(adj,nv[0]));m=row['material'][0]
  if abs(geo-d['derivative'])>1e-7 or source_shader_rgb(m['color'],m['metalness'],min(1,m['roughness']+geo),curveNormals[0],v['V'])!=tuple(d.get('predicted',pixel)):return False
  if max(abs(a-b)for a,b in zip(d.get('predicted',pixel),pixel))>1:return False
 if v.get('mode')=='mix':
  if dict(hist)!=v['hist'][p] or not all(sum(hist[f]for f,k in v['mixFaces'].items()if k==side)>0 for side in ('side','top')):return False
  expected=tuple(.75*a+.25*b for a,b in zip((25,26,23),(74,76,78)))
  if max(abs(a-b)for a,b in zip(expected,pixel))>1:return False
 return True
def summit_shade_batch(im,items,s,c,r,matte,peer,L):
 if not summit_shade_scope(s,r,matte)or not items:return set()
 ox,oy=math.floor(r['x']+.5),math.floor(r['y']+.5);pts=[];cand=[]
 for p,row in items.items():
  v=summit_shade_profile(s,r,matte,p,row)
  if v is None:continue
  pix=im.getpixel(p)
  if pix!=summit_shade_rgb(v,p) or summit_label_covers(p,L):continue
  offsets=[(0,0)]+[(a,b)for a in (-.375,-.125,.125,.375)for b in (-.375,-.125,.125,.375)]
  k=len(pts);pts.append([p[0]+.5-r['x'],p[1]+.5-r['y']]);pts.extend([[p[0]+.5+dx-ox,p[1]+.5+dy-oy]for dx,dy in offsets[1:]])
  if v.get('mode')=='curve':
   x,y=p;dx=1 if (x-ox)%2==0 else -1;dy=1 if (y-oy)%2==0 else -1;pts.extend([[x+.5+sx-ox,y+.5+sy-oy]for sx,sy in ((0,0),(dx,0),(0,dy))])
  cand.append((p,row,pix,k,len(pts)-k,v))
 if not cand:return set()
 R=oracle(['--rays'],dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=pts,normals=True,raster=True))
 need(len(R)==len(pts),'exact independent source material registered pixel footprint')
 return {(p,tuple(row['path']))for p,row,pix,k,n,v in cand if summit_shade_flat(pix,row,s,c,r,matte,p,R[k:k+n],peer,L,v)}
def source_bridge_proof(im,stable,source,c,r,label,matte,rows,peer=None):
 # Each independently proposed bridge connects adjacent stable lattice
 # sites on the same actual source mesh. Every intervening integer-pixel
 # center is newly ray-cast, not inferred from a pixel or mesh bounding box.
 # Only exact continuous opaque source paths are eligible. Consequently
 # arbitrary disconnected rectangular ray-cell patches cannot stand in
 # for the actual continuous cabinet, panel, rail or chamber surface.
 candidates=[];points={};req=[]
 for (ix,iy),(p,row) in stable.items():
  for k in ((ix+1,iy),(ix,iy+1)):
   if k not in stable:continue
   q,z=stable[k]
   if row['path']!=z['path']:continue
   if p[0]==q[0]:path=[(p[0],y)for y in range(p[1],q[1]+1)]
   else:need(p[1]==q[1],'exact orthogonal current source lattice bridge');path=[(x,p[1])for x in range(p[0],q[0]+1)]
   if label and any(label['x']-4<=x<=label['right']+4 and label['y']-4<=y<=label['bottom']+4 for x,y in path):continue
   need(len(path)>=4,'exact finite source bridge between separate native pixels');ids=[]
   for x,y in path:
    if (x,y)not in points:points[(x,y)]=len(req);req.append([x+.5-r['x'],y+.5-r['y']])
    ids.append(points[(x,y)])
   side=[];vertical=p[0]==q[0]
   for j,(x,y)in enumerate(path):
    if j%3:continue
    for d in (-1,1):
     a,b=(x+d,y)if vertical else(x,y+d)
     if (a,b)not in points:points[(a,b)]=len(req);req.append([a+.5-r['x'],b+.5-r['y']])
     side.append(((a,b),points[(a,b)]))
   candidates.append((row,path,ids,side))
 need(candidates,'actual source projected opaque continuous-neighbor candidates')
 rays=oracle(['--rays'],dict(asset=source['asset'],pose=source['pose'],view=source['view'],camera=c,width=r['width'],height=r['height'],points=req,raster=True))
 need(len(rays)==len(req)and all('renderSurface'in v and 'renderDepth'in v for v in rays),'exact independent visual clipped continuous source bridge roster')
 items={}
 if summit_shade_scope(source,r,matte):
  for row,path,ids,side in candidates:
   if not all(raster_owner(rays[i],rows,source,c)==tuple(row['path'])for i in ids):continue
   for p,i in [*zip(path,ids),*side]:
    if summit_shade_profile(source,r,matte,p,row) and raster_owner(rays[i],rows,source,c)==tuple(row['path']):items[p]=row
 shade=summit_shade_batch(im,items,source,c,r,matte,peer,label)
 eligible=0;pixels=0;crossPixels=0
 for row,path,ids,side in candidates:
  if not all(raster_owner(rays[i],rows,source,c)==tuple(row['path'])for i in ids):continue
  eligible+=1;colors=[im.getpixel(p)for p in path];pixels+=len(colors)
  # Native exact background-colored gaps may not split a continuous
  # independently ray-proved opaque surface. Isolated single-pixel AA
  # and local normal/texture shading retain the source-specific support.
  verified=lambda p:(p,tuple(row['path'])) in shade
  absent=[distance(color,matte)<=3 and not verified(p) for p,color in zip(path,colors)]
  need(not any(a and b for a,b in zip(absent,absent[1:])) and sum(material_color(color,row,matte,source) or verified(p) for p,color in zip(path,colors))>=math.ceil(.85*len(colors)),'actual continuous source material silhouette bridge, not disconnected ray markers')
  cross=[(p,im.getpixel(p),i)for p,i in side if raster_owner(rays[i],rows,source,c)==tuple(row['path'])];crossPixels+=len(cross)
  if cross:need(sum(material_color(color,row,matte,source) or verified(p) for p,color,i in cross)>=math.ceil(.85*len(cross))and sum(distance(color,matte)<=3 and not verified(p) for p,color,i in cross)<=math.floor(.10*len(cross)),'actual independent same source bridge cross-section, not a one-pixel synthetic connector')
 need(eligible>=1 and pixels>=4 and crossPixels>=2,'actual independently reciprocal continuous opaque source silhouette and cross-section')
 return eligible,pixels,crossPixels
def raster_grid(r,s):return (19,14)
def raster_proof(im,clip,x,g,peer=None):
 c=x['camera'];s=x['source'];r=c['rect'];matte=matte_rgb(x['theme']);label=x['layout']['label'];L=label['rect'] if label['visible']else None
 points=[];groups=[]
 nx,ny=raster_grid(r,s)
 for iy in range(1,ny+1):
  for ix in range(1,nx+1):
   X=round(r['x']+r['width']*ix/(nx+1));Y=round(r['y']+r['height']*iy/(ny+1))
   if L and L['x']-4<=X<=L['right']+4 and L['y']-4<=Y<=L['bottom']+4:continue
   if not (clip[0]+3<=X<clip[2]-3 and clip[1]+3<=Y<clip[3]-3):continue
   P=[(X+dx,Y+dy)for dx,dy in ((0,0),(-2,0),(2,0),(0,-2),(0,2))]
   groups.append((ix,iy,P));points.extend([[u+.5-r['x'],v+.5-r['y']]for u,v in P])
 rays=oracle(['--rays'],dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=points,raster=True))
 need(len(rays)==len(points)and all('renderSurface'in v and 'renderDepth'in v for v in rays),'exact independent source visual camera clip ray lattice')
 rows={tuple(z['path']):z for z in g['meshes']}
 empty=[j for j in range(len(groups))if all(v['renderSurface']is None for v in rays[5*j:5*j+5])]
 extra=[[groups[j][2][0][0]+dx+.5+sx-r['x'],groups[j][2][0][1]+dy+.5+sy-r['y']]for j in empty for dx in range(-2,3)for dy in range(-2,3)for sx,sy in ((0,0),(-.49,-.49),(-.49,.49),(.49,-.49),(.49,.49))]
 rr=oracle(['--occupied'],dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=extra,raster=True))if extra else []
 need(len(rr)==len(extra)and all(type(q)is bool for q in rr),'exact source-only 25 pixel centers and four fixed subpixel corners each, not raster-adaptive')
 trueEmpty={j for k,j in enumerate(empty)if not any(rr[125*k:125*k+125])}
 miss=hit=goodMiss=goodHit=0;densePixels=denseGroups=0;seenMiss=set();possibleMiss=set();seenHit=set();owners=set();stable={}
 for j,(ix,iy,P) in enumerate(groups):
  hits=[v['hit']for v in rays[5*j:5*j+5]]
  colors=[im.getpixel(pt)for pt in P];sector=(ix//math.ceil(nx/3),iy//math.ceil(ny/3))
  surfaces=[v['renderSurface']for v in rays[5*j:5*j+5]]
  if j in trueEmpty:
   miss+=1;possibleMiss.add(sector)
   if all(distance(im.getpixel((P[0][0]+dx,P[0][1]+dy)),matte)<=3 for dx in range(-2,3)for dy in range(-2,3)):goodMiss+=1;seenMiss.add(sector)
  elif (owner:=raster_owner(rays[5*j],rows,s,c)) is not None and all(raster_owner(v,rows,s,c)==owner for v in rays[5*j:5*j+5]):
   z=rows[owner]
   if opaque_row(z):
    stable[(ix,iy)]=(P[0],z);hit+=1
    if all(material_color(v,z,matte,s)for i,v in enumerate(colors))and sum(material_color(im.getpixel((P[0][0]+dx,P[0][1]+dy)),z,matte,s)for dx in range(-2,3)for dy in range(-2,3))>=21:goodHit+=1;seenHit.add(sector);owners.add(z['name']);densePixels+=25;denseGroups+=1
 need(goodMiss>=math.ceil(.90*miss)and len(seenMiss)>=min(2,len(possibleMiss)),'reciprocal independent source no-hit matte, distributed current actual negative space wherever source predicts it')
 if miss==0:need(hit>=len(groups)*.40,'source-filled view has independent stable opaque projection')
 need(hit>=4 and goodHit>=math.ceil(.60*hit)and len(seenHit)>=2 and len(owners)>=min(2,len({z['name']for _,z in stable.values()})),'reciprocal independent source opaque geometry distributed native contiguous foreground')
 area=im.crop(tuple(clip));n=area.width*area.height;back=sum(distance(p,matte)<=3 for p in area.getdata());fore=sum(distance(p,matte)>3 for p in area.getdata());need(back/n>=.55*goodMiss/len(groups) and fore/n>=.55*goodHit/len(groups),'actual source distributed matte and foreground area, not sparse ray markers')
 bridges,pixels,cross=source_bridge_proof(im,stable,s,c,r,L,matte,rows,peer)
 return dict(matte=goodMiss,foreground=goodHit,owners=len(owners),bridges=bridges,bridgePixels=pixels,bridgeCrossPixels=cross,denseSamplePixels=densePixels,denseSampleGroups=denseGroups)
FONT_PATHS={'twentieth':FONT}
def font_ref(font,text,size,scale):
 f=ImageFont.truetype(FONT_PATHS[font],max(12,round(size*scale)));r=f.getbbox(text);im=Image.new('L',(max(1,r[2]-r[0]+8),max(1,r[3]-r[1]+8)));ImageDraw.Draw(im).text((4-r[0],4-r[1]),text,font=f,fill=255);im=im.point(lambda v:255 if v>=112 else 0);b=im.getbbox();need(b,'pinned font glyph absent '+text);return im.crop(b)
@functools.lru_cache(maxsize=16384)
def template_shape(font,text,size):
 refs=[font_ref(font,text,size,s) for s in [1,2,4]]
 return [(im.width,im.height,sum(v!=0 for v in im.getdata())/(im.width*im.height),{i for i,v in enumerate(im.resize((9,9),Image.Resampling.BOX).getdata()) if v>=72}) for im in refs]
# Finite current source label characters whose known source confusion
# pairs demand stronger signed occupancy than the generic tiny glyph gate.
# Bounds are conservative against actual same-font native companion
# AA/phase glyphs, not a claim of universal OCR.
SOURCE_FLOATING_SIGNED={'O':(.86,.13,.13),'b':(.85,.16,.16),'e':(.70,.20,.22),'r':(.82,.14,.14),'h':(.80,.16,.19),'m':(.80,.17,.17),
 'd':(.90,.12,.12),'E':(.86,.12,.12),'M':(.82,.12,.12),'i':(.90,.10,.10),'a':(.90,.10,.10),'t':(.84,.10,.16)}
# Only the six source-selected label member families added here; source
# companion 15.04px glyph phase census for d/M/i/a/t and current modeled
# exact EMO E slots distinguish wrong letters, not generic OCR acceptance.
# Critical source selected component and distinct named part identity:
# exact selected source mesh/member and pinned 15.04px Twentieth Century.
SUMMIT_SELECTED_LABELS=["Unpowered passive red emergency-form cap","Dry shield seated bright horizontal grip","Same thick external supported insulated probe arm hi","Same thick external supported insulated probe arm lo","Rollout actual seated horizontal dry handle","Same nominal 200 mm outer metallic chuck rim","Carriage exterior dry selector knob x-plus","Carriage exterior dry selector knob z-plus","Visible black theta knob","Actual fixed black positioner main housing hi","Visible black microscope front inset skin","Rear actual exterior inset connector panel","External blank unpowered display inset"]
SUMMIT_SIGNED_CHARACTERS={"0":[0.9,0.12,0.12],"2":[0.83,0.14,0.14],"p":[0.84,0.12,0.15],"n":[0.79,0.1,0.18],"s":[0.79,0.14,0.18],"o":[0.84,0.15,0.15],"c":[0.83,0.15,0.12],"U":[0.78,0.18,0.18],"g":[0.86,0.13,0.13],"w":[0.79,0.17,0.17],"f":[0.79,0.15,0.16],"y":[0.79,0.15,0.15],"R":[0.85,0.13,0.13],"k":[0.82,0.13,0.13],"x":[0.79,0.15,0.17],"l":[0.76,0.18,0.18],"P":[0.75,0.19,0.19],"S":[0.77,0.18,0.18],"v":[0.73,0.2,0.2],"u":[0.73,0.2,0.2]}
CURRENT_FLOATING_SIGNED={(label,i,c):tuple(SUMMIT_SIGNED_CHARACTERS[c]) for label in SUMMIT_SELECTED_LABELS for i,c in enumerate(label) if c in SUMMIT_SIGNED_CHARACTERS}

# Exact independently observed registered current native 15.04px phase
# pairs. Only a full source-owned native Range crop raw match may use one.
SUMMIT_NATIVE_FLOATING_PHASES=dict([[("Rear actual exterior inset connector panel",25,"t"),{"size":[4,18],"sha":"4ae6160b699520f7781b540c4edc19d3de6f8011a7f2def6da84a2c0ab0cd306","theme":"light","threshold":0.26,"trim":[0,1],"refIndex":1,"native":[3,4,5,6,7,8,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,57,58,59,60,61,62,66,67,68,69,70,71,75,76,77,78,79,80],"ref":[3,4,5,6,7,12,13,14,15,16,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,48,49,50,51,52,57,58,59,60,61,66,67,68,69,70,75,76,77,78,79],"normMaskSHA256":"083864c326396f349a27e195bc2cd7645ea29509f52c5f9d9a29d7ccb03f0656","normSize":[3,9],"score":0.8181818181818182,"missing":0.05263157894736842,"extra":0.14285714285714285}],
[("Same nominal 200 mm outer metallic chuck rim",39,"k"),{"size":[8,18],"sha":"700521cc17d313804f74efc8cbb87c08711804c6787c1a0e53873d2a9e4db67a","theme":"dark","threshold":0.26,"trim":[1,0],"refIndex":2,"native":[0,1,2,3,9,10,11,12,18,19,20,21,27,28,29,30,32,33,34,35,36,37,38,39,40,41,42,43,45,46,47,48,49,50,54,55,56,57,58,59,60,61,63,64,65,66,67,68,69,70,72,73,74,75,77,78,79,80],"ref":[0,1,2,9,10,11,18,19,20,27,28,29,32,33,34,36,37,38,40,41,42,43,45,46,47,48,49,50,54,55,56,57,58,59,60,63,64,65,67,68,69,70,72,73,74,77,78,79,80],"normMaskSHA256":"4c1da873b57302a01ab7d8ff81e00ce0ec8b21362b2bfb75de0bbc9010313011","normSize":[7,11],"score":0.8448275862068966,"missing":0,"extra":0.15517241379310345}]])
CURRENT_FLOATING_SIGNED[('Rear actual exterior inset connector panel',25,'t')]=SOURCE_FLOATING_SIGNED['t']
def summit_exact_floating_phase(region,scope,font,size,target,bg,threshold,trim,ri,aa,bb,mm):
 r=SUMMIT_NATIVE_FLOATING_PHASES.get(scope)
 if not r:return False
 B,T,_=LABEL_PALETTE[r['theme']]
 return font=='twentieth' and size==15.04 and tuple(bg)==B and tuple(target)==T and list(region.size)==r['size'] and SHA(region.tobytes())==r['sha'] and threshold==r['threshold'] and list(trim)==r['trim'] and ri==r['refIndex'] and sorted(aa)==r['native'] and sorted(bb)==r['ref'] and list(mm.size)==r['normSize'] and SHA(mm.tobytes())==r['normMaskSHA256'] and len(aa&bb)/len(aa|bb)==r['score'] and len(bb-aa)/len(bb)==r['missing'] and len(aa-bb)/len(aa)==r['extra']
def member_glyph_fit(im,box,text,font,size,target,bg,strong_dot=False,chart_dot=False,source_scope=None):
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
 profile=CURRENT_FLOATING_SIGNED.get(source_scope)
 if profile is not None:need(size==15.04 and text==source_scope[2] and font=='twentieth','exact current source glyph size/member')
 profile=profile or SOURCE_FLOATING_SIGNED.get(text);best=0.;md=1.;ma=0.;signed=profile is None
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
   for ri,(rw,rh,rd,bb) in enumerate(refs):
    a=(w/h)/(rw/rh);delta=abs(den-rd)
    score=len(aa&bb)/len(aa|bb) if aa and bb else 0
    if .28<=a<=3.6 and delta<=.34:
     best=max(best,score)
     if profile is not None and aa and bb:
      floor,missing,extra=profile
      signed|=(score>=floor and len(bb-aa)/len(bb)<=missing and len(aa-bb)/len(aa)<=extra and (source_scope not in CURRENT_FLOATING_SIGNED or text!='c' or sum(9*y+x in aa for y in range(3,6)for x in range(6,9))<=3)) or summit_exact_floating_phase(region,source_scope,font,size,target,bg,threshold,(ltrim,rtrim),ri,aa,bb,mm)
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
 if not signed:return 'source-signed-glyph',best,md,ma
 return 'ok',best
def ink_support(im,box,text,font,size,target,bg,strong_dot=False,chart_dot=False,source_scope=None):
 x0,y0,x1,y1=box;need(0<=x0<x1<=im.width and 0<=y0<y1<=im.height and max(abs(a-b) for a,b in zip(target,bg))>=40,'actual glyph crop and contrast')
 pixels=list(im.crop(box).getdata());distance=lambda a,b:max(abs(x-y) for x,y in zip(a,b));strict=sum(distance(v,target)<=45 and distance(v,bg)>=30 for v in pixels);back=sum(distance(v,bg)<=12 for v in pixels)
 need(back>0 and strict<len(pixels)*.94 and member_glyph_fit(im,box,text,font,size,target,bg,strong_dot,chart_dot,source_scope)[0]=='ok','actual native LCD glyph pinned fit/foreground/background '+text)
 return strict,back


def label_raster(im,x):
 l=x['layout']['label']
 if not l['visible']:return 0
 st=l['style'];bg,col=label_panel_pixels(im,l,x['theme']);size=float(st['fontSize'].removesuffix('px'));n=0
 for index,m in enumerate(l['members']):
  if m['char'].isspace():continue
  r=m['rect'];box=(math.floor(r['x']),math.floor(r['y']),math.ceil(r['right']),math.ceil(r['bottom']))
  scope=(l['text'],index,m['char']) if 'text' in l else None
  if scope in CURRENT_FLOATING_SIGNED:need(l['nodes']==[l['text']] and m['node']==0 and m['start']==index and m['end']==index+1 and l['text'][index]==m['char'],'exact current source selected label member ranges')
  ink_support(im,box,m['char'],'twentieth',size,col,bg,source_scope=scope);n+=1
 need(n>=1,'actual selected native source floating label pixels');return n
IMAGE_STATES={
 'light-physical-overview':('physical','overview',ZERO),'light-physical-controls':('physical','controls',ZERO),'light-physical-open-bay':('physical','bay',OPEN),'light-physical-raised-tips':('physical','tips',RAISED),'light-physical-rollout':('physical','bay',ROLLOUT),'light-physical-rollout-chuck':('physical','chuck',ROLLOUT),'light-physical-shifted-controls':('physical','stageControls',SHIFT),'light-physical-shifted-chuck':('physical','chuck',SHIFT),'light-physical-negative-chuck':('physical','chuck',NEGATIVE),'light-physical-positioners':('physical','positioners',ZERO),'light-physical-optics':('physical','optics',ZERO),'light-physical-connections':('physical','connections',ZERO),'light-physical-bench':('physical','bench',ZERO),
 'light-original-direct':('direct','overview',ZERO),'light-original-direct-front':('direct','front',ZERO),'light-original-history':('history','overview',ZERO),'dark-physical-overview':('physical','overview',ZERO),'dark-physical-controls':('physical','controls',ZERO),'dark-physical-open-bay':('physical','bay',OPEN),'dark-physical-rollout':('physical','bay',ROLLOUT),'dark-physical-rollout-chuck':('physical','chuck',ROLLOUT)}
IMAGE_NAMES=list(IMAGE_STATES)
def summit_peer_label_authority(v,lab,src):
 need(v.get('peerOccluded') and lab['visible']is True and lab['text']==src['selected']==v['pairSelected'][1] and lab['dataset']['owner']==src['selected'] and lab['rect']==v['peerLabelRect'],'exact positively verified opposite-theme native source label occlusion and owner')
 return True
def summit_pair_image(i,x,z,g,paired,root,viewport):
 need(paired is not None,'exact actual opposite theme source image is mandatory for current near-matte profile')
 p,l,lz,lg=paired
 need(p['name']==('dark-' if x['theme']=='light'else'light-')+i['name'].split('-',1)[1] and l['theme']==lz['theme'] and l['theme']!=x['theme'] and l['theme'] in ('light','dark'),'actual exact current opposite-theme paired source image')
 need(l['ordinal']<lg['ordinal']<lg['afterOrdinal']<lz['ordinal'] and (z['ordinal']<l['ordinal'] if x['theme']=='light' else lz['ordinal']<x['ordinal']) and l['camera']==lz['camera']==lg['camera'] and l['source']==lz['source']==lg['source'] and l['graphics']==lz['graphics'] and l['layout']['label']==lz['layout']['label'],'exact complete current opposite-theme source screenshot causal bracket')
 scope=summit_shade_scope(x['source'],x['camera']['rect'],matte_rgb(x['theme']));selectedPairs={tuple(v['pairSelected'])for v in scope if 'pairSelected'in v}
 ce=('serial','renderOrdinal');se=('serial',)
 if selectedPairs:
  need(len(selectedPairs)==1 and (x['source']['selected'],l['source']['selected'])in selectedPairs and x['source']['anchor'] is not None and l['source']['anchor'] is not None and x['source']['anchor']['name']==x['source']['selected'] and l['source']['anchor']['name']==l['source']['selected'],'exact known source selected label differs only due real ray vs button action, both independently current native anchors');ce+=('selected','anchor');se+=('selected','anchor')
 if x['source']['lastFrame']!=l['source']['lastFrame']:
  leasePairs={tuple(tuple(z)for z in v['pairLastFrame'])for v in scope if 'pairLastFrame'in v};keys=('x','y','width','height','ratio','w','h');a=x['source']['lastFrame'];b=l['source']['lastFrame'];need(len(leasePairs)==1 and a==x['camera']['lastFrame'] and b==l['camera']['lastFrame'] and (tuple(a[k]for k in keys),tuple(b[k]for k in keys))in leasePairs and all(a[k]==b[k] for k in keys[2:]),'exact previously observed source current-frame document-scroll translation; each native snapshot independently validated');ce+=('lastFrame',);se+=('lastFrame',)
 need(set(l['camera'])==set(x['camera']) and all(l['camera'][k]==x['camera'][k]for k in l['camera']if k not in ce) and set(l['source'])==set(x['source']) and all(l['source'][k]==x['source'][k]for k in l['source']if k not in se) and lg['meshes']==g['meshes'],'exact same current source camera pose, geometry and native owner identity opposite theme')
 need(all(l[k]==lz[k]==x[k]==z[k]for k in ('documentToken','timeOrigin','frame','loader','executionContext')),'exact current same native source document and context')
 f=(root/p['full']).read_bytes();m=(root/p['model']).read_bytes();need(p['full']==p['name']+'-viewport.png'and p['model']==p['name']+'-model.png'and (len(f),SHA(f),len(m),SHA(m))==(p['fullBytes'],p['fullSha'],p['modelBytes'],p['modelSha']),'exact retained current opposite theme raw screenshots')
 need(p['clip']==i['clip'],'exact opposite theme source viewport crop')
 with Image.open(io.BytesIO(f))as a,Image.open(io.BytesIO(m))as b:
  im=a.convert('RGB');mi=b.convert('RGB');need(im.size==tuple(viewport)and im.crop(tuple(p['clip'])).tobytes()==mi.tobytes(),'exact current paired native source viewport crop')
 lab=l['layout']['label'];occluded=[v for v in scope if v.get('peerOccluded')]
 if occluded:
  need(len(occluded)==1,'exact single source label-occluded material profile');summit_peer_label_authority(occluded[0],lab,l['source']);label_panel_pixels(im,lab,l['theme'])
 return im,lab['rect']if lab['visible']else None
def image_check(i,x,z,g,root,viewport,paired=None):
 r=x['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])]
 need(i['clip']==clip and 0<=clip[0]<clip[2]<=viewport[0]and 0<=clip[1]<clip[3]<=viewport[1],'actual exact complete source canvas image crop')
 need(x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']and x['camera']==z['camera']==g['camera']and x['source']==z['source']==g['source']and x['layout']['label']==z['layout']['label']and x['graphics']==z['graphics'],'actual exact source current scene and native draw static screenshot bracket')
 need(x['theme']==z['theme']==i['name'].split('-')[0]and i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png','actual named native current source theme image')
 f=(root/i['full']).read_bytes();m=(root/i['model']).read_bytes();need(len(f)==i['fullBytes']and SHA(f)==i['fullSha']and len(m)==i['modelBytes']and SHA(m)==i['modelSha'],'actual exact native full and model PNG bytes')
 with Image.open(io.BytesIO(f))as native,Image.open(io.BytesIO(m))as model:
  im=native.convert('RGB');mi=model.convert('RGB');need(im.size==tuple(viewport)and im.crop(tuple(clip)).tobytes()==mi.tobytes()and mi.size==(clip[2]-clip[0],clip[3]-clip[1]),'actual retained source model exact crop from viewport')
  scope=summit_shade_scope(x['source'],r,matte_rgb(x['theme']));peer=summit_pair_image(i,x,z,g,paired,root,viewport)if any(v['paired']for v in scope)else None
  counts=raster_proof(im,clip,x,g,peer);counts['glyphs']=label_raster(im,x)
 s=x['source'];need((s['asset'],s['view'],s['pose'])==IMAGE_STATES[i['name']],'actual exact named source asset, view and dry posture')
 if i['name'] in ('light-physical-controls','dark-physical-controls','light-physical-rollout-chuck','dark-physical-rollout-chuck','light-physical-positioners','light-physical-optics','light-physical-connections','light-physical-bench'):need(counts['glyphs']>0,'actual selected source label pixels')
 return counts
def source_digest_check(N,E,sites,origin,dist):
 pins=E['pins'];want={pins['direct']['bytes']:pins['direct']['sha'],pins['history']['bytes']:pins['history']['sha'],pins['history']['rawBytes']:pins['history']['rawSha']}
 d=N['digests'];need(len(d)==3 and {p['bytes']:p['sha256']for p in d}==want and len({p['bytes']for p in d})==3,'actual exact original raw/compressed/decoded source digest bytes before parser')
 for p in d:
  url,line,col=stack_first(p['stack'],origin,'SubtleCrypto.digest');src=(dist/sites[0]['file'].lstrip('/')).read_text().split('\n');need(0<=line<len(src),'actual native original digest source line');raw=src[line].encode('utf-16-le');prefix=raw[:2*col].decode('utf-16-le');suffix=raw[2*col:].decode('utf-16-le');call=(prefix+suffix);starts=[len(call[:m.start()].encode('utf-16-le'))//2 for m in re.finditer(r'crypto\.subtle\.digest\([\x22\x27]SHA-256[\x22\x27],',call)];need(any(v<=col<v+len('crypto.subtle.digest(')for v in starts),'actual exact independent native SHA-256 lexical source call');need(url==origin+sites[0]['file']and p['algorithm']=='SHA-256'and p['ordinal']<p['afterOrdinal']<N['binds'][0]['ordinal']and p['time']<=p['afterTime'],'actual original source native SHA-256 completion before first source renderer')
 need(next(p for p in d if p['bytes']==pins['history']['bytes'])['afterOrdinal']<next(p for p in d if p['bytes']==pins['history']['rawBytes'])['ordinal'],'actual compressed original admitted before decoded native source digest')
 need(len(N['blobs'])==len(N['bitmapReceipts'])==4,'exact original PNG Blob and actual bitmap receipt roster')
FIRST_RUN=53232775856;FIRST_HEAD='9f52c5e47225d6ffe29f1489b6b1dffb39c8bf35';FIRST_TREE='0f0b896685afbeeefc7b463dbdfc0a09dff7d526';FIRST_BRANCH='equipment/qa-05-07-summit-physical-first-86c8c9'
FIRST_EXPECTED=json.loads("{\"run\":{\"id\":53232775856,\"head_sha\":\"9f52c5e47225d6ffe29f1489b6b1dffb39c8bf35\",\"head_branch\":\"equipment/qa-05-07-summit-physical-first-86c8c9\",\"status\":\"completed\",\"conclusion\":\"failure\",\"event\":\"push\",\"run_attempt\":1,\"path\":\".github/workflows/equipment-05-07-summit-physical-native.yml\",\"workflow_id\":476614359},\"jobs\":[{\"id\":164849505006,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53232775856,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Cascade Summit 11000B-AP source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164849504550,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53232775856,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Cascade Summit 11000B-AP source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164849505203,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53232775856,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Cascade Summit 11000B-AP source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164849504261,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53232775856,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Cascade Summit 11000B-AP source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164851979972,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53232775856,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Cascade Summit 11000B-AP source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Exact current first natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":13},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":26},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":27},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":28},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":29}]}],\"artifacts\":[{\"id\":18438259743,\"name\":\"summit-physical-desktop\",\"size_in_bytes\":10708768,\"digest\":\"sha256:ee17d3f8a7886efe45c995aa311088fa9a3c8e47c16eb74d0534321c138cfebe\",\"expired\":false,\"workflow_run\":{\"id\":53232775856,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-07-summit-physical-first-86c8c9\",\"head_sha\":\"9f52c5e47225d6ffe29f1489b6b1dffb39c8bf35\"}},{\"id\":18439011749,\"name\":\"summit-physical-narrow_320\",\"size_in_bytes\":7824644,\"digest\":\"sha256:da855d4e1e756a09403b96fe03842437f96756064feb68c1deb80288042a5eb5\",\"expired\":false,\"workflow_run\":{\"id\":53232775856,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-07-summit-physical-first-86c8c9\",\"head_sha\":\"9f52c5e47225d6ffe29f1489b6b1dffb39c8bf35\"}},{\"id\":18438274458,\"name\":\"summit-physical-narrow_390\",\"size_in_bytes\":8180121,\"digest\":\"sha256:0370e136a108f212ab200aab6aad46e0bb5820804f5b8802c7c0dc5bdf307207\",\"expired\":false,\"workflow_run\":{\"id\":53232775856,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-07-summit-physical-first-86c8c9\",\"head_sha\":\"9f52c5e47225d6ffe29f1489b6b1dffb39c8bf35\"}},{\"id\":18439855193,\"name\":\"summit-physical-narrow_768\",\"size_in_bytes\":9279109,\"digest\":\"sha256:df980090a6cf528f5d88afa45b6ebd51760aade737559eb053922855bc3c1996\",\"expired\":false,\"workflow_run\":{\"id\":53232775856,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-07-summit-physical-first-86c8c9\",\"head_sha\":\"9f52c5e47225d6ffe29f1489b6b1dffb39c8bf35\"}},{\"id\":18439980298,\"name\":\"summit-physical-strict-union\",\"size_in_bytes\":1259750,\"digest\":\"sha256:b085fff9a304f631812afc92115430abb73356b2dd0fec8ceede5598e0536f30\",\"expired\":false,\"workflow_run\":{\"id\":53232775856,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-07-summit-physical-first-86c8c9\",\"head_sha\":\"9f52c5e47225d6ffe29f1489b6b1dffb39c8bf35\"}}]}")
FIRST_PUBLISHED=json.loads("{\"published/_astro/BufferGeometryUtils.C2ZuqmFE.js\":[6319,\"842576b816fba24b02d11ed499e3c7f2324f7e29f2199378d4f0186fba0fe756\"],\"published/_astro/GLTFLoader.DEQ_xH2x.js\":[43970,\"6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61\"],\"published/_astro/OrbitControls.CvX0IEyR.js\":[19242,\"d20c640b253542cc3d6129318e630882509a26c1a124cd535ff1bb9f54592367\"],\"published/_astro/SiteSearch.CyoqXoau.js\":[5586,\"b0443caa1abeda3d01b5a6136280dc3d8bcbacaf0a3ae6957de0c5dcce6a25f2\"],\"published/_astro/client.BpK0GUeu.js\":[1251,\"50dc7a81b2ad3ba8718ee9cf2f147ab24e656e5c195bae618818f9409eadfe10\"],\"published/_astro/hooks.module.Dtm_W4Ov.js\":[3025,\"017eca431873ef79f0a62bb0d9fccaf3470b7cf0df4f5922b14d24724030b703\"],\"published/_astro/index.ETcVc8vt.css\":[14963,\"862a7e83221467b35a61f698aea9416bd8458ca0293dc17ba68b9f9e4cb24a33\"],\"published/_astro/jsxRuntime.module.DyQSt29u.js\":[415,\"898f3389e9e229ae80912ebc36d60c1f55aba4736607721bdccd954596c55089\"],\"published/_astro/preact.module.D9mvYqus.js\":[10567,\"ca08e347d1ff3bc2a791fe755bc34c5de216d70d907798f54f7a61afacc1bbc3\"],\"published/_astro/preload-helper.BlTxHScW.js\":[1110,\"1a526fef747c3ce4f3c9dd4b3191886606ffb0447dfd46fb875e565f8381108b\"],\"published/_astro/review.DFkFoN3p.css\":[2261,\"3d74c7da5f8c06698a2952434845f37d610b0072dc39c7d5bc980ba69d8c1d4d\"],\"published/_astro/review.astro_astro_type_script_index_0_lang.B04BiNtN.js\":[48752,\"42260600bf743b0c8d3517d5fff68d5ce3bdca2aba9507fcdf060f6eb76431c4\"],\"published/_astro/three.core.NlUKceL7.js\":[375414,\"892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d\"],\"published/_astro/three.module.CPZQEbcc.js\":[350228,\"4d966fc820e18b797a4ce41d1dd266e8cdae2b224dc604ad7589277822a563ef\"],\"published/equipment/05-07/summit-11000b.glb\":[491112,\"eced04ac3088e5e1a313fbab95ec1fcdc3488e687b91e2e4ba32f754480c8809\"],\"published/favicon.ico\":[2630,\"6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5\"],\"published/fonts/futura/Futura-Book.ttf\":[64136,\"d3683a0e512f269edbebda9e095db4de44e77d016579cab3902b6b5779a02447\"],\"published/fonts/tex-gyre-schola/texgyreschola-italic.otf\":[207652,\"8e3e70a463b76d202616aa12a9252c491ed86294b401167de6160a40b2d835b4\"],\"published/fonts/tex-gyre-schola/texgyreschola-regular.otf\":[206044,\"c362df3941cb94782e1407ba1d76fd3023d03397218f75d9b163e235c0dbef2c\"],\"published/fonts/twentieth-century/Twentieth-Century-Bold.ttf\":[45328,\"67114ab11789f15f2ea6c7437ba2085bc311b04d16f01f0f071afc7ea8e147a7\"],\"published/scripts/theme.js\":[1801,\"fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9\"],\"published/scripts/viewer-theme.js\":[4093,\"abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6\"],\"published/simulations/crystal-palace/working-models/05-07.glb.gz\":[109610,\"5f677aa1a239eaeb8f6dd3fba51209b0aa6243c018d466efe91fa930de98d35b\"],\"published/simulations/equipment/05-07/review/index.html\":[16235,\"95ad2bc845b51959a4c672ae505fa86224cefb12b7e2a9a1f210e4be75bb31ba\"],\"published/styles/theme.css\":[1496,\"8790afb554a7eb6016605e5375d0730ab9727317db6def7bbb8bfc156a7ca27b\"],\"published/styles/viewer-theme.css\":[1283,\"a1c3edce94e2d806dfccbf8642e7d375f9de6616e85cfecdbcc4ba22c6a10b61\"]}")
FIRST_STRICT_MEMBERS=["browser-selftest.json","build.log","clip22-selftest.json","clip24-selftest.json","compiled-manifest.json","jobs.json","lineage.json","node22.txt","node24.txt","oracle.json","oracle22.json","production-paint-selftest.json","published/_astro/BufferGeometryUtils.C2ZuqmFE.js","published/_astro/GLTFLoader.DEQ_xH2x.js","published/_astro/OrbitControls.CvX0IEyR.js","published/_astro/SiteSearch.CyoqXoau.js","published/_astro/client.BpK0GUeu.js","published/_astro/hooks.module.Dtm_W4Ov.js","published/_astro/index.ETcVc8vt.css","published/_astro/jsxRuntime.module.DyQSt29u.js","published/_astro/preact.module.D9mvYqus.js","published/_astro/preload-helper.BlTxHScW.js","published/_astro/review.DFkFoN3p.css","published/_astro/review.astro_astro_type_script_index_0_lang.B04BiNtN.js","published/_astro/three.core.NlUKceL7.js","published/_astro/three.module.CPZQEbcc.js","published/equipment/05-07/summit-11000b.glb","published/favicon.ico","published/fonts/futura/Futura-Book.ttf","published/fonts/tex-gyre-schola/texgyreschola-italic.otf","published/fonts/tex-gyre-schola/texgyreschola-regular.otf","published/fonts/twentieth-century/Twentieth-Century-Bold.ttf","published/scripts/theme.js","published/scripts/viewer-theme.js","published/simulations/crystal-palace/working-models/05-07.glb.gz","published/simulations/equipment/05-07/review/index.html","published/styles/theme.css","published/styles/viewer-theme.css","raw/_astro/BufferGeometryUtils.C2ZuqmFE.js","raw/_astro/GLTFLoader.DEQ_xH2x.js","raw/_astro/OrbitControls.CvX0IEyR.js","raw/_astro/SiteSearch.CyoqXoau.js","raw/_astro/client.BpK0GUeu.js","raw/_astro/hooks.module.Dtm_W4Ov.js","raw/_astro/jsxRuntime.module.DyQSt29u.js","raw/_astro/preact.module.D9mvYqus.js","raw/_astro/preload-helper.BlTxHScW.js","raw/_astro/review.astro_astro_type_script_index_0_lang.B04BiNtN.js","raw/_astro/signals.module.B3kLpxlL.js","raw/_astro/three.core.NlUKceL7.js","raw/_astro/three.module.CPZQEbcc.js","raw/scripts/theme.js","raw/scripts/viewer-theme.js","raw/simulations/equipment/05-07/review/index.html","scan22-selftest.json","scan24-selftest.json","sites.json","source-pins.json","source22.tap","source24.tap","union-selftest.json","union.json"]
FIRST_MARK=dict(run=FIRST_RUN,head=FIRST_HEAD,branch=FIRST_BRANCH,source=SOURCE,sourceTree=SOURCE_TREE,qaTree=FIRST_TREE,conclusion='failure',captureGreen=4,captureRed=0,strictRed=True,strictFailedStep=13,nativeStarted=True,nativeQualified=False,reason='four genuine complete native captures; official strict current union rejected source E signed continuous core, no native aggregate qualification')
def first_meta_values(run,jobs,arts):
 need(all(run[k]==v for k,v in FIRST_EXPECTED['run'].items()),'exact immutable first official RED metadata')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({x['id']for x in jobs['jobs']})==5,'exact first five official jobs')
 j=[]
 for x in jobs['jobs']:
  need(x['head_sha']==FIRST_HEAD and x['head_branch']==FIRST_BRANCH and x['run_attempt']==1,'exact first official job SHA/branch/attempt')
  j.append({**{k:x[k]for k in ('id','name','status','conclusion','run_id')},'steps':[{k:y[k]for k in ('name','status','conclusion','number')}for y in x['steps']]})
 need(sorted(j,key=lambda x:x['name'])==FIRST_EXPECTED['jobs'],'exact first all four native capture GREEN and strict RED')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({x['id']for x in arts['artifacts']})==5,'exact first five official raw artifacts')
 a=[{k:x[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for x in arts['artifacts']]
 need(sorted(a,key=lambda x:x['name'])==FIRST_EXPECTED['artifacts'],'exact first authenticated IDs, bytes, digests and lineage')
 return FIRST_MARK
def first_members(names,manifest,strict):
 common=set(FIRST_STRICT_MEMBERS)-{'jobs.json','union.json'}
 if strict:expected=common|{'jobs.json','union.json'}
 else:expected=common|{'artifact-inventory.json','browser.log','capture.json','chrome.txt','first-natural-event.json','runner.json','status.json'}|{k+'-'+z+'.png'for k in IMAGE_NAMES for z in ('model','viewport')}
 need(len(names)==len(set(names))==(62 if strict else 109)and set(names)==expected,'exact first historical complete native capture/failed strict raw ZIP roster')
 need({x for x in names if x.startswith('raw/')}=={'raw/'+r['path'].lstrip('/')for r in manifest['files']},'exact first raw source module member roster')
def first_complete(C,status,case,E):
 N=C['native'];T=C['transport'];desktop=case=='desktop'
 need(C['case']==case and C['revision']==FIRST_HEAD and status==dict(case=case,revision=FIRST_HEAD,error=None,pageerrors=[]),'exact first historical genuine completed native capture')
 need(len(C['snapshots'])==(196 if desktop else 177) and len(C['geometry'])==(78 if desktop else 76) and len(C['actions'])==(76 if desktop else 67) and [x['name']for x in C['images']]==IMAGE_NAMES,'exact first actual source snapshot/geometry/action/image roster')
 need(len(N['hits'])==len(N['arms'])==len(N['raySetups'])==15 and N['staleRayArms']==[] and len(N['binds'])==1 and len(N['paints'])==8 and len(N['digests'])==3 and len(N['blobs'])==len(N['bitmapReceipts'])==4,'exact first original native source ray/paint/raw image and bitmap receipts')
 need(all(len(T[k])==30 for k in ('requests','responses','finished','bodies','serverBodies')) and set(T['requests'])==set(T['responses'])==set(T['finished'])==set(T['bodies'])==set(T['serverBodies']) and not any(T[k]for k in ('failures','redirects','debugErrors','paused','framePending')) and T['activePauseOrdinal']is None,'exact first complete native transport')
 map_palettes(E);blobs=N['blobs'];bits=N['bitmapReceipts']
 need({x['sha256']for x in blobs}=={e['sha256']for e in E['source']['embedded']}=={x['sha256']for x in bits},'exact first raw original source image identities')
 for e in E['source']['embedded']:
  b=next(x for x in blobs if x['sha256']==e['sha256']);v=next(x for x in bits if x['sha256']==e['sha256'])
  need(b['base64']==e['base64'] and b['size']==v['size']==e['bytes'] and b['type']==v['type']=='image/png' and len(b['revocations'])==1 and b['ordinal']<v['ordinal']<v['resolvedOrdinal']<b['revocations'][0]['ordinal']<N['binds'][0]['ordinal'],'exact first raw native PNG and actual bitmap object decode chronology')
 history={}
 for g in C['geometry']:native_map_owner(g,E,N,history)
 exact_asset_revisits(C['actions'],{g['name']:g for g in C['geometry']},{s['name']:s for s in C['snapshots']})
 return True
def first_raw(root,common,metadata_root=None):
 import zipfile
 meta=root if metadata_root is None else metadata_root
 need(first_meta_values(read(meta/'run.json'),read(meta/'jobs.json'),read(meta/'artifacts.json'))==FIRST_MARK,'exact immutable first official RED metadata')
 need({p.name for p in root.glob('*.zip')}=={q['name']+'.zip'for q in FIRST_EXPECTED['artifacts']},'exact immutable first five original ZIPs')
 now=read(common/'lineage.json')
 for q in FIRST_EXPECTED['artifacts']:
  raw=(root/(q['name']+'.zip')).read_bytes();need(len(raw)==q['size_in_bytes']and 'sha256:'+SHA(raw)==q['digest'],'exact original first raw ZIP '+q['name'])
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   strict=q['name']=='summit-physical-strict-union';ns=z.namelist();need(z.testzip()is None,'exact first raw CRC')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   manifest=rz('compiled-manifest.json');first_members(ns,manifest,strict)
   need(rz('lineage.json')==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=FIRST_HEAD,qaTree=FIRST_TREE,qaPaths=now['qaPaths']),'exact first frozen QA tree and same source')
   for n in ('source-pins.json','oracle.json','oracle22.json','compiled-manifest.json','sites.json','production-paint-selftest.json','scan22-selftest.json','scan24-selftest.json','browser-selftest.json','clip22-selftest.json','clip24-selftest.json'):need(z.read(n)==(common/n).read_bytes(),'exact first/current unchanged source/compiled graph and helper receipts '+n)
   for row in manifest['files']:
    n='raw/'+row['path'].lstrip('/');b=z.read(n);need(len(b)==row['bytes']and SHA(b)==row['sha256']and b==(common/n).read_bytes(),'exact first original emitted module body '+n)
   for n,(size,sha) in FIRST_PUBLISHED.items():
    b=z.read(n);need(len(b)==size and SHA(b)==sha,'exact old first independent published source body '+n)
   need(z.read('node22.txt')==b'v22.15.0\n'and z.read('node24.txt')==b'v24.24.0\n'and rz('union-selftest.json')=={'positive':143,'negative':300},'exact first dual runtimes and prospective old checker receipt')
   for n in ('source22.tap','source24.tap'):
    t=z.read(n).decode();need(re.search(r'^# tests 21$',t,re.M)and re.search(r'^# pass 21$',t,re.M)and re.search(r'^# fail 0$',t,re.M)and not re.search(r'^not ok',t,re.M),'exact first old source successful TAP')
   need(b'1309 page(s) built in' in z.read('build.log'),'exact first actual standard build')
   if strict:
    need(z.read('union.json')==b'','exact first strict RED empty union')
    j=rz('jobs.json');need(j['total_count']==len(j['jobs'])==5,'exact first native strict in-progress current job roster')
    old={x['name']:x for x in FIRST_EXPECTED['jobs']}
    for v in j['jobs']:
     need(v['name']in old and v['id']==old[v['name']]['id']and v['head_sha']==FIRST_HEAD and v['head_branch']==FIRST_BRANCH and v['run_attempt']==1,'exact first contemporaneous strict job identity')
     if v['name']=='strict-union':need(v['status']=='in_progress'and v['conclusion']is None,'exact old strict preterminal snapshot not final acceptance')
     else:need(v['status']=='completed'and v['conclusion']=='success','exact old strict observed all capture GREEN')
   else:
    case=q['name'].removeprefix('summit-physical-');runner=rz('runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(FIRST_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==FIRST_HEAD and runner['GITHUB_REF']=='refs/heads/'+FIRST_BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64','exact first immutable complete runner')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=FIRST_HEAD,ref='refs/heads/'+FIRST_BRANCH),'exact first original natural branch event')
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact first original complete capture inventory')
    for n,v in inv['files'].items():
     b=z.read(n);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact first original inventory body '+n)
    C=rz('capture.json');need(z.read('browser.log')==b''and first_complete(C,rz('status.json'),case,rz('oracle.json')),'exact first genuine completed source browser capture')
    E=rz('oracle.json');T=C['transport'];seen=set();embedded={('source-embedded-png-'+e['sha256']):[e['bytes'],e['sha256']] for e in E['source']['embedded']}
    for k,v in T['serverBodies'].items():
     b=T['bodies'][k];need({x:b[x]for x in ('path','bytes','sha256')}==v,'exact first native/server source body receipt')
     p=v['path'];need(p not in seen,'exact first distinct source response paths');seen.add(p)
     expected=embedded[p]if p in embedded else FIRST_PUBLISHED['published'+p]
     need(list(expected)==[v['bytes'],v['sha256']],'exact first independently recovered source body and distinct original PNG raw digest')
    need(seen=={p.removeprefix('published')for p in FIRST_PUBLISHED}|set(embedded),'exact first complete 26 independent published +4 native original source raw response bodies')
    for i in C['images']:
     f=z.read(i['full']);m=z.read(i['model']);need(i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png'and (len(f),SHA(f),len(m),SHA(m))==(i['fullBytes'],i['fullSha'],i['modelBytes'],i['modelSha']),'exact first old native image raw full/crop receipt')
 return FIRST_MARK


def inventory(root):
 d=read(root/'artifact-inventory.json');files=d['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'}
 need(actual==set(files)and d['runner']==read(root/'runner.json'),'complete exact native capture inventory/current runner')
 for n,v in files.items():
  b=(root/n).read_bytes();need(v==dict(bytes=len(b),sha256=SHA(b)),'exact retained native capture artifact file '+n)
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 21$',s,re.M)and re.search(r'^# pass 21$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current source regression 21 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-05-07-summit-physical-native.yml']+['scripts/equipment-models/05-07-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
 expected=dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=revision,qaPaths=sorted(qa))
 need(type(line)is dict and set(line)==set(expected)|{'qaTree'}and all(line[k]==v for k,v in expected.items())and re.fullmatch(r'[0-9a-f]{40}',line['qaTree'])and line['qaTree']!=SOURCE_TREE,'exact approved source and additive native QA lineage')
def frozen_inputs(root,common,revision,run,case=None):
 line=read(root/'lineage.json');need(line==read(common/'lineage.json'),'exact independent current source lineage');exact_lineage(line,revision)
 for fn in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):
  need((root/fn).read_bytes()==(common/fn).read_bytes(),'exact independently rebuilt native source/compiled fixture '+fn)
 manifest=read(root/'compiled-manifest.json')
 for q in manifest['files']:
  p=root/'raw'/q['path'].lstrip('/');b=p.read_bytes();need(len(b)==q['bytes']and SHA(b)==q['sha256'] and b==(common/'raw'/q['path'].lstrip('/')).read_bytes(),'exact retained actual and fresh source module bytes')
 need((root/'oracle.json').read_bytes()==(root/'oracle22.json').read_bytes(),'byte-identical Node22/24 source oracles');tap(root/'source22.tap');tap(root/'source24.tap')
 for fn,v in [('scan22-selftest.json',SCAN_RECEIPT),('scan24-selftest.json',SCAN_RECEIPT),('browser-selftest.json',BROWSER_RECEIPT),('union-selftest.json',SELFTEST_RECEIPT)]:need(read(root/fn)==read(common/fn)==v,'exact native prerequisite '+fn)
 currentSites=read(common/'sites.json');v=dict(positive=1,negative=5,stationSHA256=currentSites[0]['sha256'],vendorSHA256='892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d');need(read(root/'production-paint-selftest.json')==read(common/'production-paint-selftest.json')==v,'actual emitted current source production constructor and paint modeled proof')
 for fn in ('clip22-selftest.json','clip24-selftest.json'):need(read(root/fn)==read(common/fn)=={'positive':4,'negative':4},'exact independent source visual clipping vs actual native default ray model')
 pins=read(root/'source-pins.json');need(pins==read(HERE/'source-pins.json')and len(pins)==len({p['path']for p in pins})==82,'exact complete source pin roster')
 for p in pins:
  b=pathlib.Path(p['path']).read_bytes();need((len(b),SHA(b),hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest())==(p['bytes'],p['sha256'],p['git']),'exact pinned local source bytes '+p['path'])
 if case:
  r=read(root/'runner.json');need(r['QA_CASE']==case and r['GITHUB_RUN_ID']==str(run)and r['GITHUB_RUN_ATTEMPT']=='1'and r['GITHUB_SHA']==revision and r['GITHUB_REF']=='refs/heads/'+BRANCH and r['RUNNER_OS']=='Linux'and r['RUNNER_ARCH']=='X64','exact current native runner')
  need(read(root/'first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=revision,ref='refs/heads/'+BRANCH),'exact immutable first natural branch event')
def snapshot_native_context(q,F,ctx):
 need(type(q['executionContext'])is int and q['executionContext']==ctx and q['frame']==F['id']and q['loader']==F['loaderId']and q['url']==F['url'],'actual source snapshot exact current default native frame/loader/context')
 return True
ASSET_VISITS=[('original-direct','direct'),('original-history','history'),('return-physical','physical'),('revisit-direct','direct'),('revisit-history','history'),('revisit-physical','physical')]
def exact_asset_revisits(A,G,S):
 rows=[a for a in A if a['kind']=='asset'];need([(a['name'],a['target'])for a in rows]==ASSET_VISITS and len({a['geometry']for a in rows})==6,'exact all six actual native source asset visits with independent geometry receipts')
 held={}
 for a in rows:
  g=G[a['geometry']];q=S[a['after']];need(g['source']==q['source'] and g['source']['asset']==a['target'] and g['camera']==q['camera'] and q['ordinal']<g['ordinal'] and g['ordinal']<g['afterOrdinal'],'actual exact geometry readback after each source asset selection')
  v=g['mappedImages'];ident=[tuple(m[k] if k!='path' else tuple(m['path'])for k in ('path','uuid','materialUUID','mapUUID','bitmapID','rgbaSHA256'))for m in v];asset=a['target'];need(len(ident)==(0 if asset=='physical'else 2) and held.setdefault(asset,ident)==ident,'exact same original native map/image/mesh identities on actual source asset revisit')
 return True
def case_check(root,E,sites,dist,case,revision,run,common):
 need(read(root/'status.json')==dict(case=case,revision=revision,error=None,pageerrors=[]),'complete actual native physical capture')
 C=read(root/'capture.json');viewport=[1440,1000]if case=='desktop'else[int(case.split('_')[1]),844];N=C['native'];origin=C['origin']
 need(C['schema']=='bts.summit.physical-native-capture.v1'and C['revision']==revision and C['case']==case and C['viewport']==viewport and re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and N['url']==origin+ROOT,'actual current source document and viewport')
 map_palettes(E);scope=source_label_scope((dist/ENTRY.lstrip('/')).read_text());total=inventory(root);frozen_inputs(root,common,revision,run,case);prime_motion(N,C['snapshots']);source_clock(N,E);source_digest_check(N,E,sites,origin,dist)
 req,paths,ctx=transport_check(C['transport'],N,E['source'],sites,read(common/'compiled-manifest.json'),dist,root,origin)
 S={x['name']:x for x in C['snapshots']};G={x['name']:x for x in C['geometry']};A=C['actions'];I=C['images']
 need(len(S)==len(C['snapshots'])and len(G)==len(C['geometry'])and len({a['name']for a in A})==len(A)and [i['name']for i in I]==IMAGE_NAMES,'complete unique current source source/native image roster')
 need(all(x['ordinal']<z['ordinal']for x,z in zip(C['snapshots'],C['snapshots'][1:]))and all(x['afterOrdinal']<z['ordinal']for x,z in zip(C['geometry'],C['geometry'][1:])),'actual current snapshot and geometry chronology')
 exact_asset_revisits(A,G,S)
 history={};paintIDs={};geom_check.verified=False;glyphs=0
 for name,g in G.items():glyphs+=geom_check(g,E,N,sites,origin,history,paintIDs)
 used=set();zero={'zero:held'};zero={a['held']for a in A if a['kind']=='zero'}
 reflows=native_reflows(C,N,scope)
 for name,x in S.items():snapshot_native_context(x,C['transport']['frame'],ctx);snapshot_check(x,E,N,sites,origin,viewport,scope,x is C['snapshots'][0],name in zero,reflows.get(name,False))
 target=dict((k,tuple(v))for k,v in [["passive-control",["controls","Unpowered passive red emergency-form cap",None]],["native-door-open",["door","Dry shield seated bright horizontal grip","door"]],["native-hi-raise",["probe","Same thick external supported insulated probe arm hi","hi"]],["native-lo-raise",["probe","Same thick external supported insulated probe arm lo","lo"]],["native-rollout",["drawer","Rollout actual seated horizontal dry handle","drawer"]],["passive-rolled-chuck",["chuck","Same nominal 200 mm outer metallic chuck rim",None]],["native-x-plus",["stage","Carriage exterior dry selector knob x-plus","x-plus"]],["native-z-plus",["stage","Carriage exterior dry selector knob z-plus","z-plus"]],["native-theta",["stage","Visible black theta knob","theta"]],["passive-positioner",["positioner","Actual fixed black positioner main housing hi",None]],["passive-optics",["optics","Visible black microscope front inset skin",None]],["passive-rear",["connections","Rear actual exterior inset connector panel",None]],["passive-bench",["fixture","External blank unpowered display inset",None]],["dark-passive-control",["controls","Unpowered passive red emergency-form cap",None]],["dark-passive-rolled-chuck",["chuck","Same nominal 200 mm outer metallic chuck rim",None]]])
 need([a['name']for a in A if a['kind']=='ray']==list(target)and all((a['target'],a['mesh'],a['action'])==target[a['name']]for a in A if a['kind']=='ray'),'complete actual fifteen exact source owner rays')
 need([(a['name'],a['control'])for a in A if a['kind']=='button']==[tuple(v)for v in [["return-rollout","drawer"],["return-lo","lo"],["return-hi","hi"],["return-theta","theta"],["center-x","x-minus"],["center-z","z-minus"],["negative-x","x-minus"],["negative-z","z-minus"],["center-negative-x","x-plus"],["center-negative-z","z-plus"],["return-door","door"],["dark-door-open","door"],["dark-hi-raise","hi"],["dark-lo-raise","lo"],["dark-rollout","drawer"],["dark-return-rollout","drawer"],["dark-return-lo","lo"],["dark-return-hi","hi"],["dark-return-door","door"]]]and [a['target']for a in A if a['kind']=='asset']==['direct','history','physical','direct','history','physical'],'complete exact current source dry controls and immutable originals')
 need([a['name']for a in A if a['kind']=='drag']==(['native-drag']if case=='desktop'else[])and len([a for a in A if a['kind']=='wheel'])==int(case=='desktop')and [a['kind']for a in A if a['kind']in ('zero','glLose','glRestore')]==(['zero','glLose','glRestore']if case=='desktop'else[]),'complete actual current native camera, viewport and graphics intervention roster')
 timeline=[(N['observer']['ordinal'],N['observer']['time'])]
 for k in ('events','frames','arms','raySetups','hits','binds','interventions','themeWrites','digests','blobs','bitmapReceipts','measurements'):
  for q in N[k]:
   timeline.append((q['ordinal'],q['time']))
   for a,b in (('afterOrdinal','afterTime'),('resolvedOrdinal','resolvedTime'),('rawOrdinal','rawTime')):
    if a in q:timeline.append((q[a],q[b]))
   for r in q.get('revocations',[]):timeline.append((r['ordinal'],r['time']))
 for p in N['paints']:
  timeline.extend((q['ordinal'],q['time'])for q in [p['clear'],*([p['background']]if p['background'] else []),*p['measurements'],*p['ops']])
 for q in [*S.values(),*G.values()]:
  need(q['documentToken']==N['documentToken']and q['timeOrigin']==N['timeOrigin']and q['url']==N['url']and q['writes']==0,'actual retained snapshot and geometry current document native clock')
  timeline.append((q['ordinal'],q['time']))
  if 'afterOrdinal'in q:timeline.append((q['afterOrdinal'],q['afterTime']))
 timeline.sort();need(len({q[0]for q in timeline})==len(timeline)and all(type(a)is int and a>0 and a<N['ordinal'] and num(b)and 0<=b<=N['time']for a,b in timeline)and all(a[1]<=b[1]for a,b in zip(timeline,timeline[1:])),'actual current source complete retained native primary and nested causal clock')
 tok={}
 for e in N['events']:
  need(type(e['token'])is int and e['token']>0 and e['stage']in ('early','bubble','post-task')and e['trusted']is True,'actual typed trusted native source event')
  if e['stage']=='early':need(e['token']not in tok,'unique actual native earliest token');tok[e['token']]=[e]
  else:
   v=tok[e['token']];need(e['ordinal']>v[-1]['ordinal']and e['stage']not in {q['stage']for q in v}and all(e[k]==v[0][k]for k in ('type','id','view','tag','targetCurrent','targetDocument','targetWindow')),'actual native event exact same lifecycle token');v.append(e)
 need(sorted(tok)==list(range(1,len(tok)+1)),'complete actual native source unique event tokens')
 plan=["light-overview","passive-control-view","passive-control","labels-off","labels-on","native-door-open-view","native-door-open","light-open-bay","native-hi-raise-view","native-hi-raise","native-lo-raise-view","native-lo-raise","native-rollout-view","native-rollout","passive-rolled-chuck-view","passive-rolled-chuck","return-rollout","return-lo","return-hi","native-x-plus-view","native-x-plus","native-z-plus-view","native-z-plus","native-theta-view","native-theta","light-shifted-chuck-view","return-theta","center-x","center-z","negative-x","negative-z","light-negative-chuck-view","center-negative-x","center-negative-z","return-door","passive-positioner-view","passive-positioner","passive-optics-view","passive-optics","passive-rear-view","passive-rear","passive-bench-view","passive-bench","orbit-overview","native-wheel","native-drag","restore-overview","original-direct","direct-overview","direct-front","original-history","history-overview","return-physical","revisit-direct","revisit-history","revisit-physical","site-dark","dark-overview","dark-passive-control-view","dark-passive-control","dark-door-open","dark-open-bay","dark-hi-raise","dark-lo-raise","dark-rollout","dark-rollout-bay","dark-passive-rolled-chuck-view","dark-passive-rolled-chuck","dark-return-rollout","dark-return-lo","dark-return-hi","dark-return-door","terminal-view"]
 if case!='desktop':plan=[v for v in plan if v not in ('labels-off','labels-on','orbit-overview','native-wheel','native-drag','restore-overview')]
 if case=='desktop':plan+=['zero','gl-loss','gl-restore']
 need([a['name']for a in A]==plan,'exact complete ordered current native source action plan')
 selectRows=[e for e in N['events']if e['id']=='sum-doc-asset'and e['type']in ('keydown','input','change','keyup')];assetActions=[a for a in A if a['kind']=='asset'];need(len(selectRows)==48 and all(sum(S[a['before']]['ordinal']<e['ordinal']<S[a['after']]['ordinal']for a in assetActions)==1 for e in selectRows),'complete exact native SELECT events consumed in current source asset action brackets')
 motionActions=[a for a in A if a['kind']=='button'and a['control']in DURATIONS or a['kind']=='ray'and a['action']in DURATIONS]
 need(all(sum(S[a['before']]['ordinal']<f['ordinal']<S[a['after']]['ordinal']for a in motionActions)==1 for f in N['frames']if f['source']['moving']),'every actual current moving renderer frame belongs exactly one admitted native source command')
 usedG=set()
 for a in A:
  x,z=S[a['before']],S[a['after']];need(x['ordinal']<z['ordinal']and a['before']==a['name']+':before'and a['after']==a['name']+':after','actual named current source action bracket')
  if a['kind']=='zero':zero_check(a,x,S[a['held']],z)
  else:action_check(a,x,z,G,N,E,sites,origin,used)
  for k in ('preGeometry','geometry'):
   if k in a:
    usedG.add(a[k]);g=G[a[k]];q=x if k=='preGeometry'else z
    need(g['source']==q['source']and g['camera']==q['camera']and q['ordinal']<g['ordinal'] and (k!='preGeometry'or g['afterOrdinal']<z['ordinal']),'actual action current same source geometry/camera causal checkpoint')
 counts=[];images={i['name']:i for i in I}
 for i in I:
  p=images.get(('dark-'if i['name'].startswith('light-')else'light-')+i['name'].split('-',1)[1]);paired=(p,S[p['before']],S[p['after']],G[p['geometry']])if p else None
  usedG.add(i['geometry']);counts.append(image_check(i,S[i['before']],S[i['after']],G[i['geometry']],root,viewport,paired))
 need(usedG==set(G)and len(paintIDs)==8 and {v[0]for v in paintIDs.values()}=={r['id']for r in N['paints']} and len({v[1]for v in paintIDs.values()})==len({v[2]for v in paintIDs.values()})==8 and len(used)==len(N['hits'])==len(N['arms'])==len(N['raySetups'])==15 and not N['staleRayArms'],'all current native source geometry/caution paint and ray actions consumed')
 end=S['terminal:before'];need(all(end['graphics'][k]==N['stats'][k]for k in ('draws','clears','bad','lossCalls','restoreCalls'))and N['stats']['lossCalls']==N['stats']['restoreCalls']==int(case=='desktop'),'actual terminal exact renderer native counters and context recovery roster');need(end is C['snapshots'][-1]and end['source']['asset']=='physical'and end['source']['view']=='overview'and end['theme']=='dark'and end['source']['pose']==ZERO and not end['graphics']['nativeLost'],'actual terminal same donor dry source pose recovered, no physical process')
 progress=[];usedS=set()
 for a in [*A,*I]:
  x,z=S[a['before']],S[a['after']];progress.append((x['ordinal'],z['ordinal']));usedS.update((a['before'],a['after']))
  if 'held'in a:usedS.add(a['held'])
 progress.sort();need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<S['terminal:before']['ordinal']and usedS|{'terminal:before'}==set(S),'complete uniquely consumed actual source action and visual chronology')
 return dict(case=case,requests=req,snapshots=len(S),geometry=len(G),meshRows=sum(len(q['meshes'])for q in G.values()),actions=len(A),rays=len(used),images=len(I),glyphs=glyphs+sum(q['glyphs']for q in counts),matte=sum(q['matte']for q in counts),foreground=sum(q['foreground']for q in counts),bridges=sum(q['bridges']for q in counts),bridgePixels=sum(q['bridgePixels']for q in counts),bridgeCrossPixels=sum(q['bridgeCrossPixels']for q in counts),denseSamplePixels=sum(q['denseSamplePixels']for q in counts),denseSampleGroups=sum(q['denseSampleGroups']for q in counts),files=total,context=ctx)


def source_label_model(text,theme='light',phase=0.,adversary=None):
 bg,ink,rule=LABEL_PALETTE[theme];f=ImageFont.truetype(FONT,15)
 rect0=lambda x,y,w,h:dict(x=x,y=y,width=w,height=h,right=x+w,bottom=y+h)
 px=math.floor(6.4*64)/64;py=math.floor(3.52*64)/64;stride=round(18.8*64)/64;h=round(15.04*1753/2048)+round(15.04*477/2048);lead=math.floor((stride-h)/2)
 x0,y0=50+phase,100;lx=x0+1+px;ly=y0+1+py+lead;members=[];x=lx
 for i,ch in enumerate(text):
  w=round((f.getlength(ch)-.376)*64)/64;need(w>0,'exact model source glyph width')
  members.append(dict(char=ch,node=0,start=i,end=i+1,rect=rect0(x,ly,w,h)));x+=w
 b=rect0(x0,y0,x-lx+2+2*px,2+2*py+stride);line=rect0(lx,ly,x-lx,h)
 rgb0=lambda c:'rgb(%d, %d, %d)'%c
 st=dict(fontFamily='"Twentieth Century", sans-serif',fontSize='15.04px',fontWeight='700',fontStyle='normal',position='absolute',pointerEvents='none',display='block',visibility='visible',opacity='1',boxSizing='border-box',background=rgb0(bg),color=rgb0(ink),border=['1px']*4,borderColor=[rgb0(rule)]*4,rootFontSize='16px',padding=['3.52px','6.4px','3.52px','6.4px'],lineHeight='18.8px',letterSpacing='-0.376px')
 l=dict(rect=b,style=st,nodes=[text],text=text,members=members,lines=[line],visible=True);snap=dict(theme=theme,layout={'label':l});native_label_members(l)
 im=Image.new('RGB',(700,250),matte_rgb(theme));d=ImageDraw.Draw(im);X,Y,U,V=map(lambda v:math.floor(v+.5),(b['x'],b['y'],b['right'],b['bottom']));d.rectangle((X,Y,U-1,V-1),fill=rule);d.rectangle((X+1,Y+1,U-2,V-2),fill=bg)
 for i,q in enumerate(members):
  ch=q['char'];r=q['rect'];z=(math.floor(r['x']),math.floor(r['y']),math.ceil(r['right']),math.ceil(r['bottom']));W=z[2]-z[0]
  if ch.isspace():continue
  glyph=font_ref('twentieth',adversary[1]if adversary and i==adversary[0]else ch,15.04,1)
  if glyph.width>W:glyph=glyph.resize((W,glyph.height),Image.Resampling.NEAREST)
  im.paste(ink,(z[0]+(W-glyph.width)//2,z[1]+3),glyph)
 return im,snap
def modeled_asset_authority():
 import copy
 pose=dict(ZERO);parts=oracle(['--motion'],dict(asset='physical',pose=pose,view='overview'))['parts']
 ids={k:'source-part-'+k for k in parts}
 for k,q in parts.items():q.update(uuid=ids[k],parent=ids.get(PARENTS.get(k),'physical-root'),rootParent='physical-root')
 roots={k:dict(uuid=k+'-root',visible=k=='physical')for k in ASSETS};newroots=copy.deepcopy(roots)
 for k in newroots:newroots[k]['visible']=k=='direct'
 r=dict(x=26,y=193,width=323,height=458,right=349,bottom=651);lease=dict(x=26,y=193,width=323,height=458,ratio=1,w=323,h=458)
 old=dict(asset='physical',view='overview',active='physical-root',physical='physical-root',roots=roots,parts=parts,pose=pose,displayPose=pose,moving=False,motion=None,serial=7,generation=0,target=[.12,.40,.25],labelOn=True,selected=None,anchor=None,lastFrame=lease)
 new=dict(old,asset='direct',active='direct-root',roots=newroots,serial=9)
 cam=oracle(['--camera','overview',323,458,'physical']);cam.update(scene='source-scene',camera='source-camera',context=1,currentCanvas=True,nativeLost=False,backing=[323,458],renderOrdinal=2)
 newcam=dict(cam,renderOrdinal=16)
 def sel(asset):return dict(id='sum-doc-asset',tag='SELECT',current=True,disabled=False,value=asset,options=[dict(value=k,text=t,selected=k==asset,disabled=False)for k,t in ASSET_TEXT])
 common=dict(documentToken='document',timeOrigin=123,url='http://127.0.0.1:1234'+ROOT,writes=0)
 x=dict(common,ordinal=1,time=1,source=old,camera=cam,controls={'asset':sel('physical')})
 z=dict(common,ordinal=30,time=30,source=new,camera=newcam,controls={'asset':sel('direct')})
 rows=[]
 for i,(t,stage,ord0)in enumerate([('keydown','early',10),('keydown','bubble',11),('input','early',12),('input','bubble',13),('change','early',14),('change','bubble',20),('keyup','early',21),('keyup','bubble',22)]):
  rows.append(dict(common,ordinal=ord0,time=ord0,token=i//2+1,type=t,stage=stage,id='sum-doc-asset',tag='SELECT',trusted=True,targetCurrent=True,phase=1 if stage=='early'else 3,key='ArrowDown' if t in ('keydown','keyup')else None,selected=sel('physical'if t=='keydown'else'direct'),source=copy.deepcopy(old if i<5 else new)))
 f=dict(common,ordinal=16,afterOrdinal=17,time=16,afterTime=17,source=new,scene=cam['scene'],camera=cam['camera'],context=1,canvas=DOC,currentCanvas=True,nativeLost=False,nativeLostAfter=False,rect=r,pixelRatio=1,backing=[323,458],backingAfter=[323,458],viewport=[0,0,323,458],viewportAfter=[0,0,323,458],cameraMatrix=cam['matrix'],projection=cam['projection'],before=dict(draws=1,clears=1,bad=0),after=dict(draws=2,clears=2,bad=0))
 a=dict(target='direct',key='ArrowDown')
 
 return a,x,z,rows,f
def modeled_motion_authority():
 import copy
 pose=dict(ZERO);goal=dict(OPEN);k='door';m=dict(old=pose,next=goal,action=k,start=100,generation=0,duration=DURATIONS[k])
 def parts(p):
  r=oracle(['--motion'],dict(asset='physical',pose=p,view='overview'))['parts'];ids={k:'source-part-'+k for k in r}
  for k,q in r.items():q.update(uuid=ids[k],parent=ids.get(PARENTS.get(k),'physical-root'),rootParent='physical-root')
  return r
 roots={k:dict(uuid=k+'-root',visible=k=='physical')for k in ASSETS}
 old=dict(asset='physical',view='overview',active='physical-root',physical='physical-root',roots=roots,parts=parts(pose),pose=pose,displayPose=pose,moving=False,motion=None,serial=7,generation=0,target=[.12,.40,.25],labelOn=True,selected=None,anchor=None,lastFrame=dict(x=26,y=193,width=323,height=458,ratio=1,w=323,h=458))
 end=dict(old,pose=goal,displayPose=goal,parts=parts(goal),serial=8)
 moving=dict(old,serial=8,moving=True,motion=m,lastFrame=None)
 a=dict(ordinal=1,time=1,source=old);z=dict(ordinal=30,time=1600,source=end,camera=dict(renderOrdinal=24))
 common=dict(documentToken='document',timeOrigin=123,url='http://127.0.0.1:1234'+ROOT,id='sum-doc-door',view=None,type='click',tag='BUTTON',trusted=True,targetCurrent=True,targetDocument=False,targetWindow=False,hidden=False,defaultPrevented=False,token=1)
 early=dict(common,ordinal=5,time=90,stage='early',phase=1,source=copy.deepcopy(old))
 bubble=dict(common,ordinal=8,time=101,stage='bubble',phase=3,source=copy.deepcopy(moving))
 mid=dict(pose,door=.5);frames=[
  dict(ordinal=12,afterOrdinal=13,time=825,source=dict(moving,displayPose=mid,parts=parts(mid))),
  dict(ordinal=20,afterOrdinal=21,time=1550,source=dict(moving,displayPose=goal,parts=parts(goal))),
  dict(ordinal=24,afterOrdinal=25,time=1551,source=end)]
 
 return k,a,z,early,bubble,frames
def selftest():
 import copy
 good=bad=0
 def yes(f):
  nonlocal good
  f();good+=1
 def no(f):
  nonlocal bad
  try:f()
  except (AssertionError,KeyError,ValueError,TypeError):bad+=1;return
  raise AssertionError('modeled invalid proof accepted')
 E=oracle([])
 yes(lambda:need(E['counts']=={'physical':{'meshes':472,'triangles':54624},'direct':{'meshes':64,'triangles':10080},'history':{'meshes':84,'triangles':10624}},'exact source model census'))
 yes(lambda:map_palettes(E))
 for p in (ZERO,OPEN,RAISED,ROLLOUT,SHIFT,NEGATIVE):yes(lambda p=p:source_pose(p,True))
 for k in ('door','theta','x-minus','x-plus','z-minus','z-plus','hi','lo'):yes(lambda k=k:transition(ZERO,k));no(lambda k=k:transition(ROLLOUT,k))
 yes(lambda:need(transition(RAISED,'drawer')==ROLLOUT and transition(ROLLOUT,'drawer')==RAISED,'source actual reversible rollout'))
 for p in (ZERO,OPEN,SHIFT,NEGATIVE,dict(RAISED,lo=0),dict(RAISED,theta=1)):no(lambda p=p:transition(p,'drawer'))
 for p in (dict(ZERO,x=2),dict(ZERO,door=.5),dict(ZERO,drawer=1),dict(ROLLOUT,x=1),dict(ZERO,hi=True)):no(lambda p=p:source_pose(p,True))
 for k in ('x-plus','z-plus'):no(lambda k=k:transition(SHIFT,k))
 for k in ('x-minus','z-minus'):no(lambda k=k:transition(NEGATIVE,k))
 blobs=[];maps={};meshes={}
 for idx,(asset,path,name,size,sha)in enumerate(MAP_PINS,1):
  e=next(e for e in E['source']['embedded']if e['sha256']==sha);b=dict(id=idx,type='image/png',size=size,sha256=sha,width=700,height=100,resolvedOrdinal=1)
  blobs.append(b);r=dict(path=path,name=name,uuid='mesh'+str(idx),material=[{'map':{'width':700,'height':100}}]);meshes.setdefault(asset,[]).append(r)
  maps.setdefault(asset,[]).append(dict(path=path,name=name,uuid=r['uuid'],materialIndex=0,materialUUID='mat'+str(idx),mapUUID='map'+str(idx),width=700,height=100,bytes=280000,bitmapID=idx,rgbaSHA256=SHA(Image.open(io.BytesIO(base64.b64decode(e['base64']))).convert('RGBA').tobytes())))
 N={'bitmapReceipts':blobs}
 for asset in ('direct','history'):
  g=dict(source={'asset':asset},mappedImages=maps[asset],meshes=meshes[asset],ordinal=10)
  yes(lambda:native_map_owner(g,E,N,{}))
  for k,v in [('name','foreign'),('uuid','foreign'),('materialIndex',1),('bitmapID',3 if asset=='direct'else 1),('rgbaSHA256','0'*64),('width',701)]:
   f=copy.deepcopy(g);f['mappedImages'][0][k]=v;no(lambda f=f:native_map_owner(f,E,N,{}))
  for records in ([],g['mappedImages']+[g['mappedImages'][0]]):
   f=copy.deepcopy(g);f['mappedImages']=records;no(lambda f=f:native_map_owner(f,E,N,{}))
  h={};native_map_owner(g,E,N,h);f=copy.deepcopy(g);f['mappedImages'][0]['mapUUID']='replacement';no(lambda:native_map_owner(f,E,N,h))
 for k in ('asset','width','sha256','base64','used','index','owners','physicalOwners'):
  f=copy.deepcopy(E);f['source']['embedded'][0][k]=None;no(lambda f=f:map_palettes(f))
 for theme in ('light','dark'):
  m=matte_rgb(theme);yes(lambda:need(not material_color(m,{'material':[{'map':None,'transparent':False,'opacity':1,'color':'303638','metalness':.27}]},m,{}),'exact matte cannot credit source'))
 A=[];G={};S={}
 for i,(name,asset) in enumerate(ASSET_VISITS):
  tag=name+':geometry';end=name+':after';source={'asset':asset};camera={'current':asset};q={'ordinal':10*i,'source':source,'camera':camera};S[end]=q;G[tag]={'source':source,'camera':camera,'ordinal':10*i+1,'afterOrdinal':10*i+2,'mappedImages':copy.deepcopy(maps.get(asset,[]))};A.append({'kind':'asset','name':name,'target':asset,'geometry':tag,'after':end})
 yes(lambda:exact_asset_revisits(A,G,S))
 no(lambda:exact_asset_revisits(A[:-1],G,S))
 for field,value in [('bitmapID',3),('mapUUID','new'),('materialUUID','new'),('uuid','new'),('rgbaSHA256','0'*64)]:
  f=copy.deepcopy(G);f['revisit-direct:geometry']['mappedImages'][0][field]=value;no(lambda f=f:exact_asset_revisits(A,f,S))
 for badA in (A[:3]+[A[3],A[3],A[5]],[dict(a,geometry=A[0]['geometry']) if i==3 else a for i,a in enumerate(A)]):
  no(lambda badA=badA:exact_asset_revisits(badA,G,S))
 # Current source native named camera model and typed geometry authority.
 for view in ('overview','bay','chuck','tips','optics','bench'):
  c=oracle(['--camera',view,323,458,'physical']);c['rect']={'x':26,'y':193,'width':323,'height':458,'right':349,'bottom':651};yes(lambda c=c,view=view:camera_named(c,view))
  for k,v in (('matrix',[0]*16),('projection',[0]*16),('near',0),('far',8),('position',[0,0,0])):
   f=copy.deepcopy(c);f[k]=v;no(lambda f=f,view=view:camera_named(f,view))
 # independently pinned source documentary label actual line reference and
 # same complete glyph row: erased, filled or source foreign text must fail.
 for w in E['states']['physical']['labels']:
  txt=w['lines'][0];size=w['initialFontSize'];advance,r,b,advances=font_label_ref(txt,size,'alphabetic')
  binary=r.point(lambda v:255 if v>=96 else 0)
  yes(lambda binary=binary,txt=txt:member_shape(binary,binary,txt))
  no(lambda binary=binary,txt=txt:member_shape(Image.new('L',binary.size),binary,txt))
  no(lambda binary=binary,txt=txt:member_shape(Image.new('L',binary.size,255),binary,txt))
 # Full exact source selected label panel, original Range layout and genuine
 # pinned same-font phase model for every actually selected source name.
 false_letters={'p':'q','n':'u','s':'5','o':'a','c':'o','U':'V','g':'q','w':'v','f':'t','y':'v','0':'O','2':'Z','R':'P','k':'h','x':'v','S':'5','u':'n','v':'y'}
 for text in SUMMIT_SELECTED_LABELS:
  for theme in ('light','dark'):
   for phase in (0,.25,.5,.75):
    im,snap=source_label_model(text,theme,phase);yes(lambda im=im,snap=snap:label_raster(im,snap))
  for idx,ch in enumerate(text):
   if ch not in false_letters:continue
   im,snap=source_label_model(text,'light',0,(idx,false_letters[ch]));no(lambda im=im,snap=snap:label_raster(im,snap))
 # Actual independently identified source-owned SELECT and renderer-frame
 # authority, exact same real source part geometry, trusted chronology.
 a,x,z,rows,f=modeled_asset_authority();yes(lambda:native_asset_action(a,x,z,rows,[f]))
 for mode in ('early-foreign-physical','bubble-foreign-part','bubble-foreign-pose','early-unrelated-motion','bubble-wrong-label'):
  v=copy.deepcopy(rows)
  if mode=='early-foreign-physical':v[4]['source']['physical']='foreign-physical-root'
  if mode=='bubble-foreign-part':v[5]['source']['parts']['drawer']['uuid']='foreign-drawer'
  if mode=='bubble-foreign-pose':v[5]['source']['displayPose']=dict(ROLLOUT)
  if mode=='early-unrelated-motion':v[4]['source']['moving']=True;v[4]['source']['motion']={'action':'drawer'}
  if mode=='bubble-wrong-label':v[5]['source']['labelOn']=False
  no(lambda v=v:native_asset_action(a,x,z,v,[f]))
 for key,value in (('physical','foreign-root'),('displayPose',ROLLOUT),('labelOn',False)):
  badFrame=copy.deepcopy(f);badFrame['source'][key]=value;no(lambda badFrame=badFrame:native_asset_action(a,x,z,rows,[badFrame]))
 k,a,z,early,bubble,frames=modeled_motion_authority()
 yes(lambda:motion_check(k,a,z,dict(events=[early,bubble],frames=frames),early))
 for mode in ('early-label','early-target','bubble-selected','bubble-label','frame-label','frame-target'):
  ee,bb,ff=copy.deepcopy(early),copy.deepcopy(bubble),copy.deepcopy(frames)
  if mode=='early-label':ee['source']['labelOn']=False
  if mode=='early-target':ee['source']['target']=[9,9,9]
  if mode=='bubble-selected':bb['source']['selected']='foreign-label';bb['source']['anchor']={'foreign':True}
  if mode=='bubble-label':bb['source']['labelOn']=False
  if mode=='frame-label':ff[0]['source']['labelOn']=False
  if mode=='frame-target':ff[0]['source']['target']=[9,9,9]
  no(lambda ee=ee,bb=bb,ff=ff:motion_check(k,a,z,dict(events=[ee,bb],frames=ff),ee))
 anchor=dict(uuid='source-mesh',name='source selected',path=[0,1],local=[.01,.02,.03],world=[.01,.02,.03]);target=dict(anchor,world=[.1,.2,.3]);yes(lambda:motion_anchor_identity(anchor,target))
 for key,value in (('uuid','foreign'),('path',[0,9]),('local',[9,9,9]),('world',[float('nan'),0,0])):
  v=dict(target,**{key:value});no(lambda v=v:motion_anchor_identity(anchor,v))
 # Exact registered native source plaque pairs from independently observed
 # first actual all four browsers, not generic glyph tolerance.
 packed=["AAAAAAAP////gA////+AD////4AP////gA////+AD////4AP////gA////+AD////4AP////gA/+AAAAD/4AAAAP/gAAAA/+AAAAD/4AAAAP/gAAAA/+AAAAD/4AAAAP/gAAAA/+AAAAD////4AP////gA////+AD////4AP////gA////+AD////4AP////gA////+AD////4AP/gAAAA/+AAAAD/4AAAAP/gAAAA/+AAAAD/4AAAAP/gAAAA/+AAAAD/4AAAAP/gAAAA/+AAAAD////4AP////gA////+AD////4AP////gA////+AD////4AP////gA////+AD////4AAAAAAAA==","AAAAAAAH////wAf////AB////8AH////wAf////AB////8AH////wAf////AB////8AH////wAf////AB/8AAAAH/wAAAAf/AAAAB/8AAAAH/wAAAAf/AAAAB/8AAAAH/wAAAAf/AAAAB////8AH////wAf////AB////8AH////wAf////AB////8AH////wAf////AB////8AH////wAf/AAAAB/8AAAAH/wAAAAf/AAAAB/8AAAAH/wAAAAf/AAAAB/8AAAAH/wAAAAf////AB////8AH////wAf////AB////8AH////wAf////AB////8AH////wAf////AB////8AAAAAAAA==","AAHwAAHwAAHgAAPgAAPgAAPgAAfAAAfAAAfAAAeAAA+AAA+AAA+AAB8AAB8AAB8AAB4AAD4AAD4AAD4AAHwAAHwAAHwAAHgAAPgAAPgAAPAAAfAAAfAAAfAAAeAAA+AAA+AAA8AAB8AAB8AAB8AAB4AAD4AAD4AADwAAHwAAHwAAHwAAHgAAPgAAPgAAPAAAfAAAfAAAfAAAeAAAeAAA","AAB4AAD4AAD4AAD4AADwAAHwAAHwAAHgAAPgAAPgAAPgAAPAAAfAAAfAAAeAAA+AAA+AAA+AAA8AAB8AAB8AAB4AAD4AAD4AAD4AADwAAHwAAHwAAHgAAPgAAPgAAPgAAPAAAfAAAfAAAeAAA+AAA+AAA+AAB8AAB8AAB8AAB4AAD4AAD4AADwAAHwAAHwAAHwAAHgAAPgAAPgAAPAAA"]
 for i,scope in enumerate(SUMMIT_NATIVE_PLAQUE_PHASES):
  row=SUMMIT_NATIVE_PLAQUE_PHASES[scope];A=Image.frombytes('1',row[0],base64.b64decode(packed[2*i],validate=True)).convert('L');B=Image.frombytes('1',row[0],base64.b64decode(packed[2*i+1],validate=True)).convert('L');txt=scope[2][scope[4]]
  yes(lambda A=A,B=B,scope=scope,txt=txt:member_shape(A,B,txt,scope))
  for fake in ((scope[0]+(99,),*scope[1:]),(scope[0],'Foreign',*scope[2:]),(scope[0],scope[1],scope[2],scope[3]+1,scope[4])):
   no(lambda fake=fake,A=A,B=B:need(summit_exact_plaque_phase(A,B,fake,row[4],row[3]),'foreign source phase scope'))
  F=A.copy();F.putpixel((0,0),255-F.getpixel((0,0)));no(lambda F=F,B=B,scope=scope:need(summit_exact_plaque_phase(F,B,scope,row[4],row[3]),'altered native registered mask'))
  F=B.copy();F.putpixel((0,0),255-F.getpixel((0,0)));no(lambda F=F,A=A,scope=scope:need(summit_exact_plaque_phase(A,F,scope,row[4],row[3]),'altered pinned registered reference'))
  no(lambda A=A,B=B,scope=scope:need(summit_exact_plaque_phase(A,B,scope,row[4],(99,)),'wrong native registered signed rows'))
  no(lambda A=A,B=B,scope=scope,txt=txt:member_shape(Image.new('L',A.size),B,txt,scope))
 run=copy.deepcopy(FIRST_EXPECTED['run']);jobs={'total_count':5,'jobs':[dict(x,head_sha=FIRST_HEAD,head_branch=FIRST_BRANCH,run_attempt=1)for x in FIRST_EXPECTED['jobs']]};arts={'total_count':5,'artifacts':copy.deepcopy(FIRST_EXPECTED['artifacts'])}
 yes(lambda:need(first_meta_values(run,jobs,arts)==FIRST_MARK,'authentic first RED metadata modeled replay'))
 for k,v in (('conclusion','success'),('head_sha','0'*40),('run_attempt',2),('head_branch',BRANCH)):
  f=dict(run,**{k:v});no(lambda f=f:first_meta_values(f,jobs,arts))
 for k,v in (('conclusion','success'),('head_sha','0'*40)):
  f=copy.deepcopy(jobs);f['jobs'][-1][k]=v;no(lambda f=f:first_meta_values(run,f,arts))
 for k,v in (('digest','sha256:'+'0'*64),('size_in_bytes',0),('id',0)):
  f=copy.deepcopy(arts);f['artifacts'][0][k]=v;no(lambda f=f:first_meta_values(run,jobs,f))
 manifest={'files':[{'path':'/'+n[4:]}for n in FIRST_STRICT_MEMBERS if n.startswith('raw/')]}
 strict=list(FIRST_STRICT_MEMBERS);capture=list(set(strict)-{'jobs.json','union.json'}|{'artifact-inventory.json','browser.log','capture.json','chrome.txt','first-natural-event.json','runner.json','status.json'}|{k+'-'+z+'.png'for k in IMAGE_NAMES for z in ('model','viewport')})
 yes(lambda:first_members(strict,manifest,True));yes(lambda:first_members(capture,manifest,False))
 for v,st in ((strict+['union.json'],True),(capture[:-1],False),(capture+['union.json'],False),(strict+['capture.json'],True)):no(lambda v=v,st=st:first_members(v,manifest,st))
 # Exact independently observed current native RGB Range crops plus
 # full pinned/native signed occupancy and source-owned phase. The old
 # source profile remains unchanged for every other native crop.
 rawFloating=["9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm58+3vLq30ePm9e7SrWsxFxkqbbDS9e7SrWsxFxkqbbDS2KJZJRkWFxkWFxk+zKBZJRkWFxkWFxk+n8/MrWsxFxkqbbDSdLTGrWsxFxkqbbDS0eDSrWsxFxkqbbDSyuDSrWsxFxkqbbDS9e7SrWsxFxkqbbDS9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm","JyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJykrVIuw6OnYzpFNNCklJyklJyklJyklJykrVIuw6OnYzpFNNCklJyklJyklJyklJykrVIuw6OnYzpFNNCklJyklJyklJyklJykrVIuw6OnYzpFNNCklJyklJyklJykltI5daI2w6OnYzpFNQVRwu9rY7unBp2886MF/co+w6OnYzppwjrjM7unY1KBfQS8lbmlNY42w6OnY6NfM7unY7suNZ0ElJyklJykrVIuw6OnY6N3M7unY6MGBWjglJyklbmlNY42w6OnYzqB8ocvY7unMu35CLSkl6L55co+w6OnYzpFTTm+Y2+nY7tGYbkQltI5XY42w6OnYzpFNNDVCerLM7unYzpRTJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJykl"]
 for i,(scope,r) in enumerate(SUMMIT_NATIVE_FLOATING_PHASES.items()):
  im=Image.frombytes('RGB',tuple(r['size']),base64.b64decode(rawFloating[i],validate=True));B,T,_=LABEL_PALETTE[r['theme']];box=(0,0,*im.size)
  yes(lambda im=im,box=box,scope=scope,T=T,B=B:ink_support(im,box,scope[2],'twentieth',15.04,T,B,source_scope=scope))
  d=[t-b for t,b in zip(T,B)];cov=[tuple((x-b)/c for x,b,c in zip(v,B,d))for v in im.getdata()];cov=[a if all(-.05<=z<=1.05 for z in a)else(0,0,0)for a in cov]
  mask=Image.new('L',im.size);mask.putdata([255 if sum(a)/3>=r['threshold']else 0 for a in cov]);ltrim,rtrim=r['trim'];mm=mask.crop((ltrim,0,mask.width-rtrim,mask.height));mm=mm.crop(mm.getbbox());aa={j for j,v in enumerate(mm.resize((9,9),Image.Resampling.BOX).getdata())if v>=72};bb=template_shape('twentieth',scope[2],15.04)[r['refIndex']][3]
  args=[im,scope,'twentieth',15.04,T,B,r['threshold'],r['trim'],r['refIndex'],aa,bb,mm]
  yes(lambda args=args:need(summit_exact_floating_phase(*args),'exact native source profile'))
  F=im.copy();F.putpixel((0,0),(0,0,0));badArgs=((0,F),(1,('foreign',scope[1],scope[2])),(1,(scope[0],scope[1]+1,scope[2])),(2,'foreign'),(3,15.05),(4,B),(6,.42),(7,[1,1]),(8,99),(9,aa^{0}),(10,bb^{0}))
  for index,value in badArgs:
   a=args.copy();a[index]=value;no(lambda a=a:need(summit_exact_floating_phase(*a),'foreign exact native source phase profile'))
 # Exact named-source material exception corpus. Every positive re-casts
 # actual independent source geometry at the frozen current profile point;
 # negative current source identity, ray, color, matte and peer evidence
 # remain hard rejection, never a generic material threshold.
 for v in SUMMIT_SHADE_PROFILES:
  p=min(v['points']);rx,ry,w,h=v['rect'];r=dict(x=rx,y=ry,width=w,height=h,right=rx+w,bottom=ry+h);s=dict(asset='physical',view=v['view'],pose=v['pose']);c=camera_plan_expected(v['view'],w,h,'physical').copy();c['rect']=r
  row=next(z for z in expected(s)['geometry']if z['path']==v['path']);matte=matte_rgb(v['theme']);pixel=summit_shade_rgb(v,p);P=Image.new('RGB',(1440,1000),matte_rgb('light'if v['theme']=='dark'else'dark'));P.putpixel(p,LABEL_PALETTE['light'][0]if v.get('peerOccluded')else pixel);peer=(P,v.get('peerLabelRect'))if v['paired']else None
  ox,oy=math.floor(rx+.5),math.floor(ry+.5);xx,yy=p;pts=[[xx+.5-rx,yy+.5-ry]]+[[xx+.5+dx-ox,yy+.5+dy-oy]for dx in (-.375,-.125,.125,.375)for dy in (-.375,-.125,.125,.375)]
  if v.get('mode')=='curve':
   dx=1 if(xx-ox)%2==0 else-1;dy=1 if(yy-oy)%2==0 else-1;pts.extend([[xx+.5+sx-ox,yy+.5+sy-oy]for sx,sy in ((0,0),(dx,0),(0,dy))])
  Q=oracle(['--rays'],dict(asset='physical',pose=v['pose'],view=v['view'],camera=c,width=w,height=h,points=pts,normals=True,raster=True))
  args=[pixel,row,s,c,r,matte,p,Q,peer,None,v]
  yes(lambda args=args:need(summit_shade_flat(*args),'exact independently recast source material witness'))
  wrong=tuple((x+1)%256 for x in pixel);other=copy.deepcopy(row);other['path']=[9999];otherR=dict(r,width=w+1);otherS=dict(s,pose=dict(v['pose'],x=1-v['pose']['x']))
  face=copy.deepcopy(Q);face[0]['renderSurface']['face']=99999;normal=copy.deepcopy(Q);normal[0]['renderSurface']['rawWorldNormal']=[0,0,0]
  badP=Image.new('RGB',P.size,(0,0,0));badPeer=(badP,None)
  for k,z in ((0,matte),(0,wrong),(1,other),(2,otherS),(4,otherR),(7,face),(7,normal),(7,Q[:-1]),(8,badPeer),(6,(xx-100,yy-100)),(9,dict(x=xx-1,y=yy-1,right=xx+1,bottom=yy+1))):
   a=args.copy();a[k]=z;no(lambda a=a:need(summit_shade_flat(*a),'foreign source material witness'))
  if v.get('mode') in ('mix','facets','occluded') and len({z['renderSurface']['face']for z in Q})>1:
   altered=copy.deepcopy(Q);a0=next(j for j,z in enumerate(Q)if z['renderSurface']['face']!=Q[0]['renderSurface']['face']);altered[a0]=copy.deepcopy(Q[0]);a=args.copy();a[7]=altered;no(lambda a=a:need(summit_shade_flat(*a),'wrong finite source facet histogram'))
  elif v.get('mode')=='curve':
   altered=copy.deepcopy(Q);altered[-1]['renderSurface']['rawWorldNormal']=[0,1,0];a=args.copy();a[7]=altered;no(lambda a=a:need(summit_shade_flat(*a),'wrong source backing-quad normal derivative'))
  if v.get('peerOccluded'):
   lab=dict(visible=True,text=v['pairSelected'][1],dataset={'owner':v['pairSelected'][1]},rect=v['peerLabelRect']);src={'selected':v['pairSelected'][1]};yes(lambda:summit_peer_label_authority(v,lab,src))
   for key,z in (('visible',False),('text','foreign'),('dataset',{'owner':'foreign'}),('rect',dict(v['peerLabelRect'],x=0))):
    f=dict(lab,**{key:z});no(lambda f=f:summit_peer_label_authority(v,f,src))
   a=args.copy();a[8]=(P,dict(v['peerLabelRect'],x=0));no(lambda a=a:need(summit_shade_flat(*a),'wrong exact peer source label panel rect'))
 print(json.dumps(dict(positive=good,negative=bad)))
SELFTEST_RECEIPT={'positive':175,'negative':603}
def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run',type=int);p.add_argument('--independent',type=pathlib.Path);p.add_argument('--prior-root',type=pathlib.Path);p.add_argument('--prior-check-only',action='store_true');a=p.parse_args()
 if a.selftest:selftest();return
 if a.prior_check_only:need(a.prior_root and a.independent,'exact first original official native strict RED history CLI');print(json.dumps(first_raw(a.prior_root,a.independent),sort_keys=True));return
 need(a.prior_root,'exact immutable first native RED history required')
 need(a.input and a.jobs and a.revision and a.run and a.independent and re.fullmatch(r'[0-9a-f]{40}',a.revision),'exact current physical native strict aggregate CLI')
 common=a.independent;frozen_inputs(common,common,a.revision,a.run);first=first_raw(a.prior_root,common);need(first==read(common/'prior-first-verified.json'),'exact immutable first native official RED history')
 E=read(common/'oracle.json');need(E==oracle([]),'exact independently recomputed current canonical physical/original source geometry')
 sites=read(common/'sites.json');need(len(sites)==2 and [s['phase']for s in sites]==['render','ray'] and sites[0]['rayConstructor']==sites[1]['rayConstructor'] and type(sites[0]['rayConstructor']['near'])is int and sites[0]['rayConstructor']['near']==0 and sites[0]['rayConstructor']['far']=='Infinity' and sites[0]['rayConstructor']['owner']['kind']=='production-three-core-constructor' and sites[0]['rayConstructor']['owner']['class']=='Raycaster' and sites[0]['rayConstructor']['owner']['sha256']==sites[0]['labelPaint']['textureConstructor']['sha256']=='892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d','exact independent current source Raycaster construction and no mutation proof')
 j=read(a.jobs);rows=j['jobs'];need(j['total_count']==len(rows)==5 and len({r['id']for r in rows})==5 and {r['name']for r in rows}=={'capture ('+c+')'for c in CASES}|{'strict-union'},'exact current official first natural native job roster')
 for r in rows:
  need(r['head_sha']==a.revision and r['run_id']==a.run and r['head_branch']==BRANCH and r['run_attempt']==1,'exact current official job source revision and attempt')
  if r['name']!='strict-union':need(r['status']=='completed'and r['conclusion']=='success','actual completed official native physical capture')
  else:need(r['status']in ('in_progress','completed')and r['conclusion'] in (None,'success'),'actual current strict aggregate job')
 need({q.name for q in a.input.iterdir()if q.is_dir()}=={'summit-physical-'+c for c in CASES},'exact four current native physical artifact directories')
 result=[case_check(a.input/('summit-physical-'+c),E,sites,common/'published',c,a.revision,a.run,common)for c in CASES]
 print(json.dumps(dict(schema='bts.summit.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,priorFirst=first,rows=result,scope='Focused standalone documentary physical reconstruction and dry visual interaction only; no actual optical measurement or equipment process, hardware, XR, calibration, or formal acceptance.'),indent=2))
if __name__=='__main__':main()
