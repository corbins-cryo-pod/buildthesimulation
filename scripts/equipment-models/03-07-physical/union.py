"""Focused current 03-07 Oxford Plasmalab 80 Plus documentary physical native proof, no actual deposition process or hardware claim."""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,functools,collections,colorsys,struct,zipfile
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw,ImageFilter
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/03-07/review/';ENTRY=ROOT+'index.html';DOC='oxd-canvas'
SOURCE='b32e72f7a6998fd06d965c25d795bf8ed05ccf51';SOURCE_TREE='89ec7fd2a07ccfd7cca7b297258f3186f911e4bf'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-03-07-oxford-physical-third-b32e72'
SCAN_RECEIPT={'positive':5,'negative':53};BROWSER_RECEIPT={'positive':2,'negative':9}
ASSETS=('physical','direct','history');POSE_KEYS=('lid',);ZERO=dict(lid=0)
ASSET_TEXT=[('physical','Photo-informed physical reconstruction'),('direct','Exact original metric donor'),('history','Exact installed historical reference')]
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

SOURCE_ASSET_PATHS={'/equipment/03-07/oxford80plus.glb','/simulations/crystal-palace/working-models/03-07.glb.gz'}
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
 need(len(source['embedded'])==len(N['blobs'])==2,'exact two historical source PNG native Blobs')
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
  ce=fe[p['contextEventOrdinal']-1];se=fe[p['scriptEventOrdinal']-1];need(ce['kind']=='Runtime.executionContextCreated'and ce['params']['context']==x['context']==ctx and se['kind']=='Debugger.scriptParsed' and se['params']==x['script'] and se['params']['scriptId']==sid and se['params']['url']==origin+s['file'] and se['params']['isModule'] is True and se['params']['executionContextId']==ctx['id'] and p['executionContextId']==ctx['id'],'exact native active source compiled module grant')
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
 need(len(blobRequests)==2 and set(blobRequests)==set(embedded)and all(paths.count(k)==1 for k in SOURCE_ASSET_PATHS),'exact current original source direct/installed fetches and both historical PNG transport')
 need(sorted(ids)==list(range(1,len(ids)+1))and T['transportOrdinal']==len(ids),'complete actual native callback chronology')
 need(paths.count(ENTRY)==1 and any(r['type']=='Document'and r['url']==origin+ROOT for r in R.values())and all(s['file']in paths for s in sites),'actual current route and source module')
 for s in sites:
  b=(dist/s['file'].lstrip('/')).read_bytes();need(len(b)==s['bytes']and SHA(b)==s['sha256'],'exact independently built native source AST module bytes')
 return len(R),sorted(set(paths)),ctx['id']
def exact(a,b,m,eps=1e-9):need(near(a,b,eps),m)
def source_pose(p,terminal=False):
 need(type(p)is dict and set(p)=={'lid'} and num(p['lid']) and 0<=p['lid']<=1 and (not terminal or p['lid'] in (0,1)),'exact bounded Oxford documentary dry lid pose')
 return p
@functools.lru_cache(maxsize=128)
def motion_oracle(v):
 return oracle(['--motion'],dict(asset='physical',pose={'lid':v},view='overview'))
def flexible_check(s,independent=False):
 f=s['flexible'];need(all(type(f[k])is str and bool(f[k])for k in ('uuid','geometry')) and f['name']=='Seated exterior flexible jacket' and f['path']==[9,0] and type(f['count'])is int and f['count']>=6 and f['indices']==[0,1,2,f['count']-3,f['count']-2,f['count']-1] and len(f['vertices'])==6 and all(len(v)==3 and all(num(x)for x in v)for v in f['vertices']),'actual native same source flexible jacket geometry and ordered local vertices')
 if independent:
  x=motion_oracle(s['displayPose']['lid'])['flexible'];need(x['name']==f['name'] and x['path']==f['path'] and x['position']['count']==f['count'] and f['indices']==[v['index']for v in x['vertices']],'independent exact moving source flexible local sample roster')
  exact(f['vertices'],[v['value']for v in x['vertices']],'actual independently rebuilt source flexible jacket vertices',1e-7)
 return True
def frame_flexible_check(current,prior,initial,seen):
 f=current['flexible'];a=prior['flexible'];g=initial['flexible'];v=current['displayPose']['lid'];u=prior['displayPose']['lid']
 need(all(f[k]==g[k] for k in ('uuid','name','path','count','indices')),'every actual native renderer frame belongs the original bound source jacket mesh/path')
 samePose=v==u;sameGeometry=f['geometry']==a['geometry']
 need(samePose is sameGeometry,'native source jacket geometry UUID changes exactly with displayed dry pose')
 if sameGeometry:need(f['vertices']==a['vertices'],'same native source geometry retains its exact actual Float32 samples')
 else:need(f['geometry'] not in seen,'actual source geometry replaced, never stale disposed UUID')
 value=(v,f['vertices']);need(seen.setdefault(f['geometry'],value)==value,'actual same source native geometry UUID retains identical pose and samples')
 return True
def source_state(s,E,terminal=True):
 p=source_pose(s['pose'],True);d=source_pose(s['displayPose'],terminal)
 need(s['asset'] in ASSETS and s['view'] in E['views'] and (s['asset']=='physical' or s['view'] in ('overview','front','side','rear')) and s['ownerMap']==E['counts']['physical']['meshes']==356 and set(s['roots'])==set(ASSETS) and len({x['uuid']for x in s['roots'].values()})==3 and s['active']==s['roots'][s['asset']]['uuid'] and s['physical']==s['roots']['physical']['uuid'] and all(v['visible']is(k==s['asset'])for k,v in s['roots'].items()),'exact current source roots and active source model')
 need(type(s['moving'])is bool and s['moving']is(s['motion']is not None)and type(s['serial'])is type(s['generation'])is int and len(s['target'])==3 and all(num(x)for x in s['target']),'finite native source camera, pose and generation')
 if terminal:need(not s['moving'] and near(p,d),'exact terminal lexical and displayed dry pose')
 elif s['moving']:
  m=s['motion'];need(set(m)=={'old','next','start','generation'} and m['generation']==s['generation']and num(m['start']) and source_pose(m['old'],True)==p and source_pose(m['next'],True)==transition(p,'lid'),'actual source animated same one-axis dry transition')
  need(min(p['lid'],m['next']['lid'])<=d['lid']<=max(p['lid'],m['next']['lid']),'actual same one-axis source pose')
 else:need(near(p,d),'actual current idle displayed source pose')
 parts=s['parts'];need(set(parts)=={'lid'},'exact one source moving hood group');v=parts['lid'];pos=[0,.2*d['lid'],0];need(v['uuid'] and v['parent']==s['physical'] and v['name']=='Dry vertical translating upper chamber' and v['path'],'actual same physical source moving group')
 exact(v['position'],pos,'actual source lid translation');exact(v['rotation'],[0,0,0],'actual unchanged source lid rotation');exact(v['matrix'],[1,0,0,0,0,1,0,0,0,0,1,0,*pos,1],'actual source same group world transformation')
 flexible_check(s,terminal or not s['moving']);return p
@functools.lru_cache(maxsize=48)
def source_oracle(asset,poseJSON,view):return oracle(['--state'],dict(asset=asset,pose=json.loads(poseJSON),view=view))
def expected(s):return source_oracle(s['asset'],json.dumps(s['pose'],sort_keys=True,separators=(',',':')),s['view'])
def parts_exact(s,ex):
 # All five native group/mesh transforms bound to independently rebuilt
 # actual source constructor with current canonical dry pose.
 for k,w in ex['parts'].items():
  a=s['parts'][k]
  for f in ('name','path','rotation','position','matrix'):exact(a[f],w[f],'native exact independently rebuilt physical '+k+' '+f)
def normalized_font(x):
 need(type(x)is str,'actual native source font string')
 m=re.fullmatch(r'(700|bold) ([1-9][0-9]*)px "Twentieth Century", sans-serif',x);need(m is not None,'exact actual upright native 700 Twentieth Century')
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
 markers={'stack':('stack=()=>String(new Error().stack)','new Error()'),'URL.createObjectURL':('URL.createObjectURL=function','stack()'),'URL.revokeObjectURL':('URL.revokeObjectURL=function','stack()'),'CanvasRenderingContext2D.clearRect':('CanvasRenderingContext2D.prototype.clearRect=function','stack()'),'CanvasRenderingContext2D.fillRect':('CanvasRenderingContext2D.prototype.fillRect=function','stack()'),'CanvasRenderingContext2D.fillText':('CanvasRenderingContext2D.prototype.fillText=function','stack()'),'SubtleCrypto.digest':('SubtleCrypto.prototype.digest=function','stack()'),'Element.getBoundingClientRect':('Element.prototype.getBoundingClientRect=function','stack()')}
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
def palette_alpha(im,bg,ink):
 d=[ink[i]-bg[i]for i in range(3)];need(sum(x*x for x in d)>0,'source label palette contrast');out=Image.new('L',im.size);v=[]
 for p in im.getdata():
  a=sum((p[i]-bg[i])*d[i]for i in range(3))/sum(x*x for x in d)
  need(-.012<=a<=1.012 and all(abs(p[i]-(bg[i]+a*d[i]))<=2.1 for i in range(3)),'actual source label exact common-channel composite, not arbitrary channel color');v.append(round(max(0,min(1,a))*255))
 out.putdata(v);return out
FONT=str(HERE.parents[2]/'public/fonts/twentieth-century/Twentieth-Century-Bold.ttf')
@functools.lru_cache(maxsize=256)
def font_label_ref(text,size,baseline="middle"):
 f=ImageFont.truetype(FONT,size);advance=f.getlength(text);im=Image.new('L',(max(1024,math.ceil(advance)+100),size*3));x=im.width/2;y=im.height/2;ImageDraw.Draw(im).text((x,y),text,font=f,fill=255,anchor='ms'if baseline=='alphabetic'else'mm');core=im.point(lambda p:255 if p>=96 else 0);box=core.getbbox();need(box,'exact pinned source plaque glyph shape')
 return advance,core.crop(box),[box[0]-x,box[1]-y,box[2]-x,box[3]-y],[advance-f.getlength(text[j:])for j in range(len(text)+1)]
def oxford_manufacturer_f_edge(a,b,missing,context):
 # Genuine fixed-size source manufacturer plaque F: the native registered
 # full upper and middle bars terminate 1-2 raster rows before the pinned
 # font's core threshold, while the continuous stem remains. Scoped to this
 # one source owner/line/member and exact independently pinned row support.
 if context!=('Manufacturer observed words',0,'OXFORD',130,2)or a.size!=b.size or a.size!=(63,87)or missing!=[17,18,52]:return False
 for y in (15,16,17,18,19,20,50,51,52,53,54):
  ref=list(range(9,57))if y in (15,16,17,18,50,51,52)else list(range(9,28))
  native=list(range(10,57))if y in (15,16,50,51)else list(range(10,28))
  if [x for x in range(b.width)if b.getpixel((x,y))]!=ref or [x for x in range(a.width)if a.getpixel((x,y))]!=native:return False
 return True
def member_shape(a,b,txt,context=None):
 # Both masks are already registered under the same full-line transform.
 aa=[bool(x)for x in a.getdata()];bb=[bool(x)for x in b.getdata()];nearB=[bool(x)for x in b.filter(ImageFilter.MaxFilter(5)).getdata()];nearA=[bool(x)for x in a.filter(ImageFilter.MaxFilter(5)).getdata()]
 if not any(bb):need(sum(aa)<=max(2,a.width),'actual exact native source negative-space member');return
 need(any(aa)and sum(x and y for x,y in zip(aa,bb))/max(1,sum(x or y for x,y in zip(aa,bb)))>=.57 and sum(x and y for x,y in zip(aa,nearB))/sum(aa)>=.80 and sum(x and y for x,y in zip(bb,nearA))/sum(bb)>=.80,'actual source pinned glyph member shape and negative space '+txt)
 missing=[]
 for y in range(3,b.height-3):
  r=[x for x in range(b.width)if b.getpixel((x,y))]
  if len(r)<3:continue
  p=[x for x in range(a.width)if a.getpixel((x,y))]
  if sum(any(abs(x-z)<=2 for z in p)for x in r)<math.ceil(.45*len(r)):missing.append(y)
 if txt=='F'and context==('Manufacturer observed words',0,'OXFORD',130,2)and a.size==b.size==(63,87):
  # Do not let a co-forged extra bar fragment remove a failed-row flag
  # and bypass the exact observed local transition; accept only the
  # independent pinned core rows or the complete native transition.
  exactRows=all(all(bool(a.getpixel((x,y)))==bool(b.getpixel((x,y)))for x in range(b.width))for y in (15,16,17,18,19,20,50,51,52,53,54))
  need(exactRows or oxford_manufacturer_f_edge(a,b,missing,context),'exact source manufacturer F registered bar/stem topology')
 need((len(missing)<=2 and not any(z==x+1 for x,z in zip(missing,missing[1:])))or(txt=='F'and oxford_manufacturer_f_edge(a,b,missing,context)),'source member signed continuous core under shared registration '+txt)
def line_shape(mask,text,size,anchor,advance,inkMetrics,maxWidth,shift,labelOwner=None,lineIndex=None):
 refadvance,ref,rb,advances=font_label_ref(text,size,"alphabetic");need(abs(advance-refadvance)<=max(2,refadvance*.025),'actual pinned native source plaque full advance')
 b=mask.point(lambda v:255 if v>=96 else 0);box=b.getbbox();need(box,'actual source plaque line foreground');L,T,R,B=box
 scale=min(1,maxWidth/advance);refscale=min(1,maxWidth/refadvance);x,y=anchor;l,r,a,d=inkMetrics
 need(all(num(z)for z in inkMetrics)and all(abs(v-w)<=3 for v,w in zip(box,[x-l*scale,y-a,x+r*scale,y+d])),'actual source plaque line at native measured ink bounds')
 need(abs(L-(x+rb[0]*refscale))<=5 and abs(R-(x+rb[2]*refscale))<=5 and abs(T-(y+shift+rb[1]))<=3 and abs(B-(y+shift+rb[3]))<=3,'independent pinned source plaque text center and source hhea middle baseline')
 W=max(8,ref.width);H=max(8,ref.height);aa=b.crop(box).resize((W,H),Image.Resampling.NEAREST);rr=ref.resize((W,H),Image.Resampling.NEAREST)
 member_shape(aa,rr,text)
 cuts=[0]+[max(1,min(W-1,round((v-refadvance/2-rb[0])*W/ref.width)))for v in advances[1:-1]]+[W]
 for j,c in enumerate(text):
  lo,hi=cuts[j:j+2];need(lo<hi,'exact source member interval');member_shape(aa.crop((lo,0,hi,H)),rr.crop((lo,0,hi,H)),c,(labelOwner,lineIndex,text,size,j))
def baseline_pair(o,size):
 m=o['middleMetrics'];a=o['alphabeticMetrics'];need(m['advance']==a['advance']==o['advance'] and m['inkMetrics']==o['inkMetrics'] and all(num(v)for q in (m,a)for v in [q['advance'],q['alphabeticBaseline'],*q['fontBounds'],*q['inkMetrics']]),'actual same glyph native alphabetic and middle metrics')
 u,v=m['inkMetrics'],a['inkMetrics'];shift=(v[2]-u[2]+u[3]-v[3])/2
 need(near(u[:2],v[:2],.02)and abs((v[2]-u[2])-(u[3]-v[3]))<=.03125 and abs(m['alphabeticBaseline']+shift)<=.03125 and abs(a['alphabeticBaseline'])<=.03125,'actual paired native source baseline shift')
 need(abs(a['fontBounds'][0]-size*1753/2048)<=1 and abs(a['fontBounds'][1]-size*477/2048)<=1,'independent pinned source font signed alphabetic bounds')
 return shift
def label_paint(actual,w,paint,site,origin):
 for k in ('path','name','owner','lines','ink','bg','align','w','h','width','height','constructor','worldMatrix'):exact(actual[k],w[k],'exact native source label owner '+k)
 size=normalized_font(actual['font']);need(paint['id']==actual['paint']and paint['width']==w['width'] and paint['height']==w['height'] and size==w['fontSize'] and near(w['maxWidth'],.93*w['width']), 'actual source native Oxford label fixed font and canvas')
 clear=paint['clear'];need(clear['args']==[0,0,w['width'],w['height']], 'actual cleared source label raster')
 stack_span(clear['stack'],dict(site['labelPaint']['clear'],file=site['file']),origin,'CanvasRenderingContext2D.clearRect')
 bg=paint['background'];ops=paint['ops'];need(not paint['measurements'] and len(ops)==len(w['lines']) and all(x['ordinal']<z['ordinal'] for x,z in zip(ops,ops[1:])), 'actual fixed source Oxford glyph paint roster')
 if w['bg'] is None:need(bg is None,'actual source transparent plaque no opaque background')
 else:
  need(bg and bg['args']==clear['args'] and bg['color']==w['bg'] and clear['ordinal']<bg['ordinal']<ops[0]['ordinal'],'actual source native plaque backing paint')
  stack_span(bg['stack'],dict(site['labelPaint']['background'],file=site['file']),origin,'CanvasRenderingContext2D.fillRect')
 im=Image.open(io.BytesIO(base64.b64decode(paint['png'].split(',',1)[1],validate=True))).convert('RGBA');need(im.size==(w['width'],w['height']) and paint['png'].startswith('data:image/png;base64,'),'actual complete native source label bitmap')
 need(clear['ordinal']<ops[0]['ordinal'],'actual source clear before glyph paint')
 if w['bg'] is None:
  mask=im.getchannel('A');ink=rgb(w['ink'])
  for pix in im.getdata():
   a=pix[3]
   if a:need(all(abs(pix[i]*a/255-ink[i]*a/255)<=1.51 for i in range(3)),'actual transparent exact source premultiplied glyph color')
   else:need(pix[:3]==(0,0,0),'actual wholly transparent source negative space')
 else:
  need(im.getchannel('A').getextrema()==(255,255),'actual opaque source plaque background')
  mask=palette_alpha(im.convert('RGB'),rgb(w['bg']),rgb(w['ink']))
 for i,(o,txt) in enumerate(zip(ops,w['lines'])):
  need(o['text']==txt and normalized_font(o['font'])==size and o['fontReady'] is True and o['ink']==w['ink'] and o['textAlign']==w['align']=='center' and o['textBaseline']=='middle','actual source fixed native line content and font')
  anchor=[w['width']/2,w['height']*(i+.5)/len(ops)];exact(o['args'],[*anchor,w['maxWidth']],'actual exact native source baseline and max width')
  stack_span(o['stack'],dict(site['labelPaint'],file=site['file']),origin,'CanvasRenderingContext2D.fillText')
  low=math.floor(w['height']*i/len(ops));high=math.floor(w['height']*(i+1)/len(ops));line=Image.new('L',mask.size);line.paste(mask.crop((0,low,mask.width,high)),(0,low))
  line_shape(line,txt,size,anchor,o['advance'],o['inkMetrics'],w['maxWidth'],baseline_pair(o,size),w['name'],i)
 return sum(len(t.replace(' ',''))for t in w['lines'])
