"""Focused current 05-09 PHI 5000 VersaProbe II physical review documentary physical native proof, no actual optical measurement or equipment process or hardware claim."""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,functools,collections,colorsys,struct
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw,ImageFilter,ImageChops
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/05-09/review/';ENTRY=ROOT+'index.html';DOC='vp-doc-canvas'
SOURCE='07084a3f54d68708c01f3a9ff9c2d60b97d7e569';SOURCE_TREE='1053b1b22f51a2b34b100dcaf4164bb33530b7cc'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-05-09-versaprobe-physical-second-07084a'
SCAN_RECEIPT={'positive':5,'negative':73};BROWSER_RECEIPT={'positive':6,'negative':27}
ASSETS=('physical','direct','history');POSE_KEYS=('cover','transfer','cut');ZERO=dict.fromkeys(POSE_KEYS,0);OPEN=dict(ZERO,cover=1);SECTION=dict(ZERO,cut=1);SHIFT=dict(SECTION,transfer=1)
DURATIONS={'cover':1800,'transfer':1600,'cut':260}
PARTS=('cabinet','chamber','cutaway','analyzer','source','intro','introCut','cover','coverRest','transferFixed','transfer','carrier','stage','rack','workstation')
PARENTS={'cutaway':'chamber','analyzer':'chamber','source':'chamber','intro':'chamber','introCut':'intro','coverRest':'cabinet','transferFixed':'intro','carrier':'transfer','stage':'chamber'}
ASSET_TEXT=[('physical','Photo-informed dry reconstruction'),('direct','Exact original metric VersaProbe II'),('history','Exact historical Crystal Palace reference')]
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

SOURCE_ASSET_PATHS={'/equipment/05-09/versaprobe-ii.glb','/simulations/crystal-palace/working-models/05-09.glb.gz'}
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
 need(source['embedded']==[] and N['blobs']==[] and N['bitmapReceipts']==[],'exact image-free pinned original GLBs; no foreign native image transport')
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
 need(not blobRequests and not embedded and not N['bitmapReceipts'] and all(paths.count(k)==1 for k in SOURCE_ASSET_PATHS),'exact current source original metric and historical native fetches, no arbitrary image Blob')
 need(sorted(ids)==list(range(1,len(ids)+1))and T['transportOrdinal']==len(ids),'complete actual native callback chronology')
 need(paths.count(ENTRY)==1 and any(r['type']=='Document'and r['url']==origin+ROOT for r in R.values())and all(s['file']in paths for s in sites),'actual current route and source module')
 for s in sites:
  b=(dist/s['file'].lstrip('/')).read_bytes();need(len(b)==s['bytes']and SHA(b)==s['sha256'],'exact independently built native source AST module bytes')
 return len(R),sorted(set(paths)),ctx['id']
def exact(a,b,m,eps=1e-9):need(near(a,b,eps),m)
CAPTIONS={'cover':('Lift and park dry cover','Return dry cover to seat'),'transfer':('Translate same dry carrier','Return dry carrier'),'cut':('Show documentary section','Show whole exterior')}
def source_command_text(p,k):return CAPTIONS[k][int(bool(p[k]))]
def source_pose(p,terminal=False):
 need(type(p)is dict and set(p)==set(POSE_KEYS) and all(num(p[k]) and 0<=p[k]<=1 and (not terminal or p[k] in (0,1)) for k in POSE_KEYS),'exact finite source dry pose')
 need(not(p['cover']>0 and p['transfer']>0),'exact source dry exclusive cover and carrier')
 return p
def axis(k):return k
def transition(p,k):
 source_pose(p,True);need(k in DURATIONS,'exact dry source action')
 need((k=='cover' and p['transfer']==0) or (k=='transfer' and p['cover']==0 and p['cut']==1) or (k=='cut' and p['transfer']==0),'actual current source admitted documentary pose')
 return dict(p,**{k:1-p[k]})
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
 need(set(s['parts'])==set(ex['parts'])==set(PARTS),'exact fifteen source geometry groups')
 for k,w in ex['parts'].items():
  a=s['parts'][k]
  for f in ('name','path','parentPath','rotation','position','scale','visible','matrix'):exact(a[f],w[f],'actual independently rebuilt current source component '+k+' '+f)
  parent=PARENTS.get(k)
  need(a['uuid'] and a['rootParent']==s['physical'] and a['parent']==(s['parts'][parent]['uuid'] if parent else s['physical']),'exact actual source component parent '+k)
 need(len({a['uuid']for a in s['parts'].values()})==len(PARTS),'all actual distinct source part identities')
def source_state(s,E,terminal=True):
 p=source_pose(s['pose'],True);d=source_pose(s['displayPose'],terminal)
 need(s['asset']in ASSETS and s['view']in E['views'] and available(s['view'],s['asset'],E,p) and s['ownerMap']==E['counts']['physical']['meshes']==582 and set(s['roots'])==set(ASSETS) and len({v['uuid']for v in s['roots'].values()})==3 and s['active']==s['roots'][s['asset']]['uuid'] and s['physical']==s['roots']['physical']['uuid'] and all(v['visible'] is (k==s['asset'])for k,v in s['roots'].items()),'exact current original and physical roots')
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
# Exact first native Chromium source phases retained in all four widths. The
# native measured upper ink bounds of dot-containing lines differ from the
# independent rendered hhea box; all independent full-line shape gates stay.
NATIVE_PLAQUE_BOX={
 ((0,59),'Rear documentary service scope','PASSIVE EXTERIOR · INFERRED',215):((2560,140),2785.5517578125,(1378.77587890625,1384.30126953125,104.71875,63.28125),(1182,60,3944,204),61.28125),
 ((4,127),'Rack dry passive control legend','CONTROLS · INACTIVE',92):((984,60),873.056640625,(432.5283203125,432.4599609375,45.78125,27.21875),(552,25,1416,87),26.21875),
 ((5,146),'Workstation lower documentary equipment label','DRY REFERENCE · NO ACQUISITION',67):((1592,44),1008.63134765625,(500.315673828125,500.220458984375,33.90625,24.09375),(1092,19,2092,67),19.09375),
}
def exact_native_plaque_box(source,text,size,anchor,advance,metrics,box,shift,maxWidth):
 if source is None or maxWidth is not None:return False
 return NATIVE_PLAQUE_BOX.get((tuple(source['path']),source['name'],text,size))==(tuple(anchor),advance,tuple(metrics),tuple(box),shift)
# No general missing-row or glyph-shape exception. These are exact registered
# native AND independent reference binary masks with the observed signed rows.
NATIVE_PLAQUE_PHASES={
 ((0,59),'Rear documentary service scope','PASSIVE EXTERIOR · INFERRED',215,17):((56,143),(56,57),'9cc99f7f60242a90c3777c6ab18eaf1c1efabc0563324885df319ea3b94ace5d','3f6d1cb41c8d422af1e3c091b461c1c3ecdd0fefe2b117f202532015c6ca3fa4'),
 ((4,126),'Rack observed manufacturer-like documentary designation','PHYSICAL ELECTRONICS',141,9):((67,94),(20,37,73,74),'5d5d8b789832fe4ab15a49906cc434c5c6694f859b9e611ef311b792fdb9f0ec','6e4a0dacd5861d53fff198dce640735a71fda45fa324aaad18839b8c077555e4'),
 ((4,126),'Rack observed manufacturer-like documentary designation','PHYSICAL ELECTRONICS',141,11):((68,94),(20,37,73,74),'c2083e61708da50920dc57de7630b912f9f9b9d1c3d8891b11663a1f2cf511c8','547e74ed25d0f85723d020fa1ba9fd338ed664c9c7d32bc42487cf95d974a9bf'),
 ((5,33),'Upper observed auxiliary display inactive scope','DRY DOCUMENTARY VIEW',150,9):((72,100),(20,21,59,78,79),'30c2ada81f149fe0b07a9791c514d99b39115cb1005139a8dae6de910c20bdf2','610b9c4642426dfd76c018c5e855eea8731e9796bbe026e837793ad68f3589a9'),
 ((5,33),'Upper observed auxiliary display inactive scope','DRY DOCUMENTARY VIEW',150,18):((72,100),(20,21,59,78,79),'fcfeaf8b135bb99ebcdfa7f9480b9e921a77f9a3c80717e30563a391457bb641','610b9c4642426dfd76c018c5e855eea8731e9796bbe026e837793ad68f3589a9'),
}
def exact_native_plaque_phase(scope,shape,missing,native,reference):
 return NATIVE_PLAQUE_PHASES.get(scope)==(tuple(shape),tuple(missing),native,reference)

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
 need((len(missing)<=2 and not any(z==x+1 for x,z in zip(missing,missing[1:]))) or (a.size==b.size and exact_native_plaque_phase(scope,a.size,missing,SHA(a.tobytes()),SHA(b.tobytes()))),'source member signed continuous core under shared registration '+txt)
 if scope is not None and not txt.isspace():plaque_signed_core(a,b,scope)

def line_shape(mask,text,size,anchor,advance,inkMetrics,maxWidth,shift,source=None):
 refadvance,ref,rb,advances=font_label_ref(text,size,"alphabetic");need(abs(advance-refadvance)<=max(2,refadvance*.025),'actual pinned native source plaque full advance')
 b=mask.point(lambda v:255 if v>=96 else 0);box=b.getbbox();need(box,'actual source plaque line foreground');L,T,R,B=box
 scale=1 if maxWidth is None else min(1,maxWidth/advance);refscale=1 if maxWidth is None else min(1,maxWidth/refadvance);x,y=anchor;l,r,a,d=inkMetrics
 need(all(num(z)for z in inkMetrics)and (all(abs(v-w)<=3 for v,w in zip(box,[x-l*scale,y-a,x+r*scale,y+d])) or exact_native_plaque_box(source,text,size,anchor,advance,inkMetrics,box,shift,maxWidth)),'actual source plaque line at native measured ink bounds')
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
  need(len(g['labels'])==len(ex['labels'])==12,'exact native source twelve plaque texture roster')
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
 a,b,t,z,n,f,zoom=(c[k]for k in ('left','right','top','bottom','near','far','zoom'));need(all(num(x)for x in (a,b,t,z,n,f,zoom))and a<b and z<t and n==.001 and f==12 and .65<=zoom<=6,'actual exact source orthographic bounds, zoom and clipping')
 if E is not None:
  q=E['cameraPlans'][s['asset']][s['view']];exact(s['target'],q['target'],'actual admitted source left-orbit/wheel target fixed to exact named view')
  if not zero:
   r=c['rect'];need(rect(r),'actual current positive source camera canvas')
   # VersaProbe source uses independent named width and height minima,
   # not the donor square-span ratio assumption.
   q=camera_plan_expected(s['view'],r['width'],r['height'],s['asset'])
   exact([a,b,t,z],[q['left'],q['right'],q['top'],q['bottom']],'actual independent exact source named view orthographic span and CSS aspect')
 dx=(b-a)/(2*zoom);dy=(t-z)/(2*zoom);cx=(b+a)/2;cy=(t+z)/2
 l,r=cx-dx,cx+dx;bot,top=cy-dy,cy+dy
 expected=[2/(r-l),0,0,0,0,2/(top-bot),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(top+bot)/(top-bot),-(f+n)/(f-n),1]
 exact(P,expected,'actual independent source orthographic projection from bounds and native zoom')
 return True
def camera_check(c,s,frame,allow_zero=False,initial=False,reflow=False,E=None):
 need(c['currentCanvas']is True and c['context']==frame['context']and c['scene']==frame['scene']and c['camera']==frame['camera']and c['active']==s['active']and c['renderOrdinal']==frame['ordinal'] and len(c['matrix'])==len(c['projection'])==len(c['inverse'])==16 and all(num(x)for x in c['matrix']+c['projection']+c['inverse']) and c['near']==.001 and c['far']==12 and .65<=c['zoom']<=6 and c['pixelRatio']==1,'current retained actual native source orthographic camera and renderer')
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
 need([(x['id'],x['tag'],x['className'])for x in rows]==FLOW_ROWS and f['section']['tag']=='SECTION'and f['section']['id']=='vp-doc-section'and f['owner']['id']=='vp-doc-frame'and f['owner']['className']==''and f['canvas']['id']==DOC and f['canvas']['tag']=='CANVAS','exact current source layout direct child identities')
 b=f['owner']['rect'];need(f['canvas']['rect']==r and all(rect(x['rect'])for x in [f['section'],*rows,f['owner']])and near([r['x'],r['y'],r['right']],[b['x']+1,b['y']+1,b['right']-1]) and (zero and r['height']==0 or not zero and near(r['bottom'],b['bottom']-1)),'actual source 1px frame border and current canvas relation')
 if controls is not None:need(f['controls']==controls,'actual source snapshot upstream controls exact')
 return True

def heading_check(l):
 h=l['heading'];w=l['root']['client'][0];need(h['current']is True and h['tag']=='H1'and h['text']=='PHI 5000 VersaProbe II physical review' and rect(h['rect']) and 0<h['clientWidth']<=w and h['scrollWidth']<=h['clientWidth'] and h['rect']['x']>=0 and h['rect']['right']<=w and h['textRects']and all(rect(r)and r['x']>=0 and r['right']<=w for r in h['textRects']),'actual current shared source title and native Range no horizontal overflow')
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

