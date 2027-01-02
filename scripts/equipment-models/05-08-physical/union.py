"""Focused current 05-08 KRÜSS DSA100B physical review documentary physical native proof, no actual optical measurement or equipment process or hardware claim."""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,functools,collections,colorsys,struct
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw,ImageFilter,ImageChops
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/05-08/review/';ENTRY=ROOT+'index.html';DOC='dsa-doc-canvas'
SOURCE='206ddfa79da6d8f81fb4daacff42a2a7fdde254c';SOURCE_TREE='75667f246fb46c413b02cc4f5ac216dad7b2fc2a'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-05-08-dsa100b-physical-second-206ddf'
SCAN_RECEIPT={'positive':5,'negative':63};BROWSER_RECEIPT={'positive':5,'negative':20}
ASSETS=('physical','direct','history');POSE_KEYS=('lift',);ZERO={'lift':0};HIGH={'lift':1}
DURATIONS={'lift':1650}
PARTS=('base','frame','camera','light','dosing','guard','guide','lift','knob','fittings')
PARENTS={'frame':'base','camera':'frame','light':'frame','dosing':'frame','guard':'dosing','guide':'base','lift':'guide','knob':'guide','fittings':'base'}
ASSET_TEXT=[('physical','Photo-informed dry reconstruction'),('direct','Exact original metric KRÜSS DSA100B'),('history','Exact historical Crystal Palace reference')]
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

SOURCE_ASSET_PATHS={'/equipment/05-08/dsa100b.glb','/simulations/crystal-palace/working-models/05-08.glb.gz'}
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
 need(source['embedded']==N['blobs']==N['bitmapReceipts']==[],'exact original direct and historical sources contain no embedded PNG, Blob or bitmap')
 return {}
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
 need(blobRequests==[] and embedded=={} and all(paths.count(k)==1 for k in SOURCE_ASSET_PATHS),'exact current original metric and historical native source fetches; no embedded-image requests')
 need(N['bitmapReceipts']==[],'exact source original no bitmap receipts')
 need(sorted(ids)==list(range(1,len(ids)+1))and T['transportOrdinal']==len(ids),'complete actual native callback chronology')
 need(paths.count(ENTRY)==1 and any(r['type']=='Document'and r['url']==origin+ROOT for r in R.values())and all(s['file']in paths for s in sites),'actual current route and source module')
 for s in sites:
  b=(dist/s['file'].lstrip('/')).read_bytes();need(len(b)==s['bytes']and SHA(b)==s['sha256'],'exact independently built native source AST module bytes')
 return len(R),sorted(set(paths)),ctx['id']
def exact(a,b,m,eps=1e-9):need(near(a,b,eps),m)
CAPTIONS={'lift':('Raise dry stage','Lower dry stage')}
def source_command_text(p,k):return CAPTIONS[k][int(bool(p[k]))]
def source_pose(p,terminal=False):
 need(type(p)is dict and set(p)==set(POSE_KEYS) and num(p['lift']) and 0<=p['lift']<=1 and (not terminal or p['lift'] in (0,1)),'exact finite source dry stage pose')
 return p
def axis(k):return k
def transition(p,k):
 source_pose(p,True);need(k=='lift','exact one source dry stage action')
 return {'lift':1-p['lift']}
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
 need(s['asset']in ASSETS and s['view']in E['views'] and available(s['view'],s['asset'],E,p) and s['ownerMap']==E['counts']['physical']['meshes']==258 and set(s['roots'])==set(ASSETS) and len({v['uuid']for v in s['roots'].values()})==3 and s['active']==s['roots'][s['asset']]['uuid'] and s['physical']==s['roots']['physical']['uuid'] and all(v['visible'] is (k==s['asset'])for k,v in s['roots'].items()),'exact current original and physical roots')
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
def member_shape(a,b,txt,scope=None):
 # Both masks are already registered under the same full-line transform.
 aa=[bool(x)for x in a.getdata()];bb=[bool(x)for x in b.getdata()];nearB=[bool(x)for x in b.filter(ImageFilter.MaxFilter(5)).getdata()];nearA=[bool(x)for x in a.filter(ImageFilter.MaxFilter(5)).getdata()]
 if not any(bb):need(sum(aa)<=max(2,a.width),'actual exact native source negative-space member');return
 need(any(aa)and sum(x and y for x,y in zip(aa,bb))/max(1,sum(x or y for x,y in zip(aa,bb)))>=.57 and sum(x and y for x,y in zip(aa,nearB))/sum(aa)>=.80 and sum(x and y for x,y in zip(bb,nearA))/sum(bb)>=.80,'actual source pinned glyph member shape and negative space '+txt)
 missing=[]
 for y in range(3,b.height-3):
  r=[x for x in range(b.width)if b.getpixel((x,y))]
  if len(r)<3:continue
  p=[x for x in range(a.width)if a.getpixel((x,y))]
  cover={x for z in p for x in range(max(0,z-2),min(a.width,z+3))}
  if sum(x in cover for x in r)<math.ceil(.45*len(r)):missing.append(y)
 need((len(missing)<=2 and not any(z==x+1 for x,z in zip(missing,missing[1:]))),'source member signed continuous core under shared registration '+txt)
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
  need(len(g['labels'])==len(ex['labels'])==6,'exact native source six plaque texture roster')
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
 need([(x['id'],x['tag'],x['className'])for x in rows]==FLOW_ROWS and f['section']['tag']=='SECTION'and f['section']['id']=='dsa-doc-section'and f['owner']['id']=='dsa-doc-frame'and f['owner']['className']==''and f['canvas']['id']==DOC and f['canvas']['tag']=='CANVAS','exact current source layout direct child identities')
 b=f['owner']['rect'];need(f['canvas']['rect']==r and all(rect(x['rect'])for x in [f['section'],*rows,f['owner']])and near([r['x'],r['y'],r['right']],[b['x']+1,b['y']+1,b['right']-1]) and (zero and r['height']==0 or not zero and near(r['bottom'],b['bottom']-1)),'actual source 1px frame border and current canvas relation')
 if controls is not None:need(f['controls']==controls,'actual source snapshot upstream controls exact')
 return True

def heading_check(l):
 h=l['heading'];w=l['root']['client'][0];need(h['current']is True and h['tag']=='H1'and h['text']=='KRÜSS DSA100B physical review' and rect(h['rect']) and 0<h['clientWidth']<=w and h['scrollWidth']<=h['clientWidth'] and h['rect']['x']>=0 and h['rect']['right']<=w and h['textRects']and all(rect(r)and r['x']>=0 and r['right']<=w for r in h['textRects']),'actual current shared source title and native Range no horizontal overflow')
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

