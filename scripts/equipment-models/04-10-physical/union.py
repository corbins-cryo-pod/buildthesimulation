"""Focused current 04-10 LPKF ProtoLaser R4 candidate documentary physical native proof, no actual laser or equipment process or hardware claim."""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,functools,collections,colorsys,struct,zipfile
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw,ImageFilter
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/04-10/review/';ENTRY=ROOT+'index.html';DOC='r4-doc-canvas'
SOURCE='6ae5c0a636c28fdf367f21f981e54d12bd200b5f';SOURCE_TREE='50ee23352cdc820bfa261d1a5731a7de6969012b'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-04-10-protolaser-physical-fourth-6ae5c0'
SCAN_RECEIPT={'positive':5,'negative':95};BROWSER_RECEIPT={'positive':7,'negative':28}
ASSETS=('physical','direct','history');POSE_KEYS=('display','row');ZERO={'display':0,'row':18};PARTS=('chartA','chartB','marker')
ASSET_TEXT=[('physical','Photo-informed closed reconstruction'),('direct','Exact original metric donor'),('history','Exact historical reference')]
STATUS_TEXT=dict(physical='Photo-informed closed ProtoLaser R4 candidate',direct='Exact original metric donor',history='Exact installed historical reference')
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

SOURCE_ASSET_PATHS={'/equipment/04-10/protolaser-r4.glb','/simulations/crystal-palace/working-models/04-10.glb.gz','/equipment/04-10/chart-pair.json','/equipment/04-10/solver.mjs'}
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
 need(operation in ('createObjectURL','revokeObjectURL'),'exact expected native Blob operation')
 url,line,column=stack_first(stack,origin,'URL.'+operation);seen=[q for q in T['scripts']if q['url']==url and q['isModule']is True and q['executionContextId']==ctx['id']];need(len(seen)==1,'actual immediately calling parsed current default source vendor Blob module');path,call=script_location(url,line,column,R,dist,origin,T,ctx,seen[0]['scriptId'])
 need(path.startswith('/_astro/GLTFLoader.')and re.match(r'(?:[$A-Za-z_][$\w]*(?:\.[$A-Za-z_][$\w]*)*\.)?'+re.escape(operation)+r'\(',call),'actual native pinned vendor source Blob URL operation')
 return True
def embedded_blob(N,source,R,dist,origin,T,ctx):
 need(len(source['embedded'])==2 and len(N['blobs'])==3,'exact two historical source PNG and original checked chart solver native Blob objects')
 out={}
 for e in source['embedded']:
  rows=[b for b in N['blobs']if b['sha256']==e['sha256']and b['size']==e['bytes']and b['base64']==e['base64']]
  need(len(rows)==1,'exact native original historical PNG body identity');b=rows[0]
  need(e['mimeType']=='image/png'and b['type']==e['mimeType'] and b['documentURL']==b['url']==origin+ROOT and b['blobURL'].startswith('blob:'+origin+'/')and len(b['revocations'])==1,'actual same current document exact original PNG Blob')
  data=base64.b64decode(b['base64'],validate=True);need(len(data)==e['bytes']and SHA(data)==e['sha256']and data[:8]==b'\x89PNG\r\n\x1a\n','exact historical image original bytes')
  with Image.open(io.BytesIO(data))as im:need(im.size==(e['width'],e['height']),'actual original source PNG dimensions')
  v=b['revocations'][0];need(v['blobURL']==b['blobURL']and v['documentURL']==b['documentURL']and b['ordinal']<v['ordinal']and b['ordinal']<b['resolvedOrdinal'],'actual original source Blob create/revoke custody')
  stack_vendor(b['stack'],'createObjectURL',R,dist,origin,T,ctx);stack_vendor(v['stack'],'revokeObjectURL',R,dist,origin,T,ctx)
  out[b['blobURL']]=(e,data)
 return out
def source_site_point(site,line,col):
 return (site['line'],site['column'])<=(line,col)<(site['endLine'],site['endColumn'])
def solver_blob(N,T,sites,dist,origin,R,ctx):
 data=(dist/'equipment/04-10/solver.mjs').read_bytes();need(len(data)==2309 and SHA(data)=='3efa25e9e9f6a367bf225d09c65852aca74146699816f351f3e352c88c9a497d','exact original source solver immutable body')
 sol=sites[0]['solverModule'];need(sol==sites[1]['solverModule'],'same exact current native module admission source site')
 matches=[b for b in N['blobs']if b['sha256']==SHA(data) and b['size']==len(data) and base64.b64decode(b['base64'],validate=True)==data];need(len(matches)==1,'one original checked native source solver Blob byte identity');b=matches[0]
 need(b['type']=='text/javascript' and b['documentURL']==b['url']==origin+ROOT and b['blobURL'].startswith('blob:'+origin+'/') and len(b['revocations'])==1,'actual current source original solver exact module Blob')
 v=b['revocations'][0];need(v['blobURL']==b['blobURL']and v['documentURL']==b['documentURL']and b['ordinal']<v['ordinal']<N['binds'][0]['ordinal'] and b['ordinal']<b['resolvedOrdinal'],'actual source solver URL native create/revoke chronology')
 for x,operation,key in ((b,'createObjectURL','create'),(v,'revokeObjectURL','revoke')):
  url,line,col=stack_first(x['stack'],origin,'URL.'+operation);need(url==origin+sites[0]['file']and source_site_point(sol[key],line,col),'actual exact current source original solver Blob lexical operation');native_module_hash(url,R,dist,origin,T,ctx)
 wire=T['solverModule'];k=wire['script']['scriptId'];parsed=[q for q in T['scripts']if q['url']==b['blobURL']]
 need(len(parsed)==1 and parsed[0]==wire['script']and wire['url']==b['blobURL']and wire['sha']==SHA(data)and wire['bytes']==len(data)and parsed[0]['hash']==SHA(data)and parsed[0]['isModule']is True and parsed[0]['executionContextId']==ctx['id']and parsed[0]['executionContextAuxData']==ctx['auxData']and T['scriptSources'][k]==dict(bytes=len(data),sha=SHA(data)),'actual native parsed and executed exact verified original solver module current default source context')
 return b['blobURL'],data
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
 need(set(T['scriptSources'])=={x['location']['scriptId']for x in wire}|{T['solverModule']['script']['scriptId']},'exact current compiled source script and original checked solver byte grants')
 R=T['requests'];P=T['responses'];Z=T['finished'];B=T['bodies'];S=T['serverBodies'];need(set(R)==set(P)==set(Z)==set(B)==set(S)and R,'complete actual native request/response/finish/body accounting')

 embedded=embedded_blob(N,source,R,dist,origin,T,ctx);solverURL,solverBody=solver_blob(N,T,sites,dist,origin,R,ctx);ids=[];paths=[];blobRequests=[];solverRequests=[]
 for i,r in R.items():
  p=P[i];z=Z[i];b=B[i];q=S[i];ids.extend([r['order'],p['order'],z['order']]);u=urllib.parse.urlsplit(r['url'])
  need(r['method']=='GET'and p['status']==200 and r['type']==p['type'] and r['url']==p['url']and r['loaderId']==p['loaderId']==F['loaderId']and r['frameId']==p['frameId']==F['id']and r['documentURL']==F['url']and finite_seq(r,['timestamp'])and finite_seq(p,['timestamp'])and finite_seq(z,['time','bytes'])and r['timestamp']<=min(p['timestamp'],z['time'])and r['order']<p['order']<z['order'],'actual current native request response and callback order')
  need(b['representation']in('base64','UTF8')and {k:b[k]for k in ('path','bytes','sha256')}==q,'actual native response body receipt')
  if r['url']in embedded:
   e,data=embedded[r['url']];need(r['type']=='Fetch'and b['representation']=='base64','exact native historical source image fetch class')
   top,ownerPath,call=fetch_top(r['initiator'],R,dist,origin,T,ctx);need(ownerPath.startswith('/_astro/three.core.')and call.startswith('fetch('),'actual immediate pinned native ImageBitmapLoader fetch')
   path='source-embedded-png-'+e['sha256'];blobRequests.append(r['url'])
  elif r['url']==solverURL:
   need(r['type']=='Script' and r['initiator']['type']=='script','actual checked source solver native dynamic module resource');top,ownerPath,call=fetch_top(r['initiator'],R,dist,origin,T,ctx);need(ownerPath==sites[0]['file']and source_site_point(sites[0]['solverModule']['import'],top['lineNumber'],top['columnNumber']),'actual exact same current source checked solver dynamic import AST location');data=solverBody;path='source-checked-solver-'+SHA(data);solverRequests.append(r['url'])
  else:
   transport_owner(r,R,dist,origin,sites,graph,T,ctx)
   need(u.scheme+'://'+u.netloc==origin and not u.fragment and '..'not in u.path.split('/')and '%'not in u.path and u.path.startswith('/'),'actual safe source same-origin path')
   path=u.path+'index.html'if u.path.endswith('/')else u.path;f=dist/path.lstrip('/');ret=root/'published'/path.lstrip('/')
   need(f.is_file()and ret.is_file()and f.resolve().is_relative_to(dist.resolve())and ret.resolve().is_relative_to((root/'published').resolve()),'actual retained safe source path');data=f.read_bytes();need(ret.read_bytes()==data,'actual native retained body independent rebuilt source')
  paths.append(path);need(q=={'path':path,'bytes':len(data),'sha256':SHA(data)},'exact native response body current source or original PNG')
 need(graph['islands'] and all(paths.count(q[k])==1 for q in graph['islands'] for k in ('component','renderer')),'exact native current shared SiteSearch island source script roster')
 need(len(blobRequests)==2 and set(blobRequests)==set(embedded)and solverRequests==[solverURL]and all(paths.count(k)==1 for k in SOURCE_ASSET_PATHS),'exact current original source direct/installed/chart/solver fetches, two PNG and one solver module transport')
 need(sorted(ids)==list(range(1,len(ids)+1))and T['transportOrdinal']==len(ids),'complete actual native callback chronology')
 need(paths.count(ENTRY)==1 and any(r['type']=='Document'and r['url']==origin+ROOT for r in R.values())and all(s['file']in paths for s in sites),'actual current route and source module')
 for s in sites:
  b=(dist/s['file'].lstrip('/')).read_bytes();need(len(b)==s['bytes']and SHA(b)==s['sha256'],'exact independently built native source AST module bytes')
 return len(R),sorted(set(paths)),ctx['id']
def exact(a,b,m,eps=1e-9):need(near(a,b,eps),m)
def source_pose(p,terminal=False):
 need(type(p)is dict and set(p)==set(POSE_KEYS)and type(p['display'])is int and p['display']in (0,1) and type(p['row'])is int and 0<=p['row']<36,'exact finite detached original printed chart source pose')
 return p
def transition(p,k,value=None):
 source_pose(p,True)
 if k=='next':return {'display':1-p['display'],'row':p['row']}
 if k=='reset':return dict(ZERO)
 if k=='row':return source_pose({'display':p['display'],'row':value},True)
 need(False,'only original detached chart source action')
def chart_result(f,p):
 source_pose(p)
 need(f['schema']=='bts.synthetic-printed-chart-pair.v1' and f['sampleId']=='CAL-R4-PRINTED-PAIR-001' and f['revision']==1 and f['shapePx']==[54,36] and f['pixelSizeMm']==.25 and len(f['charts'])==2,'exact source synthetic printed archive fixture')
 measurements=[]
 for k,c in enumerate(f['charts']):
  need(c['id']=='R4-EXHIBIT-'+('AB'[k]) and c['encoding']=='one-horizontal-ink-span-per-row'and len(c['rows'])==36,'exact source immutable chart identity')
  for j,r in enumerate(c['rows']):need(r==([54,0,0]if j<5 or j>30 else [18,18,18]if k==0 else [14,26,14]),'exact immutable original chart row body')
  l,w,_=c['rows'][p['row']];measurements.append(dict(chartId=c['id'],row=p['row'],edgeIntervalPx=[l,l+w]if w else None,widthPx=w or None,widthMm=w*.25 if w else None))
 a,b=[q['widthMm']for q in measurements]
 return dict(schema='bts.synthetic-chart-comparison.v1',kind='synthetic-documentary-replay',sampleId=f['sampleId'],revision=f['revision'],provenance=f['provenance'],shapePx=f['shapePx'],pixelSizeMm=f['pixelSizeMm'],row=p['row'],displayChartId=f['charts'][p['display']]['id'],measurements=measurements,differenceBMinusAMm=b-a if a is not None and b is not None else None,thermalWidth={'value':None,'status':'not-applicable to preprinted charts'})
def chart_status(f,p):
 q=chart_result(f,p);fmt=lambda v:'Blank' if v is None else f'{v:.2f} mm'
 return 'Synthetic printed row '+str(p['row'])+' · A '+fmt(q['measurements'][0]['widthMm'])+' · B '+fmt(q['measurements'][1]['widthMm'])+' · B − A '+fmt(q['differenceBMinusAMm'])+'. Not a measurement from the instrument.'
@functools.lru_cache(maxsize=64)
def source_oracle(asset,poseJSON,view):return oracle(['--state'],dict(asset=asset,pose=json.loads(poseJSON),view=view))
def expected(s):return source_oracle(s['asset'],json.dumps(s['pose'],sort_keys=True,separators=(',',':')),s['view'])
@functools.lru_cache(maxsize=80)
def part_oracle(poseJSON):return oracle(['--motion'],dict(asset='physical',pose=json.loads(poseJSON),view='chart'))
def parts_exact(s,ex):
 need(set(s['parts'])==set(ex['parts'])==set(PARTS),'exact three actual same detached source chart bars and row marker')
 for k,w in ex['parts'].items():
  a=s['parts'][k]
  for f in ('name','path','parentPath','rotation','position','scale','visible','matrix'):exact(a[f],w[f],'actual independently rebuilt current detached chart source component '+k+' '+f)
  need(a['uuid'] and a['parent'] and a['parent']!=a['rootParent']==s['physical'] and len(a['path'])==len(a['parentPath'])+1 and a['path'][:-1]==a['parentPath'],'exact current same standalone chart monitor parent identity')
 need(len({a['uuid']for a in s['parts'].values()})==3 and len({a['parent']for a in s['parts'].values()})==1 and len({tuple(a['parentPath'])for a in s['parts'].values()})==1,'actual distinct chart bars and marker share same detached source parent')