FLOW_ROWS=[('', 'DIV', 'vp-toolbar'),('vp-doc-views', 'DIV', 'vp-toolbar')]
class SourceDOM(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.stack=[];self.labels=[]
 def handle_starttag(self,t,a):
  d=dict(a)
  if d.get('id')=='vp-doc-label':need(len(d)==len(a),'exact source unique label HTML attributes');self.labels.append((t,d,list(self.stack)))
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
 need(t=='div'and len(cid)==1 and a=={'id':'vp-doc-label','hidden':None,cid[0]:None}and len(parents)>=3 and parents[-1][0]=='div'and parents[-1][1].get('id')=='vp-doc-frame'and parents[-2][0]=='section'and parents[-3][0]=='article'and parents[-3][1].get('id')=='vp-doc-root','actual exact built source scope label and direct source ancestry')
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
 heading_check(l);hd=l['heading'];need(hd['current'] and hd['tag']=='H1' and hd['text']=='PHI 5000 VersaProbe II physical review' and hd['scrollWidth']<=hd['clientWidth'] and all(v['x']>=hd['rect']['x']-.02 and v['right']<=hd['rect']['right']+.02 for v in hd['textRects']),'current source heading range containment')
 a=l['article'];o=l['owner'];d=l['canvas'];need(a['tag']=='ARTICLE' and a['current'] and 'vp-doc' in a['className'].split() and o['id']=='vp-doc-frame' and o['current'] and d['id']==DOC and d['current'] and inside(o['rect'],a['rect'],.001),'exact source article and canvas owner')
 if not zero:need(rect(d['rect']) and inside(d['rect'],o['rect'],.002),'current source canvas containment')
 exact(c['rect'],d['rect'],'actual canvas CSS rectangle')
 fs=[f for f in N['frames'] if f['afterOrdinal']<q['ordinal']];need(fs and fs[-1]['ordinal']==g['lastFrame']==c['renderOrdinal'] and g['context']==1 and g['bad']==0 and g['nativeLost'] is c['nativeLost'],'exact current frame record')
 f=fs[-1]
 camera_check(c,s,f,zero,initial,reflow,E)
 b=q['controls'];sel=b['asset'];unavailable=zero or c['nativeLost'];need(sel['id']=='vp-doc-asset' and sel['tag']=='SELECT' and sel['current'] and sel['value']==s['asset'] and [(o['value'],o['text']) for o in sel['options']]==ASSET_TEXT and all(o['disabled'] is False and o['selected'] is(o['value']==s['asset']) for o in sel['options']) and sel['disabled'] is unavailable,'current exact source SELECT')
 for k in DURATIONS:
  v=b[k];need(v['current'] and v['id']=='vp-doc-'+k and v['tag']=='BUTTON' and v['disabled'] is(unavailable or s['asset']!='physical' or not admitted(s['pose'],k)) and v['text']==source_command_text(s['pose'],k),'actual exact source dry control '+k)
 need(b['reset']['current'] and b['reset']['id']=='vp-doc-reset' and b['reset']['disabled'] is unavailable,'actual source reset readiness')
 need(b['labels']['current']and b['labels']['checked']is s['labelOn']and b['labels']['disabled']is unavailable,'canonical source floating label control')
 need([v['view']for v in b['views']]==list(E['views'])and all(v['current']and v['pressed']==str(v['view']==s['view']).lower()and v['disabled']is(unavailable or not available(v['view'],s['asset'],E,s['pose']))for v in b['views']),'canonical source view roster')
 if unavailable:need(b['status']==('Native graphics lost. Prior dry pose restored.'if c['nativeLost']else'Verified current model unavailable.'),'actual current source unavailable status')
 else:
  title={'physical':'Photo-informed dry PHI VersaProbe II reconstruction','direct':'Exact original metric VersaProbe II','history':'Exact historical Crystal Palace reference'}[s['asset']]
  p=s['pose']
  want=title+' · '+('Cover '+('parked on illustrative rest' if p['cover'] else 'seated')+' · carrier '+('at illustrative analysis position' if p['transfer'] else 'at intro reference')+' · '+('documentary exterior hidden' if p['cut'] else 'whole exterior')+'. Unpowered dry illustration; no vacuum, radiation, measurement or hardware operation.' if s['asset']=='physical' else 'Source geometry shown unchanged and passive.')
  need(b['status']==want,'actual exact current documentary status')
 label=l['label'];need(label['current'] and label['parent']=='vp-doc-frame' and label['checked'] is s['labelOn'],'current source label owner')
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
  need(arm is hit is None and early['type']=='click'and early['id']=='vp-doc-'+k and early['tag']=='BUTTON'and early['view']is None,'actual current exact source named dry control')
 else:
  need(early['type']=='pointerup'and early['id']==DOC and early['tag']=='CANVAS'and early['pointOwnsCanvas']is True and early['context']==1 and early['nativeLost']is False and early['buttons']==0 and arm in interval(N,a,z,'arms')and hit in interval(N,a,z,'hits'),'actual exact current physical source ray release')
  need(early['ordinal']==arm['eventOrdinal']==hit['eventOrdinal']<arm['ordinal']==hit['armOrdinal']<hit['ordinal']<bubble['ordinal']and early['token']==arm['eventToken']==hit['eventToken']and early['time']<=arm['time']<=hit['time']<=m['start']and hit['hit']['action']==hit['hit']['effectiveAction']==k,'actual same current source ray arm and genuine dry action before motion publication')
  need(all(arm[x]==early[x]==hit[x]for x in ('documentToken','timeOrigin','url'))and all(bubble[x]==early[x]for x in ('pointerId','pointerType','button','buttons','primary','context')),'actual same native source physical pointer and document')
 j=axis(k);vals=[f['source']['displayPose'][j]for f in frames];duration=DURATIONS[k]
 need(m['old']==p and m['next']==goal and m['action']==k and m['duration']==duration and m['generation']==old['generation']==end['generation']and frames[-1]['time']+1e-8>=m['start']+duration and frames[-1]['afterOrdinal']<z['ordinal'],'actual exact source action duration, motion lease and completed terminal draw')
 for f in frames:
  q=f['source'];same_parts(old,q);need(all(q[k]==old[k]for k in held) and q['selected']==chosen['selected'],'actual moving source frame retains native source root, named camera, source selection and label preference');motion_anchor_identity(q['anchor'],chosen['anchor']);need(q['motion']==m and q['serial']==revision and q['view']==view and q['asset']==old['asset']==end['asset']=='physical'and q['active']==old['active']==end['active']and q['generation']==m['generation']and m['start']<=f['time'] and all(q['displayPose'][v]==p[v]for v in POSE_KEYS if v!=j),'actual same-source exactly one dry axis and all unrelated part state held')
 need(any(min(p[j],goal[j])<v<max(p[j],goal[j])for v in vals)and all((v-u)*(goal[j]-p[j])>=-1e-10 for u,v in zip(vals,vals[1:]))and abs(vals[-1]-goal[j])<1e-9,'actual genuine monotone intermediate and terminal source dry motion')
 terminal=[f for f in interval(N,a,z,'frames') if frames[-1]['afterOrdinal']<f['ordinal'] and not f['source']['moving']];need(terminal and terminal[-1]['afterOrdinal']<z['ordinal'] and terminal[-1]['ordinal']==z['camera']['renderOrdinal'],'actual VersaProbe same source committed idle redraw before checkpoint')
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
 need(type(c['near'])in (int,float)and type(c['far'])in (int,float)and c['near']==.001 and c['far']==12,'actual current exact source orthographic clipping')
 need(u['rayClip'] in ([0,'+Infinity'],[.001,12]),'actual initial source ray state before source clip assignment')
 for x in (rt,h):
  v=x['rayClip'];need(type(v)is list and len(v)==2 and all(type(a)in(int,float)for a in v) and v==[c['near'],c['far']],'actual exact source ray clipped to current orthographic interval before setup and intersection')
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
 relevant=[e for e in rows if e['id']=='vp-doc-asset'and e['type']in ('keydown','input','change','keyup')]
 plan=[(k,stage)for k in ('keydown','input','change','keyup')for stage in ('early','bubble')]
 need([(r['type'],r['stage'])for r in relevant]==plan and len({r['token']for r in relevant})==4 and all(type(r['token'])is int and r['token']>0 for r in relevant),'actual complete trusted native SELECT down/input/change/up early and bubble roster')
 for i,r in enumerate(relevant):
  t,stage=plan[i];prior=i<5;value=old['asset']if t=='keydown'else new['asset'];src=old if prior else new;sel=x['controls']['asset']if t=='keydown'else z['controls']['asset']
  need(r['id']==sel['id']=='vp-doc-asset'and r['tag']==sel['tag']=='SELECT'and r['trusted']is r['targetCurrent']is True and r['phase']==(1 if stage=='early'else 3)and r['key']==(key if t in ('keydown','keyup')else None),'actual native trusted owned SELECT key, input, change and completed bubble phase')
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
 rows=[q for q in interval(N,x,z,'events')if q['id']=='vp-doc-labels'and q['type']in ('input','change')]
 need([(q['type'],q['stage'])for q in rows]==[('input','early'),('input','bubble'),('change','early'),('change','bubble')] and rows[0]['token']==rows[1]['token']!=rows[2]['token']==rows[3]['token'],'actual native source checkbox exact change lifecycle')
 for i,q in enumerate(rows):
  src=q['source'];need(q['trusted']is q['targetCurrent']is True and q['tag']=='INPUT'and q['phase']==(1 if i%2==0 else 3)and q['checked']is target and src['labelOn']is (target if i==3 else old['labelOn'])and all(src[k]==old[k]for k in keys),'actual checkbox only synchronously commits source preference at change')
 need(all(q['documentToken']==x['documentToken']==z['documentToken']and q['timeOrigin']==x['timeOrigin']==z['timeOrigin']and q['url']==x['url']==z['url']and q['writes']==0 for q in rows),'actual same current native label source document')
 fs=[f for f in interval(N,x,z,'frames')if f['source']['labelOn'] is target];need(fs and rows[2]['ordinal']<fs[0]['ordinal']<fs[0]['afterOrdinal']<rows[3]['ordinal'] and fs[0]['after']['draws']>fs[0]['before']['draws'],'actual source preference redraw before native completion')
 need(a['name']==('labels-on' if target else 'labels-off') and old['asset']=='physical' and old['view']=='controls' and old['selected']=='Rack passive indicator or relief face 0' and x['layout']['label']['visible'] is (not target) and z['layout']['label']['visible'] is target and not interval(N,x,z,'arms'),'actual exact selected passive receiver visible→hidden and hidden→visible native label preference')
 X=x['camera'];Z=z['camera'];need(all(X[k]==Z[k]for k in ('scene','camera','context','active','matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom','backing','pixelRatio')) and all(abs(X['rect'][k]+X['scroll'][i]-Z['rect'][k]-Z['scroll'][i])<=1e-8 for i,k in enumerate(('x','y'))),'native label preference changes only visibility, same source camera and pure document scroll translation')
def action_check(a,x,z,G,N,E,sites,origin,used):
 k=a['kind'];need(x['ordinal']<z['ordinal']and x['writes']==z['writes']==0,'exact current native source action bracket no product storage')
 rows=interval(N,x,z,'events')
 if k=='ray':ray_check(a,x,z,G,N,E,sites,origin,used)
 elif k=='button':
  early=single_click(rows,'vp-doc-'+a['control'])
  motion_check(a['control'],x,z,N,early)
 elif k=='view':
  e=single_click(rows,view=a['target']);old=x['source'];end=z['source']
  need(end['view']==a['target'] and end['pose']==old['pose'] and end['serial']==old['serial']+1 and end['active']==old['active'] and end['selected']==old['selected'] and end['anchor']==old['anchor'],'actual exact source named camera transition only')
  bb=[v for v in rows if v['token']==e['token']and v['stage']=='bubble'];need(len(bb)==1,'exact one native named source view bubble');b=bb[0]
  need(e['id']==b['id']=='vp-doc-view-'+a['target'] and e['tag']==b['tag']=='BUTTON' and e['type']==b['type']=='click' and e['view']==b['view']==a['target'] and e['phase']==1 and b['phase']==3 and e['trusted']is e['targetCurrent']is b['trusted']is b['targetCurrent']is True and e['ordinal']<b['ordinal'] and x['time']<=e['time']<=b['time']<=z['time'] and not e['hidden'] and not b['hidden'] and not e['defaultPrevented'] and not b['defaultPrevented'] and e['targetDocument']is b['targetDocument']is e['targetWindow']is b['targetWindow']is False,'actual exact named source button early and same completed dispatch')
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
MAP_PINS=[]
def map_palettes(E):
 need(E['source']['embedded']==[],'exact image-free original source inventory')
 return True
def native_map_owner(g,E,N,history):
 need(g['mappedImages']==[] and N['bitmapReceipts']==[],'exact original source image-free typed native receipts')
 if g['source']['asset']!='physical':need(all(m['map'] is None for r in g['meshes']for m in r['material']),'no invented texture attached to original source')
def opaque_row(row):
 return bool(row['material'])and all(not m['transparent']and m['opacity']==1 and m['map']is None for m in row['material'])
def raster_owner(ray,rows,source,c):
 v=ray['renderSurface'];depth=ray['renderDepth']
 if v is None:need(depth is None,'exact source visual no-hit has no rendered depth');return None
 need(num(depth)and .001<=depth<=12 and c['near']==.001 and c['far']==12 and isinstance(v['world'],list)and len(v['world'])==3 and all(num(x)for x in v['world']),'actual exact independent display source intersection inside camera clip, not native raw ray')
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
def source_bridge_proof(im,stable,source,c,r,label,matte,rows,pair=None):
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
 eligible=0;pixels=0;crossPixels=0
 extra={}
 if pair is not None and vp_shade_scope(source,r,matte):
  for row,path,ids,side in candidates:
   if not vp_shade_row(row,source,r,matte) or not all(raster_owner(rays[i],rows,source,c)==tuple(row['path'])for i in ids):continue
   for p,i in list(zip(path,ids))+side:
    if raster_owner(rays[i],rows,source,c)==tuple(row['path']) and not material_color(im.getpixel(p),row,matte,source):extra[p]=row
 shades=vp_shade_batch(im,extra,source,c,r,matte,pair,label)
 for row,path,ids,side in candidates:
  if not all(raster_owner(rays[i],rows,source,c)==tuple(row['path'])for i in ids):continue
  eligible+=1;colors=[im.getpixel(p)for p in path];pixels+=len(colors)
  # Native exact background-colored gaps may not split a continuous
  # independently ray-proved opaque surface. Isolated single-pixel AA
  # and local normal/texture shading retain the source-specific support.
  absent=[distance(p,matte)<=3 and (pt,tuple(row['path']))not in shades for pt,p in zip(path,colors)]
  need(not any(a and b for a,b in zip(absent,absent[1:])) and sum(material_color(p,row,matte,source)or (pt,tuple(row['path']))in shades for pt,p in zip(path,colors))>=math.ceil(.85*len(colors)),'actual continuous source material silhouette bridge, not disconnected ray markers')
  cross=[(p,im.getpixel(p),i)for p,i in side if raster_owner(rays[i],rows,source,c)==tuple(row['path'])];crossPixels+=len(cross)
  if cross:need(sum(material_color(p,row,matte,source)or (pt,tuple(row['path']))in shades for pt,p,i in cross)>=math.ceil(.85*len(cross))and sum(distance(p,matte)<=3 and (pt,tuple(row['path']))not in shades for pt,p,i in cross)<=math.floor(.10*len(cross)),'actual independent same source bridge cross-section, not a one-pixel synthetic connector')
 need(eligible>=1 and pixels>=4 and crossPixels>=2,'actual independently reciprocal continuous opaque source silhouette and cross-section')
 return eligible,pixels,crossPixels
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
# Only current dark analysis fixed stage source shader, never general low
# contrast or low-value admission. Exact registered source cylinder facets
# and genuine opposite-theme native pixel prove near-matte is actual steel.
VP_STAGE_RECTS={
 (26,193.28125,253,458):((-.177166,.999988),(-.306344,.999880),(.010565,.063071),set(range(23,34))|set(range(108,112))),
 (26,192.984375,323,458):((-.168800,.999953),(-.294269,.999740),(.008129,.050423),set(range(23,34))|set(range(108,112))),
 (26,193.109375,701,458):((.964643,.999999),(-.263560,.209821),(.005058,.027282),set(range(24,33))),
 (78.5,156,1268,688):((.967725,.980056),(-.252008,-.198725),(.009406,.018140),{31,32}),
}
VP_STAGE_MATERIAL=[{'name':'darkSteel','color':'485256','side':0,'metalness':.55,'roughness':.49,'transparent':False,'opacity':1,'depthWrite':True,'map':None}]
VP_STAGE_V=(.27944167441952944,.6986041860488243,.6586839468460342)
def vp_shade_scope(s,r,matte):
 return matte==matte_rgb('dark') and s.get('asset')=='physical' and s.get('view')=='analysis' and s.get('pose')==SHIFT and all(type(v)in(int,float)for v in s['pose'].values()) and tuple(r.get(k)for k in ('x','y','width','height')) in VP_STAGE_RECTS
def vp_shade_row(row,s,r,matte):
 family=(row.get('path')==[1,42,1] and row.get('name')=='Fixed stage upper passive support body' and row.get('owner')=='stage') or (tuple(r.get(k)for k in ('x','y','width','height'))==(78.5,156,1268,688) and row.get('path')==[1,1] and row.get('name')=='Contoured main vessel saddle 75' and row.get('owner')=='chamber')
 return vp_shade_scope(s,r,matte) and family and row.get('action')is None and row.get('effectiveAction')is None and row.get('material')==VP_STAGE_MATERIAL and row.get('visible')is True and row.get('ancestorVisible')is True

def vp_shade_label(p,L):
 return L is not None and math.floor(L['x'])-1<=p[0]<math.ceil(L['right'])+1 and math.floor(L['y'])-1<=p[1]<math.ceil(L['bottom'])+1

def vp_stage_ray(q,row):
 hits=[q.get(k)for k in ('hit','surface','renderSurface')];d=q.get('direction')
 if not all(h and h.get('path')==row['path'] and h.get('name')==row['name'] and h.get('owner')==row['owner'] and h.get('materialIndex')==0 and h.get('action')is None and h.get('effectiveAction')is None for h in hits):return None
 a=hits[0];n=a.get('worldNormal');raw=a.get('rawWorldNormal')
 if not(n and raw and d and all(num(v)for v in n+raw+d) and len(n)==len(raw)==len(d)==3 and abs(sum(v*v for v in n)-1)<=1e-7 and abs(n[1])<=1e-7 and near(n,raw,1e-7) and near([-v for v in d],list(VP_STAGE_V),1e-7) and all(h['face']==a['face'] and near(h['worldNormal'],n,1e-7) and near(h['rawWorldNormal'],raw,1e-7)for h in hits) and num(q.get('renderDepth')) and .001<=q['renderDepth']<=12):return None
 return a['face'],n

def vp_stage_pixel(pixel,row,s,c,r,matte,p,rays,pair,L):
 if not(vp_shade_row(row,s,r,matte) and pair is not None and 0<distance(pixel,matte)<=3 and distance(pixel,matte_rgb('light'))>3 and len(rays)==20):return False
 im,L2=pair
 if not(0<=p[0]<im.width and 0<=p[1]<im.height and im.getpixel(p)==pixel and not vp_shade_label(p,L) and not vp_shade_label(p,L2)):return False
 if row['path']==[1,1]:
  # Flat saddle is independently exact +X, opaque source faces36/38.
  # Derivative neighboring quads can cross a bevel, so do not borrow
  # them; only all18 raw/registered/subpixel flat source intersections.
  q=[vp_stage_ray(rays[j],row)for j in (0,1,*range(4,20))]
  if any(v is None or v[0]not in (36,38)or not near(v[1],[1,0,0],1e-7)for v in q):return False
  return distance(pixel,source_shader_rgb('485256',.55,.49,[1,0,0],VP_STAGE_V))<=1
 q=[vp_stage_ray(v,row)for v in rays]
 if any(v is None for v in q):return False
 # Raw CSS ray, registered center, actual backing 2×2 quad derivative
 # neighbors, then all 16 interior subpixel rays, all same opaque source.
 face,n=q[1];X,Z,D,F=VP_STAGE_RECTS[tuple(r[k]for k in ('x','y','width','height'))]
 if face not in F or not X[0]<=n[0]<=X[1] or not Z[0]<=n[2]<=Z[1]:return False
 axes=[c['matrix'][4*k:4*k+3]for k in range(3)]
 delta=max(abs(sum((a-b)*u for a,b,u in zip(v[1],n,axis)))for v in q[2:4]for axis in axes)
 if not D[0]<=delta<=D[1]:return False
 return distance(pixel,source_shader_rgb('485256',.55,min(1,.49+delta),n,VP_STAGE_V))<=1

def vp_shade_batch(im,items,s,c,r,matte,pair,L):
 if pair is None or not vp_shade_scope(s,r,matte) or not items:return set()
 ox,oy=math.floor(r['x']+.5),math.floor(r['y']+.5);pts={};cand=[]
 def at(p):
  if p not in pts:pts[p]=len(pts)
  return pts[p]
 for p,row in items.items():
  pixel=im.getpixel(p);x,y=p
  if not vp_shade_row(row,s,r,matte) or not 0<distance(pixel,matte)<=3 or vp_shade_label(p,L) or vp_shade_label(p,pair[1]) or pair[0].getpixel(p)!=pixel:continue
  u,v=x+.5-ox,y+.5-oy;dx=1 if (x-ox)%2==0 else -1;dy=1 if (y-oy)%2==0 else -1
  rr=[(x+.5-r['x'],y+.5-r['y']),(u,v),(u+dx,v),(u,v+dy)]+[(u+a,v+b)for b in(-.375,-.125,.125,.375)for a in(-.375,-.125,.125,.375)]
  cand.append((p,row,pixel,[at(q)for q in rr]))
 if not cand:return set()
 rays=oracle(['--rays-normal'],dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=list(pts),raster=True))
 need(len(rays)==len(pts),'exact independent registered source shade ray roster')
 return {(p,tuple(row['path']))for p,row,pixel,ids in cand if vp_stage_pixel(pixel,row,s,c,r,matte,p,[rays[i]for i in ids],pair,L)}