FLOW_ROWS=[('', 'DIV', 'dsa-toolbar'),('dsa-doc-views', 'DIV', 'dsa-toolbar')]
class SourceDOM(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.stack=[];self.labels=[]
 def handle_starttag(self,t,a):
  d=dict(a)
  if d.get('id')=='dsa-doc-label':need(len(d)==len(a),'exact source unique label HTML attributes');self.labels.append((t,d,list(self.stack)))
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
 need(t=='div'and len(cid)==1 and a=={'id':'dsa-doc-label','hidden':None,cid[0]:None}and len(parents)>=3 and parents[-1][0]=='div'and parents[-1][1].get('id')=='dsa-doc-frame'and parents[-2][0]=='section'and parents[-3][0]=='article'and parents[-3][1].get('id')=='dsa-doc-root','actual exact built source scope label and direct source ancestry')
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
 heading_check(l);hd=l['heading'];need(hd['current'] and hd['tag']=='H1' and hd['text']=='KRÜSS DSA100B physical review' and hd['scrollWidth']<=hd['clientWidth'] and all(v['x']>=hd['rect']['x']-.02 and v['right']<=hd['rect']['right']+.02 for v in hd['textRects']),'current source heading range containment')
 a=l['article'];o=l['owner'];d=l['canvas'];need(a['tag']=='ARTICLE' and a['current'] and 'dsa-doc' in a['className'].split() and o['id']=='dsa-doc-frame' and o['current'] and d['id']==DOC and d['current'] and inside(o['rect'],a['rect'],.001),'exact source article and canvas owner')
 if not zero:need(rect(d['rect']) and inside(d['rect'],o['rect'],.001),'current source canvas containment')
 exact(c['rect'],d['rect'],'actual canvas CSS rectangle')
 fs=[f for f in N['frames'] if f['afterOrdinal']<q['ordinal']];need(fs and fs[-1]['ordinal']==g['lastFrame']==c['renderOrdinal'] and g['context']==1 and g['bad']==0 and g['nativeLost'] is c['nativeLost'],'exact current frame record')
 f=fs[-1]
 camera_check(c,s,f,zero,initial,reflow,E)
 b=q['controls'];sel=b['asset'];unavailable=zero or c['nativeLost'];need(sel['id']=='dsa-doc-asset' and sel['tag']=='SELECT' and sel['current'] and sel['value']==s['asset'] and [(o['value'],o['text']) for o in sel['options']]==ASSET_TEXT and all(o['disabled'] is False and o['selected'] is(o['value']==s['asset']) for o in sel['options']) and sel['disabled'] is unavailable,'current exact source SELECT')
 for k in DURATIONS:
  v=b[k];need(v['current'] and v['id']=='dsa-doc-'+k and v['tag']=='BUTTON' and v['disabled'] is(unavailable or s['asset']!='physical' or not admitted(s['pose'],k)) and v['text']==source_command_text(s['pose'],k),'actual exact source dry control '+k)
 need(b['reset']['current'] and b['reset']['id']=='dsa-doc-reset' and b['reset']['disabled'] is unavailable,'actual source reset readiness')
 need(b['labels']['current']and b['labels']['checked']is s['labelOn']and b['labels']['disabled']is unavailable,'canonical source floating label control')
 need([v['view']for v in b['views']]==list(E['views'])and all(v['current']and v['pressed']==str(v['view']==s['view']).lower()and v['disabled']is(unavailable or not available(v['view'],s['asset'],E,s['pose']))for v in b['views']),'canonical source view roster')
 if unavailable:need(b['status']==('Native graphics lost. Prior dry pose restored.'if c['nativeLost']else'Verified current model unavailable.'),'actual current source unavailable status')
 else:
  title={'physical':'Photo-informed dry KRÜSS DSA100B reconstruction','direct':'Exact original metric KRÜSS DSA100B','history':'Exact historical Crystal Palace reference'}[s['asset']]
  p=s['pose']
  want=title+' · '+('Same stage '+('raised dry display'if p['lift']else'lower dry display')+'. Empty syringe, inactive optics, no contact or measurement.' if s['asset']=='physical'else'Source geometry shown unchanged and passive.')
  need(b['status']==want,'actual exact current documentary status')
 label=l['label'];need(label['current'] and label['parent']=='dsa-doc-frame' and label['checked'] is s['labelOn'],'current source label owner')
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
  need(arm is hit is None and early['type']=='click'and early['id']=='dsa-doc-'+k and early['tag']=='BUTTON'and early['view']is None,'actual current exact source named dry control')
 else:
  need(early['type']=='pointerup'and early['id']==DOC and early['tag']=='CANVAS'and early['pointOwnsCanvas']is True and early['context']==1 and early['nativeLost']is False and early['buttons']==0 and arm in interval(N,a,z,'arms')and hit in interval(N,a,z,'hits'),'actual exact current physical source ray release')
  need(early['ordinal']==arm['eventOrdinal']==hit['eventOrdinal']<arm['ordinal']==hit['armOrdinal']<hit['ordinal']<bubble['ordinal']and early['token']==arm['eventToken']==hit['eventToken']and early['time']<=arm['time']<=hit['time']<=m['start']and hit['hit']['action']==hit['hit']['effectiveAction']==k,'actual same current source ray arm and genuine dry action before motion publication')
  need(all(arm[x]==early[x]==hit[x]for x in ('documentToken','timeOrigin','url'))and all(bubble[x]==early[x]for x in ('pointerId','pointerType','button','buttons','primary','context')),'actual same native source physical pointer and document')
 j=axis(k);vals=[f['source']['displayPose'][j]for f in frames];duration=DURATIONS[k]
 need(m['old']==p and m['next']==goal and m['action']==k and m['duration']==duration and m['generation']==old['generation']==end['generation']and frames[-1]['time']+1e-8>=m['start']+duration and frames[-1]['afterOrdinal']<z['ordinal'],'actual exact source action duration, motion lease and completed terminal draw')
 for f in frames:
  q=f['source'];same_parts(old,q);need(all(q[k]==old[k]for k in held) and q['selected']==chosen['selected'],'actual moving source frame retains native source root, named camera, source selection and label preference');motion_anchor_identity(q['anchor'],chosen['anchor']);need(q['motion']==m and q['serial']==revision and q['view']==view and q['asset']==old['asset']==end['asset']=='physical'and q['active']==old['active']==end['active']and q['generation']==m['generation']and m['start']<=f['time'] and all(q['displayPose'][v]==p[v]for v in POSE_KEYS if v!=j),'actual same-source exactly one dry axis and all unrelated part state held')
 need(any(min(p[j],goal[j])<v<max(p[j],goal[j])for v in vals)and all((v-u)*(goal[j]-p[j])>=-1e-10 for u,v in zip(vals,vals[1:]))and abs(vals[-1]-goal[j])<1e-9,'actual genuine monotone intermediate and terminal source dry motion')
 terminal=[f for f in interval(N,a,z,'frames') if frames[-1]['afterOrdinal']<f['ordinal'] and not f['source']['moving']];need(terminal and terminal[-1]['afterOrdinal']<z['ordinal'] and terminal[-1]['ordinal']==z['camera']['renderOrdinal'],'actual DSA100B same source committed idle redraw before checkpoint')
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
 relevant=[e for e in rows if e['id']=='dsa-doc-asset'and e['type']in ('keydown','input','change','keyup')]
 plan=[(k,stage)for k in ('keydown','input','change','keyup')for stage in ('early','bubble')]
 need([(r['type'],r['stage'])for r in relevant]==plan and len({r['token']for r in relevant})==4 and all(type(r['token'])is int and r['token']>0 for r in relevant),'actual complete trusted native SELECT down/input/change/up early and bubble roster')
 for i,r in enumerate(relevant):
  t,stage=plan[i];prior=i<5;value=old['asset']if t=='keydown'else new['asset'];src=old if prior else new;sel=x['controls']['asset']if t=='keydown'else z['controls']['asset']
  need(r['id']==sel['id']=='dsa-doc-asset'and r['tag']==sel['tag']=='SELECT'and r['trusted']is r['targetCurrent']is True and r['phase']==(1 if stage=='early'else 3)and r['key']==(key if t in ('keydown','keyup')else None),'actual native trusted owned SELECT key, input, change and completed bubble phase')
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
 rows=[q for q in interval(N,x,z,'events')if q['id']=='dsa-doc-labels'and q['type']in ('input','change')]
 need([(q['type'],q['stage'])for q in rows]==[('input','early'),('input','bubble'),('change','early'),('change','bubble')] and rows[0]['token']==rows[1]['token']!=rows[2]['token']==rows[3]['token'],'actual native source checkbox exact change lifecycle')
 for i,q in enumerate(rows):
  src=q['source'];need(q['trusted']is q['targetCurrent']is True and q['tag']=='INPUT'and q['phase']==(1 if i%2==0 else 3)and q['checked']is target and src['labelOn']is (target if i==3 else old['labelOn'])and all(src[k]==old[k]for k in keys),'actual checkbox only synchronously commits source preference at change')
 need(all(q['documentToken']==x['documentToken']==z['documentToken']and q['timeOrigin']==x['timeOrigin']==z['timeOrigin']and q['url']==x['url']==z['url']and q['writes']==0 for q in rows),'actual same current native label source document')
 fs=[f for f in interval(N,x,z,'frames')if f['source']['labelOn'] is target];need(fs and rows[2]['ordinal']<fs[0]['ordinal']<fs[0]['afterOrdinal']<rows[3]['ordinal'] and fs[0]['after']['draws']>fs[0]['before']['draws'],'actual source preference redraw before native completion')
 need(a['name']==('labels-on' if target else 'labels-off') and selected_label_control_source(old) and x['layout']['label']['visible'] is (not target) and z['layout']['label']['visible'] is target and not interval(N,x,z,'arms'),'actual exact selected passive receiver visible→hidden and hidden→visible native label preference')
 X=x['camera'];Z=z['camera'];need(all(X[k]==Z[k]for k in ('scene','camera','context','active','matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom','backing','pixelRatio')) and all(abs(X['rect'][k]+X['scroll'][i]-Z['rect'][k]-Z['scroll'][i])<=1e-8 for i,k in enumerate(('x','y'))),'native label preference changes only visibility, same source camera and pure document scroll translation')
def selected_label_control_source(old):
 return old['asset']=='physical' and old['view']=='controls' and old['selected']=='Front fixed plinth side return'
def action_check(a,x,z,G,N,E,sites,origin,used):
 k=a['kind'];need(x['ordinal']<z['ordinal']and x['writes']==z['writes']==0,'exact current native source action bracket no product storage')
 rows=interval(N,x,z,'events')
 if k=='ray':ray_check(a,x,z,G,N,E,sites,origin,used)
 elif k=='button':
  early=single_click(rows,'dsa-doc-'+a['control'])
  motion_check(a['control'],x,z,N,early)
 elif k=='view':
  e=single_click(rows,view=a['target']);old=x['source'];end=z['source']
  need(end['view']==a['target'] and end['pose']==old['pose'] and end['serial']==old['serial']+1 and end['active']==old['active'] and end['selected']==old['selected'] and end['anchor']==old['anchor'],'actual exact source named camera transition only')
  bb=[v for v in rows if v['token']==e['token']and v['stage']=='bubble'];need(len(bb)==1,'exact one native named source view bubble');b=bb[0]
  need(e['id']==b['id']=='dsa-doc-view-'+a['target'] and e['tag']==b['tag']=='BUTTON' and e['type']==b['type']=='click' and e['view']==b['view']==a['target'] and e['phase']==1 and b['phase']==3 and e['trusted']is e['targetCurrent']is b['trusted']is b['targetCurrent']is True and e['ordinal']<b['ordinal'] and x['time']<=e['time']<=b['time']<=z['time'] and not e['hidden'] and not b['hidden'] and not e['defaultPrevented'] and not b['defaultPrevented'] and e['targetDocument']is b['targetDocument']is e['targetWindow']is b['targetWindow']is False,'actual exact named source button early and same completed dispatch')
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
def map_palettes(E):
 need(E['source']['embedded']==[],'exact original current DSA100B geometry has no embedded image')
 return True
def native_map_owner(g,E,N,history):
 need(g['mappedImages']==[] and E['source']['embedded']==N['bitmapReceipts']==[],'exact source original no bitmap custody')
 if g['source']['asset']!='physical':need(all(m['map'] is None for r in g['meshes']for m in r['material']),'exact immutable original source material no map')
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
# Finite independently diagnosed actual first native source shader registrations.
# Only these exact documented source row/view/pose/viewport and pixel
# locations may supplement the otherwise unchanged opaque continuity gate.
DSA_SHADE_PROFILES=json.loads('[{"asset":"physical","view":"dosing","pose":{"lift":0},"theme":"dark","rect":[26,193.171875,701,458],"path":[0,21,45,3],"name":"Camera fixed black concentric barrel","owner":"camera","action":null,"effectiveAction":null,"material":[{"name":"blackpaint","color":"262b2d","side":0,"metalness":0.2,"roughness":0.62,"transparent":false,"opacity":1,"depthWrite":true,"map":null}],"V":[0.3477297064845102,0.14318282031715124,0.9265973943381358],"mode":"curve","points":{"131,562":{"rgb":[39,41,37],"faces":[75,75,75,75,76,75,75,75,76,75,75,75,76,75,75,75,76,75,75,75],"N":[[-1.9277388492516994e-17,0.31482364377773636,0.9491501848066558],[-1.9221918350463365e-17,0.31391774760507113,0.9494501818097455],[-2.0307745806823514e-17,0.33165065580595293,0.943402269715036]],"derivative":0.017424162321692915,"predicted":[39,41,37]},"131,563":{"rgb":[39,40,36],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76],"N":[[-1.825954359991679e-17,0.2982009751318648,0.954503105511137],[-1.8205120925140132e-17,0.29731218540032445,0.9547803225938849],[-1.7243144139459737e-17,0.28160191219934644,0.9595313246818321]],"derivative":0.017102083775314247,"predicted":[38,40,36]},"131,564":{"rgb":[38,39,36],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76],"N":[[-1.7243144139459737e-17,0.28160191219934644,0.9595313246818321],[-1.7188324830546855e-17,0.2807066449408155,0.9597936129637824],[-1.825954359991679e-17,0.2982009751318648,0.954503105511137]],"derivative":0.017102083775314247,"predicted":[38,39,36]},"131,565":{"rgb":[37,39,35],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76],"N":[[-1.6219782743417162e-17,0.2648891522308923,0.9642788689121001],[-1.616461467798375e-17,0.26398818934617585,0.9645259125009175],[-1.5190360915160978e-17,0.24807741789390803,0.9687402101343225]],"derivative":0.01723657156224742,"predicted":[37,39,35]},"131,566":{"rgb":[36,38,34],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76],"N":[[-1.5190360915160978e-17,0.24807741789390803,0.9687402101343225],[-1.513489312337906e-17,0.24717156010648406,0.9689717332691015],[-1.6219782743417162e-17,0.2648891522308923,0.9642788689121001]],"derivative":0.01723657156224742,"predicted":[36,38,34]},"131,567":{"rgb":[35,37,34],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76],"N":[[-1.415579971404826e-17,0.2311817512292723,0.9729105806283365],[-1.410008216198627e-17,0.2302718145469672,0.9731263491578301],[-1.3117035649655575e-17,0.21421744659909492,0.9767859978380954]],"derivative":0.01730902430162501,"predicted":[35,37,34]},"131,568":{"rgb":[35,36,33],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76],"N":[[-1.3117035649655575e-17,0.21421744659909492,0.9767859978380954],[-1.3061119014661034e-17,0.21330425864580374,0.9769858203902265],[-1.415579971404826e-17,0.2311817512292723,0.9729105806283365]],"derivative":0.01730902430162501,"predicted":[35,36,33]},"130,563":{"rgb":[38,40,36],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76],"N":[[-1.8205120925140132e-17,0.29731218540032445,0.9547803225938849],[-1.825954359991679e-17,0.2982009751318648,0.954503105511137],[-1.7188324830546855e-17,0.2807066449408155,0.9597936129637824]],"derivative":0.017106493292764285,"predicted":[38,40,36]},"132,563":{"rgb":[39,40,37],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76],"N":[[-1.8313943632326695e-17,0.2990893950854955,0.9542250959534613],[-1.8368320888239982e-17,0.2999774430707093,0.9539462949499616],[-1.7297943341933667e-17,0.28249685109481154,0.9592682258479722]],"derivative":0.01709763084645491,"predicted":[39,40,37]},"130,566":{"rgb":[36,38,34],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76],"N":[[-1.513489312337906e-17,0.24717156010648406,0.9689717332691015],[-1.5190360915160978e-17,0.24807741789390803,0.9687402101343225],[-1.616461467798375e-17,0.26398818934617585,0.9645259125009175]],"derivative":0.01723933544883413,"predicted":[36,38,34]},"132,566":{"rgb":[36,38,35],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76],"N":[[-1.524581386461638e-17,0.2489830332877469,0.9685078467079307],[-1.530125182755605e-17,0.24988840393321188,0.9682746436728125],[-1.6274933306215925e-17,0.2657898292758946,0.9640309988031975]],"derivative":0.01723376283105979,"predicted":[36,38,34]}}},{"asset":"physical","view":"stage","pose":{"lift":1},"theme":"dark","rect":[26,193.171875,701,458],"path":[0,21,46,1],"name":"Supported opposed illumination housing","owner":"light","action":null,"effectiveAction":null,"material":[{"name":"iron","color":"353d40","side":0,"metalness":0.24,"roughness":0.61,"transparent":false,"opacity":1,"depthWrite":true,"map":null}],"V":[0.5110302257075154,0.20717441582737126,0.8342223143982144],"mode":"flat","points":{"551,285":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,285":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,286":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,287":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,288":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,289":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,290":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,291":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,292":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,293":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,294":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,295":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,296":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,297":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,298":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,299":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,300":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,301":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,302":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,303":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,304":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,305":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,306":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,307":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,308":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,309":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,310":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,311":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,312":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,313":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,86],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,314":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,86,86,87,86,86,86,86,86,86,86],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"552,315":{"rgb":[37,40,37],"faces":[86,86,86,86,86,86,86,86,86,86,86,86,85,86,86,86,85],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"553,285":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"551,288":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"553,288":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"551,291":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"553,291":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"551,294":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"553,294":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"551,297":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"553,297":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"551,300":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"553,300":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"551,303":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"553,303":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"551,306":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"553,306":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"551,309":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"553,309":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"551,312":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"553,312":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,86,87,87,86,86],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"551,315":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,86,87,86,86,86],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]}}},{"asset":"physical","view":"dosing","pose":{"lift":0},"theme":"dark","rect":[78.5,155.59375,1268,688],"path":[0,21,45,3],"name":"Camera fixed black concentric barrel","owner":"camera","action":null,"effectiveAction":null,"material":[{"name":"blackpaint","color":"262b2d","side":0,"metalness":0.2,"roughness":0.62,"transparent":false,"opacity":1,"depthWrite":true,"map":null}],"V":[0.3477297064845102,0.14318282031715124,0.9265973943381358],"mode":"curve","points":{"332,709":{"rgb":[40,41,37],"faces":[75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,75],"N":[[-1.9886253923839177e-17,0.3247671709347868,0.9457939969586479],[-1.984940684951069e-17,0.3241654125405635,0.9460004150698912],[-2.0571009085211497e-17,0.33595007144624983,0.9418797956720697]],"derivative":0.011592389452513369,"predicted":[40,41,37]},"332,710":{"rgb":[39,41,37],"faces":[75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,76],"N":[[-1.9199717973302862e-17,0.3135551879295987,0.9495699785284041],[-1.9162783663854218e-17,0.31295200487776775,0.9497689417131862],[-1.852161504720665e-17,0.3024809266821896,0.9531554380023668]],"derivative":0.011440800395977724,"predicted":[39,41,37]},"332,711":{"rgb":[39,40,37],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,75],"N":[[-1.852161504720665e-17,0.3024809266821896,0.9531554380023668],[-1.8485462075653403e-17,0.30189050384807603,0.9533426056179146],[-1.9199717973302862e-17,0.3135551879295987,0.9495699785284041]],"derivative":0.011440800395977724,"predicted":[39,40,37]},"332,712":{"rgb":[38,40,36],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76],"N":[[-1.784714086905214e-17,0.2914659273975822,0.9565812109623872],[-1.7810803062026408e-17,0.2908724859711364,0.956761828724877],[-1.7169348715553865e-17,0.28039674146366106,0.9598841947738075]],"derivative":0.011397910360131464,"predicted":[38,40,36]},"332,713":{"rgb":[38,39,36],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76],"N":[[-1.7169348715553865e-17,0.28039674146366106,0.9598841947738075],[-1.7132839965564426e-17,0.2798005083267701,0.9600581625818724],[-1.784714086905214e-17,0.2914659273975822,0.9565812109623872]],"derivative":0.011397910360131464,"predicted":[38,39,36]},"332,714":{"rgb":[37,39,35],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76],"N":[[-1.648849944555388e-17,0.26927762902863145,0.9630625932434084],[-1.645183390301782e-17,0.2686788352751448,0.9632298186181696],[-1.5804858480473093e-17,0.2581129247532659,0.9661147540925532]],"derivative":0.011458820661831515,"predicted":[37,39,35]},"332,715":{"rgb":[37,38,35],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76],"N":[[-1.5804858480473093e-17,0.2581129247532659,0.9661147540925532],[-1.5768050526604173e-17,0.2575118052462285,0.9662751524068226],[-1.648849944555388e-17,0.26927762902863145,0.9630625932434084]],"derivative":0.011458820661831515,"predicted":[37,38,35]},"332,716":{"rgb":[36,38,34],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76],"N":[[-1.5118695291573616e-17,0.24690702943726248,0.9690391730030663],[-1.5081759510363823e-17,0.24630382235133919,0.9691926676853885],[-1.443028287145258e-17,0.23566440138808403,0.9718344971847811]],"derivative":0.0115015115240584,"predicted":[36,38,34]},"332,717":{"rgb":[36,37,34],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76],"N":[[-1.443028287145258e-17,0.23566440138808403,0.9718344971847811],[-1.4393234020873565e-17,0.2350593477392432,0.9719810198972001],[-1.5118695291573616e-17,0.24690702943726248,0.9690391730030663]],"derivative":0.0115015115240584,"predicted":[36,37,34]},"332,718":{"rgb":[35,37,33],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76],"N":[[-1.3739897192167984e-17,0.2243895475714819,0.9744995284455841],[-1.3702750174724292e-17,0.22378289073609317,0.9746390192341972],[-1.3047816652503007e-17,0.21308701458463683,0.9770332257479305]],"derivative":0.011525727064117697,"predicted":[35,37,33]},"332,719":{"rgb":[35,36,33],"faces":[76,76,76,76,77,76,76,76,77,76,76,76,77,76,76,76,76,76,76,76],"N":[[-1.3047816652503007e-17,0.21308701458463683,0.9770332257479305],[-1.301058648527392e-17,0.21247899981021712,0.9771656331654576],[-1.3739897192167984e-17,0.2243895475714819,0.9744995284455841]],"derivative":0.011525727064117697,"predicted":[35,36,33]},"331,709":{"rgb":[40,41,37],"faces":[75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,75],"N":[[-1.984940684951069e-17,0.3241654125405635,0.9460004150698912],[-1.9886253923839177e-17,0.3247671709347868,0.9457939969586479],[-2.053426528056243e-17,0.335349999573861,0.9420936141306826]],"derivative":0.011593066550047992,"predicted":[40,41,37]},"333,709":{"rgb":[40,41,37],"faces":[75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,75],"N":[[-1.9923095856374647e-17,0.3253688453571586,0.9455871797306419],[-1.995993260082084e-17,0.3259704350516036,0.9453799635449591],[-2.060774688804796e-17,0.33655004530160126,0.9416655813012865]],"derivative":0.011591698024922104,"predicted":[40,41,37]},"331,712":{"rgb":[38,40,36],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76],"N":[[-1.7810803062026408e-17,0.2908724859711364,0.956761828724877],[-1.784714086905214e-17,0.2914659273975822,0.9565812109623872],[-1.7132839965564426e-17,0.2798005083267701,0.9600581625818724]],"derivative":0.011399781851937907,"predicted":[38,40,36]},"333,712":{"rgb":[38,40,36],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76],"N":[[-1.7883469095064478e-17,0.2920592123542055,0.9564002386443874],[-1.7919787699988296e-17,0.29265234018653,0.9562189120611176],[-1.7205848637811402e-17,0.2809928304327499,0.9597098672231062]],"derivative":0.011396025997706005,"predicted":[38,40,36]},"331,715":{"rgb":[37,38,35],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76],"N":[[-1.5768050526604173e-17,0.2575118052462285,0.9662751524068226],[-1.5804858480473093e-17,0.2581129247532659,0.9661147540925532],[-1.645183390301782e-17,0.2686788352751448,0.9632298186181696]],"derivative":0.011460207256051791,"predicted":[37,38,35]},"333,715":{"rgb":[37,38,35],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76],"N":[[-1.5841659151225006e-17,0.25871392531797693,0.965953986919959],[-1.5878452496774788e-17,0.25931480625305936,0.9657928511114265],[-1.6525156926817143e-17,0.26987629113154327,0.9628950033545104]],"derivative":0.0114574209079491,"predicted":[37,38,35]},"331,718":{"rgb":[35,37,33],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76],"N":[[-1.3702750174724292e-17,0.22378289073609317,0.9746390192341972],[-1.3739897192167984e-17,0.2243895475714819,0.9744995284455841],[-1.301058648527392e-17,0.21247899981021712,0.9771656331654576]],"derivative":0.01152612145644813,"predicted":[35,37,33]},"333,718":{"rgb":[35,37,33],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76],"N":[[-1.3777039315690971e-17,0.2249961244830812,0.9743596584257753],[-1.3814176501943513e-17,0.22560262076293588,0.9742194093246629],[-1.3085042735138957e-17,0.21369496265258922,0.9769004365527268]],"derivative":0.01152531924928682,"predicted":[35,37,33]}}},{"asset":"physical","view":"stage","pose":{"lift":1},"theme":"dark","rect":[78.5,155.59375,1268,688],"path":[0,21,45,3],"name":"Camera fixed black concentric barrel","owner":"camera","action":null,"effectiveAction":null,"material":[{"name":"blackpaint","color":"262b2d","side":0,"metalness":0.2,"roughness":0.62,"transparent":false,"opacity":1,"depthWrite":true,"map":null}],"V":[0.5110302257075154,0.20717441582737126,0.8342223143982144],"mode":"curve","points":{"522,229":{"rgb":[39,41,38],"faces":[74,73,73,74,74,73,73,74,74,73,73,74,74,73,73,74,74,74,74,72],"N":[[-2.7721422814468593e-17,0.45272519032682984,0.8916501006804944],[-2.7575385254845286e-17,0.45034021596919727,0.8928570377618228],[-2.8905654080482606e-17,0.47206515538856425,0.8815636613812816]],"derivative":0.020702260033977293,"predicted":[39,41,38]},"522,230":{"rgb":[39,41,37],"faces":[74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74],"N":[[-2.6563950608724337e-17,0.43382223455724767,0.9009984843515311],[-2.6415979599015493e-17,0.43140568456349737,0.9021580434304736],[-2.539187905507137e-17,0.41468085334269894,0.9099669169101541]],"derivative":0.020310474921622773,"predicted":[39,41,37]},"522,231":{"rgb":[38,40,37],"faces":[74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74],"N":[[-2.539187905507137e-17,0.41468085334269894,0.9099669169101541],[-2.524216091566968e-17,0.4122357705557833,0.911077202806809],[-2.6563950608724337e-17,0.43382223455724767,0.9009984843515311]],"derivative":0.020310474921622773,"predicted":[38,40,37]},"522,232":{"rgb":[38,40,36],"faces":[74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74],"N":[[-2.4206704859664904e-17,0.39532548974982606,0.9185411025937055],[-2.4055433997094722e-17,0.39285504906924895,0.9196004080146976],[-2.3009984193080068e-17,0.375781557972945,0.92670827161919]],"derivative":0.020562738630504895,"predicted":[38,39,36]},"522,233":{"rgb":[37,39,35],"faces":[74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74],"N":[[-2.3009984193080068e-17,0.375781557972945,0.92670827161919],[-2.28573618470056e-17,0.3732890458918524,0.9277150900018553],[-2.4206704859664904e-17,0.39532548974982606,0.9185411025937055]],"derivative":0.020562738630504895,"predicted":[37,39,35]},"522,234":{"rgb":[36,38,35],"faces":[74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74],"N":[[-2.1803322520430793e-17,0.35607527724728233,0.9344572740009417],[-2.1649555428052174e-17,0.3535640700403955,0.9354103101722102],[-2.0588363850403934e-17,0.33623349627237703,0.9417786555154314]],"derivative":0.02070470686141193,"predicted":[36,38,35]},"522,235":{"rgb":[36,38,34],"faces":[74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74],"N":[[-2.0588363850403934e-17,0.33623349627237703,0.9417786555154314],[-2.0433662848863283e-17,0.33370703717155004,0.9426768339904115],[-2.1803322520430793e-17,0.35607527724728233,0.9344572740009417]],"derivative":0.02070470686141193,"predicted":[36,38,34]},"522,236":{"rgb":[35,37,34],"faces":[75,74,75,75,76,74,75,75,76,74,74,75,75,74,74,75,75,75,75,76],"N":[[-1.9366779570764075e-17,0.31628351088203494,0.9486647146089779],[-1.921135815954257e-17,0.3137452865984183,0.9495071854058168],[-1.8147315949576973e-17,0.29636815850485915,0.9550737744407176]],"derivative":0.020615509137084986,"predicted":[35,37,34]},"522,237":{"rgb":[34,36,33],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,75],"N":[[-1.8147315949576973e-17,0.29636815850485915,0.9550737744407176],[-1.799241053753289e-17,0.2938383611336606,0.9558551237118962],[-1.9366779570764075e-17,0.31628351088203494,0.9486647146089779]],"derivative":0.020615509137084986,"predicted":[34,36,33]},"521,231":{"rgb":[38,40,36],"faces":[74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74],"N":[[-2.524216091566968e-17,0.4122357705557833,0.911077202806809],[-2.539187905507137e-17,0.41468085334269894,0.9099669169101541],[-2.6415979599015493e-17,0.43140568456349737,0.9021580434304736]],"derivative":0.02032968395013013,"predicted":[38,40,36]},"523,231":{"rgb":[38,40,37],"faces":[74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74],"N":[[-2.554138607780508e-17,0.4171224883327835,0.9088502790487918],[-2.5690678866457174e-17,0.4195606246148081,0.9077273171348499],[-2.6711686382548682e-17,0.4362349428574658,0.8998328037086355]],"derivative":0.020290839839241542,"predicted":[38,40,37]},"521,234":{"rgb":[36,38,35],"faces":[74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74],"N":[[-2.1649555428052174e-17,0.3535640700403955,0.9354103101722102],[-2.1803322520430793e-17,0.35607527724728233,0.9344572740009417],[-2.0433662848863283e-17,0.33370703717155004,0.9426768339904115]],"derivative":0.020709936559223208,"predicted":[36,38,35]},"523,234":{"rgb":[36,38,35],"faces":[74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74,74],"N":[[-2.1956955940825865e-17,0.3585843014250248,0.9334973480259743],[-2.211045229859446e-17,0.3610910872002211,0.9325305500328461],[-2.0742958115296594e-17,0.3387582122314741,0.9408734631424862]],"derivative":0.020699024897184642,"predicted":[36,38,35]},"521,237":{"rgb":[34,36,33],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,75],"N":[[-1.799241053753289e-17,0.2938383611336606,0.9558551237118962],[-1.8147315949576973e-17,0.29636815850485915,0.9550737744407176],[-1.921135815954257e-17,0.3137452865984183,0.9495071854058168]],"derivative":0.020596467180348355,"predicted":[34,36,33]},"523,237":{"rgb":[34,36,33],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,74],"N":[[-1.8302040611734015e-17,0.2988950040063993,0.9542860035544977],[-1.8456581436392435e-17,0.3014188472137569,0.9534918345451784],[-1.952212143808694e-17,0.3188204361152227,0.9478151346730538]],"derivative":0.020636289513159628,"predicted":[34,36,33]}}},{"asset":"physical","view":"specimen","pose":{"lift":1},"theme":"dark","rect":[78.5,155.59375,1268,688],"path":[0,21,45,4],"name":"Camera knurled focus annular collar core","owner":"camera","action":null,"effectiveAction":null,"material":[{"name":"iron","color":"353d40","side":0,"metalness":0.24,"roughness":0.61,"transparent":false,"opacity":1,"depthWrite":true,"map":null}],"V":[0.24297518805213833,0.17151189744856818,0.9547495624636965],"mode":"curve","points":{"205,376":{"rgb":[37,41,38],"faces":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"N":[[2.6138947107273143e-18,-0.04268813950784424,0.9990884459072472],[2.5896337233475984e-18,-0.04229192752210011,0.9991052961857751],[3.169777875183623e-18,-0.05176640037925099,0.9986592210517936]],"derivative":0.00887239652457597,"predicted":[37,41,38]},"205,377":{"rgb":[36,41,38],"faces":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"N":[[3.169777875183623e-18,-0.05176640037925099,0.9986592210517936],[3.145513376312379e-18,-0.05137013104649911,0.9986796831999064],[2.6138947107273143e-18,-0.04268813950784424,0.9990884459072472]],"derivative":0.00887239652457597,"predicted":[36,41,38]},"205,378":{"rgb":[36,40,38],"faces":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"N":[[3.725669498040161e-18,-0.0608447993868143,0.998147238831816],[3.701407510904291e-18,-0.06044857107381337,0.9981713130796408],[4.281431504595379e-18,-0.06992108159956927,0.9975525261097514]],"derivative":0.008842940808846345,"predicted":[36,40,38]},"205,379":{"rgb":[35,40,37],"faces":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"N":[[4.281431504595379e-18,-0.06992108159956927,0.9975525261097514],[4.257178057920259e-18,-0.06952499276287488,0.9975802099988362],[3.725669498040161e-18,-0.0608447993868143,0.998147238831816]],"derivative":0.008842940808846345,"predicted":[35,40,37]},"205,380":{"rgb":[35,39,37],"faces":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"N":[[4.836925783553297e-18,-0.07899299148891857,0.9968751713708349],[4.812686904084068e-18,-0.07859714055274664,0.9969064597528355],[5.3920143584621775e-18,-0.08805827572843847,0.9961153246867224]],"derivative":0.008804658250140707,"predicted":[35,39,37]},"205,381":{"rgb":[35,39,36],"faces":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"N":[[5.3920143584621775e-18,-0.08805827572843847,0.9961153246867224],[5.367796063480403e-18,-0.08766276096245293,0.9961502097276494],[4.836925783553297e-18,-0.07899299148891857,0.9968751713708349]],"derivative":0.008804658250140707,"predicted":[35,39,36]},"205,382":{"rgb":[34,38,36],"faces":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"N":[[5.9465595590083874e-18,-0.09711468599131981,0.9952731975517112],[5.922367848865024e-18,-0.09671960538868683,0.9953116687417348],[6.500424191667747e-18,-0.10615998173731596,0.9943490625919718]],"derivative":0.008757658957041004,"predicted":[34,38,36]},"205,383":{"rgb":[34,38,35],"faces":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"N":[[6.500424191667747e-18,-0.10615998173731596,0.9943490625919718],[6.476265042354632e-18,-0.10576543289338716,0.9943911067607526],[5.9465595590083874e-18,-0.09711468599131981,0.9952731975517112]],"derivative":0.008757658957041004,"predicted":[34,38,35]},"204,378":{"rgb":[36,40,38],"faces":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"N":[[3.749931238240937e-18,-0.06124102366705918,0.9981230069586667],[3.774192720019496e-18,-0.06163724372694902,0.9980986174651004],[4.3056844411829484e-18,-0.0703171621059019,0.9975246847639272]],"derivative":0.008842199220990693,"predicted":[36,40,38]},"204,381":{"rgb":[34,39,36],"faces":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"N":[[5.4162316181486104e-18,-0.08845377358676822,0.9960802828779719],[5.440447831108558e-18,-0.08884925435075748,0.9960450843216457],[4.861163890039375e-18,-0.07938882980131783,0.9968437258180328]],"derivative":0.008803725093327858,"predicted":[34,39,36]},"206,381":{"rgb":[35,39,36],"faces":[80,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"N":[[5.367796063480403e-18,-0.08766276096245293,0.9961502097276494],[5.3920143584621775e-18,-0.08805827572843847,0.9961153246867224],[4.812686904084068e-18,-0.07859714055274664,0.9969064597528355]],"derivative":0.008805587253529368,"predicted":[35,39,36]}}},{"asset":"physical","view":"stage","pose":{"lift":1},"theme":"dark","rect":[26,192.96875,253,458],"path":[0,21,46,1],"name":"Supported opposed illumination housing","owner":"light","action":null,"effectiveAction":null,"material":[{"name":"iron","color":"353d40","side":0,"metalness":0.24,"roughness":0.61,"transparent":false,"opacity":1,"depthWrite":true,"map":null}],"V":[0.5110302257075154,0.20717441582737126,0.8342223143982144],"mode":"flat","points":{"249,346":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"250,346":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"251,346":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"252,346":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"253,346":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"254,346":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"255,346":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"256,346":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"257,346":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"258,346":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"259,346":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"260,346":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,86],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"261,346":{"rgb":[37,40,37],"faces":[86,87,87,86,86,86,86,86,86,86,86,86,86,86,86,86,86],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"262,346":{"rgb":[37,40,37],"faces":[86,86,86,86,86,86,86,86,86,86,86,86,86,86,86,86,86],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"263,346":{"rgb":[37,40,37],"faces":[86,86,86,86,86,86,86,86,86,86,86,86,86,86,86,86,86],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"264,346":{"rgb":[37,40,37],"faces":[86,86,86,86,86,86,86,86,86,86,86,86,86,86,86,86,86],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"265,346":{"rgb":[37,40,37],"faces":[86,86,86,86,86,86,86,86,86,86,86,86,86,86,86,86,86],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"266,346":{"rgb":[37,40,37],"faces":[86,86,86,86,86,86,86,86,86,86,86,86,86,86,86,86,86],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"250,345":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"250,347":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"253,345":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"253,347":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"254,345":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"254,347":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"257,345":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"257,347":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"260,345":{"rgb":[37,40,37],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"260,347":{"rgb":[37,40,37],"faces":[86,87,87,87,86,87,87,86,86,86,86,86,86,86,86,86,86],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"263,345":{"rgb":[37,40,37],"faces":[86,86,86,86,86,86,86,86,86,86,86,86,86,86,86,86,86],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"263,347":{"rgb":[37,40,37],"faces":[86,86,86,86,86,86,86,86,86,86,86,86,86,86,86,86,86],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"266,345":{"rgb":[37,40,37],"faces":[86,86,86,86,86,86,86,86,86,86,86,86,86,86,86,86,86],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]},"266,347":{"rgb":[37,40,37],"faces":[86,86,86,86,86,86,86,86,86,86,86,86,86,86,86,86,86],"normal":[1,0,0],"predicted":[37,40,37],"flatFaces":[86,87]}}},{"asset":"physical","view":"overview","pose":{"lift":0},"theme":"dark","rect":[26,192.671875,323,458],"path":[0,21,46,1],"name":"Supported opposed illumination housing","owner":"light","action":null,"effectiveAction":null,"material":[{"name":"iron","color":"353d40","side":0,"metalness":0.24,"roughness":0.61,"transparent":false,"opacity":1,"depthWrite":true,"map":null}],"V":[0.5449759423890262,0.24893962800486394,0.800643668448076],"mode":"flat","points":{"220,406":{"rgb":[37,41,38],"faces":[67,67,67,67,67,67,67,67,67,67,67,67,67,67,67,67,67],"normal":[0,0,1],"predicted":[36,41,38],"flatFaces":[66,67]},"221,406":{"rgb":[37,41,38],"faces":[67,67,67,67,67,67,67,67,67,67,67,67,67,67,67,67,67],"normal":[0,0,1],"predicted":[36,41,38],"flatFaces":[66,67]},"222,406":{"rgb":[37,41,38],"faces":[67,67,67,67,67,67,67,67,67,67,67,67,67,67,67,67,67],"normal":[0,0,1],"predicted":[36,41,38],"flatFaces":[66,67]},"223,406":{"rgb":[37,41,38],"faces":[67,67,67,67,67,67,67,67,67,67,67,67,67,67,67,67,67],"normal":[0,0,1],"predicted":[36,41,38],"flatFaces":[66,67]},"224,406":{"rgb":[37,41,38],"faces":[67,67,67,67,67,67,67,67,67,67,67,67,67,67,67,67,67],"normal":[0,0,1],"predicted":[36,41,38],"flatFaces":[66,67]},"225,406":{"rgb":[37,41,38],"faces":[67,67,67,67,67,67,67,67,67,67,67,67,67,67,67,67,67],"normal":[0,0,1],"predicted":[36,41,38],"flatFaces":[66,67]},"226,406":{"rgb":[37,41,38],"faces":[67,66,67,67,67,66,66,67,67,66,66,66,67,66,66,66,66],"normal":[0,0,1],"predicted":[36,41,38],"flatFaces":[66,67]},"227,406":{"rgb":[37,41,38],"faces":[66,66,66,66,66,66,66,66,66,66,66,66,66,66,66,66,66],"normal":[0,0,1],"predicted":[36,41,38],"flatFaces":[66,67]},"228,406":{"rgb":[37,41,38],"faces":[66,66,66,66,66,66,66,66,66,66,66,66,66,66,66,66,66],"normal":[0,0,1],"predicted":[36,41,38],"flatFaces":[66,67]},"229,406":{"rgb":[37,41,38],"faces":[66,66,66,66,66,66,66,66,66,66,66,66,66,66,66,66,66],"normal":[0,0,1],"predicted":[36,41,38],"flatFaces":[66,67]},"230,406":{"rgb":[37,41,38],"faces":[66,66,66,66,66,66,66,66,66,66,66,66,66,66,66,66,66],"normal":[0,0,1],"predicted":[36,41,38],"flatFaces":[66,67]},"231,406":{"rgb":[37,41,38],"faces":[66,66,66,66,66,66,66,66,66,66,66,66,66,66,66,66,66],"normal":[0,0,1],"predicted":[36,41,38],"flatFaces":[66,67]},"232,406":{"rgb":[37,41,38],"faces":[66,66,66,66,66,66,66,66,66,66,66,66,66,66,66,66,66],"normal":[0,0,1],"predicted":[36,41,38],"flatFaces":[66,67]},"233,406":{"rgb":[37,41,38],"faces":[66,66,66,66,66,66,66,66,66,66,66,66,66,66,66,66,66],"normal":[0,0,1],"predicted":[36,41,38],"flatFaces":[66,67]},"235,406":{"rgb":[36,40,36],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[36,40,36],"flatFaces":[86,87]},"236,406":{"rgb":[36,40,36],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[36,40,36],"flatFaces":[86,87]},"220,405":{"rgb":[37,41,38],"faces":[67,67,67,67,67,67,67,67,67,67,67,67,67,67,67,67,67],"normal":[0,0,1],"predicted":[36,41,38],"flatFaces":[66,67]},"220,407":{"rgb":[37,41,38],"faces":[67,67,67,67,67,67,67,67,67,67,67,67,67,67,67,67,67],"normal":[0,0,1],"predicted":[36,41,38],"flatFaces":[66,67]},"223,405":{"rgb":[37,41,38],"faces":[67,67,67,67,67,67,67,67,67,67,67,67,67,67,67,67,67],"normal":[0,0,1],"predicted":[36,41,38],"flatFaces":[66,67]},"223,407":{"rgb":[37,41,38],"faces":[67,67,67,67,67,67,67,67,67,67,67,67,67,67,67,67,67],"normal":[0,0,1],"predicted":[36,41,38],"flatFaces":[66,67]},"226,405":{"rgb":[37,41,38],"faces":[66,66,66,66,66,66,66,66,66,66,66,66,66,66,66,66,66],"normal":[0,0,1],"predicted":[36,41,38],"flatFaces":[66,67]},"226,407":{"rgb":[37,41,38],"faces":[67,67,67,67,67,67,67,67,67,67,67,67,67,67,67,67,67],"normal":[0,0,1],"predicted":[36,41,38],"flatFaces":[66,67]},"229,405":{"rgb":[37,41,38],"faces":[66,66,66,66,66,66,66,66,66,66,66,66,66,66,66,66,66],"normal":[0,0,1],"predicted":[36,41,38],"flatFaces":[66,67]},"229,407":{"rgb":[37,41,38],"faces":[66,66,66,66,66,66,66,66,66,66,66,66,66,66,66,66,66],"normal":[0,0,1],"predicted":[36,41,38],"flatFaces":[66,67]},"232,405":{"rgb":[37,41,38],"faces":[66,66,66,66,66,66,66,66,66,66,66,66,66,66,66,66,66],"normal":[0,0,1],"predicted":[36,41,38],"flatFaces":[66,67]},"232,407":{"rgb":[37,41,38],"faces":[66,66,66,66,66,66,66,66,66,66,66,66,66,66,66,66,66],"normal":[0,0,1],"predicted":[36,41,38],"flatFaces":[66,67]},"235,405":{"rgb":[36,40,36],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[36,40,36],"flatFaces":[86,87]},"235,407":{"rgb":[36,40,36],"faces":[87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87],"normal":[1,0,0],"predicted":[36,40,36],"flatFaces":[86,87]}}},{"asset":"physical","view":"stage","pose":{"lift":1},"theme":"dark","rect":[26,192.671875,323,458],"path":[0,21,45,3],"name":"Camera fixed black concentric barrel","owner":"camera","action":null,"effectiveAction":null,"material":[{"name":"blackpaint","color":"262b2d","side":0,"metalness":0.2,"roughness":0.62,"transparent":false,"opacity":1,"depthWrite":true,"map":null}],"V":[0.5110302257075154,0.20717441582737126,0.8342223143982144],"mode":"curve","points":{"91,294":{"rgb":[39,41,38],"faces":[74,74,74,74,74,73,74,74,74,73,74,74,74,73,74,74,74,74,74,73],"N":[[-2.691783722038919e-17,0.43960164155668036,0.8981928505285888],[-2.6603578666370862e-17,0.43446940985629573,0.9006865891635791],[-2.941802958213938e-17,0.48043288271722806,0.8770314961299933]],"derivative":0.04368378280131835,"predicted":[39,41,38]},"91,295":{"rgb":[38,40,37],"faces":[75,74,74,75,75,74,74,74,75,74,74,74,75,74,74,74,75,74,75,75],"N":[[-2.4414176013658778e-17,0.39871375084764327,0.9170754303136702],[-2.4092285263013944e-17,0.39345687591752887,0.9193430735004307],[-2.185694826093947e-17,0.35695105205682015,0.9341230895527256]],"derivative":0.043868296355708464,"predicted":[38,40,37]},"91,296":{"rgb":[37,39,35],"faces":[75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,75,74],"N":[[-2.185694826093947e-17,0.35695105205682015,0.9341230895527256],[-2.15293600916219e-17,0.35160113121905334,0.9361499049433707],[-2.4414176013658778e-17,0.39871375084764327,0.9170754303136702]],"derivative":0.043868296355708464,"predicted":[37,39,35]},"91,297":{"rgb":[36,37,34],"faces":[76,75,75,76,76,75,75,76,76,75,75,75,76,75,75,75,76,75,75,76],"N":[[-1.926178071350056e-17,0.31456874940120605,0.9492346927394518],[-1.8930529422619253e-17,0.3091590052490006,0.9510103624427279],[-1.6656391207875834e-17,0.27201950959515897,0.9622917366368732]],"derivative":0.04393278097660633,"predicted":[36,37,34]},"91,298":{"rgb":[34,36,33],"faces":[76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,76,75],"N":[[-1.6656391207875834e-17,0.27201950959515897,0.9622917366368732],[-1.6322911713693068e-17,0.26657337613521176,0.9638146269567995],[-1.926178071350056e-17,0.31456874940120605,0.9492346927394518]],"derivative":0.04393278097660633,"predicted":[34,36,33]}}},{"asset":"direct","view":"front","pose":{"lift":0},"theme":"light","rect":[26,192.671875,323,458],"path":[0,1],"name":"Bench_deck","owner":null,"action":null,"effectiveAction":null,"material":[{"name":"base","color":"2c383b","side":0,"metalness":0.3,"roughness":0.66,"transparent":false,"opacity":1,"depthWrite":true,"map":null}],"V":[0,0.048219705338350294,0.9988367534372584],"mode":"deck","points":["74,497","74,498","74,499","75,498","76,498","77,497","77,498","77,499","78,498","79,498","80,497","80,498","80,499","81,498","82,498","83,497","83,498","83,499","84,498","85,498","86,497","86,498","86,499","87,498","88,498","89,497","89,498","89,499","90,498","91,497","91,498","91,499","92,498","93,498","94,497","94,498","94,499","95,498","96,498","97,497","97,498","97,499","98,498","99,498","100,497","100,498","100,499","101,498","102,498","103,497","103,498","103,499","104,498","105,498","106,497","106,498","106,499","107,497","107,498","107,499","108,498","109,498","110,497","110,498","110,499","111,498","112,498","113,497","113,498","113,499","114,498","115,498","116,497","116,498","116,499","117,498","118,498","119,497","119,498","119,499","120,498","121,498","122,497","122,498","122,499","123,497","123,498","123,499","124,498","125,498","126,497","126,498","126,499","127,498","128,498","129,497","129,498","129,499","130,498","131,498","132,497","132,498","132,499","133,498","134,498","135,497","135,498","135,499","136,498","137,498","138,497","138,498","138,499","139,497","139,498","139,499","140,498","141,498","142,497","142,498","142,499","143,498","144,498","145,497","145,498","145,499","146,498","147,498","148,497","148,498","148,499","149,498","150,498","151,497","151,498","151,499","152,498","153,498","154,497","154,498","154,499","155,498","220,497","220,498","220,499","221,498","222,498","223,497","223,498","223,499","224,498","225,498","226,497","226,498","226,499","227,498","228,498","229,497","229,498","229,499","230,498","231,498","232,497","232,498","232,499","233,498","234,498","235,497","235,498","235,499","236,497","236,498","236,499","237,498","238,498","239,497","239,498","239,499","240,498","241,498","242,497","242,498","242,499","243,498","244,498","245,497","245,498","245,499","246,498","247,498","248,497","248,498","248,499","249,498","250,498","251,497","251,498","251,499","252,497","252,498","252,499","253,498","254,498","255,497","255,498","255,499","256,498","257,498","258,497","258,498","258,499","259,498","260,498","261,497","261,498","261,499","262,498","263,498","264,497","264,498","264,499","265,498","266,498","267,497","267,498","267,499","268,498"]},{"asset":"direct","view":"front","pose":{"lift":0},"theme":"light","rect":[26,193.171875,701,458],"path":[0,1],"name":"Bench_deck","owner":null,"action":null,"effectiveAction":null,"material":[{"name":"base","color":"2c383b","side":0,"metalness":0.3,"roughness":0.66,"transparent":false,"opacity":1,"depthWrite":true,"map":null}],"V":[0,0.048219705338350294,0.9988367534372584],"mode":"deck","points":["236,528","236,529","236,530","237,529","238,529","239,528","239,529","239,530","240,529","241,529","242,528","242,529","242,530","243,529","244,529","245,528","245,529","245,530","246,529","247,529","248,528","248,529","248,530","249,529","250,529","251,528","251,529","251,530","252,529","253,529","254,528","254,529","254,530","255,529","256,529","257,528","257,529","257,530","258,529","259,529","260,528","260,529","260,530","261,529","262,529","263,528","263,529","263,530","264,529","265,529","266,528","266,529","266,530","267,529","268,529","269,528","269,529","269,530","270,529","271,528","271,529","271,530","272,529","273,529","274,528","274,529","274,530","275,529","276,529","277,528","277,529","277,530","278,529","279,529","280,528","280,529","280,530","281,529","282,529","283,528","283,529","283,530","284,529","285,529","286,528","286,529","286,530","287,529","288,529","289,528","289,529","289,530","290,529","291,529","292,528","292,529","292,530","293,529","294,529","295,528","295,529","295,530","296,529","297,529","298,528","298,529","298,530","299,529","300,529","301,528","301,529","301,530","302,529","303,529","304,528","304,529","304,530","305,529","306,528","306,529","306,530","307,529","308,529","309,528","309,529","309,530","310,529","311,529","312,528","312,529","312,530","313,529","314,529","315,528","315,529","315,530","316,529","317,529","318,528","318,529","318,530","319,529","320,529","321,528","321,529","321,530","322,529","323,529","324,528","324,529","324,530","325,529","326,529","327,528","327,529","327,530","328,529","329,529","330,528","330,529","330,530","331,529","332,529","333,528","333,529","333,530","334,529","335,529","336,528","336,529","336,530","337,529","338,529","339,528","339,529","339,530","340,529","341,529","412,528","412,529","412,530","413,529","414,529","415,528","415,529","415,530","416,529","417,529","418,528","418,529","418,530","419,529","420,529","421,528","421,529","421,530","422,529","423,529","424,528","424,529","424,530","425,529","426,529","427,528","427,529","427,530","428,529","429,529","430,528","430,529","430,530","431,529","432,529","433,528","433,529","433,530","434,529","435,529","436,528","436,529","436,530","437,529","438,529","439,528","439,529","439,530","440,529","441,529","442,528","442,529","442,530","443,529","444,529","445,528","445,529","445,530","446,529","447,528","447,529","447,530","448,529","449,529","450,528","450,529","450,530","451,529","452,529","453,528","453,529","453,530","454,529","455,529","456,528","456,529","456,530","457,529","458,529","459,528","459,529","459,530","460,529","461,529","462,528","462,529","462,530","463,529","464,529","465,528","465,529","465,530","466,529","467,529","468,528","468,529","468,530","469,529","470,529","471,528","471,529","471,530","472,529","473,529","474,528","474,529","474,530","475,529","476,529","477,528","477,529","477,530","478,529","479,529","480,528","480,529","480,530","481,529","482,528","482,529","482,530","483,529","484,529","485,528","485,529","485,530","486,529","487,529","488,528","488,529","488,530","489,529","490,529","491,528","491,529","491,530","492,529","493,529","494,528","494,529","494,530","495,529","496,529","497,528","497,529","497,530","498,529","499,529","500,528","500,529","500,530","501,529","502,529","503,528","503,529","503,530","504,529","505,529","506,528","506,529","506,530","507,529","508,529","509,528","509,529","509,530","510,529","511,529","512,528","512,529","512,530","513,529","514,529","515,528","515,529","515,530","516,529","517,529"]},{"asset":"direct","view":"front","pose":{"lift":0},"theme":"light","rect":[78.5,155.59375,1268,688],"path":[0,1],"name":"Bench_deck","owner":null,"action":null,"effectiveAction":null,"material":[{"name":"base","color":"2c383b","side":0,"metalness":0.3,"roughness":0.66,"transparent":false,"opacity":1,"depthWrite":true,"map":null}],"V":[0,0.048219705338350294,0.9988367534372584],"mode":"deck","points":["522,659","522,660","522,661","523,660","524,660","525,659","525,660","525,661","526,660","527,660","528,659","528,660","528,661","529,660","530,660","531,659","531,660","531,661","532,660","533,660","534,659","534,660","534,661","535,660","536,660","537,659","537,660","537,661","538,660","539,660","540,659","540,660","540,661","541,660","542,660","543,659","543,660","543,661","544,660","545,660","546,659","546,660","546,661","547,660","548,660","549,659","549,660","549,661","550,660","551,660","552,659","552,660","552,661","553,660","554,660","555,659","555,660","555,661","556,660","557,660","558,659","558,660","558,661","559,660","560,660","561,659","561,660","561,661","562,660","563,660","564,659","564,660","564,661","565,660","566,660","567,659","567,660","567,661","568,660","569,660","570,659","570,660","570,661","571,660","572,660","573,659","573,660","573,661","574,660","575,660","576,659","576,660","576,661","577,660","578,660","579,659","579,660","579,661","580,660","581,660","582,659","582,660","582,661","583,660","584,660","585,659","585,660","585,661","586,659","586,660","586,661","587,660","588,660","589,659","589,660","589,661","590,660","591,660","592,659","592,660","592,661","593,660","594,660","595,659","595,660","595,661","596,660","597,660","598,659","598,660","598,661","599,660","600,660","601,659","601,660","601,661","602,660","603,660","604,659","604,660","604,661","605,660","606,660","607,659","607,660","607,661","608,660","609,660","610,659","610,660","610,661","611,660","612,660","613,659","613,660","613,661","614,660","615,660","616,659","616,660","616,661","617,660","618,660","619,659","619,660","619,661","620,660","621,660","622,659","622,660","622,661","623,660","624,660","625,659","625,660","625,661","626,660","627,660","628,659","628,660","628,661","629,660","630,660","631,659","631,660","631,661","632,660","633,660","634,659","634,660","634,661","635,660","636,660","637,659","637,660","637,661","638,660","639,660","640,659","640,660","640,661","641,660","642,660","643,659","643,660","643,661","644,660","645,660","646,659","646,660","646,661","647,660","648,660","649,659","649,660","649,661","776,659","776,660","776,661","777,660","778,660","779,659","779,660","779,661","780,660","781,660","782,659","782,660","782,661","783,660","784,660","785,659","785,660","785,661","786,660","787,660","788,659","788,660","788,661","789,660","790,660","791,659","791,660","791,661","792,660","793,660","794,659","794,660","794,661","795,660","796,660","797,659","797,660","797,661","798,660","799,660","800,659","800,660","800,661","801,660","802,660","803,659","803,660","803,661","804,660","805,660","806,659","806,660","806,661","807,660","808,660","809,659","809,660","809,661","810,660","811,660","812,659","812,660","812,661","813,660","814,660","815,659","815,660","815,661","816,660","817,660","818,659","818,660","818,661","819,660","820,660","821,659","821,660","821,661","822,660","823,660","824,659","824,660","824,661","825,660","826,660","827,659","827,660","827,661","828,660","829,660","830,659","830,660","830,661","831,660","832,660","833,659","833,660","833,661","834,660","835,660","836,659","836,660","836,661","837,660","838,660","839,659","839,660","839,661","840,660","841,660","842,659","842,660","842,661","843,660","844,660","845,659","845,660","845,661","846,660","847,660","848,659","848,660","848,661","849,660","850,660","851,659","851,660","851,661","852,660","853,660","854,659","854,660","854,661","855,660","856,660","857,659","857,660","857,661","858,660","859,660","860,659","860,660","860,661","861,660","862,660","863,659","863,660","863,661","864,660","865,660","866,659","866,660","866,661","867,660","868,660","869,659","869,660","869,661","870,660","871,660","872,659","872,660","872,661","873,660","874,660","875,659","875,660","875,661","876,660","877,660","878,659","878,660","878,661","879,660","880,660","881,659","881,660","881,661","882,660","883,660","884,659","884,660","884,661","885,660","886,660","887,659","887,660","887,661","888,660","889,660","890,659","890,660","890,661","891,660","892,660","893,659","893,660","893,661","894,660","895,660","896,659","896,660","896,661","897,660","898,660","899,659","899,660","899,661","900,660","901,660","902,659","902,660","902,661","903,660"]}]')
def shade_scope(s,c,r,matte):
 return [v for v in DSA_SHADE_PROFILES if s['asset']==v['asset'] and s['view']==v['view'] and s['pose']==v['pose'] and tuple(r[k]for k in ('x','y','width','height'))==tuple(v['rect']) and near(c['matrix'][8:11],v['V'],1e-9) and matte==matte_rgb(v['theme'])]
def shade_profile(scope,p,row):
 key=','.join(map(str,p))
 return next((v for v in scope if key in v['points'] and all(row[k]==v[k]for k in ('path','name','owner','action','effectiveAction','material'))),None)
def shade_label_covers(p,L):
 return L is not None and math.floor(L['x'])-1<=p[0]<math.ceil(L['right'])+1 and math.floor(L['y'])-1<=p[1]<math.ceil(L['bottom'])+1
def shade_peer(x,g,peer):
 if peer is None:return None
 im,y,h=peer
 need(x['theme']=='dark' and y['theme']=='light' and y['ordinal']<x['ordinal'] and all(x[k]==y[k]for k in ('documentToken','timeOrigin','url')) and {k:v for k,v in x['source'].items()if k!='serial'}=={k:v for k,v in y['source'].items()if k!='serial'} and {k:v for k,v in x['camera'].items()if k not in ('serial','renderOrdinal')}=={k:v for k,v in y['camera'].items()if k not in ('serial','renderOrdinal')} and g['meshes']==h['meshes'],'exact current same source/mesh/camera/viewport paired light and dark image authority')
 l=y['layout']['label'];return im,l['rect']if l['visible']else None
def shade_color(pixel,row,s,c,r,matte,p,R,peer,L,v):
 key=','.join(map(str,p));d=v['points'][key]if v['mode']!='deck'else {'rgb':[128,127,117]}
 if tuple(pixel)!=tuple(d['rgb']) or tuple(pixel)==matte or shade_label_covers(p,L) or len(R)!=(20 if v['mode']=='curve'else 17):return False
 if v['theme']=='dark':
  if peer is None:return False
  im,L0=peer
  if shade_label_covers(p,L0) or not (0<=p[0]<im.width and 0<=p[1]<im.height) or im.getpixel(p)!=pixel or distance(pixel,matte_rgb('light'))<=3:return False
 elif peer is not None or distance(pixel,matte)<=3:return False
 normals=[];faces=[];m=row['material'][0]
 for ray in R:
  h=ray.get('renderSurface');n=(h.get('geometricWorldNormal')if v['mode']=='deck'else h.get('rawWorldNormal'))if h else None
  if not h or not all(ray.get(k)and ray[k]['path']==row['path']for k in ('hit','surface','renderSurface')) or any(h.get(k)!=row[k]for k in ('path','name','owner','action','effectiveAction')) or raster_owner(ray,{tuple(row['path']):row},s,c)!=tuple(row['path']):return False
  D=ray.get('direction')
  if not n or not D or len(n)!=3 or len(D)!=3 or not all(num(a)for a in n+D) or abs(sum(a*a for a in n)-1)>1e-7 or not near(D,[-a for a in v['V']],1e-7):return False
  normals.append(n);faces.append(h['face'])
 if v['mode']=='deck':
  return row['normal'] is None and all(f in (10,11)and near(n,[0,1,0],1e-7)for f,n in zip(faces,normals)) and source_shader_rgb(m['color'],m['metalness'],m['roughness'],[0,1,0],v['V'])==tuple(pixel)
 if faces!=d['faces']:return False
 if v['mode']=='flat':
  # Exact current measured pure interior plus one source-owned edge sample
  # with >=15/17 reciprocal flat faces, not a new broad edge palette.
  if faces[0] not in d['flatFaces'] or sum(f in d['flatFaces']for f in faces)<15 or not all(near(n,d['normal'],1e-7)for f,n in zip(faces,normals)if f in d['flatFaces']):return False
  predicted=source_shader_rgb(m['color'],m['metalness'],m['roughness'],d['normal'],v['V'])
 else:
  # Actual independent backing-grid quad normals and shader geometry
  # roughness; row/normal/face identities pinned to current source.
  N=normals[17:]
  if not near(N,d['N'],1e-7):return False
  nv=[[sum(n[j]*c['matrix'][i*4+j]for j in range(3))for i in range(3)]for n in N]
  geo=max(abs(z-w)for adj in nv[1:]for z,w in zip(adj,nv[0]))
  if abs(geo-d['derivative'])>1e-7:return False
  predicted=source_shader_rgb(m['color'],m['metalness'],min(1,m['roughness']+geo),N[0],v['V'])
 return predicted==tuple(d['predicted']) and distance(predicted,pixel)<=1
def shade_batch(im,items,s,c,r,matte,peer,L):
 scope=shade_scope(s,c,r,matte)
 if not scope or not items:return set()
 ox,oy=math.floor(r['x']+.5),math.floor(r['y']+.5);req=[];cand=[]
 for (p,path),row in items.items():
  v=shade_profile(scope,p,row)
  if v is None:continue
  k0=','.join(map(str,p));d=v['points'][k0]if v['mode']!='deck'else {'rgb':[128,127,117]}
  pix=im.getpixel(p)
  if tuple(pix)!=tuple(d['rgb']) or shade_label_covers(p,L):continue
  x,y=p;k=len(req);req.append([x+.5-r['x'],y+.5-r['y']])
  req.extend([[x+.5+dx-ox,y+.5+dy-oy]for dx in(-.375,-.125,.125,.375)for dy in(-.375,-.125,.125,.375)])
  if v['mode']=='curve':
   dx=1 if (x-ox)%2==0 else -1;dy=1 if (y-oy)%2==0 else -1
   req.extend([[x+.5+sx-ox,y+.5+sy-oy]for sx,sy in ((0,0),(dx,0),(0,dy))])
  cand.append((p,row,pix,k,len(req)-k,v))
 if not req:return set()
 R=oracle(['--rays'],dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=req,normals=True,raster=True))
 need(len(R)==len(req),'exact independent current source registered shader ray roster')
 return {(p,tuple(row['path']))for p,row,pix,k,n,v in cand if shade_color(pix,row,s,c,r,matte,p,R[k:k+n],peer,L,v)}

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
 if shade_scope(source,c,r,matte):
  for row,path,ids,side in candidates:
   if not all(raster_owner(rays[i],rows,source,c)==tuple(row['path'])for i in ids):continue
   for p,i in [*zip(path,ids),*side]:
    if raster_owner(rays[i],rows,source,c)==tuple(row['path']) and (not material_color(im.getpixel(p),row,matte,source)or distance(im.getpixel(p),matte)<=3):items[(p,tuple(row['path']))]=row
 shaded=shade_batch(im,items,source,c,r,matte,peer,label)
 def supported(p,row):return (p,tuple(row['path']))in shaded or material_color(im.getpixel(p),row,matte,source)
 def missing(p,row):return (p,tuple(row['path']))not in shaded and distance(im.getpixel(p),matte)<=3
 eligible=0;pixels=0;crossPixels=0
 for row,path,ids,side in candidates:
  if not all(raster_owner(rays[i],rows,source,c)==tuple(row['path'])for i in ids):continue
  eligible+=1;colors=[im.getpixel(p)for p in path];pixels+=len(colors)
  # Native exact background-colored gaps may not split a continuous
  # independently ray-proved opaque surface. Isolated single-pixel AA
  # and local normal/texture shading retain the source-specific support.
  absent=[missing(p,row)for p in path]
  need(not any(a and b for a,b in zip(absent,absent[1:])) and sum(supported(p,row)for p in path)>=math.ceil(.85*len(colors)),'actual continuous source material silhouette bridge, not disconnected ray markers')
  cross=[(p,i)for p,i in side if raster_owner(rays[i],rows,source,c)==tuple(row['path'])];crossPixels+=len(cross)
  if cross:need(sum(supported(p,row)for p,i in cross)>=math.ceil(.85*len(cross))and sum(missing(p,row)for p,i in cross)<=math.floor(.10*len(cross)),'actual independent same source bridge cross-section, not a one-pixel synthetic connector')
 need(eligible>=1 and pixels>=4 and crossPixels>=2,'actual independently reciprocal continuous opaque source silhouette and cross-section')
 return eligible,pixels,crossPixels