def source_state(s,E,terminal=True):
 p=source_pose(s['pose']);d=source_pose(s['displayPose']);need(p==d and s['moving'] is False and s['motion'] is None,'exact source stationary cabinet and synchronous detached chart committed display')
 need(s['asset']in ASSETS and s['view']in E['views'] and (s['asset']=='physical' or s['view']in ('overview','front','side','rear')) and s['ownerMap']==E['counts']['physical']['meshes']==112 and set(s['roots'])==set(ASSETS) and len({v['uuid']for v in s['roots'].values()})==3 and s['active']==s['roots'][s['asset']]['uuid'] and s['physical']==s['roots']['physical']['uuid'] and all(v['visible'] is (k==s['asset'])for k,v in s['roots'].items()),'exact current physical and original source roots')
 need(type(s['labelOn'])is bool and type(s['serial'])is type(s['generation'])is int and len(s['target'])==3 and all(num(a)for a in s['target']),'exact current source state')
 exact(s['readOnlyChart'],chart_result(E['fixture'],p),'independent exact unchanged original source chart solver result')
 parts_exact(s,part_oracle(json.dumps(p,sort_keys=True,separators=(',',':'))))
 return p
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
 markers={'stack':('stack=()=>String(new Error().stack)','new Error()'),'URL.createObjectURL':('URL.createObjectURL=function','stack()'),'URL.revokeObjectURL':('URL.revokeObjectURL=function','stack()'),'CanvasRenderingContext2D.clearRect':('CanvasRenderingContext2D.prototype.clearRect=function','stack()'),'CanvasRenderingContext2D.fillRect':('CanvasRenderingContext2D.prototype.fillRect=function','stack()'),'CanvasRenderingContext2D.fillText':('CanvasRenderingContext2D.prototype.fillText=function','stack()'),'CanvasRenderingContext2D.measureText':('CanvasRenderingContext2D.prototype.measureText=function','stack()'),'SubtleCrypto.digest':('SubtleCrypto.prototype.digest=function','stack()'),'Element.getBoundingClientRect':('Element.prototype.getBoundingClientRect=function','stack()'),'ray.setFromCamera':('ray.setFromCamera=function','stack()'),'ray.intersectObject':('ray.intersectObject=function','stack()')}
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
def signed_member(a,b,text):
 # Independently pinned glyph cores and negative space, under the SAME
 # full-line coordinates. A connected missing or invented stroke cannot
 # be disguised by average member overlap, including counters and stems.
 need(a.size==b.size,'same registered source member')
 for A,B in ((a,b),(b,a)):
  core=A.filter(ImageFilter.MinFilter(3));near=B.filter(ImageFilter.MaxFilter(5));W,H=A.size
  pending={(i%W,i//W)for i,(x,y) in enumerate(zip(core.getdata(),near.getdata()))if x and not y}
  while pending:
   pt=pending.pop();stack=[pt];seen=[pt]
   while stack:
    x,y=stack.pop()
    for z in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
     if z in pending:pending.remove(z);stack.append(z);seen.append(z)
   xs=[p[0]for p in seen];ys=[p[1]for p in seen]
   need(not(len(seen)>=8 and min(max(xs)-min(xs)+1,max(ys)-min(ys)+1)>=2 and max(max(xs)-min(xs)+1,max(ys)-min(ys)+1)>=5),'source pinned glyph signed positive/negative-space distinguishing stroke '+text)
# Exact native source first-run raster phases, source path/name/text/size/member
# and complete registered binary native/reference masks. The pre-existing
# signed reciprocal glyph core, whole line, palette/metrics and bounds
# remain mandatory; only the observed finite row-run classification.
ROW_PHASES={
 ((1,16),'Observed LPKF lower front identity','LPKF',238,0):((85,153),(120,121),'cd649c7d398b5edd6805c6f20a1aa90960c922fd72d6b62b3e850557a237fa72','df896ba4be61181498149d72c3edd6c5520ab0109978724400b3c5e97256fcb1'),
 ((2,15),'Observed upper ProtoLaser identity','LPKF ProtoLaser',74,6):((23,48),(15,16),'0d7fe77ac718117e1dabf4b82b6b3ab5630488c1841ea25964a43947deef605a','fe608f7eaa35774731ad25ee18c453ca213c2a232f981fff55650c5eb155a8dd'),
 ((2,15),'Observed upper ProtoLaser identity','LPKF ProtoLaser',74,11):((39,48),(15,16),'1db8ee498bacb09f7ff2bbd3d291bd2b906d983b0d551fc8d40aaf2973df7ceb','03912fafe00ff2ccad2b871c359b7721d89ebbd42f69691d1427d384e05f0065'),
 ((2,15),'Observed upper ProtoLaser identity','LPKF ProtoLaser',74,14):((22,48),(15,16),'498de70522c8f391272d41e5f028f579c61b1da0916eca691ea07f359927b766','e94104a5bfca15469b1abd178bc19e6ebea695107f00dfd7069320342986f043'),
 ((5,24),'Detached stand lower label','VIEW',152,2):((73,97),(38,39,77),'2607118ed9e9d218cf706a2cb1fb36357d73a32321b639fbda5b8f3f2a44e380','e2fef12c83805d2aa9e6a7a925c000bf1adffbe00d488f0263af8ebe50a79a18')
}
def exact_source_row_phase(a,b,scope,missing):
 want=ROW_PHASES.get(scope)
 return want is not None and a.mode==b.mode=='L' and a.size==b.size==want[0]and tuple(missing)==want[1]and SHA(a.tobytes())==want[2]and SHA(b.tobytes())==want[3]
def member_shape(a,b,txt,scope=None):
 # Both masks are already registered under the same full-line transform.
 aa=[bool(x)for x in a.getdata()];bb=[bool(x)for x in b.getdata()];nearB=[bool(x)for x in b.filter(ImageFilter.MaxFilter(5)).getdata()];nearA=[bool(x)for x in a.filter(ImageFilter.MaxFilter(5)).getdata()]
 if not any(bb):need(sum(aa)<=max(2,a.width),'actual exact native source negative-space member');return
 need(any(aa)and sum(x and y for x,y in zip(aa,bb))/max(1,sum(x or y for x,y in zip(aa,bb)))>=.57 and sum(x and y for x,y in zip(aa,nearB))/sum(aa)>=.80 and sum(x and y for x,y in zip(bb,nearA))/sum(bb)>=.80,'actual source pinned glyph member shape and negative space '+txt)
 if scope is not None:signed_member(a,b,txt)
 missing=[]
 for y in range(3,b.height-3):
  r=[x for x in range(b.width)if b.getpixel((x,y))]
  if len(r)<3:continue
  p=[x for x in range(a.width)if a.getpixel((x,y))]
  cover={x for z in p for x in range(max(0,z-2),min(a.width,z+3))}
  if sum(x in cover for x in r)<math.ceil(.45*len(r)):missing.append(y)
 need((len(missing)<=2 and not any(z==x+1 for x,z in zip(missing,missing[1:])))or exact_source_row_phase(a,b,scope,missing),'source member signed continuous core under shared registration '+txt)

def line_shape(mask,text,size,anchor,advance,inkMetrics,maxWidth,shift,source=None):
 refadvance,ref,rb,advances=font_label_ref(text,size,"alphabetic");need(abs(advance-refadvance)<=max(2,refadvance*.025),'actual pinned native source plaque full advance')
 b=mask.point(lambda v:255 if v>=96 else 0);box=b.getbbox();need(box,'actual source plaque line foreground');L,T,R,B=box
 scale=refscale=1;x,y=anchor;l,r,a,d=inkMetrics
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
def label_paint(actual,w,paint,site,origin):
 for k in ('path','name','owner','lines','ink','bg','w','h','width','height','constructor','worldMatrix'):exact(actual[k],w[k],'exact native source label owner '+k)
 size=normalized_font(actual['font']);need(paint['id']==actual['paint']and paint['width']==w['width'] and paint['height']==w['height'] and paint['background'] is w['bg'] is None,'actual source native transparent documentary plaque canvas')
 clear=paint['clear'];need(clear and clear['args']==[0,0,w['width'],w['height']],'actual native source full plaque background cleared')
 stack_span(clear['stack'],dict(site['labelPaint']['clear'],file=site['file']),origin,'CanvasRenderingContext2D.clearRect')
 ops=paint['ops'];measure=paint['measurements'];need(ops and measure and len(ops)==len(w['lines']) and all(x['ordinal']<z['ordinal']for x,z in zip(measure,measure[1:]))and clear['ordinal']<measure[0]['ordinal']<=measure[-1]['ordinal']<ops[0]['ordinal'] and all(x['ordinal']<z['ordinal']for x,z in zip(ops,ops[1:])),'actual exact first-fit native measurement before source paint')
 initial=math.floor(w['height']/(len(w['lines'])*1.30));need(initial==w['initialFontSize'] and w['minFontSize']==1 and near(w['maxWidth'],.92*w['width'])and 1<=size<=initial,'exact source first-fit font range')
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
 mask=im.getchannel('A');ink=rgb(w['ink'])
 for pix in im.getdata():
  alpha=pix[3]
  if alpha:need(all(abs(pix[i]*alpha/255-ink[i]*alpha/255)<=1.51 for i in range(3)),'actual exact source premultiplied glyph color')
  else:need(pix[:3]==(0,0,0),'actual wholly transparent source negative space')
 for i,(o,txt)in enumerate(zip(ops,w['lines'])):
  need(o['text']==txt and normalized_font(o['font'])==size and o['fontReady'] is True and o['letterSpacing']=='0px' and o['ink']==w['ink']and o['textAlign']=='center'and o['textBaseline']=='middle','exact actual native source plaque line style/content and font readiness')
  anchor=[w['width']/2,w['height']*(i+.5)/len(ops)];exact(o['args'],anchor,'exact actual source native plaque baseline')
  stack_span(o['stack'],dict(site['labelPaint'],file=site['file']),origin,'CanvasRenderingContext2D.fillText')
  low=0 if i==0 else math.floor(w['height']*i/len(ops));high=w['height'] if i==len(ops)-1 else math.floor(w['height']*(i+1)/len(ops))
  line=Image.new('L',mask.size);line.paste(mask.crop((0,low,mask.width,high)),(0,low));line_shape(line,txt,size,anchor,o['advance'],o['inkMetrics'],w['maxWidth'],baseline_pair(o,size),w)
 return sum(not ch.isspace()for txt in w['lines']for ch in txt)
def geom_check(g,E,N,sites,origin,history,paintIDs):
 s=g['source'];source_state(s,E);ex=expected(s);rows=g['meshes'];want=ex['geometry'];need(len(rows)==len(want)==E['counts'][s['asset']]['meshes'] and len({tuple(r['path'])for r in rows})==len(rows)and len({r['uuid']for r in rows})==len(rows),'complete unique actual current physical source mesh path/UUID roster')
 parents={():s['active']};reverse={s['active']:()};bypath={tuple(r['path']):r for r in rows}
 for r,z in zip(rows,want):
  for k in ('path','name','originalName','parent','owner','action','effectiveAction','visible','ancestorVisible','material','matrix','inverse','position','normal','uv','index'):exact(r[k],z[k],'exact actual current source mesh attribute/material/pose '+k+' '+z['name'])
  pa=tuple(r['path'][:-1]);pid=r['parentUUID'];need(pid and (pa not in parents or parents[pa]==pid)and (pid not in reverse or reverse[pid]==pa)and (pid==bypath[pa]['uuid']if pa in bypath else pid not in {v['uuid']for v in rows}),'actual same native source parent/path graph')
  parents[pa]=pid;reverse[pid]=pa;key=(s['asset'],tuple(r['path']));need(history.setdefault(key,(r['uuid'],pid))==(r['uuid'],pid),'same actual native source mesh and parent identities across pose/asset')
 if s['asset']=='physical':
  parts_exact(s,ex)
  for part in s['parts'].values():
   key=tuple(part['path']);node=bypath.get(key);need((node['uuid']if node else parents[key])==part['uuid'] and parents[tuple(part['parentPath'])]==part['parent']and parents[()]==part['rootParent'],'actual current detached printed chart groups joined to exact source geometry paths')
  need(len(g['labels'])==len(ex['labels'])==7,'exact native source seven plaque texture roster')
  paints={p['id']:p for p in N['paints']};total=0
  for r,w in zip(g['labels'],ex['labels']):
   paint=r['paint'];need(paint in paints and bypath[tuple(r['path'])]['name']==r['name'],'actual source glyph paint owner')
   fresh=r['name'] not in paintIDs;entry=(paint,r['materialUUID'],r['mapUUID']);need(all(isinstance(v,str)and v for v in entry[1:])and paintIDs.setdefault(r['name'],entry)==entry,'actual same source plaque material/map identity across views')
   for k in ('path','name','owner','lines','ink','bg','align','w','h','width','height','constructor','worldMatrix'):exact(r[k],w[k],'actual persistent exact source plaque '+k)
   if fresh:total+=label_paint(r,w,paints[paint],sites[0],origin)
  return total
 else:need(not g['labels'],'no invented physical labels on immutable original source')
 return 0
def camera_named(c,view):
 r=c['rect'];w=oracle(['--camera',view,r['width'],r['height']])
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
 a,b,t,z,n,f,zoom=(c[k]for k in ('left','right','top','bottom','near','far','zoom'));need(all(num(x)for x in (a,b,t,z,n,f,zoom))and a<b and z<t and n==.01 and f==30 and .65<=zoom<=6,'actual exact source orthographic bounds, zoom and clipping')
 if E is not None:
  q=E['views'][s['view']];exact(s['target'],q['t'],'actual admitted source left-orbit/wheel target fixed to named view')
  if not zero:
   r=c['rect'];need(rect(r),'actual current positive source camera canvas');aspect=r['width']/r['height'];height=q['span']*max(1,1/aspect);width=height*aspect
   exact([a,b,t,z],[-width/2,width/2,height/2,-height/2],'actual independent source named view orthographic span and current CSS aspect')
 dx=(b-a)/(2*zoom);dy=(t-z)/(2*zoom);cx=(b+a)/2;cy=(t+z)/2
 l,r=cx-dx,cx+dx;bot,top=cy-dy,cy+dy
 expected=[2/(r-l),0,0,0,0,2/(top-bot),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(top+bot)/(top-bot),-(f+n)/(f-n),1]
 exact(P,expected,'actual independent source orthographic projection from bounds and native zoom')
 return True
def camera_check(c,s,frame,allow_zero=False,initial=False,reflow=False,E=None):
 need(c['currentCanvas']is True and c['context']==frame['context']and c['scene']==frame['scene']and c['camera']==frame['camera']and c['active']==s['active']and c['renderOrdinal']==frame['ordinal'] and len(c['matrix'])==len(c['projection'])==len(c['inverse'])==16 and all(num(x)for x in c['matrix']+c['projection']+c['inverse']) and c['near']==.01 and c['far']==30 and .65<=c['zoom']<=6 and c['pixelRatio']==1,'current retained actual native source orthographic camera and renderer')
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
  need(frame['source']['active']==s['active']and frame['source']['pose']==s['pose']and near(frame['source']['displayPose'],s['displayPose']),'latest actual native rendered source canonical and displayed pose')
class SourceDOM(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.stack=[];self.labels=[]
 def handle_starttag(self,t,a):
  d=dict(a)
  if d.get('id')=='r4-doc-label':need(len(d)==len(a),'exact source unique label HTML attributes');self.labels.append((t,d,list(self.stack)))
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
 need(t=='span'and len(cid)==1 and a=={'id':'r4-doc-label','hidden':None,cid[0]:None}and len(parents)>=3 and parents[-1][0]=='div'and parents[-1][1].get('id')=='r4-doc-frame'and parents[-2][0]=='section'and parents[-3][0]=='article'and parents[-3][1].get('id')=='r4-doc-root','actual exact built source scope label and direct source ancestry')
 token=cid[0].rsplit('-',1)[1];return {'astroCid'+(token[0].upper()+token[1:] if token[0].isalpha()else '-'+token):''}
def hidden_label(l,scope):
 need(l['hidden']is True and l['visible']is False and l['dataset']==scope and not l['nodes']and not l['members'],'actual exact source hidden label solely immutable native Astro CID, no stale owner')
 return True
LABEL_PALETTE={'light':((243,233,214),(36,31,27),(138,125,100)),'dark':((48,47,45),(232,223,206),(168,156,130))}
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
 need(st['fontWeight']=='700' and st['fontStyle']=='normal' and st['textAlign']=='center' and st['direction']=='ltr' and st['writingMode']=='horizontal-tb' and st['position']=='absolute' and st['pointerEvents']=='none' and st['display']=='block' and st['visibility']=='visible' and st['opacity']=='1' and st['boxSizing']=='border-box','actual current exact source label CSS display/font/opacity')
 need(rgb(st['background'])==bg and rgb(st['color'])==ink and st['border']==['1px']*4 and [rgb(v)for v in st['borderColor']]==[border]*4,'actual native pinned source theme label panel, ink and border')
 def px(v):
  need(type(v)is str and re.fullmatch(r'[0-9]+(?:\.[0-9]+)?px',v),'actual source computed finite CSS pixel length')
  return float(v[:-2])
 root=px(st['rootFontSize']);need(root>0 and abs(px(st['fontSize'])-.86*root)<.001 and all(abs(px(v)-root*k)<.0001 for v,k in zip(st['padding'],(.22,.4,.22,.4)))and len(st['padding'])==4,'actual exact pinned source label size and padding from root typography')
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
 st=l['style'];need(st['rootFontSize']=='16px' and st['fontSize']=='13.76px' and st['lineHeight']=='17.2px' and st['padding']==['3.52px','6.4px','3.52px','6.4px'] and st['border']==['1px']*4,'exact current source floating label fixed font, CSS line box, padding and border')
 # Source span text-align:center, symmetric padding and border. The
 # actual pinned Chromium LayoutUnit source companion uses 1/64 CSS px:
 # floor each vertical/horizontal padding, round the 17.2px line-height,
 # independent pinned Twentieth Century font integer ascent12/descent3,
 # and floor the half-leading (1px). The conserved label box must contain
 # exactly this line roster, not a relocated text+Ranges+pixels packet.
 u=1/64;padY=math.floor(3.52*64)*u;padX=math.floor(6.4*64)*u;stride=round(17.2*64)*u
 ascent=round(13.76*1753/2048);descent=round(13.76*477/2048);textH=ascent+descent;leading=math.floor((stride-textH)/2)
 need(rect(b) and abs(b['height']-(2+2*padY+len(l['lines'])*stride))<=u,'actual exact source label outer height from independent native line boxes')
 for i,z in enumerate(l['lines']):
  need(rect(z) and abs(z['height']-textH)<=u and abs(z['y']-(b['y']+1+padY+leading+i*stride))<=u and z['x']>=b['x']+1+padX-u and z['right']<=b['right']-1-padX+u and abs((z['x']+z['right'])-(b['x']+b['right']))<=2*u,'actual centered source native label line within exact content block and pinned vertical layout')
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
INITIAL_PART='Select a visible component. The cabinet remains sealed and stationary.'
def source_part_stock(html):
 class Part(HTMLParser):
  def __init__(self):super().__init__(convert_charrefs=True);self.open=False;self.found=0;self.values=[]
  def handle_starttag(self,t,a):
   if dict(a).get('id')=='r4-doc-part':
    need(t=='p'and not self.open and len(dict(a))==len(a)and dict(a).get('aria-live')=='polite','exact source built initial component text owner');self.open=True;self.found+=1
   elif self.open:need(False,'exact source initial plain component owner')
  def handle_endtag(self,t):
   if self.open:need(t=='p','actual exact source initial plain component end');self.open=False
  def handle_data(self,txt):
   if self.open:self.values.append(txt)
 q=Part();q.feed(html);q.close();need(q.found==1 and not q.open and q.values==[INITIAL_PART],'exact source built original passive initial stock text');return INITIAL_PART

def selection_stock(q,N):
 s=q['source'];text=q['controls']['part'];need(s['selected'] is None and s['anchor'] is None,'actual source unselected component state')
 before=not any(h['ordinal']<q['ordinal']for h in N['hits'])and not any(e['id']=='r4-doc-asset'and e['type']=='change'and e['ordinal']<q['ordinal']for e in N['events'])
 need((s['asset']=='physical'and text==INITIAL_PART)if before else text=='Select a visible component.','exact built source initial stock before first actual source selection or asset change; generic stock only afterward')
 return True

def snapshot_check(q,E,N,sites,origin,viewport,scope,initial=False,zero=False,reflow=False):
 s=q['source'];source_state(s,E);c=q['camera'];l=q['layout'];g=q['graphics']
 need(q['theme'] in ('light','dark') and not q['hidden'] and q['writes']==0 and q['documentToken']==N['documentToken'] and q['timeOrigin']==N['timeOrigin'],'current document no writes')
 need(l['viewport']==list(viewport) and l['scroll'][0]==0 and l['root']['scroll'][0]<=l['root']['client'][0] and l['body']['scroll'][0]<=l['body']['client'][0],'no horizontal overflow')
 hd=l['heading'];need(hd['current'] and hd['tag']=='H1' and hd['text']=='LPKF ProtoLaser R4 candidate' and hd['scrollWidth']<=hd['clientWidth'] and all(v['x']>=hd['rect']['x']-.02 and v['right']<=hd['rect']['right']+.02 for v in hd['textRects']),'current source heading range containment')
 a=l['article'];o=l['owner'];d=l['canvas'];need(a['tag']=='ARTICLE' and a['current'] and 'r4-document' in a['className'].split() and o['id']=='r4-doc-frame' and o['current'] and d['id']==DOC and d['current'] and inside(o['rect'],a['rect'],.001),'exact source article and canvas owner')
 if not zero:need(rect(d['rect']) and inside(d['rect'],o['rect'],.001),'current source canvas containment')
 exact(c['rect'],d['rect'],'actual canvas CSS rectangle')
 fs=[f for f in N['frames'] if f['afterOrdinal']<q['ordinal']];need(fs and fs[-1]['ordinal']==g['lastFrame']==c['renderOrdinal'] and g['context']==1 and g['bad']==0 and g['nativeLost'] is c['nativeLost'],'exact current frame record')
 f=fs[-1]
 if c['rect']!=f['rect'] and not zero:
  before=f['flowAfter']['rows'];after=l['flow']['rows']
  need(len(before)==len(after)==1 and before[0]['text']==after[0]['text'],'same current source upstream heading only')
 camera_check(c,s,f,zero,initial,reflow,E)
 b=q['controls'];sel=b['asset'];unavailable=zero or c['nativeLost'];need(sel['id']=='r4-doc-asset' and sel['current'] and sel['value']==s['asset'] and [(o['value'],o['text']) for o in sel['options']]==ASSET_TEXT and sel['disabled'] is unavailable,'current exact source SELECT')
 disabled=unavailable or s['asset']!='physical';p=s['pose']
 for k,title in (('chart','Show detached chart '+('B' if p['display']==0 else 'A')),('reset','Reset detached chart')):
  v=b[k];need(v['current'] and v['id']=='r4-doc-'+k and v['tag']=='BUTTON' and v['disabled']is disabled and v['text']==title and v['pressed'] is None,'actual exact current detached chart button '+k)
 v=b['row'];need(v['current'] and v['id']=='r4-doc-row' and v['tag']=='INPUT' and v['disabled']is disabled and [v['min'],v['max'],v['step'],v['value'],v['valueAsNumber']]==['0','35','1',str(p['row']),p['row']],'actual current exact native detached chart range')
 need(b['labels']['current']and b['labels']['checked']is s['labelOn']and b['labels']['disabled']is unavailable,'canonical source floating label control')
 need([v['view']for v in b['views']]==list(E['views'])and all(v['current']and v['pressed']==str(v['view']==s['view']).lower()and v['disabled']is(unavailable or(s['asset']!='physical'and v['view']not in('overview','front','side','rear')))for v in b['views']),'canonical source view roster')
 if unavailable:need(b['status']==('Native graphics lost; detached chart state retained.'if c['nativeLost']else'Verified current model unavailable.'),'actual current source unavailable status')
 else:
  want=STATUS_TEXT[s['asset']]+' · '+('Cabinet remains sealed and unpowered. Detached chart '+('AB'[p['display']])+', saved row '+str(p['row'])+'. No equipment or process operation.'if s['asset']=='physical'else'Original source geometry shown unchanged.')
  need(b['status']==want,'actual exact current documentary status')
 need(b['result']==(chart_status(E['fixture'],p)if s['asset']=='physical'else'Detached chart readout retained, inactive while inspecting an original asset.'),'actual current original synthetic chart result and blank row semantics')
 label=l['label'];need(label['current'] and label['parent']=='r4-doc-frame' and label['checked'] is s['labelOn'],'current source label owner')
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
  exact([lr['x']-r['x'],lr['y']-r['y']],[sx,sy],'actual exact CSS source label clamp',.016)
  need(all(float(label['style'][k].removesuffix('px'))==float(format(round(v,9),'.6g')) for k,v in (('inlineLeft',sx),('inlineTop',sy))),'actual source inline native CSS clamp serialization')
  label_style_source(label['style'],measured,q['theme'])
  native_label_members(label)

 if s['selected'] is None:selection_stock(q,N)
 else:
  a=s['anchor'];ex=expected(s);v=next(r for r in ex['geometry'] if r['path']==a['path']);need(v['name']==s['selected'] and b['part']==s['selected']+' · '+E['descriptions'].get(v['owner'],'Immutable reference mesh, not a manufacturer measurement.'),'actual selected source owner description')
def frame_camera_check(f,E):
 s=f['source'];M=f['cameraMatrix'];P=f['projection'];r=f['rect'];need(f.get('error')is None and len(M)==len(P)==16 and all(num(v)for v in M+P) and rect(r),'actual completed source frame finite rigid camera without render error')
 q=E['views'][s['view']];exact(s['target'],q['t'],'actual frame exact source orbit target');aspect=r['width']/r['height'];height=q['span']*max(1,1/aspect);width=height*aspect;zoom=P[0]*width/2
 need(.65<=zoom<=6,'actual native frame source zoom')
 ex=[2*zoom/width,0,0,0,0,2*zoom/height,0,0,0,0,-2/(30-.01),0,0,0,-(30+.01)/(30-.01),1];exact(P,ex,'actual frame independently projected named source orthographic frustum')
 V=[M[i*4:i*4+3]for i in range(3)];dot=lambda a,b:sum(x*y for x,y in zip(a,b));exact([dot(a,b)for a in V for b in V],[1,0,0,0,1,0,0,0,1],'actual completed source frame rigid orthonormal camera')
 exact([M[3],M[7],M[11],M[15]],[0,0,0,1],'actual source camera affine frame')
 a,b=V[:2];exact([a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],V[2],'actual frame right-handed source camera')
 d=[x-y for x,y in zip(M[12:15],s['target'])];n=math.sqrt(dot(d,d));need(n>0,'actual frame finite camera radius');exact([x/n for x in d],V[2],'actual frame looks at exact source named target')
def source_clock(N,E):
 need(N['observer']['ordinal']==1 and N['observer']['readyState']=='loading'and N['observer']['article']is N['observer']['canvas']is False and N['contexts']==1 and N['writes']==[] and N['stats']['bad']==0 and len(N['binds'])==1,'actual source bootstrap before DOM, sole actual renderer, no product writes')
 rows=[]
 for k in ('events','frames','arms','raySetups','hits','binds','interventions','themeWrites','digests','blobs','measurements'):
  a=N[k];need(all(x['ordinal']<z['ordinal']and x['time']<=z['time']for x,z in zip(a,a[1:])),'exact native family chronology '+k);rows+=a
 for p in N['paints']:rows+=[p['clear'],*([p['background']]if p['background'] else []),*p['measurements'],*p['ops']]
 for b in N['blobs']:rows+=b['revocations']
 ids=[r['ordinal']for r in rows];need(len(ids)==len(set(ids))and all(type(r['ordinal'])is int and 1<r['ordinal']<N['ordinal']and num(r['time'])and r['documentToken']==N['documentToken']and r['timeOrigin']==N['timeOrigin']and r['url']==N['url']and r['writes']==0 for r in rows),'unique actual source native observation ordinals/current document')
 grant=N['binds'][0];need(grant['canvas']==DOC and grant['context']==1 and grant['currentCanvas']is True,'exact native source renderer lexical grant')
 source_state(grant['source'],E,True);prev=None;initial=grant['source']
 for f in N['frames']:
  s=f['source'];source_state(s,E,False);need(f['scene']==grant['scene']and f['camera']==grant['camera']and f['context']==1 and f['currentCanvas']is True and not f['nativeLost'] and not f['nativeLostAfter']and f['canvas']==DOC and f['theme']in('light','dark') and f['matte']==('e8dfce'if f['theme']=='light'else'302f2d'),'actual exact source frame current renderer/scene/camera theme matte')
  frame_camera_check(f,E);native_frame_viewport(f);need(f['ordinal']<f['afterOrdinal']<N['ordinal']and f['time']<=f['afterTime'] and f['after']['draws']>f['before']['draws'] and f['after']['clears']>f['before']['clears']and f['before']['bad']==f['after']['bad']==0,'actual current native source frame clear and draw completed')
  need(f['source']['roots'].keys()==grant['source']['roots'].keys()and all(f['source']['roots'][k]['uuid']==grant['source']['roots'][k]['uuid']for k in ASSETS) and all(v['uuid']==grant['source']['parts'][k]['uuid']and v['path']==grant['source']['parts'][k]['path']and v['parent']==grant['source']['parts'][k]['parent'] and v['parentPath']==grant['source']['parts'][k]['parentPath'] and v['rootParent']==grant['source']['parts'][k]['rootParent']for k,v in s['parts'].items()),'actual same source root and moving part UUID/path identity')
  if prev:need(prev['afterOrdinal']<f['ordinal']and prev['afterTime']<=f['time']and f['before']['draws']>=prev['after']['draws']and f['before']['clears']>=prev['after']['clears'],'native renderer actual chronological frame ordering')
  prev=f
 need(N['frames']and N['stats']['draws']>=N['frames'][-1]['after']['draws']and N['stats']['clears']>=N['frames'][-1]['after']['clears'],'terminal actual native render ledger')
def interval(N,x,z,key):return [r for r in N[key]if x['ordinal']<r['ordinal']<z['ordinal']]

def same_parts(a,b):
 need(set(a['parts'])==set(b['parts'])==set(PARTS),'actual exact source moving and stationary part roster')
 for k in PARTS:
  for f in ('uuid','name','parent','rootParent','parentPath','path'):need(a['parts'][k][f]==b['parts'][k][f],'actual same native source part '+k+' '+f)
SOURCE_AUTHORITY=('asset','view','active','physical','roots','parts','pose','displayPose','readOnlyChart','moving','motion','serial','generation','target','labelOn','selected','anchor')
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
def chart_frame_check(k,a,z,N,early,value=None,hit=None):
 old=a['source'];new=z['source'];goal=transition(old['pose'],k,value)
 same_parts(old,new);need(new['serial']==old['serial']+1 and new['generation']==old['generation'],'actual exact source chart serial and unchanged generation');need(old['pose']!=goal and new['pose']==new['displayPose']==goal and old['asset']==new['asset']=='physical' and old['view']==new['view'],'actual exact detached chart state transition, same sealed source cabinet')
 bubbles=[q for q in interval(N,a,z,'events') if q['stage']=='bubble' and q['token']==early['token']];need(len(bubbles)==1,'actual same trusted chart trigger completed dispatch');b=bubbles[0]
 fields=('type','id','tag','token','documentToken','timeOrigin','url','targetDocument','targetWindow')
 need(early['phase']==1 and b['phase']==3 and all(early[j]==b[j]for j in fields) and early['trusted']is b['trusted']is early['targetCurrent']is b['targetCurrent']is True and not early['hidden'] and not b['hidden'],'actual exact native chart event provenance')
 source_authority(early['source'],old);source_authority(b['source'],new);ef=event_frame(early,N);bf=event_frame(b,N);source_authority(ef['source'],old,False);source_authority(bf['source'],new)
 need(early['source']['pose']==old['pose'] and b['source']['pose']==goal and b['source']['displayPose']==goal,'actual committed source chart within genuine native event dispatch')
 start=hit['ordinal'] if hit is not None else early['ordinal'];need(early['ordinal']<=start<b['ordinal'],'actual chart trigger before completed event')
 frames=interval(N,a,z,'frames');target=[f for f in frames if f['source']['pose']==goal];need(target and start<target[0]['ordinal']<target[0]['afterOrdinal']<b['ordinal'],'actual first completed current chart render after genuine trigger before committed bubble')
 seen=False
 for f in frames:
  q=f['source'];same_parts(old,q);need(q['active']==old['active'] and q['view']==old['view'] and q['pose']in (old['pose'],goal),'actual exact unchanged source chart owner during each render')
  if q['pose']==goal:source_authority(q,new);seen=True
  else:
   source_authority(q,old,hit is None);need(not seen,'no old source frame after committed detached chart render')
   if hit is not None:need((q['selected'],q['anchor']) in ((old['selected'],old['anchor']),(new['selected'],new['anchor'])),'only actual before or same newly selected owner during pre-command draw')
 return b
def row_event_frame(e,N,x,z,reference):
 source_authority(e['source'],reference);f=event_frame(e,N);source_authority(f['source'],reference)
 A=x['camera'];B=z['camera'];v=e['cameraLease'];G=N['binds'][0];r=e['canvasRect'];fr=f['rect']
 need(e['context']==f['context']==A['context']==B['context']==G['context']==1 and e['nativeLost'] is False and v['scene']==f['scene']==A['scene']==B['scene']==G['scene']and v['camera']==f['camera']==A['camera']==B['camera']==G['camera']and v['renderOrdinal']==f['ordinal'],'actual native saved-row event current exact source scene/camera/context/frame')
 for k,fk in (('matrix','cameraMatrix'),('projection','projection')):exact(v[k],f[fk],'saved-row event exact completed native source optics '+k);exact(v[k],A[k],'actual same before saved-row current source optics '+k);exact(v[k],B[k],'actual same committed saved-row source optics '+k)
 exact(v['inverse'],A['inverse'],'actual row event same validated inverse');exact(v['inverse'],B['inverse'],'actual saved-row commit same inverse')
 need(e['draws']==f['after']['draws']and e['clears']==f['after']['clears'] and e['backing']==f['backingAfter']==A['backing']==B['backing']and e['pixelRatio']==f['pixelRatio']==A['pixelRatio']==B['pixelRatio']==1,'actual saved-row event current completed draw/clear and unchanged native backing/ratio')
 need(rect(r)and all([r[k]for k in ('width','height')]==[c[k]for k in ('width','height')]for c in (fr,A['rect'],B['rect'])),'actual saved-row current positive unchanged native canvas CSS dimensions')
 for c,scroll in ((fr,f['scroll']),(A['rect'],A['scroll']),(B['rect'],B['scroll'])):
  need(all(abs(r[k]+v['scroll'][i]-c[k]-scroll[i])<=1e-8 for i,k in enumerate(('x','y'))),'actual row event exact source viewport solely native document scroll translation')
 return f

def native_row_action(a,x,z,N):
 old=x['source'];new=z['source'];goal=transition(old['pose'],'row',0)
 rows=[v for v in interval(N,x,z,'events') if v['id']=='r4-doc-row' and v['type'] in ('keydown','input','change','keyup')]
 plan=[(t,p)for t in ('keydown','input','change','keyup')for p in ('early','bubble')]
 need([(v['type'],v['stage'])for v in rows]==plan and len({v['token']for v in rows})==4 and all(type(v['token'])is int and v['token']>0 for v in rows),'actual complete native range Home early/bubble sequence')
 need(a['key']=='Home'and a['target']==goal and old['pose']=={'display':1,'row':18} and goal=={'display':1,'row':0} and new['pose']==goal,'exact scoped source chart blank-row Home action')
 complete=[]
 for i,v in enumerate(rows):
  t,stage=plan[i];ref=old if i<3 else new;val=18 if i<2 else 0;rg=v['range']
  need(v['trusted']is v['targetCurrent']is True and v['tag']=='INPUT'and v['phase']==(1 if stage=='early'else 3)and not v['hidden']and v['key']==('Home'if t in ('keydown','keyup')else None)and rg['current']is True and rg['disabled']is False and [rg['min'],rg['max'],rg['step'],rg['value'],rg['valueAsNumber']]==['0','35','1',str(val),val],'actual trusted native source requested Home value remains0 from early input through commit, change and release')
  need(v['documentToken']==x['documentToken']==z['documentToken']and v['timeOrigin']==x['timeOrigin']==z['timeOrigin']and v['url']==x['url']==z['url']and v['writes']==0 and x['time']<=v['time']<=z['time'],'actual native row source same current document clock')
  if i:
   prev=rows[i-1];need(prev['ordinal']<v['ordinal']and prev['time']<=v['time']and (prev['token']==v['token']if i%2 else prev['token']!=v['token']),'actual source sorted unique native range tokens')
  complete.append(row_event_frame(v,N,x,z,ref))
 chart_frame_check('row',x,z,N,rows[2],0)
 first=rows[2];bubble=rows[3]
 fs=interval(N,x,z,'frames');target=[f for f in fs if f['source']['pose']==goal]
 need(target and first['ordinal']<target[0]['ordinal']<target[0]['afterOrdinal']<bubble['ordinal'] and complete[3] is max((f for f in target if f['afterOrdinal']<bubble['ordinal']),key=lambda f:f['ordinal']) and z['camera']['renderOrdinal']==target[-1]['ordinal'],'actual first completed current row0 frame before enabled input bubble and latest terminal current source frame')
 prefix=[f for f in fs if f['source']['pose']==old['pose'] and first['ordinal']<f['ordinal']<target[0]['ordinal']]
 oldframe=complete[2];r=first['canvasRect'];scroll=first['cameraLease']['scroll']
 if oldframe['rect']!=r:
  need(len(prefix)==1 and prefix[0]['rect']==r and prefix[0]['scroll']==scroll and prefix[0]['afterOrdinal']<target[0]['ordinal'],'actual exact one old-row native pure scroll refresh before genuine requested row0 commit')
  source_authority(prefix[0]['source'],old)
 else:need(not prefix,'unchanged actual source current frame needs no old-row refresh')
 for f in [*prefix,*target]:
  need(f['scene']==x['camera']['scene']==z['camera']['scene'] and f['camera']==x['camera']['camera']==z['camera']['camera'] and f['context']==1 and f['cameraMatrix']==x['camera']['matrix']==z['camera']['matrix'] and f['projection']==x['camera']['projection']==z['camera']['projection'] and f['backingAfter']==x['camera']['backing']==z['camera']['backing'] and f['rect']==r and f['scroll']==scroll and f.get('error')is None and f['after']['draws']>f['before']['draws'],'actual row command completed same native source camera and viewport, never a foreign optical or render lease')
 return True
def single_click(rows,id=None,view=None):
 a=[r for r in rows if r['stage']=='early'and r['type']=='click'and r['trusted']is r['targetCurrent']is True and (r['id']==id if id else r['view']==view)and r['tag']=='BUTTON'];need(len(a)==1,'actual one trusted current source-owned button click');return a[0]
def pointer_pair(rows,p):
 a=[r for r in rows if r['stage']=='early'and r['type']in ('pointerdown','pointerup')and r['id']==DOC]
 need(len(a)==2 and [r['type']for r in a]==['pointerdown','pointerup']and a[0]['pointerId']==a[1]['pointerId']and [r['buttons']for r in a]==[1,0]and all(r['trusted']is r['targetCurrent']is r['pointOwnsCanvas']is r['primary']is True and r.get('pointOwner')==DOC and r['button']==0 and r['pointerType']=='mouse'and r['context']==1 and not r['nativeLost']for r in a),'actual native source same trusted current pointer pair')
 need(abs(a[0]['x']-p[0])<=1 and abs(a[0]['y']-p[1])<=1,'actual native source exact planned CSS initial pointer')
 return a
def wheel_current(rows,action,x,z):
 v=[r for r in rows if r['stage']=='early'and r['type']=='wheel'and r['id']==DOC and r['trusted']is r['targetCurrent']is r['pointOwnsCanvas']is True]
 need(len(v)==1 and v[0].get('pointOwner')==DOC and v[0]['delta'][:2]==action['delta']and x['camera']['projection']!=z['camera']['projection'],'actual native source wheel zoom change and exact current canvas hit owner')
 return v[0]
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
 site=sites[1];source_stack_site(rt['stack'],site['raySetup']|{'file':site['file']},origin,'ray.setFromCamera');source_stack_site(h['stack'],site['rayIntersect'],origin,'ray.intersectObject');source_stack_site(h['stack'],site['rayCall']|{'file':site['file']},origin,'ray.intersectObject',1);exact(rt['ndc'],[2*px/r['width']-1,1-2*py/r['height']],'native ray setup projected CSS release')
 v=h['hit'];e=ex['hit'];need(v and e and v['name']==a['mesh']and v['owner']==a['target']and v['effectiveAction']==a['action'],'actual exact native first visible physical owner/action')
 for k in ('name','path','owner','action','effectiveAction','face','distance','world','local','uv','materialIndex'):exact(v[k],e[k],'actual independent source first visible nearest '+k)
 pre=G[a['preGeometry']];need(pre['source']==x['source']and pre['camera']==x['camera'],'native source actual pre-action exact scene geometry');m=next(r for r in pre['meshes']if r['path']==v['path']);need(m['uuid']==v['uuid']and m['name']==v['name'],'actual current source native first-hit mesh UUID/path')
 need(z['source']['selected']==a['mesh']and z['source']['anchor']['uuid']==v['uuid']and z['source']['anchor']['path']==v['path'],'actual exact source selected physical mesh identity')
 exact(z['source']['anchor']['local'],v['local'],'actual source local retained same selected physical anchor')
 if a['action']:chart_frame_check(a['action'],x,z,N,up,hit=h)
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
  need((t or not seen and f['source']['asset']==old['asset'])and all(f['source'][k]==src[k]for k in ('asset','active','roots','pose','view','serial','generation','selected','anchor','parts')),'actual old source redraw only before exact committed current target source frames')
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
 need(all(old['roots'][k]['uuid']==new['roots'][k]['uuid']for k in ASSETS)and new['serial']==old['serial']+2,'actual same preloaded original source roots and synchronous asset+overview transition')
 relevant=[e for e in rows if e['id']=='r4-doc-asset'and e['type']in ('keydown','input','change','keyup')]
 plan=[(k,stage)for k in ('keydown','input','change','keyup')for stage in ('early','bubble')]
 need([(r['type'],r['stage'])for r in relevant]==plan and len({r['token']for r in relevant})==4 and all(type(r['token'])is int and r['token']>0 for r in relevant),'actual complete trusted native SELECT down/input/change/up early and bubble roster')
 for i,r in enumerate(relevant):
  t,stage=plan[i];prior=i<5;value=old['asset']if t=='keydown'else new['asset'];src=old if prior else new;sel=x['controls']['asset']if t=='keydown'else z['controls']['asset']
  need(r['id']==sel['id']=='r4-doc-asset'and r['tag']==sel['tag']=='SELECT'and r['trusted']is r['targetCurrent']is True and r['phase']==(1 if stage=='early'else 3)and r['key']==(key if t in ('keydown','keyup')else None),'actual native trusted owned SELECT key, input, change and completed bubble phase')
  need(r['selected']==sel and sel['current'] is True and sel['disabled'] is False and sel['value']==value and [(o['value'],o['text'])for o in sel['options']]==ASSET_TEXT and all(o['disabled']is False and o['selected']is(o['value']==value)for o in sel['options']),'actual exact selected native option roster at every keyboard stage')
  need(r['source'] is not None and all(r['source'][k]==src[k]for k in ('asset','active','roots','pose','view','serial','generation','selected','anchor')),'actual early change retains old source, synchronous native change bubble and key release own new source')
  need(r['documentToken']==x['documentToken']==z['documentToken']and r['timeOrigin']==x['timeOrigin']==z['timeOrigin']and r['url']==x['url']==z['url']and r['writes']==x['writes']==z['writes']==0 and x['ordinal']<r['ordinal']<z['ordinal']and x['time']<=r['time']<=z['time'],'actual same current source native SELECT document and action clock')
  if i:
   q=relevant[i-1];need(q['ordinal']<r['ordinal']and q['time']<=r['time']and (r['token']==q['token'] if i%2 else r['token']!=q['token']),'actual distinct ordered native source SELECT event tokens')
 asset_frame_check(x,z,relevant,frames)
 return [r['ordinal']for r in relevant]
def native_label_toggle(a,x,z,N):
 old=x['source'];new=z['source'];target=a['target'];need(type(target)is bool and old['labelOn']is not target and new['labelOn']is target and x['controls']['labels']['checked']is old['labelOn']and z['controls']['labels']['checked']is target and not x['controls']['labels']['disabled']and not z['controls']['labels']['disabled'],'actual native current source label checkbox preference')
 keys=('asset','view','active','physical','roots','parts','pose','displayPose','motion','moving','serial','generation','selected','anchor','target')
 need(all(old[k]==new[k]for k in keys)and old['selected']and old['anchor']and not old['moving'],'actual same selected source physical anchor and camera-only label change')
 rows=[q for q in interval(N,x,z,'events')if q['id']=='r4-doc-labels'and q['type']in ('input','change')]
 need([(q['type'],q['stage'])for q in rows]==[('input','early'),('input','bubble'),('change','early'),('change','bubble')] and rows[0]['token']==rows[1]['token']!=rows[2]['token']==rows[3]['token'],'actual native source checkbox exact change lifecycle')
 for i,q in enumerate(rows):
  src=q['source'];need(q['trusted']is q['targetCurrent']is True and q['tag']=='INPUT'and q['phase']==(1 if i%2==0 else 3)and q['checked']is target and src['labelOn']is (target if i==3 else old['labelOn'])and all(src[k]==old[k]for k in keys),'actual checkbox only synchronously commits source preference at change')
 need(all(q['documentToken']==x['documentToken']==z['documentToken']and q['timeOrigin']==x['timeOrigin']==z['timeOrigin']and q['url']==x['url']==z['url']and q['writes']==0 for q in rows),'actual same current native label source document')
 fs=[f for f in interval(N,x,z,'frames')if f['source']['labelOn'] is target];need(fs and rows[2]['ordinal']<fs[0]['ordinal']<fs[0]['afterOrdinal']<rows[3]['ordinal'] and fs[0]['after']['draws']>fs[0]['before']['draws'],'actual source preference redraw before native completion')
 need((target or not z['layout']['label']['visible'])and not interval(N,x,z,'arms'),'actual hidden label without any physical source motion')
def action_check(a,x,z,G,N,E,sites,origin,used):
 k=a['kind'];need(x['ordinal']<z['ordinal']and x['writes']==z['writes']==0,'exact current native source action bracket no product storage')
 rows=interval(N,x,z,'events')
 if k=='ray':ray_check(a,x,z,G,N,E,sites,origin,used)
 elif k=='button':
  early=single_click(rows,'r4-doc-'+a['control'])
  chart_frame_check('next' if a['control']=='chart' else 'reset',x,z,N,early)
 elif k=='row':native_row_action(a,x,z,N)
 elif k=='view':single_click(rows,view=a['target']);need(z['source']['view']==a['target']and x['source']['pose']==z['source']['pose'],'actual source exact named camera only');camera_named(z['camera'],a['target'])
 elif k=='labels':native_label_toggle(a,x,z,N)
 elif k=='asset':
  native_asset_action(a,x,z,rows,N['frames']);camera_named(z['camera'],'overview')
 elif k=='theme':
  single_click(rows,'themeToggle');need(z['theme']==a['target']!=x['theme']and z['source']['pose']==x['source']['pose'],'actual source native site theme only')
  w=interval(N,x,z,'themeWrites');need(len(w)==1 and w[0]['area']=='local'and w[0]['key']=='bts_theme'and w[0]['method']=='setItem'and w[0]['after']==a['target']and 'theme.js' in w[0]['stack'],'actual exact native site theme write only')
 elif k in ('wheel','drag'):
  need(x['source']['pose']==z['source']['pose']and x['source']['active']==z['source']['active'] and not interval(N,x,z,'arms'),'actual native camera gesture without false source physical action')
  if k=='drag':
   v=pointer_pair(rows,a['point']);moves=[r for r in rows if r['stage']=='early'and r['type']=='pointermove'and r['id']==DOC and r['buttons']==1]
   need(len(moves)>=3 and all(r['trusted']is r['targetCurrent']is True and r['pointerId']==v[0]['pointerId']and v[0]['ordinal']<r['ordinal']<v[-1]['ordinal']for r in moves)and math.dist([v[0]['x'],v[0]['y']],[v[-1]['x'],v[-1]['y']])>5 and x['camera']['matrix']!=z['camera']['matrix'],'actual native orthographic drag camera movement')
  else:
   wheel_current(rows,a,x,z)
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


def matte_rgb(theme):return (232,223,206) if theme=='light' else (48,47,45)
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
 e=E['source']['embedded'];need(len(e)==2,'exact two historical source textures')
 refs=[(6296,'d1653dc3d4302922b54e8065b3340e89a47ab0270c8fddc18a970fa849a1b773',61,24,(750,160)),(4304,'7f230148a064d72094775a2a25f2d5839da6791636e8f07b9c08a7a0db3d593f',62,25,(350,140))]
 for v,(n,h,p,m,size) in zip(e,refs):
  b=base64.b64decode(v['base64'],validate=True);need(v['bytes']==len(b)==n and v['sha256']==SHA(b)==h and v['owners']==[dict(name='mesh_'+str(m),path=[p])] and not v['physicalOwners'],'exact immutable original source bitmap bytes and owner')
  with Image.open(io.BytesIO(b))as im:need(im.size==size,'exact original source bitmap dimensions')
 return True
def opaque_row(row):
 return bool(row['material'])and all(not m['transparent']and m['opacity']==1 and m['map']is None for m in row['material'])
def raster_owner(ray,rows,source):
 v=ray['surface'];h=ray['hit']
 if v is None or h is None or h['path']!=v['path']:return None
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
# Exactly two first actual source-only direct overview edge profiles.
# Source center bridges retain their independently established original
# first white cabinet owner, every ordinary matte/dense/material gate
# is unchanged. Neither profile represents a hardware GPU depth/sample
# measurement: independent indexed source geometry and exact current
# actual native raster demonstrate finite alternate source support.
R4_DIRECT_WHITE=(0,1,0);R4_DIRECT_COBALT=(0,1,9);R4_DIRECT_CHARCOAL=(0,1,7)
R4_DIRECT_MATERIALS={
 R4_DIRECT_WHITE:('cabinet_base_envelope',dict(name='Warm pearl white shell',color='e2e5e6',side=2,metalness=.1899999976158142,roughness=.38999998569488525,transparent=False,opacity=1,depthWrite=True,map=None)),
 R4_DIRECT_COBALT:('protolaser_r4_dormant_enclosure_Deep_cobalt_front_band',dict(name='Deep cobalt front band',color='2c75ac',side=2,metalness=.3199999928474426,roughness=.36000001430511475,transparent=False,opacity=1,depthWrite=True,map=None)),
 R4_DIRECT_CHARCOAL:('protolaser_r4_dormant_enclosure_Back_and_plinth_charcoal',dict(name='Back and plinth charcoal',color='293035',side=2,metalness=.20000000298023224,roughness=.44999998807907104,transparent=False,opacity=1,depthWrite=True,map=None))}
R4_DIRECT_V=[.610170085920678,.24406803436827118,.7537395179020142]
R4_DIRECT_MIX={(203,y)for y in range(477,484)}
R4_DIRECT_COPLANAR={(x,438)for x in range(532,544)}|{(530,439),(533,439),(536,437),(536,439),(539,437),(539,439),(542,437),(542,439),(543,439),(543,440),(543,441),(544,438),(542,441),(544,441)}
def r4_direct_scope(s,c,r,label,matte):
 if s.get('asset')!='direct' or s.get('view')!='overview' or s.get('pose')!=ZERO or label is not None or matte!=matte_rgb('light')or not near(c.get('matrix',[])[8:11],R4_DIRECT_V,1e-9):return None
 return 'mix'if (r['x'],r['y'],r['width'],r['height'])==(37,192.515625,301,458)else'coplanar'if (r['x'],r['y'],r['width'],r['height'])==(44.1875,193.3125,664.625,458)else None
def r4_direct_row(row,path):
 n,m=R4_DIRECT_MATERIALS[path]
 return row is not None and tuple(row.get('path',()))==path and row.get('name')==n and row.get('owner')is None and row.get('action')is None and row.get('effectiveAction')is None and row.get('visible')is row.get('ancestorVisible')is True and row.get('material')==[m]
def r4_direct_hit(h,row,faces,N):
 return h and h.get('path')==row['path'] and h.get('name')==row['name']and h.get('owner')is None and h.get('action')is None and h.get('effectiveAction')is None and h.get('face') in faces and h.get('materialIndex')==0 and near(h.get('worldNormal'),N,2e-7)
def r4_direct_ray(q,row,faces,N):
 d=q.get('direction');h=q.get('hit');z=q.get('surface')
 return isinstance(d,list)and len(d)==3 and all(num(v)for v in d) and near([-v for v in d],R4_DIRECT_V,1e-9)and h==z and r4_direct_hit(h,row,faces,N)
def r4_direct_subpoints(pt,r):
 # CSS destination snaps to nearest integer pixel boundaries. Convert
 # device coordinates to exact current source CSS width, not an
 # assumption about the GPU's real anti-alias sample pattern.
 X=math.floor(r['x']+.5);Y=math.floor(r['y']+.5);w=math.floor(r['x']+r['width']+.5)-X;h=math.floor(r['y']+r['height']+.5)-Y
 return [[(pt[0]+.5+dx-X)*r['width']/w,(pt[1]+.5+dy-Y)*r['height']/h]for dx in (-.375,-.125,.125,.375)for dy in (-.375,-.125,.125,.375)]
def r4_direct_mix_pixel(pt,pixel,rows,rs,outer):
 W=rows.get(R4_DIRECT_WHITE);B=rows.get(R4_DIRECT_COBALT)
 if pt not in R4_DIRECT_MIX or pixel!=(106,154,173)or not(r4_direct_row(W,R4_DIRECT_WHITE)and r4_direct_row(B,R4_DIRECT_COBALT))or len(rs)!=17 or len(outer)!=32:return False
 if not r4_direct_ray(rs[0],W,(1,),[0,0,1]):return False
 kinds=['white'if r4_direct_ray(q,W,(1,),[0,0,1])else'cobalt'if r4_direct_ray(q,B,(17,28,62,72),[0,0,1])else None for q in rs[1:]]
 if collections.Counter(kinds)!=collections.Counter({'white':8,'cobalt':8})or not all(r4_direct_ray(q,W,(1,),[0,0,1])for q in outer):return False
 w=source_shader_rgb('e2e5e6',.1899999976158142,.38999998569488525,[0,0,1],R4_DIRECT_V);b=source_shader_rgb('2c75ac',.3199999928474426,.36000001430511475,[0,-1.3435883843274952e-7,.9999999999999909],R4_DIRECT_V)
 return w==(212,209,202)and b==(0,98,143)and all(abs(v-(a+c)/2)<=.5 for v,a,c in zip(pixel,w,b))
def r4_direct_coplanar_pixel(pt,pixel,rows,rs):
 W=rows.get(R4_DIRECT_WHITE);B=rows.get(R4_DIRECT_CHARCOAL)
 if pt not in R4_DIRECT_COPLANAR or pixel!=(21,24,25)or not(r4_direct_row(W,R4_DIRECT_WHITE)and r4_direct_row(B,R4_DIRECT_CHARCOAL))or len(rs)!=17:return False
 for q in rs:
  if not r4_direct_ray(q,W,(2,),[1,0,0]):return False
  lay=q.get('layers')
  if not isinstance(lay,list)or len(lay)<2 or lay[0]!=q['hit']or not r4_direct_hit(lay[1],B,(678,679),[1,0,0]):return False
  a,b=lay[:2]
  if not(num(a.get('distance'))and num(b.get('distance'))and 2.4421322e-8<=b['distance']-a['distance']<=2.4421325e-8):return False
  if not(len(a.get('world',[]))==len(b.get('world',[]))==3 and all(num(v)for v in a['world']+b['world'])and abs(a['world'][0]-.875)<=1e-10 and 1.4901160e-8<=a['world'][0]-b['world'][0]<=1.4901162e-8):return False
  if not near([y-x for x,y in zip(a['world'],b['world'])],[(b['distance']-a['distance'])*v for v in q['direction']],1e-10):return False
 w=source_shader_rgb('e2e5e6',.1899999976158142,.38999998569488525,[1,0,0],R4_DIRECT_V);b=source_shader_rgb('293035',.20000000298023224,.44999998807907104,[1,0,0],R4_DIRECT_V)
 return w==(208,205,197)and b==(22,25,24)and all(abs(v-a)<=1 for v,a in zip(pixel,b))
def r4_direct_bridge_extra(im,points,rows,s,c,r,label,matte):
 profile=r4_direct_scope(s,c,r,label,matte)
 if profile is None:return set()
 allowed=R4_DIRECT_MIX if profile=='mix'else R4_DIRECT_COPLANAR
 rgb0=(106,154,173)if profile=='mix'else(21,24,25)
 pts=sorted(p for p in points if p in allowed and im.getpixel(p)==rgb0)
 if not pts:return set()
 if profile=='mix'and not(im.getpixel((203,475))==im.getpixel((203,485))==(212,209,202)):return set()
 req=[q for p in pts for q in ([ [p[0]+.5-r['x'],p[1]+.5-r['y']] ]+r4_direct_subpoints(p,r))]
 if profile=='mix':req+=r4_direct_subpoints((203,475),r)+r4_direct_subpoints((203,485),r)
 rays=oracle(['--rays-normal'if profile=='mix'else'--layers'],dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=req))
 need(len(rays)==len(req),'exact finite current source direct edge subpixel or original ordered layer witness')
 outer=rays[17*len(pts):]if profile=='mix'else[]
 return {p for j,p in enumerate(pts)if (r4_direct_mix_pixel(p,im.getpixel(p),rows,rays[17*j:17*j+17],outer)if profile=='mix'else r4_direct_coplanar_pixel(p,im.getpixel(p),rows,rays[17*j:17*j+17]))}
# Two finite static stand-foot edge cases demonstrated by current paired
# native light/dark images and separately cast indexed source facets.
R4_STAND=(5,0)
R4_STAND_PROFILES={(209.5,132.296875,1006,736):{(484,672):1,(485,672):4},(37,192.515625,301,458):{(123,498):3,(124,498):6}}
def r4_stand_scope(s,c,r,label,matte):
 if s.get('asset')!='physical'or s.get('view')!='overview'or s.get('pose')!=ZERO or label is not None or matte!=matte_rgb('dark')or not near(c.get('matrix',[])[8:11],R4_DIRECT_V,1e-9):return None
 return R4_STAND_PROFILES.get((r['x'],r['y'],r['width'],r['height']))
def r4_stand_row(row):
 return row is not None and tuple(row.get('path',()))==R4_STAND and row.get('name')=='Detached weighted archive stand foot' and row.get('owner')=='stand' and row.get('action')is None and row.get('effectiveAction')is None and row.get('visible')is row.get('ancestorVisible')is True and row.get('material')==[dict(name='',color='252725',side=0,metalness=.08,roughness=.58,transparent=False,opacity=1,depthWrite=True,map=None)]
def r4_stand_facet(q,row):
 h=q.get('hit');z=q.get('surface');d=q.get('direction')
 if not h or h!=z or h.get('path')!=row['path']or h.get('name')!=row['name']or h.get('owner')!='stand'or h.get('action')is not None or h.get('effectiveAction')is not None or h.get('materialIndex')!=0 or not isinstance(d,list)or len(d)!=3 or not all(num(v)for v in d)or not near([-v for v in d],R4_DIRECT_V,1e-9):return None
 return 'front'if h.get('face')in (44,57,63,66)and near(h.get('worldNormal'),[0,0,1],2e-7)else'top'if h.get('face')==105 and near(h.get('worldNormal'),[0,1,0],2e-7)else None
def r4_stand_pixel(pt,pixel,light,row,rs,profile):
 if pt not in profile or pixel!=light or pixel!=(45,46,44)or not r4_stand_row(row)or len(rs)!=17:return False
 center={(484,672):44,(485,672):105,(123,498):66,(124,498):66}[pt]
 if r4_stand_facet(rs[0],row) is None or rs[0]['hit']['face']!=center:return False
 n=profile[pt]
 if collections.Counter(r4_stand_facet(q,row)for q in rs[1:])!=collections.Counter({'front':16-n,'top':n}):return False
 a=source_shader_rgb('252725',.08,.58,[0,0,1],R4_DIRECT_V);b=source_shader_rgb('252725',.08,.58,[0,1,0],R4_DIRECT_V)
 # The finite observed 3/4-front phase is source-facet supported, not
 # a claim that the independent geometric sampling is actual GPU MSAA.
 return a==(24,23,18)and b==(106,113,120)and all(abs(v-(.75*x+.25*y))<=.5 for v,x,y in zip(pixel,a,b))
def r4_stand_extra(im,points,rows,s,c,r,label,matte,paired):
 profile=r4_stand_scope(s,c,r,label,matte)
 if profile is None or paired is None:return set()
 row=rows.get(R4_STAND)
 if not r4_stand_row(row):return set()
 pts=sorted(p for p in points if p in profile and im.getpixel(p)==paired.getpixel(p)==(45,46,44))
 if not pts:return set()
 camera_named(c,'overview')
 req=[q for p in pts for q in ([[p[0]+.5-r['x'],p[1]+.5-r['y']]]+r4_direct_subpoints(p,r))]
 rays=oracle(['--rays-normal'],dict(asset='physical',pose=s['pose'],view='overview',camera=c,width=r['width'],height=r['height'],points=req))
 need(len(rays)==len(req),'exact finite paired source stand-foot facet witness')
 return {p for j,p in enumerate(pts)if r4_stand_pixel(p,im.getpixel(p),paired.getpixel(p),row,rays[17*j:17*j+17],profile)}
def source_bridge_proof(im,stable,source,c,r,label,matte,rows,paired=None):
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
 rays=oracle(['--rays'],dict(asset=source['asset'],pose=source['pose'],view=source['view'],camera=c,width=r['width'],height=r['height'],points=req))
 need(len(rays)==len(req),'exact independently ray-registered continuous source bridge roster')
 scoped=set()
 if r4_direct_scope(source,c,r,label,matte) is not None:
  for row,path,ids,side in candidates:
   if tuple(row['path'])!=R4_DIRECT_WHITE or not all(raster_owner(rays[i],rows,source)==R4_DIRECT_WHITE for i in ids):continue
   scoped.update(path);scoped.update(p for p,i in side if raster_owner(rays[i],rows,source)==R4_DIRECT_WHITE)
 extra=r4_direct_bridge_extra(im,scoped,rows,source,c,r,label,matte)
 standpts=set()
 if paired is not None and r4_stand_scope(source,c,r,label,matte) is not None:
  for row,path,ids,side in candidates:
   if tuple(row['path'])!=R4_STAND or not all(raster_owner(rays[i],rows,source)==R4_STAND for i in ids):continue
   standpts.update(path);standpts.update(p for p,i in side if raster_owner(rays[i],rows,source)==R4_STAND)
 standextra=r4_stand_extra(im,standpts,rows,source,c,r,label,matte,paired)
 eligible=0;pixels=0;crossPixels=0
 for row,path,ids,side in candidates:
  if not all(raster_owner(rays[i],rows,source)==tuple(row['path'])for i in ids):continue
  eligible+=1;colors=[im.getpixel(p)for p in path];pixels+=len(colors)
  # Native exact background-colored gaps may not split a continuous
  # independently ray-proved opaque surface. Isolated single-pixel AA
  # and local normal/texture shading retain the source-specific support.
  absent=[distance(p,matte)<=3 and not(tuple(row['path'])==R4_STAND and pt in standextra)for pt,p in zip(path,colors)]
  need(not any(a and b for a,b in zip(absent,absent[1:])) and sum(material_color(p,row,matte,source)or ((tuple(row['path'])==R4_DIRECT_WHITE and pt in extra)or(tuple(row['path'])==R4_STAND and pt in standextra))for pt,p,i in zip(path,colors,ids))>=math.ceil(.85*len(colors)),'actual continuous source material silhouette bridge, not disconnected ray markers')
  cross=[(p,im.getpixel(p),i)for p,i in side if raster_owner(rays[i],rows,source)==tuple(row['path'])];crossPixels+=len(cross)
  if cross:need(sum(material_color(p,row,matte,source)or ((tuple(row['path'])==R4_DIRECT_WHITE and pt in extra)or(tuple(row['path'])==R4_STAND and pt in standextra))for pt,p,i in cross)>=math.ceil(.85*len(cross))and sum(distance(p,matte)<=3 and not(tuple(row['path'])==R4_STAND and pt in standextra)for pt,p,i in cross)<=math.floor(.10*len(cross)),'actual independent same source bridge cross-section, not a one-pixel synthetic connector')
 need(eligible>=1 and pixels>=4 and crossPixels>=2,'actual independently reciprocal continuous opaque source silhouette and cross-section')
 return eligible,pixels,crossPixels
def raster_proof(im,clip,x,g,paired=None):
 c=x['camera'];s=x['source'];r=c['rect'];matte=matte_rgb(x['theme']);label=x['layout']['label'];L=label['rect'] if label['visible']else None
 points=[];groups=[]
 for iy in range(1,15):
  for ix in range(1,20):
   X=round(r['x']+r['width']*ix/20);Y=round(r['y']+r['height']*iy/15)
   if L and L['x']-4<=X<=L['right']+4 and L['y']-4<=Y<=L['bottom']+4:continue
   if not (clip[0]+3<=X<clip[2]-3 and clip[1]+3<=Y<clip[3]-3):continue
   P=[(X+dx,Y+dy)for dx,dy in ((0,0),(-2,0),(2,0),(0,-2),(0,2))]
   groups.append((ix,iy,P));points.extend([[u+.5-r['x'],v+.5-r['y']]for u,v in P])
 rays=oracle(['--rays'],dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=points))
 need(len(rays)==len(points),'exact independent current source camera ray lattice')
 rows={tuple(z['path']):z for z in g['meshes']}
 empty=[j for j in range(len(groups))if all(v['surface']is None for v in rays[5*j:5*j+5])]
 extra=[[groups[j][2][0][0]+dx+.5-r['x'],groups[j][2][0][1]+dy+.5-r['y']]for j in empty for dx in range(-2,3)for dy in range(-2,3)]
 rr=oracle(['--rays'],dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=extra))if extra else []
 need(len(rr)==len(extra),'exact independent 25-pixel true matte footprint')
 trueEmpty={j for k,j in enumerate(empty)if all(v['surface']is None for v in rr[25*k:25*k+25])}
 miss=hit=goodMiss=goodHit=0;densePixels=denseGroups=0;seenMiss=set();possibleMiss=set();seenHit=set();owners=set();stable={}
 for j,(ix,iy,P) in enumerate(groups):
  hits=[v['hit']for v in rays[5*j:5*j+5]]
  colors=[im.getpixel(pt)for pt in P];sector=(ix//7,iy//5)
  surfaces=[v['surface']for v in rays[5*j:5*j+5]]
  if j in trueEmpty:
   miss+=1;possibleMiss.add(sector)
   if all(distance(im.getpixel((P[0][0]+dx,P[0][1]+dy)),matte)<=3 for dx in range(-2,3)for dy in range(-2,3)):goodMiss+=1;seenMiss.add(sector)
  elif (owner:=raster_owner(rays[5*j],rows,s)) is not None and all(raster_owner(v,rows,s)==owner for v in rays[5*j:5*j+5]):
   z=rows[owner]
   if opaque_row(z):
    stable[(ix,iy)]=(P[0],z);hit+=1
    if all(material_color(v,z,matte,s)for i,v in enumerate(colors))and sum(material_color(im.getpixel((P[0][0]+dx,P[0][1]+dy)),z,matte,s)for dx in range(-2,3)for dy in range(-2,3))>=21:goodHit+=1;seenHit.add(sector);owners.add(z['name']);densePixels+=25;denseGroups+=1
 need(goodMiss>=math.ceil(.90*miss)and len(seenMiss)>=min(2,len(possibleMiss)),'reciprocal independent source no-hit matte, distributed current actual negative space wherever source predicts it')
 if miss==0:need(hit>=len(groups)*.40,'source-filled view has independent stable opaque projection')
 need(hit>=4 and goodHit>=math.ceil(.60*hit)and len(seenHit)>=2 and len(owners)>=min(2,len({z['name']for _,z in stable.values()})),'reciprocal independent source opaque geometry distributed native contiguous foreground')
 area=im.crop(tuple(clip));n=area.width*area.height;back=sum(distance(p,matte)<=3 for p in area.getdata());fore=sum(distance(p,matte)>3 for p in area.getdata());need(back/n>=.55*goodMiss/len(groups) and fore/n>=.55*goodHit/len(groups),'actual source distributed matte and foreground area, not sparse ray markers')
 bridges,pixels,cross=source_bridge_proof(im,stable,s,c,r,L,matte,rows,paired)
 return dict(matte=goodMiss,foreground=goodHit,owners=len(owners),bridges=bridges,bridgePixels=pixels,bridgeCrossPixels=cross,denseSamplePixels=densePixels,denseSampleGroups=denseGroups)
FONT_PATHS={'twentieth':FONT}
def font_ref(font,text,size,scale):
 f=ImageFont.truetype(FONT_PATHS[font],max(12,round(size*scale)));r=f.getbbox(text);im=Image.new('L',(max(1,r[2]-r[0]+8),max(1,r[3]-r[1]+8)));ImageDraw.Draw(im).text((4-r[0],4-r[1]),text,font=f,fill=255);im=im.point(lambda v:255 if v>=112 else 0);b=im.getbbox();need(b,'pinned font glyph absent '+text);return im.crop(b)
@functools.lru_cache(maxsize=16384)
def template_shape(font,text,size):
 refs=[font_ref(font,text,size,s) for s in [1,2,4]]
 return [(im.width,im.height,sum(v!=0 for v in im.getdata())/(im.width*im.height),{i for i,v in enumerate(im.resize((9,9),Image.Resampling.BOX).getdata()) if v>=72}) for im in refs]
SOURCE_FLOATING_SIGNED={'O':(.86,.13,.13),'b':(.85,.16,.16),'e':(.70,.20,.22),'r':(.82,.14,.14),'h':(.80,.16,.19),'m':(.80,.17,.17)}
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
 best=0.;md=1.;ma=0.;signed=(text not in SOURCE_FLOATING_SIGNED)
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
     if text in SOURCE_FLOATING_SIGNED and aa and bb:
      floor,missing,extra=SOURCE_FLOATING_SIGNED[text]
      signed|=score>=floor and len(bb-aa)/len(bb)<=missing and len(aa-bb)/len(aa)<=extra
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
def small_signed_counter(region,txt,font,size,target,bg):
 # A pinned source letter with a genuine enclosed counter is not a
 # filled block or crossed X. At native small font dimensions the
 # central free interior is measured in the original glyph bounds;
 # require a contiguous true exposed paper core, not just shape IoU.
 if txt not in ('O','o','0'):return True
 d=[t-b for t,b in zip(target,bg)];W,H=region.size
 alpha=[sum((v-b)/c for v,b,c in zip(px,bg,d))/3 for px in region.getdata()]
 def holes(mask):
  w,h=mask.size;empty={(i%w,i//w)for i,v in enumerate(mask.getdata())if not v};out=[]
  while empty:
   start=empty.pop();stack=[start];pts={start}
   while stack:
    x,y=stack.pop()
    for p in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
     if p in empty:empty.remove(p);pts.add(p);stack.append(p)
   if not any(x in (0,w-1)or y in (0,h-1)for x,y in pts):out.append(pts)
  return out
 ref=font_ref(font,txt,size,2);rh=holes(ref)
 if not rh:return True
 for threshold in (.36,.48,.60):
  m=Image.new('L',(W,H));m.putdata([255 if v>=threshold else 0 for v in alpha])
  for lt,rt in ((0,0),(1,0),(0,1),(1,1)):
   if W-lt-rt<3:continue
   z=m.crop((lt,0,W-rt,H));b=z.getbbox()
   if not b:continue
   z=z.crop(b);rw,hh=z.size
   if min(rw,hh)<3:continue
   if txt in ('O','0'):
    # Genuine O's full central support must be empty. X's crossed
    # center cannot pass even if its outer bounds and all metadata match.
    core=[z.getpixel((x,y))for y in range(max(1,round(hh*.33)),min(hh-1,round(hh*.67)+1))for x in range(max(1,round(rw*.33)),min(rw-1,round(rw*.67)+1))]
    if not core or sum(v==0 for v in core)<math.ceil(.65*len(core)):continue
   if txt=='o':
    hh0=holes(z)
    if any(len(h)>=2 and any(abs(x+.5-rw/2)<=1 and abs(y+.5-hh/2)<=1 for x,y in h) for h in hh0):return True
   elif holes(z):return True
 return False
def ink_support(im,box,text,font,size,target,bg,strong_dot=False,chart_dot=False):
 x0,y0,x1,y1=box;need(0<=x0<x1<=im.width and 0<=y0<y1<=im.height and max(abs(a-b) for a,b in zip(target,bg))>=40,'actual glyph crop and contrast')
 pixels=list(im.crop(box).getdata());distance=lambda a,b:max(abs(x-y) for x,y in zip(a,b));strict=sum(distance(v,target)<=45 and distance(v,bg)>=30 for v in pixels);back=sum(distance(v,bg)<=12 for v in pixels)
 need(back>0 and strict<len(pixels)*.94 and small_signed_counter(im.crop(box),text,font,size,target,bg) and member_glyph_fit(im,box,text,font,size,target,bg,strong_dot,chart_dot)[0]=='ok','actual native LCD glyph pinned fit/foreground/background '+text)
 return strict,back


def label_raster(im,x):
 l=x['layout']['label']
 if not l['visible']:return 0
 st=l['style'];bg,col=label_panel_pixels(im,l,x['theme']);size=float(st['fontSize'].removesuffix('px'));n=0
 for m in l['members']:
  if m['char'].isspace():continue
  r=m['rect'];box=(math.floor(r['x']),math.floor(r['y']),math.ceil(r['right']),math.ceil(r['bottom']))
  ink_support(im,box,m['char'],'twentieth',size,col,bg);n+=1
 need(n>=1,'actual selected native source floating label pixels');return n
IMAGE_STATES={
 'light-physical-overview':('physical','overview',ZERO),'light-physical-controls':('physical','controls',ZERO),'light-physical-hood':('physical','hood',ZERO),'light-physical-base':('physical','base',ZERO),'light-physical-flank':('physical','flank',ZERO),
 'light-physical-chart-a':('physical','chart',ZERO),'light-physical-chart-b':('physical','chart',{'display':1,'row':18}),'light-physical-chart-blank':('physical','chart',{'display':1,'row':0}),
 'light-original-direct':('direct','overview',ZERO),'light-original-history':('history','overview',ZERO),
 'dark-physical-overview':('physical','overview',ZERO),'dark-physical-controls':('physical','controls',ZERO),'dark-physical-chart-a':('physical','chart',ZERO),'dark-physical-rear':('physical','rear',ZERO)
}
IMAGE_NAMES=list(IMAGE_STATES)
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
def marker_source_material(row,path,name,color,metal,rough):
 return row is not None and tuple(row['path'])==path and row['name']==name and row['owner']=='chart' and row['visible']is row['ancestorVisible']is True and row['material']==[dict(name='',color=color,side=0,metalness=metal,roughness=rough,transparent=False,opacity=1,depthWrite=True,map=None)]
def marker_pixel_support(im,pt,rayrows,rows,bar,marker):
 # Current source normal is exact +Z for every retained registered
 # sample; independent source shader fixes both marker and substrate.
 # 4×4 rays demonstrate a real mixed geometric source footprint, not
 # the actual GPU sampling pattern. Exact observed three-quarter
 # native color phase is independently validated against both adjacent
 # full native source substrate pixels, never learned from their RGB.
 need(len(rayrows)==19,'exact registered row marker center, two adjacent and sixteen source subrays')
 top,above,below,*sub=rayrows;paper=(5,16)
 def hit(q):
  v=q.get('hit');w=q.get('surface');need(v and w and v['path']==w['path']and v['name']==w['name']and v['worldNormal']==[0,0,1]and v['worldNormal']==w['worldNormal'],'actual exact opaque front +Z source registered marker or substrate')
  p=tuple(v['path']);need(p in rows and rows[p]['name']==v['name']and rows[p]['owner']==v['owner']=='chart','actual exact source current registered marker/backing name/path/owner')
  return p
 if hit(top)!=marker:return False
 back=hit(above)
 if back not in (paper,bar)or hit(below)!=back:return False
 if collections.Counter(hit(q)for q in sub)!=collections.Counter({marker:8,back:8}):return False
 if not all(near(q['direction'],top['direction'],1e-9)for q in rayrows):return False
 V=[-q for q in top['direction']];N=[0,0,1]
 def rgbFor(k):
  m=rows[k]['material'][0];return source_shader_rgb(m['color'],m['metalness'],m['roughness'],N,V)
 active=rgbFor(marker);substrate=rgbFor(back)
 x,y=pt;native=im.getpixel(pt);A=im.getpixel((x,y-1));B=im.getpixel((x,y+1))
 return all(abs(a-c)<=1 and abs(b-c)<=1 and abs(v-(.75*d+.25*c))<=1 for a,b,v,c,d in zip(A,B,native,substrate,active)) and distance(native,substrate)>=10

def registered_marker_scope(x,bar,marker):
 s=x['source'];c=x['camera'];r=c['rect'];p=s['pose']
 return (x['theme']=='light' or x['theme']=='dark'and p['display']==0 and r['y']==192.5)and s['asset']=='physical'and s['view']=='chart'and p['display']in(0,1)and p['row']==18 and [r['x'],r['width'],r['height']]==[37,231,458]and r['y']%1==.5 and c['backing']==[231,458]and c['pixelRatio']==1 and marker==(5,21)and bar==(5,17+p['display'])and s['parts']['marker']['matrix'][13]==1.03

def exact_registered_marker(im,x,g,points,groups,rays,rows,bar,marker,paired=None):
 s=x['source'];c=x['camera'];r=c['rect'];p=s['pose'];L=x['layout']['label']['rect']if x['layout']['label']['visible']else None
 # Only the actually diagnosed first narrow320 row18 A/B source scope.
 if not registered_marker_scope(x,bar,marker):return False
 paper=(5,16);expected=((paper,'One same immutable printed chart surface backing','d8d5c6',0,.92),(bar,'Source fixed printed ink bar R4-EXHIBIT-'+('A'if p['display']==0 else'B'),'2b4e50',0,.86),(marker,'Same passive saved-row marker across the chart','c8933e',.1,.66))
 if not all(marker_source_material(rows.get(k),k,n,col,m,rough)for k,n,col,m,rough in expected):return False
 camera_named(c,'chart');dx,dy=math.floor(r['x']+.5),math.floor(r['y']+.5)
 old=[points[j]for want,ids in groups[15:]for j in ids if want==marker and raster_owner(rays[j],rows,s)==marker]
 if len(old)!=len(set(old)) or len(old)!=12:return False
 native=[(math.floor(u+.5-r['x']+dx),math.floor(v+.5-r['y']+dy))for u,v in old]
 if sorted(u for u,v in native)!=[109,110,111,136,137,138,166,167,168,193,194,195]or len({v for u,v in native})!=1:return False
 if any(not(0<=u<im.width and 1<=v<im.height-1)or L and any(L['x']-1<=u+.5<=L['right']+1 and L['y']-1<=v+.5+j<=L['bottom']+1 for j in (-1,0,1))for u,v in native):return False
 if x['theme']=='dark' and (paired is None or {v for u,v in native}!={426} or not all(im.getpixel((u,v+j))==paired.getpixel((u,v+j))for u,v in native for j in (-1,0,1))):return False
 req=[]
 for u,v in native:
  req.extend([[u+.5-dx,v+.5+j-dy]for j in (0,-1,1)])
  req.extend([[u+.5+a-dx,v+.5+b-dy]for a in (-.375,-.125,.125,.375)for b in (-.375,-.125,.125,.375)])
 rr=oracle(['--rays-normal'],dict(asset='physical',pose=p,view='chart',camera=c,width=r['width'],height=r['height'],points=req))
 if len(rr)!=len(native)*19:return False
 # The original .60 source marker support remains mandatory. This
 # exact alternative independently proves every registered source row
 # candidate including both substrate witness rows.
 return all(marker_pixel_support(im,pt,rr[19*j:19*j+19],rows,bar,marker)for j,pt in enumerate(native))

def chart_pixels(im,x,g,paired=None):
 s=x['source'];p=s['pose'];c=x['camera'];r=c['rect'];rows={tuple(z['path']):z for z in g['meshes']};label=x['layout']['label'];L=label['rect']if label['visible']else None
 bar=tuple(s['parts']['chartA'if p['display']==0 else'chartB']['path']);marker=tuple(s['parts']['marker']['path']);paper=next(k for k,z in rows.items()if z['name']=='One same immutable printed chart surface backing')
 matte=matte_rgb(x['theme']);points=[];index={};groups=[]
 def scan(world,want,radius=2):
  xx,yy,_=project(world,c,r);pts=[(math.floor(xx)+i,math.floor(yy)+j)for i in range(-radius,radius+1)for j in range(-radius,radius+1)];pts=[(u,v)for u,v in pts if r['x']<=u+.5<r['right']and r['y']<=v+.5<r['bottom'] and not (L and L['x']-1<=u+.5<=L['right']+1 and L['y']-1<=v+.5<=L['bottom']+1)]
  ids=[]
  for pt in pts:
   if pt not in index:index[pt]=len(points);points.append(pt)
   ids.append(index[pt])
  groups.append((want,ids))
 # The exact two archived bar widths .108/.156 are metric source
 # geometry in a detached synthetic exhibit only. The same signed
 # probes through both states must be ink/paper on reciprocal source
 # rays, including stable source paper/ink interior and exterior.
 for xoff,want in ((0,bar),(-.065,paper if p['display']==0 else bar),(.065,paper if p['display']==0 else bar),(-.13,paper),(.13,paper)):
  for y in (.98,1.055,1.088):scan([-.85+xoff,y,.1706 if want==bar else .17],want)
 # Exact physical marker is .0018m thick; at narrow canvas CSS it
 # can be subpixel. Independently test actual reciprocal ray centers
 # whenever sufficient native samples exist, never fabricate opacity.
 my=s['parts']['marker']['matrix'][13]
 for u in (-.10,-.035,.035,.10):scan([-.85+u,my,.1726],marker,1)
 need(points and len(groups)==19,'exact finite independent chart raster probe roster')
 rays=oracle(['--rays'],dict(asset=s['asset'],pose=p,view='chart',camera=c,width=r['width'],height=r['height'],points=[[u+.5-r['x'],v+.5-r['y']]for u,v in points]));need(len(rays)==len(points),'exact source current chart ray samples')
 values=[]
 for want,ids in groups:
  occupied=[points[j]for j in ids if raster_owner(rays[j],rows,s)==want];values.append((len(occupied),sum(material_color(im.getpixel(pt),rows[want],matte,s)for pt in occupied)))
 for j in range(0,15,3):
  total=sum(a for a,b in values[j:j+3]);good=sum(b for a,b in values[j:j+3]);need(total>=5 and good>=math.ceil(.80*total),'actual exact archived chart A/B fixed stripe and paper signed width witnesses')
 total=sum(a for a,b in values[15:]);good=sum(b for a,b in values[15:])
 if registered_marker_scope(x,bar,marker):need(total>=3 and exact_registered_marker(im,x,g,points,groups,rays,rows,bar,marker,paired),'actual exact source registered native row marker plus pure adjacent source substrate; no old half-pixel shortcut')
 elif total>=3:need(good>=math.ceil(.60*total),'actual native row marker visible support at independently positioned saved row')
 return True
def paired_native_image(i,x,z,g,pair,root,viewport):
 # The light counterpart is already independently checked in the same
 # case, and is rejoined to its original native PNG and complete static
 # source/camera/geometry bracket here. No pair across cases or runs.
 if pair is None:return None
 j,a,b,h=pair;name=i['name'];s=x['source'];r=x['camera']['rect']
 scope=(name=='dark-physical-overview'and r4_stand_scope(s,x['camera'],r,None,matte_rgb('dark')) is not None)or(name=='dark-physical-chart-a'and registered_marker_scope(x,(5,17),(5,21)))
 need(scope and j['name']=='light'+name[4:] and a['theme']==b['theme']=='light'and x['theme']==z['theme']=='dark','exact finite native paired source view, not arbitrary cross-theme image')
 need(j['before']==a['name']and j['after']==b['name']and j['geometry']==h['name'] and a['ordinal']<h['ordinal']<h['afterOrdinal']<b['ordinal']<x['ordinal'] and a['camera']==b['camera']==h['camera'] and a['source']==b['source']==h['source'] and a['layout']['label']==b['layout']['label'] and a['graphics']==b['graphics'],'exact prior same-case native light source image static chronology')
 need(all(a[k]==x[k]==h[k]==g[k] for k in ('documentToken','timeOrigin','url','writes'))and a['writes']==0 and not a['layout']['label']['visible'] and not x['layout']['label']['visible'],'exact same native document paired source, no overlapping selected label')
 omit={'serial'}if s['view']=='overview'else{'serial','selected','anchor'}
 def fields(v,exclude):return {k:q for k,q in v.items()if k not in exclude}
 need(fields(a['source'],omit)==fields(s,omit)and fields(a['camera'],omit|{'renderOrdinal'})==fields(x['camera'],omit|{'renderOrdinal'})and a['source']['serial']<s['serial'] and a['camera']['renderOrdinal']<x['camera']['renderOrdinal'],'exact paired source pose, scene, native camera optics, backing and translated screen geometry')
 need(h['meshes']==g['meshes'] and h['labels']==g['labels'],'exact same indexed source owners, materials and matrices in both native themes')
 clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])]
 need(j['clip']==i['clip']==clip and j['full']==j['name']+'-viewport.png'and j['model']==j['name']+'-model.png','exact paired original native source image crop')
 f=(root/j['full']).read_bytes();m=(root/j['model']).read_bytes()
 need(len(f)==j['fullBytes']and SHA(f)==j['fullSha'] and len(m)==j['modelBytes']and SHA(m)==j['modelSha'],'exact paired native image original bytes')
 with Image.open(io.BytesIO(f))as full,Image.open(io.BytesIO(m))as crop:
  light=full.convert('RGB');need(light.size==tuple(viewport)and light.crop(tuple(clip)).tobytes()==crop.convert('RGB').tobytes(),'exact paired light native full screenshot and crop')
 return light
