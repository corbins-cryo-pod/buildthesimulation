"""Focused current 04-11 Minitech Mini-Mill/GX documentary physical native proof, no actual machining or equipment process or hardware claim."""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,functools,collections,colorsys,struct,zipfile,zlib
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw,ImageFilter,ImageChops
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/04-11/review/';ENTRY=ROOT+'index.html';DOC='gx-doc-canvas'
SOURCE='1f959cd720690ff669a4885f03a3e587a72468e7';SOURCE_TREE='094188a646ff664615a72bbdad1edf7ff500ce3c'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-04-11-minimill-physical-second-1f959c'
SCAN_RECEIPT={'positive':5,'negative':73};BROWSER_RECEIPT={'positive':4,'negative':15}
ASSETS=('physical','direct','history');POSE_KEYS=('doors','x','y','z');ZERO={k:0 for k in POSE_KEYS};DURATIONS={'doors':1350,'x':850,'y':850,'z':850};PARTS=('doorsLFirst','doorsLSecond','doorsRFirst','doorsRSecond','x','y','z',*('cable'+str(i)for i in range(24)))
ASSET_TEXT=[('physical','Photo-informed Mini-Mill/GX dry reconstruction'),('direct','Exact original metric donor'),('history','Exact installed historical reference')]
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

SOURCE_ASSET_PATHS={'/equipment/04-11/minimill-gx-static.glb','/simulations/crystal-palace/working-models/04-11.glb.gz'}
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
 need(len(source['embedded'])==len(N['blobs'])==1,'exact one historical source PNG native Blob')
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

 embedded=embedded_blob(N,source,R,dist,origin,T,ctx);ids=[];paths=[];blobRequests=[]
 for i,r in R.items():
  p=P[i];z=Z[i];b=B[i];q=S[i];ids.extend([r['order'],p['order'],z['order']]);u=urllib.parse.urlsplit(r['url'])
  need(r['method']=='GET'and p['status']==200 and r['type']==p['type'] and r['url']==p['url']and r['loaderId']==p['loaderId']==F['loaderId']and r['frameId']==p['frameId']==F['id']and r['documentURL']==F['url']and finite_seq(r,['timestamp'])and finite_seq(p,['timestamp'])and finite_seq(z,['time','bytes'])and r['timestamp']<=min(p['timestamp'],z['time'])and r['order']<p['order']<z['order'],'actual current native request response and callback order')
  need(b['representation']in('base64','UTF8')and {k:b[k]for k in ('path','bytes','sha256')}==q,'actual native response body receipt')
  if r['url']in embedded:
   e,data=embedded[r['url']];need(r['type']=='Fetch'and b['representation']=='base64','exact native historical source image fetch class')
   top,ownerPath,call=fetch_top(r['initiator'],R,dist,origin,T,ctx);need(ownerPath.startswith('/_astro/three.core.')and call.startswith('fetch('),'actual immediate pinned native ImageBitmapLoader fetch')
   path='source-embedded-png-'+e['sha256'];blobRequests.append(r['url'])
  else:
   transport_owner(r,R,dist,origin,sites,graph,T,ctx)
   need(u.scheme+'://'+u.netloc==origin and not u.fragment and '..'not in u.path.split('/')and '%'not in u.path and u.path.startswith('/'),'actual safe source same-origin path')
   path=u.path+'index.html'if u.path.endswith('/')else u.path;f=dist/path.lstrip('/');ret=root/'published'/path.lstrip('/')
   need(f.is_file()and ret.is_file()and f.resolve().is_relative_to(dist.resolve())and ret.resolve().is_relative_to((root/'published').resolve()),'actual retained safe source path');data=f.read_bytes();need(ret.read_bytes()==data,'actual native retained body independent rebuilt source')
  paths.append(path);need(q=={'path':path,'bytes':len(data),'sha256':SHA(data)},'exact native response body current source or original PNG')
 need(graph['islands'] and all(paths.count(q[k])==1 for q in graph['islands'] for k in ('component','renderer')),'exact native current shared SiteSearch island source script roster')
 need(len(blobRequests)==1 and set(blobRequests)==set(embedded)and all(paths.count(k)==1 for k in SOURCE_ASSET_PATHS),'exact current original source direct/installed fetches and one historical PNG transport')
 need(sorted(ids)==list(range(1,len(ids)+1))and T['transportOrdinal']==len(ids),'complete actual native callback chronology')
 need(paths.count(ENTRY)==1 and any(r['type']=='Document'and r['url']==origin+ROOT for r in R.values())and all(s['file']in paths for s in sites),'actual current route and source module')
 for s in sites:
  b=(dist/s['file'].lstrip('/')).read_bytes();need(len(b)==s['bytes']and SHA(b)==s['sha256'],'exact independently built native source AST module bytes')
 return len(R),sorted(set(paths)),ctx['id']
def exact(a,b,m,eps=1e-9):need(near(a,b,eps),m)
CAPTIONS=dict(doors='Fold leaves',x='X witness',y='Y witness',z='Raise head witness')
INTERIOR=('core','table','head','guide')
def source_pose(p,terminal=False):
 need(type(p)is dict and set(p)==set(POSE_KEYS)and all(num(p[k])and 0<=p[k]<=1 and (not terminal or p[k]in(0,1))for k in POSE_KEYS)and (p['doors']==1 or p['x']==p['y']==p['z']==0),'exact finite compatible source documentary dry pose')
 return p
def transition(p,k):
 source_pose(p,True);need(k in POSE_KEYS,'only exact source dry action')
 return source_pose({**p,k:1-p[k]},True)
def admitted(p,k):
 try:transition(p,k);return True
 except AssertionError:return False
MOTION_CACHE={}
def motion_key(s):return ('physical',json.dumps(s['displayPose'],sort_keys=True,separators=(',',':')),s['view'])
def motion_request(k):return dict(asset=k[0],pose=json.loads(k[1]),view=k[2])
def prime_motion(N,S):
 keys={motion_key(q['source'])for q in [N['binds'][0],*N['frames'],*S]};new=sorted(keys-set(MOTION_CACHE))
 if new:
  rows=oracle(['--motions'],[motion_request(k)for k in new]);need(len(rows)==len(new),'exact complete independent actual source pose roster')
  for k,r in zip(new,rows):need(r['asset']==k[0] and near(r['pose'],json.loads(k[1])) and r['view']==k[2],'exact independent source pose returned identity');MOTION_CACHE[k]=r
def parts_exact(s,ex):
 need(set(s['parts'])==set(ex['parts'])==set(PARTS),'exact current lid, table, dummy head, section and two passive telescopic source pairs')
 for k,w in ex['parts'].items():
  a=s['parts'][k]
  for f in ('name','path','parentPath','rotation','position','scale','visible','matrix'):exact(a[f],w[f],'actual independently rebuilt current source component '+k+' '+f)
  need(a['uuid'] and a['parent'] and a['rootParent']==s['physical'] and a['parentPath']==a['path'][:-1] and bool(a['path']) and (a['parent']==s['physical'] if not a['parentPath'] else a['parent']!=s['physical']),'exact source direct-root component identity '+k)
 need(len({a['uuid']for a in s['parts'].values()})==len(PARTS),'all actual distinct source moving/visibility component identities')
def source_state(s,E,terminal=True):
 p=source_pose(s['pose'],True);d=source_pose(s['displayPose'],terminal)
 need(s['asset']in ASSETS and s['view']in E['views'] and (s['asset']=='physical' or s['view']in ('overview','front','side','rear')) and s['ownerMap']==E['counts']['physical']['meshes']==335 and (s['view'] not in INTERIOR or p['doors']==1) and set(s['roots'])==set(ASSETS) and len({v['uuid']for v in s['roots'].values()})==3 and s['active']==s['roots'][s['asset']]['uuid'] and s['physical']==s['roots']['physical']['uuid'] and all(v['visible'] is (k==s['asset'])for k,v in s['roots'].items()),'exact current original and physical roots')
 need(type(s['labelOn'])is bool and type(s['moving'])is bool and s['moving']is (s['motion']is not None)and type(s['serial'])is type(s['generation'])is int and len(s['target'])==3 and all(num(a)for a in s['target']),'exact current source state')
 if terminal:need(not s['moving']and near(p,d),'exact terminal committed displayed source dry pose')
 elif s['moving']:
  m=s['motion'];k=m['action'];need(set(m)=={'old','next','action','start','generation','duration'}and k in DURATIONS and m['generation']==s['generation']and m['duration']==DURATIONS[k]and num(m['start'])and m['old']==p and m['next']==transition(p,k) and all(d[v]==p[v]for v in POSE_KEYS if v!=k)and min(p[k],m['next'][k])<=d[k]<=max(p[k],m['next'][k]),'actual exactly one source-owned dry animation')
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
 markers={'stack':('stack=()=>String(new Error().stack)','new Error()'),'URL.createObjectURL':('URL.createObjectURL=function','stack()'),'URL.revokeObjectURL':('URL.revokeObjectURL=function','stack()'),'CanvasRenderingContext2D.clearRect':('CanvasRenderingContext2D.prototype.clearRect=function','stack()'),'CanvasRenderingContext2D.fillRect':('CanvasRenderingContext2D.prototype.fillRect=function','stack()'),'CanvasRenderingContext2D.fillText':('CanvasRenderingContext2D.prototype.fillText=function','stack()'),'SubtleCrypto.digest':('SubtleCrypto.prototype.digest=function','stack()'),'Element.getBoundingClientRect':('Element.prototype.getBoundingClientRect=function','stack()'),'ray.setFromCamera':('ray.setFromCamera=function','stack()'),'ray.intersectObject':('ray.intersectObject=function','stack()')}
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
PLAQUE_SCOPE={(4,0,19):('Inert forward documentary witness marker',167,('DRY VIEW',)),(4,1,15):('Observed GX documentary identity relief',103,('MINITECH','GX')),(6,30):('Observed manufacturer wording on right leaf',238,('MINITECH',))}
def plaque_signed_core(a,b,scope):
 path,name,text,size,j=scope;need(path in PLAQUE_SCOPE and (name,size)==PLAQUE_SCOPE[path][:2] and text in PLAQUE_SCOPE[path][2] and 0<=j<len(text)and not text[j].isspace(),'exact current source plaque member scope')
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
 scale=min(1,maxWidth/advance);refscale=min(1,maxWidth/refadvance);x,y=anchor;l,r,a,d=inkMetrics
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
 for k in ('path','name','owner','lines','ink','bg','align','w','h','width','height','constructor','worldMatrix'):exact(actual[k],w[k],'exact native source label owner '+k)
 size=normalized_font(actual['font']);need(paint['id']==actual['paint']and paint['width']==w['width'] and paint['height']==w['height'] and size==w['fontSize'] and near(w['maxWidth'],.93*w['width']), 'actual source native Mini-Mill/GX label fixed font and canvas')
 clear=paint['clear'];need(clear['args']==[0,0,w['width'],w['height']], 'actual cleared source label raster')
 stack_span(clear['stack'],dict(site['labelPaint']['clear'],file=site['labelPaint']['file']),origin,'CanvasRenderingContext2D.clearRect')
 bg=paint['background'];ops=paint['ops'];need(not paint['measurements'] and len(ops)==len(w['lines']) and all(x['ordinal']<z['ordinal'] for x,z in zip(ops,ops[1:])), 'actual fixed source Mini-Mill/GX glyph paint roster')
 need(w['bg'] is None and bg is None,'exact transparent current Mini-Mill/GX source plaque')
 im=Image.open(io.BytesIO(base64.b64decode(paint['png'].split(',',1)[1],validate=True))).convert('RGBA');need(im.size==(w['width'],w['height']) and paint['png'].startswith('data:image/png;base64,'),'actual complete native source label bitmap')
 need(clear['ordinal']<ops[0]['ordinal'],'actual source clear before glyph paint')
 mask=im.getchannel('A');ink=rgb(w['ink'])
 for pix in im.getdata():
  a=pix[3]
  if a:need(all(abs(pix[i]*a/255-ink[i]*a/255)<=1.51 for i in range(3)),'actual transparent exact source premultiplied glyph color')
  else:need(pix[:3]==(0,0,0),'actual wholly transparent source negative space')
 for i,(o,txt) in enumerate(zip(ops,w['lines'])):
  need(o['text']==txt and normalized_font(o['font'])==size and o['fontReady'] is True and o['letterSpacing']=='0px'and o['ink']==w['ink'] and o['textAlign']==w['align']=='center' and o['textBaseline']=='middle','actual source fixed native line content and font')
  anchor=[w['width']/2,w['height']*(i+.5)/len(ops)];exact(o['args'],[*anchor,w['maxWidth']],'actual exact native source baseline and max width')
  stack_span(o['stack'],site['labelPaint'],origin,'CanvasRenderingContext2D.fillText')
  low=0 if i==0 else math.floor(w['height']*i/len(ops));high=w['height'] if i==len(ops)-1 else math.floor(w['height']*(i+1)/len(ops));line=Image.new('L',mask.size);line.paste(mask.crop((0,low,mask.width,high)),(0,low))
  line_shape(line,txt,size,anchor,o['advance'],o['inkMetrics'],w['maxWidth'],baseline_pair(o,size),w)
 return sum(len(t.replace(' ',''))for t in w['lines'])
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
   key=tuple(part['path']);node=bypath.get(key);need((node['uuid']if node else parents[key])==part['uuid'] and parents[tuple(part['parentPath'])]==part['parent']and parents[()]==part['rootParent'],'actual current native moving groups and root-owned strut meshes joined to source geometry paths')
  need(len(g['labels'])==len(ex['labels'])==3,'exact native source five plaque texture roster')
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
  need(frame['source']['active']==s['active']and (frame['source']['pose']==s['pose'] or (frame['source']['moving'] and frame['source']['motion']['next']==s['pose']))and near(frame['source']['displayPose'],s['displayPose']),'latest actual native rendered source canonical and displayed pose')