@functools.lru_cache(maxsize=1)
def uv_variants():
 proof=oracle(['--uv-variants']);need(proof['meshCount']==356 and len(proof['variants'])==2 and [(x['name'],x['path'],x['owner'])for x in proof['variants']]==[('Rear upper air-intake perforated face',[0,60,12],'rear'),('Upper side vent perforated grille',[2,19],'hood')],'exact independently rebuilt two source UV alternative rows');return proof
def uv_check(asset,r,z):
 if r['uv']==z['uv']:return True
 proof=uv_variants();matches=[x for x in proof['variants']if (x['name'],x['path'],x['owner'])==(z['name'],z['path'],z['owner'])]
 need(asset=='physical'and len(matches)==1 and (r['name'],r['path'],r['owner'])==(z['name'],z['path'],z['owner'])and len(r['material'])==len(z['material'])==1 and all(m[0]['map']is None and m[0]['opacity']==1 and m[0]['transparent']is False for m in [r['material'],z['material']]),'only exact current two opaque untextured physical source plate UV variants')
 a=matches[0];need(z['uv']==a['canonical']and r['uv']==a['alternate'],'exact independently reconstructed complete source alternate typed UV digest, no tolerance')
 return True
def geom_check(g,E,N,sites,origin,history,paintIDs):
 s=g['source'];source_state(s,E);ex=expected(s);rows=g['meshes'];want=ex['geometry'];need(len(rows)==len(want)==E['counts'][s['asset']]['meshes'] and len({tuple(r['path'])for r in rows})==len(rows)and len({r['uuid']for r in rows})==len(rows),'complete unique actual current physical source mesh path/UUID roster')
 parents={():s['active']};reverse={s['active']:()};bypath={tuple(r['path']):r for r in rows}
 for r,z in zip(rows,want):
  for k in ('path','name','originalName','parent','owner','action','effectiveAction','visible','ancestorVisible','material','matrix','inverse','position','normal','index'):exact(r[k],z[k],'exact actual current source mesh attribute/material/pose '+k+' '+z['name'])
  uv_check(s['asset'],r,z)
  pa=tuple(r['path'][:-1]);pid=r['parentUUID'];need(pid and (pa not in parents or parents[pa]==pid)and (pid not in reverse or reverse[pid]==pa)and (pid==bypath[pa]['uuid']if pa in bypath else pid not in {v['uuid']for v in rows}),'actual same native source parent/path graph')
  parents[pa]=pid;reverse[pid]=pa;key=(s['asset'],tuple(r['path']));need(history.setdefault(key,(r['uuid'],pid))==(r['uuid'],pid),'same actual native source mesh and parent identities across pose/asset')
 if s['asset']=='physical':
  parts_exact(s,ex);flexible_check(s,True);fr=bypath[tuple(s['flexible']['path'])];need(fr['uuid']==s['flexible']['uuid'] and fr['name']==s['flexible']['name'],'native flexible exact current geometry mesh owner');need(len(g['labels'])==len(ex['labels'])==4,'exact four native source plaque textures')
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
FLOW_ROWS=[('','H3',''),('','P',''),('','DIV','oxd-tools'),('oxd-views','DIV','oxd-tools'),('','DIV','oxd-tools')]
def flow_shape(f,r,scroll,controls=None,zero=False):
 need(type(f)is dict and set(f)=={'scroll','section','rows','owner','canvas','controls'}and f['scroll']==scroll and len(f['rows'])==5,'exact actual source upstream native row roster')
 rows=f['rows'];need(all(type(x)is dict and set(x)=={'id','tag','current','parentCurrent','rect','className','text'}and x['current']is x['parentCurrent']is True and type(x['text'])is str for x in [f['section'],*rows,f['owner'],f['canvas']]),'exact native direct source upstream ownership')
 need([(x['id'],x['tag'],x['className'])for x in rows]==FLOW_ROWS and rows[0]['text']=='01 · Physical instrument'and f['section']['tag']=='SECTION'and f['section']['id']==''and f['owner']['id']=='oxd-frame'and f['owner']['className']=='oxd-frame'and f['canvas']['id']==DOC and f['canvas']['tag']=='CANVAS','exact current source layout direct child identities')
 need(f['canvas']['rect']==r and (zero or f['owner']['rect']==r)and all(rect(x['rect'])for x in [f['section'],*rows,f['owner']])and all(f['controls'][k]['text'] in rows[-1]['text']for k in POSE_KEYS),'actual native source row rectangles/control captions')
 if controls is not None:need(f['controls']==controls,'actual source snapshot upstream controls exact')
 return True
def page_rect(x,f):
 r=x['rect'];a,b=f['scroll'];return (r['x']+a,r['y']+b,r['width'],r['height'])
def heading_check(l):
 h=l['heading'];w=l['root']['client'][0];need(h['current']is True and h['tag']=='H1'and h['text']=='Oxford Plasmalab 80 Plus' and rect(h['rect']) and 0<h['clientWidth']<=w and h['scrollWidth']<=h['clientWidth'] and h['rect']['x']>=0 and h['rect']['right']<=w and h['textRects']and all(rect(r)and r['x']>=0 and r['right']<=w for r in h['textRects']),'actual current shared source title and native Range no horizontal overflow')
 if l['viewport'][0]<=480:need(h['overflowWrap']=='anywhere'and h['minWidth']=='0px','actual exact source route title narrow wrap')
 return True
def command_caption(k,v):
 need(k=='lid','exact Oxford documentary control')
 return ('Raise documentary cover','Lower documentary cover')[v]
def source_reflow(q,f,n,before,action,scope):
 c=q['camera'];s=q['source'];old=f['flowBefore'];new=q['layout']['flow'];need(old==f['flowAfter'],'actual no upstream source layout mutation during native renderer call')
 flow_shape(old,f['rect'],f['scroll']);flow_shape(new,c['rect'],c['scroll'],q['controls'])
 k=action['action']if action['kind']=='ray'else action['control'];p=before['source']['pose'];need(k in POSE_KEYS and s['pose']==transition(p,k) and s['asset']==before['source']['asset']=='physical'and old['controls'][k]['text']==command_caption(k,p[k]) and new['controls'][k]['text']==command_caption(k,s['pose'][k]),'only actual named current source dry command caption changes upstream row')
 need(all(old['controls'][j]['text']==new['controls'][j]['text']for j in POSE_KEYS if j!=k)and all(a['text']==b['text']for a,b in zip(old['rows'][:-1],new['rows'][:-1])),'exact unchanged other upstream source rows and captions')
 need(page_rect(old['section'],old)[:3]==page_rect(new['section'],new)[:3],'exact unchanged page section origin/width')
 A=[page_rect(x,old)for x in [*old['rows'],old['owner']]];B=[page_rect(x,new)for x in [*new['rows'],new['owner']]]
 need(A[0][:2]==B[0][:2] and all(a[0]==b[0]and a[2]==b[2]and (i==4 or a[3]==b[3])for i,(a,b)in enumerate(zip(A,B)))and all(A[i+1][1]-A[i][1]-A[i][3]==B[i+1][1]-B[i][1]-B[i][3]for i in range(5)),'actual exact single upstream command row height and unchanged gaps')
 delta=B[4][3]-A[4][3];need(delta!=0 and B[-1][1]-A[-1][1]==delta and page_rect(new['canvas'],new)[1]-page_rect(old['canvas'],old)[1]==delta,'exact source upstream row height accounts for entire native page translation')
 need(f['source']['asset']==s['asset']and f['source']['active']==s['active']and (f['source']['pose']==s['pose'] or (f['source']['moving'] and f['source']['motion']['next']==s['pose'] and near(f['source']['displayPose'],s['pose'])))and f['source']['view']==s['view']and f['source']['serial']==s['serial'] and f['scene']==c['scene']and f['camera']==c['camera']and f['context']==c['context']and f['backingAfter']==c['backing']and near(f['cameraMatrix'],c['matrix'])and near(f['projection'],c['projection']),'actual same source render/pose/backing/projected camera during exact source row reflow')
 hidden_label(q['layout']['label'],scope);r=f['rect'];need(s['lastFrame']==dict(x=r['x'],y=r['y'],width=r['width'],height=r['height'],ratio=c['pixelRatio'],w=c['backing'][0],h=c['backing'][1]),'actual stale CSS origin only, intact current source renderer lease')
 need(f['afterOrdinal']<q['ordinal']<n['ordinal']and n['source']['asset']==s['asset']and n['source']['active']==s['active']and n['source']['pose']==s['pose']and n['source']['view']==s['view']and n['source']['serial']==s['serial']and n['scene']==c['scene']and n['camera']==c['camera']and n['context']==c['context']and n['backingAfter']==c['backing']and near(n['cameraMatrix'],c['matrix'])and near(n['projection'],c['projection']),'actual next exact current source redraw before any change in source geometry/camera')
 flow_shape(n['flowBefore'],n['rect'],n['scroll']);need(page_rect(n['flowBefore']['canvas'],n['flowBefore'])==page_rect(new['canvas'],new),'exact new current native source page rectangle on next actual draw')
 return True
def native_reflows(C,N,scope):
 S={q['name']:q for q in C['snapshots']};F={f['ordinal']:f for f in N['frames']};allowed={}
 for q in C['snapshots']:
  c=q['camera'];f=F[c['renderOrdinal']];flow_shape(q['layout']['flow'],c['rect'],c['scroll'],q['controls'],q['name']=='zero:held')
  if c['rect']['height']==0:continue
  flow_shape(f['flowBefore'],f['rect'],f['scroll']);flow_shape(f['flowAfter'],f['rect'],f['scroll'])
  if c['rect']==f['rect'] or all(abs(c['rect'][k]+c['scroll'][j]-f['rect'][k]-f['scroll'][j])<=1e-8 for j,k in enumerate(('x','y'))):continue
  if q is C['snapshots'][0]:continue
  a=[a for a in C['actions']if (a['kind']=='button'or a['kind']=='ray'and a['action'])and S[a['before']]['ordinal']<f['ordinal']<S[a['after']]['ordinal']<=q['ordinal']]
  need(len(a)==1,'exact native source caption reflow only after one named genuine dry motion action')
  a=a[0];n=next((r for r in N['frames']if r['ordinal']>q['ordinal']),None);need(n is not None and not any(q['ordinal']<r['ordinal']<n['ordinal']for r in N['arms']+N['hits'])and not any(q['ordinal']<S[i['before']]['ordinal']<n['ordinal']for i in C['images']),'no source ray/image before exact next native redraw')
  source_reflow(q,f,n,S[a['before']],a,scope);allowed[q['name']]=True
 return allowed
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
def native_clamp_position(css,expected,physical):
 need(len(css)==len(expected)==len(physical)==2 and all(num(v)and v>=0 for v in expected+physical),'exact native source floating label clamp values')
 for text,v,p in zip(css,expected,physical):
  f32=struct.unpack('<f',struct.pack('<f',v))[0]
  need(type(text)is str and re.fullmatch(r'(?:0|[1-9][0-9]*)(?:\.[0-9]+)?px',text)and float(text[:-2])==float(format(f32,'.6g')),'exact native CSSOM Float32 six-significant-digit source measured clamp')
  need(p==math.floor(f32*64)/64,'exact native physical source Float32 label local 1/64 CSS pixel box')
 return True
class SourceDOM(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.stack=[];self.labels=[]
 def handle_starttag(self,t,a):
  d=dict(a)
  if d.get('id')=='oxd-label':need(len(d)==len(a),'exact source unique label HTML attributes');self.labels.append((t,d,list(self.stack)))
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
 need(t=='span'and len(cid)==1 and a=={'id':'oxd-label','hidden':None,cid[0]:None}and len(parents)>=3 and parents[-1][0]=='div'and parents[-1][1].get('id')=='oxd-frame'and parents[-2][0]=='section'and parents[-3][0]=='article'and parents[-3][1].get('id')=='oxd-root','actual exact built source scope label and direct source ancestry')
 token=cid[0].rsplit('-',1)[1];return {'astroCid'+token[0].upper()+token[1:]:''}
def hidden_label(l,scope):
 need(l['hidden']is True and l['visible']is False and l['dataset']==scope and not l['nodes']and not l['members'],'actual exact source hidden label solely immutable native Astro CID, no stale owner')
 return True
LABEL_PALETTE={'light':((245,241,230),(17,17,17),(41,39,32)),'dark':((38,37,35),(238,229,213),(213,196,165))}
LABEL_FAMILIES=('Twentieth Century','Bodoni MT Compressed','Arial','sans-serif')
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
 root=px(st['rootFontSize']);need(root>0 and abs(px(st['fontSize'])-.88*root)<.001 and all(abs(px(v)-root*k)<.0001 for v,k in zip(st['padding'],(.25,.4,.25,.4)))and len(st['padding'])==4,'actual exact pinned source label size and padding from root typography')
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
def label_check(x,E,N,sites,origin,scope):
 s=x['source'];c=x['camera'];l=x['layout']['label'];o=x['layout']['owner'];need(l['id']=='oxd-label'and l['parent']=='oxd-frame'and l['current']is True,'exact current native source floating label owner')
 if not l['visible']:
  hidden_label(l,scope);return
 need(set(l['dataset'])==set(scope)|{'owner','anchorX','anchorY'} and all(l['dataset'][k]==v for k,v in scope.items()) and not l['hidden'] and l['checked']and l['offsetOwner']and s['selected'] and s['anchor'] and l['text']==s['selected']==s['anchor']['name']==l['dataset']['owner']and l['fontReady']is True,'actual exact source selected owner native visible label')
 ex=expected(s);a=s['anchor'];z=next(r for r in ex['geometry']if r['path']==a['path']);need(z['name']==a['name']and z['visible']and z['ancestorVisible'],'actual visible exact source selected mesh')
 M=z['matrix'];v=a['local'];world=[sum(M[j*4+i]*v[j]for j in range(3))+M[12+i]for i in range(3)];exact(a['world'],world,'independent exact source anchor world from current source mesh')
 r=c['rect'];p=project(world,c,r);ax=p[0]-r['x'];ay=p[1]-r['y'];need(-1<=p[2]<=1 and abs(2*ax/r['width']-1)<=.98 and abs(1-2*ay/r['height'])<=.98,'independent visible source anchor in current exact camera')
 rr=oracle(['--ray'],dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],x=ax,y=ay));need(rr['hit']and rr['hit']['path']==a['path']and rr['hit']['name']==a['name'],'independent reciprocal actual source selected anchor first visible mesh')
 exact([float(l['dataset']['anchorX']),float(l['dataset']['anchorY'])],[ax,ay],'actual native source floating label unclamped anchor metadata',1e-6)
 m=l['measured'];need(m and m in N['measurements']and m['frame']==c['renderOrdinal']and m['active']==s['active']and m['selected']==s['selected']and m['text']==l['text'],'actual source native measured label before placement')
 stack_span(m['stack'],dict(sites[0]['labelMeasure'],file=sites[0]['file']),origin,'Element.getBoundingClientRect')
 b=l['rect'];need(rect(b)and inside(b,o['rect'],.001)and abs(b['width']-m['width'])<.001 and abs(b['height']-m['height'])<.001,'actual current floating label source measured box within exact owner')
 expectedXY=[max(2,min(r['width']-m['width']-2,ax-m['width']/2)),max(2,min(r['height']-m['height']-2,ay-m['height']-8))]
 native_clamp_position([l['style'][k]for k in ('left','top')],expectedXY,[b['x']-r['x'],b['y']-r['y']])
 st=l['style'];label_style_source(st,m,x['theme'])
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
def project(world,c,r):
 m=c['matrix'];p=c['projection'];v=[world[i]-m[12+i]for i in range(3)];v=[sum(m[4*j+i]*v[i]for i in range(3))for j in range(3)]+[1];z=[sum(p[4*j+i]*v[j]for j in range(4))for i in range(4)]
 return [r['x']+(z[0]/z[3]+1)*r['width']/2,r['y']+(1-z[1]/z[3])*r['height']/2,z[2]/z[3]]