def image_check(i,x,z,g,root,viewport,pair=None):
 r=x['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])]
 need(i['clip']==clip and 0<=clip[0]<clip[2]<=viewport[0]and 0<=clip[1]<clip[3]<=viewport[1],'actual exact complete source canvas image crop')
 need(x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']and x['camera']==z['camera']==g['camera']and x['source']==z['source']==g['source']and x['layout']['label']==z['layout']['label']and x['graphics']==z['graphics'],'actual exact source current scene and native draw static screenshot bracket')
 need(x['theme']==z['theme']==i['name'].split('-')[0]and i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png','actual named native current source theme image')
 f=(root/i['full']).read_bytes();m=(root/i['model']).read_bytes();need(len(f)==i['fullBytes']and SHA(f)==i['fullSha']and len(m)==i['modelBytes']and SHA(m)==i['modelSha'],'actual exact native full and model PNG bytes')
 with Image.open(io.BytesIO(f))as native,Image.open(io.BytesIO(m))as model:
  im=native.convert('RGB');mi=model.convert('RGB');need(im.size==tuple(viewport)and im.crop(tuple(clip)).tobytes()==mi.tobytes()and mi.size==(clip[2]-clip[0],clip[3]-clip[1]),'actual retained source model exact crop from viewport')
  paired=paired_native_image(i,x,z,g,pair,root,viewport)
  counts=raster_proof(im,clip,x,g,paired);counts['glyphs']=label_raster(im,x)
  if x['source']['asset']=='physical' and x['source']['view']=='chart':chart_pixels(im,x,g,paired)
 s=x['source'];need((s['asset'],s['view'],s['pose'])==IMAGE_STATES[i['name']],'actual exact named source asset, view and dry posture')
 if i['name']in('light-physical-controls','dark-physical-controls','light-physical-hood','light-physical-flank'):need(counts['glyphs']>0,'actual selected passive source control label pixels')
 return counts
def source_digest_check(N,E,sites,origin,dist):
 pins=E['pins'];want={pins['direct']['bytes']:pins['direct']['sha'],pins['history']['bytes']:pins['history']['sha'],pins['history']['rawBytes']:pins['history']['rawSha'],pins['chart']['bytes']:pins['chart']['sha'],pins['solver']['bytes']:pins['solver']['sha']}
 d=N['digests'];need(len(d)==5 and {p['bytes']:p['sha256']for p in d}==want and len({p['bytes']for p in d})==5,'actual exact original raw/compressed/decoded source digest bytes before parser')
 for p in d:
  url,line,col=stack_first(p['stack'],origin,'SubtleCrypto.digest');src=(dist/sites[0]['file'].lstrip('/')).read_text().split('\n');need(0<=line<len(src),'actual native original digest source line');raw=src[line].encode('utf-16-le');prefix=raw[:2*col].decode('utf-16-le');suffix=raw[2*col:].decode('utf-16-le');call=(prefix+suffix);starts=[len(call[:m.start()].encode('utf-16-le'))//2 for m in re.finditer(r'crypto\.subtle\.digest\([\x22\x27]SHA-256[\x22\x27],',call)];need(any(v<=col<v+len('crypto.subtle.digest(')for v in starts),'actual exact independent native SHA-256 lexical source call');need(url==origin+sites[0]['file']and p['algorithm']=='SHA-256'and p['ordinal']<p['afterOrdinal']<N['binds'][0]['ordinal']and p['time']<=p['afterTime'],'actual original source native SHA-256 completion before first source renderer')
 need(next(p for p in d if p['bytes']==pins['history']['bytes'])['afterOrdinal']<next(p for p in d if p['bytes']==pins['history']['rawBytes'])['ordinal'],'actual compressed original admitted before decoded native source digest')
 for b in N['blobs']:
  expected=pins['solver']['bytes'] if b['type']=='text/javascript' else pins['history']['rawBytes'];need(next(p for p in d if p['bytes']==expected)['afterOrdinal']<b['ordinal']<N['binds'][0]['ordinal'],'actual exact checked source byte admission before original solver or historical image creation')
# Immutable first natural actual: all four browser captures and strict
# genuinely failed on requested Home source range being re-read after
# native document scroll refresh. Source V2 old raw may not be replaced
# with rebuilt V3 output or retrospectively treated as a native pass.
OLD_RUN=53201584375;OLD_HEAD='7b7160ee0e5831cdcde3f14ef6112208b8df21dc';OLD_BRANCH='equipment/qa-04-10-protolaser-physical-first-961679';OLD_SOURCE='961679f70ada26998b98a312eaf16f537bc6d097';OLD_SOURCE_TREE='0750e20b7353b28345d0fd1465e9868da50ac206';OLD_QA_TREE='aac5dc5d4f7c922779628186060a34174880170a'
OLD_EXPECTED=json.loads("{\"run\":{\"id\":53201584375,\"head_sha\":\"7b7160ee0e5831cdcde3f14ef6112208b8df21dc\",\"head_branch\":\"equipment/qa-04-10-protolaser-physical-first-961679\",\"event\":\"push\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_attempt\":1,\"workflow_id\":477138319,\"run_number\":1},\"jobs\":[{\"id\":164749723266,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53201584375,\"head_sha\":\"7b7160ee0e5831cdcde3f14ef6112208b8df21dc\",\"head_branch\":\"equipment/qa-04-10-protolaser-physical-first-961679\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved ProtoLaser R4 candidate source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"failure\"},{\"number\":12,\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":23,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":24,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":25,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":26,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":27,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]},{\"id\":164749723289,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53201584375,\"head_sha\":\"7b7160ee0e5831cdcde3f14ef6112208b8df21dc\",\"head_branch\":\"equipment/qa-04-10-protolaser-physical-first-961679\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved ProtoLaser R4 candidate source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"failure\"},{\"number\":12,\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":23,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":24,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":25,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":26,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":27,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]},{\"id\":164749723422,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53201584375,\"head_sha\":\"7b7160ee0e5831cdcde3f14ef6112208b8df21dc\",\"head_branch\":\"equipment/qa-04-10-protolaser-physical-first-961679\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved ProtoLaser R4 candidate source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"failure\"},{\"number\":12,\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":23,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":24,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":25,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":26,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":27,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]},{\"id\":164749722968,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53201584375,\"head_sha\":\"7b7160ee0e5831cdcde3f14ef6112208b8df21dc\",\"head_branch\":\"equipment/qa-04-10-protolaser-physical-first-961679\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved ProtoLaser R4 candidate source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"failure\"},{\"number\":12,\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":23,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":24,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":25,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":26,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":27,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]},{\"id\":164751820639,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53201584375,\"head_sha\":\"7b7160ee0e5831cdcde3f14ef6112208b8df21dc\",\"head_branch\":\"equipment/qa-04-10-protolaser-physical-first-961679\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved ProtoLaser R4 candidate source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":12,\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Exact current first natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"failure\"},{\"number\":14,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":25,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":26,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":27,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":28,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":29,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]}],\"artifacts\":[{\"id\":18426432143,\"name\":\"protolaser-physical-desktop\",\"size_in_bytes\":1297076,\"digest\":\"sha256:0f00065edd1bc76b8d794137d0bf6e4fa30fae7e40be0f4262df71b92da346fe\",\"workflow_run\":{\"id\":53201584375,\"head_sha\":\"7b7160ee0e5831cdcde3f14ef6112208b8df21dc\",\"head_branch\":\"equipment/qa-04-10-protolaser-physical-first-961679\"}},{\"id\":18426626690,\"name\":\"protolaser-physical-narrow_320\",\"size_in_bytes\":1083447,\"digest\":\"sha256:bca8a52e021d3e939197909c826b6bcc181fde2b708e43af1f704a5c0f8e2bed\",\"workflow_run\":{\"id\":53201584375,\"head_sha\":\"7b7160ee0e5831cdcde3f14ef6112208b8df21dc\",\"head_branch\":\"equipment/qa-04-10-protolaser-physical-first-961679\"}},{\"id\":18426067968,\"name\":\"protolaser-physical-narrow_390\",\"size_in_bytes\":1155020,\"digest\":\"sha256:e37c3d0c18db6a4b03b4a3e6b1c484ec1690377d328d31fc37f2f7bf0f640792\",\"workflow_run\":{\"id\":53201584375,\"head_sha\":\"7b7160ee0e5831cdcde3f14ef6112208b8df21dc\",\"head_branch\":\"equipment/qa-04-10-protolaser-physical-first-961679\"}},{\"id\":18425109703,\"name\":\"protolaser-physical-narrow_768\",\"size_in_bytes\":1499886,\"digest\":\"sha256:cea6fe478ba0b77e6018851a91cce8c75799243dea5ff4828918bb161cc1b548\",\"workflow_run\":{\"id\":53201584375,\"head_sha\":\"7b7160ee0e5831cdcde3f14ef6112208b8df21dc\",\"head_branch\":\"equipment/qa-04-10-protolaser-physical-first-961679\"}},{\"id\":18426039578,\"name\":\"protolaser-physical-strict-union\",\"size_in_bytes\":385664,\"digest\":\"sha256:f4e2df1308a6a9e45547b4b16c4d1641054190394f636cdbc3159ec9f74185c7\",\"workflow_run\":{\"id\":53201584375,\"head_sha\":\"7b7160ee0e5831cdcde3f14ef6112208b8df21dc\",\"head_branch\":\"equipment/qa-04-10-protolaser-physical-first-961679\"}}]}")
OLD_COUNTS=json.loads("{\"desktop\":{\"statusSHA\":\"cc34c3425efbcbbf5292b565dca5eb6e46e15237e2d221561dc2ad94edf59054\",\"captureSHA\":\"7abc2341109ba2f44af117561f32fe50939f98ac174af8f3438275848f1f3c84\",\"snapshots\":39,\"geometry\":15,\"actions\":12,\"images\":7,\"measurements\":20,\"frames\":24,\"events\":141,\"lastSnapshot\":479,\"terminalNative\":4082,\"rowOrdinals\":[480,481,482,487,488,489,491,492],\"rowTokens\":[73,73,74,74,75,75,77,77],\"oldY\":132.296875,\"newY\":-741.703125,\"scrollBefore\":[0,595],\"scrollAfter\":[0,1469],\"frameOrdinals\":[[483,484],[485,486]],\"draws\":[[1499,1522],[1522,1545]],\"serials\":[8,8,8,9,9,9,9,9],\"lastFrameWidth\":1006,\"backing\":[1006,736]},\"narrow_320\":{\"statusSHA\":\"67275669f62e00bf0669d31ee38a0159b11a600ff421bf3aa69d623e55246216\",\"captureSHA\":\"dc4b30bea50a68b89a3b75854e34efe1e629c323c350d6fbdfdcc7287ac6251b\",\"snapshots\":35,\"geometry\":15,\"actions\":10,\"images\":7,\"measurements\":32,\"frames\":26,\"events\":116,\"lastSnapshot\":462,\"terminalNative\":4081,\"rowOrdinals\":[464,465,466,475,476,477,478,479],\"rowTokens\":[61,61,62,62,63,63,64,64],\"oldY\":192.5,\"newY\":-1401.5,\"scrollBefore\":[0,986],\"scrollAfter\":[0,2580],\"frameOrdinals\":[[467,468],[471,472]],\"draws\":[[1846,1867],[1867,1888]],\"serials\":[8,8,8,9,9,9,9,9],\"lastFrameWidth\":231,\"backing\":[231,458]},\"narrow_390\":{\"statusSHA\":\"70d5c4fba9ce38b9a8878aad8d6de1cbf8a575e4d2a884667ff3566bb775b5cc\",\"captureSHA\":\"6963f3798a487cca977857b5c13fdf0ab2b00931dc2d58a9ad30725e8e722e01\",\"snapshots\":35,\"geometry\":15,\"actions\":10,\"images\":7,\"measurements\":28,\"frames\":26,\"events\":116,\"lastSnapshot\":458,\"terminalNative\":4077,\"rowOrdinals\":[460,461,462,471,472,473,474,475],\"rowTokens\":[61,61,62,62,63,63,64,64],\"oldY\":192.515625,\"newY\":-1177.484375,\"scrollBefore\":[0,810],\"scrollAfter\":[0,2180],\"frameOrdinals\":[[463,464],[467,468]],\"draws\":[[1722,1743],[1743,1764]],\"serials\":[8,8,8,9,9,9,9,9],\"lastFrameWidth\":301,\"backing\":[301,458]},\"narrow_768\":{\"statusSHA\":\"f18d6b810933a691a8ebc9f9eee707c9d9bffe68d9d1d7e061d56b48d9dcb45b\",\"captureSHA\":\"9536bfd8d589dbd2a3a2f4907b925073d64272dff6859a55a0780f1259465d55\",\"snapshots\":35,\"geometry\":15,\"actions\":10,\"images\":7,\"measurements\":16,\"frames\":22,\"events\":115,\"lastSnapshot\":441,\"terminalNative\":4049,\"rowOrdinals\":[442,443,444,449,450,451,453,454],\"rowTokens\":[59,59,60,60,61,61,63,63],\"oldY\":193.3125,\"newY\":-704.6875,\"scrollBefore\":[0,467],\"scrollAfter\":[0,1365],\"frameOrdinals\":[[445,446],[447,448]],\"draws\":[[1416,1439],[1439,1462]],\"serials\":[8,8,8,9,9,9,9,9],\"lastFrameWidth\":664.625,\"backing\":[664,458]}}")
OLD_COMMON={
 'source-pins.json':(21875,'19991075d68852f48f5c07b14b3f52c3520095402a136649124e3fe0fb6353cb'),
 'oracle.json':(212501,'430ece84ed444cc0dd4780e58941006f2082e6fd435fe0b934b0b08eb1fc66fd'),
 'oracle22.json':(212501,'430ece84ed444cc0dd4780e58941006f2082e6fd435fe0b934b0b08eb1fc66fd'),
 'sites.json':(26601,'c374a5c3e7e1c280529f745eac14f63fae8cae110e1a1c7f7cb322d882f85a07'),
 'compiled-manifest.json':(14653,'928298026fc143113a9a9d8687c2879ad189047d155b1cce2b347bf3ac9fed82'),
 'lineage.json':(786,'efb16d1a7bdf606112622560c50ac4d9f66ae841a5f145635041abb394485baf')
}
def prior_values(run,jobs,arts):
 rk=('id','head_sha','head_branch','event','status','conclusion','run_attempt','workflow_id','run_number')
 jk=('id','name','status','conclusion','run_id','head_sha','head_branch','run_attempt')
 sk=('number','name','status','conclusion');ak=('id','name','size_in_bytes','digest')
 need(jobs['total_count']==len(jobs['jobs'])==5 and arts['total_count']==len(arts['artifacts'])==5,'exact five immutable prior official jobs and artifacts')
 return {'run':{k:run[k]for k in rk},'jobs':sorted([{**{k:j[k]for k in jk},'steps':[{k:s[k]for k in sk}for s in j['steps']]}for j in jobs['jobs']],key=lambda q:q['name']),'artifacts':sorted([{**{k:a[k]for k in ak},'workflow_run':{k:a['workflow_run'][k]for k in ('id','head_sha','head_branch')}}for a in arts['artifacts']],key=lambda q:q['name'])}