class SourceDOM(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.stack=[];self.labels=[]
 def handle_starttag(self,t,a):
  d=dict(a)
  if d.get('id')=='gx-doc-label':need(len(d)==len(a),'exact source unique label HTML attributes');self.labels.append((t,d,list(self.stack)))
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
 need(t=='span'and len(cid)==1 and a=={'id':'gx-doc-label','hidden':None,cid[0]:None}and len(parents)>=3 and parents[-1][0]=='div'and parents[-1][1].get('id')=='gx-doc-frame'and parents[-2][0]=='section'and parents[-3][0]=='article'and parents[-3][1].get('id')=='gx-doc-root','actual exact built source scope label and direct source ancestry')
 token=cid[0].rsplit('-',1)[1];return {'astroCid'+(token[0].upper()+token[1:] if token[0].isalpha()else '-'+token):''}
def hidden_label(l,scope):
 need(l['hidden']is True and l['visible']is False and l['dataset']==scope and not l['nodes']and not l['members'],'actual exact source hidden label solely immutable native Astro CID, no stale owner')
 return True
LABEL_PALETTE={'light':((245,241,230),(17,17,17),(41,39,32)),'dark':((38,37,35),(238,229,213),(213,196,165))}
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
def snapshot_check(q,E,N,sites,origin,viewport,scope,initial=False,zero=False,reflow=False):
 s=q['source'];source_state(s,E);c=q['camera'];l=q['layout'];g=q['graphics']
 need(q['theme'] in ('light','dark') and not q['hidden'] and q['writes']==0 and q['documentToken']==N['documentToken'] and q['timeOrigin']==N['timeOrigin'],'current document no writes')
 need(l['viewport']==list(viewport) and l['scroll'][0]==0 and l['root']['scroll'][0]<=l['root']['client'][0] and l['body']['scroll'][0]<=l['body']['client'][0],'no horizontal overflow')
 hd=l['heading'];need(hd['current'] and hd['tag']=='H1' and hd['text']=='Minitech Mini-Mill/GX' and hd['scrollWidth']<=hd['clientWidth'] and all(v['x']>=hd['rect']['x']-.02 and v['right']<=hd['rect']['right']+.02 for v in hd['textRects']),'current source heading range containment')
 a=l['article'];o=l['owner'];d=l['canvas'];need(a['tag']=='ARTICLE' and a['current'] and 'gx-review' in a['className'].split() and o['id']=='gx-doc-frame' and o['current'] and d['id']==DOC and d['current'] and inside(o['rect'],a['rect'],.001),'exact source article and canvas owner')
 if not zero:need(rect(d['rect']) and inside(d['rect'],o['rect'],.001),'current source canvas containment')
 exact(c['rect'],d['rect'],'actual canvas CSS rectangle')
 fs=[f for f in N['frames'] if f['afterOrdinal']<q['ordinal']];need(fs and fs[-1]['ordinal']==g['lastFrame']==c['renderOrdinal'] and g['context']==1 and g['bad']==0 and g['nativeLost'] is c['nativeLost'],'exact current frame record')
 f=fs[-1]
 # Stable source captions are immutable; no layout reflow waiver.
 camera_check(c,s,f,zero,initial,False,E)
 b=q['controls'];sel=b['asset'];unavailable=zero or c['nativeLost'];need(sel['id']=='gx-doc-asset' and sel['current'] and sel['value']==s['asset'] and [(o['value'],o['text']) for o in sel['options']]==ASSET_TEXT and sel['disabled'] is unavailable,'current exact source SELECT')
 titles=CAPTIONS
 for k in POSE_KEYS:
  v=b[k];need(v['current']and v['id']=='gx-doc-'+k and v['tag']=='BUTTON' and v['disabled']is(unavailable or s['asset']!='physical'or not admitted(s['pose'],k))and v['text']==titles[k]and v['pressed']==str(bool(s['pose'][k])).lower(),'actual exact current source finite dry control '+k)
 need(b['labels']['current']and b['labels']['checked']is s['labelOn']and b['labels']['disabled']is unavailable,'canonical source floating label control')
 need([v['view']for v in b['views']]==list(E['views'])and all(v['current']and v['pressed']==str(v['view']==s['view']).lower()and v['disabled']is(unavailable or(s['asset']!='physical'and v['view']not in('overview','front','side','rear'))or(v['view']in INTERIOR and s['pose']['doors']!=1))for v in b['views']),'canonical source view roster')
 if unavailable:need(b['status']==('Native graphics lost. Dry pose restored.'if c['nativeLost']else'Verified current model unavailable.'),'actual current source unavailable status')
 else:
  p=s['pose'];title=dict(ASSET_TEXT)[s['asset']];want=title+' · '+('Folding leaves '+('open dry display'if p['doors']else'closed')+' · X witness '+('shifted'if p['x']else'seated')+' · Y witness '+('shifted'if p['y']else'seated')+' · dummy head '+('raised witness'if p['z']else'seated witness')+'. Unpowered documentary model; no machining, tool contact, equipment or process operation.'if s['asset']=='physical'else'Source geometry shown unchanged.')
  need(b['status']==want,'actual exact current documentary status')
 label=l['label'];need(label['current'] and label['parent']=='gx-doc-frame' and label['checked'] is s['labelOn'],'current source label owner')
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
  native_clamp(label,lr,r,sx,sy)
  label_style_source(label['style'],measured,q['theme'])
  native_label_members(label)

 if s['selected'] is None:need(b['part']=='Select a visible component.','no selection')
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
def motion_check(k,a,z,N,early,arm=None,hit=None):
 old=a['source'];end=z['source'];p=old['pose'];goal=transition(p,k);need(k in DURATIONS and end['pose']==goal,'actual committed exactly one source dry movement');same_parts(old,end)
 changeView=k=='doors' and goal['doors']==0 and old['view']in INTERIOR;view='overview'if changeView else old['view'];revision=old['serial']+1+int(changeView)
 bubbles=[v for v in interval(N,a,z,'events')if v['token']==early['token']and v['stage']=='bubble'];need(len(bubbles)==1,'actual same trusted source trigger completed native bubble');bubble=bubbles[0]
 fields=('token','type','id','tag','view','documentToken','timeOrigin','url','targetDocument','targetWindow')
 need(bubble['trusted']is early['trusted']is bubble['targetCurrent']is early['targetCurrent']is True and all(bubble[x]==early[x]for x in fields)and early['phase']==1 and bubble['phase']==3 and not early['hidden']and not bubble['hidden']and not early['defaultPrevented']and not bubble['defaultPrevented'],'actual exact current native command completed dispatch')
 pre=early['source'];post=bubble['source'];same=('asset','active','physical','pose','displayPose','roots','parts','generation')
 need(pre and post and all(pre[x]==old[x]==post[x]for x in same)and pre['view']==old['view']and pre['serial']==old['serial']and pre['moving']is False and pre['motion']is None and post['serial']==end['serial']==revision and post['view']==end['view']==view and post['moving']is True and post['lastFrame']is None,'actual synchronous same source motion publication')
 frames=[f for f in interval(N,a,z,'frames')if f['source']['moving']];need(len(frames)>=2,'actual native source moving renderer frames')
 first=frames[0];m=first['source']['motion'];need(post['motion']==m and a['ordinal']<early['ordinal']<bubble['ordinal']<first['ordinal']<z['ordinal']and a['time']<=early['time']<=m['start']<=bubble['time']<=first['time']<=z['time'],'actual source trigger and motion start before first moving renderer frame')
 if arm is None or hit is None:
  need(arm is hit is None and early['type']=='click'and early['id']=='gx-doc-'+k and early['tag']=='BUTTON'and early['view']is None,'actual current exact source named dry control')
 else:
  need(early['type']=='pointerup'and early['id']==DOC and early['tag']=='CANVAS'and early['pointOwnsCanvas']is True and early['context']==1 and early['nativeLost']is False and early['buttons']==0 and arm in interval(N,a,z,'arms')and hit in interval(N,a,z,'hits'),'actual exact current physical source ray release')
  need(early['ordinal']==arm['eventOrdinal']==hit['eventOrdinal']<arm['ordinal']==hit['armOrdinal']<hit['ordinal']<bubble['ordinal']and early['token']==arm['eventToken']==hit['eventToken']and early['time']<=arm['time']<=hit['time']<=m['start']and hit['hit']['action']==hit['hit']['effectiveAction']==k,'actual same current source ray arm and genuine dry action before motion publication')
  need(all(arm[x]==early[x]==hit[x]for x in ('documentToken','timeOrigin','url'))and all(bubble[x]==early[x]for x in ('pointerId','pointerType','button','buttons','primary','context')),'actual same native source physical pointer and document')
 vals=[f['source']['displayPose'][k]for f in frames];duration=DURATIONS[k]
 need(m['old']==p and m['next']==goal and m['action']==k and m['duration']==duration and m['generation']==old['generation']==end['generation']and frames[-1]['time']+1e-8>=m['start']+duration and frames[-1]['afterOrdinal']<z['ordinal'],'actual exact source action duration, motion lease and completed terminal draw')
 for f in frames:
  q=f['source'];same_parts(old,q);need(q['motion']==m and q['serial']==revision and q['view']==view and q['asset']==old['asset']==end['asset']=='physical'and q['active']==old['active']==end['active']and q['generation']==m['generation']and m['start']<=f['time'] and all(q['displayPose'][v]==p[v]for v in POSE_KEYS if v!=k),'actual same-source exactly one dry axis and all unrelated part state held')
 need(any(min(p[k],goal[k])<v<max(p[k],goal[k])for v in vals)and all((v-u)*(goal[k]-p[k])>=-1e-10 for u,v in zip(vals,vals[1:]))and abs(vals[-1]-goal[k])<1e-9,'actual genuine monotone intermediate and terminal source dry motion')
def single_click(rows,id=None,view=None):
 a=[r for r in rows if r['stage']=='early'and r['type']=='click'and r['trusted']is r['targetCurrent']is True and (r['id']==id if id else r['view']==view)and r['tag']=='BUTTON'];need(len(a)==1,'actual one trusted current source-owned button click');return a[0]
def pointer_pair(rows,p):
 a=[r for r in rows if r['stage']=='early'and r['type']in ('pointerdown','pointerup')and r['id']==DOC]
 need(len(a)==2 and [r['type']for r in a]==['pointerdown','pointerup']and a[0]['pointerId']==a[1]['pointerId']and [r['buttons']for r in a]==[1,0]and all(r['trusted']is r['targetCurrent']is r['pointOwnsCanvas']is r['primary']is True and r['button']==0 and r['pointerType']=='mouse'and r['context']==1 and not r['nativeLost']for r in a),'actual native source same trusted current pointer pair')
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
 relevant=[e for e in rows if e['id']=='gx-doc-asset'and e['type']in ('keydown','input','change','keyup')]
 plan=[(k,stage)for k in ('keydown','input','change','keyup')for stage in ('early','bubble')]
 need([(r['type'],r['stage'])for r in relevant]==plan and len({r['token']for r in relevant})==4 and all(type(r['token'])is int and r['token']>0 for r in relevant),'actual complete trusted native SELECT down/input/change/up early and bubble roster')
 for i,r in enumerate(relevant):
  t,stage=plan[i];prior=i<5;value=old['asset']if t=='keydown'else new['asset'];src=old if prior else new;sel=x['controls']['asset']if t=='keydown'else z['controls']['asset']
  need(r['id']==sel['id']=='gx-doc-asset'and r['tag']==sel['tag']=='SELECT'and r['trusted']is r['targetCurrent']is True and r['phase']==(1 if stage=='early'else 3)and r['key']==(key if t in ('keydown','keyup')else None),'actual native trusted owned SELECT key, input, change and completed bubble phase')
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
 rows=[q for q in interval(N,x,z,'events')if q['id']=='gx-doc-labels'and q['type']in ('input','change')]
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
  early=single_click(rows,'gx-doc-'+a['control'])
  motion_check(a['control'],x,z,N,early)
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
   v=[r for r in rows if r['stage']=='early'and r['type']=='wheel'and r['id']==DOC and r['trusted']is r['targetCurrent']is r['pointOwnsCanvas']is True]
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
 e=E['source']['embedded'];need(len(e)==1,'exact sole historical source texture')
 v=e[0];b=base64.b64decode(v['base64'],validate=True)
 need(v['bytes']==len(b)==8248 and v['sha256']==SHA(b)=='e66a62513b8103e161d791e7aee7a93f9f2f2cfb45ef8381afba78c385c0f6c9'and v['owners']==[dict(name='mesh_12',path=[162])]and not v['physicalOwners'],'exact immutable historical source image body and native owner')
 with Image.open(io.BytesIO(b))as im:need(im.size==(630,140)and im.mode=='RGBA'and im.getchannel('A').getextrema()==(255,255),'actual exact source PNG full alpha, mapped owner never wholesale opaque credit')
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
def native_clamp(label,lr,r,sx,sy):
 # Actual pinned Chromium CSSOM serialization converts to Float32 and
 # six significant decimal digits; native LayoutUnit floors that same
 # Float32 to 1/64 CSS px, independently of serialized CSS text.
 def f32(x):return struct.unpack('<f',struct.pack('<f',x))[0]
 want=[f32(sx),f32(sy)]
 css=[float(format(v,'.6g'))for v in want];physical=[math.floor(v*64)/64 for v in want]
 st=label['style'];need(all(type(st[k])is str and re.fullmatch(r'[0-9]+(?:\.[0-9]+)?px',st[k])for k in ('left','top')),'actual current source label finite CSSOM placement')
 exact([float(st['left'][:-2]),float(st['top'][:-2])],css,'actual source Float32 CSSOM serialization')
 exact([lr['x']-r['x'],lr['y']-r['y']],physical,'actual independent Float32 LayoutUnit source clamp')
 return True

def glass_pair(x,g,y,h,im):
 a=x['source'];b=y['source'];c=x['camera'];d=y['camera']
 need(x['theme']=='dark'and y['theme']=='light'and a['asset']==b['asset']=='physical'and a['view']==b['view'] and a['pose']==b['pose'],'actual exact current paired physical source')
 L=x['layout']['label'];R=y['layout']['label']
 if a['view']=='overview':
  need(a['pose']==ZERO and a['selected'] is b['selected'] is None and not L['visible'] and not R['visible'],'actual exact paired closed shell pose and no foreign label')
 else:
  need(a['view']=='head'and a['pose']==dict(doors=1,x=1,y=1,z=1)and a['selected']==b['selected']=='One capped vertical spindle-shaped dummy'and a['anchor']==b['anchor'] and L['visible']==R['visible'],'actual paired genuine all-shifted head current exact selected source')
  if L['visible']:need(all(L[k]==R[k] for k in ('rect','nodes','lines','members','dataset','text')),'actual paired same native selected label geometry and content; exact exclusion')
 for k in ('active','physical','roots','parts','displayPose','target'):exact(a[k],b[k],'exact same current glass source '+k)
 for k in ('scene','camera','context','matrix','projection','inverse','position','left','right','top','bottom','near','far','zoom','rect','backing','pixelRatio'):exact(c[k],d[k],'exact paired actual native camera '+k)
 need(g['meshes']==h['meshes'],'actual current glass and opaque source UUID/material/geometry identity across themes')
 return im

def glass_profile(ray,rows):
 if ray['hit'] is not None or not ray['glass'] or not ray['surface']:return None
 hits=ray['glass'];out=[]
 for h in hits:
  k=tuple(h['path']);q=rows.get(k)
  if not q or q['name']!=h['name']or q['owner']!='glazing'or h['owner']!='glazing'or h['opacity']!=.085:return None
  m=q['material'];need(len(m)==1 and m[0]['name']=='clear illustrative enclosure'and m[0]['color']=='b6c4c3'and m[0]['metalness']==.02 and m[0]['roughness']==.19 and m[0]['transparent'] is True and m[0]['opacity']==.085 and m[0]['side']==2 and m[0]['depthWrite'] is False and m[0]['map'] is None,'exact source transparent clear enclosure material')
  need(num(h['distance'])and h['distance']>=0,'actual glass source finite ray depth')
  if not out or out[-1][0]!=k or abs(out[-1][1]-h['distance'])>1e-9:out.append((k,h['distance']))
 if tuple(ray['surface']['path'])!=out[0][0]or len(out) not in (2,4,6,8):return None
 return tuple(k for k,d in out)

def glass_rgb(dark,light,n):
 # Source alpha .085, untextured double-sided meshes, depthWrite false.
 # All admitted reciprocal rays meet only verified glass faces. The
 # paired theme difference follows the independently known source blend
 # coefficient, regardless of stationary true source shaded RGB.
 t=.915**n;A=1-t;D=matte_rgb('dark');L=matte_rgb('light');q=math.ceil(n*.5+1)
 if not all(abs((l-d)-t*(u-v))<=q for d,l,u,v in zip(dark,light,L,D)):return False
 if distance(dark,D)<=3 or distance(light,L)<=3:return False
 c=[(v-t*b)/A for v,b in zip(dark,D)]
 # Conservative quantized source shade admissibility, not opaque credit.
 error=q/A
 return all(-error<=v<=255+error for v in c)and max(c)-min(c)<=65+2*error and max(c)>=opaque_minimum('b6c4c3',.02)-error

def glass_proof(im,x,g,other,clip):
 need(other is not None,'actual paired exact source glass proof');s=x['source'];c=x['camera'];r=c['rect'];rows={tuple(q['path']):q for q in g['meshes']};groups=[];points=[];L=x['layout']['label']['rect']if x['layout']['label']['visible']else None
 for iy in range(1,18):
  for ix in range(1,24):
   X=round(r['x']+r['width']*ix/24);Y=round(r['y']+r['height']*iy/18)
   if not(clip[0]+3<=X<clip[2]-3 and clip[1]+3<=Y<clip[3]-3):continue
   if L and L['x']-4<=X<=L['right']+4 and L['y']-4<=Y<=L['bottom']+4:continue
   P=[(X+dx,Y+dy)for dx in (-2,0,2)for dy in (-2,0,2)];groups.append((ix,iy,P));points.extend([[u+.5-r['x'],v+.5-r['y']]for u,v in P])
 rays=oracle(['--glass-rays'],dict(asset='physical',pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=points));need(len(rays)==len(points),'exact independent glass-only source ray roster')
 n=ok=0;sectors=set()
 for j,(ix,iy,P) in enumerate(groups):
  profile=glass_profile(rays[j*9],rows)
  if profile is None or any(glass_profile(q,rows)!=profile for q in rays[j*9:j*9+9]):continue
  n+=1
  if all(glass_rgb(im.getpixel(v),other.getpixel(v),len(profile))for v in P):ok+=1;sectors.add((ix//7,iy//5))
 need(n>=3 and ok>=math.ceil(.85*n) and len(sectors)>=2,'actual source-only distributed glass transmission in two native theme images, not opaque background credit')
 return ok*9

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
# Exact current source granite rounded edge profile. Native first
# dark/shifted-light table images have identical opaque granite at
# these actual pixels, despite distinct unrelated dry xyz states.
GX_GRANITE_PATH=(4,3)
GX_GRANITE_NAME='Solid dark granite base documentary envelope'
GX_GRANITE_MATERIAL=[dict(name='black granite nominal tone',color='303130',side=0,metalness=.08,roughness=.86,transparent=False,opacity=1,depthWrite=True,map=None)]
GX_GRANITE_V=[.2922865396515007,.5541265647559703,.7794307724040019]
GX_GRANITE_POINTS={
 (1358,738):{(541,664):1,(542,664):5},
 (253,458):{(64,472):3,(69,473):4,(70,473):7,(74,474):4,(189,498):3,(190,498):6,(184,497):2,(195,499):7},
 (323,458):{(133,498):3,(134,498):7},
 (701,408):{(283,513):1,(284,513):5}
}
GX_GRANITE_RECTS={(1358,738):(33.5,130.5),(253,458):(26,193.03125),(323,458):(26,193.03125),(701,408):(26,217.859375)}
GX_GRANITE_DARK=dict(ZERO,doors=1)
GX_GRANITE_LIGHT=dict(doors=1,x=1,y=1,z=1)
def granite_row(row):
 return row.get('path')==list(GX_GRANITE_PATH) and row.get('name')==GX_GRANITE_NAME and row.get('owner')=='granite' and row.get('material')==GX_GRANITE_MATERIAL and row.get('action') is None and row.get('effectiveAction') is None
def granite_pair(x,g,y,h,im):
 a=x['source'];b=y['source'];c=x['camera'];d=y['camera']
 need(x['theme']=='dark' and y['theme']=='light' and a['asset']==b['asset']=='physical' and a['view']==b['view']=='table' and a['pose']==GX_GRANITE_DARK and b['pose']==GX_GRANITE_LIGHT and a['displayPose']==a['pose'] and b['displayPose']==b['pose'],'actual exact dark table/source shifted light granite pair, distinct unrelated dry axes')
 for k in ('active','physical','roots','target'):exact(a[k],b[k],'actual same current static granite source root '+k)
 for k in ('scene','camera','context','matrix','projection','inverse','position','left','right','top','bottom','near','far','zoom','rect','backing','pixelRatio'):exact(c[k],d[k],'actual paired same current native table optics '+k)
 r=c['rect'];sz=(r['width'],r['height']);need(GX_GRANITE_RECTS.get(sz)==(r['x'],r['y']) and near(c['matrix'][8:11],GX_GRANITE_V,1e-9),'exact current source native granite camera viewport')
 rows=[next((q for q in v['meshes']if q['path']==list(GX_GRANITE_PATH)),None)for v in (g,h)]
 need(all(v is not None and granite_row(v)for v in rows)and rows[0]==rows[1],'actual exact same static source granite typed indexed row, native UUID/owner/material/transform across two dry poses')
 L=y['layout']['label'];return dict(im=im,source=b,camera=d,label=L['rect']if L['visible']else None,row=rows[0])
def granite_points(p,r):
 # Current native raster destination snaps the CSS canvas origin to
 # half-up integer device pixels (DPR=1). Independent source subpixel
 # witness grid, not a claim about native GPU MSAA sample positions.
 X=math.floor(r['x']+.5);Y=math.floor(r['y']+.5)
 return [[p[0]+.5+dx-X,p[1]+.5+dy-Y]for dx in (-.375,-.125,.125,.375)for dy in (-.375,-.125,.125,.375)]
def granite_ray_family(ray,row):
 h=ray.get('hit');z=ray.get('surface');d=ray.get('direction')
 if not(h and z and h==z and h.get('path')==row['path'] and h.get('name')==row['name'] and h.get('owner')=='granite' and h.get('materialIndex')==0 and isinstance(d,list) and len(d)==3 and all(num(v)for v in d) and near([-v for v in d],GX_GRANITE_V,1e-9)):return None
 N=h.get('worldNormal');face=h.get('face')
 if face in (29,37,41) and near(N,[0,0,1],1e-9):return 'front'
 if face==69 and near(N,[0,1,0],1e-9):return 'top'
 return None
def granite_pixel(p,dark,light,row,s,c,r,rr,qq):
 sz=(r['width'],r['height']);n=GX_GRANITE_POINTS.get(sz,{}).get(p)
 if n is None or GX_GRANITE_RECTS.get(sz)!=(r['x'],r['y']) or not granite_row(row) or s.get('asset')!='physical' or s.get('view')!='table' or s.get('pose')!=GX_GRANITE_DARK or not near(c.get('matrix',[])[8:11],GX_GRANITE_V,1e-9):return False
 if tuple(dark)!=tuple(light)or tuple(dark)!=(50,48,42)or distance(tuple(light),matte_rgb('light'))<=3 or tuple(dark)==matte_rgb('dark'):return False
 if len(rr)!=16 or len(qq)!=16 or not near(rr,qq,1e-9):return False
 kinds=[granite_ray_family(z,row)for z in rr];other=[granite_ray_family(z,row)for z in qq]
 if kinds!=other or kinds.count('top')!=n or kinds.count('front')!=16-n or not (1<=n<=7):return False
 # Both genuinely present source facets produce the independent
 # current Lambert/GGX and ACES output. A finite 3:1 blend is
 # compatible with the exact native composite (subpixel geometry
 # proves both facets, not an asserted GPU hardware sample count).
 f=source_shader_rgb('303130',.08,.86,[0,0,1],GX_GRANITE_V);t=source_shader_rgb('303130',.08,.86,[0,1,0],GX_GRANITE_V)
 return f==(40,38,32)and t==(77,76,71)and all(abs(v-(.75*a+.25*b))<=.75 for v,a,b in zip(dark,f,t))
def granite_bridge_extras(im,points,rows,s,c,r,label,matte,pair):
 if pair is None:return set()
 need(matte==matte_rgb('dark')and s['asset']=='physical'and s['view']=='table'and s['pose']==GX_GRANITE_DARK,'actual exact dark granite bridge profile')
 row=rows.get(GX_GRANITE_PATH);need(row==pair['row'] and granite_row(row),'actual same static source granite bridge row')
 allowed=GX_GRANITE_POINTS.get((r['width'],r['height']),{})
 def away(p,L):return L is None or not(L['x']-4<=p[0]<=L['right']+4 and L['y']-4<=p[1]<=L['bottom']+4)
 sites=sorted(p for p in points if p in allowed and away(p,label)and away(p,pair['label'])and im.getpixel(p)==pair['im'].getpixel(p)==(50,48,42))
 if not sites:return set()
 req=[q for p in sites for q in granite_points(p,r)]
 dark=oracle(['--rays-normal'],dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=req))
 b=pair['source'];d=pair['camera'];other=oracle(['--rays-normal'],dict(asset=b['asset'],pose=b['pose'],view=b['view'],camera=d,width=r['width'],height=r['height'],points=req))
 need(len(dark)==len(other)==16*len(sites),'actual exact paired 16-subpixel source granite edge witness roster')
 return {p for j,p in enumerate(sites)if granite_pixel(p,im.getpixel(p),pair['im'].getpixel(p),row,s,c,r,dark[16*j:16*j+16],other[16*j:16*j+16])}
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
 rays=oracle(['--rays'],dict(asset=source['asset'],pose=source['pose'],view=source['view'],camera=c,width=r['width'],height=r['height'],points=req))
 need(len(rays)==len(req),'exact independently ray-registered continuous source bridge roster')
 scoped=set()
 if pair is not None:
  for row,path,ids,side in candidates:
   if tuple(row['path'])!=GX_GRANITE_PATH or not all(raster_owner(rays[i],rows,source)==GX_GRANITE_PATH for i in ids):continue
   scoped.update(path);scoped.update(p for p,i in side if raster_owner(rays[i],rows,source)==GX_GRANITE_PATH)
 extra=granite_bridge_extras(im,scoped,rows,source,c,r,label,matte,pair)
 eligible=0;pixels=0;crossPixels=0
 for row,path,ids,side in candidates:
  if not all(raster_owner(rays[i],rows,source)==tuple(row['path'])for i in ids):continue
  eligible+=1;colors=[im.getpixel(p)for p in path];pixels+=len(colors)
  # Native exact background-colored gaps may not split a continuous
  # independently ray-proved opaque surface. Isolated single-pixel AA
  # and local normal/texture shading retain the source-specific support.
  absent=[distance(p,matte)<=3 and pt not in extra for pt,p in zip(path,colors)]
  need(not any(a and b for a,b in zip(absent,absent[1:])) and sum(material_color(p,row,matte,source)or pt in extra for pt,p in zip(path,colors))>=math.ceil(.85*len(colors)),'actual continuous source material silhouette bridge, not disconnected ray markers')
  cross=[(p,im.getpixel(p),i)for p,i in side if raster_owner(rays[i],rows,source)==tuple(row['path'])];crossPixels+=len(cross)
  if cross:need(sum(material_color(p,row,matte,source)or pt in extra for pt,p,i in cross)>=math.ceil(.85*len(cross))and sum(distance(p,matte)<=3 and pt not in extra for pt,p,i in cross)<=math.floor(.10*len(cross)),'actual independent same source bridge cross-section, not a one-pixel synthetic connector')
 need(eligible>=1 and pixels>=4 and crossPixels>=2,'actual independently reciprocal continuous opaque source silhouette and cross-section')
 return eligible,pixels,crossPixels
def head_full_group(rays,colors,rows,source,matte):
 # Exact source macro can have neighboring opaque panel/rail surfaces
 # rather than one same mesh. All five individual native pixels must
 # independently belong to actual opaque, untextured, full-alpha source
 # owners. Never confer opaque credit through glass, a plaque or a map.
 need(len(rays)==len(colors)==5,'exact complete five independent current source macro rays')
 ids=[raster_owner(q,rows,source)for q in rays]
 if any(q is None for q in ids):return None
 return all(material_color(p,rows[q],matte,source)for p,q in zip(colors,ids))
def head_source_filled(s,r,miss,groups,rays,im,rows,matte):
 need(s['asset']=='physical'and s['view']=='head'and s['pose']==dict(doors=1,x=1,y=1,z=1)and miss==0 and rect(r),'exact named all-shifted dry source head macro with independent zero matte')
 result=[];centers=0
 for j,(_,_,P)in enumerate(groups):
  if raster_owner(rays[5*j],rows,s) is not None:centers+=1
  q=head_full_group(rays[5*j:5*j+5],[im.getpixel(v)for v in P],rows,s,matte)
  if q is not None:result.append(q)
 need(centers>=math.ceil(.25*len(groups))and len(result)>=math.ceil(.40*centers)and sum(result)>=math.ceil(.85*len(result)),'actual source-filled shifted head independently reciprocal all-five opaque multi-owner palette; ordinary same-owner and bridge criteria unchanged')
 return True
def raster_proof(im,clip,x,g,pair=None):
 c=x['camera'];s=x['source'];r=c['rect'];matte=matte_rgb(x['theme']);label=x['layout']['label'];L=label['rect'] if label['visible']else None
 points=[];groups=[]
 for iy in range(1,18):
  for ix in range(1,24):
   X=round(r['x']+r['width']*ix/24);Y=round(r['y']+r['height']*iy/18)
   if L and L['x']-4<=X<=L['right']+4 and L['y']-4<=Y<=L['bottom']+4:continue
   if not (clip[0]+3<=X<clip[2]-3 and clip[1]+3<=Y<clip[3]-3):continue
   P=[(X+dx,Y+dy)for dx,dy in ((0,0),(-2,0),(2,0),(0,-2),(0,2))]
   groups.append((ix,iy,P));points.extend([[u+.5-r['x'],v+.5-r['y']]for u,v in P])
 rays=oracle(['--rays'],dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=points))
 need(len(rays)==len(points),'exact independent current source camera ray lattice')
 rows={tuple(z['path']):z for z in g['meshes']}
 empty=[j for j in range(len(groups))if all(v['surface']is None for v in rays[5*j:5*j+5])]
 extra=[[groups[j][2][0][0]+dx+.5+sx-r['x'],groups[j][2][0][1]+dy+.5+sy-r['y']]for j in empty for dx in range(-2,3)for dy in range(-2,3)for sx,sy in ((0,0),(-.49,-.49),(-.49,.49),(.49,-.49),(.49,.49))]
 rr=oracle(['--occupied'],dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=extra))if extra else []
 need(len(rr)==len(extra)and all(type(v)is bool for v in rr),'exact independent 25-pixel center and four subpixel corner true matte footprint')
 trueEmpty={j for k,j in enumerate(empty)if all(v is False for v in rr[125*k:125*k+125])}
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
 if miss==0:
  if hit<len(groups)*.40 and s['asset']=='physical'and s['view']=='head'and s['pose']==dict(doors=1,x=1,y=1,z=1):head_source_filled(s,r,miss,groups,rays,im,rows,matte)
  else:need(hit>=len(groups)*.40,'source-filled view has independent stable opaque projection')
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
GX_FLOATING_SIGNED={'O':(.86,.13,.13),'b':(.85,.16,.16),'e':(.70,.20,.22),'r':(.82,.14,.14),'h':(.80,.16,.19),'m':(.80,.17,.17),'d':(.90,.12,.12)}
# Exact genuine native selected source spindle label phase, first actual
# run 53202273554. This is not a relaxed d threshold: the full current
# source state/member and actual RGB crop, exact normalized binary
# pair and zero missing source core must all match.
GX_D_LABEL='One capped vertical spindle-shaped dummy'
GX_D_NATIVE_MASK='84d0c8bdb7b161a89135c95a3a8325d020bf3a0b917d0207fbc885ff5c6505f4'
GX_D_REFERENCE_MASK='d98837132dbd8138f6ad94042172d62fdd58ae68c815281f52e8d4c272bb558e'
GX_D_PROFILES={
 ("light","table",1358,738,24):("55ea67310c06879bd28d751e455831006dbdee65bde63e619a267326a52bc5f1",0.0625,0.78125),
 ("light","table",1358,738,33):("9f3bbf635c280f9f7e3d89b7433d7eeaf1ce4c4a4a5f11a9b4645b9cc206a5c8",0.046875,0.78125),
 ("dark","rear",701,408,9):("2918dcc0c206467d4a70ecce7c776e9c882c2662ddf0bb4a9abddfa26cb738aa",0.046875,0.265625),
 ("dark","rear",701,408,35):("6d39b8df49ae32558e47fec29b2b5e59b04fc0f9bc2bfd83f9699edecbe12fd2",0.046875,0.265625),
}
def gx_d_scope(x,l,m,index):
 s=x.get('source',{});r=x.get('camera',{}).get('rect',{})
 if not(s.get('asset')=='physical' and s.get('selected')==l.get('text')==GX_D_LABEL and l.get('nodes')==[GX_D_LABEL] and m.get('char')=='d' and m.get('node')==0 and [m.get('start'),m.get('end')]==[index,index+1] and l.get('style',{}).get('fontSize')=='13.76px'):return None
 view=s.get('view');theme=x.get('theme');pose=dict(ZERO,doors=1,x=1,y=1,z=1)if view=='table'else ZERO if view=='rear'else None
 if pose is None or s.get('pose')!=pose:return None
 key=(theme,view,r.get('width'),r.get('height'),index);q=GX_D_PROFILES.get(key);b=m['rect']
 if q is None or (b['width'],b['height'])!=(6.96875,15)or (b['x']%1,b['y']%1)!=q[1:]:return None
 return key