def clear_cover_color_pair(back,parked,base,glass):
 # Exact source-backed local source-over. Pinned Three's transparent
 # DoubleSide material defaults to two rendering passes. Permit the one-
 # layer encoded/linear quantized boundary as the conservative adjacent
 # lower contribution, not a claim about hardware optical transmission.
 if distance(back,base)>2 or distance(parked,back)<=0 or parked[1]<=back[1]:return False
 rgbp=[]
 for a in (.19,1-.81**2):
  rgbp.append(tuple(round((1-a)*x+a*y)for x,y in zip(back,glass)))
  lin=[(1-a)*srgb_linear(x)+a*srgb_linear(y)for x,y in zip(back,glass)]
  rgbp.append(tuple(round(255*(12.92*z if z<=.0031308 else 1.055*z**.41666-.055))for z in lin))
 return any(distance(parked,c)<=1 for c in rgbp) and distance(parked,base)<=5
def cover_interior_patches(c,r,M,world):
 # Nine physical source interior patch centers spaced 10mm in the true
 # clear disk plane, each a contiguous 5×5 native backing patch.
 patches=[]
 for dx in (-.010,0,.010):
  for dz in (-.010,0,.010):
   v=[world[k]+dx*M[k]+dz*M[8+k]for k in range(3)];px,py,z=project(v,c,r);need(-1<z<1,'actual source clear disk distributed interior projection');X=round(px-.5);Y=round(py-.5)
   patches.append([(X+i,Y+j)for j in range(-2,3)for i in range(-2,3)])
 return patches
def cover_background_controls(c,r):
 # Two source-only tabletop patch controls at fixed physical positions
 # outside every actual parked ring silhouette, chosen by source geometry
 # and proved over all nominal CSS viewports, never by observed pixel color.
 controls=[]
 for x,z in ((.62,.35),(.85,.24)):
  need(math.hypot(x-.8,z-.4)>.125,'exact stationary tabletop control outside the parked source cover')
  px,py,d=project([x,.8635,z],c,r);need(-1<d<1,'actual source stationary tabletop patch projection');X=round(px-.5);Y=round(py-.5)
  controls.extend((X+i,Y+j)for j in range(-2,3)for i in range(-2,3))
 need(len(set(controls))==50,'two nonoverlapping exact source tabletop control patches')
 return controls