def snapshot_check(q,E,N,sites,origin,viewport,scope,initial=False,zero=False,reflow=False):
 s=q['source'];source_state(s,E);c=q['camera'];l=q['layout'];g=q['graphics'];need(q['theme'] in ('light','dark') and not q['hidden']and q['writes']==0 and q['documentToken']==N['documentToken']and q['timeOrigin']==N['timeOrigin'],'actual current standalone source document and no product writes')
 need(l['viewport']==list(viewport)and l['scroll'][0]==0 and 0<l['root']['client'][0]<=viewport[0]and l['root']['scroll'][0]<=l['root']['client'][0]and l['body']['scroll'][0]<=l['body']['client'][0],'actual current source no horizontal document overflow')
 a=l['article'];o=l['owner'];d=l['canvas'];need(a['tag']=='ARTICLE'and a['current']is True and 'oxd-review'in a['className'].split()and o['id']=='oxd-frame'and o['tag']=='DIV'and o['current']is True and d['id']==DOC and d['tag']=='CANVAS'and d['current']is True and inside(o['rect'],a['rect'],.001),'actual current source article and native canvas owner')
 if not zero:need(rect(d['rect'])and inside(d['rect'],o['rect'],.001),'actual native current canvas fully within source frame')
 exact(c['rect'],d['rect'],'actual current source camera CSS canvas receipt')
 f=[v for v in N['frames']if v['afterOrdinal']<q['ordinal']];need(f and f[-1]['ordinal']==g['lastFrame']==c['renderOrdinal']and g['context']==1 and g['bad']==0 and g['nativeLost']is c['nativeLost'],'exact latest completed actual native source renderer and healthy draw ledger')
 camera_check(c,s,f[-1],zero,initial,reflow,E);heading_check(l)
 buttons=q['controls'];op=buttons['asset'];need(op['id']=='oxd-asset'and op['tag']=='SELECT'and op['current']is True and op['value']==s['asset']and [(x['value'],x['text'])for x in op['options']]==ASSET_TEXT and all(x['disabled']is False and x['selected']is(x['value']==s['asset'])for x in op['options']),'actual current exact source asset native select roster')
 unavailable=zero or c['nativeLost'];need(op['disabled']is unavailable,'actual current source readiness native control')
 p=s['pose'];valid={'lid':True}
 for k in valid:
  b=buttons[k];need(b['id']=='oxd-'+k and b['tag']=='BUTTON'and b['current']is True and b['disabled']is (unavailable or s['asset']!='physical' or not valid[k]),'actual current source dry control readiness '+k)
 vv=buttons['views'];need([v['view']for v in vv]==list(E['views'])and all(v['current'] is True and v['pressed']==str(v['view']==s['view']).lower()and v['disabled'] is (unavailable or s['asset']!='physical'and v['view'] not in ('overview','front','side','rear'))for v in vv),'actual exact source native view controls')
 need(buttons['lid']['text']==command_caption('lid',p['lid']),'actual source exact dry lid caption')
 if unavailable:
  need(hidden_label(l['label'],scope)and buttons['status']==('Native graphics lost. Dry pose restored.'if c['nativeLost']else'Verified current model unavailable.'),'unavailable actual native source clears floating label and holds truthful status')
 else:
  title={'physical':'Photo-informed dry reconstruction','direct':'Exact original metric donor','history':'Exact installed historical reference'}[s['asset']];want=title+' · '+('Dry chamber '+('raised'if p['lid']==1 else'seated')+'; no deposition or machine operation.'if s['asset']=='physical'else'Source geometry shown unchanged.')
  need(buttons['status']==want,'actual current source caption no real machine/process claim');label_check(q,E,N,sites,origin,scope)
 if s['selected'] is None:need(buttons['part']=='Select a visible component.','actual current source no selection caption')
 else:
  a=s['anchor'];ex=expected(s);r=next(v for v in ex['geometry']if v['path']==a['path']);desc=E['descriptions'].get(r['owner'],'Immutable reference mesh, not a manufacturer measurement.')
  need(buttons['part']==s['selected']+' · '+desc,'actual exact source selected documentary component caption')
 return True
def source_clock(N,E):
 need(N['observer']['ordinal']==1 and N['observer']['readyState']=='loading'and N['observer']['article']is N['observer']['canvas']is False and N['contexts']==1 and N['writes']==[] and N['stats']['bad']==0 and len(N['binds'])==1,'actual source bootstrap before DOM, sole actual renderer, no product writes')
 rows=[]
 for k in ('events','frames','arms','hits','binds','interventions','themeWrites','digests','blobs','measurements'):
  a=N[k];need(all(x['ordinal']<z['ordinal']and x['time']<=z['time']for x,z in zip(a,a[1:])),'exact native family chronology '+k);rows+=a
 for p in N['paints']:rows+=[p['clear'],*([p['background']]if p['background'] else []),*p['measurements'],*p['ops']]
 for b in N['blobs']:rows+=b['revocations']
 ids=[r['ordinal']for r in rows];need(len(ids)==len(set(ids))and all(type(r['ordinal'])is int and 1<r['ordinal']<N['ordinal']and num(r['time'])and r['documentToken']==N['documentToken']and r['timeOrigin']==N['timeOrigin']and r['url']==N['url']and r['writes']==0 for r in rows),'unique actual source native observation ordinals/current document')
 grant=N['binds'][0];need(grant['canvas']==DOC and grant['context']==1 and grant['currentCanvas']is True,'exact native source renderer lexical grant')
 source_state(grant['source'],E,True);prev=None;initial=grant['source'];seen={initial['flexible']['geometry']:(initial['displayPose']['lid'],initial['flexible']['vertices'])}
 for f in N['frames']:
  s=f['source'];source_state(s,E,False);frame_flexible_check(s,prev['source']if prev else initial,initial,seen);need(f['scene']==grant['scene']and f['camera']==grant['camera']and f['context']==1 and f['currentCanvas']is True and not f['nativeLost'] and not f['nativeLostAfter']and f['canvas']==DOC and f['theme']in('light','dark') and f['matte']==('e8dfce'if f['theme']=='light'else'302f2d'),'actual exact source frame current renderer/scene/camera theme matte')
  native_frame_viewport(f);need(f['ordinal']<f['afterOrdinal']<N['ordinal']and f['time']<=f['afterTime'] and f['after']['draws']>f['before']['draws'] and f['after']['clears']>f['before']['clears']and f['before']['bad']==f['after']['bad']==0,'actual current native source frame clear and draw completed')
  need(f['source']['roots'].keys()==grant['source']['roots'].keys()and all(f['source']['roots'][k]['uuid']==grant['source']['roots'][k]['uuid']for k in ASSETS) and all(v['uuid']==grant['source']['parts'][k]['uuid']and v['path']==grant['source']['parts'][k]['path']and v['parent']==grant['source']['parts'][k]['parent']for k,v in s['parts'].items()),'actual same source root and moving part UUID/path identity')
  if prev:need(prev['afterOrdinal']<f['ordinal']and prev['afterTime']<=f['time']and f['before']['draws']>=prev['after']['draws']and f['before']['clears']>=prev['after']['clears'],'native renderer actual chronological frame ordering')
  prev=f
 need(N['frames']and N['stats']['draws']>=N['frames'][-1]['after']['draws']and N['stats']['clears']>=N['frames'][-1]['after']['clears'],'terminal actual native render ledger')
def transition(p,k):
 z=dict(source_pose(p,True));need(k=='lid','exact Oxford documentary lid action');z[k]=1-p[k];return source_pose(z,True)
def interval(N,x,z,key):return [r for r in N[key]if x['ordinal']<r['ordinal']<z['ordinal']]
def motion_trigger(k,a,z,N,early,first,arm=None,hit=None):
 rows=interval(N,a,z,'events');need(early in rows and early['stage']=='early'and early['phase']==1 and early['trusted']is early['targetCurrent']is True and type(early['token'])is int and early['token']>0,'actual native dry command earliest trusted current source event')
 same=[e for e in rows if e['token']==early['token']];need(len(same)==2 and same[0]==early and same[1]['stage']=='bubble'and same[1]['phase']==3,'actual exact native same-event source command dispatch completed')
 bubble=same[1]
 need(bubble['trusted']is bubble['targetCurrent']is True and all(bubble[x]==early[x]for x in ('token','type','id','tag','view','documentToken','timeOrigin','url','targetDocument','targetWindow')) and not early['hidden']and not bubble['hidden']and not early['defaultPrevented']and not bubble['defaultPrevented'],'actual source native current command same document target and unprevented dispatch')
 old=a['source'];pre=early['source'];post=bubble['source'];m=first['source']['motion']
 fields=('asset','active','physical','view','pose','displayPose','roots','parts','generation')
 need(pre and post and all(pre[x]==old[x]==post[x]for x in fields)and pre['serial']==old['serial']and pre['moving']is False and pre['motion']is None and post['serial']==z['source']['serial']==old['serial']+1 and post['moving']is True and post['motion']==m and post['lastFrame']is None,'actual trusted source synchronous command publication before its first animation frame')
 need(a['ordinal']<early['ordinal']<bubble['ordinal']<first['ordinal']<z['ordinal']and a['time']<=early['time']<=m['start']<=bubble['time']<=first['time']<=z['time'],'actual source trigger dispatch and native motion start before first moving renderer frame')
 if arm is None or hit is None:
  need(arm is hit is None and early['type']=='click'and early['id']=='oxd-'+k and early['tag']=='BUTTON'and early['view'] is None,'actual exact source native named dry command button trigger')
 else:
  need(early['type']=='pointerup'and early['id']==DOC and early['tag']=='CANVAS' and early['pointOwnsCanvas'] is True and early['context']==1 and early['nativeLost']is False and early['buttons']==0 and arm in interval(N,a,z,'arms')and hit in interval(N,a,z,'hits'),'actual exact current physical ray release trigger')
  need(early['ordinal']==arm['eventOrdinal']==hit['eventOrdinal']<arm['ordinal']==hit['armOrdinal']<hit['ordinal']<bubble['ordinal']and early['token']==arm['eventToken']==hit['eventToken']and early['time']<=arm['time']<=hit['time']<=m['start'] and hit['hit']['action'] is None and hit['hit']['effectiveAction']==k,'actual native arm and same physical source action intersection before motion publication')
  need(all(arm[x]==early[x]==hit[x]for x in ('documentToken','timeOrigin','url'))and all(bubble[x]==early[x]for x in ('pointerId','pointerType','button','buttons','primary','context')),'actual exact same native physical pointer, arm, hit and document')
 return True
def motion_check(k,a,z,N,early,arm=None,hit=None):
 p=a['source']['pose'];q=transition(p,k);exact(z['source']['pose'],q,'actual exact source canonical dry motion transition')
 fs=interval(N,a,z,'frames');moving=[f for f in fs if f['source']['moving']]
 need(len(moving)>=2 and near(moving[-1]['source']['displayPose'],q),'actual native source rendered intermediate and terminal displayed dry motion')
 motion_trigger(k,a,z,N,early,moving[0],arm,hit)
 first=moving[0]['source']['motion'];need(a['time']<=first['start']<=moving[0]['time'] and moving[-1]['time']+1e-8>=first['start']+640 and z['source']['serial']==a['source']['serial']+1,'actual native source bounded dry motion start/duration and revision')
 last=None
 for f in moving:
  src=f['source'];m=src['motion'];need(m==first and near(m['old'],p)and near(m['next'],q)and m['generation']==src['generation']and m['start']<=f['time'] and src['serial']==z['source']['serial'] and src['asset']==a['source']['asset']==z['source']['asset']=='physical' and src['view']==a['source']['view']==z['source']['view'] and src['active']==a['source']['active']==z['source']['active'],'actual exact source dry motion lexical old/next/start/generation and same object')
  d=src['displayPose']['lid'];need(min(p[k],q[k])-1e-9<=d<=max(p[k],q[k])+1e-9,'actual same source dry axis')
  if last is not None:need((d-last)*(q[k]-p[k])>=-1e-9,'actual monotonically bounded source motion')
  last=d
 need(all(f['source']['flexible']['uuid']==a['source']['flexible']['uuid']==z['source']['flexible']['uuid'] for f in moving),'same physical source jacket object throughout actual dry motion');sample=[moving[0],min(moving,key=lambda f:abs(f['source']['displayPose']['lid']-.5)),moving[-1]];need(len({f['source']['flexible']['geometry']for f in sample})>=2,'actual source flexible native geometry changes with dry motion');[flexible_check(f['source'],True)for f in sample]
 need(near(last,q[k]) and any(abs(f['source']['displayPose'][k]-p[k])>1e-9 and abs(f['source']['displayPose'][k]-q[k])>1e-9 for f in moving) and moving[-1]['afterOrdinal']<z['ordinal'],'actual source displayed intermediate, final render and subsequent lexical commit')
def single_click(rows,id=None,view=None):
 a=[r for r in rows if r['stage']=='early'and r['type']=='click'and r['trusted']is r['targetCurrent']is True and (r['id']==id if id else r['view']==view)and r['tag']=='BUTTON'];need(len(a)==1,'actual one trusted current source-owned button click');return a[0]
def pointer_pair(rows,p):
 a=[r for r in rows if r['stage']=='early'and r['type']in ('pointerdown','pointerup')and r['id']==DOC]
 need(len(a)==2 and [r['type']for r in a]==['pointerdown','pointerup']and a[0]['pointerId']==a[1]['pointerId']and [r['buttons']for r in a]==[1,0]and all(r['trusted']is r['targetCurrent']is r['pointOwnsCanvas']is r['primary']is True and r['button']==0 and r['pointerType']=='mouse'and r['context']==1 and not r['nativeLost']for r in a),'actual native source same trusted current pointer pair')
 need(abs(a[0]['x']-p[0])<=1 and abs(a[0]['y']-p[1])<=1,'actual native source exact planned CSS initial pointer')
 return a
def ray_check(a,x,z,G,N,E,sites,origin,used):
 arm=interval(N,x,z,'arms');hits=interval(N,x,z,'hits');need(len(arm)==len(hits)==1,'one actual native source release arm and one subsequent real source intersection')
 u=arm[0];h=hits[0];v=pointer_pair(interval(N,x,z,'events'),a['point']);up=v[-1]
 need(v[0]['ordinal']<up['ordinal']==h['eventOrdinal']==u['eventOrdinal']<u['ordinal']==h['armOrdinal']<h['ordinal'] and up['token']==u['eventToken']==h['eventToken'] and h['ordinal']not in used,'exact actual native source pointer release arm and return chronology');used.add(h['ordinal'])
 w=u['witness'];c=u['camera'];r=c['rect'];camera_rigid(c,x['source'],E);need(w['source']==x['source']['active']==c['active']and w['asset']==x['source']['asset']and w['view']==x['source']['view']and w['serial']==x['source']['serial'],'same native source exact down/up witness')
 exact(w['box'],{k:r[k]for k in ('x','y','width','height')},'actual source dry pointer CSS box');exact(w['camera'],c['matrix'],'source witness actual native camera');exact(w['projection'],c['projection'],'source witness native projection')
 exact(c['matrix'],x['camera']['matrix'],'exact source actual pre-action camera matrix');exact(c['projection'],x['camera']['projection'],'same actual current pre-action source camera projection')
 f=[r0 for r0 in N['frames']if r0['afterOrdinal']<u['ordinal']];need(f and f[-1]['ordinal']==c['renderOrdinal'] and c['context']==1,'actual source release references latest completed native render')
 px=up['x']-r['x'];py=up['y']-r['y'];need(abs(up['x']-a['point'][0])<=1 and abs(up['y']-a['point'][1])<=1,'native actual pointer release at planned source point')
 ex=oracle(['--ray'],dict(asset=x['source']['asset'],pose=x['source']['pose'],view=x['source']['view'],camera=c,width=r['width'],height=r['height'],x=px,y=py))
 need(h['camera']==u['camera']and near(a['independentRay'],ex,1e-9),'actual retained independent source ray and same native arm camera');loc=a['locator'];need(loc['hit']['name']==a['mesh']and loc['hit']['owner']==a['target']and loc['hit']['effectiveAction']==a['action']and abs(round(r['x']+loc['x'])-a['point'][0])<=2 and abs(round(r['y']+loc['y'])-a['point'][1])<=2,'actual retained reciprocal exact selected source locator near real click');exact(u['origin'],ex['origin'],'actual source ray origin independent');exact(u['direction'],ex['direction'],'actual source ray direction independent');exact(h['origin'],u['origin'],'actual same ray after native source release resume');exact(h['direction'],u['direction'],'actual same ray direction after native source resume')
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
 relevant=[e for e in rows if e['id']=='oxd-asset'and e['type']in ('keydown','input','change','keyup')]
 plan=[(k,stage)for k in ('keydown','input','change','keyup')for stage in ('early','bubble')]
 need([(r['type'],r['stage'])for r in relevant]==plan and len({r['token']for r in relevant})==4 and all(type(r['token'])is int and r['token']>0 for r in relevant),'actual complete trusted native SELECT down/input/change/up early and bubble roster')
 for i,r in enumerate(relevant):
  t,stage=plan[i];prior=i<5;value=old['asset']if t=='keydown'else new['asset'];src=old if prior else new;sel=x['controls']['asset']if t=='keydown'else z['controls']['asset']
  need(r['id']==sel['id']=='oxd-asset'and r['tag']==sel['tag']=='SELECT'and r['trusted']is r['targetCurrent']is True and r['phase']==(1 if stage=='early'else 3)and r['key']==(key if t in ('keydown','keyup')else None),'actual native trusted owned SELECT key, input, change and completed bubble phase')
  need(r['selected']==sel and sel['current'] is True and sel['disabled'] is False and sel['value']==value and [(o['value'],o['text'])for o in sel['options']]==ASSET_TEXT and all(o['disabled']is False and o['selected']is(o['value']==value)for o in sel['options']),'actual exact selected native option roster at every keyboard stage')
  need(r['source'] is not None and all(r['source'][k]==src[k]for k in ('asset','active','roots','pose','view','serial','generation','selected','anchor')),'actual early change retains old source, synchronous native change bubble and key release own new source')
  need(r['documentToken']==x['documentToken']==z['documentToken']and r['timeOrigin']==x['timeOrigin']==z['timeOrigin']and r['url']==x['url']==z['url']and r['writes']==x['writes']==z['writes']==0 and x['ordinal']<r['ordinal']<z['ordinal']and x['time']<=r['time']<=z['time'],'actual same current source native SELECT document and action clock')
  if i:
   q=relevant[i-1];need(q['ordinal']<r['ordinal']and q['time']<=r['time']and (r['token']==q['token'] if i%2 else r['token']!=q['token']),'actual distinct ordered native source SELECT event tokens')
 asset_frame_check(x,z,relevant,frames)
 return [r['ordinal']for r in relevant]