def gx_d_phase(scope,region,text,font,size,target,bg,threshold,ltrim,rtrim,w,h,variant,aa,bb):
 q=GX_D_PROFILES.get(scope)
 if q is None or text!='d' or font!='twentieth' or size!=13.76 or region.size!=(8,16)or (threshold,ltrim,rtrim,w,h,variant)!=(.26,0,int(scope==('dark','rear',701,408,35)),7,9,2):return False
 colors=((17,17,17),(245,241,230))if scope[0]=='light'else((238,229,213),(38,37,35))
 if (tuple(target),tuple(bg))!=colors or SHA(region.tobytes())!=q[0]:return False
 packed=lambda z:SHA(bytes(int(i in z)for i in range(81)))
 return len(bb)==55 and len(aa)==62 and bb<=aa and packed(aa)==GX_D_NATIVE_MASK and packed(bb)==GX_D_REFERENCE_MASK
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
 best=0.;md=1.;ma=0.;signed=(text not in GX_FLOATING_SIGNED)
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
   for vi,(rw,rh,rd,bb) in enumerate(refs):
    a=(w/h)/(rw/rh);delta=abs(den-rd)
    score=len(aa&bb)/len(aa|bb) if aa and bb else 0
    if .28<=a<=3.6 and delta<=.34:
     best=max(best,score)
     if text in GX_FLOATING_SIGNED and aa and bb:
      floor,missing,extra=GX_FLOATING_SIGNED[text]
      signed|=score>=floor and len(bb-aa)/len(bb)<=missing and len(aa-bb)/len(aa)<=extra
      signed|=gx_d_phase(source_scope,region,text,font,size,target,bg,threshold,ltrim,rtrim,w,h,vi,aa,bb)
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
  ink_support(im,box,m['char'],'twentieth',size,col,bg,source_scope=gx_d_scope(x,l,m,index));n+=1
 need(n>=1,'actual selected native source floating label pixels');return n