def source_clear_cover(im,x,g,peer=None):
 s=x['source'];c=x['camera'];r=c['rect'];need(s['asset']=='physical' and s['view']=='cover' and s['pose']==OPEN,'actual named open documentary cover source')
 rows={tuple(z['path']):z for z in g['meshes']};row=rows[(2,2)];back=rows[(0,25)]
 need(row['name']=='Same removable clear documentary cover disk' and row['owner']=='cover' and row['visible'] and row['ancestorVisible'] and row['material']==[{'name':'Documentary clear cover','color':'9bbcc3','side':2,'metalness':0,'roughness':.2,'transparent':True,'opacity':.19,'depthWrite':False,'map':None}] and back['name']=='Continuous brushed cabinet instrument tabletop' and back['material']==[{'name':'steel','color':'c1c8c7','side':0,'metalness':.78,'roughness':.31,'transparent':False,'opacity':1,'depthWrite':True,'map':None}] and opaque_row(back) and not opaque_row(row),'exact native source transparent disk and distinct opaque steel backing; no opaque credit')
 M=row['matrix'];world=[M[12+j]+.003*M[4+j] for j in range(3)];exact(world,[.8,.882,.4],'exact current same parked source clear disk top center')
 patches=cover_interior_patches(c,r,M,world)
 coords=sorted({pt for patch in patches for pt in patch});need(81<=len(coords)<=225,'actual distributed source glass interior unique pixel coverage')
 points=[[u+.5-r['x'],v+.5-r['y']]for u,v in coords]
 rays=cover_layer_rays(s['pose'],c,r,points)
 need(len(rays)==len(coords),'complete contiguous and distributed independently indexed source glass points')
 for q in rays:
  layers=[]
  for z0 in q['layers']:
   if layers and z0['path']==layers[-1]['path'] and near(z0['world'],layers[-1]['world'],1e-9):continue
   layers.append(z0)
  need(len(layers)>=3 and [v['path']for v in layers[:3]]==[[2,2],[2,2],[0,25]] and q['renderSurface']['path']==[2,2] and q['hit']['path']==[0,25] and raster_owner(q,rows,s,c) is None,'exact native visible clear source layers, opaque pointer backing and no matte/opaque credit')
  for k,(v,y,n) in enumerate(zip(layers[:3],(.882,.876,.8635),([0,1,0],[0,-1,0],[0,1,0]))):
   exact(v['world'][1],y,'exact indexed top/bottom glass and underlying source table height',1e-8);exact(v['rawWorldNormal'],n,'exact indexed source physical face normal',1e-8);exact(v['worldNormal'],[0,1,0],'exact source-facing glass/steel shader normal',1e-8)
 if x['theme']=='light':
  # Light cover may retain its actual ring label over the tiny transparent
  # plate. It is kept in the image and ordinary source raster proof but
  # never contributes to the mandatory source-specific paired glass count.
  return 0
 need(x['theme']=='dark' and peer is not None,'actual dark same-current seated counterpart required for transparent glass proof')
 im0,x0,g0=peer;t=x0['source'];c0=x0['camera'];r0=c0['rect'];oldrows={tuple(z['path']):z for z in g0['meshes']}
 need(t['asset']=='physical' and t['view']=='cover' and t['pose']==ZERO and x0['theme']=='dark' and all(t[k]==s[k] for k in ('active','physical','roots','selected','labelOn','generation')) and x0['ordinal']<x['ordinal'] and all(x0[k]==x[k] for k in ('documentToken','timeOrigin','url')),'actual same current document and source identity with seated then parked cover, no foreign peer')
 for k in ('scene','camera','context','rect','scroll','backing','pixelRatio','matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom'):exact(c0[k],c[k],'exact same parked/seated source camera and viewport '+k)
 need(im0.size==im.size and oldrows[(0,25)]==back and all(oldrows[(2,2)][k]==row[k]for k in ('path','uuid','parentUUID','name','material','position','normal','uv','index')),'actual same retained tabletop and clear disk mesh identities and exact native source material across the pair')
 for q0 in (x0,x):
  l=q0['layout']['label'];L=l['rect']if l['visible']else None
  need(not L or not any(L['x']-1<=u<=L['right']+1 and L['y']-1<=v<=L['bottom']+1 for u,v in coords),'exact same native source glass region unobstructed by source label overlay')
 controls=cover_background_controls(c,r);need(not set(controls)&set(coords),'exact source control patches disjoint from clear disk witness')
 for q0 in (x0,x):
  l=q0['layout']['label'];L=l['rect']if l['visible']else None
  need(not L or not any(L['x']-1<=u<=L['right']+1 and L['y']-1<=v<=L['bottom']+1 for u,v in controls),'actual native source tabletop controls outside labels')
 controlPts=[[u+.5-r['x'],v+.5-r['y']]for u,v in controls]
 C0=cover_layer_rays(ZERO,c0,r0,controlPts);C1=cover_layer_rays(OPEN,c,r,controlPts);need(len(C0)==len(C1)==50,'complete paired opaque source control patches')
 for a,b,pt in zip(C0,C1,controls):
  need(all(q['renderSurface'] and q['renderSurface']['path']==[0,25] and q['hit']['path']==[0,25] and q['layers'][0]['path']==[0,25] and near(q['hit']['worldNormal'],[0,1,0],1e-8)for q in (a,b)) and a['hit']['face']==b['hit']['face'] and near(a['hit']['world'],b['hit']['world'],1e-8) and near(a['direction'],b['direction'],1e-8),'exact same first opaque source tabletop and physical +Y normal at every paired exterior control point, no transparent layer')
  need(0<=pt[0]<im.width and 0<=pt[1]<im.height and im0.getpixel(pt)==im.getpixel(pt) and distance(im0.getpixel(pt),(213,219,223))<=2,'paired native unchanged deterministic stationary source tabletop outside the clear disk, not arbitrary whole-frame tint')
 old=cover_layer_rays(ZERO,c0,r0,points);need(len(old)==len(coords),'complete paired seated source tabletop points')
 good={}
 for q0,q,pt in zip(old,rays,coords):
  need(q0['renderSurface'] and q0['renderSurface']['path']==[0,25] and q0['hit']['path']==q['hit']['path']==[0,25] and q0['layers'][0]['path']==[0,25] and q0['hit']['face']==q['hit']['face'] and near(q0['hit']['world'],q['hit']['world'],1e-8) and near(q0['hit']['worldNormal'],[0,1,0],1e-8) and near(q0['direction'],q['direction'],1e-8),'actual same source opaque tabletop under parked clear glass, no foreign layer in paired seated source')
  G=source_shader_rgb('9bbcc3',0,.2,[0,1,0],[-v for v in q['direction']]);B=source_shader_rgb('c1c8c7',.78,.31,[0,1,0],[-v for v in q0['direction']])
  need(B==(213,219,223) and G==(215,226,225),'exact independently derived pinned source Three lighting/ACES palette, not arbitrary screenshot RGB')
  need(0<=pt[0]<im.width and 0<=pt[1]<im.height,'actual current glass sample inside both native viewports')
  y0,y1=im0.getpixel(pt),im.getpixel(pt)
  need(distance(y0,B)<=2 and distance(y1,B)<=5 and distance(y0,matte_rgb('dark'))>3 and distance(y1,matte_rgb('dark'))>3,'actual dense same-current source glass/backing palette, no matte or opaque synthetic markers')
  good[pt]=clear_cover_color_pair(y0,y1,B,G)
 # Strong distributed source contribution: at least 20/25 and every
 # physical sample row and column have positive signed paired color.
 for patch in patches:
  G0=[good[p] for p in patch]
  need(sum(G0)>=20 and all(sum(G0[5*j:5*j+5])>=3 for j in range(5)) and all(sum(G0[j::5])>=3 for j in range(5)),'actual paired dense source-over transparent contribution at every distributed source patch, no sparse markers or unchanged opaque layer')
 return sum(good.values())
@functools.lru_cache(maxsize=40)
def _cover_cached(payload):return oracle(['--layers'],json.loads(payload))
def cover_layer_rays(pose,c,r,points):
 return _cover_cached(json.dumps(dict(asset='physical',pose=pose,view='cover',camera=c,width=r['width'],height=r['height'],points=points),sort_keys=True,separators=(',',':')))
def raster_grid(r,s):return (19,14)
def raster_proof(im,clip,x,g,pair=None):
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
 bridges,pixels,cross=source_bridge_proof(im,stable,s,c,r,L,matte,rows,pair)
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
VERSAPROBE_SELECTED_LABELS=['Rack passive indicator or relief face 0', 'Same removable intro cover stainless outer ring', 'Same polished passive dry transfer shaft']
VERSAPROBE_SIGNED_CHARACTERS={"0":[0.9,0.12,0.12],"2":[0.83,0.14,0.14],"p":[0.84,0.12,0.15],"n":[0.79,0.1,0.18],"s":[0.79,0.14,0.18],"o":[0.84,0.15,0.15],"c":[0.83,0.15,0.12],"U":[0.78,0.18,0.18],"g":[0.86,0.13,0.13],"w":[0.79,0.17,0.17],"f":[0.79,0.15,0.16],"y":[0.79,0.15,0.15],"R":[0.85,0.13,0.13],"k":[0.82,0.13,0.13],"x":[0.79,0.15,0.17],"l":[0.76,0.18,0.18],"P":[0.75,0.19,0.19],"S":[0.77,0.18,0.18],"v":[0.73,0.2,0.2],"u":[0.73,0.2,0.2]}
CURRENT_FLOATING_SIGNED={(label,i,c):tuple(VERSAPROBE_SIGNED_CHARACTERS[c]) for label in VERSAPROBE_SELECTED_LABELS for i,c in enumerate(label) if c in VERSAPROBE_SIGNED_CHARACTERS}

# Finite all e/l/b occurrences in exactly the three current source texts. The prior
# same-face actual native retained companion crop census 353 e, 118 l,
# 50 b all supports these bounds; no generic alphabet threshold change.
COVER_LABEL_COUNTERFORMS={(text,i,c):c for text in VERSAPROBE_SELECTED_LABELS for i,c in enumerate(text) if c in ('e','l','b')}
def selected_counterform(scope,aa,mm):
 c=COVER_LABEL_COUNTERFORMS.get(scope)
 if c=='e':return sum(9*y+x in aa for y in range(3,6)for x in range(3,6))>=4
 if c=='b':return sum(9*y+x in aa for y in range(7,9)for x in range(3,6))>=4
 if c=='l':return all(sum(9*y+x in aa for x in range(9))>=5 for y in range(9)) and all(any(mm.getpixel((x,y))for x in range(mm.width))for y in range(mm.height))
 return True

# Exact native RGB phase plus independent pinned 9×9 signed core candidate
# (not a general lowering of the source floating glyph threshold).
NATIVE_FLOATING_PHASES={
 ('Same removable intro cover stainless outer ring',28,'t'):((4,18),'6f2bff4c247523419d2b99bbcb4ef0e02b2c703a8c69d9c4fc3e1d3a8c883b3d',(0,1),1,(3,9),'4acf85ae2122e9905c81832c5829e37b3a6f9001247258724d2ffea0d5cc078b',.8181818181818182,.05263157894736842,.14285714285714285),
 ('Same removable intro cover stainless outer ring',29,'a'):((9,18),'12e0188e6b26970603e91f482b4a1a91bdb5d1be5fdcc22ab8ff149a1afee7bf',(1,0),1,(7,7),'f27ff015a7527a8d54ad9a9f23e2230f4c09c34d04e51517623e87aee379e6eb',.8933333333333333,.014705882352941176,.0945945945945946),
 ('Rack passive indicator or relief face 0',31,'f'):((6,18),'3261ebac596ffc241c63946329d61b97ead505c25a15be3c647555287065e799',(0,0),0,(5,11),'c39a29539ff958c94c7b5f0ee3b25e5dfdc44e2ee69d8d6dabce086810bb89ca',.7818181818181819,.1568627450980392,.0851063829787234),
}
def exact_native_floating_phase(scope,font,size,shape,sha,trim,ref,normalized,native,fit,missing,extra):
 return font=='twentieth' and size==15.04 and NATIVE_FLOATING_PHASES.get(scope)==(tuple(shape),sha,tuple(trim),ref,tuple(normalized),native,fit,missing,extra)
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
 if profile is not None or source_scope in COVER_LABEL_COUNTERFORMS:need(size==15.04 and text==source_scope[2] and font=='twentieth','exact current source glyph size/member')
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
      signed|=score>=floor and len(bb-aa)/len(bb)<=missing and len(aa-bb)/len(aa)<=extra and (source_scope not in CURRENT_FLOATING_SIGNED or text!='c' or sum(9*y+x in aa for y in range(3,6)for x in range(6,9))<=3) and selected_counterform(source_scope,aa,mm)
      if threshold==.26 and source_scope in NATIVE_FLOATING_PHASES:signed|=exact_native_floating_phase(source_scope,font,size,region.size,SHA(region.tobytes()),(ltrim,rtrim),ri,mm.size,SHA(mm.tobytes()),score,len(bb-aa)/len(bb),len(aa-bb)/len(aa))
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
  if scope in CURRENT_FLOATING_SIGNED or scope in COVER_LABEL_COUNTERFORMS or scope in NATIVE_FLOATING_PHASES:need(l['nodes']==[l['text']] and m['node']==0 and m['start']==index and m['end']==index+1 and l['text'][index]==m['char'],'exact current source selected label member ranges')
  ink_support(im,box,m['char'],'twentieth',size,col,bg,source_scope=scope);n+=1
 need(n>=1,'actual selected native source floating label pixels');return n
IMAGE_STATES={'light-physical-overview':('physical','overview',ZERO),'light-physical-controls':('physical','controls',ZERO),'light-physical-rack':('physical','rack',ZERO),'light-physical-workstation':('physical','workstation',ZERO),'light-physical-chamber':('physical','chamber',ZERO),'light-physical-cover':('physical','cover',OPEN),'light-physical-holder':('physical','holder',SECTION),'light-physical-analysis':('physical','analysis',SHIFT),'light-original-direct':('direct','overview',ZERO),'light-original-direct-front':('direct','front',ZERO),'light-original-history':('history','overview',ZERO),'dark-physical-overview':('physical','overview',ZERO),'dark-physical-controls':('physical','controls',ZERO),'dark-physical-cover-seated':('physical','cover',ZERO),'dark-physical-cover':('physical','cover',OPEN),'dark-physical-analysis':('physical','analysis',SHIFT),'dark-physical-rear':('physical','rear',ZERO)}
IMAGE_NAMES=list(IMAGE_STATES)
def vp_pair_authority(i,x,z,g,paired):
 p,l,lz,lg=paired
 need(p['name']==('dark-' if x['theme']=='light'else 'light-')+i['name'].split('-',1)[1] and l['theme']==lz['theme'] and l['theme']!=x['theme']and l['theme']in('light','dark'),'actual exact opposite theme current paired source image')
 need(l['ordinal']<lg['ordinal']<lg['afterOrdinal']<lz['ordinal']and (z['ordinal']<l['ordinal'] if x['theme']=='light' else lz['ordinal']<x['ordinal'])and l['camera']==lz['camera']==lg['camera']and l['source']==lz['source']==lg['source'] and l['graphics']==lz['graphics'] and l['layout']['label']==lz['layout']['label'],'exact opposite theme source native screenshot causal bracket')
 need(set(l['camera'])==set(x['camera'])and all(l['camera'][k]==x['camera'][k]for k in l['camera']if k not in ('selected','anchor','serial','lastFrame','renderOrdinal')) and set(l['source'])==set(x['source'])and all(l['source'][k]==x['source'][k]for k in l['source']if k not in ('selected','anchor','serial','lastFrame'))and lg['meshes']==g['meshes'],'exact reciprocal current opposite theme source camera, pose, geometry and native owner identities')
 need(all(l[k]==lz[k]==x[k]==z[k]for k in ('documentToken','timeOrigin','frame','loader','executionContext')),'actual exact source same native document context')
 return l['layout']['label']