def prior_metadata(root):
 v=prior_values(*(read(root/f)for f in ('run.json','jobs.json','artifacts.json')))
 need(v==OLD_EXPECTED,'exact immutable first official four capture RED and strict RED original artifact roster')
 return dict(run=OLD_RUN,head=OLD_HEAD,branch=OLD_BRANCH,conclusion='failure',captureConclusion='failure',strictConclusion='failure',receipt=SHA(json.dumps(v,sort_keys=True,separators=(',',':')).encode()))
def prior_row_failure(c,case):
 N=c['native'];o=OLD_COUNTS[case];s=c['snapshots'][-1]
 need([len(c[k])for k in ('snapshots','geometry','actions','images')]==[o[k]for k in ('snapshots','geometry','actions','images')]and [len(N[k])for k in ('measurements','frames','events')]==[o[k]for k in ('measurements','frames','events')]and s['name']=='chart-blank:before'and s['ordinal']==o['lastSnapshot']and N['ordinal']==o['terminalNative'] and s['source']['pose']==s['source']['displayPose']=={'display':1,'row':18} and s['controls']['row']['valueAsNumber']==18,'exact historical partial capture terminal before actual source defect, never completed')
 need(len(N['arms'])==len(N['hits'])==len(N['raySetups'])==4 and len(N['paints'])==7 and len(N['digests'])==5 and len(N['blobs'])==3 and N['writes']==N['themeWrites']==[] and len(c['transport']['requests'])==32 and c['transport']['bodies']=={},'exact historical partial native ledger without falsely complete response body flush')
 e=[r for r in N['events'] if r['id']=='r4-doc-row'and r['type']in ('keydown','input','change','keyup')]
 plan=[(t,stage)for t in ('keydown','input','change','keyup')for stage in ('early','bubble')]
 need([(r['type'],r['stage'])for r in e]==plan and [r['ordinal']for r in e]==o['rowOrdinals']and [r['token']for r in e]==o['rowTokens'] and [r['source']['serial']for r in e]==o['serials'],'exact eight original native range Home event and token chronology')
 for i,r in enumerate(e):
  z=r['range'];p=r['source'];want=0 if i==2 else 18
  need(r['trusted']is r['targetCurrent']is True and r['phase']==(1 if i%2==0 else 3)and r['tag']=='INPUT'and not r['hidden'] and z['current']is True and z['disabled']is False and (z['min'],z['max'],z['step'])==('0','35','1')and z['value']==str(want)and z['valueAsNumber']==want and r['key']==('Home'if i in(0,1,6,7)else None),'actual trusted original native Home requested row0 reverted18 before input completion')
  need(p['active']==s['source']['active']and p['pose']==p['displayPose']=={'display':1,'row':18}and p['lastFrame']['y']==(o['oldY']if i<3 else o['newY']),'exact original source failed unchanged committed row and actual translated CSS lease')
 f=[q for q in N['frames'] if q['ordinal']>s['ordinal']]
 need([[q['ordinal'],q['afterOrdinal']]for q in f]==o['frameOrdinals'] and e[2]['ordinal']<f[0]['ordinal']<f[0]['afterOrdinal']<f[1]['ordinal']<f[1]['afterOrdinal']<e[3]['ordinal'] and [[q['before']['draws'],q['after']['draws']]for q in f]==o['draws'],'exact original two native old-row source renders after trusted request before input bubble')
 need(s['camera']['scroll']==o['scrollBefore'] and s['camera']['rect']['y']==o['oldY'] and s['camera']['rect']['width']==o['lastFrameWidth']and s['camera']['backing']==o['backing'] and o['oldY']+o['scrollBefore'][1]==o['newY']+o['scrollAfter'][1],'exact historical genuine focus-scroll document translation')
 for q in f:
  need(q['scroll']==o['scrollAfter']and q['rect']['y']==o['newY']and q['backingAfter']==s['camera']['backing'] and q['cameraMatrix']==s['camera']['matrix'] and q['projection']==s['camera']['projection'] and q['source']['pose']==q['source']['displayPose']=={'display':1,'row':18}and q['source']['active']==s['source']['active'],'actual old source kept same camera/pose/owner through failed native range action')
 return True