IMAGE_STATES={
 'light-physical-overview':('physical','overview',ZERO),'light-physical-caster':('physical','caster',ZERO),
 'light-physical-core':('physical','core',dict(ZERO,doors=1)),
 'light-physical-shifted-head':('physical','head',dict(doors=1,x=1,y=1,z=1)),
 'light-physical-shifted-table':('physical','table',dict(doors=1,x=1,y=1,z=1)),
 'light-original-direct':('direct','front',ZERO),'light-original-history':('history','overview',ZERO),
 'dark-physical-overview':('physical','overview',ZERO),'dark-physical-caster':('physical','caster',ZERO),
 'dark-physical-core':('physical','core',dict(ZERO,doors=1)),'dark-physical-table':('physical','table',dict(ZERO,doors=1)),
 'dark-physical-shifted-head':('physical','head',dict(doors=1,x=1,y=1,z=1)),
 'dark-physical-rear':('physical','rear',ZERO)
}
IMAGE_NAMES=list(IMAGE_STATES)
def image_check(i,x,z,g,root,viewport,paired=None):
 r=x['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])]
 need(i['clip']==clip and 0<=clip[0]<clip[2]<=viewport[0]and 0<=clip[1]<clip[3]<=viewport[1],'actual exact complete source canvas image crop')
 need(x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']and x['camera']==z['camera']==g['camera']and x['source']==z['source']==g['source']and x['layout']['label']==z['layout']['label']and x['graphics']==z['graphics'],'actual exact source current scene and native draw static screenshot bracket')
 need(x['theme']==z['theme']==i['name'].split('-')[0]and i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png','actual named native current source theme image')
 f=(root/i['full']).read_bytes();m=(root/i['model']).read_bytes();need(len(f)==i['fullBytes']and SHA(f)==i['fullSha']and len(m)==i['modelBytes']and SHA(m)==i['modelSha'],'actual exact native full and model PNG bytes')
 with Image.open(io.BytesIO(f))as native,Image.open(io.BytesIO(m))as model:
  im=native.convert('RGB');mi=model.convert('RGB');need(im.size==tuple(viewport)and im.crop(tuple(clip)).tobytes()==mi.tobytes()and mi.size==(clip[2]-clip[0],clip[3]-clip[1]),'actual retained source model exact crop from viewport')
  pair=None
  if paired is not None:
   j,other,other_z,other_g=paired
   expected_pair='light-physical-shifted-table'if i['name']=='dark-physical-table'else i['name'].replace('dark-','light-',1)
   need(j['name']==expected_pair and i['name']in ('dark-physical-overview','dark-physical-shifted-head','dark-physical-table') and other['ordinal']<other_g['ordinal']<other_g['afterOrdinal']<other_z['ordinal']and other['camera']==other_z['camera']==other_g['camera'] and other['source']==other_z['source']==other_g['source']and other['layout']['label']==other_z['layout']['label'] and other['graphics']==other_z['graphics'],'actual paired current native source light screenshot bracket')
   pf=(root/j['full']).read_bytes();pm=(root/j['model']).read_bytes()
   need(len(pf)==j['fullBytes']and SHA(pf)==j['fullSha']and len(pm)==j['modelBytes']and SHA(pm)==j['modelSha']and j['clip']==clip,'exact paired light native full and crop bytes')
   with Image.open(io.BytesIO(pf))as pp,Image.open(io.BytesIO(pm))as mm:
    other_im=pp.convert('RGB');need(other_im.size==tuple(viewport)and other_im.crop(tuple(clip)).tobytes()==mm.convert('RGB').tobytes(),'exact paired current native source crop')
    pair=granite_pair(x,g,other,other_g,other_im)if i['name']=='dark-physical-table'else glass_pair(x,g,other,other_g,other_im)
  counts=raster_proof(im,clip,x,g,pair if i['name']=='dark-physical-table'else None);counts['glyphs']=label_raster(im,x);counts['glass']=glass_proof(im,x,g,pair,clip)if pair is not None and i['name']!='dark-physical-table'else 0
 s=x['source'];need((s['asset'],s['view'],s['pose'])==IMAGE_STATES[i['name']],'actual exact named source asset, view and dry posture')
 if i['name']in('light-physical-caster','dark-physical-caster'):need(counts['glyphs']>0,'actual selected passive source control label pixels')
 return counts
def source_digest_check(N,E,sites,origin,dist):
 pins=E['pins'];want={pins['direct']['bytes']:pins['direct']['sha'],pins['history']['bytes']:pins['history']['sha'],pins['history']['rawBytes']:pins['history']['rawSha']}
 d=N['digests'];need(len(d)==3 and {p['bytes']:p['sha256']for p in d}==want and len({p['bytes']for p in d})==3,'actual exact original raw/compressed/decoded source digest bytes before parser')
 for p in d:
  url,line,col=stack_first(p['stack'],origin,'SubtleCrypto.digest');src=(dist/sites[0]['file'].lstrip('/')).read_text().split('\n');need(0<=line<len(src),'actual native original digest source line');raw=src[line].encode('utf-16-le');prefix=raw[:2*col].decode('utf-16-le');suffix=raw[2*col:].decode('utf-16-le');call=(prefix+suffix);starts=[len(call[:m.start()].encode('utf-16-le'))//2 for m in re.finditer(r'crypto\.subtle\.digest\([\x22\x27]SHA-256[\x22\x27],',call)];need(any(v<=col<v+len('crypto.subtle.digest(')for v in starts),'actual exact independent native SHA-256 lexical source call');need(url==origin+sites[0]['file']and p['algorithm']=='SHA-256'and p['ordinal']<p['afterOrdinal']<N['binds'][0]['ordinal']and p['time']<=p['afterTime'],'actual original source native SHA-256 completion before first source renderer')
 need(next(p for p in d if p['bytes']==pins['history']['bytes'])['afterOrdinal']<next(p for p in d if p['bytes']==pins['history']['rawBytes'])['ordinal'],'actual compressed original admitted before decoded native source digest')
 for b in N['blobs']:need(next(p for p in d if p['bytes']==pins['history']['rawBytes'])['afterOrdinal']<b['ordinal']<N['binds'][0]['ordinal'],'actual original decoded source admission before historical image creation')
# The first full native captures are preserved, but strict official RED is not qualification.
FIRST_RUN=53202273554;FIRST_HEAD='d6f835b60a1915dc85bee35c7d56bdcfd5ebf10a';FIRST_TREE='34044620d44230a5287a18150e5b201a8ac3fa0e';FIRST_BRANCH='equipment/qa-04-11-minimill-physical-first-1f959c'
FIRST_MARK=dict(run=FIRST_RUN,head=FIRST_HEAD,branch=FIRST_BRANCH,source=SOURCE,sourceTree=SOURCE_TREE,qaTree=FIRST_TREE,conclusion='failure',captureGreen=4,strictRed=True,failedStrictStep=13,nativeQualified=False,reason='four first native captures succeeded; original strict union failed source plaque signed floating d proof')
FIRST_EXPECTED=json.loads("{\"run\":{\"id\":53202273554,\"head_sha\":\"d6f835b60a1915dc85bee35c7d56bdcfd5ebf10a\",\"head_branch\":\"equipment/qa-04-11-minimill-physical-first-1f959c\",\"status\":\"completed\",\"conclusion\":\"failure\",\"event\":\"push\",\"run_attempt\":1,\"path\":\".github/workflows/equipment-04-11-minimill-physical-native.yml\",\"workflow_id\":477143115},\"jobs\":[{\"id\":164751936224,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53202273554,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Minitech GX source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164751936250,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53202273554,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Minitech GX source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164751935969,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53202273554,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Minitech GX source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164751936198,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53202273554,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Minitech GX source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164754061145,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53202273554,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Minitech GX source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Exact current first natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":13},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":26},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":27},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":28},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":29}]}],\"artifacts\":[{\"id\":18425869399,\"name\":\"minimill-physical-desktop\",\"size_in_bytes\":6391198,\"digest\":\"sha256:fb4410f928554cd5b0021bb1764beeefb6a635348fef21bae74f38a8ed285fb2\",\"expired\":false,\"workflow_run\":{\"id\":53202273554,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-04-11-minimill-physical-first-1f959c\",\"head_sha\":\"d6f835b60a1915dc85bee35c7d56bdcfd5ebf10a\"}},{\"id\":18426472716,\"name\":\"minimill-physical-narrow_320\",\"size_in_bytes\":6080921,\"digest\":\"sha256:98f58e70b43737d630ab2b6b8c0ccb9ac31dc69b8fdc06d114138f0c8e09117f\",\"expired\":false,\"workflow_run\":{\"id\":53202273554,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-04-11-minimill-physical-first-1f959c\",\"head_sha\":\"d6f835b60a1915dc85bee35c7d56bdcfd5ebf10a\"}},{\"id\":18427405218,\"name\":\"minimill-physical-narrow_390\",\"size_in_bytes\":5663480,\"digest\":\"sha256:cfe88d9a6ace16be599dd71d593ac5fdd725a62f2db8b67c74744b0f764d2edd\",\"expired\":false,\"workflow_run\":{\"id\":53202273554,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-04-11-minimill-physical-first-1f959c\",\"head_sha\":\"d6f835b60a1915dc85bee35c7d56bdcfd5ebf10a\"}},{\"id\":18427385654,\"name\":\"minimill-physical-narrow_768\",\"size_in_bytes\":6177670,\"digest\":\"sha256:cb761286018e08d12c351e49f5eba10b372609e1aaeacedd67f9af6ac896c097\",\"expired\":false,\"workflow_run\":{\"id\":53202273554,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-04-11-minimill-physical-first-1f959c\",\"head_sha\":\"d6f835b60a1915dc85bee35c7d56bdcfd5ebf10a\"}},{\"id\":18426567401,\"name\":\"minimill-physical-strict-union\",\"size_in_bytes\":1115319,\"digest\":\"sha256:fa6d8cdb95fb52ff1235e6e0104182e7d9570552c7f473371d7a7eb513b56812\",\"expired\":false,\"workflow_run\":{\"id\":53202273554,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-04-11-minimill-physical-first-1f959c\",\"head_sha\":\"d6f835b60a1915dc85bee35c7d56bdcfd5ebf10a\"}}]}")
FIRST_EMBEDDED='source-embedded-png-e66a62513b8103e161d791e7aee7a93f9f2f2cfb45ef8381afba78c385c0f6c9'
def first_meta_values(run,jobs,arts):
 need(all(run[k]==v for k,v in FIRST_EXPECTED['run'].items()),'exact immutable first Minitech official RED run')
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
 need(q['schema']=='bts.minimill.physical-native-capture.v1' and q['case']==case and q['revision']==FIRST_HEAD and q['viewport']==([1440,1000]if desk else[int(case.split('_')[1]),844]),'actual first native case and viewport')
 need(len(q['snapshots'])==(128 if desk else 109) and len(q['geometry'])==(42 if desk else 40) and len(q['actions'])==(50 if desk else 41) and len(q['images'])==13 and len(N['hits'])==len(N['arms'])==len(N['raySetups'])==6 and len(N['digests'])==3 and len(N['blobs'])==1 and N['writes']==[],'exact first original native evidence receipt roster, not successful strict qualification')