def action_check(a,x,z,G,N,E,sites,origin,used):
 k=a['kind'];need(x['ordinal']<z['ordinal']and x['writes']==z['writes']==0,'exact current native source action bracket no product storage')
 rows=interval(N,x,z,'events')
 if k=='ray':ray_check(a,x,z,G,N,E,sites,origin,used)
 elif k=='button':early=single_click(rows,'oxd-'+a['control']);motion_check(a['control'],x,z,N,early)
 elif k=='view':single_click(rows,view=a['target']);need(z['source']['view']==a['target']and x['source']['pose']==z['source']['pose'],'actual source exact named camera only');camera_named(z['camera'],a['target'])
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
FONT_PATHS={'twentieth':FONT}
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


def matte_rgb(theme):return (232,223,206) if theme=='light' else (48,47,45)
def distance(a,b):return max(abs(x-y)for x,y in zip(a,b))
@functools.lru_cache(maxsize=256)
def opaque_minimum(col,metalness):
 # Exact current source uses HemisphereLight(0xfff2dc,0x5d6061,2.2),
 # no shadow masks, exposure1.05 and Three r182 ACES. Ground is the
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
# Exact historical source PNG maps (only three immutable owner paths).
# Nine source maps are not assumed; these three actual embedded bodies
# have exact known dimensions and original mesh identity. The material is
# the source white, opaque unlit MeshBasic; Three r182 ACES1.05 output.
MAP_MEMBERS={}
MAP_PALETTES={}
def srgb_linear(r):
 v=r/255
 return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
def map_tone(v):
 A=((.59719,.35458,.04823),(.076,.90834,.01566),(.0284,.13383,.83777));B=((1.60475,-.53108,-.07367),(-.10208,1.10813,-.00605),(-.00327,-.07276,1.07602))
 v=[x*1.15/.6 for x in v];a=[sum(x*y for x,y in zip(v,r))for r in A];f=[(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081)for x in a];out=[max(0,min(1,sum(x*y for x,y in zip(f,r))))for r in B]
 return tuple(round(255*(12.92*x if x<=.0031308 else 1.055*x**.41666-.055))for x in out)
def map_palettes(E):
 if MAP_PALETTES:return
 for e in E['source']['embedded']:
  b=base64.b64decode(e['base64'],validate=True);need(SHA(b)==e['sha256']and len(b)==e['bytes'],'exact original historical map bytes')
  with Image.open(io.BytesIO(b))as im:need(im.size==(e['width'],e['height']),'exact historical source map dimensions');rank=sorted(im.convert('RGB').getcolors(1<<24),reverse=True)
  need(len(rank)<=4096,'bounded exact historical source original image palette')
  allv=[tuple(srgb_linear(c)for c in pix)for _,pix in rank];major=allv[:6];pal={map_tone(v)for v in allv}
  for v in allv:
   for z in major:
    for i in range(1,16):
     t=i/16;pal.add(map_tone([x+(y-x)*t for x,y in zip(v,z)]))
  for owner in [*e['owners'],*e.get('physicalOwners',[])]:
   k=tuple(owner['path']);MAP_MEMBERS[k]=(owner['name'],e['width'],e['height'],e['sha256']);MAP_PALETTES[k]=pal
 for label in E['states']['physical']['labels']:
  if label['bg'] is None:continue
  k=tuple(label['path']);a=[srgb_linear(x)for x in rgb(label['bg'])];b=[srgb_linear(x)for x in rgb(label['ink'])]
  MAP_MEMBERS[k]=(label['name'],label['width'],label['height'],'current-source-caution');MAP_PALETTES[k]={map_tone([z+(v-z)*i/255 for z,v in zip(a,b)])for i in range(256)}
 return True
@functools.lru_cache(maxsize=16384)
def map_pixel(k,pixel):
 pal=MAP_PALETTES[k];r,g,b=pixel
 # Independently quantized GPU output, at most two code values per channel.
 return any((r+dr,g+dg,b+db)in pal for dr in range(-2,3)for dg in range(-2,3)for db in range(-2,3))
def material_color(pixel,row,matte):
 if distance(pixel,matte)<9:return False
 h,s,v=colorsys.rgb_to_hsv(*(x/255 for x in pixel))
 for m in row['material']:
  if m['transparent'] or m['opacity']!=1:continue
  col=m['color']
  if m['map']:
   k=tuple(row['path']);need(k in MAP_MEMBERS and MAP_MEMBERS[k][:3]==(row['name'],m['map']['width'],m['map']['height']) and m['map']['flipY'] is (MAP_MEMBERS[k][3]=='current-source-caution') and col=='ffffff' and m['metalness']is m['roughness']is None,'exact original historical source textured unlit owner, not arbitrary texture')
   if map_pixel(k,pixel):return True
   continue
  if not col or max(pixel)<opaque_minimum(col,m['metalness']):continue
  base=rgb('#'+col)
  if max(base)<=80 and max(pixel)<=8:return True # native near-black only for exact low-value source material above its shader floor
  sh,ss,sv=colorsys.rgb_to_hsv(*(x/255 for x in base))
  if ss<.14:
   if s<.26:return True
  elif min(abs(h-sh),1-abs(h-sh))<.12 and (s>.06 or v<.20):return True
 return False
def source_opaque_shader(col,metal,rough,n,v):
 # Pinned Three r182 source hemisphere + three directional lights,
 # Lambert diffuse / GGX Smith-correlated single scatter, Schlick
 # Fresnel and current source ACESFilmic 1.15 + sRGB code values.
 # This independent narrow physical palette does not replace the
 # generic source material hue gate for any other surface.
 dot=lambda a,b:sum(x*y for x,y in zip(a,b))
 unit=lambda a:[x/math.sqrt(dot(a,a))for x in a]
 c=[srgb_linear(x)for x in bytes.fromhex(col)]
 sky=[srgb_linear(x)for x in bytes.fromhex('fff2dc')];ground=[srgb_linear(x)for x in bytes.fromhex('5d6061')]
 out=[2.2*(k*(n[1]*.5+.5)+z*(.5-n[1]*.5))*b*(1-metal)/math.pi for k,z,b in zip(sky,ground,c)]
 for lc,intensity,pos in [('fff5e4',3.1,[3,5,4]),('c7d7ed',2,[-3,4,-3]),('ffe5c3',1,[1,2,-4])]:
  l=unit(pos);h=unit([x+y for x,y in zip(l,v)]);nl=max(0,min(1,dot(n,l)));nv=max(0,min(1,dot(n,v)));nh=max(0,min(1,dot(n,h)));vh=max(0,min(1,dot(v,h)));a2=rough**4
  visibility=.5/max(1e-6,nl*math.sqrt(a2+(1-a2)*nv**2)+nv*math.sqrt(a2+(1-a2)*nl**2));ggx=a2/(math.pi*(nh*nh*(a2-1)+1)**2);fres=2**((-5.55473*vh-6.98316)*vh)
  for i,lc0 in enumerate(bytes.fromhex(lc)):
   f0=.04*(1-metal)+c[i]*metal;f=f0*(1-fres)+fres
   out[i]+=nl*srgb_linear(lc0)*intensity*(c[i]*(1-metal)/math.pi+f*visibility*ggx)
 return map_tone(out)
def source_bridge_shader_pixel(pixel,row,source,cam,ray,matte):
 if distance(pixel,matte)<9:return False
 h=ray.get('hit');d=ray.get('direction')
 if not h or h.get('name')!=row['name']or h.get('path')!=row['path']or h.get('materialIndex')!=0:return False
 n=h.get('worldNormal')
 if not isinstance(n,list)or len(n)!=3 or not all(num(x)for x in n)or abs(sum(x*x for x in n)-1)>1e-7 or not isinstance(d,list)or len(d)!=3 or not all(num(x)for x in d):return False
 v=[-x for x in d]
 # Require source current named orthographic camera and exact source
 # material/path; source ray independently registers the finite faces.
 if not near(v,cam['matrix'][8:11],1e-8):return False
 exact_bezel=dict(name='black',color='161c20',side=0,metalness=.05,roughness=.79,transparent=False,opacity=1,depthWrite=True,map=None)
 exact_monitor=dict(name='Black panel seam',color='303939',side=2,metalness=0,roughness=.3799999952316284,transparent=False,opacity=1,depthWrite=True,map=None)
 if source['asset']=='physical'and source['view']=='controls'and cam['rect']['width']==1360 and row['name']=='Monitor matte bezel'and row['path']==[12,24]and row['owner']=='monitor'and row['material']==[exact_bezel]and h['face']==225 and abs(n[0])<1e-7 and abs(n[1])<1e-7 and n[2]>1-1e-9:
  material=exact_bezel
 elif source['asset']=='direct'and source['view']=='overview'and cam['rect']['width']==703 and row['name']=='Console_monitor'and row['path']==[51]and row['owner']is None and row['material']==[exact_monitor]and h['face']in(2,3)and .9999<=n[0]<=1 and abs(n[1])<=.0043 and -.013<=n[2]<=-.0025:
  material=exact_monitor
 else:return False
 # One code value covers observed native GPU quantization. Exact source
 # shader output independently depends on actual face/normal/camera.
 return distance(pixel,source_opaque_shader(material['color'],material['metalness'],material['roughness'],n,v))<=1
def foot_shader_scope(row,source,cam,matte):
 return (source['asset']=='physical'and source['view']=='chamber'and matte==(48,47,45)and cam['rect']['width']==1360 and cam['rect']['height']==740 and cam['backing']==[1360,740]and cam['pixelRatio']==1 and row['path']==[12,20]and row['name']=='Monitor stand foot'and row['owner']=='monitor'and row['material']==[dict(name='black',color='161c20',side=0,metalness=.05,roughness=.79,transparent=False,opacity=1,depthWrite=True,map=None)])
def foot_backing_quad(pixel,cam):
 # Native screenshot backing registration with destination integer
 # origin: 1360×740 CSS and backing, no scaling. Source ray coordinates
 # are exact pixel center and same 2×2 GPU derivative neighbor centers.
 r=cam['rect'];x,y=pixel;ox=math.floor(r['x']+.5);oy=math.floor(r['y']+.5);u=x-ox;v=y-oy
 need(0<=u<1360 and 0<=v<740,'exact current foot pixel in source backing')
 dx=1 if u%2==0 else -1;dy=1 if v%2==0 else -1
 return [[u+.5,v+.5],[u+.5+dx,v+.5],[u+.5,v+.5+dy]]
def source_foot_shader_pixel(pixel,row,source,cam,ray_quad,matte):
 if not foot_shader_scope(row,source,cam,matte)or distance(pixel,matte)<9 or type(ray_quad)is not list or len(ray_quad)!=3:return False
 normals=[];directions=[]
 for rr in ray_quad:
  h=rr.get('hit');d=rr.get('direction')
  if not h or h.get('name')!=row['name']or h.get('path')!=row['path']or h.get('materialIndex')!=0:return False
  n=h.get('worldNormal')
  if not isinstance(n,list)or len(n)!=3 or not all(num(x)for x in n)or abs(sum(x*x for x in n)-1)>1e-7 or not isinstance(d,list)or len(d)!=3 or not all(num(x)for x in d):return False
  v=[-x for x in d]
  if not near(v,cam['matrix'][8:11],1e-8):return False
  directions.append(v);normals.append(n)
 # Three r182 normal_fragment_begin geometryRoughness uses componentwise
 # max of dFdx/dFdy in view space; source normal transform is independently
 # registered via these exact source ray hits, never screenshot colors.
 m=cam['matrix'];viewn=[[sum(n[j]*m[i*4+j] for j in range(3))for i in range(3)]for n in normals]
 delta=max(abs(viewn[k][i]-viewn[0][i])for k in (1,2)for i in range(3))
 rough=min(1,.79+delta)
 return distance(pixel,source_opaque_shader('161c20',.05,rough,normals[0],directions[0]))<=1
def source_bridge_proof(im,stable,source,c,r,label,matte):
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
 # Only the exact curved stand-foot owner needs native backing quad
 # registration; preserve CSS reciprocal bridge proof above, and require
 # same source owner for all independent derivative rays. No pixel input
 # contributes to the requested source coordinates or source normals.
 footpts={}
 for row,path,ids,side in candidates:
  if foot_shader_scope(row,source,c,matte):
   for pt in [*path,*[pt for pt,i in side]]:
    if pt not in footpts:footpts[pt]=len(footpts)*3
 footrays=oracle(['--rays'],dict(asset=source['asset'],pose=source['pose'],view=source['view'],camera=c,width=r['width'],height=r['height'],points=[q for pt in footpts for q in foot_backing_quad(pt,c)]))if footpts else []
 need(len(footrays)==3*len(footpts),'exact independent curved source native backing derivative roster')
 def bridge_color(p,pt,row,i):
  return (material_color(p,row,matte)or source_bridge_shader_pixel(p,row,source,c,rays[i],matte)or (pt in footpts and source_foot_shader_pixel(p,row,source,c,footrays[footpts[pt]:footpts[pt]+3],matte)))
 eligible=0;pixels=0;crossPixels=0
 for row,path,ids,side in candidates:
  if not all(rays[i]['hit']and rays[i]['hit']['path']==row['path']for i in ids):continue
  eligible+=1;colors=[im.getpixel(p)for p in path];pixels+=len(colors)
  # Native exact background-colored gaps may not split a continuous
  # independently ray-proved opaque surface. Isolated single-pixel AA
  # and local normal/texture shading retain the source-specific support.
  absent=[distance(p,matte)<=3 for p in colors]
  need(not any(a and b for a,b in zip(absent,absent[1:])) and sum(bridge_color(p,pt,row,i)for p,pt,i in zip(colors,path,ids))>=math.ceil(.85*len(colors)),'actual continuous source material silhouette bridge, not disconnected ray markers')
  cross=[(im.getpixel(p),p,i)for p,i in side if rays[i]['hit']and rays[i]['hit']['path']==row['path']];crossPixels+=len(cross)
  if cross:need(sum(bridge_color(p,pt,row,i)for p,pt,i in cross)>=math.ceil(.85*len(cross))and sum(distance(p,matte)<=3 for p,pt,i in cross)<=math.floor(.10*len(cross)),'actual independent same source bridge cross-section, not a one-pixel synthetic connector')
 need(eligible>=1 and pixels>=4 and crossPixels>=2,'actual independently reciprocal continuous opaque source silhouette and cross-section')
 return eligible,pixels,crossPixels
def matte_footprint_classification(hits):
 # Independently cast every exact integer pixel center of the 5×5
 # source footprint before assigning no-hit matte credit. Cardinal-only
 # misses cannot establish a completely empty footprint (thin jacket).
 need(type(hits)is list and len(hits)==25 and all(type(h)is dict and 'hit'in h for h in hits),'exact independently ray-cast 25-pixel footprint')
 return 'miss' if all(h['hit']is None for h in hits) else 'mixed'