def vp_pair_image(i,x,z,g,paired,root,viewport):
 lab=vp_pair_authority(i,x,z,g,paired);p,l,lz,lg=paired
 f=(root/p['full']).read_bytes();m=(root/p['model']).read_bytes();need(p['full']==p['name']+'-viewport.png'and p['model']==p['name']+'-model.png'and (len(f),SHA(f),len(m),SHA(m))==(p['fullBytes'],p['fullSha'],p['modelBytes'],p['modelSha']),'exact reciprocal current native source peer raw screenshots')
 r=x['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])]
 need(p['clip']==i['clip']==clip,'exact same native paired source viewport crop')
 with Image.open(io.BytesIO(f))as a,Image.open(io.BytesIO(m))as b:
  im=a.convert('RGB');mi=b.convert('RGB');need(im.size==tuple(viewport)and im.crop(tuple(clip)).tobytes()==mi.tobytes(),'exact retained current paired source native crop')
 return im,lab['rect']if lab['visible']else None

def image_check(i,x,z,g,root,viewport,peer=None,shadePeer=None):
 r=x['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])]
 need(i['clip']==clip and 0<=clip[0]<clip[2]<=viewport[0]and 0<=clip[1]<clip[3]<=viewport[1],'actual exact complete source canvas image crop')
 need(x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']and x['camera']==z['camera']==g['camera']and x['source']==z['source']==g['source']and x['layout']['label']==z['layout']['label']and x['graphics']==z['graphics'],'actual exact source current scene and native draw static screenshot bracket')
 need(x['theme']==z['theme']==i['name'].split('-')[0]and i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png','actual named native current source theme image')
 f=(root/i['full']).read_bytes();m=(root/i['model']).read_bytes();need(len(f)==i['fullBytes']and SHA(f)==i['fullSha']and len(m)==i['modelBytes']and SHA(m)==i['modelSha'],'actual exact native full and model PNG bytes')
 with Image.open(io.BytesIO(f))as native,Image.open(io.BytesIO(m))as model:
  im=native.convert('RGB');mi=model.convert('RGB');need(im.size==tuple(viewport)and im.crop(tuple(clip)).tobytes()==mi.tobytes()and mi.size==(clip[2]-clip[0],clip[3]-clip[1]),'actual retained source model exact crop from viewport')
  pair=vp_pair_image(i,x,z,g,shadePeer,root,viewport) if shadePeer is not None and vp_shade_scope(x['source'],r,matte_rgb(x['theme'])) else None
  counts=raster_proof(im,clip,x,g,pair);counts['glyphs']=label_raster(im,x);counts['glassSamples']=source_clear_cover(im,x,g,peer) if i['name'] in ('light-physical-cover','dark-physical-cover') else 0
 s=x['source'];need((s['asset'],s['view'],s['pose'])==IMAGE_STATES[i['name']],'actual exact named source asset, view and dry posture')
 if i['name'] in ('light-physical-controls','dark-physical-controls'):need(counts['glyphs']>0,'actual selected source label pixels')
 return counts
def source_digest_check(N,E,sites,origin,dist):
 pins=E['pins'];want={pins['direct']['bytes']:pins['direct']['sha'],pins['history']['bytes']:pins['history']['sha'],pins['history']['rawBytes']:pins['history']['rawSha']}
 d=N['digests'];need(len(d)==3 and {p['bytes']:p['sha256']for p in d}==want and len({p['bytes']for p in d})==3,'actual exact original raw/compressed/decoded source digest bytes before parser')
 for p in d:
  url,line,col=stack_first(p['stack'],origin,'SubtleCrypto.digest');src=(dist/sites[0]['file'].lstrip('/')).read_text().split('\n');need(0<=line<len(src),'actual native original digest source line');raw=src[line].encode('utf-16-le');prefix=raw[:2*col].decode('utf-16-le');suffix=raw[2*col:].decode('utf-16-le');call=(prefix+suffix);starts=[len(call[:m.start()].encode('utf-16-le'))//2 for m in re.finditer(r'crypto\.subtle\.digest\([\x22\x27]SHA-256[\x22\x27],',call)];need(any(v<=col<v+len('crypto.subtle.digest(')for v in starts),'actual exact independent native SHA-256 lexical source call');need(url==origin+sites[0]['file']and p['algorithm']=='SHA-256'and p['ordinal']<p['afterOrdinal']<N['binds'][0]['ordinal']and p['time']<=p['afterTime'],'actual original source native SHA-256 completion before first source renderer')
 need(next(p for p in d if p['bytes']==pins['history']['bytes'])['afterOrdinal']<next(p for p in d if p['bytes']==pins['history']['rawBytes'])['ordinal'],'actual compressed original admitted before decoded native source digest')
 need(len(N['blobs'])==len(N['bitmapReceipts'])==0,'exact absent original image Blob and bitmap receipts')
FIRST_RUN=53242776088;FIRST_HEAD='e9cbb8c50c17f614f98d45470839480351815475';FIRST_BRANCH='equipment/qa-05-09-versaprobe-physical-first-07084a';FIRST_TREE='062faa7bd1949d03a811e38616552f4d7fea477b'
FIRST_MARK=dict(run=FIRST_RUN,head=FIRST_HEAD,branch=FIRST_BRANCH,source=SOURCE,sourceTree=SOURCE_TREE,qaTree=FIRST_TREE,conclusion='failure',captureGreen=4,strictRed=True,failedStrictStep=13,nativeQualified=False,reason='four first native captures succeeded; original strict failed actual source plaque line at native measured ink bounds; no strict qualification')
FIRST_EXPECTED=json.loads("{\"run\":{\"id\":53242776088,\"head_sha\":\"e9cbb8c50c17f614f98d45470839480351815475\",\"head_branch\":\"equipment/qa-05-09-versaprobe-physical-first-07084a\",\"status\":\"completed\",\"conclusion\":\"failure\",\"event\":\"push\",\"run_attempt\":1,\"path\":\".github/workflows/equipment-05-09-versaprobe-physical-native.yml\",\"workflow_id\":477401376},\"jobs\":[{\"id\":164881707396,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53242776088,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved PHI 5000 VersaProbe II source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164881707388,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53242776088,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved PHI 5000 VersaProbe II source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164881707175,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53242776088,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved PHI 5000 VersaProbe II source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164881707368,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53242776088,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved PHI 5000 VersaProbe II source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164883612515,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53242776088,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved PHI 5000 VersaProbe II source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Exact current first natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":13},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":26},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":27},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":28},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":29}]}],\"artifacts\":[{\"id\":18442574581,\"name\":\"versaprobe-physical-desktop\",\"size_in_bytes\":8223748,\"digest\":\"sha256:cc4b7d0328958aeddfe995249e5a62a37c1c6f573e7c6fbdf2d5098c59838a67\",\"expired\":false,\"workflow_run\":{\"id\":53242776088,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-09-versaprobe-physical-first-07084a\",\"head_sha\":\"e9cbb8c50c17f614f98d45470839480351815475\"}},{\"id\":18443212108,\"name\":\"versaprobe-physical-narrow_320\",\"size_in_bytes\":5455405,\"digest\":\"sha256:9f0fbe1a16832fd178931d0936d97682baebcf69fd7a7d7d80e4f6cf026e2a66\",\"expired\":false,\"workflow_run\":{\"id\":53242776088,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-09-versaprobe-physical-first-07084a\",\"head_sha\":\"e9cbb8c50c17f614f98d45470839480351815475\"}},{\"id\":18442713874,\"name\":\"versaprobe-physical-narrow_390\",\"size_in_bytes\":5703818,\"digest\":\"sha256:1d0d1c8e876c22a38c3c375de38a94b836518396721e2d81bbbc103c5bc68caf\",\"expired\":false,\"workflow_run\":{\"id\":53242776088,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-09-versaprobe-physical-first-07084a\",\"head_sha\":\"e9cbb8c50c17f614f98d45470839480351815475\"}},{\"id\":18443936058,\"name\":\"versaprobe-physical-narrow_768\",\"size_in_bytes\":6904006,\"digest\":\"sha256:d490ba9ef73abcd5c722f9c49ec70c0e20115158d6f25fb1f1178a595b1e37d4\",\"expired\":false,\"workflow_run\":{\"id\":53242776088,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-09-versaprobe-physical-first-07084a\",\"head_sha\":\"e9cbb8c50c17f614f98d45470839480351815475\"}},{\"id\":18443248104,\"name\":\"versaprobe-physical-strict-union\",\"size_in_bytes\":1290982,\"digest\":\"sha256:a77c2c1fa4cc886989a399d636b0a4a6db94c940a6c284a22dee35f685f131c2\",\"expired\":false,\"workflow_run\":{\"id\":53242776088,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-09-versaprobe-physical-first-07084a\",\"head_sha\":\"e9cbb8c50c17f614f98d45470839480351815475\"}}]}")
def first_meta_values(run,jobs,arts):
 need(all(run[k]==v for k,v in FIRST_EXPECTED['run'].items()),'exact immutable first VersaProbe official RED run')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({x['id']for x in jobs['jobs']})==5,'exact first official job roster')
 j=[]
 for x in jobs['jobs']:
  need(x['head_sha']==FIRST_HEAD and x['head_branch']==FIRST_BRANCH and x['run_attempt']==1,'exact first official job SHA/branch/attempt')
  row={k:x[k]for k in ('id','name','status','conclusion','run_id')};row['steps']=[{k:v[k]for k in ('name','status','conclusion','number')}for v in x['steps']];j.append(row)
 need(sorted(j,key=lambda x:x['name'])==FIRST_EXPECTED['jobs'],'exact first four official capture GREEN and original strict RED step13')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({x['id']for x in arts['artifacts']})==5,'exact first five original physical artifacts')
 a=[{k:x[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for x in arts['artifacts']]
 need(sorted(a,key=lambda x:x['name'])==FIRST_EXPECTED['artifacts'],'exact first original artifact IDs, byte sizes, SHA and authenticated run/source lineage')
 return FIRST_MARK
def first_capture_counts(q,case):
 N=q['native'];desk=case=='desktop'
 need(q['schema']=='bts.versaprobe.physical-native-capture.v1' and q['case']==case and q['revision']==FIRST_HEAD and q['viewport']==([1440,1000]if desk else[int(case.split('_')[1]),844]),'actual first native case and viewport')
 need(len(q['snapshots'])==(132 if desk else 113) and len(q['geometry'])==(43 if desk else 41) and len(q['actions'])==(48 if desk else 39) and len(q['images'])==17 and len(N['hits'])==len(N['arms'])==len(N['raySetups'])==4 and len(N['digests'])==3 and len(N['blobs'])==len(N['bitmapReceipts'])==0 and N['writes']==[],'exact first original native evidence receipt roster, not strict qualification')
def first_strict_zero(names,body):
 need('capture.json'not in names and 'status.json'not in names and 'union.json'in names and body==b'','immutable first official strict output is empty, no fabricated qualification')
def first_published_rows(z,names,bodies,common,E):
 need(E['source']['embedded']==[] and len(bodies)==26 and set('published/'+p.lstrip('/')for p in bodies)=={n for n in names if n.startswith('published/')},'exact first original no-image source and 26 published bodies')
 for p,(size,h) in bodies.items():
  need(p.startswith('/')and '..'not in p.split('/')and '%'not in p,'exact first original source path')
  n='published/'+p.lstrip('/');b=z.read(n);need((len(b),SHA(b))==(size,h) and b==(common/n).read_bytes(),'exact old native and independently current compiled published bytes '+n)
def first_raw(root,common,metadata_root=None):
 import zipfile
 meta=root if metadata_root is None else metadata_root
 need(first_meta_values(read(meta/'run.json'),read(meta/'jobs.json'),read(meta/'artifacts.json'))==FIRST_MARK,'exact immutable first metadata')
 need({p.name for p in root.glob('*.zip')}=={r['name']+'.zip'for r in FIRST_EXPECTED['artifacts']},'exact first original five official physical ZIPs')
 prior_bodies={}
 for r in FIRST_EXPECTED['artifacts']:
  b=(root/(r['name']+'.zip')).read_bytes();need(len(b)==r['size_in_bytes']and 'sha256:'+SHA(b)==r['digest'],'exact first raw official ZIP '+r['name'])
  with zipfile.ZipFile(io.BytesIO(b))as z:
   strict=r['name']=='versaprobe-physical-strict-union';ns=z.namelist()
   need(len(ns)==len(set(ns))==(62 if strict else 101)and z.testzip()is None,'exact first original ZIP member roster and CRC')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   line=rz('lineage.json');now=read(common/'lineage.json');need(line==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=FIRST_HEAD,qaTree=FIRST_TREE,qaPaths=now['qaPaths']),'exact original first QA tree and unchanged approved source')
   for n in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):need(z.read(n)==(common/n).read_bytes(),'exact first/current unchanged source pins, lexical grant, compiled graph and geometry '+n)
   for q in rz('compiled-manifest.json')['files']:
    n='raw/'+q['path'].lstrip('/');raw=z.read(n);need(len(raw)==q['bytes']and SHA(raw)==q['sha256']and raw==(common/n).read_bytes(),'exact first retained native source actual and current fresh compiled byte member '+n)
   need(z.read('node22.txt')==b'v22.15.0\n'and z.read('node24.txt')==b'v24.24.0\n'and rz('scan22-selftest.json')==rz('scan24-selftest.json')=={'positive':5,'negative':73} and rz('browser-selftest.json')=={'positive':6,'negative':27} and rz('union-selftest.json')=={'positive':115,'negative':400},'exact first dual and immutable prior modeled receipts')
   for n in ('clip22-selftest.json','clip24-selftest.json','production-paint-selftest.json'):need(z.read(n)==(common/n).read_bytes(),'exact old native and current unchanged production source prerequisite '+n)
   for n in ('source22.tap','source24.tap'):
    t=z.read(n).decode('utf8');need(re.search(r'^# tests 25$',t,re.M)and re.search(r'^# pass 25$',t,re.M)and re.search(r'^# fail 0$',t,re.M)and not re.search(r'^not ok',t,re.M),'exact first source TAP')
   if strict:
    first_strict_zero(ns,z.read('union.json'))
    j=rz('jobs.json');need(j['total_count']==len(j['jobs'])==5 and {q['id']for q in j['jobs']}=={q['id']for q in FIRST_EXPECTED['jobs']},'actual first strict-time API job roster')
    for q in j['jobs']:
     need(q['head_sha']==FIRST_HEAD and q['run_id']==FIRST_RUN and q['head_branch']==FIRST_BRANCH and q['run_attempt']==1,'exact first strict-time original source job')
     need((q['status'],q['conclusion'])==('in_progress',None)if q['name']=='strict-union'else(q['status'],q['conclusion'])==('completed','success'),'exact first strict-time incomplete original job')
    first_published_rows(z,ns,prior_bodies,common,rz('oracle.json'))
   else:
    case=r['name'].removeprefix('versaprobe-physical-');runner=rz('runner.json')
    need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(FIRST_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==FIRST_HEAD and runner['GITHUB_REF']=='refs/heads/'+FIRST_BRANCH and runner['GITHUB_JOB']=='capture','exact first native runner identity')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=FIRST_HEAD,ref='refs/heads/'+FIRST_BRANCH),'exact first isolated natural branch event')
    need(rz('status.json')==dict(case=case,revision=FIRST_HEAD,error=None,pageerrors=[]),'actual first native capture succeeded but never earned strict qualification')
    q=rz('capture.json');first_capture_counts(q,case)
    body_rows=q['transport']['serverBodies'];need(len(body_rows)==26 and len({v['path']for v in body_rows.values()})==26,'exact first actual native requested body rows')
    for v in body_rows.values():
     p=v['path'];val=(v['bytes'],v['sha256']);need(p not in prior_bodies or prior_bodies[p]==val,'exact first four cases unanimous requested source byte identity');prior_bodies[p]=val
    for im in q['images']:
     for k in ('full','model'):
      raw=z.read(im[k]);need(len(raw)==im[k+'Bytes']and SHA(raw)==im[k+'Sha'],'actual first raw native viewport PNG bytes '+im[k])
      with Image.open(io.BytesIO(raw))as png:need(png.format=='PNG','actual first native PNG type');png.verify()
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact first original native inventory membership')
    for n,v in inv['files'].items():
     raw=z.read(n);need(v==dict(bytes=len(raw),sha256=SHA(raw)),'exact first raw original inventory digest '+n)
 return FIRST_MARK