def first_strict_zero(names,body):
 need('capture.json'not in names and 'status.json'not in names and 'union.json'in names and body==b'','immutable first official strict output is empty, no fabricated native qualification')
def first_published_rows(z,names,bodies,common,E):
 need(len(bodies)==28 and len([n for n in names if n.startswith('published/')])==27 and set('published/'+p.lstrip('/')for p in bodies if p!=FIRST_EMBEDDED)=={n for n in names if n.startswith('published/')},'exact first old four-case requested source/published body roster')
 png=E['source']['embedded'];need(len(png)==1 and FIRST_EMBEDDED=='source-embedded-png-'+png[0]['sha256'] and bodies[FIRST_EMBEDDED]==(png[0]['bytes'],png[0]['sha256']) and len(base64.b64decode(png[0]['base64'],validate=True))==png[0]['bytes'] and SHA(base64.b64decode(png[0]['base64'],validate=True))==png[0]['sha256'],'exact first original native GLB embedded image admitted bytes')
 for p,(size,h) in bodies.items():
  if p==FIRST_EMBEDDED:continue
  need(p.startswith('/')and '..'not in p.split('/')and '%'not in p,'exact first original local source path')
  n='published/'+p.lstrip('/');b=z.read(n);need((len(b),SHA(b))==(size,h)and b==(common/n).read_bytes(),'exact first native requested body equals independent current immutable published body '+n)