def prior_zip(root):
 need({p.name for p in root.glob('*.zip')}=={a['name']+'.zip'for a in OLD_EXPECTED['artifacts']},'exact five immutable original official first raw ZIPs')
 oldLine=dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=OLD_SOURCE,sourceTree=OLD_SOURCE_TREE,qa=OLD_HEAD,qaTree=OLD_QA_TREE,qaPaths=sorted(['.github/workflows/equipment-04-10-protolaser-physical-native.yml']+['scripts/equipment-models/04-10-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]))
 for a in OLD_EXPECTED['artifacts']:
  name=a['name'];raw=(root/(name+'.zip')).read_bytes();need(len(raw)==a['size_in_bytes']and 'sha256:'+SHA(raw)==a['digest'],'exact immutable original official first raw artifact bytes')
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   names=z.namelist();strict=name=='protolaser-physical-strict-union'
   need(len(names)==len(set(names))==(33 if strict else 52)and all(n and not n.startswith('/')and '..'not in n.split('/')for n in names) and z.testzip()is None,'exact immutable original historical ZIP roster and CRC')
   def get(f):return json.loads(z.read(f),object_pairs_hook=unique_pairs)
   for f,v in OLD_COMMON.items():
    b=z.read(f);need((len(b),SHA(b))==v,'exact original historical source/compiled raw common input, never substituted V3 '+f)
   need(get('lineage.json')==oldLine and z.read('oracle.json')==z.read('oracle22.json'),'exact predecessor approved source and original failed QA lineage')
   for q in get('compiled-manifest.json')['files']:
    f='raw/'+q['path'].lstrip('/');b=z.read(f);need(len(b)==q['bytes']and SHA(b)==q['sha256'],'exact immutable old original compiled source body '+f)
   for f in ('source22.tap','source24.tap'):
    t=z.read(f).decode();need(re.search(r'^# tests 20$',t,re.M)and re.search(r'^# pass 20$',t,re.M)and re.search(r'^# fail 0$',t,re.M),'actual old source regression not current acceptance')
   need(get('scan22-selftest.json')==get('scan24-selftest.json')=={'positive':5,'negative':79}and get('browser-selftest.json')=={'positive':4,'negative':15}and get('union-selftest.json')=={'positive':58,'negative':128},'exact original historical modeled prerequisites')
   if strict:
    need(z.read('union.json')==b'','exact original historical strict RED, no manufactured aggregate')
    j=get('jobs.json');rows=j['jobs'];old={q['name']:q for q in OLD_EXPECTED['jobs']};need(j['total_count']==len(rows)==5 and {q['name']for q in rows}==set(old),'exact old strict retained preterminal job roster')
    for q in rows:
     e=old[q['name']];need(q['id']==e['id']and q['head_sha']==OLD_HEAD and q['head_branch']==OLD_BRANCH and q['run_id']==OLD_RUN and q['run_attempt']==1,'actual historical official strict job identity')
     need((q['status'],q['conclusion'])==('in_progress',None)if q['name']=='strict-union'else(q['status'],q['conclusion'])==('completed','failure'),'exact all four historical captured failure, strict in progress')
    continue
   inv=get('artifact-inventory.json');files=inv['files'];actual={q.filename for q in z.infolist()if not q.is_dir()and q.filename!='artifact-inventory.json'};r=get('runner.json');case=name.removeprefix('protolaser-physical-')
   need(actual==set(files)and inv['runner']==r and r['GITHUB_RUN_ID']==str(OLD_RUN)and r['GITHUB_SHA']==OLD_HEAD and r['GITHUB_REF']=='refs/heads/'+OLD_BRANCH and r['GITHUB_RUN_ATTEMPT']=='1'and r['QA_CASE']==case,'exact old original partial native runner and complete partial inventory')
   for f,v in files.items():
    b=z.read(f);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact old native partial captured member '+f)
   need(get('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=OLD_HEAD,ref='refs/heads/'+OLD_BRANCH),'actual retained original first isolated native push')
   st=get('status.json');c=get('capture.json');o=OLD_COUNTS[case]
   need(SHA(z.read('status.json'))==o['statusSHA']and SHA(z.read('capture.json'))==o['captureSHA']and st['case']==case and st['revision']==OLD_HEAD and st['pageerrors']==[] and "self.row('Home','chart-blank',dict(display=1,row=0))"in st['error'] and 'Timeout 60000ms exceeded' in st['error'] and c['case']==case and c['revision']==OLD_HEAD,'actual exact first source-row failure never green')
   prior_row_failure(c,case)
 return True
def prior_history(root,common):
 v=prior_metadata(root);need(v==read(common/'prior-first-verified.json'),'exact independent first original official historical metadata receipt');prior_zip(root);return v

# Exact second official partial source success without completed browser or strict qualification.
SECOND_RUN=53205004642;SECOND_HEAD='2741403fde2ebe40a24a0e8ba02b77295435b0be';SECOND_TREE='63201c72a16856aee52cdd961cdaff0cda9257f8';SECOND_BRANCH='equipment/qa-04-10-protolaser-physical-second-6ae5c0'
SECOND_MARK=dict(run=SECOND_RUN,head=SECOND_HEAD,branch=SECOND_BRANCH,source=SOURCE,sourceTree=SOURCE_TREE,qaTree=SECOND_TREE,conclusion='failure',captureRed=4,strictRed=True,failedCaptureStep=12,failedStrictStep=15,nativeQualified=False,reason='all four genuine row0 and history source commits retained, browser historical-status readiness typo timed out before completed native capture or response-body flush')
SECOND_EXPECTED=json.loads("{\"run\":{\"id\":53205004642,\"head_sha\":\"2741403fde2ebe40a24a0e8ba02b77295435b0be\",\"head_branch\":\"equipment/qa-04-10-protolaser-physical-second-6ae5c0\",\"status\":\"completed\",\"conclusion\":\"failure\",\"event\":\"push\",\"run_attempt\":1,\"path\":\".github/workflows/equipment-04-10-protolaser-physical-native.yml\",\"workflow_id\":477138319},\"jobs\":[{\"id\":164760538294,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53205004642,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact second natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved ProtoLaser R4 candidate source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Preserve exact original first official failed source history metadata\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":12},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":26},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":27},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":28},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":29}]},{\"id\":164760538026,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53205004642,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact second natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved ProtoLaser R4 candidate source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Preserve exact original first official failed source history metadata\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":12},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":26},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":27},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":28},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":29}]},{\"id\":164760538283,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53205004642,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact second natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved ProtoLaser R4 candidate source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Preserve exact original first official failed source history metadata\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":12},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":26},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":27},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":28},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":29}]},{\"id\":164760538250,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53205004642,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact second natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved ProtoLaser R4 candidate source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Preserve exact original first official failed source history metadata\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":12},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":26},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":27},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":28},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":29}]},{\"id\":164762516532,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53205004642,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved ProtoLaser R4 candidate source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Preserve exact original first official failed source history metadata\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Retain five immutable original official first failed source artifacts\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Exact current second natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":15},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":16},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":29},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":30},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":31},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":32},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":33}]}],\"artifacts\":[{\"id\":18427768254,\"name\":\"protolaser-physical-desktop\",\"size_in_bytes\":1552773,\"digest\":\"sha256:3f7a0dd9c26ba8efcfc5c9a3dc0767a62e2bbc85e4c233a019b8bf3822bd0d55\",\"expired\":false,\"workflow_run\":{\"id\":53205004642,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-04-10-protolaser-physical-second-6ae5c0\",\"head_sha\":\"2741403fde2ebe40a24a0e8ba02b77295435b0be\"}},{\"id\":18427643512,\"name\":\"protolaser-physical-narrow_320\",\"size_in_bytes\":1266874,\"digest\":\"sha256:4d08ba985ac27c621ddeedeadc070b714ab2f9ae07454903044fe17c0195676f\",\"expired\":false,\"workflow_run\":{\"id\":53205004642,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-04-10-protolaser-physical-second-6ae5c0\",\"head_sha\":\"2741403fde2ebe40a24a0e8ba02b77295435b0be\"}},{\"id\":18427328554,\"name\":\"protolaser-physical-narrow_390\",\"size_in_bytes\":1360794,\"digest\":\"sha256:dc9ddcddb074c57db49eeffeec994c7ddc6b76817efaa50082899c2092debcf7\",\"expired\":false,\"workflow_run\":{\"id\":53205004642,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-04-10-protolaser-physical-second-6ae5c0\",\"head_sha\":\"2741403fde2ebe40a24a0e8ba02b77295435b0be\"}},{\"id\":18427808743,\"name\":\"protolaser-physical-narrow_768\",\"size_in_bytes\":1808029,\"digest\":\"sha256:3cbc664fb3d8e90a0b755988894531cda3d64875cd20f34b8fbaa571d2c7e432\",\"expired\":false,\"workflow_run\":{\"id\":53205004642,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-04-10-protolaser-physical-second-6ae5c0\",\"head_sha\":\"2741403fde2ebe40a24a0e8ba02b77295435b0be\"}},{\"id\":18428620413,\"name\":\"protolaser-physical-strict-union\",\"size_in_bytes\":5744376,\"digest\":\"sha256:e3fc26c1adef55d411732341c4e666eba805e6bf5374d2c4cf7e35ab0cb30df2\",\"expired\":false,\"workflow_run\":{\"id\":53205004642,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-04-10-protolaser-physical-second-6ae5c0\",\"head_sha\":\"2741403fde2ebe40a24a0e8ba02b77295435b0be\"}}]}")
SECOND_COUNTS=json.loads("{\"narrow_768\":{\"statusSHA\":\"baa31c590378753a958a37bb4e966d4d741d3e40c0900668a6d8b8a812b44f65\",\"captureSHA\":\"edbdd430ebf3e6c67620252cb4976be2f3fe1f3ed4ce204eaa522e8b82bf47cc\",\"counts\":{\"snapshots\":51,\"geometry\":22,\"actions\":16,\"images\":9},\"native\":{\"events\":170,\"frames\":31,\"measurements\":22},\"rowOrdinals\":[443,444,445,450,451,452,453,454],\"rowTokens\":[60,60,61,61,62,62,63,63],\"rowFrames\":[[446,447],[448,449]],\"historyOrdinals\":[557,558,559,560,561,566,567,568],\"historyTokens\":[91,91,92,92,93,93,94,94],\"historyFrame\":[564,565],\"rowSnapshot\":456,\"lastSnapshot\":555,\"terminalNative\":4159},\"desktop\":{\"statusSHA\":\"836cdef1f3763b8a18c1a3bd8e4870d4a6db8601e60bb553c049a0435c13c6c6\",\"captureSHA\":\"0d7fbf7b15fab28bb0c09f6d076961e4365058ba5add7d81285c5beb0c38bc6a\",\"counts\":{\"snapshots\":63,\"geometry\":22,\"actions\":22,\"images\":9},\"native\":{\"events\":241,\"frames\":39,\"measurements\":40},\"rowOrdinals\":[481,482,483,488,489,490,491,492],\"rowTokens\":[74,74,75,75,76,76,77,77],\"rowFrames\":[[484,485],[486,487]],\"historyOrdinals\":[676,677,678,679,680,683,684,685],\"historyTokens\":[129,129,130,130,131,131,132,132],\"historyFrame\":[681,682],\"rowSnapshot\":494,\"lastSnapshot\":674,\"terminalNative\":4281},\"narrow_320\":{\"statusSHA\":\"734bff9701fb275a3e88a1e8468d709202a765cee30de4b2be13ab724da4cfa8\",\"captureSHA\":\"7c14c83c41b979d016747af762987212343995c9373ecde65987d806d1167d62\",\"counts\":{\"snapshots\":51,\"geometry\":22,\"actions\":16,\"images\":9},\"native\":{\"events\":171,\"frames\":35,\"measurements\":42},\"rowOrdinals\":[463,464,465,474,475,476,478,479],\"rowTokens\":[60,60,61,61,62,62,64,64],\"rowFrames\":[[466,467],[470,471]],\"historyOrdinals\":[586,587,588,589,590,595,596,597],\"historyTokens\":[92,92,93,93,94,94,95,95],\"historyFrame\":[593,594],\"rowSnapshot\":481,\"lastSnapshot\":584,\"terminalNative\":4193},\"narrow_390\":{\"statusSHA\":\"5729304e3d03f2cc6343a5337104c4184e96e89ab9edc6d4470b495841ce7a52\",\"captureSHA\":\"0b96eabaeebad43deb46b0240858d8b570cc515d72983b261ecd5550e4ad7412\",\"counts\":{\"snapshots\":51,\"geometry\":22,\"actions\":16,\"images\":9},\"native\":{\"events\":171,\"frames\":35,\"measurements\":38},\"rowOrdinals\":[459,460,461,470,471,472,473,474],\"rowTokens\":[60,60,61,61,62,62,63,63],\"rowFrames\":[[462,463],[466,467]],\"historyOrdinals\":[582,583,584,585,586,591,592,593],\"historyTokens\":[92,92,93,93,94,94,95,95],\"historyFrame\":[589,590],\"rowSnapshot\":477,\"lastSnapshot\":580,\"terminalNative\":4192}}")
def second_meta_values(run,jobs,arts):
 need(all(run[k]==v for k,v in SECOND_EXPECTED['run'].items()),'exact second official RED run metadata')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({x['id']for x in jobs['jobs']})==5,'exact second official job roster')
 j=[]
 for x in jobs['jobs']:
  need(x['head_sha']==SECOND_HEAD and x['head_branch']==SECOND_BRANCH and x['run_attempt']==1,'exact second official job SHA/branch/attempt')
  row={k:x[k]for k in ('id','name','status','conclusion','run_id')};row['steps']=[{k:v[k]for k in ('name','status','conclusion','number')}for v in x['steps']];j.append(row)
 need(sorted(j,key=lambda x:x['name'])==SECOND_EXPECTED['jobs'],'exact second four capture RED step12 and original strict RED step15')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({x['id']for x in arts['artifacts']})==5,'exact second five original official artifacts')
 a=[{k:x[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for x in arts['artifacts']]
 need(sorted(a,key=lambda x:x['name'])==SECOND_EXPECTED['artifacts'],'exact second artifact IDs, sizes, hashes and original authenticated run/source lineage')
 return SECOND_MARK
def second_partial(c,case):
 N=c['native'];o=SECOND_COUNTS[case];s=c['snapshots'][-1];S={q['name']:q for q in c['snapshots']}
 need(c['schema']=='bts.protolaser.physical-native-capture.v1'and c['case']==case and c['revision']==SECOND_HEAD and c['viewport']==([1440,1000]if case=='desktop'else[int(case.split('_')[1]),844]),'exact second original partial native case')
 need(all(len(c[k])==v for k,v in o['counts'].items())and all(len(N[k])==v for k,v in o['native'].items())and N['ordinal']==o['terminalNative']and len(S)==len(c['snapshots']),'exact second original partial ledger')
 need(s['name']=='original-history:before' and s['ordinal']==o['lastSnapshot'] and 'original-history:after'not in S and 'terminal:before'not in S and c['actions'][-1]['name']=='direct-overview' and all(a['name']!='original-history'for a in c['actions']),'actual second stopped before historical post-readiness capture; no invented terminal snapshot or action')
 need(len(N['arms'])==len(N['hits'])==len(N['raySetups'])==4 and len(N['paints'])==7 and len(N['digests'])==5 and len(N['blobs'])==3 and N['writes']==N['themeWrites']==[],'exact second original partial native source evidence')
 T=c['transport'];need(len(T['requests'])==len(T['responses'])==len(T['finished'])==32 and T['failures']==T['redirects']==[] and T['bodies']==T['serverBodies']=={},'actual second native transport observed but no completed independent response-body flush')
 plan=[(t,stage)for t in ('keydown','input','change','keyup')for stage in ('early','bubble')]
 def event_order(events,ords,tokens,tag,key,member,values,assets,poses):
  need([(r['type'],r['stage'])for r in events]==plan and [r['ordinal']for r in events]==ords and [r['token']for r in events]==tokens,'exact second native current control token chronology')
  for i,r in enumerate(events):
   q=r[member];p=r['source'];need(r['trusted']is r['targetCurrent']is True and r['phase']==(1 if i%2==0 else 3)and r['tag']==tag and not r['hidden']and q['current']is True and q['disabled']is False and q['value']==values[i] and r['key']==(key if i in (0,1,6,7)else None),'actual second trusted native current enabled source control')
   need(p['asset']==assets[i]and p['pose']==p['displayPose']==poses[i]and p['active']==p['roots'][assets[i]]['uuid']and p['roots'][assets[i]]['visible']is True and sum(q['visible']is True for q in p['roots'].values())==1,'exact second actual source current active root and pose')
 e=[r for r in N['events']if r['id']=='r4-doc-row'and r['type']in('keydown','input','change','keyup')];old=dict(display=1,row=18);new=dict(display=1,row=0)
 event_order(e,o['rowOrdinals'],o['rowTokens'],'INPUT','Home','range',['18','18']+['0']*6,['physical']*8,[old]*3+[new]*5)
 need(all(r['range']['valueAsNumber']==int(r['range']['value'])and (r['range']['min'],r['range']['max'],r['range']['step'])==('0','35','1')for r in e),'actual second numeric row0 source input')
 f=[q for q in N['frames']if e[2]['ordinal']<q['ordinal']<e[3]['ordinal']]
 need([[q['ordinal'],q['afterOrdinal']]for q in f]==o['rowFrames']and e[2]['ordinal']<f[0]['ordinal']<f[0]['afterOrdinal']<f[1]['ordinal']<f[1]['afterOrdinal']<e[3]['ordinal'] and [q['source']['pose']for q in f]==[old,new]and all(q['source']['asset']=='physical'and q['source']['active']==e[2]['source']['active']and q['after']['bad']==0 and q['nativeLostAfter']is False and q['currentCanvas']is True for q in f),'actual second current V3 source render old then requested row0 before trusted input completed')
 r=S['chart-blank:after'];v=r['source'];chart=v['readOnlyChart'];need(r['ordinal']==o['rowSnapshot']and r['controls']['row']['valueAsNumber']==0 and v['pose']==v['displayPose']==new and v['active']==f[-1]['source']['active']and chart['row']==0 and chart['displayChartId']=='R4-EXHIBIT-B'and len(chart['measurements'])==2 and all(m['row']==0 and m['edgeIntervalPx']is m['widthPx']is m['widthMm']is None for m in chart['measurements'])and chart['differenceBMinusAMm']is None,'exact second genuinely committed synthetic blank row, not real acquisition')
 h=N['events'][-8:];rest=dict(display=0,row=18)
 need(all(r['id']=='r4-doc-asset'for r in h),'exact terminal second native history SELECT action')
 event_order(h,o['historyOrdinals'],o['historyTokens'],'SELECT','End','selected',['direct']*2+['history']*6,['direct']*5+['history']*3,[rest]*8)
 need(s['source']['asset']=='direct'and s['controls']['asset']['value']=='direct'and s['source']['active']==h[0]['source']['active'],'actual second before-history source snapshot')
 z=N['frames'][-1];need([z['ordinal'],z['afterOrdinal']]==o['historyFrame']and h[4]['ordinal']<z['ordinal']<z['afterOrdinal']<h[5]['ordinal']and z['source']['asset']=='history'and z['source']['active']==h[5]['source']['active']and z['source']['pose']==rest and z['after']['bad']==0 and z['nativeLostAfter']is False and z['currentCanvas']is True,'actual second history source committed and drew before change bubble; no later ready title or terminal proof')
 return True
def second_strict_zero(names,body):
 need('capture.json'not in names and not any(n.startswith('published/')for n in names) and 'union.json'in names and body==b'','exact second official partial strict empty union, no claimed published response-body flush')
def second_raw(root,common,metadata_root=None):
 meta=root if metadata_root is None else metadata_root
 need(second_meta_values(read(meta/'run.json'),read(meta/'jobs.json'),read(meta/'artifacts.json'))==SECOND_MARK,'exact immutable second official RED')
 need({p.name for p in root.glob('*.zip')}=={v['name']+'.zip'for v in SECOND_EXPECTED['artifacts']},'exact second original five official ZIPs')
 for a in SECOND_EXPECTED['artifacts']:
  raw=(root/(a['name']+'.zip')).read_bytes();need(len(raw)==a['size_in_bytes']and 'sha256:'+SHA(raw)==a['digest'],'exact second official artifact original ZIP bytes')
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   ns=z.namelist();strict=a['name']=='protolaser-physical-strict-union'
   need(len(ns)==len(set(ns))==(42 if strict else 60)and z.testzip()is None,'exact second archive CRC and member roster')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   line=rz('lineage.json');now=read(common/'lineage.json');need(line==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=SECOND_HEAD,qaTree=SECOND_TREE,qaPaths=now['qaPaths']),'exact second QA tree and approved V3 source')
   for n in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):need(z.read(n)==(common/n).read_bytes(),'exact prior second/current unchanged source pins, canonical oracle, lexical grant and graph '+n)
   for q in rz('compiled-manifest.json')['files']:
    n='raw/'+q['path'].lstrip('/');b=z.read(n);need((len(b),SHA(b))==(q['bytes'],q['sha256'])and b==(common/n).read_bytes(),'exact original second and independent current compiled source body '+n)
   need(z.read('node22.txt')==b'v22.15.0\n'and z.read('node24.txt')==b'v24.24.0\n'and rz('scan22-selftest.json')==rz('scan24-selftest.json')=={'positive':5,'negative':95}and rz('browser-selftest.json')=={'positive':4,'negative':15}and rz('union-selftest.json')=={'positive':66,'negative':169},'exact immutable second dual historical modeled receipts')
   for n in ('source22.tap','source24.tap'):
    t=z.read(n).decode();need(re.search(r'^# tests 21$',t,re.M)and re.search(r'^# pass 21$',t,re.M)and re.search(r'^# fail 0$',t,re.M)and not re.search(r'^not ok',t,re.M),'exact second actual V3 source TAP')
   n0={'prior-first/run.json','prior-first/jobs.json','prior-first/artifacts.json'}
   n1={n for n in ns if n.startswith('prior-first/')}
   need(prior_values(rz('prior-first/run.json'),rz('prior-first/jobs.json'),rz('prior-first/artifacts.json'))==OLD_EXPECTED,'exact second nested original first official metadata')
   firstReceipt=dict(run=OLD_RUN,head=OLD_HEAD,branch=OLD_BRANCH,conclusion='failure',captureConclusion='failure',strictConclusion='failure',receipt=SHA(json.dumps(OLD_EXPECTED,sort_keys=True,separators=(',',':')).encode()))
   need(rz('prior-first-verified.json')==firstReceipt,'exact second original prior first immutable failure marker')
   if strict:
    second_strict_zero(ns,z.read('union.json'))
    need(n1==n0|{'prior-first/'+v['name']+'.zip'for v in OLD_EXPECTED['artifacts']},'exact original second strict nested first original ZIP roster')
    for v in OLD_EXPECTED['artifacts']:
     b=z.read('prior-first/'+v['name']+'.zip');need((len(b),'sha256:'+SHA(b))==(v['size_in_bytes'],v['digest']),'exact nested first original raw artifact hash')
     with zipfile.ZipFile(io.BytesIO(b))as pz:need(pz.testzip()is None and len(pz.namelist())==(33 if v['name'].endswith('strict-union')else 52),'exact nested first CRC and original member count')
    j=rz('jobs.json');need(j['total_count']==len(j['jobs'])==5 and {r['id']for r in j['jobs']}=={r['id']for r in SECOND_EXPECTED['jobs']},'exact second original preterminal strict job roster')
    for q in j['jobs']:
     need(q['head_sha']==SECOND_HEAD and q['run_id']==SECOND_RUN and q['head_branch']==SECOND_BRANCH and q['run_attempt']==1,'exact second original strict-time job identity')
     need((q['status'],q['conclusion'])==('in_progress',None)if q['name']=='strict-union'else(q['status'],q['conclusion'])==('completed','failure'),'exact second original all4 captures failed and strict preterminal')
   else:
    need(n1==n0,'exact original second capture retained prior first metadata only, no fabricated raw nested archive')
    case=a['name'].removeprefix('protolaser-physical-');r=rz('runner.json');need(r['QA_CASE']==case and r['GITHUB_RUN_ID']==str(SECOND_RUN)and r['GITHUB_RUN_ATTEMPT']=='1'and r['GITHUB_SHA']==SECOND_HEAD and r['GITHUB_REF']=='refs/heads/'+SECOND_BRANCH and r['GITHUB_JOB']=='capture','exact second native partial runner')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=SECOND_HEAD,ref='refs/heads/'+SECOND_BRANCH),'exact second natural isolated branch creation')
    st=rz('status.json');o=SECOND_COUNTS[case];need(SHA(z.read('status.json'))==o['statusSHA']and SHA(z.read('capture.json'))==o['captureSHA']and st['case']==case and st['revision']==SECOND_HEAD and st['pageerrors']==[]and "self.asset('history','original-history')"in st['error']and "'Exact historical reference'"in st['error']and 'Timeout 60000ms exceeded' in st['error'],'exact second historical readiness failure, not current qualification')
    c=rz('capture.json');second_partial(c,case)
    for im in c['images']:
     for k in ('full','model'):
      b=z.read(im[k]);need((len(b),SHA(b))==(im[k+'Bytes'],im[k+'Sha']),'exact retained second partial native image bytes')
      with Image.open(io.BytesIO(b))as p:need(p.format=='PNG','exact second native PNG type');p.verify()
    inv=rz('artifact-inventory.json');need(inv['runner']==r and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact second original partial artifact native inventory')
    for n,v in inv['files'].items():
     b=z.read(n);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact original second partial member bytes '+n)
 return SECOND_MARK


# Preserve complete third native captures and exact strict RED, never qualified.
THIRD_RUN=53207787607;THIRD_HEAD='f5fc41b5ae3db438d9b54821ce729f2fc9221df9';THIRD_TREE='6c6e53f277de9ddde1b8b732ec770efc1d25d7a6';THIRD_BRANCH='equipment/qa-04-10-protolaser-physical-third-6ae5c0'
THIRD_MARK=dict(run=THIRD_RUN,head=THIRD_HEAD,branch=THIRD_BRANCH,source=SOURCE,sourceTree=SOURCE_TREE,qaTree=THIRD_TREE,conclusion='failure',captureGreen=4,strictRed=True,failedStrictStep=16,nativeQualified=False,reason='all four third genuine native captures completed; original strict verifier failed continuous source material silhouette bridge')
THIRD_EXPECTED=json.loads("{\"run\":{\"id\":53207787607,\"head_sha\":\"f5fc41b5ae3db438d9b54821ce729f2fc9221df9\",\"head_branch\":\"equipment/qa-04-10-protolaser-physical-third-6ae5c0\",\"status\":\"completed\",\"conclusion\":\"failure\",\"event\":\"push\",\"run_attempt\":1,\"path\":\".github/workflows/equipment-04-10-protolaser-physical-native.yml\",\"workflow_id\":477138319},\"jobs\":[{\"id\":164769414339,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53207787607,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact third natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved ProtoLaser R4 candidate source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Preserve exact original first official failed source history metadata\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":28},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":29}]},{\"id\":164769414290,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53207787607,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact third natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved ProtoLaser R4 candidate source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Preserve exact original first official failed source history metadata\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":28},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":29}]},{\"id\":164769414408,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53207787607,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact third natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved ProtoLaser R4 candidate source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Preserve exact original first official failed source history metadata\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":28},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":29}]},{\"id\":164769413996,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53207787607,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact third natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved ProtoLaser R4 candidate source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Preserve exact original first official failed source history metadata\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":28},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":29}]},{\"id\":164771252885,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53207787607,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved ProtoLaser R4 candidate source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Preserve exact original first official failed source history metadata\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Retain five immutable original official first failed source artifacts\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Retain and independently verify exact second official failed source readiness history\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":15},{\"name\":\"Exact current third natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":16},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":17},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":31},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":32},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":33},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":34},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":35}]}],\"artifacts\":[{\"id\":18429545428,\"name\":\"protolaser-physical-desktop\",\"size_in_bytes\":2838682,\"digest\":\"sha256:3e891eb33026939caddaf2b348bb441551b90835b31f77833b30098e202efcae\",\"expired\":false,\"workflow_run\":{\"id\":53207787607,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-04-10-protolaser-physical-third-6ae5c0\",\"head_sha\":\"f5fc41b5ae3db438d9b54821ce729f2fc9221df9\"}},{\"id\":18427984325,\"name\":\"protolaser-physical-narrow_320\",\"size_in_bytes\":2347687,\"digest\":\"sha256:5ea33698576039d92af7a83ba79f7dbbaf806a800ac21f08696123f944d77b9a\",\"expired\":false,\"workflow_run\":{\"id\":53207787607,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-04-10-protolaser-physical-third-6ae5c0\",\"head_sha\":\"f5fc41b5ae3db438d9b54821ce729f2fc9221df9\"}},{\"id\":18428282752,\"name\":\"protolaser-physical-narrow_390\",\"size_in_bytes\":2501937,\"digest\":\"sha256:1e3a1a932f80e5333236b05a853b8765e134525f6e739f4a8fb8d25469d5121a\",\"expired\":false,\"workflow_run\":{\"id\":53207787607,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-04-10-protolaser-physical-third-6ae5c0\",\"head_sha\":\"f5fc41b5ae3db438d9b54821ce729f2fc9221df9\"}},{\"id\":18429101372,\"name\":\"protolaser-physical-narrow_768\",\"size_in_bytes\":3210356,\"digest\":\"sha256:e2b278ee5863926b67ed452be57980d3f91b00ac8d6d8f382396cab6bb34f283\",\"expired\":false,\"workflow_run\":{\"id\":53207787607,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-04-10-protolaser-physical-third-6ae5c0\",\"head_sha\":\"f5fc41b5ae3db438d9b54821ce729f2fc9221df9\"}},{\"id\":18429850231,\"name\":\"protolaser-physical-strict-union\",\"size_in_bytes\":18137138,\"digest\":\"sha256:245e193f75b013d17294b328353684afa9a4fc868834b6120cd05f884c9989ce\",\"expired\":false,\"workflow_run\":{\"id\":53207787607,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-04-10-protolaser-physical-third-6ae5c0\",\"head_sha\":\"f5fc41b5ae3db438d9b54821ce729f2fc9221df9\"}}]}")
THIRD_LOCAL_BLOBS={'source-checked-solver-3efa25e9e9f6a367bf225d09c65852aca74146699816f351f3e352c88c9a497d','source-embedded-png-d1653dc3d4302922b54e8065b3340e89a47ab0270c8fddc18a970fa849a1b773','source-embedded-png-7f230148a064d72094775a2a25f2d5839da6791636e8f07b9c08a7a0db3d593f'}
def third_meta_values(run,jobs,arts):
 need(all(run[k]==v for k,v in THIRD_EXPECTED['run'].items()),'exact immutable third ProtoLaser official RED run')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({x['id']for x in jobs['jobs']})==5,'exact third official job roster')
 j=[]
 for x in jobs['jobs']:
  need(x['head_sha']==THIRD_HEAD and x['head_branch']==THIRD_BRANCH and x['run_attempt']==1,'exact third official job SHA/branch/attempt')
  row={k:x[k]for k in ('id','name','status','conclusion','run_id')};row['steps']=[{k:v[k]for k in ('name','status','conclusion','number')}for v in x['steps']];j.append(row)
 need(sorted(j,key=lambda x:x['name'])==THIRD_EXPECTED['jobs'],'exact third four official capture GREEN and original strict RED step16')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({x['id']for x in arts['artifacts']})==5,'exact third five original physical artifacts')
 a=[{k:x[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for x in arts['artifacts']]
 need(sorted(a,key=lambda x:x['name'])==THIRD_EXPECTED['artifacts'],'exact third original artifact IDs, byte sizes, SHA and authenticated run/source lineage')
 return THIRD_MARK

def third_capture_counts(c,case):
 N=c['native'];T=c['transport'];desk=case=='desktop';S={q['name']:q for q in c['snapshots']}
 need(c['schema']=='bts.protolaser.physical-native-capture.v1'and c['case']==case and c['revision']==THIRD_HEAD and c['viewport']==([1440,1000]if desk else[int(case.split('_')[1]),844]),'exact third original native case')
 need(len(S)==len(c['snapshots'])==(100 if desk else 81)and len(c['geometry'])==(33 if desk else 31)and len(c['actions'])==(35 if desk else 26)and len(c['images'])==14 and len(N['arms'])==len(N['hits'])==len(N['raySetups'])==5 and len(N['digests'])==5 and len(N['blobs'])==3 and len(N['paints'])==7 and N['writes']==[],'exact third complete native capture receipt roster')
 need(len(N['themeWrites'])==1 and N['themeWrites'][0]['key']=='bts_theme' and N['themeWrites'][0]['after']=='dark','exact third ordinary shared theme source write only')
 need(len(T['requests'])==len(T['responses'])==len(T['finished'])==len(T['bodies'])==len(T['serverBodies'])==32,'exact third actual complete native response-body flush')
 h=S['original-history:after'];need(h['source']['asset']=='history'and h['controls']['asset']['value']=='history'and h['controls']['asset']['disabled']is False and h['controls']['status']=='Exact installed historical reference · Original source geometry shown unchanged.','actual third correctly completed history source readiness, unlike second partial')
 b=S['chart-blank:after'];chart=b['source']['readOnlyChart'];need(b['source']['pose']==b['source']['displayPose']=={'display':1,'row':0}and b['controls']['row']['valueAsNumber']==0 and chart['row']==0 and chart['displayChartId']=='R4-EXHIBIT-B'and len(chart['measurements'])==2 and all(m['row']==0 and m['edgeIntervalPx']is m['widthPx']is m['widthMm']is None for m in chart['measurements'])and chart['differenceBMinusAMm']is None,'actual third source committed synthetic blank chart, no instrument acquisition')
 z=c['snapshots'][-1];need(z['name']=='terminal:before'and z['source']['asset']=='physical'and z['source']['pose']=={'display':0,'row':18}and z['theme']=='dark'and z['graphics']['bad']==0 and z['graphics']['nativeLost']is False and z['graphics']['lossCalls']==z['graphics']['restoreCalls']==(1 if desk else 0)and c['actions'][-1]['name']==('gl-restore'if desk else 'terminal-view'),'exact third genuine completed native terminal including actual desktop context restore; never strict aggregate')
 return True
def third_strict_zero(names,body):
 need('capture.json'not in names and 'status.json'not in names and 'union.json'in names and body==b'','exact third original strict empty official RED union')
def third_published(z,names,bodies,common,E):
 need(len(bodies)==32 and set(k for k in bodies if not k.startswith('/'))==THIRD_LOCAL_BLOBS and len([n for n in names if n.startswith('published/')])==29 and set('published/'+k.lstrip('/')for k in bodies if k.startswith('/'))=={n for n in names if n.startswith('published/')},'exact third actual native 29 current published resource bodies and three immutable local blobs')
 refs=[('source-checked-solver-',E['source']['solver'])]+[('source-embedded-png-',v)for v in E['source']['embedded']]
 need(len(refs)==3 and {prefix+v['sha256']for prefix,v in refs}==THIRD_LOCAL_BLOBS,'exact third source solver and both original embedded PNG bodies')
 for prefix,v in refs:
  k=prefix+v['sha256'];raw=base64.b64decode(v['base64'],validate=True);need((len(raw),SHA(raw))==bodies[k]==(v['bytes'],v['sha256']),'exact third source checked solver or original embedded PNG actual response bytes')
 for k,(size,h) in bodies.items():
  if k in THIRD_LOCAL_BLOBS:continue
  need(k.startswith('/')and '..'not in k.split('/')and '%'not in k,'exact third original local source path')
  n='published/'+k.lstrip('/');raw=z.read(n);need((len(raw),SHA(raw))==(size,h)and raw==(common/n).read_bytes(),'exact third original native requested body and fresh source publication '+n)
def third_raw(root,common,metadata_root=None):
 meta=root if metadata_root is None else metadata_root
 need(third_meta_values(read(meta/'run.json'),read(meta/'jobs.json'),read(meta/'artifacts.json'))==THIRD_MARK,'exact immutable third official RED metadata')
 need({p.name for p in root.glob('*.zip')}=={r['name']+'.zip'for r in THIRD_EXPECTED['artifacts']},'exact third immutable five original ZIPs')
 bodies={}
 for a in THIRD_EXPECTED['artifacts']:
  raw=(root/(a['name']+'.zip')).read_bytes();need(len(raw)==a['size_in_bytes']and 'sha256:'+SHA(raw)==a['digest'],'exact third original official raw ZIP '+a['name'])
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   ns=z.namelist();strict=a['name']=='protolaser-physical-strict-union';need(len(ns)==len(set(ns))==(80 if strict else 99)and z.testzip()is None,'exact original third CRC and member roster')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   line=rz('lineage.json');now=read(common/'lineage.json');need(line==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=THIRD_HEAD,qaTree=THIRD_TREE,qaPaths=now['qaPaths']),'exact third V3 source/isolated QA tree')
   for n in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):need(z.read(n)==(common/n).read_bytes(),'exact third/current unchanged source pins, canonical source geometry, lexical grant and graph '+n)
   for q in rz('compiled-manifest.json')['files']:
    n='raw/'+q['path'].lstrip('/');b=z.read(n);need((len(b),SHA(b))==(q['bytes'],q['sha256'])and b==(common/n).read_bytes(),'exact third original/current fresh compiled source raw body '+n)
   need(z.read('node22.txt')==b'v22.15.0\n'and z.read('node24.txt')==b'v24.24.0\n'and rz('scan22-selftest.json')==rz('scan24-selftest.json')=={'positive':5,'negative':95} and rz('browser-selftest.json')=={'positive':7,'negative':28} and rz('union-selftest.json')=={'positive':73,'negative':226},'exact third immutable modeled prerequisite receipts')
   for n in ('source22.tap','source24.tap'):
    t=z.read(n).decode();need(re.search(r'^# tests 21$',t,re.M)and re.search(r'^# pass 21$',t,re.M)and re.search(r'^# fail 0$',t,re.M)and not re.search(r'^not ok',t,re.M),'exact third actual V3 source TAP')
   firstReceipt=dict(run=OLD_RUN,head=OLD_HEAD,branch=OLD_BRANCH,conclusion='failure',captureConclusion='failure',strictConclusion='failure',receipt=SHA(json.dumps(OLD_EXPECTED,sort_keys=True,separators=(',',':')).encode()))
   need(rz('prior-first-verified.json')==firstReceipt and prior_values(rz('prior-first/run.json'),rz('prior-first/jobs.json'),rz('prior-first/artifacts.json'))==OLD_EXPECTED,'exact third original nested first official RED metadata')
   pre={'prior-first/run.json','prior-first/jobs.json','prior-first/artifacts.json'}
   if strict:
    third_strict_zero(ns,z.read('union.json'))
    need(second_meta_values(rz('prior-second/run.json'),rz('prior-second/jobs.json'),rz('prior-second/artifacts.json'))==SECOND_MARK and rz('prior-second-verified.json')==SECOND_MARK,'exact third original nested second official RED metadata')
    for prefix,expected,strictCount,captureCount in [('prior-first/',OLD_EXPECTED,33,52),('prior-second/',SECOND_EXPECTED,42,60)]:
     nested={n for n in ns if n.startswith(prefix)};need(nested=={prefix+'run.json',prefix+'jobs.json',prefix+'artifacts.json'}|{prefix+v['name']+'.zip'for v in expected['artifacts']},'exact third old nested archive roster '+prefix)
     for v in expected['artifacts']:
      b=z.read(prefix+v['name']+'.zip');need((len(b),'sha256:'+SHA(b))==(v['size_in_bytes'],v['digest']),'exact third original nested old ZIP byte digest')
      with zipfile.ZipFile(io.BytesIO(b))as pz:need(pz.testzip()is None and len(pz.namelist())==(strictCount if v['name'].endswith('strict-union') else captureCount),'exact third nested old CRC and member count')
    j=rz('jobs.json');need(j['total_count']==len(j['jobs'])==5 and {q['id']for q in j['jobs']}=={q['id']for q in THIRD_EXPECTED['jobs']},'exact third prior strict-time job roster')
    for q in j['jobs']:
     need(q['head_sha']==THIRD_HEAD and q['run_id']==THIRD_RUN and q['head_branch']==THIRD_BRANCH and q['run_attempt']==1,'exact third actual strict-time source job identity')
     need((q['status'],q['conclusion'])==('in_progress',None)if q['name']=='strict-union'else(q['status'],q['conclusion'])==('completed','success'),'exact third original four completed capture GREEN and strict preterminal')
    third_published(z,ns,bodies,common,rz('oracle.json'))
   else:
    need({n for n in ns if n.startswith('prior-first/')}==pre and not any(n.startswith('prior-second/')for n in ns),'exact third original capture first metadata only, no manufactured nested artifact')
    case=a['name'].removeprefix('protolaser-physical-');r=rz('runner.json');need(r['QA_CASE']==case and r['GITHUB_RUN_ID']==str(THIRD_RUN)and r['GITHUB_RUN_ATTEMPT']=='1'and r['GITHUB_SHA']==THIRD_HEAD and r['GITHUB_REF']=='refs/heads/'+THIRD_BRANCH and r['GITHUB_JOB']=='capture','exact third original current native runner')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=THIRD_HEAD,ref='refs/heads/'+THIRD_BRANCH),'exact third original natural isolated branch creation')
    need(rz('status.json')==dict(case=case,revision=THIRD_HEAD,error=None,pageerrors=[]),'actual third original full native capture but not qualified by strict')
    c=rz('capture.json');third_capture_counts(c,case)
    b0=c['transport']['serverBodies'];need(len({v['path']for v in b0.values()})==32,'exact third actual native requested path roster')
    for v in b0.values():
     p=v['path'];val=(v['bytes'],v['sha256']);need(p not in bodies or bodies[p]==val,'exact third four original cases unanimous source body bytes');bodies[p]=val
    for im in c['images']:
     for k in ('full','model'):
      b=z.read(im[k]);need((len(b),SHA(b))==(im[k+'Bytes'],im[k+'Sha']),'exact third original native viewport image bytes')
      with Image.open(io.BytesIO(b))as png:need(png.format=='PNG','exact third native PNG type');png.verify()
    inv=rz('artifact-inventory.json');need(inv['runner']==r and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact third original actual artifact native inventory')
    for n,v in inv['files'].items():
     b=z.read(n);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact third original actual member bytes '+n)
 return THIRD_MARK


def inventory(root):
 d=read(root/'artifact-inventory.json');files=d['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'}
 need(actual==set(files)and d['runner']==read(root/'runner.json'),'complete exact native capture inventory/current runner')
 for n,v in files.items():
  b=(root/n).read_bytes();need(v==dict(bytes=len(b),sha256=SHA(b)),'exact retained native capture artifact file '+n)
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 21$',s,re.M)and re.search(r'^# pass 21$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current source regression 21 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-04-10-protolaser-physical-native.yml']+['scripts/equipment-models/04-10-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
 expected=dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=revision,qaPaths=sorted(qa))
 need(type(line)is dict and set(line)==set(expected)|{'qaTree'}and all(line[k]==v for k,v in expected.items())and re.fullmatch(r'[0-9a-f]{40}',line['qaTree'])and line['qaTree']!=SOURCE_TREE,'exact approved source and additive native QA lineage')