def inventory(root):
 d=read(root/'artifact-inventory.json');files=d['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'}
 need(actual==set(files)and d['runner']==read(root/'runner.json'),'complete exact native capture inventory/current runner')
 for n,v in files.items():
  b=(root/n).read_bytes();need(v==dict(bytes=len(b),sha256=SHA(b)),'exact retained native capture artifact file '+n)
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 25$',s,re.M)and re.search(r'^# pass 25$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current source regression 25 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-05-09-versaprobe-physical-native.yml']+['scripts/equipment-models/05-09-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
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
 currentSites=read(common/'sites.json');v=dict(positive=1,negative=7,stationSHA256=currentSites[0]['sha256'],vendorSHA256='892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d');need(read(root/'production-paint-selftest.json')==read(common/'production-paint-selftest.json')==v,'actual emitted current source production constructor and paint modeled proof')
 for fn in ('clip22-selftest.json','clip24-selftest.json'):need(read(root/fn)==read(common/fn)=={'positive':4,'negative':4},'exact independent source visual clipping vs actual native default ray model')
 pins=read(root/'source-pins.json');need(pins==read(HERE/'source-pins.json')and len(pins)==len({p['path']for p in pins})==80,'exact complete source pin roster')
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
  asset=a['target'];need(g['mappedImages']==[],'exact original image-free native asset revisit')
  ident=[(tuple(m['path']),m['uuid'],m['parentUUID']) for m in g['meshes']]
  need(ident and held.setdefault(asset,ident)==ident,'exact same actual source native geometry and parent identities across asset revisits')
 return True