GLASS_SOURCE={'True hollow empty single glass syringe barrel':(.32,4),'Actual clear stationary needle shield pane':(.24,2)}
def glass_bound(ray,rows,c):
 need(ray['hit'] is None and ray['renderSurface'] is not None and ray['renderSurface']['name'] in GLASS_SOURCE and .002<=ray['renderDepth']<=12,'actual independent glass-only camera-visible ray')
 g=ray['glass'];need(type(g)is list and g and all(num(x['distance']) and x['distance']>=0 and len(x['world'])==3 and all(num(v)for v in x['world'])for x in g),'actual source transparent crossings finite and current')
 by={}
 for x in g:
  name=x['name'];need(name in GLASS_SOURCE and x['opacity']==GLASS_SOURCE[name][0],'exact source transparent barrel or guard material')
  row=rows[tuple(x['path'])];ms=row['material'];need(row['name']==name and len(ms)==1 and ms[0]['opacity']==x['opacity'] and ms[0]['transparent'] is True and ms[0]['depthWrite'] is False and ms[0]['map'] is None,'exact actual corresponding source translucent mesh and material')
  dep=-sum((x['world'][k]-c['position'][k])*c['matrix'][8+k]for k in range(3));need(.002<=dep<=12,'actual source transparent crossing camera clip')
  p=tuple(x['path']);rr=by.setdefault(p,[]);need(not rr or rr[-1]['distance']<=x['distance']+1e-10,'actual source transparent same-mesh order')
  if not rr or abs(rr[-1]['distance']-x['distance'])>1e-8:rr.append(x)
 need(tuple(ray['renderSurface']['path'])in by and near(by[tuple(ray['renderSurface']['path'])][0]['distance'],ray['renderSurface']['distance']),'actual earliest transparent source surface joins exact source crossing')
 T=1.
 for crossings in by.values():
  name=crossings[0]['name'];opacity,nmax=GLASS_SOURCE[name];need(1<=len(crossings)<=nmax,'actual indexed source closed shell finite maximum ray intersections')
  T*=(1-opacity)**len(crossings)
 return T