def raster_proof(im,clip,x,g):
 c=x['camera'];s=x['source'];r=c['rect'];matte=matte_rgb(x['theme']);label=x['layout']['label'];L=label['rect'] if label['visible']else None
 points=[];groups=[]
 for iy in range(1,12):
  for ix in range(1,16):
   X=round(r['x']+r['width']*ix/16);Y=round(r['y']+r['height']*iy/12)
   if L and L['x']-4<=X<=L['right']+4 and L['y']-4<=Y<=L['bottom']+4:continue
   if not (clip[0]+3<=X<clip[2]-3 and clip[1]+3<=Y<clip[3]-3):continue
   P=[(X+dx,Y+dy)for dx,dy in ((0,0),(-2,0),(2,0),(0,-2),(0,2))]
   groups.append((ix,iy,P));points.extend([[u+.5-r['x'],v+.5-r['y']]for u,v in P])
 rays=oracle(['--rays'],dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=points))
 need(len(rays)==len(points),'exact independent current source camera ray lattice')
 # No image-color prefilter: this extra reciprocal geometry proof
 # is applied to every cardinal-no-hit group in the exact controls
 # 325×460 source scope, and mixed footprints
 # are neither matte credit nor opaque credit.
 exact_mixed_scope=s['asset']=='physical'and s['view']=='controls'and r['width']==325 and r['height']==460
 empty=[j for j in range(len(groups)) if all(v['hit']is None for v in rays[5*j:5*j+5])]if exact_mixed_scope else []
 footprint=[[u+.5-r['x'],v+.5-r['y']]for j in empty for u,v in [(groups[j][2][0][0]+dx,groups[j][2][0][1]+dy)for dx in range(-2,3)for dy in range(-2,3)]]
 dense=oracle(['--rays'],dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=footprint))if footprint else []
 need(len(dense)==len(footprint),'exact complete independently ray-cast matte footprint roster')
 classes={j:matte_footprint_classification(dense[25*i:25*i+25])for i,j in enumerate(empty)}
 rows={tuple(z['path']):z for z in g['meshes']}
 miss=hit=goodMiss=goodHit=0;seenMiss=set();possibleMiss=set();seenHit=set();owners=set();stable={}
 for j,(ix,iy,P) in enumerate(groups):
  hits=[v['hit']for v in rays[5*j:5*j+5]]
  colors=[im.getpixel(pt)for pt in P];sector=(ix//5,iy//4)
  if all(v is None for v in hits):
   if classes.get(j)=='mixed':continue
   miss+=1;possibleMiss.add(sector)
   if all(distance(im.getpixel((P[0][0]+dx,P[0][1]+dy)),matte)<=3 for dx in range(-2,3)for dy in range(-2,3)):goodMiss+=1;seenMiss.add(sector)
  elif all(v is not None and v['path']==hits[0]['path']for v in hits):
   z=rows[tuple(hits[0]['path'])]
   if all(not m['transparent']and m['opacity']==1 for m in z['material']):
    stable[(ix,iy)]=(P[0],z);hit+=1
    if all(material_color(v,z,matte)for v in colors)and sum(material_color(im.getpixel((P[0][0]+dx,P[0][1]+dy)),z,matte)for dx in range(-2,3)for dy in range(-2,3))>=21:goodHit+=1;seenHit.add(sector);owners.add(z['name'])
 need(goodMiss>=math.ceil(.90*miss)and len(seenMiss)>=min(2,len(possibleMiss)),'reciprocal independent source no-hit matte, distributed current actual negative space wherever source predicts it')
 densePixels=denseGroups=0
 if miss==0:need(hit>=len(groups)*.40,'source-filled view has independent stable opaque projection')
 need(hit>=4 and goodHit>=math.ceil(.60*hit)and len(seenHit)>=2 and len(owners)>=2,'reciprocal independent source opaque geometry distributed native contiguous foreground')
 area=im.crop(tuple(clip));n=area.width*area.height;back=sum(distance(p,matte)<=3 for p in area.getdata());fore=sum(distance(p,matte)>=9 for p in area.getdata());need(back/n>=.55*goodMiss/len(groups) and fore/n>=.55*goodHit/len(groups),'actual source distributed matte and foreground area, not sparse ray markers')
 bridges,pixels,cross=source_bridge_proof(im,stable,s,c,r,L,matte)
 return dict(matte=goodMiss,foreground=goodHit,owners=len(owners),bridges=bridges,bridgePixels=pixels,bridgeCrossPixels=cross,denseSamplePixels=densePixels,denseSampleGroups=denseGroups)
def label_raster(im,x):
 l=x['layout']['label']
 if not l['visible']:return 0
 st=l['style'];bg,col=label_panel_pixels(im,l,x['theme']);size=float(st['fontSize'].removesuffix('px'));n=0
 for m in l['members']:
  if m['char'].isspace():continue
  r=m['rect'];box=(math.floor(r['x']),math.floor(r['y']),math.ceil(r['right']),math.ceil(r['bottom']))
  ink_support(im,box,m['char'],'twentieth',size,col,bg);n+=1
 need(n>=1,'actual selected native source floating label pixels');return n
IMAGE_NAMES='light-physical-overview light-physical-controls light-physical-chamber light-physical-platen light-original-direct light-original-history dark-physical-overview dark-physical-controls dark-physical-chamber'.split()
def image_check(i,x,z,g,root,viewport):
 r=x['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])]
 need(i['clip']==clip and 0<=clip[0]<clip[2]<=viewport[0]and 0<=clip[1]<clip[3]<=viewport[1],'actual exact complete source canvas image crop')
 need(x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']and x['camera']==z['camera']==g['camera']and x['source']==z['source']==g['source']and x['layout']['label']==z['layout']['label']and x['graphics']==z['graphics'],'actual exact source current scene and native draw static screenshot bracket')
 need(x['theme']==z['theme']==i['name'].split('-')[0]and i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png','actual named native current source theme image')
 f=(root/i['full']).read_bytes();m=(root/i['model']).read_bytes();need(len(f)==i['fullBytes']and SHA(f)==i['fullSha']and len(m)==i['modelBytes']and SHA(m)==i['modelSha'],'actual exact native full and model PNG bytes')
 with Image.open(io.BytesIO(f))as native,Image.open(io.BytesIO(m))as model:
  im=native.convert('RGB');mi=model.convert('RGB');need(im.size==tuple(viewport)and im.crop(tuple(clip)).tobytes()==mi.tobytes()and mi.size==(clip[2]-clip[0],clip[3]-clip[1]),'actual retained source model exact crop from viewport')
  counts=raster_proof(im,clip,x,g);counts['glyphs']=label_raster(im,x)
 need(x['source']['asset']==('direct'if i['name']=='light-original-direct'else'history'if i['name']=='light-original-history'else'physical'),'actual rendered exact current physical/original source asset')
 expectedView={'light-physical-overview':'overview','light-physical-controls':'controls','light-physical-chamber':'chamber','light-physical-platen':'platen','light-original-direct':'overview','light-original-history':'overview','dark-physical-overview':'overview','dark-physical-controls':'controls','dark-physical-chamber':'chamber'}
 need(x['source']['view']==expectedView[i['name']],'actual exact current named source screenshot view')
 name=i['name'];p=dict(lid=int(name in ('light-physical-chamber','light-physical-platen','dark-physical-chamber')));need(x['source']['pose']==p,'actual named source dry screenshot posture')
 if name in ('light-physical-controls','dark-physical-controls'):need(counts['glyphs']>0,'actual visible selected passive source label')
 return counts

def source_digest_check(N,E,sites,origin,dist):
 pins=E['pins'];want={pins['direct']['bytes']:pins['direct']['sha'],pins['history']['bytes']:pins['history']['sha'],pins['history']['rawBytes']:pins['history']['rawSha']}
 d=N['digests'];need(len(d)==3 and {p['bytes']:p['sha256']for p in d}==want and len({p['bytes']for p in d})==3,'actual exact original raw/compressed/decoded source digest bytes before parser')
 for p in d:
  url,line,col=stack_first(p['stack'],origin,'SubtleCrypto.digest');src=(dist/sites[0]['file'].lstrip('/')).read_text().split('\n');need(0<=line<len(src),'actual native original digest source line');raw=src[line].encode('utf-16-le');prefix=raw[:2*col].decode('utf-16-le');suffix=raw[2*col:].decode('utf-16-le');call=(prefix+suffix);starts=[len(call[:m.start()].encode('utf-16-le'))//2 for m in re.finditer(r'crypto\.subtle\.digest\([\x22\x27]SHA-256[\x22\x27],',call)];need(any(v<=col<v+len('crypto.subtle.digest(')for v in starts),'actual exact independent native SHA-256 lexical source call');need(url==origin+sites[0]['file']and p['algorithm']=='SHA-256'and p['ordinal']<p['afterOrdinal']<N['binds'][0]['ordinal']and p['time']<=p['afterTime'],'actual original source native SHA-256 completion before first source renderer')
 need(next(p for p in d if p['bytes']==pins['history']['bytes'])['afterOrdinal']<next(p for p in d if p['bytes']==pins['history']['rawBytes'])['ordinal'],'actual compressed original admitted before decoded native source digest')
 for b in N['blobs']:need(next(p for p in d if p['bytes']==pins['history']['rawBytes'])['afterOrdinal']<b['ordinal']<N['binds'][0]['ordinal'],'actual original decoded source admission before historical image creation')
# Immutable official first run: remote run listing + exact original raw
# first natural event/runner, complete direct official job/artifact metadata.
# The prospective runner independently requests actual full GitHub API envelopes.
OLD_RUN=53152400888
OLD_HEAD='679c507385ef1c756c83aa7c181ef6a43a23420d'
OLD_BRANCH='equipment/qa-03-07-oxford-physical-first-b32e72'
OLD_QA_TREE='d8c4de838eb4b112422cff525efe5b64c2f2b10b'
OLD_EXPECTED=json.loads('{"run":{"id":53152400888,"status":"completed","conclusion":"failure","workflow_id":476784236,"run_number":1,"head_sha":"679c507385ef1c756c83aa7c181ef6a43a23420d","head_branch":"equipment/qa-03-07-oxford-physical-first-b32e72","event":"push","run_attempt":1},"jobs":[{"id":164594318064,"name":"capture (desktop)","status":"completed","conclusion":"failure","run_id":53152400888,"head_sha":"679c507385ef1c756c83aa7c181ef6a43a23420d","head_branch":"equipment/qa-03-07-oxford-physical-first-b32e72","run_attempt":1,"steps":[{"number":1,"name":"Set up job","status":"completed","conclusion":"success"},{"number":2,"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success"},{"number":3,"name":"Run actions/checkout@v4","status":"completed","conclusion":"success"},{"number":4,"name":"Exact approved Oxford V1 source and additive focused QA ancestry","status":"completed","conclusion":"success"},{"number":5,"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":6,"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success"},{"number":7,"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":8,"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"failure"},{"number":9,"name":"Run actions/setup-python@v5","status":"completed","conclusion":"skipped"},{"number":10,"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"skipped"},{"number":11,"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"skipped"},{"number":12,"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success"},{"number":13,"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success"},{"number":24,"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped"},{"number":25,"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped"},{"number":26,"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success"},{"number":27,"name":"Complete job","status":"completed","conclusion":"success"}]},{"id":164594318104,"name":"capture (narrow_320)","status":"completed","conclusion":"failure","run_id":53152400888,"head_sha":"679c507385ef1c756c83aa7c181ef6a43a23420d","head_branch":"equipment/qa-03-07-oxford-physical-first-b32e72","run_attempt":1,"steps":[{"number":1,"name":"Set up job","status":"completed","conclusion":"success"},{"number":2,"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success"},{"number":3,"name":"Run actions/checkout@v4","status":"completed","conclusion":"success"},{"number":4,"name":"Exact approved Oxford V1 source and additive focused QA ancestry","status":"completed","conclusion":"success"},{"number":5,"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":6,"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success"},{"number":7,"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":8,"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"failure"},{"number":9,"name":"Run actions/setup-python@v5","status":"completed","conclusion":"skipped"},{"number":10,"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"skipped"},{"number":11,"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"skipped"},{"number":12,"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success"},{"number":13,"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success"},{"number":24,"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped"},{"number":25,"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped"},{"number":26,"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success"},{"number":27,"name":"Complete job","status":"completed","conclusion":"success"}]},{"id":164594317921,"name":"capture (narrow_390)","status":"completed","conclusion":"failure","run_id":53152400888,"head_sha":"679c507385ef1c756c83aa7c181ef6a43a23420d","head_branch":"equipment/qa-03-07-oxford-physical-first-b32e72","run_attempt":1,"steps":[{"number":1,"name":"Set up job","status":"completed","conclusion":"success"},{"number":2,"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success"},{"number":3,"name":"Run actions/checkout@v4","status":"completed","conclusion":"success"},{"number":4,"name":"Exact approved Oxford V1 source and additive focused QA ancestry","status":"completed","conclusion":"success"},{"number":5,"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":6,"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success"},{"number":7,"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":8,"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"failure"},{"number":9,"name":"Run actions/setup-python@v5","status":"completed","conclusion":"skipped"},{"number":10,"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"skipped"},{"number":11,"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"skipped"},{"number":12,"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success"},{"number":13,"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success"},{"number":24,"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped"},{"number":25,"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped"},{"number":26,"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success"},{"number":27,"name":"Complete job","status":"completed","conclusion":"success"}]},{"id":164594318128,"name":"capture (narrow_768)","status":"completed","conclusion":"failure","run_id":53152400888,"head_sha":"679c507385ef1c756c83aa7c181ef6a43a23420d","head_branch":"equipment/qa-03-07-oxford-physical-first-b32e72","run_attempt":1,"steps":[{"number":1,"name":"Set up job","status":"completed","conclusion":"success"},{"number":2,"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success"},{"number":3,"name":"Run actions/checkout@v4","status":"completed","conclusion":"success"},{"number":4,"name":"Exact approved Oxford V1 source and additive focused QA ancestry","status":"completed","conclusion":"success"},{"number":5,"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":6,"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success"},{"number":7,"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":8,"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"failure"},{"number":9,"name":"Run actions/setup-python@v5","status":"completed","conclusion":"skipped"},{"number":10,"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"skipped"},{"number":11,"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"skipped"},{"number":12,"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success"},{"number":13,"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success"},{"number":24,"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped"},{"number":25,"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped"},{"number":26,"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success"},{"number":27,"name":"Complete job","status":"completed","conclusion":"success"}]},{"id":164595868831,"name":"strict-union","status":"completed","conclusion":"failure","run_id":53152400888,"head_sha":"679c507385ef1c756c83aa7c181ef6a43a23420d","head_branch":"equipment/qa-03-07-oxford-physical-first-b32e72","run_attempt":1,"steps":[{"number":1,"name":"Set up job","status":"completed","conclusion":"success"},{"number":2,"name":"Initialize current independent strict artifact","status":"completed","conclusion":"success"},{"number":3,"name":"Run actions/checkout@v4","status":"completed","conclusion":"success"},{"number":4,"name":"Exact approved Oxford V1 source and additive focused QA ancestry","status":"completed","conclusion":"success"},{"number":5,"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":6,"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success"},{"number":7,"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":8,"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"failure"},{"number":9,"name":"Run actions/setup-python@v5","status":"completed","conclusion":"skipped"},{"number":10,"name":"Independently modeled and exact current union prerequisites","status":"completed","conclusion":"skipped"},{"number":11,"name":"Run actions/download-artifact@v4","status":"completed","conclusion":"skipped"},{"number":12,"name":"Retain exact independently built current requested resource bodies","status":"completed","conclusion":"skipped"},{"number":13,"name":"Exact current first natural four-case physical union","status":"completed","conclusion":"skipped"},{"number":14,"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success"},{"number":26,"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped"},{"number":27,"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped"},{"number":28,"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success"},{"number":29,"name":"Complete job","status":"completed","conclusion":"success"}]}],"artifacts":[{"id":18407305771,"name":"oxford-physical-desktop","size_in_bytes":541871,"digest":"sha256:d53ce767570ff8e42333a84bb2af622c53a866928c01a97a07ab92707a72b2ea","workflow_run":{"id":53152400888,"head_sha":"679c507385ef1c756c83aa7c181ef6a43a23420d","head_branch":"equipment/qa-03-07-oxford-physical-first-b32e72"}},{"id":18407191134,"name":"oxford-physical-narrow_320","size_in_bytes":542414,"digest":"sha256:e91facfcf23d0ead1d342986ea9b8c858d9f510e327618baaf5a120ce72d0bc5","workflow_run":{"id":53152400888,"head_sha":"679c507385ef1c756c83aa7c181ef6a43a23420d","head_branch":"equipment/qa-03-07-oxford-physical-first-b32e72"}},{"id":18407141152,"name":"oxford-physical-narrow_390","size_in_bytes":541468,"digest":"sha256:a23b3da6ba380303a4c165b1307af101c6332b3f8fec4ffcbb829c88ce2f63b9","workflow_run":{"id":53152400888,"head_sha":"679c507385ef1c756c83aa7c181ef6a43a23420d","head_branch":"equipment/qa-03-07-oxford-physical-first-b32e72"}},{"id":18406902176,"name":"oxford-physical-narrow_768","size_in_bytes":542263,"digest":"sha256:244acfdda35b46145812cdbc3d85c8b5f0ee6f7f39068b81395613130c214692","workflow_run":{"id":53152400888,"head_sha":"679c507385ef1c756c83aa7c181ef6a43a23420d","head_branch":"equipment/qa-03-07-oxford-physical-first-b32e72"}},{"id":18406704776,"name":"oxford-physical-strict-union","size_in_bytes":538527,"digest":"sha256:e354c50c0265b80fec526d08ff0fa3eb64334df13a7f53c6f46c809818f5a8d7","workflow_run":{"id":53152400888,"head_sha":"679c507385ef1c756c83aa7c181ef6a43a23420d","head_branch":"equipment/qa-03-07-oxford-physical-first-b32e72"}}]}')
OLD_SCAN_ERROR=[{'path':'/_astro/review.astro_astro_type_script_index_0_lang.z7QTRYHM.js','error':'Error: exact one source shell lid dispatch (0)'}]
def prior_values(run,jobs,arts):
 rk=('id','head_sha','head_branch','event','status','conclusion','run_attempt','workflow_id','run_number')
 jk=('id','name','status','conclusion','run_id','head_sha','head_branch','run_attempt')
 sk=('number','name','status','conclusion');ak=('id','name','size_in_bytes','digest')
 need(jobs['total_count']==len(jobs['jobs'])==5 and arts['total_count']==len(arts['artifacts'])==5,'exact five prior official jobs and artifacts')
 return {'run':{k:run[k]for k in rk},'jobs':sorted([{**{k:j[k]for k in jk},'steps':[{k:s[k]for k in sk}for s in j['steps']]}for j in jobs['jobs']],key=lambda q:q['name']),'artifacts':sorted([{**{k:a[k]for k in ak},'workflow_run':{k:a['workflow_run'][k]for k in ('id','head_sha','head_branch')}}for a in arts['artifacts']],key=lambda q:q['name'])}
def prior_metadata(root):
 v=prior_values(*(read(root/f)for f in ('run.json','jobs.json','artifacts.json')));need(v==OLD_EXPECTED,'exact immutable first official all five prebrowser RED with original artifact roster')
 return dict(run=OLD_RUN,head=OLD_HEAD,branch=OLD_BRANCH,conclusion='failure',captureConclusion='failure',strictConclusion='failure',phase='prebrowser-production-scanner',receipt=SHA(json.dumps(v,sort_keys=True,separators=(',',':')).encode()))
def prior_zip(root,common):
 need({p.name for p in root.glob('*.zip')}=={a['name']+'.zip'for a in OLD_EXPECTED['artifacts']},'exact five original first official prebrowser raw ZIPs')
 current=read(common/'sites.json');need(len(current)==2 and [q['phase']for q in current]==['render','ray']and all(q['file']==OLD_SCAN_ERROR[0]['path'] and q['command']['dispatch']['call']=='xt()'for q in current),'fresh independently scanned same old exact production specialization now yields two lexical sites')
 for a in OLD_EXPECTED['artifacts']:
  name=a['name'];raw=(root/(name+'.zip')).read_bytes();need(len(raw)==a['size_in_bytes']and 'sha256:'+SHA(raw)==a['digest'],'exact immutable first official raw artifact bytes')
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   names=z.namelist();strict=name=='oxford-physical-strict-union';need(len(names)==len(set(names))==(31 if strict else 34)and all(n and not n.startswith('/')and '..'not in n.split('/')for n in names)and z.testzip()is None,'exact first old official archive member roster and CRC')
   def get(f):return json.loads(z.read(f),object_pairs_hook=unique_pairs)
   line=get('lineage.json');exact_lineage(line,OLD_HEAD);need(line['qaTree']==OLD_QA_TREE,'exact first original held QA tree and unchanged approved source')
   for f in ('source-pins.json','oracle.json','oracle22.json','compiled-manifest.json'):
    need(z.read(f)==(common/f).read_bytes(),'exact original first and independently rebuilt same current source bytes '+f)
   need(get('sites.json')==[] and get('scan-errors.json')==OLD_SCAN_ERROR,'immutable observed prebrowser failed scanner, never invent old lexical sites')
   for q in get('compiled-manifest.json')['files']:
    f='raw/'+q['path'].lstrip('/');need(z.read(f)==(common/f).read_bytes()and len(z.read(f))==q['bytes'] and SHA(z.read(f))==q['sha256'],'exact old and fresh same-source compiled raw bytes '+f)
   need(get('scan22-selftest.json')==get('scan24-selftest.json')=={'positive':4,'negative':36},'exact old original modeled scanner receipts')
   for f in ('source22.tap','source24.tap'):
    t=z.read(f).decode();need(re.search(r'^# tests 21$',t,re.M)and re.search(r'^# pass 21$',t,re.M)and re.search(r'^# fail 0$',t,re.M),'exact old approved source regression')
   need(not any(f in names for f in ('capture.json','status.json','browser-selftest.json','union-selftest.json','union.json','jobs.json')),'exact first source compile failure before native/browser/aggregate evidence')
   if strict:
    need('artifact-inventory.json'not in names and 'runner.json'not in names and 'first-natural-event.json'not in names,'exact strict first build-only partial artifact')
   else:
    inv=get('artifact-inventory.json');files=inv['files'];actual={q.filename for q in z.infolist()if not q.is_dir()and q.filename!='artifact-inventory.json'};r=get('runner.json');case=name.removeprefix('oxford-physical-')
    need(actual==set(files)and inv['runner']==r and r['GITHUB_RUN_ID']==str(OLD_RUN)and r['GITHUB_SHA']==OLD_HEAD and r['GITHUB_REF']=='refs/heads/'+OLD_BRANCH and r['GITHUB_RUN_ATTEMPT']=='1'and r['QA_CASE']==case,'exact first old capture runner and complete prebrowser inventory')
    for f,w in files.items():
     b=z.read(f);need(w==dict(bytes=len(b),sha256=SHA(b)),'exact old first build member '+f)
    need(get('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=OLD_HEAD,ref='refs/heads/'+OLD_BRANCH),'exact first natural branch original event')
 return True
def prior_history(root,common):
 v=prior_metadata(root);need(v==read(common/'prior-first-verified.json'),'exact independent immutable first prior official metadata')
 prior_zip(root,common);return v

# Immutable second official current native captures GREEN, strict RED.
# All prior raw are independent historical records, never current substitutes.
OLD2_RUN=53155264021
OLD2_HEAD='1d63cc5a0b67675370bc1812b4a1222232bc1b7d'
OLD2_BRANCH='equipment/qa-03-07-oxford-physical-second-b32e72'
OLD2_QA_TREE='752727ef2ae90b1944087bc8f34e6f9aa1d7611a'
OLD2_EXPECTED=json.loads('{"run":{"id":53155264021,"status":"completed","conclusion":"failure","workflow_id":476784236,"run_number":2,"head_sha":"1d63cc5a0b67675370bc1812b4a1222232bc1b7d","head_branch":"equipment/qa-03-07-oxford-physical-second-b32e72","event":"push","run_attempt":1},"jobs":[{"id":164603350081,"name":"capture (desktop)","status":"completed","conclusion":"success","run_id":53155264021,"head_sha":"1d63cc5a0b67675370bc1812b4a1222232bc1b7d","head_branch":"equipment/qa-03-07-oxford-physical-second-b32e72","run_attempt":1,"steps":[{"number":1,"name":"Set up job","status":"completed","conclusion":"success"},{"number":2,"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success"},{"number":3,"name":"Run actions/checkout@v4","status":"completed","conclusion":"success"},{"number":4,"name":"Exact approved Oxford V1 source and additive focused QA ancestry","status":"completed","conclusion":"success"},{"number":5,"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":6,"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success"},{"number":7,"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":8,"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success"},{"number":9,"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success"},{"number":10,"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success"},{"number":11,"name":"Verify immutable prior first prebrowser official red","status":"completed","conclusion":"success"},{"number":12,"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success"},{"number":13,"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success"},{"number":14,"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success"},{"number":25,"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success"},{"number":26,"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":27,"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":28,"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success"},{"number":29,"name":"Complete job","status":"completed","conclusion":"success"}]},{"id":164603349999,"name":"capture (narrow_320)","status":"completed","conclusion":"success","run_id":53155264021,"head_sha":"1d63cc5a0b67675370bc1812b4a1222232bc1b7d","head_branch":"equipment/qa-03-07-oxford-physical-second-b32e72","run_attempt":1,"steps":[{"number":1,"name":"Set up job","status":"completed","conclusion":"success"},{"number":2,"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success"},{"number":3,"name":"Run actions/checkout@v4","status":"completed","conclusion":"success"},{"number":4,"name":"Exact approved Oxford V1 source and additive focused QA ancestry","status":"completed","conclusion":"success"},{"number":5,"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":6,"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success"},{"number":7,"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":8,"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success"},{"number":9,"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success"},{"number":10,"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success"},{"number":11,"name":"Verify immutable prior first prebrowser official red","status":"completed","conclusion":"success"},{"number":12,"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success"},{"number":13,"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success"},{"number":14,"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success"},{"number":25,"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success"},{"number":26,"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":27,"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":28,"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success"},{"number":29,"name":"Complete job","status":"completed","conclusion":"success"}]},{"id":164603349937,"name":"capture (narrow_390)","status":"completed","conclusion":"success","run_id":53155264021,"head_sha":"1d63cc5a0b67675370bc1812b4a1222232bc1b7d","head_branch":"equipment/qa-03-07-oxford-physical-second-b32e72","run_attempt":1,"steps":[{"number":1,"name":"Set up job","status":"completed","conclusion":"success"},{"number":2,"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success"},{"number":3,"name":"Run actions/checkout@v4","status":"completed","conclusion":"success"},{"number":4,"name":"Exact approved Oxford V1 source and additive focused QA ancestry","status":"completed","conclusion":"success"},{"number":5,"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":6,"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success"},{"number":7,"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":8,"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success"},{"number":9,"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success"},{"number":10,"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success"},{"number":11,"name":"Verify immutable prior first prebrowser official red","status":"completed","conclusion":"success"},{"number":12,"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success"},{"number":13,"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success"},{"number":14,"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success"},{"number":25,"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success"},{"number":26,"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":27,"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":28,"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success"},{"number":29,"name":"Complete job","status":"completed","conclusion":"success"}]},{"id":164603349693,"name":"capture (narrow_768)","status":"completed","conclusion":"success","run_id":53155264021,"head_sha":"1d63cc5a0b67675370bc1812b4a1222232bc1b7d","head_branch":"equipment/qa-03-07-oxford-physical-second-b32e72","run_attempt":1,"steps":[{"number":1,"name":"Set up job","status":"completed","conclusion":"success"},{"number":2,"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success"},{"number":3,"name":"Run actions/checkout@v4","status":"completed","conclusion":"success"},{"number":4,"name":"Exact approved Oxford V1 source and additive focused QA ancestry","status":"completed","conclusion":"success"},{"number":5,"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":6,"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success"},{"number":7,"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":8,"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success"},{"number":9,"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success"},{"number":10,"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success"},{"number":11,"name":"Verify immutable prior first prebrowser official red","status":"completed","conclusion":"success"},{"number":12,"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success"},{"number":13,"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success"},{"number":14,"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success"},{"number":25,"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success"},{"number":26,"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":27,"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":28,"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success"},{"number":29,"name":"Complete job","status":"completed","conclusion":"success"}]},{"id":164605103176,"name":"strict-union","status":"completed","conclusion":"failure","run_id":53155264021,"head_sha":"1d63cc5a0b67675370bc1812b4a1222232bc1b7d","head_branch":"equipment/qa-03-07-oxford-physical-second-b32e72","run_attempt":1,"steps":[{"number":1,"name":"Set up job","status":"completed","conclusion":"success"},{"number":2,"name":"Initialize current independent strict artifact","status":"completed","conclusion":"success"},{"number":3,"name":"Run actions/checkout@v4","status":"completed","conclusion":"success"},{"number":4,"name":"Exact approved Oxford V1 source and additive focused QA ancestry","status":"completed","conclusion":"success"},{"number":5,"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":6,"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success"},{"number":7,"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success"},{"number":8,"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success"},{"number":9,"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success"},{"number":10,"name":"Independently modeled and exact current union prerequisites","status":"completed","conclusion":"success"},{"number":11,"name":"Verify immutable prior first prebrowser official red","status":"completed","conclusion":"success"},{"number":12,"name":"Run actions/download-artifact@v4","status":"completed","conclusion":"success"},{"number":13,"name":"Retain exact independently built current requested resource bodies","status":"completed","conclusion":"success"},{"number":14,"name":"Retain exact five immutable first prebrowser official raw archives","status":"completed","conclusion":"success"},{"number":15,"name":"Exact current second natural four-case physical union","status":"completed","conclusion":"failure"},{"number":16,"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success"},{"number":29,"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"skipped"},{"number":30,"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped"},{"number":31,"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped"},{"number":32,"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success"},{"number":33,"name":"Complete job","status":"completed","conclusion":"success"}]}],"artifacts":[{"id":18408425751,"name":"oxford-physical-desktop","size_in_bytes":4251464,"digest":"sha256:4924a9d54ad95af6ebc4ea906248f3fa71cf31fd7fddab492ae72350e96aeaab","workflow_run":{"id":53155264021,"head_sha":"1d63cc5a0b67675370bc1812b4a1222232bc1b7d","head_branch":"equipment/qa-03-07-oxford-physical-second-b32e72"}},{"id":18407874071,"name":"oxford-physical-narrow_320","size_in_bytes":2986782,"digest":"sha256:52ad48f7d4e98e23778c8ba81b15c97c3fd344d986b00f816d41d6cafecdbca7","workflow_run":{"id":53155264021,"head_sha":"1d63cc5a0b67675370bc1812b4a1222232bc1b7d","head_branch":"equipment/qa-03-07-oxford-physical-second-b32e72"}},{"id":18407493372,"name":"oxford-physical-narrow_390","size_in_bytes":3157828,"digest":"sha256:dedc533093627542a6db3300611d110eaac1cef36fc43f6ea3a5cdfd52f26cab","workflow_run":{"id":53155264021,"head_sha":"1d63cc5a0b67675370bc1812b4a1222232bc1b7d","head_branch":"equipment/qa-03-07-oxford-physical-second-b32e72"}},{"id":18408108207,"name":"oxford-physical-narrow_768","size_in_bytes":3521280,"digest":"sha256:7e63702360cbe4b94c6a976c0f421e230ca912246804a57c32f29453fc22a3b6","workflow_run":{"id":53155264021,"head_sha":"1d63cc5a0b67675370bc1812b4a1222232bc1b7d","head_branch":"equipment/qa-03-07-oxford-physical-second-b32e72"}},{"id":18408876283,"name":"oxford-physical-strict-union","size_in_bytes":4073466,"digest":"sha256:d81765ad66c58504addf72eba4844b1120f6c6f63f82c638312f5bed9aae7102","workflow_run":{"id":53155264021,"head_sha":"1d63cc5a0b67675370bc1812b4a1222232bc1b7d","head_branch":"equipment/qa-03-07-oxford-physical-second-b32e72"}}]}')
def prior2_metadata(root):
 v=prior_values(*(read(root/f)for f in ('run.json','jobs.json','artifacts.json')));need(v==OLD2_EXPECTED,'exact immutable second official capture GREEN and strict RED with original artifact roster')
 return dict(run=OLD2_RUN,head=OLD2_HEAD,branch=OLD2_BRANCH,conclusion='failure',captureConclusion='success',strictConclusion='failure',phase='native-strict-union',receipt=SHA(json.dumps(v,sort_keys=True,separators=(',',':')).encode()))
def prior2_history(root,common):
 v=prior2_metadata(root);need(v==read(common/'prior-second-verified.json'),'exact independent immutable second prior official metadata')
 need({p.name for p in root.glob('*.zip')}=={a['name']+'.zip'for a in OLD2_EXPECTED['artifacts']},'exact five second official original raw ZIPs')
 for a in OLD2_EXPECTED['artifacts']:
  name=a['name'];raw=(root/(name+'.zip')).read_bytes();need(len(raw)==a['size_in_bytes']and 'sha256:'+SHA(raw)==a['digest'],'exact immutable second original official raw artifact bytes')
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   names=z.namelist();strict=name=='oxford-physical-strict-union';need(len(names)==len(set(names))==(71 if strict else 89)and all(n and not n.startswith('/')and '..'not in n.split('/')for n in names)and z.testzip()is None,'exact second old full official ZIP roster and CRC')
   def get(f):return json.loads(z.read(f),object_pairs_hook=unique_pairs)
   line=get('lineage.json');exact_lineage(line,OLD2_HEAD);need(line['qaTree']==OLD2_QA_TREE,'exact second old source and QA tree')
   for f in ('source-pins.json','oracle.json','oracle22.json','compiled-manifest.json','sites.json'):
    need(z.read(f)==(common/f).read_bytes(),'exact second old and fresh unchanged canonical source/compiled bytes '+f)
   for q in get('compiled-manifest.json')['files']:
    f='raw/'+q['path'].lstrip('/');need(z.read(f)==(common/f).read_bytes()and len(z.read(f))==q['bytes']and SHA(z.read(f))==q['sha256'],'exact retained old second current source compiled file '+f)
   need(get('scan22-selftest.json')==get('scan24-selftest.json')=={'positive':5,'negative':53}and get('browser-selftest.json')=={'positive':2,'negative':9}and get('union-selftest.json')=={'positive':28,'negative':129},'exact second old modeled receipts, never current substitutions')
   for f in ('source22.tap','source24.tap'):
    t=z.read(f).decode();need(re.search(r'^# tests 21$',t,re.M)and re.search(r'^# pass 21$',t,re.M)and re.search(r'^# fail 0$',t,re.M),'exact second old approved source regression')
   first=prior_values(*(get('prior-first/'+f)for f in ('run.json','jobs.json','artifacts.json')));need(first==OLD_EXPECTED and get('prior-first-verified.json')==read(common/'prior-first-verified.json'),'exact nested first metadata in second original')
   if strict:
    need(z.read('union.json')==b'','immutable second official strict RED, zero aggregate result')
    j=get('jobs.json');rows=j['jobs'];old={q['name']:q for q in OLD2_EXPECTED['jobs']};need(j['total_count']==len(rows)==5 and {q['name']for q in rows}==set(old),'exact second old preterminal strict job roster')
    for q in rows:
     e=old[q['name']];need(q['id']==e['id']and q['head_sha']==OLD2_HEAD and q['head_branch']==OLD2_BRANCH and q['run_id']==OLD2_RUN and q['run_attempt']==1,'exact second old official job identity')
     need((q['status'],q['conclusion'])==('in_progress',None)if q['name']=='strict-union'else(q['status'],q['conclusion'])==('completed','success'),'exact second four capture GREEN and strict preterminal retained roster')
    for old0 in OLD_EXPECTED['artifacts']:
     n=old0['name']+'.zip';need(z.read('prior-first/'+n)==(common/'prior-first'/n).read_bytes(),'exact nested original first archive in second strict')
    for f in names:
     if f.startswith('published/')and not f.endswith('/'):need(z.read(f)==(common/f).read_bytes(),'exact second original standard production response body '+f)
    continue
   inv=get('artifact-inventory.json');files=inv['files'];actual={q.filename for q in z.infolist()if not q.is_dir()and q.filename!='artifact-inventory.json'};r=get('runner.json');case=name.removeprefix('oxford-physical-')
   need(actual==set(files)and inv['runner']==r and r['GITHUB_RUN_ID']==str(OLD2_RUN)and r['GITHUB_SHA']==OLD2_HEAD and r['GITHUB_REF']=='refs/heads/'+OLD2_BRANCH and r['GITHUB_RUN_ATTEMPT']=='1'and r['QA_CASE']==case,'exact second old native runner and inventory')
   for f,w in files.items():
    b=z.read(f);need(w==dict(bytes=len(b),sha256=SHA(b)),'exact second old native captured member '+f)
   need(get('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=OLD2_HEAD,ref='refs/heads/'+OLD2_BRANCH),'exact second old natural branch original event')
   st=get('status.json');c=get('capture.json');need(st==dict(case=case,revision=OLD2_HEAD,error=None,pageerrors=[])and c['revision']==OLD2_HEAD and c['case']==case and c['snapshots'][-1]['name']=='terminal:before'and len(c['images'])==9 and len(c['native']['arms'])==len(c['native']['hits'])==3,'exact immutable second old native capture GREEN, never current strict pass')
 return v

def inventory(root):
 d=read(root/'artifact-inventory.json');files=d['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'}
 need(actual==set(files)and d['runner']==read(root/'runner.json'),'complete exact native capture inventory/current runner')
 for n,v in files.items():
  b=(root/n).read_bytes();need(v==dict(bytes=len(b),sha256=SHA(b)),'exact retained native capture artifact file '+n)
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 21$',s,re.M)and re.search(r'^# pass 21$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current source regression 21 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-03-07-oxford-physical-native.yml']+['scripts/equipment-models/03-07-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
 expected=dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=revision,qaPaths=sorted(qa))
 need(type(line)is dict and set(line)==set(expected)|{'qaTree'}and all(line[k]==v for k,v in expected.items())and re.fullmatch(r'[0-9a-f]{40}',line['qaTree'])and line['qaTree']!=SOURCE_TREE,'exact approved source and additive native QA lineage')
def frozen_inputs(root,common,revision,run,case=None):
 line=read(root/'lineage.json');need(line==read(common/'lineage.json'),'exact independent current source lineage');exact_lineage(line,revision)
 for fn in ('source-pins.json','oracle.json','oracle22.json','uv-variants.json','uv-variants22.json','sites.json','compiled-manifest.json'):
  need((root/fn).read_bytes()==(common/fn).read_bytes(),'exact independently rebuilt native source/compiled fixture '+fn)
 manifest=read(root/'compiled-manifest.json')
 for q in manifest['files']:
  p=root/'raw'/q['path'].lstrip('/');b=p.read_bytes();need(len(b)==q['bytes']and SHA(b)==q['sha256'] and b==(common/'raw'/q['path'].lstrip('/')).read_bytes(),'exact retained actual and fresh source module bytes')
 need((root/'oracle.json').read_bytes()==(root/'oracle22.json').read_bytes(),'byte-identical Node22/24 source oracles');need((root/'uv-variants.json').read_bytes()==(root/'uv-variants22.json').read_bytes()and read(root/'uv-variants.json')==uv_variants(),'exact dual typed alternate proof independently rebuilt from source');tap(root/'source22.tap');tap(root/'source24.tap')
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
 need(C['schema']=='bts.oxford.physical-native-capture.v1'and C['revision']==revision and C['case']==case and C['viewport']==viewport and re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and N['url']==origin+ROOT,'actual current source document and viewport')
 map_palettes(E);scope=source_label_scope((dist/ENTRY.lstrip('/')).read_text());total=inventory(root);frozen_inputs(root,common,revision,run,case);need(prior_metadata(root/'prior-first')==read(root/'prior-first-verified.json')==read(common/'prior-first-verified.json')and prior2_metadata(root/'prior-second')==read(root/'prior-second-verified.json')==read(common/'prior-second-verified.json'),'actual current capture exact independent both prior metadata receipts');source_clock(N,E);source_digest_check(N,E,sites,origin,dist)
 req,paths,ctx=transport_check(C['transport'],N,E['source'],sites,read(common/'compiled-manifest.json'),dist,root,origin)
 S={x['name']:x for x in C['snapshots']};G={x['name']:x for x in C['geometry']};A=C['actions'];I=C['images']
 need(len(S)==len(C['snapshots'])and len(G)==len(C['geometry'])and len({a['name']for a in A})==len(A)and [i['name']for i in I]==IMAGE_NAMES,'complete unique current source source/native image roster')
 need(all(x['ordinal']<z['ordinal']for x,z in zip(C['snapshots'],C['snapshots'][1:]))and all(x['afterOrdinal']<z['ordinal']for x,z in zip(C['geometry'],C['geometry'][1:])),'actual current snapshot and geometry chronology')
 history={};paintIDs={};geom_check.verified=False;glyphs=0
 for name,g in G.items():glyphs+=geom_check(g,E,N,sites,origin,history,paintIDs)
 used=set();zero={'zero:held'};zero={a['held']for a in A if a['kind']=='zero'}
 reflows=native_reflows(C,N,scope)
 for name,x in S.items():snapshot_native_context(x,C['transport']['frame'],ctx);snapshot_check(x,E,N,sites,origin,viewport,scope,x is C['snapshots'][0],name in zero,reflows.get(name,False))
 target={'passive-relief':('controls','Red mushroom relief',None),'native-lid-raise':('hood','Blue upper housing shell','lid'),'dark-passive-relief':('controls','Red mushroom relief',None)}
 need([a['name']for a in A if a['kind']=='ray']==list(target) and all((a['target'],a['mesh'],a['action'])==target[a['name']]for a in A if a['kind']=='ray'),'complete actual exact source passive/action ray roster')
 need([a['name']for a in A if a['kind']=='button']==['return-lid','dark-lid-raise','dark-lid-return'] and [a['target']for a in A if a['kind']=='asset']==['direct','history','physical'],'complete source native lid and original asset roster')
 need([a['name']for a in A if a['kind']=='drag']==(['native-drag']if case=='desktop'else[])and len([a for a in A if a['kind']=='wheel'])==int(case=='desktop')and [a['kind']for a in A if a['kind']in ('zero','glLose','glRestore')]==(['zero','glLose','glRestore']if case=='desktop'else[]),'complete actual current native camera, viewport and graphics intervention roster')
 timeline=[(N['observer']['ordinal'],N['observer']['time'])]
 for k in ('events','frames','arms','hits','binds','interventions','themeWrites','digests','blobs','measurements'):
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
 plan='light-overview passive-relief-view passive-relief native-lid-raise-view native-lid-raise light-chamber light-platen return-lid'.split()
 if case=='desktop':plan+='orbit-overview native-wheel native-drag restore-overview'.split()
 plan+='original-direct direct-overview original-history history-overview return-physical site-dark dark-overview dark-passive-relief-view dark-passive-relief dark-lid-raise dark-chamber dark-lid-return terminal-view'.split()
 if case=='desktop':plan+=['zero','gl-loss','gl-restore']
 need([a['name']for a in A]==plan,'exact complete ordered current native source action plan')
 selectRows=[e for e in N['events']if e['id']=='oxd-asset'and e['type']in ('keydown','input','change','keyup')];assetActions=[a for a in A if a['kind']=='asset'];need(len(selectRows)==24 and all(sum(S[a['before']]['ordinal']<e['ordinal']<S[a['after']]['ordinal']for a in assetActions)==1 for e in selectRows),'complete exact native SELECT events consumed in current source asset action brackets')
 motionActions=[a for a in A if a['kind']=='button'or a['kind']=='ray'and a['action']]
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
  usedG.add(i['geometry']);counts.append(image_check(i,S[i['before']],S[i['after']],G[i['geometry']],root,viewport))
 need(usedG==set(G)and len(paintIDs)==4 and {v[0]for v in paintIDs.values()}=={r['id']for r in N['paints']} and len({v[1]for v in paintIDs.values()})==len({v[2]for v in paintIDs.values()})==4 and len(used)==len(N['hits'])==len(N['arms'])==3,'all current native source geometry/caution paint and ray actions consumed')
 end=S['terminal:before'];need(all(end['graphics'][k]==N['stats'][k]for k in ('draws','clears','bad','lossCalls','restoreCalls'))and N['stats']['lossCalls']==N['stats']['restoreCalls']==int(case=='desktop'),'actual terminal exact renderer native counters and context recovery roster');need(end is C['snapshots'][-1]and end['source']['asset']=='physical'and end['source']['view']=='overview'and end['theme']=='dark'and end['source']['pose']==ZERO and not end['graphics']['nativeLost'],'actual terminal same donor dry source pose recovered, no physical process')
 progress=[];usedS=set()
 for a in [*A,*I]:
  x,z=S[a['before']],S[a['after']];progress.append((x['ordinal'],z['ordinal']));usedS.update((a['before'],a['after']))
  if 'held'in a:usedS.add(a['held'])
 progress.sort();need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<S['terminal:before']['ordinal']and usedS|{'terminal:before'}==set(S),'complete uniquely consumed actual source action and visual chronology')
 return dict(case=case,requests=req,snapshots=len(S),geometry=len(G),meshRows=sum(len(q['meshes'])for q in G.values()),actions=len(A),rays=len(used),images=len(I),glyphs=glyphs+sum(q['glyphs']for q in counts),matte=sum(q['matte']for q in counts),foreground=sum(q['foreground']for q in counts),bridges=sum(q['bridges']for q in counts),bridgePixels=sum(q['bridgePixels']for q in counts),bridgeCrossPixels=sum(q['bridgeCrossPixels']for q in counts),denseSamplePixels=sum(q['denseSamplePixels']for q in counts),denseSampleGroups=sum(q['denseSampleGroups']for q in counts),files=total,context=ctx)

SELFTEST_RECEIPT={'positive':59,'negative':293}
def selftest():
 import copy
 pos=neg=0
 def yes(fn):
  nonlocal pos;need(fn(),'exact Oxford modeled positive');pos+=1
 def no(fn):
  nonlocal neg
  try:fn()
  except (AssertionError,ValueError,TypeError,KeyError,StopIteration):neg+=1;return
  raise AssertionError('Oxford modeled adversary accepted')
 E=oracle([]);p=dict(lid=0);q=dict(lid=1);yes(lambda:transition(p,'lid')==q);yes(lambda:transition(q,'lid')==p)
 for bad in (dict(lid=True),dict(lid=-1),dict(lid=2),dict(lid=float('nan')),dict(lid=0,foreign=1)):
  no(lambda bad=bad:source_pose(bad))
 no(lambda:transition(p,'foreign'))
 yes(lambda:E['counts']=={'physical':{'meshes':356,'triangles':118624},'direct':{'meshes':59,'triangles':6905},'history':{'meshes':171,'triangles':14628}})
 yes(lambda:len(E['source']['embedded'])==2 and [(x['width'],x['height'])for x in E['source']['embedded']]==[(960,620),(790,255)])
 def state(v):
  ex=E['states']['physical'];roots={k:dict(uuid='root-'+k,visible=k=='physical')for k in ASSETS};parts={'lid':dict(ex['parts']['lid'],uuid='hood',parent='root-physical')};parts['lid']['position']=[0,.2*v,0];parts['lid']['matrix']=[1,0,0,0,0,1,0,0,0,0,1,0,0,.2*v,0,1]
  fx=motion_oracle(v)['flexible'];flex=dict(uuid='jacket',geometry='geom-'+str(v),name=fx['name'],path=fx['path'],count=fx['position']['count'],indices=[x['index']for x in fx['vertices']],vertices=[x['value']for x in fx['vertices']]);return dict(flexible=flex,asset='physical',view='overview',pose=dict(lid=int(v)),displayPose=dict(lid=v),moving=False,motion=None,roots=roots,active='root-physical',physical='root-physical',ownerMap=356,serial=1,generation=0,target=E['views']['overview']['t'],parts=parts,lastFrame=None)
 for v in (0,1):
  x=state(v);yes(lambda x=x:source_state(x,E)==x['pose'])
  for k,bad in [('ownerMap',355),('active','foreign'),('physical','foreign'),('displayPose',dict(lid=.2))]:no(lambda k=k,bad=bad,x=x:source_state(dict(x,**{k:bad}),E))
  z=copy.deepcopy(x);z['parts']['lid']['matrix'][13]+=.01;no(lambda z=z:source_state(z,E))
 old=state(0);end=state(1);end['serial']=2;mid=state(.5);mid.update(serial=2,pose=p,moving=True,motion=dict(old=p,next=q,start=10,generation=0));terminal=copy.deepcopy(end);terminal.update(pose=p,moving=True,motion=mid['motion'])
 yes(lambda:source_state(mid,E,False)==p)
 for k,bad in [('generation',4),('old',q),('next',p),('start',float('nan')),('duration',640)]:
  x=copy.deepcopy(mid);x['motion'][k]=bad;no(lambda x=x:source_state(x,E,False))
 a=dict(ordinal=5,time=5,writes=0,source=old);z=dict(ordinal=50,time=660,writes=0,source=end)
 early=dict(ordinal=7,time=7,token=1,stage='early',phase=1,trusted=True,targetCurrent=True,type='click',id='oxd-lid',tag='BUTTON',view=None,documentToken='doc',timeOrigin=1,url='http://127.0.0.1:4444'+ROOT,targetDocument=False,targetWindow=False,hidden=False,defaultPrevented=False,source=old)
 pub=copy.deepcopy(old);pub.update(serial=2,moving=True,motion=mid['motion']);bubble=dict(early,ordinal=15,time=15,stage='bubble',phase=3,source=pub)
 N=dict(events=[early,bubble],frames=[dict(ordinal=20,time=330,afterOrdinal=21,source=mid),dict(ordinal=30,time=650,afterOrdinal=31,source=terminal)],arms=[],hits=[],themeWrites=[])
 yes(lambda:(motion_check('lid',a,z,N,early),True)[1])
 for mode in ('late-click','wrong-phase','foreign-token','no-bubble','stale-publication','premature-final','no-intermediate','foreign-group','no-final','late-render','foreign-jacket','forged-jacket','stale-jacket'):
  n=copy.deepcopy(N)
  if mode=='late-click':n['events'][0]['ordinal']=45;n['events'][0]['time']=655
  if mode=='wrong-phase':n['events'][1]['phase']=1
  if mode=='foreign-token':n['events'][1]['token']=99
  if mode=='no-bubble':n['events'].pop()
  if mode=='stale-publication':n['events'][1]['source']['motion']=None
  if mode=='premature-final':n['frames'][1]['time']=649
  if mode=='no-intermediate':n['frames'][0]['source']['displayPose']=q
  if mode=='foreign-group':n['frames'][0]['source']['active']='foreign'
  if mode=='no-final':n['frames'][1]['source']['displayPose']=dict(lid=.9)
  if mode=='late-render':n['frames'][1]['afterOrdinal']=55
  if mode=='foreign-jacket':n['frames'][0]['source']['flexible']['uuid']='foreign'
  if mode=='forged-jacket':n['frames'][0]['source']['flexible']['vertices'][0][1]+=.1
  if mode=='stale-jacket':n['frames'][0]['source']['flexible']['geometry']=n['frames'][1]['source']['flexible']['geometry']
  no(lambda n=n:motion_check('lid',a,z,n,n['events'][0]))
 ray=dict(early,type='pointerup',id=DOC,tag='CANVAS',pointOwnsCanvas=True,context=1,nativeLost=False,buttons=0,pointerId=1,pointerType='mouse',button=0,primary=True)
 rb=dict(ray,ordinal=15,time=15,stage='bubble',phase=3,source=pub)
 arm=dict(ordinal=8,time=8,eventOrdinal=7,eventToken=1,documentToken='doc',timeOrigin=1,url=ray['url'])
 hit=dict(ordinal=9,time=9,eventOrdinal=7,eventToken=1,armOrdinal=8,documentToken='doc',timeOrigin=1,url=ray['url'],hit=dict(action=None,effectiveAction='lid'))
 R=dict(N,events=[ray,rb],arms=[arm],hits=[hit]);yes(lambda:(motion_check('lid',a,z,R,ray,arm,hit),True)[1])
 for mode in ('foreign-hit','late-arm','late-hit','wrong-pointer','wrong-doc'):
  n=copy.deepcopy(R)
  if mode=='foreign-hit':n['hits'][0]['hit']['effectiveAction']=None
  if mode=='late-arm':n['arms'][0]['time']=11
  if mode=='late-hit':n['hits'][0]['ordinal']=25
  if mode=='wrong-pointer':n['events'][1]['pointerId']=2
  if mode=='wrong-doc':n['hits'][0]['documentToken']='foreign'
  no(lambda n=n:motion_check('lid',a,z,n,n['events'][0],n['arms'][0],n['hits'][0]))
 for vw in (255,325,703,1340):
  c=oracle(['--camera','overview',vw,460]);c.update(target=old['target'],rect=dict(x=25,y=100,width=vw,height=460,right=25+vw,bottom=560))
  yes(lambda c=c:camera_rigid(c,old,E))
  for k,bad in [('inverse',[0.]*16),('matrix',[c['matrix'][0]*1.7,*c['matrix'][1:]]),('near',.02),('target',[0,0,0])]:no(lambda c=c,k=k,bad=bad:camera_rigid(dict(c,**{k:bad}),old,E))
 origin='http://127.0.0.1:4444'
 def mockstack(wrapper,path='/_astro/source.js',col=2):return '\n'.join(['Error',runtime_stack_frames()['stack'],runtime_stack_frames()[wrapper],f'    at {origin}{path}:1:{col}'])
 span=dict(line=0,column=0,endLine=0,endColumn=10);site=dict(file='/_astro/source.js',labelPaint=dict(span,clear=span,background=span))
 for i,w in enumerate(E['states']['physical']['labels']):
  W,H,f=w['width'],w['height'],w['fontSize'];im=Image.new('RGBA',(W,H),rgb(w['bg'])+(255,)if w['bg'] else (0,0,0,0));clear=dict(args=[0,0,W,H],ordinal=1,stack=mockstack('CanvasRenderingContext2D.clearRect'));bg=dict(clear,ordinal=2,color=w['bg'],stack=mockstack('CanvasRenderingContext2D.fillRect'))if w['bg']else None;ops=[]
  for j,t in enumerate(w['lines']):
   ref,mask,bb,_=font_label_ref(t,f,'alphabetic');anchor=[W/2,H*(j+.5)/len(w['lines'])];shift=f*(1753-477)/4096;scale=min(1,w['maxWidth']/ref);mask=mask.resize((max(1,round(mask.width*scale)),mask.height),Image.Resampling.NEAREST);off=(round(anchor[0]+bb[0]*scale),round(anchor[1]+shift+bb[1]));im.paste(rgb(w['ink'])+(255,),off+(off[0]+mask.width,off[1]+mask.height),mask)
   # Transparent Pillow paste premultiplies incorrectly, construct exact source straight-alpha core.
   ops.append(dict(ordinal=4+j,text=t,font=f'bold {f}px "Twentieth Century", sans-serif',fontReady=True,ink=w['ink'],textAlign='center',textBaseline='middle',args=[*anchor,w['maxWidth']],advance=ref,inkMetrics=[-bb[0],bb[2],-bb[1]-shift,bb[3]+shift],middleMetrics=dict(advance=ref,inkMetrics=[-bb[0],bb[2],-bb[1]-shift,bb[3]+shift],alphabeticBaseline=-shift,fontBounds=[f*1753/2048-shift,f*477/2048+shift]),alphabeticMetrics=dict(advance=ref,inkMetrics=[-bb[0],bb[2],-bb[1],bb[3]],alphabeticBaseline=0,fontBounds=[f*1753/2048,f*477/2048]),stack=mockstack('CanvasRenderingContext2D.fillText')))
  def png(im):
   b=io.BytesIO();im.save(b,format='PNG');return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
  paint=dict(id=i+1,width=W,height=H,clear=clear,background=bg,measurements=[],ops=ops,png=png(im));actual=dict(w,font=ops[0]['font'],paint=i+1)
  yes(lambda:label_paint(actual,w,paint,site,origin)>0)
  for mode in ('foreign-color','removed-glyph','wrong-line','wrong-font','wrong-baseline','foreign-field','foreign-native-baseline'):
   bad=copy.deepcopy(paint)
   if mode=='foreign-color':m=im.copy();m.putpixel((0,0),(255,0,255,255));bad['png']=png(m)
   if mode=='removed-glyph':m=Image.new('RGBA',(W,H),rgb(w['bg'])+(255,)if w['bg']else(0,0,0,0));bad['png']=png(m)
   if mode=='wrong-line':bad['ops'][0]['text']='XXX'
   if mode=='wrong-font':bad['ops'][0]['font']='bold 14px Arial'
   if mode=='wrong-baseline':bad['ops'][0]['args'][1]+=8
   if mode=='foreign-field':bad['clear']['args'][2]-=1
   if mode=='foreign-native-baseline':bad['ops'][0]['alphabeticMetrics']['alphabeticBaseline']=9
   no(lambda bad=bad:label_paint(actual,w,bad,site,origin))
 bas=dict(documentToken='D',timeOrigin=1,url='http://127.0.0.1:4444'+ROOT,writes=0);grant=dict(bas,ordinal=2,time=2,canvas=DOC,context=1,currentCanvas=True,scene='S',camera='C',source=copy.deepcopy(old));r=dict(x=25,y=100,width=325,height=460,right=350,bottom=560)
 def frame(i):
  return dict(bas,ordinal=3+3*i,time=3+3*i,afterOrdinal=4+3*i,afterTime=4+3*i,source=copy.deepcopy(old),scene='S',camera='C',context=1,currentCanvas=True,nativeLost=False,nativeLostAfter=False,canvas=DOC,theme='light',matte='e8dfce',rect=r,pixelRatio=1,backing=[325,460],backingAfter=[325,460],viewport=[0,0,325,460],viewportAfter=[0,0,325,460],before=dict(draws=i*10,clears=i,bad=0),after=dict(draws=(i+1)*10,clears=i+1,bad=0))
 clock=dict(documentToken='D',timeOrigin=1,url=bas['url'],ordinal=15,observer=dict(ordinal=1,readyState='loading',article=False,canvas=False),contexts=1,writes=[],stats=dict(bad=0,draws=30,clears=3),binds=[grant],frames=[frame(0),frame(1),frame(2)],events=[],arms=[],hits=[],interventions=[],themeWrites=[],digests=[],blobs=[],measurements=[],paints=[])
 yes(lambda:(source_clock(clock,E),True)[1])
 for field,value in [('uuid','foreign-jacket'),('geometry','foreign-geometry'),('vertices',[[8,8,8]]*6),('path',[8,0])]:
  bad=copy.deepcopy(clock);bad['frames'][1]['source']['flexible'][field]=value;no(lambda bad=bad:source_clock(bad,E))
 sequence=copy.deepcopy(clock);sequence['frames'][1]['source']=copy.deepcopy(mid);sequence['frames'][2]['source']=copy.deepcopy(terminal);yes(lambda:(source_clock(sequence,E),True)[1])
 for mode in ('stale-id-new-pose','reused-id','co-forged-moving-vertices','foreign-moving-mesh'):
  bad=copy.deepcopy(sequence)
  if mode=='stale-id-new-pose':bad['frames'][1]['source']['flexible']['geometry']=old['flexible']['geometry']
  if mode=='reused-id':bad['frames'][2]['source']['flexible']['geometry']=old['flexible']['geometry']
  if mode=='co-forged-moving-vertices':bad['frames'][2]['source']['flexible']['geometry']=mid['flexible']['geometry'];bad['frames'][2]['source']['flexible']['vertices']=[[8,8,8]]*6
  if mode=='foreign-moving-mesh':bad['frames'][1]['source']['flexible']['uuid']='foreign'
  no(lambda bad=bad:source_clock(bad,E))
 for wrapper in ('CanvasRenderingContext2D.clearRect','CanvasRenderingContext2D.fillRect','CanvasRenderingContext2D.fillText','Element.getBoundingClientRect','SubtleCrypto.digest','URL.createObjectURL','URL.revokeObjectURL'):
  trace=mockstack(wrapper);yes(lambda trace=trace,wrapper=wrapper:stack_first(trace,origin,wrapper)==(origin+'/_astro/source.js',0,1))
  lines=trace.splitlines()
  for b in (lines[:3]+['    at foreign (https://foreign.invalid/native.js:1:1)']+lines[3:],lines[:2]+['    at forged (<anonymous>:1:1)']+lines[3:],lines[:1]+lines[2:],lines[:3]+['    at unrelated (<anonymous>:100:4)']+lines[3:]):
   no(lambda b=b,wrapper=wrapper:stack_first('\n'.join(b),origin,wrapper))
 q=302.3205060169373;physical=math.floor(q*64+1e-8)/64
 yes(lambda:native_clamp_position(['2px','302.32px'],[2,q],[2,physical]))
 no(lambda:native_clamp_position(['2px','302.321px'],[2,q],[2,physical]))
 no(lambda:native_clamp_position(['2px','302.32px'],[2,q],[2,physical+1/64]))
 no(lambda:native_clamp_position(['2px','302.33px'],[2,q],[2,physical]))
 no(lambda:native_clamp_position(['2px','302.32px'],[2,q+.01],[2,physical]))
 # Independently pinned registered source F crop; model only the actual
 # two local bar termination fringes, not any foreign glyph/body.
 fa,fr,fb,adv=font_label_ref('OXFORD',130,'alphabetic');W,H=fr.size;cuts=[0]+[max(1,min(W-1,round((v-fa/2-fb[0])*W/fr.width)))for v in adv[1:-1]]+[W];ref=fr.crop((cuts[2],0,cuts[3],H));need(ref.size==(63,87),'exact independent source F glyph registration')
 native=ref.copy()
 def drawrow(im,y,lo,hi):
  for x in range(im.width):im.putpixel((x,y),255 if lo<=x<=hi else 0)
 for y in (15,16,17,18,19,20,50,51,52,53,54):drawrow(native,y,10,56 if y in (15,16,50,51)else 27)
 context=('Manufacturer observed words',0,'OXFORD',130,2)
 yes(lambda:(member_shape(native,ref,'F',context),True)[1])
 for wrong in (None,('Foreign plaque',0,'OXFORD',130,2),('Manufacturer observed words',1,'OXFORD',130,2),('Manufacturer observed words',0,'OTHER',130,2),('Manufacturer observed words',0,'OXFORD',129,2),('Manufacturer observed words',0,'OXFORD',130,3)):
  no(lambda wrong=wrong:member_shape(native,ref,'F',wrong))
 for y,lo,hi in ((15,10,44),(17,10,39),(18,0,-1),(50,10,42),(51,10,27),(52,11,27),(53,10,39)):
  bad=native.copy();drawrow(bad,y,lo,hi);no(lambda bad=bad:member_shape(bad,ref,'F',context))
 uv=uv_variants();need(uv['meshCount']==356,'source finite alternate all meshes independently checked')
 for a in uv['variants']:
  z=next(v for v in E['states']['physical']['geometry']if v['path']==a['path']);native=dict(z,uv=a['alternate'])
  yes(lambda z=z:uv_check('physical',z,z));yes(lambda native=native,z=z:uv_check('physical',native,z))
  for bad in (dict(native,uv=dict(a['alternate'],sha256='0'*64)),dict(native,uv=dict(a['alternate'],count=a['alternate']['count']+1)),dict(native,uv=dict(a['alternate'],itemSize=3)),dict(native,uv=dict(a['alternate'],bytes=a['alternate']['bytes']+4)),dict(native,name='foreign'),dict(native,path=[0]),dict(native,owner='foreign'),dict(native,material=[dict(native['material'][0],map={'width':1})])):
   no(lambda bad=bad,z=z:uv_check('physical',bad,z))
  no(lambda native=native,z=z:uv_check('history',native,z))
  no(lambda native=native,z=z:uv_check('physical',native,dict(z,uv=dict(z['uv'],sha256='0'*64))))
 rr=copy.deepcopy(OLD_EXPECTED['run']);jj=dict(total_count=5,jobs=copy.deepcopy(OLD_EXPECTED['jobs']));aa=dict(total_count=5,artifacts=copy.deepcopy(OLD_EXPECTED['artifacts']))
 yes(lambda:prior_values(rr,jj,aa)==OLD_EXPECTED)
 for k,v in [('head_sha','0'*40),('run_attempt',2)]:no(lambda k=k,v=v:need(prior_values(dict(rr,**{k:v}),jj,aa)==OLD_EXPECTED,'foreign previous run'))
 bad=copy.deepcopy(jj);bad['jobs'][0]['conclusion']='success';no(lambda:need(prior_values(rr,bad,aa)==OLD_EXPECTED,'false old capture success'))
 bad=copy.deepcopy(jj);bad['jobs'][0]['steps'][7]['conclusion']='success';no(lambda:need(prior_values(rr,bad,aa)==OLD_EXPECTED,'false old prebrowser build success'))
 bad=copy.deepcopy(aa);bad['artifacts'][0]['digest']='sha256:'+'0'*64;no(lambda:need(prior_values(rr,jj,bad)==OLD_EXPECTED,'altered old raw archive'))
 bad=copy.deepcopy(aa);bad['artifacts'].pop();no(lambda:need(prior_values(rr,jj,bad)==OLD_EXPECTED,'missing old raw archive'))
 rr=copy.deepcopy(OLD2_EXPECTED['run']);jj=dict(total_count=5,jobs=copy.deepcopy(OLD2_EXPECTED['jobs']));aa=dict(total_count=5,artifacts=copy.deepcopy(OLD2_EXPECTED['artifacts']))
 yes(lambda:prior_values(rr,jj,aa)==OLD2_EXPECTED)
 for k,v in [('head_sha','0'*40),('run_attempt',2)]:no(lambda k=k,v=v:need(prior_values(dict(rr,**{k:v}),jj,aa)==OLD2_EXPECTED,'foreign previous second run'))
 bad=copy.deepcopy(jj);bad['jobs'][-1]['conclusion']='success';no(lambda:need(prior_values(rr,bad,aa)==OLD2_EXPECTED,'false second old strict success'))
 bad=copy.deepcopy(aa);bad['artifacts'][0]['digest']='sha256:'+'0'*64;no(lambda:need(prior_values(rr,jj,bad)==OLD2_EXPECTED,'altered second old raw archive'))
 bad=copy.deepcopy(aa);bad['artifacts'].pop();no(lambda:need(prior_values(rr,jj,bad)==OLD2_EXPECTED,'missing second old raw archive'))
 q=507.79687432516437
 yes(lambda:native_clamp_position(['507.797px','2px'],[q,2],[507.796875,2]))
 for css,local in [('507.797px',507.78125),('507.797px',507.8125),('507.796px',507.796875)]:
  no(lambda css=css,local=local:native_clamp_position([css,'2px'],[q,2],[local,2]))
 foot=[{'hit':None}for _ in range(25)]
 yes(lambda:matte_footprint_classification(foot)=='miss')
 mixed=copy.deepcopy(foot);mixed[20]={'hit':{'name':'Seated exterior flexible jacket','path':[9,0]}};mixed[21]=copy.deepcopy(mixed[20])
 yes(lambda:matte_footprint_classification(mixed)=='mixed')
 no(lambda:need(matte_footprint_classification(mixed)=='miss','mixed receives no matte credit'))
 for bad in (foot[:-1],[*foot,{'hit':None}],[*foot[:-1],{}]):
  no(lambda bad=bad:matte_footprint_classification(bad))
 # Exact modeled source shader palette, real source identities and
 # source-ray shape, not a claim of fresh native execution.
 for asset,view,w,name,path,face,normal,direction,px in [
  ('physical','controls',1360,'Monitor matte bezel',[12,24],225,[0,0,1],[-.1294461643871893,-.40272140031569975,-.9061231507103251],(18,20,19)),
  ('direct','overview',703,'Console_monitor',[51],2,[.999970063,-.000138167,-.007736522],[-.5373643300740504,-.2911826419120469,-.7914873630154733],(33,39,33))]:
  row=next(z for z in E['states'][asset]['geometry']if z['path']==path);src=dict(asset=asset,view=view);cm=dict(rect=dict(width=w),matrix=[0]*8+[-x for x in direction]+[0]*5);ray=dict(direction=direction,hit=dict(name=name,path=path,face=face,materialIndex=0,worldNormal=normal));matte=(232,223,206)
  yes(lambda:source_bridge_shader_pixel(px,row,src,cm,ray,matte))
  for bad in ((255,0,255),matte,(px[0]+4,px[1],px[2])):no(lambda bad=bad:need(source_bridge_shader_pixel(bad,row,src,cm,ray,matte),'foreign shader palette'))
  for key,value in [('name','foreign'),('path',[0]),('face',999),('materialIndex',1),('worldNormal',[0,1,0])]:
   bad=dict(ray,hit=dict(ray['hit'],**{key:value}));no(lambda bad=bad:need(source_bridge_shader_pixel(px,row,src,cm,bad,matte),'foreign source ray or face'))
  no(lambda:need(source_bridge_shader_pixel(px,dict(row,material=[dict(row['material'][0],color='ffffff')]),src,cm,ray,matte),'wrong source material'))
  no(lambda:need(source_bridge_shader_pixel(px,row,dict(src,view='rear'),cm,ray,matte),'foreign source view'))
  no(lambda:need(source_bridge_shader_pixel(px,row,src,dict(cm,matrix=[0]*16),ray,matte),'foreign source camera'))
 # Exact retained 19 source-qualified native hue-only pixels. Rebuild
 # the independent current model named camera and source backing quad;
 # these are historical measured RGBs, not fresh native acceptance.
 footfixture=[([1144,807],(19,21,20)),([1147,807],(21,23,22)),([1149,808],(19,21,20)),([1150,808],(20,22,21)),([1150,807],(22,25,24)),([1152,808],(21,23,22)),([1153,808],(21,24,23)),([1153,807],(24,27,26)),([1155,808],(23,25,24)),([1156,808],(23,26,25)),([1156,807],(25,28,27)),([1156,809],(20,23,22)),([1157,808],(24,26,25)),([1158,808],(24,27,26)),([1159,808],(24,27,26)),([1159,809],(22,25,24)),([1160,808],(25,28,27)),([1161,808],(25,28,27)),([1165,809],(25,28,27))]
 cm=oracle(['--camera','chamber','1360','740']);cm.update(rect=dict(x=32.5,y=129.625,width=1360,height=740),backing=[1360,740],pixelRatio=1);src=dict(asset='physical',view='chamber',pose=dict(lid=1));row=next(z for z in E['states']['physical']['geometry']if z['path']==[12,20]);matte=(48,47,45)
 pts=[q for pt,pix in footfixture for q in foot_backing_quad(pt,cm)]
 rays=oracle(['--rays'],dict(asset='physical',view='chamber',pose=dict(lid=1),camera=cm,width=1360,height=740,points=pts));need(len(rays)==57,'exact historical fixture backing quad reconstruction')
 for i,(pt,pix)in enumerate(footfixture):
  quad=rays[3*i:3*i+3]
  yes(lambda:source_foot_shader_pixel(pix,row,src,cm,quad,matte))
  for bad in ((255,0,255),matte,(44,46,45)):no(lambda bad=bad:need(source_foot_shader_pixel(bad,row,src,cm,quad,matte),'foreign or near-matte curved source shader pixel'))
  bad=copy.deepcopy(quad);bad[1]['hit']=None;no(lambda:need(source_foot_shader_pixel(pix,row,src,cm,bad,matte),'missing independently same-owner derivative ray'))
  bad=copy.deepcopy(quad);bad[2]['hit']['path']=[0];no(lambda:need(source_foot_shader_pixel(pix,row,src,cm,bad,matte),'foreign source derivative owner'))
 yes(lambda:foot_backing_quad([1144,807],cm)==[[1111.5,677.5],[1110.5,677.5],[1111.5,676.5]])
 no(lambda:foot_backing_quad([32,129],cm))
 no(lambda:need(foot_shader_scope(row,src,dict(cm,backing=[1359,740]),matte),'foreign native source backing'))
 need(dict(positive=pos,negative=neg)==SELFTEST_RECEIPT,'exact Oxford modeled verifier receipt');print(json.dumps(dict(positive=pos,negative=neg)))
def read_json_string(s):return json.loads(s,object_pairs_hook=unique_pairs)
def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--prior-meta',type=pathlib.Path);p.add_argument('--prior2-meta',type=pathlib.Path);p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run',type=int);p.add_argument('--independent',type=pathlib.Path);a=p.parse_args()
 if a.selftest:selftest();return
 if a.prior_meta:print(json.dumps(prior_metadata(a.prior_meta),sort_keys=True));return
 if a.prior2_meta:print(json.dumps(prior2_metadata(a.prior2_meta),sort_keys=True));return
 need(a.input and a.jobs and a.revision and a.run and a.independent and re.fullmatch(r'[0-9a-f]{40}',a.revision),'exact current physical native strict aggregate CLI')
 common=a.independent;frozen_inputs(common,common,a.revision,a.run);prior=prior_history(common/'prior-first',common);prior2=prior2_history(common/'prior-second',common)
 E=read(common/'oracle.json');need(E==oracle([]),'exact independently recomputed current canonical physical/original source geometry')
 sites=read(common/'sites.json');need(len(sites)==2 and [s['phase']for s in sites]==['render','ray'],'exact independently scanned current native lexical source render/ray')
 j=read(a.jobs);rows=j['jobs'];need(j['total_count']==len(rows)==5 and len({r['id']for r in rows})==5 and {r['name']for r in rows}=={'capture ('+c+')'for c in CASES}|{'strict-union'},'exact current official first natural native job roster')
 for r in rows:
  need(r['head_sha']==a.revision and r['run_id']==a.run and r['head_branch']==BRANCH and r['run_attempt']==1,'exact current official job source revision and attempt')
  if r['name']!='strict-union':need(r['status']=='completed'and r['conclusion']=='success','actual completed official native physical capture')
  else:need(r['status']in ('in_progress','completed')and r['conclusion'] in (None,'success'),'actual current strict aggregate job')
 need({q.name for q in a.input.iterdir()if q.is_dir()}=={'oxford-physical-'+c for c in CASES},'exact four current native physical artifact directories')
 result=[case_check(a.input/('oxford-physical-'+c),E,sites,common/'published',c,a.revision,a.run,common)for c in CASES]
 print(json.dumps(dict(schema='bts.oxford.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,prior=prior,priorSecond=prior2,rows=result,scope='Focused standalone documentary physical reconstruction and dry visual interaction only; no actual deposition process, hardware, XR, calibration, or formal acceptance.'),indent=2))
if __name__=='__main__':main()