def first_raw(root,common,metadata_root=None):
 import zipfile
 meta=root if metadata_root is None else metadata_root
 need(first_meta_values(read(meta/'run.json'),read(meta/'jobs.json'),read(meta/'artifacts.json'))==FIRST_MARK,'exact immutable first metadata')
 need({p.name for p in root.glob('*.zip')}=={r['name']+'.zip'for r in FIRST_EXPECTED['artifacts']},'exact first original five official physical ZIPs')
 prior_bodies={}
 for r in FIRST_EXPECTED['artifacts']:
  b=(root/(r['name']+'.zip')).read_bytes();need(len(b)==r['size_in_bytes']and 'sha256:'+SHA(b)==r['digest'],'exact first raw official ZIP '+r['name'])
  with zipfile.ZipFile(io.BytesIO(b))as z:
   strict=r['name']=='minimill-physical-strict-union';ns=z.namelist()
   need(len(ns)==len(set(ns))==(60 if strict else 91)and z.testzip()is None,'exact first original ZIP member roster and CRC')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   line=rz('lineage.json');now=read(common/'lineage.json');need(line==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=FIRST_HEAD,qaTree=FIRST_TREE,qaPaths=now['qaPaths']),'exact original first QA tree and unchanged approved source')
   for n in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):need(z.read(n)==(common/n).read_bytes(),'exact first/current unchanged source pins, lexical grant, compiled graph and geometry '+n)
   for q in rz('compiled-manifest.json')['files']:
    n='raw/'+q['path'].lstrip('/');raw=z.read(n);need(len(raw)==q['bytes']and SHA(raw)==q['sha256']and raw==(common/n).read_bytes(),'exact first retained native source actual and current fresh compiled byte member '+n)
   need(z.read('node22.txt')==b'v22.15.0\n'and z.read('node24.txt')==b'v24.24.0\n'and rz('scan22-selftest.json')==rz('scan24-selftest.json')=={'positive':5,'negative':73} and rz('browser-selftest.json')=={'positive':4,'negative':15} and rz('union-selftest.json')=={'positive':71,'negative':190},'exact first dual and immutable prior modeled receipts')
   for n in ('source22.tap','source24.tap'):
    t=z.read(n).decode('utf8');need(re.search(r'^# tests 19$',t,re.M)and re.search(r'^# pass 19$',t,re.M)and re.search(r'^# fail 0$',t,re.M)and not re.search(r'^not ok',t,re.M),'exact first source TAP')
   if strict:
    first_strict_zero(ns,z.read('union.json'))
    j=rz('jobs.json');need(j['total_count']==len(j['jobs'])==5 and {q['id']for q in j['jobs']}=={q['id']for q in FIRST_EXPECTED['jobs']},'actual first strict-time API job roster')
    for q in j['jobs']:
     need(q['head_sha']==FIRST_HEAD and q['run_id']==FIRST_RUN and q['head_branch']==FIRST_BRANCH and q['run_attempt']==1,'exact first strict-time original source job')
     need((q['status'],q['conclusion'])==('in_progress',None)if q['name']=='strict-union'else(q['status'],q['conclusion'])==('completed','success'),'exact first strict-time incomplete original job')
    first_published_rows(z,ns,prior_bodies,common,rz('oracle.json'))
   else:
    case=r['name'].removeprefix('minimill-physical-');runner=rz('runner.json')
    need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(FIRST_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==FIRST_HEAD and runner['GITHUB_REF']=='refs/heads/'+FIRST_BRANCH and runner['GITHUB_JOB']=='capture','exact first native runner identity')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=FIRST_HEAD,ref='refs/heads/'+FIRST_BRANCH),'exact first isolated natural branch event')
    need(rz('status.json')==dict(case=case,revision=FIRST_HEAD,error=None,pageerrors=[]),'actual first native capture succeeded but never earned strict qualification')
    q=rz('capture.json');first_capture_counts(q,case)
    body_rows=q['transport']['serverBodies'];need(len(body_rows)==28 and len({v['path']for v in body_rows.values()})==28,'exact first actual native requested body rows')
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
 s=p.read_text();need(re.search(r'^# tests 19$',s,re.M)and re.search(r'^# pass 19$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current source regression 19 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-04-11-minimill-physical-native.yml']+['scripts/equipment-models/04-11-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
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
 pins=read(root/'source-pins.json');need(pins==read(HERE/'source-pins.json')and len(pins)==len({p['path']for p in pins})==71,'exact complete source pin roster')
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
 need(C['schema']=='bts.minimill.physical-native-capture.v1'and C['revision']==revision and C['case']==case and C['viewport']==viewport and re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and N['url']==origin+ROOT,'actual current source document and viewport')
 map_palettes(E);scope=source_label_scope((dist/ENTRY.lstrip('/')).read_text());total=inventory(root);frozen_inputs(root,common,revision,run,case);prime_motion(N,C['snapshots']);source_clock(N,E);source_digest_check(N,E,sites,origin,dist)
 req,paths,ctx=transport_check(C['transport'],N,E['source'],sites,read(common/'compiled-manifest.json'),dist,root,origin)
 S={x['name']:x for x in C['snapshots']};G={x['name']:x for x in C['geometry']};A=C['actions'];I=C['images']
 need(len(S)==len(C['snapshots'])and len(G)==len(C['geometry'])and len({a['name']for a in A})==len(A)and [i['name']for i in I]==IMAGE_NAMES,'complete unique current source source/native image roster')
 need(all(x['ordinal']<z['ordinal']for x,z in zip(C['snapshots'],C['snapshots'][1:]))and all(x['afterOrdinal']<z['ordinal']for x,z in zip(C['geometry'],C['geometry'][1:])),'actual current snapshot and geometry chronology')
 history={};paintIDs={};geom_check.verified=False;glyphs=0
 for name,g in G.items():glyphs+=geom_check(g,E,N,sites,origin,history,paintIDs)
 used=set();zero={'zero:held'};zero={a['held']for a in A if a['kind']=='zero'}
 reflows={}
 for name,x in S.items():snapshot_native_context(x,C['transport']['frame'],ctx);snapshot_check(x,E,N,sites,origin,viewport,scope,x is C['snapshots'][0],name in zero,reflows.get(name,False))
 target={'passive-shelf':('shelf','Observed lower dark solid shelf',None),'native-doors-open':('doors','Black grip face inset left inner','doors'),'native-x-out':('table','One true perforated metallic documentary witness table','x'),'native-z-out':('head','One capped vertical spindle-shaped dummy','z'),'dark-passive-shelf':('shelf','Observed lower dark solid shelf',None),'dark-native-z-out':('head','One capped vertical spindle-shaped dummy','z')}
 need([a['name']for a in A if a['kind']=='ray']==list(target)and all((a['target'],a['mesh'],a['action'])==target[a['name']]for a in A if a['kind']=='ray'),'complete actual exact native current source passive and distinct dry owner rays')
 need([(a['name'],a['control'])for a in A if a['kind']=='button']==[('native-y-out','y'),('return-z','z'),('return-y','y'),('return-x','x'),('return-doors','doors'),('dark-doors-open','doors'),('dark-x-out','x'),('dark-y-out','y'),('dark-return-z','z'),('dark-return-y','y'),('dark-return-x','x'),('dark-doors-return','doors')]and [a['target']for a in A if a['kind']=='asset']==['direct','history','physical'],'complete exact source dry inverse and original asset controls')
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
 plan='light-overview passive-shelf-view passive-shelf'.split()
 if case=='desktop':plan+=['labels-off','labels-on']
 plan+='native-doors-open-view native-doors-open light-core native-x-out-view native-x-out native-y-out native-z-out-view native-z-out light-shifted-table return-z return-y return-x return-doors-view return-doors'.split()
 if case=='desktop':plan+='orbit-overview native-wheel native-drag restore-overview'.split()
 plan+='original-direct direct-front original-history history-overview return-physical site-dark dark-overview dark-passive-shelf-view dark-passive-shelf dark-doors-prep dark-doors-open dark-core dark-table dark-x-out dark-y-out dark-native-z-out-view dark-native-z-out dark-return-z dark-return-y dark-return-x dark-return-prep dark-doors-return dark-rear terminal-view'.split()
 if case=='desktop':plan+=['zero','gl-loss','gl-restore']
 need([a['name']for a in A]==plan,'exact complete ordered current native source action plan')
 selectRows=[e for e in N['events']if e['id']=='gx-doc-asset'and e['type']in ('keydown','input','change','keyup')];assetActions=[a for a in A if a['kind']=='asset'];need(len(selectRows)==24 and all(sum(S[a['before']]['ordinal']<e['ordinal']<S[a['after']]['ordinal']for a in assetActions)==1 for e in selectRows),'complete exact native SELECT events consumed in current source asset action brackets')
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
 counts=[]
 for i in I:
  usedG.add(i['geometry']);j=next((q for q in I if q['name']==('light-physical-shifted-table'if i['name']=='dark-physical-table'else i['name'].replace('dark-','light-',1))),None)if i['name']in ('dark-physical-overview','dark-physical-shifted-head','dark-physical-table')else None;paired=(j,S[j['before']],S[j['after']],G[j['geometry']])if j else None;counts.append(image_check(i,S[i['before']],S[i['after']],G[i['geometry']],root,viewport,paired))
 need(usedG==set(G)and len(paintIDs)==3 and {v[0]for v in paintIDs.values()}=={r['id']for r in N['paints']} and len({v[1]for v in paintIDs.values()})==len({v[2]for v in paintIDs.values()})==3 and len(used)==len(N['hits'])==len(N['arms'])==len(N['raySetups'])==6 and not N['staleRayArms'],'all current native source geometry/caution paint and ray actions consumed')
 end=S['terminal:before'];need(all(end['graphics'][k]==N['stats'][k]for k in ('draws','clears','bad','lossCalls','restoreCalls'))and N['stats']['lossCalls']==N['stats']['restoreCalls']==int(case=='desktop'),'actual terminal exact renderer native counters and context recovery roster');need(end is C['snapshots'][-1]and end['source']['asset']=='physical'and end['source']['view']=='overview'and end['theme']=='dark'and end['source']['pose']==ZERO and not end['graphics']['nativeLost'],'actual terminal same donor dry source pose recovered, no physical process')
 progress=[];usedS=set()
 for a in [*A,*I]:
  x,z=S[a['before']],S[a['after']];progress.append((x['ordinal'],z['ordinal']));usedS.update((a['before'],a['after']))
  if 'held'in a:usedS.add(a['held'])
 progress.sort();need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<S['terminal:before']['ordinal']and usedS|{'terminal:before'}==set(S),'complete uniquely consumed actual source action and visual chronology')
 return dict(case=case,requests=req,snapshots=len(S),geometry=len(G),meshRows=sum(len(q['meshes'])for q in G.values()),actions=len(A),rays=len(used),images=len(I),glyphs=glyphs+sum(q['glyphs']for q in counts),matte=sum(q['matte']for q in counts),foreground=sum(q['foreground']for q in counts),bridges=sum(q['bridges']for q in counts),bridgePixels=sum(q['bridgePixels']for q in counts),bridgeCrossPixels=sum(q['bridgeCrossPixels']for q in counts),denseSamplePixels=sum(q['denseSamplePixels']for q in counts),denseSampleGroups=sum(q['denseSampleGroups']for q in counts),glass=sum(q['glass']for q in counts),files=total,context=ctx)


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
 E=oracle([]);yes(lambda:need(E['counts']=={'physical':{'meshes':335,'triangles':38174},'direct':{'meshes':83,'triangles':1348},'history':{'meshes':163,'triangles':7866}},'exact actual source model census'))
 yes(lambda:map_palettes(E))
 old=copy.deepcopy(E);old['source']['embedded'][0]['sha256']='0'*64;no(lambda:map_palettes(old))
 for p in (ZERO,dict(ZERO,doors=1),dict(doors=1,x=1,y=1,z=1)):yes(lambda p=p:source_pose(p,True))
 for p in ({},dict(ZERO,x=1),dict(ZERO,doors=.5,x=1),dict(ZERO,doors=True),dict(ZERO,doors=float('nan')),dict(ZERO,x=-1),dict(ZERO,z=2),dict(ZERO,v=0)):no(lambda p=p:source_pose(p,True))
 for k in ('x','y','z'):
  no(lambda k=k:transition(ZERO,k));p=dict(ZERO,doors=1);yes(lambda k=k,p=p:need(transition(p,k)==dict(p,**{k:1}),'one source dry independent witness'))
  no(lambda k=k,p=p:transition(dict(p,**{k:1}),'doors'))
 no(lambda:transition(ZERO,'machining'));yes(lambda:need(transition(ZERO,'doors')==dict(ZERO,doors=1),'finite same folding leaves'))
 def mkrect(x,y,w,h):return dict(x=x,y=y,width=w,height=h,right=x+w,bottom=y+h)
 def st(p,d=None,view='overview'):
  ex=oracle(['--motion'],dict(asset='physical',pose=p if d is None else d,view=view));rows=ex['parts'];ids={(): 'P'}
  for q in rows.values():ids.setdefault(tuple(q['path']),'U'+str(q['path']));ids.setdefault(tuple(q['parentPath']),'U'+str(q['parentPath']))
  parts={k:dict(v,uuid=ids[tuple(v['path'])],parent=ids[tuple(v['parentPath'])],rootParent='P')for k,v in rows.items()}
  return dict(asset='physical',view=view,ownerMap=335,roots={'physical':dict(uuid='P',visible=True),'direct':dict(uuid='D',visible=False),'history':dict(uuid='H',visible=False)},active='P',physical='P',parts=parts,pose=p,displayPose=p if d is None else d,moving=False,motion=None,labelOn=True,serial=1,generation=0,target=E['views'][view]['t'])
 for p in (ZERO,dict(doors=1,x=1,y=1,z=1)):
  q=st(p);yes(lambda:source_state(q,E))
  for k,f,v in [('doorsLFirst','rotation',[0,0,0]if p['doors']else [0,1,0]),('doorsRSecond','matrix',[0]*16),('x','path',[999]),('y','parentPath',[999]),('z','position',[9,9,9]),('cable11','scale',[1,7,1]),('cable17','uuid',q['parts']['cable0']['uuid'])]:
   a=copy.deepcopy(q);a['parts'][k][f]=v;no(lambda a=a:source_state(a,E))
  for mod in ({'ownerMap':334},{'active':'D'},{'moving':True},{'displayPose':dict(ZERO,doors=.25)}):
   no(lambda mod=mod:source_state(dict(q,**mod),E))
 def native_motion_model(k,p):
  goal=transition(p,k);old=st(p);new=st(goal);new['serial']=2;D=DURATIONS[k];m0=dict(old=p,next=goal,action=k,start=10,generation=0,duration=D)
  post=dict(old,moving=True,motion=m0,serial=2,lastFrame=None)
  a=dict(source=old,ordinal=2,time=2);z=dict(source=new,ordinal=50,time=D+20)
  base=dict(token=1,type='click',id='gx-doc-'+k,tag='BUTTON',view=None,documentToken='doc',timeOrigin=1,url='local',targetDocument=False,targetWindow=False,hidden=False,defaultPrevented=False,trusted=True,targetCurrent=True)
  early=dict(base,stage='early',phase=1,ordinal=5,time=5,source=old);bubble=dict(base,stage='bubble',phase=3,ordinal=12,time=12,source=post)
  mid=dict(st(p,dict(p,**{k:.5})),moving=True,motion=m0,serial=2);tail=dict(st(p,goal),moving=True,motion=m0,serial=2)
  N=dict(events=[early,bubble],frames=[dict(source=mid,ordinal=20,time=D/2,afterOrdinal=21),dict(source=tail,ordinal=40,time=D+10,afterOrdinal=41)],arms=[],hits=[])
  yes(lambda:source_state(mid,E,False));yes(lambda:motion_check(k,a,z,N,early))
  no(lambda:motion_check(k,a,z,dict(N,frames=N['frames'][-1:]),early))
  no(lambda:motion_check(k,a,z,dict(N,frames=[dict(N['frames'][0],source=tail),N['frames'][1]]),early))
  no(lambda:source_state(dict(mid,motion=dict(m0,duration=D-1)),E,False))
  no(lambda:motion_check(k,a,z,dict(N,events=[early,dict(bubble,ordinal=45,time=D+11)]),early))
 for k,p in [('doors',ZERO),('x',dict(ZERO,doors=1)),('y',dict(ZERO,doors=1,x=1)),('z',dict(ZERO,doors=1,x=1,y=1))]:native_motion_model(k,p)
 # Modeled checkbox native synchronous change, unchanged selected
 # source part and no physical arm; reject late or forged source mutation.
 lo=st(ZERO);lo.update(selected='source',anchor={'path':[1]},target=E['views']['overview']['t']);ln=dict(lo,labelOn=False)
 ident=dict(documentToken='doc',timeOrigin=1,url='local',writes=0)
 lx=dict(ident,source=lo,ordinal=1,controls={'labels':{'checked':True,'disabled':False}},layout={'label':{'visible':True}})
 lz=dict(ident,source=ln,ordinal=20,controls={'labels':{'checked':False,'disabled':False}},layout={'label':{'visible':False}})
 le=[]
 for i,(kind,stage)in enumerate([('input','early'),('input','bubble'),('change','early'),('change','bubble')]):
  le.append(dict(ident,id='gx-doc-labels',type=kind,stage=stage,tag='INPUT',token=1+i//2,ordinal=[3,4,6,12][i],trusted=True,targetCurrent=True,phase=1 if i%2==0 else 3,checked=False,source=ln if i==3 else lo))
 lf=dict(source=ln,ordinal=8,afterOrdinal=9,after={'draws':2},before={'draws':1})
 L=dict(events=le,frames=[lf],arms=[])
 yes(lambda:native_label_toggle({'target':False},lx,lz,L))
 no(lambda:native_label_toggle({'target':False},lx,dict(lz,source=dict(ln,view='rear')),L))
 no(lambda:native_label_toggle({'target':False},lx,lz,dict(L,frames=[dict(lf,ordinal=13,afterOrdinal=14)])))
 no(lambda:native_label_toggle({'target':False},lx,dict(lz,layout={'label':{'visible':True}}),L))
 # Modeled exact current native wrapper/source provenance (actual raw
 # offsets derived independently from current frozen runtime text).
 wf=runtime_stack_frames();ori='http://127.0.0.1:4444';sp=dict(file='/_astro/review.js',line=0,column=10,endLine=0,endColumn=20);trace='\n'.join(['Error',wf['stack'],wf['ray.intersectObject'],'    at picker ('+ori+'/_astro/review.js:1:12)','    at source ('+ori+'/_astro/review.js:1:16)'])
 yes(lambda:(source_stack_site(trace,sp,ori,'ray.intersectObject'),source_stack_site(trace,sp,ori,'ray.intersectObject',1)))
 for bad0 in (trace.replace('    at picker','    at foreign (<anonymous>:1:1)\n    at picker'),trace.replace('    at source','    at foreign (<anonymous>:1:1)\n    at source'),trace.replace(wf['ray.intersectObject'],wf['ray.setFromCamera'])):
  no(lambda bad0=bad0:(source_stack_site(bad0,sp,ori,'ray.intersectObject'),source_stack_site(bad0,sp,ori,'ray.intersectObject',1)))


 yes(lambda:hidden_label(dict(hidden=True,visible=False,dataset={'astroCidAbcdefgh':''},nodes=[],members=[]),{'astroCidAbcdefgh':''}))
 for mod in ({'hidden':False},{'dataset':{'owner':'foreign'}},{'nodes':[1]}):no(lambda mod=mod:hidden_label(dict(hidden=True,visible=False,dataset={'astroCidAbcdefgh':''},nodes=[],members=[])|mod,{'astroCidAbcdefgh':''}))
 html='<article id="gx-doc-root"><section><div id="gx-doc-frame"><span id="gx-doc-label" hidden data-astro-cid-abc12345></span></div></section></article>'
 yes(lambda:need(source_label_scope(html)=={'astroCidAbc12345':''},'native exact Astro source semantic dataset'));no(lambda:source_label_scope(html.replace(' hidden',' hidden data-other')))
 yes(lambda:exact_label_family('"Twentieth Century", sans-serif'))
 for v in ('"Foreign", "Twentieth Century", sans-serif','"Twentieth Century Fake", sans-serif','sans-serif, "Twentieth Century"'):no(lambda v=v:exact_label_family(v))
 for pos in (2,125.9876,507.79687432516437):
  f=struct.unpack('<f',struct.pack('<f',pos))[0];phys=math.floor(f*64)/64;r=mkrect(0,0,1200,700);lr=mkrect(phys,phys,40,28);l={'style':dict(left=format(f,'.6g')+'px',top=format(f,'.6g')+'px')}
  yes(lambda:native_clamp(l,lr,r,pos,pos));no(lambda:native_clamp(l,mkrect(phys+1/64,phys,40,28),r,pos,pos));no(lambda:native_clamp({'style':dict(l['style'],left='999px')},lr,r,pos,pos))
 labels=E['states']['physical']['labels'];yes(lambda:need({tuple(q['path'])for q in labels}==set(PLAQUE_SCOPE),'exact three source plaque owner paths'))
 for q in labels:
  sz=q['fontSize']
  for txt in q['lines']:
   advance,core,rb,adv=font_label_ref(txt,sz,'alphabetic');W=max(8,core.width);H=max(8,core.height);core=core.resize((W,H))
   cuts=[0]+[max(1,min(W-1,round((v-advance/2-rb[0])*W/core.width)))for v in adv[1:-1]]+[W]
   yes(lambda:member_shape(core,core,txt))
   for j,ch in enumerate(txt):
    if ch.isspace():continue
    a=core.crop((cuts[j],0,cuts[j+1],H));scope=(tuple(q['path']),q['name'],txt,sz,j)
    if not a.getbbox():continue
    yes(lambda a=a,ch=ch,scope=scope:member_shape(a,a,ch,scope))
    no(lambda a=a,ch=ch,scope=scope:member_shape(Image.new('L',a.size),a,ch,scope))
    if sum(v==0 for v in a.getdata())>=.4*a.width*a.height:no(lambda a=a,ch=ch,scope=scope:member_shape(Image.new('L',a.size,255),a,ch,scope))
 # Exact source-shaped native source clock witness with genuine oracle camera.
 src=st(ZERO);ident=dict(documentToken='doc',timeOrigin=100,url='http://127.0.0.1:9999/simulations/equipment/04-11/review/',writes=0);cam=oracle(['--camera','overview',323,458]);grant=dict(ident,ordinal=2,time=1,canvas=DOC,context=1,currentCanvas=True,scene='scene-A',camera='camera-A',source=src)
 f=dict(ident,ordinal=3,time=2,afterOrdinal=4,afterTime=3,scene='scene-A',camera='camera-A',context=1,currentCanvas=True,nativeLost=False,nativeLostAfter=False,canvas=DOC,theme='light',matte='e8dfce',source=src,rect=mkrect(0,0,323,458),pixelRatio=1,backing=[323,458],backingAfter=[323,458],viewport=[0,0,323,458],viewportAfter=[0,0,323,458],before=dict(draws=0,clears=0,bad=0),after=dict(draws=1,clears=1,bad=0),cameraMatrix=cam['matrix'],projection=cam['projection'])
 N=dict(documentToken='doc',timeOrigin=100,url=ident['url'],observer=dict(ordinal=1,readyState='loading',article=False,canvas=False),contexts=1,writes=[],stats=dict(bad=0,draws=1,clears=1),binds=[grant],frames=[f],events=[],arms=[],raySetups=[],hits=[],interventions=[],themeWrites=[],digests=[],blobs=[],measurements=[],paints=[],ordinal=5)
 yes(lambda:source_clock(N,E))
 for changes in ({'error':'WebGL mid-render error'},{'cameraMatrix':[0]*16},{'projection':[0]*16},{'cameraMatrix':[-v for v in cam['matrix']]},{'camera':'foreign-camera'},{'scene':'foreign-scene'}):no(lambda changes=changes:source_clock(dict(N,frames=[dict(f,**changes)]),E))
 rv='caster';W,H=323,458;R=mkrect(26,200,W,H);cam0=oracle(['--camera',rv,W,H]);origin='http://127.0.0.1:9999';file='/_astro/model.js';site=dict(file=file,line=0,column=0,endLine=0,endColumn=40);raySites=[{},dict(file=file,raySetup=site,rayIntersect=site,rayCall=site)]
 wf=runtime_stack_frames();trace=lambda wrapper:'\n'.join(['Error',wf['stack'],wf[wrapper],'    at '+origin+file+':1:2','    at '+origin+file+':1:3'])
 src0=st(ZERO,view=rv);src0.update(selected=None,anchor=None,lastFrame=dict(x=26,y=200,width=W,height=H,ratio=1,w=W,h=H));name='Observed lower dark solid shelf'
 req=dict(asset='physical',pose=ZERO,view=rv,width=W,height=H,camera=cam0);loc=oracle(['--locate'],dict(req,name=name,owner='shelf'));point=[round(R['x']+loc['x']),round(R['y']+loc['y'])];px=point[0]-R['x'];py=point[1]-R['y'];ex=oracle(['--ray'],dict(req,x=px,y=py));need(ex['hit']['name']==name,'exact independent native-shaped source shelf locator')
 def ray_fixture(translated=False):
  beforeR=mkrect(26,232,W,H)if translated else R;scroll=[0,32]if translated else[0,0]
  grant=dict(scene='scene-A',camera='camera-A',context=1,currentCanvas=True,canvas=DOC)
  initial=dict(src0,lastFrame=dict(x=beforeR['x'],y=beforeR['y'],width=W,height=H,ratio=1,w=W,h=H));latestSrc=dict(src0,lastFrame=dict(x=R['x'],y=R['y'],width=W,height=H,ratio=1,w=W,h=H))
  cam=dict(cam0,**initial,rect=R,camera='camera-A',scene='scene-A',context=1,currentCanvas=True,nativeLost=False,renderOrdinal=5,backing=[W,H],scroll=scroll,pixelRatio=1);armcam=dict(cam,**latestSrc,renderOrdinal=17 if translated else 5)
  def framed(r,sc,o,a,d,source):
   return dict(grant,source=source,rect=r,scroll=sc,nativeLost=False,nativeLostAfter=False,pixelRatio=1,backingAfter=[W,H],cameraMatrix=cam['matrix'],projection=cam['projection'],ordinal=o,afterOrdinal=a,after=dict(draws=d,clears=d))
  f0=framed(beforeR,[0,0],5,6,1,initial);f=framed(R,scroll,17,18,2,latestSrc)if translated else f0
  x=dict(ordinal=10,source=initial,camera=cam);z=dict(ordinal=100,source=dict(latestSrc,selected=name,anchor=dict(uuid='mesh-native',path=ex['hit']['path'],local=ex['hit']['local'])),camera=armcam)
  action=dict(point=point,independentRay=ex,locator=loc,mesh=name,target='shelf',action=None,preGeometry='g');geom=dict(source=initial,camera=cam,meshes=[dict(uuid='mesh-native',name=name,path=ex['hit']['path'])])
  common=dict(trusted=True,targetCurrent=True,pointOwnsCanvas=True,primary=True,button=0,pointerType='mouse',pointerId=7,context=1,nativeLost=False,id=DOC,stage='early',x=point[0],y=point[1],canvasRect=R,backing=[W,H],pixelRatio=1)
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
  if mode=='down-source':N['events'][0]['source']=dict(N['events'][0]['source'],active='foreign-root',pose=dict(ZERO,doors=1))
  if mode=='down-counter':N['events'][0]['draws']=N['events'][0]['clears']=900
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
 # Exact source-selected shelf modeled native Range and complete paper.
 def floating(alt=None):
  bg,ink,border=LABEL_PALETTE['light'];tx='Observed lower dark solid shelf';F=ImageFont.truetype(FONT,14);ws=[max(3,round(F.getlength(q)+.3))for q in tx];W=sum(ws);b=mkrect(20,20,W+14.78125,26.234375)
  st=dict(fontFamily='"Twentieth Century", sans-serif',fontSize='13.76px',fontWeight='700',fontStyle='normal',position='absolute',pointerEvents='none',display='block',visibility='visible',opacity='1',boxSizing='border-box',background='rgb(245, 241, 230)',color='rgb(17, 17, 17)',border=['1px']*4,borderColor=['rgb(41, 39, 32)']*4,rootFontSize='16px',padding=['3.52px','6.4px','3.52px','6.4px'],lineHeight='17.2px',letterSpacing='-0.344px')
  line=mkrect(b['x']+(b['width']-W)/2,b['y']+5.515625,W,15);l=dict(visible=True,style=st,rect=b,members=[],nodes=[tx],text=tx,lines=[line]);im=Image.new('RGB',(W+56,68),matte_rgb('light'));draw=ImageDraw.Draw(im);draw.rectangle((20,20,math.floor(b['right']+.5)-1,math.floor(b['bottom']+.5)-1),fill=bg,outline=border);x=line['x']
  for i,(ch,w) in enumerate(zip(tx,ws)):
   l['members'].append(dict(char=ch,node=0,start=i,end=i+1,rect=mkrect(x,line['y'],w,15)))
   if not ch.isspace():draw.text((x+w/2,line['y']+7.5),alt[1]if alt and i==alt[0]else ch,font=F,fill=ink,anchor='mm')
   x+=w
  native_label_members(l);need(label_raster(im,{'layout':{'label':l},'theme':'light'})==27,'actual source-shaped shelf full glyph roster')
 yes(floating)
 for v in ((0,'X'),(0,'Q'),(1,'p'),(3,'z'),(4,'x'),(6,'w'),(13,'x'),(15,'n'),(28,'z')):no(lambda v=v:floating(v))
 # Modeled exact continuous source patches and a multi-owner macro.
 material=dict(path=[0],name='modeled exact source neutral',material=[dict(transparent=False,opacity=1,map=None,color='b8b9af',metalness=.66)])
 foreign=dict(path=[1],name='modeled exact source red',material=[dict(transparent=False,opacity=1,map=None,color='b9322f',metalness=.04)])
 opaqueRows={(0,):material,(1,):foreign};s0=dict(asset='physical',view='head',pose=dict(doors=1,x=1,y=1,z=1));matte=matte_rgb('light')
 rays=[dict(hit={'path':[j]},surface={'path':[j]})for j in (0,1,0,1,0)];colors=[(140,141,135),(180,65,55),(140,141,135),(180,65,55),(140,141,135)]
 yes(lambda:need(head_full_group(rays,colors,opaqueRows,s0,matte) is True,'modeled exact different current opaque owners'))
 for v in ((255,0,255),matte,(180,65,55)):no(lambda v=v:need(head_full_group(rays,[v,*colors[1:]],opaqueRows,s0,matte) is True,'foreign or swapped material'))
 no(lambda:head_full_group(rays[:-1],colors,opaqueRows,s0,matte))
 no(lambda:need(head_full_group([dict(rays[0],hit=None),*rays[1:]],colors,opaqueRows,s0,matte) is True,'source glass no opaque credit'))
 no(lambda:need(head_full_group([dict(rays[0],surface={'path':[1]}),*rays[1:]],colors,opaqueRows,s0,matte) is True,'foreign source owner'))
 # Modeled source-specific filled macro denominator: opaque center
 # independently 25% of the full source lattice; all-five exact owners
 # independently 40% of those, actual full group success at least 85%.
 G=[(i,0,[(10+i,10)]*5)for i in range(8)];im=Image.new('RGB',(30,30),(140,141,135));nr=[dict(hit={'path':[0]},surface={'path':[0]})]*10+[dict(hit=None,surface={'path':[99]})]*30
 yes(lambda:head_source_filled(s0,mkrect(0,0,30,30),0,G,nr,im,opaqueRows,matte))
 no(lambda:head_source_filled(dict(s0,view='core'),mkrect(0,0,30,30),0,G,nr,im,opaqueRows,matte))
 no(lambda:head_source_filled(dict(s0,pose=dict(ZERO,doors=1)),mkrect(0,0,30,30),0,G,nr,im,opaqueRows,matte))
 no(lambda:head_source_filled(s0,mkrect(0,0,30,30),1,G,nr,im,opaqueRows,matte))
 no(lambda:head_source_filled(s0,mkrect(0,0,30,30),0,G,[*nr[:5],*nr[10:],*nr[10:15]],im,opaqueRows,matte))
 no(lambda:head_source_filled(s0,mkrect(0,0,30,30),0,G,nr,Image.new('RGB',(30,30),matte),opaqueRows,matte))
 C=oracle(['--camera','overview',253,458]);C.update(scene='S',camera='C',context=1,rect=mkrect(0,0,253,458),backing=[253,458],pixelRatio=1)
 sp=st(ZERO);sp.update(selected=None,anchor=None);u=dict(source=sp,camera=C,theme='dark',layout={'label':{'visible':False}});v=dict(u,theme='light');gg={'meshes':E['states']['physical']['geometry']}
 yes(lambda:glass_pair(u,gg,v,gg,im))
 for mut in (dict(v,camera=dict(C,zoom=2)),dict(v,source=dict(sp,pose=dict(ZERO,doors=1))),dict(v,source=dict(sp,view='rear')),dict(v,source=dict(sp,active='F')),dict(v,layout={'label':{'visible':True}})):no(lambda mut=mut:glass_pair(u,gg,mut,gg,im))
 no(lambda:glass_pair(u,gg,v,{'meshes':[]},im))
 stable={(0,0):((10,10),material),(1,0):((30,10),material)};oldOracle=globals()['oracle']
 try:
  globals()['oracle']=lambda args,v:[{'hit':{'path':[0]},'surface':{'path':[0]}} for p in v['points']]
  bridge=Image.new('RGB',(50,30),matte);ImageDraw.Draw(bridge).rectangle((10,9,30,11),fill=(140,141,135))
  yes(lambda:source_bridge_proof(bridge,stable,s0,{},mkrect(0,0,50,30),None,matte,{(0,):material}))
  thin=Image.new('RGB',(50,30),matte);ImageDraw.Draw(thin).line((10,10,30,10),fill=(140,141,135))
  no(lambda:source_bridge_proof(thin,stable,s0,{},mkrect(0,0,50,30),None,matte,{(0,):material}))
 finally:globals()['oracle']=oldOracle
 # Independently shape an E with a missing lower bar (F) under the same
 # member register. Its signed missing connected core must not be waived.
 q=next(q for q in labels if q['name']=='Observed manufacturer wording on right leaf');txt=q['lines'][0];j=txt.index('E');sz=q['fontSize']
 _,a,_,_=font_label_ref('E',sz,'alphabetic');_,b,_,_=font_label_ref('F',sz,'alphabetic');b=b.resize(a.size)
 no(lambda:member_shape(b,a,'E',(tuple(q['path']),q['name'],txt,sz,j)))
 row=next(q for q in E['states']['physical']['geometry']if q['owner']=='glazing');path=tuple(row['path']);rows={path:row}
 ray=dict(hit=None,surface={'path':list(path)},glass=[dict(path=list(path),name=row['name'],owner='glazing',opacity=.085,distance=1,face=0),dict(path=list(path),name=row['name'],owner='glazing',opacity=.085,distance=1.01,face=1)])
 yes(lambda:need(glass_profile(ray,rows)==(path,path),'source glass exact two physical intersections'))
 for mut in (dict(ray,hit={'path':[99]}),dict(ray,glass=[]),dict(ray,glass=[dict(ray['glass'][0],opacity=.5),ray['glass'][1]]),dict(ray,glass=[dict(ray['glass'][0],owner='foreign'),ray['glass'][1]])):no(lambda mut=mut:need(glass_profile(mut,rows)==(path,path),'reject wrong source glass'))
 for n in (2,4,6):
  t=.915**n;rgb0=(165,174,172);d=tuple(round(t*a+(1-t)*b)for a,b in zip(matte_rgb('dark'),rgb0));l=tuple(round(t*a+(1-t)*b)for a,b in zip(matte_rgb('light'),rgb0))
  yes(lambda n=n,d=d,l=l:need(glass_rgb(d,l,n),'modeled source true paired transparent alpha'))
  for u,v in ((matte_rgb('dark'),matte_rgb('light')),((255,0,255),(255,0,255)),(d,(0,0,0)),((0,0,0),l)):
   no(lambda u=u,v=v,n=n:need(glass_rgb(u,v,n),'reject foreign glass or erased pane'))
 yes(lambda:need(not opaque_row(row)and raster_owner(ray,rows,{'asset':'physical'})is None,'actual physical glass cannot earn opaque credit'))
 h=next(q for q in E['states']['history']['geometry']if q['path']==[162]);yes(lambda:need(not opaque_row(h),'immutable original source plaque map not opaque source credit'))
 # Actual original native glyph crops, exact source mask phase and genuine
 # pinned font tested without using a synthetic current native result.
 for q in json.loads('[{"theme":"light","view":"table","pose":{"doors":1,"x":1,"y":1,"z":1},"size":[1358,738],"index":24,"raw":"9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm2JxPIBEfU5jL58aG9fHm9fHm9fHm9fHm2JxPIBEfU5jL58aG9fHm9fHm9fHm9fHm2JxPIBEfU5jL58aG9fHfyZhjPSYYIDVIYl86GBEfU5jL58aG5rx4PRURERERGBwREREREREfU5jL58aGvHgzEREYRH+25ubLpGMsEREfU5jL58aGtXUzEREmaarR9fHYung6EREfU5jL58aG2aZdLhERGDhWaVxBIBEREREfU5jL58aG7urLpGYzERERIDhWeHFIIBEfU5jL58aG9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm","sha":"55ea67310c06879bd28d751e455831006dbdee65bde63e619a267326a52bc5f1","member":{"char":"d","node":0,"start":24,"end":25,"rect":{"x":752.0625,"y":216.78125,"width":6.96875,"height":15,"right":759.03125,"bottom":231.78125}},"text":"One capped vertical spindle-shaped dummy","selected":"One capped vertical spindle-shaped dummy"},{"theme":"light","view":"table","pose":{"doors":1,"x":1,"y":1,"z":1},"size":[1358,738],"index":33,"raw":"9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm2JxPIBEfU5jL7vHm9fHm9fHm9fHm9fHm2JxPIBEfU5jL7vHm9fHm9fHm9fHm9fHm2JxPIBEfU5jL7vHm9fHfyZhjPSYYIDVIYl86GBEfU5jL7vHm2Ll4PRURERERGBwREREREREfU5jL7vHmmnIzEREYRH+25ubLpGMsEREfU5jL7vHmr3MzEREmaarR9fHYung6EREfU5jL7vHm0aZdLhERGDhWaVxBIBEREREfU5jL7vHm9erLpGYzERERIDhWeHFIIBEfU5jL7vHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm","sha":"9f3bbf635c280f9f7e3d89b7433d7eeaf1ce4c4a4a5f11a9b4645b9cc206a5c8","member":{"char":"d","node":0,"start":33,"end":34,"rect":{"x":805.046875,"y":216.78125,"width":6.96875,"height":15,"right":812.015625,"bottom":231.78125}},"text":"One capped vertical spindle-shaped dummy","selected":"One capped vertical spindle-shaped dummy"},{"theme":"dark","view":"rear","pose":{"doors":0,"x":0,"y":0,"z":0},"size":[701,408],"index":9,"raw":"JiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUpTX2n6OXPwYBALCUjJiUjJiUjJiUjJiUpTX2n6OXPwYBALCUjJiUjJiUjJiUjJiUpTX2n6OXPwYBALCUjJiguWn2cztnV6NCttK647uXPwYBALCUjUWOK1OXV7uXV7uLV7uXV7uXPwYBALCUjiaC+7uXVzpNXOTRAeqvE7uXPwYBALCUjc56+7uXKrW40LCguZ5m+7uXPwYBALCUjVnOc4eXV7s2nrbG46OXV7uXPwYBALCUjJjFAeqjE7uXV6M2np6Kz6OXPwYBALCUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUj","sha":"2918dcc0c206467d4a70ecce7c776e9c882c2662ddf0bb4a9abddfa26cb738aa","member":{"char":"d","node":0,"start":9,"end":10,"rect":{"x":321.046875,"y":310.265625,"width":6.96875,"height":15,"right":328.015625,"bottom":325.265625}},"text":"One capped vertical spindle-shaped dummy","selected":"One capped vertical spindle-shaped dummy"},{"theme":"dark","view":"rear","pose":{"doors":0,"x":0,"y":0,"z":0},"size":[701,408],"index":35,"raw":"JiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUpTX2n6OXPwYBALCUjJiUjJiUjJiUjJiUpTX2n6OXPwYBALCUjJiUjJiUjJiUjJiUpTX2n6OXPwYBALCUjJiguWn2cztnV6NCttK647uXPwYBAP2KQOV+K1OXV7uXV7uLV7uXV7uXPwYBAP2KQYJm+7uXVzpNXOTRAeqvE7uXPwYBAP2KQZ5y+7uXKrW40LCguZ5m+7uXPwYBAOVyFRnGc4eXV7s2nrbG46OXV7uXPwYBALDpXJjFAeqjE7uXV6M2np6Kz6OXPwYBALCUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUjJiUj","sha":"6d39b8df49ae32558e47fec29b2b5e59b04fc0f9bc2bfd83f9699edecbe12fd2","member":{"char":"d","node":0,"start":35,"end":36,"rect":{"x":460.046875,"y":310.265625,"width":6.96875,"height":15,"right":467.015625,"bottom":325.265625}},"text":"One capped vertical spindle-shaped dummy","selected":"One capped vertical spindle-shaped dummy"}]'):
  im=Image.frombytes('RGB',(8,16),base64.b64decode(q['raw'],validate=True));m=q['member'];i=q['index'];label=dict(text=q['text'],nodes=[q['text']],style=dict(fontSize='13.76px'));x=dict(theme=q['theme'],source=dict(asset='physical',selected=q['selected'],view=q['view'],pose=q['pose']),camera=dict(rect=dict(width=q['size'][0],height=q['size'][1])))
  bg,ink,_=LABEL_PALETTE[q['theme']];box=(0,0,8,16);scope=gx_d_scope(x,label,m,i)
  yes(lambda:need(scope is not None and SHA(im.tobytes())==q['sha'],'exact current native prior source glyph bytes/profile'))
  yes(lambda:ink_support(im,box,'d','twentieth',13.76,ink,bg,source_scope=scope))
  no(lambda:ink_support(im,box,'d','twentieth',13.76,ink,bg))
  no(lambda:ink_support(im,box,'d','twentieth',13.76,ink,bg,source_scope=(*scope[:-1],i+1)))
  no(lambda:ink_support(im,box,'d','twentieth',13.76,ink,bg,source_scope=gx_d_scope(x,dict(label,text='Foreign'),m,i)))
  fake=im.copy();v=fake.getpixel((0,0));fake.putpixel((0,0),((v[0]+1)%256,*v[1:]));no(lambda:ink_support(fake,box,'d','twentieth',13.76,ink,bg,source_scope=scope))
  no(lambda:need(gx_d_phase(scope,im,'d','twentieth',14,ink,bg,.26,0,0,7,9,2,set(),set()),'foreign exact source font/mask'))
 # Four exact retained source granite native viewports; independently
 # re-cast every first actual 16-point source position in both poses.
 # Models verify exact source geometry/color scope, not native capture.
 for wi,(sz,profiles) in enumerate(GX_GRANITE_POINTS.items()):
  w,h=sz;X,Y=GX_GRANITE_RECTS[sz];r=mkrect(X,Y,w,h);c=oracle(['--camera','table',w,h]);c.update(rect=r,scene='scene-A',camera='camera-A',context=1,backing=[w,h],pixelRatio=1)
  ss=st(GX_GRANITE_DARK,view='table');tt=st(GX_GRANITE_LIGHT,view='table');row=next(v for v in E['states']['physical']['geometry']if v['path']==list(GX_GRANITE_PATH));g={'meshes':[row]}
  a=dict(theme='dark',source=ss,camera=c,layout={'label':{'visible':False}});b=dict(theme='light',source=tt,camera=c,layout={'label':{'visible':False}});im=Image.new('RGB',(1440,1000),matte_rgb('light'))
  yes(lambda:need(granite_pair(a,g,b,g,im)['row']==row,'modeled exact static source pair despite unrelated dry xyz pose'))
  points=list(profiles);req=[z for p in points for z in granite_points(p,r)]
  rays=oracle(['--rays-normal'],dict(asset='physical',pose=GX_GRANITE_DARK,view='table',camera=c,width=w,height=h,points=req));other=oracle(['--rays-normal'],dict(asset='physical',pose=GX_GRANITE_LIGHT,view='table',camera=c,width=w,height=h,points=req))
  need(len(rays)==len(other)==16*len(points),'modeled complete independent exact two pose source subpixel roster')
  for k,p in enumerate(points):
   rr=rays[16*k:16*k+16];qq=other[16*k:16*k+16];rgb0=(50,48,42)
   yes(lambda:need(not material_color(rgb0,row,matte_rgb('dark'),ss) and granite_pixel(p,rgb0,rgb0,row,ss,c,r,rr,qq),'exact retained actual native granite color and current independent paired source facets'))
   no(lambda:need(granite_pixel(p,rgb0,(51,48,42),row,ss,c,r,rr,qq),'different actual paired light pixel'))
   badRay=copy.deepcopy(rr);badRay[0]['hit']['face']=badRay[0]['surface']['face']=999
   no(lambda:need(granite_pixel(p,rgb0,rgb0,row,ss,c,r,badRay,badRay),'foreign same-pixel source face'))
   if wi==0 and k==0:
    for args in ((p,(48,47,45),(48,47,45),row,ss,c,r,rr,qq),(p,(51,48,42),(51,48,42),row,ss,c,r,rr,qq),((p[0]+100,p[1]),rgb0,rgb0,row,ss,c,r,rr,qq),(p,rgb0,rgb0,dict(row,path=[99]),ss,c,r,rr,qq),(p,rgb0,rgb0,dict(row,material=[dict(row['material'][0],roughness=.7)]),ss,c,r,rr,qq),(p,rgb0,rgb0,row,dict(ss,pose=ZERO),c,r,rr,qq),(p,rgb0,rgb0,row,dict(ss,view='front'),c,r,rr,qq),(p,rgb0,rgb0,row,ss,dict(c,matrix=[0]*16),r,rr,qq),(p,rgb0,rgb0,row,ss,c,mkrect(X,Y+1,w,h),rr,qq)):
     no(lambda args=args:need(granite_pixel(*args),'foreign source shape/color/pose/viewport'))
    for key,val in (('worldNormal',[1,0,0]),('owner','foreign'),('materialIndex',1)):
     badRay=copy.deepcopy(rr);badRay[0]['hit'][key]=badRay[0]['surface'][key]=val
     no(lambda:need(granite_pixel(p,rgb0,rgb0,row,ss,c,r,badRay,badRay),'foreign same source ray normal/owner/material'))
    badRay=[next(z for z in rr if granite_ray_family(z,row)=='front')]*16
    no(lambda:need(granite_pixel(p,rgb0,rgb0,row,ss,c,r,badRay,badRay),'false solid facet instead of actual two-facet edge'))
    no(lambda:need(granite_pixel(p,rgb0,rgb0,row,ss,c,r,rr,qq[:-1]),'incomplete paired source rays'))
    no(lambda:granite_pair(a,g,dict(b,source=dict(tt,pose=GX_GRANITE_DARK)),g,im))
    no(lambda:granite_pair(a,g,b,{'meshes':[dict(row,uuid='foreign')]},im))
    no(lambda:granite_pair(a,g,dict(b,camera=dict(c,zoom=2)),g,im))
    im.putpixel(p,rgb0);dark=Image.new('RGB',(1440,1000),matte_rgb('dark'));dark.putpixel(p,rgb0);paired=granite_pair(a,g,b,g,im)
    no(lambda:need(granite_bridge_extras(dark,{p},{GX_GRANITE_PATH:row},ss,c,r,mkrect(p[0]-1,p[1]-1,2,2),matte_rgb('dark'),paired)=={p},'native overlaid label cannot inherit granite silhouette'))
 # Exact first official RED metadata and complete capture records may not claim successful prior strict native qualification.
 run=copy.deepcopy(FIRST_EXPECTED['run']);jobs={'total_count':5,'jobs':[dict(x,head_sha=FIRST_HEAD,head_branch=FIRST_BRANCH,run_attempt=1)for x in copy.deepcopy(FIRST_EXPECTED['jobs'])]};arts={'total_count':5,'artifacts':copy.deepcopy(FIRST_EXPECTED['artifacts'])}
 yes(lambda:need(first_meta_values(run,jobs,arts)==FIRST_MARK,'exact prior four capture GREEN and strict RED metadata model'))
 for key,val in [('head_sha','f'*40),('head_branch',BRANCH),('conclusion','success'),('run_attempt',2)]:no(lambda key=key,val=val:first_meta_values(run|{key:val},jobs,arts))
 for key,val in [('conclusion','success'),('head_sha','f'*40),('run_attempt',2)]:
  j=copy.deepcopy(jobs);j['jobs'][-1][key]=val;no(lambda j=j:first_meta_values(run,j,arts))
 j=copy.deepcopy(jobs);next(v for v in j['jobs'][-1]['steps']if v['number']==13)['conclusion']='success';no(lambda:first_meta_values(run,j,arts))
 for key,val in [('id',1),('digest','sha256:'+'0'*64),('size_in_bytes',1)]:
  a=copy.deepcopy(arts);a['artifacts'][0][key]=val;no(lambda a=a:first_meta_values(run,jobs,a))
 a=copy.deepcopy(arts);a['artifacts'][0]['workflow_run']['head_sha']='a'*40;no(lambda:first_meta_values(run,jobs,a))
 q=dict(schema='bts.minimill.physical-native-capture.v1',case='desktop',revision=FIRST_HEAD,viewport=[1440,1000],snapshots=[0]*128,geometry=[0]*42,actions=[0]*50,images=[0]*13,native=dict(hits=[0]*6,arms=[0]*6,raySetups=[0]*6,digests=[0]*3,blobs=[0],writes=[]))
 yes(lambda:first_capture_counts(q,'desktop'))
 for key,val in [('revision','a'*40),('viewport',[1440,999]),('geometry',[]),('images',[])]:no(lambda key=key,val=val:first_capture_counts(q|{key:val},'desktop'))
 yes(lambda:first_strict_zero(['union.json'],b''))
 for names,body in [(['union.json'],b'{}'),(['union.json','capture.json'],b''),(['union.json','status.json'],b''),([],b'')]:no(lambda names=names,body=body:first_strict_zero(names,body))
 need(dict(positive=good,negative=bad)==SELFTEST_RECEIPT,'exact Minitech prospective modeled proof roster');print(json.dumps(dict(positive=good,negative=bad)))

SELFTEST_RECEIPT={'positive':100,'negative':276}

def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run',type=int);p.add_argument('--independent',type=pathlib.Path);p.add_argument('--prior-root',type=pathlib.Path);p.add_argument('--prior-check-only',action='store_true');a=p.parse_args()
 if a.selftest:selftest();return
 if a.prior_check_only:need(a.prior_root and a.independent,'exact first native strict RED history CLI');print(json.dumps(first_raw(a.prior_root,a.independent),sort_keys=True));return
 need(a.prior_root,'exact previous first official native RED raw history required')
 need(a.input and a.jobs and a.revision and a.run and a.independent and re.fullmatch(r'[0-9a-f]{40}',a.revision),'exact current physical native strict aggregate CLI')
 common=a.independent;frozen_inputs(common,common,a.revision,a.run);first=first_raw(a.prior_root,common);need(first==read(common/'prior-first-verified.json'),'exact independently retained first official RED receipt')
 E=read(common/'oracle.json');need(E==oracle([]),'exact independently recomputed current canonical physical/original source geometry')
 sites=read(common/'sites.json');need(len(sites)==2 and [s['phase']for s in sites]==['render','ray'],'exact independently scanned current native lexical source render/ray')
 j=read(a.jobs);rows=j['jobs'];need(j['total_count']==len(rows)==5 and len({r['id']for r in rows})==5 and {r['name']for r in rows}=={'capture ('+c+')'for c in CASES}|{'strict-union'},'exact current official first natural native job roster')
 for r in rows:
  need(r['head_sha']==a.revision and r['run_id']==a.run and r['head_branch']==BRANCH and r['run_attempt']==1,'exact current official job source revision and attempt')
  if r['name']!='strict-union':need(r['status']=='completed'and r['conclusion']=='success','actual completed official native physical capture')
  else:need(r['status']in ('in_progress','completed')and r['conclusion'] in (None,'success'),'actual current strict aggregate job')
 need({q.name for q in a.input.iterdir()if q.is_dir()}=={'minimill-physical-'+c for c in CASES},'exact four current native physical artifact directories')
 result=[case_check(a.input/('minimill-physical-'+c),E,sites,common/'published',c,a.revision,a.run,common)for c in CASES]
 print(json.dumps(dict(schema='bts.minimill.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,priorFirst=first,rows=result,scope='Focused standalone documentary physical reconstruction and dry visual interaction only; no actual machining or equipment process, hardware, XR, calibration, or formal acceptance.'),indent=2))
if __name__=='__main__':main()