def glass_pixel(pixel,matte,T):
 # Unknown nonnegative rendered source channels bounded by the output
 # framebuffer range. Enclose both encoded-space blending and linear
 # sRGB blending, with one final quantization code on each side. Layer
 # products are exact source alpha; this is not calibrated optics.
 need(num(T) and 0<T<1 and len(pixel)==len(matte)==3,'finite conservative source transmittance')
 def dec(v):return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
 def enc(v):return 12.92*v if v<=.0031308 else 1.055*v**(1/2.4)-.055
 for p,b in zip(pixel,matte):
  z=b/255;lo=min(b*T,255*enc(dec(z)*T));hi=max(b*T+255*(1-T),255*enc(dec(z)*T+1-T))
  if not max(0,math.floor(lo)-1)<=p<=min(255,math.ceil(hi)+1):return False
 return True
def glass_visibility(groups,matte):
 need(groups and all(len(q)==5 and len(sector)==2 for sector,q in groups),'actual stable source five-pixel glass group')
 eligible={sector for sector,q in groups}
 visible=[sector for sector,q in groups if sum(distance(p,matte)>3 for p in q)>=4]
 need(len(visible)>=math.ceil(.75*len(groups)) and len(set(visible))>=math.ceil(.75*len(eligible)),'actual stable source glass-only translucent geometry visibly distinct from matte across source eligible groups, not missing or sparse isolated source groups')
 return len(visible)