def frozen_inputs(root,common,revision,run,case=None):
 line=read(root/'lineage.json');need(line==read(common/'lineage.json'),'exact independent current source lineage');exact_lineage(line,revision)
 prior=prior_metadata(root/'prior-first');need(prior==read(root/'prior-first-verified.json')==read(common/'prior-first-verified.json'),'actual independent immutable first failed source history receipt')
 for fn in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):
  need((root/fn).read_bytes()==(common/fn).read_bytes(),'exact independently rebuilt native source/compiled fixture '+fn)
 manifest=read(root/'compiled-manifest.json')
 for q in manifest['files']:
  p=root/'raw'/q['path'].lstrip('/');b=p.read_bytes();need(len(b)==q['bytes']and SHA(b)==q['sha256'] and b==(common/'raw'/q['path'].lstrip('/')).read_bytes(),'exact retained actual and fresh source module bytes')
 need((root/'oracle.json').read_bytes()==(root/'oracle22.json').read_bytes(),'byte-identical Node22/24 source oracles');tap(root/'source22.tap');tap(root/'source24.tap')
 for fn,v in [('scan22-selftest.json',SCAN_RECEIPT),('scan24-selftest.json',SCAN_RECEIPT),('browser-selftest.json',BROWSER_RECEIPT),('union-selftest.json',SELFTEST_RECEIPT)]:need(read(root/fn)==read(common/fn)==v,'exact native prerequisite '+fn)
 pins=read(root/'source-pins.json');need(pins==read(HERE/'source-pins.json')and len(pins)==len({p['path']for p in pins})==75,'exact complete source pin roster')
 for p in pins:
  b=pathlib.Path(p['path']).read_bytes();need((len(b),SHA(b),hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest())==(p['bytes'],p['sha256'],p['git']),'exact pinned local source bytes '+p['path'])
 if case:
  r=read(root/'runner.json');need(r['QA_CASE']==case and r['GITHUB_RUN_ID']==str(run)and r['GITHUB_RUN_ATTEMPT']=='1'and r['GITHUB_SHA']==revision and r['GITHUB_REF']=='refs/heads/'+BRANCH and r['RUNNER_OS']=='Linux'and r['RUNNER_ARCH']=='X64','exact current native runner')
  need(read(root/'first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=revision,ref='refs/heads/'+BRANCH),'exact immutable first natural branch event')
def snapshot_native_context(q,F,ctx):
 need(type(q['executionContext'])is int and q['executionContext']==ctx and q['frame']==F['id']and q['loader']==F['loaderId']and q['url']==F['url'],'actual source snapshot exact current default native frame/loader/context')
 return True
def case_check(root,E,sites,dist,case,revision,run,common):
 need(read(root/'status.json')==dict(case=case,revision=revision,error=None,pageerrors=[]),'complete actual native physical capture')
 C=read(root/'capture.json');viewport=[1440,1000]if case=='desktop'else[int(case.split('_')[1]),844];N=C['native'];origin=C['origin']
 need(C['schema']=='bts.protolaser.physical-native-capture.v1'and C['revision']==revision and C['case']==case and C['viewport']==viewport and re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and N['url']==origin+ROOT,'actual current source document and viewport')
 map_palettes(E);html=(dist/ENTRY.lstrip('/')).read_text();scope=source_label_scope(html);source_part_stock(html);total=inventory(root);frozen_inputs(root,common,revision,run,case);need(N['fixture']==E['fixture'] and N['solverExports']==['act','initial','inspect','load','validate'],'exact native loaded original immutable chart fixture and solver exports');source_clock(N,E);source_digest_check(N,E,sites,origin,dist)
 req,paths,ctx=transport_check(C['transport'],N,E['source'],sites,read(common/'compiled-manifest.json'),dist,root,origin)
 S={x['name']:x for x in C['snapshots']};G={x['name']:x for x in C['geometry']};A=C['actions'];I=C['images']
 need(len(S)==len(C['snapshots'])and len(G)==len(C['geometry'])and len({a['name']for a in A})==len(A)and [i['name']for i in I]==IMAGE_NAMES,'complete unique current source source/native image roster')
 need(all(x['ordinal']<z['ordinal']for x,z in zip(C['snapshots'],C['snapshots'][1:]))and all(x['afterOrdinal']<z['ordinal']for x,z in zip(C['geometry'],C['geometry'][1:])),'actual current snapshot and geometry chronology')
 history={};paintIDs={};geom_check.verified=False;glyphs=0
 for name,g in G.items():glyphs+=geom_check(g,E,N,sites,origin,history,paintIDs)
 used=set();zero={'zero:held'};zero={a['held']for a in A if a['kind']=='zero'}
 reflows={}
 for name,x in S.items():snapshot_native_context(x,C['transport']['frame'],ctx);snapshot_check(x,E,N,sites,origin,viewport,scope,x is C['snapshots'][0],name in zero,reflows.get(name,False))
 target={'passive-panel':('controls','Observed inert red mushroom cap',None),'passive-hood':('handle','Observed long blue passive hood pull',None),'passive-flank':('service','Observed dark blind right flank inset',None),'native-chart-next':('chart','One same immutable printed chart surface backing','next'),'dark-passive-panel':('controls','Observed inert red mushroom cap',None)}
 need([a['name']for a in A if a['kind']=='ray']==list(target) and all((a['target'],a['mesh'],a['action'])==target[a['name']]for a in A if a['kind']=='ray'),'complete exact five source passive and detached chart native rays')
 need([(a['name'],a['control'],a['target'])for a in A if a['kind']=='button']==[('chart-reset','reset',ZERO),('chart-next-button','chart',{'display':1,'row':18}),('chart-reset-final','reset',ZERO)] and [(a['name'],a['key'],a['target'])for a in A if a['kind']=='row']==[('chart-blank','Home',{'display':1,'row':0})] and [a['target']for a in A if a['kind']=='asset']==['direct','history','physical'],'complete exact detached chart native controls and immutable original source selection')
 need([a['name']for a in A if a['kind']=='drag']==(['native-drag']if case=='desktop'else[])and len([a for a in A if a['kind']=='wheel'])==int(case=='desktop')and [a['kind']for a in A if a['kind']in ('zero','glLose','glRestore')]==(['zero','glLose','glRestore']if case=='desktop'else[]),'complete actual current native camera, viewport and graphics intervention roster')
 timeline=[(N['observer']['ordinal'],N['observer']['time'])]
 for k in ('events','frames','arms','raySetups','hits','binds','interventions','themeWrites','digests','blobs','measurements'):
  for q in N[k]:
   timeline.append((q['ordinal'],q['time']))
   for a,b in (('afterOrdinal','afterTime'),('resolvedOrdinal','resolvedTime')):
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
 plan='light-overview passive-panel-view passive-panel'.split()
 if case=='desktop':plan+=['labels-off','labels-on']
 plan+='passive-hood-view passive-hood light-base passive-flank-view passive-flank chart-view native-chart-next chart-blank chart-reset chart-next-button chart-reset-final'.split()
 if case=='desktop':plan+='orbit-overview native-wheel native-drag restore-overview'.split()
 plan+='original-direct direct-overview original-history history-overview return-physical site-dark dark-overview dark-passive-panel-view dark-passive-panel dark-chart dark-rear terminal-view'.split()
 if case=='desktop':plan+=['zero','gl-loss','gl-restore']
 need([a['name']for a in A]==plan,'exact complete ordered current native source action plan')
 selectRows=[e for e in N['events']if e['id']=='r4-doc-asset'and e['type']in ('keydown','input','change','keyup')];assetActions=[a for a in A if a['kind']=='asset'];need(len(selectRows)==24 and all(sum(S[a['before']]['ordinal']<e['ordinal']<S[a['after']]['ordinal']for a in assetActions)==1 for e in selectRows),'complete exact native SELECT events consumed in current source asset action brackets')
 rowEvents=[e for e in N['events'] if e['id']=='r4-doc-row' and e['type'] in ('keydown','input','change','keyup')];rowAction=next(a for a in A if a['kind']=='row');need(len(rowEvents)==8 and all(S[rowAction['before']]['ordinal']<e['ordinal']<S[rowAction['after']]['ordinal'] for e in rowEvents),'all actual native saved row events in exact action bracket')
 usedG=set()
 for a in A:
  x,z=S[a['before']],S[a['after']];need(x['ordinal']<z['ordinal']and a['before']==a['name']+':before'and a['after']==a['name']+':after','actual named current source action bracket')
  if a['kind']=='zero':zero_check(a,x,S[a['held']],z)
  else:action_check(a,x,z,G,N,E,sites,origin,used)
  for k in ('preGeometry','geometry'):
   if k in a:
    usedG.add(a[k]);g=G[a[k]];q=x if k=='preGeometry'else z
    need(g['source']==q['source']and g['camera']==q['camera']and q['ordinal']<g['ordinal'] and (k!='preGeometry'or g['afterOrdinal']<z['ordinal']),'actual action current same source geometry/camera causal checkpoint')
 counts=[];checkedImages={}
 for i in I:
  pair=None;name=i['name']
  if (case in ('desktop','narrow_390')and name=='dark-physical-overview')or(case=='narrow_320'and name=='dark-physical-chart-a'):
   j=checkedImages['light'+name[4:]];pair=(j,S[j['before']],S[j['after']],G[j['geometry']])
  usedG.add(i['geometry']);counts.append(image_check(i,S[i['before']],S[i['after']],G[i['geometry']],root,viewport,pair));checkedImages[name]=i
 need(usedG==set(G)and len(paintIDs)==7 and {v[0]for v in paintIDs.values()}=={r['id']for r in N['paints']} and len({v[1]for v in paintIDs.values()})==len({v[2]for v in paintIDs.values()})==7 and len(used)==len(N['hits'])==len(N['arms'])==len(N['raySetups'])==5 and not N['staleRayArms'],'all current native source geometry/caution paint and ray actions consumed')
 end=S['terminal:before'];need(all(end['graphics'][k]==N['stats'][k]for k in ('draws','clears','bad','lossCalls','restoreCalls'))and N['stats']['lossCalls']==N['stats']['restoreCalls']==int(case=='desktop'),'actual terminal exact renderer native counters and context recovery roster');need(end is C['snapshots'][-1]and end['source']['asset']=='physical'and end['source']['view']=='overview'and end['theme']=='dark'and end['source']['pose']==ZERO and not end['graphics']['nativeLost'],'actual terminal same donor dry source pose recovered, no physical process')
 progress=[];usedS=set()
 for a in [*A,*I]:
  x,z=S[a['before']],S[a['after']];progress.append((x['ordinal'],z['ordinal']));usedS.update((a['before'],a['after']))
  if 'held'in a:usedS.add(a['held'])
 progress.sort();need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<S['terminal:before']['ordinal']and usedS|{'terminal:before'}==set(S),'complete uniquely consumed actual source action and visual chronology')
 return dict(case=case,requests=req,snapshots=len(S),geometry=len(G),meshRows=sum(len(q['meshes'])for q in G.values()),actions=len(A),rays=len(used),images=len(I),glyphs=glyphs+sum(q['glyphs']for q in counts),matte=sum(q['matte']for q in counts),foreground=sum(q['foreground']for q in counts),bridges=sum(q['bridges']for q in counts),bridgePixels=sum(q['bridgePixels']for q in counts),bridgeCrossPixels=sum(q['bridgeCrossPixels']for q in counts),denseSamplePixels=sum(q['denseSamplePixels']for q in counts),denseSampleGroups=sum(q['denseSampleGroups']for q in counts),files=total,context=ctx)


SELFTEST_RECEIPT={'positive':84,'negative':289}
def selftest():
 good=0;bad=0
 def yes(fn):
  nonlocal good;fn();good+=1
 def no(fn):
  nonlocal bad
  try:fn()
  except (AssertionError,KeyError,TypeError,ValueError):bad+=1
  else:raise AssertionError('adversarial source gate accepted')
 import copy
 # Immutable authentic first-run metadata normalized from exact direct API.
 def old_meta(r,j,a):return prior_values(r,{'total_count':len(j),'jobs':j},{'total_count':len(a),'artifacts':a})
 yes(lambda:need(old_meta(OLD_EXPECTED['run'],OLD_EXPECTED['jobs'],OLD_EXPECTED['artifacts'])==OLD_EXPECTED,'exact old official first all-red metadata'))
 for k,v in (('head_sha','0'*40),('conclusion','success'),('run_attempt',2)):no(lambda k=k,v=v:need(old_meta(dict(OLD_EXPECTED['run'],**{k:v}),OLD_EXPECTED['jobs'],OLD_EXPECTED['artifacts'])==OLD_EXPECTED,'reject changed historical metadata'))
 for k,v in (('digest','sha256:'+'0'*64),('size_in_bytes',1),('name','foreign')):no(lambda k=k,v=v:need(old_meta(OLD_EXPECTED['run'],OLD_EXPECTED['jobs'],[dict(OLD_EXPECTED['artifacts'][0],**{k:v}),*OLD_EXPECTED['artifacts'][1:]])==OLD_EXPECTED,'reject changed original artifact'))
 no(lambda:need(old_meta(OLD_EXPECTED['run'],[dict(OLD_EXPECTED['jobs'][0],conclusion='success'),*OLD_EXPECTED['jobs'][1:]],OLD_EXPECTED['artifacts'])==OLD_EXPECTED,'reject historical capture green substitution'))
 html='<p id="r4-doc-part" aria-live="polite">'+INITIAL_PART+'</p>';yes(lambda:source_part_stock(html));no(lambda:source_part_stock(html.replace(INITIAL_PART,'foreign stock')))
 q=dict(source=dict(selected=None,anchor=None,asset='physical'),controls=dict(part=INITIAL_PART),ordinal=12);yes(lambda:selection_stock(q,dict(hits=[],events=[])))
 for N in (dict(hits=[dict(ordinal=3)],events=[]),dict(hits=[],events=[dict(id='r4-doc-asset',type='change',ordinal=3)])):no(lambda N=N:selection_stock(q,N))
 no(lambda:selection_stock(dict(q,controls=dict(part='foreign')),dict(hits=[],events=[])))
 no(lambda:selection_stock(dict(q,controls=dict(part='Select a visible component.')),dict(hits=[],events=[])))
 yes(lambda:selection_stock(dict(q,controls=dict(part='Select a visible component.')),dict(hits=[dict(ordinal=3)],events=[])))
 E=oracle([]);map_palettes(E)
 need(E['counts']=={'physical':{'meshes':112,'triangles':16582},'direct':{'meshes':18,'triangles':3529},'history':{'meshes':63,'triangles':5916}},'exact current source geometry roots')
 for p in (ZERO,{'display':1,'row':0},{'display':0,'row':35}):yes(lambda p=p:source_pose(p))
 for p in ({},{'display':True,'row':0},{'display':2,'row':0},{'display':0,'row':-1},{'display':0,'row':36},{'display':1,'row':.5},{'display':0,'row':0,'laser':1}):no(lambda p=p:source_pose(p))
 for p,k,v,g in ((ZERO,'next',None,{'display':1,'row':18}),({'display':1,'row':18},'row',0,{'display':1,'row':0}),({'display':1,'row':0},'reset',None,ZERO)):yes(lambda p=p,k=k,v=v,g=g:need(transition(p,k,v)==g,'exact finite source synthetic chart only'))
 for k in ('laser','travel','head','cut','lid','view'):no(lambda k=k:transition(ZERO,k))
 for p in (ZERO,{'display':1,'row':18},{'display':1,'row':0},{'display':0,'row':35}):
  ex=oracle(['--state'],dict(asset='physical',view='chart',pose=p));yes(lambda:exact(chart_result(E['fixture'],p),ex['result'],'exact independent unchanged source chart solver'))
 roots={k:dict(uuid='root-'+k,visible=k=='physical')for k in ASSETS}
 def st(p,view='chart'):
  q=dict(asset='physical',view=view,pose=p,displayPose=p,ownerMap=112,roots=roots,active='root-physical',physical='root-physical',labelOn=True,moving=False,motion=None,serial=1,generation=0,target=E['views'][view]['t'],selected=None,anchor=None,readOnlyChart=chart_result(E['fixture'],p))
  ex=part_oracle(json.dumps(p,sort_keys=True,separators=(',',':')));q['parts']={k:dict(v,uuid='part-'+k,parent='stand',rootParent='root-physical')for k,v in ex['parts'].items()};return q
 for p in (ZERO,{'display':1,'row':0}):
  q=st(p);yes(lambda:source_state(q,E))
  for k,f,v in [('chartA','matrix',[0]*16),('chartB','position',[0,0,0]),('marker','path',[999]),('marker','parent','foreign'),('chartB','uuid',q['parts']['chartA']['uuid'])]:
   no(lambda k=k,f=f,v=v:source_state(dict(q,parts=dict(q['parts'],**{k:dict(q['parts'][k],**{f:v})})),E))
  no(lambda:source_state(dict(q,readOnlyChart=dict(q['readOnlyChart'],differenceBMinusAMm=999)),E))
 for k,p,v in (('next',ZERO,None),('row',{'display':1,'row':18},0),('reset',{'display':1,'row':0},None)):
  old=st(p);new=st(transition(p,k,v));new['serial']=old['serial']+1
  r0=dict(x=26,y=200,width=323,height=458,right=349,bottom=658);baseFrame=dict(rect=r0,backingAfter=[323,458],pixelRatio=1,currentCanvas=True,nativeLost=False,nativeLostAfter=False)
  old['lastFrame']=new['lastFrame']=frame_lease(baseFrame)
  x=dict(source=old,ordinal=2);z=dict(source=new,ordinal=30)
  base=dict(token=1,type='input' if k=='row' else'click',id='r4-doc-'+('row'if k=='row'else'chart'if k=='next'else'reset'),tag='INPUT'if k=='row'else'BUTTON',documentToken='doc',timeOrigin=1,url='local',targetDocument=False,targetWindow=False,hidden=False,trusted=True,targetCurrent=True)
  early=dict(base,stage='early',phase=1,ordinal=5,source=old);bubble=dict(base,stage='bubble',phase=3,ordinal=18,source=new)
  prev=dict(baseFrame,source=old,ordinal=0,afterOrdinal=1);f=dict(baseFrame,source=new,ordinal=10,afterOrdinal=11);N=dict(events=[early,bubble],frames=[prev,f])
  yes(lambda:chart_frame_check(k,x,z,N,early,v))
  no(lambda:chart_frame_check(k,x,z,dict(N,frames=[prev,dict(f,ordinal=20,afterOrdinal=21)]),early,v))
  no(lambda:chart_frame_check(k,x,z,dict(N,frames=[prev,dict(f,source=old)]),early,v))
  no(lambda:chart_frame_check(k,x,z,dict(N,frames=[prev,f,dict(f,source=old,ordinal=12,afterOrdinal=13)]),early,v))
  no(lambda:chart_frame_check(k,x,z,dict(N,events=[early,dict(bubble,trusted=False)]),early,v))
  for mode in ('early','bubble','both'):
   a0=dict(early,source=dict(old,active='foreign-root'))if mode in ('early','both')else early
   b0=dict(bubble,source=dict(new,active='foreign-root'))if mode in ('bubble','both')else bubble
   no(lambda:chart_frame_check(k,x,z,dict(N,events=[a0,b0]),a0,v))
  no(lambda:chart_frame_check(k,x,z,dict(N,frames=[prev,dict(f,source=dict(new,readOnlyChart=old['readOnlyChart']))]),early,v))
  no(lambda:chart_frame_check(k,x,z,dict(N,events=[early,dict(bubble,source=dict(new,lastFrame=dict(new['lastFrame'],w=1)))]),early,v))
 # Exact current source row0 model with native camera, source
 # same frame receipt and current root authority at all eight events.
 def native_row_model(translated=True,mode=None):
  old=st({'display':1,'row':18});new=st({'display':1,'row':0});new['serial']=2
  R0=dict(x=37,y=192.5,width=231,height=458,right=268,bottom=650.5);R1=dict(R0,y=-1401.5,bottom=-943.5)if translated else dict(R0);S0=[0,986];S1=[0,2580]if translated else S0
  cam=oracle(['--camera','chart',231,458]);grant=dict(scene='S',camera='C',context=1);ident=dict(documentToken='d',timeOrigin=1,url='local',writes=0)
  def F(src,r,sc,o,z,d):return dict(grant,source=src,rect=r,scroll=sc,pixelRatio=1,backingAfter=[231,458],cameraMatrix=cam['matrix'],projection=cam['projection'],nativeLost=False,nativeLostAfter=False,currentCanvas=True,ordinal=o,afterOrdinal=z,before=dict(draws=d-1,clears=d-1),after=dict(draws=d,clears=d))
  f0=F(old,R0,S0,2,3,1);old['lastFrame']=frame_lease(f0);prefix=F(old,R1,S1,12,13,2)if translated else None;target=F(new,R1,S1,15,16,3 if translated else 2);new['lastFrame']=frame_lease(target)
  C0=dict(cam,**grant,rect=R0,scroll=S0,backing=[231,458],pixelRatio=1,renderOrdinal=2);C1=dict(cam,**grant,rect=R1,scroll=S1,backing=[231,458],pixelRatio=1,renderOrdinal=15)
  x=dict(ident,source=old,camera=C0,ordinal=5,time=5);z=dict(ident,source=new,camera=C1,ordinal=30,time=30)
  Evs=[];plan=[(t,p)for t in ('keydown','input','change','keyup')for p in ('early','bubble')];ords=[7,8,10,18,19,20,21,22]
  for i,(t,p)in enumerate(plan):
   f=f0 if i<3 else target;src=old if i<3 else new;val=18 if i<2 else 0;opt=dict(grant,matrix=cam['matrix'],projection=cam['projection'],inverse=cam['inverse'],scroll=S1,renderOrdinal=f['ordinal'])
   Evs.append(dict(ident,type=t,stage=p,phase=1 if p=='early'else 3,ordinal=ords[i],time=ords[i],token=1+i//2,id='r4-doc-row',tag='INPUT',targetCurrent=True,trusted=True,hidden=False,targetDocument=False,targetWindow=False,source=src,key='Home'if t in ('keydown','keyup')else None,range=dict(value=str(val),valueAsNumber=val,min='0',max='35',step='1',current=True,disabled=False),context=1,nativeLost=False,draws=f['after']['draws'],clears=f['after']['clears'],canvasRect=R1,backing=[231,458],pixelRatio=1,cameraLease=opt))
  N=dict(binds=[grant],events=Evs,frames=[f0,*([prefix]if prefix else []),target]);a=dict(key='Home',target={'display':1,'row':0})
  if mode=='old-value':Evs[3]['range']=dict(Evs[3]['range'],value='18',valueAsNumber=18)
  if mode=='foreign-source':Evs[1]['source']=dict(old,active='foreign')
  if mode=='foreign-camera':Evs[4]['cameraLease']=dict(Evs[4]['cameraLease'],camera='foreign')
  if mode=='wrong-scroll':Evs[2]['cameraLease']=dict(Evs[2]['cameraLease'],scroll=[0,999])
  if mode=='counter':Evs[0]['draws']=99
  if mode=='late':target['ordinal']=25;target['afterOrdinal']=26
  if mode=='extra-prefix':N['frames'].insert(1,dict(prefix,ordinal=11,afterOrdinal=11.5))
  if mode=='missing-release':N['events']=Evs[:-1]
  if mode=='old-after':N['frames'].append(dict(f0,ordinal=23,afterOrdinal=24))
  if mode=='foreign-prefix':prefix['cameraMatrix']=[0]*16
  native_row_action(a,x,z,N)
 yes(lambda:native_row_model(True));yes(lambda:native_row_model(False))
 for mode in ('old-value','foreign-source','foreign-camera','wrong-scroll','counter','late','extra-prefix','missing-release','old-after','foreign-prefix'):no(lambda mode=mode:native_row_model(True,mode))
 mkrect=lambda x,y,w,h:dict(x=x,y=y,width=w,height=h,right=x+w,bottom=y+h)
 cam=oracle(['--camera','overview',255,458]);cam['rect']=mkrect(0,0,255,458);q=st(ZERO,'overview');f=dict(source=q,cameraMatrix=cam['matrix'],projection=cam['projection'],rect=cam['rect'])
 yes(lambda:frame_camera_check(f,E))
 for mod in (dict(error='render failed'),dict(cameraMatrix=[0]*16),dict(projection=[0]*16),dict(source=dict(q,target=[0,0,0]))):no(lambda mod=mod:frame_camera_check(dict(f,**mod),E))
 yes(lambda:need(rect(dict(x=0,y=0,width=2,height=3,right=2,bottom=3)),'rect'))
 no(lambda:need(rect(dict(x=0,y=0,width=0,height=3,right=0,bottom=3)),'zero rect'))
 yes(lambda:hidden_label(dict(hidden=True,visible=False,dataset={'astroCidAbcdefgh':''},nodes=[],members=[]),{'astroCidAbcdefgh':''}))
 for mod in ({'hidden':False},{'dataset':{'owner':'foreign'}},{'nodes':[1]}):no(lambda mod=mod:hidden_label(dict(hidden=True,visible=False,dataset={'astroCidAbcdefgh':''},nodes=[],members=[])|mod,{'astroCidAbcdefgh':''}))
 yes(lambda:need(len(IMAGE_NAMES)==14,'exact image roster'))
 for t,k in [('abcdef12','astroCidAbcdef12'),('1bcdef12','astroCid-1bcdef12')]:
  h='<article id="r4-doc-root"><section><div id="r4-doc-frame"><span id="r4-doc-label" hidden data-astro-cid-'+t+'></span></div></section></article>'
  yes(lambda h=h,k=k:need(source_label_scope(h)=={k:''},'exact source native Astro dataset owner'))
  no(lambda h=h:source_label_scope(h.replace(' hidden',' hidden data-other')))

 bg,ink,border=LABEL_PALETTE['light'];style0=dict(fontFamily='"Twentieth Century", sans-serif',fontSize='13.76px',fontWeight='700',fontStyle='normal',textAlign='center',direction='ltr',writingMode='horizontal-tb',position='absolute',pointerEvents='none',display='block',visibility='visible',opacity='1',boxSizing='border-box',background='rgb(243, 233, 214)',color='rgb(36, 31, 27)',border=['1px']*4,borderColor=['rgb(138, 125, 100)']*4,rootFontSize='16px',padding=['3.52px','6.4px','3.52px','6.4px'],lineHeight='17.2px',letterSpacing='-0.344px')
 yes(lambda:label_style_source(style0,None,'light'))
 no(lambda:label_style_source(dict(style0,color='rgb(255, 0, 255)'),None,'light'))
 for row in E['states']['physical']['labels']:
  for j,original in enumerate(row['lines']):
   sz=row['initialFontSize']
   while any(font_label_ref(t,sz,'alphabetic')[0]>row['maxWidth']for t in row['lines']):sz-=1
   anchor=[row['width']/2,row['height']*(j+.5)/len(row['lines'])];adv,ref,rb,_=font_label_ref(original,sz,'alphabetic');metrics=[-rb[0],rb[2],-rb[1],rb[3]];mask=Image.new('L',(row['width'],row['height']));mask.paste(ref,(round(anchor[0]+rb[0]),round(anchor[1]+rb[1])))
   yes(lambda:line_shape(mask,original,sz,anchor,adv,metrics,row['maxWidth'],0,row))
   no(lambda:line_shape(Image.new('L',mask.size),original,sz,anchor,adv,metrics,row['maxWidth'],0,row))
 # Native selected label exact source O counter at source 13.76 px.
 for t in ('O','o'):
  native=Image.new('RGB',(20,24),bg);draw=ImageDraw.Draw(native);draw.text((10,12),t,font=ImageFont.truetype(FONT,14),fill=ink,anchor='mm');yes(lambda:need(small_signed_counter(native,t,'twentieth',13.76,ink,bg),'exact modeled source closed counter'))
  badNative=Image.new('RGB',native.size,bg);ImageDraw.Draw(badNative).text((10,12),'X'if t=='O'else'x',font=ImageFont.truetype(FONT,14),fill=ink,anchor='mm');no(lambda:need(small_signed_counter(badNative,t,'twentieth',13.76,ink,bg),'counterfeit crossed source closed counter'))
 # Native small label model: exact source O and counterfeit X retained in same ranges.
 for original,wrong in [('O','X'),('P','R'),('E','F'),('B','D')]:
  _,ref,_,_=font_label_ref(original,99,'alphabetic');_,alt,_,_=font_label_ref(wrong,99,'alphabetic');alt=alt.resize(ref.size,Image.Resampling.NEAREST)
  yes(lambda:signed_member(ref,ref,original));no(lambda:signed_member(alt,ref,original))
 # Modeled exact current native wrapper/source provenance (actual raw
 # offsets derived independently from current frozen runtime text).
 wf=runtime_stack_frames();ori='http://127.0.0.1:4444';sp=dict(file='/_astro/review.js',line=0,column=10,endLine=0,endColumn=20);trace='\n'.join(['Error',wf['stack'],wf['ray.intersectObject'],'    at picker ('+ori+'/_astro/review.js:1:12)','    at source ('+ori+'/_astro/review.js:1:16)'])
 yes(lambda:(source_stack_site(trace,sp,ori,'ray.intersectObject'),source_stack_site(trace,sp,ori,'ray.intersectObject',1)))
 for bad0 in (trace.replace('    at picker','    at foreign (<anonymous>:1:1)\n    at picker'),trace.replace('    at source','    at foreign (<anonymous>:1:1)\n    at source'),trace.replace(wf['ray.intersectObject'],wf['ray.setFromCamera'])):
  no(lambda bad0=bad0:(source_stack_site(bad0,sp,ori,'ray.intersectObject'),source_stack_site(bad0,sp,ori,'ray.intersectObject',1)))


 material=dict(path=[0],name='modeled exact source neutral',material=[dict(transparent=False,opacity=1,map=None,color='b8b9af',metalness=.66)])
 s0=dict(asset='physical',view='overview',pose=ZERO);matte=matte_rgb('light')
 yes(lambda:need(material_color((140,141,135),material,matte,s0),'modeled source neutral'))
 for px in [(255,0,255),(0,0,0),matte]:no(lambda px=px:need(material_color(px,material,matte,s0),'source neutral adversary'))

 for i in (0,1):
  Ebad=copy.deepcopy(E);Ebad['source']['embedded'][i]['sha256']='0'*64;no(lambda:map_palettes(Ebad))
 stable={(0,0):((10,10),material),(1,0):((30,10),material)};oldOracle=globals()['oracle']
 try:
  globals()['oracle']=lambda args,v:[{'hit':{'path':[0]},'surface':{'path':[0]}} for p in v['points']]
  bridge=Image.new('RGB',(50,30),matte);ImageDraw.Draw(bridge).rectangle((10,9,30,11),fill=(140,141,135))
  yes(lambda:source_bridge_proof(bridge,stable,s0,{},mkrect(0,0,50,30),None,matte,{(0,):material}))
  thin=Image.new('RGB',(50,30),matte);ImageDraw.Draw(thin).line((10,10,30,10),fill=(140,141,135))
  no(lambda:source_bridge_proof(thin,stable,s0,{},mkrect(0,0,50,30),None,matte,{(0,):material}))
 finally:globals()['oracle']=oldOracle
 cam=oracle(['--camera','overview',255,458]);cam['rect']=mkrect(0,0,255,458);g0=dict(meshes=E['states']['physical']['geometry']);x0=dict(camera=cam,source=s0,theme='light',layout={'label':{'visible':False}})
 ss=Image.new('RGB',(255,458),matte);no(lambda:raster_proof(ss,[0,0,255,458],x0,g0))
 ss.putdata([(70+i%43,15+(i//43)%43,150+i%61)for i in range(255*458)]);no(lambda:raster_proof(ss,[0,0,255,458],x0,g0))
 sz=99;fa=sz*1753/2048;fd=sz*477/2048;sh=35
 o=dict(advance=500,inkMetrics=[250,250,45,18],middleMetrics=dict(advance=500,inkMetrics=[250,250,45,18],alphabeticBaseline=-sh,fontBounds=[fa-sh,fd+sh]),alphabeticMetrics=dict(advance=500,inkMetrics=[250,250,80,-17],alphabeticBaseline=0,fontBounds=[fa,fd]))
 yes(lambda:baseline_pair(o,sz))
 for q in (dict(o,middleMetrics=dict(o['middleMetrics'],fontBounds=[1,1])),dict(o,middleMetrics=dict(o['middleMetrics'],fontBounds=[1000,1000])),dict(o,middleMetrics=dict(o['middleMetrics'],alphabeticBaseline=sh)),dict(o,alphabeticMetrics=dict(o['alphabeticMetrics'],fontBounds=[1,1]))):
  no(lambda q=q:baseline_pair(q,sz))
 # Actual source-selected finite keyboard label; synthetic native-shaped
 # layout and pixels use exact source line box math (not a native capture).
 style0=copy.deepcopy(style0);tx='Observed inert red mushroom cap';F=ImageFont.truetype(FONT,14);ws=[max(3,round(F.getlength(q)+.3))for q in tx];W=sum(ws);b=mkrect(20,20,W+14.78125,26.234375)
 def center_fixture(dx=0,dy=0,alter=None,phase=0,text0=None):
  tx= 'Observed inert red mushroom cap' if text0 is None else text0;ws=[max(3,round(F.getlength(q)+.3))for q in tx];W=sum(ws);b=mkrect(20,20,W+14.78125,26.234375)
  line=mkrect(b['x']+(b['width']-W)/2+dx,b['y']+5.515625+dy,W,15);l=dict(visible=True,style=copy.deepcopy(style0),rect=b,members=[],nodes=[tx],text=tx,lines=[line])
  im=Image.new('RGB',(W+56,68),matte_rgb('light'));draw=ImageDraw.Draw(im);draw.rectangle((20,20,math.floor(b['right']+.5)-1,math.floor(b['bottom']+.5)-1),fill=LABEL_PALETTE['light'][0],outline=LABEL_PALETTE['light'][2])
  x=line['x']
  for i,(ch,w)in enumerate(zip(tx,ws)):
   l['members'].append(dict(char=ch,node=0,start=i,end=i+1,rect=mkrect(x,line['y'],w,15)))
   if not ch.isspace():draw.text((x+w/2+phase,line['y']+7.5),alter[1]if alter and i==alter[0]else ch,font=F,fill=LABEL_PALETTE['light'][1],anchor='mm')
   x+=w
  return l,im
 def centered(dx=0,dy=0):
  l,im=center_fixture(dx,dy);native_label_members(l);need(label_raster(im,{'layout':{'label':l},'theme':'light'})==len(tx.replace(' ','')),'modeled current source selected control complete glyph roster')
 yes(centered)
 for dx,dy in ((2,0),(3,0),(4,0),(-3,0),(0,2),(0,-2)):no(lambda dx=dx,dy=dy:centered(dx,dy))
 l,_=center_fixture();q=copy.deepcopy(l);q['members'][5]['rect']=mkrect(q['members'][5]['rect']['x']+1,q['members'][5]['rect']['y'],q['members'][5]['rect']['width']-1,15);no(lambda:native_label_members(q))

 def floated(alter=None,phase=0,text0=None):
  l,im=center_fixture(alter=alter,phase=phase,text0=text0);native_label_members(l);need(label_raster(im,{'layout':{'label':l},'theme':'light'})==len(l['text'].replace(' ','')),'exact current source finite native-shaped selected glyph proof')
 for alt in ((0,'X'),(0,'Q'),(1,'p'),(3,'z'),(4,'x'),(6,'w'),(tx.index('h'),'X'),(tx.index('m'),'n')):no(lambda alt=alt:floated(alt))
 for name in ('Observed inert red mushroom cap','Observed long blue passive hood pull','Observed dark blind right flank inset','One same immutable printed chart surface backing'):
  for phase in (0,.25,-.25):yes(lambda name=name,phase=phase:floated(phase=phase,text0=name))
 # Actual independent source ray and same native source camera/renderer
 # shape, modeled receipts only. Co-forging arm+hit never grants authority.
 rv='controls';W,H=323,458;R=mkrect(26,200,W,H);cam0=oracle(['--camera',rv,W,H]);origin='http://127.0.0.1:9999';file='/_astro/model.js';site=dict(file=file,line=0,column=0,endLine=0,endColumn=40);raySites=[{},dict(file=file,raySetup=site,rayIntersect=site,rayCall=site)]
 wf=runtime_stack_frames();trace=lambda wrapper:'\n'.join(['Error',wf['stack'],wf[wrapper],'    at '+origin+file+':1:2','    at '+origin+file+':1:3'])
 src0=st(ZERO,view=rv);src0.update(selected=None,anchor=None,lastFrame=dict(x=26,y=200,width=W,height=H,ratio=1,w=W,h=H));name='Observed inert red mushroom cap'
 req=dict(asset='physical',pose=ZERO,view=rv,width=W,height=H,camera=cam0);loc=oracle(['--locate'],dict(req,name=name,owner='controls'));point=[round(R['x']+loc['x']),round(R['y']+loc['y'])];px=point[0]-R['x'];py=point[1]-R['y'];ex=oracle(['--ray'],dict(req,x=px,y=py));need(ex['hit']['name']==name,'exact independent native-shaped source red cap locator')
 def ray_fixture(translated=False):
  beforeR=mkrect(26,232,W,H)if translated else R;scroll=[0,32]if translated else[0,0]
  grant=dict(scene='scene-A',camera='camera-A',context=1,currentCanvas=True,canvas=DOC)
  initial=dict(src0,lastFrame=dict(x=beforeR['x'],y=beforeR['y'],width=W,height=H,ratio=1,w=W,h=H));latestSrc=dict(src0,lastFrame=dict(x=R['x'],y=R['y'],width=W,height=H,ratio=1,w=W,h=H))
  cam=dict(cam0,**initial,rect=R,camera='camera-A',scene='scene-A',context=1,currentCanvas=True,nativeLost=False,renderOrdinal=5,backing=[W,H],scroll=scroll,pixelRatio=1);armcam=dict(cam,**latestSrc,renderOrdinal=17 if translated else 5)
  def framed(r,sc,o,a,d,source):
   return dict(grant,source=source,rect=r,scroll=sc,nativeLost=False,nativeLostAfter=False,pixelRatio=1,backingAfter=[W,H],cameraMatrix=cam['matrix'],projection=cam['projection'],ordinal=o,afterOrdinal=a,after=dict(draws=d,clears=d))
  f0=framed(beforeR,[0,0],5,6,1,initial);f=framed(R,scroll,17,18,2,latestSrc)if translated else f0
  x=dict(ordinal=10,source=initial,camera=cam);z=dict(ordinal=100,source=dict(latestSrc,selected=name,anchor=dict(uuid='mesh-native',path=ex['hit']['path'],local=ex['hit']['local'])),camera=armcam)
  action=dict(point=point,independentRay=ex,locator=loc,mesh=name,target='controls',action=None,preGeometry='g');geom=dict(source=initial,camera=cam,meshes=[dict(uuid='mesh-native',name=name,path=ex['hit']['path'])])
  common=dict(trusted=True,targetCurrent=True,pointOwnsCanvas=True,pointOwner=DOC,primary=True,button=0,pointerType='mouse',pointerId=7,context=1,nativeLost=False,id=DOC,stage='early',x=point[0],y=point[1],canvasRect=R,backing=[W,H],pixelRatio=1)
  def opt(o):return dict(scene=cam['scene'],camera=cam['camera'],matrix=cam['matrix'],projection=cam['projection'],inverse=cam['inverse'],scroll=scroll,renderOrdinal=o)
  down=dict(common,type='pointerdown',ordinal=15,buttons=1,token=1,source=initial,draws=1,clears=1,cameraLease=opt(5));up=dict(common,type='pointerup',ordinal=20,buttons=0,token=2,source=latestSrc,draws=f['after']['draws'],clears=f['after']['clears'],cameraLease=opt(f['ordinal']))
  wit=dict(source=src0['active'],asset='physical',view=rv,serial=1,box={k:R[k]for k in ('x','y','width','height')},camera=cam['matrix'],projection=cam['projection'])
  arm=dict(ordinal=21,eventOrdinal=20,eventToken=2,camera=copy.deepcopy(armcam),witness=wit);rt=dict(ordinal=22,armOrdinal=21,eventOrdinal=20,eventToken=2,camera='camera-A',origin=ex['origin'],direction=ex['direction'],ndc=[2*px/W-1,1-2*py/H],stack=trace('ray.setFromCamera'))
  hit=dict(ordinal=23,armOrdinal=21,setupOrdinal=22,eventOrdinal=20,eventToken=2,camera=copy.deepcopy(armcam),origin=ex['origin'],direction=ex['direction'],hit=dict(ex['hit'],uuid='mesh-native'),stack=trace('ray.intersectObject'))
  N=dict(events=[down,up],arms=[arm],raySetups=[rt],hits=[hit],frames=[f0,f]if translated else[f0],binds=[grant]);return action,x,z,{'g':geom},N
 def ray_model(mode=None,translated=False):
  a,x,z,G,N=ray_fixture(translated);u=N['arms'][0]['camera'];h=N['hits'][0]['camera']
  if mode=='camera':u['camera']=h['camera']=N['raySetups'][0]['camera']='foreign-camera'
  if mode=='scene':u['scene']=h['scene']='foreign-scene'
  if mode=='event-source':N['events'][1]['source']=dict(N['events'][1]['source'],active='foreign-root')
  if mode=='down-source':N['events'][0]['source']=dict(N['events'][0]['source'],active='foreign-root',pose={'display':1,'row':0})
  if mode=='down-counter':N['events'][0]['draws']=N['events'][0]['clears']=900
  if mode=='down-owner':N['events'][0]['pointOwner']='foreign'
  if mode=='up-owner':N['events'][1]['pointOwner']='foreign'
  if mode=='both-owner':N['events'][0]['pointOwner']=N['events'][1]['pointOwner']='foreign'
  if mode=='down-camera':N['events'][0]['cameraLease']['camera']='foreign-camera'
  if mode=='down-lease':N['events'][0]['source']=dict(N['events'][0]['source'],lastFrame=dict(N['events'][0]['source']['lastFrame'],w=1))
  if mode=='backing':u['backing']=h['backing']=[1,1]
  if mode=='native-loss':u['nativeLost']=h['nativeLost']=True
  if mode=='grant-camera':N['binds'][0]['camera']='foreign-camera'
  if mode=='frame-camera':N['frames'][-1]['camera']='foreign-camera'
  if mode=='counter':N['events'][1]['draws']+=1
  if mode=='event-rect':N['events'][0]['canvasRect']=mkrect(0,0,W,H)
  if mode=='event-backing':N['events'][1]['backing']=[1,1]
  if mode=='lease':u['lastFrame']=h['lastFrame']=dict(src0['lastFrame'],x=0)
  if mode=='render-error':N['frames'][-1]['error']='render failed'
  if mode=='false-translation':N['frames'][0]['scroll']=[0,1]
  if mode=='extra-refresh':N['frames'].insert(1,dict(N['frames'][-1],ordinal=16,afterOrdinal=16.5))
  ray_check(a,x,z,G,N,E,raySites,origin,set())
 yes(ray_model);yes(lambda:ray_model(translated=True))
 for mode in ('camera','scene','event-source','down-source','down-counter','down-camera','down-lease','backing','native-loss','grant-camera','frame-camera','counter','render-error','event-rect','event-backing','lease'):no(lambda mode=mode:ray_model(mode))
 for mode in ('false-translation','extra-refresh'):no(lambda mode=mode:ray_model(mode,True))
 for mode in ('down-owner','up-owner','both-owner'):no(lambda mode=mode:ray_model(mode))
 def wheel_model(mode=None):
  a,x,z,G,N=ray_fixture();z['camera']=dict(z['camera'],projection=[q*2 for q in x['camera']['projection']]);a['delta']=[0,-120]
  row=dict(N['events'][0],type='wheel',delta=[0,-120,0,0])
  if mode=='foreign':row['pointOwner']='foreign'
  if mode=='null':row['pointOwner']=None
  if mode=='missing':del row['pointOwner']
  wheel_current([row],a,x,z)
 yes(wheel_model)
 for mode in ('foreign','null','missing'):no(lambda mode=mode:wheel_model(mode))
 # Modeled independent exact current chart source raster at CSS 323×458:
 # each source-derived projected pixel is colored by the actual source
 # geometry material, then the same proof rejects substituted bar widths.
 for p in (ZERO,{'display':1,'row':18},{'display':1,'row':0}):
  q=st(p);cr=oracle(['--camera','chart',323,458]);cr['rect']=mkrect(0,0,323,458);ex0=expected(q);gr=dict(meshes=ex0['geometry']);X=dict(source=q,camera=cr,theme='light',layout={'label':{'visible':False}});rows={tuple(v['path']):v for v in gr['meshes']};oldOracle=globals()['oracle']
  def chart_model(forged=False):
   im=Image.new('RGB',(323,458),matte_rgb('light'))
   def fixture(args,v):
    out=oldOracle(args,v)
    for pt,ray in zip(v['points'],out):
     h=raster_owner(ray,rows,q)
     if h is None:continue
     row=rows[h];pixel=rgb('#'+row['material'][0]['color'])
     if forged and h==tuple(q['parts']['chartA'if p['display']==0 else'chartB']['path']):pixel=rgb('#d8d5c6')
     im.putpixel((math.floor(pt[0]),math.floor(pt[1])),pixel)
    return out
   try:globals()['oracle']=fixture;chart_pixels(im,X,gr)
   finally:globals()['oracle']=oldOracle
  yes(chart_model);no(lambda:chart_model(True))
 # Narrow exact source marker geometry/shader model; source old actual
 # raw native images are independently replayed outside this model.
 p={'display':0,'row':18};w=231;h=458;cam=oracle(['--camera','chart',w,h]);rows={tuple(q['path']):q for q in oracle(['--state'],dict(asset='physical',pose=p,view='chart'))['geometry']}
 pts=[[109+.5-37,426+.5+j-193]for j in (0,-1,1)]+[[109+.5+a-37,426+.5+b-193]for a in (-.375,-.125,.125,.375)for b in (-.375,-.125,.125,.375)]
 rr=oracle(['--rays-normal'],dict(asset='physical',pose=p,view='chart',camera=cam,width=w,height=h,points=pts));marker=(5,21);back=(5,16);bar=(5,17);v=[-q for q in rr[0]['direction']]
 vals=[rows[k]['material'][0]for k in (marker,back)];A,B=[source_shader_rgb(q['color'],q['metalness'],q['roughness'],[0,0,1],v)for q in vals];im=Image.new('RGB',(270,650),B);im.putpixel((109,426),tuple(round(.75*a+.25*b)for a,b in zip(A,B)))
 yes(lambda:need(marker_pixel_support(im,(109,426),rr,rows,bar,marker),'modeled exact source registered marker, mixed footprint and native-like substrate'))
 for pix in ((255,0,255),B):
  q=im.copy();q.putpixel((109,426),pix);no(lambda q=q:need(marker_pixel_support(q,(109,426),rr,rows,bar,marker),'reject erased or foreign marker'))
 q=im.copy();q.putpixel((109,425),(0,0,0));q.putpixel((109,427),(0,0,0));no(lambda:need(marker_pixel_support(q,(109,426),rr,rows,bar,marker),'reject co-forged substrate neighbors'))
 for k in (0,1,3):
  q=copy.deepcopy(rr);q[k]['hit']['path']=[999];no(lambda q=q:need(marker_pixel_support(im,(109,426),q,rows,bar,marker),'reject foreign source marker or substrate'))
 q=copy.deepcopy(rr);q[3]['hit']['worldNormal']=[0,1,0];no(lambda:need(marker_pixel_support(im,(109,426),q,rows,bar,marker),'reject foreign current source normal'))
 q=copy.deepcopy(rr);q[3]=copy.deepcopy(q[1]);no(lambda:need(marker_pixel_support(im,(109,426),q,rows,bar,marker),'reject wrong independent source footprint'))
 for scope,w in ROW_PHASES.items():
  a=Image.new('L',w[0],255);b=a.copy();no(lambda a=a,b=b,scope=scope,w=w:need(exact_source_row_phase(a,b,scope,w[1]),'reject forged source row profile masks'))
 # Exact current original-source two finite actual direct image profiles.
 # Native RGB/coordinate fixtures from immutable second run, independently
 # recast all source rays, no synthetic current native event or depth data.
 rows={tuple(v['path']):v for v in E['states']['direct']['geometry']}
 for profile,sz,xy,points in [('mix',(301,458),(37,192.515625),R4_DIRECT_MIX),('coplanar',(664.625,458),(44.1875,193.3125),R4_DIRECT_COPLANAR)]:
  w,h=sz;r=mkrect(*xy,w,h);c=oracle(['--camera','overview',w,h]);c['rect']=r;ss=dict(asset='direct',view='overview',pose=ZERO);matte=matte_rgb('light');pts=sorted(points)
  req=[q for p in pts for q in ([[p[0]+.5-r['x'],p[1]+.5-r['y']]]+r4_direct_subpoints(p,r))]
  if profile=='mix':req+=r4_direct_subpoints((203,475),r)+r4_direct_subpoints((203,485),r)
  rays=oracle(['--rays-normal'if profile=='mix'else'--layers'],dict(ss,camera=c,width=w,height=h,points=req));need(len(rays)==len(req),'exact full current source independent mixed/paired source depth probes');outer=rays[17*len(pts):]
  yes(lambda:need(r4_direct_scope(ss,c,r,None,matte)==profile,'exact current direct source profile/view/camera'))
  rgb0=(106,154,173)if profile=='mix'else(21,24,25)
  def supports(p,px,rr,rows0=rows,outer0=outer):return r4_direct_mix_pixel(p,px,rows0,rr,outer0)if profile=='mix'else r4_direct_coplanar_pixel(p,px,rows0,rr)
  yes(lambda:need(all(supports(p,rgb0,rays[17*k:17*k+17])for k,p in enumerate(pts)),'all finite original actual source pixel colors independently supported'))
  p=pts[0];rr=rays[:17]
  no(lambda:need(supports(p,(255,0,255),rr),'foreign pixel'))
  no(lambda:need(supports(p,rgb0,rr[:-1]),'missing independent source witness'))
  no(lambda:need(supports((p[0]+99,p[1]),rgb0,rr),'foreign exact source pixel coordinate'))
  k=R4_DIRECT_COBALT if profile=='mix'else R4_DIRECT_CHARCOAL
  for mod in (dict(owner='foreign'),dict(name='foreign'),dict(material=[dict(rows[k]['material'][0],opacity=.5)])):
   no(lambda mod=mod:need(supports(p,rgb0,rr,dict(rows,**{})|{k:dict(rows[k],**mod)}),'foreign same-source owner/material'))
  for mod in (dict(asset='history'),dict(pose=dict(display=1,row=18)),dict(view='front')):
   no(lambda mod=mod:need(r4_direct_scope(dict(ss,**mod),c,r,None,matte)==profile,'foreign source asset/pose/view'))
  no(lambda:need(r4_direct_scope(ss,dict(c,matrix=[0]*16),r,None,matte)==profile,'foreign source camera'))
  no(lambda:need(r4_direct_scope(ss,c,r,mkrect(0,0,10,10),matte)==profile,'selected label cannot overlap source-only original profile'))
  if profile=='mix':
   no(lambda:need(supports(p,rgb0,[rr[0]]*17),'single source color instead of real two-owner geometry'))
   no(lambda:need(supports(p,rgb0,rr,outer0=outer[:-1]),'missing exact source adjacent background'))
   badRay=copy.deepcopy(rr);badRay[1]['hit']['face']=badRay[1]['surface']['face']=999
   no(lambda:need(supports(p,rgb0,badRay),'foreign source mixed edge face'))
  else:
   for mode in ('wrong-layer','wrong-distance','wrong-world','wrong-face','wrong-normal','missing-layer','reversed-order'):
    badRay=copy.deepcopy(rr);q=badRay[0];l=q['layers']
    if mode=='wrong-layer':l[1]['path']=[99]
    if mode=='wrong-distance':l[1]['distance']+=.0001
    if mode=='wrong-world':l[1]['world'][0]-=.0001
    if mode=='wrong-face':l[1]['face']=999
    if mode=='wrong-normal':l[1]['worldNormal']=[0,0,1]
    if mode=='missing-layer':q['layers']=l[:1]
    if mode=='reversed-order':l[0],l[1]=l[1],l[0]
    no(lambda:need(supports(p,rgb0,badRay),'foreign or detached actual source ordered layer '+mode))
 # Prior second actual native source commit does not imply completed capture.
 run=copy.deepcopy(SECOND_EXPECTED['run']);jobs={'total_count':5,'jobs':[dict(x,head_sha=SECOND_HEAD,head_branch=SECOND_BRANCH,run_attempt=1)for x in copy.deepcopy(SECOND_EXPECTED['jobs'])]};arts={'total_count':5,'artifacts':copy.deepcopy(SECOND_EXPECTED['artifacts'])}
 yes(lambda:need(second_meta_values(run,jobs,arts)==SECOND_MARK,'exact second four capture RED and strict RED metadata model'))
 for key,val in [('head_sha','f'*40),('head_branch',BRANCH),('conclusion','success'),('run_attempt',2)]:no(lambda key=key,val=val:second_meta_values(run|{key:val},jobs,arts))
 for key,val in [('conclusion','success'),('head_sha','f'*40),('run_attempt',2)]:
  j=copy.deepcopy(jobs);j['jobs'][-1][key]=val;no(lambda j=j:second_meta_values(run,j,arts))
 j=copy.deepcopy(jobs);next(v for v in j['jobs'][-1]['steps']if v['number']==15)['conclusion']='success';no(lambda:second_meta_values(run,j,arts))
 for key,val in [('id',1),('digest','sha256:'+'0'*64),('size_in_bytes',1)]:
  a=copy.deepcopy(arts);a['artifacts'][0][key]=val;no(lambda a=a:second_meta_values(run,jobs,a))
 a=copy.deepcopy(arts);a['artifacts'][0]['workflow_run']['head_sha']='a'*40;no(lambda:second_meta_values(run,jobs,a))
 yes(lambda:second_strict_zero(['union.json'],b''))
 for names,body in [(['union.json'],b'{}'),(['union.json','capture.json'],b''),(['union.json','published/fake.js'],b''),([],b'')]:no(lambda names=names,body=body:second_strict_zero(names,body))
 # Exact source-shaped modeled partial record, not actual native evidence.
 o=SECOND_COUNTS['desktop'];old=dict(display=1,row=18);new=dict(display=1,row=0);rest=dict(display=0,row=18)
 def src(a,p):return dict(asset=a,pose=p,displayPose=p,active=a,roots={k:dict(uuid=k,visible=k==a)for k in ('physical','direct','history')})
 def seq(k,tag,key,oids,toks,member,vals,assets,poses):
  out=[]
  for i,(t,stage)in enumerate((t,s)for t in ('keydown','input','change','keyup')for s in ('early','bubble')):
   q=dict(current=True,disabled=False,value=vals[i]);q.update(dict(valueAsNumber=int(vals[i]),min='0',max='35',step='1')if member=='range'else{})
   out.append(dict(id=k,tag=tag,key=key if i in (0,1,6,7)else None,type=t,stage=stage,ordinal=oids[i],token=toks[i],trusted=True,targetCurrent=True,phase=1 if i%2==0 else 3,hidden=False,source=src(assets[i],poses[i]),**{member:q}))
  return out
 e=seq('r4-doc-row','INPUT','Home',o['rowOrdinals'],o['rowTokens'],'range',['18','18']+['0']*6,['physical']*8,[old]*3+[new]*5)
 h=seq('r4-doc-asset','SELECT','End',o['historyOrdinals'],o['historyTokens'],'selected',['direct']*2+['history']*6,['direct']*5+['history']*3,[rest]*8)
 def frame(pair,a,p):return dict(ordinal=pair[0],afterOrdinal=pair[1],source=src(a,p),after=dict(bad=0),nativeLostAfter=False,currentCanvas=True)
 f=[frame(o['rowFrames'][0],'physical',old),frame(o['rowFrames'][1],'physical',new),frame(o['historyFrame'],'history',rest)]
 chart=dict(row=0,displayChartId='R4-EXHIBIT-B',measurements=[dict(row=0,edgeIntervalPx=None,widthPx=None,widthMm=None)for _ in range(2)],differenceBMinusAMm=None)
 q=dict(schema='bts.protolaser.physical-native-capture.v1',case='desktop',revision=SECOND_HEAD,viewport=[1440,1000],snapshots=[dict(name='modeled-'+str(i))for i in range(o['counts']['snapshots']-2)]+[dict(name='chart-blank:after',ordinal=o['rowSnapshot'],controls=dict(row=dict(valueAsNumber=0)),source=src('physical',new)|dict(readOnlyChart=chart)),dict(name='original-history:before',ordinal=o['lastSnapshot'],source=src('direct',rest),controls=dict(asset=dict(value='direct')))],geometry=[0]*o['counts']['geometry'],images=[0]*o['counts']['images'],actions=[dict(name='modeled-'+str(i))for i in range(o['counts']['actions']-1)]+[dict(name='direct-overview')],native=dict(ordinal=o['terminalNative'],events=[dict(id='modeled')]*(o['native']['events']-16)+e+h,frames=[dict(ordinal=0)]*(o['native']['frames']-3)+f,measurements=[0]*o['native']['measurements'],arms=[0]*4,hits=[0]*4,raySetups=[0]*4,paints=[0]*7,digests=[0]*5,blobs=[0]*3,writes=[],themeWrites=[]),transport=dict(requests=[0]*32,responses=[0]*32,finished=[0]*32,failures=[],redirects=[],bodies={},serverBodies={}))
 yes(lambda:second_partial(q,'desktop'))
 for field,value in [('trusted',False),('source',src('direct',new)),('ordinal',999),('token',999)]:
  t=copy.deepcopy(q);t['native']['events'][-13][field]=value;no(lambda t=t:second_partial(t,'desktop'))
 for field,value in [('source',src('direct',rest)),('nativeLostAfter',True),('afterOrdinal',999)]:
  t=copy.deepcopy(q);t['native']['frames'][-1][field]=value;no(lambda t=t:second_partial(t,'desktop'))
 t=copy.deepcopy(q);t['transport']['serverBodies']={'fake':{}};no(lambda:second_partial(t,'desktop'))
 t=copy.deepcopy(q);t['snapshots'][-1]['name']='original-history:after';no(lambda:second_partial(t,'desktop'))
 # Finite third-actual native paired edge profiles. The source ray
 # fixtures below are independently generated from exact source geometry;
 # modeled native-like images do not represent historical native events.
 standrows={tuple(q['path']):q for q in E['states']['physical']['geometry']}
 row=standrows[R4_STAND];source=dict(asset='physical',view='overview',pose=ZERO)
 for rect0,profile in R4_STAND_PROFILES.items():
  r=mkrect(*rect0);c=oracle(['--camera','overview',r['width'],r['height']]);c['rect']=r
  yes(lambda:need(r4_stand_scope(source,c,r,None,matte_rgb('dark'))==profile,'exact finite actual stand source viewport scope'))
  for wrong in (dict(source,pose={'display':1,'row':18}),dict(source,asset='direct'),dict(source,view='controls')):
   no(lambda wrong=wrong:need(r4_stand_scope(wrong,c,r,None,matte_rgb('dark'))==profile,'wrong source stand scope'))
  pts=sorted(profile);req=[v for pt in pts for v in ([[pt[0]+.5-r['x'],pt[1]+.5-r['y']]]+r4_direct_subpoints(pt,r))]
  rr=oracle(['--rays-normal'],dict(asset='physical',pose=ZERO,view='overview',camera=c,width=r['width'],height=r['height'],points=req))
  for j,pt in enumerate(pts):
   rays=rr[17*j:17*j+17]
   yes(lambda:need(r4_stand_pixel(pt,(45,46,44),(45,46,44),row,rays,profile),'exact source facet footprint and paired native-like phase'))
   no(lambda:need(r4_stand_pixel(pt,(45,46,44),(44,46,44),row,rays,profile),'forged light paired pixel'))
   no(lambda:need(r4_stand_pixel(pt,(255,0,255),(255,0,255),row,rays,profile),'both paired pixels foreign'))
   q=copy.deepcopy(rays);q[-1]['hit']['worldNormal']=[1,0,0];no(lambda:need(r4_stand_pixel(pt,(45,46,44),(45,46,44),row,q,profile),'foreign actual facet normal'))
   q=copy.deepcopy(row);q['material'][0]['roughness']=.4;no(lambda:need(r4_stand_pixel(pt,(45,46,44),(45,46,44),q,rays,profile),'foreign exact source stand material'))
   no(lambda:need(r4_stand_pixel((pt[0],pt[1]+1),(45,46,44),(45,46,44),row,rays,profile),'unregistered paired source point'))
 # Current narrow chart A row18 source register, all 12 independently
 # cast center and 19 local marker/adjacent/subpixel source witnesses.
 p={'display':0,'row':18};r=mkrect(37,192.5,231,458);c=oracle(['--camera','chart',231,458]);c.update(rect=r,backing=[231,458],pixelRatio=1)
 q=st(p,'chart');x=dict(source=q,camera=c,theme='dark',layout={'label':{'visible':False}})
 rows={tuple(v['path']):v for v in oracle(['--state'],dict(asset='physical',pose=p,view='chart'))['geometry']};bar=(5,17);marker=(5,21)
 xs=[109,110,111,136,137,138,166,167,168,193,194,195];pts=[(u,425)for u in xs];groups=[(bar,[])for _ in range(15)]+[(marker,list(range(j,j+3)))for j in range(0,12,3)]
 rays=oracle(['--rays'],dict(asset='physical',pose=p,view='chart',camera=c,width=231,height=458,points=[[u+.5-r['x'],v+.5-r['y']]for u,v in pts]))
 req=[v for u in xs for v in ([[u+.5-37,426+.5+j-193]for j in (0,-1,1)]+[[u+.5+a-37,426+.5+b-193]for a in (-.375,-.125,.125,.375)for b in (-.375,-.125,.125,.375)])]
 rr=oracle(['--rays-normal'],dict(asset='physical',pose=p,view='chart',camera=c,width=231,height=458,points=req));im=Image.new('RGB',(320,844),matte_rgb('dark'))
 for j,u in enumerate(xs):
  z=rr[19*j:19*j+19];back=tuple(z[1]['hit']['path']);V=[-v for v in z[0]['direction']]
  a,b=[source_shader_rgb(rows[k]['material'][0]['color'],rows[k]['material'][0]['metalness'],rows[k]['material'][0]['roughness'],[0,0,1],V)for k in (marker,back)]
  im.putpixel((u,425),b);im.putpixel((u,427),b);im.putpixel((u,426),tuple(round(.75*v+.25*w)for v,w in zip(a,b)))
 g={'meshes':list(rows.values())}
 yes(lambda:need(exact_registered_marker(im,x,g,pts,groups,rays,rows,bar,marker,im.copy()),'modeled exact dark chart A native marker pair'))
 no(lambda:need(exact_registered_marker(im,x,g,pts,groups,rays,rows,bar,marker,None),'dark marker missing native pair'))
 for y in (425,426,427):
  altered=im.copy();altered.putpixel((109,y),(0,0,0));no(lambda altered=altered:need(exact_registered_marker(im,x,g,pts,groups,rays,rows,bar,marker,altered),'dark marker foreign paired source pixel'))
 badScope=copy.deepcopy(x);badScope['source']['pose']={'display':1,'row':18};no(lambda:need(registered_marker_scope(badScope,(5,18),marker),'dark B scope not authorized'))
 # Same-document native-shaped pair custody, using explicitly modeled
 # source snapshot fields and real in-memory PNG bytes, not a capture.
 c0=copy.deepcopy(c);c0.update(serial=1,renderOrdinal=5,scene='model-scene',camera='model-camera',context=1,currentCanvas=True,nativeLost=False);c1=dict(c0,serial=2,renderOrdinal=20)
 s0=dict(q,serial=1);s1=dict(q,serial=2);meta=dict(documentToken='model-doc',timeOrigin=32,url='http://127.0.0.1:3333'+ROOT,writes=0)
 L={'label':{'visible':False}};graphics={'draws':2}
 def snap(name,ord,source,camera,theme):return dict(meta,name=name,ordinal=ord,source=source,camera=camera,theme=theme,layout=L,graphics=graphics)
 nm='light-physical-chart-a';dn='dark-physical-chart-a';a=snap(nm+':before',6,s0,c0,'light');b=snap(nm+':after',10,s0,c0,'light');xx=snap(dn+':before',21,s1,c1,'dark');zz=snap(dn+':after',25,s1,c1,'dark')
 hh=dict(meta,name=nm+':geometry',ordinal=7,afterOrdinal=8,source=s0,camera=c0,meshes=list(rows.values()),labels=[]);gg=dict(hh,name=dn+':geometry',ordinal=22,afterOrdinal=23,source=s1,camera=c1)
 clip=[37,193,268,650];whole=io.BytesIO();im.save(whole,format='PNG');crop=io.BytesIO();im.crop(tuple(clip)).save(crop,format='PNG')
 fullB,cropB=whole.getvalue(),crop.getvalue();j=dict(name=nm,before=a['name'],after=b['name'],geometry=hh['name'],clip=clip,full=nm+'-viewport.png',model=nm+'-model.png',fullBytes=len(fullB),modelBytes=len(cropB),fullSha=SHA(fullB),modelSha=SHA(cropB));ii=dict(name=dn,clip=clip)
 class InMemoryModeledPath:
  def __truediv__(self,k):return io.BytesIO({j['full']:fullB,j['model']:cropB}[k])
 class ModeledPath(InMemoryModeledPath):
  def __truediv__(self,k):
   class P:
    def read_bytes(self):return {j['full']:fullB,j['model']:cropB}[k]
   return P()
 mr=ModeledPath()
 yes(lambda:need(paired_native_image(ii,xx,zz,gg,(j,a,b,hh),mr,[320,844]).tobytes()==im.tobytes(),'exact modeled same-document native pair custody'))
 for field,value in [('theme','dark'),('ordinal',22),('documentToken','foreign'),('layout',{'label':{'visible':True}})]:
  no(lambda field=field,value=value:paired_native_image(ii,xx,zz,gg,(j,dict(a,**{field:value}),b,hh),mr,[320,844]))
 for field,value in [('meshes',[]),('labels',[{'foreign':True}]),('camera',dict(c0,scene='foreign'))]:
  no(lambda field=field,value=value:paired_native_image(ii,xx,zz,gg,(j,a,b,dict(hh,**{field:value})),mr,[320,844]))
 no(lambda:paired_native_image(ii,xx,zz,gg,(dict(j,fullSha='0'*64),a,b,hh),mr,[320,844]))
 # Exact prior third all-four native GREEN but strict RED cannot be reclassified as qualified.
 run=copy.deepcopy(THIRD_EXPECTED['run']);jobs={'total_count':5,'jobs':[dict(x,head_sha=THIRD_HEAD,head_branch=THIRD_BRANCH,run_attempt=1)for x in copy.deepcopy(THIRD_EXPECTED['jobs'])]};arts={'total_count':5,'artifacts':copy.deepcopy(THIRD_EXPECTED['artifacts'])}
 yes(lambda:need(third_meta_values(run,jobs,arts)==THIRD_MARK,'exact third four capture GREEN and strict RED metadata model'))
 for key,val in [('head_sha','f'*40),('head_branch',BRANCH),('conclusion','success'),('run_attempt',2)]:no(lambda key=key,val=val:third_meta_values(run|{key:val},jobs,arts))
 for key,val in [('conclusion','success'),('head_sha','f'*40),('run_attempt',2)]:
  j=copy.deepcopy(jobs);j['jobs'][-1][key]=val;no(lambda j=j:third_meta_values(run,j,arts))
 j=copy.deepcopy(jobs);next(v for v in j['jobs'][-1]['steps']if v['number']==16)['conclusion']='success';no(lambda:third_meta_values(run,j,arts))
 for key,val in [('id',1),('digest','sha256:'+'0'*64),('size_in_bytes',1)]:
  a=copy.deepcopy(arts);a['artifacts'][0][key]=val;no(lambda a=a:third_meta_values(run,jobs,a))
 a=copy.deepcopy(arts);a['artifacts'][0]['workflow_run']['head_sha']='a'*40;no(lambda:third_meta_values(run,jobs,a))
 yes(lambda:third_strict_zero(['union.json'],b''))
 for names,body in [(['union.json'],b'{}'),(['union.json','capture.json'],b''),(['union.json','status.json'],b''),([],b'')]:no(lambda names=names,body=body:third_strict_zero(names,body))
 # Independently modeled source-shaped completed third capture, not actual native.
 blank=dict(row=0,displayChartId='R4-EXHIBIT-B',measurements=[dict(row=0,edgeIntervalPx=None,widthPx=None,widthMm=None)for _ in range(2)],differenceBMinusAMm=None)
 q=dict(schema='bts.protolaser.physical-native-capture.v1',case='desktop',revision=THIRD_HEAD,viewport=[1440,1000],snapshots=[dict(name='model-'+str(i))for i in range(97)]+[dict(name='original-history:after',source=dict(asset='history'),controls=dict(asset=dict(value='history',disabled=False),status='Exact installed historical reference · Original source geometry shown unchanged.')),dict(name='chart-blank:after',source=dict(pose={'display':1,'row':0},displayPose={'display':1,'row':0},readOnlyChart=blank),controls=dict(row=dict(valueAsNumber=0))),dict(name='terminal:before',source=dict(asset='physical',pose={'display':0,'row':18}),theme='dark',graphics=dict(bad=0,nativeLost=False,lossCalls=1,restoreCalls=1))],geometry=[0]*33,actions=[0]*34+[dict(name='gl-restore')],images=[0]*14,native=dict(arms=[0]*5,hits=[0]*5,raySetups=[0]*5,digests=[0]*5,blobs=[0]*3,paints=[0]*7,writes=[],themeWrites=[dict(key='bts_theme',after='dark')]),transport={k:[0]*32 for k in ('requests','responses','finished','bodies','serverBodies')})
 yes(lambda:third_capture_counts(q,'desktop'))
 for key,value in [('revision','a'*40),('viewport',[1440,999]),('geometry',[]),('images',[])]:no(lambda key=key,value=value:third_capture_counts(q|{key:value},'desktop'))
 t=copy.deepcopy(q);t['snapshots'][-3]['controls']['status']='Exact historical reference';no(lambda:third_capture_counts(t,'desktop'))
 t=copy.deepcopy(q);t['snapshots'][-2]['source']['pose']['row']=18;no(lambda:third_capture_counts(t,'desktop'))
 t=copy.deepcopy(q);t['snapshots'][-1]['graphics']['restoreCalls']=0;no(lambda:third_capture_counts(t,'desktop'))
 t=copy.deepcopy(q);t['transport']['serverBodies']=[];no(lambda:third_capture_counts(t,'desktop'))
 need(dict(positive=good,negative=bad)==SELFTEST_RECEIPT,'exact current modeled native QA receipt counts');print(json.dumps(dict(positive=good,negative=bad)))
def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--prior-meta',type=pathlib.Path);p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run',type=int);p.add_argument('--independent',type=pathlib.Path);p.add_argument('--prior-second-root',type=pathlib.Path);p.add_argument('--prior-second-check-only',action='store_true');p.add_argument('--prior-third-root',type=pathlib.Path);p.add_argument('--prior-third-check-only',action='store_true');a=p.parse_args()
 if a.selftest:selftest();return
 if a.prior_meta:print(json.dumps(prior_metadata(a.prior_meta),indent=2));return
 if a.prior_second_check_only:need(a.prior_second_root and a.independent,'exact second official partial RED history CLI');print(json.dumps(second_raw(a.prior_second_root,a.independent),sort_keys=True));return
 if a.prior_third_check_only:need(a.prior_third_root and a.independent,'exact third official native strict RED history CLI');print(json.dumps(third_raw(a.prior_third_root,a.independent),sort_keys=True));return
 need(a.prior_second_root and a.prior_third_root,'exact second and third original official RED raw historical proof')
 need(a.input and a.jobs and a.revision and a.run and a.independent and re.fullmatch(r'[0-9a-f]{40}',a.revision),'exact current physical native strict aggregate CLI')
 common=a.independent;prior=prior_history(common/'prior-first',common);frozen_inputs(common,common,a.revision,a.run);second=second_raw(a.prior_second_root,common);need(second==read(common/'prior-second-verified.json'),'exact independently retained second official RED receipt');third=third_raw(a.prior_third_root,common);need(third==read(common/'prior-third-verified.json'),'exact independently retained third official RED receipt')
 E=read(common/'oracle.json');need(E==oracle([]),'exact independently recomputed current canonical physical/original source geometry')
 sites=read(common/'sites.json');need(len(sites)==2 and [s['phase']for s in sites]==['render','ray'],'exact independently scanned current native lexical source render/ray')
 j=read(a.jobs);rows=j['jobs'];need(j['total_count']==len(rows)==5 and len({r['id']for r in rows})==5 and {r['name']for r in rows}=={'capture ('+c+')'for c in CASES}|{'strict-union'},'exact current official first natural native job roster')
 for r in rows:
  need(r['head_sha']==a.revision and r['run_id']==a.run and r['head_branch']==BRANCH and r['run_attempt']==1,'exact current official job source revision and attempt')
  if r['name']!='strict-union':need(r['status']=='completed'and r['conclusion']=='success','actual completed official native physical capture')
  else:need(r['status']in ('in_progress','completed')and r['conclusion'] in (None,'success'),'actual current strict aggregate job')
 need({q.name for q in a.input.iterdir()if q.is_dir()}=={'protolaser-physical-'+c for c in CASES},'exact four current native physical artifact directories')
 result=[case_check(a.input/('protolaser-physical-'+c),E,sites,common/'published',c,a.revision,a.run,common)for c in CASES]
 print(json.dumps(dict(schema='bts.protolaser.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,priorFirst=prior,priorSecond=second,priorThird=third,rows=result,scope='Focused standalone documentary physical reconstruction and dry visual interaction only; no actual laser or equipment process, hardware, XR, calibration, or formal acceptance.'),indent=2))
if __name__=='__main__':main()