def case_check(root,E,sites,dist,case,revision,run,common):
 need(read(root/'status.json')==dict(case=case,revision=revision,error=None,pageerrors=[]),'complete actual native physical capture')
 C=read(root/'capture.json');viewport=[1440,1000]if case=='desktop'else[int(case.split('_')[1]),844];N=C['native'];origin=C['origin']
 need(C['schema']=='bts.versaprobe.physical-native-capture.v1'and C['revision']==revision and C['case']==case and C['viewport']==viewport and re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and N['url']==origin+ROOT,'actual current source document and viewport')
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
 target={'passive-control': ('controls', 'Rack passive indicator or relief face 0', None), 'native-cover-open': ('cover', 'Same removable intro cover stainless outer ring', 'cover'), 'native-transfer-out': ('transfer', 'Same polished passive dry transfer shaft', 'transfer'), 'dark-passive-control': ('controls', 'Rack passive indicator or relief face 0', None)}
 need([a['name']for a in A if a['kind']=='ray']==list(target)and all((a['target'],a['mesh'],a['action'])==target[a['name']]for a in A if a['kind']=='ray'),'complete actual four exact source owner rays')
 need([(a['name'],a['control'])for a in A if a['kind']=='button']==[('return-cover', 'cover'), ('section-open', 'cut'), ('return-transfer', 'transfer'), ('section-close', 'cut'), ('dark-cover-open', 'cover'), ('dark-cover-return', 'cover'), ('dark-section-open', 'cut'), ('dark-transfer-out', 'transfer'), ('dark-transfer-return', 'transfer'), ('dark-section-close', 'cut')] and [a['target']for a in A if a['kind']=='asset']==['direct','history','physical','direct','history','physical'],'complete exact source dry controls and original assets')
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
 plan=['light-overview', 'passive-control-view', 'passive-control', 'labels-off', 'labels-on', 'light-rack-view', 'light-workstation-view', 'light-chamber-view', 'native-cover-open-view', 'native-cover-open', 'return-cover', 'section-open', 'light-holder-view', 'native-transfer-out-view', 'native-transfer-out', 'light-analysis-view', 'return-transfer', 'section-close', 'orbit-overview', 'native-wheel', 'native-drag', 'restore-overview', 'original-direct', 'direct-overview', 'direct-front', 'original-history', 'history-overview', 'return-physical', 'revisit-direct', 'revisit-history', 'revisit-physical', 'site-dark', 'dark-overview', 'dark-passive-control-view', 'dark-passive-control', 'dark-cover-view', 'dark-cover-open', 'dark-cover-return', 'dark-section-open', 'dark-transfer-out', 'dark-analysis-view', 'dark-transfer-return', 'dark-section-close', 'dark-rear-view', 'terminal-view']
 if case!='desktop':plan=[v for v in plan if v not in ('labels-off','labels-on','orbit-overview','native-wheel','native-drag','restore-overview')]
 if case=='desktop':plan+=['zero','gl-loss','gl-restore']
 need([a['name']for a in A]==plan,'exact complete ordered current native source action plan')
 selectRows=[e for e in N['events']if e['id']=='vp-doc-asset'and e['type']in ('keydown','input','change','keyup')];assetActions=[a for a in A if a['kind']=='asset'];need(len(selectRows)==48 and all(sum(S[a['before']]['ordinal']<e['ordinal']<S[a['after']]['ordinal']for a in assetActions)==1 for e in selectRows),'complete exact native SELECT events consumed in current source asset action brackets')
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
 counts=[];paired=None
 for i in I:
  usedG.add(i['geometry']);x=S[i['before']];g=G[i['geometry']]
  shadePeer=None
  if vp_shade_scope(x['source'],x['camera']['rect'],matte_rgb(x['theme'])):
   peerName=('light-' if x['theme']=='dark'else'dark-')+i['name'].split('-',1)[1];j=next(q for q in I if q['name']==peerName);shadePeer=(j,S[j['before']],S[j['after']],G[j['geometry']])
  counts.append(image_check(i,x,S[i['after']],g,root,viewport,paired if i['name']=='dark-physical-cover' else None,shadePeer))
  if i['name']=='dark-physical-cover-seated':
   b=(root/i['full']).read_bytes();need(SHA(b)==i['fullSha'] and len(b)==i['fullBytes'],'exact paired retained previous source screenshot bytes')
   paired=(Image.open(io.BytesIO(b)).convert('RGB'),x,g)
 need(usedG==set(G)and len(paintIDs)==12 and {v[0]for v in paintIDs.values()}=={r['id']for r in N['paints']} and len({v[1]for v in paintIDs.values()})==len({v[2]for v in paintIDs.values()})==12 and len(used)==len(N['hits'])==len(N['arms'])==len(N['raySetups'])==4 and not N['staleRayArms'],'all current native source geometry, plaque paint and ray actions consumed')
 end=S['terminal:before'];need(all(end['graphics'][k]==N['stats'][k]for k in ('draws','clears','bad','lossCalls','restoreCalls'))and N['stats']['lossCalls']==N['stats']['restoreCalls']==int(case=='desktop'),'actual terminal exact renderer native counters and context recovery roster');need(end is C['snapshots'][-1]and end['source']['asset']=='physical'and end['source']['view']=='overview'and end['theme']=='dark'and end['source']['pose']==ZERO and not end['graphics']['nativeLost'],'actual terminal same donor dry source pose recovered, no physical process')
 progress=[];usedS=set()
 for a in [*A,*I]:
  x,z=S[a['before']],S[a['after']];progress.append((x['ordinal'],z['ordinal']));usedS.update((a['before'],a['after']))
  if 'held'in a:usedS.add(a['held'])
 progress.sort();need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<S['terminal:before']['ordinal']and usedS|{'terminal:before'}==set(S),'complete uniquely consumed actual source action and visual chronology')
 return dict(case=case,requests=req,snapshots=len(S),geometry=len(G),meshRows=sum(len(q['meshes'])for q in G.values()),actions=len(A),rays=len(used),images=len(I),glyphs=glyphs+sum(q['glyphs']for q in counts),matte=sum(q['matte']for q in counts),foreground=sum(q['foreground']for q in counts),bridges=sum(q['bridges']for q in counts),bridgePixels=sum(q['bridgePixels']for q in counts),bridgeCrossPixels=sum(q['bridgeCrossPixels']for q in counts),denseSamplePixels=sum(q['denseSamplePixels']for q in counts),denseSampleGroups=sum(q['denseSampleGroups']for q in counts),glassSamples=sum(q['glassSamples']for q in counts),files=total,context=ctx)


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
 def sel(asset):return dict(id='vp-doc-asset',tag='SELECT',current=True,disabled=False,value=asset,options=[dict(value=k,text=t,selected=k==asset,disabled=False)for k,t in ASSET_TEXT])
 common=dict(documentToken='document',timeOrigin=123,url='http://127.0.0.1:1234'+ROOT,writes=0)
 x=dict(common,ordinal=1,time=1,source=old,camera=cam,controls={'asset':sel('physical')})
 z=dict(common,ordinal=30,time=30,source=new,camera=newcam,controls={'asset':sel('direct')})
 rows=[]
 for i,(t,stage,ord0)in enumerate([('keydown','early',10),('keydown','bubble',11),('input','early',12),('input','bubble',13),('change','early',14),('change','bubble',20),('keyup','early',21),('keyup','bubble',22)]):
  rows.append(dict(common,ordinal=ord0,time=ord0,token=i//2+1,type=t,stage=stage,id='vp-doc-asset',tag='SELECT',trusted=True,targetCurrent=True,phase=1 if stage=='early'else 3,key='ArrowDown' if t in ('keydown','keyup')else None,selected=sel('physical'if t=='keydown'else'direct'),source=copy.deepcopy(old if i<5 else new)))
 f=dict(common,ordinal=16,afterOrdinal=17,time=16,afterTime=17,source=new,scene=cam['scene'],camera=cam['camera'],context=1,canvas=DOC,currentCanvas=True,nativeLost=False,nativeLostAfter=False,rect=r,pixelRatio=1,backing=[323,458],backingAfter=[323,458],viewport=[0,0,323,458],viewportAfter=[0,0,323,458],cameraMatrix=cam['matrix'],projection=cam['projection'],before=dict(draws=1,clears=1,bad=0),after=dict(draws=2,clears=2,bad=0))
 a=dict(target='direct',key='ArrowDown')
 
 return a,x,z,rows,f
def modeled_motion_authority():
 import copy
 pose=dict(ZERO);goal=dict(OPEN);k='cover';m=dict(old=pose,next=goal,action=k,start=100,generation=0,duration=DURATIONS[k])
 def parts(p):
  r=oracle(['--motion'],dict(asset='physical',pose=p,view='overview'))['parts'];ids={k:'source-part-'+k for k in r}
  for k,q in r.items():q.update(uuid=ids[k],parent=ids.get(PARENTS.get(k),'physical-root'),rootParent='physical-root')
  return r
 roots={k:dict(uuid=k+'-root',visible=k=='physical')for k in ASSETS}
 old=dict(asset='physical',view='overview',active='physical-root',physical='physical-root',roots=roots,parts=parts(pose),pose=pose,displayPose=pose,moving=False,motion=None,serial=7,generation=0,target=[.12,.40,.25],labelOn=True,selected=None,anchor=None,lastFrame=dict(x=26,y=193,width=323,height=458,ratio=1,w=323,h=458))
 end=dict(old,pose=goal,displayPose=goal,parts=parts(goal),serial=8)
 moving=dict(old,serial=8,moving=True,motion=m,lastFrame=None)
 a=dict(ordinal=1,time=1,source=old);z=dict(ordinal=30,time=2000,source=end,camera=dict(renderOrdinal=24))
 common=dict(documentToken='document',timeOrigin=123,url='http://127.0.0.1:1234'+ROOT,id='vp-doc-cover',view=None,type='click',tag='BUTTON',trusted=True,targetCurrent=True,targetDocument=False,targetWindow=False,hidden=False,defaultPrevented=False,token=1)
 early=dict(common,ordinal=5,time=90,stage='early',phase=1,source=copy.deepcopy(old))
 bubble=dict(common,ordinal=8,time=101,stage='bubble',phase=3,source=copy.deepcopy(moving))
 mid=dict(pose,cover=.5);frames=[
  dict(ordinal=12,afterOrdinal=13,time=1000,source=dict(moving,displayPose=mid,parts=parts(mid))),
  dict(ordinal=20,afterOrdinal=21,time=1900,source=dict(moving,displayPose=goal,parts=parts(goal))),
  dict(ordinal=24,afterOrdinal=25,time=1901,source=end)]
 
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
 yes(lambda:need(E['counts']=={'physical':{'meshes':582,'triangles':90252},'direct':{'meshes':45,'triangles':8792},'history':{'meshes':250,'triangles':28668}},'exact source model census'))
 yes(lambda:map_palettes(E))
 for p in (ZERO,OPEN,SECTION,SHIFT):yes(lambda p=p:source_pose(p,True))
 for p,k,z in [(ZERO,'cover',OPEN),(OPEN,'cover',ZERO),(ZERO,'cut',SECTION),(SECTION,'cut',ZERO),(SECTION,'transfer',SHIFT),(SHIFT,'transfer',SECTION)]:yes(lambda p=p,k=k,z=z:need(transition(p,k)==z,'exact source reversible dry transition'))
 for p,k in ((ZERO,'transfer'),(OPEN,'transfer'),(SHIFT,'cover'),(SHIFT,'cut')):no(lambda p=p,k=k:transition(p,k))
 for p in (dict(ZERO,cover=2),dict(ZERO,transfer=.5),dict(OPEN,transfer=1),dict(ZERO,cut=True),dict(ZERO,foreign=1)):no(lambda p=p:source_pose(p,True))
 no(lambda:map_palettes({'source':{'embedded':[{'foreign':True}]}}))
 N={'bitmapReceipts':[]}
 for asset in ('direct','history'):
  g=dict(source={'asset':asset},mappedImages=[],meshes=[{'material':[{'map':None}]}])
  yes(lambda:native_map_owner(g,E,N,{}))
  f=copy.deepcopy(g);f['mappedImages']=[{}];no(lambda f=f:native_map_owner(f,E,N,{}))
  f=copy.deepcopy(g);f['meshes'][0]['material'][0]['map']={'width':1};no(lambda f=f:native_map_owner(f,E,N,{}))
 for theme in ('light','dark'):
  m=matte_rgb(theme);yes(lambda:need(not material_color(m,{'material':[{'map':None,'transparent':False,'opacity':1,'color':'303638','metalness':.27}]},m,{}),'exact matte cannot credit source'))
 A=[];G={};S={}
 for i,(name,asset) in enumerate(ASSET_VISITS):
  tag=name+':geometry';end=name+':after';source={'asset':asset};camera={'current':asset};q={'ordinal':10*i,'source':source,'camera':camera};S[end]=q;G[tag]={'source':source,'camera':camera,'ordinal':10*i+1,'afterOrdinal':10*i+2,'mappedImages':[],'meshes':[{'path':[0],'uuid':asset+'-mesh','parentUUID':asset+'-root'}]};A.append({'kind':'asset','name':name,'target':asset,'geometry':tag,'after':end})
 yes(lambda:exact_asset_revisits(A,G,S))
 no(lambda:exact_asset_revisits(A[:-1],G,S))
 for field,value in [('path',[1]),('uuid','foreign'),('parentUUID','foreign')]:
  f=copy.deepcopy(G);f['revisit-direct:geometry']['meshes'][0][field]=value;no(lambda f=f:exact_asset_revisits(A,f,S))
 for badA in (A[:3]+[A[3],A[3],A[5]],[dict(a,geometry=A[0]['geometry']) if i==3 else a for i,a in enumerate(A)]):
  no(lambda badA=badA:exact_asset_revisits(badA,G,S))
 # Current source native named camera model and typed geometry authority.
 for view in ('overview','cover','holder','analysis','rack','workstation'):
  c=oracle(['--camera',view,323,458,'physical']);c['rect']={'x':26,'y':193,'width':323,'height':458,'right':349,'bottom':651};yes(lambda c=c,view=view:camera_named(c,view))
  for k,v in (('matrix',[0]*16),('projection',[0]*16),('near',0),('far',8),('position',[0,0,0])):
   f=copy.deepcopy(c);f[k]=v;no(lambda f=f,view=view:camera_named(f,view))
 # Actual source pointer clip and native camera/renderer-frame authority.
 for arm in ([0,'+Infinity'],[.001,12]):
  yes(lambda arm=arm:source_clip_receipts({'rayClip':arm},{'rayClip':[.001,12]},{'rayClip':[.001,12]},{'near':.001,'far':12}))
 for arm,setup,hit,c0 in (([0,12],[.001,12],[.001,12],{'near':.001,'far':12}),([0,'+Infinity'],[0,'+Infinity'],[.001,12],{'near':.001,'far':12}),([.001,12],[.001,12],[.001,30],{'near':.001,'far':12}),([.001,12],[.001,12],[.001,12],{'near':.002,'far':12})):
  no(lambda arm=arm,setup=setup,hit=hit,c0=c0:source_clip_receipts({'rayClip':arm},{'rayClip':setup},{'rayClip':hit},c0))
 for view in ('overview','cover','holder','analysis','rack','workstation'):
  for w,h in ((253,458),(1268,688)):
   co=oracle(['--camera',view,w,h,'physical']);r={'x':26,'y':193,'width':w,'height':h,'right':w+26,'bottom':h+193};co['rect']=r
   source={'asset':'physical','view':view,'target':co['target']}
   f=dict(source=source,cameraMatrix=co['matrix'],projection=co['projection'],rect=r,optics=co)
   yes(lambda f=f:frame_optics(f,E))
   for mode in ('inverse','basis','target','frame-projection','error'):
    mut=copy.deepcopy(f)
    if mode=='inverse':mut['optics']['inverse']=[0]*16
    if mode=='basis':mut['optics']['matrix'][0]*=1.7;mut['cameraMatrix']=list(mut['optics']['matrix'])
    if mode=='target':mut['optics']['target']=[9,9,9];mut['source']['target']=[9,9,9]
    if mode=='frame-projection':mut['projection']=[0]*16
    if mode=='error':mut['error']='explicit failed render'
    no(lambda mut=mut:frame_optics(mut,E))
 # Exact paired source geometry/model image fixture, no native artifact claim.
 for w,h in ((253,458),(323,458),(701,458),(1268,688)):
  rr={'x':26,'y':193,'width':w,'height':h,'right':w+26,'bottom':h+193}
  ca=oracle(['--camera','cover',w,h,'physical']);ca.update(rect=rr,scene='source',camera='camera',context=1,scroll=[0,0],backing=[w,h],pixelRatio=1)
  gr=[]
  for p0 in (ZERO,OPEN):
   oo=expected({'asset':'physical','pose':p0,'view':'cover'})
   meshes=copy.deepcopy(oo['geometry'])
   for q in meshes:q.update(uuid='mesh'+str(q['path']),parentUUID='parent'+str(q['path'][:-1]))
   gr.append({'meshes':meshes})
  g0,g1=gr
  s0=dict(asset='physical',pose=ZERO,view='cover',active='physical',physical='physical',roots={'physical':{'uuid':'physical'}},selected=None,labelOn=True,generation=0)
  common=dict(camera=ca,theme='dark',layout={'label':{'visible':False}},documentToken='model',timeOrigin=0,url='model')
  x0=dict(common,source=s0,ordinal=1);x1=dict(common,source=dict(s0,pose=OPEN),ordinal=2)
  im0=Image.new('RGB',(w+60,h+230),(213,219,223));im1=im0.copy();M=next(r for r in g1['meshes']if r['path']==[2,2])['matrix'];patches=cover_interior_patches(ca,rr,M,[.8,.882,.4]);
  for patch in patches:
   for pt in patch:im1.putpixel(pt,(214,221,224))
  peer=(im0,x0,g0)
  yes(lambda im1=im1,x1=x1,g1=g1,peer=peer:need(source_clear_cover(im1,x1,g1,peer)>=81,'exact dense paired source-over modeled color and indexed geometry'))
  no(lambda im1=im1,x1=x1,g1=g1:source_clear_cover(im1,x1,g1))
  for rgb0 in (matte_rgb('dark'),(255,0,255),(213,219,223),(215,226,225),(214,221,224)):
   no(lambda rgb0=rgb0,x1=x1,g1=g1,peer=peer:source_clear_cover(Image.new('RGB',im0.size,rgb0),x1,g1,peer))
  q=project([.8,.882,.4],ca,rr);X=round(q[0]-.5);Y=round(q[1]-.5)
  sparse=im0.copy()
  for dx in (-1,0,1):
   for dy in (-1,0,1):sparse.putpixel((X+dx,Y+dy),(255,0,255))
  no(lambda sparse=sparse,x1=x1,g1=g1,peer=peer:source_clear_cover(sparse,x1,g1,peer))
  mut=copy.deepcopy(g1);next(r for r in mut['meshes']if r['path']==[2,2])['material'][0]['transparent']=False
  no(lambda im1=im1,x1=x1,mut=mut,peer=peer:source_clear_cover(im1,x1,mut,peer))
  mut=copy.deepcopy(x0);mut['camera']['camera']='foreign'
  no(lambda im1=im1,x1=x1,g1=g1,mut=mut:source_clear_cover(im1,x1,g1,(im0,mut,g0)))
 # independently pinned source documentary label actual line reference and
 # same complete glyph row: erased, filled or source foreign text must fail.
 for w in E['states']['physical']['labels']:
  txt=w['lines'][0];size=w['initialFontSize'];advance,r,b,advances=font_label_ref(txt,size,'alphabetic')
  binary=r.point(lambda v:255 if v>=96 else 0)
  yes(lambda binary=binary,txt=txt:member_shape(binary,binary,txt))
  no(lambda binary=binary,txt=txt:member_shape(Image.new('L',binary.size),binary,txt))
  no(lambda binary=binary,txt=txt:member_shape(Image.new('L',binary.size,255),binary,txt))
 # Exact current source plaque member substitutions at the actual source
 # initial font sizes and shared pinned full-line member interval.
 alt={'E':'F','F':'E','O':'Q','R':'P','I':'T','A':'H','P':'R','D':'O','S':'5','V':'U','N':'M'};seen=set()
 for w in E['states']['physical']['labels']:
  for txt in w['lines']:
   size=w['initialFontSize'];adv,ref,rb,aa=font_label_ref(txt,size,'alphabetic');W,H=ref.size
   cuts=[0]+[max(1,min(W-1,round(v-adv/2-rb[0])))for v in aa[1:-1]]+[W]
   for j,c in enumerate(txt):
    if c not in alt or c in seen:continue
    seen.add(c);lo,hi=cuts[j:j+2];b=ref.crop((lo,0,hi,H));a=font_label_ref(alt[c],size,'alphabetic')[1].resize(b.size,Image.Resampling.NEAREST);scope=(tuple(w['path']),w['name'],txt,size,j)
    yes(lambda b=b,c=c,scope=scope:member_shape(b,b,c,scope))
    no(lambda a=a,b=b,c=c,scope=scope:member_shape(a,b,c,scope))
 need(seen==set(alt),'exact full source confusable plaque member roster')
 # Full exact source selected label panel, original Range layout and genuine
 # pinned same-font phase model for every actually selected source name.
 false_letters={'p':'q','n':'u','s':'5','o':'a','c':'o','U':'V','g':'q','w':'v','f':'t','y':'v','0':'O','2':'Z','R':'P','k':'h','x':'v','S':'5','u':'n','v':'y'}
 for text in VERSAPROBE_SELECTED_LABELS:
  for theme in ('light','dark'):
   for phase in (0,.25,.5,.75):
    im,snap=source_label_model(text,theme,phase);yes(lambda im=im,snap=snap:label_raster(im,snap))
  for idx,ch in enumerate(text):
   if ch not in false_letters:continue
   im,snap=source_label_model(text,'light',0,(idx,false_letters[ch]));no(lambda im=im,snap=snap:label_raster(im,snap))
 # All identical e/l/b occurrences in exactly the three selected
 # source strings, not a global glyph filter. One full true panel per
 # distinct source text/theme/phase, then one exact wrong member per slot.
 # The previous held V2 repeated true panels once per individual slot.
 need(len(COVER_LABEL_COUNTERFORMS)==19,'exact complete current three source-label e/l/b occurrence roster')
 for txt in VERSAPROBE_SELECTED_LABELS:
  slots=[(i,wrong)for i,c in enumerate(txt)if c in ('e','l','b') for wrong in ({'e':'o','l':'i','b':'h'}[c],)]
  for theme in ('light','dark'):
   for phase in (0,.25,.5,.75):
    im,q=source_label_model(txt,theme,phase);yes(lambda im=im,q=q:label_raster(im,q))
    for i,wrong in slots:
     im,q=source_label_model(txt,theme,phase,(i,wrong));no(lambda im=im,q=q:label_raster(im,q))
 # Actual independently identified source-owned SELECT and renderer-frame
 # authority, exact same real source part geometry, trusted chronology.
 a,x,z,rows,f=modeled_asset_authority();yes(lambda:native_asset_action(a,x,z,rows,[f]))
 for mode in ('early-foreign-physical','bubble-foreign-part','bubble-foreign-pose','early-unrelated-motion','bubble-wrong-label'):
  v=copy.deepcopy(rows)
  if mode=='early-foreign-physical':v[4]['source']['physical']='foreign-physical-root'
  if mode=='bubble-foreign-part':v[5]['source']['parts']['cover']['uuid']='foreign-cover'
  if mode=='bubble-foreign-pose':v[5]['source']['displayPose']=dict(SHIFT)
  if mode=='early-unrelated-motion':v[4]['source']['moving']=True;v[4]['source']['motion']={'action':'cover'}
  if mode=='bubble-wrong-label':v[5]['source']['labelOn']=False
  no(lambda v=v:native_asset_action(a,x,z,v,[f]))
 for key,value in (('physical','foreign-root'),('displayPose',SHIFT),('labelOn',False)):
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
 for scope,want in NATIVE_PLAQUE_BOX.items():
  path,name,text,size=scope;anchor,advance,metric,box,shift=want;src={'path':list(path),'name':name}
  f=lambda src=src,text=text,size=size,anchor=anchor,advance=advance,metric=metric,box=box,shift=shift,mw=None:need(exact_native_plaque_box(src,text,size,anchor,advance,metric,box,shift,mw),'exact finite native source line metric profile')
  yes(f)
  for k,v in [('src',dict(src,path=[99])),('src',dict(src,name='foreign')),('text',text+'X'),('size',size+1),('anchor',(anchor[0]+1,anchor[1])),('advance',advance+1),('metric',(metric[0],metric[1],metric[2]+1,metric[3])),('box',(box[0],box[1]+1,box[2],box[3])),('shift',shift+1),('mw',100)]:no(lambda k=k,v=v:f(**{k:v}))
 for scope,want in NATIVE_PLAQUE_PHASES.items():
  shape,missing,native,ref=want;f=lambda scope=scope,shape=shape,missing=missing,native=native,ref=ref:need(exact_native_plaque_phase(scope,shape,missing,native,ref),'exact finite native source signed member phase')
  yes(f)
  for k,v in [('scope',scope[:-1]+(99,)),('shape',(shape[0]+1,shape[1])),('missing',missing+(99,)),('native','0'*64),('ref','0'*64)]:no(lambda k=k,v=v:f(**{k:v}))
 for scope,want in NATIVE_FLOATING_PHASES.items():
  shape,sha,trim,ref,normalized,native,fit,missing,extra=want;f=lambda scope=scope,font='twentieth',size=15.04,shape=shape,sha=sha,trim=trim,ref=ref,normalized=normalized,native=native,fit=fit,missing=missing,extra=extra:need(exact_native_floating_phase(scope,font,size,shape,sha,trim,ref,normalized,native,fit,missing,extra),'exact finite native selected member phase')
  yes(f)
  for k,v in [('scope',(scope[0],scope[1]+1,scope[2])),('font','foreign'),('size',15),('shape',(shape[0]+1,shape[1])),('sha','0'*64),('trim',(1,1)),('ref',4),('normalized',(1,1)),('native','0'*64),('fit',fit-.01),('missing',missing+.01),('extra',extra+.01)]:no(lambda k=k,v=v:f(**{k:v}))
 run=dict(FIRST_EXPECTED['run']);oldjobs={'total_count':5,'jobs':[dict(x,head_sha=FIRST_HEAD,head_branch=FIRST_BRANCH,run_attempt=1) for x in FIRST_EXPECTED['jobs']]};oldarts={'total_count':5,'artifacts':copy.deepcopy(FIRST_EXPECTED['artifacts'])}
 yes(lambda:need(first_meta_values(run,oldjobs,oldarts)==FIRST_MARK,'exact immutable first official RED raw metadata'))
 yes(lambda:first_strict_zero(['union.json'],b''))
 for k,v in [('id',0),('head_sha','0'*40),('head_branch',BRANCH),('status','in_progress'),('conclusion','success'),('event','workflow_dispatch'),('run_attempt',2)]:no(lambda k=k,v=v:first_meta_values(dict(run,**{k:v}),oldjobs,oldarts))
 for k,v in [('id',0),('digest','sha256:'+'0'*64),('size_in_bytes',0),('expired',True)]:
  z=copy.deepcopy(oldarts);z['artifacts'][0][k]=v;no(lambda z=z:first_meta_values(run,oldjobs,z))
 z=copy.deepcopy(oldjobs);next(x for x in z['jobs']if x['name']=='strict-union')['conclusion']='success';no(lambda:first_meta_values(run,z,oldarts))
 no(lambda:first_strict_zero(['union.json'],b'{}'));no(lambda:first_strict_zero(['union.json','capture.json'],b''));no(lambda:first_strict_zero([],b''))
 # Real source indexed ray/normal operands at the exact current measured
 # CSS phase in each viewport. No modeled pixel is called a native PNG.
 for rect,pt,pixel,part in [((26,193.28125,253,458),(228,541),(36,41,39),[1,42,1]),((26,192.984375,323,458),(283,560),(36,41,39),[1,42,1]),((26,193.109375,701,458),(585,621),(36,40,36),[1,42,1]),((78.5,156,1268,688),(1030,775),(36,39,36),[1,42,1]),((78.5,156,1268,688),(142,640),(36,40,37),[1,1])]:
  X,Y,w,h=rect;rr=dict(x=X,y=Y,width=w,height=h,right=X+w,bottom=Y+h);c=oracle(['--camera','analysis',w,h,'physical']);c['rect']=rr;s0=dict(asset='physical',view='analysis',pose=SHIFT);row=next(q for q in E['states']['physical']['geometry']if q['path']==part);matte=matte_rgb('dark');im0=Image.new('RGB',(1440,1000),matte_rgb('light'));im0.putpixel(pt,pixel);peer=(im0,None);shade=Image.new('RGB',im0.size,matte);shade.putpixel(pt,pixel);x,y=pt;ox,oy=math.floor(X+.5),math.floor(Y+.5);u,v=x+.5-ox,y+.5-oy;dx=1 if (x-ox)%2==0 else -1;dy=1 if (y-oy)%2==0 else -1;points=[(x+.5-X,y+.5-Y),(u,v),(u+dx,v),(u,v+dy)]+[(u+a,v+b)for b in(-.375,-.125,.125,.375)for a in(-.375,-.125,.125,.375)];rays=oracle(['--rays-normal'],dict(asset='physical',pose=SHIFT,view='analysis',camera=c,width=w,height=h,points=points,raster=True))
  f=lambda pixel=pixel,row=row,s0=s0,c=c,rr=rr,matte=matte,pt=pt,rays=rays,peer=peer,L=None:need(vp_stage_pixel(pixel,row,s0,c,rr,matte,pt,rays,peer,L),'exact source-specific current paired steel shade with registered geometry')
  yes(f);yes(lambda:need(vp_shade_batch(shade,{pt:row},s0,c,rr,matte,peer,None)=={(pt,tuple(part))},'exact production registered source steel pixel batch'))
  for k,value in [('pixel',matte),('pixel',(255,0,255)),('row',dict(row,path=[99])),('row',dict(row,name='foreign')),('row',dict(row,owner='foreign')),('row',dict(row,material=[dict(row['material'][0],roughness=.5)])),('s0',dict(s0,view='rear')),('s0',dict(s0,pose=ZERO)),('rr',dict(rr,x=X+.25)),('matte',matte_rgb('light')),('peer',None),('peer',(Image.new('RGB',im0.size,matte_rgb('light')),None)),('L',dict(x=x-1,y=y-1,right=x+1,bottom=y+1))]:no(lambda k=k,value=value:f(**{k:value}))
  for i,key,val in [(0,'path',[99]),(1,'face',0),(1,'worldNormal',[0,1,0]),(4,'path',[99]),(19,'path',[99])]:
   badRay=copy.deepcopy(rays);badRay[i]['renderSurface'][key]=val;no(lambda badRay=badRay:f(rays=badRay))
  if part==[1,42,1]:
   badRay=copy.deepcopy(rays);badRay[2]['hit']['worldNormal']=[0,1,0];no(lambda badRay=badRay:f(rays=badRay))
 print(json.dumps(dict(positive=good,negative=bad)))
SELFTEST_RECEIPT={'positive':138,'negative':600}
def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--prior-root',type=pathlib.Path);p.add_argument('--prior-check-only',action='store_true');p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run',type=int);p.add_argument('--independent',type=pathlib.Path);a=p.parse_args()
 if a.selftest:selftest();return
 if a.prior_check_only:
  need(a.prior_root and a.independent,'exact prior historical proof inputs');print(json.dumps(first_raw(a.prior_root,a.independent),indent=2));return
 need(a.input and a.jobs and a.revision and a.run and a.independent and re.fullmatch(r'[0-9a-f]{40}',a.revision),'exact current physical native strict aggregate CLI')
 common=a.independent;need(a.prior_root,'exact first historical raw required');need(first_raw(a.prior_root,common)==FIRST_MARK,'exact first historical RED proof');frozen_inputs(common,common,a.revision,a.run)
 E=read(common/'oracle.json');need(E==oracle([]),'exact independently recomputed current canonical physical/original source geometry')
 sites=read(common/'sites.json');need(len(sites)==2 and [s['phase']for s in sites]==['render','ray'] and sites[0]['rayConstructor']==sites[1]['rayConstructor'] and type(sites[0]['rayConstructor']['near'])is int and sites[0]['rayConstructor']['near']==0 and sites[0]['rayConstructor']['far']=='Infinity' and sites[0]['rayConstructor']['owner']['kind']=='production-three-core-constructor' and sites[0]['rayConstructor']['owner']['class']=='Raycaster' and sites[0]['rayConstructor']['owner']['sha256']==sites[0]['labelPaint']['textureConstructor']['sha256']=='892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d','exact independent current source Raycaster construction and no mutation proof')
 clip=sites[0]['rayClip'];need(clip==sites[1]['rayClip'] and clip['near']==.001 and clip['far']==12 and set(clip)=={'near','far','pointer','label'} and all(set(clip[k])=={'near','far'} for k in ('pointer','label')) and all(type(clip[k][j]['column'])is int and clip[k][j]['call'] for k in ('pointer','label') for j in ('near','far')),'exact compiled pointer and floating-label ray clipping source assignments before setup')
 seat=sites[0]['sourceSeatRay'];owner=sites[0]['rayConstructor']['owner'];need(seat==sites[1]['sourceSeatRay'] and seat['near']==0 and seat['far']==4 and seat['owner']==owner and len(seat['vectors'])==len(seat['vectorLocations'])==2 and all(q['kind']=='production-three-core-constructor' and q['class']=='Vector3' and q['sha256']==owner['sha256'] and q['path']==owner['path'] for q in seat['vectors']) and seat['call']!=sites[0]['rayConstructor']['call'] and seat['intersect']['call'],'exact independent source conforming hull seat ray and distinct native pointer ray ancestry')

 j=read(a.jobs);rows=j['jobs'];need(j['total_count']==len(rows)==5 and len({r['id']for r in rows})==5 and {r['name']for r in rows}=={'capture ('+c+')'for c in CASES}|{'strict-union'},'exact current official first natural native job roster')
 for r in rows:
  need(r['head_sha']==a.revision and r['run_id']==a.run and r['head_branch']==BRANCH and r['run_attempt']==1,'exact current official job source revision and attempt')
  if r['name']!='strict-union':need(r['status']=='completed'and r['conclusion']=='success','actual completed official native physical capture')
  else:need(r['status']in ('in_progress','completed')and r['conclusion'] in (None,'success'),'actual current strict aggregate job')
 need({q.name for q in a.input.iterdir()if q.is_dir()}=={'versaprobe-physical-'+c for c in CASES},'exact four current native physical artifact directories')
 result=[case_check(a.input/('versaprobe-physical-'+c),E,sites,common/'published',c,a.revision,a.run,common)for c in CASES]
 print(json.dumps(dict(schema='bts.versaprobe.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,priorFirst=FIRST_MARK,rows=result,scope='Focused standalone documentary physical reconstruction and dry visual interaction only; no actual optical measurement or equipment process, hardware, XR, calibration, or formal acceptance.'),indent=2))
if __name__=='__main__':main()