def dense_glass_groups(rows,s,c,r,L,existing=()):
 # Exact immutable source guard pane is a 61×96×2 mm extruded rounded
 # plate. Project deterministic interior local points using the verified
 # current source world matrix, not image/pixel-defined regions.
 if s['asset']!='physical' or s['view']not in ('dosing','optics'):return []
 panes=[v for v in rows.values()if v['name']=='Actual clear stationary needle shield pane'];need(len(panes)==1,'exact current source protective pane mesh')
 M=panes[0]['matrix'];need(type(M)is list and len(M)==16 and all(num(x)for x in M),'exact current source protective pane world matrix')
 centers=set(existing);groups=[];nx,ny=raster_grid(r,s)
 for i in range(-6,7):
  for j in range(-9,10):
   q=[.0045*i,.0045*j,.001];world=[sum(M[4*k+a]*q[k]for k in range(3))+M[12+a]for a in range(3)]
   x,y,z=project(world,c,r);X,Y=round(x),round(y)
   P=[(X+dx,Y+dy)for dx,dy in ((0,0),(-2,0),(2,0),(0,-2),(0,2))]
   if not -1<=z<=1 or (X,Y)in centers or not (math.ceil(r['x'])+3<=X<math.floor(r['right'])-3 and math.ceil(r['y'])+3<=Y<math.floor(r['bottom'])-3):continue
   if L and any(L['x']-4<=u<=L['right']+4 and L['y']-4<=v<=L['bottom']+4 for u,v in P):continue
   centers.add((X,Y));ix=1+math.floor(nx*(X-r['x'])/r['width']);iy=1+math.floor(ny*(Y-r['y'])/r['height']);groups.append((ix,iy,P))
 return groups
def glass_bridge_pixels(groups,ids,rays,L):
 # Pairs of independently stable source glass groups on the same foremost
 # source surface. Retain only integer center samples in the actual view
 # and avoid any native selected label. Eligibility is checked by fresh
 # source ray intersections below; no pixel colors participate.
 out=[]
 for i,j in enumerate(ids):
  a=groups[j][2][0];owner=tuple(rays[5*j]['renderSurface']['path'])
  for k in ids[i+1:]:
   if tuple(rays[5*k]['renderSurface']['path'])!=owner:continue
   b=groups[k][2][0];n=max(abs(a[0]-b[0]),abs(a[1]-b[1]))
   if n<6:continue
   P=[(round(a[0]+(b[0]-a[0])*h/n),round(a[1]+(b[1]-a[1])*h/n))for h in range(n+1)]
   if L and any(L['x']-4<=x<=L['right']+4 and L['y']-4<=y<=L['bottom']+4 for x,y in P):continue
   out.append((owner,P))
 return out
def glass_bridge_colors(colors,trans,matte):
 need(len(colors)==len(trans) and len(colors)>=7,'finite source glass-only bridge sample')
 absent=[distance(p,matte)<=3 for p in colors]
 need(all(glass_pixel(p,matte,T)for p,T in zip(colors,trans)) and sum(not a for a in absent)>=math.ceil(.85*len(colors)) and not any(a and b for a,b in zip(absent,absent[1:])),'actual continuous source glass-only shape, not disconnected sparse markers')
def glass_bridge_proof(im,groups,ids,rays,rows,s,c,r,matte,L):
 candidates=glass_bridge_pixels(groups,ids,rays,L)
 if not candidates:return 0
 points=list(dict.fromkeys(p for _,P in candidates for p in P));pointID={p:i for i,p in enumerate(points)}
 req=[[x+.5-r['x'],y+.5-r['y']]for x,y in points]
 actual=oracle(['--glass-rays'],dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=req,raster=True))
 need(len(actual)==len(points),'exact independent source glass bridge ray roster')
 count=0
 for path,P in candidates:
  V=[actual[pointID[p]]for p in P]
  if not all(v['hit'] is None and v['renderSurface'] is not None and tuple(v['renderSurface']['path'])==path for v in V):continue
  T=[glass_bound(v,rows,c)for v in V]
  glass_bridge_colors([im.getpixel(p)for p in P],T,matte);count+=1
 return count
def glass_only_proof(im,groups,rays,rows,s,c,r,matte,L):

 if s['asset']!='physical':return 0
 dense=dense_glass_groups(rows,s,c,r,L,{q[2][0]for q in groups})
 if dense:
  more=[[x+.5-r['x'],y+.5-r['y']]for _,_,P in dense for x,y in P]
  fresh=oracle(['--rays'],dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=more,raster=True))
  need(len(fresh)==len(more),'exact projected independent source pane five-pixel ray groups')
  groups=groups+dense;rays=rays+fresh
 ids=[j for j in range(len(groups))if all(v['hit'] is None and v['renderSurface'] is not None and v['renderSurface']['name'] in GLASS_SOURCE for v in rays[5*j:5*j+5])]
 points=[(x,y)for j in ids for x,y in groups[j][2]];req=[[x+.5-r['x'],y+.5-r['y']]for x,y in points]
 if not req:return 0
 actual=oracle(['--glass-rays'],dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=req,raster=True))
 need(len(actual)==len(points),'exact glass-only source ray roster')
 for k,(p,v) in enumerate(zip(points,actual)):
  original=rays[5*ids[k//5]+k%5];need(all(v[q]==original[q]for q in ('hit','surface','renderSurface','renderDepth','origin','direction')),'exact same current camera source visual rays, now with transparent layer custody')
  T=glass_bound(v,rows,c);need(glass_pixel(im.getpixel(p),matte,T),'actual glass-only source silhouette preserves conservative source-over matte contribution, not impossible dark or bright opaque colors')
 nx,ny=raster_grid(r,s)
 glass_visibility([((groups[j][0]//math.ceil(nx/3),groups[j][1]//math.ceil(ny/3)),[im.getpixel(p)for p in groups[j][2]])for j in ids],matte)
 glass_bridge_proof(im,groups,ids,rays,rows,s,c,r,matte,L)
 return len(points)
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
 bridges,pixels,cross=source_bridge_proof(im,stable,s,c,r,L,matte,rows,shade_peer(x,g,peer)if shade_scope(s,c,r,matte) and peer is not None else None)
 glassOnly=glass_only_proof(im,groups,rays,rows,s,c,r,matte,L)
 return dict(glassOnly=glassOnly,matte=goodMiss,foreground=goodHit,owners=len(owners),bridges=bridges,bridgePixels=pixels,bridgeCrossPixels=cross,denseSamplePixels=densePixels,denseSampleGroups=denseGroups)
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
DSA_SELECTED_LABELS=["Front fixed plinth side return","Camera fixed black concentric barrel","Blue-gray inactive field blank face","Syringe upper exterior retaining collar","Manual Z selector inactive central cap","Same inert teaching-size sample coupon","Actual perforated recessed rear cover"]
DSA_SIGNED_CHARACTERS={"0":[0.9,0.12,0.12],"2":[0.83,0.14,0.14],"p":[0.84,0.12,0.15],"n":[0.79,0.1,0.18],"s":[0.79,0.14,0.18],"o":[0.84,0.15,0.15],"c":[0.83,0.15,0.12],"U":[0.78,0.18,0.18],"g":[0.86,0.13,0.13],"w":[0.79,0.17,0.17],"f":[0.79,0.15,0.16],"y":[0.79,0.15,0.15],"R":[0.85,0.13,0.13],"k":[0.82,0.13,0.13],"x":[0.79,0.15,0.17],"l":[0.76,0.18,0.18],"P":[0.75,0.19,0.19],"S":[0.77,0.18,0.18],"v":[0.73,0.2,0.2],"u":[0.73,0.2,0.2]}
CURRENT_FLOATING_SIGNED={(label,i,c):tuple(DSA_SIGNED_CHARACTERS[c]) for label in DSA_SELECTED_LABELS for i,c in enumerate(label) if c in DSA_SIGNED_CHARACTERS}
# Exact current source selected uppercase members; preserve the pinned
# full glyph and signed reciprocal occupancy, rather than accepting any
# plausible stroke with the unchanged DOM string.
CURRENT_FLOATING_SIGNED.update({('Front fixed plinth side return',0,'F'):(.86,.16,.14),('Camera fixed black concentric barrel',0,'C'):(.76,.17,.18),('Blue-gray inactive field blank face',0,'B'):(.80,.14,.16),('Actual perforated recessed rear cover',0,'A'):(.72,.20,.22),('Manual Z selector inactive central cap',7,'Z'):(.76,.19,.22)})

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
   for rw,rh,rd,bb in refs:
    a=(w/h)/(rw/rh);delta=abs(den-rd)
    score=len(aa&bb)/len(aa|bb) if aa and bb else 0
    if .28<=a<=3.6 and delta<=.34:
     best=max(best,score)
     if profile is not None and aa and bb:
      floor,missing,extra=profile
      signed|=score>=floor and len(bb-aa)/len(bb)<=missing and len(aa-bb)/len(aa)<=extra and (source_scope not in CURRENT_FLOATING_SIGNED or text!='c' or sum(9*y+x in aa for y in range(3,6)for x in range(6,9))<=3) and (source_scope!=('Camera fixed black concentric barrel',0,'C') or sum(9*y+x in aa for y in range(3,6)for x in range(6,9))<=1) and (source_scope!=('Blue-gray inactive field blank face',0,'B') or (0 in aa and 72 in aa))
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
IMAGE_STATES={'light-physical-overview':('physical','overview',ZERO),'light-physical-controls':('physical','controls',ZERO),'light-physical-camera':('physical','camera',ZERO),'light-physical-light':('physical','light',ZERO),'light-physical-dosing':('physical','dosing',ZERO),'light-physical-stage':('physical','stage',ZERO),'light-physical-raised-stage':('physical','stage',HIGH),'light-physical-raised-specimen':('physical','specimen',HIGH),'light-physical-optics':('physical','optics',ZERO),'light-physical-fittings':('physical','fittings',ZERO),'light-original-direct':('direct','overview',ZERO),'light-original-direct-front':('direct','front',ZERO),'light-original-history':('history','overview',ZERO),'dark-physical-overview':('physical','overview',ZERO),'dark-physical-controls':('physical','controls',ZERO),'dark-physical-dosing':('physical','dosing',ZERO),'dark-physical-raised-stage':('physical','stage',HIGH),'dark-physical-raised-specimen':('physical','specimen',HIGH)}
IMAGE_NAMES=list(IMAGE_STATES)
def image_check(i,x,z,g,root,viewport,peer=None):
 r=x['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])]
 need(i['clip']==clip and 0<=clip[0]<clip[2]<=viewport[0]and 0<=clip[1]<clip[3]<=viewport[1],'actual exact complete source canvas image crop')
 need(x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']and x['camera']==z['camera']==g['camera']and x['source']==z['source']==g['source']and x['layout']['label']==z['layout']['label']and x['graphics']==z['graphics'],'actual exact source current scene and native draw static screenshot bracket')
 need(x['theme']==z['theme']==i['name'].split('-')[0]and i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png','actual named native current source theme image')
 f=(root/i['full']).read_bytes();m=(root/i['model']).read_bytes();need(len(f)==i['fullBytes']and SHA(f)==i['fullSha']and len(m)==i['modelBytes']and SHA(m)==i['modelSha'],'actual exact native full and model PNG bytes')
 with Image.open(io.BytesIO(f))as native,Image.open(io.BytesIO(m))as model:
  im=native.convert('RGB');mi=model.convert('RGB');need(im.size==tuple(viewport)and im.crop(tuple(clip)).tobytes()==mi.tobytes()and mi.size==(clip[2]-clip[0],clip[3]-clip[1]),'actual retained source model exact crop from viewport')
  counts=raster_proof(im,clip,x,g,peer);counts['glyphs']=label_raster(im,x)
 s=x['source'];need((s['asset'],s['view'],s['pose'])==IMAGE_STATES[i['name']],'actual exact named source asset, view and dry posture')
 if i['name'] in ["light-physical-controls","light-physical-camera","light-physical-light","light-physical-dosing","light-physical-raised-stage","light-physical-raised-specimen","light-physical-fittings","dark-physical-controls","dark-physical-dosing","dark-physical-raised-stage","dark-physical-raised-specimen"]:need(counts['glyphs']>0,'actual selected source label pixels')
 return counts
def source_digest_check(N,E,sites,origin,dist):
 pins=E['pins'];want={pins['direct']['bytes']:pins['direct']['sha'],pins['history']['bytes']:pins['history']['sha'],pins['history']['rawBytes']:pins['history']['rawSha']}
 d=N['digests'];need(len(d)==3 and {p['bytes']:p['sha256']for p in d}==want and len({p['bytes']for p in d})==3,'actual exact original raw/compressed/decoded source digest bytes before parser')
 for p in d:
  url,line,col=stack_first(p['stack'],origin,'SubtleCrypto.digest');src=(dist/sites[0]['file'].lstrip('/')).read_text().split('\n');need(0<=line<len(src),'actual native original digest source line');raw=src[line].encode('utf-16-le');prefix=raw[:2*col].decode('utf-16-le');suffix=raw[2*col:].decode('utf-16-le');call=(prefix+suffix);starts=[len(call[:m.start()].encode('utf-16-le'))//2 for m in re.finditer(r'crypto\.subtle\.digest\([\x22\x27]SHA-256[\x22\x27],',call)];need(any(v<=col<v+len('crypto.subtle.digest(')for v in starts),'actual exact independent native SHA-256 lexical source call');need(url==origin+sites[0]['file']and p['algorithm']=='SHA-256'and p['ordinal']<p['afterOrdinal']<N['binds'][0]['ordinal']and p['time']<=p['afterTime'],'actual original source native SHA-256 completion before first source renderer')
 need(next(p for p in d if p['bytes']==pins['history']['bytes'])['afterOrdinal']<next(p for p in d if p['bytes']==pins['history']['rawBytes'])['ordinal'],'actual compressed original admitted before decoded native source digest')
 need(N['blobs']==N['bitmapReceipts']==[],'exact original source no Blob or bitmap receipt roster')
FIRST_RUN=53239583048
FIRST_HEAD='cccddc61c78c8d85e824a992175dbd9235309cb2'
FIRST_TREE='7b8c0a67debe900fd54db646f373b7c78e1ab305'
FIRST_BRANCH='equipment/qa-05-08-dsa100b-physical-first-206ddf'
FIRST_EXPECTED=json.loads("{\"run\":{\"id\":53239583048,\"head_sha\":\"cccddc61c78c8d85e824a992175dbd9235309cb2\",\"head_branch\":\"equipment/qa-05-08-dsa100b-physical-first-206ddf\",\"status\":\"completed\",\"conclusion\":\"failure\",\"event\":\"push\",\"run_attempt\":1,\"workflow_id\":477380938,\"path\":\".github/workflows/equipment-05-08-dsa100b-physical-native.yml\"},\"jobs\":[{\"id\":164871450579,\"name\":\"capture (desktop)\",\"head_sha\":\"cccddc61c78c8d85e824a992175dbd9235309cb2\",\"head_branch\":\"equipment/qa-05-08-dsa100b-physical-first-206ddf\",\"run_id\":53239583048,\"run_attempt\":1,\"status\":\"completed\",\"conclusion\":\"success\",\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved KRÜSS DSA100B source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":12,\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":23,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":24,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":25,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":26,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":27,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]},{\"id\":164871450943,\"name\":\"capture (narrow_320)\",\"head_sha\":\"cccddc61c78c8d85e824a992175dbd9235309cb2\",\"head_branch\":\"equipment/qa-05-08-dsa100b-physical-first-206ddf\",\"run_id\":53239583048,\"run_attempt\":1,\"status\":\"completed\",\"conclusion\":\"success\",\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved KRÜSS DSA100B source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":12,\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":23,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":24,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":25,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":26,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":27,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]},{\"id\":164871450952,\"name\":\"capture (narrow_390)\",\"head_sha\":\"cccddc61c78c8d85e824a992175dbd9235309cb2\",\"head_branch\":\"equipment/qa-05-08-dsa100b-physical-first-206ddf\",\"run_id\":53239583048,\"run_attempt\":1,\"status\":\"completed\",\"conclusion\":\"success\",\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved KRÜSS DSA100B source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":12,\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":23,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":24,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":25,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":26,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":27,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]},{\"id\":164871451006,\"name\":\"capture (narrow_768)\",\"head_sha\":\"cccddc61c78c8d85e824a992175dbd9235309cb2\",\"head_branch\":\"equipment/qa-05-08-dsa100b-physical-first-206ddf\",\"run_id\":53239583048,\"run_attempt\":1,\"status\":\"completed\",\"conclusion\":\"success\",\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved KRÜSS DSA100B source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":12,\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":23,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":24,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":25,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":26,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":27,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]},{\"id\":164872982694,\"name\":\"strict-union\",\"head_sha\":\"cccddc61c78c8d85e824a992175dbd9235309cb2\",\"head_branch\":\"equipment/qa-05-08-dsa100b-physical-first-206ddf\",\"run_id\":53239583048,\"run_attempt\":1,\"status\":\"completed\",\"conclusion\":\"failure\",\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved KRÜSS DSA100B source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":12,\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Exact current first natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"failure\"},{\"number\":14,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":25,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":26,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":27,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":28,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":29,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]}],\"artifacts\":[{\"id\":18442815015,\"name\":\"dsa100b-physical-desktop\",\"size_in_bytes\":5031573,\"digest\":\"sha256:cdaa91eb4583a72185037dcbdcc12d3327c41a49ef68fc80d7a909fa7a04d228\",\"workflow_run\":{\"id\":53239583048,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-08-dsa100b-physical-first-206ddf\",\"head_sha\":\"cccddc61c78c8d85e824a992175dbd9235309cb2\"}},{\"id\":18441219009,\"name\":\"dsa100b-physical-narrow_320\",\"size_in_bytes\":3638927,\"digest\":\"sha256:e2f24d2eec5b0c8f1410fdab2c17922bc765fe97d7cf289e921261319be1494d\",\"workflow_run\":{\"id\":53239583048,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-08-dsa100b-physical-first-206ddf\",\"head_sha\":\"cccddc61c78c8d85e824a992175dbd9235309cb2\"}},{\"id\":18441138695,\"name\":\"dsa100b-physical-narrow_390\",\"size_in_bytes\":3876267,\"digest\":\"sha256:0dbcdae7085b780814191a50b9b910f871384396095a478bb8092ad62abb891c\",\"workflow_run\":{\"id\":53239583048,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-08-dsa100b-physical-first-206ddf\",\"head_sha\":\"cccddc61c78c8d85e824a992175dbd9235309cb2\"}},{\"id\":18441417851,\"name\":\"dsa100b-physical-narrow_768\",\"size_in_bytes\":4649344,\"digest\":\"sha256:33e9f35ff351171f40d6231c562d040631f1a94b699de6c63b68801fc55c51de\",\"workflow_run\":{\"id\":53239583048,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-08-dsa100b-physical-first-206ddf\",\"head_sha\":\"cccddc61c78c8d85e824a992175dbd9235309cb2\"}},{\"id\":18441698333,\"name\":\"dsa100b-physical-strict-union\",\"size_in_bytes\":972074,\"digest\":\"sha256:cb464542accbf6cf37b919ff22dfa3429420000d4c88c4ed3e076ded70d579ec\",\"workflow_run\":{\"id\":53239583048,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-08-dsa100b-physical-first-206ddf\",\"head_sha\":\"cccddc61c78c8d85e824a992175dbd9235309cb2\"}}]}")
FIRST_PUBLISHED=json.loads("{\"published/_astro/BufferGeometryUtils.C2ZuqmFE.js\":[6319,\"842576b816fba24b02d11ed499e3c7f2324f7e29f2199378d4f0186fba0fe756\"],\"published/_astro/GLTFLoader.DEQ_xH2x.js\":[43970,\"6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61\"],\"published/_astro/OrbitControls.CvX0IEyR.js\":[19242,\"d20c640b253542cc3d6129318e630882509a26c1a124cd535ff1bb9f54592367\"],\"published/_astro/SiteSearch.CyoqXoau.js\":[5586,\"b0443caa1abeda3d01b5a6136280dc3d8bcbacaf0a3ae6957de0c5dcce6a25f2\"],\"published/_astro/client.BpK0GUeu.js\":[1251,\"50dc7a81b2ad3ba8718ee9cf2f147ab24e656e5c195bae618818f9409eadfe10\"],\"published/_astro/hooks.module.Dtm_W4Ov.js\":[3025,\"017eca431873ef79f0a62bb0d9fccaf3470b7cf0df4f5922b14d24724030b703\"],\"published/_astro/index.ETcVc8vt.css\":[14963,\"862a7e83221467b35a61f698aea9416bd8458ca0293dc17ba68b9f9e4cb24a33\"],\"published/_astro/jsxRuntime.module.DyQSt29u.js\":[415,\"898f3389e9e229ae80912ebc36d60c1f55aba4736607721bdccd954596c55089\"],\"published/_astro/preact.module.D9mvYqus.js\":[10567,\"ca08e347d1ff3bc2a791fe755bc34c5de216d70d907798f54f7a61afacc1bbc3\"],\"published/_astro/preload-helper.BlTxHScW.js\":[1110,\"1a526fef747c3ce4f3c9dd4b3191886606ffb0447dfd46fb875e565f8381108b\"],\"published/_astro/review.Bpb7SuLG.css\":[2261,\"b692287edad654e936b7bbc05964bed87687e3bbf28dbe2015239939947b252b\"],\"published/_astro/review.astro_astro_type_script_index_0_lang.D9iWsVdM.js\":[39750,\"b22bea464ef5824580c67c69ed6b0d72316cdd13b3b6c1835f11ed46b4c69d3b\"],\"published/_astro/three.core.NlUKceL7.js\":[375414,\"892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d\"],\"published/_astro/three.module.CPZQEbcc.js\":[350228,\"4d966fc820e18b797a4ce41d1dd266e8cdae2b224dc604ad7589277822a563ef\"],\"published/equipment/05-08/dsa100b.glb\":[42912,\"01b35e1e138d5522b667ed820e9cf730e1213159b117d47d545cecce98eb823c\"],\"published/favicon.ico\":[2630,\"6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5\"],\"published/fonts/futura/Futura-Book.ttf\":[64136,\"d3683a0e512f269edbebda9e095db4de44e77d016579cab3902b6b5779a02447\"],\"published/fonts/tex-gyre-schola/texgyreschola-italic.otf\":[207652,\"8e3e70a463b76d202616aa12a9252c491ed86294b401167de6160a40b2d835b4\"],\"published/fonts/tex-gyre-schola/texgyreschola-regular.otf\":[206044,\"c362df3941cb94782e1407ba1d76fd3023d03397218f75d9b163e235c0dbef2c\"],\"published/fonts/twentieth-century/Twentieth-Century-Bold.ttf\":[45328,\"67114ab11789f15f2ea6c7437ba2085bc311b04d16f01f0f071afc7ea8e147a7\"],\"published/scripts/theme.js\":[1801,\"fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9\"],\"published/scripts/viewer-theme.js\":[4093,\"abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6\"],\"published/simulations/crystal-palace/working-models/05-08.glb.gz\":[9047,\"f3f544d238cca998521a712732f07516c93eb286199d3f287204f7055981b889\"],\"published/simulations/equipment/05-08/review/index.html\":[14845,\"11577999faa52b5fc921c0aec94846eeb29da2fa0bb2bf154d00010f8cbbd0f0\"],\"published/styles/theme.css\":[1496,\"8790afb554a7eb6016605e5375d0730ab9727317db6def7bbb8bfc156a7ca27b\"],\"published/styles/viewer-theme.css\":[1283,\"a1c3edce94e2d806dfccbf8642e7d375f9de6616e85cfecdbcc4ba22c6a10b61\"]}")
def first_meta_values(run,jobs,artifacts):
 need(jobs['total_count']==len(jobs['jobs'])==5 and artifacts['total_count']==len(artifacts['artifacts'])==5 and all(not a['expired']for a in artifacts['artifacts']),'exact first five authentic original jobs/artifacts')
 return dict(run={k:run[k]for k in FIRST_EXPECTED['run']},jobs=sorted([{**{k:j[k]for k in ('id','name','head_sha','head_branch','run_id','run_attempt','status','conclusion')},'steps':[{k:s[k]for k in ('number','name','status','conclusion')}for s in j['steps']]}for j in jobs['jobs']],key=lambda x:x['name']),artifacts=sorted([{k:a[k]for k in ('id','name','size_in_bytes','digest','workflow_run')}for a in artifacts['artifacts']],key=lambda x:x['name']))
def first_raw(root,common):
 import zipfile
 need(first_meta_values(read(root/'run.json'),read(root/'jobs.json'),read(root/'artifacts.json'))==FIRST_EXPECTED,'exact authenticated first official four captures GREEN strict RED step13 terminal')
 need({p.name for p in root.glob('*.zip')}=={q['name']+'.zip'for q in FIRST_EXPECTED['artifacts']},'exact first five original ZIP roster')
 now=read(common/'lineage.json');compact={}
 for q in FIRST_EXPECTED['artifacts']:
  raw=(root/(q['name']+'.zip')).read_bytes();need(len(raw)==q['size_in_bytes'] and 'sha256:'+SHA(raw)==q['digest'],'exact first original raw ZIP '+q['name'])
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   strict=q['name']=='dsa100b-physical-strict-union';ns=z.namelist();need(z.testzip()is None and len(ns)==len(set(ns))==(62 if strict else 103),'exact first original unique ZIP member and CRC')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   need(rz('lineage.json')==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=FIRST_HEAD,qaTree=FIRST_TREE,qaPaths=now['qaPaths']),'exact first source and frozen failed verifier tree')
   for n in ('source-pins.json','oracle.json','oracle22.json','compiled-manifest.json','sites.json','production-paint-selftest.json','scan22-selftest.json','scan24-selftest.json','browser-selftest.json','clip22-selftest.json','clip24-selftest.json'):need(z.read(n)==(common/n).read_bytes(),'exact first/current same source and emitted graph '+n)
   manifest=rz('compiled-manifest.json');rawset={'raw/'+m['path'].lstrip('/')for m in manifest['files']};need(len(rawset)==16 and {n for n in ns if n.startswith('raw/')}==rawset,'exact first original emitted graph raw roster')
   for m in manifest['files']:
    n='raw/'+m['path'].lstrip('/');b=z.read(n);need(len(b)==m['bytes'] and SHA(b)==m['sha256'] and b==(common/n).read_bytes(),'exact first/current raw emitted body '+n)
   need({n for n in ns if n.startswith('published/')}==set(FIRST_PUBLISHED),'exact first original published named body roster')
   for n,(size,digest) in FIRST_PUBLISHED.items():
    b=z.read(n);need(len(b)==size and SHA(b)==digest,'exact first original published byte custody '+n)
   need(z.read('node22.txt')==b'v22.15.0\n' and z.read('node24.txt')==b'v24.24.0\n' and rz('union-selftest.json')=={'positive':127,'negative':209},'exact first historical old checker receipt and dual Node versions')
   for n in ('source22.tap','source24.tap'):
    t=z.read(n).decode();need(re.search(r'^# tests 23$',t,re.M)and re.search(r'^# pass 23$',t,re.M)and re.search(r'^# fail 0$',t,re.M)and not re.search(r'^not ok',t,re.M),'exact first original source TAP')
   need(b'1309 page(s) built in' in z.read('build.log'),'exact first completed standard production build')
   if strict:
    need(z.read('union.json')==b'','exact first official strict failure empty union, never native-qualified')
    j=rz('jobs.json');old={x['name']:x for x in FIRST_EXPECTED['jobs']};need(j['total_count']==len(j['jobs'])==5,'exact first preterminal distinct strict job roster')
    for v in j['jobs']:
     need(v['name']in old and v['id']==old[v['name']]['id'] and v['head_sha']==FIRST_HEAD and v['head_branch']==FIRST_BRANCH and v['run_id']==FIRST_RUN and v['run_attempt']==1,'exact first strict observed official job lineage')
     need((v['status'],v['conclusion'])==(('in_progress',None)if v['name']=='strict-union'else('completed','success')),'exact first strict contemporaneous snapshot before terminal failure')
   else:
    case=q['name'].removeprefix('dsa100b-physical-');runner=rz('runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(FIRST_RUN) and runner['GITHUB_RUN_ATTEMPT']=='1' and runner['GITHUB_SHA']==FIRST_HEAD and runner['GITHUB_REF']=='refs/heads/'+FIRST_BRANCH and runner['GITHUB_JOB']=='capture','exact first original successful capture runner provenance')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=FIRST_HEAD,ref='refs/heads/'+FIRST_BRANCH),'exact first natural branch event')
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact first original complete capture inventory')
    for n,v in inv['files'].items():
     b=z.read(n);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact first original inventory member '+n)
    C=rz('capture.json');N=C['native'];T=C['transport'];desktop=case=='desktop'
    need(C['case']==case and C['revision']==FIRST_HEAD and rz('status.json')==dict(case=case,revision=FIRST_HEAD,error=None,pageerrors=[]) and z.read('browser.log')==b'' and len(C['snapshots'])==(134 if desktop else 115) and len(C['geometry'])==(50 if desktop else 48) and len(C['actions'])==(48 if desktop else 39) and [v['name']for v in C['images']]==IMAGE_NAMES,'exact first actual complete capture, not strict qualification')
    need(len(N['hits'])==len(N['arms'])==len(N['raySetups'])==11 and N['staleRayArms']==[] and len(N['binds'])==1 and len(N['paints'])==6 and len(N['digests'])==3 and N['blobs']==N['bitmapReceipts']==[],'exact first source native actual receipts')
    need(all(len(T[k])==26 for k in ('requests','responses','finished','bodies','serverBodies')) and set(T['requests'])==set(T['responses'])==set(T['finished'])==set(T['bodies'])==set(T['serverBodies']) and not any(T[k]for k in ('failures','redirects','debugErrors','paused','framePending')),'exact first complete actual native source transport')
    seen=set()
    for k,v in T['serverBodies'].items():
     b=T['bodies'][k];n='published'+v['path'];need({a:b[a]for a in ('path','bytes','sha256')}==v and n not in seen and n in FIRST_PUBLISHED and FIRST_PUBLISHED[n]==[v['bytes'],v['sha256']],'exact first actual source native/published body join');seen.add(n)
    need(seen==set(FIRST_PUBLISHED),'exact first complete actual original source body roster')
    for i in C['images']:
     f=z.read(i['full']);m=z.read(i['model']);need(i['full']==i['name']+'-viewport.png' and i['model']==i['name']+'-model.png' and (len(f),SHA(f),len(m),SHA(m))==(i['fullBytes'],i['fullSha'],i['modelBytes'],i['modelSha']),'exact first actual source PNG receipt')
   compact[q['name']]=dict(id=q['id'],bytes=q['size_in_bytes'],sha256=q['digest'],members=len(ns))
 return dict(run=FIRST_RUN,head=FIRST_HEAD,tree=FIRST_TREE,branch=FIRST_BRANCH,source=SOURCE,official='four captures success, strict-union failure at step 13; no native qualification',artifacts=compact)

def inventory(root):
 d=read(root/'artifact-inventory.json');files=d['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'}
 need(actual==set(files)and d['runner']==read(root/'runner.json'),'complete exact native capture inventory/current runner')
 for n,v in files.items():
  b=(root/n).read_bytes();need(v==dict(bytes=len(b),sha256=SHA(b)),'exact retained native capture artifact file '+n)
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 23$',s,re.M)and re.search(r'^# pass 23$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current source regression 23 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-05-08-dsa100b-physical-native.yml']+['scripts/equipment-models/05-08-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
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
 pins=read(root/'source-pins.json');need(pins==read(HERE/'source-pins.json')and len(pins)==len({p['path']for p in pins})==81,'exact complete source pin roster')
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
 rows=[a for a in A if a['kind']=='asset'];need([(a['name'],a['target'])for a in rows]==ASSET_VISITS and len({a['geometry']for a in rows})==6,'exact six actual source asset visits and independent geometry receipts')
 held={}
 for a in rows:
  g=G[a['geometry']];q=S[a['after']];need(g['source']==q['source'] and g['source']['asset']==a['target'] and g['camera']==q['camera'] and q['ordinal']<g['ordinal']<g['afterOrdinal'],'actual exact geometry readback after each source asset selection')
  need(g['mappedImages']==[],'exact current DSA100B original without bitmap')
  ident=[(tuple(m['path']),m['name'],m['uuid'],m['parentUUID'],m['position'],m['normal'],m['uv'],m['index'])for m in g['meshes']]
  need(len(ident)=={'physical':258,'direct':125,'history':152}[a['target']] and len({x[0]for x in ident})==len({x[2]for x in ident})==len(ident) and held.setdefault(a['target'],ident)==ident,'exact same actual native source mesh, parent and typed-buffer identities at both asset visits')
 return True
def case_check(root,E,sites,dist,case,revision,run,common):
 need(read(root/'status.json')==dict(case=case,revision=revision,error=None,pageerrors=[]),'complete actual native physical capture')
 C=read(root/'capture.json');viewport=[1440,1000]if case=='desktop'else[int(case.split('_')[1]),844];N=C['native'];origin=C['origin']
 need(C['schema']=='bts.dsa100b.physical-native-capture.v1'and C['revision']==revision and C['case']==case and C['viewport']==viewport and re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and N['url']==origin+ROOT,'actual current source document and viewport')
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
 target=dict((k,tuple(v))for k,v in [["passive-control",["base","Front fixed plinth side return",None]],["passive-camera",["camera","Camera fixed black concentric barrel",None]],["passive-light",["light","Blue-gray inactive field blank face",None]],["passive-dosing",["dosing","Syringe upper exterior retaining collar",None]],["native-raise-stage",["lift","Manual Z selector inactive central cap","lift"]],["passive-raised-coupon",["coupon","Same inert teaching-size sample coupon",None]],["passive-rear",["base","Actual perforated recessed rear cover",None]],["dark-passive-control",["base","Front fixed plinth side return",None]],["dark-passive-dosing",["dosing","Syringe upper exterior retaining collar",None]],["dark-native-raise-stage",["lift","Manual Z selector inactive central cap","lift"]],["dark-passive-raised-coupon",["coupon","Same inert teaching-size sample coupon",None]]])
 need([a['name']for a in A if a['kind']=='ray']==list(target) and all((a['target'],a['mesh'],a['action'])==target[a['name']]for a in A if a['kind']=='ray'),'complete actual eleven exact source owner rays')
 need([(a['name'],a['control'])for a in A if a['kind']=='button']==[('return-stage','lift'),('dark-return-stage','lift')] and [a['target']for a in A if a['kind']=='asset']==['direct','history','physical','direct','history','physical'],'complete actual source dry controls and immutable originals')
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
 plan=["light-overview","passive-control-view","passive-control","labels-off","labels-on","passive-camera-view","passive-camera","passive-light-view","passive-light","passive-dosing-view","passive-dosing","light-lower-stage","native-raise-stage-view","native-raise-stage","passive-raised-coupon-view","passive-raised-coupon","return-stage","light-optics","passive-rear-view","passive-rear","orbit-overview","native-wheel","native-drag","restore-overview","original-direct","direct-overview","direct-front","original-history","history-overview","return-physical","revisit-direct","revisit-history","revisit-physical","site-dark","dark-overview","dark-passive-control-view","dark-passive-control","dark-passive-dosing-view","dark-passive-dosing","dark-native-raise-stage-view","dark-native-raise-stage","dark-passive-raised-coupon-view","dark-passive-raised-coupon","dark-return-stage","terminal-view"]
 if case!='desktop':plan=[v for v in plan if v not in ('labels-off','labels-on','orbit-overview','native-wheel','native-drag','restore-overview')]
 if case=='desktop':plan+=['zero','gl-loss','gl-restore']
 need([a['name']for a in A]==plan,'exact complete ordered current native source action plan')
 selectRows=[e for e in N['events']if e['id']=='dsa-doc-asset'and e['type']in ('keydown','input','change','keyup')];assetActions=[a for a in A if a['kind']=='asset'];need(len(selectRows)==48 and all(sum(S[a['before']]['ordinal']<e['ordinal']<S[a['after']]['ordinal']for a in assetActions)==1 for e in selectRows),'complete exact native SELECT events consumed in current source asset action brackets')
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
 counts=[];paired={}
 for i in I:
  usedG.add(i['geometry']);x=S[i['before']];g=G[i['geometry']];peer=paired.get(i['name'].replace('dark-','light-')) if i['name'].startswith('dark-')else None
  counts.append(image_check(i,x,S[i['after']],g,root,viewport,peer))
  if i['name'] in ('light-physical-overview','light-physical-dosing','light-physical-raised-stage','light-physical-raised-specimen'):
   b=(root/i['full']).read_bytes();need(len(b)==i['fullBytes']and SHA(b)==i['fullSha'],'exact retained earlier current paired source native image bytes')
   paired[i['name']]=(Image.open(io.BytesIO(b)).convert('RGB'),x,g)
 need(usedG==set(G)and len(paintIDs)==6 and {v[0]for v in paintIDs.values()}=={r['id']for r in N['paints']} and len({v[1]for v in paintIDs.values()})==len({v[2]for v in paintIDs.values()})==6 and len(used)==len(N['hits'])==len(N['arms'])==len(N['raySetups'])==11 and not N['staleRayArms'],'all current native source geometry/caution paint and ray actions consumed')
 end=S['terminal:before'];need(all(end['graphics'][k]==N['stats'][k]for k in ('draws','clears','bad','lossCalls','restoreCalls'))and N['stats']['lossCalls']==N['stats']['restoreCalls']==int(case=='desktop'),'actual terminal exact renderer native counters and context recovery roster');need(end is C['snapshots'][-1]and end['source']['asset']=='physical'and end['source']['view']=='overview'and end['theme']=='dark'and end['source']['pose']==ZERO and not end['graphics']['nativeLost'],'actual terminal same donor dry source pose recovered, no physical process')
 progress=[];usedS=set()
 for a in [*A,*I]:
  x,z=S[a['before']],S[a['after']];progress.append((x['ordinal'],z['ordinal']));usedS.update((a['before'],a['after']))
  if 'held'in a:usedS.add(a['held'])
 progress.sort();need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<S['terminal:before']['ordinal']and usedS|{'terminal:before'}==set(S),'complete uniquely consumed actual source action and visual chronology')
 return dict(case=case,requests=req,snapshots=len(S),geometry=len(G),meshRows=sum(len(q['meshes'])for q in G.values()),actions=len(A),rays=len(used),images=len(I),glyphs=glyphs+sum(q['glyphs']for q in counts),matte=sum(q['matte']for q in counts),foreground=sum(q['foreground']for q in counts),bridges=sum(q['bridges']for q in counts),bridgePixels=sum(q['bridgePixels']for q in counts),bridgeCrossPixels=sum(q['bridgeCrossPixels']for q in counts),denseSamplePixels=sum(q['denseSamplePixels']for q in counts),denseSampleGroups=sum(q['denseSampleGroups']for q in counts),glassOnly=sum(q['glassOnly']for q in counts),files=total,context=ctx)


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
 def sel(asset):return dict(id='dsa-doc-asset',tag='SELECT',current=True,disabled=False,value=asset,options=[dict(value=k,text=t,selected=k==asset,disabled=False)for k,t in ASSET_TEXT])
 common=dict(documentToken='document',timeOrigin=123,url='http://127.0.0.1:1234'+ROOT,writes=0)
 x=dict(common,ordinal=1,time=1,source=old,camera=cam,controls={'asset':sel('physical')})
 z=dict(common,ordinal=30,time=30,source=new,camera=newcam,controls={'asset':sel('direct')})
 rows=[]
 for i,(t,stage,ord0)in enumerate([('keydown','early',10),('keydown','bubble',11),('input','early',12),('input','bubble',13),('change','early',14),('change','bubble',20),('keyup','early',21),('keyup','bubble',22)]):
  rows.append(dict(common,ordinal=ord0,time=ord0,token=i//2+1,type=t,stage=stage,id='dsa-doc-asset',tag='SELECT',trusted=True,targetCurrent=True,phase=1 if stage=='early'else 3,key='ArrowDown' if t in ('keydown','keyup')else None,selected=sel('physical'if t=='keydown'else'direct'),source=copy.deepcopy(old if i<5 else new)))
 f=dict(common,ordinal=16,afterOrdinal=17,time=16,afterTime=17,source=new,scene=cam['scene'],camera=cam['camera'],context=1,canvas=DOC,currentCanvas=True,nativeLost=False,nativeLostAfter=False,rect=r,pixelRatio=1,backing=[323,458],backingAfter=[323,458],viewport=[0,0,323,458],viewportAfter=[0,0,323,458],cameraMatrix=cam['matrix'],projection=cam['projection'],before=dict(draws=1,clears=1,bad=0),after=dict(draws=2,clears=2,bad=0))
 a=dict(target='direct',key='ArrowDown')
 
 return a,x,z,rows,f
def modeled_motion_authority():
 import copy
 pose=dict(ZERO);goal=dict(HIGH);k='lift';m=dict(old=pose,next=goal,action=k,start=100,generation=0,duration=DURATIONS[k])
 def parts(p):
  r=oracle(['--motion'],dict(asset='physical',pose=p,view='overview'))['parts'];ids={k:'source-part-'+k for k in r}
  for k,q in r.items():q.update(uuid=ids[k],parent=ids.get(PARENTS.get(k),'physical-root'),rootParent='physical-root')
  return r
 roots={k:dict(uuid=k+'-root',visible=k=='physical')for k in ASSETS}
 old=dict(asset='physical',view='overview',active='physical-root',physical='physical-root',roots=roots,parts=parts(pose),pose=pose,displayPose=pose,moving=False,motion=None,serial=7,generation=0,target=[.12,.40,.25],labelOn=True,selected=None,anchor=None,lastFrame=dict(x=26,y=193,width=323,height=458,ratio=1,w=323,h=458))
 end=dict(old,pose=goal,displayPose=goal,parts=parts(goal),serial=8)
 moving=dict(old,serial=8,moving=True,motion=m,lastFrame=None)
 a=dict(ordinal=1,time=1,source=old);z=dict(ordinal=30,time=1900,source=end,camera=dict(renderOrdinal=24))
 common=dict(documentToken='document',timeOrigin=123,url='http://127.0.0.1:1234'+ROOT,id='dsa-doc-lift',view=None,type='click',tag='BUTTON',trusted=True,targetCurrent=True,targetDocument=False,targetWindow=False,hidden=False,defaultPrevented=False,token=1)
 early=dict(common,ordinal=5,time=90,stage='early',phase=1,source=copy.deepcopy(old))
 bubble=dict(common,ordinal=8,time=101,stage='bubble',phase=3,source=copy.deepcopy(moving))
 mid=dict(pose,lift=.5);frames=[
  dict(ordinal=12,afterOrdinal=13,time=825,source=dict(moving,displayPose=mid,parts=parts(mid))),
  dict(ordinal=20,afterOrdinal=21,time=1800,source=dict(moving,displayPose=goal,parts=parts(goal))),
  dict(ordinal=24,afterOrdinal=25,time=1801,source=end)]
 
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
 yes(lambda:need(E['counts']=={'physical':{'meshes':258,'triangles':19100},'direct':{'meshes':125,'triangles':10644},'history':{'meshes':152,'triangles':14972}},'exact source model census'))
 yes(lambda:map_palettes(E))
 for p in (ZERO,HIGH):yes(lambda p=p:source_pose(p,True))
 yes(lambda:need(transition(ZERO,'lift')==HIGH and transition(HIGH,'lift')==ZERO,'source reversible dry stage'))
 for p in ({},dict(lift=-1),dict(lift=2),dict(lift=.5),dict(lift=True),dict(lift=0,x=0)):no(lambda p=p:source_pose(p,True))
 for k in ('door','camera','light','deposit','x-plus'):no(lambda k=k:transition(ZERO,k))
 N={'bitmapReceipts':[]}
 for asset in ASSETS:
  g=dict(source={'asset':asset},mappedImages=[],meshes=[{'material':[{'map':None}]}],ordinal=10)
  yes(lambda:native_map_owner(g,E,N,{}))
  f=copy.deepcopy(g);f['mappedImages']=[{}];no(lambda f=f:native_map_owner(f,E,N,{}))
  no(lambda:native_map_owner(g,E,{'bitmapReceipts':[{}]},{}))
  if asset!='physical':
   f=copy.deepcopy(g);f['meshes'][0]['material'][0]['map']={};no(lambda f=f:native_map_owner(f,E,N,{}))
 f=copy.deepcopy(E);f['source']['embedded']=[{}];no(lambda:map_palettes(f))
 for theme in ('light','dark'):
  m=matte_rgb(theme);yes(lambda:need(not material_color(m,{'material':[{'map':None,'transparent':False,'opacity':1,'color':'303638','metalness':.27}]},m,{}),'exact matte cannot credit source'))
 A=[];G={};S={}
 for i,(name,asset) in enumerate(ASSET_VISITS):
  tag=name+':geometry';end=name+':after';source={'asset':asset};cam={'current':asset};q={'ordinal':10*i,'source':source,'camera':cam};S[end]=q
  meshes=[dict(path=[j],name='mesh'+str(j),uuid=asset+str(j),parentUUID=asset+'-root',position={'a':j},normal=None,uv=None,index=None)for j in range({'physical':258,'direct':125,'history':152}[asset])]
  G[tag]={'source':source,'camera':cam,'ordinal':10*i+1,'afterOrdinal':10*i+2,'mappedImages':[],'meshes':meshes};A.append({'kind':'asset','name':name,'target':asset,'geometry':tag,'after':end})
 yes(lambda:exact_asset_revisits(A,G,S));no(lambda:exact_asset_revisits(A[:-1],G,S))
 for field,value in [('path',[999]),('uuid','new'),('parentUUID','foreign'),('position',{'a':999}),('name','foreign')]:
  f=copy.deepcopy(G);f['revisit-direct:geometry']['meshes'][0][field]=value;no(lambda f=f:exact_asset_revisits(A,f,S))
 for badA in (A[:3]+[A[3],A[3],A[5]],[dict(a,geometry=A[0]['geometry']) if i==3 else a for i,a in enumerate(A)]):
  no(lambda badA=badA:exact_asset_revisits(badA,G,S))
 # Conservative exact current source transparent-only bound, not native beam/refraction.
 c={'position':[0.,0.,1.],'matrix':[1,0,0,0,0,1,0,0,0,0,1,0,0,0,1,1]}
 name='Actual clear stationary needle shield pane';row={'name':name,'material':[{'opacity':.24,'transparent':True,'depthWrite':False,'map':None}]};raw={'name':name,'path':[2],'distance':.25,'world':[0.,0.,.75],'opacity':.24}
 g={'hit':None,'renderSurface':raw,'renderDepth':.25,'glass':[raw,dict(raw,distance=.26,world=[0.,0.,.74])]}
 yes(lambda:need(abs(glass_bound(g,{(2,):row},c)-.76**2)<1e-12,'exact two genuine source glass crossings'))
 yes(lambda:need(glass_pixel((150,143,135),(232,223,206),.76**2),'native conservative matte surviving two alpha layers'))
 no(lambda:need(glass_pixel((0,0,0),(232,223,206),.76**2),'opaque black not a clear glass-only source'))
 for matte0 in (matte_rgb('light'),matte_rgb('dark')):
  for T0 in (.76,.76**2,.68**4):
   for color in ((0,0,0),(64,128,192),(255,255,255)):
    shade0=tuple(round(T0*b+(1-T0)*p)for b,p in zip(matte0,color))
    yes(lambda shade0=shade0,matte0=matte0,T0=T0:need(glass_pixel(shade0,matte0,T0),'genuine bounded source alpha blend'))
    def dec0(v):
     v=v/255;return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
    def enc0(v):return round(255*(12.92*v if v<=.0031308 else 1.055*v**(1/2.4)-.055))
    shadeLinear=tuple(enc0(T0*dec0(b)+(1-T0)*dec0(p))for b,p in zip(matte0,color))
    yes(lambda shadeLinear=shadeLinear,matte0=matte0,T0=T0:need(glass_pixel(shadeLinear,matte0,T0),'genuine bounded linear sRGB source alpha blend'))
  no(lambda matte0=matte0:need(glass_pixel((255,200,255),matte0,.76**2),'impossible opaque pastel-magenta source glass'))
 matte=(232,223,206);shade=(150,143,135)
 yes(lambda:need(glass_visibility([((0,0),[shade]*5),((1,1),[shade]*5)],matte)==2,'genuine distributed source glass appearance'))
 no(lambda:glass_visibility([((0,0),[matte]*5),((1,1),[matte]*5)],matte))
 no(lambda:glass_visibility([((0,0),[shade]+[matte]*4),((1,1),[shade]+[matte]*4)],matte))
 no(lambda:glass_visibility([((0,0),[shade]*5),((1,1),[matte]*5)],matte))
 for n in (3,4,8):
  groups=[((j%3,j//3),[shade]*5)for j in range(n)]
  yes(lambda groups=groups:glass_visibility(groups,matte))
  no(lambda groups=groups:glass_visibility([(sector,p if j<2 else [matte]*5)for j,(sector,p) in enumerate(groups)],matte))
 yes(lambda:glass_bridge_colors([shade]*13,[.76**2]*13,matte))
 no(lambda:glass_bridge_colors([shade]*3+[matte]*7+[shade]*3,[.76**2]*13,matte))
 no(lambda:glass_bridge_colors([shade]*5+[(255,200,255)]+[shade]*7,[.76**2]*13,matte))
 no(lambda:glass_bridge_colors([matte]*13,[.76**2]*13,matte))
 for k,v in (('hit',raw),('renderDepth',0),('glass',[])):
  b=copy.deepcopy(g);b[k]=v;no(lambda b=b:glass_bound(b,{(2,):row},c))
 b=copy.deepcopy(g);b['glass'][0]['opacity']=1.;no(lambda:glass_bound(b,{(2,):row},c))
 b=copy.deepcopy(g);b['glass'].append(dict(raw,distance=.27,world=[0.,0.,.73]));no(lambda:glass_bound(b,{(2,):row},c))
 pane=next(v for v in E['states']['physical']['geometry']if v['name']=='Actual clear stationary needle shield pane');rr={tuple(pane['path']):pane};c=oracle(['--camera','optics',253,458,'physical']);r={'x':0,'y':0,'width':253,'height':458,'right':253,'bottom':458};ss={'asset':'physical','view':'optics'}
 yes(lambda:need(len(dense_glass_groups(rr,ss,c,r,None))>10,'exact source projected pane interior sampling'))
 yes(lambda:need(dense_glass_groups(rr,ss,c,r,r)==[],'actual floating label excludes every source pane pixel group'))
 no(lambda:dense_glass_groups({},ss,c,r,None))
 b=copy.deepcopy(pane);b['matrix']=[float('nan')]*16;no(lambda:dense_glass_groups({tuple(pane['path']):b},ss,c,r,None))
 # Current source native named camera model and typed geometry authority.
 for view in ('overview','stage','specimen','dosing','optics','fittings'):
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
 false_letters={'p':'q','n':'u','s':'5','o':'a','c':'o','U':'V','g':'q','w':'v','f':'t','y':'v','0':'O','2':'Z','R':'P','k':'h','x':'v','S':'5','u':'n','v':'y','F':'E','C':'G','B':'R','A':'H','Z':'2'}
 for text in DSA_SELECTED_LABELS:
  for theme in ('light','dark'):
   for phase in (0,.25,.5,.75):
    im,snap=source_label_model(text,theme,phase);yes(lambda im=im,snap=snap:label_raster(im,snap))
  for idx,ch in enumerate(text):
   if ch not in false_letters:continue
   im,snap=source_label_model(text,'light',0,(idx,false_letters[ch]));no(lambda im=im,snap=snap:label_raster(im,snap))
 for text,wrong in ((DSA_SELECTED_LABELS[1],'O'),(DSA_SELECTED_LABELS[2],'8')):
  for theme in ('light','dark'):
   for phase in (0,.25,.5,.75):
    im,snap=source_label_model(text,theme,phase,(0,wrong));no(lambda im=im,snap=snap:label_raster(im,snap))
 # Exact prospective shader profiles: independently cast current indexed
 # source geometry in each affected view, one representative per source
 # profile, no current native claim. Preserve exact source label owner.
 for v in DSA_SHADE_PROFILES:
  r=dict(zip(('x','y','width','height'),v['rect']));r.update(right=r['x']+r['width'],bottom=r['y']+r['height'])
  c=oracle(['--camera',v['view'],r['width'],r['height'],v['asset']]);c['rect']=r;s0=dict(asset=v['asset'],view=v['view'],pose=v['pose'],serial=1)
  gg={'meshes':expected(s0)['geometry']};row=next(q for q in gg['meshes']if q['path']==v['path']);pk=next(iter(v['points']));pt=tuple(map(int,pk.split(',')));d=v['points'][pk]if v['mode']!='deck'else {'rgb':[128,127,117]};pix=tuple(d['rgb']);matte=matte_rgb(v['theme']);im=Image.new('RGB',(math.ceil(r['right'])+3,math.ceil(r['bottom'])+3),matte);im.putpixel(pt,pix)
  pp=None;cs={'source':s0,'camera':c,'theme':v['theme'],'ordinal':2,'documentToken':'model','timeOrigin':1,'url':'model','layout':{'label':{'visible':False}}}
  if v['theme']=='dark':
   old=copy.deepcopy(cs);old['theme']='light';old['ordinal']=1;old['source']['serial']=0;peerIm=im.copy();pp=shade_peer(cs,gg,(peerIm,old,gg))
  items={(pt,tuple(row['path'])):row};key=(pt,tuple(row['path']))
  yes(lambda:need(key in shade_batch(im,items,s0,c,r,matte,pp,None),'exact current source shader registered source geometry model'))
  badIm=im.copy();badIm.putpixel(pt,matte);no(lambda:need(key in shade_batch(badIm,items,s0,c,r,matte,pp,None),'exact matte not credited'))
  badrow=dict(row,name='foreign');no(lambda:need(key in shade_batch(im,{key:badrow},s0,c,r,matte,pp,None),'foreign geometry row not credited'))
  bads=dict(s0,view='foreign');no(lambda:need(key in shade_batch(im,items,bads,c,r,matte,pp,None),'foreign named view not credited'))
  badr=dict(r,x=r['x']+1);no(lambda:need(key in shade_batch(im,items,s0,c,badr,matte,pp,None),'foreign pixel registration not credited'))
  L=dict(x=pt[0]-1,y=pt[1]-1,right=pt[0]+1,bottom=pt[1]+1)
  no(lambda:need(key in shade_batch(im,items,s0,c,r,matte,pp,L),'source label not credited'))
  if v['theme']=='dark':
   no(lambda:need(key in shade_batch(im,items,s0,c,r,matte,None,None),'missing genuine current light peer not credited'))
   mi=im.copy();mi.putpixel(pt,(0,0,0));no(lambda:need(key in shade_batch(im,items,s0,c,r,matte,(mi,None),None),'wrong actual paired pixel not credited'))
   no(lambda:need(key in shade_batch(im,items,s0,c,r,matte,(im,L),None),'peer label not credited'))
   if v is DSA_SHADE_PROFILES[0]:
    for field in ('documentToken','source','camera','meshes'):
     badold=copy.deepcopy(old);badg=copy.deepcopy(gg)
     if field=='source':badold['source']['asset']='foreign'
     elif field=='camera':badold['camera']['rect']['x']+=1
     elif field=='meshes':badg['meshes'][0]['name']='foreign'
     else:badold[field]='foreign'
     no(lambda badold=badold,badg=badg:shade_peer(cs,gg,(peerIm,badold,badg)))
 a=dict(asset='physical',view='controls',selected='Front fixed plinth side return');yes(lambda:need(selected_label_control_source(a),'exact source control selected checkbox owner'))
 for k,val in (('asset','direct'),('view','camera'),('selected','Unpowered passive red emergency-form cap')):
  b=dict(a,**{k:val});no(lambda b=b:need(selected_label_control_source(b),'foreign source checkbox label owner'))
 original=copy.deepcopy(FIRST_EXPECTED);run=original['run'];jobs={'total_count':5,'jobs':original['jobs']};artifacts={'total_count':5,'artifacts':[dict(a,expired=False)for a in original['artifacts']]}
 yes(lambda:need(first_meta_values(run,jobs,artifacts)==FIRST_EXPECTED,'exact first official source history metadata'))
 for field in ('head_sha','run_attempt','conclusion','head_branch'):
  b=dict(run,**{field:'foreign'});no(lambda b=b:need(first_meta_values(b,jobs,artifacts)==FIRST_EXPECTED,'foreign historical terminal metadata'))
 # Actual independently identified source-owned SELECT and renderer-frame
 # authority, exact same real source part geometry, trusted chronology.
 a,x,z,rows,f=modeled_asset_authority();yes(lambda:native_asset_action(a,x,z,rows,[f]))
 for mode in ('early-foreign-physical','bubble-foreign-part','bubble-foreign-pose','early-unrelated-motion','bubble-wrong-label'):
  v=copy.deepcopy(rows)
  if mode=='early-foreign-physical':v[4]['source']['physical']='foreign-physical-root'
  if mode=='bubble-foreign-part':v[5]['source']['parts']['lift']['uuid']='foreign-lift'
  if mode=='bubble-foreign-pose':v[5]['source']['displayPose']=dict(HIGH)
  if mode=='early-unrelated-motion':v[4]['source']['moving']=True;v[4]['source']['motion']={'action':'lift'}
  if mode=='bubble-wrong-label':v[5]['source']['labelOn']=False
  no(lambda v=v:native_asset_action(a,x,z,v,[f]))
 for key,value in (('physical','foreign-root'),('displayPose',HIGH),('labelOn',False)):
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
 print(json.dumps(dict(positive=good,negative=bad)))
SELFTEST_RECEIPT={'positive':140,'negative':299}
def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run',type=int);p.add_argument('--independent',type=pathlib.Path);p.add_argument('--prior-root',type=pathlib.Path);p.add_argument('--prior-check-only',action='store_true');a=p.parse_args()
 if a.selftest:selftest();return
 if a.prior_check_only:need(a.prior_root and a.independent,'exact historical input');print(json.dumps(first_raw(a.prior_root,a.independent),sort_keys=True));return
 need(a.input and a.jobs and a.revision and a.run and a.independent and re.fullmatch(r'[0-9a-f]{40}',a.revision),'exact current physical native strict aggregate CLI')
 common=a.independent;frozen_inputs(common,common,a.revision,a.run);need(a.prior_root and first_raw(a.prior_root,common)==read(common/'prior-first-verified.json'),'exact current independently verified historical strict RED marker')
 E=read(common/'oracle.json');need(E==oracle([]),'exact independently recomputed current canonical physical/original source geometry')
 sites=read(common/'sites.json');need(len(sites)==2 and [s['phase']for s in sites]==['render','ray'] and sites[0]['rayConstructor']==sites[1]['rayConstructor'] and type(sites[0]['rayConstructor']['near'])is int and sites[0]['rayConstructor']['near']==0 and sites[0]['rayConstructor']['far']=='Infinity' and sites[0]['rayConstructor']['owner']['kind']=='production-three-core-constructor' and sites[0]['rayConstructor']['owner']['class']=='Raycaster' and sites[0]['rayConstructor']['owner']['sha256']==sites[0]['labelPaint']['textureConstructor']['sha256']=='892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d','exact independent current source Raycaster construction and no mutation proof')
 j=read(a.jobs);rows=j['jobs'];need(j['total_count']==len(rows)==5 and len({r['id']for r in rows})==5 and {r['name']for r in rows}=={'capture ('+c+')'for c in CASES}|{'strict-union'},'exact current official first natural native job roster')
 for r in rows:
  need(r['head_sha']==a.revision and r['run_id']==a.run and r['head_branch']==BRANCH and r['run_attempt']==1,'exact current official job source revision and attempt')
  if r['name']!='strict-union':need(r['status']=='completed'and r['conclusion']=='success','actual completed official native physical capture')
  else:need(r['status']in ('in_progress','completed')and r['conclusion'] in (None,'success'),'actual current strict aggregate job')
 need({q.name for q in a.input.iterdir()if q.is_dir()}=={'dsa100b-physical-'+c for c in CASES},'exact four current native physical artifact directories')
 result=[case_check(a.input/('dsa100b-physical-'+c),E,sites,common/'published',c,a.revision,a.run,common)for c in CASES]
 print(json.dumps(dict(schema='bts.dsa100b.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,rows=result,scope='Focused standalone documentary physical reconstruction and dry visual interaction only; no actual optical measurement or equipment process, hardware, XR, calibration, or formal acceptance.'),indent=2))
if __name__=='__main__':main()
